import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import styled, { DefaultTheme } from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuizzes, useSubmitAnswer } from '../hooks/useQuiz';
import { useQuizSession } from '../store/quizSession';
import { useToast } from '../components/Toast/ToastProvider';
import { formatKrw } from '../lib/format';
import type { AnswerResultDto } from '../lib/apiClient';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
type OptState = 'default' | 'selected' | 'correct' | 'wrong' | 'dim';

/** 경제 퀴즈 풀이 화면. 세션(추천/AI 생성 묶음)으로 받은 문제를 푼다. */
export default function QuizScreen() {
  const router = useRouter();
  const sessionQuizzes = useQuizSession((s) => s.quizzes);
  const sessionTitle = useQuizSession((s) => s.title);
  const clearSession = useQuizSession((s) => s.clear);
  const toast = useToast();
  // 세션이 있으면 그 묶음을, 없으면 추천 문제로 폴백.
  const { data: recommended, isLoading: recLoading } = useQuizzes();
  const quizzes = sessionQuizzes ?? recommended;
  const isLoading = sessionQuizzes ? false : recLoading;
  const submit = useSubmitAnswer();

  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<AnswerResultDto | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [rewardTotal, setRewardTotal] = useState(0);
  const [finished, setFinished] = useState(false);

  const exit = () => {
    clearSession();
    router.back();
  };

  if (isLoading || !quizzes) {
    return (
      <Safe edges={['top']}>
        <Center>
          <ActivityIndicator color="#84CC16" />
        </Center>
      </Safe>
    );
  }

  const total = quizzes.length;

  if (finished) {
    const ratio = total > 0 ? correctCount / total : 0;
    const emoji = ratio === 1 ? '🏆' : ratio >= 0.6 ? '🎉' : ratio >= 0.3 ? '👍' : '📚';
    const msg = ratio === 1 ? '완벽해요!' : ratio >= 0.6 ? '잘했어요!' : ratio >= 0.3 ? '좋아요!' : '다시 도전해봐요!';
    const restart = () => {
      setIdx(0);
      setSelected(null);
      setResult(null);
      setCorrectCount(0);
      setRewardTotal(0);
      setFinished(false);
    };
    return (
      <Safe edges={['top', 'bottom']}>
        <ResultWrap>
          <BigEmoji>{emoji}</BigEmoji>
          <ResultMsg>{msg}</ResultMsg>
          <ScoreText>
            총 {total}문제 중 <Highlight>{correctCount}개</Highlight> 정답
          </ScoreText>
          {rewardTotal > 0 && (
            <RewardBadge>
              <Ionicons name="wallet" size={16} color="#16A34A" />
              <RewardBadgeText>{formatKrw(rewardTotal)} 적립 완료!</RewardBadgeText>
            </RewardBadge>
          )}
        </ResultWrap>
        <Footer>
          <PrimaryBtn onPress={restart}>
            <PrimaryText>다시 풀기</PrimaryText>
          </PrimaryBtn>
          <GhostBtn onPress={exit}>
            <GhostText>학습으로</GhostText>
          </GhostBtn>
        </Footer>
      </Safe>
    );
  }

  const current = quizzes[idx];

  const onSelect = (choice: number) => {
    if (result || submit.isPending) return;
    setSelected(choice);
    submit.mutate(
      { id: current.id, choice },
      {
        onSuccess: (r) => {
          setResult(r);
          if (r.correct) setCorrectCount((c) => c + 1);
          if (r.rewardKrw > 0) {
            setRewardTotal((t) => t + r.rewardKrw);
            toast(`${r.correct ? '정답! ' : ''}+${formatKrw(r.rewardKrw)} 적립 💰`, 'success');
          }
        },
        onError: () => setSelected(null),
      },
    );
  };

  const onNext = () => {
    if (idx + 1 >= total) {
      setFinished(true);
    } else {
      setIdx((i) => i + 1);
      setSelected(null);
      setResult(null);
    }
  };

  const progress = ((idx + (result ? 1 : 0)) / total) * 100;

  const stateOf = (i: number): OptState => {
    if (!result) return i === selected ? 'selected' : 'default';
    if (i === result.answerIndex) return 'correct';
    if (i === selected) return 'wrong';
    return 'dim';
  };

  return (
    <Safe edges={['top', 'bottom']}>
      <TopBar>
        <IconBtn onPress={exit} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#111827" />
        </IconBtn>
        <TopTitle numberOfLines={1}>{sessionTitle}</TopTitle>
        <Count>
          {idx + 1}/{total}
        </Count>
      </TopBar>
      <ProgressTrack>
        <ProgressFill style={{ width: `${progress}%` }} />
      </ProgressTrack>

      <Scroll showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <Chip>
          <ChipText>{current.category}</ChipText>
        </Chip>
        <Question>{current.question}</Question>

        {current.options.map((opt, i) => {
          const st = stateOf(i);
          return (
            <Option key={i} $state={st} disabled={!!result} onPress={() => onSelect(i)}>
              <Badge $state={st}>
                <BadgeText $state={st}>{LETTERS[i]}</BadgeText>
              </Badge>
              <OptText $state={st}>{opt}</OptText>
              {result && i === result.answerIndex && (
                <Ionicons name="checkmark-circle" size={22} color="#22C55E" />
              )}
              {result && i === selected && !result.correct && (
                <Ionicons name="close-circle" size={22} color="#DC2626" />
              )}
            </Option>
          );
        })}

        {result && (
          <ResultPanel>
            <ResultHead $correct={result.correct}>
              {result.correct ? '정답이에요! 🎉' : '아쉬워요 😅'}
            </ResultHead>
            <Explain>{result.explanation}</Explain>
            <RateRow>
              <RateLabel>전체 정답률</RateLabel>
              <RateVal>{result.correctRate}%</RateVal>
            </RateRow>
            <RateTrack>
              <RateFill style={{ width: `${result.correctRate}%` }} />
            </RateTrack>
            <AskBtn
              onPress={() =>
                router.push({
                  pathname: '/quiz-chat',
                  params: { id: current.id, question: current.question },
                })
              }
            >
              <Ionicons name="chatbubble-ellipses-outline" size={16} color="#16A34A" />
              <AskText>이 문제 질문하기</AskText>
            </AskBtn>
          </ResultPanel>
        )}
      </Scroll>

      {result && (
        <Footer>
          <PrimaryBtn onPress={onNext}>
            <PrimaryText>{idx + 1 >= total ? '결과 보기' : '다음 문제'}</PrimaryText>
          </PrimaryBtn>
        </Footer>
      )}
    </Safe>
  );
}

