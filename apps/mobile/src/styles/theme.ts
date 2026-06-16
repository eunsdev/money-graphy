/**
 * 머니 그라피 디자인 토큰 (Figma 기준).
 * 색/간격/모서리/타이포는 하드코딩하지 말고 이 토큰을 props.theme 로 참조한다.
 */
export const theme = {
  colors: {
    brand: '#84CC16', //  lime/500 — 로고/워드마크
    brandLight: '#A3E635', // lime/400
    brandBg: '#F7FEE7', //  lime/50 — 퀴즈 배너 배경
    primary: '#22C55E', // green/500 — CTA 버튼(네이버 로그인 / 거래소 이동)
    naver: '#22C55E',

    up: '#DC2626', //  상승(한국식 빨강)
    down: '#2563EB', // 하락(파랑)
    buy: '#DC2626', //  매수
    sell: '#2563EB', // 매도
    candleUp: '#22C55E', //  캔들 상승(초록)
    candleDown: '#DC2626', // 캔들 하락(빨강)

    text: '#111827',
    textSub: '#6B7280', // gray/500
    textFaint: '#9CA3AF',
    border: '#E5E7EB', //  gray/200
    borderStrong: '#D1D5DB', // gray/300
    bg: '#FFFFFF',
    bgSoft: '#F9FAFB',
    white: '#FFFFFF',
    black: '#000000',
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 },
  radius: { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 },
  font: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    display: 40,
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
} as const;

export type AppTheme = typeof theme;
