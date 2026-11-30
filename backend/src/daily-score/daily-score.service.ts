import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { UserDailyScore } from '../entities/user-daily-score.entity';
import { UserTrade } from '../entities/trade.entity';
import { User } from '../entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { getVehicleVipRuleFromProgram } from '../common/vehicle-program';
import { KycDoc } from '../entities/kyc.entity';
import { Transaction } from '../entities/transaction.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import {
  BusinessTimeZone,
  getBusinessDateKey,
  getBusinessTimeZone,
  getKycResidenceCountry,
} from '../common/business-time';

const DAILY_SEQUENCE_INCREMENTS = [32, 32, 31];

function sequenceCompletionCopy(completedSequences: number, score: number) {
  const label = completedSequences === 1 ? '1st' : completedSequences === 2 ? '2nd' : '3rd';
  return {
    title: `${label} sequence completed`,
    message: completedSequences >= 3
      ? '3rd sequence of the day completed. Daily target complete. Please contact customer service for the next reset.'
      : `${label} sequence of the day completed. Please contact customer service to reset your campaigns.`,
    score,
  };
}

@Injectable()
export class DailyScoreService {
  constructor(
    @InjectRepository(UserDailyScore) private scoreRepo: Repository<UserDailyScore>,
    @InjectRepository(UserTrade) private tradeRepo: Repository<UserTrade>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @Optional() @InjectRepository(KycDoc) private kycRepo: Repository<KycDoc>,
    @InjectRepository(Transaction) private txRepo: Repository<Transaction>,
    @InjectRepository(PlatformSettings) private platformRepo: Repository<PlatformSettings>,
    private notificationsService: NotificationsService,
  ) {}

  async getUserDailyScore(userId: string) {
    return this.registerCompletedOrder(userId);
  }

  async setUserDailyScore(userId: string, score: number, note?: string) {
    const value = Number(score);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new BadRequestException('Daily score must be between 0 and 100');
    }

    await this.registerCompletedOrder(userId);
    const timeZone = await this.getUserTimeZone(userId);
    const row = await this.getOrCreateToday(userId, timeZone);
    row.score = roundPercent(value);
    row.metadata = {
      ...(row.metadata || {}),
      adminAdjustedAt: new Date().toISOString(),
      adminNote: note || '',
    };
    const saved = await this.scoreRepo.save(row);

