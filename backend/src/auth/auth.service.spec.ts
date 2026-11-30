import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';

describe('AuthService account deletion', () => {
  it('anonymizes and disables a user account after password confirmation', async () => {
    const user = {
      id: '11111111-2222-3333-4444-555555555555',
      email: 'user@example.com',
      emailVerified: true,
      emailVerifyTokenHash: 'hash',
      emailVerifyTokenExpiresAt: new Date(),
      pendingEmail: 'pending@example.com',
      passwordHash: await bcrypt.hash('Password1!', 4),
      pendingPasswordHash: 'pending-hash',
      passwordChangeTokenHash: 'change-hash',
      passwordChangeTokenExpiresAt: new Date(),
      name: 'User Name',
      username: 'username',
      legalName: 'Legal Name',
      phone: '+123',
      avatar: 'avatar.jpg',
      refreshTokenHash: 'refresh',
      twoFactorEnabled: true,
      twoFactorSecret: 'secret',
      isAdmin: false,
      isActive: true,
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue(user),
      save: jest.fn(async (value) => value),
    };
    const service = new AuthService(
      userRepo as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    const result = await service.deleteAccount(user.id, 'Password1!');

    expect(result.success).toBe(true);
    expect(userRepo.save).toHaveBeenCalledWith(expect.objectContaining({
      id: user.id,
      email: `deleted-${user.id}@deleted.marketflowing.local`,
      emailVerified: false,
      pendingEmail: '',
      legalName: '',
      phone: '',
      avatar: '',
      refreshTokenHash: '',
      twoFactorEnabled: false,
      twoFactorSecret: '',
      isActive: false,
    }));
  });
});

describe('AuthService welcome bonus', () => {
  it('credits an active welcome bonus after email verification', async () => {
    const token = 'verify-token';
    const user = {
      id: 'user-bonus',
      email: 'bonus@example.com',
      username: 'bonusdealer',
      balance: 0,
      pendingEmail: '',
      emailVerifyTokenHash: createHash('sha256').update(token).digest('hex'),
      emailVerifyTokenExpiresAt: new Date(Date.now() + 60_000),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue(user),
      save: jest.fn(async value => value),
    };
    const notificationsService = {
      welcome: jest.fn().mockResolvedValue(undefined),
      create: jest.fn().mockResolvedValue(undefined),
    };
    const platformRepo = {
      findOne: jest.fn().mockResolvedValue({
        settings: {
          welcomeBonusEnabled: true,
          welcomeBonusAmount: 25,
        },
      }),
    };
    const service = new AuthService(
      userRepo as any,
      {} as any,
      notificationsService as any,
      {} as any,
      {} as any,
      {} as any,
      platformRepo as any,
    );

    await service.verifyEmail(token);

    expect(user.balance).toBe(25);
    expect(userRepo.save).toHaveBeenCalledWith(expect.objectContaining({ balance: 25 }));
    expect(notificationsService.create).toHaveBeenCalledWith(expect.objectContaining({
      userId: user.id,
      title: 'Welcome bonus credited',
      metadata: expect.objectContaining({ action: 'welcome_bonus', amount: 25 }),
    }));
  });
});

describe('AuthService registration KYC defaults', () => {
  it('always creates or refreshes an unverified registration without KYC approval', async () => {
    const staleUnverifiedUser = {
      id: 'user-1',
      email: 'new@example.com',
      emailVerified: false,
      kycStatus: 'approved',
      kycVerified: true,
      phone: '',
      referredById: null,
      referralCodeUsed: '',
      referralCode: 'MFEXIST',
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValueOnce(staleUnverifiedUser),
      create: jest.fn((value) => value),
      save: jest.fn(async value => value),
    };
    const emailService = {
      sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
    };
    const platformRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 'default',
        settings: {
          referralCodes: [{ code: 'MARKETFLOW', label: 'Marketflow Default Team', active: true }],
        },
      }),
    };
    const service = new AuthService(
      userRepo as any,
      {} as any,
      {} as any,
      emailService as any,
      {} as any,
      {} as any,
      platformRepo as any,
    );

    const result = await service.register({
      email: 'new@example.com',
      username: 'newdealer',
      password: 'Password1!',
      referralCode: 'MARKETFLOW',
    } as any);

    expect(result.requiresEmailVerification).toBe(true);
    expect(userRepo.save).toHaveBeenCalledWith(expect.objectContaining({
      email: 'new@example.com',
      emailVerified: false,
      kycStatus: 'not_submitted',
      kycVerified: false,
    }));
  });
});

