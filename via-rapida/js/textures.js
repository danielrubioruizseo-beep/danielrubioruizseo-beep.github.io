// Texturas generadas por código (sin ficheros de imagen).
import * as THREE from '../vendor/three.min.js';
import { LANES, LANE_W, SHOULDER, ROAD_HALF } from './config.js';
import { mulberry32, tnoise, lerp, clamp } from './util.js';

function mk(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(canvas, o = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = o.wrapS || THREE.ClampToEdgeWrapping;
  t.wrapT = o.wrapT || THREE.ClampToEdgeWrapping;
  t.anisotropy = o.aniso || 1;
  if (o.nearest) { t.magFilter = THREE.NearestFilter; }
  return t;
}

export const ROAD_TEX_LEN = 24; // metros de calzada que cubre la textura

export function roadTexture(aniso) {
  const S = 1024, [c, g] = mk(S, S);
  const W = ROAD_HALF * 2, pxm = S / W, pym = S / ROAD_TEX_LEN;
  const img = g.createImageData(S, S), d = img.data, rng = mulberry32(11);
  const col = new Float32Array(S);
  for (let x = 0; x < S; x++) {
    const m = x / pxm; let v = 0;
    if (m < SHOULDER || m > W - SHOULDER) v -= 7;
    for (let l = 0; l < LANES; l++) {
      const cx = SHOULDER + (l + 0.5) * LANE_W;
      for (const o of [-0.85, 0.85]) v += 7 * Math.exp(-((m - cx - o) ** 2) / 0.16);
      v -= 5 * Math.exp(-((m - cx) ** 2) / 0.2);
      v -= 3 * Math.exp(-((m - cx - LANE_W / 2) ** 2) / 0.004);
    }
    col[x] = v;
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let v = 84 + col[x] + (tnoise(x / 64, y / 64, 16) - 0.5) * 16 + (tnoise(x / 8, y / 8, 128) - 0.5) * 8 + (rng() - 0.5) * 20;
      const r = rng(); if (r > 0.985) v += 30; else if (r < 0.012) v -= 22;
      const i = (y * S + x) * 4;
      d[i] = v; d[i + 1] = v; d[i + 2] = v + 3; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // grietas selladas
  g.strokeStyle = 'rgba(18,18,20,0.5)'; g.lineWidth = 2.2;
  for (let k = 0; k < 4; k++) {
    let x = rng() * S; g.beginPath(); g.moveTo(x, 0);
    const x0 = x;
    for (let y = 0; y <= S; y += 32) { x = y > S - 160 ? lerp(x, x0, 0.35) : x + (rng() - 0.5) * 26; g.lineTo(x, y); }
    g.stroke();
  }
  // marcas viales
  g.fillStyle = 'rgba(236,236,228,0.93)';
  const lw = 0.2 * pxm;
  g.fillRect(SHOULDER * pxm - lw / 2, 0, lw, S);
  g.fillRect((W - SHOULDER) * pxm - lw / 2, 0, lw, S);
  const dw = 0.15 * pxm;
  for (let l = 1; l < LANES; l++) {
    const x = (SHOULDER + l * LANE_W) * pxm - dw / 2;
    g.fillRect(x, 0, dw, 5 * pym); g.fillRect(x, 12 * pym, dw, 5 * pym);
  }
  // bandas sonoras del arcén
  for (let y = 0; y < S; y += 0.5 * pym) {
    for (const x of [(SHOULDER - 0.75) * pxm, (W - SHOULDER + 0.4) * pxm]) {
      g.fillStyle = 'rgba(15,15,16,0.45)'; g.fillRect(x, y, 0.35 * pxm, 0.16 * pym);
      g.fillStyle = 'rgba(150,150,150,0.25)'; g.fillRect(x, y + 0.16 * pym, 0.35 * pxm, 0.06 * pym);
    }
  }
  // desgaste
  for (let k = 0; k < 9000; k++) {
    g.fillStyle = `rgba(${50 + rng() * 20 | 0},${50 + rng() * 20 | 0},${54 + rng() * 20 | 0},0.5)`;
    g.fillRect(rng() * S, rng() * S, 1 + rng() * 2, 1 + rng() * 3);
  }
  return tex(c, { wrapT: THREE.RepeatWrapping, aniso });
}

export function groundTexture() {
  const S = 256, [c, g] = mk(S, S), img = g.createImageData(S, S), d = img.data, rng = mulberry32(5);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const v = 255 * clamp(0.66 + 0.2 * tnoise(x / 32, y / 32, 8) + 0.14 * tnoise(x / 6.4, y / 6.4, 40) + (rng() - 0.5) * 0.16, 0, 1);
    const i = (y * S + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return tex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, aniso: 4 });
}

export function railTexture() {
  const [c, g] = mk(128, 64);
  g.clearRect(0, 0, 128, 64);
  g.fillStyle = '#70777c'; g.fillRect(57, 20, 14, 44);
  g.fillStyle = '#5c6367'; g.fillRect(67, 20, 4, 44);
  const gr = g.createLinearGradient(0, 0, 0, 32);
  [[0, '#dfe4e7'], [0.2, '#aab1b6'], [0.38, '#7f878c'], [0.5, '#d2d8dc'], [0.68, '#8a9297'], [0.86, '#b9c0c5'], [1, '#6f767b']]
    .forEach(([s, col]) => gr.addColorStop(s, col));
  g.fillStyle = gr; g.fillRect(0, 2, 128, 30);
  g.fillStyle = '#4c5256'; g.beginPath(); g.arc(64, 17, 2.5, 0, 7); g.fill();
  return tex(c, { wrapS: THREE.RepeatWrapping, aniso: 4 });
}

function blobs(g, rng, cx, cy, rx, ry, n, r0, r1, cols) {
  for (let k = 0; k < n; k++) {
    const a = rng() * 6.283, dd = Math.sqrt(rng());
    g.fillStyle = cols[(rng() * cols.length) | 0];
    g.beginPath(); g.arc(cx + Math.cos(a) * dd * rx, cy + Math.sin(a) * dd * ry, lerp(r0, r1, rng()), 0, 6.283); g.fill();
  }
}

// Da a una copa pintada con manchas aspecto de follaje: grano de hoja, luz que viene de arriba
// y claros y sombras sueltos. El tronco (pardo) no se toca.
function foliage(c, seed) {
  const g = c.getContext('2d'), w = c.width, h = c.height, img = g.getImageData(0, 0, w, h), d = img.data, rng = mulberry32(seed);
  const cw = Math.ceil(w / 5) + 1, cells = new Float32Array(cw * (Math.ceil(h / 5) + 1));
  for (let i = 0; i < cells.length; i++) cells[i] = rng();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, r = d[i], gr = d[i + 1];
    if (d[i + 3] < 128 || (r > gr && r < 130)) continue;
    const n = cells[((y + (x >> 3 & 1) * 2) / 5 | 0) * cw + (x / 5 | 0)], f = rng();
    const k = (1.2 - 0.5 * y / h) * (0.84 + 0.3 * f) * (n > 0.82 ? 1.16 : n < 0.25 ? 0.86 : 1);
    d[i] = Math.min(255, r * k); d[i + 1] = Math.min(255, gr * k); d[i + 2] = Math.min(255, d[i + 2] * k);
  }
  g.putImageData(img, 0, 0);
}

