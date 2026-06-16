import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

const PAGE_SIZE = 20;

/** 경제 뉴스 (무한스크롤, 10분 staleTime). */
export function useNews() {
  return useInfiniteQuery({
    queryKey: ['news'],
    queryFn: ({ pageParam }) => api.getNews(pageParam, PAGE_SIZE),
    initialPageParam: 0,
    // 마지막 페이지가 가득 찼으면 다음 페이지 존재
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
    staleTime: 10 * 60 * 1000,
  });
}
