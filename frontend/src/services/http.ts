import { publicErrorMessage } from './public-error';
import { getTrainingContext, isAccountTransitioning, reloadAccount } from './account-context';
import { Capacitor } from '@capacitor/core';
import { ACCESS_TOKEN_KEY, ADMIN_ACCESS_TOKEN_KEY, ADMIN_REFRESH_TOKEN_KEY, REFRESH_TOKEN_KEY, TRAINING_ACCESS_TOKEN_KEY, tokenStorage } from './token-storage.service';

const getDefaultApiUrl = () => {
  if (Capacitor.isNativePlatform()) {
    return 'https://api.marketflowing.com';
  }

  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (
      hostname === 'marketflowing.com' ||
      hostname === 'www.marketflowing.com' ||
      hostname === 'marketflow-bay.vercel.app' ||
      hostname.endsWith('.vercel.app')
    ) {
      return 'https://api.marketflowing.com';
    }
  }

  return 'http://localhost:3001';
};

const normalizeApiUrl = (url: string) => {
  const cleanUrl = url.replace(/\/+$/, '');
  if (Capacitor.isNativePlatform() && /^(http:\/\/localhost|http:\/\/127\.0\.0\.1|http:\/\/0\.0\.0\.0)/.test(cleanUrl)) {
    return 'https://api.marketflowing.com';
  }

  if (
    typeof window !== 'undefined'
    && (
      window.location.hostname === 'marketflowing.com' ||
      window.location.hostname === 'www.marketflowing.com' ||
      window.location.hostname.endsWith('.vercel.app')
    )
    && cleanUrl.includes('marketflowing-backend.onrender.com')
  ) {
    return 'https://api.marketflowing.com';
  }
  return cleanUrl;
};

export const API_BASE_URL = normalizeApiUrl(import.meta.env.VITE_API_URL || getDefaultApiUrl());
console.info('[Marketflow] API base URL:', API_BASE_URL);

const ADMIN_SESSION_KEY = 'mf_admin_session';
const CSRF_TOKEN_KEY = 'mf_csrf_token';
// Mobile networks and the Render free tier (the instance sleeps when idle) need
// a much larger budget than the web: waking a cold instance regularly takes
// more than 30s, which used to abort the very first request of the session.
const API_TIMEOUT_MS = 45000;
const API_MAX_ATTEMPTS = 3;
const API_MAX_ATTEMPTS_UNSAFE = 2;
const API_RETRY_BASE_DELAY_MS = 1200;
const API_WARM_UP_PATH = '/health';
const RETRYABLE_STATUS_CODES = new Set([502, 503, 504]);
const NETWORK_ERROR_MESSAGE = 'Unable to connect. Please check your internet connection and try again.';

/** Raised when the request never reached the API (offline, DNS, TLS or timeout). */
export class ApiNetworkError extends Error {}

const getAccessToken = () => tokenStorage.get(TRAINING_ACCESS_TOKEN_KEY).then(training => training || tokenStorage.get(ACCESS_TOKEN_KEY));
const isUnsafeMethod = (method?: string) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes((method || 'GET').toUpperCase());

export type ApiFetchOptions = RequestInit & {
  admin?: boolean;
  skipAuth?: boolean;
};