export function treeTextures() {
  // se dibujan al doble de resolución: de cerca los bordes de las copas quedan limpios
  const out = {}, hi = (w, h) => { const [c, g] = mk(w * 2, h * 2); g.scale(2, 2); return [c, g]; };
  { // frondoso
    const [c, g] = hi(256, 256), rng = mulberry32(21);
    g.fillStyle = '#3d2c1e'; g.beginPath(); g.moveTo(118, 256); g.lineTo(123, 140); g.lineTo(134, 140); g.lineTo(140, 256); g.fill();
    g.fillStyle = '#5a4330'; g.fillRect(124, 150, 4, 106);
    blobs(g, rng, 128, 104, 104, 88, 170, 14, 26, ['#1c3516', '#203c18', '#18301a']);
    blobs(g, rng, 124, 96, 92, 76, 190, 8, 17, ['#2f5420', '#35591f', '#294a1c']);
    blobs(g, rng, 112, 80, 72, 56, 130, 4, 10, ['#557f2b', '#638f33', '#4a7426']);
    foliage(c, 41); out.leafy = tex(c);
  }
  { // palmera
    const [c, g] = hi(256, 256), rng = mulberry32(23);
    for (let k = 0; k < 26; k++) {
      const t = k / 26, t2 = (k + 1) / 26;
      const x = (u) => 116 + 26 * u * u, y = (u) => 256 - 166 * u;
      g.strokeStyle = k % 2 ? '#6b5236' : '#55402a'; g.lineWidth = lerp(15, 8, t); g.lineCap = 'butt';
      g.beginPath(); g.moveTo(x(t), y(t)); g.lineTo(x(t2), y(t2) - 1); g.stroke();
    }
    const cx = 142, cy = 88;
    for (let f = 0; f < 13; f++) {
      const a = lerp(-3.5, 0.36, f / 12) + (rng() - 0.5) * 0.12, L = 96 + rng() * 22;
      const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L * 0.55 + 34 + rng() * 18;
      const mx = cx + Math.cos(a) * L * 0.55, my = cy + Math.sin(a) * L * 0.5 - 30;
      const P = (t) => [(1 - t) * (1 - t) * cx + 2 * t * (1 - t) * mx + t * t * ex, (1 - t) * (1 - t) * cy + 2 * t * (1 - t) * my + t * t * ey];
      for (let k = 2; k <= 30; k++) {
        const t = k / 30, [x, y] = P(t), [xb, yb] = P(t - 0.03);
        const dx = x - xb, dy = y - yb, n = Math.hypot(dx, dy) || 1, len = 22 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 4;
        g.strokeStyle = ['#3f6d22', '#5c8f2e', '#2c4f1a', '#4d7d27'][(rng() * 4) | 0]; g.lineWidth = 2.4;
        for (const sgn of [-1, 1]) {
          g.beginPath(); g.moveTo(x, y);
          g.lineTo(x + (-dy / n) * len * sgn * 0.7 + (dx / n) * 6, y + (dx / n) * len * sgn * 0.7 + len * 0.55); g.stroke();
        }
      }
      g.strokeStyle = '#3a521c'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
    }
    g.fillStyle = '#3b2a17'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(cx - 6 + k * 5, cy + 6 + (k % 2) * 4, 5, 0, 7); g.fill(); }
    out.palm = tex(c);
  }
  { // arbusto
    const [c, g] = hi(128, 64), rng = mulberry32(24);
    blobs(g, rng, 64, 40, 56, 22, 70, 7, 13, ['#22381a', '#1c3016']);
    blobs(g, rng, 62, 34, 48, 18, 80, 4, 9, ['#3c5a24', '#44652a']);
    blobs(g, rng, 56, 28, 36, 12, 50, 2, 5, ['#648a36', '#587c30']);
    foliage(c, 42); out.bush = tex(c);
  }
  { // ciprés
    const [c, g] = hi(64, 256), rng = mulberry32(25);
    g.fillStyle = '#3a2a1c'; g.fillRect(29, 226, 6, 30);
    for (let y = 236; y > 8; y -= 3) {
      const f = (236 - y) / 228, hw = 4 + 18 * Math.pow(Math.sin(Math.PI * Math.pow(f, 0.62) * 0.96 + 0.06), 0.8);
      for (let k = 0; k < 5; k++) {
        const x = 32 + (rng() * 2 - 1) * hw;
        g.fillStyle = x < 30 ? ['#27472a', '#2f5330'][(rng() * 2) | 0] : ['#132a1a', '#193320'][(rng() * 2) | 0];
        g.beginPath(); g.arc(x, y, 3 + rng() * 3, 0, 7); g.fill();
      }
    }
    foliage(c, 43); out.cypress = tex(c);
  }
  { // pino piñonero
    const [c, g] = hi(256, 256), rng = mulberry32(26);
    g.strokeStyle = '#4a3423'; g.lineCap = 'round';
    g.lineWidth = 11; g.beginPath(); g.moveTo(126, 256); g.quadraticCurveTo(120, 170, 130, 96); g.stroke();
    g.lineWidth = 6;
    for (const [x, y] of [[66, 78], [100, 60], [160, 58], [196, 80]]) { g.beginPath(); g.moveTo(129, 118); g.quadraticCurveTo((129 + x) / 2, 100, x, y); g.stroke(); }
    blobs(g, rng, 128, 66, 112, 30, 150, 12, 20, ['#1a321c', '#1f3a1e', '#172c1a']);
    blobs(g, rng, 124, 58, 104, 24, 170, 7, 13, ['#2e5226', '#345a26', '#294a22']);
    blobs(g, rng, 112, 48, 84, 16, 110, 4, 8, ['#4f7a30', '#5a8734']);
    foliage(c, 44); out.upine = tex(c);
  }
  { // cerezo en flor
    const [c, g] = hi(256, 256), rng = mulberry32(27);
    g.strokeStyle = '#3a2a22'; g.lineCap = 'round';
    g.lineWidth = 12; g.beginPath(); g.moveTo(128, 256); g.lineTo(126, 150); g.stroke();
    g.lineWidth = 6;
    for (const [x, y] of [[60, 96], [96, 70], [164, 72], [200, 100]]) { g.beginPath(); g.moveTo(126, 168); g.quadraticCurveTo((126 + x) / 2, 130, x, y); g.stroke(); }
    blobs(g, rng, 128, 100, 106, 78, 170, 13, 24, ['#b5607c', '#c26b88', '#a85572']);
    blobs(g, rng, 124, 92, 94, 68, 200, 8, 16, ['#e08fa8', '#e89cb3', '#d67f9b']);
    blobs(g, rng, 114, 78, 74, 52, 150, 4, 9, ['#f7c6d4', '#fbdbe4', '#f2b3c6']);
    foliage(c, 45); out.cherry = tex(c);
  }
  { // abeto nevado
    const [c, g] = hi(128, 256), rng = mulberry32(28);
    g.fillStyle = '#33261b'; g.fillRect(60, 200, 9, 56);
    for (let t = 0; t < 11; t++) {
      const f = t / 10, y = 222 - f * 196, hw = 56 * (1 - f) + 5;
      for (let x = -hw; x <= hw; x += 5) {
        g.fillStyle = ['#1c3a2a', '#234632', '#16301f'][(rng() * 3) | 0];
        g.beginPath(); g.moveTo(64 + x * 0.25, y - 40); g.lineTo(64 + x - 7, y - 4 + rng() * 6); g.lineTo(64 + x + rng() * 6 - 3, y + 6 + rng() * 8); g.lineTo(64 + x + 7, y - 4); g.fill();
      }
      for (let x = -hw * 0.9; x <= hw * 0.9; x += 4) {
        g.fillStyle = rng() < 0.5 ? '#f4f7fb' : '#dfe7f0';
        g.beginPath(); g.ellipse(64 + x, y - 9 - rng() * 12, 5 + rng() * 4, 2.5 + rng() * 2.5, 0, 0, 7); g.fill();
      }
    }
    out.spine = tex(c);
  }
  return out;
}

