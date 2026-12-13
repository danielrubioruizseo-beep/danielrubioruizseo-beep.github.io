'use strict';
/* LEGISLATURA Z · Washington: defensa de una posición.
   El jugador no anda: maneja una batería en un nido de sacos frente al Capitolio. El joystick gira el cañón,
   DISPARAR dispara (la Gatling se recalienta), ARMA cambia a lo que lleve encima y el tercer botón es cuerpo a tierra.
   Seis oleadas por tierra y aire, el retrato que no debe arder y, de jefe, el helicóptero AIR FARCE ONE. */

const TR = { seen: {}, ang: PI / 2, heat: 0, hot: false, duck: 0, dcd: 0, wave: 0, st: 'pause', t: 0, q: [], mis: null, gifts: [] };
const TRW = { name: 'LA GATLING', sub: 'se recalienta: a ráfagas', start: Infinity };
const trCx = () => G.cam + VW / 2, TR_PIV = 54;   // altura del eje del cañón sobre los pies

/* oleadas: [segundo, tipo, lado o dato]. c casaca · r corredor · t antorcha (misión) · k gordo · heli · suv · rk cohete */
const TR_WAVES = [
  [[0, 'c', 'L'], [1.5, 'c', 'R'], [4, 'c', 'L'], [5, 'c', 'R'], [8, 'c', 'L'], [8.6, 'c', 'R'], [11, 'c', 'R'], [12, 'c', 'L']],
  [[0, 'c', 'R'], [.8, 'c', 'R'], [2, 'r', 'L'], [4, 'heli', 1, 3], [7, 'c', 'L'], [8, 'c', 'L'], [10, 'r', 'R'], [12, 'c', 'R'], [13, 'r', 'L'], [14, 'c', 'L']],
  [[0, 'mis'], [1, 't', 'L'], [2, 'c', 'R'], [3, 'c', 'R'], [5, 'rk', 'L'], [6.2, 'rk', 'R'], [7, 't', 'R'], [9, 'heli', -1, 3], [10, 'c', 'L'], [11, 'c', 'L'], [13, 't', 'L'], [14, 'rk', 'L'], [15, 'c', 'R']],
  [[0, 'suv', 'L'], [2, 'r', 'R'], [3, 'r', 'R'], [5, 't', 'R'], [6, 'c', 'L'], [8, 'heli', 1, 4], [10, 't', 'L'], [11, 'r', 'L'], [12, 'r', 'R'], [14, 't', 'R'], [15, 'rk', 'R'], [16.2, 'rk', 'L'], [17, 'c', 'L'], [17, 'c', 'R']],
  [[0, 'rk', 'L'], [1.5, 'rk', 'R'], [3, 'k', 'R'], [4, 'c', 'L'], [5, 'c', 'L'], [6, 'c', 'R'], [8, 'heli', -1, 3], [10, 'suv', 'R'], [11, 'c', 'L'], [12, 'r', 'L'], [13, 'c', 'R'], [15, 'heli', 1, 2], [16, 'rk', 'R'], [17.2, 'rk', 'L'], [18, 'c', 'L'], [18.5, 'c', 'R'], [19, 'c', 'L']],
  [[0, 'suv', 'L'], [3, 'heli', 1, 3], [4, 'r', 'L'], [6, 'r', 'R'], [7, 'suv', 'R'], [8, 'rk', 'L'], [9, 'rk', 'R'], [10, 'heli', -1, 3], [11, 'c', 'L'], [11.5, 'c', 'R'], [12, 'c', 'L'], [13, 'r', 'R'], [14, 'r', 'L'], [15, 'k', 'L'], [16, 'rk', 'R'], [17.2, 'rk', 'L'], [18, 'c', 'R'], [18.5, 'c', 'L'], [19, 'r', 'R']]
];

