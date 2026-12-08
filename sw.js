const CACHE_VERSION = 'v2.9.8';
const CACHE_NAME = `qc-forms-${CACHE_VERSION}`;

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isHTML = req.mode === 'navigate' || req.destination === 'document' || url.pathname.endsWith('.html');
  // สคริปต์ที่แก้บ่อย (ชั้นระบบทีม) ต้องเอาของใหม่เสมอ ไม่งั้นเครื่องผู้ใช้ค้างเวอร์ชันเก่า
  const isAlwaysFresh = url.pathname.endsWith('/avatar-cloud.js') || url.pathname.endsWith('/avatar-gate.js') || url.pathname.endsWith('/avatar-team.js') || url.pathname.endsWith('/pm-team.js') || url.pathname.endsWith('/photo-editor.js');

  if (isHTML || isAlwaysFresh) {
    // cache:'no-cache' = ถามเซิร์ฟเวอร์ทุกครั้งว่ามีของใหม่ไหม (ไม่งั้นติด max-age=600 ของ GitHub Pages นาน 10 นาที)
    const fresh = new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' });
    event.respondWith(
      fetch(fresh)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || (isHTML ? caches.match('./index.html') : undefined)))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && url.origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
