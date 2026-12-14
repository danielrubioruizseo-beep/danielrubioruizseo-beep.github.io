// Monumentos de América (segunda parte). Cada entrada: id: [(b) => { …piezas… }, opciones]. Medidas en metros, origen en el
// suelo y fachada principal mirando a +Z. Opciones: sea (va sobre el agua, en el lado del mar), plaza (color del suelo
// que lo rodea; 0 = sin plaza). Piezas y colores: ver monkit.js; ejemplos: monuments.js.
import { TAU, DIRS, STONE, SAND, WHITE, GREY, DARK, BRICK, ROOF, SLATE, COPPER, GOLD, GLASS, GLASSD, CONC, ROCK, WOOD, VERM, LIGHT, W, A, lattice, wheel, nave, tower, sphinx } from '../monkit.js';

const CU = 0x5f9c88;      // cobre verde de los tejados
// Perfil de cúpula (cuarto de elipse) de radio r y altura h, para lat
const arc = (r, h, n = 5) => Array.from({ length: n + 1 }, (_, k) => [r * Math.cos(k / n * Math.PI / 2), h * Math.sin(k / n * Math.PI / 2)]);
// Filas de ventanas de un cuerpo de fábrica (w × d, centrado en x, z): n franjas acristaladas algo salientes desde la altura y0,
// para que el muro conserve su color entre ellas
const belts = (b, col, x, y0, z, w, d, n, dy = 5, h = 2.6) => { for (let k = 0; k < n; k++) b.box(col, x, y0 + k * dy, z, w + 0.5, h, d + 0.5, W); };

