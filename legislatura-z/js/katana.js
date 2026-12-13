'use strict';
/* LEGISLATURA Z · Tokio: los 47 ronin.
   Aquí no hay balas. DISPARAR es la katana (tres tajos encadenados; el tajo a tiempo devuelve lo que te lancen)
   y ARMA es la esquiva: un paso relámpago que atraviesa al enemigo y deja su espalda a tiro.
   Seis encuentros con la cámara cerrada, 47 enemigos en total, y de jefe el Primer Ministro Mecha, al que solo
   se le hace daño de verdad devolviéndole su propio plasma y rematándolo mientras está sobrecargado. */

const KT = { W: null, sl: null, ln: 0, cmb: 0, buf: 0, pf: false, hold: 0, dash: 0, dcd: 0, iv: 0, ddir: 1, trail: [], shots: [], enc: 0, st: 'walk', wave: 0, next: 0, left: 47, tok: 0, t: 0, mis: 'wait', seen: {}, encs: null };
const KT_GUARD = -1.05;
const KT_ARM = { guard: [1.25, 2.35], raise: [2.9, 3.5, -.12], cut: [1.6, 1.45, .45], low: [.75, .95, .3], thr: [2.7, 2.2] };

function ktWpn() { // la katana, con el mismo formato que un arma para que el héroe la empuñe a dos manos
  return KT.W || (KT.W = { id: 'katana', name: 'LA KATANA', sub: 'tres tajos y esquiva', start: Infinity, max: Infinity, cd: 0, hold: [9, 15], grip: [-3, 0], fore: [-12, 1], muzzle: [72, -3],
    spr: centered(104, 22, 22, 12, g => {
      g.fillStyle = '#17171a'; rr(g, -19, -2.4, 19, 4.8, 1.6); g.fill(); g.fillStyle = '#8a1020'; for (let x = -17; x < -2; x += 4.4) { poly(g, [x, 0, x + 2.2, -2.2, x + 4.4, 0, x + 2.2, 2.2]); g.fill(); }
      g.fillStyle = '#c9a233'; rr(g, -1.4, -5.5, 3.4, 11, 1.2); g.fill();
      g.fillStyle = vgrad(g, -7, 3, [[0, '#ffffff'], [.5, '#c9d2dc'], [1, '#77818d']]); g.beginPath(); g.moveTo(2, -2.3); g.quadraticCurveTo(44, -4.6, 78, -8.5); g.quadraticCurveTo(50, 1.2, 2, 2.4); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .7; g.beginPath(); g.moveTo(3, -1.8); g.quadraticCurveTo(44, -4, 77, -8); g.stroke();
    }, 3) });
}
const ktSide = s => s === 'L' ? G.cam - 50 - rnd(0, 40) : G.cam + VW + 50 + rnd(0, 40);
const ktTag = e => { e.k47 = true; e.ev = true; e.noDrop = true; return e; };
const ktBody = (o) => mkEnt(Object.assign({ look: 'walker', gait: 0, lunge: 0, wind: 0, hitD: 1, turn: .3, w: 34, h: 124 }, o));
function ktMove(e, dt, want) { // andar con el empujón de los golpes, sin salirse del encuentro
  e.vx = approach(e.vx, want, 1100 * dt); const v = e.vx; e.vx += e.kx; moveActor(e, dt); e.vx = v; e.kx = approach(e.kx, 0, 700 * dt);
  if (e.active && e.x > G.cam - 30 && e.x < G.cam + VW + 30) e.in = true; if (e.in) e.x = clamp(e.x, G.cam + 24, G.cam + VW - 24);
  e.ph += dt * (Math.abs(e.vx) > 5 ? Math.abs(e.vx) * .085 : .9);
}
function ktTurn(e, dt, lag) { const s = P.x < e.x ? -1 : 1; if (s !== e.dir) { if ((e.turn -= dt) <= 0) { e.dir = s; e.turn = lag; } } else e.turn = lag; }
function ktClang(e, f) { // tajo parado de frente
  const p = P; sparks((p.x + e.x) / 2, p.y - 78, 10, 340, '255,240,200'); Snd.play('clang'); p.kx = -f * 250; e.kx += f * 70; shake(3);
  if (!(e.blkT > e.t)) { e.blkT = e.t + .9; floatText(e.x, e.y - e.h - 12, 'BLOQUEA', '#c9d2dc', 14); }
}

/* ---------- enemigos ---------- */
function ktOfi(side) { const e = spawnEnemy('walker', ktSide(side), { active: true }); e.set = castSet('oficinista'); e.brief = Math.random() < .5; return ktTag(e); }

