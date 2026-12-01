import { UsersService } from './users.service';

describe('UsersService', () => {
  describe('toggleSuspend', () => {
    it('applies the requested active state instead of relying on a client-side toggle', async () => {
      const user = {
        id: 'user-1',
        isAdmin: false,
        isActive: false,
      };
      const userRepo = {
        findOne: jest.fn().mockResolvedValue(user),
        save: jest.fn().mockImplementation(async (value) => value),
        query: jest.fn().mockResolvedValue(undefined),
      };
      const service = new UsersService(userRepo as any, {} as any, {} as any, {} as any, {} as any, {} as any);

      const reactivated = await service.toggleSuspend('user-1', true);
      expect(reactivated.isActive).toBe(true);

      const suspended = await service.toggleSuspend('user-1', false);
      expect(suspended.isActive).toBe(false);
    });
  });

  describe('getMyTeam', () => {
    it('does not expose team member email or legal name to users', async () => {
      const userRepo = {
        findOne: jest.fn().mockResolvedValue({
          id: 'owner-1',
          referralCode: 'OWNER01',
          referralCodeUsed: 'TEAM01',
        }),
        createQueryBuilder: jest.fn(),
      };
      const updateBuilder = {
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 0 }),
      };
      const userSelectBuilder = {
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          {
            id: 'member-1',
            email: 'private@example.com',
            username: 'private-user',
            legalName: 'Private Person',
            vipLevel: 1,
            kycStatus: 'approved',
            kycVerified: true,
            isActive: true,
            createdAt: new Date('2026-05-24T12:00:00.000Z'),
          },
          {
            id: 'default-1',
            email: 'default@example.com',
            username: 'default-user',
            legalName: 'Default Person',
            vipLevel: 2,
            kycStatus: 'pending',
            kycVerified: false,
            isActive: true,
            createdAt: new Date('2026-05-25T12:00:00.000Z'),
          },
        ]),
      };
      userRepo.createQueryBuilder
        .mockReturnValueOnce(updateBuilder)
        .mockReturnValueOnce(userSelectBuilder);
      const tradeRepo = {
        createQueryBuilder: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnThis(),
          addSelect: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          groupBy: jest.fn().mockReturnThis(),
          getRawMany: jest.fn().mockResolvedValue([
            { userId: 'member-1', operations: '7' },
            { userId: 'default-1', operations: '3' },
          ]),
        }),
      };
      const platformRepo = {
        findOne: jest.fn().mockResolvedValue({
          id: 'default',
          settings: { referralCodes: [{ code: 'TEAM01', label: 'Team 01', active: true }] },
        }),
        save: jest.fn().mockImplementation(async (row) => row),
      };
      const service = new UsersService(userRepo as any, tradeRepo as any, {} as any, platformRepo as any, {} as any, {} as any);

      const team = await service.getMyTeam('owner-1');

      expect(team).toHaveLength(2);
      expect(team[0]).toMatchObject({
        id: 'member-1',
        username: 'private-user',
        vipLevel: 1,
        kycStatus: 'approved',
        kycVerified: true,
        isActive: true,
        operations: 7,
      });
      expect(team[1]).toMatchObject({
        id: 'default-1',
        username: 'default-user',
        vipLevel: 2,
        operations: 3,
      });
      expect(team[0]).not.toHaveProperty('email');
      expect(team[0]).not.toHaveProperty('legalName');
      expect(team[1]).not.toHaveProperty('email');
      expect(team[1]).not.toHaveProperty('legalName');
    });
  });

  describe('getMyPerformance', () => {
    it('calculates operations and profit from approved trades', async () => {
      const now = new Date();
      const userRepo = {
        findOne: jest.fn().mockResolvedValue({
          id: 'user-1',
          balance: 1200,
          totalProfit: 0,
          todayProfit: 0,
        }),
        update: jest.fn().mockResolvedValue({ affected: 1 }),
      };
      const tradeRepo = {
        find: jest.fn().mockResolvedValue([
          { id: 't1', status: 'payment_approved', netProfit: '150.50', platformFee: '20', logisticsFee: '10', createdAt: now, updatedAt: now },
          { id: 't2', status: 'buying', netProfit: '0', platformFee: '5', logisticsFee: '2', createdAt: now, updatedAt: now },
          { id: 't3', status: 'payment_pending', netProfit: '90', platformFee: '8', logisticsFee: '4', createdAt: now, updatedAt: now },
        ]),
      };
      const txRepo = {
        find: jest.fn().mockResolvedValue([
          { type: 'deposit', status: 'approved', amount: '500' },
          { type: 'withdrawal', status: 'approved', amount: '100' },
          { type: 'deposit', status: 'pending', amount: '999' },
          {
            type: 'demand_payment',
            status: 'approved',
            amount: '1150.50',
            createdAt: now,
            details: JSON.stringify({ tradeId: 't1', netProfit: 150.5 }),
          },
        ]),
      };
      const service = new UsersService(userRepo as any, tradeRepo as any, txRepo as any, {} as any, {} as any, {} as any);

      const performance = await service.getMyPerformance('user-1');

      expect(performance.operations).toMatchObject({
        total: 3,
        completed: 1,
        active: 1,
        pending: 1,
        cancelled: 0,
      });
      expect(performance.totalProfit).toBe(150.5);
      expect(performance.todayProfit).toBe(150.5);
      expect(performance.totals).toMatchObject({
        deposited: 500,
        withdrawn: 100,
        platformFees: 33,
        logisticsFees: 16,
      });
    });
  });

  describe('admin sequence summaries', () => {
    it('counts modern campaign statuses when building live admin progress', async () => {
      const users = [{
        id: '11111111-1111-1111-1111-111111111111',
        vipLevel: 1,
        currentSequenceCompleted: 0,
        currentSequenceActive: 0,
        currentSequenceTotal: 0,
        currentSequenceNumber: 1,
      }];
      const makeBuilder = (rows: any[]) => ({
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(rows),
      });
      const today = new Date();
      const t1 = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 1);
      const t2 = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 2);
      const t3 = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 3);
      const tradeRepo = {
        createQueryBuilder: jest.fn().mockReturnValue(makeBuilder([
          {
            id: 'trade-1',
            userId: users[0].id,
            status: 'completed',
            title: '1. Completed Campaign',
            createdAt: t1,
            updatedAt: t1,
          },
          {
            id: 'trade-2',
            userId: users[0].id,
            status: 'campaign_completed',
            title: '2. Campaign Completed',
            createdAt: t2,
            updatedAt: t2,
          },
          {
            id: 'trade-3',
            userId: users[0].id,
            status: 'promotion_pending',
            title: '3. Active Campaign',
            createdAt: t3,
            updatedAt: t3,
          },
        ])),
      };
      const txRepo = {
        createQueryBuilder: jest.fn().mockReturnValue(makeBuilder([])),
      };
      const platformRepo = {
        findOne: jest.fn().mockResolvedValue({
          id: 'default',
          settings: { vipLevels: [{ level: 1, sequenceSize: 15, maxDailyOrders: 15 }] },
        }),
        save: jest.fn().mockImplementation(async row => row),
      };
      const notifRepo = {
        query: jest.fn().mockResolvedValue([]),
      };
      const service = new UsersService({} as any, tradeRepo as any, txRepo as any, platformRepo as any, notifRepo as any, {} as any);

      const [summary] = await (service as any).attachUserSequenceSummaries(users);

      expect(summary).toMatchObject({
        sequenceCompleted: 2,
        sequenceActive: 1,
        sequenceCurrent: 3,
        sequenceTotal: 15,
        sequenceProgress: '2/15',
      });
    });
  });

  describe('getLeaderboard', () => {
    it('returns ranked real users without exposing email addresses', async () => {
      const userRepo = {
        find: jest.fn().mockResolvedValue([
          { id: 'u1', email: 'one@example.com', username: 'one', avatar: '', vipLevel: 1, totalProfit: '300', kycStatus: 'approved', kycVerified: true },
          { id: 'u2', email: 'two@example.com', username: 'two', avatar: '', vipLevel: 2, totalProfit: '300', kycStatus: 'pending', kycVerified: false },
        ]),
      };
      const tradeRepo = {
        createQueryBuilder: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnThis(),
          addSelect: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          groupBy: jest.fn().mockReturnThis(),
          getRawMany: jest.fn().mockResolvedValue([
            { userId: 'u1', operations: '2' },
            { userId: 'u2', operations: '5' },
          ]),
        }),
      };
      const service = new UsersService(userRepo as any, tradeRepo as any, {} as any, {} as any, {} as any, {} as any);

      const leaderboard = await service.getLeaderboard();

      expect(leaderboard[0]).toMatchObject({ id: 'u2', rank: 1, username: 'two', totalProfit: 300, operations: 5 });
      expect(leaderboard[1]).toMatchObject({ id: 'u1', rank: 2, username: 'one', totalProfit: 300, operations: 2 });
      expect(leaderboard[0]).not.toHaveProperty('email');
      expect(leaderboard[1]).not.toHaveProperty('email');
    });
  });
});
