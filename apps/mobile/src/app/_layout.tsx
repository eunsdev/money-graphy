import '../lib/globalFont'; // Text/TextInput 전역 폰트(Pretendard) 패치 — side effect
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from 'styled-components/native';
import { theme } from '../styles/theme';
import { QueryProvider } from '../components/QueryProvider';
import { MarketDataProvider } from '../components/MarketDataProvider';
import { ToastProvider } from '../components/Toast/ToastProvider';
import { LimitFillWatcher } from '../components/Toast/LimitFillWatcher';
import { ChatLauncher } from '../components/chat/ChatLauncher';

/** 앱 루트 레이아웃 — Provider 트리 + 스택 네비게이션. */
export default function RootLayout() {
  const [fontLoaded, fontError] = useFonts({
    Pretendard: require('../../assets/fonts/Pretendard.ttf'),
  });

  // 폰트 로드 전엔 렌더 보류(스플래시 유지). 실패 시엔 시스템 폰트로 진행.
  if (!fontLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider theme={theme}>
        <QueryProvider>
          <ToastProvider>
            <MarketDataProvider>
              <StatusBar style="dark" />
              {/* 대부분 라우트는 자동 탐색. order 만 네이티브 바텀시트(formSheet)로 선언. */}
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: theme.colors.bg },
                }}
              >
                <Stack.Screen
                  name="order"
                  options={{
                    presentation: 'formSheet',
                    headerShown: false,
                    gestureEnabled: true,
                    sheetGrabberVisible: true,
                    sheetCornerRadius: 24,
                    sheetAllowedDetents: 'fitToContents',
                    contentStyle: { backgroundColor: theme.colors.bg },
                  }}
                />
              </Stack>
              {/* 지정가 체결을 전역 감지해 토스트 알림 */}
              <LimitFillWatcher />
              {/* 탭 화면 우측 하단 챗봇 버튼 */}
              <ChatLauncher />
            </MarketDataProvider>
          </ToastProvider>
        </QueryProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
