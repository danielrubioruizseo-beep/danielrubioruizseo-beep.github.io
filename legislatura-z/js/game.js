'use strict';
/* LEGISLATURA Z · juego: niveles, jugador, armas, enemigos, jefes, casquería, HUD y bucle */

const canvas = document.getElementById('c'), ctx = canvas.getContext('2d', { alpha: false });
const $ = id => document.getElementById(id);
const FONT = 'Impact, Haettenschweiler, "Arial Narrow Bold", "Roboto Condensed", sans-serif';

const LEVELS = [
  { id: 'madrid', shout: ['¡NO ME CONSTA!', '¡ES TODO FALSO!', '¡SIN PREGUNTAS!'], city: 'Madrid', title: 'Operación Caja B', len: 5600, seed: 101, boss: 'tesorero', bossName: 'EL TESORERO', bossHp: 320, pats: ['lows', 'rain', 'mix', 'summon'], proj: 'case', minions: ['walker', 'walker'], pool: ['pack', 'pack', 'thrower', 'pit', 'crates', 'car', 'sandbags'] },
  { id: 'paris', shout: ['NON !', 'PAS DE QUESTIONS !', 'CIRCULEZ !'], city: 'París', title: 'La République des morts', len: 6200, seed: 202, boss: 'president', bossName: 'LE PRÉSIDENT', bossHp: 410, pats: ['mix', 'stomp', 'lows', 'summon'], proj: 'DÉCRET', minions: ['runner', 'walker'], pool: ['pack', 'runners', 'thrower', 'shooter', 'pit', 'crates', 'car', 'dumpster'] },
  { id: 'londres', shout: ['ORDER!', 'OUT OF ORDER!', 'SIT DOWN!'], city: 'Londres', title: 'Order! Order!', len: 6800, seed: 303, boss: 'speaker', bossName: 'THE SPEAKER', bossHp: 500, pats: ['stomp', 'mix', 'rain', 'mix', 'summon'], proj: 'ORDER!', minions: ['walker', 'shooter'], pool: ['pack', 'runners', 'shooter', 'flyers', 'pit', 'car', 'dumpster', 'thrower', 'sandbags'] },
  { id: 'washington', shout: ['NO COMMENT!', 'OBJECTION!', 'I YIELD NOTHING!'], city: 'Washington D. C.', title: 'Filibusterismo terminal', len: 7400, seed: 404, boss: 'filibuster', bossName: 'THE FILIBUSTER', bossHp: 590, pats: ['spray', 'rain', 'stomp', 'summon', 'mix'], proj: 'BLA', minions: ['runner', 'runner'], pool: ['pack', 'runners', 'shooter', 'flyers', 'tank', 'pit', 'car', 'sandbags', 'thrower', 'crates'] },
  { id: 'tokio', shout: ['ERROR 403', 'ACCESO DENEGADO', 'SIN COMENTARIOS'], city: 'Tokio', title: 'Dieta de carne', len: 8000, seed: 505, boss: 'mecha', bossName: 'PRIMER MINISTRO MECHA', bossHp: 720, pats: ['missiles', 'spray', 'stomp', 'mix', 'summon', 'rain'], proj: 'plasma', minions: ['runner', 'flyer'], pool: ['pack', 'runners', 'shooter', 'flyers', 'tank', 'pit', 'car', 'dumpster', 'thrower', 'tank', 'flyers'] }
];
const EDEF = {
  walker: { hp: 4, sp: [46, 72], pts: 100 }, runner: { hp: 2.5, sp: [185, 235], pts: 150 }, thrower: { hp: 3.5, sp: [40, 56], range: 430, pts: 200 },
  shooter: { hp: 3.5, sp: [40, 56], range: 500, pts: 200 }, tank: { hp: 24, sp: [30, 38], sc: 1.42, pts: 600 }, flyer: { hp: 2.5, sp: [80, 110], pts: 250 }
};
const WALK = 205, JUMPV = 610, JUMPVX = 255, STEP = 30;
/* luz ambiente (mul), luz principal (key) y sombra proyectada [desplazamiento, largo] de cada ciudad */
const LIGHT = {
  madrid: { mul: '#ead6c6', key: '#ffc48a', ka: .2, sh: [-34, 2.1] },
  paris: { mul: '#9aa4c6', key: '#ffd9a0', ka: .22, sh: [0, 1.25] },
  londres: { mul: '#b3bbc2', key: '#e8f0f6', ka: .16, sh: [0, 1.35] },
  washington: { mul: '#d6b4ae', key: '#ffa48c', ka: .2, sh: [-26, 1.8] },
  tokio: { mul: '#a79ccc', key: '#ff8fe0', ka: .2, sh: [0, 1.25] }
};
let SHADOW = null, BL = null;

const G = { state: 'title', li: 0, t: 0, time: 0, cam: 0, shake: 0, sx: 0, sy: 0, hitstop: 0, slow: 0, kills: 0, score: 0, boss: null, bossOn: false, bossDie: 0, clearT: 0, overT: 0, red: 0, flash: 0, banner: null, introT: 0, tKills: 0, tScore: 0, max: 0 };
let P = null;
const enemies = [], eshots = [], rockets = [], gibs = [], blood = [], parts = [], tracers = [], picks = [], texts = [], drips = [], lens = [], marks = [];

/* ---------- generación de nivel ---------- */
function genLevel(i) {
  const D = LEVELS[i], r = RNG(D.seed * 3 + 7), L = { len: D.len, seed: D.seed, pits: [], obst: [], spawns: [], picks: [] };
  const sp = (kind, x, o) => L.spawns.push(Object.assign({ kind, x }, o || {}));
  const ob = (kind, x) => L.obst.push({ kind, x });
  const pk = (kind, x, elev) => L.picks.push({ kind, x, elev: elev || 0 });
  const B = {
    pack(x) { const n = r.i(2, 3 + Math.min(2, i)); for (let k = 0; k < n; k++) sp('walker', x + 220 + k * r.r(52, 84)); return 460; },
    runners(x) { const n = r.i(1, 2 + (i > 2 ? 1 : 0)); sp('walker', x + 260); for (let k = 0; k < n; k++) sp('runner', x + 400 + k * 95); return 520; },
    thrower(x) { ob('barrier', x + 260); sp('thrower', x + 400); if (r.c(.55)) sp('walker', x + 190); if (i > 1) sp('walker', x + 480); return 540; },
    shooter(x) { sp('shooter', x + 430); sp('walker', x + 240); if (i > 1) sp('walker', x + 310); return 540; },
    flyers(x) { const n = r.i(1, 2 + (i > 3 ? 1 : 0)); for (let k = 0; k < n; k++) sp('flyer', x + 280 + k * 140); sp('walker', x + 350); return 560; },
    tank(x) { sp('tank', x + 400); sp('walker', x + 260); if (i > 3) sp('runner', x + 540); return 640; },
    pit(x) { const w = r.r(96, 128); L.pits.push({ x: x + 200, w }); if (r.c(.6)) sp(r.c(.5) ? 'thrower' : 'shooter', x + 200 + w + 250); pk(r.c(.35) ? 'life' : 'ammo', x + 200 + w + 96); return 200 + w + 300; },
    crates(x) { ob('crates', x + 230); pk(r.c(.45) ? 'life' : 'ammo', x + 264, 70); sp('walker', x + 380); sp('walker', x + 450); return 540; },
    car(x) { ob('car', x + 210); sp(i > 0 && r.c(.5) ? 'shooter' : 'thrower', x + 332, { elev: 80, hold: true }); sp('walker', x + 540); if (i > 2) sp('runner', x + 640); return 680; },
    dumpster(x) { ob('dumpster', x + 240); sp('walker', x + 440); if (i > 0) sp('runner', x + 580); return 620; },
    sandbags(x) { ob('sandbags', x + 250); sp('thrower', x + 430); sp('walker', x + 500); if (i > 1) sp('shooter', x + 560); return 620; },
    rest(x) { pk('ammo', x + 160); if (r.c(.5)) pk('life', x + 230); return 320; }
  };
  const end = D.len - 1340 - 420; let x = 620, n = 0, bag = [];
  const next = () => { // bolsa barajada: todos los tipos de tramo salen antes de repetirse
    if (!bag.length) { bag = D.pool.slice(); for (let j = bag.length - 1; j > 0; j--) { const q = Math.floor(r.r(0, j + .999)); [bag[j], bag[q]] = [bag[q], bag[j]]; } }
    return bag.pop();
  };
  while (x < end) {
    const k = n % 5 === 4 ? 'rest' : next(), w = B[k](x) * .9;
    if (k !== 'rest') { sp('walker', x + w - r.r(20, 80)); if (r.c(.3 + i * .12)) sp(i > 0 ? 'runner' : 'walker', x + w - r.r(90, 130)); }
    x += w; n++;
  }
  L.pits = L.pits.filter(p => p.x + p.w < end + 300);
  pk('ammo', D.len - 1340 - 120); pk('life', D.len - 1340 - 60);
  return L;
}

