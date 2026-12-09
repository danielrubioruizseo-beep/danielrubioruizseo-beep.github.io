'use strict';
/* Render: trozos de suelo cacheados + entidades por fotograma */
(function () {
  var T = M.T, map = null, TL = M.TILE, A = M.art;
  (M.onMap = M.onMap || []).push(function () { map = M.map; for (var k in chunks) chunks[k].c.width = 0; chunks = {}; });
  var R = M.R = { W: 0, H: 0, dpr: 1 };
  var cv, g, CH = 16 * T, K = 1, CS = 1.6, chunks = {}, frameN = 0, genBudget = 0;
  var INK = '#14162b', LINEA = 'rgba(38,42,70,.4)', COL = []; COL[TL.B] = '#b9ae98'; COL[TL.R] = '#676c7a'; COL[TL.S] = '#ddd6c7'; COL[TL.P] = '#e7dcc2'; COL[TL.G] = '#7dbb5a';
  COL[TL.W] = '#4fa9c9'; COL[TL.D] = '#ead9a6'; COL[TL.L] = '#d6ccb6'; COL[TL.X] = '#4f9150';
  R.COL = COL;

  R.init = function (canvas) { cv = canvas; g = cv.getContext('2d', { alpha: false }); R.resize(); };
  var lowQ = false;
  R.setQuality = function (low) { if (low === lowQ) return; lowQ = low; for (var k in chunks) { chunks[k].c.width = 0; } chunks = {}; if (cv) R.resize(); };
  R.resize = function () {
    R.dpr = Math.min(window.devicePixelRatio || 1, lowQ ? 1.25 : 2);
    CS = lowQ ? 1 : R.dpr >= 2 ? 2 : 1.4;
    var w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    R.W = w; R.H = h; cv.width = Math.round(w * R.dpr); cv.height = Math.round(h * R.dpr);
    var land = w > h * 1.15;   // en horizontal se aleja un poco la cámara: hay poca altura y hace falta ver venir la calle
    R.base = M.clamp(land ? h / 455 : Math.min(w, h) / 410, land ? 0.74 : 0.8, 1.7);
  };

  function ellp(c, x, y, rx, ry, f) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
  /* ---------- Obstáculos de la calzada ---------- */
  function drawHaz(c, haz) {
    haz.forEach(function (h) {
      if (h.k === 'bache') {
        c.fillStyle = 'rgba(25,26,32,.55)'; c.beginPath(); c.ellipse(h.x, h.y, h.r, h.r * 0.72, h.r, 0, 7); c.fill();
        c.fillStyle = 'rgba(15,15,20,.6)'; c.beginPath(); c.ellipse(h.x + 1, h.y + 1, h.r * 0.62, h.r * 0.42, h.r, 0, 7); c.fill();
      } else if (h.k === 'resalto') {
        c.save(); c.translate(h.x, h.y); c.rotate(h.a);
        for (var i = -4; i < 4; i++) { c.fillStyle = (i & 1) ? '#f2c230' : '#2a2c33'; c.fillRect(-5, i * h.w / 4, 10, h.w / 4 + 0.5); }
        c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(-5, -h.w, 10, h.w * 2); c.restore();
      } else if (h.k === 'socavon') {
        ellp(c, h.x, h.y, h.r + 6, h.r + 6, '#6b6257'); ellp(c, h.x, h.y, h.r, h.r, '#16130f'); ellp(c, h.x + 3, h.y + 4, h.r * 0.6, h.r * 0.6, '#050403');
        c.strokeStyle = '#e8641f'; c.lineWidth = 3; c.setLineDash([7, 5]); c.beginPath(); c.arc(h.x, h.y, h.r + 9, 0, 7); c.stroke(); c.setLineDash([]);
      } else if (h.k === 'rampa') {
        c.save(); c.translate(h.x, h.y); c.rotate(h.a);
        c.fillStyle = 'rgba(20,20,40,.3)'; c.fillRect(-26, -h.w / 2 + 5, 60, h.w);
        var gr = c.createLinearGradient(-30, 0, 30, 0); gr.addColorStop(0, '#8d6336'); gr.addColorStop(1, '#e0b060'); c.fillStyle = gr; c.fillRect(-30, -h.w / 2, 60, h.w);
        c.strokeStyle = '#5a3d1e'; c.lineWidth = 2; c.strokeRect(-30, -h.w / 2, 60, h.w);
        c.fillStyle = '#fff'; for (var q = 0; q < 3; q++) { c.beginPath(); c.moveTo(-20 + q * 16, -10); c.lineTo(-10 + q * 16, 0); c.lineTo(-20 + q * 16, 10); c.lineTo(-15 + q * 16, 10); c.lineTo(-5 + q * 16, 0); c.lineTo(-15 + q * 16, -10); c.fill(); }
        c.restore();
      }
    });
  }
  /* ---------- Edificios con volumen: paredes en perspectiva desde el centro de la pantalla, tejado y luces ---------- */
  var ROOF = [
    ['#d9683f', '#c9573a', '#e2794a', '#c4603c', '#d98a5a', '#cf6f45'],
    ['#7b86a8', '#6b7696', '#8d97b6', '#c9623f', '#8089ab'],
    ['#aebfcc', '#b9c2c9', '#d3d8de', '#9fb7c6', '#c2cdc6'],
    ['#c98d5a', '#d9ae78', '#bdb6a6', '#cf7c4c', '#c9623f'],
    ['#d9683f', '#7b86a8', '#e2794a', '#8d97b6', '#c9573a']
  ];
  var FAC = [
    ['#ecdcb8', '#e6c9a8', '#e3b86a', '#f0e6cf', '#d9a98c', '#e8d5a8'],
    ['#e9e2d0', '#d9d3c4', '#efe6d2', '#e2cfb4', '#cfc8ba'],
    ['#9fb4c4', '#b9c2c9', '#8fa8bd', '#d9dcdf', '#a9b7c2'],
    ['#b06a4c', '#c9a27a', '#bb7654', '#a8a39a', '#c48a66'],
    ['#ecdcb8', '#e9e2d0', '#e6c9a8', '#d9d3c4', '#d9a98c']
  ];
  var NEON = ['#ff3fa4', '#2fe6ff', '#3dffb0', '#ffd23f', '#b06bff'], KP = 0.00042, OB = 0.17, plano = false, vis = [], nVis = 0;
  function altura(b) { var h = map.bHeight ? map.bHeight(b) : 70; return Math.min(h, 62 + (h - 62) * 0.42); }
  function prepB(b) {
    var r = M.rng(b.seed), pal = FAC[b.st] || FAC[0], wall = pal[(b.seed >>> 3) % pal.length], roof = M.pick(ROOF[b.st] || ROOF[0], r);
    b.x0 = b.x * T + 4; b.y0 = b.y * T + 4; b.x1 = (b.x + b.w) * T - 4; b.y1 = (b.y + b.h) * T - 4; b.hv = altura(b);
    b.wS = A.shade(wall, 0.04); b.wW = A.shade(wall, -0.08); b.wE = A.shade(wall, -0.28); b.wN = A.shade(wall, -0.36);   // sol de tarde, desde el suroeste
    b.roof = roof; b.rim = A.shade(roof, -0.22); b.rL = A.shade(roof, 0.13); b.rD = A.shade(roof, -0.13);
    var q = r(); b.d = b.st === 2 ? (q < 0.45 ? 1 : q < 0.7 ? 3 : q < 0.85 ? 4 : 2) : (q < 0.58 ? 0 : q < 0.78 ? 1 : q < 0.9 ? 2 : 3);
    b.s = r(); b.lit = r(); b.ok = 1;
  }
  function pared(ax, ay, bx, by, rax, ray, rbx, rby, col, b, luz) {
    var ap = Math.max(Math.abs(rax - ax) + Math.abs(ray - ay), Math.abs(rbx - bx) + Math.abs(rby - by)), n, f, t;
    if (!luz) { g.fillStyle = col; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(rbx, rby); g.lineTo(rax, ray); g.closePath(); g.fill(); }
    if (ap < 6 || lowQ) return;
    n = ap > 27 ? 3 : ap > 15 ? 2 : 1; g.lineWidth = Math.min(3.8, ap / n * 0.42);
    for (f = 1; f <= n; f++) {
      if (luz && M.hash2(b.seed & 1023, f + (col | 0), 3) > 0.66) continue;   // de noche, unas plantas encendidas y otras no
      t = (f - 0.42) / n; g.beginPath(); g.moveTo(ax + (rax - ax) * t, ay + (ray - ay) * t); g.lineTo(bx + (rbx - bx) * t, by + (rby - by) * t); g.stroke();
    }
  }
  /* El tejado se desplaza hacia fuera desde el centro de la pantalla (perspectiva) y un poco hacia arriba (vista ladeada),
     así se ve siempre la fachada sur. Quien quede detrás de un tejado lo vuelve translúcido. */
  function edificio(b, luz, tm, px, py) {
    var cx = view.cx, cy = view.cy, f = plano ? 1 : 1 + b.hv * KP, ob = plano ? 0 : b.hv * OB, x0 = b.x0, y0 = b.y0, x1 = b.x1, y1 = b.y1;
    var rx0 = cx + (x0 - cx) * f, ry0 = cy + (y0 - cy) * f - ob, rx1 = cx + (x1 - cx) * f, ry1 = cy + (y1 - cy) * f - ob, w = rx1 - rx0, h = ry1 - ry0;
    var tapa = !luz && px > Math.min(x0, rx0) - 9 && px < Math.max(x1, rx1) + 9 && py > ry0 - 9 && py < y0 + 5;
    if (tapa) g.globalAlpha = 0.3;
    if (ry0 > y0 + 0.5) pared(x0, y0, x1, y0, rx0, ry0, rx1, ry0, luz ? 1 : b.wN, b, luz);
    if (rx0 > x0 + 0.5) pared(x0, y0, x0, y1, rx0, ry0, rx0, ry1, luz ? 2 : b.wW, b, luz);
    if (rx1 < x1 - 0.5) pared(x1, y0, x1, y1, rx1, ry0, rx1, ry1, luz ? 3 : b.wE, b, luz);
    if (ry1 < y1 - 0.5) pared(x0, y1, x1, y1, rx0, ry1, rx1, ry1, luz ? 4 : b.wS, b, luz);
    if (luz) {   // lo que brilla de noche: neón en la cornisa, lucernarios, balizas y rótulos
      g.setLineDash([]);
      if (b.s < luz.neon && w > 40 && h > 40) { var nc = NEON[(b.seed >>> 5) % 5]; g.strokeStyle = nc; g.globalAlpha = luz.a * 0.22; g.lineWidth = 7; g.strokeRect(rx0 + 2, ry0 + 2, w - 4, h - 4); g.globalAlpha = luz.a * 0.85; g.lineWidth = 1.8; g.strokeRect(rx0 + 2, ry0 + 2, w - 4, h - 4); }
      if (b.d === 3) { g.globalAlpha = luz.a * 0.2; g.fillStyle = '#7fe0ff'; g.fillRect(rx0 + w * 0.3, ry0 + h * 0.36, w * 0.4, h * 0.24); }
      if (b.d === 1 && b.lit < 0.5) { g.globalAlpha = luz.a * 0.7; g.fillStyle = '#ffd68c'; g.fillRect(rx0 + w * 0.2 + 2, ry0 + h * 0.25 + 2, 9, 6); }
      if (b.hv > 100 && Math.sin(tm * 4 + b.s * 30) > 0) { g.globalAlpha = luz.a; g.fillStyle = '#ff2846'; g.beginPath(); g.arc(rx0 + w / 2, ry0 + h / 2, 3.2, 0, 7); g.fill(); }
      if (b.s > 0.3 && b.s < 0.3 + luz.neon * 0.8 && w > 36) { var fk = 0.7 + 0.3 * Math.sin(tm * 9 + b.s * 50) * (Math.sin(tm * 1.7 + b.s * 9) > 0.6 ? 1 : 0.15); g.globalAlpha = luz.a * fk; g.fillStyle = NEON[((b.seed >>> 5) + 2) % 5]; g.fillRect(rx0 + w * 0.2, ry1 - 8, w * 0.45, 4); }
      g.globalAlpha = luz.a * 0.7; g.setLineDash([5, 4]); g.strokeStyle = '#ffc878';
      return;
    }
    g.setLineDash([]);
    g.fillStyle = b.rim; g.fillRect(rx0, ry0, w, h); g.fillStyle = b.roof; g.fillRect(rx0 + 3, ry0 + 3, w - 6, h - 6);
    if (b.d === 0) { g.fillStyle = b.rL; if (w > h) g.fillRect(rx0 + 3, ry0 + 3, w - 6, h / 2 - 3); else g.fillRect(rx0 + 3, ry0 + 3, w / 2 - 3, h - 6); g.fillStyle = b.rD; if (w > h) g.fillRect(rx0 + 5, ry0 + h / 2 - 1, w - 10, 2); else g.fillRect(rx0 + w / 2 - 1, ry0 + 5, 2, h - 10); }
    else if (b.d === 1) { g.fillStyle = '#c9ced4'; g.fillRect(rx0 + w * 0.2, ry0 + h * 0.25, 13, 10); g.fillRect(rx0 + w * 0.6, ry0 + h * 0.6, 10, 10); g.fillStyle = '#8d949c'; g.fillRect(rx0 + w * 0.2 + 2, ry0 + h * 0.25 + 2, 9, 6); }
    else if (b.d === 2) { g.fillStyle = b.rD; for (var q = ry0 + 9; q < ry1 - 6; q += 7) g.fillRect(rx0 + 6, q, w - 12, 2); }
    else if (b.d === 3) { g.fillStyle = '#9fd4e8'; g.fillRect(rx0 + w * 0.3, ry0 + h * 0.36, w * 0.4, h * 0.24); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(rx0 + w * 0.3, ry0 + h * 0.36, w * 0.4, 1.6); }
    else { g.fillStyle = '#6aa85a'; g.fillRect(rx0 + 8, ry0 + 8, w - 16, h - 16); g.fillStyle = '#84bf6a'; g.beginPath(); g.arc(rx0 + w * 0.36, ry0 + h * 0.4, Math.min(w, h) * 0.14, 0, 7); g.arc(rx0 + w * 0.64, ry0 + h * 0.62, Math.min(w, h) * 0.11, 0, 7); g.fill(); }
    if (tapa) g.globalAlpha = 1;
    g.setLineDash([5, 4]); g.strokeStyle = 'rgba(44,58,92,.55)';
  }
  /* ---------- Luz: hora del día, halos y conos precalculados ---------- */
  var halos = {}, cono = null, velo = null, veloK = '', lmap = null, lg = null, lvig = null;
  function halo(col) {
    var h = halos[col]; if (h) return h;
    h = halos[col] = document.createElement('canvas'); h.width = h.height = 96; var c = h.getContext('2d'), gr = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, col); gr.addColorStop(0.35, col + '88'); gr.addColorStop(1, col + '00'); c.fillStyle = gr; c.fillRect(0, 0, 96, 96); return h;
  }
  function faro() {
    if (cono) return cono;
    cono = document.createElement('canvas'); cono.width = 160; cono.height = 120; var c = cono.getContext('2d'), gr = c.createLinearGradient(0, 0, 160, 0);
    gr.addColorStop(0, 'rgba(255,240,190,.34)'); gr.addColorStop(0.5, 'rgba(255,240,190,.12)'); gr.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = gr; for (var k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, 52 - k); c.lineTo(160, 34 - k * 10); c.lineTo(160, 86 + k * 10); c.lineTo(0, 68 + k); c.closePath(); c.fill(); }   // capas para que el borde sea suave
    return cono;
  }
  /* Noche de 0 (día) a 1: diez minutos de día y diez de noche; el cambio dura unos cuarenta segundos */
  R.noche = function (G) {
    if (lowQ || G.luz === 'dia') return 0; if (G.luz === 'noche') return 1;
    var t = G.time % 1200, F = 40;
    return t < 600 - F ? 0 : t < 600 ? (t - 600 + F) / F : t < 1200 - F ? 1 : (1200 - t) / F;
  };
  function tinte(nf) {   // blanco → naranja de atardecer → azul de noche (se multiplica sobre la escena)
    var a = nf < 0.5 ? nf * 2 : 1, b = nf < 0.5 ? 0 : (nf - 0.5) * 2, r = 255 + (255 - 255) * a, gg = 255 + (196 - 255) * a, bb = 255 + (150 - 255) * a;
    r += (96 - r) * b; gg += (106 - gg) * b; bb += (176 - bb) * b; return 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (bb | 0) + ')';
  }
  function farolas(sc) {   // puntos de luz a lo largo de las aceras, alternando de lado (se calculan una vez por sector)
    var out = sc.luces = [], si = map.secIdx(sc.cx, sc.cy), es = si >= 0 && map.edgeIdx[si] ? map.edgeIdx[si] : [], x0 = sc.cx * CH, y0 = sc.cy * CH, k, d, n;
    for (k = 0; k < es.length; k++) {
      var e = es[k]; if (e.tun || e.len < 70) continue;
      for (d = 55 + (e.id % 3) * 20, n = e.id; d < e.len - 30; d += e.cls <= 1 ? 150 : 125, n++) {
        var q = map.edgePos(e, d), sg = n % 2 ? 1 : -1, off = e.peat ? 0 : e.w + Math.abs(e.off || 0) + 2, x = q.x - q.ty * off * sg, y = q.y + q.tx * off * sg;
        if (x >= x0 && x < x0 + CH && y >= y0 && y < y0 + CH) out.push({ x: x, y: y, r: e.cls <= 2 ? 92 : 74 });
      }
    }
    return out;
  }
  var LUZSPR = { bromas: '#b06bff', casa: '#ffc478', casaMia: '#6fb6ff', metro: '#8fd0ff' };

  /* ---------- Trozos de suelo: la ciudad real dibujada como un cómic ---------- */
  function near(a0, a1, b0, b1, m) { return a1 >= b0 - m && a0 <= b1 + m; }
  function trace(c, p) { c.moveTo(p[0].x, p[0].y); for (var q = 1; q < p.length; q++) c.lineTo(p[q].x, p[q].y); }
  function strokeBy(c, list, col, wd, dash) { // traza los tramos agrupados por anchura
    c.strokeStyle = col; c.setLineDash(dash || []);
    var k = 0;
    while (k < list.length) {
      var w = wd(list[k]), j = k; c.lineWidth = w; c.beginPath();
      while (j < list.length && wd(list[j]) === w) { trace(c, list[j].pts); j++; }
      c.stroke(); k = j;
    }
    c.setLineDash([]);
  }
  var SWK = 24;
  function buildChunk(cx, cy, scale, tejados) {
    var CS0 = scale || CS, cvs = document.createElement('canvas'); cvs.width = cvs.height = Math.round(CH * CS0);
    var c = cvs.getContext('2d', { alpha: false }); c.scale(CS0, CS0); c.translate(-cx * CH, -cy * CH);
    var map = M.map, tx0 = cx * map.SEC, ty0 = cy * map.SEC, tx1 = tx0 + map.SEC, ty1 = ty0 + map.SEC, tl = map.tAt;
    var wx0 = cx * CH, wy0 = cy * CH, wx1 = wx0 + CH, wy1 = wy0 + CH, tx, ty, i, sc = map.secAt(cx, cy);
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = COL[TL.X]; c.fillRect(wx0, wy0, CH, CH);
    for (ty = ty0; ty < ty1; ty++) for (tx = tx0; tx < tx1; tx++) {
      var k = tl(tx, ty), x = tx * T, y = ty * T, h = M.hash2(tx, ty, 11);
      c.fillStyle = k === TL.R || k === TL.S ? COL[TL.B] : COL[k]; c.fillRect(x, y, T + 0.5, T + 0.5);
      if (k === TL.G) { if (h < 0.5) { c.fillStyle = h < 0.25 ? 'rgba(255,255,255,.06)' : 'rgba(0,40,0,.07)'; c.beginPath(); c.arc(x + h * 60, y + (h * 7 % 1) * 32, 10 + h * 20, 0, 7); c.fill(); } }
      else if (k === TL.X) { c.fillStyle = h < 0.5 ? '#3b8a46' : '#2a6a36'; c.beginPath(); c.arc(x + 8 + h * 16, y + 8 + (h * 7 % 1) * 16, 12, 0, 7); c.fill(); }
      else if (k === TL.W) { c.fillStyle = 'rgba(255,255,255,.16)'; if (h < 0.6) c.fillRect(x + h * 30, y + (h * 13 % 1) * 28, 12, 2); }
    }
    // parques, plazas y agua con su forma real
    [['parques', '#7dbb5a'], ['plazas', '#e7dcc2'], ['agua', '#4fa9c9']].forEach(function (L) {
      map.polys[L[0]].forEach(function (pl) {
        if (pl.x1 < wx0 - 8 || pl.x0 > wx1 + 8 || pl.y1 < wy0 - 8 || pl.y0 > wy1 + 8) return;
        c.beginPath(); trace(c, pl.p); c.closePath(); c.fillStyle = L[1]; c.fill(); c.strokeStyle = LINEA; c.lineWidth = 2; c.stroke();
        if (L[0] === 'agua') { c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.18)'; for (var q = wy0 + ((pl.y0 | 0) % 26 + 26) % 26; q < wy1; q += 26) c.fillRect(wx0 + (q * 7 % 60), q, 26, 2.5); c.restore(); }
      });
    });
    c.strokeStyle = LINEA; c.lineWidth = 2.5; c.beginPath(); map.costa.forEach(function (p) { trace(c, p); }); c.stroke();
    // calles: tinta, acera, bordillo y asfalto, cada capa de una vez para que los cruces casen
    var si = map.secIdx(cx, cy), es = (si >= 0 && map.edgeIdx[si] ? map.edgeIdx[si].slice() : []).sort(function (a, b) { return (a.w + a.sw) - (b.w + b.sw) || a.w - b.w; });
    var roads = es.filter(function (e) { return !e.peat; }), peat = es.filter(function (e) { return e.peat; });
    strokeBy(c, peat, '#bdb193', function (e) { return 2 * e.w + 19; });
    strokeBy(c, roads, '#a69d8a', function (e) { return 2 * (e.w + Math.abs(e.off || 0) + e.sw) + 4; });
    strokeBy(c, peat, '#e6d9b4', function (e) { return 2 * e.w + 15; });
    strokeBy(c, roads, COL[TL.S], function (e) { return 2 * (e.w + Math.abs(e.off || 0) + e.sw); });
    strokeBy(c, roads, '#8d8779', function (e) { return 2 * (e.w + Math.abs(e.off || 0)) + 3.5; });
    strokeBy(c, roads, COL[TL.R], function (e) { return 2 * (e.w + Math.abs(e.off || 0)); });
    strokeBy(c, peat, 'rgba(120,95,60,.28)', function () { return 2; }, [3, 13]);
    // marcas: eje en doble sentido, carriles en sentido único y flechas
    c.lineCap = 'butt';
    strokeBy(c, roads.filter(function (e) { return !e.oneway && e.cls < 5 && !e.rb; }), 'rgba(255,250,235,.92)', function (e) { return e.cls <= 1 ? 3.2 : 2.4; }, [16, 16]);
    roads.forEach(function (e) {
      if (!e.oneway || e.lanes < 2 || e.rb || e.len < 120) return;
      c.strokeStyle = 'rgba(255,250,235,.8)'; c.lineWidth = 2.2; c.setLineDash([14, 18]); c.beginPath(); trace(c, e.pts); c.stroke(); c.setLineDash([]);
    });
    c.fillStyle = 'rgba(255,250,235,.78)';
    roads.forEach(function (e) {
      if (!e.oneway || e.rb || e.len < 230) return;
      [0.3, 0.72].forEach(function (f) {
        var q = map.edgePos(e, e.len * f); if (q.x < wx0 - 30 || q.x > wx1 + 30 || q.y < wy0 - 30 || q.y > wy1 + 30) return;
        c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.ty, q.tx)); c.beginPath(); c.moveTo(-13, -3); c.lineTo(3, -3); c.lineTo(3, -8.5); c.lineTo(15, 0); c.lineTo(3, 8.5); c.lineTo(3, 3); c.lineTo(-13, 3); c.closePath(); c.fill(); c.restore();
      });
    });
    c.lineCap = 'round';
    // sombras de los edificios (también los de los sectores de arriba y de la izquierda), en una sola pasada para que no se sumen
    c.fillStyle = 'rgba(22,26,52,.3)'; c.beginPath();
    [[0, 0], [-1, 0], [0, 1], [-1, 1]].forEach(function (o) {
      var s2 = map.secIdx(cx + o[0], cy + o[1]) >= 0 ? map.secAt(cx + o[0], cy + o[1]) : null; if (!s2) return;
      s2.builds.forEach(function (b) {
        var x0 = b.x * T + 4, y0 = b.y * T + 4, x1 = (b.x + b.w) * T - 4, y1 = (b.y + b.h) * T - 4, d = 7 + altura(b) * 0.17;
        var e = d * 0.45; if (x1 + d < wx0 || y1 < wy0 || x0 > wx1 || y0 - e > wy1) return;
        c.moveTo(x0, y0); c.lineTo(x0 + d, y0 - e); c.lineTo(x1 + d, y0 - e); c.lineTo(x1 + d, y1 - e); c.lineTo(x1, y1); c.lineTo(x0, y1); c.closePath();
      });
    });
    c.fill('nonzero');
    if (tejados) {   // la vista 3D levanta sus propias paredes y toma de aquí el dibujo de los tejados, vistos a plomo
      var g0 = g, v0x = view.cx, v0y = view.cy; g = c; plano = true;
      sc.builds.forEach(function (b) { if (!b.ok) prepB(b); edificio(b, null, 0, -1e9, -1e9); });
      g = g0; plano = false; view.cx = v0x; view.cy = v0y; c.setLineDash([]);
    }
    // nombres de calles, parques y plazas
    c.font = 'bold 11px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    es.forEach(function (e) {
      if (!e.name || e.rb || e.len < Math.max(170, e.name.length * 8.4 + 40) || (e.cls >= 4 && e.id % 2)) return;
      var q = map.edgePos(e, e.len / 2); if (q.x < wx0 - 150 || q.x > wx1 + 150 || q.y < wy0 - 150 || q.y > wy1 + 150) return;
      var a = Math.atan2(q.ty, q.tx); if (Math.cos(a) < 0) a += Math.PI;
      c.save(); c.translate(q.x, q.y); c.rotate(a); c.fillStyle = e.peat ? 'rgba(110,85,50,.6)' : 'rgba(255,250,235,.7)';
      c.fillText(e.name.toUpperCase().split('').join(' '), 0, e.oneway || e.peat ? 0.5 : -e.lw * 0.5); c.restore();
    });
    ['parques', 'plazas'].forEach(function (kd) {
      map.polys[kd].forEach(function (pl) {
        if (!pl.name || pl.c.x < wx0 - 220 || pl.c.x > wx1 + 220 || pl.c.y < wy0 - 60 || pl.c.y > wy1 + 60 || pl.x1 - pl.x0 < pl.name.length * 7) return;
        c.fillStyle = kd === 'parques' ? 'rgba(20,70,25,.55)' : 'rgba(110,85,50,.6)'; c.font = 'bold ' + (pl.x1 - pl.x0 > 900 ? 17 : 11) + 'px Arial, sans-serif';
        c.fillText(pl.name.toUpperCase().split('').join(' '), pl.c.x, pl.c.y);
      });
    });
    c.textBaseline = 'alphabetic';
    if (sc) { drawHaz(c, sc.haz); sc.lamps.forEach(function (l) { ellp(c, l.x + 2.5, l.y + 3, 3.2, 3.2, 'rgba(22,26,52,.3)'); ellp(c, l.x, l.y, 3, 3, '#3a3f4c'); ellp(c, l.x, l.y, 1.6, 1.6, '#ffe9a8'); }); }
    return cvs;
  }
  // Para otras vistas (3D): devuelve un canvas nuevo del suelo de ese trozo, sin cachear
  R.buildChunkCanvas = function (cx, cy, scale) { return buildChunk(cx, cy, scale || 1, true); };
  function getChunk(cx, cy, force) {
    var k = cx + ',' + cy, ch = chunks[k];
    if (!ch) {
      if (!force && genBudget <= 0) return null;
      genBudget--; ch = chunks[k] = { c: buildChunk(cx, cy), used: frameN };
    }
    ch.used = frameN; return ch;
  }
  R.prewarm = function (x, y, rad) {
    for (var cy = Math.floor((y - rad) / CH); cy <= Math.floor((y + rad) / CH); cy++) for (var cx = Math.floor((x - rad) / CH); cx <= Math.floor((x + rad) / CH); cx++)
      if (map.secIdx(cx, cy) >= 0) getChunk(cx, cy, true);
  };

  /* ---------- Fotograma ---------- */
  var view = R.view = { x0: 0, y0: 0, x1: 0, y1: 0, z: 1 };
  R.setView = function (x, y, half) { view.cx = x; view.cy = y; view.x0 = x - half; view.x1 = x + half; view.y0 = y - half * 1.4; view.y1 = y + half * 1.4; };
  R.toScreen = function (wx, wy) { return { x: (wx - view.cx) * view.z + R.W / 2, y: (wy - view.cy) * view.z + R.H / 2 }; };
  R.toWorld = function (sx, sy) { return { x: (sx - R.W / 2) / view.z + view.cx, y: (sy - R.H / 2) / view.z + view.cy }; };
  function inView(x, y, m) { return x > view.x0 - m && x < view.x1 + m && y > view.y0 - m && y < view.y1 + m; }
  R.inView = inView;

  function drawVehicle(v, G) {
    var sp = A.veh(v.type, v.col), vt = v.vt;
    var z = v.z || 0, zs = 1 + z / 150;
    g.save(); g.translate(v.x, v.y);
    if (z > 0) { g.save(); g.translate(z * 0.5, z * 0.7); g.rotate(v.a); g.fillStyle = 'rgba(15,15,35,.22)'; A.rr(g, -vt.L / 2, -vt.W / 2, vt.L, vt.W, 6); g.fill(); g.restore(); }
    g.rotate(v.a); if (z > 0) g.scale(zs, zs);
    if (!(z > 0)) { g.fillStyle = 'rgba(15,15,35,.3)'; A.rr(g, -vt.L / 2 + 3, -vt.W / 2 + 4, vt.L, vt.W, 5); g.fill(); }
    g.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
    if (v.wreck) { g.fillStyle = 'rgba(18,16,16,.62)'; A.rr(g, -vt.L / 2, -vt.W / 2, vt.L, vt.W, 6); g.fill(); }
    else if (v.hp < 45) { g.fillStyle = 'rgba(18,16,16,' + (0.38 * (1 - v.hp / 45)).toFixed(2) + ')'; A.rr(g, vt.L * 0.18, -vt.W / 2, vt.L * 0.32, vt.W, 5); g.fill(); }
    if (v.type === 'poli') {
      var on = v.siren && ((G.time * 6) | 0) % 2;
      g.fillStyle = v.siren ? (on ? '#ff3b30' : '#3b82ff') : '#8fa3c9'; g.fillRect(-2, -vt.W * 0.3, 4.5, vt.W * 0.3);
      g.fillStyle = v.siren ? (on ? '#3b82ff' : '#ff3b30') : '#c98f8f'; g.fillRect(-2, 0, 4.5, vt.W * 0.3);
      if (v.siren) { g.globalAlpha = 0.22; g.fillStyle = on ? '#ff3b30' : '#3b82ff'; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
    if ((v.type === 'descapotable') && v.driver) { g.fillStyle = v.rider || '#e23b3b'; g.beginPath(); g.ellipse(-vt.L * 0.02, -vt.W * 0.2, 4.4, 5.6, 0, 0, 7); g.fill(); g.fillStyle = '#2b1d14'; g.beginPath(); g.arc(-vt.L * 0.02, -vt.W * 0.2, 3.8, 0, 7); g.fill(); }
    if (vt.forma === 'moto' && v.driver) { g.fillStyle = v.rider || '#30343c'; g.beginPath(); g.ellipse(-2, 0, 4.2, 6, 0, 0, 7); g.fill(); g.fillStyle = v.helmet || '#e8e8e8'; g.beginPath(); g.arc(0, 0, 3.6, 0, 7); g.fill(); g.fillStyle = '#222'; g.fillRect(1.6, -2, 1.6, 4); }
    if (M.X && (v.mancha || v.burb > 0)) M.X.drawVeh(g, v);
    if (v.stun > 0 && v.ai === 'traffic') { g.fillStyle = ((G.time * 5) | 0) % 2 ? '#ffb400' : 'rgba(0,0,0,0)'; g.fillRect(vt.L / 2 - 3, -vt.W / 2, 3, 3); g.fillRect(vt.L / 2 - 3, vt.W / 2 - 3, 3, 3); g.fillRect(-vt.L / 2, -vt.W / 2, 3, 3); g.fillRect(-vt.L / 2, vt.W / 2 - 3, 3, 3); }
    g.restore();
  }
  function bubble(b, z) {
    var s = 1 / z, fs = 12 * s;
    g.font = '700 ' + fs + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    var w = g.measureText(b.t).width + 14 * s, h = 22 * s, x = b.x - w / 2, y = b.y - 20 - h - (1 - Math.min(1, b.life * 4)) * 0;
    g.globalAlpha = Math.min(1, b.life * 3);
    g.fillStyle = 'rgba(20,20,40,.25)'; A.rr(g, x + 1.5 * s, y + 2 * s, w, h, 8 * s); g.fill();
    g.fillStyle = '#fffdf6'; A.rr(g, x, y, w, h, 8 * s); g.fill(); g.lineWidth = 2 * s; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(b.x - 5 * s, y + h - 0.5 * s); g.lineTo(b.x, y + h + 7 * s); g.lineTo(b.x + 5 * s, y + h - 0.5 * s); g.fill();
    g.fillStyle = '#1b1f3b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.t, b.x, y + h / 2 + 0.5 * s);
    g.globalAlpha = 1; g.textBaseline = 'alphabetic';
  }

  R.frame = function (G) {
    frameN++; genBudget = 1;
    var cam = G.cam, z = cam.zoom * R.base, dpr = R.dpr, W = R.W, H = R.H, i, p = G.player;
    view.z = z; view.cx = cam.x; view.cy = cam.y;
    view.x0 = cam.x - W / 2 / z; view.x1 = cam.x + W / 2 / z; view.y0 = cam.y - H / 2 / z; view.y1 = cam.y + H / 2 / z;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = COL[TL.R]; g.fillRect(0, 0, W, H);
    g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
    g.imageSmoothingEnabled = true;
    var cx0 = Math.max(map.SX0, Math.floor(view.x0 / CH)), cx1 = Math.min(map.SX1 - 1, Math.floor(view.x1 / CH)), cy0 = Math.max(map.SY0, Math.floor(view.y0 / CH)), cy1 = Math.min(map.SY1 - 1, Math.floor(view.y1 / CH)), cx, cy;
    for (cy = cy0; cy <= cy1; cy++) for (cx = cx0; cx <= cx1; cx++) {
      var ch = getChunk(cx, cy);
      if (ch) g.drawImage(ch.c, cx * CH, cy * CH, CH + 0.6, CH + 0.6);
      else { g.fillStyle = COL[TL.B]; g.fillRect(cx * CH, cy * CH, CH, CH); }
    }
    if (genBudget > 0) { // adelanta los trozos hacia los que nos movemos
      var lx = (G.cam.vx || 0) * 1.4, ly = (G.cam.vy || 0) * 1.4;
      var px0 = Math.max(map.SX0, Math.floor((view.x0 + Math.min(0, lx)) / CH)), px1 = Math.min(map.SX1 - 1, Math.floor((view.x1 + Math.max(0, lx)) / CH)), py0 = Math.max(map.SY0, Math.floor((view.y0 + Math.min(0, ly)) / CH)), py1 = Math.min(map.SY1 - 1, Math.floor((view.y1 + Math.max(0, ly)) / CH));
      for (cy = py0; cy <= py1 && genBudget > 0; cy++) for (cx = px0; cx <= px1 && genBudget > 0; cx++) getChunk(cx, cy);
    }
    var keys = Object.keys(chunks), maxC = (cx1 - cx0 + 2) * (cy1 - cy0 + 2) + 4;
    if (keys.length > maxC) { keys.sort(function (a, b) { return chunks[a].used - chunks[b].used; }); for (i = 0; i < keys.length - maxC; i++) { chunks[keys[i]].c.width = 0; delete chunks[keys[i]]; } }

    // ruta GPS
    if (G.gps && G.gps.length > 1) {
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 15; g.beginPath(); g.moveTo(G.gps[0].x, G.gps[0].y); for (i = 1; i < G.gps.length; i++) g.lineTo(G.gps[i].x, G.gps[i].y); g.stroke();
      g.strokeStyle = 'rgba(214,40,120,.8)'; g.lineWidth = 9; g.stroke();
    }
    // sigue al dedo: camino que va a tomar el coche y diana bajo el dedo
    if (G.fing && p.veh) {
      var fg = G.fing, fp = fg.pts;
      g.lineJoin = 'round'; g.lineCap = 'round';
      if (fp && fp.length) {
        g.setLineDash([2, 22]); g.lineWidth = 9; g.strokeStyle = 'rgba(20,22,43,.55)'; g.beginPath(); g.moveTo(fg.vx, fg.vy); for (i = 0; i < fp.length; i++) g.lineTo(fp[i].x, fp[i].y); g.stroke();
        g.lineWidth = 6; g.strokeStyle = '#ffd60a'; g.stroke(); g.setLineDash([]);
        var fe = fp[fp.length - 1]; g.fillStyle = 'rgba(255,214,10,.3)'; g.beginPath(); g.arc(fe.x, fe.y, 20 + Math.sin(G.time * 7) * 3, 0, 7); g.fill(); g.strokeStyle = '#14162b'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffd60a'; g.beginPath(); g.arc(fe.x, fe.y, 7, 0, 7); g.fill();
      } else { g.setLineDash([2, 22]); g.lineWidth = 6; g.strokeStyle = 'rgba(255,214,10,.8)'; g.beginPath(); g.moveTo(fg.vx, fg.vy); g.lineTo(fg.x, fg.y); g.stroke(); g.setLineDash([]); }
    }
    // flecha del giro pedido (o del que toca) en el próximo cruce
    if (G.nav && (G.nav.turn || G.nav.kind !== 'S') && G.nav.rem < 520 && inView(G.nav.x, G.nav.y, 120)) {
      var nvh = G.nav, pend = !!nvh.turn && nvh.turn === nvh.kind;
      g.save(); g.translate(nvh.x, nvh.y); g.rotate(nvh.a); g.globalAlpha = 0.82;
      g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#14162b'; g.fillStyle = pend ? '#ffd60a' : '#fffaf0';
      g.beginPath(); g.moveTo(-34, -11); g.lineTo(16, -11); g.lineTo(16, -26); g.lineTo(52, 0); g.lineTo(16, 26); g.lineTo(16, 11); g.lineTo(-34, 11); g.closePath(); g.stroke(); g.fill();
      g.restore(); g.globalAlpha = 1;
    }
    // marcadores en el suelo
    for (i = 0; i < G.markers.length; i++) {
      var mk = G.markers[i]; if (!inView(mk.x, mk.y, 120)) continue;
      var pr = (G.time * 1.6 + i * 0.3) % 1, rad = mk.r || 34;
      g.fillStyle = mk.col; g.globalAlpha = 0.22; g.beginPath(); g.arc(mk.x, mk.y, rad, 0, 7); g.fill();
      g.globalAlpha = 0.9; g.strokeStyle = mk.col; g.lineWidth = 3.5; g.beginPath(); g.arc(mk.x, mk.y, rad, 0, 7); g.stroke();
      g.globalAlpha = 1 - pr; g.lineWidth = 2.5; g.beginPath(); g.arc(mk.x, mk.y, rad + pr * 22, 0, 7); g.stroke(); g.globalAlpha = 1;
    }
    // mobiliario y palomas
    for (i = 0; i < G.props.length; i++) {
      var o = G.props[i]; if (!inView(o.x, o.y, 40)) continue;
      var ps = A.prop(o.k, o.c);
      g.save(); g.translate(o.x, o.y); g.rotate(o.a || 0); g.drawImage(ps.c, -ps.w * 0.6, -ps.h * 0.6, ps.w * 1.2, ps.h * 1.2); g.restore();
    }
    for (i = 0; i < G.pigeons.length; i++) {
      var pg = G.pigeons[i]; if (!inView(pg.x, pg.y, 20)) continue;
      var fl = pg.fly > 0, sc = fl ? 1 + pg.fly * 1.2 : 1;
      g.globalAlpha = fl ? Math.max(0, 1 - pg.fly * 0.9) : 1;
      if (fl) { g.fillStyle = '#9aa0aa'; var wv = Math.sin(G.time * 30 + i) * 3 * sc; g.beginPath(); g.ellipse(pg.x, pg.y, 2.5 * sc, 5 * sc + wv, pg.a, 0, 7); g.fill(); }
      g.fillStyle = '#7d838e'; g.beginPath(); g.ellipse(pg.x, pg.y, 3.2 * sc, 2.1 * sc, pg.a, 0, 7); g.fill();
      g.fillStyle = '#5a606b'; g.beginPath(); g.arc(pg.x + Math.cos(pg.a) * 3 * sc, pg.y + Math.sin(pg.a) * 3 * sc, 1.3 * sc, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    // cajas de petardos
    if (G.pickups) for (i = 0; i < G.pickups.length; i++) {
      var pk = G.pickups[i]; if (pk.t > 0 || !inView(pk.x, pk.y, 30)) continue;
      var pim = A.pickup(), pb = 1 + Math.sin(G.time * 5 + i) * 0.08;
      g.fillStyle = 'rgba(255,214,10,.28)'; g.beginPath(); g.arc(pk.x, pk.y, 21 + Math.sin(G.time * 5 + i) * 3, 0, 7); g.fill();
      g.drawImage(pim.c, pk.x - 15 * pb, pk.y - 15 * pb, 30 * pb, 30 * pb);
    }
    // peatones y jugador a pie
    for (i = 0; i < G.peds.length; i++) { var pd = G.peds[i]; if (inView(pd.x, pd.y, 20)) A.drawPed(g, pd.x, pd.y, pd.a, pd.look, pd.walk, 1.25 * (pd.jump > 0 ? 1 + Math.sin(pd.jump * Math.PI) * 0.35 : 1)); }
    if (!p.veh && !p.hidden) {
      g.strokeStyle = 'rgba(255,214,10,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 14 + Math.sin(G.time * 4) * 1.4, 0, 7); g.stroke();
      A.drawPed(g, p.x, p.y, p.a, p.look, p.walk, 1.4);
    }
    if (M.X) M.X.drawSuelo(g, inView);
    // vehículos
    for (i = 0; i < G.vehicles.length; i++) { var v = G.vehicles[i]; if (inView(v.x, v.y, 70)) drawVehicle(v, G); }
    // árboles
    var tm = 34, bm = 80, sx0 = Math.max(map.SX0, Math.floor((view.x0 - bm) / CH)), sx1 = Math.min(map.SX1 - 1, Math.floor((view.x1 + bm) / CH)), sy0 = Math.max(map.SY0, Math.floor((view.y0 - bm) / CH)), sy1 = Math.min(map.SY1 - 1, Math.floor((view.y1 + 300) / CH));
    var tall = [], secs = [], nf = R.noche(G), kT = 1 + 26 * KP;
    G.noche = nf; nVis = 0;
    for (cy = sy0; cy <= sy1; cy++) for (cx = sx0; cx <= sx1; cx++) {
      var s = map.secAt(cx, cy), tr = s.trees, bs = s.builds; secs.push(s);
      for (i = 0; i < tr.length; i++) {
        var t = tr[i]; if (!inView(t.x, t.y, tm)) continue;
        var ts = A.tree(t.k), sz = 56 * t.r / 22 * kT, dd = Math.hypot(t.x - p.x, t.y - p.y), ttx = cam.x + (t.x - cam.x) * kT, tty = cam.y + (t.y - cam.y) * kT - 26 * OB;
        g.fillStyle = 'rgba(22,26,52,.22)'; g.beginPath(); g.arc(t.x + 9, t.y - 3, t.r * 0.95, 0, 7); g.fill();
        g.globalAlpha = dd < t.r + 16 ? 0.35 : 0.92;
        g.drawImage(ts.c, ttx - sz / 2, tty - sz / 2, sz, sz); g.globalAlpha = 1;
      }
      for (i = 0; i < bs.length; i++) {
        var bd = bs[i]; if (!bd.ok) prepB(bd);
        if (bd.x1 < view.x0 - bm || bd.x0 > view.x1 + bm || bd.y1 < view.y0 - bm || bd.y0 > view.y1 + bm) continue;
        bd.dc = bd.y1 - 0.25 * Math.abs((bd.x0 + bd.x1) / 2 - cam.x); vis[nVis++] = bd;
      }
      for (i = 0; i < s.sprites.length; i++) tall.push(s.sprites[i]);
    }
    // edificios: de arriba abajo y de los lados hacia el centro, para que cada uno tape a los que tiene detrás
    vis.length = nVis; vis.sort(function (a, b) { return a.dc - b.dc; });
    g.setLineDash([5, 4]); g.strokeStyle = 'rgba(44,58,92,.55)';
    for (i = 0; i < nVis; i++) edificio(vis[i], null, G.time, p.x, p.y);
    g.setLineDash([]);
    // monumentos
    tall.sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < tall.length; i++) {
      var sp = tall[i], im = A.sprite(sp.key); if (!im) continue;
      var k2 = sp.sc || 1;
      if (sp.x + im.w * k2 / 2 < view.x0 || sp.x - im.w * k2 / 2 > view.x1 || sp.y + 40 < view.y0 || sp.y - im.hh * k2 > view.y1) continue;
      var behind = im.hh > 70 && p.x > sp.x - im.w * k2 / 2 - 6 && p.x < sp.x + im.w * k2 / 2 + 6 && p.y < sp.y - 4 && p.y > sp.y - im.hh * k2 - 6;
      g.globalAlpha = behind ? 0.3 : 1;
      g.drawImage(im.c, sp.x - im.ax * k2, sp.y - im.ay * k2, im.w * k2, im.h * k2);
    }
    g.globalAlpha = 1;
    if (G.helis) for (i = 0; i < G.helis.length; i++) {
      var he = G.helis[i]; if (!inView(he.x, he.y, 160)) continue;
      var hi = A.heli();
      g.save(); g.translate(he.x + 46, he.y + 70); g.rotate(he.a); g.fillStyle = 'rgba(15,15,35,.22)'; g.beginPath(); g.ellipse(0, 0, 42, 16, 0, 0, 7); g.fill(); g.restore();
      g.save(); g.translate(he.x, he.y); g.rotate(he.a); g.drawImage(hi.c, -52, -23 * 1.3, 90 * 1.3, 46 * 1.3);
      g.rotate(he.rot); g.fillStyle = 'rgba(40,44,54,.55)'; g.fillRect(-62, -2.5, 124, 5); g.fillRect(-2.5, -62, 5, 124); g.restore();
      g.globalAlpha = 0.16; g.fillStyle = '#fff3b8'; g.beginPath(); g.arc(he.tx || he.x, he.ty || he.y, 46, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    /* --- luz: la escena se oscurece con la hora y encima se suman las luces --- */
    if (!lowQ && nf < 1) {   // de día, un baño cálido arriba y frío abajo, como una maqueta bajo un foco
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (veloK !== W + 'x' + H) { veloK = W + 'x' + H; velo = g.createLinearGradient(0, 0, W, H); velo.addColorStop(0, 'rgba(255,214,150,.12)'); velo.addColorStop(1, 'rgba(40,50,110,.15)'); }
      g.globalAlpha = 1 - nf; g.fillStyle = velo; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
    }
    if (nf > 0.01) {
      /* Mapa de luz a un cuarto de resolución: penumbra de fondo y, sumados, los focos. Se multiplica sobre la escena,
         así lo iluminado recupera su color de día. Sale mucho más barato que pintar cada halo a tamaño real. */
      var la = Math.min(1, Math.max(0, (nf - 0.3) * 1.6)),   // las luces se encienden cuando ya ha caído la tarde
           hl = halo('#ffc478'), j, LS = 0.25, lw = Math.ceil(W * LS), lh = Math.ceil(H * LS);
      if (!lmap || lmap.width !== lw || lmap.height !== lh) { lmap = document.createElement('canvas'); lmap.width = lw; lmap.height = lh; lg = lmap.getContext('2d'); lvig = lg.createRadialGradient(lw / 2, lh / 2, lh * 0.28, lw / 2, lh / 2, lh * 0.78); lvig.addColorStop(0, 'rgba(8,6,24,0)'); lvig.addColorStop(1, 'rgba(8,6,24,.5)'); }
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.fillStyle = tinte(nf); lg.fillRect(0, 0, lw, lh);
      lg.setTransform(z * LS, 0, 0, z * LS, LS * (W / 2 - cam.x * z), LS * (H / 2 - cam.y * z)); lg.globalCompositeOperation = 'lighter';
      // farolas y escaparates
      for (j = 0; j < secs.length; j++) {
        var ls = secs[j].luces || farolas(secs[j]), lsp = secs[j].sprites;
        lg.globalAlpha = la * 0.62;
        for (i = 0; i < ls.length; i++) { var lr = ls[i].r; if (inView(ls[i].x, ls[i].y, lr)) lg.drawImage(hl, ls[i].x - lr, ls[i].y - lr, lr * 2, lr * 2); }
        lg.globalAlpha = la * 0.7;
        for (i = 0; i < lsp.length; i++) { var lc = LUZSPR[lsp[i].key]; if (lc && inView(lsp[i].x, lsp[i].y, 90)) lg.drawImage(halo(lc), lsp[i].x - 80, lsp[i].y - 96, 160, 160); }
      }
      // faros y sirenas
      var fc = faro(), hr = halo('#ff2846');
      for (i = 0; i < G.vehicles.length; i++) {
        var lv = G.vehicles[i]; if (lv.wreck || !(lv === p.veh || lv.ai === 'traffic' || lv.ai === 'police') || !inView(lv.x, lv.y, 190)) continue;
        var lL = lv.vt.L / 2, lk = lv.vt.W / 20;
        lg.save(); lg.translate(lv.x, lv.y); lg.rotate(lv.a); lg.globalAlpha = la * 0.85; lg.drawImage(fc, lL - 3, -60 * lk, 160, 120 * lk); lg.restore();
        if (lv.siren) { lg.globalAlpha = la * 0.8; lg.drawImage(halo(((G.time * 6) | 0) % 2 ? '#ff3b30' : '#3b82ff'), lv.x - 90, lv.y - 90, 180, 180); }
      }
      if (G.pickups) { lg.globalAlpha = la * 0.6; for (i = 0; i < G.pickups.length; i++) if (!(G.pickups[i].t > 0) && inView(G.pickups[i].x, G.pickups[i].y, 50)) lg.drawImage(halo('#ffd23f'), G.pickups[i].x - 40, G.pickups[i].y - 40, 80, 80); }
      for (i = 0; i < G.markers.length; i++) { var lm = G.markers[i]; if (!inView(lm.x, lm.y, 120)) continue; var lmr = (lm.r || 34) * 1.7; lg.globalAlpha = la * 0.5; lg.drawImage(hl, lm.x - lmr, lm.y - lmr, lmr * 2, lmr * 2); }
      if (!p.veh && !p.hidden) { lg.globalAlpha = la * 0.6; lg.drawImage(hl, p.x - 54, p.y - 54, 108, 108); }
      // las explosiones y el fuego iluminan
      if (G.parts) for (i = 0; i < G.parts.length; i++) { var lp = G.parts[i]; if (lp.r < 10 || lp.col === '#3a3a40' || !inView(lp.x, lp.y, 120)) continue; lg.globalAlpha = la * 0.7 * Math.max(0, Math.min(1, lp.life / lp.max)); lg.drawImage(halo('#ff9d2e'), lp.x - lp.r * 2.6, lp.y - lp.r * 2.6, lp.r * 5.2, lp.r * 5.2); }
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = nf; lg.fillStyle = lvig; lg.fillRect(0, 0, lw, lh);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(lmap, 0, 0, lw, lh, 0, 0, W * dpr, H * dpr);
      /* Encima, a tamaño real y sumando, lo que emite luz propia */
      g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
      g.globalCompositeOperation = 'lighter';
      for (i = 0; i < G.vehicles.length; i++) {
        lv = G.vehicles[i]; if (lv.wreck || !(lv === p.veh || lv.ai === 'traffic' || lv.ai === 'police') || !inView(lv.x, lv.y, 60)) continue;
        lL = lv.vt.L / 2 + 3; g.globalAlpha = la * 0.6; g.drawImage(hr, lv.x - Math.cos(lv.a) * lL - 22, lv.y - Math.sin(lv.a) * lL - 22, 44, 44);
      }
      // ventanas encendidas, neones y balizas
      var lz = { a: la, neon: ({ tokio: 0.6, nuevayork: 0.5, londres: 0.34 })[G.ciudad] || 0.3 };
      g.globalAlpha = la * 0.7; g.setLineDash([5, 4]); g.strokeStyle = '#ffc878';
      for (i = 0; i < nVis; i++) edificio(vis[i], lz, G.time, 0, 0);
      g.setLineDash([]);
      // la ruta, los círculos de misión y las cajas brillan
      g.lineJoin = 'round'; g.lineCap = 'round';
      if (G.gps && G.gps.length > 1) { g.globalAlpha = la * 0.45; g.strokeStyle = '#ff3fa4'; g.lineWidth = 7; g.beginPath(); g.moveTo(G.gps[0].x, G.gps[0].y); for (i = 1; i < G.gps.length; i++) g.lineTo(G.gps[i].x, G.gps[i].y); g.stroke(); }
      for (i = 0; i < G.markers.length; i++) { lm = G.markers[i]; if (!inView(lm.x, lm.y, 120)) continue; g.globalAlpha = la * 0.5; g.strokeStyle = lm.col; g.lineWidth = 4; g.beginPath(); g.arc(lm.x, lm.y, lm.r || 34, 0, 7); g.stroke(); }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    // disparos y cohetes
    if (G.shots) for (i = 0; i < G.shots.length; i++) {
      var sh = G.shots[i]; if (!inView(sh.x, sh.y, 40)) continue;
      g.save(); g.translate(sh.x, sh.y); g.rotate(sh.a);
      if (M.X && M.X.drawShot(g, sh)) { }
      else if (sh.k === 'bala') { g.fillStyle = 'rgba(255,240,150,.95)'; g.fillRect(-9, -1.4, 14, 2.8); g.fillStyle = 'rgba(255,200,60,.4)'; g.fillRect(-22, -1, 14, 2); }
      else { g.fillStyle = sh.mine ? '#e23b3b' : '#5a5f6a'; A.rr(g, -9, -3.5, 16, 7, 3); g.fill(); g.fillStyle = '#f4d21f'; g.beginPath(); g.moveTo(7, -3.5); g.lineTo(13, 0); g.lineTo(7, 3.5); g.fill(); g.fillStyle = 'rgba(255,160,40,.9)'; g.beginPath(); g.moveTo(-9, -3); g.lineTo(-20 - Math.random() * 8, 0); g.lineTo(-9, 3); g.fill(); }
      g.restore();
    }
    if (G.parts) for (i = 0; i < G.parts.length; i++) {
      var pt = G.parts[i]; if (!inView(pt.x, pt.y, 60)) continue;
      g.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.max)) * (pt.al || 0.8); g.fillStyle = pt.col;
      g.beginPath(); g.arc(pt.x, pt.y - (pt.z || 0) * 0.5, pt.r * (pt.grow ? 1 + (1 - pt.life / pt.max) * pt.grow : 1), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    if (M.X) M.X.drawFx(g, inView);
    // objetivo de subirse
    if (G.hint && G.hint.veh) {
      var hv = G.hint.veh; g.strokeStyle = '#ffd60a'; g.lineWidth = 2.5; g.setLineDash([7, 5]); g.lineDashOffset = -G.time * 30;
      g.beginPath(); g.arc(hv.x, hv.y, hv.vt.L * 0.62, 0, 7); g.stroke(); g.setLineDash([]);
    }
    // iconos de marcadores
    g.textAlign = 'center';
    for (i = 0; i < G.markers.length; i++) {
      mk = G.markers[i]; if (!inView(mk.x, mk.y, 120)) continue;
      var bob = Math.sin(G.time * 3 + i) * 3, s2 = 1 / z;
      g.fillStyle = mk.col; g.beginPath(); g.arc(mk.x, mk.y - 30 * s2 + bob, 15 * s2, 0, 7); g.fill();
      g.beginPath(); g.moveTo(mk.x - 8 * s2, mk.y - 20 * s2 + bob); g.lineTo(mk.x, mk.y - 6 * s2 + bob); g.lineTo(mk.x + 8 * s2, mk.y - 20 * s2 + bob); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(mk.x, mk.y - 30 * s2 + bob, 11.5 * s2, 0, 7); g.fill();
      g.font = (15 * s2) + 'px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#1b1f3b';
      g.fillText(mk.icon, mk.x, mk.y - 29 * s2 + bob); g.textBaseline = 'alphabetic';
    }
    // bocadillos y textos flotantes
    for (i = 0; i < G.bubbles.length; i++) if (inView(G.bubbles[i].x, G.bubbles[i].y, 100)) bubble(G.bubbles[i], z);
    for (i = 0; i < G.floats.length; i++) {
      var fl2 = G.floats[i], fz = (fl2.big ? 17 : 13) / z;
      g.font = '800 ' + fz + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.globalAlpha = Math.min(1, fl2.life * 2);
      if (fl2.pow) { var pr2 = fz * 1.9 * (1 + (1.3 - fl2.life) * 0.25); g.fillStyle = fl2.pow; g.strokeStyle = INK; g.lineWidth = 3 / z; g.beginPath(); for (var q8 = 0; q8 < 20; q8++) { var a8 = q8 / 20 * M.TAU + fl2.x, r8 = pr2 * (q8 % 2 ? 0.62 : 1.05); g.lineTo(fl2.x + Math.cos(a8) * r8 * 1.25, fl2.y - fz * 0.35 + Math.sin(a8) * r8 * 0.8); } g.closePath(); g.fill(); g.stroke(); }
      g.lineWidth = 3.5 / z; g.strokeStyle = 'rgba(20,20,40,.85)'; g.strokeText(fl2.t, fl2.x, fl2.y); g.fillStyle = fl2.col || '#ffd60a'; g.fillText(fl2.t, fl2.x, fl2.y);
    }
    g.globalAlpha = 1;

    /* --- espacio de pantalla --- */
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // flechas hacia objetivos fuera de pantalla
    for (i = 0; i < G.markers.length; i++) {
      mk = G.markers[i]; if (!mk.arrow) continue;
      var sp2 = R.toScreen(mk.x, mk.y), m = 46, top = G.safeTop || 96, bot = G.safeBot || 110;
      if (sp2.x > m && sp2.x < W - m && sp2.y > top && sp2.y < H - bot) continue;
      var dx = sp2.x - W / 2, dy = sp2.y - H / 2, an = Math.atan2(dy, dx), k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (dy < 0 ? (H / 2 - top) : (H / 2 - bot)) / Math.abs(dy || 1e-6));
      var ex = W / 2 + dx * k, ey = H / 2 + dy * k;
      g.save(); g.translate(ex, ey);
      g.fillStyle = mk.col; g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill();
      g.rotate(an); g.beginPath(); g.moveTo(17, -9); g.lineTo(31, 0); g.lineTo(17, 9); g.fill(); g.rotate(-an);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill();
      g.font = '17px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1b1f3b'; g.fillText(mk.icon, 0, 1);
      var dm = Math.round(Math.hypot(mk.x - p.x, mk.y - p.y) / 10) * 10 / 4 | 0;
      g.font = '800 11px system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(20,20,40,.8)'; g.strokeText(dm + ' m', 0, 30); g.fillStyle = '#fff'; g.fillText(dm + ' m', 0, 30);
      g.restore(); g.textBaseline = 'alphabetic';
    }
    // mando táctil flotante
    var st = M.input && M.input.stick;
    if (st && st.active && st.touch && !G.dedo && !G.pulg && !(G.guiado && p.veh && G.nav)) {
      g.globalAlpha = 0.28; g.fillStyle = '#fff'; g.beginPath(); g.arc(st.ox, st.oy, 52, 0, 7); g.fill();
      g.globalAlpha = 0.5; g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(st.ox, st.oy, 52, 0, 7); g.stroke();
      g.globalAlpha = 0.85; g.fillStyle = '#ffd60a'; g.beginPath(); g.arc(st.ox + st.dx * 52, st.oy + st.dy * 52, 21, 0, 7); g.fill();
      g.globalAlpha = 1;
    }
    // destino del toque (auto-andar)
    if (p.auto && !p.veh) {
      var as = R.toScreen(p.auto.x, p.auto.y); g.strokeStyle = 'rgba(255,214,10,.9)'; g.lineWidth = 2.5; g.beginPath(); g.arc(as.x, as.y, 9 + Math.sin(G.time * 8) * 2, 0, 7); g.stroke();
    }
    if (G.fade > 0) { g.fillStyle = 'rgba(15,16,32,' + G.fade + ')'; g.fillRect(0, 0, W, H); }
  };
})();
