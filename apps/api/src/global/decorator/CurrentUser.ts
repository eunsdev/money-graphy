import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * JwtAuthGuard 가 주입한 인증 사용자 ID 를 꺼내는 파라미터 데코레이터.
 *
 *   @Get('me')
 *   me(@CurrentUser() userId: string) { ... }
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest();
    return request.user?.userId;
  },
);