/* ---------- física ---------- */
function moveActor(a, dt) {
  a.vy = Math.min(1400, a.vy + GRAV * dt);
  const hw = a.w / 2, S = World.solids, tol = a.onGround ? STEP : 12;
  let nx = a.x + a.vx * dt; a.blocked = false;
  for (const s of S) {
    if (nx + hw <= s.x || nx - hw >= s.x + s.w) continue;
    if (a.y <= s.y + .5 || a.y - a.h >= s.y + s.h) continue;
    if (a.y - s.y <= tol) continue;
    if (a.vx > 0 && a.x + hw <= s.x + 3) { nx = s.x - hw; a.blocked = true; }
    else if (a.vx < 0 && a.x - hw >= s.x + s.w - 3) { nx = s.x + s.w + hw; a.blocked = true; }
  }
  a.x = nx;
  let ny = a.y + a.vy * dt, best = 1e9;
  for (const s of S) {
    if (a.x + hw <= s.x || a.x - hw >= s.x + s.w) continue;
    if (a.vy >= 0 && a.y <= s.y + .5 && ny >= s.y) best = Math.min(best, s.y);
    else if (a.vy >= 0 && a.y > s.y && a.y - s.y <= tol) best = Math.min(best, s.y);
  }
  const was = a.onGround;
  if (best < 1e9) { a.landed = !was && a.vy > 260; a.y = best; a.vy = 0; a.onGround = true; a.gKind = best === GROUND; }
  else { a.y = ny; a.onGround = false; a.landed = false; }
}
function rayBox(ox, oy, dx, dy, x0, y0, x1, y1) {
  let t0 = 0, t1 = 1e9;
  if (Math.abs(dx) < 1e-6) { if (ox < x0 || ox > x1) return null; } else { let a = (x0 - ox) / dx, b = (x1 - ox) / dx; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
  if (Math.abs(dy) < 1e-6) { if (oy < y0 || oy > y1) return null; } else { let a = (y0 - oy) / dy, b = (y1 - oy) / dy; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
  return t0 <= t1 ? t0 : null;
}
const onScreen = (e, m = 40) => e.x > G.cam - m && e.x < G.cam + VW + m;
function shake(a) { G.shake = Math.min(22, Math.max(G.shake, a)); }

/* ---------- efectos ---------- */
function spawnBlood(x, y, n, dx, dy, spd, spread) {
  const base = Math.atan2(dy, dx);
  for (let i = 0; i < n; i++) {
    if (blood.length > 1500) break;
    const a = base + rnd(-spread, spread), v = spd * rnd(.2, 1);
    blood.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rnd(0, 140), r: rnd(1.1, 3.6), gy: GROUND - 12 + rnd(0, 80) * rnd(.3, 1), wall: Math.random() < .42 ? rnd(.03, .2) : 0, t: 0 });
  }
}
function puff(img, x, y, o) { if (parts.length > 500) return; parts.push(Object.assign({ img, x, y, vx: 0, vy: 0, size: 30, grow: 40, life: .5, max: .5, add: false, a: 1, rot: rnd(TAU), vr: rnd(-1, 1), drag: 1.5 }, o, { max: (o && o.life) || .5 })); }
function sparks(x, y, n, spd, col) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = spd * rnd(.3, 1); if (parts.length > 500) return; parts.push({ spark: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: rnd(.2, .5), max: .5, col: col || '255,210,120', g: 900 }); } }
function flashAt(x, y, s) { puff(Soft.glow, x, y, { size: 90 * s, grow: 0, life: .07, add: true, a: .8 }); puff(Soft.fire, x, y, { size: 34 * s, grow: 80, life: .08, add: true }); G.flash = Math.max(G.flash, .5 * s); }
function casing(img, x, y, face) { gibs.push({ img, x, y, vx: -face * rnd(60, 160), vy: rnd(-330, -200), rot: rnd(TAU), vr: rnd(-20, 20), sc: 1, gy: GROUND + rnd(0, 40), bn: 0, small: true, life: 3 }); }
function lensSplat(n) { for (let i = 0; i < n; i++) if (lens.length < 14) lens.push({ x: rnd(.05, .95), y: rnd(.08, .9), s: rnd(90, 230), rot: rnd(TAU), img: pick(Splats), life: rnd(2.2, 3.6) }); }
function floatText(x, y, txt, col, size) { texts.push({ x, y, txt, col: col || '#fff', size: size || 16, life: 1.1 }); }

function explode(x, y, R, dmg) {
  for (const e of enemies) {
    if (e.dead || !e.active) continue;
    const cx = clamp(x, e.x - e.w / 2, e.x + e.w / 2), cy = clamp(y, e.y - e.h, e.y), d = Math.hypot(cx - x, cy - y);
    if (d < R) damage(e, dmg * (1 - .55 * d / R), e.x, e.y - e.h * .5, e.x >= x ? 1 : -1, { kb: 420, power: 1.7 });
  }
  puff(Soft.glow, x, y, { size: R * 2.6, grow: 0, life: .12, add: true });
  for (let i = 0; i < 14; i++) puff(Soft.fire, x + rnd(-R, R) * .45, y + rnd(-R, R) * .4, { size: rnd(40, 80), grow: 120, life: rnd(.25, .5), add: true, vx: rnd(-80, 80), vy: rnd(-160, -20) });
  for (let i = 0; i < 10; i++) puff(Soft.smoke, x + rnd(-R, R) * .5, y + rnd(-R, R) * .4, { size: rnd(50, 90), grow: 60, life: rnd(.9, 1.7), a: .8, vx: rnd(-50, 50), vy: rnd(-90, -30) });
  sparks(x, y, 22, 620);
  if (!World.overPit(x)) World.stage.stamp(Soft.soot.c, x, Math.max(y, GROUND) + 14, R * 1.8, 0, .85, .3);
  if (y < WALL_BASE) World.stage.stamp(Soft.soot.c, x, y, R * 1.5, 0, .7);
  shake(15); G.hitstop = Math.max(G.hitstop, .04); G.flash = 1; Snd.play('boom');
}

/* ---------- casquería ---------- */
function gore(e, o) {
  const cx = e.x, cy = e.y - e.h * .55, dir = o.dirx || (e.x > P.x ? 1 : -1), pw = o.power || 1, Z = e.set, sc = e.sc, big = sc > 1.3;
  const list = [[Z.head, .92], [Z.torso, .62], [Z.uarm, .72], [Z.farm, .66], [Z.uarm, .7], [Z.farm, .6], [Z.thigh, .36], [Z.shin, .14], [Z.thigh, .36], [Z.shin, .14]];
  for (const [img, hf] of list) gibs.push({ img, x: cx + rnd(-8, 8) * sc, y: e.y - e.h * hf, vx: dir * rnd(40, 330) * pw + rnd(-190, 190), vy: rnd(-660, -200) * Math.sqrt(pw), rot: rnd(TAU), vr: rnd(-14, 14), sc, gy: GROUND - 2 + rnd(0, 62), bn: 0, tr: 0, life: 6, burnt: o.fire });
  const nm = Math.round(8 * sc * (big ? 1.6 : 1));
  for (let i = 0; i < nm; i++) gibs.push({ img: pick(Meat), x: cx + rnd(-10, 10), y: cy + rnd(-30, 30) * sc, vx: dir * rnd(0, 260) * pw + rnd(-260, 260), vy: rnd(-720, -160), rot: rnd(TAU), vr: rnd(-18, 18), sc: rnd(.8, 1.5) * (big ? 1.4 : 1), gy: GROUND - 2 + rnd(0, 70), bn: 0, tr: 0, life: 6 });
  spawnBlood(cx, cy, Math.round(75 * Math.min(2.2, sc)), dir * .25, -1, 640 * Math.sqrt(pw), PI);
  spawnBlood(cx, e.y - 14, 24, 0, -1, 320, 1.3);
  puff(Soft.mist, cx, cy, { size: 70 * sc, grow: 190, life: .55, vx: dir * 40, vy: -20 });
  puff(Soft.mist, cx + rnd(-20, 20), cy + rnd(-20, 20), { size: 50 * sc, grow: 120, life: .8, vy: -10, a: .7 });
  const nn = rndi(3, 6) * (big ? 3 : 1);
  for (let i = 0; i < nn; i++) gibs.push({ img: pick(Props.notes), note: true, x: cx + rnd(-12, 12), y: cy + rnd(-20, 20), vx: rnd(-200, 200), vy: rnd(-520, -200), rot: rnd(TAU), vr: rnd(-6, 6), sc: 1, gy: GROUND + rnd(0, 60), bn: 0, life: 7, ph: rnd(TAU) });
  if (cy > World.wallTop(cx)) {
    World.stage.stamp(pick(Splats).c, cx + rnd(-20, 20), Math.min(cy, WALL_BASE - 30) + rnd(-30, 6), rnd(95, 160) * Math.min(1.7, sc), rnd(TAU), .92);
    for (let k = 0; k < 5; k++) drips.push({ x: cx + rnd(-34, 34) * sc, y: Math.min(cy, WALL_BASE - 30) + rnd(-10, 30), v: rnd(26, 70), r: rnd(1.2, 2.6), life: rnd(1, 2.6) });
  }
  if (!World.overPit(cx)) World.stage.stamp(pick(Splats).c, cx, GROUND + rnd(8, 34), rnd(120, 180) * Math.min(1.8, sc), rnd(TAU), .9, .3);
  if (o.fire) { for (let i = 0; i < 8; i++) puff(Soft.ember, cx + rnd(-20, 20), cy + rnd(-40, 40), { size: 40, grow: 60, life: rnd(.4, .8), add: true, vy: -80 }); sparks(cx, cy, 14, 420, '255,140,40'); }
  shake(6 * sc); G.hitstop = Math.max(G.hitstop, .045); Snd.play('splat', big);
  const d = Math.abs(cx - P.x);
  if (d < 250) bloodyHero(rndi(1, 3));
  if (d < 320 && Math.random() < .5) lensSplat(big ? 3 : 1);
}

function damage(e, dmg, hx, hy, dirx, o) {
  if (e.dead) return;
  e.hp -= dmg;
  if (!o.fire) { spawnBlood(hx, hy, Math.ceil(dmg * 3) + 2, dirx, -.3, 330, .75); if (Math.random() < .35) puff(Soft.mist, hx, hy, { size: 16, grow: 70, life: .25, vx: dirx * 60 }); Snd.play('hit'); }
  else e.burn = Math.max(e.burn, 2.6);
  if (!e.boss) { e.kx += dirx * (o.kb || 0) / (e.kind === 'tank' ? 3.5 : 1); e.sacc = (e.sacc || 0) + dmg; if (e.sacc >= (e.kind === 'tank' ? 7 : 1.2)) { e.stag = .22; e.sacc = 0; } }
  if (e.hp <= 0) kill(e, { dirx, power: o.power || 1, fire: o.fire });
}

