/* Minimal offline-first service worker for MiniCRM */
const CACHE_NAME = 'mini-crm-cache-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if(event.data && event.data.type === 'CLEAR_CACHE'){
    event.waitUntil((async ()=>{
      await caches.delete(CACHE_NAME);
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(CORE_ASSETS);
    })());
  }
});

// Stale-while-revalidate for navigation and core
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if(req.method !== 'GET') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req);
    const fetchPromise = fetch(req).then((networkResp) => {
      if(networkResp && networkResp.ok && (req.url.startsWith(self.location.origin))){
        cache.put(req, networkResp.clone());
      }
      return networkResp;
    }).catch(()=> cached);
    return cached || fetchPromise;
  })());
});