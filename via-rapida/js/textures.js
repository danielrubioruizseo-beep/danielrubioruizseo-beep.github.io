// Texturas generadas por código (sin ficheros de imagen).
import * as THREE from '../vendor/three.min.js';
import { LANES, LANE_W, SHOULDER, ROAD_HALF } from './config.js';
import { mulberry32, tnoise, lerp, clamp } from './util.js';
import { t as tl } from './i18n.js';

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

// race: calzada de circuito, sin líneas de carril y con pianos rojos y blancos en los arcenes
export function roadTexture(aniso, race = false) {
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
  if (race) {
    // pianos: bloques de 3 m, alternos a cada lado; por dentro, la línea blanca del borde de pista
    const kw = (SHOULDER - 0.45) * pxm, bl = 3 * pym;
    for (let k = 0; k * bl < S; k++) for (const [x, odd] of [[0.2 * pxm, 0], [(W - SHOULDER + 0.25) * pxm, 1]]) {
      g.fillStyle = (k + odd) % 2 ? 'rgba(232,232,226,0.95)' : 'rgba(200,36,34,0.95)'; g.fillRect(x, k * bl, kw, bl + 1);
    }
  } else for (let l = 1; l < LANES; l++) {
    const x = (SHOULDER + l * LANE_W) * pxm - dw / 2;
    g.fillRect(x, 0, dw, 5 * pym); g.fillRect(x, 12 * pym, dw, 5 * pym);
  }
  // bandas sonoras del arcén
  if (!race) for (let y = 0; y < S; y += 0.5 * pym) {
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

// Firmes sin asfaltar y de karting (config.js: SURF). Sin líneas de carril: el dibujo lo ponen las rodadas, la grava
// suelta de los bordes y, en el hielo, la nieve barrida.
//   dirt: grava y tierra compactada · clay: arcilla de óvalo, con el carril de goma oscura · ice: hielo pulido con nieve
//   suelta · snow: nieve pisada · kart: asfalto oscuro de kartódromo, con pianos anchos y la trazada marcada de goma
const SURF_PAL = {
  dirt: { base: [150, 118, 84], rut: [-26, -22, -18], edge: [26, 22, 12], speck: [60, -40], grain: 22 },
  clay: { base: [172, 100, 62], rut: [-44, -30, -22], edge: [22, 14, 6], speck: [30, -34], grain: 14 },
  ice: { base: [150, 186, 212], rut: [-40, -30, -12], edge: [92, 62, 40], speck: [50, -16], grain: 9 },
  snow: { base: [232, 236, 242], rut: [-30, -26, -18], edge: [14, 12, 8], speck: [14, -22], grain: 9 },
};
export function surfaceTexture(aniso, kind) {
  if (kind === 'kart') return kartTexture(aniso);
  const S = 1024, [c, g] = mk(S, S), P = SURF_PAL[kind] || SURF_PAL.dirt;
  const W = ROAD_HALF * 2, pxm = S / W, pym = S / ROAD_TEX_LEN;
  const img = g.createImageData(S, S), d = img.data, rng = mulberry32(kind.length * 37 + kind.charCodeAt(0));
  // perfil a lo ancho: dos rodadas por carril de paso (en el óvalo, un carril de goma ancho por dentro de la mitad) y bordes sueltos
  const rut = new Float32Array(S), edge = new Float32Array(S);
  for (let x = 0; x < S; x++) {
    const m = x / pxm - ROAD_HALF; let r = 0;
    if (kind === 'clay') r = Math.exp(-((m) ** 2) / 9) * 0.9;
    else for (const cx of [-3.1, -1.3, 1.3, 3.1]) r += Math.exp(-((m - cx) ** 2) / (kind === 'ice' ? 0.5 : 0.32));
    rut[x] = Math.min(1, r); edge[x] = clamp((Math.abs(m) - (ROAD_HALF - 1.9)) / 1.5, 0, 1);
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n1 = tnoise(x / 96, y / 96, 10) - 0.5, n2 = tnoise(x / 20, y / 20, 51) - 0.5, n3 = tnoise(x / 5, y / 5, 204) - 0.5;
      // las rodadas culebrean y se interrumpen; el borde suelto entra y sale
      const xr = clamp(Math.round(x + n1 * 30), 0, S - 1), r = rut[xr] * clamp(0.75 + n2 * 1.4, 0, 1), e = clamp(edge[x] + n1 * 0.9 * edge[x] + n2 * 0.25, 0, 1);
      const v = n1 * P.grain * 1.6 + n2 * P.grain + n3 * P.grain * 0.7 + (rng() - 0.5) * P.grain;
      const i = (y * S + x) * 4;
      for (let q = 0; q < 3; q++) d[i + q] = P.base[q] + v + P.rut[q] * r + P.edge[q] * e;
      const k = rng(); if (k > 0.99) { d[i] += P.speck[0]; d[i + 1] += P.speck[0]; d[i + 2] += P.speck[0]; } else if (k < 0.012) { d[i] += P.speck[1]; d[i + 1] += P.speck[1]; d[i + 2] += P.speck[1]; }
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  if (kind === 'dirt') {
    // piedras sueltas, más hacia los bordes, y alguna roderas de agua seca
    for (let k = 0; k < 520; k++) {
      const m = (rng() < 0.6 ? (rng() < 0.5 ? rng() * 2.2 : W - rng() * 2.2) : rng() * W), x = m * pxm, y = rng() * S, r = 1.5 + rng() * 3.5, t = 120 + rng() * 70 | 0;
      g.fillStyle = 'rgba(40,30,22,0.35)'; g.beginPath(); g.ellipse(x + 1.5, y + 2, r, r * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = `rgb(${t + 14},${t + 6},${t - 8})`; g.beginPath(); g.ellipse(x, y, r, r * 0.75, rng() * 3, 0, 7); g.fill();
    }
  } else if (kind === 'clay') {
    // marcas de derrape: arcos largos y oscuros que cruzan el carril
    g.lineCap = 'round';
    for (let k = 0; k < 26; k++) {
      const x = (3 + rng() * 8) * pxm, y = rng() * S, len = (5 + rng() * 9) * pym, dx = (rng() - 0.5) * 2.4 * pxm;
      g.strokeStyle = `rgba(52,26,16,${0.1 + rng() * 0.16})`; g.lineWidth = (0.2 + rng() * 0.25) * pxm;
      for (const oy of [0, -S, S]) { g.beginPath(); g.moveTo(x, y + oy); g.quadraticCurveTo(x + dx, y + oy + len / 2, x + dx * 0.4, y + oy + len); g.stroke(); }
    }
    // terrones claros en el exterior
    for (let k = 0; k < 900; k++) { const sd = rng() < 0.5, x = (sd ? rng() * 2.4 : W - rng() * 2.4) * pxm; g.fillStyle = `rgba(214,150,104,${0.35 + rng() * 0.4})`; g.fillRect(x, rng() * S, 2 + rng() * 5, 2 + rng() * 4); }
  } else {
    // hielo y nieve: nieve barrida en vetas a lo largo, grietas finas en el hielo y cuchilladas de los clavos
    for (let k = 0; k < (kind === 'ice' ? 70 : 30); k++) {
      const x = rng() * S, y = rng() * S, w = (0.15 + rng() * 0.7) * pxm, len = (3 + rng() * 10) * pym;
      const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, 'rgba(250,252,255,0)'); gr.addColorStop(0.5, `rgba(250,252,255,${kind === 'ice' ? 0.5 : 0.35})`); gr.addColorStop(1, 'rgba(250,252,255,0)');
      g.fillStyle = gr; for (const oy of [0, -S, S]) g.fillRect(x - w, y + oy, w * 2, len);
    }
    if (kind === 'ice') {
      g.lineWidth = 1.2;
      for (let k = 0; k < 16; k++) {
        let x = rng() * S, y = rng() * S; g.strokeStyle = `rgba(240,248,255,${0.35 + rng() * 0.3})`; g.beginPath(); g.moveTo(x, y);
        for (let q = 0; q < 6; q++) { x += (rng() - 0.5) * 90; y += (rng() - 0.5) * 70; g.lineTo(x, y); }
        g.stroke();
      }
      g.strokeStyle = 'rgba(70,104,130,0.28)'; g.lineWidth = 1;
      for (let k = 0; k < 900; k++) { const x = ([-3.1, -1.3, 1.3, 3.1][k & 3] + ROAD_HALF + (rng() - 0.5) * 0.9) * pxm, y = rng() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - 0.5) * 5, y + 6 + rng() * 16); g.stroke(); }
    }
  }
  return tex(c, { wrapT: THREE.RepeatWrapping, aniso });
}
// Asfalto de kartódromo: oscuro y fino, pianos anchos azules y amarillos, línea blanca y la trazada negra de goma
function kartTexture(aniso) {
  const S = 1024, [c, g] = mk(S, S);
  const W = ROAD_HALF * 2, pxm = S / W, pym = S / ROAD_TEX_LEN;
  const img = g.createImageData(S, S), d = img.data, rng = mulberry32(73);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const m = x / pxm - ROAD_HALF, groove = Math.exp(-(m * m) / 5) * (0.6 + 0.4 * tnoise(x / 40, y / 90, 12));
    const v = 62 + (tnoise(x / 64, y / 64, 16) - 0.5) * 12 + (tnoise(x / 6, y / 6, 170) - 0.5) * 7 + (rng() - 0.5) * 16 - groove * 20;
    const i = (y * S + x) * 4; d[i] = v; d[i + 1] = v; d[i + 2] = v + 4; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // pianos de 1,5 m de ancho en bloques de 2 m; por fuera, franja verde de escapatoria pintada
  const kw = 1.5 * pxm, bl = 2 * pym, off = 0.5 * pxm;
  for (const x of [0, S - off]) { g.fillStyle = 'rgba(46,120,70,0.95)'; g.fillRect(x, 0, off, S); }
  for (let k = 0; k * bl < S; k++) for (const [x, odd] of [[off, 0], [S - off - kw, 1]]) {
    g.fillStyle = (k + odd) % 2 ? 'rgba(244,206,40,0.96)' : 'rgba(28,84,170,0.96)'; g.fillRect(x, k * bl, kw, bl + 1);
  }
  g.fillStyle = 'rgba(240,240,234,0.95)';
  for (const x of [off + kw, S - off - kw - 0.12 * pxm]) g.fillRect(x, 0, 0.12 * pxm, S);
  // goma: churretones a lo largo
  for (let k = 0; k < 60; k++) {
    const x = (ROAD_HALF + (rng() - 0.5) * 6) * pxm, y = rng() * S, len = (4 + rng() * 12) * pym;
    g.fillStyle = `rgba(12,12,14,${0.08 + rng() * 0.14})`; for (const oy of [0, -S, S]) g.fillRect(x, y + oy, (0.15 + rng() * 0.3) * pxm, len);
  }
  for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(${40 + rng() * 20 | 0},${40 + rng() * 20 | 0},${44 + rng() * 20 | 0},0.5)`; g.fillRect(rng() * S, rng() * S, 1 + rng() * 2, 1 + rng() * 3); }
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

// Protecciones de las pistas sin asfaltar y de karting, en lugar del quitamiedos (config.js: SURF.rail): una pieza de 4 m
//   snow: talud de nieve apartada · berm: caballón de tierra con balas de paja · wall: muro de hormigón con franja roja
//   tyres: fila de neumáticos pintados
export function barrierTexture(kind) {
  const [c, g] = mk(128, 64), rng = mulberry32(kind.length * 91 + kind.charCodeAt(1));
  g.clearRect(0, 0, 128, 64);
  if (kind === 'tyres') {
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
      const x = k * 32 + (r ? 0 : 16), y = r ? 34 : 6, w = 30, h = 28, col = (k + r) % 2 ? '#e9e9e4' : '#c8281e';
      for (const dx of [0, -128, 128]) {
        g.fillStyle = '#141416'; rr(g, x + dx + 1, y, w, h, 7); g.fill();
        g.fillStyle = col; rr(g, x + dx + 3, y + 3, w - 4, h - 12, 5); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + dx + 5, y + 12, w - 8, 3);
      }
    }
  } else if (kind === 'wall') {
    g.fillStyle = '#b9b7b0'; g.fillRect(0, 6, 128, 58);
    g.fillStyle = '#c8281e'; g.fillRect(0, 6, 128, 9);
    g.fillStyle = '#e9e9e4'; g.fillRect(0, 15, 128, 3);
    g.fillStyle = 'rgba(60,56,50,0.5)'; g.fillRect(126, 6, 2, 58);
    for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(${90 + rng() * 40 | 0},${70 + rng() * 30 | 0},${50 + rng() * 20 | 0},${0.1 + rng() * 0.25})`; g.fillRect(rng() * 128, 30 + rng() * 34, 2 + rng() * 14, 1 + rng() * 3); }
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(20,20,22,0.35)'; g.fillRect(rng() * 110, 24 + rng() * 30, 8 + rng() * 22, 1.5); }
  } else {
    // talud de perfil irregular (la textura se repite: empieza y acaba a la misma altura)
    const snow = kind === 'snow', top = (x) => (snow ? 10 : 20) + 7 * Math.sin(x / 128 * 6.283) + 4 * Math.sin(x / 128 * 6.283 * 3 + 1.3);
    for (let x = 0; x < 128; x++) {
      const t = top(x), gr = g.createLinearGradient(0, t, 0, 64);
      if (snow) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#e4ebf3'); gr.addColorStop(1, '#b8c6d6'); } else { gr.addColorStop(0, '#9a7a52'); gr.addColorStop(0.5, '#7e6040'); gr.addColorStop(1, '#5c452e'); }
      g.fillStyle = gr; g.fillRect(x, t, 1, 64 - t);
    }
    for (let k = 0; k < 160; k++) { const x = rng() * 128, y = top(x) + 3 + rng() * 40; g.fillStyle = snow ? `rgba(150,170,196,${0.12 + rng() * 0.2})` : `rgba(${50 + rng() * 60 | 0},${36 + rng() * 40 | 0},${20 + rng() * 26 | 0},0.5)`; g.fillRect(x, y, 1 + rng() * 5, 1 + rng() * 2); }
    if (!snow) {
      // bala de paja apoyada en el caballón y unas matas arriba
      g.fillStyle = '#d9b860'; g.fillRect(70, 30, 46, 34); g.fillStyle = '#c29a44'; for (let y = 34; y < 64; y += 5) g.fillRect(70, y, 46, 1.5);
      g.fillStyle = '#7a5a2a'; g.fillRect(84, 30, 3, 34); g.fillRect(100, 30, 3, 34);
      g.strokeStyle = '#6e7a38'; g.lineWidth = 1.5; for (let k = 0; k < 26; k++) { const x = rng() * 66; g.beginPath(); g.moveTo(x, top(x) + 2); g.lineTo(x + (rng() - 0.5) * 6, top(x) - 3 - rng() * 6); g.stroke(); }
    }
  }
  return tex(c, { wrapS: THREE.RepeatWrapping, aniso: 4 });
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// ───────── Árboles y arbustos ─────────
// Cada especie se pinta en un lienzo por capas, del fondo en sombra al frente con luz: ramas que se ven por los
// huecos, y masas de follaje hechas de ramilletes de hojas (más claras arriba, más oscuras por debajo y por
// dentro). La luz pintada viene sólo de arriba: la del sol la pone el sombreador según por dónde llegue.
const TAU = Math.PI * 2;
const rgb3 = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
// n tonos, de sombra a luz, entre los colores dados
function ramp(stops, n = 16) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const f = (i / (n - 1)) * (stops.length - 1), k = Math.min(stops.length - 2, f | 0), a = rgb3(stops[k]), b = rgb3(stops[k + 1]);
    out.push(`rgb(${[0, 1, 2].map((q) => Math.round(lerp(a[q], b[q], f - k))).join(',')})`);
  }
  return out;
}
// Formas de hoja (el color ya está puesto): r es un azar propio de cada hoja
const LEAF = {
  broad: (s) => (g, x, y, r, rng) => { g.beginPath(); g.ellipse(x, y, s * (0.8 + 0.5 * r), s * (0.4 + 0.22 * r), rng() * TAU, 0, TAU); g.fill(); },
  petal: (s) => (g, x, y, r) => { g.beginPath(); g.arc(x, y, s * (0.6 + 0.6 * r), 0, TAU); g.fill(); },
  // penacho de agujas que salen de un punto
  needle: (s, lw = 1.7) => (g, x, y, r, rng) => {
    g.lineWidth = lw; g.lineCap = 'round'; g.beginPath();
    for (let k = 0, a0 = rng() * TAU; k < 8; k++) { const a = a0 + k * 0.8 + rng() * 0.4, l = s * (0.55 + 0.6 * rng()); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
    g.stroke();
  },
  // ramillo de ciprés: escamas que apuntan hacia arriba
  spray: (s) => (g, x, y, r, rng) => {
    g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath();
    for (let k = 0; k < 3; k++) { const dx = (rng() - 0.5) * s * 0.9; g.moveTo(x + dx * 0.3, y); g.lineTo(x + dx, y - s * (0.6 + 0.7 * rng())); }
    g.stroke();
  },
};
// Ramilletes: K tonos × V variantes, cada uno en su lienzo de 2R px con n hojas (las de arriba, más claras).
// Se guardan seguidos: índice = tono · V + variante.
function sprigs(rng, cols, R, n, leaf, K = 6, V = 4) {
  const out = [], top = cols.length - 1;
  for (let k = 0; k < K; k++) for (let v = 0; v < V; v++) {
    const [c, g] = mk(R * 2, R * 2), L = [];
    for (let q = 0; q < n; q++) {
      const a = rng() * TAU, d = Math.sqrt(rng()) * R * 0.74, x = R + Math.cos(a) * d, y = R + Math.sin(a) * d * 0.86;
      L.push([x, y, clamp(Math.round((k / (K - 1)) * (top - 5) + 2.5 - ((y - R) / R) * 2.8 + (rng() - 0.5) * 3.4), 0, top), rng()]);
    }
    L.sort((p, q) => p[2] - q[2]);
    for (const [x, y, ci, r] of L) { g.fillStyle = g.strokeStyle = cols[ci]; leaf(g, x, y, r, rng); }
    out.push(c);
  }
  out.K = K; out.V = V; out.R = R;
  return out;
}
// Pone un ramillete del tono light (0 sombra … 1 luz) centrado en (x, y). Sin giros ni escalas: copiar píxel a
// píxel es lo más rápido y la variedad la dan las variantes
function stamp(g, rng, S, x, y, light) {
  const k = clamp(Math.round(light * (S.K - 1)), 0, S.K - 1);
  g.drawImage(S[k * S.V + ((rng() * S.V) | 0)], Math.round(x - S.R), Math.round(y - S.R));
}
// Masa de follaje dentro de una elipse: de lo (por debajo y por dentro) a hi (arriba); primero lo oscuro
function bough(g, rng, S, cx, cy, rx, ry, n, lo, hi) {
  const L = [];
  for (let q = 0; q < n; q++) {
    const a = rng() * TAU, d = Math.pow(rng(), 0.62), x = cx + Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry;
    L.push([x, y, lerp(lo, hi, clamp(0.5 - (0.6 * (y - cy)) / ry + (rng() - 0.5) * 0.36, 0, 1))]);
  }
  L.sort((p, q) => p[2] - q[2]);
  for (const [x, y, l] of L) stamp(g, rng, S, x, y, l);
}
// Ramas: cada una se curva un poco y se divide en dos o tres más finas. Llena segs con
// [x0, y0, cx, cy, x1, y1, grosor, nivel] y tips con las puntas [x, y, nivel]
function grow(rng, x, y, a, len, w, lvl, o, segs, tips) {
  const up = -Math.PI / 2, a1 = clamp(a + (rng() - 0.5) * o.bend, up - o.max, up + o.max);
  const cx = x + Math.cos(a) * len * 0.5, cy = y + Math.sin(a) * len * 0.5, x1 = cx + Math.cos(a1) * len * 0.5, y1 = cy + Math.sin(a1) * len * 0.5;
  segs.push([x, y, cx, cy, x1, y1, w, lvl]);
  if (lvl >= o.lvl - 1) tips.push([lvl >= o.lvl ? x1 : cx, lvl >= o.lvl ? y1 : cy, lvl]);
  if (lvl >= o.lvl) return;
  const n = rng() < o.three ? 3 : 2;
  for (let k = 0; k < n; k++) grow(rng, x1, y1, a1 + (k / (n - 1) - 0.5) * 2 * o.spread * (0.65 + 0.7 * rng()), len * o.shrink * (0.8 + 0.35 * rng()), w * (n === 3 ? 0.6 : 0.7), lvl + 1, o, segs, tips);
}
// Dibuja las ramas con volumen: trazo oscuro y, por dentro, otro más claro y estrecho
function limbs(g, segs, dark, light, min = 0, max = 99) {
  g.lineCap = 'round';
  for (const pass of [0, 1]) for (const [x0, y0, cx, cy, x1, y1, w, lvl] of segs) {
    if (lvl < min || lvl > max || (pass && w < 4)) continue;
    g.strokeStyle = pass ? light : dark; g.lineWidth = pass ? w * 0.42 : Math.max(1.6, w);
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
  }
}
// Tronco de y0 (pie, algo ensanchado) a y1, con su corteza y sombreado de cilindro; bajo la copa queda en sombra
function trunk(g, rng, x, y0, y1, w0, w1, base, bark, flare = 0.35) {
  const hw = (y) => { const t = (y0 - y) / (y0 - y1); return lerp(w0, w1, t) / 2 + w0 * flare * Math.pow(1 - Math.min(1, t * 7), 2); };
  g.save(); g.beginPath(); g.moveTo(x - hw(y0), y0);
  for (let y = y0; y > y1; y -= 10) g.lineTo(x - hw(y), y);
  g.lineTo(x - hw(y1), y1); g.lineTo(x + hw(y1), y1);
  for (let y = y1; y < y0; y += 10) g.lineTo(x + hw(y), y);
  g.lineTo(x + hw(y0), y0); g.closePath(); g.fillStyle = base; g.fill(); g.clip();
  bark(g, rng, x, y0, y1, w0);
  const gr = g.createLinearGradient(x - w0 * 0.62, 0, x + w0 * 0.62, 0);
  [[0, 0.62], [0.28, 0.1], [0.5, 0], [0.72, 0.1], [1, 0.62]].forEach(([s, a]) => gr.addColorStop(s, `rgba(0,0,0,${a})`));
  g.fillStyle = gr; g.fillRect(x - w0 * 2, y1, w0 * 4, y0 - y1);
  const gv = g.createLinearGradient(0, y1, 0, lerp(y1, y0, 0.55)); gv.addColorStop(0, 'rgba(0,0,0,0.5)'); gv.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gv; g.fillRect(x - w0 * 2, y1, w0 * 4, y0 - y1);
  g.restore();
}
// Cortezas: grietas verticales, placas de pino, manchas de plátano de sombra y bandas de cerezo
const BARK = {
  fissure: (dark, light) => (g, rng, x, y0, y1, w) => {
    g.lineCap = 'round';
    for (let k = 0; k < (y0 - y1) * 0.35; k++) {
      const bx = x + (rng() - 0.5) * w * 1.3, by = lerp(y1, y0, rng()), l = 12 + rng() * 34;
      g.strokeStyle = rng() < 0.62 ? dark : light; g.lineWidth = 1 + rng() * 2.2;
      g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + (rng() - 0.5) * 6, by + l / 2, bx + (rng() - 0.5) * 4, by + l); g.stroke();
    }
  },
  mottle: (cols) => (g, rng, x, y0, y1, w) => {
    for (let k = 0; k < (y0 - y1) * 0.22; k++) {
      g.fillStyle = cols[(rng() * cols.length) | 0];
      g.beginPath(); g.ellipse(x + (rng() - 0.5) * w * 1.2, lerp(y1, y0, rng()), 3 + rng() * 8, 6 + rng() * 16, (rng() - 0.5) * 0.5, 0, TAU); g.fill();
    }
  },
  bands: (dark, light) => (g, rng, x, y0, y1, w) => {
    g.lineCap = 'round';
    for (let k = 0; k < (y0 - y1) * 0.3; k++) {
      const bx = x + (rng() - 0.5) * w, by = lerp(y1, y0, rng()), l = 5 + rng() * 16;
      g.strokeStyle = rng() < 0.5 ? dark : light; g.lineWidth = 1.2 + rng() * 1.6;
      g.beginPath(); g.moveTo(bx - l / 2, by); g.lineTo(bx + l / 2, by + (rng() - 0.5) * 2); g.stroke();
    }
  },
};
// Lienzo → textura de datos. El color medio de cada zona se extiende a los píxeles transparentes para que, al
// filtrar y en los mipmaps, las hojas no arrastren un cerco negro. También invierte las filas (v = 0 en el pie).
function leafTex(c) {
  const w = c.width, h = c.height, g = c.getContext('2d');
  g.clearRect(0, 0, w, 2); g.clearRect(0, 0, 2, h); g.clearRect(w - 2, 0, 2, h);      // nada toca el borde (salvo el pie)
  const src = g.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4);
  const B = 32, bw = Math.ceil(w / B), bh = Math.ceil(h / B), acc = new Float32Array(bw * bh * 4), avg = new Float32Array(bw * bh * 3);
  for (let y = 0; y < h; y++) for (let x = 0, i = y * w * 4, k0 = ((y / B) | 0) * bw; x < w; x++, i += 4) {
    if (src[i + 3] < 200) continue;
    const k = (k0 + ((x / B) | 0)) * 4; acc[k] += src[i]; acc[k + 1] += src[i + 1]; acc[k + 2] += src[i + 2]; acc[k + 3]++;
  }
  let tr = 0, tg = 0, tb = 0, tn = 0;
  for (let k = 0; k < bw * bh; k++) { tr += acc[k * 4]; tg += acc[k * 4 + 1]; tb += acc[k * 4 + 2]; tn += acc[k * 4 + 3]; }
  tn = tn || 1;
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    // media de la zona y de sus vecinas; donde no hay nada, la media de todo el árbol
    let r = 0, gg = 0, b = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = bx + dx, y = by + dy; if (x < 0 || y < 0 || x >= bw || y >= bh) continue;
      const k = (y * bw + x) * 4, m = dx || dy ? 0.25 : 1; r += acc[k] * m; gg += acc[k + 1] * m; b += acc[k + 2] * m; n += acc[k + 3] * m;
    }
    const k = (by * bw + bx) * 3;
    if (n > 8) { avg[k] = r / n; avg[k + 1] = gg / n; avg[k + 2] = b / n; } else { avg[k] = tr / tn; avg[k + 1] = tg / tn; avg[k + 2] = tb / tn; }
  }
  for (let y = 0; y < h; y++) for (let x = 0, i = y * w * 4, o = (h - 1 - y) * w * 4, k0 = ((y / B) | 0) * bw; x < w; x++, i += 4, o += 4) {
    const a = src[i + 3];
    if (a > 200) { out[o] = src[i]; out[o + 1] = src[i + 1]; out[o + 2] = src[i + 2]; out[o + 3] = a; continue; }
    const k = (k0 + ((x / B) | 0)) * 3, f = a / 200;
    out[o] = avg[k] + (src[i] - avg[k]) * f; out[o + 1] = avg[k + 1] + (src[i + 1] - avg[k + 1]) * f; out[o + 2] = avg[k + 2] + (src[i + 2] - avg[k + 2]) * f; out[o + 3] = a;
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
// Copa de un árbol de hoja ancha a partir de sus ramas: masas de follaje en las puntas, en tres capas (fondo
// en sombra, medio y frente con luz) con las ramas entre ellas; las de arriba reciben más luz que las de abajo
function crown(g, rng, S, segs, tips, o) {
  let top = 1e9, bot = -1e9;
  for (const t of tips) { top = Math.min(top, t[1]); bot = Math.max(bot, t[1]); }
  const B = tips.map(([x, y]) => ({ x: x + (rng() - 0.5) * o.jit, y: y - o.lift + (rng() - 0.5) * o.jit, rx: lerp(o.rx[0], o.rx[1], rng()), ry: lerp(o.ry[0], o.ry[1], rng()), z: rng() }));
  const hl = (b) => lerp(1.1, 0.66, clamp((b.y - top) / (bot - top + 1), 0, 1));
  const layer = (z0, z1, lo, hi) => { for (const b of B) if (b.z >= z0 && b.z < z1) bough(g, rng, S, b.x, b.y, b.rx, b.ry, o.n, lo * hl(b), hi * hl(b)); };
  for (const [x, y, rx, ry, n] of o.core) bough(g, rng, S, x, y, rx, ry, n, 0, 0.26);
  layer(0, 0.3, 0, 0.36);
  limbs(g, segs, o.dark, o.light, 1);
  layer(0.3, 0.62, 0.1, 0.66);
  limbs(g, segs.filter(() => rng() < o.twig), o.dark, o.light, 2);
  layer(0.62, 1.01, 0.3, 1.0);
}

export function treeTextures() {
  const out = {};
  { // frondoso: plátano de sombra, de copa ancha y tronco moteado
    const W = 1024, [c, g] = mk(W, W), rng = mulberry32(21), segs = [], tips = [];
    const S = sprigs(rng, ramp([0x0b160c, 0x152811, 0x223e16, 0x34571d, 0x4a7025, 0x668d30, 0x8cae47]), 34, 40, LEAF.broad(7.5));
    const O = { bend: 0.6, max: 1.3, lvl: 4, three: 0.36, spread: 0.5, shrink: 0.72 };
    for (const [a, len, w, y] of [[-2.5, 180, 19, 700], [-2.02, 215, 24, 672], [-1.6, 225, 28, 640], [-1.12, 215, 24, 664], [-0.66, 180, 19, 694]]) grow(rng, 512 + (a + 1.57) * 7, y, a + (rng() - 0.5) * 0.2, len * (0.9 + 0.2 * rng()), w, 1, O, segs, tips);
    for (const t of tips) { t[0] = clamp(t[0], 104, W - 104); t[1] = Math.max(t[1], 92); }
    crown(g, rng, S, segs, tips, { jit: 30, lift: 12, rx: [52, 88], ry: [38, 58], n: 11, dark: '#30271d', light: '#6c614d', twig: 0.3,
      core: [[512, 430, 230, 150, 60], [512, 280, 190, 100, 34]] });
    trunk(g, rng, 512, W, 632, 46, 30, '#77705c', BARK.mottle(['#a39a7c', '#8f8a6e', '#5e5a48', '#b7ae90', '#6c6a55']));
    out.leafy = leafTex(c);
  }
  { // palmera datilera: tronco recto con las cicatrices de las hojas viejas y penacho de hojas que se arquean y cuelgan
    const W = 1024, [c, g] = mk(W, W), rng = mulberry32(23), X = 512, HY = 330;
    const green = ramp([0x111f0d, 0x1b3012, 0x284617, 0x3a5d1e, 0x4f7527, 0x688c32, 0x86a643], 12), dry = ramp([0x3d3019, 0x6e5830, 0x9a8148, 0xbfa868], 6);
    const frond = (a, L, droop, cols, tone, wide) => {
      // raquis: sale del corazón con ángulo a y se vence por el peso; folíolos a los dos lados, con la punta caída
      const P = (t) => [X + Math.cos(a) * L * t, HY + Math.sin(a) * L * t + droop * L * t * t], n = Math.round(L / 5.2), dir = Math.cos(a) >= 0 ? 1 : -1;
      // (cada folíolo es una lámina que se afila: junto al raquis se tocan y la hoja es maciza, y solo se separan hacia la punta)
      for (const sd of [1, -1]) for (const odd of [0, 1]) {
        g.fillStyle = cols[clamp(tone + (sd * dir < 0 ? 3 : -1) - odd, 0, cols.length - 1)]; g.beginPath();
        for (let k = 2 + odd; k <= n; k += 2) {
          const t = k / n, [x, y] = P(t), [xb, yb] = P(t - 0.02), m = Math.hypot(x - xb, y - yb) || 1, tx = (x - xb) / m, ty = (y - yb) / m;
          const len = wide * (Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.92 + 0.1) * (0.82 + 0.36 * rng());
          const ax = tx * 0.56 - ty * sd * 0.83, ay = ty * 0.56 + tx * sd * 0.83, ex = x + ax * len, ey = y + ay * len + len * 0.3;
          g.moveTo(x - tx * 3.4, y - ty * 3.4); g.quadraticCurveTo(x + ax * len * 0.6 - tx * 2.2, y + ay * len * 0.6 - ty * 2.2, ex, ey);
          g.quadraticCurveTo(x + ax * len * 0.6 + tx * 2.2, y + ay * len * 0.6 + ty * 2.2, x + tx * 3.4, y + ty * 3.4);
        }
        g.fill();
      }
      g.strokeStyle = cols[Math.max(0, tone - 2)]; g.lineWidth = 4.5; g.beginPath(); g.moveTo(X, HY);
      for (let k = 1; k <= 14; k++) { const [x, y] = P(k / 14); g.lineTo(x, y); }
      g.stroke();
    };
    const F = [];
    for (let k = 0; k < 26; k++) { const a = lerp(-Math.PI - 0.72, 0.72, (k + rng() * 0.8) / 26); F.push([a, 300 + rng() * 75, 0.26 + 0.34 * Math.abs(Math.cos(a)) + rng() * 0.1, rng()]); }
    F.sort((p, q) => p[3] - q[3]);
    // hojas del fondo, en sombra
    for (const [a, L, d, z] of F) if (z < 0.5) frond(a, L, d, green, 1 + Math.round(z * 5), 54);
    // hojas secas que cuelgan pegadas al tronco
    for (let k = 0; k < 8; k++) { const sd = k % 2 ? 1 : -1; frond(Math.PI / 2 - sd * (0.3 + rng() * 0.5), 170 + rng() * 80, 0.1, dry, 1 + ((rng() * 3) | 0), 36); }
    trunk(g, rng, X, W, HY + 6, 40, 34, '#6b563b', (g2) => {
      for (let y = W, r = 0; y > HY; y -= 13, r++) for (let k = -2; k <= 2; k++) {
        const x = X + (k + (r % 2) * 0.5) * 18;
        g2.lineCap = 'round'; g2.strokeStyle = '#3a2c1c'; g2.lineWidth = 3.4; g2.beginPath(); g2.moveTo(x - 9, y - 8); g2.lineTo(x, y); g2.lineTo(x + 9, y - 8); g2.stroke();
        g2.strokeStyle = '#94795a'; g2.lineWidth = 1.6; g2.beginPath(); g2.moveTo(x - 6, y - 10); g2.lineTo(x, y - 4); g2.lineTo(x + 6, y - 10); g2.stroke();
      }
    }, 0.22);
    // racimos de dátiles bajo el penacho
    for (let k = 0; k < 5; k++) {
      const sd = k % 2 ? 1 : -1, ex = X + sd * (40 + rng() * 60), ey = HY + 70 + rng() * 50;
      g.strokeStyle = '#b8923a'; g.lineWidth = 3; g.beginPath(); g.moveTo(X, HY + 8); g.quadraticCurveTo(ex, HY + 6, ex, ey); g.stroke();
      for (let q = 0; q < 46; q++) {
        const t = rng(), r = (1 - t * 0.6) * 15;
        g.fillStyle = ['#7d3f17', '#a9591c', '#c97c27', '#d99a3a'][(rng() * 4) | 0];
        g.beginPath(); g.arc(ex + (rng() - 0.5) * 2 * r, ey + t * 46, 2.6 + rng() * 1.6, 0, TAU); g.fill();
      }
    }
    g.fillStyle = '#231d10'; g.beginPath(); g.ellipse(X, HY + 2, 32, 28, 0, 0, TAU); g.fill();
    // hojas del frente, con luz
    for (const [a, L, d, z] of F) if (z >= 0.5) frond(a, L, d, green, 3 + Math.round((z - 0.5) * 9), 58);
    out.palm = leafTex(c);
  }
  { // arbusto: mata baja y densa
    const W = 512, H = 256, [c, g] = mk(W, H), rng = mulberry32(24);
    const S = sprigs(rng, ramp([0x0d180c, 0x182a12, 0x274018, 0x3b5820, 0x52742a, 0x6f9237, 0x93ae4e]), 24, 30, LEAF.broad(5.6));
    g.strokeStyle = '#2e2419'; g.lineCap = 'round';
    for (let k = 0; k < 14; k++) { const x = 256 + (rng() - 0.5) * 300; g.lineWidth = 2 + rng() * 3; g.beginPath(); g.moveTo(256 + (x - 256) * 0.35, H); g.quadraticCurveTo(256 + (x - 256) * 0.6, 200, x, 130 + rng() * 60); g.stroke(); }
    bough(g, rng, S, 256, 214, 170, 34, 22, 0, 0.3);
    const B = [];
    for (let k = 0; k < 34; k++) { const x = 256 + (rng() * 2 - 1) * 196, e = Math.sqrt(Math.max(0, 1 - ((x - 256) / 222) ** 2)); B.push([x, 232 - Math.pow(rng(), 0.7) * 180 * e, rng()]); }
    B.sort((p, q) => p[2] - q[2]);
    for (const [x, y, z] of B) { const hl = lerp(1.1, 0.6, y / 230); bough(g, rng, S, x, y, 34 + rng() * 22, 24 + rng() * 14, 9, (z < 0.35 ? 0 : z < 0.65 ? 0.12 : 0.3) * hl, (z < 0.35 ? 0.38 : z < 0.65 ? 0.68 : 1) * hl); }
    out.bush = leafTex(c);
  }
  { // ciprés: columna estrecha y densa de ramillos que suben, acabada en punta
    const W = 256, H = 1024, [c, g] = mk(W, H), rng = mulberry32(25), X = 128;
    const S = sprigs(rng, ramp([0x07120b, 0x0e1e13, 0x162d1a, 0x204023, 0x2c532c, 0x3c6735, 0x517c3d]), 15, 9, LEAF.spray(13));
    g.fillStyle = '#3a2b1e'; g.fillRect(X - 9, 950, 18, 74); g.fillStyle = '#5a4632'; g.fillRect(X - 3, 950, 5, 74);
    const p1 = rng() * 9, p2 = rng() * 9;
    for (let y = 992; y > 18; y -= 7) {
      const f = (992 - y) / 974, hw = 106 * Math.min(1, 0.3 + f * 3.4) * Math.pow(1 - Math.pow(f, 2.3), 0.62);
      const xl = X - hw * (0.86 + 0.14 * Math.sin(y * 0.021 + p1)), xr = X + hw * (0.86 + 0.14 * Math.sin(y * 0.017 + p2));
      for (let k = 0, n = 2 + Math.round(hw / 7); k < n; k++) {
        const x = lerp(xl, xr, rng()), fold = 0.5 + 0.5 * Math.sin(x * 0.085 + 2.2 * Math.sin(y * 0.0045 + p1));
        stamp(g, rng, S, x, y + (rng() - 0.5) * 8, 0.08 + 0.5 * fold + 0.24 * f + (rng() - 0.5) * 0.3);
      }
    }
    out.cypress = leafTex(c);
  }
  // copa en sombrilla sobre tronco alto y desnudo, con ramas gruesas en abanico: pino piñonero y acacia de sabana
  const umbrella = (seed, cols, leafFn, limbC, trunkC, barkC) => {
    const W = 1024, [c, g] = mk(W, W), rng = mulberry32(seed), X = 512, segs = [], tw = [];
    const S = sprigs(rng, ramp(cols), 30, 13, leafFn);
    const topY = (x) => 268 - 180 * Math.sqrt(Math.max(0, 1 - ((x - X) / 476) ** 2));
    const O = { bend: 0.7, max: 1.2, lvl: 4, three: 0.3, spread: 0.6, shrink: 0.7 };
    // ramas principales, de lo alto del tronco al envés de la copa; allí se abren en ramas más finas
    for (const u of [-0.9, -0.62, -0.3, 0.06, 0.36, 0.66, 0.92]) {
      const x = X + u * 440 + (rng() - 0.5) * 40, y = lerp(topY(x), 336, 0.8), y0 = 470 + Math.abs(u) * 84 + rng() * 26, w = 26 - Math.abs(u) * 10;
      segs.push([X + u * 6, y0, lerp(X, x, 0.55 + 0.2 * rng()), y0 - 10 - rng() * 30, x, y, w, 1]);
      for (const d of [-1, 0, 1]) grow(rng, x, y, -1.57 + u * 0.5 + d * 0.8, 40 + rng() * 22, w * 0.5, 3, O, segs, tw);
    }
    const B = [];
    for (let k = 0; k < 44; k++) { const x = lerp(66, 958, (k + rng()) / 44), t = Math.pow(rng(), 0.8); B.push({ x, y: lerp(topY(x) + 42, 318, t), z: rng(), t }); }
    for (const b of B) if (b.z < 0.36) bough(g, rng, S, b.x, b.y, 62 + rng() * 30, 36 + rng() * 14, 9, 0, 0.34);
    // envés de la copa: en sombra
    for (let x = 96; x < 936; x += 40) bough(g, rng, S, x, 318 + rng() * 14, 44, 15, 4, 0, 0.14);
    limbs(g, segs, limbC[0], limbC[1]);
    B.sort((p, q) => q.t - p.t);
    for (const b of B) if (b.z >= 0.36) bough(g, rng, S, b.x, b.y, 56 + rng() * 32, 32 + rng() * 16, 9, lerp(0.32, 0.06, b.t), lerp(1, 0.5, b.t));
    trunk(g, rng, X, W, 474, 50, 30, trunkC, BARK.fissure(barkC[0], barkC[1]));
    return leafTex(c);
  };
  out.upine = umbrella(26, [0x0a150c, 0x132411, 0x1d3616, 0x2b4a1d, 0x3d6026, 0x537830, 0x70923d], LEAF.needle(17, 1.9), ['#35261c', '#86624a'], '#8a5e42', ['#3d2a1e', '#b98860']);
  // acacia: la misma sombrilla con hoja menuda y seca; en el mundo se dibuja más ancha que alta
  out.acacia = umbrella(33, [0x1a2410, 0x2a3616, 0x3d4a1c, 0x566326, 0x717c30, 0x8f963e, 0xb0b054], LEAF.broad(4.2), ['#2a2219', '#6a5a44'], '#5c4a38', ['#2c2219', '#8a7458']);
  { // cactus de columna: tronco con costillas y brazos que suben en codo
    const W = 256, H = 512, [c, g] = mk(W, H), rng = mulberry32(35), X = 128;
    const col = (x0, y0, x1, y1, w) => {      // tramo con los extremos redondeados, costillas y luz por la izquierda
      const gr = g.createLinearGradient(Math.min(x0, x1) - w / 2, 0, Math.max(x0, x1) + w / 2, 0);
      gr.addColorStop(0, '#5f8a48'); gr.addColorStop(0.35, '#3f6a36'); gr.addColorStop(1, '#1f3a22');
      g.strokeStyle = gr; g.lineCap = 'round'; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      if (x0 === x1) { g.lineCap = 'butt'; for (let k = -2; k <= 2; k++) { g.strokeStyle = k < 0 ? 'rgba(170,200,120,.34)' : 'rgba(10,30,14,.4)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0 + k * w / 5.6, y0 - w * 0.2); g.lineTo(x0 + k * w / 5.6, y1 + w * 0.2); g.stroke(); } }
    };
    for (const [sd, y, len, top] of [[-1, 330, 62, 150], [1, 270, 58, 110], [-1, 210, 40, 120]]) { if (rng() < 0.1) continue; const x = X + sd * len; col(X, y, x, y, 30); col(x, y, x, top + rng() * 30, 30); }
    col(X, H + 10, X, 44, 46);
    g.fillStyle = '#e8d8a0'; for (let k = 0; k < 70; k++) { g.globalAlpha = 0.5; g.fillRect(X - 22 + rng() * 44, 40 + rng() * 460, 1.4, 1.4); } g.globalAlpha = 1;
    out.cactus = leafTex(c);
  }
  { // cerezo en flor: tronco corto y oscuro, ramas abiertas cuajadas de flores, con huecos entre ellas
    const W = 1024, [c, g] = mk(W, W), rng = mulberry32(27), segs = [], tips = [];
    const S = sprigs(rng, ramp([0x6b3f58, 0x8f5173, 0xb86c8e, 0xd98ca8, 0xeeadc2, 0xf8cfdb, 0xfff0f5]), 28, 56, LEAF.petal(4.2));
    const O = { bend: 0.7, max: 1.4, lvl: 4, three: 0.3, spread: 0.54, shrink: 0.7 };
    for (const [a, len, w] of [[-2.56, 160, 20], [-2.1, 190, 24], [-1.6, 205, 25], [-1.1, 190, 24], [-0.6, 160, 20]]) grow(rng, 512 + (a + 1.57) * 12, 786, a + (rng() - 0.5) * 0.18, len * (0.9 + 0.2 * rng()), w, 1, O, segs, tips);
    // flores también a lo largo de las ramas, no sólo en las puntas
    for (const s of segs) if (s[7] >= 2 && rng() < 0.6) tips.push([s[2], s[3], s[7]]);
    for (const t of tips) { t[0] = clamp(t[0], 78, W - 78); t[1] = Math.max(t[1], 70); }
    crown(g, rng, S, segs, tips, { jit: 20, lift: 8, rx: [38, 66], ry: [26, 42], n: 8, dark: '#2a1c1a', light: '#5e4640', twig: 0.5,
      core: [[512, 500, 170, 100, 26], [512, 370, 140, 80, 16]] });
    trunk(g, rng, 512, W, 770, 44, 34, '#3a2925', BARK.bands('#1f1513', '#7a5f55'));
    out.cherry = leafTex(c);
  }
  // abeto: pisos de ramas que caen hacia fuera; nevado (verdes por debajo y cargadas de nieve por encima) o verde, con la punta de las ramas más clara
  const firTree = (seed, snow) => {
    const W = 512, H = 1024, [c, g] = mk(W, H), rng = mulberry32(seed), X = 256;
    const nd = ramp(snow ? [0x07110c, 0x0e1e15, 0x162d1d, 0x1f3e27, 0x2a5032, 0x38633e] : [0x08130c, 0x10221a, 0x193320, 0x24482a, 0x315c34, 0x426f3e], 12), sn = ramp(snow ? [0x7c90ac, 0xa6b8d0, 0xcfdbea, 0xecf2f8, 0xffffff] : [0x2f5a34, 0x3f6f3c, 0x528446, 0x689a52, 0x80ae62], 12);
    const flake = (s) => (g2, x, y, r) => { g2.beginPath(); g2.ellipse(x, y, s * (1 + r * 0.8), s * (0.5 + r * 0.35), 0, 0, TAU); g2.fill(); };
    // dos tamaños de ramillete: los pisos altos son más menudos
    const SN = [sprigs(rng, nd, 24, 10, LEAF.needle(17, 2), 5, 3), sprigs(rng, nd, 16, 8, LEAF.needle(11, 1.7), 5, 3)];
    const SS = [sprigs(rng, sn, 22, 7, flake(8), 5, 3), sprigs(rng, sn, 15, 6, flake(5.5), 5, 3)];
    g.fillStyle = '#2a1f17'; g.beginPath(); g.moveTo(X - 11, H); g.lineTo(X - 3, 70); g.lineTo(X + 3, 70); g.lineTo(X + 11, H); g.fill();
    g.fillStyle = '#4a382a'; g.fillRect(X - 3, 820, 5, 204);
    const N = 16;
    for (let t = 0; t < N; t++) {
      const f = t / (N - 1), y = lerp(905, 96, Math.pow(f, 0.9)), hw = lerp(236, 24, Math.pow(f, 0.82)) * (0.88 + 0.24 * rng()), R = [], q2 = f > 0.5 ? 1 : 0;
      for (let b = 0, nb = 6 + Math.round((1 - f) * 4); b < nb; b++) R.push(hw * Math.cos((b + rng()) / nb * Math.PI) * (0.8 + 0.2 * rng()));
      R.sort((p, q) => Math.abs(q) - Math.abs(p));
      for (const r of R) {
        // rama: cae hacia fuera y levanta un poco la punta; agujas por debajo, nieve por encima y hacia la punta
        const n = Math.max(2, Math.round(Math.abs(r) / (q2 ? 11 : 17))), drop = 0.34 + 0.12 * rng(), P = (q) => [X + r * q, y + Math.abs(r) * drop * q * (1.5 - 0.62 * q) + 24 * q * (1 - f)];
        for (let k = 0; k <= n; k++) { const q = k / n, [x, yy] = P(q); stamp(g, rng, SN[q2], x + (rng() - 0.5) * 8, yy + 8 + rng() * 6, 0.12 + 0.55 * q + (rng() - 0.5) * 0.2); }
        for (let k = 1; k <= n; k++) { const q = k / n, [x, yy] = P(q); if (rng() < (snow ? 0.86 : 0.5)) stamp(g, rng, SS[q2], x + (rng() - 0.5) * 8, yy - 5 - rng() * 4, 0.3 + 0.6 * q + (rng() - 0.5) * 0.3); }
      }
    }
    stamp(g, rng, SS[1], X, 80, 0.9);
    return leafTex(c);
  };
  out.spine = firTree(28, true);
  out.fir = firTree(37, false);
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
      g.font = 'italic 900 240px system-ui, Arial, sans-serif'; g.fillText(tl(ad.title), W / 2, 392, W - 170);
      g.fillStyle = ad.bg; g.font = '700 100px system-ui, Arial, sans-serif'; g.fillText(tl(ad.sub), W / 2, 884, W - 170);
      g.fillStyle = ad.fg; g.globalAlpha = 0.85; g.font = '700 60px system-ui, Arial, sans-serif'; g.textAlign = 'left';
      g.fillText(tl('PUBLICIDAD · ') + ad.id, 68, 92); g.globalAlpha = 1;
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
  } else if (style === 'wire') {       // radios de alambre cruzados y tuerca central; el fondo claro da el color liso de la llanta a las piezas sin uv
    g.fillStyle = '#f0f0f0'; g.fillRect(-64, -64, 128, 128); disc(63, '#0b0c0e');
    ring(57, 8, '#dfe2e6'); disc(52, '#1a1c20');
    spokes(22, 1.5, 9, 53, '#b9bdc2', 0.26); spokes(22, 1.5, 9, 53, '#d5d9de', -0.26); ring(52, 2, '#8d9197');
    disc(12, '#cfd3d8'); disc(6, '#70757c');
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
