# 머니 그라피 — API (NestJS)

이 문서는 `apps/api` (NestJS 11) 백엔드의 구조와 컨벤션을 정의한다.

> 루트 워크스페이스 규칙은 `/CLAUDE.md`(Nx) 를, 작업 실행은 항상
> `pnpm exec nx serve api` / `pnpm exec nx build api` 를 사용한다.

---

## 1. 엔드포인트 규칙 — `/api/v{N}/{domain}`

모든 라우트는 `/api/v{N}/{domain}` 형식을 따른다.

- **`api`**: 전역 prefix. `main.ts` 에서 `app.setGlobalPrefix('api')`.
- **`v{N}` (버전)**: API 의 **세대(generation)** 를 뜻한다. 도메인 도입 순서와 무관하다.
  - **모든 신규 도메인은 `v1` 에서 시작**한다. → `auth`, `user`, `asset` … 전부 `/api/v1/...`
  - 그 도메인의 **응답/요청 계약이 호환 불가하게(breaking) 바뀔 때만** 해당 도메인을 `v2` 로 올린다.
    - 예) `user` 응답 구조를 깨는 변경 → `/api/v2/user` 신설, **그동안 `auth` 는 그대로 `/api/v1/auth`**.
    - 한 도메인의 버전 bump 는 **다른 도메인에 영향을 주지 않는다**(도메인별 독립).
  - 가능하면 **하위호환을 유지**해 버전을 올리지 않는 것을 우선한다(필드 추가는 보통 비파괴적).

> ⚠️ (구 규칙 폐기) 이전엔 "도입 순서 = 버전 번호(auth=v1, user=v2 …)" 였으나,
> 일반적인 REST 버저닝(= 세대 + 도메인별 breaking change bump)으로 변경했다.

### Nest 설정 (URI 버저닝)
```ts
// main.ts
import { VersioningType } from '@nestjs/common';

app.setGlobalPrefix('api');
app.enableVersioning({ type: VersioningType.URI }); // → /api/v1/...
```
```ts
// domain/auth/controller/AuthController.ts
@Controller({ path: 'auth', version: '1' })   // 신규 도메인 → v1 에서 시작
export class AuthController { ... }
```

> 버전은 컨트롤러의 `version` 옵션으로만 표현한다. 라우트 문자열에 `v1` 을 직접 박지 않는다.

### API 문서 (Swagger / OpenAPI)
- UI: `http://localhost:{PORT}/docs` · JSON: `/docs-json` (`main.ts` 에서 `SwaggerModule` 설정).
- 컨트롤러에 `@ApiTags('{domain}')`, 보호 라우트에 `@ApiBearerAuth('access-token')`.
- DTO 필드는 **`@ApiProperty`** 로 명시한다(현재 swagger CLI 플러그인은 ts-loader 비호환으로 미사용).

---

## 2. 프로젝트 구조

```
src/
├─ main.ts                        # 부트스트랩 (globalPrefix, versioning, pipes, filters)
├─ app.module.ts                  # 루트 모듈 — 모든 도메인 모듈 + global/infrastructure 조립
│
├─ domain/                        # ★ 비즈니스 도메인. 하나의 도메인 = 하나의 폴더 = 하나의 Nest 모듈
│  └─ {domain}/                   #   예: user, auth, news, quiz, asset, market, order
│     ├─ controller/
│     │  └─ {Name}Controller.ts   #   예: UserController.ts
│     ├─ service/
│     │  └─ {Name}Service.ts      #   예: UserService.ts
│     ├─ entity/
│     │  └─ {Name}Entity.ts       #   예: UserEntity.ts  (DB 엔티티)
│     ├─ dto/
│     │  ├─ request/
│     │  │  └─ {Name}{Action}Request.ts    #   예: UserSigninRequest.ts
│     │  └─ response/
│     │     └─ {Name}{Action}Response.ts   #   예: UserSigninResponse.ts
│     └─ {domain}.module.ts       #   예: user.module.ts
│
├─ global/                        # 도메인 무관 공통(횡단 관심사)
│  ├─ exception/                  #   커스텀 예외 + 전역 ExceptionFilter
│  ├─ filter/                     #   ExceptionFilter 구현
│  ├─ interceptor/                #   응답 래핑/로깅 인터셉터
│  ├─ guard/                      #   인증/인가 Guard
│  ├─ decorator/                  #   커스텀 데코레이터 (@CurrentUser 등)
│  ├─ dto/                        #   공통 응답 포맷, 페이지네이션 등
│  └─ config/                     #   환경설정 스키마/로더
│
└─ infrastructure/                # 외부 시스템 연동(구현 세부)
   ├─ prisma/                     #   PrismaService (PrismaClient = DataSource)
   ├─ persistence/                #   Repository 포트의 Prisma 구현 (예: PrismaUserRepository)
   ├─ redis/                      #   RedisService + 토큰/캐시 저장소 (예: RefreshTokenStore)
   ├─ auth/                       #   PasswordEncoder, JwtTokenProvider (+ 추후 네이버 OAuth)
   └─ external/                   #   외부 API(뉴스/시세 등) 클라이언트
```

### 레이어 책임
- **controller**: HTTP 입출력만. Request DTO 수신 → service 호출 → Response DTO 반환. 비즈니스 로직 금지.
- **service**: 비즈니스 로직. entity/infrastructure 를 조합. 트랜잭션 경계.
- **entity**: 도메인 엔티티(순수 클래스). DB row 와 ORM 매핑은 infrastructure 가 담당.
  `static create()`(신규) / `static fromPersistence()`(복원) 팩토리로 생성. 응답에 그대로 노출 금지.
