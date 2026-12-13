'use strict';
/* LEGISLATURA Z · misiones históricas: un episodio de la historia de cada ciudad convertido en objetivo */

const MISSIONS = {
  madrid: { type: 'canon', pre: 'MADRID · 2 DE MAYO DE 1808', name: 'LA BATALLA DEL DOS DE MAYO', sub: 'Defiende el cañón del parque de Monteleón', end: 'En 1808 el parque cayó. Hoy no', hat: 'bicorne', lock: true,
    hint: 'CAÑÓN CARGADO: tócalo y barre toda la fila', waves: ['R:walker*5,L:walker*2', 'L:runner*3,R:walker*4,R:thrower*1', 'R:runner*3,R:walker*5,L:walker*4'] },
  paris: { type: 'cargas', pre: 'PARÍS · AGOSTO DE 1944', name: 'ESTA NOCHE ARDE PARÍS', sub: 'Desactiva las 4 cargas antes de que estallen', end: 'París no ardió en 1944. Hoy tampoco', end2: 'París sigue en pie. Más o menos', hat: 'kepi', lock: false,
    hint: 'Quédate quieto junto a la carga para desactivarla', times: [11, 20, 29, 38] },
  londres: { type: 'polvora', pre: 'LONDRES · 5 DE NOVIEMBRE DE 1605', name: 'LA CONSPIRACIÓN DE LA PÓLVORA', sub: 'Que ninguna antorcha llegue a los barriles', end: 'Remember, remember, the fifth of November', end2: 'El Parlamento ha volado. Nadie lo echará de menos', hat: 'capotain', lock: true,
    hint: 'Dispara a los de la antorcha antes de que lleguen a los barriles', total: 10 },
  washington: { type: 'retrato', pre: 'WASHINGTON · 24 DE AGOSTO DE 1814', name: 'ARDE WASHINGTON', sub: 'Salva el retrato: recoge las 6 piezas', end: 'El retrato se salvó en 1814. Y hoy otra vez', end2: 'Algo se ha salvado de las llamas', hat: 'shako', lock: true,
    hint: 'Recoge las piezas antes de que ardan y no pises el fuego', total: 6 },
  tokio: { type: 'ronin', pre: 'EDO · INVIERNO DE 1703', name: 'LOS 47 RONIN', sub: '47 bajas para vengar a tu señor', end: 'Cuarenta y siete. Ni uno menos', hat: 'jingasa', lock: true,
    hint: 'No pares: caen de los tejados y entran por los dos lados', total: 47 }
};

