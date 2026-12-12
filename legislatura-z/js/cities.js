'use strict';
/* LEGISLATURA Z · lo que hace distinta a cada ciudad: un tipo de calle propio y un elemento animado */

/* tramos entre edificios de cada ciudad (los genéricos son fence, hoard y open) */
const CITYSEG = {
  madrid: ['plaza', 'fence', 'plaza', 'hoard', 'plaza', 'open'],
  paris: ['quay', 'quay', 'open', 'quay', 'hoard'],
  londres: ['viaduct', 'viaduct', 'hoard', 'viaduct', 'open'],
  washington: ['mall', 'mall', 'fence', 'mall', 'open'],
  tokio: ['rail', 'shrine', 'rail', 'hoard', 'rail', 'open']
};
const SEGWIDE = { plaza: [460, 720], quay: [520, 860], viaduct: [560, 900], mall: [540, 860], rail: [560, 900], shrine: [380, 520] };
const SEGTOP = { plaza: 384, quay: 372, viaduct: 150, mall: 388, rail: 128, shrine: 384 };   // hasta dónde llega la pared (para las manchas)

/* ---------- Madrid: plaza con terraza, fuente y naranjos ---------- */
function stPlaza(g, w, T, r) {
  const st = T.trim;
  // jardinera corrida con seto
  g.fillStyle = T.foliage; for (let x = -6; x < w + 6; x += 20) { g.beginPath(); g.arc(x + r.r(-4, 4), 386 + r.r(-5, 3), r.r(13, 19), 0, TAU); g.fill(); }
  g.fillStyle = rgba(T.foliage2, .45); for (let x = 0; x < w; x += 15) { g.beginPath(); g.arc(x + r.r(-4, 4), 378 + r.r(-5, 5), r.r(4, 8), 0, TAU); g.fill(); }
  g.fillStyle = vgrad(g, 392, 420, [[0, shade(st, -.1)], [1, shade(st, -.5)]]); g.fillRect(0, 394, w, 26);
  g.fillStyle = shade(st, .12); g.fillRect(-1, 390, w + 2, 5); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 395, w, 2);
  for (let x = 6; x < w; x += 28) { g.fillStyle = r.p(['#2a5a8a', '#e8e2d0', '#c9a227', '#2a5a8a']); g.fillRect(x, 401, 22, 14); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 401, 22, 1.5); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x + 11, 408, 4, 0, TAU); g.fill(); } // azulejos
  // naranjos
  const orange = x => {
    g.fillStyle = hgrad(g, x - 5, x + 5, [[0, '#2a1d14'], [.6, '#5a4230'], [1, '#241810']]); g.fillRect(x - 4, 300, 8, 96);
    for (let i = 0; i < 16; i++) { const cx = x + r.r(-46, 46), cy = 268 + r.r(-40, 34), rad = r.r(18, 30); g.fillStyle = rgrad(g, cx - rad * .3, cy - rad * .3, 2, rad, [[0, '#4f7a34'], [1, '#1f3a1c']]); g.save(); g.translate(cx, cy); blob(g, r, 9, rad, .45); g.fill(); g.restore(); }
    for (let i = 0; i < 16; i++) { const cx = x + r.r(-50, 50), cy = 268 + r.r(-44, 40); g.fillStyle = '#f08a1c'; g.beginPath(); g.arc(cx, cy, 3.6, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,230,160,.6)'; g.fillRect(cx - 1.6, cy - 2, 1.4, 1.4); }
  };
  orange(46 + r.r(0, 20)); if (w > 420) orange(w - 60 - r.r(0, 20));
  // fuente
  const fx = w / 2;
  if (w > 380) {
    g.strokeStyle = 'rgba(215,235,255,.5)'; g.lineWidth = 1.6; g.lineCap = 'round';
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(fx, 300); g.quadraticCurveTo(fx + i * 16, 286 - Math.abs(i) * 2, fx + i * 30, 372); g.stroke(); }
    glow(g, fx, 320, 80, '#cfe6ff', .22);
    g.fillStyle = hgrad(g, fx - 12, fx + 12, [[0, shade(st, .12)], [1, shade(st, -.45)]]); g.fillRect(fx - 7, 304, 14, 78);
    g.beginPath(); g.ellipse(fx, 330, 34, 8, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(fx, 304, 16, 5, 0, 0, TAU); g.fill();
    g.fillStyle = vgrad(g, 372, 420, [[0, shade(st, .05)], [1, shade(st, -.48)]]); poly(g, [fx - 92, 376, fx + 92, 376, fx + 84, 420, fx - 84, 420]); g.fill();
    g.fillStyle = shade(st, .2); g.fillRect(fx - 96, 371, 192, 7); g.fillStyle = 'rgba(120,170,210,.55)'; g.fillRect(fx - 88, 372.5, 176, 3);
    ashlar(g, fx - 86, 380, 172, 40, 43);
  }
  // sombrillas, mesas y sillas de terraza
  const cols = [['#b3261e', '#f2ecdd'], ['#c98a1f', '#f2ecdd'], ['#2e6b46', '#f2ecdd']], cc = r.p(cols);
  for (let x = 150; x < w - 110; x += 150) {
    if (w > 380 && Math.abs(x - fx) < 130) continue;
    g.fillStyle = '#2a2622'; g.fillRect(x - 1.5, 300, 3, 120);
    for (let k = 0; k < 6; k++) { g.fillStyle = cc[k % 2]; poly(g, [x, 290, x - 56 + k * 18.7, 318, x - 56 + (k + 1) * 18.7, 318]); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.28)'; poly(g, [x, 290, x + 56, 318, x + 10, 318]); g.fill();
    g.fillStyle = shade(cc[0], -.35); g.fillRect(x - 56, 317, 112, 4);
    for (const s of [-1, 1]) { // mesa y silla
      const tx = x + s * 34; g.fillStyle = '#d8d2c4'; g.fillRect(tx - 15, 384, 30, 3); g.fillStyle = '#3a3632'; g.fillRect(tx - 1.2, 387, 2.4, 33); g.fillRect(tx - 8, 418, 16, 2);
      g.fillStyle = '#c21f1a'; g.fillRect(tx - 3, 377, 4, 7); g.fillStyle = '#e8e2d0'; g.fillRect(tx + 4, 380, 5, 4);
      g.strokeStyle = '#8a8478'; g.lineWidth = 1.6; const sx = tx + s * 22; g.beginPath(); g.moveTo(sx - 7, 420); g.lineTo(sx - 7, 398); g.lineTo(sx + 7, 398); g.lineTo(sx + 7, 420); g.moveTo(sx + s * 7, 398); g.lineTo(sx + s * 8, 374); g.stroke();
    }
  }
  // guirnalda de verbena con bombillas
  for (let x0 = 0; x0 < w; x0 += 230) {
    const x1 = Math.min(w, x0 + 230), sag = 34;
    g.fillStyle = '#1c1a18'; g.fillRect(x0 - 2, 222, 4, 198);
    g.strokeStyle = 'rgba(20,18,16,.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, 226); g.quadraticCurveTo((x0 + x1) / 2, 226 + sag * 2, x1, 226); g.stroke();
    for (let i = 1; i < 12; i++) { const t = i / 12, px = lerp(x0, x1, t), py = 226 + sag * 2 * 2 * t * (1 - t); const c = r.p(['#ffd27a', '#ff8a5a', '#ffe9b0', '#9fd8ff']); glow(g, px, py + 4, 15, c, .7); g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(px, py + 4, 2.2, 0, TAU); g.fill(); }
  }
  tex(g, 0, 220, w, 200, .6);
}

