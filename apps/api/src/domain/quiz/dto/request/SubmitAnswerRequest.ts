import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

/** 퀴즈 정답 제출. POST /api/v1/quiz/:id/answer */
export class SubmitAnswerRequest {
  @ApiProperty({ example: 0, description: '선택한 보기 인덱스(0-base)' })
  @IsInt()
  @Min(0)
  choice!: number;
}