/* ---------- atrezo de las misiones (se dibuja la primera vez que hace falta) ---------- */
const MS = {};
function misSprites() {
  if (MS.cannon) return;
  const wood = '#5b3a1e', woodD = '#2e1c0d';
  MS.cannon = spr(150, 84, g => { // cañón de campaña: eje de la rueda en (62, 58)
    g.fillStyle = hgrad(g, 14, 80, [[0, woodD], [.5, wood], [1, woodD]]); poly(g, [14, 82, 26, 84, 80, 56, 70, 46]); g.fill(); edge(g, .4);
    g.save(); g.translate(62, 46); g.rotate(-.13);
    g.fillStyle = vgrad(g, -10, 10, [[0, '#f0d27a'], [.35, '#b98a2e'], [1, '#4f340c']]); rr(g, -28, -9, 114, 18, 6); g.fill(); edge(g, .45);
    g.fillRect(78, -11, 9, 22); g.fillRect(-10, -10.5, 5, 21); g.fillRect(34, -10, 4, 20); g.beginPath(); g.arc(-31, 0, 6, 0, TAU); g.fill();
    g.fillStyle = '#120c05'; g.beginPath(); g.ellipse(87, 0, 2.5, 7, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-24, -7, 100, 2);
    g.restore();
    g.strokeStyle = woodD; g.lineWidth = 6; g.beginPath(); g.arc(62, 58, 23, 0, TAU); g.stroke();
    g.strokeStyle = wood; g.lineWidth = 3.4; g.beginPath(); g.arc(62, 58, 23, 0, TAU); g.stroke();
    g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; g.beginPath(); g.moveTo(62, 58); g.lineTo(62 + Math.cos(a) * 22, 58 + Math.sin(a) * 22); g.stroke(); }
    g.fillStyle = '#1b1b1d'; g.beginPath(); g.arc(62, 58, 5.5, 0, TAU); g.fill(); g.fillStyle = '#8a8f97'; g.beginPath(); g.arc(62, 58, 2.2, 0, TAU); g.fill();
    tex(g, 0, 0, 150, 84, .8);
  });
  MS.ball = spr(22, 22, g => { g.fillStyle = rgrad(g, 8, 8, 1, 12, [[0, '#8a8f97'], [.5, '#33363b'], [1, '#0c0c0e']]); g.beginPath(); g.arc(11, 11, 10, 0, TAU); g.fill(); });
  MS.keg = spr(36, 44, g => { // barril de pólvora
    g.fillStyle = hgrad(g, 1, 35, [[0, '#2a1708'], [.3, '#8a5a2b'], [.6, '#6b4320'], [1, '#22130a']]);
    g.beginPath(); g.moveTo(5, 2); g.lineTo(31, 2); g.quadraticCurveTo(38, 22, 31, 42); g.lineTo(5, 42); g.quadraticCurveTo(-2, 22, 5, 2); g.closePath(); g.fill(); edge(g, .5);
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = .8; for (let x = 10; x < 30; x += 5.5) { g.beginPath(); g.moveTo(x, 3); g.quadraticCurveTo(x + (x - 18) * .2, 22, x, 41); g.stroke(); }
    g.fillStyle = '#1c1c1e'; for (const y of [6, 19, 32]) { g.fillRect(2, y, 32, 3.4); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(2, y, 32, .9); g.fillStyle = '#1c1c1e'; }
    g.fillStyle = '#efe6d2'; g.font = 'bold 6px sans-serif'; g.textAlign = 'center'; g.fillText('XXX', 18, 28);
  });
  MS.charge = spr(56, 46, g => { // carga de demolición: caja, cartuchos y reloj
    g.fillStyle = vgrad(g, 22, 46, [[0, '#7a5a34'], [1, '#3a2814']]); g.fillRect(4, 24, 48, 22); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.strokeRect(4.5, 24.5, 47, 21); g.beginPath(); g.moveTo(4, 32); g.lineTo(52, 32); g.moveTo(4, 39); g.lineTo(52, 39); g.stroke();
    for (let i = 0; i < 5; i++) { const x = 9 + i * 8; g.fillStyle = hgrad(g, x, x + 7, [[0, '#7a0f12'], [.4, '#d83a34'], [1, '#5a0a0c']]); rr(g, x, 6, 7, 20, 2); g.fill(); g.fillStyle = '#e9dcc0'; g.fillRect(x, 5, 7, 2.4); }
    g.fillStyle = '#16161a'; g.fillRect(7, 12, 43, 4); g.fillRect(7, 20, 43, 3);
    g.strokeStyle = '#d0b020'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(12, 6); g.quadraticCurveTo(20, -4, 30, 5); g.stroke(); g.strokeStyle = '#2f6fd0'; g.beginPath(); g.moveTo(44, 6); g.quadraticCurveTo(36, -3, 30, 5); g.stroke();
    g.fillStyle = '#d9d2c0'; g.beginPath(); g.arc(30, 15, 8, 0, TAU); g.fill(); g.strokeStyle = '#1b1b1d'; g.lineWidth = 1.6; g.stroke();
    g.lineWidth = 1.1; g.beginPath(); g.moveTo(30, 15); g.lineTo(30, 9.5); g.moveTo(30, 15); g.lineTo(34, 16.5); g.stroke();
  });
  MS.frame = spr(34, 42, g => { // pieza del retrato: marco dorado y lienzo
    g.fillStyle = hgrad(g, 0, 34, [[0, '#6b4a10'], [.3, '#f1d77a'], [.6, '#c9a233'], [1, '#5a3d0c']]); rr(g, 1, 1, 32, 40, 3); g.fill(); edge(g, .5);
    g.fillStyle = vgrad(g, 5, 37, [[0, '#2b2a2f'], [1, '#0f0e12']]); g.fillRect(5.5, 5.5, 23, 31);
    g.fillStyle = '#e7d3bd'; g.beginPath(); g.ellipse(17, 16, 5.2, 6.4, 0, 0, TAU); g.fill(); g.fillStyle = '#efefef'; g.beginPath(); g.ellipse(17, 10.5, 6.6, 3.4, 0, PI, TAU); g.fill(); g.fillRect(10.4, 10, 2.6, 8); g.fillRect(21, 10, 2.6, 8);
    g.fillStyle = '#17171c'; poly(g, [8, 36.5, 10, 25, 17, 22.5, 24, 25, 26, 36.5]); g.fill(); g.fillStyle = '#efefef'; poly(g, [15, 23, 19, 23, 17, 29]); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .8; g.strokeRect(3, 3, 28, 36);
  });
  MS.torch = spr(12, 30, g => { g.fillStyle = hgrad(g, 4, 8, [[0, '#2a1708'], [.5, '#7a5028'], [1, '#22130a']]); g.fillRect(4.5, 8, 3.4, 22); g.fillStyle = '#1c1c1e'; rr(g, 2.5, 3, 7.4, 8, 2); g.fill(); });
  MS.katana = spr(52, 10, g => { g.fillStyle = '#1b1b1d'; g.fillRect(0, 3.5, 12, 3); g.fillStyle = '#c9a233'; g.fillRect(11, 1.5, 2.4, 7); g.fillStyle = hgrad(g, 13, 52, [[0, '#f4f6f8'], [1, '#aeb6bf']]); g.beginPath(); g.moveTo(13.4, 3.6); g.quadraticCurveTo(36, 2.4, 51, .8); g.quadraticCurveTo(38, 5.4, 13.4, 6.2); g.closePath(); g.fill(); });
  // sombreros de época, sobre la cabeza del zombi (origen en el cuello, mira hacia +x)
  const hat = (w, h, px, py, paint) => centered(w, h, px, py, paint, 3);
  MS.hats = {
    bicorne: hat(48, 34, 22, 32, g => { // bicornio napoleónico
      g.fillStyle = vgrad(g, -31, -2, [[0, '#26262b'], [1, '#0b0b0d']]); g.beginPath(); g.moveTo(-20, -4); g.quadraticCurveTo(-13, -22, 2, -30); g.quadraticCurveTo(15, -22, 24, -4); g.quadraticCurveTo(2, -11, -20, -4); g.closePath(); g.fill();
      g.strokeStyle = '#c9a233'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-19, -4.6); g.quadraticCurveTo(-12, -21, 2, -29); g.quadraticCurveTo(14, -21, 23, -4.6); g.stroke();
      g.fillStyle = '#1f4ea8'; g.beginPath(); g.arc(4, -17, 4.2, 0, TAU); g.fill(); g.fillStyle = '#efefef'; g.beginPath(); g.arc(4, -17, 2.8, 0, TAU); g.fill(); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(4, -17, 1.4, 0, TAU); g.fill();
    }),
    kepi: hat(40, 26, 16, 24, g => { // quepis
      g.fillStyle = hgrad(g, -12, 14, [[0, '#101a36'], [.5, '#24376b'], [1, '#0d1530']]); poly(g, [-11, -3, -9, -19, 12, -17, 13, -3]); g.fill();
      g.fillStyle = '#b3121d'; poly(g, [-9.4, -19, 12, -17, 12.2, -13.4, -9.8, -15.2]); g.fill(); g.fillStyle = '#c9a233'; g.fillRect(-11, -6, 24, 1.6);
      g.fillStyle = '#0b0b0d'; g.beginPath(); g.moveTo(12, -4.5); g.quadraticCurveTo(21, -4, 23, -.5); g.lineTo(12, -1.5); g.closePath(); g.fill();
    }),
    capotain: hat(52, 40, 22, 38, g => { // sombrero de copa alta con hebilla
      g.fillStyle = '#0d0d10'; g.beginPath(); g.ellipse(4, -3.5, 23, 4.2, 0, 0, TAU); g.fill();
      g.fillStyle = hgrad(g, -8, 16, [[0, '#0b0b0d'], [.45, '#2b2b31'], [1, '#0b0b0d']]); poly(g, [-8, -4, -3.5, -33, 9.5, -33, 15, -4]); g.fill();
      g.fillStyle = '#3a1d10'; g.fillRect(-7.6, -10, 22.4, 5); g.fillStyle = '#c9a233'; g.fillRect(.5, -11, 7, 7); g.fillStyle = '#3a1d10'; g.fillRect(2.3, -9.2, 3.4, 3.4);
    }),
    shako: hat(44, 46, 16, 44, g => { // chacó con pluma
      g.fillStyle = hgrad(g, -10, 14, [[0, '#0b0b0d'], [.5, '#303037'], [1, '#0b0b0d']]); poly(g, [-10, -3, -9, -27, 13, -27, 13, -3]); g.fill();
      g.fillStyle = '#c9a233'; g.fillRect(-10, -6, 23, 1.8); poly(g, [4, -22, 9, -17, 4, -11, -1, -17]); g.fill();
      g.fillStyle = '#0b0b0d'; g.beginPath(); g.moveTo(12, -5); g.quadraticCurveTo(22, -4.5, 24, -.5); g.lineTo(12, -1.5); g.closePath(); g.fill();
      g.fillStyle = '#efefef'; g.beginPath(); g.ellipse(8, -34, 3.4, 8, .15, 0, TAU); g.fill(); g.fillStyle = '#c4161c'; g.beginPath(); g.ellipse(7.4, -29, 3, 3.4, .15, 0, TAU); g.fill();
    }),
    jingasa: hat(56, 26, 26, 24, g => { // sombrero de guerra lacado
      g.fillStyle = vgrad(g, -20, -1, [[0, '#3a3a42'], [1, '#0b0b0d']]); g.beginPath(); g.moveTo(-23, -2); g.quadraticCurveTo(-8, -9, 3, -19); g.quadraticCurveTo(13, -9, 28, -2); g.quadraticCurveTo(2, -6.5, -23, -2); g.closePath(); g.fill();
      g.strokeStyle = '#c9a233'; g.lineWidth = 1; g.beginPath(); g.moveTo(-22, -2.4); g.quadraticCurveTo(2, -7, 27, -2.4); g.stroke(); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(4, -9.5, 2.6, 0, TAU); g.fill();
    })
  };
}
/* Lo que lleva encima un zombi de misión: sombrero (en el sistema de la cabeza) y antorcha o catana (en la mano) */
function drawHat(g, e) { misSprites(); const s = MS.hats[e.hat]; if (s) g.drawImage(s.c, -s.px + 1, -s.py - 26, s.w, s.h); }
function drawHeld(g, e, hx, hy, ef) {
  misSprites();
  if (e.torch) {
    const s = MS.torch, f = 15 + Math.sin(e.t * 23 + e.seed) * 3;
    g.save(); g.translate(hx, hy); g.rotate(.25); g.drawImage(s.c, -6, -26, s.w, s.h);
    g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.fire.c, -f, -28 - f * 1.5, f * 2, f * 2.4); g.globalAlpha = .45; g.drawImage(Soft.glow.c, -40, -66, 80, 80); g.restore();
  } else if (e.katana) { const s = MS.katana; g.save(); g.translate(hx, hy); g.rotate(-ef + PI / 2 - (e.kang === undefined ? .9 : e.kang)); g.scale(e.ksc || 1, e.ksc || 1); g.drawImage(s.c, -6, -5, s.w, s.h); g.restore(); }
}

