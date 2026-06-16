import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MarketService } from '../service/MarketService';
import { ExchangeRateResponse } from '../dto/response/ExchangeRateResponse';

/** 시세 보조 정보. 실시간 코인 시세 자체는 클라가 Binance 에서 직접 받는다. */
@ApiTags('market')
@Controller({ path: 'market', version: '1' })
export class MarketController {
  constructor(private readonly marketService: MarketService) {}

  /** USD/KRW 환율 (클라 KRW 표시용) */
  @Get('exchange-rate')
  async exchangeRate(): Promise<ExchangeRateResponse> {
    return new ExchangeRateResponse(await this.marketService.getUsdKrwRate());
  }
}
