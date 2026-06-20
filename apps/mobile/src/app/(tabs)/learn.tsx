import { ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../components/Header';
import { useQuizzes, useRewardSummary } from '../../hooks/useQuiz';
import { useQuizSession } from '../../store/quizSession';
import { useTabBarInset } from '../../hooks/useTabBarInset';
import { formatKrw } from '../../lib/format';
import type { QuizDto } from '../../lib/apiClient';

/** 학습 탭 — 추천 퀴즈 풀기 + AI 추가 문제 생성. */
export default function LearnScreen() {
  const tabBarInset = useTabBarInset();
  const { data: quizzes, isLoading } = useQuizzes();
  const { data: reward } = useRewardSummary();
  const setSession = useQuizSession((s) => s.setSession);

  const list = quizzes ?? [];
  const solvedCount = list.filter((q) => q.solved).length;
  const total = list.length;
  const unsolved = list.filter((q) => !q.solved);
  const allDone = total > 0 && unsolved.length === 0;

  const startSession = (qs: QuizDto[], title: string) => {
    if (qs.length === 0) return;
    setSession(qs, title);
    router.push('/quiz');
  };

  return (
    <Safe edges={['top']}>
      <Header />
      <Scroll showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: tabBarInset + 24 }}>
        <TitleRow>
          <Title>경제 학습</Title>
          {reward != null && (
            <RewardPill>
              <Ionicons name="wallet-outline" size={14} color="#16A34A" />
              <RewardText>적립 {formatKrw(reward.totalEarnedKrw)}</RewardText>
            </RewardPill>
          )}
        </TitleRow>
        <Sub>문제를 풀면 크레딧이 현금으로 적립돼요. 적립금은 바로 투자할 수 있어요!</Sub>

        {isLoading ? (
          <Center>
            <ActivityIndicator color="#84CC16" />
          </Center>
        ) : (
          <>
            {/* 진행도 */}
            <ProgressCard>
              <ProgressTop>
                <ProgressLabel>추천 문제</ProgressLabel>
                <ProgressCount>
                  {solvedCount}/{total}
                </ProgressCount>
              </ProgressTop>
              <Track>
                <Fill style={{ width: `${total > 0 ? (solvedCount / total) * 100 : 0}%` }} />
              </Track>
              {allDone ? (
                <DoneRow>
                  <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
                  <DoneText>모든 문제를 다 풀었어요! 🎉</DoneText>
                </DoneRow>
              ) : (
                <Primary onPress={() => startSession(unsolved, '추천 문제')}>
                  <PrimaryText>
                    {solvedCount > 0 ? '이어서 풀기' : '퀴즈 풀기'} ({unsolved.length})
                  </PrimaryText>
                </Primary>
              )}
            </ProgressCard>

            {/* AI 추가 문제 — 다 풀었으면 강조 */}
            <GenCard $highlight={allDone} onPress={() => router.push('/quiz-generate')}>
              <GenIcon $highlight={allDone}>
                <Ionicons name="sparkles" size={20} color={allDone ? '#fff' : '#84CC16'} />
              </GenIcon>
              <GenBody>
                <GenTitle>추가 문제 풀기</GenTitle>
                <GenSub>주제·난이도를 고르면 AI가 새 문제를 만들어줘요</GenSub>
              </GenBody>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </GenCard>

            {/* 추천 문제 목록 */}
            <SectionTitle>추천 문제</SectionTitle>
            {list.map((q) => (
              <QuizRow key={q.id} onPress={() => startSession([q], q.category)}>
                <RowLeft>
                  <CatChip>
                    <CatText>{q.category}</CatText>
                  </CatChip>
                  <QText numberOfLines={2}>{q.question}</QText>
                </RowLeft>
                {q.solved ? (
                  <Ionicons name="checkmark-circle" size={22} color="#22C55E" />
                ) : (
                  <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
                )}
              </QuizRow>
            ))}
          </>
        )}
      </Scroll>
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const Scroll = styled.ScrollView``;

const TitleRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px 0;
`;

const Title = styled.Text`
  font-size: ${({ theme }) => theme.font.xl}px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme }) => theme.colors.text};
`;

const RewardPill = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 4px;
  padding: 4px ${({ theme }) => theme.spacing.md}px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background-color: ${({ theme }) => theme.colors.brandBg};
`;

const RewardText = styled.Text`
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 16px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: #16a34a;
`;

const Sub = styled.Text`
  margin: 4px ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.lg}px;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Center = styled.View`
  padding: ${({ theme }) => theme.spacing.xxxl}px;
  align-items: center;
`;

const ProgressCard = styled.View`
  margin: 0 ${({ theme }) => theme.spacing.xl}px;
  padding: ${({ theme }) => theme.spacing.lg}px;
  border-radius: ${({ theme }) => theme.radius.lg}px;
  background-color: ${({ theme }) => theme.colors.bgSoft};
`;

const ProgressTop = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
`;

const ProgressLabel = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const ProgressCount = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.brand};
`;

const Track = styled.View`
  height: 8px;
  margin-top: ${({ theme }) => theme.spacing.md}px;
  background-color: ${({ theme }) => theme.colors.border};
  border-radius: 4px;
  overflow: hidden;
`;

const Fill = styled.View`
  height: 8px;
  background-color: ${({ theme }) => theme.colors.brand};
  border-radius: 4px;
`;

const DoneRow = styled.View`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
  margin-top: ${({ theme }) => theme.spacing.lg}px;
`;

const DoneText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Primary = styled.Pressable`
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  height: 48px;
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

const GenCard = styled.Pressable<{ $highlight: boolean }>`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md}px;
  margin: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px 0;
  padding: ${({ theme }) => theme.spacing.lg}px;
  border-radius: ${({ theme }) => theme.radius.lg}px;
  background-color: ${({ theme, $highlight }) => ($highlight ? theme.colors.brandBg : theme.colors.bg)};
  border-width: 1px;
  border-color: ${({ theme, $highlight }) => ($highlight ? theme.colors.brand : theme.colors.border)};
`;

const GenIcon = styled.View<{ $highlight: boolean }>`
  width: 40px;
  height: 40px;
  border-radius: 20px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme, $highlight }) => ($highlight ? theme.colors.brand : theme.colors.brandBg)};
`;

const GenBody = styled.View`
  flex: 1;
`;

const GenTitle = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const GenSub = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 16px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const SectionTitle = styled.Text`
  margin: ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.sm}px;
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const QuizRow = styled.Pressable`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md}px;
  margin: 0 ${({ theme }) => theme.spacing.xl}px;
  padding: ${({ theme }) => theme.spacing.md}px 0;
  border-bottom-width: 1px;
  border-bottom-color: ${({ theme }) => theme.colors.border};
`;

const RowLeft = styled.View`
  flex: 1;
  gap: 6px;
`;

const CatChip = styled.View`
  align-self: flex-start;
  padding: 2px ${({ theme }) => theme.spacing.sm}px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background-color: ${({ theme }) => theme.colors.brandBg};
`;

const CatText = styled.Text`
  font-size: 11px;
  line-height: 15px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.brand};
`;

const QText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  color: ${({ theme }) => theme.colors.text};
`;
