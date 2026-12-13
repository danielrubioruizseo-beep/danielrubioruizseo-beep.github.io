'use strict';
/* LEGISLATURA Z · núcleo: utilidades, lienzos, texturas base y entrada */

const TAU = Math.PI * 2, PI = Math.PI;
const VH = 540;          // alto lógico de la vista
const GROUND = 456;      // línea de pies
const WALL_BASE = 420;   // base de las fachadas
const GRAV = 1500;
const SS = 2;            // supermuestreo de sprites
let VW = 960;            // ancho lógico (depende de la pantalla)
const MODES = {};        // formas de jugar propias de cada ciudad (moto, torre, torreta, katana)
let MD = null;           // modo activo; null = a pie

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const approach = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);

/* Generador con semilla (mulberry32) */
function RNG(seed) {
  let s = seed >>> 0;
  const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + f() * (b - a);
  f.i = (a, b) => Math.floor(a + f() * (b - a + 1));
  f.p = arr => arr[Math.floor(f() * arr.length)];
  f.c = p => f() < p;
  return f;
}

/* Color */
const _rgb = {};
function hexRgb(h) { return _rgb[h] || (_rgb[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]); }
function toHex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function shade(h, a) { const c = hexRgb(h), t = a < 0 ? 0 : 255, p = Math.abs(a); return toHex(c[0] + (t - c[0]) * p, c[1] + (t - c[1]) * p, c[2] + (t - c[2]) * p); }
function mix(a, b, t) { const x = hexRgb(a), y = hexRgb(b); return toHex(lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)); }
function rgba(h, a) { const c = hexRgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

/* Lienzos */
function cv(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function spr(w, h, draw, ss = SS) { const c = cv(w * ss, h * ss); const g = c.getContext('2d'); g.scale(ss, ss); draw(g, w, h); return { c, w, h, px: 0, py: 0 }; }
function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r); g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r); g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath(); }
function vgrad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); for (const s of stops) gr.addColorStop(s[0], s[1]); return gr; }
function hgrad(g, x0, x1, stops) { const gr = g.createLinearGradient(x0, 0, x1, 0); for (const s of stops) gr.addColorStop(s[0], s[1]); return gr; }
function rgrad(g, x, y, r0, r1, stops) { const gr = g.createRadialGradient(x, y, r0, x, y, r1); for (const s of stops) gr.addColorStop(s[0], s[1]); return gr; }
function poly(g, pts) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }
function glow(g, x, y, r, col, a) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rgrad(g, x, y, 0, r, [[0, rgba(col, a)], [.4, rgba(col, a * .4)], [1, rgba(col, 0)]]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }

/* Textura de grano (se aplica con source-atop para respetar la transparencia) */
let NOISE_PAT = null, NOISE_C = null;
function tex(g, x, y, w, h, a = 1) { g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'source-atop'; g.fillStyle = NOISE_PAT; g.fillRect(x, y, w, h); g.restore(); }

/* Sprites blandos, salpicaduras y trozos */
const Soft = {};
const Splats = [], Meat = [];

function softSprite(size, stops) { return spr(size, size, g => { g.fillStyle = rgrad(g, size / 2, size / 2, 0, size / 2, stops); g.fillRect(0, 0, size, size); }, 1); }

function blob(g, r, n, rad, jit) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, rr2 = rad * (1 - jit / 2 + r() * jit); pts.push(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const x0 = pts[i * 2], y0 = pts[i * 2 + 1], x1 = pts[(i + 1) % n * 2], y1 = pts[(i + 1) % n * 2 + 1];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(x0, y0, mx, my);
  }
  g.quadraticCurveTo(pts[0], pts[1], (pts[0] + pts[2]) / 2, (pts[1] + pts[3]) / 2);
  g.closePath();
}

function makeSplat(seed, size) {
  return spr(size, size, g => {
    const r = RNG(seed), c = size / 2;
    g.translate(c, c);
    const base = size * .2;
    // regueros radiales
    const rays = r.i(6, 11);
    for (let i = 0; i < rays; i++) {
      const a = r() * TAU, L = base * r.r(1.2, 2.3), w = base * r.r(.07, .2);
      g.save(); g.rotate(a);
      g.fillStyle = '#4c0406';
      g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(L * .6, -w * .5, L, 0); g.quadraticCurveTo(L * .6, w * .5, 0, w); g.fill();
      if (r.c(.7)) { g.beginPath(); g.arc(L + r.r(1, 5), 0, w * r.r(.7, 1.5), 0, TAU); g.fill(); }
      g.restore();
    }
    // mancha principal
    blob(g, r, 16, base, .7);
    g.fillStyle = rgrad(g, -base * .2, -base * .2, 0, base * 1.3, [[0, '#84090d'], [.55, '#5e0508'], [1, '#380204']]);
    g.fill();
    // gotas satélite
    g.fillStyle = '#560507';
    const sat = r.i(10, 22);
    for (let i = 0; i < sat; i++) { const a = r() * TAU, d = base * r.r(1.1, 2.35); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r.r(.5, base * .16), 0, TAU); g.fill(); }
    // brillo húmedo
    g.strokeStyle = 'rgba(255,150,140,.3)'; g.lineWidth = Math.max(.6, base * .05); g.lineCap = 'round';
    g.beginPath(); g.arc(-base * .15, -base * .1, base * .55, PI * 1.05, PI * 1.5); g.stroke();
  }, 2);
}

