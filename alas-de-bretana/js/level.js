'use strict';
// Los cuatro actos: rejilla de casillas, objetos y geometría de luz.
// Cada acto ocupa la misma rejilla (120 x 35) y se reconstruye al cargarlo.

const LW = 120, LH = 35;
const EMPTY = 0, SOLID = 1, SPIKE = 2, CRUMBLE = 3;
const STONE_M = 0, EARTH_M = 1, WOOD_M = 2, LOG_M = 3;   // material de cada casilla sólida
const tiles = new Uint8Array(LW * LH);
const outdoor = new Uint8Array(LW * LH);
const depthMap = new Uint8Array(LW * LH);
const mat = new Uint8Array(LW * LH);
let L = null;

const idx = (x, y) => y * LW + x;
function tileAt(x, y) {
  if (x < 0 || x >= LW) return SOLID;
  if (y < 0 || y >= LH) return EMPTY;
  return tiles[idx(x, y)];
}
const isSolid = (x, y) => { const v = tileAt(x, y); return v === SOLID || v === CRUMBLE; };
const isStatic = (x, y) => tileAt(x, y) === SOLID;
const isOut = (x, y) => (x < 0 || x >= LW || y >= LH ? false : y < 0 ? true : outdoor[idx(x, y)] === 1);
const matAt = (x, y) => (x < 0 || x >= LW || y < 0 || y >= LH ? STONE_M : mat[idx(x, y)]);

// Paleta de cada acto: musgo, pizarra, ocre de tierra mojada y azul de madrugada.
const THEMES = {
  rain: { id: 'rain', wall: [104, 104, 98], stone: [132, 132, 124], cap: [164, 164, 148], earth: [88, 68, 48], turf: [92, 112, 62], wood: [112, 84, 56],
    ambIn: [44, 48, 54], ambOut: [176, 184, 184], shaft: [150, 170, 190], fog: [160, 176, 172], damp: 0.5, spike: 'stake', crumble: 'plank', rain: 1, wind: 0.5 },
  forest: { id: 'forest', wall: [92, 104, 96], stone: [118, 128, 120], cap: [150, 162, 146], earth: [66, 56, 44], turf: [60, 98, 58], wood: [96, 72, 48],
    ambIn: [26, 38, 48], ambOut: [92, 124, 136], shaft: [120, 196, 204], fog: [110, 160, 160], damp: 0.8, spike: 'thorn', crumble: 'plank', rain: 0, wind: 0.4 },
  castle: { id: 'castle', wall: [110, 106, 112], stone: [150, 144, 138], cap: [188, 180, 166], earth: [70, 60, 50], turf: [70, 96, 60], wood: [112, 84, 56],
    ambIn: [30, 36, 64], ambOut: [112, 134, 196], shaft: [120, 150, 230], fog: [150, 170, 220], damp: 0.2, spike: 'iron', crumble: 'plank', rain: 0, wind: 1 },
  dawn: { id: 'dawn', wall: [118, 112, 114], stone: [154, 148, 142], cap: [194, 186, 172], earth: [70, 60, 50], turf: [70, 96, 60], wood: [112, 84, 56],
    ambIn: [36, 40, 68], ambOut: [118, 136, 196], shaft: [140, 160, 235], fog: [160, 176, 220], damp: 0.1, spike: 'iron', crumble: 'stone', rain: 0, wind: 1.2 },
};

