import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { JwtTokenProvider } from '../../infrastructure/auth/JwtTokenProvider';
import { BusinessException } from '../exception/BusinessException';

/**
 * Authorization: Bearer <accessToken> 헤더를 검증하는 가드.
 * 성공 시 request.user = { userId } 를 주입한다. (CurrentUser 데코레이터로 꺼냄)
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokenProvider: JwtTokenProvider) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers['authorization'];

    if (!header?.startsWith('Bearer ')) {
      throw new BusinessException(HttpStatus.UNAUTHORIZED, '인증 토큰이 필요합니다.');
    }

    const payload = await this.tokenProvider.verifyAccessToken(header.slice('Bearer '.length));
    request.user = { userId: payload.sub };
    return true;
  }
}