// --- option 상태별 색 ---
function optBg($state: OptState, theme: DefaultTheme): string {
  switch ($state) {
    case 'correct':
      return '#ECFDF5';
    case 'wrong':
      return '#FEF2F2';
    case 'selected':
      return theme.colors.brandBg;
    default:
      return theme.colors.bg;
  }
}
function optBorder($state: OptState, theme: DefaultTheme): string {
  switch ($state) {
    case 'correct':
      return '#22C55E';
    case 'wrong':
      return '#DC2626';
    case 'selected':
      return theme.colors.brand;
    default:
      return theme.colors.border;
  }
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const Center = styled.View`
  flex: 1;
  align-items: center;
  justify-content: center;
`;

const TopBar = styled.View`
  flex-direction: row;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.lg}px;
`;

const IconBtn = styled.Pressable``;

const TopTitle = styled.Text`
  flex: 1;
  text-align: center;
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Count = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.textSub};
  min-width: 36px;
  text-align: right;
`;

const ProgressTrack = styled.View`
  height: 6px;
  background-color: ${({ theme }) => theme.colors.border};
  border-radius: 3px;
  margin: 0 ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.lg}px;
  overflow: hidden;
`;

const ProgressFill = styled.View`
  height: 6px;
  background-color: ${({ theme }) => theme.colors.brand};
  border-radius: 3px;
`;

const Scroll = styled.ScrollView`
  flex: 1;
  padding: 0 ${({ theme }) => theme.spacing.xl}px;
`;

const Chip = styled.View`
  align-self: flex-start;
  padding: ${({ theme }) => theme.spacing.xs}px ${({ theme }) => theme.spacing.md}px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background-color: ${({ theme }) => theme.colors.brandBg};
`;

const ChipText = styled.Text`
  font-size: ${({ theme }) => theme.font.xs}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.brand};
`;

const Question = styled.Text`
  margin: ${({ theme }) => theme.spacing.md}px 0 ${({ theme }) => theme.spacing.xl}px;
  font-size: ${({ theme }) => theme.font.xl}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  line-height: 30px;
  color: ${({ theme }) => theme.colors.text};
`;

const Option = styled.Pressable<{ $state: OptState }>`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md}px;
  padding: ${({ theme }) => theme.spacing.lg}px;
  border-radius: 14px;
  border-width: 1.5px;
  margin-bottom: 10px;
  border-color: ${({ $state, theme }) => optBorder($state, theme)};
  background-color: ${({ $state, theme }) => optBg($state, theme)};
  opacity: ${({ $state }) => ($state === 'dim' ? 0.55 : 1)};
`;

const Badge = styled.View<{ $state: OptState }>`
  width: 28px;
  height: 28px;
  border-radius: 8px;
  align-items: center;
  justify-content: center;
  background-color: ${({ $state, theme }) =>
    $state === 'correct' ? '#22C55E' : $state === 'wrong' ? '#DC2626' : theme.colors.bgSoft};
`;

const BadgeText = styled.Text<{ $state: OptState }>`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ $state, theme }) =>
    $state === 'correct' || $state === 'wrong' ? theme.colors.white : theme.colors.textSub};
`;

const OptText = styled.Text<{ $state: OptState }>`
  flex: 1;
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: ${({ theme }) => theme.colors.text};
`;

const ResultPanel = styled.View`
  margin-top: ${({ theme }) => theme.spacing.md}px;
  padding: ${({ theme }) => theme.spacing.lg}px;
  border-radius: 14px;
  background-color: ${({ theme }) => theme.colors.bgSoft};
`;

const ResultHead = styled.Text<{ $correct: boolean }>`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ $correct, theme }) => ($correct ? '#16A34A' : theme.colors.up)};
`;

const Explain = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.sm}px;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 21px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const RateRow = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-top: ${({ theme }) => theme.spacing.lg}px;
`;

const RateLabel = styled.Text`
  font-size: ${({ theme }) => theme.font.xs}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const RateVal = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.brand};
