import styled from 'styled-components/native';
import type { Quiz } from '../../../types';

/** 홈 상단 경제 퀴즈 배너 (라임 배경 + 응답률). */
export function QuizBanner({ quiz, onPress }: { quiz: Quiz; onPress?: () => void }) {
  return (
    <Banner onPress={onPress}>
      <Emoji>🙋‍♂️</Emoji>
      <TextBox>
        <Question>{quiz.question}</Question>
        <Rate>{quiz.answerRate}% 가 응답 하였어요.</Rate>
      </TextBox>
    </Banner>
  );
}

const Banner = styled.Pressable`
  flex-direction: row;
  align-items: center;
  background-color: ${({ theme }) => theme.colors.brandBg};
  border-radius: ${({ theme }) => theme.radius.md}px;
  padding: ${({ theme }) => theme.spacing.lg}px;
  margin: 0 ${({ theme }) => theme.spacing.xl}px;
`;

const Emoji = styled.Text`
  font-size: 22px;
  margin-right: ${({ theme }) => theme.spacing.md}px;
`;

const TextBox = styled.View`
  flex: 1;
`;

const Question = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Rate = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  color: ${({ theme }) => theme.colors.textSub};
`;
