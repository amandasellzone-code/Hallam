import { isMentorAccount } from '../training/mentor-account';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Transaction } from '../entities/transaction.entity';
import { User } from '../entities/user.entity';
import { UserPaymentMethod } from '../entities/user-payment-method.entity';
import { UserTrade } from '../entities/trade.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { TwoFactorService } from '../auth/two-factor.service';
import { DailyScoreService } from '../daily-score/daily-score.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Transaction) private txRepo: Repository<Transaction>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(UserPaymentMethod) private paymentMethodRepo: Repository<UserPaymentMethod>,
    @InjectRepository(PlatformSettings) private platformRepo: Repository<PlatformSettings>,
    private notificationsService: NotificationsService,
    private twoFactorService: TwoFactorService,
    private dailyScoreService?: DailyScoreService,
    private storageService?: StorageService,
  ) {}

  async getTransactions(userId: string) {
    const transactions = await this.txRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    const user = await this.userRepo.findOne({
      where: { id: userId },
      select: ['id', 'email', 'username', 'name', 'avatar'],
    });
    return Promise.all(transactions.map(async (tx) => ({
      ...tx,
      proofUrl: await this.resolveProofUrl(tx.proofUrl),
      user,
    })));
  }

  async getAllTransactions() {
    const transactions = await this.txRepo.find({ order: { createdAt: 'DESC' } });
    const userIds = [...new Set(transactions.map((tx) => tx.userId).filter(Boolean))];
    const users = userIds.length
      ? await this.userRepo.find({
          where: { id: In(userIds) },
          select: ['id', 'email', 'username', 'name', 'avatar'],
        })
      : [];
    const usersById = new Map(users.map((user) => [user.id, user]));
    return Promise.all(transactions.map(async (tx) => ({
      ...tx,
      proofUrl: await this.resolveProofUrl(tx.proofUrl),
      user: usersById.get(tx.userId) || null,
    })));
  }

  async uploadDepositProof(userId: string, file: any) {
    if (!this.storageService) {
      return { proofUrl: this.encodeDepositProofDataUrl(file) };
    }
    try {
      const stored = await this.storageService.savePrivateUpload(file, {
        bucket: 'deposit-proofs',
        folder: userId,
        prefix: 'deposit',
        maxBytes: 2 * 1024 * 1024,
        allowedMimeTypes: {
          'image/jpeg': '.jpg',
          'image/png': '.png',
          'image/webp': '.webp',
        },
      });
      return { proofUrl: stored.reference };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/private file storage is not configured|deposit proof storage is unavailable/i.test(message)) {
        return { proofUrl: this.encodeDepositProofDataUrl(file) };
      }
      throw error;
    }
  }

  async getPaymentMethods(userId: string) {
    const methods = await this.paymentMethodRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    return methods.map((method) => this.serializePaymentMethod(method));
  }

  async createPaymentMethod(userId: string, data: any) {
    if (await isMentorAccount(this.userRepo, userId)) throw new BadRequestException('Withdrawal destinations cannot be changed during training.');
    const type = String(data.type || '').trim();
    if (!['crypto', 'mobile', 'bank'].includes(type)) {
      throw new BadRequestException('Invalid payment method type');
    }
    await this.assertPayoutMethodTypeEnabled(userId, type);
    const method = this.paymentMethodRepo.create({
      userId,
      type,
      label: String(data.label || data.name || '').trim(),
      details: { ...data, userId },
    });
    return this.serializePaymentMethod(await this.paymentMethodRepo.save(method));
  }

  async updatePaymentMethod(userId: string, id: string, data: any) {
    if (await isMentorAccount(this.userRepo, userId)) throw new BadRequestException('Withdrawal destinations cannot be changed during training.');
    const method = await this.paymentMethodRepo.findOne({ where: { id, userId } });
    if (!method) throw new NotFoundException('Payment method not found');
    const { id: ignoredId, userId: ignoredUserId, createdAt, updatedAt, savedAt, details: nestedDetails, ...fields } = data || {};
    const nextType = String(fields.type || method.type);
    if (!['crypto', 'mobile', 'bank'].includes(nextType)) {
      throw new BadRequestException('Invalid payment method type');
    }
    await this.assertPayoutMethodTypeEnabled(userId, nextType);
    method.type = nextType;
    method.label = String(fields.label || method.label || '');
    method.details = {
      ...(method.details || {}),
      ...(nestedDetails && typeof nestedDetails === 'object' ? nestedDetails : {}),
      ...fields,
      userId,
    };
    return this.serializePaymentMethod(await this.paymentMethodRepo.save(method));
  }

  async deletePaymentMethod(userId: string, id: string) {
    if (await isMentorAccount(this.userRepo, userId)) throw new BadRequestException('Withdrawal destinations cannot be changed during training.');
    const result = await this.paymentMethodRepo.delete({ id, userId });
    if (!result.affected) throw new NotFoundException('Payment method not found');
    return { success: true, id };
  }

  private serializePaymentMethod(method: UserPaymentMethod) {
    return {
      ...(method.details || {}),
      id: method.id,
      userId: method.userId,
      type: method.type,
      label: method.label,
      savedAt: method.createdAt,
      updatedAt: method.updatedAt,
    };
  }

  private async assertPayoutMethodTypeEnabled(userId: string, type: string) {
    await this.ensurePayoutMethodAccessSchema();
    const row = await this.platformRepo.findOne({ where: { id: 'default' } });
    const payoutMethodTypes = {
      crypto: (row?.settings as any)?.payoutMethodTypes?.crypto !== false,
      mobile: (row?.settings as any)?.payoutMethodTypes?.mobile === true,
      bank: (row?.settings as any)?.payoutMethodTypes?.bank === true,
    } as Record<string, boolean>;
    const [userRow] = await this.userRepo.query(
      `select "payoutMethodAccess" from users where id = $1`,
      [userId],
    );
    const userAccess = {
      crypto: userRow?.payoutMethodAccess?.crypto !== false,
      mobile: userRow?.payoutMethodAccess?.mobile !== false,
      bank: userRow?.payoutMethodAccess?.bank !== false,
    } as Record<string, boolean>;
    if (payoutMethodTypes[type] !== true) {
      throw new BadRequestException('This payout method is not available. Please choose an enabled withdrawal method.');
    }
    if (userAccess[type] !== true) {
      throw new BadRequestException('This payout method is not enabled for your account. Please choose another withdrawal method.');
    }
  }

  private async isWithdrawalTwoFactorRequired() {
    const row = await this.platformRepo.findOne({ where: { id: 'default' } });
    return (row?.settings as any)?.withdrawalTwoFactorRequired !== false;
  }

  private payoutMethodAccessSchemaEnsured: Promise<void> | null = null;

  private ensurePayoutMethodAccessSchema() {
    if (!this.payoutMethodAccessSchemaEnsured) {
      this.payoutMethodAccessSchemaEnsured = this.userRepo.query(`
        alter table if exists users
          add column if not exists "payoutMethodAccess" jsonb not null default '{"crypto":true,"mobile":true,"bank":true}'::jsonb
      `).then(() => undefined).catch((err) => {
        this.payoutMethodAccessSchemaEnsured = null;
        throw err;
      });
    }
    return this.payoutMethodAccessSchemaEnsured;
  }

  async deposit(userId: string, dto: { amount: number; method: string; details?: string; proofUrl?: string }) {
    const amount = Number(dto.amount);
    if (!Number.isFinite(amount) || amount < 10) {
      throw new BadRequestException('Minimum deposit is $10');
    }
    if (!dto.method?.trim()) {
      throw new BadRequestException('Payment method is required');
    }
    const tx = this.txRepo.create({
      userId,
      type: 'deposit',
      amount,
      method: dto.method.trim(),
      details: dto.details || '',
      proofUrl: dto.proofUrl || '',
      status: 'pending',
    });
    const saved = await this.txRepo.save(tx);
    await this.notificationsService.create({
      userId,
      type: 'info',
      title: 'Deposit submitted',
      message: `Your deposit request for $${Number(dto.amount).toLocaleString('en-US')} has been submitted and is pending finance review.`,
      metadata: { transactionId: saved.id, transactionType: 'deposit' },
    });
    return saved;
  }

  async withdraw(userId: string, dto: { amount: number; method: string; details?: string; twoFactorCode?: string }) {
    const amount = Number(dto.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Withdrawal amount must be greater than zero');
    }
    if (!dto.method?.trim()) {
      throw new BadRequestException('Withdrawal method is required');
    }
    const methodDetails = safeJson(dto.details);
    const selectedMethodId = String(methodDetails.id || '').trim();
    if (!selectedMethodId) {
      throw new BadRequestException('Please select a saved withdrawal method');
    }
    const selectedMethod = await this.paymentMethodRepo.findOne({ where: { id: selectedMethodId, userId } });
    if (!selectedMethod) {
      throw new BadRequestException('Selected withdrawal method was not found. Please choose another method.');
    }
    await this.assertPayoutMethodTypeEnabled(userId, selectedMethod.type);
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (!user.kycVerified || user.kycStatus !== 'approved') {
      throw new BadRequestException('KYC approval is required before requesting withdrawals');
    }
    const dailyScore = await this.dailyScoreService?.getUserDailyScore(userId);
    if ((Number(dailyScore?.score) || 0) < 100) {
      throw new BadRequestException('Please complete your daily score at 100% before requesting withdrawals');
    }
    const withdrawalTwoFactorRequired = !(await isMentorAccount(this.userRepo, userId)) && await this.isWithdrawalTwoFactorRequired();
    if (withdrawalTwoFactorRequired && !user.twoFactorEnabled) {
      throw new BadRequestException('Two-factor authentication is required before requesting withdrawals');
    }
    if (withdrawalTwoFactorRequired) {
      await this.twoFactorService.assertValidForUser(userId, dto.twoFactorCode || '');
    }
    const availableBalance = Math.max(0, (Number(user.balance) || 0) - (Number((user as any).frozenBalance) || 0));
    if (availableBalance < amount) {
      throw new BadRequestException(`Insufficient withdrawable balance. Available for withdrawal: $${availableBalance.toFixed(2)}`);
    }

    const saved = await this.txRepo.manager.transaction(async (manager) => {
      const lockedUser = await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!lockedUser) throw new NotFoundException('User not found');
      const lockedAvailableBalance = Math.max(0, (Number(lockedUser.balance) || 0) - (Number((lockedUser as any).frozenBalance) || 0));
      if (lockedAvailableBalance < amount) {
        throw new BadRequestException(`Insufficient withdrawable balance. Available for withdrawal: $${lockedAvailableBalance.toFixed(2)}`);
      }

      lockedUser.balance = Number(lockedUser.balance) - amount;
      await manager.save(User, lockedUser);

      const tx = manager.create(Transaction, {
        userId,
        type: 'withdrawal',
        amount,
        method: selectedMethod.label || selectedMethod.type,
        details: JSON.stringify({ ...selectedMethod.details, id: selectedMethod.id, userId, type: selectedMethod.type, label: selectedMethod.label }),
        status: 'pending',
      });
      return manager.save(Transaction, tx);
    });

    await this.notificationsService.create({
      userId,
      type: 'warning',
      title: 'Withdrawal submitted',
      message: `Your withdrawal request for $${Number(dto.amount).toLocaleString('en-US')} has been submitted. The funds are reserved while your request is reviewed.`,
      metadata: { transactionId: saved.id, transactionType: 'withdrawal' },
    });
    return saved;
  }

  async approveTransaction(txId: string, requestedAmount?: number | string, txHash?: string) {
    const tx = await this.txRepo.findOne({ where: { id: txId } });
    if (!tx) throw new Error('Transaction not found');
    if (tx.status !== 'pending') {
      throw new BadRequestException('Only pending transactions can be approved');
    }
    const originalAmount = Number(tx.amount);
    let approvedAmount = originalAmount;
    if (requestedAmount !== undefined && requestedAmount !== null && requestedAmount !== '') {
      const amount = Number(requestedAmount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new BadRequestException('Approved amount must be greater than zero');
      }
      approvedAmount = amount;
      tx.amount = approvedAmount;
    }

    const cleanTxHash = String(txHash || '').trim();
    if (cleanTxHash) {
      tx.txHash = cleanTxHash;
    }
    tx.status = 'approved';
    await this.txRepo.manager.transaction(async (manager) => {
      if (tx.type === 'withdrawal' && approvedAmount > originalAmount) {
        const user = await manager.findOne(User, {
          where: { id: tx.userId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!user) throw new NotFoundException('User not found');
        const extraAmount = approvedAmount - originalAmount;
        if (Number(user.balance) < extraAmount) {
          throw new BadRequestException('Insufficient balance for the approved withdrawal amount');
        }
        user.balance = Number(user.balance) - extraAmount;
        await manager.save(User, user);
      }

      await manager.save(Transaction, tx);

      if (tx.type === 'deposit') {
        const user = await manager.findOne(User, {
          where: { id: tx.userId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!user) throw new NotFoundException('User not found');
        user.balance = Number(user.balance) + approvedAmount;
        await manager.save(User, user);
      } else if (tx.type === 'demand_payment') {
        const details = this.parseTransactionDetails(tx.details);
        const tradeId = details.tradeId || details.offerId;
        if (!tradeId) {
          throw new BadRequestException('Order payment is missing related order details');
        }
        const trade = await manager.findOne(UserTrade, {
          where: { id: tradeId, userId: tx.userId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!trade) throw new NotFoundException('Related trade not found');
        if (trade.status !== 'payment_pending') {
          throw new BadRequestException('Related trade is not pending approval');
        }
        trade.status = 'payment_approved';
        await manager.save(UserTrade, trade);
        await manager.increment(User, { id: tx.userId }, 'balance', approvedAmount);
        await manager.increment(User, { id: tx.userId }, 'totalProfit', Number(trade.netProfit) || 0);
        await this.dailyScoreService?.registerCompletedOrderWithManager(manager, tx.userId);
      } else if (tx.type === 'withdrawal' && approvedAmount < originalAmount) {
        await manager.increment(User, { id: tx.userId }, 'balance', originalAmount - approvedAmount);
      }
    });
    await this.notificationsService.create({
      userId: tx.userId,
      type: 'success',
      title: `${this.getTransactionLabel(tx.type)} approved`,
      message: `Your ${this.getTransactionLabel(tx.type).toLowerCase()} of $${Number(tx.amount).toLocaleString('en-US')} has been approved.`,
      metadata: {
        action: `${tx.type}_approved`,
        transactionId: tx.id,
        transactionType: tx.type,
        balanceRefresh: true,
      },
    });
    return tx;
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

  private async resolveProofUrl(proofUrl: string) {
    if (!proofUrl?.startsWith('supabase-private://')) return proofUrl;
    return this.storageService?.resolvePrivateUpload(proofUrl) || '';
  }

  private encodeDepositProofDataUrl(file: any) {
    if (!file?.buffer) {
      throw new BadRequestException('File is required');
    }
    if (file.size && file.size > 2 * 1024 * 1024) {
      throw new BadRequestException('File must be smaller than 2048 KB');
    }
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const mimetype = String(file.mimetype || '').toLowerCase();
    if (!allowedMimeTypes.includes(mimetype)) {
      throw new BadRequestException('Unsupported file type');
    }
    const buffer = Buffer.isBuffer(file.buffer) ? file.buffer : Buffer.from(file.buffer);
    return `data:${mimetype};base64,${buffer.toString('base64')}`;
  }

  private getTransactionLabel(type: string) {
    if (type === 'deposit') return 'Deposit';
    if (type === 'withdrawal') return 'Withdrawal';
    if (type === 'demand_payment') return 'Order payment';
    return 'Transaction';
  }

  async rejectTransaction(txId: string) {
    const tx = await this.txRepo.findOne({ where: { id: txId } });
    if (!tx) throw new Error('Transaction not found');
    if (tx.status !== 'pending') {
      throw new BadRequestException('Only pending transactions can be rejected');
    }
    tx.status = 'rejected';
    const saved = await this.txRepo.manager.transaction(async (manager) => {
      const updated = await manager.save(Transaction, tx);
      if (tx.type === 'withdrawal') {
        await manager.increment(User, { id: tx.userId }, 'balance', Number(tx.amount));
      }
      return updated;
    });
    await this.notificationsService.create({
      userId: tx.userId,
      type: 'error',
      title: `${tx.type === 'deposit' ? 'Deposit' : 'Withdrawal'} rejected`,
      message: `Your ${tx.type} of $${Number(tx.amount).toLocaleString('en-US')} was rejected. Please contact support if you need help.`,
      metadata: {
        action: `${tx.type}_rejected`,
        transactionId: tx.id,
        transactionType: tx.type,
        balanceRefresh: tx.type === 'withdrawal',
      },
    });
    return saved;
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