- **repository**: 도메인에 포트(interface)+DI 토큰만 둔다. 구현은 `infrastructure/persistence/`(Prisma).
- **dto/request**: 입력 검증(class-validator). **dto/response**: 출력 형태 고정(entity → response 매핑).
- **module**: 위 요소들을 묶어 등록하고 의존성을 노출/주입한다.

---

## 3. 네이밍 컨벤션

| 대상 | 규칙 | 예 |
|---|---|---|
| 폴더(도메인) | 소문자 단수 | `user`, `auth`, `order` |
| 컨트롤러 | `{Name}Controller` | `UserController` |
| 서비스 | `{Name}Service` | `UserService` |
| 엔티티 | `{Name}Entity` | `UserEntity` |
| 모듈 | `{name}.module.ts` | `user.module.ts` |
| Request DTO | `{Name}{Action}Request` | `UserSigninRequest` |
| Response DTO | `{Name}{Action}Response` | `UserSigninResponse` |

- 파일명은 클래스명과 동일(PascalCase, 단 `*.module.ts` 는 소문자).
- 도메인 간 직접 import 대신 모듈 export/inject 를 통해 의존한다.

---

## 4. 예상 도메인 (Figma 6개 화면 기준 / 전부 v1 에서 시작)

| 도메인 | 버전 | 상태 | 책임 |
|---|---|---|---|
| `auth`    | v1 | ✅ 구현 | 로그인/회원가입, 토큰 발급·재발급 (`docs/history/v1_auth.md`) |
| `market`  | v1 | ✅ 구현 | USD/KRW 환율 제공 (시세 자체는 클라가 Binance 직접) |
| `wallet`  | v1 | ✅ 구현 | 현금 잔액 + 시드머니 |
| `holding` | v1 | ✅ 구현 | 보유 코인 (수량/평단) |
| `order`   | v1 | ✅ 구현 | 매수/매도 체결(서버 권위 가격) + 내역 (`docs/history/v1_trading.md`) |
| `news`    | v1 | ✅ 구현 | 경제 뉴스(RSS 연합/한경 수집 + media:content/og:image 썸네일, 10분 캐시) |
| `quiz`    | v1 | ✅ 구현 | 경제 퀴즈(문항 코드 시드, 채점 + Redis 정답률 집계) |
| `user`    | v1 | 예정 | 사용자 프로필/계정 |

> **모든 도메인은 `v1` 에서 시작**한다(섹션 1). breaking change 시에만 해당 도메인을 v2 로.
> 공통 인프라/보안은 **`global/core.module.ts`(@Global)** 에서 1회 등록·export 한다.

---

## 5. 데이터 인프라 (Prisma · MySQL · Redis · Docker)

### 스택
- **ORM**: Prisma **6.x** (스키마: `apps/api/prisma/schema.prisma`, `url = env("DATABASE_URL")`)
- **DB**: MySQL 8.4
- **Redis**: refresh 토큰/캐시 저장 (ioredis)
- **로컬 인프라**: `docker-compose.yml`(루트) — **MySQL + Redis 만**. ⚠️ API 서버는 도커에 넣지 않는다(호스트에서 `nx serve api`).

### 환경변수 (`.env`, 루트)
- `.env.example` 복사해서 사용: `cp .env.example .env` (`.env` 는 git 제외)
- 키: `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_*_EXPIRES_IN_SECONDS`, `PORT`
- 런타임 로딩: `src/global/config/load-env.ts` 가 **main.ts 의 첫 import** 로 `.env` 를 채운다(이후 모듈이 env 를 읽기 전에).

### 명령어
```bash
docker compose up -d            # MySQL + Redis 기동 (먼저)
cp .env.example .env            # 최초 1회
pnpm exec prisma migrate dev --schema=apps/api/prisma/schema.prisma   # 마이그레이션 + 클라이언트 생성
pnpm exec prisma generate --schema=apps/api/prisma/schema.prisma      # 클라이언트만 재생성
pnpm exec nx serve api          # 서버 실행 (호스트)
```

### 규칙
- **스키마 변경 → 반드시 `prisma migrate dev`** 로 마이그레이션 파일 생성(`apps/api/prisma/migrations/`).
- Prisma Client 는 webpack `externals` 처리되어 런타임에 `node_modules` 에서 해석된다(네이티브 엔진). 새 인프라 추가 시 번들 이슈를 의심.
- DB 접근은 `infrastructure/persistence/*Repository`(포트 구현)로만. service 는 포트에만 의존.
- Redis 키 네임스페이스: `auth:refresh:{userId}` 처럼 `{도메인}:{용도}:{식별자}` 컨벤션.

---

## 6. 작업 시 체크리스트
- [ ] 새 도메인 → `version: '1'` 로 시작 (`/api/v1/{domain}`). breaking change 가 아니면 버전 올리지 않음.
- [ ] `controller / service / entity / dto(request,response) / module` 5요소를 갖췄는가.
- [ ] 컨트롤러에 비즈니스 로직이 새지 않았는가.
- [ ] 엔티티를 응답에 직접 노출하지 않고 Response DTO 로 매핑했는가.
- [ ] 횡단 관심사는 `global/`, 외부 연동은 `infrastructure/` 에 두었는가.
- [ ] 스키마 변경 시 `prisma migrate dev` 로 마이그레이션을 남겼는가.
- [ ] `docker compose up -d` 상태에서 `pnpm exec nx build api` / 동작 확인 통과.
