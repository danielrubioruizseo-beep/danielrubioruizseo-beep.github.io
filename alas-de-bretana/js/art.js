'use strict';
// Arte procedural: sillería, tierra y madera, cielos de cada acto, mapas de luz y objetos del escenario.

const ART = { S: 1, CH: 384, CT: 8, chunks: new Map(), frame: 0 };
const SPR = {}, SKY = {};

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
  SPR.fly = radialSprite(32, [[0, 'rgba(230,255,170,1)'], [0.3, 'rgba(170,230,110,.5)'], [1, 'rgba(120,200,90,0)']]);
  SPR.sun = radialSprite(256, [[0, 'rgba(255,236,196,.95)'], [0.1, 'rgba(255,200,140,.6)'], [0.35, 'rgba(255,150,100,.22)'], [1, 'rgba(255,120,90,0)']]);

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
}

// Niebla del acto: manchas suaves, repetible en horizontal.
function buildFog() {
  const R = rng(17), f = mkCanvas(512, 200), fc = f.getContext('2d'), k = L.theme.fog;
  for (let i = 0; i < 70; i++) {
    const x = R() * 512, y = 70 + R() * 90, r = 40 + R() * 60;
    for (const ox of [-512, 0, 512]) {
      fc.save(); fc.translate(x + ox, y); fc.scale(1.7, 0.6);
      const g = fc.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgba(k[0], k[1], k[2], 0.085)); g.addColorStop(1, rgba(k[0], k[1], k[2], 0));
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
  const th = L.theme, d = th.damp;
  brickRows(c, tx, ty, th.wall, 0.84 - d * 0.1, 0.26 + d * 0.1, 1 + ((d * 8) | 0), 24, 0);
  const x = tx * T, y = ty * T, h = hash2(tx * 17 + 5, ty * 29 + 3);
  if (isSolid(tx, ty + 1) && h < 0.2 + d * 0.5) { // musgo y humedad junto al suelo
    const mx = x + 8 + h * 50, g = c.createRadialGradient(mx, y + T, 0, mx, y + T, 30 + h * 22);
    g.addColorStop(0, 'rgba(58,92,52,.55)'); g.addColorStop(1, 'rgba(58,92,52,0)');
    c.fillStyle = g; c.fillRect(x, y, T, T);
  }
  if (h > 0.96 - d * 0.16) { // chorreras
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

function stoneCell(c, tx, ty) {
  const th = L.theme, x = tx * T, y = ty * T;
  const d = depthMap[idx(tx, ty)];
  const lf = d <= 1 ? 1 : d === 2 ? 0.5 : 0.22;
  brickRows(c, tx, ty, [th.stone[0] * lf, th.stone[1] * lf, th.stone[2] * lf], 0.84, 0.3, 9, 14, 36);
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
    c.fillStyle = shade(th.cap, 0.9 + h * 0.16); c.fillRect(x0, y, w + 0.5, 9);
    c.fillStyle = 'rgba(255,250,236,.6)'; c.fillRect(x0, y, w + 0.5, 1.7);
    c.fillStyle = 'rgba(0,0,6,.42)'; c.fillRect(x0, y + 8, w + 0.5, 1.3);
    c.fillRect(x + 6 + h * 34, y + 1.7, 1.3, 6.6);
    if (h > 0.55) { // mella en el canto
      const nx = x + 6 + hash2(tx, ty * 3) * 36;
      c.save(); if (isOut(tx, ty - 1)) c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgb(16,16,26)'; c.beginPath(); c.moveTo(nx - 3.5, y - 0.5); c.lineTo(nx, y + 2.6); c.lineTo(nx + 4, y - 0.5); c.fill(); c.restore();
    }
    if (isOut(tx, ty - 1) && h < 0.3 + th.damp * 0.6) { // musgo a la intemperie
      c.fillStyle = 'rgba(74,108,62,.8)';
      for (let i = 0; i < 4; i++) { const gx = x + 4 + ((h * 97 + i * 11) % 40); c.beginPath(); c.ellipse(gx, y + 0.6, 3.5 + i, 1.8, 0, Math.PI, 0); c.fill(); }
    }
  }
}

function earthCell(c, tx, ty) {
  const th = L.theme, x = tx * T, y = ty * T, d = depthMap[idx(tx, ty)], lf = d <= 1 ? 1 : d === 2 ? 0.66 : 0.42;
  c.fillStyle = shade(th.earth, lf * (0.9 + hash2(tx * 3, ty * 5) * 0.2)); c.fillRect(x, y, T + 0.6, T + 0.6);
  for (let i = 0; i < 6; i++) { // guijarros y vetas
    const hx = hash2(tx * 7 + i, ty * 11 + 3), hy = hash2(tx * 5 + i * 3, ty * 13 + 1);
    c.fillStyle = i & 1 ? rgba(0, 0, 0, 0.14 * lf + 0.06) : rgba(214, 196, 164, 0.11 * lf);
    c.beginPath(); c.ellipse(x + hx * T, y + hy * T, 3 + hx * 7, 1.4 + hy * 2.6, 0, 0, TAU); c.fill();
  }
  if (d > 1) return;
  const up = !isSolid(tx, ty - 1), dn = !isSolid(tx, ty + 1), lt = !isSolid(tx - 1, ty), rt = !isSolid(tx + 1, ty);
  const h = hash2(tx * 13 + 1, ty * 7 + 9);
  if (dn) { const g = c.createLinearGradient(0, y + 28, 0, y + T); g.addColorStop(0, 'rgba(0,0,6,0)'); g.addColorStop(1, 'rgba(0,0,6,.6)'); c.fillStyle = g; c.fillRect(x, y + 28, T, 20); }
  for (const [open, ex, sg] of [[lt, x, 1], [rt, x + T, -1]]) if (open) {
    const g = c.createLinearGradient(ex, 0, ex + sg * 12, 0); g.addColorStop(0, 'rgba(0,0,6,.42)'); g.addColorStop(1, 'rgba(0,0,6,0)');
    c.fillStyle = g; c.fillRect(Math.min(ex, ex + sg * 12), y, 12, T);
    c.fillStyle = 'rgba(236,222,196,.16)'; c.fillRect(sg > 0 ? ex : ex - 1.6, y, 1.6, T);
    c.strokeStyle = 'rgba(40,28,18,.7)'; c.lineWidth = 1.6; c.lineCap = 'round'; // raicillas
    if (h > 0.4) { c.beginPath(); c.moveTo(ex, y + 14 + h * 16); c.quadraticCurveTo(ex - sg * 7, y + 22 + h * 16, ex - sg * 5, y + 32 + h * 12); c.stroke(); }
  }
  if (!up) return;
  const mud = th.id === 'rain' && h < 0.46, col = mud ? [70, 54, 42] : th.turf;
  c.fillStyle = shade(col, 0.8); c.beginPath(); c.moveTo(x, y); c.lineTo(x + T + 0.6, y);
  for (let i = 4; i >= 0; i--) c.lineTo(x + i * 12, y + 6 + hash2(tx * 4 + i, ty) * 6);
  c.closePath(); c.fill();
  c.fillStyle = shade(col, mud ? 1.55 : 1.3); c.fillRect(x, y, T + 0.6, 2.2);
  if (mud) { c.fillStyle = 'rgba(176,196,204,.3)'; c.beginPath(); c.ellipse(x + 12 + h * 40, y + 2.4, 9 + h * 9, 1.5, 0, 0, TAU); c.fill(); return; }
  c.lineCap = 'round'; c.lineWidth = 1.3;
  for (let i = 0; i < 8; i++) { // briznas
    const a = hash2(tx * 9 + i, ty * 3 + 1), b = hash2(tx * 5 + i * 7, ty + 4), gx = x + 2 + a * 44, gh = 4 + b * 9;
    c.strokeStyle = shade(th.turf, 0.85 + b * 0.75);
    c.beginPath(); c.moveTo(gx, y + 1.5); c.quadraticCurveTo(gx + (a - 0.5) * 3, y - gh * 0.5, gx + (a - 0.5) * 9, y - gh); c.stroke();
  }
  if (th.id === 'forest') for (let i = 0; i < 3; i++) { // hojarasca
    const a = hash2(tx * 11 + i, ty * 17);
    c.fillStyle = i & 1 ? 'rgba(170,120,52,.75)' : 'rgba(128,84,40,.75)'; c.beginPath(); c.ellipse(x + 5 + a * 38, y + 1.6 + i, 3.2, 1.4, a * 3, 0, TAU); c.fill();
  } else if (h > 0.8) { // brezo
    for (let i = 0; i < 5; i++) { const a = hash2(tx * 3 + i, ty * 23); c.fillStyle = 'rgba(150,96,150,.8)'; c.beginPath(); c.arc(x + 8 + a * 30, y - 3 - a * 7, 1.5, 0, TAU); c.fill(); }
  }
}

function woodCell(c, tx, ty) {
  const th = L.theme, x = tx * T, y = ty * T, h = hash2(tx * 9 + 2, ty * 5 + 7);
  const same = (ax, ay) => isSolid(ax, ay) && matAt(ax, ay) === WOOD_M;
  const planks = th.id === 'rain' && (same(tx, ty - 1) || same(tx, ty + 1));
  c.fillStyle = shade(th.wood, 0.8 + h * 0.2); c.fillRect(x, y, T + 0.6, T + 0.6);
  if (planks) {
    for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(20,12,6,.55)'; c.fillRect(x + i * 16, y, 1.5, T + 0.6); c.fillStyle = 'rgba(255,230,190,.09)'; c.fillRect(x + i * 16 + 1.5, y, 1.2, T + 0.6); }
    if (ty % 3 === 0) { c.fillStyle = shade(th.wood, 0.55); c.fillRect(x, y + 18, T + 0.6, 7); c.fillStyle = 'rgba(255,230,190,.12)'; c.fillRect(x, y + 18, T + 0.6, 1.2); }
  } else {
    c.lineWidth = 1.3; c.lineCap = 'butt';
    for (let i = 0; i < 5; i++) { // veta de corteza
      const yy = y + 5 + i * 9 + hash2(tx + i, ty * 3) * 4;
      c.strokeStyle = i & 1 ? 'rgba(20,12,6,.45)' : 'rgba(255,226,184,.1)';
      c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + 24, yy + (hash2(tx * 3 + i, ty) - 0.5) * 6, x + T + 0.6, yy); c.stroke();
    }
    if (h > 0.66) { c.strokeStyle = 'rgba(20,12,6,.55)'; c.beginPath(); c.ellipse(x + 12 + h * 20, y + 26, 5, 3, 0, 0, TAU); c.stroke(); }
  }
  let g;
  if (!isSolid(tx, ty + 1)) { g = c.createLinearGradient(0, y + 26, 0, y + T); g.addColorStop(0, 'rgba(0,0,6,0)'); g.addColorStop(1, 'rgba(0,0,6,.7)'); c.fillStyle = g; c.fillRect(x, y + 26, T + 0.6, 22); }
  if (!isSolid(tx - 1, ty)) { c.fillStyle = shade(th.wood, 1.25); c.fillRect(x, y, 4, T); c.fillStyle = 'rgba(20,12,6,.4)'; c.fillRect(x + 4, y, 1.2, T); }
  if (!isSolid(tx + 1, ty)) { c.fillStyle = shade(th.wood, 0.5); c.fillRect(x + T - 4, y, 4.6, T); }
  if (!isSolid(tx, ty - 1)) {
    c.fillStyle = shade(th.wood, 1.42); c.fillRect(x, y, T + 0.6, 3.4);
    c.fillStyle = 'rgba(0,0,6,.35)'; c.fillRect(x, y + 3.4, T + 0.6, 1.2);
    if (th.id === 'forest') { c.fillStyle = 'rgba(78,122,64,.9)'; for (let i = 0; i < 5; i++) { const a = hash2(tx * 7 + i, ty * 9); c.beginPath(); c.ellipse(x + 4 + a * 40, y + 1, 5 + a * 5, 2.6, 0, Math.PI, 0); c.fill(); c.fillRect(x + 4 + a * 40 - 5, y + 0.6, 10, 2.4); } }
  }
}

function spikeCell(c, tx, ty) {
  const x = tx * T, y = (ty + 1) * T, kind = L.theme.spike;
  if (kind === 'stake') { // estacas afiladas clavadas en el barro
    c.fillStyle = '#2f2419'; c.fillRect(x, y - 5, T + 0.6, 5);
    for (let i = 0; i < 3; i++) {
      const sx = x + 8 + i * 16, h = 30 + hash2(tx * 4 + i, ty) * 9, lean = (hash2(tx + i * 3, ty * 5) - 0.3) * 12;
      c.fillStyle = '#5c4129'; c.beginPath(); c.moveTo(sx - 4.5, y - 1); c.lineTo(sx + lean - 2, y - h + 9); c.lineTo(sx + lean, y - h); c.lineTo(sx + lean + 2.4, y - h + 9); c.lineTo(sx + 4.5, y - 1); c.fill();
      c.fillStyle = '#8a6844'; c.beginPath(); c.moveTo(sx - 4.5, y - 1); c.lineTo(sx + lean - 2, y - h + 9); c.lineTo(sx + lean - 0.4, y - h + 9); c.lineTo(sx - 1.6, y - 1); c.fill();
      c.fillStyle = '#d8c7a2'; c.beginPath(); c.moveTo(sx + lean - 2, y - h + 9); c.lineTo(sx + lean, y - h); c.lineTo(sx + lean + 2.4, y - h + 9); c.fill();
    }
    return;
  }
  if (kind === 'thorn') { // zarzas
    c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const a = hash2(tx * 6 + i, ty * 3), b = hash2(tx * 2 + i * 5, ty * 7), x0 = x - 6 + a * 40, x1 = x0 + 18 + b * 22, top = y - 14 - b * 26;
      c.strokeStyle = i & 1 ? '#2c3a24' : '#3a2a22'; c.lineWidth = 2.6 - (i & 1);
      c.beginPath(); c.moveTo(x0, y); c.bezierCurveTo(x0 + 2, top, x1 - 6, top - 6, x1, y - 2); c.stroke();
      c.fillStyle = '#c9c4a8';
      for (let k = 1; k < 4; k++) { const u = k / 4, px = lerp(x0, x1, u), py = y - Math.sin(u * Math.PI) * (y - top) * 0.86; c.beginPath(); c.moveTo(px - 1.6, py); c.lineTo(px + (k & 1 ? 4 : -4), py - 6); c.lineTo(px + 1.6, py); c.fill(); }
    }
    for (let i = 0; i < 3; i++) { const a = hash2(tx * 8 + i, ty * 2); c.fillStyle = '#7a1c2a'; c.beginPath(); c.arc(x + 6 + a * 36, y - 8 - a * 18, 1.8, 0, TAU); c.fill(); }
    return;
  }
  c.fillStyle = '#23252e'; c.fillRect(x, y - 4, T, 4);
  for (let i = 0; i < 4; i++) {
    const sx = x + 6 + i * 12, h = 28 + hash2(tx * 4 + i, ty) * 9;
    c.fillStyle = '#4c5462'; c.beginPath(); c.moveTo(sx - 5, y - 2); c.lineTo(sx, y - h); c.lineTo(sx + 5, y - 2); c.fill();
    c.fillStyle = '#c4ccd8'; c.beginPath(); c.moveTo(sx - 5, y - 2); c.lineTo(sx, y - h); c.lineTo(sx - 0.6, y - 2); c.fill();
    c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(sx - 1.2, y - h + 7); c.lineTo(sx, y - h); c.lineTo(sx + 0.9, y - h + 7); c.fill();
  }
}

