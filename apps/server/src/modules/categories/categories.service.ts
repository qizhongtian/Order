import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../../common/services/audit.service';
import { FamilyAccessService } from '../../common/services/family-access.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCategoryDto, SortCategoriesDto, UpdateCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: FamilyAccessService,
    private readonly audit: AuditService,
  ) {}

  async list(familyId: string, userId: string) {
    await this.access.assertMember(familyId, userId);
    const categories = await this.prisma.dishCategory.findMany({
      where: { familyId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { dishes: { where: { status: 'ACTIVE' } } } } },
    });

    return categories.map((c) => ({
      id: c.id,
      name: c.name,
      icon: c.icon,
      color: c.color,
      sortOrder: c.sortOrder,
      isDefault: c.isDefault,
      status: c.status,
      dishCount: c._count.dishes,
    }));
  }

  async create(familyId: string, userId: string, dto: CreateCategoryDto) {
    await this.access.assertAdmin(familyId, userId);
    const exists = await this.prisma.dishCategory.findUnique({
      where: { familyId_name: { familyId, name: dto.name.trim() } },
    });
    if (exists) throw new BadRequestException('该分类已存在');

    const max = await this.prisma.dishCategory.aggregate({
      where: { familyId },
      _max: { sortOrder: true },
    });

    const category = await this.prisma.dishCategory.create({
      data: {
        familyId,
        name: dto.name.trim(),
        icon: dto.icon || null,
        color: dto.color || null,
        sortOrder: dto.sortOrder ?? (max._max.sortOrder ?? 0) + 1,
      },
    });

    await this.audit.log({
      actorUserId: userId,
      familyId,
      action: 'CATEGORY_CREATED',
      targetType: 'CATEGORY',
      targetId: category.id,
      metadata: { name: category.name },
    });
    return category;
  }

  async update(categoryId: string, userId: string, dto: UpdateCategoryDto) {
    const category = await this.findOrFail(categoryId);
    await this.access.assertAdmin(category.familyId, userId);

    if (dto.name && dto.name.trim() !== category.name) {
      const exists = await this.prisma.dishCategory.findUnique({
        where: { familyId_name: { familyId: category.familyId, name: dto.name.trim() } },
      });
      if (exists) throw new BadRequestException('该分类已存在');
    }

    const updated = await this.prisma.dishCategory.update({
      where: { id: categoryId },
      data: {
        name: dto.name?.trim(),
        icon: dto.icon,
        color: dto.color,
        sortOrder: dto.sortOrder,
        status: dto.enabled === undefined ? undefined : dto.enabled ? 'ACTIVE' : 'DISABLED',
      },
    });

    await this.audit.log({
      actorUserId: userId,
      familyId: category.familyId,
      action: 'CATEGORY_UPDATED',
      targetType: 'CATEGORY',
      targetId: categoryId,
    });
    return updated;
  }

  async remove(categoryId: string, userId: string) {
    const category = await this.findOrFail(categoryId);
    await this.access.assertAdmin(category.familyId, userId);

    const dishCount = await this.prisma.dish.count({
      where: { categoryId, status: { not: 'DELETED' } },
    });
    if (dishCount > 0) {
      throw new BadRequestException(`该分类下还有 ${dishCount} 道菜，请先移动或删除菜品`);
    }
    if (category.isDefault) {
      throw new BadRequestException('默认分类不能删除，可以改名或停用');
    }

    await this.prisma.dishCategory.delete({ where: { id: categoryId } });
    await this.audit.log({
      actorUserId: userId,
      familyId: category.familyId,
      action: 'CATEGORY_DELETED',
      targetType: 'CATEGORY',
      targetId: categoryId,
      metadata: { name: category.name },
    });
    return { success: true };
  }

  async sort(familyId: string, userId: string, dto: SortCategoriesDto) {
    await this.access.assertAdmin(familyId, userId);
    const categories = await this.prisma.dishCategory.findMany({
      where: { familyId },
      select: { id: true },
    });
    const owned = new Set(categories.map((c) => c.id));
    if (dto.ids.some((id) => !owned.has(id))) throw new BadRequestException('分类不属于当前家庭');

    await this.prisma.$transaction(
      dto.ids.map((id, index) =>
        this.prisma.dishCategory.update({ where: { id }, data: { sortOrder: index } }),
      ),
    );
    return { success: true };
  }

  private async findOrFail(categoryId: string) {
    const category = await this.prisma.dishCategory.findUnique({ where: { id: categoryId } });
    if (!category) throw new NotFoundException('分类不存在');
    return category;
  }
}
