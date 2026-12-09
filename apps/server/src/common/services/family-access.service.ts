import { ForbiddenException, Injectable } from '@nestjs/common';
import { FamilyMember } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { Role } from '../constants';

/**
 * 家庭数据隔离的唯一入口。
 * 任何涉及 familyId 的读写都必须先经过这里，禁止直接信任前端传来的 familyId。
 */
@Injectable()
export class FamilyAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async getMembership(familyId: string, userId: string): Promise<FamilyMember | null> {
    return this.prisma.familyMember.findUnique({
      where: { familyId_userId: { familyId, userId } },
    });
  }

  async assertMember(familyId: string, userId: string): Promise<FamilyMember> {
    const member = await this.getMembership(familyId, userId);
    if (!member || member.status !== 'ACTIVE') {
      throw new ForbiddenException('你不是该家庭的成员');
    }
    return member;
  }

  async assertRole(familyId: string, userId: string, roles: Role[]): Promise<FamilyMember> {
    const member = await this.assertMember(familyId, userId);
    if (!roles.includes(member.role as Role)) {
      throw new ForbiddenException('没有操作权限');
    }
    return member;
  }

  /** 管理员（OWNER / ADMIN） */
  async assertAdmin(familyId: string, userId: string): Promise<FamilyMember> {
    return this.assertRole(familyId, userId, ['OWNER', 'ADMIN']);
  }

  /** 仅家庭所有者 */
  async assertOwner(familyId: string, userId: string): Promise<FamilyMember> {
    return this.assertRole(familyId, userId, ['OWNER']);
  }

  /** 可写成员（排除 VIEWER） */
  async assertWritable(familyId: string, userId: string): Promise<FamilyMember> {
    const member = await this.assertMember(familyId, userId);
    if (member.role === 'VIEWER') throw new ForbiddenException('只读成员不能执行此操作');
    return member;
  }

  /** 校验资源归属：资源的 familyId 必须与当前家庭一致 */
  assertSameFamily(resourceFamilyId: string, familyId: string): void {
    if (resourceFamilyId !== familyId) {
      throw new ForbiddenException('无权访问该数据');
    }
  }
}
