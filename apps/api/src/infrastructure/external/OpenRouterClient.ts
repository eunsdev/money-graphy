import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { externalHttp } from './httpClient';
import { aiConfig, chatConfig } from '../../global/config/reward.config';
import { BusinessException } from '../../global/exception/BusinessException';

export interface Citation {
  title: string;
  url: string;
}

export interface GeneratedQuiz {
  category: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

interface GenerateParams {
  topic: string;
  difficulty: 'EASY' | 'NORMAL' | 'HARD';
  count: number;
}

const DIFFICULTY_KO: Record<GenerateParams['difficulty'], string> = {
  EASY: '쉬움(중학생 수준)',
  NORMAL: '보통(고등학생 수준)',
  HARD: '어려움(대학 입문/실전 수준)',
};

/** OpenRouter(LLM)로 청소년 경제 교육 퀴즈를 생성한다. */
@Injectable()
export class OpenRouterClient {
  private readonly logger = new Logger(OpenRouterClient.name);

  get enabled(): boolean {
    return !!aiConfig.apiKey;
  }

  private headers() {
    return {
      Authorization: `Bearer ${aiConfig.apiKey}`,
      'HTTP-Referer': aiConfig.referer,
      'X-Title': aiConfig.title,
      'Content-Type': 'application/json',
    };
  }

  /** 텍스트 임베딩 (배치). OpenRouter /embeddings. */
  async embed(texts: string[]): Promise<number[][]> {
    if (!this.enabled) throw new BusinessException(HttpStatus.SERVICE_UNAVAILABLE, 'AI 키가 없습니다.');
    if (texts.length === 0) return [];
    const res = await externalHttp.post(
      `${aiConfig.baseUrl}/embeddings`,
      { model: aiConfig.embedModel, input: texts },
      { headers: this.headers(), timeout: 60_000 },
    );
    const data = (res.data?.data ?? []) as { embedding: number[]; index: number }[];
    // index 순서 보장
    return data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
  }

  async embedOne(text: string): Promise<number[]> {
    const [v] = await this.embed([text]);
    return v ?? [];
  }

  /** 뉴스·공식 출처 위주: 밈/커뮤니티/위키/SNS 도메인 제외. */
  private isDenied(url: string): boolean {
    const lower = url.toLowerCase();
    return chatConfig.webDenyDomains.some((d) => lower.includes(d));
  }

  /** OpenRouter 웹 검색 플러그인 설정 (뉴스 위주). */
  private webPlugin() {
    return [
      {
        id: 'web',
        max_results: chatConfig.webMaxResults,
        search_prompt: chatConfig.webSearchPrompt,
      },
    ];
  }

  /** 웹 검색(Exa) 결과 + 본문에 인용된 출처. 비뉴스 도메인은 제외. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private extractCitations(annotations: any): Citation[] {
    if (!Array.isArray(annotations)) return [];
    const out: Citation[] = [];
    const seen = new Set<string>();
    for (const a of annotations) {
      const u = a?.url_citation;
      if (!u?.url || seen.has(u.url) || this.isDenied(u.url)) continue;
      seen.add(u.url);
      out.push({ title: u.title || u.url, url: u.url });
    }
    return out;
  }

  /** RAG 답변(논스트림) + 웹 검색 + 인용 출처. */
  async answer(
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  ): Promise<{ content: string; citations: Citation[] }> {
    if (!this.enabled) throw new BusinessException(HttpStatus.SERVICE_UNAVAILABLE, 'AI 키가 없습니다.');
    try {
      const res = await externalHttp.post(
        `${aiConfig.baseUrl}/chat/completions`,
        {
          model: aiConfig.chatModel,
          messages,
          temperature: 0.4,
          max_tokens: 800,
          plugins: this.webPlugin(),
        },
        { headers: this.headers(), timeout: 90_000 },
      );
      const msg = res.data?.choices?.[0]?.message ?? {};
      return { content: (msg.content ?? '').trim(), citations: this.extractCitations(msg.annotations) };
    } catch (e) {
      this.logger.error(`answer 실패: ${e}`);
      throw new BusinessException(HttpStatus.BAD_GATEWAY, '답변 생성에 실패했어요. 잠시 후 다시 시도해 주세요.');
    }
  }

