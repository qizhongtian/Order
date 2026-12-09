import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ROLES } from '../../../common/constants';

export class CreateFamilyDto {
  @ApiProperty({ description: '家庭名称', example: '温暖小家' })
  @IsString()
  @IsNotEmpty({ message: '请填写家庭名称' })
  @MinLength(1)
  @MaxLength(20, { message: '家庭名称最多 20 个字' })
  name: string;

  @ApiPropertyOptional({ description: '家庭头像' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  avatarUrl?: string;
}

export class UpdateFamilyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20, { message: '家庭名称最多 20 个字' })
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  avatarUrl?: string;

  @ApiPropertyOptional({ description: '家庭公告' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: '公告最多 100 个字' })
  announcement?: string;
}

export class JoinFamilyDto {
  @ApiProperty({ description: '邀请码' })
  @IsString()
  @IsNotEmpty({ message: '请填写邀请码' })
  @MaxLength(16)
  code: string;
}

export class UpdateMemberDto {
  @ApiProperty({ description: '新角色', enum: ROLES })
  @IsIn(['ADMIN', 'MEMBER', 'VIEWER'], { message: '角色不合法' })
  role: string;
}

export class TransferOwnerDto {
  @ApiProperty({ description: '新所有者的成员记录 ID' })
  @IsString()
  @IsNotEmpty()
  memberId: string;
}
