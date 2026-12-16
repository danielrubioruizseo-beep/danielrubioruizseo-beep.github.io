'use strict';
// Arte procedural: sillería, ventanales, cielo nocturno, mapas de luz y objetos del escenario.

const ART = { S: 1, CH: 384, CT: 8, chunks: new Map(), frame: 0 };
const SPR = {}, SKY = {};

const WALL_HALL = [112, 106, 114], WALL_DUNG = [92, 98, 100];
const STONE = [152, 145, 138], CAPSTONE = [190, 181, 166], PARAPET = [112, 112, 124];
const AMB_IN = [30, 36, 66], AMB_OUT = [112, 134, 196];

function radialSprite(size, stops) {
  const cv = mkCanvas(size, size), c = cv.getContext('2d');
  const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const s of stops) g.addColorStop(s[0], s[1]);
  c.fillStyle = g; c.fillRect(0, 0, size, size);
  return cv;
}

function buildSprites() {
  SPR.light = radialSprite(128, [[0, 'rgba(255,218,158,1)'], [0.12, 'rgba(255,200,130,.9)'], [0.3, 'rgba(255,176,102,.62)'], [0.55, 'rgba(255,148,76,.32)'], [0.8, 'rgba(255,124,54,.1)'], [1, 'rgba(255,110,40,0)']]);
  SPR.cool = radialSprite(128, [[0, 'rgba(150,170,230,1)'], [0.4, 'rgba(120,140,210,.4)'], [1, 'rgba(100,120,200,0)']]);
  SPR.white = radialSprite(64, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);
  SPR.halo = radialSprite(128, [[0, 'rgba(255,190,110,.55)'], [0.25, 'rgba(255,150,70,.24)'], [0.6, 'rgba(255,120,50,.07)'], [1, 'rgba(255,100,40,0)']]);
  SPR.fl0 = radialSprite(32, [[0, 'rgba(255,250,220,1)'], [0.4, 'rgba(255,214,120,.8)'], [1, 'rgba(255,170,60,0)']]);
  SPR.fl1 = radialSprite(32, [[0, 'rgba(255,200,90,1)'], [0.45, 'rgba(255,140,40,.7)'], [1, 'rgba(240,90,20,0)']]);
  SPR.fl2 = radialSprite(32, [[0, 'rgba(240,110,40,.9)'], [0.5, 'rgba(190,50,20,.45)'], [1, 'rgba(120,20,10,0)']]);
  SPR.red = radialSprite(64, [[0, 'rgba(255,90,80,.9)'], [0.4, 'rgba(220,40,50,.35)'], [1, 'rgba(200,20,40,0)']]);
  SPR.dust = radialSprite(32, [[0, 'rgba(190,180,165,.55)'], [1, 'rgba(190,180,165,0)']]);

  // Grano de piedra para fundir en "overlay".
  const n = mkCanvas(256, 256), nc = n.getContext('2d'), R = rng(99);
  const id = nc.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) { const v = 128 + (R() - 0.5) * 70 + (R() < 0.04 ? -40 : 0); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  nc.putImageData(id, 0, 0);
  for (let i = 0; i < 90; i++) {
    const x = R() * 256, y = R() * 256, r = 10 + R() * 38, dark = R() < 0.6;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      const g = nc.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      g.addColorStop(0, dark ? 'rgba(70,70,80,.30)' : 'rgba(190,185,175,.22)'); g.addColorStop(1, dark ? 'rgba(70,70,80,0)' : 'rgba(190,185,175,0)');
      nc.fillStyle = g; nc.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  SPR.noise = n;

  const gr = mkCanvas(128, 128), gc = gr.getContext('2d'), gd = gc.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) { const v = R() * 255; gd.data[i * 4] = gd.data[i * 4 + 1] = gd.data[i * 4 + 2] = v; gd.data[i * 4 + 3] = 255; }
  gc.putImageData(gd, 0, 0); SPR.grain = gr;

  // Niebla: manchas suaves, repetible en horizontal.
  const f = mkCanvas(512, 200), fc = f.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const x = R() * 512, y = 70 + R() * 90, r = 40 + R() * 60;
    for (const ox of [-512, 0, 512]) {
      fc.save(); fc.translate(x + ox, y); fc.scale(1.7, 0.6);
      const g = fc.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(150,170,220,.085)'); g.addColorStop(1, 'rgba(150,170,220,0)');
      fc.fillStyle = g; fc.beginPath(); fc.arc(0, 0, r, 0, TAU); fc.fill(); fc.restore();
    }
  }
  SPR.fog = f;
}

// ---------------------------------------------------------------- Sillería
function brickRows(c, tx, ty, base, vmin, vvar, salt, offA, offB) {
  const x = tx * T, y = ty * T;
  for (let k = 0; k < 2; k++) {
    const r = ty * 2 + k, yy = y + k * 24, off = r & 1 ? offA : offB;
    const parts = off ? [[x, off, tx - 1], [x + off, T - off, tx]] : [[x, T, tx]];
    for (const p of parts) {
      const h = hash2(p[2] * 7 + salt, r * 13 + salt * 3);
      let f = vmin + h * vvar; if (h < 0.06) f *= 0.74;
      const w = hash2(p[2] * 3 + 11 + salt, r * 5 + 7);
      c.fillStyle = `rgb(${(base[0] * f + w * 9) | 0},${(base[1] * f + w * 4) | 0},${(base[2] * f) | 0})`;
      c.fillRect(p[0], yy, p[1] + 0.6, 24.6);
    }
    c.fillStyle = 'rgba(10,10,18,.6)';
    c.fillRect(x, yy, T + 0.6, 1.6); c.fillRect(x + off - 0.8, yy, 1.6, 24.6);
    c.fillStyle = 'rgba(255,255,255,.075)'; c.fillRect(x, yy + 1.6, T + 0.6, 1.2);
    c.fillStyle = 'rgba(0,0,0,.17)'; c.fillRect(x, yy + 22, T + 0.6, 2);
  }
}

function wallCell(c, tx, ty) {
  const dung = ty >= 23;
  brickRows(c, tx, ty, dung ? WALL_DUNG : WALL_HALL, dung ? 0.74 : 0.86, dung ? 0.36 : 0.26, dung ? 5 : 1, 24, 0);
  const x = tx * T, y = ty * T, h = hash2(tx * 17 + 5, ty * 29 + 3);
  if (isSolid(tx, ty + 1) && h < (dung ? 0.62 : 0.22)) { // musgo y humedad junto al suelo
    const mx = x + 8 + h * 50, g = c.createRadialGradient(mx, y + T, 0, mx, y + T, 30 + h * 22);
    g.addColorStop(0, 'rgba(58,88,52,.5)'); g.addColorStop(1, 'rgba(58,88,52,0)');
    c.fillStyle = g; c.fillRect(x, y, T, T);
  }
  if (dung && h > 0.83) { // chorreras
    const sx = x + h * 31; const g = c.createLinearGradient(0, y, 0, y + T);
    g.addColorStop(0, 'rgba(8,12,16,.34)'); g.addColorStop(1, 'rgba(8,12,16,0)');
    c.fillStyle = g; c.fillRect(sx, y, 5 + h * 5, T);
  }
}

