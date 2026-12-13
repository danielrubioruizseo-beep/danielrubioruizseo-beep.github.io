'use strict';
/* LEGISLATURA Z · juego: niveles, jugador, armas, enemigos, jefes, casquería, HUD y bucle */

const canvas = document.getElementById('c'), ctx = canvas.getContext('2d', { alpha: false });
const $ = id => document.getElementById(id);
const FONT = 'Impact, Haettenschweiler, "Arial Narrow Bold", "Roboto Condensed", sans-serif';

const LEVELS = [
  { id: 'madrid', shout: ['¡NO ME CONSTA!', '¡ES TODO FALSO!', '¡SIN PREGUNTAS!'], city: 'Madrid', title: 'Operación Caja B', len: 10400, seed: 101, amb: ['win', 'hole', 'door'], ap: .7, trp: ['mine', 'zap'], tp: .45, boss: 'tesorero', bossName: 'EL TESORERO', bossHp: 320,
    pats: ['lows', 'cajab', 'rain', 'mix', 'summon', 'cajab'], proj: 'case', minions: ['walker', 'walker'], pool: ['pack', 'thrower', 'pit', 'car', 'mob', 'crates'], hi: ['stall', 'tribuna', 'scaffold'],
    event: { type: 'horde', name: 'MANIFESTACIÓN', sub: 'Te rodean por los dos lados', waves: ['R:walker*3,L:walker*2', 'R:thrower*1,R:walker*2,L:walker*3', 'L:walker*4,R:walker*4,R:thrower*1'] } },
  { id: 'paris', mode: 'moto', shout: ['NON !', 'PAS DE QUESTIONS !', 'CIRCULEZ !'], city: 'París', title: 'Esta noche arde París · persecución en moto', len: 12400, seed: 202, amb: ['door', 'win', 'hole', 'win'], ap: .75, trp: ['zap', 'stamp', 'mine'], tp: .55, boss: 'president', bossName: 'LE PRÉSIDENT', bossHp: 300,
    pats: ['mix', 'guillotina', 'stomp', 'lows', 'summon', 'guillotina'], proj: 'DÉCRET', minions: ['runner', 'walker'], pool: ['pack', 'runners', 'shooter', 'aforado', 'mob', 'pit', 'car', 'thrower'], hi: ['chasm', 'tribuna', 'stall', 'scaffold'],
    event: { type: 'horde', dark: true, name: 'APAGÓN', sub: 'Solo ves lo que alumbra tu arma', waves: ['R:walker*3,L:runner*2', 'L:walker*3,R:runner*2,R:shooter*1', 'R:aforado*1,L:runner*3,R:walker*3'] } },
  { id: 'londres', mode: 'torre', shout: ['ORDER!', 'OUT OF ORDER!', 'SIT DOWN!'], city: 'Londres', title: 'La conspiración de la pólvora · sube a la torre', len: 11400, seed: 303, amb: ['win', 'hole', 'win', 'door'], ap: .8, trp: ['stamp', 'mine', 'zap'], tp: .6, boss: 'speaker', bossName: 'THE SPEAKER', bossHp: 500,
    pats: ['mazo', 'mix', 'rain', 'mix', 'summon', 'mazo'], proj: 'ORDER!', minions: ['walker', 'shooter'], pool: ['pack', 'runners', 'flyers', 'shooter', 'aforado', 'mob', 'pit', 'car'], hi: ['truck', 'lift', 'chasm', 'scaffold'],
    event: { type: 'chase', name: 'COCHE OFICIAL', sub: '¡Corre! Viene sin frenos', speed: 150 } },
  { id: 'washington', mode: 'torreta', shout: ['NO COMMENT!', 'OBJECTION!', 'I YIELD NOTHING!'], city: 'Washington D. C.', title: 'Arde Washington · defiende el nido', len: 12400, seed: 404, amb: ['win', 'door', 'hole', 'win'], ap: .85, trp: ['mine', 'stamp', 'zap', 'stamp'], tp: .65, boss: 'filibuster', bossName: 'THE FILIBUSTER', bossHp: 290,
    pats: ['spray', 'cinta', 'rain', 'summon', 'mix', 'cinta', 'stomp'], proj: 'BLA', minions: ['runner', 'runner'], pool: ['pack', 'runners', 'flyers', 'tank', 'aforado', 'mob', 'shooter', 'pit'], hi: ['tribuna', 'lift', 'truck', 'chasm', 'scaffold'],
    event: { type: 'raid', name: 'LLUVIA DE SOBRES', sub: 'Aguanta 18 segundos', time: 18 } },
  { id: 'tokio', mode: 'katana', shout: ['ERROR 403', 'ACCESO DENEGADO', 'SIN COMENTARIOS'], city: 'Tokio', title: 'Los 47 ronin · sin balas, solo la katana', len: 13200, seed: 505, amb: ['win', 'hole', 'door', 'win'], ap: .9, trp: ['zap', 'stamp', 'mine', 'stamp'], tp: .7, boss: 'mecha', bossName: 'PRIMER MINISTRO MECHA', bossHp: 300,
    pats: ['missiles', 'laser', 'spray', 'stomp', 'laser', 'summon', 'mix'], proj: 'plasma', minions: ['runner', 'flyer'], pool: ['pack', 'runners', 'flyers', 'tank', 'aforado', 'mob', 'shooter', 'aforado'], hi: ['lift', 'chasm', 'truck', 'stall', 'tribuna', 'scaffold'],
    event: { type: 'horde', name: 'MOCIÓN DE CENSURA', sub: 'La élite del hemiciclo', waves: ['R:runner*3,L:runner*2', 'R:aforado*2,L:walker*3', 'R:tank*1,L:runner*3,R:aforado*1,L:flyer*1'] } }
];
const EDEF = {
  walker: { hp: 4, sp: [46, 72], pts: 100 }, runner: { hp: 2.5, sp: [185, 235], pts: 150 }, thrower: { hp: 3.5, sp: [40, 56], range: 430, pts: 200 },
  shooter: { hp: 3.5, sp: [40, 56], range: 500, pts: 200 }, tank: { hp: 24, sp: [30, 38], sc: 1.42, pts: 600 }, flyer: { hp: 2.5, sp: [80, 110], pts: 250 },
  aforado: { hp: 9, sp: [50, 64], sc: 1.07, pts: 350, armor: true }   // blindado: solo le atraviesan El Decretazo y El Veto
};
/* armas: se empieza solo con La Recortada; el resto se recoge por el camino.
   w = arma nueva del nivel, s = hueco donde aparece, ev = arma que suelta el evento de la ciudad */
const WPLAN = [{ w: 1, s: 1, ev: 2 }, { w: 3, s: 0 }, { w: 5, s: 2 }, { w: 4, s: 2 }, {}];
const WORDER = [3, 1, 2, 5, 4];   // prioridad al reponer armas que faltan de niveles anteriores
const DIFFS = [
  { id: 'facil', name: 'Fácil', lives: 7, hp: .85, extra: -.3, shot: .9, drop: 1.5, score: .7 },
  { id: 'normal', name: 'Normal', lives: 5, hp: 1, extra: 0, shot: 1, drop: 1, score: 1 },
  { id: 'hardcore', name: 'Hardcore', lives: 3, hp: 1.2, extra: .35, shot: 1.18, drop: .65, score: 1.5 }
];
const DF = () => DIFFS[G.diff];
const store = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) { /* sin almacenamiento */ } };
const load = (k, d) => { try { const v = parseInt(localStorage.getItem(k), 10); return isNaN(v) ? d : v; } catch (e) { return d; } };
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

const G = { state: 'title', li: 0, t: 0, time: 0, cam: 0, shake: 0, sx: 0, sy: 0, hitstop: 0, slow: 0, kills: 0, score: 0, boss: null, bossOn: false, bossDie: 0, clearT: 0, overT: 0, red: 0, flash: 0, banner: null, introT: 0, tKills: 0, tScore: 0, max: 0, diff: 1, mode: 'campaign', combo: 0, comboT: 0, ev: null, cp: null, hint: null, best: 0, bestWave: 0, dark: 0, car: null, seenAf: false, seen: {} };
let P = null;
const enemies = [], eshots = [], rockets = [], gibs = [], blood = [], parts = [], tracers = [], picks = [], texts = [], drips = [], lens = [], marks = [], beams = [], pulses = [];

