import { ActivityIndicator, FlatList } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NewsCard } from '../components/ui/home/NewsCard';
import { useNews } from '../hooks/useNews';

/** 경제 뉴스 목록 (RSS, 무한스크롤) — 홈 '전체 보기'에서 진입. */
export default function NewsScreen() {
  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    isRefetching,
  } = useNews();

  const items = data?.pages.flat() ?? [];

  return (
    <Safe edges={['top', 'bottom']}>
      <TopBar>
        <IconBtn onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#111827" />
        </IconBtn>
        <TopTitle>경제 뉴스</TopTitle>
        <Spacer />
      </TopBar>
      {isLoading ? (
        <Center>
          <ActivityIndicator color="#84CC16" />
        </Center>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(n) => n.id}
          renderItem={({ item }) => (
            <CardWrap>
              <NewsCard
                title={item.title}
                press={item.press}
                thumbnailUrl={item.thumbnailUrl}
                onPress={() =>
                  router.push({ pathname: '/article', params: { url: item.url, title: item.title } })
                }
              />
            </CardWrap>
          )}
          ListEmptyComponent={<Empty>뉴스를 불러오지 못했어요.</Empty>}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          ListFooterComponent={isFetchingNextPage ? <FooterLoader color="#84CC16" /> : null}
          onRefresh={refetch}
          refreshing={isRefetching}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
        />
      )}
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const TopBar = styled.View`
  flex-direction: row;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.lg}px;
`;

const IconBtn = styled.Pressable``;

const TopTitle = styled.Text`
  flex: 1;
  text-align: center;
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Spacer = styled.View`
  width: 26px;
`;

const CardWrap = styled.View`
  margin-bottom: ${({ theme }) => theme.spacing.lg}px;
`;

const Center = styled.View`
  flex: 1;
  align-items: center;
  justify-content: center;
`;

const FooterLoader = styled.ActivityIndicator`
  margin: ${({ theme }) => theme.spacing.lg}px 0;
`;

const Empty = styled.Text`
  text-align: center;
  margin-top: ${({ theme }) => theme.spacing.xxxl}px;
  color: ${({ theme }) => theme.colors.textSub};
`;
