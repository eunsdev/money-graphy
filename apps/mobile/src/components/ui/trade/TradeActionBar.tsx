import styled from 'styled-components/native';

interface Props {
  onBuy?: () => void;
  onSell?: () => void;
}

/** 하단 매수(빨강)/매도(파랑) 액션 바. */
export function TradeActionBar({ onBuy, onSell }: Props) {
  return (
    <Bar>
      <Action $color="buy" onPress={onBuy}>
        <Label>매수</Label>
      </Action>
      <Action $color="sell" onPress={onSell}>
        <Label>매도</Label>
      </Action>
    </Bar>
  );
}

const Bar = styled.View`
  flex-direction: row;
  gap: ${({ theme }) => theme.spacing.md}px;
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px;
`;

const Action = styled.Pressable<{ $color: 'buy' | 'sell' }>`
  flex: 1;
  height: 56px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme, $color }) => ($color === 'buy' ? theme.colors.buy : theme.colors.sell)};
`;

const Label = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.white};
`;
