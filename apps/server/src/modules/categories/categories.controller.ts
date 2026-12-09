import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUserId } from '../../common/decorators/current-user.decorator';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, SortCategoriesDto, UpdateCategoryDto } from './dto/category.dto';

@ApiTags('菜品分类')
@ApiBearerAuth()
@Controller()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get('families/:familyId/categories')
  @ApiOperation({ summary: '分类列表' })
  list(@CurrentUserId() userId: string, @Param('familyId') familyId: string) {
    return this.categoriesService.list(familyId, userId);
  }

  @Post('families/:familyId/categories')
  @ApiOperation({ summary: '新增分类（管理员）' })
  create(
    @CurrentUserId() userId: string,
    @Param('familyId') familyId: string,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.categoriesService.create(familyId, userId, dto);
  }

  @Post('families/:familyId/categories/sort')
  @ApiOperation({ summary: '分类排序（管理员）' })
  sort(
    @CurrentUserId() userId: string,
    @Param('familyId') familyId: string,
    @Body() dto: SortCategoriesDto,
  ) {
    return this.categoriesService.sort(familyId, userId, dto);
  }

  @Patch('categories/:id')
  @ApiOperation({ summary: '修改分类（管理员）' })
  update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, userId, dto);
  }

  @Delete('categories/:id')
  @ApiOperation({ summary: '删除分类（管理员）' })
  remove(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.categoriesService.remove(id, userId);
  }
}
