import { ApiProperty } from '@nestjs/swagger';
import { OrderResponse } from './OrderResponse';
import { PlaceOrderResult } from '../../service/OrderService';

/** 체결 결과 — 주문 + 갱신된 잔액. */
export class PlaceOrderResponse {
  @ApiProperty({ type: OrderResponse })
  order: OrderResponse;

  @ApiProperty({ example: 9050000, description: '체결 후 현금 잔액 (KRW)' })
  balanceKrw: number;

  constructor(result: PlaceOrderResult) {
    this.order = new OrderResponse(result.order);
    this.balanceKrw = result.balanceKrw;
  }
}
