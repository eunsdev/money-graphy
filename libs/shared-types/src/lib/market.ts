/** market / order 도메인 공유 타입 — 거래소 시세, 차트, 매수/매도. (Figma 92-23, 92-137) */

/** 거래소 목록의 코인/종목 한 줄. */
export interface MarketItem {
  /** 심볼 (예: "BTC") */
  symbol: string;
  /** 마켓 페어 (예: "BTC/KRW") */
  pair: string;
  /** 한글명 (예: "비트코인") */
  nameKo: string;
  /** 현재가(원) */
  priceKrw: number;
  /** 전일 대비 변동액(원) */
  changeAmount: number;
  /** 전일 대비 변동률(%) */
  changeRate: number;
}

/** 캔들 차트 데이터 포인트. */
export interface Candle {
  /** epoch millis */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

/** 주문 방향 — 매수=BUY(빨강) / 매도=SELL(파랑). */
export type OrderSide = 'BUY' | 'SELL';

export interface PlaceOrderRequest {
  symbol: string;
  side: OrderSide;
  quantity: number;
  /** 지정가(원). 미지정 시 시장가. */
  priceKrw?: number;
}

export interface OrderResponse {
  id: string;
  symbol: string;
  side: OrderSide;
  quantity: number;
  filledPriceKrw: number;
  createdAt: string;
}
