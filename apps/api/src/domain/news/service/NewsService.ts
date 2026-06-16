import { Injectable } from '@nestjs/common';
import { NewsArticle, NewsRssClient } from '../../../infrastructure/external/NewsRssClient';

const CACHE_TTL = 10 * 60 * 1000; // 10분

@Injectable()
export class NewsService {
  private cache: { items: NewsArticle[]; at: number } | null = null;
  /** og:image 스크래핑 시도한 url (중복 시도 방지) */
  private thumbTried = new Set<string>();

  constructor(private readonly rss: NewsRssClient) {}

  /**
   * 경제 뉴스 페이지. 전체 목록은 10분 캐시, 썸네일은 **서빙되는 페이지만** og:image 로 보강(lazy).
   */
  async getPage(page: number, size: number): Promise<NewsArticle[]> {
    const list = await this.getCachedList();
    const start = Math.max(0, page) * size;
    const slice = list.slice(start, start + size);

    // 이 페이지에서 썸네일 없는 기사만 og:image 보강 (캐시 객체에 직접 채워 다음 요청부턴 즉시).
    await Promise.allSettled(
      slice.map(async (a) => {
        if (a.thumbnailUrl || this.thumbTried.has(a.url)) return;
        this.thumbTried.add(a.url);
        a.thumbnailUrl = await this.rss.fetchOgImage(a.url);
      }),
    );
    return slice;
  }

  private async getCachedList(): Promise<NewsArticle[]> {
    const now = Date.now();
    if (this.cache && now - this.cache.at < CACHE_TTL) return this.cache.items;

    const items = await this.rss.fetchEconomyNews();
    if (items.length > 0) {
      this.cache = { items, at: now };
      this.thumbTried.clear(); // 새 목록 → 시도 기록 초기화
      return items;
    }
    return this.cache?.items ?? [];
  }
}
