'use strict';
/* LEGISLATURA Z 3D · texturas del mundo y cielos, pintados por código.
   Cada pintor dibuja en un espacio de 512×512: g = color, e = emisión (blanco = brilla sola). */

const TX = (() => {
  const S = 512;
  const speck = (g, r, n, col, a0, a1, s0 = 1, s1 = 3) => { for (let i = 0; i < n; i++) { g.globalAlpha = r.r(a0, a1); g.fillStyle = col; const s = r.r(s0, s1); g.fillRect(r() * S, r() * S, s, s); } g.globalAlpha = 1; };
  const blot = (g, r, n, col, a, rad0, rad1) => { for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, R = r.r(rad0, rad1); for (const ox of [-S, 0, S]) { g.fillStyle = rgrad(g, x + ox, y, 0, R, [[0, rgba(col, a)], [1, rgba(col, 0)]]); g.fillRect(x + ox - R, y - R, R * 2, R * 2); } } };
  const grain = (g, a = .5) => { g.save(); g.globalAlpha = a; g.fillStyle = NOISE_PAT; g.fillRect(0, 0, S, S); g.restore(); };
  const dirtBand = (g, a = .5, h = 150) => { g.fillStyle = vgrad(g, S - h, S, [[0, 'rgba(10,8,6,0)'], [1, `rgba(10,8,6,${a})`]]); g.fillRect(0, S - h, S, h); };
  const topShade = (g, a = .35, h = 90) => { g.fillStyle = vgrad(g, 0, h, [[0, `rgba(0,0,0,${a})`], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, S, h); };
  const bev = (g, x, y, w, h, col, d = 2, hi = .22, lo = .3) => { g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = `rgba(255,255,255,${hi})`; g.fillRect(x, y, w, d); g.fillRect(x, y, d, h); g.fillStyle = `rgba(0,0,0,${lo})`; g.fillRect(x, y + h - d, w, d); g.fillRect(x + w - d, y, d, h); };
  const crack = (g, r, x, y, len, col = 'rgba(0,0,0,.45)') => { g.strokeStyle = col; g.lineWidth = r.r(.8, 1.8); g.beginPath(); g.moveTo(x, y); let a = r() * TAU; for (let i = 0; i < len; i++) { a += r.r(-.7, .7); x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); };
  const text = (g, t, x, y, px, col, font = 'Impact, "Arial Narrow", sans-serif', al = 'center') => { g.font = `${px}px ${font}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y); };

  const P = {
    /* ---------- muros ---------- */
    brick(g, e, r, o) {
      const c = o.c || '#8a4a38', m = o.m || '#3d342d', bw = 64, bh = 32;
      g.fillStyle = m; g.fillRect(0, 0, S, S);
      for (let row = 0; row < S / bh; row++) for (let col = -1; col < S / bw; col++) {
        const x = col * bw + (row % 2 ? bw / 2 : 0), y = row * bh, k = shade(c, r.r(-.22, .14));
        for (const ox of x < 0 ? [0, S] : [0]) { bev(g, x + ox + 2, y + 2, bw - 4, bh - 4, k, 2, .16, .28); if (r.c(.12)) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + ox + r.r(4, 30), y + r.r(4, 14), r.r(8, 26), r.r(4, 12)); } }
      }
      blot(g, r, 7, '#000000', .22, 40, 120); if (o.moss) blot(g, r, 6, '#3c5a2c', .3, 30, 90);
      dirtBand(g, .55); topShade(g, .25); grain(g, .6);
    },
    ashlar(g, e, r, o) {
      const c = o.c || '#b9ab92', bw = 128, bh = 64;
      g.fillStyle = shade(c, -.5); g.fillRect(0, 0, S, S);
      for (let row = 0; row < S / bh; row++) for (let col = -1; col < S / bw; col++) {
        const x = col * bw + (row % 2 ? bw / 2 : 0), y = row * bh, k = shade(c, r.r(-.12, .1));
        for (const ox of x < 0 ? [0, S] : [0]) { bev(g, x + ox + 1.5, y + 1.5, bw - 3, bh - 3, k, 3, .2, .26); }
      }
      speck(g, r, 900, '#000', .03, .12, 1, 3); speck(g, r, 500, '#fff', .03, .1, 1, 2);
      for (let i = 0; i < 4; i++) crack(g, r, r() * S, r() * S, r.i(4, 9), 'rgba(0,0,0,.3)');
      if (o.plinth) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, S - 70, S, 70); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, S - 72, S, 3); }
      if (o.streak) for (let i = 0; i < 9; i++) { const x = r() * S, w = r.r(6, 22); g.fillStyle = vgrad(g, 0, S, [[0, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(x, 0, w, r.r(140, 420)); }
      blot(g, r, 5, '#000000', .16, 50, 130); dirtBand(g, .45, 120); grain(g, .55);
    },
    plaster(g, e, r, o) { // pared interior: zócalo de madera, rodapié y moldura
      const c = o.c || '#cfc3a6', w = o.w || '#5a3a24';
      g.fillStyle = c; g.fillRect(0, 0, S, S);
      blot(g, r, 10, '#000000', .07, 60, 160); blot(g, r, 6, '#ffffff', .06, 50, 120);
      if (o.stripe) { g.fillStyle = rgba(o.stripe, .35); for (let x = 0; x < S; x += 64) g.fillRect(x + 20, 0, 24, S); }
      if (o.damask) { g.fillStyle = rgba(o.damask, .22); for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { const px = x * 64 + (y % 2 ? 32 : 0), py = 30 + y * 60; g.beginPath(); g.ellipse(px, py, 9, 20, 0, 0, TAU); g.ellipse(px, py, 20, 7, 0, 0, TAU); g.fill(); } }
      if (!o.up) {
        const y0 = 318;
        g.fillStyle = hgrad(g, 0, S, [[0, shade(w, -.1)], [.5, shade(w, .08)], [1, shade(w, -.1)]]); g.fillRect(0, y0, S, S - y0);
        for (let x = 0; x < S; x += 128) { bev(g, x + 12, y0 + 22, 104, 128, shade(w, -.12), 3, .12, .4); bev(g, x + 24, y0 + 34, 80, 104, shade(w, .05), 2, .2, .3); }
        for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(0,0,0,${r.r(.04, .14)})`; g.lineWidth = 1; const y = y0 + r() * (S - y0); g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + r.r(-3, 3)); g.stroke(); }
        bev(g, 0, y0 - 8, S, 14, shade(w, .2), 3, .3, .4); bev(g, 0, S - 26, S, 26, shade(w, -.3), 3, .15, .4);
        dirtBand(g, .35, 70);
      }
      if (o.cornice !== false) { bev(g, 0, 0, S, 16, shade(c, .25), 3, .3, .25); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 16, S, 5); bev(g, 0, 21, S, 8, shade(c, .12), 2, .25, .25); g.fillStyle = vgrad(g, 29, 70, [[0, 'rgba(0,0,0,.22)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 29, S, 41); }
      grain(g, .45);
    },
    panel(g, e, r, o) { // madera noble a toda altura (parlamentos)
      const w = o.w || '#4a2f1c';
      g.fillStyle = hgrad(g, 0, S, [[0, shade(w, -.12)], [.5, shade(w, .1)], [1, shade(w, -.12)]]); g.fillRect(0, 0, S, S);
      for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(0,0,0,${r.r(.04, .16)})`; g.lineWidth = r.r(.6, 1.6); const x = r() * S; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r.r(-8, 8), 170, x + r.r(-8, 8), 340, x + r.r(-5, 5), S); g.stroke(); }
      for (let x = 0; x < S; x += 128) {
        bev(g, x + 10, 40, 108, 200, shade(w, -.2), 4, .1, .45);
        g.fillStyle = shade(w, .04); g.beginPath(); g.moveTo(x + 22, 228); g.lineTo(x + 22, 110); g.quadraticCurveTo(x + 22, 60, x + 64, 52); g.quadraticCurveTo(x + 106, 60, x + 106, 110); g.lineTo(x + 106, 228); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,220,170,.16)'; g.lineWidth = 2; g.stroke();
        if (!o.up) { bev(g, x + 10, 270, 108, 190, shade(w, -.2), 4, .1, .45); bev(g, x + 22, 282, 84, 166, shade(w, .05), 2, .18, .3); }
        else { bev(g, x + 10, 270, 108, 220, shade(w, -.2), 4, .1, .45); bev(g, x + 22, 282, 84, 196, shade(w, .03), 2, .18, .3); }
      }
      bev(g, 0, 0, S, 26, shade(w, .22), 4, .3, .45); bev(g, 0, 248, S, 12, shade(w, .2), 3, .28, .4);
      if (!o.up) { bev(g, 0, S - 30, S, 30, shade(w, -.35), 3, .12, .4); dirtBand(g, .3, 60); }
      if (o.gold) { g.fillStyle = 'rgba(214,170,70,.55)'; g.fillRect(0, 26, S, 3); g.fillRect(0, 244, S, 3); }
      grain(g, .5);
    },
    facade(g, e, r, o) { // planta alta de una fachada: dos ventanas, balcón o contraventanas
      const c = o.c || '#c9a079', lit = o.lit === undefined ? .35 : o.lit, fr = o.fr || '#efe6d2';
      g.fillStyle = c; g.fillRect(0, 0, S, S);
      blot(g, r, 8, '#000000', .1, 60, 150); blot(g, r, 5, '#ffffff', .07, 50, 120);
      if (o.brick) { g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1.5; for (let y = 0; y < S; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); for (let x = (y / 26 % 2) * 32; x < S; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 26); g.stroke(); } } }
      for (let k = 0; k < 2; k++) {
        const x = 64 + k * 256, w = 128, y = 96, h = 300, on = r.c(lit);
        if (o.arch) { g.fillStyle = shade(c, .22); g.beginPath(); g.moveTo(x - 14, y + h + 12); g.lineTo(x - 14, y + 30); g.quadraticCurveTo(x + w / 2, y - 60, x + w + 14, y + 30); g.lineTo(x + w + 14, y + h + 12); g.fill(); }
        else bev(g, x - 14, y - 16, w + 28, h + 30, shade(c, .22), 4, .25, .3);
        const glass = on ? vgrad(g, y, y + h, [[0, '#ffe7a2'], [1, '#e79a3c']]) : vgrad(g, y, y + h, [[0, '#1c2733'], [1, '#0c1016']]);
        g.fillStyle = glass; g.fillRect(x, y, w, h);
        if (on) { e.fillStyle = '#fff'; e.fillRect(x, y, w, h); g.fillStyle = 'rgba(60,20,0,.35)'; if (r.c(.6)) { g.beginPath(); g.ellipse(x + r.r(30, 98), y + 190, 20, 26, 0, 0, TAU); g.fill(); g.fillRect(x + 20, y + 210, 90, 90); } g.fillStyle = 'rgba(120,40,20,.28)'; g.fillRect(x, y, 26, h); g.fillRect(x + w - 26, y, 26, h); }
        else { g.fillStyle = 'rgba(160,190,220,.1)'; poly(g, [x, y, x + 70, y, x + 10, y + h, x, y + h]); g.fill(); }
        g.strokeStyle = fr; g.lineWidth = 7; g.strokeRect(x, y, w, h); g.lineWidth = 4; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + 110); g.lineTo(x + w, y + 110); g.stroke();
        e.fillStyle = '#000'; e.fillRect(x + w / 2 - 2, y, 4, h); e.fillRect(x, y + 108, w, 4);
        if (o.shutter) { for (const sx of [x - 50, x + w + 6]) { bev(g, sx, y - 4, 44, h + 8, o.shutter, 3, .2, .35); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; for (let yy = y + 6; yy < y + h; yy += 12) { g.beginPath(); g.moveTo(sx + 5, yy); g.lineTo(sx + 39, yy); g.stroke(); } } }
        if (o.balcony) { g.fillStyle = '#17120f'; g.fillRect(x - 36, y + h + 8, w + 72, 12); g.strokeStyle = '#17120f'; g.lineWidth = 4; g.strokeRect(x - 34, y + h - 86, w + 68, 96); g.lineWidth = 2.5; for (let bx = x - 26; bx < x + w + 34; bx += 14) { g.beginPath(); g.moveTo(bx, y + h - 86); g.quadraticCurveTo(bx + 7, y + h - 40, bx, y + h + 8); g.stroke(); } }
        else bev(g, x - 22, y + h + 10, w + 44, 14, shade(c, .3), 3, .3, .35);
      }
      bev(g, 0, 0, S, 22, shade(c, .28), 4, .3, .35); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 22, S, 8);
      if (o.streak) for (let i = 0; i < 7; i++) { const x = r() * S; g.fillStyle = vgrad(g, 20, 300, [[0, 'rgba(0,0,0,.25)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(x, 22, r.r(6, 18), r.r(120, 300)); }
      grain(g, .5);
    },
    shop(g, e, r, o) { // planta baja comercial: escaparate, toldo y rótulo
      const c = o.c || '#c9a079', aw = o.aw || '#9c2420', sign = o.sign || 'BAR';
      g.fillStyle = c; g.fillRect(0, 0, S, S); blot(g, r, 6, '#000000', .1, 60, 140);
      bev(g, 0, S - 74, S, 74, shade(c, -.35), 3, .15, .3);
      const x = 52, y = 150, w = 408, h = 290;
      bev(g, x - 16, y - 14, w + 32, h + 28, o.fr || '#2a1d14', 5, .2, .4);
      if (o.shut) { g.fillStyle = vgrad(g, y, y + h, [[0, '#6b7178'], [1, '#3d4248']]); g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 3; for (let yy = y + 8; yy < y + h; yy += 14) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); } g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(-.12); text(g, o.graf || 'NO NOS REPRESENTAN', 0, 0, 34, 'rgba(210,40,50,.85)', '"Comic Sans MS", cursive'); g.restore(); }
      else {
        g.fillStyle = vgrad(g, y, y + h, [[0, o.glow || '#ffdc8a'], [1, shade(o.glow || '#e8973a', -.25)]]); g.fillRect(x, y, w, h); e.fillStyle = '#ddd'; e.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(40,14,4,.55)'; for (let i = 0; i < 9; i++) { const bx = x + 14 + i * 44, bh2 = r.r(40, 120); g.fillRect(bx, y + h - bh2, 30, bh2); if (r.c(.5)) { g.beginPath(); g.arc(bx + 15, y + h - bh2 - 12, 14, 0, TAU); g.fill(); } }
        g.fillRect(x, y + 130, w, 8);
        g.strokeStyle = o.fr || '#2a1d14'; g.lineWidth = 8; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke(); e.fillStyle = '#000'; e.fillRect(x + w / 2 - 4, y, 8, h);
        g.fillStyle = 'rgba(255,255,255,.12)'; poly(g, [x, y, x + 120, y, x + 30, y + h, x, y + h]); g.fill();
      }
      // toldo a rayas
      for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#efe6d2' : aw; poly(g, [20 + i * 39.4, 98, 20 + (i + 1) * 39.4, 98, 6 + (i + 1) * 41.7, 160, 6 + i * 41.7, 160]); g.fill(); }
      g.fillStyle = vgrad(g, 98, 160, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']]); g.fillRect(0, 98, S, 62); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(6, 160, S - 12, 10);
      // rótulo
      bev(g, 30, 22, S - 60, 66, o.sb || '#1d2a22', 4, .2, .4); text(g, sign, S / 2, 57, sign.length > 12 ? 34 : 44, o.sc || '#e9c873', o.font);
      if (o.neon) { e.font = g.font; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillStyle = '#fff'; e.fillText(sign, S / 2, 57); }
      dirtBand(g, .4, 90); grain(g, .5);
    },
    gov(g, e, r, o) { // planta baja institucional: sillería con ventanal enrejado
      P.ashlar(g, e, r, { c: o.c, plinth: true });
      const x = 156, y = 120, w = 200, h = 290;
      g.fillStyle = shade(o.c || '#b9ab92', .2); g.beginPath(); g.moveTo(x - 22, y + h + 16); g.lineTo(x - 22, y + 60); g.quadraticCurveTo(x + w / 2, y - 90, x + w + 22, y + 60); g.lineTo(x + w + 22, y + h + 16); g.fill();
      g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + 66); g.quadraticCurveTo(x + w / 2, y - 60, x + w, y + 66); g.lineTo(x + w, y + h); g.closePath();
      const on = o.lit !== false; g.fillStyle = on ? vgrad(g, y, y + h, [[0, '#ffe7a2'], [1, '#d98a34']]) : '#0e141b'; g.fill();
      if (on) { e.fillStyle = '#ccc'; e.beginPath(); e.moveTo(x, y + h); e.lineTo(x, y + 66); e.quadraticCurveTo(x + w / 2, y - 60, x + w, y + 66); e.lineTo(x + w, y + h); e.closePath(); e.fill(); }
      g.strokeStyle = '#15110e'; g.lineWidth = 5; for (let bx = x + 20; bx < x + w; bx += 26) { g.beginPath(); g.moveTo(bx, y - 20); g.lineTo(bx, y + h); g.stroke(); } for (const by of [y + 100, y + 200]) { g.beginPath(); g.moveTo(x, by); g.lineTo(x + w, by); g.stroke(); }
      e.strokeStyle = '#000'; e.lineWidth = 5; for (let bx = x + 20; bx < x + w; bx += 26) { e.beginPath(); e.moveTo(bx, y - 20); e.lineTo(bx, y + h); e.stroke(); }
      if (o.flag) { const fx = 60, fy = 140; g.strokeStyle = '#2a2420'; g.lineWidth = 5; g.beginPath(); g.moveTo(fx, fy + 150); g.lineTo(fx + 26, fy - 30); g.stroke(); o.flag.forEach((col, i) => { g.fillStyle = col; poly(g, [fx + 26, fy - 30 + i * 18, fx + 96, fy - 14 + i * 18, fx + 92, fy + 6 + i * 18, fx + 23, fy - 12 + i * 18]); g.fill(); }); }
      grain(g, .3);
    },
    column(g, e, r, o) { // fuste estriado (pilares)
      const c = o.c || '#d8d0bf';
      g.fillStyle = hgrad(g, 0, S, [[0, shade(c, -.45)], [.3, c], [.6, shade(c, .12)], [1, shade(c, -.5)]]); g.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 51.2) { g.fillStyle = hgrad(g, x, x + 51.2, [[0, 'rgba(0,0,0,.3)'], [.5, 'rgba(255,255,255,.1)'], [1, 'rgba(0,0,0,.3)']]); g.fillRect(x, 40, 51.2, S - 90); }
      bev(g, 0, 0, S, 44, shade(c, .1), 5, .3, .4); bev(g, 0, S - 54, S, 54, shade(c, -.1), 5, .3, .4);
      blot(g, r, 5, '#000000', .14, 40, 110); grain(g, .5);
    },
    bones(g, e, r, o) { // catacumbas: muro de cráneos y fémures
      g.fillStyle = '#1c1611'; g.fillRect(0, 0, S, S);
      for (let row = 0; row < 12; row++) {
        const y = row * 43 + 4, skulls = row % 4 === 1;
        for (let col = -1; col < 13; col++) {
          const x = col * 42 + (row % 2 ? 21 : 0) + r.r(-3, 3), k = shade('#b8a888', r.r(-.3, .08));
          for (const ox of [0, S, -S]) {
            if (x + ox < -40 || x + ox > S + 4) continue;
            if (skulls) { g.fillStyle = rgrad(g, x + ox + 16, y + 14, 2, 24, [[0, shade(k, .2)], [1, shade(k, -.4)]]); g.beginPath(); g.ellipse(x + ox + 20, y + 18, 19, 20, 0, 0, TAU); g.fill(); g.fillStyle = '#0c0907'; g.beginPath(); g.ellipse(x + ox + 12, y + 20, 5.5, 6.5, 0, 0, TAU); g.ellipse(x + ox + 28, y + 20, 5.5, 6.5, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + ox + 20, y + 26); g.lineTo(x + ox + 17, y + 33); g.lineTo(x + ox + 23, y + 33); g.fill(); }
            else { g.fillStyle = rgrad(g, x + ox + 14, y + 12, 1, 18, [[0, shade(k, .15)], [1, shade(k, -.45)]]); g.beginPath(); g.arc(x + ox + 12, y + 20, 10, 0, TAU); g.arc(x + ox + 28, y + 20, 10, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x + ox + 20, y + 20, 4, 0, TAU); g.fill(); }
          }
        }
      }
      blot(g, r, 8, '#000000', .3, 50, 140); dirtBand(g, .6); topShade(g, .5, 110); grain(g, .6);
    },
    shoji(g, e, r, o) { // panel de papel con retícula de madera, iluminado desde dentro
      const w = o.w || '#2a1a10';
      g.fillStyle = vgrad(g, 0, S, [[0, '#f3e3b6'], [1, '#d9b877']]); g.fillRect(0, 0, S, S); e.fillStyle = '#9a9a9a'; e.fillRect(0, 60, S, 330);
      if (o.sil) { g.fillStyle = 'rgba(70,40,20,.35)'; for (let i = 0; i < 2; i++) { const x = 130 + i * 250; g.beginPath(); g.ellipse(x, 190, 26, 30, 0, 0, TAU); g.fill(); g.fillRect(x - 44, 215, 88, 180); } }
      g.fillStyle = w; for (let x = 0; x < S; x += 64) g.fillRect(x - 3, 60, 6, 330); for (let y = 60; y <= 390; y += 66) g.fillRect(0, y - 3, S, 6);
      e.fillStyle = '#000'; for (let x = 0; x < S; x += 64) e.fillRect(x - 3, 60, 6, 330); for (let y = 60; y <= 390; y += 66) e.fillRect(0, y - 3, S, 6);
      for (let x = 0; x < S; x += 256) bev(g, x - 9, 0, 18, S, w, 3, .12, .4);
      bev(g, 0, 0, S, 60, shade(w, .08), 4, .15, .5); bev(g, 0, 390, S, S - 390, shade(w, -.1), 4, .12, .4);
      grain(g, .4);
    },
    neon(g, e, r, o) { // fachada de Tokio: hormigón oscuro, rótulos verticales y aparatos de aire
      g.fillStyle = vgrad(g, 0, S, [[0, '#23242c'], [1, '#191a20']]); g.fillRect(0, 0, S, S);
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; for (let y = 0; y < S; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
      const signs = o.signs || [['ラーメン', '#ff3d6e'], ['酒', '#38e8ff'], ['薬局', '#7dff6a']];
      signs.forEach((sg, i) => {
        const x = 50 + i * 170 + r.r(-10, 10), w = 74, h = r.r(250, 400), y = r.r(20, 60);
        g.fillStyle = '#0c0c10'; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.fillStyle = shade(sg[1], -.72); g.fillRect(x, y, w, h);
        g.strokeStyle = sg[1]; g.lineWidth = 5; g.strokeRect(x + 5, y + 5, w - 10, h - 10); e.strokeStyle = '#fff'; e.lineWidth = 5; e.strokeRect(x + 5, y + 5, w - 10, h - 10);
        const ch = [...sg[0]], st = Math.min(84, (h - 30) / ch.length);
        ch.forEach((cc, k) => { text(g, cc, x + w / 2, y + 22 + st * (k + .5), Math.min(54, st * .86), sg[1], 'sans-serif'); e.font = g.font; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillStyle = '#fff'; e.fillText(cc, x + w / 2, y + 22 + st * (k + .5)); });
        glow(g, x + w / 2, y + h / 2, 150, sg[1], .22);
      });
      for (let i = 0; i < 2; i++) { const x = r.r(20, 400), y = r.r(380, 440); bev(g, x, y, 70, 46, '#5b5f66', 3, .2, .4); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x + 35, y + 23, 16, 0, TAU); g.stroke(); }
      g.strokeStyle = '#0a0a0c'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 470); g.bezierCurveTo(170, 500, 340, 440, S, 470); g.stroke();
      blot(g, r, 5, '#000000', .25, 50, 130); grain(g, .5);
    },
    concrete(g, e, r, o) {
      const c = o.c || '#5d6066';
      g.fillStyle = c; g.fillRect(0, 0, S, S); blot(g, r, 12, '#000000', .14, 50, 150); blot(g, r, 8, '#ffffff', .06, 40, 110);
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; for (let y = 0; y < S; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); } for (let x = 0; x < S; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.4)'; for (let y = 32; y < S; y += 128) for (let x = 40; x < S; x += 256) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.arc(x + 176, y, 5, 0, TAU); g.fill(); }
      for (let i = 0; i < 8; i++) { const x = r() * S; g.fillStyle = vgrad(g, 0, 300, [[0, 'rgba(0,0,0,.3)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(x, 0, r.r(5, 16), r.r(100, 300)); }
      if (o.stripe) { for (let x = -40; x < S; x += 60) { g.fillStyle = o.stripe; poly(g, [x, S - 30, x + 30, S - 30, x + 60, S - 76, x + 30, S - 76]); g.fill(); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, S - 76, S, 46); }
      dirtBand(g, .45, 110); grain(g, .6);
    },
    hedge(g, e, r, o) {
      g.fillStyle = '#16260f'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S, s = r.r(4, 11); g.fillStyle = shade('#2f5a22', r.r(-.45, .25)); g.beginPath(); g.ellipse(x, y, s, s * .55, r() * PI, 0, TAU); g.fill(); }
      dirtBand(g, .6, 120); topShade(g, .2); grain(g, .4);
    },
    poster(g, e, r, o) { // muro (pintor base) con cartel electoral encima
      P[o.base || 'plaster'](g, e, r, o.bo || {});
      const x = 150, y = 96, w = 212, h = 290;
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(r.r(-.04, .04)); g.translate(-w / 2, -h / 2);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(5, 6, w, h); g.fillStyle = o.bg || '#e8dcc0'; g.fillRect(0, 0, w, h);
      g.fillStyle = o.band || '#b3191f'; g.fillRect(0, 0, w, 54); g.fillRect(0, h - 48, w, 48);
      text(g, o.top || 'VOTA', w / 2, 29, 40, '#fff');
      // busto de candidato zombi genérico
      g.fillStyle = '#23262e'; poly(g, [30, h - 48, 50, 176, 162, 176, 182, h - 48]); g.fill(); g.fillStyle = '#e9e4d8'; poly(g, [92, 176, 120, 176, 106, 214]); g.fill(); g.fillStyle = o.band || '#b3191f'; poly(g, [102, 184, 110, 184, 114, 232, 106, 242, 98, 232]); g.fill();
      g.fillStyle = rgrad(g, 98, 110, 4, 60, [[0, '#a9b58c'], [1, '#5f6e4c']]); g.beginPath(); g.ellipse(106, 122, 42, 52, 0, 0, TAU); g.fill();
      g.fillStyle = '#151a10'; g.beginPath(); g.ellipse(90, 114, 10, 8, 0, 0, TAU); g.ellipse(122, 114, 10, 8, 0, 0, TAU); g.fill(); g.fillStyle = '#ffec7a'; g.beginPath(); g.arc(90, 114, 3, 0, TAU); g.arc(122, 114, 3, 0, TAU); g.fill();
      g.fillStyle = '#2a0a08'; g.beginPath(); g.ellipse(106, 148, 18, 9, 0, 0, TAU); g.fill(); g.fillStyle = '#e8e2cf'; for (let i = 0; i < 5; i++) g.fillRect(92 + i * 6, 141, 4, 6);
      text(g, o.txt || 'CEREBROS PARA TODOS', w / 2, h - 24, o.txt && o.txt.length > 18 ? 16 : 20, '#fff');
      g.restore(); grain(g, .2);
    },
    door(g, e, r, o) {
      const w = o.w || '#5a3a22';
      if (o.metal) { g.fillStyle = vgrad(g, 0, S, [[0, '#70767d'], [1, '#3c4147']]); g.fillRect(0, 0, S, S); for (let y = 30; y < S; y += 120) bev(g, 30, y, S - 60, 92, '#565c63', 5, .2, .4); g.fillStyle = '#c9a23a'; for (let x = 0; x < S; x += 60) { poly(g, [x, S - 40, x + 30, S - 40, x + 60, S - 4, x + 30, S - 4]); g.fill(); } }
      else {
        g.fillStyle = hgrad(g, 0, S, [[0, shade(w, -.15)], [.5, shade(w, .08)], [1, shade(w, -.15)]]); g.fillRect(0, 0, S, S);
        for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(0,0,0,${r.r(.05, .16)})`; g.lineWidth = 1; const x = r() * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + r.r(-6, 6), S); g.stroke(); }
        for (const x of [26, 268]) { bev(g, x, 30, 218, 190, shade(w, -.22), 5, .1, .45); bev(g, x + 16, 46, 186, 158, shade(w, .05), 3, .2, .3); bev(g, x, 250, 218, 232, shade(w, -.22), 5, .1, .45); bev(g, x + 16, 266, 186, 200, shade(w, .05), 3, .2, .3); }
        g.fillStyle = '#0c0806'; g.fillRect(S / 2 - 3, 0, 6, S);
        for (const x of [S / 2 - 26, S / 2 + 26]) { g.fillStyle = rgrad(g, x - 3, 268, 1, 14, [[0, '#f7df8a'], [1, '#8a6a1c']]); g.beginPath(); g.arc(x, 272, 12, 0, TAU); g.fill(); }
      }
      if (o.lock) { g.save(); g.translate(S / 2, S / 2); g.rotate(-.2); g.fillStyle = o.lock; g.fillRect(-340, -34, 680, 68); text(g, o.txt || 'PRECINTADO · PRECINTADO · PRECINTADO', 0, 2, 34, '#fff'); g.restore(); e.fillStyle = '#555'; e.save(); e.translate(S / 2, S / 2); e.rotate(-.2); e.fillRect(-340, -34, 680, 68); e.restore(); }
      dirtBand(g, .35, 80); grain(g, .5);
    },
    dark(g, e, r, o) { g.fillStyle = o.c || '#1a1410'; g.fillRect(0, 0, S, S); blot(g, r, 6, '#ffffff', .05, 40, 120); grain(g, .5); },

    /* ---------- suelos ---------- */
    cobble(g, e, r, o) {
      const c = o.c || '#6b6259';
      g.fillStyle = shade(c, -.6); g.fillRect(0, 0, S, S);
      const n = 8, cs = S / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = i * cs + (j % 2 ? cs / 2 : 0), y = j * cs, k = shade(c, r.r(-.2, .18));
        for (const ox of x + cs > S ? [0, -S] : [0]) { g.fillStyle = rgrad(g, x + ox + cs * .4, y + cs * .35, 2, cs * .7, [[0, shade(k, .18)], [1, shade(k, -.3)]]); rr(g, x + ox + 3, y + 3, cs - 6, cs - 6, 14); g.fill(); }
      }
      blot(g, r, 8, '#000000', .2, 40, 120); if (o.wet) blot(g, r, 6, '#9fc0ff', .1, 40, 100); grain(g, .6);
    },
    asphalt(g, e, r, o) {
      g.fillStyle = o.c || '#2b2b2e'; g.fillRect(0, 0, S, S);
      speck(g, r, 2600, '#ffffff', .03, .14, 1, 2.5); speck(g, r, 2000, '#000000', .1, .3, 1, 3); blot(g, r, 10, '#000000', .2, 50, 140);
      for (let i = 0; i < 3; i++) crack(g, r, r() * S, r() * S, r.i(8, 20));
      if (o.neon) { blot(g, r, 3, '#ff3d8e', .16, 80, 170); blot(g, r, 3, '#38d8ff', .14, 80, 170); for (let i = 0; i < 5; i++) { const x = r() * S, y = r() * S; g.fillStyle = 'rgba(160,190,255,.07)'; g.beginPath(); g.ellipse(x, y, r.r(30, 80), r.r(14, 36), r() * PI, 0, TAU); g.fill(); } }
      if (o.line) { g.fillStyle = 'rgba(230,225,205,.6)'; g.fillRect(S / 2 - 9, 60, 18, 250); }
      grain(g, .55);
    },
    checker(g, e, r, o) {
      const a = o.a || '#d9d2c2', b = o.b || '#22201f', n = o.n || 2, cs = S / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = (i + j) % 2 ? a : b; g.fillStyle = k; g.fillRect(i * cs, j * cs, cs, cs);
        g.save(); g.beginPath(); g.rect(i * cs, j * cs, cs, cs); g.clip();
        for (let v = 0; v < 6; v++) { g.strokeStyle = rgba((i + j) % 2 ? '#7a705e' : '#8a8a8a', r.r(.12, .32)); g.lineWidth = r.r(.8, 2.4); const x = i * cs + r() * cs, y = j * cs + r() * cs; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + r.r(-90, 90), y + r.r(-90, 90), x + r.r(-140, 140), y + r.r(-140, 140), x + r.r(-200, 200), y + r.r(-200, 200)); g.stroke(); }
        g.restore(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.strokeRect(i * cs, j * cs, cs, cs);
      }
      g.fillStyle = rgrad(g, S * .4, S * .35, 10, S * .8, [[0, 'rgba(255,255,255,.1)'], [1, 'rgba(0,0,0,.12)']]); g.fillRect(0, 0, S, S); grain(g, .35);
    },
    parquet(g, e, r, o) {
      const c = o.c || '#7a5230', bw = 32, bl = 128;
      g.fillStyle = shade(c, -.5); g.fillRect(0, 0, S, S);
      for (let j = -1; j < S / bw; j++) for (let i = -1; i < S / bl + 1; i++) {
        const x = i * bl + (j % 4) * 32, y = j * bw, k = shade(c, r.r(-.2, .16));
        for (const ox of [0, -S]) { if (x + ox + bl < 0 || x + ox > S) continue; g.fillStyle = k; g.fillRect(x + ox + 1, y + 1, bl - 2, bw - 2); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; for (let q = 0; q < 3; q++) { const yy = y + 5 + q * 9 + r.r(-2, 2); g.beginPath(); g.moveTo(x + ox + 2, yy); g.lineTo(x + ox + bl - 2, yy + r.r(-2, 2)); g.stroke(); } }
      }
      g.fillStyle = rgrad(g, S * .5, S * .4, 10, S * .8, [[0, 'rgba(255,230,180,.12)'], [1, 'rgba(0,0,0,.14)']]); g.fillRect(0, 0, S, S); grain(g, .4);
    },
    carpet(g, e, r, o) {
      const c = o.c || '#7c1418', d = o.d || '#c9a23a';
      g.fillStyle = c; g.fillRect(0, 0, S, S); speck(g, r, 5000, '#000000', .06, .2, 1, 2); speck(g, r, 2500, '#ffffff', .03, .09, 1, 2);
      g.strokeStyle = rgba(d, .5); g.lineWidth = 3;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 128 + 64, y = j * 128 + 64; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + 40, y); g.lineTo(x, y + 40); g.lineTo(x - 40, y); g.closePath(); g.stroke(); g.fillStyle = rgba(d, .4); g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); g.beginPath(); g.arc(i * 128, j * 128, 5, 0, TAU); g.fill(); }
      grain(g, .5);
    },
    slabs(g, e, r, o) {
      const c = o.c || '#8a857c', n = o.n || 2, cs = S / n;
      g.fillStyle = shade(c, -.55); g.fillRect(0, 0, S, S);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) bev(g, i * cs + 2, j * cs + 2, cs - 4, cs - 4, shade(c, r.r(-.14, .1)), 3, .14, .22);
      speck(g, r, 1500, '#000000', .04, .16, 1, 3); blot(g, r, 8, '#000000', .16, 40, 130); for (let i = 0; i < 3; i++) crack(g, r, r() * S, r() * S, r.i(5, 12), 'rgba(0,0,0,.3)');
      if (o.moss) blot(g, r, 7, '#3c5a2c', .28, 30, 90); if (o.wet) blot(g, r, 6, '#a8c6ff', .09, 50, 120);
      grain(g, .55);
    },
    tatami(g, e, r, o) {
      g.fillStyle = '#b9a868'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 256; i++) { g.strokeStyle = `rgba(60,50,10,${r.r(.05, .16)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(0, i * 2 + .5); g.lineTo(S, i * 2 + .5); g.stroke(); }
      g.fillStyle = '#1f2a22'; g.fillRect(0, 0, S, 14); g.fillRect(0, S / 2 - 7, S, 14); g.fillRect(0, 0, 14, S / 2); g.fillRect(S / 2 - 7, S / 2, 14, S / 2);
      g.fillStyle = 'rgba(214,170,70,.4)'; for (let x = 8; x < S; x += 22) { g.fillRect(x, 4, 8, 6); g.fillRect(x, S / 2 - 3, 8, 6); }
      grain(g, .4);
    },
    grass(g, e, r, o) {
      g.fillStyle = o.c || '#2c4a20'; g.fillRect(0, 0, S, S); blot(g, r, 14, '#000000', .2, 40, 120); blot(g, r, 10, '#8fb04a', .14, 30, 100);
      for (let i = 0; i < 3800; i++) { const x = r() * S, y = r() * S; g.strokeStyle = shade('#4c7a30', r.r(-.4, .3)); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r.r(-4, 4), y - r.r(4, 11)); g.stroke(); }
      grain(g, .4);
    },
    earth(g, e, r, o) {
      g.fillStyle = o.c || '#4a3d2e'; g.fillRect(0, 0, S, S); blot(g, r, 16, '#000000', .22, 30, 120); blot(g, r, 10, '#b09a70', .1, 30, 90);
      for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, s = r.r(3, 10); g.fillStyle = shade('#7a6a54', r.r(-.3, .2)); g.beginPath(); g.ellipse(x, y, s, s * .7, r() * PI, 0, TAU); g.fill(); }
      if (o.water) { for (let i = 0; i < 5; i++) { const x = r() * S, y = r() * S; g.fillStyle = 'rgba(60,90,90,.35)'; g.beginPath(); g.ellipse(x, y, r.r(40, 90), r.r(20, 50), r() * PI, 0, TAU); g.fill(); } }
      grain(g, .6);
    },

    /* ---------- techos ---------- */
    coffer(g, e, r, o) {
      const c = o.c || '#d6ccb4';
      g.fillStyle = c; g.fillRect(0, 0, S, S);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = i * 256 + 26, y = j * 256 + 26; bev(g, x, y, 204, 204, shade(c, -.22), 6, .1, .35); bev(g, x + 22, y + 22, 160, 160, shade(c, -.1), 4, .25, .2); if (o.gold) { g.strokeStyle = 'rgba(214,170,70,.6)'; g.lineWidth = 3; g.strokeRect(x + 34, y + 34, 136, 136); } }
      blot(g, r, 6, '#000000', .1, 50, 130); grain(g, .4);
    },
    beams(g, e, r, o) {
      g.fillStyle = o.c || '#c9bfa6'; g.fillRect(0, 0, S, S); blot(g, r, 8, '#000000', .12, 50, 130);
      for (let x = 40; x < S; x += 256) { g.fillStyle = hgrad(g, x, x + 70, [[0, '#2a1a10'], [.4, '#5a3a22'], [1, '#22140c']]); g.fillRect(x, 0, 70, S); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 70, 0, 16, S); }
      grain(g, .5);
    },
    vault(g, e, r, o) { P.ashlar(g, e, r, { c: o.c || '#5a5348' }); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, S, S); if (o.drip) blot(g, r, 8, '#3c5a2c', .25, 30, 90); },
    lamps(g, e, r, o) { // techo técnico con fluorescentes
      g.fillStyle = o.c || '#3a3c42'; g.fillRect(0, 0, S, S);
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; for (let k = 0; k <= S; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, S); g.moveTo(0, k); g.lineTo(S, k); g.stroke(); }
      const col = o.l || '#fff6d8'; g.fillStyle = col; g.fillRect(150, 236, 212, 40); e.fillStyle = '#fff'; e.fillRect(150, 236, 212, 40); glow(g, 256, 256, 200, col, .25); grain(g, .4);
    }
  };

  /* pinta una textura y devuelve RGBA con alfa = 1 − emisión */
  function make(spec, seed) {
    const c = cv(TEXR, TEXR), g = c.getContext('2d'), c2 = cv(TEXR, TEXR), e = c2.getContext('2d');
    e.fillStyle = '#000'; e.fillRect(0, 0, TEXR, TEXR);
    g.scale(TEXR / S, TEXR / S); e.scale(TEXR / S, TEXR / S);
    P[spec[0]](g, e, RNG(seed), spec[1] || {});
    const d = g.getImageData(0, 0, TEXR, TEXR).data, m = e.getImageData(0, 0, TEXR, TEXR).data, out = new Uint8Array(TEXR * TEXR * 4);
    for (let i = 0; i < out.length; i += 4) { out[i] = d[i]; out[i + 1] = d[i + 1]; out[i + 2] = d[i + 2]; out[i + 3] = 255 - m[i]; }
    return out;
  }

  /* ---------- cielos (panorámica de 2048×512; el horizonte queda en y≈463) ---------- */
  const SW = 2048, SH = 512, HZ = 463;
  function wrap(g, x, w, f) { f(x); if (x + w > SW) f(x - SW); if (x < 0) f(x + SW); }
  function clouds(g, r, n, y0, y1, col, a, sc = 1) { for (let i = 0; i < n; i++) { const x = r() * SW, y = r.r(y0, y1), k = r.r(.6, 1.5) * sc; for (let j = 0; j < 9; j++) { const ox = r.r(-110, 110) * k, oy = r.r(-14, 14) * k, R = r.r(30, 80) * k; wrap(g, x + ox - R, R * 2, xx => { g.fillStyle = rgrad(g, xx + R, y + oy, 0, R, [[0, rgba(col, a)], [1, rgba(col, 0)]]); g.save(); g.translate(0, y + oy); g.scale(1, .42); g.translate(0, -(y + oy)); g.fillRect(xx, y + oy - R, R * 2, R * 2); g.restore(); }); } } }
  function skyline(g, r, col, hmin, hmax, wmin, wmax, lit, litCol) {
    let x = 0;
    while (x < SW) {
      const w = r.r(wmin, wmax), h = r.r(hmin, hmax), top = HZ - h; g.fillStyle = col; g.fillRect(x, top, w + 1, h + 60);
      const kind = r();
      if (kind < .18) { g.beginPath(); g.moveTo(x, top); g.lineTo(x + w / 2, top - r.r(10, 26)); g.lineTo(x + w, top); g.fill(); }
      else if (kind < .28) { g.beginPath(); g.arc(x + w / 2, top, w * .32, PI, 0); g.fill(); g.fillRect(x + w / 2 - 1.5, top - w * .32 - 12, 3, 14); }
      else if (kind < .4) g.fillRect(x + w * .3, top - r.r(6, 18), 4, 20);
      if (lit) { g.fillStyle = litCol; for (let yy = top + 6; yy < HZ - 4; yy += 9) for (let xx = x + 4; xx < x + w - 4; xx += 8) if (r.c(lit)) g.fillRect(xx, yy, 3.5, 4.5); }
      x += w;
    }
  }
  const SKY = {
    madrid(g, r) {
      g.fillStyle = vgrad(g, 0, SH, [[0, '#2a2a5e'], [.3, '#6a3f7c'], [.58, '#d6644e'], [.8, '#f6a94a'], [.9, '#ffd98a'], [1, '#e9a05a']]); g.fillRect(0, 0, SW, SH);
      const sx = 1500; glow(g, sx, HZ - 34, 420, '#fff0b0', .8); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(sx, HZ - 34, 30, 0, TAU); g.fill();
      clouds(g, r, 14, 150, 380, '#ff9a6a', .28); clouds(g, r, 9, 80, 300, '#4a2a5e', .3);
      skyline(g, r, '#5a2f44', 16, 62, 26, 80, 0); skyline(g, r, '#2c1826', 8, 40, 30, 90, .08, '#ffd27a');
      // cúpula con estatua y torre con aguja
      for (const [x, s] of [[420, 1], [1120, .8]]) { g.fillStyle = '#2c1826'; g.fillRect(x - 34 * s, HZ - 96 * s, 68 * s, 110); g.beginPath(); g.arc(x, HZ - 96 * s, 30 * s, PI, 0); g.fill(); g.fillRect(x - 2, HZ - 150 * s, 4, 30 * s); g.beginPath(); g.arc(x, HZ - 152 * s, 6 * s, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(255,170,90,.2)'; g.fillRect(0, HZ - 20, SW, 70);
    },
    paris(g, r) {
      g.fillStyle = vgrad(g, 0, SH, [[0, '#05081a'], [.5, '#0e1838'], [.82, '#253566'], [.92, '#4a4a7c'], [1, '#2a2a4a']]); g.fillRect(0, 0, SW, SH);
      for (let i = 0; i < 520; i++) { g.globalAlpha = r.r(.25, 1); g.fillStyle = '#fff'; const s = r.r(.6, 2); g.fillRect(r() * SW, r() * 380, s, s); } g.globalAlpha = 1;
      const mx = 620, my = 170; glow(g, mx, my, 260, '#cfe0ff', .45); g.fillStyle = '#f2f0e0'; g.beginPath(); g.arc(mx, my, 42, 0, TAU); g.fill(); g.fillStyle = 'rgba(150,150,140,.35)'; for (const [a, b, c] of [[-12, -8, 10], [14, 10, 7], [4, -18, 5], [-18, 16, 6]]) { g.beginPath(); g.arc(mx + a, my + b, c, 0, TAU); g.fill(); }
      clouds(g, r, 10, 120, 360, '#3a4a80', .3);
      skyline(g, r, '#141a36', 14, 46, 30, 90, .12, '#ffd98a'); skyline(g, r, '#0a0e20', 8, 30, 30, 90, .1, '#ffd98a');
      // torre de celosía con faro
      const tx = 1300, th = 250; g.strokeStyle = '#0a0e20'; g.fillStyle = '#0a0e20'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(tx - 70, HZ + 10); g.quadraticCurveTo(tx - 14, HZ - th * .5, tx - 4, HZ - th); g.lineTo(tx + 4, HZ - th); g.quadraticCurveTo(tx + 14, HZ - th * .5, tx + 70, HZ + 10); g.lineTo(tx + 44, HZ + 10); g.quadraticCurveTo(tx, HZ - 60, tx - 44, HZ + 10); g.closePath(); g.fill();
      g.fillRect(tx - 34, HZ - th * .34, 68, 7); g.fillRect(tx - 18, HZ - th * .62, 36, 6); g.fillRect(tx - 1.5, HZ - th - 26, 3, 28);
      g.fillStyle = '#ffd98a'; for (let k = 0; k < 40; k++) { const t = r(), yy = HZ - th * t, w2 = 60 * (1 - t) * (1 - t) + 4; g.fillRect(tx + r.r(-w2, w2), yy, 2, 2); }
      glow(g, tx, HZ - th - 20, 60, '#fff2b0', .9); g.save(); g.globalAlpha = .16; g.fillStyle = '#fff2b0'; poly(g, [tx, HZ - th - 20, tx + 620, HZ - th - 90, tx + 620, HZ - th - 20]); g.fill(); g.restore();
      // basílica blanca en la colina
      g.fillStyle = '#1c2444'; g.beginPath(); g.ellipse(300, HZ + 20, 260, 80, 0, PI, 0); g.fill(); g.fillStyle = '#39457a'; g.beginPath(); g.arc(300, HZ - 70, 22, PI, 0); g.fill(); g.fillRect(278, HZ - 70, 44, 26); g.beginPath(); g.arc(262, HZ - 54, 11, PI, 0); g.arc(338, HZ - 54, 11, PI, 0); g.fill();
      g.fillStyle = 'rgba(255,190,110,.16)'; g.fillRect(0, HZ - 30, SW, 80);
    },
    londres(g, r) {
      g.fillStyle = vgrad(g, 0, SH, [[0, '#3c4748'], [.5, '#66706c'], [.85, '#8f927f'], [1, '#6c6e60']]); g.fillRect(0, 0, SW, SH);
      clouds(g, r, 30, 20, 400, '#2c3436', .34, 1.6); clouds(g, r, 22, 60, 420, '#a8ac9c', .2, 1.4);
      glow(g, 900, 250, 260, '#e6e2c0', .3);
      skyline(g, r, '#4c5450', 14, 50, 26, 80, .05, '#ffd98a'); skyline(g, r, '#2e3432', 8, 34, 30, 90, .08, '#ffd98a');
      // torre del reloj, cúpula y noria
      const bx = 520; g.fillStyle = '#262b2a'; g.fillRect(bx - 16, HZ - 190, 32, 200); g.fillRect(bx - 20, HZ - 200, 40, 44); g.beginPath(); g.moveTo(bx - 20, HZ - 200); g.lineTo(bx, HZ - 250); g.lineTo(bx + 20, HZ - 200); g.fill(); g.fillStyle = '#f2e6b0'; g.beginPath(); g.arc(bx, HZ - 178, 11, 0, TAU); g.fill(); glow(g, bx, HZ - 178, 44, '#f2e6b0', .5); g.fillStyle = '#262b2a'; g.fillRect(bx + 16, HZ - 70, 240, 80); for (let k = 0; k < 9; k++) g.fillRect(bx + 22 + k * 27, HZ - 84, 6, 18);
      g.beginPath(); g.arc(1350, HZ - 60, 46, PI, 0); g.fill(); g.fillRect(1304, HZ - 60, 92, 70); g.fillRect(1347, HZ - 126, 6, 24);
      g.strokeStyle = '#262b2a'; g.lineWidth = 3; g.beginPath(); g.arc(1700, HZ - 74, 70, 0, TAU); g.stroke(); for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(1700, HZ - 74); g.lineTo(1700 + Math.cos(k * TAU / 12) * 70, HZ - 74 + Math.sin(k * TAU / 12) * 70); g.stroke(); }
      g.fillStyle = 'rgba(190,196,170,.35)'; g.fillRect(0, HZ - 70, SW, 120);
    },
    washington(g, r) {
      g.fillStyle = vgrad(g, 0, SH, [[0, '#1c0a10'], [.35, '#5a1410'], [.7, '#c0401a'], [.88, '#ff9a3a'], [1, '#a84a1a']]); g.fillRect(0, 0, SW, SH);
      clouds(g, r, 26, 30, 330, '#100608', .5, 1.7);
      for (let i = 0; i < 7; i++) { const x = r() * SW, w = r.r(60, 150); wrap(g, x - w, w * 2, xx => { g.fillStyle = vgrad(g, 60, HZ, [[0, 'rgba(14,8,8,0)'], [.5, 'rgba(14,8,8,.55)'], [1, 'rgba(30,10,6,.8)']]); g.beginPath(); g.moveTo(xx + w * .8, HZ); g.bezierCurveTo(xx + w * .2, 300, xx + w * 1.9, 220, xx + w * .6, 60); g.lineTo(xx + w * 1.5, 60); g.bezierCurveTo(xx + w * 2.6, 220, xx + w * 1.0, 300, xx + w * 1.2, HZ); g.fill(); }); glow(g, x, HZ - 6, 150, '#ffb040', .7); }
      skyline(g, r, '#3a100c', 10, 36, 40, 110, 0); skyline(g, r, '#190606', 6, 24, 40, 120, .05, '#ffb040');
      // cúpula y obelisco
      const cx = 760; g.fillStyle = '#190606'; g.fillRect(cx - 150, HZ - 44, 300, 60); g.fillRect(cx - 40, HZ - 84, 80, 44); g.beginPath(); g.ellipse(cx, HZ - 84, 38, 52, 0, PI, 0); g.fill(); g.fillRect(cx - 5, HZ - 156, 10, 26); for (let k = -5; k <= 5; k++) g.fillRect(cx + k * 26 - 3, HZ - 60, 6, 20);
      g.beginPath(); g.moveTo(1560 - 11, HZ + 10); g.lineTo(1560 - 6, HZ - 210); g.lineTo(1560, HZ - 226); g.lineTo(1560 + 6, HZ - 210); g.lineTo(1560 + 11, HZ + 10); g.fill();
      for (let i = 0; i < 160; i++) { g.globalAlpha = r.r(.3, .9); g.fillStyle = '#ffcf70'; const s = r.r(1, 2.6); g.fillRect(r() * SW, r.r(120, HZ), s, s); } g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,140,50,.28)'; g.fillRect(0, HZ - 40, SW, 90);
    },
    tokio(g, r) {
      g.fillStyle = vgrad(g, 0, SH, [[0, '#07041a'], [.45, '#1c0c3c'], [.78, '#5a1a6a'], [.92, '#c0386a'], [1, '#501a4a']]); g.fillRect(0, 0, SW, SH);
      for (let i = 0; i < 240; i++) { g.globalAlpha = r.r(.2, .8); g.fillStyle = '#fff'; const s = r.r(.6, 1.6); g.fillRect(r() * SW, r() * 280, s, s); } g.globalAlpha = 1;
      const mx = 1450, my = 150; glow(g, mx, my, 300, '#ffd0e8', .4); g.fillStyle = '#fff2ea'; g.beginPath(); g.arc(mx, my, 54, 0, TAU); g.fill();
      clouds(g, r, 12, 140, 380, '#3a1650', .4, 1.3);
      skyline(g, r, '#2a1244', 40, 150, 30, 70, .22, '#ff7ab8'); skyline(g, r, '#12081f', 20, 110, 26, 64, .3, '#7ae8ff'); skyline(g, r, '#07040f', 10, 50, 30, 80, .25, '#ffe28a');
      // torre de celosía roja y blanca
      const tx = 420, th = 230; for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 1) / 8, w0 = 46 * (1 - t0) * (1 - t0) + 4, w1 = 46 * (1 - t1) * (1 - t1) + 4; g.fillStyle = k % 2 ? '#e8e2da' : '#d8322a'; poly(g, [tx - w0, HZ - th * t0, tx + w0, HZ - th * t0, tx + w1, HZ - th * t1, tx - w1, HZ - th * t1]); g.fill(); } g.fillStyle = '#d8322a'; g.fillRect(tx - 1.5, HZ - th - 40, 3, 42); glow(g, tx, HZ - th * .5, 130, '#ff5a3a', .35);
      g.fillStyle = 'rgba(255,90,170,.25)'; g.fillRect(0, HZ - 50, SW, 100);
    }
  };
  function sky(id, seed) {
    const c = cv(SW, SH), g = c.getContext('2d'); SKY[id](g, RNG(seed || 7));
    g.fillStyle = vgrad(g, HZ - 4, SH, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]); g.fillRect(0, HZ - 4, SW, SH - HZ + 4);
    return c;
  }

  return { make, sky, P };
})();
