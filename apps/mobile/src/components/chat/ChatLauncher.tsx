import { router, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { useAuthStore } from '../../store/authStore';
import { useTabBarInset } from '../../hooks/useTabBarInset';

/** 탭 화면 우측 하단(탭바 위) 플로팅 챗봇 버튼. 탭 라우트에서만 노출. */
export function ChatLauncher() {
  const segments = useSegments();
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const tabBarInset = useTabBarInset();

  // (tabs) 그룹 화면에서만 표시 (상세/모달 화면에선 숨김).
  const onTab = segments[0] === '(tabs)';
  if (!onTab || !isLoggedIn) return null;

  return (
    <Fab style={{ bottom: tabBarInset + 12 }} onPress={() => router.push('/chat')} hitSlop={8}>
      <Ionicons name="chatbubble-ellipses" size={26} color="#fff" />
    </Fab>
  );
}

const Fab = styled.Pressable`
  position: absolute;
  right: ${({ theme }) => theme.spacing.xl}px;
  width: 56px;
  height: 56px;
  border-radius: 28px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.primary};
  shadow-color: #000;
  shadow-opacity: 0.2;
  shadow-radius: 8px;
  shadow-offset: 0px 4px;
  elevation: 8;
  z-index: 50;
`;
