const CG_BASE = 'https://api.coingecko.com/api/v3';

interface CgMarket {
  symbol: string;
  market_cap: number | null;
}

/** 상위 250개 코인의 시가총액 맵 (심볼 대문자 → 시총 USD). 같은 심볼은 시총 큰 것 우선. */
export async function fetchMarketCaps(): Promise<Record<string, number>> {
  const res = await fetch(
    `${CG_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1`,
  );
  if (!res.ok) throw new Error(`coingecko ${res.status}`);
  const arr = (await res.json()) as CgMarket[];
  const map: Record<string, number> = {};
  for (const c of arr) {
    const sym = c.symbol?.toUpperCase();
    if (sym && map[sym] == null && c.market_cap != null) map[sym] = c.market_cap;
  }
  return map;
}