function parapetCell(c, tx, ty) {
  const P = [L.theme.stone[0] * 0.76, L.theme.stone[1] * 0.78, L.theme.stone[2] * 0.9];
  const x = tx * T, y = (ty + 1) * T, h = hash2(tx * 5 + 2, ty);
  c.fillStyle = shade(P, 0.8 + h * 0.1); c.fillRect(x, y - 24, T + 0.6, 24);
  c.fillStyle = shade(P, 0.9 + h * 0.1); c.fillRect(x + 9, y - 56, 30, 33);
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
  const WL = L.theme.wall;
  if (w.kind === 'slit') {
    const cx = (w.x + 0.5) * T, top = w.y * T + 7, bw = 22, bh = 38, r = bw / 2;
    const path = (g) => { c.beginPath(); c.moveTo(cx - r - g, top + bh + g); c.lineTo(cx - r - g, top + r); c.arc(cx, top + r, r + g, Math.PI, 0); c.lineTo(cx + r + g, top + bh + g); c.closePath(); };
    path(5); c.fillStyle = shade(WL, 1.3); c.fill(); c.strokeStyle = 'rgba(6,8,14,.7)'; c.lineWidth = 1.3; c.stroke();
    c.save(); c.globalCompositeOperation = 'destination-out'; path(0); c.fill(); c.restore();
    c.fillStyle = '#12141d'; c.beginPath(); c.moveTo(cx - r, top + bh); c.lineTo(cx - r, top + r); c.arc(cx, top + r, r, Math.PI, Math.PI * 1.32); c.lineTo(cx - r + 6, top + bh); c.fill(); // grosor del muro
    c.strokeStyle = '#0b0c12'; c.lineWidth = 2.6; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(cx - 3, top + 1); c.lineTo(cx - 3, top + bh); c.moveTo(cx + 5, top + 2); c.lineTo(cx + 5, top + bh); c.moveTo(cx - r, top + 22); c.lineTo(cx + r, top + 22); c.stroke();
    c.fillStyle = shade(WL, 1.45); c.fillRect(cx - r - 8, top + bh, bw + 16, 5); c.fillStyle = 'rgba(0,0,8,.5)'; c.fillRect(cx - r - 8, top + bh + 5, bw + 16, 3);
    return;
  }
  const cx = (w.x + w.w / 2) * T, wd = w.w * T - 30, k = wd / 66, yb = (w.y + w.h) * T - 8, ys = w.y * T + wd * 0.76;
  c.beginPath(); gothicPath(c, cx, yb + 3, ys, wd + 14); c.fillStyle = shade(WL, 1.36); c.fill(); c.strokeStyle = 'rgba(6,8,14,.75)'; c.lineWidth = 1.4; c.stroke();
  c.beginPath(); gothicPath(c, cx, yb, ys, wd + 5); c.fillStyle = shade(WL, 0.6); c.fill();
  c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); gothicPath(c, cx, yb, ys, wd); c.fill(); c.restore();
  c.save(); c.beginPath(); gothicPath(c, cx, yb, ys, wd); c.clip();
  c.fillStyle = '#14161f'; c.fillRect(cx - wd / 2, ys - wd, 7 * k, yb - ys + wd);         // grosor del muro
  if (w.kind === 'glass') { // vidriera rota: quedan teselas de color entre los plomos
    const base = hex(w.col), tints = [base, mix(base, [240, 220, 160], 0.45), mix(base, [30, 40, 90], 0.5), mix(base, [255, 255, 255], 0.2)];
    for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) {
      const hh = hash2(w.x * 7 + i, j * 5 + 3); if (hh < 0.34) continue;
      const px = cx - wd / 2 + i * (wd / 6), py = ys - wd * 0.8 + j * 14;
      c.fillStyle = rgba(...tints[(hh * 97 | 0) % 4], 0.62);
      c.beginPath(); c.moveTo(px, py + (i & 1 ? 7 : 0)); c.lineTo(px + wd / 6, py + (i & 1 ? 0 : 7)); c.lineTo(px + wd / 6, py + 14 + (i & 1 ? 0 : 7)); c.lineTo(px, py + 14 + (i & 1 ? 7 : 0)); c.fill();
    }
  } else if (w.kind === 'gothic') { c.fillStyle = 'rgba(120,150,215,.10)'; c.fillRect(cx - wd, ys - wd, wd * 2, yb - ys + wd); }
  if (w.kind !== 'open') {
    c.strokeStyle = 'rgba(12,14,22,.5)'; c.lineWidth = 0.9; c.beginPath();              // emplomado en rombos
    for (let i = -14; i < 14; i++) { c.moveTo(cx - wd + i * 11, ys - wd); c.lineTo(cx - wd + i * 11 + 220, ys - wd + 220); c.moveTo(cx + wd - i * 11, ys - wd); c.lineTo(cx + wd - i * 11 - 220, ys - wd + 220); }
    c.stroke();
    const stone = shade(WL, 0.42);                                                       // tracería
    c.strokeStyle = stone; c.lineWidth = 4.4; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(cx, yb); c.lineTo(cx, ys - 4); c.stroke();
    c.lineWidth = 3.6;
    c.beginPath(); gothicPath(c, cx - wd / 4, yb + 6, ys + 6, wd / 2 - 1); c.stroke();
    c.beginPath(); gothicPath(c, cx + wd / 4, yb + 6, ys + 6, wd / 2 - 1); c.stroke();
    c.beginPath(); c.arc(cx, ys - 21 * k, 10.5 * k, 0, TAU); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(cx - wd / 2, ys + 58); c.lineTo(cx + wd / 2, ys + 58); c.stroke();
  }
  c.restore();
  c.fillStyle = shade(WL, 1.5); c.fillRect(cx - wd / 2 - 12, yb, wd + 24, 6);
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

// ---------------------------------------------------------------- Atrezo
const dryStone = (c, x0, y0, w, h, R, tone) => { // paño de piedra seca
  c.fillStyle = shade(tone, 0.42); c.fillRect(x0, y0, w, h);
  for (let yy = y0; yy < y0 + h - 2; yy += 10.5) {
    let sx = x0 - R() * 12;
    while (sx < x0 + w) { const sw = 11 + R() * 17, a = Math.max(sx, x0) + 0.8, b = Math.min(sx + sw, x0 + w) - 0.8; if (b - a > 2) { c.fillStyle = shade(tone, 0.66 + R() * 0.4); c.fillRect(a, yy + 0.8, b - a, Math.min(9, y0 + h - yy - 1)); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(a, yy + 0.8, b - a, 1.2); } sx += sw; }
  }
};

