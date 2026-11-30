import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TrainingPage from './TrainingPage';
import { trainingApi } from './training-api';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import i18n from '@/i18n';

vi.mock('@/hooks/useApp', () => ({ useApp: () => ({ user: {} }) }));
vi.mock('./training-api', () => ({ trainingApi: { status: vi.fn(), mentors: vi.fn(), cancel: vi.fn() } }));

describe('Training pending request', () => {
  beforeEach(() => {
    vi.mocked(trainingApi.status).mockResolvedValue({ enabled: true, completed: false, session: { id: 'request', mentorId: 'mentor', accountId: 'account', studentId: 'student', status: 'pending' } });
    vi.mocked(trainingApi.mentors).mockResolvedValue([{ id: 'mentor', name: 'Susan', experience: '', experienceYears: 3, rating: 4, country: 'UK', accountLabel: 'formation', active: true, trainees: 0, occupied: false }]);
  });
  it('shows the mentor and restores the catalog after successful cancellation', async () => {
    render(<TrainingPage />);
    expect(await screen.findByText('Susan')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('your mentor to authorize');
    vi.mocked(trainingApi.cancel).mockResolvedValue({ success: true });
    vi.mocked(trainingApi.status).mockResolvedValue({ enabled: true, completed: false, session: null });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel request' }));
    await waitFor(() => expect(trainingApi.cancel).toHaveBeenCalledWith('request'));
    expect(await screen.findByRole('button', { name: 'Susan' })).toBeInTheDocument();
    expect(screen.queryByText('Awaiting mentor approval')).not.toBeInTheDocument();
  });
  it('keeps the request visible if cancellation fails', async () => {
    render(<TrainingPage />);
    vi.mocked(trainingApi.cancel).mockRejectedValue(new Error('Connexion interrompue'));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel request' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Connexion interrompue');
    expect(screen.getByText('Awaiting mentor approval')).toBeInTheDocument();
  });
  it('defaults to English, changes the real training page on each language click and remembers the selection', async () => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('fr-FR');
    const view = render(<><LanguageSwitcher /><TrainingPage /></>);
    expect(await screen.findByText('Awaiting mentor approval')).toBeInTheDocument();
    for (const [name, text, code] of [['Français', 'En attente de l’accord du mentor', 'fr'], ['Español', 'Esperando la aprobación del mentor', 'es'], ['English', 'Awaiting mentor approval', 'en']]) {
      fireEvent.click(screen.getByRole('button', { name }));
      expect(screen.getByText(text)).toBeInTheDocument();
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
      expect(localStorage.getItem('mf_language')).toBe(code);
      await waitFor(() => expect(i18n.language).toBe(code));
      expect(document.documentElement.lang).toBe(code);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Español' }));
    view.unmount();
    render(<><LanguageSwitcher /><TrainingPage /></>);
    expect(await screen.findByText('Esperando la aprobación del mentor')).toBeInTheDocument();
  });
});
