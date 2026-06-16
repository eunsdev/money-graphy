import { BINANCE_BASE } from './config';

export interface BinancePrice {
  symbol: string;
  price: string;
}

export interface Binance24hr {
  symbol: string;
  priceChangePercent: string;
  lastPrice: string;
  quoteVolume: string;
}

/** 전체 심볼 현재가 (가벼움 — 폴링용). */
export async function fetchAllPrices(): Promise<BinancePrice[]> {
  const res = await fetch(`${BINANCE_BASE}/api/v3/ticker/price`);
  if (!res.ok) throw new Error(`Binance price ${res.status}`);
  return res.json() as Promise<BinancePrice[]>;
}

/** 전체 심볼 24시간 통계 (등락률·거래량 — 가끔 갱신). */
export async function fetch24hr(): Promise<Binance24hr[]> {
  const res = await fetch(`${BINANCE_BASE}/api/v3/ticker/24hr`);
  if (!res.ok) throw new Error(`Binance 24hr ${res.status}`);
  return res.json() as Promise<Binance24hr[]>;
}

export interface Kline {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

/** 캔들(klines). 값은 USDT 기준. */
export async function fetchKlines(symbol: string, interval = '15m', limit = 60): Promise<Kline[]> {
  const res = await fetch(
    `${BINANCE_BASE}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`,
  );
  if (!res.ok) throw new Error(`Binance klines ${res.status}`);
  const raw = (await res.json()) as unknown[][];
  return raw.map((k) => ({
    time: Number(k[0]),
    open: Number(k[1]),
    high: Number(k[2]),
    low: Number(k[3]),
    close: Number(k[4]),
  }));
}

export interface Timeframe {
  key: string;
  label: string;
  interval: string; // Binance 네이티브 interval
  limit: number;
  aggregate?: number; // 네이티브에 없는 봉(10분·1년)은 base 봉을 N개씩 합성
}

/** 차트 기간 선택지. Binance 미지원 봉(10분/1년)은 5분/1달 봉을 합쳐 만든다. */
export const TIMEFRAMES: Timeframe[] = [
  { key: '1m', label: '1분', interval: '1m', limit: 90 },
  { key: '5m', label: '5분', interval: '5m', limit: 90 },
  { key: '10m', label: '10분', interval: '5m', limit: 180, aggregate: 2 },
  { key: '15m', label: '15분', interval: '15m', limit: 90 },
  { key: '30m', label: '30분', interval: '30m', limit: 90 },
  { key: '1h', label: '1시간', interval: '1h', limit: 90 },
  { key: '6h', label: '6시간', interval: '6h', limit: 90 },
  { key: '1d', label: '1일', interval: '1d', limit: 90 },
  { key: '1w', label: '1주', interval: '1w', limit: 90 },
  { key: '1M', label: '1달', interval: '1M', limit: 36 },
  { key: '1y', label: '1년', interval: '1M', limit: 120, aggregate: 12 },
];

/** 연속한 캔들 N개를 1개로 합성 (open=첫, close=막, high=max, low=min). 끝에서부터 묶는다. */
function aggregateKlines(klines: Kline[], factor: number): Kline[] {
  if (factor <= 1) return klines;
  const out: Kline[] = [];
  // 최신 캔들이 온전한 묶음이 되도록 길이 % factor 만큼 앞을 버린다.
  const start = klines.length % factor;
  for (let i = start; i < klines.length; i += factor) {
    const group = klines.slice(i, i + factor);
    if (group.length === 0) continue;
    out.push({
      time: group[0].time,
      open: group[0].open,
      close: group[group.length - 1].close,
      high: Math.max(...group.map((g) => g.high)),
      low: Math.min(...group.map((g) => g.low)),
    });
  }
  return out;
}

/** 기간 선택지 기준 캔들 조회 (합성 포함). */
export async function fetchTimeframe(symbol: string, tf: Timeframe): Promise<Kline[]> {
  const klines = await fetchKlines(symbol, tf.interval, tf.limit);
  return tf.aggregate ? aggregateKlines(klines, tf.aggregate) : klines;
}

/** 심볼(BTCUSDT)에서 기초자산(BTC) 추출. */
export function baseAsset(symbol: string): string {
  return symbol.replace(/USDT$/, '');
}

/** 거래 가능한 USDT 현물 페어인지 (레버리지 토큰 제외). */
export function isSpotUsdt(symbol: string): boolean {
  return (
    symbol.endsWith('USDT') &&
    !/(UP|DOWN|BULL|BEAR)USDT$/.test(symbol)
  );
}