const PROPS = {
  barrel(c, p) {
    const x = p.x, y = p.y, g = c.createLinearGradient(x - 14, 0, x + 14, 0); g.addColorStop(0, '#4a3220'); g.addColorStop(0.3, '#96693f'); g.addColorStop(0.65, '#7a5230'); g.addColorStop(1, '#33210f');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 11, y); c.quadraticCurveTo(x - 16, y - 18, x - 11, y - 36); c.lineTo(x + 11, y - 36); c.quadraticCurveTo(x + 16, y - 18, x + 11, y); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,12,6,.55)'; c.lineWidth = 1; for (const o of [-6, 0, 6]) { c.beginPath(); c.moveTo(x + o, y); c.quadraticCurveTo(x + o * 1.35, y - 18, x + o, y - 36); c.stroke(); }
    c.fillStyle = '#23252d'; for (const yy of [8, 28]) { c.fillRect(x - 13.2, y - yy - 3, 26.4, 3.4); }
    c.fillStyle = 'rgba(210,220,235,.3)'; for (const yy of [8, 28]) c.fillRect(x - 10, y - yy - 3, 8, 1);
    c.fillStyle = '#2b1c0e'; c.beginPath(); c.ellipse(x, y - 36, 11, 2.6, 0, 0, TAU); c.fill();
  },
  crate(c, p) {
    const x = p.x, y = p.y;
    c.fillStyle = '#7d5a36'; c.fillRect(x - 16, y - 30, 32, 30);
    c.fillStyle = '#5a3e22'; c.fillRect(x - 16, y - 30, 32, 4); c.fillRect(x - 16, y - 4, 32, 4); c.fillRect(x - 16, y - 30, 4, 30); c.fillRect(x + 12, y - 30, 4, 30);
    c.strokeStyle = '#4a3119'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x - 12, y - 5); c.lineTo(x + 12, y - 26); c.stroke();
    c.fillStyle = 'rgba(255,240,210,.22)'; c.fillRect(x - 16, y - 30, 32, 1.3);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 9, y - 26, 3, 22);
  },
  rack(c, p) {
    const x = p.x, y = p.y;
    c.strokeStyle = '#4e361e'; c.lineWidth = 4; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(x - 22, y); c.lineTo(x - 22, y - 52); c.moveTo(x + 22, y); c.lineTo(x + 22, y - 52); c.moveTo(x - 24, y - 46); c.lineTo(x + 24, y - 46); c.moveTo(x - 24, y - 14); c.lineTo(x + 24, y - 14); c.stroke();
    for (const [ox, tilt] of [[-12, -0.06], [0, 0.03], [12, 0.09]]) {
      c.save(); c.translate(x + ox, y); c.rotate(tilt);
      c.strokeStyle = '#6b4c2a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -84); c.stroke();
      c.fillStyle = '#aab4c2'; c.beginPath(); c.moveTo(-3.4, -84); c.lineTo(0, -103); c.lineTo(3.4, -84); c.lineTo(0, -80); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(-3.4, -84); c.lineTo(0, -103); c.lineTo(0, -80); c.fill();
      c.restore();
    }
  },
  cottage(c, p) {
    const R = rng(p.seed * 977 + 5), w = p.w, hw = w / 2, wh = 76, x = p.x, y = p.y, top = y - wh;
    dryStone(c, x - hw, top, w, wh, R, [104, 108, 100]);
    let g = c.createLinearGradient(0, top, 0, top + 30); g.addColorStop(0, 'rgba(0,0,6,.62)'); g.addColorStop(1, 'rgba(0,0,6,0)'); c.fillStyle = g; c.fillRect(x - hw, top, w, 30);
    const dx = x - w * 0.14;                                            // puerta
    c.fillStyle = shade([104, 108, 100], 1.15); c.fillRect(dx - 17, y - 58, 34, 6);
    c.fillStyle = '#241b13'; c.fillRect(dx - 13, y - 52, 26, 52);
    c.fillStyle = 'rgba(255,220,170,.07)'; for (let i = 0; i < 4; i++) c.fillRect(dx - 13 + i * 6.5, y - 52, 1.2, 52);
    c.fillStyle = '#0e0b08'; c.fillRect(dx - 13, y - 30, 26, 2.4);
    const wx = x + w * 0.24;                                            // ventanuco
    c.fillStyle = shade([104, 108, 100], 1.15); c.fillRect(wx - 12, y - 54, 24, 4);
    c.fillStyle = p.lit ? '#b9772e' : '#101315'; c.fillRect(wx - 9, y - 50, 18, 17);
    if (p.lit) { g = c.createRadialGradient(wx, y - 42, 0, wx, y - 42, 12); g.addColorStop(0, 'rgba(255,214,140,.85)'); g.addColorStop(1, 'rgba(255,160,70,0)'); c.fillStyle = g; c.fillRect(wx - 9, y - 50, 18, 17); }
    c.fillStyle = '#241b13'; c.fillRect(wx - 1, y - 50, 2, 17); c.fillRect(wx - 9, y - 43, 18, 2);
    // techumbre de paja
    const rx0 = x - hw - 18, rx1 = x + hw + 18, ry = top + 10, py = top - 64;
    c.beginPath(); c.moveTo(rx0, ry); c.quadraticCurveTo(x - hw * 0.9, top - 30, x - hw * 0.5, py); c.lineTo(x + hw * 0.5, py); c.quadraticCurveTo(x + hw * 0.9, top - 30, rx1, ry); c.lineTo(rx1 - 8, ry + 9); c.lineTo(rx0 + 8, ry + 9); c.closePath();
    g = c.createLinearGradient(0, py, 0, ry + 9); g.addColorStop(0, '#77704f'); g.addColorStop(0.6, '#5b553b'); g.addColorStop(1, '#2f2c20'); c.fillStyle = g; c.fill();
    c.save(); c.clip(); c.lineWidth = 1.1;
    for (let i = 0; i < 70; i++) { const u = R(), sx = lerp(rx0, rx1, u), k = (u - 0.5) * 2; c.strokeStyle = R() < 0.5 ? 'rgba(20,18,10,.3)' : 'rgba(226,212,160,.16)'; const y0 = py + R() * 50; c.beginPath(); c.moveTo(sx - k * 14, y0); c.lineTo(sx + k * 6, y0 + 26 + R() * 30); c.stroke(); }
    g = c.createRadialGradient(x - hw * 0.4, top - 20, 0, x - hw * 0.4, top - 20, 46); g.addColorStop(0, 'rgba(70,104,56,.6)'); g.addColorStop(1, 'rgba(70,104,56,0)'); c.fillStyle = g; c.fillRect(rx0, py, w, 90);
    c.restore();
    c.fillStyle = 'rgba(232,220,170,.35)'; c.fillRect(x - hw * 0.5, py, hw, 1.6);
  },
  cart(c, p) {
    const x = p.x, y = p.y;
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 34, y - 26); c.lineTo(x + 78, y - 6); c.stroke();
    c.fillStyle = '#5c432a'; c.fillRect(x - 40, y - 34, 76, 9); c.fillStyle = '#6f5334'; c.fillRect(x - 40, y - 52, 5, 20); c.fillRect(x + 31, y - 52, 5, 20); c.fillRect(x - 40, y - 46, 76, 4);
    c.fillStyle = 'rgba(255,230,190,.14)'; c.fillRect(x - 40, y - 34, 76, 1.4);
    for (const [sx, sy, r] of [[-22, -50, 12], [-2, -52, 13], [18, -49, 11], [-10, -64, 11]]) { c.fillStyle = '#9a8a64'; c.beginPath(); c.ellipse(x + sx, y + sy, r, r * 0.72, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x + sx + 2, y + sy + 3, r * 0.8, r * 0.4, 0, 0, Math.PI); c.fill(); }
    for (const wx of [x - 24, x + 22]) {
      c.strokeStyle = '#2c2015'; c.lineWidth = 4; c.beginPath(); c.arc(wx, y - 16, 15, 0, TAU); c.stroke();
      c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + 0.3; c.moveTo(wx - Math.cos(a) * 14, y - 16 - Math.sin(a) * 14); c.lineTo(wx + Math.cos(a) * 14, y - 16 + Math.sin(a) * 14); } c.stroke();
      c.fillStyle = '#4a3622'; c.beginPath(); c.arc(wx, y - 16, 3.4, 0, TAU); c.fill();
    }
  },
  sacks(c, p) { for (const [sx, sy, r] of [[-12, -9, 13], [12, -8, 12], [0, -24, 12]]) { c.fillStyle = '#8f8160'; c.beginPath(); c.ellipse(p.x + sx, p.y + sy, r, r * 0.74, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(p.x + sx + 2, p.y + sy + 3, r * 0.8, r * 0.42, 0, 0, Math.PI); c.fill(); c.fillStyle = '#5e5440'; c.fillRect(p.x + sx - 2, p.y + sy - r * 0.74 - 3, 4, 4); } },
  fence(c, p) {
    const x = p.x, y = p.y, n = Math.floor(p.len / 26);
    c.lineCap = 'round';
    for (let k = 0; k < 3; k++) { c.strokeStyle = k & 1 ? '#5a452c' : '#4a3823'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, y - 10 - k * 9); for (let i = 1; i <= n; i++) c.quadraticCurveTo(x + i * 26 - 13, y - 10 - k * 9 + ((i + k) & 1 ? 5 : -5), x + i * 26, y - 10 - k * 9); c.stroke(); }
    for (let i = 0; i <= n; i++) { const h = 34 + hash2(i, p.x) * 8; c.fillStyle = '#3d2d1c'; c.fillRect(x + i * 26 - 2.4, y - h, 4.8, h); c.fillStyle = 'rgba(255,230,190,.14)'; c.fillRect(x + i * 26 - 2.4, y - h, 1.3, h); }
  },
  well(c, p) {
    const x = p.x, y = p.y, R = rng(77);
    dryStone(c, x - 24, y - 26, 48, 26, R, [110, 112, 104]);
    c.fillStyle = shade([110, 112, 104], 1.2); c.fillRect(x - 27, y - 30, 54, 5);
    c.fillStyle = '#3d2d1c'; c.fillRect(x - 23, y - 76, 4, 48); c.fillRect(x + 19, y - 76, 4, 48);
    c.fillStyle = '#4a3823'; c.beginPath(); c.moveTo(x - 32, y - 72); c.lineTo(x, y - 92); c.lineTo(x + 32, y - 72); c.fill();
    c.strokeStyle = '#2a2018'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y - 72); c.lineTo(x, y - 44); c.stroke(); c.fillStyle = '#4e3a26'; c.fillRect(x - 5, y - 46, 10, 10);
  },
  cauldron(c, p) { // caldero de las cocinas sobre su trébede
    const x = p.x, y = p.y;
    c.strokeStyle = '#15151b'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x - 13, y - 16); c.moveTo(x + 20, y); c.lineTo(x + 13, y - 16); c.stroke();
    const g = c.createLinearGradient(x - 24, 0, x + 24, 0); g.addColorStop(0, '#17171d'); g.addColorStop(0.35, '#4a4c58'); g.addColorStop(1, '#101014');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 24, y - 40); c.quadraticCurveTo(x - 28, y - 10, x, y - 8); c.quadraticCurveTo(x + 28, y - 10, x + 24, y - 40); c.closePath(); c.fill();
    c.fillStyle = '#2a2b34'; c.beginPath(); c.ellipse(x, y - 40, 25, 5.5, 0, 0, TAU); c.fill(); c.fillStyle = '#7a4a22'; c.beginPath(); c.ellipse(x, y - 40, 20, 3.6, 0, 0, TAU); c.fill();
  },
  table(c, p) { // mesa larga de tablones
    const x = p.x, y = p.y, w = p.w || 110;
    c.fillStyle = '#3d2c1c'; c.fillRect(x - w / 2 + 6, y - 26, 5, 26); c.fillRect(x + w / 2 - 11, y - 26, 5, 26);
    c.fillStyle = '#6b4f30'; c.fillRect(x - w / 2, y - 31, w, 7); c.fillStyle = 'rgba(255,236,200,.14)'; c.fillRect(x - w / 2, y - 31, w, 1.6); c.fillStyle = 'rgba(0,0,6,.4)'; c.fillRect(x - w / 2, y - 25, w, 2);
    c.fillStyle = '#8f8160'; c.beginPath(); c.ellipse(x - w * 0.2, y - 35, 9, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#9a9ca6'; c.fillRect(x + w * 0.18, y - 41, 6, 10);
  },
  mill(c, p) { // molino de piedra con tejado de pizarra; la rueda gira aparte
    const x = p.x, y = p.y, w = 190, h = 250, ST = L.theme.stone, R = rng(p.seed || 3);
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, shade(ST, 0.55)); g.addColorStop(0.4, shade(ST, 0.9)); g.addColorStop(1, shade(ST, 0.5));
    c.fillStyle = g; c.fillRect(x - w / 2, y - h, w, h);
    c.fillStyle = 'rgba(8,10,14,.32)';
    for (let r = 0; r < 14; r++) { c.fillRect(x - w / 2, y - h + r * 18, w, 1.4); for (let k = 0; k < 6; k++) c.fillRect(x - w / 2 + ((k * 34 + (r & 1 ? 17 : 0) + R() * 5) % w), y - h + r * 18, 1.4, 18); }
    c.fillStyle = '#2a3038'; c.beginPath(); c.moveTo(x - w / 2 - 14, y - h); c.lineTo(x, y - h - 86); c.lineTo(x + w / 2 + 14, y - h); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.moveTo(x - w / 2 - 14, y - h); c.lineTo(x, y - h - 86); c.lineTo(x - 8, y - h); c.closePath(); c.fill();
    c.fillStyle = '#0c0d12'; c.fillRect(x - 60, y - 150, 22, 30); c.fillRect(x + 30, y - 196, 20, 26); c.fillStyle = '#e6a24c'; c.globalAlpha = 0.5; c.fillRect(x - 58, y - 148, 18, 26); c.globalAlpha = 1;
    c.fillStyle = '#2c2015'; c.fillRect(x - 16, y - 62, 34, 62);
  },
  hoist(c, p) { // grúa de madera: poste, brazo y jabalcón
    const x = p.x, y = p.y, h = p.h, ax = x + p.arm;
    c.fillStyle = '#2a1e14'; c.fillRect(x - 6, y - h - 8, 12, h + 8); c.fillStyle = shade(L.theme.wood, 0.9); c.fillRect(x - 4, y - h - 8, 6, h + 8);
    c.strokeStyle = '#2a1e14'; c.lineWidth = 9; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x + 14, y - h); c.lineTo(ax - 8, y - h); c.stroke();
    c.strokeStyle = shade(L.theme.wood, 0.85); c.lineWidth = 5; c.beginPath(); c.moveTo(x + 14, y - h - 1); c.lineTo(ax - 8, y - h - 1); c.stroke();
    c.strokeStyle = '#2a1e14'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y - h + 60); c.lineTo(x + Math.sign(p.arm) * 56, y - h + 3); c.stroke();
    c.fillStyle = '#3a2a1c'; c.fillRect(x - 12, y - 6, 24, 6);
  },
  fork(c, p) { // horcón de rama que sostiene el roble caído
    const x = p.x, y = p.y, h = p.h || 50, m = y - h * 0.55;
    c.strokeStyle = '#231c14'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2, m); c.stroke();
    c.lineWidth = 6; c.beginPath(); c.moveTo(x + 2, m); c.lineTo(x - 10, y - h - 6); c.moveTo(x + 2, m); c.lineTo(x + 12, y - h - 4); c.stroke();
    c.strokeStyle = 'rgba(150,170,140,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 2, y - 4); c.lineTo(x, m); c.stroke();
  },
  staddle(c, p) { // pilote de piedra con sombrerete: mantiene el granero a salvo de las ratas
    const x = p.x, y = p.y;
    c.fillStyle = '#6a6c66'; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x - 5, y - 36); c.lineTo(x + 5, y - 36); c.lineTo(x + 8, y); c.fill();
    c.fillStyle = '#868880'; c.beginPath(); c.ellipse(x, y - 39, 15, 5.5, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(0,0,6,.4)'; c.fillRect(x + 2, y - 34, 4, 34);
  },
  thatch(c, p) {
    const x = p.x, y = p.y, hw = p.w / 2;
    c.beginPath(); c.moveTo(x - hw, y + 8); c.quadraticCurveTo(x - hw * 0.7, y - 40, x - hw * 0.3, y - 70); c.lineTo(x + hw * 0.3, y - 70); c.quadraticCurveTo(x + hw * 0.7, y - 40, x + hw, y + 8); c.closePath();
    const g = c.createLinearGradient(0, y - 70, 0, y + 8); g.addColorStop(0, '#7b7452'); g.addColorStop(0.7, '#5a543a'); g.addColorStop(1, '#2c291d'); c.fillStyle = g; c.fill();
    c.save(); c.clip(); const R = rng(41); c.lineWidth = 1.1;
    for (let i = 0; i < 60; i++) { const u = R(), sx = lerp(x - hw, x + hw, u), k = (u - 0.5) * 2; c.strokeStyle = R() < 0.5 ? 'rgba(20,18,10,.3)' : 'rgba(226,212,160,.16)'; const y0 = y - 70 + R() * 50; c.beginPath(); c.moveTo(sx - k * 12, y0); c.lineTo(sx + k * 6, y0 + 30); c.stroke(); }
    c.restore();
  },
  burnt(c, p) { // campo quemado por el tributo
    const R = rng(p.seed * 53 + 9), x = p.x, y = p.y;
    c.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const sx = x - 44 + R() * 88, h = 5 + R() * 12; c.strokeStyle = R() < 0.3 ? '#3a3128' : '#17140f'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(sx, y); c.lineTo(sx + (R() - 0.5) * 6, y - h); c.stroke(); }
    for (let i = 0; i < 2; i++) { const sx = x - 26 + i * 44 + R() * 10, h = 40 + R() * 34, lean = (R() - 0.5) * 14; c.strokeStyle = '#120f0c'; c.lineWidth = 6.5; c.beginPath(); c.moveTo(sx, y); c.lineTo(sx + lean, y - h); c.stroke(); c.strokeStyle = 'rgba(120,110,100,.28)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(sx - 2, y); c.lineTo(sx + lean - 2, y - h); c.stroke(); c.strokeStyle = '#120f0c'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(sx + lean * 0.6, y - h * 0.62); c.lineTo(sx + lean * 0.6 + 14 * (i ? -1 : 1), y - h * 0.62 - 12); c.stroke(); }
    const g = c.createRadialGradient(x, y, 0, x, y, 50); g.addColorStop(0, 'rgba(10,8,6,.5)'); g.addColorStop(1, 'rgba(10,8,6,0)'); c.fillStyle = g; c.fillRect(x - 50, y - 12, 100, 12);
  },
  sign(c, p) {
    const x = p.x, y = p.y;
    c.fillStyle = '#3d2d1c'; c.fillRect(x - 2.6, y - 70, 5.2, 70);
    c.fillStyle = '#6f5334'; c.beginPath(); c.moveTo(x - 4, y - 68); c.lineTo(x + 40, y - 68); c.lineTo(x + 52, y - 58); c.lineTo(x + 40, y - 48); c.lineTo(x - 4, y - 48); c.fill();
    c.fillStyle = 'rgba(20,12,6,.6)'; for (let i = 0; i < 3; i++) c.fillRect(x + 4, y - 63 + i * 5, 26 - i * 6, 1.6);
  },
  bridge(c, p) { // maromas del puente colgante
    const x0 = p.x, x1 = p.x1, y = p.y;
    for (const px of [x0 - 6, x1 + 6]) { c.fillStyle = '#3d2d1c'; c.fillRect(px - 3, y - 62, 6, 62); c.fillStyle = 'rgba(255,230,190,.15)'; c.fillRect(px - 3, y - 62, 1.4, 62); }
    c.lineCap = 'round';
    for (const [yy, sag, lw] of [[y - 56, 30, 2.8], [y - 30, 22, 2]]) {
      c.strokeStyle = '#33261a'; c.lineWidth = lw; c.beginPath(); c.moveTo(x0 - 6, yy); c.quadraticCurveTo((x0 + x1) / 2, yy + sag * 2, x1 + 6, yy); c.stroke();
      c.strokeStyle = 'rgba(214,190,140,.3)'; c.lineWidth = 0.9; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(x0 - 6, yy - 0.6); c.quadraticCurveTo((x0 + x1) / 2, yy + sag * 2 - 0.6, x1 + 6, yy - 0.6); c.stroke(); c.setLineDash([]);
    }
    c.strokeStyle = 'rgba(51,38,26,.8)'; c.lineWidth = 1.2; c.beginPath();
    for (let x = x0 + 20; x < x1; x += 34) { const u = (x - x0) / (x1 - x0), s = 4 * u * (1 - u); c.moveTo(x, y - 56 + s * 30); c.lineTo(x, y + 2); } c.stroke();
  },
  gatepost(c, p) {
    const x = p.x, y = p.y, R = rng(p.x | 0);
    dryStone(c, x - 13, y - 150, 26, 150, R, [116, 116, 108]);
    c.fillStyle = 'rgba(0,0,6,.35)'; c.fillRect(x + 6, y - 150, 7, 150);
  },
  oak(c, p) { // roble centenario, tras el plano de juego
    const R = rng(p.seed * 313 + 7), w = p.w, x = p.x, y = p.y, top = -60, B = [60, 54, 46];
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, shade(B, 0.46)); g.addColorStop(0.28, shade(B, 1.02)); g.addColorStop(0.66, shade(B, 0.74)); g.addColorStop(1, shade(B, 0.34));
    for (const [dir, by, len] of p.boughs || []) { // ramas maestras
      const x0 = x + dir * w * 0.3, x1 = x + dir * (w * 0.4 + len);
      c.beginPath(); c.moveTo(x0, by - 4); c.quadraticCurveTo((x0 + x1) / 2, by - 22, x1, by + 6); c.lineTo(x1, by + 20); c.quadraticCurveTo((x0 + x1) / 2, by + 26, x0, by + 54); c.closePath(); c.fillStyle = shade(B, 0.66); c.fill();
      c.strokeStyle = 'rgba(96,132,78,.7)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0 + dir * 10, by - 6); c.quadraticCurveTo((x0 + x1) / 2, by - 22, x1 - dir * 8, by + 5); c.stroke();
    }
    c.beginPath(); c.moveTo(x - w * 0.4, top); c.lineTo(x - w * 0.45, y - 170);
    c.bezierCurveTo(x - w * 0.5, y - 70, x - w * 0.7, y - 26, x - w * 1.02, y + 8); c.lineTo(x + w * 1.02, y + 8);
    c.bezierCurveTo(x + w * 0.7, y - 26, x + w * 0.5, y - 70, x + w * 0.45, y - 170); c.lineTo(x + w * 0.4, top); c.closePath();
    c.fillStyle = g; c.fill();
    c.save(); c.clip(); c.lineCap = 'round';
    for (let i = 0; i < 34; i++) { // corteza
      const bx = x + (R() - 0.5) * w * 0.9, y0 = top + R() * (y - top - 40), len = 40 + R() * 140;
      c.strokeStyle = R() < 0.55 ? 'rgba(0,0,0,.34)' : 'rgba(196,206,176,.08)'; c.lineWidth = 1 + R() * 2.4;
      c.beginPath(); c.moveTo(bx, y0); c.bezierCurveTo(bx + (R() - 0.5) * 12, y0 + len * 0.3, bx + (R() - 0.5) * 12, y0 + len * 0.7, bx + (R() - 0.5) * 8, y0 + len); c.stroke();
    }
    for (const [mx, my, mr] of [[x - w * 0.3, y - 30, w * 0.7], [x + w * 0.2, y - 240 - R() * 200, w * 0.4]]) { const mg = c.createRadialGradient(mx, my, 0, mx, my, mr); mg.addColorStop(0, 'rgba(62,108,58,.5)'); mg.addColorStop(1, 'rgba(62,108,58,0)'); c.fillStyle = mg; c.fillRect(mx - mr, my - mr, mr * 2, mr * 2); }
    if (R() < 0.7) { const kx = x + (R() - 0.5) * w * 0.3, ky = y - 190 - R() * 160; c.fillStyle = 'rgba(6,6,8,.75)'; c.beginPath(); c.ellipse(kx, ky, 8, 15, 0.1, 0, TAU); c.fill(); c.strokeStyle = 'rgba(150,140,120,.25)'; c.lineWidth = 2; c.beginPath(); c.ellipse(kx, ky, 11, 19, 0.1, 2.6, 5); c.stroke(); }
    c.restore();
  },
  fern(c, p) {
    const R = rng((p.seed * 131) | 0), x = p.x, y = p.y; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.36 + (R() - 0.5) * 0.2, len = 18 + R() * 20, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.9;
      c.strokeStyle = shade([52, 96, 54], 0.7 + R() * 0.6); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y - len * 0.7, ex, ey); c.stroke();
      c.lineWidth = 1; for (let k = 2; k < 6; k++) { const u = k / 6, px = lerp(x, ex, u), py = lerp(y, ey, u) - Math.sin(u * Math.PI) * len * 0.22; c.beginPath(); c.moveTo(px - 3.5, py - 1); c.lineTo(px, py); c.lineTo(px + 3.5, py - 1.6); c.stroke(); }
    }
  },
  cross(c, p) { // cruz de piedra ladeada
    const x = p.x, y = p.y; c.save(); c.translate(x, y); c.rotate((hash2(p.seed, 5) - 0.5) * 0.24);
    c.fillStyle = '#6a726a'; c.fillRect(-5, -62, 10, 62); c.fillRect(-17, -50, 34, 9);
    c.strokeStyle = '#6a726a'; c.lineWidth = 4; c.beginPath(); c.arc(0, -46, 12, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-5, -62, 2, 62); c.fillStyle = 'rgba(64,100,58,.6)'; c.fillRect(-5, -14, 10, 14);
    c.restore();
  },
  tomb(c, p) { // sepulcro con yacente
    const x = p.x, y = p.y, s = p.flip ? -1 : 1; c.save(); c.translate(x, y); c.scale(s, 1);
    c.fillStyle = '#5c655f'; c.fillRect(-36, -22, 72, 22); c.fillStyle = '#788078'; c.fillRect(-39, -27, 78, 6);
    c.fillStyle = 'rgba(0,0,6,.35)'; for (let i = 0; i < 4; i++) c.fillRect(-28 + i * 18, -18, 9, 14);
    c.fillStyle = '#8a928a'; c.beginPath(); c.ellipse(-22, -31, 6.5, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-15, -34); c.quadraticCurveTo(8, -38, 32, -31); c.lineTo(32, -27); c.lineTo(-15, -27); c.fill();
    c.fillStyle = 'rgba(64,100,58,.5)'; c.fillRect(-36, -8, 72, 8);
    c.restore();
  },
  altar(c, p) {
    const x = p.x, y = p.y;
    c.fillStyle = '#5c655f'; c.fillRect(-18 + x, y - 26, 36, 26); c.fillStyle = '#7c847c'; c.fillRect(x - 30, y - 32, 60, 7);
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x - 30, y - 32, 60, 1.4); c.fillStyle = 'rgba(0,0,6,.4)'; c.fillRect(x - 18, y - 25, 36, 3);
    for (const cx of [x - 24, x + 24]) { c.fillStyle = '#c9c4ae'; c.fillRect(cx - 1.6, y - 43, 3.2, 11); c.fillStyle = '#4c5048'; c.fillRect(cx - 4, y - 33, 8, 1.6); }
  },
  mantlet(c, p) { // parapeto de madera de los emboscados
    const x = p.x, y = p.y;
    c.fillStyle = '#4a3823'; c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 6, y - 62); c.lineTo(x + 16, y - 62); c.lineTo(x + 22, y); c.fill();
    c.fillStyle = 'rgba(255,230,190,.12)'; c.fillRect(x + 6, y - 62, 2, 62); c.strokeStyle = '#2a2018'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 18, y - 40); c.lineTo(x + 40, y); c.stroke();
  },
  deadtree(c, p) { // árbol seco del acantilado; su rama sostiene la maroma
    const R = rng(p.seed * 71 + 3), x = p.x, y = p.y, top = y - 9 * T - 40, B = [52, 50, 52];
    c.lineCap = 'round';
    const limb = (x0, y0, x1, y1, w, n) => { c.strokeStyle = shade(B, 0.8); c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (R() - 0.5) * 20, (y0 + y1) / 2 - 12, x1, y1); c.stroke(); if (n > 0) for (let i = 0; i < 2; i++) { const u = 0.45 + R() * 0.5, bx = lerp(x0, x1, u), by = lerp(y0, y1, u); limb(bx, by, bx + (R() - 0.3) * 70, by - 26 - R() * 46, w * 0.5, n - 1); } };
    c.beginPath(); c.moveTo(x - 22, y + 4); c.quadraticCurveTo(x - 10, y - 80, x - 9, top + 40); c.lineTo(x + 7, top + 30); c.quadraticCurveTo(x + 12, y - 80, x + 26, y + 4); c.closePath();
    const g = c.createLinearGradient(x - 22, 0, x + 26, 0); g.addColorStop(0, shade(B, 0.5)); g.addColorStop(0.35, shade(B, 1.1)); g.addColorStop(1, shade(B, 0.4)); c.fillStyle = g; c.fill();
    if (p.reach) limb(x, top + 54, x + p.reach, top + 40, 13, 1);
    limb(x - 2, top + 120, x - 70, top + 60, 8, 1); limb(x, top + 40, x + 20, top - 30, 7, 1);
  },
  dummy(c, p) { // estafermo del patio de armas
    const x = p.x, y = p.y, s = p.flip ? -1 : 1;
    c.fillStyle = '#3d2d1c'; c.fillRect(x - 3, y - 70, 6, 70); c.fillRect(x - 20, y - 4, 40, 4); c.fillRect(x - 22, y - 58, 44, 5);
    c.fillStyle = '#a08c5c'; c.beginPath(); c.ellipse(x, y - 44, 12, 17, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x, y - 72, 8, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(60,44,20,.5)'; c.lineWidth = 1; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(x - 11, y - 44 + i * 6); c.lineTo(x + 11, y - 44 + i * 6); c.stroke(); }
    c.fillStyle = '#7a2028'; c.beginPath(); c.arc(x + s * 18, y - 52, 10, 0, TAU); c.fill(); c.fillStyle = '#c9a35a'; c.beginPath(); c.arc(x + s * 18, y - 52, 3, 0, TAU); c.fill();
  },
  throne(c, p) {
    const x = p.x, y = p.y;
    c.fillStyle = '#2c2630'; c.fillRect(x - 22, y - 120, 44, 120);
    c.beginPath(); c.moveTo(x - 22, y - 120); c.lineTo(x, y - 150); c.lineTo(x + 22, y - 120); c.fill();
    c.fillStyle = '#7a1a26'; c.fillRect(x - 16, y - 112, 32, 70);
    c.fillStyle = '#c9a35a'; c.fillRect(x - 22, y - 122, 44, 3); c.fillRect(x - 28, y - 46, 56, 6); c.beginPath(); c.arc(x, y - 132, 5, 0, TAU); c.fill();
    c.fillStyle = '#3a3240'; c.fillRect(x - 30, y - 40, 60, 40); c.fillStyle = 'rgba(255,240,210,.14)'; c.fillRect(x - 22, y - 120, 2, 120);
    c.fillStyle = '#c9a35a'; for (const kx of [-25, 25]) { c.beginPath(); c.arc(x + kx, y - 48, 4.5, 0, TAU); c.fill(); }
  },
  turret(c, p) { // torreón de Rowena, al fondo de la terraza
    const x = p.x, y = p.y, R = rng(5), w = 168, h = 196, ST = L.theme.stone;
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, shade(ST, 0.5)); g.addColorStop(0.3, shade(ST, 0.98)); g.addColorStop(0.7, shade(ST, 0.8)); g.addColorStop(1, shade(ST, 0.4));
    c.fillStyle = g; c.fillRect(x - w / 2, y - h, w, h);
    c.fillStyle = 'rgba(8,10,20,.34)';
    for (let r = 0; r < 13; r++) { c.fillRect(x - w / 2, y - h + r * 15, w, 1.2); for (let k = 0; k < 6; k++) c.fillRect(x - w / 2 + ((k * 30 + (r & 1 ? 15 : 0) + R() * 4) % w), y - h + r * 15, 1.2, 15); }
    c.fillStyle = shade(ST, 1.1); c.fillRect(x - w / 2 - 6, y - h - 8, w + 12, 10); c.fillStyle = 'rgba(0,0,8,.4)'; c.fillRect(x - w / 2 - 6, y - h + 2, w + 12, 3);
    c.beginPath(); c.moveTo(x - w / 2 - 12, y - h - 8); c.quadraticCurveTo(x - 20, y - h - 60, x, y - h - 128); c.quadraticCurveTo(x + 20, y - h - 60, x + w / 2 + 12, y - h - 8); c.closePath();
    const rg = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); rg.addColorStop(0, '#1c2233'); rg.addColorStop(0.35, '#3c4660'); rg.addColorStop(1, '#141826'); c.fillStyle = rg; c.fill();
    c.strokeStyle = 'rgba(200,210,240,.12)'; c.lineWidth = 1; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(x - w / 2 - 12 + i * 4, y - h - 8 - i * 13); c.lineTo(x + w / 2 + 12 - i * 4, y - h - 8 - i * 13); c.stroke(); }
    c.fillStyle = '#1b1d26'; c.fillRect(x - 1.5, y - h - 176, 3, 50);                       // asta
    c.fillStyle = shade(ST, 1.3); c.beginPath(); gothicPath(c, x, y, y - 74, 64); c.fill();   // marco de la puerta
    c.fillStyle = '#08090d'; c.beginPath(); gothicPath(c, x, y, y - 72, 52); c.fill();
    c.fillStyle = '#0a0c12'; c.fillRect(x - 9, y - 168, 18, 30); c.fillStyle = 'rgba(255,206,130,.8)'; c.fillRect(x - 6, y - 165, 12, 24); c.fillStyle = '#0a0c12'; c.fillRect(x - 1, y - 165, 2, 24);
  },
};
PROPS.bones = PROPS.sacks;
function drawProp(c, p) { const f = PROPS[p.type]; if (f) f(c, p); }
function propBox(p) { // caja holgada para decidir en qué trozos se dibuja
  if (p.type === 'oak') return [p.x - p.w * 3, -100, p.x + p.w * 3, p.y + 20];
  if (p.type === 'deadtree') return [p.x - 120, p.y - 12 * T, p.x + 300, p.y + 10];
  if (p.type === 'bridge') return [p.x - 20, p.y - 80, p.x1 + 20, p.y + 10];
  if (p.type === 'turret') return [p.x - 120, p.y - 400, p.x + 120, p.y];
  return [p.x - 140, p.y - 170, p.x + 220, p.y + 10];
}

