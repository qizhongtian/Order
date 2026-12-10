import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { WechatLoginDto } from './dto/login.dto';

interface Jscode2SessionResult {
  openid?: string;
  unionid?: string;
  session_key?: string;
  errcode?: number;
  errmsg?: string;
}

/** 对外返回的用户信息，永远不包含 openid / unionid */
export interface PublicUser {
  id: string;
  nickname: string | null;
  avatarUrl: string | null;
  createdAt: Date;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async wechatLogin(dto: WechatLoginDto) {
    const { openid, unionid } = await this.resolveWechatIdentity(dto);

    const user = await this.prisma.user.upsert({
      where: { openid },
      create: {
        openid,
        unionid,
        nickname: dto.nickname || '家人',
        avatarUrl: dto.avatarUrl || null,
      },
      update: {
        unionid: unionid ?? undefined,
      },
    });

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('账号已被停用');
    }

    const token = await this.jwt.signAsync({ sub: user.id });
    return { token, user: this.toPublicUser(user) };
  }

  /** 用 code 换取微信身份；未配置 AppID 时进入本地调试模式 */
  private async resolveWechatIdentity(
    dto: WechatLoginDto,
  ): Promise<{ openid: string; unionid?: string }> {
    const appid = this.config.get<string>('WECHAT_APPID');
    const secret = this.config.get<string>('WECHAT_SECRET');

    if (appid && secret) {
      const url =
        'https://api.weixin.qq.com/sns/jscode2session' +
        `?appid=${encodeURIComponent(appid)}` +
        `&secret=${encodeURIComponent(secret)}` +
        `&js_code=${encodeURIComponent(dto.code)}` +
        '&grant_type=authorization_code';

      const doFetch = (globalThis as any).fetch as typeof fetch;
      const resp = await doFetch(url);
      const data = (await resp.json()) as Jscode2SessionResult;

      if (!data.openid) {
        this.logger.warn(`微信登录失败: ${data.errcode} ${data.errmsg}`);
        throw new UnauthorizedException(`微信登录失败：${data.errmsg || 'code 无效'}`);
      }
      return { openid: data.openid, unionid: data.unionid };
    }

    if (this.config.get<string>('ALLOW_DEV_LOGIN') !== 'true') {
      throw new ServiceUnavailableException('服务端尚未配置微信登录凭证');
    }

    // 兜底：生产环境绝不允许调试登录，即使 ALLOW_DEV_LOGIN 被误设为 true。
    // 这样即便部署时漏配凭证，也只会登录失败，而不会让任何人伪造身份。
    if (this.config.get<string>('NODE_ENV') === 'production') {
      this.logger.error('生产环境禁止本地调试登录，请配置 WECHAT_APPID 与 WECHAT_SECRET');
      throw new ServiceUnavailableException('服务端尚未配置微信登录凭证');
    }

    // 本地调试模式：用稳定的 devId 模拟 openid，避免每次登录变成新用户
    const devId = (dto.devId || 'local').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'local';
    this.logger.warn(`本地调试登录: dev_${devId}`);
    return { openid: `dev_${devId}` };
  }

  toPublicUser(user: {
    id: string;
    nickname: string | null;
    avatarUrl: string | null;
    createdAt: Date;
  }): PublicUser {
    return {
      id: user.id,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
    };
  }
}
