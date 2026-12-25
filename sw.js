// Offline-Cache: App sofort aus dem Cache starten, im Hintergrund die neueste Version holen.
// Bei einem größeren Update die Versionsnummer erhöhen.
const CACHE = 'karteikarten-v19';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  // cache: 'reload' umgeht den Browser-Cache, damit ein Update wirklich die neuen Dateien holt
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const key = req.mode === 'navigate' ? './index.html' : req;

  // Im Hintergrund aktualisieren (nur gültige, nicht umgeleitete Antworten speichern;
  // Safari lehnt umgeleitete Antworten für Seitenaufrufe ab)
  const update = fetch(req).then(async res => {
    if (res && res.ok && !res.redirected && res.type === 'basic') {
      const cache = await caches.open(CACHE);
      await cache.put(key, res.clone());
    }
    return res;
  }).catch(() => null);
  e.waitUntil(update);

  e.respondWith((async () => {
    const cached = await caches.match(key, { ignoreSearch: true });
    if (cached) return cached;
    const res = await update;
    if (res && !res.redirected) return res;
    if (res) return new Response(await res.blob(), { status: res.status, headers: res.headers });
    return new Response('Offline – bitte einmal mit Internet öffnen.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
