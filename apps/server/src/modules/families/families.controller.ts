import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUserId } from '../../common/decorators/current-user.decorator';
import {
  CreateFamilyDto,
  JoinFamilyDto,
  TransferOwnerDto,
  UpdateFamilyDto,
  UpdateMemberDto,
} from './dto/family.dto';
import { FamiliesService } from './families.service';

@ApiTags('家庭')
@ApiBearerAuth()
@Controller('families')
export class FamiliesController {
  constructor(private readonly familiesService: FamiliesService) {}

  @Post()
  @ApiOperation({ summary: '创建家庭' })
  create(@CurrentUserId() userId: string, @Body() dto: CreateFamilyDto) {
    return this.familiesService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: '我加入的家庭列表' })
  list(@CurrentUserId() userId: string) {
    return this.familiesService.listMine(userId);
  }

  @Post('join')
  @ApiOperation({ summary: '使用邀请码加入家庭' })
  join(@CurrentUserId() userId: string, @Body() dto: JoinFamilyDto) {
    return this.familiesService.join(userId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: '家庭详情' })
  detail(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.familiesService.detail(id, userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: '修改家庭资料（管理员）' })
  update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFamilyDto,
  ) {
    return this.familiesService.update(id, userId, dto);
  }

  @Get(':id/members')
  @ApiOperation({ summary: '家庭成员列表' })
  members(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.familiesService.members(id, userId);
  }

  @Post(':id/invites')
  @ApiOperation({ summary: '生成邀请码（管理员）' })
  invite(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.familiesService.createInvite(id, userId);
  }

  @Patch(':id/members/:memberId')
  @ApiOperation({ summary: '修改成员角色（管理员）' })
  updateMember(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateMemberDto,
  ) {
    return this.familiesService.updateMember(id, userId, memberId, dto);
  }

  @Delete(':id/members/:memberId')
  @ApiOperation({ summary: '移除成员 / 退出家庭' })
  removeMember(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Param('memberId') memberId: string,
  ) {
    return this.familiesService.removeMember(id, userId, memberId);
  }

  @Post(':id/transfer-owner')
  @ApiOperation({ summary: '移交家庭所有权' })
  transfer(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: TransferOwnerDto,
  ) {
    return this.familiesService.transferOwner(id, userId, dto);
  }

  @Get(':id/home')
  @ApiOperation({ summary: '首页聚合数据' })
  home(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.familiesService.home(id, userId);
  }
}
