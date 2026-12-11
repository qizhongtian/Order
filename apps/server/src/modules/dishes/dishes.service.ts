import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../../common/services/audit.service';
import { FamilyAccessService } from '../../common/services/family-access.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDishDto, QueryDishesDto, UpdateDishDto } from './dto/dish.dto';

const DISH_INCLUDE = {
  category: { select: { id: true, name: true, icon: true, color: true } },
  images: { orderBy: { sortOrder: 'asc' as const } },
  ingredients: { orderBy: { sortOrder: 'asc' as const } },
  steps: { orderBy: { stepNo: 'asc' as const } },
};

@Injectable()
export class DishesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: FamilyAccessService,
    private readonly audit: AuditService,
  ) {}

  async listMenuTemplates() {
    return this.prisma.builtinMenu.findMany({
      where: { status: 'ACTIVE' },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async list(familyId: string, userId: string, query: QueryDishesDto) {
    await this.access.assertMember(familyId, userId);

    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const where: Prisma.DishWhereInput = {
      familyId,
      status: 'ACTIVE',
    };

    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.dishType) where.dishType = query.dishType;
    if (query.spicyLevel) where.spicyLevel = query.spicyLevel;
    if (query.keyword) {
      const kw = query.keyword.trim();
      where.OR = [{ name: { contains: kw } }, { description: { contains: kw } }];
    }

    const orderBy: Prisma.DishOrderByWithRelationInput =
      query.sort === 'name' ? { name: 'asc' } : { updatedAt: 'desc' };

    const [total, dishes] = await Promise.all([
      this.prisma.dish.count({ where }),
      this.prisma.dish.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { category: { select: { id: true, name: true, icon: true, color: true } } },
      }),
    ]);

    return {
      items: dishes.map((d) => ({
        id: d.id,
        name: d.name,
        coverImage: d.coverImage,
        description: d.description,
        categoryId: d.categoryId,
        categoryName: d.category.name,
        dishType: d.dishType,
        spicyLevel: d.spicyLevel,
        difficulty: d.difficulty,
        cookingMinutes: d.cookingMinutes,
        suitablePeople: d.suitablePeople,
        status: d.status,
      })),
      page,
      pageSize,
      total,
    };
  }

  async detail(dishId: string, userId: string) {
    const dish = await this.prisma.dish.findUnique({
      where: { id: dishId },
      include: DISH_INCLUDE,
    });
    if (!dish || dish.status === 'DELETED') throw new NotFoundException('菜品不存在');
    const member = await this.access.assertMember(dish.familyId, userId);

    return {
      ...dish,
      myRole: member.role,
      canEdit: member.role === 'OWNER' || member.role === 'ADMIN',
    };
  }

  async create(familyId: string, userId: string, dto: CreateDishDto) {
    await this.access.assertAdmin(familyId, userId);

    const category = await this.prisma.dishCategory.findUnique({
      where: { id: dto.categoryId },
    });
    if (!category || category.familyId !== familyId) {
      throw new BadRequestException('分类不存在或不属于当前家庭');
    }

    const dish = await this.prisma.dish.create({
      data: {
        familyId,
        categoryId: dto.categoryId,
        name: dto.name.trim(),
        coverImage: dto.coverImage || dto.images?.[0] || null,
        description: dto.description,
        dishType: dto.dishType || 'MEAT',
        difficulty: dto.difficulty || 'EASY',
        cookingMinutes: dto.cookingMinutes ?? 20,
        suitablePeople: dto.suitablePeople ?? 2,
        spicyLevel: dto.spicyLevel || 'NONE',
        status: dto.enabled === false ? 'DISABLED' : 'ACTIVE',
        createdBy: userId,
        images: dto.images?.length
          ? {
              create: dto.images.map((url, index) => ({
                familyId,
                imageUrl: url,
                sortOrder: index,
              })),
            }
          : undefined,
        ingredients: dto.ingredients?.length
          ? {
              create: dto.ingredients.map((item, index) => ({
                name: item.name,
                quantity: item.quantity,
                unit: item.unit,
                note: item.note,
                sortOrder: index,
              })),
            }
          : undefined,
        steps: dto.steps?.length
          ? {
              create: dto.steps.map((step, index) => ({
                stepNo: index + 1,
                description: step.description,
                imageUrl: step.imageUrl,
              })),
            }
          : undefined,
      },
      include: DISH_INCLUDE,
    });

    await this.audit.log({
      actorUserId: userId,
      familyId,
      action: 'DISH_CREATED',
      targetType: 'DISH',
      targetId: dish.id,
      metadata: { name: dish.name },
    });
    return dish;
  }

  async update(dishId: string, userId: string, dto: UpdateDishDto) {
    const dish = await this.findOrFail(dishId);
    await this.access.assertAdmin(dish.familyId, userId);

    if (dto.categoryId && dto.categoryId !== dish.categoryId) {
      const category = await this.prisma.dishCategory.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category || category.familyId !== dish.familyId) {
        throw new BadRequestException('分类不存在或不属于当前家庭');
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.images) {
        await tx.dishImage.deleteMany({ where: { dishId } });
      }
      if (dto.ingredients) {
        await tx.dishIngredient.deleteMany({ where: { dishId } });
      }
      if (dto.steps) {
        await tx.dishStep.deleteMany({ where: { dishId } });
      }

      return tx.dish.update({
        where: { id: dishId },
        data: {
          name: dto.name?.trim(),
          categoryId: dto.categoryId,
          coverImage: dto.coverImage ?? (dto.images ? dto.images[0] ?? null : undefined),
          description: dto.description,
          dishType: dto.dishType,
          difficulty: dto.difficulty,
          cookingMinutes: dto.cookingMinutes,
          suitablePeople: dto.suitablePeople,
          spicyLevel: dto.spicyLevel,
          status: dto.enabled === undefined ? undefined : dto.enabled ? 'ACTIVE' : 'DISABLED',
          images: dto.images?.length
            ? {
                create: dto.images.map((url, index) => ({
                  familyId: dish.familyId,
                  imageUrl: url,
                  sortOrder: index,
                })),
              }
            : undefined,
          ingredients: dto.ingredients?.length
            ? {
                create: dto.ingredients.map((item, index) => ({
                  name: item.name,
                  quantity: item.quantity,
                  unit: item.unit,
                  note: item.note,
                  sortOrder: index,
                })),
              }
            : undefined,
          steps: dto.steps?.length
            ? {
                create: dto.steps.map((step, index) => ({
                  stepNo: index + 1,
                  description: step.description,
                  imageUrl: step.imageUrl,
                })),
              }
            : undefined,
        },
        include: DISH_INCLUDE,
      });
    });

    await this.audit.log({
      actorUserId: userId,
      familyId: dish.familyId,
      action: 'DISH_UPDATED',
      targetType: 'DISH',
      targetId: dishId,
      metadata: { fields: Object.keys(dto) },
    });
    return updated;
  }

  /** 软删除：历史活动仍然可以展示快照 */
  async remove(dishId: string, userId: string) {
    const dish = await this.findOrFail(dishId);
    await this.access.assertAdmin(dish.familyId, userId);

    await this.prisma.dish.update({
      where: { id: dishId },
      data: { status: 'DELETED', deletedAt: new Date() },
    });

    await this.audit.log({
      actorUserId: userId,
      familyId: dish.familyId,
      action: 'DISH_DELETED',
      targetType: 'DISH',
      targetId: dishId,
      metadata: { name: dish.name },
    });
    return { success: true };
  }

  /** 最近点过的菜（基于历史已确认菜单统计） */
  async recent(familyId: string, userId: string, limit = 10) {
    await this.access.assertMember(familyId, userId);
    const rows = await this.prisma.mealSelection.groupBy({
      by: ['dishId'],
      where: {
        familyId,
        meal: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
      },
      _count: { dishId: true },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });

    const dishes = await this.prisma.dish.findMany({
      where: { id: { in: rows.map((r) => r.dishId) }, status: 'ACTIVE' },
      include: { category: { select: { name: true } } },
    });

    return rows
      .map((row) => {
        const dish = dishes.find((d) => d.id === row.dishId);
        if (!dish) return null;
        return {
          id: dish.id,
          name: dish.name,
          coverImage: dish.coverImage,
          dishType: dish.dishType,
          spicyLevel: dish.spicyLevel,
          cookingMinutes: dish.cookingMinutes,
          categoryName: dish.category.name,
          orderedTimes: row._count.dishId,
        };
      })
      .filter(Boolean);
  }

  /** 今日推荐：随机取若干道启用中的菜 */
  async recommend(familyId: string, userId: string, limit = 6) {
    await this.access.assertMember(familyId, userId);
    const total = await this.prisma.dish.count({ where: { familyId, status: 'ACTIVE' } });
    if (total === 0) return [];

    const skip = total > limit ? Math.floor(Math.random() * (total - limit)) : 0;
    const dishes = await this.prisma.dish.findMany({
      where: { familyId, status: 'ACTIVE' },
      skip,
      take: limit,
      include: { category: { select: { name: true } } },
    });

    return dishes.map((d) => ({
      id: d.id,
      name: d.name,
      coverImage: d.coverImage,
      dishType: d.dishType,
      spicyLevel: d.spicyLevel,
      cookingMinutes: d.cookingMinutes,
      categoryName: d.category.name,
    }));
  }

  private async findOrFail(dishId: string) {
    const dish = await this.prisma.dish.findUnique({ where: { id: dishId } });
    if (!dish || dish.status === 'DELETED') throw new NotFoundException('菜品不存在');
    return dish;
  }
}
