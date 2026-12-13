'use strict';
/* LEGISLATURA Z 3D · niveles: cada ciudad se construye con un pequeño trazador de rejilla.
   Coordenadas en celdas: x hacia el este, z hacia el sur. */

const DOOR_H = 1.02;

/* Trazador: muros por letra, zonas por nombre, puertas y cosas con posición */
function MapB(w, h, wall) {
  const g = [], zn = [], things = [], doors = [];
  for (let z = 0; z < h; z++) { g.push(new Array(w).fill(wall)); zn.push(new Array(w).fill(null)); }
  const ok = (x, z) => x >= 0 && z >= 0 && x < w && z < h;
  let ox = 0, oz = 0;
  const b = {
    w, h, g, zn, things, doors,
    at(x, z) { ox = x; oz = z; return b; }, // desplaza lo que venga después (para unir barrios hechos por separado)
    box(x0, z0, x1, z1, ch) { for (let z = z0 + oz; z <= z1 + oz; z++) for (let x = x0 + ox; x <= x1 + ox; x++) if (ok(x, z)) { g[z][x] = ch; zn[z][x] = null; } return b; },
    room(x0, z0, x1, z1, zone) { for (let z = z0 + oz; z <= z1 + oz; z++) for (let x = x0 + ox; x <= x1 + ox; x++) if (ok(x, z)) { g[z][x] = '.'; zn[z][x] = zone; } return b; },
    door(x, z, kind = '/', o = {}) { x += ox; z += oz; g[z][x] = '.'; zn[z][x] = '#door'; doors.push(Object.assign({ x, z, kind }, o)); return b; },
    t(kind, x, z, o = {}) { things.push(Object.assign({ kind, x: x + ox + .5, z: z + oz + .5 }, o)); return b; },
    row(kind, x0, z0, n, dx, dz, o) { for (let i = 0; i < n; i++) b.t(kind, x0 + dx * i, z0 + dz * i, o); return b; }
  };
  return b;
}

/* Compila un nivel: rejilla, celdas, puertas, luces y lista de cosas */
function compileLevel(D) {
  const b = MapB(D.w, D.h, D.fill); D.build(b);
  const w = D.w, h = D.h, n = w * h, names = Object.keys(D.tex), tid = {}; names.forEach((k, i) => { tid[k] = i; });
  const T = k => { if (k === undefined || k === null) return -1; if (tid[k] === undefined) throw new Error('textura sin definir: ' + k); return tid[k]; };
  const M = { w, h, solid: new Uint8Array(n), door: new Uint8Array(n), wt: new Array(n), cell: new Array(n), region: new Int16Array(n).fill(-1), doors: [], lights: [], boxes: [], rep: names.map(k => (D.rep && D.rep[k]) || 1), names, tid, things: b.things, D };
  M.facade = { t: T(D.facade.t), up: T(D.facade.up), h: D.facade.h };
  const zc = {};
  const zone = k => { if (zc[k]) return zc[k]; const Z = D.zones[k]; if (!Z) throw new Error('zona sin definir: ' + k); return zc[k] = { f: T(Z.f), c: Z.c ? T(Z.c) : -1, h: Z.h || FLOOR_H, wall: T(Z.wall), up: T(Z.up), amb: Z.amb, out: !Z.c, name: k, light: Z.light }; };
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x, ch = b.g[z][x];
    if (ch !== '.') { const W = D.walls[ch]; if (!W) throw new Error('muro sin definir: ' + ch); M.solid[i] = 1; M.wt[i] = { t: T(W.t), up: T(W.up), h: W.h || D.facade.h, force: !!W.force }; }
    else if (b.zn[z][x] !== '#door') M.cell[i] = zone(b.zn[z][x] || 'out');
  }
  const at = (x, z) => x < 0 || z < 0 || x >= w || z >= h ? null : M.cell[z * w + x];
  for (const d of b.doors) {
    const i = d.z * w + d.x, ns = M.solid[i - w] && M.solid[i + w], ax = ns ? 'x' : 'z';
    const nb = ax === 'x' ? [at(d.x - 1, d.z), at(d.x + 1, d.z)] : [at(d.x, d.z - 1), at(d.x, d.z + 1)], ref = nb.find(c => c && !c.out) || nb.find(c => c) || zone('out');
    M.cell[i] = { f: ref.f, c: T('frame'), h: DOOR_H, wall: T('frame'), up: -1, amb: ref.amb, out: false, name: '#door' };
    M.door[i] = 1;
    M.doors.push({ x: d.x, z: d.z, ax, open: 0, want: 0, h: DOOR_H, kind: d.kind, locked: d.kind !== '/', t: T(d.kind === '/' ? 'door' : d.kind === '=' ? 'doorkey' : 'doorgate'), i, hold: 0, tag: d.tag });
  }
  // regiones: celdas abiertas conectadas sin cruzar puertas
  let rid = 0;
  for (let s = 0; s < n; s++) {
    if (M.solid[s] || M.door[s] || M.region[s] >= 0) continue;
    const q = [s]; M.region[s] = rid;
    while (q.length) { const c = q.pop(), cx = c % w, cz = (c / w) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= w || z >= h) continue; const j = z * w + x; if (M.solid[j] || M.door[j] || M.region[j] >= 0) continue; M.region[j] = rid; q.push(j); } }
    rid++;
  }
  // farolas y árboles, pegados a la fachada más cercana para no estorbar el paso
  for (const t of b.things) if (t.kind === 'lamp' || t.kind === 'tree') { const cx = Math.floor(t.x), cz = Math.floor(t.z); for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const x = cx + dx, z = cz + dz; if (x >= 0 && z >= 0 && x < w && z < h && M.solid[z * w + x]) { t.x += dx * .3; t.z += dz * .3; t.flush = true; break; } } }
  // luces y pilares a partir de las cosas
  for (const t of b.things) {
    const C = at(Math.floor(t.x), Math.floor(t.z));
    if (t.kind === 'lamp') { const L = D.lamp; M.lights.push({ x: t.x, z: t.z, y: L.y, c: t.c || L.c, r: t.r || L.r, i: t.i || L.i }); }
    else if (t.kind === 'ceil') { const L = D.ceil; M.lights.push({ x: t.x, z: t.z, y: C ? C.h - .15 : 1.1, c: t.c || L.c, r: t.r || L.r, i: t.i || L.i }); }
    else if (t.kind === 'glow') M.lights.push({ x: t.x, z: t.z, y: t.y || .5, c: t.c, r: t.r || 3, i: t.i || 1 });
    else if (t.kind === 'pillar') { const s = t.s || .3, hh = C ? (C.out ? (t.h || 1.3) : C.h) : 1.3; M.boxes.push({ x0: t.x - s, z0: t.z - s, x1: t.x + s, z1: t.z + s, y0: 0, y1: hh, t: T(t.t || 'column'), r: s }); }
    else if (t.kind === 'crate') { const s = t.s || .32; M.boxes.push({ x0: t.x - s, z0: t.z - s, x1: t.x + s, z1: t.z + s, y0: 0, y1: t.h || .62, t: T(t.t || 'crate'), r: s }); }
  }
  const sa = D.sun; M.sun = sa ? { dx: Math.cos(sa.a), dz: Math.sin(sa.a), tan: sa.tan, c: sa.c } : null;
  return M;
}

const N_ = -Math.PI / 2, E_ = 0, S_ = Math.PI / 2, W_ = Math.PI; // rumbos

const LV3 = [];

