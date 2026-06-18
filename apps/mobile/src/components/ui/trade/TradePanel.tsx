import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { useHoldings, useOrders } from '../../../hooks/useTrading';
import type { OrderDto } from '../../../lib/apiClient';
import { baseAsset } from '../../../lib/binance';
import { formatKrw, formatQuantity } from '../../../lib/format';

interface Props {
  symbol: string;
  currentPriceKrw?: number;
  onCancel?: (id: string) => void;
}

type TabKey = 'positions' | 'orders' | 'history';

function fmtTime(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** 차트 아래 탭 패널: 포지션 / 대기 주문 / 체결 내역. */
export function TradePanel({ symbol, currentPriceKrw, onCancel }: Props) {
  const [tab, setTab] = useState<TabKey>('positions');
  const { data: holdings } = useHoldings();
  const { data: orders } = useOrders();
  const base = baseAsset(symbol);

  const holding = holdings?.find((h) => h.symbol === symbol);
  const hasPos = !!holding && holding.quantity > 0;
  const symOrders = (orders ?? []).filter((o) => o.symbol === symbol);
  const pending = symOrders.filter((o) => o.status === 'PENDING');
  const history = symOrders.filter((o) => o.status !== 'PENDING');

  const TABS: { key: TabKey; label: string; count?: number }[] = [
    { key: 'positions', label: '포지션', count: hasPos ? 1 : 0 },
    { key: 'orders', label: '대기 주문', count: pending.length },
    { key: 'history', label: '체결 내역' },
  ];

  return (
    <Wrap>
      <Tabs>
        {TABS.map((t) => (
          <Tab key={t.key} onPress={() => setTab(t.key)}>
            <TabText $active={tab === t.key}>
              {t.label}
              {t.count != null ? ` (${t.count})` : ''}
            </TabText>
            {tab === t.key && <Underline />}
          </Tab>
        ))}
      </Tabs>

      <Content>
        {tab === 'positions' &&
          (hasPos ? (
            <Position
              base={base}
              qty={holding!.quantity}
              avg={holding!.avgBuyPriceKrw}
              cur={currentPriceKrw ?? 0}
            />
          ) : (
            <Empty icon="briefcase-outline" text="보유 중인 포지션이 없어요" />
          ))}

        {tab === 'orders' &&
          (pending.length > 0 ? (
            pending.map((o) => <OrderRow key={o.id} order={o} base={base} onCancel={onCancel} />)
          ) : (
            <Empty icon="time-outline" text="대기 중인 주문이 없어요" />
          ))}

        {tab === 'history' &&
          (history.length > 0 ? (
            history.map((o) => <OrderRow key={o.id} order={o} base={base} />)
          ) : (
            <Empty icon="receipt-outline" text="체결 내역이 없어요" />
          ))}
      </Content>
    </Wrap>
  );
}

function Position({ base, qty, avg, cur }: { base: string; qty: number; avg: number; cur: number }) {
  const value = qty * cur;
  const cost = qty * avg;
  const pnl = value - cost;
  const pct = cost > 0 ? (pnl / cost) * 100 : 0;
  const up = pnl >= 0;
  return (
    <>
      <PnlRow>
        <PnlValue $up={up}>
          {up ? '+' : ''}
          {formatKrw(pnl)}
        </PnlValue>
        <PnlPct $up={up}>
          {up ? '+' : ''}
          {pct.toFixed(2)}%
        </PnlPct>
      </PnlRow>
      <Grid>
        <Cell>
          <CellLabel>보유 수량</CellLabel>
          <CellValue>
            {formatQuantity(qty)} {base}
          </CellValue>
        </Cell>
        <Cell>
          <CellLabel>평가 금액</CellLabel>
          <CellValue>{formatKrw(value)}</CellValue>
        </Cell>
        <Cell>
          <CellLabel>평균 매입가</CellLabel>
          <CellValue>{formatKrw(avg)}</CellValue>
        </Cell>
        <Cell>
          <CellLabel>매입 금액</CellLabel>
          <CellValue>{formatKrw(cost)}</CellValue>
        </Cell>
      </Grid>
    </>
  );
}

const STATUS_LABEL: Record<OrderDto['status'], string> = {
  PENDING: '대기',
  FILLED: '체결',
  CANCELLED: '취소',
};

function OrderRow({
  order,
  base,
  onCancel,
}: {
  order: OrderDto;
  base: string;
  onCancel?: (id: string) => void;
}) {
  const isBuy = order.side === 'BUY';
  const price = order.status === 'PENDING' ? order.limitPriceKrw : order.priceKrw;
  return (
    <Row>
      <Left>
        <BadgeRow>
          <Side $buy={isBuy}>{isBuy ? '매수' : '매도'}</Side>
          <TypeText>{order.type === 'LIMIT' ? '지정가' : '시장가'}</TypeText>
        </BadgeRow>
        <TimeText>{fmtTime(order.createdAt)}</TimeText>
      </Left>
      <Mid>
        <PriceText>{price != null ? formatKrw(price) : '-'}</PriceText>
        <QtyText>
          {formatQuantity(order.quantity)} {base}
        </QtyText>
      </Mid>
      <RightCol>
        <StatusText $status={order.status}>{STATUS_LABEL[order.status]}</StatusText>
        {order.status === 'PENDING' && onCancel && (
          <CancelX onPress={() => onCancel(order.id)} hitSlop={8}>
            <Ionicons name="close" size={14} color="#6B7280" />
          </CancelX>
        )}
      </RightCol>
    </Row>
  );
}

function Empty({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <EmptyWrap>
      <Ionicons name={icon} size={40} color="#D1D5DB" />
      <EmptyText>{text}</EmptyText>
    </EmptyWrap>
  );
}

const Wrap = styled.View`
  margin-top: ${({ theme }) => theme.spacing.sm}px;
  border-top-width: 1px;
  border-top-color: ${({ theme }) => theme.colors.border};
`;

const Tabs = styled.View`
  flex-direction: row;
  padding: 0 ${({ theme }) => theme.spacing.lg}px;
`;

const Tab = styled.Pressable`
  margin-right: ${({ theme }) => theme.spacing.xl}px;
  padding: ${({ theme }) => theme.spacing.md}px 0;
  align-items: center;
`;

const TabText = styled.Text<{ $active: boolean }>`
  font-size: ${({ theme }) => theme.font.md}px;
  line-height: 22px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $active }) => ($active ? theme.colors.text : theme.colors.textFaint)};
`;

const Underline = styled.View`
  position: absolute;
  bottom: 0;
  height: 3px;
  left: 0;
  right: 0;
  border-radius: 2px;
  background-color: ${({ theme }) => theme.colors.brand};
`;

const Content = styled.View`
  min-height: 220px;
  padding: ${({ theme }) => theme.spacing.lg}px;
`;

const EmptyWrap = styled.View`
  flex: 1;
  min-height: 180px;
  align-items: center;
  justify-content: center;
`;

const EmptyText = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.md}px;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  color: ${({ theme }) => theme.colors.textFaint};
`;

// --- position ---
const PnlRow = styled.View`
  flex-direction: row;
  align-items: flex-end;
  gap: ${({ theme }) => theme.spacing.sm}px;
