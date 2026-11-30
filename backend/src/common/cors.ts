/**
 * Headers sent by the browser and mobile clients on API calls.
 *
 * Every one of them must be part of the CORS allow-list: a custom header that
 * is missing is rejected during the preflight, and the browser then only
 * reports a generic "Failed to fetch" instead of the real HTTP status. That is
 * exactly what used to break the token refresh and to display a misleading
 * "unable to connect" message.
 */
export const CORS_ALLOWED_HEADERS = [
  'Content-Type',
  'Authorization',
  'X-CSRF-Token',
  'X-Training-Session',
  'X-Hallam Station-Client',
];
