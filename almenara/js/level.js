'use strict';
// La fortaleza de Peñanegra: rejilla de casillas, objetos y geometría de luz.
//
// Plantas (filas de casillas, y crece hacia abajo):
//   0-13  cielo y adarve (se pisa sobre la fila 14)
//  16-21  gran sala      (se pisa sobre la fila 22)
//  24-29  mazmorras      (se pisa sobre la fila 30)
// Recorrido: mazmorras hacia la derecha, sala hacia la izquierda, adarve hacia la derecha, puente y atalaya.

const LW = 120, LH = 35;
const EMPTY = 0, SOLID = 1, SPIKE = 2, CRUMBLE = 3;
const tiles = new Uint8Array(LW * LH);
const outdoor = new Uint8Array(LW * LH);
const depthMap = new Uint8Array(LW * LH);

const L = {
  start: { x: 4.5 * T, y: 30 * T },
  torches: [], windows: [], pillars: [], arches: [], banners: [], chains: [], props: [], shafts: [],
  plates: [], gates: [], crumbles: [], potions: [], checkpoints: [], enemies: [], bowls: [], hints: [],
  beacon: { x: 113.5 * T, y: 8 * T, lit: 0 },
};

const idx = (x, y) => y * LW + x;
function tileAt(x, y) {
  if (x < 0 || x >= LW) return SOLID;
  if (y < 0 || y >= LH) return EMPTY;
  return tiles[idx(x, y)];
}
const isSolid = (x, y) => { const v = tileAt(x, y); return v === SOLID || v === CRUMBLE; };
const isStatic = (x, y) => tileAt(x, y) === SOLID;
const isOut = (x, y) => (x < 0 || x >= LW || y >= LH ? false : y < 0 ? true : outdoor[idx(x, y)] === 1);

