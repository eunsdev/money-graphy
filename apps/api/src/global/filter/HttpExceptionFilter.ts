import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BaseResponse } from '../dto/BaseResponse';

/**
 * 모든 미처리 예외를 BaseResponse(error) 로 변환하는 전역 필터.
 * - HttpException(및 BusinessException): 상태코드/메시지 추출
 * - ValidationPipe 의 message 배열: 첫 메시지 사용
 * - 그 외: 500 으로 처리(상세는 로그로만 남기고 응답엔 노출하지 않음)
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = '서버 내부 오류가 발생했습니다.';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const payload = exception.getResponse();
      if (typeof payload === 'string') {
        message = payload;
      } else if (payload && typeof payload === 'object') {
        const raw = (payload as { message?: string | string[] }).message;
        message = Array.isArray(raw) ? raw[0] : raw ?? exception.message;
      }
    } else {
      this.logger.error(exception);
    }

    response.status(status).json(BaseResponse.error(status, message));
  }
}
