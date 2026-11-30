const prefix = 'matchroom-release-';
const cacheName = prefix + RELEASE;

self.addEventListener('install', event => {
  // A failed download leaves the previous release usable.
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    try {
      for (let index = 0; index < ASSETS.length; index += 6) {
        await cache.addAll(ASSETS.slice(index, index + 6).map(url => new Request(url, { cache: 'reload' })));
      }
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});

self.addEventListener('activate', event => {
  // Normal service-worker lifecycle waits for the old pages to close.
  event.waitUntil((async () => {
    const versions = await caches.keys();
    await Promise.all(versions.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate' && (url.pathname === '/play' || url.pathname === '/play/')) {
    event.respondWith((async () => {
      // Keep the shell and its assets on the same release until the next activation.
      const cached = await (await caches.open(cacheName)).match('/play');
      return cached ?? fetch(event.request);
    })());
    return;
  }
  if (!ASSETS.includes(url.pathname) || url.pathname === '/play') return;
  event.respondWith((async () => {
    const cached = await (await caches.open(cacheName)).match(url.pathname);
    return cached ?? fetch(event.request);
  })());
});
