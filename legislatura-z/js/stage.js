'use strict';
/* LEGISLATURA Z · escenario: capas con paralaje, plano de juego (fachadas, suelo, obstáculos), cielo y clima */

const CW = 512;      // ancho lógico de cada trozo de capa
let Q = 1.5;         // resolución de los trozos del plano de juego
let RS = 1;          // escala de render (px de dispositivo por px lógico)

class Layer {
  constructor(p, q, items, o = {}) { this.p = p; this.q = q; this.items = items; this.pre = o.pre; this.post = o.post; this.chunks = new Map(); }
  chunk(i) {
    let c = this.chunks.get(i); if (c) return c;
    c = cv(CW * this.q, VH * this.q); const g = c.getContext('2d'); g.scale(this.q, this.q); g.translate(-i * CW, 0);
    const x0 = i * CW, x1 = x0 + CW;
    if (this.pre) this.pre(g, x0, x1);
    for (const it of this.items) {
      const m = it.m === undefined ? 100 : it.m;
      if (it.x + it.w + m < x0 || it.x - m > x1) continue;
      g.save(); g.translate(it.x, it.y || 0); it.draw(g, RNG(it.seed || 1)); g.restore();
    }
    if (this.post) this.post(g, x0, x1);
    c.g = g; this.chunks.set(i, c); return c;
  }
  draw(g, camx) {
    const ox = camx * this.p, i0 = Math.floor(ox / CW), i1 = Math.floor((ox + VW) / CW);
    for (let i = i0; i <= i1; i++) g.drawImage(this.chunk(i), Math.round((i * CW - ox) * RS) / RS, 0, CW + .6, VH);
    for (const k of this.chunks.keys()) if (k < i0 - 1) this.chunks.delete(k);
  }
  warm(camx) { const i = Math.floor((camx * this.p + VW) / CW) + 1; if (!this.chunks.has(i)) { this.chunk(i); return true; } return false; }
  /* sangre y restos: se pintan dentro del propio trozo, solo sobre lo ya opaco */
  stamp(img, x, y, w, rot, alpha, sq) {
    const i0 = Math.floor((x - w) / CW), i1 = Math.floor((x + w) / CW);
    for (let i = i0; i <= i1; i++) {
      const c = this.chunks.get(i); if (!c) continue; const g = c.g;
      g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alpha; g.translate(x, y); if (sq) g.scale(1, sq); if (rot) g.rotate(rot);
      g.drawImage(img, -w / 2, -w / 2, w, w); g.restore();
    }
  }
  bake(x, hw, fn, atop) {
    const i0 = Math.floor((x - hw) / CW), i1 = Math.floor((x + hw) / CW);
    for (let i = i0; i <= i1; i++) { const c = this.chunks.get(i); if (!c) continue; const g = c.g; g.save(); if (atop) g.globalCompositeOperation = 'source-atop'; fn(g); g.restore(); }
  }
}

/* ---------- materiales de fachada ---------- */
function brick(g, x, y, w, h, r) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < w * h / 500; i++) { g.fillStyle = r.c(.5) ? 'rgba(0,0,0,.14)' : 'rgba(255,220,180,.09)'; g.fillRect(x + Math.floor(r() * w / 18) * 18 + (Math.floor(r() * h / 8) % 2) * 9, y + Math.floor(r() * h / 8) * 8, 18, 8); }
  g.strokeStyle = 'rgba(20,10,5,.32)'; g.lineWidth = 1; g.beginPath();
  for (let yy = y; yy < y + h; yy += 8) { g.moveTo(x, yy); g.lineTo(x + w, yy); const o = (Math.round((yy - y) / 8) % 2) * 9; for (let xx = x + o; xx < x + w; xx += 18) { g.moveTo(xx, yy); g.lineTo(xx, yy + 8); } }
  g.stroke(); g.restore();
}
function ashlar(g, x, y, w, h, bw) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let yy = y, k = 0; yy < y + h; yy += 30, k++) {
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, yy, w, 2); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, yy + 2, w, 1.2);
    for (let xx = x + (k % 2) * bw / 2; xx < x + w; xx += bw) { g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(xx, yy, 2, 30); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(xx + 2, yy, 1, 30); }
  }
  g.restore();
}
function tileGrid(g, x, y, w, h) {
  g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = .8; g.beginPath();
  for (let yy = y; yy < y + h; yy += 11) { g.moveTo(x, yy); g.lineTo(x + w, yy); }
  for (let xx = x; xx < x + w; xx += 22) { g.moveTo(xx, y); g.lineTo(xx, y + h); }
  g.stroke();
}

function pilaster(g, x, T, wall) {
  if (T.st.mat === 'marble') {
    g.fillStyle = hgrad(g, x - 11, x + 11, [[0, shade(wall, -.25)], [.3, shade(wall, .22)], [.7, wall], [1, shade(wall, -.5)]]); g.fillRect(x - 10, 218, 20, 182);
    g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1; g.beginPath(); for (let i = -7; i <= 7; i += 3.5) { g.moveTo(x + i, 220); g.lineTo(x + i, 398); } g.stroke();
    g.fillStyle = shade(wall, .12); g.fillRect(x - 14, 206, 28, 12); g.fillStyle = shade(wall, -.15); g.fillRect(x - 13, 400, 26, 8); g.fillRect(x - 15, 408, 30, 12);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 14, 218, 28, 3);
  } else if (T.st.mat === 'tile') {
    g.fillStyle = hgrad(g, x - 8, x + 8, [[0, '#2a2c34'], [.5, '#4a4d58'], [1, '#1c1d22']]); g.fillRect(x - 7, 206, 14, 214);
    g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 3, 0); g.lineTo(x - 3, 420); g.moveTo(x + 2, 0); g.lineTo(x + 2, 420); g.stroke();
    g.fillStyle = '#7a7d86'; g.fillRect(x - 6, 300, 12, 16);
  } else {
    g.fillStyle = hgrad(g, x - 10, x + 10, [[0, shade(wall, .16)], [.6, shade(wall, -.05)], [1, shade(wall, -.35)]]); g.fillRect(x - 9, 206, 18, 192);
    g.fillStyle = shade(wall, .2); g.fillRect(x - 12, 206, 24, 8);
    g.fillStyle = vgrad(g, 394, 420, [[0, shade(wall, -.3)], [1, shade(wall, -.55)]]); g.fillRect(x - 13, 394, 26, 26);
    g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x - 13, 394, 26, 1.5);
  }
}

/* ---------- planta alta ---------- */
function upper(g, x, bw, T, r, wall) {
  const S = T.st, n = bw > 150 ? 2 : 1;
  for (let k = 0; k < n; k++) {
    const cx = x + bw * (k + .5) / n;
    if (S.upper === 'balcony') {
      const ww = 44, wy = 42, wh = 120;
      g.fillStyle = shade(wall, .2); g.fillRect(cx - ww / 2 - 6, wy - 8, ww + 12, wh + 8); g.fillRect(cx - ww / 2 - 10, wy - 15, ww + 20, 7);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(cx - ww / 2 - 10, wy - 8, ww + 20, 2.5);
      win(g, cx - ww / 2, wy, ww, wh, T, r, { wall, bars: 2, sill: false });
      if (S.shutters) {
        const c = r.p(S.shutters);
        for (const s of [-1, 1]) { const sx = cx + s * (ww / 2 + 9) - 8; g.fillStyle = hgrad(g, sx, sx + 16, [[0, shade(c, s < 0 ? .1 : -.2)], [1, shade(c, s < 0 ? -.2 : .1)]]); g.fillRect(sx, wy, 16, wh); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .8; g.beginPath(); for (let yy = wy + 4; yy < wy + wh; yy += 5) { g.moveTo(sx + 2, yy); g.lineTo(sx + 14, yy); } g.stroke(); }
      }
      railing(g, cx - ww / 2 - 14, wy + wh - 36, ww + 28, 36, { slab: shade(wall, .1) });
      if (r.c(.35)) for (let i = 0; i < 9; i++) { const px = cx - ww / 2 - 10 + r() * (ww + 20), py = wy + wh - 38 + r() * 8; g.fillStyle = T.foliage2; g.beginPath(); g.arc(px, py, r.r(3, 6), 0, TAU); g.fill(); g.fillStyle = r.p(['#d0312d', '#e0609a', '#f2d21b']); g.beginPath(); g.arc(px + 1, py - 2, 1.8, 0, TAU); g.fill(); }
      else if (r.c(.14)) { const c = r.p(['#b3121d', '#1f3f7a', '#2e7d4f', '#e07a1f']); g.fillStyle = c; g.fillRect(cx - 22, wy + wh - 30, 44, 52); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(cx - 22, wy + wh - 30, 44, 5); g.fillStyle = '#fff'; g.font = 'bold 13px Impact, sans-serif'; g.textAlign = 'center'; g.fillText(r.p(T.slogans), cx, wy + wh, 40); }
    } else if (S.upper === 'sash') {
      const ww = 42, wy = 58, wh = 104;
      g.fillStyle = T.trim; g.fillRect(cx - ww / 2 - 6, wy - 14, ww + 12, 12); g.fillStyle = shade(T.trim, -.2); poly(g, [cx - 5, wy - 16, cx + 5, wy - 16, cx + 3.5, wy - 2, cx - 3.5, wy - 2]); g.fill();
      win(g, cx - ww / 2, wy, ww, wh, T, r, { wall, bars: 1, fw: 2.6 });
      if (r.c(.3)) { g.fillStyle = '#2a1f18'; g.fillRect(cx - ww / 2 - 3, wy + wh - 4, ww + 6, 8); for (let i = 0; i < 9; i++) { g.fillStyle = r.p(['#d0312d', '#e0609a', '#f4f0e0', '#3a5a34']); g.beginPath(); g.arc(cx - ww / 2 + r() * ww, wy + wh - 6 - r() * 5, 3, 0, TAU); g.fill(); } }
      if (k === 0 && r.c(.4)) { g.fillStyle = '#17181b'; g.fillRect(x + 6, -20, 5, 226); for (let yy = 20; yy < 200; yy += 60) g.fillRect(x + 4, yy, 9, 3); }
    } else if (S.upper === 'pediment') {
      const ww = 44, wy = 64, wh = 96;
      g.fillStyle = shade(wall, .16); g.fillRect(cx - ww / 2 - 7, wy - 8, ww + 14, wh + 10);
      g.fillStyle = shade(wall, .26); poly(g, [cx - ww / 2 - 13, wy - 8, cx, wy - 28, cx + ww / 2 + 13, wy - 8]); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(cx - ww / 2 - 13, wy - 8, ww + 26, 2.5);
      win(g, cx - ww / 2, wy, ww, wh, T, r, { wall, bars: 2 });
      g.fillStyle = shade(wall, .12); for (let i = -22; i <= 22; i += 6.2) g.fillRect(cx + i - 1.5, wy + wh + 8, 3, 12); g.fillRect(cx - 27, wy + wh + 6, 54, 2.5); g.fillRect(cx - 27, wy + wh + 19, 54, 3);
    } else { // letreros (Tokio)
      const ww = bw / n - 30, wy = 56 + k * 4, wh = 58;
      win(g, cx - ww / 2, wy, ww, wh, T, r, { wall, bars: 1, litP: .7, sill: false });
      g.fillStyle = hgrad(g, cx - 14, cx + 14, [[0, '#8f949c'], [1, '#4f535a']]); rr(g, cx - 14, wy + wh + 10, 28, 19, 2); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(cx - 5, wy + wh + 19.5, 6.5, 0, TAU); g.stroke(); g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(cx + 5, wy + wh + 13 + i * 4); g.lineTo(cx + 12, wy + wh + 13 + i * 4); } g.stroke();
      if (r.c(.75)) {
        const c = r.p(T.neon), sx = cx + (k ? 1 : -1) * (ww / 2 + 4) - 12, sy = 14, sh2 = 150, s = r.p(T.kana);
        g.fillStyle = '#0a0a0e'; g.fillRect(sx, sy, 24, sh2); g.strokeStyle = c; g.lineWidth = 2; g.strokeRect(sx + 2, sy + 2, 20, sh2 - 4);
        g.fillStyle = c; g.font = 'bold 19px sans-serif'; g.textAlign = 'center'; for (let i = 0; i < s.length && i < 6; i++) g.fillText(s[i], sx + 12, sy + 26 + i * 23);
        glow(g, sx + 12, sy + sh2 / 2, sh2 * .75, c, .32);
      }
    }
  }
  if (S.upper === 'signs') { g.strokeStyle = 'rgba(8,8,10,.8)'; g.lineWidth = 1.2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x, 150 + i * 9); g.quadraticCurveTo(x + bw / 2, 168 + i * 11, x + bw, 152 + i * 8); g.stroke(); } }
}

