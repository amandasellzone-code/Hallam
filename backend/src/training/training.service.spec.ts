import { ConflictException, NotFoundException } from '@nestjs/common';
import { TrainingService } from './training.service';
import { TrainingSession } from './training.entities';

describe('Training request cancellation', () => {
  const setup = (status?: string) => {
    const manager = {
      query: jest.fn().mockResolvedValue([]),
      findOneBy: jest.fn().mockResolvedValue(status ? { id: 'request', studentId: 'student', status } : null),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const service = new TrainingService({ transaction: (work: any) => work(manager) } as any);
    return { service, manager };
  };
  it('removes only the authenticated student pending request, allowing a new selection', async () => {
    const { service, manager } = setup('pending');
    await expect(service.cancel('request', 'student')).resolves.toEqual({ success: true });
    expect(manager.findOneBy).toHaveBeenCalledWith(TrainingSession, { id: 'request', studentId: 'student' });
    expect(manager.delete).toHaveBeenCalledWith(TrainingSession, { id: 'request', studentId: 'student', status: 'pending' });
    expect(manager.query.mock.invocationCallOrder[0]).toBeLessThan(manager.findOneBy.mock.invocationCallOrder[0]);
  });
  it.each(['approved', 'active', 'closing', 'completed', 'rejected'])('does not cancel a %s training or restore eligibility', async status => {
    const { service, manager } = setup(status);
    await expect(service.cancel('request', 'student')).rejects.toBeInstanceOf(ConflictException);
    expect(manager.delete).not.toHaveBeenCalled();
  });
  it('does not allow cancellation of another student request', async () => {
    const { service, manager } = setup();
    await expect(service.cancel('request', 'other')).rejects.toBeInstanceOf(NotFoundException);
    expect(manager.delete).not.toHaveBeenCalled();
  });
});


describe('Admin request decisions', () => {
  const setup = () => {
    const session = { id: 'request', studentId: 'student', mentorId: 'mentor', accountId: 'account', status: 'pending' };
    const manager = {
      query: jest.fn().mockResolvedValue([]),
      findOneBy: jest.fn().mockResolvedValue(session),
      findOneByOrFail: jest.fn().mockResolvedValue(session),
      findOne: jest.fn().mockResolvedValue({ id: 'mentor', accountId: 'account', active: true }),
      exists: jest.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      create: jest.fn((_entity, value) => value),
      save: jest.fn((...args) => Promise.resolve(args[args.length - 1])),
    };
    const service = new TrainingService({ transaction: (work: any) => work(manager) } as any);
    jest.spyOn(service, 'assertEnabled').mockResolvedValue();
    return { service, manager };
  };
  it('approves an available configured mentor and persists the decision', async () => {
    process.env.JWT_SECRET = 'test-training-secret';
    const { service, manager } = setup();
    await expect(service.change('request', 'approve', 'admin', true)).resolves.toMatchObject({ status: 'approved', approvedBy: 'admin' });
    expect(manager.save).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'approved' }));
  });
  it('allows rejection while new training is disabled', async () => {
    const { service } = setup();
    jest.mocked(service.assertEnabled).mockRejectedValue(new Error('disabled'));
    await expect(service.change('request', 'reject', 'admin', true)).resolves.toMatchObject({ status: 'rejected' });
    expect(service.assertEnabled).not.toHaveBeenCalled();
  });
  it('does not approve without a payout destination', async () => {
    const { service, manager } = setup();
    manager.exists.mockReset().mockResolvedValue(false);
    await expect(service.change('request', 'approve', 'admin', true)).rejects.toThrow('Configure a mentor payout destination first');
    expect(manager.save).not.toHaveBeenCalled();
  });
});
