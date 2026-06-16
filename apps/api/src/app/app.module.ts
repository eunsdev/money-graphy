import { Module } from '@nestjs/common';
import { CoreModule } from '../global/core.module';
import { AuthModule } from '../domain/auth/auth.module';
import { MarketModule } from '../domain/market/market.module';
import { WalletModule } from '../domain/wallet/wallet.module';
import { HoldingModule } from '../domain/holding/holding.module';
import { OrderModule } from '../domain/order/order.module';
import { NewsModule } from '../domain/news/news.module';
import { QuizModule } from '../domain/quiz/quiz.module';
import { RewardModule } from '../domain/reward/reward.module';
import { ChatModule } from '../domain/chat/chat.module';

/** 루트 모듈 — 전역 인프라(CoreModule) + 도메인 모듈 조립. */
@Module({
  imports: [
    CoreModule,
    AuthModule,
    MarketModule,
    WalletModule,
    HoldingModule,
    OrderModule,
    NewsModule,
    QuizModule,
    RewardModule,
    ChatModule,
  ],
})
export class AppModule {}
