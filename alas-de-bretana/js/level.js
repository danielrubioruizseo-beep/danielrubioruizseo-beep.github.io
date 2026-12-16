'use strict';
// Las escenas de los cuatro actos: rejilla de casillas, objetos y geometría de luz.
// Cada escena ocupa la misma rejilla (120 x 35) y se reconstruye al cargarla.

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
    // Tablón colgado: va y viene entre (x, row) y (x + dx, row + dy). x es el centro; row, la cara de arriba.
    plat(x, row, w, dx, dy, period, ph = 0) { L.plats.push({ type: 'lin', bx: x * T, by: row * T, x: x * T, y: row * T, w: w * T, dx: dx * T, dy: dy * T, period, ph, sx: 0, sy: 0, top: 0 }); },
    wheel(x, row, r, sp, n, w) { // noria: sus palas son plataformas que giran con ella
      L.wheels.push({ x: x * T, y: row * T, r: r * T, sp, ph: 0 });
      for (let i = 0; i < n; i++) L.plats.push({ type: 'orb', cx: x * T, cy: row * T, r: r * T, sp, ph: (i * TAU) / n, x: x * T, y: row * T, w: w * T, sx: 0, sy: 0 });
    },
    blade(x, row, len, amp, sp, ph = 0) { L.blades.push({ ax: x * T, ay: row * T, len, amp, sp, ph, th: 0 }); },
    jet(x, row, period, on, ph = 0, h = 132) { L.jets.push({ x: x * T, y: row * T, period, on, ph, h, hot: 0, was: false }); },
    gust(x0, x1, y0, y1, dir, period, dur, ph = 0) { L.gusts.push({ x0: x0 * T, x1: x1 * T, y0: y0 * T, y1: y1 * T, dir, period, dur, ph, on: false }); },
    drop(x, topRow, floorRow, tieX, clear = 125) { const y0 = floorRow * T - clear; L.drops.push({ x: x * T, top: topRow * T, y0, y: y0, floor: floorRow * T, tieX: tieX * T, tieY: floorRow * T - 44, t: -1, vy: 0, done: false }); },
    plume(x, row, dy = 44) { L.plumes.push({ x: x * T, y: row * T - dy, id: L.stage + '.' + L.plumes.length, taken: false }); },
  };
  return b;
}

const TH = (base, o) => Object.assign({}, THEMES[base], o);
const ACT_NAMES = ['El barro y la bruma', 'El bosque de los robles y las raíces', 'Murallas de hierro y vitrales', 'El trono vacío y la torre'];