  /** RAG 답변(스트리밍) + 웹 검색. 토큰마다 onToken, 전체 텍스트 + 인용 반환. */
  async streamChat(
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
    onToken: (delta: string) => void,
    opts?: { temperature?: number; maxTokens?: number; model?: string },
  ): Promise<{ content: string; citations: Citation[] }> {
    if (!this.enabled) throw new BusinessException(HttpStatus.SERVICE_UNAVAILABLE, 'AI 키가 없습니다.');
    const res = await externalHttp.post(
      `${aiConfig.baseUrl}/chat/completions`,
      {
        model: opts?.model ?? aiConfig.chatModel,
        messages,
        temperature: opts?.temperature ?? 0.4,
        max_tokens: opts?.maxTokens ?? 800,
        stream: true,
        plugins: this.webPlugin(),
      },
      { headers: this.headers(), responseType: 'stream', timeout: 0 },
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stream = res.data as any; // Node Readable
    let full = '';
    let buffer = '';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const annotations: any[] = [];
    await new Promise<void>((resolve, reject) => {
      stream.on('data', (chunk: Buffer) => {
        buffer += chunk.toString('utf8');
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith('data:')) continue; // SSE 주석(: ...) 등 skip
          const payload = t.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const json = JSON.parse(payload);
            const choice = json?.choices?.[0];
            const delta = choice?.delta?.content;
            if (delta) {
              full += delta;
              onToken(delta);
            }
            const ann = choice?.delta?.annotations ?? choice?.message?.annotations;
            if (Array.isArray(ann)) annotations.push(...ann);
          } catch {
            /* 부분 JSON 무시 */
          }
        }
      });
      stream.on('end', () => resolve());
      stream.on('error', (e: unknown) => reject(e));
    });
    return { content: full, citations: this.extractCitations(annotations) };
  }

  /** 채팅 답변. messages = [{role, content}]. */
  async chat(
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
    opts?: { temperature?: number; maxTokens?: number; model?: string },
  ): Promise<string> {
    if (!this.enabled) throw new BusinessException(HttpStatus.SERVICE_UNAVAILABLE, 'AI 키가 없습니다.');
    try {
      const res = await externalHttp.post(
        `${aiConfig.baseUrl}/chat/completions`,
        {
          model: opts?.model ?? aiConfig.chatModel,
          messages,
          temperature: opts?.temperature ?? 0.4,
          max_tokens: opts?.maxTokens ?? 800,
        },
        { headers: this.headers(), timeout: 60_000 },
      );
      return (res.data?.choices?.[0]?.message?.content ?? '').trim();
    } catch (e) {
      this.logger.error(`chat 실패: ${e}`);
      throw new BusinessException(HttpStatus.BAD_GATEWAY, '답변 생성에 실패했어요. 잠시 후 다시 시도해 주세요.');
    }
  }

  async generateQuizzes({ topic, difficulty, count }: GenerateParams): Promise<GeneratedQuiz[]> {
    if (!this.enabled) {
      throw new BusinessException(
        HttpStatus.SERVICE_UNAVAILABLE,
        'AI 문제 생성이 설정되지 않았어요. (OPENROUTER_API_KEY 필요)',
      );
    }

    const n = Math.min(Math.max(count, 1), 10);
    const system =
      '너는 한국 청소년을 위한 경제 교육 퀴즈 출제자야. ' +
      '실제로 정답이 명확하고 교육적인 4지선다 객관식 문제를 만들어. ' +
      '반드시 한국어로 작성하고, 해설은 청소년 눈높이로 쉽게 풀어 써. ' +
      '오직 JSON 만 출력해(설명·코드블록 금지).';
    const user =
      `주제: ${topic}\n` +
      `난이도: ${DIFFICULTY_KO[difficulty]}\n` +
      `문항 수: ${n}\n\n` +
      '아래 형식의 JSON 객체로만 응답해:\n' +
      '{"quizzes":[{"category":"분류(예: 투자기초)","question":"문제","options":["보기1","보기2","보기3","보기4"],"answerIndex":0,"explanation":"해설"}]}\n' +
      'options 는 정확히 4개, answerIndex 는 0~3 정수.';

    let content: string;
    try {
      const res = await externalHttp.post(
        `${aiConfig.baseUrl}/chat/completions`,
        {
          model: aiConfig.model,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          temperature: 0.7,
          response_format: { type: 'json_object' },
        },
        {
          headers: {
            Authorization: `Bearer ${aiConfig.apiKey}`,
            'HTTP-Referer': aiConfig.referer,
            'X-Title': aiConfig.title,
            'Content-Type': 'application/json',
          },
          timeout: 60_000,
        },
      );
      content = res.data?.choices?.[0]?.message?.content ?? '';
    } catch (e) {
      this.logger.error(`OpenRouter 요청 실패: ${e}`);
      throw new BusinessException(HttpStatus.BAD_GATEWAY, 'AI 문제 생성에 실패했어요. 잠시 후 다시 시도해 주세요.');
    }

    const parsed = this.parse(content);
    if (parsed.length === 0) {
      throw new BusinessException(HttpStatus.BAD_GATEWAY, 'AI 응답을 해석하지 못했어요. 다시 시도해 주세요.');
    }
    return parsed.slice(0, n);
  }

  /** LLM 응답(JSON 문자열)에서 퀴즈 배열 추출 + 검증. */
  private parse(content: string): GeneratedQuiz[] {
    let json = content.trim();
    // 혹시 코드블록/잡텍스트가 섞이면 JSON 부분만 추출.
    const start = json.indexOf('{');
    const end = json.lastIndexOf('}');
    if (start > 0 || end < json.length - 1) json = json.slice(start, end + 1);

    let obj: unknown;
    try {
      obj = JSON.parse(json);
    } catch {
      return [];
    }
    const arr = Array.isArray(obj)
      ? obj
      : (obj as { quizzes?: unknown[] })?.quizzes;
    if (!Array.isArray(arr)) return [];

    const out: GeneratedQuiz[] = [];
    for (const raw of arr) {
      const q = raw as Partial<GeneratedQuiz>;
      if (
        typeof q.question === 'string' &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        q.options.every((o) => typeof o === 'string') &&
        Number.isInteger(q.answerIndex) &&
        (q.answerIndex as number) >= 0 &&
        (q.answerIndex as number) < 4 &&
        typeof q.explanation === 'string'
      ) {
        out.push({
          category: typeof q.category === 'string' && q.category ? q.category : '경제상식',
          question: q.question,
          options: q.options as string[],
          answerIndex: q.answerIndex as number,
          explanation: q.explanation,
        });
      }
    }
    return out;
  }
}
