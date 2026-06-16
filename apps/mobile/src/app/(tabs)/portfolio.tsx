import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../components/Header';
import { BalanceHeader } from '../../components/ui/portfolio/BalanceHeader';
import { CashRow } from '../../components/ui/portfolio/CashRow';
import { OpenOrders } from '../../components/ui/portfolio/OpenOrders';
import { AssetTypeTabs } from '../../components/AssetTypeTabs';
import { AssetListItem } from '../../components/AssetListItem';
import { PrimaryButton } from '../../components/button/PrimaryButton';
import { useMarketData } from '../../components/MarketDataProvider';
import { useToast } from '../../components/Toast/ToastProvider';
import { useHoldings, useWallet, useOrders, useCancelOrder } from '../../hooks/useTrading';
import { useTabBarInset } from '../../hooks/useTabBarInset';
import { baseAsset } from '../../lib/binance';
import { formatQuantity } from '../../lib/format';
import { EXCHANGE_LABEL, type AssetTabKey } from '../../constants/assets';

/** 내 보유자산 / 포트폴리오 (Figma 57-6, 88-47) — 서버 보유 × 실시간가. */
export default function PortfolioScreen() {
  const [tab, setTab] = useState<AssetTabKey>('ALL');
  const tabBarInset = useTabBarInset();
  const { priceKrw } = useMarketData();
  const toast = useToast();
  const { data: wallet, isLoading: walletLoading, refetch: refetchWallet } = useWallet();
  const { data: holdings, isLoading: holdingsLoading, refetch: refetchHoldings } = useHoldings();
  const { data: orders, refetch: refetchOrders } = useOrders();
  const cancelOrder = useCancelOrder();

  // 미체결(대기) 지정가 주문 = 아직 도달하지 않은 포지션.
  const pending = useMemo(
    () => (orders ?? []).filter((o) => o.status === 'PENDING'),
    [orders],
  );
  // 대기 주문에 묶여있는 금액(매수=예약현금, 매도=잠긴 코인 평가액) → 총자산에 합산.
  const lockedKrw = useMemo(
    () =>
      pending.reduce((sum, o) => {
        if (o.side === 'BUY') return sum + (o.limitPriceKrw ?? 0) * o.quantity;
        const cur = priceKrw(o.symbol) ?? o.limitPriceKrw ?? 0;
        return sum + cur * o.quantity;
      }, 0),
    [pending, priceKrw],
  );
  const onCloseOrder = (id: string) =>
    cancelOrder.mutate(id, {
      onSuccess: () => toast('대기 주문을 닫았어요', 'info'),
      onError: (e) => toast(e instanceof Error ? e.message : '취소에 실패했습니다.', 'error'),
    });

  const rows = useMemo(() => {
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
  }, [holdings, priceKrw]);

  // 주식/ETF 는 비활성(보유 없음). 전체/가상화폐는 보유 코인 표시.
  const isCryptoTab = tab !== 'STOCK' && tab !== 'ETF';
  const visibleRows = isCryptoTab ? rows : [];
  const holdingsValue = rows.reduce((s, r) => s + r.valuation, 0);
  const totalKrw = (wallet?.balanceKrw ?? 0) + holdingsValue + lockedKrw;
  const loading = walletLoading || holdingsLoading;

  return (
    <Safe edges={['top']}>
      <Header />
      <BalanceHeader totalKrw={totalKrw} />
      <TabsWrap>
        <AssetTypeTabs value={tab} onChange={setTab} />
      </TabsWrap>

      {loading ? (
        <Center>
          <ActivityIndicator color="#84CC16" />
        </Center>
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={visibleRows}
          keyExtractor={(r) => r.fullSymbol}
          renderItem={({ item }) => (
            <AssetListItem
              name={item.base}
              symbol={item.base}
              quantityLabel={item.quantityLabel}
              valuationKrw={item.valuation}
              changeRate={item.changeRate}
              onPress={() => router.push(`/trade/${item.fullSymbol}`)}
            />
          )}
          ListHeaderComponent={
            isCryptoTab ? <CashRow balanceKrw={wallet?.balanceKrw ?? 0} /> : null
          }
          ListEmptyComponent={
            pending.length === 0 ? (
              <Empty>보유한 코인이 없어요. 거래소에서 매수해보세요!</Empty>
            ) : null
          }
          ListFooterComponent={
            isCryptoTab ? (
              <OpenOrders
                orders={pending}
                onCancel={onCloseOrder}
                cancelingId={cancelOrder.isPending ? (cancelOrder.variables as string) : undefined}
              />
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={() => {
                refetchWallet();
                refetchHoldings();
                refetchOrders();
              }}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <Footer style={{ paddingBottom: tabBarInset + 12 }}>
        <PrimaryButton label={EXCHANGE_LABEL[tab]} onPress={() => router.push('/market')} />
      </Footer>
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const TabsWrap = styled.View`
  padding: 0 ${({ theme }) => theme.spacing.xl}px;
`;

const Center = styled.View`
  flex: 1;
  align-items: center;
  justify-content: center;
`;

const Empty = styled.Text`
  text-align: center;
  margin-top: ${({ theme }) => theme.spacing.xxxl}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Footer = styled.View`
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px;
`;
