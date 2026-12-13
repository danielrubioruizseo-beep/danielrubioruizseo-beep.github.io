'use strict';
/* LEGISLATURA Z · instalación como app: service worker, botón de instalar y pantalla siempre encendida */
(() => {
  const el = id => document.getElementById(id), top = window.top === window;
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) || navigator.standalone === true;
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';

  // sin conexión: solo en una página propia (no dentro de un marco) y servida por https
  if ('serviceWorker' in navigator && top && secure) navigator.serviceWorker.register('sw.js').catch(() => { /* sin service worker se juega igual */ });

  // botón «Instalar app» (Android y ordenador)
  let ask = null; const btn = el('install'), tip = el('ios-tip');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; btn.hidden = false; });
  btn.addEventListener('click', () => { if (!ask) return; const a = ask; ask = null; btn.hidden = true; a.prompt(); });
  addEventListener('appinstalled', () => { btn.hidden = true; });

  // iPhone y iPad no avisan: se explica el gesto
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && top && !standalone()) tip.hidden = false;

  // la pantalla no se apaga mientras se juega
  let lock = null;
  const keep = () => {
    if (!('wakeLock' in navigator) || lock || document.visibilityState !== 'visible') return;
    navigator.wakeLock.request('screen').then(l => { lock = l; l.addEventListener('release', () => { lock = null; }); }).catch(() => { /* no disponible */ });
  };
  addEventListener('pointerdown', keep, { passive: true }); addEventListener('keydown', keep);
  document.addEventListener('visibilitychange', keep);
})();
