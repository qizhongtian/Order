import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';
import { PrismaService } from './prisma/prisma.service';

/**
 * 健康检查。
 *
 * 注意：这里**不经过全局 api/v1 前缀**，实际路径是 `/health` 而非 `/api/v1/health`。
 * 故意放在根路径的原因：
 *   - 云托管 / Nginx / Docker HEALTHCHECK 的探针配置更简单，不依赖业务前缀
 *   - 业务前缀将来若改版本（v1 → v2），探针配置不用跟着动
 *
 * 启动日志里会打印 `HealthController {/api/v1/health}`，那是 Nest 按控制器名解析出的
 * 名义路径，紧接着的 `Mapped {/health, GET}` 才是真实路径，别被前者误导。
 *
 * 内部会执行 SELECT 1，所以它同时也是一次数据库连通性检查。
 */
@ApiTags('健康检查')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: '健康检查（用于容器探活与 Nginx 探活）' })
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