/* ---------- locales de planta baja ---------- */
function bayShop(g, x, w, T, r, wall, o = {}) {
  const col = o.col || r.p(T.shopCols), lit = r.c(T.shopLit);
  g.fillStyle = vgrad(g, 210, 420, [[0, shade(col, .12)], [1, shade(col, -.42)]]); g.fillRect(x, 210, w, 210);
  g.fillStyle = shade(col, -.32); g.fillRect(x + 4, 214, w - 8, 32); g.strokeStyle = shade(col, .3); g.lineWidth = 1; g.strokeRect(x + 4.5, 214.5, w - 9, 31);
  g.fillStyle = o.gold || r.p(['#e9c46a', '#f2ecdd', '#e9c46a']); g.font = 'bold 19px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(o.name || r.p(T.shopNames), x + w / 2, 231, w - 18); g.textBaseline = 'alphabetic';
  const dw = w > 118 ? 40 : 0, left = r.c(.5), gx = x + 7 + (left && dw ? dw + 5 : 0), gw = w - 14 - (dw ? dw + 5 : 0), gy = 254, gh = 136;
  const lc = r.p(T.lit);
  g.fillStyle = lit ? vgrad(g, gy, gy + gh, [[0, shade(lc, .1)], [1, shade(lc, -.5)]]) : vgrad(g, gy, gy + gh, [[0, T.glass[0]], [1, T.glass[1]]]);
  g.fillRect(gx, gy, gw, gh);
  for (let k = 0; k < Math.floor(gw / 16); k++) {
    const bh = r.r(14, 62), bx = gx + 4 + k * 16 + r.r(-2, 2);
    g.fillStyle = lit ? rgba(r.p(['#3a1a0a', '#1a2a3a', '#4a3a1a', '#2a0a0a']), .78) : 'rgba(0,0,0,.42)';
    if (r.c(.5)) g.fillRect(bx, gy + gh - bh, r.r(6, 12), bh); else { g.beginPath(); g.ellipse(bx + 5, gy + gh - bh * .5, 5, bh * .5, 0, 0, TAU); g.fill(); }
  }
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(gx, gy + gh - 10, gw, 10);
  g.fillStyle = 'rgba(255,255,255,.07)'; poly(g, [gx + gw * .1, gy + gh, gx + gw * .5, gy, gx + gw * .7, gy, gx + gw * .3, gy + gh]); g.fill();
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(gx, gy, gw, 7);
  g.strokeStyle = shade(col, .35); g.lineWidth = 2.4; g.strokeRect(gx, gy, gw, gh); if (gw > 70) { g.beginPath(); g.moveTo(gx + gw / 2, gy); g.lineTo(gx + gw / 2, gy + gh); g.stroke(); }
  g.fillStyle = shade(col, -.48); g.fillRect(gx - 2, gy + gh + 2, gw + 4, 418 - gy - gh); g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; g.strokeRect(gx + 3, gy + gh + 7, gw - 6, 17);
  if (dw) {
    const dx = left ? x + 6 : x + w - dw - 6;
    g.fillStyle = shade(col, -.2); g.fillRect(dx, gy, dw, 420 - gy);
    g.fillStyle = lit ? rgba(lc, .8) : T.glass[0]; g.fillRect(dx + 5, gy + 8, dw - 10, 88);
    g.strokeStyle = shade(col, .35); g.lineWidth = 1.6; g.strokeRect(dx + 5, gy + 8, dw - 10, 88); g.strokeRect(dx + .8, gy + .8, dw - 1.6, 419 - gy);
    g.fillStyle = '#c8a03a'; g.fillRect(dx + (left ? dw - 9 : 4), gy + 104, 4, 13);
    g.fillStyle = shade(col, -.45); g.fillRect(dx + 5, gy + 124, dw - 10, 36);
  }
  if (lit) glow(g, gx + gw / 2, gy + gh * .6, gw * .9, lc, .2);
  if (o.awn || r.c(T.awnP)) awning(g, x - 2, 246, w + 4, o.awnCol || r.p(T.awnCols), r);
}

function bayCafe(g, x, w, T, r, wall) {
  bayShop(g, x, w, T, r, wall, { awn: true });
  for (let k = 0; k < Math.floor(w / 72); k++) {
    const tx = x + 34 + k * 72;
    g.strokeStyle = '#15161a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(tx, 398); g.lineTo(tx, 420); g.moveTo(tx - 8, 420); g.lineTo(tx + 8, 420); g.stroke();
    g.fillStyle = '#d8d2c2'; g.beginPath(); g.ellipse(tx, 397, 14, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(tx, 399, 14, 2, 0, 0, PI); g.fill();
    for (const s of [-1, 1]) { const cx = tx + s * 24; g.strokeStyle = '#2a2a2e'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(cx - 6, 420); g.lineTo(cx - 6, 403); g.lineTo(cx + 6, 403); g.lineTo(cx + 6, 420); g.moveTo(cx + s * 6, 403); g.lineTo(cx + s * 7, 380); g.stroke(); g.fillStyle = r.p(T.awnCols); g.fillRect(cx - 7, 401, 14, 3.5); g.fillRect(cx + s * 6 - 1.5, 380, 3.5, 12); }
  }
}

function bayDoor(g, x, w, T, r, wall) {
  const dw = Math.min(w - 26, 86), dx = x + (w - dw) / 2, top = 270, col = r.p(T.doorCols), arch = T.st.mat !== 'marble' && T.st.mat !== 'tile';
  g.fillStyle = shade(wall, .18);
  if (arch) { g.beginPath(); g.moveTo(dx - 11, 420); g.lineTo(dx - 11, top); g.arc(dx + dw / 2, top, dw / 2 + 11, PI, TAU); g.lineTo(dx + dw + 11, 420); g.fill(); }
  else { g.fillRect(dx - 11, top - 12, dw + 22, 432 - top); poly(g, [dx - 18, top - 12, dx + dw / 2, top - 36, dx + dw + 18, top - 12]); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(dx - 18, top - 12, dw + 36, 3); }
  g.fillStyle = vgrad(g, top, 420, [[0, shade(col, .16)], [1, shade(col, -.4)]]); g.fillRect(dx, top, dw, 420 - top);
  if (arch) {
    g.fillStyle = r.c(T.shopLit) ? rgba(T.lit[0], .85) : T.glass[0]; g.beginPath(); g.arc(dx + dw / 2, top, dw / 2, PI, TAU); g.fill();
    g.strokeStyle = shade(col, -.1); g.lineWidth = 2; g.beginPath(); for (let k = 1; k < 4; k++) { const a = PI + k * PI / 4; g.moveTo(dx + dw / 2, top); g.lineTo(dx + dw / 2 + Math.cos(a) * dw / 2, top + Math.sin(a) * dw / 2); } g.moveTo(dx, top); g.lineTo(dx + dw, top); g.stroke();
  }
  for (let leaf = 0; leaf < 2; leaf++) for (let p = 0; p < 3; p++) {
    const px = dx + leaf * dw / 2 + 6, py = top + 9 + p * 47, pw = dw / 2 - 12, ph = 39;
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(px, py, pw, ph);
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py + ph); g.lineTo(px + pw, py + ph); g.lineTo(px + pw, py); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.moveTo(px, py + ph); g.lineTo(px, py); g.lineTo(px + pw, py); g.stroke();
  }
  g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(dx + dw / 2, top); g.lineTo(dx + dw / 2, 420); g.stroke();
  g.fillStyle = '#c8a03a'; g.beginPath(); g.arc(dx + dw / 2 - 5, top + 82, 2.6, 0, TAU); g.arc(dx + dw / 2 + 5, top + 82, 2.6, 0, TAU); g.fill();
  g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(dx, top, dw, 9);
  g.fillStyle = shade(wall, .1); g.fillRect(dx - 16, 412, dw + 32, 8); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(dx - 16, 411, dw + 32, 1.5);
  g.fillStyle = '#1b2a4a'; g.fillRect(dx + dw + 16, 300, 15, 11); g.fillStyle = '#fff'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText(String(r.i(1, 99)), dx + dw + 23.5, 308.5);
}

function bayShutter(g, x, w, T, r, wall) {
  const sx = x + 6, sw = w - 12, top = 238, base = r.p(['#70757b', '#5c6166', '#7a705e', '#4a5560']);
  g.fillStyle = '#17181b'; g.fillRect(sx - 3, top - 16, sw + 6, 17);
  g.fillStyle = vgrad(g, top, 420, [[0, shade(base, .1)], [1, shade(base, -.4)]]); g.fillRect(sx, top, sw, 420 - top);
  g.strokeStyle = 'rgba(0,0,0,.36)'; g.lineWidth = 1; g.beginPath(); for (let y = top + 5; y < 420; y += 6) { g.moveTo(sx, y); g.lineTo(sx + sw, y); } g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); for (let y = top + 6.5; y < 420; y += 6) { g.moveTo(sx, y); g.lineTo(sx + sw, y); } g.stroke();
  graffiti(g, sx + 4, top + 26, sw - 8, 140, r);
  if (sw > 60 && r.c(.75)) poster(g, sx + r.r(4, sw - 50), top + r.r(30, 80), 46, 64, r, T);
  if (sw > 110 && r.c(.5)) poster(g, sx + r.r(sw / 2, sw - 50), top + r.r(30, 80), 46, 64, r, T);
  g.fillStyle = '#1d2024'; g.fillRect(sx + sw / 2 - 9, 409, 18, 7);
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(sx, top, sw, 6);
}

function bayArch(g, x, w, T, r, wall) {
  const aw = Math.min(w - 18, 112), ax = x + (w - aw) / 2, top = 286;
  const path = (m) => { g.beginPath(); g.moveTo(ax - m, 420); g.lineTo(ax - m, top); g.arc(ax + aw / 2, top, aw / 2 + m, PI, TAU); g.lineTo(ax + aw + m, 420); g.closePath(); };
  g.fillStyle = shade(wall, .16); path(11); g.fill();
  g.fillStyle = vgrad(g, top - aw / 2, 420, [[0, '#040405'], [1, '#16161b']]); path(0); g.fill();
  g.save(); path(0); g.clip();
  glow(g, ax + aw / 2, 392, aw * .55, T.lamp, .14);
  g.strokeStyle = '#25272c'; g.lineWidth = 2.2; g.beginPath(); for (let i = 5; i < aw; i += 9) { g.moveTo(ax + i, top - aw / 2); g.lineTo(ax + i, 420); } g.moveTo(ax, 306); g.lineTo(ax + aw, 306); g.moveTo(ax, 404); g.lineTo(ax + aw, 404); g.stroke();
  g.restore();
  g.fillStyle = shade(wall, .28); poly(g, [ax + aw / 2 - 8, top - aw / 2 - 13, ax + aw / 2 + 8, top - aw / 2 - 13, ax + aw / 2 + 5, top - aw / 2 + 4, ax + aw / 2 - 5, top - aw / 2 + 4]); g.fill();
}

function bayPub(g, x, w, T, r, wall) {
  const names = T.shopNames.filter(n => n.indexOf('THE') === 0);
  bayShop(g, x, w, T, r, wall, { col: r.p(['#143024', '#3a0f12', '#101a30']), name: r.p(names), gold: '#e9c46a' });
  for (const s of [.16, .84]) {
    const lx = x + w * s;
    g.strokeStyle = '#0e0e10'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, 246); g.lineTo(lx, 262); g.stroke();
    g.fillStyle = '#0e0e10'; g.fillRect(lx - 6, 261, 12, 3); g.fillRect(lx - 6, 277, 12, 2.5); g.fillStyle = '#ffe2a8'; g.fillRect(lx - 4.5, 264, 9, 13);
    glow(g, lx, 270, 52, '#ffd58a', .5);
  }
  const bx = x + w / 2; g.strokeStyle = '#0e0e10'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx - 8, 246); g.lineTo(bx, 262); g.lineTo(bx + 8, 246); g.stroke();
  for (let i = 0; i < 16; i++) { g.fillStyle = r.p(['#2f4a2a', '#3f6a34', '#d0312d', '#e0609a', '#f2d21b']); g.beginPath(); g.arc(bx + r.r(-15, 15), 266 + r.r(-6, 9), r.r(3, 5.5), 0, TAU); g.fill(); }
}

