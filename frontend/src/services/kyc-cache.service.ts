import { accountLocalStorage } from './account-context';

export const KYC_CACHE_KEY = 'mf_kyc_submissions';

const IMAGE_FIELDS = ['doc1', 'doc2', 'selfie'] as const;

/**
 * KYC documents are stored as base64 data URLs. A single submission carries up
 * to three of them, so keeping them in localStorage blows the ~5 MB origin
 * quota after a handful of submissions. The offline cache therefore keeps the
 * metadata only; the documents themselves stay on the backend.
 */
const MAX_CACHED_REQUESTS = 20;

export function isImageDataUrl(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('data:');
}

export function isQuotaExceeded(error: unknown): boolean {
  if (!error) return false;
  const candidate = error as { name?: string; code?: number; message?: string };
  return candidate.name === 'QuotaExceededError'
    || candidate.code === 22
    || /exceeded the quota|quota/i.test(candidate.message || '');
}

/**
 * Returns a copy of the request without its base64 payloads, flagged so the UI
 * can tell "not stored offline" apart from "document missing".
 */
export function stripKycImages<T extends Record<string, any>>(request: T): T {
  if (!request || typeof request !== 'object') return request;

  const hadImages = (() => {
    const uploads = request.uploads;
    if (uploads && typeof uploads === 'object') {
      return IMAGE_FIELDS.some(field => isImageDataUrl(uploads[field]));
    }
    return isImageDataUrl(request.frontUrl)
      || isImageDataUrl(request.backUrl)
      || isImageDataUrl(request.selfieUrl);
  })();

  const uploads = IMAGE_FIELDS.reduce((acc, field) => ({
    ...acc,
    [field]: isImageDataUrl(request.uploads?.[field]) ? '' : (request.uploads?.[field] || ''),
  }), {} as Record<string, string>);

  return {
    ...request,
    uploads,
    frontUrl: '',
    backUrl: '',
    selfieUrl: '',
    documentsCached: hadImages ? false : request.documentsCached !== false,
  };
}

export function stripKycImagesFromAll(requests: any[]): any[] {
  if (!Array.isArray(requests)) return [];
  return requests.map(request => stripKycImages(request));
}

export function readKycCache(): any[] {
  try {
    const raw = accountLocalStorage.getItem(KYC_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Persists the KYC list as an offline fallback. Never throws: a storage quota
 * failure must not be able to mask the data freshly loaded from the backend.
 */
export function persistKycCache(requests: any[]): { ok: boolean; reason?: 'quota' | 'error' } {
  const stripped = stripKycImagesFromAll(requests);
  const attempts: any[][] = [
    stripped,
    stripped.slice(0, MAX_CACHED_REQUESTS),
    stripped.slice(0, 5),
  ];

  for (const [index, payload] of attempts.entries()) {
    try {
      accountLocalStorage.setItem(KYC_CACHE_KEY, JSON.stringify(payload));
      return { ok: true };
    } catch (error) {
      if (!isQuotaExceeded(error)) return { ok: false, reason: 'error' };
      // Free the space still held by a previous, image-heavy cache entry.
      if (index === 0) {
        try { accountLocalStorage.removeItem(KYC_CACHE_KEY); } catch { /* ignore */ }
      }
    }
  }

  return { ok: false, reason: 'quota' };
}