/* ============ MADRID · atardecer, calles y el Congreso ============ */
LV3.push({
  id: 'madrid', city: 'Madrid', tag: 'cañón', title: 'Operación Caja B', w: 40, h: 32, fill: 'A', sky: 'madrid', song: 0,
  fog: [.62, .36, .3], fogD: .034, wet: .12, weather: 'dust', grade: { tint: [1.04, 1, .95], sat: 1.08, con: 1.05, bloom: 1 }, sun: { a: -2.5, tan: .5, c: [.95, .5, .22] },
  boss: { name: 'EL TESORERO', hp: 210, sp: 1.25, size: 2, r: .5, shot: 'coin', pats: ['fan', 'summon', 'charge', 'fan', 'marks'], minions: ['walker', 'runner'], gap: 2.5, markSnd: 'bonk',
    look: { seed: 21, skin: '#9aa684', jacket: '#3a2a4a', pants: '#2a1c36', tie: '#c9a23a', shirt: '#efe9da', hat: 'top', band: '#c9a23a', bw: 1.45, item: 'bag', pose: 'armed', stache: '#2a2420', pocket: '#c9a23a', hs: 1.05 } },
  tex: {
    shopA: ['shop', { c: '#c98f5e', sign: 'ULTRAMARINOS', aw: '#9c2420' }], shopB: ['shop', { c: '#b5564a', sign: 'BAR EL ESCAÑO', aw: '#1f5a3c', glow: '#ffd27a' }], shopC: ['shop', { c: '#c9b079', sign: 'ESTANCO', shut: true, sb: '#5a1d16' }],
    facA: ['facade', { c: '#c98f5e', balcony: true, shutter: '#3d5a40' }], facB: ['facade', { c: '#b5564a', balcony: true, shutter: '#2a2622' }], facC: ['facade', { c: '#c9b079', balcony: true, lit: .5 }],
    brick: ['brick', { c: '#8a4a38' }], gov: ['gov', { c: '#c2b294', flag: ['#b3191f', '#f2c21b', '#b3191f'] }], govup: ['facade', { c: '#c2b294', arch: true, lit: .5 }], stone: ['ashlar', { c: '#c2b294', plinth: true }],
    plaster: ['plaster', { c: '#cdbf9e', w: '#5a3a24' }], plasterup: ['plaster', { c: '#cdbf9e', up: true }], poster: ['poster', { base: 'plaster', bo: { c: '#cdbf9e', w: '#5a3a24' }, txt: 'CEREBROS PARA TODOS' }],
    panel: ['panel', { w: '#4a2f1c', gold: true }], panelup: ['panel', { w: '#4a2f1c', up: true, gold: true }], vaultw: ['concrete', { c: '#565a5e', stripe: '#c9a23a' }],
    door: ['door', {}], doorkey: ['door', { lock: '#b3191f', txt: 'SOLO DIPUTADOS · SOLO DIPUTADOS · SOLO' }], doorgate: ['door', { w: '#3a2616', lock: '#c9a23a', txt: 'CERRADO POR VACACIONES · CERRADO POR' }], frame: ['dark', { c: '#241710' }],
    cobble: ['cobble', { c: '#75695c' }], slabs: ['slabs', { c: '#a39682' }], checker: ['checker', {}], parquet: ['parquet', {}], carpet: ['carpet', {}], vaultf: ['slabs', { c: '#5d6066', n: 4 }],
    coffer: ['coffer', { gold: true }], ceilp: ['coffer', { c: '#cfc6ae' }], vaultc: ['concrete', { c: '#4a4d52' }], column: ['column', { c: '#d8ccb4' }], crate: ['door', { w: '#6b4a2a' }]
  },
  rep: { slabs: 2, checker: 2, carpet: 2, cobble: 2, parquet: 2, coffer: 2, ceilp: 2, vaultf: 2 },
  facade: { t: 'shopA', up: 'facA', h: 3.9 },
  walls: {
    A: { t: 'shopA', up: 'facA', h: 3.9 }, B: { t: 'shopB', up: 'facB', h: 5.2 }, C: { t: 'shopC', up: 'facC', h: 3.9 }, D: { t: 'brick', up: 'brick', h: 2.6 },
    G: { t: 'gov', up: 'govup', h: 5.2 }, S: { t: 'stone', up: 'govup', h: 5.2 }, P: { t: 'poster', up: 'plasterup', force: true }, V: { t: 'vaultw', up: 'vaultw', force: true }
  },
  zones: {
    out: { f: 'cobble', amb: [.5, .36, .34] }, plaza: { f: 'slabs', amb: [.54, .38, .35] },
    lobby: { f: 'checker', c: 'coffer', h: 2.6, wall: 'plaster', up: 'plasterup', amb: [.26, .22, .18] },
    wing: { f: 'parquet', c: 'ceilp', h: 1.3, wall: 'plaster', up: 'plasterup', amb: [.2, .17, .14] },
    hemi: { f: 'carpet', c: 'coffer', h: 2.6, wall: 'panel', up: 'panelup', amb: [.22, .16, .12] },
    vault: { f: 'vaultf', c: 'vaultc', h: 1.3, wall: 'vaultw', up: 'vaultw', amb: [.12, .13, .15] }
  },
  lamp: { y: 1.5, c: [1, .72, .38], r: 5.5, i: 2.6 }, ceil: { c: [1, .86, .6], r: 5, i: 1.7 },
  start: { x: 3.5, z: 27.5, a: N_ }, orbit: { x: 20.5, z: 18.5, y: 1.1 }, gateMsg: 'CERRADO: HAZ SITIO CON EL CAÑÓN', shout: ['¡NO ME CONSTA!', '¡ES TODO FALSO!', '¡SIN PREGUNTAS!'],
  kinds: {
    walker: { look: { seed: 11, skin: '#8fa07a', jacket: '#4a4f5c', pants: '#30333c', tie: '#b3191f', hair: 'side', hairc: '#2a2420' } },
    runner: { look: { seed: 12, skin: '#a39a7e', torso: 'office', jacket: '#d8dce4', pants: '#3a3f4a', tie: '#2a4a8a', hair: 'bald', sc: .95, bw: .92 } },
    shooter: { look: { seed: 13, skin: '#7d8c8a', jacket: '#1f3a6a', pants: '#1c2a4a', tie: '#f2c21b', hair: 'side', hairc: '#8a8a8a', item: 'megaphone', pose: 'armed' } },
    tank: { look: { seed: 14, skin: '#7d8c8a', jacket: '#16161a', pants: '#121216', tie: '#16161a', hair: 'bald', shades: true, sc: 1.04, bw: 1.3 } }
  },
  build(b) {
    // manzanas con fachadas distintas
    b.box(5, 15, 10, 21, 'B').box(5, 25, 17, 31, 'C').box(20, 25, 34, 31, 'B').box(30, 15, 34, 21, 'C').box(0, 0, 1, 31, 'D').box(38, 0, 39, 31, 'D').box(0, 29, 39, 31, 'A').box(35, 0, 37, 8, 'D');
    b.box(5, 0, 34, 14, 'G').box(5, 0, 5, 14, 'S').box(34, 0, 34, 14, 'S');
    // calles y plaza
    b.room(2, 15, 4, 28, 'out').room(2, 22, 37, 24, 'out').room(11, 15, 29, 21, 'plaza').room(35, 9, 37, 24, 'out').room(18, 25, 19, 28, 'out').room(2, 12, 4, 14, 'out');
    // el Congreso
    b.room(16, 10, 24, 13, 'lobby').room(7, 10, 14, 13, 'wing').room(26, 10, 33, 13, 'wing').room(30, 5, 33, 8, 'vault').room(11, 1, 29, 8, 'hemi').box(30, 1, 33, 4, 'G');
    b.box(11, 9, 14, 9, 'P').box(26, 9, 29, 9, 'P').box(7, 9, 10, 9, 'P');
    b.door(20, 14, ':', { tag: 'gate' }).door(15, 12, '/').door(25, 12, '/').door(32, 9, '/').door(20, 9, '=');
    // luz
    b.t('lamp', 3, 19).t('lamp', 3, 24).t('lamp', 10, 23).t('lamp', 17, 23).t('lamp', 26, 23).t('lamp', 33, 23).t('lamp', 12, 16).t('lamp', 28, 16).t('lamp', 12, 20).t('lamp', 28, 20).t('lamp', 36, 14).t('lamp', 36, 20).t('lamp', 19, 25);
    b.t('ceil', 18, 11).t('ceil', 22, 11).t('ceil', 20, 13).t('ceil', 9, 11).t('ceil', 12, 12).t('ceil', 28, 11).t('ceil', 31, 12).t('ceil', 31, 6, { c: [.7, .85, 1] }).t('ceil', 14, 3).t('ceil', 26, 3).t('ceil', 20, 6).t('ceil', 14, 7).t('ceil', 26, 7).t('ceil', 20, 2);
    b.t('pillar', 15, 3).t('pillar', 25, 3).t('pillar', 15, 6).t('pillar', 25, 6).t('pillar', 17, 12, { s: .22 }).t('pillar', 23, 12, { s: .22 });
    // misión, jefe y controles
    b.t('cannon', 20, 18).t('spawn', 7, 23).t('spawn', 33, 23).t('spawn', 18, 26).t('spawn', 19, 26).t('spawn', 36, 21).t('spawn', 3, 20);
    b.t('boss', 20, 3).t('bspawn', 12, 1).t('bspawn', 28, 1).t('bspawn', 12, 8).t('bspawn', 28, 8).t('cp', 21, 13);
    // calle del oeste y rincón del norte
    b.t('foe', 3, 23, { k: 'walker' }).t('foe', 2, 20, { k: 'walker' }).t('foe', 4, 17, { k: 'walker' }).t('foe', 3, 13, { k: 'walker' }).t('foe', 2, 12, { k: 'runner' }).t('ammo', 4, 12).t('life', 2, 14).t('barrel', 4, 15);
    // calle mayor
    b.t('foe', 8, 23, { k: 'walker' }).t('foe', 9, 22, { k: 'walker' }).t('foe', 14, 24, { k: 'walker' }).t('foe', 24, 23, { k: 'runner' }).t('foe', 30, 23, { k: 'shooter' }).t('foe', 32, 22, { k: 'walker' }).t('foe', 34, 24, { k: 'walker' });
    b.t('barrel', 22, 24).t('barrel', 23, 24).t('tree', 6, 22).t('tree', 16, 22).t('tree', 31, 24);
    // callejón del sur y callejón del este
    b.t('foe', 18, 27, { k: 'runner' }).t('foe', 19, 28, { k: 'walker' }).t('life', 18, 28).t('ammo', 19, 27);
    b.t('foe', 36, 19, { k: 'walker' }).t('foe', 35, 16, { k: 'walker' }).t('foe', 37, 13, { k: 'shooter' }).t('foe', 36, 11, { k: 'walker' }).t('wp', 36, 9, { wi: 2 }).t('barrel', 35, 10).t('ammo', 37, 9);
    // plaza
    b.t('foe', 14, 17, { k: 'walker' }).t('foe', 26, 19, { k: 'walker' }).t('foe', 22, 16, { k: 'shooter' }).t('tree', 13, 19).t('tree', 27, 17).t('bench', 16, 20).t('bench', 24, 20).t('barrel', 29, 21);
    // Congreso
    b.t('foe', 18, 11, { k: 'walker' }).t('foe', 22, 11, { k: 'walker' }).t('foe', 20, 10, { k: 'shooter' }).t('foe', 23, 13, { k: 'walker' });
    b.t('foe', 12, 11, { k: 'walker' }).t('foe', 10, 12, { k: 'walker' }).t('foe', 8, 13, { k: 'runner' }).t('foe', 9, 10, { k: 'walker' }).t('wp', 7, 11, { wi: 1 }).t('desk', 11, 10).t('desk', 13, 13).t('ammo', 7, 13);
    b.t('foe', 28, 11, { k: 'runner' }).t('foe', 30, 12, { k: 'walker' }).t('foe', 32, 11, { k: 'runner' }).t('foe', 29, 13, { k: 'walker' }).t('desk', 27, 10).t('desk', 31, 13).t('life', 33, 13);
    b.t('foe', 32, 7, { k: 'tank' }).t('key', 31, 5).t('ammo', 33, 5).t('ammo', 30, 5).t('barrel', 30, 8);
  }
});

