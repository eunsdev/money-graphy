/** 금액/퍼센트 포맷 유틸. */

export function formatKrw(value: number): string {
  return `${Math.round(value).toLocaleString('ko-KR')}원`;
}

/** 시세 표시용 KRW — 소액 코인은 소수점/유효숫자로 표시. */
export function formatPriceKrw(value: number): string {
  if (!Number.isFinite(value)) return '-';
  if (value >= 100) return `${Math.round(value).toLocaleString('ko-KR')}원`;
  if (value >= 1) return `${value.toFixed(2)}원`;
  return `${Number(value.toPrecision(3))}원`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString('ko-KR');
}

/** 등락률 → "+0.3%" / "-1.75%" */
export function formatPercentSigned(rate: number): string {
  const sign = rate > 0 ? '+' : '';
  return `${sign}${rate.toFixed(2)}%`;
}

/** 코인 수량 — 최대 8자리, 불필요한 0 제거. */
export function formatQuantity(q: number): string {
  if (!Number.isFinite(q)) return '0';
  return Number(q.toFixed(8)).toString();
}

/** 변동액 → "+1,200원" / "-2,426,000원" */
export function formatChangeAmount(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toLocaleString('ko-KR')}원`;
}