function wallAO(c, tx, ty) {
  const x = tx * T, y = ty * T; let g;
  if (isSolid(tx, ty - 1)) { g = c.createLinearGradient(0, y, 0, y + 34); g.addColorStop(0, 'rgba(0,0,8,.62)'); g.addColorStop(1, 'rgba(0,0,8,0)'); c.fillStyle = g; c.fillRect(x, y, T, 34); }
  if (isSolid(tx, ty + 1)) { g = c.createLinearGradient(0, y + T, 0, y + T - 16); g.addColorStop(0, 'rgba(0,0,8,.5)'); g.addColorStop(1, 'rgba(0,0,8,0)'); c.fillStyle = g; c.fillRect(x, y + T - 16, T, 16); }
  if (isSolid(tx - 1, ty)) { g = c.createLinearGradient(x, 0, x + 22, 0); g.addColorStop(0, 'rgba(0,0,8,.46)'); g.addColorStop(1, 'rgba(0,0,8,0)'); c.fillStyle = g; c.fillRect(x, y, 22, T); }
  if (isSolid(tx + 1, ty)) { g = c.createLinearGradient(x + T, 0, x + T - 22, 0); g.addColorStop(0, 'rgba(0,0,8,.46)'); g.addColorStop(1, 'rgba(0,0,8,0)'); c.fillStyle = g; c.fillRect(x + T - 22, y, 22, T); }
}

function solidCell(c, tx, ty, crumble) {
  const x = tx * T, y = ty * T;
  const d = crumble ? 1 : depthMap[idx(tx, ty)];
  const lf = d <= 1 ? 1 : d === 2 ? 0.5 : 0.22;
  const base = [STONE[0] * lf, STONE[1] * lf, STONE[2] * lf];
  brickRows(c, tx, ty, base, 0.84, 0.3, 9, 14, 36);
  if (d > 1) return;
  const up = !isSolid(tx, ty - 1), dn = !isSolid(tx, ty + 1), lt = !isSolid(tx - 1, ty), rt = !isSolid(tx + 1, ty);
  const h = hash2(tx * 13 + 1, ty * 7 + 9);
  if (dn) { const g = c.createLinearGradient(0, y + 30, 0, y + T); g.addColorStop(0, 'rgba(0,0,6,0)'); g.addColorStop(1, 'rgba(0,0,6,.62)'); c.fillStyle = g; c.fillRect(x, y + 30, T, 18); }
  if (lt) { c.fillStyle = 'rgba(255,248,232,.2)'; c.fillRect(x, y, 2.2, T); }
  if (rt) { c.fillStyle = 'rgba(255,248,232,.2)'; c.fillRect(x + T - 2.2, y, 2.2, T); }
  if (up) {
    const x0 = x - (lt ? 2.5 : 0), w = T + (lt ? 2.5 : 0) + (rt ? 2.5 : 0);
    const g = c.createLinearGradient(0, y + 9, 0, y + 22); g.addColorStop(0, 'rgba(0,0,6,.44)'); g.addColorStop(1, 'rgba(0,0,6,0)');
    c.fillStyle = g; c.fillRect(x, y + 9, T, 13);
    c.fillStyle = shade(CAPSTONE, 0.9 + h * 0.16); c.fillRect(x0, y, w + 0.5, 9);
    c.fillStyle = 'rgba(255,250,236,.6)'; c.fillRect(x0, y, w + 0.5, 1.7);
    c.fillStyle = 'rgba(0,0,6,.42)'; c.fillRect(x0, y + 8, w + 0.5, 1.3);
    c.fillRect(x + 6 + h * 34, y + 1.7, 1.3, 6.6);
    if (h > 0.55) { // mella en el canto
      const nx = x + 6 + hash2(tx, ty * 3) * 36;
      c.save(); if (isOut(tx, ty - 1)) c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgb(16,16,26)'; c.beginPath(); c.moveTo(nx - 3.5, y - 0.5); c.lineTo(nx, y + 2.6); c.lineTo(nx + 4, y - 0.5); c.fill(); c.restore();
    }
    if (isOut(tx, ty - 1) && h < 0.5) { // musgo del adarve
      c.fillStyle = 'rgba(74,104,62,.75)';
      for (let i = 0; i < 4; i++) { const gx = x + 4 + ((h * 97 + i * 11) % 40); c.beginPath(); c.ellipse(gx, y + 0.6, 3.5 + i, 1.8, 0, Math.PI, 0); c.fill(); }
    }
  }
}

function spikeCell(c, tx, ty) {
  const x = tx * T, y = (ty + 1) * T;
  c.fillStyle = '#23252e'; c.fillRect(x, y - 4, T, 4);
  for (let i = 0; i < 4; i++) {
    const sx = x + 6 + i * 12, h = 28 + hash2(tx * 4 + i, ty) * 9;
    c.fillStyle = '#4c5462'; c.beginPath(); c.moveTo(sx - 5, y - 2); c.lineTo(sx, y - h); c.lineTo(sx + 5, y - 2); c.fill();
    c.fillStyle = '#c4ccd8'; c.beginPath(); c.moveTo(sx - 5, y - 2); c.lineTo(sx, y - h); c.lineTo(sx - 0.6, y - 2); c.fill();
    c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(sx - 1.2, y - h + 7); c.lineTo(sx, y - h); c.lineTo(sx + 0.9, y - h + 7); c.fill();
  }
}

function parapetCell(c, tx, ty) {
  const x = tx * T, y = (ty + 1) * T, h = hash2(tx * 5 + 2, ty);
  c.fillStyle = shade(PARAPET, 0.8 + h * 0.1); c.fillRect(x, y - 24, T + 0.6, 24);
  c.fillStyle = shade(PARAPET, 0.9 + h * 0.1); c.fillRect(x + 9, y - 56, 30, 33);
  c.fillStyle = 'rgba(0,0,10,.3)'; c.fillRect(x + 34, y - 56, 5, 32);
  c.fillStyle = 'rgba(232,238,255,.42)'; c.fillRect(x + 9, y - 56, 30, 1.7); c.fillRect(x, y - 24, 9, 1.6); c.fillRect(x + 39, y - 24, 9.6, 1.6);
  c.fillStyle = 'rgba(8,10,20,.42)';
  c.fillRect(x, y - 12, T + 0.6, 1.2); c.fillRect(x + 24, y - 24, 1.2, 12); c.fillRect(x + 9, y - 40, 30, 1.2);
  c.fillRect(x + (tx & 1 ? 19 : 28), y - 56, 1.2, 16); c.fillRect(x + 12, y - 12, 1.2, 12); c.fillRect(x + 37, y - 12, 1.2, 12);
  const g = c.createLinearGradient(0, y - 10, 0, y); g.addColorStop(0, 'rgba(0,0,8,0)'); g.addColorStop(1, 'rgba(0,0,8,.4)'); c.fillStyle = g; c.fillRect(x, y - 10, T + 0.6, 10);
}

