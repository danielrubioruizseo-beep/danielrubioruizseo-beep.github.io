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

export function treeTextures() {
  const out = {};
  { // frondoso
    const [c, g] = mk(256, 256), rng = mulberry32(21);
    g.fillStyle = '#3d2c1e'; g.beginPath(); g.moveTo(118, 256); g.lineTo(123, 140); g.lineTo(134, 140); g.lineTo(140, 256); g.fill();
    g.fillStyle = '#5a4330'; g.fillRect(124, 150, 4, 106);
    blobs(g, rng, 128, 104, 104, 88, 170, 14, 26, ['#1c3516', '#203c18', '#18301a']);
    blobs(g, rng, 124, 96, 92, 76, 190, 8, 17, ['#2f5420', '#35591f', '#294a1c']);
    blobs(g, rng, 112, 80, 72, 56, 130, 4, 10, ['#557f2b', '#638f33', '#4a7426']);
    out.leafy = tex(c);
  }
  { // pino
    const [c, g] = mk(128, 256), rng = mulberry32(22);
    g.fillStyle = '#3a2a1c'; g.fillRect(60, 196, 9, 60);
    for (let t = 0; t < 11; t++) {
      const f = t / 10, y = 222 - f * 196, hw = 56 * (1 - f) + 5;
      for (let x = -hw; x <= hw; x += 5) {
        const sh = x < -hw * 0.1 ? ['#2a4d2a', '#335a30'] : ['#152c1b', '#1b3620'];
        g.fillStyle = sh[(rng() * 2) | 0];
        g.beginPath(); g.moveTo(64 + x * 0.25, y - 40); g.lineTo(64 + x - 7, y - 4 + rng() * 6); g.lineTo(64 + x + rng() * 6 - 3, y + 6 + rng() * 8); g.lineTo(64 + x + 7, y - 4); g.fill();
      }
    }
    out.pine = tex(c);
  }
  { // palmera
    const [c, g] = mk(256, 256), rng = mulberry32(23);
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
    const [c, g] = mk(128, 64), rng = mulberry32(24);
    blobs(g, rng, 64, 40, 56, 22, 70, 7, 13, ['#22381a', '#1c3016']);
    blobs(g, rng, 62, 34, 48, 18, 80, 4, 9, ['#3c5a24', '#44652a']);
    blobs(g, rng, 56, 28, 36, 12, 50, 2, 5, ['#648a36', '#587c30']);
    out.bush = tex(c);
  }
  { // cactus
    const [c, g] = mk(128, 256);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    g.fillStyle = '#38603a';
    rr(50, 40, 28, 230, 14); rr(20, 96, 18, 74, 9); rr(20, 150, 44, 18, 9); rr(92, 64, 18, 70, 9); rr(66, 116, 44, 18, 9);
    g.strokeStyle = '#2a4a2e'; g.lineWidth = 2;
    for (const x of [58, 64, 70]) { g.beginPath(); g.moveTo(x, 48); g.lineTo(x, 256); g.stroke(); }
    g.strokeStyle = '#5d8a52'; g.beginPath(); g.moveTo(54, 52); g.lineTo(54, 256); g.moveTo(24, 102); g.lineTo(24, 160); g.moveTo(96, 70); g.lineTo(96, 126); g.stroke();
    out.cactus = tex(c);
  }
  return out;
}

export function buildingTextures() {
  const [c, g] = mk(128, 256), [e, h] = mk(128, 256), rng = mulberry32(31);
  g.fillStyle = '#b9bcc2'; g.fillRect(0, 0, 128, 256);
  h.fillStyle = '#000'; h.fillRect(0, 0, 128, 256);
  for (let r = 0; r < 15; r++) for (let q = 0; q < 6; q++) {
    const x = 7 + q * 20, y = 10 + r * 16, lit = rng() < 0.38;
    g.fillStyle = lit ? '#e8d9a8' : '#1d2632'; g.fillRect(x, y, 14, 10);
    if (lit) { h.fillStyle = ['#ffd27a', '#ffe9b8', '#cfe2ff'][(rng() * 3) | 0]; h.fillRect(x, y, 14, 10); }
  }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 128, 5);
  return { map: tex(c), emissive: tex(e) };
}

export function billboardTextures() {
  const ads = [
    ['#0d3b66', '#f4d35e', 'HOTEL MIRADOR', 'Vistas al mar · Salida 12'],
    ['#1b1b1e', '#ff5a36', 'NEUMÁTICOS VELOZ', 'Agarre total en cada curva'],
  ];
  return ads.map(([bg, fg, t1, t2]) => {
    const [c, g] = mk(512, 256);
    g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
    g.fillStyle = fg; g.fillRect(0, 196, 512, 60);
    g.font = 'italic 900 54px system-ui, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t1, 256, 96, 470);
    g.fillStyle = bg; g.font = '700 26px system-ui, Arial, sans-serif'; g.fillText(t2, 256, 227, 470);
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 250);
    return tex(c, { aniso: 4 });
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