(function buildLevel() {
  const fill = (x0, y0, x1, y1, v = SOLID) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { tiles[idx(x, y)] = v; if (v === SOLID) outdoor[idx(x, y)] = 0; } };
  const carve = (x0, y0, x1, y1, out = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { tiles[idx(x, y)] = EMPTY; outdoor[idx(x, y)] = out; } };
  const spikes = (x0, x1, y) => { for (let x = x0; x <= x1; x++) tiles[idx(x, y)] = SPIKE; };
  const crumble = (x0, x1, y) => { for (let x = x0; x <= x1; x++) { tiles[idx(x, y)] = CRUMBLE; L.crumbles.push({ tx: x, ty: y, t: -1, fall: 0, vy: 0, gone: false }); } };

  fill(0, 0, LW - 1, LH - 1);
  carve(0, 0, LW - 1, 13, 1);            // cielo
  fill(0, 4, 2, 13);                     // torre oeste
  carve(3, 16, 66, 21);                  // gran sala
  carve(2, 24, 66, 29);                  // mazmorras

  // --- Mazmorras
  fill(12, 29, 14, 29);                  // escalón
  fill(18, 27, 23, 29);                  // muro para trepar
  carve(29, 30, 30, 31); spikes(29, 30, 31);
  carve(33, 30, 35, 31); spikes(33, 35, 31);
  carve(38, 30, 41, 32); crumble(38, 41, 30); spikes(38, 41, 32);
  fill(58, 24, 58, 27);                  // muro del rastrillo 0
  fill(65, 27, 66, 27);                  // repisas del pozo de subida
  fill(59, 24, 62, 24);
  carve(61, 22, 66, 23);                 // boca del pozo en el suelo de la sala

  // --- Gran sala
  carve(39, 22, 41, 22); spikes(39, 41, 22);
  fill(32, 19, 34, 19);                  // repisa de la losa
  fill(26, 16, 26, 19);                  // muro del rastrillo 1
  fill(20, 19, 21, 19);                  // repisa del elixir
  fill(4, 19, 5, 19);                    // escalera al adarve
  fill(8, 16, 9, 16);
  carve(4, 14, 9, 15, 1);                // hueco de la escalera
  carve(22, 14, 24, 15, 1);              // techo hundido

  // --- Adarve
  fill(42, 11, 46, 13);                  // cubo saliente

  // --- Sima y puente roto
  carve(69, 14, 91, 34, 1);
  fill(69, 14, 73, 14); fill(72, 15, 73, 34);
  crumble(77, 79, 14); fill(78, 15, 78, 34);
  fill(83, 14, 91, 14); fill(84, 15, 85, 34);

  // --- Atalaya
  fill(97, 11, 99, 11);
  fill(100, 8, 119, 13);
  fill(116, 2, 119, 7);

  // Antorchas de pared (casilla)
  const torch = (x, y) => L.torches.push({ x: (x + 0.5) * T, y: (y + 0.5) * T, r: 300, ph: hash2(x, y) * 10 });
  [[6, 26], [15, 26], [20, 25], [25, 26], [30, 26], [36, 26], [43, 26], [51, 26], [56, 26], [63, 27]].forEach((p) => torch(p[0], p[1]));
  [[59, 18], [52, 18], [47, 18], [40, 18], [28, 18], [23, 19], [18, 18], [13, 18], [7, 20]].forEach((p) => torch(p[0], p[1]));

  // Ventanas: saeteras con reja en las mazmorras, ventanales ojivales en la sala
  [3, 10, 22, 33, 40, 47, 54].forEach((x) => L.windows.push({ x, y: 25, w: 1, h: 1, kind: 'slit' }));
  [54, 49, 43, 36, 29, 15, 11].forEach((x) => L.windows.push({ x, y: 17, w: 2, h: 3, kind: 'gothic' }));

  [57, 46, 38, 31, 19].forEach((x, i) => L.banners.push({ x: (x + 0.5) * T, y: 16 * T + 4, ph: i * 1.7 }));
  [[8, 24, 70], [17, 24, 44], [26, 24, 96], [35, 24, 58], [45, 24, 82], [52, 24, 50], [64, 24, 110]].forEach((c) => L.chains.push({ x: (c[0] + 0.5) * T, y: c[1] * T, len: c[2] }));

  const prop = (type, x, row) => L.props.push({ type, x: x * T, y: row * T });
  prop('door', 9.5, 30);
  prop('barrel', 2.9, 30); prop('crate', 7.6, 30); prop('barrel', 16.2, 30); prop('bones', 24.6, 30);
  prop('crate', 45.9, 30); prop('barrel', 46.9, 30); prop('barrel', 57.2, 30); prop('bones', 36.4, 30);
  prop('rack', 58.6, 22); prop('barrel', 45.4, 22); prop('crate', 44.5, 22); prop('crate', 10.6, 22); prop('barrel', 11.6, 22);
  prop('rack', 28.6, 22); prop('crate', 3.6, 22);
  prop('crate', 20.4, 14); prop('barrel', 48.4, 14); prop('crate', 66.9, 14); prop('barrel', 92.6, 14);

  L.gates.push({ tx: 58, ty: 28, h: 2, open: 0, timer: 0 }, { tx: 26, ty: 20, h: 2, open: 0, timer: 0 });
  L.plates.push({ tx: 48, ty: 30, gate: 0, down: 0 }, { tx: 33, ty: 19, gate: 1, down: 0 });

  const cp = (x, row) => L.checkpoints.push({ x: x * T, y: row * T, lit: false, r: 290 });
  cp(44.5, 30); cp(57, 22); cp(12.5, 14); cp(65.5, 14); cp(94.5, 14);

  [[20.5, 19], [44.5, 11], [101.5, 8]].forEach((p) => L.potions.push({ x: p[0] * T, y: p[1] * T, taken: false }));
  [[103, 8], [109.5, 8]].forEach((p) => L.bowls.push({ x: p[0] * T, y: p[1] * T, r: 330 }));

  const foe = (type, x, row, min, max) => L.enemies.push({ type, x: x * T, y: row * T, min: min * T, max: max * T });
  foe('guard', 53, 30, 49.5, 56.8);
  foe('guard', 47, 22, 42.6, 53);
  foe('sergeant', 16, 22, 11, 24.5);
  foe('guard', 32, 14, 26, 40.5);
  foe('sergeant', 54, 14, 48, 61);
  foe('guard', 88, 14, 86, 91);
  foe('boss', 108, 8, 101.5, 112);

  // Consejos: zona en casillas y clave de texto
  const hint = (x0, x1, y0, y1, key) => L.hints.push({ x0: x0 * T, x1: x1 * T, y0: y0 * T, y1: y1 * T, key, done: false });
  hint(2, 9, 24, 30, 'move');
  hint(9.5, 12, 24, 30, 'jump');
  hint(15, 18, 24, 30, 'climb');
  hint(25, 28.5, 24, 30, 'spikes');
  hint(35.5, 38, 24, 30, 'crumble');
  hint(43, 46, 24, 30, 'checkpoint');
  hint(46, 49.5, 24, 30, 'sword');
  hint(56, 58, 24, 30, 'gate');
  hint(60, 64, 24, 30, 'sheathe');
  hint(27, 31.5, 16, 22, 'plate');
  hint(66, 69, 8, 14, 'bridge');
})();

