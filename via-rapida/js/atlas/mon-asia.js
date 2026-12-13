// Monumentos de Asia. Cada entrada: id: [(b) => { …piezas… }, opciones]. Medidas en metros, origen en el
// suelo y fachada principal mirando a +Z. Opciones: sea (va sobre el agua, en el lado del mar), plaza (color del suelo
// que lo rodea; 0 = sin plaza). Piezas y colores: ver monkit.js; ejemplos: monuments.js.
import { TAU, DIRS, STONE, SAND, WHITE, GREY, DARK, BRICK, ROOF, SLATE, COPPER, GOLD, GLASS, GLASSD, CONC, ROCK, WOOD, VERM, LIGHT, W, A, lattice, wheel, nave, tower, sphinx } from '../monkit.js';

// ───────── Piezas repetidas de este fichero ─────────
const MARBLE = 0xf2f0ea, LEAD = 0x8793a0, GILT = 0xe6b426;
// Alminar de lápiz: fuste con nb balcones y chapitel cónico (r = radio del fuste, h = altura total)
const minaret = (b, col, x, y, z, r, h, cap = col, nb = 2, n = 6) => {
  const pr = [[r * 1.35, 0], [r * 1.35, h * 0.07], [r, h * 0.1]];
  let rr = r;
  for (let k = 0; k < nb; k++) { const yy = h * (0.84 - 0.4 * (nb - k) / nb); pr.push([rr, yy], [rr * 1.65, yy + h * 0.012]); rr *= 0.86; pr.push([rr, yy + h * 0.03]); }
  pr.push([rr, h * 0.86], [rr * 1.15, h * 0.86], [0, h]);
  b.lat(col, x, y, z, pr.slice(0, -2), n).lat(cap, x, y, z, pr.slice(-3), n);
};
// Cúpula bulbosa
const onion = (b, col, x, y, z, r, h, n = 12, g = 0) => b.lat(col, x, y, z, [[r * 0.88, 0], [r * 1.06, h * 0.16], [r * 1.1, h * 0.3], [r * 0.98, h * 0.5], [r * 0.68, h * 0.72], [r * 0.3, h * 0.9], [0, h]], n, g);
// Cupulilla de pocas caras, para las que van en serie
const sdome = (b, col, x, y, z, r, h) => b.lat(col, x, y, z, [[r, 0], [r * 0.8, h * 0.6], [0, h]], 6);
// Quiosco con cúpula (chhatri)
const chhatri = (b, col, dom, x, y, z, r) => { b.lat(col, x, y, z, [[r * 0.8, 0], [r * 0.8, r * 1.2]], 6, A).cyl(col, x, y + r * 1.2, z, r * 1.2, r * 0.2, 6); b.lat(dom, x, y + r * 1.4, z, [[r * 0.9, 0], [r * 1.08, r * 0.4], [r * 0.7, r * 0.95], [0, r * 1.35]], 6); };
// Almenas en el borde de un rectángulo (w × d) y en un círculo de radio r
const crenel = (b, col, x, y, z, w, d, m = 1.6, h = 1.6, step = m * 2) => {
  for (let q = -w / 2 + m / 2; q <= w / 2; q += step) for (const s of [-1, 1]) b.box(col, x + q, y, z + s * (d / 2 - m / 2), m, h, m);
  for (let q = -d / 2 + m / 2 + step; q <= d / 2 - step; q += step) for (const s of [-1, 1]) b.box(col, x + s * (w / 2 - m / 2), y, z + q, m, h, m);
};
const rcren = (b, col, x, y, z, r, n, m = 1.4) => { for (let j = 0; j < n; j++) { const a = j / n * TAU; b.box(col, x + Math.cos(a) * r, y, z + Math.sin(a) * r, m, m, m); } };
// Vano de medio punto pintado sobre una fachada (dir: 0 = +Z, 1 = +X, 2 = −Z, 3 = −X); (x, z) es un punto de la fachada
const arc = (b, col, x, y, z, w, h, dir = 0, g = A) => {
  const D = DIRS[dir], t = 0.5;
  b.box(col, x, y, z, D[0] ? t : w, h - w / 2, D[0] ? w : t, g).disc(col, x + D[0] * (t / 2 + 0.04), y + h - w / 2, z + D[2] * (t / 2 + 0.04), w / 2, dir, g);
};
// Franjas verticales oscuras (huecos de ventanas) en las cuatro caras de un prisma de w × d centrado en (x, z)
const strips = (b, col, x, y, z, w, d, h, n) => {
  for (let k = 0; k < 4; k++) {
    const D = DIRS[k], half = (D[0] ? w : d) / 2, len = D[0] ? d : w, t = len / n * 0.42;
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * len; b.box(col, x + D[0] * half + D[3] * u, y, z + D[2] * half + D[5] * u, D[0] ? 0.4 : t, h, D[0] ? t : 0.4); }
  }
};
// Prang (torre-santuario en forma de mazorca) y chedi acampanado (anillos, campana, trono y aguja)
const prang = (b, col, x, y, z, r, h, n = 8, g = 0) => b.lat(col, x, y, z, [[r, 0], [r * 0.94, h * 0.22], [r, h * 0.24], [r * 0.84, h * 0.44], [r * 0.88, h * 0.46], [r * 0.68, h * 0.64], [r * 0.7, h * 0.66], [r * 0.46, h * 0.82], [r * 0.2, h * 0.94], [0, h]], n, g);
const chedi = (b, col, x, y, z, r, h, n = 12, g = 0) => b.lat(col, x, y, z, [[r, 0], [r, h * 0.07], [r * 0.86, h * 0.09], [r * 0.86, h * 0.15], [r * 0.72, h * 0.17], [r * 0.68, h * 0.26], [r * 0.56, h * 0.36], [r * 0.3, h * 0.44], [r * 0.24, h * 0.45],
  [r * 0.3, h * 0.46], [r * 0.3, h * 0.52], [r * 0.17, h * 0.54], [r * 0.03, h]], n, g);
// Tejado tailandés: tres faldones superpuestos con la cumbrera a lo largo de Z y remates dorados en los hastiales
const thaiRoof = (b, col, col2, x, y, z, w, d, rh) => {
  for (let k = 0; k < 3; k++) { const dd = d * (1 - k * 0.22) + 1.6; b.p4(k % 2 ? col2 : col, x, y + k * rh * 0.22, z, w * (1 - k * 0.12) + 2.4, dd, x, y + rh * (0.62 + k * 0.19), z, 0.3, dd); }
  for (const s of [-1, 1]) b.beam(GILT, x, y + rh, z + s * (d * 0.28 + 0.8), x, y + rh * 1.3, z + s * (d * 0.28 + 0.8 + rh * 0.14), 0.5, 1, 0.15);
};
// Buda sedente mirando a +Z (unos 14 m de alto a escala 1)
const buddha = (b, col, x, y, z, s, g = 0) => b.at(x, y, z, s, (q) => {
  q.box(col, 0, 0, 0, 9.6, 1.6, 7).p4(col, 0, 1.6, 0.6, 8.8, 5.4, 0, 3.8, 0.2, 7.6, 4.2, g).p4(col, 0, 3.8, -0.6, 5, 3, 0, 8.4, -0.8, 4.4, 2.4, g).box(col, 0, 8.4, -0.8, 5.6, 1, 2.6, g)
    .cyl(col, 0, 9.4, -0.7, 1.25, 2.3, 10, g).dome(col, 0, 11.7, -0.7, 1.3, 0.9, 10, g).cone(col, 0, 12.4, -0.7, 0.5, 1.5, 8, g);
  for (const sd of [-1, 1]) q.p4(col, sd * 3.3, 4.6, 0.4, 1.2, 1.6, sd * 3, 8.6, -0.8, 1.1, 1.6, g);
  q.box(col, 2.4, 3.8, 2.4, 1.4, 0.8, 1.8, g);
});

