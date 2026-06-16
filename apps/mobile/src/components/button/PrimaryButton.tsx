import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from 'styled-components/native';

interface Props {
  label: string;
  onPress?: () => void;
  /** 배경색 오버라이드 (기본: primary 그린) */
  color?: string;
  disabled?: boolean;
}

/**
 * 화면 하단 풀폭 CTA 버튼 (네이버 로그인 / 거래소 이동 등).
 * ⚠️ styled.Pressable + style 함수는 onPress 가 깨지므로, 순수 RN Pressable 을 쓴다.
 */
export function PrimaryButton({ label, onPress, color, disabled }: Props) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: color ?? theme.colors.primary,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
