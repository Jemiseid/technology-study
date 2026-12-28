/* Service Worker — Offline-First PWA
   የአፕ ሼል + የውሂብ ፋይሎችን cache ያደርጋል፤ ኢንተርኔት ከሌለም አፕ ይሠራል። */
const CACHE = 'tech-study-v1';
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './firebase-config.js',
  './css/style.css',
  './js/app.js',
  './js/data-kali.js',
  './js/data-web.js',
  './js/data-android.js',
  './js/data-gemini.js',
  './js/data-docs.js',
  './js/data-sheets.js',
  './js/data-drive.js',
  './js/data-antigravity.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const network = fetch(e.request).then((res) => {
        if (res && res.status === 200 && new URL(e.request.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
