import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { WalletService } from '../service/WalletService';
import { WalletResponse } from '../dto/response/WalletResponse';
import { JwtAuthGuard } from '../../../global/guard/JwtAuthGuard';
import { CurrentUser } from '../../../global/decorator/CurrentUser';

@ApiTags('wallet')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'wallet', version: '1' })
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  /** 내 현금 잔액 (최초 접근 시 시드머니 지급) */
  @Get()
  async getWallet(@CurrentUser() userId: string): Promise<WalletResponse> {
    return new WalletResponse(await this.walletService.getOrCreate(userId));
  }
}
