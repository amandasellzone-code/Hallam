import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const config = { get: jest.fn().mockReturnValue('test-secret') };

  it('accepts only the current server-side session version', async () => {
    const userRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 'admin-1',
        email: 'admin@example.com',
        isAdmin: true,
        isActive: true,
        refreshTokenHash: 'current-session',
      }),
    };
    const strategy = new JwtStrategy(config as any, userRepo as any);

    await expect(strategy.validate({
      sub: 'admin-1',
      sessionVersion: 'current-session',
    })).resolves.toEqual({
      sub: 'admin-1',
      email: 'admin@example.com',
      isAdmin: true,
      training: false,
      trainingStudentId: undefined,
      trainingSessionId: undefined,
    });
  });

  it('rejects an access token created before session revocation', async () => {
    const userRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 'admin-1',
        email: 'admin@example.com',
        isAdmin: true,
        isActive: true,
        refreshTokenHash: '',
      }),
    };
    const strategy = new JwtStrategy(config as any, userRepo as any);

    await expect(strategy.validate({
      sub: 'admin-1',
      sessionVersion: 'old-session',
    })).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