`;

const RateTrack = styled.View`
  height: 6px;
  margin-top: 6px;
  background-color: ${({ theme }) => theme.colors.border};
  border-radius: 3px;
  overflow: hidden;
`;

const RateFill = styled.View`
  height: 6px;
  background-color: ${({ theme }) => theme.colors.brand};
  border-radius: 3px;
`;

const AskBtn = styled.Pressable`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  height: 44px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  background-color: ${({ theme }) => theme.colors.bg};
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.brand};
`;

const AskText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: #16a34a;
`;

const Footer = styled.View`
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px;
`;

const PrimaryBtn = styled.Pressable`
  height: 54px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.primary};
`;

const PrimaryText = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.white};
`;

const GhostBtn = styled.Pressable`
  margin-top: ${({ theme }) => theme.spacing.sm}px;
  height: 48px;
  align-items: center;
  justify-content: center;
`;

const GhostText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const ResultWrap = styled.View`
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing.xl}px;
`;

const BigEmoji = styled.Text`
  font-size: 64px;
`;

const ResultMsg = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  font-size: ${({ theme }) => theme.font.xxl}px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme }) => theme.colors.text};
`;

const ScoreText = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.md}px;
  font-size: ${({ theme }) => theme.font.md}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Highlight = styled.Text`
  color: ${({ theme }) => theme.colors.brand};
  font-weight: ${({ theme }) => theme.weight.bold};
`;

const RewardBadge = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 6px;
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.lg}px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background-color: ${({ theme }) => theme.colors.brandBg};
`;

const RewardBadgeText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: #16a34a;
`;
