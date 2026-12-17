// Monumentos de Asia (segunda parte). Cada entrada: id: [(b) => { …piezas… }, opciones]. Medidas en metros, origen en el
// suelo y fachada principal mirando a +Z. Opciones: sea (va sobre el agua, en el lado del mar), plaza (color del suelo
// que lo rodea; 0 = sin plaza). Piezas y colores: ver monkit.js; ejemplos: monuments.js.
import { TAU, DIRS, STONE, SAND, WHITE, GREY, DARK, BRICK, ROOF, SLATE, COPPER, GOLD, GLASS, GLASSD, CONC, ROCK, WOOD, VERM, LIGHT, W, A, lattice, wheel, nave, tower, sphinx } from '../monkit.js';

// ───────── Piezas repetidas ─────────
// Peñón de caliza (karst): pared gris casi vertical y copa cubierta de vegetación
const karst = (b, x, z, r, h, sx = 1, sz = 1) => {
  b.lat(0x8c8f86, x, 0, z, [[r * 1.08, -4], [r, 1], [r * 0.93, h * 0.42], [r * 0.8, h * 0.66]], 9, 0, { sx, sz });
  b.lat(0x3f6a36, x, 0, z, [[r * 0.95, h * 0.4], [r * 0.82, h * 0.68], [r * 0.52, h * 0.92], [0, h]], 9, 0, { sx, sz });
};
// Esfera de radio r con el centro a la altura y
const ball = (b, col, x, y, z, r, n = 12, g = 0) => { const pr = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; pr.push([r * Math.sin(a), r - r * Math.cos(a)]); } return b.lat(col, x, y - r, z, pr, n, g); };
// Tejado oriental con el alero volado sobre un cuerpo de w × d: vuelo o, alto h y cumbrera de rw × rd
const eave = (b, col, x, y, z, w, d, o, h, rw = 0.3, rd = 0.3) => b.p4(col, x, y, z, w + o * 2, d + o * 2, x, y + h * 0.4, z, w * 0.86, d * 0.86).p4(col, x, y + h * 0.4, z, w * 0.86, d * 0.86, x, y + h, z, rw, rd);
// Pagoda de planta poligonal: n pisos de radio r (cada uno k más estrecho) y alto hh, con su alero. Devuelve la altura final
const pagoda = (b, x, y, z, n, r, hh, col, roof, sides = 8, g = 0, k = 0.07) => {
  for (let i = 0; i < n; i++, y += hh) { const q = r * (1 - i * k); b.lat(col, x, y, z, [[q, 0], [q * 0.97, hh * 0.72]], sides, g).lat(roof, x, y + hh * 0.72, z, [[q * 0.9, 0], [q * 1.42, 0], [q * 0.82, hh * 0.28], [0, hh * 0.28]], sides); }
  return y;
};
// Meru balinés: santuario de n tejados superpuestos de palma negra
const meru = (b, x, y, z, n, w) => {
  b.box(0x8f8676, x, y, z, w, w * 0.5, w).box(0xb0603c, x, y + w * 0.5, z, w * 0.62, w * 0.7, w * 0.62);
  let yy = y + w * 1.2;
  for (let i = 0; i < n; i++, yy += w * 0.5) { const q = w * (1.7 - i / n); b.p4(0x2e2a26, x, yy, z, q, q, x, yy + w * 0.36, z, q * 0.4, q * 0.4); }
  b.beam(0x2e2a26, x, yy - w * 0.14, z, x, yy + w * 0.5, z, w * 0.12);
};
// Rampa o escalinata de ancho w: sube de z1 (suelo) a z0 (altura h)
const ramp = (b, col, x, w, z0, z1, h, y = 0) => b.hex(col, [[x - w / 2, y, z0], [x + w / 2, y, z0], [x + w / 2, y, z1], [x - w / 2, y, z1], [x - w / 2, y + h, z0], [x + w / 2, y + h, z0], [x + w / 2, y + 0.3, z1], [x - w / 2, y + 0.3, z1]]);

