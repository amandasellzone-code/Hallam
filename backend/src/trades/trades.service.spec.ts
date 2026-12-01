import { TradesService } from './trades.service';

describe('TradesService', () => {
  it('uses the persisted fixed VIP profit policy when a review is opened', async () => {
    const user = {
      id: 'user-1',
      kycVerified: true,
      kycStatus: 'approved',
      balance: 500,
      vipLevel: 2,
    };
    const tradeRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((value) => ({ id: 'trade-fixed', ...value })),
      save: jest.fn(async (value) => value),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue(user),
      save: jest.fn(async (value) => value),
    };
    const platformRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 'default',
        settings: {
          profitPolicy: {
            mode: 'fixed',
            vipLevels: [{ level: 2, percentage: 3.5, fixedAmount: 10 }],
          },
        },
      }),
    };
    const service = new TradesService(
      tradeRepo as any,
      userRepo as any,
      {} as any,
      { findOne: jest.fn(), find: jest.fn().mockResolvedValue([]) } as any,
      {} as any,
      { create: jest.fn() } as any,
      undefined,
      undefined,
      platformRepo as any,
    );

    const result = await service.buy('user-1', {
      tradeId: 'vehicle-1',
      title: 'Verified Dealership Rating',
      category: 'Dealership',
      supplierName: 'Hallam Station Rating Center',
      supplierCountry: 'United States',
      lots: 1,
      lotSize: 1,
      buyPrice: 100,
      sellPrice: 110,
      grossProfit: 999,
      platformFee: 999,
      logisticsFee: 999,
      netProfit: 999,
      totalCost: 100,
      image: '',
    });

    expect(result).toMatchObject({
      grossProfit: 10,
      platformFee: 0,
      logisticsFee: 0,
      netProfit: 10,
      sellPrice: 110,
      balanceAfter: 400,
    });
    expect(platformRepo.findOne).toHaveBeenCalledWith({ where: { id: 'default' } });
  });

  it('blocks a new car order while another order is open', async () => {
    const tradeRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'open-order', status: 'buying' }),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 'user-1',
        kycVerified: true,
        kycStatus: 'approved',
        balance: 500,
        vipLevel: 0,
      }),
    };
    const assignedOrderRepo = {
      find: jest.fn().mockResolvedValue([]),
    };
    const service = new TradesService(
      tradeRepo as any,
      userRepo as any,
      {} as any,
      assignedOrderRepo as any,
      {} as any,
      { create: jest.fn() } as any,
    );

    await expect(service.buy('user-1', {
      tradeId: 'vehicle-1',
      title: '2025 Toyota Camry',
      category: 'Sedan',
      supplierName: 'Verified dealer source',
      supplierCountry: 'United States',
      lots: 1,
      lotSize: 1,
      buyPrice: 100,
      sellPrice: 101,
      grossProfit: 1,
      platformFee: 0.2,
      logisticsFee: 0.1,
      netProfit: 0.7,
      totalCost: 100,
      image: '',
    })).rejects.toThrow('Please complete your current campaign before launching another one');
  });

  it('credits an approved order payout immediately when a car order is fulfilled', async () => {
    const trade = {
      id: 'trade-1',
      userId: 'user-1',
      tradeId: 'opportunity-1',
      title: 'iPhone 15 Pro Max',
      supplierName: 'Verified Supplier',
      supplierCountry: 'United States',
      totalCost: 1000,
      grossProfit: 200,
      platformFee: 20,
      logisticsFee: 30,
      netProfit: 150,
      status: 'buying',
    };
    const savedTransaction = { id: 'tx-1', type: 'demand_payment', status: 'approved' };
    const manager = {
      save: jest.fn(async (_entity, value) => value.type === 'demand_payment' ? savedTransaction : value),
      create: jest.fn((_entity, value) => value),
      increment: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      query: jest.fn().mockResolvedValue([]),
      find: jest.fn().mockResolvedValue([]),
      delete: jest.fn().mockResolvedValue({ affected: 0 }),
      findOne: jest.fn().mockResolvedValue({
        id: 'user-1',
        balance: 1150,
        totalProfit: 150,
        todayProfit: 150,
      }),
      getRepository: jest.fn().mockReturnValue({
        findOne: jest.fn().mockResolvedValue(null),
      }),
    };
    const tradeRepo = {
      findOne: jest.fn().mockResolvedValue(trade),
      manager: {
        transaction: jest.fn(async (callback) => callback(manager)),
      },
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'user-1', balance: 0 }),
      find: jest.fn().mockResolvedValue([]),
    };
    const notificationsService = {
      create: jest.fn().mockResolvedValue({}),
    };
    const assignedOrderRepo = {
      find: jest.fn().mockResolvedValue([]),
    };
    const service = new TradesService(
      tradeRepo as any,
      userRepo as any,
      {} as any,
      assignedOrderRepo as any,
      {} as any,
      notificationsService as any,
    );

    await service.fulfill('user-1', 'trade-1');

    expect(manager.create).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      userId: 'user-1',
      type: 'demand_payment',
      amount: 1150,
      status: 'approved',
    }));
    expect(manager.increment).toHaveBeenCalledWith(expect.anything(), { id: 'user-1' }, 'balance', 1150);
    expect(manager.increment).toHaveBeenCalledWith(expect.anything(), { id: 'user-1' }, 'totalProfit', 150);
    expect(notificationsService.create).not.toHaveBeenCalled();
  });

  it('deducts an assigned car order into a negative visible balance on buy', async () => {
    const assignedOrder = {
      id: 'assigned-1',
      userId: 'user-1',
      status: 'pending',
      overridePrice: 25000,
      metadata: {},
    };
    const tradeRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((value) => ({ id: 'trade-1', ...value })),
      save: jest.fn(async (value) => value),
    };
    const user = {
      id: 'user-1',
      kycVerified: true,
      kycStatus: 'approved',
      balance: 21000,
      vipLevel: 1,
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue(user),
      save: jest.fn(async (value) => value),
    };
    const assignedOrderRepo = {
      findOne: jest.fn().mockResolvedValue(assignedOrder),
      save: jest.fn(async (value) => value),
      find: jest.fn().mockResolvedValue([]),
    };
    const service = new TradesService(
      tradeRepo as any,
      userRepo as any,
      {} as any,
      assignedOrderRepo as any,
      {} as any,
      { create: jest.fn() } as any,
    );

    const result = await service.buy('user-1', {
      tradeId: 'assigned-1',
      assignedOrderId: 'assigned-1',
      title: '2026 Toyota Land Cruiser',
      category: 'Car',
      supplierName: 'Verified dealer source',
      supplierCountry: 'United States',
      lots: 1,
      lotSize: 1,
      buyPrice: 25000,
      sellPrice: 25500,
      grossProfit: 500,
      platformFee: 75,
      logisticsFee: 25,
      netProfit: 400,
      totalCost: 25000,
      image: '',
    });

    expect(user.balance).toBe(-4000);
    expect(result).toEqual(expect.objectContaining({
      balanceAfter: -4000,
      frozenBalance: 21000,
      netProfit: 625,
      priorityListing: true,
      profitMultiplier: 5,
      baseNetProfit: 125,
    }));
    expect(tradeRepo.create).toHaveBeenCalledWith(expect.objectContaining({
      grossProfit: 625,
      platformFee: 0,
      logisticsFee: 0,
      netProfit: 625,
      sellPrice: 25625,
    }));
    expect(assignedOrderRepo.save).toHaveBeenCalledWith(expect.objectContaining({
      status: 'active',
      metadata: expect.objectContaining({
        balanceBeforeBuy: 21000,
        balanceAfterBuy: -4000,
        orderPrice: 25000,
        priorityListing: true,
        profitMultiplier: 5,
        baseNetProfit: 125,
        priorityNetProfit: 625,
      }),
    }));
  });

  it('blocks fulfillment only while the current account balance remains negative', async () => {
    const trade = {
      id: 'trade-1',
      userId: 'user-1',
      tradeId: 'assigned-1',
      title: '2026 Toyota Land Cruiser',
      supplierName: 'Verified dealer source',
      supplierCountry: 'United States',
      totalCost: 25000,
      grossProfit: 1250,
      platformFee: 250,
      logisticsFee: 125,
      netProfit: 875,
      status: 'buying',
    };
    const tradeRepo = {
      findOne: jest.fn().mockResolvedValue(trade),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'user-1', balance: -4000 }),
    };
    const assignedOrderRepo = {
      find: jest.fn().mockResolvedValue([{
        id: 'assigned-1',
        userId: 'user-1',
        status: 'active',
        projectedNegativeBalance: 4000,
        metadata: {
          tradeId: 'trade-1',
          balanceBeforeBuy: 21000,
          balanceAfterBuy: -4000,
        },
      }]),
    };
    const service = new TradesService(
      tradeRepo as any,
      userRepo as any,
      {} as any,
      assignedOrderRepo as any,
      {} as any,
      { create: jest.fn() } as any,
    );

    await expect(service.fulfill('user-1', 'trade-1')).rejects.toThrow(
      'Please add the required balance before this reserved campaign can be completed',
    );
  });

  it('credits user balance and approves the related order payout when fulfillment is approved', async () => {
    const trade = {
      id: 'trade-1',
      userId: 'user-1',
      totalCost: 1000,
      netProfit: 150,
      title: 'iPhone 15 Pro Max',
      status: 'payment_pending',
    };
    const relatedTransaction = {
      id: 'tx-1',
      userId: 'user-1',
      type: 'demand_payment',
      status: 'pending',
      details: JSON.stringify({ tradeId: 'trade-1' }),
    };
    const tradeRepo = {
      findOne: jest.fn().mockResolvedValue(trade),
      find: jest.fn().mockResolvedValue([{ ...trade, status: 'payment_approved', updatedAt: new Date() }]),
      save: jest.fn(async (value) => value),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'user-1', vipLevel: 0 }),
      increment: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      query: jest.fn().mockResolvedValue([]),
    };
    const txRepo = {
      find: jest.fn().mockResolvedValue([relatedTransaction]),
      save: jest.fn(async (value) => value),
    };
    const notificationsService = {
      create: jest.fn().mockResolvedValue({}),
    };
    const assignedOrderRepo = {
      find: jest.fn().mockResolvedValue([]),
    };
    const service = new TradesService(
      tradeRepo as any,
      userRepo as any,
      txRepo as any,
      assignedOrderRepo as any,
      {} as any,
      notificationsService as any,
    );

    await service.approveFulfillment('trade-1');

    expect(userRepo.increment).toHaveBeenCalledWith({ id: 'user-1' }, 'balance', 1150);
    expect(userRepo.increment).toHaveBeenCalledWith({ id: 'user-1' }, 'totalProfit', 150);
    expect(tradeRepo.save).toHaveBeenCalledWith(expect.objectContaining({
      id: 'trade-1',
      status: 'payment_approved',
    }));
    expect(txRepo.save).toHaveBeenCalledWith(expect.objectContaining({
      id: 'tx-1',
      status: 'approved',
    }));
    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'user-1',
      type: 'success',
      metadata: expect.objectContaining({
        action: 'campaign_completed',
        tradeId: 'trade-1',
        balanceRefresh: true,
      }),
    }));
  });
});