function bayNeon(g, x, w, T, r, wall) {
  const c = r.p(T.neon);
  g.fillStyle = vgrad(g, 210, 420, [[0, '#1a1c24'], [1, '#0c0d12']]); g.fillRect(x, 210, w, 210);
  g.fillStyle = '#08080c'; g.fillRect(x + 4, 214, w - 8, 34); g.strokeStyle = c; g.lineWidth = 2; g.strokeRect(x + 7, 217, w - 14, 28);
  g.fillStyle = c; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r.p(T.shopNames), x + w / 2, 232, w - 22); g.textBaseline = 'alphabetic';
  glow(g, x + w / 2, 231, w * .7, c, .34);
  const gx = x + 8, gw = w - 16;
  g.fillStyle = vgrad(g, 256, 420, [[0, '#ffd27a'], [1, '#8a4a1a']]); g.fillRect(gx, 256, gw, 164);
  g.fillStyle = 'rgba(30,10,0,.62)'; g.fillRect(gx, 366, gw, 54);
  for (let k = 0; k < Math.floor(gw / 30); k++) { const hx = gx + 16 + k * 30 + r.r(-4, 4); g.beginPath(); g.arc(hx, 346, 8, 0, TAU); g.fill(); g.fillRect(hx - 11, 354, 22, 16); }
  const n = Math.max(3, Math.floor(gw / 27)), nw = gw / n, s = r.p(T.kana);
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#1c2f6a' : '#243a82'; g.fillRect(gx + i * nw + 1, 256, nw - 2, 54 + (i % 2) * 4); }
  g.fillStyle = '#f2f2f2'; g.font = 'bold 21px sans-serif'; g.textAlign = 'center'; for (let i = 0; i < n; i++) if (s[i % s.length]) g.fillText(s[i % s.length], gx + i * nw + nw / 2, 293);
  for (const k of [.1, .9]) {
    const lx = x + w * k;
    g.fillStyle = rgrad(g, lx - 2, 326, 2, 17, [[0, '#ffc0a8'], [.55, '#e0312a'], [1, '#8a1410']]); g.beginPath(); g.ellipse(lx, 330, 11, 15, 0, 0, TAU); g.fill();
    g.fillStyle = '#121216'; g.fillRect(lx - 6, 313, 12, 3); g.fillRect(lx - 6, 344, 12, 3); g.font = 'bold 12px sans-serif'; g.fillText('酒', lx, 335);
    glow(g, lx, 330, 52, '#ff5a3a', .45);
  }
  g.strokeStyle = '#2a2c34'; g.lineWidth = 3; g.strokeRect(gx, 256, gw, 164);
  glow(g, x + w / 2, 344, w * .8, '#ffc070', .2);
}

function bayColumns(g, x, w, T, r, wall) {
  g.fillStyle = vgrad(g, 210, 420, [[0, shade(wall, -.5)], [1, shade(wall, -.66)]]); g.fillRect(x, 210, w, 210);
  const ww = Math.min(w - 44, 72), wx = x + (w - ww) / 2;
  win(g, wx, 236, ww, 150, T, r, { wall: shade(wall, -.3), bars: 3, frame: '#5a4628', fw: 2.6 });
  g.fillStyle = shade(wall, -.22); g.fillRect(x, 398, w, 22); g.fillStyle = shade(wall, -.05); g.fillRect(x, 398, w, 2.5); g.fillRect(x, 408, w, 2.5);
}

const BAY = { shop: bayShop, cafe: bayCafe, door: bayDoor, shutter: bayShutter, arch: bayArch, pub: bayPub, neon: bayNeon, columns: bayColumns };

/* ---------- tramos del plano de juego ---------- */
function stBldg(g, w, T, r, seg) {
  const wall = r.p(T.walls), S = T.st;
  g.fillStyle = vgrad(g, -20, WALL_BASE, [[0, shade(wall, .05)], [.5, wall], [1, shade(wall, -.36)]]); g.fillRect(0, -20, w, WALL_BASE + 20);
  if (S.mat === 'brick') brick(g, 0, -20, w, WALL_BASE + 20, r);
  else if (S.mat === 'stone' || S.mat === 'marble') ashlar(g, 0, 210, w, 210, S.mat === 'marble' ? 66 : 50);
  else if (S.mat === 'tile') tileGrid(g, 0, -20, w, WALL_BASE + 20);
  const nb = Math.max(2, Math.round(w / 160)), bw = w / nb;
  for (let i = 0; i < nb; i++) upper(g, i * bw, bw, T, r, wall);
  g.fillStyle = vgrad(g, 184, 205, [[0, shade(wall, .3)], [.5, shade(wall, .08)], [1, shade(wall, -.4)]]); g.fillRect(-2, 184, w + 4, 21);
  if (S.mat !== 'tile' && S.mat !== 'brick') { g.fillStyle = shade(wall, -.32); for (let x = 2; x < w; x += 9) g.fillRect(x, 198, 5, 5); }
  g.fillStyle = 'rgba(0,0,0,.36)'; g.fillRect(0, 205, w, 6);
  for (let i = 0; i < nb; i++) BAY[seg && seg.bays ? seg.bays[i] : r.p(S.bays)](g, i * bw + 10, bw - 20, T, r, wall);
  for (let i = 0; i <= nb; i++) pilaster(g, i * bw, T, wall);
  g.fillStyle = vgrad(g, 310, 420, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.36)']]); g.fillRect(0, 310, w, 110);
  stains(g, w, r, -10, 400);
  tex(g, 0, -20, w, WALL_BASE + 20, 1);
  g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(w - 5, -20, 5, 440); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, -20, 2, 440);
}

function stFence(g, w, T, r) {
  // seto y árboles detrás
  for (let x = 60 + r() * 60; x < w - 40; x += r.r(150, 240)) tree(g, x, T, r, r.r(270, 340));
  g.fillStyle = T.foliage; for (let x = -10; x < w + 10; x += 22) { g.beginPath(); g.arc(x + r.r(-4, 4), 352 + r.r(-8, 6), r.r(18, 28), 0, TAU); g.fill(); }
  g.fillStyle = rgba(T.foliage2, .35); for (let x = 0; x < w; x += 18) { g.beginPath(); g.arc(x + r.r(-5, 5), 340 + r.r(-8, 8), r.r(6, 11), 0, TAU); g.fill(); }
  // murete
  const st = T.trim;
  g.fillStyle = vgrad(g, 372, 420, [[0, shade(st, -.12)], [1, shade(st, -.5)]]); g.fillRect(0, 374, w, 46);
  g.fillStyle = shade(st, .1); g.fillRect(-1, 369, w + 2, 6); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 375, w, 2.5);
  ashlar(g, 0, 377, w, 43, 44); tex(g, 0, 366, w, 54, 1);
  // verja
  g.strokeStyle = '#121316'; g.lineWidth = 2.6; g.beginPath(); for (let x = 5; x < w; x += 9) { g.moveTo(x, 300); g.lineTo(x, 370); } g.stroke();
  g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 310); g.lineTo(w, 310); g.moveTo(0, 362); g.lineTo(w, 362); g.stroke();
  g.fillStyle = '#121316'; for (let x = 5; x < w; x += 9) { poly(g, [x - 2.6, 301, x, 291, x + 2.6, 301]); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = .8; g.beginPath(); for (let x = 5; x < w; x += 9) { g.moveTo(x - 1, 300); g.lineTo(x - 1, 370); } g.stroke();
  // pilares
  for (let x = 0; x <= w; x += w / Math.max(1, Math.round(w / 150))) {
    g.fillStyle = hgrad(g, x - 13, x + 13, [[0, shade(st, .1)], [.6, shade(st, -.1)], [1, shade(st, -.45)]]); g.fillRect(x - 12, 292, 24, 128);
    g.fillStyle = shade(st, .16); g.fillRect(x - 15, 286, 30, 8); poly(g, [x - 13, 286, x, 274, x + 13, 286]); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 12, 294, 24, 2.5);
    if (r.c(.45)) poster(g, x - 21, 312, 42, 58, r, T);
  }
  tex(g, 0, 270, w, 150, .6);
}

function stHoard(g, w, T, r) {
  const top = 292, pw = 61;
  for (let x = 0, i = 0; x < w; x += pw, i++) {
    const c = shade(T.hoardCol, r.r(-.14, .1));
    g.fillStyle = vgrad(g, top, 420, [[0, shade(c, .08)], [1, shade(c, -.38)]]); g.fillRect(x, top, pw, 128);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + pw - 2, top, 2, 128); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, top, 1.5, 128);
    if (r.c(.62)) poster(g, x + 7, top + r.r(12, 34), 47, 66, r, T);
    else if (r.c(.5)) graffiti(g, x + 2, top + 16, pw - 4, 86, r);
  }
  g.fillStyle = '#1c1c1f'; g.fillRect(0, top - 5, w, 6);
  g.save(); g.beginPath(); g.rect(0, 404, w, 16); g.clip(); g.fillStyle = '#e6c21a'; g.fillRect(0, 404, w, 16); g.fillStyle = '#151515'; for (let x = -20; x < w + 20; x += 22) { poly(g, [x, 420, x + 11, 420, x + 25, 404, x + 14, 404]); g.fill(); } g.restore();
  g.save(); g.globalAlpha = .82; g.fillStyle = T.hoardCol === '#d8d8d2' ? '#b3121d' : '#f2ecdd'; g.font = 'bold 30px Impact, "Arial Narrow", sans-serif'; g.textAlign = 'center';
  for (let x = 150; x < w - 60; x += 330) g.fillText(T.hoardTxt, x, 396);
  g.restore();
  g.fillStyle = vgrad(g, 340, 420, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.34)']]); g.fillRect(0, 340, w, 80);
  tex(g, 0, top - 6, w, 134, 1);
}

