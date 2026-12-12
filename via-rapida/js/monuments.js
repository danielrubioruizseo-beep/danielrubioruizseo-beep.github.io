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
  // ───────── Ciudades alternativas (las de las bifurcaciones) ─────────
  // Granada
  alhambra: [(b) => {
    // recinto rojizo sobre la colina arbolada: muralla almenada, torres y, dentro, los palacios
    const c = 0xc98a5e, d = 0xb8754c;
    b.lat(0x5f7a48, 0, 0, 0, [[64, -3], [56, 10], [46, 17], [0, 19]], 12, 0, { sx: 1.45 });
    b.box(c, 0, 17, 4, 118, 9, 22);
    for (let x = -57; x <= 57; x += 6) b.box(c, x, 26, 14.4, 3.2, 1.7, 1.2);
    for (const [x, z, w, h] of [[-56, 6, 13, 27], [-33, 10, 9, 16], [-6, 11, 17, 33], [20, 10, 10, 18], [41, 8, 11, 22], [58, 4, 9, 15]]) {
      b.box(d, x, 17, z, w, h, w);
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) if (sx || sz) b.box(d, x + sx * (w / 2 - 0.9), 17 + h, z + sz * (w / 2 - 0.9), 1.8, 1.7, 1.8);
      b.box(0x5a4030, x, 17 + h * 0.56, z + w / 2, w * 0.24, h * 0.15, 0.4);
    }
    b.box(0xdcc9a6, 30, 17, -9, 26, 14, 22, A).box(0xcdb994, 30, 31, -9, 27, 1, 23);                     // palacio de Carlos V
    b.box(0xe6d6b8, -24, 17, -8, 32, 10, 16, A).p4(ROOF, -24, 27, -8, 33, 17, -24, 31, -8, 33, 0.3);    // palacios nazaríes
    b.box(0xe6d6b8, -2, 17, -12, 12, 13, 12).pyr(ROOF, -2, 30, -12, 13, 13, 5);
    b.beam(WHITE, -56, 45.7, 6, -56, 56, 6, 0.5).box(0xc23a2e, -53.4, 52, 6, 4.8, 3, 0.25);              // bandera en la torre de la Vela
  }],
  catgranada: [(b) => {
    // catedral renacentista: fachada de tres grandes arcos, torre de tres cuerpos y rotonda con cúpula en la cabecera
    const c = 0xdccfb2, d = 0xbfb090, r = 0x9a8468, arch = 0x6e6456;
    nave(b, c, r, 0, -4, 42, 30, 64, 8);
    for (const s of [-1, 1]) b.box(c, s * 26, 0, -4, 12, 19, 60, A).p4(r, s * 26, 19, -4, 13, 61, s * 23, 23, -4, 5, 61);
    b.box(c, 0, 0, 29.5, 46, 37, 4);
    for (const x of [-14.5, 0, 14.5]) b.box(arch, x, 3, 31.4, 9.6, 23, 0.5, A).disc(arch, x, 26, 31.6, 4.8, 0, A).disc(d, x, 32.6, 31.7, 1.6, 0);
    for (const x of [-21.8, -7.25, 7.25, 21.8]) b.box(d, x, 0, 31.8, 3.2, 37, 1.4).pyr(d, x, 38.6, 31, 2.2, 2.2, 5);
    b.box(d, 0, 37, 30, 48, 1.6, 5.4).box(d, 0, 0, 31.6, 46, 3, 1.2);
    b.box(c, -31, 0, 27, 14, 30, 14).box(d, -31, 30, 27, 15.2, 1.2, 15.2).box(c, -31, 31.2, 27, 12.6, 14, 12.6, A).box(d, -31, 45.2, 27, 13.6, 1.2, 13.6)
      .box(c, -31, 46.4, 27, 11, 10, 11, A).box(d, -31, 56.4, 27, 12, 1, 12).pyr(r, -31, 57.4, 27, 11.6, 11.6, 5);
    b.cyl(c, 0, 0, -40, 17, 35, 12, A).dome(r, 0, 35, -40, 17.4, 13, 12).cyl(c, 0, 47, -40, 2.8, 5, 8).dome(r, 0, 52, -40, 3, 2.4, 8).beam(GOLD, 0, 54, -40, 0, 59, -40, 0.6, 1);
  }],
  // Burdeos
  stmichel: [(b) => {
    // campanario gótico exento: base con contrafuertes, cuerpo de campanas, tambor octogonal y aguja muy esbelta
    const c = 0xdbd0b6, d = 0xc2b698;
    b.box(c, 0, 0, 0, 15, 32, 15, A).box(d, 0, 32, 0, 16, 1.2, 16).box(c, 0, 33.2, 0, 12.6, 19, 12.6, A).box(d, 0, 52.2, 0, 13.6, 1.2, 13.6);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.p4(d, sx * 8.6, 0, sz * 8.6, 4.6, 4.6, sx * 7.4, 33, sz * 7.4, 2.4, 2.4).pyr(d, sx * 7.4, 33, sz * 7.4, 2.6, 2.6, 9);
      b.pyr(d, sx * 5.8, 53.4, sz * 5.8, 2, 2, 10);
    }
    b.lat(c, 0, 53.4, 0, [[5.6, 0], [5.6, 9], [6.2, 9], [6.2, 10.2], [4.6, 10.2]], 8, A).lat(d, 0, 63.6, 0, [[4.6, 0], [0.35, 48]], 8).beam(GOLD, 0, 111, 0, 0, 115, 0, 0.7, 1, 0.3);
    for (let j = 0; j < 8; j++) { const a = j / 8 * TAU + TAU / 16; b.pyr(d, Math.cos(a) * 5.6, 63.6, Math.sin(a) * 5.6, 1.3, 1.3, 7); }
  }],
  bourse: [(b) => {
    // palacio dieciochesco en U abierto a un espejo de agua: pabellón central con frontón, alas y pabellones de esquina con mansardas de pizarra
    const c = 0xe8dabb, d = 0xd2c29e;
    b.box(c, 0, 0, -16, 30, 21, 16, A).p4(SLATE, 0, 21, -16, 31, 17, 0, 28, -16, 20, 6).p4(d, 0, 21, -7.7, 15, 0.7, 0, 26, -7.7, 0.3, 0.7).disc(WHITE, 0, 23, -7.3, 1.5, 0, 1);
    for (const s of [-1, 1]) {
      b.box(c, s * 29, 0, -13, 28, 16.5, 13, A).p4(SLATE, s * 29, 16.5, -13, 29, 14, s * 29, 21.5, -13, 26, 4).box(d, s * 29, 16.5, -6.3, 28, 0.9, 0.6);
      b.box(c, s * 50, 0, -3, 15, 19.5, 30, A).p4(SLATE, s * 50, 19.5, -3, 16, 31, s * 50, 26.5, -3, 8, 20);
    }
    b.box(d, 0, 21, -7.8, 31, 1, 0.8);
    b.cyl(STONE, 0, 0, 20, 7, 1.4, 14).cyl(0x9fc4d4, 0, 1.4, 20, 6.2, 0.2, 14).lat(STONE, 0, 1.4, 20, [[1.6, 0], [1.2, 5], [2.6, 6], [0.8, 7], [0.6, 10], [0, 10.6]], 10);   // fuente de las Tres Gracias
  }, { plaza: 0x93a8b4 }],
  // Venecia
  campanile: [(b) => {
    // fuste de ladrillo con lesenas, celda de campanas de piedra blanca, ático y chapitel verde con el ángel dorado; a sus pies, la logetta
    const c = 0xb8684c, d = 0xa5593f;
    b.box(c, 0, 0, 0, 12.6, 50, 12.6);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; for (const q of [-1, 0, 1]) b.box(d, D[0] * 6.4 + D[3] * q * 3.7, 2, D[2] * 6.4 + D[5] * q * 3.7, D[0] ? 0.4 : 1.2, 46, D[0] ? 1.2 : 0.4); }
    b.box(WHITE, 0, 50, 0, 13.6, 1.2, 13.6).box(WHITE, 0, 51.2, 0, 11.8, 9, 11.8, A).box(WHITE, 0, 60.2, 0, 13.6, 1.2, 13.6).box(c, 0, 61.4, 0, 11.2, 9, 11.2).box(WHITE, 0, 70.4, 0, 12.2, 0.9, 12.2);
    b.pyr(0x6f9c88, 0, 71.3, 0, 11.2, 11.2, 22).beam(GOLD, 0, 92.5, 0, 0, 98.5, 0, 1.3, 1, 0.5);
    b.box(0xe8dfcc, 0, 0, 9.6, 17, 7.6, 6.4, A).box(0xd9cdb4, 0, 7.6, 9.6, 17.6, 1.4, 7);
  }],
  sanmarco: [(b) => {
    // basílica bizantina: cinco portales con mosaicos dorados, terraza, lunetos y cinco cúpulas de plomo con linterna
    const c = 0xe4d8be, lead = 0x8793a0, door = 0x5c4a3a;
    b.box(c, 0, 0, -8, 53, 21, 50).box(WHITE, 0, 21, 17.4, 54.6, 1.2, 1.6);
    [-20.6, -10.4, 0, 10.4, 20.6].forEach((x, k) => {
      const w = k === 2 ? 9.4 : 7.8, h = k === 2 ? 11.5 : 9.6;
      b.box(door, x, 0, 17.2, w, h, 0.8, A).disc(GOLD, x, h, 17.5, w / 2, 0, 1);
      b.box(c, x, 22.2, 15.4, w + 1.6, 6.5, 3).disc(k === 2 ? GOLD : 0xb9a273, x, 28.7, 16.8, (w + 1.6) / 2, 0, k === 2 ? 1 : A);
      if (k < 4) b.pyr(WHITE, x + 5.15, 22.2, 16, 1.7, 1.7, 10);
    });
    for (const s of [-1, 1]) b.pyr(WHITE, s * 26, 22.2, 16, 1.7, 1.7, 10);
    for (const [x, z, r] of [[0, -8, 8.6], [-16.5, -8, 6.6], [16.5, -8, 6.6], [0, 7.5, 6.8], [0, -25, 6.8]])
      b.cyl(c, x, 21, z, r, 10, 12, A).dome(lead, x, 31, z, r * 1.08, r * 1.45, 12).cyl(lead, x, 31 + r * 1.45 - 0.6, z, 1.1, 3.4, 8).dome(GOLD, x, 31 + r * 1.45 + 2.8, z, 1.4, 1.8, 8, 1);
  }],
  // Lucerna
  kapell: [(b) => {
    // torre del Agua octogonal y puente cubierto de madera, con sus jardineras de flores, sobre el río
    const st = 0xbcb29c, w = 0x7a5238, roof = 0x6e4634;
    b.lat(st, 8, -2, -3, [[6.4, 0], [6.4, 25], [7, 25], [7, 26.4]], 8).lat(roof, 8, 24.4, -3, [[7.8, 0], [0, 13.5]], 8).beam(GOLD, 8, 37.9, -3, 8, 40.5, -3, 0.4, 1);
    for (const y of [8, 15]) b.box(DARK, 8, y, 3.1, 1.2, 2.2, 0.4);
    b.box(w, 0, 2.4, 8, 104, 0.8, 4.6).p4(roof, 0, 5.8, 8, 104, 6.2, 0, 8.4, 8, 104, 0.3);
    for (const s of [-1, 1]) b.box(w, 0, 3.2, 8 + s * 2.2, 104, 1.2, 0.3);
    b.box(0xd8432a, 0, 4.2, 10.5, 104, 0.5, 0.6).box(0xe86a9a, 0, 4.2, 5.5, 104, 0.5, 0.6);
    for (let x = -48; x <= 48; x += 6) { for (const s of [-1, 1]) b.box(w, x, 3.2, 8 + s * 2.2, 0.4, 2.7, 0.4); if (x % 12 === 0) b.box(0x4a3628, x, -3, 8, 0.9, 5.6, 4); }
    b.box(w, 8, 2.4, 3, 3, 0.8, 6);
  }, { plaza: 0x3f6f8a }],
  hofkirche: [(b) => {
    // iglesia de San Leodegario: dos torres gemelas de aguja muy fina y, entre ellas, el hastial con el reloj
    const c = 0xdcd7ca, st = 0xa39c8e, r = 0x4f6a60;
    nave(b, c, 0x8a5a44, 0, -15, 27, 21, 52, 9);
    b.box(c, 0, 0, 13, 15, 25, 6, A).p4(c, 0, 25, 13, 15, 6, 0, 33, 13, 0.3, 6).disc(WHITE, 0, 22, 16.1, 2.7, 0, 1).box(0x5c4a3a, 0, 0, 16.1, 4.4, 7, 0.3);
    for (const s of [-1, 1]) {
      b.box(st, s * 11, 0, 13, 7.6, 39, 7.6).box(c, s * 11, 39, 13, 7, 7, 7, A).box(st, s * 11, 46, 13, 8, 0.8, 8);
      b.p4(r, s * 11, 46.8, 13, 7.6, 7.6, s * 11, 51, 13, 3, 3).p4(r, s * 11, 51, 13, 3, 3, s * 11, 72, 13, 0.25, 0.25).beam(GOLD, s * 11, 72, 13, s * 11, 75, 13, 0.4, 1);
    }
    b.box(c, 0, 0, -44, 15, 17, 8).pyr(0x8a5a44, 0, 17, -44, 16, 9, 6);
  }],
  // Mánchester
  townhall: [(b) => {
    // ayuntamiento neogótico de arenisca con tejados de pizarra y la torre del reloj en el centro de la fachada (ventanas W: la ciudad se ve al anochecer y deben encenderse)
    const c = 0xbba780, d = 0xa5916a;
    b.box(c, 0, 0, -8, 78, 25, 30, W).p4(SLATE, 0, 25, -8, 79, 31, 0, 34, -8, 72, 0.4);
    for (const s of [-1, 1]) {
      b.box(c, s * 37, 0, 5, 12, 31, 12, W).pyr(SLATE, s * 37, 31, 5, 12.6, 12.6, 15);
      for (const x of [13, 25]) b.box(c, s * x, 25, 6.2, 7, 4, 2).p4(c, s * x, 29, 6.2, 7, 2, s * x, 34, 6.2, 0.3, 2);
    }
    b.box(c, 0, 0, 9, 13.5, 53, 13.5, A).box(d, 0, 53, 9, 15, 1.2, 15).box(c, 0, 54.2, 9, 14, 10, 14);
    for (const k of [0, 1, 3]) { const D = DIRS[k]; b.disc(0xfff6dc, D[0] * 7.1, 59.2, 9 + D[2] * 7.1, 4, k, 1); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(d, sx * 6.4, 64.2, 9 + sz * 6.4, 2.6, 2.6, 10);
    b.p4(SLATE, 0, 64.2, 9, 12, 12, 0, 72, 9, 7, 7).box(c, 0, 72, 9, 7, 4.5, 7, A).pyr(SLATE, 0, 76.5, 9, 7.6, 7.6, 14).beam(GOLD, 0, 90.5, 9, 0, 94, 9, 0.5, 1);
    b.box(0x5c4a3a, 0, 0, 15.8, 5, 8, 0.3);
  }],
  beetham: [(b) => {
    // lámina de vidrio muy esbelta: la mitad alta vuela cuatro metros sobre la baja y la remata una pala de cristal
    b.box(CONC, 0, 0, 0, 46, 7, 26).box(0x7f9fb8, 0, 7, -1.5, 34, 60, 11, W).box(0x5a6e80, 0, 67, 0.5, 35, 1.6, 15.4).box(0x8fb2ca, 0, 68.6, 0.5, 34, 90, 15, W);
    b.box(0xb4d2e4, 0, 158.6, 7.7, 34, 11, 0.6, W).box(0x5a6e80, 0, 158.6, -1, 30, 3, 10);
  }],
  // Asuán
  filae: [(b) => b.at(0, 0, 0, 1.3, (q) => {
    // templo de Isis en su isla: dos pilonos, patio con columnatas, santuario y el quiosco de Trajano
    const c = 0xdbbf8e, d = 0xc6a874, sh = 0x8a6e4a;
    q.lat(0xa88e66, 0, 0, -6, [[50, -4], [45, 2], [0, 3]], 14);
    for (const s of [-1, 1]) {
      q.p4(c, s * 13.5, 3, 24, 20, 8.4, s * 13.5, 27, 24, 16.4, 5.4).box(d, s * 13.5, 27, 24, 17.2, 1.1, 6.2).box(sh, s * 13.5, 10, 28.2, 3, 7, 0.3);
      q.p4(c, s * 9.5, 3, -12, 14, 6.4, s * 9.5, 20, -12, 11.6, 4.2).box(d, s * 9.5, 20, -12, 12.2, 0.9, 4.8);
      for (let z = -5; z <= 17; z += 4.4) q.cyl(c, s * 15, 3, z, 1.15, 10.5, 8).box(d, s * 15, 13.1, z, 2.8, 0.7, 2.8);
      q.box(d, s * 15, 13.8, 6, 3.2, 1.5, 26).box(c, s * 19.5, 3, 6, 5, 12.3, 27);
    }
    q.box(c, 0, 3, 24, 7, 15, 5.4).box(sh, 0, 3, 24, 4, 10.5, 5.8).box(c, 0, 3, -12, 5, 12, 4.2).box(sh, 0, 3, -12, 3, 8.5, 4.6);
    q.box(c, 0, 3, -30, 25, 12, 24).box(d, 0, 15, -30, 26, 1, 25);
    for (let k = 0; k < 14; k++) {   // quiosco de Trajano
      const a = k < 5 ? [-8 + k * 4, 9] : k < 7 ? [8, 9 - (k - 4) * 6] : k < 12 ? [8 - (k - 7) * 4, -9] : [-8, -9 + (k - 11) * 6];
      q.cyl(c, 31 + a[0], 3, a[1], 1.1, 12, 8);
    }
    q.box(d, 31, 15, 0, 19, 2.2, 21).box(c, 31, 3, 0, 17, 5, 19);
  })],
  agakhan: [(b) => {
    // mausoleo de arenisca rosada en lo alto de una loma: recinto almenado con torrecillas y una cúpula
    const c = 0xe2bd90, d = 0xd0a878;
    b.lat(0xd2a870, 0, 0, 0, [[62, -3], [50, 11], [34, 19], [0, 21]], 12);
    b.box(c, 0, 20, 0, 36, 15, 36, A);
    for (let q = -15; q <= 15; q += 5) for (const s of [-1, 1]) b.box(c, q, 35, s * 17.2, 2.6, 1.8, 1.6).box(c, s * 17.2, 35, q, 1.6, 1.8, 2.6);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(d, sx * 18, 20, sz * 18, 3.8, 19, 10).dome(c, sx * 18, 39, sz * 18, 3.8, 2.8, 10);
    b.cyl(c, -7, 35, -7, 8.4, 5, 12, A).dome(0xedcfa4, -7, 40, -7, 8.4, 9.5, 12).beam(GOLD, -7, 49.5, -7, -7, 53, -7, 0.5, 1);
    b.box(d, 0, 20, 18.4, 7, 10, 1.2).box(0x6a4a34, 0, 20, 19, 3.6, 7, 0.4).p4(d, 0, 9, 34, 7, 16, 0, 20, 21, 7, 4);
  }],
  // Chicago
  willis: [(b) => {
    // nueve tubos de vidrio oscuro que se van quedando a distintas alturas, con las dos antenas
    const c = 0x3d4857, u = 9.6, H = [[70, 124, 92], [150, 150, 124], [92, 124, 70]];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) b.box((i + j) % 2 ? 0x485566 : c, (i - 1) * u, 0, (j - 1) * u, u, H[j][i], u, W).box(0x23272e, (i - 1) * u, H[j][i], (j - 1) * u, u - 1, 1.2, u - 1);
    for (const s of [-1, 1]) b.beam(0xe8ecf0, -u * 0.6, 151.2, s * 2.6, -u * 0.6, 186, s * 2.6, 1.1, 1, 0.3);
    b.box(CONC, 0, 0, 0, 40, 3.5, 40);
  }],
  hancock: [(b) => {
    // torre troncopiramidal oscura con el arriostramiento en X a la vista y dos antenas
    const c = 0x3a434f, st = 0x9098a2, H = 128, hw = (y) => 20 - 7 * y / H, hd = (y) => 13.5 - 5 * y / H;
    b.p4(c, 0, 0, 0, 40, 27, 0, H, 0, 26, 17, W);
    for (let k = 0; k < 5; k++) {
      const y0 = k * H / 5, y1 = y0 + H / 5;
      for (const s of [-1, 1]) {
        const z0 = s * (hd(y0) + 0.25), z1 = s * (hd(y1) + 0.25), x0 = s * (hw(y0) + 0.25), x1 = s * (hw(y1) + 0.25);
        b.beam(st, -hw(y0), y0, z0, hw(y1), y1, z1, 0.9).beam(st, hw(y0), y0, z0, -hw(y1), y1, z1, 0.9);
        b.beam(st, x0, y0, -hd(y0), x1, y1, hd(y1), 0.9).beam(st, x0, y0, hd(y0), x1, y1, -hd(y1), 0.9);
      }
      b.box(st, 0, y1 - 0.5, 0, hw(y1) * 2 + 0.8, 1, hd(y1) * 2 + 0.8);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(st, sx * 20.2, 0, sz * 13.7, sx * 13.2, H, sz * 8.7, 1.1);
    b.box(0x262a31, 0, H, 0, 23, 6, 14).box(CONC, 0, 0, 0, 48, 3, 34);
    for (const s of [-1, 1]) b.beam(0xe8ecf0, s * 6.5, H + 6, 0, s * 6.5, H + 44, 0, 1.3, 1, 0.3);
  }],
  // Nagoya
  ncastle: [(b) => {
    // torre del homenaje de cinco pisos sobre base de piedra, tejados de cobre verde y los dos peces dorados en la cumbrera; al lado, la torre menor
    const r = 0x5f9c86, base = 0x8f887a;
    const keep = (q, n, w0) => {
      q.p4(base, 0, 0, 0, w0 + 18, w0 * 0.86 + 18, 0, 13, 0, w0 + 5, w0 * 0.86 + 5);
      let w = w0, y = 13;
      for (let k = 0; k < n; k++) {
        const d = w * 0.86;
        q.box(WHITE, 0, y, 0, w, 6.2, d, k === n - 1 ? A : 0).p4(r, 0, y + 6.2, 0, w + 8.5, d + 8.5, 0, y + 8.8, 0, w - 4, d - 4);
        if (k % 2 === 0 && k < n - 1) for (const s of [-1, 1]) q.p4(r, 0, y + 6.2, s * (d / 2 + 2.6), w * 0.42, 3, 0, y + 11, s * (d / 2 + 1), 0.3, 3);
        if (k < n - 1) { y += 8.8; w -= w0 * 0.15; }
      }
      q.p4(r, 0, y + 8.8, 0, w - 4, w * 0.86 - 4, 0, y + 13, 0, w - 4, 0.3);
      for (const s of [-1, 1]) q.box(GOLD, s * (w - 5.4) / 2, y + 12.6, 0, 1.3, 2.8, 1.3, 1);
    };
    b.at(10, 0, 0, 1, (q) => keep(q, 5, 34)).at(-38, 0, 5, 0.6, (q) => keep(q, 3, 32));
    b.box(base, -17, 0, 5, 26, 8, 9).box(WHITE, -17, 8, 5, 26, 3.4, 6.5).p4(r, -17, 11.4, 5, 27, 9, -17, 13.4, 5, 27, 0.3);
  }],
  spiral: [(b) => {
    // torre de vidrio de planta en hélice: cada tramo gira sobre el anterior alrededor del núcleo
    const n = 19, hh = 8.6, rad = (k) => 15.5 - 6.5 * Math.pow(k / n, 1.6) + 2.2 * Math.sin(k / n * Math.PI);
    for (let k = 0; k < n; k++) { const a0 = k * 0.19; b.lat(k % 2 ? 0x86b4d2 : 0xa4cbe2, 0, k * hh, 0, [[rad(k), 0], [rad(k + 1), hh], [0, hh]], 5, W, { a0, a1: a0 + TAU }); }
    b.cyl(0xdfe4e8, 0, 0, 0, 5.2, n * hh + 6, 10).beam(0xe8ecf0, 0, n * hh + 6, 0, 0, n * hh + 16, 0, 0.8, 1, 0.3).box(CONC, 0, 0, 0, 42, 3, 42);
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
