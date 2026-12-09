import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Meal, Prisma } from '@prisma/client';
import { MEAL_STATUSES } from '../../common/constants';
import { AuditService } from '../../common/services/audit.service';
import { FamilyAccessService } from '../../common/services/family-access.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AddMealDishesDto,
  CancelMealDto,
  ConfirmMealDto,
  CreateMealDto,
  PutSelectionsDto,
  QueryMealsDto,
  UpdateMealDto,
} from './dto/meal.dto';

/** 把 YYYY-MM-DD 存成 UTC 零点，前端取日期部分展示，避免时区漂移 */
function toDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

const MEAL_BRIEF_INCLUDE = {
  creator: { select: { id: true, nickname: true, avatarUrl: true } },
  _count: { select: { selections: true, participants: true, mealDishes: true, snapshots: true } },
};

@Injectable()
export class MealsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: FamilyAccessService,
    private readonly audit: AuditService,
  ) {}

  // ==================== 列表 ====================

  async list(familyId: string, userId: string, query: QueryMealsDto) {
    await this.access.assertMember(familyId, userId);
    await this.refreshExpired(familyId);

    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const where: Prisma.MealWhereInput = { familyId };

    if (query.status) {
      const statuses = query.status
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter((s) => (MEAL_STATUSES as readonly string[]).includes(s));
      if (statuses.length) where.status = { in: statuses };
    }

    const [total, meals] = await Promise.all([
      this.prisma.meal.count({ where }),
      this.prisma.meal.findMany({
        where,
        orderBy: [{ mealDate: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: MEAL_BRIEF_INCLUDE,
      }),
    ]);

    const myCounts = meals.length
      ? await this.prisma.mealSelection.groupBy({
          by: ['mealId'],
          where: { mealId: { in: meals.map((m) => m.id) }, userId },
          _count: { dishId: true },
          _sum: { quantity: true },
        })
      : [];

    return {
      items: meals.map((meal) => {
        const mine = myCounts.find((c) => c.mealId === meal.id);
        return {
          id: meal.id,
          title: meal.title,
          mealType: meal.mealType,
          mealDate: meal.mealDate,
          mealTime: meal.mealTime,
          location: meal.location,
          deadlineAt: meal.deadlineAt,
          status: meal.status,
          creatorName: meal.creator.nickname || '家人',
          creatorAvatar: meal.creator.avatarUrl,
          participantCount: meal._count.participants,
          selectionCount: meal._count.selections,
          dishCount: meal._count.snapshots || meal._count.mealDishes,
          myDishCount: mine?._count.dishId || 0,
          myQuantity: mine?._sum.quantity || 0,
        };
      }),
      page,
      pageSize,
      total,
    };
  }

  /** 我的参与记录 / 我创建的活动 */
  async myMeals(userId: string, type: 'joined' | 'created', query: QueryMealsDto) {
    await this.refreshExpiredForUser(userId);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;

    const where: Prisma.MealWhereInput =
      type === 'created'
        ? { createdBy: userId }
        : {
            createdBy: { not: userId },
            participants: { some: { userId } },
            status: { not: 'DRAFT' },
          };

    const [total, meals] = await Promise.all([
      this.prisma.meal.count({ where }),
      this.prisma.meal.findMany({
        where,
        orderBy: [{ mealDate: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: MEAL_BRIEF_INCLUDE,
      }),
    ]);

    return {
      items: meals.map((meal) => ({
        id: meal.id,
        title: meal.title,
        mealDate: meal.mealDate,
        mealTime: meal.mealTime,
        status: meal.status,
        participantCount: meal._count.participants,
        dishCount: meal._count.snapshots || meal._count.mealDishes,
        creatorName: meal.creator.nickname || '家人',
      })),
      page,
      pageSize,
      total,
    };
  }

  // ==================== 创建 / 修改 ====================

  async create(familyId: string, userId: string, dto: CreateMealDto) {
    await this.access.assertAdmin(familyId, userId);

    const mealDate = toDateOnly(dto.mealDate);
    const deadlineAt = dto.deadlineAt ? new Date(dto.deadlineAt) : null;
    if (deadlineAt && Number.isNaN(deadlineAt.getTime())) {
      throw new BadRequestException('截止时间格式不正确');
    }

    const members = await this.prisma.familyMember.findMany({
      where: { familyId, status: 'ACTIVE' },
      select: { userId: true },
    });
    const memberIds = new Set(members.map((m) => m.userId));

    let participantIds = dto.participantIds?.length
      ? dto.participantIds.filter((id) => memberIds.has(id))
      : members.map((m) => m.userId);
    if (!participantIds.includes(userId)) participantIds.push(userId);

    const dishIds = await this.filterValidDishIds(familyId, dto.dishIds || []);

    const meal = await this.prisma.$transaction(async (tx) => {
      const created = await tx.meal.create({
        data: {
          familyId,
          title: dto.title.trim(),
          mealType: dto.mealType || 'DINNER',
          mealDate,
          mealTime: dto.mealTime || null,
          location: dto.location || null,
          deadlineAt,
          description: dto.description || null,
          maxPerDish: dto.maxPerDish ?? 20,
          maxDishes: dto.maxDishes ?? null,
          showOthers: dto.showOthers ?? true,
          status: 'DRAFT',
          createdBy: userId,
        },
      });

      for (const uid of participantIds) {
        await tx.mealParticipant.create({
          data: { mealId: created.id, familyId, userId: uid },
        });
      }

      for (let i = 0; i < dishIds.length; i += 1) {
        await tx.mealDish.create({
          data: { mealId: created.id, familyId, dishId: dishIds[i], sortOrder: i },
        });
      }

      return created;
    });

    await this.audit.log({
      actorUserId: userId,
      familyId,
      action: 'MEAL_CREATED',
      targetType: 'MEAL',
      targetId: meal.id,
      metadata: { title: meal.title },
    });

    return this.detail(meal.id, userId);
  }

  async update(mealId: string, userId: string, dto: UpdateMealDto) {
    const { meal } = await this.load(mealId, userId);
    await this.access.assertAdmin(meal.familyId, userId);
    if (!['DRAFT', 'OPEN'].includes(meal.status)) {
      throw new BadRequestException('当前状态不能修改活动');
    }

    const data: Prisma.MealUpdateInput = {
      title: dto.title?.trim(),
      mealType: dto.mealType,
      mealTime: dto.mealTime,
      location: dto.location,
      description: dto.description,
      maxPerDish: dto.maxPerDish,
      maxDishes: dto.maxDishes,
      showOthers: dto.showOthers,
    };
    if (dto.mealDate) data.mealDate = toDateOnly(dto.mealDate);
    if (dto.deadlineAt) data.deadlineAt = new Date(dto.deadlineAt);

    await this.prisma.meal.update({ where: { id: mealId }, data });

    if (dto.dishIds) {
      const dishIds = await this.filterValidDishIds(meal.familyId, dto.dishIds);
      await this.prisma.$transaction([
        this.prisma.mealDish.deleteMany({ where: { mealId } }),
        ...dishIds.map((dishId, index) =>
          this.prisma.mealDish.create({
            data: { mealId, familyId: meal.familyId, dishId, sortOrder: index },
          }),
        ),
      ]);
    }

    if (dto.participantIds) {
      const members = await this.prisma.familyMember.findMany({
        where: { familyId: meal.familyId, status: 'ACTIVE' },
        select: { userId: true },
      });
      const memberIds = new Set(members.map((m) => m.userId));
      const ids = dto.participantIds.filter((id) => memberIds.has(id));
      await this.prisma.$transaction([
        this.prisma.mealParticipant.deleteMany({
          where: { mealId, userId: { notIn: ids.length ? ids : ['__none__'] } },
        }),
        ...ids.map((uid) =>
          this.prisma.mealParticipant.upsert({
            where: { mealId_userId: { mealId, userId: uid } },
            create: { mealId, familyId: meal.familyId, userId: uid },
            update: { status: 'JOINED' },
          }),
        ),
      ]);
    }

    await this.audit.log({
      actorUserId: userId,
      familyId: meal.familyId,
      action: 'MEAL_UPDATED',
      targetType: 'MEAL',
      targetId: mealId,
      metadata: { fields: Object.keys(dto) },
    });

    return this.detail(mealId, userId);
  }

  // ==================== 状态流转 ====================

  async publish(mealId: string, userId: string) {
    const { meal } = await this.load(mealId, userId);
    await this.access.assertAdmin(meal.familyId, userId);
    if (meal.status !== 'DRAFT') throw new BadRequestException('只有草稿状态可以发布');

    await this.prisma.meal.update({ where: { id: mealId }, data: { status: 'OPEN' } });
    await this.audit.log({
      actorUserId: userId,
      familyId: meal.familyId,
      action: 'MEAL_PUBLISHED',
      targetType: 'MEAL',
      targetId: mealId,
    });
    return { success: true, status: 'OPEN' };
  }

  async close(mealId: string, userId: string) {
    const { meal } = await this.load(mealId, userId);
    await this.access.assertAdmin(meal.familyId, userId);
    if (meal.status !== 'OPEN') throw new BadRequestException('只有点菜中的活动可以截止');

    await this.prisma.meal.update({ where: { id: mealId }, data: { status: 'CLOSED' } });
    await this.audit.log({
      actorUserId: userId,
      familyId: meal.familyId,
      action: 'MEAL_CLOSED',
      targetType: 'MEAL',
      targetId: mealId,
    });
    return { success: true, status: 'CLOSED' };
  }

  async cancel(mealId: string, userId: string, dto: CancelMealDto) {
    const { meal } = await this.load(mealId, userId);
    await this.access.assertAdmin(meal.familyId, userId);
    if (!['DRAFT', 'OPEN', 'CLOSED'].includes(meal.status)) {
      throw new BadRequestException('当前状态不能取消');
    }

    await this.prisma.meal.update({
      where: { id: mealId },
      data: { status: 'CANCELLED', cancelReason: dto.reason || null },
    });
    await this.audit.log({
      actorUserId: userId,
      familyId: meal.familyId,
      action: 'MEAL_CANCELLED',
      targetType: 'MEAL',
      targetId: mealId,
      metadata: { reason: dto.reason },
    });
    return { success: true, status: 'CANCELLED' };
  }

  async complete(mealId: string, userId: string) {
    const { meal } = await this.load(mealId, userId);
    await this.access.assertAdmin(meal.familyId, userId);
    if (meal.status !== 'CONFIRMED') throw new BadRequestException('只有已确认的菜单可以标记完成');

    await this.prisma.meal.update({
      where: { id: mealId },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
    await this.audit.log({
      actorUserId: userId,
      familyId: meal.familyId,
      action: 'MEAL_COMPLETED',
      targetType: 'MEAL',
      targetId: mealId,
    });
    return { success: true, status: 'COMPLETED' };
  }

  // ==================== 候选菜品 ====================

  async addDishes(mealId: string, userId: string, dto: AddMealDishesDto) {
    const { meal } = await this.load(mealId, userId);
    await this.access.assertAdmin(meal.familyId, userId);
    if (!['DRAFT', 'OPEN'].includes(meal.status)) {
      throw new BadRequestException('当前状态不能调整菜品');
    }

    const dishIds = await this.filterValidDishIds(meal.familyId, dto.dishIds);
    const existing = await this.prisma.mealDish.findMany({
      where: { mealId },
      select: { dishId: true, sortOrder: true },
    });
    const existingIds = new Set(existing.map((e) => e.dishId));
    let sortOrder = existing.reduce((max, item) => Math.max(max, item.sortOrder), 0);

    for (const dishId of dishIds) {
      if (existingIds.has(dishId)) continue;
      sortOrder += 1;
      await this.prisma.mealDish.create({
        data: { mealId, familyId: meal.familyId, dishId, sortOrder },
      });
    }
    return this.detail(mealId, userId);
  }

  async removeDish(mealId: string, userId: string, dishId: string) {
    const { meal } = await this.load(mealId, userId);
    await this.access.assertAdmin(meal.familyId, userId);
    if (!['DRAFT', 'OPEN'].includes(meal.status)) {
      throw new BadRequestException('当前状态不能调整菜品');
    }

    await this.prisma.$transaction([
      this.prisma.mealDish.deleteMany({ where: { mealId, dishId } }),
      this.prisma.mealSelection.deleteMany({ where: { mealId, dishId } }),
    ]);
    return { success: true };
  }

  // ==================== 点菜 ====================

  async putSelections(mealId: string, userId: string, dto: PutSelectionsDto) {
    const { meal, member } = await this.load(mealId, userId);
    if (member.role === 'VIEWER') throw new ForbiddenException('只读成员不能点菜');

    const isAdmin = member.role === 'OWNER' || member.role === 'ADMIN';
    const targetUserId = dto.targetUserId && dto.targetUserId !== userId ? dto.targetUserId : userId;
    if (targetUserId !== userId && !isAdmin) {
      throw new ForbiddenException('只有管理员可以代成员点菜');
    }

    this.assertCanSelect(meal, isAdmin);

    if (dto.items.length > 0) {
      const candidates = await this.prisma.mealDish.findMany({
        where: { mealId },
        select: { dishId: true },
      });
      const candidateIds = new Set(candidates.map((c) => c.dishId));
      const validDishes = await this.prisma.dish.findMany({
        where: { id: { in: dto.items.map((i) => i.dishId) }, familyId: meal.familyId },
        select: { id: true, status: true },
      });
      const dishMap = new Map(validDishes.map((d) => [d.id, d]));

      for (const item of dto.items) {
        const dish = dishMap.get(item.dishId);
        if (!dish || dish.status === 'DELETED') {
          throw new BadRequestException('选择的菜品不存在');
        }
        if (candidateIds.size > 0 && !candidateIds.has(item.dishId)) {
          throw new BadRequestException('该菜品不在本次活动范围内');
        }
        if (item.quantity > meal.maxPerDish) {
          throw new BadRequestException(`每道菜最多 ${meal.maxPerDish} 份`);
        }
      }

      if (meal.maxDishes && dto.items.length > meal.maxDishes) {
        throw new BadRequestException(`每人最多点 ${meal.maxDishes} 道菜`);
      }

      const dishIdSet = new Set(dto.items.map((i) => i.dishId));
      if (dishIdSet.size !== dto.items.length) {
        throw new BadRequestException('同一道菜只能提交一条记录');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.mealSelection.deleteMany({ where: { mealId, userId: targetUserId } });
      for (const item of dto.items) {
        await tx.mealSelection.create({
          data: {
            mealId,
            familyId: meal.familyId,
            userId: targetUserId,
            dishId: item.dishId,
            quantity: item.quantity,
            note: item.note || null,
            createdBy: userId,
          },
        });
      }
      await tx.mealParticipant.upsert({
        where: { mealId_userId: { mealId, userId: targetUserId } },
        create: { mealId, familyId: meal.familyId, userId: targetUserId },
        update: { status: 'JOINED' },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      familyId: meal.familyId,
      action: 'SELECTIONS_SUBMITTED',
      targetType: 'MEAL',
      targetId: mealId,
      metadata: { targetUserId, count: dto.items.length },
    });

    return this.mySelections(mealId, targetUserId);
  }

  async mySelections(mealId: string, userId: string) {
    const rows = await this.prisma.mealSelection.findMany({
      where: { mealId, userId },
      include: { dish: { select: { id: true, name: true, coverImage: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => ({
      dishId: r.dishId,
      dishName: r.dish.name,
      coverImage: r.dish.coverImage,
      quantity: r.quantity,
      note: r.note,
    }));
  }

  async selections(mealId: string, userId: string) {
    const { meal, member } = await this.load(mealId, userId);
    const isAdmin = member.role === 'OWNER' || member.role === 'ADMIN';

    const rows = await this.prisma.mealSelection.findMany({
      where: { mealId },
      include: {
        user: { select: { id: true, nickname: true, avatarUrl: true } },
        dish: { select: { id: true, name: true, coverImage: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    if (!meal.showOthers && !isAdmin) {
      return rows
        .filter((r) => r.userId === userId)
        .map((r) => ({
          userId: r.userId,
          nickname: r.user.nickname || '家人',
          dishId: r.dishId,
          dishName: r.dish.name,
          quantity: r.quantity,
          note: r.note,
        }));
    }

    return rows.map((r) => ({
      userId: r.userId,
      nickname: r.user.nickname || '家人',
      avatarUrl: r.user.avatarUrl,
      dishId: r.dishId,
      dishName: r.dish.name,
      coverImage: r.dish.coverImage,
      quantity: r.quantity,
      note: r.note,
      createdBy: r.createdBy,
    }));
  }

  // ==================== 汇总 ====================

  async summary(mealId: string, userId: string) {
    const { meal, member } = await this.load(mealId, userId);
    await this.refreshExpiredOne(meal);
    const isAdmin = member.role === 'OWNER' || member.role === 'ADMIN';

    const [rows, snapshots, participants] = await Promise.all([
      this.prisma.mealSelection.findMany({
        where: { mealId },
        include: {
          user: { select: { id: true, nickname: true, avatarUrl: true } },
          dish: {
            select: {
              id: true,
              name: true,
              coverImage: true,
              category: { select: { name: true, sortOrder: true } },
            },
          },
        },
      }),
      this.prisma.mealDishSnapshot.findMany({ where: { mealId } }),
      this.prisma.mealParticipant.findMany({
        where: { mealId },
        include: { user: { select: { id: true, nickname: true, avatarUrl: true } } },
      }),
    ]);

    const byDish = new Map<
      string,
      {
        dishId: string;
        dishName: string;
        coverImage: string | null;
        categoryName: string;
        finalQuantity: number;
        selectors: { userId: string; nickname: string; quantity: number; note: string | null }[];
        notes: string[];
      }
    >();

    for (const row of rows) {
      const key = row.dishId;
      if (!byDish.has(key)) {
        byDish.set(key, {
          dishId: row.dishId,
          dishName: row.dish.name,
          coverImage: row.dish.coverImage,
          categoryName: row.dish.category?.name || '其他',
          finalQuantity: 0,
          selectors: [],
          notes: [],
        });
      }
      const item = byDish.get(key);
      item.finalQuantity += row.quantity;
      item.selectors.push({
        userId: row.userId,
        nickname: row.user.nickname || '家人',
        quantity: row.quantity,
        note: row.note,
      });
      if (row.note) item.notes.push(`${row.user.nickname || '家人'}：${row.note}`);
    }

    // 已确认活动使用快照数据，保证历史菜单不受菜品后续修改影响
    let dishList = Array.from(byDish.values());
    if (meal.status === 'CONFIRMED' || meal.status === 'COMPLETED') {
      if (snapshots.length) {
        dishList = snapshots.map((s) => ({
          dishId: s.dishId || s.id,
          dishName: s.dishName,
          coverImage: s.coverImage,
          categoryName: s.categoryName || '其他',
          finalQuantity: s.finalQuantity,
          selectors: [],
          notes: s.noteSummary ? [s.noteSummary] : [],
        }));
      }
    }

    dishList.sort((a, b) => a.categoryName.localeCompare(b.categoryName));

    const byMember = participants
      .map((p) => {
        const mine = rows.filter((r) => r.userId === p.userId);
        return {
          userId: p.userId,
          nickname: p.user.nickname || '家人',
          avatarUrl: p.user.avatarUrl,
          status: p.status,
          dishCount: mine.length,
          totalQuantity: mine.reduce((sum, r) => sum + r.quantity, 0),
          items: mine.map((r) => ({
            dishId: r.dishId,
            dishName: r.dish.name,
            quantity: r.quantity,
            note: r.note,
          })),
        };
      })
      .sort((a, b) => b.dishCount - a.dishCount);

    const totalQuantity = dishList.reduce((sum, d) => sum + d.finalQuantity, 0);

    return {
      meal: {
        id: meal.id,
        title: meal.title,
        status: meal.status,
        mealDate: meal.mealDate,
        mealTime: meal.mealTime,
        location: meal.location,
        deadlineAt: meal.deadlineAt,
        confirmedAt: meal.confirmedAt,
      },
      isAdmin,
      stats: {
        participantCount: byMember.filter((m) => m.dishCount > 0).length,
        dishCount: dishList.length,
        totalQuantity,
      },
      dishes: dishList,
      members: byMember,
    };
  }

  async snapshots(mealId: string, userId: string) {
    const { meal } = await this.load(mealId, userId);
    const rows = await this.prisma.mealDishSnapshot.findMany({
      where: { mealId },
      orderBy: { createdAt: 'asc' },
    });
    return { mealId, status: meal.status, items: rows };
  }

  /** 确认菜单：事务内生成快照 + 改状态，要么全部成功要么全部回滚 */
  async confirm(mealId: string, userId: string, dto: ConfirmMealDto) {
    const { meal } = await this.load(mealId, userId);
    await this.access.assertAdmin(meal.familyId, userId);

    if (!['OPEN', 'CLOSED'].includes(meal.status)) {
      throw new BadRequestException('当前状态不能确认菜单');
    }
    if (meal.status === 'OPEN' && !dto.force) {
      throw new BadRequestException('活动还在点菜中，请先截止或选择提前确认');
    }

    const rows = await this.prisma.mealSelection.findMany({
      where: { mealId },
      include: {
        dish: { select: { id: true, name: true, coverImage: true, category: { select: { name: true } } } },
      },
    });
    if (rows.length === 0) throw new BadRequestException('还没有家人点菜，无法确认菜单');

    const grouped = new Map<
      string,
      { dishId: string; dishName: string; coverImage: string | null; categoryName: string; quantity: number; notes: string[] }
    >();

    for (const row of rows) {
      const key = row.dishId;
      if (!grouped.has(key)) {
        grouped.set(key, {
          dishId: row.dishId,
          dishName: row.dish.name,
          coverImage: row.dish.coverImage,
          categoryName: row.dish.category?.name || '其他',
          quantity: 0,
          notes: [],
        });
      }
      const item = grouped.get(key);
      item.quantity += row.quantity;
      if (row.note) item.notes.push(row.note);
    }

    const adjustments = new Map((dto.adjustments || []).map((a) => [a.dishId, a.finalQuantity]));

    const snapshotData = Array.from(grouped.values())
      .map((item) => {
        const adjusted = adjustments.get(item.dishId);
        return {
          mealId,
          dishId: item.dishId,
          dishName: item.dishName,
          coverImage: item.coverImage,
          categoryName: item.categoryName,
          finalQuantity: adjusted === undefined ? item.quantity : adjusted,
          noteSummary: item.notes.length ? Array.from(new Set(item.notes)).join('；') : null,
        };
      })
      .filter((item) => item.finalQuantity > 0);

    if (snapshotData.length === 0) {
      throw new BadRequestException('最终菜单为空，请检查份数调整');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.mealDishSnapshot.deleteMany({ where: { mealId } });
      for (const data of snapshotData) {
        await tx.mealDishSnapshot.create({ data });
      }
      await tx.meal.update({
        where: { id: mealId },
        data: { status: 'CONFIRMED', confirmedBy: userId, confirmedAt: new Date() },
      });
    });

    await this.audit.log({
      actorUserId: userId,
      familyId: meal.familyId,
      action: 'MEAL_CONFIRMED',
      targetType: 'MEAL',
      targetId: mealId,
      metadata: { dishCount: snapshotData.length, adjusted: adjustments.size },
    });

    return this.summary(mealId, userId);
  }

  /** 从历史活动复制菜单，快速创建下一次点菜 */
  async copyFrom(familyId: string, userId: string, sourceMealId: string) {
    await this.access.assertAdmin(familyId, userId);
    const source = await this.prisma.meal.findUnique({
      where: { id: sourceMealId },
      include: { mealDishes: true, snapshots: true, participants: true },
    });
    if (!source || source.familyId !== familyId) throw new NotFoundException('原活动不存在');

    const dishIds = source.mealDishes.length
      ? source.mealDishes.map((d) => d.dishId)
      : source.snapshots.map((s) => s.dishId).filter((id): id is string => !!id);

    const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
    const dateStr = tomorrow.toISOString().slice(0, 10);

    return this.create(familyId, userId, {
      title: `${source.title}（复制）`,
      mealType: source.mealType,
      mealDate: dateStr,
      mealTime: source.mealTime || undefined,
      location: source.location || undefined,
      description: source.description || undefined,
      maxPerDish: source.maxPerDish,
      maxDishes: source.maxDishes || undefined,
      showOthers: source.showOthers,
      dishIds,
      participantIds: source.participants.map((p) => p.userId),
    });
  }

  // ==================== 详情 ====================

  async detail(mealId: string, userId: string) {
    const { meal, member } = await this.load(mealId, userId);
    const fresh = await this.refreshExpiredOne(meal);
    const isAdmin = member.role === 'OWNER' || member.role === 'ADMIN';

    const [participants, candidates, selections] = await Promise.all([
      this.prisma.mealParticipant.findMany({
        where: { mealId },
        include: { user: { select: { id: true, nickname: true, avatarUrl: true } } },
        orderBy: { joinedAt: 'asc' },
      }),
      this.prisma.mealDish.findMany({
        where: { mealId },
        orderBy: { sortOrder: 'asc' },
        include: {
          dish: {
            include: { category: { select: { id: true, name: true, sortOrder: true, icon: true } } },
          },
        },
      }),
      this.prisma.mealSelection.findMany({
        where: { mealId },
        include: { user: { select: { id: true, nickname: true } } },
      }),
    ]);

    let dishes = candidates.map((c) => c.dish);
    if (dishes.length === 0) {
      dishes = await this.prisma.dish.findMany({
        where: { familyId: fresh.familyId, status: 'ACTIVE' },
        include: { category: { select: { id: true, name: true, sortOrder: true, icon: true } } },
      });
    }
    dishes = dishes.filter((d) => d.status !== 'DELETED');

    const dishList = dishes
      .map((dish) => {
        const dishSelections = selections.filter((s) => s.dishId === dish.id);
        const mySelection = dishSelections.find((s) => s.userId === userId);
        return {
          id: dish.id,
          name: dish.name,
          coverImage: dish.coverImage,
          description: dish.description,
          dishType: dish.dishType,
          spicyLevel: dish.spicyLevel,
          cookingMinutes: dish.cookingMinutes,
          categoryId: dish.categoryId,
          categoryName: dish.category?.name || '其他',
          categorySort: dish.category?.sortOrder ?? 999,
          totalQuantity: dishSelections.reduce((sum, s) => sum + s.quantity, 0),
          selectorCount: new Set(dishSelections.map((s) => s.userId)).size,
          selectors:
            isAdmin || fresh.showOthers
              ? dishSelections.map((s) => ({
                  userId: s.userId,
                  nickname: s.user.nickname || '家人',
                  quantity: s.quantity,
                  note: s.note,
                }))
              : [],
          myQuantity: mySelection?.quantity || 0,
          myNote: mySelection?.note || null,
        };
      })
      .sort((a, b) => a.categorySort - b.categorySort || a.name.localeCompare(b.name));

    const myRows = selections.filter((s) => s.userId === userId);

    return {
      id: fresh.id,
      title: fresh.title,
      mealType: fresh.mealType,
      mealDate: fresh.mealDate,
      mealTime: fresh.mealTime,
      location: fresh.location,
      deadlineAt: fresh.deadlineAt,
      description: fresh.description,
      status: fresh.status,
      maxPerDish: fresh.maxPerDish,
      maxDishes: fresh.maxDishes,
      showOthers: fresh.showOthers,
      cancelReason: fresh.cancelReason,
      createdBy: fresh.createdBy,
      confirmedAt: fresh.confirmedAt,
      myRole: member.role,
      isAdmin,
      canSelect: this.canSelect(fresh, isAdmin),
      participants: participants.map((p) => ({
        userId: p.userId,
        nickname: p.user.nickname || '家人',
        avatarUrl: p.user.avatarUrl,
        status: p.status,
      })),
      dishes: dishList,
      mySummary: {
        dishCount: myRows.length,
        totalQuantity: myRows.reduce((sum, r) => sum + r.quantity, 0),
      },
      stats: {
        participantCount: participants.filter((p) => p.status === 'JOINED').length,
        dishCount: dishList.filter((d) => d.totalQuantity > 0).length,
        totalQuantity: dishList.reduce((sum, d) => sum + d.totalQuantity, 0),
      },
    };
  }

  // ==================== 内部方法 ====================

  private canSelect(meal: Meal, isAdmin: boolean): boolean {
    if (meal.status !== 'OPEN') return false;
    if (!meal.deadlineAt) return true;
    return isAdmin || meal.deadlineAt.getTime() > Date.now();
  }

  private assertCanSelect(meal: Meal, isAdmin: boolean): void {
    if (meal.status !== 'OPEN') {
      throw new BadRequestException('活动不在点菜中');
    }
    if (meal.deadlineAt && meal.deadlineAt.getTime() <= Date.now() && !isAdmin) {
      throw new BadRequestException('已过点菜截止时间');
    }
  }

  private async load(mealId: string, userId: string) {
    const meal = await this.prisma.meal.findUnique({ where: { id: mealId } });
    if (!meal) throw new NotFoundException('活动不存在');
    const member = await this.access.assertMember(meal.familyId, userId);
    return { meal, member };
  }

  /** 惰性截止：访问时把已过期的活动更新为 CLOSED，无需定时任务 */
  private async refreshExpiredOne(meal: Meal): Promise<Meal> {
    if (meal.status === 'OPEN' && meal.deadlineAt && meal.deadlineAt.getTime() < Date.now()) {
      return this.prisma.meal.update({ where: { id: meal.id }, data: { status: 'CLOSED' } });
    }
    return meal;
  }

  private async refreshExpired(familyId: string): Promise<void> {
    await this.prisma.meal.updateMany({
      where: { familyId, status: 'OPEN', deadlineAt: { lt: new Date() } },
      data: { status: 'CLOSED' },
    });
  }

  private async refreshExpiredForUser(userId: string): Promise<void> {
    await this.prisma.meal.updateMany({
      where: {
        status: 'OPEN',
        deadlineAt: { lt: new Date() },
        participants: { some: { userId } },
      },
      data: { status: 'CLOSED' },
    });
  }

  private async filterValidDishIds(familyId: string, dishIds: string[]): Promise<string[]> {
    if (!dishIds.length) return [];
    const dishes = await this.prisma.dish.findMany({
      where: { id: { in: dishIds }, familyId, status: 'ACTIVE' },
      select: { id: true },
    });
    const valid = new Set(dishes.map((d) => d.id));
    return dishIds.filter((id) => valid.has(id));
  }
}
