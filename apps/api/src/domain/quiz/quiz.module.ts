import { Module } from '@nestjs/common';
import { QuizController } from './controller/QuizController';
import { QuizService } from './service/QuizService';
import { RewardModule } from '../reward/reward.module';

// RedisService, OpenRouterClient 는 전역 CoreModule 제공. 리워드는 RewardModule.
@Module({
  imports: [RewardModule],
  controllers: [QuizController],
  providers: [QuizService],
})
export class QuizModule {}
