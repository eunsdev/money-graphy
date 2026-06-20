import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../../infrastructure/prisma/PrismaService';
import { tradingConfig } from '../../../global/config/trading.config';
import { rewardConfig } from '../../../global/config/reward.config';

export interface RewardResult {
  earnedKrw: number;
  balanceKrw: number;
}

@Injectable()
export class RewardService {
  constructor(private readonly prisma: PrismaService) {}

  /** 지갑 현금에 즉시 적립 + 내역 기록 (원자적). */
  async credit(
    userId: string,
    amountKrw: number,
    kind: 'QUIZ' | 'READING',
    memo?: string,
  ): Promise<RewardResult> {
    if (amountKrw <= 0) {
      const w = await this.prisma.wallet.findUnique({ where: { userId } });
      return { earnedKrw: 0, balanceKrw: Number(w?.balance ?? 0) };
    }
    return this.prisma.$transaction(async (tx) => {
      const wallet =
        (await tx.wallet.findUnique({ where: { userId } })) ??
        (await tx.wallet.create({ data: { userId, balance: tradingConfig.seedBalanceKrw } }));
      const next = new Decimal(wallet.balance.toString()).plus(amountKrw);
      await tx.wallet.update({ where: { userId }, data: { balance: next.toFixed(4) } });
      await tx.rewardLog.create({
        data: { userId, kind, amount: new Decimal(amountKrw).toFixed(4), memo },
      });
      return { earnedKrw: amountKrw, balanceKrw: Number(next) };
    });
  }

  /** 기사 읽기 시간만큼 적립 (분당 + 하루 상한). */
  async earnReading(userId: string, seconds: number): Promise<RewardResult> {
    const secs = Math.min(Math.max(Math.floor(seconds) || 0, 0), rewardConfig.readingMaxSecondsPerCall);
    if (secs < rewardConfig.readingMinSeconds) {
      const w = await this.prisma.wallet.findUnique({ where: { userId } });
      return { earnedKrw: 0, balanceKrw: Number(w?.balance ?? 0) };
    }
    let amount = Math.round((secs / 60) * rewardConfig.readingPerMinuteKrw);

    // 오늘 READING 적립 합계 → 하루 상한 적용
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const todays = await this.prisma.rewardLog.findMany({
      where: { userId, kind: 'READING', createdAt: { gte: start } },
      select: { amount: true },
    });
    const earnedToday = todays.reduce((s, r) => s + Number(r.amount), 0);
    const remaining = rewardConfig.readingDailyCapKrw - earnedToday;
    amount = Math.min(amount, Math.max(0, remaining));

    return this.credit(userId, amount, 'READING', `${secs}s`);
  }

  /** 적립 요약 + 최근 내역. */
  async summary(userId: string) {
    const logs = await this.prisma.rewardLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    const all = await this.prisma.rewardLog.aggregate({
      where: { userId },
      _sum: { amount: true },
    });
    return {
      totalEarnedKrw: Number(all._sum.amount ?? 0),
      logs: logs.map((l) => ({
        id: l.id,
        kind: l.kind as 'QUIZ' | 'READING',
        amountKrw: Number(l.amount),
        memo: l.memo ?? null,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  }
}