describe('AuthService admin session persistence', () => {
  const originalAdminEmail = process.env.ADMIN_EMAIL;
  const originalAdminPassword = process.env.ADMIN_PASSWORD;

  afterEach(() => {
    if (originalAdminEmail === undefined) {
      delete process.env.ADMIN_EMAIL;
    } else {
      process.env.ADMIN_EMAIL = originalAdminEmail;
    }

    if (originalAdminPassword === undefined) {
      delete process.env.ADMIN_PASSWORD;
    } else {
      process.env.ADMIN_PASSWORD = originalAdminPassword;
    }
  });

  it('does not revoke existing admin sessions on a normal admin login', async () => {
    const admin = {
      id: 'admin-1',
      email: 'admin@example.com',
      username: 'admin',
      name: 'Admin',
      legalName: 'Admin',
      passwordHash: await bcrypt.hash('AdminPassword1!', 4),
      emailVerified: true,
      isActive: true,
      isAdmin: true,
      refreshTokenHash: 'existing-admin-session',
      balance: 0,
      vipLevel: 4,
      totalProfit: 0,
      todayProfit: 0,
      referralCode: 'ADMIN',
      kycVerified: true,
      kycStatus: 'approved',
      twoFactorEnabled: false,
    };
    const userRepo = {
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(admin),
      })),
      findOne: jest.fn().mockResolvedValue(admin),
      save: jest.fn(async value => value),
    };
    const jwtService = {
      sign: jest.fn(() => 'token'),
    };
    const service = new AuthService(
      userRepo as any,
      jwtService as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await service.login({ email: 'admin@example.com', password: 'AdminPassword1!' } as any);

    expect(admin.refreshTokenHash).toBe('existing-admin-session');
    expect(userRepo.save).toHaveBeenCalledWith(expect.objectContaining({
      refreshTokenHash: 'existing-admin-session',
    }));
  });

  it('promotes the configured Render admin email when credentials match an existing user', async () => {
    process.env.ADMIN_EMAIL = 'configured-admin@example.com';
    process.env.ADMIN_PASSWORD = 'ConfiguredPassword1!';

    const existingUser = {
      id: 'user-to-promote',
      email: 'configured-admin@example.com',
      username: 'configured',
      name: 'Configured User',
      legalName: '',
      phone: '',
      passwordHash: await bcrypt.hash('OldPassword1!', 4),
      emailVerified: false,
      emailVerifyTokenHash: 'verify-hash',
      emailVerifyTokenExpiresAt: new Date(),
      isActive: true,
      isAdmin: false,
      refreshTokenHash: '',
      balance: 0,
      vipLevel: 0,
      totalProfit: 0,
      todayProfit: 0,
      referralCode: 'MFADMIN',
      kycVerified: false,
      kycStatus: 'not_submitted',
      twoFactorEnabled: false,
    };
    const userRepo = {
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(existingUser),
      })),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn(value => value),
      save: jest.fn(async value => value),
    };
    const jwtService = {
      sign: jest.fn(() => 'token'),
    };
    const service = new AuthService(
      userRepo as any,
      jwtService as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await service.login({
      email: 'configured-admin@example.com',
      password: 'ConfiguredPassword1!',
    } as any);

    expect(existingUser.isAdmin).toBe(true);
    expect(existingUser.isActive).toBe(true);
    expect(existingUser.emailVerified).toBe(true);
    expect(existingUser.vipLevel).toBe(4);
    expect(await bcrypt.compare('ConfiguredPassword1!', existingUser.passwordHash)).toBe(true);
    expect(userRepo.save).toHaveBeenCalledWith(expect.objectContaining({
      id: existingUser.id,
      isAdmin: true,
      emailVerified: true,
    }));
  });

  it('accepts the configured Render admin password even when the stored admin hash was stale', async () => {
    process.env.ADMIN_EMAIL = 'configured-admin@example.com';
    process.env.ADMIN_PASSWORD = 'ConfiguredPassword1!';

    const staleAdmin = {
      id: 'stale-admin',
      email: 'configured-admin@example.com',
      username: 'admin',
      name: 'Admin',
      legalName: 'Admin',
      phone: '',
      passwordHash: await bcrypt.hash('OldPassword1!', 4),
      emailVerified: true,
      emailVerifyTokenHash: '',
      emailVerifyTokenExpiresAt: null,
      isActive: true,
      isAdmin: true,
      refreshTokenHash: 'existing-session',
      balance: 0,
      vipLevel: 4,
      totalProfit: 0,
      todayProfit: 0,
      referralCode: 'ADMIN',
      kycVerified: true,
      kycStatus: 'approved',
      twoFactorEnabled: false,
    };
    const userRepo = {
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(staleAdmin),
      })),
      findOne: jest.fn().mockResolvedValue(staleAdmin),
      save: jest.fn(async value => value),
    };
    const service = new AuthService(
      userRepo as any,
      { sign: jest.fn(() => 'token') } as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    const result = await service.login({
      email: 'configured-admin@example.com',
      password: ' ConfiguredPassword1! ',
    } as any);

    expect(result.user.isAdmin).toBe(true);
    expect(await bcrypt.compare('ConfiguredPassword1!', staleAdmin.passwordHash)).toBe(true);
  });

  it('does not promote the configured admin email when the password is wrong', async () => {
    process.env.ADMIN_EMAIL = 'configured-admin@example.com';
    process.env.ADMIN_PASSWORD = 'ConfiguredPassword1!';

    const existingUser = {
      id: 'normal-user',
      email: 'configured-admin@example.com',
      username: 'configured',
      name: 'Configured User',
      legalName: '',
      phone: '',
      passwordHash: await bcrypt.hash('OldPassword1!', 4),
      emailVerified: true,
      isActive: true,
      isAdmin: false,
      refreshTokenHash: '',
      balance: 0,
      vipLevel: 0,
      totalProfit: 0,
      todayProfit: 0,
      referralCode: 'MFUSER',
      kycVerified: false,
      kycStatus: 'not_submitted',
      twoFactorEnabled: false,
    };
    const userRepo = {
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(existingUser),
      })),
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn(async value => value),
    };
    const service = new AuthService(
      userRepo as any,
      { sign: jest.fn(() => 'token') } as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await expect(service.login({
      email: 'configured-admin@example.com',
      password: 'WrongPassword1!',
    } as any)).rejects.toThrow('Incorrect email or password.');

    expect(existingUser.isAdmin).toBe(false);
  });
});


