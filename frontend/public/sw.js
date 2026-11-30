const CACHE_NAME = 'marketflow-v7';
const STATIC_ASSETS = [
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/images/marketflow-logo.png'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).catch(() => {
      // Silently fail if some assets can't be cached
    })
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Fetch event - keep app shell and JS chunks fresh after every deployment.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) {
    event.respondWith(fetch(event.request));
    return;
  }

  if (event.request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => new Response(
        '<!doctype html><title>Marketflow offline</title><body style="background:#050507;color:#fff;font-family:Arial,sans-serif;padding:24px">Marketflow is offline. Reconnect and reload.</body>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
      ))
    );
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  if (url.pathname.startsWith('/trades/') || url.pathname.endsWith('.gz')) {
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).catch(() => {
        if (event.request.mode === 'navigate') {
          return new Response(
            '<!doctype html><title>Marketflow offline</title><body style="background:#050507;color:#fff;font-family:Arial,sans-serif;padding:24px">Marketflow is offline. Reconnect and reload.</body>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
          );
        }
      });
    })
  );
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'Marketflow', body: event.data ? event.data.text() : '' };
  }

  const title = payload.title || 'Marketflow';
  const options = {
    body: payload.body || payload.message || 'You have a new Marketflow update.',
    icon: '/images/marketflow-logo.png',
    badge: '/images/marketflow-logo.png',
    data: {
      url: payload.url || '/',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
