/** asset 도메인 공유 타입 — 보유 자산 포트폴리오. (Figma 57-6, 88-47) */

/** 자산 카테고리 — 주식 / 가상화폐 / ETF 탭. */
export type AssetType = 'STOCK' | 'CRYPTO' | 'ETF';

/** 보유 종목 한 줄 (예: 테슬라 10주, 비트코인 10 BTC). */
export interface Asset {
  id: string;
  type: AssetType;
  /** 종목명 (예: "테슬라", "비트코인") */
  name: string;
  /** 심볼/티커 (예: "TSLA", "BTC") */
  symbol: string;
  /** 보유 수량 */
  quantity: number;
  /** 평가 금액(원) */
  valuationKrw: number;
  /** 등락률(%) — 음수면 하락 */
  changeRate: number;
}

/** 포트폴리오 요약 (보유 자산 총합). */
export interface Portfolio {
  totalValuationKrw: number;
  assets: Asset[];
}
