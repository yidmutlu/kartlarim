// Kartlarım: opens from the copy on the phone, so it works with no internet.
const CACHE = 'kartlarim-v1';
const FILES = ['./', 'index.html', 'manifest.json', 'fonts/intertight-latin.woff2', 'fonts/intertight-latin-ext.woff2', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const fill = () => caches.open(CACHE).then(async c => { for (const f of FILES) if (!(await c.match(f))) await c.add(new Request(f, { cache: 'reload' })); });
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('kartlarim-') && k !== CACHE).map(k => caches.delete(k)))) // only its own old copies: other apps share this address
  .then(() => self.clients.claim())));
const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') { // newest page when online, the stored one otherwise
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try { const r = await timeout(fetch(req, { cache: 'no-store' }), 2500); if (r.ok) { e.waitUntil(c.put('index.html', r.clone()).then(fill).catch(() => {})); return r; } } catch (_) {}
      return (await c.match('index.html')) || new Response('Offline', { status: 503 });
    })()); return;
  }
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(req, { ignoreSearch: true })) || fetch(req)));
});
