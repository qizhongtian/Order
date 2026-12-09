import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class WechatLoginDto {
  @ApiProperty({ description: 'wx.login() 返回的临时 code' })
  @IsString()
  @IsNotEmpty({ message: '缺少登录 code' })
  code: string;

  @ApiPropertyOptional({ description: '本地调试用设备标识（未配置 AppID 时模拟 openid）' })
  @IsOptional()
  @IsString()
  devId?: string;

  @ApiPropertyOptional({ description: '昵称' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  nickname?: string;

  @ApiPropertyOptional({ description: '头像地址' })
  @IsOptional()
  @IsString()
  avatarUrl?: string;
}