// ---------------------------------------------------------------- Trozos de escenario en caché
function renderChunk(cx, cy) {
  const { CH, CT, S } = ART, px = Math.ceil(CH * S);
  const cv = mkCanvas(px, px), c = cv.getContext('2d');
  c.scale(px / CH, px / CH); c.translate(-cx * CH, -cy * CH);
  const x0 = cx * CT - 1, y0 = cy * CT - 1, x1 = x0 + CT + 1, y1 = y0 + CT + 1;
  const each = (fn) => { for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (tx >= 0 && tx < LW && ty >= 0 && ty < LH) fn(tx, ty, tileAt(tx, ty)); };
  const inRange = (ax0, ay0, ax1, ay1) => ax1 >= x0 * T && ax0 <= (x1 + 1) * T && ay1 >= y0 * T && ay0 <= (y1 + 1) * T;
  const hidden = (tx, ty) => matAt(tx, ty) === LOG_M;

  each((tx, ty, v) => { if (!isOut(tx, ty) && (v !== SOLID || hidden(tx, ty))) wallCell(c, tx, ty); });
  for (const a of L.arches) if (inRange(a.x0, a.y, a.x1, a.y + 60)) drawArch(c, a);
  for (const p of L.pillars) if (inRange(p.x - 20, p.y0, p.x + 24, p.y1)) drawPillar(c, p);
  each((tx, ty, v) => { if (!isOut(tx, ty) && v !== SOLID) wallAO(c, tx, ty); });
  // Atrezo de fondo (casas, robles): queda detrás del terreno.
  for (const p of L.props) { const bx = propBox(p); if (inRange(bx[0], bx[1], bx[2], bx[3])) drawProp(c, p); }
  for (const pr of L.parapets) for (let tx = pr.x0; tx <= pr.x1; tx++) if (tx >= x0 && tx <= x1 && pr.row >= y0 && pr.row <= y1) parapetCell(c, tx, pr.row);
  each((tx, ty, v) => {
    if (v !== SOLID || hidden(tx, ty)) return;
    const m = matAt(tx, ty);
    if (m === EARTH_M) earthCell(c, tx, ty); else if (m === WOOD_M) woodCell(c, tx, ty); else stoneCell(c, tx, ty);
  });

  // Grano sobre todo lo que es piedra o tierra.
  c.save(); c.beginPath();
  each((tx, ty, v) => { if ((v === SOLID && !hidden(tx, ty)) || !isOut(tx, ty)) c.rect(tx * T - 0.3, ty * T - 0.3, T + 0.6, T + 0.6); });
  c.clip(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.5;
  const nx0 = Math.floor((x0 * T) / 256) * 256, ny0 = Math.floor((y0 * T) / 256) * 256;
  for (let ny = ny0; ny < (y1 + 1) * T; ny += 256) for (let nx = nx0; nx < (x1 + 1) * T; nx += 256) c.drawImage(SPR.noise, nx, ny, 256.5, 256.5);
  c.restore();

  for (const w of L.windows) if (inRange(w.x * T - 20, w.y * T - 20, (w.x + w.w) * T + 20, (w.y + w.h) * T + 20)) drawWindow(c, w);
  each((tx, ty, v) => { if (v === SPIKE) spikeCell(c, tx, ty); });
  for (const ch of L.chains) if (inRange(ch.x - 8, ch.y, ch.x + 8, ch.y + ch.len + 12)) drawChain(c, ch);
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
  const th = L.theme, cv = mkCanvas(LW * T * LM, LH * T * LM), c = cv.getContext('2d');
  c.fillStyle = css(th.ambIn); c.fillRect(0, 0, cv.width, cv.height);
  const o = mkCanvas(LW, LH), oc = o.getContext('2d'), id = oc.createImageData(LW, LH);
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const i = (y * LW + x) * 4, out = outdoor[idx(x, y)] === 1;
    id.data[i] = th.ambOut[0]; id.data[i + 1] = th.ambOut[1]; id.data[i + 2] = th.ambOut[2]; id.data[i + 3] = out ? 255 : 0;
  }
  oc.putImageData(id, 0, 0);
  c.imageSmoothingEnabled = true;
  c.drawImage(o, 0, 0, cv.width, cv.height); c.drawImage(o, 0, 3, cv.width, cv.height);
  c.globalCompositeOperation = 'lighter';
  c.scale(LM, LM);
  for (const s of L.shafts) {
    const k = s.col, g = c.createLinearGradient(0, s.y0, 0, s.y1);
    g.addColorStop(0, rgba(k[0] * 0.55, k[1] * 0.55, k[2] * 0.62, 0.9 * Math.min(1, s.alpha))); g.addColorStop(1, rgba(k[0] * 0.4, k[1] * 0.42, k[2] * 0.52, 0.5 * Math.min(1, s.alpha)));
    c.fillStyle = g; c.beginPath(); c.moveTo(s.pts[0], s.pts[1]); for (let i = 2; i < 8; i += 2) c.lineTo(s.pts[i], s.pts[i + 1]); c.closePath(); c.fill();
  }
  SPR.staticLight = cv;
}

