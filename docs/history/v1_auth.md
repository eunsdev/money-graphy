# v1 — auth (인증) 구현

> 머니 그라피의 **1번째 구현 도메인**. 엔드포인트 prefix `/api/v1/auth`.
> (버전 규칙: 모든 신규 도메인은 `v1` 에서 시작, 도메인별 breaking change 때만 bump — `user` 등 다른 도메인도 v1.)
> 작성일: 2026-06-16 · 스택: NestJS 11 + Prisma 6(MySQL) + Redis + JWT

---

## 1. 개요

- **목표**: accessToken / refreshToken 기반 로컬 인증(이메일·비밀번호).
- **영속성**: 사용자 = **MySQL(Prisma)**, refresh 토큰 = **Redis**.
- **제외**: 네이버 OAuth 로그인(이번 범위 아님). 추후 별도 작업.
- **응답 포맷**: 전 API 공통 `BaseResponse { success, code, message, data, timestamp }`.
- **검증**: Docker(MySQL+Redis) + 실제 서버 기동 후 시나리오 전부 통과 + DB/Redis 영속 확인(섹션 7).

---

## 2. 엔드포인트 (`/api/v1/auth`)

| 메서드 | 경로 | 인증 | 설명 | 성공 |
|---|---|---|---|---|
| POST | `/api/v1/auth/signup`  | - | 회원가입 (email, password, name) | 201 |
| POST | `/api/v1/auth/signin`  | - | 로그인 → access/refresh 발급 + refresh 를 Redis 저장 | 200 |
| POST | `/api/v1/auth/reissue` | - | refresh 로 토큰 재발급(rotation) | 200 |
| POST | `/api/v1/auth/logout`  | access | Redis refresh 토큰 폐기 | 200 |
| GET  | `/api/v1/auth/me`      | access | 본인 정보 조회 | 200 |

- 버전은 라우트 문자열이 아니라 `@Controller({ path: 'auth', version: '1' })` + URI 버저닝으로 표현.

---

## 3. 토큰 정책

| 토큰 | secret(env) | 만료(기본) | payload |
|---|---|---|---|
| access  | `JWT_ACCESS_SECRET`  | 1시간 (3600초)   | `{ sub, type:'access', jti }` |
| refresh | `JWT_REFRESH_SECRET` | 14일 (1209600초) | `{ sub, type:'refresh', jti }` |

- access/refresh 는 **서로 다른 secret** + `payload.type` 으로 용도 구분 → 교차 사용 시 401.
- **`jti`(랜덤 UUID)** 를 넣어 같은 초에 발급해도 토큰이 유일 → rotation 시 옛/새 토큰이 반드시 달라짐.
- **Redis 저장(rotation)**: signin/reissue 마다 `auth:refresh:{userId}` 에 **현재 유효한 refresh 1개**를 TTL=refresh 만료로 저장.
  - reissue 는 JWT 검증 + **Redis 저장값과 일치**해야 통과 → 회수된 옛 refresh 재사용 차단.
  - logout 은 키 삭제 → 이후 reissue 401.
- 만료/시크릿은 env 로 조정.

> ⚠️ 운영 시 `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` 필수(미설정 시 개발용 기본값).

---

## 4. 인프라 (Prisma · MySQL · Redis · Docker)

- **Prisma 6** + **MySQL 8.4**: 스키마 `apps/api/prisma/schema.prisma`(User 모델 → `users` 테이블), 마이그레이션 `20260616_init_auth`.
- **Redis**(ioredis): refresh 토큰 저장.
- **로컬 도커**: `docker-compose.yml`(루트) — **MySQL + Redis 컨테이너만**. API 서버는 도커에 넣지 않음(호스트에서 `nx serve api`).
- **환경변수**: 루트 `.env`(= `.env.example` 복사, git 제외). `src/global/config/load-env.ts` 가 main.ts 첫 import 로 로드.
- **webpack**: `@prisma/client` 를 `externals` 처리 → 런타임에 node_modules 에서 네이티브 엔진 해석.

### 실행 순서
```bash
docker compose up -d
cp .env.example .env
pnpm exec prisma migrate dev --schema=apps/api/prisma/schema.prisma
pnpm exec nx serve api
```

---

## 5. 추가/변경된 파일

### 도메인 — `src/domain/auth/`
```
controller/AuthController.ts          # signup/signin/reissue/logout/me
service/AuthService.ts                # 비즈니스 로직 (+ Redis rotation, logout)
entity/UserEntity.ts                  # 순수 도메인 엔티티 (create / fromPersistence 팩토리)
repository/UserRepository.ts          # 저장소 포트(interface) + USER_REPOSITORY 토큰
dto/request/{UserSignupRequest,UserSigninRequest,TokenReissueRequest}.ts
dto/response/{AuthTokenResponse,UserResponse}.ts
auth.module.ts
```

