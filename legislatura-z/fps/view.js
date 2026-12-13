'use strict';
/* LEGISLATURA Z 3D · armas en primera persona (se pintan una vez en lienzos de 560×380 y se dibujan sobre la vista) */

const VIEW = (() => {
  const W = 560, H = 380, SK = '#6b4630';
  const steel = (g, x0, x1, c = '#7a828c') => hgrad(g, x0, x1, [[0, shade(c, -.7)], [.3, shade(c, .25)], [.55, c], [1, shade(c, -.75)]]);
  // tubo en perspectiva: de (x0,y0) radio r0, cerca, a (x1,y1) radio r1, lejos
  const tube = (g, x0, y0, r0, x1, y1, r1, c, hole = true) => {
    g.fillStyle = steel(g, Math.min(x0 - r0, x1 - r1), Math.max(x0 + r0, x1 + r1), c);
    poly(g, [x0 - r0, y0, x0 + r0, y0, x1 + r1, y1, x1 - r1, y1]); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = steel(g, x1 - r1, x1 + r1, shade(c, .1)); g.beginPath(); g.ellipse(x1, y1, r1, r1 * .5, 0, 0, TAU); g.fill();
    if (hole) { g.fillStyle = '#050506'; g.beginPath(); g.ellipse(x1, y1, r1 * .68, r1 * .34, 0, 0, TAU); g.fill(); }
  };
  // antebrazo musculoso desde fuera de la pantalla hasta la muñeca, con guante sin dedos
  const arm = (g, x0, y0, x1, y1, w0, w1) => {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), nx = -dy / d, ny = dx / d;
    g.fillStyle = (() => { const gr = g.createLinearGradient(x0 + nx * w0, y0 + ny * w0, x0 - nx * w0, y0 - ny * w0); gr.addColorStop(0, shade(SK, -.6)); gr.addColorStop(.35, shade(SK, .12)); gr.addColorStop(.6, SK); gr.addColorStop(1, shade(SK, -.65)); return gr; })();
    g.beginPath(); g.moveTo(x0 + nx * w0, y0 + ny * w0); g.quadraticCurveTo(x0 + dx * .45 + nx * w0 * 1.12, y0 + dy * .45 + ny * w0 * 1.12, x1 + nx * w1, y1 + ny * w1); g.lineTo(x1 - nx * w1, y1 - ny * w1); g.quadraticCurveTo(x0 + dx * .45 - nx * w0 * 1.12, y0 + dy * .45 - ny * w0 * 1.12, x0 - nx * w0, y0 - ny * w0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(255,220,190,.14)'; g.lineWidth = w0 * .22; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 + dx * .15 + nx * w0 * .4, y0 + dy * .15 + ny * w0 * .4); g.lineTo(x0 + dx * .75 + nx * w1 * .4, y0 + dy * .75 + ny * w1 * .4); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + dx * .2 - nx * w0 * .1, y0 + dy * .2 - ny * w0 * .1); g.quadraticCurveTo(x0 + dx * .5 + nx * w0 * .2, y0 + dy * .5 + ny * w0 * .2, x0 + dx * .8 - nx * w1 * .2, y0 + dy * .8 - ny * w1 * .2); g.stroke();
    // muñequera
    g.save(); g.translate(x1 - dx / d * w1 * .7, y1 - dy / d * w1 * .7); g.rotate(Math.atan2(dy, dx)); g.fillStyle = hgrad(g, 0, 1, [[0, '#16161a'], [1, '#16161a']]); g.fillStyle = '#1a1a1e'; rr(g, -w1 * .55, -w1 * 1.08, w1 * 1.1, w1 * 2.16, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-w1 * .5, -w1, w1 * .22, w1 * 2); g.restore();
  };
  const fist = (g, x, y, r, ang, fingers = true) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = rgrad(g, -r * .3, -r * .3, 2, r * 1.4, [[0, shade(SK, .22)], [.6, SK], [1, shade(SK, -.6)]]); rr(g, -r, -r * .8, r * 2, r * 1.7, r * .5); g.fill(); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2; g.stroke();
    if (fingers) for (let i = 0; i < 4; i++) { const fx = -r * .86 + i * r * .46; g.fillStyle = rgrad(g, fx + r * .16, -r * .75, 1, r * .5, [[0, shade(SK, .28)], [1, shade(SK, -.45)]]); rr(g, fx, -r * 1.08, r * .42, r * .8, r * .2); g.fill(); g.stroke(); }
    g.fillStyle = shade(SK, -.1); rr(g, r * .55, -r * .5, r * .62, r * 1.05, r * .28); g.fill(); g.stroke();
    g.restore();
  };
  const P = [
    g => { // 0 · la recortada
      arm(g, 60, 420, 216, 286, 62, 34); fist(g, 236, 268, 34, .5, false);
      for (const sd of [-1, 1]) tube(g, 280 + sd * 27, 318, 27, 280 + sd * 15, 150, 15, '#5a6068');
      g.fillStyle = '#23262a'; poly(g, [272, 318, 288, 318, 284, 150, 276, 150]); g.fill();
      g.fillStyle = hgrad(g, 220, 340, [[0, '#2a1608'], [.3, '#8a5a30'], [.6, '#6a4222'], [1, '#1c0e04']]); poly(g, [226, 250, 334, 250, 342, 318, 218, 318]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.stroke();
      for (let i = 0; i < 4; i++) { g.fillStyle = rgrad(g, 222 + i * 4, 256 + i * 15, 2, 22, [[0, shade(SK, .25)], [1, shade(SK, -.5)]]); rr(g, 206, 252 + i * 15, 52, 14, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.5; g.stroke(); }
      g.fillStyle = hgrad(g, 220, 350, [[0, '#2a1608'], [.3, '#9a6a3a'], [.6, '#70482a'], [1, '#1c0e04']]); g.beginPath(); g.moveTo(228, 318); g.lineTo(332, 318); g.quadraticCurveTo(372, 360, 380, 400); g.lineTo(200, 400); g.quadraticCurveTo(204, 350, 228, 318); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.stroke();
      g.fillStyle = steel(g, 240, 320); rr(g, 240, 306, 80, 24, 5); g.fill(); g.fillStyle = '#16161a'; g.fillRect(274, 296, 12, 16);
      arm(g, 540, 440, 392, 342, 66, 36); fist(g, 366, 336, 36, -.6);
    },
    g => { // 1 · la moción (rotativa)
      arm(g, 40, 430, 190, 300, 62, 34);
      g.fillStyle = '#c9a23a'; for (let i = 0; i < 9; i++) { g.save(); g.translate(206 - i * 20, 300 + i * i * 1.6); g.rotate(-.5); rr(g, -6, -15, 12, 30, 4); g.fill(); g.fillStyle = '#8a6a1c'; g.fillRect(-6, 6, 12, 5); g.fillStyle = '#c9a23a'; g.restore(); }
      tube(g, 280, 340, 78, 280, 176, 40, '#4a5058', false);
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + .3, x = 280 + Math.cos(a) * 24, y = 176 + Math.sin(a) * 12; g.fillStyle = steel(g, x - 9, x + 9, '#8a929c'); g.beginPath(); g.ellipse(x, y, 9, 5.5, 0, 0, TAU); g.fill(); g.fillStyle = '#050506'; g.beginPath(); g.ellipse(x, y, 5.5, 3.2, 0, 0, TAU); g.fill(); }
      g.fillStyle = '#23262a'; g.beginPath(); g.ellipse(280, 176, 7, 4, 0, 0, TAU); g.fill();
      g.strokeStyle = '#16181c'; g.lineWidth = 9; g.beginPath(); g.moveTo(240, 300); g.quadraticCurveTo(280, 262, 320, 300); g.stroke();
      g.fillStyle = steel(g, 196, 364, '#3a4048'); g.beginPath(); g.moveTo(202, 340); g.lineTo(358, 340); g.lineTo(380, 400); g.lineTo(180, 400); g.fill(); g.fillStyle = '#f2c21b'; for (let x = 196; x < 364; x += 28) { poly(g, [x, 352, x + 14, 352, x + 28, 366, x + 14, 366]); g.fill(); }
      fist(g, 204, 296, 34, .55); arm(g, 560, 440, 402, 350, 66, 36); fist(g, 376, 346, 36, -.6);
    },
    g => { // 2 · la quema (lanzallamas)
      arm(g, 50, 430, 200, 296, 62, 34);
      g.fillStyle = hgrad(g, 330, 400, [[0, '#4a0c0c'], [.4, '#c4281c'], [1, '#2a0606']]); rr(g, 332, 250, 60, 150, 26); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(332, 300, 60, 6); g.fillStyle = '#f2c21b'; poly(g, [362, 322, 378, 350, 346, 350]); g.fill();
      tube(g, 280, 340, 44, 280, 180, 24, '#3a3e44');
      g.fillStyle = '#16181c'; for (let j = 0; j < 4; j++) for (let i = -1; i <= 1; i++) { g.beginPath(); g.ellipse(280 + i * (22 - j * 3), 318 - j * 30, 5 - j * .6, 3, 0, 0, TAU); g.fill(); }
      g.fillStyle = steel(g, 250, 310, '#8a6a3a'); g.beginPath(); g.ellipse(280, 180, 30, 15, 0, 0, TAU); g.fill(); g.fillStyle = '#050506'; g.beginPath(); g.ellipse(280, 180, 19, 9, 0, 0, TAU); g.fill();
      g.strokeStyle = '#23262a'; g.lineWidth = 8; g.beginPath(); g.moveTo(340, 280); g.quadraticCurveTo(318, 250, 300, 270); g.stroke();
      g.drawImage(Soft.plasma.c, 262, 150, 36, 36);
      g.fillStyle = steel(g, 220, 340, '#2e3238'); g.beginPath(); g.moveTo(232, 340); g.lineTo(328, 340); g.lineTo(350, 400); g.lineTo(210, 400); g.fill();
      fist(g, 214, 292, 34, .55); arm(g, 560, 440, 400, 352, 66, 36); fist(g, 374, 348, 36, -.6);
    },
    g => { // 3 · el veto (lanzacohetes)
      arm(g, 40, 430, 200, 300, 62, 34);
      tube(g, 300, 400, 110, 286, 170, 44, '#4a5a3a');
      g.fillStyle = rgrad(g, 280, 162, 3, 30, [[0, '#ff8a7a'], [.6, '#c4161c'], [1, '#5a0608']]); g.beginPath(); g.ellipse(286, 170, 26, 13, 0, 0, TAU); g.fill(); g.fillStyle = '#f2f2ea'; g.beginPath(); g.ellipse(286, 168, 10, 5, 0, 0, TAU); g.fill();
      g.fillStyle = '#f2c21b'; for (let k = 0; k < 6; k++) { poly(g, [226 + k * 26, 330, 240 + k * 26, 330, 250 + k * 26, 346, 236 + k * 26, 346]); g.fill(); }
      g.fillStyle = '#16181c'; rr(g, 200, 216, 30, 46, 5); g.fill(); g.fillStyle = 'rgba(120,220,255,.6)'; g.beginPath(); g.arc(215, 232, 9, 0, TAU); g.fill();
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(214, 286, 170, 5);
      fist(g, 212, 300, 34, .5); arm(g, 580, 430, 430, 360, 66, 36); fist(g, 404, 356, 36, -.6);
    },
    g => { // 4 · el decretazo (raíl)
      arm(g, 50, 430, 204, 300, 62, 34);
      for (const sd of [-1, 1]) { g.fillStyle = steel(g, 280 + sd * 14, 280 + sd * 52, '#9aa4b0'); poly(g, [280 + sd * 16, 340, 280 + sd * 56, 340, 280 + sd * 24, 150, 280 + sd * 8, 150]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.5; g.stroke(); }
      for (let k = 0; k < 7; k++) { const t = k / 7, y = 330 - t * 170, w = 15 - t * 8; g.fillStyle = '#38e8ff'; g.fillRect(280 - w, y, w * 2, 6 - t * 3); }
      glow(g, 280, 240, 110, '#38e8ff', .45);
      g.fillStyle = steel(g, 206, 354, '#2a3038'); g.beginPath(); g.moveTo(214, 340); g.lineTo(346, 340); g.lineTo(372, 400); g.lineTo(190, 400); g.fill(); g.fillStyle = '#38e8ff'; g.fillRect(240, 356, 80, 8); glow(g, 280, 360, 60, '#38e8ff', .5);
      fist(g, 216, 298, 34, .55); arm(g, 560, 440, 404, 352, 66, 36); fist(g, 378, 348, 36, -.6);
    },
    g => { // 5 · la disolución (onda electromagnética)
      arm(g, 50, 430, 204, 304, 62, 34);
      tube(g, 280, 340, 46, 280, 214, 30, '#3a3448', false);
      g.fillStyle = steel(g, 210, 350, '#5a5270'); g.beginPath(); g.ellipse(280, 206, 74, 36, 0, 0, TAU); g.fill(); g.fillStyle = '#16121e'; g.beginPath(); g.ellipse(280, 206, 62, 29, 0, 0, TAU); g.fill();
      g.strokeStyle = '#c08aff'; for (let k = 0; k < 3; k++) { g.lineWidth = 4 - k; g.beginPath(); g.ellipse(280, 206, 50 - k * 16, 23 - k * 7, 0, 0, TAU); g.stroke(); } g.fillStyle = '#f2e6ff'; g.beginPath(); g.ellipse(280, 206, 8, 4.5, 0, 0, TAU); g.fill(); glow(g, 280, 206, 100, '#c08aff', .6);
      g.fillStyle = steel(g, 210, 350, '#2a2636'); g.beginPath(); g.moveTo(222, 340); g.lineTo(338, 340); g.lineTo(364, 400); g.lineTo(196, 400); g.fill();
      fist(g, 216, 300, 34, .55); arm(g, 560, 440, 404, 352, 66, 36); fist(g, 378, 348, 36, -.6);
    },
    g => { // 6 · la katana
      g.save(); g.translate(380, 330); g.rotate(-.62);
      g.fillStyle = hgrad(g, -9, 9, [[0, '#ffffff'], [.35, '#c8d0d8'], [.6, '#8a929c'], [1, '#4a5058']]); g.beginPath(); g.moveTo(-9, -20); g.lineTo(-7, -300); g.quadraticCurveTo(-2, -336, 9, -306); g.lineTo(9, -20); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -30); g.lineTo(-3, -296); g.stroke();
      g.fillStyle = hgrad(g, -26, 26, [[0, '#6a4a0c'], [.5, '#f7df8a'], [1, '#6a4a0c']]); g.beginPath(); g.ellipse(0, -18, 26, 9, 0, 0, TAU); g.fill();
      g.fillStyle = '#16161c'; rr(g, -10, -12, 20, 130, 5); g.fill(); g.strokeStyle = '#b3191f'; g.lineWidth = 4; for (let y = -4; y < 110; y += 16) { g.beginPath(); g.moveTo(-10, y); g.lineTo(10, y + 12); g.stroke(); }
      g.restore();
      arm(g, 300, 450, 372, 350, 60, 34); fist(g, 386, 326, 34, -.6); arm(g, 580, 440, 440, 392, 64, 36); fist(g, 418, 376, 36, -.62);
    }
  ];
  let C = null;
  function make() { if (C) return C; C = P.map(f => { const c = cv(W, H), g = c.getContext('2d'); f(g); g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .45; g.fillStyle = NOISE_PAT; g.fillRect(0, 0, W, H); g.restore(); return c; }); return C; }
  /* dibuja el arma: st = {wi, bob, kick, flash, swing (0..1 katana), light [r,g,b], sway} */
  function draw(g, vw, vh, st) {
    const c = make()[st.wi], k = vh / 400 * 1.02, w = W * k, h = H * k;
    const bx = Math.sin(st.bob) * vh * .012 + (st.sway || 0) * vh * .05, by = Math.abs(Math.cos(st.bob)) * vh * .014 + st.kick * vh * .09 + (st.low || 0) * vh * .5;
    g.save(); g.translate(vw / 2 + bx, vh + by + vh * .03);
    if (st.wi === 6) { const s = st.swing || 0; g.translate(vh * .2 - s * vh * .5, 0); g.rotate(.25 - Math.sin(s * PI) * 1.5 - s * .3); }
    if (st.flash > 0 && st.wi < 6) { const fy = -h * [.64, .56, .55, .58, .62, .47][st.wi], R = vh * (.2 + st.flash * .16) * (st.wi === 3 ? 1.5 : 1); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, st.flash * 1.4); const col = ['#ffcf7a', '#ffcf7a', '#ff8a3a', '#ffb060', '#7ae8ff', '#c08aff'][st.wi]; g.fillStyle = rgrad(g, 0, fy, 0, R, [[0, '#fff'], [.3, col], [1, rgba(col, 0)]]); g.fillRect(-R, fy - R, R * 2, R * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    g.drawImage(c, -w / 2, -h, w, h);
    // la luz del sitio tiñe el arma
    const l = st.light, dark = clamp(1 - (l[0] + l[1] + l[2]) / 2.2, 0, .62);
    if (dark > .02) { g.globalCompositeOperation = 'source-atop'; }
    g.restore();
    return dark;
  }
  return { make, draw, W, H };
})();
