import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

/** 토큰 재발급 요청. POST /api/v1/auth/reissue */
export class TokenReissueRequest {
  @ApiProperty({ description: 'signin 으로 발급받은 refresh 토큰' })
  @IsString()
  @MinLength(1, { message: 'refreshToken 이 필요합니다.' })
  refreshToken!: string;
}
