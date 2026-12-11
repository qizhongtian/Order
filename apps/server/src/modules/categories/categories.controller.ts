import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUserId } from '../../common/decorators/current-user.decorator';
import { CategoriesService } from './categories.service';

@ApiTags('固定分类')
@ApiBearerAuth()
@Controller()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get('families/:familyId/categories')
  @ApiOperation({ summary: '固定分类列表（只读）' })
  list(@CurrentUserId() userId: string, @Param('familyId') familyId: string) {
    return this.categoriesService.list(familyId, userId);
  }
}