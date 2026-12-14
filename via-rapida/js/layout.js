// Trazados de autor: circuitos y carreras míticas descritos tramo a tramo (ver atlas/miticos.js).
// Un trazado es una lista de secciones [longitud en m, giro total en grados (+ derecha, − izquierda), opciones]:
//   dy: desnivel de la sección en metros (+ sube) · bank: peralte en radianes (hacia el interior de la curva)
//   name: nombre de la curva (se avisa al llegar) · ft: 1 túnel, 2 puente (recto y llano) · z: entorno (0, 1 o 2:
//   cuál de las tres fichas de la carrera se ve desde esa sección en adelante) · mon: monumento junto a la sección
//   (side: −1 izquierda, 1 derecha; sin él, el lado con más sitio)
// De cada trazado salen dos curvaturas por tramo: la física (cp), que es la real y manda en el agarre, la frenada
// y los rivales, y la geométrica (cg), con la que se dibuja la carretera: igual que la real salvo en las curvas
// más cerradas que R_GEO, que se abren hasta ese radio para que la calzada, de 14 m, no se pliegue sobre sí misma.
import { SEG } from './config.js';

export const R_PHYS = 26;       // radio mínimo que cuenta para la física (m)
export const R_GEO = 40;        // radio mínimo con que se dibuja (m)
export const SLOPE_MAX = 0.16;
const ZBLEND = 80;              // tramos de transición entre dos entornos

// Media móvil (dos pasadas) de radio r; en un circuito cerrado, circular
function blur(a, r, loop) {
  const n = a.length; let src = a;
  for (let pass = 0; pass < 2; pass++) {
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let d = -r; d <= r; d++) { const j = i + d; s += src[loop ? ((j % n) + n) % n : j < 0 ? 0 : j >= n ? n - 1 : j]; }
      out[i] = s / (2 * r + 1);
    }
    src = out;
  }
  return src;
}
const cap = (v, m) => (v > m ? m : v < -m ? -m : v);

// Plan por tramo de una vuelta: n tramos, cp, cg, sl (pendiente), bk (peralte de autor; 0 = el normal), y (altura
// relativa al punto más bajo), ft, entornos (za, zb, zt: mezcla de za a zb), notas (curvas con nombre) y monumentos
export function buildPlan(race) {
  if (race.plan) return race.plan;
  const S = race.layout, loop = race.loop !== false;
  const total = S.reduce((a, s) => a + s[0], 0), n = Math.round((race.len || total) / SEG), k = n * SEG / total;
  const c = new Float32Array(n), bank = new Float32Array(n), ft = new Uint8Array(n), zone = new Uint8Array(n);
  let sl = new Float32Array(n);
  const notes = [], mons = [];
  let pos = 0, z = 0, turn = 0;
  const up = (race.climb || 0) / (n * SEG);      // subida repartida por todo el recorrido
  for (const [L, deg = 0, o = {}] of S) {
    const a = Math.min(n, Math.round(pos * k / SEG)), b = Math.min(n, Math.round((pos + L) * k / SEG)), m = Math.max(1, b - a);
    pos += L; turn += deg;
    if (o.z != null) z = o.z;
    const cc = deg * Math.PI / 180 / (m * SEG), ss = cap((o.dy || 0) / (m * SEG) + up, SLOPE_MAX), bb = (o.bank || 0) * Math.sign(deg);
    for (let i = a; i < b; i++) { c[i] = cc; sl[i] = ss; bank[i] = bb; ft[i] = o.ft || 0; zone[i] = z; }
    if (o.name) notes.push({ i: a, b, name: o.name, dir: Math.sign(deg), c: Math.min(Math.abs(cc), 1 / R_PHYS) });
    if (o.mon) mons.push({ i: (a + b) >> 1, id: o.mon, side: o.side || 0 });
  }
  const bk = blur(bank, 3, loop);
  const cp = blur(c.map((v) => cap(v, 1 / R_PHYS)), 1, loop), cg = blur(c.map((v) => cap(v, 1 / R_GEO)), 1, loop);
  for (let i = 0; i < n; i++) cp[i] *= 1 - 1.2 * Math.min(0.5, Math.abs(bk[i]));      // el peralte ayuda a tomar la curva
  sl = blur(sl, 3, loop);
  for (let i = 0; i < n; i++) if (ft[i] === 2) sl[i] = 0;      // los puentes, llanos
  if (loop) { let m = 0; for (let i = 0; i < n; i++) m += sl[i]; m /= n; for (let i = 0; i < n; i++) sl[i] -= m; }      // la vuelta acaba a la altura a la que empezó
  const y = new Float32Array(n + 1); let lo = 0;
  for (let i = 0; i < n; i++) { y[i + 1] = y[i] + sl[i] * SEG; lo = Math.min(lo, y[i + 1]); }
  for (let i = 0; i <= n; i++) y[i] -= lo;
  // entornos: antes de cada cambio, ZBLEND tramos de transición
  const za = zone, zb = new Uint8Array(n), zt = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    zb[i] = za[i];
    for (let d = 1; d <= ZBLEND; d++) {
      const j = i + d; if (!loop && j >= n) break;
      const q = za[j % n];
      if (q !== za[i]) { zb[i] = q; const u = 1 - (d - 1) / ZBLEND; zt[i] = u * u * (3 - 2 * u); break; }
    }
  }
  return (race.plan = { n, loop, cp, cg, sl, bk, y, ft, za, zb, zt, notes, mons, turn, len: n * SEG });
}

