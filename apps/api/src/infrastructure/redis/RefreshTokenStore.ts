import { Injectable } from '@nestjs/common';
import { RedisService } from './RedisService';

/**
 * refresh 토큰을 Redis 에 저장/검증한다 (사용자당 1개, rotation).
 * - key: auth:refresh:{userId}, value: 현재 유효한 refresh 토큰, TTL: refresh 만료와 동일.
 * - reissue 시 저장값과 일치해야 통과 → 회수(rotation)된 옛 토큰 재사용 차단.
 * - logout 시 삭제 → 강제 만료.
 */
@Injectable()
export class RefreshTokenStore {
  constructor(private readonly redis: RedisService) {}

  private key(userId: string): string {
    return `auth:refresh:${userId}`;
  }

  async save(userId: string, token: string, ttlSeconds: number): Promise<void> {
    await this.redis.set(this.key(userId), token, 'EX', ttlSeconds);
  }

  async matches(userId: string, token: string): Promise<boolean> {
    const stored = await this.redis.get(this.key(userId));
    return stored !== null && stored === token;
  }

  async delete(userId: string): Promise<void> {
    await this.redis.del(this.key(userId));
  }
}
