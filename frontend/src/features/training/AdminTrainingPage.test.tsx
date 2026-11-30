import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminTrainingPage from './AdminTrainingPage';
import { trainingApi } from './training-api';

vi.mock('../admin/usePendingCount', () => ({ usePendingCount: () => 1 }));
vi.mock('./training-copy', () => ({ useTrainingCopy: () => (value: string) => value }));
vi.mock('@/services/http', () => ({ apiFetch: vi.fn().mockResolvedValue({ mentorTrainingEnabled: true }) }));
vi.mock('./training-api', () => ({ trainingApi: { mentors: vi.fn(), sessions: vi.fn(), globalPayouts: vi.fn(), action: vi.fn() } }));
const session = { id: 'request', mentorId: 'mentor', accountId: 'account', studentId: 'student', status: 'pending' as const };
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(trainingApi.mentors).mockResolvedValue([{ id: 'mentor', name: 'Susan', experience: '', rating: 4, experienceYears: 3, country: 'UK', accountLabel: 'formation', active: true, occupied: false, trainees: 0 }]);
  vi.mocked(trainingApi.sessions).mockResolvedValue([session]);
  vi.mocked(trainingApi.globalPayouts).mockResolvedValue({ methods: [], mentors: 1 });
});
const mount = () => render(<MemoryRouter><AdminTrainingPage /></MemoryRouter>);
describe('Admin training review', () => {
  it.each([['Approuver', 'approve', 'approved', 'Access approved.'], ['Refuser', 'reject', 'rejected', 'Request declined.']])('saves %s and confirms the server result', async (label, action, status, message) => {
    mount();
    const button = await screen.findByRole('button', { name: label });
    vi.mocked(trainingApi.action).mockResolvedValue({ ...session, status });
    vi.mocked(trainingApi.sessions).mockResolvedValue([{ ...session, status: status as typeof session.status }]);
    fireEvent.click(button);
    await waitFor(() => expect(trainingApi.action).toHaveBeenCalledWith('request', action, true));
    expect(await screen.findByRole('status')).toHaveTextContent(message);
    expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument();
  });
  it('shows the actual rejection beside the request and permits retry', async () => {
    mount();
    vi.mocked(trainingApi.action).mockRejectedValue(new Error('Configure a mentor payout destination first'));
    fireEvent.click(await screen.findByRole('button', { name: 'Approuver' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Configure a mentor payout destination first');
    expect(screen.getByRole('button', { name: 'Approuver' })).toBeEnabled();
  });
  it('keeps mentors collapsed and puts requests before mentor management', async () => {
    mount();
    await screen.findByRole('button', { name: 'Approuver' });
    const mentor = screen.getByText('Susan', { selector: 'summary' });
    expect(mentor.parentElement).not.toHaveAttribute('open');
    expect(screen.getByRole('button', { name: 'Approuver' }).compareDocumentPosition(mentor) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