export default {
  // ───────── Turquía ─────────
  // Antalya
  tr_adriano: [(b) => {
    // puerta de Adriano: tres arcos de mármol con columnas delante, entre dos torres de sillería
    const c = 0xe8e2d2, d = 0xcfc6b0, t = 0xc8b592;
    for (const x of [-12.6, -4.2, 4.2, 12.6]) b.box(c, x, 0, 0, 2.8, 10, 8).cyl(d, x, 0, 5.4, 0.9, 10.4, 8).box(c, x, 10.4, 5, 2.6, 1.2, 3);
    for (const x of [-8.4, 0, 8.4]) for (const s of [-1, 1]) b.p4(c, x + s * 2.5, 10, 0, 0.6, 8, x + s * 1.5, 12.8, 0, 2.6, 8);
    b.box(c, 0, 12.8, 0, 28, 2.6, 8).box(d, 0, 15.4, 0, 29.6, 1, 9.4);
    b.box(t, -21.5, 0, -1, 13, 25, 13).box(d, -21.5, 25, -1, 14, 1, 14).box(t, 21.5, 0, -1, 13, 20, 13).box(STONE, 21.5, 20, -1, 11.6, 7, 11.6, A).box(d, 21.5, 27, -1, 12.6, 0.8, 12.6);
  }],
  tr_yivli: [(b) => {
    // Yivli Minare: alminar selyúcida de ladrillo con el fuste acanalado sobre una base de piedra; al lado, la mezquita de seis cúpulas
    const c = 0xb5654a, st = STONE;
    b.box(st, 0, 0, 0, 7.5, 8, 7.5).p4(st, 0, 8, 0, 7.5, 7.5, 0, 11, 0, 5.4, 5.4).lat(c, 0, 11, 0, [[2.5, 0], [2.5, 2]], 8);
    for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; b.cyl(c, Math.cos(a) * 1.9, 13, Math.sin(a) * 1.9, 0.95, 17, 8); }
    b.lat(0x3f8a9a, 0, 29.4, 0, [[2.95, 0], [2.95, 0.7]], 8).lat(st, 0, 30, 0, [[2.6, 0], [3.5, 0.8], [3.5, 2.2], [1.7, 2.2], [1.7, 7]], 8).cone(LEAD, 0, 37, 0, 1.9, 4.5, 8);
    b.box(st, -17, 0, -3, 20, 7, 14);
    for (const x of [-23, -17, -11]) for (const z of [-6.4, 0.4]) b.dome(ROOF, x, 7, z, 2.9, 2.5, 8);
  }],
  // Ankara
  tr_anitkabir: [(b) => {
    // Anıtkabir: mausoleo de travertino, un gran pórtico de pilares cuadrados sobre un podio con escalinata
    const c = 0xe2d3ac, d = 0xcdbb90;
    b.box(d, 0, 0, 0, 64, 5, 48);
    for (let k = 0; k < 4; k++) b.box(c, 0, 0, 24.8 + k * 1.6, 30, 4 - k, 1.6);
    b.box(0xa8956c, 0, 5, 0, 38, 14, 24).box(0x6a4a30, 0, 5, 12.1, 4.4, 9, 0.3);
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) b.box(c, -22.4 + k * 6.4, 5, s * 16, 2.4, 14, 2.4);
    for (let k = 1; k < 5; k++) for (const s of [-1, 1]) b.box(c, s * 22.4, 5, -16 + k * 6.4, 2.4, 14, 2.4);
    b.box(c, 0, 19, 0, 49, 3.4, 36.5).box(d, 0, 22.4, 0, 50.4, 0.8, 38);
  }],
  tr_atakule: [(b) => {
    // Atakule: fuste de hormigón y, arriba, el mirador de vidrio en forma de capullo
    b.cyl(CONC, 0, 0, 0, 17, 7, 16, W).lat(0xd9d6cc, 0, 7, 0, [[5.4, 0], [3.6, 16], [3.6, 84]], 12)
      .lat(0x8fb4c8, 0, 91, 0, [[3.6, 0], [8.5, 5], [11, 11], [11, 15], [9, 21], [5.5, 26], [2, 28.5], [0, 28.5]], 16, W).beam(0xe8ecf0, 0, 119, 0, 0, 142, 0, 1.2, 1, 0.3);
  }],
  // Nevşehir (Capadocia)
  tr_uchisar: [(b) => {
    // castillo de Uçhisar: peñón de toba horadado de cuevas y ventanas, con el caserío a sus pies
    const c = 0xdccaa6, d = 0xc9b48c, pr = [[34, -3], [27, 9], [19, 22], [13, 38], [9, 50], [5, 56], [0, 59]];
    const rad = (y) => { for (let k = 1; k < pr.length; k++) if (y <= pr[k][1]) return pr[k - 1][0] + (pr[k][0] - pr[k - 1][0]) * (y - pr[k - 1][1]) / (pr[k][1] - pr[k - 1][1]); return 0; };
    b.lat(c, 0, 0, 0, pr, 7, 0, { sx: 1.2 }).lat(d, -22, 0, 4, [[15, -3], [10, 14], [6, 30], [0, 37]], 6).lat(d, 23, 0, -3, [[13, -3], [9, 10], [5, 22], [0, 27]], 6);
    for (let k = 0; k < 18; k++) { const y = 7 + (k * 7.3) % 42, a = Math.PI / 2 + ((k * 0.618) % 1 - 0.5) * 1.9, r = rad(y) * 0.95; b.box(0x4a3c30, Math.cos(a) * r * 1.2, y, Math.sin(a) * r, 1.7, 2.3, 2.6); }
    for (const [x, z, w, h] of [[-13, 31, 8, 6], [1, 34, 10, 5], [14, 30, 7, 7], [-27, 23, 7, 5], [28, 19, 8, 6]]) b.box(0xe8dcc2, x, -1, z, w, h + 1, 7, W).box(d, x, h, z, w + 0.6, 0.5, 7.6);
    b.beam(WHITE, 0, 58, 0, 0, 66, 0, 0.4).box(0xd8362a, 2.4, 62.6, 0, 4.4, 3, 0.2);
  }, { plaza: 0 }],
  tr_chimeneas: [(b) => {
    // chimeneas de hadas de Göreme: conos de toba clara con su sombrero de roca oscura, y un globo aerostático a punto de despegar
    const c = 0xe2d2b0, cap = 0x8a7a68, G = [0xd8432a, 0xf2c230, 0xf0ece2];
    for (const [x, z, h, r] of [[-22, -4, 26, 5], [-12, 5, 19, 4], [-3, -8, 31, 5.6], [7, 2, 22, 4.4], [-31, 8, 14, 3.4]])
      b.lat(c, x, 0, z, [[r * 1.6, -2], [r, h * 0.25], [r * 0.6, h * 0.8], [r * 0.5, h]], 8).lat(cap, x, h, z, [[r * 0.5, -0.5], [r * 0.9, 0.6], [r * 0.72, h * 0.1 + 1], [0, h * 0.22 + 2]], 8);
    b.box(0x8a5a30, 26, -0.5, 6, 2.6, 2.7, 2.6);
    for (let j = 0; j < 12; j++) b.lat(G[j % 3], 26, 6, 6, [[1.3, 0], [5.5, 6], [8.6, 13], [9.2, 18], [7.6, 24], [4, 28], [0, 29.5]], 1, 0, { a0: j / 12 * TAU, a1: (j + 1) / 12 * TAU });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(DARK, 26 + sx * 1.1, 2.2, 6 + sz * 1.1, 26 + sx * 0.9, 6.2, 6 + sz * 0.9, 0.16);
  }, { plaza: 0 }],
  // Estambul
  tr_sofia: [(b) => {
    // Santa Sofía: gran cúpula rebajada sobre un cuerpo rosado con contrafuertes, semicúpulas y cuatro alminares
    const c = 0xd9a48c, d = 0xc48f78;
    b.box(c, 0, 0, 0, 60, 22, 64, A).box(c, 0, 22, 0, 40, 12, 40).box(c, 0, 0, 36, 44, 12, 8, A);
    for (const s of [-1, 1]) {
      for (const z of [-9, 9]) b.box(d, s * 26, 0, z, 10, 32, 11).p4(LEAD, s * 26, 32, z, 10.6, 11.6, s * 25, 35, z, 6, 8);
      b.dome(LEAD, 0, 22, s * 19, 13, 11, 12).dome(LEAD, s * 22, 22, 25, 5, 4.4, 10).dome(LEAD, s * 22, 22, -25, 5, 4.4, 10);
    }
    b.cyl(c, 0, 34, 0, 17, 5, 16, A).dome(LEAD, 0, 39, 0, 17.4, 12, 16).beam(GOLD, 0, 51, 0, 0, 56, 0, 0.8, 1, 0.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) minaret(b, sx < 0 && sz > 0 ? 0xc0806a : 0xe6e0d0, sx * 36, 0, sz * 37, 2.6, 62, LEAD, 1);
  }],
  tr_azul: [(b) => {
    // mezquita Azul: cascada de cúpulas y semicúpulas de plomo, seis alminares y el patio porticado delante
    const c = 0xd6d3cb, l = 0x7f93a8;
    b.box(c, 0, 0, 0, 54, 18, 54).box(c, 0, 18, 0, 38, 9, 38, A);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; b.dome(l, D[0] * 17, 18, D[2] * 17, 10.5, 11, 12); arc(b, 0x8a8a84, D[0] * 27.05, 2, D[2] * 27.05, 6, 12, k, 0); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.dome(l, sx * 21, 18, sz * 21, 5.4, 5, 8).cyl(c, sx * 13.5, 27, sz * 13.5, 3.2, 9, 6); sdome(b, l, sx * 13.5, 36, sz * 13.5, 3.4, 3.6);
      minaret(b, c, sx * 30, 0, sz * 30, 2.2, 66, l, 3);
    }
    b.cyl(c, 0, 27, 0, 12.6, 6, 16, A).dome(l, 0, 33, 0, 13, 11, 16).beam(GOLD, 0, 44, 0, 0, 49, 0, 0.7, 1, 0.3);
    for (const s of [-1, 1]) { b.box(c, s * 25, 0, 51, 5, 9, 46, A); minaret(b, c, s * 30, 0, 76, 2, 50, l, 2); for (let z = 32; z <= 70; z += 7.6) sdome(b, l, s * 25, 9, z, 2.6, 2.6); }
    b.box(c, 0, 0, 72, 54, 9, 5, A).box(c, 0, 0, 75, 12, 15, 5).dome(l, 0, 15, 75, 4, 4, 8);
  }],
  tr_galata: [(b) => {
    // torre de Gálata: cilindro de piedra con dos galerías y chapitel cónico
    const c = 0xcfc4ac;
    b.lat(c, 0, 0, 0, [[9.6, 0], [8.8, 7], [8.8, 38]], 14).lat(c, 0, 38, 0, [[8.8, 0], [9.6, 1], [9.6, 2.6], [8.3, 2.6], [8.3, 10]], 14, A)
      .lat(c, 0, 48, 0, [[8.3, 0], [9.5, 1], [9.5, 2.4], [7.2, 2.4], [7.2, 6]], 14, A).lat(SLATE, 0, 54, 0, [[8.2, 0], [5, 5], [1.2, 15.5], [0, 17]], 14).beam(GOLD, 0, 70.5, 0, 0, 75, 0, 0.6, 1, 0.2);
    for (let k = 0; k < 4; k++) b.box(0x4a4238, 0, 9 + k * 7.5, 8.75, 1.4, 2.6, 0.5);
  }],
  tr_doncella: [(b) => {
    // torre de la Doncella: islote en el Bósforo con el pabellón blanco y la torre de balcón y chapitel
    const c = 0xf0ece2;
    b.lat(ROCK, 0, 0, 0, [[27, -4], [23, 2], [0, 3]], 12, 0, { sx: 1.25 }).box(c, 2, 3, 0, 36, 8, 18, A).p4(ROOF, 2, 11, 0, 37, 19, 2, 14.5, 0, 30, 6);
    b.box(c, -6, 3, 0, 9, 26, 9).box(c, -6, 29, 0, 11.5, 1, 11.5).box(c, -6, 30, 0, 7, 6.5, 7, A).lat(LEAD, -6, 36.5, 0, [[5, 0], [3.6, 2.4], [1.6, 6], [0.5, 11], [0, 13]], 8)
      .beam(c, -6, 49, 0, -6, 58, 0, 0.4).box(0xd8362a, -3.6, 54.6, 0, 4.4, 2.8, 0.2);
  }, { sea: 1 }],

  // ───────── Emiratos Árabes ─────────
  // Abu Dabi
  ae_zayed: [(b) => {
    // gran mezquita Sheikh Zayed: mármol blanco, tres grandes cúpulas sobre la sala de oración, patio porticado y cuatro alminares
    const c = MARBLE;
    b.box(c, 0, 0, -24, 84, 15, 30, A).box(c, 0, 15, -24, 30, 5, 26);
    for (const [x, r] of [[0, 12], [-27, 8], [27, 8]]) { const y = x ? 15 : 20; b.cyl(c, x, y, -24, r * 0.92, 3, 14); onion(b, c, x, y + 3, -24, r, r * 1.5, 14); b.beam(GOLD, x, y + 3 + r * 1.5, -24, x, y + 8 + r * 1.5, -24, 0.7, 1, 0.2); }
    for (const s of [-1, 1]) {
      b.box(c, s * 39, 0, 21, 6, 10, 60, A);
      for (let z = -4; z <= 46; z += 10) sdome(b, c, s * 39, 10, z, 2.8, 3.6);
      for (const z of [-9, 51]) minaret(b, c, s * 44, 0, z, 2.3, 66, GILT, 3);
    }
    b.box(c, 0, 0, 48, 84, 10, 6, A).box(c, 0, 0, 50, 16, 16, 8); arc(b, 0x9a968a, 0, 0, 54.1, 7, 12); onion(b, c, 0, 16, 50, 5, 7, 12);
    for (const x of [-30, -20, 20, 30]) sdome(b, c, x, 10, 48, 2.8, 3.6);
  }, { plaza: 0xe4e8ea }],
  ae_capital: [(b) => {
    // Capital Gate: torre de vidrio que se va inclinando hacia un lado a medida que sube
    const off = (y) => (y < 40 ? 0 : 27 * Math.pow((y - 40) / 110, 1.5)), w = (y) => 30 + 6 * Math.sin(y / 150 * Math.PI) - 8 * y / 150;
    for (let k = 0; k < 10; k++) { const y0 = k * 15, y1 = y0 + 15; b.p4(k % 2 ? 0x8fb4cc : 0x9cc0d8, off(y0), y0, 0, w(y0), w(y0) * 0.82, off(y1), y1, 0, w(y1), w(y1) * 0.82, W); }
    b.box(0x5a6e80, off(150), 150, 0, w(150) - 2, 2, w(150) * 0.82 - 2).box(CONC, 4, 0, 0, 64, 5, 40).p4(0xdfe3e6, -15, 5, 0, 24, 36, -19, 38, 0, 2, 30);
  }],
  // Al Ain
  ae_jahili: [(b) => {
    // fuerte de Al Jahili: recinto de adobe almenado y la torre redonda de cuatro cuerpos escalonados
    const c = 0xdcc096, d = 0xc9aa7c;
    for (const s of [-1, 1]) b.box(c, s * 24, 0, 0, 3, 9, 51).box(c, 0, 0, s * 24, 51, 9, 3);
    crenel(b, c, 0, 9, 0, 51, 51, 1.5, 1.5, 4.5);
    for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { b.lat(d, sx * 24, 0, sz * 24, [[5.6, 0], [4.8, 14], [5.3, 14], [5.3, 15.6], [0, 15.6]], 12); rcren(b, d, sx * 24, 15.6, sz * 24, 4.6, 8, 1.3); }
    b.box(d, 0, 0, 24.5, 10, 12, 5).box(0x5c4a3a, 0, 0, 27.1, 4, 6.5, 0.3);
    [[11, 0], [8.4, 6.5], [5.8, 13], [3.4, 19.5]].forEach(([r, y], k) => { b.lat(c, -46, y, 8, [[r, 0], [r * 0.95, 7.5], [0, 7.5]], 14); rcren(b, c, -46, y + 7.5, 8, r * 0.88, [18, 13, 9, 5][k], 1.3); });
  }],
  ae_hafeet: [(b) => {
    // tumbas de Jebel Hafeet: túmulos de piedra en forma de colmena al pie de un peñasco de la montaña
    b.lat(0xb89a74, -6, 0, -16, [[40, -3], [33, 12], [22, 30], [12, 44], [0, 52]], 6, 0, { sx: 1.5, sz: 0.7 }).lat(0xa88a66, 28, 0, -20, [[24, -3], [16, 16], [7, 30], [0, 35]], 5);
    for (const [x, z, r] of [[-22, 12, 5.5], [-6, 18, 6.5], [10, 12, 5], [24, 20, 6], [-35, 22, 4.6]]) b.lat(0xc9b08a, x, 0, z, [[r, -1], [r, 2], [r * 0.8, r * 0.75], [r * 0.4, r * 1.2], [0, r * 1.35]], 9).box(0x4a3c30, x, 0, z + r - 0.3, 1.4, 2, 0.8);
  }, { plaza: 0 }],
  // Fuyaira
  ae_fuyaira: [(b) => {
    // fuerte de Fuyaira: torres de adobe redondas y cuadradas unidas por lienzos almenados, sobre un cerro rocoso
    const c = 0xcfa67a, d = 0xbb9068;
    b.lat(0x8a7a66, 0, 0, 0, [[40, -3], [34, 6], [27, 10.5], [0, 12]], 10, 0, { sx: 1.25 });
    b.at(0, 10, 0, 1.45, (q) => {
      q.box(c, 0, 0, 0, 30, 10, 20).box(c, -4, 10, -2, 14, 8, 12).box(0x5c4a3a, 2, 0, 10.1, 3.4, 5, 0.4);
      crenel(q, d, 0, 10, 0, 30, 20, 1.4, 1.4, 4.2); crenel(q, d, -4, 18, -2, 14, 12, 1.4, 1.4, 3.15);
      for (const [x, z, r, h] of [[-17, 7, 6, 21], [17, 8, 5.2, 16], [14, -10, 4.6, 24]]) { q.lat(c, x, -2, z, [[r * 1.12, 0], [r, h], [r * 1.1, h], [r * 1.1, h + 1.8], [0, h + 1.8]], 12); rcren(q, d, x, h - 0.2, z, r * 0.95, 8, 1.3); }
    });
  }],
  ae_bidya: [(b) => b.at(0, 0, 0, 3, (q) => {
    // mezquita de Al Bidya: pequeña sala de adobe con cuatro cúpulas escalonadas, y las atalayas en el cerro de detrás
    const c = 0xd9c7a4, d = 0xc4ae88;
    q.lat(0x8f7f6a, 4, 0, -11, [[11, -1], [8.5, 4.5], [5, 8], [0, 9]], 8, 0, { sx: 1.2 });
    for (const [x, z] of [[0, -11.5], [8.5, -10.5]]) { q.lat(d, x, 7.5, z, [[2.4, 0], [1.9, 5.6], [2.2, 5.6], [2.2, 6.3], [0, 6.3]], 10); rcren(q, d, x, 13.8, z, 1.8, 6, 0.6); }
    q.box(c, 0, 0, 0, 13, 4.2, 12).box(d, 0, 4.2, 0, 13.6, 0.5, 12.6).box(0x4a3c30, 0, 0, 6.1, 1.5, 2.6, 0.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.lat(c, sx * 3.1, 4.7, sz * 2.9, [[2.8, 0], [2.5, 1.1], [2, 1.2], [1.8, 2.1], [1.3, 2.2], [1.1, 3], [0.6, 3.1], [0.25, 4.3], [0, 4.6]], 10);
    for (const s of [-1, 1]) q.box(c, s * 9, 0, 3, 1, 1.5, 15);
    q.box(c, -5.4, 0, 10, 8.2, 1.5, 1).box(c, 5.4, 0, 10, 8.2, 1.5, 1);
  })],
  // Dubái
  ae_khalifa: [(b) => {
    // Burj Khalifa: tres alas en Y que se van retranqueando en espiral alrededor del núcleo, hasta la aguja
    const c = 0xa9c0d2, d = 0x93aec4;
    for (let w = 0; w < 3; w++) {
      const a = w / 3 * TAU + Math.PI / 2, cx = Math.cos(a), sz = Math.sin(a);
      [[7.5, 5.6, 150 - w * 9], [14, 5, 112 - w * 9], [20, 4.4, 76 - w * 9], [25.5, 3.8, 42 - w * 9]].forEach(([q, r, h], k) => b.cyl(k % 2 ? d : c, cx * q, 0, sz * q, r, h, 10, W));
    }
    b.cyl(c, 0, 0, 0, 7, 168, 12, W).lat(d, 0, 168, 0, [[5.4, 0], [5.4, 14], [3.8, 14], [3.8, 30], [2.4, 30], [2.2, 46], [1.2, 46], [0.9, 70], [0, 70]], 10, W).beam(0xe8ecf0, 0, 238, 0, 0, 252, 0, 0.9, 1, 0.2);
    b.cyl(CONC, 0, 0, 0, 34, 3, 18);
  }],
  ae_arab: [(b) => {
    // Burj Al Arab: la vela blanca tendida entre dos alas de vidrio, con el mástil y el helipuerto, en su isla artificial
    const H = 120, N = 8, wd = (y) => 6 + 36 * Math.sqrt(Math.max(0, 1 - Math.pow(y / H, 2))), dp = (y) => 26 - 15 * y / H, xr = (y) => -18 + wd(y);
    b.lat(CONC, 3, 0, 0, [[42, -4], [37, 2.4], [0, 3]], 14);
    for (let k = 0; k < N; k++) {
      const y0 = k * H / N, y1 = y0 + H / N;
      b.p4(k % 2 ? 0x76a8cc : 0x86b6d6, -18 + wd(y0) / 2, 3 + y0, 0, wd(y0), dp(y0), -18 + wd(y1) / 2, 3 + y1, 0, wd(y1), dp(y1), W);
      b.p4(WHITE, xr(y0) - 0.4, 3 + y0, 0, 2.2, dp(y0) + 1.2, xr(y1) - 0.4, 3 + y1, 0, 2.2, dp(y1) + 1.2);      // la vela: el borde curvo, de arriba abajo
    }
    for (const s of [-1, 1]) for (const [ya, yb] of [[0, 45], [45, 85]]) {      // cruces del armazón exterior en los costados
      b.beam(WHITE, -18, 3 + ya, s * (dp(ya) / 2 + 0.3), xr(yb) - 1, 3 + yb, s * (dp(yb) / 2 + 0.3), 1.3).beam(WHITE, xr(ya) - 1, 3 + ya, s * (dp(ya) / 2 + 0.3), -18, 3 + yb, s * (dp(yb) / 2 + 0.3), 1.3);
    }
    b.beam(WHITE, -18.6, 3, 0, -18.6, 160, 0, 2.8, 0, 0.6).cyl(WHITE, -28, 103, 0, 7.5, 1, 12).beam(WHITE, -19, 95, 0, -27, 103, 0, 1.6);
  }, { sea: 1 }],
  ae_futuro: [(b) => {
    // Museo del Futuro: anillo plateado con un gran vacío en el centro, sobre una colina verde
    const c = 0xc4cad2, P = (r, a, z) => [Math.cos(a) * r * 0.86, 44 + Math.sin(a) * r * 1.12, z], N = 24;
    b.lat(0x5f8a44, 0, 0, 0, [[44, -3], [35, 7], [22, 11], [0, 12]], 14).box(CONC, 0, 10, 0, 32, 3.4, 17);
    for (let j = 0; j < N; j++) {
      const a0 = j / N * TAU, a1 = (j + 1) / N * TAU;
      for (const [ri, ro, hz] of [[13, 28, 5], [14.6, 26.4, 7.2]]) b.hex(c, [P(ri, a0, -hz), P(ro, a0, -hz), P(ro, a0, hz), P(ri, a0, hz), P(ri, a1, -hz), P(ro, a1, -hz), P(ro, a1, hz), P(ri, a1, hz)], W);
    }
  }],
  ae_frame: [(b) => {
    // Dubai Frame: marco dorado de 150 m, dos torres unidas por la pasarela superior
    const c = 0xd9b24a;
    for (const s of [-1, 1]) b.box(c, s * 30, 0, 0, 9, 104, 9, W);
    b.box(c, 0, 95, 0, 69, 9, 9, W).box(0xb8963a, 0, 0, 0, 69, 6, 13).box(CONC, 0, 0, 0, 84, 2, 30);
  }],
  ae_ain: [(b) => {
    // Ain Dubai: la gran noria de la isla Bluewaters
    b.lat(CONC, 0, 0, -8, [[52, -4], [46, 2.4], [0, 3]], 14, 0, { sx: 1.3 }).at(0, 3, 0, 1, (q) => wheel(q, 58, 0xe8ecf0, 0xffe8b0));
  }, { sea: 1 }],

  // ───────── Arabia Saudí ─────────
  // Yeda
  sa_nassif: [(b) => {
    // casas de coral de Al Balad: fachadas blancas de varias alturas con miradores de celosía de madera (roshan)
    const c = 0xf0e9da;
    [[-15, 13, 26, 0x6e4a32], [0, 15, 34, 0x3f8a80], [14.5, 12, 22, 0x8a6a48]].forEach(([x, w, h, wc]) => {
      b.box(c, x, 0, 0, w, h, 14).box(0xe2d8c4, x, h, 0, w + 0.8, 1.4, 14.8).box(wc, x, 0, 7.1, 2.4, 4.4, 0.4);
      for (let y = 6; y < h - 5; y += 7) {
        b.box(wc, x, y, 7.6, w * 0.5, 4.6, 2, A).box(wc, x, y + 4.6, 7.8, w * 0.56, 0.5, 2.4);
        for (const s of [-1, 1]) b.box(wc, x + s * w * 0.39, y + 0.6, 7.1, 1.3, 3.2, 0.4);
      }
    });
  }],
  sa_bab: [(b) => {
    // Bab Makkah: puerta de la antigua muralla, dos torreones redondos almenados y tres arcos entre ellos
    const c = 0xd8c49a, d = 0xc4ae82;
    for (const s of [-1, 1]) { b.lat(c, s * 17, 0, 0, [[6.6, 0], [6, 17], [6.8, 17.6], [6.8, 20], [0, 20]], 12); rcren(b, d, s * 17, 20, 0, 5.8, 9, 1.4); }
    b.box(c, 0, 0, 0, 24, 14, 6).box(d, 0, 14, 0, 25, 1, 7); crenel(b, d, 0, 15, 0, 24, 6, 1.3, 1.4, 3.2);
    for (const k of [0, 2]) { const z = DIRS[k][2] * 3.05; arc(b, 0x5c4a3a, 0, 0, z, 6, 10.5, k); for (const s of [-1, 1]) arc(b, 0x5c4a3a, s * 7.4, 0, z, 3.6, 7.5, k); }
  }],
  sa_fuente: [(b) => {
    // fuente del Rey Fahd: el surtidor más alto del mundo, sobre una base en forma de pebetero en el mar
    b.lat(CONC, 0, 0, 0, [[20, -4], [16, 1.5], [0, 2]], 12).lat(0xd9b24a, 0, 2, 0, [[6, 0], [3, 4], [2.4, 7], [5, 10], [5.6, 12], [0, 12]], 10);
    b.lat(0xf4fbff, 0, 14, 0, [[1.4, 0], [3, 60], [5.4, 120], [4, 150], [0, 158]], 8, 1).lat(0xdcecf6, 3, 14, 0, [[12, 0], [6, 18], [0, 40]], 8, 1);
  }, { sea: 1 }],
  sa_rahma: [(b) => {
    // mezquita de Al Rahma, «la mezquita flotante»: blanca, sobre pilotes en el mar, con la cúpula turquesa y un alminar
    const c = 0xf2efe6, t = 0x4fb0b0;
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) b.cyl(CONC, sx * 13, -4, sz * 11, 1.2, 7.2, 8);
    b.box(c, 0, 3, 0, 36, 1.2, 30).box(c, 0, 4.2, 0, 28, 9, 22, A).cyl(c, 0, 13.2, 0, 8.4, 3, 12).dome(t, 0, 16.2, 0, 8.6, 7.5, 12).beam(GOLD, 0, 23.7, 0, 0, 27, 0, 0.5, 1, 0.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.dome(c, sx * 11, 13.2, sz * 8, 2.6, 2.4, 8);
    minaret(b, c, 15.5, 4.2, -12, 1.6, 35, t, 2); b.box(c, 0, 2.6, 22, 5, 1, 14);
  }, { sea: 1 }],
  // La Meca
  sa_reloj: [(b) => {
    // torres Abraj Al Bait: la torre del reloj, con sus cuatro esferas y la aguja de la media luna, entre las torres menores
    const c = 0xcdbfa2, d = 0xb8a888, g = 0x2f7a52, sh = 0x7d705c;
    b.box(d, 0, 0, 0, 104, 20, 54);
    for (let x = -44; x <= 44; x += 11) arc(b, sh, x, 2, 27.05, 6, 13);
    for (const [x, z, h] of [[-40, 10, 74], [40, 10, 74], [-26, -14, 92], [26, -14, 92]]) { b.box(c, x, 20, z, 19, h, 19).p4(d, x, 20 + h, z, 19, 19, x, 27 + h, z, 11, 11).box(c, x, 27 + h, z, 9, 5, 9).pyr(g, x, 32 + h, z, 9, 9, 7); strips(b, sh, x, 24, z, 19, 19, h - 8, 3); }
    b.box(c, 0, 20, 2, 25, 112, 25).box(d, 0, 132, 2, 29, 24, 29); strips(b, sh, 0, 26, 2, 25, 25, 100, 4);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; b.disc(g, D[0] * 14.6, 144, 2 + D[2] * 14.6, 10.6, k).disc(0xfffbe8, D[0] * 14.75, 144, 2 + D[2] * 14.75, 9.2, k, 1); }
    b.p4(c, 0, 156, 2, 27, 27, 0, 170, 2, 12, 12, A).p4(d, 0, 170, 2, 9, 9, 0, 204, 2, 1.6, 1.6).ring(GOLD, 0, 209, 2, 4.2, 1.1, 14, 1);
  }],
  sa_puerta: [(b) => {
    // puerta del Rey Abdulaziz de la Gran Mezquita: pórtico de mármol de tres arcos entre dos alminares
    const c = 0xe6e2d8, d = 0xcfcabc;
    b.box(c, 0, 0, -3, 96, 19, 14).box(d, 0, 19, -3, 97, 1.2, 15).box(c, 0, 0, 2, 34, 28, 16).box(d, 0, 28, 2, 35.4, 1.4, 17.4);
    arc(b, 0x6a6258, 0, 0, 10.05, 9, 22); for (const s of [-1, 1]) arc(b, 0x6a6258, s * 10.5, 0, 10.05, 6, 17);
    for (let x = -43; x <= 43; x += 7.8) if (Math.abs(x) > 20) for (const y of [0.6, 9.8]) arc(b, 0x8a8478, x, y, 4.05, 4.4, 7.6);
    for (const s of [-1, 1]) { minaret(b, c, s * 21.5, 0, 5, 2.7, 74, 0xbfc4b8, 2); b.ring(GOLD, s * 21.5, 76, 5, 1.5, 0.5, 10, 1); }
  }],
  // AlUla
  sa_hegra: [(b) => {
    // Qasr al Farid (Hegra): tumba nabatea tallada en un peñasco aislado de arenisca, con pilastras y almenas escalonadas
    const c = 0xd9a268, f = 0xe6b67e;
    b.lat(c, 0, 0, 0, [[19, -2], [20, 7], [18, 17], [12, 25], [0, 29]], 7, 0, { sx: 1.15, sz: 0.85, a0: 0.3, a1: 0.3 + TAU });
    b.box(f, 0, -1, 15.2, 18, 19.8, 5).box(0x7a4e30, 0, 0, 17.6, 3.2, 6, 0.5).p4(c, 0, 6.6, 17.8, 5.6, 0.6, 0, 8.8, 17.8, 0.3, 0.6);
    for (const x of [-8, -3, 3, 8]) b.box(c, x, 0, 17.9, 1.5, 14.6, 0.6);
    b.box(c, 0, 14.6, 17.9, 18.6, 1.2, 0.8).box(c, 0, 17.4, 17.9, 18.6, 0.8, 0.8);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.box(f, s * (1.15 + k * 2.25), 18.8, 15.2, 2.25, 0.95 * (k + 1), 5);
  }, { plaza: 0 }],
  sa_elefante: [(b) => {
    // roca del Elefante: mole de arenisca con el arco y la «trompa» que baja hasta el suelo
    const c = 0xd2955c, d = 0xc08450;
    b.p4(c, -9, -2, 0, 40, 24, -7, 30, 0, 34, 18).p4(d, -9, 30, 0, 34, 18, -12, 40, 0, 20, 12).p4(c, 17, 22, 0, 22, 16, 15, 38, 0, 16, 12)
      .p4(d, 26.5, -2, 0, 7, 8, 24, 24, 0, 6, 9).lat(d, -32, 0, 6, [[9, -2], [6, 8], [0, 14]], 6);
  }, { plaza: 0 }],
  // Riad
  sa_kingdom: [(b) => {
    // Kingdom Centre: torre de vidrio de planta elíptica con el gran hueco parabólico arriba y la pasarela que lo cierra
    const c = 0x9fb8cc, d = 0x86a2ba, inn = [[118, 1], [128, 8], [146, 13.5], [186, 20]];
    b.lat(c, 0, 0, 0, [[24, 0], [24, 118], [0, 118]], 16, W, { sz: 0.55 });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const [y0, i0] = inn[k], [y1, i1] = inn[k + 1]; b.p4(k % 2 ? d : c, s * (i0 + 24) / 2, y0, 0, 24 - i0, 20 - k * 3, s * (i1 + 24) / 2, y1, 0, 24 - i1, 17 - k * 3, W); }
    b.box(0xdfe6ec, 0, 184, 0, 48, 3, 9, 1).box(CONC, 0, 0, 0, 70, 6, 44);
  }],
  sa_faisaliah: [(b) => {
    // torre Al Faisaliah: cuatro vigas que se juntan en la punta y, bajo ella, la esfera de vidrio dorado
    const c = 0x9ab4c8, st = 0xd9d4c6;
    b.p4(c, 0, 0, 0, 36, 36, 0, 128, 0, 13, 13, W);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(st, sx * 19, 0, sz * 19, 0, 178, 0, 3, 0, 0.8);
    for (const y of [32, 64, 96]) { const w = 37.6 - 23 * y / 128; b.box(st, 0, y, 0, w, 1.4, w); }
    b.lat(0xe2b23a, 0, 132, 0, [[0, 0], [6, 2.4], [9, 9], [6, 15.6], [0, 18]], 12, W).beam(st, 0, 176, 0, 0, 190, 0, 1, 1, 0.3).box(CONC, 0, 0, 0, 52, 4, 52);
  }],
  sa_masmak: [(b) => {
    // fortaleza de Masmak: cuadrado de adobe con cuatro torreones cónicos, almenas y la torre de vigía
    const c = 0xcda678, d = 0xb98f62;
    b.box(c, 0, 0, 0, 50, 13, 44); crenel(b, c, 0, 13, 0, 50, 44, 1.6, 1.8, 4.4);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.lat(d, sx * 25, 0, sz * 22, [[7, 0], [5, 21], [5.6, 21.4], [5.6, 23.4], [0, 23.4]], 12); rcren(b, d, sx * 25, 23.4, sz * 22, 4.8, 8, 1.3); }
    b.box(d, 8, 13, -6, 9, 12, 9); crenel(b, d, 8, 25, -6, 9, 9, 1.3, 1.5, 2.55);
    b.box(0x5c4030, -8, 0, 22.1, 4.4, 6.5, 0.4).box(0xf0e6d0, 0, 11.2, 22.1, 37, 0.5, 0.3);
    for (let x = -16; x <= 16; x += 8) b.pyr(0x4a3828, x, 7.6, 22.1, 1.6, 0.5, 2);
  }],

  // ───────── India ─────────
  // Bombay
  in_gateway: [(b) => {
    // Puerta de la India: arco triunfal de basalto amarillo con cuatro torrecillas y dos salas laterales
    const c = 0xcfae72, d = 0xb8965e, sh = 0x5f5038;
    b.box(c, 0, 0, 0, 26, 25, 18).box(d, 0, 25, 0, 27.4, 1.2, 19.4).box(c, 0, 26.2, 0, 16, 3, 12).dome(d, 0, 29.2, 0, 6, 3.4, 12);
    for (const k of [0, 2]) arc(b, sh, 0, 0, DIRS[k][2] * 9.05, 11, 19, k);
    for (const s of [-1, 1]) {
      b.box(c, s * 21, 0, 0, 16, 16, 15).box(d, s * 21, 16, 0, 17, 1, 16);
      for (const k of [0, 2]) arc(b, sh, s * 21, 0, DIRS[k][2] * 7.55, 6, 11, k);
      for (const sz of [-1, 1]) { b.lat(c, s * 13, 0, sz * 9, [[2.6, 0], [2.6, 29], [3.2, 29.6], [3.2, 30.6], [2, 30.6], [2, 33]], 8); onion(b, d, s * 13, 33, sz * 9, 2.2, 3.6, 8); }
    }
  }],
  in_cst: [(b) => {
    // estación Chhatrapati Shivaji: gótico victoriano, cuerpo central con la cúpula nervada y alas con pabellones de chapitel
    const c = 0xcbb68c, d = 0xa89878, r = 0x7a7468;
    b.box(c, 0, 0, 0, 30, 24, 24, A).p4(c, 0, 24, 12, 16, 1.4, 0, 32, 12, 0.4, 1.4).box(c, 0, 24, -2, 15, 16, 15, A).box(d, 0, 40, -2, 16.4, 1.2, 16.4)
      .lat(c, 0, 41.2, -2, [[7, 0], [7, 5]], 8, A).lat(r, 0, 46.2, -2, [[7.4, 0], [6.8, 4.5], [4.6, 9.5], [1.6, 12.6], [0.7, 13.4], [0, 13.4]], 8).beam(c, 0, 59.6, -2, 0, 65, -2, 1.3, 0, 0.6);
    for (const s of [-1, 1]) {
      b.box(c, s * 9, 24, 9, 4, 12, 4).cone(r, s * 9, 36, 9, 2.8, 9, 8);
      b.box(c, s * 34, 0, -2, 38, 17, 18, A).p4(r, s * 34, 17, -2, 39, 19, s * 34, 22, -2, 39, 0.4);
      b.box(c, s * 55, 0, 3, 13, 23, 26).pyr(r, s * 55, 23, 3, 14, 27, 9); arc(b, 0x5f5038, s * 55, 0, 16.05, 5, 9, 0, 0); arc(b, 0x5f5038, s * 55, 12, 16.05, 4, 8, 0, 0);
      for (const x of [22, 34, 46]) b.p4(c, s * x, 17, 7.4, 6, 1, s * x, 22, 7.4, 0.3, 1);
    }
    arc(b, 0x5f5038, 0, 0, 12.05, 7, 12);
  }],
  in_haji: [(b) => {
    // dargah de Haji Ali: mausoleo blanco con su cúpula y su alminar, en un islote frente a la costa
    const c = 0xf2efe6;
    b.lat(ROCK, 0, 0, 0, [[32, -4], [27, 2], [0, 3]], 12, 0, { sx: 1.25 }).box(c, 0, 3, 0, 48, 6, 34, A).box(c, 0, 9, -2, 18, 9, 18).cyl(c, 0, 18, -2, 6.4, 2.4, 12);
    onion(b, c, 0, 20.4, -2, 7, 10.5, 12); b.beam(GOLD, 0, 30.9, -2, 0, 35, -2, 0.5, 1, 0.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) chhatri(b, c, c, sx * 7.4, 18, -2 + sz * 7.4, 1.6);
    b.box(c, 0, 3, 17.5, 9, 11, 3); arc(b, 0x7a7468, 0, 3, 19.05, 4, 8);
    minaret(b, c, 19, 9, 10, 1.9, 30, c, 2);
  }, { sea: 1 }],
  // Agra
  in_taj: [(b) => {
    // Taj Mahal: mausoleo de mármol blanco sobre su gran basamento, con la cúpula bulbosa, cuatro quioscos y cuatro alminares
    const c = MARBLE, sh = 0xa8a498;
    b.box(0xdcd8cc, 0, 0, 0, 96, 7, 96).lat(c, 0, 7, 0, [[29.2, 0], [29.2, 23], [0, 23]], 8, 0, { a0: TAU / 16, a1: TAU / 16 + TAU });
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; b.box(c, D[0] * 26.5, 7, D[2] * 26.5, D[0] ? 4 : 21, 29, D[0] ? 21 : 4); arc(b, 0xd2cdbf, D[0] * 28.55, 9, D[2] * 28.55, 13, 24, k, 0); arc(b, sh, D[0] * 28.8, 9, D[2] * 28.8, 6, 12, k, 0); }
    b.cyl(c, 0, 30, 0, 10.5, 9, 16); onion(b, c, 0, 39, 0, 11.6, 23, 16); b.beam(GOLD, 0, 62, 0, 0, 70, 0, 0.9, 1, 0.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      chhatri(b, c, c, sx * 15, 30, sz * 15, 4);
      b.lat(c, sx * 43, 7, sz * 43, [[2.9, 0], [2.6, 13], [3.6, 13.4], [3.6, 14.4], [2.5, 14.4], [2.2, 27], [3.3, 27.4], [3.3, 28.4], [2.1, 28.4], [1.9, 39], [3, 39.4], [3, 40.4], [0, 40.4]], 10);
      chhatri(b, c, c, sx * 43, 47.4, sz * 43, 2.3);
    }
  }, { plaza: 0xb8866c }],
  in_fuerte: [(b) => {
    // fuerte de Agra: murallas almenadas de arenisca roja y la puerta entre dos bastiones octogonales con quioscos
    const c = 0xb5553a, d = 0x9c4630, w = 0xf0e6d6;
    b.box(c, 0, 0, -4, 112, 15, 9); crenel(b, c, 0, 15, -4, 112, 9, 2, 2, 5.5);
    b.box(c, 0, 0, 0, 20, 24, 14).box(w, 0, 20.5, 7.1, 16, 0.8, 0.3); arc(b, w, 0, 0, 7, 9.8, 16.8, 0, 0); arc(b, 0x3c241c, 0, 0, 7.2, 8, 15);
    for (const s of [-1, 1]) {
      b.lat(c, s * 15, 0, 3, [[7.6, 0], [7, 27], [7.8, 27.6], [7.8, 29], [0, 29]], 8); chhatri(b, c, w, s * 15, 29, 3, 4.4);
      b.lat(d, s * 53, 0, 0, [[9, 0], [8, 19], [8.8, 19.6], [8.8, 21.4], [0, 21.4]], 12); rcren(b, d, s * 53, 21.4, 0, 7.8, 10, 1.6);
    }
  }],
  // Jaipur
  in_hawa: [(b) => {
    // Hawa Mahal: fachada rosa de cinco pisos en forma de corona, cuajada de miradores con cupulillas
    const c = 0xd9846a, w = 0xf4e0d0;
    [11, 9, 7, 5, 3].forEach((n, k) => {
      const y = k * 6.4, wd = n * 4.4;
      b.box(c, 0, y, 0, wd + 1.6, 6.4, 5.5 - k * 0.6).box(w, 0, y + 6.1, 0.2, wd + 2, 0.3, 5.5 - k * 0.6);
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 4.4; b.box(c, x, y + 0.9, 3 - k * 0.3, 3, 3.3, 1.6, W); sdome(b, i % 2 ? w : c, x, y + 4.2, 3 - k * 0.3, 1.9, 1.6); }
      for (const s of [-1, 1]) sdome(b, c, s * (wd / 2 + 0.2), y + 6.4, 0, 1.5, 1.7);
    });
    b.dome(c, 0, 32, 0, 3.2, 2.6, 8).beam(GOLD, 0, 34.6, 0, 0, 37.5, 0, 0.4, 1, 0.15);
  }],
  in_amber: [(b) => {
    // fuerte de Amber: palacio de arenisca amarilla escalonado sobre un cerro, con murallas, bastiones y quioscos
    const c = 0xe2c68a, d = 0xcfae72;
    b.lat(0x9a8f5c, 0, 0, 2, [[50, -3], [44, 6], [36, 11], [0, 13]], 12, 0, { sx: 1.25, sz: 0.62 });
    b.box(d, 0, 9, 6, 92, 10, 18); crenel(b, d, 0, 19, 6, 92, 18, 2, 1.8, 6.5);
    for (const [x, z, w, h, dd] of [[-30, 0, 20, 16, 15], [-9, -2, 22, 26, 16], [12, -3, 18, 20, 15], [32, 0, 20, 14, 15]]) {
      b.box(c, x, 19, z, w, h, dd, A).box(d, x, 19 + h, z, w + 1, 0.9, dd + 1);
      for (const s of [-1, 1]) chhatri(b, c, c, x + s * (w / 2 - 2.6), 19.9 + h, z + dd / 2 - 2.6, 2.4);
    }
    for (const s of [-1, 1]) b.lat(d, s * 46, 7, 13, [[7, 0], [6.4, 15], [7.2, 15.5], [7.2, 17], [0, 17]], 10);
    b.box(0xb5654a, 0, 9, 15.1, 8, 7.5, 0.4).p4(d, -30, -1, 26, 40, 5, -12, 9, 17, 14, 4);
  }],
  // Nueva Delhi
  in_puerta: [(b) => {
    // Puerta de la India: arco conmemorativo de arenisca clara, con el ático escalonado y el cuenco de la cima
    const c = 0xdcc9a2, d = 0xc9b488;
    for (const s of [-1, 1]) { b.box(c, s * 9.6, 0, 0, 10, 27, 13).box(d, s * 9.6, 0, 0, 10.8, 2.4, 13.8).p4(c, s * 4.3, 21, 0, 0.6, 13, s * 2.5, 27, 0, 4.4, 13); arc(b, 0x8a7a5e, s * 14.65, 2.4, 0, 5, 12, s > 0 ? 1 : 3); }
    b.box(c, 0, 27, 0, 29.2, 6, 13).box(d, 0, 33, 0, 31.4, 1.4, 15.2).box(c, 0, 34.4, 0, 25, 3.4, 12).box(c, 0, 37.8, 0, 19, 2.6, 10.4).box(c, 0, 40.4, 0, 12.6, 2, 8.6)
      .cyl(d, 0, 42.4, 0, 3.6, 1, 12).lat(d, 0, 43.4, 0, [[2, 0], [4, 1.4], [4, 1.8], [0, 1.8]], 12);
  }],
  in_qutub: [(b) => {
    // Qutub Minar: alminar de arenisca roja de cinco cuerpos acanalados que se van estrechando, con balcones
    const c = 0xb85c3e, d = 0xa04c32;
    [[7.2, 0, 5.7, 28], [5.3, 30, 4.4, 45], [4.1, 47, 3.4, 58], [3.1, 60, 2.7, 66], [2.5, 68, 2.1, 72]].forEach(([r0, y0, r1, y1], k) => {
      b.lat(k === 3 ? 0xe8dcc6 : c, 0, y0, 0, [[r0, 0], [r1, y1 - y0], [r1 * 1.3, y1 - y0 + 0.5], [r1 * 1.3, y1 - y0 + 2], [0, y1 - y0 + 2]], 12);
      if (k < 3) for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, cx = Math.cos(a), sz = Math.sin(a); b.beam(d, cx * r0, y0, sz * r0, cx * r1, y1, sz * r1, r0 * 0.3, 0, r1 * 0.3); }
    });
    b.cone(c, 0, 74, 0, 2.1, 2.6, 12).box(0xc9b89c, 0, 0, 0, 30, 1.6, 30);
  }],
  in_loto: [(b) => {
    // templo del Loto: veintisiete pétalos de mármol blanco en tres coronas, sobre un basamento rodeado de estanques
    const c = 0xf6f4ee, d = 0xe4e2da, P = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    // pétalo: de la base (radios r0 > r1) se abomba hasta media altura (m0 > m1, a la altura ym) y se cierra en la punta (rt, h)
    const petal = (col, a, w, r0, r1, m0, m1, ym, rt, h) => {
      const t = P(rt, a, h), q = [P(m0, a - w * 0.8, ym), P(m0, a + w * 0.8, ym), P(m1, a + w * 0.7, ym), P(m1, a - w * 0.7, ym)];
      b.hex(col, [P(r0, a - w, 2), P(r0, a + w, 2), P(r1, a + w * 0.9, 2), P(r1, a - w * 0.9, 2), ...q]).hex(col, [...q, t, t, t, t]);
    };
    b.cyl(0xd9d2c4, 0, 0, 0, 36, 2, 18);
    for (let j = 0; j < 9; j++) {
      const a = j / 9 * TAU + Math.PI / 2;
      petal(c, a, 0.33, 13.5, 8, 12.5, 8.5, 20, 2.4, 36); petal(d, a + TAU / 18, 0.33, 21, 15, 21.5, 17, 14, 15, 26); petal(c, a, 0.3, 28, 22.5, 31.5, 27, 6.5, 34, 11);
    }
  }, { plaza: 0x9fc4d4 }],

  // ───────── Tailandia ─────────
  // Chiang Mai
  th_suthep: [(b) => {
    // Wat Phra That Doi Suthep: chedi dorado con sus cuatro parasoles, y la capilla de tejados escalonados
    const g = GILT;
    b.box(0xe6e0d0, 0, 0, 0, 46, 2.4, 34);
    b.p4(g, -7, 2.4, 0, 17, 17, -7, 6, 0, 15, 15, 1).p4(g, -7, 6, 0, 14, 14, -7, 12, 0, 10.5, 10.5, 1).p4(g, -7, 12, 0, 10, 10, -7, 17, 0, 6.4, 6.4, 1)
      .lat(g, -7, 17, 0, [[3.6, 0], [3.2, 2.4], [1.9, 5.5], [1.5, 6.5], [1.9, 7], [1.9, 8], [1.1, 8.6], [0.25, 19], [0, 19]], 8, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = -7 + sx * 11, z = sz * 11; b.beam(g, x, 2.4, z, x, 13.4, z, 0.4, 1).cone(g, x, 10, z, 2.4, 1.6, 8, 1).cone(g, x, 12, z, 1.5, 1.4, 8, 1); }
    b.box(WHITE, 15, 2.4, -1, 9, 7, 22, A); thaiRoof(b, 0xb5452a, 0x2f7a4a, 15, 9.4, -1, 9, 22, 8);
  }],
  th_luang: [(b) => {
    // Wat Chedi Luang: gran chedi de ladrillo medio derruido, con escalinatas en los cuatro lados y nichos dorados
    const c = 0xa98468, d = 0x8f7058, s2 = 0xb8b0a0;
    b.p4(d, 0, 0, 0, 58, 58, 0, 5, 0, 54, 54).box(c, 0, 5, 0, 46, 9, 46).p4(d, 0, 14, 0, 46, 46, 0, 18, 0, 38, 38).box(c, 0, 18, 0, 30, 17, 30).p4(c, 0, 35, 0, 31, 31, 0, 42, 0, 21, 21).p4(d, 3, 42, -2, 18, 16, 5, 49, -4, 7, 6);
    for (let k = 0; k < 4; k++) {
      const D = DIRS[k];
      b.p4(s2, D[0] * 31, 0, D[2] * 31, D[0] ? 16 : 9, D[0] ? 9 : 16, D[0] * 17, 18, D[2] * 17, D[0] ? 2 : 9, D[0] ? 9 : 2);
      b.box(c, D[0] * 15.6, 18, D[2] * 15.6, D[0] ? 3 : 10, 13, D[0] ? 10 : 3).box(GILT, D[0] * 17.2, 21, D[2] * 17.2, D[0] ? 0.4 : 4.4, 7, D[0] ? 4.4 : 0.4, 1);
    }
  }],
  // Ayutthaya
  th_chaiwat: [(b) => {
    // Wat Chaiwatthanaram: prang central de ladrillo con cuatro menores en las esquinas, rodeado de capillas de aguja
    const c = 0xa8694c, d = 0x93583f, s = 0xb9aa98;
    b.box(s, 0, 0, 0, 84, 3, 84).p4(c, 0, 3, 0, 34, 34, 0, 9, 0, 28, 28).p4(d, 0, 9, 0, 26, 26, 0, 16, 0, 19, 19); prang(b, c, 0, 16, 0, 9, 34);
    for (let k = 0; k < 4; k++) { const D = DIRS[k]; b.p4(s, D[0] * 21, 3, D[2] * 21, D[0] ? 10 : 6, D[0] ? 6 : 10, D[0] * 12, 16, D[2] * 12, D[0] ? 1.5 : 6, D[0] ? 6 : 1.5); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.p4(d, sx * 21, 3, sz * 21, 9, 9, sx * 21, 8, sz * 21, 6.4, 6.4); prang(b, c, sx * 21, 8, sz * 21, 3.4, 15); }
    for (const [x, z] of [[-38, -38], [0, -38], [38, -38], [-38, 0], [38, 0], [-38, 38], [0, 38], [38, 38]]) b.box(c, x, 3, z, 8, 8, 8).lat(d, x, 11, z, [[4.6, 0], [3.6, 3], [3.8, 3.4], [2.4, 8], [2.6, 8.4], [0.4, 19], [0, 19]], 8);
    for (const sg of [-1, 1]) b.box(s, 0, 3, sg * 38, 68, 4, 2.4).box(s, sg * 38, 3, 0, 2.4, 4, 68);
  }],
  th_sanphet: [(b) => {
    // Wat Phra Si Sanphet: los tres grandes chedis acampanados en fila, cada uno con su pórtico
    const c = 0xc9c1b0, d = 0xa8a090;
    b.box(d, 0, 0, 0, 92, 3, 34);
    for (const x of [-29, 0, 29]) { chedi(b, c, x, 3, 0, 11, 38); b.box(c, x, 3, 11, 6, 9, 6).p4(d, x, 12, 11, 7, 7, x, 16, 11, 0.3, 7).box(DARK, x, 3, 14.1, 2.2, 5, 0.3); }
    for (const x of [-14.5, 14.5]) b.box(c, x, 3, 0, 8, 10, 8).p4(d, x, 13, 0, 8.6, 8.6, x, 18, 0, 3, 3);
  }],
  // Sukhothai
  th_mahathat: [(b) => {
    // Wat Mahathat: chedi en capullo de loto, columnas de laterita de la sala sin techo y el gran buda sedente
    const c = 0xb8a890, la = 0x8f6e56;
    b.box(la, 0, 0, -18, 40, 4, 40).p4(c, 0, 4, -18, 20, 20, 0, 12, -18, 13, 13).p4(c, 0, 12, -18, 11, 11, 0, 24, -18, 6, 6).lat(c, 0, 24, -18, [[3.2, 0], [4.4, 3], [3.4, 6.5], [1.2, 9.5], [0.4, 15], [0, 15]], 10);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) chedi(b, c, sx * 15, 4, -18 + sz * 15, 3.6, 13, 10);
    b.box(la, 0, 0, 26, 26, 1.4, 44); buddha(b, 0xdcd8cc, 0, 1.4, 10, 1.5);
    for (const s of [-1, 1]) for (let z = 20; z <= 44; z += 8) b.cyl(la, s * 10, 1.4, z, 1.2, 10, 8);
  }],
  th_sichum: [(b) => {
    // Wat Si Chum: mondop cuadrado sin techo; por la rendija de la fachada asoma el gran buda Phra Achana
    const c = 0xb0a48e, d = 0x93846c;
    b.box(d, 0, 0, 6, 38, 2, 52).box(c, 0, 2, -14, 32, 18, 4);
    for (const s of [-1, 1]) b.box(c, s * 14, 2, 0, 4, 18, 32).box(c, s * 9.4, 2, 14, 13.2, 18, 4).p4(c, s * 2.5, 11, 14, 0.6, 4, s * 1.4, 17, 14, 2.8, 4);
    b.box(c, 0, 17, 14, 5.6, 3, 4); buddha(b, 0xe6e2d6, 0, 2, -3, 1.3); b.box(GILT, 3.1, 7, 0.6, 2, 1.2, 2.6, 1);
    for (const s of [-1, 1]) for (let z = 20; z <= 29; z += 4.5) b.cyl(d, s * 8, 2, z, 1.1, 7 - (z - 20) * 0.3, 8);
  }],
  // Bangkok
  th_arun: [(b) => {
    // Wat Arun: gran prang escalonado de porcelana clara con cuatro prangs menores en las esquinas, a orillas del río
    const c = 0xe4e0d4, d = 0xc9c4b4, t = 0x9ab0a0;
    b.box(d, 0, 0, 0, 80, 3, 80).p4(c, 0, 3, 0, 46, 46, 0, 12, 0, 38, 38).box(t, 0, 12, 0, 39, 1, 39).p4(c, 0, 13, 0, 35, 35, 0, 25, 0, 26, 26).box(t, 0, 25, 0, 27, 1, 27).p4(c, 0, 26, 0, 23, 23, 0, 40, 0, 14, 14).box(t, 0, 40, 0, 15, 1, 15);
    prang(b, c, 0, 41, 0, 7.4, 40, 8); b.beam(GOLD, 0, 81, 0, 0, 88, 0, 0.7, 1, 0.2);
    for (let k = 0; k < 4; k++) {
      const D = DIRS[k];
      b.p4(d, D[0] * 26, 3, D[2] * 26, D[0] ? 12 : 5, D[0] ? 5 : 12, D[0] * 13, 40, D[2] * 13, D[0] ? 1.2 : 5, D[0] ? 5 : 1.2);
      b.box(c, D[0] * 34, 3, D[2] * 34, 7, 9, 7).pyr(t, D[0] * 34, 12, D[2] * 34, 8, 8, 7);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.p4(c, sx * 31, 3, sz * 31, 12, 12, sx * 31, 12, sz * 31, 7, 7); prang(b, c, sx * 31, 12, sz * 31, 3.6, 20, 8); }
  }],
  th_palacio: [(b) => {
    // Wat Phra Kaew, en el Gran Palacio: chedi dorado, mondop de aguja y el panteón de tejados naranjas y verdes con su prang
    const g = GILT, o = 0xd8642a, gr = 0x2f7a4a;
    b.box(0xf0ece2, 0, 0, 0, 100, 4, 36).box(0xe6e0d0, 0, 4, 0, 92, 1.2, 30);
    chedi(b, g, -32, 5.2, 0, 10, 36, 14, 1);
    b.box(0x3f7a5a, 0, 5.2, 0, 14, 11, 14, A);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(g, sx * 7.4, 5.2, sz * 7.4, 1.2, 11, 1.2, 1);
    for (let k = 0; k < 4; k++) b.p4(k % 2 ? gr : g, 0, 16.2 + k * 3, 0, 17 - k * 3.4, 17 - k * 3.4, 0, 19.2 + k * 3, 0, 13.6 - k * 3.4, 13.6 - k * 3.4, k % 2 ? 0 : 1);
    b.lat(g, 0, 28.2, 0, [[2.4, 0], [1.4, 5], [0.3, 16], [0, 16]], 8, 1);
    b.box(WHITE, 32, 5.2, 0, 12, 9, 28, A).box(WHITE, 32, 5.2, 0, 28, 9, 11, A).p4(o, 32, 14.2, 0, 30, 13.4, 32, 19.6, 0, 30, 0.3); thaiRoof(b, o, gr, 32, 14.2, 0, 12, 28, 9);
    prang(b, g, 32, 21.5, 0, 2.6, 17, 8, 1);
  }],
  th_mahanakhon: [(b) => {
    // MahaNakhon: prisma de vidrio «pixelado», con una cinta de cubos tallados que sube en espiral y la coronación dentada
    const c = 0x86a8c4, H = 176;
    b.box(c, 0, 0, 0, 30, H, 30, W).box(CONC, 0, 0, 0, 44, 6, 44);
    for (let k = 0; k < 44; k++) {
      const D = DIRS[Math.floor(k / 11) % 4], y = 20 + k * 3.5, u = -12 + (k % 11) * 2.4;
      for (const j of [0, 1]) { const q = u + j * 3.6 - 1.8, out = (k + j) % 3 === 0; b.box(out ? 0xb4d0e2 : 0x2c3644, D[0] * (15 + (out ? 0.6 : 0)) + D[3] * q, y + j * 1.7, D[2] * (15 + (out ? 0.6 : 0)) + D[5] * q, D[0] ? (out ? 2.6 : 0.7) : 3.6, 4.2, D[0] ? 3.6 : (out ? 2.6 : 0.7), out ? W : 0); }
    }
    [14, 4, 9, 0, 18, 6, 11, 2, 7].forEach((h, i) => { if (h) b.box(c, (i % 3 - 1) * 10, H, (Math.floor(i / 3) - 1) * 10, 10, h, 10, W); });
  }],
  th_columpio: [(b) => b.at(0, 0, 0, 1.25, (q) => {
    // Columpio Gigante: dos altísimos postes de teca roja unidos por un travesaño labrado, sobre una base circular
    q.cyl(0xe6e0d0, 0, 0, 0, 10, 2.2, 16);
    for (const s of [-1, 1]) { q.beam(VERM, s * 5.6, 2.2, 0, s * 3.9, 40, 0, 1.6, 0, 1.2).box(VERM, s * 5.3, 13.4, 0, 1.3, 0.8, 4); for (const z of [-1, 1]) q.beam(VERM, s * 5.9, 2.2, z * 2.6, s * 5.2, 14, z * 0.9, 0.9, 0, 0.7); }
    q.box(VERM, 0, 36.5, 0, 9.6, 1.2, 1.2).box(VERM, 0, 40, 0, 11, 1, 1.4).p4(VERM, 0, 41, 0, 9, 1.2, 0, 44, 0, 3, 1).beam(GOLD, 0, 44, 0, 0, 47, 0, 0.5, 1, 0.15);
  })],
};
