'use strict';
/* LEGISLATURA Z · París: persecución en moto por los muelles del Sena.
   La cámara avanza sola; el joystick frena y acelera dentro de la pantalla. Se salta por encima de barricadas,
   socavones y coches; se dispara a motoristas, coches oficiales, furgones y helicópteros. Jefe: la limusina presidencial. */

const MT = { speed: 0, obs: [], evi: 0, strafe: null, mis: null, boss: null };
const MOTO = { V: 540, GM: 1300, VJ: 620, VR: 790 };

/* ---------- enemigos sobre ruedas ---------- */
function mtRel(e, tgt, dt, vmax = 260, acc = 600) { e.rv = approach(e.rv || 0, clamp((tgt - e.rx) * 2.2, -vmax, vmax), acc * dt); e.rx += (e.rv + e.kx) * dt; e.kx = approach(e.kx, 0, 500 * dt); e.x = G.cam + e.rx; }
const mtPrx = () => P.x - G.cam;

function mtMotard(side, gun) {
  const e = mkEnt({ kind: 'motard', rx: side === 'L' ? -90 : VW + 90, w: 62, h: 104, tw: 30, hp: gun ? 2.6 : 3.4, pts: gun ? 250 : 200, set: castSet('gendarme'), gun: !!gun, st: 'ride', slot: side === 'L' ? rnd(-170, -120) : rnd(150, 220), cd: rnd(1, 1.8), wr: 0, wind: 0, far: 300, shw: 1.5, upd: mtMotardUpd, draw: mtMotardDraw, die: mtMotardDie });
  e.x = G.cam + e.rx; return e;
}
function mtMotardUpd(e, dt) {
  e.wr += MT.speed * dt / 19; const prx = mtPrx(), dx = e.rx - prx;
  if (e.gun) { // megáfono: se planta delante y suelta ráfagas rasantes
    mtRel(e, VW * .8 + Math.sin(e.t * .7 + e.seed) * 46, dt);
    if ((e.cd -= dt) <= 0 && e.rx < VW - 30 && !P.dead) { e.cd = rnd(2.3, 3.2); e.atk = 1; e.adur = .5; eshots.push({ kind: 'bla', txt: 'NON !', col: '#9fd8ff', d: -1, x: e.x - 34, y: e.y - 78, ty: GROUND - 24, vx: MT.speed - 330 * DF().shot, vy: 0, g: 0, r: 15, life: 5 }); Snd.play('bla'); }
    return;
  }
  if (e.st === 'ride') {
    mtRel(e, prx + e.slot, dt, 280);
    if ((e.cd -= dt) <= 0 && Math.abs(dx) < 240 && !P.dead) { e.st = 'wind'; e.wind = .55; if (onScreen(e)) Snd.play('groan', 1.4); }
  } else if (e.st === 'wind') { // levanta la porra y se pega
    mtRel(e, prx + Math.sign(e.slot) * 66, dt, 330, 900);
    if ((e.wind -= dt) <= 0) { e.st = 'swing'; e.sw = .24; Snd.play('slash'); if (Math.abs(e.rx - prx) < 98 && P.y > e.y - 62) hurt(e.x); }
  } else if (e.st === 'swing') { mtRel(e, prx + Math.sign(e.slot) * 66, dt, 200); if ((e.sw -= dt) <= 0) { e.st = 'back'; e.bt = rnd(1.1, 1.7); } }
  else { mtRel(e, prx + e.slot * 1.7, dt, 240); if ((e.bt -= dt) <= 0) { e.st = 'ride'; e.cd = rnd(.5, 1.2); } }
}
function mtMotardDraw(g, e) {
  const Z = e.set, D = ZD, bob = Math.sin(e.t * 30 + e.seed) * .8, hit = e.hit > 0 ? e.hit / .18 : 0;
  g.save(); g.translate(e.x, e.y); g.rotate(-hit * .12);
  drawBike(g, vsBike('#1a274a', true), e.wr, bob);
  g.translate(-8, bob); if (e.gun) g.scale(-1, 1);
  let af = 1.75, ef = 2.2, lean = e.gun ? .1 : .42;
  if (e.gun) { af = 1.1; ef = 2.5; }
  else if (e.st === 'wind') { af = 2.9; ef = 3.3; lean = .2; }
  else if (e.st === 'swing') { af = 1.2; ef = 1.5; lean = .6; }
  const q = drawSeated(g, Z, D, { hipY: -50, lean, t1: 1.25, k1: 1.9, hat: 'kepi', hd: e.gun ? 0 : -.2 + hit * .4 });
  limb(g, Z.uarm, q[0], q[1], af); const hx = q[0] + D.UA * Math.sin(af), hy = q[1] + D.UA * Math.cos(af); limb(g, Z.farm, hx, hy, ef);
  const fx = hx + D.FA * Math.sin(ef), fy = hy + D.FA * Math.cos(ef);
  if (e.gun) { const m = Props.megaphone; g.save(); g.translate(fx, fy); g.rotate(-.08); g.drawImage(m.c, -4, -m.h / 2 - 2, m.w, m.h); g.restore(); }
  else if (e.st !== 'ride' || true) { g.save(); g.translate(fx, fy); g.rotate(-ef + PI + .2); g.fillStyle = '#0c0c0e'; rr(g, -2.2, -4, 4.4, 40, 2); g.fill(); g.fillStyle = '#e8eaee'; g.fillRect(-2.2, 24, 4.4, 5); g.restore(); }
  g.restore();
}
function mtMotardDie(e, o) { goreAt(e.set, e.x, e.y - 14, o); wreck(e, { R: 56, dmg: 3, n: 5, wr: 19, vx: -260 }); }

