import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { usePendingCount } from './usePendingCount';
import { apiFetch } from '@/services/http';
vi.mock('@/services/http', () => ({ apiFetch: vi.fn() }));
afterEach(() => { vi.clearAllMocks(); });
it.each(['forms', 'training'] as const)('loads and refreshes the %s server count after a decision', async kind => {
  vi.mocked(apiFetch).mockResolvedValue({ count: 3 });
  const { result } = renderHook(() => usePendingCount(kind));
  await waitFor(() => expect(result.current).toBe(3));
  expect(apiFetch).toHaveBeenCalledWith(kind === 'forms' ? '/forms/admin/pending-count' : '/admin/training/pending-count', { admin: true });
  vi.mocked(apiFetch).mockResolvedValue({ count: 2 });
  act(() => window.dispatchEvent(new Event('marketflow:admin-transactions-refresh')));
  await waitFor(() => expect(result.current).toBe(2));
});
it('does not report zero when the count cannot be loaded', async () => {
  vi.mocked(apiFetch).mockRejectedValue(new Error('offline'));
  const { result } = renderHook(() => usePendingCount('forms'));
  await waitFor(() => expect(apiFetch).toHaveBeenCalled());
  expect(result.current).toBeNull();
});
