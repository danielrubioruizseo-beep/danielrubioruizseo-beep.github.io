'use strict';
/* LEGISLATURA Z · emboscadas (ventanas, portales, alcantarillas), trampas y plataformas móviles */

const traps = [], holes = [];
const STAMP_TXT = { madrid: 'DENEGADO', paris: 'REFUSÉ', londres: 'DENIED', washington: 'VETOED', tokio: '却下' };
const HZ = {};   // sprites, se crean la primera vez que hacen falta
function hzSprites() {
  if (HZ.barrel) return;
  HZ.barrel = spr(38, 54, g => {
    g.fillStyle = hgrad(g, 2, 36, [[0, '#5a0d10'], [.35, '#d0312d'], [.7, '#a3181c'], [1, '#3d0709']]); rr(g, 2, 3, 34, 49, 4); g.fill();
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(2, 16, 34, 3); g.fillRect(2, 36, 34, 3); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(2, 14.5, 34, 1.5); g.fillRect(2, 34.5, 34, 1.5);
    g.fillStyle = '#f2d21b'; poly(g, [19, 19, 28, 34, 10, 34]); g.fill(); g.fillStyle = '#18181a'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('!', 19, 33);
    g.fillStyle = '#2a0406'; g.beginPath(); g.ellipse(19, 4, 16, 3.4, 0, 0, TAU); g.fill(); tex(g, 0, 0, 38, 54, 1);
  });
  HZ.mine = spr(34, 36, g => { // urna con sorpresa
    g.strokeStyle = '#15161a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(25, 12); g.lineTo(29, 1); g.stroke();
    g.fillStyle = vgrad(g, 10, 36, [[0, 'rgba(190,215,225,.9)'], [1, 'rgba(90,110,125,.95)']]); g.fillRect(3, 12, 28, 23);
    g.fillStyle = '#e8e2d0'; g.fillRect(7, 22, 9, 11); g.fillRect(15, 25, 10, 8); g.fillStyle = '#d9c36a'; g.fillRect(19, 20, 8, 6);
    g.fillStyle = '#2a2c30'; g.fillRect(1, 9, 32, 5); g.fillStyle = '#08080a'; g.fillRect(10, 10.5, 14, 2);
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; g.strokeRect(3.5, 12.5, 27, 22);
    g.fillStyle = '#b3121d'; g.fillRect(5, 15, 24, 5); g.fillStyle = '#f2ecdd'; g.font = 'bold 5px sans-serif'; g.textAlign = 'center'; g.fillText('VOTE', 17, 19.2);
  });
  HZ.lid = spr(56, 20, g => {
    g.fillStyle = vgrad(g, 0, 20, [[0, '#5a5d63'], [1, '#1c1d20']]); g.beginPath(); g.ellipse(28, 10, 27, 8.5, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1; g.beginPath(); g.ellipse(28, 10, 21, 6, 0, 0, TAU); g.moveTo(7, 10); g.lineTo(49, 10); g.moveTo(18, 5); g.lineTo(38, 15); g.moveTo(38, 5); g.lineTo(18, 15); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(28, 9.4, 26.4, 8, 0, PI, TAU); g.stroke();
  });
  HZ.stamp = spr(96, 92, g => { // cabeza del sello
    g.fillStyle = hgrad(g, 30, 66, [[0, '#2a2c30'], [.4, '#8a8f97'], [1, '#33363b']]); g.fillRect(34, 0, 28, 30);
    g.fillStyle = vgrad(g, 26, 78, [[0, '#4a4d54'], [.5, '#2c2e33'], [1, '#17181b']]); rr(g, 2, 26, 92, 52, 5); g.fill();
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(4, 28, 88, 2.5);
    g.fillStyle = '#e6c21a'; g.save(); g.beginPath(); g.rect(4, 62, 88, 12); g.clip(); g.fillRect(4, 62, 88, 12); g.fillStyle = '#18181a'; for (let x = -10; x < 100; x += 18) { poly(g, [x, 74, x + 9, 74, x + 19, 62, x + 10, 62]); g.fill(); } g.restore();
    g.fillStyle = vgrad(g, 78, 92, [[0, '#c4161c'], [1, '#5a060a']]); g.fillRect(0, 78, 96, 14); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, 78, 96, 1.5);
    tex(g, 0, 0, 96, 92, 1);
  });
}

