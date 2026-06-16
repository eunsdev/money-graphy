import { ApiProperty } from '@nestjs/swagger';
import Decimal from 'decimal.js';

/** USD/KRW 환율 응답. 클라가 (Binance USDT가 × usdKrw)로 KRW 표시. */
export class ExchangeRateResponse {
  @ApiProperty({ example: 1385.5, description: 'USD/KRW 환율' })
  usdKrw: number;

  constructor(rate: Decimal) {
    this.usdKrw = rate.toNumber();
  }
}