const parseResponseBody = async (response: Response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const isNetworkError = (error: unknown) => {
  if (!(error instanceof Error)) return false;
  return (
    error.name === 'TypeError'
    || error.name === 'AbortError'
    || /failed to fetch|networkerror|load failed|abort/i.test(error.message)
  );
};

const fetchWithTimeout = async (url: string, init: RequestInit = {}, timeoutMs = API_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  const externalSignal = init.signal;

  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    externalSignal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (isNetworkError(error)) {
      throw new ApiNetworkError(publicErrorMessage(NETWORK_ERROR_MESSAGE));
    }
    throw error;
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
};

const sleep = (ms: number) => new Promise<void>(resolve => { globalThis.setTimeout(resolve, ms); });

const getRetryBaseDelay = () => {
  const configured = Number(import.meta.env.VITE_API_RETRY_DELAY_MS);
  return Number.isFinite(configured) && configured >= 0 ? configured : API_RETRY_BASE_DELAY_MS;
};

const computeRetryDelay = (attempt: number) => getRetryBaseDelay() * Math.pow(2, attempt - 1) + Math.round(Math.random() * 300);

/**
 * Warms the API up with a harmless read. On the Render free tier the instance
 * is asleep after a short idle period and answers 502/503 until it boots.
 */
const warmUpApi = async () => {
  try {
    await fetchWithTimeout(`${API_BASE_URL}${API_WARM_UP_PATH}`, { method: 'GET', credentials: 'include' }, API_TIMEOUT_MS);
  } catch {
    // Best effort: the replay below reports the real failure if it still fails.
  }
};

const decodeJwtPayload = (token: string): any | null => {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const isTokenNearExpiry = (token: string | null, skewSeconds = 120) => {
  if (!token) return false;
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return false;
  const expiresAtMs = Number(payload.exp) * 1000;
  return expiresAtMs <= Date.now() + skewSeconds * 1000;
};

const getAdminAccessToken = async () => {
  const directToken = await tokenStorage.get(ADMIN_ACCESS_TOKEN_KEY);
  if (directToken) return directToken;

  return null;
};

const updateStoredAccessToken = async (token: string, admin: boolean) => {
  await tokenStorage.set(admin ? ADMIN_ACCESS_TOKEN_KEY : ACCESS_TOKEN_KEY, token);

  const payload = decodeJwtPayload(token);
  if (payload?.isAdmin) {
    await tokenStorage.set(ADMIN_ACCESS_TOKEN_KEY, token);
    try {
      const rawSession = localStorage.getItem(ADMIN_SESSION_KEY);
      if (rawSession) {
        const session = JSON.parse(rawSession);
        const { token: _legacyToken, ...safeSession } = session;
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(safeSession));
      }
    } catch { /* keep the API call path resilient */ }
  }
};

export class SessionExpiredError extends Error {}

const performRefresh = async (admin: boolean) => {
  const storedRefreshToken = await tokenStorage.get(admin ? ADMIN_REFRESH_TOKEN_KEY : REFRESH_TOKEN_KEY);
  const response = await fetchWithTimeout(`${API_BASE_URL}/auth/refresh${admin ? '?admin=1' : ''}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Marketflow-Client': Capacitor.isNativePlatform() ? 'mobile' : 'web',
    },
    body: JSON.stringify(storedRefreshToken ? { refreshToken: storedRefreshToken } : {}),
  });
  const body = await parseResponseBody(response);

  if (response.status === 401) {
    throw new SessionExpiredError(publicErrorMessage('Session expired. Please log in again.'));
  }
  if (!response.ok || !body?.accessToken) {
    throw new Error(publicErrorMessage(body?.message, response.ok ? 503 : response.status));
  }

  const payload = decodeJwtPayload(body.accessToken);
  if (admin && !payload?.isAdmin) {
    await tokenStorage.remove(ADMIN_ACCESS_TOKEN_KEY);
    throw new SessionExpiredError(publicErrorMessage('Session expired. Please log in again.'));
  }

  await updateStoredAccessToken(body.accessToken, admin);
  if (body.refreshToken) {
    await tokenStorage.set(admin ? ADMIN_REFRESH_TOKEN_KEY : REFRESH_TOKEN_KEY, body.refreshToken);
  }
  return body.accessToken as string;
};

// Share concurrent refreshes without mixing administrator and personal sessions.
const pendingRefresh = new Map<boolean, Promise<string>>();
const refreshAccessToken = (admin: boolean) => {
  const existing = pendingRefresh.get(admin);
  if (existing) return existing;
  const request = performRefresh(admin).catch(async error => {
    if (error instanceof SessionExpiredError) {
      await tokenStorage.remove(admin ? ADMIN_ACCESS_TOKEN_KEY : ACCESS_TOKEN_KEY);
      await tokenStorage.remove(admin ? ADMIN_REFRESH_TOKEN_KEY : REFRESH_TOKEN_KEY);
    }
    throw error;
  }).finally(() => pendingRefresh.delete(admin));
  pendingRefresh.set(admin, request);
  return request;
};

const getCsrfToken = async () => {
  const cached = sessionStorage.getItem(CSRF_TOKEN_KEY);
  if (cached) return cached;

  const response = await fetchWithTimeout(`${API_BASE_URL}/csrf-token`, {
    method: 'GET',
    credentials: 'include',
  });
  const body = await parseResponseBody(response);
  const token = typeof body === 'object' ? body?.csrfToken : '';
  if (token) {
    sessionStorage.setItem(CSRF_TOKEN_KEY, token);
  }
  return token || '';
};

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { admin = false, skipAuth = false, ...fetchOptions } = options;
  let initialToken = admin ? await getAdminAccessToken() : await getAccessToken();
  const trainingRequest = !admin && !skipAuth && decodeJwtPayload(initialToken || '')?.training === true;

  if (!skipAuth && !trainingRequest && initialToken && isTokenNearExpiry(initialToken)) {
    initialToken = await refreshAccessToken(admin);
  }
  if (!skipAuth && !initialToken && (admin || await tokenStorage.get(REFRESH_TOKEN_KEY))) {
    initialToken = await refreshAccessToken(admin);
  }

  const requestContext = getTrainingContext();
  const send = async (token: string | null) => {
    if (!admin && !skipAuth && isAccountTransitioning()) throw new Error('Account is changing');
    const headers = new Headers(options.headers);
    if (!(fetchOptions.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    if (!skipAuth && token) headers.set('Authorization', `Bearer ${token}`);
    if (!admin && !skipAuth && requestContext) headers.set('X-Training-Session', requestContext);
    if (isUnsafeMethod(fetchOptions.method)) {
      try {
        const csrfToken = await getCsrfToken();
        if (csrfToken) headers.set('X-CSRF-Token', csrfToken);
      } catch {
        // CSRF endpoint is progressive hardening; API calls still rely on Bearer tokens.
      }
    }

    return fetchWithTimeout(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      headers,
      credentials: 'include',
    });
  };

  /**
   * Sends the request and replays it when the failure is clearly transient.
   * Reads are always replayable; writes are only replayed when the server
   * explicitly refused the call (502/503/504 from a cold instance), never when
   * the request may already have been applied.
   */
  const sendWithRetry = async (token: string | null) => {
    const replayable = !isUnsafeMethod(fetchOptions.method);
    const maxAttempts = replayable ? API_MAX_ATTEMPTS : API_MAX_ATTEMPTS_UNSAFE;

    for (let attempt = 1; ; attempt += 1) {
      let response: Response;
      try {
        response = await send(token);
      } catch (error) {
        // The request never reached the API. Replaying a write could apply it
        // twice, so only idempotent calls are retried here.
        if (error instanceof ApiNetworkError && replayable && attempt < maxAttempts) {
          await sleep(computeRetryDelay(attempt));
          continue;
        }
        throw error;
      }

      if (RETRYABLE_STATUS_CODES.has(response.status) && attempt < maxAttempts) {
        await sleep(computeRetryDelay(attempt));
        if (replayable) continue;
        // The edge refused the call before the instance could serve it: wake the
        // API up with a harmless probe, then replay the original request once.
        await warmUpApi();
        continue;
      }

      return response;
    }
  };

  let response = await sendWithRetry(initialToken);
  let body = await parseResponseBody(response);

  // The CSRF token cached in the session can drift from the cookie issued by
  // the API (new tab, expired cookie). The API answers 403 in that case, so we
  // fetch a fresh token and replay the request once instead of failing.
  if (response.status === 403 && isUnsafeMethod(fetchOptions.method) && /csrf/i.test(String((body as any)?.message || ''))) {
    sessionStorage.removeItem(CSRF_TOKEN_KEY);
    response = await sendWithRetry(initialToken);
    body = await parseResponseBody(response);
  }

  if (trainingRequest && response.status === 401) {
    await tokenStorage.remove(TRAINING_ACCESS_TOKEN_KEY);
    await tokenStorage.remove(ACCESS_TOKEN_KEY);
    await tokenStorage.remove(REFRESH_TOKEN_KEY);
    await tokenStorage.remove('training_personal_access_token');
    await tokenStorage.remove('mf_cached_user');
    window.location.replace(`${window.location.pathname}${window.location.search}#/login`);
    window.location.reload();
    throw new Error('Training access ended. Please sign in to your personal account.');
  }

  if (response.status === 401 && !skipAuth && path !== '/auth/refresh') {
    const refreshedToken = await refreshAccessToken(admin);
    response = await sendWithRetry(refreshedToken);
    body = await parseResponseBody(response);
  }

  if (!admin && !skipAuth && (body?.code === 'TRAINING_CONTEXT_CHANGED' || isAccountTransitioning() || requestContext !== getTrainingContext())) {
    reloadAccount();
    throw new Error('Account changed. Reloading.');
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) throw new SessionExpiredError(publicErrorMessage('Session expired. Please log in again.'));
    throw new Error(publicErrorMessage(typeof body === 'object' ? body?.message || body?.error : '', response.status));
  }

  return body as T;
}
