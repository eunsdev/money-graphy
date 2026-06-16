# v1 — 실시간 시세 + 모의매매 서버

> Binance(USDT) 시세 기반 모의 트레이딩. 화면은 KRW 표시(네이버 환율).
> 작성일: 2026-06-17 · 도메인: wallet · holding · order · market (전부 `/api/v1`)

---

## 1. 설계 원칙 — 부하 분담 & 무결성

- **시세 표시(읽기) = 클라이언트가 Binance public REST 직접 폴링** → 서버 부하 0
- **매매(쓰기) = 서버가 체결 시점에 직접 시세를 재조회**해 체결가 결정 → 클라가 가격 조작 불가
- **내 자산 평가액 = 클라가 (보유수량 × 실시간가) 계산** → 서버는 수량/평단만 저장
- **통화**: 내부 저장·체결은 **KRW**. Binance 가격(USDT) × **USD/KRW 환율**(네이버 금융 스크래핑)로 변환.

## 2. 엔드포인트 (`/api/v1`, ⬡=JwtAuthGuard)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/v1/market/exchange-rate` | USD/KRW 환율 (클라 KRW 표시용, 5분 캐시+폴백) |
| ⬡ GET | `/api/v1/wallet` | 현금 잔액 (최초 접근 시 시드머니 10,000,000원 지급) |
| ⬡ GET | `/api/v1/holdings` | 보유 코인 목록 (symbol, quantity, avgBuyPrice) |
| ⬡ POST | `/api/v1/orders` | 매수/매도 체결 `{symbol, side, quantity}` — **가격 미전송** |
| ⬡ GET | `/api/v1/orders` | 주문 내역 (최근 50) |

### 체결 흐름 (`POST /orders`)
```
클라 {symbol, side, quantity}  (가격 없음)
 → 서버: BinanceMarketClient.getPriceUsdt(symbol)  (권위 USDT가)
 → 서버: MarketService.getUsdKrwRate()             (환율)
 → priceKrw = priceUsdt × rate,  amountKrw = priceKrw × quantity
 → Prisma $transaction:
     BUY : 잔액검증 → 차감 + 보유증가(평단 = (기존평가+이번매수)/총수량)
     SELL: 보유검증 → 잔액증가 + 보유감소
     + Order 기록
 → { order, balanceKrw }
```

## 3. 데이터 모델 (Prisma, `Decimal` 정밀도)
```
Wallet  { userId @unique, balance(KRW, 30,4) }
Holding { userId, symbol, quantity(36,18), avgBuyPrice(KRW, 30,4), @@unique([userId,symbol]) }
Order   { userId, symbol, side(BUY|SELL), quantity, price(KRW), amount(KRW), createdAt }
```
- 금액·수량 계산은 **decimal.js**, 저장은 Prisma `Decimal` (부동소수 오차 방지).
- 마이그레이션: `20260616234305_add_trading_models`.

## 4. 구조 (추가/변경 파일)
```
domain/
  market/   service(MarketService: 환율 캐시+폴백) · controller · dto · module
  wallet/   service(getOrCreate+시드) · controller · dto · module
  holding/  service(list) · controller · dto · module
  order/    service(OrderService: 체결 트랜잭션) · controller · dto(request/response) · module
global/
  core.module.ts            # @Global — 공통 인프라/보안 1회 등록·export
  config/trading.config.ts  # 시드머니/환율캐시/폴백
  exception/ExchangeApiError.ts  # 외부연동 실패 → 502
infrastructure/external/
  BinanceMarketClient.ts    # 체결 시 권위 USDT 가격 (BINANCE_BASE_URL env 오버라이드 가능)
  ExchangeRateAdapter.ts    # 네이버 금융 USD/KRW 스크래핑(euc-kr)
```
- **CoreModule(@Global)**: PrismaService·RedisService·BinanceMarketClient·ExchangeRateAdapter·JwtTokenProvider·JwtAuthGuard·PasswordEncoder·RefreshTokenStore·JwtModule 를 전역 제공 → 도메인 모듈이 재등록 없이 사용. AuthModule 도 이에 맞게 정리.
- 트레이딩 도메인은 **교차 애그리거트 트랜잭션**($transaction) 필요로, auth 의 repository-port 대신 **PrismaService 직접 사용**(의도적 선택).

## 5. 의존성
- `decimal.js` (정밀 계산), `@nestjs/swagger`/`class-validator`(기존)

## 6. 검증 결과
> ⚠️ 이 개발 환경은 **외부 egress 차단**이라 실 Binance/네이버 라이브 호출 불가.
> → **로컬 목 Binance**(BTCUSDT=95,000 USDT) + 네이버 차단 시 폴백(1350)으로 전 구간 E2E 검증.

| # | 시나리오 | 결과 |
|---|---|---|
| 1 | 지갑 시드 10,000,000 | ✅ |
| 2 | 환율 폴백(네이버 차단→1350) | ✅ |
| 3 | 매수 0.001 BTC → 128,250원 차감, 잔액 9,871,750 | ✅ (계산 정확) |
| 4 | 보유 0.001 @ 평단 128,250,000 | ✅ |
| 5 | 매도 0.0005 → +64,125, 잔액 9,935,875, 보유 0.0005 | ✅ |
| 6 | 주문내역 2건 | ✅ |
| 7 | 잔액부족(1000 BTC 매수) → 400 | ✅ |
| 8 | 미보유 매도 → 400 | ✅ |

- `nx run-many -t typecheck`(3개), `nx build api` ✅

## 7. 클라이언트 연동 (완료)
- [x] **`MarketDataProvider`(Context)**: Binance `data-api.binance.vision` — 24h 통계 1회 + `/ticker/price` 5초 폴링 + 환율(서버) → `prices`/`usdKrw` 전 화면 제공
- [x] **거래소 화면**: USDT 현물 전체(거래량순) 실시간 렌더 + 검색 (FlatList 가상화)
- [x] **내 자산**: `useWallet`+`useHoldings`(서버) × 실시간가 = 평가액/손익, 총자산 = 현금 + 보유평가
- [x] **매수/매도 = `OrderModal`(바텀시트)**: 수량 입력·25/50/최대·예상금액·잔액검증 → `POST /orders` → 성공 시 wallet/holdings/orders 무효화 자동 갱신
- [x] **로그인**: 데모 계정(`demo@money.app`)으로 백엔드 signup/signin → accessToken 저장(authStore) → apiClient 가 Bearer 첨부
- [x] 차트: Binance `/klines`(USDT) → KRW 환산해 CandleChart 렌더, 현재가 markLine

**클라 파일**: `lib/{config,apiClient,binance,format}.ts` · `components/MarketDataProvider.tsx` ·
`hooks/useTrading.ts` · `components/ui/trade/OrderModal.tsx` · 화면 4종(market/portfolio/trade/home) 연동.

> 서버 베이스: iOS 시뮬 `localhost:3000`, Android 에뮬 `10.0.2.2:3000` (`lib/config.ts`).

## 8. 남은 일
- [ ] 운영 Binance 지역제한 모니터링 (`data-api.binance.vision` 사용 중)
- [ ] 환율 스크래핑 견고화(네이버 HTML 변경 대비)
- [ ] 체결 동시성: 같은 사용자 동시 주문 → 행 잠금/직렬화
- [ ] 토큰 영속화(현재 in-memory — 앱 재시작 시 재로그인) + refresh 토큰 자동 갱신
- [ ] 주문 내역 화면(서버 `GET /orders` 는 준비됨)