function gothicPath(c, cx, yb, ys, w) {
  const x0 = cx - w / 2, x1 = cx + w / 2;
  c.moveTo(x0, yb); c.lineTo(x0, ys);
  c.arc(x1, ys, w, Math.PI, Math.PI * 4 / 3, false);
  c.arc(x0, ys, w, -Math.PI / 3, 0, false);
  c.lineTo(x1, yb); c.closePath();
}

function drawWindow(c, w) {
  if (w.kind === 'slit') {
    const cx = (w.x + 0.5) * T, top = w.y * T + 7, bw = 22, bh = 38, r = bw / 2;
    const path = (g) => { c.beginPath(); c.moveTo(cx - r - g, top + bh + g); c.lineTo(cx - r - g, top + r); c.arc(cx, top + r, r + g, Math.PI, 0); c.lineTo(cx + r + g, top + bh + g); c.closePath(); };
    path(5); c.fillStyle = shade(WALL_DUNG, 1.3); c.fill(); c.strokeStyle = 'rgba(6,8,14,.7)'; c.lineWidth = 1.3; c.stroke();
    c.save(); c.globalCompositeOperation = 'destination-out'; path(0); c.fill(); c.restore();
    c.fillStyle = '#12141d'; c.beginPath(); c.moveTo(cx - r, top + bh); c.lineTo(cx - r, top + r); c.arc(cx, top + r, r, Math.PI, Math.PI * 1.32); c.lineTo(cx - r + 6, top + bh); c.fill(); // grosor del muro
    c.strokeStyle = '#0b0c12'; c.lineWidth = 2.6; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(cx - 3, top + 1); c.lineTo(cx - 3, top + bh); c.moveTo(cx + 5, top + 2); c.lineTo(cx + 5, top + bh); c.moveTo(cx - r, top + 22); c.lineTo(cx + r, top + 22); c.stroke();
    c.fillStyle = shade(WALL_DUNG, 1.45); c.fillRect(cx - r - 8, top + bh, bw + 16, 5); c.fillStyle = 'rgba(0,0,8,.5)'; c.fillRect(cx - r - 8, top + bh + 5, bw + 16, 3);
    return;
  }
  const cx = (w.x + 1) * T, wd = 66, yb = (w.y + 3) * T - 8, ys = w.y * T + 50;
  c.beginPath(); gothicPath(c, cx, yb + 3, ys, wd + 14); c.fillStyle = shade(WALL_HALL, 1.36); c.fill(); c.strokeStyle = 'rgba(6,8,14,.75)'; c.lineWidth = 1.4; c.stroke();
  c.beginPath(); gothicPath(c, cx, yb, ys, wd + 5); c.fillStyle = shade(WALL_HALL, 0.6); c.fill();
  c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); gothicPath(c, cx, yb, ys, wd); c.fill(); c.restore();
  c.save(); c.beginPath(); gothicPath(c, cx, yb, ys, wd); c.clip();
  c.fillStyle = 'rgba(120,150,215,.10)'; c.fillRect(cx - wd, ys - wd, wd * 2, yb - ys + wd);
  c.fillStyle = '#14161f'; c.fillRect(cx - wd / 2, ys - wd, 7, yb - ys + wd);           // grosor del muro
  c.strokeStyle = 'rgba(12,14,22,.5)'; c.lineWidth = 0.9; c.beginPath();                // emplomado en rombos
  for (let i = -14; i < 14; i++) { c.moveTo(cx - wd + i * 11, ys - wd); c.lineTo(cx - wd + i * 11 + 220, ys - wd + 220); c.moveTo(cx + wd - i * 11, ys - wd); c.lineTo(cx + wd - i * 11 - 220, ys - wd + 220); }
  c.stroke();
  const stone = shade(WALL_HALL, 0.42);                                                 // tracería
  c.strokeStyle = stone; c.lineWidth = 4.4; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(cx, yb); c.lineTo(cx, ys - 4); c.stroke();
  c.lineWidth = 3.6;
  c.beginPath(); gothicPath(c, cx - wd / 4, yb + 6, ys + 6, wd / 2 - 1); c.stroke();
  c.beginPath(); gothicPath(c, cx + wd / 4, yb + 6, ys + 6, wd / 2 - 1); c.stroke();
  c.beginPath(); c.arc(cx, ys - 21, 10.5, 0, TAU); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.moveTo(cx - wd / 2, ys + 58); c.lineTo(cx + wd / 2, ys + 58); c.stroke();
  c.restore();
  c.fillStyle = shade(WALL_HALL, 1.5); c.fillRect(cx - wd / 2 - 12, yb, wd + 24, 6);
  c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(cx - wd / 2 - 12, yb, wd + 24, 1.4);
  c.fillStyle = 'rgba(0,0,8,.5)'; c.fillRect(cx - wd / 2 - 10, yb + 6, wd + 20, 4);
}

function drawPillar(c, p) {
  const w = 24, x = p.x - w / 2, top = p.y0 + 62, col = [158, 152, 150];
  const g = c.createLinearGradient(x - 6, 0, x + w + 6, 0);
  g.addColorStop(0, shade(col, 0.66)); g.addColorStop(0.22, shade(col, 1.16)); g.addColorStop(0.55, shade(col, 0.9)); g.addColorStop(1, shade(col, 0.46));
  c.fillStyle = 'rgba(0,0,8,.34)'; c.fillRect(x + w, top, 9, p.y1 - top);          // sombra sobre el muro
  c.fillStyle = g; c.fillRect(x, top, w, p.y1 - top);
  c.fillStyle = 'rgba(6,8,14,.4)'; for (let y = top + 40; y < p.y1 - 16; y += 44) c.fillRect(x, y, w, 1.3);
  c.fillStyle = g;
  c.beginPath(); c.moveTo(x - 8, top - 11); c.lineTo(x + w + 8, top - 11); c.lineTo(x + w + 8, top - 6); c.lineTo(x + w, top + 6); c.lineTo(x, top + 6); c.lineTo(x - 8, top - 6); c.closePath(); c.fill(); // capitel
  c.beginPath(); c.moveTo(x, p.y1 - 16); c.lineTo(x + w, p.y1 - 16); c.lineTo(x + w + 6, p.y1 - 6); c.lineTo(x + w + 8, p.y1 - 6); c.lineTo(x + w + 8, p.y1); c.lineTo(x - 8, p.y1); c.lineTo(x - 8, p.y1 - 6); c.lineTo(x - 6, p.y1 - 6); c.closePath(); c.fill(); // basa
  c.fillStyle = 'rgba(255,252,240,.36)'; c.fillRect(x - 8, top - 11, w + 16, 1.5);
  c.fillStyle = 'rgba(6,8,14,.45)'; c.fillRect(x - 8, top - 6.5, w + 16, 1.2); c.fillRect(x - 8, p.y1 - 6.5, w + 16, 1.2);
}