function makeBuilder() {
  const b = {
    fill(x0, y0, x1, y1, m = STONE_M) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { tiles[idx(x, y)] = SOLID; mat[idx(x, y)] = m; outdoor[idx(x, y)] = 0; } },
    carve(x0, y0, x1, y1, out = 0) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { tiles[idx(x, y)] = EMPTY; outdoor[idx(x, y)] = out; } },
    spikes(x0, x1, y) { for (let x = x0; x <= x1; x++) tiles[idx(x, y)] = SPIKE; },
    crumble(x0, x1, y, m = WOOD_M) { for (let x = x0; x <= x1; x++) { tiles[idx(x, y)] = CRUMBLE; mat[idx(x, y)] = m; L.crumbles.push({ tx: x, ty: y, t: -1, fall: 0, vy: 0, gone: false }); } },
    torch(x, y, o = {}) { L.torches.push(Object.assign({ x: (x + 0.5) * T, y: (y + 0.5) * T, r: 300, ph: hash2(x, y) * 10 }, o)); },
    pole(x, row) { L.torches.push({ x: x * T, y: row * T - 86, r: 280, ph: hash2(x, row) * 10, pole: row * T }); },
    candle(x, row, dy = 40) { L.torches.push({ x: x * T, y: row * T - dy, r: 170, ph: hash2(x, row) * 10, candle: true, w: 1.2, p: 0.45 }); },
    win(x, y, kind, w = kind === 'slit' ? 1 : 2, h = kind === 'slit' ? 1 : 3, o = {}) { L.windows.push(Object.assign({ x, y, w, h, kind }, o)); },
    prop(type, x, row, o = {}) { L.props.push(Object.assign({ type, x: x * T, y: row * T }, o)); },
    cp(x, row) { L.checkpoints.push({ x: x * T, y: row * T, lit: false, r: 290 }); },
    potion(x, row) { L.potions.push({ x: x * T, y: row * T, taken: false }); },
    bowl(x, row) { L.bowls.push({ x: x * T, y: row * T, r: 330 }); },
    foe(type, x, row, min, max) { L.enemies.push({ type, x: x * T, y: row * T, min: min * T, max: max * T }); },
    hint(x0, x1, y0, y1, key) { L.hints.push({ x0: x0 * T, x1: x1 * T, y0: y0 * T, y1: y1 * T, key, done: false }); },
    gate(tx, ty, h = 2, o = {}) { L.gates.push(Object.assign({ tx, ty, h, open: 0, timer: 0 }, o)); return L.gates.length - 1; },
    plate(tx, ty, gate) { L.plates.push({ tx, ty, gate, down: 0 }); },
    rope(x, row, len) { L.ropes.push({ ax: x * T, ay: row * T, len: len * T, r: len * T, th: 0, om: 0, ph: hash2(x, row) * 6 }); },
    bow(x, row, dir, period = 2.6) { L.bows.push({ x: x * T, y: row * T - 44, fy: row * T, dir, period, t: period * 0.5, cocked: false, broken: false }); },
    log(x, row, len) { L.logs.push({ x: x * T, y: row * T, row, len, tx0: Math.floor(x) + 1, hp: 2, t: -1, fallen: false, shake: 0 }); },
    npc(skin, x, row, pose, dir = 1) { L.npcs.push({ skin, x: x * T, y: row * T, pose, dir }); },
    pickup(kind, x, row, dy = 0) { L.pickups.push({ kind, x: x * T, y: row * T - dy, taken: false }); },
    parapet(x0, x1, row) { L.parapets.push({ x0, x1, row }); },
    banner(x, y, ph = 0) { L.banners.push({ x: (x + 0.5) * T, y: y * T + 4, ph }); },
    chain(x, y, len) { L.chains.push({ x: (x + 0.5) * T, y: y * T, len }); },
    hall(x0, x1, y0, y1) { L.halls.push({ x0, x1, y0, y1 }); },
    beam(x0, x1, y, len, alpha = 1, col = null) { L.beams.push({ x0: x0 * T, x1: x1 * T, y: y * T, len, alpha, col }); },
  };
  return b;
}

