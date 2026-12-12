// Monumentos y edificios característicos de cada ciudad, modelados con piezas
// sencillas (prismas, cuerpos de revolución, vigas y discos). Medidas en metros,
// con el origen en el suelo y la fachada principal mirando a +Z.
// Atributo glow por vértice: 0 = nada, 0.35 = arcadas, 0.5 = ventanas, 1 = luz propia.
import * as THREE from '../vendor/three.min.js';

const _col = new THREE.Color(), cache = new Map();
const lin = (hex) => { let c = cache.get(hex); if (!c) { _col.setHex(hex); c = [_col.r, _col.g, _col.b]; cache.set(hex, c); } return c; };
const TAU = Math.PI * 2;
const DIRS = [[0, 0, 1, 1, 0, 0], [1, 0, 0, 0, 0, -1], [0, 0, -1, -1, 0, 0], [-1, 0, 0, 0, 0, 1]];   // normal y eje horizontal de cada cara

class Builder {
  constructor() { this.P = []; this.N = []; this.C = []; this.G = []; this.t = [0, 0, 0, 1]; }
  _v(p, n, c, g) {
    const t = this.t;
    this.P.push(p[0] * t[3] + t[0], p[1] * t[3] + t[1], p[2] * t[3] + t[2]); this.N.push(n[0], n[1], n[2]); this.C.push(c[0], c[1], c[2]); this.G.push(g);
  }
  // Cuadrilátero con normales dadas (o plana si n es null). ref: punto interior para orientar la cara.
  _quad(a, b, c, d, col, g, n, ref) {
    const P = [a, b, c, d]; let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); }
    const l = Math.hypot(nx, ny, nz); if (l < 1e-7) return;
    nx /= l; ny /= l; nz /= l;
    let flip = false;
    if (n) flip = nx * n[0][0] + ny * n[0][1] + nz * n[0][2] < 0;
    else if (ref) flip = nx * ((a[0] + b[0] + c[0] + d[0]) / 4 - ref[0]) + ny * ((a[1] + b[1] + c[1] + d[1]) / 4 - ref[1]) + nz * ((a[2] + b[2] + c[2] + d[2]) / 4 - ref[2]) < 0;
    const f = flip && !n ? [-nx, -ny, -nz] : [nx, ny, nz], N = n || [f, f, f, f], o = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], cc = lin(col);
    for (const k of o) this._v(P[k], N[k], cc, g);
  }
  // Hexaedro: 4 puntos de la base y los 4 correspondientes de la tapa
  hex(col, p, g = 0) {
    const ref = [0, 0, 0]; for (const q of p) { ref[0] += q[0] / 8; ref[1] += q[1] / 8; ref[2] += q[2] / 8; }
    this._quad(p[0], p[1], p[2], p[3], col, g, null, ref); this._quad(p[4], p[5], p[6], p[7], col, g, null, ref);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this._quad(p[i], p[j], p[j + 4], p[i + 4], col, g, null, ref); }
    return this;
  }
  // Prisma de base rectangular (x0, z0, w0 × d0) a la altura y0 y tapa (x1, z1, w1 × d1) a y1
  p4(col, x0, y0, z0, w0, d0, x1, y1, z1, w1, d1, g = 0) {
    const r = (x, y, z, w, d) => [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]];
    return this.hex(col, [...r(x0, y0, z0, w0, d0), ...r(x1, y1, z1, w1, d1)], g);
  }
  box(col, x, y, z, w, h, d, g = 0) { return this.p4(col, x, y, z, w, d, x, y + h, z, w, d, g); }
  pyr(col, x, y, z, w, d, h, g = 0) { return this.p4(col, x, y, z, w, d, x, y + h, z, 0, 0, g); }
  // Cuerpo de revolución: prof = [[radio, altura], …] de abajo arriba; n lados
  lat(col, x, y, z, prof, n = 12, g = 0, o = {}) {
    const a0 = o.a0 || 0, a1 = o.a1 == null ? TAU : o.a1, sx = o.sx || 1, sz = o.sz || 1, smooth = n >= 10, m = prof.length - 1, sn = [];
    for (let k = 0; k < m; k++) { const dr = prof[k + 1][0] - prof[k][0], dy = prof[k + 1][1] - prof[k][1], L = Math.hypot(dr, dy) || 1; sn.push([dy / L, -dr / L]); }
    const mix = (s, t) => { if (t < 0 || t >= m || !smooth) return sn[s]; const d = sn[s][0] * sn[t][0] + sn[s][1] * sn[t][1]; if (d < 0.5) return sn[s]; const r = sn[s][0] + sn[t][0], yy = sn[s][1] + sn[t][1], L = Math.hypot(r, yy); return [r / L, yy / L]; };
    for (let k = 0; k < m; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; if (r0 < 1e-4 && r1 < 1e-4) continue;
      const nb = mix(k, k - 1), nt = mix(k, k + 1);
      for (let j = 0; j < n; j++) {
        const a = a0 + (a1 - a0) * j / n, b = a0 + (a1 - a0) * (j + 1) / n, am = smooth ? a : (a + b) / 2, bm = smooth ? b : (a + b) / 2;
        const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        const P = (r, yy, c, s) => [x + r * c * sx, y + yy, z + r * s * sz], Nn = (q, ang) => [q[0] * Math.cos(ang), q[1], q[0] * Math.sin(ang)];
        this._quad(P(r0, y0, ca, sa), P(r0, y0, cb, sb), P(r1, y1, cb, sb), P(r1, y1, ca, sa), col, g, [Nn(nb, am), Nn(nb, bm), Nn(nt, bm), Nn(nt, am)]);
      }
    }
    return this;
  }
  cyl(col, x, y, z, r, h, n = 12, g = 0) { return this.lat(col, x, y, z, [[r, 0], [r, h], [0, h]], n, g); }
  cone(col, x, y, z, r, h, n = 12, g = 0) { return this.lat(col, x, y, z, [[r, 0], [0, h]], n, g); }
  dome(col, x, y, z, r, h, n = 12, g = 0) {
    const pr = []; for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI / 2; pr.push([r * Math.cos(a), h * Math.sin(a)]); }
    return this.lat(col, x, y, z, pr, n, g);
  }
  // Viga de sección cuadrada entre dos puntos
  beam(col, x0, y0, z0, x1, y1, z1, t, g = 0, t1 = t) {
    let dx = x1 - x0, dy = y1 - y0, dz = z1 - z0; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    let ux, uy, uz; if (Math.abs(dy) > 0.95) { ux = 1; uy = 0; uz = 0; } else { ux = -dz; uy = 0; uz = dx; const l = Math.hypot(ux, uz); ux /= l; uz /= l; }
    const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    const e = (x, y, z, s) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (ux * a + vx * b) * s / 2, y + (uy * a + vy * b) * s / 2, z + (uz * a + vz * b) * s / 2]);
    return this.hex(col, [...e(x0, y0, z0, t), ...e(x1, y1, z1, t1)], g);
  }
  // Disco vertical (esfera de reloj, rosetón) mirando a la cara dir: 0 = +Z, 1 = +X, 2 = −Z, 3 = −X
  disc(col, x, y, z, r, dir = 0, g = 0, n = 16) {
    const D = DIRS[dir], nn = [D[0], D[1], D[2]], cc = lin(col), p = (a) => [x + D[3] * Math.cos(a) * r, y + Math.sin(a) * r, z + D[5] * Math.cos(a) * r];
    for (let j = 0; j < n; j++) { this._v([x, y, z], nn, cc, g); this._v(p(j / n * TAU), nn, cc, g); this._v(p((j + 1) / n * TAU), nn, cc, g); }
    return this;
  }
  // Aro vertical en el plano XY
  ring(col, x, y, z, R, t, n = 28, g = 0) {
    for (let j = 0; j < n; j++) { const a = j / n * TAU, b = (j + 1) / n * TAU; this.beam(col, x + Math.cos(a) * R, y + Math.sin(a) * R, z, x + Math.cos(b) * R, y + Math.sin(b) * R, z, t, g); }
    return this;
  }
  // Ejecuta fn con el origen desplazado y la escala s
  at(x, y, z, s, fn) { const o = this.t; this.t = [o[0] + x * o[3], o[1] + y * o[3], o[2] + z * o[3], o[3] * s]; fn(this); this.t = o; return this; }
  bounds() {
    const P = this.P; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, H = 0, R = 0;
    for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); H = Math.max(H, P[i + 1]); R = Math.max(R, Math.hypot(P[i], P[i + 2])); }
    return { x0, x1, z0, z1, H, R };
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(this.G, 1));
    return g;
  }
}

