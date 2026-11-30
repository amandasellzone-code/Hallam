import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

@Injectable()
export class TwoFactorService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  async setup(userId: string) {
    const user = await this.getUser(userId);
    if (user.twoFactorEnabled) {
      throw new BadRequestException('Two-factor authentication is already enabled');
    }

    const secret = authenticator.generateSecret();
    const issuer = 'Tradesflow';
    const otpauthUrl = authenticator.keyuri(user.email, issuer, secret);
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    user.twoFactorSecret = secret;
    await this.userRepo.save(user);

    return {
      otpauthUrl,
      qrCodeDataUrl,
      manualEntryKey: secret,
    };
  }

  async enable(userId: string, code: string) {
    const user = await this.getUser(userId);
    if (!user.twoFactorSecret) {
      throw new BadRequestException('Two-factor setup must be started first');
    }
    if (!this.isValidCode(user.twoFactorSecret, code)) {
      throw new BadRequestException('Invalid two-factor code');
    }

    user.twoFactorEnabled = true;
    await this.userRepo.save(user);

    return { success: true, twoFactorEnabled: true };
  }

  async verify(userId: string, code: string) {
    const user = await this.getUser(userId);
    this.assertEnabled(user);
    return { valid: this.isValidCode(user.twoFactorSecret, code) };
  }

  async disable(userId: string, code: string) {
    const user = await this.getUser(userId);
    this.assertEnabled(user);
    if (!this.isValidCode(user.twoFactorSecret, code)) {
      throw new BadRequestException('Invalid two-factor code');
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = '';
    await this.userRepo.save(user);

    return { success: true, twoFactorEnabled: false };
  }

  async assertValidForUser(userId: string, code?: string) {
    const user = await this.getUser(userId);
    this.assertEnabled(user);
    if (!code || !this.isValidCode(user.twoFactorSecret, code)) {
      throw new BadRequestException('A valid two-factor code is required');
    }
  }

  private async getUser(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  private assertEnabled(user: User) {
    if (!user.twoFactorEnabled || !user.twoFactorSecret) {
      throw new BadRequestException('Two-factor authentication is not enabled');
    }
  }

  private isValidCode(secret: string, code: string) {
    return authenticator.check(String(code || '').trim(), secret);
  }
}
