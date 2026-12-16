'use strict';
// Service worker de Las Alas de Bretaña: permite instalar el juego y jugarlo sin conexión.
// Estrategia: primero la red (así cada prueba recibe la última versión) y, si no hay red, la copia guardada.
// Las fuentes de Google se guardan la primera vez y después salen siempre de la copia.
const CACHE = 'alas-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'js/core.js', 'js/audio.js', 'js/level.js', 'js/art.js', 'js/rig.js', 'js/game.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const keep = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; };
function fromNetwork(req, ms) { // con límite de tiempo: una red muy lenta no deja el juego en blanco
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(req).then((res) => { clearTimeout(t); resolve(res); }, (err) => { clearTimeout(t); reject(err); });
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => keep(req, res))));
    return;
  }
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fromNetwork(req, 4000).then((res) => keep(req, res))
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