/* ============ PARÍS · noche, catacumbas y el palacio ============ */
LV3.push({
  id: 'paris', city: 'París', tag: 'contrarreloj', title: 'Moción de censura', w: 40, h: 30, fill: 'A', sky: 'paris', song: 1,
  fog: [.1, .12, .22], fogD: .05, wet: .6, weather: 'drizzle', grade: { tint: [.97, 1, 1.07], sat: 1.06, con: 1.06, bloom: 1.15 }, sun: { a: -1.9, tan: .8, c: [.2, .26, .42] },
  boss: { name: 'EL MARISCAL', hp: 260, sp: 1.3, size: 2, r: .5, shot: 'bottle', pats: ['burst', 'line', 'summon', 'burst', 'charge'], minions: ['runner', 'walker'], gap: 2.4,
    look: { seed: 31, skin: '#93a08a', torso: 'coat', jacket: '#26365e', pants: '#7a1f24', hat: 'kepi', hatc: '#7a1f24', band: '#c9a23a', stache: '#d8d2c4', sash: ['#22408a', '#f0ece0', '#b3191f'], bw: 1.4, cuff: '#c9a23a', hs: 1.05 } },
  tex: {
    shopA: ['shop', { c: '#cfc4a8', sign: 'CAFÉ LA MOTION', aw: '#7a1f2a', glow: '#ffd9a0' }], shopB: ['shop', { c: '#bdb49c', sign: 'BOULANGERIE', aw: '#274a6a', glow: '#ffe2b0' }], shopC: ['shop', { c: '#c9bfa6', sign: 'TABAC', shut: true, sb: '#2f3a44' }],
    facA: ['facade', { c: '#cfc4a8', balcony: true, shutter: '#4a5560', lit: .3 }], facB: ['facade', { c: '#bdb49c', balcony: true, lit: .45 }], facC: ['facade', { c: '#c9bfa6', balcony: true, shutter: '#5a4a3c', lit: .2 }],
    brick: ['brick', { c: '#4c3c3a' }], bones: ['bones', {}], ely: ['gov', { c: '#d2c8ae', flag: ['#22408a', '#f0ece0', '#b3191f'] }], elyup: ['facade', { c: '#d2c8ae', arch: true, lit: .6 }],
    damask: ['plaster', { c: '#7a2a34', damask: '#c9a23a', w: '#3a2416' }], damaskup: ['plaster', { c: '#7a2a34', damask: '#c9a23a', up: true }], mirror: ['panel', { w: '#d8d2c0', gold: true }], mirrorup: ['panel', { w: '#d8d2c0', up: true, gold: true }],
    door: ['door', { w: '#2c3a4a' }], doorkey: ['door', { lock: '#b3191f' }], doorgate: ['door', { metal: true, lock: '#c9a23a', txt: 'PALAIS · ACCÈS INTERDIT · PALAIS · ACCÈS' }], frame: ['dark', { c: '#1c1814' }],
    cobble: ['cobble', { c: '#5c5a62', wet: true }], slabs: ['slabs', { c: '#77747a', wet: true }], earth: ['earth', { c: '#4a4036' }], checker: ['checker', { a: '#e8e2d2', b: '#2a2a30' }], carpet: ['carpet', { c: '#22306a', d: '#c9a23a' }],
    vault: ['vault', { c: '#5a5248', drip: true }], coffer: ['coffer', { gold: true }], column: ['column', { c: '#ddd4c0' }], crate: ['door', { w: '#5a4630' }]
  },
  rep: { cobble: 2, slabs: 2, checker: 2, carpet: 2, earth: 2, coffer: 2, vault: 2 },
  facade: { t: 'shopA', up: 'facA', h: 5.2 },
  walls: {
    A: { t: 'shopA', up: 'facA', h: 5.2 }, B: { t: 'shopB', up: 'facB', h: 5.2 }, C: { t: 'shopC', up: 'facC', h: 3.9 }, D: { t: 'brick', up: 'brick', h: 2.6 },
    E: { t: 'ely', up: 'elyup', h: 5.2 }, K: { t: 'bones', up: 'bones', force: true }
  },
  zones: {
    out: { f: 'cobble', amb: [.26, .28, .42] }, plaza: { f: 'slabs', amb: [.28, .3, .44] },
    cata: { f: 'earth', c: 'vault', h: 1.3, wall: 'bones', up: 'bones', amb: [.17, .14, .12] },
    palace: { f: 'checker', c: 'coffer', h: 2.6, wall: 'damask', up: 'damaskup', amb: [.24, .19, .16] },
    hall: { f: 'carpet', c: 'coffer', h: 2.6, wall: 'mirror', up: 'mirrorup', amb: [.26, .22, .18] }
  },
  lamp: { y: 1.5, c: [1, .8, .5], r: 5.5, i: 2.8 }, ceil: { c: [1, .84, .58], r: 5, i: 1.8 },
  start: { x: 2.5, z: 24.5, a: E_ }, gateMsg: 'CERRADO: DESACTIVA ANTES LAS CARGAS', shout: ['¡LIBERTÉ!', '¡ÉGALITÉ!', '¡DIMISIÓN, JAMÁS!'],
  kinds: {
    walker: { look: { seed: 32, skin: '#8f9c84', jacket: '#2c3144', pants: '#22252e', tie: '#22408a', hat: 'beret', hatc: '#1c1c22', hair: 'side', hairc: '#3a2c22', stache: '#3a2c22' } },
    runner: { look: { seed: 33, skin: '#a29a82', torso: 'office', jacket: '#e4e0d4', pants: '#2c3144', tie: '#b3191f', hair: 'long', hairc: '#5a3a22', sc: .95, bw: .9 } },
    shooter: { look: { seed: 34, skin: '#7f8e8c', torso: 'coat', jacket: '#3a3440', pants: '#26222c', hat: 'kepi', hatc: '#26365e', band: '#c9a23a', item: 'megaphone', pose: 'armed', sash: ['#22408a', '#f0ece0', '#b3191f'] } },
    tank: { look: { seed: 35, skin: '#7d8a80', torso: 'beef', jacket: '#1c2030', pants: '#14161e', hat: 'kepi', hatc: '#14161e', band: '#b3191f', shades: true, sc: 1.05, bw: 1.32 } }
  },
  build(b) {
    b.box(4, 10, 15, 22, 'B').box(24, 0, 39, 22, 'E').box(0, 27, 39, 29, 'C').box(0, 0, 0, 29, 'D').box(39, 23, 39, 26, 'D').box(4, 0, 23, 6, 'C');
    // bulevar, calles y plaza
    b.room(1, 23, 38, 26, 'out').room(1, 7, 3, 22, 'out').room(4, 7, 23, 9, 'out').room(16, 10, 23, 22, 'plaza').room(35, 11, 38, 22, 'out');
    // catacumbas
    b.room(5, 11, 14, 21, 'cata').box(7, 13, 8, 18, 'K').box(11, 11, 12, 16, 'K').box(10, 19, 12, 19, 'K').box(13, 18, 13, 18, 'K');
    b.door(4, 17, '/').door(15, 13, '/');
    // palacio y salón del jefe
    b.room(25, 12, 33, 21, 'palace').room(25, 1, 38, 9, 'hall').room(29, 10, 29, 11, 'palace');
    b.door(24, 16, ':', { tag: 'gate' }).door(29, 10, '/');
    // luz
    b.t('lamp', 5, 23).t('lamp', 12, 26).t('lamp', 19, 23).t('lamp', 26, 26).t('lamp', 33, 23).t('lamp', 1, 20).t('lamp', 3, 14).t('lamp', 1, 8).t('lamp', 9, 7).t('lamp', 16, 9).t('lamp', 22, 7).t('lamp', 17, 12).t('lamp', 22, 15).t('lamp', 17, 20).t('lamp', 38, 19).t('lamp', 35, 13);
    b.t('ceil', 6, 12, { c: [1, .55, .22] }).t('ceil', 9, 20, { c: [1, .55, .22] }).t('ceil', 13, 12, { c: [1, .55, .22] }).t('ceil', 10, 15, { c: [1, .55, .22] }).t('ceil', 6, 20, { c: [1, .55, .22] });
    b.t('ceil', 27, 14).t('ceil', 31, 14).t('ceil', 29, 18).t('ceil', 27, 20).t('ceil', 32, 20).t('ceil', 28, 3).t('ceil', 35, 3).t('ceil', 31, 6).t('ceil', 27, 7).t('ceil', 36, 7);
    b.t('pillar', 27, 16, { s: .24 }).t('pillar', 31, 16, { s: .24 }).t('pillar', 28, 4).t('pillar', 35, 4).t('pillar', 28, 7).t('pillar', 35, 7);
    // misión: cuatro cargas
    b.t('bomb', 12, 8).t('bomb', 37, 12).t('bomb', 6, 13).t('bomb', 13, 20);
    b.t('spawn', 2, 8).t('spawn', 20, 8).t('spawn', 2, 22).t('spawn', 22, 24).t('spawn', 37, 24).t('spawn', 36, 21).t('spawn', 9, 12).t('spawn', 14, 17).t('spawn', 18, 11).t('spawn', 22, 21).t('spawn', 9, 25).t('spawn', 36, 16);
    b.t('boss', 32, 5).t('bspawn', 26, 2).t('bspawn', 37, 2).t('bspawn', 26, 8).t('bspawn', 37, 8).t('cp', 19, 16).t('cp', 26, 17);
    // bulevar
    b.t('foe', 7, 24, { k: 'walker' }).t('foe', 10, 25, { k: 'walker' }).t('foe', 14, 24, { k: 'runner' }).t('foe', 21, 25, { k: 'walker' }).t('foe', 25, 24, { k: 'shooter' }).t('foe', 29, 25, { k: 'walker' }).t('foe', 33, 24, { k: 'runner' });
    b.t('wp', 6, 26, { wi: 1 }).t('ammo', 17, 26).t('barrel', 23, 26).t('barrel', 24, 26).t('tree', 8, 23).t('tree', 16, 23).t('tree', 30, 23).t('bench', 12, 23);
    // calle oeste y norte
    b.t('foe', 2, 19, { k: 'walker' }).t('foe', 1, 15, { k: 'walker' }).t('foe', 3, 11, { k: 'runner' }).t('foe', 6, 8, { k: 'walker' }).t('foe', 10, 9, { k: 'shooter' }).t('foe', 15, 7, { k: 'walker' }).t('foe', 19, 8, { k: 'runner' }).t('life', 1, 7).t('ammo', 22, 9).t('barrel', 14, 9);
    // plaza
    b.t('foe', 18, 14, { k: 'walker' }).t('foe', 21, 18, { k: 'walker' }).t('foe', 20, 12, { k: 'shooter' }).t('foe', 17, 21, { k: 'tank' }).t('tree', 17, 17).t('tree', 22, 13).t('bench', 20, 16).t('ammo', 23, 22);
    // calle este
    b.t('foe', 36, 20, { k: 'walker' }).t('foe', 37, 17, { k: 'runner' }).t('foe', 35, 15, { k: 'shooter' }).t('foe', 37, 13, { k: 'walker' }).t('wp', 36, 11, { wi: 3 }).t('life', 38, 11).t('barrel', 35, 18);
    // catacumbas
    b.t('foe', 6, 16, { k: 'walker' }).t('foe', 9, 12, { k: 'runner' }).t('foe', 10, 17, { k: 'walker' }).t('foe', 13, 14, { k: 'walker' }).t('foe', 9, 21, { k: 'runner' }).t('foe', 14, 20, { k: 'walker' }).t('ammo', 5, 21).t('life', 14, 11).t('crate', 5, 11).t('crate', 9, 14);
    // palacio
    b.t('foe', 27, 13, { k: 'walker' }).t('foe', 31, 13, { k: 'shooter' }).t('foe', 29, 19, { k: 'tank' }).t('foe', 32, 18, { k: 'walker' }).t('foe', 26, 20, { k: 'runner' }).t('foe', 33, 21, { k: 'runner' }).t('ammo', 33, 12).t('ammo', 25, 21).t('life', 33, 16).t('desk', 26, 13).t('desk', 32, 20);
  }
});

