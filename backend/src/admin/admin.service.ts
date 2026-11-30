import { Injectable, BadRequestException, ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThanOrEqual, Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { UserTrade } from '../entities/trade.entity';
import { Transaction } from '../entities/transaction.entity';
import { KycDoc } from '../entities/kyc.entity';
import { VipUpgrade } from '../entities/vip-upgrade.entity';
import { SupportTicket } from '../entities/ticket.entity';
import { AdminWallet } from '../entities/admin-wallet.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import { SupportContactSettings } from '../entities/support-contact.entity';
import { Notification } from '../entities/notification.entity';
import { UserPaymentMethod } from '../entities/user-payment-method.entity';
import { AssignedVehicleOrder } from '../entities/assigned-vehicle-order.entity';
import { NotificationsService } from '../notifications/notifications.service';
import {
  getMinimumBalanceForVipFromProgram,
  getVehicleVipRuleFromProgram,
  normalizeVipProgram,
  normalizeProfitPolicy,
} from '../common/vehicle-program';
import { normalizeSalaryMilestones } from '../common/salary-program';
import { DailyScoreService } from '../daily-score/daily-score.service';
import * as bcrypt from 'bcrypt';
import { money, projectCampaignSequence } from '../common/campaign-calculation';

const DEFAULT_PAYOUT_METHOD_TYPES = {
  crypto: true,
  mobile: false,
  bank: false,
};

const normalizePayoutMethodTypes = (value: any) => ({
  crypto: value?.crypto !== false,
  mobile: value?.mobile === true,
  bank: value?.bank === true,
});

const normalizeWithdrawalTwoFactorRequired = (value: any) => value !== false && value !== 'false' && value !== 0;

const normalizeUserPayoutMethodAccess = (value: any) => {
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
};

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<any>,
    @InjectRepository(UserTrade) private tradeRepo: Repository<any>,
    @InjectRepository(Transaction) private txRepo: Repository<any>,
    @InjectRepository(KycDoc) private kycRepo: Repository<any>,
    @InjectRepository(VipUpgrade) private vipRepo: Repository<any>,
    @InjectRepository(SupportTicket) private ticketRepo: Repository<any>,
    @InjectRepository(AdminWallet) private walletRepo: Repository<any>,
    @InjectRepository(PlatformSettings) private platformRepo: Repository<any>,
    @InjectRepository(SupportContactSettings) private contactsRepo: Repository<any>,
    @InjectRepository(Notification) private notifRepo: Repository<any>,
    @InjectRepository(UserPaymentMethod) private paymentMethodRepo: Repository<any>,
    @InjectRepository(AssignedVehicleOrder) private assignedVehicleOrderRepo: Repository<any>,
    private notificationsService: NotificationsService,
    private dailyScoreService?: DailyScoreService,
  ) {}

  // ═══════════════════════════════════════════
  // USERS
  // ═══════════════════════════════════════════

  async getUsers() {
    await this.ensureUserSchema();
    const users = await this.userRepo.find({ order: { createdAt: 'DESC' } });
    return this.attachPayoutMethodAccess(users);
  }

  async updateUser(id: string, data: any) {
    await this.ensureUserSchema();
    const updates: Record<string, any> = {};

    if (data.username !== undefined) {
      const username = String(data.username || '').trim();
      updates.username = username;
      updates.name = username;
    }
    if (data.kycStatus !== undefined) {
      const kycStatus = String(data.kycStatus || 'not_submitted');
      updates.kycStatus = kycStatus;
      updates.kycVerified = kycStatus === 'approved';
    }
    if (data.vipLevel !== undefined) {
      updates.vipLevel = Math.max(0, Math.min(4, Math.floor(Number(data.vipLevel) || 0)));
    }
    if (data.balance !== undefined) {
      updates.balance = Math.round((Number(data.balance) || 0) * 100) / 100;
    }
    if (data.frozenBalance !== undefined) {
      const frozenBalance = Number(data.frozenBalance);
      if (!Number.isFinite(frozenBalance) || frozenBalance < 0) {
        throw new BadRequestException('Frozen balance must be zero or a positive number');
      }
      updates.frozenBalance = Math.round(frozenBalance * 100) / 100;
    }
    if (data.totalProfit !== undefined) {
      updates.totalProfit = Math.round((Number(data.totalProfit) || 0) * 100) / 100;
    }
    if (data.todayProfit !== undefined) {
      updates.todayProfit = Math.round((Number(data.todayProfit) || 0) * 100) / 100;
    }
    if (data.isDefaultTeamUser !== undefined) {
      updates.isDefaultTeamUser = data.isDefaultTeamUser === true || data.isDefaultTeamUser === 'true';
    }
    if (Object.prototype.hasOwnProperty.call(data, 'operationsOverride')) {
      updates.operationsOverride = data.operationsOverride === null || data.operationsOverride === ''
        ? null
        : Math.max(0, Math.floor(Number(data.operationsOverride) || 0));
    }
    if (Object.prototype.hasOwnProperty.call(data, 'currentSequenceTotal')) {
      updates.currentSequenceTotal = Math.max(0, Math.floor(Number(data.currentSequenceTotal) || 0));
    }
    if (Object.prototype.hasOwnProperty.call(data, 'currentSequenceCompleted')) {
      updates.currentSequenceCompleted = Math.max(0, Math.floor(Number(data.currentSequenceCompleted) || 0));
    }
    if (Object.prototype.hasOwnProperty.call(data, 'currentSequenceActive')) {
      updates.currentSequenceActive = Math.max(0, Math.min(1, Math.floor(Number(data.currentSequenceActive) || 0)));
    }
    if (Object.prototype.hasOwnProperty.call(data, 'currentSequenceNumber')) {
      updates.currentSequenceNumber = Math.max(1, Math.floor(Number(data.currentSequenceNumber) || 1));
    }
    if (data.status !== undefined || data.isActive !== undefined) {
      const status = data.status !== undefined ? String(data.status) : undefined;
      updates.isActive = data.isActive !== undefined
        ? data.isActive === true || data.isActive === 'true'
        : status !== 'suspended';
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, 'currentSequenceTotal')
      || Object.prototype.hasOwnProperty.call(updates, 'currentSequenceCompleted')
      || Object.prototype.hasOwnProperty.call(updates, 'currentSequenceActive')
    ) {
      const effectiveTotal = Object.prototype.hasOwnProperty.call(updates, 'currentSequenceTotal')
        ? Number(updates.currentSequenceTotal) || 0
        : Number((await this.userRepo.findOne({ where: { id }, select: ['id', 'currentSequenceTotal'] as any }))?.currentSequenceTotal) || 0;
      const total = Math.max(0, Math.floor(effectiveTotal));
      updates.currentSequenceTotal = total;
      updates.currentSequenceCompleted = Math.min(
        total,
        Math.max(0, Math.floor(Number(updates.currentSequenceCompleted ?? data.currentSequenceCompleted ?? 0) || 0)),
      );
      updates.currentSequenceActive = Math.min(
        total > updates.currentSequenceCompleted ? 1 : 0,
        Math.max(0, Math.floor(Number(updates.currentSequenceActive ?? data.currentSequenceActive ?? 0) || 0)),
      );
    }

    const currentUser = await this.userRepo.findOne({ where: { id }, select: ['id', 'vipLevel'] as any });
    const shouldResetSequenceForVipChange = Object.prototype.hasOwnProperty.call(updates, 'vipLevel')
      && Number(currentUser?.vipLevel) !== Number(updates.vipLevel);

    if (Object.keys(updates).length > 0) {
      await this.userRepo.update(id, updates);
    }
    if (Object.prototype.hasOwnProperty.call(data, 'payoutMethodAccess')) {
      await this.userRepo.query(
        `update users set "payoutMethodAccess" = $1::jsonb where id = $2`,
        [JSON.stringify(normalizeUserPayoutMethodAccess(data.payoutMethodAccess)), id],
      );
    }
    if (shouldResetSequenceForVipChange) {
      await this.resetUserOrders(id, {
        reason: 'vip_change',
        title: 'VIP status changed',
        message: 'Your promoter level has changed. Confirm your new status to continue.',
        metadata: { vipLevel: updates.vipLevel, userRefresh: true, vipStatusChanged: true },
      });
    }
    const user = await this.userRepo.findOne({ where: { id } });
    return this.attachPayoutMethodAccessToUser(user);
  }

  async setUserPayoutMethodAccess(id: string, data: any) {
    await this.ensureUserSchema();
    const access = normalizeUserPayoutMethodAccess(data);
    await this.userRepo.query(
      `update users set "payoutMethodAccess" = $1::jsonb where id = $2`,
      [JSON.stringify(access), id],
    );
    const user = await this.userRepo.findOne({ where: { id } });
    return this.attachPayoutMethodAccessToUser(user);
  }

  private userSchemaEnsured: Promise<void> | null = null;

  private ensureUserSchema() {
    if (!this.userSchemaEnsured) {
      this.userSchemaEnsured = this.userRepo.query(`
        alter table if exists users
          add column if not exists "isDefaultTeamUser" boolean not null default false,
          add column if not exists "operationsOverride" integer,
          add column if not exists "currentSequenceCompleted" integer not null default 0,
          add column if not exists "currentSequenceActive" integer not null default 0,
          add column if not exists "currentSequenceTotal" integer not null default 0,
          add column if not exists "currentSequenceNumber" integer not null default 1,
          add column if not exists "frozenBalance" numeric(18,2) not null default 0,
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
    const rows = await this.userRepo.query(
      `select id, "payoutMethodAccess" from users where id = any($1::uuid[])`,
      [users.map((user) => user.id)],
    );
    const byId = new Map(rows.map((row: any) => [row.id, normalizeUserPayoutMethodAccess(row.payoutMethodAccess)]));
    return users.map((user) => ({
      ...user,
      payoutMethodAccess: byId.get(user.id) || normalizeUserPayoutMethodAccess(null),
    }));
  }

  private async attachPayoutMethodAccessToUser(user: any) {
    if (!user) return user;
    const [row] = await this.userRepo.query(
      `select "payoutMethodAccess" from users where id = $1`,
      [user.id],
    );
    return {
      ...user,
      payoutMethodAccess: normalizeUserPayoutMethodAccess(row?.payoutMethodAccess),
    };
  }

  async suspendUser(id: string) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    const newIsActive = user.isActive === false ? true : false;
    await this.userRepo.update(id, { isActive: newIsActive });
    return this.userRepo.findOne({ where: { id } });
  }

  async updateVip(id: string, level: number) {
    const normalizedLevel = Math.max(0, Math.min(4, Math.floor(Number(level) || 0)));
    await this.userRepo.update(id, { vipLevel: normalizedLevel });
    await this.dailyScoreService?.resetUserDailyScore(id, 'promoter_level_changed');
    await this.resetUserOrders(id, {
      reason: 'vip_change',
      title: 'VIP status changed',
      message: 'Your promoter level has changed. Confirm your new status to continue.',
      metadata: { vipLevel: normalizedLevel, userRefresh: true, vipStatusChanged: true },
    });
    return this.userRepo.findOne({ where: { id } });
  }

  private serializeVipUpgrade(upgrade: any) {
    let details: any = {};
    try {
      details = upgrade.adminNotes ? JSON.parse(upgrade.adminNotes) : {};
    } catch {
      details = {};
    }

    return {
      id: upgrade.id,
      userId: upgrade.userId,
      userName: upgrade.userName,
      email: upgrade.userEmail,
      fromLevel: upgrade.currentLevel,
      toLevel: upgrade.targetLevel,
      cost: Number(upgrade.cost) || 0,
      status: upgrade.status,
      proofImage: details.proofImage || '',
      paymentMethod: details.paymentMethod || '',
      paymentDetails: details.paymentDetails || {},
      requestType: details.requestType || 'balance_eligibility',
      eligibilityBalance: Number(details.eligibilityBalance) || 0,
      requiredBalance: Number(details.requiredBalance) || Number(upgrade.cost) || 0,
      createdAt: upgrade.createdAt,
    };
  }

  async getVipUpgrades() {
    const upgrades = await this.vipRepo.find({ order: { createdAt: 'DESC' } });
    return upgrades.map((upgrade: any) => this.serializeVipUpgrade(upgrade));
  }

  async getMyVipUpgrades(userId: string) {
    const upgrades = await this.vipRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    return upgrades.map((upgrade: any) => this.serializeVipUpgrade(upgrade));
  }

  async createVipUpgrade(userId: string, data: any) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (!user.kycVerified || user.kycStatus !== 'approved') {
      throw new BadRequestException('KYC approval is required before requesting a promoter level upgrade');
    }

    const targetLevel = Number(data.targetLevel ?? data.toLevel);
    if (!Number.isInteger(targetLevel) || targetLevel < 1 || targetLevel > 4) {
      throw new BadRequestException('Invalid promoter level');
    }
    if (targetLevel <= Number(user.vipLevel || 0)) {
      throw new BadRequestException('Target promoter level must be higher than current level');
    }

    const pending = await this.vipRepo.findOne({ where: { userId, status: 'pending' } });
    if (pending) throw new BadRequestException('You already have a pending promoter level request');

    const platformSettings = await this.getPlatformSettings();
    const requiredBalance = getMinimumBalanceForVipFromProgram(targetLevel, platformSettings.vipLevels);
    const userBalance = Number(user.balance) || 0;
    if (userBalance < requiredBalance) {
      throw new BadRequestException(`Your balance must be at least $${requiredBalance.toLocaleString('en-US')} to request this promoter level`);
    }

    const upgrade = this.vipRepo.create({
      userId,
      userEmail: user.email,
      userName: user.username || user.name || user.email,
      currentLevel: Number(user.vipLevel || 0),
      targetLevel,
      cost: requiredBalance,
      status: 'pending',
      adminNotes: JSON.stringify({
        requestType: 'balance_eligibility',
        eligibilityBalance: userBalance,
        requiredBalance,
      }),
    });
    const saved = await this.vipRepo.save(upgrade);

    await this.notificationsService.create({
      userId,
      type: 'info',
      title: 'Promoter level request submitted',
      message: 'Your promoter level request is under review.',
      metadata: { action: 'vip_upgrade_pending', vipUpgradeId: saved.id, targetLevel },
    });

    const admins = await this.userRepo.find({
      where: { isAdmin: true, isActive: true },
      select: ['id'],
    });
    await Promise.all(admins.map((admin: any) => this.notificationsService.create({
      userId: admin.id,
      type: 'warning',
      title: 'Promoter level request pending',
      message: `${user.username || user.email} requested a promoter level update.`,
      metadata: { action: 'admin_vip_upgrade_pending', vipUpgradeId: saved.id, userId, targetLevel },
    })));

    return this.serializeVipUpgrade(saved);
  }

  async approveVipUpgrade(id: string) {
    const upgrade = await this.vipRepo.findOne({ where: { id } });
    if (!upgrade) throw new NotFoundException('Promoter level request not found');
    if (upgrade.status !== 'pending') throw new BadRequestException('Only pending promoter level requests can be approved');

    upgrade.status = 'approved';
    const saved = await this.vipRepo.manager.transaction(async (manager) => {
      await manager.save(VipUpgrade, upgrade);
      await manager.update(User, { id: upgrade.userId }, { vipLevel: upgrade.targetLevel });
      return upgrade;
    });
    await this.dailyScoreService?.resetUserDailyScore(upgrade.userId, 'promoter_level_changed');

    await this.resetUserOrders(upgrade.userId, {
      reason: 'vip_upgrade',
      title: 'VIP status changed',
      message: 'Your promoter level has changed. Confirm your new status to continue.',
      metadata: { vipLevel: upgrade.targetLevel, userRefresh: true, vipStatusChanged: true },
    });

    await this.notificationsService.create({
      userId: upgrade.userId,
      type: 'success',
      title: 'Promoter level activated',
      message: 'Your new promoter level is now active.',
      metadata: {
        action: 'vip_upgrade_approved',
        vipUpgradeId: upgrade.id,
        vipLevel: upgrade.targetLevel,
        userRefresh: true,
      },
    });

    return this.serializeVipUpgrade(saved);
  }

  async rejectVipUpgrade(id: string) {
    const upgrade = await this.vipRepo.findOne({ where: { id } });
    if (!upgrade) throw new NotFoundException('Promoter level request not found');
    if (upgrade.status !== 'pending') throw new BadRequestException('Only pending promoter level requests can be rejected');

    upgrade.status = 'rejected';
    const saved = await this.vipRepo.save(upgrade);
    await this.notificationsService.create({
      userId: upgrade.userId,
      type: 'error',
      title: 'Promoter level request rejected',
      message: 'Your promoter level request was not approved. Please contact support if you need help.',
      metadata: { action: 'vip_upgrade_rejected', vipUpgradeId: upgrade.id },
    });

    return this.serializeVipUpgrade(saved);
  }

  async deleteUser(id: string) {
    // Training rows reference both personal students and mentor accounts.
    // Clear those references before deleting the user record.
    await this.userRepo.query('DELETE FROM training_sessions WHERE "studentId" = $1 OR "accountId" = $1', [id]);
    await this.userRepo.query('DELETE FROM training_mentors WHERE "accountId" = $1', [id]);
    const result = await this.userRepo.delete(id);
    if (result.affected === 0) throw new NotFoundException('User not found');
    return { success: true, id };
  }

  async getUserPaymentMethods(userId: string) {
    const methods = await this.paymentMethodRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    return methods.map((method: any) => ({
      ...(method.details || {}),
      id: method.id,
      userId: method.userId,
      type: method.type,
      label: method.label,
      savedAt: method.createdAt,
      updatedAt: method.updatedAt,
    }));
  }

  // ═════════════════════════════════════════════════════════════════════════
  // ASSIGNED VEHICLE ORDERS
  // ═════════════════════════════════════════════════════════════════════════

  async updateUserPaymentMethod(userId: string, methodId: string, data: any) {
    const method = await this.paymentMethodRepo.findOne({ where: { id: methodId, userId } });
    if (!method) throw new NotFoundException('Payment method not found');
    const {
      id: _id,
      userId: _userId,
      createdAt: _createdAt,
      updatedAt: _updatedAt,
      savedAt: _savedAt,
      details: nestedDetails,
      ...fields
    } = data || {};
    const type = String(fields.type || method.type || '').trim();
    if (!['crypto', 'mobile', 'bank'].includes(type)) {
      throw new BadRequestException('Invalid payment method type');
    }
    method.type = type;
    method.label = String(fields.label || '').trim();
    method.details = {
      ...(method.details || {}),
      ...(nestedDetails && typeof nestedDetails === 'object' ? nestedDetails : {}),
      ...fields,
      type,
      label: method.label,
      userId,
    };
    const saved = await this.paymentMethodRepo.save(method);
    return {
      ...(saved.details || {}),
      id: saved.id,
      userId: saved.userId,
      type: saved.type,
      label: saved.label,
      savedAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  }

  async deleteUserPaymentMethod(userId: string, methodId: string) {
    const result = await this.paymentMethodRepo.delete({ id: methodId, userId });
    if (!result.affected) throw new NotFoundException('Payment method not found');
    return { success: true, id: methodId };
  }

  async getAssignedVehicleOrders(userId?: string) {
    const where = userId ? { userId } : {};
    const orders = await this.assignedVehicleOrderRepo.find({
      where,
      order: { createdAt: 'DESC' },
      relations: ['user'],
    });
    if (!userId) return orders;
    const preview = await this.previewVehicleOrders(userId);
    return orders.map(order => {
      if (!['pending', 'active'].includes(order.status)) return order;
      const position = preview.positions.find(row => row.sequencePosition === Number(order.sequencePosition));
      if (!position) return order;
      return {
        ...order,
        projectedBalance: position.balanceAfterBuy,
        projectedNegativeBalance: position.projectedNegativeBalance,
        metadata: {
          ...order.metadata,
          profit: position.profit,
          profitMultiplier: position.profitMultiplier,
          estimatedBalanceBeforeAssigned: position.balanceBeforeBuy,
          balanceAfterFulfill: position.balanceAfterFulfill,
        },
      };
    });
  }

  async previewVehicleOrders(userId: string, draft?: { sequencePosition?: number; overridePrice?: number }) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const settings = await this.getPlatformSettings();
    const vipLevel = Number(user.vipLevel) || 0;
    const rule = getVehicleVipRuleFromProgram(vipLevel, settings.vipLevels);
    const sequenceTotal = rule.sequenceSize;
    const assignedOrders = await this.assignedVehicleOrderRepo.find({
      where: { userId, status: In(['pending', 'active']) },
      order: { sequencePosition: 'ASC', createdAt: 'ASC' },
    });
    const activeTrade = await this.tradeRepo.findOne({
      where: { userId, status: In(['buying', 'payment_pending']) },
      order: { createdAt: 'DESC' },
    });
    let orders = assignedOrders;
    if (Number(draft?.overridePrice) > 0) {
      if (!Number.isFinite(Number(draft.overridePrice))) throw new BadRequestException('Invalid campaign price');
      const position = Number(draft?.sequencePosition);
      if (!Number.isInteger(position) || position < 1 || position > sequenceTotal) {
        throw new BadRequestException(`Sequence position must be between 1 and ${sequenceTotal}`);
      }
      orders = [
        ...assignedOrders.filter(order => Number(order.sequencePosition) !== position || order.status === 'active'),
        { sequencePosition: position, overridePrice: money(Number(draft.overridePrice)), status: 'pending' },
      ];
    }
    return projectCampaignSequence({
      balance: Number(user.balance) || 0,
      completed: Number(user.currentSequenceCompleted) || 0,
      sequenceTotal,
      userId,
      sequenceNumber: Math.max(1, Number(user.currentSequenceNumber) || 1),
      date: new Date().toISOString().slice(0, 10),
      vipLevel,
      rule,
      policy: normalizeProfitPolicy(settings.profitPolicy),
      assignedOrders: orders,
      activeTrade,
    });
  }

  async assignVehicleOrder(data: any) {
    const userId = String(data.userId || '').trim();
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const vipLevel = Number(user.vipLevel) || 0;
    const platformSettings = await this.getPlatformSettings();
    const rule = getVehicleVipRuleFromProgram(vipLevel, platformSettings.vipLevels);
    const sequencePosition = Number(data.sequencePosition);
    if (!Number.isInteger(sequencePosition) || sequencePosition < 1 || sequencePosition > rule.sequenceSize) {
      throw new BadRequestException(`Sequence position must be between 1 and ${rule.sequenceSize} for this promoter level`);
    }

    const overridePrice = money(Number(data.overridePrice));
    if (!Number.isFinite(overridePrice) || overridePrice <= 0) {
      throw new BadRequestException('Reserved campaign value must be greater than zero');
    }

    const title = String(data.title || '').trim();
    if (!title) throw new BadRequestException('Car title is required');

    const currentBalance = Number(user.balance) || 0;
    const preview = await this.previewVehicleOrders(userId, { sequencePosition, overridePrice });
    const calculation = preview.positions.find(position => position.sequencePosition === sequencePosition);
    if (!calculation || sequencePosition < preview.nextExecutionPosition) {
      throw new BadRequestException('This campaign position has already been completed');
    }
    const estimatedBalanceBeforeAssigned = calculation.balanceBeforeBuy;
    const projectedBalance = calculation.balanceAfterBuy;
    const projectedNegativeBalance = calculation.projectedNegativeBalance;
    const profit = calculation.profit;

    const existing = await this.assignedVehicleOrderRepo.findOne({
      where: {
        userId,
        sequencePosition,
        status: In(['pending', 'active']),
      },
    });
    if (existing) {
      throw new BadRequestException(`This user already has an open reserved campaign at position ${sequencePosition}`);
    }

    const order = this.assignedVehicleOrderRepo.create({
      userId,
      vehicleId: String(data.vehicleId || '').trim(),
      title,
      category: String(data.category || 'Vehicle').trim() || 'Vehicle',
      vipLevel,
      sequencePosition,
      overridePrice,
      projectedBalance,
      projectedNegativeBalance,
      sourceUrl: String(data.sourceUrl || '').trim(),
      image: String(data.image || '').trim(),
      status: 'pending',
      metadata: {
        ...(data.metadata || {}),
        profit,
        profitMultiplier: calculation.profitMultiplier,
        baseNetProfit: calculation.baseProfit.netProfit,
        priorityNetProfit: profit.netProfit,
        balanceAfterFulfill: calculation.balanceAfterFulfill,
        currentBalance,
        estimatedBalanceBeforeAssigned,
        projectedBalance,
        projectedNegativeBalance,
        assignedBy: 'admin',
      },
    });

    return this.assignedVehicleOrderRepo.save(order);
  }

  async cancelAssignedVehicleOrder(id: string) {
    const order = await this.assignedVehicleOrderRepo.findOne({ where: { id } });
    if (!order) throw new NotFoundException('Reserved campaign not found');
    if (order.status === 'consumed') {
      throw new BadRequestException('Consumed reserved campaigns cannot be cancelled');
    }
    order.status = 'cancelled';
    return this.assignedVehicleOrderRepo.save(order);
  }

  async resetUserOrders(userId: string, options: { reason?: string; message?: string; title?: string; metadata?: Record<string, any> } = {}) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const resetStart = await this.getCurrentSequenceResetStart(userId);
    const resetAt = new Date().toISOString();
    const result = await this.userRepo.manager.transaction(async (manager) => {
      const sequenceTrades = await manager.find(UserTrade, {
        where: {
          userId,
          status: In(['buying', 'ready_to_fulfill', 'payment_pending', 'payment_approved']),
          createdAt: MoreThanOrEqual(resetStart),
        },
        order: { createdAt: 'ASC' },
      });

      const platformSettings = await this.getPlatformSettings();
      const sequenceSize = getVehicleVipRuleFromProgram(Number(user.vipLevel) || 0, platformSettings.vipLevels).sequenceSize;
      const approvedSequenceOrders = sequenceTrades.filter((trade) => trade.status === 'payment_approved');
      const openSequenceOrders = sequenceTrades.filter((trade) => ['buying', 'ready_to_fulfill', 'payment_pending'].includes(trade.status));

      const openAssignedOrders = await manager.find(AssignedVehicleOrder, {
        where: [
          { userId, status: 'pending' },
          { userId, status: 'active' },
        ],
      });
      await manager.update(User, { id: userId }, {
        currentSequenceCompleted: 0,
        currentSequenceActive: 0,
        currentSequenceTotal: sequenceSize,
        currentSequenceNumber: 1,
      });

      return {
        alreadyReset: false,
        cancelledAssignedOrders: 0,
        preservedAssignedOrders: openAssignedOrders.length,
        preservedCompletedOrders: approvedSequenceOrders.length,
        detachedOpenOrders: openSequenceOrders.length,
        resetIncomplete: openSequenceOrders.length > 0 || approvedSequenceOrders.length < sequenceSize,
        sequenceSize,
      };
    });

    await this.notificationsService.create({
      userId,
      type: 'info',
      title: options.title || 'Review sequence reset',
      message: options.message || 'Your campaign sequence has been reset. Every completed campaign profit remains permanently credited to your balance.',
      metadata: {
        action: 'order_sequence_reset',
        reason: options.reason || 'admin_reset',
        ...(options.metadata || {}),
        cancelledAssignedOrders: result.cancelledAssignedOrders,
        preservedAssignedOrders: result.preservedAssignedOrders,
        preservedCompletedOrders: result.preservedCompletedOrders,
        detachedOpenOrders: result.detachedOpenOrders,
        resetIncomplete: result.resetIncomplete,
        sequenceSize: result.sequenceSize,
        profitPreserved: true,
        balanceRefresh: true,
        userRefresh: true,
      },
    });

    return {
      success: true,
      alreadyReset: false,
      userId,
      ...result,
    };
  }

  private async getCurrentSequenceResetStart(userId: string) {
    const previousReset = await this.notifRepo.findOne({
      where: { userId, title: In(['Review sequence reset', 'VIP status changed']) },
      order: { createdAt: 'DESC' },
    });
    if (previousReset?.createdAt) return previousReset.createdAt;
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  async clearNegativeOrder(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (Number(user.balance) < 0) {
      throw new BadRequestException('User still has a required balance. Approve enough deposit before clearing the campaign.');
    }

    const trade = await this.tradeRepo.findOne({
      where: { userId, status: In(['buying', 'payment_pending']) },
      order: { createdAt: 'DESC' },
    });
    if (!trade) {
      throw new BadRequestException('No active reserved campaign to clear for this user.');
    }

    return {
      trade,
      user,
      readyForUserCompletion: true,
      message: 'Required balance is cleared. The user must complete the active campaign manually.',
    };
  }

  async getDailyScore(userId: string) {
    return this.dailyScoreService?.getUserDailyScore(userId);
  }

  async setDailyScore(userId: string, score: number, note?: string) {
    return this.dailyScoreService?.setUserDailyScore(userId, score, note);
  }

  // ═══════════════════════════════════════════
  // BALANCE / PROFIT / BONUS
  // ═══════════════════════════════════════════

  async adjustBalance(id: string, amount: number, reason?: string) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount)) throw new BadRequestException('Invalid amount');

    const current = Number(user.balance) || 0;
    const roundedAmount = Math.round(parsedAmount * 100) / 100;
    const newBalance = Math.round((current + roundedAmount) * 100) / 100;

    if (roundedAmount > 0) {
      await this.userRepo.manager.transaction(async (manager) => {
        await manager.update(User, { id }, { balance: newBalance as any });
        const tx = manager.create(Transaction, {
          userId: id,
          type: 'deposit',
          amount: roundedAmount,
          status: 'approved',
          method: 'Cryptocurrency',
          details: JSON.stringify({ approvedAmount: roundedAmount }),
          proofUrl: '',
          txHash: '',
        });
        const savedTx = await manager.save(Transaction, tx);
        const notif = manager.create(Notification, {
          userId: id,
          isBroadcast: false,
          type: 'success',
          title: 'Deposit approved',
          message: `Your deposit of $${roundedAmount.toLocaleString('en-US')} has been approved.`,
          metadata: JSON.stringify({
            action: 'deposit_approved',
            transactionId: savedTx.id,
            transactionType: 'deposit',
            amount: roundedAmount,
            balanceRefresh: true,
          }),
          read: false,
        });
        await manager.save(Notification, notif);
      });
    } else {
      await this.userRepo.update(id, { balance: newBalance });
    }

    return this.userRepo.findOne({ where: { id } });
  }

  async setBalance(id: string, balance: number, reason?: string) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (typeof balance !== 'number' || isNaN(balance)) {
      throw new BadRequestException('Balance must be a valid number');
    }

    await this.userRepo.update(id, { balance: Math.round(balance * 100) / 100 });

    return this.userRepo.findOne({ where: { id } });
  }

  async setFrozenBalance(id: string, frozenBalance: number, reason?: string) {
    await this.ensureUserSchema();
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (typeof frozenBalance !== 'number' || isNaN(frozenBalance) || frozenBalance < 0) {
      throw new BadRequestException('Frozen balance must be zero or a positive number');
    }

    const nextFrozenBalance = Math.round(frozenBalance * 100) / 100;
    await this.userRepo.update(id, { frozenBalance: nextFrozenBalance });

    return this.userRepo.findOne({ where: { id } });
  }

  async adjustProfit(id: string, amount: number, reason?: string) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (typeof amount !== 'number' || isNaN(amount)) throw new BadRequestException('Invalid amount');

    const current = Number(user.totalProfit) || 0;
    const newProfit = Math.max(0, current + amount);
    await this.userRepo.update(id, { totalProfit: newProfit });

    return this.userRepo.findOne({ where: { id } });
  }

  async grantBonus(id: string, amount: number, reason?: string) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (!amount || amount <= 0) throw new BadRequestException('Bonus amount must be positive');

    const newBalance = (Number(user.balance) || 0) + amount;
    const newProfit = (Number(user.totalProfit) || 0) + amount;
    await this.userRepo.update(id, { balance: newBalance, totalProfit: newProfit });

    await this.createNotification(id, {
      type: 'success',
      title: 'Bonus credited',
      message: reason
        ? `A bonus of $${amount.toFixed(2)} has been added to your Hallam Station balance. ${reason}`
        : `A bonus of $${amount.toFixed(2)} has been added to your Hallam Station balance.`,
    });

    return this.userRepo.findOne({ where: { id } });
  }

  // ═══════════════════════════════════════════
  // NOTIFICATIONS
  // ═══════════════════════════════════════════

  async notifyUser(id: string, title: string, message: string, type = 'info') {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    await this.createNotification(id, { type, title, message });
    return { success: true, userId: id };
  }

  async notifyAll(title: string, message: string, type = 'info') {
    const notif = this.notifRepo.create({
      userId: null,
      isBroadcast: true,
      type,
      title,
      message,
      metadata: JSON.stringify({ action: 'admin_broadcast' }),
      read: false,
    });
    await this.notifRepo.save(notif);
    return { success: true, broadcast: true };
  }

  private async createNotification(userId: string, data: { type: string; title: string; message: string }) {
    const notif = this.notifRepo.create({
      userId,
      isBroadcast: false,
      type: data.type,
      title: data.title,
      message: data.message,
      metadata: JSON.stringify({ action: 'admin_action' }),
      read: false,
    });
    return this.notifRepo.save(notif);
  }

  // ═══════════════════════════════════════════
  // PLATFORM SETTINGS
  // ═══════════════════════════════════════════

  async getPlatformSettings() {
    const row = await this.platformRepo.findOne({ where: { id: 'default' } });
    if (!row) {
      return {
        profitPolicy: normalizeProfitPolicy(undefined),
        vipLevels: normalizeVipProgram(undefined),
        salaryMilestones: normalizeSalaryMilestones(undefined),
        payoutMethodTypes: normalizePayoutMethodTypes(DEFAULT_PAYOUT_METHOD_TYPES),
        withdrawalTwoFactorRequired: true,
      };
    }
    const settings = {
      ...(row.settings || {}),
      profitPolicy: normalizeProfitPolicy(row.settings?.profitPolicy),
      vipLevels: normalizeVipProgram(row.settings?.vipLevels),
      salaryMilestones: normalizeSalaryMilestones(row.settings?.salaryMilestones),
      payoutMethodTypes: normalizePayoutMethodTypes(row.settings?.payoutMethodTypes || DEFAULT_PAYOUT_METHOD_TYPES),
      withdrawalTwoFactorRequired: normalizeWithdrawalTwoFactorRequired(row.settings?.withdrawalTwoFactorRequired),
    };
    const legacyDashboardVideos = new Set([
      '/videos/dashboard-promo.mp4',
      '/videos/dashboard-promo-v2.mp4',
      '/videos/marketflow-ai-promo.mp4',
      '/videos/marketflow-realistic-promo.mp4',
    ]);
    if (!settings.dashboardVideo || legacyDashboardVideos.has(String(settings.dashboardVideo))) {
      row.settings = {
        ...settings,
        dashboardVideo: '/videos/marketflow-dealer-dashboard.mp4',
      };
      const saved = await this.platformRepo.save(row);
      return saved.settings;
    }
    return settings;
  }

  async updatePlatformSettings(settings: any) {
    let row = await this.platformRepo.findOne({ where: { id: 'default' } });
    if (!row) row = this.platformRepo.create({ id: 'default', settings: {} });
    const incoming = settings || {};
    const hasWelcomeBonusFlag = Object.prototype.hasOwnProperty.call(incoming, 'welcomeBonusEnabled');
    row.settings = {
      ...(row.settings || {}),
      ...incoming,
      ...(hasWelcomeBonusFlag
        ? { welcomeBonusEnabled: incoming.welcomeBonusEnabled === true || incoming.welcomeBonusEnabled === 1 || incoming.welcomeBonusEnabled === 'true' }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(incoming, 'profitPolicy')
        ? { profitPolicy: normalizeProfitPolicy(incoming.profitPolicy) }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(incoming, 'vipLevels')
        ? { vipLevels: normalizeVipProgram(incoming.vipLevels) }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(incoming, 'salaryMilestones')
        ? { salaryMilestones: normalizeSalaryMilestones(incoming.salaryMilestones) }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(incoming, 'payoutMethodTypes')
        ? { payoutMethodTypes: normalizePayoutMethodTypes(incoming.payoutMethodTypes) }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(incoming, 'withdrawalTwoFactorRequired')
        ? { withdrawalTwoFactorRequired: normalizeWithdrawalTwoFactorRequired(incoming.withdrawalTwoFactorRequired) }
        : {}),
    };
    const saved = await this.platformRepo.save(row);
    return {
      ...(saved.settings || {}),
      profitPolicy: normalizeProfitPolicy(saved.settings?.profitPolicy),
      vipLevels: normalizeVipProgram(saved.settings?.vipLevels),
      salaryMilestones: normalizeSalaryMilestones(saved.settings?.salaryMilestones),
      payoutMethodTypes: normalizePayoutMethodTypes(saved.settings?.payoutMethodTypes || DEFAULT_PAYOUT_METHOD_TYPES),
      withdrawalTwoFactorRequired: normalizeWithdrawalTwoFactorRequired(saved.settings?.withdrawalTwoFactorRequired),
    };
  }

  async updateAdminCredentials(
    adminId: string,
    data: { currentPassword?: string; email?: string; newPassword?: string },
  ) {
    const admin = await this.userRepo.findOne({ where: { id: adminId, isAdmin: true } });
    if (!admin) throw new NotFoundException('Account not found');
    if (!data.currentPassword || !(await bcrypt.compare(data.currentPassword, admin.passwordHash))) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const nextEmail = String(data.email || admin.email).trim().toLowerCase();
    const nextPassword = String(data.newPassword || '');
    const emailChanged = nextEmail !== admin.email;
    if (!nextEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      throw new BadRequestException('Enter a valid email address');
    }
    if (emailChanged) {
      const duplicate = await this.userRepo.findOne({ where: { email: nextEmail } });
      if (duplicate && duplicate.id !== admin.id) {
        throw new ConflictException('Email already registered');
      }
      admin.email = nextEmail;
      admin.emailVerified = true;
    }
    if (nextPassword) {
      this.assertStrongAdminPassword(nextPassword);
      admin.passwordHash = await bcrypt.hash(nextPassword, 12);
    }
    if (!emailChanged && !nextPassword) {
      throw new BadRequestException('Enter a new email or password');
    }

    admin.refreshTokenHash = '';
    await this.userRepo.save(admin);
    return {
      success: true,
      email: admin.email,
      sessionsRevoked: true,
      message: 'Sign-in details updated. All previous sessions have ended.',
    };
  }

  private assertStrongAdminPassword(password: string) {
    const valid = password.length >= 12
      && /[A-Z]/.test(password)
      && /[a-z]/.test(password)
      && /[0-9]/.test(password)
      && /[^A-Za-z0-9]/.test(password);
    if (!valid) {
      throw new BadRequestException('Password must contain at least 12 characters, uppercase, lowercase, number, and symbol');
    }
  }

  // ═══════════════════════════════════════════
  // SUPPORT CONTACTS
  // ═══════════════════════════════════════════

  async getSupportContacts() {
    await this.ensureSupportContactsSchema();
    const row = await this.contactsRepo.findOne({ where: { id: 'default' } });
    if (!row) {
      return {
        email: 'support@hallam.services',
        emailEnabled: false,
        emailResponse: '1-24 hours',
        liveChat: 'Open live chat',
        liveChatEnabled: false,
        liveChatResponse: 'Avg. 15 min',
        phone: '',
        phoneHours: '',
        whatsappLabel: 'WhatsApp Support',
        whatsappEnabled: false,
        whatsappUrl: '',
        telegramLabel: 'Telegram Support',
        telegramEnabled: false,
        telegramUrl: '',
        faqEnabled: false,
      };
    }
    return {
      email: row.email,
      emailEnabled: row.emailEnabled,
      emailResponse: row.emailResponse,
      liveChat: row.liveChat,
      liveChatEnabled: row.liveChatEnabled,
      liveChatResponse: row.liveChatResponse,
      phone: row.phone,
      phoneHours: row.phoneHours,
      whatsappLabel: row.whatsappLabel,
      whatsappEnabled: row.whatsappEnabled,
      whatsappUrl: row.whatsappUrl,
      telegramLabel: row.telegramLabel,
      telegramEnabled: row.telegramEnabled,
      telegramUrl: row.telegramUrl,
      faqEnabled: row.faqEnabled,
    };
  }

  async updateSupportContacts(data: any) {
    await this.ensureSupportContactsSchema();
    let row = await this.contactsRepo.findOne({ where: { id: 'default' } });
    if (!row) row = this.contactsRepo.create({ id: 'default' });
    row.email = data.email ?? row.email ?? 'support@hallam.services';
    row.emailEnabled = data.emailEnabled ?? row.emailEnabled ?? false;
    row.emailResponse = data.emailResponse ?? row.emailResponse ?? '1-24 hours';
    row.liveChat = data.liveChat ?? row.liveChat ?? 'Open live chat';
    row.liveChatEnabled = data.liveChatEnabled ?? row.liveChatEnabled ?? false;
    row.liveChatResponse = data.liveChatResponse ?? row.liveChatResponse ?? 'Avg. 15 min';
    row.phone = data.phone ?? row.phone ?? '';
    row.phoneHours = data.phoneHours ?? row.phoneHours ?? '';
    row.whatsappLabel = data.whatsappLabel ?? row.whatsappLabel ?? 'WhatsApp Support';
    row.whatsappEnabled = data.whatsappEnabled ?? row.whatsappEnabled ?? false;
    row.whatsappUrl = data.whatsappUrl ?? row.whatsappUrl ?? '';
    row.telegramLabel = data.telegramLabel ?? row.telegramLabel ?? 'Telegram Support';
    row.telegramEnabled = data.telegramEnabled ?? row.telegramEnabled ?? false;
    row.telegramUrl = data.telegramUrl ?? row.telegramUrl ?? '';
    row.faqEnabled = data.faqEnabled ?? row.faqEnabled ?? false;
    const saved = await this.contactsRepo.save(row);
    return {
      email: saved.email,
      emailEnabled: saved.emailEnabled,
      emailResponse: saved.emailResponse,
      liveChat: saved.liveChat,
      liveChatEnabled: saved.liveChatEnabled,
      liveChatResponse: saved.liveChatResponse,
      phone: saved.phone,
      phoneHours: saved.phoneHours,
      whatsappLabel: saved.whatsappLabel,
      whatsappEnabled: saved.whatsappEnabled,
      whatsappUrl: saved.whatsappUrl,
      telegramLabel: saved.telegramLabel,
      telegramEnabled: saved.telegramEnabled,
      telegramUrl: saved.telegramUrl,
      faqEnabled: saved.faqEnabled,
    };
  }

  private supportContactsSchemaEnsured: Promise<void> | null = null;

  private ensureSupportContactsSchema() {
    if (!this.supportContactsSchemaEnsured) {
      this.supportContactsSchemaEnsured = this.contactsRepo.query(`
        alter table if exists support_contacts
          add column if not exists "emailEnabled" boolean not null default false,
          add column if not exists "liveChatEnabled" boolean not null default false,
          add column if not exists "whatsappEnabled" boolean not null default false,
          add column if not exists "telegramEnabled" boolean not null default false,
          add column if not exists "faqEnabled" boolean not null default false
      `).then(() => undefined).catch((err) => {
        this.supportContactsSchemaEnsured = null;
        throw err;
      });
    }
    return this.supportContactsSchemaEnsured;
  }

  // ═══════════════════════════════════════════
  // WALLETS
  // ═══════════════════════════════════════════

  async getWallets() {
    return this.walletRepo.find({ order: { createdAt: 'DESC' } });
  }

  // ✅ Route publique — retourne tous les wallets actifs pour WalletPage
  async getPublicPaymentMethods() {
    const wallets = await this.walletRepo.find({ order: { createdAt: 'DESC' } });
    // isActive est le vrai nom du champ dans l'entité AdminWallet
    return wallets.filter((w: any) => w.isActive !== false);
  }

  async getPublicPayoutMethodTypes(userId?: string) {
    const settings = await this.getPlatformSettings();
    const payoutMethodTypes = normalizePayoutMethodTypes(settings?.payoutMethodTypes || DEFAULT_PAYOUT_METHOD_TYPES);
    let userAccess = normalizeUserPayoutMethodAccess(null);
    if (userId) {
      await this.ensureUserSchema();
      const [row] = await this.userRepo.query(
        `select "payoutMethodAccess" from users where id = $1`,
        [userId],
      );
      userAccess = normalizeUserPayoutMethodAccess(row?.payoutMethodAccess);
    }
    return [
      { id: 'crypto', type: 'crypto', name: 'Cryptocurrency', active: payoutMethodTypes.crypto && userAccess.crypto },
      { id: 'mobile', type: 'mobile', name: 'Mobile Transfer', active: payoutMethodTypes.mobile && userAccess.mobile },
      { id: 'bank', type: 'bank', name: 'Bank Transfer', active: payoutMethodTypes.bank && userAccess.bank },
    ].filter((method) => method.active);
  }

  async addWallet(data: any) {
    // ✅ address est optionnel pour mobile/bank — on met '' par défaut
    const wallet = this.walletRepo.create({
      address: '',
      ...data,
    });
    return this.walletRepo.save(wallet);
  }

  async updateWallet(id: string, data: any) {
    await this.walletRepo.update(id, data);
    return this.walletRepo.findOne({ where: { id } });
  }

  async deleteWallet(id: string) {
    await this.walletRepo.delete(id);
    return { success: true };
  }

  // ═══════════════════════════════════════════
  // TICKETS
  // ═══════════════════════════════════════════

  async getTickets() {
    return this.ticketRepo.find({ order: { createdAt: 'DESC' } });
  }

  async createTicket(data: any) {
    const ticket = this.ticketRepo.create(data);
    return this.ticketRepo.save(ticket);
  }

  async replyToTicket(id: string, reply: string) {
    await this.ticketRepo.update(id, { adminReply: reply, status: 'in_progress' });
    return this.ticketRepo.findOne({ where: { id } });
  }

  async updateTicketStatus(id: string, status: string) {
    if (!['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
      throw new BadRequestException('Invalid ticket status');
    }
    await this.ticketRepo.update(id, { status });
    return this.ticketRepo.findOne({ where: { id } });
  }

  async closeTicket(id: string) {
    await this.ticketRepo.update(id, { status: 'closed' });
    return this.ticketRepo.findOne({ where: { id } });
  }
}

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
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
  if (typeof value !== 'string') return value as Record<string, any>;
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}