function drawArch(c, a) {
  const ys = a.y + 51, xm = (a.x0 + a.x1) / 2, dx = a.x1 - a.x0, ya = a.y + 7;
  const path = () => { c.beginPath(); c.moveTo(a.x0, ys); c.bezierCurveTo(a.x0, ys - 34, xm - dx * 0.24, ya + 8, xm, ya); c.bezierCurveTo(xm + dx * 0.24, ya + 8, a.x1, ys - 34, a.x1, ys); };
  c.save(); path(); c.lineTo(a.x1, a.y); c.lineTo(a.x0, a.y); c.closePath(); c.fillStyle = 'rgba(0,0,10,.3)'; c.fill(); c.restore(); // enjuta en sombra
  c.lineCap = 'butt';
  path(); c.strokeStyle = 'rgba(6,8,14,.8)'; c.lineWidth = 12; c.stroke();
  path(); c.strokeStyle = shade([158, 152, 150], 0.92); c.lineWidth = 9; c.stroke();
  path(); c.strokeStyle = 'rgba(255,252,240,.22)'; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = shade([158, 152, 150], 1.05); c.beginPath(); c.moveTo(xm - 7, ya - 4); c.lineTo(xm + 7, ya - 4); c.lineTo(xm + 5, ya + 9); c.lineTo(xm - 5, ya + 9); c.fill(); // clave
}

function drawChain(c, ch) {
  c.strokeStyle = '#1b1d26'; c.lineWidth = 1.7;
  for (let y = 4, i = 0; y < ch.len; y += 6.4, i++) { c.beginPath(); if (i & 1) c.ellipse(ch.x, ch.y + y, 1.1, 4.1, 0, 0, TAU); else c.ellipse(ch.x, ch.y + y, 2.5, 4.1, 0, 0, TAU); c.stroke(); }
  c.lineWidth = 2.2; c.beginPath(); c.arc(ch.x, ch.y + ch.len + 4, 5.2, 0, TAU); c.stroke();
  c.strokeStyle = 'rgba(190,200,220,.28)'; c.lineWidth = 0.8; c.beginPath(); c.arc(ch.x, ch.y + ch.len + 4, 5.2, 3.4, 4.6); c.stroke();
}

function drawProp(c, p) {
  const x = p.x, y = p.y; let g;
  if (p.type === 'barrel') {
    g = c.createLinearGradient(x - 14, 0, x + 14, 0); g.addColorStop(0, '#4a3220'); g.addColorStop(0.3, '#96693f'); g.addColorStop(0.65, '#7a5230'); g.addColorStop(1, '#33210f');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 11, y); c.quadraticCurveTo(x - 16, y - 18, x - 11, y - 36); c.lineTo(x + 11, y - 36); c.quadraticCurveTo(x + 16, y - 18, x + 11, y); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,12,6,.55)'; c.lineWidth = 1; for (const o of [-6, 0, 6]) { c.beginPath(); c.moveTo(x + o, y); c.quadraticCurveTo(x + o * 1.35, y - 18, x + o, y - 36); c.stroke(); }
    c.fillStyle = '#23252d'; for (const yy of [8, 28]) { c.fillRect(x - 13.2, y - yy - 3, 26.4, 3.4); }
    c.fillStyle = 'rgba(210,220,235,.3)'; for (const yy of [8, 28]) c.fillRect(x - 10, y - yy - 3, 8, 1);
    c.fillStyle = '#2b1c0e'; c.beginPath(); c.ellipse(x, y - 36, 11, 2.6, 0, 0, TAU); c.fill();
  } else if (p.type === 'crate') {
    c.fillStyle = '#7d5a36'; c.fillRect(x - 16, y - 30, 32, 30);
    c.fillStyle = '#5a3e22'; c.fillRect(x - 16, y - 30, 32, 4); c.fillRect(x - 16, y - 4, 32, 4); c.fillRect(x - 16, y - 30, 4, 30); c.fillRect(x + 12, y - 30, 4, 30);
    c.strokeStyle = '#4a3119'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x - 12, y - 5); c.lineTo(x + 12, y - 26); c.stroke();
    c.fillStyle = 'rgba(255,240,210,.22)'; c.fillRect(x - 16, y - 30, 32, 1.3);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 9, y - 26, 3, 22);
    c.fillStyle = '#1c1c22'; for (const [nx, ny] of [[-14, -28], [14, -28], [-14, -2], [14, -2]]) { c.beginPath(); c.arc(x + nx, y + ny, 1, 0, TAU); c.fill(); }
  } else if (p.type === 'rack') {
    c.strokeStyle = '#4e361e'; c.lineWidth = 4; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(x - 22, y); c.lineTo(x - 22, y - 52); c.moveTo(x + 22, y); c.lineTo(x + 22, y - 52); c.moveTo(x - 24, y - 46); c.lineTo(x + 24, y - 46); c.moveTo(x - 24, y - 14); c.lineTo(x + 24, y - 14); c.stroke();
    for (const [ox, tilt] of [[-12, -0.06], [0, 0.03], [12, 0.09]]) {
      c.save(); c.translate(x + ox, y); c.rotate(tilt);
      c.strokeStyle = '#6b4c2a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -84); c.stroke();
      c.fillStyle = '#aab4c2'; c.beginPath(); c.moveTo(-3.4, -84); c.lineTo(0, -103); c.lineTo(3.4, -84); c.lineTo(0, -80); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(-3.4, -84); c.lineTo(0, -103); c.lineTo(0, -80); c.fill();
      c.restore();
    }
  } else if (p.type === 'bones') {
    c.strokeStyle = '#b9b39e'; c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 14, y - 2); c.lineTo(x + 4, y - 5); c.moveTo(x - 6, y - 7); c.lineTo(x + 13, y - 1.5); c.stroke();
    c.fillStyle = '#cfc9b4'; c.beginPath(); c.arc(x + 15, y - 6, 5.6, 0, TAU); c.fill(); c.fillRect(x + 12, y - 3, 6, 3.5);
    c.fillStyle = '#1a1a20'; c.beginPath(); c.arc(x + 13.4, y - 6.4, 1.4, 0, TAU); c.arc(x + 17, y - 6.4, 1.4, 0, TAU); c.fill();
  } else if (p.type === 'door') {
    c.fillStyle = shade(WALL_DUNG, 1.35); c.fillRect(x - 30, y - 118, 9, 118); c.fillRect(x - 30, y - 126, 60, 9);
    c.fillStyle = 'rgba(0,0,8,.4)'; c.fillRect(x - 21, y - 117, 4, 117);
    c.strokeStyle = '#14151c'; c.lineWidth = 3; c.lineCap = 'butt';
    c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(x + 4 + i * 6, y - 4); c.lineTo(x + 4 + i * 6, y - 112); } c.stroke();
    c.lineWidth = 4; c.beginPath(); c.moveTo(x + 1, y - 110); c.lineTo(x + 31, y - 110); c.moveTo(x + 1, y - 58); c.lineTo(x + 31, y - 58); c.moveTo(x + 1, y - 6); c.lineTo(x + 31, y - 6); c.stroke();
    c.strokeStyle = 'rgba(190,200,220,.22)'; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(x + 3 + i * 6, y - 4); c.lineTo(x + 3 + i * 6, y - 112); } c.stroke();
  }
}