/* ---------- enemigos ---------- */
function trWalker(type, side, o = {}) {
  const kind = type === 'r' ? 'runner' : type === 'k' ? 'tank' : 'walker';
  const e = spawnEnemy(kind, o.x !== undefined ? o.x : side === 'L' ? G.cam - 46 - rnd(0, 30) : G.cam + VW + 46 + rnd(0, 30), { active: true });
  e.ev = true; e.brief = false; e.noDrop = true; e.hp *= .85; e.mhp = e.hp;
  if (type === 'r') e.set = castSet('marine'); else if (type !== 'k') { e.set = castSet('casaca'); e.hat = 'shako'; }
  if (type === 't') { e.torch = true; e.sp *= 1.55; e.hp *= .8; e.mhp = e.hp; e.pts = 300; }
  return e;
}
function trPara(x) { // paracaidista: un tiro a la campana y cae a plomo
  const e = mkEnt({ kind: 'paraca', x, y: 40, w: 62, h: 208, hp: 3, pts: 250, noTouch: true, shadow: false, noDrop: true, chute: 2 * hpK(), look: 'walker', set: castSet('marine'), dropIn: true, onGround: false, gait: 0, vyy: rnd(62, 78), upd: trParaUpd, draw: trParaDraw, die: trParaDie, onHit: trParaHit });
  e.dir = x < trCx() ? 1 : -1; return e;
}
function trParaHit(e, dmg, o, hx, hy) { if (!e.fall && hy < e.y - 126) { e.hp += dmg; if ((e.chute -= dmg) <= 0) { e.fall = true; e.vy = 60; floatText(e.x, e.y - 210, '¡SIN PARACAÍDAS!', '#ffe08a', 15); Snd.play('door'); } } }
function trParaUpd(e, dt) {
  e.ph += dt;
  if (e.fall) { e.vy += GRAV * .8 * dt; e.y += e.vy * dt; if (e.y >= GROUND) { e.y = GROUND; G.score += Math.round(150 * DF().score); kill(e, { power: 1.6 }); for (const m of enemies) if (!m.dead && !m.upd && Math.abs(m.x - e.x) < 60 && m.onGround) damage(m, 6, m.x, m.y - 60, m.x > e.x ? 1 : -1, { kb: 200, power: 1.2 }); } return; }
  e.y += e.vyy * dt; e.x += Math.sin(e.ph * 1.3 + e.seed) * 22 * dt;
  if (e.y >= GROUND) { e.dead = true; const z = trWalker(Math.random() < .4 ? 'r' : 'c', null, { x: e.x }); z.dropIn = true; z.hp = Math.min(z.hp, e.hp * 1.4); }
}
function trParaDraw(g, e) {
  if (!e.fall) { // campana y cuerdas
    const sw = Math.sin(e.ph * 1.3 + e.seed) * .06, top = e.y - 204;
    g.save(); g.translate(e.x, e.y - 122); g.rotate(sw);
    g.strokeStyle = 'rgba(230,230,220,.6)'; g.lineWidth = .8; g.beginPath(); for (const k of [-1, -.5, 0, .5, 1]) { g.moveTo(k * 4, 16); g.lineTo(k * 44, -44); } g.stroke();
    g.fillStyle = vgrad(g, -86, -44, [[0, '#7c8a5a'], [1, '#3d4a2c']]); g.beginPath(); g.moveTo(-48, -44); g.bezierCurveTo(-46, -96, 46, -96, 48, -44); g.quadraticCurveTo(36, -52, 24, -44); g.quadraticCurveTo(12, -52, 0, -44); g.quadraticCurveTo(-12, -52, -24, -44); g.quadraticCurveTo(-36, -52, -48, -44); g.fill(); edge(g, .5);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath(); for (const k of [-.5, 0, .5]) { g.moveTo(k * 48, -45); g.quadraticCurveTo(k * 40, -70, k * 20, -83); } g.stroke();
    if (e.chute < e.mhp * .5) { g.fillStyle = '#0b0b0d'; g.beginPath(); g.arc(-14, -66, 5, 0, TAU); g.fill(); }
    g.restore(); void top;
  }
  if (e.fall) { g.save(); g.translate(e.x, e.y - 60); g.rotate(e.ph * 9); g.translate(-e.x, -(e.y - 60)); drawZombie(g, e); g.restore(); } else drawZombie(g, e);
}
function trParaDie(e, o) { gore(e, o); }

function trHeli(dir, n) { // transporte: cruza la pantalla soltando paracaidistas
  const e = mkEnt({ kind: 'helico', x: dir > 0 ? G.cam - 160 : G.cam + VW + 160, y: rnd(120, 150), w: 170, h: 66, hp: 17, pts: 900, metal: true, heavy: true, noTouch: true, fly: true, shadow: false, far: 500, dirx: dir, n, drop: [], upd: trHeliUpd, draw: trHeliDraw, die: trHeliDie });
  const cx = trCx(), xs = []; for (let k = 0; k < n; k++) xs.push(cx + (k % 2 ? 1 : -1) * rnd(130, 330)); e.drop = xs.sort((a, b) => dir * (a - b)); return e;
}
function trHeliUpd(e, dt) {
  if (e.down) { e.vy += 700 * dt; e.y += e.vy * dt; e.x += e.dirx * 90 * dt; e.rot = (e.rot || 0) + dt * 2.6; if (Math.random() < dt * 40) puff(Soft.smoke, e.x, e.y - 40, { size: 30, grow: 90, life: .8, a: .6 }); if (e.y >= GROUND + 10) { e.y = GROUND; e.dead = true; wreck(e, { R: 150, dmg: 12, n: 14, wheels: 0 }); } return; }
  e.x += e.dirx * 118 * dt; e.yb = e.yb || e.y; e.y = e.yb + Math.sin(e.t * 1.6 + e.seed) * 8;
  if (e.drop.length && e.dirx * (e.x - e.drop[0]) > 0) { trPara(e.drop.shift()); Snd.play('whoosh'); }
  if (e.dirx * (e.x - trCx()) > VW / 2 + 220) e.dead = true;
}
function trHeliDraw(g, e) { g.save(); g.translate(e.x, e.y - 34); g.rotate((e.rot || 0) * e.dirx + (e.hit > 0 ? .03 : 0)); drawHeli(g, vsHeli('#4b5a3c', 'MARINE Z'), e.t, e.dirx > 0); g.restore(); if (e.hp < e.mhp * .5 && Math.random() < .5) puff(Soft.smoke, e.x, e.y - 50, { size: 22, grow: 70, life: .8, a: .55, vy: -30 }); }
function trHeliDie(e, o) { // no revienta en el aire: cae dando vueltas y arrasa donde aterriza
  if (e.down) return; e.dead = false; e.down = true; e.vy = 40; e.hp = 1e9; e.noAim = true; explode(e.x, e.y - 30, 40, 0); goreAt(castSet('marine'), e.x, e.y - 20, { power: 1.4 });
}