    return this.serialize(saved);
  }

  async resetUserDailyScore(userId: string, note?: string) {
    const timeZone = await this.getUserTimeZone(userId);
    const row = await this.getOrCreateToday(userId, timeZone);
    const today = getBusinessDateKey(new Date(), timeZone);
    const approvedPayments = await this.txRepo.find({
      where: { userId, type: 'demand_payment', status: 'approved' },
      select: ['id', 'createdAt'],
    });
    const approvedToday = approvedPayments.filter(payment => (
      getBusinessDateKey(payment.createdAt, timeZone) === today
    )).length;
    row.score = 0;
    row.completedSequences = 0;
    row.metadata = {
      ...(row.metadata || {}),
      resetAt: new Date().toISOString(),
      resetNote: note || '',
      baselineApprovedOrdersToday: approvedToday,
    };
    return this.serialize(await this.scoreRepo.save(row));
  }

  async registerCompletedOrder(userId: string) {
    const timeZone = await this.getUserTimeZone(userId);
    const result = await this.scoreRepo.manager.transaction(async manager => {
      const scoreRepo = manager.getRepository(UserDailyScore);
      const txRepo = manager.getRepository(Transaction);
      const userRepo = manager.getRepository(User);
      const today = getBusinessDateKey(new Date(), timeZone);
      let row = await scoreRepo.findOne({
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!row) {
        row = scoreRepo.create({
          userId,
          scoreDate: today,
          score: 0,
          completedSequences: 0,
          metadata: {},
        });
        row = await scoreRepo.save(row);
      } else if (row.scoreDate !== today) {
        row.scoreDate = today;
        row.score = 0;
        row.completedSequences = 0;
        row.metadata = { ...(row.metadata || {}), resetAt: new Date().toISOString() };
        row = await scoreRepo.save(row);
      }

      const user = await userRepo.findOne({
        where: { id: userId },
        select: ['id', 'vipLevel'],
      });
      if (!user) throw new NotFoundException('User not found');

      const sequenceSize = await this.getSequenceSize(Number(user.vipLevel) || 0);
      const approvedPayments = await txRepo.find({
        where: { userId, type: 'demand_payment', status: 'approved' },
        select: ['id', 'createdAt'],
      });
      const approvedToday = approvedPayments.filter(payment => (
        getBusinessDateKey(payment.createdAt, timeZone) === today
      )).length;
      const baselineApprovedOrdersToday = Math.max(0, Number((row.metadata as any)?.baselineApprovedOrdersToday) || 0);
      const approvedSinceBaseline = Math.max(0, approvedToday - baselineApprovedOrdersToday);
      const completedSequences = Math.min(3, Math.floor(approvedSinceBaseline / sequenceSize));
      const previousCompletedSequences = Number(row.completedSequences || 0);
      if (completedSequences <= previousCompletedSequences) {
        return { row, progressed: false };
      }

      let nextScore = Number(row.score) || 0;
      for (let sequence = previousCompletedSequences + 1; sequence <= completedSequences; sequence += 1) {
        nextScore += DAILY_SEQUENCE_INCREMENTS[sequence - 1] || 0;
      }
      row.completedSequences = completedSequences;
      row.score = Math.min(100, roundPercent(nextScore));
      row.metadata = {
        ...(row.metadata || {}),
        lastAutoProgressAt: new Date().toISOString(),
        approvedOrdersToday: approvedToday,
        approvedOrdersSinceBaseline: approvedSinceBaseline,
        sequenceSize,
      };
      return { row: await scoreRepo.save(row), progressed: true };
    });

    if (result.progressed) {
      const copy = sequenceCompletionCopy(result.row.completedSequences, result.row.score);
      await this.notificationsService.create({
        userId,
        type: 'success',
        title: copy.title,
        message: copy.message,
        metadata: {
          action: 'sequence_completed_reset_required',
          dailyScore: result.row.score,
          completedSequences: result.row.completedSequences,
          userRefresh: true,
        },
      });
    }

    return this.serialize(result.row);
  }

  async registerCompletedOrderWithManager(manager: EntityManager, userId: string) {
    const scoreRepo = manager.getRepository(UserDailyScore);
    const txRepo = manager.getRepository(Transaction);
    const userRepo = manager.getRepository(User);
    const kycRepo = manager.getRepository(KycDoc);
    const timeZone = await this.getUserTimeZoneWithRepo(userId, kycRepo);
    const row = await this.getOrCreateTodayWithRepos(userId, scoreRepo, timeZone);
    const user = await userRepo.findOne({
      where: { id: userId },
      select: ['id', 'vipLevel'],
    });
    if (!user) throw new NotFoundException('User not found');

    const sequenceSize = await this.getSequenceSizeWithManager(manager, Number(user.vipLevel) || 0);
    const approvedPayments = await txRepo.find({
      where: { userId, type: 'demand_payment', status: 'approved' },
      select: ['id', 'createdAt'],
    });
    const today = getBusinessDateKey(new Date(), timeZone);
    const approvedToday = approvedPayments.filter(payment => (
      getBusinessDateKey(payment.createdAt, timeZone) === today
    )).length;
    const baselineApprovedOrdersToday = Math.max(0, Number((row.metadata as any)?.baselineApprovedOrdersToday) || 0);
    const approvedSinceBaseline = Math.max(0, approvedToday - baselineApprovedOrdersToday);
    const completedSequences = Math.min(3, Math.floor(approvedSinceBaseline / sequenceSize));
    if (completedSequences <= Number(row.completedSequences || 0)) return this.serialize(row);

    let nextScore = Number(row.score) || 0;
    for (let sequence = Number(row.completedSequences || 0) + 1; sequence <= completedSequences; sequence += 1) {
      nextScore += DAILY_SEQUENCE_INCREMENTS[sequence - 1] || 0;
    }
    row.completedSequences = completedSequences;
    row.score = Math.min(100, roundPercent(nextScore));
    row.metadata = {
      ...(row.metadata || {}),
      lastAutoProgressAt: new Date().toISOString(),
      approvedOrdersToday: approvedToday,
      approvedOrdersSinceBaseline: approvedSinceBaseline,
      sequenceSize,
    };
    return this.serialize(await scoreRepo.save(row));
  }

  private async getOrCreateToday(userId: string, timeZone: BusinessTimeZone) {
    return this.getOrCreateTodayWithRepos(userId, this.scoreRepo, timeZone);
  }

  private async getSequenceSize(vipLevel: number) {
    const row = await this.platformRepo.findOne({ where: { id: 'default' } }).catch(() => null);
    return getVehicleVipRuleFromProgram(vipLevel, row?.settings?.vipLevels).sequenceSize;
  }

  private async getSequenceSizeWithManager(manager: EntityManager, vipLevel: number) {
    const row = await manager.getRepository(PlatformSettings).findOne({ where: { id: 'default' } }).catch(() => null);
    return getVehicleVipRuleFromProgram(vipLevel, row?.settings?.vipLevels).sequenceSize;
  }

  private async getOrCreateTodayWithRepos(
    userId: string,
    repo: Repository<UserDailyScore>,
    timeZone: BusinessTimeZone,
  ) {
    const today = getBusinessDateKey(new Date(), timeZone);
    let row = await repo.findOne({ where: { userId } });
    if (!row) {
      row = repo.create({
        userId,
        scoreDate: today,
        score: 0,
        completedSequences: 0,
        metadata: {},
      });
      return repo.save(row);
    }

    if (row.scoreDate !== today) {
      row.scoreDate = today;
      row.score = 0;
      row.completedSequences = 0;
      row.metadata = {
        ...(row.metadata || {}),
        resetAt: new Date().toISOString(),
      };
      return repo.save(row);
    }

    return row;
  }

  private getUserTimeZone(userId: string) {
    if (!this.kycRepo) return Promise.resolve(getBusinessTimeZone(''));
    return this.getUserTimeZoneWithRepo(userId, this.kycRepo);
  }

  private async getUserTimeZoneWithRepo(userId: string, repo: Repository<KycDoc>) {
    const kyc = await repo.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
      select: ['id', 'address'],
    });
    return getBusinessTimeZone(getKycResidenceCountry(kyc?.address));
  }

  private serialize(row: UserDailyScore) {
    return {
      userId: row.userId,
      scoreDate: row.scoreDate,
      score: Number(row.score) || 0,
      completedSequences: Number(row.completedSequences) || 0,
      totalSequences: 3,
      increments: DAILY_SEQUENCE_INCREMENTS,
      remainingPercent: Math.max(0, 100 - (Number(row.score) || 0)),
      updatedAt: row.updatedAt,
    };
  }
}

function roundPercent(value: number) {
  return Math.round((Number(value) || 0) * 100) / 100;
}
