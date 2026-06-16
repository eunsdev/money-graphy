import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * 도메인/비즈니스 규칙 위반을 표현하는 예외.
 * HttpException 을 확장하므로 전역 HttpExceptionFilter 가 일관되게 BaseResponse 로 변환한다.
 *
 * 사용 예) throw new BusinessException(HttpStatus.CONFLICT, '이미 가입된 이메일입니다.');
 */
export class BusinessException extends HttpException {
  constructor(status: HttpStatus, message: string) {
    super(message, status);
  }
}
