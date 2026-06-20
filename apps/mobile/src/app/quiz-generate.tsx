import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGenerateQuiz } from '../hooks/useQuiz';
import { useQuizSession } from '../store/quizSession';
import { useToast } from '../components/Toast/ToastProvider';
import type { Difficulty } from '../lib/apiClient';

const TOPICS = ['투자 기초', '주식', '가상화폐', '금리·환율', '세금', '부동산', '경제 상식'];
const DIFFS: { key: Difficulty; label: string }[] = [
  { key: 'EASY', label: '쉬움' },
  { key: 'NORMAL', label: '보통' },
  { key: 'HARD', label: '어려움' },
];

/** AI 문제 생성 — 주제·난이도 선택 후 생성하면 풀이 화면으로. */
export default function QuizGenerateScreen() {
  const [topic, setTopic] = useState('투자 기초');
  const [custom, setCustom] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('NORMAL');
  const generate = useGenerateQuiz();
  const setSession = useQuizSession((s) => s.setSession);
  const toast = useToast();

  const finalTopic = custom.trim() || topic;

  const onGenerate = () => {
    generate.mutate(
      { topic: finalTopic, difficulty, count: 5 },
      {
        onSuccess: (quizzes) => {
          if (quizzes.length === 0) {
            toast('문제를 생성하지 못했어요. 다시 시도해 주세요.', 'error');
            return;
          }
          setSession(quizzes, `AI · ${finalTopic}`);
          router.replace('/quiz');
        },
        onError: (e) => toast(e instanceof Error ? e.message : '생성에 실패했어요.', 'error'),
      },
    );
  };

  if (generate.isPending) {
    return (
      <Safe edges={['top', 'bottom']}>
        <Loading>
          <Ionicons name="sparkles" size={40} color="#84CC16" />
          <LoadingText>AI가 문제를 만들고 있어요…</LoadingText>
          <ActivityIndicator color="#84CC16" style={{ marginTop: 12 }} />
        </Loading>
      </Safe>
    );
  }

  return (
    <Safe edges={['top', 'bottom']}>
      <TopBar>
        <IconBtn onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#111827" />
        </IconBtn>
        <TopTitle>추가 문제 만들기</TopTitle>
        <Spacer />
      </TopBar>

      <Body>
        <Label>주제</Label>
        <Chips>
          {TOPICS.map((t) => {
            const active = !custom.trim() && topic === t;
            return (
              <Chip key={t} $active={active} onPress={() => { setTopic(t); setCustom(''); }}>
                <ChipText $active={active}>{t}</ChipText>
              </Chip>
            );
          })}
        </Chips>
        <CustomInput
          value={custom}
          onChangeText={setCustom}
          placeholder="직접 입력 (예: 복리의 마법)"
          placeholderTextColor="#9CA3AF"
        />

        <Label>난이도</Label>
        <Segment>
          {DIFFS.map((d) => (
            <Seg key={d.key} $active={difficulty === d.key} onPress={() => setDifficulty(d.key)}>
              <SegText $active={difficulty === d.key}>{d.label}</SegText>
            </Seg>
          ))}
        </Segment>

        <Hint>선택한 주제·난이도로 AI가 5문제를 만들어요.</Hint>
      </Body>

      <Footer>
        <Generate onPress={onGenerate}>
          <Ionicons name="sparkles" size={18} color="#fff" />
          <GenerateText>문제 생성</GenerateText>
        </Generate>
      </Footer>
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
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

const Spacer = styled.View`
  width: 26px;
`;

const Body = styled.View`
  flex: 1;
  padding: ${({ theme }) => theme.spacing.lg}px ${({ theme }) => theme.spacing.xl}px;
`;

const Label = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  margin-bottom: ${({ theme }) => theme.spacing.md}px;
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Chips = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.sm}px;
`;

const Chip = styled.Pressable<{ $active: boolean }>`
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.md}px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background-color: ${({ theme, $active }) => ($active ? theme.colors.brand : theme.colors.bgSoft)};
  border-width: 1px;
  border-color: ${({ theme, $active }) => ($active ? theme.colors.brand : theme.colors.border)};
`;

const ChipText = styled.Text<{ $active: boolean }>`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: ${({ theme, $active }) => ($active ? theme.colors.white : theme.colors.textSub)};
`;

const CustomInput = styled.TextInput`
  margin-top: ${({ theme }) => theme.spacing.md}px;
  padding: ${({ theme }) => theme.spacing.md}px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.font.md}px;
  color: ${({ theme }) => theme.colors.text};
`;

const Segment = styled.View`
  flex-direction: row;
  gap: ${({ theme }) => theme.spacing.sm}px;
`;

const Seg = styled.Pressable<{ $active: boolean }>`
  flex: 1;
  padding: ${({ theme }) => theme.spacing.md}px 0;
  align-items: center;
  border-radius: ${({ theme }) => theme.radius.md}px;
  background-color: ${({ theme, $active }) => ($active ? theme.colors.brandBg : theme.colors.bgSoft)};
  border-width: 1px;
  border-color: ${({ theme, $active }) => ($active ? theme.colors.brand : theme.colors.border)};
`;

const SegText = styled.Text<{ $active: boolean }>`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $active }) => ($active ? theme.colors.brand : theme.colors.textSub)};
`;

const Hint = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 18px;
  color: ${({ theme }) => theme.colors.textFaint};
`;

const Footer = styled.View`
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px;
`;

const Generate = styled.Pressable`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
  height: 54px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  background-color: ${({ theme }) => theme.colors.primary};
`;

const GenerateText = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.white};
`;

const Loading = styled.View`
  flex: 1;
  align-items: center;
  justify-content: center;
`;

const LoadingText = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;
