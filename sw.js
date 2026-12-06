// Mossa Napoletana: service worker "prima la rete", così l'app è sempre aggiornata.
const CACHE = 'mossa-v2';
const SHELL = ['./', 'index.html', 'motore.js', 'firebase-config.js', 'manifest.webmanifest', 'logo.png', 'favicon.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === location.origin, sdk = url.hostname === 'www.gstatic.com';
  if (!own && !sdk) return; // Firestore e font: direttamente in rete
  e.respondWith((async () => {
    try {
      const fresh = await fetch(req, own ? { cache: 'no-cache' } : {});
      if (fresh && fresh.ok) { const c = await caches.open(CACHE); c.put(req, fresh.clone()); }
      return fresh;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('index.html');
      throw err;
    }
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (all.length) return all[0].focus();
    return self.clients.openWindow('./');
  })());
});