// ───────── Colores ─────────
const STONE = 0xd8cdb4, SAND = 0xd6b98a, WHITE = 0xf0ece2, GREY = 0x9a9a98, DARK = 0x33363c, BRICK = 0xa8553c, ROOF = 0x8a4630, SLATE = 0x4a5560,
  COPPER = 0x6fae9a, GOLD = 0xe8b830, GLASS = 0x7fa8c8, GLASSD = 0x2c3644, CONC = 0xb8b4aa, ROCK = 0x7a7468, WOOD = 0x5a3a28, VERM = 0xd8432a, LIGHT = 0xfff0c8;
const W = 0.5, A = 0.35;   // ventanas y arcadas

// ───────── Piezas repetidas ─────────
// Torre de celosía sobre cuatro patas (H de alto, B de ancho en la base)
function lattice(b, col, H, B, col2 = col) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.p4(col, sx * B * 0.4, 0, sz * B * 0.4, B * 0.2, B * 0.2, sx * B * 0.2, H * 0.2, sz * B * 0.2, B * 0.13, B * 0.13);
    b.p4(col2, sx * B * 0.19, H * 0.22, sz * B * 0.19, B * 0.12, B * 0.12, sx * B * 0.075, H * 0.42, sz * B * 0.075, B * 0.075, B * 0.075);
  }
  b.box(col, 0, H * 0.2, 0, B * 0.58, H * 0.022, B * 0.58).box(col2, 0, H * 0.42, 0, B * 0.27, H * 0.02, B * 0.27);
  // arcos entre las patas
  for (const d of [0, 1]) for (const s of [-1, 1]) { const x = d ? 0 : s * B * 0.3, z = d ? s * B * 0.3 : 0; b.box(col, x, H * 0.155, z, d ? B * 0.5 : B * 0.04, H * 0.045, d ? B * 0.04 : B * 0.5); }
  const seg = [[0.44, 0.2], [0.6, 0.125], [0.76, 0.07], [0.92, 0.034]];
  for (let k = 0; k < 3; k++) b.p4(k % 2 ? col2 : col, 0, H * seg[k][0], 0, B * seg[k][1], B * seg[k][1], 0, H * seg[k + 1][0], 0, B * seg[k + 1][1], B * seg[k + 1][1]);
  b.box(col2, 0, H * 0.92, 0, B * 0.06, H * 0.025, B * 0.06, 1).beam(col, 0, H * 0.945, 0, 0, H, 0, B * 0.018, 1, B * 0.006);
}
// Noria: aro de radio R con el eje a la altura R + 7
function wheel(b, R, col, lamp) {
  const cy = R + 7;
  b.ring(col, 0, cy, 0, R, R * 0.035, 32, 0).ring(col, 0, cy, 0, R * 0.94, R * 0.015, 32, 0);
  for (let j = 0; j < 16; j++) {
    const a = j / 16 * TAU, c = Math.cos(a), s = Math.sin(a);
    b.beam(col, 0, cy, 0, c * R * 0.94, cy + s * R * 0.94, 0, R * 0.012);
    b.box(lamp, c * (R + 2.2), cy + s * (R + 2.2) - 1.5, 0, 3.4, 3, 3.4, 1);
  }
  b.cyl(col, 0, cy - 2, -2, 2.4, 4, 8);
  for (const s of [-1, 1]) b.beam(col, 0, cy, -3, s * R * 0.42, 0, -R * 0.5, R * 0.05);
  b.box(CONC, 0, 0, -R * 0.25, R * 1.1, 2, R * 0.7);
}
// Cuerpo de iglesia con cubierta a dos aguas a lo largo de Z
function nave(b, col, roof, x, z, w, h, d, rh = w * 0.4) { b.box(col, x, 0, z, w, h, d).p4(roof, x, h, z, w + 1, d + 1, x, h + rh, z, 0.2, d + 1); }
// Torre cuadrada con chapitel
function tower(b, col, roof, x, z, w, h, sh) { b.box(col, x, 0, z, w, h, w).pyr(roof, x, h, z, w + 0.8, w + 0.8, sh); }
// Esfinge tumbada mirando a +Z
function sphinx(b, col) {
  b.box(col, 0, 0, -8, 12, 9, 34).box(col, 0, 0, 8, 11, 13, 9).box(col, 0, 13, 9, 7, 8, 7).p4(col, 0, 12, 7, 12, 6, 0, 22, 7, 8, 5);
  for (const s of [-1, 1]) b.box(col, s * 4, 0, 19, 3.6, 3.2, 16);
}

