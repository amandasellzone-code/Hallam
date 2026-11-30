import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity';
import { TrainingAccessCode, TrainingSession } from '../../training/training.entities';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_SECRET') || 'marketflow-secret-change-me',
    });
  }

  async validate(payload: any) {
    const user = await this.userRepo.findOne({
      where: { id: payload.sub },
      select: ['id', 'email', 'isAdmin', 'isActive', 'refreshTokenHash'],
    });
    if (
      !user
      || !user.isActive
      || !payload.sessionVersion
      || !user.refreshTokenHash
      || payload.sessionVersion !== user.refreshTokenHash
    ) {
      throw new UnauthorizedException('Session expired');
    }
    if (payload.training === true) {
      if (!payload.trainingSessionId || !payload.trainingStudentId) throw new UnauthorizedException('Invalid training session');
      const session = await this.userRepo.manager.findOneBy(TrainingSession, {
        id: payload.trainingSessionId, studentId: payload.trainingStudentId,
        accountId: user.id, status: 'active',
      });
      if (!session || !await this.userRepo.manager.exists(TrainingAccessCode, {
        where: { sessionId: session.id, mentorAccountId: user.id, active: true },
      })) throw new UnauthorizedException('Training access revoked');
    }
    return {
      sub: user.id, email: user.email, isAdmin: user.isAdmin,
      training: payload.training === true,
      trainingStudentId: payload.trainingStudentId,
      trainingSessionId: payload.trainingSessionId,
    };
  }
}
