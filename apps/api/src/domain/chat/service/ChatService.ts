import { ForbiddenException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ChatSession } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/PrismaService';
import { OpenRouterClient, type Citation } from '../../../infrastructure/external/OpenRouterClient';
import { QdrantStore, type SearchHit } from '../../../infrastructure/external/QdrantStore';
import { BusinessException } from '../../../global/exception/BusinessException';
import { chatConfig } from '../../../global/config/reward.config';

const SYSTEM_PROMPT =
  '너는 "머니 그라피"의 청소년 경제 교육 챗봇이야. ' +
  '아래 [참고 기사]와 웹 검색 결과를 근거로, 청소년 눈높이에 맞춰 쉽고 정확하게 한국어로 답해. ' +
  '최신 수치·날짜는 웹 검색 결과를 우선하고, 근거가 없으면 솔직히 모른다고 해. ' +
  '경제·금융·투자와 무관한 질문은 정중히 경제 학습 주제로 유도해. 답변은 너무 길지 않게. ' +
  '출처는 문장 안 인라인 각주로만 표기하고, 답변 끝에 출처/참고 목록을 따로 나열하지 마.';

export interface ChatAnswer {
  message: { id: string; role: 'ASSISTANT'; content: string; createdAt: string };
  sources: { title: string; url: string; press: string | null }[];
  followups: string[]; // 이어서 물어볼 만한 관련 질문 3개
}

export interface Onboarding {
  welcome: string;
  suggestions: string[];
}

