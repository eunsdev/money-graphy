import { useState } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/Toast/ToastProvider';
import { signOut } from '../../lib/auth';
import { useTabBarInset } from '../../hooks/useTabBarInset';

interface MenuItem {
  emoji: string;
  label: string;
  route?: string; // 있으면 이동, 없으면 "준비 중" 토스트
}

const SECTIONS: { title: string; items: MenuItem[] }[] = [
  {
    title: '계정 및 도움말',
    items: [
      { emoji: '💰', label: '나의 자산', route: '/portfolio' },
      { emoji: '📢', label: '공지사항' },
      { emoji: '❓', label: '자주 묻는 질문' },
      { emoji: '📋', label: '서비스 이용약관/이용자 수칙' },
    ],
  },
  {
    title: '학습',
    items: [
      { emoji: '📚', label: '학습 기록', route: '/quiz' },
      { emoji: '💡', label: '경제 용어 사전' },
    ],
  },
];

/** 내 정보 / 마이페이지 (Figma SSUM 431-330 구조). */
export default function ProfileScreen() {
  const userName = useAuthStore((s) => s.userName) || '사용자';
  const tabBarInset = useTabBarInset();
  const toast = useToast();
  const [query, setQuery] = useState('');

  const notReady = () => toast('곧 제공될 기능이에요', 'info');
  const onPressItem = (item: MenuItem) =>
    item.route ? router.push(item.route as Parameters<typeof router.push>[0]) : notReady();

  const onLogout = async () => {
    await signOut(); // refresh 토큰 삭제 + 메모리 초기화
    router.replace('/');
  };

  return (
    <Safe edges={['top']}>
      <HeaderRow>
        <UserName>{userName}</UserName>
        <CustomerCenter onPress={() => toast('곧 제공될 기능이에요', 'info')}>
          <CustomerCenterText>고객센터</CustomerCenterText>
        </CustomerCenter>
      </HeaderRow>

      <SearchBox>
        <Ionicons name="search" size={18} color="#9CA3AF" />
        <SearchInput value={query} onChangeText={setQuery} placeholder="검색" placeholderTextColor="#9CA3AF" />
      </SearchBox>

      <Scroll showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: tabBarInset + 24 }}>
        {SECTIONS.map((section) => (
          <Section key={section.title}>
            <SectionLabel>{section.title}</SectionLabel>
            {section.items.map((item) => (
              <Row key={item.label} onPress={() => onPressItem(item)}>
                <IconTile>
                  <IconEmoji>{item.emoji}</IconEmoji>
                </IconTile>
                <RowLabel>{item.label}</RowLabel>
              </Row>
            ))}
          </Section>
        ))}

        <Section>
          <SectionLabel>계정 관리</SectionLabel>
          <Row onPress={onLogout}>
            <IconTile>
              <IconEmoji>🚪</IconEmoji>
            </IconTile>
            <RowLabel style={{ color: '#DC2626' }}>로그아웃</RowLabel>
          </Row>
        </Section>
      </Scroll>
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const HeaderRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.md}px;
`;

const UserName = styled.Text`
  font-size: ${({ theme }) => theme.font.xxl}px;
  line-height: 34px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme }) => theme.colors.text};
`;

const CustomerCenter = styled.Pressable`
  padding: ${({ theme }) => theme.spacing.xs}px;
`;

const CustomerCenterText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const SearchBox = styled.View`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
  height: 44px;
  margin: 0 ${({ theme }) => theme.spacing.xl}px ${({ theme }) => theme.spacing.lg}px;
  padding: 0 ${({ theme }) => theme.spacing.lg}px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  background-color: ${({ theme }) => theme.colors.bgSoft};
`;

const SearchInput = styled.TextInput`
  flex: 1;
  font-size: ${({ theme }) => theme.font.md}px;
  color: ${({ theme }) => theme.colors.text};
`;

const Scroll = styled.ScrollView`
  flex: 1;
`;

const Section = styled.View`
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.xl}px 0;
`;

const SectionLabel = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.textSub};
  margin-bottom: ${({ theme }) => theme.spacing.md}px;
`;

const Row = styled.Pressable`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md}px;
  padding: ${({ theme }) => theme.spacing.sm}px 0;
`;

const IconTile = styled.View`
  width: 40px;
  height: 40px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.bgSoft};
`;

const IconEmoji = styled.Text`
  font-size: 20px;
  line-height: 26px;
`;

const RowLabel = styled.Text`
  flex: 1;
  font-size: ${({ theme }) => theme.font.md}px;
  line-height: 22px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: ${({ theme }) => theme.colors.text};
`;
