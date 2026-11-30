import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';

type LicenseStatus = 'active' | 'used' | 'suspended' | 'revoked';

@Injectable()
export class ReceiptsService {
  constructor(private readonly dataSource: DataSource) {}

  async listLicenses() {
    await this.ensureTables();
    const rows = await this.dataSource.query(`
      select *
      from receipt_licenses
      order by created_at desc
    `);
    return rows.map((row: any) => this.serializeLicense(row));
  }

  async createLicense(body: Record<string, any>) {
    await this.ensureTables();
    const expiresAt = this.normalizeExpiry(body.expiresAt);
    const key = await this.generateUniqueKey();
    const rows = await this.dataSource.query(`
      insert into receipt_licenses (license_key, status, assigned_email, notes, expires_at)
      values ($1, 'active', $2, $3, $4)
      returning *
    `, [
      key,
      this.normalizeOptionalText(body.assignedEmail),
      this.normalizeOptionalText(body.notes),
      expiresAt,
    ]);
    return this.serializeLicense(rows[0]);
  }

  async updateLicense(id: string, body: Record<string, any>) {
    await this.ensureTables();
    const current = await this.findRawLicense(id);
    const status = body.status !== undefined ? this.normalizeStatus(body.status) : current.status;
    const expiresAt = body.expiresAt !== undefined ? this.normalizeExpiry(body.expiresAt) : current.expires_at;
    const rows = await this.dataSource.query(`
      update receipt_licenses
      set status = $2,
          assigned_email = $3,
          notes = $4,
          expires_at = $5,
          updated_at = now()
      where id = $1
      returning *
    `, [
      id,
      status,
      body.assignedEmail !== undefined ? this.normalizeOptionalText(body.assignedEmail) : current.assigned_email,
      body.notes !== undefined ? this.normalizeOptionalText(body.notes) : current.notes,
      expiresAt,
    ]);
    return this.serializeLicense(rows[0]);
  }

  async deleteLicense(id: string) {
    await this.ensureTables();
    const rows = await this.dataSource.query('delete from receipt_licenses where id = $1 returning id', [id]);
    if (!rows[0]) {
      throw new NotFoundException('Receipt license not found');
    }
    return { success: true };
  }

  async getStats() {
    await this.ensureTables();
    const rows = await this.dataSource.query(`
      select
        count(*)::int as total,
        count(*) filter (where status = 'active')::int as active,
        count(*) filter (where status = 'used')::int as used,
        count(*) filter (where status = 'suspended')::int as suspended,
        count(*) filter (where status = 'revoked')::int as revoked
      from receipt_licenses
    `);
    return rows[0] || { total: 0, active: 0, used: 0, suspended: 0, revoked: 0 };
  }

