import { TrainingAccessCode, TrainingSession } from './training.entities';
import { TrainingService } from './training.service';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';

describe('Training access codes', () => {
  const originalSecret = process.env.JWT_SECRET;
  beforeEach(() => { process.env.JWT_SECRET = 'test-only-training-secret'; });
  afterEach(() => { if (originalSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = originalSecret; });

  it('creates distinct codes without persisting their plaintext', () => {
    const session = { id: 'session', studentId: 'student', accountId: 'mentor' } as TrainingSession;
    const first = TrainingAccessCode.createFor(session);
    const second = TrainingAccessCode.createFor(session);
    expect(TrainingAccessCode.valueFor(first.id)).toMatch(/^MF-[A-F0-9]{32}$/);
    expect(first.codeHash).not.toEqual(second.codeHash);
    expect(first).not.toHaveProperty('codeValue');
    expect(TrainingAccessCode.valueFor(first.id)).toEqual(TrainingAccessCode.valueFor(first.id));
  });

  it('rejects a code revoked while login was waiting for the session lock', async () => {
    const manager = { findOne: jest.fn().mockResolvedValueOnce({ studentId: 'student', mentorAccountId: 'mentor' }).mockResolvedValueOnce(null), query: jest.fn() };
    const service = new TrainingService({ transaction: (callback: any) => callback(manager) } as any);
    jest.spyOn(service, 'assertEnabled').mockResolvedValue();
    await expect(service.loginWithCode('MF-TEST')).rejects.toThrow('invalid or has been revoked');
    expect(manager.findOne).toHaveBeenCalledTimes(2);
  });

  it('authenticates as the mentor, never as the student', async () => {
    const access = { studentId: 'student', mentorAccountId: 'mentor', sessionId: 'session' };
    const session = { id: 'session', studentId: 'student', accountId: 'mentor', status: 'approved' };
    const mentor = { id: 'mentor', isActive: true, refreshTokenHash: 'version' };
    const manager = { findOne: jest.fn().mockResolvedValue(access), findOneBy: jest.fn().mockResolvedValueOnce(session).mockResolvedValueOnce(mentor), query: jest.fn(), save: jest.fn() };
    const auth = { createTrainingAccessToken: jest.fn().mockReturnValue('mentor-token') };
    const service = new TrainingService({ transaction: (callback: any) => callback(manager) } as any, auth as any);
    jest.spyOn(service, 'assertEnabled').mockResolvedValue();
    await expect(service.loginWithCode('MF-TEST')).resolves.toEqual({ accessToken: 'mentor-token', mode: 'mentor' });
    expect(auth.createTrainingAccessToken).toHaveBeenCalledWith(mentor, 'student', 'session');
    expect(session.status).toBe('active');
  });

  it('rejects an already-issued token when its code is revoked', async () => {
    const repository = { findOne: jest.fn().mockResolvedValue({ id: 'mentor', isActive: true, refreshTokenHash: 'version' }), manager: { findOneBy: jest.fn().mockResolvedValue({ id: 'session' }), exists: jest.fn().mockResolvedValue(false) } };
    const strategy = new JwtStrategy({ get: () => 'test-secret' } as any, repository as any);
    await expect(strategy.validate({ sub: 'mentor', sessionVersion: 'version', training: true, trainingSessionId: 'session', trainingStudentId: 'student' })).rejects.toThrow('Training access revoked');
  });
});