/* ---------- generación de nivel ---------- */
function genLevel(i) {
  const D = LEVELS[i], r = RNG(D.seed * 3 + 7), L = { len: D.len, seed: D.seed, pits: [], obst: [], spawns: [], picks: [], wslots: [540], traps: [], amb: [], movers: [] };
  const sp = (kind, x, o) => L.spawns.push(Object.assign({ kind, x }, o || {}));
  const ob = (kind, x) => L.obst.push({ kind, x });
  const pk = (kind, x, elev, fl) => L.picks.push({ kind, x, elev: elev || 0, fl });
  const tr = (kind, x, ph) => L.traps.push({ kind, x, ph: ph || 0 });
  const boom = (x, p) => { if (r.c(p === undefined ? .5 : p)) tr('barrel', x); };   // bidón junto a un grupo: un tiro y vuelan todos
  const B = {
    pack(x) { const n = r.i(2, 3 + Math.min(2, i)); for (let k = 0; k < n; k++) sp('walker', x + 220 + k * r.r(52, 84)); boom(x + 300); return 460; },
    runners(x) { const n = r.i(1, 2 + (i > 2 ? 1 : 0)); sp('walker', x + 260); for (let k = 0; k < n; k++) sp('runner', x + 400 + k * 95); return 520; },
    thrower(x) { ob('barrier', x + 260); sp('thrower', x + 400); if (r.c(.55)) sp('walker', x + 190); if (i > 1) sp('walker', x + 480); return 540; },
    shooter(x) { sp('shooter', x + 430); sp('walker', x + 240); if (i > 1) sp('walker', x + 310); return 540; },
    flyers(x) { const n = r.i(1, 2 + (i > 3 ? 1 : 0)); for (let k = 0; k < n; k++) sp('flyer', x + 280 + k * 140); sp('walker', x + 350); return 560; },
    tank(x) { sp('tank', x + 400); sp('walker', x + 260); boom(x + 340, .7); if (i > 3) sp('runner', x + 540); return 640; },
    pit(x) { const w = r.r(96, 128); L.pits.push({ x: x + 200, w }); if (r.c(.6)) sp(r.c(.5) ? 'thrower' : 'shooter', x + 200 + w + 250); pk(r.c(.35) ? 'life' : 'ammo', x + 200 + w + 96); return 200 + w + 300; },
    crates(x) { ob('crates', x + 230); pk(r.c(.45) ? 'life' : 'ammo', x + 264, 70); sp('walker', x + 380); sp('walker', x + 450); return 540; },
    car(x) { ob('car', x + 210); sp(i > 0 && r.c(.5) ? 'shooter' : 'thrower', x + 332, { elev: 80, hold: true }); sp('walker', x + 540); if (i > 2) sp('runner', x + 640); return 680; },
    dumpster(x) { ob('dumpster', x + 240); sp('walker', x + 440); if (i > 0) sp('runner', x + 580); return 620; },
    sandbags(x) { ob('sandbags', x + 250); sp('thrower', x + 430); sp('walker', x + 500); if (i > 1) sp('shooter', x + 560); return 620; },
    mob(x) { const n = 5 + Math.min(3, i); for (let k = 0; k < n; k++) sp('walker', x + 300 + k * 27 + r.r(-6, 6)); boom(x + 330 + n * 12, .6); return 540; },   // piña: pide El Veto
    aforado(x) { sp('aforado', x + 420); sp('walker', x + 250); boom(x + 460); if (i > 2) sp('aforado', x + 510); return 580; },
    scaffold(x) { ob('scaffold', x + 220); sp(i > 0 ? 'shooter' : 'thrower', x + 330, { elev: 104, hold: true }); pk(r.c(.5) ? 'life' : 'ammo', x + 420, 208); sp('walker', x + 610); return 730; },
    // alturas: camión, puesto con toldo elástico, tarima, socavón ancho con plataforma colgante y montacargas
    truck(x) { ob('truck', x + 220); sp(i > 1 ? 'shooter' : 'thrower', x + 440, { elev: 150, hold: true }); pk(r.c(.5) ? 'life' : 'ammo', x + 350, 160); sp('walker', x + 680); if (i > 2) sp('runner', x + 760); return 800; },
    stall(x) { ob('stall', x + 240); pk(r.c(.6) ? 'life' : 'ammo', x + 315, 292, true); sp('walker', x + 470); sp('walker', x + 540); boom(x + 505, .4); return 600; },
    tribuna(x) { ob('tribuna', x + 220); sp('shooter', x + 440, { elev: 104, hold: true }); sp('walker', x + 360, { elev: 104, hold: true }); pk('ammo', x + 404, 110); sp('walker', x + 700); return 820; },
    chasm(x) {
      const w = r.r(300, 340), px = x + 210; L.pits.push({ x: px, w }); L.movers.push({ x0: px, x1: px + w - 116, y0: GROUND, y1: GROUND, w: 116, per: 4.2, ph: .5 });
      pk(r.c(.5) ? 'life' : 'ammo', px + w / 2, 150, true); sp(i > 2 ? 'shooter' : 'thrower', px + w + 300); if (i > 2) sp('flyer', px + w / 2); sp('walker', px + w + 400);
      return 210 + w + 380;
    },
    lift(x) {
      L.movers.push({ x0: x + 230, x1: x + 230, y0: GROUND, y1: GROUND - 196, w: 100, per: 5, ph: 0 }); ob('girder', x + 338);
      pk('life', x + 400, 204); pk('ammo', x + 450, 204); sp('walker', x + 420); sp(i > 2 ? 'aforado' : 'walker', x + 520); sp('thrower', x + 640);
      return 700;
    },
    rest(x) { pk('ammo', x + 160); if (r.c(.5)) pk('life', x + 230); return 320; }
  };
  const TRAP = { // trampas sueltas entre tramos
    mine(x) { tr('mine', x + 100); if (i > 0 && r.c(.6)) { tr('mine', x + 230); return 330; } return 200; },
    zap(x) { tr('zap', x + 130, r.r(0, 3)); if (r.c(.3)) pk('life', x + 250); return 270; },
    stamp(x) { const ph = r.r(0, 3); tr('stamp', x + 120, ph); if (i > 2) { tr('stamp', x + 290, ph + 1.1); return 420; } return 250; }
  };
  const end = D.len - 1340 - 420; let x = 620, n = 0, bag = [];
  const next = () => { // bolsa barajada: todos los tipos de tramo salen antes de repetirse
    if (!bag.length) { bag = D.pool.slice(); for (let j = bag.length - 1; j > 0; j--) { const q = Math.floor(r.r(0, j + .999)); [bag[j], bag[q]] = [bag[q], bag[j]]; } const key = k => +['scaffold', 'pit', 'aforado', 'mob', 'tank', 'flyers'].includes(k); bag.sort((a, b) => key(a) - key(b)); }
    return bag.pop();
  };
  const EV = D.event, MD = MISSIONS[D.id], mid = 620 + (end - 620) * .4, mis = 620 + (end - 620) * .7, ex = DF().extra, CALM = ['truck', 'stall', 'tribuna', 'chasm', 'lift']; let na = 0, nt = 0, nh = 0, nb = 0; L.beats = [];
  while (x < end) {
    if (!L.event && x >= mid) { // evento de la ciudad: persecución (sigue el nivel) o zona despejada con cámara fija
      if (EV.type === 'chase') L.event = { x: x - 200, x2: x + 1900 };
      else { L.event = { x: x + 40 }; pk('ammo', x + 300); x += 1500; continue; }
    }
    if (L.event && !L.mission && x >= mis && !(EV.type === 'chase' && x < L.event.x2 + 400)) { // misión histórica
      if (MD.type === 'cargas') { // calle con barricadas y cuatro cargas con temporizador
        const z = x; L.mission = { x: z + 60, charges: [520, 1090, 1660, 2230].map(o => z + o) };
        sp('walker', z + 430); sp('walker', z + 640); ob('sandbags', z + 800); sp('thrower', z + 990); sp('walker', z + 1200); sp('runner', z + 1330);
        ob('barrier', z + 1430); sp('walker', z + 1580); sp('walker', z + 1760); sp('shooter', z + 1930); ob('sandbags', z + 1990); sp('walker', z + 2180); sp('walker', z + 2340); sp('runner', z + 2460);
        pk('ammo', z + 1250); x += 2600;
      } else { L.mission = { x: x + 40 }; pk('ammo', x + 300); x += 1500; }
      L.beats.push('MISION'); continue;
    }
    const chase = EV.type === 'chase' && L.event && x < L.event.x2 + 300;   // con el coche detrás no se ponen esperas
    let k = 'rest';
    if (n % 5 !== 4) k = nb++ % 2 && !chase ? D.hi[nh++ % D.hi.length] : next();   // se alternan tramos de combate y de altura
    L.beats.push(k);
    const w = B[k](x) * (CALM.includes(k) ? 1 : .9);
    if (k !== 'rest' && r.c(D.ap)) { // emboscada: ventanas, portal o alcantarilla, por turnos
      const t = D.amb[na++ % D.amb.length], n2 = t === 'win' ? 2 + (i > 1 ? 1 : 0) : 2 + Math.min(2, Math.floor((i + 1) / 2));
      if (!(chase && t !== 'win')) L.amb.push({ type: t, x: x + w * r.r(.4, .75), n: n2, snipers: i > 2 ? 2 : 1 });
    }
    if (k !== 'rest') { const a = r.c(1 + ex), b = r.c(.3 + i * .12 + ex); if (a) sp('walker', x + w - r.r(20, 80)); if (b) sp(i > 0 ? 'runner' : 'walker', x + w - r.r(90, 130)); }
    x += w; n++;
    if (L.wslots.length < 5) { L.wslots.push(x + 75); x += 150; }   // hueco despejado para una caja de arma
    if (k !== 'rest' && !chase && x < end - 300 && r.c(D.tp)) x += TRAP[D.trp[nt++ % D.trp.length]](x);
  }
  L.traps = L.traps.filter(t => t.x < end + 200); L.movers = L.movers.filter(m => m.x1 < end + 200);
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
    if (s.plat || nx + hw <= s.x || nx - hw >= s.x + s.w) continue;
    if (a.y <= s.y + .5 || a.y - a.h >= s.y + s.h) continue;
    if (a.y - s.y <= tol) continue;
    if (a.vx > 0 && a.x + hw <= s.x + 3) { nx = s.x - hw; a.blocked = true; }
    else if (a.vx < 0 && a.x - hw >= s.x + s.w - 3) { nx = s.x + s.w + hw; a.blocked = true; }
  }
  a.x = nx;
  if (a.vy < 0) for (const s of S) { // techos: solo los forjados marcados (la torre)
    if (!s.ceil || a.x + hw <= s.x || a.x - hw >= s.x + s.w) continue;
    const top = a.y - a.h, bot = s.y + s.h; if (top >= bot - 3 && top + a.vy * dt < bot) { a.vy = 0; break; }
  }
  let ny = a.y + a.vy * dt, best = 1e9, on = null;
  for (const s of S) {
    if (a.x + hw <= s.x || a.x - hw >= s.x + s.w) continue;
    let c = 1e9;
    if (a.vy >= 0 && a.y <= s.y + .5 && ny >= s.y) c = s.y;
    else if (!s.plat && a.vy >= 0 && a.y > s.y && a.y - s.y <= tol) c = s.y;
    if (c < best || (c === best && c < 1e9 && s.mover)) { best = c; on = s; }
  }
  const was = a.onGround;
  if (best < 1e9 && on.bounce && a.h > 60 && a.vy > 140) { a.y = best; a.vy = a === P ? -820 : -620; a.onGround = false; a.landed = false; a.on = null; a.bounced = true; }   // toldo elástico
  else if (best < 1e9) { a.landed = !was && a.vy > 260; a.y = best; a.vy = 0; a.onGround = true; a.gKind = best === GROUND && !on.mover; a.on = on; }
  else { a.y = ny; a.onGround = false; a.landed = false; a.on = null; }
}
function rayBox(ox, oy, dx, dy, x0, y0, x1, y1) {
  let t0 = 0, t1 = 1e9;
  if (Math.abs(dx) < 1e-6) { if (ox < x0 || ox > x1) return null; } else { let a = (x0 - ox) / dx, b = (x1 - ox) / dx; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
  if (Math.abs(dy) < 1e-6) { if (oy < y0 || oy > y1) return null; } else { let a = (y0 - oy) / dy, b = (y1 - oy) / dy; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
  return t0 <= t1 ? t0 : null;
}
const onScreen = (e, m = 40) => e.x > G.cam - m && e.x < G.cam + VW + m && (!MD || !MD.vertical || (e.y > G.camY - 140 - m && e.y - e.h < G.camY + VH + 60 + m));
/* suelo que hay debajo de un punto: en los niveles normales es la calle; en la torre, el primer piso que quede por debajo */
function floorAt(x, y) {
  if (!MD || !MD.vertical) return GROUND;
  let b = 1e9; for (const s of World.solids) if (x >= s.x && x <= s.x + s.w && s.y >= y - 6 && s.y < b) b = s.y;
  return b < 1e9 ? b : y + 500;
}
const wallB = () => (MD && MD.vertical ? 1e9 : WALL_BASE);
function shake(a) { G.shake = Math.min(22, Math.max(G.shake, a)); }

/* ---------- efectos ---------- */
function spawnBlood(x, y, n, dx, dy, spd, spread) {
  const base = Math.atan2(dy, dx);
  for (let i = 0; i < n; i++) {
    if (blood.length > 1500) break;
    const a = base + rnd(-spread, spread), v = spd * rnd(.2, 1);
    blood.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rnd(0, 140), r: rnd(1.1, 3.6), gy: floorAt(x, y) - 12 + rnd(0, 80) * rnd(.3, 1) * (MD && MD.vertical ? .12 : 1), wall: Math.random() < .42 ? rnd(.03, .2) : 0, t: 0 });
  }
}
function puff(img, x, y, o) { if (parts.length > 500) return; parts.push(Object.assign({ img, x, y, vx: 0, vy: 0, size: 30, grow: 40, life: .5, max: .5, add: false, a: 1, rot: rnd(TAU), vr: rnd(-1, 1), drag: 1.5 }, o, { max: (o && o.life) || .5 })); }
function sparks(x, y, n, spd, col) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = spd * rnd(.3, 1); if (parts.length > 500) return; parts.push({ spark: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: rnd(.2, .5), max: .5, col: col || '255,210,120', g: 900 }); } }
function flashAt(x, y, s) { puff(Soft.glow, x, y, { size: 90 * s, grow: 0, life: .07, add: true, a: .8 }); puff(Soft.fire, x, y, { size: 34 * s, grow: 80, life: .08, add: true }); G.flash = Math.max(G.flash, .5 * s); }
function casing(img, x, y, face) { gibs.push({ img, x, y, vx: -face * rnd(60, 160), vy: rnd(-330, -200), rot: rnd(TAU), vr: rnd(-20, 20), sc: 1, gy: floorAt(x, y) + rnd(0, MD && MD.vertical ? 4 : 40), bn: 0, small: true, life: 3 }); }
function lensSplat(n) { for (let i = 0; i < n; i++) if (lens.length < 14) lens.push({ x: rnd(.05, .95), y: rnd(.08, .9), s: rnd(90, 230), rot: rnd(TAU), img: pick(Splats), life: rnd(2.2, 3.6) }); }
function floatText(x, y, txt, col, size) { texts.push({ x, y, txt, col: col || '#fff', size: size || 16, life: 1.1 }); }

function explode(x, y, R, dmg) {
  for (const e of enemies) {
    if (e.dead || !e.active) continue;
    const cx = clamp(x, e.x - e.w / 2, e.x + e.w / 2), cy = clamp(y, e.y - e.h, e.y), d = Math.hypot(cx - x, cy - y);
    if (d < R) damage(e, dmg * (1 - .55 * d / R), e.x, e.y - e.h * .5, e.x >= x ? 1 : -1, { kb: 420, power: 1.7, pierce: true });
  }
  puff(Soft.glow, x, y, { size: R * 2.6, grow: 0, life: .12, add: true });
  for (let i = 0; i < 14; i++) puff(Soft.fire, x + rnd(-R, R) * .45, y + rnd(-R, R) * .4, { size: rnd(40, 80), grow: 120, life: rnd(.25, .5), add: true, vx: rnd(-80, 80), vy: rnd(-160, -20) });
  for (let i = 0; i < 10; i++) puff(Soft.smoke, x + rnd(-R, R) * .5, y + rnd(-R, R) * .4, { size: rnd(50, 90), grow: 60, life: rnd(.9, 1.7), a: .8, vx: rnd(-50, 50), vy: rnd(-90, -30) });
  sparks(x, y, 22, 620);
  if (!World.overPit(x)) World.stage.stamp(Soft.soot.c, x, (MD && MD.vertical ? floorAt(x, y) : Math.max(y, GROUND)) + 14, R * 1.8, 0, .85, .3);
  if (y < wallB()) World.stage.stamp(Soft.soot.c, x, y, R * 1.5, 0, .7);
  shake(15); G.hitstop = Math.max(G.hitstop, .04); G.flash = 1; Snd.play('boom');
  trapBlast(x, y, R); if (MD && MD.blast) MD.blast(x, y, R, dmg);
}