/* ---------- París: muelle del Sena con puestos de libros (el río se pinta detrás, animado) ---------- */
function stQuay(g, w, T, r) {
  const st = '#8d8674';
  // pretil de piedra
  g.fillStyle = vgrad(g, 370, 420, [[0, shade(st, -.15)], [1, shade(st, -.62)]]); g.fillRect(0, 374, w, 46);
  g.fillStyle = shade(st, .08); g.fillRect(-1, 369, w + 2, 6); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 375, w, 2.5);
  ashlar(g, 0, 377, w, 43, 58);
  for (let x = 70; x < w; x += 190) { g.fillStyle = hgrad(g, x - 11, x + 11, [[0, shade(st, .05)], [1, shade(st, -.5)]]); g.fillRect(x - 10, 360, 20, 60); g.fillStyle = shade(st, .12); g.fillRect(x - 13, 355, 26, 7); }
  // gabarra amarrada asomando tras el pretil
  if (w > 600 && r.c(.8)) {
    const bx = w * r.r(.3, .6);
    g.fillStyle = '#0d0f16'; poly(g, [bx - 110, 369, bx + 120, 369, bx + 132, 352, bx - 118, 352]); g.fill();
    g.fillStyle = '#1c2230'; g.fillRect(bx - 60, 330, 110, 22); g.fillStyle = '#2a3142'; g.fillRect(bx - 64, 326, 118, 5);
    for (let i = 0; i < 5; i++) { g.fillStyle = '#ffcf7a'; g.fillRect(bx - 52 + i * 21, 336, 12, 9); glow(g, bx - 46 + i * 21, 340, 16, '#ffcf7a', .5); }
    g.fillStyle = '#1c2230'; g.fillRect(bx + 60, 318, 4, 34); g.fillStyle = '#b3121d'; g.fillRect(bx + 64, 318, 14, 9);
  }
  // cajas de bouquiniste
  for (let x = 18 + r.r(0, 40); x < w - 90; x += r.r(104, 150)) {
    const bw = r.r(70, 92), open = r.c(.6);
    if (open) { // tapa levantada con láminas y lamparita
      g.fillStyle = '#16301f'; poly(g, [x, 346, x + bw, 346, x + bw + 6, 310, x + 6, 310]); g.fill();
      for (let i = 0; i < Math.floor(bw / 17); i++) { g.fillStyle = r.p(['#d9c8a0', '#a8402e', '#3f5f8a', '#e2d8c0', '#6a8a4a', '#c9a23a']); g.fillRect(x + 8 + i * 17, 315, 13, 18); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 10 + i * 17, 319, 9, 1.5); g.fillRect(x + 10 + i * 17, 323, 9, 1.5); }
      glow(g, x + bw / 2, 336, 54, '#ffcf7a', .32);
    }
    g.fillStyle = vgrad(g, 344, 372, [[0, '#2a5438'], [1, '#12241a']]); g.fillRect(x, 346, bw, 26);
    g.fillStyle = '#35684a'; g.fillRect(x - 1, 344, bw + 2, 3); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, 369, bw, 3);
    if (open) for (let i = 0; i < Math.floor(bw / 6); i++) { g.fillStyle = r.p(['#8a2a22', '#d9c8a0', '#2f4a6a', '#c9a23a', '#3a5a3a', '#e8e2d0']); g.fillRect(x + 3 + i * 6, 348 - r.r(0, 5), 5, 9); }
    else { g.fillStyle = '#0c1a12'; g.fillRect(x + bw / 2 - 3, 354, 6, 8); }
  }
  // banco y plátanos de sombra
  if (w > 440) { const bx = w * .78; g.fillStyle = '#1f3a2a'; g.fillRect(bx - 34, 396, 68, 4); g.fillRect(bx - 34, 384, 68, 3); g.fillRect(bx - 34, 378, 68, 3); g.fillStyle = '#121416'; g.fillRect(bx - 30, 378, 3, 42); g.fillRect(bx + 27, 378, 3, 42); }
  for (let x = 130 + r() * 90; x < w - 60; x += r.r(280, 380)) tree(g, x, T, r, r.r(300, 350));
  tex(g, 0, 300, w, 120, .7);
}

