'use strict';
/* Render: trozos de suelo cacheados + entidades por fotograma */
(function () {
  var T = M.T, map = M.map, TL = M.TILE, A = M.art;
  var R = M.R = { W: 0, H: 0, dpr: 1 };
  var cv, g, CH = map.CH, K = T / 32, CS = 1.6, chunks = {}, frameN = 0, genBudget = 0;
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

  /* ---------- Etiquetas de calles ---------- */
  var labels = [];
  (function () {
    function abbr(n) { return n.replace(/^Calle (de la |del |de los |de las |de )?/, 'C. ').replace(/^Paseo (de la |del |de los |de las |de )?/, 'Pº ').replace(/^Av\. (de la |del |de los |de )?/, 'AV. ').replace(/^Gran Vía de /, 'G. V. ').replace(/^Ronda de /, 'RDA. ').toUpperCase(); }
    map.edges.forEach(function (e) {
      var free = e.len - e.a.box - e.b.box, txt = abbr(e.st.name);
      if (free < txt.length * 8 + 24) return;
      var off = (e.hw === 2 ? 1.5 : 0.5) * T, mx = (e.a.x + e.b.x) / 2 + (e.a.box - e.b.box) / 2 * (e.h ? 1 : 0), my = (e.a.y + e.b.y) / 2 + (e.a.box - e.b.box) / 2 * (e.h ? 0 : 1);
      labels.push(e.h ? { x: mx, y: my + off, r: 0, t: txt } : { x: mx + off, y: my, r: -Math.PI / 2, t: txt });
    });
  })();

  /* ---------- Decoración de zonas (en el suelo) ---------- */
  function ellp(c, x, y, rx, ry, f) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
  function roofRect(c, x1, y1, x2, y2, col, ribs) {
    c.fillStyle = 'rgba(20,20,40,.25)'; c.fillRect(x1 * T + 8, y1 * T + 10, (x2 - x1 + 1) * T, (y2 - y1 + 1) * T);
    c.fillStyle = col; c.fillRect(x1 * T, y1 * T, (x2 - x1 + 1) * T, (y2 - y1 + 1) * T);
    if (ribs) { c.fillStyle = ribs; for (var x = x1 * T + 8; x < (x2 + 1) * T; x += 16) c.fillRect(x, y1 * T, 3, (y2 - y1 + 1) * T); }
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.strokeRect(x1 * T + 1, y1 * T + 1, (x2 - x1 + 1) * T - 2, (y2 - y1 + 1) * T - 2);
  }
  function dome(c, x, y, r, col, lt) {
    ellp(c, x + 6, y + 8, r, r, 'rgba(20,20,40,.25)'); ellp(c, x, y, r, r, col);
    c.strokeStyle = lt; c.lineWidth = 1.5; for (var i = 0; i < 8; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(i * Math.PI / 4) * r, y + Math.sin(i * Math.PI / 4) * r); c.stroke(); }
    ellp(c, x - r * 0.25, y - r * 0.25, r * 0.45, r * 0.45, 'rgba(255,255,255,.18)'); ellp(c, x, y, r * 0.16, r * 0.16, lt);
  }
  var DECO = {
    sol: function (c, z) {
      c.save(); c.beginPath(); c.rect(z.x1 * T, z.y1 * T, (z.x2 - z.x1 + 1) * T, (z.y2 - z.y1 + 1) * T); c.clip();
      c.strokeStyle = 'rgba(120,95,60,.16)'; c.lineWidth = 3;
      for (var r = 50; r < 280; r += 26) { c.beginPath(); c.arc(102 * T, 154 * T, r, 0, 7); c.stroke(); }
      c.restore();
      var kx = 98 * T, ky = 152.6 * T; c.fillStyle = '#7d8087'; c.fillRect(kx - 8, ky - 8, 16, 16); c.fillStyle = '#e9e4d6'; c.beginPath(); c.arc(kx, ky + 3, 6.5, Math.PI, 0); c.fill();
      c.fillStyle = '#b3261e'; c.font = 'bold 4.2px Arial'; c.textAlign = 'center'; c.fillText('KM 0', kx, ky + 1.8);
    },
    mayor: function (c, z) {
      var x1 = 78 * T, y1 = 151 * T, x2 = 95 * T, y2 = 166 * T;
      c.fillStyle = 'rgba(20,20,40,.25)'; c.fillRect(x1 + 8, y1 + 10, x2 - x1, 2 * T); c.fillRect(x1 + 8, y2 - 2 * T + 10, x2 - x1, 2 * T);
      for (var ty = 151; ty <= 165; ty++) for (var tx = 78; tx <= 94; tx++) if (map.tAt(tx, ty) === TL.L) {
        c.fillStyle = '#5f6877'; c.fillRect(tx * T, ty * T, T, T);
        var horiz = ty < 153 || ty > 163; c.fillStyle = 'rgba(255,255,255,.1)';
        if (horiz) c.fillRect(tx * T, ty * T + (ty === 151 || ty === 164 ? T - 5 : 0), T, 5); else c.fillRect(tx * T + (tx === 78 || tx === 93 ? T - 5 : 0), ty * T, 5, T);
        c.fillStyle = '#3f4651'; c.fillRect(tx * T + 13, ty * T + 13, 5, 5);
      }
      c.strokeStyle = '#b5452f'; c.lineWidth = 6; c.strokeRect(80 * T - 3, 153 * T - 3, 13 * T + 6, 11 * T + 6);
      c.strokeStyle = '#efe2c4'; c.lineWidth = 1.5; c.setLineDash([3, 5]); c.strokeRect(80 * T - 1, 153 * T - 1, 13 * T + 2, 11 * T + 2); c.setLineDash([]);
      [[78, 151], [94, 151], [78, 165], [94, 165], [84, 151], [88, 151]].forEach(function (p) { var px = (p[0] + 0.5) * T, py = (p[1] + 0.5) * T; c.fillStyle = '#39404b'; c.beginPath(); c.moveTo(px, py - 12); c.lineTo(px + 12, py); c.lineTo(px, py + 12); c.lineTo(px - 12, py); c.fill(); c.fillStyle = '#d9b54a'; c.fillRect(px - 1.5, py - 1.5, 3, 3); });
    },
    estadio: function (c) {
      var x = 166.5 * T, y = 50.5 * T;
      ellp(c, x + 10, y + 12, 10.6 * T, 6.6 * T, 'rgba(20,20,40,.28)'); ellp(c, x, y, 10.6 * T, 6.6 * T, '#cfd4db');
      c.strokeStyle = 'rgba(90,100,115,.5)'; c.lineWidth = 1.5;
      for (var i = 0; i < 44; i++) { var a = i / 44 * M.TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * 6.3 * T, y + Math.sin(a) * 3.7 * T); c.lineTo(x + Math.cos(a) * 10.6 * T, y + Math.sin(a) * 6.6 * T); c.stroke(); }
      c.strokeStyle = '#f2f4f7'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, 8.6 * T, 5.2 * T, 0, 0, 7); c.stroke();
      ellp(c, x, y, 6.3 * T, 3.7 * T, '#2b4f9a'); ellp(c, x, y, 5.6 * T, 3.1 * T, '#f2f4f7');
      var pw = 8.4 * T, ph = 4.6 * T; c.fillStyle = '#3f9b4a'; c.fillRect(x - pw / 2, y - ph / 2, pw, ph);
      c.fillStyle = 'rgba(255,255,255,.09)'; for (i = 0; i < 8; i += 2) c.fillRect(x - pw / 2 + i * pw / 8, y - ph / 2, pw / 8, ph);
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.strokeRect(x - pw / 2 + 3, y - ph / 2 + 3, pw - 6, ph - 6);
      c.beginPath(); c.moveTo(x, y - ph / 2 + 3); c.lineTo(x, y + ph / 2 - 3); c.moveTo(x + 16, y); c.arc(x, y, 16, 0, 7); c.stroke();
      c.strokeRect(x - pw / 2 + 3, y - 30, 26, 60); c.strokeRect(x + pw / 2 - 29, y - 30, 26, 60);
    },
    ventas: function (c) {
      var x = 222.5 * T, y = 131.5 * T;
      ellp(c, x + 8, y + 10, 5.7 * T, 5.7 * T, 'rgba(20,20,40,.28)'); ellp(c, x, y, 5.7 * T, 5.7 * T, '#b9583f');
      c.strokeStyle = '#e8d9b8'; c.lineWidth = 5; c.setLineDash([7, 6]); c.beginPath(); c.arc(x, y, 5.45 * T, 0, 7); c.stroke(); c.setLineDash([]);
      ellp(c, x, y, 5.0 * T, 5.0 * T, '#d9c9a6');
      c.strokeStyle = 'rgba(120,90,60,.4)'; c.lineWidth = 1; for (var i = 0; i < 36; i++) { var a = i / 36 * M.TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * 3.4 * T, y + Math.sin(a) * 3.4 * T); c.lineTo(x + Math.cos(a) * 5 * T, y + Math.sin(a) * 5 * T); c.stroke(); }
      [4.5, 4.0].forEach(function (r) { c.beginPath(); c.arc(x, y, r * T, 0, 7); c.stroke(); });
      ellp(c, x, y, 3.4 * T, 3.4 * T, '#a8392b'); ellp(c, x, y, 3.2 * T, 3.2 * T, '#e6c877');
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 2.2 * T, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 1.2 * T, 0, 7); c.stroke();
    },
    atocha: function (c) {
      roofRect(c, 157, 205, 174, 216, '#b5553f');
      var x1 = 158 * T, y1 = 207 * T, w = 16 * T, h = 8 * T;
      for (var i = 0; i < 10; i++) { var f = Math.abs(i - 4.5) / 5; c.fillStyle = 'rgb(' + Math.round(175 - f * 55) + ',' + Math.round(200 - f * 50) + ',' + Math.round(212 - f * 45) + ')'; c.fillRect(x1, y1 + i * h / 10, w, h / 10 + 0.5); }
      c.fillStyle = 'rgba(60,70,80,.55)'; for (var x = x1; x <= x1 + w; x += 21.3) c.fillRect(x - 1, y1, 2, h);
      c.fillStyle = '#8c3f2e'; c.fillRect(x1 - 6, y1 - 4, 6, h + 8);
    },
    chamartin: function (c) { roofRect(c, 160, 10, 192, 18, '#aeb4bb', 'rgba(255,255,255,.25)'); c.fillStyle = '#7f8791'; c.fillRect(160 * T, 13.6 * T, 33 * T, 6); c.fillRect(160 * T, 15.6 * T, 33 * T, 6); },
    matadero: function (c) { [[122, 127], [130, 135], [138, 142]].forEach(function (p) { roofRect(c, p[0], 208, p[1], 216, '#a9553c'); for (var y = 208 * T; y < 217 * T; y += 24) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(p[0] * T, y, (p[1] - p[0] + 1) * T, 9); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(p[0] * T, y + 9, (p[1] - p[0] + 1) * T, 4); } }); },
    ministerios: function (c) {
      roofRect(c, 131, 64, 146, 76, '#cfc6b4'); c.fillStyle = COL[TL.P]; c.fillRect(135 * T, 67 * T, 8 * T, 7 * T);
      c.fillStyle = 'rgba(20,20,40,.2)'; c.fillRect(135 * T, 67 * T, 8 * T, 8); c.fillRect(135 * T, 67 * T, 8, 7 * T);
      c.fillStyle = '#9d9482'; for (var x = 131.3 * T; x < 147 * T; x += 16) { c.fillRect(x, 64 * T + 4, 6, 6); c.fillRect(x, 77 * T - 10, 6, 6); }
    },
    teatro: function (c) { roofRect(c, 78, 138, 84, 144, '#8c8f96'); c.fillStyle = '#a5a8ae'; c.fillRect(79.5 * T, 139.5 * T, 4 * T, 4 * T); c.fillStyle = '#6f737b'; c.fillRect(80.5 * T, 140.3 * T, 2 * T, 2.4 * T); },
    correos: function (c) { roofRect(c, 96, 154, 99, 157, '#a6503d'); },
    capitol: function (c) { roofRect(c, 91, 127, 95, 130, '#bfb39d'); },
    metropolis: function (c) { roofRect(c, 138, 138, 142, 143, '#cdbf9f'); },
    congreso: function (c) { roofRect(c, 138, 152, 145, 157, '#cfc8b8'); },
    palaciocibeles: function (c) { roofRect(c, 155, 152, 160, 158, '#d2cdc0'); },
    reinasofia: function (c) { roofRect(c, 137, 189, 142, 195, '#bdb6a8'); },
    prado: function (c) { roofRect(c, 155, 169, 162, 180, '#b9b3a6'); },
    piruli: function (c) { roofRect(c, 220, 166, 222, 168, '#bdb9ae'); },
    kio: function (c) { roofRect(c, 142, 11, 145, 15, '#3b434e'); roofRect(c, 154, 11, 157, 15, '#3b434e'); },
    cuatrotorres: function (c) { for (var i = 0; i < 4; i++) roofRect(c, 113 + i * 6, 12, 115 + i * 6, 14, '#7aa0b8'); },
    azca: function (c) { roofRect(c, 133, 46, 136, 49, '#e9e7e0'); roofRect(c, 140, 51, 143, 54, '#9aa3ad'); },
    espana: function (c) { roofRect(c, 69, 120, 74, 122, '#b9583f'); roofRect(c, 77, 120, 80, 122, '#e9e6de'); },
    faro: function (c) { roofRect(c, 57, 70, 58, 71, '#aab0b8'); },
    palacio: function (c) {
      roofRect(c, 54, 139, 62, 149, '#c9c5ba'); c.fillStyle = COL[TL.P]; c.fillRect(56.5 * T, 141.5 * T, 4 * T, 5 * T);
      roofRect(c, 55, 160, 61, 166, '#c4c0b5'); dome(c, 58.5 * T, 163 * T, 2.2 * T, '#5d6675', '#8893a3');
    },
    oeste: function (c) { // Jardines de Sabatini, setos geométricos
      c.strokeStyle = '#4f8f45'; c.lineWidth = 5;
      for (var i = 0; i < 3; i++) c.strokeRect((52.5 + i * 3.8) * T, 125.5 * T, 3 * T, 3.4 * T);
      for (i = 0; i < 3; i++) c.strokeRect((52.5 + i * 3.8) * T, 130 * T, 3 * T, 3.4 * T);
      ellp(c, 57.9 * T, 129.5 * T, 22, 14, '#6fb6d6');
    },
    debod: function (c) { roofRect(c, 56, 109, 59, 110, '#d2ba84'); },
    sanfrancisco: function (c) { roofRect(c, 69, 189, 75, 196, '#c9c1ae'); dome(c, 72.5 * T, 193 * T, 2.7 * T, '#7d8794', '#aab3c0'); },
    tierno: function (c) { dome(c, 186.5 * T, 210.5 * T, 2.6 * T, '#eef0f2', '#b9c2c9'); },
    retiro: function (c) {
      roofRect(c, 192, 182, 196, 185, '#a9cfe0');
      c.strokeStyle = '#d8527a'; c.lineWidth = 6; c.setLineDash([4, 7]);
      c.beginPath(); c.arc(175 * T, 183 * T, 60, 0, 7); c.stroke(); c.beginPath(); c.arc(175 * T, 183 * T, 34, 0, 7); c.stroke(); c.setLineDash([]);
      pista(c, 172.2 * T, 190.2 * T, 2.2 * T, 5.6 * T, '#c0603a', 'tenis'); pista(c, 174.7 * T, 190.2 * T, 2.2 * T, 5.6 * T, '#3f9b55', 'tenis');
    },
    rastro: function (c, z) { c.fillStyle = 'rgba(150,110,60,.12)'; c.fillRect(z.x1 * T, z.y1 * T, (z.x2 - z.x1 + 1) * T, (z.y2 - z.y1 + 1) * T); }
  };

  /* ---------- Obstáculos de la calzada ---------- */
  function drawHaz(c, haz) {
    haz.forEach(function (h) {
      if (h.k === 'bache') {
        c.fillStyle = 'rgba(25,26,32,.55)'; c.beginPath(); c.ellipse(h.x, h.y, h.r, h.r * 0.72, h.r, 0, 7); c.fill();
        c.fillStyle = 'rgba(15,15,20,.6)'; c.beginPath(); c.ellipse(h.x + 1, h.y + 1, h.r * 0.62, h.r * 0.42, h.r, 0, 7); c.fill();
      } else if (h.k === 'resalto') {
        for (var i = -4; i < 4; i++) { c.fillStyle = (i & 1) ? '#f2c230' : '#2a2c33'; if (h.h) c.fillRect(h.x - 5, h.y + i * T / 4, 10, T / 4); else c.fillRect(h.x + i * T / 4, h.y - 5, T / 4, 10); }
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; if (h.h) c.strokeRect(h.x - 5, h.y - T, 10, T * 2); else c.strokeRect(h.x - T, h.y - 5, T * 2, 10);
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
  function pista(c, x, y, w, h, col, tipo) { // pista deportiva vista desde arriba
    c.fillStyle = col; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.strokeRect(x + 4, y + 4, w - 8, h - 8);
    c.beginPath(); c.moveTo(x + w / 2, y + 4); c.lineTo(x + w / 2, y + h - 4); c.stroke();
    if (tipo === 'basket') { c.beginPath(); c.arc(x + w / 2, y + h / 2, h * 0.16, 0, 7); c.moveTo(x + 4, y + h / 2 + h * 0.3); c.arc(x + 4, y + h / 2, h * 0.3, Math.PI / 2, -Math.PI / 2, true); c.moveTo(x + w - 4, y + h / 2 - h * 0.3); c.arc(x + w - 4, y + h / 2, h * 0.3, -Math.PI / 2, Math.PI / 2, true); c.stroke(); }
    else { c.strokeRect(x + 4, y + h * 0.2, w - 8, h * 0.6); c.beginPath(); c.moveTo(x + w * 0.25, y + h / 2); c.lineTo(x + w * 0.75, y + h / 2); c.stroke(); }
  }
  DECO.aeropuerto = function (c) {
    var x = 284 * T, w = 6 * T, y0 = -45 * T, y1 = 7 * T, i;
    c.fillStyle = '#3a3d45'; c.fillRect(x, y0, w, y1 - y0);
    c.fillStyle = 'rgba(255,255,255,.85)'; for (i = y0 + 40; i < y1 - 40; i += 90) c.fillRect(x + w / 2 - 3, i, 6, 46);
    for (i = 0; i < 6; i++) { c.fillRect(x + 20 + i * 44, y0 + 12, 22, 70); c.fillRect(x + 20 + i * 44, y1 - 82, 22, 70); }
    c.fillStyle = '#f2c230'; c.fillRect(x - 3, y0, 3, y1 - y0); c.fillRect(x + w, y0, 3, y1 - y0);
    roofRect(c, 268, -42, 277, -28, '#f0c94a'); for (i = 0; i < 10; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.12)'; c.fillRect(268 * T, (-42 + i * 1.5) * T, 10 * T, T * 0.75); }
    [[280, -36, 0.4], [280, -30, -0.2], [273, -14, 1.57], [279, 0, 0.9]].forEach(function (a) {
      c.save(); c.translate(a[0] * T, a[1] * T); c.rotate(a[2]);
      c.fillStyle = 'rgba(20,20,40,.22)'; c.fillRect(-56, 8, 120, 16);
      c.fillStyle = '#f4f5f7'; A.rr(c, -62, -9, 124, 18, 9); c.fill(); c.beginPath(); c.moveTo(-10, 0); c.lineTo(-34, -70); c.lineTo(-16, -70); c.lineTo(22, 0); c.lineTo(-16, 70); c.lineTo(-34, 70); c.fill();
      c.beginPath(); c.moveTo(-50, 0); c.lineTo(-64, -26); c.lineTo(-54, -26); c.lineTo(-38, 0); c.lineTo(-54, 26); c.lineTo(-64, 26); c.fill();
      c.fillStyle = '#d0352c'; c.fillRect(-62, -3, 14, 6); c.fillStyle = '#27313d'; c.fillRect(46, -5, 8, 10); c.restore();
    });
  };
  DECO.ifema = function (c) { [[238, -18], [250, -18], [238, -5], [250, -5]].forEach(function (q) { roofRect(c, q[0], q[1], q[0] + 9, q[1] + 9, '#d9dde2', 'rgba(120,140,160,.35)'); }); };
  DECO.metropolitano = function (c) {
    var x = 279.5 * T, y = 126.5 * T;
    ellp(c, x + 12, y + 14, 9.6 * T, 12.6 * T, 'rgba(20,20,40,.28)'); ellp(c, x, y, 9.6 * T, 12.6 * T, '#eef0f2');
    c.strokeStyle = 'rgba(200,60,50,.55)'; c.lineWidth = 2; for (var i = 0; i < 48; i++) { var a = i / 48 * M.TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * 5.4 * T, y + Math.sin(a) * 8 * T); c.lineTo(x + Math.cos(a) * 9.6 * T, y + Math.sin(a) * 12.6 * T); c.stroke(); }
    ellp(c, x, y, 5.4 * T, 8 * T, '#c0392b'); ellp(c, x, y, 4.7 * T, 7.2 * T, '#f2f4f7');
    var pw = 6.2 * T, ph = 10.4 * T; c.fillStyle = '#3f9b4a'; c.fillRect(x - pw / 2, y - ph / 2, pw, ph);
    c.fillStyle = 'rgba(255,255,255,.09)'; for (i = 0; i < 8; i += 2) c.fillRect(x - pw / 2, y - ph / 2 + i * ph / 8, pw, ph / 8);
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.strokeRect(x - pw / 2 + 4, y - ph / 2 + 4, pw - 8, ph - 8);
    c.beginPath(); c.moveTo(x - pw / 2 + 4, y); c.lineTo(x + pw / 2 - 4, y); c.moveTo(x + 24, y); c.arc(x, y, 24, 0, 7); c.stroke();
  };
  DECO.deportes = function (c) { dome(c, 206.5 * T, 111.5 * T, 4.2 * T, '#b9c2c9', '#e6eaee'); };
  DECO.vistalegre = function (c) { dome(c, 64.5 * T, 256.5 * T, 5.2 * T, '#c9b79a', '#efe2c4'); };
  DECO.cajamagica = function (c) {
    roofRect(c, 169, 250, 178, 258, '#8f98a3', 'rgba(255,255,255,.25)'); roofRect(c, 182, 250, 187, 255, '#8f98a3'); roofRect(c, 182, 259, 187, 264, '#8f98a3');
    pista(c, 189 * T, 249 * T, 4.4 * T, 2.4 * T, '#c0603a', 'tenis'); pista(c, 189 * T, 253 * T, 4.4 * T, 2.4 * T, '#2e6fb7', 'tenis'); pista(c, 169 * T, 260 * T, 4.4 * T, 2.4 * T, '#c0603a', 'tenis'); pista(c, 175 * T, 260 * T, 4.4 * T, 2.4 * T, '#3f9b55', 'tenis');
  };
  DECO.mercamadrid = function (c) { roofRect(c, 205, 250, 214, 257, '#b9bdc2', 'rgba(0,0,0,.12)'); roofRect(c, 217, 250, 226, 257, '#b9bdc2', 'rgba(0,0,0,.12)'); roofRect(c, 205, 260, 226, 266, '#a9b5a2', 'rgba(0,0,0,.12)'); };
  DECO.hipodromo = function (c) {
    var x = -24 * T, y = 63 * T; c.strokeStyle = '#dcc99c'; c.lineWidth = T * 1.4; A.rr(c, x - 11 * T, y - 6.5 * T, 22 * T, 13 * T, 6.4 * T); c.stroke();
    c.strokeStyle = '#f4f0e6'; c.lineWidth = 3; A.rr(c, x - 10.1 * T, y - 5.6 * T, 20.2 * T, 11.2 * T, 5.6 * T); c.stroke();
  };
  DECO.atracciones = function (c) {
    c.strokeStyle = '#d0352c'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath();
    var p = [[-15, 178], [-9, 177], [-6, 181], [-10, 185], [-15, 183], [-13, 192], [-3, 193], [2, 189], [6, 192], [5, 178], [0, 177], [-2, 182]];
    p.forEach(function (q, i) { if (i) c.lineTo(q[0] * T, q[1] * T); else c.moveTo(q[0] * T, q[1] * T); }); c.closePath(); c.stroke();
    c.strokeStyle = '#f4f0e6'; c.lineWidth = 2; c.setLineDash([4, 8]); c.stroke(); c.setLineDash([]);
  };
  DECO.zoo = function (c) {
    [[-17, 146, 5, 4, '#dcc99c'], [-10, 146, 6, 4, '#74b157'], [-17, 152, 4, 5, '#6fb6d6'], [-11, 152, 7, 5, '#dcc99c'], [-17, 159, 13, 4, '#9cc468']].forEach(function (q) {
      c.fillStyle = q[4]; A.rr(c, q[0] * T, q[1] * T, q[2] * T, q[3] * T, 18); c.fill(); c.strokeStyle = '#6b5a4c'; c.lineWidth = 3; c.setLineDash([3, 6]); c.stroke(); c.setLineDash([]);
    });
  };
  DECO.juancarlos = function (c) { c.strokeStyle = '#dcc99c'; c.lineWidth = 12; c.beginPath(); c.arc(248.5 * T, 59 * T, 9 * T, 0, 7); c.stroke(); };
  DECO.rio = function (c) { // pista de patinaje de Madrid Río
    c.fillStyle = '#b9bdc2'; A.rr(c, 56 * T, 211 * T, 6 * T, 4 * T, 40); c.fill(); c.fillStyle = '#9aa0a8'; A.rr(c, 56.6 * T, 211.6 * T, 4.8 * T, 2.8 * T, 30); c.fill();
    pista(c, 65 * T, 211 * T, 4.4 * T, 2.6 * T, '#3b6fa3', 'basket');
  };
  DECO.lavapies = function (c) { pista(c, 122.3 * T, 180.2 * T, 3 * T, 1.7 * T, '#c0603a', 'basket'); };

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

  /* ---------- Trozos de suelo ---------- */
  function near(a0, a1, b0, b1, m) { return a1 >= b0 - m && a0 <= b1 + m; }
  function buildChunk(cx, cy, scale) {
    var CS0 = scale || CS, cvs = document.createElement('canvas'); cvs.width = cvs.height = Math.round(CH * CS0);
    var c = cvs.getContext('2d', { alpha: false }); c.scale(CS0, CS0); c.translate(-cx * CH, -cy * CH);
    var tx0 = cx * map.SEC, ty0 = cy * map.SEC, tx1 = tx0 + map.SEC, ty1 = ty0 + map.SEC, tl = map.tAt;
    var wx0 = cx * CH, wy0 = cy * CH, wx1 = wx0 + CH, wy1 = wy0 + CH, tx, ty, i;
    c.fillStyle = COL[TL.X]; c.fillRect(wx0, wy0, CH, CH);
    for (ty = ty0; ty < ty1; ty++) for (tx = tx0; tx < tx1; tx++) {
      var k = tl(tx, ty), x = tx * T, y = ty * T, h = M.hash2(tx, ty, 11);
      c.fillStyle = COL[k]; c.fillRect(x, y, T + 0.5, T + 0.5);
      if (k === TL.G || k === TL.P || k === TL.D || k === TL.W) { // borde de tinta donde la zona toca edificios u otra cosa
        c.fillStyle = INK; var e1 = tl(tx, ty - 1), e2 = tl(tx, ty + 1), e3 = tl(tx - 1, ty), e4 = tl(tx + 1, ty), sm = function (q) { return q === k || q === TL.R || (k !== TL.W && (q === TL.G || q === TL.P || q === TL.D || q === TL.S)); };
        if (!sm(e1)) c.fillRect(x, y, T + 0.5, 3); if (!sm(e2)) c.fillRect(x, y + T - 3, T + 0.5, 3); if (!sm(e3)) c.fillRect(x, y, 3, T + 0.5); if (!sm(e4)) c.fillRect(x + T - 3, y, 3, T + 0.5);
      }
      if (k === TL.G) {
        if (h < 0.5) { c.fillStyle = h < 0.25 ? 'rgba(255,255,255,.05)' : 'rgba(0,40,0,.06)'; c.beginPath(); c.arc(x + h * 60, y + (h * 7 % 1) * 32, 10 + h * 20, 0, 7); c.fill(); }
      } else if (k === TL.X) {
        c.fillStyle = h < 0.5 ? '#3b6b36' : '#28502a'; c.beginPath(); c.arc(x + 8 + h * 16, y + 8 + (h * 7 % 1) * 16, 12, 0, 7); c.fill();
      } else if (k === TL.P) {
        c.fillStyle = 'rgba(120,95,60,.07)'; c.fillRect(x, y, T, 1); c.fillRect(x, y, 1, T); c.fillRect(x + 16, y, 1, T); c.fillRect(x, y + 16, T, 1);
      } else if (k === TL.S) {
        c.fillStyle = 'rgba(90,80,60,.07)'; c.fillRect(x, y, T, 1); c.fillRect(x, y, 1, T);
        c.fillStyle = INK;
        if (tl(tx, ty - 1) === TL.R) c.fillRect(x, y, T + 0.5, 3.5); if (tl(tx, ty + 1) === TL.R) c.fillRect(x, y + T - 3.5, T + 0.5, 3.5);
        if (tl(tx - 1, ty) === TL.R) c.fillRect(x, y, 3.5, T + 0.5); if (tl(tx + 1, ty) === TL.R) c.fillRect(x + T - 3.5, y, 3.5, T + 0.5);
      } else if (k === TL.W) {
        c.fillStyle = 'rgba(255,255,255,.13)'; if (h < 0.6) c.fillRect(x + h * 30, y + (h * 13 % 1) * 28, 12, 1.5);
        c.fillStyle = '#b5ae9e';
        var n1 = tl(tx, ty - 1), n2 = tl(tx, ty + 1), n3 = tl(tx - 1, ty), n4 = tl(tx + 1, ty);
        if (n1 !== TL.W && n1 !== TL.R) c.fillRect(x, y, T, 4); if (n2 !== TL.W && n2 !== TL.R) c.fillRect(x, y + T - 4, T, 4);
        if (n3 !== TL.W && n3 !== TL.R) c.fillRect(x, y, 4, T); if (n4 !== TL.W && n4 !== TL.R) c.fillRect(x + T - 4, y, 4, T);
      } else if (k === TL.R) {
        // pretil de puente
        c.fillStyle = '#d8d2c2';
        if (tl(tx, ty - 1) === TL.W) c.fillRect(x, y, T, 3); if (tl(tx, ty + 1) === TL.W) c.fillRect(x, y + T - 3, T, 3);
        if (tl(tx - 1, ty) === TL.W) c.fillRect(x, y, 3, T); if (tl(tx + 1, ty) === TL.W) c.fillRect(x + T - 3, y, 3, T);
      }
    }
    // trama de puntos de cómic
    c.fillStyle = 'rgba(20,22,43,.07)';
    for (ty = wy0; ty < wy1; ty += 12) for (tx = wx0 + ((ty / 12) & 1) * 6; tx < wx1; tx += 12) { c.beginPath(); c.arc(tx, ty, 1.7, 0, 7); c.fill(); }
    // zonas
    for (i = 1; i < map.zones.length; i++) {
      var z = map.zones[i];
      if (!near(z.x1 * T, (z.x2 + 1) * T, wx0, wx1, 40) || !near(z.y1 * T, (z.y2 + 1) * T, wy0, wy1, 40)) continue;
      if (DECO[z.id]) DECO[z.id](c, z);
      if (z.poi && z.id !== 'estadio' && z.id !== 'ventas' && z.id !== 'atocha' && z.id !== 'metropolitano') {
        var park = tl((z.x1 + z.x2) >> 1, (z.y1 + z.y2) >> 1) === TL.G || z.id === 'retiro';
        c.fillStyle = park ? 'rgba(30,70,25,.4)' : 'rgba(110,85,50,.4)'; c.font = 'bold ' + Math.round(10 * K) + 'px Arial, sans-serif'; c.textAlign = 'center';
        var lx = (z.x1 + z.x2 + 1) / 2 * T, ly = (z.y2 + 1) * T - 10;
        if (z.id === 'retiro') ly = 173.2 * T; if (z.id === 'mayor') ly = 163.6 * T; if (z.id === 'sol') { lx = 105.6 * T; ly = 152.2 * T; }
        if (z.id === 'debod') ly = 107.9 * T; if (z.id === 'palacio') { ly = 156 * T; lx = 58 * T; } if (z.id === 'prado') { lx = -1; }
        if (lx > 0) c.fillText(z.name.toUpperCase().split('').join(' '), lx, ly);
      }
    }
    // marcas viales
    map.streets.forEach(function (s) {
      var a = s.a * T, b = s.b * T, cc = s.c * T, m30 = s.auto, bul = /Castellana|Recoletos|Prado/.test(s.name);
      if (s.h ? !(near(a, b, wx0, wx1, 0) && near(cc, cc, wy0, wy1, 70)) : !(near(a, b, wy0, wy1, 0) && near(cc, cc, wx0, wx1, 70))) return;
      function line(off, wd, col, dash) {
        c.strokeStyle = col; c.lineWidth = wd; c.setLineDash(dash || []); c.beginPath();
        if (s.h) { c.moveTo(Math.max(a, wx0 - 40), cc + off); c.lineTo(Math.min(b, wx1 + 40), cc + off); }
        else { c.moveTo(cc + off, Math.max(a, wy0 - 40)); c.lineTo(cc + off, Math.min(b, wy1 + 40)); }
        c.lineDashOffset = s.h ? -(Math.max(a, wx0 - 40) % 24) : -(Math.max(a, wy0 - 40) % 24);
        c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
      }
      if (s.hw === 1) line(0, 2.6, 'rgba(255,250,235,.95)', [14, 14]);
      else {
        if (bul) { line(0, 9, '#9a9488'); line(0, 6, '#6fa552'); }
        else if (m30) { line(0, 5, '#8f949c'); line(0, 2, '#c9ccd1'); }
        else { line(-1.6, 1.3, 'rgba(240,238,228,.8)'); line(1.6, 1.3, 'rgba(240,238,228,.8)'); }
        line(-T, 2.4, 'rgba(255,250,235,.85)', [14, 14]); line(T, 2.4, 'rgba(255,250,235,.85)', [14, 14]);
      }
    });
    // cruces y rotondas
    map.nodes.forEach(function (n) {
      var ext = (n.R ? n.R + 2.2 : n.hw + 1.6) * T;
      if (!near(n.x - ext, n.x + ext, wx0, wx1, 0) || !near(n.y - ext, n.y + ext, wy0, wy1, 0)) return;
      var arms = n.edges.map(function (e) { var d = map.edgeDir(e, n); return { x: d.x, y: d.y, hw: e.hw }; });
      if (n.R) {
        ellp(c, n.x, n.y, (n.R + 1.2) * T, (n.R + 1.2) * T, COL[TL.S]);
        c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.arc(n.x, n.y, (n.R + 0.3) * T, 0, 7); c.stroke();
        ellp(c, n.x, n.y, (n.R + 0.26) * T, (n.R + 0.26) * T, COL[TL.R]);
        arms.forEach(function (d) { c.fillStyle = COL[TL.R]; var l = (n.R + 2.2) * T, w = d.hw * T; if (d.x) c.fillRect(d.x > 0 ? n.x : n.x - l, n.y - w, l, w * 2); else c.fillRect(n.x - w, d.y > 0 ? n.y : n.y - l, w * 2, l); });
        if (n.R >= 5) { c.strokeStyle = 'rgba(240,238,228,.55)'; c.lineWidth = 1.5; c.setLineDash([10, 12]); c.beginPath(); c.arc(n.x, n.y, (n.isl + 1.42) * T, 0, 7); c.stroke(); c.setLineDash([]); }
        ellp(c, n.x, n.y, n.isl * T + 4, n.isl * T + 4, INK); ellp(c, n.x, n.y, n.isl * T, n.isl * T, '#74c44e');
        var nf = Math.round(n.isl * 9);
        for (i = 0; i < nf; i++) { var fa = i / nf * M.TAU; ellp(c, n.x + Math.cos(fa) * (n.isl * T - 7), n.y + Math.sin(fa) * (n.isl * T - 7), 3, 3, i % 3 === 0 ? '#e0483c' : i % 3 === 1 ? '#f2c230' : '#f4f0e6'); }
      } else {
        var hb = n.hw * T; c.fillStyle = COL[TL.R]; c.fillRect(n.x - hb, n.y - hb, hb * 2, hb * 2);
      }
      if (arms.length < 3 && !n.R) return;
      arms.forEach(function (d) { // pasos de cebra
        var dist = n.R ? (n.R + 0.75) * T : n.hw * T + 5, w = d.hw * T; c.fillStyle = 'rgba(255,250,235,.95)';
        for (var q = -w + 4; q < w - 3; q += 9) { if (d.x) c.fillRect(n.x + d.x * dist - (d.x < 0 ? 15 : 0), n.y + q, 15, 5); else c.fillRect(n.x + q, n.y + d.y * dist - (d.y < 0 ? 15 : 0), 5, 15); }
      });
    });
    // nombres de calles
    c.font = 'bold 11px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(245,243,235,.62)';
    labels.forEach(function (l) {
      if (l.x < wx0 - 160 || l.x > wx1 + 160 || l.y < wy0 - 160 || l.y > wy1 + 160) return;
      c.save(); c.translate(l.x, l.y); c.rotate(l.r); c.fillText(l.t.split('').join(' '), 0, 0.5); c.restore();
    });
    c.textBaseline = 'alphabetic';
    // edificios: sombras y tejados
    var seen = [], sx, sy;
    for (sy = cy - 1; sy <= cy + 1; sy++) for (sx = cx - 1; sx <= cx + 1; sx++) {
      var sq = map.secAt(sx, sy); if (!sq) continue;
      sq.builds.forEach(function (b) {
        if (seen.indexOf(b) < 0 && near(b.x * T, (b.x + b.w) * T, wx0, wx1, 26) && near(b.y * T, (b.y + b.h) * T, wy0, wy1, 26)) seen.push(b);
      });
    }
    c.fillStyle = 'rgba(20,22,43,.42)';
    seen.forEach(function (b) { var sh = b.st === 2 ? 16 : 9 + (b.seed % 5); c.fillRect(b.x * T + sh * 0.8, b.y * T + sh, b.w * T, b.h * T); });
    seen.forEach(function (b) { drawBuilding(c, b); });
    // farolas
    var sc = map.secAt(cx, cy);
    if (sc) drawHaz(c, sc.haz);
    if (sc) sc.lamps.forEach(function (l) { ellp(c, l.x + 1.5, l.y + 2, 3, 3, 'rgba(20,20,40,.3)'); ellp(c, l.x, l.y, 2.6, 2.6, '#2f333b'); ellp(c, l.x, l.y, 1.3, 1.3, '#ffe9a8'); });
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

    // barcas del Retiro
    if (inView(183.5 * T, 163 * T, 260)) for (i = 0; i < 5; i++) {
      var ba = G.time * 0.12 + i * 1.3, bx = 183.9 * T + Math.cos(ba + i) * (70 + i * 18) * K, by = 163.4 * T + Math.sin(ba * 1.3 + i * 2) * (50 + i * 14) * K;
      g.save(); g.translate(bx, by); g.rotate(ba * 1.3 + i); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(-3, 0, 13, 5, 0, 0, 7); g.fill();
      g.fillStyle = ['#2e6fb7', '#f1efe8', '#3f9b55', '#d0473a', '#e0a020'][i]; g.beginPath(); g.ellipse(0, 0, 10, 4.2, 0, 0, 7); g.fill(); g.fillStyle = '#8a5a36'; g.fillRect(-4, -2.2, 8, 4.4); g.fillStyle = '#f1c9a5'; g.beginPath(); g.arc(0, 0, 2.2, 0, 7); g.fill(); g.restore();
    }
    // ruta GPS
    if (G.gps && G.gps.length > 1) {
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 15; g.beginPath(); g.moveTo(G.gps[0].x, G.gps[0].y); for (i = 1; i < G.gps.length; i++) g.lineTo(G.gps[i].x, G.gps[i].y); g.stroke();
      g.strokeStyle = 'rgba(214,40,120,.8)'; g.lineWidth = 9; g.stroke();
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
    // vehículos
    for (i = 0; i < G.vehicles.length; i++) { var v = G.vehicles[i]; if (inView(v.x, v.y, 70)) drawVehicle(v, G); }
    // disparos y cohetes
    if (G.shots) for (i = 0; i < G.shots.length; i++) {
      var sh = G.shots[i]; if (!inView(sh.x, sh.y, 40)) continue;
      g.save(); g.translate(sh.x, sh.y); g.rotate(sh.a);
      if (sh.k === 'bala') { g.fillStyle = 'rgba(255,240,150,.95)'; g.fillRect(-9, -1.4, 14, 2.8); g.fillStyle = 'rgba(255,200,60,.4)'; g.fillRect(-22, -1, 14, 2); }
      else { g.fillStyle = sh.mine ? '#e23b3b' : '#5a5f6a'; A.rr(g, -9, -3.5, 16, 7, 3); g.fill(); g.fillStyle = '#f4d21f'; g.beginPath(); g.moveTo(7, -3.5); g.lineTo(13, 0); g.lineTo(7, 3.5); g.fill(); g.fillStyle = 'rgba(255,160,40,.9)'; g.beginPath(); g.moveTo(-9, -3); g.lineTo(-20 - Math.random() * 8, 0); g.lineTo(-9, 3); g.fill(); }
      g.restore();
    }
    if (G.parts) for (i = 0; i < G.parts.length; i++) {
      var pt = G.parts[i]; if (!inView(pt.x, pt.y, 60)) continue;
      g.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.max)) * (pt.al || 0.8); g.fillStyle = pt.col;
      g.beginPath(); g.arc(pt.x, pt.y - (pt.z || 0) * 0.5, pt.r * (pt.grow ? 1 + (1 - pt.life / pt.max) * pt.grow : 1), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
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
    // teleférico
    if (inView(33 * T, 123 * T, 900)) {
      var ax0 = 57 * T, ay0 = 96 * T, bx0 = 9 * T, by0 = 150 * T;
      g.strokeStyle = 'rgba(40,40,50,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ax0, ay0); g.lineTo(bx0, by0); g.stroke();
      for (i = 0; i < 6; i++) { var f = (G.time * 0.02 + i / 6) % 1, kx = ax0 + (bx0 - ax0) * f, ky = ay0 + (by0 - ay0) * f; g.fillStyle = 'rgba(20,20,40,.2)'; g.fillRect(kx - 5, ky + 16, 13, 9); g.fillStyle = i % 2 ? '#d0473a' : '#2e6fb7'; A.rr(g, kx - 7, ky - 5, 14, 10, 3); g.fill(); g.fillStyle = '#cfe6f2'; g.fillRect(kx - 5, ky - 3, 10, 4); }
    }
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
    if (st && st.active && st.touch && !(G.guiado && p.veh && G.nav)) {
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