const STAGES = [
  // ============================================================ Acto I
  // ------------------------------------------------------------ I·1 El pueblo
  { act: 0, num: 'I', sub: 'El pueblo', theme: 'rain', mood: 0, plumes: 1, bell: true,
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
      b.plume(82, 24, 86);
      L.exit = { x: 115.5 * T, y0: 18 * T, y1: 24 * T };

      b.hint(2, 9, 20, g, 'move'); b.hint(9.5, 12, 20, g, 'jump'); b.hint(15, 19, 20, g, 'climb');
      b.hint(23.5, 26.6, 20, g, 'stakes'); b.hint(33.6, 37.6, 20, g, 'slide'); b.hint(42.5, 45, 20, g, 'checkpoint');
      b.hint(45, 47.5, 20, g, 'sword'); b.hint(67.5, 70.8, 18, 24, 'bridge'); b.hint(91.5, 97.5, 18, 24, 'toll');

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

  // ------------------------------------------------------------ I·2 El molino del diezmo
  { act: 0, num: 'I', sub: 'El molino del diezmo', theme: 'rain', mood: 0, plumes: 2,
    build(b) {
      const g = 28;
      b.fill(0, 0, LW - 1, LH - 1, EARTH_M);
      b.carve(0, 0, LW - 1, g - 1, 1);
      b.fill(0, 19, 1, g - 1, EARTH_M);
      L.start = { x: 4.5 * T, y: g * T };
      // Primera garganta: tablones colgados sobre el río
      b.carve(18, 28, 32, 34, 1);
      b.fill(26, 28, 27, 34);                         // pila de piedra
      b.plat(20.5, 28, 2, 3.5, 0, 4.4);               // va y viene entre la orilla y la pila
      b.plat(30.5, 28, 2, 0, -4, 5.2, 1.2);           // sube hasta la ribera alta
      b.fill(33, 24, LW - 1, 27, EARTH_M);
      // Patio del molino: una carga colgada sobre la ronda del guardia
      b.prop('hoist', 43.2, 24, { h: 230.4, arm: -105.6 });
      b.drop(41, 19.2, 24, 40.1, 106);                // el amarre, al pie: se atrae al guardia y se corta
      b.foe('guard', 45, 24, 42, 47.5);
      b.cp(34.6, 24);
      // El molino y su noria: el único camino a la terraza
      b.prop('mill', 55.6, 24);
      b.carve(58, 24, 63, 26, 1);                     // caz
      b.wheel(60.5, 21.5, 2.6, 0.75, 4, 1.6);
      b.fill(64, 20, LW - 1, 23, EARTH_M);
      // Segunda garganta: un tablón de lado a lado, bajo la ballesta
      b.carve(71, 20, 84, 34, 1);
      b.plat(72, 20, 2, 12, 0, 7.4);
      b.foe('archer', 90, 20, 88.5, 91.5);
      b.prop('mantlet', 88, 20);
      b.cp(66.4, 20);
      // La grieta: de muro a muro
      b.fill(99, 12, 100, 19); b.carve(99, 18, 100, 19, 0);
      b.fill(103, 14, LW - 1, 19);
      b.carve(101, 14, 102, 19, 0);
      b.foe('guard', 109.5, 14, 108, 111.5);
      b.foe('lancer', 114, 14, 112.5, 116);
      b.cp(104.4, 14);
      b.potion(68.4, 20); b.potion(95.4, 20);
      b.plume(60.5, 27); b.plume(99.9, 12);
      L.exit = { x: 116.6 * T, y0: 8 * T, y1: 14 * T };

      b.hint(2, 8, 20, g, 'mill'); b.hint(12.5, 17.6, 20, g, 'plat'); b.hint(34.4, 37.6, 18, 24, 'drop');
      b.hint(49, 57.4, 18, 24, 'wheel'); b.hint(64.5, 70.6, 14, 20, 'archer'); b.hint(93, 98.6, 14, 20, 'walljump');
      b.hint(103.4, 106, 8, 14, 'pair');

      b.prop('cottage', 7.4, g, { w: 190, seed: 6 }); b.prop('fence', 12.6, g, { len: 150 }); b.prop('sign', 16.4, g); b.pole(10.2, g);
      b.prop('sacks', 37.8, 24); b.prop('cart', 47.6, 24); b.pole(46, 24); b.prop('sacks', 50.4, 24); b.prop('fence', 51.6, 24, { len: 90 });
      b.pole(69.4, 20); b.prop('fence', 66.6, 20, { len: 120 });
      b.prop('burnt', 93.2, 20, { seed: 4 }); b.pole(96.4, 20);
      b.prop('cottage', 110, 14, { w: 180, seed: 7, lit: 1 }); b.pole(106.6, 14); b.prop('gatepost', 115.6, 14); b.prop('gatepost', 118.6, 14);
    } },

  // ============================================================ Acto II
  // ------------------------------------------------------------ II·1 El camino hacia el castillo
  { act: 1, num: 'II', sub: 'El camino hacia el castillo', theme: 'forest', mood: 1, plumes: 1,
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
      b.fill(27, 21, 27, 21, WOOD_M);                 // la rama más alta guarda una pluma
      b.carve(43, 26, 49, 34, 1); b.rope(46.2, 17, 8.5);  // sima
      b.carve(58, 26, 62, 27, 1); b.spikes(58, 62, 27); b.log(57.25, g, 5);
      b.fill(69, 22, 71, 24, WOOD_M);                 // roble caído: se pasa por debajo
      b.bow(76.5, g, -1, 2.6);
      // Capilla en ruinas: tras el altar, una losa movida baja a la cripta
      b.fill(78, 26, 92, 26);
      b.carve(79, 20, 91, 25, 0); b.carve(79, 19, 82, 19, 0); b.carve(80, 18, 81, 18, 0); b.carve(87, 18, 91, 19, 0); b.carve(89, 17, 90, 17, 0);
      b.fill(78, 20, 78, 23); b.fill(92, 19, 92, 25);
      b.win(81, 21, 'gothic'); b.win(87, 21, 'gothic');
      b.candle(84.2, g, 44); b.candle(85.8, g, 44);
      b.prop('tomb', 82.6, g); b.prop('altar', 85, g); b.prop('tomb', 89.4, g, { flip: 1 });
      b.pickup('feather', 85, g, 40);

      b.cp(31.5, g); b.cp(51, g); b.cp(80.4, g);
      b.potion(24.5, 22);
      b.foe('guard', 36, g, 33, 41);
      b.foe('guard', 54.5, g, 52.5, 56);
      b.plume(27.5, 21);
      L.exit = { x: 90.3 * T, y0: 20 * T, y1: 26 * T };

      b.hint(2, 9, 18, g, 'forest'); b.hint(13, 17.5, 16, 24, 'thorns'); b.hint(39.5, 42.6, 18, g, 'rope');
      b.hint(53, 57, 18, g, 'log'); b.hint(63, 68, 18, g, 'bow');

      b.prop('oak', 7, g, { w: 150, seed: 1 }); b.prop('oak', 22.6, 28, { w: 190, seed: 2, boughs: [[-1, 23.35 * T, 96], [1, 22.35 * T, 110], [1, 21.35 * T, 250]] });
      b.prop('oak', 34.5, g, { w: 130, seed: 3 }); b.prop('oak', 41.4, g, { w: 170, seed: 4, boughs: [[1, 17 * T, 250]] });
      b.prop('fork', 69.2, g, { h: 50 }); b.prop('fork', 71.8, g, { h: 50 });
      b.prop('oak', 55.4, g, { w: 150, seed: 5 }); b.prop('oak', 66, g, { w: 200, seed: 6 }); b.prop('oak', 74.6, g, { w: 140, seed: 7 });
      b.prop('mantlet', 77.3, g);
      b.prop('cross', 76.2, g, { seed: 1 }); b.prop('cross', 94.2, g, { seed: 2 });
      for (const fx of [3, 8.6, 15, 30.4, 33.2, 38, 50.6, 64.4, 67.6, 73, 96.4, 101]) b.prop('fern', fx, tileAt(Math.floor(fx), 25) === SOLID ? (tileAt(Math.floor(fx), 23) === SOLID ? 23 : 24) : g, { seed: fx });
      b.beam(14, 16.4, 12, 520, 0.9); b.beam(38.5, 40.4, 12, 600, 0.8); b.beam(64, 65.6, 12, 600, 0.9); b.beam(52, 53.2, 12, 600, 0.6);
    } },

  // ------------------------------------------------------------ II·2 La cripta de los olvidados
  { act: 1, num: 'II', sub: 'La cripta de los olvidados', mood: 1, plumes: 2,
    theme: TH('castle', { wall: [84, 94, 90], stone: [112, 122, 114], cap: [146, 158, 144], ambIn: [20, 30, 34], shaft: [120, 196, 204], fog: [110, 150, 150], damp: 0.9, crumble: 'stone', wind: 0 }),
    build(b) {
      b.fill(0, 0, LW - 1, LH - 1);
      b.carve(2, 13, 10, 19, 0); b.hall(2, 10, 13, 20);            // bajo la losa del altar
      L.start = { x: 4.5 * T, y: 20 * T };
      b.carve(11, 16, 24, 19, 0);                                   // corredor de los nichos
      b.carve(15, 20, 20, 21, 0); b.spikes(15, 20, 21); b.crumble(15, 20, 20, STONE_M);
      b.carve(25, 12, 40, 19, 0); b.hall(25, 40, 12, 20);           // sala de los sepulcros
      b.fill(35, 17, 38, 17);                                       // losa alta
      b.carve(41, 18, 52, 19, 0);                                   // pasadizo
      b.plate(36, 17, b.gate(41, 18));
      b.carve(41, 14, 43, 15, 0);                                   // nicho escondido
      b.carve(53, 12, 54, 19, 0);                                   // primera chimenea: de muro a muro
      b.carve(55, 12, 58, 13, 0);                                   // descansillo
      b.carve(59, 8, 60, 13, 0);                                    // segunda chimenea
      b.carve(55, 4, 90, 7, 0); b.hall(61, 90, 4, 8);               // osario alto
      b.fill(78, 7, 81, 7);
      b.drop(31, 12, 20, 30.1);
      b.foe('shield', 34, 20, 31.5, 38);
      b.foe('shield', 70, 8, 66, 75);
      b.foe('archer', 79.6, 7, 78.6, 80.8);
      b.cp(22.6, 20); b.cp(63, 8);
      b.potion(45.5, 20);
      b.plume(42.5, 16); b.plume(56.4, 8);
      L.exit = { x: 87.6 * T, y0: 2 * T, y1: 8 * T };

      b.hint(2, 8, 13, 20, 'crypt'); b.hint(25, 27, 12, 20, 'shieldman'); b.hint(46, 52.8, 17, 20, 'chimney'); b.hint(61.2, 65, 3, 8, 'duo');

      b.beam(3.4, 5.2, 13, 300, 1);
      for (const p of [[9, 15], [18, 17], [27, 14], [39, 14], [48, 18], [54, 15.4], [60, 10.4], [71, 5], [84, 5]]) b.torch(p[0], p[1], { r: 250 });
      b.candle(13.2, 20, 30); b.candle(23.6, 20, 30); b.candle(55.8, 14, 26); b.candle(43.4, 16, 26); b.candle(89.2, 8, 30);
      b.prop('tomb', 29.6, 20); b.prop('tomb', 38.6, 20, { flip: 1 }); b.prop('cross', 7.8, 20, { seed: 3 }); b.prop('tomb', 67, 8); b.prop('tomb', 75.4, 8, { flip: 1 });
      b.chain(33, 12, 70); b.chain(66, 4, 50);
      b.win(86, 4, 'gothic');
    } },

  // ------------------------------------------------------------ II·3 Los acantilados del norte
  { act: 1, num: 'II', sub: 'Los acantilados del norte', mood: 1, plumes: 2,
    theme: TH('castle', { earth: [66, 56, 44], turf: [60, 98, 58], wind: 1.6, damp: 0.5 }),
    build(b) {
      b.fill(0, 0, LW - 1, LH - 1);
      b.carve(0, 0, LW - 1, 29, 1);
      b.fill(0, 20, 1, 29);
      L.start = { x: 4.5 * T, y: 30 * T };
      b.carve(15, 30, 18, 34, 1);                     // primera grieta: solo se salva con el viento a favor
      b.gust(10.5, 21.5, 20, 30.2, 1, 5, 2.5, 0);
      b.fill(27, 27, 40, 29); b.fill(33, 24, 40, 26); // escalones de roca
      b.foe('archer', 38, 24, 36.6, 39.2);
      b.cp(22.5, 30);
      b.carve(41, 30, 48, 34, 1);                     // sima: aquí el viento sopla de cara
      b.fill(43, 24, 44, 34);
      b.crumble(46, 47, 24, STONE_M);
      b.gust(40.2, 49.4, 14, 24.2, -1, 4.8, 1.8, 2.4);
      b.fill(49, 24, LW - 1, 29);
      b.foe('shield', 56, 24, 54.5, 58);
      b.cp(50.4, 24);
      // Grieta en la roca
      b.fill(59, 22, 64, 23);
      b.fill(61, 13, 62, 21); b.carve(61, 20, 62, 21, 0);
      b.fill(65, 14, LW - 1, 23);
      b.carve(63, 14, 64, 21, 0);
      // Meseta alta, sima de la maroma y poterna
      b.foe('archer', 76.4, 14, 74.6, 78);
      b.carve(81, 14, 87, 34, 1); b.rope(84.2, 5, 8.5);
      b.prop('deadtree', 79.6, 14, { seed: 1, reach: 230 });
      b.foe('brute', 99, 14, 96, 103);
      b.cp(89.6, 14);
      b.fill(105, 11, LW - 1, 13);
      b.potion(70.6, 14);
      b.plume(17, 30, 112); b.plume(61.6, 13);
      L.exit = { x: 113.5 * T, y0: 5 * T, y1: 11 * T };
      L.windFrom = 0;

      b.hint(5.5, 10.4, 22, 30, 'gust'); b.hint(23.4, 26.6, 22, 30, 'cliffbow'); b.hint(35, 40, 18, 24, 'headwind');
      b.hint(57.4, 60.6, 18, 24, 'chimney2'); b.hint(88.4, 91, 8, 14, 'brute');

      b.prop('cross', 8.4, 30, { seed: 5 }); b.prop('deadtree', 12.4, 30, { seed: 3, reach: 0 }); b.pole(24.6, 30);
      b.prop('deadtree', 52.2, 24, { seed: 4, reach: 0 }); b.prop('cross', 58.2, 24, { seed: 6 });
      b.prop('deadtree', 68.4, 14, { seed: 5, reach: 0 }); b.pole(72.6, 14); b.pole(91.4, 14); b.prop('deadtree', 102.6, 14, { seed: 2, reach: 0 });
      b.prop('gatepost', 109.4, 11); b.prop('gatepost', 117.6, 11); b.pole(107.4, 11);
      b.torch(63, 22, { r: 220 });
    } },

  // ============================================================ Acto III
  // ------------------------------------------------------------ III·1 El patio de armas
  { act: 2, num: 'III', sub: 'El patio de armas', theme: 'castle', mood: 2, plumes: 1,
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
      // Escalera hundida de la torre
      b.carve(62, 22, 62, 23, 0); b.carve(63, 5, 67, 23, 0);
      b.fill(66, 21, 67, 21); b.fill(63, 18, 64, 18); b.fill(66, 15, 67, 15); b.fill(63, 12, 64, 12);
      b.carve(68, 10, 70, 11, 0);

      b.cp(32.6, 30); b.cp(39.4, 24);
      b.potion(64.4, 24);
      b.foe('lancer', 10, 30, 9, 11.5);
      b.foe('shield', 23, 30, 19.5, 26);                             // siempre entre el jugador y la ballesta
      b.plume(63.6, 12);
      L.exit = { x: 68.7 * T, y0: 6 * T, y1: 12 * T };

      b.hint(2, 6, 22, 30, 'yard'); b.hint(15, 18, 22, 30, 'bowcover'); b.hint(38, 40.8, 16, 24, 'gallery');
      b.hint(63, 67, 18, 24, 'stairs');

      b.pole(6.4, 30); b.pole(17.5, 30); b.pole(24.6, 30);
      b.prop('rack', 3.3, 30); b.prop('dummy', 16.2, 30); b.prop('dummy', 19.4, 30, { flip: 1 }); b.prop('crate', 23.4, 30); b.prop('barrel', 25.6, 30);
      for (const p of [[33, 26], [37, 21], [44, 20], [50, 20], [55, 20], [59, 20], [65, 22], [65, 13], [65, 8]]) b.torch(p[0], p[1]);
      b.win(42, 17, 'gothic'); b.win(47, 17, 'gothic'); b.win(52, 17, 'gothic'); b.win(57, 17, 'gothic');
      b.win(65, 19, 'slit'); b.win(65, 9, 'slit');
      [36, 45, 50.5, 58].forEach((x, i) => b.banner(x, 16, i * 1.7));
      [[33, 16, 90], [48, 16, 60], [54, 16, 110], [65, 5, 70]].forEach((c) => b.chain(c[0], c[1], c[2]));
      b.prop('barrel', 33.6, 30); b.prop('crate', 34.5, 30); b.prop('barrel', 58.4, 24);
    } },

  // ------------------------------------------------------------ III·2 Las cocinas
  { act: 2, num: 'III', sub: 'Las cocinas', mood: 2, plumes: 1,
    theme: TH('castle', { ambIn: [46, 38, 40], shaft: [230, 170, 110], fog: [200, 170, 150], wind: 0, damp: 0.4 }),
    build(b) {
      b.fill(0, 0, LW - 1, LH - 1);
      b.carve(2, 22, 44, 27, 0); b.hall(2, 44, 22, 28);             // cocina baja
      L.start = { x: 4.5 * T, y: 28 * T };
      b.jet(9.5, 28, 3.3, 1.2, 0); b.jet(12.5, 28, 3.3, 1.2, 1.1); b.jet(15.5, 28, 3.3, 1.2, 2.2);
      b.drop(25.4, 22, 28, 24.5);
      b.foe('shield', 29, 28, 26, 32);
      b.cp(20.8, 28);
      b.jet(34, 28, 2.8, 1.1, 0); b.jet(35.2, 28, 2.8, 1.1, 0); b.jet(37.6, 28, 2.8, 1.1, 1.4); b.jet(38.8, 28, 2.8, 1.1, 1.4);
      b.fill(40, 25, 43, 25);                                       // alacena del ballestero
      b.foe('archer', 41.8, 25, 40.8, 42.8);
      b.carve(45, 12, 47, 27, 0);                                   // montaplatos
      b.plat(46.5, 28, 2.4, 0, -12.04, 9);
      b.carve(30, 12, 44, 15, 0);                                   // despensa
      b.carve(48, 10, 78, 15, 0); b.hall(48, 78, 10, 16);           // comedor de la guardia
      b.cp(49.8, 16);
      b.foe('sergeant', 56, 16, 53.5, 59.5);
      b.carve(61, 16, 68, 18, 0); b.spikes(61, 68, 18);
      b.plat(62, 16, 2, 6, 0, 6.6);
      b.foe('archer', 72.4, 16, 71, 74);
      b.potion(35.4, 16); b.potion(59.4, 16);
      b.plume(32.4, 16);
      L.exit = { x: 76.4 * T, y0: 10 * T, y1: 16 * T };

      b.hint(3, 7.6, 22, 28, 'jet'); b.hint(19.6, 22.6, 22, 28, 'drop2'); b.hint(31.5, 33.2, 22, 28, 'jets2');
      b.hint(43.6, 47.6, 22, 28, 'lift'); b.hint(58.6, 60.8, 10, 16, 'firepit');

      for (const p of [[4, 24], [18, 24], [30, 24], [44, 24], [46, 14], [51, 12], [59, 12], [70, 12], [36, 13]]) b.torch(p[0], p[1], { r: 280 });
      b.prop('table', 6, 28, { w: 120 }); b.prop('cauldron', 11, 28); b.prop('cauldron', 14, 28); b.prop('barrel', 17.6, 28); b.prop('crate', 18.5, 28);
      b.prop('table', 28.6, 28, { w: 130 }); b.prop('cauldron', 36.4, 28); b.prop('rack', 32, 28);
      b.prop('sacks', 31.4, 16); b.prop('barrel', 33.8, 16); b.prop('crate', 37, 16); b.prop('barrel', 38.4, 16); b.prop('sacks', 41, 16);
      b.prop('table', 52.6, 16, { w: 140 }); b.prop('table', 57, 16, { w: 110 }); b.prop('barrel', 70, 16); b.prop('crate', 75, 16);
      [[8, 22, 60], [22, 22, 50], [64.5, 10, 70], [50, 10, 40]].forEach((c) => b.chain(c[0], c[1], c[2]));
      [53, 58, 66, 72].forEach((x, i) => b.banner(x, 10, i * 1.5));
    } },

  // ------------------------------------------------------------ III·3 La torre del reloj
  { act: 2, num: 'III', sub: 'La torre del reloj', theme: 'castle', mood: 2, plumes: 1,
    build(b) {
      b.fill(0, 0, LW - 1, LH - 1);
      b.carve(2, 28, 43, 31, 0); b.hall(2, 43, 28, 32);             // corredor de los péndulos
      L.start = { x: 4.5 * T, y: 32 * T };
      b.blade(15.5, 28, 152, 1.25, 1.5, 0); b.blade(25.5, 28, 152, 1.25, 1.5, 2.2);
      b.cp(34.5, 32);
      b.carve(44, 4, 62, 31, 0);                                    // caja de la torre
      b.plat(60.5, 32, 2.6, 0, -6.04, 6.4);                            // montacargas
      b.fill(44, 26, 58, 26, WOOD_M);                               // piso 1
      b.blade(52, 22, 152, 1.25, 1.5, 1);
      b.fill(46, 19, 47, 23);                                       // contrapeso: de muro a muro
      b.fill(48, 21, 62, 21, WOOD_M);                               // piso 2
      b.blade(54, 17, 130, 1.1, 1.8, 0);                            // cuchilla alta: se pasa deslizándose
      b.fill(60, 18, 62, 18);                                       // repisa
      b.fill(44, 16, 57, 16, WOOD_M);                               // piso 3
      b.blade(51.5, 12, 152, 1.25, 1.7, 0.6);
      b.plat(45.5, 16, 2.4, 0, -5.04, 5.6);
      b.fill(47, 11, 62, 11, WOOD_M);                               // piso 4
      b.foe('sergeant', 54, 11, 51, 57.5);
      b.foe('archer', 60.4, 11, 59.4, 61.6);
      b.cp(48.8, 11);
      b.carve(63, 9, 66, 10, 0);
      b.carve(41, 7, 43, 8, 0);                                     // hueco de la maquinaria
      b.potion(50.4, 21);
      b.plume(42, 9);
      L.exit = { x: 63.8 * T, y0: 5 * T, y1: 11 * T };

      b.hint(4.5, 9, 28, 32, 'blade'); b.hint(46, 57, 28, 32, 'lift2'); b.hint(48, 50.5, 22, 26, 'weight'); b.hint(48, 50.4, 17, 21, 'slideblade');

      for (const p of [[6, 29], [20.5, 29], [31, 29], [40, 29], [45, 29], [56, 28], [50, 23], [60, 23], [45, 18], [52, 18], [58, 13], [46, 13], [50, 7], [58, 7]]) b.torch(p[0], p[1], { r: 260 });
      b.win(53, 5, 'slit'); b.win(59, 13, 'slit'); b.win(48, 29, 'slit');
      [[55, 4, 120], [51, 4, 70], [60, 4, 150]].forEach((c) => b.chain(c[0], c[1], c[2]));
      b.prop('crate', 37.4, 32); b.prop('barrel', 38.6, 32); b.prop('rack', 54.6, 11); b.prop('crate', 49.8, 32); b.prop('barrel', 55.6, 26);
    } },

  // ------------------------------------------------------------ III·4 El salón del trono
  { act: 2, num: 'III', sub: 'El salón del trono', theme: 'castle', mood: 2, plumes: 1,
    build(b) {
      b.fill(0, 0, LW - 1, LH - 1);
      b.carve(2, 13, 30, 19, 0); b.hall(2, 30, 13, 20);             // antesala
      L.start = { x: 4.5 * T, y: 20 * T };
      b.fill(18, 17, 20, 17); b.fill(22, 15, 23, 15);
      b.carve(31, 18, 31, 19, 0);
      b.plate(19, 17, b.gate(31, 18));
      b.foe('shield', 13, 20, 9.5, 17);
      b.foe('archer', 27, 20, 25.6, 28.6);
      b.carve(32, 9, 82, 19, 0); b.hall(32, 82, 9, 20);             // salón
      b.drop(39.2, 9, 20, 38.3, 130);
      b.cp(34.2, 20);
      b.foe('sergeant', 44, 20, 40, 48);
      b.foe('sergeant', 50, 20, 45.5, 54);
      b.fill(61, 19, 82, 19);                                       // estrado
      b.foe('captain', 69, 19, 63.5, 75);
      b.carve(83, 17, 90, 18, 0);
      b.gate(83, 17, 2, { boss: true });
      b.potion(58, 20);
      b.plume(23, 15);
      L.exit = { x: 86.4 * T, y0: 13 * T, y1: 19 * T };

      b.hint(2, 6.5, 13, 20, 'hall'); b.hint(33, 35.6, 9, 20, 'elite'); b.hint(57, 60.6, 9, 20, 'captain');

      for (const p of [[4, 15], [11, 15], [25, 15], [34, 12], [59, 12], [64, 12], [72, 12], [80, 12], [87, 17]]) b.torch(p[0], p[1]);
      ['#a8202c', '#2c4f9e', '#b98a26', '#a8202c'].forEach((col, i) => b.win(39 + i * 5, 10, 'glass', 2, 3, { col }));
      [7, 15, 28].forEach((x, i) => b.banner(x, 13, i * 1.7));
      [37, 44.5, 49.5, 54.5, 62, 67, 75].forEach((x, i) => b.banner(x, 9, i * 1.3));
      b.prop('rack', 6.4, 20); b.prop('crate', 29, 20); b.prop('throne', 79, 19);
      b.bowl(62.4, 19); b.bowl(76.4, 19);
      [[42, 9, 60], [52, 9, 90]].forEach((c) => b.chain(c[0], c[1], c[2]));
    } },

  // ============================================================ Acto IV
  { act: 3, num: 'IV', sub: 'La caída del rey y la liberación', theme: 'dawn', mood: 3, plumes: 0,
    build(b) {
      b.fill(0, 0, LW - 1, LH - 1);
      b.carve(3, 19, 38, 27, 0); b.hall(3, 38, 19, 28);  // cámara real
      L.start = { x: 5.5 * T, y: 28 * T };
      [7, 14, 21, 28].forEach((x) => b.win(x, 20, 'open', 3, 5));
      b.bowl(11.6, 28); b.bowl(33.6, 28);
      [5, 12, 19, 26, 33].forEach((x, i) => b.banner(x, 19, i * 1.4));
      b.foe('king', 27, 28, 12, 35.5);
      b.carve(39, 26, 41, 27, 0);
      b.gate(40, 26, 2, { boss: true });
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
      L.bossCp = 0;
      b.potion(2 + 35.6, 28);
      b.prop('turret', 61, 7);
      L.finale = { doorX: 61 * T, y: 7 * T, edgeX: 74.4 * T, open: 0, flag: 0 };
      b.hint(3.5, 8, 19, 28, 'king'); b.hint(42, 48, 22, 28, 'tower');
      b.prop('rack', 36.8, 28); b.prop('crate', 4, 28);
    } },
];
STAGES.forEach((s) => { s.name = ACT_NAMES[s.act]; });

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
  for (const j of L.jets) j.poly = lightPoly(j.x, j.y - 56, 250);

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

