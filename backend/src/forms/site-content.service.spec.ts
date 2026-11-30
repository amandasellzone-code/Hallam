import { GUARDS_METADATA } from '@nestjs/common/constants';
import { SiteContentService, validateSiteContent, type SiteContent } from './site-content.service';
import { SiteContentController } from './site-content.controller';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';

describe('Public website content', () => {
  const setup = () => {
    let row: { revision: number; draft: SiteContent; published: SiteContent; published_at: string | null } = { revision: 0, draft: { en: {}, fr: {} }, published: { en: { homeTitle: 'Published' }, fr: {} }, published_at: null };
    const query = jest.fn(async (sql: string, args?: any[]) => {
      if (sql.startsWith('SELECT')) return [structuredClone(row)];
      if (sql.startsWith('UPDATE')) {
        row = { ...row, draft: JSON.parse(args![0]), revision: row.revision + 1 };
        if (args![1]) { row.published = row.draft; row.published_at = '2026-10-07T10:00:00Z'; }
      }
      return [];
    });
    const db = { query, transaction: async (fn: any) => fn({ query }) };
    return { service: new SiteContentService(db as any), query };
  };
  it('keeps drafts private, publishes both languages, and reads persisted content', async () => {
    const { service } = setup();
    const draft = { en: { homeTitle: 'New headline' }, fr: { homeTitle: 'Nouveau titre' } };
    const saved = await service.save(0, draft, false);
    expect(saved.revision).toBe(1);
    expect(await service.read()).toEqual({ content: { en: { homeTitle: 'Published' }, fr: {} }, publishedAt: null });
    expect(await service.read()).not.toHaveProperty('draft');
    await service.save(1, draft, true);
    expect(await service.read()).toMatchObject({ content: draft });
    expect(await service.read(true)).toMatchObject({ revision: 2, draft, published: draft });
  });
  it('rejects outdated saves before changing content', async () => {
    const { service, query } = setup();
    await expect(service.save(9, { en: {}, fr: {} }, true)).rejects.toThrow('another session');
    expect(query.mock.calls.some(([sql]) => sql.startsWith('UPDATE'))).toBe(false);
  });
  it('bounds content and rejects executable image schemes or invalid documents', () => {
    for (const bad of [null, [], { en: {} }, { en: [], fr: {} }, { en: { homeTitle: 'a'.repeat(4001) }, fr: {} }, { en: { homeImage: 'javascript:alert(1)' }, fr: {} }, { en: { homeImage: 'data:text/html,test' }, fr: {} }, { en: { constructor: 'bad' }, fr: {} }]) expect(() => validateSiteContent(bad)).toThrow();
    expect(validateSiteContent({ en: { homeImage: '/images/login-showroom.jpg' }, fr: { homeImage: 'https://example.com/photo.jpg' } })).toBeDefined();
  });
  it('requires both authentication and admin privileges for reads and writes', () => {
    for (const method of ['adminContent', 'save'] as const) expect(Reflect.getMetadata(GUARDS_METADATA, SiteContentController.prototype[method])).toEqual([JwtAuthGuard, AdminGuard]);
  });
});