/* ============ LONDRES · niebla, el patio y los sótanos del Parlamento ============ */
LV3.push({
  id: 'londres', city: 'Londres', tag: 'pólvora', title: 'Orden en la cámara', w: 38, h: 30, fill: 'A', sky: 'londres', song: 2,
  fog: [.46, .49, .48], fogD: .085, wet: .9, weather: 'rain', grade: { tint: [.96, 1.01, 1.02], sat: .9, con: 1.07, bloom: .9 }, sun: { a: -1.2, tan: 1.2, c: [.28, .3, .3] },
  boss: { name: 'LORD CANCILLER', hp: 300, sp: 1.2, size: 2.05, r: .5, shot: 'paper', pats: ['marks', 'burst', 'summon', 'line', 'charge', 'fan'], minions: ['walker', 'runner'], gap: 2.3, markSnd: 'bell',
    look: { seed: 41, skin: '#9aa790', torso: 'robe', jacket: '#16161c', trim: '#c9a23a', hat: 'wig', hatc: '#e4dfd0', bw: 1.45, item: 'gavel', pose: 'armed', hs: 1.08 } },
  tex: {
    shopA: ['shop', { c: '#6e4a3c', sign: 'THE WHIP & VOTE', aw: '#1f3a2c', glow: '#ffcf8a' }], shopB: ['shop', { c: '#5c4438', sign: 'FISH & CHIPS', aw: '#7a1f24', glow: '#ffe0a8' }],
    facA: ['facade', { c: '#6e4a3c', brick: true, lit: .35 }], facB: ['facade', { c: '#5c4438', brick: true, lit: .2, streak: true }],
    goth: ['ashlar', { c: '#a89a78', plinth: true, streak: true }], gothup: ['facade', { c: '#a89a78', arch: true, lit: .5, streak: true }], brick: ['brick', { c: '#5a3c30', moss: true }], cbrick: ['brick', { c: '#4a342c', m: '#2a201c' }],
    panel: ['panel', { w: '#3a2a1a', gold: true }], panelup: ['panel', { w: '#3a2a1a', up: true, gold: true }], stonein: ['ashlar', { c: '#8a8272' }],
    door: ['door', { w: '#3a2a1c' }], doorkey: ['door', { lock: '#b3191f' }], doorgate: ['door', { w: '#2c2016', lock: '#c9a23a', txt: 'MEMBERS ONLY · MEMBERS ONLY · MEMBERS' }], frame: ['dark', { c: '#1a1410' }],
    cobble: ['cobble', { c: '#56585c', wet: true }], yardf: ['slabs', { c: '#77786e', moss: true, wet: true }], earth: ['earth', { c: '#3c342c' }], checker: ['checker', { a: '#cfc8b4', b: '#4a2a22' }], carpet: ['carpet', { c: '#1f4a2c', d: '#c9a23a' }],
    vault: ['vault', { c: '#5c4a3c' }], coffer: ['coffer', { c: '#5a4630', gold: true }], beams: ['beams', { c: '#3a2a1c' }], column: ['column', { c: '#8a8272' }], crate: ['door', { w: '#5a4630' }]
  },
  rep: { cobble: 2, yardf: 2, earth: 2, checker: 2, carpet: 2, coffer: 2, vault: 2, beams: 2 },
  facade: { t: 'shopA', up: 'facA', h: 3.9 },
  walls: { A: { t: 'shopA', up: 'facA', h: 3.9 }, B: { t: 'shopB', up: 'facB', h: 3.9 }, D: { t: 'brick', up: 'brick', h: 2.6 }, P: { t: 'goth', up: 'gothup', h: 5.2 } },
  zones: {
    out: { f: 'cobble', amb: [.36, .39, .4] }, yard: { f: 'yardf', amb: [.38, .41, .41] },
    cellar: { f: 'earth', c: 'vault', h: 1.3, wall: 'cbrick', up: 'cbrick', amb: [.17, .14, .115] },
    arm: { f: 'checker', c: 'beams', h: 1.3, wall: 'stonein', up: 'stonein', amb: [.17, .15, .13] },
    commons: { f: 'carpet', c: 'coffer', h: 2.6, wall: 'panel', up: 'panelup', amb: [.2, .18, .13] }
  },
  lamp: { y: 1.5, c: [1, .82, .5], r: 5, i: 2.6 }, ceil: { c: [1, .7, .36], r: 4.6, i: 1.7 },
  start: { x: 2.5, z: 26.5, a: E_ }, gateMsg: 'SOLO MIEMBROS: BAJA ANTES AL SÓTANO', shout: ['¡ORDEN! ¡ORDEN!', '¡HEAR, HEAR!', '¡RETÍRELO!'],
  kinds: {
    walker: { look: { seed: 42, skin: '#93a28c', torso: 'robe', jacket: '#7a1c20', trim: '#e8e2d2', hat: 'wig', hatc: '#dcd6c4' } },
    runner: { look: { seed: 43, skin: '#a39c84', jacket: '#2a2c30', pants: '#3a3c40', tie: '#5a1c2a', hat: 'bowler', hatc: '#16161a', sc: .95, bw: .92, stache: '#2a2420' } },
    shooter: { look: { seed: 44, skin: '#7f8e8c', torso: 'coat', jacket: '#1f3a2c', pants: '#1c2a22', hat: 'top', hatc: '#16161a', band: '#7a1c20', item: 'megaphone', pose: 'armed' } },
    tank: { look: { seed: 45, skin: '#8a947e', torso: 'guard', jacket: '#a01c1c', pants: '#16161c', trim: '#c9a23a', hat: 'beefeater', hatc: '#16161c', band: '#c9a23a', beard: '#8a8272', sc: 1.05, bw: 1.3 } },
    torch: { sp: 1.55, look: { seed: 46, skin: '#8c9a80', torso: 'coat', jacket: '#2a2420', pants: '#2a2420', hat: 'capotain', hatc: '#1c1814', band: '#8a8272', beard: '#5a3a22', item: 'torch', pose: 'armed', sc: .97 } }
  },
  build(b) {
    b.box(3, 0, 32, 15, 'P').box(0, 0, 0, 29, 'D').box(37, 0, 37, 29, 'D').box(0, 28, 37, 29, 'B').box(1, 0, 2, 24, 'B').box(12, 24, 24, 24, 'B');
    // calles y patio
    b.room(1, 25, 36, 27, 'out').room(33, 4, 36, 24, 'out').room(4, 16, 30, 23, 'yard').room(6, 24, 8, 24, 'out').room(26, 24, 28, 24, 'out').room(31, 20, 32, 21, 'out');
    // sótano, armería y cámara
    b.room(5, 9, 27, 14, 'cellar').room(29, 9, 31, 13, 'arm').room(7, 1, 27, 7, 'commons');
    b.door(17, 15, '/').door(6, 15, '/').door(28, 11, '/').door(32, 11, '/').door(17, 8, ':', { tag: 'gate' });
    // luz
    b.t('lamp', 4, 27).t('lamp', 11, 25).t('lamp', 18, 27).t('lamp', 25, 25).t('lamp', 32, 27).t('lamp', 36, 22).t('lamp', 33, 16).t('lamp', 36, 10).t('lamp', 33, 5).t('lamp', 5, 17).t('lamp', 29, 17).t('lamp', 11, 22).t('lamp', 23, 22).t('lamp', 14, 17).t('lamp', 20, 17);
    b.t('ceil', 8, 12).t('ceil', 13, 10).t('ceil', 17, 13).t('ceil', 21, 10).t('ceil', 25, 12).t('ceil', 30, 11, { c: [1, .84, .6] });
    b.t('ceil', 10, 3, { c: [1, .86, .6] }).t('ceil', 17, 2, { c: [1, .86, .6] }).t('ceil', 24, 3, { c: [1, .86, .6] }).t('ceil', 13, 6, { c: [1, .86, .6] }).t('ceil', 21, 6, { c: [1, .86, .6] });
    b.t('pillar', 10, 11, { s: .26 }).t('pillar', 15, 12, { s: .26 }).t('pillar', 19, 11, { s: .26 }).t('pillar', 24, 12, { s: .26 }).t('pillar', 11, 2).t('pillar', 23, 2).t('pillar', 11, 6).t('pillar', 23, 6);
    // misión: los barriles de pólvora y por dónde llegan los conspiradores
    b.t('keg', 7, 10).t('keg', 12, 13).t('keg', 17, 10).t('keg', 22, 13).t('keg', 26, 10);
    b.t('spawn', 5, 22).t('spawn', 29, 22).t('spawn', 17, 23).t('spawn', 34, 8, { side: 1 }).t('spawn', 35, 14, { side: 1 }).t('spawn', 10, 23).t('spawn', 24, 23);
    b.t('boss', 17, 3).t('bspawn', 8, 1).t('bspawn', 26, 1).t('bspawn', 8, 7).t('bspawn', 26, 7).t('cp', 16, 17);
    // calle sur
    b.t('foe', 6, 26, { k: 'walker' }).t('foe', 9, 27, { k: 'runner' }).t('foe', 14, 26, { k: 'walker' }).t('foe', 19, 25, { k: 'shooter' }).t('foe', 23, 27, { k: 'walker' }).t('foe', 29, 26, { k: 'walker' }).t('foe', 34, 26, { k: 'runner' });
    b.t('wp', 12, 27, { wi: 1 }).t('ammo', 21, 27).t('barrel', 16, 25).t('barrel', 30, 27).t('bench', 5, 25).t('life', 36, 27);
    // calle este y armería
    b.t('foe', 35, 21, { k: 'walker' }).t('foe', 34, 17, { k: 'shooter' }).t('foe', 36, 13, { k: 'walker' }).t('foe', 34, 9, { k: 'runner' }).t('foe', 35, 6, { k: 'tank' }).t('ammo', 36, 4).t('life', 33, 4).t('barrel', 36, 18);
    b.t('foe', 30, 10, { k: 'walker' }).t('foe', 30, 13, { k: 'walker' }).t('wp', 31, 9, { wi: 4 }).t('ammo', 29, 13).t('crate', 31, 13).t('crate', 29, 9);
    // patio
    b.t('foe', 8, 19, { k: 'walker' }).t('foe', 12, 21, { k: 'walker' }).t('foe', 20, 20, { k: 'shooter' }).t('foe', 25, 18, { k: 'walker' }).t('foe', 28, 21, { k: 'runner' }).t('foe', 15, 18, { k: 'tank' }).t('tree', 9, 21).t('tree', 26, 20).t('tree', 21, 22).t('bench', 13, 16).t('bench', 22, 16).t('ammo', 4, 23).t('wp', 30, 16, { wi: 2 });
    // sótano
    b.t('foe', 9, 13, { k: 'walker' }).t('foe', 14, 10, { k: 'runner' }).t('foe', 20, 13, { k: 'walker' }).t('foe', 24, 10, { k: 'walker' }).t('ammo', 5, 14).t('ammo', 27, 14).t('life', 5, 9).t('crate', 27, 9).t('crate', 9, 9);
  }
});

