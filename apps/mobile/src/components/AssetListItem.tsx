import styled from 'styled-components/native';
import { CoinIcon } from './CoinIcon';
import { useChangeColor } from '../hooks/useChangeColor';
import { formatKrw, formatPercentSigned } from '../lib/format';

interface Props {
  name: string; //          표시 이름 (예: BTC)
  symbol: string; //        아이콘용 심볼 (예: BTC)
  quantityLabel: string; // 예: "0.5 BTC"
  valuationKrw: number; //  평가액
  changeRate: number; //    평단 대비 손익률(%)
  onPress?: () => void;
}

/** 보유 자산 한 줄 (home·portfolio 공용). */
export function AssetListItem({ name, symbol, quantityLabel, valuationKrw, changeRate, onPress }: Props) {
  const changeColor = useChangeColor(changeRate);
  return (
    <Row onPress={onPress}>
      <Left>
        <IconWrap>
          <CoinIcon symbol={symbol} size={44} />
        </IconWrap>
        <NameBox>
          <Name>{name}</Name>
          <Qty>{quantityLabel}</Qty>
        </NameBox>
      </Left>
      <Right>
        <Valuation>{formatKrw(valuationKrw)}</Valuation>
        <Change style={{ color: changeColor }}>{formatPercentSigned(changeRate)}</Change>
      </Right>
    </Row>
  );
}

const Row = styled.Pressable`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.lg}px ${({ theme }) => theme.spacing.xl}px;
`;

const Left = styled.View`
  flex-direction: row;
  align-items: center;
`;

const IconWrap = styled.View`
  margin-right: ${({ theme }) => theme.spacing.md}px;
`;

const NameBox = styled.View``;

const Name = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Qty = styled.Text`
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

const Change = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  font-weight: ${({ theme }) => theme.weight.medium};
`;
