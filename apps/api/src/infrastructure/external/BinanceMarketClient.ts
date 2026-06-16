import { Injectable, Logger } from '@nestjs/common';
import { AxiosError } from 'axios';
import { externalHttp } from './httpClient';
import { ExchangeApiError } from '../../global/exception/ExchangeApiError';

// data-api.binance.vision = 지역제한 없는 공개 데이터 엔드포인트(클라와 동일).
// api.binance.com 은 한국 등에서 451 지역차단 → 체결 시 502 발생하므로 기본값으로 쓰지 않는다.
// env 로 오버라이드 가능 (테스트 목서버 등).
const BINANCE_BASE = process.env.BINANCE_BASE_URL ?? 'https://data-api.binance.vision';
const FETCH_TIMEOUT = 10_000;

/**
 * Binance public REST 클라이언트 (API 키 불필요).
 * 체결 시점에 서버가 직접 권위 가격을 조회하는 용도. axios 사용.
 */
@Injectable()
export class BinanceMarketClient {
  private readonly logger = new Logger(BinanceMarketClient.name);

  /** 심볼의 현재 체결가(USDT). 예: BTCUSDT */
  async getPriceUsdt(symbol: string): Promise<number> {
    const url = `${BINANCE_BASE}/api/v3/ticker/price`;
    try {
      const res = await externalHttp.get<{ symbol?: string; price?: string }>(url, {
        params: { symbol },
        timeout: FETCH_TIMEOUT,
      });
      const price = Number(res.data?.price);
      if (!Number.isFinite(price) || price <= 0) {
        throw new Error(`유효하지 않은 가격 응답: ${JSON.stringify(res.data)}`);
      }
      return price;
    } catch (err) {
      const detail = this.describe(err);
      this.logger.error(`Binance 가격 조회 실패 [${url}?symbol=${symbol}]: ${detail}`);
      if (err instanceof AxiosError && err.response?.status === 400) {
        throw new ExchangeApiError('binance', `상장되지 않은 심볼: ${symbol}`);
      }
      throw new ExchangeApiError('binance', detail);
    }
  }

  private describe(err: unknown): string {
    if (err instanceof AxiosError) {
      if (err.response) return `HTTP ${err.response.status}`;
      return `${err.code ?? 'NETWORK'}: ${err.message}`;
    }
    return err instanceof Error ? err.message : String(err);
  }
}
