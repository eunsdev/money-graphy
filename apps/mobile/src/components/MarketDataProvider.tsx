import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { fetch24hr, fetchAllPrices, isSpotUsdt } from '../lib/binance';
import { fetchMarketCaps } from '../lib/coingecko';
import { api } from '../lib/apiClient';
import { PRICE_POLL_MS } from '../lib/config';

export interface Ticker {
  priceUsdt: number;
  changePct: number;
  quoteVolume: number;
}

interface MarketDataValue {
  tickers: Record<string, Ticker>; // key = symbol (예: BTCUSDT)
  symbols: string[]; //              USDT 현물 심볼, 거래량 내림차순
  marketCaps: Record<string, number>; // 기초자산 심볼(대문자) → 시총 USD
  usdKrw: number;
  ready: boolean;
  error: string | null;
  priceUsdt: (symbol: string) => number | undefined;
  priceKrw: (symbol: string) => number | undefined;
}

const MarketDataContext = createContext<MarketDataValue | null>(null);

/**
 * Binance 시세를 클라이언트가 직접 폴링해서 전 화면에 제공(서버 부하 절감).
 * - 초기: 24h 통계(등락률/거래량) + 환율 + 심볼목록
 * - 5초: 전체 현재가 폴링
 * - 5분: 환율 갱신
 */
export function MarketDataProvider({ children }: PropsWithChildren) {
  const [tickers, setTickers] = useState<Record<string, Ticker>>({});
  const [symbols, setSymbols] = useState<string[]>([]);
  const [usdKrw, setUsdKrw] = useState(1350);
  const [marketCaps, setMarketCaps] = useState<Record<string, number>>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const statsRef = useRef<Record<string, { changePct: number; quoteVolume: number }>>({});

  // 초기 로드
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [stats, rate] = await Promise.all([
          fetch24hr(),
          api.getExchangeRate().catch(() => ({ usdKrw: 1350 })),
        ]);
        if (!mounted) return;
        const map: Record<string, Ticker> = {};
        const statMap: Record<string, { changePct: number; quoteVolume: number }> = {};
        for (const s of stats) {
          if (!isSpotUsdt(s.symbol)) continue;
          const t: Ticker = {
            priceUsdt: Number(s.lastPrice),
            changePct: Number(s.priceChangePercent),
            quoteVolume: Number(s.quoteVolume),
          };
          map[s.symbol] = t;
          statMap[s.symbol] = { changePct: t.changePct, quoteVolume: t.quoteVolume };
        }
        statsRef.current = statMap;
        setTickers(map);
        setSymbols(Object.keys(map).sort((a, b) => map[b].quoteVolume - map[a].quoteVolume));
        setUsdKrw(rate.usdKrw);
        setReady(true);
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : '시세 로드 실패');
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // 현재가 폴링 (5초)
  useEffect(() => {
    let mounted = true;
    const poll = async () => {
      try {
        const prices = await fetchAllPrices();
        if (!mounted) return;
        setTickers((prev) => {
          const next = { ...prev };
          for (const p of prices) {
            const stat = statsRef.current[p.symbol];
            if (!stat) continue; // USDT 현물만 추적
            next[p.symbol] = {
              priceUsdt: Number(p.price),
              changePct: stat.changePct,
              quoteVolume: stat.quoteVolume,
            };
          }
          return next;
        });
      } catch {
        /* 폴링 실패는 조용히 무시(다음 주기 재시도) */
      }
    };
    const id = setInterval(poll, PRICE_POLL_MS);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  // 시가총액 (CoinGecko 상위 250, 마운트 시 1회 + 10분 갱신)
  useEffect(() => {
    let mounted = true;
    const load = () =>
      fetchMarketCaps()
        .then((m) => mounted && setMarketCaps(m))
        .catch(() => undefined);
    load();
    const id = setInterval(load, 10 * 60 * 1000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  // 환율 갱신 (5분)
  useEffect(() => {
    const id = setInterval(
      () => {
        api
          .getExchangeRate()
          .then((r) => setUsdKrw(r.usdKrw))
          .catch(() => undefined);
      },
      5 * 60 * 1000,
    );
    return () => clearInterval(id);
  }, []);

  const priceUsdt = useCallback((symbol: string) => tickers[symbol]?.priceUsdt, [tickers]);
  const priceKrw = useCallback(
    (symbol: string) => {
      const p = tickers[symbol]?.priceUsdt;
      return p != null ? p * usdKrw : undefined;
    },
    [tickers, usdKrw],
  );

  const value: MarketDataValue = {
    tickers,
    symbols,
    marketCaps,
    usdKrw,
    ready,
    error,
    priceUsdt,
    priceKrw,
  };
  return <MarketDataContext.Provider value={value}>{children}</MarketDataContext.Provider>;
}

export function useMarketData(): MarketDataValue {
  const ctx = useContext(MarketDataContext);
  if (!ctx) throw new Error('useMarketData must be used within MarketDataProvider');
  return ctx;
}
