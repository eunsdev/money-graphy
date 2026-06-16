import { Injectable } from '@nestjs/common';
import { Holding } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/PrismaService';

@Injectable()
export class HoldingService {
  constructor(private readonly prisma: PrismaService) {}

  /** 수량이 남아있는 보유 코인 목록. */
  async list(userId: string): Promise<Holding[]> {
    return this.prisma.holding.findMany({
      where: { userId, quantity: { gt: 0 } },
      orderBy: { updatedAt: 'desc' },
    });
  }
}