// El mismo trazado recorrido en sentido contrario: las secciones en orden inverso, con los giros y los desniveles
// cambiados de signo (lo que subía, baja) y las gradas y monumentos en el otro lado. Cada sección conserva el entorno
// que tenía, y el nombre de un enlace de curvas pasa a su primera curva en el nuevo sentido, que es donde se avisa.
export function reverseRace(race) {
  const S = race.layout, Z = [], N = [];
  let z = 0, g = null;
  for (const [, deg = 0, o = {}] of S) {
    if (o.z != null) z = o.z; Z.push(z);
    g = deg ? o.name || g : null; N.push(deg ? g : o.name || null);      // una recta con nombre lo conserva
  }
  const out = []; let pz = null, pn = null;
  for (let i = S.length - 1; i >= 0; i--) {
    const [L, deg = 0, o = {}] = S[i], q = {};
    if (o.dy) q.dy = -o.dy;
    if (o.bank) q.bank = o.bank;
    if (o.ft) q.ft = o.ft;
    if (Z[i] !== pz) q.z = pz = Z[i];
    if (N[i] && N[i] !== pn) q.name = N[i];
    pn = N[i];
    if (o.mon) { q.mon = o.mon; if (o.side) q.side = -o.side; }
    out.push([L, deg ? -deg : 0, q]);
  }
  const r = { ...race, layout: out, plan: null, rev: true };
  if (race.climb) r.climb = -race.climb;
  if (race.turn != null) r.turn = -race.turn;
  return r;
}

// Dibujo en planta de una vuelta con sus giros reales: [ancho, alto, camino SVG]. En un circuito cerrado el error
// de cierre (los trazados están escritos a mano) se reparte a lo largo de la vuelta.
export function outline(race, size = 100) {
  const S = race.layout, loop = race.loop !== false, P = [[0, 0]];
  let h = 0, x = 0, yy = 0, tot = 0;
  for (const s of S) tot += s[1] || 0;
  const fix = loop ? ((race.turn != null ? race.turn : Math.sign(tot || 1) * 360) - tot) / S.reduce((a, s) => a + s[0], 0) : 0;      // grados por metro que faltan para cerrar el giro
  for (const [L, deg = 0] of S) {
    const m = Math.max(1, Math.round(L / 12)), dh = (deg + fix * L) * Math.PI / 180 / m, d = L / m;
    for (let q = 0; q < m; q++) { h += dh / 2; x += Math.sin(h) * d; yy -= Math.cos(h) * d; h += dh / 2; P.push([x, yy]); }
  }
  if (loop) { const N = P.length - 1, ex = P[N][0], ey = P[N][1]; P.forEach((p, i) => { p[0] -= ex * i / N; p[1] -= ey * i / N; }); }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const sc = size / Math.max(x1 - x0, y1 - y0, 1), w = (x1 - x0) * sc, hh = (y1 - y0) * sc;
  const d = P.map((p, i) => (i ? 'L' : 'M') + ((p[0] - x0) * sc).toFixed(1) + ' ' + ((p[1] - y0) * sc).toFixed(1)).join('') + (loop ? 'Z' : '');
  return [Math.round(w), Math.round(hh), d, [(P[0][0] - x0) * sc, (P[0][1] - y0) * sc]];
}