function special(g, x, T, r) {
  const k = T.special;
  if (k === 'kiosk') {
    g.fillStyle = vgrad(g, 300, 420, [[0, '#2f5a44'], [1, '#14281e']]); g.fillRect(x - 58, 304, 116, 116);
    g.fillStyle = vgrad(g, 320, 392, [[0, '#ffe2a0'], [1, '#a8742a']]); g.fillRect(x - 50, 322, 100, 66);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { g.fillStyle = r.p(['#b3121d', '#1f3f7a', '#e8e2d0', '#e07a1f', '#2e7d4f', '#d9c36a']); g.fillRect(x - 47 + i * 12, 326 + j * 20, 10, 15); }
    g.fillStyle = '#1e3a2c'; poly(g, [x - 70, 304, x + 70, 304, x + 58, 284, x - 58, 284]); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x - 58, 284, 116, 2);
    g.fillStyle = '#f2ecdd'; g.font = 'bold 15px Georgia, serif'; g.textAlign = 'center'; g.fillText('PRENSA', x, 300);
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 58, 304, 116, 5); glow(g, x, 356, 110, '#ffd27a', .3);
  } else if (k === 'morris') {
    g.fillStyle = hgrad(g, x - 28, x + 28, [[0, '#12241a'], [.45, '#2f5a40'], [1, '#0e1a13']]); g.fillRect(x - 27, 262, 54, 158);
    g.fillRect(x - 31, 252, 62, 12); g.fillRect(x - 31, 408, 62, 12);
    g.beginPath(); g.ellipse(x, 252, 30, 26, 0, PI, TAU); g.fill(); g.fillRect(x - 2, 212, 4, 16); g.beginPath(); g.arc(x, 212, 4, 0, TAU); g.fill();
    poster(g, x - 23, 272, 46, 62, r, T); poster(g, x - 22, 338, 44, 60, r, T);
    g.fillStyle = hgrad(g, x - 28, x + 28, [[0, 'rgba(0,0,0,.5)'], [.4, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]); g.fillRect(x - 27, 262, 54, 146);
  } else if (k === 'phonebox') {
    g.fillStyle = hgrad(g, x - 26, x + 26, [[0, '#c21822'], [.6, '#a0101a'], [1, '#5a060c']]); g.fillRect(x - 25, 296, 50, 124);
    g.beginPath(); g.ellipse(x, 296, 25, 9, 0, PI, TAU); g.fill();
    g.fillStyle = '#fff1c8'; g.fillRect(x - 20, 300, 40, 11); g.fillStyle = '#5a060c'; g.font = 'bold 7px sans-serif'; g.textAlign = 'center'; g.fillText('TELEPHONE', x, 308.5);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) { g.fillStyle = j < 4 ? 'rgba(255,225,160,.75)' : 'rgba(40,30,20,.8)'; g.fillRect(x - 19 + i * 13.3, 316 + j * 14.5, 11.3, 12.5); }
    g.fillStyle = '#3a0408'; g.fillRect(x - 27, 412, 54, 8); glow(g, x, 350, 70, '#ffe2a8', .28);
  } else if (k === 'flags') {
    for (let i = -1; i <= 1; i++) {
      const px = x + i * 84;
      g.fillStyle = hgrad(g, px - 3, px + 3, [[0, '#d8d8d8'], [1, '#6a6a6a']]); g.fillRect(px - 2, 150, 4, 270); g.fillStyle = '#c9a227'; g.beginPath(); g.arc(px, 148, 4, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.moveTo(px + 2, 156); g.bezierCurveTo(px + 22, 150, px + 40, 168, px + 62, 160); g.lineTo(px + 60, 200); g.bezierCurveTo(px + 40, 208, px + 22, 190, px + 2, 196); g.closePath(); g.clip();
      for (let s = 0; s < 7; s++) { g.fillStyle = s % 2 ? '#f2f2f2' : '#b3121d'; g.fillRect(px, 150 + s * 8.4, 66, 8.4); }
      g.fillStyle = '#1d2f6f'; g.fillRect(px, 150, 27, 30); g.fillStyle = '#fff'; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) g.fillRect(px + 5 + b * 5.5, 160 + a * 6, 1.5, 1.5);
      g.fillStyle = hgrad(g, px, px + 64, [[0, 'rgba(0,0,0,.3)'], [.3, 'rgba(0,0,0,0)'], [.6, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(px, 148, 66, 64);
      g.restore();
      g.fillStyle = vgrad(g, 392, 420, [[0, '#a9a59b'], [1, '#5a5852']]); rr(g, px - 26, 394, 52, 26, 3); g.fill();
    }
  } else if (k === 'vending') {
    const cols = ['#c8102e', '#e8e8ee', '#1f4ea8'];
    for (let i = 0; i < 3; i++) {
      const vx = x - 76 + i * 52;
      g.fillStyle = vgrad(g, 326, 420, [[0, cols[i]], [1, shade(cols[i], -.5)]]); rr(g, vx, 326, 48, 94, 3); g.fill();
      g.fillStyle = '#f4fbff'; g.fillRect(vx + 4, 332, 40, 46);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) { g.fillStyle = r.p(['#e0312a', '#2e7d4f', '#e6c21a', '#1f4ea8', '#ff8fd0', '#111']); g.fillRect(vx + 6 + b * 6.4, 335 + a * 14.5, 4.6, 11); }
      g.fillStyle = '#0c0d10'; g.fillRect(vx + 6, 396, 36, 14); g.fillStyle = '#7cff5a'; g.fillRect(vx + 34, 383, 8, 5);
      glow(g, vx + 24, 354, 70, '#dff4ff', .4);
    }
  }
}

function stOpen(g, w, T, r) {
  for (let x = 30; x < w - 20; x += 64) {
    g.fillStyle = hgrad(g, x - 5, x + 5, [[0, '#3a3c42'], [.5, '#5a5d66'], [1, '#17181b']]); rr(g, x - 4.5, 386, 9, 34, 3); g.fill();
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x - 4.5, 392, 9, 2);
  }
  if (w > 260) special(g, w / 2, T, r);
  if (w > 420 && r.c(.7)) tree(g, w * .2, T, r, 300);
}

function stArena(g, w, T, r) {
  const st = T.trim;
  // balaustrada
  g.fillStyle = vgrad(g, 380, 420, [[0, shade(st, -.1)], [1, shade(st, -.5)]]); g.fillRect(0, 408, w, 12); g.fillRect(0, 380, w, 7);
  for (let x = 4; x < w; x += 12) { g.fillStyle = hgrad(g, x, x + 7, [[0, shade(st, .05)], [1, shade(st, -.4)]]); g.beginPath(); g.ellipse(x + 3.5, 398, 3.6, 11, 0, 0, TAU); g.fill(); }
  for (let x = 0; x < w; x += 190) { g.fillStyle = hgrad(g, x - 11, x + 11, [[0, shade(st, .1)], [1, shade(st, -.42)]]); g.fillRect(x - 11, 368, 22, 52); g.fillStyle = shade(st, .16); g.fillRect(x - 14, 363, 28, 7); }
  tex(g, 0, 360, w, 60, 1);
  // banderines de campaña
  const cols = ['#b3121d', '#1f4ea8', '#e6c21a', '#2e7d4f', '#f2ecdd', '#e07a1f'];
  for (let k = 0; k < Math.ceil(w / 380); k++) {
    const x0 = k * 380, y0 = 150 + (k % 2) * 16;
    g.strokeStyle = 'rgba(20,20,20,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 190, y0 + 70, x0 + 380, y0 + (k % 2 ? -16 : 16)); g.stroke();
    for (let i = 1; i < 19; i++) { const t = i / 19, a = lerp(x0, x0 + 190, t), b = lerp(x0 + 190, x0 + 380, t), c = lerp(y0, y0 + 70, t), d = lerp(y0 + 70, y0 + (k % 2 ? -16 : 16), t), px = lerp(a, b, t), py = lerp(c, d, t); g.fillStyle = cols[i % 6]; poly(g, [px - 7, py, px + 7, py, px, py + 17]); g.fill(); }
  }
  for (let x = 95; x < w; x += 380) { g.fillStyle = hgrad(g, x - 3, x + 3, [[0, '#3a3c42'], [1, '#131417']]); g.fillRect(x - 2.5, 140, 5, 280); }
}

function stLamp(g, T) {
  const m = '#15161a', lc = T.lamp;
  if (T.lampStyle === 'modern') {
    g.fillStyle = hgrad(g, -3, 3, [[0, '#5a5e68'], [1, '#22242a']]); g.fillRect(-2.5, 170, 5, 250); g.fillRect(-2.5, 168, 50, 4);
    g.fillStyle = '#f2fbff'; g.fillRect(22, 172, 26, 3.5); glow(g, 35, 176, 150, lc, .5);
    g.fillStyle = '#b3121d'; g.fillRect(-20, 236, 17, 62); g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('祭', -11.5, 262); g.fillText('り', -11.5, 282);
    return;
  }
  g.fillStyle = hgrad(g, -4, 4, [[0, '#3a3c42'], [.5, m], [1, '#08080a']]);
  g.fillRect(-3, 226, 6, 194); poly(g, [-8, 420, 8, 420, 5, 392, -5, 392]); g.fill(); g.fillRect(-5, 300, 10, 5);
  if (T.lampStyle === 'globe') {
    g.fillRect(-22, 226, 44, 3.5);
    for (const s of [-1, 0, 1]) { const y = s ? 216 : 204; g.fillStyle = rgrad(g, s * 21 - 2, y - 2, 1, 12, [[0, '#fff'], [.6, '#fff1d0'], [1, '#d8c79a']]); g.beginPath(); g.arc(s * 21, y, 10, 0, TAU); g.fill(); g.fillStyle = m; g.fillRect(s * 21 - 3, y + 9, 6, 4); }
    glow(g, 0, 210, 170, lc, .5);
  } else {
    g.fillStyle = m; g.fillRect(-11, 222, 22, 4);
    g.fillStyle = vgrad(g, 196, 222, [[0, '#fff6dc'], [1, lc]]); poly(g, [-9, 222, 9, 222, 12, 198, -12, 198]); g.fill();
    g.strokeStyle = m; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-9, 222); g.lineTo(-12, 198); g.moveTo(9, 222); g.lineTo(12, 198); g.moveTo(0, 222); g.lineTo(0, 198); g.stroke();
    g.fillStyle = m; poly(g, [-14, 198, 14, 198, 6, 188, -6, 188]); g.fill(); g.fillRect(-1.5, 180, 3, 9); g.beginPath(); g.arc(0, 179, 3, 0, TAU); g.fill();
    g.strokeStyle = m; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, 250); g.quadraticCurveTo(-16, 246, -13, 234); g.moveTo(3, 250); g.quadraticCurveTo(16, 246, 13, 234); g.stroke();
    glow(g, 0, 210, 170, lc, .5);
  }
}

