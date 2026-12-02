/* MANNYO Dispatch service worker (v1.3.0).
   Caches the app shell so the installed app opens fast and still shows
   its screens when the connection drops. API calls always go to the
   network — never serve a stale route, stop status or live position. */
const CACHE = 'mannyo-dispatch-v1.3.0';
const SHELL = [
  '/',
 '/index.html',
 '/app.js',
 '/styles.css',
 '/logo.png',
 '/logo-white.png',
 '/icon-192.png',
 '/icon-512.png',
 '/manifest.json',
 '/track.html',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // API + tracking data: always fresh from the network.
  if (url.pathname.startsWith('/api/')) return;
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const net = fetch(e.request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