/* ---------- casquería ---------- */
function gore(e, o) {
  const GY = floorAt(e.x, e.y - 8), VT = MD && MD.vertical ? .1 : 1, cx = e.x, cy = e.y - e.h * .55, dir = o.dirx || (e.x > P.x ? 1 : -1), pw = o.power || 1, Z = e.set, sc = e.sc, big = sc > 1.3;
  const list = [[Z.head, .92], [Z.torso, .62], [Z.uarm, .72], [Z.farm, .66], [Z.uarm, .7], [Z.farm, .6], [Z.thigh, .36], [Z.shin, .14], [Z.thigh, .36], [Z.shin, .14]];
  for (const [img, hf] of list) gibs.push({ img, x: cx + rnd(-8, 8) * sc, y: e.y - e.h * hf, vx: dir * rnd(40, 330) * pw + rnd(-190, 190), vy: rnd(-660, -200) * Math.sqrt(pw), rot: rnd(TAU), vr: rnd(-14, 14), sc, gy: GY - 2 + rnd(0, 62) * VT, bn: 0, tr: 0, life: 6, burnt: o.fire });
  const nm = Math.round(8 * sc * (big ? 1.6 : 1));
  for (let i = 0; i < nm; i++) gibs.push({ img: pick(Meat), x: cx + rnd(-10, 10), y: cy + rnd(-30, 30) * sc, vx: dir * rnd(0, 260) * pw + rnd(-260, 260), vy: rnd(-720, -160), rot: rnd(TAU), vr: rnd(-18, 18), sc: rnd(.8, 1.5) * (big ? 1.4 : 1), gy: GY - 2 + rnd(0, 70) * VT, bn: 0, tr: 0, life: 6 });
  spawnBlood(cx, cy, Math.round(75 * Math.min(2.2, sc)), dir * .25, -1, 640 * Math.sqrt(pw), PI);
  spawnBlood(cx, e.y - 14, 24, 0, -1, 320, 1.3);
  puff(Soft.mist, cx, cy, { size: 70 * sc, grow: 190, life: .55, vx: dir * 40, vy: -20 });
  puff(Soft.mist, cx + rnd(-20, 20), cy + rnd(-20, 20), { size: 50 * sc, grow: 120, life: .8, vy: -10, a: .7 });
  const nn = rndi(3, 6) * (big ? 3 : 1);
  for (let i = 0; i < nn; i++) gibs.push({ img: pick(Props.notes), note: true, x: cx + rnd(-12, 12), y: cy + rnd(-20, 20), vx: rnd(-200, 200), vy: rnd(-520, -200), rot: rnd(TAU), vr: rnd(-6, 6), sc: 1, gy: GY + rnd(0, 60) * VT, bn: 0, life: 7, ph: rnd(TAU) });
  if (cy > World.wallTop(cx)) {
    World.stage.stamp(pick(Splats).c, cx + rnd(-20, 20), Math.min(cy, wallB() - 30) + rnd(-30, 6), rnd(95, 160) * Math.min(1.7, sc), rnd(TAU), .92);
    for (let k = 0; k < 5; k++) drips.push({ x: cx + rnd(-34, 34) * sc, y: Math.min(cy, wallB() - 30) + rnd(-10, 30), v: rnd(26, 70), r: rnd(1.2, 2.6), life: rnd(1, 2.6) });
  }
  if (!World.overPit(cx)) World.stage.stamp(pick(Splats).c, cx, GY + rnd(8, 34) * (MD && MD.vertical ? .2 : 1), rnd(120, 180) * Math.min(1.8, sc), rnd(TAU), .9, .3);
  if (o.fire) { for (let i = 0; i < 8; i++) puff(Soft.ember, cx + rnd(-20, 20), cy + rnd(-40, 40), { size: 40, grow: 60, life: rnd(.4, .8), add: true, vy: -80 }); sparks(cx, cy, 14, 420, '255,140,40'); }
  shake(6 * sc); G.hitstop = Math.max(G.hitstop, .045); Snd.play('splat', big);
  const d = Math.abs(cx - P.x);
  if (d < 250) bloodyHero(rndi(1, 3));
  if (d < 320 && Math.random() < .5) lensSplat(big ? 3 : 1);
}

function damage(e, dmg, hx, hy, dirx, o) {
  if (e.dead) return;
  const shielded = e.armor && !o.pierce;
  if (shielded) { // aforado: las balas rebotan y el fuego apenas le hace nada
    dmg *= o.fire ? .15 : .12;
    if (!o.fire) sparks(hx, hy, 2, 240, '200,225,255');
    if (!(e.immT > 0)) { e.immT = 1; floatText(e.x, e.y - e.h - 8, 'AFORADO', '#9fd8ff', 13); Snd.play('empty'); }
  }
  e.hp -= dmg; e.hit = .18; e.hitD = dirx * e.dir < 0 ? 1 : -1;   // se dobla hacia donde le empuja el impacto
  if (shielded) { /* sin sangre ni llamas */ }
  else if (e.metal) { sparks(hx, hy, 3, 300, '255,220,150'); if (!o.fire) Snd.play('clank'); if (e.hp < e.mhp * .5 && Math.random() < .5) puff(Soft.smoke, hx, hy, { size: 18, grow: 60, life: .5, a: .5, vy: -40 }); }
  else if (!o.fire) { spawnBlood(hx, hy, Math.ceil(dmg * 3) + 2, dirx, -.3, 330, .75); if (Math.random() < .35) puff(Soft.mist, hx, hy, { size: 16, grow: 70, life: .25, vx: dirx * 60 }); Snd.play('hit'); }
  else e.burn = Math.max(e.burn, 2.6);
  if (e.onHit) e.onHit(e, dmg, o, hx, hy);
  if (!e.boss && !e.heavy) { if (!shielded) e.kx += dirx * (o.kb || 0) / (e.kind === 'tank' ? 3.5 : 1); e.sacc = (e.sacc || 0) + dmg; if (e.sacc >= (e.kind === 'tank' ? 7 : 1.2)) { e.stag = .22; e.sacc = 0; } }
  if (e.hp <= 0) kill(e, { dirx, power: o.power || 1, fire: o.fire });
}

function kill(e, o) {
  if (e.dead) return;
  if (e.win) { defenestrate(e, o); return; }
  e.dead = true;
  if (e.prop) { e.die(e, o); return; }   // cajas y demás atrezo: ni puntos ni baja
  if (e.boss) { if (MD && MD.bossDown) MD.bossDown(e); G.bossDie = 2.3; G.slow = 1.2; e.dead = false; e.dying = true; e.hp = 0; Snd.stopMusic(); Snd.play('roar'); for (const m of enemies) if (m !== e && !m.dead && m.active) { m.dead = true; if (m.die) m.die(m, { power: 1.2 }); else gore(m, { power: 1.2 }); } eshots.length = 0; marks.length = 0; return; }
  G.kills++; G.combo++; G.comboT = 2.8;
  const mult = Math.min(6, 1 + Math.floor(G.combo / 4)), pts = Math.round((e.pts || EDEF[e.kind].pts) * DF().score * mult / 10) * 10;
  G.score += pts; floatText(e.x, e.y - e.h - 10, '+' + pts + (mult > 1 ? ' ×' + mult : ''), mult > 1 ? '#ffb347' : '#ffe08a', mult > 1 ? 18 : 15);
  if (e.die) e.die(e, o); else gore(e, o);
  if (MD && MD.onKill) MD.onKill(e, o);
  if (!e.minion && !e.noDrop) { const q = Math.random() / DF().drop; if (q < .24) dropPick('ammo', e.x, e.y - 40); else if (q < .24 + (P.lives < 3 ? .17 : .07)) dropPick('life', e.x, e.y - 40); }
}
function dropPick(kind, x, y, vy, wi, fl) { picks.push({ kind, wi, fl, x, y, vx: 0, vy: vy === undefined ? -320 : vy, w: 22, h: 22, onGround: false, t: rnd(6) }); }
function weaponPlan(i, own, slots) { // qué arma sale en cada hueco: la nueva del nivel y las que falten de niveles anteriores
  const out = [], N = WPLAN[i], due = [], used = {};
  for (let k = 0; k < i; k++) for (const w of [WPLAN[k].w, WPLAN[k].ev]) if (w && !own[w]) due.push(w);
  due.sort((a, b) => WORDER.indexOf(a) - WORDER.indexOf(b));
  if (N.w && !own[N.w]) { const s = Math.min(N.s, slots.length - 1); used[s] = 1; out.push({ wi: N.w, x: slots[s] }); }
  let s = 0; for (const w of due) { while (used[s]) s++; if (s >= slots.length) break; used[s] = 1; out.push({ wi: w, x: slots[s] }); }
  return out;
}
function giveWeapon(wi, x, y) {
  const p = P, W = WEAPONS[wi];
  if (p.own[wi]) { p.ammo[wi] = Math.min(W.max, p.ammo[wi] + W.start); floatText(x, y - 30, 'MUNICIÓN', '#f2d21b', 18); Snd.play('ammo'); return; }
  p.own[wi] = true; p.ammo[wi] = W.start; p.wi = wi; p.spin = 0; p.cd = Math.max(p.cd, .25); Snd.flameOn(false);
  G.wflash = 2.5; G.hint = { txt: 'NUEVA ARMA · ' + W.name + ': ' + W.tip, t: 7 };
  floatText(x, y - 50, 'NUEVA ARMA', '#f2d21b', 22); sparks(x, y - 30, 12, 300, '242,210,27'); Snd.play('weapon');
}

/* ---------- jugador ---------- */
function newPlayer(keep, own) {
  own = own ? own.slice() : keep ? keep.own.slice() : WEAPONS.map((w, i) => i === 0);
  const ammo = WEAPONS.map((w, i) => !own[i] ? 0 : keep ? Math.max(keep.ammo[i], w.start) : w.start);
  return { own, x: 130, y: GROUND, vx: 0, vy: 0, w: 26, h: 120, onGround: true, face: 1, aim: 0, lives: DF().lives, inv: 0, wi: 0, ammo, cd: 0, recoil: 0, walkPh: 0, t: 0, dead: false, deadT: 0, kx: 0, spin: 0, jumpBuf: 0, coy: 0, safeX: 130, pose: null, step: 0 };
}

function hurt(srcX) {
  const p = P; if (p.inv > 0 || p.dead || G.bossDie > 0 || G.state !== 'play') return;
  if (MD && MD.shield && MD.shield()) { if (!(p.dodT > p.t)) { p.dodT = p.t + .6; floatText(p.x, p.y - 124, 'ESQUIVADO', '#8affa0', 15); } return; }
  p.lives--; p.inv = 1.6; G.combo = 0;
  if (MD && MD.onHurt) MD.onHurt(p, srcX); else { p.kx = (srcX > p.x ? -1 : 1) * 330; if (p.onGround) { p.vy = -250; p.onGround = false; } }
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
  const th = trapRay(ox, oy, dx, dy, bt);
  if (th) { bt = th.t; best = null; hitTrap(th.tr, dmg, ox + dx * bt, oy + dy * bt); }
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
    for (const t of traps) { const tx = t.x - mx, ty = GROUND - 24 - my; if (Math.hypot(tx, ty) < 285 && Math.abs(Math.atan2(Math.sin(Math.atan2(ty, tx) - ang), Math.cos(Math.atan2(ty, tx) - ang))) < .34) fuse(t, .45); }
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
      if (t !== null && t < end) damage(e, 14, ox + dx * t, oy + dy * t, dx >= 0 ? 1 : -1, { kb: 260, power: 1.5, pierce: true });
    }
    for (const t of traps) { const b = trapBox(t), q = b && rayBox(ox, oy, dx, dy, b[0], b[1], b[2], b[3]); if (q !== null && q !== undefined && q < end) fuse(t, .06); }
    tracers.push({ x0: mx, y0: my, x1: ox + dx * end, y1: oy + dy * end, life: .3, max: .3, w: 7, col: '120,235,255', rail: true });
    puff(Soft.plasma, mx, my, { size: 70, grow: 60, life: .18, add: true }); sparks(ox + dx * end, oy + dy * end, 10, 300, '140,230,255');
    p.recoil = 13; shake(9); G.flash = 1; Snd.play('rail');
  } else if (W.id === 'disolucion') {
    p.ammo[p.wi]--;
    pulse(p.x + f * 26, p.y - 72);
    puff(Soft.plasma, mx, my, { size: 60, grow: 90, life: .16, add: true }); p.recoil = 14;
  }
  if (p.ammo[p.wi] <= 0) { Snd.play('empty'); p.wi = 0; p.spin = 0; Snd.flameOn(false); G.wflash = 1.4; }
}

function pulse(x, y) { // onda electromagnética: los rasos salen volando; a los grandes les fríe el blindaje y media vida
  const R = 400;
  for (const e of enemies) {
    if (e.dead || !e.active || e.dying || e.fling) continue;
    const ey = e.y - e.h * .5, d = Math.hypot(e.x - x, ey - y) - e.w / 2; if (d > R) continue;
    const dir = e.x >= x ? 1 : -1, k = 1 - .4 * clamp(d / R, 0, 1);
    sparks(e.x, ey, 6, 380, '200,170,255');
    if (e.boss) damage(e, 26, e.x - dir * e.w * .4, ey, dir, { pierce: true, power: 1.5 });
    else if (e.upd) damage(e, e.heavy ? e.mhp * .6 : e.mhp + 1, e.x, ey, dir, { pierce: true, power: 1.5 });   // vehículos y artefactos de los modos
    else if (e.kind === 'tank' || e.kind === 'aforado') {
      if (e.armor) { e.armor = false; floatText(e.x, e.y - e.h - 8, 'BLINDAJE FRITO', '#c9a6ff', 14); }
      damage(e, (e.mhp || e.hp) * (e.kind === 'tank' ? .55 : .7), e.x, ey, dir, { kb: 260, pierce: true, power: 1.5 }); e.stag = 1.1;
    } else { if (e.win) { e.y = e.win.bot; e.win = null; } e.fling = 1; e.fly = false; e.rot = 0; e.rv = dir * rnd(7, 12); e.kx = dir * rnd(420, 640) * k; e.vy = -rnd(560, 760) * k; e.onGround = false; e.atk = 0; }
  }
  for (let i = eshots.length - 1; i >= 0; i--) { const s = eshots[i]; if (Math.hypot(s.x - x, s.y - y) < R) { sparks(s.x, s.y, 4, 260, '200,170,255'); eshots.splice(i, 1); } }
  for (const t of traps) if (Math.abs(t.x - x) < R) fuse(t, rnd(.12, .3));
  pulses.push({ x, y, R, t: 0 });
  puff(Soft.plasma, x, y, { size: 150, grow: 520, life: .22, add: true });
  if (!World.overPit(x)) World.stage.stamp(Soft.soot.c, x, GROUND + 16, 150, 0, .4, .3);
  shake(13); G.hitstop = Math.max(G.hitstop, .05); G.flash = 1; Snd.play('emp');
}

