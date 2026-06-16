/** API 공통 타입 — mobile ↔ api 가 공유한다. */

/** 표준 API 응답 래퍼 (global ResponseInterceptor 와 형태를 맞춘다). */
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

/** 페이지네이션 요청/응답. */
export interface PageRequest {
  page: number;
  size: number;
}

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
}

/** 등락 방향 — UI 색상(상승/하락/보합) 분기에 사용. */
export type PriceDirection = 'UP' | 'DOWN' | 'FLAT';
