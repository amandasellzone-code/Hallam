import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FormSubmission } from '../entities/form-submission.entity';
import { CareersService } from './careers.service';

const ALLOWED_FORM_TYPES = new Set(['payslip-cars', 'candidate-rater']);
const ALLOWED_STATUSES = new Set(['new', 'pending_payment', 'paid', 'reviewed', 'approved', 'rejected']);

const DEFAULT_PAYSLIP_AGENTS = [
  'Alicia',
  'Amanda',
  'Jennifer',
  'Jessica Barron',
  'Kelvin Helzer',
  'Mariam Al Naer',
  'Mathiew Orthzan',
  'Susan',
];

const DEFAULT_PAYSLIP_SETTINGS = {
  ratePerReview: 10,
  defaultReviewCount: 2,
  reviewLinks: [
    'https://www.cars.com/vehicledetail/de96d9d0-eaaa-41d8-8687-24fd849be905/',
    'https://www.cars.com/vehicledetail/894aaca5-9772-4bc3-ac00-5ac6cefc9794/',
  ],
  paymentMethods: ['Crypto', 'CashApp', 'Newton', 'Others'],
  languages: ['EN', 'FR', 'ES', 'PT'],
};

@Injectable()
export class FormsService implements OnModuleInit {
  constructor(
    @InjectRepository(FormSubmission)
    private readonly submissions: Repository<FormSubmission>,
    private readonly careers: CareersService,
  ) {}

  async onModuleInit() {
    await this.submissions.query('create extension if not exists pgcrypto');
    await this.submissions.query(`
      create table if not exists form_submissions (
        id uuid primary key default gen_random_uuid(),
        form_type varchar not null,
        status varchar not null default 'new',
        full_name varchar not null default '',
        email varchar not null default '',
        phone varchar not null default '',
        country varchar not null default '',
        payload text not null default '{}',
        admin_notes text not null default '',
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `);
    await this.submissions.query(`
      create table if not exists form_settings (
        form_type varchar primary key,
        settings text not null default '{}',
        updated_at timestamptz not null default now()
      )
    `);
    await this.submissions.query(`
      create table if not exists form_resources (
        id uuid primary key default gen_random_uuid(),
        form_type varchar not null,
        resource_type varchar not null,
        name varchar not null,
        email varchar not null default '',
        phone varchar not null default '',
        metadata text not null default '{}',
        active boolean not null default true,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `);
    await this.seedPayslipAgents();
    await this.careers.initialize();
  }

  async create(formType: string, body: Record<string, any>) {
    const normalizedType = this.normalizeFormType(formType);
    const payload = this.sanitizePayload(body);
    const enrichedPayload: Record<string, any> = normalizedType === 'payslip-cars'
      ? await this.enrichPayslipPayload(payload)
      : this.enrichCandidatePayload(payload);
    const submission = this.submissions.create({
      formType: normalizedType,
      fullName: String(enrichedPayload.fullName || enrichedPayload.name || '').trim(),
      email: String(enrichedPayload.email || '').trim().toLowerCase(),
      phone: String(enrichedPayload.phone || enrichedPayload.whatsapp || '').trim(),
      country: String(enrichedPayload.country || enrichedPayload.nationality || '').trim(),
      payload: JSON.stringify(enrichedPayload),
      status: normalizedType === 'payslip-cars' ? 'pending_payment' : 'new',
    });
    const saved = await this.submissions.save(submission);
    return this.serialize(saved);
  }

  async pendingCount() {
    const count = await this.submissions.createQueryBuilder('submission')
      .where('submission.status IN (:...statuses)', { statuses: ['new', 'pending_payment', 'paid'] }).getCount();
    return { count };
  }

  async findAll(filters: { formType?: string; status?: string }) {
    const query = this.submissions.createQueryBuilder('submission')
      .orderBy('submission.createdAt', 'DESC');

    if (filters.formType && filters.formType !== 'all') {
      query.andWhere('submission.formType = :formType', {
        formType: this.normalizeFormType(filters.formType),
      });
    }

    if (filters.status && filters.status !== 'all') {
      query.andWhere('submission.status = :status', {
        status: this.normalizeStatus(filters.status),
      });
    }

    const rows = await query.getMany();
    return rows.map((row) => this.serialize(row));
  }

