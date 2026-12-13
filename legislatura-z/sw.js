/* LEGISLATURA Z · service worker: deja el juego disponible sin conexión.
   Con red se sirve siempre la versión nueva; sin red (o si tarda), la guardada.
   Solo actúa dentro de esta carpeta y solo toca sus propias cachés (prefijo lz-). */
const CACHE = 'lz-v6';
const FILES = [
  './', 'index.html', 'clasico.html', 'manifest.webmanifest',
  'fps/gl.js', 'fps/tex.js', 'fps/art.js', 'fps/arms.js', 'fps/maps.js', 'fps/barrios.js', 'fps/game.js', 'fps/mis.js', 'fps/ui.js',
  'js/core.js', 'js/audio.js', 'js/chars.js', 'js/world.js', 'js/stage.js', 'js/cities.js', 'js/hazards.js', 'js/missions.js', 'js/modes.js', 'js/moto.js', 'js/torreta.js', 'js/torre.js', 'js/katana.js', 'js/game.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('lz-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const cached = () => caches.match(req, { ignoreSearch: true }).then(m => m || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  const fresh = fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  // red primero, con 3,5 s de margen antes de tirar de la copia guardada
  const timeout = new Promise(r => setTimeout(r, 3500)).then(cached);
  e.respondWith(Promise.race([fresh.catch(() => null), timeout]).then(r => r || cached()).then(r => r || fresh));
});