const ACTS = [
  // ------------------------------------------------------------ Acto I
  { num: 'I', name: 'El barro y la bruma', sub: 'El pueblo', theme: 'rain', mood: 0,
    build(b) {
      const g = 28;                                   // fila del suelo
      b.fill(0, 0, LW - 1, LH - 1, EARTH_M);
      b.carve(0, 0, LW - 1, g - 1, 1);
      b.fill(0, 19, 1, g - 1, EARTH_M);               // talud del oeste
      L.start = { x: 4.5 * T, y: g * T };
      b.fill(12, 27, 14, 27);                         // murete de piedra seca
      b.fill(19, 25, 22, 27);                         // muro alto: hay que trepar
      b.carve(27, 28, 28, 29, 1); b.spikes(27, 28, 29);
      b.carve(31, 28, 33, 29, 1); b.spikes(31, 33, 29);
      b.fill(38, 21, 40, 26, WOOD_M);                 // granero del diezmo sobre pilotes: solo se pasa por debajo
      b.fill(63, 26, LW - 1, 27, EARTH_M);            // el camino sube hacia el barranco
      b.fill(67, 24, LW - 1, 25, EARTH_M);
      b.carve(71, 24, 88, 34, 1);                     // barranco
      b.crumble(71, 74, 24); b.fill(75, 24, 76, 34);
      b.crumble(77, 80, 24); b.fill(83, 24, 84, 34);  // entre 81 y 82 faltan las tablas
      b.crumble(85, 88, 24);
      b.fill(98, 21, 100, 23);                        // muro de la losa
      b.fill(103, 13, 107, 21);                       // casa del peaje
      b.plate(99, 21, b.gate(105, 22));

      b.cp(43.5, g); b.cp(69, 24); b.cp(91, 24);
      b.potion(59.5, g); b.potion(102, 24);
      b.foe('lancer', 51, g, 47.5, 56.5);
      b.foe('guard', 95, 24, 91.5, 97);
      b.foe('lancer', 111, 24, 108.5, 113.5);
      L.exit = { x: 115.5 * T, y0: 18 * T, y1: 24 * T };

      b.hint(2, 9, 20, g, 'move'); b.hint(9.5, 12, 20, g, 'jump'); b.hint(15, 19, 20, g, 'climb');
      b.hint(23.5, 26.6, 20, g, 'stakes'); b.hint(33.6, 37.6, 20, g, 'slide'); b.hint(42.5, 45, 20, g, 'checkpoint');
      b.hint(45, 47.5, 20, g, 'sword'); b.hint(67.5, 70.8, 18, 24, 'bridge'); b.hint(91.5, 97.5, 18, 24, 'toll');

      // El pueblo
      b.prop('cottage', 5.6, g, { w: 200, seed: 1 }); b.prop('cart', 9.6, g); b.prop('sacks', 11.2, g);
      b.npc('elder', 7.4, g, 'kneel', 1); b.npc('guard', 8.6, g, 'idle', -1);
      b.pole(10.9, g);
      b.prop('fence', 15.4, g, { len: 150 }); b.prop('cottage', 24.6, g, { w: 170, seed: 2 }); b.prop('well', 35.3, g);
      b.prop('staddle', 38.25, g); b.prop('staddle', 39.5, g); b.prop('staddle', 40.75, g); b.prop('thatch', 39.5, 21, { w: 190 });
      b.prop('cottage', 47, g, { w: 190, seed: 3, lit: 1 }); b.prop('fence', 53, g, { len: 170 }); b.pole(46.2, g);
      b.prop('burnt', 58.2, g, { seed: 1 }); b.prop('burnt', 60.2, g, { seed: 2 }); b.prop('burnt', 61.8, g, { seed: 3 });
      b.prop('sign', 66.2, 26); b.prop('bridge', 70.6, 24, { x1: 89.4 * T });
      b.prop('cottage', 93.4, 24, { w: 170, seed: 4 }); b.pole(96.6, 24);
      b.prop('gatepost', 103.2, 24); b.prop('gatepost', 107.8, 24);
      b.prop('cottage', 110.6, 24, { w: 190, seed: 5 }); b.prop('fence', 115, 24, { len: 190 });
      L.smokes = [[58.4, g], [60.4, g], [62, g]].map((p) => ({ x: p[0] * T, y: p[1] * T }));
    } },

  // ------------------------------------------------------------ Acto II
  { num: 'II', name: 'El bosque de los robles y las raíces', sub: 'El camino hacia el castillo', theme: 'forest', mood: 1,
    build(b) {
      const g = 26;
      b.fill(0, 0, LW - 1, LH - 1, EARTH_M);
      b.carve(0, 0, LW - 1, g - 1, 1);
      b.fill(0, 16, 1, g - 1, EARTH_M);
      L.start = { x: 4.5 * T, y: g * T };
      b.fill(10, 25, 12, 25, WOOD_M);                 // raíz que hace de escalón
      b.fill(13, 24, 17, 25, EARTH_M);                // loma
      b.carve(18, 26, 28, 27, 1); b.spikes(18, 28, 27); // zarzal
      b.fill(20, 23, 21, 23, WOOD_M); b.fill(24, 22, 25, 22, WOOD_M); // ramas
      b.carve(43, 26, 49, 34, 1); b.rope(46.2, 17, 8.5);  // primera sima
      b.carve(58, 26, 62, 27, 1); b.spikes(58, 62, 27); b.log(57.25, g, 5);
      b.fill(69, 22, 71, 24, WOOD_M);                 // roble caído: se pasa por debajo
      b.bow(76.5, g, -1, 2.6);
      // Capilla en ruinas
      b.fill(78, 26, 92, 26);
      b.carve(79, 20, 91, 25, 0); b.carve(79, 19, 82, 19, 0); b.carve(80, 18, 81, 18, 0); b.carve(87, 18, 91, 19, 0); b.carve(89, 17, 90, 17, 0);
      b.fill(78, 20, 78, 23); b.fill(92, 19, 92, 23);
      b.win(81, 21, 'gothic'); b.win(87, 21, 'gothic');
      b.candle(84.2, g, 44); b.candle(85.8, g, 44);
      b.prop('tomb', 82.6, g); b.prop('altar', 85, g); b.prop('tomb', 89.4, g, { flip: 1 });
      b.pickup('feather', 85, g, 40);
      // Acantilados del norte
      b.fill(95, 23, LW - 1, 25);
      b.fill(103, 20, LW - 1, 22);
      b.carve(107, 20, 113, 34, 1); b.rope(110.2, 11, 8.5);

      b.cp(31.5, g); b.cp(51, g); b.cp(80.4, g); b.cp(104.5, 20);
      b.potion(24.5, 22); b.potion(93.6, g);
      b.foe('guard', 36, g, 33, 41);
      b.foe('guard', 54.5, g, 52.5, 56);
      b.foe('sergeant', 99, 23, 96, 102);
      L.exit = { x: 116 * T, y0: 14 * T, y1: 20 * T };
      L.windFrom = 93 * T;

      b.hint(2, 9, 18, g, 'forest'); b.hint(13, 17.5, 16, 24, 'thorns'); b.hint(39.5, 42.6, 18, g, 'rope');
      b.hint(53, 57, 18, g, 'log'); b.hint(63, 68, 18, g, 'bow'); b.hint(93, 95, 18, g, 'cliff');

      b.prop('oak', 7, g, { w: 150, seed: 1 }); b.prop('oak', 22.6, 28, { w: 190, seed: 2, boughs: [[-1, 23.35 * T, 96], [1, 22.35 * T, 110]] });
      b.prop('oak', 34.5, g, { w: 130, seed: 3 }); b.prop('oak', 41.4, g, { w: 170, seed: 4, boughs: [[1, 17 * T, 250]] });
      b.prop('fork', 69.2, g, { h: 50 }); b.prop('fork', 71.8, g, { h: 50 });
      b.prop('oak', 55.4, g, { w: 150, seed: 5 }); b.prop('oak', 66, g, { w: 200, seed: 6 }); b.prop('oak', 74.6, g, { w: 140, seed: 7 });
      b.prop('mantlet', 77.3, g);
      b.prop('cross', 76.2, g, { seed: 1 }); b.prop('cross', 94.2, g, { seed: 2 });
      b.prop('deadtree', 105.6, 20, { seed: 1, reach: 230 }); b.prop('deadtree', 117.4, 20, { seed: 2, reach: 0 });
      for (const fx of [3, 8.6, 15, 30.4, 33.2, 38, 50.6, 64.4, 67.6, 73, 96.4, 101]) b.prop('fern', fx, tileAt(Math.floor(fx), 25) === SOLID ? (tileAt(Math.floor(fx), 23) === SOLID ? 23 : 24) : g, { seed: fx });
      b.beam(14, 16.4, 12, 520, 0.9); b.beam(38.5, 40.4, 12, 600, 0.8); b.beam(64, 65.6, 12, 600, 0.9); b.beam(52, 53.2, 12, 600, 0.6);
    } },

  // ------------------------------------------------------------ Acto III
  { num: 'III', name: 'Murallas de hierro y vitrales', sub: 'La guardia del rey', theme: 'castle', mood: 2,
    build(b) {
      b.fill(0, 0, LW - 1, LH - 1);
      b.carve(0, 0, 29, 9, 1); b.carve(2, 10, 27, 29, 1);  // patio de armas
      b.parapet(0, 1, 9); b.parapet(28, 29, 9);
      L.start = { x: 4.5 * T, y: 30 * T };
      b.fill(12, 27, 14, 29);
      b.carve(28, 28, 30, 29, 0);
      b.plate(13, 27, b.gate(29, 28));
      b.bow(27.3, 30, -1, 2.8);
      // Gran salón: las galerías cruzan sobre las brasas
      b.carve(31, 16, 61, 29, 0); b.hall(31, 61, 16, 30);
      b.fill(35, 27, 37, 29); b.fill(38, 24, 40, 29);
      b.spikes(41, 56, 29);
      b.crumble(41, 43, 24); b.fill(46, 24, 46, 29); b.fill(49, 24, 50, 24, WOOD_M); b.crumble(52, 54, 24); b.fill(57, 24, 61, 29);
      for (const bx of [44.5, 48, 51.5, 55.4]) b.bowl(bx, 30);
      b.bow(60.6, 24, -1, 3);
      // Escalera de caracol
      b.carve(62, 22, 62, 23, 0); b.carve(63, 5, 67, 23, 0);
      b.fill(66, 21, 67, 21); b.fill(63, 18, 64, 18); b.fill(66, 15, 67, 15);
      b.carve(68, 10, 69, 11, 0);
      // Antesala y sala del trono
      b.carve(70, 5, 113, 11, 0); b.hall(70, 84, 5, 12); b.hall(86, 107, 5, 12);
      b.fill(76, 9, 78, 9);
      b.fill(85, 5, 85, 9);
      b.plate(77, 9, b.gate(85, 10));
      b.fill(108, 11, 112, 11);                       // estrado
      b.carve(114, 10, 117, 11, 0);

      b.cp(32.6, 30); b.cp(39.4, 24); b.cp(71.6, 12); b.cp(87.6, 12);
      b.potion(64.4, 24); b.potion(76.4, 9); b.potion(109, 11);
      b.foe('lancer', 9, 30, 6.5, 11);
      b.foe('guard', 21, 30, 16, 26);
      b.foe('sergeant', 80, 12, 73, 83.5);
      b.foe('sergeant', 93, 12, 89, 97);
      b.foe('sergeant', 103, 12, 99, 107);
      L.exit = { x: 115.5 * T, y0: 6 * T, y1: 12 * T };

      b.hint(2, 6, 22, 30, 'yard'); b.hint(15, 18, 22, 30, 'bowcover'); b.hint(38, 40.8, 16, 24, 'gallery');
      b.hint(63, 67, 18, 24, 'stairs'); b.hint(86.5, 90, 5, 12, 'elite');

      b.pole(6.4, 30); b.pole(17.5, 30); b.pole(24.6, 30);
      b.prop('rack', 3.3, 30); b.prop('dummy', 16.2, 30); b.prop('dummy', 19.4, 30, { flip: 1 }); b.prop('crate', 23.4, 30); b.prop('barrel', 25.6, 30);
      for (const p of [[33, 26], [37, 21], [44, 20], [50, 20], [55, 20], [59, 20], [65, 22], [65, 13], [72, 8], [81, 8], [91, 8], [96, 8], [101, 8], [106, 8]]) b.torch(p[0], p[1]);
      b.win(42, 17, 'gothic'); b.win(47, 17, 'gothic'); b.win(52, 17, 'gothic'); b.win(57, 17, 'gothic');
      b.win(65, 19, 'slit'); b.win(65, 9, 'slit');
      ['#a8202c', '#2c4f9e', '#b98a26', '#a8202c'].forEach((col, i) => b.win(88 + i * 5, 6, 'glass', 2, 3, { col }));
      [36, 45, 50.5, 58].forEach((x, i) => b.banner(x, 16, i * 1.7));
      [74, 82, 91, 96, 101, 106].forEach((x, i) => b.banner(x, 5, i * 1.3));
      [[33, 16, 90], [48, 16, 60], [54, 16, 110], [65, 5, 70]].forEach((c) => b.chain(c[0], c[1], c[2]));
      b.prop('barrel', 33.6, 30); b.prop('crate', 34.5, 30); b.prop('barrel', 58.4, 24); b.prop('rack', 74.6, 12); b.prop('crate', 71, 12);
      b.prop('throne', 110.5, 11);
      b.bowl(107.3, 12);
    } },

  // ------------------------------------------------------------ Acto IV
  { num: 'IV', name: 'El trono vacío y la torre', sub: 'La caída del rey y la liberación', theme: 'dawn', mood: 3,
    build(b) {
      b.fill(0, 0, LW - 1, LH - 1);
      b.carve(3, 19, 38, 27, 0); b.hall(3, 38, 19, 28);  // cámara real
      L.start = { x: 5.5 * T, y: 28 * T };
      [7, 14, 21, 28].forEach((x) => b.win(x, 20, 'open', 3, 5));
      b.bowl(11.6, 28); b.bowl(33.6, 28);
      [5, 12, 19, 26, 33].forEach((x, i) => b.banner(x, 19, i * 1.4));
      b.foe('king', 27, 28, 12, 35.5);
      b.carve(39, 26, 41, 27, 0);
      b.gate(40, 26, 2, { king: true });
      // Torre
      b.carve(42, 4, 48, 27, 0);
      b.fill(46, 25, 48, 25); b.fill(42, 22, 44, 22); b.crumble(46, 48, 19, STONE_M); b.fill(42, 16, 44, 16); b.fill(46, 13, 48, 13); b.fill(42, 10, 44, 10);
      b.fill(46, 7, 48, 9);
      b.carve(42, 0, 45, 6, 1); b.carve(46, 0, LW - 1, 6, 1);   // terraza abierta al cielo
      b.carve(81, 7, LW - 1, 34, 1);
      b.parapet(49, 80, 6);
      b.torch(44, 25); b.torch(47, 16); b.torch(44, 8);
      b.win(45, 20, 'slit'); b.win(45, 12, 'slit');
      b.cp(43.2, 28); b.cp(49.4, 7);
      b.potion(2 + 35.6, 28);
      b.prop('turret', 61, 7);
      L.finale = { doorX: 61 * T, y: 7 * T, edgeX: 74.4 * T, open: 0, flag: 0 };
      b.hint(3.5, 8, 19, 28, 'king'); b.hint(42, 48, 22, 28, 'tower');
      b.prop('rack', 36.8, 28); b.prop('crate', 4, 28);
    } },
];