  async update(id: string, body: { status?: string; adminNotes?: string; trainingGroupId?: string }) {
    const submission = await this.submissions.findOneByOrFail({ id });
    if (body.status !== undefined) submission.status = this.normalizeStatus(body.status);
    if (body.adminNotes !== undefined) submission.adminNotes = String(body.adminNotes || '').trim();
    if (body.trainingGroupId !== undefined && submission.formType === 'candidate-rater') {
      const payload = this.parseJson(submission.payload || '{}');
      payload.trainingGroupId = String(body.trainingGroupId || '').trim();
      submission.payload = JSON.stringify(payload);
    }
    const saved = await this.submissions.save(submission);
    return this.serialize(saved);
  }

  async checkCandidateStatus(code: string) {
    const normalizedCode = String(code || '').trim().toUpperCase();
    if (!normalizedCode) throw new BadRequestException('Application code is required');

    const rows = await this.submissions.find({
      where: { formType: 'candidate-rater' },
      order: { createdAt: 'DESC' },
    });
    const submission = rows.find((row) => {
      const payload = this.parseJson(row.payload || '{}');
      return String(payload.applicationCode || '').toUpperCase() === normalizedCode;
    });
    if (!submission) {
      throw new BadRequestException('Application code not found');
    }

    const serialized = this.serialize(submission);
    const trainingGroup = serialized.status === 'approved'
      ? await this.candidateTrainingGroup(serialized.payload?.trainingGroupId)
      : null;

    return {
      code: serialized.payload?.applicationCode || normalizedCode,
      status: serialized.status,
      fullName: serialized.fullName,
      approved: serialized.status === 'approved',
      trainingGroup: serialized.status === 'approved' ? trainingGroup : null,
    };
  }

  async candidateTrainingAccess(code: string) {
    const normalizedCode = String(code || '').trim().toUpperCase();
    if (!/^MFR-[A-Z0-9]{8,32}$/.test(normalizedCode)) return { state: 'invalid' as const };
    // References are bearer secrets: look up only the matching rows, never return applicant details.
    const rows = await this.submissions.query(`SELECT status, payload FROM form_submissions
      WHERE form_type = 'candidate-rater' AND upper(payload::jsonb ->> 'applicationCode') = $1 LIMIT 2`, [normalizedCode]);
    if (rows.length !== 1) return { state: 'invalid' as const };
    const submission = rows[0];
    if (submission.status === 'rejected') return { state: 'unavailable' as const };
    if (submission.status !== 'approved') return { state: 'pending' as const };
    const group = await this.candidateTrainingGroup(this.parseJson(submission.payload).trainingGroupId);
    if (!group) return { state: 'awaiting_session' as const };
    return { state: 'ready' as const, session: { name: group.name, url: group.metadata.telegramUrl } };
  }

  private async candidateTrainingGroup(id: unknown) {
    if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
    const group = await this.getResourceById(id);
    if (!group?.active || group.formType !== 'candidate-rater' || group.resourceType !== 'training-group') return null;
    try {
      const url = new URL(group.metadata.telegramUrl);
      if (url.protocol !== 'https:' || url.username || url.password) return null;
      return { id: group.id, name: group.name, active: true, metadata: {
        telegramUrl: url.href, description: typeof group.metadata.description === 'string' ? group.metadata.description : '',
      } };
    } catch { return null; }
  }

  async getPublicConfig(formType: string) {
    const normalizedType = this.normalizeFormType(formType);
    if (normalizedType !== 'payslip-cars') return {};
    const settings = await this.getPayslipSettings();
    const agents = await this.getResources('payslip-cars', 'guide-agent', true);
    return {
      settings,
      guideAgents: agents,
    };
  }

  async getPayslipAdminConfig() {
    return {
      settings: await this.getPayslipSettings(),
      guideAgents: await this.getResources('payslip-cars', 'guide-agent'),
      receptionists: await this.getResources('payslip-cars', 'receptionist'),
    };
  }

  async getCandidateAdminConfig() {
    return {
      trainingGroups: await this.getResources('candidate-rater', 'training-group'),
    };
  }

  async updatePayslipSettings(settings: Record<string, any>) {
    const next = this.normalizePayslipSettings(settings);
    await this.submissions.query(`
      insert into form_settings (form_type, settings, updated_at)
      values ($1, $2, now())
      on conflict (form_type)
      do update set settings = excluded.settings, updated_at = now()
    `, ['payslip-cars', JSON.stringify(next)]);
    return next;
  }

