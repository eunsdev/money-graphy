import { memo } from 'react';
import styled from 'styled-components/native';
import { CoinIcon } from '../../CoinIcon';
import { useChangeColor } from '../../../hooks/useChangeColor';
import { formatPercentSigned, formatPriceKrw } from '../../../lib/format';

interface Props {
  nameKo: string;
  pair: string;
  priceKrw: number;
  changePct: number;
  onPress?: () => void;
}

/** 거래소 코인 목록 한 줄 — 좌: 이름/페어, 우: 현재가/등락. */
function CoinRowBase({ nameKo, pair, priceKrw, changePct, onPress }: Props) {
  const color = useChangeColor(changePct);
  return (
    <Row onPress={onPress}>
      <Left>
        <IconWrap>
          <CoinIcon symbol={nameKo} size={36} />
        </IconWrap>
        <NameBox>
          <NameKo>{nameKo}</NameKo>
          <Pair>{pair}</Pair>
        </NameBox>
      </Left>
      <Right>
        <Price>{formatPriceKrw(priceKrw)}</Price>
        <Change style={{ color }}>{formatPercentSigned(changePct)}</Change>
      </Right>
    </Row>
  );
}

export const CoinRow = memo(CoinRowBase);

const Row = styled.Pressable`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px;
`;

const Left = styled.View`
  flex-direction: row;
  align-items: center;
`;

const IconWrap = styled.View`
  margin-right: ${({ theme }) => theme.spacing.md}px;
`;

const NameBox = styled.View``;

const NameKo = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Pair = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Right = styled.View`
  align-items: flex-end;
`;

const Price = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Change = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  font-weight: ${({ theme }) => theme.weight.medium};
`;
