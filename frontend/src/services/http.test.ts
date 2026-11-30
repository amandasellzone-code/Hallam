import { describe, expect, it, vi } from 'vitest';
import { apiFetch, API_BASE_URL } from './http';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, tokenStorage } from './token-storage.service';

const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

describe('apiFetch', () => {
  it('shows a clear sign-in error for rejected credentials', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({ message: 'Configured admin password mismatch' }, 401));
    await expect(apiFetch('/auth/login', { skipAuth: true })).rejects.toThrow('Incorrect email or password.');
  });

  it('does not expose internal failures returned by a service', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({ message: 'Database connection failed in backend' }, 500));
    await expect(apiFetch('/wallet', { skipAuth: true })).rejects.toThrow('This service is temporarily unavailable. Please try again later.');
  });

  it('uses the local API URL in the test browser environment', () => {
    expect(API_BASE_URL).toBe('http://localhost:3001');
  });

  it('adds a CSRF token to unsafe web requests', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ csrfToken: 'csrf-test-token' }))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    await apiFetch('/wallet/deposit', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ amount: 10 }),
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const request = fetchMock.mock.calls[1]?.[1] as RequestInit;
    const headers = request.headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('csrf-test-token');
  });

  it('refreshes an expired user token and retries the original request', async () => {
    await tokenStorage.set(ACCESS_TOKEN_KEY, 'expired-access-token');
    await tokenStorage.set(REFRESH_TOKEN_KEY, 'valid-refresh-token');

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ message: 'expired' }, 401))
      .mockResolvedValueOnce(jsonResponse({ accessToken: 'new-access-token', refreshToken: 'new-refresh-token' }))
      .mockResolvedValueOnce(jsonResponse({ id: 'user-1', email: 'user@example.com' }));

    const result = await apiFetch<{ id: string }>('/auth/me');

    expect(result.id).toBe('user-1');
    expect(await tokenStorage.get(ACCESS_TOKEN_KEY)).toBe('new-access-token');
    expect(await tokenStorage.get(REFRESH_TOKEN_KEY)).toBe('new-refresh-token');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('converts browser network failures into a user-facing API availability message', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(apiFetch('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email: 'user@example.com', password: 'Password1!' }),
    })).rejects.toThrow('Unable to connect.');
  });
});


describe('session refresh failures', () => {
  it.each([503, 429])('preserves tokens when refresh returns %s', async status => {
    await tokenStorage.set(ACCESS_TOKEN_KEY, 'old-access');
    await tokenStorage.set(REFRESH_TOKEN_KEY, 'valid-refresh');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({}, 401))
      .mockResolvedValueOnce(jsonResponse({}, status));
    await expect(apiFetch('/auth/me')).rejects.toThrow();
    expect(await tokenStorage.get(ACCESS_TOKEN_KEY)).toBe('old-access');
    expect(await tokenStorage.get(REFRESH_TOKEN_KEY)).toBe('valid-refresh');
  });
  it('preserves tokens during a refresh network outage', async () => {
    await tokenStorage.set(ACCESS_TOKEN_KEY, 'old-access');
    await tokenStorage.set(REFRESH_TOKEN_KEY, 'valid-refresh');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({}, 401))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(apiFetch('/auth/me')).rejects.toThrow('Unable to connect');
    expect(await tokenStorage.get(REFRESH_TOKEN_KEY)).toBe('valid-refresh');
  });
  it('clears tokens only when the server rejects the refresh credentials', async () => {
    await tokenStorage.set(ACCESS_TOKEN_KEY, 'old-access');
    await tokenStorage.set(REFRESH_TOKEN_KEY, 'invalid-refresh');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({}, 401))
      .mockResolvedValueOnce(jsonResponse({}, 401));
    await expect(apiFetch('/auth/me')).rejects.toThrow('Session expired');
    expect(await tokenStorage.get(ACCESS_TOKEN_KEY)).toBeFalsy();
    expect(await tokenStorage.get(REFRESH_TOKEN_KEY)).toBeFalsy();
  });
});


it('shares token renewal across concurrent requests', async () => {
  const expired = `header.${btoa(JSON.stringify({ exp: 1 }))}.signature`;
  await tokenStorage.set(ACCESS_TOKEN_KEY, expired);
  await tokenStorage.set(REFRESH_TOKEN_KEY, 'refresh');
  let finishRefresh!: (value: Response) => void;
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async url => {
    if (String(url).includes('/auth/refresh')) return new Promise<Response>(resolve => { finishRefresh = resolve; });
    return jsonResponse({ ok: true });
  });
  const requests = [apiFetch('/auth/me'), apiFetch('/notifications')];
  await vi.waitFor(() => expect(finishRefresh).toBeTypeOf('function'));
  finishRefresh(jsonResponse({ accessToken: 'new-access', refreshToken: 'new-refresh' }));
  await Promise.all(requests);
  expect(fetchMock.mock.calls.filter(([url]) => String(url).includes('/auth/refresh'))).toHaveLength(1);
});

describe('transient API failures', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_RETRY_DELAY_MS', '10');
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('replays a read request when the API answers 503', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const result = await apiFetch<{ ok: boolean }>('/wallet', { skipAuth: true });

    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('replays a read request after a network failure', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const result = await apiFetch<{ ok: boolean }>('/wallet', { skipAuth: true });

    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('never replays a write request after a network failure', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ csrfToken: 'csrf-token' }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(apiFetch('/wallet/deposit', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ amount: 10 }),
    })).rejects.toThrow('Unable to connect');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('wakes the API up before replaying a write request refused by the edge', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ csrfToken: 'csrf-token' }))
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(jsonResponse({ ok: true }))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    await apiFetch('/wallet/deposit', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ amount: 10 }),
    });

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain('/health');
  });
});

describe('CSRF token drift', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_RETRY_DELAY_MS', '10');
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renews the CSRF token and replays a write request rejected for a stale one', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ csrfToken: 'stale-token' }))
      .mockResolvedValueOnce(jsonResponse({ message: 'Invalid CSRF token' }, 403))
      .mockResolvedValueOnce(jsonResponse({ csrfToken: 'fresh-token' }))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const result = await apiFetch<{ ok: boolean }>('/wallet/deposit', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ amount: 10 }),
    });

    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const replay = fetchMock.mock.calls[3]?.[1] as RequestInit;
    expect((replay.headers as Headers).get('X-CSRF-Token')).toBe('fresh-token');
  });
});