// Carteles de las vallas publicitarias: uno por espacio de ADS.slots. Si el espacio tiene
// imagen del anunciante (img, proporción 2:1) se pinta encima en cuanto carga.
// Carteles de las vallas (2048 × 1024). Cada textura lleva userData.paint(img): pinta la imagen de una campaña
// (se recorta para llenar la proporción 2:1) o, con null, el cartel de reserva del espacio.
export function billboardTextures(slots) {
  return slots.map((ad) => {
    const W = 2048, H = 1024, [c, g] = mk(W, H), t = tex(c, { aniso: 8 });
    const blank = () => {
      g.globalAlpha = 1; g.fillStyle = ad.bg; g.fillRect(0, 0, W, H);
      g.fillStyle = ad.fg; g.fillRect(0, 744, W, 280);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'italic 900 240px system-ui, Arial, sans-serif'; g.fillText(ad.title, W / 2, 392, W - 170);
      g.fillStyle = ad.bg; g.font = '700 100px system-ui, Arial, sans-serif'; g.fillText(ad.sub, W / 2, 884, W - 170);
      g.fillStyle = ad.fg; g.globalAlpha = 0.85; g.font = '700 60px system-ui, Arial, sans-serif'; g.textAlign = 'left';
      g.fillText('PUBLICIDAD · ' + ad.id, 68, 92); g.globalAlpha = 1;
    };
    t.userData.paint = (im) => {
      if (!im) blank();
      else {
        const k = Math.max(W / im.width, H / im.height), w = im.width * k, h = im.height * k;
        g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
      }
      t.needsUpdate = true;
    };
    blank();
    return t;
  });
}