function mtCar(kind, o = {}) {
  const s = vsCar(kind, kind === 'van' ? '#1b3270' : '#0f0f13');
  const e = mkEnt(Object.assign({ kind, rx: VW + 200, w: s.L - 12, h: s.H, tw: s.L / 2 - 10, hp: kind === 'van' ? 22 : 15, pts: kind === 'van' ? 700 : 500, metal: true, heavy: true, spr: s, st: 'in', slot: VW - s.L / 2 - 36, cd: rnd(1.4, 2.2), bcd: rnd(5, 7), wr: 0, far: 400, shw: s.L / 62, set: castSet('chofer'), upd: mtCarUpd, draw: mtCarDraw, die: mtCarDie, life: o.life || 0 }, o));
  e.x = G.cam + e.rx; return e;
}
function mtThrow(x, y, trx, T, o = {}) { // parábola hacia un punto de la pantalla (que avanza con la cámara)
  const gr = 900, s = Object.assign({ kind: 'sobre', big: true, x, y, vx: (G.cam + trx - x) / T + MT.speed, vy: (GROUND - 28 - y - .5 * gr * T * T) / T, g: gr, r: 12, rot: 0, vr: -9, life: 4 }, o);
  eshots.push(s); Snd.play('throw'); return s;
}
function mtCarUpd(e, dt) {
  e.wr += MT.speed * dt / 17; const prx = mtPrx(), boss = !!e.boss;
  if (e.st === 'dead') { e.rx -= 30 * dt; e.x = G.cam + e.rx; return; }
  if (boss && !(e.lane > .15) && !P.dead && P.inv <= 0 && Math.abs(P.x - e.x) < e.spr.L / 2 + 26 && P.y > e.y - 66) { if (!P.onGround && P.vy > 150 && P.y < e.y - 40) { P.vy = -520; damage(e, 6, e.x, e.y - 70, 1, { power: .8 }); Snd.play('bonk'); } else hurt(e.x); }   // la carrocería (el presidente asoma por arriba)
  if (e.life && (e.life -= dt) <= 0 && e.st === 'slot') e.st = 'leave';
  if (e.st === 'in' || e.st === 'slot') {
    mtRel(e, e.slot + Math.sin(e.t * .6 + e.seed) * 14, dt, 320, 500); if (e.st === 'in' && Math.abs(e.rx - e.slot) < 40) { e.st = 'slot'; if (boss) e.cd = 1.2; }
    if (e.far2 && e.rx > prx + e.spr.L / 2 + 90) e.far2 = false;                              // ya ha adelantado: vuelve al carril
    e.lane = approach(e.lane || 0, e.far2 ? 1 : 0, dt * 3); if (!boss) e.noTouch = e.lane > .15;
    if (e.st !== 'slot' || P.dead) return;
    if (boss) { mtBossBrain(e, dt); return; }
    if (MT.boss) return;
    if (e.kind === 'van') { // furgón: abre el portón y suelta bidones rodando
      if ((e.cd -= dt) <= 0) { e.n = (e.n || 0) + 1; e.cd = e.n % 3 ? .62 : 3.4; e.door = .5; MT.obs.push({ kind: 'bidon', x: e.x - e.spr.L / 2 - 30, w: 50, h: 36, vx: MT.speed - rnd(240, 300), rot: 0, boom: true }); Snd.play('door'); }
      return;
    }
    if ((e.cd -= dt) <= 0) { e.cd = rnd(1.5, 2.2); e.atk = 1; e.adur = .4; mtThrow(e.x - 30, e.y - 66, clamp(prx + (P.rv || 0) * .5, 70, VW * .6), 1); }
    if ((e.bcd -= dt) <= 0) { e.st = 'warn'; e.wt = .75; Snd.play('skid'); if (!G.seen.ram) { G.seen.ram = 1; G.hint = { txt: '¡FRENAZO! Luces rojas: salta por encima del coche', t: 5 }; } }
  } else if (e.st === 'warn') { mtRel(e, e.slot, dt, 100); if ((e.wt -= dt) <= 0) { e.st = 'ram'; e.rt = 1.5; } }
  else if (e.st === 'ram') { // frena en seco y se echa encima
    e.rv = approach(e.rv, -(boss ? 640 : 560), 1900 * dt); e.rx += e.rv * dt; e.x = G.cam + e.rx;
    if (Math.random() < dt * 40) puff(Soft.smoke, e.x + rnd(-60, 60), GROUND - 4, { size: 20, grow: 60, life: .5, a: .5, vx: 200, vy: -20 });
    if ((e.rt -= dt) <= 0 || e.rx < -e.spr.L) { e.st = 'in'; e.far2 = e.rx < prx + 120; e.bcd = rnd(6, 8.5); if (boss) e.cd = 1.4; }   // adelanta por el carril de fuera, sin tocar
  } else if (e.st === 'leave') { e.rv = approach(e.rv, 420, 500 * dt); e.rx += e.rv * dt; e.x = G.cam + e.rx; if (e.rx > VW + 300) e.dead = true; }
}
function mtCarDraw(g, e) {
  const s = e.spr, bob = Math.sin(e.t * 24 + e.seed) * .7, hit = e.hit > 0 ? 1 : 0, hl = s.L / 2, warn = e.st === 'warn' || e.st === 'ram';
  const ln = e.lane || 0;
  g.save(); g.translate(e.x, e.y + hit - ln * 16); if (ln > 0) { g.scale(1 - .07 * ln, 1 - .07 * ln); g.globalAlpha = 1 - .25 * ln; }
  if (e.boss) mtPresident(g, e, bob);
  else if (e.kind !== 'van') { // el que tira los sobres, asomado a la ventanilla de atrás
    const Z = e.set, k = e.atk > 0 ? Math.sin((1 - e.atk) * PI) : 0;
    g.save(); g.translate(-hl + 78, -56 + bob); g.scale(-1, 1); g.save(); g.scale(ZD.hs, ZD.hs); g.drawImage(Z.head.c, -Z.head.px, -Z.head.py, Z.head.w, Z.head.h); g.restore(); limb(g, Z.uarm, 4, 6, 1.3 + k * 1.6); limb(g, Z.farm, 4 + 19 * Math.sin(1.3 + k * 1.6), 6 + 19 * Math.cos(1.3 + k * 1.6), 1.8 + k * 1.4); g.restore();
  }
  drawCar(g, s, e.wr, bob);
  if (e.kind === 'van' && e.door > 0) { e.door -= .016; g.fillStyle = '#05060a'; g.fillRect(-hl - 3, -s.H + 12, 8, s.H - 30); }
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = .7; g.drawImage(Soft.glow.c, hl - 20, -66 + bob, 80, 60); g.globalAlpha = .22; g.drawImage(Soft.glow.c, hl - 10, -50, 300, 70);
  g.globalAlpha = warn ? .75 + .25 * Math.sin(e.t * 40) : .35; const z = warn ? 120 : 40; g.drawImage(Soft.ember.c, -hl - z / 2, -37 - z / 2 + bob, z, z);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (e.burn > 0 || e.hp < e.mhp * .35) { if (Math.random() < .5) puff(Soft.smoke, e.x + rnd(-40, 60), e.y - s.H, { size: 22, grow: 70, life: .7, a: .55, vx: -260, vy: -50 }); }
  g.restore();
}
function mtCarDie(e, o) {
  if (!e.boss || o.last) { wreck(e, { R: e.boss ? 150 : 110, dmg: 6, n: e.boss ? 16 : 10, wheels: e.boss ? 4 : 2, vx: -200 }); goreAt(e.set, e.x - 20, e.y - 30, { power: 1.5 }); if (e.kind !== 'van') goreAt(e.set, e.x + 40, e.y - 30, { power: 1.2, dirx: -1 }); }
}