function updPlayer(dt, live) {
  const p = P; p.t += dt;
  if (p.inv > 0) p.inv -= dt;
  p.recoil = approach(p.recoil, 0, 60 * dt); p.spin = approach(p.spin, 0, dt * 1.6); p.cd -= dt;
  if (p.dead) { p.deadT += dt; p.vx = approach(p.vx, 0, 600 * dt); const v = p.vx; p.vx += p.kx; moveActor(p, dt); p.vx = v; p.kx = approach(p.kx, 0, 900 * dt); p.pose = MD && MD.pose ? MD.pose(p) : heroPose(p); return; }
  if (MD && MD.player) { MD.player(p, dt, live); return; }
  movePlayer(p, dt, live); aimPlayer(p, dt, live); p.pose = heroPose(p); firePlayer(p, live);
}
function movePlayer(p, dt, live) {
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
  if (p.bounced) { p.bounced = false; p.flip = p.flipT = .62; Snd.play('boing'); shake(3); }
  if (p.flip > 0) { p.flip -= dt; if (p.onGround) p.flip = 0; }
  if (p.sq > 0) p.sq -= dt;
  if (p.landed) { p.sq = .14; Snd.play('land'); for (let i = 0; i < 3; i++) puff(Soft.smoke, p.x + rnd(-12, 12), p.y, { size: 14, grow: 40, life: .4, a: .35, vx: rnd(-40, 40), vy: -10 }); }
  const evOn = G.ev && G.ev.state === 'on';
  p.x = clamp(p.x, G.cam + 22, (evOn && G.ev.lock) || misLock() || (MD && MD.lock && MD.lock()) ? G.cam + VW - 24 : World.len - 30);
  if (p.onGround && p.gKind && !World.overPit(p.x - 20) && !World.overPit(p.x + 20)) p.safeX = p.x;
  if (p.onGround && Math.abs(p.vx) > 25) { p.walkPh += dt * p.vx * .046 * p.face; const st = Math.floor(p.walkPh / PI); if (st !== p.step) { p.step = st; Snd.play('step', World.T.ground.wet > .5); } }
  if (MD && MD.fall) MD.fall(p);
  else if (p.y > VH + 70) { // socavón
    p.x = Math.max(p.safeX - 8, G.cam + (evOn && !G.ev.lock ? 200 : 30)); p.y = GROUND - 2; p.vx = p.vy = 0; p.kx = 0; p.onGround = true; p.inv = 0; hurt(p.x + 50); p.kx = 0; p.vy = 0;
  }
}
function aimPlayer(p, dt, live) { // objetivo y puntería automática
  const ax = live ? Input.axis : 0;
  let best = null, bd = 1e9; const sy = p.y - 98;
  for (const e of enemies) {
    if (e.dead || !e.active || e.dying || e.fling || !onScreen(e, 30)) continue;
    const dx = e.x - p.x, ad = Math.abs(dx); if (dx < 0 && ad > 430) continue;
    const el = Math.atan2((e.y - e.h * .55) - sy, Math.max(30, ad)); if (el < -1.3 || el > .6) continue;
    const d = dx < 0 ? ad * 1.5 + 60 : ad; if (d < bd) { bd = d; best = e; }
  }
  const bt = trapTarget(p); if (bt) best = bt;
  let ta = 0;
  if (best) { const dx = best.x - p.x; if (Math.abs(dx) > 8) p.face = dx > 0 ? 1 : -1; ta = clamp(Math.atan2((best.y - best.h * .55) - sy, Math.max(30, Math.abs(dx) - 20)), -1.25, .5); }
  else if (ax) p.face = ax > 0 ? 1 : -1;
  p.aim = approach(p.aim, ta, 9 * dt);
  return best;
}
function firePlayer(p, live) {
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
  const d = EDEF[kind], sc = (d.sc || 1) * rnd(.96, 1.06), hp = d.hp * (G.mode === 'horde' ? 1 : 1 + G.li * .12) * DF().hp;
  const e = { kind, armor: !!d.armor, look: kind === 'tank' || kind === 'aforado' ? 'walker' : kind, x, y: GROUND - (o.elev || 0), vx: 0, vy: 0, w: 32 * sc, h: 122 * sc, sc, dir: -1, hp, mhp: hp, sp: rnd(d.sp[0], d.sp[1]), t: rnd(10), ph: rnd(TAU), seed: rnd(TAU), set: zombieSet(kind, rndi(0, 2)), active: !!o.active, dead: false, onGround: true, stag: 0, burn: 0, atk: 0, cd: rnd(.9, 2), hold: !!o.hold, brief: kind === 'walker' && Math.random() < .4, kx: 0, minion: !!o.minion, groan: rnd(2, 7), leap: rnd(.6, 2.4), lungeCd: rnd(.5, 2.5), lunge: 0, wind: 0, gait: rndi(0, 3) };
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
    eshots.push({ kind: 'bla', txt: 'BLA', col: '#ffe08a', x: (e.mx || e.x) + e.dir * 22, y: e.my || e.y - 100, ty: MD && MD.vertical ? e.y - (low ? 22 : 156) : P.onGround && P.y < GROUND - 60 ? P.y - 62 : low ? GROUND - 22 : GROUND - 156, vx: e.dir * (250 + G.li * 14) * DF().shot, vy: 0, g: 0, r: 15, life: 3.4 });
    Snd.play('bla');
  }
}

function updEnemy(e, dt) {
  e.t += dt; if (e.immT > 0) e.immT -= dt; if (e.stag > 0) e.stag -= dt; if (e.hit > 0) e.hit -= dt; if (e.sqz > 0) e.sqz -= dt; if (e.atk > 0) e.atk -= dt / (e.adur || .5);
  if (e.burn > 0) {
    e.burn -= dt; e.hp -= 5 * dt;
    if (Math.random() < dt * 22) puff(Soft.fire, e.x + rnd(-12, 12) * e.sc, e.y - rnd(20, 100) * e.sc, { size: rnd(18, 30) * e.sc, grow: 50, life: rnd(.25, .45), add: true, vy: -110 });
    if (Math.random() < dt * 5) puff(Soft.smoke, e.x, e.y - e.h, { size: 24, grow: 50, life: .8, a: .4, vy: -70 });
    if (e.hp <= 0 && !e.dying) { kill(e, { fire: true }); if (e.dead) return; }
  }
  if (e.upd) { e.upd(e, dt); return; }
  if (e.boss) { updBoss(e, dt); return; }
  if (e.win) { updWin(e, dt); return; }
  if (e.emerge > 0) { e.emerge -= dt; e.dir = P.x < e.x ? -1 : 1; return; }
  if (e.fling) { // lanzado por La Disolución: vuela girando y revienta al caer o al chocar
    e.rot += e.rv * dt; e.vx = e.kx; moveActor(e, dt); e.vx = 0;
    if (Math.random() < dt * 30) sparks(e.x, e.y - e.h * .5, 1, 160, '190,160,255');
    if (e.onGround || e.blocked || e.y > VH + 90) { e.fling = 0; kill(e, { dirx: Math.sign(e.kx) || 1, power: 1.25 }); }
    return;
  }
  const dx = (e.goal !== undefined ? e.goal : P.x) - e.x, adx = Math.abs(dx);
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
    else if (e.kind === 'thrower' || e.kind === 'shooter') { if (adx > EDEF[e.kind].range || !onScreen(e, -30)) want = e.dir * e.sp; }
    else if (adx > 24) want = e.dir * e.sp * (e.burn > 0 ? 1.7 : 1) * (e.kind === 'tank' && e.hp < 10 ? 1.8 : 1);
    if (e.kind === 'walker' && !e.hold && e.onGround) { // arreón final con los brazos por delante
      if (e.wind > 0) { want = 0; if ((e.wind -= dt) <= 0) { e.lunge = .42; if (onScreen(e)) Snd.play('groan', 1.3); } }   // se echa atrás y carga
      else if (e.lunge > 0) { e.lunge -= dt; want *= 3; }
      else {
        want *= 1 + (e.gait === 1 ? .5 : .28) * Math.sin(e.ph * 2 + e.seed);   // avanza a trompicones, no a velocidad de cinta
        if ((e.lungeCd -= dt) <= 0 && adx > 45 && adx < 150 && Math.abs(P.y - e.y) < 60) { e.wind = .22; e.lungeCd = rnd(2.2, 3.8); }
      }
    } else if (e.kind === 'runner' && e.onGround) { // salto al cuello: se agazapa un instante y salta
      if (e.wind > 0) { want = 0; if ((e.wind -= dt) <= 0) { e.vy = -440; e.onGround = false; e.kx = e.dir * 330; if (onScreen(e)) Snd.play('groan', 1.6); } }
      else if ((e.leap -= dt) <= 0 && adx > 120 && adx < 270 && Math.abs(P.y - e.y) < 90) { e.wind = .16; e.leap = rnd(2.2, 3.6); }
    }
    if ((e.kind === 'thrower' || e.kind === 'shooter') && adx < 580 && onScreen(e, 0) && (!MD || !MD.vertical || Math.abs(P.y - e.y) < 130)) {
      e.cd -= dt;
      if (e.cd <= 0 && e.atk <= 0) { e.atk = 1; e.adur = .55; e.fired = false; e.cd = rnd(1.9, 2.9) - G.li * .12; }
    }
    if (e.atk > 0 && !e.fired && e.atk < .3) { e.fired = true; fireEnemy(e); }
  }
  // si el jugador se sube a un andamio o a un toldo, van a por él: saltan a la plataforma de arriba
  if (e.onGround && !e.hold && e.stag <= 0 && !P.dead && P.onGround && P.y < e.y - 70 && adx < 120 && e.kind !== 'tank' && e.kind !== 'thrower' && e.kind !== 'shooter' && (e.climb = (e.climb || 0) - dt) <= 0) { e.vy = -600; e.onGround = false; e.climb = rnd(.8, 1.5); }
  if (want && e.onGround && World.overPit(e.x + Math.sign(want) * (e.w / 2 + 16))) want = 0;
  if (want && e.onGround && MD && MD.vertical && P.y <= e.y + 30 && floorAt(e.x + Math.sign(want) * (e.w / 2 + 14), e.y - 4) > e.y + 24) want = 0;   // en la torre no se tiran al vacío si el jugador no está debajo
  e.vx = approach(e.vx, want, 900 * dt);
  if (e.ev && ((e.kx < 0 && e.x < G.cam + 30) || (e.kx > 0 && e.x > G.cam + VW - 30))) e.kx = 0;   // a los de una oleada no se les echa de la pantalla a empujones
  const v = e.vx; e.vx += e.kx; moveActor(e, dt); e.vx = v; e.kx = approach(e.kx, 0, 700 * dt);
  if (e.blocked && e.onGround && want) { e.vy = -570; e.onGround = false; }
  if (e.bounced) { e.bounced = false; if (onScreen(e)) Snd.play('boing'); }
  if (e.landed) e.sqz = .14;
  if (e.dropIn && e.onGround) { e.dropIn = false; e.stag = .35; if (onScreen(e)) { Snd.play('land'); for (let i = 0; i < 4; i++) puff(Soft.smoke, e.x + rnd(-14, 14), e.y, { size: 16, grow: 50, life: .45, a: .4, vx: rnd(-60, 60), vy: -10 }); } }
  e.ph += dt * (Math.abs(e.vx) > 5 ? Math.abs(e.vx) * (e.kind === 'runner' ? .05 : .085) : .9);
  if (e.y > (MD && MD.vertical ? G.camY + VH + 500 : VH + 90)) e.dead = true;
}