export function gantryTexture(text) {
  const [c, g] = mk(1024, 128);
  g.fillStyle = '#101216'; g.fillRect(0, 0, 1024, 128);
  for (let x = 0; x < 1024; x += 32) for (let y = 0; y < 128; y += 32) {
    if (x >= 192 && x < 832) continue;
    g.fillStyle = ((x + y) / 32) % 2 ? '#f2f2f2' : '#101216'; g.fillRect(x, y, 32, 32);
  }
  g.fillStyle = '#ffd23f'; g.font = 'italic 900 84px system-ui, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 512, 68, 600);
  return tex(c, { aniso: 4 });
}

// Señales de carretera. Cada señal tiene su lienzo y se redibuja cuando cambia de sitio (drawSign).
export function signTexture(w, h) { const [c] = mk(w, h); return tex(c, { aniso: 8 }); }
const SIGN_FONT = '"Helvetica Neue", Arial, system-ui, sans-serif';
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function panel(g, x, y, w, h, bg, fg) {
  g.fillStyle = fg; rrect(g, x, y, w, h, 20); g.fill();
  g.fillStyle = bg; rrect(g, x + 7, y + 7, w - 14, h - 14, 14); g.fill();
  // brillo suave de la lámina reflectante
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.14)');
  g.fillStyle = gr; rrect(g, x + 7, y + 7, w - 14, h - 14, 14); g.fill();
}
// cajetín con el nombre de la carretera; devuelve su ancho
function shield(g, x, y, h, id, bg, fg, align = 'left') {
  g.font = `700 ${Math.round(h * 0.68)}px ${SIGN_FONT}`;
  const w = Math.min(g.measureText(id).width, h * 5) + h * 0.6, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.fillStyle = fg; rrect(g, x0, y, w, h, h * 0.2); g.fill();
  g.fillStyle = bg; rrect(g, x0 + 3, y + 3, w - 6, h - 6, h * 0.16); g.fill();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(id, x0 + w / 2, y + h / 2 + 2, w - h * 0.4);
  return w;
}
function arrow(g, x, y, len, ang, fg) {
  g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = fg; g.fillStyle = fg; g.lineWidth = len * 0.17; g.lineCap = 'butt';
  g.beginPath(); g.moveTo(0, len / 2); g.lineTo(0, -len * 0.2); g.stroke();
  g.beginPath(); g.moveTo(0, -len / 2); g.lineTo(len * 0.32, -len * 0.08); g.lineTo(-len * 0.32, -len * 0.08); g.closePath(); g.fill();
  g.restore();
}
export function drawSign(t, d) {
  const c = t.image, g = c.getContext('2d'), W = c.width, H = c.height, bg = d.bg, fg = d.fg;
  g.clearRect(0, 0, W, H); g.fillStyle = '#1a1c20'; g.fillRect(0, 0, W, H);
  if (d.kind === 'city') {
    // entrada a la ciudad: carretera por la que se circula y nombre de la ciudad
    panel(g, 0, 0, W, H, bg, fg);
    const sw = shield(g, 28, 26, 78, d.id, bg, fg);
    g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `600 36px ${SIGN_FONT}`; g.fillText(d.name, 44 + sw, 67, W - 72 - sw);
    g.fillRect(28, 120, W - 56, 4);
    g.textAlign = 'center'; g.font = `700 104px ${SIGN_FONT}`; g.fillText(d.city, W / 2, 190, W - 56);
  } else if (d.kind === 'dist') {
    // distancias a las próximas ciudades
    panel(g, 0, 0, W, H, bg, fg);
    const n = d.rows.length, rh = (H - 36) / n, fs = Math.min(62, rh * 0.8);
    d.rows.forEach(([name, km], k) => {
      const y = 20 + rh * (k + 0.5);
      g.fillStyle = fg; g.textBaseline = 'middle'; g.font = `700 ${fs}px ${SIGN_FONT}`;
      g.textAlign = 'right'; g.fillText(km, W - 30, y); const kw = g.measureText(km).width;
      g.textAlign = 'left'; g.fillText(name, 30, y, W - 84 - kw);
    });
  } else if (d.kind === 'gore') {
    // panel de la isleta: cada ciudad con su flecha
    panel(g, 0, 0, W, H, bg, fg);
    g.fillStyle = fg; g.textBaseline = 'middle'; g.font = `700 80px ${SIGN_FONT}`;
    arrow(g, 62, 72, 84, -Math.PI / 2, fg); g.textAlign = 'left'; g.fillText(d.left, 120, 76, W - 150);
    g.fillRect(28, 126, W - 56, 4);
    arrow(g, W - 62, 188, 84, Math.PI / 2, fg); g.textAlign = 'right'; g.fillText(d.right, W - 120, 192, W - 150);
  } else {
    // pórtico de bifurcación: un panel sobre cada mitad de la calzada
    const pw = W * 0.485;
    [d.left, d.right].forEach((o, k) => {
      const x = k ? W - pw : 0, cx = x + pw / 2, dir = k ? 1 : -1;
      panel(g, x, 0, pw, H, bg, fg);
      const sw = shield(g, k ? x + 26 : x + pw - 26, 24, 74, o.id, bg, fg, k ? 'left' : 'right');
      if (d.dist) { g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = k ? 'left' : 'right'; g.font = `600 50px ${SIGN_FONT}`; g.fillText(d.dist, k ? x + 44 + sw : x + pw - 44 - sw, 63); }
      arrow(g, k ? x + pw - 66 : x + 66, d.dist ? 64 : 208, d.dist ? 92 : 150, d.dist ? dir * 0.72 : Math.PI, fg);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 124px ${SIGN_FONT}`;
      g.fillText(o.city, d.dist ? cx : cx - dir * 50, d.dist ? 208 : 216, pw - (d.dist ? 44 : 170));
    });
  }
  t.needsUpdate = true;
}

export function plateTexture() {
  const [c, g] = mk(128, 32);
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#1a3fa0'; g.fillRect(0, 0, 14, 32);
  g.fillStyle = '#111'; g.font = '700 22px system-ui, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('4821 VRD', 71, 17, 104);
  return tex(c);
}

export function glowTexture() {
  const [c, g] = mk(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return tex(c);
}

export function shadowTexture() {
  const W = 64, H = 128, [c, g] = mk(W, H), img = g.createImageData(W, H), d = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = Math.abs((x + 0.5) / W - 0.5) * 2, py = Math.abs((y + 0.5) / H - 0.5) * 2;
    const qx = Math.max(px - 0.42, 0) / 0.58, qy = Math.max(py - 0.6, 0) / 0.4;
    const a = clamp(1 - Math.hypot(qx, qy), 0, 1);
    const i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 255 * Math.min(1, a * 1.6) * 0.86;
  }
  g.putImageData(img, 0, 0);
  return tex(c);
}

export function rimTexture() {
  const [c, g] = mk(128, 128);
  g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, 128, 128);
  g.translate(64, 64);
  g.strokeStyle = '#c9cdd2'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 57, 0, 7); g.stroke();
  g.fillStyle = '#3a3d42'; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill();
  g.strokeStyle = '#d5d9de'; g.lineWidth = 9; g.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * 6.283;
    for (const o of [-0.16, 0.16]) { g.beginPath(); g.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); g.lineTo(Math.cos(a + o) * 54, Math.sin(a + o) * 54); g.stroke(); }
  }
  g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill();
  return tex(c);
}

export function doorsTexture() {
  const [c, g] = mk(256, 256);
  g.fillStyle = '#e6e8ea'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#8f969c'; g.lineWidth = 3; g.strokeRect(6, 6, 244, 226); g.beginPath(); g.moveTo(128, 6); g.lineTo(128, 232); g.stroke();
  g.fillStyle = '#7b8288';
  for (const x of [108, 148]) g.fillRect(x - 2, 20, 4, 200);
  for (const y of [40, 120, 200]) for (const x of [10, 238]) g.fillRect(x, y, 8, 16);
  g.fillStyle = '#1d4f91'; g.font = 'italic 900 26px system-ui, Arial, sans-serif'; g.textAlign = 'center';
  g.fillText('LOGÍSTICA', 66, 100, 100); g.fillText('NORTE', 190, 100, 100);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = (x / 32) % 2 ? '#c8102e' : '#f2f2f2'; g.fillRect(x, 236, 32, 20); }
  return tex(c, { aniso: 4 });
}

// Telón de fondo: canal R = capa lejana, canal G = ventanas encendidas.
export function backdropTextures() {
  const W = 2048, H = 256, base = Math.round(H * 0.73);
  const ridge = (rng, amp, k0, k1) => {
    const ph = [], am = [];
    for (let k = k0; k <= k1; k++) { ph.push(rng() * 6.283); am.push((rng() * 0.6 + 0.4) / Math.pow(k - k0 + 1, 0.95)); }
    return (x) => { let v = 0; for (let k = k0; k <= k1; k++) v += am[k - k0] * Math.sin((x / W) * 6.283 * k + ph[k - k0]); return v * amp; };
  };
  const [m, g] = mk(W, H), rng = mulberry32(41);
  const far = ridge(rng, 34, 3, 40), near = ridge(rng, 18, 5, 60);
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgb(255,0,0)'; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 2) g.lineTo(x, base - 78 - far(x) - Math.abs(far(x * 3.01)) * 0.35);
  g.lineTo(W, H); g.fill();
  g.fillStyle = 'rgb(0,0,0)'; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 2) g.lineTo(x, base - 30 - near(x));
  g.lineTo(W, H); g.fill();

  const [s, h] = mk(W, H), r2 = mulberry32(42);
  h.clearRect(0, 0, W, H);
  for (let pass = 0; pass < 2; pass++) {
    let x = 0;
    while (x < W) {
      const w = 12 + r2() * 30, bh = (pass ? 22 : 40) + Math.pow(r2(), 2.2) * (pass ? 80 : 150), top = base - bh;
      if (r2() < 0.86) {
        h.fillStyle = pass ? 'rgb(0,0,0)' : 'rgb(255,0,0)'; h.fillRect(x, top, w, H - top);
        h.fillStyle = pass ? 'rgb(0,255,0)' : 'rgb(255,150,0)';
        for (let wy = top + 4; wy < base - 2; wy += 5) for (let wx = x + 3; wx < x + w - 3; wx += 4) if (r2() < 0.3) h.fillRect(wx, wy, 2, 2);
      }
      x += w + (r2() < 0.2 ? r2() * 14 : 1);
    }
  }
  const o = { data: true, wrapS: THREE.RepeatWrapping };
  return { mountains: tex(m, o), skyline: tex(s, o) };
}

// Revestimiento de túnel: u recorre la sección (de zócalo a zócalo pasando por la bóveda),
// v avanza a lo largo (un ciclo = 16 m). Ya iluminado: se dibuja sin luces.
export function tunnelTexture() {
  const S = 256, [c, g] = mk(S, S), rng = mulberry32(51);
  const band = (u0, u1, col) => { g.fillStyle = col; g.fillRect(u0 * S, 0, (u1 - u0) * S + 1, S); g.fillRect((1 - u1) * S, 0, (u1 - u0) * S + 1, S); };
  band(0, 0.012, '#2a2a28'); band(0.012, 0.1, '#b9b4a2'); band(0.1, 0.108, '#2f6a4a'); band(0.108, 0.2, '#8a8678'); band(0.2, 0.5, '#5c5a54');
  for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${rng() < 0.5 ? '0,0,0' : '255,255,255'},${0.02 + rng() * 0.05})`; g.fillRect(rng() * S, rng() * S, 2 + rng() * 5, 2 + rng() * 9); }
  g.fillStyle = 'rgba(0,0,0,0.3)';
  for (let v = 0; v < S; v += 64) g.fillRect(0, v, S, 1.5);
  for (const u of [0.035, 0.065]) { g.fillRect(u * S, 0, 1, S); g.fillRect((1 - u) * S, 0, 1, S); }
  for (const u of [0.31, 0.69]) for (const v of [0.12, 0.62]) {
    const x = u * S, y = v * S, gr = g.createRadialGradient(x, y, 2, x, y, 78);
    gr.addColorStop(0, 'rgba(255,196,120,0.6)'); gr.addColorStop(0.4, 'rgba(255,170,90,0.2)'); gr.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = gr; g.fillRect(x - 80, y - 80, 160, 160);
  }
  for (const u of [0.31, 0.69]) for (const v of [0.12, 0.62]) { g.fillStyle = '#fff0cf'; g.fillRect(u * S - 5, v * S - 15, 10, 30); }
  return tex(c, { wrapT: THREE.RepeatWrapping, aniso: 4 });
}

// Cables de puente colgante: vano central (catenaria) y vano lateral, en blanco sobre transparente.
export function cableTextures() {
  const mkc = (side) => {
    const W = 1024, H = 256, [c, g] = mk(W, H);
    const y = (x) => side ? 8 + 240 * Math.pow(x / W, 1.25) : 8 + 226 * (1 - Math.pow(2 * x / W - 1, 2));
    g.strokeStyle = '#fff'; g.lineCap = 'butt';
    g.lineWidth = 2.2; g.beginPath();
    for (let x = 13; x < W; x += 26) { g.moveTo(x, y(x)); g.lineTo(x, H); }
    g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(0, y(0));
    for (let x = 8; x <= W; x += 8) g.lineTo(x, y(x));
    g.stroke();
    return tex(c, { aniso: 4 });
  };
  return { main: mkc(false), side: mkc(true) };
}

// ───────── Vehículos del jugador ─────────
// Llanta según estilo: 'five' (cinco radios dobles), 'steel' (tapacubos), 'multi', 'star', 'turbine', 'race' o 'bike'.
export function rimStyleTexture(style) {
  if (!style || style === 'five') return rimTexture();
  const [c, g] = mk(128, 128), TAU = Math.PI * 2;
  g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 128, 128);
  g.translate(64, 64); g.lineCap = 'round';
  const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  const disc = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
  const spokes = (n, w, r0, r1, col, tw = 0) => {
    g.strokeStyle = col; g.lineWidth = w;
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a + tw) * r1, Math.sin(a + tw) * r1); g.stroke(); }
  };
  if (style === 'steel') {
    disc(60, '#b9bdc2'); ring(57, 5, '#e3e6ea'); ring(44, 3, '#8d9197');
    g.fillStyle = '#17181b'; for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.beginPath(); g.arc(Math.cos(a) * 33, Math.sin(a) * 33, 5.5, 0, TAU); g.fill(); }
    disc(17, '#d9dce0'); disc(9, '#8d9197');
  } else if (style === 'multi') {
    ring(57, 9, '#cdd1d6'); disc(38, '#2b2e33'); spokes(14, 5, 8, 54, '#d8dce1'); disc(11, '#9aa0a6');
  } else if (style === 'star') {
    ring(57, 9, '#c4c8cd'); disc(36, '#33363b'); spokes(5, 17, 6, 52, '#d5d9de'); spokes(5, 4, 20, 52, '#7c8187'); disc(13, '#aeb3b9'); disc(5, '#2b2e33');
  } else if (style === 'turbine') {
    disc(60, '#c9cdd2'); ring(57, 5, '#eef0f3');
    spokes(7, 7, 20, 50, '#1a1c20', 0.5); disc(15, '#dfe2e6'); disc(6, '#70757c');
  } else if (style === 'race') {
    ring(58, 6, '#d5d9de'); disc(46, '#15171a'); spokes(10, 4, 10, 55, '#c9cdd2'); disc(15, '#2b2e33'); disc(9, '#e3e6ea');
  } else if (style === 'truck') {      // llanta de acero de camión: ventanas ovaladas y corona de tuercas
    disc(62, '#cfd3d8'); ring(59, 5, '#f0f2f4'); ring(46, 2, '#8d9197');
    g.fillStyle = '#15171a'; for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; g.beginPath(); g.ellipse(Math.cos(a) * 45, Math.sin(a) * 45, 8, 5.5, a + Math.PI / 2, 0, TAU); g.fill(); }
    disc(30, '#b9bdc2'); ring(30, 2, '#7c8187'); disc(15, '#8d9197'); disc(9, '#d9dce0');
  } else if (style === 'beadlock') {   // llanta todoterreno: aro de bloqueo atornillado y ocho radios gruesos
    ring(57, 11, '#e3e6ea'); disc(50, '#17181b'); spokes(8, 11, 10, 50, '#cdd1d6'); disc(18, '#aeb3b9'); disc(8, '#2b2e33');
    g.fillStyle = '#3a3d42'; for (let k = 0; k < 16; k++) { const a = ((k + 0.5) / 16) * TAU; g.beginPath(); g.arc(Math.cos(a) * 57, Math.sin(a) * 57, 2.6, 0, TAU); g.fill(); }
  } else {      // 'bike'
    ring(58, 7, '#d5d9de'); disc(48, '#101113');
    g.strokeStyle = '#c9cdd2'; g.lineWidth = 5;
    for (let k = 0; k < 3; k++) for (const o of [-0.2, 0.2]) { const a = (k / 3) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); g.lineTo(Math.cos(a + o) * 56, Math.sin(a + o) * 56); g.stroke(); }
    disc(11, '#9aa0a6');
  }
  return tex(c);
}

// Llamarada del turbo (se usa con mezcla aditiva): brillo máximo junto a la tobera, apagándose hacia la punta, con vetas.
export function flameTexture() {
  const W = 64, H = 256, [c, g] = mk(W, H), rng = mulberry32(77);
  const gr = g.createLinearGradient(0, H, 0, 0);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.12, '#f2f2f2'); gr.addColorStop(0.45, '#8a8a8a'); gr.addColorStop(0.8, '#2a2a2a'); gr.addColorStop(1, '#000000');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 46; k++) {
    const x = rng() * W, y0 = rng() * H * 0.8, len = 30 + rng() * 110;
    const s = g.createLinearGradient(0, H - y0, 0, H - y0 - len);
    const dark = rng() < 0.5; s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.4, dark ? 'rgba(0,0,0,0.38)' : 'rgba(255,255,255,0.3)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s; g.fillRect(x, H - y0 - len, 2 + rng() * 4, len);
  }
  return tex(c, { wrapS: THREE.RepeatWrapping });
}