function mtHeli(life) {
  const e = mkEnt({ kind: 'helico', rx: VW + 220, y: 96, w: 170, h: 66, hp: 24, pts: 900, metal: true, heavy: true, noTouch: true, fly: true, shadow: false, st: 'hover', life: life || 14, cd: 2.2, far: 400, upd: mtHeliUpd, draw: mtHeliDraw, die: mtHeliDie });
  e.x = G.cam + e.rx; return e;
}
function mtHeliUpd(e, dt) {
  const prx = mtPrx();
  if (e.st === 'leave') { e.rx += 300 * dt; e.y -= 60 * dt; e.x = G.cam + e.rx; if (e.rx > VW + 320) e.dead = true; return; }
  mtRel(e, clamp(prx + 230 + Math.sin(e.t * .5 + e.seed) * 90, 210, VW - 130), dt, 200, 300); e.y = 204 + Math.sin(e.t * 1.7 + e.seed) * 12;
  if ((e.life -= dt) <= 0 && !MT.strafe) { e.st = 'leave'; return; }
  if ((e.cd -= dt) <= 0 && !MT.strafe && !P.dead) { // ráfaga que barre la calzada de delante atrás: se salta cuando llega
    e.cd = rnd(3.6, 4.6); const n = Math.ceil((VW - 60) / 104); MT.strafe = { src: e, t: 0, n, k: 0, x0: VW - 30, step: (VW - 60) / n };
    if (!G.seen.strafe) { G.seen.strafe = 1; G.hint = { txt: 'HELICÓPTERO: la ráfaga barre la calle. Salta cuando te alcance', t: 6 }; }
  }
}
function mtHeliDraw(g, e) {
  g.save(); g.translate(e.x, e.y - 34); g.rotate(-.06 + (e.rv || 0) * -.0004 + (e.hit > 0 ? .03 : 0));
  g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,240,190,.09)'; poly(g, [-62, 22, -62 - 190, GROUND - e.y + 60, -62 + 60, GROUND - e.y + 60]); g.fill(); g.globalCompositeOperation = 'source-over';   // foco
  drawHeli(g, vsHeli('#31457c', 'GENDARMERIE'), e.t);
  if (Math.floor(e.t * 2.5) % 2) { g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.ember.c, 118, -52, 40, 40); g.globalCompositeOperation = 'source-over'; }
  g.restore();
  if (e.hp < e.mhp * .4 && Math.random() < .5) puff(Soft.smoke, e.x + 20, e.y - 50, { size: 24, grow: 80, life: .8, a: .6, vx: -220, vy: -30 });
}
function mtHeliDie(e, o) { if (MT.strafe && MT.strafe.src === e) MT.strafe = null; wreck(e, { R: 130, dmg: 8, n: 12, wheels: 0, vx: -300 }); for (let i = 0; i < 3; i++) explode(e.x + rnd(-70, 70), e.y - rnd(0, 60), 60, 0); goreAt(castSet('gendarme'), e.x, e.y - 20, { power: 1.6 }); }

