import { BadRequestException, ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { UserTrade } from '../entities/trade.entity';
import { Transaction } from '../entities/transaction.entity';
import { Notification } from '../entities/notification.entity';
import { AssignedVehicleOrder } from '../entities/assigned-vehicle-order.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { calculateSalaryProgress, getUnpaidSalaryMilestones, normalizeSalaryMilestones } from '../common/salary-program';
import { DailyScoreService } from '../daily-score/daily-score.service';
import { KycDoc } from '../entities/kyc.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import {
  addDateKeyDays,
  BusinessTimeZone,
  getBusinessDateKey,
  getBusinessTimeZone,
  getBusinessWeekKeys,
  getDateKeyWeekday,
  getKycResidenceCountry,
} from '../common/business-time';
import { getVehicleVipRuleFromProgram } from '../common/vehicle-program';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(UserTrade) private tradeRepo: Repository<UserTrade>,
    @InjectRepository(Transaction) private txRepo: Repository<Transaction>,
    @InjectRepository(PlatformSettings) private platformRepo: Repository<PlatformSettings>,
    @InjectRepository(Notification) private notifRepo: Repository<Notification>,
    private notificationsService: NotificationsService,
    private dailyScoreService?: DailyScoreService,
    @Optional() @InjectRepository(KycDoc) private kycRepo?: Repository<KycDoc>,
    @Optional() @InjectRepository(AssignedVehicleOrder) private assignedOrderRepo?: Repository<AssignedVehicleOrder>,
  ) {}

  async findAll() {
    await this.ensureUserSchema();
    const users = await this.userRepo.find({
      where: { isAdmin: false },
      select: ['id', 'email', 'emailVerified', 'name', 'username', 'legalName', 'phone', 'vipLevel', 'balance', 'frozenBalance', 'totalProfit', 'todayProfit', 'kycStatus', 'kycVerified', 'isAdmin', 'isDefaultTeamUser', 'operationsOverride', 'currentSequenceCompleted', 'currentSequenceActive', 'currentSequenceTotal', 'currentSequenceNumber', 'isActive', 'twoFactorEnabled', 'avatar', 'referralCode', 'referredById', 'referralCodeUsed', 'createdAt'],
      order: { createdAt: 'DESC' },
    });
    return this.attachUserSequenceSummaries(await this.attachEffectiveFrozenBalances(await this.attachPayoutMethodAccess(users)));
  }

  async getMyTeam(userId: string) {
    await this.ensureReferralBaseline();
    const owner = await this.userRepo.findOne({
      where: { id: userId },
      select: ['id', 'referralCodeUsed', 'referralCode'],
    });
    const teamCodes = Array.from(new Set([
      (owner?.referralCode || '').trim().toUpperCase(),
      (owner?.referralCodeUsed || '').trim().toUpperCase(),
    ].filter(Boolean)));
    if (!teamCodes.length) return [];

    const members = await this.userRepo
      .createQueryBuilder('user')
      .select(['user.id', 'user.email', 'user.username', 'user.vipLevel', 'user.balance', 'user.frozenBalance', 'user.totalProfit', 'user.kycStatus', 'user.kycVerified', 'user.isActive', 'user.operationsOverride', 'user.createdAt'])
      .where('user.isAdmin = false')
      .andWhere('user.id != :userId', { userId })
      .andWhere('(UPPER(user.referralCodeUsed) IN (:...teamCodes) OR user.isDefaultTeamUser = true)', { teamCodes })
      .orderBy('user.createdAt', 'DESC')
      .getMany();
    const memberIds = members.map(member => member.id);
    const operationRows = memberIds.length
      ? await this.tradeRepo.createQueryBuilder('trade')
          .select('trade.userId', 'userId')
          .addSelect('COUNT(trade.id)', 'operations')
          .where('trade.userId IN (:...memberIds)', { memberIds })
          .groupBy('trade.userId')
          .getRawMany<{ userId: string; operations: string }>()
      : [];
    const operationsByUserId = new Map(
      operationRows.map(row => [row.userId, Number(row.operations) || 0]),
    );
    const paymentOperationRows = memberIds.length && typeof (this.txRepo as any)?.createQueryBuilder === 'function'
      ? await this.txRepo.createQueryBuilder('tx')
          .select('tx.userId', 'userId')
          .addSelect('COUNT(tx.id)', 'operations')
          .where('tx.userId IN (:...memberIds)', { memberIds })
          .andWhere('tx.type = :type', { type: 'demand_payment' })
          .andWhere('tx.status = :status', { status: 'approved' })
          .groupBy('tx.userId')
          .getRawMany<{ userId: string; operations: string }>()
      : [];
    const paymentOperationsByUserId = new Map(
      paymentOperationRows.map(row => [row.userId, Number(row.operations) || 0]),
    );
    const approvedProfitByUserId = await this.getApprovedProfitByUserIds(memberIds);
    const membersWithEffectiveFrozen = await this.attachEffectiveFrozenBalances(members);

    return membersWithEffectiveFrozen.map((member) => ({
      id: member.id,
      username: member.username || member.email.split('@')[0],
      vipLevel: member.vipLevel,
      balance: Number(member.balance) || 0,
      frozenBalance: Number((member as any).frozenBalance) || 0,
      totalProfit: this.getTeamVisibleProfit(
        member,
        approvedProfitByUserId.get(member.id) || 0,
        this.getEffectiveOperations(
          member,
          operationsByUserId.get(member.id) || 0,
          paymentOperationsByUserId.get(member.id) || 0,
        ),
      ),
      kycStatus: member.kycStatus,
      kycVerified: member.kycVerified,
      isActive: member.isActive,
      operations: this.getEffectiveOperations(
        member,
        operationsByUserId.get(member.id) || 0,
        paymentOperationsByUserId.get(member.id) || 0,
      ),
      joinedAt: member.createdAt,
    })).concat(this.getFakeMembersForCodes(teamCodes).map(member => ({
      id: member.id,
      username: member.username,
      vipLevel: member.vipLevel,
      balance: member.balance,
      frozenBalance: member.negativeAmount > 0 ? member.balance : 0,
      totalProfit: member.totalProfit,
      negativeAmount: member.negativeAmount,
      reviewCompleted: member.reviewCompleted,
      reviewTotal: member.reviewTotal,
      deposits: member.deposits,
      withdrawals: member.withdrawals,
      kycStatus: member.kycStatus,
      kycVerified: member.kycStatus === 'approved',
      isActive: member.isActive,
      operations: member.operations,
      joinedAt: member.joinedAt,
    })));
  }

  async getUserTeamForAdmin(userId: string) {
    return this.getMyTeam(userId);
  }

  async getMyPerformance(userId: string) {
    try {
      await this.restoreLegacyResetProfits(userId);
    } catch (error) {
      console.warn(
        `[UsersService] legacy reset profit repair skipped: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    const [user, trades, transactions, dailyScore, timeZone, salaryMilestones] = await Promise.all([
      this.userRepo.findOne({
        where: { id: userId },
        select: ['id', 'balance', 'frozenBalance', 'totalProfit', 'todayProfit', 'operationsOverride'],
      }),
      this.tradeRepo.find({
        where: { userId },
        order: { createdAt: 'DESC' },
      }),
      this.txRepo.find({
        where: { userId },
        order: { createdAt: 'DESC' },
      }),
      this.dailyScoreService
        ? this.dailyScoreService.getUserDailyScore(userId).catch((error) => {
            console.warn(
              `[UsersService] daily score unavailable: ${error instanceof Error ? error.message : String(error)}`,
            );
            return null;
          })
        : Promise.resolve(null),
      this.getUserTimeZone(userId),
      this.getSalaryMilestones(),
    ]);
    if (!user) throw new NotFoundException('User not found');

    const safeDate = (value?: Date | string | null) => {
      if (!value) return null;
      const date = value instanceof Date ? value : new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    };
    const now = new Date();
    const todayKey = getBusinessDateKey(now, timeZone);
    const weekKeys = getBusinessWeekKeys(now, timeZone);
    const previousWeekKeys = weekKeys.map(key => addDateKeyDays(key, -7));
    const approvedProfitTransactions = transactions
      .filter(tx => tx.type === 'demand_payment' && tx.status === 'approved')
      .map(tx => {
        try {
          const details = tx.details ? JSON.parse(tx.details) : {};
          return {
            tradeId: String(details.tradeId || ''),
            amount: Number(details.netProfit) || 0,
            date: safeDate(tx.createdAt),
          };
        } catch {
          return { tradeId: '', amount: 0, date: null };
        }
      })
      .filter(event => event.tradeId && event.amount > 0 && event.date);
    const transactionTradeIds = new Set(approvedProfitTransactions.map(event => event.tradeId));
    const tradeProfitEvents = trades
      .filter(trade => (
        trade.status === 'payment_approved'
        && Number(trade.netProfit) > 0
        && !transactionTradeIds.has(trade.id)
      ))
      .map(trade => ({
        tradeId: trade.id,
        amount: Number(trade.netProfit) || 0,
        date: safeDate(trade.updatedAt || trade.createdAt),
      }))
      .filter(event => event.date);
    const profitEvents = [...approvedProfitTransactions, ...tradeProfitEvents]
      .map(event => ({
        amount: event.amount,
        date: event.date,
        dateKey: getBusinessDateKey(event.date!, timeZone),
      }));
    const profitForKeys = (keys: string[]) => {
      const selected = new Set(keys);
      return profitEvents.reduce((sum, event) => selected.has(event.dateKey) ? sum + event.amount : sum, 0);
    };

    const completed = trades.filter(trade => trade.status === 'payment_approved').length;
    const active = trades.filter(trade => ['buying', 'ready_to_fulfill'].includes(trade.status)).length;
    const pending = trades.filter(trade => ['awaiting_fulfillment', 'fulfilled', 'payment_pending'].includes(trade.status)).length;
    const cancelled = trades.filter(trade => trade.status === 'cancelled').length;
    const calculatedTotalProfit = profitEvents.reduce((sum, event) => sum + event.amount, 0);
    const persistedTotalProfit = Number(user.totalProfit) || 0;
    const totalProfit = roundMoney(Math.max(persistedTotalProfit, calculatedTotalProfit));
    const todayProfit = roundMoney(profitForKeys([todayKey]));
    const currentWeekProfit = roundMoney(profitForKeys(weekKeys));
    const previousWeekProfit = roundMoney(profitForKeys(previousWeekKeys));

    const salaryPaidMilestones = transactions
      .filter(tx => tx.type === 'salary_bonus' && tx.status === 'approved')
      .map(tx => {
        try {
          const details = tx.details ? JSON.parse(tx.details) : {};
          return Number(details.salaryMilestoneDays) || 0;
        } catch {
          return 0;
        }
      })
      .filter(days => days > 0);
    const salaryProgress = calculateSalaryProgress(
      trades
        .filter(trade => trade.status === 'payment_approved')
        .map(trade => trade.updatedAt || trade.createdAt),
      salaryPaidMilestones,
      timeZone,
      salaryMilestones,
    );
    const persistedTodayProfit = Number(user.todayProfit) || 0;
    if (Math.abs(persistedTotalProfit - totalProfit) > 0.005 || Math.abs(persistedTodayProfit - todayProfit) > 0.005) {
      await this.userRepo.update(userId, {
        totalProfit: totalProfit as any,
        todayProfit: todayProfit as any,
      });
    }

    const effectiveFrozenBalances = await this.getEffectiveFrozenBalanceMap([user]);

    return {
      balance: Number(user.balance) || 0,
      frozenBalance: effectiveFrozenBalances.get(user.id) ?? (Number((user as any).frozenBalance) || 0),
      totalProfit,
      todayProfit,
      businessTimeZone: timeZone,
      businessDate: todayKey,
      salary: {
        ...salaryProgress,
        unpaidMilestones: getUnpaidSalaryMilestones(salaryProgress),
      },
      dailyScore,
      operations: {
        total: Number.isFinite(Number((user as any).operationsOverride)) ? Number((user as any).operationsOverride) : trades.length,
        completed,
        active,
        pending,
        cancelled,
      },
      weekly: {
        currentProfit: currentWeekProfit,
        previousProfit: previousWeekProfit,
        changePercent: previousWeekProfit > 0 ? ((currentWeekProfit - previousWeekProfit) / previousWeekProfit) * 100 : null,
        data: weekKeys.map(dayKey => ({
          day: getDateKeyWeekday(dayKey),
          profit: roundMoney(profitForKeys([dayKey])),
        })),
      },
      totals: {
        deposited: transactions
          .filter(tx => tx.type === 'deposit' && tx.status === 'approved')
          .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0),
        withdrawn: transactions
          .filter(tx => tx.type === 'withdrawal' && tx.status === 'approved')
          .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0),
        platformFees: trades.reduce((sum, trade) => sum + (Number(trade.platformFee) || 0), 0),
        logisticsFees: trades.reduce((sum, trade) => sum + (Number(trade.logisticsFee) || 0), 0),
      },
    };
  }

  private async restoreLegacyResetProfits(userId: string) {
    const rootManager = this.txRepo.manager;
    if (!rootManager?.transaction) return;

    const restoredProfit = await rootManager.transaction(async manager => {
      const transactions = await manager.find(Transaction, {
        where: { userId, type: 'demand_payment', status: 'rejected' },
        order: { createdAt: 'ASC' },
      });
      const legacyReversals = transactions
        .map(transaction => ({ transaction, details: safeJson(transaction.details) }))
        .filter(({ details }) => (
          details.resetByAdmin === true
          && !details.profitRestoredAt
          && Number(details.netProfit) > 0
        ));
      if (legacyReversals.length === 0) return 0;

      const profitToRestore = legacyReversals.reduce(
        (sum, item) => sum + (Number(item.details.netProfit) || 0),
        0,
      );
      const tradeIds = legacyReversals
        .map(item => String(item.details.tradeId || ''))
        .filter(Boolean);

      for (const item of legacyReversals) {
        item.transaction.status = 'approved';
        item.transaction.details = JSON.stringify({
          ...item.details,
          profitRestoredAt: new Date().toISOString(),
          profitRestoredAmount: Number(item.details.netProfit) || 0,
          permanentFulfillmentProfit: true,
        });
      }
      await manager.save(Transaction, legacyReversals.map(item => item.transaction));
      if (tradeIds.length > 0) {
        await manager
          .createQueryBuilder()
          .update(UserTrade)
          .set({ status: 'payment_approved' })
          .where('id IN (:...tradeIds)', { tradeIds })
          .andWhere('"userId" = :userId', { userId })
          .execute();
      }

      const user = await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!user) throw new NotFoundException('User not found');
      user.balance = roundMoney((Number(user.balance) || 0) + profitToRestore) as any;
      user.totalProfit = roundMoney((Number(user.totalProfit) || 0) + profitToRestore) as any;
      await manager.save(User, user);
      return profitToRestore;
    });

    if (restoredProfit > 0) {
      await this.dailyScoreService?.registerCompletedOrder(userId);
    }
  }

  async getReferralStats() {
    await this.ensureReferralBaseline();
    await this.ensureUserSchema();
    const users = await this.userRepo.find({
      where: { isAdmin: false },
      select: ['id', 'email', 'username', 'referralCode', 'referralCodeUsed', 'vipLevel', 'balance', 'frozenBalance', 'totalProfit', 'kycStatus', 'kycVerified', 'isActive', 'isDefaultTeamUser', 'operationsOverride', 'createdAt'],
      order: { createdAt: 'DESC' },
    });
    const userIds = users.map(user => user.id);
    const operationRows = userIds.length
      ? await this.tradeRepo.createQueryBuilder('trade')
          .select('trade.userId', 'userId')
          .addSelect('COUNT(trade.id)', 'operations')
          .where('trade.userId IN (:...userIds)', { userIds })
          .groupBy('trade.userId')
          .getRawMany<{ userId: string; operations: string }>()
      : [];
    const operationsByUserId = new Map(
      operationRows.map(row => [row.userId, Number(row.operations) || 0]),
    );
    const paymentOperationRows = userIds.length && typeof (this.txRepo as any)?.createQueryBuilder === 'function'
      ? await this.txRepo.createQueryBuilder('tx')
          .select('tx.userId', 'userId')
          .addSelect('COUNT(tx.id)', 'operations')
          .where('tx.userId IN (:...userIds)', { userIds })
          .andWhere('tx.type = :type', { type: 'demand_payment' })
          .andWhere('tx.status = :status', { status: 'approved' })
          .groupBy('tx.userId')
          .getRawMany<{ userId: string; operations: string }>()
      : [];
    const paymentOperationsByUserId = new Map(
      paymentOperationRows.map(row => [row.userId, Number(row.operations) || 0]),
    );
    const approvedProfitByUserId = await this.getApprovedProfitByUserIds(userIds);
    const usersByCode = new Map<string, User[]>();
    const defaultTeamUsers = users.filter(user => user.isDefaultTeamUser);

    for (const user of users) {
      if (user.isDefaultTeamUser) continue;
      const code = (user.referralCodeUsed || 'MARKETFLOW').trim().toUpperCase();
      const current = usersByCode.get(code) || [];
      current.push(user);
      usersByCode.set(code, current);
    }

    const configuredCodes = await this.getReferralCodes();
    const allCodes = Array.from(new Set([
      ...configuredCodes.map(entry => entry.code),
      ...Array.from(usersByCode.keys()),
    ]));

    return allCodes
      .map((code) => {
        const teamById = new Map<string, User>();
        [...(usersByCode.get(code) || []), ...defaultTeamUsers].forEach(member => teamById.set(member.id, member));
        const realTeam = Array.from(teamById.values()).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
        const fakeMembers = this.getFakeMembersForCodes([code]);
        const config = configuredCodes.find(entry => entry.code === code);
        const team = [
          ...realTeam.map(member => ({
            id: member.id,
            username: member.username || member.email.split('@')[0],
            email: member.email,
            vipLevel: member.vipLevel,
            balance: Number(member.balance) || 0,
            frozenBalance: Number((member as any).frozenBalance) || 0,
            operations: this.getEffectiveOperations(
              member,
              operationsByUserId.get(member.id) || 0,
              paymentOperationsByUserId.get(member.id) || 0,
            ),
            totalProfit: this.getTeamVisibleProfit(
              member,
              approvedProfitByUserId.get(member.id) || 0,
              this.getEffectiveOperations(
                member,
                operationsByUserId.get(member.id) || 0,
                paymentOperationsByUserId.get(member.id) || 0,
              ),
            ),
            kycStatus: member.kycStatus,
            isActive: member.isActive,
            isDefaultTeamUser: member.isDefaultTeamUser,
            joinedAt: member.createdAt,
          })),
          ...fakeMembers.map(member => ({
            id: member.id,
            username: member.username,
            email: '',
            vipLevel: member.vipLevel,
            balance: member.balance,
            operations: member.operations,
            reviewCompleted: member.reviewCompleted,
            reviewTotal: member.reviewTotal,
            negativeAmount: member.negativeAmount,
            priorityPosition: member.priorityPosition,
            totalProfit: member.totalProfit,
            todayProfit: member.todayProfit,
            dailyScore: member.dailyScore,
            deposits: member.deposits,
            withdrawals: member.withdrawals,
            kycStatus: member.kycStatus,
            isActive: member.isActive,
            isDefaultTeamUser: false,
            isSyntheticTeamMember: true,
            joinedAt: member.joinedAt,
          })),
        ];
        return {
          code,
          label: config?.label || code,
          active: config?.active !== false,
          totalReferrals: team.length,
          activeReferrals: team.filter(member => member.isActive).length,
          kycApprovedReferrals: team.filter(member => member.kycStatus === 'approved').length,
          latestReferralAt: team[0]?.joinedAt || null,
          team,
        };
      })
      .sort((a, b) => b.totalReferrals - a.totalReferrals || String(b.latestReferralAt || '').localeCompare(String(a.latestReferralAt || '')));
  }

  async getReferralCodes() {
    const settingsRow = await this.ensurePlatformSettings();
    const settings = settingsRow.settings || {};
    const configured = Array.isArray((settings as any).referralCodes) ? (settings as any).referralCodes : [];
    const normalized = configured
      .map((entry: any) => ({
        code: String(entry?.code || entry || '').trim().toUpperCase(),
        label: String(entry?.label || entry?.code || entry || '').trim(),
        active: entry?.active !== false,
        createdAt: entry?.createdAt || null,
        fakeMembers: this.normalizeFakeReferralMembers(entry?.fakeMembers, (settings as any).vipLevels),
      }))
      .filter(entry => entry.code);

    if (!normalized.some(entry => entry.code === 'MARKETFLOW')) {
      normalized.unshift({
        code: 'MARKETFLOW',
        label: 'Hallam Station Default Team',
        active: true,
        createdAt: new Date().toISOString(),
        fakeMembers: [],
      });
      settingsRow.settings = { ...settings, referralCodes: normalized };
      await this.platformRepo.save(settingsRow);
    }

    this.cachedReferralCodes = normalized;
    const withChuckDefaults = await this.ensureChuckMDemoMembers(settingsRow, normalized);
    return this.ensureA2MF05DemoRestores(settingsRow, withChuckDefaults);
  }

  async getReferralWorkdayTemplates() {
    const settingsRow = await this.ensurePlatformSettings();
    return this.normalizeReferralWorkdayTemplates((settingsRow.settings as any)?.referralWorkdayTemplates);
  }

  async saveReferralWorkdayTemplates(templates: any[]) {
    const settingsRow = await this.ensurePlatformSettings();
    const normalized = this.normalizeReferralWorkdayTemplates(templates);
    settingsRow.settings = {
      ...(settingsRow.settings || {}),
      referralWorkdayTemplates: normalized,
    };
    await this.platformRepo.save(settingsRow);
    return normalized;
  }

  async createReferralCode(data: { code?: string; label?: string; active?: boolean }) {
    const settingsRow = await this.ensurePlatformSettings();
    const codes = await this.getReferralCodes();
    const code = this.normalizeAdminReferralCode(data.code || this.generateAdminReferralCode());
    if (!code) throw new BadRequestException('Referral code is required');
    if (codes.some(entry => entry.code === code)) throw new BadRequestException('Referral code already exists');
    const next = [
      ...codes,
      {
        code,
        label: (data.label || code).trim(),
        active: data.active !== false,
        createdAt: new Date().toISOString(),
        fakeMembers: [],
      },
    ];
    settingsRow.settings = { ...(settingsRow.settings || {}), referralCodes: next };
    await this.platformRepo.save(settingsRow);
    return next;
  }

  async updateReferralCode(currentCode: string, data: { code?: string; label?: string; active?: boolean }) {
    const oldCode = this.normalizeAdminReferralCode(currentCode);
    const settingsRow = await this.ensurePlatformSettings();
    const codes = await this.getReferralCodes();
    const existing = codes.find(entry => entry.code === oldCode);
    if (!existing) throw new BadRequestException('Referral code not found');
    const newCode = data.code ? this.normalizeAdminReferralCode(data.code) : oldCode;
    if (!newCode) throw new BadRequestException('Referral code is required');
    if (newCode !== oldCode && codes.some(entry => entry.code === newCode)) {
      throw new BadRequestException('Referral code already exists');
    }

    const next = codes.map(entry => entry.code === oldCode ? {
      ...entry,
      code: newCode,
      label: data.label !== undefined ? data.label.trim() : entry.label,
      active: data.active !== undefined ? data.active : entry.active,
    } : entry);
    settingsRow.settings = { ...(settingsRow.settings || {}), referralCodes: next };
    await this.platformRepo.save(settingsRow);

    if (newCode !== oldCode) {
      await this.userRepo.update({ referralCodeUsed: oldCode }, { referralCodeUsed: newCode });
    }

    return next;
  }

  async deleteReferralCode(code: string) {
    const normalizedCode = this.normalizeAdminReferralCode(code);
    if (!normalizedCode) throw new BadRequestException('Referral code is required');
    const settingsRow = await this.ensurePlatformSettings();
    const codes = await this.getReferralCodes();
    const existing = codes.find(entry => entry.code === normalizedCode);
    if (!existing) throw new BadRequestException('Referral code not found');

    const realMemberCount = await this.userRepo.count({
      where: { isAdmin: false, referralCodeUsed: normalizedCode },
    });
    if (realMemberCount > 0) {
      throw new BadRequestException('This referral code has real members. Deactivate it instead of deleting it.');
    }

    const next = codes.filter(entry => entry.code !== normalizedCode);
    settingsRow.settings = { ...(settingsRow.settings || {}), referralCodes: next };
    await this.platformRepo.save(settingsRow);
    this.cachedReferralCodes = next;
    return next;
  }

  async createFakeReferralMember(code: string, data: { username?: string; operations?: number; reviewCompleted?: number; reviewTotal?: number; negativeAmount?: number; priorityPosition?: number; balance?: number; totalProfit?: number; todayProfit?: number; dailyScore?: number; deposits?: number[]; withdrawals?: number[]; vipLevel?: number; kycStatus?: string }) {
    const normalizedCode = this.normalizeAdminReferralCode(code);
    const settingsRow = await this.ensurePlatformSettings();
    const codes = await this.getReferralCodes();
    const target = codes.find(entry => entry.code === normalizedCode);
    if (!target) throw new BadRequestException('Referral code not found');
    const username = String(data.username || '').trim();
    if (username.length < 2) throw new BadRequestException('Username is required');
    const vipLevel = Math.max(0, Math.min(4, Math.floor(Number(data.vipLevel) || 0)));
    const defaultReviewTotal = this.getFakeReviewTotalForVip(vipLevel, (settingsRow.settings as any)?.vipLevels);
    const reviewTotal = defaultReviewTotal;
    const member = {
      id: `fake-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      username,
      operations: Math.max(0, Math.floor(Number(data.operations) || 0)),
      reviewCompleted: Math.max(0, Math.min(reviewTotal, Math.floor(Number(data.reviewCompleted) || 0))),
      reviewTotal,
      negativeAmount: roundMoney(Math.max(0, Number(data.negativeAmount) || 0)),
      priorityPosition: Math.max(0, Math.floor(Number(data.priorityPosition) || 0)),
      balance: roundMoney(Math.max(0, Number(data.balance) || 0)),
      totalProfit: roundMoney(Math.max(0, Number(data.totalProfit) || 0)),
      todayProfit: roundMoney(Math.max(0, Number(data.todayProfit) || 0)),
      dailyScore: Math.max(0, Math.min(100, Math.floor(Number(data.dailyScore) || 0))),
      deposits: this.normalizeFakeMoneyList(data.deposits),
      withdrawals: this.normalizeFakeMoneyList(data.withdrawals),
      vipLevel,
      kycStatus: this.normalizeFakeKycStatus(data.kycStatus),
      isActive: true,
      joinedAt: new Date().toISOString(),
    };
    const next = codes.map(entry => entry.code === normalizedCode
      ? { ...entry, fakeMembers: [...this.normalizeFakeReferralMembers(entry.fakeMembers, (settingsRow.settings as any)?.vipLevels), member] }
      : entry);
    settingsRow.settings = { ...(settingsRow.settings || {}), referralCodes: next };
    await this.platformRepo.save(settingsRow);
    return next;
  }

  async updateFakeReferralMember(code: string, memberId: string, data: { username?: string; operations?: number; reviewCompleted?: number; reviewTotal?: number; negativeAmount?: number; priorityPosition?: number; balance?: number; totalProfit?: number; todayProfit?: number; dailyScore?: number; deposits?: number[]; withdrawals?: number[]; vipLevel?: number; kycStatus?: string; isActive?: boolean }) {
    const normalizedCode = this.normalizeAdminReferralCode(code);
    const settingsRow = await this.ensurePlatformSettings();
    const codes = await this.getReferralCodes();
    let found = false;
    const next = codes.map(entry => {
      if (entry.code !== normalizedCode) return entry;
      const fakeMembers = this.normalizeFakeReferralMembers(entry.fakeMembers, (settingsRow.settings as any)?.vipLevels).map(member => {
        if (member.id !== memberId) return member;
        found = true;
        const nextVipLevel = data.vipLevel !== undefined ? Math.max(0, Math.min(4, Math.floor(Number(data.vipLevel) || 0))) : member.vipLevel;
        const nextReviewTotal = this.getFakeReviewTotalForVip(nextVipLevel, (settingsRow.settings as any)?.vipLevels);
        return {
          ...member,
          username: data.username !== undefined ? String(data.username || '').trim() || member.username : member.username,
          operations: data.operations !== undefined ? Math.max(0, Math.floor(Number(data.operations) || 0)) : member.operations,
          reviewCompleted: data.reviewCompleted !== undefined
            ? Math.max(0, Math.min(nextReviewTotal, Math.floor(Number(data.reviewCompleted) || 0)))
            : Math.max(0, Math.min(nextReviewTotal, Math.floor(Number((member as any).reviewCompleted) || 0))),
          reviewTotal: nextReviewTotal,
          negativeAmount: data.negativeAmount !== undefined ? roundMoney(Math.max(0, Number(data.negativeAmount) || 0)) : roundMoney(Math.max(0, Number((member as any).negativeAmount) || 0)),
          priorityPosition: data.priorityPosition !== undefined ? Math.max(0, Math.floor(Number(data.priorityPosition) || 0)) : Math.max(0, Math.floor(Number((member as any).priorityPosition) || 0)),
          balance: data.balance !== undefined ? roundMoney(Math.max(0, Number(data.balance) || 0)) : member.balance,
          totalProfit: data.totalProfit !== undefined ? roundMoney(Math.max(0, Number(data.totalProfit) || 0)) : roundMoney(Math.max(0, Number((member as any).totalProfit) || 0)),
          todayProfit: data.todayProfit !== undefined ? roundMoney(Math.max(0, Number(data.todayProfit) || 0)) : roundMoney(Math.max(0, Number((member as any).todayProfit) || 0)),
          dailyScore: data.dailyScore !== undefined ? Math.max(0, Math.min(100, Math.floor(Number(data.dailyScore) || 0))) : Math.max(0, Math.min(100, Math.floor(Number((member as any).dailyScore) || 0))),
          deposits: data.deposits !== undefined ? this.normalizeFakeMoneyList(data.deposits) : this.normalizeFakeMoneyList((member as any).deposits),
          withdrawals: data.withdrawals !== undefined ? this.normalizeFakeMoneyList(data.withdrawals) : this.normalizeFakeMoneyList((member as any).withdrawals),
          vipLevel: nextVipLevel,
          kycStatus: data.kycStatus !== undefined ? this.normalizeFakeKycStatus(data.kycStatus) : member.kycStatus,
          isActive: data.isActive !== undefined ? data.isActive === true : member.isActive,
        };
      });
      return { ...entry, fakeMembers };
    });
    if (!found) throw new BadRequestException('Fake team member not found');
    settingsRow.settings = { ...(settingsRow.settings || {}), referralCodes: next };
    await this.platformRepo.save(settingsRow);
    return next;
  }

  async deleteFakeReferralMember(code: string, memberId: string) {
    const normalizedCode = this.normalizeAdminReferralCode(code);
    const settingsRow = await this.ensurePlatformSettings();
    const codes = await this.getReferralCodes();
    const next = codes.map(entry => entry.code === normalizedCode
      ? { ...entry, fakeMembers: this.normalizeFakeReferralMembers(entry.fakeMembers, (settingsRow.settings as any)?.vipLevels).filter(member => member.id !== memberId) }
      : entry);
    settingsRow.settings = { ...(settingsRow.settings || {}), referralCodes: next };
    await this.platformRepo.save(settingsRow);
    return next;
  }

  async sendReferralTeamBonus(code: string, data: { amount?: number; title?: string; message?: string }) {
    const normalizedCode = this.normalizeAdminReferralCode(code);
    if (!normalizedCode) throw new BadRequestException('Referral code is required');
    const amount = roundMoney(Number(data.amount) || 0);
    if (!Number.isFinite(amount) || amount <= 0) throw new BadRequestException('Bonus amount must be greater than 0');
    const title = String(data.title || 'Team bonus credited').trim();
    const message = String(data.message || '').trim();
    if (title.length < 2) throw new BadRequestException('Notification title is required');
    if (message.length < 3) throw new BadRequestException('Notification message is required');

    await this.ensureReferralBaseline();
    const settingsRow = await this.ensurePlatformSettings();
    const codes = await this.getReferralCodes();
    const target = codes.find(entry => entry.code === normalizedCode);
    if (!target) throw new BadRequestException('Referral code not found');

    const realMembers = await this.userRepo.find({
      where: [
        { isAdmin: false, referralCodeUsed: normalizedCode },
        { isAdmin: false, isDefaultTeamUser: true },
      ],
      select: ['id'],
    });
    const realMemberIds = Array.from(new Set(realMembers.map(member => member.id)));

    const next = codes.map(entry => {
      if (entry.code !== normalizedCode) return entry;
      return {
        ...entry,
        fakeMembers: this.normalizeFakeReferralMembers(entry.fakeMembers, (settingsRow.settings as any)?.vipLevels).map(member => ({
          ...member,
          balance: roundMoney((Number(member.balance) || 0) + amount),
        })),
      };
    });

    settingsRow.settings = { ...(settingsRow.settings || {}), referralCodes: next };
    await this.platformRepo.save(settingsRow);
    this.cachedReferralCodes = next;

    if (realMemberIds.length > 0) {
      await this.userRepo.increment({ id: In(realMemberIds) }, 'balance', amount);
      await Promise.all(realMemberIds.map(userId => this.notificationsService.create({
        userId,
        type: 'success',
        title,
        message,
        metadata: {
          action: 'team_bonus',
          referralCode: normalizedCode,
          amount,
          balanceRefresh: true,
          userRefresh: true,
        },
      })));
    }

    return {
      success: true,
      code: normalizedCode,
      amount,
      creditedUsers: realMemberIds.length,
      creditedFictiveMembers: this.normalizeFakeReferralMembers(target.fakeMembers, (settingsRow.settings as any)?.vipLevels).length,
    };
  }

  private async ensureReferralBaseline() {
    await this.getReferralCodes();
    await this.userRepo
      .createQueryBuilder()
      .update(User)
      .set({ referralCodeUsed: 'MARKETFLOW' })
      .where('"isAdmin" = false')
      .andWhere(`(COALESCE("referralCodeUsed", '') = '')`)
      .execute();
  }

  private async ensureChuckMDemoMembers(settingsRow: PlatformSettings, codes: any[]) {
    if ((settingsRow.settings as any)?.chuckDemoMembersSeeded === true) return codes;
    const chuck = await this.userRepo.findOne({
      where: [
        { username: 'ChuckM' } as any,
        { email: 'montgomery1216@gmail.com' } as any,
      ],
      select: ['id', 'username', 'email', 'referralCode', 'referralCodeUsed', 'createdAt'] as any,
    }).catch(() => null);
    if (!chuck) return codes;
    const isChuck = String(chuck.username || '').trim().toLowerCase() === 'chuckm'
      || String(chuck.email || '').trim().toLowerCase() === 'montgomery1216@gmail.com';
    if (!isChuck) return codes;

    const targetCode = this.normalizeAdminReferralCode(
      (chuck.referralCodeUsed || chuck.referralCode || 'MARKETFLOW').trim(),
    ) || 'MARKETFLOW';
    const now = new Date().toISOString();
    const desiredNames = ['Maria', 'Grace Kadiatu', 'Lisa', 'Raphael Manuel', 'Amina Brooks'];
    const nextCodes = [...codes];
    let targetIndex = nextCodes.findIndex(entry => entry.code === targetCode);
    if (targetIndex < 0) {
      nextCodes.push({
        code: targetCode,
        label: `${chuck.username || 'ChuckM'} Team`,
        active: true,
        createdAt: now,
        fakeMembers: [],
      });
      targetIndex = nextCodes.length - 1;
    }

    const target = nextCodes[targetIndex];
    const existingMembers = this.normalizeFakeReferralMembers(target.fakeMembers, (settingsRow.settings as any)?.vipLevels);
    const existingNames = new Set(existingMembers.map(member => member.username.trim().toLowerCase()));
    const defaultBalanceByName: Record<string, number> = {
      maria: 50,
      'grace kadiatu': 50,
      lisa: 75,
      'raphael manuel': 0,
      'amina brooks': 50,
    };
    const defaultOpsByName: Record<string, number> = {
      maria: 0,
      'grace kadiatu': 0,
      lisa: 0,
      'raphael manuel': 0,
      'amina brooks': 0,
    };
    const missingMembers = desiredNames
      .filter(name => !existingNames.has(name.toLowerCase()))
      .map((name, index) => {
        const key = name.toLowerCase();
        return {
          id: `fake-${targetCode.toLowerCase()}-${key.replace(/[^a-z0-9]+/g, '-')}-${Date.now()}-${index}`,
          username: name,
          operations: defaultOpsByName[key] || 0,
          reviewCompleted: 0,
          reviewTotal: this.getFakeReviewTotalForVip(0, (settingsRow.settings as any)?.vipLevels),
          negativeAmount: 0,
          priorityPosition: 0,
          balance: Object.prototype.hasOwnProperty.call(defaultBalanceByName, key) ? defaultBalanceByName[key] : 50,
          totalProfit: 0,
          todayProfit: 0,
          dailyScore: 0,
          deposits: [],
          withdrawals: [],
          vipLevel: 0,
          kycStatus: 'approved',
          isActive: true,
          joinedAt: chuck.createdAt || now,
        };
      });

    if (missingMembers.length === 0) {
      settingsRow.settings = { ...(settingsRow.settings || {}), chuckDemoMembersSeeded: true };
      await this.platformRepo.save(settingsRow);
      return nextCodes;
    }

    nextCodes[targetIndex] = {
      ...target,
      fakeMembers: [...existingMembers, ...missingMembers],
    };
    settingsRow.settings = {
      ...(settingsRow.settings || {}),
      referralCodes: nextCodes,
      chuckDemoMembersSeeded: true,
    };
    await this.platformRepo.save(settingsRow);
    this.cachedReferralCodes = nextCodes;
    return nextCodes;
  }

  private async ensureA2MF05DemoRestores(settingsRow: PlatformSettings, codes: any[]) {
    if ((settingsRow.settings as any)?.a2mf05DemoRestore20260703 === true) return codes;
    const targetCode = 'A2MF05';
    const now = new Date().toISOString();
    const nextCodes = [...codes];
    let targetIndex = nextCodes.findIndex(entry => String(entry.code || '').toUpperCase() === targetCode);
    if (targetIndex < 0) {
      nextCodes.push({
        code: targetCode,
        label: 'Team 0855',
        active: true,
        createdAt: now,
        fakeMembers: [],
      });
      targetIndex = nextCodes.length - 1;
    }

    const target = nextCodes[targetIndex];
    const existingMembers = this.normalizeFakeReferralMembers(target.fakeMembers, (settingsRow.settings as any)?.vipLevels);
    const existingNames = new Set(existingMembers.map(member => member.username.trim().toLowerCase()));
    const restoreMembers = [
      {
        id: 'fake-a2mf05-maria-restored',
        username: 'Maria',
        operations: 5,
        reviewCompleted: 0,
        reviewTotal: this.getFakeReviewTotalForVip(0, (settingsRow.settings as any)?.vipLevels),
        negativeAmount: 0,
        priorityPosition: 0,
        balance: 75,
        totalProfit: 0,
        todayProfit: 0,
        dailyScore: 0,
        deposits: [],
        withdrawals: [],
        vipLevel: 0,
        kycStatus: 'approved',
        isActive: true,
        joinedAt: '2026-06-25T00:00:00.000Z',
      },
      {
        id: 'fake-a2mf05-raphael-manuel-restored',
        username: 'Raphael Manuel',
        operations: 3,
        reviewCompleted: 3,
        reviewTotal: this.getFakeReviewTotalForVip(0, (settingsRow.settings as any)?.vipLevels),
        negativeAmount: 17,
        priorityPosition: 3,
        balance: 60,
        totalProfit: 10,
        todayProfit: 10,
        dailyScore: 0,
        deposits: [],
        withdrawals: [],
        vipLevel: 0,
        kycStatus: 'approved',
        isActive: true,
        joinedAt: '2026-06-25T00:00:00.000Z',
      },
    ].filter(member => !existingNames.has(member.username.toLowerCase()));

    if (restoreMembers.length === 0) {
      settingsRow.settings = {
        ...(settingsRow.settings || {}),
        a2mf05DemoRestore20260703: true,
      };
      await this.platformRepo.save(settingsRow);
      return nextCodes;
    }

    nextCodes[targetIndex] = {
      ...target,
      label: target.label || 'Team 0855',
      active: target.active !== false,
      fakeMembers: [...existingMembers, ...restoreMembers],
    };
    settingsRow.settings = {
      ...(settingsRow.settings || {}),
      referralCodes: nextCodes,
      a2mf05DemoRestore20260703: true,
    };
    await this.platformRepo.save(settingsRow);
    this.cachedReferralCodes = nextCodes;
    return nextCodes;
  }

  private async ensurePlatformSettings() {
    if (typeof (this.platformRepo as any)?.findOne !== 'function') {
      return { id: 'default', settings: {} } as PlatformSettings;
    }
    let row = await this.platformRepo.findOne({ where: { id: 'default' } });
    if (!row) {
      row = this.platformRepo.create({ id: 'default', settings: {} });
      row = await this.platformRepo.save(row);
    }
    return row;
  }

  private normalizeAdminReferralCode(code: string) {
    return code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  }

  private generateAdminReferralCode() {
    return `MF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  }

  private normalizeReferralWorkdayTemplates(input: any) {
    if (!Array.isArray(input)) return [];
    return input
      .map((template, index) => ({
        id: String(template?.id || `default-day-${index + 1}`).trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || `default-day-${index + 1}`,
        label: String(template?.label || `Default Day ${index + 1}`).trim().slice(0, 80) || `Default Day ${index + 1}`,
        dayNumber: Math.max(1, Math.floor(Number(template?.dayNumber) || index + 1)),
        startingBalance: roundMoney(Math.max(0, Number(template?.startingBalance) || 0)),
        reservedPosition: Math.max(0, Math.floor(Number(template?.reservedPosition) || 0)),
        reservedAmount: roundMoney(Math.max(0, Number(template?.reservedAmount) || 0)),
        withdrawalAmount: roundMoney(Math.max(0, Number(template?.withdrawalAmount) || 0)),
        updatedAt: template?.updatedAt || new Date().toISOString(),
      }))
      .filter(template => template.label)
      .slice(0, 30);
  }

  private getFakeMembersForCodes(codes: string[]) {
    const requested = new Set(codes.map(code => this.normalizeAdminReferralCode(code)));
    const configured = Array.isArray((this.cachedReferralCodes as any)) ? (this.cachedReferralCodes as any) : [];
    return configured
      .filter((entry: any) => requested.has(String(entry.code || '').trim().toUpperCase()))
      .flatMap((entry: any) => this.normalizeFakeReferralMembers(entry.fakeMembers));
  }

  private cachedReferralCodes: any[] = [];

  private normalizeFakeReferralMembers(input: any, vipProgram?: unknown) {
    if (!Array.isArray(input)) return [];
    return input
      .map(member => ({
        id: String(member?.id || `fake-${Math.random().toString(36).slice(2, 10)}`),
        username: String(member?.username || '').trim(),
        operations: Math.max(0, Math.floor(Number(member?.operations) || 0)),
        reviewCompleted: Math.max(0, Math.floor(Number(member?.reviewCompleted) || 0)),
        reviewTotal: this.getFakeReviewTotalForVip(Number(member?.vipLevel) || 0, vipProgram),
        negativeAmount: roundMoney(Math.max(0, Number(member?.negativeAmount) || 0)),
        priorityPosition: Math.max(0, Math.floor(Number(member?.priorityPosition) || 0)),
        balance: roundMoney(Math.max(0, Number(member?.balance) || 0)),
        totalProfit: roundMoney(Math.max(0, Number(member?.totalProfit) || 0)),
        todayProfit: roundMoney(Math.max(0, Number(member?.todayProfit) || 0)),
        dailyScore: Math.max(0, Math.min(100, Math.floor(Number(member?.dailyScore) || 0))),
        deposits: this.normalizeFakeMoneyList(member?.deposits),
        withdrawals: this.normalizeFakeMoneyList(member?.withdrawals),
        vipLevel: Math.max(0, Math.min(4, Math.floor(Number(member?.vipLevel) || 0))),
        kycStatus: this.normalizeFakeKycStatus(member?.kycStatus),
        isActive: member?.isActive !== false,
        joinedAt: member?.joinedAt || new Date().toISOString(),
      }))
      .filter(member => member.username);
  }

  private getFakeReviewTotalForVip(vipLevel: number, vipProgram?: unknown) {
    const level = Math.max(0, Math.min(4, Math.floor(Number(vipLevel) || 0)));
    return this.getSequenceTotalForVip(level, vipProgram);
  }

  private getSequenceTotalForVip(vipLevel: number, vipProgram?: unknown) {
    const level = Math.max(0, Math.min(4, Math.floor(Number(vipLevel) || 0)));
    const fallbackByLevel = [10, 15, 20, 25, 35];
    const fallback = fallbackByLevel[level] || 10;
    const rule = getVehicleVipRuleFromProgram(level, vipProgram);
    const parsed = Math.floor(Number(rule.sequenceSize));
    return Number.isFinite(parsed) && parsed > 1 ? parsed : fallback;
  }

  private normalizeFakeKycStatus(status: any) {
    const normalized = String(status || 'approved').trim().toLowerCase();
    return ['not_submitted', 'pending', 'approved', 'revoked'].includes(normalized) ? normalized : 'approved';
  }

  private normalizeFakeMoneyList(value: any) {
    if (!Array.isArray(value)) return [];
    return value
      .map(item => roundMoney(Math.max(0, Number(item) || 0)))
      .filter(amount => amount > 0)
      .slice(0, 20);
  }

  async getLeaderboard() {
    const users = await this.userRepo.find({
      where: { isAdmin: false, isActive: true },
      select: ['id', 'email', 'username', 'avatar', 'vipLevel', 'totalProfit', 'kycStatus', 'kycVerified', 'createdAt'],
      order: { totalProfit: 'DESC', createdAt: 'ASC' },
      take: 50,
    });
    const userIds = users.map(user => user.id);
    const operationRows = userIds.length
      ? await this.tradeRepo.createQueryBuilder('trade')
          .select('trade.userId', 'userId')
          .addSelect('COUNT(trade.id)', 'operations')
          .where('trade.userId IN (:...userIds)', { userIds })
          .groupBy('trade.userId')
          .getRawMany<{ userId: string; operations: string }>()
      : [];
    const operationsByUserId = new Map(
      operationRows.map(row => [row.userId, Number(row.operations) || 0]),
    );

    return users
      .map(user => ({
        id: user.id,
        username: user.username || user.email.split('@')[0],
        avatar: user.avatar || '',
        vipLevel: user.vipLevel,
        totalProfit: Number(user.totalProfit) || 0,
        operations: operationsByUserId.get(user.id) || 0,
        verified: Boolean(user.kycVerified || user.kycStatus === 'approved'),
      }))
      .sort((a, b) => b.totalProfit - a.totalProfit || b.operations - a.operations)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));
  }

  async findById(id: string) {
    await this.ensureUserSchema();
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    const [withEffectiveFrozen] = await this.attachEffectiveFrozenBalances([await this.attachPayoutMethodAccessToUser(user)]);
    return withEffectiveFrozen;
  }

  async updateBalance(userId: string, amount: number) {
    await this.userRepo.increment({ id: userId }, 'balance', amount);
    return this.findById(userId);
  }

  async claimUnlockedSalary(userId: string) {
    const [user, trades, transactions, timeZone, salaryMilestones] = await Promise.all([
      this.userRepo.findOne({ where: { id: userId } }),
      this.tradeRepo.find({ where: { userId }, order: { createdAt: 'DESC' } }),
      this.txRepo.find({ where: { userId }, order: { createdAt: 'DESC' } }),
      this.getUserTimeZone(userId),
      this.getSalaryMilestones(),
    ]);
    if (!user) throw new NotFoundException('User not found');

    const paidMilestones = transactions
      .filter(tx => tx.type === 'salary_bonus' && tx.status === 'approved')
      .map(tx => {
        try {
          const details = tx.details ? JSON.parse(tx.details) : {};
          return Number(details.salaryMilestoneDays) || 0;
        } catch {
          return 0;
        }
      })
      .filter(days => days > 0);
    const progress = calculateSalaryProgress(
      trades
        .filter(trade => trade.status === 'payment_approved')
        .map(trade => trade.updatedAt || trade.createdAt),
      paidMilestones,
      timeZone,
      salaryMilestones,
    );
    const unpaid = getUnpaidSalaryMilestones(progress);
    if (unpaid.length === 0) {
      return { credited: 0, milestones: [], user: await this.findById(userId), salary: progress };
    }

    const totalCredit = unpaid.reduce((sum, milestone) => sum + milestone.amount, 0);
    await this.userRepo.increment({ id: userId }, 'balance', totalCredit);

    for (const milestone of unpaid) {
      const tx = this.txRepo.create({
        userId,
        type: 'salary_bonus',
        amount: milestone.amount,
        status: 'approved',
        method: 'Hallam Station salary program',
        details: JSON.stringify({ salaryMilestoneDays: milestone.days }),
      });
      await this.txRepo.save(tx);
    }

    await this.notificationsService.create({
      userId,
      type: 'success',
      title: 'Salary bonus credited',
      message: `$${totalCredit.toLocaleString()} salary bonus has been credited to your balance for ${unpaid.map(m => `${m.days} days`).join(', ')} of consecutive work.`,
      metadata: { action: 'salary_bonus_credited', amount: totalCredit, balanceRefresh: true },
    });

    return {
      credited: totalCredit,
      milestones: unpaid,
      user: await this.findById(userId),
      salary: calculateSalaryProgress(
        trades
          .filter(trade => trade.status === 'payment_approved')
          .map(trade => trade.updatedAt || trade.createdAt),
        [...paidMilestones, ...unpaid.map(m => m.days)],
        timeZone,
        salaryMilestones,
      ),
    };
  }

  private async getSalaryMilestones() {
    const settingsRow = await this.ensurePlatformSettings();
    return normalizeSalaryMilestones((settingsRow.settings as any)?.salaryMilestones);
  }

  private getEffectiveOperations(user: any, tradeOperations = 0, paymentOperations = 0) {
    const override = Number(user?.operationsOverride);
    return Math.max(
      Number.isFinite(override) ? override : 0,
      Math.max(0, Math.floor(Number(tradeOperations) || 0)),
      Math.max(0, Math.floor(Number(paymentOperations) || 0)),
    );
  }

  private getTeamVisibleProfit(user: any, calculatedProfit = 0, operations = 0) {
    const persistedProfit = Math.max(0, Number(user?.totalProfit) || 0);
    const approvedProfit = Math.max(0, Number(calculatedProfit) || 0);
    const balanceFallback = operations > 0 ? Math.max(0, Number(user?.balance) || 0) : 0;
    return roundMoney(Math.max(persistedProfit, approvedProfit, balanceFallback));
  }

  private async getApprovedProfitByUserIds(userIds: string[]) {
    const byUserId = new Map<string, number>();
    if (!userIds.length) return byUserId;

    const approvedTransactions = typeof (this.txRepo as any)?.find === 'function'
      ? await this.txRepo.find({
          where: { userId: In(userIds), type: 'demand_payment', status: 'approved' },
          select: ['userId', 'details'],
        })
      : [];
    const tradeIdsFromTransactions = new Set<string>();

    for (const tx of approvedTransactions as any[]) {
      const details = safeJson(tx.details);
      const tradeId = String(details.tradeId || '');
      if (tradeId) tradeIdsFromTransactions.add(tradeId);
      const netProfit = Math.max(0, Number(details.netProfit) || 0);
      if (netProfit > 0) {
        byUserId.set(tx.userId, roundMoney((byUserId.get(tx.userId) || 0) + netProfit));
      }
    }

    const approvedTrades = typeof (this.tradeRepo as any)?.find === 'function'
      ? await this.tradeRepo.find({
          where: { userId: In(userIds), status: 'payment_approved' },
          select: ['id', 'userId', 'netProfit'],
        })
      : [];

    for (const trade of approvedTrades as any[]) {
      if (tradeIdsFromTransactions.has(trade.id)) continue;
      const netProfit = Math.max(0, Number(trade.netProfit) || 0);
      if (netProfit > 0) {
        byUserId.set(trade.userId, roundMoney((byUserId.get(trade.userId) || 0) + netProfit));
      }
    }

    return byUserId;
  }

  private getFrozenFromAssignedOrder(order: any, currentBalance: number) {
    const metadata = safeJson(order?.metadata);
    const metadataFrozen = Math.max(
      Number(metadata.balanceBeforeBuy) || 0,
      Number(metadata.currentBalance) || 0,
      Number(metadata.frozenBalance) || 0,
    );
    if (metadataFrozen > 0) return roundMoney(metadataFrozen);

    const overridePrice = Number(order?.overridePrice) || 0;
    if (currentBalance < 0 && overridePrice > Math.abs(currentBalance)) {
      return roundMoney(overridePrice + currentBalance);
    }

    return 0;
  }

  private getFrozenFromOpenTrade(trade: any, currentBalance: number) {
    const totalCost = Number(trade?.totalCost) || 0;
    if (currentBalance < 0 && totalCost > Math.abs(currentBalance)) {
      return roundMoney(totalCost + currentBalance);
    }
    return 0;
  }

  private async getEffectiveFrozenBalanceMap(users: any[]) {
    const effectiveByUserId = new Map<string, number>();
    const recoveredFrozenUpdates = new Map<string, number>();
    const negativeUsers = users
      .filter(user => Boolean(user?.id))
      .map(user => ({
        id: user.id,
        balance: Number(user.balance) || 0,
        storedFrozen: Number(user.frozenBalance) || 0,
      }));

    for (const user of negativeUsers) {
      if (user.storedFrozen > 0 || user.balance >= 0) {
        effectiveByUserId.set(user.id, roundMoney(user.storedFrozen));
      }
    }

    const needsRecovery = negativeUsers.filter(user => user.balance < 0 && user.storedFrozen <= 0);
    if (!needsRecovery.length) return effectiveByUserId;

    const balanceByUserId = new Map(needsRecovery.map(user => [user.id, user.balance]));
    const ids = needsRecovery.map(user => user.id);

    if (this.assignedOrderRepo) {
      const activeAssignedOrders = await this.assignedOrderRepo.find({
        where: { userId: In(ids), status: 'active' },
        select: ['id', 'userId', 'overridePrice', 'status', 'metadata', 'updatedAt'],
        order: { updatedAt: 'DESC' },
      });
      for (const order of activeAssignedOrders as any[]) {
        if (effectiveByUserId.has(order.userId)) continue;
        const currentBalance = balanceByUserId.get(order.userId) || 0;
        const recovered = this.getFrozenFromAssignedOrder(order, currentBalance);
        if (recovered > 0) {
          effectiveByUserId.set(order.userId, recovered);
          recoveredFrozenUpdates.set(order.userId, recovered);
        }
      }
    }

    const stillMissing = ids.filter(id => !effectiveByUserId.has(id));
    if (stillMissing.length) {
      const openTrades = await this.tradeRepo.find({
        where: {
          userId: In(stillMissing),
          status: In(['buying', 'ready_to_fulfill', 'awaiting_fulfillment', 'fulfilled', 'payment_pending']),
        },
        select: ['id', 'userId', 'totalCost', 'status', 'createdAt'],
        order: { createdAt: 'DESC' },
      });
      for (const trade of openTrades as any[]) {
        if (effectiveByUserId.has(trade.userId)) continue;
        const currentBalance = balanceByUserId.get(trade.userId) || 0;
        const recovered = this.getFrozenFromOpenTrade(trade, currentBalance);
        if (recovered > 0) {
          effectiveByUserId.set(trade.userId, recovered);
          recoveredFrozenUpdates.set(trade.userId, recovered);
        }
      }
    }

    for (const user of needsRecovery) {
      if (!effectiveByUserId.has(user.id)) effectiveByUserId.set(user.id, 0);
    }

    if (recoveredFrozenUpdates.size) {
      await Promise.all(Array.from(recoveredFrozenUpdates.entries()).map(([id, frozenBalance]) => (
        this.userRepo.update(id, { frozenBalance: roundMoney(frozenBalance) as any })
      )));
    }

    return effectiveByUserId;
  }

  private async attachEffectiveFrozenBalances<T extends any[]>(users: T): Promise<T> {
    const effectiveFrozen = await this.getEffectiveFrozenBalanceMap(users);
    return users.map((user: any) => ({
      ...user,
      frozenBalance: effectiveFrozen.get(user.id) ?? (Number(user.frozenBalance) || 0),
    })) as T;
  }

  private async attachUserSequenceSummaries<T extends any[]>(users: T): Promise<T> {
    if (!users.length) return users;

    const settingsRow = await this.ensurePlatformSettings();
    const userIds = users.map(user => user.id).filter(Boolean);
    const resetRows: Array<{ userId: string; title: string; resetAt: string | Date | null }> = userIds.length
      ? await this.notifRepo.query(
          `SELECT DISTINCT ON (notification."userId")
             notification."userId" AS "userId",
             notification."title" AS "title",
             notification."createdAt" AS "resetAt"
           FROM "notifications" notification
           WHERE notification."userId" = ANY($1::uuid[])
             AND notification."title" = ANY($2::text[])
           ORDER BY notification."userId" ASC, notification."createdAt" DESC`,
          [userIds, ['Review sequence reset', 'VIP status changed']],
        )
      : [];
    const today = new Date();
    const defaultResetStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const resetByUserId = new Map(resetRows.map(row => [row.userId, {
      title: row.title,
      resetAt: row.resetAt ? new Date(row.resetAt) : defaultResetStart,
    }]));
    const tradeRows = userIds.length
      ? await this.tradeRepo.createQueryBuilder('trade')
          .select('trade.id', 'id')
          .addSelect('trade.userId', 'userId')
          .addSelect('trade.status', 'status')
          .addSelect('trade.title', 'title')
          .addSelect('trade.createdAt', 'createdAt')
          .addSelect('trade.updatedAt', 'updatedAt')
          .where('trade.userId IN (:...userIds)', { userIds })
          .andWhere("trade.status IN ('buying', 'ready_to_fulfill', 'awaiting_fulfillment', 'payment_pending', 'active', 'opened', 'pending', 'review_pending', 'campaign_pending', 'promotion_pending', 'fulfilled', 'payment_approved', 'approved', 'completed', 'review_completed', 'campaign_completed', 'promotion_completed')")
          .orderBy('trade.userId', 'ASC')
          .addOrderBy('trade.updatedAt', 'ASC')
          .addOrderBy('trade.createdAt', 'ASC')
          .getRawMany<{ id: string; userId: string; status: string; title: string; createdAt: string; updatedAt: string }>()
      : [];
    const paymentRows = userIds.length
      ? await this.txRepo.createQueryBuilder('tx')
          .select('tx.id', 'id')
          .addSelect('tx.userId', 'userId')
          .addSelect('tx.details', 'details')
          .addSelect('tx.createdAt', 'createdAt')
          .where('tx.userId IN (:...userIds)', { userIds })
          .andWhere('tx.type = :type', { type: 'demand_payment' })
          .andWhere('tx.status = :status', { status: 'approved' })
          .orderBy('tx.userId', 'ASC')
          .addOrderBy('tx.createdAt', 'ASC')
          .getRawMany<{ id: string; userId: string; details: string; createdAt: string }>()
      : [];
    const sequenceByUserId = new Map<string, { completedPositions: Set<number>; activePositions: Set<number> }>();
    const rowsByUserId = new Map<string, Array<{ row: { id: string; userId: string; status: string; title: string; createdAt: string; updatedAt: string }; activityAt: Date }>>();
    const paymentsByUserId = new Map<string, Array<{ row: { id: string; userId: string; details: string; createdAt: string }; activityAt: Date }>>();
    const activeSequenceStatuses = [
      'buying',
      'ready_to_fulfill',
      'awaiting_fulfillment',
      'payment_pending',
      'active',
      'opened',
      'pending',
      'review_pending',
      'campaign_pending',
      'promotion_pending',
    ];
    const completedSequenceStatuses = [
      'fulfilled',
      'payment_approved',
      'approved',
      'completed',
      'review_completed',
      'campaign_completed',
      'promotion_completed',
    ];
    const getSequencePosition = (title: string) => {
      const match = String(title || '').trim().match(/^(\d+)\./);
      const parsed = match ? Math.floor(Number(match[1])) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    };
    const parsePaymentDetails = (details: string) => {
      try {
        const parsed = details ? JSON.parse(details) : {};
        return {
          tradeId: String(parsed?.tradeId || ''),
          title: String(parsed?.title || ''),
        };
      } catch {
        return { tradeId: '', title: '' };
      }
    };
    for (const row of tradeRows) {
      const reset = resetByUserId.get(row.userId);
      const resetStart = reset?.resetAt || defaultResetStart;
      const activityAt = row.updatedAt ? new Date(row.updatedAt) : (row.createdAt ? new Date(row.createdAt) : new Date(0));
      if (activityAt < resetStart) continue;
      const existingRows = rowsByUserId.get(row.userId) || [];
      existingRows.push({ row, activityAt });
      rowsByUserId.set(row.userId, existingRows);
    }
    for (const row of paymentRows) {
      const reset = resetByUserId.get(row.userId);
      const resetStart = reset?.resetAt || defaultResetStart;
      const activityAt = row.createdAt ? new Date(row.createdAt) : new Date(0);
      if (activityAt < resetStart) continue;
      const existingRows = paymentsByUserId.get(row.userId) || [];
      existingRows.push({ row, activityAt });
      paymentsByUserId.set(row.userId, existingRows);
    }

    for (const userId of userIds) {
      const userRows = rowsByUserId.get(userId) || [];
      const sortedRows = userRows.sort((a, b) => {
        const diff = a.activityAt.getTime() - b.activityAt.getTime();
        if (diff !== 0) return diff;
        return String(a.row.title || '').localeCompare(String(b.row.title || ''));
      });
      const current = sequenceByUserId.get(userId) || { completedPositions: new Set<number>(), activePositions: new Set<number>() };
      const positionByTradeId = new Map<string, number>();
      sortedRows.forEach(({ row }, index) => {
        const position = getSequencePosition(row.title) || (index + 1);
        if (row.id) positionByTradeId.set(row.id, position);
        if (completedSequenceStatuses.includes(row.status)) current.completedPositions.add(position);
        if (activeSequenceStatuses.includes(row.status)) current.activePositions.add(position);
      });
      const sortedPayments = (paymentsByUserId.get(userId) || []).sort((a, b) => a.activityAt.getTime() - b.activityAt.getTime());
      sortedPayments.forEach(({ row }) => {
        const details = parsePaymentDetails(row.details);
        const position = positionByTradeId.get(details.tradeId)
          || getSequencePosition(details.title)
          || (current.completedPositions.size + 1);
        if (position > 0) {
          current.completedPositions.add(position);
          current.activePositions.delete(position);
        }
      });
      sequenceByUserId.set(userId, current);
    }

    return users.map((user: any) => {
      const row = sequenceByUserId.get(user.id);
      const total = this.getSequenceTotalForVip(Number(user.vipLevel) || 0, (settingsRow.settings as any)?.vipLevels);
      const persistedTotal = Math.max(0, Number(user.currentSequenceTotal) || 0);
      const effectiveTotal = persistedTotal > 1 ? persistedTotal : total;
      const completed = Math.max(Math.max(0, row?.completedPositions.size || 0), Math.max(0, Number(user.currentSequenceCompleted) || 0));
      const active = Math.max(Math.max(0, row?.activePositions.size || 0), Math.max(0, Number(user.currentSequenceActive) || 0));
      const cappedCompleted = Math.min(completed, effectiveTotal);
      const activePending = Math.min(1, active);
      const current = Math.min(effectiveTotal, cappedCompleted + activePending);
      return {
        ...user,
        sequenceCompleted: cappedCompleted,
        sequenceActive: activePending,
        sequenceCurrent: current,
        sequenceTotal: effectiveTotal,
        sequenceNumber: Math.max(1, Number(user.currentSequenceNumber) || 1),
        sequenceProgress: `${cappedCompleted}/${effectiveTotal}`,
      };
    }) as T;
  }

  private async getUserTimeZone(userId: string): Promise<BusinessTimeZone> {
    if (!this.kycRepo) return getBusinessTimeZone('');
    const kyc = await this.kycRepo.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
      select: ['id', 'address'],
    });
    return getBusinessTimeZone(getKycResidenceCountry(kyc?.address));
  }

  async toggleSuspend(id: string, isActive?: boolean) {
    const user = await this.findById(id);
    if (user.isAdmin) throw new ForbiddenException('This account cannot be suspended here');
    user.isActive = typeof isActive === 'boolean' ? isActive : !user.isActive;
    return this.userRepo.save(user);
  }

  async resetTwoFactor(id: string) {
    const user = await this.findById(id);
    if (user.isAdmin) throw new ForbiddenException('Two-factor authentication cannot be reset for this account here');
    user.twoFactorEnabled = false;
    user.twoFactorSecret = '';
    return this.userRepo.save(user);
  }

  async delete(id: string) {
    const user = await this.findById(id);
    if (user.isAdmin) throw new ForbiddenException('This account cannot be deleted here');
    // Training rows reference both personal students and mentor accounts. Remove
    // those references first so deleting a user remains reliable after training
    // has been enabled, while leaving all unrelated account data untouched.
    await this.userRepo.query('DELETE FROM training_sessions WHERE "studentId" = $1 OR "accountId" = $1', [id]);
    await this.userRepo.query('DELETE FROM training_mentors WHERE "accountId" = $1', [id]);
    const result = await this.userRepo.delete(id);
    return result.affected > 0;
  }

  async updateVipLevel(id: string, level: number) {
    const user = await this.findById(id);
    if (user.isAdmin) throw new ForbiddenException('This account cannot be edited here');
    const normalizedLevel = Math.max(0, Math.min(4, Math.floor(Number(level) || 0)));
    await this.userRepo.update(id, { vipLevel: normalizedLevel });
    await this.dailyScoreService?.resetUserDailyScore(id, 'promoter_level_changed');
    await this.notificationsService.create({
      userId: id,
      type: 'info',
      title: 'Promoter level changed',
      message: 'Your promoter level has changed. Continue with the updated campaign structure.',
      metadata: { action: 'vip_status_changed', vipLevel: normalizedLevel, userRefresh: true, vipStatusChanged: true },
    });
    return this.findById(id);
  }

  async updateUser(id: string, dto: any) {
    await this.ensureUserSchema();
    const user = await this.findById(id);
    if (user.isAdmin) throw new ForbiddenException('This account cannot be edited here');

    const updates: Partial<User> = {};
    if (dto.username !== undefined) {
      const username = String(dto.username || '').trim();
      if (username.length < 3) throw new BadRequestException('Username must be at least 3 characters');
      updates.username = username;
      updates.name = username;
    }
    if (dto.vipLevel !== undefined) {
      const level = Number(dto.vipLevel);
      if (!Number.isInteger(level) || level < 0 || level > 4) throw new BadRequestException('VIP level must be between 0 and 4');
      updates.vipLevel = level;
    }
    if (dto.status !== undefined || dto.isActive !== undefined) {
      updates.isActive = dto.isActive !== undefined ? dto.isActive !== false : dto.status !== 'suspended';
    }
    if (dto.kycStatus !== undefined) {
      const status = String(dto.kycStatus);
      if (!['not_submitted', 'pending', 'approved', 'rejected', 'revoked'].includes(status)) {
        throw new BadRequestException('Invalid KYC status');
      }
      updates.kycStatus = status;
      updates.kycVerified = status === 'approved';
    }
    if (dto.balance !== undefined) {
      const balance = Number(dto.balance);
      if (!Number.isFinite(balance) || balance < 0) throw new BadRequestException('Balance must be a positive number');
      updates.balance = roundMoney(balance) as any;
    }
    if (dto.frozenBalance !== undefined) {
      const frozenBalance = Number(dto.frozenBalance);
      if (!Number.isFinite(frozenBalance) || frozenBalance < 0) throw new BadRequestException('Frozen balance must be zero or a positive number');
      updates.frozenBalance = roundMoney(frozenBalance) as any;
    }
    if (dto.totalProfit !== undefined) {
      const totalProfit = Number(dto.totalProfit);
      if (!Number.isFinite(totalProfit) || totalProfit < 0) throw new BadRequestException('Total profit must be a positive number');
      updates.totalProfit = roundMoney(totalProfit) as any;
    }
    if (dto.todayProfit !== undefined) {
      const todayProfit = Number(dto.todayProfit);
      if (!Number.isFinite(todayProfit) || todayProfit < 0) throw new BadRequestException('Today profit must be zero or a positive number');
      updates.todayProfit = roundMoney(todayProfit) as any;
    }
    if (dto.avatar !== undefined) {
      updates.avatar = String(dto.avatar || '');
    }
    if (dto.isDefaultTeamUser !== undefined) {
      updates.isDefaultTeamUser = dto.isDefaultTeamUser === true;
    }
    if (dto.operationsOverride !== undefined) {
      if (dto.operationsOverride === null || dto.operationsOverride === '') {
        updates.operationsOverride = null;
      } else {
        const operationsOverride = Number(dto.operationsOverride);
        if (!Number.isInteger(operationsOverride) || operationsOverride < 0) {
          throw new BadRequestException('Operations override must be a positive integer');
        }
        updates.operationsOverride = operationsOverride;
      }
    }

    if (Object.keys(updates).length > 0) {
      await this.userRepo.update(id, updates);
    }
    if (Object.prototype.hasOwnProperty.call(dto, 'payoutMethodAccess')) {
      await this.userRepo.query(
        `update users set "payoutMethodAccess" = $1::jsonb where id = $2`,
        [JSON.stringify(normalizeUserPayoutMethodAccess(dto.payoutMethodAccess)), id],
      );
    }
    return this.findById(id);
  }

  private userSchemaEnsured: Promise<void> | null = null;

  private ensureUserSchema() {
    if (!this.userSchemaEnsured) {
      this.userSchemaEnsured = this.userRepo.query(`
        alter table if exists users
          add column if not exists "isDefaultTeamUser" boolean not null default false,
          add column if not exists "operationsOverride" integer,
          add column if not exists "frozenBalance" numeric(18,2) not null default 0,
          add column if not exists "todayProfit" numeric(18,2) not null default 0,
          add column if not exists "currentSequenceCompleted" integer not null default 0,
          add column if not exists "currentSequenceActive" integer not null default 0,
          add column if not exists "currentSequenceTotal" integer not null default 0,
          add column if not exists "currentSequenceNumber" integer not null default 1,
          add column if not exists "payoutMethodAccess" jsonb not null default '{"crypto":true,"mobile":true,"bank":true}'::jsonb
      `).then(() => undefined).catch((err) => {
        this.userSchemaEnsured = null;
        throw err;
      });
    }
    return this.userSchemaEnsured;
  }

  private async attachPayoutMethodAccess(users: any[]) {
    if (!users.length) return users;
    const rowsResult = typeof (this.userRepo as any)?.query === 'function'
      ? await this.userRepo.query(
          `select id, "payoutMethodAccess" from users where id = any($1::uuid[])`,
          [users.map((user) => user.id)],
        )
      : [];
    const rows = Array.isArray(rowsResult) ? rowsResult : [];
    const byId = new Map(rows.map((row: any) => [row.id, normalizeUserPayoutMethodAccess(row.payoutMethodAccess)]));
    return users.map((user) => ({
      ...user,
      payoutMethodAccess: byId.get(user.id) || normalizeUserPayoutMethodAccess(null),
    }));
  }

  private async attachPayoutMethodAccessToUser(user: any) {
    const rowsResult = typeof (this.userRepo as any)?.query === 'function'
      ? await this.userRepo.query(
          `select "payoutMethodAccess" from users where id = $1`,
          [user.id],
        )
      : [];
    const rows = Array.isArray(rowsResult) ? rowsResult : [];
    const row = rows[0];
    return {
      ...user,
      payoutMethodAccess: normalizeUserPayoutMethodAccess(row?.payoutMethodAccess),
    };
  }
}

function roundMoney(value: number) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function normalizeUserPayoutMethodAccess(value: any) {
  const parsed = parseJsonObject(value);
  const enabled = (raw: any) => {
    if (raw === undefined || raw === null) return true;
    if (raw === false || raw === 0) return false;
    if (typeof raw === 'string') return !['false', '0', 'off', 'hidden', 'disabled'].includes(raw.trim().toLowerCase());
    return true;
  };
  return {
    crypto: enabled(parsed.crypto),
    mobile: enabled(parsed.mobile),
    bank: enabled(parsed.bank),
  };
}

function parseJsonObject(value: unknown): Record<string, any> {
  if (!value) return {};
  if (typeof value === 'object') return value as Record<string, any>;
  try {
    const parsed = JSON.parse(String(value));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function safeJson(value: unknown): Record<string, any> {
  if (!value) return {};
  if (typeof value === 'object') return value as Record<string, any>;
  try {
    return JSON.parse(String(value));
  } catch {
    return {};
  }
}
