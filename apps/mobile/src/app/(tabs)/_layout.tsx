import { NativeTabs, Icon, Label, VectorIcon } from 'expo-router/unstable-native-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';

/**
 * 메인 하단 탭 — OS 기본 네이티브 탭바(iOS UITabBar / Android Material).
 * iOS: SF Symbol(즉시 렌더, 콜드스타트 깨짐 없음) / Android: VectorIcon(Ionicons).
 */
export default function TabsLayout() {
  return (
    <NativeTabs tintColor={"#22C55E"}>
      <NativeTabs.Trigger name="home">
        <Label>홈</Label>
        <Icon sf="house.fill" androidSrc={<VectorIcon family={Ionicons} name="home" />} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="portfolio">
        <Label>내 자산</Label>
        <Icon sf="creditcard.fill" androidSrc={<VectorIcon family={Ionicons} name="wallet" />} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="market">
        <Label>거래소</Label>
        <Icon
          sf="chart.line.uptrend.xyaxis"
          androidSrc={<VectorIcon family={Ionicons} name="trending-up" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="learn">
        <Label>학습</Label>
        <Icon sf="book.fill" androidSrc={<VectorIcon family={Ionicons} name="school" />} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <Label>내 정보</Label>
        <Icon sf="person.fill" androidSrc={<VectorIcon family={Ionicons} name="person" />} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