const FALLBACK_SUGGESTIONS = [
  '요즘 금리가 오르면 내 투자에 어떤 영향이 있나요?',
  '주식이랑 ETF는 뭐가 다른가요?',
  '인플레이션이 뭐고 왜 중요한가요?',
];

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: OpenRouterClient,
    private readonly qdrant: QdrantStore,
  ) {}

  /** 활성 세션 조회/생성. */
  async getOrCreateSession(userId: string): Promise<{ session: ChatSession; isNew: boolean }> {
    const existing = await this.prisma.chatSession.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    if (existing) return { session: existing, isNew: false };
    const session = await this.prisma.chatSession.create({ data: { userId, summary: '' } });
    return { session, isNew: true };
  }

  async listMessages(userId: string, sessionId: string) {
    await this.assertOwner(userId, sessionId);
    const msgs = await this.prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });
    return msgs.map((m) => ({
      id: m.id,
      role: m.role as 'USER' | 'ASSISTANT',
      content: m.content,
      createdAt: m.createdAt.toISOString(),
    }));
  }

  /** 온보딩 — 환영 + 최근 기사 기반 추천 질문 3개. */
  async onboarding(): Promise<Onboarding> {
    const welcome =
      '안녕하세요! 최근 경제 뉴스를 학습한 머니그라피 경제 도우미예요. 🪙\n궁금한 걸 물어보거나 아래 질문을 눌러보세요.';
    if (!this.ai.enabled) return { welcome, suggestions: FALLBACK_SUGGESTIONS };
    try {
      const recent = await this.prisma.article.findMany({
        orderBy: { ingestedAt: 'desc' },
        take: 8,
        select: { title: true },
      });
      if (recent.length === 0) return { welcome, suggestions: FALLBACK_SUGGESTIONS };
      const titles = recent.map((r, i) => `${i + 1}. ${r.title}`).join('\n');
      const raw = await this.ai.chat(
        [
          {
            role: 'system',
            content:
              '너는 청소년 경제 교육 챗봇이야. 아래 최근 기사 제목을 보고, 청소년이 흥미로워할 경제 질문 3개를 만들어. ' +
              'JSON 객체만 출력: {"questions":["...","...","..."]} (각 질문은 한 문장, 한국어).',
          },
          { role: 'user', content: `최근 기사:\n${titles}` },
        ],
        { temperature: 0.8, maxTokens: 300 },
      );
      const parsed = this.parseQuestions(raw);
      return { welcome, suggestions: parsed.length >= 3 ? parsed.slice(0, 3) : FALLBACK_SUGGESTIONS };
    } catch (e) {
      this.logger.warn(`온보딩 추천 생성 실패: ${e}`);
      return { welcome, suggestions: FALLBACK_SUGGESTIONS };
    }
  }

  /** 질문 → RAG + 웹검색 답변 (논스트리밍). */
  async sendMessage(userId: string, sessionId: string, content: string): Promise<ChatAnswer> {
    const { llmMessages, sources, userText } = await this.prepare(userId, sessionId, content);
    const { content: answer, citations } = await this.ai.answer(llmMessages);
    return this.finalize(sessionId, userText, answer, this.mergeSources(sources, citations));
  }

  /** 질문 → RAG + 웹검색 답변 (스트리밍). onToken 으로 토큰 전달. */
  async streamAnswer(
    userId: string,
    sessionId: string,
    content: string,
    onToken: (t: string) => void,
  ): Promise<ChatAnswer> {
    const { llmMessages, sources, userText } = await this.prepare(userId, sessionId, content);
    const { content: answer, citations } = await this.ai.streamChat(llmMessages, onToken);
    return this.finalize(sessionId, userText, answer, this.mergeSources(sources, citations));
  }

  /** 마지막 답변 재생성 (스트리밍). 직전 사용자 질문으로 다시 답한다. */
  async regenerateStream(
    userId: string,
    sessionId: string,
    onToken: (t: string) => void,
  ): Promise<ChatAnswer> {
    await this.assertOwner(userId, sessionId);
    const active = await this.prisma.chatMessage.findMany({
      where: { sessionId, compacted: false },
      orderBy: { createdAt: 'asc' },
    });
    const last = active[active.length - 1];
    if (!last || last.role !== 'ASSISTANT') {
      throw new BusinessException(HttpStatus.BAD_REQUEST, '재생성할 답변이 없어요.');
    }
    const userMsg = [...active].reverse().find((m) => m.role === 'USER');
    if (!userMsg) throw new BusinessException(HttpStatus.BAD_REQUEST, '질문을 찾을 수 없어요.');

    await this.prisma.chatMessage.delete({ where: { id: last.id } });

    const question = userMsg.content;
    let hits: SearchHit[] = [];
    if (this.ai.enabled) {
      try {
        hits = await this.qdrant.search(await this.ai.embedOne(question));
      } catch (e) {
        this.logger.warn(`재생성 검색 실패: ${e}`);
      }
    }
    const session = await this.prisma.chatSession.findUniqueOrThrow({ where: { id: sessionId } });
    const remaining = active.filter((m) => m.id !== last.id);
    const recent = remaining.slice(-chatConfig.recentWindow);
    const system = this.systemFor(this.buildContext(hits), session.summary);
    const { content: answer, citations } = await this.ai.streamChat(
      [
        { role: 'system', content: system },
        ...recent.map((m) => ({
          role: (m.role === 'USER' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.content,
        })),
      ],
      onToken,
    );
    return this.finalize(
      sessionId,
      question,
      answer,
      this.mergeSources(this.dedupeSources(hits), citations),
    );
  }

  /** 활성 세션 삭제(채팅 초기화). 다음 진입 시 새 세션+온보딩. */
  async deleteSession(userId: string, sessionId: string): Promise<void> {
    await this.assertOwner(userId, sessionId);
    await this.prisma.chatSession.delete({ where: { id: sessionId } }); // 메시지 cascade
  }

  /** 사용자 메시지 저장 + 검색 + LLM 메시지 구성. */
  private async prepare(
    userId: string,
    sessionId: string,
    content: string,
  ): Promise<{
    llmMessages: { role: 'system' | 'user' | 'assistant'; content: string }[];
    sources: ChatAnswer['sources'];
    userText: string;
  }> {
    const text = content.trim();
    if (!text) throw new BusinessException(HttpStatus.BAD_REQUEST, '질문을 입력해 주세요.');
    await this.assertOwner(userId, sessionId);
    await this.prisma.chatMessage.create({ data: { sessionId, role: 'USER', content: text } });

    let hits: SearchHit[] = [];
    if (this.ai.enabled) {
      try {
        const qvec = await this.ai.embedOne(text);
        hits = await this.qdrant.search(qvec);
      } catch (e) {
        this.logger.warn(`검색 실패(키/qdrant): ${e}`);
      }
    }
    const contextBlock = this.buildContext(hits);
    const session = await this.prisma.chatSession.findUniqueOrThrow({ where: { id: sessionId } });
    const active = await this.prisma.chatMessage.findMany({
      where: { sessionId, compacted: false },
      orderBy: { createdAt: 'asc' },
    });
    const recent = active.slice(-chatConfig.recentWindow);
    const system = this.systemFor(contextBlock, session.summary);

    const sources = this.dedupeSources(hits);

    return {
      llmMessages: [
        { role: 'system', content: system },
        ...recent.map((m) => ({
          role: (m.role === 'USER' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.content,
        })),
      ],
      sources,
      userText: text,
    };
  }

  /** 답변 저장 + compaction + 후속 질문 생성 + 응답 구성. */
  private async finalize(
    sessionId: string,
    userText: string,
    answer: string,
    sources: ChatAnswer['sources'],
  ): Promise<ChatAnswer> {
    const saved = await this.prisma.chatMessage.create({
      data: { sessionId, role: 'ASSISTANT', content: answer },
    });
    await this.prisma.chatSession.update({ where: { id: sessionId }, data: { updatedAt: new Date() } });
    await this.maybeCompact(sessionId).catch((e) => this.logger.warn(`compaction: ${e}`));
    const followups = await this.generateFollowups(userText, answer);
    return {
      message: {
        id: saved.id,
        role: 'ASSISTANT',
        content: answer,
        createdAt: saved.createdAt.toISOString(),
      },
      sources,
      followups,
    };
  }

  /** 방금 Q&A 에 이어 물어볼 만한 관련 질문 3개. */
  private async generateFollowups(userText: string, answer: string): Promise<string[]> {
    if (!this.ai.enabled) return [];
    try {
      const raw = await this.ai.chat(
        [
          {
            role: 'system',
            content:
              '방금 대화에 이어 사용자가 더 궁금해할 만한 짧은 후속 질문 3개를 만들어. ' +
              'JSON 객체만 출력: {"questions":["...","...","..."]} (각 한 문장, 한국어).',
          },
          { role: 'user', content: `[질문]\n${userText}\n\n[답변]\n${answer.slice(0, 1200)}` },
        ],
        { temperature: 0.8, maxTokens: 200 },
      );
      return this.parseQuestions(raw).slice(0, 3);
    } catch {
      return [];
    }
  }

  // --- helpers ---

  private async assertOwner(userId: string, sessionId: string): Promise<void> {
    const s = await this.prisma.chatSession.findUnique({ where: { id: sessionId } });
    if (!s) throw new BusinessException(HttpStatus.NOT_FOUND, '세션을 찾을 수 없습니다.');
    if (s.userId !== userId) throw new ForbiddenException();
  }

  private dedupeSources(hits: SearchHit[]): ChatAnswer['sources'] {
    const seen = new Set<string>();
    return hits
      .filter((h) => h.payload && !seen.has(h.payload.url) && seen.add(h.payload.url))
      .map((h) => ({ title: h.payload.title, url: h.payload.url, press: h.payload.press }));
  }

  /** 뉴스 RAG 출처 + 웹 검색 인용을 합쳐 url 중복 제거. */
  private mergeSources(
    newsSources: ChatAnswer['sources'],
    citations: Citation[],
  ): ChatAnswer['sources'] {
    const seen = new Set(newsSources.map((s) => s.url));
    const web = citations
      .filter((c) => c.url && !seen.has(c.url) && seen.add(c.url))
      .map((c) => ({ title: c.title, url: c.url, press: '웹' }));
    return [...newsSources, ...web];
  }

  /** 시스템 프롬프트 (오늘 날짜 + 참고 기사 + 이전 요약). */
  private systemFor(contextBlock: string, summary: string): string {
    const today = new Date().toISOString().slice(0, 10);
    return (
      SYSTEM_PROMPT +
      `\n오늘 날짜는 ${today} 이야. 이 날짜 기준의 과거·현재 정보로 답하고, 이 시점의 기사를 미래로 착각하지 마.` +
      (contextBlock ? `\n\n[참고 기사]\n${contextBlock}` : '') +
      (summary ? `\n\n[이전 대화 요약]\n${summary}` : '')
    );
  }

  private buildContext(hits: SearchHit[]): string {
    return hits
      .map((h, i) => {
        const p = h.payload;
        return `${i + 1}. (${p.title}${p.press ? ` · ${p.press}` : ''})\n${p.text}`;
      })
      .join('\n\n')
      .slice(0, 6000);
  }

  /** 활성 메시지가 임계치 초과면 오래된 절반을 요약에 흡수. */
  private async maybeCompact(sessionId: string): Promise<void> {
    const active = await this.prisma.chatMessage.findMany({
      where: { sessionId, compacted: false },
      orderBy: { createdAt: 'asc' },
    });
    if (active.length <= chatConfig.compactThreshold) return;
    if (!this.ai.enabled) return;

    const keep = chatConfig.recentWindow;
    const toCompact = active.slice(0, active.length - keep);
    if (toCompact.length === 0) return;

    const session = await this.prisma.chatSession.findUniqueOrThrow({ where: { id: sessionId } });
    const transcript = toCompact
      .map((m) => `${m.role === 'USER' ? '사용자' : '챗봇'}: ${m.content}`)
      .join('\n');
    const newSummary = await this.ai.chat(
      [
        {
          role: 'system',
          content:
            '대화를 한국어로 간결히 요약해. 사용자의 관심사·핵심 질문·이미 설명한 개념을 기록해 이후 답변이 맥락을 잇게 해. 요약문만 출력.',
        },
        {
          role: 'user',
          content: `${session.summary ? `[기존 요약]\n${session.summary}\n\n` : ''}[추가 대화]\n${transcript}`,
        },
      ],
      { temperature: 0.3, maxTokens: 400 },
    );

    await this.prisma.$transaction([
      this.prisma.chatSession.update({ where: { id: sessionId }, data: { summary: newSummary } }),
      this.prisma.chatMessage.updateMany({
        where: { id: { in: toCompact.map((m) => m.id) } },
        data: { compacted: true },
      }),
    ]);
    this.logger.log(`compaction: ${toCompact.length}개 메시지 요약 흡수`);
  }

  private parseQuestions(raw: string): string[] {
    try {
      const s = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
      const obj = JSON.parse(s) as { questions?: unknown };
      if (Array.isArray(obj.questions)) {
        return obj.questions.filter((q): q is string => typeof q === 'string' && q.length > 0);
      }
    } catch {
      /* ignore */
    }
    return [];
  }
}
