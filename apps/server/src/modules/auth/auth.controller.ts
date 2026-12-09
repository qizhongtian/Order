import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { WechatLoginDto } from './dto/login.dto';

@ApiTags('登录')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('wechat-login')
  @ApiOperation({ summary: '微信小程序登录' })
  login(@Body() dto: WechatLoginDto) {
    return this.authService.wechatLogin(dto);
  }

  @Public()
  @Post('logout')
  @ApiOperation({ summary: '退出登录（客户端清除 token 即可）' })
  logout() {
    return { success: true };
  }
}