function computeDepth() {
  const open = (x, y) => !isSolid(x, y) && x >= 0 && x < LW && y >= 0 && y < LH;
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    if (!isSolid(x, y)) { depthMap[idx(x, y)] = 0; continue; }
    let d = 4;
    for (let r = 1; r <= 3 && d === 4; r++) {
      for (let dy = -r; dy <= r && d === 4; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (open(x + dx, y + dy)) { d = r; break; }
      }
    }
    depthMap[idx(x, y)] = d;
  }
}

// Pilastras y arcos de las salas, colocados donde la pared queda libre.
function placePillars() {
  for (const h of L.halls) {
    let last = -99; const mine = [];
    const blocked = (x) => L.windows.some((w) => w.w >= 2 && x >= w.x - 1 && x <= w.x + w.w) || L.torches.some((t) => Math.floor(t.x / T) === x && t.y > h.y0 * T && t.y < h.y1 * T);
    for (let x = h.x0 + 1; x <= h.x1 - 1; x++) {
      let free = true;
      for (let y = h.y0; y < h.y1; y++) if (tileAt(x, y) !== EMPTY || isOut(x, y)) free = false;
      if (!free || blocked(x) || x - last < 5) continue;
      const p = { x: (x + 0.5) * T, y0: h.y0 * T, y1: h.y1 * T, tx: x }; L.pillars.push(p); mine.push(p); last = x;
    }
    for (let i = 0; i + 1 < mine.length; i++) {
      const a = mine[i], c = mine[i + 1];
      if (c.tx - a.tx > 9) continue;
      let clear = true;
      for (let x = a.tx; x <= c.tx; x++) if (tileAt(x, h.y0) !== EMPTY || tileAt(x, h.y0 - 1) !== SOLID) clear = false;
      if (clear) L.arches.push({ x0: a.x, x1: c.x, y: h.y0 * T });
    }
  }
}

