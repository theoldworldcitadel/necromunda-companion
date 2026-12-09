/* Necromunda Companion service worker. Cache name carries the build hash, so every build is a fresh cache. */
const CACHE = 'nc-__BUILD_HASH__';
const PRECACHE = __PRECACHE__;
self.addEventListener('install', e => {
  // The app itself must cache completely; the large viewer photos are best effort (the viewer falls back to the normal photo if one is missing).
  const isLarge = u => /\.large\.webp$/.test(u), rq = u => new Request(u, { cache: 'reload' });
  e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(PRECACHE.filter(u => !isLarge(u)).map(rq)); await Promise.allSettled(PRECACHE.filter(isLarge).map(u => c.add(rq(u)))); }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('nc-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
const isPage = req => req.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(req.url).pathname);
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (isPage(req)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1500);
        const res = await fetch(req, { signal: ctl.signal, cache: 'no-cache' }); clearTimeout(t);
        if (res && res.ok) cache.put('index.html', res.clone());
        return res;
      } catch (err) {
        const hit = (await cache.match('index.html')) || (await cache.match('./'));
        if (hit) return hit;
        // Nothing cached yet (first visit, or a reload while the precache runs) and the network is slow: wait for it instead of failing.
        try { const res = await fetch(req); if (res && res.ok) cache.put('index.html', res.clone()); return res; } catch (e2) { return Response.error(); }
      }
    })());
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