// ---------------------------------------------------------------- Cielo
const SKYW = 2048;
const DAWN_GRAD = ['#27386e', '#7d6c9c', '#e39a7c', '#f6cf96'];
function ridgeLayer(h, fn, top, bottom, rim) {
  const W = SKYW, cv = mkCanvas(W, h), c = cv.getContext('2d'), ys = new Float32Array(W + 1);
  for (let x = 0; x <= W; x++) ys[x] = fn(x % W);
  const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, top); gg.addColorStop(1, bottom);
  c.fillStyle = gg; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= W; x += 2) c.lineTo(x, ys[x]); c.lineTo(W, h); c.closePath(); c.fill();
  if (rim) { // las caras que miran a la luz se aclaran; las otras quedan en sombra
    for (let x = 0; x < W; x += 2) {
      const sl = (ys[(x + 30) % W] + ys[(x + 20) % W]) - (ys[(x - 30 + W) % W] + ys[(x - 20 + W) % W]), k = clamp(Math.abs(sl) / 70, 0, 1), d = 20 + 64 * k;
      c.fillStyle = sl > 0 ? rim : 'rgb(6,10,30)';
      for (let j = 0; j < 5; j++) { c.globalAlpha = (sl > 0 ? 0.2 : 0.13) * k * (1 - j / 5); c.fillRect(x, ys[x] + (d * j) / 5, 2, d / 5 + 0.5); }
    }
    c.globalAlpha = 1;
  }
  return { cv, c, ys };
}
const ridge = (x, per, seed, oct) => { const n = pfbm1((x / SKYW) * per, per, seed, oct); return 1 - Math.abs(2 * n - 1); };
const roll = (x, per, seed, oct) => pfbm1((x / SKYW) * per, per, seed, oct);

// Silueta del castillo del rey, con la torre de Rowena y su luz.
function castleSilhouette(c, x, by, s, col, light) {
  c.fillStyle = col;
  c.fillRect(x - 70 * s, by - 34 * s, 140 * s, 40 * s);
  for (let i = 0; i < 9; i++) c.fillRect(x - 70 * s + i * 16.4 * s, by - 40 * s, 9 * s, 7 * s);
  c.fillRect(x - 84 * s, by - 58 * s, 22 * s, 64 * s); c.fillRect(x + 54 * s, by - 50 * s, 24 * s, 56 * s);
  c.beginPath(); c.moveTo(x - 88 * s, by - 58 * s); c.lineTo(x - 73 * s, by - 84 * s); c.lineTo(x - 58 * s, by - 58 * s); c.fill();
  c.fillRect(x - 24 * s, by - 74 * s, 44 * s, 80 * s);
  for (let i = 0; i < 4; i++) c.fillRect(x - 24 * s + i * 12.4 * s, by - 80 * s, 7 * s, 7 * s);
  c.fillRect(x + 24 * s, by - 132 * s, 15 * s, 138 * s);                                   // la torre más alta
  c.beginPath(); c.moveTo(x + 20 * s, by - 132 * s); c.lineTo(x + 31.5 * s, by - 164 * s); c.lineTo(x + 43 * s, by - 132 * s); c.fill();
  if (light) { c.fillStyle = 'rgba(255,206,130,.95)'; c.fillRect(x + 29.5 * s, by - 120 * s, 3.4 * s, 5.4 * s); c.globalAlpha = 0.35; c.drawImage(SPR.halo, x + 31 * s - 14 * s, by - 117 * s - 14 * s, 28 * s, 28 * s); c.globalAlpha = 1; }
}

function trunkLayer(seed, n, wmin, wmax, col, colTop, ferns) { // capa de bosque a toda altura
  const R = rng(seed), h = 560, cv = mkCanvas(SKYW, h), c = cv.getContext('2d');
  for (let i = 0; i < n; i++) {
    const x = ((i + R() * 0.7) / n) * SKYW, w = lerp(wmin, wmax, Math.pow(R(), 1.6)), lean = (R() - 0.5) * 40;
    for (const ox of [-SKYW, 0, SKYW]) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, colTop); g.addColorStop(1, col);
      c.fillStyle = g; c.beginPath(); c.moveTo(x + ox - w * 0.38 + lean, 0); c.lineTo(x + ox - w * 0.46, h - 150);
      c.quadraticCurveTo(x + ox - w * 0.55, h - 50, x + ox - w * 0.95, h); c.lineTo(x + ox + w * 0.95, h);
      c.quadraticCurveTo(x + ox + w * 0.55, h - 50, x + ox + w * 0.46, h - 150); c.lineTo(x + ox + w * 0.38 + lean, 0); c.closePath(); c.fill();
      if (w > 26) { // ramas
        c.strokeStyle = colTop; c.lineCap = 'round';
        for (let k = 0; k < 3; k++) { const by = 60 + R() * 200, d = R() < 0.5 ? -1 : 1, len = w * (1.2 + R() * 1.6); c.lineWidth = w * 0.16; c.beginPath(); c.moveTo(x + ox + d * w * 0.3, by + 30); c.quadraticCurveTo(x + ox + d * len * 0.6, by - 4, x + ox + d * len, by - 50 - R() * 40); c.stroke(); }
      }
    }
  }
  if (ferns) { c.fillStyle = col; for (let x = 0; x < SKYW; x += 9) { const fh = 10 + hash2(x, seed) * 34; c.beginPath(); c.moveTo(x - 10, h); c.quadraticCurveTo(x - 4, h - fh, x + 6 * (hash2(x, 3) - 0.5), h - fh - 6); c.quadraticCurveTo(x + 6, h - fh * 0.6, x + 12, h); c.fill(); } }
  return cv;
}

