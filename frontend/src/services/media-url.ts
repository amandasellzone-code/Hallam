import { Capacitor } from '@capacitor/core';

const REMOTE_MEDIA_ORIGIN = 'https://www.hallam.services';
const REMOTE_MEDIA_PREFIX = '/images/cars/';

/**
 * Resolves a bundled media path to the URL that should actually be loaded.
 *
 * The native bundle ships the application shell only: the legacy media
 * library weighs more than 200 MB, which exceeds the Google Play bundle limit
 * and would make the install enormous. On native the files are therefore
 * streamed from the web origin, where they are already deployed. The product
 * catalogue images are already served over HTTPS from the agency domain.
 *
 * The web build keeps serving them locally, so nothing changes there.
 */
export const resolveMediaUrl = (value: string | null | undefined) => {
  const path = String(value || '').trim();
  if (!path.startsWith(REMOTE_MEDIA_PREFIX)) return path;
  if (!Capacitor.isNativePlatform()) return path;
  return `${REMOTE_MEDIA_ORIGIN}${path}`;
};
