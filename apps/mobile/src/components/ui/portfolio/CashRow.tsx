import styled from 'styled-components/native';
import { formatKrw } from '../../../lib/format';

interface Props {
  balanceKrw: number;
}

/** 내 자산 — 원화(현금) 잔액 한 줄. 보유 코인 목록 위에 표시. */
export function CashRow({ balanceKrw }: Props) {
  return (
    <Row>
      <Left>
        <Badge>
          <BadgeText>₩</BadgeText>
        </Badge>
        <NameBox>
          <Name>원화</Name>
          <Sub>주문 가능 현금</Sub>
        </NameBox>
      </Left>
      <Right>
        <Valuation>{formatKrw(balanceKrw)}</Valuation>
        <Unit>KRW</Unit>
      </Right>
    </Row>
  );
}

const Row = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.lg}px ${({ theme }) => theme.spacing.xl}px;
`;

const Left = styled.View`
  flex-direction: row;
  align-items: center;
`;

const Badge = styled.View`
  width: 44px;
  height: 44px;
  border-radius: 22px;
  margin-right: ${({ theme }) => theme.spacing.md}px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.brandBg};
`;

const BadgeText = styled.Text`
  font-size: ${({ theme }) => theme.font.lg}px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme }) => theme.colors.brand};
`;

const NameBox = styled.View``;

const Name = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Sub = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Right = styled.View`
  align-items: flex-end;
`;

const Valuation = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Unit = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: ${({ theme }) => theme.colors.textFaint};
`;