function makeMeat(seed, size) {
  return spr(size, size, g => {
    const r = RNG(seed), c = size / 2;
    g.translate(c, c);
    blob(g, r, 9, size * .38, .6);
    g.fillStyle = rgrad(g, -2, -2, 0, size * .5, [[0, '#a8372f'], [.6, '#741414'], [1, '#3a0505']]); g.fill();
    g.strokeStyle = 'rgba(40,0,0,.6)'; g.lineWidth = .8; g.stroke();
    if (r.c(.6)) { // hueso
      g.strokeStyle = '#e8dfc9'; g.lineWidth = size * .14; g.lineCap = 'round';
      const a = r() * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * size * .42, Math.sin(a) * size * .42); g.stroke();
    }
    g.fillStyle = 'rgba(255,170,150,.35)'; g.beginPath(); g.ellipse(-size * .1, -size * .12, size * .12, size * .06, -.6, 0, TAU); g.fill();
  }, 2);
}

function initCore() {
  // grano
  const n = cv(128, 128), ng = n.getContext('2d'), id = ng.createImageData(128, 128), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const w = Math.random() < .45; d[i] = d[i + 1] = d[i + 2] = w ? 255 : 0; d[i + 3] = Math.random() * (w ? 22 : 38); }
  ng.putImageData(id, 0, 0);
  NOISE_C = n; NOISE_PAT = ng.createPattern(n, 'repeat');

  Soft.glow = softSprite(128, [[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.55)'], [.6, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
  Soft.fire = softSprite(64, [[0, 'rgba(255,250,210,1)'], [.3, 'rgba(255,190,60,.9)'], [.65, 'rgba(230,70,10,.45)'], [1, 'rgba(120,10,0,0)']]);
  Soft.ember = softSprite(64, [[0, 'rgba(255,170,60,.9)'], [.5, 'rgba(210,50,10,.4)'], [1, 'rgba(90,0,0,0)']]);
  Soft.mist = softSprite(96, [[0, 'rgba(112,6,9,.75)'], [.5, 'rgba(92,4,6,.35)'], [1, 'rgba(70,0,0,0)']]);
  Soft.plasma = softSprite(64, [[0, 'rgba(255,255,255,1)'], [.3, 'rgba(120,240,255,.8)'], [.7, 'rgba(0,140,255,.25)'], [1, 'rgba(0,60,255,0)']]);
  Soft.soot = softSprite(96, [[0, 'rgba(8,6,6,.8)'], [.5, 'rgba(8,6,6,.4)'], [1, 'rgba(8,6,6,0)']]);
  // humo: varias bolas blandas
  Soft.smoke = spr(96, 96, g => {
    const r = RNG(77);
    for (let i = 0; i < 9; i++) {
      const x = 48 + r.r(-18, 18), y = 48 + r.r(-18, 18), rad = r.r(16, 28);
      g.fillStyle = rgrad(g, x, y, 0, rad, [[0, 'rgba(70,66,64,.5)'], [.6, 'rgba(50,48,48,.25)'], [1, 'rgba(40,40,40,0)']]);
      g.fillRect(0, 0, 96, 96);
    }
  }, 1);
  Soft.vign = spr(256, 144, g => {
    g.fillStyle = rgrad(g, 128, 72, 40, 165, [[0, 'rgba(0,0,0,0)'], [.6, 'rgba(0,0,0,.18)'], [1, 'rgba(0,0,0,.78)']]);
    g.save(); g.translate(128, 72); g.scale(1, .62); g.translate(-128, -72); g.fillRect(-60, -80, 380, 320); g.restore();
  }, 1);
  for (let i = 0; i < 8; i++) Splats.push(makeSplat(100 + i * 7, 64));
  for (let i = 0; i < 6; i++) Meat.push(makeMeat(300 + i * 13, 14 + i * 2));
}

/* Entrada: teclado y botones táctiles */
const Input = {
  axis: 0, fire: false, jumpQ: false, swapQ: false, pauseQ: false, muteQ: false,
  stick: 0, raw: 0, held: false, pad: { fire: 0, jump: 0, swap: 0 }, down: new Set(),
  refresh() { // axis: -1 atrás … 1 adelante (joystick analógico o flechas)
    let ax = this.stick, f = this.pad.fire > 0, l = false, r = false;
    for (const c of this.down) { const a = KEYS[c]; if (a === 'right') r = true; else if (a === 'left') l = true; else if (a === 'fire') f = true; }
    if (l || r) ax = (r ? 1 : 0) - (l ? 1 : 0);
    this.axis = ax; this.fire = f;
  },
  clear() { this.jumpQ = this.swapQ = false; }
};
const KEYS = {
  ArrowRight: 'right', KeyD: 'right', ArrowLeft: 'left', KeyA: 'left',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  KeyJ: 'fire', KeyX: 'fire', KeyF: 'fire', ControlLeft: 'fire', ControlRight: 'fire',
  KeyK: 'swap', KeyC: 'swap', KeyQ: 'swap', KeyE: 'swap', ShiftLeft: 'swap', ShiftRight: 'swap',
  KeyP: 'pause', Escape: 'pause', KeyM: 'mute'
};
addEventListener('keydown', e => {
  const a = KEYS[e.code]; if (!a) return;
  if (e.target && /BUTTON|INPUT/.test(e.target.tagName) && e.code === 'Space') return;
  e.preventDefault();
  if (e.repeat) return;
  Input.down.add(e.code);
  if (a === 'jump') Input.jumpQ = true;
  else if (a === 'swap') Input.swapQ = true;
  else if (a === 'pause') Input.pauseQ = true;
  else if (a === 'mute') Input.muteQ = true;
});
addEventListener('keyup', e => { Input.down.delete(e.code); });
addEventListener('blur', () => { Input.down.clear(); });

function bindPad(el) {
  const btns = [...el.querySelectorAll('[data-b]')];
  const ptr = new Map();
  const hit = (x, y) => {
    let best = null, bd = 1e9;
    for (const b of btns) {
      const r = b.getBoundingClientRect(); if (!r.width) continue;
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) / (r.width / 2);
      if (d < 1.3 && d < bd) { bd = d; best = b; }
    }
    return best;
  };
  const set = (id, b) => {
    const old = ptr.get(id);
    if (old === b) return;
    if (old) { const k = old.dataset.b; Input.pad[k] = Math.max(0, Input.pad[k] - 1); if (!Input.pad[k]) old.classList.remove('on'); }
    if (b) { const k = b.dataset.b; Input.pad[k]++; b.classList.add('on'); if (k === 'jump') Input.jumpQ = true; if (k === 'swap') Input.swapQ = true; ptr.set(id, b); }
    else ptr.delete(id);
  };
  // joystick horizontal: toda la mitad izquierda de la pantalla lo mueve
  const stick = el.querySelector('#stick'), knob = el.querySelector('#knob'); let sid = null;
  const stickSet = x => {
    const r = stick.getBoundingClientRect(), R = Math.max(10, (r.width - knob.offsetWidth) / 2 - 3), v = clamp((x - (r.left + r.width / 2)) / R, -1, 1);
    Input.raw = (x - (r.left + r.width / 2)) / R; Input.held = true;
    Input.stick = Math.abs(v) < .2 ? 0 : v; knob.style.transform = `translate(${(v * R).toFixed(1)}px,0)`; stick.classList.toggle('on', Input.stick !== 0);
  };
  const stickEnd = () => { sid = null; Input.stick = 0; Input.held = false; knob.style.transform = ''; stick.classList.remove('on'); };
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); const b = hit(e.clientX, e.clientY);
    if (!b && sid === null && e.clientX < innerWidth * .46) { sid = e.pointerId; stickSet(e.clientX); return; }
    set(e.pointerId, b); if (!ptr.has(e.pointerId)) ptr.set(e.pointerId, null);
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId === sid) { stickSet(e.clientX); return; }
    if (ptr.has(e.pointerId)) { const b = hit(e.clientX, e.clientY); set(e.pointerId, b); if (!b) ptr.set(e.pointerId, null); }
  });
  const up = e => { if (e.pointerId === sid) { stickEnd(); return; } set(e.pointerId, null); ptr.delete(e.pointerId); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  el.addEventListener('contextmenu', e => e.preventDefault());
  Input.resetPad = () => { stickEnd(); for (const [id] of [...ptr]) set(id, null); ptr.clear(); for (const k in Input.pad) Input.pad[k] = 0; btns.forEach(b => b.classList.remove('on')); };
}
