import { Injectable, Logger } from '@nestjs/common';
import Decimal from 'decimal.js';
import { ExchangeRateAdapter } from '../../../infrastructure/external/ExchangeRateAdapter';
import { tradingConfig } from '../../../global/config/trading.config';

@Injectable()
export class MarketService {
  private readonly logger = new Logger(MarketService.name);
  private cached: { rate: Decimal; at: number } | null = null;

  constructor(private readonly exchangeRate: ExchangeRateAdapter) {}

  /**
   * USD/KRW 환율. 5분 캐시 + 실패 시 마지막 성공값/폴백 상수로 견고하게 처리.
   * (체결 정확도용이자, 클라가 KRW 표시에 사용)
   */
  async getUsdKrwRate(): Promise<Decimal> {
    const now = Date.now();
    if (this.cached && now - this.cached.at < tradingConfig.exchangeRateCacheMs) {
      return this.cached.rate;
    }
    try {
      const rate = await this.exchangeRate.getUsdKrwRate();
      this.cached = { rate, at: now };
      return rate;
    } catch (err) {
      this.logger.warn(`환율 조회 실패, 폴백 사용: ${err instanceof Error ? err.message : err}`);
      if (this.cached) return this.cached.rate;
      return new Decimal(tradingConfig.fallbackUsdKrw);
    }
  }
}
