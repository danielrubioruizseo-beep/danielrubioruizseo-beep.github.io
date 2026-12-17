// Monumentos de Oceanía. Cada entrada: id: [(b) => { …piezas… }, opciones]. Medidas en metros, origen en el
// suelo y fachada principal mirando a +Z. Opciones: sea (va sobre el agua, en el lado del mar), plaza (color del suelo
// que lo rodea; 0 = sin plaza). Piezas y colores: ver monkit.js; ejemplos: monuments.js.
import { TAU, DIRS, STONE, SAND, WHITE, GREY, DARK, BRICK, ROOF, SLATE, COPPER, GOLD, GLASS, GLASSD, CONC, ROCK, WOOD, VERM, LIGHT, W, A, lattice, wheel, nave, tower, sphinx } from '../monkit.js';

// ───────── Piezas repetidas ─────────
// Esfera de radio r con el centro a la altura y
const ball = (b, col, x, y, z, r, n = 12, g = 0) => { const pr = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; pr.push([r * Math.sin(a), r - r * Math.cos(a)]); } return b.lat(col, x, y - r, z, pr, n, g); };
// Rampa o escalinata de ancho w: sube de z1 (a la altura y) a z0 (altura y + h)
const ramp = (b, col, x, w, z0, z1, h, y = 0) => b.hex(col, [[x - w / 2, y, z0], [x + w / 2, y, z0], [x + w / 2, y, z1], [x - w / 2, y, z1], [x - w / 2, y + h, z0], [x + w / 2, y + h, z0], [x + w / 2, y + 0.3, z1], [x - w / 2, y + 0.3, z1]]);
// Pico de roca de aristas vivas: bosque en la falda y, si snow, nieve en la cumbre
const peak = (b, x, z, R, h, sx, a, snow) => {
  const o = { sx, a0: a, a1: a + TAU };
  b.lat(0x34543a, x, 0, z, [[R, -4], [R * 0.88, h * 0.12], [R * 0.66, h * 0.34]], 7, 0, o).lat(0x56605a, x, 0, z, [[R * 0.66, h * 0.34], [R * 0.3, h * 0.72], [R * 0.2, h * 0.84], [0, h]], 7, 0, o);
  if (snow) b.lat(0xf2f5f8, x, 0, z, [[R * 0.3, h * 0.74], [R * 0.21, h * 0.85], [0, h + 1]], 7, 0, o);
};
// Velero: casco blanco, mayor y foque
const yacht = (q) => q.p4(WHITE, 0, -0.5, 0, 9, 2.4, 0, 1.2, 0, 11, 3).beam(0x8a8a88, 0.6, 1, 0, 0.6, 15.4, 0, 0.25)
  .hex(WHITE, [[0.9, 2, -0.1], [6, 2, -0.1], [6, 2, 0.1], [0.9, 2, 0.1], [0.9, 14.6, -0.1], [0.9, 14.6, -0.1], [0.9, 14.6, 0.1], [0.9, 14.6, 0.1]])
  .hex(0xe8ecf0, [[-4.6, 1.6, -0.1], [0.3, 1.6, -0.1], [0.3, 1.6, 0.1], [-4.6, 1.6, 0.1], [0.3, 12, -0.1], [0.3, 12, -0.1], [0.3, 12, 0.1], [0.3, 12, 0.1]]);