  async createResource(resourceType: string, body: Record<string, any>, formType = 'payslip-cars') {
    const type = this.normalizeResourceType(resourceType);
    const normalizedFormType = this.normalizeFormType(formType);
    const metadata = this.sanitizePayload(body.metadata || {});
    const result = await this.submissions.query(`
      insert into form_resources (form_type, resource_type, name, email, phone, metadata, active)
      values ($1, $2, $3, $4, $5, $6, $7)
      returning *
    `, [
      normalizedFormType,
      type,
      String(body.name || '').trim(),
      String(body.email || '').trim().toLowerCase(),
      String(body.phone || '').trim(),
      JSON.stringify(metadata),
      body.active !== false,
    ]);
    return this.serializeResource(result[0]);
  }

  async updateResource(resourceType: string, id: string, body: Record<string, any>) {
    this.normalizeResourceType(resourceType);
    const current = await this.submissions.query('select * from form_resources where id = $1', [id]);
    if (!current[0]) throw new BadRequestException('Resource not found');
    const metadata = body.metadata !== undefined ? this.sanitizePayload(body.metadata || {}) : this.parseJson(current[0].metadata);
    const result = await this.submissions.query(`
      update form_resources
      set name = $2, email = $3, phone = $4, metadata = $5, active = $6, updated_at = now()
      where id = $1
      returning *
    `, [
      id,
      body.name !== undefined ? String(body.name || '').trim() : current[0].name,
      body.email !== undefined ? String(body.email || '').trim().toLowerCase() : current[0].email,
      body.phone !== undefined ? String(body.phone || '').trim() : current[0].phone,
      JSON.stringify(metadata),
      body.active !== undefined ? body.active !== false : current[0].active,
    ]);
    return this.serializeResource(result[0]);
  }

  async deleteResource(resourceType: string, id: string) {
    this.normalizeResourceType(resourceType);
    await this.submissions.query('delete from form_resources where id = $1', [id]);
    return { success: true };
  }

  async createCandidateTrainingGroup(body: Record<string, any>) {
    return this.createResource('training-group', {
      name: body.name,
      metadata: {
        telegramUrl: body.telegramUrl || body.link || '',
        description: body.description || '',
      },
      active: body.active !== false,
    }, 'candidate-rater');
  }

  async updateCandidateTrainingGroup(id: string, body: Record<string, any>) {
    return this.updateResource('training-group', id, {
      name: body.name,
      metadata: {
        telegramUrl: body.telegramUrl || body.link || body.metadata?.telegramUrl || '',
        description: body.description || body.metadata?.description || '',
      },
      active: body.active,
    });
  }

  async deleteCandidateTrainingGroup(id: string) {
    return this.deleteResource('training-group', id);
  }

  private normalizeFormType(value: string) {
    const formType = String(value || '').trim().toLowerCase();
    if (!ALLOWED_FORM_TYPES.has(formType)) {
      throw new BadRequestException('Unsupported form type');
    }
    return formType;
  }

  private normalizeStatus(value: string) {
    const status = String(value || '').trim().toLowerCase();
    if (!ALLOWED_STATUSES.has(status)) return 'new';
    return status;
  }

  private sanitizePayload(body: Record<string, any>) {
    const safe: Record<string, any> = {};
    for (const [key, value] of Object.entries(body || {})) {
      if (typeof value === 'string') safe[key] = value.trim().slice(0, 2000);
      else if (typeof value === 'number' || typeof value === 'boolean') safe[key] = value;
      else if (Array.isArray(value)) safe[key] = value.map((item) => String(item).slice(0, 500)).slice(0, 30);
      else if (value && typeof value === 'object') safe[key] = this.sanitizePayload(value as Record<string, any>);
    }
    return safe;
  }

  private async enrichPayslipPayload(payload: Record<string, any>) {
    const settings = await this.getPayslipSettings();
    const reviews = Math.max(1, Math.floor(Number(payload.reviewsCompleted ?? payload.reviewCount ?? settings.defaultReviewCount) || settings.defaultReviewCount));
    const rate = Number(settings.ratePerReview) || DEFAULT_PAYSLIP_SETTINGS.ratePerReview;
    const firstName = String(payload.firstName || '').trim();
    const lastName = String(payload.lastName || '').trim();
    return {
      ...payload,
      fullName: String(payload.fullName || `${firstName} ${lastName}`.trim()).trim(),
      reviewCount: reviews,
      reviewsCompleted: reviews,
      ratePerReview: rate,
      amount: Math.round(reviews * rate * 100) / 100,
      code: payload.code || this.generatePayslipCode(),
    };
  }

