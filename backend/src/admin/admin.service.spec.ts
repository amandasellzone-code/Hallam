import * as bcrypt from 'bcrypt';
import { AdminService } from './admin.service';

describe('AdminService security', () => {
  it('updates admin credentials and revokes every previous session', async () => {
    const admin = {
      id: 'admin-1',
      email: 'old@example.com',
      emailVerified: true,
      passwordHash: await bcrypt.hash('OldPassword1!', 4),
      refreshTokenHash: 'active-session',
      isAdmin: true,
    };
    const userRepo = {
      findOne: jest.fn()
        .mockResolvedValueOnce(admin)
        .mockResolvedValueOnce(null),
      save: jest.fn(async value => value),
    };
    const service = new AdminService(
      userRepo as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    const result = await service.updateAdminCredentials('admin-1', {
      currentPassword: 'OldPassword1!',
      email: 'new@example.com',
      newPassword: 'NewPassword1!Secure',
    });

    expect(result.sessionsRevoked).toBe(true);
    expect(admin.email).toBe('new@example.com');
    expect(admin.refreshTokenHash).toBe('');
    await expect(bcrypt.compare('NewPassword1!Secure', admin.passwordHash)).resolves.toBe(true);
  });

  it('creates a reset marker even when the current sequence is empty', async () => {
    const user = { id: 'user-1', vipLevel: 0, balance: 500, totalProfit: 20, todayProfit: 20 };
    const manager = {
      find: jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([]),
      findOne: jest.fn().mockResolvedValue(user),
      save: jest.fn(async (_entity, value) => value),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue(user),
      manager: {
        transaction: jest.fn(async callback => callback(manager)),
      },
    };
    const notificationRepo = {
      findOne: jest.fn().mockResolvedValue(null),
    };
    const notificationsService = {
      create: jest.fn(),
    };
    const service = new AdminService(
      userRepo as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      { findOne: jest.fn().mockResolvedValue(null) } as any,
      {} as any,
      notificationRepo as any,
      {} as any,
      {} as any,
      notificationsService as any,
    );

    const result = await service.resetUserOrders('user-1');

    expect(result).toMatchObject({ success: true, alreadyReset: false, preservedCompletedOrders: 0 });
    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Review sequence reset',
      metadata: expect.objectContaining({ profitPreserved: true }),
    }));
  });

  it('keeps pending and active priority listings available after reset', async () => {
    const user = { id: 'user-1', vipLevel: 0, balance: 500, totalProfit: 20, todayProfit: 20 };
    const assignedOrders = [
      { id: 'assigned-pending', userId: 'user-1', status: 'pending', sequencePosition: 3 },
      { id: 'assigned-active', userId: 'user-1', status: 'active', sequencePosition: 4 },
    ];
    const manager = {
      find: jest.fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(assignedOrders),
      findOne: jest.fn().mockResolvedValue(user),
      save: jest.fn(async (_entity, value) => value),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue(user),
      manager: {
        transaction: jest.fn(async callback => callback(manager)),
      },
    };
    const notificationsService = {
      create: jest.fn(),
    };
    const service = new AdminService(
      userRepo as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      { findOne: jest.fn().mockResolvedValue(null) } as any,
      {} as any,
      { findOne: jest.fn().mockResolvedValue(null) } as any,
      {} as any,
      {} as any,
      notificationsService as any,
    );

    const result = await service.resetUserOrders('user-1');

    expect(result).toMatchObject({
      success: true,
      cancelledAssignedOrders: 0,
      preservedAssignedOrders: 2,
    });
    expect(manager.save).not.toHaveBeenCalled();
    expect(assignedOrders).toEqual([
      expect.objectContaining({ status: 'pending' }),
      expect.objectContaining({ status: 'active' }),
    ]);
    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      metadata: expect.objectContaining({
        cancelledAssignedOrders: 0,
        preservedAssignedOrders: 2,
      }),
    }));
  });

  it('resets an incomplete sequence without changing financial data', async () => {
    const user = { id: 'user-1', vipLevel: 0, balance: 500, totalProfit: 20, todayProfit: 20 };
    const manager = {
      find: jest.fn()
        .mockResolvedValueOnce(Array.from({ length: 5 }, (_, index) => ({
          id: `trade-${index + 1}`,
          status: 'payment_approved',
        })))
        .mockResolvedValueOnce([]),
      save: jest.fn(),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue(user),
      manager: {
        transaction: jest.fn(async callback => callback(manager)),
      },
    };
    const notificationsService = { create: jest.fn() };
    const service = new AdminService(
      userRepo as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      { findOne: jest.fn().mockResolvedValue(null) } as any,
      {} as any,
      { findOne: jest.fn().mockResolvedValue(null) } as any,
      {} as any,
      {} as any,
      notificationsService as any,
    );

    const result = await service.resetUserOrders('user-1');
    expect(result).toMatchObject({
      success: true,
      alreadyReset: false,
      preservedCompletedOrders: 5,
      resetIncomplete: true,
    });
    expect(manager.save).not.toHaveBeenCalled();
    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Review sequence reset',
      metadata: expect.objectContaining({ resetIncomplete: true, profitPreserved: true }),
    }));
    expect(user).toMatchObject({ balance: 500, totalProfit: 20, todayProfit: 20 });
  });

  it('resets a completed sequence while permanently preserving balance and profit', async () => {
    const user = { id: 'user-1', vipLevel: 0, balance: 750, totalProfit: 250, todayProfit: 80 };
    const completedTrades = Array.from({ length: 10 }, (_, index) => ({
      id: `trade-${index + 1}`,
      status: 'payment_approved',
      netProfit: 25,
    }));
    const manager = {
      find: jest.fn()
        .mockResolvedValueOnce(completedTrades)
        .mockResolvedValueOnce([]),
      save: jest.fn(),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue(user),
      manager: {
        transaction: jest.fn(async callback => callback(manager)),
      },
    };
    const notificationsService = { create: jest.fn().mockResolvedValue({ id: 'notification-1' }) };
    const service = new AdminService(
      userRepo as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      { findOne: jest.fn().mockResolvedValue(null) } as any,
      {} as any,
      { findOne: jest.fn().mockResolvedValue(null) } as any,
      {} as any,
      {} as any,
      notificationsService as any,
    );

    const result = await service.resetUserOrders('user-1');

    expect(result).toMatchObject({
      success: true,
      alreadyReset: false,
      preservedCompletedOrders: 10,
    });
    expect(user).toMatchObject({ balance: 750, totalProfit: 250, todayProfit: 80 });
    expect(manager.save).not.toHaveBeenCalled();
    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      metadata: expect.objectContaining({ profitPreserved: true }),
    }));
  });
});
