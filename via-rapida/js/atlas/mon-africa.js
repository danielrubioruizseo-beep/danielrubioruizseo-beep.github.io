// Monumentos de África. Cada entrada: id: [(b) => { …piezas… }, opciones]. Medidas en metros, origen en el
// suelo y fachada principal mirando a +Z. Opciones: sea (va sobre el agua, en el lado del mar), plaza (color del suelo
// que lo rodea; 0 = sin plaza). Piezas y colores: ver monkit.js; ejemplos: monuments.js.
import { TAU, DIRS, STONE, SAND, WHITE, GREY, DARK, BRICK, ROOF, SLATE, COPPER, GOLD, GLASS, GLASSD, CONC, ROCK, WOOD, VERM, LIGHT, W, A, lattice, wheel, nave, tower, sphinx } from '../monkit.js';

// Piezas que se repiten en varios monumentos de África
// almenas a lo largo de un lienzo de muralla (en X) y en lo alto de una torre cuadrada
const merlons = (b, col, x0, x1, y, z, d, step = 4.2) => { for (let x = x0; x <= x1 + 0.01; x += step) b.box(col, x, y, z, step * 0.52, 1.6, d); };
const crown = (b, col, x, y, z, w, s = 1.8) => { for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) if (sx || sz) b.box(col, x + sx * (w - s) / 2, y, z + sz * (w - s) / 2, s, s, s); };
// arco de herradura pintado en una fachada que mira a +Z
const arch = (b, col, x, y, z, w, h, g = A) => b.box(col, x, y, z, w, h - w / 2, 0.3, g).disc(col, x, y + h - w / 2, z + 0.15, w * 0.56, 0, g);
// alminar de fuste redondo con dos balcones y remate
const minaret = (b, col, cap, x, z, h, r = 3) => b.lat(col, x, 0, z, [[r, 0], [r * 0.86, h * 0.6], [r * 1.3, h * 0.6], [r * 1.3, h * 0.63], [r * 0.7, h * 0.63], [r * 0.66, h * 0.84], [r, h * 0.84], [r, h * 0.87], [0, h * 0.87]], 8)
  .cone(cap, x, h * 0.87, z, r * 0.74, h * 0.13, 8, 1);