  private enrichCandidatePayload(payload: Record<string, any>) {
    return {
      ...payload,
      applicationCode: payload.applicationCode || this.generateApplicationCode(),
    };
  }

  private generateApplicationCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let value = 'MFR-';
    for (let i = 0; i < 8; i += 1) {
      value += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return value;
  }

  private generatePayslipCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let value = 'MKF-';
    for (let i = 0; i < 8; i += 1) {
      value += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return value;
  }

  private async getPayslipSettings() {
    const rows = await this.submissions.query('select settings from form_settings where form_type = $1 limit 1', ['payslip-cars']);
    return this.normalizePayslipSettings(rows[0]?.settings ? this.parseJson(rows[0].settings) : {});
  }

  private normalizePayslipSettings(value: Record<string, any>) {
    const paymentMethods = Array.isArray(value.paymentMethods) && value.paymentMethods.length > 0
      ? value.paymentMethods.map((item) => String(item).trim()).filter(Boolean).slice(0, 12)
      : DEFAULT_PAYSLIP_SETTINGS.paymentMethods;
    const reviewLinks = Array.isArray(value.reviewLinks)
      ? value.reviewLinks.map((item) => String(item).trim()).filter(Boolean).slice(0, 20)
      : DEFAULT_PAYSLIP_SETTINGS.reviewLinks;
    return {
      ratePerReview: Math.max(0, Number(value.ratePerReview) || DEFAULT_PAYSLIP_SETTINGS.ratePerReview),
      defaultReviewCount: Math.max(1, Math.floor(Number(value.defaultReviewCount) || DEFAULT_PAYSLIP_SETTINGS.defaultReviewCount)),
      reviewLinks,
      paymentMethods,
      languages: DEFAULT_PAYSLIP_SETTINGS.languages,
    };
  }

  private async getResources(formType: string, resourceType: string, activeOnly = false) {
    const rows = await this.submissions.query(`
      select * from form_resources
      where form_type = $1 and resource_type = $2
      ${activeOnly ? 'and active = true' : ''}
      order by name asc
    `, [formType, resourceType]);
    return rows.map((row) => this.serializeResource(row));
  }

  private normalizeResourceType(value: string) {
    const type = String(value || '').trim().toLowerCase();
    if (!['guide-agent', 'receptionist', 'training-group'].includes(type)) {
      throw new BadRequestException('Unsupported resource type');
    }
    return type;
  }

  private async getResourceById(id: string) {
    const rows = await this.submissions.query('select * from form_resources where id = $1 limit 1', [id]);
    if (!rows[0]) return null;
    return this.serializeResource(rows[0]);
  }

  private async seedPayslipAgents() {
    const rows = await this.submissions.query('select count(*)::int as count from form_resources where form_type = $1 and resource_type = $2', ['payslip-cars', 'guide-agent']);
    if (Number(rows[0]?.count || 0) > 0) return;
    for (const name of DEFAULT_PAYSLIP_AGENTS) {
      await this.submissions.query(`
        insert into form_resources (form_type, resource_type, name, active)
        values ($1, $2, $3, true)
      `, ['payslip-cars', 'guide-agent', name]);
    }
  }

  private serializeResource(row: any) {
    return {
      id: row.id,
      formType: row.form_type || row.formType,
      resourceType: row.resource_type || row.resourceType,
      name: row.name || '',
      email: row.email || '',
      phone: row.phone || '',
      metadata: this.parseJson(row.metadata || '{}'),
      active: row.active !== false,
      createdAt: row.created_at || row.createdAt,
      updatedAt: row.updated_at || row.updatedAt,
    };
  }

  private parseJson(value: string) {
    try {
      return JSON.parse(value || '{}');
    } catch {
      return {};
    }
  }

  private serialize(submission: FormSubmission) {
    let payload: any = {};
    try {
      payload = JSON.parse(submission.payload || '{}');
    } catch {
      payload = {};
    }

    return {
      id: submission.id,
      formType: submission.formType,
      status: submission.status,
      fullName: submission.fullName,
      email: submission.email,
      phone: submission.phone,
      country: submission.country,
      payload,
      adminNotes: submission.adminNotes,
      createdAt: submission.createdAt,
      updatedAt: submission.updatedAt,
    };
  }
}