// ---------------------------------------------------------------- Trozos de escenario en caché
function renderChunk(cx, cy) {
  const { CH, CT, S } = ART, px = Math.ceil(CH * S);
  const cv = mkCanvas(px, px), c = cv.getContext('2d');
  c.scale(px / CH, px / CH); c.translate(-cx * CH, -cy * CH);
  const x0 = cx * CT - 1, y0 = cy * CT - 1, x1 = x0 + CT + 1, y1 = y0 + CT + 1;
  const each = (fn) => { for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (tx >= 0 && tx < LW && ty >= 0 && ty < LH) fn(tx, ty, tileAt(tx, ty)); };
  const inRange = (ax0, ay0, ax1, ay1) => ax1 >= x0 * T && ax0 <= (x1 + 1) * T && ay1 >= y0 * T && ay0 <= (y1 + 1) * T;

  each((tx, ty, v) => { if (!isOut(tx, ty) && v !== SOLID) wallCell(c, tx, ty); });
  for (const a of L.arches) if (inRange(a.x0, a.y, a.x1, a.y + 60)) drawArch(c, a);
  for (const p of L.pillars) if (inRange(p.x - 20, p.y0, p.x + 24, p.y1)) drawPillar(c, p);
  each((tx, ty, v) => { if (!isOut(tx, ty) && v !== SOLID) wallAO(c, tx, ty); });
  each((tx, ty, v) => { if (v === SOLID) solidCell(c, tx, ty); });

  // Grano sobre todo lo que es piedra.
  c.save(); c.beginPath();
  each((tx, ty, v) => { if (v === SOLID || !isOut(tx, ty)) c.rect(tx * T - 0.3, ty * T - 0.3, T + 0.6, T + 0.6); });
  c.clip(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.5;
  const nx0 = Math.floor((x0 * T) / 256) * 256, ny0 = Math.floor((y0 * T) / 256) * 256;
  for (let ny = ny0; ny < (y1 + 1) * T; ny += 256) for (let nx = nx0; nx < (x1 + 1) * T; nx += 256) c.drawImage(SPR.noise, nx, ny, 256.5, 256.5);
  c.restore();

  for (const w of L.windows) if (inRange(w.x * T - 20, w.y * T - 20, (w.x + w.w) * T + 20, (w.y + w.h) * T + 20)) drawWindow(c, w);
  each((tx, ty, v) => {
    if (v === EMPTY && isOut(tx, ty) && isStatic(tx, ty + 1) && tileAt(tx, ty - 1) === EMPTY && !(ty === 10 && tx >= 97 && tx <= 99)) parapetCell(c, tx, ty);
    if (v === SPIKE) spikeCell(c, tx, ty);
  });
  for (const ch of L.chains) if (inRange(ch.x - 8, ch.y, ch.x + 8, ch.y + ch.len + 12)) drawChain(c, ch);
  for (const p of L.props) if (inRange(p.x - 40, p.y - 130, p.x + 40, p.y)) drawProp(c, p);
  return cv;
}

function getChunk(cx, cy) {
  const key = cx + cy * 1000;
  let ch = ART.chunks.get(key);
  if (!ch) {
    ch = { cv: renderChunk(cx, cy), used: 0 };
    ART.chunks.set(key, ch);
    if (ART.chunks.size > 30) {
      let ok = null, ou = Infinity;
      for (const [k, v] of ART.chunks) if (v.used < ou) { ou = v.used; ok = k; }
      if (ok !== null && ok !== key) { const old = ART.chunks.get(ok); old.cv.width = old.cv.height = 1; ART.chunks.delete(ok); }
    }
  }
  ch.used = ART.frame;
  return ch.cv;
}
const hasChunk = (cx, cy) => ART.chunks.has(cx + cy * 1000);
function clearChunks() { for (const v of ART.chunks.values()) v.cv.width = v.cv.height = 1; ART.chunks.clear(); }

// ---------------------------------------------------------------- Luz estática (ambiente + luna)
const LM = 0.25; // píxeles de mapa de luz por píxel lógico
function bakeStaticLight() {
  const cv = mkCanvas(LW * T * LM, LH * T * LM), c = cv.getContext('2d');
  c.fillStyle = css(AMB_IN); c.fillRect(0, 0, cv.width, cv.height);
  const o = mkCanvas(LW, LH), oc = o.getContext('2d'), id = oc.createImageData(LW, LH);
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const i = (y * LW + x) * 4, out = outdoor[idx(x, y)] === 1;
    id.data[i] = AMB_OUT[0]; id.data[i + 1] = AMB_OUT[1]; id.data[i + 2] = AMB_OUT[2]; id.data[i + 3] = out ? 255 : 0;
  }
  oc.putImageData(id, 0, 0);
  c.imageSmoothingEnabled = true;
  c.drawImage(o, 0, 0, cv.width, cv.height); c.drawImage(o, 0, 3, cv.width, cv.height);
  c.globalCompositeOperation = 'lighter';
  c.scale(LM, LM);
  for (const s of L.shafts) {
    const g = c.createLinearGradient(0, s.y0, 0, s.y1);
    g.addColorStop(0, rgba(64, 84, 150, 0.9 * s.alpha)); g.addColorStop(1, rgba(48, 66, 124, 0.5 * s.alpha));
    c.fillStyle = g; c.beginPath(); c.moveTo(s.pts[0], s.pts[1]); for (let i = 2; i < 8; i += 2) c.lineTo(s.pts[i], s.pts[i + 1]); c.closePath(); c.fill();
  }
  SPR.staticLight = cv;
}

