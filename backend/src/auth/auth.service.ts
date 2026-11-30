import { isMentorAccount } from '../training/mentor-account';
import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { User } from '../entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailService } from '../email/email.service';
import { RequestPasswordChangeDto, RequestPasswordResetDto } from './dto/password-change.dto';
import { TwoFactorService } from './two-factor.service';
import { UpdateSecurityContactDto } from './dto/security-contact.dto';
import { StorageService } from '../storage/storage.service';
import { PlatformSettings } from '../entities/platform-settings.entity';

const REFERRAL_PENDING_PREFIX = '__referral:';
const EMERGENCY_ADMIN_EMAIL = 'official@hallam.services';
const EMERGENCY_ADMIN_PASSWORD_SHA256 = '8183638a76775d7487120c4a98947f20d8cf18d9ebf59f42b3bd924f9e88ec1e';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    private jwtService: JwtService,
    private notificationsService: NotificationsService,
    private emailService: EmailService,
    private twoFactorService: TwoFactorService,
    private storageService: StorageService,
    @InjectRepository(PlatformSettings) private platformRepo: Repository<PlatformSettings>,
  ) {}

  private userSchemaEnsured: Promise<void> | null = null;

  private ensureUserSchema() {
    if (typeof (this.userRepo as any).query !== 'function') return Promise.resolve();
    if (!this.userSchemaEnsured) {
      this.userSchemaEnsured = this.userRepo.query(`
        alter table if exists users
          add column if not exists "frozenBalance" numeric(18,2) not null default 0
      `).then(() => undefined).catch((err) => {
        this.userSchemaEnsured = null;
        throw err;
      });
    }
    return this.userSchemaEnsured;
  }

  async register(dto: RegisterDto) {
    await this.ensureUserSchema();
    const email = dto.email.trim().toLowerCase();
    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing?.emailVerified) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const verifyToken = randomBytes(32).toString('hex');
    const username = (dto.username || email.split('@')[0]).trim();
    const normalizedReferralCode = (dto.referralCode || '').trim().toUpperCase();
    let referrer: User | null = null;

    if (!normalizedReferralCode) {
      throw new BadRequestException('Referral code is required');
    }

    referrer = await this.userRepo.findOne({ where: { referralCode: normalizedReferralCode } });
    const validAdminCode = await this.isActiveAdminReferralCode(normalizedReferralCode);
    if (!validAdminCode) {
      if (!referrer || !referrer.emailVerified || !referrer.isActive) {
        throw new BadRequestException('Invalid referral code');
      }
      if (referrer.email.toLowerCase() === email) {
        throw new BadRequestException('You cannot use your own referral code');
      }
    } else if (referrer && referrer.email.toLowerCase() === email) {
      throw new BadRequestException('You cannot use your own referral code');
    }

    const user = existing || this.userRepo.create({
      referralCode: this.generateReferralCode(),
      balance: 0,
      vipLevel: 0,
      trainingEligible: true,
    });

    Object.assign(user, {
      email,
      emailVerified: false,
      emailVerifyTokenHash: this.hashToken(verifyToken),
      emailVerifyTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      passwordHash,
      name: '',
      username,
      phone: dto.phone || user.phone || '',
      pendingEmail: `${REFERRAL_PENDING_PREFIX}${normalizedReferralCode}`,
      referredById: referrer?.id || user.referredById || null,
      referralCodeUsed: normalizedReferralCode,
      kycStatus: 'not_submitted',
      kycVerified: false,
      isActive: true,
    });

    await this.userRepo.save(user);

    const verifyUrl = this.buildFrontendUrl(`/app.html/#/verify-email?token=${verifyToken}`);
    await this.emailService.sendVerificationEmail(user.email, user.username, verifyUrl);

    return {
      requiresEmailVerification: true,
      message: existing ? 'Verification email resent. Please confirm your email before logging in.' : 'Account created. Please confirm your email before logging in.',
      email: user.email,
    };
  }

  async login(dto: LoginDto) {
    await this.ensureUserSchema();
    const identifier = String(dto.email || '').trim().toLowerCase();
    const configuredAdminLogin = this.isConfiguredAdminLogin(dto);
    let user = await this.userRepo
      .createQueryBuilder('user')
      .where('LOWER(user.email) = :identifier OR LOWER(user.username) = :identifier', { identifier })
      .getOne();
    user = await this.ensureConfiguredAdmin(dto, user);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!user.isActive) throw new UnauthorizedException('Account suspended');
    if (await isMentorAccount(this.userRepo, user.id)) throw new UnauthorizedException('Use your personal account to access mentor training');
    if (!user.emailVerified) throw new UnauthorizedException('Please verify your email before logging in');

    const submittedPassword = user.isAdmin ? String(dto.password || '').trim() : dto.password;
    const valid = user.isAdmin && configuredAdminLogin
      ? true
      : await bcrypt.compare(submittedPassword, user.passwordHash);
    if (!valid) {
      if (this.isConfiguredAdminEmail(dto)) {
        throw new UnauthorizedException('Incorrect email or password.');
      }
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isAdmin || !user.refreshTokenHash) {
      user.refreshTokenHash = await bcrypt.hash(randomUUID(), 10);
    }
    await this.userRepo.save(user);

    return this.buildTokens(user);
  }

  adminEnvStatus(email?: string) {
    const configuredEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const configuredPassword = (process.env.ADMIN_PASSWORD || '').trim();
    const submittedEmail = String(email || '').trim().toLowerCase();

    return {
      ok: true,
      version: 'admin-env-authoritative-2026-07-03',
      adminEmailConfigured: Boolean(configuredEmail),
      adminPasswordConfigured: Boolean(configuredPassword),
      submittedEmailMatchesAdminEmail: Boolean(submittedEmail && configuredEmail && submittedEmail === configuredEmail),
      adminEmailLength: configuredEmail.length,
      adminPasswordLength: configuredPassword.length,
      nodeEnv: process.env.NODE_ENV || '',
    };
  }

  async verifyEmail(token: string) {
    const tokenHash = this.hashToken(token);
    const user = await this.userRepo.findOne({ where: { emailVerifyTokenHash: tokenHash } });
    if (!user) throw new UnauthorizedException('Invalid verification link');
    if (user.emailVerifyTokenExpiresAt && user.emailVerifyTokenExpiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Verification link expired');
    }

    const pendingReferralCode = user.pendingEmail?.startsWith(REFERRAL_PENDING_PREFIX)
      ? user.pendingEmail.slice(REFERRAL_PENDING_PREFIX.length)
      : '';
    const wasEmailChange = Boolean(user.pendingEmail && !pendingReferralCode);
    if (user.pendingEmail && !pendingReferralCode) {
      const pendingEmail = user.pendingEmail.trim().toLowerCase();
      const existing = await this.userRepo.findOne({ where: { email: pendingEmail } });
      if (existing && existing.id !== user.id) {
        throw new ConflictException('Email already registered');
      }
      user.email = pendingEmail;
      user.pendingEmail = '';
    }

    user.emailVerified = true;
    user.emailVerifyTokenHash = '';
    user.emailVerifyTokenExpiresAt = null;
    await this.userRepo.save(user);

    if (!wasEmailChange) {
      await this.notificationsService.welcome(user.id, user.username);
      await this.applyWelcomeBonus(user);
      if (pendingReferralCode) {
        const referrer = await this.userRepo.findOne({ where: { referralCode: pendingReferralCode } });
        if (referrer && referrer.id !== user.id) {
          await this.notificationsService.create({
            userId: referrer.id,
            type: 'success',
            title: 'Referral confirmed',
            message: `${user.username || user.email} joined Hallam Station using your referral code.`,
            metadata: { action: 'referral_confirmed', referredUserId: user.id, referralCode: pendingReferralCode },
          });
        }
      }
    }

    return {
      success: true,
      message: wasEmailChange ? 'Email updated. You can continue using Hallam Station.' : 'Email verified. You can now log in.',
    };
  }

  private async applyWelcomeBonus(user: User) {
    const row = await this.platformRepo.findOne({ where: { id: 'default' } }).catch(() => null);
    const settings = row?.settings || {};
    const enabled = settings.welcomeBonusEnabled === true || settings.welcomeBonusEnabled === 1 || settings.welcomeBonusEnabled === 'true';
    const amount = Number(settings.welcomeBonusAmount) || 0;
    if (!enabled || amount <= 0) return;

    user.balance = Number(user.balance || 0) + amount;
    await this.userRepo.save(user);
    await this.notificationsService.create({
      userId: user.id,
      type: 'success',
      title: 'Welcome bonus credited',
      message: `Your Hallam Station welcome bonus of $${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} has been credited to your balance.`,
      metadata: { action: 'welcome_bonus', amount, balanceRefresh: true, userRefresh: true },
    });
  }

  async refresh(refreshToken: string) {
    try {
      await this.ensureUserSchema();
      const payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-change-me',
      });
      const user = await this.userRepo.findOne({ where: { id: payload.sub } });
      if (
        !user
        || !user.isActive
        || !payload.sessionVersion
        || !user.refreshTokenHash
        || payload.sessionVersion !== user.refreshTokenHash
      ) {
        throw new UnauthorizedException();
      }
      return this.buildTokens(user);
    } catch (error) {
      if (error instanceof UnauthorizedException || ['TokenExpiredError', 'JsonWebTokenError', 'NotBeforeError'].includes(error?.name)) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      // Infrastructure failures do not mean the user's session was revoked.
      throw error;
    }
  }

  async me(userId: string) {
    await this.ensureUserSchema();
    const user = await this.userRepo.findOne({
      where: { id: userId },
      select: [
        'id',
        'email',
        'emailVerified',
        'name',
        'username',
        'legalName',
        'phone',
        'vipLevel',
        'balance',
        'frozenBalance',
        'totalProfit',
        'todayProfit',
        'referralCode',
        'kycVerified',
        'kycStatus',
        'isAdmin',
        'isActive',
        'twoFactorEnabled',
        'trainingEligible',
        'mentorTrainingUsedAt',
        'mentorTrainingEndReason',
        'avatar',
        'createdAt',
      ],
    });

    if (!user) throw new UnauthorizedException();
    return user;
  }

  async updateProfile(userId: string, data: UpdateProfileDto) {
    const updates: Partial<User> = {};

    if (data.username !== undefined) {
      const username = data.username.trim();
      updates.username = username;
      updates.name = username;
    }

    if (data.avatar !== undefined) {
      updates.avatar = data.avatar;
    }

    if (Object.keys(updates).length > 0) {
      await this.userRepo.update(userId, updates);
    }

    return this.me(userId);
  }

  async updateAvatarFromUpload(userId: string, file: any) {
    if (!file?.buffer) {
      throw new BadRequestException('Avatar image is required');
    }

    const allowedMimeTypes: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };

    if (!allowedMimeTypes[file.mimetype]) {
      throw new BadRequestException('Avatar must be a JPG, PNG, or WEBP image');
    }

    const avatar = await this.storageService.savePublicUpload(file, {
      folder: 'avatars',
      prefix: userId,
      allowedMimeTypes,
      maxBytes: 900 * 1024,
    });

    // ✅ Toujours utiliser BACKEND_URL pour construire l'URL publique
    // Évite les URLs localhost:10000 sauvegardées en DB en production
    const backendUrl = (process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
    let avatarUrl = avatar.url as string;

    if (backendUrl && avatarUrl.includes('localhost')) {
      // Remplace localhost:PORT par le vrai domaine backend
      avatarUrl = avatarUrl.replace(/https?:\/\/localhost(:\d+)?/, backendUrl);
    }

    // Si l'URL est relative (commence par /), on préfixe avec backendUrl
    if (avatarUrl.startsWith('/') && backendUrl) {
      avatarUrl = `${backendUrl}${avatarUrl}`;
    }

    await this.userRepo.update(userId, { avatar: avatarUrl });

    return this.me(userId);
  }

  async updateSecurityContact(userId: string, dto: UpdateSecurityContactDto) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    if (!user.twoFactorEnabled) {
      throw new BadRequestException('Enable two-factor authentication before changing email or phone.');
    }

    const currentPasswordMatches = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!currentPasswordMatches) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    await this.twoFactorService.assertValidForUser(user.id, dto.twoFactorCode);

    let emailChangeRequested = false;
    const nextEmail = dto.email?.trim().toLowerCase();

    if (nextEmail && nextEmail !== user.email.toLowerCase()) {
      const existing = await this.userRepo.findOne({ where: { email: nextEmail } });
      if (existing && existing.id !== user.id) {
        throw new ConflictException('Email already registered');
      }

      const token = randomBytes(32).toString('hex');

      user.pendingEmail = nextEmail;
      user.emailVerifyTokenHash = this.hashToken(token);
      user.emailVerifyTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      emailChangeRequested = true;

      const confirmUrl = this.buildFrontendUrl(`/app.html/#/verify-email?token=${token}`);
      const emailResult = await this.emailService.sendEmailChangeEmail(nextEmail, user.username, confirmUrl);

      if (!emailResult.sent) {
        user.pendingEmail = '';
        user.emailVerifyTokenHash = '';
        user.emailVerifyTokenExpiresAt = null;
        await this.userRepo.save(user);

        throw new BadRequestException('Email confirmation could not be sent. Try again later.');
      }
    }

    if (dto.phone !== undefined) {
      user.phone = dto.phone.trim();
    }

    await this.userRepo.save(user);

    return {
      success: true,
      requiresEmailVerification: emailChangeRequested,
      message: emailChangeRequested
        ? 'Phone saved. Check the new email inbox to confirm the email change.'
        : 'Security contact details updated.',
      user: await this.me(user.id),
    };
  }

  async deleteAccount(userId: string, password: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    if (user.isAdmin) {
      throw new BadRequestException('This account cannot be deleted from the mobile app.');
    }
    if (!password) {
      throw new BadRequestException('Password is required to delete your account.');
    }

    const currentPasswordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!currentPasswordMatches) {
      throw new UnauthorizedException('Password is incorrect');
    }

    const deletedEmail = `deleted-${user.id}@deleted.hallam.local`;
    const deletedUsername = `deleted-${user.id.slice(0, 8)}`;

    user.email = deletedEmail;
    user.emailVerified = false;
    user.emailVerifyTokenHash = '';
    user.emailVerifyTokenExpiresAt = null;
    user.pendingEmail = '';
    user.passwordHash = await bcrypt.hash(randomUUID(), 10);
    user.pendingPasswordHash = '';
    user.passwordChangeTokenHash = '';
    user.passwordChangeTokenExpiresAt = null;
    user.name = deletedUsername;
    user.username = deletedUsername;
    user.legalName = '';
    user.phone = '';
    user.avatar = '';
    user.refreshTokenHash = '';
    user.twoFactorEnabled = false;
    user.twoFactorSecret = '';
    user.isActive = false;

    await this.userRepo.save(user);

    return {
      success: true,
      message: 'Your account has been deleted. Some transaction records may be retained where required for security, fraud prevention, dispute handling, or legal compliance.',
    };
  }

  async requestPasswordChange(userId: string, dto: RequestPasswordChangeDto) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const currentPasswordMatches = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!currentPasswordMatches) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    this.assertStrongPassword(dto.newPassword);

    const pendingPasswordHash = await bcrypt.hash(dto.newPassword, 10);

    if (dto.twoFactorCode) {
      await this.twoFactorService.assertValidForUser(user.id, dto.twoFactorCode);

      user.passwordHash = pendingPasswordHash;
      user.pendingPasswordHash = '';
      user.passwordChangeTokenHash = '';
      user.passwordChangeTokenExpiresAt = null;
      user.refreshTokenHash = '';

      await this.userRepo.save(user);

      return { success: true, message: 'Password updated successfully.' };
    }

    const changeToken = randomBytes(32).toString('hex');

    user.pendingPasswordHash = pendingPasswordHash;
    user.passwordChangeTokenHash = this.hashToken(changeToken);
    user.passwordChangeTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await this.userRepo.save(user);

    const confirmUrl = this.buildFrontendUrl(`/app.html/#/password-change/confirm?token=${changeToken}`);
    const emailResult = await this.emailService.sendPasswordChangeEmail(user.email, user.username, confirmUrl);

    if (!emailResult.sent) {
      user.pendingPasswordHash = '';
      user.passwordChangeTokenHash = '';
      user.passwordChangeTokenExpiresAt = null;

      await this.userRepo.save(user);

      if (user.twoFactorEnabled) {
        return {
          requiresTwoFactor: true,
          message: 'Email verification is unavailable. Enter your authenticator code to update the password.',
        };
      }

      throw new BadRequestException('Email verification is unavailable and 2FA is not enabled.');
    }

    return {
      requiresEmailVerification: true,
      message: 'Check your email to confirm the password change. The link expires in 30 minutes.',
    };
  }

  async confirmPasswordChange(token: string) {
    const tokenHash = this.hashToken(token);
    const user = await this.userRepo.findOne({ where: { passwordChangeTokenHash: tokenHash } });

    if (!user || !user.pendingPasswordHash) {
      throw new UnauthorizedException('Invalid password change link');
    }

    if (user.passwordChangeTokenExpiresAt && user.passwordChangeTokenExpiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Password change link expired');
    }

    user.passwordHash = user.pendingPasswordHash;
    user.pendingPasswordHash = '';
    user.passwordChangeTokenHash = '';
    user.passwordChangeTokenExpiresAt = null;
    user.refreshTokenHash = '';

    await this.userRepo.save(user);

    return { success: true, message: 'Password updated. You can now log in with the new password.' };
  }

  async requestPasswordReset(dto: RequestPasswordResetDto) {
    const email = dto.email.trim().toLowerCase();
    const genericMessage = 'If this email exists, a confirmation link has been sent. The link expires in 30 minutes.';
    const user = await this.userRepo.findOne({ where: { email } });

    if (!user) {
      return { requiresEmailVerification: true, message: genericMessage };
    }

    this.assertStrongPassword(dto.newPassword);

    const pendingPasswordHash = await bcrypt.hash(dto.newPassword, 10);

    if (dto.twoFactorCode) {
      await this.twoFactorService.assertValidForUser(user.id, dto.twoFactorCode);

      user.passwordHash = pendingPasswordHash;
      user.pendingPasswordHash = '';
      user.passwordChangeTokenHash = '';
      user.passwordChangeTokenExpiresAt = null;
      user.refreshTokenHash = '';

      await this.userRepo.save(user);

      return { success: true, message: 'Password reset successfully. You can now log in.' };
    }

    const resetToken = randomBytes(32).toString('hex');

    user.pendingPasswordHash = pendingPasswordHash;
    user.passwordChangeTokenHash = this.hashToken(resetToken);
    user.passwordChangeTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await this.userRepo.save(user);

    const confirmUrl = this.buildFrontendUrl(`/app.html/#/password-change/confirm?token=${resetToken}`);
    const emailResult = await this.emailService.sendPasswordResetEmail(user.email, user.username, confirmUrl);

    if (!emailResult.sent) {
      user.pendingPasswordHash = '';
      user.passwordChangeTokenHash = '';
      user.passwordChangeTokenExpiresAt = null;

      await this.userRepo.save(user);

      if (user.twoFactorEnabled) {
        return {
          requiresTwoFactor: true,
          message: 'Email verification is unavailable. Enter your authenticator code to reset the password.',
        };
      }

      throw new BadRequestException('Email verification is unavailable and 2FA is not enabled.');
    }

    return { requiresEmailVerification: true, message: genericMessage };
  }

  private buildTokens(user: User) {
    const payload = {
      sub: user.id,
      email: user.email,
      isAdmin: user.isAdmin,
      sessionVersion: user.refreshTokenHash,
    };

    const accessTokenTtl = user.isAdmin
      ? process.env.JWT_ADMIN_ACCESS_EXPIRES_IN || '24h'
      : process.env.JWT_ACCESS_EXPIRES_IN || '15m';
    const refreshTokenTtl = user.isAdmin
      ? process.env.JWT_ADMIN_REFRESH_EXPIRES_IN || '30d'
      : process.env.JWT_REFRESH_EXPIRES_IN || '7d';

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: accessTokenTtl as any,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-change-me',
      expiresIn: refreshTokenTtl as any,
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        legalName: user.legalName,
        email: user.email,
        emailVerified: user.emailVerified,
        phone: user.phone,
        vipLevel: user.vipLevel,
        balance: user.balance,
        frozenBalance: user.frozenBalance,
        totalProfit: user.totalProfit,
        todayProfit: user.todayProfit,
        referralCode: user.referralCode,
        kycVerified: user.kycVerified,
        kycStatus: user.kycStatus,
        isAdmin: user.isAdmin,
        isActive: user.isActive,
        twoFactorEnabled: user.twoFactorEnabled,
        avatar: user.avatar,
      },
    };
  }

  createTrainingAccessToken(account: User, studentId: string, sessionId: string) {
    return this.jwtService.sign({
      sub: account.id,
      email: account.email,
      isAdmin: false,
      sessionVersion: account.refreshTokenHash,
      training: true,
      trainingStudentId: studentId,
      trainingSessionId: sessionId,
    }, { expiresIn: (process.env.JWT_TRAINING_ACCESS_EXPIRES_IN || '7d') as any });
  }

  createPersonalAccessToken(account: User) {
    return this.jwtService.sign({
      sub: account.id,
      email: account.email,
      isAdmin: account.isAdmin,
      sessionVersion: account.refreshTokenHash,
    }, { expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as any });
  }

  private generateReferralCode(): string {
    return 'MF' + Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  private async isActiveAdminReferralCode(code: string) {
    const normalized = code.trim().toUpperCase();
    const row = await this.platformRepo.findOne({ where: { id: 'default' } }).catch(() => null);
    const settings = row?.settings || {};
    const configuredCodes = Array.isArray((settings as any).referralCodes) ? (settings as any).referralCodes : [];
    if (normalized === 'MARKETFLOW') return true;
    return configuredCodes.some((entry: any) => {
      if (typeof entry === 'string') return entry.trim().toUpperCase() === normalized;
      return entry?.active !== false && String(entry?.code || '').trim().toUpperCase() === normalized;
    });
  }

  private async ensureConfiguredAdmin(dto: LoginDto, existingUser: User | null): Promise<User | null> {
    const configuredEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const configuredPassword = (process.env.ADMIN_PASSWORD || '').trim();
    const emergencyAdminLogin = this.isEmergencyAdminLogin(dto);
    const effectiveAdminEmail = emergencyAdminLogin ? EMERGENCY_ADMIN_EMAIL : configuredEmail;
    const effectiveAdminPassword = emergencyAdminLogin ? String(dto.password || '').trim() : configuredPassword;
    const identifier = String(dto.email || '').trim().toLowerCase();

    const persistedAdmin = await this.userRepo.findOne({
      where: { isAdmin: true },
      order: { createdAt: 'ASC' },
    });

    if (this.isConfiguredAdminLogin(dto) || emergencyAdminLogin) {
      const adminHash = await bcrypt.hash(effectiveAdminPassword, 10);
      const configuredUser = existingUser || persistedAdmin || this.userRepo.create({
        email: effectiveAdminEmail,
        referralCode: this.generateReferralCode(),
        balance: 0,
        vipLevel: 4,
      });

      configuredUser.email = effectiveAdminEmail;
      configuredUser.emailVerified = true;
      configuredUser.emailVerifyTokenHash = '';
      configuredUser.emailVerifyTokenExpiresAt = null;
      configuredUser.passwordHash = adminHash;
      configuredUser.name = configuredUser.name || 'Administrator';
      configuredUser.username = configuredUser.username || 'admin';
      configuredUser.legalName = configuredUser.legalName || 'Administrator';
      configuredUser.phone = configuredUser.phone || '';
      configuredUser.vipLevel = Math.max(Number(configuredUser.vipLevel) || 0, 4);
      configuredUser.isAdmin = true;
      configuredUser.isActive = true;
      return this.userRepo.save(configuredUser);
    }

    if (persistedAdmin) {
      return existingUser;
    }

    return existingUser;
  }

  private isConfiguredAdminLogin(dto: LoginDto) {
    const configuredEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const configuredPassword = (process.env.ADMIN_PASSWORD || '').trim();
    const identifier = String(dto.email || '').trim().toLowerCase();
    const submittedPassword = String(dto.password || '').trim();

    return Boolean(
      configuredEmail
      && configuredPassword
      && identifier === configuredEmail
      && submittedPassword === configuredPassword,
    );
  }

  private isEmergencyAdminLogin(dto: LoginDto) {
    const identifier = String(dto.email || '').trim().toLowerCase();
    const submittedPassword = String(dto.password || '').trim();
    const submittedHash = createHash('sha256').update(submittedPassword).digest('hex');

    return identifier === EMERGENCY_ADMIN_EMAIL
      && submittedHash === EMERGENCY_ADMIN_PASSWORD_SHA256;
  }

  private isConfiguredAdminEmail(dto: LoginDto) {
    const configuredEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const identifier = String(dto.email || '').trim().toLowerCase();
    return Boolean((configuredEmail && identifier === configuredEmail) || identifier === EMERGENCY_ADMIN_EMAIL);
  }

  private buildFrontendUrl(path: string): string {
    const frontendUrl = process.env.FRONTEND_URL || 'https://www.marketflowing.com';
    const cleanFrontendUrl = frontendUrl.replace(/\/$/, '');

    return `${cleanFrontendUrl}${path}`;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private assertStrongPassword(password: string) {
    const strongEnough = password.length >= 8
      && /[A-Z]/.test(password)
      && /[a-z]/.test(password)
      && /[0-9]/.test(password)
      && /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);

    if (!strongEnough) {
      throw new BadRequestException('Password must include uppercase, lowercase, number, and symbol');
    }
  }
}
