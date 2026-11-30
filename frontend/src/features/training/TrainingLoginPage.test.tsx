import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import TrainingLoginPage from './TrainingLoginPage';
import { trainingApi } from './training-api';
vi.mock('./training-api', () => ({ trainingApi: { loginWithCode: vi.fn() } }));
vi.mock('./training-copy', () => ({ useTrainingCopy: () => (text: string) => text }));
describe('Training code login', () => {
  it('shows a revoked-code error without redirecting or opening an account', async () => {
    vi.mocked(trainingApi.loginWithCode).mockRejectedValue(new Error('This training access code is invalid or has been revoked'));
    render(<TrainingLoginPage />);
    fireEvent.change(screen.getByLabelText('Training access code'), { target: { value: 'mf-invalid' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connect to training account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('revoked');
    expect(trainingApi.loginWithCode).toHaveBeenCalledWith('MF-INVALID');
    expect(screen.getByRole('button', { name: 'Connect to training account' })).toBeEnabled();
  });
});