function ktRonin(side, alt) {
  const e = ktBody({ kind: 'ronin', x: ktSide(side), hp: 8, pts: 400, sp: rnd(90, 110), set: castSet(alt ? 'ronin2' : 'ronin'), katana: true, kang: .95, ksc: 1.25, st: 'walk', arm: KT_ARM.guard, upd: ktRoninUpd, block: ktRoninBlock,
    draw: (g, e2) => { drawZombie(g, e2); if (e2.st === 'wind') { const k = e2.tw <= .22; g.globalCompositeOperation = 'lighter'; g.globalAlpha = k ? 1 : .35; const z = k ? 44 + 10 * Math.sin(e2.t * 50) : 22; g.drawImage(Soft.glow.c, e2.x + e2.dir * 6 - z / 2, e2.y - e2.h - 34 - z / 2, z, z); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (k) { g.font = '26px ' + FONT; g.textAlign = 'center'; g.fillStyle = '#ff5a4a'; g.fillText('!', e2.x, e2.y - e2.h - 44); } } } });
  if (alt) e.hat = 'jingasa'; e.dir = side === 'L' ? 1 : -1; return ktTag(e);
}
function ktRoninBlock(e, back) { // se cubre de frente salvo cuando acaba de fallar el tajo o está aturdido
  if (back || e.st === 'rec' || e.st === 'stun' || e.st === 'strike') return false;
  if (e.st === 'wind' && e.tw <= .22) { // PARADA: el tajo llega justo cuando descarga
    e.st = 'stun'; e.ts = 1.6; G.hitstop = Math.max(G.hitstop, .09); G.slow = Math.max(G.slow, .25); floatText(e.x, e.y - e.h - 22, '¡PARADA!', '#ffe08a', 24); Snd.play('parry'); sparks(e.x - e.dir * -18, e.y - 96, 16, 420, '255,240,200'); shake(6); return false;
  }
  return true;
}
function ktRoninUpd(e, dt) {
  const p = P, dx = p.x - e.x, adx = Math.abs(dx), front = (dx < 0 ? -1 : 1) === e.dir; let want = 0; e.wind = 0; e.lunge = 0;
  if (e.st === 'walk' || e.st === 'guard') ktTurn(e, dt, .34);
  if (e.st === 'walk') { e.arm = KT_ARM.guard; if (adx > 128 || !front) want = (dx < 0 ? -1 : 1) * e.sp * (front ? 1 : .4); else { e.st = 'guard'; e.tg = rnd(.35, .9); } }
  else if (e.st === 'guard') { e.arm = KT_ARM.guard; if (adx > 205) e.st = 'walk'; else if ((e.tg -= dt) <= 0 && KT.tok <= 0 && !p.dead && front) { e.st = 'wind'; e.tw = .48 / Math.sqrt(DF().shot); KT.tok = .65; Snd.play('tick'); } }
  else if (e.st === 'wind') { e.arm = KT_ARM.raise; if ((e.tw -= dt) <= 0) { e.st = 'strike'; e.tk = .17; e.struck = false; Snd.play('slash'); } }
  else if (e.st === 'strike') {
    e.arm = KT_ARM.cut; e.lunge = 1; const d = (p.x - e.x) * e.dir;
    if (!e.struck && !p.dead && d > -12 && d < 96 && Math.abs(p.y - e.y) < 84) { e.struck = true; hurt(e.x); }
    if ((e.tk -= dt) <= 0) { e.st = 'rec'; e.tr = .85; }
  }
  else if (e.st === 'rec') { e.arm = KT_ARM.low; if ((e.tr -= dt) <= 0) { e.st = 'guard'; e.tg = rnd(.5, 1); } }
  else if (e.st === 'stun') { e.arm = null; e.stag = .2; if ((e.ts -= dt) <= 0) { e.st = 'guard'; e.tg = .6; } }
  if (e.st === 'strike') { e.vx = e.dir * 720; want = e.vx; }
  ktMove(e, dt, want);
}

