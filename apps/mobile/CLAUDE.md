# 머니 그라피 — Mobile (Expo / React Native)

이 문서는 `apps/mobile` (Expo + React Native) 앱의 디렉토리 구조와 컨벤션을 정의한다.
스타일링은 **styled-components** 기반이며, 모든 화면은 Figma 디자인을 기준으로 구현한다.

> 루트 워크스페이스 규칙은 `/CLAUDE.md`(Nx) 를, 작업 실행은 항상 `pnpm exec nx <target> @money-graphy/mobile` 을 사용한다.

> ⚠️ **Metro 설정 주의**: `metro.config.js` 는 `@nx/expo` 의 `withNxMetro` 를 **쓰지 않는다**.
> withNxMetro 의 커스텀 리졸버가 expo-router 의 `require.context('./src/app')` 를 해석하지 못해
> **모든 라우트가 번들에서 조용히 누락**된다(빌드는 성공하지만 화면이 안 뜸). expo 기본 `getDefaultConfig`
> + 모노레포 node_modules 경로만 사용한다. 또 pnpm hoisted 누락으로 `css-to-react-native`(styled-components 전이 의존)
> 를 직접 의존성으로 추가해 둔다. 차트는 `@wuba/react-native-echarts/svgChart` **서브패스**로 import(루트 import 는 skia 요구).

---

## 1. 디렉토리 구조

모든 소스는 `apps/mobile/src/` 아래에 둔다.

```
src/
├─ app/                       # 화면(라우트). Expo Router 파일 기반 라우팅(src/app 자동 인식).
│  ├─ _layout.tsx             #   루트 레이아웃 (SafeArea+Theme+Query Provider, Stack)
│  ├─ index.tsx               #   로그인/스플래시  (Figma 25-33)
│  ├─ (tabs)/                 #   하단 탭 네비게이션 그룹
│  │  ├─ _layout.tsx          #     Tabs (홈/내 자산/거래소)
│  │  ├─ home.tsx             #     홈/대시보드      (Figma 2-604)
│  │  ├─ portfolio.tsx        #     내 보유자산      (Figma 57-6, 88-47)
│  │  └─ market.tsx           #     거래소(코인 목록) (Figma 92-23)
│  └─ trade/[symbol].tsx      #   코인 상세/차트     (Figma 92-137)
│
├─ components/
│  ├─ button/                 # 공용 버튼 프리미티브 (PrimaryButton, BuyButton …)
│  ├─ form/                   # 공용 입력/폼 프리미티브 (TextField, SearchInput …)
│  ├─ modal/                  # 공용 모달/바텀시트 프리미티브
│  ├─ ui/                     # ★ 페이지 전용 컴포넌트. 폴더명 = 페이지 이름.
│  │  ├─ login/               #   예: NaverLoginButton, AppLogo
│  │  ├─ home/                #   예: QuizBanner, NewsCarousel, AssetSummary
│  │  ├─ portfolio/           #   예: AssetTabs, AssetListItem, BalanceHeader
│  │  ├─ market/              #   예: CoinListRow, MarketSearchBar
│  │  └─ trade/               #   예: CandleChart, TradeActionBar
│  ├─ Header.tsx              # 전역 상단 헤더 (머니 그라피 워드마크)
│  ├─ AssetTypeTabs.tsx       # 주식/가상화폐/ETF 탭 (home·portfolio 공용 → 승격됨)
│  ├─ AssetListItem.tsx       # 보유 자산 한 줄 (home·portfolio 공용 → 승격됨)
│  └─ QueryProvider.tsx       # TanStack Query Provider 래퍼
│
├─ constants/                 # 상수: 색상키, 라우트명, 자산 타입(주식/가상화폐/ETF) 등
├─ hooks/                     # 커스텀 훅 (useAuth, useAssets, useCoinChart …)
├─ lib/                       # 무상태 유틸 / 클라이언트 (apiClient, formatters, queryKeys)
├─ store/                     # 전역 상태 (Zustand 스토어; authStore, portfolioStore …)
├─ styles/                    # styled-components 테마, 전역 스타일, 토큰
└─ types/                     # 전역 TypeScript 타입/인터페이스 (도메인 모델, API DTO 미러)
```

### 폴더 선택 규칙 (어디에 둘 것인가)
- **여러 페이지에서 재사용** + 도메인 무관(버튼/입력/모달) → `components/button|form|modal/`
- **특정 페이지에서만** 쓰는 UI 조각 → `components/ui/{페이지이름}/`
- **앱 전역 셸**(헤더/사이드바/Provider) → `components/` 루트에 단일 파일
- 한 페이지에서 시작했지만 **두 번째 페이지에서 재사용**하게 되면 `ui/{page}` → `button|form|modal` 또는 공용 위치로 승격한다.