// ---------------------------------------------------------------- Cielo
function buildSky() {
  const R = rng(4242);
  const st = mkCanvas(1024, 512), sc = st.getContext('2d');
  for (let i = 0; i < 620; i++) {
    const x = R() * 1024, y = R() * 512, m = Math.pow(R(), 6), r = 0.3 + m * 1.1, a = 0.2 + R() * 0.6;
    const tint = R(); sc.fillStyle = tint < 0.2 ? rgba(255, 226, 200, a) : tint < 0.5 ? rgba(200, 215, 255, a) : rgba(240, 244, 255, a);
    sc.beginPath(); sc.arc(x, y, r, 0, TAU); sc.fill();
    if (m > 0.6) { sc.globalAlpha = 0.14; sc.drawImage(SPR.white, x - 5, y - 5, 10, 10); sc.globalAlpha = 1; }
  }
  SKY.stars = st;
  SKY.twinkle = []; for (let i = 0; i < 26; i++) SKY.twinkle.push({ x: R(), y: R() * 0.55, ph: R() * TAU, sp: 1.5 + R() * 3 });

  // Luna
  const mo = mkCanvas(128, 128), mc = mo.getContext('2d');
  let g = mc.createRadialGradient(54, 52, 4, 64, 64, 46); g.addColorStop(0, '#fffef4'); g.addColorStop(0.7, '#f1eedc'); g.addColorStop(1, '#cfd3cf');
  mc.fillStyle = g; mc.beginPath(); mc.arc(64, 64, 46, 0, TAU); mc.fill();
  mc.save(); mc.clip();
  for (const [x, y, rx, ry, a] of [[50, 48, 16, 12, 0.1], [78, 60, 13, 17, 0.09], [58, 82, 19, 11, 0.08], [84, 86, 8, 7, 0.1], [40, 70, 7, 9, 0.07], [72, 38, 9, 6, 0.07]]) {
    const gg = mc.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry)); gg.addColorStop(0, rgba(90, 100, 130, a * 2)); gg.addColorStop(1, 'rgba(90,100,130,0)');
    mc.fillStyle = gg; mc.beginPath(); mc.ellipse(x, y, rx, ry, 0.4, 0, TAU); mc.fill();
  }
  mc.restore(); SKY.moon = mo;
  SKY.moonGlow = radialSprite(256, [[0, 'rgba(206,218,255,.55)'], [0.18, 'rgba(170,190,250,.26)'], [0.45, 'rgba(120,150,230,.10)'], [1, 'rgba(90,120,210,0)']]);

  // Nubes
  SKY.clouds = [0, 1].map((k) => {
    const cv = mkCanvas(1024, 220), c = cv.getContext('2d');
    for (let i = 0; i < 130; i++) {
      const band = (i % 4) / 4, x = R() * 1024, y = 50 + band * 110 + (R() - 0.5) * 30, r = 22 + R() * 46;
      for (const ox of [-1024, 0, 1024]) {
        c.save(); c.translate(x + ox, y); c.scale(2.6, 0.5);
        const gg = c.createRadialGradient(0, 0, 0, 0, 0, r);
        gg.addColorStop(0, k ? 'rgba(96,112,168,.15)' : 'rgba(150,168,222,.12)'); gg.addColorStop(1, 'rgba(120,140,200,0)');
        c.fillStyle = gg; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
      }
    }
    return cv;
  });

  // Cordilleras (2048 px, sin costura)
  const W = 2048;
  const ridge = (x, per, seed, oct) => { const n = pfbm1((x / W) * per, per, seed, oct); return 1 - Math.abs(2 * n - 1); };
  function layer(h, fn, top, bottom, rim) {
    const cv = mkCanvas(W, h), c = cv.getContext('2d'), ys = new Float32Array(W + 1);
    for (let x = 0; x <= W; x++) ys[x] = fn(x % W);
    const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, top); gg.addColorStop(1, bottom);
    c.fillStyle = gg; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= W; x += 2) c.lineTo(x, ys[x]); c.lineTo(W, h); c.closePath(); c.fill();
    if (rim) { // las caras que miran a la luna se aclaran; las otras quedan en sombra
      for (let x = 0; x < W; x += 2) {
        const sl = (ys[(x + 30) % W] + ys[(x + 20) % W]) - (ys[(x - 30 + W) % W] + ys[(x - 20 + W) % W]), k = clamp(Math.abs(sl) / 70, 0, 1), d = 20 + 64 * k;
        c.fillStyle = sl > 0 ? rim : 'rgb(6,10,30)';
        for (let j = 0; j < 5; j++) { c.globalAlpha = (sl > 0 ? 0.2 : 0.13) * k * (1 - j / 5); c.fillRect(x, ys[x] + (d * j) / 5, 2, d / 5 + 0.5); }
      }
      c.globalAlpha = 1;
    }
    return { cv, c, ys };
  }
  const far = layer(330, (x) => 262 - Math.pow(ridge(x, 6, 11, 5), 1.25) * 236 - pnoise1(x / 8, 256, 5) * 7, '#35467a', '#1b2750', 'rgb(190,205,250)');
  SKY.far = far.cv;
  SKY.beacons = [];
  for (let x = 40; x < W - 40; x += 4) { // cumbres para los fuegos del final
    let peak = true; for (let d = -90; d <= 90; d += 6) if (far.ys[clamp(x + d, 0, W)] < far.ys[x] - 0.01) peak = false;
    if (peak && far.ys[x] < 150 && (!SKY.beacons.length || x - SKY.beacons[SKY.beacons.length - 1].x > 180)) SKY.beacons.push({ x, y: far.ys[x] });
  }
  const mid = layer(300, (x) => 230 - Math.pow(ridge(x, 9, 37, 5), 1.1) * 150 - pnoise1(x / 8, 256, 8) * 6, '#18224a', '#0d1430', 'rgb(120,145,215)');
  { // atalayas lejanas
    const c = mid.c;
    for (const tx of [260, 880, 1490, 1900]) {
      const by = mid.ys[tx] + 6; c.fillStyle = '#0f1632';
      c.fillRect(tx - 7, by - 44, 14, 50); c.beginPath(); c.moveTo(tx - 10, by - 44); c.lineTo(tx, by - 64); c.lineTo(tx + 10, by - 44); c.fill();
      c.fillRect(tx + 7, by - 20, 26, 26); c.fillRect(tx - 36, by - 14, 30, 20);
      c.fillStyle = 'rgba(255,190,110,.85)'; c.fillRect(tx - 1.5, by - 34, 3, 4); c.fillRect(tx + 16, by - 12, 2.4, 3);
    }
  }
  SKY.mid = mid.cv;
  const near = layer(280, (x) => 150 - ridge(x, 5, 71, 3) * 90, '#080c1c', '#04060e', null);
  { // pinar
    const c = near.c; c.fillStyle = '#060913';
    for (let x = 0; x < W; x += 7) {
      const h = 14 + hash2(x, 3) * 30, by = near.ys[x] + 3, w = 5 + h * 0.2;
      c.beginPath(); c.moveTo(x - w, by); c.lineTo(x, by - h); c.lineTo(x + w, by); c.fill();
    }
  }
  SKY.near = near.cv;
}

