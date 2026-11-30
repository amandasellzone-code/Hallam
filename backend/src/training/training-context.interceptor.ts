import { CallHandler, ConflictException, ExecutionContext, ForbiddenException, Injectable, NestInterceptor } from '@nestjs/common';
import { defer, lastValueFrom } from 'rxjs';
import { TrainingService } from './training.service';
import { TrainingSession } from './training.entities';
import { User } from '../entities/user.entity';

@Injectable()
export class TrainingContextInterceptor implements NestInterceptor {
  constructor(private training: TrainingService) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const path = String(req.path).replace(/\/$/, '');
    // Management endpoints always act as the authenticated person, never the mentor.
    if (!req.user || req.user.isAdmin || path.startsWith('/training/') || (req.user.training !== true && path !== '/auth/me')) return next.handle();
    return defer(() => this.training.db.transaction(async manager => {
      const actorId = req.user.trainingStudentId || req.user.sub;
      await this.training.lock(manager, `training-student:${actorId}`, true);
      const session = await manager.findOneBy(TrainingSession, { studentId: actorId, status: 'active' });
      const suppliedContext = req.headers['x-training-session'];
      // Never silently apply a stale mentor request to the student's personal account.
      if (req.user.training === true && (session?.id || '') !== (suppliedContext || '') && path !== '/auth/me') {
        throw new ConflictException({ code: 'TRAINING_CONTEXT_CHANGED', message: 'Account context changed. Reload your account.' });
      }
      if (session && req.user.training === true) {
        await this.training.lock(manager, `training-account:${session.accountId}`, true);
        if (!await manager.exists(User, { where: { id: session.accountId, isActive: true } })) throw new ForbiddenException('Mentor account suspended');
        if ((path.startsWith('/auth/') && path !== '/auth/me')
          || path.startsWith('/kyc')
          || (path.startsWith('/wallet/payment-methods') && req.method !== 'GET')) {
          throw new ForbiddenException('Profile, security and withdrawal settings cannot be changed during training.');
        }
        req.user = { ...req.user, sub: session.accountId, actorId, trainingSessionId: session.id };
      }
      res.setHeader('Cache-Control', 'no-store');
      const value = await lastValueFrom(next.handle());
      if (path === '/auth/me') {
        const status = await this.training.status(actorId, false);
        return { ...value, trainingEnabled: status.enabled, trainingCompleted: status.completed,
          trainingEligible: req.user.training === true || ('eligible' in status && status.eligible),
          trainingSessionId: req.user.training === true ? session?.id || null : null, trainingStudentId: session ? actorId : null,
          isMentorAccount: req.user.training === true && !!session,
        };
      }
      return value;
    }));
  }
}
