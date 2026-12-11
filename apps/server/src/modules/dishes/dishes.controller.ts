import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUserId } from '../../common/decorators/current-user.decorator';
import { DishesService } from './dishes.service';
import { QueryDishesDto } from './dto/dish.dto';

@ApiTags('内置菜谱')
@ApiBearerAuth()
@Controller()
export class DishesController {
  constructor(private readonly dishesService: DishesService) {}

  @Get('menu-templates')
  @ApiOperation({ summary: '内置菜单模板列表' })
  menuTemplates() {
    return this.dishesService.listMenuTemplates();
  }

  @Get('families/:familyId/dishes')
  @ApiOperation({ summary: '内置菜谱列表（只读）' })
  list(
    @CurrentUserId() userId: string,
    @Param('familyId') familyId: string,
    @Query() query: QueryDishesDto,
  ) {
    return this.dishesService.list(familyId, userId, query);
  }

  @Get('families/:familyId/dishes/recent')
  @ApiOperation({ summary: '最近点过的菜' })
  recent(@CurrentUserId() userId: string, @Param('familyId') familyId: string) {
    return this.dishesService.recent(familyId, userId, 10);
  }

  @Get('families/:familyId/dishes/recommend')
  @ApiOperation({ summary: '今日推荐' })
  recommend(@CurrentUserId() userId: string, @Param('familyId') familyId: string) {
    return this.dishesService.recommend(familyId, userId, 6);
  }

  @Get('dishes/:id')
  @ApiOperation({ summary: '内置菜谱详情（只读）' })
  detail(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.dishesService.detail(id, userId);
  }
}