  async registerReceiptLabUser(body: Record<string, any>) {
    await this.ensureTables();
    const email = this.normalizeEmail(body.email);
    const password = String(body.password || '');
    const name = this.normalizeOptionalText(body.name) || email.split('@')[0];
    if (password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    const existing = await this.dataSource.query('select id from receiptlab_users where email = $1 limit 1', [email]);
    if (existing[0]) {
      throw new BadRequestException('ReceiptLab account already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const rows = await this.dataSource.query(`
      insert into receiptlab_users (email, name, password_hash)
      values ($1, $2, $3)
      returning *
    `, [email, name, passwordHash]);

    return this.createReceiptLabSession(rows[0]);
  }

  async loginReceiptLabUser(body: Record<string, any>) {
    await this.ensureTables();
    const email = this.normalizeEmail(body.email);
    const password = String(body.password || '');
    const rows = await this.dataSource.query('select * from receiptlab_users where email = $1 limit 1', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.createReceiptLabSession(user);
  }

  async findReceiptLabUserByToken(token: string | undefined) {
    await this.ensureTables();
    const rawToken = String(token || '').trim();
    if (!rawToken) return null;
    const tokenHash = this.hashToken(rawToken);
    const rows = await this.dataSource.query(`
      select *
      from receiptlab_users
      where session_token_hash = $1
      limit 1
    `, [tokenHash]);
    return rows[0] ? this.serializeReceiptLabUser(rows[0]) : null;
  }

  async listReceiptLabUsers() {
    await this.ensureTables();
    const rows = await this.dataSource.query(`
      select
        u.*,
        l.id as license_id,
        l.license_key,
        l.status as license_status,
        l.expires_at as license_expires_at,
        l.used_at as license_used_at
      from receiptlab_users u
      left join lateral (
        select *
        from receipt_licenses
        where used_by = 'receiptlab-user:' || u.id::text
        order by used_at desc nulls last
        limit 1
      ) l on true
      order by u.created_at desc
    `);
    return rows.map((row: any) => ({
      ...this.serializeReceiptLabUser(row),
      license: row.license_id ? {
        id: row.license_id,
        key: row.license_key,
        status: row.license_status,
        expiresAt: row.license_expires_at,
        usedAt: row.license_used_at,
      } : null,
    }));
  }

  async validateLicense(key: string) {
    await this.ensureTables();
    const normalizedKey = this.normalizeLicenseKey(key);
    const rows = await this.dataSource.query('select * from receipt_licenses where license_key = $1 limit 1', [normalizedKey]);
    const license = rows[0];
    if (!license) return { valid: false };
    if (license.status !== 'active') return { valid: false };
    if (new Date(license.expires_at) < new Date()) return { valid: false };
    return { valid: true, expiresAt: license.expires_at };
  }

  async activateLicense(key: string, user: any) {
    await this.ensureTables();
    const normalizedKey = this.normalizeLicenseKey(key);
    const now = new Date().toISOString();
    const rows = await this.dataSource.query(`
      update receipt_licenses
      set status = 'used',
          used_by = $2,
          used_at = $3,
          updated_at = now()
      where license_key = $1
        and status = 'active'
        and expires_at > $3
        and used_by is null
      returning *
    `, [normalizedKey, user?.email || user?.id || 'marketflow-user', now]);

    if (!rows[0]) {
      throw new BadRequestException('License invalid, expired, suspended, revoked, or already used');
    }
    return { success: true, license: this.serializeLicense(rows[0]), expiresAt: rows[0].expires_at };
  }

  async activateReceiptLabLicense(key: string, userId: string) {
    await this.ensureTables();
    const normalizedKey = this.normalizeLicenseKey(key);
    const now = new Date().toISOString();
    const usedBy = `receiptlab-user:${userId}`;
    const rows = await this.dataSource.query(`
      update receipt_licenses
      set status = 'used',
          used_by = $2,
          used_at = $3,
          updated_at = now()
      where license_key = $1
        and status = 'active'
        and expires_at > $3
        and used_by is null
      returning *
    `, [normalizedKey, usedBy, now]);

    if (!rows[0]) {
      throw new BadRequestException('License invalid, expired, suspended, revoked, or already used');
    }
    return this.serializeLicense(rows[0]);
  }

  async findReceiptLabLicense(userId: string) {
    await this.ensureTables();
    const usedBy = `receiptlab-user:${userId}`;
    const rows = await this.dataSource.query(`
      select *
      from receipt_licenses
      where used_by = $1
        and status = 'used'
        and expires_at > now()
      order by used_at desc nulls last
      limit 1
    `, [usedBy]);
    return rows[0] ? this.serializeLicense(rows[0]) : null;
  }

  private async ensureTables() {
    await this.dataSource.query(`
      create table if not exists receipt_licenses (
        id uuid primary key default gen_random_uuid(),
        license_key text not null unique,
        status text not null default 'active',
        assigned_email text,
        used_by text,
        notes text,
        expires_at timestamptz not null,
        used_at timestamptz,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `);
    await this.dataSource.query(`create index if not exists idx_receipt_licenses_status on receipt_licenses(status)`);
    await this.dataSource.query(`create index if not exists idx_receipt_licenses_email on receipt_licenses(assigned_email)`);
    await this.dataSource.query(`
      create table if not exists receiptlab_users (
        id uuid primary key default gen_random_uuid(),
        email text not null unique,
        name text,
        password_hash text not null,
        role text not null default 'user',
        session_token_hash text,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        last_login_at timestamptz
      )
    `);
    await this.dataSource.query(`create index if not exists idx_receiptlab_users_email on receiptlab_users(email)`);
    await this.dataSource.query(`create index if not exists idx_receiptlab_users_session on receiptlab_users(session_token_hash)`);
  }

  private async findRawLicense(id: string) {
    const rows = await this.dataSource.query('select * from receipt_licenses where id = $1 limit 1', [id]);
    if (!rows[0]) {
      throw new NotFoundException('Receipt license not found');
    }
    return rows[0];
  }

  private async generateUniqueKey() {
    const alphabet = '0123456789ABCDEF';
    for (let attempt = 0; attempt < 10; attempt += 1) {
      let key = '';
      for (let i = 0; i < 4; i += 1) {
        key += Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
        if (i < 3) key += '-';
      }
      const rows = await this.dataSource.query('select id from receipt_licenses where license_key = $1 limit 1', [key]);
      if (!rows[0]) return key;
    }
    throw new BadRequestException('Unable to generate a unique license key');
  }

  private normalizeExpiry(value: any) {
    const raw = String(value || '').trim();
    if (!raw) {
      const date = new Date();
      date.setFullYear(date.getFullYear() + 1);
      return date.toISOString();
    }
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Invalid license expiry date');
    }
    return date.toISOString();
  }

  private normalizeStatus(value: any): LicenseStatus {
    const status = String(value || '').trim().toLowerCase() as LicenseStatus;
    if (!['active', 'used', 'suspended', 'revoked'].includes(status)) {
      throw new BadRequestException('Invalid receipt license status');
    }
    return status;
  }

  private normalizeLicenseKey(value: any) {
    const key = String(value || '').trim().toUpperCase();
    if (!key) {
      throw new BadRequestException('License key is required');
    }
    return key;
  }

  private normalizeEmail(value: any) {
    const email = String(value || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('A valid email is required');
    }
    return email;
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private async createReceiptLabSession(row: any) {
    const token = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(token);
    const rows = await this.dataSource.query(`
      update receiptlab_users
      set session_token_hash = $2,
          last_login_at = now(),
          updated_at = now()
      where id = $1
      returning *
    `, [row.id, tokenHash]);
    const user = this.serializeReceiptLabUser(rows[0]);
    return { token, user };
  }

  private normalizeOptionalText(value: any) {
    const text = String(value || '').trim();
    return text || null;
  }

  private serializeLicense(row: any) {
    return {
      id: row.id,
      key: row.license_key,
      status: row.status,
      assignedEmail: row.assigned_email || '',
      usedBy: row.used_by || '',
      notes: row.notes || '',
      expiresAt: row.expires_at,
      usedAt: row.used_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private serializeReceiptLabUser(row: any) {
    return {
      id: row.id,
      email: row.email,
      name: row.name || '',
      role: row.role || 'user',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastLoginAt: row.last_login_at,
    };
  }
}