export default {
  // ───────── Australia ─────────
  // Perth
  au_campanas: [(b) => {
    // torre de las Campanas (Swan Bells): aguja de vidrio entre dos velas de cobre que abrazan la cámara de las campanas
    const cu = 0xb8774a, cd = 0x9a6038, gl = 0x9cc4d8, pr = [[9.6, 0], [10.2, 12], [8.4, 24], [4.4, 33], [0.6, 37]], pi = [[0.5, 37], [4.2, 33], [8.2, 24], [10, 12], [9.4, 0]];
    b.box(0xc8c4b8, 0, 0, 0, 34, 3, 28).cyl(gl, 0, 3, 0, 6.4, 24, 12, W);
    for (const a of [0, Math.PI]) b.lat(cu, 0, 3, 0, pr, 12, 0, { a0: a - 0.95, a1: a + 0.95 }).lat(cd, 0, 3, 0, pi, 12, 0, { a0: a - 0.95, a1: a + 0.95 });
    b.lat(gl, 0, 27, 0, [[3.4, 0], [2.2, 26], [0.3, 56]], 8, W).beam(0xe8ecf0, 0, 83, 0, 0, 88, 0, 0.4, 1);
  }],
  au_kingspark: [(b) => {
    // monumento a los Caídos de Kings Park: obelisco de granito en lo alto del escarpe del monte Eliza, con su explanada y la llama del Recuerdo
    b.lat(0x6a8a4a, 0, 0, -8, [[52, -3], [44, 10], [30, 15], [0, 16]], 12, 0, { sx: 1.3 }).box(0xc8c0b0, 0, 14.6, 4, 44, 2, 22).box(0xb8b0a0, 0, 16.6, 0, 22, 1.6, 14);
    ramp(b, 0xb8b0a0, 0, 12, 15, 26, 3, 13.6);
    b.box(0xa8a090, 0, 18.2, 0, 8, 5, 8).p4(0xb4ac9c, 0, 23.2, 0, 4.4, 4.4, 0, 44, 0, 2.6, 2.6).pyr(0xb4ac9c, 0, 44, 0, 2.6, 2.6, 3.4);
    b.cyl(0x8a8478, 0, 16.6, 11, 3, 0.8, 12).lat(0xffb040, 0, 17.4, 11, [[0.8, 0], [1.1, 1], [0, 3]], 6, 1);
    for (const s of [-1, 1]) b.box(0xc8c0b0, s * 20, 16.6, 4, 2, 3, 20);
  }, { plaza: 0 }],
  au_rottnest: [(b) => {
    // isla de Rottnest: isla baja de arena y matorral con el faro blanco de Wadjemup y la casa del farero
    b.lat(0xe6d9b0, 0, 0, 0, [[40, -4], [35, 1], [0, 2]], 14, 0, { sx: 1.5, sz: 0.8 }).lat(0x7a9a54, 0, 0, 0, [[31, 0.6], [23, 5], [11, 8.4], [0, 9]], 12, 0, { sx: 1.5, sz: 0.8 });
    b.lat(WHITE, 4, 8.4, 0, [[3.8, 0], [2.6, 26], [3.6, 26.6], [3.6, 28], [2.2, 28]], 12).lat(LIGHT, 4, 36.4, 0, [[2.2, 0], [2.2, 3.4]], 12, 1).lat(0xc23a2e, 4, 39.8, 0, [[2.8, 0], [0, 2.6]], 12);
    b.box(WHITE, -12, 7.4, 2, 12, 4, 7).p4(0xa8553c, -12, 11.4, 2, 13, 8, -12, 14, 2, 13, 0.4);
  }, { sea: 1 }],
  // Alice Springs
  au_uluru: [(b) => {
    // Uluru: el monolito de arenisca roja, de paredes estriadas y cima llana, sobre la llanura
    const c = 0xb5522e, d = 0xa6482a, e = 0xc05c34;
    b.lat(c, 0, 0, 0, [[41, -3], [39, 5], [36, 26], [30, 38], [17, 43], [0, 44]], 18, 0, { sx: 2.3 });
    b.lat(d, 34, 0, -8, [[30, -3], [28, 16], [22, 33], [10, 38.5], [0, 39]], 12, 0, { sx: 1.9 }).lat(e, -40, 0, 6, [[28, -3], [26, 14], [21, 30], [10, 35.4], [0, 36]], 12, 0, { sx: 1.8 });
    for (let j = 0; j < 9; j++) { const x = -60 + j * 14 + (j % 3) * 3, z = 39.5 * Math.sqrt(1 - (x / 94) ** 2); b.p4(0x9a4226, x, -3, z - 2.2, 2.4, 6, x, 34, z * 0.78 - 2.2, 1.4, 6); }
  }, { plaza: 0 }],
  au_katatjuta: [(b) => {
    // Kata Tjuta (las Olgas): un grupo de grandes cúpulas de roca roja
    const dome = (x, z, r, h, c, sx = 1) => b.lat(c, x, 0, z, [[r, -3], [r * 0.98, h * 0.42], [r * 0.86, h * 0.74], [r * 0.56, h * 0.94], [0, h]], 12, 0, { sx });
    dome(-8, -8, 24, 58, 0xb5522e, 1.2); dome(-44, 0, 20, 44, 0xa84a2a); dome(26, -2, 19, 48, 0xbe5a32, 1.1); dome(54, 6, 15, 32, 0xa84a2a, 1.3); dome(-72, 8, 13, 26, 0xb5522e, 1.2); dome(8, 14, 14, 30, 0xa6482a, 1.4); dome(-26, 16, 12, 24, 0xbe5a32);
  }, { plaza: 0 }],
  // Melbourne
  au_flinders: [(b) => {
    // estación de Flinders Street: larga fachada ocre con franjas rojizas, la entrada en esquina bajo la cúpula de cobre y la torre del reloj al otro extremo
    const c = 0xdcae52, r = 0xa8553c, cu = 0x6f9c8a, sl = 0x5a6a62, o = 0x3a2a24;
    b.box(c, 6, 0, 0, 96, 15, 15, W).p4(sl, 6, 15, 0, 97, 16, 6, 19, 0, 92, 6);
    for (const y of [5, 10, 14.4]) b.box(r, 6, y, 7.6, 96, 0.7, 0.3);
    for (let x = -32; x <= 44; x += 19) b.box(c, x, 15, 6, 8, 5, 3.4).p4(c, x, 20, 6, 8, 3.4, x, 23.4, 6, 0.4, 3.4);
    b.box(c, -52, 0, 2, 24, 22, 20).box(r, -52, 22, 2, 25, 1, 21).box(o, -52, 0, 12.1, 11, 8, 0.3, A).disc(o, -52, 8, 12.25, 5.5, 0, A).box(r, -52, 15.4, 12.2, 24, 0.8, 0.3);
    b.lat(c, -52, 23, 2, [[8.6, 0], [8.6, 5]], 8, A).lat(cu, -52, 28, 2, [[9.2, 0], [8.4, 5], [5.6, 8.6], [2, 10.4], [1.4, 10.6], [1.4, 13], [0, 15]], 8);
    for (const s of [-1, 1]) b.box(c, -52 + s * 10.4, 22, 10.4, 3.4, 6, 3.4).dome(cu, -52 + s * 10.4, 28, 10.4, 2, 2.6, 8);
    b.box(c, 58, 0, 2, 9.4, 40, 9.4).box(r, 58, 30, 2, 10, 0.8, 10).box(r, 58, 40, 2, 10.4, 1, 10.4).disc(0xfff6dc, 58, 35, 6.76, 2.8, 0, 1).disc(0xfff6dc, 62.76, 35, 2, 2.8, 1, 1).disc(0xfff6dc, 53.24, 35, 2, 2.8, 3, 1);
    b.box(c, 58, 41, 2, 6.4, 5, 6.4, A).dome(cu, 58, 46, 2, 3.6, 4.4, 8).beam(cu, 58, 50, 2, 58, 54, 2, 0.4);
  }],
  au_eureka: [(b) => {
    // torre Eureka: prisma de vidrio azulado con la corona de vidrio dorado, la franja roja y las líneas blancas
    b.box(0x7f9fbc, 0, 0, 0, 24, 132, 17, W).box(0x9ab6cc, -8, 0, 1.2, 9, 142, 18, W).box(0xd4a83c, 3.5, 132, 0, 17, 15, 17, W).box(0xc0392b, 6, 104, 8.7, 1.4, 43, 0.4);
    for (let y = 30; y < 130; y += 25) b.box(0xe8ecf0, 3.5, y, 8.6, 17, 0.5, 0.3);
    b.box(CONC, 0, 0, 0, 40, 6, 30).beam(0xdfe4e8, -8, 142, 1.2, -8, 156, 1.2, 0.8, 1, 0.2);
  }],
  // Sídney
  au_opera: [(b) => {
    // Ópera de Sídney: las conchas blancas de las dos salas y del restaurante sobre su plataforma de granito rosado, en la punta de Bennelong
    const w = 0xf4f0e6, p = 0xb89a86, gl = 0x3a4450;
    b.lat(0x8a8478, 0, 0, 0, [[60, -4], [56, 1.5], [0, 2]], 12, 0, { sx: 1.3, sz: 0.75 }).box(p, 0, 1, 0, 118, 6, 62).p4(p, -64, 1, 0, 14, 50, -59.4, 7, 0, 0.6, 50);
    const shell = (x, z, L, d, h, lean, s) => b.p4(w, x, 7, z, L, d, x + s * lean * 0.42, 7 + h * 0.6, z, L * 0.5, d * 0.62).p4(w, x + s * lean * 0.42, 7 + h * 0.6, z, L * 0.5, d * 0.62, x + s * lean, 7 + h, z, 0.5, 0.5)
      .p4(gl, x + s * L * 0.5, 7, z, 1.4, d * 0.72, x + s * (lean * 0.42 + L * 0.24), 7 + h * 0.56, z, 0.6, d * 0.4, W);
    for (const [z, k] of [[-13, 1], [15, 0.84]]) {
      shell(-4 * k + 2, z, 30 * k, 22 * k, 46 * k, 24 * k, 1); shell(22 * k + 2, z, 22 * k, 19 * k, 34 * k, 20 * k, 1); shell(40 * k + 2, z, 14 * k, 15 * k, 22 * k, 14 * k, 1);
      shell(-30 * k + 2, z, 20 * k, 19 * k, 30 * k, 16 * k, -1);
    }
    shell(-42, 25, 12, 11, 15, 9, 1); shell(-53, 25, 9, 10, 11, 6, -1);
  }, { sea: 1 }],
  au_harbour: [(b) => {
    // puente de la bahía de Sídney: gran arco de acero en celosía del que cuelga el tablero, entre cuatro pilonos de granito
    const s0 = 0x5c646c, s1 = 0x727a82, g = 0xcdbc9c, N = 10, X = 70, lo = (t) => 8 + 34 * (1 - t * t), up = (t) => 24 + 26 * (1 - t * t);
    b.box(0x8a9096, 0, 15, 0, 212, 1.6, 12);
    for (let k = 0; k <= N; k++) {
      const t0 = k / N * 2 - 1, x0 = t0 * X;
      if (k && k < N) b.beam(s1, x0, up(t0), -6.5, x0, up(t0), 6.5, 0.6);
      for (const z of [-6.5, 6.5]) {
        if (k < N) { const t1 = (k + 1) / N * 2 - 1, x1 = t1 * X; b.beam(s0, x0, lo(t0), z, x1, lo(t1), z, 1.5).beam(s0, x0, up(t0), z, x1, up(t1), z, 1.3).beam(s1, x0, k < N / 2 ? up(t0) : lo(t0), z, x1, k < N / 2 ? lo(t1) : up(t1), z, 0.7); }
        b.beam(s1, x0, lo(t0), z, x0, up(t0), z, 0.7); if (lo(t0) > 18) b.beam(s1, x0, 16, z, x0, lo(t0), z, 0.35);
      }
    }
    for (const sx of [-1, 1]) {
      for (const z of [-9.4, 9.4]) b.p4(g, sx * (X + 7), -3, z, 9, 7.6, sx * (X + 7), 33, z, 7, 6).box(0xbfae8e, sx * (X + 7), 33, z, 8, 1.2, 7).box(g, sx * (X + 7), 34.2, z, 5, 3, 4.4);
      for (const x of [X + 20, X + 34]) b.box(0x9a9488, sx * x, -3, 0, 3, 18, 10);
    }
  }, { sea: 1 }],
  au_sydneytower: [(b) => {
    // torre de Sídney: fuste esbelto arriostrado por una red de cables, torreta dorada y aguja
    b.box(0x8f8a80, 0, 0, 0, 34, 18, 30, W).lat(0xd4d8dc, 0, 18, 0, [[3.4, 0], [3.4, 86]], 10);
    b.lat(0xd9b24a, 0, 104, 0, [[3.4, 0], [9.4, 5], [11, 9], [11, 15], [8.4, 17.4], [8.4, 22], [5.4, 24], [0, 24.6]], 16, W);
    for (let j = 0; j < 14; j++) { const a = j / 14 * TAU; for (const s of [-1, 1]) b.beam(0xc8ccd0, Math.cos(a) * 12, 18, Math.sin(a) * 12, Math.cos(a + s * 1.2) * 7.6, 107, Math.sin(a + s * 1.2) * 7.6, 0.3); }
    b.lat(0xe8ecf0, 0, 128.6, 0, [[2.6, 0], [1.6, 12], [0.3, 34]], 8, 1);
  }],
  au_qvb: [(b) => {
    // edificio Queen Victoria: larga galería de arenisca con la gran cúpula central de cobre y las cupulillas de las esquinas y la cubierta
    const c = 0xd9b98a, d = 0xc4a474, cu = 0x6f9c8a, o = 0x3a2a24;
    b.box(c, 0, 0, 0, 100, 19, 26, W).box(d, 0, 19, 0, 101, 1.4, 27).box(c, 0, 0, 2, 26, 24, 28).box(d, 0, 24, 2, 27, 1.2, 29);
    b.box(o, 0, 0, 16.1, 8, 7, 0.3, A).disc(0xffe2a0, 0, 15, 16.2, 6, 0, 1).box(c, 0, 9, 16.3, 13, 6, 0.4);
    b.lat(c, 0, 25.2, 0, [[10.4, 0], [10.4, 6]], 12, A).lat(cu, 0, 31.2, 0, [[11, 0], [10, 6], [7, 10.6], [3, 13], [2, 13.2], [2, 17], [2.6, 17.2], [0, 20.4]], 12);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) b.box(c, sx * 46, 0, sz * 10, 9, 23, 7).lat(c, sx * 46, 23, sz * 10, [[3.6, 0], [3.6, 3]], 8).dome(cu, sx * 46, 26, sz * 10, 4, 4.6, 8);
      for (const x of [17, 31]) b.lat(c, sx * x, 20.4, 0, [[2.2, 0], [2.2, 2.4]], 8).dome(cu, sx * x, 22.8, 0, 2.6, 3, 8);
    }
  }],

  // ───────── Nueva Zelanda ─────────
  // Queenstown
  nz_wakatipu: [(b) => {
    // lago Wakatipu: los picos Cecil y Walter, que salen del agua con nieve en la cumbre, y el vapor TSS Earnslaw, de casco blanco y chimenea roja
    peak(b, 4, -10, 50, 104, 0.9, 0.3, 1); peak(b, -46, -14, 38, 70, 1.1, 1.1, 1); peak(b, 46, -18, 36, 52, 1.2, 2, 0); peak(b, -84, -4, 24, 30, 1.2, 0.5, 0);
    b.at(-6, 0, 50, 1.5, (q) => {
      const w = 0xf0ece2, r = 0xb8342c;
      q.p4(0x7a2a24, 0, -1.5, 0, 40, 6, 0, 0.6, 0, 44, 7.4).p4(w, 0, 0.6, 0, 44, 7.4, 0, 3.4, 0, 46, 7.8);
      q.hex(w, [[20, -1.5, -3], [26, -1.5, 0], [26, -1.5, 0], [20, -1.5, 3], [23, 3.4, -3.9], [31, 3.4, 0], [31, 3.4, 0], [23, 3.4, 3.9]]);
      q.box(w, -3, 3.4, 0, 30, 2.6, 6.4, W).box(0xd9d2c0, -3, 6, 0, 32, 0.4, 7.2).box(w, 2, 6.4, 0, 12, 2.4, 5, W).box(0xd9d2c0, 2, 8.8, 0, 13, 0.3, 5.6);
      q.cyl(r, -6, 6.4, 0, 1.5, 8, 10).cyl(0x2a2a2c, -6, 14.4, 0, 1.55, 1.4, 10).beam(0x6a4a30, 15, 3.4, 0, 14, 16, 0, 0.4).beam(0x6a4a30, -19, 3.4, 0, -20, 14, 0, 0.4);
      ball(q, 0xdcdcdc, -7.6, 17.6, 0, 1.4, 10); ball(q, 0xe6e6e6, -10, 19.6, 0, 2, 10); ball(q, 0xeeeeee, -13.4, 21.4, 0, 2.6, 10);
    });
  }, { sea: 1 }],
  nz_kawarau: [(b) => {
    // puente colgante del Kawarau: tablero de madera entre torres de piedra sobre la garganta del río, cuna del puenting
    const st = 0xa89e8c, w = 0x7a5a3c, rk = 0x6a6c64, y = (x) => 24.2 + 11 * (x / 24) ** 2;
    for (const s of [-1, 1]) {
      b.lat(rk, s * 36, 0, 0, [[17, -3], [16, 12], [13, 21], [0, 23]], 9, 0, { sz: 1.4 }).lat(0x5a7a44, s * 39, 0, -3, [[13, 19], [9, 25], [0, 28]], 9, 0, { sz: 1.4 });
      for (const z of [-3.4, 3.4]) b.p4(st, s * 24, 16, z, 3.4, 3, s * 24, 36, z, 2.4, 2.2).beam(0xd0d4d8, s * 24, 35.2, z, s * 37, 23, z, 0.4);
      b.box(st, s * 24, 33, 0, 2.6, 2.4, 7);
    }
    b.box(w, 0, 22, 0, 52, 1, 5.4);
    for (const z of [-3.4, 3.4]) {
      b.box(w, 0, 23, z * 0.8, 50, 1, 0.2);
      for (let k = 0; k < 8; k++) { const x0 = -24 + k * 6, x1 = x0 + 6; b.beam(0xd0d4d8, x0, y(x0), z, x1, y(x1), z, 0.4); if (k) b.beam(0xc8ccd0, x0, y(x0), z, x0, 23, z, 0.2); }
    }
    b.beam(0xe8e8e8, 3, 22, 3.4, 3.6, 8, 4.4, 0.18).box(0xd8432a, 3.6, 6.4, 4.4, 0.9, 1.8, 0.9);
  }, { plaza: 0x3f9a96 }],
  nz_gondola: [(b) => {
    // telecabina Skyline: sube por la ladera de abetos hasta el mirador de Bob's Peak
    const pr = [[52, -3], [40, 18], [24, 40], [10, 52], [0, 54]], ux = -0.6, uz = 0.8;
    const surf = (r) => { for (let k = 0; k < 4; k++) if (r <= pr[k][0] && r >= pr[k + 1][0]) return pr[k][1] + (pr[k][0] - r) / (pr[k][0] - pr[k + 1][0]) * (pr[k + 1][1] - pr[k][1]); return 54; };
    const P = (r) => [6 + r * ux, surf(r) + 5, -6 + r * uz];
    b.lat(0x3a5f34, 6, 0, -6, pr, 10);
    for (let j = 0; j < 16; j++) { const a = j * 2.4 + 0.4, r = 12 + (j * 13) % 36; if (Math.abs(a % TAU - 2.2) > 0.5) b.cone(j % 2 ? 0x2f5030 : 0x35582f, 6 + Math.cos(a) * r, surf(r) - 1, -6 + Math.sin(a) * r, 4.4, 13, 6); }
    const R = [48, 38, 28, 18, 8];
    for (let k = 0; k < R.length; k++) {
      const [x, y, z] = P(R[k]); b.box(0x8a949e, x, y - 5.4, z, 0.8, 5.6, 0.8);
      if (k) { const [x0, y0, z0] = P(R[k - 1]); b.beam(0x2a2a2c, x0, y0, z0, x, y, z, 0.22).box(k % 2 ? 0xc0392b : 0xe8ecf0, (x + x0) / 2, (y + y0) / 2 - 2.8, (z + z0) / 2, 2.2, 2.4, 2.2, W); }
    }
    b.box(0x9ab8cc, 6, 52.6, -6, 17, 5.4, 12, W).box(0x6a6c64, 6, 58, -6, 19, 0.8, 14).box(0xc8c4b8, 6 + 50 * ux, surf(50), -6 + 50 * uz, 8, 5, 7);
  }, { plaza: 0 }],
  // Wellington
  nz_colmena: [(b) => {
    // la Colmena (ala ejecutiva del Parlamento): edificio circular escalonado con cubierta de cobre; al lado, el Parlamento, de piedra gris y columnas
    const c = 0xb9b09c, d = 0x8a8474, cu = 0x6a5a4a;
    b.cyl(d, -22, 0, 0, 25, 7, 16, A);
    for (let k = 0; k < 7; k++) { const r = 20 - k * 1.5; b.lat(c, -22, 7 + k * 4.4, 0, [[r, 0], [r, 3.4]], 16, W).lat(0xa49a86, -22, 10.4 + k * 4.4, 0, [[r, 0], [r + 0.9, 0], [r + 0.9, 1], [0, 1]], 16); }
    b.lat(cu, -22, 37.8, 0, [[10.4, 0], [9, 3.4], [4.6, 6.4], [1.6, 7], [1.6, 9], [0, 9.6]], 16).beam(WHITE, -22, 47, 0, -22, 56, 0, 0.4);
    b.box(0xa8a498, 34, 0, -2, 62, 4, 26).box(0xc4c0b4, 34, 4, -2, 58, 16, 22, W).box(0xb0ac9e, 34, 20, -2, 60, 2, 24).box(0xb0ac9e, 34, 18, 10, 48, 2, 3);
    for (let x = 12; x <= 56; x += 5.5) b.box(0xd4d0c4, x, 4, 10, 1.6, 14, 1.6);
    ramp(b, 0xa8a498, 34, 20, 11.4, 18, 4);
  }],
  nz_cablecar: [(b) => {
    // funicular de Wellington (Cable Car): el coche rojo sube por la ladera hasta la estación de Kelburn
    const g = 0x4f7a40, r = 0xc0362b;
    const up = (x) => (x > 22 ? 34 : (x + 44) / 66 * 34);
    b.hex(g, [[-54, -3, -30], [24, -3, -30], [24, -3, 30], [-54, -3, 30], [-44, 0, -20], [22, 34, -18], [22, 34, 18], [-44, 0, 20]]).p4(0x466e3a, 36, -3, 0, 36, 60, 35, 34, 0, 26, 36);
    b.beam(0x8a8a88, -43, 1.2, 0, 21, 34.8, 0, 2.6).box(0x8a8478, -46, 0, 0, 7, 5, 7);
    [[-20.4, 13.4], [-15, 16.2], [-9.6, 19]].forEach(([x, y]) => b.box(r, x, y, 0, 5.4, 4.8, 4.6).box(0xf0ece2, x, y + 4.8, 0, 5.6, 0.5, 4.8).box(0x2c3644, x, y + 2.2, 2.32, 4.4, 1.8, 0.1, W));
    b.box(0xe8e4d8, 36, 34, 0, 17, 6, 12, W).p4(0x8a4630, 36, 40, 0, 19, 14, 36, 43.4, 0, 15, 0.4).box(0xe8e4d8, 24.4, 34, 0, 5, 4.6, 6);
    for (const [x, z, c] of [[-26, 12, 0xf0e8d8], [-4, 13, 0xc8d8e0], [10, -13, 0xf0d8a0], [-16, -12, 0xe8e4d8], [40, 13, 0xd8c0b0]]) { const y = up(x) - (x > 22 ? 0 : 3); b.box(c, x, y, z, 8, 6.4, 7).p4(0x7a3a30, x, y + 6.4, z, 9, 8, x, y + 9.4, z, 9, 0.4); }
    for (const [x, z] of [[44, -12], [28, -14], [-34, -13], [0, -4], [22, 13]]) b.cone(0x3a6a34, x, up(x) - 1, z, 3.4, 9, 7);
  }, { plaza: 0 }],
  // Auckland
  nz_skytower: [(b) => {
    // Sky Tower: fuste de hormigón sobre ocho patas, mirador en lo alto y mástil
    const c = 0xc9cdd0;
    b.lat(c, 0, 0, 0, [[5.6, 0], [4.4, 24], [4, 100]], 12).box(0x9a9a98, 0, 0, 0, 36, 5, 36);
    for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; b.beam(c, Math.cos(a) * 11, 0, Math.sin(a) * 11, Math.cos(a) * 4.2, 26, Math.sin(a) * 4.2, 1.5); }
    b.lat(0xd4dce4, 0, 98, 0, [[4, 0], [8.8, 4.4], [9.8, 8], [9.8, 14], [7.6, 16.4], [7.6, 21], [8.4, 21.4], [5.4, 24.4], [3.2, 30]], 16, W);
    b.lat(c, 0, 128, 0, [[3.2, 0], [1.8, 18], [1.6, 20], [0, 20]], 10).beam(0xe8ecf0, 0, 148, 0, 0, 170, 0, 1.1, 1, 0.25);
  }],
  nz_onetree: [(b) => {
    // One Tree Hill (Maungakiekie): cono volcánico aterrazado cubierto de hierba, con el obelisco en la cima
    b.lat(0x6f9a46, 0, 0, 0, [[62, -3], [52, 8], [45, 10], [39, 19], [32, 21], [24, 31], [14, 35.4], [0, 36.6]], 16, 0, { sx: 1.2 });
    b.box(0xa8a090, 0, 36, 0, 9, 2, 9).box(0xb8b0a0, 0, 38, 0, 5, 4, 5).p4(0xc4bcac, 0, 42, 0, 3.4, 3.4, 0, 62, 0, 1.7, 1.7).pyr(0xc4bcac, 0, 62, 0, 1.7, 1.7, 2.4).box(0x5a5248, 0, 38, 3, 1.2, 4.4, 1.2);
  }, { plaza: 0 }],
  nz_rangitoto: [(b) => {
    // isla de Rangitoto: volcán en escudo, bajo y simétrico, frente a la ciudad, y veleros en el golfo de Hauraki
    b.lat(0x2e2c2a, 0, 0, -10, [[40, -4], [37, 1], [0, 1.4]], 16, 0, { sx: 1.4, sz: 0.6 }).lat(0x3a5a3c, 0, 0, -10, [[36, 0.4], [28, 6], [14, 15], [6, 20.4], [3, 21.6], [0, 21]], 16, 0, { sx: 1.4, sz: 0.6 });
    for (const [x, z, s] of [[-30, 26, 1], [6, 34, 1.3], [34, 24, 0.9]]) b.at(x, 0, z, s, yacht);
  }, { sea: 1 }],
  // Rotorua
  nz_geiser: [(b) => {
    // géiser Pōhutu (Te Puia): terrazas de sílice, pozas turquesa, el chorro de agua hirviendo y la nube de vapor
    b.lat(0xc4bca8, 0, 0, 0, [[34, -2], [30, 2], [22, 2.6], [20, 5], [13, 5.6], [11, 8], [4, 8.6], [0, 8.4]], 12, 0, { sx: 1.4 });
    b.lat(0x4ab8c4, -34, 2.3, 6, [[7, 0], [7, 0.3], [0, 0.3]], 10).lat(0x5ac4c8, 30, 2.3, -4, [[9, 0], [9, 0.3], [0, 0.3]], 10).lat(0x4ab8c4, 16, 5.3, 8, [[3.4, 0], [3.4, 0.3], [0, 0.3]], 8);
    b.lat(0xf4fbff, 0, 8, 0, [[1.4, 0], [2.4, 16], [4.6, 30], [3.4, 38], [0, 42]], 8, 1).lat(0xe4f0f6, 0, 8, 0, [[7, 0], [3.4, 8], [0, 16]], 8, 1).lat(0xeef6fa, 9, 5.4, 3, [[0.8, 0], [1.6, 9], [0, 14]], 6, 1);
    for (const [x, y, z, r] of [[3, 46, -1, 8], [10, 50, -3, 8.4], [17, 55, -4, 7.4], [-3, 51, 1, 6], [24, 60, -6, 6.4], [9, 57, -2, 6.4], [31, 64, -8, 4.6]]) ball(b, 0xf0f4f6, x, y, z, r, 7);
  }, { plaza: 0xb8b29e }],
  nz_wharenui: [(b) => b.at(0, 0, 0, 1.7, (q) => {
    // wharenui (casa de reuniones maorí): hastial con los maihi tallados en rojo, el tekoteko en la cumbrera y el porche; al lado, el pataka (granero elevado)
    const r = 0x9a2e22, d = 0x7a2218, th = 0x6a5a44, wl = 0xe8e0cc, o = 0x2a2220;
    q.box(d, 0, 0, -4.8, 15, 5, 21.6).p4(th, 0, 5, -4.8, 17, 22.4, 0, 12, -4.8, 0.4, 22.4).box(0x8a7a60, 0, 0, 8.4, 15, 0.4, 4.4);
    q.box(wl, 0, 0, 6.3, 14.6, 5, 0.4).p4(wl, 0, 5, 6.3, 14.6, 0.4, 0, 11.6, 6.3, 0.4, 0.4).box(o, -2.6, 0, 6.6, 2.2, 3.6, 0.2).box(o, 3, 1.6, 6.6, 2.4, 1.6, 0.2).box(r, 0, 0, 6.62, 0.7, 11, 0.3);
    for (const s of [-1, 1]) {
      q.hex(th, [[0, 11.6, 6.4], [s * 8.5, 4.6, 6.4], [s * 8.5, 4.6, 10.6], [0, 11.6, 10.6], [0, 12.1, 6.4], [s * 8.5, 5.1, 6.4], [s * 8.5, 5.1, 10.6], [0, 12.1, 10.6]]);
      q.beam(r, 0, 12.4, 10.6, s * 9.4, 4.6, 10.6, 1.3).box(r, s * 8.6, 0, 10.6, 1.4, 5, 1.2).box(r, s * 7.4, 0, 8.4, 0.6, 5, 4);
    }
    q.box(r, 0, 12, 10.6, 1.6, 2.6, 1.2).box(d, 0, 14.6, 10.6, 1.1, 1.3, 1);
    q.at(17, 0, 2, 1, (p) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(d, sx * 2.2, 0, sz * 2.6, 0.7, 3.4, 0.7);
      p.box(r, 0, 3.4, 0, 6, 2.6, 7).p4(th, 0, 6, 0, 7, 8.4, 0, 9, 0, 0.3, 8.4);
      for (const s of [-1, 1]) p.beam(r, 0, 9.3, 4.3, s * 3.6, 5.6, 4.3, 0.7);
    });
  }), { plaza: 0x6f9a4a }],
};
