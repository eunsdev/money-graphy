import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoinPriceHeader } from '../../components/ui/trade/CoinPriceHeader';
import { CandleChart } from '../../components/ui/trade/CandleChart';
import { TradeActionBar } from '../../components/ui/trade/TradeActionBar';
import { TimeframeBar } from '../../components/ui/trade/TimeframeBar';
import { TradePanel } from '../../components/ui/trade/TradePanel';
import {
  TradeTutorial,
  type Rect,
  type TutorialTarget,
} from '../../components/ui/trade/TradeTutorial';
import { useMarketData } from '../../components/MarketDataProvider';
import { useToast } from '../../components/Toast/ToastProvider';
import { useOrders, useCancelOrder } from '../../hooks/useTrading';
import { baseAsset, fetchTimeframe, TIMEFRAMES, type Kline, type Timeframe } from '../../lib/binance';
import { isTradeTutorialSeen, markTradeTutorialSeen } from '../../lib/tutorialFlag';

function measure(ref: React.RefObject<View | null>): Promise<Rect | null> {
  return new Promise((resolve) => {
    const node = ref.current;
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) =>
      resolve(width && height ? { x, y, width, height } : null),
    );
  });
}

const DEFAULT_TF = TIMEFRAMES.find((t) => t.key === '15m') ?? TIMEFRAMES[0];

