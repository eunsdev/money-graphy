import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useToast } from '../components/Toast/ToastProvider';
import { Markdown } from '../components/chat/Markdown';
import { api } from '../lib/apiClient';

interface Msg {
  role: 'USER' | 'ASSISTANT';
  content: string;
}

const SUGGESTS = ['왜 이게 정답이야?', '더 쉽게 설명해줘', '실생활 예시 알려줘'];

/** 특정 문제에 대해 묻는 챗 (RAG·웹 없이 문제 컨텍스트만). */
export default function QuizChatScreen() {
  const { id, question } = useLocalSearchParams<{ id: string; question?: string }>();
  const toast = useToast();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const scrollEnd = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 40);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!id || pending || !text) return;
    const history = [...messages];
    setMessages((m) => [...m, { role: 'USER', content: text }]);
    setInput('');
    setPending(true);
    scrollEnd();
    try {
      const res = await api.askQuiz(id, text, history);
      setMessages((m) => [...m, { role: 'ASSISTANT', content: res.answer }]);
    } catch (e) {
      toast(e instanceof Error ? e.message : '답변을 받지 못했어요', 'error');
    } finally {
      setPending(false);
      scrollEnd();
    }
  };

  return (
    <Safe edges={['top', 'bottom']}>
      <TopBar>
        <IconBtn onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#111827" />
        </IconBtn>
        <TopTitle>문제 도우미</TopTitle>
        <Spacer />
      </TopBar>

      <Avoider behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={8}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          {/* 문제 카드 */}
          {question ? (
            <QuizCard>
              <QLabel>Q.</QLabel>
              <QText>{question}</QText>
            </QuizCard>
          ) : null}

          {messages.length === 0 && (
            <Bubble $me={false}>
              <Markdown text="이 문제에 대해 궁금한 걸 물어보세요! 정답 이유, 개념, 예시 등 뭐든 좋아요. 🙂" />
            </Bubble>
          )}

          {messages.map((m, i) => {
            const me = m.role === 'USER';
            return (
              <MsgWrap key={i} $me={me}>
                <Bubble $me={me}>
                  {me ? <BubbleText>{m.content}</BubbleText> : <Markdown text={m.content} />}
                </Bubble>
              </MsgWrap>
            );
          })}

          {pending && (
            <Bubble $me={false}>
              <ActivityIndicator color="#84CC16" />
            </Bubble>
          )}
        </ScrollView>

        {!pending && messages.length === 0 && (
          <FollowScroll
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: 'center' }}
          >
            {SUGGESTS.map((q) => (
              <FollowChip key={q} onPress={() => send(q)}>
                <Ionicons name="sparkles-outline" size={13} color="#84CC16" />
                <FollowText numberOfLines={1}>{q}</FollowText>
              </FollowChip>
            ))}
          </FollowScroll>
        )}

        <InputBar>
          <Input
            value={input}
            onChangeText={setInput}
            placeholder="이 문제에 대해 물어보세요"
            placeholderTextColor="#9CA3AF"
            onSubmitEditing={() => send(input)}
            returnKeyType="send"
            blurOnSubmit={false}
          />
          <SendBtn $on={!!input.trim() && !pending} onPress={() => send(input)} disabled={!input.trim() || pending}>
            <Ionicons name="arrow-up" size={20} color="#fff" />
          </SendBtn>
        </InputBar>
      </Avoider>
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
  border-bottom-width: 1px;
  border-bottom-color: ${({ theme }) => theme.colors.border};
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

const Avoider = styled(KeyboardAvoidingView)`
  flex: 1;
`;

const QuizCard = styled.View`
  flex-direction: row;
  gap: ${({ theme }) => theme.spacing.sm}px;
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.lg}px;
  border-radius: ${({ theme }) => theme.radius.lg}px;
  background-color: ${({ theme }) => theme.colors.brandBg};
  margin-bottom: ${({ theme }) => theme.spacing.lg}px;
`;

const QLabel = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme }) => theme.colors.brand};
`;

const QText = styled.Text`
  flex: 1;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 22px;
  font-weight: ${({ theme }) => theme.weight.semibold};
  color: ${({ theme }) => theme.colors.text};
`;

const MsgWrap = styled.View<{ $me: boolean }>`
  align-items: ${({ $me }) => ($me ? 'flex-end' : 'flex-start')};
  margin-bottom: ${({ theme }) => theme.spacing.md}px;
`;

const Bubble = styled.View<{ $me: boolean }>`
  max-width: 86%;
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.lg}px;
  border-radius: 18px;
  margin-bottom: ${({ theme }) => theme.spacing.md}px;
  align-self: ${({ $me }) => ($me ? 'flex-end' : 'flex-start')};
  background-color: ${({ theme, $me }) => ($me ? theme.colors.primary : theme.colors.bgSoft)};
`;

const BubbleText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 22px;
  color: ${({ theme }) => theme.colors.white};
`;

const FollowScroll = styled.ScrollView`
  flex-grow: 0;
  margin-bottom: ${({ theme }) => theme.spacing.sm}px;
`;

const FollowChip = styled.Pressable`
  flex-direction: row;
  align-items: center;
  gap: 4px;
  height: 34px;
  padding: 0 ${({ theme }) => theme.spacing.md}px;
  border-radius: 17px;
  background-color: ${({ theme }) => theme.colors.brandBg};
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.brand};
`;

const FollowText = styled.Text`
  font-size: ${({ theme }) => theme.font.xs}px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: #16a34a;
`;

const InputBar = styled.View`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.lg}px;
  border-top-width: 1px;
  border-top-color: ${({ theme }) => theme.colors.border};
`;

const Input = styled.TextInput`
  flex: 1;
  height: 44px;
  padding: 0 ${({ theme }) => theme.spacing.lg}px;
  border-radius: 22px;
  background-color: ${({ theme }) => theme.colors.bgSoft};
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.text};
`;

const SendBtn = styled.Pressable<{ $on: boolean }>`
  width: 40px;
  height: 40px;
  border-radius: 20px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme, $on }) => ($on ? theme.colors.primary : theme.colors.borderStrong)};
`;