function bossShot(e, lane) {
  const D = LEVELS[G.li], rage = 1 - e.hp / e.maxhp, s = { x: (e.mx || e.x - 60) - 20, y: e.my || e.y - 150, ty: lane === 'low' ? GROUND - 22 : GROUND - 158, vx: -(300 + G.li * 16 + rage * 70) * DF().shot, vy: 0, g: 0, r: 16, life: 6 };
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
    else if (pat === 'cajab') { // Tesorero: maletines en parábola que revientan en onda a ambos lados
      e.cast = 1.7;
      for (let k = 0; k < 3; k++) e.q.push({ t: .45 + k * .4, fn: () => {
        const tx = clamp(P.x + (k - 1) * 150, G.cam + 60, e.x - 170), T = 1.05, gr = 900, x = e.hx || e.x - 60, y = e.hy || e.y - 150;
        eshots.push({ kind: 'case', big: true, split: true, x, y, vx: (tx - x) / T, vy: (GROUND - 12 - y - .5 * gr * T * T) / T, g: gr, r: 14, rot: 0, vr: -8, life: 4 }); Snd.play('throw');
      } });
    }
    else if (pat === 'guillotina') { // Président: cuchillas en fila; hay que colocarse en los huecos
      e.cast = 2.3; Snd.play('throw'); let k = 0;
      for (let x = e.x - 190; x > G.cam + 40; x -= 128) marks.push({ x, t: 1.1 + (k++) * .2, kind: 'blade', done: false });
    }
    else if (pat === 'mazo') { // Speaker: tres mazazos seguidos, cada onda más rápida
      e.cast = 3;
      for (let k = 0; k < 3; k++) e.q.push({ t: .45 + k * .86, fn: () => { e.vy = -540; e.onGround = false; e.stomp = true; e.stompV = 330 + k * 75; Snd.play('groan', .6); } });
    }
    else if (pat === 'cinta') { // Filibuster: ondas rasantes a ritmo fijo con gritos altos intercalados
      const n = 5; e.cast = .6 + n * .62;
      for (let k = 0; k < n; k++) e.q.push({ t: .5 + k * .62, fn: () => { eshots.push({ kind: 'wave', tape: true, x: e.x - 60, y: GROUND, vx: -(340 + rage * 60) * DF().shot, vy: 0, g: 0, r: 20, life: 5 }); Snd.play('stomp'); shake(4); } });
      e.q.push({ t: .5 + 1.5 * .62, fn: () => bossShot(e, 'high') }); e.q.push({ t: .5 + 3.5 * .62, fn: () => bossShot(e, 'high') });
    }
    else if (pat === 'laser') { // Mecha: rayo bajo (salta) y rayo alto (no saltes)
      const seq = rage > .45 ? ['low', 'high', 'low'] : ['low', 'high']; e.cast = .6 + seq.length * 1.5;
      seq.forEach((ln, k) => e.q.push({ t: .3 + k * 1.5, fn: () => beams.push({ y: ln === 'low' ? GROUND - 26 : GROUND - 150, warn: .85, on: .55, t: 0 }) }));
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
    eshots.push({ kind: 'wave', x: e.x - 50, y: GROUND, vx: -((e.stompV || 330) + rage * 80), vy: 0, g: 0, r: 20, life: 5 }); e.stompV = 0;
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
      if (MD && MD.vertical) gy = floorAt(s.x, s.y - 14);
      else for (const so of World.solids) if (!so.ground && s.x > so.x && s.x < so.x + so.w) gy = Math.min(gy, so.y);
      if (s.y >= gy - 4 && !World.overPit(s.x)) { s.life = 0; burst(s); }
    }
    if (s.x < G.cam - 80 || s.x > G.cam + VW + 400 || s.y > (MD && MD.vertical ? G.camY + VH + 200 : VH + 40)) s.life = 0;
  }
  for (let i = eshots.length - 1; i >= 0; i--) if (eshots[i].life <= 0) eshots.splice(i, 1);
  for (const m of marks) {
    m.t -= dt;
    if (!m.done && m.t <= .42) { m.done = true; eshots.push({ kind: m.kind || (m.mis ? 'missile' : 'sobre'), big: true, x: m.x, y: GROUND - 400, vx: 0, vy: 950, g: 1, r: 15, rot: m.mis ? PI / 2 : 0, vr: m.mis ? 0 : 7, life: 2, mis: m.mis }); }
  }
  for (let i = marks.length - 1; i >= 0; i--) if (marks[i].t <= 0) marks.splice(i, 1);
  // rayos del jefe mecánico
  for (let i = beams.length - 1; i >= 0; i--) {
    const b = beams[i]; b.t += dt; const act = b.t > b.warn && b.t < b.warn + b.on;
    if (act && !b.snd) { b.snd = true; Snd.play('rail'); shake(8); G.flash = 1; }
    if (act && !P.dead && G.boss && P.x < G.boss.x - 50 && py0 < b.y + 9 && py1 > b.y - 9) hurt(P.x + 60);
    if (b.t > b.warn + b.on + .12 || !G.boss || G.boss.dying) beams.splice(i, 1);
  }
}
function burst(s) {
  if (s.kind === 'blade') { sparks(s.x, GROUND, 8, 300, '230,235,240'); shake(3); Snd.play('hit'); return; }
  if (s.split) { for (const d of [-1, 1]) eshots.push({ kind: 'wave', x: s.x + d * 14, y: GROUND, vx: d * 270, vy: 0, g: 0, r: 18, life: .7 }); shake(5); Snd.play('stomp'); }
  if (s.mis || s.kind === 'missile') { puff(Soft.glow, s.x, s.y, { size: 150, grow: 0, life: .1, add: true }); for (let i = 0; i < 7; i++) puff(Soft.fire, s.x + rnd(-24, 24), s.y + rnd(-24, 10), { size: rnd(30, 56), grow: 90, life: rnd(.2, .45), add: true, vy: -60 }); sparks(s.x, s.y, 12, 420); shake(8); Snd.play('boom'); if (!World.overPit(s.x)) World.stage.stamp(Soft.soot.c, s.x, GROUND + 12, 110, 0, .7, .3); return; }
  if (s.kind === 'sobre' || s.kind === 'bundle' || s.kind === 'case') { const n = s.big ? 5 : 3; for (let i = 0; i < n; i++) gibs.push({ img: pick(Props.notes), note: true, x: s.x, y: s.y - 6, vx: rnd(-170, 170), vy: rnd(-330, -120), rot: rnd(TAU), vr: rnd(-6, 6), sc: 1, gy: GROUND + rnd(0, 50), bn: 0, life: 6, ph: rnd(TAU) }); puff(Soft.smoke, s.x, s.y, { size: 16, grow: 50, life: .35, a: .4 }); Snd.play('hit'); }
}

function updFx(dt) {
  for (let i = pulses.length - 1; i >= 0; i--) { pulses[i].t += dt; if (pulses[i].t > .5) pulses.splice(i, 1); }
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

/* ---------- eventos de ciudad, modo horda y punto de control ---------- */
function evSpawn(spec, hpMul) { // 'R:walker*3,L:runner*2' → lado:tipo*cantidad
  let nl = 0, nr = 0;
  for (const part of spec.split(',')) {
    const [side, rest] = part.split(':'), [kind, n] = rest.split('*');
    for (let k = 0; k < (+n || 1); k++) {
      const e = spawnEnemy(kind, side === 'L' ? G.cam - 36 - (nl++) * 34 : G.cam + VW + 36 + (nr++) * 40, { active: true });
      e.ev = true; if (hpMul) { e.hp *= hpMul; e.mhp = e.hp; }
    }
  }
}
const evAlive = () => enemies.reduce((n, e) => n + (e.ev && !e.dead ? 1 : 0), 0);
function evRescue(dt) { // red de seguridad: ninguna oleada se queda esperando a alguien que no consigue entrar en pantalla
  for (const e of enemies) {
    if (!e.ev || e.dead || e.fling || onScreen(e, 0)) { e.off = 0; continue; }
    if ((e.off = (e.off || 0) + dt) > 12) { e.off = 0; e.x = e.x < G.cam ? G.cam - 30 : G.cam + VW + 30; e.kx = 0; e.stag = 0; e.hold = false; if (!e.fly) { e.y = GROUND; e.vy = 0; } }
  }
}
function startEvent() {
  const ev = G.ev, D = LEVELS[G.li].event;
  ev.state = 'on'; ev.t = 0; ev.wave = 0; ev.next = 1.7; ev.lock = D.type !== 'chase'; ev.carX = G.cam - 300;
  G.banner = { txt: D.name, sub: D.sub.toUpperCase(), t: 2.6 }; Snd.play('roar'); Snd.music(G.li, true);
}
function endEvent() {
  const ev = G.ev; ev.state = 'done'; ev.lock = false; ev.label = '';
  G.cp = { x: P.safeX, score: G.score, kills: G.kills, time: G.time, own: P.own.slice() };
  const rw = WPLAN[G.li].ev; if (rw && !P.own[rw]) dropPick('w', P.x + 230, GROUND - 240, undefined, rw);
  floatText(P.x, P.y - 150, 'PUNTO DE CONTROL', '#8affa0', 22); Snd.play('pick'); Snd.music(G.li);
  dropPick('life', P.x + 110, GROUND - 220); dropPick('ammo', P.x + 170, GROUND - 220);
}
function updEvent(dt) {
  const ev = G.ev; if (!ev || ev.state === 'done' || P.dead) return;
  if (G.mode === 'horde') { updHorde(dt); return; }
  const D = LEVELS[G.li].event;
  if (ev.state === 'wait') { if (G.cam >= ev.x) startEvent(); return; }
  ev.t += dt; evRescue(dt);
  if (D.type === 'horde') { // oleadas por los dos lados con la cámara fija
    if (evAlive() === 0 && (ev.next -= dt) <= 0) {
      if (ev.wave >= D.waves.length) { endEvent(); return; }
      evSpawn(D.waves[ev.wave++]); ev.next = 1.2;
    }
    ev.label = `${D.name} · OLEADA ${Math.max(1, ev.wave)}/${D.waves.length}`;
  } else if (D.type === 'raid') { // lluvia de sobres con marcas en el suelo
    ev.drop = (ev.drop === undefined ? 1.5 : ev.drop) - dt;
    if (ev.drop <= 0 && ev.t < D.time - 1) {
      ev.n = (ev.n || 0) + 1; ev.drop = lerp(.6, .38, ev.t / D.time);
      marks.push({ x: clamp(ev.n % 3 === 0 ? P.x + P.vx * .5 : G.cam + rnd(40, VW - 40), G.cam + 30, G.cam + VW - 30), t: 1.15, done: false });
    }
    if (ev.t > 2 && !ev.f1) { ev.f1 = true; evSpawn('R:flyer*2,R:walker*2'); }
    if (ev.t > D.time * .5 && !ev.f2) { ev.f2 = true; evSpawn('L:walker*2,R:flyer*1,R:shooter*1'); }
    ev.label = `${D.name} · ${Math.max(0, Math.ceil(D.time - ev.t))} s`;
    if (ev.t >= D.time) endEvent();
  } else { // persecución: la cámara avanza sola y el coche arrolla lo que pilla
    ev.carX = approach(ev.carX, G.cam - 96, 420 * dt);
    const front = ev.carX + 236;
    if (P.x < front + 6) { if (P.y > GROUND - 84) hurt(front - 60); P.x = front + 6; P.kx = Math.max(P.kx, 260); }
    for (const e of enemies) if (!e.boss && !e.fly && !e.dead && e.active && e.x < front - 6 && e.y > GROUND - 60) { e.dead = true; gore(e, { power: 1.4, dirx: 1 }); }
    if (Math.random() < dt * 14) puff(Soft.smoke, ev.carX + 10, GROUND - 14, { size: 22, grow: 70, life: .7, a: .5, vx: -80, vy: -30 });
    ev.label = `${D.name} · ${Math.max(0, Math.round((ev.x2 - G.cam) / 20))} m`;
    if (G.cam >= ev.x2) { explode(front - 60, GROUND - 40, 150, 0); for (let k = 0; k < 3; k++) explode(ev.carX + 40 + k * 70, GROUND - 30 - k * 10, 60, 0); endEvent(); }
  }
}
function updHorde(dt) {
  const ev = G.ev; ev.t += dt; evRescue(dt);
  if (evAlive() === 0 && (ev.next -= dt) <= 0) {
    const n = ++ev.wave, pool = ['walker', 'walker'];
    if (n >= 2) pool.push('runner', 'thrower'); if (n >= 3) pool.push('shooter', 'runner'); if (n >= 4) pool.push('flyer'); if (n >= 5) pool.push('aforado'); if (n >= 7) pool.push('tank', 'aforado');
    const cnt = Math.min(16, 3 + Math.round(n * 1.4)), parts = [];
    for (let k = 0; k < cnt; k++) parts.push((Math.random() < .5 ? 'L:' : 'R:') + pick(pool));
    if (n % 5 === 0) parts.push('R:tank');
    evSpawn(parts.join(','), 1 + n * .05);
    ev.next = 2.4; G.banner = { txt: 'OLEADA ' + n, sub: 'MODO HORDA', t: 1.6 };
    const nw = [1, 2, 3, 5, 4].find(w => !P.own[w]);
    if (n > 1 && nw && !picks.some(k => k.kind === 'w')) dropPick('w', G.cam + (Math.random() < .5 ? rnd(120, VW / 2 - 200) : rnd(VW / 2 + 200, VW - 120)), GROUND - 260, undefined, nw);
    if (n > 1) { G.score += Math.round(n * 100 * DF().score); dropPick('ammo', G.cam + rnd(140, VW - 140), GROUND - 260); if (n % 3 === 0) dropPick('life', G.cam + rnd(140, VW - 140), GROUND - 260); }
  }
  ev.label = '';
}

function sim(dt) {
  const live = G.state === 'play' && G.bossDie <= 0;
  G.time += live ? dt : 0;
  updMovers(dt);
  updPlayer(dt, live);
  // cámara (solo avanza)
  const maxCam = World.len - VW, ev = G.ev, evOn = ev && ev.state === 'on';
  if (MD && MD.camera) MD.camera(dt, live);
  else {
    let tgt = Math.min(maxCam, P.x - VW * .3);
    if (evOn && ev.lock) tgt = Math.min(tgt, ev.x);
    if (misLock()) tgt = Math.min(tgt, G.mis.x);
    if (MD && MD.lock && MD.lock()) tgt = Math.min(tgt, MD.lock());
    if (tgt > G.cam) G.cam += (tgt - G.cam) * Math.min(1, dt * 7);
    if (evOn && !ev.lock && live) G.cam = Math.min(maxCam, G.cam + LEVELS[G.li].event.speed * dt);
  }
  if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0;
  G.dark = approach(G.dark, evOn && G.mode !== 'horde' && LEVELS[G.li].event.dark ? 1 : 0, dt * 1.3);
  if (G.hint && (G.hint.t -= dt) <= 0) G.hint = null;
  if (!G.bossOn && G.cam >= maxCam - 4 && live && !(MD && MD.ownBoss)) spawnBoss();
  // enemigos
  for (const e of enemies) {
    if (!e.active) { if (e.amb ? ambReady(e, dt) : MD && MD.wake ? MD.wake(e) : e.x < G.cam + VW + 50) e.active = true; else continue; }
    if (e.dead) continue;
    updEnemy(e, dt);
    if (e.dead || e.dying || P.dead) continue;
    if (e.x < G.cam - 260 && !e.boss && !e.ev && !e.keep) { e.dead = true; continue; }
    if (e.noTouch) continue;
    if (e.armor && !G.seenAf && onScreen(e, -40)) { G.seenAf = true; G.hint = { txt: 'AFORADO: las balas rebotan. Usa EL VETO, EL DECRETAZO o LA DISOLUCIÓN', t: 7 }; }
    const tw = e.tw || e.w * .36;
    if (e.boss && !e.upd) { const lim = e.x - tw - 4; if (P.x > lim) P.x = Math.max(G.cam + 22, lim); }
    if (!e.fling && !e.win && !(e.emerge > 0) && P.x + 11 > e.x - tw && P.x - 11 < e.x + tw && P.y - 120 < e.y && P.y - 2 > e.y - e.h * .92) {
      if (!e.boss && !e.noStomp && !P.onGround && P.vy > 150 && P.y < e.y - e.h * .4) { // pisotón: caerle encima desde arriba
        damage(e, 5, e.x, e.y - e.h, P.x > e.x ? -1 : 1, { kb: 80, power: .8 }); P.vy = -480; P.inv = Math.max(P.inv, .3); P.flip = P.flipT = .5;
        floatText(e.x, e.y - e.h - 18, 'PISOTÓN', '#ffe08a', 16); shake(5); Snd.play('bonk');
      } else if (P.inv <= 0) { hurt(e.x); if (!e.boss) e.kx = (e.x > P.x ? 1 : -1) * 170; }
    }
  }
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].dead) enemies.splice(i, 1);
  if (live) { updEvent(dt); if (G.mode !== 'horde' && !MD) updMission(dt); }
  if (MD && MD.sim) MD.sim(dt, live);
  updTraps(dt);
  updShots(dt);
  // recogibles
  for (let i = picks.length - 1; i >= 0; i--) {
    const k = picks[i]; k.t += dt; if (!k.fl) moveActor(k, dt);
    if (k.y > (MD && MD.vertical ? G.camY + VH + 300 : VH + 60) || (MD && MD.scroll && k.x < G.cam - 80)) { picks.splice(i, 1); continue; }
    if (!P.dead && Math.abs(k.x - P.x) < 30 && k.y > P.y - 126 && k.y - 24 < P.y) {
      if (k.kind === 'life') { P.lives = Math.min(9, P.lives + 1); floatText(k.x, k.y - 30, '+1 VIDA', '#ff8a8a', 18); Snd.play('pick'); }
      else if (k.kind === 'w') giveWeapon(k.wi, k.x, k.y);
      else {
        let any = false; for (let w = 1; w < WEAPONS.length; w++) if (P.own[w]) { any = true; P.ammo[w] = Math.min(WEAPONS[w].max, P.ammo[w] + Math.ceil(WEAPONS[w].start * .6)); }
        if (any) floatText(k.x, k.y - 30, 'MUNICIÓN', '#f2d21b', 18); else { G.score += 150; floatText(k.x, k.y - 30, '+150', '#ffe08a', 16); }
        Snd.play('ammo');
      }
      picks.splice(i, 1);
    }
  }
  updFx(dt);
  // muerte del jefe
  if (G.bossDie > 0) {
    const b = G.boss; G.bossDie -= dt; b.tBoom = (b.tBoom || 0) - dt;
    if (b.tBoom <= 0 && G.bossDie > 0) { b.tBoom = .16; const x = b.x + rnd(-40, 40) * (b.sc || 1) * .6 * (b.metal ? b.w / 60 : 1), y = b.y - rnd(.1, .95) * b.h; if (!b.metal) { spawnBlood(x, y, 26, rnd(-1, 1), -1, 520, PI); puff(Soft.mist, x, y, { size: 60, grow: 160, life: .5 }); } else sparks(x, y, 10, 420); puff(Soft.fire, x, y, { size: 40, grow: 120, life: .25, add: true }); shake(9); Snd.play('splat'); if (Math.random() < .5) lensSplat(1); }
    if (G.bossDie <= 0) {
      b.dying = false; b.dead = true; G.kills++; G.score += Math.round((2000 + G.li * 500) * DF().score);
      if (b.die) b.die(b, { power: 2.2, last: true }); else { gore(b, { power: 2.2 }); gore(b, { power: 1.4, dirx: -1 }); }
      lensSplat(6); explode(b.x, b.y - b.h * .5, 10, 0);
      floatText(b.x, b.y - b.h, '+' + Math.round((2000 + G.li * 500) * DF().score), '#ffe08a', 26);
      G.clearT = 3.2; G.slow = 1.4; G.boss = null; Snd.play('clear');
    }
  }
}