function kill(e, o) {
  if (e.dead) return; e.dead = true;
  if (e.boss) { G.bossDie = 2.3; G.slow = 1.2; e.dead = false; e.dying = true; e.hp = 0; Snd.stopMusic(); Snd.play('roar'); for (const m of enemies) if (m !== e && !m.dead && m.active) { m.dead = true; gore(m, { power: 1.2 }); } eshots.length = 0; marks.length = 0; return; }
  G.kills++; const pts = EDEF[e.kind].pts; G.score += pts; floatText(e.x, e.y - e.h - 10, '+' + pts, '#ffe08a', 15);
  gore(e, o);
  if (!e.minion) { const q = Math.random(); if (q < .24) dropPick('ammo', e.x, e.y - 40); else if (q < .24 + (P.lives < 3 ? .17 : .07)) dropPick('life', e.x, e.y - 40); }
}
function dropPick(kind, x, y, vy) { picks.push({ kind, x, y, vx: 0, vy: vy === undefined ? -320 : vy, w: 22, h: 22, onGround: false, t: rnd(6) }); }

/* ---------- jugador ---------- */
function newPlayer(keep) {
  const ammo = WEAPONS.map((w, i) => keep ? Math.max(keep.ammo[i], w.start) : w.start);
  return { x: 130, y: GROUND, vx: 0, vy: 0, w: 26, h: 120, onGround: true, face: 1, aim: 0, lives: 5, inv: 0, wi: 0, ammo, cd: 0, recoil: 0, walkPh: 0, t: 0, dead: false, deadT: 0, kx: 0, spin: 0, jumpBuf: 0, coy: 0, safeX: 130, pose: null, step: 0 };
}

function hurt(srcX) {
  const p = P; if (p.inv > 0 || p.dead || G.bossDie > 0 || G.state !== 'play') return;
  p.lives--; p.inv = 1.6; p.kx = (srcX > p.x ? -1 : 1) * 330; if (p.onGround) { p.vy = -250; p.onGround = false; }
  shake(11); G.red = 1; lensSplat(2); spawnBlood(p.x, p.y - 70, 14, srcX > p.x ? -1 : 1, -.5, 300, 1);
  if (p.lives <= 0) { p.dead = true; p.deadT = 0; p.inv = 0; G.overT = 1.9; Snd.play('die'); Snd.flameOn(false); Snd.stopMusic(); spawnBlood(p.x, p.y - 60, 50, 0, -1, 420, PI); }
  else Snd.play('hurt');
}

function swapWeapon() {
  const p = P; let i = p.wi;
  for (let k = 0; k < WEAPONS.length; k++) { i = (i + 1) % WEAPONS.length; if (p.ammo[i] > 0) break; }
  if (i !== p.wi) { p.wi = i; p.cd = Math.max(p.cd, .18); p.spin = 0; Snd.play('swap'); Snd.flameOn(false); G.wflash = 1.4; }
}

function hitscan(ox, oy, mx, my, ang, range, dmg, o) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  let best = null, bt = range;
  for (const e of enemies) {
    if (e.dead || !e.active || e.dying) continue;
    const t = rayBox(ox, oy, dx, dy, e.x - e.w / 2, e.y - e.h, e.x + e.w / 2, e.y);
    if (t !== null && t < bt) { bt = t; best = e; }
  }
  if (dy > .02) { const tg = (GROUND + 26 - oy) / dy; if (tg > 0 && tg < bt) { bt = tg; best = null; sparks(ox + dx * tg, oy + dy * tg, 2, 160, '200,190,170'); } }
  const ex = ox + dx * bt, ey = oy + dy * bt;
  tracers.push({ x0: mx, y0: my, x1: ex, y1: ey, life: o.tr, max: o.tr, w: o.w, col: '255,225,160' });
  if (best) damage(best, dmg, ex, ey, dx >= 0 ? 1 : -1, o);
}

function fireWeapon() {
  const p = P, W = WEAPONS[p.wi], q = p.pose, f = p.face;
  const mx = p.x + f * q.mx, my = p.y + q.my, ox = p.x + f * q.gx, oy = p.y + q.gy;
  const ang = Math.atan2(Math.sin(q.a), f * Math.cos(q.a)), dx = Math.cos(ang), dy = Math.sin(ang);
  p.cd = W.cd;
  if (W.id === 'recortada') {
    for (let i = 0; i < 8; i++) hitscan(ox, oy, mx, my, ang + rnd(-.13, .13), 450, 1.25, { kb: 150, tr: .08, w: 1.5 });
    p.recoil = 11; flashAt(mx, my, 1.35); casing(Props.shell, ox, oy - 4, f); casing(Props.shell, ox, oy - 4, f);
    puff(Soft.smoke, mx + dx * 14, my + dy * 14, { size: 22, grow: 70, life: .5, a: .5, vx: dx * 90, vy: -30 });
    shake(5.5); Snd.play('shotgun');
  } else if (W.id === 'mocion') {
    p.ammo[p.wi]--; p.spin = 1;
    hitscan(ox, oy, mx, my, ang + rnd(-.045, .045), 760, 1.1, { kb: 40, tr: .05, w: 1.2 });
    p.recoil = Math.min(6, p.recoil + 3); flashAt(mx, my, .8); casing(Props.casing, ox, oy - 6, f); shake(1.8); Snd.play('mg');
  } else if (W.id === 'quema') {
    p.ammo[p.wi]--; p.cd = .05;
    for (let i = 0; i < 2; i++) { const a = ang + rnd(-.12, .12), v = rnd(360, 540); puff(Soft.fire, mx, my, { size: rnd(14, 22), grow: 150, life: rnd(.34, .52), add: true, vx: Math.cos(a) * v + p.vx, vy: Math.sin(a) * v - 20, drag: 1.1 }); }
    if (Math.random() < .25) puff(Soft.smoke, mx + dx * 200, my + dy * 200 - 20, { size: 40, grow: 70, life: .8, a: .35, vy: -60 });
    for (const e of enemies) {
      if (e.dead || !e.active || e.dying) continue;
      const ex = e.x - mx, ey = (e.y - e.h * .5) - my, d = Math.hypot(ex, ey);
      if (d > 285 + e.w / 2) continue;
      let da = Math.atan2(ey, ex) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) < .34 || d < 50) damage(e, 1.05, e.x, e.y - e.h * .5, dx >= 0 ? 1 : -1, { fire: true, kb: 14 });
    }
    if (dy > -.1 && Math.random() < .12) World.stage.stamp(Soft.soot.c, mx + dx * rnd(120, 250), GROUND + rnd(6, 30), rnd(50, 90), 0, .35, .3);
    G.flash = Math.max(G.flash, .35);
  } else if (W.id === 'veto') {
    p.ammo[p.wi]--;
    rockets.push({ x: mx, y: my, vx: dx * 600, vy: dy * 600, ang, life: 1.5 });
    for (let i = 0; i < 5; i++) puff(Soft.smoke, ox - dx * 40, oy - 10, { size: 26, grow: 90, life: .6, a: .6, vx: -dx * rnd(80, 220), vy: rnd(-40, 20) });
    flashAt(ox - dx * 44, oy - 8, .8); p.recoil = 9; shake(5); Snd.play('rocket');
  } else if (W.id === 'decretazo') {
    p.ammo[p.wi]--;
    const range = 1400; let end = range;
    if (dy > .02) end = Math.min(end, (GROUND + 26 - oy) / dy);
    for (const e of enemies) {
      if (e.dead || !e.active || e.dying) continue;
      const t = rayBox(ox, oy, dx, dy, e.x - e.w / 2, e.y - e.h, e.x + e.w / 2, e.y);
      if (t !== null && t < end) damage(e, 14, ox + dx * t, oy + dy * t, dx >= 0 ? 1 : -1, { kb: 260, power: 1.5 });
    }
    tracers.push({ x0: mx, y0: my, x1: ox + dx * end, y1: oy + dy * end, life: .3, max: .3, w: 7, col: '120,235,255', rail: true });
    puff(Soft.plasma, mx, my, { size: 70, grow: 60, life: .18, add: true }); sparks(ox + dx * end, oy + dy * end, 10, 300, '140,230,255');
    p.recoil = 13; shake(9); G.flash = 1; Snd.play('rail');
  }
  if (p.ammo[p.wi] <= 0) { Snd.play('empty'); p.wi = 0; p.spin = 0; Snd.flameOn(false); G.wflash = 1.4; }
}

