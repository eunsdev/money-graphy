import { Module } from '@nestjs/common';
import { WalletController } from './controller/WalletController';
import { WalletService } from './service/WalletService';

// PrismaService, JwtAuthGuard 는 전역 CoreModule 에서 제공.
@Module({
  controllers: [WalletController],
  providers: [WalletService],
  exports: [WalletService],
})
export class WalletModule {}
