import { ApiProperty } from '@nestjs/swagger';
import { IssuedTokens } from '../../../../infrastructure/auth/JwtTokenProvider';

/**
 * 로그인/재발급 성공 시 반환되는 토큰 묶음.
 * (libs/shared-types 의 AuthTokenResponse 와 형태를 맞춘다.)
 */
export class AuthTokenResponse {
  @ApiProperty({ description: 'JWT access token' })
  accessToken: string;

  @ApiProperty({ description: 'JWT refresh token' })
  refreshToken: string;

  @ApiProperty({ example: 'Bearer', enum: ['Bearer'] })
  tokenType: 'Bearer';

  @ApiProperty({ example: 3600, description: 'access token 만료까지 남은 초' })
  expiresIn: number;

  constructor(tokens: IssuedTokens) {
    this.accessToken = tokens.accessToken;
    this.refreshToken = tokens.refreshToken;
    this.tokenType = 'Bearer';
    this.expiresIn = tokens.expiresIn;
  }
}
