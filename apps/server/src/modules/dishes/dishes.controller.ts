import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUserId } from '../../common/decorators/current-user.decorator';
import { DishesService } from './dishes.service';
import { CreateDishDto, QueryDishesDto, UpdateDishDto } from './dto/dish.dto';

@ApiTags('菜品')
@ApiBearerAuth()
@Controller()
export class DishesController {
  constructor(private readonly dishesService: DishesService) {}

  @Get('families/:familyId/dishes')
  @ApiOperation({ summary: '菜品列表（分页、搜索、筛选）' })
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

  @Post('families/:familyId/dishes')
  @ApiOperation({ summary: '新增菜品（管理员）' })
  create(
    @CurrentUserId() userId: string,
    @Param('familyId') familyId: string,
    @Body() dto: CreateDishDto,
  ) {
    return this.dishesService.create(familyId, userId, dto);
  }

  @Get('dishes/:id')
  @ApiOperation({ summary: '菜品详情' })
  detail(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.dishesService.detail(id, userId);
  }

  @Patch('dishes/:id')
  @ApiOperation({ summary: '修改菜品（管理员）' })
  update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateDishDto,
  ) {
    return this.dishesService.update(id, userId, dto);
  }

  @Delete('dishes/:id')
  @ApiOperation({ summary: '删除菜品（软删除，管理员）' })
  remove(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.dishesService.remove(id, userId);
  }
}