/* ---------- obstáculos (se cuecen en el plano de juego: también se manchan) ---------- */
const OBST = {
  barrier: { w: 84, solids: [[6, 72, 44]] },
  crates: { w: 68, solids: [[1, 66, 66]] },
  sandbags: { w: 124, solids: [[4, 116, 38]] },
  dumpster: { w: 124, solids: [[2, 120, 74]] },
  car: { w: 240, solids: [[4, 60, 50], [62, 118, 78], [178, 58, 52]] },
  scaffold: { w: 300, solids: [[4, 292, 104, 1], [84, 212, 208, 1]] },  // 4.º valor: plataforma atravesable desde abajo
  truck: { w: 372, solids: [[6, 88, 92], [94, 232, 150], [326, 42, 70]] },                 // camión de campaña: cabina, caja y trampilla
  stall: { w: 150, solids: [[14, 122, 52], [0, 150, 116, 1, 1]] },                          // puesto con toldo elástico (5.º valor: rebota)
  tribuna: { w: 372, solids: [[0, 30, 26], [30, 30, 52], [60, 30, 78], [90, 192, 104], [282, 30, 78], [312, 30, 52], [342, 30, 26]] },
  girder: { w: 160, solids: [[0, 160, 196, 1]] }                                            // viga colgada de una grúa
};
function drawObst(g, kind, T, r) {
  const B = GROUND + 6;   // base
  if (kind !== 'girder') { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(OBST[kind].w / 2, B, OBST[kind].w * .54, 7, 0, 0, TAU); g.fill(); }
  if (kind === 'scaffold') { // andamio de obra con dos alturas
    const tube = (x, y0, y1) => { g.fillStyle = hgrad(g, x - 3, x + 3, [[0, '#3c4046'], [.4, '#aeb4bc'], [1, '#4a4e55']]); g.fillRect(x - 3, y0, 6, y1 - y0); };
    const deck = (x0, x1, y) => {
      g.fillStyle = vgrad(g, y, y + 10, [[0, '#b08a56'], [.5, '#8a6638'], [1, '#4f3819']]); g.fillRect(x0, y, x1 - x0, 10);
      g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = x0 + 46; x < x1 - 8; x += 54) g.fillRect(x, y, 1.5, 10);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x0, y, x1 - x0, 1.4); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x0, y + 10, x1 - x0, 3);
      g.fillStyle = hgrad(g, x0, x1, [[0, '#e6c21a'], [1, '#c9a812']]); g.fillRect(x0, y - 7, x1 - x0, 4);                    // rodapié
      g.strokeStyle = '#8f959d'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x0, y - 44); g.lineTo(x1, y - 44); g.stroke();  // barandilla
    };
    const y1 = GROUND - 104, y2 = GROUND - 208;
    g.strokeStyle = 'rgba(150,156,164,.9)'; g.lineWidth = 2.2; g.beginPath();
    g.moveTo(8, B); g.lineTo(150, y1 + 12); g.moveTo(150, B); g.lineTo(292, y1 + 12); g.moveTo(88, y1); g.lineTo(190, y2 + 12); g.moveTo(190, y1); g.lineTo(292, y2 + 12); g.stroke();
    for (const x of [8, 150, 292]) tube(x, y1 - 44, B);
    for (const x of [88, 190, 292]) tube(x, y2 - 44, y1);
    // malla de seguridad y escalera
    g.fillStyle = 'rgba(40,120,70,.34)'; g.fillRect(196, y2 - 40, 92, 36); g.strokeStyle = 'rgba(20,70,40,.5)'; g.lineWidth = .6;
    for (let x = 196; x < 288; x += 6) { g.beginPath(); g.moveTo(x, y2 - 40); g.lineTo(x, y2 - 4); g.stroke(); }
    g.strokeStyle = '#7d838b'; g.lineWidth = 2; g.beginPath(); g.moveTo(22, B); g.lineTo(22, y1); g.moveTo(40, B); g.lineTo(40, y1); for (let y = B - 12; y > y1 + 6; y -= 14) { g.moveTo(22, y); g.lineTo(40, y); } g.stroke();
    deck(4, 296, y1); deck(84, 296, y2);
    g.fillStyle = '#c4161c'; g.fillRect(104, y1 - 40, 54, 26); g.fillStyle = '#f2ecdd'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText(T.hoardTxt, 131, y1 - 30); g.font = 'bold 6px sans-serif'; g.fillText(T.scaf || 'SIN LICENCIA', 131, y1 - 20);
    tex(g, 0, y2 - 46, 300, B - y2 + 46, 1);
  } else if (kind === 'truck') { // camión de campaña: se sube por la cabina o por la trampilla trasera
    const col = T.car.body, top = GROUND - 150, cab = GROUND - 92;
    g.fillStyle = '#0b0b0d'; g.fillRect(20, B - 30, 330, 14);
    g.fillStyle = vgrad(g, cab, B - 14, [[0, shade(col, .25)], [.4, col], [1, shade(col, -.55)]]);
    poly(g, [6, B - 16, 6, cab + 40, 22, cab + 6, 34, cab, 94, cab, 94, B - 16]); g.fill();
    g.fillStyle = vgrad(g, cab + 8, cab + 44, [[0, '#101820'], [1, '#3d4d5c']]); poly(g, [26, cab + 9, 60, cab + 9, 60, cab + 42, 12, cab + 42]); g.fill(); g.fillRect(66, cab + 9, 22, 33);
    g.fillStyle = 'rgba(255,255,255,.16)'; poly(g, [30, cab + 9, 40, cab + 9, 26, cab + 42, 16, cab + 42]); g.fill();
    g.fillStyle = '#fff3c2'; g.fillRect(6, B - 46, 6, 12); g.fillStyle = '#1a1b1e'; g.fillRect(2, B - 28, 16, 10); g.fillRect(70, cab + 50, 12, 3);
    g.fillStyle = vgrad(g, top, B - 22, [[0, '#e9e4d6'], [.5, '#cfc9b8'], [1, '#8d8878']]); g.fillRect(94, top, 232, B - 22 - top);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(94, top, 232, 4); g.fillRect(94, top, 3, B - 22 - top); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(94, top, 232, 1.5);
    const pc = r.p(['#b3121d', '#1f4ea8', '#2e7d4f', '#e07a1f']);                             // cartel electoral
    g.fillStyle = vgrad(g, top + 14, top + 108, [[0, pc], [1, shade(pc, -.4)]]); g.fillRect(106, top + 14, 208, 94);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(150, top + 60, 21, 0, TAU); g.fill(); g.beginPath(); g.ellipse(150, top + 112, 36, 34, 0, PI, TAU); g.fill();
    g.fillStyle = '#f2ecdd'; g.textAlign = 'center'; g.font = 'bold 26px Impact, "Arial Narrow", sans-serif'; g.fillText(r.p(T.slogans), 250, top + 58, 120);
    g.font = 'bold 12px Impact, "Arial Narrow", sans-serif'; g.fillText(r.p(T.slogans2), 250, top + 82, 120); g.fillStyle = '#e6c21a'; g.fillRect(196, top + 92, 108, 4);
    for (const mx of [112, 136]) { g.fillStyle = '#2a2c30'; g.fillRect(mx + 8, top - 12, 4, 12); g.fillStyle = hgrad(g, mx, mx + 22, [[0, '#d8d8d8'], [1, '#6a6d73']]); poly(g, [mx + 22, top - 30, mx + 22, top - 8, mx + 4, top - 15, mx + 4, top - 23]); g.fill(); }
    g.fillStyle = '#2a2c30'; g.fillRect(326, GROUND - 70, 42, 6); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(326, GROUND - 70, 42, 1.4);   // trampilla
    g.strokeStyle = '#3a3d43'; g.lineWidth = 4; g.beginPath(); g.moveTo(328, B - 24); g.lineTo(360, GROUND - 66); g.moveTo(326, GROUND - 100); g.lineTo(366, GROUND - 68); g.stroke();
    g.fillStyle = '#e6c21a'; g.fillRect(326, GROUND - 64, 42, 3);
    for (const wx of [48, 250, 296]) { g.fillStyle = '#121214'; g.beginPath(); g.arc(wx, B - 17, 19, 0, TAU); g.fill(); g.fillStyle = rgrad(g, wx, B - 17, 1, 10, [[0, '#9a9da3'], [1, '#4a4d52']]); g.beginPath(); g.arc(wx, B - 17, 9, 0, TAU); g.fill(); }
    tex(g, 0, top - 30, 372, 190, 1);
  } else if (kind === 'stall') { // puesto de campaña: la mesa es sólida y el toldo, una cama elástica
    const ty = GROUND - 52, ay = GROUND - 116, c1 = r.p(['#b3121d', '#1f4ea8', '#2e7d4f']);
    for (const x of [5, 145]) { g.fillStyle = hgrad(g, x - 3, x + 3, [[0, '#d8d8d8'], [1, '#6a6d73']]); g.fillRect(x - 2, ay + 4, 4, B - ay - 4); }
    g.fillStyle = vgrad(g, ty, B, [[0, shade(c1, .1)], [1, shade(c1, -.5)]]); g.fillRect(14, ty, 122, B - ty - 2);
    g.fillStyle = 'rgba(0,0,0,.22)'; for (let x = 26; x < 136; x += 20) g.fillRect(x, ty + 6, 2, B - ty - 10);
    g.fillStyle = '#f2ecdd'; g.font = 'bold 15px Impact, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillText(r.p(T.slogans), 75, ty + 30, 100);
    g.fillStyle = '#d8d2c2'; g.fillRect(12, ty - 3, 126, 5); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(12, ty + 2, 126, 2);
    for (let i = 0; i < 5; i++) { g.fillStyle = r.p(['#e8e2d0', '#d9c36a', '#e0a8a0']); g.fillRect(24 + i * 22, ty - 7 - (i % 2) * 2, 14, 4 + (i % 2) * 2); }
    g.save(); g.beginPath(); g.moveTo(-4, ay); g.quadraticCurveTo(75, ay + 7, 154, ay); g.lineTo(154, ay + 13); g.quadraticCurveTo(75, ay + 20, -4, ay + 13); g.closePath(); g.clip();
    for (let x = -4, i = 0; x < 154; x += 16, i++) { g.fillStyle = i % 2 ? '#f2ecdd' : c1; g.fillRect(x, ay - 2, 16, 26); }
    g.fillStyle = vgrad(g, ay, ay + 20, [[0, 'rgba(255,255,255,.2)'], [1, 'rgba(0,0,0,.3)']]); g.fillRect(-4, ay - 2, 160, 26); g.restore();
    for (let x = -4, i = 0; x < 150; x += 16, i++) { g.fillStyle = i % 2 ? '#d8d2c2' : shade(c1, -.2); g.beginPath(); g.arc(x + 8, ay + 14 + Math.sin((x + 8 + 4) / 158 * PI) * 5, 8, 0, PI); g.fill(); }
    tex(g, -4, ay - 4, 160, B - ay + 4, 1);
  } else if (kind === 'tribuna') { // tarima de mitin: se sube andando por los escalones
    const py = GROUND - 104, c1 = r.p(['#b3121d', '#1f4ea8', '#2e7d4f', '#7a2a8a']);
    for (const x of [100, 272]) { g.fillStyle = hgrad(g, x - 3, x + 3, [[0, '#8a8f97'], [1, '#33363b']]); g.fillRect(x - 2.5, py - 150, 5, 150); }
    g.fillStyle = vgrad(g, py - 146, py - 46, [[0, shade(c1, .1)], [1, shade(c1, -.45)]]); g.fillRect(104, py - 146, 164, 96);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(104, py - 146, 164, 4); g.fillStyle = '#f2ecdd'; g.textAlign = 'center';
    g.font = 'bold 26px Impact, "Arial Narrow", sans-serif'; g.fillText(r.p(T.slogans), 186, py - 96, 150); g.fillStyle = '#e6c21a'; g.fillRect(124, py - 84, 124, 4);
    g.font = 'bold 11px Impact, "Arial Narrow", sans-serif'; g.fillStyle = '#f2ecdd'; g.fillText(T.hoardTxt, 186, py - 62, 150);
    for (const [x, h] of [[0, 26], [30, 52], [60, 78], [282, 78], [312, 52], [342, 26]]) {
      g.fillStyle = vgrad(g, GROUND - h, B, [[0, '#8a6c44'], [1, '#3d2c17']]); g.fillRect(x, GROUND - h, 30, B - GROUND + h);
      g.fillStyle = '#c9a56e'; g.fillRect(x, GROUND - h, 30, 4); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, GROUND - h + 4, 30, 2);
    }
    g.fillStyle = vgrad(g, py, B, [[0, shade(c1, .05)], [1, shade(c1, -.55)]]); g.fillRect(90, py, 192, B - py);
    g.fillStyle = 'rgba(0,0,0,.2)'; for (let x = 104; x < 282; x += 22) g.fillRect(x, py + 8, 3, B - py - 8);
    g.fillStyle = '#e6c21a'; for (let x = 96; x < 280; x += 18) { poly(g, [x, py + 6, x + 14, py + 6, x + 7, py + 20]); g.fill(); }
    g.fillStyle = '#c9a56e'; g.fillRect(88, py - 2, 196, 6); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(88, py + 4, 196, 2.5);
    g.fillStyle = vgrad(g, py - 46, py, [[0, '#6a4a2a'], [1, '#2f1f10']]); poly(g, [172, py - 2, 200, py - 2, 204, py - 44, 168, py - 44]); g.fill();   // atril
    g.fillStyle = '#8a6c44'; g.fillRect(164, py - 48, 44, 5); g.strokeStyle = '#15161a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(180, py - 48); g.lineTo(176, py - 62); g.moveTo(192, py - 48); g.lineTo(196, py - 62); g.stroke();
    g.fillStyle = '#15161a'; g.beginPath(); g.arc(176, py - 63, 3, 0, TAU); g.arc(196, py - 63, 3, 0, TAU); g.fill();
    tex(g, 0, py - 150, 372, B - py + 150, 1);
  } else if (kind === 'girder') { // viga colgada: plataforma alta con premio
    const y = GROUND - 196;
    g.strokeStyle = 'rgba(30,32,36,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(24, y); g.lineTo(80, y - 120); g.lineTo(136, y); g.moveTo(80, y - 120); g.lineTo(80, -30); g.stroke();
    g.fillStyle = '#e6c21a'; g.beginPath(); g.arc(80, y - 120, 6, 0, TAU); g.fill();
    g.fillStyle = vgrad(g, y, y + 16, [[0, '#c9502a'], [.5, '#8a3018'], [1, '#4a160a']]); g.fillRect(0, y, 160, 16);
    g.fillStyle = '#e06a3a'; g.fillRect(0, y, 160, 3); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y + 13, 160, 3);
    g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 12; x < 160; x += 24) { g.beginPath(); g.arc(x, y + 8, 2, 0, TAU); g.fill(); }
    tex(g, 0, y, 160, 16, 1);
  } else if (kind === 'barrier') {
    g.fillStyle = vgrad(g, B - 50, B, [[0, '#b9b5ac'], [.6, '#8d8a83'], [1, '#55534f']]);
    poly(g, [0, B, 4, B - 12, 16, B - 22, 22, B - 50, 62, B - 50, 68, B - 22, 80, B - 12, 84, B]); g.fill();
    g.save(); g.clip(); g.fillStyle = '#e6c21a'; g.fillRect(0, B - 44, 84, 12); g.fillStyle = '#18181a'; for (let x = -10; x < 90; x += 16) { poly(g, [x, B - 32, x + 8, B - 32, x + 16, B - 44, x + 8, B - 44]); g.fill(); }
    tex(g, 0, B - 52, 84, 52, 1); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(22, B - 50, 40, 2); g.restore();
  } else if (kind === 'crates') {
    for (const [x, y, s] of [[2, B - 34, 34], [34, B - 34, 33], [16, B - 68, 34]]) {
      g.fillStyle = vgrad(g, y, y + s, [[0, '#9a7446'], [1, '#553a1e']]); g.fillRect(x, y, s, s);
      g.strokeStyle = '#3a2814'; g.lineWidth = 2.4; g.strokeRect(x + 1.2, y + 1.2, s - 2.4, s - 2.4); g.lineWidth = 1; g.beginPath(); for (let k = 1; k < 4; k++) { g.moveTo(x + 3, y + k * s / 4); g.lineTo(x + s - 3, y + k * s / 4); } g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(x + 3, y + 3); g.lineTo(x + s - 3, y + s - 3); g.stroke();
      g.fillStyle = 'rgba(20,10,0,.7)'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText('VOTOS', x + s / 2, y + s / 2 + 3);
    }
    tex(g, 0, B - 70, 70, 70, 1);
  } else if (kind === 'sandbags') {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - (row > 1 ? 1 : 0); i++) {
      const x = 16 + i * 30 + (row % 2) * 15 + (row > 1 ? 4 : 0), y = B - 7 - row * 13;
      g.fillStyle = rgrad(g, x - 4, y - 4, 2, 20, [[0, '#b5a57c'], [.7, '#8a7a56'], [1, '#55492f']]); g.beginPath(); g.ellipse(x, y, 17, 8, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,30,10,.5)'; g.lineWidth = 1; g.stroke();
    }
    tex(g, 0, B - 44, 124, 44, 1);
  } else if (kind === 'dumpster') {
    g.fillStyle = vgrad(g, B - 76, B, [[0, '#3f6a4a'], [1, '#17301f']]); poly(g, [4, B - 62, 120, B - 62, 114, B - 6, 10, B - 6]); g.fill();
    g.fillStyle = vgrad(g, B - 78, B - 60, [[0, '#55876a'], [1, '#2a4a36']]); poly(g, [0, B - 62, 124, B - 62, 118, B - 78, 6, B - 78]); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); for (const x of [34, 62, 90]) { g.moveTo(x, B - 60); g.lineTo(x, B - 8); } g.stroke();
    g.fillStyle = '#0c0c0e'; g.beginPath(); g.arc(22, B - 3, 6, 0, TAU); g.arc(102, B - 3, 6, 0, TAU); g.fill();
    graffiti(g, 14, B - 56, 90, 44, r); tex(g, 0, B - 80, 124, 80, 1);
  } else if (kind === 'car') {
    const C = T.car, by = B - 2, col = C.body, suv = C.suv, cab = C.cab, roof = by - 80;
    // ruedas traseras del lado oculto
    g.fillStyle = '#060607'; g.fillRect(30, by - 14, 30, 14); g.fillRect(176, by - 14, 30, 14);
    // carrocería
    const body = new Path2D();
    body.moveTo(4, by - 16); body.lineTo(5, by - 40); body.quadraticCurveTo(8, by - 50, 30, by - 53); body.lineTo(60, by - 56);
    body.lineTo(suv ? 70 : 84, roof + (cab ? 2 : 4)); body.quadraticCurveTo(suv ? 74 : 92, roof, 104, roof); body.lineTo(suv ? 176 : 160, roof);
    body.quadraticCurveTo(suv ? 186 : 172, roof + 2, suv ? 190 : 188, by - 56); body.lineTo(232, by - 52); body.quadraticCurveTo(238, by - 46, 237, by - 16); body.closePath();
    g.fillStyle = vgrad(g, roof, by - 10, [[0, shade(col, .28)], [.35, col], [1, shade(col, -.55)]]); g.fill(body);
    g.save(); g.clip(body);
    if (C.stripe) { g.fillStyle = C.stripe; poly(g, [70, by - 16, 92, by - 16, 118, by - 58, 96, by - 58]); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, by - 54, 240, 2.5);
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(120, roof + 4); g.lineTo(120, by - 18); g.moveTo(62, by - 54); g.lineTo(66, by - 18); g.moveTo(180, by - 54); g.lineTo(178, by - 18); g.stroke();
    tex(g, 0, roof - 4, 240, 90, 1);
    g.restore();
    // cristales
    g.fillStyle = vgrad(g, roof + 5, by - 56, [[0, '#101820'], [1, '#3a4a58']]);
    poly(g, [suv ? 76 : 90, roof + 7, 116, roof + 7, 116, by - 57, suv ? 68 : 68, by - 57]); g.fill();
    poly(g, [124, roof + 7, suv ? 172 : 156, roof + 7, suv ? 184 : 180, by - 57, 124, by - 57]); g.fill();
    g.fillStyle = 'rgba(255,255,255,.14)'; poly(g, [96, roof + 7, 106, roof + 7, 92, by - 57, 82, by - 57]); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .8; g.beginPath(); g.moveTo(140, roof + 14); g.lineTo(150, roof + 30); g.lineTo(144, roof + 34); g.moveTo(150, roof + 30); g.lineTo(162, roof + 26); g.moveTo(150, roof + 30); g.lineTo(152, by - 60); g.stroke();
    // faros, parachoques, manillas
    g.fillStyle = '#fff3c2'; g.fillRect(5, by - 44, 7, 9); g.fillStyle = '#c8102e'; g.fillRect(231, by - 46, 6, 10);
    g.fillStyle = '#1a1b1e'; g.fillRect(2, by - 22, 14, 8); g.fillRect(226, by - 22, 13, 8); g.fillRect(100, by - 46, 10, 2.5); g.fillRect(150, by - 46, 10, 2.5);
    if (C.sign) { g.fillStyle = '#f2d21b'; rr(g, 108, roof - 11, 30, 11, 2); g.fill(); g.fillStyle = '#111'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText(C.sign, 123, roof - 2.5, 27); }
    // ruedas
    for (const wx of [46, 192]) {
      g.fillStyle = '#0a0a0b'; g.beginPath(); g.arc(wx, by - 16, 21, PI, TAU); g.fill();
      g.fillStyle = '#121214'; g.beginPath(); g.arc(wx, by - 15, 16.5, 0, TAU); g.fill();
      g.fillStyle = rgrad(g, wx, by - 15, 1, 10, [[0, '#9a9da3'], [1, '#4a4d52']]); g.beginPath(); g.arc(wx, by - 15, 9.5, 0, TAU); g.fill();
      g.strokeStyle = '#2a2c30'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.moveTo(wx, by - 15); g.lineTo(wx + Math.cos(a) * 9, by - 15 + Math.sin(a) * 9); } g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.stroke(body);
  }
}

