import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { Response } from 'express';

const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  405: 'METHOD_NOT_ALLOWED',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  422: 'UNPROCESSABLE_ENTITY',
  429: 'TOO_MANY_REQUESTS',
  500: 'INTERNAL_ERROR',
  502: 'BAD_GATEWAY',
  503: 'SERVICE_UNAVAILABLE',
  504: 'GATEWAY_TIMEOUT',
};

/** 统一异常处理：对外只暴露可读信息，详细堆栈仅写服务端日志 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest();
    const requestId = req?.requestId || randomUUID();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = '服务器开小差了，请稍后重试';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const payload = exception.getResponse() as any;
      if (typeof payload === 'string') {
        message = payload;
      } else if (payload) {
        const raw = payload.message;
        message = Array.isArray(raw) ? raw[0] : raw || exception.message;
        code = payload.code || CODE_BY_STATUS[status] || code;
      }
      if (!code || code === 'INTERNAL_ERROR') code = CODE_BY_STATUS[status] || code;
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        code = 'DUPLICATED';
        message = '数据已存在，请勿重复提交';
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        code = 'NOT_FOUND';
        message = '数据不存在或已被删除';
      } else if (exception.code === 'P2003') {
        status = HttpStatus.BAD_REQUEST;
        code = 'RELATION_ERROR';
        message = '存在关联数据，操作被拒绝';
      } else {
        this.logger.error(`Prisma ${exception.code}: ${exception.message}`);
      }
    } else {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    if (status >= 500) {
      this.logger.error(`[${requestId}] ${req?.method} ${req?.url} -> ${status} ${message}`);
    }

    res.status(status).json({ code, message, data: null, requestId });
  }
}
