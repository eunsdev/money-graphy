import { useTheme } from 'styled-components/native';

/** 등락률 부호에 따른 색(상승=빨강 / 하락=파랑, 한국식). */
export function useChangeColor(rate: number): string {
  const theme = useTheme();
  if (rate > 0) return theme.colors.up;
  if (rate < 0) return theme.colors.down;
  return theme.colors.textSub;
}
