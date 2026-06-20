import { Module } from '@nestjs/common';
import { RewardController } from './controller/RewardController';
import { RewardService } from './service/RewardService';

// PrismaService, JwtAuthGuard 는 전역 CoreModule 제공.
@Module({
  controllers: [RewardController],
  providers: [RewardService],
  exports: [RewardService], // QuizModule 에서 퀴즈 정답 적립에 사용
})
export class RewardModule {}
