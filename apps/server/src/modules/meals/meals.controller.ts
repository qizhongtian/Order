import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUserId } from '../../common/decorators/current-user.decorator';
import {
  AddMealDishesDto,
  CancelMealDto,
  ConfirmMealDto,
  CreateMealDto,
  PutSelectionsDto,
  QueryMealsDto,
  UpdateMealDto,
} from './dto/meal.dto';
import { MealsService } from './meals.service';

@ApiTags('点菜活动')
@ApiBearerAuth()
@Controller()
export class MealsController {
  constructor(private readonly mealsService: MealsService) {}

  @Get('families/:familyId/meals')
  @ApiOperation({ summary: '活动列表（支持状态筛选）' })
  list(
    @CurrentUserId() userId: string,
    @Param('familyId') familyId: string,
    @Query() query: QueryMealsDto,
  ) {
    return this.mealsService.list(familyId, userId, query);
  }

  @Post('families/:familyId/meals')
  @ApiOperation({ summary: '创建点菜活动（管理员）' })
  create(
    @CurrentUserId() userId: string,
    @Param('familyId') familyId: string,
    @Body() dto: CreateMealDto,
  ) {
    return this.mealsService.create(familyId, userId, dto);
  }

  @Post('families/:familyId/meals/from/:sourceMealId')
  @ApiOperation({ summary: '复制历史菜单创建新活动（管理员）' })
  copy(
    @CurrentUserId() userId: string,
    @Param('familyId') familyId: string,
    @Param('sourceMealId') sourceMealId: string,
  ) {
    return this.mealsService.copyFrom(familyId, userId, sourceMealId);
  }

  @Get('me/meals')
  @ApiOperation({ summary: '我的点菜记录' })
  myMeals(
    @CurrentUserId() userId: string,
    @Query('type') type: 'joined' | 'created',
    @Query() query: QueryMealsDto,
  ) {
    return this.mealsService.myMeals(userId, type === 'created' ? 'created' : 'joined', query);
  }

  @Get('meals/:id')
  @ApiOperation({ summary: '活动详情' })
  detail(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.mealsService.detail(id, userId);
  }

  @Patch('meals/:id')
  @ApiOperation({ summary: '修改活动（管理员）' })
  update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMealDto,
  ) {
    return this.mealsService.update(id, userId, dto);
  }

  @Post('meals/:id/publish')
  @ApiOperation({ summary: '发布活动' })
  publish(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.mealsService.publish(id, userId);
  }

  @Post('meals/:id/close')
  @ApiOperation({ summary: '截止点菜' })
  close(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.mealsService.close(id, userId);
  }

  @Post('meals/:id/cancel')
  @ApiOperation({ summary: '取消活动' })
  cancel(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: CancelMealDto,
  ) {
    return this.mealsService.cancel(id, userId, dto);
  }

  @Post('meals/:id/complete')
  @ApiOperation({ summary: '标记用餐完成' })
  complete(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.mealsService.complete(id, userId);
  }

  @Post('meals/:id/dishes')
  @ApiOperation({ summary: '把菜品加入本次活动（管理员）' })
  addDishes(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: AddMealDishesDto,
  ) {
    return this.mealsService.addDishes(id, userId, dto);
  }

  @Delete('meals/:id/dishes/:dishId')
  @ApiOperation({ summary: '从本次活动移除菜品（管理员）' })
  removeDish(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Param('dishId') dishId: string,
  ) {
    return this.mealsService.removeDish(id, userId, dishId);
  }

  @Put('meals/:id/selections')
  @ApiOperation({ summary: '提交 / 更新我的点菜（全量覆盖）' })
  putSelections(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: PutSelectionsDto,
  ) {
    return this.mealsService.putSelections(id, userId, dto);
  }

  @Get('meals/:id/selections')
  @ApiOperation({ summary: '点菜明细' })
  selections(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.mealsService.selections(id, userId);
  }

  @Get('meals/:id/my-selections')
  @ApiOperation({ summary: '我的点菜' })
  mySelections(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.mealsService.mySelections(id, userId);
  }

  @Get('meals/:id/summary')
  @ApiOperation({ summary: '菜单汇总（按菜品 / 按成员）' })
  summary(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.mealsService.summary(id, userId);
  }

  @Post('meals/:id/confirm')
  @ApiOperation({ summary: '确认最终菜单（管理员）' })
  confirm(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: ConfirmMealDto,
  ) {
    return this.mealsService.confirm(id, userId, dto);
  }

  @Get('meals/:id/snapshots')
  @ApiOperation({ summary: '已确认菜单快照' })
  snapshots(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.mealsService.snapshots(id, userId);
  }
}
