import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

/** 기사 읽기 적립 요청. */
export class ReadingRewardRequest {
  @ApiProperty({ example: 120, description: '기사 화면 체류 시간(초)' })
  @IsInt()
  @Min(0)
  @Max(86_400)
  seconds!: number;
}