function trSuv(side) { // blindado: aparca, grita por el megáfono y suelta corredores
  const s = vsCar('suv', '#0d0d10'), dir = side === 'L' ? 1 : -1;
  return mkEnt({ kind: 'suv', x: side === 'L' ? G.cam - 150 : G.cam + VW + 150, w: s.L - 14, h: s.H, hp: 24, pts: 800, metal: true, heavy: true, noTouch: true, spr: s, dirx: dir, st: 'in', stop: trCx() - dir * rnd(300, 350), cd: 1.6, n: 2, ucd: .8, wr: 0, shw: 3.6, far: 400, set: castSet('marine'), upd: trSuvUpd, draw: trSuvDraw, die: (e, o) => { wreck(e, { R: 120, dmg: 8, n: 10 }); goreAt(e.set, e.x, e.y - 40, { power: 1.4 }); } });
}
function trSuvUpd(e, dt) {
  if (e.st === 'in') { const v = Math.min(240, Math.abs(e.stop - e.x) * 2 + 30); e.x += e.dirx * v * dt; e.wr += e.dirx * v * dt / 17; if (e.dirx * (e.x - e.stop) >= 0) { e.st = 'park'; Snd.play('skid'); } return; }
  if (e.n > 0 && (e.ucd -= dt) <= 0) { e.n--; e.ucd = .7; const z = trWalker('r', null, { x: e.x - e.dirx * (e.spr.L / 2 + 10) }); z.stag = .3; Snd.play('door'); }
  if ((e.cd -= dt) <= 0 && !P.dead) { e.cd = rnd(2.4, 3.2); e.atk = 1; e.adur = .5; eshots.push({ kind: 'bla', txt: pick(LEVELS[G.li].shout), col: '#ffe08a', x: e.x + e.dirx * 30, y: e.y - 112, ty: P.y - 74, vx: e.dirx * 310 * DF().shot, vy: 0, g: 0, r: 15, life: 4 }); Snd.play('bla'); if (!TR.seen.duck) { TR.seen.duck = 1; G.hint = { txt: 'Los gritos y los cohetes que no derribes se esquivan con CUERPO A TIERRA', t: 6 }; } }
}
function trSuvDraw(g, e) {
  const s = e.spr, Z = e.set, D = ZD, k = e.atk > 0 ? 1 : 0;
  g.save(); g.translate(e.x, e.y + (e.hit > 0 ? 1 : 0)); g.scale(e.dirx, 1);
  g.save(); g.translate(-10, -s.H + 6); g.save(); g.rotate(-.05 - k * .1); g.drawImage(Z.torso.c, -Z.torso.px, -Z.torso.py + 22, Z.torso.w, Z.torso.h); g.restore(); g.save(); g.translate(D.neck[0] + 3, D.neck[1] + 22); g.scale(D.hs, D.hs); g.drawImage(Z.head.c, -Z.head.px, -Z.head.py, Z.head.w, Z.head.h); g.restore(); limb(g, Z.uarm, 0, -20, 1.2); limb(g, Z.farm, 18, -14, 2.5); const m = Props.megaphone; g.drawImage(m.c, 26, -32 - m.h / 2, m.w, m.h); g.restore();
  drawCar(g, s, e.wr, 0);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6; g.drawImage(Soft.glow.c, s.L / 2 - 20, -70, 80, 60); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.restore();
  if (e.hp < e.mhp * .4 && Math.random() < .4) puff(Soft.smoke, e.x + rnd(-40, 40), e.y - s.H, { size: 22, grow: 70, life: .8, a: .5, vy: -60 });
}

/* cohete Congreve, misil del jefe o grito flotante: van al nido en parábola y se pueden derribar */
function trRocket(side, kind = 'cohete', from) {
  const sx = from ? from.x : side === 'L' ? G.cam - 40 : G.cam + VW + 40, sy = from ? from.y : rnd(150, 250), bla = kind === 'bla';
  if (!TR.seen.rk) { TR.seen.rk = 1; G.hint = { txt: 'COHETES: derríbalos en el aire o échate CUERPO A TIERRA cuando lleguen', t: 6 }; }
  if (!from) Snd.play('rocket');
  return mkEnt({ kind, x: sx, y: sy, sx, sy, T: (bla ? 5 : kind === 'misil' ? 2.8 : 3.4) / Math.sqrt(DF().shot), u: 0, w: bla ? 46 : 30, h: bla ? 40 : 30, hp: bla ? 1.2 : 1.05, pts: 150, noTouch: true, fly: true, shadow: false, noDrop: true, metal: !bla, arc: kind === 'cohete' ? rnd(110, 190) : rnd(10, 70), txt: bla ? LEVELS[G.li].proj : '', upd: trRocketUpd, draw: trRocketDraw, die: (e, o) => { explode(e.x, e.y - e.h / 2, 64, 4); floatText(e.x, e.y - 40, 'DERRIBADO', '#ffe08a', 14); } });
}
function trRocketUpd(e, dt) {
  e.u += dt / e.T; const u = e.u, tx = trCx(), ty = GROUND - 78, px = e.x, py = e.y;
  e.x = lerp(e.sx, tx, u); e.y = lerp(e.sy, ty, u) - e.arc * 4 * u * (1 - u) + (e.kind === 'misil' ? Math.sin(e.t * 9 + e.seed) * 22 * (1 - u) : 0) + e.h / 2;
  e.ang = Math.atan2(e.y - py, e.x - px);
  if (e.kind !== 'bla' && Math.random() < dt * 60) puff(Soft.smoke, e.x, e.y - e.h / 2, { size: 12, grow: 40, life: .5, a: .5 });
  if (u >= 1) { e.dead = true; hurt(e.sx); puff(Soft.glow, tx, ty, { size: 150, grow: 0, life: .1, add: true }); for (let i = 0; i < 6; i++) puff(Soft.fire, tx + rnd(-24, 24), ty + rnd(-24, 10), { size: rnd(30, 56), grow: 90, life: rnd(.2, .45), add: true, vy: -60 }); sparks(tx, ty, 12, 420); shake(8); Snd.play('boom'); }
}
function trRocketDraw(g, e) {
  const cy = e.y - e.h / 2;
  if (e.kind === 'bla') { // el grito hecho bocadillo
    const z = 1 + .08 * Math.sin(e.t * 9);
    g.save(); g.translate(e.x, cy); g.scale(z, z); g.fillStyle = '#f2ecdd'; g.strokeStyle = '#1a0606'; g.lineWidth = 2.5; rr(g, -26, -17, 52, 32, 12); g.fill(); g.stroke(); poly(g, [-6, 14, 6, 14, 0, 26]); g.fill();
    g.fillStyle = '#b3121d'; g.font = 'bold 15px ' + FONT; g.textAlign = 'center'; g.fillText(e.txt, 0, 4); g.restore(); return;
  }
  g.save(); g.translate(e.x, cy); g.rotate(e.ang || 0);
  if (e.kind === 'cohete') { g.strokeStyle = '#6b4a26'; g.lineWidth = 2; g.beginPath(); g.moveTo(-34, 3); g.lineTo(6, 3); g.stroke(); g.fillStyle = hgrad(g, -10, 16, [[0, '#2a2c31'], [1, '#8d939b']]); rr(g, -10, -5, 24, 9, 3); g.fill(); g.fillStyle = '#b3121d'; poly(g, [14, -5, 22, -.5, 14, 4]); g.fill(); }
  else { const m = Props.missile; g.drawImage(m.c, -m.w * .8, -m.h * .8, m.w * 1.6, m.h * 1.6); }
  g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.fire.c, -44, -12, 36, 24); g.globalCompositeOperation = 'source-over';
  g.restore();
  // aviso: rombo rojo si va a dar en el nido
  if (e.u > .55 && Math.floor(e.t * 10) % 2) { g.strokeStyle = 'rgba(255,60,40,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, cy, 22, 0, TAU); g.stroke(); }
}