function updPlayer(dt, live) {
  const p = P; p.t += dt;
  if (p.inv > 0) p.inv -= dt;
  p.recoil = approach(p.recoil, 0, 60 * dt); p.spin = approach(p.spin, 0, dt * 1.6); p.cd -= dt;
  if (p.dead) { p.deadT += dt; p.vx = approach(p.vx, 0, 600 * dt); const v = p.vx; p.vx += p.kx; moveActor(p, dt); p.vx = v; p.kx = approach(p.kx, 0, 900 * dt); p.pose = heroPose(p); return; }
  const ax = live ? Input.axis : 0, mag = ax ? clamp((Math.abs(ax) - .15) / .6, .45, 1) : 0;
  const want = ax > 0 ? WALK * mag : ax < 0 ? -WALK * .85 * mag : 0;
  if (p.onGround) { p.vx = approach(p.vx, want, 2000 * dt); p.coy = .09; }
  else { p.coy -= dt; if (ax) p.vx = approach(p.vx, (ax > 0 ? 1 : -.85) * JUMPVX, 650 * dt); }
  if (live && Input.jumpQ) p.jumpBuf = .15; else p.jumpBuf -= dt;
  if (p.jumpBuf > 0 && (p.onGround || p.coy > 0)) { // el salto sigue al joystick: adelante, atrás o en el sitio
    p.vy = -JUMPV; if (ax > 0) p.vx = Math.max(p.vx, JUMPVX); else if (ax < 0) p.vx = Math.min(p.vx, -JUMPVX * .85);
    p.onGround = false; p.coy = 0; p.jumpBuf = 0; Snd.play('jump');
  }
  const v = p.vx; p.vx += p.kx; moveActor(p, dt); p.vx = v; p.kx = approach(p.kx, 0, 900 * dt);
  if (p.blocked && p.onGround) p.vx = clamp(p.vx, -20, 20);
  if (p.landed) { Snd.play('land'); for (let i = 0; i < 3; i++) puff(Soft.smoke, p.x + rnd(-12, 12), p.y, { size: 14, grow: 40, life: .4, a: .35, vx: rnd(-40, 40), vy: -10 }); }
  p.x = clamp(p.x, G.cam + 22, World.len - 30);
  if (p.onGround && p.gKind && !World.overPit(p.x - 20) && !World.overPit(p.x + 20)) p.safeX = p.x;
  if (p.onGround && Math.abs(p.vx) > 25) p.walkPh += dt * p.vx * .046 * p.face;
  if (p.y > VH + 70) { // socavón
    p.x = p.safeX - 8; p.y = GROUND - 2; p.vx = p.vy = 0; p.kx = 0; p.onGround = true; p.inv = 0; hurt(p.x + 50); p.kx = 0; p.vy = 0;
  }
  // objetivo y puntería automática
  let best = null, bd = 1e9; const sy = p.y - 98;
  for (const e of enemies) {
    if (e.dead || !e.active || e.dying || !onScreen(e, 30)) continue;
    const dx = e.x - p.x, ad = Math.abs(dx); if (dx < 0 && ad > 430) continue;
    const el = Math.atan2((e.y - e.h * .55) - sy, Math.max(30, ad)); if (el < -1.3 || el > .6) continue;
    const d = dx < 0 ? ad * 1.5 + 60 : ad; if (d < bd) { bd = d; best = e; }
  }
  let ta = 0;
  if (best) { const dx = best.x - p.x; if (Math.abs(dx) > 8) p.face = dx > 0 ? 1 : -1; ta = clamp(Math.atan2((best.y - best.h * .55) - sy, Math.max(30, Math.abs(dx) - 20)), -1.25, .5); }
  else if (ax) p.face = ax > 0 ? 1 : -1;
  p.aim = approach(p.aim, ta, 9 * dt);
  p.pose = heroPose(p);
  if (live) {
    if (Input.swapQ) swapWeapon();
    const firing = Input.fire;
    if (firing && p.cd <= 0) fireWeapon();
    Snd.flameOn(firing && WEAPONS[p.wi].id === 'quema');
    if (firing && WEAPONS[p.wi].id === 'mocion') p.spin = 1;
  }
}

/* ---------- enemigos ---------- */
function spawnEnemy(kind, x, o = {}) {
  const d = EDEF[kind], sc = (d.sc || 1) * rnd(.96, 1.06), hp = d.hp * (1 + G.li * .12);
  const e = { kind, look: kind === 'tank' ? 'walker' : kind, x, y: GROUND - (o.elev || 0), vx: 0, vy: 0, w: 32 * sc, h: 122 * sc, sc, dir: -1, hp, sp: rnd(d.sp[0], d.sp[1]), t: rnd(10), ph: rnd(TAU), seed: rnd(TAU), set: zombieSet(kind, rndi(0, 2)), active: !!o.active, dead: false, onGround: true, stag: 0, burn: 0, atk: 0, cd: rnd(.9, 2), hold: !!o.hold, brief: kind === 'walker' && Math.random() < .4, kx: 0, minion: !!o.minion, groan: rnd(2, 7) };
  if (kind === 'flyer') { e.fly = true; e.y = GROUND - rnd(165, 200); e.baseY = e.y; e.cols = [pick(ZPAL.ties), pick(ZPAL.pins), pick(ZPAL.ties)]; e.onGround = false; }
  enemies.push(e); return e;
}

function fireEnemy(e) {
  const x = e.hx || e.x + e.dir * 20, y = e.hy || e.y - 96;
  if (e.kind === 'thrower') {
    const tx = P.x + P.vx * .35, ty = GROUND - 30, T = clamp(Math.abs(tx - x) / 420, .7, 1.25), g = 900;
    eshots.push({ kind: 'sobre', x, y, vx: (tx - x) / T, vy: (ty - y - .5 * g * T * T) / T, g, r: 10, rot: 0, vr: rnd(-9, 9), life: 4 });
    Snd.play('throw');
  } else {
    const low = Math.random() < .65;
    eshots.push({ kind: 'bla', txt: 'BLA', col: '#ffe08a', x: (e.mx || e.x) + e.dir * 22, y: e.my || e.y - 100, ty: low ? GROUND - 22 : GROUND - 156, vx: e.dir * (250 + G.li * 14), vy: 0, g: 0, r: 15, life: 3.4 });
    Snd.play('bla');
  }
}

function updEnemy(e, dt) {
  e.t += dt; if (e.stag > 0) e.stag -= dt; if (e.atk > 0) e.atk -= dt / (e.adur || .5);
  if (e.burn > 0) {
    e.burn -= dt; e.hp -= 5 * dt;
    if (Math.random() < dt * 22) puff(Soft.fire, e.x + rnd(-12, 12) * e.sc, e.y - rnd(20, 100) * e.sc, { size: rnd(18, 30) * e.sc, grow: 50, life: rnd(.25, .45), add: true, vy: -110 });
    if (Math.random() < dt * 5) puff(Soft.smoke, e.x, e.y - e.h, { size: 24, grow: 50, life: .8, a: .4, vy: -70 });
    if (e.hp <= 0 && !e.dying) { kill(e, { fire: true }); if (e.dead) return; }
  }
  if (e.boss) { updBoss(e, dt); return; }
  const dx = P.x - e.x, adx = Math.abs(dx);
  e.groan -= dt; if (e.groan <= 0 && onScreen(e)) { e.groan = rnd(4, 10); Snd.play('groan', e.kind === 'tank' ? .7 : 1); }
  if (e.fly) {
    const tx = P.x + Math.sin(e.t * .8 + e.seed) * 150 + 30;
    e.vx = approach(e.vx, clamp((tx - e.x) * 1.2, -e.sp, e.sp), 220 * dt);
    e.x += (e.vx + e.kx) * dt; e.kx = approach(e.kx, 0, 500 * dt); e.y = e.baseY + Math.sin(e.t * 2 + e.seed) * 10; e.dir = dx < 0 ? -1 : 1;
    e.cd -= dt;
    if (e.cd <= 0 && adx < 50 && !P.dead) { e.cd = rnd(1.5, 2.3); eshots.push({ kind: 'bundle', x: e.x, y: e.y - 16, vx: 0, vy: 40, g: 900, r: 10, rot: 0, vr: rnd(-5, 5), life: 4 }); Snd.play('throw'); }
    return;
  }
  if (adx > 6) e.dir = dx < 0 ? -1 : 1;
  let want = 0;
  if (e.stag <= 0 && !P.dead) {
    if (e.hold) { if (adx < 230) e.hold = false; }
    else if (e.kind === 'thrower' || e.kind === 'shooter') { if (adx > EDEF[e.kind].range) want = e.dir * e.sp; }
    else if (adx > 24) want = e.dir * e.sp * (e.burn > 0 ? 1.7 : 1) * (e.kind === 'tank' && e.hp < 10 ? 1.8 : 1);
    if ((e.kind === 'thrower' || e.kind === 'shooter') && adx < 580 && onScreen(e, 0)) {
      e.cd -= dt;
      if (e.cd <= 0 && e.atk <= 0) { e.atk = 1; e.adur = .55; e.fired = false; e.cd = rnd(1.9, 2.9) - G.li * .12; }
    }
    if (e.atk > 0 && !e.fired && e.atk < .3) { e.fired = true; fireEnemy(e); }
  }
  if (want && e.onGround && World.overPit(e.x + Math.sign(want) * (e.w / 2 + 16))) want = 0;
  e.vx = approach(e.vx, want, 900 * dt);
  const v = e.vx; e.vx += e.kx; moveActor(e, dt); e.vx = v; e.kx = approach(e.kx, 0, 700 * dt);
  if (e.blocked && e.onGround && want) { e.vy = -570; e.onGround = false; }
  e.ph += dt * (Math.abs(e.vx) > 5 ? Math.abs(e.vx) * (e.kind === 'runner' ? .05 : .085) : .9);
  if (e.y > VH + 90) e.dead = true;
}

function bossShot(e, lane) {
  const D = LEVELS[G.li], rage = 1 - e.hp / e.maxhp, s = { x: (e.mx || e.x - 60) - 20, y: e.my || e.y - 150, ty: lane === 'low' ? GROUND - 22 : GROUND - 158, vx: -(300 + G.li * 16 + rage * 70), vy: 0, g: 0, r: 16, life: 6 };
  if (D.proj === 'case') { s.kind = lane === 'low' ? 'case' : 'sobre'; s.rot = 0; s.vr = -9; s.big = true; }
  else if (D.proj === 'plasma') s.kind = 'plasma';
  else { s.kind = 'bla'; s.txt = D.proj; s.col = '#ff9a8a'; }
  eshots.push(s); Snd.play(D.proj === 'plasma' ? 'rail' : 'bla');
}

