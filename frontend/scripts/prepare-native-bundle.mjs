/**
 * Removes the heavy static media from the native bundles.
 *
 * The application shell is small, but the vehicle photo library weighs more
 * than 200 MB and the promo videos another 55 MB. Keeping them inside the
 * native bundle would exceed the Google Play bundle limit (200 MB) and make
 * the install unreasonably heavy.
 *
 * The photos are streamed from the web origin at runtime instead (see
 * src/services/media-url.ts), and the videos are not used by the app at all.
 * This script runs after `cap sync` so both platforms stay consistent.
 */
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = fileURLToPath(new URL('..', import.meta.url));

const bundles = [
  ['android', join(appDir, 'android', 'app', 'src', 'main', 'assets', 'public')],
  ['ios', join(appDir, 'ios', 'App', 'App', 'public')],
];

const heavyFolders = ['images/cars', 'videos'];

for (const [platform, root] of bundles) {
  for (const folder of heavyFolders) {
    const target = join(root, folder);
    try {
      await rm(target, { recursive: true, force: true });
      console.log(`[native] ${platform}: ${folder} retire du bundle`);
    } catch (error) {
      console.log(`[native] ${platform}: ${folder} deja absent (${error.code || 'ignore'})`);
    }
  }
}
