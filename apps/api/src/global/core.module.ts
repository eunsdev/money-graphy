import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaService } from '../infrastructure/prisma/PrismaService';
import { RedisService } from '../infrastructure/redis/RedisService';
import { RefreshTokenStore } from '../infrastructure/redis/RefreshTokenStore';
import { PasswordEncoder } from '../infrastructure/auth/PasswordEncoder';
import { JwtTokenProvider } from '../infrastructure/auth/JwtTokenProvider';
import { BinanceMarketClient } from '../infrastructure/external/BinanceMarketClient';
import { ExchangeRateAdapter } from '../infrastructure/external/ExchangeRateAdapter';
import { NewsRssClient } from '../infrastructure/external/NewsRssClient';
import { OpenRouterClient } from '../infrastructure/external/OpenRouterClient';
import { QdrantStore } from '../infrastructure/external/QdrantStore';
import { JwtAuthGuard } from './guard/JwtAuthGuard';

/**
 * 전역 공유 인프라/보안 프로바이더.
 * 여러 도메인이 공통으로 쓰는 것들(DB/Redis/외부시세/환율/인증가드)을 한 번만 등록·export.
 */
@Global()
@Module({
  imports: [JwtModule.register({})],
  providers: [
    PrismaService,
    RedisService,
    RefreshTokenStore,
    PasswordEncoder,
    JwtTokenProvider,
    JwtAuthGuard,
    BinanceMarketClient,
    ExchangeRateAdapter,
    NewsRssClient,
    OpenRouterClient,
    QdrantStore,
  ],
  exports: [
    PrismaService,
    RedisService,
    RefreshTokenStore,
    PasswordEncoder,
    JwtTokenProvider,
    JwtAuthGuard,
    BinanceMarketClient,
    ExchangeRateAdapter,
    NewsRssClient,
    OpenRouterClient,
    QdrantStore,
    JwtModule,
  ],
})
export class CoreModule {}