/* ---------- Londres: viaducto de ladrillo con talleres bajo los arcos ---------- */
function stViaduct(g, w, T, r) {
  const wall = '#5d4136', top = 150;
  g.fillStyle = vgrad(g, top, WALL_BASE, [[0, shade(wall, .06)], [.55, wall], [1, shade(wall, -.42)]]); g.fillRect(0, top, w, WALL_BASE - top);
  brick(g, 0, top, w, WALL_BASE - top, r);
  // pretil y cornisa de la vía
  g.fillStyle = vgrad(g, 132, 152, [[0, '#3a3f44'], [1, '#191c20']]); g.fillRect(0, 134, w, 18);
  g.fillStyle = '#50565c'; g.fillRect(0, 132, w, 3); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 152, w, 5);
  g.fillStyle = shade(wall, .22); g.fillRect(0, 176, w, 6); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 182, w, 3);
  // arcos
  const n = Math.max(2, Math.round(w / 190)), aw = w / n;
  for (let i = 0; i < n; i++) {
    const cx = i * aw + aw / 2, hw = aw / 2 - 20, sp = 300, rise = 74, kind = r.p(['garage', 'workshop', 'boards', 'kegs', 'garage']);
    const path = () => { g.beginPath(); g.moveTo(cx - hw, 420); g.lineTo(cx - hw, sp); g.ellipse(cx, sp, hw, rise, 0, PI, TAU); g.lineTo(cx + hw, 420); g.closePath(); };
    g.save(); path(); g.clip();
    g.fillStyle = vgrad(g, sp - rise, 420, [[0, '#07080a'], [1, '#15171b']]); g.fillRect(cx - hw, sp - rise, hw * 2, 200);
    if (kind === 'garage') { // persiana metálica con rótulo
      g.fillStyle = vgrad(g, 280, 420, [[0, '#3f474d'], [1, '#22272b']]); g.fillRect(cx - hw + 8, 276, hw * 2 - 16, 144);
      g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 282; y < 420; y += 7) g.fillRect(cx - hw + 8, y, hw * 2 - 16, 2);
      g.fillStyle = r.p(['#143024', '#5a1418', '#101a30']); g.fillRect(cx - hw + 8, 250, hw * 2 - 16, 26);
      g.fillStyle = '#e8e2c8'; g.font = 'bold 13px Georgia, serif'; g.textAlign = 'center'; g.fillText(r.p(['ARCH 12 · MOT', 'TYRES & EXHAUSTS', 'CAB REPAIRS', 'SCRAP METAL', 'BREXIT STORAGE']), cx, 268);
      if (r.c(.6)) graffiti(g, cx - hw + 14, 330, hw * 2 - 28, 70, r);
    } else if (kind === 'workshop') { // taller encendido
      g.fillStyle = vgrad(g, 250, 420, [[0, '#6a4a1c'], [.5, '#c98a3a'], [1, '#5a3a14']]); g.fillRect(cx - hw, 240, hw * 2, 180);
      g.fillStyle = 'rgba(20,10,0,.75)'; g.fillRect(cx - hw + 10, 300, 30, 120); g.fillRect(cx + hw - 52, 332, 42, 88); g.fillRect(cx - 18, 372, 46, 48);
      for (let k = 0; k < 4; k++) g.fillRect(cx - hw + 46 + k * 22, 318 + (k % 2) * 8, 16, 5);
      g.fillStyle = '#fff3c8'; g.fillRect(cx - 3, 246, 6, 10); glow(g, cx, 262, 96, '#ffd58a', .55);
    } else if (kind === 'boards') { // tapiado con carteles
      g.fillStyle = vgrad(g, 240, 420, [[0, '#4a4034'], [1, '#231d17']]); g.fillRect(cx - hw, 226, hw * 2, 194);
      g.fillStyle = 'rgba(0,0,0,.3)'; for (let x = cx - hw; x < cx + hw; x += 26) g.fillRect(x, 226, 2, 194);
      for (let k = 0; k < 2; k++) poster(g, cx - hw + 18 + k * (hw - 4), 318 + r.r(-8, 8), 46, 64, r, T);
    } else { // barriles
      g.fillStyle = vgrad(g, 250, 420, [[0, '#1a1410'], [1, '#2a2018']]); g.fillRect(cx - hw, 240, hw * 2, 180);
      for (let k = 0; k < 4; k++) { const kx = cx - hw + 26 + k * ((hw * 2 - 52) / 3), ky = k % 2 ? 364 : 392; g.fillStyle = hgrad(g, kx - 14, kx + 14, [[0, '#7c8086'], [.5, '#b8bcc2'], [1, '#484c52']]); rr(g, kx - 14, ky - 28, 28, 56, 5); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(kx - 14, ky - 10, 28, 2.5); g.fillRect(kx - 14, ky + 8, 28, 2.5); }
      glow(g, cx, 300, 70, '#ffd58a', .18);
    }
    g.fillStyle = vgrad(g, sp - rise, sp + 30, [[0, 'rgba(0,0,0,.75)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(cx - hw, sp - rise, hw * 2, rise + 30);
    g.restore();
    // rosca del arco
    g.strokeStyle = shade(wall, .16); g.lineWidth = 9; g.beginPath(); g.moveTo(cx - hw, 420); g.lineTo(cx - hw, sp); g.ellipse(cx, sp, hw, rise, 0, PI, TAU); g.lineTo(cx + hw, 420); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; for (let a = PI; a < TAU; a += .16) { g.beginPath(); g.moveTo(cx + Math.cos(a) * (hw - 4), sp + Math.sin(a) * (rise - 4)); g.lineTo(cx + Math.cos(a) * (hw + 5), sp + Math.sin(a) * (rise + 5)); g.stroke(); }
    // bajante y farol entre arcos
    const px = i * aw;
    g.fillStyle = hgrad(g, px - 4, px + 4, [[0, '#2a2e33'], [.5, '#4a5058'], [1, '#14171a']]); g.fillRect(px - 3, 152, 6, 268);
    if (i && r.c(.7)) { g.fillStyle = '#17191c'; g.fillRect(px - 2, 246, 16, 3); g.fillStyle = '#ffe7b5'; g.fillRect(px + 10, 249, 8, 10); glow(g, px + 14, 256, 60, '#ffe2a8', .5); }
  }
  // rótulo redondo del metro
  if (w > 420) { const sx = aw, sy = 208; g.fillStyle = '#f2f2f2'; g.beginPath(); g.arc(sx, sy, 20, 0, TAU); g.fill(); g.strokeStyle = '#c8102e'; g.lineWidth = 7; g.beginPath(); g.arc(sx, sy, 16, 0, TAU); g.stroke(); g.fillStyle = '#10226a'; g.fillRect(sx - 30, sy - 6, 60, 12); g.fillStyle = '#fff'; g.font = 'bold 7.5px sans-serif'; g.textAlign = 'center'; g.fillText('UNDERDEAD', sx, sy + 2.8); }
  // pórtico de señales sobre la vía
  for (let x = 90; x < w; x += 330) { g.fillStyle = '#1a1d21'; g.fillRect(x - 2, 62, 4, 72); g.fillRect(x - 2, 62, 44, 3); g.fillRect(x + 30, 65, 14, 30); g.fillStyle = r.c(.5) ? '#ff3b2a' : '#37e06a'; g.beginPath(); g.arc(x + 37, 74, 3.4, 0, TAU); g.fill(); glow(g, x + 37, 74, 18, '#ff6a4a', .5); }
  // chorretones de lluvia
  for (let x = r.r(10, 40); x < w; x += r.r(26, 70)) { const len = r.r(40, 190); g.fillStyle = vgrad(g, 157, 157 + len, [[0, 'rgba(0,0,0,.34)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(x, 157, r.r(3, 9), len); }
  g.fillStyle = vgrad(g, 320, 420, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.4)']]); g.fillRect(0, 320, w, 100);
  tex(g, 0, 130, w, 290, 1);
}

/* ---------- Washington: explanada monumental con estanque, estatua y banderas ---------- */
function stMall(g, w, T, r) {
  const st = '#d8d3c6';
  // arboleda desnuda al fondo del césped
  g.strokeStyle = '#1c1218'; g.lineCap = 'round';
  for (let x = r.r(10, 40); x < w; x += r.r(46, 88)) {
    const h = r.r(46, 84); g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, 350); g.lineTo(x + r.r(-4, 4), 350 - h * .55); g.stroke();
    g.lineWidth = 1.3; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(x, 350 - h * r.r(.3, .55)); g.lineTo(x + r.r(-26, 26), 350 - h * r.r(.6, 1)); g.stroke(); }
  }
  // césped y estanque que refleja el cielo
  g.fillStyle = vgrad(g, 344, 392, [[0, '#2c2a26'], [.4, '#3c4430'], [1, '#232a1e']]); g.fillRect(0, 346, w, 46);
  const sk = T.sky;
  g.fillStyle = vgrad(g, 356, 376, [[0, sk[sk.length - 1][1]], [.5, sk[Math.max(0, sk.length - 2)][1]], [1, sk[Math.max(0, sk.length - 3)][1]]]); poly(g, [26, 358, w - 26, 358, w - 8, 376, 8, 376]); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)'; for (let k = 0; k < w / 26; k++) g.fillRect(20 + r() * (w - 40), 359 + r() * 15, r.r(8, 30), 1);
  g.fillStyle = 'rgba(0,0,0,.4)'; poly(g, [8, 376, w - 8, 376, w - 6, 379, 6, 379]); g.fill();
  // estatua ecuestre de bronce sobre pedestal
  if (w > 430) {
    const x = w * r.r(.42, .58);
    g.fillStyle = vgrad(g, 316, 420, [[0, shade(st, .06)], [1, shade(st, -.46)]]); g.fillRect(x - 40, 322, 80, 98);
    g.fillStyle = shade(st, .14); g.fillRect(x - 46, 316, 92, 8); g.fillRect(x - 46, 408, 92, 12); ashlar(g, x - 40, 324, 80, 84, 40);
    g.fillStyle = '#2a2622'; g.font = 'bold 9px Georgia, serif'; g.textAlign = 'center'; g.fillText('IN LOBBY', x, 352); g.fillText('WE TRUST', x, 364);
    g.fillStyle = hgrad(g, x - 50, x + 50, [[0, '#2e4a40'], [.5, '#3f6a58'], [1, '#172820']]);
    g.beginPath(); g.ellipse(x, 262, 44, 17, 0, 0, TAU); g.fill();                                                                 // cuerpo del caballo
    for (const [lx, k] of [[-30, -6], [-18, 5], [22, -4], [34, 7]]) { g.beginPath(); g.moveTo(x + lx - 4, 270); g.lineTo(x + lx + 4, 270); g.lineTo(x + lx + k + 3, 316); g.lineTo(x + lx + k - 3, 316); g.closePath(); g.fill(); }
    poly(g, [x + 30, 258, x + 52, 220, x + 66, 224, x + 62, 240, x + 48, 268]); g.fill(); g.beginPath(); g.ellipse(x + 66, 228, 13, 7, .5, 0, TAU); g.fill(); // cuello y cabeza
    g.beginPath(); g.moveTo(x - 42, 256); g.quadraticCurveTo(x - 66, 268, x - 60, 300); g.lineTo(x - 54, 298); g.quadraticCurveTo(x - 56, 272, x - 38, 264); g.closePath(); g.fill();   // cola
    g.fillRect(x - 10, 206, 18, 46); g.beginPath(); g.arc(x - 1, 198, 9, 0, TAU); g.fill(); poly(g, [x - 14, 190, x + 12, 190, x + 6, 182, x - 8, 182]); g.fill(); // jinete con sombrero
    poly(g, [x + 6, 214, x + 40, 186, x + 43, 190, x + 10, 222]); g.fill();                                                           // brazo en alto
    g.fillStyle = 'rgba(160,230,200,.2)'; g.fillRect(x - 40, 250, 80, 3);
  }
  // mástiles con banderas
  for (let x = 54 + r.r(0, 30); x < w - 40; x += r.r(150, 210)) {
    if (w > 430 && Math.abs(x - w / 2) < 110) continue;
    g.fillStyle = hgrad(g, x - 3, x + 3, [[0, '#dcdcdc'], [1, '#6a6a6a']]); g.fillRect(x - 1.8, 170, 3.6, 250); g.fillStyle = '#c9a227'; g.beginPath(); g.arc(x, 168, 3.6, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.moveTo(x + 2, 176); g.bezierCurveTo(x + 18, 170, x + 34, 186, x + 54, 180); g.lineTo(x + 52, 214); g.bezierCurveTo(x + 34, 222, x + 18, 206, x + 2, 212); g.closePath(); g.clip();
    for (let s = 0; s < 7; s++) { g.fillStyle = s % 2 ? '#f2f2f2' : '#b3121d'; g.fillRect(x, 170 + s * 7.6, 58, 7.6); }
    g.fillStyle = '#1d2f6f'; g.fillRect(x, 170, 24, 27); g.fillStyle = '#fff'; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) g.fillRect(x + 4 + b * 5, 178 + a * 6, 1.4, 1.4);
    g.fillStyle = hgrad(g, x, x + 56, [[0, 'rgba(0,0,0,.3)'], [.3, 'rgba(0,0,0,0)'], [.6, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(x, 168, 58, 60);
    g.restore();
  }
  // balaustrada de mármol y barreras de hormigón
  g.fillStyle = vgrad(g, 386, 420, [[0, shade(st, -.06)], [1, shade(st, -.5)]]); g.fillRect(0, 410, w, 10); g.fillRect(0, 388, w, 7);
  for (let x = 5; x < w; x += 13) { g.fillStyle = hgrad(g, x, x + 8, [[0, shade(st, .06)], [1, shade(st, -.42)]]); g.beginPath(); g.ellipse(x + 4, 402, 3.8, 9, 0, 0, TAU); g.fill(); }
  for (let x = 0; x <= w; x += w / Math.max(1, Math.round(w / 200))) { g.fillStyle = hgrad(g, x - 12, x + 12, [[0, shade(st, .1)], [1, shade(st, -.42)]]); g.fillRect(x - 11, 376, 22, 44); g.fillStyle = shade(st, .18); g.fillRect(x - 14, 371, 28, 7); g.fillStyle = rgrad(g, x - 2, 362, 1, 10, [[0, '#fff'], [.6, '#fff1d0'], [1, '#c8b78a']]); g.beginPath(); g.arc(x, 364, 8, 0, TAU); g.fill(); glow(g, x, 364, 46, '#fff1d0', .4); }
  for (let x = 120 + r.r(0, 60); x < w - 100; x += r.r(240, 330)) { g.fillStyle = vgrad(g, 392, 420, [[0, '#9a968e'], [1, '#4c4a46']]); poly(g, [x, 420, x + 84, 420, x + 70, 396, x + 60, 392, x + 24, 392, x + 14, 396]); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 14, 404, 56, 2); }
  tex(g, 0, 160, w, 260, .7);
}

/* ---------- Tokio: vía elevada con tabernas y farolillos debajo ---------- */
function stRail(g, w, T, r) {
  const deck = 150, girder = '#2f5248';
  // fondo bajo la vía
  g.fillStyle = vgrad(g, 186, 420, [[0, '#101218'], [1, '#1c1e28']]); g.fillRect(0, 186, w, 234);
  // pantalla acústica, viga de acero y catenaria
  g.fillStyle = vgrad(g, 126, 150, [[0, '#566070'], [1, '#2c333e']]); g.fillRect(0, 128, w, 22);
  g.fillStyle = 'rgba(0,0,0,.3)'; for (let x = 0; x < w; x += 46) g.fillRect(x, 128, 2, 22); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 128, w, 1.5);
  g.fillStyle = vgrad(g, deck, 190, [[0, shade(girder, .12)], [.5, girder], [1, shade(girder, -.5)]]); g.fillRect(0, deck, w, 38);
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < w; x += 38) { g.moveTo(x, deck + 5); g.lineTo(x + 38, deck + 33); g.moveTo(x + 38, deck + 5); g.lineTo(x, deck + 33); } g.stroke();
  g.fillStyle = shade(girder, .25); g.fillRect(0, deck, w, 4); g.fillRect(0, deck + 34, w, 4); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, deck + 38, w, 6);
  g.fillStyle = 'rgba(255,255,255,.3)'; for (let x = 6; x < w; x += 19) { g.fillRect(x, deck + 1, 1.6, 1.6); g.fillRect(x, deck + 35, 1.6, 1.6); }
  for (let x = 60; x < w; x += 250) { g.fillStyle = '#1a1c22'; g.fillRect(x - 2, 44, 4, 84); g.fillRect(x - 2, 52, 50, 3); g.strokeStyle = 'rgba(20,22,28,.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 125, 60); g.quadraticCurveTo(x, 70, x + 125, 60); g.stroke(); }
  // locales entre pilares
  const n = Math.max(2, Math.round(w / 190)), bw = w / n;
  for (let i = 0; i < n; i++) {
    const x0 = i * bw + 16, ww = bw - 32, cx = x0 + ww / 2, kind = r.p(['izakaya', 'izakaya', 'vending', 'shutter', 'ramen']);
    if (kind === 'izakaya' || kind === 'ramen') {
      const warm = kind === 'ramen' ? '#ffb347' : '#ffd08a';
      g.fillStyle = vgrad(g, 250, 420, [[0, '#7a4a1e'], [.5, '#d08a3a'], [1, '#4a2a12']]); g.fillRect(x0, 236, ww, 184);
      g.fillStyle = 'rgba(20,8,0,.7)'; for (let k = 0; k < 3; k++) { const sx = x0 + 22 + k * (ww - 44) / 2; g.beginPath(); g.arc(sx, 344, 9, 0, TAU); g.fill(); g.fillRect(sx - 11, 352, 22, 34); }   // clientes de espaldas
      g.fillStyle = vgrad(g, 384, 420, [[0, '#6a4424'], [1, '#2a1a0e']]); g.fillRect(x0, 384, ww, 36); g.fillStyle = '#8a5a30'; g.fillRect(x0, 381, ww, 4);
      const nc = r.p(['#1d2f6f', '#7a1418', '#16324a']);                                                                              // cortina noren
      for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? shade(nc, -.12) : nc; g.fillRect(x0 + 6 + k * (ww - 12) / 4, 248, (ww - 12) / 4 - 2, 42 + (k % 2) * 4); }
      g.fillStyle = '#f2ecdd'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; const txt = r.p(kind === 'ramen' ? ['ラーメン', 'らーめん'] : ['居酒屋', 'やきとり', '酒', 'おでん']); g.fillText(txt, cx, 278);
      g.fillStyle = '#17181d'; g.fillRect(x0, 236, ww, 12);
      glow(g, cx, 330, ww * .7, warm, .4);
      for (const s of [-1, 1]) { const lx = cx + s * (ww / 2 - 8); g.fillStyle = '#17181d'; g.fillRect(lx - .8, 196, 1.6, 22); g.fillStyle = vgrad(g, 216, 262, [[0, '#ff5a3a'], [.5, '#e0241c'], [1, '#8f1210']]); g.beginPath(); g.ellipse(lx, 240, 14, 23, 0, 0, TAU); g.fill(); g.fillStyle = '#17181d'; g.fillRect(lx - 8, 216, 16, 4); g.fillRect(lx - 8, 260, 16, 4); g.fillStyle = 'rgba(0,0,0,.2)'; for (let k = -2; k <= 2; k++) g.fillRect(lx - 13, 240 + k * 7, 26, 1); g.fillStyle = '#17120e'; g.font = 'bold 13px sans-serif'; g.fillText(r.p(['酒', '祭', '肉', '福']), lx, 245); glow(g, lx, 240, 44, '#ff6a3a', .5); }
    } else if (kind === 'vending') {
      const cols = ['#c8102e', '#e8e8ee', '#1f4ea8'];
      for (let k = 0; k < Math.min(3, Math.floor(ww / 52)); k++) {
        const vx = cx - Math.min(3, Math.floor(ww / 52)) * 26 + k * 52;
        g.fillStyle = vgrad(g, 326, 420, [[0, cols[k]], [1, shade(cols[k], -.5)]]); rr(g, vx, 326, 48, 94, 3); g.fill(); g.fillStyle = '#f4fbff'; g.fillRect(vx + 4, 332, 40, 46);
        for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) { g.fillStyle = r.p(['#e0312a', '#2e7d4f', '#e6c21a', '#1f4ea8', '#ff8fd0', '#111111']); g.fillRect(vx + 6 + b * 6.4, 335 + a * 14.5, 4.6, 11); }
        g.fillStyle = '#0c0d10'; g.fillRect(vx + 6, 396, 36, 14); glow(g, vx + 24, 354, 76, '#dff4ff', .45);
      }
      const nc = r.p(T.neon); g.strokeStyle = nc; g.lineWidth = 2.4; g.strokeRect(cx - 44, 214, 88, 34); g.fillStyle = nc; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText(r.p(['ホテル', 'パチンコ', 'ゲーム']), cx, 239); glow(g, cx, 231, 80, nc, .4);
    } else {
      g.fillStyle = vgrad(g, 230, 420, [[0, '#3a3f4a'], [1, '#1e2128']]); g.fillRect(x0, 226, ww, 194); g.fillStyle = 'rgba(0,0,0,.33)'; for (let y = 232; y < 420; y += 7) g.fillRect(x0, y, ww, 2);
      graffiti(g, x0 + 8, 300, ww - 16, 90, r); if (r.c(.6)) poster(g, x0 + 10, 250, 44, 60, r, T);
    }
  }
  // pilares de hormigón
  for (let i = 0; i <= n; i++) { const x = i * bw; g.fillStyle = hgrad(g, x - 15, x + 15, [[0, '#7a7e86'], [.5, '#5a5e66'], [1, '#2a2d33']]); g.fillRect(x - 14, 190, 28, 230); g.fillStyle = '#8a8e96'; g.fillRect(x - 19, 188, 38, 10); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 14, 198, 28, 4); g.fillStyle = '#e6c21a'; g.save(); g.beginPath(); g.rect(x - 14, 396, 28, 24); g.clip(); g.fillRect(x - 14, 396, 28, 24); g.fillStyle = '#151515'; for (let k = -30; k < 30; k += 12) { poly(g, [x + k, 420, x + k + 6, 420, x + k + 22, 396, x + k + 16, 396]); g.fill(); } g.restore(); }
  // poste de la luz con transformador y maraña de cables
  const px = w * r.r(.2, .8);
  g.fillStyle = hgrad(g, px - 4, px + 4, [[0, '#6a6e76'], [1, '#2a2d33']]); g.fillRect(px - 3.5, 196, 7, 224);
  g.fillStyle = '#8a8e96'; rr(g, px + 4, 206, 18, 26, 4); g.fill(); g.fillStyle = '#3a3d44'; g.fillRect(px - 20, 200, 40, 3);
  g.strokeStyle = 'rgba(8,8,12,.85)'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-10, 204 + k * 5); g.quadraticCurveTo(px / 2, 222 + k * 7, px, 202 + k * 2); g.quadraticCurveTo((px + w) / 2, 224 + k * 6, w + 10, 206 + k * 5); g.stroke(); }
  g.fillStyle = vgrad(g, 330, 420, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.36)']]); g.fillRect(0, 330, w, 90);
  tex(g, 0, 126, w, 294, .8);
}