function ktNinja(side) {
  const e = ktBody({ kind: 'ninja', look: 'runner', x: ktSide(side), hp: 3.4, pts: 300, sp: rnd(150, 180), set: castSet('ninja'), tp: 1.2, cd: rnd(.8, 1.6), hop: rnd(.5, 1.5), thr: 0, upd: ktNinjaUpd, draw: drawZombie });
  return ktTag(e);
}
function ktSmoke(x, y) { for (let i = 0; i < 9; i++) puff(Soft.smoke, x + rnd(-18, 18), y - rnd(10, 110), { size: rnd(34, 60), grow: 70, life: rnd(.4, .8), a: .75, vx: rnd(-50, 50), vy: rnd(-50, 0) }); }
function ktShuriken(g, s) {
  g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.fillStyle = s.def ? '#fff3c0' : '#c9d2dc'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, r = i % 2 ? 3.6 : 11; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#17181b'; g.beginPath(); g.arc(0, 0, 2, 0, TAU); g.fill(); g.restore();
}
function ktNinjaUpd(e, dt) {
  const p = P, dx = p.x - e.x, adx = Math.abs(dx); e.dir = dx < 0 ? -1 : 1; e.tp -= dt; e.cd -= dt; let want = 0;
  if (e.thr > 0) { // lanza: brazo arriba y suelta
    e.arm = KT_ARM.thr;
    if ((e.thr -= dt) <= 0) { eshots.push({ kind: 'shuriken', x: e.x + e.dir * 26, y: e.y - 84, ty: p.y - 72, vx: e.dir * 430 * DF().shot, vy: 0, g: 0, r: 9, rot: 0, vr: 24, life: 3, draw: ktShuriken }); Snd.play('throw'); if (!KT.seen.shu) { KT.seen.shu = 1; G.hint = { txt: 'SHURIKEN: da un tajo cuando llegue y se lo devuelves al ninja', t: 6 }; } }
  } else {
    e.arm = null;
    if (adx < 150 && e.tp <= 0 && e.in) { // bomba de humo: reaparece a tu espalda
      ktSmoke(e.x, e.y); let nx = p.x + (dx > 0 ? 1 : -1) * rnd(290, 360); if (nx < G.cam + 50 || nx > G.cam + VW - 50) nx = p.x - (dx > 0 ? 1 : -1) * rnd(290, 360);
      e.x = clamp(nx, G.cam + 40, G.cam + VW - 40); e.vx = 0; e.kx = 0; ktSmoke(e.x, e.y); e.tp = 2.8; e.cd = Math.max(e.cd, .8); Snd.play('whoosh');
    } else if (adx > 410) want = e.dir * e.sp; else if (adx < 250) want = -e.dir * e.sp * .8;
    if (e.cd <= 0 && adx < 560 && e.in && !p.dead) { e.thr = .32; e.cd = rnd(1.8, 2.7) / DF().shot; }
    if (e.onGround && (e.hop -= dt) <= 0) { e.vy = -340; e.onGround = false; e.hop = rnd(.9, 1.9); }
  }
  ktMove(e, dt, want);
}

function ktSumo(side) {
  const e = ktBody({ kind: 'sumo', x: ktSide(side), sc: 1.5, w: 62, h: 180, tw: 30, hp: 15, pts: 800, sp: 62, heavy: true, noStomp: true, shw: 1.6, set: castSet('sumo'), st: 'walk', upd: ktSumoUpd, draw: drawZombie, block: (s, back) => !back && s.st !== 'tired' });
  e.dir = side === 'L' ? 1 : -1; return ktTag(e);
}
function ktSumoUpd(e, dt) {
  const p = P, dx = p.x - e.x, adx = Math.abs(dx); let want = 0; e.wind = 0; e.lunge = 0;
  if (e.st === 'walk') {
    ktTurn(e, dt, .6); if (adx > 370) want = e.dir * e.sp;
    else if ((dx < 0 ? -1 : 1) === e.dir && !p.dead) { e.st = 'stomp'; e.tt = .9 / Math.sqrt(DF().shot); e.thud = false; floatText(e.x, e.y - e.h - 16, '¡DOSUKOI!', '#ff9a8a', 22); if (!KT.seen.sumo) { KT.seen.sumo = 1; G.hint = { txt: 'SUMO: de frente es un muro. Atraviésalo con ESQUIVA cuando embista y córtale la espalda', t: 7 }; } }
  } else if (e.st === 'stomp') { // patea el suelo antes de embestir
    e.wind = 1; if (!e.thud && e.tt < .45) { e.thud = true; shake(7); Snd.play('stomp'); for (let i = 0; i < 5; i++) puff(Soft.smoke, e.x + rnd(-40, 40), e.y, { size: 26, grow: 60, life: .5, a: .45, vx: rnd(-80, 80), vy: -20 }); }
    if ((e.tt -= dt) <= 0) { e.st = 'charge'; e.x0 = e.x; Snd.play('roar'); }
  } else if (e.st === 'charge') {
    e.lunge = 1; e.vx = e.dir * 560; want = e.vx; if (Math.random() < dt * 30) puff(Soft.smoke, e.x - e.dir * 30, e.y, { size: 22, grow: 50, life: .4, a: .4 });
    if (Math.abs(e.x - e.x0) > 640 || (e.dir < 0 ? e.x < G.cam + 60 : e.x > G.cam + VW - 60)) { e.st = 'tired'; e.tt = 1.6; e.vx = e.dir * 120; }
  } else if (e.st === 'tired') { e.stag = .2; if ((e.tt -= dt) <= 0) e.st = 'walk'; }
  ktMove(e, dt, want);
}

