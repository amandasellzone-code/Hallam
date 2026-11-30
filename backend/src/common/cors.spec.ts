import { CORS_ALLOWED_HEADERS } from './cors';

// Mirrors the custom headers the clients actually send. Keeping the list here
// makes a missing header fail the build instead of breaking the browser with
// an opaque "Failed to fetch".
const CLIENT_HEADERS = [
  'Content-Type',
  'Authorization',
  'X-CSRF-Token',
  'X-Training-Session',
  'X-Hallam Station-Client',
];

describe('CORS allowed headers', () => {
  it.each(CLIENT_HEADERS)('allows %s', header => {
    expect(CORS_ALLOWED_HEADERS).toContain(header);
  });

  it('keeps the list free of duplicates', () => {
    expect(new Set(CORS_ALLOWED_HEADERS).size).toBe(CORS_ALLOWED_HEADERS.length);
  });
});
