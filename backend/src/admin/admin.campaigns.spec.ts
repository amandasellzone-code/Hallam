import { AdminService } from './admin.service';

function createService() {
  const user = { id: 'user-1', vipLevel: 0, balance: 1000, currentSequenceCompleted: 0, currentSequenceNumber: 1 };
  const orders: any[] = [{ id: 'first', sequencePosition: 1, overridePrice: 1500, status: 'pending' }];
  const userRepo = { findOne: jest.fn().mockResolvedValue(user) };
  const assignedRepo = {
    find: jest.fn(async () => orders),
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn(value => value),
    save: jest.fn(async value => { orders.push(value); return value; }),
  };
  const platformRepo = { findOne: jest.fn().mockResolvedValue({
    settings: { dashboardVideo: '/videos/marketflow-dealer-dashboard.mp4', profitPolicy: { mode: 'percentage', vipLevels: [{ level: 0, percentage: 1 }] } },
  }) };
  const service = new AdminService(
    userRepo as any, { findOne: jest.fn().mockResolvedValue(null) } as any,
    {} as any, {} as any, {} as any, {} as any, {} as any,
    platformRepo as any, {} as any, {} as any, {} as any, assignedRepo as any, {} as any,
  );
  return { service, user, orders, assignedRepo };
}

describe('server campaign forecasts', () => {
  it('ignores browser balance/profit estimates and includes previous reserved payouts', async () => {
    const { service, assignedRepo } = createService();
    const result = await service.assignProductOrder({
      userId: 'user-1', title: 'Second reservation', sequencePosition: 2, overridePrice: 2000,
      vipLevel: 4, estimatedBalanceBeforeAssigned: 999999,
      metadata: { profit: { netProfit: 999999 } },
    });
    expect(result).toMatchObject({ vipLevel: 0, projectedBalance: -425, projectedNegativeBalance: 425, metadata: {
      estimatedBalanceBeforeAssigned: 1575, profitMultiplier: 5, baseNetProfit: 20,
      profit: { netProfit: 100, payout: 2100 }, balanceAfterFulfill: 2100,
    } });
    expect(assignedRepo.save).toHaveBeenCalledTimes(1);
    const forecast = await service.previewProductOrders('user-1');
    expect(forecast.positions[2].balanceBeforeBuy).toBe(2100);
  });

  it('reflects balance additions and cancellation on the next forecast without replaying history', async () => {
    const { service, user, orders } = createService();
    user.balance = 1750.25;
    user.currentSequenceCompleted = 1;
    orders[0].status = 'consumed';
    const forecast = await service.previewProductOrders('user-1');
    expect(forecast.positions[0]).toMatchObject({ sequencePosition: 2, balanceBeforeBuy: 1750.25, profitMultiplier: 1 });
    expect(forecast.positions[0].assignedOrderId).toBeUndefined();
  });

  it('rejects assignment to an already completed position', async () => {
    const { service, user } = createService();
    user.currentSequenceCompleted = 2;
    await expect(service.assignProductOrder({ userId: 'user-1', title: 'Old', sequencePosition: 1, overridePrice: 1500 })).rejects.toThrow('already been completed');
  });
});