/* ---------- jefe: el mecha, con sus mismos ataques pero pensado para la katana ---------- */
function ktBossInit(e) {
  Object.assign(e, { upd: ktBossUpd, onHit: ktBossHit, metal: true, heavy: true, ov: 0, stun: 0, tired: 0, chg: null, pi: 0, q: [], cd: 2, noStomp: true });
}
function ktBossHit(e, dmg, o) {
  if (o.deflect) { // su propio plasma, devuelto
    if (e.stun <= 0 && ++e.ov >= 3) { e.stun = 3.8; e.q.length = 0; e.cast = 0; e.chg = null; floatText(e.x, e.y - e.h - 20, '¡SOBRECARGA!', '#9fe8ff', 28); Snd.play('emp'); G.hitstop = Math.max(G.hitstop, .1); shake(12); }
    else floatText(e.x, e.y - e.h - 10, 'DEVUELTO', '#9fe8ff', 18);
  } else if (o.slash && e.stun <= 0 && e.tired <= 0) { e.hp += dmg * .78; if (!(e.blkT > e.t)) { e.blkT = e.t + 1.2; floatText(e.x, e.y - e.h - 10, 'BLINDADO', '#c9d2dc', 15); } }
}
function ktBossUpd(e, dt) {
  const p = P, hx = G.cam + VW * .5;
  if (e.dying) { e.cast = 1; e.vx = 0; e.arm = null; moveActor(e, dt); return; }
  if (e.state === 'enter') { e.dir = -1; e.vx = -e.sp; moveActor(e, dt); e.ph += dt * 5; if (e.x <= e.home) { e.state = 'idle'; e.cd = 1.5; } return; }
  const rage = 1 - e.hp / e.maxhp; e.arm = null; if (e.tired > 0) e.tired -= dt;
  if (e.stun > 0) { // sobrecargado: de rodillas y echando chispas; ahora sí entra la katana
    e.stun -= dt; e.arm = [.35, .3, .6]; e.vx = 0; if (Math.random() < dt * 30) sparks(e.x + rnd(-40, 40), e.y - rnd(60, 220), 2, 300, '160,230,255');
    if (e.stun <= 0) { e.ov = 0; e.cd = 1.1; } moveActor(e, dt); return;
  }
  for (const a of e.q) { a.t -= dt; if (a.t <= 0 && !a.done) { a.done = true; a.fn(); } } e.q = e.q.filter(a => !a.done);
  if (e.cast > 0) e.cast -= dt;
  const C = e.chg;
  if (C) { // embestida: aviso, carrera hasta el otro lado, resuello y vuelta de un salto
    if (C.st === 'tele') { e.arm = [2.2, 2.6, -.2]; e.vx = 0; if ((C.t -= dt) <= 0) { C.st = 'run'; Snd.play('roar'); } }
    else if (C.st === 'run') { e.arm = [1.6, 1.6, .5]; e.vx = -640; if (Math.random() < dt * 40) puff(Soft.smoke, e.x + 50, e.y, { size: 30, grow: 60, life: .5, a: .45 }); if (e.x <= G.cam + 170) { C.st = 'tired'; C.t = 1.9; e.tired = 1.9; e.vx = 0; shake(8); Snd.play('stomp'); } }
    else if (C.st === 'tired') { e.arm = [.5, .5, .5]; e.vx = 0; e.dir = 1; if ((C.t -= dt) <= 0) { C.st = 'leap'; const T = 1.25; e.vy = -GRAV * T / 2; e.jvx = (e.home - e.x) / T; e.onGround = false; e.stomp = true; Snd.play('groan', .6); } }
    else if (C.st === 'leap') { e.vx = e.jvx; if (e.onGround) { e.chg = null; e.vx = 0; e.cd = 1.2; } }
  } else {
    e.dir = -1; const tx = e.home + Math.sin(e.t * .5) * 50; e.vx = e.cast > 0 ? approach(e.vx, 0, 400 * dt) : approach(e.vx, clamp((tx - e.x) * 2, -70, 70), 300 * dt);
    if ((e.cd -= dt) <= 0 && !e.q.length && !p.dead && e.onGround) {
      let pat = ['orbs', 'laser', 'orbs', 'stomp', 'carga', 'orbs', 'laser', 'stomp'][e.pi++ % 8]; if (pat === 'carga' && rage < .2) pat = 'orbs';
      if (pat === 'orbs') { const n = 3 + (rage > .5 ? 1 : 0), gap = lerp(.78, .6, rage); e.cast = .5 + n * gap; for (let k = 0; k < n; k++) e.q.push({ t: .45 + k * gap, fn: () => { eshots.push({ kind: 'plasma', x: e.x - 70, y: e.y - 150, ty: GROUND - 72, vx: -(300 + rage * 90) * DF().shot, vy: 0, g: 0, r: 16, life: 6 }); Snd.play('rail'); } }); if (!KT.seen.orb) { KT.seen.orb = 1; G.hint = { txt: 'DEVUÉLVELE EL PLASMA con un tajo: a la tercera se sobrecarga y la katana por fin le entra', t: 8 }; } }
      else if (pat === 'laser') { const seq = rage > .45 ? ['low', 'high', 'low'] : ['low', 'high']; e.cast = .6 + seq.length * 1.5; seq.forEach((ln, k) => e.q.push({ t: .3 + k * 1.5, fn: () => beams.push({ y: ln === 'low' ? GROUND - 26 : GROUND - 150, warn: .85, on: .55, t: 0 }) })); }
      else if (pat === 'stomp') { e.cast = 1; e.q.push({ t: .5, fn: () => { e.vy = -640; e.onGround = false; e.stomp = true; Snd.play('groan', .6); } }); }
      else { e.chg = { st: 'tele', t: 1 }; floatText(e.x, e.y - e.h - 16, pick(LEVELS[G.li].shout), '#ff9a8a', 24); Snd.play('beep'); if (!KT.seen.chg) { KT.seen.chg = 1; G.hint = { txt: 'EMBESTIDA: atraviésalo con ESQUIVA. Al otro lado se queda sin fuelle: dale', t: 7 }; } }
      e.cd = lerp(2.3, 1.3, rage) + Math.max(0, e.cast);
    }
  }
  moveActor(e, dt); e.x = clamp(e.x, G.cam + 120, World.len - 70); void hx;
  if (e.stomp && e.onGround) { e.stomp = false; shake(17); Snd.play('stomp'); for (const d of e.chg || e.x < World.len - 400 ? [-1, 1] : [-1]) eshots.push({ kind: 'wave', x: e.x + d * 50, y: GROUND, vx: d * (330 + rage * 80), vy: 0, g: 0, r: 20, life: 5 }); for (let i = 0; i < 8; i++) puff(Soft.smoke, e.x + rnd(-70, 70), GROUND, { size: 30, grow: 80, life: .7, a: .5, vx: rnd(-120, 120), vy: -30 }); }
  e.ph += dt * (Math.abs(e.vx) > 5 ? 4 : 1);
}