function updBoss(e, dt) {
  const D = LEVELS[G.li];
  e.dir = P.x < e.x ? -1 : 1;
  if (e.dying) { e.cast = 1; e.vx = 0; moveActor(e, dt); return; }
  if (e.state === 'enter') { e.vx = -e.sp; moveActor(e, dt); e.ph += dt * 5; if (e.x <= e.home) { e.state = 'idle'; e.cd = 1.3; } return; }
  const rage = 1 - e.hp / e.maxhp;
  // berrido: aparta al jugador que se pega al jefe (no quita vida)
  e.shove -= dt;
  if (!P.dead && e.shove <= 0 && e.x - P.x < 250) {
    e.shove = 1.1; P.kx = -640; if (P.onGround) { P.vy = -190; P.onGround = false; }
    shake(7); Snd.play('roar'); floatText(e.x - 70, e.y - e.h - 14, pick(D.shout), '#ff9a8a', 24);
    for (let i = 0; i < 6; i++) puff(Soft.smoke, e.x - 60 - i * 26, e.y - e.h * .72 + rnd(-14, 14), { size: 22 + i * 7, grow: 90, life: .45, a: .4, vx: -420, vy: rnd(-20, 20) });
  }
  if (e.cast > 0) { e.cast -= dt; e.vx = approach(e.vx, 0, 400 * dt); }
  else { const tx = e.home + Math.sin(e.t * .5) * 70; e.vx = approach(e.vx, clamp((tx - e.x) * 2, -60, 60), 300 * dt); }
  for (const a of e.q) { a.t -= dt; if (a.t <= 0 && !a.done) { a.done = true; a.fn(); } }
  e.q = e.q.filter(a => !a.done);
  e.cd -= dt;
  if (e.cd <= 0 && !e.q.length && !P.dead && e.onGround) {
    let pat = D.pats[e.pi++ % D.pats.length];
    const minions = enemies.filter(m => m.minion && !m.dead).length;
    if (pat === 'summon' && minions > 2) pat = 'lows';
    if ((pat === 'rain' || pat === 'missiles') && P.x > e.x - 330) pat = 'mix';
    const gap = lerp(.62, .46, rage);
    if (pat === 'lows') { const n = 3; e.cast = .5 + n * gap; for (let k = 0; k < n; k++) e.q.push({ t: .45 + k * gap, fn: () => bossShot(e, 'low') }); }
    else if (pat === 'mix' || pat === 'spray') {
      const n = pat === 'spray' ? 7 : 4 + (rage > .5 ? 1 : 0), g2 = pat === 'spray' ? gap * .66 : gap; let lastHigh = false;
      e.cast = .5 + n * g2;
      for (let k = 0; k < n; k++) { const high = !lastHigh && Math.random() < .42; lastHigh = high; e.q.push({ t: .45 + k * g2, fn: () => bossShot(e, high ? 'high' : 'low') }); }
    }
    else if (pat === 'stomp') { e.cast = 1; e.q.push({ t: .5, fn: () => { e.vy = -640; e.onGround = false; e.stomp = true; Snd.play('groan', .6); } }); }
    else if (pat === 'rain' || pat === 'missiles') {
      e.cast = 1.2; const mis = pat === 'missiles'; Snd.play('throw');
      for (const off of [0, -100, 172, 270]) { const tx = clamp(P.x + off, G.cam + 40, e.x - 150); marks.push({ x: tx, t: 1.2 + Math.abs(off) * .0012, mis, done: false }); }
    }
    else if (pat === 'summon') { e.cast = .9; Snd.play('roar'); e.q.push({ t: .5, fn: () => { D.minions.forEach((k, i) => { const m = spawnEnemy(k, G.cam + VW + 50 + i * 70, { active: true, minion: true }); m.hp *= .8; }); } }); }
    e.cd = lerp(2.5, 1.35, rage) + e.cast;
  }
  moveActor(e, dt);
  e.x = clamp(e.x, G.cam + VW * .55, World.len - 70);
  if (e.stomp && e.onGround) {
    e.stomp = false; shake(17); Snd.play('stomp');
    eshots.push({ kind: 'wave', x: e.x - 50, y: GROUND, vx: -(330 + rage * 80), vy: 0, g: 0, r: 20, life: 5 });
    for (let i = 0; i < 8; i++) puff(Soft.smoke, e.x + rnd(-70, 70), GROUND, { size: 30, grow: 80, life: .7, a: .5, vx: rnd(-120, 120), vy: -30 });
  }
  e.ph += dt * (Math.abs(e.vx) > 5 ? 4 : 1);
}

function spawnBoss() {
  const D = LEVELS[G.li], sc = 1.9 + (G.li === 4 ? .15 : 0);
  const e = { kind: 'boss', look: 'boss', boss: D.boss, x: G.cam + VW + 90, y: GROUND, vx: 0, vy: 0, w: 46 * sc, h: 122 * sc, sc, dir: -1, hp: D.bossHp, maxhp: D.bossHp, sp: 80, t: 0, ph: 0, seed: 1, set: bossSet(D.boss), active: true, dead: false, onGround: true, stag: 0, burn: 0, atk: 0, cast: 0, cd: 2, kx: 0, state: 'enter', home: World.len - 190, q: [], pi: 0, shove: 0 };
  enemies.push(e); G.boss = e; G.bossOn = true; G.banner = { txt: D.bossName, sub: 'JEFE DE ' + D.city.toUpperCase(), t: 2.6 };
  Snd.play('roar'); Snd.music(G.li, true);
}

/* ---------- simulación ---------- */
function updShots(dt) {
  const px0 = P.x - 11, px1 = P.x + 11, py0 = P.y - 120, py1 = P.y - 2;
  for (const s of eshots) {
    s.life -= dt;
    if (s.ty !== undefined) s.y = approach(s.y, s.ty, 330 * dt);
    s.vy += (s.g || 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.vr) s.rot += s.vr * dt;
    if (s.kind === 'wave') { if (Math.random() < dt * 30) puff(Soft.smoke, s.x + rnd(-10, 10), GROUND, { size: 20, grow: 50, life: .4, a: .45, vy: -30 }); if (!P.dead && Math.abs(P.x - s.x) < 26 && P.y > GROUND - 26) { hurt(s.x + 40); } }
    else if (!P.dead) { const cx = clamp(s.x, px0, px1), cy = clamp(s.y, py0, py1); if (Math.hypot(cx - s.x, cy - s.y) < s.r) { hurt(s.x - Math.sign(s.vx || 1) * 40); s.life = 0; burst(s); } }
    if (s.g && s.life > 0) {
      let gy = GROUND;
      for (const so of World.solids) if (!so.ground && s.x > so.x && s.x < so.x + so.w) gy = Math.min(gy, so.y);
      if (s.y >= gy - 4 && !World.overPit(s.x)) { s.life = 0; burst(s); }
    }
    if (s.x < G.cam - 80 || s.y > VH + 40) s.life = 0;
  }
  for (let i = eshots.length - 1; i >= 0; i--) if (eshots[i].life <= 0) eshots.splice(i, 1);
  for (const m of marks) {
    m.t -= dt;
    if (!m.done && m.t <= .42) { m.done = true; eshots.push({ kind: m.mis ? 'missile' : 'sobre', big: true, x: m.x, y: GROUND - 400, vx: 0, vy: 950, g: 1, r: 15, rot: m.mis ? PI / 2 : 0, vr: m.mis ? 0 : 7, life: 2, mis: m.mis }); }
  }
  for (let i = marks.length - 1; i >= 0; i--) if (marks[i].t <= 0) marks.splice(i, 1);
}
function burst(s) {
  if (s.mis || s.kind === 'missile') { puff(Soft.glow, s.x, s.y, { size: 150, grow: 0, life: .1, add: true }); for (let i = 0; i < 7; i++) puff(Soft.fire, s.x + rnd(-24, 24), s.y + rnd(-24, 10), { size: rnd(30, 56), grow: 90, life: rnd(.2, .45), add: true, vy: -60 }); sparks(s.x, s.y, 12, 420); shake(8); Snd.play('boom'); if (!World.overPit(s.x)) World.stage.stamp(Soft.soot.c, s.x, GROUND + 12, 110, 0, .7, .3); return; }
  if (s.kind === 'sobre' || s.kind === 'bundle' || s.kind === 'case') { const n = s.big ? 5 : 3; for (let i = 0; i < n; i++) gibs.push({ img: pick(Props.notes), note: true, x: s.x, y: s.y - 6, vx: rnd(-170, 170), vy: rnd(-330, -120), rot: rnd(TAU), vr: rnd(-6, 6), sc: 1, gy: GROUND + rnd(0, 50), bn: 0, life: 6, ph: rnd(TAU) }); puff(Soft.smoke, s.x, s.y, { size: 16, grow: 50, life: .35, a: .4 }); Snd.play('hit'); }
}

