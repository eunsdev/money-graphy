import { Module } from '@nestjs/common';
import { OrderController } from './controller/OrderController';
import { OrderService } from './service/OrderService';
import { MarketModule } from '../market/market.module';

// PrismaService, BinanceMarketClient, JwtAuthGuard 는 전역 CoreModule 제공.
// MarketService(환율)는 MarketModule 에서 가져온다.
@Module({
  imports: [MarketModule],
  controllers: [OrderController],
  providers: [OrderService],
})
export class OrderModule {}
