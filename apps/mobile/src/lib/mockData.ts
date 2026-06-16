/**
 * 화면용 목(mock) 데이터. 백엔드(market/asset/news)가 붙기 전 임시.
 * 추후 lib/apiClient + TanStack Query 로 대체한다.
 */
import type { Asset, Candle, MarketItem, NewsItem, Quiz } from '../types';

export const MOCK_USER = { name: '이상은' };

export const MOCK_QUIZ: Quiz = {
  id: 'q1',
  question: 'ETF와 펀드의 차이를 알고 계시나요?',
  answerRate: 30,
};

export const MOCK_NEWS: NewsItem[] = [
  { id: 'n1', title: "MBC '5시 뉴스'…경제 뉴스 중심 '5시 뉴스와 경제'", press: 'MBC 뉴스' },
  { id: 'n2', title: '비트코인, 한 주간 5% 상승…기관 매수세 유입', press: '머니투데이' },
  { id: 'n3', title: 'ETF와 펀드, 청소년이 알아야 할 차이점은?', press: '머니 그라피' },
  { id: 'n4', title: '美 금리 동결 전망에 위험자산 선호 심리 회복', press: '한국경제' },
];

export const MOCK_ASSETS: Asset[] = [
  { id: 'a1', type: 'STOCK', name: '테슬라', symbol: 'TSLA', quantityLabel: '10주', valuationKrw: 661889, changeRate: 0.3 },
  { id: 'a2', type: 'CRYPTO', name: '비트코인', symbol: 'BTC', quantityLabel: '10 BTC', valuationKrw: 661889, changeRate: -0.3 },
  { id: 'a3', type: 'ETF', name: 'KODEX 200', symbol: '069500', quantityLabel: '5주', valuationKrw: 142300, changeRate: 0.8 },
];

export const MOCK_MARKET: MarketItem[] = [
  { symbol: 'BTC', pair: 'BTC/KRW', nameKo: '비트코인', priceKrw: 138541000, changeAmount: -2426000, changeRate: -1.75 },
  { symbol: 'XRP', pair: 'XRP/KRW', nameKo: '리플', priceKrw: 3743, changeAmount: -20, changeRate: -0.53 },
  { symbol: 'ETC', pair: 'ETC/KRW', nameKo: '이더리움', priceKrw: 4600000, changeAmount: -307000, changeRate: -6.25 },
  { symbol: 'DOGE', pair: 'DOGE/KRW', nameKo: '도지코인', priceKrw: 490, changeAmount: -13.4, changeRate: -1.75 },
];

export function findMarketItem(symbol: string): MarketItem | undefined {
  return MOCK_MARKET.find((m) => m.symbol === symbol);
}

/** 캔들 차트용 목 데이터 — 시드 기반으로 결정적 생성(렌더마다 동일). */
export function generateCandles(count = 40, base = 2490): Candle[] {
  const candles: Candle[] = [];
  let prev = base;
  for (let i = 0; i < count; i++) {
    // 결정적 의사난수 (sin 조합)
    const r1 = Math.sin(i * 12.9898) * 43758.5453;
    const r2 = Math.sin(i * 78.233) * 12543.1234;
    const drift = (r1 - Math.floor(r1) - 0.45) * 6;
    const range = 2 + (r2 - Math.floor(r2)) * 5;
    const open = prev;
    const close = open + drift;
    const high = Math.max(open, close) + (r1 - Math.floor(r1)) * range;
    const low = Math.min(open, close) - (r2 - Math.floor(r2)) * range;
    candles.push({ time: i, open, high, low, close });
    prev = close;
  }
  return candles;
}