/** 코인 상세 / 캔들 차트 / 매수·매도 (Figma 92-137) — 실시간. */
export default function TradeScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const fullSymbol = symbol ?? '';
  const { tickers, usdKrw, priceKrw } = useMarketData();
  const { data: orders } = useOrders();
  const cancelOrder = useCancelOrder();
  const toast = useToast();
  const [rawKlines, setRawKlines] = useState<Kline[]>([]);
  const [tf, setTf] = useState<Timeframe>(DEFAULT_TF);
  const [tutorial, setTutorial] = useState(false);
  const [targets, setTargets] = useState<Partial<Record<TutorialTarget, Rect | null>>>({});
  // 스크롤에 따라 차트가 줄어드는 collapsing 헤더.
  // 차트는 절대배치(상단 고정)로 두고, 스크롤값으로 높이를 full→min 으로 interpolate.
  // ⚠️ 차트가 터치를 가로채므로, 아래에 패널 탭을 PEEK 만큼 노출해 거기를 잡고 끌게 한다.
  const PEEK = 132; // 처음에 보이는 패널(탭) 높이 — 스크롤 시작 영역
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollValRef = useRef(0);
  const [areaH, setAreaH] = useState(0);
  const chartFull = areaH > 0 ? areaH - PEEK : 360;
  const chartMin = Math.max(160, Math.round(chartFull * 0.5));
  const collapse = Math.max(1, chartFull - chartMin);
  // clip 용 애니메이션 높이(매 프레임) — SVG 재렌더 없이 컨테이너만 줄인다.
  const chartHeight = scrollY.interpolate({
    inputRange: [0, collapse],
    outputRange: [chartFull, chartMin],
    extrapolate: 'clamp',
  });
  // 실제 차트 렌더 높이 — 드래그 중엔 full 고정, 멈출 때만 맞춰서 1회 resize.
  const [chartRenderH, setChartRenderH] = useState(360);
  useEffect(() => setChartRenderH(chartFull), [chartFull]);
  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      scrollValRef.current = value;
    });
    return () => scrollY.removeListener(id);
  }, [scrollY]);
  const onDragStart = () => setChartRenderH(chartFull); // 어느 방향이든 full 로 그려두고 clip
  const onSettle = () => {
    const y = Math.max(0, Math.min(scrollValRef.current, collapse));
    setChartRenderH(Math.round(chartFull - y));
  };

  const priceRef = useRef<View>(null);
  const chartRef = useRef<View>(null);
  const actionRef = useRef<View>(null);

  const openTutorial = async () => {
    const [price, chart, action] = await Promise.all([
      measure(priceRef),
      measure(chartRef),
      measure(actionRef),
    ]);
    setTargets({ price, chart, action });
    setTutorial(true);
  };

  const ticker = tickers[fullSymbol];
  const base = baseAsset(fullSymbol);
  const curPriceKrw = priceKrw(fullSymbol);

  // 기간 변경/심볼 변경 시 캔들 재조회.
  useEffect(() => {
    let mounted = true;
    setRawKlines([]);
    fetchTimeframe(fullSymbol, tf)
      .then((ks) => mounted && setRawKlines(ks))
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [fullSymbol, tf]);

  // 최초 진입 시 튜토리얼 1회 자동 노출 (레이아웃 완료 후 측정)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    (async () => {
      if (!(await isTradeTutorialSeen())) {
        await markTradeTutorialSeen();
        timer = setTimeout(openTutorial, 500);
      }
    })();
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openOrder = (s: 'BUY' | 'SELL') => {
    router.push({ pathname: '/order', params: { symbol: fullSymbol, side: s } });
  };
  const startPractice = () => {
    setTutorial(false);
    router.push({ pathname: '/order', params: { symbol: fullSymbol, side: 'BUY', test: '1' } });
  };

  // klines(USDT) → KRW 환산
  const candles = useMemo(
    () =>
      rawKlines.map((k) => ({
        time: k.time,
        open: k.open * usdKrw,
        high: k.high * usdKrw,
        low: k.low * usdKrw,
        close: k.close * usdKrw,
      })),
    [rawKlines, usdKrw],
  );

  // 이 코인의 대기(지정가) 주문 → 차트 가로선. (orders 는 구조적 공유로 변동 없으면 참조 유지)
  const orderLines = useMemo(
    () =>
      (orders ?? [])
        .filter((o) => o.status === 'PENDING' && o.symbol === fullSymbol)
        .map((o) => ({ id: o.id, side: o.side, price: o.limitPriceKrw ?? 0 })),
    [orders, fullSymbol],
  );
  const cancelLine = (id: string) =>
    cancelOrder.mutate(id, {
      onSuccess: () => toast('지정가 주문을 취소했어요', 'info'),
      onError: (e) => toast(e instanceof Error ? e.message : '취소에 실패했습니다.', 'error'),
    });

  return (
    <Safe edges={['top', 'bottom']}>
      <TopBar>
        <IconButton onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#111827" />
        </IconButton>
        <IconButton onPress={openTutorial} hitSlop={12}>
          <Ionicons name="help-circle-outline" size={24} color="#6B7280" />
        </IconButton>
      </TopBar>

      <View ref={priceRef} collapsable={false}>
        <CoinPriceHeader nameKo={base} priceKrw={curPriceKrw} changePct={ticker?.changePct ?? 0} />
      </View>
      <TfWrap>
        <TimeframeBar value={tf.key} onChange={setTf} />
      </TfWrap>

      <Area onLayout={(e) => setAreaH(Math.round(e.nativeEvent.layout.height))}>
        {/* 스크롤: 패널은 차트 높이만큼 내려서 시작(paddingTop). 스크롤할 만큼 minHeight 확보. */}
        <Animated.ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
            useNativeDriver: false,
          })}
          onScrollBeginDrag={onDragStart}
          onScrollEndDrag={onSettle}
          onMomentumScrollEnd={onSettle}
          contentContainerStyle={{ paddingTop: chartFull, minHeight: areaH + collapse }}
        >
          <TradePanel symbol={fullSymbol} currentPriceKrw={curPriceKrw} onCancel={cancelLine} />
        </Animated.ScrollView>

        {/* 상단 고정 차트: 컨테이너 높이만 애니메이션(clip), 안의 차트는 고정 크기로 렌더 → 부드럽게 줄어듦 */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: chartHeight,
            overflow: 'hidden',
          }}
        >
          <View ref={chartRef} collapsable={false} style={{ height: chartRenderH }}>
            <ChartWrap>
              {candles.length > 0 ? (
                <CandleChart
                  candles={candles}
                  currentPrice={curPriceKrw}
                  orderLines={orderLines}
                  onCancelLine={cancelLine}
                />
              ) : (
                <ChartPlaceholder>차트 불러오는 중…</ChartPlaceholder>
              )}
            </ChartWrap>
          </View>
        </Animated.View>
      </Area>

      <View ref={actionRef} collapsable={false}>
        <TradeActionBar onBuy={() => openOrder('BUY')} onSell={() => openOrder('SELL')} />
      </View>

      <TradeTutorial
        visible={tutorial}
        targets={targets}
        onClose={() => setTutorial(false)}
        onPractice={startPractice}
      />
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const TopBar = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.lg}px;
`;

const IconButton = styled.Pressable``;

const Area = styled.View`
  flex: 1;
  position: relative;
`;

const TfWrap = styled.View`
  padding: ${({ theme }) => theme.spacing.sm}px 0;
`;

const ChartWrap = styled.View`
  flex: 1;
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.lg}px;
`;

const ChartPlaceholder = styled.Text`
  flex: 1;
  text-align: center;
  margin-top: ${({ theme }) => theme.spacing.xxxl}px;
  color: ${({ theme }) => theme.colors.textSub};
`;