/* ---------- estado ---------- */
function misSetup(L, cp) { // al empezar el nivel (solo campaña)
  G.fireK = 0;
  if (!L.mission) { G.mis = null; return; }
  const D = MISSIONS[LEVELS[G.li].id];
  G.mis = Object.assign({ state: cp && cp.mis ? 'done' : 'wait', cold: !!(cp && cp.mis), t: 0, D, lock: false, label: '' }, L.mission);   // cold: ya superada antes de este intento, sin atrezo que dibujar
}
const misOn = () => !!(G.mis && G.mis.state === 'on');
const misLock = () => misOn() && G.mis.lock;
function misSpawn(spec, hpMul, tag) { const n0 = enemies.length; evSpawn(spec, hpMul); for (let i = n0; i < enemies.length; i++) { enemies[i].hat = G.mis.D.hat; if (tag) tag(enemies[i]); } }
function misOne(kind, side, tag) { const e = spawnEnemy(kind, side < 0 ? G.cam - 40 : G.cam + VW + 40, { active: true }); e.ev = true; e.hat = G.mis.D.hat; if (tag) tag(e); return e; }

function startMission() {
  const M = G.mis, D = M.D; misSprites();
  M.state = 'on'; M.t = 0; M.lock = D.lock; M.wave = 0; M.next = 2.4;
  G.banner = { pre: D.pre, txt: D.name, sub: D.sub.toUpperCase(), t: 3.4, dur: 3.4 }; G.hint = { txt: D.hint, t: 9 };
  Snd.play(D.type === 'ronin' ? 'taiko' : 'roar'); Snd.music(G.li, true);
  if (D.type === 'canon') { M.cx = M.x + VW * .5; M.rl = 99; M.dir = 1; M.ds = 1; M.rec = 0; M.ball = null; }
  else if (D.type === 'cargas') { M.ch = M.charges.map((x, i) => ({ x, T: D.times[i] * [1.3, 1, .85][G.diff], st: 'arm', p: 0, bt: 0 })); for (const e of enemies) if (e.x > M.x - 100 && e.x < M.x + 2700) e.hat = D.hat; }
  else if (D.type === 'polvora') { M.sx = M.x + VW * .5; M.left = 3; M.sent = 0; M.killed = 0; M.spT = 2.2; M.side = Math.random() < .5 ? -1 : 1; }
  else if (D.type === 'retrato') { M.items = []; M.fires = []; M.rk = []; M.got = 0; M.lost = 0; M.made = 0; M.spT = 1.6; M.rkT = 2.2; M.w = [2, 12, 23]; }
  else if (D.type === 'ronin') { M.k0 = G.kills; M.spT = 1.4; M.drum = 10; }
}
function endMission(perfect) {
  const M = G.mis, D = M.D; M.state = 'done'; M.lock = false; M.label = '';
  G.cp = { x: P.safeX, score: G.score, kills: G.kills, time: G.time, own: P.own.slice(), mis: true };
  G.banner = { pre: D.pre, txt: perfect ? 'MISIÓN PERFECTA' : 'MISIÓN CUMPLIDA', sub: (perfect || !D.end2 ? D.end : D.end2).toUpperCase(), t: 3.2, dur: 3.2 };
  floatText(P.x, P.y - 150, 'PUNTO DE CONTROL', '#8affa0', 22); Snd.play('clear'); Snd.music(G.li);
  dropPick('life', P.x + 110, GROUND - 220); dropPick('ammo', P.x + 170, GROUND - 220);
  if (perfect) { const b = Math.round(1500 * DF().score); G.score += b; floatText(P.x, P.y - 180, '+' + b, '#ffe08a', 20); dropPick('life', P.x + 230, GROUND - 220); }
}
const misSweep = () => { for (const e of enemies) if (e.ev && !e.dead) { e.dead = true; gore(e, { power: 1.2 }); } };   // lo que quede en pie revienta

