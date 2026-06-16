import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import styled, { useTheme } from 'styled-components/native';
// 루트 import 는 skiaChart 까지 끌어와 @shopify/react-native-skia 를 요구한다.
// SVG 전용 서브패스로 import 해서 skia 의존을 회피한다.
import SvgChart, { SVGRenderer } from '@wuba/react-native-echarts/svgChart';
import * as echarts from 'echarts/core';
import { CandlestickChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  DataZoomComponent,
  MarkLineComponent,
} from 'echarts/components';
import type { Candle } from '../../../types';
import { formatPriceKrw } from '../../../lib/format';

// 트리셰이킹: 사용하는 차트/컴포넌트/렌더러만 등록.
echarts.use([
  SVGRenderer,
  CandlestickChart,
  GridComponent,
  TooltipComponent,
  DataZoomComponent,
  MarkLineComponent,
]);

export interface OrderLine {
  id: string;
  side: 'BUY' | 'SELL';
  price: number; // 지정가 (KRW, 차트 축과 동일 단위)
}

interface Props {
  candles: Candle[];
  /** 현재가 점선(markLine) */
  currentPrice?: number;
  /** 지정가 대기 주문 — 차트에 가로선 + 취소(X) 태그로 표시 */
  orderLines?: OrderLine[];
  onCancelLine?: (id: string) => void;
}

const GRID = { left: 8, right: 54, top: 12, bottom: 56 };

/**
 * ECharts 기반 인터랙티브 캔들차트.
 * - 손가락 드래그: 크로스헤어 + 가격/시점 툴팁
 * - 핀치/드래그(inside) + 하단 슬라이더(datazoom): 히스토리 구간 탐색
 * - 현재가 markLine(빨강 점선) + 지정가 대기주문 라인(매수=빨강/매도=파랑) + X 취소
 */
