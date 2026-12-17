// Monumentos de América. Cada entrada: id: [(b) => { …piezas… }, opciones]. Medidas en metros, origen en el
// suelo y fachada principal mirando a +Z. Opciones: sea (va sobre el agua, en el lado del mar), plaza (color del suelo
// que lo rodea; 0 = sin plaza). Piezas y colores: ver monkit.js; ejemplos: monuments.js.
import { TAU, DIRS, STONE, SAND, WHITE, GREY, DARK, BRICK, ROOF, SLATE, COPPER, GOLD, GLASS, GLASSD, CONC, ROCK, WOOD, VERM, LIGHT, W, A, lattice, wheel, nave, tower, sphinx } from '../monkit.js';

// Enjutas de un arco de medio punto de luz 2·hw (eje en x, arranque a la altura y, fondo d): cierran el vano hasta y + hw
const arch = (b, col, x, y, z, hw, d, n = 4) => {
  for (let k = 0; k < n; k++) {
    const a0 = k / n * Math.PI / 2, a1 = (k + 1) / n * Math.PI / 2, x0 = hw * Math.cos(a0), x1 = hw * Math.cos(a1);
    for (const s of [-1, 1]) b.p4(col, x + s * (hw + x0) / 2, y + hw * Math.sin(a0), z, hw - x0 + 0.02, d, x + s * (hw + x1) / 2, y + hw * Math.sin(a1), z, hw - x1 + 0.02, d);
  }
};

// Vanos oscuros (campanas, ventanas) en las cuatro caras de un cuerpo de planta w × d centrado en (x, z): n por cara,
// de ancho vw y alto h, desde la altura y
const vanos = (b, x, y, z, w, d, h, vw, n = 1, col = 0x40382e) => {
  for (let k = 0; k < 4; k++) {
    const D = DIRS[k], half = (D[0] ? w : d) / 2 + 0.06, span = D[0] ? d : w;
    for (let q = 0; q < n; q++) { const o = (q - (n - 1) / 2) * span / n; b.box(col, x + D[0] * half + D[3] * o, y, z + D[2] * half + D[5] * o, D[0] ? 0.3 : vw, h, D[0] ? vw : 0.3); }
  }
};