function buildSky() {
  const R = rng(4242), id = L.theme.id;
  const st = mkCanvas(1024, 512), sc = st.getContext('2d');
  for (let i = 0; i < 620; i++) {
    const x = R() * 1024, y = R() * 512, m = Math.pow(R(), 6), r = 0.3 + m * 1.1, a = 0.2 + R() * 0.6;
    const tint = R(); sc.fillStyle = tint < 0.2 ? rgba(255, 226, 200, a) : tint < 0.5 ? rgba(200, 215, 255, a) : rgba(240, 244, 255, a);
    sc.beginPath(); sc.arc(x, y, r, 0, TAU); sc.fill();
    if (m > 0.6) { sc.globalAlpha = 0.14; sc.drawImage(SPR.white, x - 5, y - 5, 10, 10); sc.globalAlpha = 1; }
  }
  SKY.stars = st;
  SKY.twinkle = []; for (let i = 0; i < 26; i++) SKY.twinkle.push({ x: R(), y: R() * 0.55, ph: R() * TAU, sp: 1.5 + R() * 3 });

  const mo = mkCanvas(128, 128), mc = mo.getContext('2d');
  const g = mc.createRadialGradient(54, 52, 4, 64, 64, 46); g.addColorStop(0, '#fffef4'); g.addColorStop(0.7, '#f1eedc'); g.addColorStop(1, '#cfd3cf');
  mc.fillStyle = g; mc.beginPath(); mc.arc(64, 64, 46, 0, TAU); mc.fill();
  mc.save(); mc.clip();
  for (const [x, y, rx, ry, a] of [[50, 48, 16, 12, 0.1], [78, 60, 13, 17, 0.09], [58, 82, 19, 11, 0.08], [84, 86, 8, 7, 0.1], [40, 70, 7, 9, 0.07], [72, 38, 9, 6, 0.07]]) {
    const gg = mc.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry)); gg.addColorStop(0, rgba(90, 100, 130, a * 2)); gg.addColorStop(1, 'rgba(90,100,130,0)');
    mc.fillStyle = gg; mc.beginPath(); mc.ellipse(x, y, rx, ry, 0.4, 0, TAU); mc.fill();
  }
  mc.restore(); SKY.moon = mo;
  SKY.moonGlow = radialSprite(256, [[0, 'rgba(206,218,255,.55)'], [0.18, 'rgba(170,190,250,.26)'], [0.45, 'rgba(120,150,230,.10)'], [1, 'rgba(90,120,210,0)']]);

  const cloudCols = id === 'rain' ? ['rgba(196,206,204,.10)', 'rgba(40,50,56,.2)'] : id === 'forest' ? ['rgba(120,170,170,.06)', 'rgba(60,110,110,.07)'] : ['rgba(150,168,222,.12)', 'rgba(96,112,168,.15)'];
  SKY.clouds = [0, 1].map((k) => {
    const cv = mkCanvas(1024, 220), c = cv.getContext('2d');
    for (let i = 0; i < (id === 'rain' ? 190 : 130); i++) {
      const band = (i % 4) / 4, x = R() * 1024, y = 50 + band * 110 + (R() - 0.5) * 30, r = 22 + R() * 46;
      for (const ox of [-1024, 0, 1024]) {
        c.save(); c.translate(x + ox, y); c.scale(2.6, 0.5);
        const gg = c.createRadialGradient(0, 0, 0, 0, 0, r);
        gg.addColorStop(0, cloudCols[k]); gg.addColorStop(1, cloudCols[k].replace(/[\d.]+\)$/, '0)'));
        c.fillStyle = gg; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
      }
    }
    return cv;
  });

  let k;
  if (id === 'rain') {
    const far = ridgeLayer(330, (x) => 214 - roll(x, 4, 11, 4) * 150 - pnoise1(x / 8, 256, 5) * 4, '#63747a', '#4c5c60', null);
    let bx = 1480; castleSilhouette(far.c, bx, far.ys[bx] + 6, 0.62, '#4a5a60', true);
    const mid = ridgeLayer(300, (x) => 214 - roll(x, 6, 37, 4) * 130, '#42524e', '#2c3a38', null);
    { const c = mid.c; c.strokeStyle = 'rgba(20,28,26,.6)'; c.lineWidth = 2.4; // muretes y árboles solitarios
      for (const [x0, len] of [[120, 260], [640, 320], [1180, 240], [1700, 280]]) { c.beginPath(); for (let x = x0; x < x0 + len; x += 6) c.lineTo(x, mid.ys[x % SKYW] + 14 + (x - x0) * 0.06); c.stroke(); }
      c.fillStyle = '#26332f'; for (const tx of [380, 990, 1560, 1960]) { const by = mid.ys[tx] + 4; c.fillRect(tx - 2, by - 26, 4, 30); c.beginPath(); c.ellipse(tx + 3, by - 34, 20, 15, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(tx - 12, by - 26, 12, 9, 0, 0, TAU); c.fill(); } }
    const near = ridgeLayer(280, (x) => 150 - roll(x, 5, 71, 3) * 86, '#1f2b27', '#101816', null);
    { const c = near.c; c.fillStyle = '#18221f'; for (let x = 0; x < SKYW; x += 5) { const h = 4 + hash2(x, 3) * 12, by = near.ys[x] + 3; c.beginPath(); c.ellipse(x, by, 6, h, 0, Math.PI, 0); c.fill(); } }
    k = { grad: ['#1e272c', '#35444b', '#586868', '#84918a'], stars: 0, moon: 0, pale: 1, haze: [150, 166, 164], below: ['#4c5c60', '#2c3a38', '#101816'],
      layers: [{ cv: far.cv, y: 152, h: 330, px: 0.055, py: 0.1 }, { cv: mid.cv, y: 238, h: 300, px: 0.11, py: 0.17 }, { cv: near.cv, y: 308, h: 280, px: 0.2, py: 0.26 }] };
  } else if (id === 'forest') {
    k = { grad: ['#030809', '#081a1d', '#134046', '#1b5454'], stars: 0.35, moon: 1, haze: [50, 120, 120], forest: 1,
      layers: [{ cv: trunkLayer(11, 30, 12, 30, '#2a5a5c', '#173c40', false), y: -60, h: 560, px: 0.07, py: 0.03 }, { cv: trunkLayer(23, 15, 26, 66, '#12383c', '#0a2428', false), y: -60, h: 560, px: 0.15, py: 0.05 }, { cv: trunkLayer(37, 6, 80, 150, '#06171c', '#040e12', true), y: -50, h: 560, px: 0.3, py: 0.08 }] };
    // Dosel: follaje oscuro que cuelga por delante de la escena.
    const cn = mkCanvas(1024, 120), cc = cn.getContext('2d');
    for (let i = 0; i < 150; i++) { const x = R() * 1024, y = R() * R() * 86, r = 12 + R() * 26; for (const ox of [-1024, 0, 1024]) { cc.fillStyle = R() < 0.5 ? '#04100e' : '#07191a'; cc.beginPath(); cc.ellipse(x + ox, y, r * 1.4, r * 0.8, R() * 3, 0, TAU); cc.fill(); } }
    for (let i = 0; i < 20; i++) { const x = R() * 1024; cc.strokeStyle = '#04100e'; cc.lineWidth = 1.6; cc.beginPath(); cc.moveTo(x, 40); cc.quadraticCurveTo(x + 6, 80, x + (R() - 0.5) * 16, 96 + R() * 22); cc.stroke(); }
    SKY.canopy = cn;
  } else {
    const sea = id === 'dawn';
    const far = ridgeLayer(330, sea ? (x) => 214 - Math.pow(ridge(x, 4, 11, 4), 1.6) * 96 : (x) => 262 - Math.pow(ridge(x, 6, 11, 5), 1.25) * 236 - pnoise1(x / 8, 256, 5) * 7, '#35467a', '#1b2750', 'rgb(190,205,250)');
    if (sea) { const c = far.c, sg = c.createLinearGradient(0, 226, 0, 330); sg.addColorStop(0, '#31457c'); sg.addColorStop(1, '#16204a'); c.fillStyle = sg; c.fillRect(0, 226, SKYW, 104); c.fillStyle = 'rgba(200,214,255,.2)'; for (let i = 0; i < 260; i++) { const y = 230 + Math.pow(R(), 1.5) * 96; c.fillRect(R() * SKYW, y, 8 + (y - 226) * 0.3 * R(), 1); } }
    const mid = ridgeLayer(300, sea ? (x) => 236 - roll(x, 6, 37, 4) * 90 : (x) => 230 - Math.pow(ridge(x, 9, 37, 5), 1.1) * 150 - pnoise1(x / 8, 256, 8) * 6, '#18224a', '#0d1430', 'rgb(120,145,215)');
    { const c = mid.c; // atalayas y aldeas lejanas
      for (const tx of [260, 880, 1490, 1900]) {
        const by = mid.ys[tx] + 6; c.fillStyle = '#0f1632';
        if (sea) { c.fillRect(tx - 18, by - 12, 14, 14); c.fillRect(tx + 2, by - 9, 18, 11); c.beginPath(); c.moveTo(tx - 20, by - 12); c.lineTo(tx - 11, by - 21); c.lineTo(tx - 2, by - 12); c.fill(); }
        else { c.fillRect(tx - 7, by - 44, 14, 50); c.beginPath(); c.moveTo(tx - 10, by - 44); c.lineTo(tx, by - 64); c.lineTo(tx + 10, by - 44); c.fill(); c.fillRect(tx + 7, by - 20, 26, 26); c.fillRect(tx - 36, by - 14, 30, 20); }
        c.fillStyle = 'rgba(255,190,110,.85)'; c.fillRect(tx - 1.5, by - (sea ? 7 : 34), 3, 4);
      } }
    const near = ridgeLayer(280, (x) => 150 - ridge(x, 5, 71, 3) * (sea ? 50 : 90), '#080c1c', '#04060e', null);
    { const c = near.c; c.fillStyle = '#060913'; for (let x = 0; x < SKYW; x += 7) { const h = 14 + hash2(x, 3) * 30, by = near.ys[x] + 3, w = 5 + h * 0.2; c.beginPath(); c.moveTo(x - w, by); c.lineTo(x, by - h); c.lineTo(x + w, by); c.fill(); } }
    k = { grad: ['#060818', '#101a3d', '#243566', '#3a4d80'], stars: 1, moon: 1, haze: [70, 92, 150], below: ['#1b2750', '#0d1430', '#04060e'],
      layers: [{ cv: far.cv, y: 152, h: 330, px: 0.055, py: 0.1 }, { cv: mid.cv, y: sea ? 262 : 238, h: 300, px: 0.11, py: 0.17 }, { cv: near.cv, y: sea ? 352 : 308, h: 280, px: 0.2, py: 0.26 }] };
  }
  SKY.k = k;
  buildFog();
}

function tileX(c, img, x, y, w = img.width, h = img.height, vw = 1200) {
  const S = ART.S; // se ajusta a píxeles de pantalla para que no asome la costura
  let sx = x % w; if (sx > 0) sx -= w;
  sx = Math.round(sx * S) / S; const ww = Math.round(w * S) / S;
  for (; sx < vw; sx += ww) c.drawImage(img, sx, y, ww, h);
}

