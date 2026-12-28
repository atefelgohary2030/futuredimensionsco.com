// Future Dimensions Client Portal — service worker (V8)
// App files are cached for fast start-up; data from Supabase is never cached.
const CACHE = 'fd-portal-v8-5';
const SHELL = ['./', './index.html', './assets/portal.css?v=8.5', './assets/portal.js?v=8.5', './vendor/supabase-2.121.0.js', './logo.png', './manifest.webmanifest', './android-chrome-192x192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;           // Supabase & other origins: straight to network
  if (req.mode === 'navigate') {                                                  // pages: always ask the server for the latest version, offline fallback
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); return res; }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })));
});
