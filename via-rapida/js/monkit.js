// Piezas para modelar monumentos (las usan monuments.js y atlas/mon-*.js). Monumentos y edificios característicos de cada ciudad, modelados con piezas
// sencillas (prismas, cuerpos de revolución, vigas y discos). Medidas en metros,
// con el origen en el suelo y la fachada principal mirando a +Z.
// Atributo glow por vértice: 0 = nada, 0.35 = arcadas, 0.5 = ventanas, 1 = luz propia.
import * as THREE from '../vendor/three.min.js';

const _col = new THREE.Color(), cache = new Map();
const lin = (hex) => { let c = cache.get(hex); if (!c) { _col.setHex(hex); c = [_col.r, _col.g, _col.b]; cache.set(hex, c); } return c; };
export const TAU = Math.PI * 2;
export const DIRS = [[0, 0, 1, 1, 0, 0], [1, 0, 0, 0, 0, -1], [0, 0, -1, -1, 0, 0], [-1, 0, 0, 0, 0, 1]];   // normal y eje horizontal de cada cara

export class Builder {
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
export const STONE = 0xd8cdb4, SAND = 0xd6b98a, WHITE = 0xf0ece2, GREY = 0x9a9a98, DARK = 0x33363c, BRICK = 0xa8553c, ROOF = 0x8a4630, SLATE = 0x4a5560,
  COPPER = 0x6fae9a, GOLD = 0xe8b830, GLASS = 0x7fa8c8, GLASSD = 0x2c3644, CONC = 0xb8b4aa, ROCK = 0x7a7468, WOOD = 0x5a3a28, VERM = 0xd8432a, LIGHT = 0xfff0c8;
export const W = 0.5, A = 0.35;   // ventanas y arcadas

// ───────── Piezas repetidas ─────────
// Torre de celosía sobre cuatro patas (H de alto, B de ancho en la base)
export function lattice(b, col, H, B, col2 = col) {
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
export function wheel(b, R, col, lamp) {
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
export function nave(b, col, roof, x, z, w, h, d, rh = w * 0.4) { b.box(col, x, 0, z, w, h, d).p4(roof, x, h, z, w + 1, d + 1, x, h + rh, z, 0.2, d + 1); }
// Torre cuadrada con chapitel
export function tower(b, col, roof, x, z, w, h, sh) { b.box(col, x, 0, z, w, h, w).pyr(roof, x, h, z, w + 0.8, w + 0.8, sh); }
// Esfinge tumbada mirando a +Z
export function sphinx(b, col) {
  b.box(col, 0, 0, -8, 12, 9, 34).box(col, 0, 0, 8, 11, 13, 9).box(col, 0, 13, 9, 7, 8, 7).p4(col, 0, 12, 7, 12, 6, 0, 22, 7, 8, 5);
  for (const s of [-1, 1]) b.box(col, s * 4, 0, 19, 3.6, 3.2, 16);
}