---

## 2. 스타일링 — styled-components

- React Native 환경이므로 **`styled-components/native`** 에서 import 한다 (웹의 `styled-components` 아님).
- 인라인 `StyleSheet.create` 대신 styled 컴포넌트를 기본으로 한다. 동적 분기는 props로 처리한다.
- 색상/간격/타이포는 **하드코딩 금지** — `styles/theme.ts` 토큰을 `props.theme` 로 참조한다.
- 테마 토큰 예시(Figma 기준): 브랜드 그린(로고/Primary 버튼), 매수=빨강, 매도=파랑, 등락 색.

```tsx
// components/ui/login/NaverLoginButton.tsx
import styled from 'styled-components/native';

const Button = styled.Pressable`
  height: 56px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.naverGreen};
`;
```

- 테마 타입은 `styles/styled.d.ts` 에서 `DefaultTheme` 을 확장해 자동완성을 보장한다.
- 앱 진입점에서 `ThemeProvider` 로 전체를 감싸고, `QueryProvider` 와 함께 `app/_layout.tsx` 에 배치한다.

---

## 3. 네이밍 컨벤션

| 대상 | 규칙 | 예 |
|---|---|---|
| 컴포넌트 파일/심볼 | PascalCase | `AssetListItem.tsx` |
| 훅 | `use` + camelCase | `useCoinChart.ts` |
| 스토어 | `{도메인}Store` | `portfolioStore.ts` |
| 상수 파일 | camelCase, 값은 UPPER_SNAKE | `assetTypes.ts` → `ASSET_TYPES` |
| 타입/인터페이스 | PascalCase, 접두사 `I`/`T` 미사용 | `Coin`, `AssetType` |
| 페이지 폴더(`ui/`) | 라우트와 동일한 소문자 | `ui/portfolio/` |

- import 는 `@/` 별칭(= `apps/mobile/src/`)을 사용한다. 상대경로 `../../..` 지양.

---

## 4. 데이터 / 상태 레이어

- **서버 상태**: TanStack Query. 쿼리 함수는 `lib/apiClient.ts`, 쿼리 키는 `lib/queryKeys.ts` 에 모은다.
- **클라이언트 전역 상태**: `store/` 의 Zustand 스토어 (인증 토큰, UI 토글 등).
- **로컬 컴포넌트 상태**: `useState`/`useReducer`.
- API 응답 타입은 백엔드 DTO(`apps/api`)와 1:1로 `types/` 에 미러링한다. 추후 `libs/shared-types` 공용 라이브러리로 분리 가능.

---

## 5. 화면별 구현 메모 (Figma 기준)

| 라우트 | Figma 노드 | 핵심 컴포넌트(`components/ui/...`) |
|---|---|---|
| `login`     | 25-33  | `AppLogo`, `NaverLoginButton`, 도움말 링크 |
| `home`      | 2-604  | `QuizBanner`(응답률), `NewsCarousel`, `AssetSummary`(주식/가상화폐/ETF 탭) |
| `portfolio` | 57-6 / 88-47 | `BalanceHeader`, `AssetTabs`(주식/가상화폐/ETF), `AssetListItem`, 거래소 이동 버튼 |
| `market`    | 92-23  | `MarketSearchBar`, `보유` 필터칩, `CoinListRow`(가격/등락률) |
| `trade`     | 92-137 | `CoinPriceHeader`, `CandleChart`, `TradeActionBar`(매수=빨강/매도=파랑) |

- 등락률 색상은 테마 토큰으로 통일(상승/하락). 금액은 `lib/formatters` 의 통화 포맷터 사용.
- 차트는 `react-native-svg` 기반으로 구현(이미 의존성 포함).

---

## 6. 작업 시 체크리스트
- [ ] 새 페이지 → `app/` 라우트 + `components/ui/{page}/` 폴더를 함께 만든다.
- [ ] 색/간격/폰트는 테마 토큰만 사용했는가.
- [ ] 재사용 컴포넌트를 `ui/{page}` 에 가두지 않았는가(승격 검토).
- [ ] 서버 데이터는 Query 훅, 전역은 store, API 타입은 `types/` 에 정의했는가.
- [ ] `pnpm exec nx run @money-graphy/mobile:typecheck` 통과.
