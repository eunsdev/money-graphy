import { Injectable } from '@nestjs/common';
import { Wallet } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/PrismaService';
import { tradingConfig } from '../../../global/config/trading.config';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  /** 지갑 조회. 없으면 시드머니로 생성. */
  async getOrCreate(userId: string): Promise<Wallet> {
    const existing = await this.prisma.wallet.findUnique({ where: { userId } });
    if (existing) return existing;
    return this.prisma.wallet.create({
      data: { userId, balance: tradingConfig.seedBalanceKrw },
    });
  }
}
