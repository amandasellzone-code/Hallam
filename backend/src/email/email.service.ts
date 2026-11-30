import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private configService: ConfigService) {}

  async sendVerificationEmail(to: string, username: string, verifyUrl: string) {
    const resendApiKey = this.configService.get<string>('RESEND_API_KEY');
    const from = this.configService.get<string>('EMAIL_FROM') || 'Hallam Station <onboarding@resend.dev>';

    if (!resendApiKey) {
      this.logger.warn(`Email provider not configured. Verification link for ${to}: ${verifyUrl}`);
      return { sent: false, provider: 'dev-log' };
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        subject: 'Confirm your Hallam Station account',
        html: `
          <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
            <h2>Welcome to Hallam Station, ${username || 'there'}.</h2>
            <p>Your account has been created. Confirm your email to activate login.</p>
            <p><a href="${verifyUrl}" style="display:inline-block;padding:12px 18px;background:#c8a45c;color:#111;text-decoration:none;border-radius:6px;font-weight:700">Confirm email</a></p>
            <p>If the button does not work, open this link:</p>
            <p>${verifyUrl}</p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`Email send failed: ${body}`);
      return { sent: false, provider: 'resend' };
    }

    return { sent: true, provider: 'resend' };
  }

  async sendPasswordChangeEmail(to: string, username: string, confirmUrl: string) {
    const resendApiKey = this.configService.get<string>('RESEND_API_KEY');
    const from = this.configService.get<string>('EMAIL_FROM') || 'Hallam Station <onboarding@resend.dev>';

    if (!resendApiKey) {
      this.logger.warn(`Email provider not configured. Password change link for ${to}: ${confirmUrl}`);
      return { sent: false, provider: 'dev-log' };
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        subject: 'Confirm your Hallam Station password change',
        html: `
          <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
            <h2>Password change confirmation</h2>
            <p>Hello ${username || 'there'}, confirm this request to update your Hallam Station password.</p>
            <p>If you did not request this change, you can ignore this email.</p>
            <p><a href="${confirmUrl}" style="display:inline-block;padding:12px 18px;background:#c8a45c;color:#111;text-decoration:none;border-radius:6px;font-weight:700">Confirm password change</a></p>
            <p>If the button does not work, open this link:</p>
            <p>${confirmUrl}</p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`Password change email send failed: ${body}`);
      return { sent: false, provider: 'resend' };
    }

    return { sent: true, provider: 'resend' };
  }

  async sendPasswordResetEmail(to: string, username: string, confirmUrl: string) {
    const resendApiKey = this.configService.get<string>('RESEND_API_KEY');
    const from = this.configService.get<string>('EMAIL_FROM') || 'Hallam Station <onboarding@resend.dev>';

    if (!resendApiKey) {
      this.logger.warn(`Email provider not configured. Password reset link for ${to}: ${confirmUrl}`);
      return { sent: false, provider: 'dev-log' };
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        subject: 'Confirm your Hallam Station password reset',
        html: `
          <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
            <h2>Password reset confirmation</h2>
            <p>Hello ${username || 'there'}, confirm this request to reset your Hallam Station password.</p>
            <p>If you did not request this reset, ignore this email and keep your current password.</p>
            <p><a href="${confirmUrl}" style="display:inline-block;padding:12px 18px;background:#c8a45c;color:#111;text-decoration:none;border-radius:6px;font-weight:700">Confirm password reset</a></p>
            <p>If the button does not work, open this link:</p>
            <p>${confirmUrl}</p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`Password reset email send failed: ${body}`);
      return { sent: false, provider: 'resend' };
    }

    return { sent: true, provider: 'resend' };
  }

  async sendEmailChangeEmail(to: string, username: string, confirmUrl: string) {
    const resendApiKey = this.configService.get<string>('RESEND_API_KEY');
    const from = this.configService.get<string>('EMAIL_FROM') || 'Hallam Station <onboarding@resend.dev>';

    if (!resendApiKey) {
      this.logger.warn(`Email provider not configured. Email change link for ${to}: ${confirmUrl}`);
      return { sent: false, provider: 'dev-log' };
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        subject: 'Confirm your Hallam Station email change',
        html: `
          <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
            <h2>Email change confirmation</h2>
            <p>Hello ${username || 'there'}, confirm this request to use this email on your Hallam Station account.</p>
            <p>If you did not request this change, ignore this email and keep your current account email.</p>
            <p><a href="${confirmUrl}" style="display:inline-block;padding:12px 18px;background:#c8a45c;color:#111;text-decoration:none;border-radius:6px;font-weight:700">Confirm email change</a></p>
            <p>If the button does not work, open this link:</p>
            <p>${confirmUrl}</p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`Email change email send failed: ${body}`);
      return { sent: false, provider: 'resend' };
    }

    return { sent: true, provider: 'resend' };
  }
}