/* ---------- dibujo ---------- */
function drawShot(g, s) {
  if (s.draw) { s.draw(g, s); return; }
  if (s.kind === 'sobre' || s.kind === 'bundle' || s.kind === 'case') {
    const img = s.kind === 'sobre' ? Props.sobre : s.kind === 'bundle' ? Props.bundle : Props.briefcase, k = s.big ? 1.6 : 1.25;
    g.save(); g.translate(s.x, s.y); g.rotate(s.rot || 0); g.drawImage(img.c, -img.w * k / 2, -img.h * k / 2, img.w * k, img.h * k); g.restore();
  } else if (s.kind === 'blade') {
    g.save(); g.translate(s.x, s.y); g.fillStyle = '#5a3c20'; g.fillRect(-18, -32, 36, 9);
    g.fillStyle = vgrad(g, -23, 14, [[0, '#8e959e'], [.7, '#dfe4ea'], [1, '#ffffff']]); poly(g, [-15, -23, 15, -23, 15, 2, -15, 14]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke(); g.restore();
  } else if (s.kind === 'missile') {
    const img = Props.missile; g.save(); g.translate(s.x, s.y); g.rotate(PI / 2); g.drawImage(img.c, -img.w * .9, -img.h * .9, img.w * 1.8, img.h * 1.8); g.restore();
    g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.fire.c, s.x - 16, s.y - 56, 32, 44); g.globalCompositeOperation = 'source-over';
  } else if (s.kind === 'plasma') {
    g.globalCompositeOperation = 'lighter'; const z = 54 + Math.sin(G.t * 30) * 6; g.drawImage(Soft.plasma.c, s.x - z / 2, s.y - z / 2, z, z); g.drawImage(Soft.plasma.c, s.x - 10, s.y - z * .3, z * 1.4, z * .6); g.globalCompositeOperation = 'source-over';
  } else if (s.kind === 'bla') {
    const d = s.d || Math.sign(s.vx) || 1;
    g.save(); g.translate(s.x, s.y); g.lineCap = 'round'; g.strokeStyle = s.col; g.lineWidth = 3.2;
    for (let k = 0; k < 3; k++) { g.globalAlpha = .95 - k * .28; g.beginPath(); g.arc(-d * (12 + k * 9), 0, 15 + k * 5, d > 0 ? -1 : PI - 1, d > 0 ? 1 : PI + 1); g.stroke(); }
    g.globalAlpha = 1; g.font = 'bold 15px ' + FONT; g.textAlign = 'center'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(20,0,0,.85)'; g.strokeText(s.txt, 0, 5.5); g.fillStyle = '#fff'; g.fillText(s.txt, 0, 5.5);
    g.restore();
  } else if (s.kind === 'wave') {
    g.save(); g.globalCompositeOperation = 'lighter';
    g.drawImage(Soft.ember.c, s.x - 34, GROUND - 40, 68, 52);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#2a2622';
    for (let i = 0; i < 5; i++) { const a = G.t * 14 + i * 1.3; g.fillRect(s.x + Math.sin(a) * 16 - 3, GROUND - 6 - Math.abs(Math.cos(a)) * 24, 6, 6); }
    g.strokeStyle = s.tape ? 'rgba(255,70,60,.95)' : 'rgba(255,220,170,.9)'; g.lineWidth = s.tape ? 4 : 3; g.beginPath(); g.moveTo(s.x + 18, GROUND + 2); g.quadraticCurveTo(s.x, GROUND - 34, s.x - 18, GROUND + 2); g.stroke();
    g.restore();
  }
}