function loadStage(n) {
  const A = STAGES[n];
  L = { stage: n, act: A.act, def: A, theme: typeof A.theme === 'string' ? THEMES[A.theme] : A.theme, start: { x: 4.5 * T, y: 28 * T },
    torches: [], windows: [], pillars: [], arches: [], banners: [], chains: [], props: [], shafts: [], beams: [], halls: [], parapets: [],
    plates: [], gates: [], crumbles: [], potions: [], checkpoints: [], enemies: [], bowls: [], hints: [],
    ropes: [], bows: [], logs: [], npcs: [], pickups: [], smokes: [], plats: [], wheels: [], blades: [], jets: [], gusts: [], drops: [], plumes: [],
    exit: null, finale: null, windFrom: 1e9, bossCp: 99 };
  tiles.fill(SOLID); outdoor.fill(0); mat.fill(STONE_M);
  A.build(makeBuilder());
  for (const m of L.plats) if (m.type === 'lin') { // de dónde cuelgan las cadenas
    const tx = Math.floor(m.bx / T), hi = Math.min(m.by, m.by + m.dy); let ty = Math.floor(hi / T) - 1;
    while (ty > 0 && !isSolid(tx, ty) && hi - ty * T < 420) ty--;
    m.top = (ty + 1) * T;
  }
  computeDepth(); placePillars(); bakeLights();
  return L;
}
loadStage(0);