/* ---------- jefe: la limusina presidencial ---------- */
function mtBoss() {
  const D = LEVELS[G.li];
  const e = mtCar('limo', { boss: D.boss, hp: D.bossHp, pts: 0, noTouch: true, slot: VW - 190, pi: 0, q: [], set: bossSet(D.boss), cast: 0 });
  e.h = 118; e.maxhp = e.hp; G.boss = e; G.bossOn = true; MT.boss = e;
  G.banner = { txt: 'LA LIMUSINA PRESIDENCIAL', sub: 'JEFE DE PARÍS · ' + D.bossName, t: 2.8 }; Snd.play('roar'); Snd.music(G.li, true);
  return e;
}
function mtBossBrain(e, dt) {
  const rage = 1 - e.hp / e.maxhp, prx = mtPrx();
  for (const a of e.q) { if ((a.t -= dt) <= 0 && !a.done) { a.done = true; a.fn(); } } e.q = e.q.filter(a => !a.done);
  if (e.cast > 0) e.cast -= dt;
  if ((e.cd -= dt) > 0 || e.q.length) return;
  const PATS = ['decrets', 'mines', 'ram', 'escort', 'decrets', 'rafale', 'mines', 'ram']; let pat = PATS[e.pi++ % PATS.length];
  if (pat === 'escort' && enemies.filter(m => m.kind === 'motard' && !m.dead).length > 1) pat = 'decrets';
  if (pat === 'decrets') { const n = 3 + (rage > .5 ? 1 : 0); e.cast = .4 + n * .34; for (let k = 0; k < n; k++) e.q.push({ t: .35 + k * .34, fn: () => { e.atk = 1; e.adur = .3; mtThrow(e.x - 40, e.y - 150, clamp(mtPrx() + (k - 1) * 120 + (P.rv || 0) * .4, 60, VW * .6), 1.05, { kind: 'case' }); } }); }
  else if (pat === 'mines') { const n = 3 + (rage > .6 ? 1 : 0); e.cast = n * .42; for (let k = 0; k < n; k++) e.q.push({ t: .2 + k * .42, fn: () => { MT.obs.push({ kind: 'mina', x: e.x - 176, w: 30, h: 18, vx: MT.speed - 250, boom: true }); Snd.play('lid'); } }); }
  else if (pat === 'ram') { e.st = 'warn'; e.wt = .8; Snd.play('skid'); floatText(e.x - 60, e.y - 190, 'CIRCULEZ !', '#ff9a8a', 24); Snd.play('roar'); }
  else if (pat === 'escort') { e.cast = .8; Snd.play('roar'); e.q.push({ t: .4, fn: () => { mtMotard('L'); if (rage > .4) mtMotard('L', false).slot = -230; } }); }
  else if (pat === 'rafale') { const seq = rage > .5 ? ['low', 'high', 'low', 'low'] : ['low', 'high', 'low']; e.cast = .5 + seq.length * .5; seq.forEach((ln, k) => e.q.push({ t: .4 + k * .5, fn: () => { eshots.push({ kind: 'bla', txt: LEVELS[G.li].proj, col: '#ff9a8a', d: -1, x: e.x - 150, y: e.y - 60, ty: ln === 'low' ? GROUND - 24 : GROUND - 168, vx: MT.speed - 380 * DF().shot, vy: 0, g: 0, r: 16, life: 5 }); Snd.play('bla'); } })); }
  e.cd = lerp(2.4, 1.3, rage) + Math.max(0, e.cast);
}
function mtPresident(g, e, bob) { // asomado al techo, de pie
  const Z = e.set, D = ZD, k = e.atk > 0 ? Math.sin((1 - e.atk) * PI) : 0, cast = e.cast > 0 || e.st === 'warn';
  g.save(); g.translate(-34, -66 + bob); g.scale(-1.3, 1.3);
  const lean = cast ? -.08 : .1 + .03 * Math.sin(e.t * 2), cl = Math.cos(lean), sl = Math.sin(lean), sx = D.sh[0] * cl - D.sh[1] * sl, sy = D.sh[0] * sl + D.sh[1] * cl, nx = D.neck[0] * cl - D.neck[1] * sl, ny = D.neck[0] * sl + D.neck[1] * cl;
  const ab = cast ? 2.5 : 1, af = cast ? 2.7 - k * 1.4 : 1.2 + k * 1.3;
  limb(g, Z.uarmB, sx + 2, sy + 1, ab); limb(g, Z.farmB, sx + 2 + D.UA * Math.sin(ab), sy + 1 + D.UA * Math.cos(ab), ab + .4);
  g.save(); g.rotate(lean); g.drawImage(Z.torso.c, -Z.torso.px, -Z.torso.py, Z.torso.w, Z.torso.h); g.restore();
  g.save(); g.translate(nx, ny); g.rotate(lean * .4 + (cast ? -.25 : .05)); g.scale(D.hs, D.hs); g.drawImage(Z.head.c, -Z.head.px, -Z.head.py, Z.head.w, Z.head.h); g.restore();
  limb(g, Z.uarm, sx, sy, af); limb(g, Z.farm, sx + D.UA * Math.sin(af), sy + D.UA * Math.cos(af), af + .35);
  g.restore();
  e.mx = e.x - 60; e.my = e.y - 150;
}

