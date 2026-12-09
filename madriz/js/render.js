'use strict';
/* Render: trozos de suelo cacheados + entidades por fotograma */
(function () {
  var T = M.T, map = null, TL = M.TILE, A = M.art;
  (M.onMap = M.onMap || []).push(function () { map = M.map; for (var k in chunks) chunks[k].c.width = 0; chunks = {}; });
  var R = M.R = { W: 0, H: 0, dpr: 1 };
  var cv, g, CH = 16 * T, K = 1, CS = 1.6, chunks = {}, frameN = 0, genBudget = 0;
  var INK = '#14162b', COL = []; COL[TL.B] = '#e8a070'; COL[TL.R] = '#474b63'; COL[TL.S] = '#f1e4c2'; COL[TL.P] = '#ffe9b0'; COL[TL.G] = '#74c44e';
  COL[TL.W] = '#3fb0e6'; COL[TL.D] = '#f3cf78'; COL[TL.L] = '#d9cba6'; COL[TL.X] = '#2f7a3c';
  R.COL = COL;

  R.init = function (canvas) { cv = canvas; g = cv.getContext('2d', { alpha: false }); R.resize(); };
  var lowQ = false;
  R.setQuality = function (low) { if (low === lowQ) return; lowQ = low; for (var k in chunks) { chunks[k].c.width = 0; } chunks = {}; if (cv) R.resize(); };
  R.resize = function () {
    R.dpr = Math.min(window.devicePixelRatio || 1, lowQ ? 1.25 : 2);
    CS = lowQ ? 1 : R.dpr >= 2 ? 2 : 1.4;
    var w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    R.W = w; R.H = h; cv.width = Math.round(w * R.dpr); cv.height = Math.round(h * R.dpr);
    R.base = M.clamp(Math.min(w, h) / 410, 0.8, 1.7);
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
  /* ---------- Edificios ---------- */
  var ROOF = [
    ['#f0683c', '#e2572b', '#ff8a4c', '#d9502e', '#ff9d5c', '#ec7440'],
    ['#6f7fb0', '#5c6c9c', '#8794c0', '#f0683c', '#7785b3'],
    ['#9ad0e6', '#b9c6d8', '#d8dde6', '#7fc0dc', '#c5d3c9'],
    ['#e39a5a', '#f0bf78', '#c9c2b2', '#e8854c', '#f0683c'],
    ['#f0683c', '#6f7fb0', '#ff8a4c', '#8794c0', '#e2572b']
  ];
  var RIM = ['#fff1cf', '#ffe0b8', '#ffd27a', '#fff6e0', '#ffc9a8', '#ffe9b8'];
  function drawBuilding(c, b) {
    var r = M.rng(b.seed), x = b.x * T, y = b.y * T, w = b.w * T, h = b.h * T;
    var col = M.pick(ROOF[b.st], r), rim = b.st === 2 ? '#d9dcdf' : M.pick(RIM, r), flat = b.st === 2 || (b.st === 3 && r() < 0.6) || r() < 0.15;
    c.fillStyle = rim; c.fillRect(x, y, w, h);
    c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(x + 1, y + 1, w - 2, h - 2);
    var i = 5, rx = x + i, ry = y + i, rw = w - i * 2, rh = h - i * 2;
    if (flat) {
      c.fillStyle = col; c.fillRect(rx, ry, rw, rh);
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.strokeRect(rx + 2.5, ry + 2.5, rw - 5, rh - 5);
      var n = 1 + (r() * 3 | 0);
      for (var k = 0; k < n; k++) { var ax = rx + 8 + r() * (rw - 30), ay = ry + 8 + r() * (rh - 26); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(ax + 2, ay + 2, 12, 9); c.fillStyle = '#dfe2e6'; c.fillRect(ax, ay, 12, 9); c.fillStyle = '#9aa0a8'; c.fillRect(ax + 2, ay + 2, 8, 5); }
      if (r() < 0.3 && rw > 60 && rh > 50) { var sx = rx + 10 + r() * (rw - 60), sy = ry + 10 + r() * (rh - 40); c.fillStyle = '#27415f'; c.fillRect(sx, sy, 40, 22); c.strokeStyle = 'rgba(255,255,255,.35)'; for (k = 1; k < 4; k++) { c.beginPath(); c.moveTo(sx + k * 10, sy); c.lineTo(sx + k * 10, sy + 22); c.stroke(); } }
      if (b.st === 1 && r() < 0.12 && rw > 70 && rh > 60) { c.fillStyle = '#eae4d6'; c.fillRect(rx + rw / 2 - 26, ry + rh / 2 - 16, 52, 32); c.fillStyle = '#5cc4e0'; c.fillRect(rx + rw / 2 - 20, ry + rh / 2 - 10, 40, 20); }
    } else {
      var m = Math.min(rw, rh) / 2, lt = A.shade(col, 0.14), dk = A.shade(col, -0.16), md = A.shade(col, -0.06);
      c.fillStyle = lt; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + rw, ry); c.lineTo(rx + rw - m, ry + m); c.lineTo(rx + m, ry + m); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + m, ry + m); c.lineTo(rx + m, ry + rh - m); c.lineTo(rx, ry + rh); c.fill();
      c.fillStyle = md; c.beginPath(); c.moveTo(rx + rw, ry); c.lineTo(rx + rw, ry + rh); c.lineTo(rx + rw - m, ry + rh - m); c.lineTo(rx + rw - m, ry + m); c.fill();
      c.fillStyle = dk; c.beginPath(); c.moveTo(rx, ry + rh); c.lineTo(rx + m, ry + rh - m); c.lineTo(rx + rw - m, ry + rh - m); c.lineTo(rx + rw, ry + rh); c.fill();
      if (b.w >= 4 && b.h >= 4 && r() < 0.6) { // patio interior
        var pw = rw * 0.34, ph = rh * 0.34, px = rx + (rw - pw) / 2, py = ry + (rh - ph) / 2;
        c.fillStyle = rim; c.fillRect(px - 2, py - 2, pw + 4, ph + 4); c.fillStyle = '#6b5a4c'; c.fillRect(px, py, pw, ph); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px, py, pw, ph * 0.4);
      } else {
        c.strokeStyle = 'rgba(60,30,20,.35)'; c.lineWidth = 1.2; c.beginPath();
        if (rw >= rh) { c.moveTo(rx + m, ry + m); c.lineTo(rx + rw - m, ry + m); } else { c.moveTo(rx + m, ry + m); c.lineTo(rx + m, ry + rh - m); } c.stroke();
      }
      if (r() < 0.5) { var qx = rx + 6 + r() * (rw - 16), qy = ry + 6 + r() * (rh - 16); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(qx + 1.5, qy + 1.5, 6, 6); c.fillStyle = '#8a4a36'; c.fillRect(qx, qy, 6, 6); }
    }
  }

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
  function buildChunk(cx, cy, scale) {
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
    // tejados
    if (sc) {
      c.fillStyle = 'rgba(20,22,43,.42)';
      sc.builds.forEach(function (b) { var sh = b.st === 2 ? 14 : 8 + (b.seed % 5); c.fillRect(b.x * T + sh * 0.8, b.y * T + sh, b.w * T, b.h * T); });
      sc.builds.forEach(function (b) { drawBuilding(c, b); });
    }
    // parques, plazas y agua con su forma real
    [['parques', '#74c44e'], ['plazas', '#ffe9b0'], ['agua', '#3fb0e6']].forEach(function (L) {
      map.polys[L[0]].forEach(function (pl) {
        if (pl.x1 < wx0 - 8 || pl.x0 > wx1 + 8 || pl.y1 < wy0 - 8 || pl.y0 > wy1 + 8) return;
        c.beginPath(); trace(c, pl.p); c.closePath(); c.fillStyle = L[1]; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
        if (L[0] === 'agua') { c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.18)'; for (var q = wy0 + ((pl.y0 | 0) % 26 + 26) % 26; q < wy1; q += 26) c.fillRect(wx0 + (q * 7 % 60), q, 26, 2.5); c.restore(); }
      });
    });
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); map.costa.forEach(function (p) { trace(c, p); }); c.stroke();
    // trama de puntos de cómic
    c.fillStyle = 'rgba(20,22,43,.07)';
    for (ty = wy0; ty < wy1; ty += 12) for (tx = wx0 + ((ty / 12) & 1) * 6; tx < wx1; tx += 12) { c.beginPath(); c.arc(tx, ty, 1.7, 0, 7); c.fill(); }
    // calles: tinta, acera, bordillo y asfalto, cada capa de una vez para que los cruces casen
    var si = map.secIdx(cx, cy), es = (si >= 0 && map.edgeIdx[si] ? map.edgeIdx[si].slice() : []).sort(function (a, b) { return (a.w + a.sw) - (b.w + b.sw) || a.w - b.w; });
    var roads = es.filter(function (e) { return !e.peat; }), peat = es.filter(function (e) { return e.peat; });
    strokeBy(c, peat, INK, function (e) { return 2 * e.w + 22; });
    strokeBy(c, roads, INK, function (e) { return 2 * (e.w + Math.abs(e.off || 0) + e.sw) + 7; });
    strokeBy(c, peat, '#ffe9b0', function (e) { return 2 * e.w + 15; });
    strokeBy(c, roads, COL[TL.S], function (e) { return 2 * (e.w + Math.abs(e.off || 0) + e.sw); });
    strokeBy(c, roads, INK, function (e) { return 2 * (e.w + Math.abs(e.off || 0)) + 7; });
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
    if (sc) { drawHaz(c, sc.haz); sc.lamps.forEach(function (l) { ellp(c, l.x + 1.5, l.y + 2, 3.4, 3.4, 'rgba(20,20,40,.35)'); ellp(c, l.x, l.y, 3.2, 3.2, INK); ellp(c, l.x, l.y, 1.5, 1.5, '#ffe9a8'); }); }
    return cvs;
  }
  // Para otras vistas (3D): devuelve un canvas nuevo del suelo de ese trozo, sin cachear
  R.buildChunkCanvas = function (cx, cy, scale) { return buildChunk(cx, cy, scale || 1); };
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
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = COL[TL.R]; g.fillRect(0, 0, W, H);
    g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
    g.imageSmoothingEnabled = true;
    var cx0 = Math.max(map.SX0, Math.floor(view.x0 / CH)), cx1 = Math.min(map.SX1 - 1, Math.floor(view.x1 / CH)), cy0 = Math.max(map.SY0, Math.floor(view.y0 / CH)), cy1 = Math.min(map.SY1 - 1, Math.floor(view.y1 / CH)), cx, cy;
    for (cy = cy0; cy <= cy1; cy++) for (cx = cx0; cx <= cx1; cx++) {
      var ch = getChunk(cx, cy);
      if (ch) g.drawImage(ch.c, cx * CH, cy * CH, CH + 0.6, CH + 0.6);
      else { g.fillStyle = '#b9aa90'; g.fillRect(cx * CH, cy * CH, CH, CH); }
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
    // árboles
    var tm = 34, sx0 = Math.max(map.SX0, Math.floor((view.x0 - tm) / CH)), sx1 = Math.min(map.SX1 - 1, Math.floor((view.x1 + tm) / CH)), sy0 = Math.max(map.SY0, Math.floor((view.y0 - tm) / CH)), sy1 = Math.min(map.SY1 - 1, Math.floor((view.y1 + 300) / CH));
    var tall = [];
    for (cy = sy0; cy <= sy1; cy++) for (cx = sx0; cx <= sx1; cx++) {
      var s = map.secAt(cx, cy), tr = s.trees;
      for (i = 0; i < tr.length; i++) {
        var t = tr[i]; if (!inView(t.x, t.y, tm)) continue;
        var ts = A.tree(t.k), sz = 56 * t.r / 22, dd = Math.hypot(t.x - p.x, t.y - p.y);
        g.globalAlpha = dd < t.r + 16 ? 0.35 : 0.9;
        g.drawImage(ts.c, t.x - sz / 2, t.y - sz / 2, sz, sz);
      }
      for (i = 0; i < s.sprites.length; i++) tall.push(s.sprites[i]);
    }
    g.globalAlpha = 1;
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
    if (st && st.active && st.touch && !G.dedo && !(G.guiado && p.veh && G.nav)) {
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