// Dibuja el cielo en coordenadas lógicas (vw x VIEW_H). `dawn` (0..1) trae el amanecer del final.
function drawSky(c, cam, vw, time, dawn = 0) {
  const k = SKY.k, vy = 350 - cam.y;
  const g = c.createLinearGradient(0, 0, 0, VIEW_H);
  [0, 0.4, 0.72, 1].forEach((p, i) => g.addColorStop(p, dawn > 0 ? css(mix(hex(k.grad[i]), hex(DAWN_GRAD[i]), dawn)) : k.grad[i]));
  c.fillStyle = g; c.fillRect(0, 0, vw, VIEW_H);
  if (k.stars) {
    c.globalAlpha = k.stars * (1 - dawn); tileX(c, SKY.stars, -cam.x * 0.015, -60 + vy * 0.015, 1024, 512, vw);
    for (const s of SKY.twinkle) {
      const a = 0.25 + 0.75 * Math.max(0, Math.sin(time * s.sp + s.ph));
      c.globalAlpha = a * 0.7 * k.stars * (1 - dawn); const sx = ((s.x * 1400 - cam.x * 0.015) % vw + vw) % vw; c.drawImage(SPR.white, sx - 2.5, s.y * VIEW_H - 2.5, 5, 5);
    }
    c.globalAlpha = 1;
  }
  const mx = vw * (k.forest ? 0.64 : 0.76) - cam.x * 0.008, my = 78 + vy * 0.03;
  if (k.moon) { c.globalAlpha = 1 - dawn * 0.8; c.drawImage(SKY.moonGlow, mx - 230, my - 230, 460, 460); c.drawImage(SKY.moon, mx - 40, my - 40, 80, 80); c.globalAlpha = 1; }
  if (k.pale) { c.globalAlpha = 0.5; c.drawImage(SKY.moonGlow, vw * 0.3 - cam.x * 0.008 - 330, -200, 660, 520); c.globalAlpha = 1; }
  if (!k.forest) tileX(c, SKY.clouds[0], -cam.x * 0.03 - time * 2.4, 10 + vy * 0.04, 1024, 220, vw);
  k.layers.forEach((ly, i) => {
    const y = ly.y + vy * ly.py;
    if (dawn > 0 && i === 0) { // el sol asoma tras el horizonte
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = dawn; const sy = y + 214 - dawn * 34; c.drawImage(SPR.sun, vw * 0.74 - 300, sy - 300, 600, 600); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    tileX(c, ly.cv, -cam.x * ly.px, y, SKYW, ly.h, vw);
    if (k.below) { c.fillStyle = k.below[i]; c.fillRect(0, y + ly.h - 1, vw, VIEW_H); }
    if (i === 0 && !k.forest) tileX(c, SKY.clouds[1], -cam.x * 0.07 - time * 5, 96 + vy * 0.09, 1024, 220, vw);
    if (i < 2) { // bruma entre planos
      const h0 = k.forest ? 0 : y + ly.h * 0.45, h1 = k.forest ? VIEW_H : y + ly.h, hz = c.createLinearGradient(0, h0, 0, h1);
      hz.addColorStop(0, rgba(k.haze[0], k.haze[1], k.haze[2], k.forest ? 0.1 : 0)); hz.addColorStop(1, rgba(k.haze[0], k.haze[1], k.haze[2], k.forest ? 0.34 : 0.46));
      c.fillStyle = hz; c.fillRect(0, h0, vw, h1 - h0);
    }
  });
  if (k.forest) tileX(c, SKY.clouds[0], -cam.x * 0.2 - time * 3, 190, 1024, 220, vw);
  const ny = k.forest ? 250 : k.layers[2].y + vy * k.layers[2].py + 60;
  c.globalAlpha = 0.9; tileX(c, SPR.fog, -cam.x * 0.24 - time * 7, ny, 1024, 300, vw); c.globalAlpha = 1;
  if (dawn > 0) { // el alba tiñe el valle
    const w = c.createLinearGradient(0, 80, 0, VIEW_H); w.addColorStop(0, 'rgba(255,190,150,0)'); w.addColorStop(1, rgba(255, 176, 120, 0.34 * dawn));
    c.globalCompositeOperation = 'screen'; c.fillStyle = w; c.fillRect(0, 80, vw, VIEW_H); c.globalCompositeOperation = 'source-over';
  }
}

// Primer plano: lluvia en el pueblo, dosel en el bosque.
function drawFore(c, cam, vw, time) {
  const th = L.theme;
  if (th.rain) {
    c.strokeStyle = 'rgba(206,220,224,.3)'; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 120; i++) {
      const sp = 640 + hash2(i, 7) * 300, w = vw + 80;
      const x = (((hash2(i, 1) * 1.7 * w - cam.x * 0.8 - time * 110) % w) + w) % w - 40, y = ((hash2(i, 2) * (VIEW_H + 60) + time * sp) % (VIEW_H + 60)) - 30;
      c.moveTo(x, y); c.lineTo(x - 3.6, y + 14 + hash2(i, 3) * 12);
    }
    c.stroke();
  }
  if (th.id === 'forest' && SKY.canopy) { c.globalAlpha = 0.94; tileX(c, SKY.canopy, -cam.x * 1.2, -26 - cam.y * 0.02 + Math.sin(time * 0.6) * 2, 1024, 120, vw); c.globalAlpha = 1; }
}

// ---------------------------------------------------------------- Objetos dinámicos
function drawCrumble(c, x, y, shake, rot, wood) {
  const th = L.theme;
  c.save(); c.translate(x + T / 2 + shake, y + T / 2); c.rotate(rot); c.translate(-T / 2, -T / 2);
  if (wood) { // tablas del puente
    c.strokeStyle = '#33261a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, 12); c.lineTo(T, 12); c.moveTo(0, 17); c.lineTo(T, 17); c.stroke();
    for (let i = 0; i < 4; i++) { const bx = i * 12 + 0.6; c.fillStyle = shade(th.wood, 0.82 + (i & 1) * 0.16); c.fillRect(bx, 0, 10.8, 11); c.fillStyle = 'rgba(255,232,196,.3)'; c.fillRect(bx, 0, 10.8, 1.5); c.fillStyle = 'rgba(0,0,6,.5)'; c.fillRect(bx, 9, 10.8, 2); }
    c.strokeStyle = 'rgba(10,8,6,.8)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(15, 0); c.lineTo(18, 6); c.lineTo(14, 11); c.moveTo(38, 0); c.lineTo(36, 11); c.stroke();
    c.restore(); return;
  }
  c.fillStyle = shade(th.stone, 0.84); c.fillRect(0, 0, T, T);
  c.fillStyle = 'rgba(10,10,18,.6)'; c.fillRect(0, 23, T, 1.6); c.fillRect(15, 0, 1.6, 23); c.fillRect(33, 24, 1.6, 24);
  c.fillStyle = shade(th.cap, 0.86); c.fillRect(0, 0, T, 9);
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
  c.fillStyle = '#c9a35a'; c.fillRect(x + 15, y + 2.4, 8, 1.4);
}

function drawBrazier(c, x, y, tall) {
  const h = tall ? 40 : 30, bw = tall ? 17 : 14;
  c.strokeStyle = '#16171e'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - bw + 2, y); c.lineTo(x + 4, y - h + 4); c.moveTo(x + bw - 2, y); c.lineTo(x - 4, y - h + 4); c.moveTo(x, y); c.lineTo(x, y - h + 6); c.stroke();
  c.fillStyle = '#20222b'; c.beginPath(); c.moveTo(x - bw, y - h - 2); c.quadraticCurveTo(x, y - h + 18, x + bw, y - h - 2); c.closePath(); c.fill();
  c.fillStyle = '#0d0e13'; c.beginPath(); c.ellipse(x, y - h - 2, bw, 3.6, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(200,210,230,.35)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y - h - 2, bw, 3.6, 0, Math.PI * 0.95, Math.PI * 1.6); c.stroke();
}

function drawSconce(c, t) {
  const x = t.x, y = t.y;
  if (t.candle) { c.fillStyle = '#d6d0b8'; c.fillRect(x - 1.8, y + 4, 3.6, 12); c.fillStyle = '#4c5048'; c.fillRect(x - 5, y + 15, 10, 2); return; }
  if (t.pole) { // antorcha de poste
    c.fillStyle = '#2c2015'; c.fillRect(x - 2.4, y + 8, 4.8, t.pole - y - 8); c.fillStyle = 'rgba(255,230,190,.14)'; c.fillRect(x - 2.4, y + 8, 1.2, t.pole - y - 8);
    c.fillStyle = '#17181e'; c.beginPath(); c.moveTo(x - 7, y + 1); c.lineTo(x + 7, y + 1); c.lineTo(x + 4, y + 11); c.lineTo(x - 4, y + 11); c.fill();
    return;
  }
  c.strokeStyle = '#14151b'; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x, y + 6); c.stroke();
  c.fillStyle = '#14151b'; c.beginPath(); c.moveTo(x - 6, y + 2); c.lineTo(x + 6, y + 2); c.lineTo(x + 3.5, y + 10); c.lineTo(x - 3.5, y + 10); c.fill();
  c.fillRect(x - 3.5, y + 18, 7, 5);
  c.fillStyle = '#5c3d20'; c.fillRect(x - 2, y - 4, 4, 8);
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

// Estandarte carmesí del rey; `white` (0..1) lo cambia por la señal de paz.
function drawBanner(c, b, t, white = 0, grow = 1) {
  const w = 34, h = 96 * grow, n = 8;
  c.strokeStyle = '#17181f'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x - w / 2 - 5, b.y); c.lineTo(b.x + w / 2 + 5, b.y); c.stroke();
  const off = (j) => Math.sin(t * 1.5 + b.ph + j * 0.62) * j * 0.55 + Math.sin(t * 0.7 + b.ph) * j * 0.3;
  c.beginPath(); c.moveTo(b.x - w / 2, b.y);
  for (let j = 1; j <= n; j++) c.lineTo(b.x - w / 2 + off(j), b.y + (h * j) / n);
  c.lineTo(b.x + off(n - 1), b.y + h - 16 * grow);
  for (let j = n; j >= 0; j--) c.lineTo(b.x + w / 2 + off(j), b.y + (h * j) / n);
  c.closePath(); c.fillStyle = css(mix([122, 22, 34], [236, 232, 220], white)); c.fill();
  c.strokeStyle = css(mix([201, 163, 90], [255, 255, 255], white)); c.lineWidth = 1.6; c.stroke();
  if (white < 0.5 && grow > 0.9) { // corona del rey
    const ex = b.x + off(3.5), ey = b.y + 44; c.fillStyle = '#c9a35a';
    c.beginPath(); c.moveTo(ex - 8, ey + 5); c.lineTo(ex - 9, ey - 6); c.lineTo(ex - 4.5, ey - 1); c.lineTo(ex, ey - 9); c.lineTo(ex + 4.5, ey - 1); c.lineTo(ex + 9, ey - 6); c.lineTo(ex + 8, ey + 5); c.closePath(); c.fill();
  }
  c.fillStyle = 'rgba(0,0,8,.2)'; for (let j = 2; j < n; j += 2) c.fillRect(b.x - w / 2 + off(j), b.y + (h * j) / n, w, 5); // pliegues
}

function drawRope(c, r) {
  const dx = Math.sin(r.th), dy = Math.cos(r.th), ex = r.ax + dx * r.len, ey = r.ay + dy * r.len;
  c.lineCap = 'round';
  c.strokeStyle = '#2c2015'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(r.ax, r.ay); c.lineTo(ex, ey); c.stroke();
  c.strokeStyle = 'rgba(214,186,134,.55)'; c.lineWidth = 1.2; c.setLineDash([3, 3.4]); c.beginPath(); c.moveTo(r.ax - 0.6, r.ay); c.lineTo(ex - 0.6, ey); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#4a3622'; c.beginPath(); c.arc(ex, ey, 3.4, 0, TAU); c.fill(); c.beginPath(); c.arc(r.ax, r.ay, 4, 0, TAU); c.fill();
}

function drawBow(c, b) { // ballesta de torno sobre su caballete
  const x = b.x, y = b.y, d = b.dir;
  c.lineCap = 'round'; c.strokeStyle = '#2c2015'; c.lineWidth = 3.4;
  if (b.broken) { c.beginPath(); c.moveTo(x - 14, b.fy); c.lineTo(x + 10, b.fy - 12); c.moveTo(x - 4, b.fy); c.lineTo(x + 16, b.fy - 4); c.stroke(); c.strokeStyle = '#50545f'; c.lineWidth = 2.4; c.beginPath(); c.arc(x + 4, b.fy - 4, 12, 3.4, 5.4); c.stroke(); return; }
  c.beginPath(); c.moveTo(x - 12, b.fy); c.lineTo(x, y + 6); c.moveTo(x + 12, b.fy); c.lineTo(x, y + 6); c.stroke();
  c.fillStyle = '#5a432b'; c.fillRect(x - 17, y - 2.6, 34, 5.2); c.fillStyle = 'rgba(255,230,190,.2)'; c.fillRect(x - 17, y - 2.6, 34, 1.2);
  const fx = x + d * 17, pull = b.cocked ? 9 : 2;
  c.strokeStyle = '#50545f'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(fx - d * 3, y - 15); c.quadraticCurveTo(fx + d * 5, y, fx - d * 3, y + 15); c.stroke();
  c.strokeStyle = 'rgba(226,226,210,.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(fx - d * 3, y - 15); c.lineTo(fx - d * (3 + pull * 2), y); c.lineTo(fx - d * 3, y + 15); c.stroke();
  if (b.cocked) drawBolt(c, { x: fx - d * 4, y, vx: d });
}
function drawBolt(c, o) {
  const d = o.vx > 0 ? 1 : -1;
  c.save(); c.translate(o.x, o.y); c.rotate(o.rot || 0);
  c.strokeStyle = '#3a2a1a'; c.lineWidth = 1.8; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-d * 18, 0); c.lineTo(0, 0); c.stroke();
  c.fillStyle = '#c9d2de'; c.beginPath(); c.moveTo(d * 5, 0); c.lineTo(-d * 1, -2.4); c.lineTo(-d * 1, 2.4); c.fill();
  c.fillStyle = '#8a2630'; c.fillRect(-d * 18 - (d > 0 ? 0 : 5), -2, 5, 4);
  c.restore();
}