/* ---------- encuentros: 47 enemigos en seis tandas ---------- */
const KT_ENCS = [
  { x: 420, waves: [['o:R', 'o:R', 'o:L'], ['o:L', 'o:R']] },
  { x: 1220, hint: 'RONIN: de frente se cubre. Dale cuando levanta la katana (¡PARADA!), cuando falla el tajo o por la espalda con ESQUIVA', waves: [['r:R'], ['r:L', 'o:R', 'o:R'], ['r:R', 'R:L']] },
  { x: 2020, waves: [['n:R', 'n:L', 'o:R', 'o:L'], ['n:R', 'R:L', 'o:R', 'o:L']] },
  { x: 2820, waves: [['s:R', 'o:L', 'o:L'], ['r:R', 'R:L', 'n:R']] },
  { x: 3620, waves: [['r:R', 'R:L', 'n:R', 'n:L'], ['s:L', 'o:R', 'o:R', 'o:L'], ['r:L', 'R:R', 'n:R']] },
  { x: 4420, waves: [['s:R', 'n:L', 'n:R', 'o:L', 'o:R'], ['r:R', 'R:L', 'r:R', 'o:L', 'o:R'], ['s:L']] }
];
function ktSpawn(c) { const t = c[0], s = c.slice(2); return t === 'o' ? ktOfi(s) : t === 'r' ? ktRonin(s, false) : t === 'R' ? ktRonin(s, true) : t === 'n' ? ktNinja(s) : ktSumo(s); }