/* ---------- plataformas móviles ---------- */
function updMovers(dt) {
  for (const s of World.movers) {
    const m = s.mover; m.t = (m.t || 0) + dt;
    const u = .5 - .5 * Math.cos((m.t / m.per + (m.ph || 0)) * TAU), nx = lerp(m.x0, m.x1, u), ny = lerp(m.y0, m.y1, u);
    s.dx = nx - s.x; s.dy = ny - s.y; s.x = nx; s.y = ny;
  }
  const carry = a => { const s = a.on; if (s && s.mover && a.onGround) { a.x += s.dx; a.y = s.y; } };
  if (P) carry(P);
  for (const e of enemies) if (e.active && !e.fly && !e.win) carry(e);
  for (const k of picks) carry(k);
}
function drawMovers(g) {
  for (const s of World.movers) {
    if (s.x + s.w < G.cam - 40 || s.x > G.cam + VW + 40) continue;
    if (MD && MD.vertical && (s.y < G.camY - 60 || Math.min(s.mover.y0, s.mover.y1) - 90 > G.camY + VH)) continue;
    g.strokeStyle = 'rgba(20,22,26,.85)'; g.lineWidth = 2; g.beginPath();
    const ty = MD && MD.vertical ? Math.min(s.mover.y0, s.mover.y1) - 90 : -20;
    g.moveTo(s.x + 8, s.y); g.lineTo(s.x + 8, ty); g.moveTo(s.x + s.w - 8, s.y); g.lineTo(s.x + s.w - 8, ty); g.stroke();
    g.strokeStyle = '#8f959d'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(s.x + 8, s.y - 40); g.lineTo(s.x + s.w - 8, s.y - 40); g.stroke();
    g.fillStyle = vgrad(g, s.y, s.y + 13, [[0, '#b08a56'], [.5, '#8a6638'], [1, '#3d2c17']]); g.fillRect(s.x, s.y, s.w, 13);
    g.fillStyle = '#e6c21a'; g.fillRect(s.x, s.y, s.w, 3); g.fillStyle = '#18181a'; for (let x = 6; x < s.w - 6; x += 20) g.fillRect(s.x + x, s.y, 9, 3);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(s.x, s.y + 13, s.w, 3);
    g.fillStyle = '#2a2c30'; g.fillRect(s.x + 4, s.y - 6, 8, 6); g.fillRect(s.x + s.w - 12, s.y - 6, 8, 6);
  }
}

