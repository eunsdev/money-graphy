import { ApiProperty } from '@nestjs/swagger';
import { Wallet } from '@prisma/client';

/** 지갑(현금 잔액) 응답. */
export class WalletResponse {
  @ApiProperty({ example: 10000000, description: '현금 잔액 (KRW)' })
  balanceKrw: number;

  @ApiProperty({ example: 'KRW' })
  currency: 'KRW';

  constructor(wallet: Wallet) {
    this.balanceKrw = Number(wallet.balance);
    this.currency = 'KRW';
  }
}