/* ---------- Tokio: pequeño santuario entre edificios ---------- */
function stShrine(g, w, T, r) {
  // cerezos en flor
  for (const x of [w * .14, w * .86]) {
    g.fillStyle = hgrad(g, x - 8, x + 8, [[0, '#17110d'], [.6, '#3a2a22'], [1, '#1c1410']]); poly(g, [x - 8, 420, x + 8, 420, x + 4, 290, x - 4, 290]); g.fill();
    g.strokeStyle = '#231814'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x, 310 - i * 8); g.lineTo(x + r.r(-58, 58), 250 - r.r(0, 40)); g.stroke(); }
    for (let i = 0; i < 22; i++) { const cx = x + r.r(-80, 80), cy = 240 + r.r(-60, 50), rad = r.r(22, 38); g.fillStyle = rgrad(g, cx, cy, 2, rad, [[0, '#b8588c'], [1, '#6a2a52']]); g.save(); g.translate(cx, cy); blob(g, r, 9, rad, .5); g.fill(); g.restore(); }
    for (let i = 0; i < 46; i++) { const cx = x + r.r(-86, 86), cy = 232 + r.r(-62, 52), rad = r.r(7, 15); g.fillStyle = rgrad(g, cx - 2, cy - 3, 1, rad, [[0, '#ffe0ee'], [.7, '#f79ac4'], [1, 'rgba(240,138,184,0)']]); g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill(); }
    glow(g, x, 240, 120, '#ff9ec8', .12);
  }
  // torii y cuerda sagrada
  g.save(); g.translate(w / 2, 420); lmTorii(g, Math.min(230, w * .5)); g.restore();
  const tw = Math.min(230, w * .5), ty = 420 - tw * .8 * .62;
  g.strokeStyle = '#d8c79a'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2 - tw * .33, ty); g.quadraticCurveTo(w / 2, ty + 20, w / 2 + tw * .33, ty); g.stroke();
  g.fillStyle = '#f4f0e6'; for (let k = -2; k <= 2; k++) { const zx = w / 2 + k * tw * .11, zy = ty + 12 - Math.abs(k) * 4; poly(g, [zx - 3, zy, zx + 3, zy, zx + 5, zy + 9, zx - 1, zy + 9, zx + 3, zy + 18, zx - 5, zy + 18, zx - 1, zy + 9, zx - 5, zy + 9]); g.fill(); }
  // linternas de piedra encendidas
  for (const s of [-1, 1]) {
    const x = w / 2 + s * (tw * .36 + 52);
    g.fillStyle = vgrad(g, 330, 420, [[0, '#8a8c90'], [1, '#3a3c42']]); g.fillRect(x - 5, 372, 10, 40); poly(g, [x - 15, 420, x + 15, 420, x + 9, 408, x - 9, 408]); g.fill();
    g.fillRect(x - 13, 366, 26, 7); g.fillStyle = '#ffd98a'; g.fillRect(x - 8, 350, 16, 16); g.fillStyle = '#4a4c52'; g.fillRect(x - 10, 350, 3, 16); g.fillRect(x + 7, 350, 3, 16); g.fillRect(x - 1.2, 350, 2.4, 16);
    g.fillStyle = vgrad(g, 334, 352, [[0, '#9a9ca0'], [1, '#55575c']]); poly(g, [x - 19, 351, x + 19, 351, x + 6, 338, x - 6, 338]); g.fill(); g.beginPath(); g.arc(x, 335, 4, 0, TAU); g.fill();
    glow(g, x, 358, 60, '#ffcf7a', .55);
  }
  // tablillas de deseos y valla roja
  const ex = w * .3; g.fillStyle = '#3a2a1c'; g.fillRect(ex - 34, 330, 4, 90); g.fillRect(ex + 30, 330, 4, 90); g.fillRect(ex - 38, 326, 76, 5);
  for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) { g.fillStyle = r.p(['#d9b98a', '#c9a878', '#e3cfa6']); g.fillRect(ex - 28 + b * 11.6, 336 + a * 15, 9.6, 12); g.fillStyle = '#b3121d'; g.fillRect(ex - 25 + b * 11.6, 340 + a * 15, 4, 1.4); }
  g.fillStyle = vgrad(g, 384, 420, [[0, '#c8321e'], [1, '#6a140c']]); for (let x = 4; x < w; x += 15) { if (Math.abs(x - w / 2) < tw * .3) continue; g.fillRect(x, 386, 7, 34); }
  g.fillStyle = '#17181d'; for (const [a, b] of [[0, w / 2 - tw * .3], [w / 2 + tw * .3, w]]) { g.fillRect(a, 384, b - a, 4); g.fillRect(a, 404, b - a, 3); }
  tex(g, 0, 180, w, 240, .6);
}

