import type { AssetType } from '../types';

/** 자산 탭 키 — 'ALL'(전체) + 자산 카테고리. */
export type AssetTabKey = 'ALL' | AssetType;

/** 주식/가상화폐/ETF 탭 정의. v1 은 가상화폐 중심 — 준비 중(주식·ETF)은 맨 뒤로. */
export const ASSET_TYPE_TABS: { key: AssetTabKey; label: string; disabled?: boolean }[] = [
  { key: 'ALL', label: '전체' },
  { key: 'CRYPTO', label: '가상화폐' },
  { key: 'STOCK', label: '주식', disabled: true },
  { key: 'ETF', label: 'ETF', disabled: true },
];

/** 거래소 이동 버튼 라벨. */
export const EXCHANGE_LABEL: Record<AssetTabKey, string> = {
  ALL: '거래소 이동',
  STOCK: '주식 거래소 이동',
  CRYPTO: '가상화폐 거래소 이동',
  ETF: 'ETF 거래소 이동',
};
