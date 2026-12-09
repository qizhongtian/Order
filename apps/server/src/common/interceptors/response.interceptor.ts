import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
  requestId: string;
}

/** 统一响应格式：{ code, message, data, requestId } */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiResponse<T>> {
    const req = context.switchToHttp().getRequest();
    const requestId = req.headers['x-request-id'] || randomUUID();
    req.requestId = requestId;

    return next.handle().pipe(
      map((data) => ({
        code: 'SUCCESS',
        message: 'ok',
        data: data ?? null,
        requestId,
      })),
    );
  }
}
