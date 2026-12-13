// Dashboard tetap bisa dibuka saat sinyal hilang: halaman network-first, aset berhash cache-first.
const C = 'hmt-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const put = (key) => (r) => { if (r.ok) { const c = r.clone(); caches.open(C).then((x) => x.put(key, c)); } return r; };
  if (u.pathname.startsWith('/_astro/')) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(put(e.request))));
  else if (e.request.mode === 'navigate' && /^\/app(\/|$)/.test(u.pathname)) e.respondWith(fetch(e.request).then(put('/app')).catch(() => caches.match('/app')));
});
