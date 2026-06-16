import { HttpStatus } from '@nestjs/common';
import { BusinessException } from './BusinessException';

/**
 * 외부 시세/환율 API 연동 실패 (Binance, 네이버 환율 등).
 * 502 Bad Gateway 로 응답한다.
 */
export class ExchangeApiError extends BusinessException {
  constructor(source: string, detail: string) {
    super(HttpStatus.BAD_GATEWAY, `외부 연동 실패(${source}): ${detail}`);
  }
}