function tileX(c, img, x, y, w = img.width, h = img.height, vw = 1200) {
  const S = ART.S; // se ajusta a píxeles de pantalla para que no asome la costura
  let sx = x % w; if (sx > 0) sx -= w;
  sx = Math.round(sx * S) / S; const ww = Math.round(w * S) / S;
  for (; sx < vw; sx += ww) c.drawImage(img, sx, y, ww, h);
}

// Dibuja el cielo en coordenadas lógicas (vw x VIEW_H). `fires` = fuegos encendidos en las cumbres (0..n).
function drawSky(c, cam, vw, time, fires) {
  const vy = 350 - cam.y;
  const g = c.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#060818'); g.addColorStop(0.4, '#101a3d'); g.addColorStop(0.72, '#243566'); g.addColorStop(1, '#3a4d80');
  c.fillStyle = g; c.fillRect(0, 0, vw, VIEW_H);
  tileX(c, SKY.stars, -cam.x * 0.015, -60 + vy * 0.015, 1024, 512, vw);
  for (const s of SKY.twinkle) {
    const a = 0.25 + 0.75 * Math.max(0, Math.sin(time * s.sp + s.ph));
    c.globalAlpha = a * 0.7; const sx = ((s.x * 1400 - cam.x * 0.015) % vw + vw) % vw; c.drawImage(SPR.white, sx - 2.5, s.y * VIEW_H - 2.5, 5, 5);
  }
  c.globalAlpha = 1;
  const mx = vw * 0.76 - cam.x * 0.008, my = 78 + vy * 0.03;
  c.drawImage(SKY.moonGlow, mx - 230, my - 230, 460, 460);
  c.drawImage(SKY.moon, mx - 40, my - 40, 80, 80);
  tileX(c, SKY.clouds[0], -cam.x * 0.03 - time * 2.4, 10 + vy * 0.04, 1024, 220, vw);
  const fy = 152 + vy * 0.1, fx = -cam.x * 0.055;
  tileX(c, SKY.far, fx, fy, 2048, 330, vw);
  c.fillStyle = '#1b2750'; c.fillRect(0, fy + 329, vw, VIEW_H);
  if (fires > 0) {
    c.globalCompositeOperation = 'lighter';
    SKY.beacons.forEach((b, i) => {
      const k = clamp(fires - i, 0, 1); if (k <= 0) return;
      let sx = (b.x + fx) % 2048; if (sx < -100) sx += 2048;
      for (; sx < vw + 100; sx += 2048) {
        const fl = 0.8 + 0.2 * Math.sin(time * 9 + i * 2.1);
        c.globalAlpha = k * fl; c.drawImage(SPR.halo, sx - 34, fy + b.y - 36, 68, 68);
        c.globalAlpha = k; c.drawImage(SPR.fl0, sx - 4, fy + b.y - 8, 8, 9);
      }
    });
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  tileX(c, SKY.clouds[1], -cam.x * 0.07 - time * 5, 96 + vy * 0.09, 1024, 220, vw);
  let hz = c.createLinearGradient(0, fy + 150, 0, fy + 330); hz.addColorStop(0, 'rgba(70,92,150,0)'); hz.addColorStop(1, 'rgba(70,92,150,.5)');
  c.fillStyle = hz; c.fillRect(0, fy + 150, vw, 180);
  const my2 = 238 + vy * 0.17;
  tileX(c, SKY.mid, -cam.x * 0.11, my2, 2048, 300, vw);
  c.fillStyle = '#0d1430'; c.fillRect(0, my2 + 299, vw, VIEW_H);
  hz = c.createLinearGradient(0, my2 + 120, 0, my2 + 300); hz.addColorStop(0, 'rgba(60,80,140,0)'); hz.addColorStop(1, 'rgba(60,80,140,.42)');
  c.fillStyle = hz; c.fillRect(0, my2 + 120, vw, 180);
  const ny = 308 + vy * 0.26;
  tileX(c, SKY.near, -cam.x * 0.2, ny, 2048, 280, vw);
  c.fillStyle = '#04060e'; c.fillRect(0, ny + 279, vw, VIEW_H);
  c.globalAlpha = 0.9; tileX(c, SPR.fog, -cam.x * 0.24 - time * 7, ny + 60, 1024, 300, vw); c.globalAlpha = 1;
}

// ---------------------------------------------------------------- Objetos dinámicos
function drawCrumble(c, x, y, shake, rot) {
  c.save(); c.translate(x + T / 2 + shake, y + T / 2); c.rotate(rot); c.translate(-T / 2, -T / 2);
  c.fillStyle = shade(STONE, 0.84); c.fillRect(0, 0, T, T);
  c.fillStyle = 'rgba(10,10,18,.6)'; c.fillRect(0, 23, T, 1.6); c.fillRect(15, 0, 1.6, 23); c.fillRect(33, 24, 1.6, 24);
  c.fillStyle = shade(CAPSTONE, 0.86); c.fillRect(0, 0, T, 9);
  c.fillStyle = 'rgba(255,250,236,.5)'; c.fillRect(0, 0, T, 1.6);
  c.strokeStyle = 'rgba(6,6,12,.85)'; c.lineWidth = 1.5; c.lineJoin = 'round'; // grietas
  c.beginPath(); c.moveTo(9, 0); c.lineTo(13, 10); c.lineTo(8, 19); c.lineTo(15, 30); c.lineTo(11, 48); c.moveTo(31, 0); c.lineTo(28, 12); c.lineTo(35, 22); c.lineTo(30, 36); c.lineTo(36, 48); c.moveTo(13, 10); c.lineTo(22, 14); c.lineTo(28, 12); c.stroke();
  const g = c.createLinearGradient(0, 30, 0, T); g.addColorStop(0, 'rgba(0,0,6,0)'); g.addColorStop(1, 'rgba(0,0,6,.6)'); c.fillStyle = g; c.fillRect(0, 30, T, 18);
  c.restore();
}

function drawGate(c, g) {
  const x = g.tx * T, y = g.ty * T, h = g.h * T, off = -g.open * (h - 10);
  c.save(); c.beginPath(); c.rect(x - 4, y, T + 8, h); c.clip();
  c.translate(x, y + off);
  for (let i = 0; i < 5; i++) {
    const bx = 4 + i * 10;
    c.fillStyle = '#2a2c36'; c.fillRect(bx - 2.6, -6, 5.2, h - 2);
    c.fillStyle = 'rgba(190,200,220,.3)'; c.fillRect(bx - 2.6, -6, 1.4, h - 2);
    c.fillStyle = '#2a2c36'; c.beginPath(); c.moveTo(bx - 2.6, h - 8); c.lineTo(bx, h); c.lineTo(bx + 2.6, h - 8); c.fill();
  }
  for (let yy = 8; yy < h - 14; yy += 26) {
    c.fillStyle = '#1e2029'; c.fillRect(0, yy, T, 6.4);
    c.fillStyle = 'rgba(190,200,220,.22)'; c.fillRect(0, yy, T, 1.2);
    c.fillStyle = '#50545f'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(4 + i * 10, yy + 3.2, 1.5, 0, TAU); c.fill(); }
  }
  c.restore();
}

