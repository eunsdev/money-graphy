import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

interface QaTurn {
  role: 'USER' | 'ASSISTANT';
  content: string;
}

/** 문제별 Q&A 요청. POST /api/v1/quiz/:id/ask */
export class AskQuizRequest {
  @ApiProperty({ example: '왜 2번이 정답이야?' })
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  question!: string;

  @ApiProperty({ required: false, description: '이전 대화(멀티턴용)' })
  @IsOptional()
  @IsArray()
  history?: QaTurn[];
}
