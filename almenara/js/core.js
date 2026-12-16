'use strict';
// Utilidades compartidas y entrada (teclado + táctil).

const T = 48;            // lado de una casilla, en píxeles lógicos
const VIEW_H = 450;      // alto lógico de la vista
const TAU = Math.PI * 2;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const ease = (t) => smooth(clamp(t, 0, 1));
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

function hash2(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Ruido de valor 1D periódico (para siluetas que se repiten sin costura).
function pnoise1(x, period, seed) {
  const i = Math.floor(x), f = x - i;
  const m = (n) => ((n % period) + period) % period;
  const a = hash2(m(i), seed), b = hash2(m(i + 1), seed);
  return a + (b - a) * f * f * (3 - 2 * f);
}
function pfbm1(x, period, seed, oct = 4) {
  let v = 0, amp = 0.5, fr = 1, s = 0;
  for (let o = 0; o < oct; o++) { v += amp * pnoise1(x * fr, period * fr, seed + o * 31); s += amp; amp *= 0.5; fr *= 2; }
  return v / s;
}
function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
function shade(col, f) { // col: [r,g,b]; f: factor de brillo
  return `rgb(${clamp(col[0] * f, 0, 255) | 0},${clamp(col[1] * f, 0, 255) | 0},${clamp(col[2] * f, 0, 255) | 0})`;
}
function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
const css = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

// ---------------------------------------------------------------- Entrada
const input = {
  mx: 0, my: 0, jump: false, sword: false,
  jumpBuf: 0, swordBuf: 0,       // memoria breve de pulsación (s)
  touch: false, any: false,
  keys: Object.create(null), stick: { id: -1, cx: 0, cy: 0, x: 0, y: 0 },
};

(function setupInput() {
  const K = input.keys;
  const JUMP = ['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyK'];
  const SWORD = ['KeyX', 'KeyJ', 'ShiftLeft', 'ShiftRight', 'Enter'];
  addEventListener('keydown', (e) => {
    if (e.repeat) { if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); return; }
    K[e.code] = true; input.any = true;
    if (JUMP.includes(e.code)) input.jumpBuf = 0.14;
    if (SWORD.includes(e.code)) input.swordBuf = 0.16;
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (input.onKey) input.onKey(e.code);
  });
  addEventListener('keyup', (e) => { K[e.code] = false; });
  addEventListener('blur', () => { for (const k in K) K[k] = false; });

  const zone = document.getElementById('stickZone'), base = document.getElementById('stickBase'), knob = document.getElementById('stickKnob');
  const R = 46, s = input.stick;
  const setKnob = () => { knob.style.transform = `translate(${s.x * R}px,${s.y * R}px)`; };
  zone.addEventListener('pointerdown', (e) => {
    if (s.id !== -1) return;
    s.id = e.pointerId; input.any = true;
    const r = base.getBoundingClientRect();
    s.cx = r.left + r.width / 2; s.cy = r.top + r.height / 2;
    // Si el dedo cae lejos de la base, el centro se desplaza hacia el dedo.
    const dx = e.clientX - s.cx, dy = e.clientY - s.cy, d = Math.hypot(dx, dy);
    if (d > R * 1.25) { s.cx = e.clientX; s.cy = e.clientY; base.style.transform = `translate(${dx}px,${dy}px)`; }
    try { zone.setPointerCapture(e.pointerId); } catch (_) {}
    move(e); e.preventDefault();
  });
  function move(e) {
    if (e.pointerId !== s.id) return;
    let dx = (e.clientX - s.cx) / R, dy = (e.clientY - s.cy) / R;
    const d = Math.hypot(dx, dy);
    if (d > 1) { dx /= d; dy /= d; }
    s.x = dx; s.y = dy; setKnob();
  }
  function up(e) {
    if (e.pointerId !== s.id) return;
    s.id = -1; s.x = 0; s.y = 0; setKnob(); base.style.transform = '';
  }
  zone.addEventListener('pointermove', move);
  zone.addEventListener('pointerup', up);
  zone.addEventListener('pointercancel', up);

  function button(id, onDown, prop) {
    const el = document.getElementById(id);
    let pid = -1;
    el.addEventListener('pointerdown', (e) => {
      pid = e.pointerId; input[prop] = true; input.any = true; onDown(); el.classList.add('down');
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    const rel = (e) => { if (e.pointerId === pid) { pid = -1; input[prop] = false; el.classList.remove('down'); } };
    el.addEventListener('pointerup', rel); el.addEventListener('pointercancel', rel);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  button('btnJump', () => { input.jumpBuf = 0.14; }, 'tJump');
  button('btnSword', () => { input.swordBuf = 0.16; }, 'tSword');

  addEventListener('touchstart', () => { if (!input.touch) { input.touch = true; if (input.onTouchMode) input.onTouchMode(); } }, { passive: true });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
})();

function pollInput(dt) {
  const K = input.keys, s = input.stick;
  let mx = 0, my = 0;
  if (K.ArrowLeft || K.KeyA) mx -= 1;
  if (K.ArrowRight || K.KeyD) mx += 1;
  if (K.ArrowUp || K.KeyW) my -= 1;
  if (K.ArrowDown || K.KeyS) my += 1;
  if (s.id !== -1) {
    const dz = 0.24;
    if (Math.abs(s.x) > dz) mx = clamp(s.x * 1.5, -1, 1);
    if (Math.abs(s.y) > 0.5) my = s.y;
  }
  input.mx = mx; input.my = my;
  input.jump = !!(K.Space || K.ArrowUp || K.KeyW || K.KeyZ || K.KeyK || input.tJump);
  input.sword = !!(K.KeyX || K.KeyJ || input.tSword);
  input.jumpBuf = Math.max(0, input.jumpBuf - dt);
  input.swordBuf = Math.max(0, input.swordBuf - dt);
}