function render(dt) {
  const g = ctx, T = World.T;
  g.setTransform(RS, 0, 0, RS, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (G.shake > .2) { G.sx = rnd(-1, 1) * G.shake; G.sy = rnd(-1, 1) * G.shake * .7; G.shake *= Math.pow(.0009, dt); } else { G.sx = G.sy = 0; G.shake = 0; }
  const cam = G.cam - G.sx;
  if (MD && MD.back) MD.back(g, cam, dt); else { World.drawBack(g, cam, G.t, dt); CityAnim.draw(g, World, cam, G.t, dt); }
  g.save(); g.translate(0, G.sy);
  World.stage.draw(g, cam);
  g.translate(-cam, -(G.camY || 0));
  if (G.state !== 'title') {
    if (MD && MD.under) MD.under(g, dt);
    // marcas de impacto
    for (const m of marks) { const k = clamp(m.t / 1.2, 0, 1); g.save(); g.translate(m.x, GROUND + 8); g.scale(1, .26); g.fillStyle = 'rgba(255,40,30,.2)'; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,60,40,.95)'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(0, 0, 6 + 34 * k, 0, TAU); g.stroke(); g.restore(); }
    // sombras
    const SH = LIGHT[LEVELS[G.li].id].sh, shadow = (x, y, sc, k) => {
      const w = 62 * sc * k; g.globalAlpha = .95 * k; g.drawImage(SHADOW.c, x - w / 2, y - 8 * sc * k, w, 17 * sc * k);                       // contacto
      g.globalAlpha = .55 * k; g.drawImage(SHADOW.c, x - w * SH[1] / 2 + SH[0] * sc, y - 6 * sc * k, w * SH[1], 15 * sc * k);                // proyectada
    };
    const vert = MD && MD.vertical;
    for (const e of enemies) if (e.active && !e.win && !(e.emerge > 0) && e.shadow !== false && !(vert && (e.fly || !e.onGround)) && onScreen(e, 120)) shadow(e.x, e.fly ? GROUND + 4 : e.y + 3, e.shw || e.sc, e.fly ? .5 : 1);
    if (P && !(MD && MD.noShadow)) shadow(P.x, P.onGround ? P.y + 3 : vert ? floorAt(P.x, P.y) + 3 : Math.min(GROUND + 3, P.y + 60), MD && MD.shw || 1, P.onGround ? 1 : .6);
    g.globalAlpha = 1;
    drawTrapsBack(g); drawMissionBack(g);
    // recogibles
    for (const k of picks) {
      if (k.kind === 'w') { // arma por recoger: flota con un haz de luz para verse de lejos
        const W = WEAPONS[k.wi], s = W.spr, cy = k.y - 36 + Math.sin(k.t * 3) * 4;
        g.globalCompositeOperation = 'lighter';
        const lg = g.createLinearGradient(0, k.y - 230, 0, k.y); lg.addColorStop(0, 'rgba(242,210,27,0)'); lg.addColorStop(1, 'rgba(242,210,27,.3)'); g.fillStyle = lg; g.fillRect(k.x - 17, k.y - 230, 34, 230);
        g.globalAlpha = .5 + .2 * Math.sin(k.t * 5); g.drawImage(Soft.glow.c, k.x - 62, cy - 62, 124, 124); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        g.save(); g.translate(k.x, cy); g.rotate(-.35); g.scale(1.2, 1.2); g.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); g.restore();
        g.textAlign = 'center'; g.font = '12px ' + FONT; const tw = g.measureText(W.name).width + 14;
        g.fillStyle = 'rgba(8,5,5,.72)'; rr(g, k.x - tw / 2, cy - 58, tw, 18, 4); g.fill(); g.fillStyle = '#f2d21b'; g.fillText(W.name, k.x, cy - 45);
        continue;
      }
      const img = k.kind === 'life' ? Props.heart : Props.ammo, bob = Math.sin(k.t * 4) * 3, z = k.kind === 'life' ? 1 + Math.sin(k.t * 8) * .06 : 1;
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35 + .15 * Math.sin(k.t * 5); g.drawImage(Soft.glow.c, k.x - 34, k.y - 48 + bob, 68, 68); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.drawImage(img.c, k.x - img.px * z, k.y - (k.kind === 'life' ? 30 : 2) - img.py * z + bob, img.w * z, img.h * z);
    }
    if (G.car && G.ev && G.ev.state === 'on' && !G.ev.lock) { // coche oficial
      const cx = G.ev.carX, bob = Math.sin(G.t * 31) * 1.2;
      g.drawImage(G.car.c, cx - 12, GROUND + 6 - 112 + bob, G.car.w, G.car.h);
      g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.glow.c, cx + 190, GROUND - 82 + bob, 110, 80); g.globalAlpha = .35; g.drawImage(Soft.glow.c, cx + 200, GROUND - 60, 330, 70); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    for (const e of enemies) if (e.active && onScreen(e, e.far || 160)) {
      if (e.draw) e.draw(g, e);
      else if (e.win) drawWin(g, e);
      else if (e.emerge > 0) drawEmerge(g, e);
      else if (e.fling) { const cy = e.y - e.h * .5; g.save(); g.translate(e.x, cy); g.rotate(e.rot); g.translate(-e.x, -cy); drawZombie(g, e); g.restore(); }
      else drawZombie(g, e);
    }
    if (P && P.pose && !(P.inv > 0 && !P.dead && Math.floor(P.inv * 14) % 2)) {
      const dh = MD && MD.drawPlayer ? MD.drawPlayer : drawHero;
      dh(g, P);
      if (G.flash > .12 && !P.dead) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.3, G.flash * .3); dh(g, P); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    }
    drawTrapsFront(g); drawMissionFront(g);
    if (MD && MD.front) MD.front(g, dt);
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
    for (const q of pulses) { // onda de La Disolución
      const k = clamp(q.t / .5, 0, 1), r = q.R * (1 - Math.pow(1 - k, 2.2)), a = 1 - k;
      g.globalAlpha = 1; g.lineCap = 'round';
      g.strokeStyle = `rgba(150,110,255,${.55 * a})`; g.lineWidth = 40 * a + 8; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.stroke();
      g.strokeStyle = `rgba(150,110,255,${.25 * a})`; g.lineWidth = 10; g.beginPath(); g.arc(q.x, q.y, r * .62, 0, TAU); g.stroke();
      g.strokeStyle = `rgba(225,210,255,${.9 * a})`; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.stroke();
      g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.6;
      for (let i = 0; i < 10; i++) { // arcos eléctricos
        const an = i * TAU / 10 + q.t * 3, r0 = r * .7; g.beginPath(); g.moveTo(q.x + Math.cos(an) * r0, q.y + Math.sin(an) * r0);
        for (let j = 1; j <= 4; j++) { const r1 = r0 + (r - r0) * j / 4, a2 = an + rnd(-.08, .08); g.lineTo(q.x + Math.cos(a2) * r1, q.y + Math.sin(a2) * r1); }
        g.stroke();
      }
    }
    for (const b of beams) { // rayos del jefe
      const B = G.boss; if (!B) break; const x1 = B.x - 70, x0 = G.cam - 30, act = b.t > b.warn && b.t < b.warn + b.on;
      g.globalAlpha = 1; g.lineCap = 'round'; g.beginPath(); g.moveTo(B.mx || B.x, (B.my || B.y - 180) - 14); g.lineTo(x1, b.y); g.lineTo(x0, b.y);
      if (act) { g.strokeStyle = 'rgba(255,50,30,.4)'; g.lineWidth = 26; g.stroke(); g.strokeStyle = 'rgba(255,150,110,.85)'; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3.5; g.stroke(); }
      else if (b.t < b.warn) { g.strokeStyle = `rgba(255,40,30,${.3 + .35 * Math.abs(Math.sin(b.t * 22))})`; g.lineWidth = 2 + 5 * (b.t / b.warn); g.stroke(); }
    }
    for (const t of tracers) {
      const a = t.life / t.max; g.globalAlpha = 1;
      if (t.rail) { g.strokeStyle = `rgba(${t.col},${a * .5})`; g.lineWidth = t.w * 3 * a + 2; g.beginPath(); g.moveTo(t.x0, t.y0); g.lineTo(t.x1, t.y1); g.stroke(); g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = t.w * a; g.stroke(); }
      else { g.strokeStyle = `rgba(${t.col},${a * .8})`; g.lineWidth = t.w; g.beginPath(); g.moveTo(lerp(t.x1, t.x0, a), lerp(t.y1, t.y0, a)); g.lineTo(t.x1, t.y1); g.stroke(); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (MD && MD.over) MD.over(g, dt);
    for (const t of texts) { g.globalAlpha = clamp(t.life * 2, 0, 1); g.font = `${t.size}px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(t.txt, t.x, t.y); g.fillStyle = t.col; g.fillText(t.txt, t.x, t.y); }
    g.globalAlpha = 1;
  }
  g.restore();
  if (!(MD && MD.indoor && G.camY > 90)) World.drawWeather(g, G.t, dt);
  drawMissionGlow(g);
  if (MD && MD.screen) MD.screen(g, dt);
  if (G.dark > .01 && P) { // apagón: solo se ve alrededor del jugador y con los fogonazos
    const px = P.x - cam, py = P.y - 70 - (G.camY || 0), r1 = 290 + G.flash * 300;
    g.globalAlpha = G.dark; g.fillStyle = rgrad(g, px, py, 40, r1, [[0, 'rgba(2,3,10,0)'], [.55, 'rgba(2,3,10,.72)'], [1, 'rgba(2,3,10,.95)']]); g.fillRect(0, 0, VW, VH);
    g.globalAlpha = G.dark * .85; g.fillStyle = '#ffe6a8'; // ojos en la oscuridad
    for (const e of enemies) if (e.active && e.mx && onScreen(e, 0)) { const ex = e.mx - cam - e.dir * 3 * e.sc, ey = e.my - 9 * e.sc; g.fillRect(ex - 1.5, ey - 1, 3, 2.4); }
    g.globalAlpha = 1;
  }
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
  const W = (MD && MD.wpn && MD.wpn(p.wi)) || WEAPONS[p.wi]; G.wflash = Math.max(0, (G.wflash || 0) - dt);
  if (MD && MD.hudGun) MD.hudGun(g, dt); else {
  g.fillStyle = 'rgba(8,5,5,.55)'; rr(g, 16, 46, 306, 50, 6); g.fill();
  if (G.wflash > 0) { g.strokeStyle = `rgba(242,210,27,${Math.min(1, G.wflash)})`; g.lineWidth = 2; g.stroke(); }
  const s = W.spr, k = Math.min(64 / s.w, 30 / s.h); g.drawImage(s.c, 24 + (64 - s.w * k) / 2, 71 - s.h * k / 2, s.w * k, s.h * k);
  g.textAlign = 'left'; g.fillStyle = '#efe6d2'; g.font = '17px ' + FONT; g.fillText(W.name, 96, 68);
  g.font = '11px ' + FONT; g.fillStyle = '#b5aa96'; g.fillText(W.sub.toUpperCase(), 96, 84);
  g.textAlign = 'right'; g.font = '24px ' + FONT; g.fillStyle = p.ammo[p.wi] === Infinity ? '#efe6d2' : p.ammo[p.wi] < W.start * .25 ? '#ff5a4a' : '#f2d21b'; g.fillText(p.ammo[p.wi] === Infinity ? '∞' : String(Math.ceil(p.ammo[p.wi])), 314, 81);
  for (let i = 0; i < WEAPONS.length; i++) { g.fillStyle = i === p.wi ? '#f2d21b' : !p.own[i] ? 'rgba(239,230,210,.07)' : p.ammo[i] > 0 ? 'rgba(239,230,210,.55)' : 'rgba(239,230,210,.2)'; g.fillRect(22 + i * 50, 100, 45, 4); }
  }
  // centro: progreso o jefe
  g.textAlign = 'center';
  if (G.boss) {
    const b = G.boss, w = Math.min(420, VW * .42), x = VW / 2 - w / 2;
    g.font = '15px ' + FONT; g.fillStyle = '#efe6d2'; g.fillText(D.bossName, VW / 2, 24);
    g.fillStyle = 'rgba(8,5,5,.65)'; g.fillRect(x - 3, 30, w + 6, 16);
    g.fillStyle = vgrad(g, 33, 43, [[0, '#ff4a3a'], [1, '#8a0a10']]); g.fillRect(x, 33, w * clamp(b.hp / b.maxhp, 0, 1), 10);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, 33, w * clamp(b.hp / b.maxhp, 0, 1), 3);
  } else {
    const w = Math.min(260, VW * .28), x = VW / 2 - w / 2, k2 = MD && MD.progress ? clamp(MD.progress(), 0, 1) : clamp(p.x / (World.len - 700), 0, 1);
    g.font = '14px ' + FONT; g.fillStyle = 'rgba(239,230,210,.9)';
    if (G.mode === 'horde') { g.fillText(`MODO HORDA · ${D.city.toUpperCase()}`, VW / 2, 24); g.font = '22px ' + FONT; g.fillStyle = '#f2d21b'; g.fillText('OLEADA ' + Math.max(1, G.ev.wave), VW / 2, 50); }
    else {
      g.fillText(`NIVEL ${G.li + 1} · ${D.city.toUpperCase()}`, VW / 2, 24);
      g.fillStyle = 'rgba(8,5,5,.6)'; g.fillRect(x, 32, w, 5); g.fillStyle = '#c4161c'; g.fillRect(x, 32, w * k2, 5); g.fillStyle = '#efe6d2'; g.fillRect(x + w * k2 - 2, 29, 4, 11);
      if (G.cp) { g.fillStyle = '#8affa0'; g.fillRect(x + w * clamp(G.cp.k !== undefined ? G.cp.k : G.cp.x / (World.len - 700), 0, 1) - 1, 30, 2, 9); }
      const lab = MD ? (MD.label ? MD.label() : '') : G.ev && G.ev.state === 'on' && G.ev.label ? G.ev.label : misOn() ? G.mis.label : '';
      if (lab) { g.font = '15px ' + FONT; g.fillStyle = '#ff6a5a'; g.fillText(lab, VW / 2, 60); }
    }
  }
  if (MD && MD.hud) MD.hud(g, dt);
  if (G.hint) { // pista en pantalla
    const a = clamp(Math.min(G.hint.t, 1) , 0, 1); g.globalAlpha = a; g.font = '15px ' + FONT; g.textAlign = 'center';
    const tw = g.measureText(G.hint.txt).width + 28; g.fillStyle = 'rgba(8,5,5,.7)'; rr(g, VW / 2 - tw / 2, 112, tw, 28, 5); g.fill();
    g.fillStyle = '#f2d21b'; g.fillText(G.hint.txt, VW / 2, 131); g.globalAlpha = 1;
  }
  // puntos
  g.textAlign = 'right'; g.font = '20px ' + FONT; g.fillStyle = '#efe6d2'; g.fillText(String(G.tScore + G.score).padStart(6, '0'), VW - 74, 30);
  g.font = '12px ' + FONT; g.fillStyle = '#b5aa96'; g.fillText(`${G.kills} BAJAS`, VW - 74, 46);
  if (G.combo >= 2) { // racha
    const mult = Math.min(6, 1 + Math.floor(G.combo / 4)), k3 = clamp(G.comboT / 2.8, 0, 1);
    g.font = (mult > 1 ? 22 : 16) + 'px ' + FONT; g.fillStyle = mult > 1 ? '#ffb347' : '#efe6d2'; g.fillText(mult > 1 ? `RACHA ${G.combo}  ×${mult}` : `RACHA ${G.combo}`, VW - 16, 74);
    g.fillStyle = 'rgba(8,5,5,.6)'; g.fillRect(VW - 136, 80, 120, 4); g.fillStyle = mult > 1 ? '#ffb347' : '#efe6d2'; g.fillRect(VW - 16 - 120 * k3, 80, 120 * k3, 4);
  }
  if (G.banner) {
    const b = G.banner; b.t -= dt; const a = clamp(Math.min(b.t, (b.dur || 2.6) - b.t) * 3, 0, 1);
    g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = 'rgba(8,5,5,.6)'; g.fillRect(0, VH * .3 - (b.pre ? 26 : 0), VW, 92 + (b.pre ? 26 : 0));
    if (b.pre) { g.font = '14px ' + FONT; g.fillStyle = '#f2d21b'; g.fillText('MISIÓN HISTÓRICA · ' + b.pre, VW / 2, VH * .3 - 2); }
    g.font = '15px ' + FONT; g.fillStyle = '#c4161c'; g.fillText(b.sub, VW / 2, VH * .3 + 28);
    g.font = '46px ' + FONT; const tw = g.measureText(b.txt).width; if (tw > VW - 60) g.font = Math.floor(46 * (VW - 60) / tw) + 'px ' + FONT;
    g.fillStyle = '#efe6d2'; g.fillText(b.txt, VW / 2, VH * .3 + 74);
    g.globalAlpha = 1; if (b.t <= 0) G.banner = null;
  }
}

/* ---------- estados y pantallas ---------- */
const SCREENS = ['s-title', 's-intro', 's-pause', 's-over', 's-clear', 's-win'];
function show(id) { for (const s of SCREENS) $(s).classList.toggle('show', s === id); }
const touchy = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
function setPlayUi(on) { $('pad').hidden = !on; $('b-pause').hidden = !on; if (!on && Input.resetPad) Input.resetPad(); }

function clearAll() { for (const a of [enemies, eshots, rockets, gibs, blood, parts, tracers, picks, texts, drips, lens, marks, beams, pulses, traps, holes]) a.length = 0; }

function startLevel(i, o = {}) {
  const D = LEVELS[i], horde = G.mode === 'horde', cp = o.cp || null, md = horde ? null : MODES[D.mode] || null;
  const HX = 760, L = horde ? { len: 3900, seed: D.seed + 9, pits: [], obst: [{ kind: 'scaffold', x: HX + Math.round(VW / 2) - 150 }], spawns: [], picks: [] } : md ? md.gen(i, D, cp) : genLevel(i);
  clearAll(); MD = md;
  G.li = i; G.cam = 0; G.camY = 0; G.shake = 0; G.kills = 0; G.score = 0; G.time = 0; G.boss = null; G.bossOn = false; G.bossDie = 0; G.clearT = 0; G.overT = 0; G.red = 0; G.banner = null; G.hitstop = 0; G.slow = 0;
  G.combo = 0; G.comboT = 0; G.dark = 0; G.hint = null; G.cp = cp; G.car = null;
  World.build(D.id, L); if (md && md.world) md.world(L, D);
  setAmbient(LIGHT[D.id]); buildHero();
  const alive = P && !P.dead && i > 0 && !horde;
  P = newPlayer(alive ? P : null, cp && cp.own ? cp.own : o.retry && G.lvOwn && !horde ? G.lvOwn : null); P.pose = heroPose(P);
  if (!o.retry || !G.lvOwn) G.lvOwn = P.own.slice();   // arsenal con el que se entró al nivel
  for (const s of L.spawns) if (!cp || s.x > cp.x + 320) spawnEnemy(s.kind, s.x, s);
  if (!horde && !md) setupHazards(L, cp, i);
  if (horde || md) G.mis = null; else misSetup(L, cp);
  for (const k of L.picks) if (!cp || k.x > cp.x) dropPick(k.kind, k.x, GROUND - 4 - k.elev, 0, undefined, k.fl);
  if (horde) { // arena fija con oleadas sin fin
    G.ev = { state: 'on', lock: true, x: HX, wave: 0, next: 2.4, t: 0 }; G.cam = HX; P.x = P.safeX = HX + VW * .3;
    $('in-k').textContent = 'Modo horda'; $('in-c').textContent = D.city; $('in-t').textContent = 'Aguanta todas las oleadas que puedas';
  } else if (md) { // ciudad con forma de jugar propia
    G.ev = null; if (cp) { G.score = cp.score; G.kills = cp.kills; G.time = cp.time; }
    md.start(L, cp, D, i); P.pose = md.pose ? md.pose(P) : heroPose(P);
    if (!cp) G.hint = { txt: touchy() ? md.hintT : md.hintK, t: 10 };
    $('in-k').textContent = cp ? 'Punto de control' : `Nivel ${i + 1} de ${LEVELS.length} · ${DF().name}`; $('in-c').textContent = D.city; $('in-t').textContent = D.title;
  } else {
    G.ev = L.event ? Object.assign({ state: cp ? 'done' : 'wait', t: 0, wave: 0, next: 1.7 }, L.event) : null;
    if (D.event.type === 'chase') G.car = spr(264, 120, g => { g.translate(12, 112 - (GROUND + 6)); drawObst(g, 'car', World.T, RNG(7)); });
    let j = 0; const near = wi => dropPick('w', cp.x + 110 + 64 * j++, GROUND - 4, 0, wi);
    for (const c of weaponPlan(i, G.lvOwn, L.wslots)) if (!P.own[c.wi]) { if (cp && c.x <= cp.x) near(c.wi); else dropPick('w', c.x, GROUND - 4, 0, c.wi); }
    if (cp && WPLAN[i].ev && !P.own[WPLAN[i].ev]) near(WPLAN[i].ev);
    if (cp) { P.x = P.safeX = cp.x; G.cam = clamp(cp.x - VW * .3, 0, World.len - VW); G.score = cp.score; G.kills = cp.kills; G.time = cp.time; }
    else if (i === 0) G.hint = { txt: touchy() ? 'Joystick: avanza y retrocede · El personaje apunta solo · Recoge las armas del camino' : '← → moverse · Espacio saltar · J disparar · K cambiar de arma · Las armas se recogen por el camino', t: 9 };
    $('in-k').textContent = cp ? 'Punto de control' : `Nivel ${i + 1} de ${LEVELS.length} · ${DF().name}`; $('in-c').textContent = D.city; $('in-t').textContent = D.title;
  }
  padLabels(md);
  G.state = 'intro'; G.introT = cp ? 1.3 : 2.3; show('s-intro'); setPlayUi(false);
  Snd.music(i); Snd.ambience(D.id);
}
/* punto de control de un modo propio: k = por dónde va la barra de avance */
function setCp(extra) {
  G.cp = Object.assign({ x: P.x, score: G.score, kills: G.kills, time: G.time, own: P.own.slice() }, extra);
  floatText(P.x, P.y - 150, 'PUNTO DE CONTROL', '#8affa0', 22); Snd.play('pick');
}
function padLabels(md) { // los botones cambian de nombre según la ciudad
  const L = (md && md.labels) || {}, set = (id, t) => { const el = $(id).querySelector('span'); if (el) el.textContent = t; };
  set('b-swap', L.swap || 'ARMA'); set('b-jump', L.jump || 'SALTAR'); set('b-fire', L.fire || 'DISPARAR');
}
function toTitle() {
  clearAll(); MD = null; G.camY = 0; Snd.engine(false); P = null; G.state = 'title'; G.cam = 0; G.tKills = 0; G.tScore = 0; G.boss = null; G.mode = 'campaign'; G.ev = null; G.mis = null; G.fireK = 0; G.cp = null; G.dark = 0; G.hint = null; G.combo = 0;
  World.build('madrid', genLevel(0)); Snd.stopMusic(); Snd.stopAmb(); Snd.flameOn(false); show('s-title'); setPlayUi(false); levelButtons();
}
function pause() { if (G.state !== 'play') return; G.state = 'pause'; show('s-pause'); setPlayUi(false); Snd.flameOn(false); Snd.suspend(true); }
function resume() { if (G.state !== 'pause') return; G.state = 'play'; show(null); setPlayUi(true); Snd.suspend(false); }
function toggleMute() { Snd.setMuted(!Snd.muted); $('mute').textContent = 'Sonido: ' + (Snd.muted ? 'no' : 'sí'); }
function saveMax(i) { G.max = Math.max(G.max, i); try { localStorage.setItem('lz_max', String(G.max)); } catch (e) { /* sin almacenamiento */ } }
function levelButtons() {
  const box = $('lv'); box.textContent = '';
  LEVELS.forEach((D, i) => { const b = document.createElement('button'); b.textContent = `${D.city.replace(' D. C.', '')} · ${{ moto: 'moto', torre: 'torre', torreta: 'torreta', katana: 'katana' }[D.mode] || 'a pie'}`; b.addEventListener('click', () => begin(i)); box.appendChild(b); });
  $('go').textContent = G.max > 0 ? 'Jugar desde Madrid' : 'Jugar';
  const df = $('df'); df.textContent = '';
  DIFFS.forEach((d, i) => { const b = document.createElement('button'); b.textContent = d.name + (i === 0 ? ' · 7 vidas' : i === 1 ? ' · 5 vidas' : ' · 3 vidas'); b.className = i === G.diff ? 'sel' : ''; b.addEventListener('click', () => { G.diff = i; store('lz_diff', i); Snd.init(); Snd.play('ui'); levelButtons(); }); df.appendChild(b); });
  const rec = []; if (G.best) rec.push('Récord: ' + G.best + ' puntos'); if (G.bestWave) rec.push('Horda: oleada ' + G.bestWave);
  $('rec').textContent = rec.join(' · ');
}

function goFull() {
  if (touchy()) { try { const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen; if (rq) { const pr = rq.call(el); if (pr && pr.then) pr.then(() => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) { /* no disponible */ } }).catch(() => {}); } } catch (e) { /* no disponible */ } }
}
function begin(i) { Snd.init(); Snd.play('ui'); goFull(); G.mode = 'campaign'; G.tKills = 0; G.tScore = 0; P = null; startLevel(i); }
function beginHorde() { Snd.init(); Snd.play('ui'); goFull(); G.mode = 'horde'; G.tKills = 0; G.tScore = 0; P = null; startLevel(rndi(0, LEVELS.length - 1)); }
function saveBest() { // récords al morir o al acabar
  if (G.mode === 'horde') { const w = G.ev ? G.ev.wave : 0; if (w > G.bestWave) { G.bestWave = w; store('lz_horde', w); } }
  else { const t = G.tScore + G.score; if (t > G.best) { G.best = t; store('lz_best', t); } }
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
  if (G.state === 'title') { G.camY = 0; G.cam = 150 + (Math.sin(G.t * .1 - 1.2) * .5 + .5) * 2400; }
  else {
    let sdt = dt;
    if (G.hitstop > 0) { G.hitstop -= dt; sdt *= .06; }
    if (G.slow > 0) { G.slow -= dt; sdt *= .38; }
    if (G.state === 'intro') { G.introT -= dt; P.t += dt; P.pose = MD && MD.pose ? MD.pose(P) : heroPose(P); if (G.introT <= 0) { G.state = 'play'; show(null); setPlayUi(true); } }
    else sim(sdt);
    if (G.state === 'play') {
      if (G.overT > 0) { G.overT -= dt; if (G.overT <= 0) {
        const prevW = G.bestWave, prevB = G.best; saveBest();
        $('ov-rec').textContent = G.mode === 'horde' ? `Oleada ${G.ev.wave} · ${G.score} puntos · ${G.ev.wave > prevW ? '¡nuevo récord!' : 'récord: oleada ' + G.bestWave}` : `${G.tScore + G.score} puntos · ${G.tScore + G.score > prevB ? '¡nuevo récord!' : 'récord: ' + G.best}`;
        $('retry').textContent = G.mode === 'horde' ? 'Otra horda' : G.cp ? 'Seguir desde el control' : 'Reintentar nivel';
        G.state = 'over'; show('s-over'); setPlayUi(false); Snd.engine(false);
      } }
      if (G.clearT > 0) {
        G.clearT -= dt;
        if (G.clearT <= 0) {
          G.state = 'clear'; setPlayUi(false); Snd.flameOn(false); Snd.engine(false);
          G.tKills += G.kills; G.tScore += G.score;
          if (G.li >= LEVELS.length - 1) { saveMax(LEVELS.length - 1); $('w-k').textContent = G.tKills; $('w-s').textContent = G.tScore; G.score = 0; G.kills = 0; saveBest(); show('s-win'); }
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
  G.max = clamp(load('lz_max', 0), 0, LEVELS.length - 1); G.diff = clamp(load('lz_diff', 1), 0, 2); G.best = load('lz_best', 0); G.bestWave = load('lz_horde', 0);
  resize(); Q = RS > 1.25 ? 1.5 : 1;
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  bindPad($('pad'));
  $('go').addEventListener('click', () => begin(0));
  $('horde').addEventListener('click', beginHorde);
  $('b-pause').addEventListener('click', pause);
  $('resume').addEventListener('click', () => { Snd.play('ui'); resume(); });
  $('mute').addEventListener('click', toggleMute);
  $('quit').addEventListener('click', () => { Snd.suspend(false); toTitle(); });
  $('retry').addEventListener('click', () => { Snd.init(); if (G.mode === 'horde') { beginHorde(); return; } const keep = G.li, cp = G.cp; P = null; startLevel(keep, { cp, retry: true }); });
  $('over-quit').addEventListener('click', toTitle);
  $('next').addEventListener('click', () => { Snd.play('ui'); startLevel(G.li + 1); });
  $('again').addEventListener('click', toTitle);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  if (!touchy()) $('keys').style.display = ''; else $('keys').style.display = 'none';
  toTitle();
  window.LZ = { G, World, eshots, beams, marks, pulses, picks, traps, holes, pulse, genLevel, giveWeapon, weaponPlan, WPLAN, DIFFS, startEvent, endEvent, startMission, endMission, MISSIONS, startLevel, begin, enemies, get P() { return P; }, spawnEnemy, LEVELS, MODES, get MD() { return MD; }, rockets, gibs, blood, parts };
  requestAnimationFrame(frame);
}
boot();
