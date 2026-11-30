import { BadRequestException, ConflictException, Injectable, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';

export type SiteContent = { en: Record<string, string>; fr: Record<string, string> };

export function validateSiteContent(value: unknown): SiteContent {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).sort().join(',') !== 'en,fr') throw new BadRequestException('French and English content are required.');
  const result: SiteContent = { en: {}, fr: {} };
  for (const language of ['en', 'fr'] as const) {
    const fields = (value as SiteContent)[language];
    if (!fields || typeof fields !== 'object' || Array.isArray(fields) || Object.keys(fields).length > 160) throw new BadRequestException('Invalid content fields.');
    for (const [key, text] of Object.entries(fields)) {
      if (!/^[a-z][a-zA-Z0-9]{1,79}$/.test(key) || ['constructor', 'prototype'].includes(key) || typeof text !== 'string' || text.length > 4000 || /[\u0000-\u0008]/.test(text)) throw new BadRequestException('Invalid content field.');
      if (key.endsWith('Image') && text && !/^\/images\/[a-zA-Z0-9_./-]+$/.test(text)) {
        try { const url = new URL(text); if (url.protocol !== 'https:' || url.username || url.password) throw Error(); }
        catch { throw new BadRequestException('Images must use an HTTPS URL or /images/ path.'); }
      }
      result[language][key] = text.trim();
    }
  }
  return result;
}

@Injectable()
export class SiteContentService implements OnModuleInit {
  constructor(private readonly db: DataSource) {}
  async onModuleInit() {
    await this.db.query(`CREATE TABLE IF NOT EXISTS public_site_content (
      id int PRIMARY KEY CHECK (id = 1), revision int NOT NULL DEFAULT 0,
      draft jsonb NOT NULL, published jsonb NOT NULL, published_at timestamptz,
      updated_at timestamptz NOT NULL DEFAULT now()
    )`);
    await this.db.query(`INSERT INTO public_site_content(id,draft,published) VALUES(1,'{"en":{},"fr":{}}','{"en":{},"fr":{}}') ON CONFLICT(id) DO NOTHING`);
  }
  async read(admin = false) {
    const [row] = await this.db.query('SELECT * FROM public_site_content WHERE id=1');
    if (!row) throw new ConflictException('Website content is not ready. Please retry.');
    return admin ? { revision: row.revision, draft: row.draft, published: row.published, publishedAt: row.published_at }
      : { content: row.published, publishedAt: row.published_at };
  }
  async save(revision: number, input: unknown, publish: boolean) {
    const content = validateSiteContent(input);
    // Lock and compare revision so another editor's work cannot be overwritten.
    return this.db.transaction(async manager => {
      const [row] = await manager.query('SELECT * FROM public_site_content WHERE id=1 FOR UPDATE');
      if (!row || row.revision !== revision) throw new ConflictException('Content changed in another session. Reload before saving; your current edits have been kept.');
      await manager.query(`UPDATE public_site_content SET draft=$1, published=CASE WHEN $2 THEN $1::jsonb ELSE published END,
        published_at=CASE WHEN $2 THEN now() ELSE published_at END, revision=revision+1, updated_at=now() WHERE id=1`, [JSON.stringify(content), publish]);
      const [saved] = await manager.query('SELECT * FROM public_site_content WHERE id=1');
      return { revision: saved.revision, draft: saved.draft, published: saved.published, publishedAt: saved.published_at };
    });
  }
}