/* ---------- trampas ---------- */
const trapNear = tr => tr.x > G.cam - 120 && tr.x < G.cam + VW + 120;
function seen(k, txt) { if (!G.seen[k]) { G.seen[k] = 1; G.hint = { txt, t: 6.5 }; } }
function fuse(tr, t) { if (tr.kind === 'barrel' || tr.kind === 'mine') tr.fuse = Math.min(tr.fuse || 9, t); }
function trapBlast(x, y, R) { for (const tr of traps) if (Math.hypot(tr.x - x, GROUND - 24 - y) < R + 20) fuse(tr, rnd(.1, .2)); }   // reacción en cadena
function trapBox(tr) { return tr.kind === 'barrel' ? [tr.x - 16, GROUND - 50, tr.x + 16, GROUND] : tr.kind === 'mine' ? [tr.x - 15, GROUND - 26, tr.x + 15, GROUND] : null; }
function trapRay(ox, oy, dx, dy, max) { // bidón o urna más cercanos en la línea de tiro
  let best = null;
  for (const tr of traps) { const b = trapBox(tr); if (!b) continue; const t = rayBox(ox, oy, dx, dy, b[0], b[1], b[2], b[3]); if (t !== null && t < max) { max = t; best = tr; } }
  return best ? { tr: best, t: max } : null;
}
function hitTrap(tr, dmg, x, y) { tr.hp -= dmg; sparks(x, y, 3, 260, '255,200,120'); if (tr.kind === 'mine' || tr.hp <= 0) fuse(tr, .06); }
function trapTarget(p) { // puntería con premio: si hay un bidón rodeado de zombis, se le apunta a él
  let best = null, bn = 1;
  for (const tr of traps) {
    if (tr.kind !== 'barrel' || tr.fuse || !trapNear(tr)) continue;
    const d = tr.x - p.x; if (Math.abs(d) < 175 || Math.abs(d) > 560 || (d < 0 && d < -400)) continue;
    let n = 0; for (const e of enemies) if (e.active && !e.dead && !e.win && !e.fling && Math.abs(e.x - tr.x) < 120 && e.y > GROUND - 90) n += e.kind === 'tank' || e.kind === 'aforado' ? 2 : 1;
    if (n > bn) { bn = n; best = tr; }
  }
  return best ? { x: best.x, y: GROUND - 2, h: 46 } : null;
}
function blowTrap(tr) {
  const barrel = tr.kind === 'barrel', R = barrel ? 150 : 112, y = GROUND - 26;
  if (!P.dead && Math.abs(P.x - tr.x) < R * .6 && P.y > GROUND - 120) hurt(tr.x);
  explode(tr.x, y, R, barrel ? 16 : 11);
  if (!barrel) for (let i = 0; i < 9; i++) gibs.push({ img: pick(Props.notes), note: true, x: tr.x, y: y - 6, vx: rnd(-260, 260), vy: rnd(-520, -200), rot: rnd(TAU), vr: rnd(-6, 6), sc: 1, gy: GROUND + rnd(0, 50), bn: 0, life: 6, ph: rnd(TAU) });
}
function stampY(tr) { // base de la cabeza del sello y fase del ciclo
  const c = tr.t % 3.3, top = GROUND - 205;
  if (c < 1.5) return [top, 'rest', c / 1.5];
  if (c < 1.95) return [top + Math.sin(c * 70) * 2.5, 'warn', (c - 1.5) / .45];
  if (c < 2.07) { const k = (c - 1.95) / .12; return [lerp(top, GROUND, k * k), 'drop', k]; }
  if (c < 2.5) return [GROUND, 'hold', (c - 2.07) / .43];
  const k = (c - 2.5) / .8; return [lerp(GROUND, top, k * k * (3 - 2 * k)), 'rise', k];
}
function updTraps(dt) {
  for (let i = traps.length - 1; i >= 0; i--) {
    const tr = traps[i];
    if (tr.x < G.cam - 320) { traps.splice(i, 1); continue; }
    if (!trapNear(tr)) continue;
    tr.t += dt;
    if (tr.kind === 'barrel' || tr.kind === 'mine') {
      if (tr.kind === 'mine' && !tr.fuse) {
        if (Math.abs(P.x - tr.x) < 330) seen('mine', 'URNA-BOMBA: sáltala o reviéntala de lejos');
        if (!P.dead && Math.abs(P.x - tr.x) < 42 && P.y > GROUND - 44) { tr.fuse = .2; Snd.play('beep'); }
      }
      if (tr.fuse && (tr.fuse -= dt) <= 0) { traps.splice(i, 1); blowTrap(tr); }
    } else if (tr.kind === 'zap') {
      const c = tr.t % 3.2, on = c >= 2;
      if (Math.abs(P.x - tr.x) < 360) seen('zap', 'CABLE SUELTO: cruza cuando se apague o salta el charco');
      if (c >= 1.5 && !on && Math.random() < dt * 14) sparks(tr.x - tr.w / 2 + 8, GROUND - 6, 2, 200, '170,220,255');
      if (on) {
        if ((tr.snd = (tr.snd || 0) - dt) <= 0) { tr.snd = .5; Snd.play('zap'); }
        if (Math.random() < dt * 30) sparks(tr.x + rnd(-.5, .5) * tr.w, GROUND + 4, 1, 240, '170,220,255');
        if (!P.dead && P.onGround && P.y >= GROUND - 2 && Math.abs(P.x - tr.x) < tr.w / 2 + 4) hurt(tr.x);
        for (const e of enemies) {
          if (!e.active || e.dead || e.dying || e.boss || e.fly || e.win || !e.onGround || e.y < GROUND - 2 || Math.abs(e.x - tr.x) > tr.w / 2 + 6) continue;
          e.hp -= 9 * dt; e.stag = .25; if (Math.random() < dt * 12) sparks(e.x, e.y - rnd(20, 100), 2, 260, '170,220,255');
          if (e.hp <= 0) kill(e, { fire: true, power: .9 });
        }
      } else tr.snd = 0;
    } else if (tr.kind === 'stamp') {
      const [y, ph] = stampY(tr);
      if (Math.abs(P.x - tr.x) < 380) seen('stamp', 'EL SELLO: pasa justo después del golpe');
      if ((ph === 'drop' || (ph === 'hold' && tr.ph !== 'hold')) && !P.dead && Math.abs(P.x - tr.x) < 55 && P.y - 116 < y && P.y > GROUND - 150) hurt(tr.x + (P.x < tr.x ? 30 : -30));
      if (ph === 'hold' && tr.ph !== 'hold') { // golpe
        let n = 0;
        for (const e of enemies) {
          if (!e.active || e.dead || e.dying || e.boss || e.fly || e.win || Math.abs(e.x - tr.x) > 44 + e.w / 2 || e.y < GROUND - 70) continue;
          if (e.kind === 'tank') damage(e, 12, e.x, e.y - e.h, 0, { pierce: true }); else { kill(e, { power: .7, dirx: e.x < tr.x ? -1 : 1 }); n++; }
        }
        if (n) floatText(tr.x, GROUND - 120, STAMP_TXT[World.id], '#ff5a4a', 24);
        shake(8); Snd.play('stomp');
        for (let k = 0; k < 6; k++) puff(Soft.smoke, tr.x + rnd(-50, 50), GROUND, { size: 20, grow: 60, life: .5, a: .5, vx: rnd(-120, 120), vy: -20 });
        if (!tr.inked) { tr.inked = true; const x = tr.x, txt = STAMP_TXT[World.id]; World.stage.bake(x, 90, g => { g.translate(x, GROUND + 30); g.scale(1, .42); g.rotate(-.06); g.globalAlpha = .62; g.strokeStyle = g.fillStyle = '#c4161c'; g.lineWidth = 5; g.strokeRect(-76, -34, 152, 54); g.font = 'bold 36px Impact, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillText(txt, 0, 8, 138); }, true); }
      }
      tr.ph = ph;
    }
  }
}
function drawTrapsBack(g) {
  hzSprites();
  for (const h of holes) { // alcantarillas
    if (h.x < G.cam - 60 || h.x > G.cam + VW + 60) continue;
    const near = !h.on && Math.abs(P.x - h.x) < 430, j = near ? Math.sin(G.t * 38) * 1.4 : 0;
    g.fillStyle = '#060607'; g.beginPath(); g.ellipse(h.x, GROUND + 10, 29, 9.5, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,150,150,.4)'; g.lineWidth = 1.5; g.stroke();
    if (!h.on) { g.drawImage(HZ.lid.c, h.x - 28, GROUND + j, 56, 20); if (near && Math.random() < .06) puff(Soft.smoke, h.x + rnd(-20, 20), GROUND + 6, { size: 12, grow: 40, life: .6, a: .35, vy: -50 }); }
    else { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .25; g.drawImage(Soft.glow.c, h.x - 34, GROUND - 6, 68, 30); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }
  for (const tr of traps) {
    if (!trapNear(tr)) continue;
    if (tr.kind === 'barrel') { const s = HZ.barrel, j = tr.fuse ? rnd(-1.5, 1.5) : 0; g.drawImage(s.c, tr.x - 19 + j, GROUND + 5 - 54, 38, 54); if (tr.fuse) { g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.fire.c, tr.x - 20, GROUND - 74, 40, 40); g.globalCompositeOperation = 'source-over'; } }
    else if (tr.kind === 'mine') {
      g.drawImage(HZ.mine.c, tr.x - 17, GROUND + 5 - 36, 34, 36);
      const bl = tr.fuse ? Math.floor(G.t * 18) % 2 : Math.floor(G.t * 2.2 + tr.x) % 2;
      if (bl) { g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.glow.c, tr.x + 2, GROUND - 42, 20, 20); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ff3a2a'; g.fillRect(tr.x + 10.5, GROUND - 33, 3, 3); }
    } else if (tr.kind === 'zap') {
      const x0 = tr.x - tr.w / 2, c = tr.t % 3.2;
      g.save(); g.translate(tr.x, GROUND + 12); g.scale(1, .16); g.fillStyle = 'rgba(70,110,150,.5)'; g.beginPath(); g.arc(0, 0, tr.w / 2 + 8, 0, TAU); g.fill(); g.strokeStyle = 'rgba(210,235,255,.35)'; g.lineWidth = 6; g.stroke(); g.restore();
      g.fillStyle = hgrad(g, x0 - 22, x0 - 8, [[0, '#4a4d54'], [1, '#1c1d20']]); g.fillRect(x0 - 22, GROUND - 96, 14, 102);   // caja de registro reventada
      g.fillStyle = '#e6c21a'; g.fillRect(x0 - 22, GROUND - 70, 14, 14); g.fillStyle = '#18181a'; poly(g, [x0 - 15, GROUND - 68, x0 - 10, GROUND - 59, x0 - 20, GROUND - 59]); g.fill();
      g.strokeStyle = '#0c0c0e'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 10, GROUND - 88); g.quadraticCurveTo(x0 + 26, GROUND - 92, x0 + 10 + Math.sin(G.t * 3) * 3, GROUND - 4); g.stroke();
      if (c >= 1.5) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = c >= 2 ? 1 : .5 * Math.random(); g.drawImage(Soft.plasma.c, x0 - 6, GROUND - 22, 34, 34); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    } else if (tr.kind === 'stamp') {
      const [y, ph, k] = stampY(tr), top = GROUND - 312;
      for (const s of [-1, 1]) { const x = tr.x + s * 66; g.fillStyle = hgrad(g, x - 6, x + 6, [[0, '#6a6d73'], [.5, '#3a3d43'], [1, '#17181b']]); g.fillRect(x - 6, top, 12, GROUND + 6 - top); g.fillStyle = '#e6c21a'; g.fillRect(x - 6, GROUND - 40, 12, 12); }
      g.fillStyle = vgrad(g, top - 4, top + 18, [[0, '#5a5d63'], [1, '#1c1d20']]); g.fillRect(tr.x - 78, top - 4, 156, 20);
      g.fillStyle = ph === 'warn' ? '#ff3a2a' : '#5a0d10'; g.beginPath(); g.arc(tr.x, top - 8, 6, PI, TAU); g.fill();
      if (ph === 'warn') { g.globalCompositeOperation = 'lighter'; g.drawImage(Soft.glow.c, tr.x - 30, top - 38, 60, 60); g.globalCompositeOperation = 'source-over'; }
      const a = ph === 'rest' ? .18 : ph === 'warn' ? .22 + .4 * k : .7;                       // sombra: avisa de dónde cae
      g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(tr.x, GROUND + 10, 52, 9, 0, 0, TAU); g.fill();
      if (ph === 'warn') { g.strokeStyle = `rgba(255,60,40,${.4 + .5 * k})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(tr.x, GROUND + 10, 52, 9, 0, 0, TAU); g.stroke(); }
    }
  }
  drawMovers(g);
}
function drawTrapsFront(g) {
  for (const tr of traps) {
    if (!trapNear(tr)) continue;
    if (tr.kind === 'stamp') {
      const y = stampY(tr)[0], top = GROUND - 312, s = HZ.stamp;
      g.fillStyle = hgrad(g, tr.x - 9, tr.x + 9, [[0, '#3a3d43'], [.45, '#b8bdc5'], [1, '#4a4d54']]); g.fillRect(tr.x - 8, top + 12, 16, Math.max(0, y - 80 - top));
      g.drawImage(s.c, tr.x - 48, y - 92, 96, 92);
      g.fillStyle = '#f2ecdd'; g.font = 'bold 17px Impact, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillText(STAMP_TXT[World.id], tr.x, y - 39, 84);
    } else if (tr.kind === 'zap' && tr.t % 3.2 >= 2) { // arcos sobre el charco
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      g.globalAlpha = .5; g.drawImage(Soft.plasma.c, tr.x - tr.w / 2 - 20, GROUND - 26, tr.w + 40, 56); g.globalAlpha = 1;
      for (let i = 0; i < 4; i++) {
        let x = tr.x - tr.w / 2 + rnd(0, 16), y = GROUND + rnd(-2, 14); g.beginPath(); g.moveTo(x, y);
        while (x < tr.x + tr.w / 2) { x += rnd(10, 24); g.lineTo(x, GROUND + rnd(-16, 16)); }
        g.strokeStyle = 'rgba(120,190,255,.55)'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#f2fbff'; g.lineWidth = 1.5; g.stroke();
      }
      g.restore();
    }
  }
}

/* ---------- emboscadas: enemigos que salen de ventanas, portales y alcantarillas ---------- */
function openSrc(type, s) {
  s.on = true;
  if (type === 'win') {
    seen('win', '¡DESDE LAS VENTANAS! El personaje apunta hacia arriba él solo');
    World.stage.bake(s.x, s.w, g => { g.fillStyle = '#06070a'; g.fillRect(s.x - s.w / 2 + 1, s.top + 1, s.w - 2, s.bot - s.top - 2); });
    for (let i = 0; i < 7; i++) gibs.push({ img: Props.shell, x: s.x + rnd(-.5, .5) * s.w, y: rnd(s.top, s.bot), vx: rnd(-90, 90), vy: rnd(-160, 40), rot: rnd(TAU), vr: rnd(-16, 16), sc: 1, gy: GROUND + rnd(0, 30), bn: 0, small: true, life: 3 });
    sparks(s.x, (s.top + s.bot) / 2, 10, 280, '200,230,255'); Snd.play('glass');
  } else if (type === 'door') {
    seen('door', '¡SALEN DE LOS PORTALES!');
    World.stage.bake(s.x, s.w, g => {
      g.fillStyle = vgrad(g, s.top, WALL_BASE, [[0, '#020203'], [1, '#101014']]); g.beginPath(); g.moveTo(s.x - s.w / 2, WALL_BASE); g.lineTo(s.x - s.w / 2, s.top + 8);
      for (let x = -s.w / 2; x <= s.w / 2; x += s.w / 7) g.lineTo(s.x + x, s.top + (Math.round(x) % 2 ? 0 : 12)); g.lineTo(s.x + s.w / 2, WALL_BASE); g.closePath(); g.fill();
    });
    for (let i = 0; i < 7; i++) puff(Soft.smoke, s.x + rnd(-.4, .4) * s.w, rnd(s.top + 30, WALL_BASE), { size: 26, grow: 70, life: rnd(.5, .9), a: .6, vx: rnd(-60, 60), vy: -30 });
    sparks(s.x, WALL_BASE - 60, 14, 340, '190,150,100'); shake(6); Snd.play('door');
  } else {
    seen('hole', '¡SALEN DE LAS ALCANTARILLAS!');
    hzSprites(); gibs.push({ img: HZ.lid, x: s.x, y: GROUND, vx: rnd(-140, 140), vy: -560, rot: 0, vr: rnd(-9, 9), sc: 1, gy: GROUND + rnd(18, 46), bn: 0, small: true, life: 4 });
    for (let i = 0; i < 4; i++) puff(Soft.smoke, s.x + rnd(-14, 14), GROUND + 4, { size: 22, grow: 70, life: .7, a: .5, vy: -90 });
    shake(3); Snd.play('lid');
  }
}
function ambReady(e, dt) { // ¿le toca salir ya a este enemigo escondido?
  const a = e.amb, s = a.src;
  if (s.x < G.cam - 80) { e.dead = true; return false; }
  if (!s.on) { if (P.dead || s.x > G.cam + VW - 30 || P.x < s.x - a.trig) return false; openSrc(a.type, s); }
  if ((a.delay -= dt) > 0) return false;
  e.amb = null; e.x = s.x + (a.type === 'win' ? 0 : rnd(-8, 8));
  if (a.type === 'win') { e.win = s; e.wm = a.mode; e.wt = 0; e.y = s.bot + s.drop; e.cd = rnd(.5, .9); }
  else { e.emerge = e.emT = a.type === 'door' ? .5 : .75; e.em = a.type; e.y = GROUND; if (onScreen(e)) Snd.play('groan', 1.2); }
  return true;
}
function updWin(e, dt) { // asomado a una ventana: o tira sobres o se descuelga a la calle
  const s = e.win; e.wt += dt; if (Math.abs(P.x - e.x) > 6) e.dir = P.x < e.x ? -1 : 1; e.onGround = true;
  if (e.wm === 'jump') {
    e.y = s.bot + s.drop * (1 - clamp(e.wt / .5, 0, 1) * .75);
    if (e.wt > .6) { e.win = null; e.y = s.bot - 2; e.vy = -310; e.kx = e.dir * rnd(140, 230); e.onGround = false; e.dropIn = true; }
    return;
  }
  if (e.stag > 0 || P.dead) return;
  e.cd -= dt;
  if (e.cd <= 0 && e.atk <= 0 && Math.abs(P.x - e.x) < 640) { e.atk = 1; e.adur = .55; e.fired = false; e.cd = rnd(1.8, 2.7) - G.li * .1; }
  if (e.atk > 0 && !e.fired && e.atk < .3) { e.fired = true; fireEnemy(e); }
}
function defenestrate(e, o) { // muere en la ventana: cae a la calle y revienta abajo
  const s = e.win; e.win = null; e.dead = false; e.hp = .01; e.fling = 1; e.fly = false; e.rot = 0; e.rv = (o && o.dirx || 1) * rnd(5, 9);
  e.y = s.bot + Math.min(s.drop, 30); e.kx = rnd(-110, 110); e.vy = -240; e.onGround = false; e.atk = 0;
  G.score += 100; floatText(e.x, s.top - 6, 'DEFENESTRADO +100', '#ffb347', 15);
}
function drawWin(g, e) {
  const s = e.win, m = s.rail ? 15 : 0;
  g.save(); g.beginPath(); g.rect(s.x - s.w / 2 - m, s.top - (m ? 8 : 0), s.w + m * 2, s.bot - s.top + (m ? 8 : 0)); g.clip();
  g.globalAlpha = clamp(e.wt / .25, 0, 1); drawZombie(g, e); g.restore(); g.globalAlpha = 1;
  if (s.rail) { // barandilla del balcón por delante
    const x0 = s.x - s.w / 2 - 14, w = s.w + 28, y = s.bot - 36;
    g.strokeStyle = '#111215'; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i <= w; i += 5) { g.moveTo(x0 + i, y); g.lineTo(x0 + i, y + 36); } g.stroke();
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0 - 2, y); g.lineTo(x0 + w + 2, y); g.moveTo(x0 - 2, y + 33); g.lineTo(x0 + w + 2, y + 33); g.stroke();
  }
}
function drawEmerge(g, e) {
  const k = 1 - e.emerge / e.emT;
  g.save();
  if (e.em === 'door') { g.globalAlpha = clamp(.15 + k * 1.5, 0, 1); g.translate(0, lerp(WALL_BASE + 4 - GROUND, 0, k)); }
  else { g.beginPath(); g.rect(e.x - 70, -40, 140, GROUND + 50); g.clip(); g.translate(0, lerp(124, 0, k * k * (3 - 2 * k))); }
  drawZombie(g, e); g.restore(); g.globalAlpha = 1;
}

/* reparte por el nivel lo que pidió genLevel: trampas y enemigos escondidos */
function setupHazards(L, cp, li) {
  traps.length = 0; holes.length = 0; hzSprites();
  for (const s of World.wins) s.on = s.used = false;
  for (const s of World.doors) s.on = s.used = false;
  const minX = cp ? cp.x + 330 : 0, maxX = L.len - 1500;
  for (const t of L.traps || []) if (t.x > minX) traps.push({ kind: t.kind, x: t.x, t: t.ph || 0, hp: 2.2, w: 118 });
  const near = (list, x, n, R) => list.filter(s => !s.used && s.x > Math.max(minX, 520) && s.x < maxX && Math.abs(s.x - x) < R).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, n);
  const hide = (kind, type, src, trig, delay, mode) => { const e = spawnEnemy(kind, src.x); e.amb = { type, src, trig, delay, mode }; return e; };
  const fast = () => li > 0 && Math.random() < .25 + li * .08 ? 'runner' : 'walker';
  for (const a of L.amb || []) {
    if (a.x <= minX || a.x > maxX) continue;
    let type = a.type, n = a.n;
    if (type === 'win') {
      const ws = near(World.wins, a.x, n, 560).sort((p, q) => q.x - p.x);
      if (!ws.length) type = 'hole';
      ws.forEach((s, k) => { s.used = true; if (k < a.snipers) hide('thrower', 'win', s, rnd(390, 480), .22, 'snipe'); else hide(fast(), 'win', s, Math.random() < .3 ? -70 : rnd(150, 250), .1, 'jump'); });
    }
    if (type === 'door') {
      const d = near(World.doors, a.x, 1, 520)[0];
      if (!d) type = 'hole'; else { d.used = true; const trig = rnd(230, 300); for (let k = 0; k < n; k++) hide(fast(), 'door', d, trig, .15 + k * .5); }
    }
    if (type === 'hole') {
      let x = a.x; const bad = q => World.overPit(q - 44) || World.overPit(q + 44) || World.solids.some(s => !s.ground && q + 44 > s.x && q - 44 < s.x + s.w) || traps.some(t => Math.abs(t.x - q) < 110) || holes.some(h => Math.abs(h.x - q) < 120);
      for (let k = 0; k < 8 && bad(x); k++) x += 70;
      if (bad(x) || x > maxX) continue;
      const h = { x, on: false }; holes.push(h); const trig = rnd(150, 210);
      for (let k = 0; k < Math.min(n, 3); k++) hide(fast(), 'hole', h, trig, .3 + k * .6);
    }
  }
}
