# 경제 챗봇 (RAG) — 구현 플랜

> 뉴스 기사를 24시간마다 수집·임베딩해 벡터 저장 → 챗봇이 최신·근거 기반으로
> 청소년 경제 질문에 답한다. 우측 하단 플로팅 버튼 → 온보딩(환영 + 추천 질문 3개) → Q&A.
> 대화 세션은 DB 저장 + 요약 compaction 으로 맥락 유지.

## 1. 아키텍처 한눈에

```
[RSS/뉴스] --(24h 배치)--> 본문 크롤링 → 청크 분할 → 임베딩 → [Vector DB]
                                                              │
[사용자 질문] → 임베딩 → 유사 청크 top-k 검색 ────────────────┘
        │
        └→ 프롬프트(시스템 + 검색컨텍스트 + 세션요약 + 최근메시지) → LLM(OpenRouter) → 답변
                                                                          │
                                          [ChatSession/ChatMessage(MySQL)] ← 저장 + compaction
```

## 2. 기술 선택 (✅ 확정)

| 항목 | 확정 | 비고 |
|---|---|---|
| **Vector DB** | ✅ **Qdrant** (docker-compose 컨테이너 1개, `@qdrant/js-client-rest`) | 컬렉션 1개 `news_chunks`, 코사인 거리 |
| **임베딩** | ✅ **OpenRouter 임베딩** (동일 `OPENROUTER_API_KEY`!) `openai/text-embedding-3-small`(1536d) | `OPENROUTER_EMBED_MODEL` 로 변경. 한국어 강화 원하면 `baai/bge-m3`(1024d·$0.01/M) |
| **챗 LLM** | ✅ **`google/gemini-2.5-flash`** (`OPENROUTER_CHAT_MODEL`) | 빠르고 컨텍스트 큼·저렴 |
| **본문 추출** | `cheerio` 휴리스틱(가벼움) | 고품질 필요 시 readability+jsdom (번들 externals 필요) |
| **배치 스케줄** | `setInterval(24h)` + 부팅 시 stale 체크(기존 주문 워커 패턴과 동일) | 추후 `@nestjs/schedule` 전환 가능 |

> ✅ **핵심 단순화**: OpenRouter 가 임베딩도 제공 → 챗·임베딩 **키 1개**(`OPENROUTER_API_KEY`)로 끝. 별도 OpenAI/Jina 키 불필요.
> ⚠️ 임베딩 모델 차원(1536/1024)에 맞춰 Qdrant 컬렉션 vector size 를 설정해야 함(모델 바꾸면 재인덱싱).

## 3. 데이터 모델 (Prisma 추가)

```prisma
model Article {           // 크롤링된 기사 본문
  id          String   @id @default(uuid())
  url         String   @unique
  title       String
  press       String?
  publishedAt DateTime? @map("published_at")
  content     String   @db.Text     // 추출 본문
  ingestedAt  DateTime @default(now()) @map("ingested_at")
}
// (MySQL 벡터 옵션일 때만) 청크 + 임베딩
model ArticleChunk {
  id        String @id @default(uuid())
  articleId String @map("article_id")
  idx       Int
  text      String @db.Text
  embedding Json                      // number[] (Qdrant 쓰면 불필요)
}
model ChatSession {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  summary   String   @db.Text @default("")   // compaction 누적 요약
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
model ChatMessage {
  id        String   @id @default(uuid())
  sessionId String   @map("session_id")
  role      String   // USER | ASSISTANT
  content   String   @db.Text
  compacted Boolean  @default(false)         // 요약에 흡수되어 활성창에서 제외
  createdAt DateTime @default(now())
  @@index([sessionId, createdAt])
}
// 마지막 배치 시각 — Redis 키 `rag:lastIngestAt` 로 대체 가능
```

## 4. 인제스트 파이프라인 (24h 배치)

`RagIngestService` (infrastructure/external 의 `OpenRouterClient` 패턴):
1. 뉴스 소스(기존 `NewsRssClient`)에서 최근 기사 URL 목록(상한 예: 40개) 수집.
2. 이미 `Article.url` 존재하면 skip(중복 방지).
3. `externalHttp`(UA/IPv4 우회 적용됨)로 HTML fetch → 본문 추출(cheerio) → `Article` 저장.
4. 본문을 청크 분할(≈500토큰, overlap 50) → 임베딩 → **Vector DB upsert**(메타: title/url/press/publishedAt/articleId).
5. `lastIngestAt` 갱신.
- **트리거**: `OnModuleInit`(부팅 시 stale면 1회) + `setInterval(24h)` + `POST /chat/ingest`(개발/관리용 즉시 실행).
- **가드**: 동시 실행 방지 플래그, 기사당 본문 길이/개수 상한, 실패는 건별 skip + 로깅.

