import { Injectable, Logger } from '@nestjs/common';
import { XMLParser } from 'fast-xml-parser';
import { externalHttp } from './httpClient';

export interface NewsArticle {
  title: string;
  url: string;
  press: string;
  publishedAt: string | null;
  thumbnailUrl: string | null;
}

interface Feed {
  url: string;
  press: string;
}

// 경제 섹션 RSS (utf-8). 일부가 실패해도 나머지로 동작.
const FEEDS: Feed[] = [
  { url: 'https://www.yna.co.kr/rss/economy.xml', press: '연합뉴스' },
  { url: 'https://www.yna.co.kr/rss/market.xml', press: '연합뉴스' },
  { url: 'https://www.hankyung.com/feed/economy', press: '한국경제' },
  { url: 'https://www.hankyung.com/feed/finance', press: '한국경제' },
  { url: 'https://www.mk.co.kr/rss/30100041/', press: '매일경제' },
];

function stripHtml(s: unknown): string {
  return String(s ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/&[a-z]+;/gi, ' ')
    .trim();
}

@Injectable()
export class NewsRssClient {
  private readonly logger = new Logger(NewsRssClient.name);
  private readonly parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

  /**
   * 모든 피드를 병렬 수집·병합. 실패 피드 스킵, url 중복 제거, 최신순.
   * (og:image 보강은 NewsService 가 페이지 단위로 lazy 처리한다.)
   */
  async fetchEconomyNews(limit = 90): Promise<NewsArticle[]> {
    const results = await Promise.allSettled(FEEDS.map((f) => this.fetchFeed(f)));
    const all = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
    const seen = new Set<string>();
    return all
      .filter((a) => {
        if (!a.title || !a.url || seen.has(a.url)) return false;
        seen.add(a.url);
        return true;
      })
      .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
      .slice(0, limit);
  }

  /** 기사 페이지의 og:image 추출 (RSS 썸네일 없을 때 폴백). */
  async fetchOgImage(url: string): Promise<string | null> {
    try {
      const res = await externalHttp.get<string>(url, { responseType: 'text', timeout: 6000 });
      const html = res.data;
      const m =
        html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
        html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
      return m ? m[1] : null;
    } catch {
      return null;
    }
  }

  private async fetchFeed(feed: Feed): Promise<NewsArticle[]> {
    try {
      const res = await externalHttp.get<string>(feed.url, { responseType: 'text' });
      const parsed = this.parser.parse(res.data) as {
        rss?: { channel?: { item?: unknown } };
      };
      const raw = parsed?.rss?.channel?.item;
      const items = (Array.isArray(raw) ? raw : raw ? [raw] : []) as Record<string, unknown>[];
      return items.map((it) => this.toArticle(it, feed.press));
    } catch (err) {
      this.logger.warn(`RSS 수집 실패 [${feed.url}]: ${err instanceof Error ? err.message : err}`);
      return [];
    }
  }

  private toArticle(it: Record<string, unknown>, press: string): NewsArticle {
    const pubDate = it['pubDate'] ? new Date(String(it['pubDate'])) : null;
    return {
      title: stripHtml(it['title']),
      url: String(it['link'] ?? ''),
      press,
      publishedAt: pubDate && !Number.isNaN(pubDate.getTime()) ? pubDate.toISOString() : null,
      thumbnailUrl: this.extractThumb(it),
    };
  }

  private extractThumb(it: Record<string, unknown>): string | null {
    const content = it['media:content'] as { '@_url'?: string } | undefined;
    if (content?.['@_url']) return content['@_url'];
    const media = it['media:thumbnail'] as { '@_url'?: string } | undefined;
    if (media?.['@_url']) return media['@_url'];
    const enclosure = it['enclosure'] as { '@_url'?: string } | undefined;
    if (enclosure?.['@_url']) return enclosure['@_url'];
    return null;
  }
}
