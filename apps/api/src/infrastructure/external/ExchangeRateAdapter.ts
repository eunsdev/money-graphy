import { Injectable } from '@nestjs/common';
import { AxiosError } from 'axios';
import Decimal from 'decimal.js';
import { externalHttp } from './httpClient';
import { ExchangeApiError } from '../../global/exception/ExchangeApiError';

const NAVER_FINANCE_URL = 'https://finance.naver.com/marketindex/';
const FETCH_TIMEOUT = 10_000;

/**
 * 네이버 금융에서 USD/KRW 환율을 스크래핑하는 어댑터. axios 사용.
 * (캐시/폴백은 상위 MarketService 에서 처리한다.)
 */
@Injectable()
export class ExchangeRateAdapter {
  /** 네이버 금융에서 USD/KRW 환율 스크래핑 */
  async getUsdKrwRate(): Promise<Decimal> {
    try {
      const res = await externalHttp.get<ArrayBuffer>(NAVER_FINANCE_URL, {
        responseType: 'arraybuffer',
        timeout: FETCH_TIMEOUT,
      });
      // 네이버 금융은 euc-kr 인코딩
      const html = new TextDecoder('euc-kr').decode(new Uint8Array(res.data));
      const rate = this.parseUsdKrw(html);
      if (!rate) {
        throw new Error('네이버 금융에서 USD/KRW 환율을 찾을 수 없음');
      }
      return new Decimal(rate);
    } catch (err) {
      const detail =
        err instanceof AxiosError
          ? err.response
            ? `HTTP ${err.response.status}`
            : `${err.code ?? 'NETWORK'}: ${err.message}`
          : err instanceof Error
            ? err.message
            : String(err);
      throw new ExchangeApiError('exchangeRate', detail);
    }
  }

  private parseUsdKrw(html: string): string | null {
    // "미국 USD" 이후 <span class="value">1,234.56</span> 에서 값 추출
    const usdIndex = html.indexOf('미국 USD');
    if (usdIndex === -1) return null;
    const afterUsd = html.substring(usdIndex);
    const valueMatch = afterUsd.match(/<span\s+class="value">([\d,]+\.?\d*)<\/span>/);
    if (!valueMatch) return null;
    return valueMatch[1].replace(/,/g, '');
  }
}
