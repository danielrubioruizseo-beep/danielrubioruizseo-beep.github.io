// Monumentos de Europa. Cada entrada: id: [(b) => { …piezas… }, opciones]. Medidas en metros, origen en el
// suelo y fachada principal mirando a +Z. Opciones: sea (va sobre el agua, en el lado del mar), plaza (color del suelo
// que lo rodea; 0 = sin plaza). Piezas y colores: ver monkit.js; ejemplos: monuments.js.
import { TAU, DIRS, STONE, SAND, WHITE, GREY, DARK, BRICK, ROOF, SLATE, COPPER, GOLD, GLASS, GLASSD, CONC, ROCK, WOOD, VERM, LIGHT, W, A, lattice, wheel, nave, tower, sphinx } from '../monkit.js';

// ───────── Piezas repetidas de este fichero ─────────
// Cúpula de cebolla de radio r (alto ≈ 2,4·r)
const onion = (b, col, x, y, z, r, n = 10, g = 0, o) => b.lat(col, x, y, z, [[r * 0.7, 0], [r, r * 0.55], [r * 0.92, r], [r * 0.5, r * 1.55], [r * 0.16, r * 2], [0, r * 2.4]], n, g, o);
// La misma, en k gajos de dos colores alternos
const onion2 = (b, c1, c2, x, y, z, r, k = 8) => { for (let j = 0; j < k; j++) onion(b, j % 2 ? c2 : c1, x, y, z, r, 2, 0, { a0: j / k * TAU, a1: (j + 1) / k * TAU }); };
// Esfera de radio r apoyada a la altura y
const ball = (b, col, x, y, z, r, n = 14, g = 0) => { const pr = []; for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + k / 8 * Math.PI; pr.push([r * Math.cos(a), r + r * Math.sin(a)]); } return b.lat(col, x, y, z, pr, n, g); };
// Losa girada el ángulo a en el plano XY (aspas): de r0 a r1 a lo largo y de w0 a w1 a lo ancho; grosor 2·t
const slab = (b, col, x, y, z, a, r0, r1, w0, w1, t, g = 0) => {
  const c = Math.cos(a), s = Math.sin(a), P = (r, w, dz) => [x + c * r - s * w, y + s * r + c * w, z + dz];
  return b.hex(col, [P(r0, w0, -t), P(r1, w0, -t), P(r1, w1, -t), P(r0, w1, -t), P(r0, w0, t), P(r1, w0, t), P(r1, w1, t), P(r0, w1, t)], g);
};
// Fila de n columnas entre (x0, z0) y (x1, z1)
const cols = (b, col, x0, z0, x1, z1, n, y, r, h, m = 8) => { for (let k = 0; k < n; k++) b.cyl(col, x0 + (x1 - x0) * k / (n - 1), y, z0 + (z1 - z0) * k / (n - 1), r, h, m); return b; };
// Almenas: fila de n dados entre dos puntos
const merlons = (b, col, x0, z0, x1, z1, n, y, s, h = s) => { for (let k = 0; k < n; k++) b.box(col, x0 + (x1 - x0) * k / (n - 1), y, z0 + (z1 - z0) * k / (n - 1), s, h, s); return b; };
// Fila de n ventanas pequeñas y oscuras en un muro, de (x0, z0) a (x1, z1); el muro es paralelo al eje x si z0 = z1
const vanos = (b, x0, z0, x1, z1, n, y, w, h, col = 0x2a2624) => { for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; b.box(col, x0 + (x1 - x0) * f, y, z0 + (z1 - z0) * f, z0 === z1 ? w : 0.3, h, z0 === z1 ? 0.3 : w); } return b; };
// Esferas de reloj en las caras de una torre cuadrada de lado w centrada en (x, z)
const clocks = (b, col, x, y, z, w, r, g = 1, faces = [0, 1, 2, 3], n = 16) => { for (const k of faces) { const D = DIRS[k]; b.disc(col, x + D[0] * (w / 2 + 0.12), y, z + D[2] * (w / 2 + 0.12), r, k, g, n); } return b; };
// Molino de viento holandés: base de ladrillo hasta hb, balconada, cuerpo ochavado hasta H, caperuza y cuatro
// aspas de largo L mirando a +Z
const molino = (b, base, body, cap, hb, H, L, rb = 8) => {
  const k = 0x3a2c22;
  b.lat(base, 0, 0, 0, [[rb, 0], [rb * 0.9, hb]], 8).lat(WOOD, 0, hb, 0, [[rb * 0.9, 0], [rb * 1.4, 0.3], [rb * 1.4, 1.1], [rb * 0.85, 1.1]], 8);
  for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, c = Math.cos(a), s = Math.sin(a); b.beam(k, c * rb * 1.36, hb + 0.3, s * rb * 1.36, c * rb * 0.92, hb - 4.5, s * rb * 0.92, 0.5).box(k, c * rb * 1.36, hb + 1.1, s * rb * 1.36, 0.5, 1.5, 0.5); }
  b.lat(body, 0, hb + 1.1, 0, [[rb * 0.85, 0], [rb * 0.5, H - hb - 1.1]], 8).lat(cap, 0, H, 0, [[rb * 0.56, 0], [rb * 0.62, 1.2], [rb * 0.42, 3.6], [0, 4.6]], 8, 0, { sz: 1.25 });
  const hy = H + 1.7, hz = rb * 0.85 + 0.8;
  b.beam(k, 0, hy, -2, 0, hy, hz + 0.8, 1.3).box(DARK, 0, 0, rb * 0.93, 2.6, 4.6, 0.6);
  for (let j = 0; j < 4; j++) { const a = 0.42 + j * TAU / 4; slab(b, k, 0, hy, hz, a, 0, L, -0.3, 0.3, 0.3); slab(b, 0xe9e2d0, 0, hy, hz + 0.1, a, L * 0.2, L, 0.3, L * 0.18, 0.1); }
};

