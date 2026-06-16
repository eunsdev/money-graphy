/**
 * 모바일 도메인 타입. libs/shared-types 의 모델과 형태를 맞춘다.
 * (추후 @money-graphy/shared-types 로 대체 가능)
 */

export type AssetType = 'STOCK' | 'CRYPTO' | 'ETF';

export interface Asset {
  id: string;
  type: AssetType;
  name: string; //   예: 테슬라, 비트코인
  symbol: string; // 예: TSLA, BTC
  quantityLabel: string; // 예: "10주", "10 BTC"
  valuationKrw: number;
  changeRate: number; // 음수면 하락
}

export interface MarketItem {
  symbol: string;
  pair: string; //   예: BTC/KRW
  nameKo: string; // 예: 비트코인
  priceKrw: number;
  changeAmount: number;
  changeRate: number;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface NewsItem {
  id: string;
  title: string;
  press: string; // 예: MBC 뉴스
  thumbnailUrl?: string;
}

export interface Quiz {
  id: string;
  question: string;
  answerRate: number; // 0~100 (%)
}
