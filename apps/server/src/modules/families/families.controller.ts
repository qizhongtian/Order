import { Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUserId } from '../../common/decorators/current-user.decorator';
import { FamiliesService } from './families.service';

@ApiTags('个人菜谱')
@ApiBearerAuth()
@Controller('families')
export class FamiliesController {
  constructor(private readonly familiesService: FamiliesService) {}

  @Post('personal')
  @ApiOperation({ summary: '获取或创建当前用户的个人菜谱空间' })
  ensurePersonal(@CurrentUserId() userId: string) {
    return this.familiesService.ensurePersonal(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: '个人菜谱空间详情' })
  detail(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.familiesService.detail(id, userId);
  }

  @Get(':id/home')
  @ApiOperation({ summary: '个人首页聚合数据' })
  home(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.familiesService.home(id, userId);
  }
}