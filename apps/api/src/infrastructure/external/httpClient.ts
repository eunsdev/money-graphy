import axios from 'axios';
import { Agent } from 'node:https';

/**
 * 외부 호출용 공용 axios 인스턴스.
 * - 브라우저 User-Agent: 일부 WAF/CDN(data-api.binance.vision 등)이 비-브라우저 UA 연결을 ECONNRESET 으로 끊는 것 방지.
 * - IPv4 강제(family:4): IPv6 경로가 깨진 환경에서의 ECONNRESET 방지.
 */
export const externalHttp = axios.create({
  timeout: 10_000,
  httpsAgent: new Agent({ keepAlive: true, family: 4 }),
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    Accept: '*/*',
    'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
  },
});
