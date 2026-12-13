'use strict';
/* LEGISLATURA Z · Londres: la torre del reloj.
   Nivel vertical. En el sótano arde la pólvora y el fuego sube sin parar: hay que trepar por escaleras, galerías
   (con techo: se pasa por el hueco), montacargas y toldos elásticos hasta la esfera del reloj, donde espera el jefe.
   Por el camino hay barriles: si se tocan salen por la ventana; si les llega el fuego revientan y el fuego da un salto. */

const TW = { N: 46, S: 100, W: 900, XL: 0, XR: 0, fy: 0, L: null, kegs: [], top: false, cpd: 0, roll: 0, got: 0, lost: 0, n: 0, mis: 'wait', t: 0, kb: false, seen: {} };
const twY = k => GROUND + (TW.N - k) * TW.S;
const twLvl = y => TW.N - (y - GROUND) / TW.S;
const twCamX = () => TW.top ? World.len - VW : VW >= TW.W + 60 ? (TW.XL + TW.XR) / 2 - VW / 2 : clamp(P.x - VW / 2, TW.XL - 30, TW.XR + 30 - VW);

/* ---------- escenario propio: trozos apilados en vertical, con la sangre pintada encima ---------- */
function twStage() {
  const X0 = TW.XL - 440, Wd = TW.W + 580, q = Q > 1 ? 1.25 : 1, chunks = new Map();
  const st = {
    chunks,
    chunk(j) {
      let c = chunks.get(j); if (c) return c;
      c = cv(Wd * q, VH * q); const g = c.getContext('2d'); g.scale(q, q); g.translate(-X0, -j * VH); twPaint(g, j * VH, (j + 1) * VH); c.g = g; chunks.set(j, c); return c;
    },
    draw(g, camx) {
      const cy = G.camY || 0, j0 = Math.floor(cy / VH), j1 = Math.floor((cy + VH - 1) / VH);
      for (let j = j0; j <= j1; j++) g.drawImage(st.chunk(j), Math.round((X0 - camx) * RS) / RS, Math.round((j * VH - cy) * RS) / RS, Wd, VH + .6);
      for (const k of chunks.keys()) if (k > j1 + 1 || k < j0 - 2) chunks.delete(k);   // lo que queda muy abajo ya es del fuego
    },
    warm() { return false; },
    stamp(img, x, y, w, rot, alpha, sq) {
      const j0 = Math.floor((y - w) / VH), j1 = Math.floor((y + w) / VH);
      for (let j = j0; j <= j1; j++) { const c = chunks.get(j); if (!c) continue; const g = c.g; g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alpha; g.translate(x, y); if (sq) g.scale(1, sq); if (rot) g.rotate(rot); g.drawImage(img, -w / 2, -w / 2, w, w); g.restore(); }
    },
    bake(x, hw, fn, atop) { for (const c of chunks.values()) { const g = c.g; g.save(); if (atop) g.globalCompositeOperation = 'source-atop'; fn(g); g.restore(); } }
  };
  return st;
}
function twWindow(g, x, y) { // ventana ojival: agujero por el que se ve la ciudad
  const path = () => { g.beginPath(); g.moveTo(x - 34, y + 100); g.lineTo(x - 34, y - 40); g.quadraticCurveTo(x - 32, y - 92, x, y - 116); g.quadraticCurveTo(x + 32, y - 92, x + 34, y - 40); g.lineTo(x + 34, y + 100); g.closePath(); };
  g.save(); g.globalCompositeOperation = 'destination-out'; path(); g.fill(); g.restore();
  g.save(); path(); g.fillStyle = 'rgba(150,170,180,.1)'; g.fill(); g.strokeStyle = '#8a8474'; g.lineWidth = 7; g.stroke(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.5; g.stroke();
  g.strokeStyle = '#15161a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y - 112); g.lineTo(x, y + 100); for (const yy of [-40, 10, 60]) { g.moveTo(x - 33, y + yy); g.lineTo(x + 33, y + yy); } g.stroke();
  g.fillStyle = '#7a7466'; g.fillRect(x - 44, y + 98, 88, 9); g.restore();
}
function twPlat(g, p) {
  const x = p.x, y = p.y, w = p.w;
  if (p.top) { // terraza de piedra de la esfera
    const X0 = TW.XL - 440, Wd = TW.W + 580;
    g.fillStyle = vgrad(g, y, y + 28, [[0, '#9a9484'], [.2, '#7b7567'], [1, '#3a362f']]); g.fillRect(X0, y, Wd, 28);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(X0, y, Wd, 2); g.fillStyle = 'rgba(0,0,0,.3)'; for (let xx = X0 + 20; xx < X0 + Wd; xx += 64) g.fillRect(xx, y + 2, 1.6, 26);
    g.fillStyle = vgrad(g, y + 28, y + 60, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(TW.XL, y + 28, TW.W, 32);
    for (const sx of [TW.XL - 30, TW.XR + 30]) { g.fillStyle = '#4a463e'; poly(g, sx < TW.XL ? [X0, y + 28, sx, y + 28, sx, y + 70] : [X0 + Wd, y + 28, sx, y + 28, sx, y + 70]); g.fill(); }
    return;
  }
  if (p.bounce) { // toldo elástico
    g.fillStyle = '#1d1e22'; g.fillRect(x - 3, y - 4, 5, 34); g.fillRect(x + w - 2, y - 4, 5, 34);
    const n = 6, sw = w / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#efe6d2' : '#b3121d'; poly(g, [x + i * sw, y + Math.sin(i / n * PI) * 7, x + (i + 1) * sw, y + Math.sin((i + 1) / n * PI) * 7, x + (i + 1) * sw, y + 9 + Math.sin((i + 1) / n * PI) * 7, x + i * sw, y + 9 + Math.sin(i / n * PI) * 7]); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y + 14, x + w, y); g.stroke();
    g.fillStyle = '#f2d21b'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText('▲▲', x + w / 2, y + 26);
    return;
  }
  const th = p.slab ? 16 : 11;
  g.fillStyle = vgrad(g, y, y + th, [[0, '#9a7446'], [.25, '#7a5630'], [1, '#33220f']]); g.fillRect(x, y, w, th);
  g.fillStyle = 'rgba(255,235,190,.28)'; g.fillRect(x, y, w, 1.6);
  g.fillStyle = 'rgba(0,0,0,.32)'; for (let xx = x + 38; xx < x + w - 6; xx += 46) g.fillRect(xx, y + 1, 1.4, th - 1);
  if (p.slab) { g.fillStyle = '#2a1b0d'; for (let xx = x + 16; xx < x + w - 10; xx += 72) g.fillRect(xx, y + th, 10, 9); g.fillStyle = vgrad(g, y + th, y + th + 26, [[0, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(x, y + th, w, 26); if (p.cp) { g.fillStyle = '#8affa0'; g.fillRect(x + w - 6, y - 46, 3, 46); poly(g, [x + w - 6, y - 46, x + w - 40, y - 37, x + w - 6, y - 28]); g.fill(); } }
  else { g.fillStyle = '#17181b'; for (const bx of [x + 10, x + w - 10]) { poly(g, [bx - 2, y + th, bx + 2, y + th, bx + (bx < x + w / 2 ? 22 : -22), y + th + 3, bx, y + th + 24]); g.fill(); } }
}
function twTop(g) { // el campanario: pilares, dintel y la esfera del reloj vista por dentro
  const XL = TW.XL, XR = TW.XR, cx = (XL + XR) / 2, cy = GROUND - 226, R = 200;
  for (const [a, b] of [[XL - 30, XL + 18], [XR - 18, XR + 30]]) { g.fillStyle = hgrad(g, a, b, [[0, '#2a2622'], [.45, '#7b7567'], [1, '#2a2622']]); g.fillRect(a, 30, b - a, GROUND - 30); g.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 60; y < GROUND; y += 44) g.fillRect(a, y, b - a, 2); }
  g.fillStyle = vgrad(g, 8, 44, [[0, '#8a8474'], [1, '#3a362f']]); g.fillRect(XL - 44, 8, TW.W + 88, 36);
  g.fillStyle = rgrad(g, cx, cy, 20, R, [[0, '#fff7dc'], [.65, '#eedba4'], [1, '#b3945a']]); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(30,26,20,.3)'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + .26; g.beginPath(); g.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
  g.beginPath(); g.arc(cx, cy, R * .52, 0, TAU); g.stroke();
  g.fillStyle = '#17181b'; for (let i = 0; i < 60; i++) { const a = i * TAU / 60, big = i % 5 === 0; g.save(); g.translate(cx, cy); g.rotate(a); g.fillRect(R - (big ? 40 : 18), big ? -4.5 : -1.2, big ? 30 : 9, big ? 9 : 2.4); g.restore(); }
  g.strokeStyle = '#17181b'; g.lineWidth = 13; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R - 46, 0, TAU); g.stroke();
  const hand = (a, len, w) => { g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = '#121316'; poly(g, [-26, -w, len * .7, -w * .8, len, 0, len * .7, w * .8, -26, w]); g.fill(); g.beginPath(); g.arc(-30, 0, w * 1.5, 0, TAU); g.fill(); g.restore(); };
  hand(-PI / 2 - .12, R * .56, 8); hand(-PI / 2 - .52, R * .84, 5.5);   // las doce menos cinco
  g.fillStyle = '#c9a233'; g.beginPath(); g.arc(cx, cy, 11, 0, TAU); g.fill(); g.fillStyle = '#17181b'; g.beginPath(); g.arc(cx, cy, 5, 0, TAU); g.fill();
}
function twPaint(g, y0, y1) {
  const XL = TW.XL, XR = TW.XR, base = twY(0), wt = Math.max(y0, GROUND + 28), wb = Math.min(y1, base + 330);
  if (wb > wt) {
    g.fillStyle = '#3d2c26'; g.fillRect(XL, wt, TW.W, wb - wt);
    for (let r = Math.floor(wt / 16); r * 16 < wb; r++) { // ladrillo
      const y = r * 16, off = (r % 2) * 22; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(XL, y, TW.W, 1.6);
      for (let x = XL + off; x < XR; x += 44) { g.fillRect(x, y, 1.6, 16); const h = Math.abs(Math.sin(r * 12.9898 + x * 78.233) * 43758.5453) % 1; if (h > .5) { g.fillStyle = h > .8 ? 'rgba(255,190,150,.07)' : 'rgba(0,0,0,.14)'; g.fillRect(x + 2, y + 2, 42, 14); g.fillStyle = 'rgba(0,0,0,.3)'; } }
    }
    g.fillStyle = hgrad(g, XL, XR, [[0, 'rgba(0,0,0,.6)'], [.2, 'rgba(0,0,0,0)'], [.8, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]); g.fillRect(XL, wt, TW.W, wb - wt);
    for (const px of [XL + 300, XL + 600]) { g.fillStyle = hgrad(g, px - 14, px + 14, [[0, '#2c2522'], [.4, '#62584e'], [1, '#241e1b']]); g.fillRect(px - 14, wt, 28, wb - wt); }
    for (let n = 0; ; n++) { const wy = base - 330 - n * 620; if (wy < GROUND + 220) break; if (wy + 130 < y0 || wy - 130 > y1) continue; twWindow(g, XL + 150, wy); twWindow(g, XR - 150, wy); }
    if (y1 > base) { // el sótano de la pólvora
      misSprites(); g.fillStyle = '#0f0b09'; g.fillRect(XL, base, TW.W, 330);
      for (let r = 0; r < 3; r++) for (let x = XL + 6 + (r % 2) * 20; x < XR - 36; x += 41) g.drawImage(MS.keg.c, x, base + 34 + r * 40, 36, 44);
      g.fillStyle = vgrad(g, base, base + 24, [[0, '#8a8474'], [1, '#3a362f']]); g.fillRect(XL, base, TW.W, 24); g.fillStyle = 'rgba(0,0,0,.3)'; for (let x = XL + 30; x < XR; x += 70) g.fillRect(x, base + 2, 1.6, 22);
    }
    for (const [wx, fl] of [[XL - 30, 1], [XR, -1]]) { g.fillStyle = hgrad(g, wx, wx + 30, fl > 0 ? [[0, '#1c1816'], [1, '#6f665c']] : [[0, '#6f665c'], [1, '#1c1816']]); g.fillRect(wx, wt, 30, wb - wt); g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = Math.floor(wt / 40) * 40; y < wb; y += 40) g.fillRect(wx, y, 30, 2); }
  }
  if (y0 < GROUND + 30) twTop(g);
  for (const p of TW.L.plats) if (p.y + 80 > y0 && p.y - 50 < y1) twPlat(g, p);
}

/* ---------- enemigos de la torre ---------- */
function twSpawn(o) {
  const y = twY(o.k);
  if (o.t === 'cuervo') return twCuervo(o.x, y - (o.up || 130));
  const e = spawnEnemy(o.t === 'beef' ? 'shooter' : o.t === 'consp' ? 'runner' : 'walker', o.x, { elev: GROUND - y });
  e.set = castSet(o.t === 'beef' ? 'beefeater' : o.t === 'consp' ? 'conspirador' : 'lord'); if (o.t === 'consp') e.hat = 'capotain';
  e.brief = false; e.keep = true; return e;
}
function twCuervo(x, y) { // cuervo de la Torre: ronda por encima y se lanza en picado
  return mkEnt({ kind: 'cuervo', x, y, w: 44, h: 34, hp: 1.1, pts: 150, fly: true, shadow: false, noDrop: true, active: false, st: 'perch', cd: rnd(.5, 1.4), tw: 17, upd: twCuervoUpd, draw: twCuervoDraw, die: (e, o) => { spawnBlood(e.x, e.y - 17, 12, o.dirx || 1, -.3, 300, 1.2); sparks(e.x, e.y - 17, 10, 220, '24,24,30'); Snd.play('caw'); } });
}
function twCuervoUpd(e, dt) {
  const p = P; e.wing = (e.wing || 0) + dt * 15;
  if (e.st === 'perch') { if (Math.abs(p.x - e.x) < 430 && Math.abs(p.y - 60 - e.y) < 290) { e.st = 'fly'; Snd.play('caw'); } return; }
  if (e.st === 'fly') {
    const tx = p.x + Math.sin(e.t * 1.1 + e.seed) * 170, ty = p.y - 200 + Math.sin(e.t * 1.7 + e.seed) * 24;
    e.vx = approach(e.vx, clamp((tx - e.x) * 2.2, -230, 230), 520 * dt); e.vy = approach(e.vy, clamp((ty - e.y) * 2.2, -210, 210), 520 * dt);
    if ((e.cd -= dt) <= 0 && !p.dead && Math.abs(p.x - e.x) < 280) { e.st = 'wind'; e.w8 = .36; }
  } else if (e.st === 'wind') { // se encoge un instante: aviso del picado
    e.vx *= .9; e.vy = approach(e.vy, -90, 600 * dt);
    if ((e.w8 -= dt) <= 0) { const dx = p.x - e.x, dy = (p.y - 50) - e.y, d = Math.hypot(dx, dy) || 1, v = 500 * DF().shot; e.vx = dx / d * v; e.vy = dy / d * v; e.st = 'dive'; e.dvt = Math.min(.9, d / v + .26); Snd.play('caw'); }
  } else if ((e.dvt -= dt) <= 0) { e.st = 'fly'; e.cd = rnd(1.7, 2.9); }
  e.x = clamp(e.x + (e.vx + e.kx) * dt, TW.XL + 20, TW.XR - 20); e.y += e.vy * dt; e.kx = approach(e.kx, 0, 600 * dt);
  if (Math.abs(e.vx) > 20) e.dir = e.vx < 0 ? -1 : 1;
  if (e.y > TW.fy) kill(e, { fire: true });
}
function twCuervoDraw(g, e) {
  const perch = e.st === 'perch', fl = perch ? 0 : Math.sin(e.wing), tilt = e.st === 'dive' ? Math.atan2(e.vy, Math.abs(e.vx)) : e.st === 'wind' ? -.55 : clamp(e.vy * .002, -.4, .4);
  g.save(); g.translate(e.x, e.y - 17); g.scale(e.dir, 1); g.rotate(tilt + (e.hit > 0 ? .3 : 0));
  g.fillStyle = '#0b0c11'; if (!perch) { poly(g, [-2, -2, -24, -6 - fl * 22, -8, 3]); g.fill(); }
  poly(g, [-12, 0, -31, -4, -32, 5, -14, 6]); g.fill();
  g.fillStyle = '#15161d'; g.beginPath(); g.ellipse(0, 2, 16, 9.5, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(13, -4, 7.5, 0, TAU); g.fill();
  g.fillStyle = '#30323d'; g.beginPath(); g.ellipse(-1, -1, 9, 3.6, -.2, 0, TAU); g.fill();
  g.fillStyle = '#4a4a52'; poly(g, [18, -7, 32, -2, 18, 0]); g.fill();
  g.fillStyle = '#ff3a2a'; g.beginPath(); g.arc(15.5, -6, 1.9, 0, TAU); g.fill();
  g.fillStyle = '#0b0c11'; if (perch) { poly(g, [-10, -4, 9, -5, 3, 9, -15, 7]); g.fill(); g.fillRect(-3, 10, 1.6, 7); g.fillRect(4, 10, 1.6, 7); } else { poly(g, [5, -2, -8, -5 - fl * 28, -26, -2 - fl * 17, -10, 5]); g.fill(); }
  g.restore();
}
function twRoll(x, y, dir) { // barril encendido que alguien deja caer desde arriba
  return mkEnt({ kind: 'rodante', x, y, w: 32, h: 34, hp: .8, pts: 80, noStomp: true, noDrop: true, shw: .7, dirx: dir, rot: 0, tw: 15, onGround: false, upd: twRollUpd, draw: twRollDraw, die: e => { TW.kb = true; explode(e.x, e.y - 16, 104, 7); TW.kb = false; } });
}
function twRollUpd(e, dt) {
  e.vx = e.dirx * 150; moveActor(e, dt); if (e.blocked) e.dirx *= -1; e.rot += e.dirx * dt * 9;
  if (e.landed && onScreen(e)) Snd.play('bonk');
  if (Math.random() < dt * 30) sparks(e.x, e.y - 34, 1, 120, '255,190,80');
  if (e.y > TW.fy - 6 || e.t > 16 || (!P.dead && Math.abs(P.x - e.x) < 26 && P.y - 118 < e.y && P.y > e.y - 30)) kill(e, {});
}
function twRollDraw(g, e) {
  const s = MS.keg; g.save(); g.translate(e.x, e.y - 17); g.rotate(e.rot); g.drawImage(s.c, -15, -19, 30, 37); g.restore();
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = .7 + .3 * Math.sin(e.t * 30); g.drawImage(Soft.fire.c, e.x - 12, e.y - 52, 24, 26); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function twKegBoom(k, byFire) { // barril de la misión que revienta
  if (k.st) return; k.st = 2; TW.lost++; TW.kb = true; explode(k.x, k.y - 22, 150, 12); TW.kb = false;
  if (byFire) { TW.fy -= 70; floatText(k.x, k.y - 90, '¡EL FUEGO DA UN SALTO!', '#ff8a3a', 20); }
}

/* ---------- el modo ---------- */
MODES.torre = {
  vertical: true, indoor: true, ownBoss: true,
  hintT: 'Sube: el fuego no espera · Las galerías tienen techo: busca el hueco · Los toldos rojos te impulsan',
  hintK: 'Sube: el fuego no espera · Las galerías tienen techo: busca el hueco · Los toldos rojos te impulsan · Espacio salta',

  gen(i, D) {
    const len = 2600, XR = len - 20, XL = XR - TW.W, plats = [], ents = [], kegs = [], pk = [], ws = [], movers = [];
    const pl = (k, x, w, o) => plats.push(Object.assign({ k, x: XL + x, y: twY(k), w }, o));
    const gal = (k, side) => pl(k, side === 'R' ? 0 : 260, 640, { slab: true }), stair = (k, side) => pl(k, side === 'R' ? 720 : 20, 160);
    const en = (t, k, x, up) => ents.push({ t, k, x: XL + x, up }), keg = (k, x) => kegs.push({ k, x: XL + x, y: twY(k) });
    const pick2 = (kind, k, x, up) => pk.push({ kind, k, x: XL + x, y: twY(k) - 4 - (up || 0), fl: !!up }), slot = (k, x) => ws.push({ k, x: XL + x, y: twY(k) - 4 });
    // 1 · la escalera
    pl(1, 120, 240); pl(2, 320, 240); pl(3, 520, 240); pl(4, 300, 240); pl(5, 480, 240); pl(6, 640, 200); stair(7, 'R');
    en('lord', 3, 700); en('lord', 5, 520); keg(4, 330); slot(6, 770);
    // 2 · las galerías
    gal(8, 'R'); stair(9, 'L'); gal(10, 'L'); stair(11, 'R'); gal(12, 'R'); stair(13, 'L'); gal(14, 'L');
    en('lord', 8, 330); en('lord', 8, 170); en('beef', 10, 650); en('lord', 10, 500); keg(10, 872); en('consp', 12, 300); en('consp', 12, 130); slot(12, 430);
    en('beef', 14, 790); en('lord', 14, 570); en('cuervo', 14, 700, 170);
    // 3 · el hueco de los contrapesos: montacargas o escalera
    movers.push({ x0: XL + 290, x1: XL + 290, y0: twY(14) - 50, y1: twY(19) + 10, w: 130, per: 6.5, ph: 0 });
    pl(15, 700, 180); pl(16, 520, 180); pl(17, 700, 180); pl(18, 520, 180); pl(19, 440, 300); pl(20, 420, 200); pl(20, 200, 180); pl(21, 60, 200); pl(21, 580, 150); pl(22, 600, 140);
    movers.push({ x0: XL + 755, x1: XL + 755, y0: twY(19) - 46, y1: twY(23) - 6, w: 130, per: 7, ph: .5 });
    pick2('life', 17, 800); keg(21, 100); en('cuervo', 17, 300, 130); en('cuervo', 20, 780, 160); en('lord', 19, 640); slot(19, 490);
    // punto de control
    pl(23, 0, 570, { slab: true, cp: true }); pick2('ammo', 23, 220); pick2('life', 23, 130);
    // 4 · toldos y barriles: por la izquierda, despacio y seguro; por los toldos, deprisa
    pl(24, 40, 160); pl(25, 190, 160); pl(26, 40, 160); pl(27, 190, 160); pl(28, 40, 160); pl(29, 190, 310); stair(30, 'L');
    pl(24, 420, 110, { bounce: true }); pl(26, 560, 200); pl(27, 780, 100, { bounce: true }); pl(29, 560, 220);
    keg(26, 80); slot(26, 670); pick2('life', 29, 830, 50); en('lord', 26, 720); en('cuervo', 27, 450, 110); en('cuervo', 29, 320, 170);
    // 5 · las galerías altas
    gal(31, 'L'); stair(32, 'R'); gal(33, 'R'); stair(34, 'L'); gal(35, 'L'); stair(36, 'R'); gal(37, 'R');
    en('consp', 31, 520); en('consp', 31, 650); en('lord', 31, 800); en('beef', 33, 250); en('lord', 33, 420); en('lord', 33, 340); pick2('ammo', 33, 70);
    en('consp', 35, 600); en('beef', 35, 680); keg(35, 872); slot(35, 500); en('lord', 37, 390); en('lord', 37, 210); en('consp', 37, 120);
    // 6 · la maquinaria
    pl(38, 440, 190); pl(39, 250, 190); pl(40, 60, 190); pl(41, 250, 190); pl(42, 440, 190); pl(43, 630, 190); pl(44, 440, 190); pl(45, 250, 190);
    en('cuervo', 40, 520, 150); en('cuervo', 42, 160, 160); en('cuervo', 44, 720, 130); pick2('life', 43, 730);
    // la esfera
    pl(46, -800, TW.W + 1400, { top: true });
    return { len, seed: D.seed, pits: [], obst: [], spawns: [], picks: [], movers, noArena: true, tw: { XL, XR, plats, ents, kegs, pk, ws } };
  },

  world(L) {
    const T = L.tw, S = [], H = TW.N * TW.S;
    TW.XL = T.XL; TW.XR = T.XR; TW.L = T;
    S.push({ x: T.XL - 300, y: twY(0), w: TW.W + 600, h: 500, ground: true });
    S.push({ x: T.XL - 300, y: GROUND + 28, w: 300, h: H + 400 }, { x: T.XR, y: GROUND + 28, w: 300, h: H + 400 });
    for (const p of T.plats) S.push(p.slab ? { x: p.x, y: p.y, w: p.w, h: 16, ceil: true } : { x: p.x, y: p.y, w: p.w, h: 10, plat: true, bounce: !!p.bounce });
    for (const m of World.movers) S.push(m);
    World.solids = S; World.stage = twStage();
  },

  start(L, cp, D, i) {
    misSprites();
    const T = L.tw, boss = !!(cp && cp.boss), lv = cp ? (boss ? TW.N : cp.lvl) : 0, p = P;
    Object.assign(TW, { fy: boss ? GROUND + 150 : cp ? twY(lv) + 400 : twY(0) + 300, top: false, roll: 2.5, got: cp ? cp.got || 0 : 0, n: T.kegs.length, mis: cp ? cp.mis || 'on' : 'wait', t: cp ? 2 : 0, cpd: lv, kegs: T.kegs.filter(k => k.k > lv).map(k => Object.assign({ st: 0, vx: 0, vy: 0, rot: 0 }, k)) });
    TW.lost = TW.n - TW.got - TW.kegs.length;
    p.x = p.safeX = boss ? World.len - VW * .72 : cp ? T.XL + 300 : T.XL + 200; p.y = twY(lv);
    G.cam = twCamX(); G.camY = clamp(p.y - VH * .6, 0, twY(0) - VH + 84);
    for (const e of T.ents) if (e.k > lv) twSpawn(e);
    for (const k of T.pk) if (k.k > lv || (k.k === lv && cp && !boss)) dropPick(k.kind, k.x, k.y, 0, undefined, k.fl);
    let j = 0; for (const c of weaponPlan(i, G.lvOwn, [0, 1, 2, 3, 4])) if (!p.own[c.wi]) { const s = T.ws[c.x]; if (s.k > lv) dropPick('w', s.x, s.y, 0, c.wi); else dropPick('w', p.x + 90 + 64 * j++, p.y - 4, 0, c.wi); }
    if (!VS.gear) VS.gear = centered(180, 180, 90, 90, g => { g.fillStyle = '#4a3c1c'; g.beginPath(); for (let k = 0; k < 14; k++) { const a = k * TAU / 14; g.lineTo(Math.cos(a - .09) * 86, Math.sin(a - .09) * 86); g.lineTo(Math.cos(a + .09) * 86, Math.sin(a + .09) * 86); g.lineTo(Math.cos(a + .14) * 72, Math.sin(a + .14) * 72); g.lineTo(Math.cos(a + .31) * 72, Math.sin(a + .31) * 72); } g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 5; k++) { const a = k * TAU / 5; g.beginPath(); g.arc(Math.cos(a) * 42, Math.sin(a) * 42, 17, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over'; g.fillStyle = '#7a6430'; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.stroke(); }, 1.5);
  },

  wake(e) { return e.y > P.y - 350 && e.y < P.y + 270; },
  fall(p) { // el fuego: quema y te escupe hacia arriba
    if (p.dead || p.y < TW.fy - 8) return;
    if (p.inv <= 0) hurt(p.x); if (!p.dead) { p.vy = -900; p.onGround = false; p.kx = 0; Snd.play('whoosh'); }
  },
  blast(x, y, R) {
    if (TW.kb && !P.dead && Math.hypot(P.x - x, P.y - 60 - y) < R * .78) hurt(x);
    for (const k of TW.kegs) if (!k.st && Math.hypot(k.x - x, k.y - 22 - y) < R) twKegBoom(k, false);
  },

  camera(dt) {
    const tx = twCamX(), ty = TW.top ? 0 : clamp(P.y - VH * .6, 0, twY(0) - VH + 84);
    G.cam += (tx - G.cam) * Math.min(1, dt * (TW.top ? 2.5 : 6)); G.camY += (ty - G.camY) * Math.min(1, dt * (P.vy < -700 ? 9 : 4.5));
    if (Math.abs(ty - G.camY) < .4) G.camY = ty;
  },

  sim(dt, live) {
    const p = P, lv = twLvl(p.y);
    if (live) {
      TW.t += dt;
      // el fuego sube; nunca se queda a más de media pantalla larga del jugador
      const v = (31 + 10 * clamp(lv / TW.N, 0, 1)) * [.8, 1, 1.18][G.diff];
      if (TW.top) TW.fy = Math.max(GROUND + 150, TW.fy - 70 * dt);
      else { if (TW.t > 3.5) TW.fy -= v * dt; TW.fy = Math.max(GROUND + 150, Math.min(TW.fy, p.y + 430)); }
      // barriles de la misión
      if (TW.mis === 'wait' && TW.t > 4.5) { TW.mis = 'on'; G.banner = { pre: 'LONDRES · 5 DE NOVIEMBRE DE 1605', txt: 'LA CONSPIRACIÓN DE LA PÓLVORA', sub: 'TIRA LOS BARRILES ANTES DE QUE LES LLEGUE EL FUEGO', t: 4, dur: 4 }; Snd.play('bugle'); }
      for (const k of TW.kegs) {
        if (k.st === 1) { k.vy += GRAV * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.rot += dt * 11; if ((k.life -= dt) <= 0) k.st = 3; continue; }
        if (k.st) continue;
        if (TW.fy <= k.y + 6) { twKegBoom(k, true); continue; }
        if (!p.dead && Math.abs(p.x - k.x) < 30 && Math.abs(p.y - k.y) < 34) { // patada: sale por la ventana
          k.st = 1; k.life = 1.3; k.vx = (k.x < (TW.XL + TW.XR) / 2 ? -1 : 1) * 460; k.vy = -420; TW.got++; G.score += Math.round(300 * DF().score);
          floatText(k.x, k.y - 70, `¡FUERA! ${TW.got}/${TW.n}`, '#8affa0', 20); Snd.play('kick'); Snd.play('glass');
        } else if (!TW.seen.keg && Math.abs(p.y - k.y) < 220) { TW.seen.keg = 1; G.hint = { txt: 'BARRIL DE PÓLVORA: tócalo para tirarlo por la ventana. Si le llega el fuego, revienta', t: 7 }; }
      }
      TW.kegs = TW.kegs.filter(k => k.st < 2);
      if (TW.mis === 'on' && TW.got + TW.lost >= TW.n) {
        TW.mis = 'done';
        if (!TW.lost) { p.lives = Math.min(9, p.lives + 1); G.score += Math.round(1500 * DF().score); G.banner = { pre: 'NI UN BARRIL HA ARDIDO', txt: 'REMEMBER, REMEMBER', sub: 'LA CONSPIRACIÓN FRACASA · +1 VIDA', t: 3.2, dur: 3.2 }; Snd.play('clear'); }
      }
      // barriles encendidos que caen de arriba
      if (!TW.top && ((lv > 23.4 && lv < 30.5) || (lv > 37.4 && lv < 45.6)) && (TW.roll -= dt) <= 0) {
        TW.roll = rnd(3.2, 4.4) / DF().shot; const d = Math.random() < .5 ? 1 : -1;
        twRoll(d > 0 ? TW.XL + 50 : TW.XR - 50, Math.max(GROUND + 60, p.y - 440), d); Snd.play('door');
        if (!TW.seen.roll) { TW.seen.roll = 1; G.hint = { txt: 'Caen barriles encendidos: revientan al tocarte. Dispárales de lejos', t: 6 }; }
      }
      // puntos de control y cima
      if (p.onGround && !p.dead) {
        if (TW.cpd < 23 && p.y <= twY(23) + 1 && p.y > twY(24)) { TW.cpd = 23; setCp({ lvl: 23, k: .5, got: TW.got, mis: TW.mis }); }
        if (!TW.top && p.y <= GROUND + 1) { TW.top = true; TW.cpd = TW.N; setCp({ boss: true, lvl: TW.N, k: .97, got: TW.got, mis: TW.mis }); Snd.play('bell'); for (const e of enemies) if (!e.boss && e.y > GROUND + 40) e.dead = true; }
      }
      if (TW.top && !G.bossOn && Math.abs(G.cam - (World.len - VW)) < 6 && G.camY < 3) spawnBoss();
      if (Math.random() < dt * 26 && TW.fy - G.camY < VH + 40) sparks(rnd(TW.XL, TW.XR), TW.fy - rnd(0, 30), 1, 260, '255,170,60');
    }
    for (const e of enemies) if (!e.dead && !e.boss && !e.upd && e.active && e.y > TW.fy + 4) kill(e, { fire: true });
    for (let i = picks.length - 1; i >= 0; i--) if (picks[i].y > TW.fy + 10) picks.splice(i, 1);
  },

  back(g, cam, dt) {
    const off = clamp(150 - G.camY * .05, -80, 150);
    g.drawImage(World.sky.c, -cam * .02, 0, World.sky.w, World.sky.h);
    for (const c of World.clouds) { c.x -= c.v * dt; if (c.x < -c.w) c.x = VW + 200; g.globalAlpha = c.a; g.drawImage(c.s.c, c.x, c.y, c.w, c.w * .24); }
    g.globalAlpha = 1; g.save(); g.translate(0, off); World.far.draw(g, cam); g.fillStyle = World.T.far; g.fillRect(0, VH - 150, VW, 400); g.restore();
    g.fillStyle = rgba(World.T.haze, .25); g.fillRect(0, 0, VW, VH);
  },

  under(g, dt) { // maquinaria del reloj, péndulo y barriles
    const XL = TW.XL, cy = G.camY, vis = y => y > cy - 320 && y < cy + VH + 320, s = VS.gear, t = G.t;
    const gear = (x, y, sc, sp) => { if (!vis(y)) return; g.save(); g.translate(x, y); g.rotate(t * sp); g.globalAlpha = .85; g.drawImage(s.c, -s.px * sc, -s.py * sc, s.w * sc, s.h * sc); g.restore(); };
    for (const [k, x] of [[17.6, 250], [27.4, 660], [41.5, 760]]) { const y = twY(k); gear(XL + x, y, 1.5, .35); gear(XL + x + 172, y - 62, .8, -.66 - .0001); gear(XL + x - 120, y + 128, .6, -.875); }
    const py = twY(22.6), a = Math.sin(t * 1.9) * .2, L = 500;
    if (vis(py + L / 2)) { const bx = XL + 470 + Math.sin(a) * L, by = py + Math.cos(a) * L; g.strokeStyle = '#1d1a17'; g.lineWidth = 6; g.beginPath(); g.moveTo(XL + 470, py); g.lineTo(bx, by); g.stroke(); g.fillStyle = rgrad(g, bx - 10, by - 10, 4, 40, [[0, '#f0d27a'], [.6, '#a37a26'], [1, '#4f340c']]); g.beginPath(); g.arc(bx, by, 36, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.stroke(); }
    if (cy < 520) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .22 + .04 * Math.sin(t * 2); g.drawImage(Soft.glow.c, (XL + TW.XR) / 2 - 330, GROUND - 556, 660, 660); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    const ks = MS.keg;
    for (const k of TW.kegs) {
      if (!vis(k.y)) continue;
      g.save(); g.translate(k.x, k.y - 22); if (k.st === 1) g.rotate(k.rot); g.drawImage(ks.c, -18, -22, 36, 44); g.restore();
      if (!k.st) { const bob = Math.sin(t * 5 + k.x) * 4; g.fillStyle = '#f2d21b'; poly(g, [k.x - 9, k.y - 66 + bob, k.x + 9, k.y - 66 + bob, k.x, k.y - 54 + bob]); g.fill(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .25 + .15 * Math.sin(t * 5); g.drawImage(Soft.glow.c, k.x - 40, k.y - 62, 80, 80); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    }
  },

  front(g) { // el fuego
    const fy = TW.fy, t = G.t; if (fy - G.camY > VH + 140) return;
    g.fillStyle = vgrad(g, fy - 40, fy + 320, [[0, 'rgba(255,190,50,0)'], [.14, 'rgba(255,170,40,.93)'], [.42, '#e0460a'], [1, '#5a0a00']]); g.fillRect(TW.XL - 30, fy - 40, TW.W + 60, VH + 200);
    g.globalCompositeOperation = 'lighter';
    for (let x = TW.XL - 20; x < TW.XR + 30; x += 44) { const h = 96 + 46 * Math.sin(t * 7 + x * .05) + 28 * Math.sin(t * 13 + x * .11); g.drawImage(Soft.fire.c, x - 52, fy - h, 112, h + 70); }
    g.globalAlpha = .5; g.drawImage(Soft.glow.c, TW.XL - 200, fy - 260, TW.W + 400, 420); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },

  screen(g) { // resplandor cuando el fuego aprieta
    const d = TW.fy - P.y, k = clamp(1 - d / 430, 0, 1); if (k <= 0 || TW.top) { if (TW.top) { g.fillStyle = vgrad(g, VH - 90, VH, [[0, 'rgba(255,90,20,0)'], [1, 'rgba(255,90,20,.3)']]); g.fillRect(0, VH - 90, VW, 90); } return; }
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = vgrad(g, VH * .3, VH, [[0, 'rgba(255,80,10,0)'], [1, `rgba(255,80,10,${.42 * k})`]]); g.fillRect(0, VH * .3, VW, VH * .7); g.restore();
    if (d < 170 && Math.floor(G.t * 6) % 2) { g.font = '24px ' + FONT; g.textAlign = 'center'; g.fillStyle = '#ffdf7a'; g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 4; g.strokeText('¡EL FUEGO! ¡SUBE!', VW / 2, VH - 60); g.fillText('¡EL FUEGO! ¡SUBE!', VW / 2, VH - 60); }
  },

  progress() { return clamp(twLvl(P.y) / TW.N, 0, 1); },
  label() { return TW.top ? '' : `EL FUEGO A ${Math.max(0, Math.round((TW.fy - P.y) / 28))} M` + (TW.mis === 'on' ? ` · BARRILES ${TW.got}/${TW.n}` : ''); }
};