function trCrate(gift, x) { // caja de suministros en paracaídas: se abre a tiros
  return mkEnt({ kind: 'crate', x, y: 30, w: 46, h: 46, hp: .9 / hpK(), prop: true, noTouch: true, fly: true, shadow: false, noDrop: true, metal: true, gift, life: 9, upd: (e, dt) => { if (e.y < GROUND) e.y = Math.min(GROUND, e.y + 64 * dt); else if ((e.life -= dt) <= 0) e.dead = true; }, draw: trCrateDraw, die: trCrateDie });
}
function trCrateDraw(g, e) {
  const air = e.y < GROUND, cy = e.y - 23;
  g.save(); g.translate(e.x, cy); if (air) { g.rotate(Math.sin(e.t * 1.5) * .07);
    g.strokeStyle = 'rgba(230,230,220,.6)'; g.lineWidth = .8; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(k * 18, -22); g.lineTo(k * 40, -76); } g.stroke();
    g.fillStyle = vgrad(g, -116, -76, [[0, '#e8e2d0'], [1, '#b3121d']]); g.beginPath(); g.moveTo(-44, -76); g.bezierCurveTo(-42, -124, 42, -124, 44, -76); g.quadraticCurveTo(22, -84, 0, -76); g.quadraticCurveTo(-22, -84, -44, -76); g.fill(); edge(g, .5); }
  else if (e.life < 3 && Math.floor(e.t * 8) % 2) g.globalAlpha = .4;
  g.fillStyle = hgrad(g, -23, 23, [[0, '#4a3a22'], [.5, '#8a6a3a'], [1, '#3a2a16']]); rr(g, -23, -23, 46, 46, 3); g.fill(); edge(g, .6);
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.strokeRect(-17, -17, 34, 34); g.beginPath(); g.moveTo(-17, -17); g.lineTo(17, 17); g.stroke();
  const ic = e.gift === 'life' ? Props.heart : e.gift === 'ammo' ? Props.ammo : WEAPONS[e.gift].spr, k = Math.min(30 / ic.w, 22 / ic.h);
  g.fillStyle = '#f2d21b'; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.fill(); g.drawImage(ic.c, -ic.w * k / 2, -ic.h * k / 2, ic.w * k, ic.h * k);
  g.restore();
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = .3 + .2 * Math.sin(e.t * 6); g.drawImage(Soft.glow.c, e.x - 50, cy - 50, 100, 100); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function trCrateDie(e) {
  const p = P; sparks(e.x, e.y - 23, 14, 320, '242,210,27');
  if (e.gift === 'life') { p.lives = Math.min(9, p.lives + 1); floatText(e.x, e.y - 50, '+1 VIDA', '#ff8a8a', 20); Snd.play('pick'); }
  else if (e.gift === 'ammo') { let any = false; for (let w = 1; w < WEAPONS.length; w++) if (p.own[w]) { any = true; p.ammo[w] = Math.min(WEAPONS[w].max, p.ammo[w] + Math.ceil(WEAPONS[w].start * .8)); } TR.heat = 0; TR.hot = false; floatText(e.x, e.y - 50, any ? 'MUNICIÓN' : 'CAÑÓN FRÍO', '#f2d21b', 20); Snd.play('ammo'); }
  else giveWeapon(e.gift, e.x, e.y);
}

