import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { createHash, randomUUID } from 'crypto';
import { User } from '../entities/user.entity';
import { Transaction } from '../entities/transaction.entity';
import { UserTrade } from '../entities/trade.entity';
import { AssignedProductOrder } from '../entities/assigned-product-order.entity';
import { VipUpgrade } from '../entities/vip-upgrade.entity';
import { UserPaymentMethod } from '../entities/user-payment-method.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import { Notification } from '../entities/notification.entity';
import { TrainingAccessCode, TrainingMentor, TrainingSession } from './training.entities';
import { MentorDto, MentorPayoutDto } from './training.dto';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class TrainingService {
  constructor(readonly db: DataSource, private authService?: AuthService) {}
  private envEnabled() {
    // Render and other hosts may preserve surrounding whitespace or casing.
    return String(process.env.MENTOR_TRAINING_ENABLED || '').trim().toLowerCase() === 'true';
  }
  get enabled() { return this.envEnabled(); }
  async assertEnabled() {
    const row = await this.db.getRepository(PlatformSettings).findOne({ where: { id: 'default' } }).catch(() => null);
    const configured = (row?.settings as any)?.mentorTrainingEnabled;
    const enabled = configured === undefined ? this.envEnabled() : configured === true;
    if (!enabled) throw new NotFoundException('Mentor training is not enabled');
  }

  // All context changes use the same transaction locks as the request interceptor.
  async lock(manager: EntityManager, key: string, shared = false) {
    await manager.query(`SELECT pg_advisory_xact_lock${shared ? '_shared' : ''}(hashtextextended($1, 0))`, [key]);
  }

  async status(studentId: string, includeCode = true) {
    try { await this.assertEnabled(); } catch { return { enabled: false, session: null, completed: false }; }
    const student = await this.db.getRepository(User).findOne({ where: { id: studentId }, select: ['id', 'trainingEligible', 'mentorTrainingUsedAt'] });
    const session = await this.db.getRepository(TrainingSession).findOne({ where: { studentId, status: In(['pending', 'approved', 'active', 'closing', 'completed']) } });
    const access = includeCode && session && ['approved', 'active'].includes(session.status)
      ? await this.ensureAccessCode(session)
      : null;
    return { enabled: true, eligible: !!student?.trainingEligible && !student?.mentorTrainingUsedAt, session, accessCode: access ? TrainingAccessCode.valueFor(access.id) : null, completed: !!session && ['closing', 'completed'].includes(session.status) };
  }

  private async ensureAccessCode(initial: TrainingSession) {
    return this.db.transaction(async manager => {
      await this.lock(manager, `training-student:${initial.studentId}`);
      const session = await manager.findOneByOrFail(TrainingSession, { id: initial.id });
      if (!['approved', 'active'].includes(session.status)) return null;
      const existing = await manager.findOneBy(TrainingAccessCode, { sessionId: session.id, active: true });
      if (existing) return existing;
      if (await manager.exists(TrainingAccessCode, { where: { sessionId: session.id } })) return null;
      return manager.save(TrainingAccessCode, TrainingAccessCode.createFor(session));
    });
  }

  async catalog(admin = false) {
    if (!admin) await this.assertEnabled();
    const mentors = await this.db.getRepository(TrainingMentor).find({ where: admin ? {} : { active: true }, order: { createdAt: 'ASC' } });
    return Promise.all(mentors.map(async mentor => {
      const repo = this.db.getRepository(TrainingSession);
      const trainees = await repo.count({ where: { mentorId: mentor.id, status: In(['approved', 'active', 'closing', 'completed']) } });
      const occupied = await repo.exists({ where: { mentorId: mentor.id, status: In(['approved', 'active', 'closing']) } });
      if (admin) return { ...mentor, trainees, occupied };
      const { accountId, ...publicMentor } = mentor;
      return { ...publicMentor, trainees, occupied };
    }));
  }

  async saveMentor(dto: MentorDto, id?: string) {
    await this.assertEnabled();
    return this.db.transaction(async manager => {
      let mentor: TrainingMentor;
      if (id) {
        mentor = await manager.findOneByOrFail(TrainingMentor, { id });
        await this.lock(manager, `training-account:${mentor.accountId}`);
      } else {
        const account = await this.newAccount(manager, dto.name);
        mentor = manager.create(TrainingMentor, { accountId: account.id });
      }
      Object.assign(mentor, dto, { name: dto.name.trim() });
      const rating = Number((dto as any).rating ?? 0);
      const years = Number((dto as any).experienceYears ?? 0);
      if (!Number.isFinite(rating) || rating < 0 || rating > 5 || Math.round(rating * 2) !== rating * 2) throw new BadRequestException('Rating must be between 0 and 5, in half-star increments');
      if (!Number.isFinite(years) || years < 0 || years > 100) throw new BadRequestException('Experience must be between 0 and 100 years');
      mentor.rating = rating;
      mentor.experienceYears = years;
      if (!mentor.name) throw new BadRequestException('Mentor name is required');
      await manager.update(User, mentor.accountId, { name: mentor.name, username: mentor.name });
      return manager.save(mentor);
    });
  }

  private async newAccount(manager: EntityManager, name: string) {
    // No reusable login credentials. The authenticated student keeps their identity.
    return manager.save(User, manager.create(User, {
      name, username: name, email: `mentor-${randomUUID()}@training.invalid`,
      passwordHash: '!delegated-training-only', emailVerified: true,
      refreshTokenHash: randomUUID(),
      kycStatus: 'approved', kycVerified: true, referralCode: '', isAdmin: false,
    }));
  }

  private async notify(manager: EntityManager, userId: string, title: string, message: string) {
    await manager.save(Notification, manager.create(Notification, {
      userId, title, message, type: 'info', metadata: JSON.stringify({ action: 'training_changed' }),
    }));
  }

  async request(studentId: string, mentorId: string) {
    await this.assertEnabled();
    return this.db.transaction(async manager => {
      await this.lock(manager, `training-student:${studentId}`);
      const student = await manager.findOneBy(User, { id: studentId });
      if (!student?.trainingEligible || student.mentorTrainingUsedAt) throw new ConflictException('Mentor training has already been used and cannot be started again');
      const mentor = await manager.findOneBy(TrainingMentor, { id: mentorId, active: true });
      if (!mentor) throw new NotFoundException('Mentor unavailable');
      if (await manager.exists(TrainingSession, { where: { studentId, status: In(['pending', 'approved', 'active', 'closing', 'completed']) } })) {
        throw new ConflictException('A training request already exists or your unique training is complete');
      }
      const session = await manager.save(TrainingSession, manager.create(TrainingSession, { studentId, mentorId, accountId: mentor.accountId }));
      const admins = await manager.find(User, { where: { isAdmin: true, isActive: true }, select: ['id'] });
      for (const admin of admins) await this.notify(manager, admin.id, 'Training request', `New request for ${mentor.name}. See Mentors and training.`);
      return session;
    });
  }

  async cancel(id: string, studentId: string) {
    // Cancellation remains available even when new training requests are disabled.
    return this.db.transaction(async manager => {
      await this.lock(manager, `training-student:${studentId}`);
      const session = await manager.findOneBy(TrainingSession, { id, studentId });
      if (!session) throw new NotFoundException('Request not found');
      if (session.status !== 'pending') {
        throw new ConflictException('This request has already been processed and can no longer be cancelled.');
      }
      await manager.delete(TrainingSession, { id, studentId, status: 'pending' });
      return { success: true };
    });
  }

  async pendingCount() {
    return { count: await this.db.getRepository(TrainingSession).count({ where: { status: 'pending' } }) };
  }

  async sessions() {
    const repository = this.db.getRepository(TrainingSession);
    const [pending, recent] = await Promise.all([
      repository.find({ where: { status: 'pending' }, order: { createdAt: 'DESC' } }),
      repository.find({ where: { status: In(['approved', 'active', 'closing', 'completed', 'rejected']) }, order: { createdAt: 'DESC' }, take: 500 }),
    ]);
    const sessions = [...pending, ...recent];
    return Promise.all(sessions.map(async session => ({ ...session,
      accessCode: ['approved', 'active'].includes(session.status)
        ? await this.ensureAccessCode(session).then(access => access ? TrainingAccessCode.valueFor(access.id) : null) : null,
      student: await this.db.getRepository(User).findOne({ where: { id: session.studentId }, select: ['id', 'name', 'username', 'email'] }),
    })));
  }

  async change(id: string, action: 'approve' | 'reject' | 'close' | 'reset', actorId: string, admin = false) {
    if (!admin || action === 'approve') await this.assertEnabled();
    return this.db.transaction(async manager => {
      const initial = await manager.findOneBy(TrainingSession, { id });
      if (!initial || (!admin && initial.studentId !== actorId)) throw new NotFoundException('Training not found');
      await this.lock(manager, `training-student:${initial.studentId}`);
      await this.lock(manager, `training-account:${initial.accountId}`);
      const session = await manager.findOneByOrFail(TrainingSession, { id });
      const mentor = await manager.findOne(TrainingMentor, { where: { id: session.mentorId }, lock: { mode: 'pessimistic_write' } });
      if (!mentor) throw new NotFoundException('Mentor not found');
      if (action === 'approve') {
        if (!admin || session.status !== 'pending' || !mentor.active) throw new ConflictException('Request cannot be approved');
        if (await manager.exists(TrainingSession, { where: { mentorId: mentor.id, status: In(['approved', 'active', 'closing']) } })) throw new ConflictException('This mentor account is already occupied');
        if (!await manager.exists(UserPaymentMethod, { where: { userId: mentor.accountId } })) throw new ConflictException('Configure a mentor payout destination first');
        session.accountId = mentor.accountId;
        session.status = 'approved'; session.approvedBy = actorId;
        await manager.update(TrainingAccessCode, { sessionId: session.id, active: true }, { active: false, revokedAt: new Date() });
        await manager.save(TrainingAccessCode, TrainingAccessCode.createFor(session));
        await this.notify(manager, session.studentId, 'Access granted', `Your access to ${mentor.name}'s account has been approved.`);
      } else if (action === 'reject') {
        if (!admin || session.status !== 'pending') throw new ConflictException('Only pending requests can be rejected');
        session.status = 'rejected';
        await this.notify(manager, session.studentId, 'Request declined', 'Your training request has been declined.');
      } else {
        if (session.status === 'completed') return session;
        if (!['active', 'approved', 'closing'].includes(session.status)) throw new ConflictException('Training cannot be closed');
        if (action === 'reset' && (!admin || session.status !== 'closing')) throw new ConflictException('Only a closed training can be reset');
        const pending = await this.hasPending(manager, session.accountId);
        const account = await manager.findOneByOrFail(User, { id: session.accountId });
        if (!admin && (pending || Number(account.balance) !== 0 || Number(account.frozenBalance) !== 0)) throw new ConflictException('Withdraw the full balance and wait for all operations to finish before closing');
        if (action === 'reset' && pending) throw new ConflictException('Resolve pending operations before resetting');
        if (session.status !== 'closing') {
          session.closedBy = actorId; session.closedAt = new Date();
          await manager.update(User, session.studentId, {
            trainingEligible: false,
            mentorTrainingUsedAt: new Date(),
            mentorTrainingEndReason: admin ? 'admin_revoked' : 'completed',
          });
          await manager.update(TrainingAccessCode, { sessionId: session.id, active: true }, { active: false, revokedAt: new Date() });
          await this.notify(manager, session.studentId, 'Training complete', 'Congratulations, your training is complete. You are back in your personal account.');
        }
        session.status = 'closing';
        await manager.update(User, session.accountId, { refreshTokenHash: randomUUID() });
        session.status = 'completed';
      }
      const saved = await manager.save(session);
      if ((action === 'close' || action === 'reset') && !admin) {
        return { session: saved, mode: 'personal' };
      }
      return saved;
    });
  }

  async loginWithCode(rawCode: string) {
    await this.assertEnabled();
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) throw new ConflictException('Training access code is required');
    return this.db.transaction(async manager => {
      const hash = createHash('sha256').update(code).digest('hex');
      let access = await manager.findOne(TrainingAccessCode, { where: { codeHash: hash, active: true } });
      if (!access) throw new ConflictException('This training access code is invalid or has been revoked');
      await this.lock(manager, `training-student:${access.studentId}`);
      await this.lock(manager, `training-account:${access.mentorAccountId}`);
      access = await manager.findOne(TrainingAccessCode, { where: { codeHash: hash, active: true } });
      if (!access) throw new ConflictException('This training access code is invalid or has been revoked');
      const session = await manager.findOneBy(TrainingSession, { id: access.sessionId, studentId: access.studentId });
      if (!session || !['approved', 'active'].includes(session.status)) throw new ConflictException('This training access code is no longer active');
      const account = await manager.findOneBy(User, { id: access.mentorAccountId, isActive: true });
      if (!account) throw new ConflictException('Mentor account is unavailable');
      if (!account.refreshTokenHash) { account.refreshTokenHash = randomUUID(); await manager.save(User, account); }
      session.status = 'active';
      await manager.save(session);
      if (!this.authService) throw new Error('Training authentication is not configured');
      return { accessToken: this.authService.createTrainingAccessToken(account, session.studentId, session.id), mode: 'mentor' };
    });
  }

  private async hasPending(manager: EntityManager, userId: string) {
    return await manager.exists(Transaction, { where: { userId, status: 'pending' } })
      || await manager.exists(UserTrade, { where: { userId, status: In(['buying', 'payment_pending']) } })
      || await manager.exists(AssignedProductOrder, { where: { userId, status: In(['pending', 'active']) } })
      || await manager.exists(VipUpgrade, { where: { userId, status: 'pending' } });
  }

  async payouts(id: string, dto?: MentorPayoutDto) {
    await this.assertEnabled();
    return this.db.transaction(async manager => {
      const mentor = await manager.findOneByOrFail(TrainingMentor, { id });
      const mentors = await manager.find(TrainingMentor);
      for (const item of mentors) {
        await this.lock(manager, `training-account:${item.accountId}`);
        if (dto) await manager.save(UserPaymentMethod, manager.create(UserPaymentMethod, {
          userId: item.accountId, type: 'crypto', label: dto.label,
          details: { ...dto, walletAddress: dto.address, type: 'crypto', userId: item.accountId },
        }));
      }
      return manager.find(UserPaymentMethod, { where: { userId: mentor.accountId } });
    });
  }

  async globalPayouts(dto?: MentorPayoutDto) {
    if (dto) await this.assertEnabled();
    return this.db.transaction(async manager => {
      const settingsRepo = manager.getRepository(PlatformSettings);
      const row = await settingsRepo.findOne({ where: { id: 'default' } }) || settingsRepo.create({ id: 'default', settings: {} });
      const mentors = await manager.find(TrainingMentor);
      if (dto) {
        const method = { label: dto.label, coin: dto.coin, network: dto.network, address: dto.address };
        row.settings = { ...(row.settings || {}), mentorPayoutMethods: [...(((row.settings || {}) as any).mentorPayoutMethods || []), method] };
        await settingsRepo.save(row);
        for (const mentor of mentors) {
          await manager.save(UserPaymentMethod, manager.create(UserPaymentMethod, { userId: mentor.accountId, type: 'crypto', label: dto.label, details: { ...dto, walletAddress: dto.address, type: 'crypto', userId: mentor.accountId } }));
        }
      }
      return { methods: ((row.settings || {}) as any).mentorPayoutMethods || [], mentors: mentors.length };
    });
  }
}
