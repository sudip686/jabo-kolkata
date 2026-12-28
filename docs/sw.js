// Keeps the app and its route data on the phone. Fresh files win when online;
// the saved copy is used when the network is missing or slow.
const NAME = 'jabo-v24', CORE = ['./', 'index.html', 'app.js', 'router.js', 'bn.js', 'landmarks.js', 'citystyle.js', 'labels.js', 'network.json', 'service.json', 'places.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'fonts/anek-latin.woff2', 'fonts/anek-mini.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('jabo-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  const own = u.origin === location.origin, font = u.pathname.endsWith('.woff2'); if (!own) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), hit = await c.match(e.request, { ignoreSearch: own });
    const net = (own ? fetch(u.href, { cache: 'no-cache' }) : fetch(e.request)).then(r => { if (r.ok) c.put(own ? u.origin + u.pathname : e.request, r.clone()); return r; });
    if (font && hit) { net.catch(() => {}); return hit; }
    if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(() => r(hit), 2500))]);
  })());
});
