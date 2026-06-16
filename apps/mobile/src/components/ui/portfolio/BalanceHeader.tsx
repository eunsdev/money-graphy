import styled, { useTheme } from 'styled-components/native';
import { RollingNumber } from '../../RollingNumber';
import { formatNumber } from '../../../lib/format';

/** 포트폴리오 상단 — "내 보유자산 / 보유 자산 / 금액". */
export function BalanceHeader({ totalKrw }: { totalKrw: number }) {
  const theme = useTheme();
  return (
    <Wrap>
      <Heading>내 보유자산</Heading>
      <Caption>보유 자산</Caption>
      <AmountWrap>
        <RollingNumber
          value={totalKrw}
          format={formatNumber}
          fontSize={theme.font.xxl}
          color={theme.colors.text}
          fontWeight="700"
        />
      </AmountWrap>
    </Wrap>
  );
}

const Wrap = styled.View`
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.lg}px;
`;

const Heading = styled.Text`
  font-size: ${({ theme }) => theme.font.xl}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Caption = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.md}px;
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const AmountWrap = styled.View`
  margin-top: 2px;
`;