/* ---------- jefe: AIR FARCE ONE ---------- */
function trBoss() {
  const D = LEVELS[G.li];
  const e = mkEnt({ kind: 'airfarce', boss: D.boss, x: G.cam + VW + 300, y: 210, w: 300, h: 110, hp: D.bossHp, pts: 0, metal: true, heavy: true, noTouch: true, fly: true, shadow: false, far: 600, st: 'move', tx: 0, ty: 200, pi: 0, cd: 2.2, q: [], face: -1, set: bossSet(D.boss), cast: 0, upd: trBossUpd, draw: trBossDraw, die: trBossDie });
  e.maxhp = e.hp; G.boss = e; G.bossOn = true; e.tx = trCx() + VW * .28;
  G.banner = { txt: 'AIR FARCE ONE', sub: 'JEFE DE WASHINGTON · ' + D.bossName, t: 2.8 }; Snd.play('roar'); Snd.music(G.li, true);
}
function trBossUpd(e, dt) {
  if (e.dying) { e.y += 26 * dt; e.rot = (e.rot || 0) + dt * .25; return; }
  const cx = trCx(), rage = 1 - e.hp / e.maxhp;
  e.vx = approach(e.vx, clamp((e.tx - e.x) * 1.6, -250, 250), 420 * dt); e.x += e.vx * dt; e.y += (e.ty + Math.sin(e.t * 1.4) * 10 - e.y) * Math.min(1, dt * 2.2);
  if (Math.abs(e.x - cx) > 60) e.face = e.x > cx ? -1 : 1;
  for (const a of e.q) { if ((a.t -= dt) <= 0 && !a.done) { a.done = true; a.fn(); } } e.q = e.q.filter(a => !a.done);
  if (e.cast > 0) e.cast -= dt;
  if (e.aim > 0) { // ráfaga anunciada con láser: cuerpo a tierra justo cuando deja de parpadear
    e.aim -= dt; if (e.aim <= 0) { for (let k = 0; k < 5; k++) tracers.push({ x0: e.x + e.face * 150, y0: e.y - 30, x1: cx + rnd(-30, 30), y1: GROUND - rnd(40, 90), life: .14, max: .14, w: 2.4, col: '255,230,170' }); Snd.play('mg'); Snd.play('mg'); shake(7); sparks(cx, GROUND - 60, 14, 400); hurt(e.x); }
  }
  if ((e.cd -= dt) > 0 || e.q.length || e.aim > 0 || P.dead) return;
  const side = e.x > cx ? 1 : -1, PATS = ['misiles', 'paracas', 'strafe', 'bla', 'misiles', 'strafe', 'paracas', 'bla']; let pat = PATS[e.pi++ % PATS.length];
  if (pat === 'paracas' && enemies.filter(m => !m.dead && !m.upd).length > 5) pat = 'strafe';
  if (pat === 'misiles') { const n = 3 + (rage > .5 ? 1 : 0); e.tx = cx + side * VW * .3; e.ty = 170; e.cast = .6 + n * .45; for (let k = 0; k < n; k++) e.q.push({ t: .6 + k * .45, fn: () => { trRocket(null, 'misil', { x: e.x + e.face * 120, y: e.y - 10 }); Snd.play('rocket'); } }); }
  else if (pat === 'paracas') { const n = 3 + (rage > .5 ? 1 : 0); e.tx = cx - side * VW * .32; e.ty = 150; e.cast = 3.2; for (let k = 0; k < n; k++) e.q.push({ t: .5 + k * .7, fn: () => { trPara(clamp(e.x, cx - VW * .42, cx + VW * .42)); Snd.play('whoosh'); } }); }
  else if (pat === 'strafe') { e.tx = cx + side * VW * .26; e.ty = 250; e.cast = 1.6; e.q.push({ t: .7, fn: () => { e.aim = .95; Snd.play('beep'); } }); }
  else if (pat === 'bla') { const n = 4 + (rage > .5 ? 2 : 0); e.tx = cx + side * VW * .2; e.ty = 180; e.cast = .5 + n * .5; Snd.play('roar'); floatText(e.x, e.y - 130, pick(LEVELS[G.li].shout), '#ff9a8a', 24); for (let k = 0; k < n; k++) e.q.push({ t: .5 + k * .5, fn: () => { trRocket(null, 'bla', { x: e.x + e.face * 60, y: e.y - 40 }); Snd.play('bla'); } }); }
  e.cd = lerp(2.6, 1.5, rage) + Math.max(0, e.cast);
}
function trBossDraw(g, e) {
  const Z = e.set, D = ZD, cast = e.cast > 0, cx = trCx();
  if (e.aim > 0 && (e.aim > .3 ? Math.floor(e.aim * 14) % 2 : 1)) { g.strokeStyle = e.aim > .3 ? 'rgba(255,50,40,.55)' : 'rgba(255,90,70,.95)'; g.lineWidth = e.aim > .3 ? 2 : 4; g.beginPath(); g.moveTo(e.x + e.face * 150, e.y - 30); g.lineTo(cx, GROUND - 70); g.stroke(); }
  g.save(); g.translate(e.x, e.y - 50); g.rotate((e.vx || 0) * .0005 + (e.rot || 0) + (e.hit > 0 ? .012 : 0)); g.scale(1.5, 1.5);
  drawHeli(g, vsHeli('#e9e6dc', 'AIR FARCE ONE'), e.t, e.face > 0);
  g.save(); if (e.face > 0) g.scale(-1, 1); g.fillStyle = '#1d2f6f'; g.fillRect(-76, 10, 130, 5); g.fillStyle = '#b3121d'; g.fillRect(-76, 15, 126, 2.4);                      // librea
  g.save(); g.translate(2, 22); g.scale(-.62, .62); const lean = cast ? -.1 : .12, af = cast ? 2.6 : 1.3;                                                                       // el Filibuster en el portón
  g.save(); g.rotate(lean); g.drawImage(Z.torso.c, -Z.torso.px, -Z.torso.py, Z.torso.w, Z.torso.h); g.restore();
  g.save(); g.translate(D.neck[0], D.neck[1]); g.rotate(cast ? -.25 : .05); g.scale(D.hs, D.hs); g.drawImage(Z.head.c, -Z.head.px, -Z.head.py, Z.head.w, Z.head.h); g.restore();
  limb(g, Z.uarm, D.sh[0], D.sh[1], af); limb(g, Z.farm, D.sh[0] + D.UA * Math.sin(af), D.sh[1] + D.UA * Math.cos(af), af + .5);
  g.restore(); g.restore();
  g.restore();
  if (e.hp < e.maxhp * .5 && Math.random() < .6) puff(Soft.smoke, e.x + rnd(-60, 60), e.y - 70, { size: 26, grow: 80, life: .9, a: .55, vy: -40 });
}
function trBossDie(e, o) { if (o.last) { wreck(e, { R: 190, dmg: 0, n: 20, wheels: 0 }); for (let i = 0; i < 4; i++) explode(e.x + rnd(-110, 110), e.y - rnd(0, 90), 70, 0); goreAt(e.set, e.x, e.y - 40, { power: 2, sc: 1.4 }); } }

