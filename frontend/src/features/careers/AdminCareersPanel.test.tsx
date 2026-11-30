import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminCareersPanel } from './AdminCareersPanel';
import { careersApi, type CareerJob } from './careers-api';

vi.mock('./careers-api', () => ({ careersApi: { adminJobs: vi.fn(), emails: vi.fn(), saveJob: vi.fn(), retryEmail: vi.fn() } }));
const job: CareerJob = { id: 'job-1', slug: 'dealership-promoter', title: 'Dealership Promoter', department: 'Promotion', location: 'Remote', contract: 'To be agreed', schedule: 'To be agreed', compensation: 'Discussed before starting', summary: 'Support professional vehicle promotion and communication.', responsibilities: 'Prepare approved materials', requirements: 'Clear communication skills', conditions: 'Agree terms before starting', process: 'Apply then discuss the role', status: 'published' };

describe('Careers administration', () => {
  beforeEach(() => {
    vi.mocked(careersApi.adminJobs).mockResolvedValue([{ ...job }]);
    vi.mocked(careersApi.emails).mockResolvedValue({ configured: false, recipient: 'hr@marketflowing.com', emails: [] });
  });
  it('shows unconfigured mail honestly and saves edited conditions through the server', async () => {
    vi.mocked(careersApi.saveJob).mockImplementation(async value => value);
    render(<AdminCareersPanel />);
    await userEvent.click(await screen.findByRole('button', { name: /published Dealership Promoter/i }));
    expect(screen.getByText(/Email sending is not configured/)).toBeInTheDocument();
    const field = screen.getByLabelText('Compensation');
    await userEvent.clear(field); await userEvent.type(field, 'New conditions agreed before the assignment');
    await userEvent.selectOptions(screen.getByLabelText('Visibility'), 'closed');
    await userEvent.click(screen.getByRole('button', { name: /Save offer/i }));
    await waitFor(() => expect(careersApi.saveJob).toHaveBeenCalledWith(expect.objectContaining({ id: 'job-1', compensation: 'New conditions agreed before the assignment', status: 'closed' })));
    expect(await screen.findByRole('status')).toHaveTextContent('not accepting public applications');
  });
  it('keeps edits available and reports server failure without claiming publication', async () => {
    vi.mocked(careersApi.saveJob).mockRejectedValue(new Error('Unable to save.'));
    render(<AdminCareersPanel />);
    await userEvent.click(await screen.findByRole('button', { name: /published Dealership Promoter/i }));
    await userEvent.click(screen.getByRole('button', { name: /Save offer/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save.');
    expect(screen.getByLabelText('Job title')).toHaveValue('Dealership Promoter');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

it('adds, orders and removes questions inside the existing offer editor and saves their configuration', async () => {
  vi.mocked(careersApi.adminJobs).mockResolvedValue([{ ...job, questions: [] }]);
  vi.mocked(careersApi.emails).mockResolvedValue({ configured: false, recipient: 'hr@example.com', emails: [] });
  vi.mocked(careersApi.saveJob).mockImplementation(async value => value);
  render(<AdminCareersPanel />);
  await userEvent.click(await screen.findByRole('button', { name: /published Dealership Promoter/i }));
  await userEvent.click(screen.getByRole('button', { name: 'Add question' }));
  await userEvent.type(screen.getByLabelText('Question label'), 'Languages spoken');
  await userEvent.selectOptions(screen.getByLabelText('Answer type'), 'select');
  await userEvent.type(screen.getByLabelText('Choices (one per line)'), 'English\nFrench');
  await userEvent.click(screen.getByLabelText('Required answer'));
  await userEvent.click(screen.getByRole('button', { name: 'Add question' }));
  await userEvent.type(screen.getAllByLabelText('Question label')[1], 'Extra question');
  await userEvent.click(screen.getByRole('button', { name: 'Move question 2 up' }));
  expect(screen.getAllByLabelText('Question label')[0]).toHaveValue('Extra question');
  await userEvent.click(screen.getByRole('button', { name: 'Remove question 1' }));
  await userEvent.click(screen.getByRole('button', { name: 'Preview questions' }));
  expect(screen.getByText('Preview — unsaved changes')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Save offer/i }));
  await waitFor(() => expect(careersApi.saveJob).toHaveBeenCalledWith(expect.objectContaining({ questions: [expect.objectContaining({ label: 'Languages spoken', type: 'select', required: true, options: ['English', 'French'] })] })));
});