export function CandleChart({ candles, currentPrice, orderLines, onCancelLine }: Props) {
  const theme = useTheme();
  // SvgChart 의 ref 타입은 라이브러리 내부적으로 any 다.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chartRef = useRef<any>(null);
  // 부모가 준 공간(너비·높이)을 측정해 그 크기로 그린다(잘림 방지).
  const [size, setSize] = useState({ width: 0, height: 0 });
  // 지정가 라인의 화면 Y픽셀(태그/X 버튼 위치용).
  const [linePx, setLinePx] = useState<(OrderLine & { y: number })[]>([]);

  const onLayout = (e: LayoutChangeEvent) =>
    setSize({
      width: Math.round(e.nativeEvent.layout.width),
      height: Math.round(e.nativeEvent.layout.height),
    });

  const lines = useMemo(() => orderLines ?? [], [orderLines]);

  const option = useMemo(() => {
    // ECharts 캔들 데이터 포맷: [open, close, lowest, highest]
    const ohlc = candles.map((c) => [c.open, c.close, c.low, c.high]);
    // 캔들 간격으로 라벨 포맷 결정 (분 단위 → 시:분, 일 단위 → 월/일, 월 이상 → 연.월).
    const span = candles.length > 1 ? candles[1].time - candles[0].time : 0;
    const pad = (n: number) => n.toString().padStart(2, '0');
    const times = candles.map((c) => {
      const d = new Date(c.time);
      if (span > 0 && span < 86_400_000) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
      if (span > 0 && span < 2_592_000_000) return `${d.getMonth() + 1}/${d.getDate()}`;
      return `${d.getFullYear().toString().slice(2)}.${pad(d.getMonth() + 1)}`;
    });

    // markLine: 현재가 + 지정가 주문선
    const markData: Record<string, unknown>[] = [];
    if (currentPrice != null) {
      markData.push({
        yAxis: currentPrice,
        lineStyle: { color: theme.colors.up, type: 'dashed' },
        label: {
          formatter: () => currentPrice.toFixed(2),
          color: theme.colors.white,
          backgroundColor: theme.colors.up,
          padding: [2, 4],
          position: 'insideEndTop',
        },
      });
    }
    for (const l of lines) {
      markData.push({
        yAxis: l.price,
        lineStyle: { color: l.side === 'BUY' ? theme.colors.buy : theme.colors.sell, type: 'dashed', width: 1.5 },
        label: { show: false },
      });
    }

    return {
      animation: false,
      grid: GRID,
      xAxis: {
        type: 'category',
        data: times,
        boundaryGap: true,
        axisLine: { lineStyle: { color: theme.colors.border } },
        axisTick: { show: false },
        axisLabel: { color: theme.colors.textFaint, fontSize: 10 },
      },
      yAxis: {
        scale: true,
        position: 'right',
        splitLine: { lineStyle: { color: theme.colors.bgSoft } },
        axisLabel: {
          color: theme.colors.textSub,
          fontSize: 10,
          formatter: (v: number) => v.toFixed(2),
        },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross', label: { backgroundColor: theme.colors.text } },
      },
      dataZoom: [
        { type: 'inside', start: 45, end: 100 },
        { type: 'slider', start: 45, end: 100, bottom: 8, height: 22 },
      ],
      series: [
        {
          type: 'candlestick',
          data: ohlc,
          barMaxWidth: 12,
          itemStyle: {
            color: theme.colors.candleUp, //   양봉 채움
            color0: theme.colors.candleDown, // 음봉 채움
            borderColor: theme.colors.candleUp,
            borderColor0: theme.colors.candleDown,
          },
          markLine: markData.length > 0 ? { symbol: 'none', data: markData } : undefined,
        },
      ],
    };
  }, [candles, currentPrice, lines, theme]);

  // echarts 인스턴스(1회 생성 후 유지). 높이 애니메이션 시 resize 만 호출(재생성 X).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chartObj = useRef<any>(null);
  // 지정가 라인 Y픽셀 재계산 — 최신 lines/size 캡처 위해 매 렌더 갱신.
  const recomputeRef = useRef(() => {});
  recomputeRef.current = () => {
    const chart = chartObj.current;
    if (!chart || size.height <= 0) return;
    const top = GRID.top;
    const bottom = size.height - GRID.bottom;
    const next: (OrderLine & { y: number })[] = [];
    for (const l of lines) {
      const px = chart.convertToPixel({ yAxisIndex: 0 }, l.price) as number | null;
      if (typeof px === 'number' && isFinite(px) && px >= top && px <= bottom) {
        next.push({ ...l, y: px });
      }
    }
    setLinePx(next);
  };

  // 최초 1회 init (크기 확보 후).
  useEffect(() => {
    if (size.width <= 0 || size.height <= 0 || chartObj.current) return;
    const chart = echarts.init(chartRef.current, 'light', {
      renderer: 'svg',
      width: size.width,
      height: size.height,
    });
    chartObj.current = chart;
    chart.setOption(option);
    chart.on('dataZoom', () => recomputeRef.current());
    chart.on('finished', () => recomputeRef.current());
    recomputeRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height]);

  // 언마운트 시 1회 dispose.
  useEffect(
    () => () => {
      chartObj.current?.dispose();
      chartObj.current = null;
    },
    [],
  );

  // 옵션 변경 → setOption (재생성 없이).
  useEffect(() => {
    if (chartObj.current) {
      chartObj.current.setOption(option);
      recomputeRef.current();
    }
  }, [option]);

  // 크기 변경(높이 애니메이션 포함) → resize (재생성 없이).
  useEffect(() => {
    if (chartObj.current && size.width > 0 && size.height > 0) {
      chartObj.current.resize({ width: size.width, height: size.height });
      recomputeRef.current();
    }
  }, [size.width, size.height]);

  return (
    <Container onLayout={onLayout}>
      {size.width > 0 && size.height > 0 && <SvgChart ref={chartRef} />}
      {linePx.map((l) => (
        <Tag key={l.id} $side={l.side} style={{ top: l.y - 12 }}>
          <TagText $side={l.side} numberOfLines={1}>
            지정가 {l.side === 'BUY' ? '매수' : '매도'} {formatPriceKrw(l.price)}
          </TagText>
          <TagX $side={l.side} onPress={() => onCancelLine?.(l.id)} hitSlop={8}>
            <Ionicons name="close" size={12} color={theme.colors.white} />
          </TagX>
        </Tag>
      ))}
    </Container>
  );
}

const Container = styled.View`
  flex: 1;
  width: 100%;
`;

const Tag = styled.View<{ $side: 'BUY' | 'SELL' }>`
  position: absolute;
  left: ${GRID.left}px;
  height: 24px;
  flex-direction: row;
  align-items: center;
  padding-left: ${({ theme }) => theme.spacing.sm}px;
  border-radius: ${({ theme }) => theme.radius.sm}px;
  background-color: ${({ theme, $side }) => ($side === 'BUY' ? '#FEF2F2' : '#EFF6FF')};
  border-width: 1px;
  border-color: ${({ theme, $side }) => ($side === 'BUY' ? theme.colors.buy : theme.colors.sell)};
`;

const TagText = styled.Text<{ $side: 'BUY' | 'SELL' }>`
  font-size: 11px;
  line-height: 14px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $side }) => ($side === 'BUY' ? theme.colors.buy : theme.colors.sell)};
`;

const TagX = styled.Pressable<{ $side: 'BUY' | 'SELL' }>`
  width: 24px;
  height: 22px;
  margin-left: ${({ theme }) => theme.spacing.xs}px;
  border-top-right-radius: ${({ theme }) => theme.radius.sm}px;
  border-bottom-right-radius: ${({ theme }) => theme.radius.sm}px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme, $side }) => ($side === 'BUY' ? theme.colors.buy : theme.colors.sell)};
`;
