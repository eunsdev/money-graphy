import { Injectable, Logger } from '@nestjs/common';
import { QdrantClient } from '@qdrant/js-client-rest';
import { chatConfig } from '../../global/config/reward.config';

export interface ChunkPoint {
  id: string; // uuid
  vector: number[];
  payload: {
    articleId: string;
    url: string;
    title: string;
    press: string | null;
    text: string;
    publishedAt: string | null;
  };
}

export interface SearchHit {
  score: number;
  payload: ChunkPoint['payload'];
}

/** Qdrant 벡터 저장소 (뉴스 청크). */
@Injectable()
export class QdrantStore {
  private readonly logger = new Logger(QdrantStore.name);
  private readonly client = new QdrantClient({ url: chatConfig.qdrantUrl });
  private ready = false;

  /** 컬렉션 보장 (없으면 생성). */
  async ensureCollection(): Promise<void> {
    if (this.ready) return;
    const { collections } = await this.client.getCollections();
    if (!collections.some((c) => c.name === chatConfig.collection)) {
      await this.client.createCollection(chatConfig.collection, {
        vectors: { size: chatConfig.embedDim, distance: 'Cosine' },
      });
      this.logger.log(`Qdrant 컬렉션 생성: ${chatConfig.collection} (dim ${chatConfig.embedDim})`);
    }
    this.ready = true;
  }

  async upsert(points: ChunkPoint[]): Promise<void> {
    if (points.length === 0) return;
    await this.ensureCollection();
    await this.client.upsert(chatConfig.collection, {
      wait: true,
      points: points.map((p) => ({ id: p.id, vector: p.vector, payload: p.payload })),
    });
  }

  /** 한 기사의 기존 청크 삭제 (재인제스트 시). */
  async deleteByArticle(articleId: string): Promise<void> {
    await this.ensureCollection();
    await this.client.delete(chatConfig.collection, {
      wait: true,
      filter: { must: [{ key: 'articleId', match: { value: articleId } }] },
    });
  }

  async search(vector: number[], topK = chatConfig.topK): Promise<SearchHit[]> {
    await this.ensureCollection();
    const res = await this.client.search(chatConfig.collection, {
      vector,
      limit: topK,
      with_payload: true,
    });
    return res.map((r) => ({ score: r.score, payload: r.payload as ChunkPoint['payload'] }));
  }

  async count(): Promise<number> {
    try {
      await this.ensureCollection();
      const r = await this.client.count(chatConfig.collection, { exact: false });
      return r.count;
    } catch {
      return 0;
    }
  }
}
