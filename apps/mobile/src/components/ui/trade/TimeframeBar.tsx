import { ScrollView } from 'react-native';
import styled from 'styled-components/native';
import { TIMEFRAMES, type Timeframe } from '../../../lib/binance';

interface Props {
  value: string; // 선택된 Timeframe.key
  onChange: (tf: Timeframe) => void;
}

/** 차트 기간 선택 바 (1분 ~ 1년). 가로 스크롤. */
export function TimeframeBar({ value, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}
    >
      {TIMEFRAMES.map((tf) => (
        <Chip key={tf.key} $active={tf.key === value} onPress={() => onChange(tf)}>
          <ChipText $active={tf.key === value}>{tf.label}</ChipText>
        </Chip>
      ))}
    </ScrollView>
  );
}

const Chip = styled.Pressable<{ $active: boolean }>`
  padding: ${({ theme }) => theme.spacing.xs}px ${({ theme }) => theme.spacing.md}px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background-color: ${({ theme, $active }) => ($active ? theme.colors.text : theme.colors.bgSoft)};
`;

const ChipText = styled.Text<{ $active: boolean }>`
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 18px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $active }) => ($active ? theme.colors.white : theme.colors.textSub)};
`;
