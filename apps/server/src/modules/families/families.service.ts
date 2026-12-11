import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt } from 'crypto';
import { BUILTIN_DISHES } from '../../common/builtin-dishes';
import { BUILTIN_MENUS } from '../../common/builtin-menus';
import { DEFAULT_CATEGORIES } from '../../common/constants';
import { AuditService } from '../../common/services/audit.service';
import { FamilyAccessService } from '../../common/services/family-access.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateFamilyDto,
  JoinFamilyDto,
  TransferOwnerDto,
  UpdateFamilyDto,
  UpdateMemberDto,
} from './dto/family.dto';

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const INVITE_TTL_HOURS = 48;
const INVITE_MAX_USES = 20;
const PERSONAL_SPACE_NAME = '我的个人菜谱';

@Injectable()
export class FamiliesService {
  private readonly logger = new Logger(FamiliesService.name);
  private wxAccessToken?: { value: string; expiresAt: number };

  constructor(
    private readonly prisma: PrismaService,
    private readonly access: FamilyAccessService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  /** 获取或创建当前用户的独立个人菜谱空间（仅本人可见） */
  async ensurePersonal(userId: string) {
    await this.ensureBuiltinMenus();
    // 个人版服务可能与多人版共用数据库，必须只复用带个人标记名称的空间，
    // 不能把用户已有的家庭空间误当成个人空间。
    const personal = await this.prisma.family.findFirst({
      where: { ownerUserId: userId, name: PERSONAL_SPACE_NAME },
      orderBy: { createdAt: 'asc' },
    });
    if (personal) {
      await this.ensureBuiltinDishes(personal.id, userId);
      return this.detail(personal.id, userId);
    }

    const created = await this.create(userId, { name: PERSONAL_SPACE_NAME });
    await this.ensureBuiltinDishes(created.id, userId);
    return this.detail(created.id, userId);
  }

  /** 写入全局内置菜单模板：双人餐、家庭餐、早餐和轻食套餐。 */
  private async ensureBuiltinMenus() {
    const count = await this.prisma.builtinMenu.count();
    if (count >= BUILTIN_MENUS.length) return;

    for (let index = 0; index < BUILTIN_MENUS.length; index += 1) {
      const menu = BUILTIN_MENUS[index];
      const record = await this.prisma.builtinMenu.upsert({
        where: { name: menu.name },
        update: {
          description: menu.description,
          mealType: menu.mealType,
          suitablePeople: menu.suitablePeople,
          sortOrder: index,
          status: 'ACTIVE',
        },
        create: {
          name: menu.name,
          description: menu.description,
          mealType: menu.mealType,
          suitablePeople: menu.suitablePeople,
          sortOrder: index,
          status: 'ACTIVE',
        },
      });
      await this.prisma.builtinMenuItem.deleteMany({ where: { menuId: record.id } });
      await this.prisma.builtinMenuItem.createMany({
        data: menu.dishNames.map((dishName, sortOrder) => ({
          menuId: record.id,
          dishName,
          quantity: 1,
          sortOrder,
        })),
      });
    }
  }

  /** 补齐内置分类，避免旧个人空间缺少新菜系。 */
  private async ensureBuiltinCategories(familyId: string) {
    const existing = await this.prisma.dishCategory.findMany({
      where: { familyId },
      select: { name: true },
    });
    const existingNames = new Set(existing.map((category) => category.name));
    const missing = DEFAULT_CATEGORIES.filter((category) => !existingNames.has(category.name));
    if (!missing.length) return;

    await this.prisma.dishCategory.createMany({
      data: missing.map((category) => ({
        familyId,
        name: category.name,
        icon: category.icon,
        color: category.color,
        sortOrder: DEFAULT_CATEGORIES.findIndex((item) => item.name === category.name),
        isDefault: true,
      })),
    });
  }

  /** 写入固定内置菜谱；可重复调用，不会重复插入。 */
  private async ensureBuiltinDishes(familyId: string, userId: string) {
    await this.ensureBuiltinCategories(familyId);

    const [categories, existing] = await Promise.all([
      this.prisma.dishCategory.findMany({ where: { familyId, status: 'ACTIVE' } }),
      this.prisma.dish.findMany({
        where: { familyId, status: 'ACTIVE' },
        select: { name: true },
      }),
    ]);
    const categoryMap = new Map(categories.map((category) => [category.name, category.id]));
    const existingNames = new Set(existing.map((dish) => dish.name));
    const missing = BUILTIN_DISHES.filter(
      (dish) => !existingNames.has(dish.name) && categoryMap.has(dish.categoryName),
    );
    if (!missing.length) return;

    const base = (this.config.get<string>('PUBLIC_BASE_URL') || 'http://localhost:3000').replace(
      /\/$/,
      '',
    );
    const coverImageOf = (dish: (typeof BUILTIN_DISHES)[number]) =>
      dish.image ? `${base}/static/seed/${dish.image}` : null;

    await this.prisma.dish.createMany({
      data: missing.map((dish) => ({
        familyId,
        categoryId: categoryMap.get(dish.categoryName)!,
        name: dish.name,
        coverImage: coverImageOf(dish),
        description: dish.description,
        dishType: dish.dishType,
        difficulty: dish.difficulty || 'EASY',
        cookingMinutes: dish.cookingMinutes,
        suitablePeople: dish.suitablePeople,
        spicyLevel: dish.spicyLevel,
        status: 'ACTIVE',
        createdBy: userId,
      })),
    });

    const created = await this.prisma.dish.findMany({
      where: { familyId, name: { in: missing.map((dish) => dish.name) }, status: 'ACTIVE' },
      select: { id: true, name: true },
    });
    const dishIdByName = new Map(created.map((dish) => [dish.name, dish.id]));

    const images = missing
      .filter((dish) => !!dish.image)
      .map((dish) => ({
        dishId: dishIdByName.get(dish.name)!,
        familyId,
        imageUrl: coverImageOf(dish)!,
        sortOrder: 0,
      }))
      .filter((image) => !!image.dishId);
    if (images.length) await this.prisma.dishImage.createMany({ data: images });

    const ingredients = missing.flatMap((dish) =>
      dish.ingredients.map((ingredient, sortOrder) => ({
        dishId: dishIdByName.get(dish.name)!,
        name: ingredient.name,
        quantity: ingredient.quantity || null,
        unit: ingredient.unit || null,
        sortOrder,
      })),
    ).filter((ingredient) => !!ingredient.dishId);
    if (ingredients.length) await this.prisma.dishIngredient.createMany({ data: ingredients });

    const steps = missing.flatMap((dish) =>
      dish.steps.map((description, index) => ({
        dishId: dishIdByName.get(dish.name)!,
        stepNo: index + 1,
        description,
      })),
    ).filter((step) => !!step.dishId);
    if (steps.length) await this.prisma.dishStep.createMany({ data: steps });
  }
  /** 创建家庭：创建者自动成为 OWNER，同时初始化默认分类 */
  async create(userId: string, dto: CreateFamilyDto) {
    const family = await this.prisma.$transaction(async (tx) => {
      return tx.family.create({
        data: {
          name: dto.name.trim(),
          avatarUrl: dto.avatarUrl || null,
          ownerUserId: userId,
          members: { create: { userId, role: 'OWNER' } },
          categories: {
            create: DEFAULT_CATEGORIES.map((c, index) => ({
              name: c.name,
              icon: c.icon,
              color: c.color,
              sortOrder: index,
              isDefault: true,
            })),
          },
        },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      familyId: family.id,
      action: 'FAMILY_CREATED',
      targetType: 'FAMILY',
      targetId: family.id,
      metadata: { name: family.name },
    });

    return { id: family.id, name: family.name, role: 'OWNER' };
  }

  async listMine(userId: string) {
    const memberships = await this.prisma.familyMember.findMany({
      where: { userId, status: 'ACTIVE' },
      include: {
        family: {
          include: {
            _count: {
              select: {
                members: { where: { status: 'ACTIVE' } },
                dishes: { where: { status: 'ACTIVE' } },
              },
            },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return memberships.map((m) => ({
      id: m.family.id,
      name: m.family.name,
      avatarUrl: m.family.avatarUrl,
      announcement: m.family.announcement,
      role: m.role,
      memberCount: m.family._count.members,
      dishCount: m.family._count.dishes,
    }));
  }

  async detail(familyId: string, userId: string) {
    const member = await this.access.assertMember(familyId, userId);
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
      include: {
        _count: {
          select: {
            members: { where: { status: 'ACTIVE' } },
            dishes: { where: { status: 'ACTIVE' } },
            meals: true,
          },
        },
      },
    });
    if (!family) throw new NotFoundException('家庭不存在');

    return {
      id: family.id,
      name: family.name,
      avatarUrl: family.avatarUrl,
      announcement: family.announcement,
      ownerUserId: family.ownerUserId,
      myRole: member.role,
      memberCount: family._count.members,
      dishCount: family._count.dishes,
      mealCount: family._count.meals,
      createdAt: family.createdAt,
    };
  }

  async update(familyId: string, userId: string, dto: UpdateFamilyDto) {
    await this.access.assertAdmin(familyId, userId);
    const family = await this.prisma.family.update({
      where: { id: familyId },
      data: {
        name: dto.name?.trim(),
        avatarUrl: dto.avatarUrl,
        announcement: dto.announcement,
      },
    });
    await this.audit.log({
      actorUserId: userId,
      familyId,
      action: 'FAMILY_UPDATED',
      targetType: 'FAMILY',
      targetId: familyId,
      metadata: { fields: Object.keys(dto) },
    });
    return { id: family.id, name: family.name };
  }

  async members(familyId: string, userId: string) {
    await this.access.assertMember(familyId, userId);
    const members = await this.prisma.familyMember.findMany({
      where: { familyId, status: 'ACTIVE' },
      include: { user: { select: { id: true, nickname: true, avatarUrl: true } } },
      orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
    });
    return members.map((m) => ({
      memberId: m.id,
      userId: m.userId,
      nickname: m.user.nickname || '家人',
      avatarUrl: m.user.avatarUrl,
      role: m.role,
      joinedAt: m.joinedAt,
    }));
  }

  /** 获取并缓存微信 access_token，用于生成小程序码 */
  private async getWechatAccessToken(): Promise<string> {
    if (this.wxAccessToken && this.wxAccessToken.expiresAt > Date.now()) {
      return this.wxAccessToken.value;
    }

    const appid = this.config.get<string>('WECHAT_APPID');
    const secret = this.config.get<string>('WECHAT_SECRET');
    if (!appid || !secret) throw new Error('未配置微信 AppID/AppSecret');

    const url =
      'https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential' +
      `&appid=${encodeURIComponent(appid)}&secret=${encodeURIComponent(secret)}`;
    const resp = await fetch(url);
    const data = (await resp.json()) as {
      access_token?: string;
      expires_in?: number;
      errcode?: number;
      errmsg?: string;
    };
    if (!data.access_token) {
      throw new Error(`获取 access_token 失败 (${data.errcode || 'unknown'})`);
    }

    this.wxAccessToken = {
      value: data.access_token,
      // 提前 5 分钟刷新，避免临界点失效
      expiresAt: Date.now() + Math.max((data.expires_in || 7200) - 300, 60) * 1000,
    };
    return data.access_token;
  }

  /** 生成可直接进入加入家庭页的微信小程序码 */
  private async createInviteQrCode(scene: string): Promise<string> {
    const token = await this.getWechatAccessToken();
    const envVersion = this.config.get<string>('WECHAT_QRCODE_ENV_VERSION') || 'release';
    const resp = await fetch(
      `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${encodeURIComponent(token)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scene,
          page: 'pages/auth/setup',
          check_path: false,
          env_version: envVersion,
        }),
      },
    );

    const contentType = resp.headers.get('content-type') || '';
    if (!resp.ok || contentType.includes('application/json')) {
      const error = (await resp.json().catch(() => ({}))) as { errcode?: number; errmsg?: string };
      throw new Error(
        `生成小程序码失败 (${error.errcode || resp.status}${error.errmsg ? `: ${error.errmsg}` : ''})`,
      );
    }

    const bytes = Buffer.from(await resp.arrayBuffer());
    const mime = contentType.split(';')[0] || 'image/png';
    return `data:${mime};base64,${bytes.toString('base64')}`;
  }

  /** 生成邀请码：每次生成都会让旧邀请码失效，明文只返回一次 */
  async createInvite(familyId: string, userId: string) {
    await this.access.assertAdmin(familyId, userId);

    const code = Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
    const codeHash = this.hashCode(code);
    const expiresAt = new Date(Date.now() + INVITE_TTL_HOURS * 3600 * 1000);

    await this.prisma.$transaction([
      this.prisma.familyInvite.updateMany({
        where: { familyId, status: 'ACTIVE' },
        data: { status: 'DISABLED' },
      }),
      this.prisma.familyInvite.create({
        data: {
          familyId,
          codeHash,
          createdBy: userId,
          expiresAt,
          maxUses: INVITE_MAX_USES,
        },
      }),
    ]);

    await this.audit.log({
      actorUserId: userId,
      familyId,
      action: 'INVITE_CREATED',
      targetType: 'FAMILY',
      targetId: familyId,
    });

    let qrCodeDataUrl: string | undefined;
    try {
      qrCodeDataUrl = await this.createInviteQrCode(code);
    } catch (err) {
      this.logger.warn('邀请二维码生成失败，已保留邀请码：' + (err as Error).message);
    }

    return { code, expiresAt, maxUses: INVITE_MAX_USES, qrCodeDataUrl };
  }

  async join(userId: string, dto: JoinFamilyDto) {
    const code = dto.code.trim().toUpperCase();
    const invite = await this.prisma.familyInvite.findUnique({
      where: { codeHash: this.hashCode(code) },
      include: { family: { select: { id: true, name: true } } },
    });

    if (!invite) throw new BadRequestException('邀请码不正确');
    if (invite.status !== 'ACTIVE') throw new BadRequestException('邀请码已失效，请让家人重新生成');
    if (invite.expiresAt.getTime() < Date.now()) {
      await this.prisma.familyInvite.update({
        where: { id: invite.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException('邀请码已过期');
    }
    if (invite.usedCount >= invite.maxUses) throw new BadRequestException('邀请码使用次数已达上限');

    const existing = await this.access.getMembership(invite.familyId, userId);
    if (existing && existing.status === 'ACTIVE') {
      return { familyId: invite.familyId, name: invite.family.name, alreadyJoined: true };
    }

    await this.prisma.$transaction(async (tx) => {
      if (existing) {
        await tx.familyMember.update({
          where: { id: existing.id },
          data: { status: 'ACTIVE', role: 'MEMBER', joinedAt: new Date() },
        });
      } else {
        await tx.familyMember.create({
          data: { familyId: invite.familyId, userId, role: 'MEMBER' },
        });
      }
      await tx.familyInvite.update({
        where: { id: invite.id },
        data: { usedCount: { increment: 1 } },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      familyId: invite.familyId,
      action: 'MEMBER_JOINED',
      targetType: 'FAMILY',
      targetId: invite.familyId,
    });

    return { familyId: invite.familyId, name: invite.family.name, alreadyJoined: false };
  }

  async updateMember(
    familyId: string,
    actorId: string,
    memberId: string,
    dto: UpdateMemberDto,
  ) {
    const actor = await this.access.assertAdmin(familyId, actorId);
    const target = await this.prisma.familyMember.findUnique({ where: { id: memberId } });
    if (!target || target.familyId !== familyId) throw new NotFoundException('成员不存在');
    if (target.role === 'OWNER') throw new ForbiddenException('不能修改家庭所有者的角色');
    if (target.userId === actorId) throw new ForbiddenException('不能修改自己的角色');
    // 只有 OWNER 可以设置管理员
    if (dto.role === 'ADMIN' && actor.role !== 'OWNER') {
      throw new ForbiddenException('只有家庭所有者可以设置管理员');
    }

    await this.prisma.familyMember.update({
      where: { id: memberId },
      data: { role: dto.role },
    });
    await this.audit.log({
      actorUserId: actorId,
      familyId,
      action: 'MEMBER_ROLE_CHANGED',
      targetType: 'MEMBER',
      targetId: memberId,
      metadata: { from: target.role, to: dto.role },
    });
    return { memberId, role: dto.role };
  }

  async removeMember(familyId: string, actorId: string, memberId: string) {
    const actor = await this.access.assertMember(familyId, actorId);
    const target = await this.prisma.familyMember.findUnique({ where: { id: memberId } });
    if (!target || target.familyId !== familyId) throw new NotFoundException('成员不存在');

    const isSelf = target.userId === actorId;
    if (isSelf) {
      if (target.role === 'OWNER') {
        throw new BadRequestException('家庭所有者需先移交所有权才能退出');
      }
    } else {
      if (actor.role !== 'OWNER' && actor.role !== 'ADMIN') {
        throw new ForbiddenException('没有权限移除成员');
      }
      if (target.role === 'OWNER') throw new ForbiddenException('不能移除家庭所有者');
      if (target.role === 'ADMIN' && actor.role !== 'OWNER') {
        throw new ForbiddenException('只有家庭所有者可以移除管理员');
      }
    }

    await this.prisma.familyMember.update({
      where: { id: memberId },
      data: { status: isSelf ? 'LEFT' : 'REMOVED' },
    });
    await this.audit.log({
      actorUserId: actorId,
      familyId,
      action: isSelf ? 'MEMBER_LEFT' : 'MEMBER_REMOVED',
      targetType: 'MEMBER',
      targetId: memberId,
    });
    return { success: true };
  }

  async transferOwner(familyId: string, actorId: string, dto: TransferOwnerDto) {
    await this.access.assertOwner(familyId, actorId);
    const target = await this.prisma.familyMember.findUnique({ where: { id: dto.memberId } });
    if (!target || target.familyId !== familyId || target.status !== 'ACTIVE') {
      throw new NotFoundException('成员不存在');
    }
    if (target.userId === actorId) throw new BadRequestException('你已经是家庭所有者');

    await this.prisma.$transaction([
      this.prisma.familyMember.update({
        where: { familyId_userId: { familyId, userId: actorId } },
        data: { role: 'ADMIN' },
      }),
      this.prisma.familyMember.update({
        where: { id: target.id },
        data: { role: 'OWNER' },
      }),
      this.prisma.family.update({
        where: { id: familyId },
        data: { ownerUserId: target.userId },
      }),
    ]);

    await this.audit.log({
      actorUserId: actorId,
      familyId,
      action: 'OWNER_TRANSFERRED',
      targetType: 'MEMBER',
      targetId: target.id,
      metadata: { toUserId: target.userId },
    });
    return { success: true };
  }

  /** 首页聚合数据：一次请求拿全，减少小程序端往返 */
  async home(familyId: string, userId: string) {
    const member = await this.access.assertMember(familyId, userId);

    // 惰性截止：把已过截止时间但仍处于 OPEN 的活动先置为 CLOSED，
    // 否则首页会出现「点菜中」但实际已不能点的状态不一致。
    await this.prisma.meal.updateMany({
      where: { familyId, status: 'OPEN', deadlineAt: { lt: new Date() } },
      data: { status: 'CLOSED' },
    });

    const [family, members, activeMeals, recentMeals, recommendDishes, recentDishIds] =
      await Promise.all([
        this.prisma.family.findUnique({ where: { id: familyId } }),
        this.prisma.familyMember.findMany({
          where: { familyId, status: 'ACTIVE' },
          include: { user: { select: { id: true, nickname: true, avatarUrl: true } } },
          orderBy: { joinedAt: 'asc' },
          take: 8,
        }),
        this.prisma.meal.findMany({
          where: { familyId, status: { in: ['OPEN', 'CLOSED', 'DRAFT'] } },
          orderBy: [{ status: 'asc' }, { deadlineAt: 'asc' }],
          take: 3,
          include: {
            _count: {
              select: {
                selections: true,
                participants: true,
                mealDishes: true,
                snapshots: true,
              },
            },
            creator: { select: { nickname: true, avatarUrl: true } },
          },
        }),
        this.prisma.meal.findMany({
          where: { familyId, status: { in: ['CONFIRMED', 'COMPLETED'] } },
          orderBy: { mealDate: 'desc' },
          take: 3,
          include: { _count: { select: { snapshots: true } } },
        }),
        this.prisma.dish.findMany({
          where: { familyId, status: 'ACTIVE' },
          orderBy: { updatedAt: 'desc' },
          take: 8,
          include: { category: { select: { name: true } } },
        }),
        this.prisma.mealSelection.groupBy({
          by: ['dishId'],
          where: {
            familyId,
            meal: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
          },
          _count: { dishId: true },
          orderBy: { _count: { dishId: 'desc' } },
          take: 6,
        }),
      ]);

    const recentDishes = recentDishIds.length
      ? await this.prisma.dish.findMany({
          where: { id: { in: recentDishIds.map((r) => r.dishId) }, status: 'ACTIVE' },
          include: { category: { select: { name: true } } },
        })
      : [];

    const myCounts = activeMeals.length
      ? await this.prisma.mealSelection.groupBy({
          by: ['mealId'],
          where: { mealId: { in: activeMeals.map((m) => m.id) }, userId },
          _count: { dishId: true },
          _sum: { quantity: true },
        })
      : [];

    const orderedRecent = recentDishIds
      .map((r) => recentDishes.find((d) => d.id === r.dishId))
      .filter(Boolean);

    return {
      family: {
        id: family.id,
        name: family.name,
        avatarUrl: family.avatarUrl,
        announcement: family.announcement,
        myRole: member.role,
      },
      members: members.map((m) => ({
        userId: m.userId,
        nickname: m.user.nickname || '家人',
        avatarUrl: m.user.avatarUrl,
        role: m.role,
      })),
      activeMeals: activeMeals.map((meal) => ({
        id: meal.id,
        title: meal.title,
        mealType: meal.mealType,
        mealDate: meal.mealDate,
        mealTime: meal.mealTime,
        deadlineAt: meal.deadlineAt,
        status: meal.status,
        selectionCount: meal._count.selections,
        participantCount: meal._count.participants,
        dishCount: meal._count.snapshots || meal._count.mealDishes,
        myDishCount: myCounts.find((c) => c.mealId === meal.id)?._count.dishId || 0,
        myQuantity: myCounts.find((c) => c.mealId === meal.id)?._sum.quantity || 0,
        creatorName: meal.creator.nickname || '家人',
      })),
      recentMeals: recentMeals.map((meal) => ({
        id: meal.id,
        title: meal.title,
        mealDate: meal.mealDate,
        status: meal.status,
        dishCount: meal._count.snapshots,
      })),
      recommendDishes: recommendDishes.map((dish) => this.toDishCard(dish)),
      recentDishes: orderedRecent.map((dish: any) => this.toDishCard(dish)),
    };
  }

  private toDishCard(dish: any) {
    return {
      id: dish.id,
      name: dish.name,
      coverImage: dish.coverImage,
      dishType: dish.dishType,
      spicyLevel: dish.spicyLevel,
      cookingMinutes: dish.cookingMinutes,
      categoryName: dish.category?.name || null,
    };
  }

  private hashCode(code: string): string {
    const secret = this.config.get<string>('JWT_SECRET') || 'family-menu';
    return createHmac('sha256', secret).update(code).digest('hex');
  }
}
