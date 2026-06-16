import {
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Order, Prisma } from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../../../infrastructure/prisma/PrismaService';
import { BinanceMarketClient } from '../../../infrastructure/external/BinanceMarketClient';
import { MarketService } from '../../market/service/MarketService';
import { BusinessException } from '../../../global/exception/BusinessException';
import { tradingConfig } from '../../../global/config/trading.config';
import { PlaceOrderRequest } from '../dto/request/PlaceOrderRequest';

const QTY_SCALE = 18; // Holding.quantity Decimal(36,18)
const KRW_SCALE = 4; //  KRW Decimal(_,4)
const SETTLE_INTERVAL_MS = 5000; // 지정가 체결 워커 주기

export interface PlaceOrderResult {
  order: Order;
  balanceKrw: number;
}

@Injectable()
export class OrderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderService.name);
  private settleTimer?: ReturnType<typeof setInterval>;
  private settling = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly binance: BinanceMarketClient,
    private readonly market: MarketService,
  ) {}

  /** 지정가 체결 워커 기동 (5초마다 대기 주문 점검). */
  onModuleInit(): void {
    this.settleTimer = setInterval(() => {
      void this.settlePending().catch((e) => this.logger.error(`settlePending: ${e}`));
    }, SETTLE_INTERVAL_MS);
  }

  onModuleDestroy(): void {
    if (this.settleTimer) clearInterval(this.settleTimer);
  }

  /** 서버 권위 KRW 시세 (Binance USDT × 환율). */
  private async priceKrwOf(symbol: string): Promise<Decimal> {
    const priceUsdt = await this.binance.getPriceUsdt(symbol);
    const rate = await this.market.getUsdKrwRate();
    return new Decimal(priceUsdt).mul(rate);
  }

  /** 매수/매도 진입점 — 시장가/지정가 분기. */
  async place(userId: string, req: PlaceOrderRequest): Promise<PlaceOrderResult> {
    if (req.type === 'LIMIT') return this.placeLimit(userId, req);
    return this.placeMarket(userId, req);
  }

  /** 시장가 — 서버가 즉시 시세를 조회해 체결. */
  private async placeMarket(userId: string, req: PlaceOrderRequest): Promise<PlaceOrderResult> {
    const priceKrw = await this.priceKrwOf(req.symbol);
    const qty = new Decimal(req.quantity);
    const amountKrw = priceKrw.mul(qty);

    return this.prisma.$transaction(async (tx) => {
      const wallet = await this.ensureWallet(tx, userId);
      const balance = new Decimal(wallet.balance.toString());
      const holding = await tx.holding.findUnique({
        where: { userId_symbol: { userId, symbol: req.symbol } },
      });

      if (req.side === 'BUY') {
        if (balance.lt(amountKrw)) {
          throw new BusinessException(HttpStatus.BAD_REQUEST, '잔액이 부족합니다.');
        }
        await tx.wallet.update({
          where: { userId },
          data: { balance: balance.minus(amountKrw).toFixed(KRW_SCALE) },
        });
        await this.applyBuyToHolding(tx, userId, req.symbol, qty, priceKrw, amountKrw, holding);
      } else {
        if (!holding) throw new BusinessException(HttpStatus.BAD_REQUEST, '보유하지 않은 코인입니다.');
        const prevQty = new Decimal(holding.quantity.toString());
        if (prevQty.lt(qty)) throw new BusinessException(HttpStatus.BAD_REQUEST, '보유 수량이 부족합니다.');
        await tx.wallet.update({
          where: { userId },
          data: { balance: balance.plus(amountKrw).toFixed(KRW_SCALE) },
        });
        await tx.holding.update({
          where: { userId_symbol: { userId, symbol: req.symbol } },
          data: { quantity: prevQty.minus(qty).toFixed(QTY_SCALE) },
        });
      }

      const order = await tx.order.create({
        data: {
          userId,
          symbol: req.symbol,
          side: req.side,
          type: 'MARKET',
          status: 'FILLED',
          quantity: qty.toFixed(QTY_SCALE),
          price: priceKrw.toFixed(KRW_SCALE),
          amount: amountKrw.toFixed(KRW_SCALE),
          filledAt: new Date(),
        },
      });
      const updated = await tx.wallet.findUniqueOrThrow({ where: { userId } });
      return { order, balanceKrw: Number(updated.balance) };
    });
  }

  /**
   * 지정가 — 자금/수량을 예약하고 PENDING 으로 등록.
   * 등록 직후 한 번 체결을 시도(이미 조건 충족 시 즉시 체결).
   */
  private async placeLimit(userId: string, req: PlaceOrderRequest): Promise<PlaceOrderResult> {
    const limitKrw = new Decimal(req.limitPriceKrw ?? 0);
    if (limitKrw.lte(0)) throw new BusinessException(HttpStatus.BAD_REQUEST, '지정가를 입력해 주세요.');
    const qty = new Decimal(req.quantity);
    const reserveKrw = limitKrw.mul(qty);

    const orderId = await this.prisma.$transaction(async (tx) => {
      const wallet = await this.ensureWallet(tx, userId);
      const balance = new Decimal(wallet.balance.toString());

      if (req.side === 'BUY') {
        // 매수: 지정가×수량 만큼 현금을 예약(차감).
        if (balance.lt(reserveKrw)) {
          throw new BusinessException(HttpStatus.BAD_REQUEST, '잔액이 부족합니다.');
        }
        await tx.wallet.update({
          where: { userId },
          data: { balance: balance.minus(reserveKrw).toFixed(KRW_SCALE) },
        });
      } else {
        // 매도: 수량을 예약(보유에서 차감).
        const holding = await tx.holding.findUnique({
          where: { userId_symbol: { userId, symbol: req.symbol } },
        });
        if (!holding) throw new BusinessException(HttpStatus.BAD_REQUEST, '보유하지 않은 코인입니다.');
        const prevQty = new Decimal(holding.quantity.toString());
        if (prevQty.lt(qty)) throw new BusinessException(HttpStatus.BAD_REQUEST, '보유 수량이 부족합니다.');
        await tx.holding.update({
          where: { userId_symbol: { userId, symbol: req.symbol } },
          data: { quantity: prevQty.minus(qty).toFixed(QTY_SCALE) },
        });
      }

      const order = await tx.order.create({
        data: {
          userId,
          symbol: req.symbol,
          side: req.side,
          type: 'LIMIT',
          status: 'PENDING',
          quantity: qty.toFixed(QTY_SCALE),
          limitPrice: limitKrw.toFixed(KRW_SCALE),
        },
      });
      return order.id;
    });

    // 등록 직후 즉시 체결 시도 (조건 충족 시 바로 FILLED).
    await this.settlePending([orderId]).catch((e) => this.logger.error(`settle on place: ${e}`));

    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    return { order, balanceKrw: Number(wallet?.balance ?? 0) };
  }

  /**
   * 대기(PENDING) 지정가 주문 체결.
   * BUY 는 시세 ≤ 지정가, SELL 은 시세 ≥ 지정가 일 때 지정가로 체결한다.
   */
  async settlePending(orderIds?: string[]): Promise<void> {
    if (this.settling && !orderIds) return; // 워커 중복 실행 방지
    if (!orderIds) this.settling = true;
    try {
      const pending = await this.prisma.order.findMany({
        where: { status: 'PENDING', ...(orderIds ? { id: { in: orderIds } } : {}) },
      });
      if (pending.length === 0) return;

      // 심볼별 현재 KRW 시세를 1회씩 조회.
      const symbols = [...new Set(pending.map((o) => o.symbol))];
      const prices = new Map<string, Decimal>();
      for (const s of symbols) {
        try {
          prices.set(s, await this.priceKrwOf(s));
        } catch (e) {
          this.logger.warn(`price ${s}: ${e}`);
        }
      }

      for (const order of pending) {
        const market = prices.get(order.symbol);
        if (!market || !order.limitPrice) continue;
        const limit = new Decimal(order.limitPrice.toString());
        const eligible =
          order.side === 'BUY' ? market.lte(limit) : market.gte(limit);
        if (!eligible) continue;
        await this.fillLimit(order.id, market).catch((e) =>
          this.logger.error(`fillLimit ${order.id}: ${e}`),
        );
      }
    } finally {
      if (!orderIds) this.settling = false;
    }
  }

  /**
   * 단일 지정가 주문 체결 (예약은 이미 잡혀 있음).
   * 실제 거래소처럼 "지정가보다 유리하면 유리한 가격에" 체결한다.
   * - BUY  체결가 = min(시세, 지정가) → 예약(지정가)과의 차액은 환불.
   * - SELL 체결가 = max(시세, 지정가).
   */
  private async fillLimit(orderId: string, marketKrw: Decimal): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order || order.status !== 'PENDING' || !order.limitPrice) return; // 이미 처리됨
      const limit = new Decimal(order.limitPrice.toString());
      const qty = new Decimal(order.quantity.toString());
      const { userId, symbol } = order;

      if (order.side === 'BUY') {
        const execPrice = Decimal.min(marketKrw, limit);
        const execAmount = execPrice.mul(qty);
        const refund = limit.minus(execPrice).mul(qty); // 예약(지정가) - 실체결 차액
        // 현금은 예약 시 차감됨 → 보유 증가 + 차액 환불.
        const holding = await tx.holding.findUnique({
          where: { userId_symbol: { userId, symbol } },
        });
        await this.applyBuyToHolding(tx, userId, symbol, qty, execPrice, execAmount, holding);
        if (refund.gt(0)) {
          const wallet = await this.ensureWallet(tx, userId);
          await tx.wallet.update({
            where: { userId },
            data: { balance: new Decimal(wallet.balance.toString()).plus(refund).toFixed(KRW_SCALE) },
          });
        }
        await tx.order.update({
          where: { id: orderId },
          data: {
            status: 'FILLED',
            price: execPrice.toFixed(KRW_SCALE),
            amount: execAmount.toFixed(KRW_SCALE),
            filledAt: new Date(),
          },
        });
      } else {
        const execPrice = Decimal.max(marketKrw, limit);
        const execAmount = execPrice.mul(qty);
        // 수량은 예약 시 차감됨 → 현금만 증가.
        const wallet = await this.ensureWallet(tx, userId);
        await tx.wallet.update({
          where: { userId },
          data: { balance: new Decimal(wallet.balance.toString()).plus(execAmount).toFixed(KRW_SCALE) },
        });
        await tx.order.update({
          where: { id: orderId },
          data: {
            status: 'FILLED',
            price: execPrice.toFixed(KRW_SCALE),
            amount: execAmount.toFixed(KRW_SCALE),
            filledAt: new Date(),
          },
        });
      }
    });
  }

  /** 대기(PENDING) 지정가 주문 취소 — 예약 환불. */
  async cancel(userId: string, orderId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order || order.userId !== userId) {
        throw new BusinessException(HttpStatus.NOT_FOUND, '주문을 찾을 수 없습니다.');
      }
      if (order.status !== 'PENDING') {
        throw new BusinessException(HttpStatus.BAD_REQUEST, '대기 중인 주문만 취소할 수 있습니다.');
      }
      const qty = new Decimal(order.quantity.toString());
      const limit = new Decimal((order.limitPrice ?? 0).toString());

      if (order.side === 'BUY') {
        const wallet = await this.ensureWallet(tx, userId);
        const refund = limit.mul(qty);
        await tx.wallet.update({
          where: { userId },
          data: { balance: new Decimal(wallet.balance.toString()).plus(refund).toFixed(KRW_SCALE) },
        });
      } else {
        // 예약했던 수량을 보유로 복원.
        const holding = await tx.holding.findUnique({
          where: { userId_symbol: { userId, symbol: order.symbol } },
        });
        if (holding) {
          await tx.holding.update({
            where: { userId_symbol: { userId, symbol: order.symbol } },
            data: { quantity: new Decimal(holding.quantity.toString()).plus(qty).toFixed(QTY_SCALE) },
          });
        } else {
          await tx.holding.create({
            data: {
              userId,
              symbol: order.symbol,
              quantity: qty.toFixed(QTY_SCALE),
              avgBuyPrice: limit.toFixed(KRW_SCALE),
            },
          });
        }
      }

      await tx.order.update({ where: { id: orderId }, data: { status: 'CANCELLED' } });
    });
  }

  /** 최근 주문 내역 (대기·체결·취소 포함, 최대 50건). */
  async list(userId: string): Promise<Order[]> {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  // --- helpers ---

  private async ensureWallet(tx: Prisma.TransactionClient, userId: string) {
    const wallet = await tx.wallet.findUnique({ where: { userId } });
    if (wallet) return wallet;
    return tx.wallet.create({ data: { userId, balance: tradingConfig.seedBalanceKrw } });
  }

  /** 매수 체결분을 보유에 반영(신규 생성 또는 평단 가중평균 갱신). */
  private async applyBuyToHolding(
    tx: Prisma.TransactionClient,
    userId: string,
    symbol: string,
    qty: Decimal,
    priceKrw: Decimal,
    amountKrw: Decimal,
    holding: { quantity: Prisma.Decimal; avgBuyPrice: Prisma.Decimal } | null,
  ): Promise<void> {
    if (holding) {
      const prevQty = new Decimal(holding.quantity.toString());
      const prevAvg = new Decimal(holding.avgBuyPrice.toString());
      const newQty = prevQty.plus(qty);
      const newAvg = prevQty.mul(prevAvg).plus(amountKrw).div(newQty);
      await tx.holding.update({
        where: { userId_symbol: { userId, symbol } },
        data: { quantity: newQty.toFixed(QTY_SCALE), avgBuyPrice: newAvg.toFixed(KRW_SCALE) },
      });
    } else {
      await tx.holding.create({
        data: {
          userId,
          symbol,
          quantity: qty.toFixed(QTY_SCALE),
          avgBuyPrice: priceKrw.toFixed(KRW_SCALE),
        },
      });
    }
  }
}
