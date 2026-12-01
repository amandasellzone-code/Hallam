import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type EmailProvider = 'brevo' | 'resend' | 'dev-log';

export interface EmailResult {
  sent: boolean;
  provider: EmailProvider;
}

interface Mailbox {
  name: string;
  email: string;
}

/**
 * Envoi des e-mails transactionnels de la plateforme.
 *
 * Deux transporteurs sont pris en charge :
 * - **Brevo** (prioritaire) : `BREVO_API_KEY` + `EMAIL_FROM`.
 * - **Resend** (repli) : `RESEND_API_KEY`.
 *
 * Si aucun transporteur n'est configure, le lien est ecrit dans les logs
 * (`dev-log`) : le developpement reste utilisable sans SMTP externe.
 *
 * La cle API n'est jamais codee en dur : elle vient exclusivement de
 * l'environnement (`backend/.env`, ignore par git, ou variables Render).
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private configService: ConfigService) {}

  /** Palette Hallam : encre `#231e22`, primaire `#0066ff`, aplats satures. */
  private layout(content: string): string {
    return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f7f7f7">
    <div style="font-family:Arial,Helvetica,sans-serif;line-height:1.55;color:#231e22;max-width:560px;margin:0 auto;padding:32px 16px">
      <div style="background:#ffffff;border:1px solid #e6e6e6;border-radius:12px;padding:32px">
        ${content}
      </div>
      <p style="margin:16px 0 0;font-size:12px;color:#878385;text-align:center">
        Hallam Station &middot; ${this.mailbox().email}
      </p>
    </div>
  </body>
</html>`;
  }

  private button(label: string, url: string): string {
    return `<a href="${url}" style="display:inline-block;padding:13px 24px;background:#0066ff;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700">${label}</a>`;
  }

  private mailbox(): Mailbox {
    const raw =
      this.configService.get<string>('EMAIL_FROM') ||
      'Hallam Station <no-reply@hallam.services>';
    const match = /^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/.exec(raw);
    if (match) {
      return { name: match[1] || 'Hallam Station', email: match[2] };
    }
    return { name: 'Hallam Station', email: raw.trim() };
  }

  /**
   * Envoi un e-mail via le transporteur configure.
   * Ne leve jamais : un echec d'envoi est signale dans le retour.
   */
  private async dispatch(
    to: string,
    subject: string,
    htmlContent: string,
  ): Promise<EmailResult> {
    const brevoApiKey = this.configService.get<string>('BREVO_API_KEY');
    const resendApiKey = this.configService.get<string>('RESEND_API_KEY');

    if (brevoApiKey) {
      return this.sendWithBrevo(brevoApiKey, to, subject, htmlContent);
    }

    if (resendApiKey) {
      return this.sendWithResend(resendApiKey, to, subject, htmlContent);
    }

    this.logger.warn(
      `Email provider not configured (BREVO_API_KEY / RESEND_API_KEY absent). Link for ${to}: see server logs.`,
    );
    return { sent: false, provider: 'dev-log' };
  }

  private async sendWithBrevo(
    apiKey: string,
    to: string,
    subject: string,
    htmlContent: string,
  ): Promise<EmailResult> {
    const from = this.mailbox();

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: from.name, email: from.email },
        to: [{ email: to }],
        subject,
        htmlContent,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`Brevo send failed: ${body}`);
      return { sent: false, provider: 'brevo' };
    }

    return { sent: true, provider: 'brevo' };
  }

  private async sendWithResend(
    apiKey: string,
    to: string,
    subject: string,
    htmlContent: string,
  ): Promise<EmailResult> {
    const from = this.mailbox();

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${from.name} <${from.email}>`,
        to,
        subject,
        html: htmlContent,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`Resend send failed: ${body}`);
      return { sent: false, provider: 'resend' };
    }

    return { sent: true, provider: 'resend' };
  }

  /** Validation d'adresse a l'inscription : le compte n'est actif qu'apres clic. */
  async sendVerificationEmail(
    to: string,
    username: string,
    verifyUrl: string,
  ): Promise<EmailResult> {
    const html = this.layout(`
      <h1 style="margin:0 0 16px;font-size:22px;color:#231e22">Welcome to Hallam Station${username ? `, ${username}` : ''}.</h1>
      <p style="margin:0 0 16px;color:#666666">Your account has been created. Confirm your email address to activate your login and access your product data tasks.</p>
      ${this.button('Confirm my email', verifyUrl)}
      <p style="margin:20px 0 0;font-size:13px;color:#878385">If the button does not work, open this link:<br /><a href="${verifyUrl}" style="color:#0066ff">${verifyUrl}</a></p>
    `);

    return this.dispatch(to, 'Confirm your Hallam Station account', html);
  }

  /** Confirmation de changement de mot de passe (demande initiee par l'utilisateur). */
  async sendPasswordChangeEmail(
    to: string,
    username: string,
    confirmUrl: string,
  ): Promise<EmailResult> {
    const html = this.layout(`
      <h1 style="margin:0 0 16px;font-size:22px;color:#231e22">Password change confirmation</h1>
      <p style="margin:0 0 16px;color:#666666">Hello ${username || 'there'}, confirm this request to update your Hallam Station password.</p>
      <p style="margin:0 0 16px;color:#666666">If you did not request this change, you can ignore this email and keep your current password.</p>
      ${this.button('Confirm password change', confirmUrl)}
      <p style="margin:20px 0 0;font-size:13px;color:#878385">If the button does not work, open this link:<br /><a href="${confirmUrl}" style="color:#0066ff">${confirmUrl}</a></p>
    `);

    return this.dispatch(to, 'Confirm your Hallam Station password change', html);
  }

  /** Reinitialisation de mot de passe (lien a usage unique). */
  async sendPasswordResetEmail(
    to: string,
    username: string,
    confirmUrl: string,
  ): Promise<EmailResult> {
    const html = this.layout(`
      <h1 style="margin:0 0 16px;font-size:22px;color:#231e22">Password reset confirmation</h1>
      <p style="margin:0 0 16px;color:#666666">Hello ${username || 'there'}, confirm this request to reset your Hallam Station password.</p>
      <p style="margin:0 0 16px;color:#666666">If you did not request this reset, ignore this email and keep your current password.</p>
      ${this.button('Confirm password reset', confirmUrl)}
      <p style="margin:20px 0 0;font-size:13px;color:#878385">If the button does not work, open this link:<br /><a href="${confirmUrl}" style="color:#0066ff">${confirmUrl}</a></p>
    `);

    return this.dispatch(to, 'Confirm your Hallam Station password reset', html);
  }

  /** Changement d'adresse e-mail (nouvelle adresse a confirmer). */
  async sendEmailChangeEmail(
    to: string,
    username: string,
    confirmUrl: string,
  ): Promise<EmailResult> {
    const html = this.layout(`
      <h1 style="margin:0 0 16px;font-size:22px;color:#231e22">Email change confirmation</h1>
      <p style="margin:0 0 16px;color:#666666">Hello ${username || 'there'}, confirm this request to use this email address on your Hallam Station account.</p>
      <p style="margin:0 0 16px;color:#666666">If you did not request this change, ignore this email and keep your current account email address.</p>
      ${this.button('Confirm email change', confirmUrl)}
      <p style="margin:20px 0 0;font-size:13px;color:#878385">If the button does not work, open this link:<br /><a href="${confirmUrl}" style="color:#0066ff">${confirmUrl}</a></p>
    `);

    return this.dispatch(to, 'Confirm your Hallam Station email change', html);
  }
}
