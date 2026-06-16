import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 네이티브 탭바 높이(대략). iOS 플로팅 바 + UITabBar 기준. */
const TAB_BAR_HEIGHT = 50;

/**
 * 하단 네이티브 탭바를 위한 콘텐츠 여백.
 * useSafeAreaInsets().bottom 은 기기 하단 인셋(홈 인디케이터)만 주고 탭바 높이는 빠져 있어,
 * 탭바 높이를 더해 버튼/리스트가 탭바에 가리지 않게 한다.
 */
export function useTabBarInset(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + TAB_BAR_HEIGHT;
}
