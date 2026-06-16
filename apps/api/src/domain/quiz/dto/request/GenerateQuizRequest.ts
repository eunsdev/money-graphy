import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

/** AI 문제 생성 요청. POST /api/v1/quiz/generate */
export class GenerateQuizRequest {
  @ApiProperty({ example: '주식 투자 기초', description: '문제 주제' })
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  topic!: string;

  @ApiProperty({ enum: ['EASY', 'NORMAL', 'HARD'], example: 'NORMAL' })
  @IsEnum(['EASY', 'NORMAL', 'HARD'])
  difficulty!: 'EASY' | 'NORMAL' | 'HARD';

  @ApiProperty({ example: 5, minimum: 1, maximum: 10 })
  @IsInt()
  @Min(1)
  @Max(10)
  count!: number;
}
