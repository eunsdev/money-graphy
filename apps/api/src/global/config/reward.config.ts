/** 학습 리워드(크레딧=즉시 현금 적립) 설정. */
export const rewardConfig = {
  /** 퀴즈 첫 풀이 — 정답 적립 (KRW) */
  quizCorrectKrw: 1_000,
  /** 퀴즈 첫 풀이 — 오답이어도 시도 보상 (KRW) */
  quizWrongKrw: 300,
  /** 기사 읽기 분당 적립 (KRW/분) */
  readingPerMinuteKrw: 100,
  /** 기사 읽기 1회 인정 최대 시간 (초) — 너무 길게 켜둔 것 방지 */
  readingMaxSecondsPerCall: 600,
  /** 기사 읽기 하루 적립 상한 (KRW) */
  readingDailyCapKrw: 3_000,
  /** 적립 인정 최소 체류 시간 (초) */
  readingMinSeconds: 10,
} as const;

/** OpenRouter(AI) 설정 — 챗/임베딩/퀴즈 생성 공용 키. */
export const aiConfig = {
  baseUrl: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY?.trim() || '',
  /** 퀴즈 생성 모델 */
  model: process.env.OPENROUTER_MODEL?.trim() || 'openai/gpt-4o-mini',
  /** 챗봇 답변 모델 */
  chatModel: process.env.OPENROUTER_CHAT_MODEL?.trim() || 'google/gemini-2.5-flash',
  /** 임베딩 모델 (차원: text-embedding-3-small=1536, bge-m3=1024) */
  embedModel: process.env.OPENROUTER_EMBED_MODEL?.trim() || 'openai/text-embedding-3-small',
  /** OpenRouter 권장 식별 헤더 */
  referer: 'https://money-graphy.app',
  title: 'Money Graphy',
} as const;

/** 챗봇(RAG) 설정. */
export const chatConfig = {
  qdrantUrl: process.env.QDRANT_URL?.trim() || 'http://localhost:6333',
  collection: 'news_chunks',
  /** 임베딩 차원 — embedModel 과 일치해야 함 */
  embedDim: Number(process.env.OPENROUTER_EMBED_DIM) || 1536,
  /** 인제스트 배치 주기 (ms) */
  ingestIntervalMs: 24 * 60 * 60 * 1000,
  /** 1회 인제스트 최대 기사 수 */
  maxArticlesPerRun: 40,
  /** 청크 길이(문자) / 겹침 */
  chunkChars: 900,
  chunkOverlap: 150,
  /** 검색 top-k */
  topK: 5,
  /** 웹 검색(OpenRouter web 플러그인) 결과 수 (밈/위키 필터 후를 고려해 넉넉히) */
  webMaxResults: 6,
  /** 웹 검색 결과를 모델에 건넬 때 붙는 안내 — 뉴스·공식 출처 위주로 유도 */
  webSearchPrompt:
    '아래는 웹 검색 결과야. 한국은행·통계청 같은 공식 기관 자료와 신뢰할 수 있는 경제·금융 언론사 뉴스를 우선 근거로 삼아라. ' +
    '커뮤니티·밈·위키·블로그·SNS 같은 비공식 출처는 근거로 쓰거나 인용하지 마. 출처는 markdown 링크로 표기해.',
  /** 출처에서 제외할 비뉴스(밈/커뮤니티/위키/SNS) 도메인 */
  webDenyDomains: [
    'namu.wiki',
    'wikipedia.org',
    'dcinside.com',
    'fmkorea.com',
    'theqoo.net',
    'ruliweb.com',
    'instiz.net',
    'ppomppu.co.kr',
    'clien.net',
    'gall.dcinside.com',
    'reddit.com',
    'youtube.com',
    'youtu.be',
    'tiktok.com',
    'twitter.com',
    'x.com',
    'facebook.com',
    'instagram.com',
    'blog.naver.com',
    'tistory.com',
    'velog.io',
    'quora.com',
  ],
  /** compaction: 활성 메시지 이 개수 넘으면 오래된 절반 요약 */
  compactThreshold: 12,
  /** 답변 시 컨텍스트로 유지할 최근 메시지 수 */
  recentWindow: 8,
} as const;