/* ============ WASHINGTON · incendio al anochecer, la avenida y la explanada ============ */
LV3.push({
  id: 'washington', city: 'Washington', tag: 'torreta', title: 'Cierre del Gobierno', w: 40, h: 30, fill: 'A', sky: 'washington', song: 3,
  fog: [.56, .27, .16], fogD: .03, wet: .1, weather: 'embers', grade: { tint: [1.06, .98, .93], sat: 1.08, con: 1.07, bloom: 1.1 }, sun: { a: -.7, tan: .45, c: [1, .42, .16] },
  boss: { name: 'AIR FARCE ONE', hp: 520, sp: 1.5, size: 2.6, r: .6, fly: true, look: 'heli', shot: 'rocket', bsp: 3.6, pats: ['burst', 'summon', 'fan', 'burst', 'burst'], minions: ['walker', 'torch'], gap: 2.8 },
  tex: {
    fed: ['gov', { c: '#b9b4a6', flag: ['#b3191f', '#f0ece0', '#22408a'] }], fedup: ['facade', { c: '#b9b4a6', arch: true, lit: .35 }], off: ['concrete', { c: '#8a8a86', stripe: '#3a4a6a' }], offup: ['facade', { c: '#8a8a86', lit: .5 }],
    shopA: ['shop', { c: '#8f8a80', sign: 'LOBBY & GRILL', aw: '#22408a', glow: '#ffd9a0' }], shopB: ['shop', { c: '#7c7872', sign: 'SUPER PAC DONUTS', aw: '#b3191f', glow: '#ffe2b0' }], hedge: ['hedge', {}],
    plaster: ['plaster', { c: '#b8b29c', w: '#3a2c20', stripe: '#22408a' }], plasterup: ['plaster', { c: '#b8b29c', up: true }], poster: ['poster', { base: 'plaster', bo: { c: '#b8b29c', w: '#3a2c20' }, txt: 'VOTE BRAINS' }],
    door: ['door', { metal: true }], doorkey: ['door', { lock: '#b3191f' }], doorgate: ['door', { metal: true, lock: '#c9a23a' }], frame: ['dark', { c: '#16181c' }],
    asphalt: ['asphalt', { c: '#3a3a3e', line: true }], grass: ['grass', { c: '#4a5a34' }], carpet: ['carpet', { c: '#22306a', d: '#c9a23a' }], lamps: ['lamps', { c: '#c8c4b8' }], column: ['column', { c: '#d8d4c8' }], crate: ['door', { w: '#4a4a44', metal: true }]
  },
  rep: { asphalt: 2, grass: 3, carpet: 2, lamps: 2 },
  facade: { t: 'shopA', up: 'offup', h: 3.9 },
  walls: { A: { t: 'shopA', up: 'offup', h: 3.9 }, B: { t: 'shopB', up: 'offup', h: 5.2 }, O: { t: 'off', up: 'offup', h: 3.9 }, G: { t: 'fed', up: 'fedup', h: 5.2 }, H: { t: 'hedge', up: 'hedge', h: 1.3 }, P: { t: 'poster', up: 'plasterup', force: true } },
  zones: {
    out: { f: 'asphalt', amb: [.5, .33, .27] }, lawn: { f: 'grass', amb: [.52, .34, .27] },
    office: { f: 'carpet', c: 'lamps', h: 1.3, wall: 'plaster', up: 'plasterup', amb: [.2, .19, .2] }
  },
  lamp: { y: 1.5, c: [1, .8, .52], r: 5.5, i: 2.4 }, ceil: { c: [.86, .93, 1], r: 5, i: 1.7 },
  start: { x: 2.5, z: 24.5, a: E_ }, shout: ['¡FAKE NEWS!', '¡FILIBUSTERO!', '¡VETO!'],
  kinds: {
    lobby: { base: 'walker', look: { seed: 52, skin: '#93a08a', jacket: '#2a3a5c', pants: '#22283a', tie: '#b3191f', hair: 'side', hairc: '#c8b27a', item: 'case', pocket: '#f0ece0' } },
    aide: { base: 'runner', look: { seed: 53, skin: '#a59c84', torso: 'office', jacket: '#dfe3ea', pants: '#2a3a5c', tie: '#22408a', hair: 'bun', hairc: '#5a3a22', sc: .95, bw: .9 } },
    agent: { base: 'tank', look: { seed: 54, skin: '#7d8a84', jacket: '#141418', pants: '#101014', tie: '#141418', hair: 'bald', shades: true, sc: 1.05, bw: 1.32 } },
    walker: { hp: 3, look: { seed: 55, skin: '#8f9c84', torso: 'guard', jacket: '#a8201c', pants: '#e4e0d2', trim: '#e8e2d2', hat: 'shako', hatc: '#16161a', plume: '#e8e2d2', item: 'musket', pose: 'armed' } },
    torch: { hp: 2.5, sp: 2.1, look: { seed: 56, skin: '#9aa286', torso: 'guard', jacket: '#a8201c', pants: '#e4e0d2', trim: '#e8e2d2', hat: 'shako', hatc: '#16161a', item: 'torch', pose: 'armed', sc: .96 } },
    shooter: { hp: 3, shot: 'ball', ssp: 3.2, ssz: .24, look: { seed: 57, skin: '#7f8e8c', torso: 'guard', jacket: '#7a1c1c', pants: '#d8d4c4', trim: '#c9a23a', hat: 'shako', hatc: '#16161a', plume: '#b3191f', item: 'musket', pose: 'armed', stache: '#3a2c22' } },
    tank: { hp: 14, look: { seed: 58, skin: '#8a947e', torso: 'guard', jacket: '#a8201c', pants: '#e4e0d2', trim: '#c9a23a', hat: 'shako', hatc: '#16161a', plume: '#c9a23a', beard: '#8a8272', sc: 1.06, bw: 1.34 } }
  },
  build(b) {
    b.box(6, 0, 33, 5, 'G').box(0, 0, 0, 29, 'O').box(39, 0, 39, 29, 'O').box(0, 27, 39, 29, 'B').box(1, 0, 5, 8, 'O').box(34, 0, 38, 22, 'O').box(15, 20, 25, 22, 'H').box(7, 20, 11, 22, 'H').box(29, 20, 33, 22, 'H').box(1, 9, 6, 22, 'O');
    // avenida, explanada y oficina
    b.room(1, 23, 38, 26, 'out').room(7, 6, 33, 19, 'lawn').room(12, 20, 14, 22, 'out').room(26, 20, 28, 22, 'out').room(2, 10, 5, 21, 'office');
    b.box(2, 15, 3, 15, 'P').door(4, 22, '/').door(6, 12, '/');
    // luz
    b.t('lamp', 5, 23).t('lamp', 12, 26).t('lamp', 19, 23).t('lamp', 26, 26).t('lamp', 33, 23).t('lamp', 37, 26).t('lamp', 12, 19).t('lamp', 28, 19).t('lamp', 8, 12).t('lamp', 32, 12).t('lamp', 14, 7).t('lamp', 26, 7).t('lamp', 20, 19);
    b.t('ceil', 3, 12).t('ceil', 4, 17).t('ceil', 3, 20).t('glow', 20, 6, { c: [1, .45, .15], r: 7, i: 1.6, y: 1.2 }).t('glow', 9, 6, { c: [1, .45, .15], r: 5, i: 1.2, y: 1.2 }).t('glow', 31, 6, { c: [1, .45, .15], r: 5, i: 1.2, y: 1.2 });
    // misión: la torreta y por dónde entran los casacas rojas
    b.t('turret', 20, 13).t('spawn', 8, 7).t('spawn', 32, 7).t('spawn', 20, 6).t('spawn2', 8, 18).t('spawn2', 32, 18).t('spawn2', 13, 21).t('spawn2', 27, 21).t('spawn', 14, 6).t('spawn', 26, 6).t('spawn', 7, 12).t('spawn', 33, 12);
    b.t('boss', 20, 7).t('bspawn', 10, 8).t('bspawn', 30, 8).t('bspawn', 10, 17).t('bspawn', 30, 17).t('bspawn', 20, 18).t('cp', 20, 17);
    // avenida
    b.t('foe', 7, 24, { k: 'lobby' }).t('foe', 10, 25, { k: 'lobby' }).t('foe', 15, 24, { k: 'aide' }).t('foe', 18, 26, { k: 'lobby' }).t('foe', 22, 24, { k: 'lobby' }).t('foe', 25, 25, { k: 'aide' }).t('foe', 30, 24, { k: 'lobby' }).t('foe', 34, 25, { k: 'agent' }).t('foe', 36, 24, { k: 'aide' });
    b.t('wp', 9, 26, { wi: 1 }).t('ammo', 20, 26).t('ammo', 37, 23).t('life', 38, 26).t('barrel', 16, 26).t('barrel', 17, 26).t('barrel', 31, 26).t('tree', 8, 23).t('tree', 22, 23).t('tree', 30, 23).t('bench', 13, 23);
    // oficina
    b.t('foe', 3, 20, { k: 'lobby' }).t('foe', 5, 18, { k: 'aide' }).t('foe', 2, 13, { k: 'agent' }).t('foe', 4, 11, { k: 'lobby' }).t('wp', 2, 10, { wi: 5 }).t('ammo', 5, 10).t('life', 2, 14).t('desk', 2, 17).t('desk', 5, 20).t('desk', 4, 13);
    // explanada antes de la torreta
    b.t('foe', 12, 16, { k: 'lobby' }).t('foe', 27, 16, { k: 'lobby' }).t('foe', 16, 10, { k: 'aide' }).t('foe', 24, 10, { k: 'aide' }).t('tree', 10, 10).t('tree', 30, 10).t('tree', 10, 16).t('tree', 30, 16).t('tree', 15, 8).t('tree', 25, 8).t('bench', 17, 17).t('bench', 23, 17);
  }
});

