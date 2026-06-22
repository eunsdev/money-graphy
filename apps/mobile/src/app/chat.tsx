import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  View,
  type TextInput,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useToast } from '../components/Toast/ToastProvider';
import { Markdown } from '../components/chat/Markdown';
import { MessageContextMenu, type Rect } from '../components/chat/MessageContextMenu';
import { streamChatMessage, streamRegenerate } from '../lib/chatStream';
import { api, type ChatMessageDto, type ChatSourceDto, type OnboardingDto } from '../lib/apiClient';

/** 경제 RAG 챗봇 — 스트리밍 + 마크다운 + 초기화. */
export default function ChatScreen() {
  const toast = useToast();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [onboarding, setOnboarding] = useState<OnboardingDto | null>(null);
  const [sources, setSources] = useState<Record<string, ChatSourceDto[]>>({});
  const [followups, setFollowups] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [booting, setBooting] = useState(true);
  const [pending, setPending] = useState(false);
  const [input, setInput] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string; snippet: string } | null>(null);
  const [menu, setMenu] = useState<{ rect: Rect; message: ChatMessageDto; isLast: boolean } | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const bubbleRefs = useRef<Record<string, View>>({});

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'ASSISTANT')?.id ?? null;

  const initSession = async () => {
    try {
      const s = await api.createChatSession();
      setSessionId(s.sessionId);
      if (s.isNew) {
        setOnboarding(s.onboarding);
        setFollowups(s.onboarding?.suggestions ?? []);
      } else {
        const msgs = await api.getChatMessages(s.sessionId);
        setMessages(msgs);
        if (msgs.length === 0) {
          setOnboarding(s.onboarding);
          setFollowups(s.onboarding?.suggestions ?? []);
        }
      }
    } catch {
      toast('챗봇을 불러오지 못했어요', 'error');
    } finally {
      setBooting(false);
    }
  };

  useEffect(() => {
    initSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scrollEnd = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 40);

  const send = (raw: string) => {
    const text = raw.trim();
    if (!sessionId || pending || !text) return;
    const userMsg: ChatMessageDto = {
      id: `u${Date.now()}`,
      role: 'USER',
      content: text,
      createdAt: new Date().toISOString(),
    };
    const tempId = `a${Date.now()}`;
    const aMsg: ChatMessageDto = {
      id: tempId,
      role: 'ASSISTANT',
      content: '',
      createdAt: new Date().toISOString(),
    };
    setMessages((m) => [...m, userMsg, aMsg]);
    setOnboarding(null);
    setFollowups([]);
    setReplyTo(null);
    setInput('');
    setPending(true);
    scrollEnd();

    streamChatMessage(sessionId, text, {
      onToken: (d) => setMessages((m) => m.map((x) => (x.id === tempId ? { ...x, content: x.content + d } : x))),
      onDone: ({ id, createdAt, sources: src, followups: fu }) => {
        setMessages((m) => m.map((x) => (x.id === tempId ? { ...x, id, createdAt } : x)));
        if (src?.length) setSources((s) => ({ ...s, [id]: src }));
        setFollowups(fu ?? []);
        setPending(false);
        scrollEnd();
      },
      onError: (msg) => {
        setPending(false);
        // 폴백: 논스트리밍으로 재시도
        api
          .sendChatMessage(sessionId, text)
          .then((res) => {
            setMessages((m) => m.map((x) => (x.id === tempId ? res.message : x)));
            if (res.sources?.length) setSources((s) => ({ ...s, [res.message.id]: res.sources }));
            setFollowups(res.followups ?? []);
          })
          .catch(() => {
            setMessages((m) => m.filter((x) => x.id !== tempId));
            toast(msg, 'error');
          });
      },
    });
  };

  // 마지막 답변 재생성 (스트리밍으로 기존 말풍선 내용 교체).
  const regenerate = () => {
    if (!sessionId || pending || !lastAssistantId) return;
    const targetId = lastAssistantId;
    setMessages((m) => m.map((x) => (x.id === targetId ? { ...x, content: '' } : x)));
    setFollowups([]);
    setPending(true);
    scrollEnd();
    streamRegenerate(sessionId, {
      onToken: (d) =>
        setMessages((m) => m.map((x) => (x.id === targetId ? { ...x, content: x.content + d } : x))),
      onDone: ({ id, createdAt, sources: src, followups: fu }) => {
        setMessages((m) => m.map((x) => (x.id === targetId ? { ...x, id, createdAt } : x)));
        if (src?.length) setSources((s) => ({ ...s, [id]: src }));
        setFollowups(fu ?? []);
        setPending(false);
        scrollEnd();
      },
      onError: (msg) => {
        setPending(false);
        toast(msg, 'error');
      },
    });
  };

  const reply = (m: ChatMessageDto) => {
    setReplyTo({ id: m.id, snippet: m.content.replace(/\s+/g, ' ').slice(0, 60) });
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  // 답변 길게 누르기 → 말풍선 위치 측정 후 컨텍스트 메뉴 표시.
  const openMessageMenu = (m: ChatMessageDto) => {
    if (m.role !== 'ASSISTANT' || m.content === '' || pending) return;
    const node = bubbleRefs.current[m.id];
    if (!node) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    node.measureInWindow((x, y, width, height) => {
      if (!width || !height) return;
      setMenu({ rect: { x, y, width, height }, message: m, isLast: m.id === lastAssistantId });
    });
  };

  const resetChat = async () => {
    setMenuOpen(false);
    if (!sessionId) return;
    setBooting(true);
    try {
      await api.deleteChatSession(sessionId);
    } catch {
      /* 이미 없을 수도 */
    }
    setMessages([]);
    setSources({});
    setExpanded({});
    setFollowups([]);
    setOnboarding(null);
    setSessionId(null);
    await initSession();
    toast('채팅을 초기화했어요', 'info');
  };

  return (
    <Safe edges={['top', 'bottom']}>
      <TopBar>
        <IconBtn onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#111827" />
        </IconBtn>
        <TopTitle>경제 도우미</TopTitle>
        <IconBtn onPress={() => setMenuOpen(true)} hitSlop={12}>
          <Ionicons name="ellipsis-horizontal" size={22} color="#6B7280" />
        </IconBtn>
      </TopBar>

      {booting ? (
        <Center>
          <Ionicons name="chatbubble-ellipses" size={40} color="#84CC16" />
          <BootText>챗봇을 준비 중이에요…</BootText>
          <ActivityIndicator color="#84CC16" style={{ marginTop: 12 }} />
        </Center>
      ) : (
        <Avoider behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={8}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          >
            {onboarding && (
              <Bubble $me={false}>
                <Markdown text={onboarding.welcome} />
              </Bubble>
            )}

            {messages.map((m) => {
              const me = m.role === 'USER';
              const srcs = sources[m.id];
              const open = expanded[m.id];
              return (
                <MsgWrap key={m.id} $me={me}>
                  <Bubble
                    $me={me}
                    onLongPress={() => openMessageMenu(m)}
                    delayLongPress={300}
                    disabled={me || m.content === ''}
                    {...({
                      ref: (n: View | null) => {
                        if (n) bubbleRefs.current[m.id] = n;
                      },
                      collapsable: false,
                    } as Record<string, unknown>)}
                  >
                    {me ? (
                      <BubbleText>{m.content}</BubbleText>
                    ) : m.content === '' ? (
                      <ActivityIndicator color="#84CC16" />
                    ) : (
                      <Markdown text={m.content} />
                    )}
                  </Bubble>
                  {srcs && srcs.length > 0 && (
                    <SourceBox>
                      <SourceToggle
                        onPress={() => setExpanded((e) => ({ ...e, [m.id]: !e[m.id] }))}
                        hitSlop={6}
                      >
                        <SourceToggleText>출처 {srcs.length}개</SourceToggleText>
                        <Ionicons
                          name={open ? 'chevron-down' : 'chevron-forward'}
                          size={14}
                          color="#6B7280"
                        />
                      </SourceToggle>
                      {open && (
                        <Sources>
                          {srcs.map((s, i) => (
                            <SourceChip
                              key={s.url}
                              onPress={() =>
                                router.push({ pathname: '/article', params: { url: s.url, title: s.title } })
                              }
                            >
                              <SourceNum>{i + 1}</SourceNum>
                              <SourceText numberOfLines={1}>
                                {s.title}
                                {s.press ? ` · ${s.press}` : ''}
                              </SourceText>
                              <Ionicons name="open-outline" size={13} color="#9CA3AF" />
                            </SourceChip>
                          ))}
                        </Sources>
                      )}
                    </SourceBox>
                  )}
                </MsgWrap>
              );
            })}
          </ScrollView>

          {/* 관련 질문 (입력창 위) */}
          {!pending && !replyTo && followups.length > 0 && (
            <FollowScroll
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: 'center' }}
            >
              {followups.map((q) => (
                <FollowChip key={q} onPress={() => send(q)}>
                  <Ionicons name="sparkles-outline" size={13} color="#84CC16" />
                  <FollowText numberOfLines={1}>{q}</FollowText>
                </FollowChip>
              ))}
            </FollowScroll>
          )}

          {/* 답변에 이어 질문(reply) 배너 */}
          {replyTo && (
            <ReplyBanner>
              <Ionicons name="arrow-undo" size={15} color="#6B7280" />
              <ReplyText numberOfLines={1}>이 답변에 이어 질문 · {replyTo.snippet}…</ReplyText>
              <ReplyClose onPress={() => setReplyTo(null)} hitSlop={8}>
                <Ionicons name="close" size={16} color="#6B7280" />
              </ReplyClose>
            </ReplyBanner>
          )}

          <InputBar>
            <Input
              // styled-components(v5 타입)이 ref 를 노출하지 않아 spread 로 우회.
              {...({ ref: inputRef } as Record<string, unknown>)}
              value={input}
              onChangeText={setInput}
              placeholder="경제가 궁금하면 물어보세요"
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
      )}

      {/* 답변 길게 누르기 → 인스타 스타일 컨텍스트 메뉴 */}
      <MessageContextMenu
        visible={!!menu}
        rect={menu?.rect ?? null}
        content={menu?.message.content ?? ''}
        isLast={menu?.isLast ?? false}
        onReply={() => menu && reply(menu.message)}
        onRegenerate={regenerate}
        onClose={() => setMenu(null)}
      />

      {/* ... 메뉴 */}
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <MenuBackdrop onPress={() => setMenuOpen(false)}>
          <Menu>
            <MenuItem onPress={resetChat}>
              <Ionicons name="refresh" size={18} color="#DC2626" />
              <MenuText>채팅 초기화</MenuText>
            </MenuItem>
          </Menu>
        </MenuBackdrop>
      </Modal>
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

const Center = styled.View`
  flex: 1;
  align-items: center;
  justify-content: center;
`;

const BootText = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Avoider = styled(KeyboardAvoidingView)`
  flex: 1;
`;

const MsgWrap = styled.View<{ $me: boolean }>`
  align-items: ${({ $me }) => ($me ? 'flex-end' : 'flex-start')};
  margin-bottom: ${({ theme }) => theme.spacing.md}px;
`;

const Bubble = styled.Pressable<{ $me: boolean }>`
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

const SourceBox = styled.View`
  margin-top: -2px;
  margin-bottom: 2px;
`;

const SourceToggle = styled.Pressable`
  flex-direction: row;
  align-items: center;
  gap: 2px;
  align-self: flex-start;
  padding: 2px 4px;
`;

const SourceToggleText = styled.Text`
  font-size: ${({ theme }) => theme.font.xs}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.textSub};
