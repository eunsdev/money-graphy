/** auth 도메인 공유 타입 — 네이버 OAuth 로그인. (Figma 25-33) */

export interface NaverSigninRequest {
  /** 네이버 OAuth 인가 코드 */
  code: string;
  state: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  /** access token 만료까지의 초 */
  expiresIn: number;
}