export default {
  // ───────── Marruecos ─────────
  // Casablanca: mezquita Hassan II, con su explanada y el alminar cuadrado
  ma_hassan2: [(b) => {
    const c = 0xe9dfc6, d = 0xd4c6a4, g = 0x3f8f72;
    b.box(d, 0, 0, 0, 132, 5, 86);
    b.box(c, 0, 5, -10, 92, 22, 50, A).p4(g, 0, 27, -10, 94, 52, 0, 38, -10, 60, 6);
    for (const s of [-1, 1]) b.box(c, s * 53, 5, -10, 14, 14, 44, A).p4(g, s * 53, 19, -10, 15, 45, s * 53, 24, -10, 5, 45);
    for (let x = -36; x <= 36; x += 12) arch(b, 0x6e5a48, x, 5, 15.1, 7, 15);
    b.box(c, 0, 5, 28, 15, 92, 15).box(g, 0, 74, 28, 15.4, 10, 15.4).box(d, 0, 97, 28, 17, 2, 17);
    crown(b, c, 0, 99, 28, 17, 2.4);
    b.box(c, 0, 99, 28, 8.5, 16, 8.5, A).box(g, 0, 111, 28, 8.9, 2.4, 8.9).dome(g, 0, 115, 28, 4.4, 4.4, 8).beam(GOLD, 0, 119, 28, 0, 131, 28, 1, 1, 0.3);
  }],
  // Casablanca: las torres gemelas del Twin Center
  ma_twin: [(b) => {
    const c = 0xd8c8a6, d = 0xb8a888;
    b.box(CONC, 0, 0, 0, 78, 9, 34, W);
    for (const s of [-1, 1]) {
      b.box(c, s * 21, 9, 0, 19, 92, 19, W).box(d, s * 21, 101, 0, 15, 8, 15, W).box(c, s * 21, 109, 0, 9, 4, 9);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(d, s * 21 + sx * 9.2, 9, sz * 9.2, 2.4, 92, 2.4);
    }
  }],
  // Fez: Bab Bou Jeloud, la puerta azul de la medina
  ma_boujloud: [(b) => {
    const c = 0x3f6fb0, e = 0x6a94cc, d = 0xd9c49a, k = 0x33281f;
    for (const s of [-1, 1]) {
      b.box(d, s * 32, 0, -1, 36, 11, 5); merlons(b, d, s * 32 - 16.5, s * 32 + 16.5, 11, -1, 5, 3.3);
      b.box(c, s * 12, 0, 0, 4, 21, 8).box(c, s * 5.5, 0, 0, 3, 21, 8).box(c, s * 8.5, 7.5, 0, 3, 13.5, 8);
      b.p4(c, s * 3.5, 9.5, 0, 1, 8, s * 2, 13.5, 0, 4, 8).p4(c, s * 9.6, 6, 0, 0.8, 8, s * 9.25, 7.5, 0, 1.5, 8).p4(c, s * 7.4, 6, 0, 0.8, 8, s * 7.75, 7.5, 0, 1.5, 8);
    }
    b.box(c, 0, 13.5, 0, 8, 7.5, 8).box(e, 0, 14.6, 4.05, 15, 4.6, 0.3).box(d, 0, 21, 0, 29, 1, 8.6);
    merlons(b, c, -13.2, 13.2, 22, 0, 8, 2.4);
    b.box(k, 0, 0, -3.9, 8, 13, 0.2);
  }],
  // Fez: mezquita de Al Qarawiyin, de tejados verdes y alminar blanco
  ma_qarawiyin: [(b) => {
    const c = 0xf0ead8, g = 0x3f8a5c;
    b.box(c, 0, 0, -8, 62, 10, 34, A);
    for (let x = -25; x <= 25; x += 10) b.p4(g, x, 10, -8, 10.4, 35, x, 14.5, -8, 0.3, 35);
    b.box(c, 0, 0, 17, 62, 6, 16).box(0xd9cdb4, 0, 6, 17, 46, 0.3, 10).box(c, -12, 6, 17, 9, 5, 9, A).pyr(g, -12, 11, 17, 11, 11, 6);
    b.box(c, 22, 0, 16, 9.5, 34, 9.5).box(c, 22, 34, 16, 11, 1.4, 11);
    crown(b, c, 22, 35.4, 16, 11, 1.6);
    b.box(c, 22, 35.4, 16, 5.2, 8, 5.2, A).dome(c, 22, 43.4, 16, 2.8, 2.8, 8).beam(GOLD, 22, 46, 16, 22, 51, 16, 0.5, 1, 0.2);
  }],
  // Marrakech: alminar de la Kutubía, con la sala de oración a sus pies
  ma_kutubia: [(b) => {
    const c = 0xd29c6e, d = 0xb98258, g = 0x4a9a8a;
    b.box(c, 0, 0, 0, 13, 62, 13);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; for (const y of [9, 22, 35, 47]) b.box(d, D[0] * 6.55, y, D[2] * 6.55, D[0] ? 0.3 : 5.4, 8.5, D[0] ? 5.4 : 0.3, A); }
    b.box(g, 0, 57.6, 0, 13.3, 2.6, 13.3); crown(b, c, 0, 62, 0, 13, 1.9);
    b.box(c, 0, 62, 0, 6.8, 11, 6.8, A).box(g, 0, 70.6, 0, 7.1, 1.4, 7.1).dome(c, 0, 73, 0, 3.5, 3, 8);
    for (const [y, r] of [[75.6, 1.5], [78.2, 1.1], [80.2, 0.8]]) b.lat(GOLD, 0, y, 0, [[0, 0], [r, r], [0, r * 2]], 8, 1);
    b.beam(GOLD, 0, 81.6, 0, 0, 85, 0, 0.4, 1, 0.1);
    b.box(c, 6, 0, -34, 78, 11, 52, A);
    for (let x = -27; x <= 39; x += 11) b.p4(g, x, 11, -34, 11.4, 53, x, 15, -34, 0.3, 53);
  }],
  // Marrakech: pabellón de la Menara, junto a su estanque
  ma_menara: [(b) => {
    const c = 0xd9a878, d = 0xc08a5c, g = 0x3f8a5c;
    b.box(0xd8c8a8, 0, 0, -3, 40, 2, 30).box(c, 0, 2, -4, 21, 9, 16).box(d, 0, 11, -4, 23, 0.8, 18).box(c, 0, 11.8, -4, 17, 7, 12).pyr(g, 0, 18.8, -4, 20.5, 15.5, 8.5);
    for (const x of [-6.5, 0, 6.5]) arch(b, 0x5a4030, x, 2, 4.1, 4, 6.5);
    arch(b, 0x5a4030, 0, 12.6, 2.1, 6, 5.4); b.box(d, 0, 11.8, 5.6, 12, 1.4, 3.4);
    for (const s of [-1, 1]) { b.box(d, s * 28, 0, -4, 16, 4.6, 2.2); merlons(b, d, s * 28 - 7, s * 28 + 7, 4.6, -4, 2.2, 2.8); }
  }, { plaza: 0x4f8fa8 }],
  // Marrakech: murallas ocres de la medina, con sus torres y una puerta
  ma_murallas: [(b) => {
    const c = 0xc9825a, d = 0xb5704a, st = 0x9a8f80;
    b.box(c, 0, 0, 0, 132, 9, 3.6); merlons(b, c, -64, 64, 9, 0, 3.6, 4);
    for (const x of [-60, -32, 32, 60]) { b.box(d, x, 0, 0.6, 9.5, 13, 8.5); crown(b, d, x, 13, 0.6, 9.5, 2); }
    b.box(d, 0, 0, 1, 25, 17, 10).box(c, 0, 17, 1, 26, 1, 11); merlons(b, d, -11.2, 11.2, 18, 1, 10, 2.8);
    b.box(st, 0, 0, 6.05, 16, 15, 0.3).disc(0x8a7f70, 0, 8, 6.3, 6.6).disc(st, 0, 8, 6.4, 5.3); arch(b, 0x3a2a22, 0, 0, 6.5, 6.6, 11.3);
  }],
  // Uarzazat: ksar de Ait Ben Hadu, casas y torres de adobe escalonadas en la ladera
  ma_benhaddou: [(b) => {
    const c = 0xc98f62, d = 0xb57a50, e = 0xdba878;
    const hy = (x, z) => { const r = Math.hypot(x / 1.3, z); return r > 50 ? 10 - (r - 50) * 1.3 : r > 34 ? 24 - (r - 34) * 0.875 : r > 16 ? 34 - (r - 16) * 0.555 : 37 - r * 0.19; };
    b.lat(0xb89468, 0, 0, 0, [[60, -3], [50, 10], [34, 24], [16, 34], [0, 37]], 12, 0, { sx: 1.3 });
    [[46, 3], [33, 3], [20, 2]].forEach(([z, n], r) => {
      for (let k = -n; k <= n; k++) { const x = k * 13.5 + (r % 2) * 6, h = 9 + (k * k * 3 + r * 2) % 5; b.box((k + r) % 2 ? c : d, x, hy(x, z + 5) - 2, z, 12, h, 10).box(0x4a3628, x, hy(x, z + 5) + h * 0.45, z + 5, 1.6, 2.2, 0.3); }
    });
    for (const [x, z] of [[-30, 40], [10, 41], [36, 30], [-12, 27], [14, 15]]) {
      const y = hy(x, z + 3) - 2; b.p4(d, x, y, z, 7.5, 7.5, x, y + 19, z, 5.4, 5.4).box(e, x, y + 14.5, z, 6.2, 1.2, 6.2); crown(b, d, x, y + 19, z, 5.4, 1.5);
    }
    b.box(e, 0, 35, 0, 9, 6, 9); crown(b, e, 0, 41, 0, 9, 1.8);
  }, { plaza: 0 }],
  // Uarzazat: kasbah de Taurirt, con sus torres de adobe en talud y celosías blancas
  ma_taourirt: [(b) => {
    const c = 0xcf9668, d = 0xba7e54;
    b.box(c, 0, 0, -4, 64, 13, 26).box(d, -8, 13, -8, 30, 8, 16).box(c, 20, 13, -6, 14, 5, 14);
    merlons(b, c, -30.5, 30.5, 13, 8.2, 1.6, 3.4);
    for (const [x, z, w, h] of [[-30, 8, 10, 30], [-12, 10, 8, 24], [6, 9, 9, 34], [30, 8, 10, 27], [-24, -14, 9, 26], [24, -14, 9, 22]]) {
      b.p4(d, x, 0, z, w, w, x, h, z, w * 0.72, w * 0.72); crown(b, d, x, h, z, w * 0.72, 1.7);
      for (const y of [0.55, 0.78]) b.box(WHITE, x, h * y, z + w * (0.5 - 0.14 * y) + 0.1, w * 0.36, 1.6, 0.3);
    }
    b.box(0x4a3628, 16, 0, 9.1, 5, 7, 0.3);
  }, { plaza: 0xc9a478 }],

  // ───────── Nigeria ─────────
  // Lagos: Teatro Nacional de las Artes, con forma de gorra militar
  ng_teatro: [(b) => {
    const c = 0xe8e2d2, d = 0x6a6258;
    b.cyl(0xc9c2b0, 0, 0, 0, 50, 3, 20).lat(d, 0, 3, 0, [[38, 0], [38, 11]], 20, W).lat(c, 0, 14, 0, [[38, 0], [47, 9], [47, 13], [31, 17], [0, 20]], 20);
    for (let j = 0; j < 20; j++) { const a = j / 20 * TAU, x = Math.cos(a), z = Math.sin(a); b.beam(c, x * 40, 3, z * 40, x * 46.5, 23, z * 46.5, 1.6); }
    b.p4(c, 0, 14, 43, 24, 7, 0, 37, 46, 13, 3).box(0x3f8a5c, 0, 24, 47.6, 4.6, 6, 0.4).lat(c, 0, 31, 6, [[30, 0], [20, 5], [0, 7]], 20, 0, { sz: 0.9 });
  }],
  // Lagos: catedral anglicana de Cristo, con su torre de pináculos
  ng_catedral: [(b) => {
    const c = 0xd8d2c0, r = 0x6f6a66;
    nave(b, c, r, 0, -8, 22, 22, 56, 9);
    for (const s of [-1, 1]) b.box(c, s * 15, 0, -8, 9, 12, 52, A).p4(r, s * 15, 12, -8, 10, 53, s * 12.5, 16, -8, 4, 53);
    b.box(c, 0, 0, 22, 24, 30, 5).p4(c, 0, 30, 22, 24, 5, 0, 39, 22, 0.3, 5).disc(0x4a5a7a, 0, 24, 24.6, 4.2, 0, A); arch(b, 0x4a3a2e, 0, 0, 24.6, 6, 11);
    b.box(c, 17, 0, 20, 11, 50, 11, A).box(0xc4bca8, 17, 50, 20, 12.2, 1.4, 12.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(c, 17 + sx * 4.8, 51.4, 20 + sz * 4.8, 2.4, 2.4, 9);
  }],
  // Ibadán: Cocoa House, el primer rascacielos del país
  ng_cocoa: [(b) => {
    const c = 0xcdb98e, d = 0x8a6a48;
    b.box(CONC, 0, 0, 0, 56, 8, 34, W).box(c, 0, 8, 0, 34, 88, 18, W).box(d, 0, 96, 0, 35, 2, 19).box(c, -8, 98, 0, 12, 7, 12);
    for (const s of [-1, 1]) b.box(d, s * 17.6, 8, 0, 1.6, 88, 19);
    for (let y = 30; y < 96; y += 22) b.box(d, 0, y, 0, 34.6, 1.2, 18.6);
  }],
  // Ibadán: Mapo Hall, el ayuntamiento colonial de columnas en lo alto de su colina
  ng_mapo: [(b) => {
    const c = 0xece6d4, r = 0x9a4a36;
    b.lat(0x6f8a48, 0, 0, 0, [[58, -3], [46, 8], [34, 12], [0, 13]], 12, 0, { sx: 1.25 });
    b.box(c, 0, 12, -6, 56, 12, 26, A).p4(r, 0, 24, -6, 58, 28, 0, 31, -6, 40, 4);
    b.box(c, 0, 12, 10, 40, 1.4, 8).box(c, 0, 22, 10, 40, 2, 8).p4(c, 0, 24, 10, 40, 8, 0, 30, 10, 0.3, 8);
    for (let x = -18; x <= 18; x += 6) b.cyl(c, x, 13.4, 13, 1.1, 8.6, 10);
    b.box(c, 0, 31, -6, 7, 7, 7, A).dome(r, 0, 38, -6, 3.8, 3.4, 8).beam(GREY, 0, 41, -6, 0, 46, -6, 0.4);
    for (let k = 0; k < 4; k++) b.box(0xd9d2c0, 0, 2 + k * 2.6, 26 - k * 3.2, 16, 2.6, 4);
  }, { plaza: 0 }],
  // Abuya: mezquita nacional, de cúpula dorada y cuatro alminares
  ng_mezquita: [(b) => {
    const c = 0xe8dcc0;
    b.box(c, 0, 0, 0, 64, 20, 64, A).cyl(c, 0, 20, 0, 19.5, 7, 16, A).dome(GOLD, 0, 27, 0, 19.5, 21, 16).cone(GOLD, 0, 48, 0, 1, 7, 6, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.cyl(c, sx * 23, 20, sz * 23, 6, 2, 10).dome(GOLD, sx * 23, 22, sz * 23, 6, 6.4, 10); minaret(b, c, GOLD, sx * 41, sz * 41, 98, 3.8); }
    b.box(c, 0, 0, 35, 26, 15, 8); for (const x of [-8, 0, 8]) arch(b, 0x5a4a3a, x, 0, 39.1, 5, 11);
  }],
  // Abuya: roca Zuma, el monolito de granito a las puertas de la capital
  ng_zuma: [(b) => {
    const prof = [[66, -3], [63, 22], [56, 50], [43, 72], [24, 85], [0, 89]];
    b.lat(0x5f7a44, 0, 0, 0, [[84, -3], [74, 5], [0, 6]], 14, 0, { sx: 1.2 }).lat(0x7c7872, 0, 0, 0, prof, 14, 0, { sx: 1.2 });
    for (const a of [0.5, 1.1, 1.45, 1.9, 2.5, 3.6, 4.4, 5.3]) b.lat(0x56534e, 0, 0, 0, prof.slice(1).map(([r, y]) => [r * 1.012, y]), 1, 0, { a0: a, a1: a + 0.07 + (a % 0.2) * 0.3, sx: 1.2 });
  }, { plaza: 0 }],
  // Abuya: Centro Cristiano Nacional, de arcos apuntados en torno a la aguja central
  ng_cristiano: [(b) => {
    const c = 0xdccfb0, d = 0x9a7a58;
    b.lat(c, 0, 0, 0, [[36, 0], [36, 14], [31, 19], [12, 25], [0, 26]], 16, A);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; b.beam(d, D[0] * 34, 0, D[2] * 34, D[0] * 5, 62, D[2] * 5, 4.6, 0, 2.2).box(c, D[0] * 36, 0, D[2] * 36, D[0] ? 6 : 15, 17, D[0] ? 15 : 6, A); }
    b.lat(c, 0, 20, 0, [[6.5, 0], [5, 44], [6.6, 44], [6.6, 47], [0, 70]], 8).beam(GOLD, 0, 88, 0, 0, 99, 0, 0.9, 1).beam(GOLD, -3, 95, 0, 3, 95, 0, 0.9, 1);
  }],
  // Kano: Kofar Mata, una de las puertas de la muralla de adobe de la ciudad vieja
  ng_kofar: [(b) => {
    const c = 0xb98a5c, d = 0xa5764a;
    b.p4(c, 0, 0, 0, 120, 7, 0, 9, 0, 120, 3.6);
    for (let x = -57; x <= 57; x += 6) if (Math.abs(x) > 16) b.cone(c, x, 9, 0, 1.2, 2.6, 6);
    b.box(d, 0, 0, 0.5, 30, 16, 11).box(c, 0, 16, 0.5, 31, 1, 12);
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) b.cone(d, sx * 14, 17, 0.5 + sz * 4.6, 1.5, 5.5, 6);
    arch(b, 0x2c211a, 0, 0, 6.1, 9, 11.5);
    b.box(WHITE, 0, 13.4, 6.1, 24, 0.9, 0.3); for (const s of [-1, 1]) b.box(WHITE, s * 6.4, 0, 6.1, 0.9, 13.4, 0.3).box(WHITE, s * 11, 3, 6.1, 3.4, 0.8, 0.3).box(WHITE, s * 11, 8, 6.1, 3.4, 0.8, 0.3);
  }, { plaza: 0xc2a070 }],
  // Kano: gran mezquita, blanca, de cúpula verde y dos alminares
  ng_kano: [(b) => {
    const c = 0xf0ece0, g = 0x2f8a5a;
    b.box(c, 0, 0, -4, 72, 12, 40, A).cyl(c, 0, 12, -4, 9.5, 4, 12, A).dome(g, 0, 16, -4, 9.5, 9.5, 12).cone(GOLD, 0, 25.5, -4, 0.7, 4.5, 6, 1);
    for (const s of [-1, 1]) { minaret(b, c, g, s * 27, 20, 62, 3.2); b.dome(g, s * 24, 12, -10, 4.4, 4.4, 10); }
    b.box(c, 0, 0, 18, 20, 17, 5).box(g, 0, 17, 18, 21, 1, 5.6); arch(b, 0x3f5a4a, 0, 0, 20.6, 8, 13);
  }],

  // ───────── Kenia ─────────
  // Mombasa: los colmillos de la avenida Moi, cruzados sobre la calzada
  ke_colmillos: [(b) => b.at(0, 0, 0, 2.2, (q) => {
    const c = 0xf4f1e6, pts = [[8, 0, 2.3], [7.7, 4, 2.1], [6.3, 8, 1.8], [3.7, 11.6, 1.4], [0.4, 14.2, 0.9], [-2.8, 15.8, 0.25]];
    for (const cx of [-9.6, 9.6]) for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) q.beam(c, cx + s * pts[k][0], pts[k][1], s * 0.7, cx + s * pts[k + 1][0], pts[k + 1][1], s * 0.7, pts[k][2], 0, pts[k + 1][2]);
      q.cyl(0x8a8f96, cx + s * 8, 0, s * 0.7, 2, 0.9, 10);
    }
    q.box(0x5f5f5c, 0, 0, 0, 42, 0.3, 10).box(0x7a9a50, 0, 0.3, 0, 3, 0.4, 10);
  })],
  // Mombasa: fuerte Jesús, la fortaleza portuguesa sobre su zócalo de coral
  ke_fortjesus: [(b) => {
    const c = 0xd9a85e, d = 0xc49248;
    b.lat(0x9a8f78, 0, 0, 0, [[66, -4], [58, 3], [0, 4]], 12, 0, { sx: 1.2 });
    b.p4(c, 0, 3, 0, 72, 50, 0, 18, 0, 66, 44);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.p4(d, sx * 37, 3, sz * 26, 28, 24, sx * 37, 16.5, sz * 26, 23, 19).box(c, sx * 37, 16.5, sz * 26, 21, 1.4, 17);
    merlons(b, d, -30, 30, 18, 21.2, 1.4, 4);
    b.box(WHITE, -8, 18, -4, 30, 6, 14, A).p4(ROOF, -8, 24, -4, 31, 15, -8, 28, -4, 31, 0.3).box(c, 18, 18, 0, 10, 9, 10).beam(GREY, 18, 27, 0, 18, 39, 0, 0.5);
    b.box(0x4a3628, 0, 5, 24.6, 5, 7, 0.4);
  }, { plaza: 0 }],
  // Masái Mara: globo aerostático de los safaris al amanecer
  ke_globo: [(b) => {
    const prof = [[2.2, 0], [6.5, 5.5], [12.5, 13.5], [15.5, 21.5], [14.8, 28.5], [10.5, 34.5], [4.5, 37.6], [0, 38.2]], cols = [0xd8432a, 0xf2c230, 0xe8822a, 0xf4ecd8];
    for (let j = 0; j < 12; j++) b.lat(cols[j % 4], 0, 17, 0, prof, 1, 0, { a0: j / 12 * TAU, a1: (j + 1) / 12 * TAU });
    b.box(0x8a5a30, 0, 9.5, 0, 3.6, 2.8, 3.6).box(LIGHT, 0, 14, 0, 1, 1.4, 1, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(0x3a3a3a, sx * 1.7, 12.3, sz * 1.7, sx * 1.6, 17.2, sz * 1.6, 0.16).beam(0xd9d2c0, sx * 1.7, 9.6, sz * 1.7, sx * 13, 0, sz * 11, 0.14);
    b.cyl(0xa8934e, 0, 0, 0, 17, 0.2, 14);
  }, { plaza: 0xa8934e }],
  // Masái Mara: puerta de Sekenani de la reserva, con techos de paja
  ke_sekenani: [(b) => b.at(0, 0, 0, 2.2, (q) => {
    const st = 0x9a8a72, th = 0xb89a5a, w = 0x5a3a28;
    for (const s of [-1, 1]) {
      q.cyl(st, s * 14, 0, 0, 5.2, 5, 10).cone(th, s * 14, 5, 0, 6.8, 6.4, 12).box(0x3a2a20, s * 14, 0, 5.1, 1.6, 3.4, 0.3);
      for (const z of [-2.4, 2.4]) q.cyl(st, s * 7, 0, z, 0.9, 7.4, 8);
    }
    q.box(w, 0, 7.4, 0, 16.4, 0.8, 6.4).p4(th, 0, 8.2, 0, 19, 9, 0, 13.6, 0, 19, 0.3).box(0x6e4a30, 0, 5.2, 2.6, 9, 1.8, 0.3);
    for (const s of [-1, 1]) q.beam(0xe8e2d0, s * 0.3, 14, 0, s * 2.6, 16.6, 0, 0.5, 0, 0.12);
  }), { plaza: 0xa8934e }],
  // Nairobi: KICC, la torre cilíndrica con su platillo y el anfiteatro cónico
  ke_kicc: [(b) => {
    const c = 0xb08a68, d = 0x8a6a50;
    b.box(0xc9b89a, 0, 0, 0, 84, 5, 52, A).box(c, 8, 5, -15, 54, 9, 14, W);
    b.lat(c, -16, 5, 2, [[9.5, 0], [9.5, 86]], 12, W).lat(d, -16, 91, 2, [[9.5, 0], [17.5, 5.5], [17.5, 8.5], [11, 11], [5, 13.5], [0, 13.5]], 16, W).cyl(c, -16, 104.5, 2, 3, 3, 8);
    for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; b.beam(d, -16 + Math.cos(a) * 9.6, 5, 2 + Math.sin(a) * 9.6, -16 + Math.cos(a) * 9.6, 91, 2 + Math.sin(a) * 9.6, 0.9); }
    b.lat(d, 22, 5, 6, [[19, 0], [17, 6], [9, 21], [3, 29], [0, 30]], 16);
  }],
  // Nairobi: Parlamento, con la torre del reloj
  ke_parlamento: [(b) => {
    const c = 0xe2d8bc, r = 0x9a5a3c;
    b.box(c, 0, 0, -4, 84, 12, 24, A).p4(r, 0, 12, -4, 86, 26, 0, 18, -4, 70, 4);
    for (const s of [-1, 1]) b.box(c, s * 36, 0, 10, 14, 12, 12, A).pyr(r, s * 36, 12, 10, 15, 13, 5);
    b.box(c, 8, 0, 12, 9, 44, 9).box(0xcfc4a4, 8, 44, 12, 10.4, 1.2, 10.4).box(c, 8, 45.2, 12, 7, 8, 7).box(c, 8, 53.2, 12, 4.6, 5, 4.6).pyr(r, 8, 58.2, 12, 5.4, 5.4, 6);
    for (const k of [0, 1, 3]) { const D = DIRS[k]; b.disc(0xfff6dc, 8 + D[0] * 3.56, 49.2, 12 + D[2] * 3.56, 2.6, k, 1); }
    for (let y = 8; y < 40; y += 8) b.box(0x8a7a5a, 8, y, 16.6, 1.6, 4, 0.3);
  }],
  // Nairobi: mezquita Jamia, de cúpulas plateadas y dos alminares
  ke_jamia: [(b) => {
    const c = 0xeae4d0, s = 0xb8c0c8, g = 0x3f8a5c;
    b.box(c, 0, 0, 0, 46, 16, 32, A).box(g, 0, 16, 0, 47, 1, 33);
    b.cyl(c, 0, 17, -2, 7.4, 4, 12).dome(s, 0, 21, -2, 7.8, 9.5, 12).cone(GOLD, 0, 30.5, -2, 0.6, 4, 6, 1);
    for (const sx of [-1, 1]) {
      b.cyl(c, sx * 14.5, 17, -2, 4.6, 3, 10).dome(s, sx * 14.5, 20, -2, 5, 6.2, 10);
      b.lat(c, sx * 20, 0, 15, [[2.8, 0], [2.6, 30], [3.8, 30], [3.8, 32], [2.1, 32], [2.1, 43], [3, 43], [3, 44.6], [0, 44.6]], 8).dome(s, sx * 20, 44.6, 15, 2.3, 3.8, 8).cone(GOLD, sx * 20, 48.4, 15, 0.4, 3, 6, 1);
    }
    for (const x of [-12, -4, 4, 12]) arch(b, 0x5a4a3a, x, 0, 16.1, 5, 11);
  }],
  // Nanyuki: monte Kenia, de picos de roca y glaciares sobre los páramos
  ke_montekenia: [(b) => {
    const r = 0x6a6660, r2 = 0x5a5650, g = 0x5a7048, sn = 0xf2f4f6, o = { sz: 0.6 };
    b.lat(g, 0, 0, 0, [[150, -3], [118, 16], [78, 32], [40, 44], [0, 48]], 12, 0, o);
    b.lat(r, -10, 0, 2, [[62, 26], [34, 58], [16, 86], [5, 102], [0, 108]], 5, 0, o).lat(r2, 16, 0, -2, [[50, 28], [24, 60], [9, 84], [0, 96]], 5, 0, { sz: 0.6, a0: 0.6, a1: 0.6 + TAU });
    b.lat(r2, 58, 0, 4, [[40, 22], [16, 50], [0, 70]], 5, 0, { sz: 0.6, a0: 0.3, a1: 0.3 + TAU }).lat(r, -62, 0, 4, [[36, 20], [12, 44], [0, 58]], 4, 0, o);
    b.lat(sn, -10, 0, 2, [[17.5, 85], [5.6, 102.4], [0, 108.6]], 5, 0, o).lat(sn, 16, 0, -2, [[11, 81.6], [0, 96.6]], 5, 0, { sz: 0.6, a0: 0.6, a1: 0.6 + TAU }).lat(sn, 58, 0, 4, [[7, 62.6], [0, 70.6]], 5, 0, { sz: 0.6, a0: 0.3, a1: 0.3 + TAU });
    b.p4(sn, 3, 52, 22, 20, 3, 3, 84, 8, 7, 3);
  }, { plaza: 0 }],
  // Nanyuki: el cartel amarillo que marca el paso de la línea del ecuador
  ke_ecuador: [(b) => b.at(0, 0, 0, 2.2, (q) => {
    const y = 0xf2c230, k = 0x2a2a2a;
    for (const s of [-1, 1]) q.box(0x8a8f96, s * 4.4, 0, 0, 0.5, 9.6, 0.5);
    q.box(y, 0, 3.2, 0, 10.6, 6.8, 0.4).box(k, 0, 3, 0, 11, 0.3, 0.5).box(k, 0, 9.9, 0, 11, 0.3, 0.5);
    // silueta de África y la línea del ecuador
    q.box(k, -0.5, 7.4, 0.25, 4.2, 1.7, 0.1).box(k, 0.3, 6, 0.25, 3.4, 1.5, 0.1).p4(k, 0.7, 6, 0.25, 2.2, 0.1, 0.9, 4, 0.25, 0.7, 0.1).box(k, 1.9, 6.9, 0.25, 1, 0.7, 0.1);
    q.box(0xd8432a, 0, 6.35, 0.3, 10.2, 0.22, 0.1).cyl(0xb4ad9c, 0, 0, 0, 7, 0.3, 14);
  })],

  // ───────── Tanzania ─────────
  // Arusha: monumento de la Declaración de Arusha, con la antorcha de la libertad
  tz_uhuru: [(b) => b.at(0, 0, 0, 2, (q) => {
    q.cyl(0xd9d2c0, 0, 0, 0, 12, 1.2, 16).cyl(0xc9c2b0, 0, 1.2, 0, 9, 1, 16);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.p4(WHITE, sx * 5.6, 2.2, sz * 5.6, 2.8, 2.8, sx * 1, 15, sz * 1, 1.7, 1.7);
    q.box(WHITE, 0, 15, 0, 3.7, 9, 3.7).box(WHITE, 0, 24, 0, 5.2, 0.8, 5.2).lat(0x8a6a3a, 0, 24.8, 0, [[0.8, 0], [1.7, 2.4], [1.7, 2.9], [0, 2.9]], 8).cone(0xffa030, 0, 27.7, 0, 1.4, 3.4, 6, 1);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; q.box(0x8a6a3a, D[0] * 8.6, 2.2, D[2] * 8.6, D[0] ? 0.4 : 3.6, 2.6, D[0] ? 3.6 : 0.4); }
  })],
  // Arusha: torre del reloj, a medio camino entre El Cairo y Ciudad del Cabo
  tz_reloj: [(b) => b.at(0, 0, 0, 3.6, (q) => {
    q.cyl(0x6f9a48, 0, 0, 0, 6.5, 0.6, 16).cyl(0xd9d2c0, 0, 0.6, 0, 2.6, 0.6, 12).p4(WHITE, 0, 1.2, 0, 2.8, 2.8, 0, 8, 0, 2.1, 2.1).box(0x2f6a9a, 0, 3, 0, 2.7, 0.5, 2.7);
    q.box(WHITE, 0, 8, 0, 3.3, 3.3, 3.3).box(0xd9d2c0, 0, 11.3, 0, 3.8, 0.4, 3.8).pyr(0x2f6a9a, 0, 11.7, 0, 2.6, 2.6, 1.6);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; q.disc(0x2a2a2a, D[0] * 1.67, 9.65, D[2] * 1.67, 1.3, k).disc(0xfff6dc, D[0] * 1.7, 9.65, D[2] * 1.7, 1.1, k, 1); }
  })],
  // Moshi: el Kilimanjaro, con las nieves del Kibo y el pico Mawenzi
  tz_kilimanjaro: [(b) => {
    const r = 0x6f6a78, f = 0x4f6a3e, sn = 0xf4f6f8, o = { sz: 0.56 };
    b.lat(f, 0, 0, 0, [[160, -3], [128, 13], [0, 15]], 14, 0, o);
    b.lat(r, -22, 0, 0, [[128, 8], [98, 40], [66, 76], [44, 96], [37, 101], [30, 99], [0, 98]], 14, 0, o);
    b.lat(sn, -22, 0, 0, [[52, 89.4], [44.6, 96.3], [37.3, 101.5], [30, 99.4], [0, 98.4]], 14, 0, o);
    for (const a of [0.35, 0.8, 1.3, 1.75, 2.2, 2.75]) b.lat(sn, -22, 0, 0, [[67.5, 76], [52.6, 89.6]], 1, 0, { sz: 0.56, a0: a, a1: a + 0.16 + (a % 0.3) * 0.25 });
    b.lat(0x5f5a66, 104, 0, 0, [[52, 9], [30, 38], [12, 58], [0, 72]], 5, 0, o).lat(0x55505c, 116, 0, 4, [[16, 34], [0, 62]], 4, 0, o).lat(0x55505c, 92, 0, 6, [[14, 40], [0, 66]], 4, 0, o);
  }, { plaza: 0 }],
  // Moshi: puerta de Marangu, la entrada de madera del parque nacional del Kilimanjaro
  tz_marangu: [(b) => b.at(0, 0, 0, 2.4, (q) => {
    const w = 0x6e4a30, g = 0x2f6a44, st = 0x8a8478;
    for (const s of [-1, 1]) {
      q.box(st, s * 7, 0, 0, 3, 1.6, 6);
      for (const z of [-2.2, 2.2]) q.beam(w, s * 8.4, 1.6, z, s * 5.2, 11, z, 0.7).beam(w, s * 5.6, 1.6, z, s * 6.6, 7, z, 0.5);
    }
    q.box(w, 0, 10.6, 0, 13, 0.8, 5.6).box(w, 0, 7.2, 2.2, 13.6, 2, 0.4).p4(g, 0, 11.4, 0, 17, 8, 0, 15.4, 0, 17, 0.3);
    for (const s of [-1, 1]) q.box(w, s * 14, 0, -1, 7, 4.4, 5).p4(g, s * 14, 4.4, -1, 8.4, 6.4, s * 14, 7, -1, 8.4, 0.3);
  }), { plaza: 0x7a8a5a }],
  // Dar es Salaam: iglesia luterana de Azania Front, blanca y de tejados rojos
  tz_azania: [(b) => {
    const c = 0xf2eee2, r = 0xb8432e;
    nave(b, c, r, 0, -10, 20, 17, 44, 9);
    for (const s of [-1, 1]) b.box(c, s * 13, 0, -12, 8, 10, 30, A).p4(r, s * 13, 10, -12, 9, 31, s * 10.5, 14, -12, 3, 31);
    b.box(c, 0, 0, 16, 11, 34, 11).box(0xe0dac8, 0, 34, 16, 12.4, 1, 12.4);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; b.p4(r, D[0] * 5.6, 27, 16 + D[2] * 5.6, D[0] ? 2.4 : 6, D[0] ? 6 : 2.4, D[0] * 5.6, 31, 16 + D[2] * 5.6, D[0] ? 2.4 : 0.3, D[0] ? 0.3 : 2.4); }
    b.p4(r, 0, 35, 16, 12.6, 12.6, 0, 43, 16, 6, 6).p4(r, 0, 43, 16, 6, 6, 0, 60, 16, 0.3, 0.3).beam(GOLD, 0, 60, 16, 0, 64, 16, 0.4, 1).beam(GOLD, -1.3, 62.4, 16, 1.3, 62.4, 16, 0.4, 1);
    arch(b, 0x5a4030, 0, 0, 21.6, 4.4, 8);
  }],
  // Dar es Salaam: las dos torres de vidrio del PSPF, las más altas de la ciudad
  tz_pspf: [(b) => {
    b.box(CONC, 0, 0, 0, 70, 12, 36, W);
    for (const [x, h, c] of [[-17, 128, 0x6a9ac0], [17, 114, 0x7aa8c8]]) {
      b.box(c, x, 12, 0, 24, h - 12, 22, W).p4(c, x, h, 0, 24, 22, x + 4, h + 14, 0, 12, 22, W).box(0xd9dde0, x - 12.2, 12, 0, 1.2, h - 4, 23);
      b.beam(0xdfe6ec, x + 6, h + 14, 0, x + 6, h + 30, 0, 0.9, 1, 0.3);
    }
  }],
  // Dar es Salaam: monumento al Askari, el soldado de bronce de la glorieta
  tz_askari: [(b) => b.at(0, 0, 0, 3.2, (q) => {
    const br = 0x4f4232, st = 0xd8cdb4;
    q.cyl(0x6f9a48, 0, 0, 0, 9, 0.5, 16).box(0xcfc4a8, 0, 0.5, 0, 6.2, 1, 6.2).box(st, 0, 1.5, 0, 4.4, 5.5, 4.4).box(0xcfc4a8, 0, 7, 0, 5.2, 0.6, 5.2);
    for (const k of [0, 1, 3]) { const D = DIRS[k]; q.box(br, D[0] * 2.25, 2.6, D[2] * 2.25, D[0] ? 0.2 : 2.8, 2.6, D[0] ? 2.8 : 0.2); }
    q.box(br, -0.55, 7.6, -0.4, 0.75, 3.1, 0.85).box(br, 0.55, 7.6, 0.5, 0.75, 3.1, 0.85).box(br, 0, 10.6, 0, 2, 2.7, 1.2).box(br, 0, 13.3, 0, 0.95, 1.05, 0.95).cyl(br, 0, 14.3, 0, 0.85, 0.25, 8).cyl(br, 0, 14.5, 0, 0.55, 0.55, 8);
    q.beam(br, -1.2, 12.4, -0.6, 0.9, 11.2, 2.6, 0.34).beam(0x8a8478, 0.9, 11.2, 2.6, 1.6, 10.8, 3.9, 0.14).beam(br, 1.1, 12.6, 0.2, 0.9, 11.3, 2, 0.5).beam(br, -1.1, 12.6, 0.2, -1, 12.3, -0.6, 0.5);
  })],
  // Zanzíbar: Casa de las Maravillas, de galerías con columnas de hierro y torre del reloj
  tz_maravillas: [(b) => {
    const c = 0xf4f0e4, d = 0xd9d2c0;
    b.box(c, 0, 0, 0, 44, 21, 32, A).p4(0x9a5a3c, 0, 21.6, 0, 56, 44, 0, 26, 0, 30, 14);
    for (let k = 0; k < 4; k++) b.box(d, 0, k * 7, 0, 56, 0.6, 44);
    for (let x = -27; x <= 27; x += 6) for (const z of [-21, 21]) b.box(d, x, 0, z, 0.6, 21, 0.6);
    for (let z = -15; z <= 15; z += 6) for (const x of [-27, 27]) b.box(d, x, 0, z, 0.6, 21, 0.6);
    b.box(c, 0, 0, 24, 8, 36, 8).box(d, 0, 36, 24, 9.4, 1, 9.4).box(c, 0, 37, 24, 5.4, 5, 5.4, A).pyr(0x9a5a3c, 0, 42, 24, 6.4, 6.4, 5).disc(0xfff6dc, 0, 30, 28.1, 2.6, 0, 1);
    b.box(0x5a4030, 0, 0, 28.1, 3.4, 6, 0.3);
  }],
  // Zanzíbar: Fuerte Viejo de la Ciudad de Piedra, de murallas almenadas y torres redondas
  tz_fuerte: [(b) => {
    const c = 0xb8956a, d = 0xa5825a;
    for (const z of [-20, 20]) { b.box(c, 0, 0, z, 66, 11, 3); merlons(b, c, -31, 31, 11, z, 3, 3.6); }
    for (const x of [-33, 33]) b.box(c, x, 0, 0, 3, 11, 40);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.cyl(d, sx * 33, 0, sz * 20, 7.5, 15, 12);
      for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; b.box(d, sx * 33 + Math.cos(a) * 6.6, 15, sz * 20 + Math.sin(a) * 6.6, 2, 1.8, 2); }
    }
    b.box(d, 0, 0, 20.4, 10, 14, 4.4); arch(b, 0x3a2a22, 0, 0, 22.7, 4.6, 8.4);
    b.box(0xd9cdb4, -10, 0, -4, 20, 0.4, 20).lat(0xc9bca0, -10, 0.4, -4, [[12, 0], [12, 0.8], [8, 3]], 14, 0, { a0: Math.PI, a1: TAU });
  }, { plaza: 0xc9b890 }],

  // ───────── Sudáfrica ─────────
  // Johannesburgo: torre de Hillbrow, la aguja de hormigón de las telecomunicaciones
  za_hillbrow: [(b) => {
    b.lat(CONC, 0, 0, 0, [[7.5, 0], [5.2, 112]], 12).lat(0xc9c4b8, 0, 112, 0, [[5.2, 0], [9.5, 4], [9.5, 24], [6.4, 28], [4.6, 28]], 14, W).lat(CONC, 0, 140, 0, [[4.6, 0], [3.2, 22], [0, 22]], 10);
    b.beam(0xc23a2e, 0, 162, 0, 0, 174, 0, 1.6, 1, 1).beam(WHITE, 0, 174, 0, 0, 186, 0, 1, 1, 0.3).box(CONC, 0, 0, 0, 30, 5, 30);
  }],
  // Johannesburgo: Ponte City, el cilindro hueco de viviendas
  za_ponte: [(b) => {
    b.box(CONC, 0, 0, 0, 62, 9, 62, W).lat(0xb4aea2, 0, 9, 0, [[20, 0], [20, 112], [16, 112], [16, 0]], 18, W).lat(0x2c3a5c, 0, 121, 0, [[20.6, 0], [20.6, 10], [19, 10]], 18, W);
    for (let j = 0; j < 9; j++) { const a = j / 9 * TAU; b.beam(0x8a857a, Math.cos(a) * 20.2, 9, Math.sin(a) * 20.2, Math.cos(a) * 20.2, 121, Math.sin(a) * 20.2, 1.4); }
  }],
  // Johannesburgo: castillete de una mina de oro, con la casa de máquinas y la escombrera amarilla
  za_castillete: [(b) => {
    const s = 0x5a5f66, w = (y) => 5.2 - 1.8 * y / 40;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(s, sx * 5.2, 0, sz * 5.2, sx * 3.4, 40, sz * 3.4, 1.2);
    for (const y of [10, 20, 30]) for (const q of [-1, 1]) b.box(s, 0, y, q * w(y), w(y) * 2, 0.7, 0.7).box(s, q * w(y), y, 0, 0.7, 0.7, w(y) * 2);
    for (const y of [0, 10, 20, 30]) for (const q of [-1, 1]) b.beam(s, -w(y), y, q * w(y), w(y + 10), y + 10, q * w(y + 10), 0.5).beam(s, w(y), y, q * w(y), -w(y + 10), y + 10, q * w(y + 10), 0.5);
    b.box(s, 0, 40, 0, 11, 1.2, 9);
    for (const z of [-2.2, 2.2]) { b.ring(DARK, 0, 46.4, z, 4.6, 0.6, 16); for (let j = 0; j < 4; j++) { const a = j / 4 * Math.PI; b.beam(DARK, -Math.cos(a) * 4.6, 46.4 - Math.sin(a) * 4.6, z, Math.cos(a) * 4.6, 46.4 + Math.sin(a) * 4.6, z, 0.3); } b.box(s, 0, 41.2, z * 1.8, 1.2, 5.6, 0.8); }
    for (const sx of [-1, 1]) b.beam(s, sx * 4, 44, -3, sx * 5.4, 0, -34, 1.3);
    b.box(s, 0, 20, -19.5, 10.8, 0.7, 0.7).box(0x8a5a44, 0, 0, -46, 22, 10, 15).p4(0x7a8088, 0, 10, -46, 23, 16, 0, 14.5, -46, 23, 0.3);
    b.lat(0xd9c070, 44, 0, -12, [[32, -2], [23, 15], [0, 16]], 10, 0, { sz: 0.8 });
  }, { plaza: 0x8a8468 }],
  // Durban: estadio Moses Mabhida, con el gran arco blanco sobre la cubierta
  za_mabhida: [(b) => {
    const c = 0xf2f2ee, o = { sx: 1.25, sz: 0.95 }, ya = (x) => 66 * (1 - (x / 86) * (x / 86));
    b.lat(0xd4d8dc, 0, 0, 0, [[52, 0], [57, 17], [51, 24], [37, 19]], 22, A, o).lat(0x8a9096, 0, 0, 0, [[37, 19], [34, 3], [0, 3]], 22, 0, o).lat(0x4f8a44, 0, 0, 0, [[26, 3.2], [0, 3.3]], 22, 0, o);
    for (let k = 0; k < 14; k++) { const x0 = -86 + k * 172 / 14, x1 = x0 + 172 / 14; b.beam(c, x0, ya(x0), 0, x1, ya(x1), 0, 3.4); }
    for (const x of [-48, -24, 0, 24, 48]) for (const s of [-1, 1]) b.beam(0xe0e4e8, x, ya(x), 0, x * 1.1, 22.5, s * 46 * Math.sqrt(1 - (x / 62) * (x / 62)), 0.35);
    for (const s of [-1, 1]) b.box(CONC, s * 86, 0, 0, 9, 3, 9);
  }],
  // Durban: ayuntamiento eduardiano, de cúpula central y torrecillas en las esquinas
  za_durban: [(b) => {
    const c = 0xdcd0b4, d = 0x7f9a90;
    b.box(c, 0, 0, 0, 76, 19, 40, A).box(0xcdbf9f, 0, 19, 0, 78, 1.4, 42).box(c, 0, 0, 21, 26, 21, 6).p4(c, 0, 21, 21, 27, 7, 0, 27, 21, 0.3, 7);
    for (let x = -10; x <= 10; x += 5) b.cyl(c, x, 2, 25, 1, 18, 10);
    b.box(0xcdbf9f, 0, 0, 25, 26, 2, 4).box(c, 0, 20.4, 0, 20, 8, 20, A).cyl(c, 0, 28.4, 0, 9, 8, 14, A).dome(d, 0, 36.4, 0, 9.4, 11, 14).cyl(c, 0, 47.2, 0, 2, 4.4, 8).dome(d, 0, 51.6, 0, 2.2, 2.4, 8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(c, sx * 34, 0, sz * 16.5, 10, 25, 9, A).cyl(c, sx * 34, 25, sz * 16.5, 3.6, 4, 10).dome(d, sx * 34, 29, sz * 16.5, 3.9, 4.6, 10);
  }],
  // Ciudad del Cabo: montaña de la Mesa, entre el pico del Diablo y la Cabeza de León
  za_mesa: [(b) => {
    const g = 0x5f7248, r = 0x8a8478, r2 = 0x777166;
    b.p4(g, 0, -3, 0, 236, 104, 0, 50, -4, 168, 42).p4(r, 0, 46, -5, 172, 46, 0, 92, -7, 164, 34);
    for (let x = -72; x <= 72; x += 18) b.p4(r2, x + (x % 4), 46, 16, 10, 12, x + (x % 4), 91, 9, 6, 6);
    b.lat(g, -122, 0, 2, [[54, -3], [30, 44], [0, 50]], 8, 0, { sz: 0.85 }).lat(r2, -122, 0, 2, [[33, 38], [14, 66], [0, 82]], 6, 0, { sz: 0.85 });
    b.lat(g, 126, 0, 8, [[44, -3], [19, 38], [0, 42]], 8).lat(r2, 126, 0, 8, [[20, 35], [13, 54], [9, 62], [0, 66]], 8);
    b.box(WHITE, 74, 92, -4, 8, 3.6, 7, W).beam(DARK, 74, 94, 0, 58, 4, 54, 0.35).box(0xc23a2e, 66, 51, 26, 2.6, 2.4, 2.6);
  }, { plaza: 0 }],
  // Ciudad del Cabo: ayuntamiento, de piedra dorada, con la torre del reloj
  za_ayuntamiento: [(b) => {
    const c = 0xd9c79c, d = 0xc4b084;
    b.box(c, 0, 0, -4, 78, 20, 34, A).box(d, 0, 20, -4, 80, 1.4, 36).box(c, 0, 0, 15, 30, 22, 6).box(d, 0, 22, 15, 31, 1.4, 7);
    for (let x = -12; x <= 12; x += 4.8) b.cyl(c, x, 7, 18.6, 0.9, 15, 10);
    b.box(d, 0, 0, 18, 30, 7, 3);
    for (const s of [-1, 1]) b.box(c, s * 34, 0, 13, 11, 24, 8, A).cyl(c, s * 34, 24, 13, 3.4, 3, 10).dome(0x8f9a94, s * 34, 27, 13, 3.6, 4, 10);
    b.box(c, 0, 21.4, 8, 12, 30, 12).box(d, 0, 51.4, 8, 13.4, 1.2, 13.4).box(c, 0, 52.6, 8, 10, 8, 10, A).cyl(c, 0, 60.6, 8, 4.4, 4, 10).dome(0x8f9a94, 0, 64.6, 8, 4.6, 5, 10).beam(GOLD, 0, 69.4, 8, 0, 73.5, 8, 0.5, 1);
    for (const k of [0, 1, 3]) { const D = DIRS[k]; b.disc(0xfff6dc, D[0] * 6.1, 44, 8 + D[2] * 6.1, 3.6, k, 1); }
  }],
  // Ciudad del Cabo: faro de Green Point, de franjas rojas y blancas en diagonal
  za_faro: [(b) => b.at(0, 0, 0, 3.4, (q) => {
    const red = 0xd0332a, h = 2.6;
    q.box(WHITE, 0, 0, 0, 5, 13, 5);
    for (let k = 0; k < 4; k++) {
      const D = DIRS[k], P = (u, y, e) => [D[0] * (2.5 + e) + D[3] * u, y, D[2] * (2.5 + e) + D[5] * u];
      for (let y = -4 + k * 2.2; y < 12; y += 4.4) { const y0 = Math.max(0, y), y1 = Math.min(13 - 0.9, y + 2.2); if (y1 - y0 > 0.6) q.hex(red, [P(-2.5, y0, 0), P(2.5, y1, 0), P(2.5, y1, 0.06), P(-2.5, y0, 0.06), P(-2.5, y0 + 0.9, 0), P(2.5, y1 + 0.9, 0), P(2.5, y1 + 0.9, 0.06), P(-2.5, y0 + 0.9, 0.06)]); }
    }
    q.box(WHITE, 0, 13, 0, 6.4, 0.5, 6.4).cyl(LIGHT, 0, 13.5, 0, 1.8, h, 10, 1).cone(red, 0, 13.5 + h, 0, 2.3, 1.6, 10).beam(GREY, 0, 15.1 + h, 0, 0, 16.6 + h, 0, 0.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.box(DARK, sx * 3, 13.5, sz * 3, 0.15, 1.1, 0.15);
    q.box(WHITE, -7, 0, -1, 9, 4, 6).p4(0xb04a32, -7, 4, -1, 9.6, 6.6, -7, 6, -1, 9.6, 0.3);
  })],
  // Graaff-Reinet: Groot Kerk, la iglesia neogótica de piedra con su aguja
  za_grootkerk: [(b) => {
    const c = 0xa39c8c, d = 0xe6e2d6;
    nave(b, c, SLATE, 0, -12, 20, 20, 50, 9);
    b.box(c, 0, 0, -12, 46, 18, 16).p4(SLATE, 0, 18, -12, 47, 17, 0, 25, -12, 47, 0.3);
    for (const s of [-1, 1]) { b.p4(c, s * 23, 18, -12, 0.6, 16, s * 23, 25, -12, 0.6, 0.3); b.pyr(d, s * 23, 18, -4, 1.8, 1.8, 8).pyr(d, s * 23, 18, -20, 1.8, 1.8, 8); }
    b.box(c, 0, 0, 16, 12, 36, 12, A).box(d, 0, 36, 16, 13, 1.2, 13);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(d, sx * 5.4, 37.2, 16 + sz * 5.4, 2.2, 2.2, 11);
    b.lat(SLATE, 0, 37.2, 16, [[5.2, 0], [0.3, 33]], 8).beam(GOLD, 0, 70, 16, 0, 73, 16, 0.4, 1); arch(b, 0x4a3a2e, 0, 0, 22.1, 4.6, 9);
    b.disc(d, 0, 26, 22.1, 2.4, 0, 1);
  }],
  // Graaff-Reinet: molino de viento de bombeo del Karoo, con su depósito de chapa
  za_molino: [(b) => b.at(0, 0, 0, 3.4, (q) => {
    const s = 0xb4bac0, w = (y) => 2.3 - 1.95 * y / 12;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.beam(s, sx * 2.3, 0, sz * 2.3, sx * 0.35, 12, sz * 0.35, 0.24);
    for (const y of [3, 6, 9]) for (const k of [-1, 1]) q.box(s, 0, y, k * w(y), w(y) * 2, 0.14, 0.14).box(s, k * w(y), y, 0, 0.14, 0.14, w(y) * 2);
    for (const y of [0, 3, 6]) for (const k of [-1, 1]) q.beam(s, -w(y), y, k * w(y), w(y + 3), y + 3, k * w(y + 3), 0.1).beam(s, k * w(y), y, -w(y), k * w(y + 3), y + 3, w(y + 3), 0.1);
    q.ring(s, 0, 12.6, 1, 2.7, 0.14, 18).ring(s, 0, 12.6, 1, 1, 0.1, 12);
    for (let j = 0; j < 18; j++) { const a = j / 18 * TAU, ca = Math.cos(a), sa = Math.sin(a); q.beam(0xd0d6dc, ca * 1, 12.6 + sa * 1, 1, ca * 2.7, 12.6 + sa * 2.7, 1.08, 0.3, 0, 0.62); }
    q.beam(s, 0, 12.6, 1.2, 0, 12.6, -3.2, 0.16).p4(0xc23a2e, 0, 11.7, -3.2, 0.12, 0.6, 0, 11.7, -5.2, 0.12, 0.1).box(0xc8ced4, 0, 11.8, -4.2, 0.1, 1.7, 2).box(s, 0, 12, 0, 0.5, 0.9, 0.5);
    q.lat(0x9aa2a8, 7.5, 0, 0, [[3.5, 0], [3.5, 2.3], [3.2, 2.3], [3.2, 2]], 14).lat(0x4a7a8a, 7.5, 0, 0, [[3.2, 2], [0, 2]], 14).beam(s, 0.3, 0.3, 0, 4.2, 2.4, 0, 0.12).box(0x8a8f96, 3, 0, 4, 4, 0.7, 1.2);
  }), { plaza: 0xb09a6a }],
};
