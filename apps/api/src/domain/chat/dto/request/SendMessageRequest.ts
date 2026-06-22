import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

/** 챗봇 질문 전송. POST /chat/session/:id/message */
export class SendMessageRequest {
  @ApiProperty({ example: '금리가 오르면 주식은 어떻게 되나요?' })
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  content!: string;
}