// ───────── Catálogo ─────────
// id: [función que añade las piezas, opciones]. sea: va sobre el agua, en el lado del mar.
// plaza: color del suelo que lo rodea (0 = sin plaza).
const MON = {
  // España
  sagrada: [(b) => {
    const c = 0xb8a488; nave(b, c, 0x8a7a66, 0, 0, 36, 28, 64);
    for (const z of [30, -30]) for (const [x, h] of [[-17, 62], [-6, 74], [6, 74], [17, 62]]) b.lat(c, x, 0, z, [[3.6, 0], [3.4, h * 0.5], [2.4, h * 0.82], [0.9, h * 0.96], [0, h]], 8).cone(GOLD, x, h * 0.96, z, 1.5, 4, 8, 1);
    b.lat(c, 0, 0, -4, [[8, 0], [7.5, 50], [5.5, 80], [2, 94], [0, 98]], 8).beam(GOLD, 0, 96, -4, 0, 104, -4, 1.2, 1).beam(GOLD, -3, 100, -4, 3, 100, -4, 1, 1);
  }],
  glories: [(b) => { b.lat(0xb83a4a, 0, 0, 0, [[13, 0], [13, 26]], 16, W).lat(0x3a62c0, 0, 0, 0, [[13, 26], [13, 50], [11.6, 62], [8.5, 72], [4, 79], [0, 81]], 16, W); }],
  colon: [(b) => {
    b.box(STONE, 0, 0, 0, 18, 5, 18).cyl(STONE, 0, 5, 0, 6, 7, 8).cyl(0x5a5248, 0, 12, 0, 1.9, 38, 12).lat(0x5a5248, 0, 50, 0, [[1.9, 0], [3.4, 2], [3.4, 3.5], [0, 3.5]], 12);
    b.dome(GOLD, 0, 53.5, 0, 2.2, 2.2, 10).box(0x4a4a44, 0, 55.5, 0, 1.8, 6, 1.6).beam(0x4a4a44, 0.6, 60, 0.3, 3.6, 61.4, 2, 0.7);
  }],
  giralda: [(b) => {
    const c = 0xd9b98a; b.box(c, 0, 0, 0, 13.5, 50, 13.5);
    for (let k = 0; k < 4; k++) for (const d of [0, 1, 2, 3]) { const D = DIRS[d]; b.box(DARK, D[0] * 6.8, 9 + k * 10, D[2] * 6.8, D[0] ? 0.3 : 2, 4.5, D[0] ? 2 : 0.3); }
    b.box(WHITE, 0, 50, 0, 12, 10, 12, A).box(c, 0, 60, 0, 8.5, 7, 8.5).cyl(WHITE, 0, 67, 0, 3.4, 6, 8).dome(c, 0, 73, 0, 3.4, 3, 8).beam(GOLD, 0, 76, 0, 0, 83, 0, 1.1, 1, 0.5);
  }],
  oro: [(b) => {
    const c = 0xe2c48a; b.lat(c, 0, 0, 0, [[10, 0], [10, 24], [10.8, 24], [10.8, 27], [0, 27]], 12).lat(c, 0, 27, 0, [[5.4, 0], [5.4, 9], [6, 9], [6, 10.5], [0, 10.5]], 12);
    b.cyl(c, 0, 37.5, 0, 2.8, 6, 12).dome(GOLD, 0, 43.5, 0, 2.9, 3, 12, 1);
  }],
  plaza: [(b) => {
    const c = 0xc47a52; b.lat(c, 0, 0, 0, [[56, 0], [56, 13], [52, 16], [48, 13], [48, 0]], 20, A, { a0: Math.PI, a1: TAU });
    for (const s of [-1, 1]) { b.box(c, s * 52, 0, 0, 8, 44, 8, A).box(WHITE, s * 52, 44, 0, 6.5, 8, 6.5).pyr(0x3f6a8a, s * 52, 52, 0, 7, 7, 10); }
    b.box(c, 0, 0, -52, 26, 22, 12, A).pyr(0x3f6a8a, 0, 22, -52, 27, 13, 6);
  }],
  kio: [(b) => {
    // dos torres inclinadas de vidrio oscuro con aristas rojas, franja central clara y arriostramiento de acero
    for (const s of [-1, 1]) {
      const cx = (y) => s * (27 - 15 * y / 66);
      b.p4(0x4d6076, s * 27, 0, 0, 17, 17, s * 12, 66, 0, 17, 17, W).box(0x8a9096, s * 12, 66, 0, 15, 1.2, 15).cyl(0x2f6fb0, s * 12, 67.2, 0, 5.5, 0.3, 16);
      for (const a of [-1, 1]) for (const c of [-1, 1]) b.beam(0xc23a2e, cx(0) + a * 8.5, 0, c * 8.5, cx(66) + a * 8.5, 66, c * 8.5, 0.9);
      for (const z of [8.7, -8.7]) {
        b.p4(0xd9dde0, cx(0), 0, z, 2.2, 0.5, cx(66), 66, z, 2.2, 0.5);
        for (let t = 0; t < 3; t++) { const y0 = t * 22, y1 = y0 + 22; b.beam(0xc8ccd0, cx(y0) - 8.5, y0, z, cx(y1) + 8.5, y1, z, 0.55).beam(0xc8ccd0, cx(y0) + 8.5, y0, z, cx(y1) - 8.5, y1, z, 0.55); }
        for (let t = 0; t <= 3; t++) b.box(0xc23a2e, cx(t * 22), t * 22 - (t ? 0.4 : 0), z, 17.6, 0.8, 0.5);
      }
    }
    b.box(CONC, 0, 0, 0, 30, 1, 30);
  }],
  alcala: [(b) => {
    // cinco vanos: tres arcos de medio punto en el centro y dos adintelados en los extremos
    const c = 0xd8d0c2, d = 0xb9b0a0;
    for (const x of [-25, -15.5, -5.5, 5.5, 15.5, 25]) b.box(c, x, 0, 0, 4.4, 17, 9).box(d, x, 0, 0, 5, 1.6, 9.6).box(d, x, 13, 0, 5, 0.7, 9.6);
    for (const [x, hw] of [[-10.5, 2.8], [0, 3.3], [10.5, 2.8]]) for (const s of [-1, 1]) b.p4(c, x + s * (hw - 0.3), 13.7, 0, 0.6, 9, x + s * (hw / 2 + 0.1), 17, 0, hw - 0.2, 9);
    for (const x of [-20.25, 20.25]) b.box(c, x, 13.7, 0, 5.2, 3.3, 9);
    b.box(c, 0, 17, 0, 55, 4.6, 9.6).box(d, 0, 21.6, 0, 56.4, 1.2, 10.8).box(c, 0, 22.8, 0, 20, 5, 9.6).box(d, 0, 27.8, 0, 21, 0.8, 10.4);
    b.p4(c, 0, 28.6, 0, 20, 9.6, 0, 31.6, 0, 0.3, 9.6).box(WHITE, 0, 23.6, 5, 9, 3.4, 0.3);
    for (const x of [-24, -14, 14, 24]) b.box(WHITE, x, 22.8, 0, 1.6, 3.2, 1.6);
  }],
  cuatro: [(b) => { b.box(0x3a4a5c, -42, 0, 0, 15, 106, 15, W).box(0x9ab4c4, -14, 0, 0, 15, 100, 15, W).dome(0x9ab4c4, -14, 100, 0, 7.5, 5, 4).box(0x3c4654, 14, 0, 0, 17, 96, 12, W).box(0x6a8aa4, 42, 0, 0, 14, 103, 14, W).box(GREY, 42, 103, 0, 10, 3, 10); }],
  // Francia
  garde: [(b) => {
    const c = 0xe8dcc4; b.lat(0xb0a890, 0, 0, 0, [[42, -3], [34, 10], [22, 17], [0, 18]], 12);
    b.box(c, 0, 18, -6, 13, 13, 30).p4(0x9a8a72, 0, 31, -6, 14, 31, 0, 35, -6, 0.3, 31).dome(0x8a9a8a, 0, 31, -16, 6.5, 7, 10);
    b.box(c, 0, 18, 13, 9, 34, 9, A).box(0xb8a888, 0, 52, 13, 7, 6, 7).beam(GOLD, 0, 58, 13, 0, 68, 13, 2.2, 1, 1);
  }],
  major: [(b) => {
    const c = 0xd9cdb0, d = 0x7a9a8a; b.box(c, 0, 0, -6, 30, 22, 56, A);
    for (const s of [-1, 1]) { b.box(c, s * 11, 0, 26, 9, 36, 9, A).dome(d, s * 11, 36, 26, 4.6, 6, 10); b.cyl(c, s * 12, 22, -8, 5, 5, 10).dome(d, s * 12, 27, -8, 5, 5, 10); }
    b.cyl(c, 0, 22, -8, 11, 10, 12, A).dome(d, 0, 32, -8, 11, 12, 12).cone(GOLD, 0, 44, -8, 1, 5, 6, 1);
  }],
  if: [(b) => {
    b.lat(ROCK, 0, 0, 0, [[40, -4], [34, 3], [27, 6.5], [0, 7.5]], 10, 0, { sx: 1.3 }).box(SAND, 0, 7, 0, 28, 12, 26);
    for (const [x, z] of [[-14, 13], [14, 13], [0, -14]]) b.cyl(SAND, x, 7, z, 6.5, 19, 12).cyl(0xc4a678, x, 26, z, 7.2, 1.6, 12);
  }, { sea: 1 }],
  fourviere: [(b) => {
    const c = 0xe8e4d8; b.box(c, 0, 0, 0, 26, 30, 58, A).p4(c, 0, 30, 0, 26, 58, 0, 38, 0, 0.3, 58);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.lat(c, sx * 14, 0, sz * 28, [[4.6, 0], [4.6, 46], [5.4, 46], [5.4, 50], [0, 50]], 8);
    b.beam(GOLD, 0, 38, 29, 0, 46, 29, 1.6, 1, 0.8);
  }],
  crayon: [(b) => { b.lat(0xa86a4a, 0, 0, 0, [[11.5, 0], [11.5, 88]], 16, W).lat(0x8a5238, 0, 88, 0, [[11, 0], [0, 15]], 4).box(CONC, 0, 0, 0, 34, 6, 34); }],
  eiffel: [(b) => lattice(b, 0x6e5c48, 150, 64)],
  arco: [(b) => {
    for (const s of [-1, 1]) b.box(STONE, s * 15, 0, 0, 15, 30, 22);
    b.box(STONE, 0, 30, 0, 45, 11, 22).box(0xcfc4aa, 0, 41, 0, 46.5, 2, 23.5).box(STONE, 0, 43, 0, 42, 6, 20);
    for (const s of [-1, 1]) b.p4(STONE, s * 6, 24, 0, 3, 22, s * 3.7, 30, 0, 7.6, 22);
  }],
  sacre: [(b) => {
    const c = 0xf2efe6; b.lat(0x5a7a44, 0, 0, 0, [[46, -3], [36, 8], [0, 11]], 12).box(c, 0, 10, 0, 30, 20, 40);
    b.lat(c, 0, 30, -2, [[9, 0], [9, 9], [8, 18], [5.4, 27], [2, 33], [0, 36]], 12);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.lat(c, sx * 11, 30, sz * 12 - 2, [[4, 0], [4, 4], [3, 10], [0, 14]], 10);
    b.box(c, 0, 10, -26, 9, 50, 9, A).dome(c, 0, 60, -26, 4.6, 8, 10);
  }],
  // Italia
  duomo: [(b) => {
    const c = 0xe8ded2; b.box(c, 0, 0, -22, 56, 24, 84).p4(c, 0, 24, -22, 56, 84, 0, 32, -22, 20, 84).box(c, 0, 0, 22, 60, 22, 5, A).p4(c, 0, 22, 22, 60, 5, 0, 46, 22, 4, 5);
    for (let x = -28; x <= 28; x += 7) b.pyr(c, x, 22 + (28 - Math.abs(x)) * 0.86, 22, 2.2, 2.2, 12);
    for (let z = -60; z <= 10; z += 10) for (const s of [-1, 1]) b.pyr(c, s * 27, 24, z, 2, 2, 11);
    b.lat(c, 0, 30, -34, [[5, 0], [4.4, 26], [1.4, 60], [0, 64]], 8).beam(GOLD, 0, 93, -34, 0, 99, -34, 1.2, 1);
  }],
  unicredit: [(b) => { b.lat(0x8fb4c8, 0, 0, 0, [[15, 0], [15, 96], [0, 96]], 16, W, { a0: 0.5, a1: Math.PI + 1.2 }).lat(0xb8c8d2, 0, 96, 0, [[2.6, 0], [0.3, 44]], 8, 1).box(0x6a8aa0, -20, 0, -6, 16, 60, 16, W); }],
  fiore: [(b) => {
    const c = 0xe6e2d2, r = 0xb04a32; nave(b, c, r, 0, 16, 24, 26, 62, 7);
    b.lat(c, 0, 0, -26, [[18, 0], [18, 34]], 8, A).lat(r, 0, 34, -26, [[18, 0], [16.4, 10], [12, 20], [6, 27], [2.4, 29]], 8).cyl(c, 0, 63, -26, 2.4, 7, 8).dome(GOLD, 0, 70, -26, 1.6, 2.2, 8, 1);
    b.box(c, 21, 0, 40, 9.5, 62, 9.5, A).box(r, 21, 62, 40, 10.5, 1.4, 10.5);
  }],
  vecchio: [(b) => {
    const c = 0xb89a6a; b.box(c, 0, 0, 0, 40, 28, 30, W).box(c, 0, 28, 0, 44, 5, 34).box(c, -5, 33, 9, 7.5, 36, 7.5).box(c, -5, 69, 9, 10.5, 7, 10.5).box(c, -5, 76, 9, 6, 6, 6).pyr(ROOF, -5, 82, 9, 6.6, 6.6, 6);
    b.disc(WHITE, -5, 56, 12.85, 2.2, 0, 1);
  }],
  coliseo: [(b) => {
    const c = 0xd9c8a8; b.lat(c, 0, 0, 0, [[40, 0], [40, 40], [36.5, 40], [36.5, 0]], 24, A, { a0: Math.PI * 0.8, a1: Math.PI * 2.2, sx: 1.22 });
    b.lat(0xcdb894, 0, 0, 0, [[36, 0], [36, 26], [30, 26], [26, 6], [26, 0]], 24, A, { sx: 1.22 });
  }],
  pedro: [(b) => {
    const c = 0xe2d8c4, d = 0x93a2ac; b.box(c, 0, 0, 24, 62, 22, 10, A).box(c, 0, 22, 24, 30, 3, 10).box(c, 0, 0, -8, 50, 24, 54);
    b.cyl(c, 0, 24, -10, 14.5, 14, 16, A).lat(d, 0, 38, -10, [[14.5, 0], [13.6, 8], [10.6, 16], [6, 22], [2.4, 24.5]], 16).cyl(c, 0, 62.5, -10, 2.4, 7, 8).cone(d, 0, 69.5, -10, 2.6, 4, 8);
    for (const s of [-1, 1]) b.cyl(c, s * 19, 24, 10, 5, 5, 10).dome(d, s * 19, 29, 10, 5, 5.5, 10);
  }],
  angelo: [(b) => {
    const c = 0xb08a62; b.box(0xa07a56, 0, 0, 0, 72, 9, 72).lat(c, 0, 9, 0, [[30, 0], [30, 20], [32, 20], [32, 23], [26, 23], [26, 28], [0, 28]], 16);
    b.box(0xc9a880, 0, 37, 0, 16, 13, 14).beam(0x5a6a5a, 0, 50, 0, 0, 58, 0, 2.4, 0, 1.2).beam(0x5a6a5a, -3.2, 55, 0, 3.2, 55, 0, 1);
  }],
  // Suiza
  jet: [(b) => { b.box(GREY, 0, -1.5, -10, 6, 3.2, 60).lat(0xf4fbff, 0, 1, 0, [[1.2, 0], [2.6, 45], [4.6, 92], [3, 112], [0, 118]], 8, 1).lat(0xdcecf6, 0, 1, 0, [[11, 0], [5, 14], [0, 30]], 8, 1); }, { sea: 1 }],
  stpierre: [(b) => {
    const c = 0xc9c2ae; nave(b, c, SLATE, 0, -6, 22, 22, 48, 8);
    for (const s of [-1, 1]) tower(b, c, SLATE, s * 9, 12, 8, 36, 8);
    b.pyr(COPPER, 0, 28, 6, 5.5, 5.5, 34).box(c, 0, 0, 22, 22, 16, 7).p4(c, 0, 16, 22, 23, 8, 0, 21, 22, 0.3, 8);
  }],
  zytglogge: [(b) => {
    const c = 0xd9cdb0; b.box(c, 0, 0, 0, 13, 30, 13).box(DARK, 0, 0, 6.6, 5, 8, 0.3);
    for (const d of [0, 1, 3]) { const D = DIRS[d]; b.disc(0x2c3a5c, D[0] * 6.62, 21, D[2] * 6.62, 4.6, d).disc(GOLD, D[0] * 6.7, 21, D[2] * 6.7, 3.6, d, 1); }
    b.disc(0x2c4a7a, 0, 10.5, 6.7, 2.8, 0, 1).p4(ROOF, 0, 30, 0, 15, 15, 0, 50, 0, 4.5, 4.5).box(c, 0, 50, 0, 3.6, 5, 3.6).pyr(COPPER, 0, 55, 0, 4, 4, 13);
  }],
  munster: [(b) => {
    const c = 0xbfc0a8; nave(b, c, ROOF, 0, -10, 20, 24, 58, 9); b.box(c, 0, 0, 26, 12, 52, 12, A);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(c, sx * 5.2, 52, 26 + sz * 5.2, 1.6, 1.6, 12);
    b.lat(c, 0, 52, 26, [[5, 0], [5, 16], [0, 50]], 8, A);
  }],
  gross: [(b) => {
    const c = 0xbfb8a8, d = 0x8a9a94; nave(b, c, ROOF, 0, -8, 22, 22, 48, 8);
    for (const s of [-1, 1]) b.box(c, s * 7.5, 0, 20, 9.5, 44, 9.5, A).lat(c, s * 7.5, 44, 20, [[4.4, 0], [4.4, 10]], 8, A).lat(d, s * 7.5, 54, 20, [[4.8, 0], [4.6, 3], [3.4, 8], [1.4, 11.5], [0, 13]], 8);
  }],
  frau: [(b) => {
    const c = 0xcfc8b8, d = 0x4f9a8a; nave(b, c, d, 0, -12, 18, 20, 44, 8); b.box(c, 0, 0, 14, 8.5, 40, 8.5, A).pyr(d, 0, 40, 14, 9.2, 9.2, 46);
    for (const k of [0, 1, 3]) { const D = DIRS[k]; b.disc(GOLD, D[0] * 4.35, 33, 14 + D[2] * 4.35, 3, k, 1); }
  }],
  // Reino Unido
  liver: [(b) => {
    const c = 0xb4ada0, d = 0x6f9a8a; b.box(c, 0, 0, 0, 62, 40, 34, W);
    for (const s of [-1, 1]) {
      b.box(c, s * 17, 40, 4, 13, 26, 13, A).box(c, s * 17, 66, 4, 9, 8, 9).dome(d, s * 17, 74, 4, 5.4, 7, 10).beam(d, s * 17, 81, 4, s * 17, 88, 4, 2.4, 0, 0.6);
      for (const k of [0, 1, 3]) { const D = DIRS[k]; b.disc(WHITE, s * 17 + D[0] * 6.6, 58, 4 + D[2] * 6.6, 4.4, k, 1); }
      b.box(c, s * 28, 40, 0, 6, 9, 30);
    }
  }],
  radio: [(b) => { b.lat(CONC, 0, 0, 0, [[5.4, 0], [4, 108]], 12).lat(0xd9d6cc, 0, 108, 0, [[4, 0], [13.5, 4.5], [13.5, 12], [9, 16], [4, 16]], 16, W).beam(GREY, 0, 124, 0, 0, 148, 0, 1.6, 1, 0.4); }],
  castillo: [(b) => {
    const c = 0x8a8478; b.lat(0x5f5a50, 0, 0, 0, [[62, -3], [54, 14], [42, 26], [30, 31], [0, 33]], 10, 0, { sx: 1.3 });
    b.box(c, 0, 31, -2, 66, 9, 30, A).box(0x7a7468, 4, 40, -6, 24, 15, 16, W).p4(SLATE, 4, 55, -6, 25, 17, 4, 61, -6, 25, 0.3).lat(c, -24, 31, 12, [[10, 0], [10, 13], [0, 13]], 12, 0);
    b.box(c, 28, 40, -4, 12, 9, 12).box(c, -8, 40, -10, 9, 21, 9).beam(WHITE, -8, 61, -10, -8, 70, -10, 0.5);
  }],
  scott: [(b) => {
    const c = 0x3e3a34; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.box(c, sx * 9, 0, sz * 9, 5, 20, 5).pyr(c, sx * 9, 20, sz * 9, 4.4, 4.4, 20); b.beam(c, sx * 9, 20, sz * 9, sx * 3, 36, sz * 3, 2.2); }
    b.box(c, 0, 17, 0, 22, 5, 22).box(0xe6e2d8, 0, 3, 0, 5, 9, 5).p4(c, 0, 22, 0, 13, 13, 0, 46, 0, 8, 8).box(c, 0, 46, 0, 9.4, 3, 9.4).p4(c, 0, 49, 0, 7, 7, 0, 82, 0, 0.4, 0.4);
  }],
  bigben: [(b) => {
    const c = 0xc9b078; b.box(c, 0, 0, 0, 12.5, 62, 12.5, A).box(c, 0, 62, 0, 15, 13, 15);
    for (const k of [0, 1, 3]) { const D = DIRS[k]; b.disc(0xfff6dc, D[0] * 7.6, 68.5, D[2] * 7.6, 5.4, k, 1); }
    b.p4(SLATE, 0, 75, 0, 15, 15, 0, 86, 0, 6, 6).box(GOLD, 0, 86, 0, 6, 5, 6, 1).pyr(SLATE, 0, 91, 0, 6.4, 6.4, 13);
    b.box(c, -52, 0, -6, 90, 22, 26, A).box(c, -104, 0, -6, 15, 74, 15, A).pyr(SLATE, -104, 74, -6, 15, 15, 12);
    for (let x = -90; x <= -14; x += 19) b.pyr(SLATE, x, 22, 6, 3, 3, 12).pyr(SLATE, x, 22, -18, 3, 3, 12);
  }],
  ojo: [(b) => wheel(b, 56, 0xe8ecf0, 0x9fd8ff)],
  shard: [(b) => { b.p4(0x9ac0d8, 0, 0, 0, 36, 36, 0, 122, 0, 4, 4, W); for (const s of [-1, 1]) b.p4(0xb8d4e4, s * 1.6, 106, 0, 2.4, 6, s * 1.2, 134, 0, 0.4, 2); b.box(CONC, 0, 0, 0, 44, 5, 44); }],
  // Egipto
  qaitbay: [(b) => {
    const c = 0xe2d2a8; b.lat(ROCK, 0, 0, 0, [[58, -4], [50, 2], [0, 3]], 12, 0, { sx: 1.25 }).box(c, 0, 2, 0, 84, 11, 56).box(0xcdbb90, 0, 13, 0, 78, 0.6, 50);
    b.box(c, 0, 13, -4, 26, 24, 26, A);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.cyl(c, sx * 13, 13, -4 + sz * 13, 4.6, 29, 10); b.cyl(c, sx * 42, 2, sz * 28, 6, 14, 10); }
    b.beam(GREY, 0, 37, -4, 0, 50, -4, 0.5).box(0xc0392b, 2.6, 46, -4, 5, 3.4, 0.2);
  }, { sea: 1 }],
  mezquita: [(b) => {
    const c = 0xe8dcc0; b.box(c, 0, 0, 0, 40, 18, 40, A).cyl(c, 0, 18, 0, 10.5, 6, 12, A).dome(c, 0, 24, 0, 10.5, 11, 12).cone(GOLD, 0, 35, 0, 0.8, 5, 6, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.dome(c, sx * 13, 18, sz * 13, 4.4, 4.6, 10);
    b.lat(c, 26, 0, 14, [[3.4, 0], [3.4, 40], [4.6, 40], [4.6, 42], [2.6, 42], [2.6, 62], [3.6, 62], [3.6, 64], [1.8, 64], [1.8, 72], [0, 79]], 8);
  }],
  templo: [(b) => {
    const c = 0xd9b98a; for (const s of [-1, 1]) { b.p4(c, s * 19, 0, 0, 30, 12, s * 19, 27, 0, 27, 8).box(0xc9a878, s * 19, 27, 0, 28.5, 1.6, 9.5); b.box(0xc9a070, s * 7.5, 0, 9, 5, 4, 6).box(0xc9a070, s * 7.5, 4, 8, 4, 9, 4).box(0xc9a070, s * 7.5, 13, 8, 2.8, 3.4, 2.8); }
    b.box(c, 0, 14, 0, 8, 6, 9).p4(0xd9a888, -13, 0, 13, 3.2, 3.2, -13, 27, 13, 2, 2).pyr(GOLD, -13, 27, 13, 2, 2, 3, 1);
    for (let z = -16; z >= -56; z -= 8) for (const s of [-1, 1]) b.cyl(c, s * 7, 0, z, 2.2, 17, 8);
    for (const s of [-1, 1]) b.box(0xc9a878, s * 7, 17, -36, 5, 2.4, 46);
  }, { plaza: 0xd0b080 }],
  colosos: [(b) => {
    const c = 0xc9a070; for (const s of [-1, 1]) b.at(s * 13, 0, 0, 1, (q) => { q.box(0xb89060, 0, 0, 0, 11, 4, 16).box(c, 0, 4, -3, 9, 9, 8).box(c, 0, 4, 3.5, 8, 8, 6).box(c, 0, 12, -2.5, 8, 11, 5.4).box(c, 0, 23, -2.5, 4.6, 5.4, 4.6).p4(c, 0, 22.4, -3, 7.6, 3.4, 0, 29, -3, 5.4, 3); });
  }, { plaza: 0xd0b080 }],
  piramides: [(b) => { b.pyr(0xd9b47a, -66, 0, -30, 92, 92, 60).pyr(0xd4ae72, 26, 0, 0, 84, 84, 56).p4(0xeee2c4, 26, 44, 0, 18, 18, 26, 56, 0, 0, 0).pyr(0xd9b47a, 96, 0, 34, 42, 42, 28); }, { plaza: 0 }],
  esfinge: [(b) => b.at(0, 0, 0, 1.7, (q) => sphinx(q, 0xd0a870)), { plaza: 0xd0b080 }],
  torrecairo: [(b) => { b.lat(0xd9c8a0, 0, 0, 0, [[7.5, 0], [5.6, 30], [5.6, 104], [9.5, 122], [9.5, 128], [5, 132], [0, 132]], 12, A).beam(GREY, 0, 132, 0, 0, 152, 0, 1.2, 1, 0.3).box(CONC, 0, 0, 0, 30, 4, 30); }],
  // EE. UU.
  transamerica: [(b) => {
    const c = 0xe6e2d8; b.p4(c, 0, 0, 0, 34, 34, 0, 104, 0, 5.4, 5.4, W).pyr(0xcfd4d8, 0, 104, 0, 5.4, 5.4, 26);
    for (const s of [-1, 1]) b.p4(c, s * 9.5, 50, 0, 5, 9, s * 4.2, 98, 0, 3, 7);
  }],
  coit: [(b) => { b.lat(0x5a7a44, 0, 0, 0, [[48, -3], [32, 13], [0, 17]], 12).box(WHITE, 0, 16, 0, 16, 6, 14).lat(WHITE, 0, 22, 0, [[5.4, 0], [5.4, 38], [6, 38], [6, 47], [4.6, 47], [4.6, 51], [0, 51]], 16, A); }],
  alcatraz: [(b) => {
    b.lat(ROCK, 0, 0, 0, [[62, -4], [54, 7], [38, 13], [0, 15]], 12, 0, { sx: 1.5, sz: 0.7 }).box(0xd9d2c0, -4, 14, 0, 66, 11, 18, W).box(0xc9c2b0, 30, 12, 12, 16, 8, 10);
    b.lat(WHITE, 40, 13, -2, [[2.6, 0], [1.9, 26], [2.6, 26], [2.6, 29], [0, 31]], 10).box(LIGHT, 40, 39.4, -2, 2, 2, 2, 1);
    b.cyl(0x8a4a3a, -46, 26, 0, 4.4, 7, 10); for (const [x, z] of [[-49, -3], [-43, -3], [-49, 3], [-43, 3]]) b.beam(0x6a3a2e, x, 10, z, x, 26, z, 0.7);
  }, { sea: 1 }],
  strat: [(b) => {
    b.lat(CONC, 0, 0, 0, [[15, 0], [6, 60], [4.6, 100]], 3).lat(WHITE, 0, 100, 0, [[4.6, 0], [14, 6], [15.5, 12], [15.5, 16], [11, 22], [6, 24], [0, 24]], 16, W);
    b.lat(0xe04a4a, 0, 124, 0, [[2.4, 0], [0.4, 34]], 8, 1).box(CONC, 0, 0, 0, 40, 5, 40);
  }],
  luxorp: [(b) => { b.pyr(0x1e2026, 0, 0, 0, 78, 78, 50, W).beam(0xdfeaff, 0, 50, 0, 0, 175, 0, 1.6, 1, 5).at(0, 0, 52, 1.1, (q) => sphinx(q, 0xd9b060)); for (const s of [-1, 1]) b.p4(0xd9b060, s * 22, 0, 46, 3, 3, s * 22, 26, 46, 1.8, 1.8); }],
  rueda: [(b) => wheel(b, 60, 0xd9dce4, 0xff58c8)],
  empire: [(b) => {
    const c = 0xb8b0a0; b.box(c, 0, 0, 0, 46, 16, 30, W).box(c, 0, 16, 0, 36, 50, 24, W).box(c, 0, 66, 0, 27, 42, 19, W).box(c, 0, 108, 0, 18, 13, 14, W);
    b.lat(0xcfd4d8, 0, 121, 0, [[5, 0], [4.4, 8], [2.4, 12], [1.2, 14]], 10, 1).beam(0xcfd4d8, 0, 135, 0, 0, 158, 0, 1.4, 1, 0.3);
  }],
  libertad: [(b) => {
    const g = COPPER; b.lat(0x9a9488, 0, 0, 0, [[20, 0], [17, 6], [0, 6]], 11).box(0xcfc4a8, 0, 6, 0, 15, 13, 15).box(0xcfc4a8, 0, 19, 0, 10.5, 17, 10.5).box(0xbfb498, 0, 36, 0, 12, 2, 12);
    b.p4(g, 0, 38, 0, 8.6, 7, 0, 62, 0, 6, 4.6).box(g, 0, 62, 0, 3.4, 4.6, 3.4).beam(g, 2.6, 60, 0, 6.4, 75, 0.6, 2, 0, 1.5).box(GOLD, 6.6, 75, 0.6, 2.4, 3.6, 2.4, 1).box(g, -3.6, 52, 2.4, 2.6, 5.4, 1.2);
    for (let k = -2; k <= 2; k++) b.beam(g, 0, 66, 0, k * 2.2, 70.5 - Math.abs(k) * 0.8, 0.4, 0.5, 0, 0.15);
  }],
  wtc: [(b) => { b.box(0x8fb0cc, 0, 0, 0, 28, 20, 28, W).lat(0x9cc0dc, 0, 20, 0, [[19.6, 0], [14.2, 112], [0, 112]], 8, W).cyl(0xb8c4cc, 0, 132, 0, 5, 3, 12).beam(0xdfe6ec, 0, 135, 0, 0, 170, 0, 1.6, 1, 0.3); }],
  // Japón
  ocastle: [(b) => {
    const r = 0x4f8a78; b.p4(0x8a8478, 0, 0, 0, 54, 54, 0, 13, 0, 42, 42);
    for (let k = 0; k < 5; k++) { const w = 36 - k * 6.2, y = 13 + k * 9; b.box(k === 4 ? 0x2c2c2c : WHITE, 0, y, 0, w, 6.4, w * 0.86).p4(r, 0, y + 6.4, 0, w + 9, w * 0.86 + 9, 0, y + 9, 0, w - 4, w * 0.86 - 4); }
    b.p4(r, 0, 58, 0, 13, 14, 0, 63.5, 0, 13, 0.3); for (const s of [-1, 1]) b.box(GOLD, s * 6, 63, 0, 1.2, 2.4, 1.2, 1); b.box(GOLD, 0, 50.5, 5.6, 9, 1.2, 0.3, 1);
  }],
  tsutenkaku: [(b) => { lattice(b, 0xa8aeb6, 96, 34); b.lat(0xe8ecf0, 0, 76, 0, [[4.4, 0], [8, 3], [8, 10], [5.4, 12], [0, 12]], 8, W).box(0xff5a3a, 0, 20, 2.6, 2, 54, 0.6, 1); }],
  pagoda: [(b) => {
    b.box(0x9a948a, 0, 0, 0, 17, 2, 17);
    for (let k = 0; k < 5; k++) { const w = 10.6 - k * 1.1, y = 2 + k * 9.4; b.box(k % 2 ? WOOD : 0x6e4630, 0, y, 0, w, 5.6, w).box(WHITE, 0, y + 1.6, 0, w + 0.2, 2.2, w * 0.6).p4(0x3c4046, 0, y + 5.6, 0, w + 10, w + 10, 0, y + 8, 0, w - 1, w - 1); }
    b.beam(GOLD, 0, 49, 0, 0, 63, 0, 1.1, 1, 0.3);
  }],
  torii: [(b) => b.at(0, 0, 0, 1.6, (q) => {
    for (const s of [-1, 1]) q.lat(VERM, s * 8.6, 0, 0, [[1.25, 0], [1.05, 18]], 10).box(0x2a2a2c, s * 8.6, 0, 0, 3, 1.4, 3);
    q.box(VERM, 0, 12.6, 0, 21.5, 1.3, 1.3).box(VERM, 0, 16.6, 0, 25, 1.5, 1.8).p4(0x2a2a2c, 0, 18.1, 0, 26.5, 2.4, 0, 19.5, 0, 29, 2.8).box(VERM, 0, 13.9, 0, 1.6, 2.7, 0.9).box(GOLD, 0, 14.2, 0.5, 1.1, 2, 0.2, 1);
  })],
  kinkaku: [(b) => b.at(0, 0, 0, 1.5, (q) => {
    const g = 0xe2b02c, r = 0x4a4038; q.box(0x6e5a48, 0, 0, 0, 24, 1.2, 20).box(WHITE, 0, 1.2, 0, 20, 5.4, 16, A).p4(r, 0, 6.6, 0, 27, 23, 0, 8, 0, 19, 15).box(g, 0, 8, 0, 18, 5.2, 14, 1);
    q.p4(r, 0, 13.2, 0, 26, 22, 0, 15.4, 0, 11, 11).box(g, 0, 15.4, 0, 9.4, 4.6, 9.4, 1).pyr(r, 0, 20, 0, 15, 15, 4.4).beam(g, 0, 24, 0, 0, 27, 0, 0.7, 1, 0.2);
  })],
  torretokio: [(b) => lattice(b, 0xe8482c, 142, 58, 0xf2f0ea)],
  skytree: [(b) => {
    b.lat(0xc8d4e0, 0, 0, 0, [[10.5, 0], [8, 40], [5, 112], [4.4, 130]], 3).lat(0xd4dee8, 0, 0, 0, [[6, 0], [4.6, 130]], 12, A);
    b.lat(0xa8d8ff, 0, 130, 0, [[4.4, 0], [10, 3.4], [10, 11], [7, 13], [7, 19], [4.4, 21], [0, 21]], 16, W).lat(0xe8eef4, 0, 151, 0, [[2.4, 0], [1.3, 30], [0, 31]], 8, 1).box(CONC, 0, 0, 0, 34, 4, 34);
  }],
};

const built = new Map();
// Devuelve { geo, R (radio en planta), H (altura), sea } del monumento id
export function monument(id) {
  let m = built.get(id);
  if (m) return m;
  const [fn, o = {}] = MON[id], b = new Builder();
  fn(b);
  // se centra en planta y se le añade la plaza sobre la que se apoya
  let q = b.bounds();
  const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2;
  for (let i = 0; i < b.P.length; i += 3) { b.P[i] -= cx; b.P[i + 2] -= cz; }
  // los más bajos se agrandan para que destaquen entre los edificios y el arbolado
  const k = Math.min(1.8, Math.max(1, 58 / q.H));
  if (k > 1) for (let i = 0; i < b.P.length; i++) b.P[i] *= k;
  q = b.bounds();
  if (!o.sea && o.plaza !== 0) b.box(o.plaza || 0xb4ad9c, 0, -7, 0, q.x1 - q.x0 + 10, 7.14, q.z1 - q.z0 + 10);
  m = { id, geo: b.geometry(), R: q.R, H: q.H, hw: (q.x1 - q.x0) / 2, sea: !!o.sea };
  built.set(id, m);
  return m;
}
export const MONUMENT_IDS = Object.keys(MON);
