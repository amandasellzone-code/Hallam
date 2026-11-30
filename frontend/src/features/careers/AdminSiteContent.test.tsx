import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSiteContent } from './AdminSiteContent';
import { siteContentApi } from './site-content';

vi.mock('./SiteEditorial', () => ({ EditorialHero: () => null, HomeEditorial: () => null, CareerIntro: () => null, RecruitmentEditorial: () => null }));
vi.mock('./site-content', async importOriginal => {
  const actual = await importOriginal<typeof import('./site-content')>();
  return { ...actual, siteContentApi: { admin: vi.fn(), save: vi.fn() } };
});
const initial = { revision: 3, draft: { en: {}, fr: {} }, published: { en: {}, fr: {} }, publishedAt: null };
describe('Website content editor', () => {
  beforeEach(() => { vi.mocked(siteContentApi.admin).mockResolvedValue(structuredClone(initial)); });
  it('saves a bilingual draft separately from publication and carries the server revision', async () => {
    vi.mocked(siteContentApi.save).mockImplementation(async (revision, content, publish) => ({ revision: revision + 1, draft: content, published: publish ? content : initial.published, publishedAt: publish ? '2026-10-07T10:00:00Z' : null }));
    render(<AdminSiteContent />);
    const headline = (await screen.findAllByLabelText('Titre principal'))[0];
    await userEvent.clear(headline); await userEvent.type(headline, 'Notre nouvelle signature');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer le brouillon' }));
    await waitFor(() => expect(siteContentApi.save).toHaveBeenCalledWith(3, expect.objectContaining({ fr: expect.objectContaining({ homeTitle: 'Notre nouvelle signature' }) }), false));
    expect(await screen.findByRole('status')).toHaveTextContent('Brouillon enregistré');
    await userEvent.click(screen.getByRole('button', { name: 'Publier les contenus' }));
    await waitFor(() => expect(siteContentApi.save).toHaveBeenLastCalledWith(4, expect.anything(), true));
    expect(await screen.findByRole('status')).toHaveTextContent('Contenus publiés');
  });
  it('retains edits and never reports publication when the server rejects a save', async () => {
    vi.mocked(siteContentApi.save).mockRejectedValue(new Error('Content changed in another session.'));
    render(<AdminSiteContent />);
    const headline = (await screen.findAllByLabelText('Titre principal'))[0];
    await userEvent.clear(headline); await userEvent.type(headline, 'Mon brouillon');
    await userEvent.click(screen.getByRole('button', { name: 'Publier les contenus' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('another session');
    expect(headline).toHaveValue('Mon brouillon');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
