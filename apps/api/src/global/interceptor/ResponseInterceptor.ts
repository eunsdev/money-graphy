import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { BaseResponse } from '../dto/BaseResponse';

/**
 * 컨트롤러가 반환한 순수 데이터(DTO)를 BaseResponse 로 감싸는 전역 인터셉터.
 * 컨트롤러는 BaseResponse 를 직접 만들지 않고 DTO 만 반환한다.
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor<unknown, BaseResponse<unknown>> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<unknown>,
  ): Observable<BaseResponse<unknown>> {
    const statusCode = context.switchToHttp().getResponse().statusCode as number;
    return next.handle().pipe(map((data) => BaseResponse.success(data ?? null, statusCode)));
  }
}
