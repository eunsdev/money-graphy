import styled from 'styled-components/native';
import { CoinIcon } from '../../CoinIcon';
import type { OrderDto } from '../../../lib/apiClient';
import { baseAsset } from '../../../lib/binance';
import { formatKrw, formatQuantity } from '../../../lib/format';

interface Props {
  orders: OrderDto[]; // PENDING 만
  onCancel: (id: string) => void;
  cancelingId?: string;
}

/** 내 자산 하단 — 아직 체결되지 않은 지정가 주문(대기 포지션) + 닫기(취소). */
export function OpenOrders({ orders, onCancel, cancelingId }: Props) {
  if (orders.length === 0) return null;

  return (
    <Wrap>
      <SectionTitle>미체결 주문 {orders.length}</SectionTitle>
      <Caption>지정가에 도달하면 자동 체결돼요. 도달 전엔 여기서 닫을 수 있어요.</Caption>
      {orders.map((o) => {
        const base = baseAsset(o.symbol);
        const isBuy = o.side === 'BUY';
        return (
          <Row key={o.id}>
            <CoinIcon symbol={base} size={36} />
            <Info>
              <Line1>
                <Name>{base}</Name>
                <SideTag $buy={isBuy}>
                  <SideTagText $buy={isBuy}>{isBuy ? '매수' : '매도'}</SideTagText>
                </SideTag>
              </Line1>
              <Sub>
                지정가 {formatKrw(o.limitPriceKrw ?? 0)} · {formatQuantity(o.quantity)} {base}
              </Sub>
            </Info>
            <CloseBtn
              onPress={() => onCancel(o.id)}
              disabled={cancelingId === o.id}
              hitSlop={6}
            >
              <CloseText>닫기</CloseText>
            </CloseBtn>
          </Row>
        );
      })}
    </Wrap>
  );
}

const Wrap = styled.View`
  margin-top: ${({ theme }) => theme.spacing.md}px;
  padding-top: ${({ theme }) => theme.spacing.lg}px;
  border-top-width: 8px;
  border-top-color: ${({ theme }) => theme.colors.bgSoft};
`;

const SectionTitle = styled.Text`
  padding: 0 ${({ theme }) => theme.spacing.xl}px;
  font-size: ${({ theme }) => theme.font.md}px;
  line-height: 22px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Caption = styled.Text`
  padding: 2px ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.sm}px;
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 18px;
  color: ${({ theme }) => theme.colors.textFaint};
`;

const Row = styled.View`
  flex-direction: row;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px;
`;

const Info = styled.View`
  flex: 1;
  margin-left: ${({ theme }) => theme.spacing.md}px;
`;

const Line1 = styled.View`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
`;

const Name = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  line-height: 22px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const SideTag = styled.View<{ $buy: boolean }>`
  padding: 1px ${({ theme }) => theme.spacing.sm}px;
  border-radius: ${({ theme }) => theme.radius.sm}px;
  background-color: ${({ $buy }) => ($buy ? '#FEF2F2' : '#EFF6FF')};
`;

const SideTagText = styled.Text<{ $buy: boolean }>`
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 16px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $buy }) => ($buy ? theme.colors.buy : theme.colors.sell)};
`;

const Sub = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const CloseBtn = styled.Pressable`
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.lg}px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.borderStrong};
  opacity: ${({ disabled }) => (disabled ? 0.5 : 1)};
`;

const CloseText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.textSub};
`;
