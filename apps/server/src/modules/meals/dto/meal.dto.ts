import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { MEAL_STATUSES, MEAL_TYPES } from '../../../common/constants';

export class CreateMealDto {
  @ApiProperty({ description: '活动标题', example: '周日家庭午餐' })
  @IsString()
  @IsNotEmpty({ message: '请填写活动标题' })
  @MaxLength(30, { message: '标题最多 30 个字' })
  title: string;

  @ApiPropertyOptional({ enum: MEAL_TYPES, default: 'DINNER' })
  @IsOptional()
  @IsIn(MEAL_TYPES as unknown as string[], { message: '用餐类型不合法' })
  mealType?: string;

  @ApiProperty({ description: '用餐日期 YYYY-MM-DD', example: '2026-12-13' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '用餐日期格式应为 YYYY-MM-DD' })
  mealDate: string;

  @ApiPropertyOptional({ description: '用餐时间 HH:mm', example: '18:30' })
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: '用餐时间格式应为 HH:mm' })
  mealTime?: string;

  @ApiPropertyOptional({ description: '用餐地点' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  location?: string;

  @ApiPropertyOptional({ description: '点菜截止时间（ISO 字符串）' })
  @IsOptional()
  @IsDateString({}, { message: '截止时间格式不正确' })
  deadlineAt?: string;

  @ApiPropertyOptional({ description: '备注' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @ApiPropertyOptional({ description: '每人每道菜最多份数', default: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(99)
  maxPerDish?: number;

  @ApiPropertyOptional({ description: '每人最多点几道菜' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  maxDishes?: number;

  @ApiPropertyOptional({ description: '是否向成员展示他人选择', default: true })
  @IsOptional()
  @IsBoolean()
  showOthers?: boolean;

  @ApiPropertyOptional({ description: '候选菜品 ID 列表（为空则全家庭菜品可选）' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  dishIds?: string[];

  @ApiPropertyOptional({ description: '参与成员用户 ID 列表（默认全体成员）' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  participantIds?: string[];
}

export class UpdateMealDto extends PartialType(CreateMealDto) {}

export class SelectionItemDto {
  @ApiProperty({ description: '菜品 ID' })
  @IsString()
  @IsNotEmpty()
  dishId: string;

  @ApiProperty({ description: '份数' })
  @IsInt()
  @Min(1, { message: '份数至少为 1' })
  @Max(99)
  quantity: number;

  @ApiPropertyOptional({ description: '备注，例如「少辣」' })
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: '备注最多 50 个字' })
  note?: string;
}

export class PutSelectionsDto {
  @ApiProperty({ type: [SelectionItemDto] })
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SelectionItemDto)
  items: SelectionItemDto[];

  @ApiPropertyOptional({ description: '代点菜的目标成员（仅管理员可用）' })
  @IsOptional()
  @IsString()
  targetUserId?: string;
}

export class AdjustmentItemDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  dishId: string;

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(999)
  finalQuantity: number;
}

export class ConfirmMealDto {
  @ApiPropertyOptional({ type: [AdjustmentItemDto], description: '管理员调整最终份数' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdjustmentItemDto)
  adjustments?: AdjustmentItemDto[];

  @ApiPropertyOptional({ description: '活动未截止时提前确认' })
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}

export class CancelMealDto {
  @ApiPropertyOptional({ description: '取消原因' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  reason?: string;
}

export class QueryMealsDto {
  @ApiPropertyOptional({ description: '状态筛选，逗号分隔', example: 'OPEN,CLOSED' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: '页码', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;
}

export class AddMealDishesDto {
  @ApiProperty({ description: '要加入本次活动的菜品 ID 列表' })
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  dishIds: string[];
}

export const MEAL_STATUS_LIST = MEAL_STATUSES;
