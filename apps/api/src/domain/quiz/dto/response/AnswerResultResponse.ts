import { ApiProperty } from '@nestjs/swagger';
import { AnswerResult } from '../../service/QuizService';

/** 채점 결과 (정답·해설·정답률 노출). */
export class AnswerResultResponse {
  @ApiProperty()
  correct: boolean;

  @ApiProperty({ description: '정답 보기 인덱스' })
  answerIndex: number;

  @ApiProperty()
  explanation: string;

  @ApiProperty({ example: 62, description: '전체 정답률(%)' })
  correctRate: number;

  @ApiProperty({ example: 1000, description: '이번 풀이로 적립된 크레딧(KRW). 재풀이면 0' })
  rewardKrw: number;

  @ApiProperty({ example: 10001000, description: '적립 후 지갑 잔액(KRW)' })
  balanceKrw: number;

  @ApiProperty({ description: '이전에 이미 푼 문제였는지(중복 보상 없음)' })
  alreadySolved: boolean;

  constructor(r: AnswerResult) {
    this.correct = r.correct;
    this.answerIndex = r.answerIndex;
    this.explanation = r.explanation;
    this.correctRate = r.correctRate;
    this.rewardKrw = r.rewardKrw;
    this.balanceKrw = r.balanceKrw;
    this.alreadySolved = r.alreadySolved;
  }
}
