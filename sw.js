// KinFit service worker — always fresh when online, works offline
const V = 'kinfit-v6';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.hostname.includes('script.google')) return; // never cache sync calls
  const page = req.mode === 'navigate' || (u.origin === location.origin && (u.pathname.endsWith('/') || u.pathname.endsWith('.html')));
  if (page) {
    // app page: network first so updates show on the next open; cached copy when offline
    e.respondWith(fetch(req, { cache: 'no-store' }).then(r => { if (r.ok) caches.open(V).then(c => c.put('index.html', r.clone())); return r; })
      .catch(() => caches.open(V).then(c => c.match('index.html'))));
    return;
  }
  // icons, fonts: cache first, refresh in background
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(req, { ignoreSearch: u.origin === location.origin });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