/* ---------- suelo ---------- */
function paintGround(g, x0, x1, T, W) {
  const G = T.ground, w = x1 - x0;
  g.fillStyle = vgrad(g, WALL_BASE, 440, [[0, shade(G.walk, -.3)], [1, G.walk]]); g.fillRect(x0, WALL_BASE, w, 20);
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1; g.beginPath();
  for (let x = Math.floor(x0 / G.tile) * G.tile; x < x1 + G.tile; x += G.tile) { g.moveTo(x, WALL_BASE); g.lineTo(x - 7, 439); }
  g.moveTo(x0, 429); g.lineTo(x1, 429); g.stroke();
  g.fillStyle = shade(G.walk, .28); g.fillRect(x0, 438, w, 3.5); g.fillStyle = shade(G.walk, -.5); g.fillRect(x0, 441.5, w, 5.5);
  g.fillStyle = vgrad(g, 447, VH, [[0, shade(G.road, -.25)], [.3, G.road], [1, shade(G.road, .1)]]); g.fillRect(x0, 447, w, VH - 447);
  if (G.style === 'cobble') {
    let y = 447, rh = 6.5;
    while (y < VH) {
      const sw = rh * 1.7, row = Math.round(y);
      for (let x = Math.floor(x0 / sw) * sw - ((row % 2) ? sw / 2 : 0); x < x1; x += sw) {
        const h = ((Math.floor(x / sw) * 73 + row * 31) % 17) / 17;
        g.fillStyle = `rgba(${h > .5 ? 255 : 0},${h > .5 ? 255 : 0},${h > .5 ? 255 : 0},${.03 + Math.abs(h - .5) * .16})`; g.fillRect(x + 1, y + 1, sw - 2, rh - 1.5);
        g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(x, y, 1.2, rh);
      }
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x0, y, w, 1.2); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x0, y + 1.2, w, .8);
      y += rh; rh *= 1.13;
    }
  } else if (G.style === 'concrete') {
    g.strokeStyle = 'rgba(0,0,0,.38)'; g.lineWidth = 1.4; g.beginPath();
    for (let x = Math.floor(x0 / 150) * 150; x < x1 + 150; x += 150) { g.moveTo(x, 447); g.lineTo(x - 26, VH); }
    g.moveTo(x0, 470); g.lineTo(x1, 470); g.moveTo(x0, 514); g.lineTo(x1, 514); g.stroke();
    g.fillStyle = 'rgba(232,186,40,.78)'; g.fillRect(x0, 488, w, 3.4); g.fillRect(x0, 495, w, 3.4);
  } else {
    // marcas viales
    g.fillStyle = rgba(G.line, .62);
    for (let x = Math.floor(x0 / 170) * 170; x < x1; x += 170) g.fillRect(x + 20, 492, 92, 6.5);
    if (G.zebra) for (let c = Math.floor(x0 / 1280) - 1; c <= Math.floor(x1 / 1280); c++) { // paso de cebra
      const zx = c * 1280 + 700; g.fillStyle = shade(G.road, -.1); g.fillRect(zx - 6, 484, 190, 22);
      g.fillStyle = rgba(G.line, .7); for (let k = 0; k < 6; k++) { const sx = zx + k * 30; poly(g, [sx + 4, 450, sx + 22, 450, sx + 14, VH, sx - 8, VH]); g.fill(); }
    }
    if (G.yellow) { g.fillStyle = 'rgba(230,198,42,.75)'; g.fillRect(x0, 451, w, 2.4); g.fillRect(x0, 456, w, 2.4); }
  }
  // detalles por celdas (deterministas entre trozos)
  for (let c = Math.floor(x0 / 256) - 1; c <= Math.floor(x1 / 256) + 1; c++) {
    const r = RNG(c * 7919 + 13), cx = c * 256;
    if (r.c(.55)) { // grieta
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.2; g.beginPath(); let px = cx + r() * 256, py = r.r(450, 470); g.moveTo(px, py);
      for (let i = 0; i < 6; i++) { px += r.r(-26, 34); py += r.r(6, 16); g.lineTo(px, py); } g.stroke();
    }
    if (r.c(.3)) { const mx = cx + r() * 256, my = r.r(466, 520); g.fillStyle = '#17181b'; g.beginPath(); g.ellipse(mx, my, 24, 7.5, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(160,160,160,.35)'; g.lineWidth = 1.2; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(mx, my, 17, 5, 0, 0, TAU); g.stroke(); }
    if (r.c(.4)) { g.fillStyle = 'rgba(0,0,0,.2)'; const px = cx + r() * 256; poly(g, [px, 480, px + r.r(40, 90), 478, px + r.r(50, 100), 520, px - 8, 524]); g.fill(); }
    const lit = r.i(1, 5);
    for (let i = 0; i < lit; i++) { // octavillas y papeletas
      const px = cx + r() * 256, py = r.r(424, 536); g.save(); g.translate(px, py); g.rotate(r() * TAU); g.scale(1, .45);
      g.fillStyle = r.p(['#e8e2d0', '#d9c36a', '#cfd8e0', '#e0a8a0']); g.fillRect(-5, -7, 10, 14); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-3, -4, 6, 1.2); g.fillRect(-3, -1, 6, 1.2); g.restore();
    }
    if (G.wet > 0 && r.c(G.wet * .8)) { // charco
      const px = cx + r() * 256, py = r.r(456, 526), rw = r.r(30, 80);
      g.save(); g.translate(px, py); g.scale(1, .22); blob(g, r, 10, rw, .5);
      g.fillStyle = rgba(T.sky[T.sky.length - 1][1], .22 + G.wet * .12); g.fill(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; g.stroke(); g.restore();
    }
    if (G.wet > .5 && T.neon) for (let i = 0; i < 3; i++) { const px = cx + r() * 256, c2 = r.p(T.neon); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = vgrad(g, 447, VH, [[0, rgba(c2, .26)], [1, rgba(c2, 0)]]); g.fillRect(px, 447, r.r(14, 40), VH - 447); g.restore(); }
    if (G.kanji && r.c(.25)) { g.save(); g.translate(cx + 128, 520); g.scale(1, .42); g.fillStyle = 'rgba(232,232,240,.5)'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.fillText('止まれ', 0, 0); g.restore(); }
  }
  // luz de farolas sobre el suelo
  for (const lx of W.lamps) {
    if (lx < x0 - 220 || lx > x1 + 220) continue;
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(lx, 452); g.scale(1, .2);
    g.fillStyle = rgrad(g, 0, 0, 0, 210, [[0, rgba(T.lamp, .34)], [1, rgba(T.lamp, 0)]]); g.fillRect(-210, -210, 420, 420); g.restore();
    if (G.wet > .3) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = vgrad(g, 447, VH, [[0, rgba(T.lamp, .3 * G.wet)], [1, rgba(T.lamp, 0)]]); g.fillRect(lx - 12, 447, 24, VH - 447); g.restore(); }
  }
  tex(g, x0, WALL_BASE, w, VH - WALL_BASE, 1);
  g.fillStyle = vgrad(g, 496, VH, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.4)']]); g.fillRect(x0, 496, w, VH - 496);
}

