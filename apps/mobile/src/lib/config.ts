import { Platform } from 'react-native';

/**
 * 백엔드 API 베이스. 시뮬레이터 → 호스트 localhost.
 * - iOS 시뮬레이터: localhost 가 호스트를 가리킴
 * - Android 에뮬레이터: 10.0.2.2 가 호스트
 * - 실기기: 호스트의 LAN IP 로 바꿔야 함 (예: http://192.168.0.x:3000)
 */
export const API_BASE =
  Platform.select({
    ios: 'http://localhost:3000/api/v1',
    android: 'http://10.0.2.2:3000/api/v1',
    default: 'http://localhost:3000/api/v1',
  }) ?? 'http://localhost:3000/api/v1';

/** Binance public 데이터 엔드포인트 (지역제한 적은 read-only 도메인). */
export const BINANCE_BASE = 'https://data-api.binance.vision';

/** 실시간 시세 폴링 주기 (ms) */
export const PRICE_POLL_MS = 5000;