/* ---------- obstáculos de la calzada ---------- */
function mtObsSprites() {
  if (VS.barr) return; hzSprites(); misSprites();
  VS.barr = spr(84, 52, g => { // barricada de obra
    g.fillStyle = '#2a2c31'; for (const x of [10, 70]) { poly(g, [x - 8, 52, x - 3, 52, x + 4, 8, x - 1, 8]); g.fill(); poly(g, [x + 8, 52, x + 3, 52, x - 4, 8, x + 1, 8]); g.fill(); }
    for (const y of [8, 28]) { g.save(); g.beginPath(); g.rect(2, y, 80, 13); g.clip(); g.fillStyle = '#ecebe6'; g.fillRect(2, y, 80, 13); g.fillStyle = '#c4161c'; for (let x = -10; x < 90; x += 22) poly(g, [x, y + 13, x + 11, y + 13, x + 19, y, x + 8, y]), g.fill(); g.restore(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.strokeRect(2, y, 80, 13); }
    g.fillStyle = '#ffb347'; g.beginPath(); g.arc(42, 5, 4.5, 0, TAU); g.fill(); tex(g, 0, 0, 84, 52, .8);
  });
  VS.ramp = spr(176, 72, g => { // rampa de tablones
    g.fillStyle = hgrad(g, 0, 176, [[0, '#6b4a26'], [1, '#3a2512']]); poly(g, [2, 72, 172, 72, 172, 4]); g.fill(); edge(g, .6);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2; for (let i = 1; i < 6; i++) { const x = 2 + i * 28; g.beginPath(); g.moveTo(x, 72); g.lineTo(x, 72 - (x - 2) * .4); g.stroke(); }
    g.strokeStyle = '#f2d21b'; g.lineWidth = 5; for (let i = 0; i < 3; i++) { const x = 52 + i * 40, y = 72 - (x - 2) * .4 - 4; g.beginPath(); g.moveTo(x - 9, y + 12); g.lineTo(x, y + 4); g.lineTo(x - 2, y + 17); g.stroke(); }
    g.fillStyle = '#17181b'; g.fillRect(166, 4, 8, 68); tex(g, 0, 0, 176, 72, 1);
  });
  VS.rubble = spr(80, 48, g => { const r = RNG(9); for (let i = 0; i < 9; i++) { g.fillStyle = r.p(['#55524c', '#6b665d', '#3d3a36']); g.save(); g.translate(8 + r() * 64, 26 + r() * 16); blob(g, r, 7, r.r(8, 15), .6); g.fill(); edge(g, .5); g.restore(); } tex(g, 0, 0, 80, 48, 1); });
  VS.cone = spr(320, 110, g => { g.fillStyle = hgrad(g, 0, 320, [[0, 'rgba(255,242,192,.26)'], [.5, 'rgba(255,242,192,.09)'], [1, 'rgba(255,242,192,0)']]); poly(g, [0, 50, 320, 0, 320, 110]); g.fill(); }, 1);
  VS.minaRd = spr(34, 22, g => { g.fillStyle = vgrad(g, 4, 22, [[0, '#5a5e66'], [1, '#17181b']]); g.beginPath(); g.ellipse(17, 15, 15, 7, 0, 0, TAU); g.fill(); edge(g, .6); g.fillStyle = '#2a2c31'; g.fillRect(14, 4, 6, 8); });
}
const MT_OBS = { barr: [78, 46], rubble: [72, 40], bidon: [50, 36], mina: [30, 18], rampa: [170, 66] };
function mtSmash(o) { // se rompe al chocar o al explotar
  if (o.boom) { o.gone = true; explode(o.x + o.w / 2, GROUND - o.h / 2, o.kind === 'mina' ? 80 : 100, 6); return; }
  o.gone = true; Snd.play('door'); sparks(o.x + o.w / 2, GROUND - 20, 8, 320, '230,200,160');
  for (let i = 0; i < 6; i++) gibs.push({ img: pick(vsScrap()), x: o.x + rnd(0, o.w), y: GROUND - rnd(10, o.h), vx: MT.speed * .5 + rnd(-200, 260), vy: rnd(-520, -200), rot: rnd(TAU), vr: rnd(-14, 14), sc: rnd(.7, 1.3), gy: GROUND + rnd(0, 30), bn: 0, small: true, life: 3 });
}

/* ---------- el modo ---------- */
MODES.moto = {
  scroll: true, ownBoss: true, shw: 1.7,
  hintT: 'Joystick: frena y acelera · SALTAR: barricadas, socavones y coches · Dispara a todo lo que lleve ruedas',
  hintK: '← → frenar y acelerar · Espacio: saltar barricadas, socavones y coches · J disparar · K arma',

  gen(i, D) {
    const V = MOTO.V, at = s => Math.round(s * V), L = { len: at(120) + V * 320, seed: D.seed, pits: [], obst: [], spawns: [], picks: [], movers: [], kinds: ['quay', 'quay', 'open', 'quay', 'fence'], noArena: true, obs: [], evs: [], wslots: [at(5.5), at(21), at(35), at(49), at(63)] };
    const ob = (kind, s, o) => L.obs.push(Object.assign({ kind, x: at(s), w: MT_OBS[kind][0], h: MT_OBS[kind][1] }, o));
    const gap = (s, w) => L.pits.push({ x: at(s), w }), ev = (s, k, a) => L.evs.push({ x: at(s) - VW, k, a });
    const pk = (kind, s, h) => L.picks.push({ kind, x: at(s), elev: h || 0, fl: true });
    const ramp = (s, w) => { ob('rampa', s); gap(s + (MT_OBS.rampa[0] + 30) / V, w); };
    ev(5, 'motard', 'L'); ob('barr', 8); ob('barr', 10.2); pk('ammo', 10.5, 120);
    ev(12.5, 'motard', 'L'); ev(13.3, 'motard', 'L'); gap(16.5, 250); ob('barr', 18.6); ob('barr', 19.5);
    ev(21.5, 'motard', 'G'); ev(23, 'motard', 'L');
    ramp(26.5, 430); pk('life', 27.25, 215);
    ev(30, 'berline'); ob('barr', 33.5); ob('barr', 36.4); pk('ammo', 38, 0);
    gap(40.5, 290); ob('barr', 42.2);
    ev(44, 'helico', 14); ob('barr', 47.5); ev(49, 'motard', 'L'); ob('barr', 51.5); gap(54.2, 260);
    pk('life', 58.2, 0); pk('ammo', 58.8, 0); ev(59.4, 'cp', .5);
    // misión: las cargas de los puentes (bajas: no saltes; medias: salta; alta: rampa)
    ev(60.4, 'mision'); const CH = [[63, 34], [65.2, 150], [67, 34], [69.75, 235], [72.2, 150], [74.4, 34]];
    L.charges = CH.map(c => ({ x: at(c[0]), hy: c[1] }));
    ob('barr', 64.1); ev(66, 'motard', 'L'); ramp(69, 400); ob('barr', 71.3); ev(72.5, 'motard', 'G'); ob('barr', 73.4);
    ev(76, 'misfin');
    ev(78.5, 'van'); ev(83, 'motard', 'G'); ev(90.5, 'vanout');
    gap(93, 300); ob('barr', 94.6); ramp(96.5, 430); pk('ammo', 97.3, 215);
    ev(99, 'berline'); ev(104, 'helico', 11); ob('barr', 106); ev(108, 'motard', 'L'); ev(109.5, 'berline');
    pk('life', 115.4, 0); pk('ammo', 116, 0); ev(116.6, 'cp', .96); ev(119.5, 'boss');
    L.bossX = at(119.5) - VW; L.pits.sort((a, b) => a.x - b.x); L.evs.sort((a, b) => a.x - b.x);
    return L;
  },

  start(L, cp, D, i) {
    mtObsSprites();
    Object.assign(MT, { L, speed: 200, obs: L.obs.map(o => Object.assign({}, o)), evi: 0, strafe: null, boss: null, van: null, mis: { st: 'wait', got: 0, n: L.charges.length, ch: L.charges.map(c => Object.assign({ st: 0 }, c)) }, lines: [] });
    const p = P; p.rx = 240; p.rv = 0; p.wr = 0; p.w = 60; p.h = 110;
    if (cp) { G.cam = cp.x; while (MT.evi < L.evs.length && L.evs[MT.evi].x <= cp.x) MT.evi++; MT.obs = MT.obs.filter(o => o.x > cp.x + VW); if (cp.mis) MT.mis.st = 'done'; }
    p.x = p.safeX = G.cam + p.rx; p.y = GROUND;
    for (const k of picks) k.lv = true;
    let j = 0;
    for (const c of weaponPlan(i, G.lvOwn, L.wslots)) if (!p.own[c.wi]) { const x = cp && c.x <= cp.x + VW ? cp.x + VW + 500 + 260 * j++ : c.x; dropPick('w', x, GROUND - 4, 0, c.wi); picks[picks.length - 1].lv = true; }
    G.fireK = 0;
  },

  roadY(x) { for (const o of MT.obs) if (o.kind === 'rampa' && !o.gone && x >= o.x && x <= o.x + o.w) return GROUND - o.h * (x - o.x) / o.w; return World.overPit(x) ? null : GROUND; },

  pose(p) { // sentado en la moto: el arma sale del hombro como a pie
    const D = HD, lean = .3 + (p.rv || 0) * .0005 - p.recoil * .006, hipY = -50, cl = Math.cos(lean), sl = Math.sin(lean);
    p.fs = approach(p.fs === undefined ? p.face : p.fs, p.face, .22);
    const sx = D.sh[0] * cl - D.sh[1] * sl, sy = hipY + D.sh[0] * sl + D.sh[1] * cl, nx = D.neck[0] * cl - D.neck[1] * sl, ny = hipY + D.neck[0] * sl + D.neck[1] * cl;
    const W = WEAPONS[p.wi], a = p.aim - p.recoil * .014, ca = Math.cos(a), sa = Math.sin(a), R = (x, y) => [x * ca - y * sa, x * sa + y * ca];
    const h = R(W.hold[0] - p.recoil, W.hold[1]), gx = sx + h[0], gy = sy + h[1], f = R(W.fore[0] - W.grip[0], W.fore[1] - W.grip[1]), m = R(W.muzzle[0] - W.grip[0], W.muzzle[1] - W.grip[1]);
    return { lean, hipY, sx, sy, nx, ny, a, gx, gy, fx: gx + f[0], fy: gy + f[1], mx: gx + m[0], my: gy + m[1] };
  },

  player(p, dt, live) {
    const ax = live ? Input.axis : 0, lim = MT.boss && MT.boss.st !== 'ram' && !MT.boss.dying ? Math.min(VW * .64, MT.boss.rx - MT.boss.spr.L / 2 - 46) : VW * .64;
    p.rv = approach(p.rv, ax * 330, (!p.onGround ? 320 : ax ? 1300 : 900) * dt);   // en el aire casi no se corrige
    p.rx = clamp(p.rx + (p.rv + p.kx) * dt, 78, Math.max(120, lim)); p.kx = approach(p.kx, 0, 900 * dt); if (p.rx <= 78 || p.rx >= lim) p.rv *= .5;
    p.x = G.cam + p.rx; p.vx = MT.speed + p.rv; p.wr += p.vx * dt / 19; if (p.wob > 0) p.wob -= dt;
    if (live && Input.jumpQ) p.jumpBuf = .16; else p.jumpBuf -= dt;
    const gy = this.roadY(p.x), py = p.y; p.landed = false;
    if (p.onGround) {
      p.coy = .1;
      if (gy === null) p.onGround = false;                                                    // socavón bajo las ruedas
      else if (gy > p.y + 6) { p.onGround = false; if (p.ramp) { p.vy = -MOTO.VR; p.coy = 0; Snd.play('whoosh'); shake(4); } }   // fin de la rampa: a volar
      else p.y = gy;
      p.ramp = gy !== null && gy < GROUND - 2;
    } else p.coy -= dt;
    if (p.jumpBuf > 0 && (p.onGround || p.coy > 0)) { p.vy = -MOTO.VJ; p.onGround = false; p.coy = 0; p.jumpBuf = 0; Snd.play('jump'); }
    if (!p.onGround) {
      p.vy = Math.min(1300, p.vy + MOTO.GM * dt); p.y += p.vy * dt;
      if (gy !== null && p.vy >= 0 && p.y >= gy && (py <= gy + 2 || p.y - gy < 46)) { p.y = gy; p.vy = 0; p.onGround = true; p.landed = true; p.sq = .16; Snd.play('land'); shake(3); for (let i = 0; i < 4; i++) puff(Soft.smoke, p.x + rnd(-40, 30), GROUND, { size: 16, grow: 50, life: .4, a: .4, vx: 120, vy: -10 }); }
      if (p.y > GROUND + 170) { p.y = GROUND - 230; p.vy = -120; p.inv = 0; hurt(p.x + 40); p.inv = 2; }   // al socavón: vuelve a la calzada más adelante
    }
    if (p.sq > 0) p.sq -= dt;
    if (p.onGround && Math.random() < dt * 26) puff(Soft.smoke, p.x - 62, p.y - 30, { size: 10, grow: 40, life: .35, a: .35, vx: 60, vy: -14 });
    // obstáculos
    for (const o of MT.obs) {
      if (o.gone || o.kind === 'rampa') continue;
      if (p.x + 34 > o.x && p.x - 34 < o.x + o.w && p.y > GROUND - o.h + 6) { if (p.inv <= 0) hurt(o.x + o.w); mtSmash(o); shake(8); }
    }
    const best = aimPlayer(p, dt, live); if (!best) p.face = 1;
    p.pose = this.pose(p); firePlayer(p, live);
    if (live) Snd.engine(true, clamp(.75 + p.vx / MOTO.V * .55 + (p.onGround ? 0 : .35), .6, 2));
  },
  onHurt(p, srcX) { p.kx = -150; p.wob = .5; },

  camera(dt, live) {
    const tgt = P.dead ? 0 : G.bossDie > 0 || G.clearT > 0 ? 260 : MT.boss ? MOTO.V * 1.06 : MOTO.V;
    MT.speed = approach(MT.speed, tgt, (P.dead ? 800 : 300) * dt); G.cam += MT.speed * dt;
    if (P.dead || !live) Snd.engine(false);
  },

  sim(dt, live) {
    const L = MT.L, M = MT.mis;
    // guion
    while (live && MT.evi < L.evs.length && L.evs[MT.evi].x <= G.cam) {
      const e = L.evs[MT.evi++];
      if (e.k === 'motard') mtMotard(e.a === 'G' ? 'R' : e.a, e.a === 'G');
      else if (e.k === 'berline') mtCar('berline', { life: 17 });
      else if (e.k === 'van') MT.van = mtCar('van');
      else if (e.k === 'vanout') { if (MT.van && !MT.van.dead) MT.van.life = .1; }
      else if (e.k === 'helico') mtHeli(e.a);
      else if (e.k === 'cp') { setCp({ x: G.cam, k: e.a, mis: M.st === 'done' }); dropPick('life', P.x + 260, GROUND - 180); }
      else if (e.k === 'mision') { M.st = 'on'; G.banner = { pre: 'PARÍS · AGOSTO DE 1944', txt: 'ESTA NOCHE ARDE PARÍS', sub: 'CORTA LAS CARGAS DE LOS PUENTES: BAJAS, EN SALTO Y CON RAMPA', t: 4.2, dur: 4.2 }; Snd.play('bugle'); }
      else if (e.k === 'misfin' && M.st === 'on') { M.st = 'done'; const all = M.got === M.n; G.banner = { pre: all ? 'ORDEN DESOBEDECIDA' : 'ALGUNOS PUENTES HAN VOLADO', txt: all ? 'PARÍS NO ARDE' : `${M.got} DE ${M.n} CARGAS`, sub: all ? 'LOS PUENTES SIGUEN EN PIE · +1 VIDA' : 'LA CIUDAD AGUANTA', t: 3.4, dur: 3.4 }; if (all) { P.lives = Math.min(9, P.lives + 1); G.score += Math.round(1500 * DF().score); } Snd.play(all ? 'clear' : 'pick'); }
      else if (e.k === 'boss') mtBoss();
    }
    G.fireK = approach(G.fireK || 0, M.st === 'on' ? .7 : MT.boss ? .25 : 0, dt * .7);
    // cargas de la misión
    if (M.st === 'on') for (const c of M.ch) {
      if (c.st) continue;
      if (Math.abs(c.x - P.x) < 46 && Math.abs((GROUND - c.hy) - (P.y - 46)) < 62) { c.st = 1; M.got++; G.score += Math.round(250 * DF().score); floatText(c.x, GROUND - c.hy - 40, `CARGA ${M.got}/${M.n}`, '#8affa0', 20); sparks(c.x, GROUND - c.hy, 12, 300, '140,255,160'); Snd.play('defuse'); }
      else if (c.x < G.cam - 30) { // se le ha pasado: revienta y caen cascotes más adelante
        c.st = 2; explode(G.cam - 20, GROUND - 80, 10, 0); floatText(P.x, P.y - 150, '¡CARGA PERDIDA!', '#ff6a5a', 20);
        for (let k = 0; k < 2; k++) MT.obs.push({ kind: 'rubble', x: G.cam + VW + 260 + k * 330, w: MT_OBS.rubble[0], h: MT_OBS.rubble[1], fire: true });
      }
    }
    // obstáculos que ruedan y limpieza
    for (const o of MT.obs) {
      if (o.vx) { o.x += o.vx * dt; o.rot = (o.rot || 0) - (MT.speed - o.vx) * dt / 22; }
      if (o.fuse !== undefined && (o.fuse -= dt) <= 0 && !o.gone) { o.gone = true; explode(o.x + o.w / 2, GROUND - o.h / 2, 90, 6); }
      if (o.x + o.w < G.cam - 120) o.gone = true;
    }
    if (MT.obs.some(o => o.gone)) MT.obs = MT.obs.filter(o => !o.gone);
    // ráfaga del helicóptero
    const S = MT.strafe;
    if (S) {
      S.t += dt; const hit = Math.floor((S.t - .95) / .11);
      while (S.k <= hit && S.k < S.n) {
        const rx = S.x0 - S.k * S.step - S.step / 2, x = G.cam + rx; S.k++;
        sparks(x, GROUND, 8, 380, '255,220,150'); puff(Soft.smoke, x, GROUND, { size: 26, grow: 90, life: .5, a: .55, vx: 160, vy: -40 }); Snd.play('mg'); shake(2.5);
        tracers.push({ x0: S.src.x - 60, y0: S.src.y - 14, x1: x, y1: GROUND, life: .09, max: .09, w: 2, col: '255,230,170' });
        if (!P.dead && Math.abs(P.x - x) < S.step / 2 + 12 && P.y > GROUND - 44) hurt(x + 40);
      }
      if (S.k >= S.n || S.src.dead) MT.strafe = null;
    }
    // lo que sueltan los enemigos va hacia la moto en vez de quedarse atrás
    for (const k of picks) if (!k.lv) { k.fl = true; const dx = P.x - k.x, dy = (P.y - 50) - k.y, d = Math.hypot(dx, dy) || 1; k.x += (MT.speed + dx / d * 420) * dt; k.y += dy / d * 420 * dt; }
    if (!live) Snd.engine(false);
  },
  blast(x, y, R) { for (const o of MT.obs) if (!o.gone && o.kind !== 'rampa' && Math.abs(o.x + o.w / 2 - x) < R + o.w / 2 && y > GROUND - o.h - R) { if (o.boom) { if (o.fuse === undefined) o.fuse = .09; } else mtSmash(o); } },
  bossDown(e) { e.st = 'dead'; e.q = []; MT.strafe = null; for (const o of MT.obs) if (o.boom) o.gone = true; },

  back(g, cam, dt) { World.drawBack(g, cam, G.t, dt); CityAnim.draw(g, World, cam, G.t, dt); },

  under(g, dt) { // en el suelo: marcas de la ráfaga, rampas y obstáculos
    const S = MT.strafe;
    if (S) for (let k = S.k; k < S.n; k++) {
      const x = G.cam + S.x0 - k * S.step - S.step / 2, due = .95 + k * .11 - S.t, a = clamp(1 - due / 1.6, .25, 1);
      g.save(); g.translate(x, GROUND + 8); g.scale(1, .26); g.strokeStyle = `rgba(255,60,40,${a})`; g.fillStyle = `rgba(255,40,30,${.22 * a})`; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, S.step * .46, 0, TAU); g.fill(); g.stroke(); g.restore();
    }
    for (const o of MT.obs) {
      if (o.x > G.cam + VW + 60 || o.gone) continue;
      if (o.kind === 'rampa') g.drawImage(VS.ramp.c, o.x - 2, GROUND - 66, 176, 72);
      else if (o.kind === 'barr') g.drawImage(VS.barr.c, o.x - 3, GROUND - 48, 84, 52);
      else if (o.kind === 'rubble') { g.drawImage(VS.rubble.c, o.x - 4, GROUND - 42, 80, 48); g.globalCompositeOperation = 'lighter'; const z = 46 + Math.sin(G.t * 17 + o.x) * 8; g.drawImage(Soft.fire.c, o.x + 12, GROUND - 40 - z, 50, z + 14); g.globalCompositeOperation = 'source-over'; }
      else if (o.kind === 'bidon') { const s = HZ.barrel; g.save(); g.translate(o.x + 17, GROUND - 19); g.rotate(o.rot || 0); g.rotate(PI / 2); g.drawImage(s.c, -19, -27, 38, 54); g.restore(); }
      else if (o.kind === 'mina') { g.drawImage(VS.minaRd.c, o.x - 2, GROUND - 20, 34, 22); if (Math.floor(G.t * 9) % 2) { g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.ember.c, o.x - 3, GROUND - 34, 36, 36); g.globalCompositeOperation = 'source-over'; } }
    }
    const M = MT.mis;
    if (M.st === 'on') { const cs = MS.charge; for (const c of M.ch) { if (c.st || c.x > G.cam + VW + 80) continue; const y = GROUND - c.hy, bob = Math.sin(G.t * 5 + c.x) * 3;
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 + .3 * Math.sin(G.t * 12); g.drawImage(Soft.ember.c, c.x - 46, y - 46 + bob, 92, 92); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (c.hy > 60) { g.strokeStyle = 'rgba(20,20,24,.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(c.x, y - 16 + bob); g.lineTo(c.x, y - 400); g.stroke(); }
      g.drawImage(cs.c, c.x - cs.w / 2, y - cs.h / 2 + bob, cs.w, cs.h);
      g.fillStyle = '#ff5a4a'; g.font = '13px ' + FONT; g.textAlign = 'center'; g.fillText(c.hy < 60 ? 'RASANTE' : c.hy < 200 ? 'SALTA' : 'RAMPA', c.x, y - 34 + bob);
    } }
  },

  drawPlayer(g, p) {
    const q = p.pose, D = HD, H = Hero, W = WEAPONS[p.wi], air = !p.onGround, fs = p.fs === undefined ? 1 : p.fs;
    const tilt = p.dead ? -Math.min(1, p.deadT * 3) * 1.3 : air ? clamp(p.vy * .00045, -.3, .32) : p.ramp ? -.38 : (p.wob > 0 ? Math.sin(p.wob * 30) * .08 : 0) - (p.rv || 0) * .00012;
    g.save(); g.translate(p.x, p.y); g.rotate(tilt); if (p.sq > 0) g.scale(1 + .05 * p.sq / .16, 1 - .08 * p.sq / .16);
    g.save(); g.translate(8, 0); drawBike(g, vsBike('#7a1418', false), p.wr, Math.sin(p.t * 34) * .7); g.restore();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .8; g.drawImage(Soft.glow.c, 22, -76, 44, 44); g.globalAlpha = 1; g.drawImage(VS.cone.c, 40, -108, 320, 110); g.globalCompositeOperation = 'source-over';
    leg(g, H.thighB, H.shinB, -2, q.hipY, 1.2, 1.85); leg(g, H.thigh, H.shin, 2, q.hipY, 1.28, 1.95);
    g.scale(Math.abs(fs) < .22 ? .22 * (fs < 0 ? -1 : 1) : fs, 1);
    const sbx = q.sx + 3, sby = q.sy + 1; let r = ik2(sbx, sby, q.fx, q.fy, D.UA, D.FA, -1);
    limb(g, H.uarmB, sbx, sby, r[0]); limb(g, H.farmB, r[2], r[3], r[1]);
    g.save(); g.translate(0, q.hipY); g.rotate(q.lean); g.drawImage(H.torso.c, -H.torso.px, -H.torso.py, H.torso.w, H.torso.h); g.restore();
    g.save(); g.translate(q.nx, q.ny); g.rotate(q.lean * .5 + clamp(q.a, -.6, .4) * .5); g.scale(D.hs, D.hs); g.drawImage(H.head.c, -H.head.px, -H.head.py, H.head.w, H.head.h); g.restore();
    g.save(); g.translate(q.gx, q.gy); g.rotate(q.a); g.drawImage(W.spr.c, -W.spr.px - W.grip[0], -W.spr.py - W.grip[1], W.spr.w, W.spr.h); g.restore();
    r = ik2(q.sx, q.sy, q.gx, q.gy, D.UA, D.FA, -1); limb(g, H.uarm, q.sx, q.sy, r[0]); limb(g, H.farm, r[2], r[3], r[1]);
    g.restore();
  },

  screen(g, dt) { // rayas de velocidad
    const L = MT.lines, k = clamp(MT.speed / MOTO.V, 0, 1.2); if (k < .2) return;
    while (L.length < 16) L.push({ x: rnd(VW), y: rnd(60, VH - 30), l: rnd(60, 190), v: rnd(1400, 2400) });
    g.strokeStyle = `rgba(235,240,255,${.11 * k})`; g.lineWidth = 1.2; g.beginPath();
    for (const s of L) { s.x -= s.v * k * dt; if (s.x < -s.l) { s.x = VW + rnd(0, 200); s.y = rnd(60, VH - 30); } g.moveTo(s.x, s.y); g.lineTo(s.x + s.l, s.y); }
    g.stroke();
  },

  progress() { return G.cam / MT.L.bossX; },
  label() { const M = MT.mis; return M.st === 'on' ? `ESTA NOCHE ARDE PARÍS · CARGAS ${M.got}/${M.n}` : MT.strafe ? '¡RÁFAGA! SALTA' : ''; }
};
