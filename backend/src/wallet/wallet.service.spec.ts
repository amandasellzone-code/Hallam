import { WalletService } from './wallet.service';

describe('WalletService', () => {
  it('persists a submitted deposit as a pending PostgreSQL transaction', async () => {
    const created = {
      userId: 'user-1',
      type: 'deposit',
      amount: 250,
      method: 'USDT (TRC20)',
      details: '{"destinationId":"wallet-1"}',
      proofUrl: 'https://storage.example/proof.jpg',
      status: 'pending',
    };
    const saved = { ...created, id: '6e70bbcf-3cec-4b0e-a382-b0f729f85d07' };
    const txRepo = {
      create: jest.fn().mockReturnValue(created),
      save: jest.fn().mockResolvedValue(saved),
    };
    const notificationsService = {
      create: jest.fn().mockResolvedValue({}),
    };
    const service = new WalletService(
      txRepo as any,
      {} as any,
      {} as any,
      {} as any,
      notificationsService as any,
      {} as any,
    );

    await expect(service.deposit('user-1', {
      amount: 250,
      method: 'USDT (TRC20)',
      details: '{"destinationId":"wallet-1"}',
      proofUrl: 'https://storage.example/proof.jpg',
    })).resolves.toEqual(saved);

    expect(txRepo.create).toHaveBeenCalledWith(created);
    expect(txRepo.save).toHaveBeenCalledWith(created);
    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'user-1',
      title: 'Deposit submitted',
      metadata: {
        transactionId: saved.id,
        transactionType: 'deposit',
      },
    }));
  });

  it('does not announce a deposit when database persistence fails', async () => {
    const txRepo = {
      create: jest.fn().mockReturnValue({ type: 'deposit', status: 'pending' }),
      save: jest.fn().mockRejectedValue(new Error('database unavailable')),
    };
    const notificationsService = {
      create: jest.fn().mockResolvedValue({}),
    };
    const service = new WalletService(
      txRepo as any,
      {} as any,
      {} as any,
      {} as any,
      notificationsService as any,
      {} as any,
    );

    await expect(service.deposit('user-1', {
      amount: 100,
      method: 'Bank Transfer',
      proofUrl: 'https://storage.example/proof.jpg',
    })).rejects.toThrow('database unavailable');
    expect(notificationsService.create).not.toHaveBeenCalled();
  });

  it('stores deposit proof in private storage and returns only its reference', async () => {
    const storageService = {
      savePrivateUpload: jest.fn().mockResolvedValue({
        reference: 'supabase-private://deposit-proofs/user-1/proof.jpg',
      }),
    };
    const service = new WalletService(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      storageService as any,
    );
    const file = {
      buffer: Buffer.from('proof'),
      mimetype: 'image/jpeg',
      size: 5,
    };

    await expect(service.uploadDepositProof('user-1', file)).resolves.toEqual({
      proofUrl: 'supabase-private://deposit-proofs/user-1/proof.jpg',
    });
    expect(storageService.savePrivateUpload).toHaveBeenCalledWith(file, expect.objectContaining({
      bucket: 'deposit-proofs',
      folder: 'user-1',
      prefix: 'deposit',
    }));
  });

  const createService = (tx: any) => {
    const manager = {
      save: jest.fn().mockResolvedValue(tx),
      increment: jest.fn().mockResolvedValue(undefined),
      findOne: jest.fn(),
    };
    const txRepo = {
      findOne: jest.fn().mockResolvedValue(tx),
      manager: {
        transaction: jest.fn(async (callback) => callback(manager)),
      },
    };
    const notificationsService = {
      create: jest.fn().mockResolvedValue({}),
    };
    const service = new WalletService(
      txRepo as any,
      {} as any,
      {} as any,
      {} as any,
      notificationsService as any,
      {} as any,
    );

    return { service, manager, notificationsService };
  };

  it('marks approved deposits as balance-refreshing notifications', async () => {
    const tx = {
      id: 'tx-1',
      userId: 'user-1',
      type: 'deposit',
      amount: 100,
      status: 'pending',
    };
    const { service, manager, notificationsService } = createService(tx);
    manager.findOne
      .mockResolvedValueOnce({ id: 'user-1', balance: 0 })
      .mockResolvedValueOnce(null);

    await service.approveTransaction('tx-1', 125);

    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'user-1',
      type: 'success',
      metadata: expect.objectContaining({
        action: 'deposit_approved',
        transactionId: 'tx-1',
        transactionType: 'deposit',
        balanceRefresh: true,
      }),
    }));
  });

  it('marks rejected withdrawals as balance-refreshing notifications', async () => {
    const tx = {
      id: 'tx-2',
      userId: 'user-1',
      type: 'withdrawal',
      amount: 50,
      status: 'pending',
    };
    const { service, notificationsService } = createService(tx);

    await service.rejectTransaction('tx-2');

    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'user-1',
      type: 'error',
      metadata: expect.objectContaining({
        action: 'withdrawal_rejected',
        transactionId: 'tx-2',
        transactionType: 'withdrawal',
        balanceRefresh: true,
      }),
    }));
  });

  it('approves demand payments by crediting the user and approving the related trade', async () => {
    const tx = {
      id: 'tx-3',
      userId: 'user-1',
      type: 'demand_payment',
      amount: 5504,
      status: 'pending',
      details: JSON.stringify({ tradeId: 'trade-1' }),
    };
    const { service, manager, notificationsService } = createService(tx);
    manager.findOne.mockResolvedValue({
      id: 'trade-1',
      userId: 'user-1',
      status: 'payment_pending',
      netProfit: 804,
    });

    await service.approveTransaction('tx-3', 5504);

    expect(manager.save).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      id: 'trade-1',
      status: 'payment_approved',
    }));
    expect(manager.increment).toHaveBeenCalledWith(expect.anything(), { id: 'user-1' }, 'balance', 5504);
    expect(manager.increment).toHaveBeenCalledWith(expect.anything(), { id: 'user-1' }, 'totalProfit', 804);
    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'user-1',
      type: 'success',
      title: 'Order payment approved',
      metadata: expect.objectContaining({
        action: 'demand_payment_approved',
        transactionId: 'tx-3',
        transactionType: 'demand_payment',
        balanceRefresh: true,
      }),
    }));
  });
});