// ---------------------------------------------------------------- Luz
function castRay(ox, oy, dx, dy, maxD) {
  let tx = Math.floor(ox / T), ty = Math.floor(oy / T);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  const adx = Math.abs(dx), ady = Math.abs(dy);
  const tdx = adx > 1e-9 ? T / adx : 1e9, tdy = ady > 1e-9 ? T / ady : 1e9;
  let tmx = adx > 1e-9 ? (dx > 0 ? (tx + 1) * T - ox : ox - tx * T) / adx : 1e9;
  let tmy = ady > 1e-9 ? (dy > 0 ? (ty + 1) * T - oy : oy - ty * T) / ady : 1e9;
  let d = 0;
  while (d < maxD) {
    if (tmx < tmy) { d = tmx; tmx += tdx; tx += sx; } else { d = tmy; tmy += tdy; ty += sy; }
    if (d >= maxD) return maxD;
    if (isStatic(tx, ty)) return d;
  }
  return maxD;
}
// Polígono de visibilidad de una luz; los rayos se hunden un poco en la piedra para iluminar sus cantos.
function lightPoly(ox, oy, R, pen = 15) {
  const p = new Path2D(), N = 320;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU, dx = Math.cos(a), dy = Math.sin(a);
    const d = Math.min(R, castRay(ox, oy, dx, dy, R) + pen);
    if (i === 0) p.moveTo(ox + dx * d, oy + dy * d); else p.lineTo(ox + dx * d, oy + dy * d);
  }
  p.closePath();
  return p;
}

