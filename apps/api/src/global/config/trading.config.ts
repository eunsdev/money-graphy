/** 모의 트레이딩 설정. */
export const tradingConfig = {
  /** 신규 사용자 시드머니 (KRW) */
  seedBalanceKrw: 10_000_000,
  /** USD/KRW 환율 캐시 유효시간 (ms) */
  exchangeRateCacheMs: 5 * 60 * 1000,
  /** 환율 스크래핑 실패 + 캐시도 없을 때 폴백 환율 */
  fallbackUsdKrw: 1350,
} as const;