function drawPlate(c, p) {
  const x = p.tx * T + 5, y = p.ty * T - 5 + p.down * 4;
  c.fillStyle = '#6f6a62'; c.fillRect(x, y, 38, 6);
  c.fillStyle = '#b4ab98'; c.fillRect(x, y, 38, 2);
  c.fillStyle = 'rgba(0,0,6,.5)'; c.fillRect(x + 3, y + 5, 32, 1.4);
  c.fillStyle = '#d9b45a'; c.fillRect(x + 15, y + 2.4, 8, 1.4);
}

function drawBrazier(c, x, y, tall) {
  const h = tall ? 40 : 30, bw = tall ? 17 : 14;
  c.strokeStyle = '#16171e'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - bw + 2, y); c.lineTo(x + 4, y - h + 4); c.moveTo(x + bw - 2, y); c.lineTo(x - 4, y - h + 4); c.moveTo(x, y); c.lineTo(x, y - h + 6); c.stroke();
  c.fillStyle = '#20222b'; c.beginPath(); c.moveTo(x - bw, y - h - 2); c.quadraticCurveTo(x, y - h + 18, x + bw, y - h - 2); c.closePath(); c.fill();
  c.fillStyle = '#0d0e13'; c.beginPath(); c.ellipse(x, y - h - 2, bw, 3.6, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(200,210,230,.35)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y - h - 2, bw, 3.6, 0, Math.PI * 0.95, Math.PI * 1.6); c.stroke();
}

function drawSconce(c, x, y) {
  c.strokeStyle = '#14151b'; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x, y + 6); c.stroke();
  c.fillStyle = '#14151b'; c.beginPath(); c.moveTo(x - 6, y + 2); c.lineTo(x + 6, y + 2); c.lineTo(x + 3.5, y + 10); c.lineTo(x - 3.5, y + 10); c.fill();
  c.fillRect(x - 3.5, y + 18, 7, 5);
  c.fillStyle = '#5c3d20'; c.fillRect(x - 2, y - 4, 4, 8);
}

function drawPyre(c, b) {
  const x = b.x, y = b.y;
  c.fillStyle = '#5d5a60'; c.beginPath(); c.moveTo(x - 44, y); c.lineTo(x - 38, y - 14); c.lineTo(x + 38, y - 14); c.lineTo(x + 44, y); c.fill();
  c.fillStyle = 'rgba(235,240,255,.3)'; c.fillRect(x - 38, y - 14, 76, 1.6);
  c.fillStyle = 'rgba(8,10,20,.45)'; for (let i = -2; i <= 2; i++) c.fillRect(x + i * 15, y - 13, 1.3, 13);
  c.lineCap = 'round';
  for (const [x0, x1, w, col] of [[-30, 10, 6, '#4a321c'], [30, -10, 6, '#553a20'], [-20, 4, 5, '#3c2815'], [20, -3, 5, '#61442a'], [-8, 1, 5, '#4a321c'], [9, 0, 5, '#3c2815']]) {
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x + x0, y - 15); c.lineTo(x + x1, y - 84); c.stroke();
  }
  c.strokeStyle = '#2a1c10'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 9, y - 62); c.lineTo(x + 9, y - 62); c.stroke();
  if (b.lit > 0.4) { c.fillStyle = rgba(20, 10, 6, 0.5 * b.lit); c.fillRect(x - 14, y - 80, 28, 64); }
}

function drawPotion(c, x, y, t) {
  const by = y - 13 + Math.sin(t * 2.4 + x) * 2.5;
  c.fillStyle = '#b3261e'; c.beginPath(); c.arc(x, by, 6.4, 0, TAU); c.fill();
  c.fillStyle = '#e8584a'; c.beginPath(); c.arc(x, by + 1, 4.4, 0.2, Math.PI - 0.2); c.fill();
  c.strokeStyle = 'rgba(225,235,255,.75)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, by, 6.4, 0, TAU); c.stroke();
  c.fillStyle = 'rgba(225,235,255,.7)'; c.fillRect(x - 2.2, by - 11, 4.4, 5.5);
  c.fillStyle = '#7a5230'; c.fillRect(x - 2.6, by - 13.5, 5.2, 3);
  c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x - 2.4, by - 2.2, 1.4, 0, TAU); c.fill();
}

function drawBanner(c, b, t) {
  const w = 34, h = 96, n = 8;
  c.strokeStyle = '#17181f'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x - w / 2 - 5, b.y); c.lineTo(b.x + w / 2 + 5, b.y); c.stroke();
  const off = (j) => Math.sin(t * 1.5 + b.ph + j * 0.62) * j * 0.55 + Math.sin(t * 0.7 + b.ph) * j * 0.3;
  c.beginPath(); c.moveTo(b.x - w / 2, b.y);
  for (let j = 1; j <= n; j++) c.lineTo(b.x - w / 2 + off(j), b.y + (h * j) / n);
  c.lineTo(b.x + off(n - 1), b.y + h - 16);
  for (let j = n; j >= 0; j--) c.lineTo(b.x + w / 2 + off(j), b.y + (h * j) / n);
  c.closePath(); c.fillStyle = '#24232d'; c.fill();
  c.strokeStyle = '#c9a53a'; c.lineWidth = 1.6; c.stroke();
  const ex = b.x + off(3.5), ey = b.y + 40;                 // emblema: torre con llama
  c.fillStyle = '#c9a53a'; c.fillRect(ex - 5, ey - 4, 10, 18); c.fillRect(ex - 7, ey - 8, 4, 5); c.fillRect(ex - 2, ey - 8, 4, 5); c.fillRect(ex + 3, ey - 8, 4, 5);
  c.fillStyle = '#b3261e'; c.beginPath(); c.moveTo(ex - 4, ey - 10); c.quadraticCurveTo(ex - 5, ey - 18, ex, ey - 23); c.quadraticCurveTo(ex + 5, ey - 17, ex + 4, ey - 10); c.fill();
  c.fillStyle = '#24232d'; c.fillRect(ex - 1.5, ey + 6, 3, 8);
  c.fillStyle = 'rgba(0,0,8,.22)'; for (let j = 2; j < n; j += 2) c.fillRect(b.x - w / 2 + off(j), b.y + (h * j) / n, w, 5); // pliegues
}
