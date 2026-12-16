// Monumentos y piezas de borde de pista de los circuitos míticos (atlas/miticos.js). Formato: ver monuments.js.
// Opciones propias de las piezas de borde de pista: side (se coloca paralela a la calzada, con su frente +Z hacia
// ella), gap (metros del arcén a la pieza; 5 si no se indica) y raw (a su tamaño real, sin agrandar).
// Ojo con el vidrio (W): las ventanas se dibujan en una retícula de 3,6 m de alto (el primer 20 % de cada planta es
// antepecho) × 3 m de ancho, así que en las piezas a tamaño real las plantas acristaladas van a múltiplos de 3,6 m.
import { TAU, DIRS, WHITE, GREY, DARK, ROOF, COPPER, GOLD, GLASS, GLASSD, CONC, WOOD, LIGHT, W, wheel } from '../monkit.js';

// ───────── Piezas repetidas ─────────
// Números al azar repetibles: el público y el arbolado salen igual en todas las partidas
const azar = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
const PUB = [0xd8432a, 0x2f6fb0, 0xf0ece2, 0xe8b830, 0x3a8a4a, 0x2c3038, 0xe07a30, 0x8ab4d8, 0xc0c4c8, 0xa03a5a];
const GENTE = [0x968c86, 0xa89c92, 0x83858c];
// Fila de espectadores de x0 a x1 sobre el escalón (y, z): una franja de tono neutro y, salpicadas encima, motas de
// colores (g: separación entre motas; mw: cuánto varía su ancho; h: altura)
const fila = (b, r, x0, x1, y, z, g = 5, mw = 0.9, h = 0.75) => {
  b.box(GENTE[(r() * 3) | 0], (x0 + x1) / 2, y, z, x1 - x0 - 0.3, h * 0.88, 0.5);
  for (let x = x0 + r() * 1.5; x < x1 - 0.7 - mw;) { const w = 0.6 + r() * mw; b.box(PUB[(r() * PUB.length) | 0], x + w / 2, y, z + 0.02, w, h, 0.54); x += w + r() * r() * g; }
};
// Tramos de asientos de una fila de largo L entre los pasillos (centros en pas, medio ancho g)
const tramos = (L, pas, g = 0.7) => { const E = [-L / 2 + 0.4, ...pas.flatMap((p) => [p - g, p + g]), L / 2 - 0.4], T = []; for (let i = 0; i < E.length; i += 2) T.push([E[i], E[i + 1]]); return T; };
// Altura de un perfil de revolución [[radio, altura], …] a la distancia q del eje, y su radio a la altura y
const alt = (P, q) => { for (let i = 1; i < P.length; i++) if (q >= P[i][0]) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return y0 + (y1 - y0) * (r0 - q) / (r0 - r1 || 1); } return P[P.length - 1][1]; };
const rad = (P, y) => { for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1); } return 0; };
// Mata o copa de árbol
const mata = (b, col, x, y, z, R, h) => b.lat(col, x, y, z, [[R * 0.7, -1], [R, h * 0.3], [R * 0.72, h * 0.75], [0, h]], 7);
// Palmera de altura h
const palma = (b, x, z, h) => {
  b.lat(0x8a7458, x, 0, z, [[0.5, 0], [0.3, h]], 6);
  for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + x; b.beam(0x3f7a3a, x, h - 0.3, z, x + Math.cos(a) * 3.6, h - 1.5 + (j % 2) * 1.1, z + Math.sin(a) * 3.6, 1, 0, 0.15); }
};
// Lienzo de muralla de (x0, z0) a (x1, z1), de grosor t y alturas h0 y h1 sobre y
const muro = (b, col, x0, z0, x1, z1, y, h0, h1, t = 1.6) => {
  const L = Math.hypot(x1 - x0, z1 - z0), px = -(z1 - z0) / L * t / 2, pz = (x1 - x0) / L * t / 2;
  return b.hex(col, [[x0 - px, y, z0 - pz], [x1 - px, y, z1 - pz], [x1 + px, y, z1 + pz], [x0 + px, y, z0 + pz], [x0 - px, y + h0, z0 - pz], [x1 - px, y + h1, z1 - pz], [x1 + px, y + h1, z1 + pz], [x0 + px, y + h0, z0 + pz]]);
};
// Rótulo de trazos rectos. Cada letra: trazos [u0, v0, u1, v1] en su casilla de 1 × 1.
const LETRA = {
  M: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 0.5, 0.35], [1, 1, 0.5, 0.35]], O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 1, 1, 1]], U: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0]],
  N: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 0]], T: [[0.5, 0, 0.5, 1], [0, 1, 1, 1]], P: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [0, 0.5, 1, 0.5]],
  A: [[0, 0, 0.5, 1], [1, 0, 0.5, 1], [0.22, 0.4, 0.78, 0.4]], R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [0, 0.5, 1, 0.5], [0.35, 0.5, 1, 0]],
  0: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 1, 1, 1]], 2: [[0, 1, 1, 1], [1, 1, 1, 0.5], [0, 0.5, 1, 0.5], [0, 0.5, 0, 0], [0, 0, 1, 0]], 3: [[0, 1, 1, 1], [1, 0, 1, 1], [0.25, 0.5, 1, 0.5], [0, 0, 1, 0]],
  4: [[0, 1, 0, 0.45], [0, 0.45, 1, 0.45], [0.8, 0, 0.8, 1]], m: [[0, 0, 0, 0.62], [0.5, 0, 0.5, 0.62], [1, 0, 1, 0.62], [0, 0.62, 1, 0.62]],
};
// Escribe s centrado en u = 0 con letras de w × h, trazo de grosor t, separación g y relieve e; M(u, v, n) lleva
// del plano del rótulo (n: hacia fuera) al espacio
const rotulo = (b, col, s, M, v0, w, h, g, t, e) => {
  let u = -(s.length * (w + g) - g) / 2;
  for (const ch of s) {
    for (const [a0, c0, a1, c1] of LETRA[ch] || []) {
      let x0 = u + a0 * w, y0 = v0 + c0 * h, x1 = u + a1 * w, y1 = v0 + c1 * h, dx = x1 - x0, dy = y1 - y0;
      const l = Math.hypot(dx, dy); dx /= l; dy /= l;
      const k = Math.abs(dx * dy) > 1e-6 ? 0 : t / 2;      // los trazos rectos se alargan medio grosor para cerrar las esquinas
      x0 -= dx * k; y0 -= dy * k; x1 += dx * k; y1 += dy * k;
      const px = -dy * t / 2, py = dx * t / 2, Q = [[x0 - px, y0 - py], [x1 - px, y1 - py], [x1 + px, y1 + py], [x0 + px, y0 + py]];
      b.hex(col, [...Q.map(([p, q]) => M(p, q, 0)), ...Q.map(([p, q]) => M(p, q, e))]);
    }
    u += w + g;
  }
};
// Yate a motor con la popa en z y la proa hacia −Z: eslora L, manga B y n cubiertas escalonadas, arco de radar y mástil
const yate = (b, x, z, L, B, n, hull) => {
  const Z = (t) => z - t * L, f = 1.5 + B * 0.1, h = B / 2;
  b.hex(hull, [[x - h * 0.8, -0.6, Z(0.02)], [x + h * 0.8, -0.6, Z(0.02)], [x + h * 0.84, -0.6, Z(0.6)], [x - h * 0.84, -0.6, Z(0.6)], [x - h, f, Z(0)], [x + h, f, Z(0)], [x + h, f, Z(0.6)], [x - h, f, Z(0.6)]]);
  b.hex(hull, [[x - h * 0.84, -0.6, Z(0.6)], [x + h * 0.84, -0.6, Z(0.6)], [x, -0.6, Z(0.9)], [x, -0.6, Z(0.9)], [x - h, f, Z(0.6)], [x + h, f, Z(0.6)], [x, f + 0.5, Z(1)], [x, f + 0.5, Z(1)]]);
  b.box(0xc8a878, x, f, Z(0.07), B * 0.9, 0.06, L * 0.13).hex(WHITE, [[x - h * 0.9, f, Z(0.62)], [x + h * 0.9, f, Z(0.62)], [x, f, Z(0.97)], [x, f, Z(0.97)], [x - h * 0.9, f + 0.1, Z(0.62)], [x + h * 0.9, f + 0.1, Z(0.62)], [x, f + 0.55, Z(0.97)], [x, f + 0.55, Z(0.97)]]);
  for (let j = 0; j < n; j++) {
    const a = 0.14 + 0.07 * j, c = 0.66 - 0.1 * j, w = B * (0.82 - 0.1 * j), y = f + 1.5 * j;
    b.hex(WHITE, [[x - w / 2, y, Z(a)], [x + w / 2, y, Z(a)], [x + w / 2, y, Z(c)], [x - w / 2, y, Z(c)], [x - w / 2, y + 1.5, Z(a + 0.01)], [x + w / 2, y + 1.5, Z(a + 0.01)], [x + w / 2, y + 1.5, Z(c - 0.05)], [x - w / 2, y + 1.5, Z(c - 0.05)]]);
    b.box(GLASSD, x, y + 0.55, (Z(a + 0.03) + Z(c - 0.04)) / 2, w + 0.08, 0.6, (c - a - 0.07) * L).box(WHITE, x, y + 1.5, (Z(a - 0.04) + Z(c - 0.05)) / 2, w + 0.5, 0.12, (c - a - 0.01) * L);
  }
  const yt = f + 1.5 * n + 0.12, zc = Z(0.3 + 0.03 * n), w = B * (0.82 - 0.1 * n);
  for (const s of [-1, 1]) b.beam(WHITE, x + s * w * 0.5, yt, zc - 0.4, x + s * w * 0.36, yt + 1, zc, 0.24);
  b.box(WHITE, x, yt + 1, zc, w * 0.9, 0.18, 0.7).dome(WHITE, x, yt + 1.18, zc, 0.42, 0.5, 8).beam(GREY, x, yt + 1.18, zc + 0.3, x, yt + 3, zc + 0.6, 0.12, 0, 0.05).beam(GREY, x - 0.7, yt + 2.3, zc + 0.5, x + 0.7, yt + 2.3, zc + 0.5, 0.06);
};
// Caza de hélice de los años 40 aparcado sobre su tren de cola, con el morro hacia +X
const avion = (q) => {
  const c = 0x5f6a4a, dk = 0x1e2024;
  q.beam(c, -4.9, 0.8, 0, 0, 1.9, 0, 0.3, 0, 1.25).beam(c, 0, 1.9, 0, 3, 2.5, 0, 1.25, 0, 1.1).beam(0xe8b830, 3, 2.5, 0, 3.75, 2.64, 0, 0.75, 0, 0.12);
  q.p4(0x2c3644, 0.1, 2.45, 0, 2, 0.8, -0.1, 3.05, 0, 1.2, 0.6).beam(dk, -4.6, 0.7, 0, -4.75, 0.2, 0, 0.2).box(dk, -4.75, 0, 0, 0.36, 0.36, 0.14);
  for (const s of [-1, 1]) {
    q.hex(c, [[-0.3, 1.32, s * 0.5], [2.1, 1.82, s * 0.5], [1.6, 2.2, s * 5.4], [0.5, 2.0, s * 5.4], [-0.3, 1.54, s * 0.5], [2.1, 2.06, s * 0.5], [1.6, 2.32, s * 5.4], [0.5, 2.12, s * 5.4]]);
    q.hex(c, [[-4.9, 0.86, s * 0.1], [-3.9, 1.08, s * 0.1], [-4.2, 1.1, s * 1.9], [-4.8, 0.96, s * 1.9], [-4.9, 0.96, s * 0.1], [-3.9, 1.18, s * 0.1], [-4.2, 1.18, s * 1.9], [-4.8, 1.04, s * 1.9]]);
    q.beam(0x9aa0a4, 1.5, 1.7, s * 1.6, 1.6, 0.5, s * 1.7, 0.16).disc(dk, 1.6, 0.46, s * 1.7 + 0.15, 0.46, 0, 0, 10).disc(dk, 1.6, 0.46, s * 1.7 - 0.15, 0.46, 2, 0, 10).box(dk, 1.6, 0.14, s * 1.7, 0.62, 0.64, 0.3);
  }
  q.hex(c, [[-5, 0.9, -0.06], [-3.8, 1.2, -0.06], [-3.8, 1.2, 0.06], [-5, 0.9, 0.06], [-5.2, 2.5, -0.05], [-4.6, 2.5, -0.05], [-4.6, 2.5, 0.05], [-5.2, 2.5, 0.05]]);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; q.beam(dk, 3.5, 2.59, 0, 3.5, 2.59 + Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.22, 0, 0.1); }
};

