import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';

export type ToastType = 'success' | 'error' | 'info';

interface ToastData {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  show: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/** 어디서든 상단 토스트를 띄우는 훅. */
export function useToast(): ToastContextValue['show'] {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx.show;
}

const ICON: Record<ToastType, { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  success: { name: 'checkmark-circle', color: '#22C55E' },
  error: { name: 'close-circle', color: '#DC2626' },
  info: { name: 'information-circle', color: '#84CC16' },
};

const DURATION = 2600; // 표시 시간(ms)

/**
 * 전역 토스트 Provider. 화면 최상단(모든 라우트 위)에 슬라이드 다운 토스트를 렌더.
 * Alert 대신 사용한다.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastData | null>(null);
  const anim = useRef(new Animated.Value(0)).current; // 0=숨김, 1=표시
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const hide = useCallback(() => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 220,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setToast(null));
  }, [anim]);

  const show = useCallback(
    (message: string, type: ToastType = 'success') => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      seq.current += 1;
      setToast({ id: seq.current, type, message });
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }).start();
      hideTimer.current = setTimeout(hide, DURATION);
    },
    [anim, hide],
  );

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <Overlay pointerEvents="box-none" style={{ top: insets.top + 8 }}>
          <Card
            style={{
              opacity: anim,
              transform: [
                {
                  translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }),
                },
              ],
            }}
          >
            <Ionicons name={ICON[toast.type].name} size={22} color={ICON[toast.type].color} />
            <Message numberOfLines={2}>{toast.message}</Message>
          </Card>
        </Overlay>
      )}
    </ToastContext.Provider>
  );
}

const Overlay = styled.View`
  position: absolute;
  left: 0;
  right: 0;
  align-items: center;
  z-index: 9999;
`;

const Card = styled(Animated.View)`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
  max-width: 92%;
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.lg}px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background-color: ${({ theme }) => theme.colors.bg};
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  shadow-color: #000;
  shadow-opacity: 0.12;
  shadow-radius: 12px;
  shadow-offset: 0px 4px;
  elevation: 6;
`;

const Message = styled.Text`
  flex-shrink: 1;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.semibold};
  color: ${({ theme }) => theme.colors.text};
`;
