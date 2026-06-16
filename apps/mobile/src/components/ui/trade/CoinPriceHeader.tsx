import styled, { useTheme } from 'styled-components/native';
import { RollingNumber } from '../../RollingNumber';
import { useChangeColor } from '../../../hooks/useChangeColor';
import { formatChangeAmount, formatPercentSigned, formatPriceKrw } from '../../../lib/format';

interface Props {
  nameKo: string;
  priceKrw?: number;
  changePct: number;
}

/** 코인 상세 상단 — 이름 / 현재가(롤링) / 24h 등락. */
export function CoinPriceHeader({ nameKo, priceKrw, changePct }: Props) {
  const theme = useTheme();
  const color = useChangeColor(changePct);
  const changeAmount = priceKrw != null ? (priceKrw * changePct) / 100 : 0;
  return (
    <Wrap>
      <NameKo>{nameKo}</NameKo>
      <PriceWrap>
        {priceKrw != null ? (
          <RollingNumber
            value={priceKrw}
            format={formatPriceKrw}
            fontSize={28}
            color={theme.colors.text}
            fontWeight="700"
          />
        ) : (
          <PriceStatic>-</PriceStatic>
        )}
      </PriceWrap>
      <Change style={{ color }}>
        24h {formatChangeAmount(Math.round(changeAmount))} ({formatPercentSigned(changePct)})
      </Change>
    </Wrap>
  );
}

const Wrap = styled.View`
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.lg}px;
`;

const NameKo = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const PriceWrap = styled.View`
  margin-top: 2px;
`;

const PriceStatic = styled.Text`
  font-size: 28px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
`;

const Change = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.medium};
`;