function bakeLights() {
  for (const t of L.torches) t.poly = lightPoly(t.x, t.y, t.r);
  for (const c of L.checkpoints) { c.ly = c.y - 34; c.poly = lightPoly(c.x, c.ly, c.r); }
  for (const b of L.bowls) { b.ly = b.y - 40; b.poly = lightPoly(b.x, b.ly, b.r); }

  // Haces de luna: bajan en diagonal desde cada hueco hasta la primera piedra.
  const SH = -0.42; // desplazamiento horizontal por unidad de caída (la luna queda a la derecha)
  function shaft(x0, x1, y, maxLen, alpha, col) {
    const cx = (x0 + x1) / 2; let len = 0;
    while (len < maxLen) { const px = cx + SH * (len + 8), py = y + len + 8; if (isStatic(Math.floor(px / T), Math.floor(py / T))) break; len += 8; }
    if (len < 24) return;
    const sp = len * 0.12;
    L.shafts.push({ pts: [x0, y, x1, y, x1 + SH * len + sp, y + len, x0 + SH * len - sp, y + len], y0: y, y1: y + len, cx: cx + SH * len * 0.5, alpha, col: col || L.theme.shaft });
  }
  for (const w of L.windows) {
    const slit = w.kind === 'slit', big = w.w > 2;
    const x0 = w.x * T + (slit ? 12 : 16), x1 = (w.x + w.w) * T - (slit ? 12 : 16);
    shaft(x0, x1, (w.y + (slit ? 0.3 : 0.9)) * T, slit ? 250 : big ? 460 : 330, slit ? 0.5 : w.kind === 'glass' ? 1.25 : 1, w.col ? hex(w.col) : null);
  }
  for (const m of L.beams) shaft(m.x0, m.x1, m.y, m.len, m.alpha, m.col);
}

function loadAct(n) {
  const A = ACTS[n];
  L = { act: n, def: A, theme: THEMES[A.theme], start: { x: 4.5 * T, y: 28 * T },
    torches: [], windows: [], pillars: [], arches: [], banners: [], chains: [], props: [], shafts: [], beams: [], halls: [], parapets: [],
    plates: [], gates: [], crumbles: [], potions: [], checkpoints: [], enemies: [], bowls: [], hints: [],
    ropes: [], bows: [], logs: [], npcs: [], pickups: [], smokes: [], exit: null, finale: null, windFrom: 1e9 };
  tiles.fill(SOLID); outdoor.fill(0); mat.fill(STONE_M);
  A.build(makeBuilder());
  computeDepth(); placePillars(); bakeLights();
  return L;
}
loadAct(0);