describe('AuthService refresh error classification', () => {
  const setup = () => {
    const service = Object.create(AuthService.prototype) as AuthService;
    Object.assign(service, {
      ensureUserSchema: jest.fn().mockResolvedValue(undefined),
      jwtService: { verify: jest.fn().mockReturnValue({ sub: 'user', sessionVersion: 'version' }) },
      userRepo: { findOne: jest.fn() },
    });
    return service;
  };
  it('preserves an infrastructure failure instead of reporting invalid credentials', async () => {
    const service = setup();
    const failure = new Error('Database temporarily unavailable');
    (service as any).userRepo.findOne.mockRejectedValue(failure);
    await expect(service.refresh('token')).rejects.toBe(failure);
  });
  it('continues to reject revoked sessions', async () => {
    const service = setup();
    (service as any).userRepo.findOne.mockResolvedValue({ isActive: true, refreshTokenHash: 'revoked' });
    await expect(service.refresh('token')).rejects.toMatchObject({ status: 401 });
  });
  it('continues to reject expired refresh tokens', async () => {
    const service = setup();
    (service as any).jwtService.verify.mockImplementation(() => { throw Object.assign(new Error('expired'), { name: 'TokenExpiredError' }); });
    await expect(service.refresh('token')).rejects.toMatchObject({ status: 401 });
  });
});