export default {
  // ───────── Vietnam ─────────
  // Ha Long
  vn_baitho: [(b) => {
    // monte Bài Thơ: el macizo de caliza del centro de la ciudad, con la bandera en la cima, y a su pie la puerta de tres vanos de la pagoda Long Tiên
    karst(b, -4, -10, 32, 78, 1.3); karst(b, -42, -4, 23, 50, 1.1, 1.2); karst(b, 36, -6, 25, 58, 1.2); karst(b, 12, 6, 18, 34, 1.4);
    b.beam(WHITE, -4, 77, -10, -4, 90, -10, 0.6).box(0xd0342a, -0.8, 84.6, -10, 6, 4, 0.3);
    const y = 0xe2b84a, r = 0x8a3a2a;
    for (const [x, w, h] of [[0, 10, 12], [-11, 7, 8], [11, 7, 8]]) { b.box(y, x, 0, 36, w, h, 5).box(0x4a2a20, x, 0, 38.4, w * 0.5, h * 0.62, 0.3, A); eave(b, r, x, h, 36, w, 5, 1.6, 3.4, w * 0.5); }
    b.box(y, 0, 15, 36, 6, 3.4, 4); eave(b, r, 0, 18.4, 36, 6, 4, 1.4, 3, 3);
  }, { plaza: 0 }],
  vn_halong: [(b) => {
    // islotes de caliza de la bahía, cubiertos de vegetación, y un junco de velas ocres
    karst(b, -38, -8, 20, 48, 1.25); karst(b, 2, -26, 15, 66); karst(b, 34, -2, 18, 40, 1, 1.3); karst(b, 64, -18, 12, 30); karst(b, -72, 6, 12, 24, 1.3);
    b.p4(0x4a3424, 0, -1, 34, 20, 5, 0, 3.4, 34, 26, 6.4).box(0x6a4a30, -8, 3.4, 34, 8, 3, 5.4).box(0x5a3a28, 9, 3.4, 34, 5, 1.6, 5);
    for (const [x, w, h] of [[-9, 6, 12], [0, 9, 17], [9, 7, 13]]) b.beam(0x3a2a20, x, 3, 34, x, 7.5 + h, 34, 0.4).p4(0xb8562c, x + 0.6, 6, 34, w, 0.4, x + 0.6, 6 + h, 34, w * 0.55, 0.4);
    // islote Trống Mái (el Gallo y la Gallina): dos peñascos que se miran, más estrechos por abajo que por arriba
    b.at(52, 0, 30, 1.3, (q) => {
      const r = 0x8a8a80, d = 0x74766c, g = 0x4a7438;
      q.lat(d, 0, 0, 0, [[15, -4], [12, 0.6], [0, 1.4]], 9, 0, { sx: 1.4 });
      q.p4(r, -7.5, 0, 0, 5, 5.5, -7, 6, 0, 8, 7).p4(r, -7, 6, 0, 8, 7, -4.6, 15, 0, 10.5, 7.5).p4(d, -4.6, 15, 0, 10.5, 7.5, -2.6, 21, 0, 5, 4.6).p4(g, -3.4, 20, 0, 5, 4, -3, 23, 0, 1.6, 1.6);
      q.p4(r, 7.5, 0, 1, 4.6, 5, 7.6, 5, 1, 7.6, 6.4).p4(d, 7.6, 5, 1, 7.6, 6.4, 5.6, 13, 1, 9, 6.6).p4(r, 5.6, 13, 1, 9, 6.6, 3.6, 17.5, 1, 4, 4).p4(g, 5, 16.5, 1, 4.6, 3.6, 4.6, 19, 1, 1.4, 1.4);
    });
  }, { sea: 1 }],
  vn_baichay: [(b) => {
    // puente de Bãi Cháy: atirantado de un solo plano de cables, con dos torres esbeltas, entre dos peñones de caliza de la boca de la bahía
    const c = 0xdcdad2, t = 0xc8c6be, k = 0xf0f0ec;
    karst(b, -76, -3, 16, 40, 1, 1.3); karst(b, 78, 2, 17, 48, 1, 1.2);
    b.box(c, 0, 20, 0, 140, 2.4, 9).box(0xa8a6a0, 0, 22.4, 4.2, 140, 0.9, 0.3).box(0xa8a6a0, 0, 22.4, -4.2, 140, 0.9, 0.3);
    for (const s of [-1, 1]) {
      b.p4(t, s * 30, -3, 0, 6, 7, s * 30, 20, 0, 4.4, 5).p4(t, s * 30, 22.4, 0, 3, 3, s * 30, 62, 0, 1.6, 1.6).box(t, s * 54, -3, 0, 3, 23, 6);
      for (let j = 1; j <= 7; j++) for (const e of [-1, 1]) b.beam(k, s * 30, 60 - j * 3.6, 0, s * 30 + e * j * 4.1, 22.6, 0, 0.36);
    }
  }, { plaza: 0x3f7a70 }],
  // Hanói
  vn_mausoleo: [(b) => {
    // mausoleo de Ho Chi Minh: cubo de granito gris con columnata cuadrada sobre gradas, friso granate y cubierta escalonada, entre dos tribunas
    const c = 0x9a9892, d = 0x7e7c78, r = 0x7a2a2e;
    b.box(d, 0, 0, 0, 46, 3, 40).box(c, 0, 3, 0, 40, 2.4, 34).box(r, 0, 5.4, 0, 36, 0.8, 30).box(0x6a6864, 0, 6.2, 0, 21, 13, 17);
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) b.box(c, -13.5 + k * 5.4, 6.2, s * 11.5, 2.3, 13, 2.3);
    for (let k = 1; k < 5; k++) for (const s of [-1, 1]) b.box(c, s * 13.5, 6.2, -11.5 + k * 4.6, 2.3, 13, 2.3);
    b.box(c, 0, 19.2, 0, 31, 4.4, 27).box(r, 0, 20.4, 13.6, 22, 2, 0.3).box(d, 0, 23.6, 0, 27, 1.5, 23).box(c, 0, 25.1, 0, 22, 1.5, 18).box(d, 0, 26.6, 0, 16, 1.3, 12);
    b.box(0x33302e, 0, 6.2, 8.6, 5, 8, 0.3);
    for (const s of [-1, 1]) b.box(c, s * 33, 0, 6, 18, 3.4, 12).box(r, s * 33, 3.4, 6, 18, 0.6, 12).box(d, s * 33, 0, 12.4, 18, 1.6, 2);
  }],
  vn_thaprua: [(b) => b.at(0, 0, 0, 3, (q) => {
    // Tháp Rùa (torre de la Tortuga): torrecilla de tres cuerpos con arcos apuntados, en su islote del lago Hoàn Kiếm
    const c = 0xb4a890, d = 0x8f846e, o = 0x3a3630;
    q.lat(0x5f8a4a, 0, 0, 0, [[8.4, -0.6], [7.4, 0.5], [0, 0.9]], 12, 0, { sx: 1.25 }).box(d, 0, 0.6, 0, 8.4, 0.7, 6.4);
    q.box(c, 0, 1.3, 0, 6.6, 3.2, 4.8).box(d, 0, 4.5, 0, 7.2, 0.4, 5.4).box(c, 0, 4.9, 0, 5, 2.6, 3.4).box(d, 0, 7.5, 0, 5.6, 0.4, 4).box(c, 0, 7.9, 0, 3.2, 1.9, 2.3).box(d, 0, 9.8, 0, 3.8, 0.35, 2.9);
    for (const s of [-1, 1]) {
      for (const x of [-2.1, 0, 2.1]) q.box(o, x, 1.3, s * 2.42, 1.1, 2, 0.1).p4(o, x, 3.3, s * 2.42, 1.1, 0.1, x, 4.1, s * 2.42, 0.1, 0.1);
      for (const x of [-1.1, 1.1]) q.box(o, x, 4.9, s * 1.72, 0.9, 1.6, 0.1).p4(o, x, 6.5, s * 1.72, 0.9, 0.1, x, 7.1, s * 1.72, 0.1, 0.1);
      for (const z of [-1.1, 1.1]) q.box(o, s * 3.32, 1.3, z, 0.1, 2, 1).box(o, s * 2.52, 4.9, z * 0.7, 0.1, 1.6, 0.8);
    }
    q.disc(o, 0, 8.9, 1.17, 0.5, 0).box(c, 0, 10.15, 0, 2.6, 0.5, 1.8); eave(q, d, 0, 10.65, 0, 2.2, 1.5, 0.4, 0.9, 1.2);
    for (const [x, z, s] of [[-6.4, 1, 1.2], [6, -1.5, 1], [7.4, 1.6, 0.8]]) q.lat(0x3f7a38, x, 0.6, z, [[0.2, 0], [1.6 * s, 1.2 * s], [1.3 * s, 2.6 * s], [0, 3.6 * s]], 7);
  }), { plaza: 0x5a8a7a }],
  // Hué
  vn_ngomon: [(b) => {
    // Ngọ Môn (puerta del Mediodía de la ciudad imperial): basamento en U con sus vanos y, encima, el pabellón de los Cinco Fénix, de tejados amarillos y verdes
    const c = 0xa89a86, d = 0x8a7c6a, w = 0x8a3226, yl = 0xd9a030, gr = 0x4f7a52, o = 0x3a2a24;
    b.box(c, 0, 0, -6, 60, 10, 22);
    for (const s of [-1, 1]) b.box(c, s * 24, 0, 13, 12, 10, 18).box(o, s * 24, 0, 22.05, 3.4, 5.4, 0.3, A).box(d, s * 24, 10, 13, 12.6, 1, 18.6);
    for (const [x, ww, h] of [[0, 5, 7.4], [-9, 3.6, 5.6], [9, 3.6, 5.6]]) b.box(o, x, 0, 5.05, ww, h, 0.3, A);
    b.box(d, 0, 10, -6, 60.6, 1, 22.6);
    b.box(w, 0, 11, -6, 26, 5, 11, A); eave(b, yl, 0, 16, -6, 26, 11, 2.2, 2.6, 20, 8); b.box(w, 0, 18.6, -6, 17, 3.6, 7, A); eave(b, yl, 0, 22.2, -6, 17, 7, 2.2, 4.4, 12);
    for (const s of [-1, 1]) {
      b.box(w, s * 21.5, 11, -6, 13, 4, 9, A); eave(b, gr, s * 21.5, 15, -6, 13, 9, 1.8, 3.4, 9);
      b.box(w, s * 24, 11, 12, 7, 4, 14, A); eave(b, gr, s * 24, 15, 12, 7, 14, 1.6, 3.2, 0.3, 9);
    }
  }],
  vn_thienmu: [(b) => b.at(0, 0, 0, 2.2, (q) => {
    // pagoda de Thiên Mụ: torre octogonal de siete cuerpos de ladrillo rosado (Phước Duyên) sobre su terraza, entre dos pabellones de estelas
    const c = 0xc9a48e, t = 0x7a4a3a, s0 = 0xa8a090;
    q.box(s0, 0, 0, 0, 30, 1.4, 16); ramp(q, s0, 0, 8, 8, 12, 1.4);
    const y = pagoda(q, 0, 1.4, 0, 7, 4.2, 3.2, c, t, 8, A, 0.085);
    q.lat(t, 0, y, 0, [[1.8, 0], [0.5, 1.6], [0.3, 4.2], [0, 4.6]], 8);
    for (const s of [-1, 1]) { q.box(0xd9cdb0, s * 10.5, 1.4, 0, 4.4, 3.6, 4.4, A); eave(q, t, s * 10.5, 5, 0, 4.4, 4.4, 1, 2.4); }
  })],
  // Ciudad Ho Chi Minh
  vn_bitexco: [(b) => {
    // torre Bitexco: capullo de loto de vidrio con el helipuerto en voladizo
    b.lat(0x86a8c4, 0, 0, 0, [[11.5, 0], [13.6, 48], [13, 92], [9.4, 126], [3.4, 150], [0, 153]], 14, W, { sz: 0.62 }).box(CONC, 0, 0, 0, 36, 5, 26);
    b.cyl(0xdfe3e6, 16, 106, 2, 10, 1.3, 16).beam(0x9aa4ae, 6, 98, 1, 17, 106, 2, 2).beam(0xe8ecf0, 0, 152, 0, 0, 168, 0, 0.9, 1, 0.3);
  }],
  vn_landmark81: [(b) => {
    // Landmark 81: haz de tubos de vidrio de alturas escalonadas, como un manojo de bambú, y aguja
    const u = 7.4, H = [[84, 118, 96], [132, 160, 142], [104, 150, 112]];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) b.box((i + j) % 2 ? 0x7ea2be : 0x6a90ae, (i - 1) * u, 0, (j - 1) * u, u, H[j][i], u, W).box(0xcfd8de, (i - 1) * u, H[j][i], (j - 1) * u, u - 1.4, 1.4, u - 1.4);
    b.lat(0xdfe6ec, 0, 161.4, 0, [[1.6, 0], [0.9, 14], [0.2, 30]], 6, 1).box(CONC, 0, 0, 0, 40, 6, 36);
  }],
  vn_notredame: [(b) => {
    // basílica de Notre-Dame de Saigón: ladrillo rojo, dos torres cuadradas con agujas de hierro y rosetón; delante, la estatua de la Virgen
    const c = 0xb8573e, d = 0x9a4630, sp = 0x9aa2a6;
    nave(b, c, 0x8a4a38, 0, -14, 22, 20, 60, 8);
    for (const s of [-1, 1]) {
      b.box(c, s * 15, 0, -14, 8, 11, 56, A).p4(0x8a4a38, s * 15, 11, -14, 9, 57, s * 12, 15, -14, 2, 57);
      b.box(c, s * 9, 0, 18, 9, 36, 9, A).box(d, s * 9, 36, 18, 10, 1, 10).lat(sp, s * 9, 37, 18, [[5.4, 0], [3.4, 4], [0.3, 24]], 8).beam(GOLD, s * 9, 61, 18, s * 9, 65, 18, 0.5, 1);
      for (const a of [-1, 1]) for (const e of [-1, 1]) b.pyr(sp, s * 9 + a * 4.2, 37, 18 + e * 4.2, 1.5, 1.5, 6);
    }
    b.box(c, 0, 0, 19, 10, 24, 6).p4(c, 0, 24, 19, 10, 6, 0, 30, 19, 0.3, 6).disc(WHITE, 0, 18, 22.1, 3, 0, 1).box(0x4a3028, 0, 0, 22.1, 4.4, 8.6, 0.3).disc(WHITE, 0, 26, 22.1, 1.1, 0);
    b.box(STONE, 0, 0, 36, 5, 4, 5).box(WHITE, 0, 4, 36, 1.4, 5.4, 1.4);
  }],

  // ───────── Indonesia ─────────
  // Denpasar (Bali)
  id_tanahlot: [(b) => {
    // Tanah Lot: peñón de basalto batido por el mar, con los santuarios (meru) de tejados de palma negra entre los árboles
    const r = 0x4c4840, d = 0x3a3832;
    b.lat(d, 0, 0, 0, [[29, -4], [24, 1.2], [0, 2]], 11, 0, { sx: 1.4 }).lat(r, 0, 0, 0, [[19, 0], [17.4, 5], [20, 9], [18.6, 14], [0, 15]], 10, 0, { sx: 1.45 });
    b.lat(0x4f7a3a, 2, 14, -1, [[17, 0], [13, 3.4], [0, 5]], 10, 0, { sx: 1.45 });
    meru(b, -7, 17.4, 2, 5, 3.2); meru(b, 6, 17.6, 4, 3, 2.6); b.box(0x8f8676, -17, 14.6, 4, 5, 2.4, 4); eave(b, 0x2e2a26, -17, 17, 4, 5, 4, 1, 2.2, 2);
    ramp(b, 0x9a9282, -20, 4, 9, 20, 13, 1.6);
    for (const [x, z, s] of [[16, -2, 1.5], [22, 3, 1.1], [-1, -5, 1.3]]) b.lat(0x3a6a30, x, 17, z, [[0.3, 0], [2.6 * s, 2 * s], [2 * s, 4.4 * s], [0, 6 * s]], 7);
  }, { sea: 1 }],
  id_gwk: [(b) => {
    // Garuda Wisnu Kencana: Visnú a lomos del ave Garuda con las alas desplegadas, de cobre verdoso, sobre su gran pedestal
    const c = 0x5f9c8c, d = 0x4a8474, p = 0xb8b0a0;
    b.box(p, 0, 0, 0, 46, 9, 38, A).box(0xa8a090, 0, 9, 0, 36, 16, 30, A).box(p, 0, 25, 0, 40, 1.6, 34);
    b.p4(d, 0, 26.6, 0, 12, 12, 0, 44, 2, 9, 10).box(d, 0, 40, 9, 6, 7, 7).p4(d, 0, 41, 13, 3.4, 3, 0, 40, 18.5, 0.6, 0.6).p4(GOLD, 0, 47, 9, 5, 5, 0, 51, 9, 1, 1, 1);
    for (const s of [-1, 1]) {
      const wing = (x0, a0, b0, x1, a1, b1, z, col) => b.hex(col, [[s * x0, a0, z - 0.9], [s * x1, a1, z - 0.9], [s * x1, a1, z + 0.9], [s * x0, a0, z + 0.9], [s * x0, b0, z - 0.9], [s * x1, b1, z - 0.9], [s * x1, b1, z + 0.9], [s * x0, b0, z + 0.9]]);
      wing(4, 32, 50, 16, 40, 66, 0, c); wing(16, 40, 66, 27, 52, 76, -1, c); wing(27, 52, 76, 34, 66, 80, -2, d); wing(4, 30, 36, 20, 36, 44, 1.2, d);
      b.beam(d, s * 3.4, 27, 5, s * 4.6, 33, 9, 2.4);
    }
    b.p4(c, 0, 44, -1, 7.5, 5, 0, 56, -1, 9, 4.6).box(c, 0, 56, -1, 4.4, 5, 4.4).lat(GOLD, 0, 61, -1, [[2.8, 0], [2.4, 2.4], [0.8, 6], [0, 7.4]], 8, 1);
    for (const s of [-1, 1]) b.beam(c, s * 4.4, 54.5, -1, s * 8.6, 49, 3, 1.9);
  }],
  id_bentar: [(b) => {
    // templo balinés: la puerta partida (candi bentar) de ladrillo y piedra, con sus guardianes, y detrás los meru de tejados de palma
    const br = 0xb0603c, st = 0x8f8676, d = 0x6e6a60;
    b.box(st, 0, 0, 0, 56, 3, 40); ramp(b, d, 0, 9, 20, 28, 3);
    for (const s of [-1, 1]) {
      [[10, 6], [7.6, 6], [5.4, 6], [3.4, 5], [1.8, 4]].forEach(([w, h], k) => b.box(k % 2 ? st : br, s * (1.6 + w / 2), 3 + k * 6 - (k === 4 ? 1 : 0), 13, w, h, 5 - k * 0.5));
      b.pyr(d, s * 2.5, 30, 13, 1.8, 3, 3).box(st, s * 20, 3, 13, 17, 4, 2).box(d, s * 28, 3, 13, 2.4, 6, 2.6).box(d, s * 7, 3, 18, 2.6, 2, 2.6).box(st, s * 7, 5, 18, 2, 3.4, 2);
    }
    meru(b, -17, 3, -7, 7, 3.8); meru(b, 0, 3, -9, 11, 4.4); meru(b, 17, 3, -7, 5, 3.8);
  }],
  // Yogyakarta
  id_borobudur: [(b) => {
    // Borobudur: pirámide escalonada de andesita, con terrazas cuadradas, tres circulares de estupas caladas y la gran estupa central
    const c = 0x7a756a, d = 0x68645a;
    for (let k = 0; k < 5; k++) { const w = 78 - k * 10; b.box(k % 2 ? d : c, 0, k * 3.2, 0, w, 3.2, w); for (const D of DIRS) b.box(d, D[0] * w / 2, k * 3.2, D[2] * w / 2, D[0] ? 3 : 7, 4.4, D[0] ? 7 : 3); }
    [[17, 12], [12.5, 9], [8, 6]].forEach(([r, n], k) => {
      b.cyl(k % 2 ? c : d, 0, 16 + k * 1.8, 0, r + 2.4, 1.8, 16);
      for (let j = 0; j < n; j++) { const a = (j + k * 0.5) / n * TAU; b.lat(c, Math.cos(a) * r, 17.8 + k * 1.8, Math.sin(a) * r, [[1.7, 0], [1.5, 1.5], [0.3, 2.9], [0, 4.2]], 6); }
    });
    b.lat(c, 0, 21.4, 0, [[5.6, 0], [5.6, 1.6], [5, 5], [2.6, 8], [1.1, 8.6], [1.1, 10], [0.7, 10], [0.5, 13.6], [0, 14.4]], 12);
  }, { plaza: 0x6f8a4a }],
  id_prambanan: [(b) => {
    // Prambanan: los tres grandes templos hindúes de piedra oscura (el de Siva, en el centro), de cubiertas escalonadas en aguja, y los tres menores delante
    const c = 0x6e6a60, d = 0x5c5850;
    const candi = (x, z, s, lite) => b.at(x, 0, z, s, (q) => {
      q.box(d, 0, 0, 0, 17, 3, 17).box(c, 0, 3, 0, 13, 2, 13).box(c, 0, 5, 0, 9.4, 9, 9.4);
      if (!lite) for (const D of DIRS) q.box(d, D[0] * 5.6, 5, D[2] * 5.6, D[0] ? 3 : 4.4, 7, D[0] ? 4.4 : 3).pyr(d, D[0] * 5.6, 12, D[2] * 5.6, D[0] ? 3.4 : 4.8, D[0] ? 4.8 : 3.4, 3);
      q.box(0x2e2c28, 0, 5.6, 7.15, 1.8, 4, 0.2).p4(d, 0, 0, 12, 4, 7, 0, 5, 8.6, 4, 0.4);
      let y = 14;
      for (let k = 0; k < 5; k++) { const w = 10.4 - k * 1.8; q.box(k % 2 ? d : c, 0, y, 0, w, 3.6, w); if (!lite && k % 2 === 0 && k < 4) for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.pyr(d, sx * (w / 2 - 0.5), y + 3.6, sz * (w / 2 - 0.5), 1.1, 1.1, 2.2); y += 3.6; }
      q.lat(d, 0, y, 0, [[1.2, 0], [1.9, 1.6], [0.9, 3.2], [0.3, 6], [0, 6.6]], 8);
    });
    candi(0, -6, 1.5); candi(-33, -6, 1.06); candi(33, -6, 1.06);
    for (const x of [-33, 0, 33]) candi(x, 26, 0.56, true);
  }, { plaza: 0x9a9080 }],
  // Surabaya
  id_suramadu: [(b) => {
    // puente de Suramadu: tramo atirantado con dos torres en pórtico y los tirantes en abanico, sobre el estrecho de Madura
    const c = 0xd4d8dc, t = 0xc8ccd0, k = 0xf0f2f4;
    b.box(c, 0, 17, 0, 204, 2, 11).box(0x8a9096, 0, 16.2, 0, 204, 0.8, 9);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.p4(t, sx * 46, -3, sz * 8, 5, 5, sx * 46, 62, sz * 4.4, 3, 3);
        for (let j = 1; j <= 6; j++) for (const e of [-1, 1]) b.beam(k, sx * 46, 60 - j * 3.2, sz * 4.6, sx * 46 + e * j * 7, 19, sz * 5, 0.38, W);
      }
      b.box(t, sx * 46, 12.5, 0, 3.4, 3, 18).box(t, sx * 46, 40, 0, 3, 2.6, 11.5).box(t, sx * 46, 58, 0, 3, 3, 10).box(0xa8a8a0, sx * 46, -3, 0, 12, 5, 24);
      for (const x of [72, 98]) b.box(t, sx * x, -3, 0, 2.6, 20, 9);
    }
  }, { sea: 1 }],
  id_pahlawan: [(b) => {
    // Tugu Pahlawan (monumento a los Héroes): columna blanca acanalada, en forma de bala, sobre su basa circular
    b.cyl(0xb8b0a0, 0, 0, 0, 13, 1.6, 16).cyl(0xd9d2c4, 0, 1.6, 0, 9, 1.4, 16).lat(WHITE, 0, 3, 0, [[4.4, 0], [4.6, 3], [3.5, 5], [3.3, 9], [2.7, 30], [1.9, 38], [0.8, 43], [0, 45]], 10);
    for (let j = 0; j < 10; j++) { const a = j / 10 * TAU; b.beam(0xdcd8cc, Math.cos(a) * 3.45, 11, Math.sin(a) * 3.45, Math.cos(a) * 2.75, 33, Math.sin(a) * 2.75, 0.5); }
    b.lat(0xd9d2c4, 0, 9.4, 0, [[3.4, 0], [4.2, 0.8], [3.3, 1.6]], 10);
  }],
  id_surabaya: [(b) => {
    // estatua de Sura y Baya: el tiburón y el cocodrilo enzarzados en círculo, emblema de la ciudad, sobre su estanque
    const sh = 0x8a9cac, cr = 0x4f8048, R = 11, cy = 19;
    b.cyl(0xb8b4a8, 0, 0, 0, 17, 2, 16).cyl(0x5aa0b0, 0, 2, 0, 15.6, 0.2, 16).lat(0xa8a498, 0, 2, 0, [[6.4, 0], [5, 4], [4.4, 7.4], [0, 7.4]], 12);
    for (const s of [-1, 1]) {
      const col = s < 0 ? sh : cr, P = (f) => [s * R * Math.cos(f), cy + R * Math.sin(f)], T = (u) => 1.2 + 3.6 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.8;
      for (let j = 0; j < 9; j++) { const [x0, y0] = P(-1.25 + j * 0.3), [x1, y1] = P(-1.25 + (j + 1) * 0.3); b.beam(col, x0, y0, s * 0.8, x1, y1, s * 0.8, T(j / 9), 0, T((j + 1) / 9)); }
      const [hx, hy] = P(1.45);
      if (s < 0) {
        b.beam(sh, hx, hy, -0.8, hx + 5.4, hy - 2.6, -0.8, 3, 0, 0.9);                                                    // morro del tiburón
        b.p4(sh, -R - 1.4, cy + 1, -0.8, 2.4, 1, -R - 5.4, cy + 4.6, -0.8, 0.3, 0.5).p4(sh, -3.6, cy - R - 0.4, -0.8, 1, 1, -7.4, cy - R - 3.4, -0.8, 0.4, 5);   // aleta dorsal y cola
      } else {
        b.beam(cr, hx, hy, 0.8, hx - 6, hy - 1, 0.8, 2.4, 0, 1).beam(cr, hx, hy - 1.4, 0.8, hx - 5.4, hy - 4.4, 0.8, 1.8, 0, 0.8);           // fauces abiertas
        for (let j = 1; j < 8; j++) { const [x, y] = P(-1.25 + j * 0.3 + 0.15), f = -1.25 + j * 0.3 + 0.15; b.pyr(0x3f6a3a, x + Math.cos(f) * T(j / 9) * 0.5, y + Math.sin(f) * T(j / 9) * 0.5, 0.8, 1.2, 1.2, 1.4); }
        b.beam(cr, R - 1, cy - 4, 0.8, R + 3, cy - 6.6, 2.6, 1.2).beam(cr, R - 1.6, cy + 5, 0.8, R + 2.4, cy + 6.6, 2.6, 1.2);                  // patas
      }
    }
  }],
  // Yakarta
  id_monas: [(b) => {
    // Monas (Monumento Nacional): obelisco de mármol sobre un cáliz, rematado por la llama dorada
    b.box(0xc8c2b4, 0, 0, 0, 56, 2, 56).p4(WHITE, 0, 2, 0, 20, 20, 0, 15, 0, 42, 42, A).box(0xe2ddd0, 0, 15, 0, 45, 1.6, 45).box(WHITE, 0, 16.6, 0, 16, 6, 16);
    b.p4(WHITE, 0, 22.6, 0, 9.5, 9.5, 0, 112, 0, 5, 5).box(0xe2ddd0, 0, 112, 0, 10, 2, 10).box(0x8a7a5a, 0, 114, 0, 5, 2.4, 5);
    b.lat(GOLD, 0, 116.4, 0, [[2.6, 0], [3.8, 3.5], [3, 8], [1.4, 12.5], [0, 16]], 10, 1);
  }],
  id_istiqlal: [(b) => {
    // mezquita Istiqlal: gran prisma de mármol blanco con pilastras, cúpula sobre tambor, patio porticado y un único alminar
    const c = 0xeeeae0, d = 0xd4d0c4;
    b.box(d, 0, 0, 0, 80, 4, 66).box(c, 0, 4, 0, 70, 22, 58, A).box(d, 0, 26, 0, 73, 1.6, 61);
    for (let x = -30; x <= 30; x += 7.5) b.box(d, x, 4, 29.4, 1.6, 22, 1.2);
    b.cyl(c, 0, 27.6, 0, 19, 4.4, 20, A).dome(0xe4e2dc, 0, 32, 0, 18.4, 16, 20).beam(0xc8ccd0, 0, 48, 0, 0, 56, 0, 0.9, 1, 0.2);
    b.box(c, 54, 4, -14, 30, 11, 30, A).box(d, 54, 15, -14, 32, 1.2, 32).box(d, 54, 0, -14, 34, 4, 34).dome(0xe4e2dc, 54, 16.2, -14, 5, 4.4, 12);
    b.lat(c, 62, 4, 22, [[3, 0], [2.6, 66], [3.8, 66], [3.8, 68.4], [1.6, 68.4], [0.4, 92], [0, 93]], 10).box(d, 62, 0, 22, 9, 4, 9);
  }],
  id_gbk: [(b) => b.at(0, 0, 0, 0.85, (q) => {
    // estadio Gelora Bung Karno: óvalo de graderíos con la cubierta en anillo continuo
    const o = { sx: 1.22 };
    q.lat(0xe8e6de, 0, 0, 0, [[36, 0], [38.5, 13], [38.5, 15]], 28, A, o).lat(0xf2f0ea, 0, 15, 0, [[40.5, 0], [41.5, 2.2], [27, 5.6], [26.5, 4.6], [38.5, 2], [38.5, 0]], 28, 0, o);
    q.lat(0xb8b4a8, 0, 0, 0, [[37, 12], [22, 1.2], [22, 0]], 28, 0, o).lat(0x4f9a44, 0, 0, 0, [[22, 0], [22, 0.5], [0, 0.5]], 28, 0, o);
    for (let j = 0; j < 28; j++) { const a = (j + 0.5) / 28 * TAU, cx = Math.cos(a) * 1.22, sz = Math.sin(a); q.beam(0xf2f0ea, cx * 35.4, 0, sz * 35.4, cx * 40.6, 15.6, sz * 40.6, 1); }
  })],

  // ───────── China ─────────
  // Shanghái
  cn_perla: [(b) => {
    // Perla de Oriente: esferas de vidrio rosado ensartadas en tres columnas de hormigón, sobre tres patas inclinadas
    const c = 0xd4d2cc, p = 0xb8527e, d = 0xa8a6a0;
    for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + 0.52, cx = Math.cos(a), sz = Math.sin(a); b.lat(c, cx * 5.4, 0, sz * 5.4, [[2.3, 0], [2.3, 100]], 10).beam(d, cx * 27, 0, sz * 27, cx * 6, 30, sz * 6, 3.4); }
    ball(b, p, 0, 36, 0, 12.5, 16, W); ball(b, p, 0, 100, 0, 10, 16, W);
    for (let k = 0; k < 5; k++) ball(b, p, 0, 54 + k * 7, 0, 2.7, 8, W);
    b.lat(c, 0, 108, 0, [[3, 0], [2.4, 22]], 10); ball(b, p, 0, 133, 0, 4, 10, W);
    b.lat(0xe8e6e0, 0, 136, 0, [[1.6, 0], [1, 14], [0.3, 38]], 8, 1).cyl(0xb8b4aa, 0, 0, 0, 30, 4, 20);
  }],
  cn_lujiazui: [(b) => {
    // rascacielos de Lujiazui: la Torre de Shanghái (retorcida), el Centro Financiero Mundial (con su vano trapezoidal) y la torre Jin Mao (escalonada como una pagoda)
    const n = 16, hh = 11, rad = (k) => 15 - 6.4 * k / n;
    for (let k = 0; k < n; k++) { const a0 = k * 0.13; b.lat(k % 2 ? 0x94bcd4 : 0xa6cadf, 0, k * hh, 0, [[rad(k), 0], [rad(k + 1), hh], [0, hh]], 6, W, { a0, a1: a0 + TAU }); }
    b.lat(0xb4d4e6, 0, n * hh, 0, [[8.6, 0], [7.4, 9]], 6, W, { a0: n * 0.13, a1: n * 0.13 + 4.4 });
    b.p4(0x7c9cba, 34, 0, 4, 17, 17, 34, 118, 4, 17, 3, W).box(0x7c9cba, 34, 139, 4, 15.4, 5, 2.2, W);
    for (const s of [-1, 1]) b.p4(0x7c9cba, 34 + s * 7.3, 118, 4, 2.4, 3, 34 + s * 6.6, 141, 4, 2.2, 2.2, W);
    let y = 0, w = 15;
    for (const h of [34, 26, 20, 15, 11, 8]) { b.box(0xa0a8b4, -32, y, 6, w, h, w, W).box(0xc4cad2, -32, y + h - 1, 6, w + 1.2, 1, w + 1.2); y += h; w -= 1.5; }
    b.p4(0xc4cad2, -32, y, 6, 6, 6, -32, y + 9, 6, 1.6, 1.6).beam(0xdfe4e8, -32, y + 9, 6, -32, y + 20, 6, 0.8, 1, 0.2).box(CONC, 0, 0, 2, 96, 3, 40);
  }],
  // Xi'an
  cn_ocas: [(b) => {
    // Gran Pagoda de la Oca Salvaje: torre cuadrada de ladrillo de siete cuerpos que menguan, con cornisas voladas y un vano en cada cara
    const c = 0xb89c74, d = 0x9a8260, o = 0x3a3028;
    b.box(0xa8a090, 0, 0, 0, 40, 4, 40); ramp(b, 0x9a9282, 0, 10, 20, 27, 4);
    let y = 4;
    for (let k = 0; k < 7; k++) {
      const w = 24 - k * 2.5, h = 9.4 - k * 0.55;
      b.p4(c, 0, y, 0, w, w, 0, y + h, 0, w - 0.8, w - 0.8).box(d, 0, y + h, 0, w + 1, 0.7, w + 1).box(d, 0, y + h + 0.7, 0, w - 0.4, 0.5, w - 0.4);
      for (const D of DIRS) b.box(o, D[0] * w / 2, y + (k ? 1.6 : 0), D[2] * w / 2, D[0] ? 0.4 : 1.8 - k * 0.1, k ? 3 : 4.6, D[0] ? 1.8 - k * 0.1 : 0.4, A);
      y += h + 1.2;
    }
    b.pyr(d, 0, y, 0, 7.4, 7.4, 5).lat(0x6a6258, 0, y + 4, 0, [[0.9, 0], [1.3, 1.2], [0.5, 2.6], [0.2, 5], [0, 5.4]], 8);
  }],
  cn_campana: [(b) => {
    // torre de la Campana: basamento cuadrado de ladrillo gris con pasos en arco y pabellón de madera roja de tres aleros verdes
    const c = 0x8e8c86, d = 0x76746e, w = 0x9a3426, g = 0x3f6a56, o = 0x2a2826;
    b.box(c, 0, 0, 0, 38, 9, 38).box(d, 0, 9, 0, 39, 1.2, 39);
    for (const k of [0, 1, 2, 3]) { const D = DIRS[k]; b.box(o, D[0] * 19, 0, D[2] * 19, D[0] ? 0.6 : 6, 4.4, D[0] ? 6 : 0.6, A).disc(o, D[0] * 19.32, 4.4, D[2] * 19.32, 3, k, A); }
    b.box(w, 0, 10.2, 0, 24, 5.4, 24, A).p4(g, 0, 15.6, 0, 30, 30, 0, 18.2, 0, 20, 20).box(w, 0, 18.2, 0, 20, 4.6, 20, A).p4(g, 0, 22.8, 0, 25.4, 25.4, 0, 25.2, 0, 16, 16).box(w, 0, 25.2, 0, 16, 4, 16, A);
    b.p4(g, 0, 29.2, 0, 21.4, 21.4, 0, 31.6, 0, 13, 13).p4(g, 0, 31.6, 0, 13, 13, 0, 37, 0, 1.2, 1.2).lat(GOLD, 0, 37, 0, [[0.8, 0], [1.5, 1.4], [0.5, 3], [0, 4.6]], 8, 1);
  }],
  cn_murallaxian: [(b) => {
    // muralla de Xi'an en la puerta Sur (Yongning): lienzo almenado de ladrillo gris con cubos, farolillos rojos y la torre de la puerta, de tres aleros
    const c = 0x8c8a84, d = 0x74726c, w = 0x8a3226, r = 0x4a5450, o = 0x2a2826;
    b.box(c, 0, 0, 0, 100, 12, 14).box(d, 0, 12, 6.5, 100, 1.4, 1).box(d, 0, 12, -6.5, 100, 1.4, 1);
    for (let x = -48; x <= 48; x += 4) { b.box(d, x, 13.4, 6.5, 2.2, 1.3, 1); if (x % 8 === 0) b.box(0xd0342a, x + 2, 12.2, 7.4, 0.9, 1.2, 0.9, 1); }
    for (const x of [-38, 38]) { b.box(c, x, 0, 10, 13, 12, 7).box(d, x, 12, 13, 13, 1.4, 1); for (const q of [-5, 0, 5]) b.box(d, x + q, 13.4, 13, 2.2, 1.3, 1); }
    b.box(o, 0, 0, 7.05, 7, 6, 0.3, A).disc(o, 0, 6, 7.22, 3.5, 0, A);
    b.box(w, 0, 12, 0, 40, 5, 11, A).p4(r, 0, 17, 0, 46, 17, 0, 19.4, 0, 36, 9).box(w, 0, 19.4, 0, 34, 4.4, 8.6, A).p4(r, 0, 23.8, 0, 40, 14.6, 0, 26, 0, 31, 7).box(w, 0, 26, 0, 29, 3.6, 6.6, A);
    b.p4(r, 0, 29.6, 0, 36, 13, 0, 32, 0, 28, 6).p4(r, 0, 32, 0, 28, 6, 0, 36.4, 0, 22, 0.4);
    for (const s of [-1, 1]) b.box(0x3a4440, s * 11, 36, 0, 1, 1.6, 1);
  }],
  // Guilin
  cn_elefante: [(b) => {
    // colina de la Trompa del Elefante: peñón de caliza que «bebe» del río por un arco, con la pagodilla de Puxian en lo alto
    const r = 0x8c8f86, d = 0x7a7d74, g = 0x3f6a36;
    b.lat(r, -8, 0, 0, [[27, -3], [25, 2], [23.4, 15]], 10, 0, { sx: 1.5, sz: 0.8 }).lat(g, -8, 0, 0, [[24.2, 11], [21, 26], [13, 38], [0, 42]], 10, 0, { sx: 1.5, sz: 0.8 });
    b.p4(r, 42, -3, 0, 7, 11, 39, 20, 0, 11, 14).p4(d, 31, 19, 0, 30, 15, 22, 33, 0, 26, 14).p4(g, 24, 31, 0, 26, 14, 14, 39, 0, 10, 8);
    b.lat(0xb89a7a, -2, 41, 0, [[1.6, 0], [2.4, 1.6], [2.4, 3], [1, 5], [0.4, 8], [0, 8.6]], 8);
  }, { plaza: 0x4f8272 }],
  cn_solyluna: [(b) => {
    // pagodas del Sol y de la Luna, en el lago Shan: la del Sol, de bronce dorado y nueve pisos; la de la Luna, plateada, de siete
    b.cyl(0x9a9488, -16, -1, 0, 9, 2.4, 8).cyl(0x9a9488, 15, -1, 2, 8, 2.2, 8);
    let y = pagoda(b, -16, 1.4, 0, 9, 6, 5, 0xc89a3a, 0x8a5a24, 8, W, 0.055);
    b.lat(GOLD, -16, y, 0, [[1.4, 0], [0.5, 3], [0.3, 8], [0, 8.6]], 8, 1);
    y = pagoda(b, 15, 1.2, 2, 7, 5.4, 4.8, 0xc8d0d4, 0x6a7a84, 8, W, 0.06);
    b.lat(0xe8ecf0, 15, y, 2, [[1.2, 0], [0.4, 2.6], [0.25, 7], [0, 7.4]], 8, 1);
  }, { plaza: 0x4f8272 }],
  cn_lijiang: [(b) => {
    // picos de caliza a orillas del río Li, con una balsa de bambú de pescador
    karst(b, -44, -12, 20, 74, 1, 1.2); karst(b, -8, -22, 24, 96, 1.1); karst(b, 30, -10, 18, 62, 1.2); karst(b, 58, -24, 15, 84); karst(b, -74, -24, 16, 56); karst(b, 8, 4, 13, 34, 1.5);
    b.box(0xb8a060, -20, 0, 26, 14, 0.5, 2.2).box(0x8a7a50, -23, 0.5, 26, 5, 2.2, 2).beam(0x6a5a3a, -15, 0.5, 26, -15, 5, 26, 0.3);
  }, { plaza: 0x4f8272 }],
  // Pekín
  cn_cielo: [(b) => {
    // templo del Cielo (sala de la Oración por las Buenas Cosechas): rotonda roja de tres tejados cónicos azules sobre tres terrazas de mármol
    const m = 0xeeeae0, w = 0x9a2e24, bl = 0x2f4f96, bd = 0x2f6a6a;
    for (let k = 0; k < 3; k++) b.cyl(k % 2 ? 0xdedacc : m, 0, k * 2.6, 0, 42 - k * 7, 2.6, 24);
    ramp(b, 0xdedacc, 0, 9, 27, 46, 7.8);
    b.cyl(w, 0, 7.8, 0, 17, 7, 20, A).lat(bl, 0, 14.8, 0, [[15, 0], [22.5, 0], [15.4, 4.6], [0, 4.6]], 20).lat(bd, 0, 19.4, 0, [[14, 0], [14, 2.2]], 20, A);
    b.lat(bl, 0, 21.6, 0, [[12, 0], [18.5, 0], [11.6, 4.4], [0, 4.4]], 20).lat(bd, 0, 26, 0, [[10.4, 0], [10.4, 2.4]], 20, A);
    b.lat(bl, 0, 28.4, 0, [[9, 0], [15, 0], [9, 4.6], [3, 9.2], [1.2, 10.2], [0, 10.2]], 20).lat(GOLD, 0, 38.6, 0, [[1.3, 0], [2.1, 1.6], [1.6, 3.4], [0.5, 4.6], [0, 6]], 10, 1);
  }],
  cn_tiananmen: [(b) => {
    // Tiananmén: basamento rojo con cinco vanos, balaustrada de mármol y pabellón de doble alero de tejas amarillas; delante, las dos columnas huabiao
    const r = 0xa8382a, w = 0x8a2e24, yl = 0xd9a030, m = 0xeeeae0, o = 0x2a2422;
    b.box(r, 0, 0, 0, 74, 13, 24).box(m, 0, 13, 0, 75, 1.4, 25).box(0x8a8a84, 0, 0, 12.6, 74, 1.6, 1.2);
    for (const [x, ww, h] of [[0, 5.4, 6], [-11, 4, 4.6], [11, 4, 4.6], [-21, 3.4, 4], [21, 3.4, 4]]) b.box(o, x, 0, 12.05, ww, h, 0.3, A).disc(o, x, h, 12.21, ww / 2, 0, A);
    b.box(w, 0, 14.4, 0, 56, 7, 15, A);
    for (let x = -27; x <= 27; x += 6) b.box(0x7a2420, x, 14.4, 7.6, 1, 7, 0.6);
    b.p4(yl, 0, 21.4, 0, 66, 25, 0, 24.4, 0, 52, 13).box(w, 0, 24.4, 0, 50, 3.4, 12, A).p4(yl, 0, 27.8, 0, 62, 22, 0, 30.4, 0, 48, 10).p4(yl, 0, 30.4, 0, 48, 10, 0, 35.4, 0, 40, 0.5);
    for (const s of [-1, 1]) b.box(0xb88a2a, s * 20, 35, 0, 1.2, 1.8, 1.2).lat(m, s * 30, 0, 26, [[1.5, 0], [1, 1.4], [0.8, 12], [1.8, 12.6], [0.6, 13.4], [0, 14.6]], 8).box(m, s * 28.6, 10.4, 26, 3.6, 0.5, 0.9);
  }],
  cn_muralla: [(b) => {
    // Gran Muralla (Badaling): el lienzo almenado sube y baja por la cresta de los montes, de torre en torre
    const c = 0xa89c88, d = 0x8c8070;
    const P = [[-106, 0, 16], [-82, 10, 8], [-58, 22, -4], [-30, 30, 6], [-4, 46, -6], [24, 34, 6], [50, 42, -2], [80, 20, 10], [104, 0, 18]];
    for (let k = 0; k < P.length - 1; k++) {
      const [x0, y0, z0] = P[k], [x1, y1, z1] = P[k + 1], w0 = 14 + y0 * 0.9, w1 = 14 + y1 * 0.9;
      b.hex(k % 2 ? 0x66784a : 0x7a8a52, [[x0, -4, z0 - w0], [x1, -4, z1 - w1], [x1, -4, z1 + w1], [x0, -4, z0 + w0], [x0, y0, z0 - 3], [x1, y1, z1 - 3], [x1, y1, z1 + 3], [x0, y0, z0 + 3]]);
      b.beam(c, x0, y0 + 1.6, z0, x1, y1 + 1.6, z1, 6);
      for (const s of [-1, 1]) b.beam(d, x0, y0 + 5.2, z0 + s * 2.5, x1, y1 + 5.2, z1 + s * 2.5, 1.1);
    }
    for (const [x, y, z] of P.slice(1, -1)) {
      b.box(c, x, y - 1, z, 10, 12, 10).box(d, x, y + 11, z, 11, 1, 11).box(0x3a342e, x, y + 6, z + 5.05, 1.6, 2.6, 0.2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(d, x + sx * 4.4, y + 12, z + sz * 4.4, 2.2, 1.6, 2.2);
    }
  }, { plaza: 0 }],

  // ───────── Corea del Sur ─────────
  // Busan
  kr_gwangan: [(b) => {
    // puente de Gwangan: colgante de dos tableros, con dos torres en pórtico, los cables iluminados y los vanos de acceso sobre pilas
    const c = 0xdfe3e6, t = 0xc4cad0, k = 0xf2f4f6;
    b.box(c, 0, 20, 0, 230, 1.2, 10).box(c, 0, 14.6, 0, 230, 1, 10).box(0x8a949e, 0, 15.6, 0, 230, 4.4, 8.6);
    const cab = (x) => { const u = Math.abs(x); return u <= 50 ? 23 + 33 * (u / 50) ** 2 : 56 - 34.4 * (u - 50) / 58; };
    const X = [-108, -94, -80, -65, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 65, 80, 94, 108];
    for (const sz of [-1, 1]) {
      for (let j = 0; j < X.length - 1; j++) { b.beam(k, X[j], cab(X[j]), sz * 5.4, X[j + 1], cab(X[j + 1]), sz * 5.4, 0.7, W); if (j && Math.abs(X[j]) !== 50) b.beam(k, X[j], cab(X[j]), sz * 5.4, X[j], 21, sz * 5.4, 0.25); }
      for (const sx of [-1, 1]) b.box(t, sx * 50, -3, sz * 5.6, 3.2, 62, 3);
    }
    for (const sx of [-1, 1]) { b.box(t, sx * 50, 57, 0, 3.4, 3, 14.2).box(t, sx * 50, 38, 0, 3, 2.4, 11).box(t, sx * 50, 9, 0, 3.4, 3, 14); for (const x of [72, 93, 113]) b.box(t, sx * x, -3, 0, 2.6, 18, 8); }
  }, { sea: 1 }],
  kr_busantower: [(b) => {
    // torre de Busan, en el parque de Yongdusan: fuste blanco y mirador octogonal con el tejadillo de un baldaquino de pagoda; a sus pies, el pabellón de la campana y la estatua del almirante Yi
    b.lat(0x5a8244, 0, 0, 0, [[46, -3], [36, 7], [20, 11], [0, 12]], 12).lat(WHITE, 0, 11, 0, [[5.2, 0], [4.2, 14], [3.8, 74]], 12);
    b.lat(0xe4e8ec, 0, 85, 0, [[3.8, 0], [8.4, 3.4], [8.4, 10], [9.6, 10.4], [6, 13.6], [3.4, 14.4], [3.4, 18], [4.6, 18.4], [1.4, 21], [0, 21.4]], 8, W).beam(0xd0d4d8, 0, 106, 0, 0, 122, 0, 0.7, 1, 0.2);
    b.box(0xe8e4d8, 16, 11, 6, 12, 4, 9); eave(b, 0x3c4046, 16, 15, 6, 12, 9, 2, 3.4, 8);
    b.box(0xb8b0a0, -15, 11, 8, 4, 6, 4).box(0x4a5a4a, -15, 17, 8, 1.6, 5, 1.6);
  }, { plaza: 0 }],
  kr_lct: [(b) => {
    // rascacielos de Haeundae (LCT): tres torres de vidrio azul que se afilan en lo alto, junto a la playa
    const o = { a0: Math.PI / 4, a1: Math.PI / 4 + TAU };
    b.lat(0x6f9cc0, 0, 0, 0, [[12, 0], [12, 84], [10.6, 118], [7, 142], [2.4, 154], [0, 155]], 4, W, o);
    for (const [x, z, h, c] of [[-30, 6, 126, 0x7fa8c8], [28, -4, 122, 0x86b0cc]]) b.lat(c, x, 0, z, [[10.5, 0], [10.5, h * 0.62], [8.6, h * 0.86], [4, h * 0.98], [0, h]], 4, W, o);
    b.box(0xc8ccd0, 0, 0, 2, 86, 7, 34);
  }],
  // Gyeongju
  kr_cheomseongdae: [(b) => b.at(0, 0, 0, 3.6, (q) => {
    // Cheomseongdae: observatorio de piedra en forma de botella, con la ventana a media altura y el brocal cuadrado arriba
    const c = 0xaaa496, d = 0x969082, R = (t) => 2.5 - Math.min(1, t / 0.82) ** 1.5;
    q.box(d, 0, 0, 0, 6.6, 0.5, 6.6).box(c, 0, 0.5, 0, 5.6, 0.5, 5.6);
    for (let k = 0; k < 13; k++) q.lat(k % 2 ? c : d, 0, 1 + k * 0.52, 0, [[R(k / 13), 0], [R((k + 1) / 13), 0.52]], 14);
    q.box(0x2a2826, 0, 4.4, 2.02, 0.9, 0.9, 0.3);
    for (const s of [-1, 1]) q.box(d, s * 1.25, 7.76, 0, 0.5, 0.45, 3.5).box(d, 0, 8.21, s * 1.25, 3.5, 0.45, 0.5);
  }), { plaza: 0x79a850 }],
  kr_bulguksa: [(b) => {
    // Bulguksa: terraza de piedra con las dos escaleras-puente y sus puertas, el corredor con los pabellones volados, las pagodas Seokgatap y Dabotap y la sala Daeungjeon
    const s0 = 0xa89e8a, s1 = 0x8f8674, w = 0x8a3a2a, g = 0x3f7a6a, r = 0x3c4046;
    b.box(s0, 0, 0, 0, 80, 8, 16).box(s1, 0, 8, 0, 81, 0.6, 17).box(s1, 0, 3.6, 8.2, 80, 0.6, 0.5);
    const hall = (x, y, z, ww, h, dd, o, rh) => { b.box(w, x, y, z, ww, h, dd, A).box(g, x, y + h, z, ww + 0.6, 0.8, dd + 0.6); eave(b, r, x, y + h + 0.8, z, ww, dd, o, rh, ww * 0.62); };
    ramp(b, s1, 12, 8, 8, 23, 8); ramp(b, s1, -22, 6, 8, 20, 8);
    hall(12, 8.6, 2, 13, 4.6, 8, 2.2, 4); hall(-22, 8.6, 2, 10, 4, 7, 2, 3.4);
    for (const s of [-1, 1]) { b.box(s0, s * 35, 0, 11, 7, 8, 7); hall(s * 35, 8.6, 9, 9, 4, 9, 2, 3.6); }
    b.box(w, 0, 8.6, -5, 78, 3.6, 4, A).p4(r, 0, 12.2, -5, 80, 8, 0, 14.4, -5, 78, 0.4);
    hall(6, 8.6, -30, 28, 7, 16, 3.4, 7);
    for (let k = 0; k < 3; k++) b.box(s0, -8, 9.8 + k * 4, -16, 4.4 - k * 0.9, 3, 4.4 - k * 0.9).p4(s1, -8, 12.8 + k * 4, -16, 6.6 - k, 6.6 - k, -8, 13.8 + k * 4, -16, 3.6 - k * 0.8, 3.6 - k * 0.8);
    b.box(s1, -8, 8.6, -16, 6, 1.2, 6).beam(s1, -8, 21.8, -16, -8, 26, -16, 0.5);
    b.box(s0, 22, 8.6, -16, 6, 1.2, 6).box(s0, 22, 9.8, -16, 4, 3, 4).box(s1, 22, 12.8, -16, 6.6, 0.7, 6.6).lat(s0, 22, 13.5, -16, [[2.2, 0], [2.2, 2.4], [3, 2.6], [1.4, 3.6], [1.4, 5.6], [2.2, 5.8], [0.6, 7], [0.3, 10], [0, 10.4]], 8);
  }],
  kr_tumulos: [(b) => {
    // túmulos reales de Daereungwon: grandes montículos cubiertos de césped (el doble de Hwangnam, en el centro) y una puerta de teja
    const g = 0x6a9c46, g2 = 0x5f9040;
    b.dome(g, -8, 0, -6, 19, 13, 16).dome(g2, 9, 0, -8, 17.4, 12, 16).dome(g, 33, 0, 2, 12, 8, 14).dome(g2, -33, 0, 0, 13, 9, 14).dome(g, -19, 0, 15, 8, 5.4, 12).dome(g2, 20, 0, 16, 7, 4.6, 12);
    b.box(0xd9d2c0, 1, 0, 22, 8, 3.2, 2.2); eave(b, 0x3c4046, 1, 3.2, 22, 8, 2.2, 1.1, 1.8, 5);
  }, { plaza: 0x79a850 }],
  // Seúl
  kr_namsan: [(b) => {
    // torre N de Seúl, en la cima del monte Namsan: fuste de hormigón, mirador cilíndrico y mástil de antena rojo y blanco
    b.lat(0x4f7a40, 0, 0, 0, [[54, -3], [42, 12], [22, 21], [0, 23]], 12).cyl(0xd4d0c6, 0, 22, 0, 11, 5, 16, W);
    b.lat(0xdcd8ce, 0, 27, 0, [[4.8, 0], [3.8, 50]], 12).lat(0xc4ccd4, 0, 77, 0, [[3.8, 0], [8, 3], [8, 12], [6.4, 13.4], [6.4, 16], [3, 17]], 16, W).lat(0xe8e6e0, 0, 94, 0, [[3, 0], [2.2, 12]], 10);
    for (let k = 0; k < 6; k++) b.lat(k % 2 ? 0xf0eeea : 0xd8432a, 0, 106 + k * 6.5, 0, [[1.9 - k * 0.25, 0], [1.9 - (k + 1) * 0.25, 6.5]], 4);
    b.beam(0xf0eeea, 0, 145, 0, 0, 154, 0, 0.6, 1, 0.2);
  }, { plaza: 0 }],
  kr_gwanghwamun: [(b) => {
    // Gwanghwamun: basamento de granito con tres vanos en arco y pabellón de madera de dos pisos con doble tejado, entre los muros del palacio y con los dos haetae delante
    const s0 = 0xd8d2c4, s1 = 0xbcb4a4, w = 0x7a3428, g = 0x3f7a6a, r = 0x3a3e44, o = 0x2a2624;
    b.box(s0, 0, 0, 0, 52, 11, 18).box(s1, 0, 11, 8.4, 52, 1.8, 1.2).box(s1, 0, 11, -8.4, 52, 1.8, 1.2);
    for (const [x, ww, h] of [[0, 6, 5], [-13, 5, 4.2], [13, 5, 4.2]]) b.box(o, x, 0, 9.05, ww, h, 0.3, A).disc(o, x, h, 9.21, ww / 2, 0, A);
    b.box(w, 0, 11, 0, 38, 5, 11, A).box(g, 0, 16, 0, 39, 1, 12); eave(b, r, 0, 17, 0, 38, 11, 4, 3.4, 30, 7);
    b.box(w, 0, 20.4, 0, 29, 4, 7.6, A).box(g, 0, 24.4, 0, 30, 0.9, 8.6); eave(b, r, 0, 25.3, 0, 29, 7.6, 4, 6, 20);
    for (const s of [-1, 1]) b.box(s0, s * 34, 0, 0, 16, 8, 3).p4(r, s * 34, 8, 0, 16, 4.4, s * 34, 9.6, 0, 16, 0.4).box(s1, s * 20, 0, 22, 3, 2, 4.6).box(s1, s * 20, 2, 22.6, 2.4, 2.6, 3);
  }],
  kr_lotte: [(b) => {
    // Lotte World Tower: aguja de vidrio claro que se afila con suavidad y se abre arriba en dos hojas
    b.lat(0xa9c6da, 0, 0, 0, [[13.4, 0], [12.8, 36], [11.2, 84], [8.6, 128], [5.8, 162], [5, 172]], 8, W, { a0: Math.PI / 8, a1: Math.PI / 8 + TAU }).box(0xc8ccd0, 0, 0, 0, 44, 8, 40);
    for (const s of [-1, 1]) b.p4(0xc4dcec, s * 2.3, 172, 0, 3.6, 7, s * 1.3, 192, 0, 0.9, 2.6, W).beam(0xd4e6f2, s * 0.5, 8, 12.5, s * 0.5, 172, 4.7, 0.5);
  }],
  // Pyeongchang
  kr_alpensia: [(b) => {
    // trampolines de saltos de Alpensia: torre con mirador, las dos rampas de lanzamiento sobre pilares y las pistas de caída nevadas
    const c = 0xc8ccd0, d = 0x8a949e, sn = 0xf2f5f8;
    b.box(c, -50, 0, 1, 9, 62, 12).box(0x9ab8cc, -50, 62, 1, 15, 6, 16, W).box(d, -50, 68, 1, 16, 1, 17).beam(d, -50, 69, 1, -50, 78, 1, 0.6, 1);
    const slab = (col, z, w, x0, y0, x1, y1, t) => b.hex(col, [[x0, t ? y0 - t : -3, z - w], [x1, t ? y1 - t : -3, z - w], [x1, t ? y1 - t : -3, z + w], [x0, t ? y0 - t : -3, z + w], [x0, y0, z - w], [x1, y1, z - w], [x1, y1, z + w], [x0, y0, z + w]]);
    for (const [z, I, L] of [[-5, [[-46, 58], [-26, 40], [-8, 29], [8, 24]], [[10, 19], [36, 8], [62, 1.5], [96, 0.6]]], [7, [[-46, 46], [-28, 33], [-12, 25], [2, 21]], [[4, 17], [28, 7], [52, 1.5], [96, 0.6]]]]) {
      for (let k = 0; k < 3; k++) { slab(sn, z, 2.6, I[k][0], I[k][1], I[k + 1][0], I[k + 1][1], 1.6); b.box(d, I[k + 1][0], 0, z, 1.4, I[k + 1][1] - 1.6, 1.4); slab(sn, z, 4.6, L[k][0], L[k][1], L[k + 1][0], L[k + 1][1], 0); }
    }
    b.box(c, 34, 0, -16, 5, 15, 5).box(0x9ab8cc, 34, 15, -16, 7, 3.4, 6, W);
  }, { plaza: 0xe6eaf0 }],
  kr_woljeongsa: [(b) => {
    // pagoda octogonal de nueve pisos de Woljeongsa, con remate de bronce dorado, delante de la sala principal del templo
    const s0 = 0xb4ae9e, s1 = 0x9a9484;
    b.at(0, 0, 14, 2.8, (q) => {
      q.lat(s1, 0, 0, 0, [[3.6, 0], [3.6, 0.6], [3, 0.6], [3, 1.3], [2.5, 1.3], [2.5, 2], [0, 2]], 8);
      let y = 2;
      for (let i = 0; i < 9; i++) { const r = 1.9 - i * 0.12, h = 1.25 - i * 0.05; q.lat(s0, 0, y, 0, [[r * 0.78, 0], [r * 0.78, h * 0.6]], 8).lat(s1, 0, y + h * 0.6, 0, [[r * 0.7, 0], [r * 1.3, 0.1], [r * 0.8, h * 0.4], [0, h * 0.4]], 8); y += h; }
      q.lat(GOLD, 0, y, 0, [[0.5, 0], [0.7, 0.5], [0.25, 1.2], [0.5, 1.8], [0.15, 2.6], [0, 3.6]], 8, 1);
    });
    b.box(s1, 0, 0, -16, 40, 2.4, 22).box(0x7a3428, 0, 2.4, -16, 32, 8, 15, A).box(0x3f7a6a, 0, 10.4, -16, 33, 1, 16); eave(b, 0x3c4046, 0, 11.4, -16, 32, 15, 3.6, 7.4, 21);
    b.p4(0xf2f5f8, 0, 14.6, -16, 27, 12.6, 0, 19, -16, 21, 0.5);
  }, { plaza: 0xe6eaf0 }],
};
