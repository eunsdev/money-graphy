# 머니 그라피 (Money Graphy)

> **청소년을 위한 경제 교육 앱.** 슬로건: _"쉽게 배우는 경제 상식"_

머니 그라피는 **청소년이 실제 돈을 잃지 않고 경제·투자를 학습**하도록 돕는 모바일
서비스다. 경제 상식 **퀴즈**, 눈높이 **경제 뉴스**, 그리고 **모의 투자(주식·가상화폐·ETF)**
를 통해 청소년이 안전한 환경에서 자산 운용과 시장 원리를 체험한다.

이 프로젝트의 모든 기능 결정은 **"청소년 경제 교육"** 이라는 목적에 부합해야 한다.
- 금융 용어는 **청소년 눈높이로 쉽게** 풀어 쓴다.
- 거래/자산은 **교육용 모의 데이터** 기준이며 실거래가 아니다.
- 콘텐츠·문구·UX는 **학습 동기 부여**와 **안전성**을 우선한다.

## 모노레포 구성

| 프로젝트 | 경로 | 역할 | 세부 규칙 |
|---|---|---|---|
| `@money-graphy/mobile` | `apps/mobile` | Expo(React Native) 앱 — 사용자 화면 | `apps/mobile/CLAUDE.md` |
| `api` | `apps/api` | NestJS 백엔드 API | `apps/api/CLAUDE.md` |
| `@money-graphy/shared-types` | `libs/shared-types` | mobile ↔ api 공유 타입(DTO/모델) | 아래 참고 |

> 새 작업 전 **반드시 해당 앱의 `CLAUDE.md`** 를 함께 읽는다.

## 기술 스택

### 공통 / 모노레포
- **Nx 22** (모노레포 빌드 오케스트레이션), **pnpm 11** (`nodeLinker: hoisted`)
- **TypeScript 5.9** (strict), **Node 20+**
- 작업 실행은 항상 `pnpm exec nx <target> <project>` 사용

### Mobile (`apps/mobile`)
- **Expo SDK 54** + **React Native 0.81** + **React 19**
- **Expo Router** (파일 기반 라우팅) — `src/app/`
- **styled-components/native** (스타일링, 테마 토큰)
- **TanStack Query** (서버 상태) + **Zustand** (클라이언트 전역 상태)
- **react-native-svg** (차트/아이콘)
- 인증: **네이버 OAuth**

### API (`apps/api`)
- **NestJS 11** + **Express** + **webpack** 번들
- **Prisma 6** ORM + **MySQL 8.4**, **Redis**(ioredis, refresh 토큰 저장), **JWT**(`@nestjs/jwt`)
- 엔드포인트 규칙: `/api/v{N}/{domain}` (모든 신규 도메인은 v1 시작, 도메인별 breaking change 시에만 bump — `apps/api/CLAUDE.md` 참고)
- 구조: `src/domain/*`, `src/global/*`, `src/infrastructure/*`
- 공통 응답: `BaseResponse { success, code, message, data, timestamp }`

### 로컬 개발 인프라 (Docker)
- `docker-compose.yml`(루트) — **MySQL + Redis 컨테이너만**. ⚠️ API 서버는 도커에 넣지 않는다(호스트에서 `nx serve api` 로 실행).
- `docker compose up -d` 로 의존성 기동 → `.env`(루트, `.env.example` 복사) 설정 → `prisma migrate dev` → `nx serve api`.

### 공유 타입 (`libs/shared-types`)
- import 경로: **`@money-graphy/shared-types`**
- mobile 과 api 가 **동일한 도메인 타입**(`Asset`, `MarketItem`, `User`, `AuthTokenResponse` 등)을
  공유한다. API 응답/요청 형태가 바뀌면 **여기서 단일 출처로 관리**한다.
- 새 공유 타입은 도메인별 파일(`src/lib/{domain}.ts`)에 추가하고 `src/index.ts` 에서 re-export 한다.

```ts
import type { Asset, MarketItem, AuthTokenResponse } from '@money-graphy/shared-types';
```

---

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax


<!-- nx configuration end-->