`;

const PnlValue = styled.Text<{ $up: boolean }>`
  font-size: ${({ theme }) => theme.font.xl}px;
  line-height: 28px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme, $up }) => ($up ? theme.colors.up : theme.colors.down)};
`;

const PnlPct = styled.Text<{ $up: boolean }>`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 22px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $up }) => ($up ? theme.colors.up : theme.colors.down)};
`;

const Grid = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  margin-top: ${({ theme }) => theme.spacing.md}px;
`;

const Cell = styled.View`
  width: 50%;
  padding: ${({ theme }) => theme.spacing.sm}px 0;
`;

const CellLabel = styled.Text`
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 16px;
  color: ${({ theme }) => theme.colors.textFaint};
`;

const CellValue = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.semibold};
  color: ${({ theme }) => theme.colors.text};
`;

// --- order row ---
const Row = styled.View`
  flex-direction: row;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.md}px 0;
  border-bottom-width: 1px;
  border-bottom-color: ${({ theme }) => theme.colors.border};
`;

const Left = styled.View`
  flex: 1;
`;

const BadgeRow = styled.View`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
`;

const Side = styled.Text<{ $buy: boolean }>`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $buy }) => ($buy ? theme.colors.buy : theme.colors.sell)};
`;

const TypeText = styled.Text`
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 18px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const TimeText = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 16px;
  color: ${({ theme }) => theme.colors.textFaint};
`;

const Mid = styled.View`
  align-items: flex-end;
  margin-right: ${({ theme }) => theme.spacing.md}px;
`;

const PriceText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.semibold};
  color: ${({ theme }) => theme.colors.text};
`;

const QtyText = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 16px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const RightCol = styled.View`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs}px;
  width: 58px;
  justify-content: flex-end;
`;

const StatusText = styled.Text<{ $status: OrderDto['status'] }>`
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 16px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $status }) =>
    $status === 'PENDING'
      ? theme.colors.brand
      : $status === 'FILLED'
        ? theme.colors.textSub
        : theme.colors.textFaint};
`;

const CancelX = styled.Pressable`
  width: 24px;
  height: 24px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.bgSoft};
`;
