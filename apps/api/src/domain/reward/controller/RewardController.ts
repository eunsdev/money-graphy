import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RewardService } from '../service/RewardService';
import { ReadingRewardRequest } from '../dto/request/ReadingRewardRequest';
import { JwtAuthGuard } from '../../../global/guard/JwtAuthGuard';
import { CurrentUser } from '../../../global/decorator/CurrentUser';

@ApiTags('reward')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'rewards', version: '1' })
export class RewardController {
  constructor(private readonly rewardService: RewardService) {}

  /** 기사 읽은 시간만큼 크레딧(현금) 적립 */
  @Post('reading')
  @HttpCode(HttpStatus.OK)
  async reading(@CurrentUser() userId: string, @Body() body: ReadingRewardRequest) {
    return this.rewardService.earnReading(userId, body.seconds);
  }

  /** 적립 요약 + 최근 내역 */
  @Get('summary')
  async summary(@CurrentUser() userId: string) {
    return this.rewardService.summary(userId);
  }
}
