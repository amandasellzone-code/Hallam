import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isQuotaExceeded,
  KYC_CACHE_KEY,
  persistKycCache,
  readKycCache,
  stripKycImages,
} from './kyc-cache.service';

const dataUrl = 'data:image/jpeg;base64,' + 'A'.repeat(200);

const buildRequest = (overrides: Record<string, any> = {}) => ({
  id: 'kyc-1',
  email: 'user@example.com',
  status: 'pending',
  personal: { firstName: 'Ada', lastName: 'Lovelace' },
  address: { country: 'Guyane' },
  uploads: { doc1: dataUrl, doc2: dataUrl, selfie: dataUrl },
  ...overrides,
});

describe('stripKycImages', () => {
  it('removes the base64 payloads but keeps the submission metadata', () => {
    const stripped = stripKycImages(buildRequest());

    expect(stripped.uploads.doc1).toBe('');
    expect(stripped.uploads.doc2).toBe('');
    expect(stripped.uploads.selfie).toBe('');
    expect(stripped.frontUrl).toBe('');
    expect(stripped.email).toBe('user@example.com');
    expect(stripped.personal.firstName).toBe('Ada');
    expect(stripped.status).toBe('pending');
  });

  it('flags the submission as not cached when documents were dropped', () => {
    expect(stripKycImages(buildRequest()).documentsCached).toBe(false);
  });

  it('keeps documentsCached true when there was no document to begin with', () => {
    const stripped = stripKycImages(buildRequest({ uploads: { doc1: '', doc2: '', selfie: '' } }));
    expect(stripped.documentsCached).toBe(true);
  });
});

describe('persistKycCache', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores the submissions without their base64 payloads', () => {
    const result = persistKycCache([buildRequest()]);

    expect(result.ok).toBe(true);
    const raw = localStorage.getItem(KYC_CACHE_KEY) || '';
    expect(raw).not.toContain('base64');
    expect(JSON.parse(raw)[0].uploads.doc1).toBe('');
  });

  it('never throws when the storage quota is exceeded', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      const error = new Error("Failed to execute 'setItem' on 'Storage': Setting the value of 'mf_kyc_submissions' exceeded the quota.");
      error.name = 'QuotaExceededError';
      throw error;
    });

    const result = persistKycCache([buildRequest()]);

    expect(result.ok).toBe(false);
    expect(result.reason).toBe('quota');
    setItem.mockRestore();
  });

  it('reports a non quota failure separately', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });

    const result = persistKycCache([buildRequest()]);

    expect(result.ok).toBe(false);
    expect(result.reason).toBe('error');
    setItem.mockRestore();
  });

  it('survives a corrupted cache entry', () => {
    localStorage.setItem(KYC_CACHE_KEY, 'not-json');
    expect(readKycCache()).toEqual([]);
  });
});

describe('isQuotaExceeded', () => {
  it('detects the browser quota error', () => {
    const error = new Error("Setting the value of 'mf_kyc_submissions' exceeded the quota.");
    error.name = 'QuotaExceededError';
    expect(isQuotaExceeded(error)).toBe(true);
  });

  it('does not treat a generic failure as a quota error', () => {
    expect(isQuotaExceeded(new Error('network down'))).toBe(false);
  });
});
