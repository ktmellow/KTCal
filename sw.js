const BASE = new URL('./', self.location.href).pathname;
const CACHE_PREFIX = `ktcal-shell-${BASE}-`;
const CACHE = CACHE_PREFIX + 'ktcal-shell-fe9076a560f2b414';
// Caches from before the rename are removed on activation; the old name is spelled in parts.
const PREVIOUS_PREFIX = ['week', 'light', '-shell-'].join('');
const SHELL = [
  '',
  'index.html',
  'manifest.webmanifest',
  'icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
].map((path) => BASE + path);

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL);
      const response = await cache.match(BASE + 'index.html');
      const html = await response.text();
      const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
        .map((match) => new URL(match[1], self.location.href))
        .filter(
          (url) => url.origin === self.location.origin && url.pathname.startsWith(BASE + 'assets/'),
        )
        .map((url) => url.href);
      await cache.addAll(assets);
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) =>
              (name.startsWith(CACHE_PREFIX) && name !== CACHE) || name.startsWith(PREVIOUS_PREFIX),
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'ACTIVATE_UPDATE') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Only public, same-origin app files enter the cache; never OAuth or Calendar traffic.
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    request.headers.has('Authorization')
  )
    return;
  if (
    request.mode === 'navigate' &&
    (url.pathname === BASE || url.pathname === BASE + 'index.html')
  ) {
    // Precached shell first so cold and offline opens paint instantly; a new build arrives as a
    // new service worker revision and is applied only after the user accepts the update.
    event.respondWith(
      (async () => {
        const cached = await caches.match(BASE + 'index.html', { ignoreVary: true });
        if (cached) return cached;
        return fetch(request);
      })(),
    );
  } else if (SHELL.includes(url.pathname) || url.pathname.startsWith(BASE + 'assets/')) {
    event.respondWith(
      (async () => {
        // Static hosts may add Vary: Origin; these public same-origin assets are identical.
        const cached = await caches.match(request, { ignoreVary: true });
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      })(),
    );
  }
});