/* ============ TOKIO · neón, el dojo, el jardín y la torre del Shogun ============ */
LV3.push({
  id: 'tokio', city: 'Tokio', tag: 'katana', title: 'Los 47', w: 40, h: 30, fill: 'A', sky: 'tokio', song: 4, katana: true,
  fog: [.2, .08, .28], fogD: .04, wet: .85, weather: 'drizzle', grade: { tint: [1, .98, 1.06], sat: 1.16, con: 1.05, bloom: 1.3 }, sun: { a: -2.1, tan: .9, c: [.3, .16, .4] },
  hint: 'KATANA: tajo (el tercero pega doble) · ESQUIVA: te hace intocable un instante · Devuelve lo que te lancen',
  boss: { name: 'MECHA-SHOGUN', hp: 320, sp: 1.35, size: 2.5, r: .6, look: 'mecha', pats: ['orbs', 'ring', 'charge', 'orbs', 'line', 'summon'], minions: ['ninja', 'ronin'], gap: 2.5, noTouch: true, keep: 1.9 },
  tex: {
    shopA: ['shop', { c: '#2a2634', sign: 'RAMEN 24H', aw: '#b3191f', neon: '#ff3a8a', glow: '#ffd0e0' }], shopB: ['shop', { c: '#22283a', sign: 'PACHINKO', aw: '#22408a', neon: '#3ae0ff', glow: '#c8f4ff' }], shopC: ['shop', { c: '#2c2430', sign: 'KARAOKE', shut: true, sb: '#3a2a4a', neon: '#c86aff' }],
    neonA: ['neon', {}], neonB: ['facade', { c: '#2a2634', lit: .7 }], neonC: ['neon', {}],
    wood: ['panel', { w: '#3a2c20' }], woodup: ['plaster', { c: '#d8ceb4', up: true, w: '#3a2c20' }], shoji: ['shoji', { w: '#2a1c14' }], shojis: ['shoji', { w: '#2a1c14', sil: true }], hedge: ['hedge', {}],
    tower: ['concrete', { c: '#34363e', stripe: '#b3191f' }], towerup: ['facade', { c: '#34363e', lit: .6 }], steel: ['concrete', { c: '#44464e', stripe: '#3ae0ff' }],
    door: ['door', { w: '#2a1c14' }], doorkey: ['door', { lock: '#b3191f' }], doorgate: ['door', { metal: true, lock: '#b3191f', txt: '将軍 · 将軍 · 将軍 · 将軍 · 将軍 · 将軍' }], frame: ['dark', { c: '#14100e' }],
    asphalt: ['asphalt', { c: '#26262c', neon: true }], alleyf: ['slabs', { c: '#3a3a42', wet: true }], tatami: ['tatami', {}], grass: ['grass', { c: '#34482c' }], checker: ['checker', { a: '#3a3c44', b: '#16161a' }], arenaf: ['slabs', { c: '#4a4c54', n: 4 }],
    beams: ['beams', { c: '#3a2c20' }], lamps: ['lamps', { c: '#2a2c34', l: '#ffd0e0' }], column: ['column', { c: '#7a1c1c' }], crate: ['door', { w: '#4a3a2a' }]
  },
  rep: { asphalt: 2, alleyf: 2, tatami: 2, grass: 3, checker: 2, arenaf: 2, beams: 2, lamps: 2 },
  facade: { t: 'shopA', up: 'neonA', h: 5.2 },
  walls: { A: { t: 'shopA', up: 'neonA', h: 5.2 }, B: { t: 'shopB', up: 'neonB', h: 5.2 }, C: { t: 'shopC', up: 'neonC', h: 3.9 }, D: { t: 'wood', up: 'woodup', h: 2.6 }, H: { t: 'hedge', up: 'hedge', h: 1.3 }, T: { t: 'tower', up: 'towerup', h: 6.5 }, J: { t: 'shojis', up: 'woodup', force: true } },
  zones: {
    out: { f: 'asphalt', amb: [.3, .2, .38] }, alley: { f: 'alleyf', amb: [.22, .17, .3] }, garden: { f: 'grass', amb: [.26, .2, .34] },
    dojo: { f: 'tatami', c: 'beams', h: 1.3, wall: 'shoji', up: 'shoji', amb: [.22, .18, .14] },
    lobby: { f: 'checker', c: 'lamps', h: 2.6, wall: 'steel', up: 'steel', amb: [.16, .16, .22] },
    arena: { f: 'arenaf', c: 'lamps', h: 2.6, wall: 'steel', up: 'steel', amb: [.2, .16, .24] }
  },
  lamp: { y: 1.3, c: [1, .5, .6], r: 5, i: 2.4 }, ceil: { c: [1, .8, .6], r: 4.6, i: 1.6 }, props: { lamp: 'lantern', tree: 'cherry' },
  start: { x: 2.5, z: 25.5, a: E_ }, gateMsg: 'SELLADA: FALTAN RONIN POR CAER', shout: ['¡BANZAI!', '¡DESHONOR!', '¡POR EL SHOGUN!'],
  kinds: {
    walker: { hp: 3.5, look: { seed: 62, skin: '#93a08a', jacket: '#22242c', pants: '#1c1e24', tie: '#b3191f', hair: 'side', hairc: '#16161a', item: 'case' } },
    runner: { hp: 2.5, look: { seed: 63, skin: '#a59c84', torso: 'office', jacket: '#e4e6ea', pants: '#22242c', tie: '#22408a', hair: 'bun', hairc: '#16161a', sc: .95, bw: .9 } },
    ronin: { look: { seed: 64, skin: '#8f9c84', torso: 'gi', jacket: '#3a4a5c', hakama: true, pants: '#22283a', obi: '#b3191f', hat: 'kasa', hatc: '#c8b27a', item: 'katana', pose: 'blade', stache: '#16161a' } },
    ninja: { look: { seed: 65, skin: '#8a947e', torso: 'ninja', jacket: '#16161c', pants: '#16161c', obi: '#b3191f', hat: 'hood', hatc: '#16161c', item: 'star', pose: 'armed', sc: .95 } },
    tank: { hp: 15, look: { seed: 66, skin: '#a8a88e', torso: 'sumo', obi: '#22408a', hair: 'bun', hairc: '#16161a', bare: true, sc: 1.1, bw: 1.5 } }
  },
  build(b) {
    b.box(5, 10, 15, 22, 'D').box(27, 0, 39, 23, 'T').box(0, 28, 39, 29, 'B').box(0, 0, 0, 29, 'C').box(4, 0, 26, 5, 'C').box(16, 23, 26, 23, 'H').box(4, 9, 4, 23, 'C').box(39, 24, 39, 27, 'C');
    // avenida, callejones y jardín
    b.room(1, 24, 38, 27, 'out').room(1, 6, 3, 23, 'alley').room(4, 6, 17, 8, 'alley').room(16, 9, 26, 22, 'garden').room(20, 23, 22, 23, 'garden');
    // dojo
    b.room(6, 11, 14, 21, 'dojo').box(10, 13, 10, 19, 'J').door(4, 16, '/').door(15, 16, '/').door(5, 16, '/');
    // torre del Shogun
    b.room(28, 12, 37, 21, 'lobby').room(28, 2, 37, 10, 'arena').door(27, 16, ':', { tag: 'gate' }).door(32, 11, '/');
    // luz
    b.t('lamp', 4, 24).t('lamp', 11, 27).t('lamp', 18, 24).t('lamp', 25, 27).t('lamp', 32, 24).t('lamp', 37, 27).t('lamp', 1, 20).t('lamp', 3, 13).t('lamp', 1, 7).t('lamp', 8, 6).t('lamp', 14, 8).t('lamp', 17, 11).t('lamp', 25, 11).t('lamp', 17, 20).t('lamp', 25, 20).t('lamp', 21, 15);
    b.t('ceil', 7, 13).t('ceil', 7, 19).t('ceil', 12, 12).t('ceil', 13, 18).t('ceil', 8, 16);
    b.t('ceil', 30, 14, { c: [.6, .9, 1] }).t('ceil', 35, 14, { c: [.6, .9, 1] }).t('ceil', 32, 19, { c: [.6, .9, 1] }).t('ceil', 30, 4, { c: [1, .5, .6] }).t('ceil', 35, 4, { c: [1, .5, .6] }).t('ceil', 32, 8, { c: [1, .5, .6] });
    b.t('pillar', 30, 17, { s: .24 }).t('pillar', 35, 17, { s: .24 }).t('pillar', 30, 4).t('pillar', 35, 4).t('pillar', 30, 8).t('pillar', 35, 8);
    b.t('boss', 33, 6).t('bspawn', 28, 2).t('bspawn', 37, 2).t('bspawn', 28, 10).t('bspawn', 37, 10).t('cp', 21, 21).t('cp', 29, 16);
    // avenida (10)
    b.t('foe', 6, 25, { k: 'walker' }).t('foe', 9, 26, { k: 'walker' }).t('foe', 13, 25, { k: 'runner' }).t('foe', 17, 26, { k: 'walker' }).t('foe', 22, 25, { k: 'ronin' }).t('foe', 26, 26, { k: 'walker' }).t('foe', 29, 25, { k: 'runner' }).t('foe', 32, 26, { k: 'ninja' }).t('foe', 35, 25, { k: 'ronin' }).t('foe', 37, 24, { k: 'walker' });
    b.t('life', 38, 27).t('tree', 8, 24).t('tree', 20, 27).t('tree', 30, 24).t('bench', 14, 24);
    // callejones (9)
    b.t('foe', 2, 21, { k: 'walker' }).t('foe', 1, 18, { k: 'runner' }).t('foe', 3, 14, { k: 'ronin' }).t('foe', 2, 10, { k: 'ninja' }).t('foe', 2, 7, { k: 'walker' }).t('foe', 6, 7, { k: 'ronin' }).t('foe', 10, 6, { k: 'runner' }).t('foe', 13, 8, { k: 'ninja' }).t('foe', 16, 7, { k: 'ronin' }).t('life', 1, 6).t('crate', 3, 9).t('crate', 12, 6);
    // dojo (11)
    b.t('foe', 7, 12, { k: 'ronin' }).t('foe', 8, 15, { k: 'ronin' }).t('foe', 7, 18, { k: 'ronin' }).t('foe', 8, 21, { k: 'ninja' }).t('foe', 9, 11, { k: 'ninja' }).t('foe', 12, 12, { k: 'ronin' }).t('foe', 13, 15, { k: 'tank' }).t('foe', 12, 18, { k: 'ronin' }).t('foe', 14, 20, { k: 'ronin' }).t('foe', 11, 21, { k: 'ninja' }).t('foe', 13, 11, { k: 'ronin' }).t('life', 6, 21);
    // jardín (17)
    b.t('foe', 17, 10, { k: 'ronin' }).t('foe', 20, 11, { k: 'ninja' }).t('foe', 24, 10, { k: 'ronin' }).t('foe', 26, 13, { k: 'ronin' }).t('foe', 18, 14, { k: 'tank' }).t('foe', 22, 14, { k: 'ronin' }).t('foe', 25, 16, { k: 'ninja' }).t('foe', 19, 17, { k: 'ronin' }).t('foe', 23, 18, { k: 'ronin' }).t('foe', 17, 19, { k: 'ninja' }).t('foe', 21, 20, { k: 'ronin' }).t('foe', 25, 21, { k: 'tank' }).t('foe', 18, 22, { k: 'ronin' }).t('foe', 24, 22, { k: 'ninja' }).t('foe', 21, 12, { k: 'ronin' }).t('foe', 16, 16, { k: 'ronin' }).t('foe', 26, 19, { k: 'ronin' });
    b.t('tree', 18, 12).t('tree', 24, 12).t('tree', 20, 16).t('tree', 23, 20).t('tree', 17, 21).t('bench', 22, 9).t('life', 26, 9).t('life', 16, 22);
    // torre: nadie hasta el jefe
    b.t('life', 36, 20).t('life', 29, 13);
  }
});