## 5. 검색 + 답변 (RAG)

질문 1건 처리:
1. 질문 임베딩 → Vector DB top-k(예: 5) 청크.
2. 프롬프트 구성:
   - **system**: "청소년 경제 교육 어시스턴트. 제공된 기사 근거로만 답하고, 모르면 모른다고 한다. 쉽고 정확하게."
   - **context**: 검색된 청크 + 출처(제목/언론사).
   - **history**: 세션 `summary` + 최근 메시지 N개.
   - **user**: 질문.
3. OpenRouter 챗 호출 → 답변(+ 출처 표기 옵션).
4. `ChatMessage`(USER, ASSISTANT) 저장 → 필요 시 compaction.

## 6. Compaction (맥락 유지)

- 활성(미요약) 메시지가 임계치 초과 시(예: 12개 또는 ~3k토큰):
  - 가장 오래된 메시지 묶음을 LLM 으로 요약 → `session.summary` = "기존 요약 + 신규 요약" 갱신.
  - 해당 메시지 `compacted=true` 표시(활성창에서 제외, DB 에는 보존).
  - 최근 N개만 활성창 유지.
- 매 답변 호출은 `summary + 최근 N개`만 컨텍스트로 사용 → 토큰 일정 유지.

## 7. 온보딩 (버튼 첫 진입)

1. FAB → `/chat`. 세션이 비어있으면:
   - "챗봇을 준비 중이에요" 로딩 표시.
   - Vector DB 비어있으면 인제스트 보장(또는 대기).
   - 최근 기사 N개 제목/요약으로 LLM 이 **추천 질문 3개** + 환영 메시지 생성.
2. 추천 질문 칩 탭 → 그 질문으로 Q&A 시작. 자유 입력도 가능.

## 8. API (신규 `chat` 도메인, 인증 필요)

| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/chat/session` | 활성 세션 조회/생성. 신규면 온보딩(환영+추천3) 반환 |
| GET | `/chat/session/:id/messages` | 대화 내역 |
| POST | `/chat/session/:id/message` | 질문 → RAG 답변(메시지 저장 + compaction) |
| POST | `/chat/ingest` | (개발/관리) 배치 즉시 실행 |

## 9. 클라이언트

- **`ChatLauncher`**(루트 `_layout` 전역 오버레이, ToastProvider 처럼): 탭 라우트에서만(`useSegments` 게이트) **우측 하단·탭바 위**(`useTabBarInset`+여백)에 FAB. 탭 → `router.push('/chat')`.
- **`/chat` 화면**: 메시지 리스트(말풍선), 입력창, 추천 질문 칩, 타이핑 인디케이터, "준비 중" 로딩.
- 훅: `useChatSession`, `useSendMessage`(mutation), `useChatMessages`.

## 10. 환경변수 / 인프라

```
OPENROUTER_API_KEY=...                          # (기존) 챗 + 임베딩 공용
OPENROUTER_CHAT_MODEL=google/gemini-2.5-flash
OPENROUTER_EMBED_MODEL=openai/text-embedding-3-small
QDRANT_URL=http://localhost:6333
```
- `docker-compose.yml` 에 qdrant 서비스(6333) + 볼륨 추가 (MySQL/Redis 옆에).

## 11. 단계별 진행

1. **인프라+인제스트**: 모델/마이그레이션 + 크롤링→청크→임베딩→벡터저장 + 수동 트리거. 검색 동작 확인.
2. **챗 도메인**: 세션/메시지/RAG 답변/compaction + 엔드포인트. Q&A 라이브 검증.
3. **온보딩**: 환영 + 추천 질문 3개.
4. **클라이언트**: FAB 런처 + 채팅 화면 + 추천칩 + 로딩.
5. **스케줄러**: 24h 배치 + 부팅 stale + 중복 방지.

## 12. 안전장치 / 한계

- 기사 수/청크 크기/ top-k 상한으로 비용·지연 관리.
- 키 없으면 기능 비활성(친절 안내).
- 근거 없으면 "모름" 응답 가드(환각 감소), 경제 주제로 범위 한정.
- 사용자별 챗 rate-limit.
