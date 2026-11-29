/* Service worker : l app reste utilisable hors ligne (metro, avion, mauvais reseau).
   Bump CACHE a chaque deploiement pour forcer la mise a jour. */
const CACHE = 'ichinichi-v4';
const CORE = ['./', 'index.html', 'style.css', 'data.js', 'sentences.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  /* /api/* : toujours le reseau, jamais le cache (synchronisation). */
  if (new URL(req.url).pathname.startsWith('/api/')) return;

  /* La page et les scripts de l app : reseau d abord, pour recuperer une nouvelle version
     des le premier chargement en ligne, avec repli sur le cache hors ligne. */
  if (req.mode === 'navigate' || new URL(req.url).origin === location.origin) {
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then(r => r || caches.match('index.html')))
    );
    return;
  }

  /* Polices Google et autres ressources externes : cache d abord. */
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => new Response('', { status: 504, statusText: 'hors ligne' })))
  );
});