const CITYPAINT = { plaza: stPlaza, quay: stQuay, viaduct: stViaduct, mall: stMall, rail: stRail, shrine: stShrine };

/* ---------- trenes ---------- */
function trainSprite(id) {
  const cars = 5, cw = 190, H = 50;
  return spr(cars * cw, H, g => {
    for (let i = 0; i < cars; i++) {
      const x = i * cw;
      if (id === 'londres') {
        g.fillStyle = vgrad(g, 0, H, [[0, '#e9e9ea'], [.34, '#f4f4f4'], [.36, '#1f3f9a'], [.7, '#1f3f9a'], [.72, '#c8102e'], [1, '#7a0a1c']]); rr(g, x + 2, 2, cw - 4, H - 2, 9); g.fill();
        for (let k = 0; k < 6; k++) { g.fillStyle = '#ffe9b5'; g.fillRect(x + 14 + k * 28, 8, 20, 13); g.fillStyle = 'rgba(40,20,0,.6)'; if ((k + i) % 3 === 0) { g.beginPath(); g.arc(x + 24 + k * 28, 15, 4, 0, TAU); g.fill(); g.fillRect(x + 19 + k * 28, 18, 10, 3); } }
        g.fillStyle = '#c8102e'; g.fillRect(x + 82, 6, 26, 40); g.fillStyle = '#ffe9b5'; g.fillRect(x + 86, 9, 8, 12); g.fillRect(x + 96, 9, 8, 12);
      } else {
        g.fillStyle = vgrad(g, 0, H, [[0, '#d8dce2'], [.5, '#b9bec6'], [.52, '#7ac943'], [.66, '#7ac943'], [.68, '#9aa0a8'], [1, '#5a5f66']]); rr(g, x + 2, 2, cw - 4, H - 2, 5); g.fill();
        for (let k = 0; k < 4; k++) { g.fillStyle = '#eaffff'; g.fillRect(x + 12 + k * 46, 7, 30, 15); g.fillStyle = 'rgba(0,20,40,.55)'; for (let q = 0; q < 3; q++) if ((k + q + i) % 2) { g.beginPath(); g.arc(x + 18 + k * 46 + q * 9, 16, 3.4, 0, TAU); g.fill(); g.fillRect(x + 14.6 + k * 46 + q * 9, 18, 6.8, 4); } }
        g.fillStyle = '#8a9098'; for (let k = 1; k < 4; k++) g.fillRect(x + 4 + k * 46, 5, 5, 42);
      }
      g.fillStyle = '#0c0d10'; g.fillRect(x, 20, 3, 16); g.fillRect(x + cw - 3, 20, 3, 16);
    }
    if (id === 'londres') { g.fillStyle = '#fff6c8'; g.fillRect(2, 30, 6, 6); } else { g.fillStyle = '#eaffff'; g.fillRect(2, 28, 5, 8); }
  }, 1.5);
}