/* ---------- el modo ---------- */
MODES.katana = {
  labels: { fire: 'KATANA', swap: 'ESQUIVA', jump: 'SALTAR' },
  hintT: 'KATANA: tres tajos seguidos · ESQUIVA atraviesa al enemigo · Un tajo a tiempo devuelve lo que te lancen',
  hintK: 'J katana: tres tajos seguidos · K esquiva y atraviesa al enemigo · Un tajo a tiempo devuelve lo que te lancen',

  gen(i, D) { return { len: 6700, seed: D.seed, pits: [], obst: [], spawns: [], picks: [], movers: [], wslots: [] }; },

  start(L, cp) {
    misSprites(); const enc = cp ? cp.enc : 0; let done = 0; for (let k = 0; k < enc; k++) for (const w of KT_ENCS[k].waves) done += w.length;
    Object.assign(KT, { sl: null, ln: 0, cmb: 0, buf: 0, pf: false, hold: 0, dash: 0, dcd: 0, iv: 0, trail: [], shots: [], enc, st: 'walk', wave: 0, next: 0, left: 47 - done, tok: 0, t: cp ? 3 : 0, mis: cp ? 'on' : 'wait' });
    const p = P; p.wpn = ktWpn(); p.wi = 0; p.aim = KT_GUARD;
    if (cp) { p.x = p.safeX = cp.x; G.cam = clamp(cp.x - VW * .3, 0, World.len - VW); }
  },

  wpn() { return ktWpn(); },
  shield() { return KT.dash > 0 || KT.iv > 0; },
  lock() { return KT.st === 'fight' ? KT_ENCS[KT.enc].x : 0; },
  onKill(e) {
    if (!e.k47) return; KT.left = Math.max(0, KT.left - 1);
    if (KT.left === 0 && KT.mis === 'on') { KT.mis = 'done'; P.lives = Math.min(9, P.lives + 1); G.score += Math.round(2000 * DF().score); G.banner = { pre: 'HAN CAÍDO LOS 47', txt: 'LA VENGANZA ESTÁ CUMPLIDA', sub: 'QUEDA EL SEÑOR DEL CASTILLO · +1 VIDA', t: 3.4, dur: 3.4 }; Snd.play('clear'); }
  },

  slash(p) { // empieza un tajo: el tercero de la serie es el gordo
    const S = KT, n = S.cmb > 0 && S.ln < 3 ? S.ln + 1 : 1; S.ln = n; S.buf = 0;
    let best = null, bd = 190; for (const e of enemies) { if (e.dead || !e.active || e.dying) continue; const d = Math.abs(e.x - p.x); if (d < bd && Math.abs((e.y - e.h * .5) - (p.y - 60)) < 130) { bd = d; best = e; } }
    if (best && Math.abs(best.x - p.x) > 8) p.face = best.x < p.x ? -1 : 1;   // se encara solo al más cercano
    S.sl = n === 3 ? { n, t: 0, dur: .44, t0: .1, t1: .24, a0: -2.6, a1: 1.1, dmg: 6.5, reach: 114, kb: 380, hit: new Set() } : { n, t: 0, dur: .25, t0: .05, t1: .16, a0: n === 1 ? -2.1 : .9, a1: n === 1 ? .7 : -1.9, dmg: 3.2, reach: 98, kb: 120, hit: new Set() };
    if (n === 3) p.kx = p.face * 300; Snd.play('slash');
  },
  cut(p, sl) { // filo activo: corta enemigos y devuelve proyectiles
    const S = KT, f = p.face, cx = p.x, cy = p.y - 62; let any = false;
    for (const e of enemies) {
      if (e.dead || !e.active || e.dying || e.fling || sl.hit.has(e)) continue;
      const dx = (e.x - cx) * f, ey = e.y - e.h * .5; if (dx < -26 - e.w / 2 || dx > sl.reach + e.w / 2 || Math.abs(ey - cy) > 66 + e.h * .5) continue;
      sl.hit.add(e); const back = !!e.upd && (p.x - e.x) * e.dir < 0;
      if (e.block && e.block(e, back)) { ktClang(e, f); continue; }
      const mult = back ? 2 : e.st === 'stun' || e.st === 'tired' || e.stun > 0 ? 1.5 : 1; if (back) floatText(e.x, e.y - e.h - 24, 'POR LA ESPALDA', '#ffb347', 17);
      const hy = clamp(cy, e.y - e.h + 10, e.y - 10); spawnBlood(e.x, hy, sl.n === 3 ? 16 : 8, f, -.5, 460, 1);
      damage(e, sl.dmg * mult, e.x - f * e.w * .3, hy, f, { kb: sl.kb, power: sl.n === 3 ? 1.7 : 1.15, slash: true, back }); any = true;
    }
    if (any) { G.hitstop = Math.max(G.hitstop, sl.n === 3 ? .07 : .03); shake(sl.n === 3 ? 6 : 2.5); }
    for (let i = eshots.length - 1; i >= 0; i--) {
      const s = eshots[i]; if (s.kind === 'wave') continue; const dx = (s.x - cx) * f; if (dx < -30 || dx > sl.reach + 26 || Math.abs(s.y - cy) > 86) continue;
      eshots.splice(i, 1); sparks(s.x, s.y, 9, 320, '255,240,200'); Snd.play('parry'); G.hitstop = Math.max(G.hitstop, .04);
      if (Math.abs(s.vx) > 90 && !s.g) { s.vx = f * Math.max(560, Math.abs(s.vx) * 1.7); s.vy = 0; delete s.ty; s.life = 2.4; s.def = true; S.shots.push(s); floatText(s.x, s.y - 26, 'DEVUELTO', '#9fe8ff', 16); }
      else floatText(s.x, s.y - 26, 'CORTADO', '#c9d2dc', 15);
    }
  },

  player(p, dt, live) {
    const S = KT; p.wpn = ktWpn(); if (S.dcd > 0) S.dcd -= dt; if (S.iv > 0) S.iv -= dt; S.cmb -= dt;
    if (live && Input.swapQ && S.dcd <= 0 && S.dash <= 0) { S.dash = .2; S.dcd = .75; S.ddir = Input.axis ? (Input.axis > 0 ? 1 : -1) : p.face; p.face = S.ddir; S.sl = null; S.buf = 0; Snd.play('dash'); }
    if (S.dash > 0) { // esquiva: no se le puede tocar y atraviesa a quien tenga delante
      S.dash -= dt; S.iv = .16; p.vx = S.ddir * 860; if (p.vy > 60) p.vy = 60; moveActor(p, dt); p.x = clamp(p.x, G.cam + 22, this.lock() ? G.cam + VW - 24 : World.len - 30);
      S.trail.push({ x: p.x, y: p.y, t: .25 }); if (S.dash <= 0) p.vx = S.ddir * 170; p.walkPh += dt * 30;
    } else {
      const ax0 = Input.axis, sl0 = S.sl; if (sl0 && sl0.t < sl0.dur * .7) Input.axis *= .3;
      movePlayer(p, dt, live); Input.axis = ax0;
      if (live && ax0 && !S.sl) p.face = ax0 > 0 ? 1 : -1;
    }
    // tajos: pulsación (con margen) o botón mantenido
    if (S.buf > 0) S.buf -= dt; const fire = live && Input.fire; if (fire && !S.pf) S.buf = .24; S.pf = fire; S.hold = fire ? S.hold + dt : 0; if (S.hold > .28) S.buf = .1;
    if (S.buf > 0 && S.dash <= 0 && (!S.sl || S.sl.t >= S.sl.dur * .62)) this.slash(p);
    const sl = S.sl;
    if (sl) {
      sl.t += dt; if (sl.t >= sl.t0 && sl.t <= sl.t1 + .02) this.cut(p, sl);
      const u = clamp((sl.t - sl.t0) / (sl.t1 - sl.t0), 0, 1), v = clamp((sl.t - sl.t1) / (sl.dur - sl.t1), 0, 1);
      p.aim = sl.t < sl.t0 ? sl.a0 : sl.t < sl.t1 ? lerp(sl.a0, sl.a1, u * u * (3 - 2 * u)) : lerp(sl.a1, sl.n === 2 ? sl.a1 : KT_GUARD, v * v * .6);
      if (sl.t >= sl.dur) { S.sl = null; S.cmb = .5; }
    } else p.aim = S.dash > 0 ? .55 : approach(p.aim, p.onGround ? KT_GUARD : -1.5, dt * 9);
    p.pose = heroPose(p);
  },

  sim(dt, live) {
    const S = KT, p = P; if (S.tok > 0) S.tok -= dt;
    for (let i = S.trail.length - 1; i >= 0; i--) if ((S.trail[i].t -= dt) <= 0) S.trail.splice(i, 1);
    // proyectiles devueltos
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i]; s.x += s.vx * dt; if (s.vr) s.rot += s.vr * dt; s.life -= dt; let hit = null;
      for (const e of enemies) if (!e.dead && e.active && !e.dying && s.x > e.x - e.w / 2 - s.r && s.x < e.x + e.w / 2 + s.r && s.y > e.y - e.h - s.r && s.y < e.y + s.r) { hit = e; break; }
      if (hit) { damage(hit, hit.boss ? 24 : 7, s.x, s.y, s.vx < 0 ? -1 : 1, { deflect: true, pierce: true, kb: 260, power: 1.5 }); sparks(s.x, s.y, 10, 380, '160,230,255'); }
      if (hit || s.life <= 0 || s.x < G.cam - 60 || s.x > G.cam + VW + 60) S.shots.splice(i, 1);
    }
    if (G.boss && !G.boss.upd) ktBossInit(G.boss);
    if (!live) return;
    S.t += dt;
    if (S.mis === 'wait' && S.t > 2.2) { S.mis = 'on'; G.banner = { pre: 'EDO · 14 DE DICIEMBRE DE 1702', txt: 'LOS 47 RONIN', sub: 'SIN BALAS: 47 ENEMIGOS Y UNA KATANA', t: 4, dur: 4 }; Snd.play('taiko'); }
    const E = KT_ENCS[S.enc];
    if (S.st === 'walk') { if (E && G.cam >= E.x - 4) { S.st = 'fight'; S.wave = 0; S.next = .5; if (E.hint) G.hint = { txt: E.hint, t: 9 }; Snd.play('taiko'); } }
    else if (!enemies.some(e => e.k47 && !e.dead)) {
      if (S.wave < E.waves.length) { if ((S.next -= dt) <= 0) { for (const c of E.waves[S.wave]) ktSpawn(c); S.wave++; S.next = .9; } }
      else { // encuentro superado
        S.st = 'walk'; S.enc++; floatText(p.x, p.y - 150, S.enc < KT_ENCS.length ? '¡ADELANTE!' : 'EL CASTILLO ES TUYO', '#8affa0', 24);
        if (p.lives < 5 || S.enc % 2 === 0) dropPick('life', G.cam + VW * .62, GROUND - 240);
        if (S.enc === 3 || S.enc === 6) setCp({ enc: S.enc, k: clamp(p.x / (World.len - 700), 0, 1) });
      }
    }
  },

  front(g) { // estela de la esquiva, arco del tajo y proyectiles devueltos
    const S = KT, p = P, sl = S.sl;
    for (const t of S.trail) { g.globalAlpha = t.t * 1.6; g.fillStyle = '#cfe6ff'; g.fillRect(t.x - 22, t.y - 104, 44, 2); g.fillRect(t.x - 30, t.y - 72, 60, 2.4); g.fillRect(t.x - 22, t.y - 38, 44, 2); } g.globalAlpha = 1;
    if (sl && sl.t >= sl.t0 && !p.dead) {
      const f = p.face, a = p.aim, k = clamp(1 - (sl.t - sl.t1) / (sl.dur - sl.t1), 0, 1), dir = sl.a1 > sl.a0 ? 1 : -1, from = dir > 0 ? Math.max(sl.a0, a - 1.5) : Math.min(sl.a0, a + 1.5), R = sl.reach + 6;
      g.save(); g.translate(p.x + f * 4, p.y - 74); g.scale(f, 1); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (sl.n === 3 ? .8 : .6) * k;
      g.fillStyle = sl.n === 3 ? 'rgba(255,220,170,1)' : 'rgba(220,240,255,1)'; g.beginPath(); g.arc(0, 0, R, from, a, dir < 0); g.arc(0, 0, R * .5, a, from, dir > 0); g.closePath(); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, R, from, a, dir < 0); g.stroke(); g.restore();
    }
    for (const s of S.shots) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .7; g.drawImage(Soft.plasma.c, s.x - 26, s.y - 26, 52, 52); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; drawShot(g, s); }
  },

  hud(g) {
    const k = clamp(1 - KT.dcd / .75, 0, 1); g.textAlign = 'left'; g.font = '11px ' + FONT; g.fillStyle = k >= 1 ? '#8affa0' : '#b5aa96'; g.fillText(k >= 1 ? 'ESQUIVA: LISTA' : 'ESQUIVA…', 22, 122); g.fillStyle = 'rgba(8,5,5,.6)'; g.fillRect(116, 115, 70, 4); g.fillStyle = k >= 1 ? '#8affa0' : '#b5aa96'; g.fillRect(116, 115, 70 * k, 4);
    const b = G.boss; if (b && b.upd && !b.dying) { g.textAlign = 'center'; g.font = '12px ' + FONT; const st = b.stun > 0; g.fillStyle = st ? '#9fe8ff' : '#b5aa96'; g.fillText(st ? '¡SOBRECARGADO! DALE CON LA KATANA' : 'PLASMA DEVUELTO', VW / 2, 62); if (!st) for (let i = 0; i < 3; i++) { g.fillStyle = i < b.ov ? '#9fe8ff' : 'rgba(239,230,210,.25)'; g.fillRect(VW / 2 - 34 + i * 24, 68, 20, 5); } }
  },
  label() { return KT.left > 0 ? `LOS 47 RONIN · QUEDAN ${KT.left}` : ''; }
};