function paintPit(g, p) {
  const x = p.x, w = p.w, r = RNG(Math.round(x) + 5), top = 444;
  const path = new Path2D(); path.moveTo(x, top);
  let yy = top; while (yy < VH) { yy += r.r(8, 16); path.lineTo(x + r.r(-3, 7), yy); }
  path.lineTo(x + w, VH + 4); yy = VH; while (yy > top + 10) { yy -= r.r(8, 16); path.lineTo(x + w + r.r(-7, 3), yy); }
  path.lineTo(x + w, top); path.closePath();
  g.save();
  g.fillStyle = vgrad(g, top, VH, [[0, '#241b14'], [.3, '#0c0907'], [1, '#000']]); g.fill(path);
  g.clip(path);
  g.fillStyle = '#17181b'; g.fillRect(x - 8, top, w + 16, 7); g.fillStyle = '#4a3a2a'; g.fillRect(x - 8, top + 7, w + 16, 5);
  g.fillStyle = hgrad(g, x, x + 16, [[0, 'rgba(110,80,50,.5)'], [1, 'rgba(110,80,50,0)']]); g.fillRect(x, top, 16, 100);
  g.fillStyle = hgrad(g, x + w - 16, x + w, [[0, 'rgba(110,80,50,0)'], [1, 'rgba(110,80,50,.4)']]); g.fillRect(x + w - 16, top, 16, 100);
  g.fillStyle = vgrad(g, 472, 486, [[0, '#7a7d82'], [1, '#2a2c30']]); g.fillRect(x - 4, 472, w * .34, 14); g.fillStyle = '#050505'; g.beginPath(); g.ellipse(x + w * .34 - 4, 479, 4, 7, 0, 0, TAU); g.fill();
  glow(g, x + w / 2, VH + 16, w * .8, '#5cff6a', .5);
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 4, top); g.lineTo(x + w + 4, top); g.stroke();
  g.fillStyle = '#e6c21a'; g.fillRect(x - 26, 441, 22, 3.5); g.fillRect(x + w + 4, 441, 22, 3.5);
}

