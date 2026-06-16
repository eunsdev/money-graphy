import { ApiProperty } from '@nestjs/swagger';
import { Holding } from '@prisma/client';

/**
 * 보유 코인 응답. 평가액은 클라가 (quantity × 실시간가)로 계산한다(서버 부하 절감).
 */
export class HoldingResponse {
  @ApiProperty({ example: 'BTCUSDT' })
  symbol: string;

  @ApiProperty({ example: 0.5, description: '보유 수량' })
  quantity: number;

  @ApiProperty({ example: 95000000, description: '평단가 (KRW)' })
  avgBuyPriceKrw: number;

  constructor(holding: Holding) {
    this.symbol = holding.symbol;
    this.quantity = Number(holding.quantity);
    this.avgBuyPriceKrw = Number(holding.avgBuyPrice);
  }
}
