import { Module } from '@nestjs/common';
import { HoldingController } from './controller/HoldingController';
import { HoldingService } from './service/HoldingService';

@Module({
  controllers: [HoldingController],
  providers: [HoldingService],
  exports: [HoldingService],
})
export class HoldingModule {}
