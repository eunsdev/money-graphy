import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList } from 'react-native';
import { router } from 'expo-router';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SearchInput } from '../../components/form/SearchInput';
import { CoinRow } from '../../components/ui/market/CoinRow';
import { useMarketData } from '../../components/MarketDataProvider';
import { useTabBarInset } from '../../hooks/useTabBarInset';
import { baseAsset } from '../../lib/binance';

const SORTS = [
  { key: 'volume', label: '거래량' },
  { key: 'marketCap', label: '시가총액' },
  { key: 'price', label: '가격순' },
  { key: 'gainers', label: '급등' },
  { key: 'losers', label: '급락' },
] as const;
type SortKey = (typeof SORTS)[number]['key'];

/** 가상화폐 거래소 / 코인 목록 (Figma 92-23) — Binance 실시간 + 카테고리 정렬. */
export default function MarketScreen() {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('volume');
  const { symbols, tickers, marketCaps, usdKrw, ready, error } = useMarketData();
  const tabBarInset = useTabBarInset();

  const items = useMemo(() => {
    const q = query.trim().toUpperCase();
    const list = symbols
      .filter((s) => !q || baseAsset(s).includes(q))
      .map((s) => {
        const t = tickers[s];
        const base = baseAsset(s);
        return {
          symbol: s,
          base,
          priceKrw: t.priceUsdt * usdKrw,
          changePct: t.changePct,
          volume: t.quoteVolume,
          marketCap: marketCaps[base] ?? 0,
        };
      });
    const cmp: Record<SortKey, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      volume: (a, b) => b.volume - a.volume,
      marketCap: (a, b) => b.marketCap - a.marketCap,
      price: (a, b) => b.priceKrw - a.priceKrw,
      gainers: (a, b) => b.changePct - a.changePct,
      losers: (a, b) => a.changePct - b.changePct,
    };
    return [...list].sort(cmp[sort]);
  }, [symbols, tickers, marketCaps, usdKrw, query, sort]);

  return (
    <Safe edges={['top']}>
      <Title>가상화폐 거래소</Title>
      <SearchWrap>
        <SearchInput value={query} onChangeText={setQuery} placeholder="코인명/심볼 검색" />
      </SearchWrap>

      <SortBar
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {SORTS.map((s) => {
          const active = s.key === sort;
          return (
            <Chip key={s.key} $active={active} onPress={() => setSort(s.key)}>
              <ChipText $active={active}>{s.label}</ChipText>
            </Chip>
          );
        })}
      </SortBar>

      {!ready ? (
        <Loading>
          <ActivityIndicator color="#84CC16" />
          <LoadingText>{error ? `시세 로드 실패: ${error}` : '실시간 시세 불러오는 중…'}</LoadingText>
        </Loading>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.symbol}
          renderItem={({ item }) => (
            <CoinRow
              nameKo={item.base}
              pair={`${item.base}/USDT`}
              priceKrw={item.priceKrw}
              changePct={item.changePct}
              onPress={() => router.push(`/trade/${item.symbol}`)}
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: tabBarInset + 12, paddingTop: 0 }}
          initialNumToRender={15}
          windowSize={10}
        />
      )}
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const Title = styled.Text`
  text-align: center;
  padding: ${({ theme }) => theme.spacing.md}px;
  font-size: ${({ theme }) => theme.font.lg}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const SearchWrap = styled.View`
  padding: 0 ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.md}px;
`;

const SortBar = styled.ScrollView`
  flex-grow: 0;
  margin-bottom: ${({ theme }) => theme.spacing.sm}px;
  height:40px;
`;

const Chip = styled.Pressable<{ $active: boolean }>`
  
  height:30px;
  padding-left:10px;
  padding-right:10px;
  justify-content:center;
  align-items:center;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background-color: ${({ theme, $active }) => ($active ? theme.colors.brand : theme.colors.bgSoft)};
  border-width: 1px;
  border-color: ${({ theme, $active }) => ($active ? theme.colors.brand : theme.colors.border)};
`;

const ChipText = styled.Text<{ $active: boolean }>`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $active }) => ($active ? theme.colors.white : theme.colors.textSub)};
`;

const Loading = styled.View`
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.md}px;
`;

const LoadingText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.textSub};
`;