// Tronco seco: en pie hasta que se le derriba y hace de puente.
function drawLog(c, lg) {
  const u = lg.fallen ? 1 : lg.t < 0 ? 0 : Math.min(1, lg.t / 0.9), ang = u * u * Math.PI / 2, len = lg.len * T + 22, w = 34, B = [86, 78, 66];
  c.save(); c.translate(lg.x + (lg.shake > 0 ? Math.sin(lg.shake * 90) * 2 : 0), lg.y + 17); c.rotate(ang);
  const g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, shade(B, 0.5)); g.addColorStop(0.3, shade(B, 1.1)); g.addColorStop(1, shade(B, 0.42));
  c.fillStyle = g; c.fillRect(-w / 2, -len, w, len);
  c.strokeStyle = 'rgba(10,8,6,.45)'; c.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) { const bx = -w / 2 + 3 + hash2(i, 5) * (w - 6), y0 = -len + hash2(i, 9) * (len - 60); c.beginPath(); c.moveTo(bx, y0); c.lineTo(bx + (hash2(i, 2) - 0.5) * 5, y0 + 30 + hash2(i, 3) * 40); c.stroke(); }
  c.fillStyle = shade(B, 0.7); c.beginPath(); c.moveTo(-w / 2, -len * 0.62); c.lineTo(-w / 2 - 22, -len * 0.62 - 18); c.lineTo(-w / 2 - 20, -len * 0.62 - 26); c.lineTo(-w / 2, -len * 0.62 - 12); c.fill();
  c.fillStyle = shade(B, 1.25); c.beginPath(); c.ellipse(0, -len, w / 2, 4.5, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(60,44,28,.7)'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -len, w / 4, 2.2, 0, 0, TAU); c.stroke();
  if (lg.hp < 2 && !lg.fallen) { c.fillStyle = '#d8c7a2'; c.beginPath(); c.moveTo(-w / 2, -34); c.lineTo(2, -26); c.lineTo(-w / 2, -18); c.fill(); }
  c.restore();
}

// Pluma blanca con un cabo de cinta azul.
function drawFeather(c, x, y, t) {
  c.save(); c.translate(x, y + Math.sin(t * 1.8) * 3); c.rotate(-0.5 + Math.sin(t * 1.1) * 0.12);
  c.strokeStyle = '#2f5fae'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-2, 10); c.quadraticCurveTo(-10, 16 + Math.sin(t * 2.6) * 2, -15, 11 + Math.sin(t * 2.1) * 3); c.stroke();
  c.fillStyle = '#f4f3ec'; c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(-7, 0, -3, -13); c.quadraticCurveTo(0, -17, 2, -13); c.quadraticCurveTo(7, 0, 0, 12); c.fill();
  c.strokeStyle = 'rgba(120,130,150,.7)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -13); c.moveTo(0, 2); c.lineTo(-3.4, -3); c.moveTo(0, -3); c.lineTo(3, -8); c.stroke();
  c.restore();
}

function drawCrown(c, o) {
  c.save(); c.translate(o.x, o.y - 6); c.rotate(o.rot);
  c.fillStyle = '#c9a35a'; c.beginPath(); c.moveTo(-8, 5); c.lineTo(-9, -6); c.lineTo(-4.5, -1); c.lineTo(0, -8); c.lineTo(4.5, -1); c.lineTo(9, -6); c.lineTo(8, 5); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(14,10,18,.9)'; c.lineWidth = 1; c.stroke();
  c.fillStyle = '#8a1a26'; c.beginPath(); c.arc(0, 1, 1.6, 0, TAU); c.fill();
  c.restore();
}

// Puerta del torreón y su asta: carmesí hasta que ondea la señal de paz.
function drawFinale(c, f, t) {
  const x = f.doorX, y = f.y, o = ease(f.open);
  if (o > 0) { const g = c.createLinearGradient(0, y - 80, 0, y); g.addColorStop(0, rgba(255, 196, 120, 0.1 * o)); g.addColorStop(1, rgba(255, 196, 120, 0.42 * o)); c.fillStyle = g; c.beginPath(); gothicPath(c, x, y, y - 72, 52); c.fill(); }
  const w = 52 * (1 - o * 0.78);
  c.save(); c.beginPath(); gothicPath(c, x, y, y - 72, 52); c.clip();
  c.fillStyle = '#3a2a1c'; c.fillRect(x - 26, y - 130, w, 130);
  c.fillStyle = 'rgba(255,226,180,.1)'; for (let i = 1; i < 5; i++) c.fillRect(x - 26 + (w * i) / 5, y - 130, 1.2, 130);
  c.fillStyle = '#17181f'; c.fillRect(x - 26, y - 96, w, 5); c.fillRect(x - 26, y - 36, w, 5);
  if (o < 0.3) { c.fillStyle = '#c9a35a'; c.beginPath(); c.arc(x + 14, y - 56, 2.6, 0, TAU); c.fill(); }
  c.restore();
  // Asta en el pretil: el pendón carmesí del rey cede ante uno blanco, señal de paz para el valle.
  const px = f.edgeX + 74, py = y - 168;
  c.strokeStyle = '#1c1d26'; c.lineCap = 'round'; c.lineWidth = 4; c.beginPath(); c.moveTo(px, y - 40); c.lineTo(px, py - 8); c.stroke();
  c.lineWidth = 2.5; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 44, py); c.stroke();
  c.fillStyle = '#c9a35a'; c.beginPath(); c.arc(px, py - 10, 3, 0, TAU); c.fill();
  if (f.flag < 1) drawBanner(c, { x: px + 24, y: py, ph: 1 }, t, 0, 1 - 0.75 * ease(f.flag));
  if (f.flag > 0) drawBanner(c, { x: px + 24, y: py, ph: 1 }, t, 1, ease(f.flag));
}

function drawBird(c, x, y, flap, s) {
  const w = Math.sin(flap) * 0.9;
  c.strokeStyle = 'rgba(14,16,26,.9)'; c.lineWidth = 1.8 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 11 * s, y - w * 7 * s); c.quadraticCurveTo(x - 5 * s, y - 3 * s - w * 2 * s, x, y); c.quadraticCurveTo(x + 5 * s, y - 3 * s - w * 2 * s, x + 11 * s, y - w * 7 * s); c.stroke();
}

// ---------------------------------------------------------------- Mecanismos de la ampliación
function drawPlat(c, m) { // plataforma móvil: tablón colgado de cadenas, o pala de la noria
  const x = m.x, y = m.y, w = m.w;
  if (m.type === 'lin') {
    c.strokeStyle = 'rgba(20,20,26,.9)'; c.lineWidth = 2; c.setLineDash([4, 3]);
    c.beginPath(); c.moveTo(x - w / 2 + 6, y); c.lineTo(x - w / 2 + 6, m.top); c.moveTo(x + w / 2 - 6, y); c.lineTo(x + w / 2 - 6, m.top); c.stroke(); c.setLineDash([]);
  }
  c.fillStyle = '#2a1e14'; c.fillRect(x - w / 2, y, w, 11);
  c.fillStyle = shade(L.theme.wood, 1.05); c.fillRect(x - w / 2, y, w, 7);
  c.fillStyle = 'rgba(255,236,200,.2)'; c.fillRect(x - w / 2, y, w, 1.5);
  c.fillStyle = 'rgba(0,0,6,.45)'; for (let k = 1; k < w / 24; k++) c.fillRect(x - w / 2 + k * 24, y, 1.2, 7);
  c.fillStyle = '#50545f'; c.fillRect(x - w / 2, y - 1, 5, 9); c.fillRect(x + w / 2 - 5, y - 1, 5, 9);
  if (m.type === 'lin') { // farolillo: el tablón se distingue también en la penumbra
    const lx = x - w / 2 + 6, ly = y - 30;
    c.fillStyle = '#1c1a18'; c.fillRect(lx - 4, ly - 2, 8, 12); c.fillStyle = '#ffd28a'; c.fillRect(lx - 2.5, ly, 5, 7); c.fillStyle = '#fff3d0'; c.fillRect(lx - 1, ly + 2, 2, 3);
  }
}
function drawWheel(c, wh, t) { // noria del molino
  const a = t * wh.sp + wh.ph;
  c.save(); c.translate(wh.x, wh.y);
  c.strokeStyle = '#2a1e14'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, wh.r, 0, TAU); c.stroke();
  c.strokeStyle = shade(L.theme.wood, 0.8); c.lineWidth = 3.5; c.beginPath(); c.arc(0, 0, wh.r, 0, TAU); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(0, 0, wh.r * 0.62, 0, TAU); c.stroke();
  c.lineWidth = 5; c.strokeStyle = '#3a2a1c';
  for (let i = 0; i < 8; i++) { const b = a + (i * TAU) / 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(b) * wh.r, Math.sin(b) * wh.r); c.stroke(); }
  c.fillStyle = '#50545f'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.fillStyle = '#1c1d26'; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill();
  c.restore();
}
function drawBlade(c, b) { // péndulo de media luna
  const dx = Math.sin(b.th), dy = Math.cos(b.th), ex = b.ax + dx * b.len, ey = b.ay + dy * b.len;
  c.lineCap = 'round'; c.strokeStyle = '#17181f'; c.lineWidth = 4; c.beginPath(); c.moveTo(b.ax, b.ay); c.lineTo(ex, ey); c.stroke();
  c.strokeStyle = 'rgba(190,198,214,.5)'; c.lineWidth = 1.2; c.setLineDash([2, 5]); c.beginPath(); c.moveTo(b.ax, b.ay); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#2a2c36'; c.beginPath(); c.arc(b.ax, b.ay, 6, 0, TAU); c.fill();
  c.save(); c.translate(ex, ey); c.rotate(-b.th);
  c.beginPath(); c.moveTo(-30, -6); c.quadraticCurveTo(0, 30, 30, -6); c.quadraticCurveTo(0, 8, -30, -6); c.closePath();
  const g = c.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, '#6c7482'); g.addColorStop(0.5, '#dfe6f0'); g.addColorStop(1, '#5a6270'); c.fillStyle = g; c.fill();
  c.strokeStyle = '#0c0d12'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#2a2c36'; c.fillRect(-5, -12, 10, 12);
  c.restore();
}
function drawJet(c, j) { // rejilla del surtidor de fuego
  c.fillStyle = '#0c0d12'; c.fillRect(j.x - 15, j.y - 4, 30, 5);
  c.fillStyle = j.hot > 0 ? css(mix([70, 72, 82], [255, 150, 60], Math.min(1, j.hot))) : '#464852';
  for (let k = -12; k <= 9; k += 6) c.fillRect(j.x + k, j.y - 4, 3, 4);
}
function drawDrop(c, d) { // carga colgada: se suelta cortando la maroma del amarre
  c.lineCap = 'round';
  c.fillStyle = '#2a1e14'; c.fillRect(d.tieX - 4, d.tieY - 6, 8, 50); c.fillStyle = shade(L.theme.wood, 0.9); c.fillRect(d.tieX - 3, d.tieY - 6, 4, 50); // poste del amarre
  if (d.t < 0) {
    c.strokeStyle = '#2c2015'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(d.tieX, d.tieY); c.lineTo(d.x, d.top); c.lineTo(d.x, d.y - 46); c.stroke();
    c.strokeStyle = 'rgba(214,186,134,.5)'; c.lineWidth = 1; c.setLineDash([3, 3.4]); c.beginPath(); c.moveTo(d.tieX, d.tieY); c.lineTo(d.x, d.top); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#50545f'; c.beginPath(); c.arc(d.x, d.top, 5, 0, TAU); c.fill();
    c.fillStyle = '#50545f'; c.fillRect(d.tieX - 5, d.tieY - 3, 10, 6); c.fillStyle = '#e6c88a'; c.beginPath(); c.arc(d.tieX, d.tieY, 2.4, 0, TAU); c.fill();
  } else { c.fillStyle = '#50545f'; c.fillRect(d.tieX - 5, d.tieY - 3, 10, 6); c.beginPath(); c.arc(d.x, d.top, 5, 0, TAU); c.fill(); }
  if (d.done) { // astillas en el suelo
    c.fillStyle = shade(L.theme.wood, 0.8); for (let k = 0; k < 5; k++) { c.save(); c.translate(d.x - 30 + k * 15, d.y - 4 - (k & 1) * 3); c.rotate(k * 1.3); c.fillRect(-12, -3, 24, 6); c.restore(); }
    return;
  }
  const x = d.x, y = d.y; // fardo de troncos atado
  c.strokeStyle = '#2c2015'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 46); c.lineTo(x - 24, y - 26); c.moveTo(x, y - 46); c.lineTo(x + 24, y - 26); c.stroke();
  for (const [ox, oy] of [[-16, -9], [0, -9], [16, -9], [-8, -23], [8, -23]]) {
    c.fillStyle = '#1e160e'; c.beginPath(); c.arc(x + ox, y + oy, 9.6, 0, TAU); c.fill();
    c.fillStyle = shade(L.theme.wood, 0.95); c.beginPath(); c.arc(x + ox, y + oy, 8.4, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,6,.35)'; c.lineWidth = 1; c.beginPath(); c.arc(x + ox, y + oy, 5, 0, TAU); c.stroke(); c.beginPath(); c.arc(x + ox, y + oy, 2, 0, TAU); c.stroke();
  }
  c.strokeStyle = '#c8b07c'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 25, y - 14); c.lineTo(x + 25, y - 14); c.stroke();
}
function drawPlume(c, x, y, t) { // pluma oculta
  c.save(); c.translate(x, y + Math.sin(t * 2.2 + x) * 3); c.rotate(0.35 + Math.sin(t * 1.3 + x) * 0.14);
  c.fillStyle = '#fbfaf4'; c.beginPath(); c.moveTo(0, 11); c.quadraticCurveTo(-6, 0, -2.5, -11); c.quadraticCurveTo(0, -15, 2, -11); c.quadraticCurveTo(6, 0, 0, 11); c.fill();
  c.strokeStyle = 'rgba(150,130,80,.9)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 13); c.lineTo(0, -11); c.stroke();
  c.restore();
}