function updFx(dt) {
  // sangre
  for (let i = blood.length - 1; i >= 0; i--) {
    const p = blood[i]; p.vy += GRAV * .8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.t += dt; let dead = false;
    if (p.wall && p.t >= p.wall) {
      if (p.y > World.wallTop(p.x) && p.y < WALL_BASE - 4) { World.stage.stamp(pick(Splats).c, p.x, p.y, p.r * rnd(5, 12), rnd(TAU), .9); if (Math.random() < .3) drips.push({ x: p.x, y: p.y, v: rnd(20, 60), r: p.r * .5, life: rnd(.6, 2) }); dead = true; }
      else p.wall = 0;
    }
    if (!dead && p.vy > 0 && p.y >= p.gy) { if (!World.overPit(p.x)) { World.stage.stamp(pick(Splats).c, p.x, p.gy, p.r * rnd(6, 14), rnd(TAU), .88, .32); dead = true; } else if (p.y > VH + 20) dead = true; }
    if (dead) { blood[i] = blood[blood.length - 1]; blood.pop(); }
  }
  for (let i = drips.length - 1; i >= 0; i--) {
    const d = drips[i]; d.life -= dt; d.y += d.v * dt; d.v *= 1 - dt * .9;
    World.stage.bake(d.x, 6, g => { g.fillStyle = '#6d0709'; g.beginPath(); g.arc(d.x, d.y, d.r, 0, TAU); g.fill(); }, true);
    if (d.life <= 0 || d.y > WALL_BASE + 16) drips.splice(i, 1);
  }
  // trozos, casquillos y billetes
  for (let i = gibs.length - 1; i >= 0; i--) {
    const b = gibs[i]; b.life -= dt;
    if (b.note) { b.vy = Math.min(b.vy + GRAV * .5 * dt, 95); b.vx = approach(b.vx, Math.sin(G.t * 5 + b.ph) * 60, 300 * dt); b.rot += Math.sin(G.t * 6 + b.ph) * 4 * dt; }
    else b.vy += GRAV * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; if (!b.note) b.rot += b.vr * dt;
    if (b.tr !== undefined) { b.tr -= dt; if (b.tr <= 0 && b.bn < 2) { b.tr = .035; if (blood.length < 1500) blood.push({ x: b.x, y: b.y, vx: b.vx * .3 + rnd(-40, 40), vy: b.vy * .3, r: rnd(1, 2.6), gy: b.gy + rnd(-10, 10), wall: 0, t: 0 }); } }
    let done = b.life <= 0;
    if (b.vy > 0 && b.y >= b.gy) {
      if (World.overPit(b.x)) { if (b.y > VH + 40) done = true; }
      else {
        b.y = b.gy; b.bn++;
        if (!b.small && !b.note) { World.stage.stamp(pick(Splats).c, b.x, b.gy + 2, rnd(22, 44) * Math.min(1.6, b.sc), rnd(TAU), .88, .32); }
        if (b.bn >= 2 || Math.abs(b.vy) < 150 || b.note) {
          const img = b.img, x = b.x, y = b.y, rot = b.note ? rnd(-.4, .4) : b.rot, sc = b.sc, burnt = b.burnt;
          World.stage.bake(x, 60 * sc, g => { g.translate(x, y - 3); if (b.note) g.scale(1, .5); g.rotate(rot); g.scale(sc, sc); g.drawImage(img.c, -img.w / 2, -img.h / 2, img.w, img.h); if (burnt) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(-img.w, -img.h, img.w * 2, img.h * 2); } });
          done = true;
        } else { b.vy *= -.36; b.vx *= .55; b.vr *= .5; }
      }
    }
    if (done) gibs.splice(i, 1);
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    if (p.spark) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    else { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.size += p.grow * dt; p.rot += p.vr * dt; }
    if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); }
  }
  for (let i = tracers.length - 1; i >= 0; i--) { tracers[i].life -= dt; if (tracers[i].life <= 0) tracers.splice(i, 1); }
  for (let i = texts.length - 1; i >= 0; i--) { texts[i].life -= dt; texts[i].y -= 34 * dt; if (texts[i].life <= 0) texts.splice(i, 1); }
  for (let i = lens.length - 1; i >= 0; i--) { lens[i].life -= dt; lens[i].y += dt * .012; if (lens[i].life <= 0) lens.splice(i, 1); }
  // cohetes
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.life -= dt; r.x += r.vx * dt; r.y += r.vy * dt;
    puff(Soft.smoke, r.x - r.vx * .02, r.y - r.vy * .02, { size: 14, grow: 60, life: .5, a: .55 }); puff(Soft.fire, r.x - r.vx * .012, r.y - r.vy * .012, { size: 16, grow: -20, life: .12, add: true });
    let hit = r.life <= 0 || r.y > GROUND + 16 || r.x > G.cam + VW + 120 || r.x < G.cam - 120;
    if (!hit) for (const e of enemies) { if (e.dead || !e.active || e.dying) continue; if (r.x > e.x - e.w / 2 - 6 && r.x < e.x + e.w / 2 + 6 && r.y > e.y - e.h - 6 && r.y < e.y + 6) { hit = true; break; } }
    if (hit) { explode(r.x, Math.min(r.y, GROUND), 128, 16); rockets.splice(i, 1); }
  }
}

function sim(dt) {
  const live = G.state === 'play' && G.bossDie <= 0;
  G.time += live ? dt : 0;
  updPlayer(dt, live);
  // cámara (solo avanza)
  const maxCam = World.len - VW, tgt = Math.min(maxCam, P.x - VW * .3);
  if (tgt > G.cam) G.cam += (tgt - G.cam) * Math.min(1, dt * 7);
  if (!G.bossOn && G.cam >= maxCam - 4 && live) spawnBoss();
  // enemigos
  for (const e of enemies) {
    if (!e.active) { if (e.x < G.cam + VW + 50) e.active = true; else continue; }
    if (e.dead) continue;
    updEnemy(e, dt);
    if (e.dead || e.dying || P.dead) continue;
    if (e.x < G.cam - 260 && !e.boss) { e.dead = true; continue; }
    if (e.boss) { const lim = e.x - e.w * .36 - 4; if (P.x > lim) P.x = Math.max(G.cam + 22, lim); }
    if (P.inv <= 0 && P.x + 11 > e.x - e.w * .36 && P.x - 11 < e.x + e.w * .36 && P.y - 120 < e.y && P.y - 2 > e.y - e.h * .92) { hurt(e.x); if (!e.boss) e.kx = (e.x > P.x ? 1 : -1) * 170; }
  }
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].dead) enemies.splice(i, 1);
  updShots(dt);
  // recogibles
  for (let i = picks.length - 1; i >= 0; i--) {
    const k = picks[i]; k.t += dt; moveActor(k, dt);
    if (k.y > VH + 60) { picks.splice(i, 1); continue; }
    if (!P.dead && Math.abs(k.x - P.x) < 30 && k.y > P.y - 126 && k.y - 24 < P.y) {
      if (k.kind === 'life') { P.lives = Math.min(9, P.lives + 1); floatText(k.x, k.y - 30, '+1 VIDA', '#ff8a8a', 18); Snd.play('pick'); }
      else { for (let w = 1; w < WEAPONS.length; w++) P.ammo[w] = Math.min(WEAPONS[w].max, P.ammo[w] + Math.ceil(WEAPONS[w].start * .6)); floatText(k.x, k.y - 30, 'MUNICIÓN', '#f2d21b', 18); Snd.play('ammo'); }
      picks.splice(i, 1);
    }
  }
  updFx(dt);
  // muerte del jefe
  if (G.bossDie > 0) {
    const b = G.boss; G.bossDie -= dt; b.tBoom = (b.tBoom || 0) - dt;
    if (b.tBoom <= 0 && G.bossDie > 0) { b.tBoom = .16; const x = b.x + rnd(-40, 40) * b.sc * .6, y = b.y - rnd(.1, .95) * b.h; spawnBlood(x, y, 26, rnd(-1, 1), -1, 520, PI); puff(Soft.mist, x, y, { size: 60, grow: 160, life: .5 }); puff(Soft.fire, x, y, { size: 40, grow: 120, life: .25, add: true }); shake(9); Snd.play('splat'); if (Math.random() < .5) lensSplat(1); }
    if (G.bossDie <= 0) {
      b.dying = false; b.dead = true; G.kills++; G.score += 2000 + G.li * 500;
      gore(b, { power: 2.2 }); gore(b, { power: 1.4, dirx: -1 }); lensSplat(6); explode(b.x, b.y - b.h * .5, 10, 0);
      floatText(b.x, b.y - b.h, '+' + (2000 + G.li * 500), '#ffe08a', 26);
      G.clearT = 3.2; G.slow = 1.4; G.boss = null; Snd.play('clear');
    }
  }
}

/* ---------- dibujo ---------- */
function drawShot(g, s) {
  if (s.kind === 'sobre' || s.kind === 'bundle' || s.kind === 'case') {
    const img = s.kind === 'sobre' ? Props.sobre : s.kind === 'bundle' ? Props.bundle : Props.briefcase, k = s.big ? 1.6 : 1.25;
    g.save(); g.translate(s.x, s.y); g.rotate(s.rot || 0); g.drawImage(img.c, -img.w * k / 2, -img.h * k / 2, img.w * k, img.h * k); g.restore();
  } else if (s.kind === 'missile') {
    const img = Props.missile; g.save(); g.translate(s.x, s.y); g.rotate(PI / 2); g.drawImage(img.c, -img.w * .9, -img.h * .9, img.w * 1.8, img.h * 1.8); g.restore();
    g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.fire.c, s.x - 16, s.y - 56, 32, 44); g.globalCompositeOperation = 'source-over';
  } else if (s.kind === 'plasma') {
    g.globalCompositeOperation = 'lighter'; const z = 54 + Math.sin(G.t * 30) * 6; g.drawImage(Soft.plasma.c, s.x - z / 2, s.y - z / 2, z, z); g.drawImage(Soft.plasma.c, s.x - 10, s.y - z * .3, z * 1.4, z * .6); g.globalCompositeOperation = 'source-over';
  } else if (s.kind === 'bla') {
    const d = Math.sign(s.vx) || 1;
    g.save(); g.translate(s.x, s.y); g.lineCap = 'round'; g.strokeStyle = s.col; g.lineWidth = 3.2;
    for (let k = 0; k < 3; k++) { g.globalAlpha = .95 - k * .28; g.beginPath(); g.arc(-d * (12 + k * 9), 0, 15 + k * 5, d > 0 ? -1 : PI - 1, d > 0 ? 1 : PI + 1); g.stroke(); }
    g.globalAlpha = 1; g.font = 'bold 15px ' + FONT; g.textAlign = 'center'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(20,0,0,.85)'; g.strokeText(s.txt, 0, 5.5); g.fillStyle = '#fff'; g.fillText(s.txt, 0, 5.5);
    g.restore();
  } else if (s.kind === 'wave') {
    g.save(); g.globalCompositeOperation = 'lighter';
    g.drawImage(Soft.ember.c, s.x - 34, GROUND - 40, 68, 52);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#2a2622';
    for (let i = 0; i < 5; i++) { const a = G.t * 14 + i * 1.3; g.fillRect(s.x + Math.sin(a) * 16 - 3, GROUND - 6 - Math.abs(Math.cos(a)) * 24, 6, 6); }
    g.strokeStyle = 'rgba(255,220,170,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(s.x + 18, GROUND + 2); g.quadraticCurveTo(s.x, GROUND - 34, s.x - 18, GROUND + 2); g.stroke();
    g.restore();
  }
}

