import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

/**
 * Redis 연결. ioredis Redis 를 확장해 모든 명령을 그대로 사용한다.
 * REDIS_URL 은 env 에서 읽는다(load-env 가 먼저 채움).
 */
@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor() {
    super(process.env.REDIS_URL ?? 'redis://localhost:6379');
  }

  async onModuleDestroy(): Promise<void> {
    await this.quit();
  }
}