// Profundidad de cada casilla sólida respecto al hueco más cercano (1 = borde).
(function computeDepth() {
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
})();

// Pilastras y arcos de la gran sala, colocados donde la pared queda libre.
(function placePillars() {
  let last = -99;
  const blocked = (x) => L.windows.some((w) => w.kind === 'gothic' && x >= w.x - 1 && x <= w.x + w.w) || L.torches.some((t) => Math.floor(t.x / T) === x && t.y < 22 * T);
  for (let x = 4; x <= 65; x++) {
    let free = true;
    for (let y = 16; y <= 21; y++) if (tileAt(x, y) !== EMPTY || isOut(x, y)) free = false;
    if (!free || blocked(x) || x - last < 5) continue;
    L.pillars.push({ x: (x + 0.5) * T, y0: 16 * T, y1: 22 * T, tx: x });
    last = x;
  }
  for (let i = 0; i + 1 < L.pillars.length; i++) {
    const a = L.pillars[i], b = L.pillars[i + 1];
    if (b.tx - a.tx > 9) continue;
    let clear = true;
    for (let x = a.tx; x <= b.tx; x++) if (tileAt(x, 16) !== EMPTY || isOut(x, 15) || tileAt(x, 15) !== SOLID) clear = false;
    if (clear) L.arches.push({ x0: a.x, x1: b.x, y: 16 * T });
  }
})();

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

(function bakeLights() {
  for (const t of L.torches) t.poly = lightPoly(t.x, t.y, t.r);
  for (const c of L.checkpoints) { c.ly = c.y - 34; c.poly = lightPoly(c.x, c.ly, c.r); }
  for (const b of L.bowls) { b.ly = b.y - 40; b.poly = lightPoly(b.x, b.ly, b.r); }
  L.beacon.ly = L.beacon.y - 70; L.beacon.poly = lightPoly(L.beacon.x, L.beacon.ly, 620);

  // Haces de luna: bajan en diagonal desde cada hueco hasta la primera piedra.
  const SH = -0.42; // desplazamiento horizontal por unidad de caída (la luna queda a la derecha)
  function shaft(x0, x1, y, maxLen, alpha) {
    const cx = (x0 + x1) / 2; let len = 0;
    while (len < maxLen) { const px = cx + SH * (len + 8), py = y + len + 8; if (isStatic(Math.floor(px / T), Math.floor(py / T))) break; len += 8; }
    if (len < 24) return;
    const sp = len * 0.12;
    L.shafts.push({ pts: [x0, y, x1, y, x1 + SH * len + sp, y + len, x0 + SH * len - sp, y + len], y0: y, y1: y + len, cx: cx + SH * len * 0.5, alpha });
  }
  for (const w of L.windows) {
    const x0 = w.x * T + (w.kind === 'slit' ? 12 : 16), x1 = (w.x + w.w) * T - (w.kind === 'slit' ? 12 : 16);
    shaft(x0, x1, (w.y + (w.kind === 'slit' ? 0.3 : 0.9)) * T, w.kind === 'slit' ? 250 : 330, w.kind === 'slit' ? 0.5 : 1);
  }
  shaft(22 * T + 6, 25 * T - 6, 16 * T, 300, 1.1);
  shaft(4 * T + 10, 10 * T - 10, 16 * T, 300, 0.8);
})();
