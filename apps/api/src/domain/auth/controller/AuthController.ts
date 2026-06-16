import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from '../service/AuthService';
import { UserSignupRequest } from '../dto/request/UserSignupRequest';
import { UserSigninRequest } from '../dto/request/UserSigninRequest';
import { TokenReissueRequest } from '../dto/request/TokenReissueRequest';
import { AuthTokenResponse } from '../dto/response/AuthTokenResponse';
import { UserResponse } from '../dto/response/UserResponse';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../global/guard/JwtAuthGuard';
import { CurrentUser } from '../../../global/decorator/CurrentUser';

/**
 * auth 도메인 → version '1' → /api/v1/auth
 * (신규 도메인은 v1 에서 시작. 라우트 문자열에 v1 을 직접 박지 않고 version 옵션으로 표현한다.)
 */
@ApiTags('auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** 회원가입 → 201 */
  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  signup(@Body() request: UserSignupRequest): Promise<UserResponse> {
    return this.authService.signup(request);
  }

  /** 로그인 → 200, access/refresh 토큰 발급 */
  @Post('signin')
  @HttpCode(HttpStatus.OK)
  signin(@Body() request: UserSigninRequest): Promise<AuthTokenResponse> {
    return this.authService.signin(request);
  }

  /** 토큰 재발급 → 200 */
  @Post('reissue')
  @HttpCode(HttpStatus.OK)
  reissue(@Body() request: TokenReissueRequest): Promise<AuthTokenResponse> {
    return this.authService.reissue(request);
  }

  /** 로그아웃 → 200 (access token 필요). Redis 의 refresh 토큰 폐기 */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard)
  logout(@CurrentUser() userId: string): Promise<void> {
    return this.authService.logout(userId);
  }

  /** 내 정보 → 200 (access token 필요) */
  @Get('me')
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() userId: string): Promise<UserResponse> {
    return this.authService.me(userId);
  }
}
