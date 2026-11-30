import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApplicationForm } from './CareersPages';
import { careersApi, type CareerJob } from './careers-api';

vi.mock('@/hooks/useTranslation', () => ({ useTranslation: () => ({ lang: 'en' }) }));
vi.mock('./careers-api', () => ({ careersApi: { apply: vi.fn() } }));
const job = { id: 'one', slug: 'test-job', title: 'Test job', questions: [{ id: 'q_language', label: 'Language', type: 'select', required: true, options: ['French', 'English'] }] } as CareerJob;

describe('Configured public application form', () => {
  it('renders configured questions and submits their answers without removed legacy requirements', async () => {
    vi.mocked(careersApi.apply).mockResolvedValue({ applicationCode: 'MFR-TEST' });
    render(<ApplicationForm job={job} />);
    expect(screen.queryByLabelText(/Availability/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Country of residence/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Language/)).toBeRequired();
    await userEvent.type(screen.getByLabelText(/Full name/), 'Alex Example');
    await userEvent.type(screen.getByLabelText(/Email address/), 'alex@example.com');
    await userEvent.selectOptions(screen.getByLabelText(/Language/), 'French');
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: /Submit application/ }));
    await waitFor(() => expect(careersApi.apply).toHaveBeenCalledWith('test-job', expect.objectContaining({ answers: { q_language: 'French' }, consent: true })));
    expect(await screen.findByText('MFR-TEST')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Training access/ })).toHaveAttribute('href', '/careers/training');
  });
  it('keeps legacy forms available and respects an explicitly empty question list', () => {
    const { rerender } = render(<ApplicationForm job={{ ...job, questions: undefined }} />);
    expect(screen.getByLabelText(/Availability/)).toBeRequired();
    rerender(<ApplicationForm job={{ ...job, questions: [] }} />);
    expect(screen.queryByLabelText(/Availability/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Full name/)).toBeRequired();
    expect(screen.getByRole('checkbox')).toBeRequired();
  });
});