const BORDE = { side: true, raw: true, plaza: 0 };

export default {
  // ───────── Piezas de borde de pista (eje largo en X, paralelo a la pista; el público y la fachada miran a +Z) ─────────
  mi_grada: [(b) => {
    // grada descubierta: graderío de hormigón en escalones con público, antepecho, tres vomitorios y estructura metálica detrás
    const r = azar(7), L = 70, st = 0x5f6a74, vom = [-23.3, 0, 23.3];
    b.box(WHITE, 0, 0, 6.25, L, 1.5, 0.5);
    for (let k = 0; k < 11; k++) {
      const y = 1.5 + k * 0.7, z = 5.5 - k;
      b.box(k % 2 ? 0xa9a59b : CONC, 0, y - 1.2, z, L, 1.2, 1.04);
      for (const [x0, x1] of tramos(L, vom, k > 2 && k < 6 ? 2.1 : 0.7)) fila(b, r, x0, x1, y, z - 0.1);
    }
    b.box(CONC, 0, 7.3, -5.75, L, 1.2, 1.5).box(0x3f5f80, 0, 8.5, -6.4, L, 1.5, 0.2);      // pasillo alto y pantalla trasera
    for (const x of vom) b.box(CONC, x, 2.9, 1, 4, 3, 2).box(0x1c1e22, x, 3.65, 2.02, 2.6, 1.9, 0.08);
    for (const s of [-1, 1]) { const x = s * (L / 2 + 0.2); b.beam(WHITE, x, 2.7, 6.3, x, 10, -6.3, 0.16).beam(st, x, 0.25, 5.6, x, 7.4, -4.6, 0.4).box(st, x, 0, -6.1, 0.4, 10, 0.4).box(WHITE, x, 0, 6.25, 0.4, 2.7, 0.5); }
    for (let x = -33, i = 0; x <= 33; x += 6, i++) {
      b.box(st, x, 0, -6.1, 0.4, 8.5, 0.4).box(st, x, 0, -1, 0.35, 4.7, 0.35).beam(st, x, 0.25, 5.6, x, 7.4, -4.6, 0.4);
      if (x < 33) b.beam(st, x, i % 2 ? 7.2 : 0.4, -6.1, x + 6, i % 2 ? 0.4 : 7.2, -6.1, 0.25);
    }
    b.box(st, 0, 3.8, -6.1, L, 0.3, 0.3);
  }, { ...BORDE, gap: 6 }],
  mi_grada2: [(b) => {
    // tribuna cubierta: dos alturas de graderío con público, palcos acristalados entre ambas, cabinas arriba y cubierta en voladizo sobre los pilares traseros
    const r = azar(11), L = 90, pas = [-30, -10, 10, 30], st = 0x7a838c, wh = 0xe8eaec, vd = 0xdfe2e4;
    b.box(WHITE, 0, 0, 8.75, L, 1.5, 0.5);
    for (let k = 0; k < 9; k++) {
      const y = 1.5 + k * 0.65, z = 8 - k;
      b.box(k % 2 ? 0xa9a59b : CONC, 0, y - 1.2, z, L, 1.2, 1.04);
      for (const [x0, x1] of tramos(L, pas)) fila(b, r, x0, x1, y, z - 0.1, 9, 1.8);
    }
    b.box(CONC, 0, 5.5, -1.25, L, 1.2, 1.5).box(CONC, 0, 0, -5.5, L, 7.2, 7).box(vd, 0, 7.2, -5.5, L, 3.6, 7, W).box(wh, 0, 10.8, -3.4, L, 0.4, 11.2);
    b.box(WHITE, 0, 10.5, 2.2, L, 1.7, 0.35);
    for (let k = 0; k < 7; k++) {
      const y = 11.9 + k * 0.7, z = 1.5 - k;
      b.box(k % 2 ? 0xa9a59b : CONC, 0, k > 3 ? 11.2 : y - 1.3, z, L, k > 3 ? y - 11.2 : 1.3, 1.04);
      for (const [x0, x1] of tramos(L, pas)) fila(b, r, x0, x1, y, z - 0.1, 9, 1.8);
    }
    b.box(CONC, 0, 11.2, -5.5, L, 4.9, 1).box(CONC, 0, 11.2, -7.5, L, 4.9, 3).box(vd, 0, 16.1, -7.5, L - 8, 2.5, 3, W);      // pasillo alto y cabinas
    b.hex(wh, [[-L / 2 - 1, 18.7, -9.6], [L / 2 + 1, 18.7, -9.6], [L / 2 + 1, 19.5, 8.4], [-L / 2 - 1, 19.5, 8.4], [-L / 2 - 1, 19.1, -9.6], [L / 2 + 1, 19.1, -9.6], [L / 2 + 1, 19.95, 8.4], [-L / 2 - 1, 19.95, 8.4]]);
    for (let x = -42; x <= 42; x += 12) b.box(CONC, x, 0, -9.3, 1.2, 18.8, 0.9).beam(st, x, 18.2, -9, x, 19.3, 8, 1, 0, 0.3);
    for (const s of [-1, 1]) {
      const x0 = s * L / 2, x1 = s * (L / 2 + 0.35);
      b.hex(0xa9a59b, [[x0, 0, 9], [x1, 0, 9], [x1, 0, -2], [x0, 0, -2], [x0, 2.2, 9], [x1, 2.2, 9], [x1, 7.7, -2], [x0, 7.7, -2]]);
      b.hex(0xa9a59b, [[x0, 10.5, 2.4], [x1, 10.5, 2.4], [x1, 11.2, -6], [x0, 11.2, -6], [x0, 12.6, 2.4], [x1, 12.6, 2.4], [x1, 17.1, -6], [x0, 17.1, -6]]);
    }
  }, { ...BORDE, gap: 7 }],
  mi_boxes: [(b) => {
    // boxes clásicos: fila de garajes con portones bajo la terraza, planta alta acristalada con público asomado, azotea y un podio pequeño en un extremo
    const c = 0xe8e0cc, r = azar(5), x0 = -5;
    b.box(c, x0, 0, -1, 100, 3.6, 12);
    for (let i = 0; i < 20; i++) { const x = -52.5 + i * 5; b.box(i % 6 === 4 ? 0x8f9aa2 : 0x1c1e22, x, 0, 5.02, 4, 2.9, 0.1).box(LIGHT, x, 3.05, 5.05, 1.4, 0.2, 0.12, 1); }
    b.box(WHITE, x0, 3.6, 0, 101, 0.5, 14.6).box(0xb8322a, x0, 3.72, 7.32, 101, 0.26, 0.06).box(WHITE, x0, 4.1, 7.15, 101, 1, 0.2);      // terraza, con su franja y su antepecho
    b.box(WHITE, x0, 4.1, -2.5, 100, 3.1, 9, W).box(0xd4cfc0, x0, 7.2, -2, 101.5, 0.45, 11.5);
    fila(b, r, -54, 44, 4.1, 6.5, 6, 0.6, 1.7);
    for (let x = -44; x <= 36; x += 20) b.box(GREY, x, 7.65, -4.5, 3.4, 1, 2.2).beam(WHITE, x + 10, 7.65, 3, x + 10, 9.3, 3, 0.12).box(PUB[(x + 44) / 20 % 5 | 0], x + 10.6, 8.6, 3, 1.1, 0.65, 0.05);
    // podio
    b.box(CONC, 50.5, 0, 2, 9, 0.9, 6).box(CONC, 50.5, 0, 5.4, 4, 0.45, 0.8).box(0x2f5f9a, 50.5, 0.9, -0.7, 8.6, 3.8, 0.3);
    [[50.5, 1.1, GOLD], [48.5, 0.75, 0xc8ccd0], [52.5, 0.5, 0xb87a4a]].forEach(([x, h, m]) => b.box(WHITE, x, 0.9, 1.6, 1.9, h, 1.6).box(m, x, 0.9 + h * 0.25, 2.42, 1.2, h * 0.5, 0.05));
  }, { ...BORDE, gap: 9, doorZ: 5.07 }],
  mi_boxes2: [(b) => {
    // boxes modernos: garajes abajo, dos plantas acristaladas en voladizo y, sobre la azotea, una cubierta blanca en ala quebrada que sobresale
    const L = 112, pl = 0xc8ccd0, wy = (x) => { const u = Math.abs(x) / 60; return u < 0.5 ? 13.2 - 3.6 * u : 11.4 + 4 * (u - 0.5); };
    b.box(0x5d626b, 0, 0, -1.25, L, 4.1, 12.5);
    for (let i = -11; i <= 11; i++) b.box((i + 11) % 7 === 3 ? pl : 0x1a1c20, i * 4.8, 0, 5.02, 4.1, 3.3, 0.1).box(LIGHT, i * 4.8, 3.5, 5.05, 3.4, 0.16, 0.1, 1);
    b.box(WHITE, 0, 4, -0.5, L + 0.6, 0.4, 14.3).box(0xe4e8ec, 0, 4.32, -0.5, L, 6.48, 14, W).box(WHITE, 0, 10.8, -0.5, L + 0.6, 0.35, 14.4).box(GLASS, 0, 11.15, 6.5, L, 0.9, 0.08);
    for (let x = -60; x < 60; x += 30) {
      const x1 = x + 30, a = wy(x), c = wy(x1);
      b.hex(WHITE, [[x, a - 0.4, -7.5], [x1, c - 0.4, -7.5], [x1, c + 0.2, 9.5], [x, a + 0.2, 9.5], [x, a, -7.5], [x1, c, -7.5], [x1, c + 0.6, 9.5], [x, a + 0.6, 9.5]]);
    }
    for (const x of [-54, -42, -30, -15, 0, 15, 30, 42, 54]) for (const z of [-6, 4.5]) b.beam(pl, x, 11.15, z, x, wy(x) - 0.4 + (z + 7.5) / 17 * 0.6, z, 0.35);
  }, { ...BORDE, gap: 10, doorZ: 5.07 }],
  mi_torre: [(b) => {
    // torre de control de carrera: fuste de hormigón, cabina acristalada en voladizo, semáforo de salida y antenas en la azotea
    const c = 0xc4c0b6, rj = 0xff3a2a;
    b.box(CONC, 0, 0, 0, 7, 3.2, 7).box(0x1c1e22, 0, 0, 3.52, 1.6, 2.3, 0.08).box(c, 0, 3.2, 0, 4.4, 17.2, 4.4);
    for (const d of [0, 1, 3]) { const D = DIRS[d]; b.box(GLASSD, D[0] * 2.22, 5, D[2] * 2.22, D[0] ? 0.1 : 0.8, 12.6, D[0] ? 0.8 : 0.1); }
    b.p4(c, 0, 20.4, 0, 4.4, 4.4, 0, 21.6, 0, 8.2, 8.2).p4(0xe4e8ec, 0, 21.6, 0, 8.2, 8.2, 0, 25.2, 0, 9, 9, W).box(WHITE, 0, 25.2, 0, 9.4, 0.45, 9.4);
    b.box(0x1c1e22, 0, 18.6, 2.3, 3.6, 1, 0.3);
    for (let i = 0; i < 5; i++) b.box(rj, -1.36 + i * 0.68, 18.87, 2.48, 0.45, 0.45, 0.08, 1);
    b.box(GREY, -2, 25.65, -1.5, 3, 1.3, 2.6).beam(WHITE, 2, 25.65, 1, 2, 30, 1, 0.3, 0, 0.1).box(rj, 2, 29.7, 1, 0.3, 0.3, 0.3, 1).beam(WHITE, 0.6, 28, 1, 3.4, 28, 1, 0.12)
      .beam(GREY, -3, 25.65, 3, -3, 28.4, 3, 0.16, 0, 0.06).lat(WHITE, -2.2, 26.95, -1.5, [[0.1, 0], [0.9, 0.35], [1.15, 0.8]], 8);
  }, { ...BORDE, gap: 6 }],
  mi_marcador: [(b) => {
    // torre marcador: pilar oscuro y esbelto con una fila de casillas luminosas por posición en sus cuatro caras y el cuentavueltas arriba
    const c = 0x20232a;
    b.box(CONC, 0, 0, 0, 4, 1.2, 4).box(c, 0, 1.2, 0, 2.8, 26.3, 2.8).box(c, 0, 27.5, 0, 3.8, 3, 3.8).pyr(0x34383f, 0, 30.5, 0, 3.8, 3.8, 0.9).beam(GREY, 0, 31.2, 0, 0, 32, 0, 0.2).box(0xff3a2a, 0, 31.6, 0, 0.36, 0.3, 0.36, 1);
    for (let d = 0; d < 4; d++) {
      const D = DIRS[d], q = (col, u, y, w, h, e = 1.43) => b.box(col, D[0] * e + D[3] * u, y, D[2] * e + D[5] * u, D[0] ? 0.1 : w, h, D[0] ? w : 0.1, 1);
      for (let k = 0; k < 16; k++) { const y = 25.2 - k * 1.45; q(0xfff0c8, -0.75, y, 0.7, 1); q(k < 3 ? 0xffd040 : 0xffa028, 0.45, y, 1.5, 1); }
      q(0xff5a30, 0, 28.1, 2.9, 1.8, 1.93);
    }
  }, BORDE],
  mi_pagoda: [(b) => {
    // torre de control escalonada tipo pagoda: nueve plantas acristaladas que se estrechan hacia arriba, cada una con su alero volado, linterna y mástil
    const gl = 0xd4dade, mt = 0x363c44, fh = 3.6;
    for (let k = 0; k < 9; k++) {
      const w = 19 - k * 1.45, d = 13 - k * 0.9, y = k * fh;
      b.box(gl, 0, y, 0, w, fh, d, W).p4(mt, 0, y + fh - 0.2, 0, w + 1, d + 1, 0, y + fh + 0.3, 0, w + 3, d + 3);
    }
    b.box(gl, 0, 32.7, 0, 4.6, 3.3, 3.8, W).p4(mt, 0, 36, 0, 7, 6, 0, 37.4, 0, 0.8, 0.8).beam(WHITE, 0, 37.4, 0, 0, 46, 0, 0.5, 0, 0.14).beam(WHITE, -1.6, 42, 0, 1.6, 42, 0, 0.14).box(0xff3a2a, 0, 45.6, 0, 0.4, 0.4, 0.4, 1);
  }, { ...BORDE, gap: 8 }],

  // ───────── Monumentos ─────────
  mi_casino: [(b) => {
    // casino Belle Époque: fachada crema con tres grandes arcos y marquesina, reloj, dos torrecillas con cúpulas de cobre verde, cúpula central y jardín con palmeras
    const c = 0xf0e4c8, d = 0xd6c6a0, sl = 0x5a6670, vn = 0x3a3630, ir = 0x2c3a34;
    b.box(c, 0, 0, -4, 30, 20, 20).box(d, 0, 20, -4, 31, 1, 21).box(d, 0, 0, 6.3, 30.6, 1.2, 0.8);
    for (const s of [-1, 1]) {
      b.box(c, s * 27, 0, -5, 24, 15, 16).box(d, s * 27, 15, -5, 24.8, 0.8, 16.8).p4(sl, s * 27, 15.8, -5, 24, 16, s * 27, 19.8, -5, 19, 9);
      for (let i = 0; i < 4; i++) { const x = s * (18.6 + i * 5.6); b.box(vn, x, 2.2, 3.02, 2.8, 7.4, 0.12, W).disc(vn, x, 9.6, 3.1, 1.4, 0, W).box(d, x, 1.4, 3.2, 3.6, 0.6, 0.5); }
      // torrecilla
      const x = s * 12.4;
      b.box(c, x, 0, 4.4, 6.4, 27, 6.4).box(d, x, 27, 4.4, 7.4, 0.8, 7.4).box(c, x, 27.8, 4.4, 5, 3.6, 5).box(d, x, 31.4, 4.4, 5.8, 0.6, 5.8);
      for (const k of [0, 1, 3]) { const D = DIRS[k]; b.box(vn, x + D[0] * 2.52, 28.3, 4.4 + D[2] * 2.52, D[0] ? 0.1 : 1.6, 2.5, D[0] ? 1.6 : 0.1, W); }
      b.lat(COPPER, x, 32, 4.4, [[3.1, 0], [3.2, 1.6], [2.5, 3.8], [1.3, 5.2], [0.6, 5.6]], 8).cyl(c, x, 37.6, 4.4, 0.7, 1.5, 8).cone(COPPER, x, 39.1, 4.4, 0.9, 2.2, 8).beam(GOLD, x, 41.3, 4.4, x, 43, 4.4, 0.22, 1);
      b.box(vn, x, 3, 7.62, 2.2, 6, 0.1, W).box(vn, x, 14, 7.62, 2.2, 5, 0.1, W).box(d, x, 12, 7.7, 6.8, 0.7, 0.5);
    }
    for (const x of [-8.2, 0, 8.2]) b.box(vn, x, 1.2, 6.02, 5.2, 8.6, 0.12, W).disc(vn, x, 9.8, 6.1, 2.6, 0, W).disc(vn, x, 16.8, 6.05, 1.3, 0, W);
    for (const x of [-4.1, 4.1]) b.box(d, x, 1.2, 6.2, 1.5, 18.8, 0.6);
    b.box(d, 0, 13.6, 6.1, 18, 0.9, 0.5);
    // ático del reloj, frontón y cúpula central
    b.box(c, 0, 21, 4.6, 13, 6.4, 3).disc(vn, 0, 24.2, 6.15, 2.7).disc(0xfff6dc, 0, 24.2, 6.22, 2.2, 0, 1).box(DARK, 0, 24.2, 6.3, 0.2, 1.6, 0.05).box(DARK, 0.55, 24.1, 6.3, 1.1, 0.2, 0.05).p4(d, 0, 27.4, 4.6, 14, 3.6, 0, 29.6, 4.6, 4, 3.6);
    b.cyl(c, 0, 21, -5, 8.6, 3.4, 12).lat(COPPER, 0, 24.4, -5, [[9, 0], [8.7, 3.4], [6.6, 7.4], [3.2, 9.8], [1.3, 10.4]], 12).cyl(c, 0, 34.8, -5, 1.3, 2, 8).cone(COPPER, 0, 36.8, -5, 1.6, 2.6, 8).beam(GOLD, 0, 39.4, -5, 0, 41.5, -5, 0.25, 1);
    // marquesina de hierro y vidrio, escalinata y jardín
    b.hex(0xa8c4cc, [[-13.5, 7.9, 6.4], [13.5, 7.9, 6.4], [13.5, 6.9, 11.6], [-13.5, 6.9, 11.6], [-13.5, 8.2, 6.4], [13.5, 8.2, 6.4], [13.5, 7.2, 11.6], [-13.5, 7.2, 11.6]]).box(ir, 0, 6.8, 11.6, 27.4, 0.5, 0.3);
    for (const x of [-13, -4.4, 4.4, 13]) b.beam(ir, x, 0.8, 11.3, x, 6.9, 11.3, 0.3);
    b.box(d, 0, 0, 10, 30, 0.8, 8).box(0x5a9a44, 0, 0, 27, 56, 0.35, 22).box(0xe0d4b4, 0, 0.05, 27, 6, 0.36, 22).box(0xe0d4b4, 0, 0.05, 27, 56, 0.36, 5);
    b.cyl(d, 0, 0.3, 27, 4.4, 0.9, 12).cyl(0x7fb8cc, 0, 1.2, 27, 3.8, 0.12, 12).lat(0xdfeef4, 0, 1.3, 27, [[0.5, 0], [0.2, 3], [0, 3.4]], 6);
    for (const s of [-1, 1]) for (const z of [20.5, 33.5]) b.box(z > 30 ? 0xd8432a : 0xe8b830, s * 15.5, 0.35, z, 15, 0.3, 3);
    for (const [x, z, h] of [[-25, 18, 10], [25, 18, 10], [-25, 36, 9], [25, 36, 9], [-8, 36.5, 8], [8, 36.5, 8], [-19, 11, 11], [19, 11, 11]]) palma(b, x, z, h);
  }, { plaza: 0xcfc4a8 }],
  mi_yates: [(b) => {
    // cinco yates de distinta eslora amarrados de popa a un pantalán de madera con sus farolas (modelados a escala 1:1,8: al ser bajos, monument() los agranda)
    b.box(0xa08a68, 0, -0.5, 3, 40, 1.3, 2.6);
    for (let x = -18; x <= 18; x += 6) b.cyl(0x4a4038, x, -0.6, 4.5, 0.28, 2.2, 6);
    for (let x = -15; x <= 15; x += 10) b.beam(GREY, x, 0.8, 3.9, x, 2.7, 3.9, 0.1).box(LIGHT, x, 2.7, 3.9, 0.3, 0.25, 0.3, 1);
    [[-14.4, 17, 3.8, 2, WHITE], [-7.4, 22, 4.4, 3, 0x1c2a44], [0, 19, 4, 2, WHITE], [7.6, 25, 4.8, 3, WHITE], [14.8, 15, 3.5, 2, 0xdfe4e8]].forEach(([x, L, B, n, hull]) => { yate(b, x, 1.2, L, B, n, hull); b.box(0x8a8478, x, 0.75, 1.5, 0.6, 0.08, 1); });
  }, { sea: 1 }],
  mi_roca: [(b) => {
    // peñón de roca con casas ocres en la ladera y, arriba, un palacio almenado de torres cuadradas tras su muralla
    const rk = 0x8f8676, rk2 = 0x7d7566, pal = 0xead9b2, tw = 0xdcc79c, vn = 0x4a4034, P = [[56, -3], [50, 8], [45, 22], [41, 40], [37, 51], [0, 55]], OC = [0xd9a860, 0xe0b478, 0xcf9550, 0xe8c890, 0xd88a5a];
    b.lat(rk, 0, 0, 0, P, 9, 0, { sx: 1.45, a0: 0.2, a1: 0.2 + TAU }).lat(0x6a8450, 0, 54.4, 0, [[35, 0], [30, 0.9], [0, 1.2]], 9, 0, { sx: 1.45, a0: 0.2, a1: 0.2 + TAU });
    b.lat(rk2, -58, 0, 8, [[30, -3], [26, 12], [20, 28], [12, 36], [0, 38]], 7, 0, { sx: 1.2 }).lat(rk2, 62, 0, -4, [[28, -3], [24, 14], [17, 30], [9, 40], [0, 42]], 7, 0, { a0: 0.5, a1: 0.5 + TAU }).lat(0x9a917f, 10, 0, 34, [[26, -3], [22, 8], [14, 16], [0, 19]], 7, 0, { sx: 1.5, a0: 0.9, a1: 0.9 + TAU });
    // casas escalonadas en la ladera que mira a la carretera
    [[0.2, 7, 7, 6], [0.3, 6, 8, 7], [0.4, 8, 7, 6], [0.52, 6, 9, 7], [0.63, 8, 7, 6], [0.72, 6, 8, 7], [0.81, 7, 7, 6], [0.25, 15, 7, 6], [0.36, 16, 6, 7], [0.47, 15, 8, 6], [0.58, 16, 7, 7], [0.69, 15, 7, 6], [0.78, 16, 6, 6], [0.33, 24, 6, 6], [0.45, 25, 7, 5], [0.57, 24, 6, 6], [0.68, 25, 6, 5]].forEach(([t, y, w, h], i) => {
      const q = rad(P, y) * 0.94 - 1.5, x = Math.cos(t * Math.PI) * q * 1.45, z = Math.sin(t * Math.PI) * q;
      b.box(OC[i % 5], x, y - 5, z, w, h + 5, w * 0.8).p4(ROOF, x, y + h, z, w + 0.8, w * 0.8 + 0.8, x, y + h + 1.5, z, w * 0.5, 0.3).box(vn, x, y + h * 0.45, z + w * 0.4, w * 0.5, 1.3, 0.12);
    });
    // palacio: muralla almenada, cuerpo principal y torres cuadradas
    b.box(tw, 0, 53, 13, 80, 6, 2).box(pal, 0, 54, 1, 62, 10, 14).p4(ROOF, 0, 64, 1, 63, 15, 0, 66.5, 1, 58, 5);
    for (let x = -39; x <= 39; x += 4) b.box(tw, x, 59, 13.6, 2, 1.2, 0.8);
    for (let x = -27; x <= 27; x += 4.5) b.box(vn, x, 59.6, 8.05, 1.3, 2.4, 0.1);
    for (const [x, z, w, h] of [[-33, 7, 9, 17], [-11, 9, 7, 13], [13, 9, 8, 21], [33, 6, 9, 15]]) {
      b.box(tw, x, 54, z, w, h, w).box(vn, x, 54 + h * 0.62, z + w / 2, w * 0.22, h * 0.14, 0.12);
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) if (sx || sz) b.box(tw, x + sx * (w / 2 - 0.8), 54 + h, z + sz * (w / 2 - 0.8), 1.6, 1.5, 1.6);
    }
    b.beam(WHITE, 13, 76.5, 9, 13, 83, 9, 0.4).box(0xc23a2e, 15.2, 80, 9, 4, 2.6, 0.2);
  }, { plaza: 0 }],
  mi_castillo: [(b) => {
    // colina boscosa con las ruinas de un castillo medieval: torre del homenaje redonda y desmochada, torre de la puerta, hastial y lienzos de muralla rotos
    const r = azar(23), P = [[58, -3], [48, 8], [35, 19], [21, 26], [10, 29.5], [0, 30.5]], st = 0xa39a88, st2 = 0x8f8674, hu = 0x2a2620, vd = [0x2f5a34, 0x3a6a3a, 0x2a4f30, 0x47743e];
    b.lat(0x3f6a3a, 0, 0, 0, P, 12, 0, { sx: 1.25 });
    for (let i = 0; i < 56; i++) { const a = r() * TAU, q = 27 + r() * 27, h = 7 + r() * 5; b.cone(vd[i % 4], Math.cos(a) * q * 1.25, alt(P, q) - 1.5, Math.sin(a) * q, 2.4 + h * 0.22, h + 1.5, 6); }
    b.at(0, 26.5, 0, 1.35, (c) => {
      c.lat(st, -3, 2, -2, [[5.9, 0], [5.3, 4], [5.3, 23], [0, 23]], 12).lat(st, -3, 25, -2, [[5.3, 0], [5.3, 3.4], [4.4, 3.4], [4.4, 0]], 12, 0, { a0: 0.6, a1: 4.4 });
      c.box(st, -3 + Math.cos(0.6) * 4.85, 25, -2 + Math.sin(0.6) * 4.85, 1.2, 2, 1.2).box(st, -3 + Math.cos(4.4) * 4.85, 25, -2 + Math.sin(4.4) * 4.85, 1.2, 2.6, 1.2);
      for (const y of [11, 18]) c.box(hu, -3, y, 3.3, 0.7, 2, 0.2);
      const V = [[-20, 8], [-8, 15], [8, 14], [20, 7], [22, -8], [10, -15], [-10, -14], [-21, -6]], HH = [[9, 7], [7, 3], [5, 10], [10, 6], [6, 2], [4, 8], [8, 5], [3, 9]];
      V.forEach(([x, z], i) => { const [x1, z1] = V[(i + 1) % 8]; muro(c, i % 2 ? st2 : st, x, z, x1, z1, -4, HH[i][0] + 4, HH[i][1] + 4); });
      c.box(st2, 16, -3, 11, 7, 16, 7).box(st2, 14.4, 13, 9.4, 3.8, 3.6, 3.8).box(st2, 18, 13, 13, 3, 1.5, 3).box(hu, 16, 1.6, 14.52, 2.6, 4, 0.1);
      c.p4(st, 5, 0, -8, 14, 1.4, 5, 15, -8, 3, 1.4);
      for (const x of [1, 5, 9]) c.box(hu, x, 4.5, -8, 1.4, 2.6, 1.6);
    });
  }, { plaza: 0 }],
  mi_cumbre: [(b) => {
    // cima de alta montaña: peñascos de granito rojizo con neveros, refugio bajo de piedra y cristal y el cartel de madera de la cumbre («4302 m»)
    const g1 = 0xb07860, g2 = 0x9c6850, g3 = 0xbf8a70, nv = 0xf2f5f8, pd = 0x93867a, ps = 0x9a8c7a, P = [[38, -3], [31, 6], [22, 14], [12, 20], [0, 22.5]], r = azar(41), H = (x, z) => alt(P, Math.hypot(x / 1.25, z));
    b.lat(g1, 0, 0, 0, P, 9, 0, { sx: 1.25, a0: 0.3, a1: 0.3 + TAU });
    for (const [x, z, R, h, n, col] of [[-12, -5, 9, 9.5, 5, g2], [-3, -11, 7, 8, 6, g3], [-21, 3, 7, 7, 5, g3], [14, -8, 8, 8.5, 5, g2], [25, 3, 6, 6, 5, g3], [-29, -6, 6.5, 6, 6, g2], [5, -18, 7, 6, 5, g3], [-22, 16, 5, 4.5, 5, g2], [32, -9, 5, 5, 5, g3], [-9, 22, 4.5, 4, 5, g3], [32, 14, 4.5, 4, 5, g2]]) {
      const a = r() * 3;
      b.lat(col, x, H(x, z) - 2, z, [[R, 0], [R * 0.72, h * 0.5 + 2], [R * 0.36, h * 0.88 + 2], [0, h + 2]], n, 0, { sx: 1.2, a0: a, a1: a + TAU });
    }
    for (const [x, z, R, sx] of [[-6, 13, 6, 1.8], [15, 9, 4, 1.6], [-26, 9, 5, 1.4], [6, -8, 5, 1.6], [-18, -12, 6, 1.5], [26, -5, 4.5, 1.7], [-35, 2, 4, 1.3], [-14, 26, 4, 1.6], [0, 30, 3.5, 2]])
      b.lat(nv, x, H(x, z) - 0.9, z, [[R * 0.9, -3], [R, 0], [R * 0.84, 0.7], [0, 1.1]], 7, 0, { sx });
    // cartel de la cumbre
    for (const s of [-1, 1]) b.box(0x4a3020, s * 2.3, 21.5, 2, 0.45, 6.4, 0.45);
    b.box(WOOD, 0, 25, 2, 5.8, 2.6, 0.3).box(0x4a3020, 0, 27.6, 2, 6.4, 0.3, 0.9);
    rotulo(b, 0xf4f0e4, '4302 m', (u, v, n) => [u, 25.6 + v, 2.15 + n], 0, 0.62, 1.4, 0.28, 0.2, 0.08);
    // refugio sobre su terraza de piedra
    b.box(pd, 14, 4, 17.5, 20, 10, 9).box(ps, 14, 14, 17, 16, 0.9, 6).box(GLASS, 14, 14.9, 17, 15.6, 1.8, 5.6).box(0x6a5e54, 14, 16.7, 17, 17.4, 0.55, 7.4).box(ps, 18.5, 17.25, 16, 1.3, 1.6, 1.3);
    for (let x = 6.4; x <= 21.7; x += 2.5) b.box(ps, x, 14.9, 19.9, 0.7, 1.8, 0.4);
    b.box(ps, 14, 14.9, 14.2, 16, 1.8, 0.4).box(0x3a2a20, 13.9, 14, 19.95, 1.5, 2.3, 0.4);
  }, { plaza: 0 }],
  mi_noria: [(b) => {
    // noria grande de feria: aro con radios, cabinas de colores con las ventanas encendidas, bombillas en el aro, soportes en A a los dos lados y taquilla
    const R = 28, cy = R + 7, st = 0xe8ecf0, COL = [0xd8432a, 0xe8b830, 0x2f6fb0, 0x3a9a5a, 0xe07a30, 0xc23a8a, 0x30a8b8, 0x7a4ab0];
    wheel(b, R, st, 0xfff0c8);
    for (let j = 0; j < 16; j++) {
      const a = j / 16 * TAU, x = Math.cos(a) * (R + 2.2), y = cy + Math.sin(a) * (R + 2.2) - 1.5;
      b.box(COL[j % 8], x, y - 0.15, 0, 3.7, 1.25, 3.7).box(COL[j % 8], x, y + 2.75, 0, 3.9, 0.55, 3.9);
    }
    for (let j = 0; j < 32; j++) { const a = (j + 0.5) / 32 * TAU; b.box(0xfff0c8, Math.cos(a) * R, cy + Math.sin(a) * R - 0.3, 0.7, 0.6, 0.6, 0.3, 1); }
    for (const s of [-1, 1]) b.beam(st, 0, cy, 3, s * R * 0.42, 2, R * 0.5, R * 0.05);
    b.beam(st, 0, cy, -3, 0, cy, 3.4, 1.8).disc(0xd8432a, 0, cy, 3.45, 2.6).disc(0xe8b830, 0, cy, 3.5, 1.3, 0, 1);
    b.box(CONC, 0, 0, R * 0.36, R * 1.1, 2, R * 0.52).box(CONC, 6, 0, 18.4, 12, 1, 2);
    b.box(0xd8432a, -9, 2, 14, 6, 3.2, 4).pyr(0xe8b830, -9, 5.2, 14, 7, 5, 2).box(LIGHT, -9, 3.2, 16.02, 3, 1.2, 0.08, 1);
  }],
  mi_letras: [(b) => {
    // ladera de monte con el rótulo «MOUNT PANORAMA» en letras blancas gigantes tendidas sobre la hierba, en dos líneas (a escala 1:1,8: monument() lo agranda)
    const gr = 0x8a9a52, gr2 = 0x7a8c4a, T = 40 * Math.PI / 180, S = Math.sin(T), C = Math.cos(T), M = (u, v, n) => [u, v * S + n * C, 12 - v * C + n * S], r = azar(9);
    const top = 23 * S, zt = 12 - 23 * C, zb = 12 + 3 * C / S, Q = [[30, -3], [26, 9], [16, 19], [0, 23]];
    b.hex(gr, [[-38, -3, zb], [38, -3, zb], [38, -3, -40], [-38, -3, -40], [-30, top, zt], [30, top, zt], [30, top, zt - 8], [-30, top, zt - 8]]).lat(gr2, 0, 0, -32, Q, 9, 0, { sx: 1.7 });
    for (const s of [-1, 1]) b.lat(gr2, s * 37, 0, -9, [[15, -3], [13, 6], [7, 12], [0, 13.5]], 9, 0, { sz: 1.5 });
    rotulo(b, 0xf6f6f0, 'PANORAMA', M, 2.6, 4.2, 6.2, 1.3, 1.15, 0.45);
    rotulo(b, 0xf6f6f0, 'MOUNT', M, 11.6, 4.2, 6.2, 1.3, 1.15, 0.45);
    for (let i = 0; i < 12; i++) { const x = -32 + i * 5.6 + r() * 3, z = zt - 1.5 - r() * 4; mata(b, i % 3 ? 0x4f6e3c : 0x5f7a42, x, top - 1.2, z, 2.4 + r() * 1.6, 3.4 + r() * 2.4); }
    for (let i = 0; i < 12; i++) { const a = (0.12 + 0.76 * r()) * Math.PI, q = 7 + r() * 17; mata(b, i % 2 ? 0x46663a : 0x587a40, Math.cos(a) * q * 1.7, alt(Q, q) - 0.8, -32 + Math.sin(a) * q, 2.6 + r() * 2, 3.6 + r() * 2.6); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) mata(b, 0x4f6e3c, s * (33 + r() * 10), 10.5 - i * 2.6, -5 + i * 4.5 - r() * 3, 2.4 + r() * 1.5, 3.4 + r() * 2);
  }, { plaza: 0 }],
  mi_peralte: [(b) => {
    // tramo en ruinas de un viejo óvalo peraltado: losa curva de hormigón inclinada 35° sobre pilares, con chorreras, musgo y maleza, un paño hundido y el quitamiedos oxidado en lo alto
    const B = 35 * Math.PI / 180, sb = Math.sin(B), cb = Math.cos(B), Ri = 52, w = 20, zc = 60, n = 16, A0 = -0.6, dA = 1.2 / n, ox = 0x9a4a22, hc = [0xa8a294, 0x9c968a, 0xb0aa9c], pil = 0x8f897d, r = azar(17);
    const Pt = (a, s, e = 0) => { const q = Ri + s * cb - e * sb; return [Math.sin(a) * q, 0.5 + s * sb + e * cb, zc - Math.cos(a) * q]; };
    const losa = (col, a0, a1, s0, s1, e0, e1) => b.hex(col, [Pt(a0, s0, e0), Pt(a1, s0, e0), Pt(a1, s1, e0), Pt(a0, s1, e0), Pt(a0, s0, e1), Pt(a1, s0, e1), Pt(a1, s1, e1), Pt(a0, s1, e1)]);
    for (let j = 0; j <= n; j++) {
      const a = A0 + j * dA, hi = j > 0 && j < n;
      for (const s of hi ? [w - 2, w * 0.5] : [w * 0.5]) { const p = Pt(a, s, -0.8); b.box(pil, p[0], 0, p[2], 1.2, p[1], 1.2); }
      b.beam(pil, ...Pt(a, 0.5, -1.2), ...Pt(a, hi ? w - 1 : w * 0.55, -1.2), 0.8);
      if (j === n) break;
      const top = j === 0 ? 10 : j === n - 1 ? 13 : w;      // los extremos, rotos
      if (j === 11) { losa(hc[1], a, a + dA, -0.6, 4.5, -0.8, 0); continue; }      // paño hundido: sólo queda el arranque
      losa(hc[j % 3], a, a + dA, -0.6, top, -0.8, 0);
      losa(0x77736a, a + dA * (0.1 + r() * 0.5), a + dA * (0.3 + r() * 0.6), top * (0.25 + r() * 0.3), top - 0.2, 0, 0.1);      // chorreras
      losa(0x6f7a4c, a + dA * r() * 0.4, a + dA * (0.5 + r() * 0.5), 0, 1.5 + r() * 3.5, 0, 0.12);      // musgo
      if (j % 3 !== 1) losa(0xd4d0c4, a + dA * 0.1, a + dA * 0.8, 5.4, 5.9, 0, 0.09);      // restos de la línea blanca
      if (j % 4 === 2) losa(0x4f7a3a, a + dA * 0.2, a + dA * 0.7, top - 4 - r() * 3, top + 0.4, 0, 0.3);      // hiedra
      if (top < w) continue;
      if (j !== 10 && j !== 4) for (const e of [0.5, 1]) b.beam(ox, ...Pt(a, w - 0.5, e), ...Pt(a + dA, w - 0.5, e), 0.32);
      b.beam(ox, ...Pt(a, w - 0.5, 0), ...Pt(a, w - 0.5, 1.2), 0.26).beam(ox, ...Pt(a + dA, w - 0.5, 0), ...Pt(a + dA, w - 0.5, 1.2), 0.26);
    }
    b.beam(ox, ...Pt(A0 + 10 * dA, w - 0.5, 1), ...Pt(A0 + 10.8 * dA, w - 3.5, 0.3), 0.32);      // tramo de quitamiedos caído
    // cascotes del paño hundido, con un árbol que ha crecido entre ellos, y maleza al pie
    const g = Pt(A0 + 11.5 * dA, 9, 0), g2 = Pt(A0 + 11.4 * dA, 3, 0);
    b.hex(hc[0], [[g[0] - 2.4, 0, g[2] - 2], [g[0] + 2.4, 0, g[2] - 2.6], [g[0] + 2.8, 0, g[2] + 2], [g[0] - 2, 0, g[2] + 2.4], [g[0] - 2.4, 2.2, g[2] - 2], [g[0] + 2.4, 0.9, g[2] - 2.6], [g[0] + 2.8, 0.7, g[2] + 2], [g[0] - 2, 1.6, g[2] + 2.4]]);
    b.box(hc[2], g2[0] - 1, 0, g2[2] + 6, 4, 0.8, 3).beam(0x5a4632, g[0] + 1, 0, g[2] - 6, g[0] + 1.6, 7, g[2] - 6.5, 0.6, 0, 0.3);
    mata(b, 0x4a7a3a, g[0] + 1.6, 6.4, g[2] - 6.5, 3.6, 5);
    for (let j = 0; j < 12; j++) { const p = Pt(A0 + (j + r()) * dA * 1.3, -2.5 - r() * 3, 0); mata(b, j % 2 ? 0x5a8440 : 0x4a7436, p[0], 0, p[2], 1.6 + r() * 1.6, 1.6 + r() * 1.8); }
  }, { plaza: 0 }],
  mi_hangar: [(b) => {
    // aeródromo de los años 40: hangar de bóveda de chapa ondulada con sus portones, torre de control baja con mirador y manga de viento, y un caza de hélice aparcado delante
    const ch = [0x7f8a80, 0x6f7a72], a = 18, h = 11, zf = 15, n = 12, tp = 0x8a9488, pt = 0x4f5f54, cr = 0xd8d0bc;
    const arc = (i, k = 1) => { const t = i / n * Math.PI; return [-Math.cos(t) * a * k, Math.sin(t) * h * k]; };
    for (let i = 0; i < n; i++) {
      const [x0, y0] = arc(i), [x1, y1] = arc(i + 1), [u0, v0] = arc(i, 0.975), [u1, v1] = arc(i + 1, 0.975);
      for (let j = 0; j < 10; j++) { const z0 = -zf + j * 3, z1 = z0 + 3; b.hex(ch[j % 2], [[u0, v0, z0], [u1, v1, z0], [u1, v1, z1], [u0, v0, z1], [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]]); }
      for (const z of [-zf + 0.4, zf - 0.1]) b.hex(tp, [[u0, 0, z - 0.3], [u1, 0, z - 0.3], [u1, 0, z], [u0, 0, z], [u0, v0, z - 0.3], [u1, v1, z - 0.3], [u1, v1, z], [u0, v0, z]]);
    }
    b.box(0x14161a, 0, 0, zf - 0.04, 20, 7.6, 0.1).box(0x5a6058, 0, 7.6, zf + 0.15, 24, 0.4, 0.5);
    for (const [x, z] of [[-7.6, 0.12], [-2.6, 0.12], [7.6, 0.12], [4.9, 0.32]]) b.box(pt, x, 0, zf + z, 4.9, 7.5, 0.15).box(0x9ab0b8, x, 5, zf + z + 0.08, 3.6, 1.1, 0.05);
    // torre de control
    b.box(cr, 30, 0, 8, 10, 6.4, 8).box(CONC, 30, 6.4, 8, 10.8, 0.35, 8.8).box(0x3a2a20, 27, 0, 12.02, 1.3, 2.3, 0.08);
    for (const y of [1.5, 4.2]) for (let x = 26.4; x <= 33.7; x += 1.8) if (y > 2 || x > 28) b.box(0x2c3644, x, y, 12.02, 1.2, 1.4, 0.08);
    for (const s of [-1, 1]) b.box(WHITE, 30, 7.5, 8 + s * 4.3, 10.6, 0.1, 0.1).box(WHITE, 30 + s * 5.3, 7.5, 8, 0.1, 0.1, 8.6);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(WHITE, 30 + sx * 5.3, 6.75, 8 + sz * 4.3, 0.1, 0.8, 0.1).box(WHITE, 30 + sx * 2.4, 7.65, 7 + sz * 2.1, 0.2, 1.7, 0.2);
    b.box(WHITE, 30, 6.75, 7, 5, 0.9, 4.4).box(0x6f93ad, 30, 7.65, 7, 4.7, 1.7, 4.1).box(0x6a7068, 30, 9.35, 7, 5.6, 0.3, 5).beam(WHITE, 31.6, 9.65, 6, 31.6, 14, 6, 0.16, 0, 0.08);
    b.beam(WHITE, 40, 0, 15, 40, 7.2, 15, 0.2).beam(0xe8622a, 40, 6.9, 15, 43.4, 6.5, 15, 0.9, 0, 0.35);
    b.at(-5, 0, 31, 1.3, avion);
  }],
};