/* ---------- elementos animados de cada ciudad (se pintan detrás del plano de juego) ---------- */
const CityAnim = {
  train: null, heli: 0,
  init(id) { this.train = id === 'londres' || id === 'tokio' ? trainSprite(id) : null; this.id = id; },
  clip(g, W, camx, kind, y0, y1) { // recorta a los tramos de ese tipo que hay en pantalla
    let any = false; g.beginPath();
    for (const s of W.segs) if (s.kind === kind && s.x + s.w > camx - 20 && s.x < camx + VW + 20) { g.rect(s.x - camx, y0, s.w, y1 - y0); any = true; }
    return any;
  },
  draw(g, W, camx, t, dt) {
    const id = this.id; let train = 0, heli = 0;
    if (id === 'madrid') { // vencejos al atardecer
      g.strokeStyle = 'rgba(30,18,30,.8)'; g.lineWidth = 1.5; g.lineCap = 'round';
      for (let i = 0; i < 11; i++) {
        const sp = 50 + i * 9, x = ((i * 173 + t * sp - camx * .1) % (VW + 160) + VW + 160) % (VW + 160) - 80, y = 70 + (i * 53) % 120 + Math.sin(t * (1.1 + i * .13) + i) * 26, f = Math.sin(t * 14 + i * 2) * 4;
        g.beginPath(); g.moveTo(x - 7, y - f); g.quadraticCurveTo(x - 3, y - 2, x, y); g.quadraticCurveTo(x + 3, y - 2, x + 7, y - f); g.stroke();
      }
    } else if (id === 'paris') { // el Sena: orilla de enfrente, agua con reflejos y un barco de paseo
      g.fillStyle = '#191b30'; g.fillRect(0, 300, VW, 18); g.fillStyle = '#34364e'; g.fillRect(0, 298, VW, 2.5);
      const wg = g.createLinearGradient(0, 318, 0, 378); wg.addColorStop(0, '#111c40'); wg.addColorStop(.5, '#0a1028'); wg.addColorStop(1, '#05081a'); g.fillStyle = wg; g.fillRect(0, 318, VW, 60);
      const off = camx * .7, x0 = Math.floor(off / 84) * 84;
      for (let wx = x0 - 84; wx < off + VW + 84; wx += 84) { // farolas de la otra orilla y su reflejo
        const x = wx - off, h = (Math.abs(wx) * 7 % 3);
        g.fillStyle = '#101218'; g.fillRect(x - 1, 280, 2, 20); g.fillStyle = h ? '#ffd58a' : '#ffe9c0'; g.fillRect(x - 2, 277, 4, 4);
        g.globalAlpha = .28; g.drawImage(Soft.glow.c, x - 16, 263, 32, 32); g.globalAlpha = 1;
        for (let k = 0; k < 8; k++) { const ww = (9 - k) * (1 + .5 * Math.sin(t * 2.2 + k * 1.7 + wx)); g.fillStyle = `rgba(255,205,125,${.42 * (1 - k / 9)})`; g.fillRect(x - ww / 2 + Math.sin(t * 1.6 + k + wx) * 2.5, 321 + k * 6.4, ww, 2); }
      }
      g.fillStyle = 'rgba(160,180,255,.16)';
      for (let k = 0; k < 46; k++) { const x = ((k * 97.3 - camx * .85 + Math.sin(t * .7 + k) * 8) % (VW + 60) + VW + 60) % (VW + 60) - 30; g.fillRect(x, 322 + (k * 37) % 52, 10 + (k * 13) % 18, 1); }
      const bx = ((t * 34 - camx * .8 + 500) % (VW + 900) + VW + 900) % (VW + 900) - 450; // barco de paseo
      g.fillStyle = '#0c0e16'; g.beginPath(); g.moveTo(bx - 96, 346); g.lineTo(bx + 84, 346); g.lineTo(bx + 100, 336); g.lineTo(bx - 100, 336); g.closePath(); g.fill();
      g.fillStyle = '#1d2334'; g.fillRect(bx - 80, 324, 150, 12); g.fillStyle = '#ffd98a'; for (let k = 0; k < 13; k++) g.fillRect(bx - 76 + k * 11.2, 327, 7, 6);
      g.globalAlpha = .35; g.drawImage(Soft.glow.c, bx - 110, 300, 220, 60); g.globalAlpha = 1;
      for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(255,215,140,${.22 - k * .04})`; g.fillRect(bx - 78 + Math.sin(t * 2 + k) * 4, 349 + k * 5, 150 - k * 16, 2); }
    } else if (id === 'washington') { // helicóptero con foco
      const P = 26, tt = t % P, hx = -160 + tt * (VW + 320) / 15, hy = 74 + Math.sin(t * .9) * 12;
      if (tt < 15) {
        heli = clamp(1 - Math.abs(hx - VW / 2) / (VW * .7), 0, 1);
        const sw = Math.sin(t * 1.3) * 130, gx = hx + 60 + sw;
        g.save(); g.globalCompositeOperation = 'lighter'; const lg = g.createLinearGradient(0, hy, 0, 430); lg.addColorStop(0, 'rgba(255,245,220,.34)'); lg.addColorStop(1, 'rgba(255,245,220,.03)'); g.fillStyle = lg;
        g.beginPath(); g.moveTo(hx - 3, hy + 10); g.lineTo(hx + 3, hy + 10); g.lineTo(gx + 70, 430); g.lineTo(gx - 70, 430); g.closePath(); g.fill(); g.restore();
        g.fillStyle = '#0c0a10'; g.beginPath(); g.ellipse(hx, hy, 24, 9.5, 0, 0, TAU); g.fill(); g.fillRect(hx - 62, hy - 3, 42, 4.4); g.fillRect(hx - 66, hy - 12, 4, 14); g.fillRect(hx - 2, hy - 15, 4, 8); g.fillRect(hx - 16, hy + 11, 34, 2);
        g.strokeStyle = 'rgba(12,10,16,.55)'; g.lineWidth = 2; const rl = 46 * Math.abs(Math.cos(t * 40)) + 6; g.beginPath(); g.moveTo(hx - rl, hy - 16); g.lineTo(hx + rl, hy - 16); g.stroke();
        if (Math.floor(t * 2.5) % 2) { g.fillStyle = '#ff2a1a'; g.fillRect(hx - 67, hy - 14, 4, 4); g.globalAlpha = .6; g.drawImage(Soft.glow.c, hx - 79, hy - 26, 28, 28); g.globalAlpha = 1; }
      }
    }
    if (this.train) { // tren sobre el viaducto o la vía elevada
      const lon = id === 'londres', kind = lon ? 'viaduct' : 'rail', P = lon ? 19 : 13, sp = lon ? 560 : 760, tt = t % P, S = this.train, y = lon ? 90 : 84;
      const x = lon ? VW + 80 - tt * sp : -S.w - 80 + tt * sp;
      if (x < VW + 40 && x + S.w > -40) {
        g.save();
        if (this.clip(g, W, camx, kind, 0, lon ? 136 : 130)) { g.clip(); g.drawImage(S.c, x, y, S.w, S.h); train = clamp(1 - Math.abs(x + S.w / 2 - VW / 2) / (VW * .5 + S.w / 2), 0, 1); }
        g.restore();
      }
    }
    Snd.layer('train', train); Snd.layer('heli', heli);
  }
};
