// AM Connect PWA service worker: app shell cache, API network-only.
const CACHE = 'am-connect-v21.2';
const SHELL = ['./index.html', './manifest.webmanifest', 'https://bmyfnzzcvzijgjiltfrq.supabase.co/storage/v1/object/public/app/icons/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Never cache API/auth/realtime traffic.
  if (url.hostname.endsWith('.supabase.co') && !url.pathname.includes('/storage/v1/object/public/')) return;
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put('./index.html', copy));
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && (url.origin === self.location.origin || url.pathname.includes('/storage/v1/object/public/'))) {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return r;
  })));
});