/* ---------- mundo ---------- */
const World = {
  T: null, id: '', len: 0, sky: null, far: null, mid: null, stage: null, segs: [], lamps: [], pits: [], obst: [], solids: [], movers: [], wins: [], doors: [], clouds: [], wx: [], beacon: null, flash: 0, nextBolt: 6,

  build(id, L) {
    const T = THEMES[id], r = RNG(L.seed);
    this.T = T; this.id = id; this.len = L.len; this.pits = L.pits; this.obst = L.obst; this.beacon = null; this.flash = 0; this.nextBolt = 5; this.wx = [];
    // sólidos: suelo entre socavones y obstáculos
    this.solids = []; let gx = -400;
    for (const p of L.pits) { this.solids.push({ x: gx, y: GROUND, w: p.x - gx, h: 300, ground: true }); gx = p.x + p.w; }
    this.solids.push({ x: gx, y: GROUND, w: L.len + 800 - gx, h: 300, ground: true });
    for (const o of L.obst) for (const s of OBST[o.kind].solids) this.solids.push({ x: o.x + s[0], y: GROUND - s[2], w: s[1], h: s[3] ? 10 : s[2], plat: !!s[3], bounce: !!s[4] });
    this.movers = [];
    for (const m of L.movers || []) { const s = { x: m.x0, y: m.y0, w: m.w, h: 12, plat: true, mover: m, dx: 0, dy: 0 }; this.solids.push(s); this.movers.push(s); }

    // --- plano de juego ---
    const segs = [], arenaX = L.noArena ? L.len + 400 : L.len - 1320; let x = -260, i = 0; this.wins = []; this.doors = [];
    const gaps = CITYSEG[id] || ['fence', 'hoard', 'open', 'fence', 'hoard'];
    while (x < arenaX) {
      let kind, w;
      if (i === 0) { kind = 'open'; w = r.r(400, 470); }
      else if (L.kinds) { kind = L.kinds[(i - 1) % L.kinds.length]; const sw = SEGWIDE[kind]; w = sw ? r.r(sw[0], sw[1]) : r.r(300, 560); }   // nivel sin fachadas (muelles)
      else if (i % 2) { kind = 'bldg'; w = r.r(330, 560); }
      else { kind = gaps[(i / 2 - 1) % gaps.length]; const sw = SEGWIDE[kind]; w = sw ? r.r(sw[0], sw[1]) : r.r(300, 560); }
      if (x + w > arenaX - 150) w = arenaX - x;
      if (SEGWIDE[kind] && w < 340) kind = 'fence';   // un tramo propio recortado no luce: verja
      const sg = { x, w, kind, seed: r.i(1, 1e6) };
      if (kind === 'bldg') {
        const S = T.st, nb = Math.max(2, Math.round(w / 160)), bw = w / nb, n = bw > 150 ? 2 : 1; sg.bays = [];
        for (let b = 0; b < nb; b++) {
          const bay = r.p(S.bays), bx = x + b * bw + bw / 2, iw = bw - 20; sg.bays.push(bay);
          if (bay === 'door') { const dw = Math.min(iw - 26, 86); this.doors.push({ x: bx, w: dw, top: 270, kind: bay }); }
          else if (bay === 'arch') { const aw = Math.min(iw - 18, 112); this.doors.push({ x: bx, w: aw - 8, top: 292, kind: bay }); }
          else if (bay === 'shutter') this.doors.push({ x: bx, w: Math.min(iw - 12, 120), top: 300, kind: bay });
          for (let k = 0; k < n; k++) {
            const cx = x + b * bw + bw * (k + .5) / n;
            if (S.upper === 'balcony') this.wins.push({ x: cx, w: 44, top: 42, bot: 162, drop: 0, rail: true });
            else if (S.upper === 'sash') this.wins.push({ x: cx, w: 42, top: 58, bot: 162, drop: 54 });
            else if (S.upper === 'pediment') this.wins.push({ x: cx, w: 44, top: 64, bot: 160, drop: 54 });
            else this.wins.push({ x: cx, w: Math.min(bw / n - 30, 96), top: 56 + k * 4, bot: 114 + k * 4, drop: 64 });
          }
        }
      }
      segs.push(sg); x += w; i++;
    }
    if (!L.noArena) segs.push({ x: arenaX, w: 2200, kind: 'arena', seed: r.i(1, 1e6) });
    this.segs = segs;
    const PAINT = Object.assign({ bldg: stBldg, fence: stFence, hoard: stHoard, open: stOpen, arena: stArena }, CITYPAINT);
    CityAnim.init(id);
    const items = segs.map(s => ({ x: s.x, w: s.w, m: 130, seed: s.seed, draw: (g, rr2) => PAINT[s.kind](g, s.w, T, rr2, s) }));
    this.lamps = [];
    for (let lx = 220; lx < L.len + 300; lx += r.r(430, 560)) { this.lamps.push(lx); items.push({ x: lx, w: 0, m: 190, seed: 1, draw: g => stLamp(g, T) }); }
    const self = this;
    this.stage = new Layer(1, Q, items, {
      post(g, x0, x1) {
        paintGround(g, x0, x1, T, self);
        for (const o of L.obst) { if (o.x + 340 < x0 || o.x - 30 > x1) continue; g.save(); g.translate(o.x, 0); drawObst(g, o.kind, T, RNG(Math.round(o.x))); g.restore(); }
        for (const p of L.pits) if (p.x + p.w + 30 > x0 && p.x - 30 < x1) paintPit(g, p);
      }
    });

    // --- capa media ---
    const midExt = 1400 + L.len * .35, mid = [], zones = [], at = (C, sx) => C * .35 + sx;
    const lm = (xx, half, draw, y) => { zones.push([xx - half, xx + half]); mid.push({ x: xx, w: 0, m: half + 40, y: y === undefined ? MIDB : y, seed: 3, draw }); };
    const aC = L.len - VW, aS = VW * .6;
    if (id === 'madrid') { lm(at(aC, aS), 240, g => lmAlcala(g, 440)); lm(at(1500, 500), 150, g => lmAlcala(g, 250)); }
    else if (id === 'paris') { lm(at(aC, aS), 170, g => lmArc(g, 300)); }
    else if (id === 'londres') { lm(at(aC, aS) - 60, 300, (g, rr2) => { g.save(); g.translate(-190, 0); lmParliament(g, 380, 96, T, rr2); g.restore(); g.save(); g.translate(250, 0); lmBigBen(g, 330); g.restore(); }); }
    else if (id === 'washington') { lm(at(aC, aS), 330, g => lmCapitol(g, 600)); lm(at(1700, 520), 160, g => lmMemorial(g, 280)); }
    else if (id === 'tokio') { lm(at(aC, aS), 240, g => { g.save(); g.translate(-100, 0); lmTorii(g, 250); g.restore(); g.save(); g.translate(150, 0); lmPagoda(g, 104, 5); g.restore(); }); lm(at(2200, 500), 130, g => lmTorii(g, 200)); }
    const mh = { madrid: [150, 260], paris: [185, 235], londres: [130, 250], washington: [110, 180], tokio: [210, 350] }[id];
    for (let mx = -60; mx < midExt;) {
      const w = r.r(70, 150), h = r.r(mh[0], mh[1]);
      if (zones.some(z => mx + w > z[0] && mx < z[1])) { mx += 40; continue; }
      mid.push({ x: mx, w, m: 40, seed: r.i(1, 1e6), draw: (g, rr2) => midBldg(g, w, h, T, rr2) });
      mx += w + (r.c(.14) ? r.r(14, 40) : 0);
    }
    mid.sort((a, b) => (a.w ? 1 : 0) - (b.w ? 1 : 0));
    this.mid = new Layer(.35, Q > 1 ? .9 : .75, mid, {
      post(g, x0, x1) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = vgrad(g, 60, MIDB, [[0, rgba(T.haze, T.hazeA * .55)], [1, rgba(T.haze, T.hazeA)]]); g.fillRect(x0, 0, CW, VH); g.restore(); }
    });

    // --- capa lejana ---
    const farExt = 1400 + L.len * .12, far = [];
    const kinds = { madrid: ['box', 'gable', 'box', 'dome'], paris: ['mansard', 'mansard', 'box', 'dome'], londres: ['box', 'gable', 'step', 'box'], washington: ['box', 'box', 'dome'], tokio: ['box', 'step', 'step', 'box'] }[id];
    const fh = { madrid: [36, 110], paris: [50, 96], londres: [40, 120], washington: [28, 76], tokio: [80, 230] }[id];
    for (let fx = -40; fx < farExt;) { const w = r.r(24, 66), h = r.r(fh[0], fh[1]); far.push({ x: fx, w, m: 30, seed: r.i(1, 1e6), draw: (g, rr2) => farBox(g, w, h, T, rr2, kinds) }); fx += w + r.r(-6, 5); }
    const fl = (xx, draw, m) => far.push({ x: xx, w: 0, m: m || 220, y: FARB, seed: 5, draw });
    const fc = mix(T.far, T.haze, .25);
    if (id === 'madrid') { fl(380, g => lmGlass(g, 'kio', fc)); fl(960, g => lmGlass(g, 'torres', fc)); fl(1500, g => lmGlass(g, 'piruli', fc)); }
    else if (id === 'paris') { fl(640, g => lmTower(g, 350, { base: .38, k: 3.6, col: '#f2c25a', glow: '#ff9a2a', decks: [[.17, 1.12, .012], [.35, 1.2, .012], [.97, 2.2, .014]] })); this.beacon = { x: 640, y: FARB - 350 * .86 }; fl(1320, g => lmNotreDame(g, 70, mix(T.far, T.haze, .1), '#ffd27a')); }
    else if (id === 'londres') { fl(330, g => lmEye(g, 74, mix(T.far, '#ffffff', .2))); fl(800, g => lmGlass(g, 'shard', mix(T.far, '#bcd0d8', .3))); fl(880, g => lmGlass(g, 'gherkin', mix(T.far, '#bcd0d8', .2))); fl(1200, g => lmGlass(g, 'stpaul', fc)); fl(1620, g => lmTowerBridge(g, 1, fc), 260); }
    else if (id === 'washington') { fl(560, g => lmObelisk(g, 220, '#e6dcc8')); fl(1250, g => lmObelisk(g, 150, '#cfc0b0')); }
    else if (id === 'tokio') { fl(470, g => lmTower(g, 310, { base: .3, k: 3.3, col: '#ff6a2a', col2: '#fff2e6', glow: '#ff3b10', decks: [[.4, 2.2, .03, '#fff2e6'], [.72, 2.6, .022, '#fff2e6']] })); fl(1180, g => lmSkytree(g, 340, '#8a86c8')); }
    this.far = new Layer(.12, Q > 1 ? .6 : .5, far, {
      post(g, x0) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = vgrad(g, 200, FARB, [[0, rgba(T.haze, 0)], [1, rgba(T.haze, .5)]]); g.fillRect(x0, 0, CW, VH); g.restore(); }
    });

    // --- cielo ---
    const SW = 1500 + Math.ceil(L.len * .02);
    this.sky = spr(SW, 450, g => {
      g.fillStyle = vgrad(g, 0, 440, T.sky); g.fillRect(0, 0, SW, 450);
      for (let k = 0; k < T.stars * SW / 1300; k++) { g.fillStyle = `rgba(255,255,255,${r.r(.25, .95)})`; const s = r.r(.6, 1.7); g.fillRect(r() * SW, r() * 300, s, s); }
      const cel = T.sun || T.moon;
      if (cel) {
        const cx = cel.x * 1100 + 100, R = cel.r;
        glow(g, cx, cel.y, R * 9, cel.glow, .55); glow(g, cx, cel.y, R * 3, cel.c, .7);
        g.fillStyle = cel.c; g.beginPath(); g.arc(cx, cel.y, R, 0, TAU); g.fill();
        if (T.moon) { g.fillStyle = 'rgba(120,130,170,.25)'; for (const [dx, dy, rr2] of [[-6, -4, 5], [5, 6, 4], [7, -7, 3]]) { g.beginPath(); g.arc(cx + dx * R / 22, cel.y + dy * R / 22, rr2 * R / 22, 0, TAU); g.fill(); } }
      }
      if (id === 'tokio') { g.save(); g.translate(760, 438); lmFuji(g, 640); g.restore(); }
      const C = T.clouds;
      for (let k = 0; k < C.n * SW / 1300; k++) { const cw = r.r(220, 520), ch = cw * r.r(.16, .3); const c = cloudSprite(T, RNG(r.i(1, 1e6)), cw, ch); g.globalAlpha = C.a * r.r(.6, 1); g.drawImage(c.c, r() * SW - cw / 2, r.r(C.y0, C.y1), cw, ch); g.globalAlpha = 1; }
      g.fillStyle = vgrad(g, 300, 450, [[0, rgba(T.haze, 0)], [1, rgba(T.haze, .5)]]); g.fillRect(0, 300, SW, 150);
    }, 1);
    this.clouds = [];
    for (let k = 0; k < 4; k++) { const cw = r.r(260, 460); this.clouds.push({ s: cloudSprite(T, RNG(r.i(1, 1e6)), cw, cw * .24), x: r() * 1600, y: r.r(T.clouds.y0, T.clouds.y1 * .8), v: r.r(4, 11), w: cw, a: T.clouds.a * r.r(.5, .9) }); }
  },

  wallTop(x) { // búsqueda binaria: en los niveles largos hay cientos de tramos
    const S = this.segs; let a = 0, b = S.length - 1;
    while (a <= b) { const m = (a + b) >> 1, s = S[m]; if (x < s.x) b = m - 1; else if (x >= s.x + s.w) a = m + 1; else return s.kind === 'bldg' ? -40 : s.kind === 'hoard' ? 292 : s.kind === 'fence' ? 290 : SEGTOP[s.kind] || 376; }
    return 999;
  },
  overPit(x) { const P = this.pits; if (P.length > 24) { let a = 0, b = P.length - 1; while (a <= b) { const m = (a + b) >> 1, p = P[m]; if (x <= p.x) b = m - 1; else if (x >= p.x + p.w) a = m + 1; else return true; } return false; } for (const p of P) if (x > p.x && x < p.x + p.w) return true; return false; },

  drawBack(g, camx, t, dt) {
    const T = this.T;
    g.drawImage(this.sky.c, -camx * .02, 0, this.sky.w, this.sky.h);
    for (const c of this.clouds) { c.x -= c.v * dt; if (c.x < -c.w) c.x = VW + 200; g.globalAlpha = c.a; g.drawImage(c.s.c, c.x, c.y, c.w, c.w * .24); }
    g.globalAlpha = 1;
    if (T.storm) {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) { this.nextBolt = rnd(5, 13); this.flash = 1; this.bolt = { x: rnd(.1, .9) * VW, seed: rndi(1, 9999) }; Snd.play('thunder'); }
      if (this.flash > 0) {
        this.flash -= dt * 2.6;
        if (this.flash > .55 && this.bolt) { const r = RNG(this.bolt.seed); let bx = this.bolt.x, by = 0; g.strokeStyle = 'rgba(255,240,255,.95)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(bx, by); while (by < 330) { bx += r.r(-26, 26); by += r.r(16, 36); g.lineTo(bx, by); } g.stroke(); }
        g.fillStyle = `rgba(255,220,240,${Math.max(0, this.flash) * .3})`; g.fillRect(0, 0, VW, 440);
      }
    }
    this.far.draw(g, camx);
    if (this.beacon) { // haz del faro
      const bx = this.beacon.x - camx * .12, by = this.beacon.y, a = t * .45;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const s of [0, PI]) { const an = a + s, c = Math.cos(an); g.fillStyle = `rgba(255,236,170,${.07 + .09 * Math.abs(c)})`; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + c * 620, by - 60 - Math.sin(an) * 40); g.lineTo(bx + c * 620, by + 26 - Math.sin(an) * 40); g.closePath(); g.fill(); }
      g.globalAlpha = .7 + .3 * Math.sin(t * 9); g.drawImage(Soft.glow.c, bx - 16, by - 16, 32, 32);
      g.restore();
    }
    if (T.hazeA > .36) { g.globalAlpha = .1; for (let k = 0; k < 3; k++) { const fx = ((k * 520 - camx * .2 - t * 9) % (VW + 800) + VW + 800) % (VW + 800) - 400; g.drawImage(Soft.glow.c, fx, 250 + k * 30, 760, 210); } g.globalAlpha = 1; }
    this.mid.draw(g, camx);
    if (T.hazeA > .36) { g.globalAlpha = .09; for (let k = 0; k < 3; k++) { const fx = ((k * 610 - camx * .5 + t * 14) % (VW + 900) + VW + 900) % (VW + 900) - 450; g.drawImage(Soft.glow.c, fx, 300 + k * 24, 820, 190); } g.globalAlpha = 1; }
  },

  drawWeather(g, t, dt) {
    const k = this.T.weather, wx = this.wx;
    if (k === 'rain') {
      if (!wx.length) for (let i = 0; i < 150; i++) wx.push({ x: rnd(VW + 200), y: rnd(VH), v: rnd(900, 1400), l: rnd(12, 24) });
      g.strokeStyle = 'rgba(205,222,235,.3)'; g.lineWidth = 1.1; g.beginPath();
      for (const d of wx) { d.y += d.v * dt; d.x -= d.v * .22 * dt; if (d.y > VH) { d.y = -20; d.x = rnd(VW + 200); } g.moveTo(d.x, d.y); g.lineTo(d.x + d.l * .22, d.y - d.l); }
      g.stroke();
      g.strokeStyle = 'rgba(220,232,240,.3)'; g.lineWidth = 1;
      for (let i = 0; i < 7; i++) { const x = rnd(VW), y = rnd(446, VH); g.beginPath(); g.ellipse(x, y, rnd(3, 8), rnd(1, 2.4), 0, 0, TAU); g.stroke(); }
    } else if (k === 'petals') {
      if (!wx.length) for (let i = 0; i < 42; i++) wx.push({ x: rnd(VW), y: rnd(VH), vx: rnd(-90, -30), vy: rnd(30, 80), a: rnd(TAU), s: rnd(2.4, 4.6) });
      g.fillStyle = 'rgba(255,170,205,.85)';
      for (const p of wx) { p.x += (p.vx + Math.sin(t * 1.3 + p.a) * 30) * dt; p.y += p.vy * dt; p.a += dt * 2; if (p.y > VH || p.x < -10) { p.y = -8; p.x = rnd(VW + 200); } g.beginPath(); g.ellipse(p.x, p.y, p.s, p.s * .5, p.a, 0, TAU); g.fill(); }
    } else if (k === 'ash' || k === 'dust') {
      const n = k === 'ash' ? 46 : 28;
      if (!wx.length) for (let i = 0; i < n; i++) wx.push({ x: rnd(VW), y: rnd(VH), vx: rnd(-25, 25), vy: k === 'ash' ? rnd(-60, -18) : rnd(-8, 8), a: rnd(TAU), s: rnd(1, 2.6), e: Math.random() < .55 });
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const p of wx) {
        p.x += (p.vx + Math.sin(t + p.a) * 14) * dt; p.y += p.vy * dt; if (p.y < -10) { p.y = VH + 6; p.x = rnd(VW); } if (p.x < -10) p.x = VW + 8; else if (p.x > VW + 10) p.x = -8;
        const al = k === 'ash' ? (p.e ? .5 + .4 * Math.sin(t * 6 + p.a) : .16) : .16 + .1 * Math.sin(t * 2 + p.a);
        g.fillStyle = k === 'ash' ? (p.e ? `rgba(255,140,50,${al})` : `rgba(200,190,190,${al})`) : `rgba(255,215,150,${al})`;
        g.fillRect(p.x, p.y, p.s, p.s);
      }
      g.restore();
    }
  }
};

function cloudSprite(T, r, w, h) {
  const C = T.clouds;
  return spr(w, h, g => {
    for (let i = 0; i < 16; i++) {
      const cx = w * r.r(.12, .88), cy = h * r.r(.35, .7), rad = h * r.r(.3, .55) * (1 - Math.abs(cx / w - .5) * .9);
      g.fillStyle = rgrad(g, cx, cy, 0, rad, [[0, 'rgba(255,255,255,.75)'], [.6, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]);
      g.save(); g.translate(cx, cy); g.scale(2.2, 1); g.translate(-cx, -cy); g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); g.restore();
    }
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = T.sun ? vgrad(g, 0, h, [[0, C.c2], [.55, mix(C.c2, C.c, .5)], [1, C.c]]) : vgrad(g, 0, h, [[0, C.c], [1, C.c2]]);
    g.fillRect(0, 0, w, h);
  }, 1);
}
