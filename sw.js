/* Makes the app open without internet. New files are used as soon as there is internet,
   so you do not have to change anything here when you edit the app.
   "?v=8" keeps index.html, app.js and backend.js from different versions from being mixed. */
const CACHE = 'rehnuma-karachi-v8';
const FILES = ['./', 'index.html', 'style.css', 'data.js', 'app.js?v=8', 'backend.js?v=8', 'firebase-config.js',
  'firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js', 'leaflet.css', 'leaflet.js', 'header.gif', 'logo-v2.png',
  'font-latin.woff2', 'font-urdu.woff2', 'icon-v2-192.png', 'icon-v2-512.png', 'apple-touch-icon-v2.png', 'manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

// Delete only this app's old caches. Other GitHub Pages sites can share the same address.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('rehnuma-karachi-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// App files: newest from the internet first. If there is no answer in 4 seconds, use the saved copy.
// Firebase and map pictures are not touched here.
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const page = request.mode === 'navigate';
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(page ? 'index.html' : request);
    const fresh = fetch(page ? 'index.html' : request.url, { cache: 'no-cache' }).then(async answer => {
      if (!answer.ok) return saved || answer;
      await cache.put(page ? 'index.html' : request, answer.clone());
      return answer;
    });
    if (!saved) return fresh;
    const slow = new Promise(done => { setTimeout(() => done(saved), 4000); });
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
