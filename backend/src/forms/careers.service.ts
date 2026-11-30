import { DEFAULT_CAREER_QUESTIONS, validateQuestions, validateAnswers } from './career-questions';
import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { CareerApplicationDto, CareerJobDto } from './careers.dto';
import { CAREERS_RECIPIENT, DEFAULT_CAREER_JOB } from './careers.defaults';

@Injectable()
export class CareersService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(CareersService.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;

  constructor(private readonly db: DataSource, private readonly config: ConfigService) {}

  // Called after FormsService has created the shared submissions table.
  async initialize() {
    await this.db.query(`CREATE TABLE IF NOT EXISTS career_jobs (
      id uuid PRIMARY KEY, slug varchar(80) UNIQUE NOT NULL, content jsonb NOT NULL,
      status varchar(20) NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    )`);
    await this.db.query(`CREATE TABLE IF NOT EXISTS career_applications (
      request_id uuid PRIMARY KEY, submission_id uuid UNIQUE NOT NULL REFERENCES form_submissions(id),
      fingerprint varchar(64) NOT NULL, resume_name varchar(120), resume_data bytea
    )`);
    await this.db.query(`CREATE TABLE IF NOT EXISTS career_emails (
      id uuid PRIMARY KEY, submission_id uuid NOT NULL REFERENCES form_submissions(id),
      kind varchar(20) NOT NULL, message jsonb NOT NULL, state varchar(20) NOT NULL DEFAULT 'pending',
      attempts int NOT NULL DEFAULT 0, first_attempt_at timestamptz, attempted_at timestamptz,
      next_attempt_at timestamptz NOT NULL DEFAULT now(), provider_id text, error text,
      UNIQUE(submission_id, kind)
    )`);
    await this.db.query(`CREATE INDEX IF NOT EXISTS career_emails_queue ON career_emails(state, next_attempt_at)`);
    await this.db.query(`INSERT INTO career_jobs (id, slug, content, status) VALUES ($1, $2, $3, $4) ON CONFLICT(slug) DO NOTHING`,
      [randomUUID(), DEFAULT_CAREER_JOB.slug, JSON.stringify(DEFAULT_CAREER_JOB), DEFAULT_CAREER_JOB.status]);
  }

  onApplicationBootstrap() {
    this.timer = setInterval(() => { void this.flushEmails().catch(() => this.logger.error('Careers email queue unavailable')); }, 60_000);
    this.timer.unref();
  }

  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }

  private serializeJob(row: any) {
    return { ...row.content, questions: row.content.questions ?? DEFAULT_CAREER_QUESTIONS, id: row.id, slug: row.slug, status: row.status, updatedAt: row.updated_at };
  }

  async jobs(admin = false) {
    const rows = await this.db.query(`SELECT * FROM career_jobs ${admin ? '' : "WHERE status = 'published'"} ORDER BY created_at DESC`);
    return rows.map(row => this.serializeJob(row));
  }

  async job(slug: string) {
    const [row] = await this.db.query("SELECT * FROM career_jobs WHERE slug = $1 AND status = 'published'", [slug]);
    if (!row) throw new NotFoundException('This vacancy is not currently open.');
    return this.serializeJob(row);
  }

  async saveJob(input: CareerJobDto, id?: string) {
    const content = Object.fromEntries(Object.entries(input).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value]));
    if (Object.values(content).some(value => !value)) throw new BadRequestException('Complete every job field before saving.');
    if (input.questions !== undefined) content.questions = validateQuestions(input.questions);
    else if (id) {
      const [existing] = await this.db.query('SELECT * FROM career_jobs WHERE id=$1', [id]);
      content.questions = existing?.content?.questions ?? DEFAULT_CAREER_QUESTIONS;
    } else content.questions = DEFAULT_CAREER_QUESTIONS;
    try {
      const rows = id
        ? (await this.db.query('UPDATE career_jobs SET slug=$2, content=$3, status=$4, updated_at=now() WHERE id=$1 RETURNING *', [id, content.slug, JSON.stringify(content), content.status]))[0]
        : await this.db.query('INSERT INTO career_jobs(id, slug, content, status) VALUES($1,$2,$3,$4) RETURNING *', [randomUUID(), content.slug, JSON.stringify(content), content.status]);
      if (!rows[0]) throw new NotFoundException('Vacancy not found');
      return this.serializeJob(rows[0]);
    } catch (error) {
      if ((error as any).code === '23505') throw new ConflictException('Another vacancy already uses this URL.');
      throw error;
    }
  }

  private resume(input: CareerApplicationDto) {
    if (!input.resumeBase64 && !input.resumeName) return null;
    if (!input.resumeName || !input.resumeBase64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(input.resumeBase64)) {
      throw new BadRequestException('Please upload a valid PDF CV.');
    }
    const data = Buffer.from(input.resumeBase64, 'base64');
    if (data.length > 2 * 1024 * 1024 || data.subarray(0, 5).toString() !== '%PDF-' || !/\.pdf$/i.test(input.resumeName)) {
      throw new BadRequestException('The CV must be a PDF of 2 MB or less.');
    }
    return { name: input.resumeName.replace(/[^a-zA-Z0-9._ -]/g, '_'), data };
  }

  async apply(slug: string, input: CareerApplicationDto) {
    if (input.website || input.consent !== true) throw new BadRequestException('Please complete the application and accept the privacy notice.');
    const resume = this.resume(input);
    const details = {
      fullName: input.fullName.trim(), email: input.email.trim().toLowerCase(), phone: (input.phone || '').trim(),
      country: (input.country || '').trim(), availability: (input.availability || '').trim(), experience: (input.experience || '').trim(),
    };
    if (details.fullName.length < 2) {
      throw new BadRequestException('Please complete your full name.');
    }
    const fingerprint = createHash('sha256').update(JSON.stringify({ slug, ...details, cv: input.resumeBase64 || '', ...(input.answers && Object.keys(input.answers).length ? { answers: Object.fromEntries(Object.entries(input.answers).sort(([a], [b]) => a.localeCompare(b))) } : {}) })).digest('hex');
    const result = await this.db.transaction(async manager => {
      // Serialise retries of the same request, including two simultaneous browser submissions.
      await manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [input.requestId]);
      const [existing] = await manager.query(`SELECT a.fingerprint, s.payload FROM career_applications a
        JOIN form_submissions s ON s.id=a.submission_id WHERE a.request_id=$1`, [input.requestId]);
      if (existing) {
        if (existing.fingerprint !== fingerprint) throw new ConflictException('This request was already submitted with different details.');
        return { applicationCode: JSON.parse(existing.payload).applicationCode };
      }
      const [row] = await manager.query("SELECT * FROM career_jobs WHERE slug=$1 AND status='published' FOR SHARE", [slug]);
      if (!row) throw new BadRequestException('This vacancy is no longer accepting applications.');
      const job = this.serializeJob(row);
      const questionAnswers = validateAnswers(validateQuestions(job.questions), details, input.answers);
      for (const key of ['country', 'phone', 'availability', 'experience']) {
        details[key] = questionAnswers.find(q => q.id === key)?.answer || '';
      }
      const id = randomUUID();
      const applicationCode = `MFR-${randomBytes(12).toString('hex').toUpperCase()}`;
      const payload = { ...details, questionAnswers, applicationCode, jobId: job.id, jobTitle: job.title, jobSlug: slug,
        source: 'careers', consent: true, consentAt: new Date().toISOString(),
        privacyNotice: 'Application details are used by Hallam Station to assess this application and contact the candidate about recruitment.',
        resumeName: resume?.name || '', jobTerms: { contract: job.contract, schedule: job.schedule, compensation: job.compensation, conditions: job.conditions } };
      await manager.query(`INSERT INTO form_submissions(id,form_type,full_name,email,phone,country,payload,status)
        VALUES($1,'candidate-rater',$2,$3,$4,$5,$6,'new')`, [id, details.fullName, details.email, details.phone, details.country, JSON.stringify(payload)]);
      await manager.query('INSERT INTO career_applications(request_id,submission_id,fingerprint,resume_name,resume_data) VALUES($1,$2,$3,$4,$5)',
        [input.requestId, id, fingerprint, resume?.name || null, resume?.data || null]);
      const site = (this.config.get<string>('FRONTEND_URL') || 'https://www.marketflowing.com').replace(/\/$/, '');
      const messages = [
        { kind: 'hr', message: { to: CAREERS_RECIPIENT, reply_to: details.email,
          subject: `Application: ${job.title} — ${applicationCode}`,
          text: `New Hallam Station application\n\nRole: ${job.title}\nReference: ${applicationCode}\nName: ${details.fullName}\nEmail: ${details.email}\n\nApplication answers:\n${questionAnswers.map(q => `${q.label}: ${q.answer || 'Not provided'}`).join('\n')}\n\nCV: ${resume ? 'Available securely in the administration' : 'Not attached'}\n\nReview in Hallam Station: ${site}/app.html/#/admin/forms` } },
        { kind: 'receipt', message: { to: details.email, reply_to: CAREERS_RECIPIENT,
          subject: `Hallam Station — application received (${applicationCode})`,
          text: `Hello ${details.fullName},\n\nWe have received your application for ${job.title}.\n\nYour reference: ${applicationCode}\nKeep this reference private. Check progress at ${site}/app.html/#/forms/candidate-rater/status\n\nThe recruitment team will review your application. This acknowledgement is not an offer of employment.\n\nHallam Station Recruitment\n${CAREERS_RECIPIENT}` } },
      ];
      for (const entry of messages) await manager.query('INSERT INTO career_emails(id,submission_id,kind,message) VALUES($1,$2,$3,$4)', [randomUUID(), id, entry.kind, JSON.stringify(entry.message)]);
      return { applicationCode };
    });
    // Persistence completes before delivery; mail failure never discards a candidature.
    void this.flushEmails().catch(() => this.logger.error('Careers emails remain queued'));
    return result;
  }

  async downloadResume(id: string) {
    const [row] = await this.db.query('SELECT resume_name, resume_data FROM career_applications WHERE submission_id=$1', [id]);
    if (!row?.resume_data) throw new NotFoundException('No CV attached');
    return { filename: row.resume_name, base64: row.resume_data.toString('base64') };
  }

  async emailStatus() {
    const emails = await this.db.query(`SELECT e.id, e.submission_id AS "submissionId", e.kind, e.state, e.attempts,
      e.provider_id AS "providerId", e.error, e.attempted_at AS "attemptedAt", s.full_name AS "fullName"
      FROM career_emails e JOIN form_submissions s ON s.id=e.submission_id
      ORDER BY CASE WHEN e.state='sent' THEN 1 ELSE 0 END, s.created_at DESC LIMIT 100`);
    return { configured: Boolean(this.config.get('RESEND_API_KEY') && this.config.get('EMAIL_FROM')), recipient: CAREERS_RECIPIENT, emails };
  }

  async retryEmail(id: string) {
    // Never retry an ambiguous send beyond the provider's 24-hour deduplication window.
    const [[row]] = await this.db.query(`UPDATE career_emails SET state='pending', attempts=0, next_attempt_at=now()
      WHERE id=$1 AND state='failed' AND first_attempt_at > now()-interval '23 hours' RETURNING id`, [id]);
    if (!row) throw new BadRequestException('This email cannot be retried safely. Check the provider logs before taking further action.');
    void this.flushEmails().catch(() => this.logger.error('Careers email retry remains queued'));
    return { queued: true };
  }

  async flushEmails() {
    if (this.running) return;
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    const from = this.config.get<string>('EMAIL_FROM');
    if (!apiKey || !from) return;
    this.running = true;
    try {
      await this.db.query(`UPDATE career_emails SET state='needs_review', error='Check provider logs before resending: deduplication window expired.'
        WHERE state IN ('pending','failed','sending') AND first_attempt_at < now()-interval '23 hours'`);
      for (let i = 0; i < 10; i++) {
        const [[row]] = await this.db.query(`UPDATE career_emails SET state='sending', attempts=attempts+1,
          first_attempt_at=coalesce(first_attempt_at,now()), attempted_at=now(),
          message=CASE WHEN message ? 'from' THEN message ELSE message || jsonb_build_object('from',$1::text) END
          WHERE id=(SELECT id FROM career_emails WHERE
            ((state IN ('pending','failed') AND attempts<5 AND next_attempt_at<=now()) OR
              (state='sending' AND attempted_at<now()-interval '2 minutes'))
            AND (first_attempt_at IS NULL OR first_attempt_at>now()-interval '23 hours')
            ORDER BY next_attempt_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING *`, [from]);
        if (!row) break;
        let providerId = '';
        let error = '';
        try {
          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST', signal: AbortSignal.timeout(10_000),
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `career-${row.id}` },
            body: JSON.stringify(row.message),
          });
          if (!response.ok) error = `Email provider returned HTTP ${response.status}.`;
          else {
            const result = await response.json();
            providerId = typeof result.id === 'string' ? result.id : '';
            if (!providerId) error = 'Provider acknowledgement missing; delivery is unconfirmed.';
          }
        } catch { error = 'Email provider unavailable or timed out; delivery is unconfirmed.'; }
        await this.db.query(`UPDATE career_emails SET state=$2, provider_id=$3, error=$4,
          next_attempt_at=now()+interval '5 minutes' WHERE id=$1`, [row.id, providerId ? 'sent' : 'failed', providerId || null, error || null]);
      }
    } finally { this.running = false; }
  }
}
