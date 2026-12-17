// The diary writing app works offline (17 Dec 2026): the page, its scripts and fonts are kept after each visit and used
// when there is no connection. The diary itself (/api) always comes from the network; the app keeps your words on the phone.
const C = 'mist-write-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['/write'])).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.startsWith('/api/')) return;
  const mine = u.origin === location.origin || /(^|\.)(gstatic|googleapis)\.com$/.test(u.hostname);
  if (!mine) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('/write') : Response.error()))));
});
