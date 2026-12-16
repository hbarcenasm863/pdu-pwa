// Caché de la cáscara de la app para abrirla sin conexión.
const CACHE = 'pdu-pwa-v2';
const SHELL = ['./', './index.html', './css/app.css', './js/captura_core.js', './js/db.js', './js/sync.js', './js/clave.js', './js/config_qr.js', './js/app.js', './manifest.json', './icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Solo se guardan respuestas de la cáscara. Nunca se cachean llamadas al escritor.
// Red primero: cada apertura trae la versión nueva si hay conexión.
// Sin conexión se usa la copia guardada. Nunca se cachean llamadas al escritor (otro origen).
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copia = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia));
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
  );
});
