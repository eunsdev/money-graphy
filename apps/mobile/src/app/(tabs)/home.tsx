import { useMemo, useState } from 'react';
import { Dimensions, FlatList, View } from 'react-native';
import { router } from 'expo-router';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../components/Header';
import { QuizBanner } from '../../components/ui/home/QuizBanner';
import { NewsCard } from '../../components/ui/home/NewsCard';
import { AssetTypeTabs } from '../../components/AssetTypeTabs';
import { AssetListItem } from '../../components/AssetListItem';
import { useMarketData } from '../../components/MarketDataProvider';
import { useHoldings } from '../../hooks/useTrading';
import { useNews } from '../../hooks/useNews';
import { useAuthStore } from '../../store/authStore';
import { useTabBarInset } from '../../hooks/useTabBarInset';
import { baseAsset } from '../../lib/binance';
import { formatQuantity } from '../../lib/format';
import { MOCK_QUIZ, MOCK_USER } from '../../lib/mockData';
import type { AssetTabKey } from '../../constants/assets';

// 페이지 단위(한 장씩 스냅) 캐러셀 — 각 페이지는 화면 전체폭.
const SCREEN_W = Dimensions.get('window').width;

/** 홈 / 대시보드 (Figma 2-604). */
export default function HomeScreen() {
  const userName = useAuthStore((s) => s.userName) ?? MOCK_USER.name;
  const [tab, setTab] = useState<AssetTabKey>('ALL');
  const tabBarInset = useTabBarInset();
  const { priceKrw } = useMarketData();
  const { data: holdings } = useHoldings();
  const { data: news } = useNews();
  const newsList = (news?.pages.flat() ?? []).slice(0, 5);
  const [newsIdx, setNewsIdx] = useState(0);

  const rows = useMemo(() => {
    if (tab === 'STOCK' || tab === 'ETF') return [];
    return (holdings ?? []).map((h) => {
      const cur = priceKrw(h.symbol);
      const valuation = (cur ?? h.avgBuyPriceKrw) * h.quantity;
      const changeRate =
        cur != null && h.avgBuyPriceKrw > 0 ? ((cur - h.avgBuyPriceKrw) / h.avgBuyPriceKrw) * 100 : 0;
      const base = baseAsset(h.symbol);
      return {
        fullSymbol: h.symbol,
        base,
        quantityLabel: `${formatQuantity(h.quantity)} ${base}`,
        valuation,
        changeRate,
      };
    });
  }, [holdings, priceKrw, tab]);

  return (
    <Safe edges={['top']}>
      <Header />
      <Scroll
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarInset + 24 }}
      >
        <QuizBanner quiz={MOCK_QUIZ} onPress={() => router.push('/learn')} />

        <SectionRow>
          <SectionTitleInline>{userName}님을 위한 경제 뉴스에요!</SectionTitleInline>
          <MoreLink onPress={() => router.push('/news')}>
            <MoreText>전체 보기</MoreText>
          </MoreLink>
        </SectionRow>
        <FlatList
          horizontal
          pagingEnabled
          data={newsList}
          keyExtractor={(n) => n.id}
          renderItem={({ item }) => (
            <View style={{ width: SCREEN_W }}>
              <NewsCard
                title={item.title}
                press={item.press}
                thumbnailUrl={item.thumbnailUrl}
                onPress={() =>
                  router.push({ pathname: '/article', params: { url: item.url, title: item.title } })
                }
              />
            </View>
          )}
          onMomentumScrollEnd={(e) =>
            setNewsIdx(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W))
          }
          showsHorizontalScrollIndicator={false}
        />
        {newsList.length > 1 && (
          <Dots>
            {newsList.map((n, i) => (
              <Dot key={n.id} $active={i === newsIdx} />
            ))}
          </Dots>
        )}

        <SectionRow>
          <SectionTitleInline>{userName}님의 자산 목록 이에요!</SectionTitleInline>
          <MoreLink onPress={() => router.push('/portfolio')}>
            <MoreText>전체 보기</MoreText>
          </MoreLink>
        </SectionRow>
        <AssetTypeTabsWrap>
          <AssetTypeTabs value={tab} onChange={setTab} />
        </AssetTypeTabsWrap>
        {rows.length === 0 ? (
          <Empty>아직 보유한 코인이 없어요. 거래소에서 매수해보세요!</Empty>
        ) : (
          rows.map((r) => (
            <AssetListItem
              key={r.fullSymbol}
              name={r.base}
              symbol={r.base}
              quantityLabel={r.quantityLabel}
              valuationKrw={r.valuation}
              changeRate={r.changeRate}
              onPress={() => router.push(`/trade/${r.fullSymbol}`)}
            />
          ))
        )}
      </Scroll>
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const Scroll = styled.ScrollView``;

const SectionTitle = styled.Text`
  margin: ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.md}px;
  font-size: ${({ theme }) => theme.font.lg}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const SectionRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin: ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.sm}px;
`;

const SectionTitleInline = styled.Text`
  flex: 1;
  font-size: ${({ theme }) => theme.font.lg}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const MoreLink = styled.Pressable``;

const MoreText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const AssetTypeTabsWrap = styled.View`
  padding: 0 ${({ theme }) => theme.spacing.xl}px;
`;

const Empty = styled.Text`
  padding: ${({ theme }) => theme.spacing.xl}px;
  text-align: center;
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Dots = styled.View`
  flex-direction: row;
  justify-content: center;
  gap: 6px;
  margin-top: ${({ theme }) => theme.spacing.sm}px;
`;

const Dot = styled.View<{ $active: boolean }>`
  width: ${({ $active }) => ($active ? 16 : 6)}px;
  height: 6px;
  border-radius: 3px;
  background-color: ${({ theme, $active }) => ($active ? theme.colors.brand : theme.colors.border)};
`;