### 전역 — `src/global/`
```
dto/BaseResponse.ts                   # { success, code, message, data, timestamp }
interceptor/ResponseInterceptor.ts    # 컨트롤러 DTO → BaseResponse 래핑 (undefined→null)
filter/HttpExceptionFilter.ts         # 모든 예외 → BaseResponse(error)
exception/BusinessException.ts        # HttpException 확장
guard/JwtAuthGuard.ts                 # Bearer access 검증 → req.user
decorator/CurrentUser.ts              # 인증 사용자 ID 추출
config/jwt.config.ts                  # JWT secret/만료, JwtPayload(jti 포함)
config/load-env.ts                    # .env 로딩 (main.ts 첫 import)
```

### 인프라 — `src/infrastructure/`
```
prisma/PrismaService.ts               # PrismaClient 연결/해제
persistence/PrismaUserRepository.ts   # UserRepository 의 Prisma 구현
redis/RedisService.ts                 # ioredis 연결
redis/RefreshTokenStore.ts            # auth:refresh:{userId} 저장/검증/삭제
auth/PasswordEncoder.ts               # bcryptjs 해시/검증
auth/JwtTokenProvider.ts              # access/refresh 발급·검증 (jti)
```

### 인프라/설정 (루트·프로젝트)
```
docker-compose.yml                    # MySQL 8.4 + Redis 7 (로컬 개발용, 서버 미포함)
.env.example / .env                   # DATABASE_URL, REDIS_URL, JWT_*, PORT
.gitignore                            # .env, prisma 생성물 제외
apps/api/prisma/schema.prisma         # datasource(mysql) + User 모델
apps/api/prisma/migrations/*          # init_auth 마이그레이션
apps/api/webpack.config.js            # @prisma/client externals
```

### 의존성 (`apps/api/package.json`)
- dep: `@nestjs/jwt`, `class-validator`, `class-transformer`, `bcryptjs`, `@prisma/client`, `ioredis`, `dotenv`
- dev: `@types/bcryptjs`, `prisma`

---

## 6. 아키텍처 메모

- **레이어**: controller(HTTP) → service(로직) → repository 포트 ← infrastructure(Prisma/Redis 구현).
- **포트화**: `UserRepository`(interface)+`USER_REPOSITORY`(토큰) → 구현 교체만으로 저장소 변경 가능(현재 Prisma).
- **엔티티**: ORM 비종속 순수 클래스. `fromPersistence()` 로 DB row 복원, 응답엔 `UserResponse` 로만 노출.
- CLAUDE.md(`apps/api/CLAUDE.md`) 구조 준수 + 도메인 `repository/` 폴더(포트), infra `prisma|persistence|redis` 분리.

---

## 7. 검증 결과

| # | 시나리오 | 기대 | 결과 |
|---|---|---|---|
| 1 | signup | 201 + UserResponse | ✅ |
| 2 | signup 이메일 중복 | 409 | ✅ |
| 3 | 잘못된 이메일/짧은 비번 | 400 검증 메시지 | ✅ |
| 4 | signin | 200 + access/refresh | ✅ |
| 5 | me (access) | 200 + 본인정보(한글 정상) | ✅ |
| 6 | me (토큰 없음) / signin 비번오류 | 401 | ✅ |
| 7 | reissue (refresh) | 200 + 새 토큰(옛것과 다름) | ✅ |
| 8 | 회전된 옛 refresh 재사용 | 401 (차단) | ✅ |
| 9 | logout | 200 | ✅ |
| 10 | logout 후 reissue | 401 (차단) | ✅ |

- **영속 확인**: MySQL `users` 행 저장 / Redis `auth:refresh:{userId}` 키 TTL ≈ 14일.
- `pnpm exec nx run api:typecheck` ✅ · `pnpm exec nx build api` ✅

---

## 8. 남은 일 / 다음 단계 (TODO)

- [x] ~~인메모리 → DB 영속~~ → **Prisma(MySQL) 완료**
- [x] ~~refresh 토큰 저장/폐기~~ → **Redis rotation + logout 완료**
- [ ] **다중 세션**: 현재 사용자당 refresh 1개. 기기별 세션 지원하려면 `auth:refresh:{userId}:{jti}` 구조로 확장.
- [ ] access 토큰 **블랙리스트**(로그아웃 즉시 access 무효화)가 필요하면 Redis 로 추가.
- [ ] **네이버 OAuth** 로그인(별도 버전/작업).
- [ ] `me` 를 `user` 도메인(v2)으로 이동 검토.
- [ ] `libs/shared-types` 의 `AuthTokenResponse` 와 응답 DTO 실제 import 연결.
- [ ] 단위/e2e 테스트 자동화, Prisma seed.
