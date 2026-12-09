import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DIFFICULTIES, DISH_TYPES, SPICY_LEVELS } from '../../../common/constants';

export class IngredientItemDto {
  @ApiProperty({ description: '食材名称' })
  @IsString()
  @IsNotEmpty({ message: '请填写食材名称' })
  @MaxLength(20)
  name: string;

  @ApiPropertyOptional({ description: '用量，例如 200' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  quantity?: string;

  @ApiPropertyOptional({ description: '单位，例如 g / 个 / 根' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  unit?: string;

  @ApiPropertyOptional({ description: '备注' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  note?: string;
}

export class StepItemDto {
  @ApiProperty({ description: '步骤描述' })
  @IsString()
  @IsNotEmpty({ message: '请填写步骤内容' })
  @MaxLength(200)
  description: string;

  @ApiPropertyOptional({ description: '步骤图片' })
  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class CreateDishDto {
  @ApiProperty({ description: '菜名' })
  @IsString()
  @IsNotEmpty({ message: '请填写菜名' })
  @MaxLength(20, { message: '菜名最多 20 个字' })
  name: string;

  @ApiProperty({ description: '分类 ID' })
  @IsString()
  @IsNotEmpty({ message: '请选择分类' })
  categoryId: string;

  @ApiPropertyOptional({ description: '封面图' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverImage?: string;

  @ApiPropertyOptional({ description: '图片集' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional({ description: '描述' })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: '描述最多 200 个字' })
  description?: string;

  @ApiPropertyOptional({ enum: DISH_TYPES })
  @IsOptional()
  @IsIn(DISH_TYPES as unknown as string[], { message: '菜品类型不合法' })
  dishType?: string;

  @ApiPropertyOptional({ enum: DIFFICULTIES })
  @IsOptional()
  @IsIn(DIFFICULTIES as unknown as string[], { message: '难度不合法' })
  difficulty?: string;

  @ApiPropertyOptional({ description: '制作时间（分钟）' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  cookingMinutes?: number;

  @ApiPropertyOptional({ description: '适合人数' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  suitablePeople?: number;

  @ApiPropertyOptional({ enum: SPICY_LEVELS })
  @IsOptional()
  @IsIn(SPICY_LEVELS as unknown as string[], { message: '辣度不合法' })
  spicyLevel?: string;

  @ApiPropertyOptional({ description: '是否启用' })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ type: [IngredientItemDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IngredientItemDto)
  ingredients?: IngredientItemDto[];

  @ApiPropertyOptional({ type: [StepItemDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StepItemDto)
  steps?: StepItemDto[];
}

export class UpdateDishDto extends CreateDishDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  categoryId: string;
}

export class QueryDishesDto {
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

  @ApiPropertyOptional({ description: '搜索关键词（菜名 / 描述）' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  keyword?: string;

  @ApiPropertyOptional({ description: '分类 ID' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ enum: DISH_TYPES })
  @IsOptional()
  @IsString()
  dishType?: string;

  @ApiPropertyOptional({ enum: SPICY_LEVELS })
  @IsOptional()
  @IsString()
  spicyLevel?: string;

  @ApiPropertyOptional({ description: '排序：recent | name', default: 'recent' })
  @IsOptional()
  @IsString()
  sort?: string;
}