/* ---------- el modo ---------- */
MODES.torreta = {
  ownBoss: true, noShadow: true,
  labels: { jump: 'A TIERRA', fire: 'DISPARAR', swap: 'ARMA' },
  hintT: 'Joystick: gira el cañón · DISPARAR a ráfagas (se recalienta) · A TIERRA esquiva gritos y cohetes',
  hintK: '← → girar el cañón · J disparar a ráfagas (se recalienta) · Espacio: cuerpo a tierra · K arma',

  gen(i, D) { return { len: 3700, seed: D.seed, pits: [], obst: [], spawns: [], picks: [], movers: [] }; },

  start(L, cp, D, i) {
    misSprites();
    Object.assign(TR, { ang: PI / 2, heat: 0, hot: false, duck: 0, dcd: 0, wave: cp ? cp.wave : 0, st: 'pause', t: cp ? 2 : 3.2, q: [], bossT: 0, mis: { st: cp ? cp.mis : 'wait', n: 0, burnt: false }, gifts: weaponPlan(i, G.lvOwn, [0, 1, 2, 3, 4]).sort((a, b) => a.x - b.x).map(c => c.wi).filter(w => !P.own[w]) });
    G.cam = World.len - VW; const p = P; p.x = p.safeX = trCx(); p.y = GROUND - 30; p.face = 1; p.wi = 0; p.h = 96;
    if (!VS.nest) VS.nest = spr(132, 60, g => { g.translate(4, -(GROUND - 56)); drawObst(g, 'sandbags', World.T, RNG(5)); });
    G.fireK = 0;
  },

  wpn(wi) { TRW.spr = WEAPONS[0].spr; return wi === 0 ? TRW : null; },
  shield() { return TR.duck > 0; },
  onHurt() { shake(6); },

  pose(p) { // el arma sale del eje del cañón; el ángulo de pantalla es el contrario del de la torreta
    const c = Math.cos(TR.ang), s = Math.sin(TR.ang), k = p.recoil * .5;
    return { a: -TR.ang, gx: c * (30 - k), gy: -TR_PIV - s * (30 - k), mx: c * (88 - k), my: -TR_PIV - s * (88 - k) };
  },

  player(p, dt, live) {
    p.x = trCx(); p.y = GROUND - 30; p.vx = p.vy = 0; p.onGround = true; p.face = 1;
    // puntería: en táctil el dedo marca el ángulo; con teclado se gira a velocidad fija
    if (live) {
      if (Input.held) { const u = clamp(Input.raw / 1.45, -1, 1), tg = PI / 2 - u * (PI / 2 + .1); TR.ang += clamp(tg - TR.ang, -9 * dt, 9 * dt); }
      else if (Input.axis) TR.ang -= Input.axis * 2.5 * dt;
    }
    TR.ang = clamp(TR.ang, -.12, PI + .12);
    if (TR.duck > 0) TR.duck -= dt; if (TR.dcd > 0) TR.dcd -= dt;
    if (live && Input.jumpQ && TR.dcd <= 0) { TR.duck = .75; TR.dcd = 1.4; Snd.play('land'); }
    TR.heat = Math.max(0, TR.heat - (TR.hot ? .55 : TR.fired > 0 ? 0 : .5) * dt);
    if (TR.hot && TR.heat < .3) TR.hot = false; if (TR.fired > 0) TR.fired -= dt;
    p.pose = this.pose(p);
    if (!live || TR.duck > 0) { Snd.flameOn(false); return; }
    if (Input.swapQ) swapWeapon();
    const firing = Input.fire;
    if (p.wi !== 0) { if (firing && p.cd <= 0) { fireWeapon(); if (p.wi === 0) TR.heat = Math.min(TR.heat, .6); } Snd.flameOn(firing && WEAPONS[p.wi].id === 'quema'); if (firing && WEAPONS[p.wi].id === 'mocion') p.spin = 1; return; }
    Snd.flameOn(false);
    if (firing && !TR.hot && p.cd <= 0) { // Gatling: ayuda de puntería de unos pocos grados
      let a = TR.ang, bd = .075; const px = p.x, py = p.y - TR_PIV;
      for (const e of enemies) { if (e.dead || !e.active || e.dying || e.noAim) continue; const d = Math.atan2(py - (e.y - e.h * .5), e.x - px), da = Math.abs(Math.atan2(Math.sin(d - TR.ang), Math.cos(d - TR.ang))); if (da < bd) { bd = da; a = d; } }
      const c = Math.cos(a), s = Math.sin(a);
      hitscan(px + c * 30, py - s * 30, px + c * 88, py - s * 88, -a + rnd(-.018, .018), 1150, 1.15, { kb: 30, tr: .05, w: 1.5 });
      p.cd = .07; p.recoil = Math.min(8, p.recoil + 3); TR.fired = .12; TR.spin = 1; flashAt(px + c * 92, py - s * 92, .8); casing(Props.casing, px, py, c >= 0 ? 1 : -1); shake(1.6); Snd.play('mg');
      if ((TR.heat += .027) >= 1) { TR.hot = true; floatText(px, py - 70, '¡RECALENTADA!', '#ff6a5a', 18); Snd.play('zap'); G.hint = TR.seen.hot ? G.hint : { txt: 'La Gatling se recalienta: dispara a ráfagas o cambia de ARMA mientras enfría', t: 6 }; TR.seen.hot = 1; }
    }
  },

  camera() { G.cam = World.len - VW; },

  spawn(s) {
    const k = s[1], cx = trCx();
    if (k === 'heli') trHeli(s[2], s[3]);
    else if (k === 'suv') trSuv(s[2]);
    else if (k === 'rk') trRocket(s[2]);
    else if (k === 'mis') { if (TR.mis.st === 'wait') { TR.mis.st = 'on'; G.banner = { pre: 'WASHINGTON · 24 DE AGOSTO DE 1814', txt: 'ARDE WASHINGTON', sub: 'QUE NINGUNA ANTORCHA LLEGUE AL RETRATO DEL NIDO', t: 4, dur: 4 }; Snd.play('bugle'); } }
    else { const e = trWalker(k, s[2]); if (k === 't' && TR.mis.st !== 'on') { e.torch = false; } }
    void cx;
  },

  sim(dt, live) {
    const cx = trCx(), M = TR.mis;
    if (live) {
      TR.t -= dt;
      if (TR.st === 'pause' && TR.t <= 0) {
        if (TR.wave >= TR_WAVES.length) { TR.st = 'boss'; trBoss(); }
        else { TR.st = 'wave'; TR.wt = 0; { const k = TR.wave >= 4 ? 1.3 : 1; TR.q = TR_WAVES[TR.wave].map(s => { const c = s.slice(); c[0] *= k; return c; }); } G.banner = { txt: `OLEADA ${TR.wave + 1}`, sub: `DE ${TR_WAVES.length} · DEFIENDE EL NIDO`, t: 1.8, dur: 1.8 }; Snd.play('bugle'); }
      } else if (TR.st === 'wave') {
        TR.wt += dt; while (TR.q.length && TR.q[0][0] <= TR.wt) this.spawn(TR.q.shift());
        const left = enemies.some(e => !e.dead && e.kind !== 'crate');
        if (!TR.q.length && !left) { // oleada superada: suministros y respiro
          TR.wave++; TR.st = 'pause'; TR.t = 5.5; G.score += Math.round(300 * TR.wave * DF().score);
          if (TR.wave === 4 && M.st === 'on') { M.st = 'ok'; P.lives = Math.min(9, P.lives + 1); G.score += Math.round(1500 * DF().score); G.banner = { pre: 'EL RETRATO SE SALVA', txt: 'WASHINGTON RESISTE', sub: 'NINGUNA ANTORCHA HA LLEGADO · +1 VIDA', t: 3.2, dur: 3.2 }; Snd.play('clear'); }
          const gift = TR.gifts.length ? TR.gifts.shift() : 'ammo'; trCrate(gift, cx + (TR.wave % 2 ? -1 : 1) * rnd(170, 300));
          if (P.lives < 4 || (TR.wave % 2 === 0 && P.lives < 6)) trCrate('life', cx + (TR.wave % 2 ? 1 : -1) * rnd(170, 300));
          if (TR.wave === 3 || TR.wave === 6) setCp({ wave: TR.wave, k: TR.wave / 7, mis: M.st });
        }
      } else if (TR.st === 'boss' && G.boss && !G.boss.dying) { // el jefe llega con infantería de vez en cuando
        if ((TR.bossT += dt) > 10) { TR.bossT = 0; trWalker('c', 'L'); trWalker('c', 'R'); if (G.boss.hp < G.boss.maxhp * .4) trWalker('r', Math.random() < .5 ? 'L' : 'R'); if (P.lives < 3 || Math.random() < .4) trCrate(P.lives < 3 ? 'life' : 'ammo', cx + (Math.random() < .5 ? -1 : 1) * rnd(170, 300)); }
      }
    }
    // los de a pie llegan a los sacos y arañan
    for (const e of enemies) {
      if (e.dead || e.upd || e.fly || e.fling) continue;
      const d = e.x - cx, side = d < 0 ? -1 : 1; e.goal = cx + side * 84;
      if (Math.abs(d) < 116 && e.onGround && !P.dead) {
        e.claw = (e.claw === undefined ? .45 : e.claw) - dt;
        if (e.claw <= 0) { e.claw = 1.3; e.lunge = .3; Snd.play('slash'); hurt(e.x); if (e.torch && M.st === 'on') { M.st = 'fail'; M.burnt = true; G.banner = { pre: 'EL RETRATO HA ARDIDO', txt: 'WASHINGTON ARDE', sub: 'AGUANTA EL NIDO', t: 3, dur: 3 }; Snd.play('boom'); } }
      }
    }
    G.fireK = approach(G.fireK || 0, M.burnt ? .8 : M.st === 'on' ? .35 : 0, dt * .6);
    for (const k of picks) { k.fl = true; const dx = P.x - k.x, dy = (P.y - 50) - k.y, d = Math.hypot(dx, dy) || 1; k.x += dx / d * 380 * dt; k.y += dy / d * 380 * dt; }   // el botín vuela al nido
  },

  drawPlayer(g, p) {
    const H = Hero, D = HD, cx = p.x, by = GROUND, a = TR.ang, c = Math.cos(a), s = Math.sin(a), face = c >= 0 ? 1 : -1, duck = TR.duck > 0 ? Math.min(1, (.75 - TR.duck) * 12, TR.duck * 8) : 0, dead = p.dead ? Math.min(1, p.deadT * 2) : 0;
    // retrato de la misión, colgado tras el nido
    const M = TR.mis;
    if (M.st === 'on' || M.st === 'ok' || M.burnt) { const f = MS.frame; g.save(); g.translate(cx, by - 214); g.fillStyle = '#2a1c10'; g.fillRect(-2.5, 20, 5, 184); g.scale(1.5, 1.5); g.drawImage(f.c, -f.w / 2, -f.h / 2, f.w, f.h); g.restore(); if (M.burnt) { g.globalCompositeOperation = 'lighter'; const z = 60 + Math.sin(G.t * 17) * 10; g.drawImage(Soft.fire.c, cx - 34, by - 214 - z, 68, z + 40); g.globalCompositeOperation = 'source-over'; } }
    // tarima y parapeto trasero
    g.fillStyle = '#2a2c31'; g.fillRect(cx - 44, by - 32, 88, 32); g.fillStyle = '#1b1c1f'; g.fillRect(cx - 50, by - 34, 100, 5);
    // artillero
    g.save(); g.translate(cx - face * 16, by - 30 + duck * 40 + dead * 34); g.scale(face, 1); if (dead) g.rotate(-dead * .9);
    const hipY = -HD.L1 - HD.L2 - HD.FH + 14, lean = .18 + duck * .5, cl = Math.cos(lean), sl = Math.sin(lean), sx = D.sh[0] * cl - D.sh[1] * sl, sy = hipY + D.sh[0] * sl + D.sh[1] * cl, nx = D.neck[0] * cl - D.neck[1] * sl, ny = hipY + D.neck[0] * sl + D.neck[1] * cl;
    const hxw = 16 - face * c * 16, hy = -TR_PIV + s * 16 - duck * 40;   // empuñaduras, detrás del eje
    leg(g, H.thighB, H.shinB, -2, hipY, -.1, .2); leg(g, H.thigh, H.shin, 2, hipY, .25, .3);
    let r = ik2(sx + 3, sy + 1, hxw + 3, hy, D.UA, D.FA, -1); limb(g, H.uarmB, sx + 3, sy + 1, r[0]); limb(g, H.farmB, r[2], r[3], r[1]);
    g.save(); g.translate(0, hipY); g.rotate(lean); g.drawImage(H.torso.c, -H.torso.px, -H.torso.py, H.torso.w, H.torso.h); g.restore();
    g.save(); g.translate(nx, ny); g.rotate(lean * .5 - clamp(s, 0, 1) * .35); g.scale(D.hs, D.hs); g.drawImage(H.head.c, -H.head.px, -H.head.py, H.head.w, H.head.h); g.restore();
    r = ik2(sx, sy, hxw, hy + 4, D.UA, D.FA, -1); limb(g, H.uarm, sx, sy, r[0]); limb(g, H.farm, r[2], r[3], r[1]);
    g.restore();
    // cañón
    g.save(); g.translate(cx, by - 30 - TR_PIV); g.rotate(-a);
    if (p.wi === 0) {
      const k = p.recoil * .5, hot = clamp(TR.heat, 0, 1); TR.spin = Math.max(0, (TR.spin || 0) - .03);
      for (const off of [-7, 0, 7]) { g.fillStyle = vgrad(g, off - 3, off + 3, [[0, '#8d939b'], [.5, '#3c4046'], [1, '#17181b']]); g.fillRect(8 - k, off - 2.6, 80, 5.2); }
      if (hot > .3) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${Math.round(120 - 80 * hot)},20,${(hot - .3) * .9})`; g.fillRect(40 - k, -10, 50, 20); g.globalCompositeOperation = 'source-over'; }
      g.fillStyle = '#17181b'; g.fillRect(84 - k, -11, 6, 22); g.fillRect(40 - k, -10.5, 4, 21);
      g.fillStyle = vgrad(g, -16, 16, [[0, '#6a6f78'], [.5, '#33363c'], [1, '#141518']]); rr(g, -26, -15, 40, 30, 5); g.fill(); edge(g, .5);
      g.fillStyle = '#c9a233'; g.fillRect(-20, 15, 26, 9); g.fillStyle = '#17181b'; g.fillRect(-34, -4, 10, 8);
    } else { const W = WEAPONS[p.wi], sp = W.spr; g.fillStyle = '#33363c'; rr(g, -18, -9, 30, 18, 4); g.fill(); g.save(); g.translate(8, 2); g.scale(1.25, c < 0 ? -1.25 : 1.25); g.drawImage(sp.c, -sp.px - W.grip[0], -sp.py - W.grip[1], sp.w, sp.h); g.restore(); }
    g.restore();
    g.fillStyle = vgrad(g, by - 96, by - 60, [[0, '#4a4d54'], [1, '#17181b']]); poly(g, [cx - 9, by - 30, cx + 9, by - 30, cx + 5, by - 30 - TR_PIV, cx - 5, by - 30 - TR_PIV]); g.fill();   // afuste
    // sacos por delante, a los dos lados
    const n = VS.nest; g.drawImage(n.c, cx - 118, by - 56, 132, 60); g.save(); g.translate(cx, 0); g.scale(-1, 1); g.drawImage(n.c, -118, by - 56, 132, 60); g.restore();
    // línea de tiro
    if (!p.dead && TR.duck <= 0) { g.save(); g.setLineDash([5, 9]); g.strokeStyle = TR.hot ? 'rgba(255,90,70,.6)' : 'rgba(255,235,170,.5)'; g.lineWidth = 1.4; const px = cx + c * 96, py = by - 30 - TR_PIV - s * 96; g.beginPath(); g.moveTo(px, py); g.lineTo(px + c * 300, py - s * 300); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(px + c * 300, py - s * 300, 7, 0, TAU); g.stroke(); g.restore(); }
  },

  hud(g, dt) { // calor de la Gatling y cuerpo a tierra
    if (P.wi === 0) { const h = clamp(TR.heat, 0, 1); g.fillStyle = 'rgba(8,5,5,.6)'; g.fillRect(96, 88, 150, 5); g.fillStyle = TR.hot ? (Math.floor(G.t * 8) % 2 ? '#ff5a4a' : '#8a1a12') : h > .7 ? '#ff8a3a' : '#f2d21b'; g.fillRect(96, 88, 150 * h, 5); }
    const k = clamp(1 - TR.dcd / 1.4, 0, 1); g.textAlign = 'left'; g.font = '11px ' + FONT; g.fillStyle = k >= 1 ? '#8affa0' : '#b5aa96'; g.fillText(TR.duck > 0 ? 'CUERPO A TIERRA' : k >= 1 ? 'A TIERRA: LISTO' : 'A TIERRA…', 22, 122); g.fillStyle = 'rgba(8,5,5,.6)'; g.fillRect(116, 115, 70, 4); g.fillStyle = k >= 1 ? '#8affa0' : '#b5aa96'; g.fillRect(116, 115, 70 * k, 4);
  },

  progress() { return (TR.wave + (TR.st === 'wave' ? clamp(TR.wt / 22, 0, .9) : 0)) / 7; },
  label() { const M = TR.mis; return TR.st === 'boss' ? '' : TR.st === 'pause' ? (TR.wave >= TR_WAVES.length ? 'ALGO GRANDE SE ACERCA…' : TR.wave ? `SUMINISTROS · OLEADA ${TR.wave + 1} EN ${Math.max(1, Math.ceil(TR.t))}` : 'PREPÁRATE') : `OLEADA ${TR.wave + 1}/${TR_WAVES.length}` + (M.st === 'on' ? ' · PROTEGE EL RETRATO' : ''); }
};