/* ---------- lógica de cada misión ---------- */
function updMission(dt) {
  const M = G.mis, on = misOn();
  G.fireK = approach(G.fireK || 0, on && (M.D.type === 'cargas' || M.D.type === 'retrato') ? 1 : 0, dt * .9);
  if (!M || M.state === 'done' || P.dead) return;
  if (M.state === 'wait') { if (G.ev && G.ev.state !== 'done') return; if (M.D.lock ? G.cam >= M.x : P.x >= M.x) startMission(); return; }
  M.t += dt; evRescue(dt);
  MIS[M.D.type](M, M.D, dt);
}
const MIS = {
  canon(M, D, dt) { // oleadas en fila y un cañón que las barre de un disparo
    const RL = 5.5; M.rl += dt; M.rec = approach(M.rec, 0, dt * 3); M.ds = approach(M.ds, M.dir, dt * 5);
    if (evAlive() === 0 && (M.next -= dt) <= 0) {
      if (M.wave >= D.waves.length) { endMission(true); return; }
      misSpawn(D.waves[M.wave++]); M.next = 1.8; Snd.play('bugle'); floatText(G.cam + VW / 2, GROUND - 250, '¡CARGAN!', '#ff6a5a', 26);
    }
    let l = 0, r = 0; for (const e of enemies) if (e.ev && !e.dead && !e.fly) { if (e.x < M.cx) l++; else r++; }
    if (!M.ball && l + r) M.dir = r >= l ? 1 : -1;
    M.ready = M.rl >= RL && Math.abs(M.ds - M.dir) < .1;
    if (M.ready && l + r && !M.ball && Math.abs(P.x - M.cx) < 46 && P.y > GROUND - 40) { // fuego
      const mx = M.cx + M.dir * 84, my = GROUND - 52; M.rl = 0; M.rec = 1; M.ball = { x: mx, y: my, d: M.dir };
      flashAt(mx, my, 2.4); for (let i = 0; i < 9; i++) puff(Soft.smoke, mx + M.dir * rnd(0, 50), my + rnd(-14, 14), { size: rnd(40, 70), grow: 90, life: rnd(.8, 1.6), a: .75, vx: M.dir * rnd(40, 260), vy: rnd(-70, -10) });
      shake(17); G.flash = 1; G.hitstop = Math.max(G.hitstop, .05); Snd.play('cannon');
    }
    const b = M.ball;
    if (b) {
      const x0 = b.x; b.x += b.d * 1150 * dt;
      for (const e of enemies) if (!e.dead && e.active && !e.dying && e.y > b.y - 10 && e.y - e.h < b.y + 10 && (e.x - x0) * b.d > -e.w && (e.x - b.x) * b.d < e.w) damage(e, 60, e.x, b.y, b.d, { kb: 320, power: 1.9, pierce: true });
      if (Math.random() < dt * 60) puff(Soft.smoke, b.x, b.y, { size: 18, grow: 50, life: .4, a: .4 });
      if (b.x < G.cam - 80 || b.x > G.cam + VW + 80) M.ball = null;
    }
    M.label = `DOS DE MAYO · CARGA ${Math.max(1, M.wave)}/${D.waves.length} · ${M.rl >= RL ? 'CAÑÓN LISTO' : 'CARGANDO EL CAÑÓN'}`;
  },
  cargas(M, D, dt) { // contrarreloj: cuatro cargas con temporizador a lo largo de la calle
    let ok = 0, armed = 0, nextT = 1e9;
    for (const c of M.ch) {
      if (c.st === 'ok') { ok++; continue; } if (c.st !== 'arm') continue;
      const left = c.T - M.t; armed++; nextT = Math.min(nextT, left);
      if (onScreen(c, 60) && (c.bt -= dt) <= 0) { c.bt = clamp(left / 9, .11, 1); Snd.play('tick', left < 5); }
      if (left <= 0) { c.st = 'boom'; explode(c.x, GROUND - 26, 200, 30); if (Math.abs(P.x - c.x) < 200 && P.y > GROUND - 220) hurt(c.x); floatText(c.x, GROUND - 120, '¡BUM!', '#ff6a5a', 26); continue; }
      if (Math.abs(P.x - c.x) < 38 && P.onGround && P.y > GROUND - 40) { c.p += dt / .75; if (c.p >= 1) { c.st = 'ok'; ok++; armed--; const s = Math.round(400 * DF().score); G.score += s; floatText(c.x, GROUND - 110, 'DESACTIVADA +' + s, '#8affa0', 18); Snd.play('defuse'); } }
      else c.p = Math.max(0, c.p - dt * 2.5);
    }
    if (Math.random() < dt * 9) puff(Soft.ember, G.cam + rnd(0, VW), GROUND + rnd(-10, 40), { size: rnd(5, 11), grow: -4, life: rnd(1.6, 3), add: true, vx: rnd(-30, 50), vy: rnd(-120, -50) });
    M.label = `ARDE PARÍS · CARGAS ${ok}/${M.ch.length}` + (armed ? ` · ${Math.max(0, Math.ceil(nextT))} s` : '');
    if (!armed) endMission(ok === M.ch.length);
  },
  polvora(M, D, dt) { // que nadie con antorcha llegue a los barriles del centro
    if (M.sent < D.total && (M.spT -= dt) <= 0) {
      const fast = M.sent >= 3 && Math.random() < .35; M.side = -M.side;
      misOne(fast ? 'runner' : 'walker', M.side, e => { e.torch = true; e.goal = M.sx; e.lungeCd = 1e9; e.leap = 1e9; e.brief = false; e.sp = fast ? e.sp * .72 : rnd(76, 96); e.gait = 3; });
      if (++M.sent % 3 === 0) misOne('walker', -M.side);                                    // escolta que va a por ti
      if (M.sent >= 6 && M.sent % 2 === 0 && M.sent < D.total) { M.sent++; misOne('walker', -M.side, e => { e.torch = true; e.goal = M.sx; e.lungeCd = 1e9; e.brief = false; e.sp = rnd(80, 100); e.gait = 3; }); }
      M.spT = lerp(3.4, 2.2, M.sent / D.total);
    }
    let torches = 0;
    for (const e of enemies) {
      if (!e.torch || e.dead) continue; torches++;
      if (Math.random() < dt * 14) puff(Soft.ember, (e.hx || e.x) + rnd(-4, 4), (e.hy || e.y - 90) - 26, { size: rnd(4, 8), grow: -3, life: rnd(.4, .9), add: true, vx: rnd(-20, 20), vy: rnd(-90, -40) });
      if (Math.abs(e.x - M.sx) < 62 && e.onGround) { // llegó: vuela un tercio de la pólvora
        e.dead = true; gore(e, { power: 1.6, fire: true }); M.left--; explode(M.sx, GROUND - 50, 250, 40);
        if (Math.abs(P.x - M.sx) < 250 && P.y > GROUND - 260) hurt(M.sx);
        floatText(M.sx, GROUND - 190, M.left ? '¡BARRILES!' : '¡TODO POR LOS AIRES!', '#ff6a5a', 24);
        if (M.left <= 0) { misSweep(); endMission(false); return; }
      }
    }
    M.killed = M.sent - torches - (3 - M.left);
    M.label = `PÓLVORA · ANTORCHAS ${M.killed}/${D.total} · BARRILES ${M.left}/3`;
    if (M.sent >= D.total && evAlive() === 0) endMission(M.left === 3);
  },
  retrato(M, D, dt) { // recoger las piezas bajo una lluvia de cohetes incendiarios
    if (M.w.length && M.t > M.w[0]) { M.w.shift(); misSpawn(M.w.length === 2 ? 'R:walker*3' : M.w.length === 1 ? 'L:walker*2,R:flyer*1' : 'R:runner*2,L:walker*2'); }
    if (M.made < D.total && M.items.length < 2 && (M.spT -= dt) <= 0) { // otra pieza, lejos del jugador
      let x = 0; for (let k = 0; k < 8; k++) { x = G.cam + rnd(110, VW - 110); if (Math.abs(x - P.x) > 240 && !M.fires.some(f => Math.abs(f.x - x) < 70)) break; }
      M.items.push({ x, y: Math.random() < .4 ? GROUND - 150 : GROUND - 38, life: 9.5, t: 0 }); M.made++; M.spT = 3.2; Snd.play('ammo');
    }
    for (let i = M.items.length - 1; i >= 0; i--) {
      const it = M.items[i]; it.t += dt; it.life -= dt;
      if (Math.abs(P.x - it.x) < 32 && it.y > P.y - 132 && it.y - 30 < P.y) { M.items.splice(i, 1); M.got++; const s = Math.round(300 * DF().score); G.score += s; floatText(it.x, it.y - 34, `PIEZA ${M.got}/${D.total} +${s}`, '#ffe08a', 17); Snd.play('pick'); continue; }
      if (it.life < 3 && Math.random() < dt * 20) puff(Soft.fire, it.x + rnd(-10, 10), it.y + rnd(-8, 12), { size: rnd(12, 22), grow: 40, life: .35, add: true, vy: -70 });
      if (it.life <= 0) { M.items.splice(i, 1); M.lost++; floatText(it.x, it.y - 34, 'QUEMADA', '#ff6a5a', 17); for (let k = 0; k < 8; k++) puff(Soft.fire, it.x + rnd(-14, 14), it.y + rnd(-14, 14), { size: rnd(20, 36), grow: 80, life: rnd(.3, .6), add: true, vy: -90 }); Snd.play('hurt'); }
    }
    if ((M.rkT -= dt) <= 0) { // cohete: marca en el suelo, cae y deja una hoguera
      M.rkT = lerp(1.25, .8, clamp(M.t / 40, 0, 1)); const x = clamp(Math.random() < .35 ? P.x + P.vx * .6 : G.cam + rnd(50, VW - 50), G.cam + 40, G.cam + VW - 40);
      marks.push({ x, t: 1.15, done: true }); M.rk.push({ x, t: 1.15 });
    }
    for (let i = M.rk.length - 1; i >= 0; i--) {
      const r = M.rk[i]; r.t -= dt; if (r.t > 0) continue; M.rk.splice(i, 1);
      puff(Soft.glow, r.x, GROUND - 10, { size: 190, grow: 0, life: .1, add: true }); for (let k = 0; k < 8; k++) puff(Soft.fire, r.x + rnd(-26, 26), GROUND - rnd(0, 40), { size: rnd(30, 56), grow: 110, life: rnd(.25, .5), add: true, vx: rnd(-70, 70), vy: rnd(-150, -30) });
      sparks(r.x, GROUND - 8, 14, 460, '255,170,60'); shake(7); Snd.play('boom'); World.stage.stamp(Soft.soot.c, r.x, GROUND + 14, 120, 0, .7, .3);
      if (Math.abs(P.x - r.x) < 48 && P.y > GROUND - 80) hurt(r.x);
      for (const e of enemies) if (e.active && !e.dead && !e.boss && Math.abs(e.x - r.x) < 50 && e.y > GROUND - 60) damage(e, 4, e.x, e.y - 50, e.x > r.x ? 1 : -1, { fire: true, kb: 120 });
      M.fires.push({ x: r.x, life: 3.4, seed: rnd(TAU) });
    }
    for (let i = M.fires.length - 1; i >= 0; i--) {
      const f = M.fires[i]; f.life -= dt; if (f.life <= 0) { M.fires.splice(i, 1); continue; }
      if (f.life > .4 && Math.abs(P.x - f.x) < 32 && P.y > GROUND - 34) hurt(f.x);
      for (const e of enemies) if (e.active && !e.dead && !e.fly && !e.boss && Math.abs(e.x - f.x) < 34 && e.y > GROUND - 30) e.burn = Math.max(e.burn, 1.2);
      if (Math.random() < dt * 10) puff(Soft.ember, f.x + rnd(-22, 22), GROUND - rnd(10, 50), { size: rnd(5, 10), grow: -3, life: rnd(.6, 1.3), add: true, vx: rnd(-30, 30), vy: rnd(-130, -60) });
      if (Math.random() < dt * 4) puff(Soft.smoke, f.x + rnd(-14, 14), GROUND - 60, { size: 30, grow: 60, life: 1.1, a: .35, vy: -70 });
    }
    M.label = `ARDE WASHINGTON · SALVADO ${M.got}/${D.total}`;
    if (M.got + M.lost >= D.total) { misSweep(); marks.length = 0; M.rk.length = 0; M.fires.length = 0; endMission(M.lost === 0); }
  },
  ronin(M, D, dt) { // cuarenta y siete bajas contra un asalto que no para
    const n = G.kills - M.k0;
    if (n >= D.total) { misSweep(); Snd.play('taiko'); endMission(true); return; }
    if (n >= M.drum) { M.drum += 10; Snd.play('taiko', true); dropPick('ammo', G.cam + rnd(160, VW - 160), GROUND - 260); floatText(G.cam + VW / 2, GROUND - 260, `${n} DE ${D.total}`, '#ffe08a', 22); }
    if ((M.spT -= dt) <= 0 && evAlive() < 8 && n + evAlive() < D.total) {
      const q = Math.random(), kind = q < .56 ? 'walker' : q < .86 ? 'runner' : 'thrower', tag = e => { e.hp *= .55; e.mhp = e.hp; e.katana = kind !== 'thrower'; e.brief = false; };
      if (kind !== 'thrower' && Math.random() < .28) { // cae del tejado
        const e = spawnEnemy(kind, clamp(P.x + (Math.random() < .5 ? -1 : 1) * rnd(170, 420), G.cam + 60, G.cam + VW - 60), { active: true });
        e.ev = true; e.hat = D.hat; tag(e); e.y = -30; e.vy = 260; e.onGround = false; e.dropIn = true;
      } else misOne(kind, Math.random() < .5 ? -1 : 1, tag);
      M.spT = rnd(.45, .8);
    }
    M.label = `LOS 47 RONIN · ${Math.min(n, D.total)}/${D.total}`;
  }
};

