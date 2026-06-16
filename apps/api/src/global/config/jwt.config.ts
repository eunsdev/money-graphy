/**
 * JWT 설정. 환경변수 우선, 없으면 개발용 기본값.
 * ⚠️ 운영 환경에서는 반드시 JWT_ACCESS_SECRET / JWT_REFRESH_SECRET 를 주입한다.
 */
export const jwtConfig = {
  accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me',
  refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me',

  // 토큰 만료 (초 단위) — jsonwebtoken expiresIn 에 숫자로 전달한다.
  accessExpiresInSeconds: Number(process.env.JWT_ACCESS_EXPIRES_IN_SECONDS ?? 60 * 60), // 1h
  refreshExpiresInSeconds: Number(
    process.env.JWT_REFRESH_EXPIRES_IN_SECONDS ?? 60 * 60 * 24 * 14, // 14d
  ),
} as const;

/** 토큰 종류 — access / refresh 를 payload.type 으로 구분한다. */
export type TokenType = 'access' | 'refresh';

export interface JwtPayload {
  /** 사용자 ID */
  sub: string;
  type: TokenType;
  /** 토큰 고유 식별자 — 같은 초에 발급돼도 토큰이 유일하도록 보장(rotation 핵심). */
  jti: string;
}
