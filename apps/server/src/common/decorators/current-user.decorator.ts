import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** 注入当前登录用户 ID */
export const CurrentUserId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest();
    return req.user?.sub;
  },
);