`;

const Sources = styled.View`
  gap: 4px;
  margin-top: 4px;
`;

const SourceChip = styled.Pressable`
  flex-direction: row;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  max-width: 88%;
  padding: 6px ${({ theme }) => theme.spacing.sm}px;
  border-radius: ${({ theme }) => theme.radius.sm}px;
  background-color: ${({ theme }) => theme.colors.bgSoft};
`;

const SourceNum = styled.Text`
  width: 16px;
  height: 16px;
  border-radius: 8px;
  text-align: center;
  line-height: 16px;
  font-size: 10px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.white};
  background-color: ${({ theme }) => theme.colors.brand};
`;

const SourceText = styled.Text`
  flex-shrink: 1;
  font-size: ${({ theme }) => theme.font.xs}px;
  color: ${({ theme }) => theme.colors.textSub};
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
  max-width: 260px;
  padding: 0 ${({ theme }) => theme.spacing.md}px;
  border-radius: 17px;
  background-color: ${({ theme }) => theme.colors.brandBg};
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.brand};
`;

const FollowText = styled.Text`
  flex-shrink: 1;
  font-size: ${({ theme }) => theme.font.xs}px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: #16a34a;
`;

const ReplyBanner = styled.View`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
  margin: 0 ${({ theme }) => theme.spacing.lg}px ${({ theme }) => theme.spacing.sm}px;
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.md}px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  background-color: ${({ theme }) => theme.colors.bgSoft};
`;

const ReplyText = styled.Text`
  flex: 1;
  font-size: ${({ theme }) => theme.font.xs}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const ReplyClose = styled.Pressable``;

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

const MenuBackdrop = styled.Pressable`
  flex: 1;
`;

const Menu = styled.View`
  position: absolute;
  top: 52px;
  right: ${({ theme }) => theme.spacing.lg}px;
  min-width: 160px;
  padding: 6px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  background-color: ${({ theme }) => theme.colors.bg};
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  shadow-color: #000;
  shadow-opacity: 0.12;
  shadow-radius: 12px;
  shadow-offset: 0px 4px;
  elevation: 6;
`;

const MenuItem = styled.Pressable`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
  padding: ${({ theme }) => theme.spacing.md}px;
`;

const MenuText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: ${({ theme }) => theme.colors.up};
`;