export default {
  // ───────── Chile ─────────
  // Antofagasta
  cl_portada: [(b) => {
    // La Portada: arco natural de roca en el mar, con la base oscura y los estratos claros encima
    const dk = 0x5e5248, a = 0xc9ad80, c = 0xe2d2aa;
    for (const s of [-1, 1]) {
      b.p4(dk, s * 25, -4, 0, 28, 30, s * 24, 10, 0, 23, 26).p4(a, s * 24, 10, 0, 23, 26, s * 22, 30, 0, 21, 24);
      b.p4(a, s * 11.5, 20, 0, 2, 23, s * 7, 30, 0, 12, 23);
    }
    b.p4(c, 0, 30, 0, 65, 24, 0, 39, 0, 58, 21).p4(a, 0, 39, 0, 58, 21, -3, 44, 0, 40, 17);
    b.lat(dk, -50, -4, 8, [[9, 0], [6, 8], [0, 10]], 7).lat(dk, 52, -4, -9, [[7, 0], [4, 6], [0, 8]], 7);
  }, { sea: 1 }],
  cl_mano: [(b) => b.at(0, 0, 0, 3, (q) => {
    // Mano del Desierto: mano de hormigón que sale de la arena (palma, cuatro dedos y el pulgar)
    const c = 0xc8a47c, d = 0xb89268;
    q.p4(c, 0, 0, 0, 5.4, 2.6, 0.2, 5, 0, 6.6, 2.4);
    for (const [x, h, w] of [[-2.5, 3.6, 1.3], [-0.85, 5.3, 1.45], [0.85, 5.7, 1.45], [2.5, 4.7, 1.35]])
      q.p4(c, x, 5, 0, w, 1.8, x * 1.1, 5 + h * 0.55, 0.15, w * 0.95, 1.7).p4(d, x * 1.1, 5 + h * 0.55, 0.15, w * 0.95, 1.7, x * 1.18, 5 + h, 0.45, w * 0.8, 1.4);
    q.p4(c, -3.1, 1.4, 0.3, 1.8, 1.9, -4.5, 4.2, 0.8, 1.5, 1.6).p4(d, -4.5, 4.2, 0.8, 1.5, 1.6, -4.9, 6.3, 1.1, 1.1, 1.2);
  }), { plaza: 0xd3b27c }],
  // Valparaíso
  cl_ascensor: [(b) => {
    // ascensor (funicular) de Valparaíso: ladera con casas de colores, dos vías inclinadas con sus cabinas y la estación alta
    const tin = [0xe8b83a, 0xd9543a, 0x3f7fc0, 0x4aa880, 0xe88a3a, 0xd97aa0, 0xf0e6d0, 0x8a5ac0], yz = (t) => [36 * t, 30 - 35 * t];
    b.p4(0x7a8450, 0, -3, 0, 84, 66, 0, 36, -19, 84, 28).p4(CONC, 0, 0.3, 30.3, 9.4, 1, 0, 36.3, -4.7, 9.4, 1);
    for (const x of [-2.6, 2.6]) for (const s of [-0.75, 0.75]) b.beam(0x3a3a3c, x + s, 1, 30, x + s, 37, -5, 0.35);
    [[-2.6, 0.7, 0xc23a2e], [2.6, 0.22, 0xd9a23a]].forEach(([x, t, col]) => { const [y, z] = yz(t); b.box(col, x, y + 1.4, z, 4, 4.6, 5.6).box(col, x, y + 3.4, z, 4.3, 1.6, 5.9, W).box(0x4a3a30, x, y + 6, z, 4.4, 0.5, 6); });
    b.box(0xf0e6d0, 0, 36, -13, 18, 8, 12).box(0xf0e6d0, 0, 39, -13, 18.5, 2.6, 12.5, W).p4(0xa8553c, 0, 44, -13, 19, 13, 0, 47.5, -13, 19, 0.3).box(0xe8b83a, 0, -1, 34, 13, 7, 6, A);
    let k = 0;
    for (const x of [-35, -23.5, -12, 12, 23.5, 35]) for (const t of [0.16, 0.48, 0.8]) {
      const [y, z] = yz(t + (k % 2) * 0.07);
      b.box(tin[k % 8], x, y - 4, z - 1, 9.6, 12, 9).box(tin[k % 8], x, y + 3.6, z - 1, 10, 2.4, 9.4, W).box(tin[k % 8], x, y - 0.6, z - 1, 10, 2.4, 9.4, W).p4(0x6a4a3a, x, y + 8, z - 1, 10.2, 9.6, x, y + 10.2, z - 1, 10.2, 0.3); k++;
    }
  }],
  cl_armada: [(b) => {
    // edificio de la Armada (plaza Sotomayor): palacio gris azulado con torre central de reloj y, delante, el monumento a los Héroes de Iquique
    const c = 0x8fa4b6, d = 0xe2e6e8, r = 0x46525e;
    b.box(c, 0, 0, -6, 64, 22, 22).box(d, 0, 22, -6, 65, 1.2, 23).p4(r, 0, 23.2, -6, 64, 22, 0, 28.5, -6, 56, 13);
    belts(b, c, 0, 2.6, -6, 64, 22, 4);
    for (const s of [-1, 1]) { belts(b, c, s * 27, 2.6, -4, 12, 25, 5, 4.7); b.box(c, s * 27, 0, -4, 12, 26, 25).box(d, s * 27, 26, -4, 13, 1, 26).p4(r, s * 27, 27, -4, 12.4, 25, s * 27, 34, -4, 5.5, 16); }
    b.box(c, 0, 0, 3, 14, 34, 12, A).box(d, 0, 34, 3, 15.2, 1.2, 13.2).box(c, 0, 35.2, 3, 10, 8, 10).disc(WHITE, 0, 39.4, 8.1, 2.7, 0, 1);
    b.p4(r, 0, 43.2, 3, 11, 11, 0, 51, 3, 4, 4).beam(GREY, 0, 51, 3, 0, 60, 3, 0.5).box(0xc0392b, 2.4, 55.5, 3, 4.4, 1.5, 0.2).box(WHITE, 3.1, 57, 3, 3, 1.5, 0.2).box(0x2c4a9a, 0.9, 57, 3, 1.4, 1.5, 0.24);
    b.box(STONE, 0, 0, 27, 13, 4, 13).box(STONE, 0, 4, 27, 6.5, 9, 6.5).box(0x56665a, 0, 13, 27, 1.8, 4.4, 1.5).box(0x56665a, 0, 17.4, 27, 1.2, 1.3, 1.2);
    for (const s of [-1, 1]) b.box(0x56665a, s * 5, 4, 27, 1.5, 3.4, 1.4);
  }],
  // Santiago
  cl_costanera: [(b) => {
    // Gran Torre Santiago: torre de vidrio que se afina hacia una corona calada
    const g = 0x86aecb, f = 0xc4d8e6, hw = (y) => 15.2 - (y - 10) * 0.0259;
    b.box(CONC, 0, 0, 0, 58, 10, 46, W).p4(g, 0, 10, 0, 30, 30, 0, 150, 0, 23, 23, W).box(0x5f7f9a, 0, 150, 0, 14, 12, 14, W);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.p4(f, sx * 15.2, 10, sz * 15.2, 1.6, 1.6, sx * 11, 172, sz * 11, 1.2, 1.2);
    for (const y of [157, 164.5, 171]) for (const s of [-1, 1]) b.box(f, 0, y, s * hw(y), 2 * hw(y), 1, 0.9).box(f, s * hw(y), y, 0, 0.9, 1, 2 * hw(y));
  }],
  cl_moneda: [(b) => {
    // palacio de La Moneda: palacio neoclásico bajo y muy ancho, con el cuerpo central más alto, balaustrada y la bandera
    const c = 0xeae5d6, d = 0xcdc6b2;
    b.box(c, 0, 0, 0, 92, 13, 26).box(d, 0, 13, 0, 93, 1, 27);
    b.box(c, 0, 0, 2, 38, 19, 26).box(d, 0, 19, 2, 39, 1.2, 27).box(c, 0, 20.2, 2, 21, 4.6, 24).box(d, 0, 24.8, 2, 22, 0.8, 25);
    belts(b, c, 0, 2.4, 0, 92, 26, 2, 5.4, 3); belts(b, c, 0, 13.4, 2, 38, 26, 1, 5, 3);
    for (const s of [-1, 1]) { b.box(c, s * 40, 0, 1, 14, 16, 27).box(d, s * 40, 16, 1, 15, 1, 28); belts(b, c, s * 40, 2.4, 1, 14, 27, 3, 4.6, 2.8); }
    for (let x = -31; x <= 31; x += 4) if (Math.abs(x) > 20) b.box(d, x, 14, 13, 1, 1.7, 0.7);
    for (const x of [-16.5, -10.5, -4.4, 4.4, 10.5, 16.5]) b.box(d, x, 0, 15.3, 1.3, 19, 0.9);
    b.box(0x5c4a3a, 0, 0, 15.1, 5.4, 9, 0.3).beam(WHITE, 0, 25.6, 2, 0, 38, 2, 0.45);
    b.box(0xc0392b, 3.3, 32.6, 2, 6, 2, 0.2).box(WHITE, 4.3, 34.6, 2, 4, 2, 0.2).box(0x2c4a9a, 1.3, 34.6, 2, 2, 2, 0.24);
  }],
  cl_cristobal: [(b) => {
    // cerro San Cristóbal: loma arbolada con la Virgen blanca sobre su pedestal y una antena
    b.lat(0x5a7444, 0, 0, 0, [[52, -3], [38, 12], [20, 21], [0, 24]], 12, 0, { sx: 1.2 });
    b.at(0, 23, 0, 1.5, (q) => {
      q.lat(STONE, 0, 0, 0, [[7.5, 0], [6.4, 3], [4.6, 3], [3.8, 9], [4.8, 9], [4.8, 10.5], [0, 10.5]], 10);
      q.lat(WHITE, 0, 10.5, 0, [[3.2, 0], [2.7, 6], [2.3, 12], [1.2, 15], [0.9, 16], [1.4, 17.2], [1.3, 18.8], [0, 19.8]], 10, 0, { sz: 0.8 });
      for (const s of [-1, 1]) q.beam(WHITE, s * 1.8, 24, 0.3, s * 4.4, 19.6, 2.2, 1.2, 0, 0.7);
    });
    b.beam(0xd8432a, 30, 14, -10, 30, 32, -10, 1.6, 0, 1.1).beam(WHITE, 30, 32, -10, 30, 46, -10, 1.1, 0, 0.6).beam(0xd8432a, 30, 46, -10, 30, 56, -10, 0.6, 1, 0.3);
    b.box(STONE, -15, 19, 12, 10, 6, 8, A).pyr(ROOF, -15, 25, 12, 10.6, 8.6, 3.4);
  }],
  // Puerto Montt
  cl_pmcatedral: [(b) => {
    // catedral de Puerto Montt: templo de madera con pórtico de columnas y frontón, y la torre redonda de cúpula de cobre
    const c = 0xe6dcc4, d = 0xcbbf9f, r = 0x8a3a30;
    nave(b, c, r, 0, -10, 26, 16, 50, 7);
    b.box(d, 0, 0, 19, 28, 1.5, 8).box(d, 0, 14, 18.5, 27, 2, 8).p4(c, 0, 16, 18.5, 27.6, 8.4, 0, 22.6, 18.5, 0.3, 8.4);
    for (let x = -11; x <= 11.1; x += 4.4) b.cyl(d, x, 1.5, 20.5, 1.2, 12.5, 8);
    b.box(0x5c4a3a, 0, 1.5, 15.1, 4.6, 7.5, 0.3);
    b.cyl(c, -13, 0, -30, 5.2, 27, 10, A).lat(d, -13, 27, -30, [[5.8, 0], [5.8, 1.2], [5.2, 1.2]], 10).dome(COPPER, -13, 28.2, -30, 5.2, 6, 10).beam(GOLD, -13, 34, -30, -13, 38.5, -30, 0.5, 1).beam(GOLD, -14.3, 37, -30, -11.7, 37, -30, 0.4, 1);
  }],
  cl_sentados: [(b) => b.at(0, 0, 0, 4.2, (q) => {
    // «Sentados frente al mar»: pareja gigante sentada en un poyo, mirando a la bahía
    const skin = 0xd9a47e;
    q.box(CONC, 0, 0, -0.6, 8, 1.6, 2.8);
    [[-1.55, 0x3a5a8a, 0x2c3440, 0x3a2a20], [1.55, 0xc23a3a, 0xe6dcc8, 0x6a3a20]].forEach(([x, top, legs, hair]) => {
      q.box(legs, x, 1.6, 0.7, 2.3, 1.05, 3.2).box(legs, x, 0, 1.85, 2.1, 1.7, 0.95).box(0x2a2a2c, x, 0, 2.6, 2.1, 0.5, 1.3);
      q.p4(top, x, 1.6, -0.6, 2.7, 1.9, x * 0.8, 5, -0.6, 3, 1.8).box(skin, x * 0.72, 5, -0.5, 1.35, 1.5, 1.35).box(hair, x * 0.72, 6.2, -0.7, 1.5, 0.55, 1.5);
      q.beam(top, x * 1.85, 4.5, -0.4, x * 1.6, 2.9, 1, 0.85).box(skin, x * 1.55, 2.6, 1.3, 0.8, 0.5, 0.8);
    });
    q.beam(0x3a5a8a, -0.6, 4.6, -1.5, 2.6, 4.3, -1.5, 0.85);
  })],

  // ───────── Argentina ─────────
  // Bariloche
  ar_civico: [(b) => {
    // Centro Cívico de Bariloche: edificios de piedra y troncos en U, con tejados de pizarra, la torre del reloj y la estatua ecuestre en la plaza
    const st = 0x9c9c8c, w = 0x6e4c36, r = 0x48525a, br = 0x4a5a50;
    b.box(st, 0, 0, -20, 72, 10, 14, A).box(w, 0, 10, -20, 72, 4, 14, W).p4(r, 0, 14, -20, 74, 17, 0, 21.5, -20, 72, 0.4);
    for (const s of [-1, 1]) b.box(st, s * 30, 0, 3, 14, 9, 34, A).box(w, s * 30, 9, 3, 14, 4, 34, W).p4(r, s * 30, 13, 3, 16.6, 36, s * 30, 20, 3, 0.4, 34);
    b.box(st, 12, 0, -13, 9, 31, 9).disc(WHITE, 12, 25, -8.4, 2.5, 0, 1).disc(WHITE, 16.6, 25, -13, 2.5, 1, 1).p4(r, 12, 31, -13, 11, 11, 12, 46, -13, 0.5, 0.5).beam(GOLD, 12, 46, -13, 12, 49, -13, 0.4, 1);
    b.box(STONE, 0, 0, 12, 5, 4.4, 9).box(br, 0, 6.2, 12, 1.7, 2.2, 5.4).box(br, 0, 8, 14.6, 1.2, 2.2, 1.6).box(br, 0, 8.4, 11.6, 1.3, 2.8, 1.3).box(br, 0, 11.2, 11.6, 1, 1, 1);
    for (const z of [10, 14]) b.box(br, 0, 4.4, z, 1.5, 1.8, 0.7);
  }],
  ar_catbariloche: [(b) => {
    // catedral de Bariloche: templo neogótico de piedra clara con crucero, ábside y una torre de aguja muy alta
    const c = 0xcfccc0, r = 0x566a66;
    nave(b, c, r, 0, -8, 18, 20, 50, 9);
    b.box(c, 0, 0, -14, 42, 18, 13, A).p4(r, 0, 18, -14, 43, 14, 0, 26, -14, 43, 0.3);
    b.lat(c, 0, 0, -33, [[9, 0], [9, 18]], 8, A, { a0: Math.PI, a1: TAU }).lat(r, 0, 18, -33, [[9.6, 0], [0, 8]], 8, 0, { a0: Math.PI, a1: TAU });
    b.box(c, 0, 0, 20, 10.5, 38, 10.5, A).disc(0x6a7a8a, 0, 27, 25.3, 2.6, 0, A).box(0x5c4a3a, 0, 0, 25.3, 4, 7.5, 0.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(c, sx * 4.6, 38, 20 + sz * 4.6, 1.8, 1.8, 9);
    b.p4(r, 0, 38, 20, 9, 9, 0, 70, 20, 0.3, 0.3).beam(GOLD, 0, 70, 20, 0, 75, 20, 0.5, 1).beam(GOLD, -1.4, 73, 20, 1.4, 73, 20, 0.4, 1);
  }],
  // Rosario
  ar_bandera: [(b) => {
    // Monumento a la Bandera: torre en la proa, escalinata del patio cívico y, al fondo, el propileo de columnas
    const c = 0xddd3bb, d = 0xc4b99d;
    b.p4(c, 0, 0, 30, 24, 34, 0, 9, 30, 19, 26).p4(c, 0, 0, 49, 12, 10, 0, 7, 46, 4, 3).box(c, 0, 9, 30, 11.5, 50, 11.5).box(d, 0, 59, 30, 13, 1.2, 13).box(c, 0, 60.2, 30, 9.4, 8, 9.4, A).p4(d, 0, 68.2, 30, 10, 10, 0, 72.5, 30, 5, 5);
    for (const k of [0, 1, 2, 3]) { const D = DIRS[k]; b.box(d, D[0] * 5.9, 9, 30 + D[2] * 5.9, D[0] ? 0.6 : 3.4, 50, D[0] ? 3.4 : 0.6); }
    for (let k = 0; k < 4; k++) b.box(d, 0, 0, 2 - k * 5, 34, 1.6 + k * 1.3, 10 + (k === 3 ? 6 : 0));
    b.box(c, 0, 0, -30, 46, 6.4, 22).box(GOLD, 0, 6.4, -30, 2, 3, 2, 1);
    for (let x = -20; x <= 20.1; x += 5) for (const z of [-21.5, -38.5]) b.box(c, x, 6.4, z, 1.8, 13, 1.8);
    for (const s of [-1, 1]) { for (const z of [-27, -33]) b.box(c, s * 20, 6.4, z, 1.8, 13, 1.8); b.box(d, s * 20, 19.4, -30, 3, 3, 20).box(d, 0, 19.4, -30 + s * 8.5, 43, 3, 3); }
  }],
  ar_macro: [(b) => {
    // silos de colores del puerto (museo de arte contemporáneo): ocho cilindros de hormigón pintados y la torre del elevador
    const cols = [0xe86a8a, 0xf0a03a, 0x4ab0c8, 0x7ac04a, 0xd8432a, 0x8a5ac0, 0xf0d040, 0x3a8ad8];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.cyl(cols[i * 2 + j], (i - 1.5) * 8.6, 0, (j - 0.5) * 8.6, 4.5, 34, 12);
    b.box(CONC, 0, 34, 0, 35, 2.4, 18).box(0xd9d6cc, 0, 36.4, 0, 30, 4.4, 7, W).box(0xe8e4d8, -22.5, 0, 0, 9.6, 46, 17, W).box(0xb8b4aa, -22.5, 46, 0, 10.6, 1.2, 18).box(0x9cc0d8, -28, 4, 4, 2, 40, 5, W);
    b.box(CONC, 2, 0, 12, 60, 1.4, 12);
  }],
  // Mendoza
  ar_gloria: [(b) => {
    // cerro de la Gloria: loma con el monumento al Ejército de los Andes (peñasco, la Libertad alada con las cadenas rotas y el general a caballo)
    const br = 0x4f5a4c, rk = 0x9a9080;
    b.lat(0x6a7a48, 0, 0, 0, [[50, -3], [38, 8], [24, 14], [0, 16]], 12, 0, { sx: 1.2 });
    b.at(0, 15, 0, 1.6, (q) => {
      q.p4(rk, 0, 0, 0, 32, 26, 0, 7, 0, 25, 19).p4(0x8a8072, 0, 7, -2, 17, 14, -1, 20, -3, 9, 8);
      q.box(br, -1, 20, -3, 2.8, 6.4, 2.4).box(br, -1, 26.4, -3, 1.7, 1.9, 1.7);
      for (const s of [-1, 1]) q.beam(br, -1 + s * 1.2, 25.4, -3, -1 + s * 3.8, 31.5, -3, 1, 0, 0.6).p4(br, -1 + s * 2.4, 21.5, -4.6, 2.6, 0.6, -1 + s * 6, 28.5, -5.6, 5.4, 0.4);
      q.box(rk, 0, 7, 10.5, 7, 3, 10).box(br, 0, 12, 10.5, 1.8, 2.4, 6).box(br, 0, 13.8, 13.6, 1.3, 2.6, 1.7).box(br, 0, 14.2, 10, 1.4, 3, 1.4).box(br, 0, 17.2, 10, 1.1, 1.1, 1.1);
      for (const z of [8.4, 12.6]) q.box(br, 0, 10, z, 1.6, 2, 0.7);
    });
  }],
  ar_portones: [(b) => b.at(0, 0, 0, 2.6, (q) => {
    // portones del parque General San Martín: tres rejas de hierro entre pilares con farolas; la central, coronada por el escudo y un cóndor
    const ir = 0x2a2e30, st = 0xcfc6b0;
    for (const x of [-11, -4.2, 4.2, 11]) q.box(st, x, 0, 0, 1.7, 6.5, 1.7).box(st, x, 6.5, 0, 2.1, 0.5, 2.1).box(ir, x, 7, 0, 0.25, 0.6, 0.25).box(LIGHT, x, 7.6, 0, 0.9, 1, 0.9, 1);
    for (let x = -3.2; x <= 3.21; x += 0.8) q.box(ir, x, 0, 0, 0.16, 8 - x * x * 0.17, 0.16);
    for (const s of [-1, 1]) for (let x = 5.3; x <= 10; x += 0.78) q.box(ir, s * x, 0, 0, 0.16, 5.4 + Math.sin((x - 5.3) / 4.7 * Math.PI) * 0.8, 0.16);
    for (const y of [0.3, 3.2, 5.2]) q.box(ir, 0, y, 0, 20.4, 0.22, 0.2);
    q.p4(ir, 0, 7.6, 0, 6.6, 0.24, 0, 10.2, 0, 1.6, 0.24).box(GOLD, 0, 8, 0.2, 1.3, 1.6, 0.16, 1).box(ir, 0, 10.2, 0, 0.8, 1, 0.6);
    for (const s of [-1, 1]) q.beam(ir, 0, 10.9, 0, s * 2.4, 11.7, 0, 0.55, 0, 0.2).box(st, s * 13.4, 0, 0, 3.2, 2.2, 1.2);
  })],
  // Buenos Aires
  ar_obelisco: [(b) => {
    // Obelisco: aguja blanca de cuatro caras en el centro de una plazoleta ovalada
    b.lat(0x6f8a4a, 0, 0, 0, [[20, 0], [20, 0.8], [0, 0.8]], 20, 0, { sx: 1.4 }).box(CONC, 0, 0, 0, 17, 1.8, 17).p4(WHITE, 0, 1.8, 0, 7.6, 7.6, 0, 68, 0, 4, 4).pyr(WHITE, 0, 68, 0, 4, 4, 5);
    for (const k of [0, 1, 2, 3]) { const D = DIRS[k]; b.box(DARK, D[0] * 2.05, 64.6, D[2] * 2.05, D[0] ? 0.2 : 0.9, 1.4, D[0] ? 0.9 : 0.2).box(DARK, D[0] * 3.75, 1.8, D[2] * 3.75, D[0] ? 0.2 : 1.6, 3, D[0] ? 1.6 : 0.2); }
  }],
  ar_rosada: [(b) => {
    // Casa Rosada: palacio rosa con el gran arco central, cuerpos laterales con logias y mansardas de pizarra
    const c = 0xe2a092, d = 0xf2dccf, r = 0x66666e, dk = 0x6a4038;
    b.box(c, 0, 0, 0, 84, 18, 28).box(d, 0, 18, 0, 85, 1.2, 29).box(c, 0, 19.2, 0, 80, 3, 26);
    belts(b, c, 0, 2.4, 0, 84, 28, 3, 5.2, 3.2);
    b.box(c, 0, 0, 13, 17, 25, 7).box(dk, 0, 0, 16.6, 7.4, 13, 0.3, A).disc(dk, 0, 13, 16.7, 3.7, 0, A).box(d, 0, 25, 13, 18, 1, 8).p4(d, 0, 26, 13, 18, 8, 0, 30, 13, 0.3, 8);
    for (const s of [-1, 1]) {
      belts(b, c, s * 33, 2.4, 3, 19, 31, 4, 5, 3);
      b.box(c, s * 33, 0, 3, 19, 22, 31).box(d, s * 33, 22, 3, 20, 1.2, 32).p4(r, s * 33, 23.2, 3, 15, 25, s * 33, 28.5, 3, 8, 13);
      for (let x = 12; x <= 22; x += 3.4) b.box(d, s * x, 0, 14.3, 1, 18, 0.7);
    }
    b.beam(WHITE, 0, 30, 13, 0, 41, 13, 0.4).box(0x7fb4e0, 2.8, 38.6, 13, 5, 1, 0.2).box(WHITE, 2.8, 37.6, 13, 5, 1, 0.22).box(0x7fb4e0, 2.8, 36.6, 13, 5, 1, 0.2);
  }],
  ar_floralis: [(b) => b.at(0, 0, 0, 2.5, (q) => {
    // Floralis Genérica: flor de acero de seis pétalos sobre un estanque redondo
    const st = 0xc4cad2, sh = 0xa2aab4;
    q.cyl(0x8a9a9a, 0, 0, 0, 15, 0.5, 20).cyl(0x4a7a9a, 0, 0.5, 0, 13.8, 0.15, 20).cyl(sh, 0, 0, 0, 2.2, 5, 10);
    const pt = (a, r, y, w, t) => { const c = Math.cos(a), s = Math.sin(a); return [[r * c + s * w, y - t, r * s - c * w], [r * c - s * w, y - t, r * s + c * w], [r * c - s * w, y + t, r * s + c * w], [r * c + s * w, y + t, r * s - c * w]]; };
    for (let j = 0; j < 6; j++) {
      const a = j / 6 * TAU + 0.26;
      q.hex(st, [...pt(a, 1.6, 4.6, 1.4, 0.3), ...pt(a, 7.5, 10.5, 4.6, 0.3)]).hex(j % 2 ? st : sh, [...pt(a, 7.5, 10.5, 4.6, 0.3), ...pt(a, 12, 19, 1.2, 0.25)]);
    }
    for (let j = 0; j < 4; j++) { const a = j / 4 * TAU; q.beam(0xdde0e6, 0, 5, 0, Math.cos(a) * 1.6, 12.5, Math.sin(a) * 1.6, 0.35); }
  }), { plaza: 0x6f8a4a }],

  // ───────── Brasil ─────────
  // Manaos
  br_amazonas: [(b) => {
    // Teatro Amazonas: teatro rosa de columnas y frontones blancos, con la cúpula de azulejos verdes, amarillos y azules
    const c = 0xe2a4a0, d = 0xf2ece0, g = [0x2f8a4a, 0xe8c030, 0x2f5aa8, 0xe8c030];
    b.box(d, 0, 0, 0, 52, 3, 72).box(c, 0, 3, -4, 40, 20, 54).box(d, 0, 23, -4, 41.4, 1.2, 55.4);
    belts(b, c, 0, 6, -4, 40, 54, 3, 5.6, 3.4);
    b.box(c, 0, 3, 25, 26, 24, 7, A).box(d, 0, 27, 25, 27.4, 1, 8).p4(d, 0, 28, 25, 27.4, 8, 0, 33, 25, 0.3, 8);
    for (const x of [-11.4, -6.8, -2.3, 2.3, 6.8, 11.4]) b.box(d, x, 3, 28.7, 1.3, 24, 0.9);
    b.cyl(d, 0, 24.2, -6, 13, 6, 16, A);
    for (let j = 0; j < 16; j++) b.lat(g[j % 4], 0, 30.2, -6, arc(13.4, 13), 1, 0, { a0: j / 16 * TAU, a1: (j + 1) / 16 * TAU });
    b.cyl(d, 0, 42.6, -6, 2, 3.4, 8).dome(GOLD, 0, 46, -6, 2.2, 2.4, 8, 1);
  }],
  br_arena: [(b) => b.at(0, 0, 0, 0.9, (q) => {
    // Arena da Amazônia: estadio envuelto en una celosía blanca de rombos, como un cesto indígena
    const w = 0xf2f2ee, P = (a, r, y) => [Math.cos(a) * r * 1.25, y, Math.sin(a) * r];
    q.lat(0xc2c8ce, 0, 0, 0, [[30, 0], [37, 15], [35, 21], [25, 22], [20, 8], [20, 1]], 20, 0, { sx: 1.25 }).lat(0x4a9a4a, 0, 0, 0, [[20, 1], [0, 1]], 20, 0, { sx: 1.25 });
    for (let j = 0; j < 20; j++) for (const s of [-1, 1]) {
      const a0 = j / 20 * TAU, a1 = a0 + s * TAU / 20, p0 = P(a0, 30.5, 0), p1 = P(a1, 37.7, 15), p2 = P(a1 + s * TAU / 40, 35.6, 21.4);
      q.beam(w, ...p0, ...p1, 1).beam(w, ...p1, ...p2, 0.9);
    }
  })],
  // Brasilia
  br_catedral: [(b) => {
    // catedral de Brasilia: corona de dieciséis costillas blancas de hormigón con vidrieras entre ellas; a un lado, el campanario
    const w = 0xf2f0ea;
    b.lat(0x5f94c4, 0, 0, 0, [[29, 0], [11, 25], [15.5, 38]], 16, W).lat(w, 0, 0, 0, [[11, 25], [11, 27], [0, 27]], 16);
    for (let j = 0; j < 16; j++) { const a = j / 16 * TAU, c = Math.cos(a), s = Math.sin(a); b.beam(w, 31.5 * c, 0, 31.5 * s, 11.8 * c, 25, 11.8 * s, 2.8, 0, 1.7).beam(w, 11.8 * c, 25, 11.8 * s, 17.6 * c, 40, 17.6 * s, 1.7, 0, 0.7); }
    b.beam(w, 0, 27, 0, 0, 33, 0, 0.5).beam(w, -1.6, 31, 0, 1.6, 31, 0, 0.4);
    b.box(w, 42, 0, 20, 1.8, 19, 1.8).box(w, 42, 19, 20, 15, 1.5, 1.8);
    for (const x of [-5, -1.7, 1.7, 5]) b.box(0x8a6a3a, 42 + x, 16.4, 20, 1.5, 2.2, 1.5);
  }, { plaza: 0xc8c4b8 }],
  br_congreso: [(b) => {
    // Congreso Nacional: plataforma blanca con la cúpula del Senado, el cuenco de la Cámara y las dos torres gemelas unidas por un puente
    const w = 0xf0eee8, g = 0x86a8bc;
    b.box(w, 0, 0, 0, 120, 7, 40).p4(w, 0, 0, 29, 16, 18, 0, 7, 20.5, 16, 1);
    for (const s of [-1, 1]) b.box(w, s * 7, 0, -30, 10, 86, 15).box(g, s * 7, 7, -22.4, 8.4, 77, 0.3, W).box(g, s * 7, 7, -37.6, 8.4, 77, 0.3, W);
    b.box(w, 0, 38, -30, 4, 8, 9, W);
    b.dome(w, -34, 7, 1, 15, 9, 16).lat(w, 36, 7, 1, [[9, 0], [21, 10.5], [20.2, 10.5], [8.6, 1], [0, 1]], 16);
  }, { plaza: 0xc8c4b8 }],
  // São Paulo
  br_masp: [(b) => {
    // Museo de Arte de São Paulo: caja de vidrio colgada de dos pórticos rojos sobre un gran vano libre
    const r = 0xc4302a, sl = 0xd9d6cc;
    b.box(CONC, 0, 0, 0, 72, 1.2, 36).box(0x3a4654, 0, 9.4, 0, 56, 10.4, 24, W).box(sl, 0, 8.6, 0, 57, 0.8, 25).box(sl, 0, 19.8, 0, 57, 0.8, 25);
    for (const z of [-9, 9]) { b.box(r, 0, 21.4, z, 64.4, 3, 2.8); for (const s of [-1, 1]) b.box(r, s * 30.8, 1.2, z, 2.8, 20.2, 2.8); }
  }],
  br_copan: [(b) => {
    // edificio Copan: lámina de hormigón de planta ondulada, con las bandas horizontales de los parasoles
    const c = 0xdcd9ce, d = 0xa9a9a0, n = 8, H = 98, P = (i, e) => { const x = (i / n - 0.5) * 64, z = Math.sin(i / n * TAU) * 9; return [[x, z - e], [x, z + e]]; };
    const seg = (col, i, y0, y1, e, g) => { const [a0, a1] = P(i, e), [b0, b1] = P(i + 1, e); b.hex(col, [[a0[0], y0, a0[1]], [b0[0], y0, b0[1]], [b1[0], y0, b1[1]], [a1[0], y0, a1[1]], [a0[0], y1, a0[1]], [b0[0], y1, b0[1]], [b1[0], y1, b1[1]], [a1[0], y1, a1[1]]], g); };
    for (let i = 0; i < n; i++) { seg(c, i, 8, H, 6, 0); for (let y = 12; y < H - 4; y += 7) seg(0x566270, i, y, y + 3.4, 6.25, W); }
    b.box(CONC, 0, 0, 0, 72, 8, 36, A).box(d, 0, H, 0, 16, 4, 8);
  }],
  // Río de Janeiro
  br_cristo: [(b) => {
    // Cristo Redentor en lo alto del Corcovado: peñón cubierto de selva, pedestal y la estatua con los brazos abiertos (iluminada de noche)
    const st = 0xdcdacc;
    b.lat(0x3f6a38, 0, 0, 0, [[56, -3], [44, 16], [30, 34], [0, 40]], 12, 0, { sx: 1.2 }).lat(0x6e665a, 4, 0, -2, [[30, 20], [20, 42], [10, 54], [0, 57]], 9);
    b.at(4, 55, -2, 1.35, (q) => {
      q.box(0x8a857a, 0, 0, 0, 7.4, 9, 7.4).p4(st, 0, 9, 0, 5.4, 3.8, 0, 31, 0, 4.4, 3.2, 1).box(st, 0, 31, 0, 2.8, 1.2, 2.6, 1).box(st, 0, 32.2, 0.3, 2.8, 3.6, 3, 1);
      for (const s of [-1, 1]) q.beam(st, s * 1.5, 29.2, 0, s * 14.5, 29.6, 0, 2.8, 1, 1.6).p4(st, s * 6.6, 22.5, 0, 1, 2, s * 6.6, 28.4, 0, 11.6, 2.2, 1);
    });
  }, { plaza: 0 }],
  br_pan: [(b) => {
    // Pan de Azúcar: el gran peñón de granito sobre la bahía, el morro de Urca y el teleférico entre los dos
    const rk = 0x7c7064, gr = 0x3f6a38;
    b.lat(gr, 0, 0, 0, [[40, -4], [34, 10], [27, 24], [0, 27]], 12, 0, { sx: 1.25 }).lat(rk, 0, 0, 0, [[29, 6], [27, 34], [21, 58], [12, 76], [0, 86]], 12, 0, { sx: 1.25 });
    b.lat(gr, -72, 0, 4, [[32, -4], [27, 14], [17, 30], [0, 36]], 11, 0, { sx: 1.3 }).lat(rk, -70, 0, 4, [[15, 22], [9, 34], [0, 38]], 9, 0, { sx: 1.3 });
    b.box(WHITE, -2, 85, 0, 6, 3, 5, W).box(WHITE, -68, 37, 4, 6, 3, 5, W).beam(0x2a2a2c, -66, 39.5, 4, -4, 87.5, 0, 0.35).box(0xe8c030, -36, 57.4, 2.2, 4, 2.6, 2.6, W);
  }, { sea: 1 }],
  br_lapa: [(b) => {
    // Arcos da Lapa: acueducto blanco de dos pisos de arcos, con el tranvía amarillo por encima
    const c = 0xf0ece0, n = 8, w = 8.4;
    for (let i = 0; i <= n; i++) b.box(c, (i - n / 2) * w, 0, 0, 2.6, 17, 4.4);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * w;
      for (const y of [6.2, 14.4]) for (const s of [-1, 1]) b.p4(c, x + s * 2.7, y, 0, 0.4, 4.2, x + s * 1.45, y + 2.6, 0, 2.9, 4.2);
      b.box(c, x, 8.8, 0, w - 2.6, 1.6, 4.2);
    }
    b.box(c, 0, 17, 0, n * w + 3, 1.6, 4.8).box(0x6a6a66, 0, 18.6, 0, n * w + 3, 0.25, 2.2).box(0xe8b830, -8, 18.85, 0, 7, 2.4, 2, W).box(0x4a3a2a, -8, 21.25, 0, 7.6, 0.3, 2.4);
  }],

  // ───────── Canadá ─────────
  // Quebec
  ca_frontenac: [(b) => {
    // Château Frontenac: gran hotel-castillo de ladrillo con tejados empinados de cobre verde, torre central y torreones
    const br = 0xb4683f, st = 0xb8b0a0;
    b.box(0x8a8478, 0, 0, 2, 104, 5, 46);
    belts(b, br, 0, 17, 0, 24, 24, 8, 5.4);
    b.box(st, 0, 5, 0, 24, 10, 24).box(br, 0, 15, 0, 24, 46, 24).p4(CU, 0, 61, 0, 25, 25, 0, 80, 0, 8, 8).box(CU, 0, 80, 0, 5, 3, 5).beam(GREY, 0, 83, 0, 0, 91, 0, 0.4);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(br, sx * 12, 15, sz * 12, 2.8, 47, 8).cone(CU, sx * 12, 62, sz * 12, 3.5, 9, 8);
    belts(b, br, -30, 14.6, 6, 38, 18, 4, 4.8); belts(b, br, 28, 14.6, -8, 32, 18, 3, 4.8);
    b.box(st, -30, 5, 6, 38, 8, 18).box(br, -30, 13, 6, 38, 20, 18).p4(CU, -30, 33, 6, 39, 19, -30, 45, 6, 37, 0.4);
    b.box(st, 28, 5, -8, 32, 8, 18).box(br, 28, 13, -8, 32, 16, 18).p4(CU, 28, 29, -8, 33, 19, 28, 40, -8, 31, 0.4);
    for (const [x, z, r, h] of [[-49, 15, 6, 34], [-12, 15, 4.4, 30], [44, 1, 5.4, 30], [44, -17, 4.4, 26]]) b.cyl(br, x, 5, z, r, h, 10).cone(CU, x, 5 + h, z, r + 0.8, r * 2.6, 10);
    for (const x of [-42, -34, -26, -18]) b.box(br, x, 33, 14.6, 3, 4, 1.5).pyr(CU, x, 37, 14.6, 3.4, 1.9, 3);
  }],
  ca_stlouis: [(b) => b.at(0, 0, 0, 1.4, (q) => {
    // puerta de San Luis: arco en la muralla de piedra, con almenas, cuerpo de guardia y torreones de tejado cónico
    const st = 0x9c968a, d = 0x857f74;
    for (const s of [-1, 1]) q.box(st, s * 20, 0, 0, 20, 9, 6).box(st, s * 7.5, 0, 0, 6, 16, 9).p4(st, s * 4.3, 9.5, 0, 0.5, 9, s * 2.3, 12.5, 0, 4.6, 9);
    for (let x = -28.6; x <= 28.61; x += 3.4) if (Math.abs(x) > 11) q.box(st, x, 9, 2.4, 1.7, 1.3, 1.2);
    q.box(st, 0, 12.5, 0, 9, 3.5, 9).box(d, 0, 16, 0, 22, 1, 10).box(st, 0, 17, -1, 12, 4, 6, A).p4(CU, 0, 21, -1, 13, 7, 0, 25, -1, 13, 0.3);
    for (let x = -9.6; x <= 9.61; x += 3.2) q.box(st, x, 17, 4, 1.6, 1.4, 1.2);
    q.cyl(st, 13, 0, 3, 3.6, 22, 10).cone(CU, 13, 22, 3, 4.4, 8, 10).beam(GOLD, 13, 30, 3, 13, 32.5, 3, 0.3, 1).cyl(st, -12.5, 0, 3, 2.6, 18.5, 10).cone(CU, -12.5, 18.5, 3, 3.2, 5, 10);
  })],
  // Montreal
  ca_olimpico: [(b) => {
    // Estadio Olímpico: cuenco de hormigón con costillas y la torre inclinada de la que cuelga la cubierta
    const c = 0xd4d0c4, r = 0xe8e6e0;
    b.lat(c, 0, 0, 0, [[40, 0], [46, 13], [44, 19]], 20, A, { sx: 1.2 }).lat(r, 0, 0, 0, [[44, 19], [30, 23], [12, 22], [0, 21]], 20, 0, { sx: 1.2 });
    for (let j = 0; j < 20; j++) { const a = (j + 0.5) / 20 * TAU, cx = Math.cos(a) * 1.2, s = Math.sin(a); b.beam(c, cx * 49, 0, s * 49, cx * 43, 20.5, s * 43, 2.2, 0, 1.4); }
    b.box(c, 0, 0, -52, 32, 12, 18).p4(c, 0, 0, -62, 22, 20, 0, 92, -16, 9, 7).box(0x8fb0c8, 0, 92, -16, 9.6, 3, 7.6, W);
    for (let k = -3; k <= 3; k++) b.beam(0x6a6a6a, 0, 90, -14, k * 6, 22.6, -3 + Math.abs(k) * 1.5, 0.4);
  }],
  ca_biosfera: [(b) => {
    // Biosfera: esfera geodésica de acero (pabellón de la Expo 67)
    const R = 31, n = 9, cy = 24, t = (k) => -0.72 + k * (Math.PI / 2 + 0.72) / n;
    for (let k = 0; k < n; k++) b.lat(k % 2 ? 0xa4bcc8 : 0xc0d4de, 0, cy, 0, [[R * Math.cos(t(k)), R * Math.sin(t(k))], [R * Math.cos(t(k + 1)), R * Math.sin(t(k + 1))]], 9, W);
    b.cyl(CONC, 0, 0, 0, 26, 4, 14);
  }],
  // Ottawa
  ca_parlamento: [(b) => {
    // Parlamento: bloque neogótico de arenisca con tejados de cobre, la torre de la Paz en el centro y, detrás, la biblioteca redonda
    const c = 0xb9a888, d = 0x9c8c70;
    b.box(c, 0, 0, -8, 96, 20, 24).p4(CU, 0, 20, -8, 97, 25, 0, 30, -8, 92, 0.4);
    belts(b, c, 0, 3, -8, 96, 24, 3, 5.6, 3.4);
    for (const s of [-1, 1]) {
      b.box(c, s * 44, 0, -6, 14, 24, 30).p4(CU, s * 44, 24, -6, 15, 31, s * 44, 38, -6, 5, 12); belts(b, c, s * 44, 3, -6, 14, 30, 4, 5.4, 3.2);
      b.box(c, s * 20, 0, 4, 8, 23, 6, A).p4(CU, s * 20, 23, 4, 8.6, 6.6, s * 20, 33, 4, 0.4, 0.4);
    }
    b.box(c, 0, 0, 8, 12, 56, 12, A).box(d, 0, 56, 8, 13.4, 1.2, 13.4).box(c, 0, 57.2, 8, 12, 10, 12).box(0x5c4a3a, 0, 0, 14.1, 4.4, 8, 0.3);
    for (const k of [0, 1, 3]) { const D = DIRS[k]; b.disc(0xfff6dc, D[0] * 6.1, 62.2, 8 + D[2] * 6.1, 3.6, k, 1); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.pyr(d, sx * 5.6, 67.2, 8 + sz * 5.6, 2.2, 2.2, 9);
    b.p4(CU, 0, 67.2, 8, 10.5, 10.5, 0, 88, 8, 1.2, 1.2).beam(GREY, 0, 88, 8, 0, 96, 8, 0.4).box(0xc0392b, 2.2, 92.4, 8, 4, 2.6, 0.2);
    b.cyl(c, 0, 0, -34, 13, 18, 12, A).cone(CU, 0, 18, -34, 14, 12, 12).cyl(c, 0, 28, -34, 4, 5, 8).cone(CU, 0, 33, -34, 4.6, 7, 8);
  }],
  ca_galeria: [(b) => {
    // Galería Nacional: edificio de granito con el gran vestíbulo de vidrio facetado y, delante, la araña de bronce
    const gr = 0xc9bcb4, gl = 0x9cc4dc, bz = 0x3a342e;
    b.box(gr, -6, 0, -8, 76, 14, 30).box(gr, -6, 7.6, -8, 76.5, 3, 30.5, W).box(0xb0a49c, -6, 14, -8, 77, 1, 31).p4(gl, -4, 0, 9.4, 54, 5, -4, 11, 7.3, 54, 0.4, W);
    b.lat(gl, 30, 0, 6, [[13, 0], [13, 24], [9.5, 31], [9.5, 35], [5.4, 41], [5.4, 44], [0, 50]], 8, W, { a0: TAU / 16, a1: TAU + TAU / 16 });
    b.lat(gl, -38, 0, 4, [[8, 0], [8, 18], [5, 24], [5, 26], [0, 31]], 8, W, { a0: TAU / 16, a1: TAU + TAU / 16 });
    b.at(4, 0, 27, 1, (q) => {
      q.lat(bz, 0, 9, 0, [[0.2, 0], [1.9, 1.2], [1.9, 2.6], [0, 3.8]], 8);
      for (let j = 0; j < 8; j++) { const a = (j + 0.5) / 8 * TAU, cx = Math.cos(a), s = Math.sin(a); q.beam(bz, cx * 1.2, 10.5, s * 1.2, cx * 5, 12.6, s * 5, 0.55).beam(bz, cx * 5, 12.6, s * 5, cx * 9, 0, s * 9, 0.55, 0, 0.22); }
    });
  }],
  // Toronto
  ca_cn: [(b) => {
    // Torre CN: fuste de hormigón de tres aletas, el mirador en forma de rosquilla y la antena
    const c = 0xc9c6bc;
    b.lat(c, 0, 0, 0, [[15, 0], [7.5, 50], [4.6, 118]], 3).lat(0xb8b4aa, 0, 0, 0, [[7, 0], [4.2, 118]], 6).box(CONC, 0, 0, 0, 40, 4, 40);
    b.lat(0xf0f0ec, 0, 116, 0, [[5, 0], [11.5, 3], [12.5, 6.5]], 16).lat(0x4a5a6a, 0, 122.5, 0, [[12.5, 0], [12.5, 5], [10.5, 5.6]], 16, W).lat(0xd8d6cc, 0, 128.1, 0, [[10.5, 0], [8, 3.4], [4.4, 4.4]], 16);
    b.lat(c, 0, 132.5, 0, [[4.2, 0], [3, 20]], 6).lat(0xe8e6e0, 0, 152.5, 0, [[3, 0], [4.6, 1.5], [4.6, 4.5], [2.4, 6]], 12, W).lat(0xe8ecf0, 0, 158.5, 0, [[2.2, 0], [1, 22], [0.3, 38]], 6, 1);
  }],
  ca_domo: [(b) => {
    // estadio de cúpula retráctil junto a la torre: tambor de hormigón y vidrio y la cubierta blanca de paneles montados unos sobre otros
    const sh = (r, h, a0, a1, col) => b.lat(col, 0, 14, 0, arc(r, h), 12, 0, { a0, a1 });
    b.lat(0xb8b8b0, 0, 0, 0, [[30, 0], [30, 12], [31.4, 12], [31.4, 14]], 20, W);
    sh(31.4, 13, 0, TAU, 0xdededa); sh(32.4, 14.4, Math.PI * 0.5 - 1.5, Math.PI * 0.5 + 1.5, 0xe8e8e4); sh(33.4, 15.8, Math.PI * 0.5 - 0.95, Math.PI * 0.5 + 0.95, 0xf2f2ee); sh(34.4, 17.2, Math.PI * 0.5 - 0.42, Math.PI * 0.5 + 0.42, 0xfafaf6);
  }],
  ca_ayto: [(b) => {
    // ayuntamiento de Toronto: dos torres curvas de distinta altura que abrazan la sala del consejo, en forma de platillo
    const c = 0xcfccc2, g = 0x6f93b0;
    b.box(CONC, 0, 0, 2, 84, 6, 62);
    [[-0.42, 84], [Math.PI + 0.42, 66]].forEach(([m, H]) => {
      const a0 = m - 0.78, a1 = m + 0.78;
      b.lat(c, 0, 6, 0, [[33, 0], [33, H], [26, H]], 10, 0, { a0, a1 }).lat(g, 0, 6, 0, [[26, H], [26, 0]], 10, W, { a0, a1 });
      for (const a of [a0, a1]) b.beam(c, Math.cos(a) * 29.5, 6, Math.sin(a) * 29.5, Math.cos(a) * 29.5, 6 + H, Math.sin(a) * 29.5, 7);
    });
    b.lat(0xe8e6de, 0, 6, 8, [[5, 0], [5, 6], [18, 10.5], [19, 12.5], [15.5, 15], [0, 17]], 16);
  }],
};
