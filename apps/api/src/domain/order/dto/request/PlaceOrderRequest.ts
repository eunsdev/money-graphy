import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsPositive, IsString, Matches, ValidateIf } from 'class-validator';
import { OrderSide, OrderType } from '@prisma/client';

/**
 * 매수/매도 요청.
 * - 시장가(MARKET): 가격을 받지 않는다 — 서버가 체결 시점에 직접 시세를 조회해 결정(무결성).
 * - 지정가(LIMIT): limitPriceKrw 를 받아 대기시키고, 시세가 조건에 닿으면 서버가 체결한다.
 */
export class PlaceOrderRequest {
  @ApiProperty({ example: 'BTCUSDT', description: 'Binance 심볼(USDT 페어)' })
  @IsString()
  @Matches(/^[A-Z0-9]{5,20}$/, { message: '올바른 심볼이 아닙니다 (예: BTCUSDT)' })
  symbol!: string;

  @ApiProperty({ enum: OrderSide, example: 'BUY' })
  @IsEnum(OrderSide)
  side!: OrderSide;

  @ApiProperty({ enum: OrderType, example: 'MARKET', default: 'MARKET', required: false })
  @IsOptional()
  @IsEnum(OrderType)
  type?: OrderType;

  @ApiProperty({ example: 0.01, description: '수량' })
  @IsPositive({ message: '수량은 0보다 커야 합니다.' })
  quantity!: number;

  @ApiProperty({
    example: 95000000,
    required: false,
    description: '지정가 KRW (type=LIMIT 일 때 필수)',
  })
  @ValidateIf((o) => o.type === 'LIMIT')
  @IsPositive({ message: '지정가는 0보다 커야 합니다.' })
  limitPriceKrw?: number;
}
