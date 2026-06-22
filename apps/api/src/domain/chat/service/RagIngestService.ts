import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import * as cheerio from 'cheerio';
import { PrismaService } from '../../../infrastructure/prisma/PrismaService';
import { RedisService } from '../../../infrastructure/redis/RedisService';
import { NewsRssClient } from '../../../infrastructure/external/NewsRssClient';
import { OpenRouterClient } from '../../../infrastructure/external/OpenRouterClient';
import { QdrantStore, type ChunkPoint } from '../../../infrastructure/external/QdrantStore';
import { externalHttp } from '../../../infrastructure/external/httpClient';
import { aiConfig, chatConfig } from '../../../global/config/reward.config';

const LAST_INGEST_KEY = 'rag:lastIngestAt';

export interface IngestResult {
  articles: number;
  chunks: number;
  skipped: number;
}

/** 뉴스 기사 본문을 24h 배치로 수집·임베딩해 Qdrant 에 적재. */
@Injectable()
export class RagIngestService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RagIngestService.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly news: NewsRssClient,
    private readonly ai: OpenRouterClient,
    private readonly qdrant: QdrantStore,
  ) {}

  async onModuleInit(): Promise<void> {
    // 24h 주기 + 부팅 시 stale(또는 최초)면 백그라운드 1회.
    this.timer = setInterval(() => {
      void this.ingest().catch((e) => this.logger.error(`ingest(interval): ${e}`));
    }, chatConfig.ingestIntervalMs);

    if (!this.ai.enabled) {
      this.logger.warn('OPENROUTER_API_KEY 없음 — RAG 인제스트 비활성(키 설정 후 동작).');
      return;
    }
    const last = Number(await this.redis.get(LAST_INGEST_KEY)) || 0;
    const stale = Date.now() - last > chatConfig.ingestIntervalMs;
    if (stale) {
      setTimeout(() => {
        void this.ingest().catch((e) => this.logger.error(`ingest(boot): ${e}`));
      }, 4000); // 부팅 직후 잠깐 뒤
    }
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async lastIngestAt(): Promise<number> {
    return Number(await this.redis.get(LAST_INGEST_KEY)) || 0;
  }

  async vectorCount(): Promise<number> {
    return this.qdrant.count();
  }

  /** 인제스트 실행 (중복 방지). */
  async ingest(): Promise<IngestResult> {
    if (this.running) {
      this.logger.log('인제스트 이미 진행 중 — skip');
      return { articles: 0, chunks: 0, skipped: 0 };
    }
    if (!this.ai.enabled) return { articles: 0, chunks: 0, skipped: 0 };
    this.running = true;
    const result: IngestResult = { articles: 0, chunks: 0, skipped: 0 };
    try {
      await this.qdrant.ensureCollection();
      const items = await this.news.fetchEconomyNews(chatConfig.maxArticlesPerRun);
      for (const a of items) {
        try {
          const exists = await this.prisma.article.findUnique({ where: { url: a.url } });
          if (exists) {
            result.skipped++;
            continue;
          }
          const content = await this.extract(a.url);
          if (!content || content.length < 200) {
            result.skipped++;
            continue;
          }
          const chunks = this.chunk(`${a.title}\n\n${content}`);
          const vectors = await this.ai.embed(chunks);
          const article = await this.prisma.article.create({
            data: {
              url: a.url,
              title: a.title,
              press: a.press,
              publishedAt: a.publishedAt ? new Date(a.publishedAt) : null,
              content: content.slice(0, 20_000),
              chunkCount: chunks.length,
            },
          });
          const points: ChunkPoint[] = chunks.map((text, i) => ({
            id: randomUUID(),
            vector: vectors[i],
            payload: {
              articleId: article.id,
              url: a.url,
              title: a.title,
              press: a.press,
              text,
              publishedAt: a.publishedAt,
            },
          }));
          await this.qdrant.upsert(points);
          result.articles++;
          result.chunks += chunks.length;
        } catch (e) {
          result.skipped++;
          this.logger.warn(`기사 인제스트 실패 ${a.url}: ${e}`);
        }
      }
      await this.redis.set(LAST_INGEST_KEY, String(Date.now()));
      this.logger.log(
        `인제스트 완료: 기사 ${result.articles}, 청크 ${result.chunks}, skip ${result.skipped} (모델 ${aiConfig.embedModel})`,
      );
      return result;
    } finally {
      this.running = false;
    }
  }

  /** 기사 HTML 본문 추출 (cheerio 휴리스틱). */
  private async extract(url: string): Promise<string> {
    const res = await externalHttp.get<string>(url, { responseType: 'text', timeout: 8000 });
    const $ = cheerio.load(res.data);
    $('script, style, nav, header, footer, aside, form, iframe').remove();
    // 본문 후보: article 태그 우선, 없으면 p 태그 모음.
    const article = $('article').text().trim();
    const body = article.length > 200 ? article : $('p').map((_, el) => $(el).text()).get().join('\n');
    return body.replace(/\s+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/[ \t]{2,}/g, ' ').trim();
  }

  /** 문자 기준 청크 분할(겹침 포함). */
  private chunk(text: string): string[] {
    const { chunkChars, chunkOverlap } = chatConfig;
    const out: string[] = [];
    let i = 0;
    while (i < text.length) {
      out.push(text.slice(i, i + chunkChars));
      i += chunkChars - chunkOverlap;
    }
    return out.slice(0, 12); // 기사당 청크 상한
  }
}
