import { Module } from '@nestjs/common';
import { AuthController } from './controller/AuthController';
import { AuthService } from './service/AuthService';
import { USER_REPOSITORY } from './repository/UserRepository';
import { PrismaUserRepository } from '../../infrastructure/persistence/PrismaUserRepository';

// 공통 인프라/보안(PasswordEncoder, JwtTokenProvider, RefreshTokenStore, PrismaService,
// JwtAuthGuard 등)은 전역 CoreModule 에서 제공된다.
@Module({
  controllers: [AuthController],
  providers: [AuthService, { provide: USER_REPOSITORY, useClass: PrismaUserRepository }],
})
export class AuthModule {}