function render(dt) {
  const g = ctx, T = World.T;
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (G.shake > .2) { G.sx = rnd(-1, 1) * G.shake; G.sy = rnd(-1, 1) * G.shake * .7; G.shake *= Math.pow(.0009, dt); } else { G.sx = G.sy = 0; G.shake = 0; }
  const cam = G.cam - G.sx;
  World.drawBack(g, cam, G.t, dt);
  g.save(); g.translate(0, G.sy);
  World.stage.draw(g, cam);
  g.translate(-cam, 0);
  if (G.state !== 'title') {
    // marcas de impacto
    for (const m of marks) { const k = clamp(m.t / 1.2, 0, 1); g.save(); g.translate(m.x, GROUND + 8); g.scale(1, .26); g.fillStyle = 'rgba(255,40,30,.2)'; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,60,40,.95)'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(0, 0, 6 + 34 * k, 0, TAU); g.stroke(); g.restore(); }
    // sombras
    const SH = LIGHT[LEVELS[G.li].id].sh, shadow = (x, y, sc, k) => {
      const w = 62 * sc * k; g.globalAlpha = .95 * k; g.drawImage(SHADOW.c, x - w / 2, y - 8 * sc * k, w, 17 * sc * k);                       // contacto
      g.globalAlpha = .55 * k; g.drawImage(SHADOW.c, x - w * SH[1] / 2 + SH[0] * sc, y - 6 * sc * k, w * SH[1], 15 * sc * k);                // proyectada
    };
    for (const e of enemies) if (e.active && onScreen(e, 120)) shadow(e.x, e.fly ? GROUND + 4 : e.y + 3, e.sc, e.fly ? .5 : 1);
    if (P) shadow(P.x, P.onGround ? P.y + 3 : Math.min(GROUND + 3, P.y + 60), 1, P.onGround ? 1 : .6);
    g.globalAlpha = 1;
    // recogibles
    for (const k of picks) {
      const img = k.kind === 'life' ? Props.heart : Props.ammo, bob = Math.sin(k.t * 4) * 3, z = k.kind === 'life' ? 1 + Math.sin(k.t * 8) * .06 : 1;
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35 + .15 * Math.sin(k.t * 5); g.drawImage(Soft.glow.c, k.x - 34, k.y - 48 + bob, 68, 68); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.drawImage(img.c, k.x - img.px * z, k.y - (k.kind === 'life' ? 30 : 2) - img.py * z + bob, img.w * z, img.h * z);
    }
    for (const e of enemies) if (e.active && onScreen(e, 160)) drawZombie(g, e);
    if (P && P.pose && !(P.inv > 0 && !P.dead && Math.floor(P.inv * 14) % 2)) {
      drawHero(g, P);
      if (G.flash > .12 && !P.dead) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.3, G.flash * .3); drawHero(g, P); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    }
    for (const s of eshots) drawShot(g, s);
    for (const r of rockets) { const img = Props.missile; g.save(); g.translate(r.x, r.y); g.rotate(r.ang); g.drawImage(img.c, -img.px, -img.py, img.w, img.h); g.restore(); }
    for (const b of gibs) { const img = b.img; g.save(); g.translate(b.x, b.y); g.rotate(b.rot); if (b.note) g.scale(1, .5 + .5 * Math.abs(Math.cos(G.t * 6 + b.ph))); g.scale(b.sc, b.sc); g.drawImage(img.c, -img.w / 2, -img.h / 2, img.w, img.h); g.restore(); }
    // sangre en vuelo
    g.strokeStyle = '#6f070b'; g.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      g.lineWidth = pass ? 5 : 2.6; g.beginPath();
      for (const p of blood) { if ((p.r > 2.4) !== !!pass) continue; g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .022, p.y - p.vy * .022); }
      g.stroke();
    }
    // partículas
    for (const p of parts) {
      if (p.spark || p.add) continue; const a = clamp(p.life / p.max, 0, 1) * p.a, s = Math.max(1, p.size);
      g.globalAlpha = a; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.drawImage(p.img.c, -s / 2, -s / 2, s, s); g.restore();
    }
    g.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      if (p.spark) { g.globalAlpha = 1; g.strokeStyle = `rgba(${p.col},${clamp(p.life / .3, 0, 1)})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); g.stroke(); continue; }
      if (!p.add) continue; const a = clamp(p.life / p.max, 0, 1) * p.a, s = Math.max(1, p.size);
      g.globalAlpha = a; g.drawImage(p.img.c, p.x - s / 2, p.y - s / 2, s, s);
    }
    for (const t of tracers) {
      const a = t.life / t.max; g.globalAlpha = 1;
      if (t.rail) { g.strokeStyle = `rgba(${t.col},${a * .5})`; g.lineWidth = t.w * 3 * a + 2; g.beginPath(); g.moveTo(t.x0, t.y0); g.lineTo(t.x1, t.y1); g.stroke(); g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = t.w * a; g.stroke(); }
      else { g.strokeStyle = `rgba(${t.col},${a * .8})`; g.lineWidth = t.w; g.beginPath(); g.moveTo(lerp(t.x1, t.x0, a), lerp(t.y1, t.y0, a)); g.lineTo(t.x1, t.y1); g.stroke(); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (const t of texts) { g.globalAlpha = clamp(t.life * 2, 0, 1); g.font = `${t.size}px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(t.txt, t.x, t.y); g.fillStyle = t.col; g.fillText(t.txt, t.x, t.y); }
    g.globalAlpha = 1;
  }
  g.restore();
  World.drawWeather(g, G.t, dt);
  // posproceso: etalonaje, destello, viñeta, grano
  if (!G.lowfx && BL) { // resplandor de las luces (bloom): copia reducida, se queda solo con lo brillante y se suma difuminada
    const a = BL[0], b = BL[1], c = BL[2];
    a.g.globalCompositeOperation = 'copy'; a.g.drawImage(canvas, 0, 0, a.width, a.height);
    b.g.globalCompositeOperation = 'copy'; b.g.drawImage(a, 0, 0, b.width, b.height);
    b.g.globalCompositeOperation = 'multiply'; b.g.drawImage(a, 0, 0, b.width, b.height); b.g.drawImage(a, 0, 0, b.width, b.height);
    c.g.globalCompositeOperation = 'copy'; c.g.drawImage(b, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'screen'; g.globalAlpha = .22; g.drawImage(b, 0, 0, VW, VH); g.globalAlpha = .36; g.drawImage(c, 0, 0, VW, VH);
    g.globalAlpha = 1; g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,.14)'; g.fillRect(0, 0, VW, VH);
    g.globalCompositeOperation = 'source-over';
  }
  if (!G.lowfx) { g.globalCompositeOperation = 'soft-light'; g.fillStyle = vgrad(g, 0, VH, [[0, T.grade[0]], [1, T.grade[1]]]); g.fillRect(0, 0, VW, VH); }
  g.globalCompositeOperation = 'source-over';
  if (G.flash > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,190,110,${G.flash * .07})`; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'source-over'; G.flash -= dt * 9; }
  g.drawImage(Soft.vign.c, 0, 0, VW, VH);
  if (!G.lowfx) { g.save(); g.globalAlpha = .4; g.translate(-(Math.random() * 128 | 0), -(Math.random() * 128 | 0)); g.fillStyle = NOISE_PAT; g.fillRect(0, 0, VW + 128, VH + 128); g.restore(); }
  for (const s of lens) { g.globalAlpha = clamp(s.life / 1.4, 0, 1) * .8; g.save(); g.translate(s.x * VW, s.y * VH); g.rotate(s.rot); g.drawImage(s.img.c, -s.s / 2, -s.s / 2, s.s, s.s); g.restore(); }
  g.globalAlpha = 1;
  if (G.red > 0) { g.fillStyle = `rgba(190,0,0,${G.red * .32})`; g.fillRect(0, 0, VW, VH); G.red -= dt * 2.4; }
  if (P && P.lives === 1 && G.state === 'play') { g.globalAlpha = .25 + .2 * Math.sin(G.t * 6); g.fillStyle = rgrad(g, VW / 2, VH / 2, VH * .45, VW * .62, [[0, 'rgba(160,0,0,0)'], [1, 'rgba(160,0,0,.9)']]); g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
  if (G.state !== 'title') hud(g, dt);
}

function hud(g, dt) {
  const p = P, D = LEVELS[G.li];
  // vidas
  for (let i = 0; i < Math.max(5, p.lives); i++) {
    const img = Props.heart, x = 30 + i * 27, on = i < p.lives;
    g.globalAlpha = on ? 1 : .22; const z = on && i === p.lives - 1 ? .8 + Math.sin(G.t * 6) * .05 : .78;
    g.drawImage(img.c, x - img.px * z, 26 - img.py * z, img.w * z, img.h * z);
  }
  g.globalAlpha = 1;
  // arma
  const W = WEAPONS[p.wi]; G.wflash = Math.max(0, (G.wflash || 0) - dt);
  g.fillStyle = 'rgba(8,5,5,.55)'; rr(g, 16, 46, 306, 50, 6); g.fill();
  if (G.wflash > 0) { g.strokeStyle = `rgba(242,210,27,${Math.min(1, G.wflash)})`; g.lineWidth = 2; g.stroke(); }
  const s = W.spr, k = Math.min(64 / s.w, 30 / s.h); g.drawImage(s.c, 24 + (64 - s.w * k) / 2, 71 - s.h * k / 2, s.w * k, s.h * k);
  g.textAlign = 'left'; g.fillStyle = '#efe6d2'; g.font = '17px ' + FONT; g.fillText(W.name, 96, 68);
  g.font = '11px ' + FONT; g.fillStyle = '#b5aa96'; g.fillText(W.sub.toUpperCase(), 96, 84);
  g.textAlign = 'right'; g.font = '24px ' + FONT; g.fillStyle = p.ammo[p.wi] === Infinity ? '#efe6d2' : p.ammo[p.wi] < W.start * .25 ? '#ff5a4a' : '#f2d21b'; g.fillText(p.ammo[p.wi] === Infinity ? '∞' : String(Math.ceil(p.ammo[p.wi])), 314, 81);
  for (let i = 0; i < WEAPONS.length; i++) { g.fillStyle = i === p.wi ? '#f2d21b' : p.ammo[i] > 0 ? 'rgba(239,230,210,.55)' : 'rgba(239,230,210,.15)'; g.fillRect(22 + i * 60, 100, 55, 4); }
  // centro: progreso o jefe
  g.textAlign = 'center';
  if (G.boss) {
    const b = G.boss, w = Math.min(420, VW * .42), x = VW / 2 - w / 2;
    g.font = '15px ' + FONT; g.fillStyle = '#efe6d2'; g.fillText(D.bossName, VW / 2, 24);
    g.fillStyle = 'rgba(8,5,5,.65)'; g.fillRect(x - 3, 30, w + 6, 16);
    g.fillStyle = vgrad(g, 33, 43, [[0, '#ff4a3a'], [1, '#8a0a10']]); g.fillRect(x, 33, w * clamp(b.hp / b.maxhp, 0, 1), 10);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, 33, w * clamp(b.hp / b.maxhp, 0, 1), 3);
  } else {
    const w = Math.min(260, VW * .28), x = VW / 2 - w / 2, k2 = clamp(p.x / (World.len - 700), 0, 1);
    g.font = '14px ' + FONT; g.fillStyle = 'rgba(239,230,210,.9)'; g.fillText(`NIVEL ${G.li + 1} · ${D.city.toUpperCase()}`, VW / 2, 24);
    g.fillStyle = 'rgba(8,5,5,.6)'; g.fillRect(x, 32, w, 5); g.fillStyle = '#c4161c'; g.fillRect(x, 32, w * k2, 5); g.fillStyle = '#efe6d2'; g.fillRect(x + w * k2 - 2, 29, 4, 11);
  }
  // puntos
  g.textAlign = 'right'; g.font = '20px ' + FONT; g.fillStyle = '#efe6d2'; g.fillText(String(G.tScore + G.score).padStart(6, '0'), VW - 74, 30);
  g.font = '12px ' + FONT; g.fillStyle = '#b5aa96'; g.fillText(`${G.kills} BAJAS`, VW - 74, 46);
  if (G.banner) {
    const b = G.banner; b.t -= dt; const a = clamp(Math.min(b.t, 2.6 - b.t) * 3, 0, 1);
    g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = 'rgba(8,5,5,.6)'; g.fillRect(0, VH * .3, VW, 92);
    g.font = '15px ' + FONT; g.fillStyle = '#c4161c'; g.fillText(b.sub, VW / 2, VH * .3 + 28);
    g.font = '46px ' + FONT; g.fillStyle = '#efe6d2'; g.fillText(b.txt, VW / 2, VH * .3 + 74);
    g.globalAlpha = 1; if (b.t <= 0) G.banner = null;
  }
}

/* ---------- estados y pantallas ---------- */
const SCREENS = ['s-title', 's-intro', 's-pause', 's-over', 's-clear', 's-win'];
function show(id) { for (const s of SCREENS) $(s).classList.toggle('show', s === id); }
const touchy = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
function setPlayUi(on) { $('pad').hidden = !on; $('b-pause').hidden = !on; if (!on && Input.resetPad) Input.resetPad(); }

function clearAll() { for (const a of [enemies, eshots, rockets, gibs, blood, parts, tracers, picks, texts, drips, lens, marks]) a.length = 0; }

function startLevel(i) {
  const D = LEVELS[i], L = genLevel(i);
  clearAll();
  G.li = i; G.cam = 0; G.shake = 0; G.kills = 0; G.score = 0; G.time = 0; G.boss = null; G.bossOn = false; G.bossDie = 0; G.clearT = 0; G.overT = 0; G.red = 0; G.banner = null; G.hitstop = 0; G.slow = 0;
  World.build(D.id, L);
  setAmbient(LIGHT[D.id]); buildHero();
  P = newPlayer(P && !P.dead && i > 0 ? P : null); P.pose = heroPose(P);
  for (const s of L.spawns) spawnEnemy(s.kind, s.x, s);
  for (const k of L.picks) dropPick(k.kind, k.x, GROUND - 4 - k.elev, 0);
  $('in-k').textContent = `Nivel ${i + 1} de ${LEVELS.length}`; $('in-c').textContent = D.city; $('in-t').textContent = D.title;
  G.state = 'intro'; G.introT = 2.3; show('s-intro'); setPlayUi(false);
  Snd.music(i);
}
function toTitle() {
  clearAll(); P = null; G.state = 'title'; G.cam = 0; G.tKills = 0; G.tScore = 0; G.boss = null;
  World.build('madrid', genLevel(0)); Snd.stopMusic(); Snd.flameOn(false); show('s-title'); setPlayUi(false); levelButtons();
}
function pause() { if (G.state !== 'play') return; G.state = 'pause'; show('s-pause'); setPlayUi(false); Snd.flameOn(false); Snd.suspend(true); }
function resume() { if (G.state !== 'pause') return; G.state = 'play'; show(null); setPlayUi(true); Snd.suspend(false); }
function toggleMute() { Snd.setMuted(!Snd.muted); $('mute').textContent = 'Sonido: ' + (Snd.muted ? 'no' : 'sí'); }
function saveMax(i) { G.max = Math.max(G.max, i); try { localStorage.setItem('lz_max', String(G.max)); } catch (e) { /* sin almacenamiento */ } }
function levelButtons() {
  const box = $('lv'); box.textContent = '';
  LEVELS.forEach((D, i) => { const b = document.createElement('button'); b.textContent = `${i + 1} · ${D.city}`; b.disabled = i > G.max; b.addEventListener('click', () => begin(i)); box.appendChild(b); });
  $('go').textContent = G.max > 0 ? 'Jugar desde Madrid' : 'Jugar';
}
function begin(i) {
  Snd.init(); Snd.play('ui');
  if (touchy()) { try { const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen; if (rq) { const pr = rq.call(el); if (pr && pr.then) pr.then(() => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) { /* no disponible */ } }).catch(() => {}); } } catch (e) { /* no disponible */ } }
  G.tKills = 0; G.tScore = 0; P = null; startLevel(i);
}
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function resize() {
  const ww = window.innerWidth, wh = window.innerHeight, asp = clamp(ww / wh, 1.5, 2.4);
  VW = Math.round(VH * asp / 2) * 2;
  let cw = ww, ch = ww / asp; if (ch > wh) { ch = wh; cw = wh * asp; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  RS = clamp(ch * dpr / VH, .5, 2) * QS;
  canvas.width = Math.round(VW * RS); canvas.height = Math.round(VH * RS);
  canvas.style.width = Math.round(cw) + 'px'; canvas.style.height = Math.round(ch) + 'px';
  BL = [4, 8, 16].map(d => { const c = cv(Math.ceil(canvas.width / d), Math.ceil(canvas.height / d)); c.g = c.getContext('2d'); return c; });
  document.body.classList.toggle('nopad', !touchy());
}

let last = 0, QS = 1, fAcc = 0, fN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000 || 0; let dt = Math.min(.034, raw); last = now;
  // calidad adaptativa: si el equipo no llega a ~40 fps, primero quita grano y etalonaje y después baja la resolución
  if (G.state === 'play') { fAcc += Math.min(raw, .1); if (++fN >= 120) { const avg = fAcc / fN; fAcc = fN = 0; if (avg > .026 && !G.fxLock) { if (!G.lowfx) G.lowfx = true; else if (QS === 1) { QS = .72; resize(); } } } }
  Input.refresh();
  if (Input.muteQ) { Input.muteQ = false; toggleMute(); }
  if (Input.pauseQ) { Input.pauseQ = false; if (G.state === 'play') pause(); else if (G.state === 'pause') resume(); }
  if (G.state === 'pause') { Input.clear(); return; }
  G.t += dt;
  if (G.state === 'title') { G.cam = 150 + (Math.sin(G.t * .1 - 1.2) * .5 + .5) * 2400; }
  else {
    let sdt = dt;
    if (G.hitstop > 0) { G.hitstop -= dt; sdt *= .06; }
    if (G.slow > 0) { G.slow -= dt; sdt *= .38; }
    if (G.state === 'intro') { G.introT -= dt; P.t += dt; P.pose = heroPose(P); if (G.introT <= 0) { G.state = 'play'; show(null); setPlayUi(true); } }
    else sim(sdt);
    if (G.state === 'play') {
      if (G.overT > 0) { G.overT -= dt; if (G.overT <= 0) { G.state = 'over'; show('s-over'); setPlayUi(false); } }
      if (G.clearT > 0) {
        G.clearT -= dt;
        if (G.clearT <= 0) {
          G.state = 'clear'; setPlayUi(false); Snd.flameOn(false);
          G.tKills += G.kills; G.tScore += G.score;
          if (G.li >= LEVELS.length - 1) { saveMax(LEVELS.length - 1); $('w-k').textContent = G.tKills; $('w-s').textContent = G.tScore; G.score = 0; G.kills = 0; show('s-win'); }
          else { saveMax(G.li + 1); $('cl-k').textContent = `Nivel ${G.li + 1} superado`; $('cl-c').textContent = `${LEVELS[G.li].city}, sin políticos`; $('st-k').textContent = G.kills; $('st-t').textContent = fmtTime(G.time); $('st-s').textContent = G.score; G.score = 0; G.kills = 0; show('s-clear'); }
        }
      }
    }
    World.stage.warm(G.cam);
  }
  Input.clear();
  render(dt);
}

function boot() {
  initCore(); buildWeapons(); buildProps();
  SHADOW = softSprite(64, [[0, 'rgba(0,0,0,.5)'], [.45, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']]);
  try { G.max = clamp(parseInt(localStorage.getItem('lz_max') || '0', 10) || 0, 0, LEVELS.length - 1); } catch (e) { G.max = 0; }
  resize(); Q = RS > 1.25 ? 1.5 : 1;
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  bindPad($('pad'));
  $('go').addEventListener('click', () => begin(0));
  $('b-pause').addEventListener('click', pause);
  $('resume').addEventListener('click', () => { Snd.play('ui'); resume(); });
  $('mute').addEventListener('click', toggleMute);
  $('quit').addEventListener('click', () => { Snd.suspend(false); toTitle(); });
  $('retry').addEventListener('click', () => { Snd.init(); const keep = G.li; P = null; startLevel(keep); });
  $('over-quit').addEventListener('click', toTitle);
  $('next').addEventListener('click', () => { Snd.play('ui'); startLevel(G.li + 1); });
  $('again').addEventListener('click', toTitle);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  if (!touchy()) $('keys').style.display = ''; else $('keys').style.display = 'none';
  toTitle();
  window.LZ = { G, World, eshots, startLevel, begin, enemies, get P() { return P; }, spawnEnemy, LEVELS };
  requestAnimationFrame(frame);
}
boot();
