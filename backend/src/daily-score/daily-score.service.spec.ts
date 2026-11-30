import { DailyScoreService } from './daily-score.service';
import { UserDailyScore } from '../entities/user-daily-score.entity';
import { User } from '../entities/user.entity';
import { Transaction } from '../entities/transaction.entity';

describe('DailyScoreService', () => {
  it('adds sequence progress once and does not duplicate its notification', async () => {
    const now = new Date();
    const scoreRow: any = {
      userId: 'user-1',
      scoreDate: now.toISOString().slice(0, 10),
      score: 0,
      completedSequences: 0,
      metadata: {},
      updatedAt: now,
    };
    const scoreRepository = {
      findOne: jest.fn().mockResolvedValue(scoreRow),
      create: jest.fn((value) => value),
      save: jest.fn(async value => Object.assign(scoreRow, value)),
    };
    const transactionRepository = {
      find: jest.fn().mockResolvedValue(
        Array.from({ length: 10 }, (_, index) => ({
          id: `transaction-${index + 1}`,
          type: 'demand_payment',
          status: 'approved',
          createdAt: now,
        })),
      ),
    };
    const userRepository = {
      findOne: jest.fn().mockResolvedValue({ id: 'user-1', vipLevel: 0 }),
    };
    const manager = {
      getRepository: jest.fn((entity) => {
        if (entity === UserDailyScore) return scoreRepository;
        if (entity === Transaction) return transactionRepository;
        if (entity === User) return userRepository;
        throw new Error('Unexpected repository');
      }),
    };
    const rootScoreRepository = {
      manager: {
        transaction: jest.fn(async callback => callback(manager)),
      },
    };
    const notificationsService = {
      create: jest.fn().mockResolvedValue({}),
    };
    const service = new DailyScoreService(
      rootScoreRepository as any,
      {} as any,
      {} as any,
      undefined as any,
      {} as any,
      { findOne: jest.fn().mockResolvedValue(null) } as any,
      notificationsService as any,
    );

    const first = await service.registerCompletedOrder('user-1');
    const second = await service.registerCompletedOrder('user-1');

    expect(first).toMatchObject({ score: 32, completedSequences: 1 });
    expect(second).toMatchObject({ score: 32, completedSequences: 1 });
    expect(notificationsService.create).toHaveBeenCalledTimes(1);
  });
});
