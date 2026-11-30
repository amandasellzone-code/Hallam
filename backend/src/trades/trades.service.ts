import { Injectable, NotFoundException, BadRequestException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { UserTrade } from '../entities/trade.entity';
import { User } from '../entities/user.entity';
import { Transaction } from '../entities/transaction.entity';
import { Notification } from '../entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { MINIMUM_WORKING_BALANCE, getVehicleVipRuleFromProgram, normalizeProfitPolicy } from '../common/vehicle-program';
import { AssignedVehicleOrder } from '../entities/assigned-vehicle-order.entity';
import { DailyScoreService } from '../daily-score/daily-score.service';
import { KycDoc } from '../entities/kyc.entity';
import {
  getBusinessDateKey,
  getBusinessTimeZone,
  getKycResidenceCountry,
} from '../common/business-time';
import { PlatformSettings } from '../entities/platform-settings.entity';
import { calculateCampaign, money, projectCampaignSequence } from '../common/campaign-calculation';

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

@Injectable()
export class TradesService {
  constructor(
    @InjectRepository(UserTrade) private tradeRepo: Repository<UserTrade>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Transaction) private txRepo: Repository<Transaction>,
    @InjectRepository(AssignedVehicleOrder) private assignedOrderRepo: Repository<AssignedVehicleOrder>,
    @InjectRepository(Notification) private notifRepo: Repository<Notification>,
    private notificationsService: NotificationsService,
    private dailyScoreService?: DailyScoreService,
    @Optional() @InjectRepository(KycDoc) private kycRepo?: Repository<KycDoc>,
    @Optional() @InjectRepository(PlatformSettings) private platformRepo?: Repository<PlatformSettings>,
  ) {}

  async findByUser(userId: string) {
    const lastReset = typeof (this.notifRepo as any)?.findOne === 'function'
      ? await this.notifRepo.findOne({
          where: { userId, title: In(['Review sequence reset', 'VIP status changed']) },
          order: { createdAt: 'DESC' },
        })
      : null;

    const query = this.tradeRepo
      .createQueryBuilder('trade')
      .where('trade."userId" = :userId', { userId })
      .andWhere('trade.status != :cancelled', { cancelled: 'cancelled' });

    if (lastReset?.createdAt) {
      if (lastReset.title === 'VIP status changed') {
        query.andWhere('trade."createdAt" >= :lastResetAt', { lastResetAt: lastReset.createdAt });
      } else {
        query.andWhere(
          '(trade."createdAt" >= :lastResetAt OR trade.status IN (:...openStatuses))',
          {
            lastResetAt: lastReset.createdAt,
            openStatuses: ['buying', 'ready_to_fulfill', 'payment_pending'],
          },
        );
      }
    }

    const trades = await query.orderBy('trade."createdAt"', 'DESC').getMany();
    const activeAssignedOrders = await this.assignedOrderRepo.find({
      where: { userId, status: 'active' },
    });

    return trades.map((trade) => {
      const assignedOrder = activeAssignedOrders.find((order) => {
        const metadata = order.metadata || {};
        return metadata.tradeId === trade.id || trade.tradeId === order.id;
      });
      if (!assignedOrder) return trade;
      const metadata = assignedOrder.metadata || {};
      const requiresBalanceClear = Number(assignedOrder.projectedNegativeBalance) > 0 || Number(metadata.balanceAfterBuy || 0) < 0;
      return {
        ...trade,
        assignedOrderId: assignedOrder.id,
        sequencePosition: assignedOrder.sequencePosition,
        requiresBalanceClear,
        minimumFulfillBalance: requiresBalanceClear ? Number(trade.totalCost) || Number(metadata.orderPrice || 0) || 0 : 0,
        frozenBalance: Number(metadata.balanceBeforeBuy || metadata.currentBalance || 0) || 0,
        projectedNegativeBalance: Number(assignedOrder.projectedNegativeBalance) || 0,
        priorityListing: Boolean(metadata.priorityListing || requiresBalanceClear),
        profitMultiplier: Number(metadata.profitMultiplier) || (requiresBalanceClear ? 5 : 1),
        baseNetProfit: Number(metadata.baseNetProfit) || 0,
      };
    });
  }

  async findAll() {
    return this.tradeRepo.find({ order: { createdAt: 'DESC' } });
  }

  async previewSequence(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const settings = this.platformRepo ? await this.platformRepo.findOne({ where: { id: 'default' } }) : null;
    const vipLevel = Number(user.vipLevel) || 0;
    const rule = getVehicleVipRuleFromProgram(vipLevel, settings?.settings?.vipLevels);
    const assignedOrders = await this.assignedOrderRepo.find({
      where: { userId, status: In(['pending', 'active']) },
      order: { sequencePosition: 'ASC', createdAt: 'ASC' },
    });
    const activeTrade = await this.tradeRepo.findOne({
      where: { userId, status: In(['buying', 'payment_pending']) },
      order: { createdAt: 'DESC' },
    });
    return projectCampaignSequence({
      balance: Number(user.balance) || 0,
      completed: Number(user.currentSequenceCompleted) || 0,
      sequenceTotal: rule.sequenceSize,
      userId,
      sequenceNumber: Math.max(1, Number(user.currentSequenceNumber) || 1),
      date: new Date().toISOString().slice(0, 10),
      vipLevel,
      rule,
      policy: normalizeProfitPolicy(settings?.settings?.profitPolicy),
      assignedOrders,
      activeTrade,
    });
  }

  async findAssignedOrdersByUser(userId: string) {
    return this.assignedOrderRepo.find({
      where: { userId },
      order: { sequencePosition: 'ASC', createdAt: 'ASC' },
    });
  }

  async buy(userId: string, dto: { tradeId: string; assignedOrderId?: string; title: string; category: string; supplierName: string; supplierCountry: string; lots: number; lotSize: number; buyPrice: number; sellPrice: number; grossProfit: number; platformFee: number; logisticsFee: number; netProfit: number; totalCost: number; image: string }) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (!user.kycVerified || user.kycStatus !== 'approved') {
      throw new BadRequestException('KYC approval is required before starting promoter campaigns');
    }

    const currentBalance = Number(user.balance) || 0;
    if (currentBalance < 0) {
      throw new BadRequestException('This account has a required balance. Add funds before continuing.');
    }

    const lastReset = typeof (this.notifRepo as any)?.findOne === 'function'
      ? await this.notifRepo.findOne({
          where: { userId, title: In(['Review sequence reset', 'VIP status changed']) },
          order: { createdAt: 'DESC' },
        })
      : null;
    const activeOrder = typeof (this.tradeRepo as any)?.createQueryBuilder === 'function'
      ? await (() => {
          const activeOrderQuery = this.tradeRepo
            .createQueryBuilder('trade')
            .where('trade."userId" = :userId', { userId })
            .andWhere('trade.status IN (:...statuses)', { statuses: ['buying', 'payment_pending'] });
          if (lastReset?.createdAt) {
            if (lastReset.title === 'VIP status changed') {
              activeOrderQuery.andWhere('trade."createdAt" >= :lastResetAt', { lastResetAt: lastReset.createdAt });
            } else {
              activeOrderQuery.andWhere(
                '(trade."createdAt" >= :lastResetAt OR trade.status IN (:...openStatuses))',
                {
                  lastResetAt: lastReset.createdAt,
                  openStatuses: ['buying', 'ready_to_fulfill', 'payment_pending'],
                },
              );
            }
          }
          return activeOrderQuery.orderBy('trade."createdAt"', 'DESC').getOne();
        })()
      : await this.tradeRepo.findOne({
          where: {
            userId,
            status: In(['buying', 'payment_pending']),
          },
          order: { createdAt: 'DESC' },
        });
    if (activeOrder) {
      throw new BadRequestException('Please complete your current campaign before launching another one');
    }

    const sequenceTotal = await this.getSequenceTotalForUser(user);
    const currentCompleted = Math.max(0, Math.min(sequenceTotal, Math.floor(Number(user.currentSequenceCompleted) || 0)));
    const nextSequencePosition = Math.min(sequenceTotal, currentCompleted + 1);

    let assignedOrder: AssignedVehicleOrder | null = null;
    if (dto.assignedOrderId) {
      assignedOrder = await this.assignedOrderRepo.findOne({
        where: { id: dto.assignedOrderId, userId, status: 'pending' },
      });
      if (!assignedOrder) throw new BadRequestException('Reserved campaign not found or already used');
    }

    if (!assignedOrder) {
      assignedOrder = await this.assignedOrderRepo.findOne({
        where: { userId, sequencePosition: nextSequencePosition, status: 'pending' },
        order: { createdAt: 'ASC' },
      });
    }

    if (!assignedOrder && currentBalance < MINIMUM_WORKING_BALANCE) {
      throw new BadRequestException(`A minimum balance of $${MINIMUM_WORKING_BALANCE} is required to start promoter campaigns`);
    }

    const vehiclePrice = money(assignedOrder ? Number(assignedOrder.overridePrice) : Number(dto.totalCost) || 0);
    if (!assignedOrder && currentBalance < vehiclePrice) {
      throw new BadRequestException('Insufficient balance');
    }
    const profitPolicy = await this.getProfitPolicy();
    const { balanceAfterBuy, priorityListing: isPriorityListing, baseProfit, profitMultiplier, profit } =
      calculateCampaign(currentBalance, vehiclePrice, Number(user.vipLevel) || 0, profitPolicy);

    // Deduct balance and persist live sequence state for admin control screens.
    user.balance = balanceAfterBuy;
    user.frozenBalance = (isPriorityListing ? roundMoney(Math.max(currentBalance, 0)) : 0) as any;
    user.currentSequenceTotal = sequenceTotal;
    user.currentSequenceActive = 1;
    user.currentSequenceCompleted = Math.min(Number(user.currentSequenceCompleted) || 0, sequenceTotal);
    user.currentSequenceNumber = Math.max(1, Number(user.currentSequenceNumber) || 1);
    await this.userRepo.save(user);

    const assignedMetadata = assignedOrder?.metadata || {};
    const tradePayload = assignedOrder
      ? {
          ...dto,
          tradeId: assignedOrder.id,
          title: assignedOrder.title,
          category: assignedOrder.category || dto.category,
          supplierName: String(assignedMetadata.supplierName || 'Hallam Station Visibility Center'),
          supplierCountry: String(assignedMetadata.supplierCountry || 'Reserved campaign'),
          image: assignedOrder.image || dto.image || '',
        }
      : dto;

    const trade = this.tradeRepo.create({
      userId,
      ...tradePayload,
      buyPrice: vehiclePrice,
      sellPrice: profit.payout,
      grossProfit: profit.grossProfit,
      platformFee: profit.platformFee,
      logisticsFee: profit.logisticsFee,
      netProfit: profit.netProfit,
      totalCost: vehiclePrice,
      status: 'buying',
    });
    const saved = await this.tradeRepo.save(trade);
    if (assignedOrder) {
      assignedOrder.status = 'active';
      assignedOrder.projectedBalance = balanceAfterBuy;
      assignedOrder.projectedNegativeBalance = money(Math.max(0, -balanceAfterBuy));
      assignedOrder.metadata = {
        ...(assignedOrder.metadata || {}),
        tradeId: saved.id,
        balanceBeforeBuy: currentBalance,
        balanceAfterBuy: Number(user.balance) || 0,
        frozenBalance: Number(user.frozenBalance) || 0,
        orderPrice: vehiclePrice,
        priorityListing: isPriorityListing,
        profitMultiplier,
        baseNetProfit: baseProfit.netProfit,
        priorityNetProfit: profit.netProfit,
        activatedAt: new Date().toISOString(),
      };
      await this.assignedOrderRepo.save(assignedOrder);
    }
    const finalBalance = Number(user.balance) || 0;
    const requiresBalanceClear = finalBalance < 0;
    return {
      ...saved,
      balanceAfter: finalBalance,
      frozenBalance: Number(user.frozenBalance) || 0,
      requiresBalanceClear,
      minimumFulfillBalance: requiresBalanceClear ? vehiclePrice : 0,
      assignedOrderId: assignedOrder?.id,
      sequencePosition: assignedOrder?.sequencePosition,
      priorityListing: isPriorityListing,
      profitMultiplier,
      baseNetProfit: baseProfit.netProfit,
      user: {
        id: user.id,
        balance: finalBalance,
      },
    };
  }

  async fulfill(userId: string, tradeId: string) {
    const trade = await this.tradeRepo.findOne({
      where: { id: tradeId, userId },
    });
    if (!trade) throw new NotFoundException('Trade not found');
    if (trade.status === 'cancelled') {
      throw new BadRequestException('This campaign sequence was reset. Refresh Campaign Center and continue from the latest sequence.');
    }
    if (trade.status === 'payment_approved') {
      throw new BadRequestException('This vehicle promotion has already been completed.');
    }
    if (!['buying', 'payment_pending'].includes(trade.status)) {
      throw new BadRequestException(`This vehicle promotion cannot be completed from status "${trade.status}". Refresh My Orders before continuing.`);
    }
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const currentBalance = Number(user.balance) || 0;
    if (currentBalance < 0) {
      throw new BadRequestException('Please add the required balance before this reserved campaign can be completed');
    }

    const sequenceTotal = await this.getSequenceTotalForUser(user);

    const fulfillment = await this.tradeRepo.manager.transaction(async (manager) => {
      trade.status = 'payment_approved';
      const savedTrade = await manager.save(UserTrade, trade);
      const payout = Number(savedTrade.totalCost) + Number(savedTrade.netProfit);

      await manager.increment(User, { id: userId }, 'balance', payout);
      await manager.increment(User, { id: userId }, 'totalProfit', Number(savedTrade.netProfit));
      await manager.query(`
        update users
        set
          "frozenBalance" = 0,
          "currentSequenceTotal" = case
            when coalesce("currentSequenceTotal", 0) > 1 then "currentSequenceTotal"
            else $2
          end,
          "currentSequenceCompleted" = least(
            case
              when coalesce("currentSequenceTotal", 0) > 1 then "currentSequenceTotal"
              else $2
            end,
            coalesce("currentSequenceCompleted", 0) + 1
          ),
          "currentSequenceActive" = 0,
          "currentSequenceNumber" = greatest(coalesce("currentSequenceNumber", 1), 1)
        where id = $1
      `, [userId, sequenceTotal]);

      const kyc = await manager.getRepository(KycDoc).findOne({
        where: { userId },
        order: { createdAt: 'DESC' },
        select: ['id', 'address'],
      });
      const timeZone = getBusinessTimeZone(getKycResidenceCountry(kyc?.address));
      const todayKey = getBusinessDateKey(new Date(), timeZone);
      const approvedTrades = await manager.find(UserTrade, {
        where: { userId, status: 'payment_approved' },
      });
      const todayProfit = approvedTrades.reduce((sum, approvedTrade) => {
        const completedAt = approvedTrade.updatedAt || approvedTrade.createdAt;
        return getBusinessDateKey(completedAt, timeZone) === todayKey
          ? sum + (Number(approvedTrade.netProfit) || 0)
          : sum;
      }, 0);
      await manager.update(User, { id: userId }, { todayProfit: roundMoney(todayProfit) as any });

      const orderPaymentDetails = {
        tradeId: savedTrade.id,
        opportunityId: savedTrade.tradeId,
        title: savedTrade.title,
        supplierName: savedTrade.supplierName,
        supplierCountry: savedTrade.supplierCountry,
        totalCost: Number(savedTrade.totalCost),
        grossProfit: Number(savedTrade.grossProfit),
        platformFee: Number(savedTrade.platformFee),
        logisticsFee: Number(savedTrade.logisticsFee),
        netProfit: Number(savedTrade.netProfit),
      };

      const existingOrderPayments = await manager.find(Transaction, {
        where: { userId, type: 'demand_payment' },
        order: { createdAt: 'DESC' },
      });
      const existingOrderPayment = existingOrderPayments.find((tx: Transaction) => {
        try {
          return JSON.parse(tx.details || '{}')?.tradeId === savedTrade.id;
        } catch {
          return false;
        }
      });

      let savedTransaction: Transaction;
      if (existingOrderPayment) {
        existingOrderPayment.status = 'approved';
        existingOrderPayment.amount = payout;
        existingOrderPayment.method = existingOrderPayment.method || 'Vehicle promotion completion';
        existingOrderPayment.details = JSON.stringify({
          ...orderPaymentDetails,
          ...(this.parseTransactionDetails(existingOrderPayment.details) || {}),
          approvedInstantlyOnFulfill: true,
        });
        savedTransaction = await manager.save(Transaction, existingOrderPayment);
      } else {
        const tx = manager.create(Transaction, {
          userId,
          type: 'demand_payment',
          amount: payout,
          method: 'Vehicle promotion completion',
          status: 'approved',
          details: JSON.stringify(orderPaymentDetails),
        });
        savedTransaction = await manager.save(Transaction, tx);
      }

      const assignedOrders = await manager.find(AssignedVehicleOrder, {
        where: { userId, status: 'active' },
      });
      const assignedOrder = assignedOrders.find((order: AssignedVehicleOrder) => {
        const metadata = order.metadata || {};
        return metadata.tradeId === savedTrade.id || savedTrade.tradeId === order.id;
      });
      if (assignedOrder) {
        await manager.delete(AssignedVehicleOrder, { id: assignedOrder.id });
      }

      const updatedUser = await manager.findOne(User, {
        where: { id: userId },
        select: ['id', 'balance', 'frozenBalance', 'totalProfit', 'todayProfit', 'currentSequenceCompleted', 'currentSequenceActive', 'currentSequenceTotal', 'currentSequenceNumber'],
      });
      return {
        trade: savedTrade,
        transaction: savedTransaction,
        balanceAfter: roundMoney(Number(updatedUser?.balance) || (Number(user.balance) + payout)),
        frozenBalance: roundMoney(Number(updatedUser?.frozenBalance) || 0),
        totalProfit: roundMoney(Number(updatedUser?.totalProfit) || Number(savedTrade.netProfit)),
        todayProfit: roundMoney(Number(updatedUser?.todayProfit) || Number(savedTrade.netProfit)),
        sequenceCompleted: Number(updatedUser?.currentSequenceCompleted) || 0,
        sequenceActive: Number(updatedUser?.currentSequenceActive) || 0,
        sequenceTotal: Number(updatedUser?.currentSequenceTotal) || sequenceTotal,
        sequenceNumber: Number(updatedUser?.currentSequenceNumber) || 1,
      };
    });
    const saved = fulfillment.trade;
    await this.runSideEffect('daily_score_after_fulfillment', () => this.dailyScoreService?.registerCompletedOrder(userId));

    return {
      ...saved,
      balanceAfter: fulfillment.balanceAfter,
      frozenBalance: fulfillment.frozenBalance,
      totalProfit: fulfillment.totalProfit,
      todayProfit: fulfillment.todayProfit,
      sequenceCompleted: fulfillment.sequenceCompleted,
      sequenceActive: fulfillment.sequenceActive,
      sequenceTotal: fulfillment.sequenceTotal,
      sequenceNumber: fulfillment.sequenceNumber,
    };
  }

  private parseTransactionDetails(details: unknown) {
    if (!details) return {};
    if (typeof details !== 'string') return details as Record<string, any>;
    try {
      return JSON.parse(details);
    } catch {
      return {};
    }
  }

  private async getProfitPolicy() {
    const row = this.platformRepo
      ? await this.platformRepo.findOne({ where: { id: 'default' } })
      : null;
    return normalizeProfitPolicy(row?.settings?.profitPolicy);
  }

  private async getSequenceTotalForUser(user: User) {
    const row = this.platformRepo
      ? await this.platformRepo.findOne({ where: { id: 'default' } })
      : null;
    const rule = getVehicleVipRuleFromProgram(Number(user.vipLevel) || 0, row?.settings?.vipLevels);
    const parsed = Math.floor(Number(rule.sequenceSize));
    const fallback = [10, 15, 20, 25, 35][Number(user.vipLevel) || 0] || 10;
    return Number.isFinite(parsed) && parsed > 1 ? parsed : fallback;
  }

  async approveFulfillment(tradeId: string) {
    const trade = await this.tradeRepo.findOne({ where: { id: tradeId } });
    if (!trade) throw new NotFoundException('Trade not found');
    if (trade.status !== 'payment_pending') {
      throw new BadRequestException('Trade not pending approval');
    }

    // Credit user: investment + net profit
    const payout = Number(trade.totalCost) + Number(trade.netProfit);
    await this.userRepo.increment({ id: trade.userId }, 'balance', payout);
    await this.userRepo.increment({ id: trade.userId }, 'totalProfit', Number(trade.netProfit));
    const tradeUser = await this.userRepo.findOne({ where: { id: trade.userId } });
    const sequenceTotal = tradeUser ? await this.getSequenceTotalForUser(tradeUser) : 10;
    await this.userRepo.query(`
      update users
      set
        "currentSequenceTotal" = case
          when coalesce("currentSequenceTotal", 0) > 1 then "currentSequenceTotal"
          else $2
        end,
        "currentSequenceCompleted" = least(
          case
            when coalesce("currentSequenceTotal", 0) > 1 then "currentSequenceTotal"
            else $2
          end,
          coalesce("currentSequenceCompleted", 0) + 1
        ),
        "currentSequenceActive" = 0,
        "currentSequenceNumber" = greatest(coalesce("currentSequenceNumber", 1), 1)
      where id = $1
    `, [trade.userId, sequenceTotal]);

    trade.status = 'payment_approved';
    const saved = await this.tradeRepo.save(trade);
    const relatedTransactions = await this.txRepo.find({
      where: { userId: trade.userId, type: 'demand_payment' },
      order: { createdAt: 'DESC' },
    });
    const relatedTransaction = relatedTransactions.find((tx) => {
      try {
        return JSON.parse(tx.details || '{}')?.tradeId === trade.id;
      } catch {
        return false;
      }
    });
    if (relatedTransaction && relatedTransaction.status === 'pending') {
      relatedTransaction.status = 'approved';
      await this.txRepo.save(relatedTransaction);
    }
    await this.reconcileTodayProfit(trade.userId);
    await this.runSideEffect('daily_score_after_admin_approval', () => this.dailyScoreService?.registerCompletedOrder(trade.userId));
    await this.runSideEffect('campaign_completion_notification', () => this.notificationsService.create({
      userId: trade.userId,
      type: 'success',
      title: 'Campaign completed',
      message: `${trade.title} result has been credited to your balance.`,
      metadata: { action: 'campaign_completed', tradeId: saved.id, balanceRefresh: true },
    }));
    return saved;
  }

  private async reconcileTodayProfit(userId: string) {
    const kyc = this.kycRepo
      ? await this.kycRepo.findOne({
        where: { userId },
        order: { createdAt: 'DESC' },
        select: ['id', 'address'],
      })
      : null;
    const timeZone = getBusinessTimeZone(getKycResidenceCountry(kyc?.address));
    const todayKey = getBusinessDateKey(new Date(), timeZone);
    const approvedTrades = await this.tradeRepo.find({
      where: { userId, status: 'payment_approved' },
    });
    const todayProfit = approvedTrades.reduce((sum, approvedTrade) => (
      getBusinessDateKey(approvedTrade.updatedAt || approvedTrade.createdAt, timeZone) === todayKey
        ? sum + (Number(approvedTrade.netProfit) || 0)
        : sum
    ), 0);
    await this.userRepo.update({ id: userId }, { todayProfit: roundMoney(todayProfit) as any });
  }

  private async runSideEffect(label: string, effect: () => Promise<unknown> | unknown) {
    try {
      await effect();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[TradesService] ${label} failed after primary operation: ${message}`);
    }
  }
}