/* ---------- dibujo ---------- */
function drawMissionBack(g) { // detrás de los personajes
  const M = G.mis; if (!M || M.state === 'wait' || M.cold) return; misSprites();
  const T = M.D.type, t = G.t;
  if (T === 'canon') {
    const s = MS.cannon, ds = Math.abs(M.ds) < .2 ? .2 * (M.ds < 0 ? -1 : 1) : M.ds;
    g.save(); g.translate(M.cx - M.dir * M.rec * 12, GROUND + 2); g.scale(ds, 1); g.rotate(-M.rec * .05); g.drawImage(s.c, -62, -84, s.w, s.h); g.restore();
    if (M.state === 'on') {
      g.textAlign = 'center';
      if (M.ready) { const b = Math.sin(t * 7) * 4; g.font = '18px ' + FONT; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText('¡FUEGO!', M.cx, GROUND - 104 + b); g.fillStyle = '#f2d21b'; g.fillText('¡FUEGO!', M.cx, GROUND - 104 + b); poly(g, [M.cx - 8, GROUND - 98 + b, M.cx + 8, GROUND - 98 + b, M.cx, GROUND - 87 + b]); g.fill(); }
      else { const k = clamp(M.rl / 5.5, 0, 1); g.fillStyle = 'rgba(8,5,5,.65)'; g.fillRect(M.cx - 34, GROUND - 100, 68, 7); g.fillStyle = '#f2d21b'; g.fillRect(M.cx - 33, GROUND - 99, 66 * k, 5); }
    }
    if (M.ball) { const b = MS.ball; g.drawImage(b.c, M.ball.x - 11, M.ball.y - 11, b.w, b.h); }
  } else if (T === 'cargas') {
    for (const c of M.ch) {
      if (!onScreen(c, 120) || c.st === 'boom') continue;
      const s = MS.charge, arm = c.st === 'arm', left = c.T - M.t;
      if (arm) { g.save(); g.translate(c.x, GROUND + 6); g.scale(1, .26); g.strokeStyle = `rgba(255,60,40,${.5 + .4 * Math.sin(t * (left < 5 ? 20 : 8))})`; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.stroke(); g.restore(); }
      g.globalAlpha = arm ? 1 : .55; g.drawImage(s.c, c.x - 28, GROUND - 44, s.w, s.h); g.globalAlpha = 1;
      if (!arm) continue;
      if (Math.sin(t * (left < 5 ? 24 : 9)) > 0) { g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.ember.c, c.x - 9, GROUND - 40, 22, 22); g.globalCompositeOperation = 'source-over'; }
      g.textAlign = 'center'; g.font = (left < 5 ? 30 : 24) + 'px ' + FONT; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)'; const txt = String(Math.max(0, Math.ceil(left)));
      g.strokeText(txt, c.x, GROUND - 62); g.fillStyle = left < 5 ? '#ff4a3a' : '#f2d21b'; g.fillText(txt, c.x, GROUND - 62);
      if (c.p > 0) { g.strokeStyle = 'rgba(8,5,5,.7)'; g.lineWidth = 7; g.beginPath(); g.arc(c.x, GROUND - 112, 15, 0, TAU); g.stroke(); g.strokeStyle = '#8affa0'; g.lineWidth = 5; g.beginPath(); g.arc(c.x, GROUND - 112, 15, -PI / 2, -PI / 2 + TAU * clamp(c.p, 0, 1)); g.stroke(); }
    }
  } else if (T === 'polvora') {
    const s = MS.keg, rows = [[-54, -18, 18, 54], [-36, 0, 36], [-18, 18]];
    for (let r = 0; r < M.left; r++) for (const o of rows[r]) g.drawImage(s.c, M.sx + o - 18, GROUND + 3 - 44 - r * 38, s.w, s.h);
    if (M.state === 'on' && M.left > 0) { g.save(); g.translate(M.sx, GROUND + 8); g.scale(1, .26); g.strokeStyle = 'rgba(242,210,27,.5)'; g.lineWidth = 4; g.setLineDash([14, 10]); g.beginPath(); g.arc(0, 0, 250, 0, TAU); g.stroke(); g.restore(); }
  } else if (T === 'retrato') {
    for (const it of M.items) {
      const s = MS.frame, bob = Math.sin(it.t * 4) * 3, k = clamp(it.life / 9.5, 0, 1), warn = it.life < 3 && Math.sin(it.t * 18) > 0;
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 + .2 * Math.sin(it.t * 5); g.drawImage(Soft.glow.c, it.x - 48, it.y - 48 + bob, 96, 96);
      const lg = g.createLinearGradient(0, it.y - 200, 0, it.y); lg.addColorStop(0, 'rgba(242,210,27,0)'); lg.addColorStop(1, 'rgba(242,210,27,.28)'); g.globalAlpha = 1; g.fillStyle = lg; g.fillRect(it.x - 15, it.y - 200, 30, 200);
      g.globalCompositeOperation = 'source-over';
      g.save(); g.translate(it.x, it.y + bob); g.rotate(Math.sin(it.t * 2) * .1); g.drawImage(s.c, -17, -21, s.w, s.h); g.restore();
      g.strokeStyle = 'rgba(8,5,5,.7)'; g.lineWidth = 6; g.beginPath(); g.arc(it.x, it.y - 40 + bob, 9, 0, TAU); g.stroke(); g.strokeStyle = warn ? '#ff4a3a' : '#f2d21b'; g.lineWidth = 4; g.beginPath(); g.arc(it.x, it.y - 40 + bob, 9, -PI / 2, -PI / 2 + TAU * k); g.stroke();
    }
  }
}
function drawMissionFront(g) { // por delante: cohetes que caen y hogueras
  const M = G.mis; if (!M || M.state !== 'on' || M.D.type !== 'retrato') return;
  const t = G.t, mi = Props.missile;
  for (const r of M.rk) if (r.t < .42) { const y = lerp(GROUND - 520, GROUND - 14, 1 - r.t / .42); g.save(); g.translate(r.x, y); g.rotate(PI / 2); g.drawImage(mi.c, -mi.px, -mi.py, mi.w, mi.h); g.restore(); g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.fire.c, r.x - 14, y - 60, 28, 50); g.globalCompositeOperation = 'source-over'; }
  g.globalCompositeOperation = 'lighter';
  for (const f of M.fires) {
    const k = clamp(f.life / .5, 0, 1) * clamp((3.4 - f.life) / .2, 0, 1);
    g.globalAlpha = .5 * k; g.drawImage(Soft.glow.c, f.x - 70, GROUND - 60, 140, 90);
    for (let i = 0; i < 7; i++) { const h = (78 + 34 * Math.sin(t * (9 + i * 1.7) + f.seed + i)) * k, w = 22 + 5 * Math.sin(t * 7 + i), x = f.x - 30 + i * 10; g.globalAlpha = .55 * k; g.drawImage(Soft.ember.c, x - w, GROUND + 10 - h * 1.15, w * 2, h * 1.15); g.globalAlpha = .8 * k; g.drawImage(Soft.fire.c, x - w / 2, GROUND + 8 - h * .7, w, h * .7); }
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function drawMissionGlow(g) { // la ciudad arde: resplandor naranja desde abajo
  const k = G.fireK || 0; if (k < .01) return;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * (.5 + .08 * Math.sin(G.t * 5.3) + .05 * Math.sin(G.t * 11.7));
  g.fillStyle = vgrad(g, 0, VH, [[0, 'rgba(255,60,10,.22)'], [.35, 'rgba(255,80,10,.1)'], [.7, 'rgba(255,90,10,.4)'], [1, 'rgba(255,150,40,.85)']]); g.fillRect(0, 0, VW, VH);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