export default {
  // ───────── México ─────────
  // Monterrey: Faro del Comercio (lámina anaranjada de 70 m con su láser verde) ante la catedral, en la Macroplaza
  mx_faro: [(b) => {
    const c = 0xe8d8b0, r = 0xb8a888;
    b.box(0xd9512c, -17, 0, 15, 12.4, 70, 3).box(0x7dffa0, -17, 67.6, 16.6, 3, 1.4, 0.4, 1);
    nave(b, c, r, 10, -8, 22, 18, 46, 6);
    b.box(c, 10, 0, 16, 26, 22, 4).p4(c, 10, 22, 16, 14, 4, 10, 28, 16, 4, 4).box(0x5c4a3a, 10, 0, 18.1, 5, 9, 0.3).disc(WHITE, 10, 17, 18.1, 2, 0, 1);
    b.box(c, 23, 0, 14, 8, 30, 8).box(r, 23, 30, 14, 9, 1, 9).box(c, 23, 31, 14, 6.4, 9, 6.4).dome(r, 23, 40, 14, 3.4, 4, 8).beam(GOLD, 23, 44, 14, 23, 48, 14, 0.5, 1);
    vanos(b, 23, 32.6, 14, 6.4, 6.4, 5.4, 2.4);
    b.box(c, -2, 0, 14, 7, 24, 7).dome(r, -2, 24, 14, 3.4, 3, 8);
    b.cyl(c, 10, 18, -22, 7, 7, 10).dome(r, 10, 25, -22, 7, 7, 10);
  }],
  // Monterrey: Horno 3 del parque Fundidora (alto horno con sus estufas, la chimenea y el plano inclinado de carga)
  mx_fundidora: [(b) => {
    const ox = 0x7a4636, st = 0x5a5e66, pl = 0xa8aeb4;
    b.lat(ox, 0, 0, 0, [[7, 0], [8.4, 12], [6, 32], [4, 42], [4, 48], [0, 48]], 12);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(st, sx * 10, 0, sz * 10, sx * 6, 56, sz * 6, 1.2);
    for (const [y, w] of [[14, 23], [32, 18], [48, 15]]) b.box(st, 0, y, 0, w, 0.9, w);
    b.box(pl, 0, 49, 0, 9, 7, 9).box(st, 0, 56, 0, 14, 0.9, 14);
    for (const s of [-1, 1]) b.beam(ox, s * 3, 56, 0, 0, 68, 0, 1.6);
    b.beam(ox, 0, 67, 0, 21, 30, -4, 2.2).lat(ox, 21, 8, -4, [[1, 0], [4.6, 6], [4.6, 18], [1.2, 23]], 10);     // bajante y colector de polvo
    for (const sz of [-1, 1]) b.beam(st, 21, 0, -4 + sz * 3.4, 21, 14, -4 + sz * 3.4, 0.8);
    b.beam(st, 18, 0, 13, 1, 54, 3, 2.6);                                                                       // plano inclinado
    for (const x of [-17, -27, -37]) b.cyl(pl, x, 0, -2, 4.4, 30, 12).dome(ox, x, 30, -2, 4.4, 4.6, 12);      // estufas
    b.lat(0x8a5240, -49, 0, -2, [[2.8, 0], [1.7, 70]], 10).box(0x9a5a44, -20, 0, 14, 44, 9, 14).p4(st, -20, 9, 14, 45, 15, -20, 14, 14, 45, 0.3);
  }],
  // Guadalajara: catedral, con sus dos torres neogóticas de azulejo amarillo
  mx_catgdl: [(b) => {
    const c = 0xd9cdb0, d = 0xc4b694, y = 0xe8c23c, bl = 0x3f6a9a;
    nave(b, c, 0xb09a80, 0, -10, 34, 20, 60, 6);
    b.box(c, 0, 0, 22, 44, 24, 6).p4(c, 0, 24, 22, 20, 6, 0, 31, 22, 6, 6).disc(WHITE, 0, 22, 25.1, 2.4, 0, 1).box(0x5c4a3a, 0, 0, 25.1, 6, 11, 0.3);
    for (const s of [-1, 1]) {
      b.box(c, s * 16, 0, 22, 11, 34, 11).box(d, s * 16, 34, 22, 12, 1.2, 12).box(c, s * 16, 35.2, 22, 9, 9, 9);
      vanos(b, s * 16, 36.8, 22, 9, 9, 6, 3); vanos(b, s * 16, 20, 22, 11, 11, 8, 2);
      b.lat(y, s * 16, 44.2, 22, [[5.2, 0], [0.4, 27]], 8).lat(bl, s * 16, 44.2, 22, [[5.4, 0], [4.9, 2.4]], 8).beam(GOLD, s * 16, 71, 22, s * 16, 75, 22, 0.5, 1);
      for (const a of [-1, 1]) for (const e of [-1, 1]) b.pyr(d, s * 16 + a * 4.6, 44.2, 22 + e * 4.6, 1.5, 1.5, 6);
    }
    b.cyl(c, 0, 20, -24, 9, 8, 12).dome(y, 0, 28, -24, 9, 9, 12).cyl(c, 0, 37, -24, 1.6, 4, 8).cone(bl, 0, 41, -24, 1.8, 3, 8);
  }],
  // Guadalajara: Arcos de Guadalajara (arco monumental doble de la avenida Vallarta)
  mx_arcos: [(b) => {
    const c = 0xe2c890, d = 0xc9aa70;
    for (const x of [-10.5, 0, 10.5]) b.box(c, x, 0, 0, 3.6, 9, 6).box(d, x, 0, 0, 4.2, 1.2, 6.6).box(d, x, 8.4, 0, 4.2, 0.6, 6.6);
    for (const x of [-5.25, 5.25]) arch(b, c, x, 9, 0, 3.45, 6);
    b.box(c, 0, 12.4, 0, 24.6, 1.8, 6).box(d, 0, 14.2, 0, 26, 0.7, 7).box(c, 0, 14.9, 0, 22, 1.6, 5.6);
    b.box(c, 0, 16.5, 0, 7, 3.2, 5).p4(c, 0, 19.7, 0, 7, 5, 0, 21.4, 0, 0.3, 5).disc(d, 0, 18.1, 2.6, 1.3, 0);
    for (const x of [-10, 10]) b.box(c, x, 16.5, 0, 1.6, 1.8, 1.6).pyr(d, x, 18.3, 0, 1.6, 1.6, 1.6);
  }],
  // Ciudad de México: Ángel de la Independencia (columna con la Victoria alada dorada)
  mx_angel: [(b) => {
    const c = 0xd4c8ac, d = 0xbfb294;
    b.box(d, 0, 0, 0, 26, 2, 26).box(c, 0, 2, 0, 20, 2, 20).box(c, 0, 4, 0, 11, 8, 11).box(d, 0, 12, 0, 12.4, 1, 12.4);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0x5a5248, sx * 7.4, 4, sz * 7.4, 2.4, 4.4, 2.4).p4(c, sx * 11.5, 2, sz * 11.5, 2, 2, sx * 11.5, 9, sz * 11.5, 0.8, 0.8);
    b.lat(c, 0, 13, 0, [[2.5, 0], [2.0, 30], [3.1, 31.5], [3.1, 33], [0, 33]], 14);
    b.box(GOLD, 0, 46, 0, 1.8, 5.4, 1.4, 1).box(GOLD, 0, 51.4, 0, 1.1, 1.3, 1.1, 1).beam(GOLD, 0.6, 50, 0.3, 3.2, 54.4, 1.4, 0.6, 1, 0.4);
    for (const s of [-1, 1]) b.beam(GOLD, s * 0.6, 50, -0.6, s * 4.2, 54.6, -2.6, 2.4, 1, 0.5);
  }],
  // Ciudad de México: palacio de Bellas Artes (mármol blanco y triple cúpula anaranjada)
  mx_bellas: [(b) => {
    const c = 0xf0ece2, d = 0xdcd6c8, o = 0xe08a2e, y = 0xe8b838, br = 0x6e5c48;
    b.box(c, 0, 0, -10, 84, 22, 56).box(d, 0, 22, -10, 86, 1.4, 58).box(c, 0, 23.4, -10, 60, 6, 40);
    b.box(c, 0, 0, 22, 34, 27, 12).p4(c, 0, 27, 22, 34, 12, 0, 33, 22, 22, 10).box(br, 0, 0, 28.1, 16, 15, 0.3).disc(br, 0, 15, 28.2, 8, 0);
    for (const s of [-1, 1]) b.box(c, s * 36, 0, 16, 14, 24, 12).box(d, s * 36, 24, 16, 15, 1.2, 13);
    for (const s of [-1, 1]) for (const q of [-1, 0, 1]) b.box(br, s * 36 + q * 4.2, 5, 22.1, 2, 13, 0.3);
    b.cyl(c, 0, 29.4, -8, 15, 6, 16).lat(o, 0, 35.4, -8, [[15, 0], [14, 6], [11, 11.5], [6.5, 15], [2.2, 16.6]], 16).lat(y, 0, 35.4, -8, [[15.2, 0], [14.7, 2.6]], 16)
      .cyl(c, 0, 52, -8, 2.2, 3, 8).box(GOLD, 0, 55, -8, 1.6, 3, 1.6, 1);
    for (const s of [-1, 1]) b.cyl(c, s * 22, 29.4, -8, 6, 2.5, 12).dome(o, s * 22, 31.9, -8, 6, 6, 12);
  }],
  // Ciudad de México: Torre Latinoamericana (rascacielos escalonado de vidrio y aluminio con antena)
  mx_latino: [(b) => {
    const g = 0x8fa9c0, al = 0xc8ccd0;
    b.box(g, 0, 0, 0, 36, 46, 32, W).box(al, 0, 46, 0, 37, 1.4, 33).box(g, 0, 47.4, 0, 27, 44, 24, W).box(al, 0, 91.4, 0, 28, 1.4, 25)
      .box(g, 0, 92.8, 0, 18, 42, 16, W).box(al, 0, 134.8, 0, 19, 1.2, 17).box(g, 0, 136, 0, 11, 9, 10, W).cyl(al, 0, 145, 0, 3, 5, 10)
      .beam(al, 0, 150, 0, 0, 182, 0, 1.6, 1, 0.4);
  }],
  // Mérida: pirámide de Kukulcán (El Castillo de Chichén Itzá, a 120 km de la ciudad): nueve cuerpos, cuatro escalinatas y el templo
  mx_kukulcan: [(b) => {
    const c = 0xbdb49e, d = 0xa69c84;
    for (let k = 0; k < 9; k++) { const w = 55 - k * 4.4; b.p4(k % 2 ? d : c, 0, k * 2.7, 0, w, w, 0, k * 2.7 + 2.7, 0, w - 2.2, w - 2.2); }
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; b.p4(0xcfc6b0, D[0] * 20, 0, D[2] * 20, D[0] ? 19 : 9, D[0] ? 9 : 19, D[0] * 9.5, 24.3, D[2] * 9.5, D[0] ? 2 : 9, D[0] ? 9 : 2); }
    b.box(c, 0, 24.3, 0, 13, 6, 13).box(d, 0, 30.3, 0, 14, 1, 14).box(0x4a4338, 0, 24.3, 6.6, 4.4, 4.2, 0.3);
    for (const s of [-1, 1]) b.box(d, s * 5.4, 0, 30.4, 1.8, 1.8, 2.6);
  }, { plaza: 0x7f9a52 }],
  // Mérida: Monumento a la Patria (hemiciclo de piedra labrada en una glorieta del paseo de Montejo)
  mx_patria: [(b) => {
    const c = 0xc9bca0, d = 0xb0a384;
    b.cyl(0x9a9484, 0, 0, 0, 30, 1.4, 20).cyl(0x6fa8b8, 0, 1.4, 10, 12, 0.3, 16);
    b.lat(c, 0, 1.4, -2, [[22, 0], [22, 11], [18.6, 11], [18.6, 0]], 20, 0, { a0: Math.PI, a1: TAU });
    b.box(c, 0, 1.4, -21, 12, 15, 6).box(d, 0, 16.4, -21, 9, 2.2, 6).box(c, 0, 18.6, -21, 5, 2.2, 5).box(0x6e6250, 0, 3, -17.9, 4.4, 9, 0.4);
    for (const s of [-1, 1]) b.box(c, s * 20.3, 1.4, -2, 5, 13, 5).box(d, s * 20.3, 14.4, -2, 6, 1, 6);
    b.beam(WHITE, 0, 1.4, 22, 0, 26, 22, 0.5);
    [0x1f7a3c, WHITE, 0xc0392b].forEach((f, k) => b.box(f, 1.4 + k * 2.2, 20.4, 22, 2.2, 4.4, 0.25));
    b.disc(0x8a6a3a, 3.6, 22.6, 22.2, 0.8, 0).disc(0x8a6a3a, 3.6, 22.6, 21.8, 0.8, 2);
  }],

  // ───────── Cuba ─────────
  // Santiago de Cuba: castillo de San Pedro de la Roca (el Morro), escalonado sobre el acantilado, con su faro
  cu_roca: [(b) => {
    const c = 0xcdb994, d = 0xb8a47e;
    b.lat(ROCK, 0, 0, 0, [[60, -4], [52, 8], [40, 16], [0, 18]], 12, 0, { sx: 1.3, sz: 0.8 });
    b.p4(c, -6, 14, -2, 70, 34, -6, 24, -2, 66, 30).p4(c, 6, 24, -6, 44, 22, 6, 33, -6, 41, 19).box(d, 6, 33, -6, 42, 0.8, 20).box(c, 14, 33.8, -8, 18, 7, 12).box(d, 14, 40.8, -8, 19, 0.7, 13);
    b.p4(c, -46, 8, 6, 26, 20, -46, 17, 6, 23, 17);
    for (const [x, y, z] of [[-39, 24, 13], [27, 24, 13], [-15, 33.8, 3.5], [27, 33.8, 3.5], [-57, 17, 14]]) b.cyl(c, x, y - 2, z, 1.5, 5, 8).dome(0xb86a4a, x, y + 3, z, 1.7, 1.6, 8);
    b.beam(WHITE, 14, 41.5, -8, 14, 53, -8, 0.5).box(0x2a4aa0, 17.4, 49.4, -8, 6, 3.3, 0.25).box(WHITE, 17.4, 50.06, -8, 6, 0.66, 0.3).box(WHITE, 17.4, 51.38, -8, 6, 0.66, 0.3).box(0xc0392b, 15.3, 49.4, -8, 1.8, 3.3, 0.36);
    b.lat(WHITE, 54, 10, -6, [[2.6, 0], [2, 22], [2.9, 22], [2.9, 24.5], [0, 26]], 10).box(LIGHT, 54, 33, -6, 2.2, 1.5, 2.2, 1);
  }, { sea: 1 }],
  // Santiago de Cuba: catedral de la Asunción, sobre su terraza, con el ángel entre las dos torres
  cu_catstgo: [(b) => {
    const c = 0xf0e0a8, d = 0x7a94a8;
    b.box(0xd9cdb4, 0, 0, 2, 60, 7, 62, A);
    b.box(c, 0, 7, -6, 40, 18, 44).p4(0xb8a888, 0, 25, -6, 41, 45, 0, 30, -6, 0.3, 45);
    b.box(c, 0, 7, 18, 22, 22, 5).p4(WHITE, 0, 29, 18, 22, 5, 0, 34, 18, 0.3, 5).box(0x5c4a3a, 0, 7, 20.6, 5, 9, 0.3).disc(WHITE, 0, 22, 20.6, 2, 0, 1);
    b.box(GOLD, 0, 33.6, 18, 1.4, 4.6, 1.2, 1);
    for (const s of [-1, 1]) {
      b.beam(GOLD, s * 0.5, 36.6, 17.6, s * 3.2, 39.8, 17, 1.5, 1, 0.4);
      b.box(c, s * 16, 7, 18, 10, 25, 10).box(WHITE, s * 16, 32, 18, 11, 1, 11).box(c, s * 16, 33, 18, 8, 9, 8).box(WHITE, s * 16, 42, 18, 9, 0.8, 9)
        .cyl(c, s * 16, 42.8, 18, 3.2, 3, 8).dome(d, s * 16, 45.8, 18, 3.4, 4.4, 8).beam(GOLD, s * 16, 50, 18, s * 16, 53.4, 18, 0.4, 1);
      vanos(b, s * 16, 34.6, 18, 8, 8, 5.6, 2.6);
    }
    b.cyl(c, 0, 25, -18, 6, 5, 10).dome(d, 0, 30, -18, 6, 6, 10);
  }],
  // Santa Clara: conjunto escultórico de la plaza de la Revolución (estatua de bronce sobre un pedestal y bloques con relieves)
  cu_che: [(b) => {
    const c = 0xcfc4ac, d = 0xb8ac92, br = 0x4a3a2a;
    b.box(d, 0, 0, 0, 78, 3, 22).box(c, 0, 3, -2, 70, 1.5, 14);
    b.box(c, -20, 4.5, -3, 8, 16, 7).box(d, -20, 20.5, -3, 8.8, 0.8, 7.8);
    b.box(br, -20, 21.3, -3, 2.6, 4.2, 1.8).box(br, -20, 25.5, -3, 3.3, 3.6, 2.1).box(br, -20, 29.1, -3, 1.4, 1.5, 1.4).box(br, -20, 30.5, -3, 1.9, 0.4, 1.9).beam(br, -18.2, 28, -2.6, -17.2, 23.2, -2, 0.9);
    for (const [x, w, h] of [[-4, 16, 12], [13, 14, 9], [28, 12, 6.5]]) b.box(c, x, 4.5, -3, w, h, 5).box(d, x, 5.5, -0.3, w - 2, h - 2, 0.5);
    b.box(c, 38, 4.5, 2, 5, 3, 5);
  }],
  // Santa Clara: glorieta del parque Vidal (templete circular de música)
  cu_glorieta: [(b) => {
    const c = 0xf2ecd8, r = 0xb04a32;
    b.cyl(0xc8bea6, 0, 0, 0, 11, 0.8, 12).cyl(0xd9d0b8, 0, 0.8, 0, 9.5, 1.6, 12).box(0xd9d0b8, 0, 0, 10.6, 5, 1.6, 3.4);
    for (let j = 0; j < 8; j++) { const a = j / 8 * TAU + TAU / 16; b.cyl(c, Math.cos(a) * 8, 2.4, Math.sin(a) * 8, 0.5, 7, 8); }
    b.lat(c, 0, 2.4, 0, [[8.2, 0], [8.2, 1.3]], 16, 0, { a0: Math.PI * 0.62, a1: Math.PI * 2.38 });
    b.cyl(c, 0, 9.4, 0, 9.4, 1.2, 12).lat(r, 0, 10.6, 0, [[9.9, 0], [8.6, 2.2], [5, 4.6], [1.2, 5.6]], 12).cyl(c, 0, 16.2, 0, 1.2, 1.4, 8).cone(r, 0, 17.6, 0, 1.5, 2.4, 8);
  }],
  // La Habana: Capitolio (pórtico con escalinata, alas rematadas en hemiciclos y cúpula con linterna dorada)
  cu_capitolio: [(b) => {
    const c = 0xe6dfcc, d = 0xcfc6b0;
    b.box(c, 0, 8, -6, 58, 17.4, 40).box(c, 0, 0, -6, 58, 8, 40).box(d, 0, 25.4, -6, 60, 1.4, 42);
    for (const s of [-1, 1]) {
      b.box(c, s * 44, 0, -6, 30, 20, 26).box(d, s * 44, 20, -6, 31, 1.2, 27);
      for (let q = 0; q < 5; q++) b.box(0x8a8272, s * (33 + q * 5.5), 5, 7.06, 2.2, 10, 0.3);
      b.lat(c, s * 59, 0, -6, [[13, 0], [13, 20], [0, 20]], 14).lat(d, s * 59, 20, -6, [[13.6, 0], [13.6, 1.2], [0, 1.2]], 14);
    }
    b.p4(d, 0, 0, 24, 44, 22, 0, 8, 18, 44, 8);
    for (let x = -18; x <= 18; x += 4.5) b.cyl(c, x, 8, 20, 1.2, 14.4, 8);
    b.box(c, 0, 22.4, 19, 42, 3, 6).box(d, 0, 25.4, 19, 43.4, 1.2, 7.4);
    b.cyl(c, 0, 26.8, -6, 13, 15, 16, A).lat(d, 0, 41.8, -6, [[13.8, 0], [13.8, 1.4], [0, 1.4]], 16)
      .lat(0xd9d0b8, 0, 43.2, -6, [[12.4, 0], [11.6, 8], [9, 15], [5, 20], [2.6, 22]], 16).cyl(c, 0, 65.2, -6, 2.6, 8, 8).dome(GOLD, 0, 73.2, -6, 2.8, 3.4, 8, 1).beam(GOLD, 0, 76.6, -6, 0, 84, -6, 0.6, 1, 0.2);
  }],
  // La Habana: castillo de los Tres Reyes del Morro, con su faro, a la entrada de la bahía
  cu_morro: [(b) => {
    const c = 0xc9b48e, d = 0xb09a74;
    b.lat(ROCK, 0, 0, 0, [[58, -4], [50, 5], [0, 7]], 12, 0, { sx: 1.35, sz: 0.75 });
    b.p4(c, 4, 5, -2, 96, 40, 4, 19, -2, 88, 34).box(d, 4, 19, -2, 89, 0.8, 35);
    b.lat(c, -48, 3, 6, [[20, 0], [16, 14], [0, 14]], 3, 0, { a0: Math.PI / 3, a1: Math.PI / 3 + TAU });
    b.box(c, 14, 19.8, -6, 44, 6, 16).box(d, 14, 25.8, -6, 45, 0.6, 17);
    for (const [x, z] of [[-39, 14], [47, 14], [47, -18]]) b.cyl(c, x, 17, z, 1.6, 5.4, 8).dome(0xb86a4a, x, 22.4, z, 1.8, 1.7, 8);
    b.lat(c, -36, 17, 2, [[4.6, 0], [3.3, 26], [4.7, 26.8], [4.7, 28.2], [0, 28.2]], 12).cyl(LIGHT, -36, 45.2, 2, 2.2, 3.4, 10, 1).cone(DARK, -36, 48.6, 2, 2.7, 2.4, 10);
  }, { sea: 1 }],
  // La Habana: memorial José Martí (torre en estrella de cinco puntas de la plaza de la Revolución, con la estatua de mármol)
  cu_marti: [(b) => {
    const c = 0xb9b6ae, d = 0xa29f96;
    b.box(d, 0, 0, 0, 70, 3, 60).box(c, 0, 3, -6, 52, 5, 38);
    for (let j = 0; j < 5; j++) {
      const a = j / 5 * TAU + Math.PI / 2, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], P = (r, w, y) => [u[0] * r + v[0] * w, y, -8 + u[1] * r + v[1] * w];
      b.hex(j % 2 ? d : c, [P(2, 4.2, 8), P(2, -4.2, 8), P(18, -0.3, 8), P(18, 0.3, 8), P(0.6, 1.5, 104), P(0.6, -1.5, 104), P(5.6, -0.1, 104), P(5.6, 0.1, 104)]);
    }
    b.lat(d, 0, 8, -8, [[6.6, 0], [2.2, 96], [0, 96]], 5, 0, { a0: Math.PI / 2 + Math.PI / 5, a1: Math.PI / 2 + Math.PI / 5 + TAU });
    b.cyl(d, 0, 104, -8, 3.4, 3, 10).beam(GREY, 0, 107, -8, 0, 116, -8, 0.6, 1, 0.2);
    b.box(WHITE, 0, 8, 17, 8, 5, 8).box(WHITE, 0, 13, 16.6, 5.4, 4, 5.6).box(WHITE, 0, 17, 16, 4.4, 5, 3.4).box(WHITE, 0, 22, 16.2, 2.4, 2.6, 2.4);
    for (const x of [-12, -7, 7, 12]) b.box(c, x, 8, 9, 1.8, 17, 1.8);
  }],
  // Trinidad: campanario del antiguo convento de San Francisco de Asís (torre amarilla de tres cuerpos)
  cu_sanfco: [(b) => {
    const c = 0xe8c860, w = 0xf4eedc, t = 0xb8603c;
    b.box(c, -22, 0, -4, 46, 12, 18).p4(t, -22, 12, -4, 47, 19, -22, 17, -4, 47, 0.3).box(w, -22, 0, 5.1, 46, 1.4, 0.3);
    for (let x = -40; x <= -6; x += 8.5) b.box(0x5c4a3a, x, 1.4, 5.1, 3, 6.6, 0.3);
    b.box(c, 8, 0, 0, 11, 20, 11).box(w, 8, 20, 0, 12.2, 1, 12.2).box(c, 8, 21, 0, 9.4, 11, 9.4).box(w, 8, 32, 0, 10.6, 1, 10.6).box(c, 8, 33, 0, 7.6, 9, 7.6).box(w, 8, 42, 0, 8.8, 0.9, 8.8)
      .cyl(c, 8, 42.9, 0, 3, 4, 8).dome(0xd9a84a, 8, 46.9, 0, 3.3, 3.6, 8).beam(GOLD, 8, 50.5, 0, 8, 54, 0, 0.4, 1);
    vanos(b, 8, 23.4, 0, 9.4, 9.4, 6.6, 3); vanos(b, 8, 34.8, 0, 7.6, 7.6, 5.6, 2.6);
    for (const a of [-1, 1]) for (const e of [-1, 1]) b.pyr(w, 8 + a * 4.2, 33, e * 4.2, 1.2, 1.2, 3.4).pyr(w, 8 + a * 3.4, 42.9, e * 3.4, 1, 1, 3);
    b.box(0x5c4a3a, 8, 0, 5.6, 4, 7.4, 0.3);
  }],
  // Trinidad: torre Manaca Iznaga (atalaya de siete pisos del valle de los Ingenios) junto a la casa hacienda
  cu_iznaga: [(b) => {
    const c = 0xd9cdb0, d = 0xb8ac90; let y = 0;
    for (let k = 0; k < 7; k++) {
      const w = 12 - k * 1.25, h = 7.4 - k * 0.45;
      if (k < 3) b.box(c, 0, y, 0, w, h, w).box(d, 0, y + h, 0, w + 1.2, 0.7, w + 1.2);
      else b.lat(c, 0, y, 0, [[w * 0.56, 0], [w * 0.56, h]], 8).lat(d, 0, y + h, 0, [[w * 0.56 + 0.6, 0], [w * 0.56 + 0.6, 0.7], [0, 0.7]], 8);
      { const sq = k < 3 ? w : w * 1.035; vanos(b, 0, y + 1.3, 0, sq, sq, h - 2.4, w * (k < 3 ? 0.36 : 0.26)); }
      y += h + 0.7;
    }
    b.cone(d, 0, y, 0, 2.4, 3, 8);
    b.box(0xe8d8a8, 22, 0, -4, 24, 7, 14).p4(0xb8603c, 22, 7, -4, 26, 16, 22, 11, -4, 26, 0.3);
  }],

  // ───────── Colombia ─────────
  // Cartagena de Indias: castillo de San Felipe de Barajas (fortaleza de baterías en talud sobre el cerro de San Lázaro)
  co_sanfelipe: [(b) => {
    const c = 0xb8a88a, d = 0xa39274;
    b.lat(0x7f8a52, 0, 0, 0, [[58, -3], [50, 4], [0, 6]], 12, 0, { sx: 1.3, sz: 0.8 });
    b.p4(c, 0, 3, 0, 116, 56, 0, 16, 0, 98, 42).p4(d, -8, 16, -2, 82, 34, -8, 26, -2, 70, 25).p4(c, -14, 26, -4, 50, 21, -14, 35, -4, 41, 15).box(d, -14, 35, -4, 42, 1, 16);
    b.p4(c, 40, 16, 5, 26, 24, 40, 23, 5, 21, 19).p4(d, 30, 3, 31, 56, 7, 4, 16, 22, 26, 3);
    for (const [x, y, z] of [[-46, 16, 19], [46, 16, 19], [-41, 26, 9.5], [25, 26, 9.5], [-33, 35, 3], [5, 35, 3], [49, 23, 13]]) b.cyl(c, x, y - 1.5, z, 1.5, 4.6, 8).dome(0xa85a3c, x, y + 3.1, z, 1.7, 1.6, 8);
    b.beam(WHITE, -14, 36, -4, -14, 50, -4, 0.5);
    [[0xf2c81e, 3.2], [0x1f4aa0, 1.6], [0xc0392b, 1.6]].reduce((y, [f, h]) => { b.box(f, -10.6, y - h, -4, 6.4, h, 0.25); return y - h; }, 49.6);
  }, { plaza: 0 }],
  // Cartagena de Indias: torre del Reloj (puerta de la ciudad amurallada, con su torre amarilla y el chapitel)
  co_reloj: [(b) => {
    const c = 0xe8c050, w = 0xf4eedc, dr = 0x4a3c30;
    b.box(c, 0, 0, 0, 58, 13, 9).box(w, 0, 13, 0, 60, 1, 10).box(c, 0, 14, 0, 15, 8, 9).box(w, 0, 22, 0, 16.4, 0.9, 10.4);
    for (const [x, ww, h] of [[0, 6, 7.4], [-13, 5, 6.4], [13, 5, 6.4]]) b.box(dr, x, 0, 4.6, ww, h, 0.3, A).disc(dr, x, h, 4.7, ww / 2, 0, A);
    for (const x of [-5.6, 5.6]) b.box(w, x, 0, 4.9, 1.4, 13, 0.8);
    b.box(c, 0, 22.9, 0, 9, 10, 9).box(w, 0, 32.9, 0, 10.4, 0.9, 10.4);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; b.disc(WHITE, D[0] * 4.6, 28, D[2] * 4.6, 2.7, k, 1); }
    b.lat(c, 0, 33.8, 0, [[3.7, 0], [3.7, 7]], 8).lat(w, 0, 40.8, 0, [[4.3, 0], [4.3, 0.8], [0, 0.8]], 8).lat(0x9aa4a8, 0, 41.6, 0, [[3.9, 0], [0.3, 13]], 8).beam(GOLD, 0, 54.4, 0, 0, 58, 0, 0.4, 1);
    vanos(b, 0, 35, 0, 6.84, 6.84, 4.6, 1.6);
    for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; b.pyr(w, Math.cos(a) * 3.9, 41.6, Math.sin(a) * 3.9, 0.9, 0.9, 3.6); }
  }],
  // Medellín: edificio Coltejer (torre rematada en aguja, como una lanzadera de telar)
  co_coltejer: [(b) => {
    const c = 0xd9d6cc, g = 0x5a6a78;
    b.box(CONC, 0, 0, 0, 56, 12, 44, W).box(c, 0, 12, 0, 34, 112, 26);
    for (const s of [-1, 1]) b.box(g, 0, 14, s * 13.1, 27, 108, 0.4, W).box(g, s * 17.1, 14, 0, 0.4, 108, 17, W);
    b.p4(c, 0, 124, 0, 34, 26, 0, 150, 0, 34, 9);
    for (const s of [-1, 1]) b.p4(c, s * 9.5, 150, 0, 15, 9, s * 3.2, 178, 0, 2.4, 2.4);
  }],
  // Medellín: palacio de la Cultura Rafael Uribe Uribe (gótico flamenco a franjas blancas y negras, con cúpula)
  co_uribe: [(b) => {
    const w = 0xe8e4da, k = 0x2e2e34;
    b.box(w, 0, 0, 0, 60, 26, 30).box(k, 0, 26, 0, 62, 1.2, 32);
    for (let y = 3; y < 26; y += 5) b.box(k, 0, y, 0, 60.5, 1.5, 30.5);
    for (let x = -27; x <= 27; x += 9) for (const z of [15, -15]) b.pyr(k, x, 27.2, z, 2, 2, 7);
    b.box(w, -18, 0, 12, 14, 34, 10).p4(k, -18, 34, 12, 15, 11, -18, 44, 12, 0.3, 11).box(k, -18, 14, 17.1, 5, 12, 0.3);
    b.cyl(w, 12, 27.2, 0, 11, 9, 12).lat(k, 12, 36.2, 0, [[11.5, 0], [10.6, 7], [7.6, 13], [3, 17], [1.8, 18]], 12).cyl(w, 12, 54.2, 0, 1.8, 5, 8).cone(k, 12, 59.2, 0, 2.1, 5, 8);
  }],
  // Bogotá: santuario de Monserrate (iglesia blanca en lo alto del cerro, con la estación del teleférico)
  co_monserrate: [(b) => {
    const w = 0xf2efe6, r = 0x9a5a44;
    b.lat(0x3f6038, 0, 0, 0, [[52, -3], [44, 14], [30, 30], [16, 38], [0, 40]], 12, 0, { sx: 1.25 });
    b.at(2, 39, -4, 1.35, (q) => {
      nave(q, w, r, 0, -4, 13, 13, 30, 5);
      q.box(w, 0, 0, 12, 15, 16, 4).p4(w, 0, 16, 12, 15, 4, 0, 21, 12, 0.3, 4).box(0x5c4a3a, 0, 0, 14.1, 3.4, 6, 0.3);
      q.box(w, 9.5, 0, 11, 6, 22, 6).box(w, 9.5, 22, 11, 4.6, 5, 4.6).pyr(r, 9.5, 27, 11, 5.2, 5.2, 5);
      vanos(q, 9.5, 23, 11, 4.6, 4.6, 3, 1.6);
    });
    b.box(CONC, -24, 30, 8, 10, 5, 8).beam(DARK, -24, 34, 12, -56, 0, 44, 0.35);
  }, { plaza: 0 }],
  // Bogotá: catedral Primada (fachada neoclásica de piedra clara con dos torres, en la plaza de Bolívar)
  co_primada: [(b) => {
    const c = 0xe0d4b4, d = 0xc8ba98, l = 0x8a9aa0;
    nave(b, c, 0xa89880, 0, -12, 42, 22, 60, 6);
    b.box(c, 0, 0, 20, 54, 24, 6).box(d, 0, 24, 20, 55.4, 1.2, 7.4).box(c, 0, 25.2, 20, 18, 8, 6).p4(d, 0, 33.2, 20, 19.4, 6.6, 0, 37.6, 20, 0.3, 6.6);
    for (const x of [-7.5, 7.5]) b.box(d, x, 0, 23.3, 1.8, 24, 1);
    for (const x of [-20, 0, 20]) b.box(0x5c4a3a, x, 0, 23.1, x ? 4 : 5.4, x ? 8 : 10.4, 0.3);
    for (const s of [-1, 1]) b.box(c, s * 20, 25.2, 20, 12, 12, 9).box(d, s * 20, 37.2, 20, 13.2, 1, 10.2).lat(c, s * 20, 38.2, 20, [[4.4, 0], [4.4, 7]], 8).dome(l, s * 20, 45.2, 20, 4.8, 5, 8).beam(GOLD, s * 20, 50, 20, s * 20, 54, 20, 0.4, 1);
    for (const s of [-1, 1]) { vanos(b, s * 20, 28, 20, 12, 9, 7, 3.4); vanos(b, s * 20, 39.4, 20, 8.1, 8.1, 4.6, 1.8); }
    b.cyl(c, 0, 22, -28, 8, 6, 12).dome(l, 0, 28, -28, 8.2, 8, 12).cyl(c, 0, 35.6, -28, 1.6, 3.4, 8);
  }],
  // Bogotá: torre Colpatria (rascacielos de nervios verticales con la coronación iluminada)
  co_colpatria: [(b) => {
    const c = 0xc9c6bc, g = 0x4a5868;
    b.box(c, 0, 0, 0, 52, 14, 40, W).box(g, 0, 14, 0, 28, 164, 28, W);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; for (let q = -3; q <= 3; q++) b.box(c, D[0] * 14.2 + D[3] * q * 4.4, 14, D[2] * 14.2 + D[5] * q * 4.4, 1.1, 166, 1.1); }
    b.box(0x9fe0ff, 0, 178, 0, 28.8, 5, 28.8, 1).box(c, 0, 183, 0, 30, 4, 30).box(g, 0, 187, 0, 14, 5, 14).beam(c, 0, 192, 0, 0, 206, 0, 1.2, 1, 0.3);
  }],
  // Cali: Cristo Rey (estatua blanca con los brazos abiertos en lo alto del cerro de los Cristales)
  co_cristorey: [(b) => {
    const w = 0xf0ece2;
    b.lat(0x5f7a44, 0, 0, 0, [[44, -3], [34, 14], [18, 24], [0, 26]], 12);
    b.box(CONC, 0, 25, 0, 12, 8, 12).box(w, 0, 33, 0, 7, 3, 7);
    b.p4(w, 0, 36, 0, 5.6, 4.2, 0, 53, 0, 4.4, 3).box(w, 0, 51, 0, 6.4, 3, 3.2).box(w, 0, 54, 0.3, 2.5, 3.2, 2.5);
    for (const s of [-1, 1]) b.beam(w, s * 2.6, 52.6, 0, s * 11.5, 53.4, 0.4, 2, 0, 1.4);
  }, { plaza: 0 }],
  // Cali: iglesia de La Ermita (neogótica, blanca y azul, con una aguja central y dos menores)
  co_ermita: [(b) => {
    const w = 0xf2f0ea, g = 0x8fb0cc;
    nave(b, w, g, 0, -10, 20, 22, 44, 9);
    b.box(w, 0, 0, 14, 28, 24, 6).box(w, 0, 0, 15, 9, 40, 9).lat(g, 0, 40, 15, [[5, 0], [4.4, 3], [0.3, 30]], 8).beam(GOLD, 0, 70, 15, 0, 74, 15, 0.5, 1);
    for (const a of [-1, 1]) for (const e of [-1, 1]) b.pyr(w, a * 4, 40, 15 + e * 4, 1.5, 1.5, 9);
    for (const s of [-1, 1]) { b.box(w, s * 11, 0, 15, 6.4, 27, 6.4).lat(g, s * 11, 27, 15, [[3.6, 0], [0.3, 17]], 8).pyr(w, s * 15, 24, 12, 1.4, 1.4, 7); }
    vanos(b, 0, 26, 15, 9, 9, 10, 2.2, 1, g); for (const s of [-1, 1]) vanos(b, s * 11, 13, 15, 6.4, 6.4, 9, 1.6, 1, g);
    b.disc(g, 0, 20, 19.6, 2.6, 0, 1).box(0x5c4a3a, 0, 0, 19.6, 4, 8, 0.3);
    for (let z = -28; z <= 4; z += 8) for (const s of [-1, 1]) b.pyr(w, s * 10, 22, z, 1.2, 1.2, 6);
  }],

  // ───────── Perú ─────────
  // Lima: catedral (dos torres con chapitel de pizarra) y, al lado, el palacio Arzobispal con sus balcones de madera
  pe_catlima: [(b) => {
    const c = 0xe6cf8a, d = 0xc9b070, s2 = 0x4a5a58, wd = 0x4a3020;
    nave(b, c, 0xb09a78, 0, -12, 40, 20, 62, 5);
    b.box(c, 0, 0, 20, 30, 24, 6).p4(c, 0, 24, 20, 20, 6, 0, 30, 20, 8, 6).box(0xbcae94, 0, 0, 23.2, 10, 20, 0.6).box(wd, 0, 0, 23.6, 4.4, 9, 0.3);
    for (const s of [-1, 1]) {
      b.box(c, s * 20, 0, 20, 12, 30, 11).box(d, s * 20, 30, 20, 13.2, 1, 12.2).box(c, s * 20, 31, 20, 9.6, 9, 9.6).box(d, s * 20, 40, 20, 10.8, 0.8, 10.8).lat(s2, s * 20, 40.8, 20, [[4.6, 0], [3.4, 4], [0.3, 13]], 8);
      vanos(b, s * 20, 32.6, 20, 9.6, 9.6, 5.6, 3);
      for (const a of [-1, 1]) for (const e of [-1, 1]) b.pyr(d, s * 20 + a * 4.6, 40.8, 20 + e * 4.6, 1.3, 1.3, 4);
    }
    b.box(0xe2c68a, -45, 0, 18, 34, 19, 12).box(d, -45, 19, 18, 35, 1, 13).box(0xbcae94, -45, 0, 24.1, 7, 12, 0.4);
    for (const x of [-56, -34]) b.box(wd, x, 8, 24.6, 10, 6.4, 2.6);
  }],
  // Lima: faro de la Marina (faro azul marino con franjas blancas en el acantilado de Miraflores)
  pe_faro: [(b) => {
    const n = 0x1f3a6a;
    b.cyl(0xd9d2c0, 0, 0, 0, 9, 1.6, 14).box(WHITE, 10, 0, -3, 8, 4.4, 7).pyr(0xb04a32, 10, 4.4, -3, 9, 8, 2.4);
    for (let k = 0; k < 5; k++) b.lat(k % 2 ? WHITE : n, 0, 1.6 + k * 4.4, 0, [[3.6 - k * 0.3, 0], [3.3 - k * 0.3, 4.4]], 12);
    b.lat(WHITE, 0, 23.6, 0, [[3.5, 0], [3.5, 0.8], [0, 0.8]], 12).cyl(LIGHT, 0, 24.4, 0, 1.7, 2.6, 10, 1).cone(n, 0, 27, 0, 2.2, 2, 10).beam(GREY, 0, 29, 0, 0, 31.5, 0, 0.25);
  }],
  // Arequipa: catedral (larguísima fachada de sillar blanco con columnas y dos torres en los extremos)
  pe_catarequipa: [(b) => {
    const w = 0xf0ece0, d = 0xd9d4c4;
    b.box(w, 0, 0, -6, 92, 20, 26).box(d, 0, 20, -6, 94, 1.4, 28).box(w, 0, 21.4, -6, 60, 5, 20);
    for (let x = -42; x <= 42; x += 7) if (Math.abs(x) > 8) b.cyl(d, x, 0, 7.8, 1.1, 20, 8);
    b.box(w, 0, 0, 7, 16, 26, 2.4).p4(w, 0, 26, 7, 16, 2.4, 0, 31, 7, 0.3, 2.4).box(0x5c4a3a, 0, 0, 8.3, 6, 12, 0.3).disc(0x5c4a3a, 0, 12, 8.4, 3, 0);
    for (const s of [-1, 1]) b.box(w, s * 37, 21.4, -2, 10, 14, 10).box(d, s * 37, 35.4, -2, 11.2, 1, 11.2).box(w, s * 37, 36.4, -2, 7.6, 9, 7.6).box(d, s * 37, 45.4, -2, 8.8, 0.8, 8.8)
      .lat(w, s * 37, 46.2, -2, [[3.8, 0], [0.3, 14]], 8).beam(GOLD, s * 37, 60, -2, s * 37, 63.4, -2, 0.4, 1);
    for (const s of [-1, 1]) { vanos(b, s * 37, 25, -2, 10, 10, 7.4, 3); vanos(b, s * 37, 38, -2, 7.6, 7.6, 5.6, 2.6); }
  }],
  // Arequipa: mirador de Yanahuara (arquería de sillar) con la iglesia de San Juan Bautista
  pe_yanahuara: [(b) => {
    const w = 0xeeeadc, d = 0xd4cfbe;
    for (let k = 0; k <= 7; k++) b.box(w, -28 + k * 8, 0, 0, 2.2, 6, 3);
    for (let k = 0; k < 7; k++) arch(b, w, -24 + k * 8, 6, 0, 2.9, 3);
    b.box(w, 0, 8.85, 0, 58.2, 1.95, 3).box(d, 0, 10.8, 0, 59.4, 0.6, 3.8);
    b.box(w, 8, 0, -24, 14, 10, 28).lat(d, 8, 10, -24, [[7, 0], [6, 3], [3.4, 5], [0, 5.6]], 12, 0, { sz: 2 }).box(w, 8, 0, -9.4, 15, 13, 1.6).box(0x5c4a3a, 8, 0, -8.5, 3.4, 6.4, 0.3);
    b.box(w, 19, 0, -12, 6.4, 15, 6.4).box(d, 19, 15, -12, 7.4, 0.7, 7.4).box(w, 19, 15.7, -12, 5, 5, 5).dome(w, 19, 20.7, -12, 2.8, 2.6, 8).beam(GOLD, 19, 23.3, -12, 19, 25.6, -12, 0.3, 1);
    vanos(b, 19, 16.6, -12, 5, 5, 3.2, 1.8);
  }],
  // Cuzco: Machu Picchu (andenes y casas de piedra en la loma, con el Huayna Picchu detrás; a 75 km de la ciudad)
  pe_machu: [(b) => {
    const r = 0x6f7a5a, g = 0x5f8a44, st = 0xa8a290, st2 = 0x8f897a;
    b.lat(r, 0, 0, 0, [[60, -3], [52, 6], [0, 8]], 12, 0, { sx: 1.25, sz: 0.85 });
    b.lat(0x4f6a48, 8, 0, -46, [[28, 0], [22, 26], [12, 50], [5, 62], [0, 66]], 9, 0, { sx: 0.9 }).lat(0x567048, -26, 0, -40, [[17, 0], [10, 24], [0, 36]], 8);
    for (let k = 0; k < 7; k++) { const w = 74 - k * 4, x = -6 + k * 1.5, y = 7 + k * 2.6, z = 24 - k * 5; b.box(st2, x, y, z, w, 2.6, 6).box(g, x, y + 2.6, z, w - 0.8, 0.25, 5.4); }
    b.box(st2, 2, 7, -19, 62, 18.2, 22).box(g, 2, 25.2, -19, 61, 0.25, 21);
    for (const [x, z, w] of [[-20, -12, 10], [-6, -14, 11], [8, -12, 10], [22, -14, 11], [-13, -25, 12], [3, -26, 11], [18, -25, 10]])
      b.box(st, x, 25.4, z, w, 5, 7).p4(st, x - w / 2 + 0.5, 30.4, z, 1, 7, x - w / 2 + 0.5, 35, z, 1, 0.3).p4(st, x + w / 2 - 0.5, 30.4, z, 1, 7, x + w / 2 - 0.5, 35, z, 1, 0.3).box(0x4a463c, x, 25.4, z + 3.55, 1.8, 3.6, 0.2);
  }, { plaza: 0 }],
  // Cuzco: catedral (ancha fachada de piedra rojiza con dos torres bajas), entre las iglesias del Triunfo y la Sagrada Familia
  pe_catcuzco: [(b) => {
    const c = 0xa87a62, d = 0x8f6650, r = 0x9a5238, dr = 0x4a3428;
    b.box(0x9a9488, 0, 0, 14, 90, 1.6, 44);
    b.box(c, 0, 1.6, -8, 46, 19, 50).p4(r, 0, 20.6, -8, 47, 51, 0, 24.6, -8, 30, 40);
    b.box(c, 0, 1.6, 18, 20, 25, 3).p4(c, 0, 26.6, 18, 20, 3, 0, 31.6, 18, 6, 3).box(d, 0, 1.6, 19.7, 11, 21, 0.5).box(dr, 0, 1.6, 20, 5, 10, 0.3);
    for (const s of [-1, 1]) {
      b.box(c, s * 20, 1.6, 16, 14, 24, 12).box(d, s * 20, 25.6, 16, 15.2, 1, 13.2).box(c, s * 20, 26.6, 16, 11.4, 8, 10).box(d, s * 20, 34.6, 16, 12.6, 0.8, 11.2).dome(c, s * 20, 35.4, 16, 4.6, 4, 8);
      vanos(b, s * 20, 28, 16, 11.4, 10, 5.2, 2.4, 2, dr);
      for (const a of [-1, 1]) for (const e of [-1, 1]) b.pyr(d, s * 20 + a * 5.2, 35.4, 16 + e * 4.4, 1.5, 1.5, 4);
      b.box(c, s * 36, 1.6, 8, 18, s > 0 ? 15 : 14, 32).box(dr, s * 36, 1.6, 24.1, 4, 7.4, 0.3);
    }
    b.cyl(c, 36, 16.6, 2, 6, 2.4, 10).dome(d, 36, 19, 2, 6, 5, 10).p4(r, -36, 15.6, 8, 19, 33, -36, 20, 8, 0.3, 33);
  }],
  // Cuzco: Sacsayhuamán (tres murallas en zigzag de piedras ciclópeas sobre la ciudad)
  pe_sacsay: [(b) => {
    const c = 0x9a968a, d = 0x86827a, g = 0x7f9a4e;
    for (let k = 0; k < 3; k++) {
      const y = k * 6, z = -k * 11, n = 6 - k, w = 72 - k * 11, col = k % 2 ? d : c;
      b.box(col, 0, y, z - 12, w, 6, 20).box(g, 0, y + 6, z - 12, w, 0.3, 20);
      for (let j = 0; j < n; j++) { const x = (j - (n - 1) / 2) * 11.5; b.lat(col, x, y, z - 2, [[8.1, 0], [7.9, 6], [0, 6]], 4).lat(g, x, y + 6, z - 2, [[7.5, 0], [7.5, 0.3], [0, 0.3]], 4); }
    }
    b.box(c, 0, 18.3, -36, 26, 3.4, 8);
  }, { plaza: 0x7f9a4e }],
  // Puno: chullpas de Sillustani (torres funerarias de piedra, más anchas arriba que abajo, a orillas del lago Umayo)
  pe_sillustani: [(b) => {
    const c = 0xa89a80, d = 0x8f8068;
    b.lat(0xa8985a, 0, 0, 0, [[27, -3], [21, 2.4], [0, 4]], 12, 0, { sx: 1.3 });
    b.at(0, 3.4, 0, 1.6, (q) => {
      q.lat(c, -6, 0, 0, [[3.8, 0], [4.6, 11], [4.8, 12], [4.2, 12.6], [0, 13.2]], 12).lat(d, -6, 0, 0, [[3.95, 0], [4, 1.4]], 12).box(0x4a463c, -6, 0, 3.8, 1, 1.2, 0.3);
      q.lat(c, 5.5, 0, -4, [[3, 0], [3.6, 8], [0, 8.6]], 12).lat(d, 13, 0, 3, [[3.2, 0], [3.5, 4.4], [2.7, 4.4], [2.6, 0]], 12, 0, { a0: 0.6, a1: 0.6 + TAU * 0.7 });
      for (const [x, z, k] of [[1, 6, 1.4], [-13, 5, 1], [9, 8, 0.9], [-15, -5, 1.5]]) q.box(d, x, 0, z, 2 * k, 1.1 * k, 1.6 * k);
    });
  }, { plaza: 0 }],
  // Puno: isla flotante de los uros en el lago Titicaca (chozas y mirador de totora, y una balsa con proas en cabeza de puma)
  pe_uros: [(b) => {
    const t = 0xd9c070, t2 = 0xc0a458, t3 = 0xa88844;
    b.cyl(t2, 0, -1, 0, 30, 2.2, 18).cyl(t, 0, 1.2, 0, 28, 0.3, 18);
    for (const [x, z, s] of [[-15, -6, 1], [-3, -13, 1.2], [12, -9, 1], [17, 5, 0.9]]) b.at(x, 1.4, z, s, (q) => q.box(t2, 0, 0, 0, 7, 3.4, 5.4).p4(t3, 0, 3.4, 0, 8, 6.4, 0, 6.8, 0, 8, 0.3).box(0x4a3c28, 0, 0, 2.75, 1.4, 2.4, 0.2));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(WOOD, -5 + sx * 2.4, 1.4, 7 + sz * 2.4, -5 + sx * 1.7, 11, 7 + sz * 1.7, 0.45);
    b.box(t2, -5, 11, 7, 5.4, 0.5, 5.4).box(t2, -5, 11.5, 7, 5, 1, 5).cone(t3, -5, 14.4, 7, 3.9, 2.8, 8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(WOOD, -5 + sx * 2.2, 11.5, 7 + sz * 2.2, -5 + sx * 2.2, 14.4, 7 + sz * 2.2, 0.3);
    b.at(22, 0, 24, 1, (q) => {
      for (const s of [-1, 1]) q.beam(t, -9, 0.6, s * 1.2, 9, 0.6, s * 1.2, 2.3).beam(t, 9, 0.6, s * 1.2, 12.6, 5.6, s * 1.2, 2.1, 0, 1).box(t3, 13, 5.6, s * 1.2, 1.8, 1.5, 1.7).beam(t, -9, 0.6, s * 1.2, -12, 4.2, s * 1.2, 2.1, 0, 0.8);
      q.box(t2, 0, 1.7, 0, 7, 0.4, 4.6).box(t3, 0, 3.9, 0, 6, 0.4, 4);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.beam(WOOD, sx * 2.7, 2, sz * 1.8, sx * 2.7, 3.9, sz * 1.8, 0.25);
    });
  }, { sea: 1 }],
};