export default {
  // ───────── Portugal ─────────
  // Oporto: torre de los Clérigos (campanario barroco de granito, con su iglesia)
  pt_clerigos: [(b) => {
    const c = 0xb5aa94, d = 0x8f8572;
    nave(b, 0xe6e0d0, ROOF, 0, -30, 20, 20, 48, 6); b.box(c, 0, 0, -56, 22, 27, 5, A).p4(c, 0, 27, -56, 22, 5, 0, 34, -56, 6, 5);
    b.box(c, 0, 0, 0, 13, 34, 13).box(d, 0, 34, 0, 14.6, 1.4, 14.6).box(c, 0, 35.4, 0, 10.8, 17, 10.8, A).box(d, 0, 52.4, 0, 12.6, 1.4, 12.6);
    b.box(c, 0, 53.8, 0, 8.6, 10, 8.6, A).box(d, 0, 63.8, 0, 10, 1, 10).lat(c, 0, 64.8, 0, [[3.4, 0], [3.4, 5], [2.6, 7.5], [0.9, 9.6], [0, 10]], 8).beam(d, 0, 74.8, 0, 0, 79, 0, 0.5);
    clocks(b, WHITE, 0, 47, 0, 10.8, 2.1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(d, sx * 6.2, 35.4, sz * 6.2, 1.6, 1.6, 6).pyr(d, sx * 5.2, 53.8, sz * 5.2, 1.3, 1.3, 5);
  }],
  // Oporto: Casa da Música (auditorio: poliedro blanco de hormigón con un gran ventanal)
  pt_musica: [(b) => {
    const c = 0xecebe6, P = [[-17, 0, -13], [15, 0, -15], [19, 0, 11], [-13, 0, 13]], Q = [[-30, 21, -20], [26, 25, -22], [30, 23, 18], [-24, 19, 22]], T = [[-19, 39, -12], [15, 41, -14], [13, 38, 9], [-16, 37, 11]];
    b.hex(c, [...P, ...Q]).hex(c, [...Q, ...T]);
    const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
    const F = (u, v, e) => { const p = mix(mix(Q[3], Q[2], u), mix(T[3], T[2], u), v); return [p[0], p[1] + e * 0.45, p[2] + e * 0.9]; };
    b.hex(0x6f93b0, [F(0.25, 0.22, -1), F(0.8, 0.22, -1), F(0.8, 0.8, -1), F(0.25, 0.8, -1), F(0.25, 0.22, 0.4), F(0.8, 0.22, 0.4), F(0.8, 0.8, 0.4), F(0.25, 0.8, 0.4)], W);
  }, { plaza: 0xd9c8a0 }],
  // Coímbra: Universidad (Paço das Escolas, con la Vía Latina y la torre del reloj, en lo alto de la ciudad)
  pt_universidad: [(b) => {
    const c = 0xf2eddc, d = 0xcdc2a6;
    b.lat(0x6f8a4a, 0, 0, 0, [[50, -3], [42, 9], [32, 14], [0, 15]], 12, 0, { sx: 1.35 });
    b.box(c, 0, 14, -12, 72, 13, 13, A).p4(ROOF, 0, 27, -12, 73, 14, 0, 31.5, -12, 73, 0.3);
    for (const s of [-1, 1]) b.box(c, s * 30, 14, 6, 13, 11, 26, A).p4(ROOF, s * 30, 25, 6, 14, 27, s * 30, 29, 6, 0.3, 27);
    cols(b, d, -15, -4.4, 15, -4.4, 9, 16, 0.75, 8.6).box(d, 0, 14, -4.4, 34, 2, 3.4).box(d, 0, 24.6, -4.6, 33, 1.4, 3.6).p4(d, 0, 26, -4.6, 12, 3.6, 0, 30, -4.6, 0.3, 3.6);
    b.box(c, 24, 14, -14, 9.5, 36, 9.5).box(d, 24, 50, -14, 11, 1.2, 11).box(c, 24, 51.2, -14, 7.8, 8.5, 7.8, A).box(d, 24, 59.7, -14, 9, 1, 9);
    clocks(b, 0x2c3a5c, 24, 44, -14, 9.5, 2.4, 0); clocks(b, WHITE, 24, 44, -14, 9.7, 1.8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(d, 24 + sx * 4, 60.7, -14 + sz * 4, 1.2, 1.2, 4);
  }],
  // Coímbra: Sé Velha (catedral románica almenada, como una fortaleza)
  pt_sevelha: [(b) => {
    const c = 0xdcc79c, d = 0xc4ad80, k = 0x5a4a38;
    b.box(c, 0, 0, 0, 30, 24, 46).box(c, 0, 0, 23, 13, 29, 5);
    for (const s of [-1, 1]) merlons(b, c, s * 14.1, -21.6, s * 14.1, 21.6, 12, 24, 1.8, 2.2);
    merlons(b, c, -13, 22.1, 13, 22.1, 9, 24, 1.8, 2.2); merlons(b, c, -5.4, 24.6, 5.4, 24.6, 4, 29, 1.8, 2.2);
    b.box(k, 0, 0, 25.6, 5.4, 9, 0.3, A).disc(k, 0, 9, 25.75, 2.7, 0, A).box(k, 0, 15, 25.6, 4.4, 6, 0.3, A).disc(k, 0, 21, 25.75, 2.2, 0, A);
    b.box(c, 0, 24, -10, 11, 9, 11, A).dome(0x7f9ab0, 0, 33, -10, 6.2, 5.5, 8).cone(d, 0, 38.5, -10, 0.8, 3, 6);
    b.cyl(c, 0, 0, -23, 8, 18, 10).cone(ROOF, 0, 18, -23, 8.4, 4, 10);
    for (const s of [-1, 1]) b.cyl(c, s * 10, 0, -23, 4.6, 13, 10).cone(ROOF, s * 10, 13, -23, 5, 3, 10);
  }],
  // Lisboa: torre de Belém (torre manuelina con su baluarte, en el agua)
  pt_belem: [(b) => {
    const c = 0xe9e0c8, d = 0xcbbfa2;
    b.lat(c, 0, -4, 10, [[20, 0], [20, 12], [0, 12]], 6, 0, { sz: 1.2 });
    for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, x = Math.cos(a) * 19.4, z = 10 + Math.sin(a) * 19.4 * 1.2; b.cyl(c, x, 4, z, 2.1, 6.4, 8).dome(d, x, 10.4, z, 2.3, 2.6, 8); }
    for (let j = 0; j < 18; j++) { const a = (j + 0.5) / 18 * TAU; b.box(c, Math.cos(a) * 16.6, 8, 10 + Math.sin(a) * 16.6 * 1.2, 2, 2, 2); }
    b.box(c, 0, -4, -12, 15, 38, 15, A).box(d, 0, 20, -4.2, 11, 3.6, 1.6, A).box(d, 0, 34, -12, 16.6, 1.2, 16.6).box(c, 0, 35.2, -12, 10, 7, 10).box(d, 0, 42.2, -12, 11.2, 1, 11.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.cyl(c, sx * 7.6, 30, -12 + sz * 7.6, 1.8, 6, 8).dome(d, sx * 7.6, 36, -12 + sz * 7.6, 2, 2.4, 8); b.pyr(d, sx * 5, 43.2, -12 + sz * 5, 1.2, 1.2, 3); }
  }, { sea: 1 }],
  // Lisboa: Padrão dos Descobrimentos (monumento a los Descubrimientos: una carabela de piedra con sus navegantes)
  pt_descubrimientos: [(b) => {
    const c = 0xe8e2d2, d = 0xcfc8b6;
    b.p4(c, 0, 0, -6, 9, 15, 0, 52, -8, 7, 9);
    for (const s of [-1, 1]) b.p4(c, s * 6.5, 0, -2, 4, 22, s * 4.4, 44, -7, 1.2, 9);
    b.hex(c, [[-5, 0, 1], [5, 0, 1], [0.8, 0, 36], [-0.8, 0, 36], [-4.4, 13, 1], [4.4, 13, 1], [0.6, 19, 39], [-0.6, 19, 39]]);
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) b.box(d, s * (5.6 - k * 0.56), 0, 5 + k * 4.4, 1.6, 6 + k * 1.7, 1.9);
    b.box(d, 0, 12, -13.3, 1.4, 34, 0.5).box(d, 0, 36, -13.3, 6, 1.4, 0.5);
  }, { plaza: 0xd9d2c0 }],
  // Lisboa: Cristo Rei (estatua con los brazos abiertos sobre un pórtico de cuatro pilares)
  pt_cristo: [(b) => {
    const c = 0xdedacb, d = 0xc6c0ae;
    b.box(d, 0, 0, 0, 36, 8, 36, A);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.p4(c, sx * 9, 8, sz * 9, 6.4, 6.4, sx * 7, 76, sz * 7, 4.6, 4.6);
    b.box(c, 0, 70, 0, 16, 6, 16).box(c, 0, 76, 0, 20, 4, 20).box(d, 0, 80, 0, 11, 3, 11);
    b.p4(c, 0, 83, 0, 6.6, 5, 0, 103, 0, 4.6, 3.4).box(c, 0, 103, 0, 2.9, 3.8, 2.9).beam(c, -12, 100.6, 0, 12, 100.6, 0, 2.1);
    for (const s of [-1, 1]) b.p4(c, s * 7, 95.5, 0, 6, 1.4, s * 7.4, 100, 0, 9, 1.8);
  }],
  // Évora: templo romano (podio de granito con las columnas corintias que quedan en pie)
  pt_evora: [(b) => {
    const c = 0xd6cab0, g = 0x9f9684, z0 = 21;
    b.box(g, 0, 0, 0, 30, 7, 50).box(0xb4aa94, 0, 7, 0, 31.4, 0.8, 51.4);
    const col = (x, z) => b.cyl(c, x, 7.8, z, 1.5, 15, 8).box(0xe6dec8, x, 22.8, z, 3.8, 1.6, 3.8);
    for (let k = 0; k < 6; k++) col(-12.5 + k * 5, z0);
    for (let k = 1; k <= 4; k++) { col(-12.5, z0 - k * 5.4); if (k < 4) col(12.5, z0 - k * 5.4); }
    b.box(c, 0, 24.4, z0, 28.8, 2.6, 3.6).box(c, -12.5, 24.4, z0 - 10.8, 3.6, 2.6, 25.2).box(c, 12.5, 24.4, z0 - 8.1, 3.6, 2.6, 19.8);
  }, { plaza: 0xc9bfa8 }],
  // Évora: Sé (catedral de granito con dos torres desiguales y cimborrio cónico)
  pt_sevora: [(b) => {
    const c = 0xc9b999, d = 0xa89878, t = 0x7f8fa8;
    nave(b, c, 0xb9a988, 0, -12, 26, 24, 60, 6);
    for (const s of [-1, 1]) b.box(c, s * 9.5, 0, 22, 10, 38, 10, A);
    b.cone(t, -9.5, 38, 22, 4.6, 14, 8).cone(d, 9.5, 38, 22, 5.2, 11, 8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cone(t, -9.5 + sx * 4, 38, 22 + sz * 4, 1.2, 5, 6).box(c, 9.5 + sx * 4.2, 38, 22 + sz * 4.2, 1.6, 2, 1.6);
    b.box(c, 0, 0, 24, 9, 22, 6).box(0x5a4a38, 0, 0, 27.1, 5, 10, 0.3, A).disc(0x5a4a38, 0, 10, 27.2, 2.5, 0, A);
    b.lat(c, 0, 24, -24, [[6, 0], [6, 10]], 8, A).cone(d, 0, 34, -24, 6.4, 13, 8);
    for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; b.cone(d, Math.cos(a) * 6, 34, -24 + Math.sin(a) * 6, 1.1, 5, 6); }
  }],

  // ───────── Países Bajos ─────────
  // Róterdam: Euromast (torre mirador de hormigón con el «nido de cuervo» y el mástil espacial)
  nl_euromast: [(b) => {
    b.lat(CONC, 0, 0, 0, [[5.4, 0], [4.6, 96]], 12).lat(0xdfe2e4, 0, 90, 0, [[4.6, 0], [15, 5], [15, 9.5], [10, 12], [10, 15], [4.6, 17]], 16, W, { sz: 0.72 });
    b.lat(0xe6e8ea, 0, 107, 0, [[2.6, 0], [2, 52], [0.8, 74], [0, 78]], 8).lat(0x9fc4dc, 0, 140, 0, [[2.4, 0], [4.6, 1], [4.6, 4.4], [2.4, 5.4]], 12, W).box(CONC, 0, 0, 0, 30, 5, 22);
  }],
  // Róterdam: casas cubo (Kubuswoningen: cubos amarillos apoyados sobre un vértice)
  nl_cubos: [(b) => {
    const cube = (x, z, a, rot) => {
      const h = a / 2, k1 = Math.SQRT1_2, ca = 1 / Math.sqrt(3), sa = Math.sqrt(2 / 3), cr = Math.cos(rot), sr = Math.sin(rot), V = [];
      for (const [px, py, pz] of [[-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h], [-h, h, -h], [h, h, -h], [h, h, h], [-h, h, h]]) {
        const x1 = (px - pz) * k1, z1 = (px + pz) * k1, y2 = py * ca + z1 * sa, z2 = -py * sa + z1 * ca;      // la diagonal del cubo, vertical
        V.push([x + x1 * cr - z2 * sr, 9 + a * 0.866 + y2, z + x1 * sr + z2 * cr]);
      }
      b.hex(0xe6c53a, V, W).lat(0xc9c4b8, x, 0, z, [[2.8, 0], [2.8, 11.5]], 6);
    };
    for (let k = 0; k < 4; k++) cube(-21 + k * 14, k % 2 ? 3 : -3, 13, k * 0.5);
    b.box(CONC, 0, 0, 0, 62, 1.2, 24);
  }],
  // Utrecht: torre del Dom (campanario gótico, el más alto del país) y, separada de él, la catedral
  nl_dom: [(b) => {
    const c = 0x9f6e52, s = 0xcdc0a4, d = 0x55606a, e = 0xa89880;
    b.box(c, 0, 0, 0, 16, 40, 16, A).box(s, 0, 40, 0, 17.4, 1.4, 17.4).box(c, 0, 41.4, 0, 13, 30, 13, A).box(s, 0, 71.4, 0, 14.4, 1.4, 14.4);
    b.lat(s, 0, 72.8, 0, [[6.4, 0], [6.4, 24], [7, 24], [7, 25.4], [5.6, 25.4]], 8, A).lat(d, 0, 98.2, 0, [[5.6, 0], [0.5, 14]], 8).beam(GOLD, 0, 112, 0, 0, 116, 0, 0.6, 1);
    clocks(b, 0x2c3a5c, 0, 62, 0, 13, 2.6, 0); clocks(b, GOLD, 0, 62, 0, 13.2, 2, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(s, sx * 7.4, 41.4, sz * 7.4, 1.6, 1.6, 7).pyr(s, sx * 6, 72.8, sz * 6, 1.4, 1.4, 8);
    nave(b, e, d, 0, -46, 20, 26, 36, 10); b.box(e, 0, 0, -40, 50, 26, 16).p4(d, 0, 26, -40, 51, 17, 0, 36, -40, 51, 0.3);
  }],
  // Utrecht: castillo de Haar (castillo neogótico de ladrillo con torres de chapitel de pizarra)
  nl_haar: [(b) => {
    const c = 0xa2553e, d = 0x4a5560, s = 0xd9ceb4;
    b.box(c, 0, 0, 0, 44, 24, 30, W).p4(d, 0, 24, 0, 45, 31, 0, 36, 0, 30, 4);
    for (const [x, z, r, h] of [[-22, 15, 7, 34], [22, 15, 6, 30], [-22, -15, 5.5, 28], [22, -15, 6.5, 40]]) b.cyl(c, x, 0, z, r, h, 12).lat(s, x, h - 1.5, z, [[r, 0], [r + 0.9, 1.5], [0, 1.5]], 12).cone(d, x, h, z, r + 0.6, r * 2.2, 12);
    b.box(c, 6, 0, -4, 11, 46, 11).pyr(d, 6, 46, -4, 12, 12, 18);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(c, 6 + sx * 5.5, 40, -4 + sz * 5.5, 1.5, 7, 8).cone(d, 6 + sx * 5.5, 47, -4 + sz * 5.5, 1.9, 6, 8);
    b.box(c, 0, 0, 19, 12, 20, 10).p4(d, 0, 20, 19, 13, 11, 0, 30, 19, 0.3, 11).box(DARK, 0, 0, 24.1, 4.6, 8, 0.3, A);
    for (const s2 of [-1, 1]) b.cyl(c, s2 * 7, 0, 24, 2.6, 24, 10).cone(d, s2 * 7, 24, 24, 3.1, 9, 10);
  }],
  // Ámsterdam: Rijksmuseum (palacio de ladrillo con dos torres y cubiertas de pizarra)
  nl_rijks: [(b) => {
    const c = 0x9c5a42, s = 0xd9ceb4, r = 0x4a5560;
    b.box(c, 0, 0, 0, 84, 20, 26, W).p4(r, 0, 20, 0, 85, 27, 0, 28, 0, 78, 8).box(s, 0, 9.6, 0, 84.4, 0.8, 26.4).box(s, 0, 19.4, 0, 84.8, 0.8, 26.8);
    b.box(c, 0, 0, 5, 30, 26, 24, W).p4(r, 0, 26, 5, 31, 25, 0, 38, 5, 22, 3).p4(c, 0, 26, 17.2, 14, 1, 0, 36, 17.2, 1, 1);
    for (const sx of [-1, 1]) {
      tower(b, c, r, sx * 17, 12, 8.5, 40, 17); b.box(s, sx * 17, 38.6, 12, 9.3, 1.4, 9.3);
      b.box(c, sx * 38, 0, 2, 12, 24, 30, W).p4(r, sx * 38, 24, 2, 13, 31, sx * 38, 36, 2, 6, 14);
    }
    for (const x of [-7, 0, 7]) b.box(DARK, x, 0, 17.1, 4.6, 8, 0.3, A).disc(DARK, x, 8, 17.2, 2.3, 0, A);
  }],
  // Ámsterdam: Westerkerk (iglesia con la torre más alta de la ciudad, rematada por la corona imperial azul)
  nl_wester: [(b) => {
    const c = 0x9a5f48, s = 0xd9d0b8, d = 0x55606a;
    nave(b, c, d, 0, -30, 26, 24, 50, 9);
    b.box(c, 0, 0, 0, 10.5, 42, 10.5).box(s, 0, 42, 0, 12.4, 1.2, 12.4).box(s, 0, 43.2, 0, 8.6, 12, 8.6, A).box(s, 0, 55.2, 0, 10, 1, 10).box(s, 0, 56.2, 0, 6.6, 10, 6.6, A).box(s, 0, 66.2, 0, 7.8, 0.9, 7.8).box(s, 0, 67.1, 0, 4.6, 7, 4.6, A);
    b.lat(0x2c5fae, 0, 74.1, 0, [[2.6, 0], [3.3, 2], [2.8, 4.6], [1, 6.6], [0.5, 7.4]], 10); ball(b, GOLD, 0, 81.5, 0, 1.1, 8, 1); b.beam(GOLD, 0, 83.5, 0, 0, 87, 0, 0.45, 1);
    clocks(b, 0x23305a, 0, 36, 0, 10.5, 2.4, 0); clocks(b, GOLD, 0, 36, 0, 10.7, 1.8);
  }],
  // Ámsterdam: molino De Gooyer (molino de viento de madera sobre base de ladrillo)
  nl_gooyer: [(b) => {
    molino(b, 0x8f5a44, 0x4a3f34, 0x2f3a30, 10, 30, 17);
    b.box(0x9a6a50, -17, 0, -2, 16, 9, 12, W).p4(ROOF, -17, 9, -2, 17, 13, -17, 14, -2, 17, 0.3);
  }],
  // Haarlem: molino De Adriaan (molino de viento sobre una alta torre de ladrillo, a orillas del Spaarne)
  nl_adriaan: [(b) => {
    molino(b, 0x9a5f48, 0x33423a, 0x2c342e, 16, 36, 18, 8.6);
    b.box(0xe9e2d0, 15, 0, -3, 12, 7, 10, W).p4(ROOF, 15, 7, -3, 13, 11, 15, 12, -3, 13, 0.3);
  }],
  // Haarlem: Grote Kerk o San Bavón (gran iglesia gótica con una esbelta torre de crucero)
  nl_bavo: [(b) => {
    const c = 0xb9ad98, d = 0x55606a, t = 0x8a949a;
    nave(b, c, d, 0, 0, 24, 26, 90, 12); b.box(c, 0, 0, -10, 64, 26, 20).p4(d, 0, 26, -10, 65, 21, 0, 38, -10, 65, 0.3);
    for (let z = -40; z <= 40; z += 10) for (const s of [-1, 1]) if (Math.abs(z + 10) > 12) b.box(c, s * 16, 0, z, 8, 14, 3).p4(d, s * 16, 14, z, 8, 3.6, s * 13, 18, z, 2, 3.6);
    b.lat(t, 0, 38, -10, [[4.6, 0], [4.6, 15], [5.6, 16], [3.6, 18], [3.6, 28], [4.6, 29], [2.2, 36], [2.8, 39], [0.3, 51]], 8).beam(GOLD, 0, 89, -10, 0, 92, -10, 0.4, 1);
  }],

  // ───────── Grecia ─────────
  // Salónica: Torre Blanca (torreón cilíndrico almenado del paseo marítimo)
  gr_blanca: [(b) => {
    const c = 0xe6dfcc;
    b.lat(c, 0, 0, 0, [[11.8, 0], [11.4, 26], [12.2, 26.6], [12.2, 27.6], [0, 27.6]], 16).lat(c, 0, 27.6, 0, [[6, 0], [6, 6.4], [6.5, 6.8], [6.5, 7.6], [0, 7.6]], 12);
    for (let j = 0; j < 16; j++) { const a = j / 16 * TAU; b.box(c, Math.cos(a) * 11.6, 27.6, Math.sin(a) * 11.6, 1.9, 2, 1.9); if (j % 2) b.box(c, Math.cos(a) * 6, 35.2, Math.sin(a) * 6, 1.5, 1.6, 1.5); }
    for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) { const a = (j + (k % 2) * 0.5) / 6 * TAU; b.box(0x5a5448, Math.cos(a) * 11.6, 5 + k * 5.4, Math.sin(a) * 11.6, 1.1, 1.8, 1.1); }
    b.beam(WHITE, 0, 35.2, 0, 0, 44, 0, 0.4).box(0x2f6fb0, 1.9, 41, 0, 3.6, 2.4, 0.2);
  }],
  // Salónica: Rotonda de Galerio (gran rotonda romana de ladrillo, con su alminar)
  gr_rotonda: [(b) => {
    const c = 0xb98a68;
    b.lat(c, 0, 0, 0, [[14.5, 0], [14.5, 20], [15.3, 20.6]], 16, A).lat(ROOF, 0, 20.6, 0, [[15.6, 0], [9, 5.4], [0, 7.4]], 16);
    b.box(c, 0, 0, -17, 12, 14, 10).p4(ROOF, 0, 14, -17, 13, 11, 0, 17, -17, 0.3, 11).lat(c, 0, 0, -22, [[6, 0], [6, 12]], 10).cone(ROOF, 0, 12, -22, 6.4, 4, 10);
    b.box(c, 0, 0, 15, 9, 11, 5).p4(ROOF, 0, 11, 15, 10, 6, 0, 14, 15, 0.3, 6).box(0x5a4030, 0, 0, 17.6, 4, 7, 0.3, A);
    b.lat(0xe9e4d6, 23, 0, 8, [[2.3, 0], [2, 24], [3, 24.6], [3, 26], [1.7, 26], [1.6, 34], [0, 40]], 10);
  }],
  // Patras: catedral de San Andrés (gran iglesia neobizantina de cúpulas plomizas)
  gr_andres: [(b) => {
    const c = 0xefe6d0, d = 0x8fa0aa, s = 0xd4c8ac;
    b.box(c, 0, 0, 0, 42, 22, 52, A).box(s, 0, 22, 0, 43.4, 1.2, 53.4);
    b.box(c, 0, 23, -2, 26, 8, 26).cyl(c, 0, 31, -2, 9.5, 9, 16, A).dome(d, 0, 40, -2, 10, 9, 16).beam(GOLD, 0, 49, -2, 0, 55, -2, 0.7, 1).beam(GOLD, -1.6, 53, -2, 1.6, 53, -2, 0.5, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(c, sx * 15, 23, -2 + sz * 17, 3.6, 4.6, 10, A).dome(d, sx * 15, 27.6, -2 + sz * 17, 3.8, 3.6, 10);
    for (const s2 of [-1, 1]) b.box(c, s2 * 16, 0, 27, 9, 34, 9, A).box(s, s2 * 16, 34, 27, 10, 1, 10).cyl(c, s2 * 16, 35, 27, 3.6, 5, 8, A).dome(d, s2 * 16, 40, 27, 3.8, 3.6, 10);
    b.box(c, 0, 0, 28, 20, 26, 6, A).p4(c, 0, 26, 28, 20, 6, 0, 31, 28, 0.3, 6);
  }],
  // Patras: el Faro (faro de piedra del paseo marítimo)
  gr_faro: [(b) => {
    const c = 0xd9cdb4;
    b.box(c, 0, 0, 0, 20, 7, 14, A).box(0xc4b698, 0, 7, 0, 21, 0.8, 15).lat(c, 0, 7.8, 0, [[4.4, 0], [3.3, 20], [4.4, 20.6], [4.4, 21.6], [0, 21.6]], 12);
    b.cyl(LIGHT, 0, 29.4, 0, 2.3, 3.6, 10, 1).cone(0x4a6a5a, 0, 33, 0, 2.9, 2.6, 10).beam(GREY, 0, 35.6, 0, 0, 38, 0, 0.3);
  }],
  // Atenas: la Acrópolis (la roca amurallada con el Partenón en lo alto)
  gr_acropolis: [(b) => {
    const c = 0xe9dfc6, d = 0xcbbc9c, o = { sx: 1.45, sz: 0.8 };
    b.lat(0xa89c84, 0, 0, 0, [[48, -3], [44, 14], [41, 19]], 12, 0, o).lat(d, 0, 18, 0, [[41, 0], [40.4, 6.6], [0, 6.6]], 12, 0, o);
    b.box(c, 6, 24.6, -2, 62, 2, 28).box(d, 6, 26.6, -2, 40, 11, 13);
    cols(b, c, -22.6, 10.4, 34.6, 10.4, 13, 26.6, 1.35, 14); cols(b, c, -22.6, -14.4, 34.6, -14.4, 13, 26.6, 1.35, 14);
    for (const x of [-22.6, 34.6]) { cols(b, c, x, -9.44, x, 5.44, 4, 26.6, 1.35, 14); b.box(c, x, 40.6, -2, 3.2, 3, 28).p4(c, x, 43.6, -2, 3, 28, x, 48.6, -2, 3, 0.3); }
    for (const z of [10.4, -14.4]) b.box(c, 6, 40.6, z, 60, 3, 3.2);
    b.box(c, -42, 24.6, -12, 12, 8, 9).p4(d, -42, 32.6, -12, 12.6, 9.6, -42, 35, -12, 12.6, 0.3);        // el Erecteion
    b.box(c, -52, 24.6, 4, 7, 9, 16); cols(b, c, -47.6, -2, -47.6, 10, 5, 24.6, 0.8, 9);                // los Propileos
  }],
  // Atenas: templo de Zeus Olímpico (las colosales columnas que quedan en pie) y arco de Adriano
  gr_zeus: [(b) => {
    const c = 0xe6dcc2, d = 0xcdbf9e;
    b.box(d, 0, 0, 0, 86, 2, 40);
    const col = (x, z) => b.cyl(c, x, 2, z, 1.75, 25, 10).box(c, x, 27, z, 4.4, 2.4, 4.4);
    for (let i = 0; i < 5; i++) for (const z of [-9, 0, 9]) if (i > 0 || z) col(14 + i * 7.5, z);
    for (const z of [-9, 9]) b.box(c, 29, 29.4, z, 34, 2.6, 3.8);
    b.box(c, 44, 29.4, 0, 3.8, 2.6, 21.8);
    col(-22, -9); col(-29.5, -9); b.box(c, -25.75, 29.4, -9, 11.3, 2.6, 3.8);
    for (let k = 0; k < 6; k++) b.lat(c, -14 + k * 3.7, 3.7, 7 + k * 0.5, [[0.01, -1.7], [1.7, -1.7], [1.7, 1.7], [0.01, 1.7]], 8);      // la columna caída
    b.at(-37, 2, 12, 1.5, (q) => {
      for (const s of [-1, 1]) q.box(c, s * 4.6, 0, 0, 3, 8, 2.2).p4(c, s * 2.6, 5.5, 0, 1, 2.2, s * 1.6, 8, 0, 3, 2.2);
      q.box(c, 0, 8, 0, 12.4, 1.6, 2.4).box(c, 0, 14.6, 0, 12, 1, 1.6).p4(c, 0, 15.6, 0, 5, 1.6, 0, 17.4, 0, 0.3, 1.6);
      for (const x of [-5.4, -1.9, 1.9, 5.4]) q.box(c, x, 9.6, 0, 0.9, 5, 0.9);
    });
  }, { plaza: 0xcbbd9c }],
  // Atenas: monte Licabeto (colina cónica con la capilla blanca de San Jorge en la cima)
  gr_licabeto: [(b) => {
    b.lat(0x7c8a58, 0, 0, 0, [[54, -3], [42, 14], [27, 32], [13, 44], [0, 47]], 12, 0, { sx: 1.2 }).lat(0xb4a88e, 0, 35, 0, [[24, 0], [13, 9.6], [0, 12]], 9);
    b.box(WHITE, 0, 46.6, 0, 11, 5, 7.6).p4(0xe6e0d0, 0, 51.6, 0, 11.4, 8, 0, 53.6, 0, 11.4, 0.3).box(WHITE, 4.6, 46.6, 2.4, 2.8, 9.6, 2.8, A).pyr(0xc8553a, 4.6, 56.2, 2.4, 3.2, 3.2, 2.2);
    b.beam(WHITE, -6, 46.6, 0, -6, 59, 0, 0.35).box(0x2f6fb0, -4.1, 56.2, 0, 3.6, 2.4, 0.2);
  }],
  // Heraclión: palacio de Cnosos (pórtico minoico de columnas rojas y cuernos de consagración)
  gr_cnosos: [(b) => {
    const c = 0xdccba4, d = 0xc4b088, r = 0xa8342a, k = 0x2a2422, o = 0xd9a040, bl = 0x3a6a9a;
    b.box(c, 0, 0, 0, 48, 6, 26).box(d, 0, 6, -2, 46, 0.8, 22).p4(d, 0, 0, 16, 22, 8, 0, 6, 14, 22, 2);
    const col = (x, y, z, h) => b.lat(r, x, y, z, [[1.3, 0], [2, h]], 10).cyl(k, x, y + h, z, 2.5, 1.2, 10);
    for (const x of [-12, -4, 4, 12]) col(x, 6.8, 7, 10);
    b.box(c, 0, 18, 2, 34, 3, 14).box(bl, 0, 18.6, 9.1, 34, 0.9, 0.3).box(o, 0, 6.8, -4.6, 30, 11.2, 1).box(0xb0503a, 0, 9, -4, 12, 5, 0.4);
    for (const s of [-1, 1]) b.box(c, s * 16, 6.8, 1, 2.4, 11.2, 12).box(c, s * 11.5, 21, 0.6, 1.6, 8.2, 9);
    for (const x of [-7, 0, 7]) col(x, 21, 5, 7);
    b.box(o, 0, 21, -3.4, 22, 8.2, 1).box(c, 0, 29.2, 1, 25, 2.4, 11).box(bl, 0, 29.8, 6.6, 25, 0.8, 0.3);
    for (const s of [-1, 1]) b.p4(c, s * 2.6, 33, 1, 3.4, 2, s * 5, 38.6, 1, 0.7, 1.4);
    b.box(c, 0, 31.6, 1, 8.6, 1.6, 2.2);
  }, { plaza: 0xcdbb94 }],
  // Heraclión: Koules (fortaleza veneciana del puerto, con el espigón)
  gr_koules: [(b) => {
    const c = 0xd9c49c, d = 0xc4ac80;
    b.p4(c, 0, -4, 0, 58, 46, 0, 15, 0, 51, 39).box(d, 0, 15, 0, 47, 0.6, 35);
    for (const z of [-18.2, 18.2]) merlons(b, c, -24, z, 24, z, 11, 15, 2.6);
    for (const x of [-24.2, 24.2]) merlons(b, c, x, -13.4, x, 13.4, 6, 15, 2.6);
    b.lat(c, -27, -4, 13, [[13, 0], [11.4, 21], [0, 21]], 12);
    for (let j = 0; j < 10; j++) { const a = j / 10 * TAU; b.box(c, -27 + Math.cos(a) * 10.4, 17, 13 + Math.sin(a) * 10.4, 2.2, 2.2, 2.2); }
    b.cyl(c, 14, 15, -8, 3, 8, 10).lat(WHITE, 14, 23, -8, [[1.7, 0], [1.3, 7], [0, 8.6]], 8).box(0x5a4a38, 6, 0, 22.6, 4.4, 6, 0.4, A);
    b.box(0xb0a690, 40, -4, 14, 30, 6.5, 9);
  }, { sea: 1 }],

  // ───────── Austria ─────────
  // Innsbruck: trampolín de saltos de Bergisel (torre con mirador y la pista de despegue)
  at_bergisel: [(b) => {
    const c = 0xd4d7d9, st = 0x8a9096;
    b.box(c, -26, 0, 0, 7.5, 50, 7.5);
    b.hex(0x9fb8c8, [[-33, 41, -6.5], [-14, 43, -5], [-14, 43, 5], [-33, 41, 6.5], [-34, 49, -7.5], [-10, 50, -5.5], [-10, 50, 5.5], [-34, 49, 7.5]], W).box(st, -24, 49.6, 0, 16, 1, 12);
    const ramp = (x0, y0, x1, y1) => { b.hex(0xe9ecee, [[x0, y0 - 1.6, -3], [x1, y1 - 1.6, -3], [x1, y1 - 1.6, 3], [x0, y0 - 1.6, 3], [x0, y0, -3], [x1, y1, -3], [x1, y1, 3], [x0, y0, 3]]); for (const s of [-1, 1]) b.beam(st, x0, y0 + 1.1, s * 3, x1, y1 + 1.1, s * 3, 0.35); };
    ramp(-16, 42, 22, 13); ramp(22, 13, 36, 6.4); ramp(36, 6.4, 46, 5);
    for (const [x, y] of [[-4, 31.4], [12, 19.6]]) for (const s of [-1, 1]) b.beam(st, x, y, s * 2.6, x - 6, 0, s * 5.4, 0.9);
    b.box(c, 44, 0, 0, 6, 4.2, 8).box(CONC, -26, 0, 0, 16, 3, 16);
  }],
  // Innsbruck: Tejadillo de Oro (Goldenes Dachl) y torre de la ciudad (Stadtturm), con su cúpula de cebolla
  at_dachl: [(b) => {
    const c = 0xece6d4, d = 0xcbc0a4;
    b.box(c, -14, 0, 0, 9.5, 32, 9.5).box(d, -14, 32, 0, 11.6, 1.2, 11.6).lat(c, -14, 33.2, 0, [[4.4, 0], [4.4, 6]], 8, A);
    onion(b, COPPER, -14, 39.2, 0, 4.6, 10); b.cyl(c, -14, 49.4, 0, 1.2, 3, 8); onion(b, COPPER, -14, 52.4, 0, 1.5, 8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.cyl(c, -14 + sx * 5, 30, sz * 5, 1.4, 6, 8); onion(b, COPPER, -14 + sx * 5, 36, sz * 5, 1.5, 8); }
    clocks(b, 0x23305a, -14, 25, 0, 9.5, 2.2, 0, [0, 1, 3]); clocks(b, GOLD, -14, 25, 0, 9.7, 1.7, 1, [0, 1, 3]);
    b.box(c, 6, 0, -2, 22, 20, 14, W).p4(ROOF, 6, 20, -2, 23, 15, 6, 27, -2, 23, 0.3).box(d, 6, 0, 6.4, 9, 13, 3.6, A).p4(GOLD, 6, 13, 6.6, 10.4, 5, 6, 18, 5, 9, 0.6, 1);
  }],
  // Salzburgo: fortaleza de Hohensalzburg (el castillo blanco sobre el monte)
  at_hohensalzburg: [(b) => {
    const c = 0xeae5d6, d = 0xcfc8b4, o = { sx: 1.4, sz: 0.8 };
    b.lat(0x5f7a48, 0, 0, 0, [[50, -3], [44, 16], [36, 28], [0, 31]], 12, 0, o).lat(0x8f8a7c, 0, 21, 0, [[39, 0], [35.6, 8]], 12, 0, o);
    b.box(d, 0, 28, 0, 88, 8, 30).box(c, -4, 36, -2, 60, 13, 18, W).p4(ROOF, -4, 49, -2, 61, 19, -4, 56, -2, 52, 0.3);
    b.box(c, 10, 36, -3, 22, 24, 15, W).p4(ROOF, 10, 60, -3, 23, 16, 10, 67, -3, 14, 0.3);
    for (const [x, z, r, h] of [[-38, 6, 6, 18], [36, 5, 6.5, 20], [-20, 10, 4.4, 14], [28, -10, 5, 16]]) b.cyl(c, x, 30, z, r, h, 12).cone(ROOF, x, 30 + h, z, r + 0.6, r * 1.3, 12);
    merlons(b, d, -42, 14.2, 42, 14.2, 22, 36, 1.6);
  }],
  // Salzburgo: catedral (fachada barroca de mármol con dos torres y cúpula de cobre)
  at_domsalz: [(b) => {
    const c = 0xe9e6dc, d = 0xbfc2b8, g = COPPER;
    nave(b, d, 0x7f8a84, 0, -8, 28, 28, 70, 8);
    b.box(c, 0, 0, 30, 34, 32, 8, A).p4(c, 0, 32, 30, 16, 8, 0, 40, 30, 0.3, 8);
    for (const s of [-1, 1]) { b.box(c, s * 13, 0, 30, 10, 46, 10, A).box(c, s * 13, 46, 30, 11, 1, 11).lat(c, s * 13, 47, 30, [[4.4, 0], [4.4, 10]], 8, A).lat(g, s * 13, 57, 30, [[4.8, 0], [4.2, 4], [2, 7.4], [1.2, 8.4], [1.2, 11]], 8); onion(b, g, s * 13, 68, 30, 1.4, 8); }
    b.box(d, 0, 0, -24, 56, 26, 22).lat(d, 0, 30, -24, [[10.5, 0], [10.5, 12]], 8, A).lat(g, 0, 42, -24, [[11, 0], [10, 6], [7, 12], [3, 16], [2.2, 17]], 8).cyl(d, 0, 59, -24, 2.2, 5, 8).dome(g, 0, 64, -24, 2.4, 3, 8);
  }],
  // Viena: catedral de San Esteban (tejado de tejas de colores en zigzag y la gran aguja gótica del sur)
  at_stephansdom: [(b) => {
    const c = 0xc9c0ac, d = 0xa8a090, T = [0xd9b83a, 0x2f6a4a, 0x26262a, 0xe8e2d0, 0x2f6a4a];
    b.box(c, 0, 0, 0, 28, 28, 76, A);
    for (let k = 0; k < 19; k++) b.p4(T[k % 5], 0, 28, -36 + k * 4, 29, 4, 0, 58, -36 + k * 4, 0.4, 4);
    b.box(c, 21, 0, -10, 13, 62, 13, A).lat(c, 21, 62, -10, [[6.4, 0], [5, 18]], 8, A).lat(d, 21, 80, -10, [[5, 0], [0.5, 54]], 8).beam(GOLD, 21, 134, -10, 21, 138, -10, 0.5, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(d, 21 + sx * 6, 62, -10 + sz * 6, 2, 2, 16);
    b.box(c, -21, 0, -10, 13, 50, 13, A).lat(c, -21, 50, -10, [[4, 0], [4, 7]], 8).dome(COPPER, -21, 57, -10, 4.2, 4.6, 8);
    b.box(c, 0, 0, 39, 34, 30, 4, A).p4(c, 0, 30, 39, 16, 4, 0, 42, 39, 0.3, 4);
    for (const s of [-1, 1]) b.box(c, s * 11, 0, 39, 7, 44, 7).lat(d, s * 11, 44, 39, [[3.5, 0], [0.3, 21]], 8);
  }],
  // Viena: Riesenrad (la noria del Prater, con sus vagones rojos)
  at_riesenrad: [(b) => { wheel(b, 31, 0x6a7076, 0xc23a2e); b.box(0xd9d2c0, 0, 0, 8, 30, 6, 10, W); }],
  // Viena: Karlskirche (iglesia barroca: cúpula oval de cobre, pórtico de templo y dos columnas historiadas)
  at_karlskirche: [(b) => {
    const c = 0xf0ece0, d = COPPER;
    b.box(c, 0, 0, -10, 30, 22, 40, A);
    b.cyl(c, 0, 22, -10, 13, 18, 12, A).lat(d, 0, 40, -10, [[13.4, 0], [12.6, 8], [9.6, 16], [5, 22], [2.4, 24]], 12, 0, { sz: 1.15 }).cyl(c, 0, 64, -10, 2.4, 6, 8).dome(d, 0, 70, -10, 2.6, 3, 8).beam(GOLD, 0, 73, -10, 0, 78, -10, 0.6, 1);
    cols(b, c, -8, 16, 8, 16, 6, 0, 1, 14); b.box(c, 0, 14, 14, 20, 2, 8).p4(c, 0, 16, 14, 20, 8, 0, 21, 14, 0.3, 8);
    for (const s of [-1, 1]) {
      b.cyl(0xe6e0d0, s * 17, 0, 10, 2.6, 33, 12).box(c, s * 17, 33, 10, 6.4, 1.4, 6.4).cyl(c, s * 17, 34.4, 10, 1.8, 5, 8).dome(d, s * 17, 39.4, 10, 2, 2.4, 8).cone(GOLD, s * 17, 41.8, 10, 0.5, 3, 6, 1);
      b.box(c, s * 30, 0, 6, 12, 24, 12, A).p4(d, s * 30, 24, 6, 13, 13, s * 30, 32, 6, 5, 5).box(c, s * 30, 32, 6, 4, 4, 4).box(c, s * 22, 0, 0, 8, 14, 10);
    }
  }],
  // Graz: Uhrturm (la torre del reloj, con su balconada de madera, en lo alto del Schlossberg)
  at_uhrturm: [(b) => {
    const c = 0xf0ece0, r = 0x8a3a2c;
    b.lat(0x4f7a3e, 0, 0, 0, [[48, -3], [38, 14], [22, 24], [0, 26]], 12, 0, { sx: 1.2 }).lat(0x8f8a7c, 0, 21, 0, [[19, 0], [17.4, 5.6], [0, 5.6]], 10);
    b.box(c, 0, 26, 0, 13, 22, 13).box(WOOD, 0, 44.4, 0, 17.6, 3.6, 17.6).p4(r, 0, 48, 0, 18.8, 18.8, 0, 65, 0, 3, 3).pyr(r, 0, 65, 0, 3.2, 3.2, 5);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cone(r, sx * 7.4, 48, sz * 7.4, 1.6, 7.6, 6);
    clocks(b, 0xf6f2e6, 0, 36, 0, 13, 4.9, 0); clocks(b, 0x2a2a2e, 0, 36, 0, 13.2, 4.2, 0); clocks(b, GOLD, 0, 36, 0, 13.4, 1.1, 1);
  }],
  // Graz: Kunsthaus (museo de arte: la gran burbuja azul con toberas en la cubierta)
  at_kunsthaus: [(b) => {
    const c = 0x27376f;
    b.box(0x8fb0c4, 0, 0, 0, 62, 6, 34, W).lat(c, 0, 5, 0, [[24, 0], [27, 4], [26, 10], [20, 16], [10, 20], [0, 21.4]], 16, W, { sx: 1.35, sz: 0.78 });
    for (const [x, z] of [[-18, -4], [-9, 4], [-10, -9], [0, -3], [2, 7], [10, -8], [11, 3], [20, -2], [-24, 3], [24, 6]]) {
      const q = Math.hypot(x / 1.35, z / 0.78) / 24, y = 26.4 - q * q * 11;
      b.beam(c, x, y - 6, z, x - 1.4, y + 4.4, z - 2.6, 3.4, 0, 2.6).box(LIGHT, x - 1.4, y + 4.2, z - 2.6, 2, 0.6, 2, 1);
    }
    b.box(0x9fc4dc, 2, 22, 15, 56, 3.2, 4.4, W).box(0xd9d2c0, -41, 0, 0, 14, 22, 30, W);
  }],

  // ───────── Alemania ─────────
  // Múnich: Frauenkirche (catedral de ladrillo con dos torres de cúpula de cebolla)
  de_frauenkirche: [(b) => {
    const c = 0xa55a40, r = 0x9a4c36;
    nave(b, c, r, 0, -26, 36, 34, 86, 17);
    for (const s of [-1, 1]) { b.box(c, s * 10.5, 0, 24, 12, 74, 12, A).lat(c, s * 10.5, 74, 24, [[6, 0], [6, 10]], 8, A); onion(b, COPPER, s * 10.5, 84, 24, 6.4, 12); b.beam(GOLD, s * 10.5, 99, 24, s * 10.5, 102, 24, 0.5, 1); }
    b.box(c, 0, 0, 24, 9, 40, 10).box(0x4a3a30, 0, 0, 30.1, 5, 12, 0.3, A);
  }],
  // Múnich: Olympiaturm (torre de telecomunicaciones del parque olímpico)
  de_olympiaturm: [(b) => {
    b.lat(CONC, 0, 0, 0, [[9, 0], [5.6, 40], [4.4, 118]], 14);
    b.lat(0xd9dcde, 0, 108, 0, [[4.4, 0], [11.5, 3], [11.5, 9], [8, 11], [8, 13], [10, 15], [10, 20], [5, 23], [4.4, 23]], 16, W).lat(CONC, 0, 131, 0, [[4.4, 0], [3, 16]], 10);
    for (let k = 0; k < 5; k++) b.lat(k % 2 ? 0xe8e8e8 : 0xd8432a, 0, 147 + k * 9, 0, [[2.2 - k * 0.38, 0], [1.9 - k * 0.38, 9]], 8, k === 4 ? 1 : 0);
    b.box(CONC, 0, 0, 0, 34, 4, 34);
  }],
  // Fráncfort: torre Commerzbank (rascacielos de planta triangular con jardines en altura)
  de_commerzbank: [(b) => {
    const c = 0xc9cdd0;
    b.lat(0x6f8aa0, 0, 0, 0, [[20, 0], [20, 150], [0, 150]], 3, W);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; b.cyl(c, Math.cos(a) * 19, 0, Math.sin(a) * 19, 5.6, [164, 150, 157][k], 10); }
    for (let i = 0; i < 9; i++) b.lat(GLASSD, 0, 14 + i * 15, 0, [[20.5, 0], [20.5, 9]], 1, W, { a0: (i % 3) / 3 * TAU, a1: (i % 3 + 1) / 3 * TAU });
    b.beam(c, 19, 164, 0, 19, 206, 0, 1.6, 1, 0.4).box(CONC, 0, 0, 0, 52, 5, 52);
  }],
  // Fráncfort: Messeturm (torre de la Feria: rascacielos de granito rojo rematado en pirámide)
  de_messeturm: [(b) => {
    const c = 0xa8604c, g = 0x8f5040;
    b.box(c, 0, 0, 0, 30, 12, 30, W).box(c, 0, 12, 0, 24, 116, 24, W);
    for (const d of DIRS) b.box(g, d[0] * 12, 12, d[2] * 12, d[0] ? 1.6 : 10, 120, d[0] ? 10 : 1.6, W);
    b.cyl(0x9fb4c4, 0, 128, 0, 11.6, 12, 16, W).pyr(c, 0, 140, 0, 21, 21, 36, W);
  }],
  // Berlín: puerta de Brandeburgo (columnata dórica coronada por la cuadriga)
  de_brandenburgo: [(b) => b.at(0, 0, 0, 1.5, (q) => {
    const c = 0xd9cfb6, d = 0xc2b698, g = 0x5f8f80;
    for (const x of [-15.5, -9.6, -3.4, 3.4, 9.6, 15.5]) { q.box(c, x, 0, 0, 1.9, 13.5, 9.4); for (const z of [-5, 5]) q.cyl(c, x, 0, z, 0.95, 13.5, 10); }
    q.box(c, 0, 13.5, 0, 34.5, 3, 11.4).box(d, 0, 16.5, 0, 35.6, 0.7, 12.4).box(c, 0, 17.2, 0, 22, 3.4, 9.6).box(d, 0, 20.6, 0, 12, 1, 7);
    for (const x of [-2.7, -0.9, 0.9, 2.7]) q.box(g, x, 21.6, 1.6, 1, 2.2, 3.2).box(g, x, 23.4, 3, 0.8, 1.3, 1.2);
    q.box(g, 0, 21.6, -1.8, 2.6, 1.4, 2.4).box(g, 0, 23, -2, 1.1, 3, 1).beam(g, 0.8, 24, -1.6, 0.8, 29, -1.6, 0.3).box(g, 0.8, 28.4, -1.6, 1.4, 1.4, 0.3);
    for (const s of [-1, 1]) q.box(c, s * 25, 0, 0, 9, 8.5, 13, A).p4(d, s * 25, 8.5, 0, 9.8, 13.8, s * 25, 11, 0, 0.3, 13.8);
  })],
  // Berlín: Fernsehturm (torre de televisión de Alexanderplatz, con su esfera de acero)
  de_fernsehturm: [(b) => {
    b.lat(CONC, 0, 0, 0, [[9, 0], [6, 26], [4.6, 116]], 14).box(CONC, 0, 0, 0, 44, 6, 44);
    ball(b, 0xc4c9ce, 0, 108, 0, 11, 16); b.lat(GLASSD, 0, 117.7, 0, [[11.06, 0], [11.06, 2.6]], 16, W);
    b.lat(0xe8e8e8, 0, 129, 0, [[3, 0], [2.4, 14]], 10);
    for (let k = 0; k < 6; k++) b.lat(k % 2 ? 0xe8e8e8 : 0xd8432a, 0, 143 + k * 9.5, 0, [[2 - k * 0.28, 0], [1.72 - k * 0.28, 9.5]], 8, k === 5 ? 1 : 0);
  }],
  // Berlín: Reichstag (el Parlamento, con sus cuatro torres y la cúpula de vidrio)
  de_reichstag: [(b) => {
    const c = 0xcfc6b0, d = 0xb4aa92;
    b.box(c, 0, 0, 0, 92, 22, 54, A).box(d, 0, 22, 0, 93.4, 1.6, 55.4);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(c, sx * 40, 0, sz * 21, 15, 31, 15, A).box(d, sx * 40, 31, sz * 21, 16.4, 1.4, 16.4).box(c, sx * 40, 32.4, sz * 21, 11, 3, 11);
    b.box(c, 0, 0, 29, 30, 23.6, 6).box(d, 0, 0, 33, 30, 4, 4).box(c, 0, 20, 33, 30, 3.6, 4.4).p4(c, 0, 23.6, 31, 30, 9, 0, 30, 31, 0.3, 9); cols(b, c, -12.5, 33.4, 12.5, 33.4, 6, 4, 1.3, 16);
    b.cyl(d, 0, 23.6, 0, 15, 2.6, 16).lat(0xa9cbe0, 0, 26.2, 0, [[14, 0], [13.2, 6], [10.6, 11.6], [6, 15.6], [2.4, 17]], 16, W).cyl(0xdfe6ea, 0, 43.2, 0, 2.4, 0.8, 10);
    for (const s of [-1, 1]) b.beam(WHITE, s * 40, 35.4, 21, s * 40, 46, 21, 0.4).box(0xd8a020, s * 40 + 2, 43, 21, 3.6, 0.8, 0.2).box(0xc02a22, s * 40 + 2, 43.8, 21, 3.6, 0.8, 0.2).box(0x1c1c1e, s * 40 + 2, 44.6, 21, 3.6, 0.8, 0.2);
  }],
  // Colonia: catedral (las dos grandes agujas góticas de piedra oscura)
  de_dom: [(b) => {
    const c = 0x6e6a62, d = 0x58554e, r = 0x5a6670;
    nave(b, c, r, 0, -18, 26, 44, 96, 15); b.box(c, 0, 0, -22, 72, 44, 20).p4(r, 0, 44, -22, 73, 21, 0, 59, -22, 73, 0.3);
    for (let z = -60; z <= 14; z += 9.2) for (const s of [-1, 1]) if (Math.abs(z + 22) > 12) b.box(d, s * 17, 0, z, 6, 26, 2.4).pyr(d, s * 17, 26, z, 2.4, 2.4, 9);
    b.lat(d, 0, 59, -22, [[2.6, 0], [0.3, 26]], 8);
    for (const s of [-1, 1]) {
      b.box(c, s * 11, 0, 40, 17, 82, 17, A).lat(c, s * 11, 82, 40, [[7.6, 0], [7.2, 18]], 8, A).lat(d, s * 11, 100, 40, [[7.2, 0], [0.5, 54]], 8).beam(d, s * 11, 154, 40, s * 11, 158, 40, 0.8);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(d, s * 11 + sx * 7.2, 82, 40 + sz * 7.2, 2.6, 2.6, 20);
      b.box(0x35332e, s * 11, 0, 48.6, 5, 12, 0.3, A);
    }
    b.box(0x35332e, 0, 0, 48.6, 6.4, 16, 0.3, A);
  }],
  // Colonia: Kranhäuser (los tres edificios «grúa» del puerto del Rin, en voladizo sobre el río)
  de_kranhaus: [(b) => {
    for (const x of [-34, 0, 34]) {
      const g = x ? 0x8fa8ba : 0x7f9ab0;
      b.box(g, x, 0, -24, 17, 38, 15, W).box(g, x, 38, 0, 17, 20, 64, W).box(GLASSD, x, 0, 9, 6, 38, 6, W).box(0xd9dce0, x, 58, 0, 17.6, 0.8, 64.6);
    }
    b.box(CONC, 0, 0, 0, 96, 1, 70);
  }],

  // ───────── Suecia ─────────
  // Malmö: Turning Torso (rascacielos blanco que gira un cuarto de vuelta de la base a la cima)
  se_torso: [(b) => {
    const n = 9, hh = 19, st = hh + 1.8;
    for (let k = 0; k < n; k++) {
      const a0 = 0.3 + k * (Math.PI / 2) / (n - 1), a1 = a0 + (Math.PI / 2) / (n - 1), y = k * st;
      b.lat(0xe9ecee, 0, y, 0, [[0.01, 0], [12.5, 0], [12.5, hh], [0, hh]], 5, W, { a0, a1: a0 + TAU });
      b.beam(0xf6f7f8, Math.cos(a0) * 15.5, y, Math.sin(a0) * 15.5, Math.cos(a1) * 15.5, y + st, Math.sin(a1) * 15.5, 1.3).beam(0xf6f7f8, Math.cos(a0) * 15.5, y + 1, Math.sin(a0) * 15.5, Math.cos(a0) * 12, y + hh / 2, Math.sin(a0) * 12, 0.7);
    }
    b.cyl(0xbfc4c8, 0, 0, 0, 5.4, n * st, 12).box(CONC, 0, 0, 0, 36, 3, 36);
  }],
  // Malmö: Malmöhus (castillo renacentista de ladrillo rojo con dos torres de artillería)
  se_malmohus: [(b) => {
    const c = 0xa8523c, r = 0x8a3f30;
    b.box(c, 0, 0, 0, 62, 15, 15).p4(r, 0, 15, 0, 63, 16, 0, 25, 0, 63, 0.3);
    for (const z of [-7.6, 7.6]) { vanos(b, -29, z, -7, z, 5, 8.5, 1.5, 2.6); vanos(b, 7, z, 29, z, 5, 8.5, 1.5, 2.6); }
    for (const s of [-1, 1]) { b.p4(c, s * 31.2, 15, 0, 1.4, 15, s * 31.2, 26.5, 0, 1.4, 3); b.lat(c, s * 31, 0, 11, [[9, 0], [9, 12], [9.6, 12.6]], 14).cone(r, s * 31, 12.6, 11, 9.9, 6, 14); }
    b.box(c, 0, 0, 6, 12, 20, 8).p4(r, 0, 20, 6, 13, 9, 0, 27, 6, 0.3, 9).box(DARK, 0, 0, 10.1, 4, 7, 0.3, A);
  }],
  // Gotemburgo: Lilla Bommen (el «Pintalabios»: torre de oficinas a franjas rojas y blancas, junto al puerto)
  se_lapiz: [(b) => {
    const R = 0xc44a3c, Wt = 0xf0ece4;
    for (let k = 0; k < 14; k++) b.box(k % 2 ? Wt : R, 0, k * 4.4, 0, 26, 4.4, 26, W);
    b.p4(R, 0, 61.6, 0, 26, 26, 0, 66, 0, 31, 31, W).box(Wt, 0, 66, 0, 31, 5, 31, W).box(R, 0, 71, 0, 31, 5, 31, W).p4(R, 0, 76, 0, 31, 31, 0, 80, 0, 24, 24).box(Wt, 0, 80, 0, 16, 5, 16, W).beam(GREY, 0, 85, 0, 0, 98, 0, 0.6);
    b.box(CONC, 0, 0, 0, 40, 3, 40);
  }],
  // Gotemburgo: Masthuggskyrkan (iglesia de ladrillo de torre maciza, sobre un cerro de roca)
  se_masthugg: [(b) => {
    const c = 0x8f4c3a, r = 0x3c3a3c;
    b.lat(0x77736a, 0, 0, 0, [[46, -3], [38, 10], [28, 15], [0, 16]], 10, 0, { sx: 1.25 });
    b.at(0, 15.6, 0, 1, (q) => {
      nave(q, c, r, -4, -8, 22, 16, 44, 15);
      q.box(c, 9, 0, 16, 14, 40, 14).p4(c, 9, 40, 16, 14, 14, 9, 46, 16, 16.5, 16.5, A).p4(r, 9, 46, 16, 17.5, 17.5, 9, 63, 16, 2, 2).beam(GOLD, 9, 63, 16, 9, 68, 16, 0.5, 1);
    });
  }],
  // Estocolmo: Stadshuset (el Ayuntamiento: ladrillo rojo junto al agua y torre con las tres coronas doradas)
  se_stadshuset: [(b) => {
    const c = 0x8c4634, g = COPPER;
    b.box(c, 0, 0, 0, 70, 20, 44).p4(g, 0, 20, 0, 71, 45, 0, 25, 0, 60, 30).box(0x5a3a30, 0, 0, 22.2, 50, 8, 0.4, A);
    for (const z of [-22.1, 22.1]) vanos(b, -33, z, 33, z, 13, 11.5, 2.2, 5); for (const x of [-35.1, 35.1]) vanos(b, x, -20, x, 20, 8, 11.5, 2.2, 5);
    b.p4(c, 30, 0, 17, 15, 15, 30, 78, 17, 12.5, 12.5).box(c, 30, 78, 17, 13.6, 2, 13.6).box(0xb08a70, 30, 80, 17, 9, 9, 9, A).p4(g, 30, 89, 17, 10, 10, 30, 95, 17, 3, 3).cyl(g, 30, 95, 17, 1.6, 4, 8).beam(GOLD, 30, 99, 17, 30, 106, 17, 0.5, 1);
    for (const [dx, dy] of [[-1.2, 102.6], [1.2, 102.6], [0, 104.6]]) b.box(GOLD, 30 + dx, dy, 17, 1.5, 1.5, 0.6, 1);
    b.box(c, -30, 0, -17, 10, 30, 10).pyr(g, -30, 30, -17, 11, 11, 10);
  }],
  // Estocolmo: Globen (Avicii Arena: el gran pabellón esférico blanco, con la góndola que sube por fuera)
  se_globen: [(b) => {
    const pr = []; for (let k = 0; k <= 9; k++) { const a = -0.62 + k / 9 * (Math.PI / 2 + 0.62); pr.push([36 * Math.cos(a), 21 + 36 * Math.sin(a)]); }
    b.lat(0xeceef0, 0, 0, 0, pr, 20).lat(0xaab2b8, 0, 0, 0, [[33, 0], [33, 4], [29, 4]], 20, W);
    for (let j = 0; j < 12; j++) { const a = j / 24 * TAU, a2 = (j + 1) / 24 * TAU; b.beam(0x8a9096, Math.cos(a) * 36.8, 21 + Math.sin(a) * 36.8, 0, Math.cos(a2) * 36.8, 21 + Math.sin(a2) * 36.8, 0, 0.8); }
    ball(b, 0xbfe0f4, 22.4, 50.2, 0, 2.3, 8, W);
  }],
  // Estocolmo: iglesia de Riddarholmen (panteón real: ladrillo y aguja calada de hierro)
  se_riddarholm: [(b) => {
    const c = 0xa05c44, k = 0x2c2e30;
    nave(b, c, COPPER, 0, -24, 22, 22, 50, 9);
    for (const s of [-1, 1]) for (const z of [-36, -20]) b.box(0xd9c8a8, s * 15, 0, z, 9, 14, 11, A).dome(COPPER, s * 15, 14, z, 4.6, 5, 8);
    b.box(c, 0, 0, 6, 12, 44, 12, A).box(k, 0, 44, 6, 13, 1.2, 13);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(k, sx * 5, 45.2, 6 + sz * 5, 2, 2, 12);
    b.lat(k, 0, 45.2, 6, [[4.2, 0], [3.4, 8], [3.8, 9], [2.4, 16], [0.4, 44]], 8).beam(GOLD, 0, 89, 6, 0, 92, 6, 0.4, 1);
  }],
  // Kiruna: iglesia de Kiruna (templo rojo de madera con forma de tienda sami) y su campanario exento
  se_kiruna: [(b) => b.at(0, 0, 0, 1.25, (q) => {
    const c = 0x8c2f27, r = 0x4f2c26;
    q.p4(c, 0, 0, 0, 34, 34, 0, 7, 0, 32, 32, A).p4(r, 0, 7, 0, 36, 36, 0, 22, 0, 15, 15).box(c, 0, 22, 0, 14, 5, 14, W).p4(r, 0, 27, 0, 16, 16, 0, 38, 0, 2, 2).beam(GOLD, 0, 38, 0, 0, 42, 0, 0.5, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.box(GOLD, sx * 8, 22, sz * 8, 0.9, 2.6, 0.9, 1);
    q.box(c, 0, 0, 18, 10, 12, 6).p4(r, 0, 12, 18, 11, 7, 0, 18, 18, 0.3, 7);
    q.p4(c, 30, 0, 6, 10, 10, 30, 20, 6, 6.4, 6.4).box(c, 30, 20, 6, 7.6, 5, 7.6, A).p4(r, 30, 25, 6, 9, 9, 30, 33, 6, 1, 1);
  })],
  // Kiruna: Kristallen (el nuevo ayuntamiento circular) con la torre del reloj de hierro del antiguo
  se_kristallen: [(b) => {
    const k = 0x2e3034;
    b.lat(0xe2d6b4, 0, 0, 0, [[24, 0], [25, 13], [22, 13.4], [0, 14]], 20, W).lat(0xd9b860, 0, 13.4, 0, [[10, 0], [9, 4], [0, 4.6]], 12, A);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(k, 34 + sx * 4, 0, 8 + sz * 4, 34 + sx * 2.2, 36, 8 + sz * 2.2, 0.7);
    for (const y of [9, 18, 27, 36]) { const w = 8.6 - y * 0.1; b.box(k, 34, y, 8, w, 0.6, w); }
    b.box(GOLD, 34, 28.6, 8, 2.6, 3, 2.6, 1); clocks(b, WHITE, 34, 32.6, 8, 4.6, 1.7); b.beam(k, 34, 36, 8, 34, 45, 8, 0.5).beam(k, 31.6, 41, 8, 36.4, 43, 8, 0.4);
  }],

  // ───────── Rusia ─────────
  // San Petersburgo: catedral de San Isaac (gran cúpula dorada sobre tambor de columnas y cuatro pórticos)
  ru_isaac: [(b) => {
    const c = 0xb9b2a6, p = 0x9a5f54, d = 0x8f8a80;
    b.box(c, 0, 0, 0, 56, 30, 56, A).box(d, 0, 30, 0, 58, 2, 58);
    for (const D of DIRS) {
      const x = D[0] * 33, z = D[2] * 33, nx = !!D[0];
      for (let k = 0; k < 6; k++) { const o = -12.5 + k * 5; b.cyl(p, x + D[3] * o, 2, z + D[5] * o, 1.5, 22, 8); }
      b.box(d, D[0] * 31, 0, D[2] * 31, nx ? 8 : 32, 2, nx ? 32 : 8).box(c, D[0] * 30, 24, D[2] * 30, nx ? 10 : 30, 4, nx ? 30 : 10);
      b.p4(c, D[0] * 30, 28, D[2] * 30, nx ? 10 : 30, nx ? 30 : 10, D[0] * 30, 34, D[2] * 30, nx ? 10 : 0.3, nx ? 0.3 : 10);
    }
    b.cyl(c, 0, 32, 0, 13, 6, 16).cyl(c, 0, 38, 0, 11.2, 14, 16, A).lat(d, 0, 52, 0, [[13.8, 0], [13.8, 2], [0, 2]], 16);
    for (let j = 0; j < 16; j++) { const a = j / 16 * TAU; b.cyl(p, Math.cos(a) * 12.9, 38, Math.sin(a) * 12.9, 0.9, 14, 6); }
    b.lat(GOLD, 0, 54, 0, [[13.2, 0], [12.4, 8], [9, 16], [4.4, 21], [2.6, 22]], 16, A).cyl(c, 0, 76, 0, 2.6, 7, 8, A).dome(GOLD, 0, 83, 0, 2.8, 3.4, 8, A).beam(GOLD, 0, 86.4, 0, 0, 92, 0, 0.6, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(c, sx * 21, 32, sz * 21, 9, 12, 9, A).dome(GOLD, sx * 21, 44, sz * 21, 4.6, 5.4, 10, A);
  }],
  // San Petersburgo: fortaleza de San Pedro y San Pablo (catedral con su altísima aguja dorada, tras la muralla)
  ru_pedropablo: [(b) => {
    const c = 0xe2c476, w = 0xf2eee2, g = GOLD;
    b.p4(0xa8908a, 0, 0, 30, 96, 10, 0, 9, 30, 94, 6);
    nave(b, c, 0x8a9a94, 0, -18, 22, 20, 50, 7);
    b.box(c, 0, 0, 10, 15, 34, 15, A).box(w, 0, 34, 10, 16.6, 1.4, 16.6).box(c, 0, 35.4, 10, 11, 14, 11, A).box(w, 0, 49.4, 10, 12.4, 1.2, 12.4).box(c, 0, 50.6, 10, 7.6, 10, 7.6, A);
    b.lat(g, 0, 60.6, 10, [[4.6, 0], [3.6, 5], [1.6, 9], [1.2, 14], [0.25, 58]], 8, A).box(g, 0, 118.6, 10, 1.6, 1.6, 1.6, 1).beam(g, 0, 120, 10, 0, 124, 10, 0.4, 1);
    clocks(b, 0x23305a, 0, 43, 10, 11, 2.2, 0);
    b.cyl(c, 0, 20, -36, 5, 10, 8, A); onion(b, g, 0, 30, -36, 4.6, 10, A);
  }],
  // Kazán: mezquita Kul Sharif (mezquita blanca de cúpula y alminares turquesa)
  ru_kulsharif: [(b) => {
    const c = 0xf2f0ea, t = 0x2fa6b4;
    b.box(c, 0, 0, 0, 44, 18, 44, A).box(c, 0, 18, 0, 30, 10, 30, A).box(c, 0, 0, 24, 14, 14, 6, A);
    for (const D of DIRS) b.p4(c, D[0] * 15.2, 18, D[2] * 15.2, D[0] ? 0.6 : 22, D[0] ? 22 : 0.6, D[0] * 15.2, 38, D[2] * 15.2, 0.6, 0.6, A);
    b.cyl(c, 0, 28, 0, 10.5, 7, 16, A).lat(t, 0, 35, 0, [[10.8, 0], [10.4, 5], [8, 10.5], [4, 15], [0, 18.5]], 16).beam(GOLD, 0, 53.5, 0, 0, 59, 0, 0.5, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.lat(c, sx * 21, 0, sz * 21, [[3.6, 0], [3.2, 40], [4.2, 40.8], [4.2, 42.4], [2.8, 42.4], [2.6, 48]], 8).cone(t, sx * 21, 48, sz * 21, 3.1, 11, 8).beam(GOLD, sx * 21, 59, sz * 21, sx * 21, 62, sz * 21, 0.35, 1);
  }],
  // Kazán: torre Suyumbiké (torre escalonada e inclinada de ladrillo) y la muralla blanca del kremlin
  ru_suyumbike: [(b) => {
    const c = 0x9c4c3a, d = 0x7f3c2e;
    let y = 0;
    [[13, 14], [10.4, 10], [8, 9]].forEach(([w, h], k) => { b.box(c, k * 0.35, y, 0, w, h, w, A).box(d, k * 0.35, y + h - 0.8, 0, w + 0.9, 0.8, w + 0.9); y += h; });
    [[3.3, 7], [2.6, 6]].forEach(([r, h], k) => { b.lat(c, 1.05 + k * 0.3, y, 0, [[r, 0], [r, h], [r + 0.5, h], [r + 0.5, h + 0.6], [0, h + 0.6]], 8, A); y += h + 0.6; });
    b.lat(0x3f7a5a, 1.7, y, 0, [[2.2, 0], [1.4, 5], [0.3, 14]], 8).beam(GOLD, 1.7, y + 14, 0, 1.7, y + 18, 0, 0.35, 1).box(DARK, 0, 0, 6.6, 4.4, 7, 0.3, A);
    b.box(WHITE, -28, 0, -6, 44, 9, 3.4).cyl(WHITE, -46, 0, -6, 5.4, 16, 10).cone(0x4f7a5a, -46, 16, -6, 6, 10, 10); merlons(b, WHITE, -39, -6, -7, -6, 12, 9, 1.6, 1.8);
  }],
  // Moscú: catedral de San Basilio (torre central de tienda rodeada de cúpulas de cebolla de colores)
  ru_basilio: [(b) => {
    const c = 0xa8402e, w = 0xeee8dc;
    b.box(c, 0, 0, 0, 44, 9, 44, A).box(w, 0, 9, 0, 45, 0.8, 45);
    b.lat(c, 0, 9.8, 0, [[7, 0], [7, 20], [7.8, 20.6], [7.8, 22]], 8, A).lat(0xb85a3a, 0, 31.8, 0, [[7.4, 0], [2.4, 22]], 8).cyl(w, 0, 53.8, 0, 2.2, 3, 8); onion(b, GOLD, 0, 56.8, 0, 2.7, 10, A); b.beam(GOLD, 0, 63, 0, 0, 67, 0, 0.4, 1);
    const big = [[0xd23a2e, 0xf2f0e6], [0x2f8a4e, 0xe8c030], [0x2a5fb4, 0xf2f0e6], [0xe0a030, 0x2f7a4a]], small = [[0x2f8a4e, 0xc23a2e], [0xe0a030, 0x2a5fb4], [0xc23a2e, 0x2f8a4e], [0x2a5fb4, 0xe8c030]];
    for (let k = 0; k < 4; k++) {
      const a = k * TAU / 4, x = Math.cos(a) * 14.5, z = Math.sin(a) * 14.5, a2 = a + TAU / 8, x2 = Math.cos(a2) * 16.5, z2 = Math.sin(a2) * 16.5;
      b.lat(c, x, 9.8, z, [[4.4, 0], [4.4, 20], [5, 20.6], [5, 22], [3.6, 22], [3.6, 25]], 8, A); onion2(b, big[k][0], big[k][1], x, 34.8, z, 5.6); b.beam(GOLD, x, 48, z, x, 51, z, 0.35, 1);
      b.lat(c, x2, 9.8, z2, [[3.2, 0], [3.2, 12], [3.7, 12.5], [3.7, 13.6], [2.6, 13.6], [2.6, 16]], 8, A); onion2(b, small[k][0], small[k][1], x2, 25.8, z2, 4); b.beam(GOLD, x2, 35.2, z2, x2, 38, z2, 0.3, 1);
    }
  }],
  // Moscú: torre Spásskaya (la torre del reloj del Kremlin, con su estrella roja, y un lienzo de la muralla)
  ru_spasskaya: [(b) => {
    const c = 0x9c3a2e, w = 0xe9e2d2, g = 0x2f6a50;
    b.box(c, 0, 0, -3, 84, 13, 5); for (let x = -40.5; x <= 40.5; x += 3) if (Math.abs(x) > 8) b.box(c, x, 13, -1.2, 1.8, 2.6, 1.2);
    b.box(c, 0, 0, 0, 15, 30, 15, A).box(w, 0, 30, 0, 16.6, 1.4, 16.6).box(c, 0, 31.4, 0, 10.6, 13, 10.6).box(w, 0, 44.4, 0, 11.8, 1.2, 11.8).box(0x2a1c18, 0, 0, 7.6, 5, 9, 0.3, A);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(w, sx * 7.4, 31.4, sz * 7.4, 1.6, 1.6, 6);
    clocks(b, GOLD, 0, 38.4, 0, 10.6, 3.7, 1); clocks(b, 0x1c1c22, 0, 38.4, 0, 10.8, 3.1, 0);
    b.lat(c, 0, 45.6, 0, [[4.4, 0], [4.4, 8], [5, 8.5], [5, 9.6]], 8, A).lat(g, 0, 55.2, 0, [[4.8, 0], [1, 13]], 8).beam(GOLD, 0, 68, 0, 0, 69.6, 0, 0.4, 1).disc(0xe02828, 0, 71, 0.2, 2, 0, 1, 5).disc(0xe02828, 0, 71, -0.2, 2, 2, 1, 5);
  }],
  // Moscú: Universidad Lomonósov (el mayor de los rascacielos estalinistas, con su aguja y su estrella)
  ru_mgu: [(b) => {
    const c = 0xdccfb2, d = 0xc4b698;
    b.box(c, 0, 0, 0, 44, 66, 30, W).box(c, 0, 66, 0, 32, 34, 24, W).box(c, 0, 100, 0, 21, 22, 18, W).box(d, 0, 122, 0, 14, 10, 13, A).lat(d, 0, 132, 0, [[5.4, 0], [4.4, 8]], 8, A);
    b.lat(GOLD, 0, 140, 0, [[3.6, 0], [1.2, 14], [0.4, 30]], 8, A).disc(GOLD, 0, 172, 0.3, 2.4, 0, 1, 5).disc(GOLD, 0, 172, -0.3, 2.4, 2, 1, 5);
    for (const s of [-1, 1]) {
      b.box(c, s * 36, 0, 0, 28, 44, 26, W).box(c, s * 42, 44, 0, 13, 18, 13, W).p4(d, s * 42, 62, 0, 13, 13, s * 42, 70, 0, 5, 5).lat(GOLD, s * 42, 70, 0, [[1.6, 0], [0.3, 12]], 8, A);
      clocks(b, WHITE, s * 42, 54, 0, 13, 3.2, 1, [0]);
      b.box(c, s * 62, 0, 4, 24, 26, 22, W).box(d, s * 18, 66, 0, 5, 12, 5).pyr(d, s * 18, 78, 0, 5.4, 5.4, 8);
    }
  }],
  // Volgogrado: «La Madre Patria llama» (la colosal estatua con la espada en alto, sobre el Mamáyev Kurgán)
  ru_madrepatria: [(b) => {
    const c = 0xb9b7ae, s = 0xd9dde0;
    b.lat(0x7c8a50, 0, 0, 0, [[56, -3], [44, 10], [26, 19], [0, 21]], 12).box(0xa8a69e, 0, 20, 0, 12, 3, 12);
    b.p4(c, 0, 23, 0, 10, 8, 0.6, 44, 1.6, 6.4, 5).p4(c, 0.6, 44, 1.6, 6.4, 5, 1, 56, 3, 7.4, 4.4).box(c, 1, 56, 3.6, 3.2, 4.4, 3.4);
    b.beam(c, 4, 54.6, 3, 8.6, 67, 1, 2.3, 0, 1.7).beam(s, 8.2, 65, 1.2, 12.5, 94, -2.5, 1.5, 0, 0.5);
    b.beam(c, -2.4, 54.6, 3, -15, 57, -3, 2.3, 0, 1.5);
    b.beam(c, 0, 53, 0.6, -5, 49, -17, 3.4, 0, 0.8).p4(c, 0, 23, -3, 8, 6, -1, 40, -8, 3, 1.5);
  }],
  // Volgogrado: museo Panorama de la batalla de Stalingrado (rotonda blanca) y las ruinas del molino de Gerhardt
  ru_panorama: [(b) => {
    const c = 0x9a4a38;
    b.box(0xd9d6cc, -6, 0, 0, 44, 7, 36, A).lat(0xf2f0ea, -6, 7, 0, [[15, 0], [12.5, 10], [15.5, 21], [0, 21]], 20, A);
    b.box(c, 30, 0, -2, 22, 24, 16);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b.box(0x1e1a18, 21.2 + i * 4.4, 3 + j * 5.2, 6.1, 2, 3.2, 0.3);
    [3, 1, 4, 0.6, 2.6, 1.5].forEach((h, i) => b.box(c, 20.8 + i * 3.68, 24, -2, 3.2, h, 16));
  }],
};
