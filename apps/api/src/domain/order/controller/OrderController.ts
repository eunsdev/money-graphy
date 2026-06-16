import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrderService } from '../service/OrderService';
import { PlaceOrderRequest } from '../dto/request/PlaceOrderRequest';
import { PlaceOrderResponse } from '../dto/response/PlaceOrderResponse';
import { OrderResponse } from '../dto/response/OrderResponse';
import { JwtAuthGuard } from '../../../global/guard/JwtAuthGuard';
import { CurrentUser } from '../../../global/decorator/CurrentUser';

@ApiTags('order')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'orders', version: '1' })
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  /** 매수/매도 (시장가=즉시 체결, 지정가=대기 후 서버 체결) */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async place(
    @CurrentUser() userId: string,
    @Body() request: PlaceOrderRequest,
  ): Promise<PlaceOrderResponse> {
    return new PlaceOrderResponse(await this.orderService.place(userId, request));
  }

  /** 내 주문 내역 (대기·체결·취소) */
  @Get()
  async list(@CurrentUser() userId: string): Promise<OrderResponse[]> {
    const orders = await this.orderService.list(userId);
    return orders.map((o) => new OrderResponse(o));
  }

  /** 대기 중인 지정가 주문 취소 */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async cancel(@CurrentUser() userId: string, @Param('id') id: string): Promise<void> {
    await this.orderService.cancel(userId, id);
  }
}
