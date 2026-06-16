import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { BusinessException } from '../../../global/exception/BusinessException';
import { jwtConfig } from '../../../global/config/jwt.config';
import { PasswordEncoder } from '../../../infrastructure/auth/PasswordEncoder';
import { JwtTokenProvider } from '../../../infrastructure/auth/JwtTokenProvider';
import { RefreshTokenStore } from '../../../infrastructure/redis/RefreshTokenStore';
import { USER_REPOSITORY, type UserRepository } from '../repository/UserRepository';
import { UserEntity } from '../entity/UserEntity';
import { UserSignupRequest } from '../dto/request/UserSignupRequest';
import { UserSigninRequest } from '../dto/request/UserSigninRequest';
import { TokenReissueRequest } from '../dto/request/TokenReissueRequest';
import { AuthTokenResponse } from '../dto/response/AuthTokenResponse';
import { UserResponse } from '../dto/response/UserResponse';

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly passwordEncoder: PasswordEncoder,
    private readonly tokenProvider: JwtTokenProvider,
    private readonly refreshTokenStore: RefreshTokenStore,
  ) {}

  /** 회원가입. 이메일 중복 시 409. */
  async signup(request: UserSignupRequest): Promise<UserResponse> {
    if (await this.users.existsByEmail(request.email)) {
      throw new BusinessException(HttpStatus.CONFLICT, '이미 가입된 이메일입니다.');
    }
    const passwordHash = await this.passwordEncoder.hash(request.password);
    const user = await this.users.save(UserEntity.create(request.email, passwordHash, request.name));
    return new UserResponse(user);
  }

  /** 로그인. 이메일/비밀번호 불일치 시 401. 발급한 refresh 토큰을 Redis 에 저장. */
  async signin(request: UserSigninRequest): Promise<AuthTokenResponse> {
    const user = await this.users.findByEmail(request.email);
    if (!user || !(await this.passwordEncoder.matches(request.password, user.passwordHash))) {
      throw new BusinessException(HttpStatus.UNAUTHORIZED, '이메일 또는 비밀번호가 올바르지 않습니다.');
    }
    return this.issueAndStore(user.id);
  }

  /**
   * refresh 토큰으로 토큰 재발급(rotation).
   * JWT 서명 검증 + Redis 저장값과 일치 검사 → 회수된 토큰 재사용 차단.
   */
  async reissue(request: TokenReissueRequest): Promise<AuthTokenResponse> {
    const payload = await this.tokenProvider.verifyRefreshToken(request.refreshToken);

    if (!(await this.refreshTokenStore.matches(payload.sub, request.refreshToken))) {
      throw new BusinessException(HttpStatus.UNAUTHORIZED, '이미 사용되었거나 만료된 refresh 토큰입니다.');
    }

    const user = await this.users.findById(payload.sub);
    if (!user) {
      throw new BusinessException(HttpStatus.UNAUTHORIZED, '존재하지 않는 사용자입니다.');
    }
    return this.issueAndStore(user.id);
  }

  /** 로그아웃. Redis 의 refresh 토큰을 삭제해 재발급을 차단한다. */
  async logout(userId: string): Promise<void> {
    await this.refreshTokenStore.delete(userId);
  }

  /** 인증된 사용자 본인 정보. */
  async me(userId: string): Promise<UserResponse> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new BusinessException(HttpStatus.NOT_FOUND, '사용자를 찾을 수 없습니다.');
    }
    return new UserResponse(user);
  }

  /** 토큰 발급 + refresh 토큰 Redis 저장(TTL = refresh 만료). */
  private async issueAndStore(userId: string): Promise<AuthTokenResponse> {
    const tokens = await this.tokenProvider.issueTokens(userId);
    await this.refreshTokenStore.save(userId, tokens.refreshToken, jwtConfig.refreshExpiresInSeconds);
    return new AuthTokenResponse(tokens);
  }
}
