import { ApiProperty } from '@nestjs/swagger';
import { Order, OrderSide, OrderStatus, OrderType } from '@prisma/client';

/** 주문 응답 (시장가/지정가 · 체결/대기/취소). */
export class OrderResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'BTCUSDT' })
  symbol: string;

  @ApiProperty({ enum: OrderSide })
  side: OrderSide;

  @ApiProperty({ enum: OrderType })
  type: OrderType;

  @ApiProperty({ enum: OrderStatus })
  status: OrderStatus;

  @ApiProperty({ example: 0.01 })
  quantity: number;

  @ApiProperty({ example: 95000000, nullable: true, description: '지정가 (KRW, 지정가 주문만)' })
  limitPriceKrw: number | null;

  @ApiProperty({ example: 95000000, nullable: true, description: '체결가 (KRW, 대기 중이면 null)' })
  priceKrw: number | null;

  @ApiProperty({ example: 950000, nullable: true, description: '체결 금액 (KRW, 대기 중이면 null)' })
  amountKrw: number | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ format: 'date-time', nullable: true })
  filledAt: string | null;

  constructor(order: Order) {
    this.id = order.id;
    this.symbol = order.symbol;
    this.side = order.side;
    this.type = order.type;
    this.status = order.status;
    this.quantity = Number(order.quantity);
    this.limitPriceKrw = order.limitPrice != null ? Number(order.limitPrice) : null;
    this.priceKrw = order.price != null ? Number(order.price) : null;
    this.amountKrw = order.amount != null ? Number(order.amount) : null;
    this.createdAt = order.createdAt.toISOString();
    this.filledAt = order.filledAt ? order.filledAt.toISOString() : null;
  }
}
