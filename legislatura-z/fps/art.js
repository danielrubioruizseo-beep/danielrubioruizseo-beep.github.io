'use strict';
/* LEGISLATURA Z 3D · arte pintado por código: zombis vistos de frente, jefes, objetos y partículas.
   Todo se dibuja en capas de SPRR×SPRR; ART.F guarda dónde quedó cada fotograma. */

const ART = (() => {
  const L = SPRR;
  let layers = [], F = {}, packs = {};
  function reset() { layers = []; F = {}; packs = {}; }
  function layer() { const c = cv(L, L); layers.push(c); return c; }
  function full(name, draw) { const c = layer(), g = c.getContext('2d'); draw(g); F[name] = { l: layers.length - 1, u0: 0, v0: 0, u1: 1, v1: 1 }; }
  function cell(name, n, draw) { // n×n celdas por capa; se pinta en un cuadrado de lado s
    let p = packs[n]; if (!p || p.k >= n * n) p = packs[n] = { c: layer(), l: layers.length - 1, k: 0 };
    const cs = L / n, i = p.k % n, j = (p.k / n) | 0, g = p.c.getContext('2d'), pad = 4, s = cs - pad * 2; p.k++;
    g.save(); g.beginPath(); g.rect(i * cs + pad, j * cs + pad, s, s); g.clip(); g.translate(i * cs + pad, j * cs + pad); draw(g, s); g.restore();
    F[name] = { l: p.l, u0: (i * cs + pad) / L, v0: (j * cs + pad) / L, u1: (i * cs + pad + s) / L, v1: (j * cs + pad + s) / L };
  }
  function tall(name, draw) { // tres columnas de 120×384 por capa
    let p = packs.tall; if (!p || p.k >= 3) p = packs.tall = { c: layer(), l: layers.length - 1, k: 0 };
    const i = p.k++, g = p.c.getContext('2d'), pad = 4, w = L / 3 - pad * 2;
    g.save(); g.beginPath(); g.rect(i * L / 3 + pad, 0, w, L); g.clip(); g.translate(i * L / 3 + pad, 0); draw(g, w, L); g.restore();
    F[name] = { l: p.l, u0: (i * L / 3 + pad) / L, v0: 0, u1: (i * L / 3 + pad + w) / L, v1: 1 };
  }

  /* ---------- piezas ---------- */
  const limb = (g, pts, w, col, hi = .16) => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const path = () => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); };
    path(); g.strokeStyle = shade(col, -.6); g.lineWidth = w + 3.5; g.stroke();
    path(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
    g.save(); g.translate(-w * .17, -w * .08); path(); g.strokeStyle = `rgba(255,255,255,${hi})`; g.lineWidth = w * .3; g.stroke(); g.restore();
    g.save(); g.translate(w * .2, w * .1); path(); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = w * .3; g.stroke(); g.restore();
  };
  const hand = (g, x, y, r, skin, ang, open = 1) => { // garra: palma, cuatro dedos y pulgar
    g.save(); g.translate(x, y); g.rotate(ang); g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = -PI / 2 + (i - 1.5) * .4 * open, bx = Math.cos(a) * r * .5, by = Math.sin(a) * r * .5, fx = Math.cos(a) * r * 1.55, fy = Math.sin(a) * r * 1.55;
      g.strokeStyle = shade(skin, -.6); g.lineWidth = r * .42 + 2.5; g.beginPath(); g.moveTo(bx, by); g.lineTo(fx, fy); g.stroke();
      g.strokeStyle = shade(skin, .05); g.lineWidth = r * .42; g.stroke();
      g.fillStyle = '#231c12'; g.beginPath(); g.arc(fx, fy, r * .17, 0, TAU); g.fill();
    }
    g.strokeStyle = shade(skin, -.6); g.lineWidth = r * .46 + 2.5; g.beginPath(); g.moveTo(r * .5, r * .1); g.lineTo(r * 1.2, -r * .45); g.stroke(); g.strokeStyle = skin; g.lineWidth = r * .46; g.stroke();
    g.fillStyle = rgrad(g, -r * .3, -r * .3, 1, r * 1.25, [[0, shade(skin, .22)], [1, shade(skin, -.4)]]); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.strokeStyle = shade(skin, -.6); g.lineWidth = 1.5; g.stroke();
    g.restore();
  };
  const stains = (g, r, n, x0, y0, x1, y1, col = '#6e0a0c') => { g.save(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < n; i++) { const x = r.r(x0, x1), y = r.r(y0, y1), R = r.r(5, 17); g.fillStyle = rgrad(g, x, y, 0, R, [[0, rgba(col, .85)], [.6, rgba(col, .55)], [1, rgba(col, 0)]]); g.fillRect(x - R, y - R, R * 2, R * 2); if (r.c(.5)) { g.fillStyle = rgba(col, .7); g.fillRect(x - 1.5, y, 3, r.r(8, 30)); } } g.restore(); };

  /* posturas de los brazos: [codo x, codo y, mano x, mano y, radio de la mano, giro] para el lado derecho de la figura */
  const ARMS = {
    down: [62, -204, 60, -150, 13, PI], reach: [60, -216, 36, -214, 18, -.25], reach2: [62, -226, 40, -236, 19, -.1], up: [80, -292, 66, -352, 17, .25],
    strike: [72, -222, 44, -176, 27, -.15], out: [90, -244, 122, -232, 15, 1.2], hold: [64, -208, 60, -178, 14, 0], back: [84, -288, 90, -322, 15, .5], fwd: [64, -230, 34, -232, 20, -.2]
  };

  const ITEM = {
    megaphone(g) { g.fillStyle = hgrad(g, -30, 30, [[0, '#e9e4d8'], [1, '#9a958a']]); poly(g, [-8, 6, 8, 6, 30, -44, -30, -44]); g.fill(); g.fillStyle = '#b3191f'; g.beginPath(); g.ellipse(0, -44, 30, 11, 0, 0, TAU); g.fill(); g.fillStyle = '#1a0a0a'; g.beginPath(); g.ellipse(0, -44, 22, 7, 0, 0, TAU); g.fill(); g.fillStyle = '#2a2622'; g.fillRect(-6, 4, 12, 22); },
    torch(g) { g.strokeStyle = '#4a2f1c'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 28); g.lineTo(0, -46); g.stroke(); g.fillStyle = '#2a1a10'; g.fillRect(-9, -58, 18, 18); g.drawImage(Soft.fire.c, -34, -122, 68, 86); g.drawImage(Soft.fire.c, -22, -104, 44, 60); },
    katana(g) { g.save(); g.rotate(-.22); g.fillStyle = hgrad(g, -4, 4, [[0, '#f4f7fa'], [.5, '#b8c0c8'], [1, '#6a7078']]); g.beginPath(); g.moveTo(-4, -8); g.lineTo(-3, -150); g.quadraticCurveTo(0, -168, 5, -150); g.lineTo(4, -8); g.fill(); g.fillStyle = '#c9a23a'; g.beginPath(); g.ellipse(0, -8, 11, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#1c1c22'; g.fillRect(-4.5, -6, 9, 40); g.strokeStyle = '#b3191f'; g.lineWidth = 2; for (let y = 0; y < 32; y += 8) { g.beginPath(); g.moveTo(-4.5, y); g.lineTo(4.5, y + 6); g.stroke(); } g.restore(); },
    musket(g) { g.save(); g.rotate(.12); g.fillStyle = '#5a3a22'; rr(g, -7, -20, 14, 80, 5); g.fill(); g.fillStyle = hgrad(g, -4, 4, [[0, '#9aa0a6'], [1, '#3c4046']]); g.fillRect(-4, -130, 8, 116); g.fillStyle = '#d8dce0'; poly(g, [-2, -130, 2, -130, 0, -172]); g.fill(); g.restore(); },
    case(g) { g.fillStyle = hgrad(g, -34, 34, [[0, '#3a2a1c'], [.5, '#6b4a2a'], [1, '#2a1c10']]); rr(g, -34, -6, 68, 52, 6); g.fill(); g.strokeStyle = '#c9a23a'; g.lineWidth = 3; g.strokeRect(-10, 12, 20, 10); g.strokeStyle = '#1a120a'; g.lineWidth = 5; g.beginPath(); g.arc(0, -6, 12, PI, 0); g.stroke(); },
    urna(g) { g.fillStyle = 'rgba(190,225,240,.85)'; rr(g, -24, -40, 48, 44, 4); g.fill(); g.strokeStyle = '#e9f4fa'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#1a1a1a'; g.fillRect(-12, -42, 24, 4); g.fillStyle = '#fff'; g.fillRect(-14, -24, 14, 18); g.fillRect(2, -18, 14, 12); },
    star(g) { g.fillStyle = '#c8ccd2'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, R = i % 2 ? 6 : 17; g.lineTo(Math.cos(a) * R, Math.sin(a) * R - 6); } g.fill(); g.fillStyle = '#23262a'; g.beginPath(); g.arc(0, -6, 3, 0, TAU); g.fill(); },
    gavel(g) { g.strokeStyle = '#3a2414'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, -70); g.stroke(); g.fillStyle = hgrad(g, -40, 40, [[0, '#3a2414'], [.5, '#7a5230'], [1, '#2a1a0e']]); rr(g, -40, -104, 80, 44, 8); g.fill(); g.fillStyle = '#c9a23a'; g.fillRect(-40, -88, 80, 6); },
    bag(g) { g.fillStyle = rgrad(g, -8, -22, 4, 44, [[0, '#b89a5a'], [1, '#5a4420']]); g.beginPath(); g.ellipse(0, -14, 30, 32, 0, 0, TAU); g.fill(); g.fillStyle = '#5a4420'; g.fillRect(-10, -52, 20, 10); text2(g, '€', 0, -12, 34, '#2a1c08'); }
  };
  function text2(g, t, x, y, px, col, font = 'Impact, "Arial Narrow", sans-serif') { g.font = `${px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y); }

  /* zombi de frente. D = aspecto, p = postura {step, sway, arms:[izq,der], mouth, tilt, zoom, dip} */
  function foe(g, D, p) {
    const r = RNG(D.seed || 5), bw = D.bw || 1, skin = D.skin || '#8fa07a', sway = p.sway || 0, dip = p.dip || 0, sc = (D.sc || 1) * (p.zoom || 1);
    g.save(); g.translate(192 + sway * 30, 374); g.scale(sc * 1.17, sc);
    const hipY = -150, hw = 34 * bw, shY = -262 + dip, shW = 54 * bw;
    // ---- piernas
    const legc = D.bare ? skin : D.pants || '#2a2c34';
    for (const sd of [-1, 1]) {
      const lift = Math.max(0, sd * (p.step || 0)), x = sd * 21 * bw, fy = -lift * 30, lw = (D.bare ? 36 : 27) * bw * (1 + lift * .14);
      g.fillStyle = hgrad(g, x - lw * .62, x + lw * .62, [[0, shade(legc, -.55)], [.35, shade(legc, lift ? .14 : .02)], [.7, shade(legc, -.18)], [1, shade(legc, -.6)]]);
      poly(g, [x - lw * .64, hipY - 8, x + lw * .64, hipY - 8, x + lw * .46, fy - 12, x - lw * .46, fy - 12]); g.fill();
      if (lift) { g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x, (hipY + fy) / 2 + 16, lw * .5, 8, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(x - 3, (hipY + fy) / 2 - 2, lw * .34, 12, 0, 0, TAU); g.fill(); }
      g.fillStyle = D.bare ? shade(skin, -.2) : D.shoe || '#14100e'; g.beginPath(); g.ellipse(x + sd * 3, fy - 8, lw * .64, 11 + lift * 6, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(x + sd * 3 - 4, fy - 12, lw * .3, 3.5, 0, 0, TAU); g.fill();
    }
    if (D.hakama) { g.fillStyle = hgrad(g, -60, 60, [[0, shade(D.pants, -.5)], [.3, D.pants], [.5, shade(D.pants, -.3)], [.7, D.pants], [1, shade(D.pants, -.55)]]); poly(g, [-hw - 4, hipY - 10, hw + 4, hipY - 10, 62 * bw, -18, -62 * bw, -18]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 12, hipY); g.lineTo(k * 24, -20); g.stroke(); } }
    // ---- tronco
    g.save(); g.rotate(sway * .35 + (p.lean || 0));
    const body = () => { g.beginPath(); g.moveTo(-hw - 3, hipY + 10); g.lineTo(-shW, shY + 16); g.quadraticCurveTo(-shW, shY - 2, -shW + 18, shY - 5); g.lineTo(shW - 18, shY - 5); g.quadraticCurveTo(shW, shY - 2, shW, shY + 16); g.lineTo(hw + 3, hipY + 10); g.closePath(); };
    const jc = D.jacket || '#3a3f4a';
    const T = D.torso || 'suit';
    if (T === 'sumo') {
      g.fillStyle = rgrad(g, -14, -214, 10, 110 * bw, [[0, shade(skin, .2)], [.6, skin], [1, shade(skin, -.5)]]);
      g.beginPath(); g.ellipse(0, -204, 74 * bw, 70, 0, 0, TAU); g.fill(); body(); g.fill();
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(-26 * bw, -236, 24, 10, .2, 0, PI); g.ellipse(26 * bw, -236, 24, 10, -.2, 0, PI); g.fill();
      g.fillStyle = '#3a2a22'; g.beginPath(); g.arc(-28 * bw, -232, 3, 0, TAU); g.arc(28 * bw, -232, 3, 0, TAU); g.arc(0, -176, 3.5, 0, TAU); g.fill();
      g.fillStyle = hgrad(g, -70, 70, [[0, '#14161c'], [.5, '#343a48'], [1, '#101216']]); rr(g, -68 * bw, -160, 136 * bw, 30, 8); g.fill(); g.fillRect(-18, -146, 36, 50);
    } else {
      g.fillStyle = hgrad(g, -shW, shW, [[0, shade(jc, -.55)], [.3, shade(jc, .06)], [.62, shade(jc, -.1)], [1, shade(jc, -.6)]]); body(); g.fill();
      g.save(); body(); g.clip();
      if (T === 'suit' || T === 'office') {
        if (T === 'suit') { g.fillStyle = D.shirt || '#e4dfd2'; poly(g, [-17, shY - 6, 17, shY - 6, 0, shY + 72]); g.fill(); g.fillStyle = shade(jc, -.3); poly(g, [-17, shY - 6, -32, shY + 4, -6, shY + 60, 0, shY + 72]); g.fill(); poly(g, [17, shY - 6, 32, shY + 4, 6, shY + 60, 0, shY + 72]); g.fill(); g.fillStyle = 'rgba(255,255,255,.1)'; poly(g, [-17, shY - 6, -32, shY + 4, -28, shY + 12]); g.fill(); g.fillStyle = '#16120e'; for (const by of [shY + 84, shY + 104]) { g.beginPath(); g.arc(1, by, 3, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, shY + 72); g.lineTo(2, hipY + 10); g.stroke(); if (D.pocket) { g.fillStyle = D.pocket; poly(g, [22, shY + 44, 38, shY + 42, 36, shY + 50, 24, shY + 52]); g.fill(); } }
        else { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(-2, shY, 4, 120); for (let by = shY + 20; by < hipY; by += 22) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(0, by, 2.4, 0, TAU); g.fill(); } g.strokeStyle = '#2a4a8a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-14, shY - 4); g.lineTo(0, shY + 62); g.lineTo(14, shY - 4); g.stroke(); g.fillStyle = '#f2f2f2'; g.fillRect(-9, shY + 60, 18, 24); g.fillStyle = '#2a4a8a'; g.fillRect(-9, shY + 60, 18, 7); }
        if (D.tie) { g.fillStyle = D.tie; poly(g, [-6, shY - 2, 6, shY - 2, 4, shY + 9, -4, shY + 9]); g.fill(); poly(g, [-4, shY + 9, 4, shY + 9, 8 + (T === 'office' ? 6 : 0), shY + 56, 1, shY + 68, -6, shY + 56]); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; poly(g, [0, shY + 9, 4, shY + 9, 8, shY + 56, 1, shY + 68]); g.fill(); }
      } else if (T === 'coat') { // casaca con correajes cruzados
        g.fillStyle = '#efe9da'; poly(g, [-shW, shY + 6, -shW + 16, shY - 4, hw - 2, hipY + 4, hw - 20, hipY + 10]); g.fill(); poly(g, [shW, shY + 6, shW - 16, shY - 4, -hw + 2, hipY + 4, -hw + 20, hipY + 10]); g.fill();
        g.fillStyle = '#c9a23a'; g.beginPath(); g.ellipse(0, -206, 9, 11, 0, 0, TAU); g.fill(); g.fillStyle = D.trim || '#1f2f6a'; g.fillRect(-16, shY - 6, 32, 12); g.fillStyle = '#c9a23a'; for (const sd of [-1, 1]) { g.fillRect(sd * shW - (sd > 0 ? 20 : 0), shY - 6, 20, 8); }
        g.fillStyle = '#efe9da'; g.fillRect(-hw - 4, hipY - 6, hw * 2 + 8, 12);
      } else if (T === 'robe') { // toga con cuello de armiño
        g.fillStyle = '#efe9da'; poly(g, [-shW, shY - 6, shW, shY - 6, shW - 8, shY + 30, 0, shY + 54, -shW + 8, shY + 30]); g.fill(); g.fillStyle = '#16120e'; for (let k = 0; k < 14; k++) { g.fillRect(r.r(-shW + 8, shW - 10), shY + r.r(-2, 30), 3, 6); }
        g.fillStyle = '#c9a23a'; g.fillRect(-3, shY + 54, 6, 70); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { if (!k) continue; g.beginPath(); g.moveTo(k * 14, shY + 46); g.lineTo(k * 18, hipY + 10); g.stroke(); }
      } else if (T === 'beef') { // guardián de la torre
        g.strokeStyle = '#c9a23a'; g.lineWidth = 5; g.strokeRect(-shW + 10, shY + 2, shW * 2 - 20, 108); g.fillStyle = '#c9a23a'; g.beginPath(); g.arc(0, -214, 17, 0, TAU); g.fill(); g.fillStyle = '#7c1418'; g.beginPath(); g.arc(0, -214, 10, 0, TAU); g.fill(); g.fillStyle = '#16120e'; g.fillRect(-hw - 4, hipY - 8, hw * 2 + 8, 12); g.fillStyle = '#f4f0e6'; g.beginPath(); g.ellipse(0, shY - 2, 26, 9, 0, 0, TAU); g.fill();
      } else if (T === 'gi') { // kimono cruzado
        g.fillStyle = shade(jc, .25); poly(g, [-20, shY - 6, -6, shY - 6, 22, shY + 80, 8, shY + 86]); g.fill(); poly(g, [20, shY - 6, 6, shY - 6, -4, shY + 30, 6, shY + 44]); g.fill();
        g.fillStyle = D.shirt || '#d8d2c4'; poly(g, [-6, shY - 6, 6, shY - 6, 2, shY + 26]); g.fill(); g.fillStyle = D.obi || '#1a1a20'; g.fillRect(-hw - 6, hipY - 22, hw * 2 + 12, 22);
      } else if (T === 'ninja') {
        g.strokeStyle = '#3a3f4a'; g.lineWidth = 6; g.beginPath(); g.moveTo(-shW + 6, shY); g.lineTo(hw, hipY); g.moveTo(shW - 6, shY); g.lineTo(-hw, hipY); g.stroke(); g.fillStyle = '#7c1418'; g.fillRect(-hw - 4, hipY - 14, hw * 2 + 8, 12);
      } else if (T === 'guard') { // guerrera con botonadura
        g.fillStyle = '#c9a23a'; for (let by = shY + 14; by < hipY - 6; by += 20) for (const bx of [-12, 12]) { g.beginPath(); g.arc(bx, by, 3.4, 0, TAU); g.fill(); } g.fillStyle = D.trim || '#b3191f'; g.fillRect(-16, shY - 6, 32, 12); g.fillRect(-hw - 4, hipY - 10, hw * 2 + 8, 10); for (const sd of [-1, 1]) { g.fillStyle = '#c9a23a'; g.fillRect(sd * shW - (sd > 0 ? 22 : 0), shY - 7, 22, 9); }
      }
      if (D.sash) { const n = D.sash.length; D.sash.forEach((c, i) => { g.fillStyle = c; poly(g, [-shW - 4, shY - 2 + i * 26 / n * 1.4, -shW - 4, shY - 2 + (i + 1) * 26 / n * 1.4, hw + 6, hipY - 22 + (i + 1) * 26 / n * 1.4, hw + 6, hipY - 22 + i * 26 / n * 1.4]); g.fill(); }); g.fillStyle = 'rgba(0,0,0,.2)'; poly(g, [-shW - 4, shY + 28, -shW - 4, shY + 36, hw + 6, hipY + 16, hw + 6, hipY + 8]); g.fill(); }
      g.fillStyle = vgrad(g, shY, hipY + 10, [[0, 'rgba(255,255,255,.07)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']]); g.fillRect(-90, shY - 10, 180, 140);
      g.restore();
    }
    // cuello
    g.fillStyle = hgrad(g, -12, 12, [[0, shade(skin, -.5)], [.5, shade(skin, -.1)], [1, shade(skin, -.55)]]); g.fillRect(-11 * Math.min(1.3, bw), shY - 22, 22 * Math.min(1.3, bw), 22);
    if (T !== 'sumo' && T !== 'ninja') { g.fillStyle = T === 'suit' || T === 'office' ? D.shirt || '#e4dfd2' : shade(jc, .2); poly(g, [-17, shY - 8, -6, shY - 12, -3, shY + 4]); g.fill(); poly(g, [17, shY - 8, 6, shY - 12, 3, shY + 4]); g.fill(); }
    stains(g, r, D.blood === undefined ? 5 : D.blood, -shW + 6, shY + 10, shW - 6, hipY - 6);
    // ---- brazos y cabeza
    const armc = T === 'sumo' ? skin : T === 'office' ? jc : jc;
    const arm = (sd, name) => {
      const A = ARMS[name] || ARMS.down, sx = sd * (shW - 8), sy = shY + 10, ex = sd * A[0] * (.8 + bw * .2), ey = A[1] + dip * .5, hx = sd * A[2] * (.8 + bw * .2), hy = A[3] + dip * .3, aw = (T === 'sumo' ? 30 : 23) * (.75 + bw * .25);
      limb(g, [sx, sy, ex, ey, hx + (ex - hx) * .18, hy + (ey - hy) * .18], aw, armc);
      if (T !== 'sumo') { g.fillStyle = T === 'office' ? '#f2f2f2' : D.cuff || '#e4dfd2'; g.beginPath(); g.arc(hx + (ex - hx) * .2, hy + (ey - hy) * .2, aw * .5, 0, TAU); g.fill(); }
      if (D.item && sd === 1 && ITEM[D.item] && !(p.noitem)) { g.save(); g.translate(hx, hy); g.rotate(name === 'back' ? .5 : name === 'fwd' || name === 'strike' ? -.15 : 0); const k = name === 'fwd' || name === 'strike' ? 1.25 : 1; g.scale(k, k); ITEM[D.item](g); g.restore(); }
      hand(g, hx, hy, A[4] * (.85 + bw * .15), skin, sd * A[5], name === 'up' || name === 'strike' || name === 'reach2' ? 1.2 : .9);
    };
    const arms = p.arms || ['reach', 'reach2'];
    const headFirst = arms[0] === 'up' || arms[1] === 'up' || arms[1] === 'back';
    const head = () => {
      g.save(); g.translate(sway * 7 + (p.hx || 0), -299 + dip); g.rotate(p.tilt || 0); const hs = (D.hs || 1) * 1.14; g.scale(hs / 1.06, hs);
      if (D.hat === 'wig') { g.fillStyle = rgrad(g, -6, -10, 6, 64, [[0, '#f6f2e6'], [1, '#a8a294']]); g.beginPath(); g.moveTo(-30, -18); g.bezierCurveTo(-40, -52, 40, -52, 30, -18); g.lineTo(40, 44); g.quadraticCurveTo(30, 54, 22, 40); g.lineTo(-22, 40); g.quadraticCurveTo(-30, 54, -40, 44); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2; for (const sd of [-1, 1]) for (let y = -6; y < 44; y += 11) { g.beginPath(); g.arc(sd * 32, y, 6, 0, TAU); g.stroke(); } }
      if (D.hair === 'long') { g.fillStyle = D.hairc || '#2a2420'; g.beginPath(); g.moveTo(-29, -14); g.bezierCurveTo(-34, -46, 34, -46, 29, -14); g.lineTo(34, 30); g.lineTo(-34, 30); g.fill(); }
      // orejas
      g.fillStyle = shade(skin, -.25); g.beginPath(); g.ellipse(-27, -2, 5, 9, 0, 0, TAU); g.ellipse(27, -2, 5, 9, 0, 0, TAU); g.fill();
      // cráneo
      g.fillStyle = rgrad(g, -9, -12, 4, 48, [[0, shade(skin, .26)], [.55, skin], [1, shade(skin, -.5)]]);
      g.beginPath(); g.moveTo(-26, -8); g.bezierCurveTo(-29, -42, 29, -42, 26, -8); g.bezierCurveTo(26, 14, 15, 33, 0, 35); g.bezierCurveTo(-15, 33, -26, 14, -26, -8); g.closePath(); g.fill(); g.strokeStyle = shade(skin, -.65); g.lineWidth = 1.5; g.stroke();
      // pómulos hundidos
      g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(-17, 10, 6, 11, .3, 0, TAU); g.ellipse(17, 10, 6, 11, -.3, 0, TAU); g.fill();
      if (D.hat === 'hood') { g.fillStyle = rgrad(g, -8, -12, 6, 50, [[0, shade(jc, .25)], [1, shade(jc, -.45)]]); g.beginPath(); g.moveTo(-28, -8); g.bezierCurveTo(-32, -46, 32, -46, 28, -8); g.bezierCurveTo(28, 18, 16, 38, 0, 40); g.bezierCurveTo(-16, 38, -28, 18, -28, -8); g.fill(); g.fillStyle = shade(skin, -.2); rr(g, -22, -14, 44, 15, 6); g.fill(); }
      // ojos
      if (D.shades) { g.fillStyle = '#08080a'; rr(g, -24, -13, 21, 13, 4); g.fill(); rr(g, 3, -13, 21, 13, 4); g.fill(); g.fillRect(-4, -11, 8, 3); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-21, -11, 8, 2.5); g.fillRect(6, -11, 8, 2.5); }
      else { const ec = D.eye || '#ffe36a'; for (const sd of [-1, 1]) { g.fillStyle = '#120e08'; g.beginPath(); g.ellipse(sd * 11, -6, 8.5, 6.5, sd * .12, 0, TAU); g.fill(); g.fillStyle = ec; g.beginPath(); g.arc(sd * 11, -6 + (p.look || 0), 2.8, 0, TAU); g.fill(); glow(g, sd * 11, -6, 11, ec, .55); } }
      if (D.hat !== 'hood') {
        g.strokeStyle = shade(skin, -.7); g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-20, -17); g.lineTo(-5, -12); g.moveTo(20, -17); g.lineTo(5, -12); g.stroke();
        g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(-3, 6, 2, 0, TAU); g.arc(3, 6, 2, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-1, -6); g.lineTo(-3, 4); g.stroke();
        // boca
        const m = p.mouth === undefined ? .4 : p.mouth, mh = 3 + m * 10;
        g.fillStyle = '#2a0606'; g.beginPath(); g.ellipse(0, 19, 12 + m * 3, mh, 0, 0, TAU); g.fill();
        g.fillStyle = '#e4dcc4'; for (let i = -2; i <= 2; i++) { if (D.gap && i === 1) continue; g.fillRect(i * 4.6 - 2, 19 - mh + 1, 3.6, Math.min(5, mh)); if (m > .3 && i !== 0) g.fillRect(i * 4.4 - 2, 19 + mh - 5, 3.4, 4); }
        g.fillStyle = 'rgba(120,10,12,.8)'; g.fillRect(5, 19 + mh - 2, 3, 6 + m * 10); g.fillRect(-8, 19 + mh - 2, 2.5, 4 + m * 5);
        if (D.beard) { g.fillStyle = D.beard; g.beginPath(); g.moveTo(-22, 14); g.quadraticCurveTo(0, 60, 22, 14); g.quadraticCurveTo(14, 34, 12 + m * 3, 19 + mh); g.quadraticCurveTo(0, 19 + mh + 6, -12 - m * 3, 19 + mh); g.quadraticCurveTo(-14, 34, -22, 14); g.fill(); }
        if (D.stache) { g.fillStyle = D.stache; g.beginPath(); g.moveTo(0, 9); g.quadraticCurveTo(-12, 6, -20, 14); g.quadraticCurveTo(-10, 14, 0, 12); g.quadraticCurveTo(10, 14, 20, 14); g.quadraticCurveTo(12, 6, 0, 9); g.fill(); }
        if (D.wound !== false) { g.fillStyle = '#6e0a0c'; g.beginPath(); g.ellipse(r.r(-14, 14), r.r(-30, -22), 7, 3.5, r.r(-.6, .6), 0, TAU); g.fill(); g.fillStyle = 'rgba(110,10,12,.7)'; g.fillRect(r.r(-16, 12), -24, 2.5, r.r(10, 22)); }
      }
      // pelo y sombreros
      const hc = D.hairc || '#2a2420';
      if (D.hair === 'side') { g.fillStyle = hc; g.beginPath(); g.moveTo(-27, -12); g.bezierCurveTo(-30, -46, 30, -46, 27, -12); g.bezierCurveTo(22, -26, 8, -32, -8, -30); g.bezierCurveTo(-16, -28, -24, -22, -27, -12); g.fill(); }
      else if (D.hair === 'bald') { g.fillStyle = hc; g.beginPath(); g.ellipse(-26, -12, 5, 10, 0, 0, TAU); g.ellipse(26, -12, 5, 10, 0, 0, TAU); g.fill(); }
      else if (D.hair === 'bun') { g.fillStyle = hc; g.beginPath(); g.moveTo(-27, -12); g.bezierCurveTo(-30, -44, 30, -44, 27, -12); g.bezierCurveTo(18, -30, -18, -30, -27, -12); g.fill(); g.beginPath(); g.ellipse(0, -44, 8, 10, 0, 0, TAU); g.fill(); }
      else if (D.hair === 'long') { g.fillStyle = hc; g.beginPath(); g.moveTo(-28, -8); g.bezierCurveTo(-30, -46, 30, -46, 28, -8); g.bezierCurveTo(20, -28, -4, -30, -28, -8); g.fill(); }
      const H = D.hat;
      if (H === 'bowler' || H === 'top') { const th = H === 'top' ? 52 : 26; g.fillStyle = hgrad(g, -28, 28, [[0, '#08080a'], [.4, '#2c2c32'], [1, '#050506']]); if (H === 'top') g.fillRect(-23, -30 - th, 46, th); else { g.beginPath(); g.ellipse(0, -30, 25, th, 0, PI, 0); g.fill(); } g.beginPath(); g.ellipse(0, -29, 38, 7, 0, 0, TAU); g.fill(); g.fillStyle = D.band || '#5a1418'; g.fillRect(-23, -40, 46, 8); }
      else if (H === 'shako') { g.fillStyle = hgrad(g, -24, 24, [[0, '#0a0a0c'], [.4, '#2c2c32'], [1, '#060608']]); poly(g, [-25, -26, 25, -26, 22, -82, -22, -82]); g.fill(); g.fillStyle = '#c9a23a'; g.beginPath(); g.arc(0, -52, 10, 0, TAU); g.fill(); g.fillRect(-25, -32, 50, 5); g.fillStyle = '#0a0a0c'; g.beginPath(); g.ellipse(0, -26, 30, 6, 0, 0, PI); g.fill(); g.fillStyle = D.plume || '#e9e4d8'; g.beginPath(); g.ellipse(0, -96, 7, 16, 0, 0, TAU); g.fill(); }
      else if (H === 'kepi') { g.fillStyle = hgrad(g, -24, 24, [[0, shade(D.hatc || '#1f2f6a', -.5)], [.4, D.hatc || '#1f2f6a'], [1, shade(D.hatc || '#1f2f6a', -.6)]]); poly(g, [-26, -24, 26, -24, 22, -56, -22, -56]); g.fill(); g.beginPath(); g.ellipse(0, -56, 22, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#c9a23a'; g.fillRect(-26, -32, 52, 5); g.fillStyle = '#0a0a0c'; g.beginPath(); g.ellipse(0, -24, 30, 7, 0, 0, PI); g.fill(); }
      else if (H === 'beret') { g.fillStyle = rgrad(g, -10, -42, 4, 44, [[0, shade(D.hatc || '#1a1a20', .3)], [1, shade(D.hatc || '#1a1a20', -.3)]]); g.beginPath(); g.ellipse(-6, -34, 36, 14, -.12, 0, TAU); g.fill(); g.fillRect(-2, -50, 3, 6); }
      else if (H === 'beefeater') { g.fillStyle = '#0c0c0e'; g.beginPath(); g.ellipse(0, -38, 30, 15, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, -27, 42, 7, 0, 0, TAU); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = ['#b3191f', '#f4f0e6', '#1f2f6a'][i % 3]; g.fillRect(-27 + i * 6, -33, 6, 5); } }
      else if (H === 'capotain') { g.fillStyle = hgrad(g, -24, 24, [[0, '#08080a'], [.4, '#26262c'], [1, '#050506']]); poly(g, [-24, -28, 24, -28, 14, -84, -14, -84]); g.fill(); g.beginPath(); g.ellipse(0, -28, 44, 8, 0, 0, TAU); g.fill(); g.fillStyle = '#c9a23a'; g.fillRect(-9, -42, 18, 12); g.fillStyle = '#0a0a0c'; g.fillRect(-5, -39, 10, 6); }
      else if (H === 'kasa') { g.fillStyle = hgrad(g, -52, 52, [[0, '#7a6030'], [.45, '#d8b870'], [1, '#6a5028']]); poly(g, [-54, -16, 54, -16, 0, -62]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.5; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(0, -62); g.lineTo(k * 13, -16); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, -15, 50, 5, 0, 0, TAU); g.fill(); }
      else if (H === 'helmet') { g.fillStyle = rgrad(g, -10, -30, 4, 44, [[0, '#f2e6b0'], [.5, '#c9a23a'], [1, '#6a5018']]); g.beginPath(); g.ellipse(0, -22, 30, 26, 0, PI, 0); g.fill(); g.fillRect(-30, -24, 60, 6); g.fillStyle = '#16120e'; g.fillRect(-3, -52, 6, 10); g.fillStyle = D.plume || '#b3191f'; g.beginPath(); g.moveTo(0, -52); g.bezierCurveTo(-30, -84, 30, -100, 34, -40); g.bezierCurveTo(26, -70, 6, -70, 0, -52); g.fill(); }
      else if (H === 'crown') { g.fillStyle = hgrad(g, -26, 26, [[0, '#8a6a1c'], [.5, '#f7df8a'], [1, '#7a5a14']]); poly(g, [-26, -26, -30, -58, -14, -42, 0, -64, 14, -42, 30, -58, 26, -26]); g.fill(); g.fillStyle = '#b3191f'; g.beginPath(); g.arc(0, -36, 4, 0, TAU); g.fill(); }
      g.restore();
    };
    if (headFirst) head();
    arm(-1, arms[0]); arm(1, arms[1]);
    if (!headFirst) head();
    g.restore();
    g.restore();
    g.save(); g.globalAlpha = .5; g.globalCompositeOperation = 'source-atop'; g.fillStyle = NOISE_PAT; g.fillRect(0, 0, L, L); g.restore();
    // luz de contorno para despegarlo del fondo
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = hgrad(g, 60, 324, [[0, 'rgba(255,220,170,.16)'], [.25, 'rgba(0,0,0,0)'], [.8, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.28)']]); g.fillRect(0, 0, L, L); g.restore();
  }

  /* fotogramas de un tipo: a,b = paso; w = prepara; s = golpea o lanza; h = dolor */
  const POSES = {
    melee: { a: { step: 1, sway: .08, arms: ['reach', 'reach2'], mouth: .35 }, b: { step: -1, sway: -.08, arms: ['reach2', 'reach'], mouth: .55, dip: 3 }, w: { arms: ['up', 'up'], mouth: 1, tilt: -.06, dip: -4 }, s: { arms: ['strike', 'strike'], mouth: 1, zoom: 1.07, dip: 10, lean: .02 }, h: { arms: ['out', 'out'], mouth: .9, tilt: .32, sway: -.2, dip: 6, look: -2 } },
    armed: { a: { step: 1, sway: .07, arms: ['reach', 'hold'], mouth: .3 }, b: { step: -1, sway: -.07, arms: ['down', 'hold'], mouth: .45, dip: 3 }, w: { arms: ['reach', 'back'], mouth: .9, tilt: -.05 }, s: { arms: ['down', 'fwd'], mouth: 1, zoom: 1.05, dip: 8, noitem: true }, h: { arms: ['out', 'out'], mouth: .9, tilt: .32, sway: -.2, dip: 6 } },
    blade: { a: { step: 1, sway: .07, arms: ['down', 'hold'], mouth: .3 }, b: { step: -1, sway: -.07, arms: ['reach', 'hold'], mouth: .4, dip: 3 }, w: { arms: ['up', 'back'], mouth: .8, tilt: -.05 }, s: { arms: ['reach', 'strike'], mouth: 1, zoom: 1.07, dip: 10 }, h: { arms: ['out', 'out'], mouth: .9, tilt: .32, sway: -.2, dip: 6 } }
  };
  function foeSet(name, D) { const P = POSES[D.pose || 'melee']; for (const k of ['a', 'b', 'w', 's', 'h']) full(name + '_' + k, g => foe(g, D, P[k])); }

  /* ---------- jefes no humanos ---------- */
  function heli(g, ph) { // helicóptero presidencial visto de frente
    g.save(); g.translate(192, 210);
    g.strokeStyle = 'rgba(210,220,230,.5)'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -112, ph ? 176 : 120, 9, 0, 0, TAU); g.stroke(); g.fillStyle = 'rgba(200,210,220,.14)'; g.beginPath(); g.ellipse(0, -112, 176, 12, 0, 0, TAU); g.fill();
    g.fillStyle = '#23262c'; g.fillRect(-7, -112, 14, 34);
    g.fillStyle = rgrad(g, -30, -40, 10, 150, [[0, '#f2f4f6'], [.5, '#c4ccd4'], [1, '#5a626c']]); g.beginPath(); g.ellipse(0, -8, 106, 82, 0, 0, TAU); g.fill();
    g.fillStyle = '#1f3a6a'; g.beginPath(); g.ellipse(0, 26, 104, 46, 0, 0, PI); g.fill(); g.fillStyle = '#c9a23a'; g.fillRect(-104, 20, 208, 5);
    g.fillStyle = rgrad(g, -20, -40, 6, 90, [[0, '#9fd0ff'], [.6, '#2a4a7a'], [1, '#0e1a2c']]); g.beginPath(); g.moveTo(-74, -6); g.quadraticCurveTo(-66, -72, 0, -74); g.quadraticCurveTo(66, -72, 74, -6); g.quadraticCurveTo(0, 14, -74, -6); g.fill();
    g.strokeStyle = '#3a424c'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -74); g.lineTo(0, 4); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.3)'; poly(g, [-60, -20, -40, -64, -20, -68, -44, -14]); g.fill();
    // piloto zombi
    g.fillStyle = '#8fa07a'; g.beginPath(); g.ellipse(26, -30, 14, 17, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe36a'; g.beginPath(); g.arc(21, -32, 2.6, 0, TAU); g.arc(31, -32, 2.6, 0, TAU); g.fill();
    for (const sd of [-1, 1]) { g.fillStyle = hgrad(g, sd * 110, sd * 170, [[0, '#4a525c'], [1, '#23262c']]); g.fillRect(sd > 0 ? 100 : -166, 8, 66, 16); g.fillStyle = '#2a2e34'; rr(g, sd * 150 - 20, 18, 40, 34, 8); g.fill(); g.fillStyle = '#0a0a0c'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(sd * 150 - 9 + (k % 2) * 18, 28 + ((k / 2) | 0) * 14, 5, 0, TAU); g.fill(); } }
    g.strokeStyle = '#23262c'; g.lineWidth = 7; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 50, 62); g.lineTo(sd * 66, 100); g.moveTo(sd * 96, 100); g.lineTo(sd * 36, 100); g.stroke(); }
    text2(g, 'AIR FARCE ONE', 0, 44, 20, '#f2f4f6');
    g.restore();
  }
  function mecha(g, P) { // primer ministro mecha: P = {step, arms, open}
    g.save(); g.translate(192, 376);
    const st = P.step || 0, steel = (a, b) => hgrad(g, a, b, [[0, '#23262e'], [.35, '#8a94a4'], [.6, '#5a626e'], [1, '#16181e']]);
    for (const sd of [-1, 1]) { const lift = Math.max(0, sd * st) * 22, x = sd * 54; g.fillStyle = steel(x - 28, x + 28); rr(g, x - 26, -150, 52, 96 - lift, 8); g.fill(); g.fillStyle = '#c4161c'; g.fillRect(x - 26, -110, 52, 8); g.fillStyle = steel(x - 36, x + 36); rr(g, x - 36, -62 - lift, 72, 62, 10); g.fill(); g.fillStyle = '#0c0c10'; g.fillRect(x - 36, -14 - lift, 72, 14); }
    g.fillStyle = steel(-110, 110); g.beginPath(); g.moveTo(-70, -150); g.lineTo(-112, -250); g.quadraticCurveTo(-112, -300, -60, -306); g.lineTo(60, -306); g.quadraticCurveTo(112, -300, 112, -250); g.lineTo(70, -150); g.closePath(); g.fill();
    g.fillStyle = '#c4161c'; g.beginPath(); g.arc(0, -214, 30, 0, TAU); g.fill(); g.fillStyle = '#f4f0e6'; g.beginPath(); g.arc(0, -214, 24, 0, TAU); g.fill(); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(0, -214, 11, 0, TAU); g.fill();
    g.fillStyle = P.open ? '#38e8ff' : '#16181e'; rr(g, -64, -180, 128, 20, 6); g.fill(); if (P.open) glow(g, 0, -170, 90, '#38e8ff', .7);
    for (const sd of [-1, 1]) { const up = P.arms === 'up', ax = sd * 132, ay = up ? -330 : -200; g.fillStyle = steel(ax - 30, ax + 30); g.save(); g.translate(sd * 110, -280); g.rotate(sd * (up ? -2.4 : -.25)); rr(g, -20, 0, 40, 110, 12); g.fill(); g.restore(); g.fillStyle = steel(ax - 34, ax + 34); g.beginPath(); g.arc(ax, ay, 34, 0, TAU); g.fill(); g.fillStyle = '#0a0a0e'; g.beginPath(); g.arc(ax, ay, 19, 0, TAU); g.fill(); if (P.open) { g.fillStyle = '#ff5a3a'; g.beginPath(); g.arc(ax, ay, 11, 0, TAU); g.fill(); glow(g, ax, ay, 44, '#ff8a3a', .8); } g.fillStyle = steel(sd * 100, sd * 150); g.beginPath(); g.arc(sd * 112, -282, 30, 0, TAU); g.fill(); }
    // cabina con el primer ministro
    g.fillStyle = '#16181e'; rr(g, -44, -362, 88, 62, 14); g.fill(); g.fillStyle = rgrad(g, -10, -344, 4, 50, [[0, 'rgba(160,230,255,.5)'], [1, 'rgba(20,60,90,.75)']]); rr(g, -36, -356, 72, 48, 10); g.fill();
    g.fillStyle = '#8fa07a'; g.beginPath(); g.ellipse(0, -330, 17, 20, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe36a'; g.beginPath(); g.arc(-7, -333, 3, 0, TAU); g.arc(7, -333, 3, 0, TAU); g.fill(); g.fillStyle = '#2a0606'; g.beginPath(); g.ellipse(0, -320, 7, P.open ? 6 : 3, 0, 0, TAU); g.fill(); g.fillStyle = '#1a1a20'; g.beginPath(); g.ellipse(0, -348, 17, 7, 0, PI, 0); g.fill();
    g.strokeStyle = '#c4161c'; g.lineWidth = 3; g.beginPath(); g.moveTo(-44, -362); g.lineTo(-58, -384); g.moveTo(44, -362); g.lineTo(58, -384); g.stroke();
    g.restore();
    g.save(); g.globalAlpha = .45; g.globalCompositeOperation = 'source-atop'; g.fillStyle = NOISE_PAT; g.fillRect(0, 0, L, L); g.restore();
  }

  /* ---------- objetos ---------- */
  const PROP = {
    lamp(g, w, h, o) { // farola de hierro
      const x = w / 2; g.fillStyle = hgrad(g, x - 6, x + 6, [[0, '#0a0a0c'], [.4, '#3a3a42'], [1, '#08080a']]); g.fillRect(x - 4, 70, 8, h - 70); rr(g, x - 13, h - 46, 26, 46, 4); g.fill(); g.fillRect(x - 9, 150, 18, 8);
      g.strokeStyle = '#16161a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 26, 76); g.quadraticCurveTo(x, 58, x + 26, 76); g.stroke();
      g.fillStyle = '#16161a'; poly(g, [x - 20, 14, x + 20, 14, x + 8, 2, x - 8, 2]); g.fill(); g.fillStyle = vgrad(g, 14, 68, [[0, '#fff6d0'], [1, o.c || '#ffb85a']]); poly(g, [x - 18, 16, x + 18, 16, x + 11, 66, x - 11, 66]); g.fill(); g.strokeStyle = '#16161a'; g.lineWidth = 3; g.stroke(); g.fillRect(x - 13, 66, 26, 6);
      glow(g, x, 40, 56, o.c || '#ffc878', .9);
    },
    lantern(g, w, h, o) { // poste con farolillo de papel
      const x = w / 2; g.fillStyle = '#1a1210'; g.fillRect(x - 4, 60, 8, h - 60); g.fillRect(x - 30, 60, 60, 6); g.fillRect(x - 12, h - 20, 24, 20);
      for (const sd of [-1, 1]) { const lx = x + sd * 26; g.fillStyle = rgrad(g, lx, 100, 4, 30, [[0, '#fff0c0'], [.6, o.c || '#ff5a4a'], [1, '#8a1a14']]); g.beginPath(); g.ellipse(lx, 100, 19, 30, 0, 0, TAU); g.fill(); g.fillStyle = '#16100c'; g.fillRect(lx - 9, 68, 18, 5); g.fillRect(lx - 9, 127, 18, 5); glow(g, lx, 100, 50, o.c || '#ff6a4a', .7); }
    },
    torchwall(g, w, h, o) { const x = w / 2; g.fillStyle = '#2a1a10'; g.fillRect(x - 5, 150, 10, h - 150); g.fillStyle = '#16100a'; rr(g, x - 13, 136, 26, 22, 4); g.fill(); g.drawImage(Soft.fire.c, x - 44, 40, 88, 116); g.drawImage(Soft.fire.c, x - 26, 76, 52, 76); glow(g, x, 110, 60, '#ffb040', .8); },
    tree(g, w, h, o) { const x = w / 2, r = RNG(o.seed || 3); g.fillStyle = hgrad(g, x - 9, x + 9, [[0, '#1c120a'], [.4, '#4a3420'], [1, '#140c06']]); poly(g, [x - 8, h, x + 8, h, x + 5, 150, x - 5, 150]); g.fill(); for (let i = 0; i < 60; i++) { const a = r() * TAU, d = r() * 52, cx = x + Math.cos(a) * d, cy = 108 + Math.sin(a) * d * 1.6, R = r.r(14, 30); g.fillStyle = shade(o.c || '#35602a', r.r(-.45, .2)); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,220,150,.1)'; g.beginPath(); g.ellipse(x - 14, 70, 30, 40, 0, 0, TAU); g.fill(); },
    cherry(g, w, h, o) { PROP.tree(g, w, h, { c: '#e88aa8', seed: 9 }); },
    flag(g, w, h, o) { const x = 20; g.fillStyle = '#d8d8dc'; g.fillRect(x - 3, 40, 6, h - 40); g.fillStyle = '#c9a23a'; g.beginPath(); g.arc(x, 38, 7, 0, TAU); g.fill(); g.fillStyle = o.c || '#3fbf5a'; g.beginPath(); g.moveTo(x + 3, 50); g.quadraticCurveTo(x + 50, 40, x + 92, 58); g.lineTo(x + 92, 120); g.quadraticCurveTo(x + 50, 104, x + 3, 116); g.fill(); text2(g, '✓', x + 48, 84, 44, '#fff', 'sans-serif'); }
  };
  const ITEMS = {
    heart(g, s) { const c = s / 2; glow(g, c, c, s * .5, '#ff3a4a', .5); g.fillStyle = rgrad(g, c - s * .1, c - s * .12, 2, s * .4, [[0, '#ff8a8a'], [.5, '#e01828'], [1, '#7a0810']]); g.beginPath(); g.moveTo(c, c + s * .3); g.bezierCurveTo(c - s * .46, c, c - s * .3, c - s * .36, c, c - s * .12); g.bezierCurveTo(c + s * .3, c - s * .36, c + s * .46, c, c, c + s * .3); g.fill(); g.strokeStyle = '#4a0408'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(c - s * .14, c - s * .1, s * .06, s * .04, -.6, 0, TAU); g.fill(); },
    ammo(g, s) { const c = s / 2; g.fillStyle = hgrad(g, c - s * .34, c + s * .34, [[0, '#2c3a22'], [.4, '#5a7040'], [1, '#1c2616']]); rr(g, c - s * .34, c - s * .12, s * .68, s * .46, 5); g.fill(); g.fillStyle = '#16200e'; g.fillRect(c - s * .34, c - s * .02, s * .68, 5); g.fillStyle = '#e9c873'; for (let i = 0; i < 5; i++) { rr(g, c - s * .28 + i * s * .115, c - s * .3, s * .08, s * .22, 3); g.fill(); } text2(g, 'MUNICIÓN', c, c + s * .2, s * .12, '#e9e4d8'); },
    key(g, s) { const c = s / 2; glow(g, c, c, s * .5, '#ffe36a', .5); g.save(); g.translate(c, c); g.rotate(-.12); g.fillStyle = '#f4f0e6'; rr(g, -s * .3, -s * .2, s * .6, s * .4, 6); g.fill(); g.strokeStyle = '#8a8272'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#b3191f'; g.fillRect(-s * .3, -s * .2, s * .6, s * .1); g.fillStyle = '#8fa07a'; g.beginPath(); g.arc(-s * .16, s * .04, s * .08, 0, TAU); g.fill(); g.fillStyle = '#555'; g.fillRect(-s * .02, 0, s * .26, 4); g.fillRect(-s * .02, s * .08, s * .2, 4); text2(g, 'ACTA', 0, -s * .15, s * .09, '#fff'); g.restore(); },
    barrel(g, s) { const c = s / 2; g.fillStyle = hgrad(g, c - s * .3, c + s * .3, [[0, '#4a0c0c'], [.35, '#c4281c'], [.6, '#8a1810'], [1, '#2a0606']]); rr(g, c - s * .3, s * .12, s * .6, s * .84, 8); g.fill(); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(c - s * .3, s * .3, s * .6, 4); g.fillRect(c - s * .3, s * .74, s * .6, 4); g.fillStyle = '#f2c21b'; poly(g, [c, s * .38, c + s * .16, s * .66, c - s * .16, s * .66]); g.fill(); text2(g, '!', c, s * .56, s * .2, '#1a1206'); g.fillStyle = '#3a0808'; g.beginPath(); g.ellipse(c, s * .12, s * .3, s * .06, 0, 0, TAU); g.fill(); },
    keg(g, s) { const c = s / 2; g.fillStyle = hgrad(g, c - s * .32, c + s * .32, [[0, '#2a1a0e'], [.35, '#8a5a30'], [.6, '#6a4424'], [1, '#1c1008']]); g.beginPath(); g.moveTo(c - s * .26, s * .14); g.quadraticCurveTo(c - s * .38, s * .55, c - s * .26, s * .96); g.lineTo(c + s * .26, s * .96); g.quadraticCurveTo(c + s * .38, s * .55, c + s * .26, s * .14); g.fill(); g.fillStyle = '#23262a'; g.fillRect(c - s * .31, s * .28, s * .62, 6); g.fillRect(c - s * .31, s * .78, s * .62, 6); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(c + k * s * .1, s * .14); g.lineTo(c + k * s * .12, s * .96); g.stroke(); } text2(g, 'PÓLVORA', c, s * .55, s * .1, '#e9e4d8'); g.strokeStyle = '#d8c8a0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(c, s * .14); g.quadraticCurveTo(c + s * .1, s * .02, c + s * .2, s * .08); g.stroke(); },
    bomb(g, s) { const c = s / 2; for (let i = 0; i < 4; i++) { g.fillStyle = hgrad(g, 0, s, [[0, '#7a1410'], [.5, '#d8362a'], [1, '#5a0c0a']]); rr(g, c - s * .34 + i * s * .17, s * .36, s * .15, s * .52, 5); g.fill(); } g.fillStyle = '#16161a'; g.fillRect(c - s * .36, s * .5, s * .72, s * .1); g.fillStyle = '#23262a'; rr(g, c - s * .16, s * .2, s * .32, s * .2, 4); g.fill(); g.fillStyle = '#ff3a2a'; g.beginPath(); g.arc(c, s * .3, s * .05, 0, TAU); g.fill(); glow(g, c, s * .3, s * .22, '#ff3a2a', .9); g.strokeStyle = '#f2c21b'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(c - s * .1, s * .4); g.quadraticCurveTo(c - s * .3, s * .2, c - s * .2, s * .1); g.stroke(); },
    cannon(g, s) { const c = s / 2; for (const sd of [-1, 1]) { const x = c + sd * s * .3; g.strokeStyle = '#3a2414'; g.lineWidth = 7; g.beginPath(); g.arc(x, s * .72, s * .2, 0, TAU); g.stroke(); g.lineWidth = 3; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(x, s * .72); g.lineTo(x + Math.cos(k * TAU / 8) * s * .2, s * .72 + Math.sin(k * TAU / 8) * s * .2); g.stroke(); } }
      g.fillStyle = '#4a2f1c'; rr(g, c - s * .2, s * .62, s * .4, s * .16, 4); g.fill(); g.fillStyle = rgrad(g, c - s * .05, s * .44, 4, s * .26, [[0, '#8a8f7a'], [.6, '#4a5244'], [1, '#1c2018']]); g.beginPath(); g.arc(c, s * .5, s * .19, 0, TAU); g.fill(); g.fillStyle = '#060606'; g.beginPath(); g.arc(c, s * .5, s * .1, 0, TAU); g.fill(); g.strokeStyle = '#c9a23a'; g.lineWidth = 3; g.beginPath(); g.arc(c, s * .5, s * .15, 0, TAU); g.stroke(); },
    turret(g, s) { const c = s / 2; g.fillStyle = '#23262a'; poly(g, [c - s * .22, s, c + s * .22, s, c + s * .06, s * .5, c - s * .06, s * .5]); g.fill(); g.fillStyle = hgrad(g, c - s * .2, c + s * .2, [[0, '#23262a'], [.4, '#7a828c'], [1, '#16181c']]); rr(g, c - s * .2, s * .3, s * .4, s * .26, 6); g.fill(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; g.fillStyle = '#0a0a0c'; g.beginPath(); g.arc(c + Math.cos(a) * s * .08, s * .43 + Math.sin(a) * s * .08, s * .04, 0, TAU); g.fill(); } glow(g, c, s * .2, s * .3, '#8affa0', .5); text2(g, '▼', c, s * .14, s * .16, '#8affa0', 'sans-serif'); },
    desk(g, s) { const c = s / 2; g.fillStyle = hgrad(g, 0, s, [[0, '#2a1a0e'], [.4, '#7a5230'], [1, '#1c1008']]); rr(g, s * .06, s * .5, s * .88, s * .46, 4); g.fill(); g.fillStyle = '#8a6238'; g.fillRect(s * .02, s * .44, s * .96, s * .1); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(s * .14, s * .62, s * .3, s * .28); g.fillRect(s * .56, s * .62, s * .3, s * .28); g.fillStyle = '#f2f2ea'; g.fillRect(s * .2, s * .36, s * .22, s * .09); g.fillStyle = '#2a4a2a'; rr(g, s * .58, s * .2, s * .2, s * .25, 3); g.fill(); glow(g, s * .68, s * .3, s * .2, '#7dff6a', .4); },
    bench(g, s) { g.fillStyle = '#16161a'; g.fillRect(s * .14, s * .66, s * .06, s * .3); g.fillRect(s * .8, s * .66, s * .06, s * .3); for (let k = 0; k < 3; k++) { g.fillStyle = shade('#6a4424', -k * .1); g.fillRect(s * .08, s * (.44 + k * .09), s * .84, s * .07); } g.fillStyle = '#5a3a1e'; g.fillRect(s * .06, s * .68, s * .88, s * .08); },
    weapon(g, s, wi) { const c = s / 2; glow(g, c, c, s * .5, ['#ffd27a', '#ffd27a', '#ff8a3a', '#ff5a3a', '#38e8ff', '#c08aff'][wi], .5); g.save(); g.translate(c, c); g.rotate(-.3); const st = hgrad(g, -s * .4, s * .4, [[0, '#23262a'], [.5, '#8a929c'], [1, '#2a2e34']]);
      g.fillStyle = '#5a3a22'; rr(g, -s * .4, -s * .02, s * .2, s * .16, 5); g.fill(); g.fillStyle = st;
      if (wi === 1) { for (let k = -1; k <= 1; k++) g.fillRect(-s * .2, k * s * .05 - s * .02, s * .6, s * .035); rr(g, -s * .24, -s * .1, s * .26, s * .2, 5); g.fill(); g.fillStyle = '#c9a23a'; g.fillRect(-s * .16, s * .1, s * .1, s * .14); }
      else if (wi === 2) { rr(g, -s * .24, -s * .07, s * .56, s * .12, 6); g.fill(); g.fillStyle = '#b3191f'; rr(g, -s * .2, s * .06, s * .3, s * .14, 7); g.fill(); g.fillStyle = '#ffb040'; g.beginPath(); g.arc(s * .36, -s * .01, s * .05, 0, TAU); g.fill(); }
      else if (wi === 3) { rr(g, -s * .3, -s * .09, s * .7, s * .15, 7); g.fill(); g.fillStyle = '#b3191f'; poly(g, [s * .4, -s * .09, s * .5, -s * .015, s * .4, s * .06]); g.fill(); }
      else if (wi === 4) { g.fillRect(-s * .24, -s * .09, s * .7, s * .04); g.fillRect(-s * .24, s * .02, s * .7, s * .04); g.fillStyle = '#38e8ff'; for (let k = 0; k < 5; k++) g.fillRect(-s * .16 + k * s * .12, -s * .05, s * .05, s * .07); }
      else if (wi === 5) { rr(g, -s * .24, -s * .07, s * .4, s * .12, 6); g.fill(); g.strokeStyle = '#c08aff'; g.lineWidth = 4; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(s * .2, -s * .01, s * (.08 + k * .07), -1, 1); g.stroke(); } }
      else { g.fillRect(-s * .22, -s * .075, s * .6, s * .05); g.fillRect(-s * .22, -s * .015, s * .6, s * .05); }
      g.restore(); }
  };

  /* partículas y proyectiles comunes */
  function common() {
    const soft = (name, c) => cell(name, 4, (g, s) => g.drawImage(c, 0, 0, s, s));
    soft('glow', Soft.glow.c); soft('fire', Soft.fire.c); soft('smoke', Soft.smoke.c); soft('plasma', Soft.plasma.c); soft('mist', Soft.mist.c); soft('ember', Soft.ember.c);
    cell('shadow', 4, (g, s) => { g.fillStyle = rgrad(g, s / 2, s / 2, 0, s / 2, [[0, 'rgba(0,0,0,.6)'], [.6, 'rgba(0,0,0,.3)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, s, s); });
    cell('drop', 4, (g, s) => { g.fillStyle = rgrad(g, s * .42, s * .4, 1, s * .42, [[0, '#d8242a'], [.6, '#8a0a0e'], [1, 'rgba(90,4,6,0)']]); g.beginPath(); g.arc(s / 2, s / 2, s * .42, 0, TAU); g.fill(); });
    cell('spark', 4, (g, s) => { g.fillStyle = rgrad(g, s / 2, s / 2, 0, s / 2, [[0, '#fff'], [.3, '#ffe9a0'], [1, 'rgba(255,160,40,0)']]); g.fillRect(0, 0, s, s); });
    cell('flash', 4, (g, s) => { g.translate(s / 2, s / 2); g.fillStyle = rgrad(g, 0, 0, 0, s / 2, [[0, '#fff'], [.35, '#ffe08a'], [1, 'rgba(255,120,20,0)']]); g.beginPath(); for (let i = 0; i < 14; i++) { const a = i * TAU / 14, R = i % 2 ? s * .2 : s * .5; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.fill(); });
    for (let i = 0; i < 4; i++) cell('meat' + i, 4, (g, s) => g.drawImage(Meat[i + 1].c, s * .1, s * .1, s * .8, s * .8));
    for (let i = 0; i < 6; i++) cell('splat' + i, 3, (g, s) => g.drawImage(Splats[i].c, 0, 0, s, s));
    cell('paper', 4, (g, s) => { g.translate(s / 2, s / 2); g.rotate(.3); g.fillStyle = '#f2efe4'; g.fillRect(-s * .3, -s * .36, s * .6, s * .72); g.strokeStyle = '#8a8a8a'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-s * .2, -s * .24 + k * s * .11); g.lineTo(s * .2, -s * .24 + k * s * .11); g.stroke(); } g.fillStyle = '#b3191f'; g.beginPath(); g.arc(s * .12, s * .22, s * .08, 0, TAU); g.fill(); });
    cell('bla', 3, (g, s) => { g.fillStyle = '#f4f0e6'; g.strokeStyle = '#16120e'; g.lineWidth = 4; g.beginPath(); g.ellipse(s / 2, s * .44, s * .44, s * .32, 0, 0, TAU); g.fill(); g.stroke(); poly(g, [s * .3, s * .7, s * .22, s * .92, s * .5, s * .74]); g.fill(); g.stroke(); text2(g, 'BLA', s / 2, s * .45, s * .3, '#b3191f'); });
    cell('ball', 4, (g, s) => { g.fillStyle = rgrad(g, s * .4, s * .38, 2, s * .4, [[0, '#9a9a9a'], [1, '#101012']]); g.beginPath(); g.arc(s / 2, s / 2, s * .3, 0, TAU); g.fill(); });
    cell('star', 4, (g, s) => { g.translate(s / 2, s / 2 + 6); g.scale(s / 44, s / 44); ITEM.star(g); });
    cell('coin', 4, (g, s) => { g.fillStyle = rgrad(g, s * .4, s * .38, 2, s * .42, [[0, '#fff0b0'], [.6, '#d8a82a'], [1, '#6a4a0c']]); g.beginPath(); g.arc(s / 2, s / 2, s * .38, 0, TAU); g.fill(); text2(g, '€', s / 2, s / 2 + 2, s * .44, '#6a4a0c'); });
    cell('rocket', 4, (g, s) => { g.translate(s / 2, s / 2); g.fillStyle = rgrad(g, 0, 0, 2, s * .4, [[0, '#f2f2f2'], [.5, '#b3191f'], [1, '#3a0606']]); g.beginPath(); g.arc(0, 0, s * .26, 0, TAU); g.fill(); g.fillStyle = '#23262a'; for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * PI / 2 + .78); g.fillRect(-3, s * .2, 6, s * .2); g.restore(); } });
    cell('bottle', 4, (g, s) => { g.translate(s / 2, s / 2); g.rotate(.6); g.fillStyle = hgrad(g, -s * .14, s * .14, [[0, '#0e2a16'], [.4, '#3a8a4a'], [1, '#0a1c10']]); rr(g, -s * .14, -s * .1, s * .28, s * .5, 6); g.fill(); g.fillRect(-s * .05, -s * .4, s * .1, s * .32); g.fillStyle = '#e9e4d8'; g.fillRect(-s * .12, s * .06, s * .24, s * .16); });
    cell('heart', 3, ITEMS.heart); cell('ammo', 3, ITEMS.ammo); cell('key', 3, ITEMS.key); cell('barrel', 3, ITEMS.barrel);
    for (let i = 1; i < 6; i++) cell('wp' + i, 3, (g, s) => ITEMS.weapon(g, s, i));
    cell('beam', 4, (g, s) => { g.fillStyle = vgrad(g, 0, s, [[0, 'rgba(255,255,255,0)'], [.35, 'rgba(140,240,255,.7)'], [.5, '#fff'], [.65, 'rgba(140,240,255,.7)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, s, s); });
    cell('ring', 3, (g, s) => { g.strokeStyle = rgrad(g, s / 2, s / 2, s * .3, s * .5, [[0, 'rgba(200,140,255,0)'], [.6, 'rgba(230,200,255,.95)'], [1, 'rgba(160,90,255,0)']]); g.lineWidth = s * .14; g.beginPath(); g.arc(s / 2, s / 2, s * .4, 0, TAU); g.stroke(); });
    cell('slash', 3, (g, s) => { g.strokeStyle = hgrad(g, 0, s, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]); g.lineWidth = s * .08; g.lineCap = 'round'; g.beginPath(); g.arc(s / 2, s * 1.1, s * .8, PI * 1.2, PI * 1.8); g.stroke(); });
    cell('mark', 3, (g, s) => { g.strokeStyle = 'rgba(255,60,50,.9)'; g.lineWidth = s * .05; g.setLineDash([s * .12, s * .08]); g.beginPath(); g.arc(s / 2, s / 2, s * .4, 0, TAU); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(255,60,50,.25)'; g.beginPath(); g.arc(s / 2, s / 2, s * .4, 0, TAU); g.fill(); });
  }

  return { reset, full, cell, tall, foeSet, foe, heli, mecha, PROP, ITEMS, ITEM, POSES, common, text2, get layers() { return layers; }, get F() { return F; } };
})();
