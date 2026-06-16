import { Module } from '@nestjs/common';
import { MarketController } from './controller/MarketController';
import { MarketService } from './service/MarketService';

// ExchangeRateAdapter 는 전역 CoreModule 에서 제공.
@Module({
  controllers: [MarketController],
  providers: [MarketService],
  exports: [MarketService],
})
export class MarketModule {}
