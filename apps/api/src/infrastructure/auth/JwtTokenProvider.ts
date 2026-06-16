import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { HttpStatus } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { jwtConfig, JwtPayload, TokenType } from '../../global/config/jwt.config';
import { BusinessException } from '../../global/exception/BusinessException';

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  /** access token 만료까지 남은 초 */
  expiresIn: number;
}

/**
 * access / refresh JWT 발급·검증.
 * access 와 refresh 는 서로 다른 secret 으로 서명하며, payload.type 으로 용도를 구분한다.
 */
@Injectable()
export class JwtTokenProvider {
  constructor(private readonly jwt: JwtService) {}

  async issueTokens(userId: string): Promise<IssuedTokens> {
    const accessToken = await this.jwt.signAsync(
      { sub: userId, type: 'access' satisfies TokenType, jti: randomUUID() },
      { secret: jwtConfig.accessSecret, expiresIn: jwtConfig.accessExpiresInSeconds },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: userId, type: 'refresh' satisfies TokenType, jti: randomUUID() },
      { secret: jwtConfig.refreshSecret, expiresIn: jwtConfig.refreshExpiresInSeconds },
    );
    return { accessToken, refreshToken, expiresIn: jwtConfig.accessExpiresInSeconds };
  }

  /** access token 검증 — 실패 시 401. */
  verifyAccessToken(token: string): Promise<JwtPayload> {
    return this.verify(token, jwtConfig.accessSecret, 'access');
  }

  /** refresh token 검증 — 실패 시 401. */
  verifyRefreshToken(token: string): Promise<JwtPayload> {
    return this.verify(token, jwtConfig.refreshSecret, 'refresh');
  }

  private async verify(token: string, secret: string, expected: TokenType): Promise<JwtPayload> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token, { secret });
    } catch {
      throw new BusinessException(HttpStatus.UNAUTHORIZED, '유효하지 않거나 만료된 토큰입니다.');
    }
    if (payload.type !== expected) {
      throw new BusinessException(HttpStatus.UNAUTHORIZED, '토큰 종류가 올바르지 않습니다.');
    }
    return payload;
  }
}
