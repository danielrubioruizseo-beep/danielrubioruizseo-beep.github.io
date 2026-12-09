'use strict';
/* Gráficos generados por código: vehículos, mobiliario, árboles y monumentos en alzado */
(function () {
  var A = M.art = {}, cache = {};
  function mk(w, h, s, draw, ox, oy) {
    var c = document.createElement('canvas');
    c.width = Math.ceil(w * s); c.height = Math.ceil(h * s);
    var g = c.getContext('2d'); g.scale(s, s); g.translate(ox || 0, oy || 0); draw(g);
    return c;
  }
  var INK = '#14162b';
  function ink(c, px) { // devuelve el dibujo con un contorno de tinta de `px` píxeles
    var w = c.width, h = c.height, sil = document.createElement('canvas'); sil.width = w; sil.height = h;
    var sg = sil.getContext('2d'); sg.drawImage(c, 0, 0);
    try {
      var im = sg.getImageData(0, 0, w, h), d = im.data;
      for (var i = 0; i < d.length; i += 4) { if (d[i + 3] > 110) { d[i] = 20; d[i + 1] = 22; d[i + 2] = 43; d[i + 3] = 255; } else d[i + 3] = 0; }
      sg.putImageData(im, 0, 0);
    } catch (e) { sg.globalCompositeOperation = 'source-in'; sg.fillStyle = INK; sg.fillRect(0, 0, w, h); }
    var o = document.createElement('canvas'); o.width = w + px * 2; o.height = h + px * 2; var g = o.getContext('2d');
    for (var a = 0; a < 12; a++) g.drawImage(sil, px + Math.cos(a / 12 * M.TAU) * px, px + Math.sin(a / 12 * M.TAU) * px);
    g.drawImage(c, px, px);
    return o;
  }
  A.ink = ink;
  function shade(hex, a) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var f = a < 0 ? 0 : 255, t = Math.abs(a);
    return 'rgb(' + Math.round(r + (f - r) * t) + ',' + Math.round(g + (f - g) * t) + ',' + Math.round(b + (f - b) * t) + ')';
  }
  A.shade = shade;
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  A.rr = rr;
  function box(g, x, y, w, h, f) { g.fillStyle = f; g.fillRect(x, y, w, h); }
  function circ(g, x, y, r, f) { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function ell(g, x, y, rx, ry, f) { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
  function poly(g, p, f) { g.fillStyle = f; g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }
  function arch(g, x, w, h, f) { g.fillStyle = f; g.beginPath(); g.moveTo(x - w / 2, 0); g.lineTo(x - w / 2, -h + w / 2); g.arc(x, -h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, 0); g.closePath(); g.fill(); }
  function wins(g, x, y, w, h, cols, rows, f, ww, wh) {
    g.fillStyle = f; var cw = w / cols, rh = h / rows; ww = ww || cw * 0.5; wh = wh || rh * 0.6;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) g.fillRect(x + c * cw + (cw - ww) / 2, y + r * rh + (rh - wh) / 2, ww, wh);
  }
  function shadow(g, w) { ell(g, 6, 2, w / 2, Math.min(9, w / 9), 'rgba(20,20,40,.3)'); }

  /* ---------- Vehículos ---------- */
  // Medidas base; se amplían un 20 % al final para que los coches se vean y se manejen mejor
  M.VT = {
    compacto: { forma: 'compacto', alto: 17, L: 38, W: 19, max: 290, acc: 250, grip: 8, mass: 1, turn: 3.4, nombre: 'Utilitario', son: { w: 'sawtooth', f: 52, k: 0.33, q: 300 } },
    clasico: { forma: 'compacto', alto: 16, L: 33, W: 18, max: 235, acc: 190, grip: 7.5, mass: 0.8, turn: 3.6, nombre: 'Utilitario clásico', son: { w: 'square', f: 70, k: 0.42, q: 420, rat: 9 } },
    berlina: { forma: 'berlina', alto: 16, L: 44, W: 20, max: 320, acc: 240, grip: 7.6, mass: 1.2, turn: 3.1, nombre: 'Berlina', son: { w: 'sawtooth', f: 46, k: 0.3, q: 260 } },
    taxi: { forma: 'berlina', alto: 16, L: 44, W: 20, max: 315, acc: 250, grip: 7.6, mass: 1.2, turn: 3.2, nombre: 'Taxi', son: { w: 'triangle', f: 60, k: 0.5, q: 700, det: 1.5 } },
    deportivo: { forma: 'deportivo', alto: 13, L: 45, W: 21, max: 440, acc: 390, grip: 9, mass: 1.1, turn: 3.5, nombre: 'Deportivo', son: { w: 'sawtooth', f: 64, k: 0.46, q: 520, det: 1.51 } },
    descapotable: { forma: 'descapotable', alto: 12, L: 44, W: 20, max: 390, acc: 320, grip: 8.4, mass: 1.05, turn: 3.4, nombre: 'Descapotable', son: { w: 'sawtooth', f: 58, k: 0.4, q: 460, det: 2.01 } },
    todoterreno: { forma: 'todoterreno', alto: 22, L: 46, W: 23, max: 300, acc: 240, grip: 8, mass: 1.9, turn: 3, nombre: 'Todoterreno', campo: 1, son: { w: 'sawtooth', f: 40, k: 0.26, q: 220, det: 0.5 } },
    pickup: { forma: 'pickup', alto: 20, L: 50, W: 22, max: 285, acc: 220, grip: 7.4, mass: 1.7, turn: 2.9, nombre: 'Ranchera', campo: 1, son: { w: 'square', f: 38, k: 0.24, q: 200, rat: 7 } },
    limusina: { forma: 'limusina', alto: 15, L: 70, W: 21, max: 300, acc: 200, grip: 7, mass: 1.9, turn: 2.2, nombre: 'Limusina', son: { w: 'triangle', f: 44, k: 0.26, q: 300 } },
    furgo: { forma: 'furgo', alto: 26, L: 50, W: 23, max: 255, acc: 190, grip: 7, mass: 1.7, turn: 2.8, nombre: 'Furgoneta', son: { w: 'square', f: 42, k: 0.25, q: 210, rat: 11 } },
    camion: { forma: 'camion', alto: 32, L: 72, W: 26, max: 215, acc: 120, grip: 6.5, mass: 3.6, turn: 2, nombre: 'Camión de reparto', son: { w: 'square', f: 30, k: 0.2, q: 170, rat: 13 } },
    bus: { forma: 'bus', alto: 34, L: 92, W: 25, max: 220, acc: 130, grip: 6.5, mass: 4, turn: 1.9, nombre: 'Autobús', son: { w: 'square', f: 34, k: 0.2, q: 180, rat: 8 } },
    tanque: { forma: 'tanque', alto: 20, L: 50, W: 27, max: 190, acc: 180, grip: 11, mass: 8, turn: 2.7, nombre: 'Tanque de desfile', campo: 1, son: { w: 'square', f: 26, k: 0.17, q: 150, rat: 16 } },
    moto: { forma: 'moto', alto: 14, L: 24, W: 10, max: 330, acc: 380, grip: 9.5, mass: 0.4, turn: 4.3, nombre: 'Ciclomotor', son: { w: 'square', f: 95, k: 0.55, q: 900, rat: 22 } },
    motaza: { forma: 'moto', alto: 15, L: 30, W: 11, max: 450, acc: 470, grip: 9.5, mass: 0.5, turn: 4, nombre: 'Moto gorda', son: { w: 'sawtooth', f: 78, k: 0.62, q: 800, det: 1.26 } },
    poli: { forma: 'berlina', alto: 16, L: 44, W: 20, max: 390, acc: 330, grip: 8.5, mass: 1.3, turn: 3.4, nombre: 'Coche patrulla', son: { w: 'sawtooth', f: 50, k: 0.34, q: 320 } }
  };
  (function () { for (var k in M.VT) { M.VT[k].L = Math.round(M.VT[k].L * 1.2); M.VT[k].W = Math.round(M.VT[k].W * 1.2); M.VT[k].alto = Math.round(M.VT[k].alto * 1.2); } })();
  var COLS = ['#e8392b', '#2f7fe0', '#f2f0e6', '#3b3e56', '#9aa3b5', '#ffc21a', '#2fae62', '#9b4fd0', '#ff7d1f', '#fff8ea', '#14b3b3', '#e0407a'];
  A.carColors = COLS;
  function carBody(g, L, W, col, o) {
    o = o || {};
    g.fillStyle = '#17171b';
    [0.2, 0.78].forEach(function (f) { g.fillRect(L * f - 4.5, -1.3, 9, 3.2); g.fillRect(L * f - 4.5, W - 1.9, 9, 3.2); });
    rr(g, 0, 0, L, W, W * (o.r || 0.3)); g.fillStyle = col; g.fill();
    g.strokeStyle = shade(col, -0.35); g.lineWidth = 1; g.stroke();
    g.fillStyle = shade(col, 0.16); g.fillRect(L * 0.72, W * 0.12, L * 0.2, W * 0.76);   // capó
    var gl = '#27313d';
    poly(g, [L * 0.60, W * 0.16, L * 0.71, W * 0.09, L * 0.71, W * 0.91, L * 0.60, W * 0.84], gl);          // parabrisas
    poly(g, [L * 0.25, W * 0.18, L * 0.17, W * 0.12, L * 0.17, W * 0.88, L * 0.25, W * 0.82], gl);          // luneta
    g.fillStyle = shade(col, 0.07); rr(g, L * 0.26, W * 0.13, L * 0.33, W * 0.74, 2.5); g.fill();
    g.fillStyle = gl; g.fillRect(L * 0.29, W * 0.07, L * 0.28, 1.3); g.fillRect(L * 0.29, W * 0.93 - 1.3, L * 0.28, 1.3);
    g.fillStyle = '#fff3b8'; g.fillRect(L - 2.2, W * 0.1, 2.2, W * 0.18); g.fillRect(L - 2.2, W * 0.72, 2.2, W * 0.18);
    g.fillStyle = '#d3382b'; g.fillRect(0, W * 0.1, 1.8, W * 0.2); g.fillRect(0, W * 0.7, 1.8, W * 0.2);
  }
  var vehDraw = {
    compacto: function (g, v, col) { carBody(g, v.L, v.W, col, { r: 0.34 }); },
    berlina: function (g, v, col) { carBody(g, v.L, v.W, col); },
    deportivo: function (g, v, col) {
      carBody(g, v.L, v.W, col, { r: 0.4 });
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(v.L * 0.72, v.W * 0.4, v.L * 0.24, v.W * 0.07); g.fillRect(v.L * 0.72, v.W * 0.53, v.L * 0.24, v.W * 0.07);
      g.fillStyle = shade(col, -0.4); g.fillRect(0.5, 1, 3, v.W - 2);
    },
    taxi: function (g, v) {
      carBody(g, v.L, v.W, '#f4f3ee');
      g.save(); rr(g, 0, 0, v.L, v.W, 6); g.clip();
      poly(g, [v.L * 0.44, 0, v.L * 0.53, 0, v.L * 0.47, v.W * 0.14, v.L * 0.38, v.W * 0.14], '#cf2f2a');
      poly(g, [v.L * 0.44, v.W, v.L * 0.53, v.W, v.L * 0.47, v.W * 0.86, v.L * 0.38, v.W * 0.86], '#cf2f2a');
      g.restore();
      box(g, v.L * 0.4, v.W * 0.36, 4, v.W * 0.28, '#2fbf5b');
    },
    poli: function (g, v) {
      carBody(g, v.L, v.W, '#f2f4f7');
      g.save(); rr(g, 0, 0, v.L, v.W, 6); g.clip();
      for (var i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#1c4fa3' : '#f4d21f'; g.fillRect(4 + i * 4.2, 0, 4.2, 2.4); g.fillRect(4 + i * 4.2, v.W - 2.4, 4.2, 2.4); }
      box(g, v.L * 0.74, v.W * 0.14, v.L * 0.17, v.W * 0.72, '#1c4fa3');
      g.restore();
      box(g, v.L * 0.4, v.W * 0.2, 4.5, v.W * 0.6, '#30343c');
    },
    furgo: function (g, v, col) {
      g.fillStyle = '#17171b';
      [0.18, 0.8].forEach(function (f) { g.fillRect(v.L * f - 5, -1.3, 10, 3.2); g.fillRect(v.L * f - 5, v.W - 1.9, 10, 3.2); });
      rr(g, 0, 0, v.L, v.W, 4); g.fillStyle = col; g.fill(); g.strokeStyle = shade(col, -0.35); g.lineWidth = 1; g.stroke();
      g.fillStyle = shade(col, 0.1); g.fillRect(2, 2, v.L * 0.66, v.W - 4);
      g.strokeStyle = shade(col, -0.15); g.strokeRect(2.5, 2.5, v.L * 0.66 - 1, v.W - 5);
      poly(g, [v.L * 0.78, v.W * 0.1, v.L * 0.88, v.W * 0.06, v.L * 0.88, v.W * 0.94, v.L * 0.78, v.W * 0.9], '#27313d');
      g.fillStyle = '#fff3b8'; g.fillRect(v.L - 2, 2, 2, 4); g.fillRect(v.L - 2, v.W - 6, 2, 4);
      g.fillStyle = '#d3382b'; g.fillRect(0, 2, 1.8, 4); g.fillRect(0, v.W - 6, 1.8, 4);
    },
    tanque: function (g, v, col) {
      var c = col && col !== '#888' ? col : '#6f8f3d';
      g.fillStyle = '#2b2f22'; rr(g, 0, -1, v.L, 8.5, 3); g.fill(); rr(g, 0, v.W - 7.5, v.L, 8.5, 3); g.fill();
      g.fillStyle = '#565c46'; for (var i = 3; i < v.L - 3; i += 5) { g.fillRect(i, -0.2, 2.2, 6.6); g.fillRect(i, v.W - 6.4, 2.2, 6.6); }
      rr(g, 2, 5, v.L - 4, v.W - 10, 4); g.fillStyle = c; g.fill(); g.strokeStyle = shade(c, -0.4); g.lineWidth = 1; g.stroke();
      box(g, v.L * 0.76, 7.5, 3.5, v.W - 15, shade(c, -0.22)); box(g, 4, 7.5, 5, v.W - 15, shade(c, -0.18));
      box(g, v.L * 0.42, v.W / 2 - 2.3, v.L * 0.56, 4.6, shade(c, -0.38)); box(g, v.L * 0.9, v.W / 2 - 3.2, v.L * 0.09, 6.4, shade(c, -0.52));
      circ(g, v.L * 0.42, v.W / 2, v.W * 0.31, shade(c, 0.16)); g.strokeStyle = shade(c, -0.4); g.stroke();
      circ(g, v.L * 0.36, v.W / 2 - 3.2, 2.8, shade(c, -0.28)); circ(g, v.L * 0.5, v.W / 2 + 3, 1.5, '#ffd23f');
    },
    bus: function (g, v) {
      g.fillStyle = '#17171b';
      [0.14, 0.72, 0.86].forEach(function (f) { g.fillRect(v.L * f - 6, -1.4, 12, 3.4); g.fillRect(v.L * f - 6, v.W - 2, 12, 3.4); });
      rr(g, 0, 0, v.L, v.W, 5); g.fillStyle = '#1e73c8'; g.fill(); g.strokeStyle = '#124a85'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#e9eef2'; rr(g, 4, 3, v.L - 14, v.W - 6, 3); g.fill();
      g.fillStyle = '#b9c2c9'; for (var i = 0; i < 3; i++) g.fillRect(12 + i * 24, v.W / 2 - 4, 14, 8);
      poly(g, [v.L - 9, 2, v.L - 2.5, 3.5, v.L - 2.5, v.W - 3.5, v.L - 9, v.W - 2], '#27313d');
      g.fillStyle = '#ffd23f'; g.fillRect(v.L - 9, 0.6, 5, 1.6); g.fillRect(v.L - 9, v.W - 2.2, 5, 1.6);
      g.fillStyle = '#d3382b'; g.fillRect(0, 3, 1.8, 4); g.fillRect(0, v.W - 7, 1.8, 4);
    },
    clasico: function (g, v, col) {
      carBody(g, v.L, v.W, col, { r: 0.46 });
      g.fillStyle = '#d9dde2'; g.fillRect(v.L - 3.2, v.W * 0.3, 1.6, v.W * 0.4); g.fillRect(0.6, v.W * 0.3, 1.4, v.W * 0.4);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(v.L * 0.74, v.W * 0.47, v.L * 0.18, v.W * 0.06);
    },
    descapotable: function (g, v, col) {
      g.fillStyle = '#17171b';
      [0.2, 0.78].forEach(function (f) { g.fillRect(v.L * f - 5, -1.4, 10, 3.4); g.fillRect(v.L * f - 5, v.W - 2, 10, 3.4); });
      rr(g, 0, 0, v.L, v.W, v.W * 0.36); g.fillStyle = col; g.fill(); g.strokeStyle = shade(col, -0.35); g.lineWidth = 1; g.stroke();
      g.fillStyle = shade(col, 0.16); g.fillRect(v.L * 0.68, v.W * 0.12, v.L * 0.24, v.W * 0.76);
      rr(g, v.L * 0.22, v.W * 0.14, v.L * 0.4, v.W * 0.72, 3); g.fillStyle = '#3b2f2a'; g.fill();           // habitáculo abierto
      g.fillStyle = '#7a4a2a'; rr(g, v.L * 0.26, v.W * 0.2, v.L * 0.13, v.W * 0.26, 2); g.fill(); rr(g, v.L * 0.26, v.W * 0.54, v.L * 0.13, v.W * 0.26, 2); g.fill();
      rr(g, v.L * 0.43, v.W * 0.2, v.L * 0.12, v.W * 0.26, 2); g.fill(); rr(g, v.L * 0.43, v.W * 0.54, v.L * 0.12, v.W * 0.26, 2); g.fill();
      poly(g, [v.L * 0.6, v.W * 0.14, v.L * 0.66, v.W * 0.08, v.L * 0.66, v.W * 0.92, v.L * 0.6, v.W * 0.86], 'rgba(160,210,235,.85)');
      g.fillStyle = shade(col, -0.2); g.fillRect(v.L * 0.06, v.W * 0.14, v.L * 0.14, v.W * 0.72);
      g.fillStyle = '#fff3b8'; g.fillRect(v.L - 2.4, v.W * 0.1, 2.4, v.W * 0.18); g.fillRect(v.L - 2.4, v.W * 0.72, 2.4, v.W * 0.18);
      g.fillStyle = '#d3382b'; g.fillRect(0, v.W * 0.1, 2, v.W * 0.2); g.fillRect(0, v.W * 0.7, 2, v.W * 0.2);
    },
    todoterreno: function (g, v, col) {
      g.fillStyle = '#101013';
      [0.2, 0.78].forEach(function (f) { g.fillRect(v.L * f - 7, -2.6, 14, 5); g.fillRect(v.L * f - 7, v.W - 2.4, 14, 5); });
      rr(g, 0, 0, v.L, v.W, 5); g.fillStyle = col; g.fill(); g.strokeStyle = shade(col, -0.4); g.lineWidth = 1.2; g.stroke();
      g.fillStyle = shade(col, 0.14); g.fillRect(v.L * 0.72, 2.5, v.L * 0.22, v.W - 5);
      poly(g, [v.L * 0.6, v.W * 0.12, v.L * 0.7, v.W * 0.08, v.L * 0.7, v.W * 0.92, v.L * 0.6, v.W * 0.88], '#27313d');
      g.fillStyle = shade(col, 0.06); rr(g, v.L * 0.12, v.W * 0.1, v.L * 0.47, v.W * 0.8, 3); g.fill();
      g.strokeStyle = '#c9ccd1'; g.lineWidth = 1.4; g.strokeRect(v.L * 0.17, v.W * 0.18, v.L * 0.36, v.W * 0.64);   // baca
      g.beginPath(); g.moveTo(v.L * 0.29, v.W * 0.18); g.lineTo(v.L * 0.29, v.W * 0.82); g.moveTo(v.L * 0.41, v.W * 0.18); g.lineTo(v.L * 0.41, v.W * 0.82); g.stroke();
      g.fillStyle = '#2a2d33'; g.beginPath(); g.arc(1.5, v.W / 2, v.W * 0.2, 0, 7); g.fill();                         // rueda de repuesto
      g.fillStyle = '#3a3d44'; g.fillRect(v.L - 2.2, 2, 2.2, v.W - 4);
      g.fillStyle = '#fff3b8'; g.fillRect(v.L - 2.4, 2.5, 2.4, 5); g.fillRect(v.L - 2.4, v.W - 7.5, 2.4, 5);
    },
    pickup: function (g, v, col) {
      g.fillStyle = '#101013';
      [0.18, 0.8].forEach(function (f) { g.fillRect(v.L * f - 6, -2, 12, 4); g.fillRect(v.L * f - 6, v.W - 2, 12, 4); });
      rr(g, 0, 0, v.L, v.W, 4); g.fillStyle = col; g.fill(); g.strokeStyle = shade(col, -0.4); g.lineWidth = 1; g.stroke();
      g.fillStyle = '#4a4038'; g.fillRect(2.5, 2.5, v.L * 0.4, v.W - 5); g.strokeStyle = shade(col, -0.25); g.strokeRect(2.5, 2.5, v.L * 0.4, v.W - 5);
      g.fillStyle = '#b98a55'; g.fillRect(6, 5, 9, 8); g.fillStyle = '#8d6336'; g.fillRect(17, v.W - 14, 8, 8);
      g.fillStyle = shade(col, 0.08); rr(g, v.L * 0.47, v.W * 0.1, v.L * 0.24, v.W * 0.8, 3); g.fill();
      poly(g, [v.L * 0.7, v.W * 0.12, v.L * 0.78, v.W * 0.08, v.L * 0.78, v.W * 0.92, v.L * 0.7, v.W * 0.88], '#27313d');
      g.fillStyle = shade(col, 0.16); g.fillRect(v.L * 0.8, 2.5, v.L * 0.16, v.W - 5);
      g.fillStyle = '#fff3b8'; g.fillRect(v.L - 2.4, 2.5, 2.4, 5); g.fillRect(v.L - 2.4, v.W - 7.5, 2.4, 5);
      g.fillStyle = '#d3382b'; g.fillRect(0, 2.5, 2, 5); g.fillRect(0, v.W - 7.5, 2, 5);
    },
    limusina: function (g, v) {
      carBody(g, v.L, v.W, '#16171c', { r: 0.26 });
      g.fillStyle = '#16171c'; g.fillRect(v.L * 0.2, 1, v.L * 0.45, v.W - 2);
      g.fillStyle = '#23252c'; rr(g, v.L * 0.16, v.W * 0.13, v.L * 0.5, v.W * 0.74, 3); g.fill();
      g.fillStyle = '#3a4654'; for (var i = 0; i < 5; i++) { g.fillRect(v.L * 0.2 + i * v.L * 0.09, v.W * 0.07, v.L * 0.06, 1.6); g.fillRect(v.L * 0.2 + i * v.L * 0.09, v.W * 0.93 - 1.6, v.L * 0.06, 1.6); }
      g.fillStyle = '#d9b54a'; g.fillRect(v.L - 4, v.W / 2 - 1, 3, 2);
    },
    camion: function (g, v, col) {
      g.fillStyle = '#101013';
      [0.14, 0.3, 0.86].forEach(function (f) { g.fillRect(v.L * f - 6, -2, 12, 4); g.fillRect(v.L * f - 6, v.W - 2, 12, 4); });
      rr(g, 0, 1, v.L * 0.74, v.W - 2, 3); g.fillStyle = '#e9e6de'; g.fill(); g.strokeStyle = '#9a968c'; g.lineWidth = 1; g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.12)'; for (var i = 1; i < 6; i++) { g.beginPath(); g.moveTo(v.L * 0.74 * i / 6, 2); g.lineTo(v.L * 0.74 * i / 6, v.W - 2); g.stroke(); }
      g.fillStyle = col; g.fillRect(4, v.W / 2 - 3, v.L * 0.5, 6);
      rr(g, v.L * 0.77, 2.5, v.L * 0.23, v.W - 5, 4); g.fillStyle = col; g.fill(); g.strokeStyle = shade(col, -0.4); g.stroke();
      poly(g, [v.L * 0.87, 4, v.L * 0.95, 5, v.L * 0.95, v.W - 5, v.L * 0.87, v.W - 4], '#27313d');
      g.fillStyle = '#fff3b8'; g.fillRect(v.L - 2.4, 3.5, 2.4, 5); g.fillRect(v.L - 2.4, v.W - 8.5, 2.4, 5);
      g.fillStyle = '#d3382b'; g.fillRect(0, 2.5, 2, 5); g.fillRect(0, v.W - 7.5, 2, 5);
    },
    motaza: function (g, v, col) {
      g.fillStyle = '#17171b'; rr(g, 0, v.W / 2 - 2.6, 10, 5.2, 2.2); g.fill(); rr(g, v.L - 9, v.W / 2 - 2.2, 9, 4.4, 2); g.fill();
      g.fillStyle = col; rr(g, 6, v.W / 2 - 4.6, v.L - 12, 9.2, 4); g.fill();
      g.fillStyle = '#c9ccd1'; g.fillRect(4, v.W / 2 - 6, 9, 1.8); g.fillRect(4, v.W / 2 + 4.2, 9, 1.8);           // escapes
      g.fillStyle = '#2a2a30'; rr(g, 8, v.W / 2 - 3, 11, 6, 2.4); g.fill();
      g.fillStyle = '#555b66'; g.fillRect(v.L - 11, 0.2, 2.2, v.W - 0.4);
      g.fillStyle = '#fff3b8'; g.fillRect(v.L - 5, v.W / 2 - 2, 2.4, 4);
    },
    moto: function (g, v, col) {
      g.fillStyle = '#17171b'; rr(g, 0, v.W / 2 - 1.8, 7, 3.6, 1.6); g.fill(); rr(g, v.L - 7, v.W / 2 - 1.8, 7, 3.6, 1.6); g.fill();
      g.fillStyle = col; rr(g, 4, v.W / 2 - 3.6, v.L - 9, 7.2, 3.2); g.fill();
      g.fillStyle = '#2a2a30'; rr(g, 6, v.W / 2 - 2.6, 9, 5.2, 2); g.fill();
      g.fillStyle = '#555b66'; g.fillRect(v.L - 8.5, 0.4, 1.8, v.W - 0.8);
      g.fillStyle = '#fff3b8'; g.fillRect(v.L - 4.5, v.W / 2 - 1.5, 2, 3);
    }
  };
  A.veh = function (type, col) {
    var k = 'v:' + type + (col || '');
    if (cache[k]) return cache[k];
    var v = M.VT[type], pad = 3, s = 3;
    var c = mk(v.L + pad * 2, v.W + pad * 2, s, function (g) { vehDraw[type](g, v, col || '#888'); }, pad, pad);
    return (cache[k] = { c: ink(c, 5), w: v.L + pad * 2 + 10 / s, h: v.W + pad * 2 + 10 / s });
  };

  /* ---------- Árboles ---------- */
  A.tree = function (k) {
    var key = 't' + k; if (cache[key]) return cache[key];
    var pal = [['#5f9a48', '#74b157', '#8cc468'], ['#3f7d44', '#4f9150', '#69a85f'], ['#6aa03a', '#86b84a', '#a3cc5c']][k], rnd = M.rng(77 + k);
    var c = mk(56, 56, 2, function (g) {
      circ(g, 31, 32, 22, 'rgba(20,30,40,.25)');
      circ(g, 28, 28, 22, pal[0]);
      for (var i = 0; i < 9; i++) circ(g, 28 + (rnd() - 0.5) * 26, 28 + (rnd() - 0.5) * 26, 6 + rnd() * 6, pal[1]);
      for (i = 0; i < 6; i++) circ(g, 24 + (rnd() - 0.5) * 20, 23 + (rnd() - 0.5) * 20, 3 + rnd() * 4, pal[2]);
    });
    return (cache[key] = { c: ink(c, 3), w: 59, h: 59 });
  };

  /* ---------- Mobiliario ---------- */
  var PROP = {
    binY: { r: 7, m: 0.5, w: 16, h: 13, d: function (g) { bin(g, '#f2c230'); } },
    binB: { r: 7, m: 0.5, w: 16, h: 13, d: function (g) { bin(g, '#2f76c9'); } },
    binG: { r: 7, m: 0.5, w: 16, h: 13, d: function (g) { bin(g, '#3f9b55'); } },
    binK: { r: 7, m: 0.5, w: 16, h: 13, d: function (g) { bin(g, '#6c7078'); } },
    cone: { r: 4, m: 0.1, w: 10, h: 10, d: function (g) { circ(g, 5, 5, 4.6, '#e8641f'); circ(g, 5, 5, 3, '#fff'); circ(g, 5, 5, 1.6, '#e8641f'); } },
    scooter: { r: 5, m: 0.25, w: 20, h: 8, d: function (g) { box(g, 2, 3, 15, 2.2, '#22252b'); box(g, 15, 0.8, 1.8, 6.4, '#22252b'); circ(g, 2.4, 4.1, 2, '#111'); circ(g, 17.4, 4.1, 2, '#111'); box(g, 5, 2.6, 8, 3, '#3ecf8e'); } },
    chair: { r: 4, m: 0.1, w: 9, h: 9, d: function (g) { box(g, 1, 1, 7, 7, '#c9ccd1'); box(g, 1, 1, 2, 7, '#8b9099'); } },
    table: { r: 8, m: 0.3, w: 30, h: 30, d: function (g) { circ(g, 16, 17, 13, 'rgba(20,20,40,.2)'); for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4efe6' : '#d0473a'; g.beginPath(); g.moveTo(15, 15); g.arc(15, 15, 13, i * Math.PI / 4, (i + 1) * Math.PI / 4); g.fill(); } circ(g, 15, 15, 1.6, '#7a2a22'); } },
    bench: { r: 6, m: 0.8, w: 22, h: 9, d: function (g) { box(g, 1, 1, 20, 7, '#8a5a36'); g.fillStyle = '#a8743f'; g.fillRect(1, 2.5, 20, 1); g.fillRect(1, 5, 20, 1); box(g, 0, 0, 1.6, 9, '#3a3d44'); box(g, 20.4, 0, 1.6, 9, '#3a3d44'); } },
    mailbox: { r: 5, m: 0.6, w: 11, h: 11, d: function (g) { circ(g, 5.5, 5.5, 5, '#f0c419'); circ(g, 5.5, 5.5, 3.2, '#d8ab0c'); box(g, 3.5, 5, 4, 1, '#333'); } },
    box: { r: 6, m: 0.2, w: 13, h: 13, d: function (g) { box(g, 0.5, 0.5, 12, 12, '#b98a55'); box(g, 2, 2, 9, 9, '#8d6336'); [[4, 4], [8, 5], [5, 8], [9, 9]].forEach(function (p) { circ(g, p[0], p[1], 2, '#f28c28'); }); } },
    stall: { r: 14, m: 3, w: 40, h: 28, d: function (g, o) { var cs = ['#d0473a', '#2e6fb7', '#3f9b55', '#e0a020'][o || 0]; box(g, 3, 4, 36, 23, 'rgba(20,20,40,.2)'); for (var i = 0; i < 6; i++) box(g, 1 + i * 6, 1, 6, 24, i % 2 ? '#f4efe6' : cs); g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(1, 1, 36, 24); } }
  };
  function bin(g, col) { rr(g, 1, 1, 14, 11, 2.5); g.fillStyle = '#3d4148'; g.fill(); rr(g, 1.5, 1.5, 13, 7.5, 2.5); g.fillStyle = col; g.fill(); box(g, 5, 4.2, 6, 1.4, 'rgba(0,0,0,.35)'); }
  M.PROP = PROP;
  A.prop = function (k, o) {
    var key = 'p' + k + (o || 0); if (cache[key]) return cache[key];
    var p = PROP[k];
    return (cache[key] = { c: ink(mk(p.w + 4, p.h + 4, 3, function (g) { p.d(g, o); }), 3), w: p.w + 6, h: p.h + 6 });
  };

  /* ---------- Monumentos en alzado (base en y=0, hacia arriba y negativo) ---------- */
  var STONE = '#d6cfbf', STONE_D = '#b3ab99', STONE_L = '#ebe6d8', BRONZE = '#4b4038', SLATE = '#5d6675', WATER = '#74bcdc', GLASS = '#8fb9d4';
  function basin(g, rx, ry) { ell(g, 0, 4, rx + 4, ry + 3, STONE_D); ell(g, 0, 3, rx + 2, ry + 1.5, STONE_L); ell(g, 0, 3.5, rx - 1, ry - 0.5, WATER); ell(g, -rx * 0.3, 2, rx * 0.35, ry * 0.3, 'rgba(255,255,255,.35)'); }
  function jets(g, xs, h) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4; xs.forEach(function (x) { g.beginPath(); g.moveTo(x, 2); g.quadraticCurveTo(x + (x < 0 ? 5 : -5), -h, x + (x < 0 ? 10 : -10), 3); g.stroke(); }); }
  function rider(g, x, y, s) { // estatua ecuestre de bronce
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = BRONZE;
    g.beginPath(); g.ellipse(0, -9, 8, 4, 0, 0, 7); g.fill();
    g.fillRect(-6, -8, 2, 8); g.fillRect(4, -8, 2, 8); g.fillRect(-2.5, -8, 1.6, 7); g.fillRect(1.5, -8, 1.6, 7);
    poly(g, [6, -11, 11, -17, 13, -15, 9, -8], BRONZE); poly(g, [-7, -10, -12, -5, -10, -4], BRONZE);
    g.fillRect(-1.5, -19, 3.4, 9); circ(g, 0.2, -21, 2.1, BRONZE);
    g.restore();
  }
  var SPR = {
    puertaAlcala: { w: 140, h: 84, b: 8, d: function (g) {
      shadow(g, 130);
      box(g, -62, -50, 124, 50, STONE); box(g, -62, -56, 124, 6, STONE_L); box(g, -64, -51, 128, 2.5, STONE_D);
      box(g, -24, -72, 48, 18, STONE); box(g, -26, -74, 52, 3, STONE_L); poly(g, [-10, -74, 0, -84, 10, -74], STONE_D);
      [-58, -37, -22, 22, 37, 58].forEach(function (x) { box(g, x - 2, -50, 4, 50, STONE_L); });
      [-14.5, 0, 14.5].forEach(function (x) { }); arch(g, -29.5, 13, 36, '#6c7480'); arch(g, 0, 15, 40, '#6c7480'); arch(g, 29.5, 13, 36, '#6c7480');
      box(g, -53, -28, 11, 28, '#6c7480'); box(g, 42, -28, 11, 28, '#6c7480');
      box(g, -53, -34, 11, 2, STONE_D); box(g, 42, -34, 11, 2, STONE_D);
      [-48, 48, -30, 30].forEach(function (x) { circ(g, x, -59, 2.4, STONE_L); box(g, x - 1.4, -59, 2.8, 4, STONE_L); });
      box(g, -66, -2, 132, 3, STONE_D);
      for (var i = -5; i <= 5; i++) { circ(g, i * 12, 5, 3, i % 2 ? '#e0483c' : '#f2c230'); }
    } },
    puertaToledo: { w: 90, h: 66, b: 6, d: function (g) {
      shadow(g, 84); box(g, -40, -40, 80, 40, STONE); box(g, -42, -45, 84, 5, STONE_L); box(g, -16, -56, 32, 12, STONE);
      poly(g, [-9, -56, 0, -66, 9, -56], STONE_D); arch(g, 0, 18, 32, '#6c7480'); box(g, -33, -22, 10, 22, '#6c7480'); box(g, 23, -22, 10, 22, '#6c7480');
      [-38, -19, 19, 38].forEach(function (x) { box(g, x - 1.5, -40, 3, 40, STONE_L); });
    } },
    cibeles: { w: 110, h: 60, b: 24, d: function (g) {
      basin(g, 46, 17); jets(g, [-34, 34, -22, 22], 16);
      box(g, -6, -10, 26, 12, STONE_L); circ(g, 4, 2, 5.5, STONE_D); circ(g, 16, 2, 5.5, STONE_D); circ(g, 4, 2, 2, STONE_L); circ(g, 16, 2, 2, STONE_L);
      poly(g, [4, -10, 8, -30, 16, -30, 20, -10], STONE_L); circ(g, 12, -34, 4.4, STONE_L); box(g, 9, -41, 6, 4, STONE_D);
      g.strokeStyle = STONE_D; g.lineWidth = 1.5; g.beginPath(); g.moveTo(18, -24); g.lineTo(24, -40); g.stroke();
      [-30, -18].forEach(function (x, i) { ell(g, x, -5 + i, 9, 5, STONE_L); circ(g, x - 8, -9 + i, 5, STONE); circ(g, x - 9, -9 + i, 3, STONE_L); box(g, x - 6, -2 + i, 2.4, 5, STONE_L); box(g, x + 4, -2 + i, 2.4, 5, STONE_L); });
    } },
    neptuno: { w: 90, h: 64, b: 22, d: function (g) {
      basin(g, 38, 15); jets(g, [-28, 28], 14);
      poly(g, [-14, 0, -18, -12, 18, -12, 14, 0], STONE_L); ell(g, 0, -12, 18, 4, STONE);
      [-22, 22].forEach(function (x) { ell(g, x, -3, 7, 4, STONE); });
      poly(g, [-4, -12, -3, -34, 5, -34, 6, -12], STONE_L); circ(g, 1, -38, 4, STONE_L);
      g.strokeStyle = BRONZE; g.lineWidth = 1.6; g.beginPath(); g.moveTo(11, -10); g.lineTo(11, -56); g.moveTo(7, -50); g.lineTo(7, -56); g.moveTo(15, -50); g.lineTo(15, -56); g.moveTo(7, -50); g.lineTo(15, -50); g.stroke();
    } },
    fuente: { w: 100, h: 46, b: 24, d: function (g) { basin(g, 44, 17); jets(g, [-30, 30, -16, 16], 18); box(g, -3, -16, 6, 20, STONE_L); ell(g, 0, -14, 16, 4, STONE); ell(g, 0, -15, 13, 2.6, WATER); ell(g, 0, -26, 8, 2.5, STONE); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -27); g.lineTo(0, -42); g.stroke(); } },
    fuentePeq: { w: 64, h: 34, b: 16, d: function (g) { basin(g, 26, 10); jets(g, [-16, 16], 12); box(g, -2.5, -12, 5, 14, STONE_L); ell(g, 0, -12, 10, 3, STONE); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -13); g.lineTo(0, -28); g.stroke(); } },
    obelisco: { w: 40, h: 150, b: 8, d: function (g) { shadow(g, 34); box(g, -10, -8, 20, 8, STONE_D); poly(g, [-5, -8, 5, -8, 2, -146, -2, -146], '#d9b54a'); poly(g, [0, -8, 5, -8, 2, -146, 0, -146], '#b8932f'); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.6; for (var y = -14; y > -140; y -= 7) { g.beginPath(); g.moveTo(-5, y); g.lineTo(5, y); g.stroke(); } } },
    oso: { w: 46, h: 62, b: 6, d: function (g) {
      shadow(g, 30); box(g, -11, -14, 22, 14, STONE); box(g, -13, -17, 26, 4, STONE_L); box(g, -13, -2, 26, 3, STONE_D);
      box(g, 3.5, -46, 3.4, 30, '#5a4636'); circ(g, 6, -50, 10, '#3f8f4a'); circ(g, 1, -46, 6, '#4fa25a'); circ(g, 11, -45, 6, '#357f40');
      [[2, -52], [8, -55], [11, -48], [5, -44], [-2, -46], [12, -53]].forEach(function (p) { circ(g, p[0], p[1], 1.5, '#e0362c'); });
      g.fillStyle = BRONZE; g.beginPath(); g.ellipse(-3.5, -28, 5.5, 10, 0.15, 0, 7); g.fill(); circ(g, -1.5, -40, 4.2, BRONZE); circ(g, -4, -43.5, 1.5, BRONZE); circ(g, 1, -43.5, 1.5, BRONZE);
      g.fillRect(-7.5, -20, 3, 4); g.fillRect(-2.5, -20, 3, 4); poly(g, [-1, -36, 5, -40, 5, -37, 0, -32], BRONZE);
    } },
    ecuestre: { w: 44, h: 58, b: 6, d: function (g) { shadow(g, 30); box(g, -10, -22, 20, 22, STONE); box(g, -12, -25, 24, 4, STONE_L); box(g, -13, -3, 26, 3, STONE_D); rider(g, 0, -25, 1.25); } },
    angel: { w: 40, h: 64, b: 6, d: function (g) { shadow(g, 26); box(g, -9, -8, 18, 8, STONE_D); box(g, -4, -36, 8, 28, STONE); box(g, -6, -39, 12, 3, STONE_L); g.fillStyle = BRONZE; poly(g, [-2, -39, -12, -56, -3, -50], BRONZE); poly(g, [2, -39, 13, -58, 4, -50], BRONZE); g.fillRect(-2, -52, 4, 13); circ(g, 0, -55, 2.6, BRONZE); } },
    cervantes: { w: 60, h: 80, b: 6, d: function (g) { shadow(g, 46); box(g, -20, -8, 40, 8, STONE_D); poly(g, [-9, -8, 9, -8, 6, -62, -6, -62], STONE); box(g, -8, -64, 16, 3, STONE_L); circ(g, 0, -70, 6, STONE_L); rider(g, -13, -8, 0.8); rider(g, 12, -8, 0.6); box(g, -3, -34, 6, 14, STONE_L); circ(g, 0, -37, 2.8, STONE_L); } },
    correos: { w: 132, h: 104, b: 2, d: function (g) {
      box(g, -64, -52, 128, 52, '#b9523f'); box(g, -64, -56, 128, 5, STONE_L); box(g, -64, -27, 128, 2.5, STONE_L);
      wins(g, -60, -50, 120, 21, 9, 1, '#2f3945', 7, 14); wins(g, -60, -23, 120, 22, 9, 1, '#2f3945', 7, 15);
      box(g, -9, -24, 18, 24, STONE_L); arch(g, 0, 10, 20, '#2f3945');
      box(g, -13, -80, 26, 26, STONE_L); box(g, -15, -82, 30, 3, STONE); circ(g, 0, -67, 8.5, '#f6f3ea'); g.strokeStyle = '#222'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, -67, 8.5, 0, 7); g.moveTo(0, -67); g.lineTo(0, -73.5); g.moveTo(0, -67); g.lineTo(4, -65); g.stroke();
      box(g, -6, -92, 12, 10, STONE); box(g, -1, -100, 2, 8, '#444'); circ(g, 0, -101, 3, '#e5b93a');
    } },
    palacio: { w: 300, h: 96, b: 2, d: function (g) {
      box(g, -144, -64, 288, 64, '#e4e1d8'); box(g, -144, -22, 288, 22, '#cfcabd'); box(g, -146, -68, 292, 5, '#f3f1ea');
      box(g, -40, -74, 80, 10, '#e4e1d8'); box(g, -42, -77, 84, 4, '#f3f1ea');
      wins(g, -140, -60, 280, 16, 21, 1, '#3a4654', 6, 12); wins(g, -140, -42, 280, 16, 21, 1, '#3a4654', 6, 11); wins(g, -140, -19, 280, 16, 21, 1, '#4a5563', 6, 12);
      for (var x = -140; x <= 140; x += 13.33) box(g, x - 1.2, -64, 2.4, 42, '#f3f1ea');
      for (x = -136; x <= 136; x += 16) { box(g, x - 1.5, -74, 3, 6, '#f3f1ea'); }
      arch(g, 0, 12, 18, '#3a4654'); arch(g, -18, 9, 15, '#3a4654'); arch(g, 18, 9, 15, '#3a4654');
    } },
    almudena: { w: 230, h: 140, b: 2, d: function (g) {
      box(g, -78, -58, 156, 58, '#dedbd2'); poly(g, [-34, -58, 0, -78, 34, -58], '#cfcabd'); box(g, -80, -60, 160, 3, '#f1efe8');
      [-96, 96].forEach(function (x) { box(g, x - 16, -92, 32, 92, '#e4e1d8'); box(g, x - 18, -95, 36, 4, '#f1efe8'); poly(g, [x - 13, -95, x, -124, x + 13, -95], SLATE); box(g, x - 5, -80, 10, 16, '#3a4654'); box(g, x - 5, -52, 10, 14, '#3a4654'); box(g, x - 0.8, -132, 1.6, 9, '#444'); });
      box(g, -24, -84, 48, 12, '#dedbd2'); g.fillStyle = SLATE; g.beginPath(); g.arc(0, -84, 25, Math.PI, 0); g.fill(); g.fillStyle = '#7a8494'; g.beginPath(); g.arc(-7, -86, 14, Math.PI, -0.5); g.fill();
      box(g, -3, -118, 6, 10, '#dedbd2'); box(g, -0.8, -128, 1.6, 10, '#444');
      arch(g, 0, 16, 30, '#3a4654'); arch(g, -34, 11, 22, '#3a4654'); arch(g, 34, 11, 22, '#3a4654'); circ(g, 0, -46, 7, '#5b7ea8');
    } },
    debod: { w: 210, h: 64, b: 6, d: function (g) {
      var sd = '#dcc48e', sdD = '#b79f6b', sdL = '#ecdcae';
      shadow(g, 190);
      [-78, -36].forEach(function (x) { poly(g, [x - 17, 0, x - 13, -38, x + 13, -38, x + 17, 0], sd); box(g, x - 15, -41, 30, 3.5, sdL); box(g, x - 6, -24, 12, 24, '#6f6652'); box(g, x - 8, -27, 16, 3, sdD); });
      box(g, 14, -42, 74, 42, sd); box(g, 12, -46, 78, 5, sdL); box(g, 14, -3, 74, 3, sdD);
      [26, 40, 62, 76].forEach(function (x) { box(g, x - 3, -40, 6, 38, sdL); box(g, x - 4, -40, 8, 4, sdD); });
      box(g, 45, -30, 12, 30, '#6f6652');
    } },
    edificioEspana: { w: 200, h: 200, b: 2, d: function (g) {
      var br = '#b9583f', st = '#e2d6c0';
      box(g, -94, -84, 188, 84, br); box(g, -64, -128, 128, 46, br); box(g, -36, -168, 72, 42, br); box(g, -16, -190, 32, 24, st);
      box(g, -96, -86, 192, 4, st); box(g, -66, -130, 132, 4, st); box(g, -38, -170, 76, 4, st); box(g, -94, -16, 188, 16, st);
      wins(g, -90, -80, 180, 62, 22, 6, st, 4, 6); wins(g, -60, -124, 120, 38, 15, 4, st, 4, 6); wins(g, -32, -164, 64, 34, 8, 4, st, 4, 5);
      box(g, -20, -128, 40, 112, st); wins(g, -18, -124, 36, 104, 4, 11, '#3a4654', 5, 6);
      [-86, 86].forEach(function (x) { box(g, x - 6, -98, 12, 14, st); }); arch(g, 0, 16, 14, '#3a4654');
    } },
    torreMadrid: { w: 110, h: 236, b: 2, d: function (g) {
      box(g, -50, -60, 100, 60, '#e9e6de'); box(g, -30, -226, 60, 170, '#f1eee6'); box(g, -34, -230, 68, 6, '#d9d5ca'); box(g, -8, -236, 16, 8, '#c9c5ba');
      wins(g, -27, -222, 54, 160, 6, 22, '#6f8296', 6, 4); wins(g, -46, -56, 92, 38, 10, 4, '#6f8296', 6, 5); box(g, -50, -14, 100, 14, '#d9d5ca');
      box(g, -30, -226, 6, 170, '#d9d5ca'); box(g, 24, -226, 6, 170, '#d9d5ca');
    } },
    capitol: { w: 166, h: 160, b: 2, d: function (g) {
      var cr = '#e6dccb', dk = '#bfb39d';
      box(g, -80, -96, 160, 96, cr); rr(g, -34, -124, 68, 124, 20); g.fillStyle = '#efe7d8'; g.fill(); box(g, -34, -60, 68, 60, '#efe7d8');
      for (var y = -90; y < -18; y += 13) { box(g, -80, y, 46, 5, '#3a4654'); box(g, 34, y, 46, 5, '#3a4654'); box(g, -80, y + 5, 160, 2, dk); }
      for (y = -112; y < -18; y += 13) { rr(g, -28, y, 56, 6, 3); g.fillStyle = '#3a4654'; g.fill(); }
      box(g, -80, -16, 160, 16, '#2a2d35'); box(g, -30, -14, 60, 9, '#f2c230');
      box(g, -26, -152, 52, 26, '#20232b'); g.strokeStyle = '#ff3d5a'; g.lineWidth = 1.5; g.strokeRect(-24.5, -150.5, 49, 23);
      g.fillStyle = '#ffe14d'; g.font = 'bold 12px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('MADRIZ', 0, -134.5);
      box(g, -1.5, -160, 3, 8, '#555');
    } },
    metropolis: { w: 156, h: 180, b: 2, d: function (g) {
      var cr = '#ece3cf', dk = '#cdbf9f';
      box(g, -74, -92, 148, 92, cr); rr(g, -30, -104, 60, 104, 14); g.fillStyle = '#f4ecda'; g.fill(); box(g, -30, -50, 60, 50, '#f4ecda');
      wins(g, -72, -86, 40, 60, 4, 4, '#3a4654', 6, 9); wins(g, 32, -86, 40, 60, 4, 4, '#3a4654', 6, 9); wins(g, -24, -70, 48, 44, 4, 3, '#3a4654', 6, 9);
      box(g, -76, -94, 152, 4, dk); box(g, -74, -20, 148, 3, dk);
      [-24, -12, 0, 12, 24].forEach(function (x) { box(g, x - 1.8, -100, 3.6, 26, '#fff8e6'); }); box(g, -32, -104, 64, 4, dk);
      g.fillStyle = '#2b2f38'; g.beginPath(); g.moveTo(-26, -104); g.quadraticCurveTo(-24, -142, 0, -146); g.quadraticCurveTo(24, -142, 26, -104); g.closePath(); g.fill();
      g.strokeStyle = '#d9b54a'; g.lineWidth = 1.4; [-14, 0, 14].forEach(function (x) { g.beginPath(); g.moveTo(x, -106); g.quadraticCurveTo(x * 0.8, -134, 0, -146); g.stroke(); });
      box(g, -6, -154, 12, 9, '#2b2f38'); g.fillStyle = '#d9b54a'; poly(g, [0, -160, -13, -176, -3, -166], '#d9b54a'); poly(g, [0, -160, 13, -176, 3, -166], '#d9b54a'); box(g, -1.6, -170, 3.2, 16, '#d9b54a'); circ(g, 0, -172, 2.6, '#d9b54a');
      arch(g, 0, 14, 16, '#3a4654');
    } },
    palacioCibeles: { w: 200, h: 160, b: 2, d: function (g) {
      var wt = '#f1eee6', dk = '#d2cdc0';
      box(g, -94, -70, 188, 70, wt); box(g, -96, -73, 192, 4, dk);
      [-80, 80].forEach(function (x) { box(g, x - 14, -100, 28, 100, wt); poly(g, [x - 14, -100, x, -126, x + 14, -100], dk); box(g, x - 1, -134, 2, 10, '#666'); wins(g, x - 10, -94, 20, 80, 2, 6, '#5d7186', 5, 8); });
      box(g, -20, -128, 40, 128, wt); box(g, -22, -130, 44, 4, dk); box(g, -12, -146, 24, 18, wt); poly(g, [-12, -146, 0, -160, 12, -146], dk);
      circ(g, 0, -112, 8, '#f8f6ee'); g.strokeStyle = '#333'; g.lineWidth = 1; g.beginPath(); g.arc(0, -112, 8, 0, 7); g.moveTo(0, -112); g.lineTo(0, -118); g.moveTo(0, -112); g.lineTo(4, -112); g.stroke();
      wins(g, -62, -64, 40, 54, 4, 4, '#5d7186', 5, 9); wins(g, 22, -64, 40, 54, 4, 4, '#5d7186', 5, 9); wins(g, -14, -96, 28, 60, 2, 4, '#5d7186', 6, 10);
      arch(g, 0, 16, 24, '#3a4654'); arch(g, -42, 10, 16, '#3a4654'); arch(g, 42, 10, 16, '#3a4654');
    } },
    prado: { w: 264, h: 78, b: 4, d: function (g) {
      var gr = '#d9d4c7', pk = '#d8a48c';
      box(g, -126, -40, 252, 40, pk); box(g, -126, -44, 252, 5, gr); box(g, -126, -12, 252, 12, gr);
      wins(g, -122, -38, 244, 24, 18, 1, '#4a5563', 6, 16);
      [-110, 110].forEach(function (x) { box(g, x - 16, -50, 32, 50, gr); box(g, x - 18, -53, 36, 4, '#ece8dc'); arch(g, x, 12, 26, '#4a5563'); });
      box(g, -34, -52, 68, 52, gr); poly(g, [-38, -52, 0, -70, 38, -52], '#ece8dc'); box(g, -38, -54, 76, 3, '#ece8dc');
      [-27, -16, -5, 6, 17, 28].forEach(function (x) { box(g, x - 2, -50, 4, 46, '#f3f0e6'); });
      box(g, -6, -12, 12, 12, STONE_D); g.fillStyle = BRONZE; g.fillRect(-2.5, -24, 5, 12); circ(g, 0, -27, 2.8, BRONZE);
    } },
    congreso: { w: 264, h: 86, b: 6, d: function (g) {
      var gr = '#e0dbcd';
      box(g, -126, -48, 252, 48, gr); box(g, -126, -52, 252, 5, '#f0ede2'); wins(g, -122, -42, 80, 30, 6, 2, '#4a5563', 6, 9); wins(g, 42, -42, 80, 30, 6, 2, '#4a5563', 6, 9);
      box(g, -40, -58, 80, 58, gr); poly(g, [-46, -58, 0, -82, 46, -58], '#f0ede2'); poly(g, [-34, -60, 0, -77, 34, -60], '#cfc8b8'); box(g, -46, -60, 92, 3, '#f0ede2');
      [-33, -20, -7, 7, 20, 33].forEach(function (x) { box(g, x - 2.6, -56, 5.2, 50, '#f6f3ea'); });
      box(g, -48, -6, 96, 6, '#cfc8b8'); box(g, -8, -34, 16, 28, '#4a5563');
      [-58, 58].forEach(function (x) { box(g, x - 9, -8, 18, 8, '#cfc8b8'); g.fillStyle = BRONZE; g.beginPath(); g.ellipse(x, -12, 8, 4, 0, 0, 7); g.fill(); circ(g, x + (x < 0 ? 7 : -7), -15, 4, BRONZE); });
    } },
    bandera: { w: 130, h: 176, b: 6, d: function (g) {
      shadow(g, 20); box(g, -5, -6, 10, 6, STONE_D); box(g, -1.6, -170, 3.2, 166, '#c9ccd1'); circ(g, 0, -171, 2.6, '#d9b54a');
      g.save(); g.translate(2, -168);
      function band(y0, y1, col) { g.fillStyle = col; g.beginPath(); g.moveTo(0, y0); g.bezierCurveTo(25, y0 - 7, 50, y0 + 8, 108, y0 - 2); g.lineTo(108, y1 - 2); g.bezierCurveTo(50, y1 + 8, 25, y1 - 7, 0, y1); g.closePath(); g.fill(); }
      band(0, 64, '#c8102e'); band(16, 48, '#ffc400'); g.restore();
    } },
    kioL: { w: 150, h: 236, b: 2, d: function (g) { kio(g, 1); } },
    kioR: { w: 150, h: 236, b: 2, d: function (g) { kio(g, -1); } },
    torre0: { w: 70, h: 300, b: 2, d: function (g) { box(g, -28, -290, 12, 290, '#aeb6bf'); box(g, 16, -290, 12, 290, '#aeb6bf'); for (var i = 0; i < 3; i++) { box(g, -17, -270 + i * 88, 34, 78, GLASS); wins(g, -17, -270 + i * 88, 34, 78, 1, 13, 'rgba(255,255,255,.35)', 34, 1); } box(g, -30, -296, 60, 8, '#8f98a3'); } },
    torre1: { w: 70, h: 280, b: 2, d: function (g) { rr(g, -26, -272, 52, 280, 22); g.fillStyle = '#7fa9c9'; g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; for (var x = -20; x < 22; x += 7) g.fillRect(x, -262, 2, 262); box(g, -8, -272, 16, 272, 'rgba(255,255,255,.18)'); } },
    torre2: { w: 70, h: 300, b: 2, d: function (g) { poly(g, [-26, 0, -26, -262, 2, -296, 26, -250, 26, 0], '#9cc4d9'); poly(g, [2, 0, 2, -296, 26, -250, 26, 0], '#7aa8c2'); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 0.8; for (var y = -20; y > -250; y -= 14) { g.beginPath(); g.moveTo(-26, y); g.lineTo(26, y); g.stroke(); } } },
    torre3: { w: 70, h: 270, b: 2, d: function (g) { g.fillStyle = '#88aebf'; g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(-18, -150, -8, -262); g.lineTo(8, -262); g.quadraticCurveTo(18, -150, 28, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.8; for (var y = -12; y > -256; y -= 10) { var w = 28 - (-y / 262) * 19; g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); } } },
    picasso: { w: 90, h: 220, b: 2, d: function (g) { box(g, -36, -212, 72, 212, '#f2f1ec'); for (var x = -30; x < 32; x += 9) box(g, x, -206, 4.5, 170, '#566577'); g.fillStyle = '#566577'; g.beginPath(); g.moveTo(-26, 0); g.lineTo(-26, -8); g.arc(0, -8, 26, Math.PI, 0); g.lineTo(26, 0); g.closePath(); g.fill(); box(g, -38, -216, 76, 5, '#d8d6cf'); } },
    torreEuropa: { w: 80, h: 180, b: 2, d: function (g) { rr(g, -28, -170, 56, 174, 10); g.fillStyle = '#9aa3ad'; g.fill(); for (var x = -24; x < 24; x += 6) box(g, x, -160, 2.4, 160, '#e8e6df'); wins(g, -24, -156, 48, 150, 1, 18, 'rgba(40,55,75,.55)', 48, 3); circ(g, 0, -150, 9, '#f4f2ea'); g.strokeStyle = '#333'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -150); g.lineTo(0, -156); g.moveTo(0, -150); g.lineTo(4, -148); g.stroke(); } },
    piruli: { w: 70, h: 260, b: 4, d: function (g) { shadow(g, 40); poly(g, [-9, 0, 9, 0, 5, -180, -5, -180], '#d6d3cb'); poly(g, [0, 0, 9, 0, 5, -180, 0, -180], '#bdb9ae'); ell(g, 0, -176, 24, 8, '#aab0b8'); box(g, -24, -196, 48, 20, '#c9cdd3'); ell(g, 0, -196, 24, 8, '#dfe2e6'); wins(g, -22, -192, 44, 6, 9, 1, '#3a4654', 3, 5); box(g, -3, -214, 6, 20, '#bdb9ae'); for (var i = 0; i < 5; i++) box(g, -1.5, -256 + i * 8.5, 3, 8.5, i % 2 ? '#fff' : '#d0352c'); } },
    faro: { w: 80, h: 180, b: 4, d: function (g) { shadow(g, 40); box(g, -5, -150, 10, 150, '#c9ccd1'); box(g, 0, -150, 5, 150, '#aab0b8'); ell(g, 0, -150, 34, 9, '#8f98a3'); box(g, -30, -160, 60, 9, '#7fa9c9'); ell(g, 0, -160, 34, 9, '#dfe2e6'); box(g, -1, -176, 2, 14, '#666'); } },
    alfonsoXII: { w: 240, h: 110, b: 6, d: function (g) {
      shadow(g, 220); box(g, -108, -6, 216, 6, STONE_D);
      for (var x = -100; x <= 100; x += 12.5) if (Math.abs(x) > 24) box(g, x - 2, -38, 4, 32, STONE_L);
      box(g, -106, -44, 82, 7, STONE); box(g, 24, -44, 82, 7, STONE); box(g, -108, -46, 86, 3, STONE_L); box(g, 22, -46, 86, 3, STONE_L);
      [-104, 104].forEach(function (xx) { box(g, xx - 6, -50, 12, 44, STONE); circ(g, xx, -54, 4, STONE_L); });
      poly(g, [-18, -6, 18, -6, 11, -72, -11, -72], STONE); box(g, -14, -76, 28, 5, STONE_L); box(g, -22, -12, 44, 6, STONE_L); rider(g, 0, -76, 1.5);
    } },
    cristal: { w: 160, h: 86, b: 4, d: function (g) {
      shadow(g, 150); var gl = 'rgba(160,210,230,.85)', ir = '#e8eef0';
      box(g, -70, -34, 140, 34, gl); g.fillStyle = gl; g.beginPath(); g.moveTo(-70, -34); g.quadraticCurveTo(-35, -52, -22, -52); g.lineTo(22, -52); g.quadraticCurveTo(35, -52, 70, -34); g.closePath(); g.fill();
      g.beginPath(); g.arc(0, -52, 24, Math.PI, 0); g.fill(); box(g, -4, -84, 8, 10, ir);
      g.strokeStyle = ir; g.lineWidth = 1.3; for (var x = -70; x <= 70; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -34 - (1 - Math.abs(x) / 70) * 16); g.stroke(); }
      g.beginPath(); g.moveTo(-70, -34); g.lineTo(70, -34); g.moveTo(-70, -17); g.lineTo(70, -17); g.arc(0, -52, 24, 0, Math.PI, true); g.stroke(); box(g, -72, -3, 144, 3, '#b9c2c9'); arch(g, 0, 14, 26, 'rgba(60,90,110,.6)');
    } },
    reinasofia: { w: 200, h: 110, b: 2, d: function (g) {
      box(g, -92, -72, 184, 72, '#d5cfc2'); box(g, -94, -75, 188, 4, '#e8e4da'); wins(g, -88, -66, 176, 56, 14, 4, '#4a5563', 6, 9); box(g, -92, -8, 184, 8, '#bdb6a8');
      [-52, 52].forEach(function (x) { box(g, x - 9, -100, 18, 100, 'rgba(150,200,225,.9)'); g.strokeStyle = '#eef2f4'; g.lineWidth = 1; g.strokeRect(x - 9, -100, 18, 100); for (var y = -90; y < 0; y += 12) { g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.stroke(); } box(g, x - 4, -60, 8, 12, '#c8102e'); });
    } }
  };
  SPR.metro = { w: 30, h: 44, b: 6, d: function (g) {
    shadow(g, 22); box(g, -1.6, -22, 3.2, 22, '#5a5f6a');
    rr(g, -13, -42, 26, 20, 3); g.fillStyle = '#1d4f91'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 7.5px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('METRO', 0, -29.5);
    box(g, -11, -1, 22, 5, '#3a3d44'); for (var i = 0; i < 4; i++) box(g, -10 + i * 5.2, 0, 4, 3.2, '#8a8f98');
  } };
  function casa(g, wall, roof, mia) {
    shadow(g, 62);
    box(g, -30, -38, 60, 38, wall); box(g, 2, -38, 28, 38, shade(wall, -0.07));
    poly(g, [-35, -37, 0, -62, 35, -37], roof); poly(g, [0, -62, 35, -37, 0, -37], shade(roof, -0.16));
    box(g, -25, -23, 23, 23, '#6b7280'); for (var i = 0; i < 4; i++) box(g, -25, -22 + i * 5.6, 23, 1.3, '#4b5160');
    box(g, 9, -20, 11, 20, '#7a4a2a'); circ(g, 17.5, -10, 1.1, '#f4d21f'); box(g, 7, -34, 15, 9, '#8fb9d4'); box(g, 14, -34, 1, 9, '#f4efe6');
    box(g, 29, -30, 1.8, 30, '#5a5f6a'); rr(g, 19, -47, 24, 14, 2.5); g.fillStyle = mia ? '#2f9e62' : '#d0352c'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 5.4px Arial, sans-serif'; g.textAlign = 'center'; g.fillText(mia ? 'TU' : 'SE', 31, -41.5); g.fillText(mia ? 'CASA' : 'VENDE', 31, -35.6);
  }
  SPR.casa = { w: 88, h: 66, b: 6, d: function (g) { casa(g, '#f1e3c4', '#c9573f', false); } };
  SPR.casaMia = { w: 88, h: 66, b: 6, d: function (g) { casa(g, '#fff3d6', '#2f7fe0', true); } };
  SPR.bromas = { w: 70, h: 56, b: 6, d: function (g) {
    shadow(g, 56); box(g, -26, -30, 52, 30, '#f4efe6'); box(g, 2, -30, 24, 30, '#e6dfd0');
    for (var i = 0; i < 8; i++) poly(g, [-30 + i * 7.5, -31, -22.5 + i * 7.5, -31, -23.5 + i * 7.5, -20, -31 + i * 7.5, -20], i % 2 ? '#fff' : '#9b4fd0');
    box(g, -21, -16, 42, 16, '#27313d'); circ(g, -11, -8, 4.2, '#ff5a8a'); circ(g, 1, -8, 4.2, '#ffd23f'); circ(g, 12.5, -9, 3.6, '#2fe6ff'); box(g, -12, -4, 1, 4, '#fff'); box(g, 0.5, -4, 1, 4, '#fff');
    rr(g, -25, -52, 50, 17, 4); g.fillStyle = '#9b4fd0'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 9px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('BROMAS', 0, -40.5);
  } };
  SPR.noria = { w: 190, h: 200, b: 8, d: function (g) {
    shadow(g, 120); g.strokeStyle = '#c9ccd1'; g.lineWidth = 4; g.beginPath(); g.moveTo(-46, 0); g.lineTo(0, -100); g.lineTo(46, 0); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#e23b3b'; g.beginPath(); g.arc(0, -100, 84, 0, 7); g.stroke(); g.strokeStyle = '#f4b400'; g.beginPath(); g.arc(0, -100, 70, 0, 7); g.stroke();
    g.lineWidth = 1.4; g.strokeStyle = '#aab0b8';
    for (var i = 0; i < 12; i++) { var a = i / 12 * M.TAU; g.beginPath(); g.moveTo(0, -100); g.lineTo(Math.cos(a) * 84, -100 + Math.sin(a) * 84); g.stroke(); rr(g, Math.cos(a) * 84 - 7, -100 + Math.sin(a) * 84 - 2, 14, 12, 3); g.fillStyle = ['#2e6fb7', '#f4b400', '#3f9b55', '#e23b3b'][i % 4]; g.fill(); }
    circ(g, 0, -100, 8, '#e23b3b'); box(g, -52, -4, 104, 5, '#8a8f98');
  } };
  SPR.torreControl = { w: 60, h: 170, b: 4, d: function (g) {
    shadow(g, 36); poly(g, [-7, 0, 7, 0, 5, -128, -5, -128], '#e6e3da'); poly(g, [0, 0, 7, 0, 5, -128, 0, -128], '#cfcabd');
    poly(g, [-16, -128, 16, -128, 22, -150, -22, -150], '#27415f'); box(g, -24, -154, 48, 5, '#e6e3da'); box(g, -1, -168, 2, 14, '#d0352c'); circ(g, 0, -169, 2.4, '#ff3b30');
  } };
  SPR.carpa = { w: 90, h: 62, b: 4, d: function (g) {
    shadow(g, 80); for (var i = 0; i < 8; i++) poly(g, [-40 + i * 10, -4, -30 + i * 10, -4, 0, -58], i % 2 ? '#f4efe6' : '#e23b3b');
    box(g, -40, -4, 80, 4, '#f4b400'); poly(g, [0, -58, 12, -54, 0, -50], '#f4b400'); arch(g, 0, 12, 14, '#3a2f2a');
  } };
  /* ----- Nueva York, París, Londres, Roma y Tokio ----- */
  function torre(g, w, h, col, col2, punta) { box(g, -w / 2, -h, w, h, col); box(g, 0, -h, w / 2, h, col2); wins(g, -w / 2 + 3, -h + 6, w - 6, h - 12, Math.max(2, Math.round(w / 9)), Math.round(h / 11), 'rgba(40,55,80,.55)', 3.5, 5); if (punta) { box(g, -1.5, -h - punta, 3, punta, '#8f98a3'); } }
  SPR.empire = { w: 90, h: 330, b: 2, d: function (g) { box(g, -40, -90, 80, 90, '#cfc6b4'); box(g, -30, -200, 60, 112, '#d9d1c0'); box(g, -20, -262, 40, 64, '#cfc6b4'); box(g, -11, -288, 22, 28, '#bdb39f'); wins(g, -36, -86, 72, 80, 9, 8, '#5d7186', 4, 6); wins(g, -26, -196, 52, 104, 7, 11, '#5d7186', 4, 6); wins(g, -16, -258, 32, 56, 4, 6, '#5d7186', 4, 6); poly(g, [-6, -288, 0, -306, 6, -288], '#9aa3ad'); box(g, -1.2, -328, 2.4, 24, '#8f98a3'); } };
  SPR.chrysler = { w: 70, h: 300, b: 2, d: function (g) { box(g, -28, -190, 56, 190, '#c9ccd1'); wins(g, -24, -186, 48, 180, 6, 18, '#5d7186', 4, 6); for (var i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#e6eaee' : '#aab0b8'; g.beginPath(); g.arc(0, -190 - i * 14, 24 - i * 4.4, Math.PI, 0); g.fill(); } poly(g, [-3, -252, 0, -298, 3, -252], '#c9ccd1'); } };
  SPR.onewtc = { w: 80, h: 340, b: 2, d: function (g) { poly(g, [-32, 0, 32, 0, 16, -290, -16, -290], '#8fc0dc'); poly(g, [0, 0, 32, 0, 16, -290], '#6fa6c6'); poly(g, [-32, 0, 0, -290, -16, -290], '#a9d2e8'); box(g, -1.5, -338, 3, 48, '#c9ccd1'); } };
  SPR.flatiron = { w: 70, h: 170, b: 2, d: function (g) { poly(g, [-30, 0, 30, 0, 30, -160, -30, -160], '#d9c9a8'); poly(g, [8, 0, 30, 0, 30, -160, 8, -160], '#c4b28e'); wins(g, -26, -152, 50, 144, 7, 14, '#5d6b78', 4, 6); box(g, -32, -164, 64, 5, '#efe2c4'); } };
  SPR.arcoNY = { w: 90, h: 80, b: 4, d: function (g) { shadow(g, 80); box(g, -36, -66, 72, 66, '#f1eee6'); box(g, -40, -72, 80, 7, '#dcd7ca'); arch(g, 0, 34, 50, '#6c7480'); } };
  SPR.eiffel = { w: 150, h: 330, b: 4, d: function (g) {
    shadow(g, 130); g.strokeStyle = '#6b5440'; g.lineCap = 'round';
    g.lineWidth = 9; g.beginPath(); g.moveTo(-62, 0); g.quadraticCurveTo(-22, -90, -10, -300); g.moveTo(62, 0); g.quadraticCurveTo(22, -90, 10, -300); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(-46, 0); g.quadraticCurveTo(0, -70, 46, 0); g.stroke();
    box(g, -42, -78, 84, 9, '#6b5440'); box(g, -24, -160, 48, 8, '#6b5440'); box(g, -8, -306, 16, 8, '#6b5440'); box(g, -1.5, -328, 3, 24, '#6b5440');
    g.lineWidth = 2; g.strokeStyle = '#8a705a'; for (var y = -20; y > -290; y -= 22) { var w = 58 * (1 + y / 330) + 8; g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y - 11); g.moveTo(w, y); g.lineTo(-w, y - 11); g.stroke(); }
  } };
  SPR.arcoTriunfo = { w: 130, h: 120, b: 4, d: function (g) { shadow(g, 120); box(g, -56, -104, 112, 104, STONE); box(g, -60, -112, 120, 9, STONE_L); box(g, -58, -70, 116, 5, STONE_D); arch(g, 0, 44, 74, '#6c7480'); box(g, -52, -30, 14, 30, STONE_D); box(g, 38, -30, 14, 30, STONE_D); } };
  SPR.notreDame = { w: 170, h: 170, b: 2, d: function (g) { box(g, -70, -70, 140, 70, '#d9d1c0'); [-48, 48].forEach(function (x) { box(g, x - 22, -140, 44, 140, '#e2dbcb'); wins(g, x - 14, -130, 28, 46, 2, 1, '#4a5563', 8, 40); box(g, x - 24, -144, 48, 5, '#c9c1ae'); }); circ(g, 0, -92, 16, '#5b7ea8'); circ(g, 0, -92, 10, '#c05a7a'); arch(g, 0, 22, 40, '#4a5563'); arch(g, -48, 16, 34, '#4a5563'); arch(g, 48, 16, 34, '#4a5563'); poly(g, [-3, -70, 0, -166, 3, -70], '#5d6675'); } };
  SPR.sacre = { w: 150, h: 150, b: 2, d: function (g) { box(g, -60, -60, 120, 60, '#f4f1ea'); g.fillStyle = '#eae6dc'; g.beginPath(); g.ellipse(0, -84, 26, 44, 0, Math.PI, 0); g.fill(); [-44, 44].forEach(function (x) { g.beginPath(); g.ellipse(x, -66, 13, 24, 0, Math.PI, 0); g.fill(); }); box(g, -1.5, -146, 3, 20, '#c9c5ba'); arch(g, 0, 18, 30, '#4a5563'); arch(g, -30, 12, 24, '#4a5563'); arch(g, 30, 12, 24, '#4a5563'); } };
  SPR.piramide = { w: 120, h: 70, b: 4, d: function (g) { shadow(g, 110); poly(g, [-54, 0, 0, -64, 54, 0], 'rgba(150,205,230,.92)'); poly(g, [0, 0, 0, -64, 54, 0], 'rgba(110,170,200,.92)'); g.strokeStyle = '#eef2f4'; g.lineWidth = 1; for (var i = 1; i < 6; i++) { g.beginPath(); g.moveTo(-54 + i * 9, -i * 10.6); g.lineTo(54 - i * 9, -i * 10.6); g.stroke(); } } };
  SPR.bigben = { w: 60, h: 260, b: 2, d: function (g) { box(g, -18, -190, 36, 190, '#d9c08a'); box(g, 0, -190, 18, 190, '#c4aa72'); wins(g, -14, -180, 28, 130, 3, 9, '#7a6a48', 3, 9); box(g, -22, -232, 44, 44, '#e2cb96'); circ(g, 0, -210, 14, '#fbf7ea'); g.strokeStyle = '#222'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -210, 14, 0, 7); g.moveTo(0, -210); g.lineTo(0, -221); g.moveTo(0, -210); g.lineTo(7, -207); g.stroke(); poly(g, [-22, -232, 0, -258, 22, -232], '#5d6675'); } };
  SPR.eye = { w: 210, h: 220, b: 6, d: function (g) { shadow(g, 120); g.strokeStyle = '#eef2f4'; g.lineWidth = 3; g.beginPath(); g.moveTo(-30, 0); g.lineTo(0, -108); g.lineTo(30, 0); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#dfe6ea'; g.beginPath(); g.arc(0, -108, 96, 0, 7); g.stroke(); g.lineWidth = 1; for (var i = 0; i < 16; i++) { var a = i / 16 * M.TAU; g.beginPath(); g.moveTo(0, -108); g.lineTo(Math.cos(a) * 96, -108 + Math.sin(a) * 96); g.stroke(); ell(g, Math.cos(a) * 100, -108 + Math.sin(a) * 100, 6, 4.5, '#8fc0dc'); } circ(g, 0, -108, 7, '#c9ccd1'); } };
  SPR.towerBridge = { w: 230, h: 150, b: 4, d: function (g) { [-56, 56].forEach(function (x) { box(g, x - 16, -120, 32, 120, '#d9cdb4'); wins(g, x - 10, -110, 20, 80, 2, 5, '#5d6b78', 5, 9); poly(g, [x - 16, -120, x, -146, x + 16, -120], '#5d6675'); [x - 16, x + 16].forEach(function (q) { poly(g, [q - 4, -120, q, -136, q + 4, -120], '#5d6675'); }); }); box(g, -40, -98, 80, 8, '#6fb0d8'); box(g, -40, -84, 80, 5, '#6fb0d8'); box(g, -110, -30, 220, 9, '#6fb0d8'); g.strokeStyle = '#6fb0d8'; g.lineWidth = 3; g.beginPath(); g.moveTo(-72, -96); g.quadraticCurveTo(-96, -40, -110, -26); g.moveTo(72, -96); g.quadraticCurveTo(96, -40, 110, -26); g.stroke(); } };
  SPR.stpaul = { w: 150, h: 170, b: 2, d: function (g) { box(g, -62, -64, 124, 64, '#e6e2d8'); [-50, 50].forEach(function (x) { box(g, x - 12, -100, 24, 100, '#eeeae0'); poly(g, [x - 10, -100, x, -122, x + 10, -100], '#9aa3ad'); }); box(g, -26, -92, 52, 28, '#dedacf'); g.fillStyle = '#8f9aa8'; g.beginPath(); g.arc(0, -92, 30, Math.PI, 0); g.fill(); box(g, -5, -140, 10, 20, '#dedacf'); circ(g, 0, -144, 4, '#d9b54a'); [-20, -7, 7, 20].forEach(function (x) { box(g, x - 2.5, -60, 5, 56, '#f6f3ea'); }); } };
  SPR.shard = { w: 80, h: 340, b: 2, d: function (g) { poly(g, [-34, 0, 34, 0, 3, -336, -3, -336], '#a9d2e8'); poly(g, [0, 0, 34, 0, 3, -336], '#7fb0cc'); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 0.8; for (var y = -16; y > -320; y -= 14) { var w = 34 * (1 + y / 340); g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); } } };
  SPR.coliseo = { w: 230, h: 110, b: 6, d: function (g) { shadow(g, 220); var c1 = '#e2cfa6', c2 = '#c9b488'; g.fillStyle = c1; g.beginPath(); g.ellipse(0, -52, 106, 52, 0, 0, 7); g.fill(); g.fillStyle = '#b89c6c'; g.beginPath(); g.ellipse(0, -62, 82, 30, 0, 0, 7); g.fill(); box(g, -106, -52, 212, 52, c1); poly(g, [20, 0, 106, 0, 106, -52, 60, -52, 40, -30], c2); for (var r = 0; r < 3; r++) for (var i = 0; i < 13; i++) { var x = -98 + i * 16.3; arch(g, x, 9, 0, 'rgba(0,0,0,0)'); g.fillStyle = '#6b5a44'; g.beginPath(); g.arc(x, -10 - r * 16, 4.5, Math.PI, 0); g.rect(x - 4.5, -10 - r * 16, 9, 8); g.fill(); } } };
  SPR.sanPedro = { w: 220, h: 190, b: 2, d: function (g) { box(g, -96, -66, 192, 66, '#eee8da'); box(g, -100, -72, 200, 7, '#dcd4c2'); [-80, -56, -32, -8, 16, 40, 64].forEach(function (x) { box(g, x + 6, -62, 6, 58, '#f8f4ea'); }); box(g, -36, -104, 72, 34, '#e6dfcf'); g.fillStyle = '#9fb0bd'; g.beginPath(); g.ellipse(0, -104, 40, 56, 0, Math.PI, 0); g.fill(); g.fillStyle = '#b9c8d2'; g.beginPath(); g.ellipse(-8, -104, 18, 50, 0, Math.PI, 0); g.fill(); box(g, -6, -176, 12, 18, '#e6dfcf'); box(g, -1, -188, 2, 12, '#d9b54a'); box(g, -5, -184, 10, 2, '#d9b54a'); arch(g, 0, 16, 30, '#4a5563'); } };
  SPR.panteon = { w: 170, h: 110, b: 2, d: function (g) { g.fillStyle = '#b9ae98'; g.beginPath(); g.arc(18, -50, 58, Math.PI, 0); g.fill(); box(g, -40, -50, 116, 50, '#cfc4ac'); box(g, -78, -56, 86, 56, '#ddd3bd'); poly(g, [-84, -56, -35, -84, 14, -56], '#cfc4ac'); [-70, -56, -42, -28, -14, 0].forEach(function (x) { box(g, x - 3, -54, 6, 50, '#efe7d4'); }); circ(g, 18, -104, 5, '#6fb6d6'); } };
  SPR.vittoriano = { w: 260, h: 130, b: 2, d: function (g) { box(g, -124, -50, 248, 50, '#f6f4ee'); box(g, -110, -96, 220, 48, '#fbfaf5'); for (var x = -100; x <= 100; x += 13) box(g, x - 2.2, -92, 4.4, 40, '#e6e3da'); box(g, -116, -104, 232, 8, '#eceae2'); [-108, 108].forEach(function (x) { box(g, x - 10, -118, 20, 16, '#eceae2'); rider(g, x, -118, 0.9); }); box(g, -22, -50, 44, 22, '#eceae2'); rider(g, 0, -72, 1.3); poly(g, [-60, 0, -40, -50, 40, -50, 60, 0], '#eceae2'); } };
  SPR.tokyoTower = { w: 120, h: 320, b: 4, d: function (g) {
    shadow(g, 100); g.lineCap = 'round'; g.strokeStyle = '#e8482c'; g.lineWidth = 8; g.beginPath(); g.moveTo(-50, 0); g.quadraticCurveTo(-16, -100, -7, -250); g.moveTo(50, 0); g.quadraticCurveTo(16, -100, 7, -250); g.stroke();
    g.lineWidth = 2; for (var y = -18; y > -240; y -= 20) { var w = 48 * (1 + y / 290) + 6; g.strokeStyle = (y / 20 | 0) % 2 ? '#fff' : '#e8482c'; g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y - 10); g.moveTo(w, y); g.lineTo(-w, y - 10); g.stroke(); }
    box(g, -22, -116, 44, 14, '#f4f1ea'); box(g, -10, -258, 20, 10, '#f4f1ea'); for (var i = 0; i < 6; i++) box(g, -1.6, -316 + i * 10, 3.2, 10, i % 2 ? '#fff' : '#e8482c');
  } };
  SPR.skytree = { w: 70, h: 350, b: 2, d: function (g) { poly(g, [-16, 0, 16, 0, 6, -250, -6, -250], '#c9d6e2'); poly(g, [0, 0, 16, 0, 6, -250, 0, -250], '#aabccc'); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.8; for (var y = -10; y > -240; y -= 12) { var w = 16 - (-y / 250) * 10; g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y - 6); g.moveTo(w, y); g.lineTo(-w, y - 6); g.stroke(); } ell(g, 0, -256, 18, 6, '#8fa3b5'); box(g, -16, -276, 32, 20, '#dfe6ec'); ell(g, 0, -276, 16, 5, '#f2f5f8'); box(g, -3, -346, 6, 70, '#c9d6e2'); } };
  SPR.pagoda = { w: 130, h: 190, b: 4, d: function (g) { shadow(g, 110); for (var i = 0; i < 5; i++) { var y = -i * 34, w = 46 - i * 6; box(g, -w * 0.62, y - 26, w * 1.24, 26, '#d0352c'); wins(g, -w * 0.5, y - 22, w, 14, 3, 1, '#f4e6c6', 5, 10); g.fillStyle = '#3a4a44'; g.beginPath(); g.moveTo(-w - 12, y - 24); g.quadraticCurveTo(-w, y - 34, -w * 0.5, y - 36); g.lineTo(w * 0.5, y - 36); g.quadraticCurveTo(w, y - 34, w + 12, y - 24); g.closePath(); g.fill(); } box(g, -1.5, -188, 3, 22, '#d9b54a'); } };
  SPR.torii = { w: 110, h: 90, b: 4, d: function (g) { shadow(g, 100); box(g, -40, -70, 9, 70, '#d0352c'); box(g, 31, -70, 9, 70, '#d0352c'); box(g, -48, -58, 96, 7, '#d0352c'); g.fillStyle = '#b02a22'; g.beginPath(); g.moveTo(-54, -74); g.quadraticCurveTo(0, -66, 54, -74); g.lineTo(54, -84); g.quadraticCurveTo(0, -76, -54, -84); g.closePath(); g.fill(); box(g, -4, -68, 8, 12, '#2a2c33'); } };
  SPR.castillo = { w: 170, h: 130, b: 2, d: function (g) { poly(g, [-80, 0, 80, 0, 64, -36, -64, -36], '#b9b2a2'); for (var i = 0; i < 3; i++) { var w = 50 - i * 13, y = -36 - i * 28; box(g, -w, y - 22, w * 2, 22, '#f8f6f0'); g.fillStyle = '#4f6f68'; g.beginPath(); g.moveTo(-w - 10, y - 20); g.quadraticCurveTo(-w, y - 30, -w * 0.6, y - 32); g.lineTo(w * 0.6, y - 32); g.quadraticCurveTo(w, y - 30, w + 10, y - 20); g.closePath(); g.fill(); } box(g, -2, -128, 4, 10, '#d9b54a'); } };
  SPR.pantalla = { w: 130, h: 200, b: 2, d: function (g) { torre(g, 110, 190, '#5c6b7c', '#4c5a6a'); box(g, -44, -150, 88, 60, '#14162b'); box(g, -40, -146, 80, 52, '#ff3d7f'); g.fillStyle = '#fff8'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.fillStyle = '#ffe14d'; g.fillText('東京', 0, -112); } };
  function kio(g, dir) { // torres inclinadas de Plaza de Castilla
    var lean = 46 * dir;
    poly(g, [-26, 0, 26, 0, 26 + lean, -226, -26 + lean, -226], '#3b434e');
    poly(g, [dir > 0 ? 8 : -26, 0, dir > 0 ? 26 : -8, 0, (dir > 0 ? 26 : -8) + lean, -226, (dir > 0 ? 8 : -26) + lean, -226], '#2c333c');
    g.strokeStyle = '#c9ccd1'; g.lineWidth = 1.6;
    for (var i = 0; i < 6; i++) { var y0 = -i * 38, y1 = y0 - 38, x0 = lean * (-y0 / 226), x1 = lean * (-y1 / 226); g.beginPath(); g.moveTo(-26 + x0, y0); g.lineTo(26 + x1, y1); g.moveTo(26 + x0, y0); g.lineTo(-26 + x1, y1); g.stroke(); }
    g.strokeStyle = '#d0352c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-26, 0); g.lineTo(-26 + lean, -226); g.moveTo(26, 0); g.lineTo(26 + lean, -226); g.stroke();
    poly(g, [-28 + lean, -226, 28 + lean, -226, 28 + lean, -232, -28 + lean, -232], '#c9ccd1');
  }
  A.SPR = SPR;
  A.sprite = function (key) {
    var k = 's' + key; if (cache[k]) return cache[k];
    var s = SPR[key]; if (!s) return null;
    return (cache[k] = { c: ink(mk(s.w, s.h + s.b, 2, s.d, s.w / 2, s.h), 4), w: s.w + 4, h: s.h + s.b + 4, ax: s.w / 2 + 2, ay: s.h + 2, hh: s.h });
  };

  /* ---------- Helicóptero, cohetes y petardos ---------- */
  A.heli = function () {
    if (cache.heli) return cache.heli;
    return (cache.heli = { c: mk(90, 46, 3, function (g) {
      box(g, 6, 21, 40, 4, '#1c4fa3'); rr(g, 40, 10, 40, 26, 12); g.fillStyle = '#f2f4f7'; g.fill(); g.strokeStyle = '#1c4fa3'; g.lineWidth = 2; g.stroke();
      poly(g, [64, 14, 76, 18, 76, 28, 64, 32], '#27313d'); box(g, 44, 21, 22, 4, '#1c4fa3'); box(g, 2, 14, 4, 18, '#1c4fa3');
      g.fillStyle = '#f4d21f'; g.fillRect(50, 12, 10, 2); g.fillRect(50, 32, 10, 2);
    }), w: 90, h: 46 });
  };
  A.pickup = function () {
    if (cache.pk) return cache.pk;
    return (cache.pk = { c: mk(30, 30, 3, function (g) {
      rr(g, 4, 6, 22, 20, 3); g.fillStyle = '#d0352c'; g.fill(); g.strokeStyle = '#7a1c16'; g.lineWidth = 1.2; g.stroke();
      box(g, 4, 13, 22, 5, '#f4d21f'); [9, 15, 21].forEach(function (x) { box(g, x - 1.4, 1, 2.8, 8, '#2e6fb7'); poly(g, [x - 2.4, 2, x, -2.5, x + 2.4, 2], '#f4d21f'); });
    }), w: 30, h: 30 });
  };

  /* ---------- Peatones (dibujo directo) ---------- */
  var SKIN = ['#f1c9a5', '#e0ac69', '#c68642', '#8d5524', '#f6d7bd', '#ffb199'];
  var CLOTH = ['#d0473a', '#2e6fb7', '#3f9b55', '#e0a020', '#7b46a3', '#f1efe8', '#30343c', '#e07b26', '#1f8a8a', '#d86a9c'];
  var HAIR = ['#2b1d14', '#5a3a22', '#c9a35a', '#8b8b8b', '#111', '#a8482a'];
  A.pedLook = function (seed) {
    var r = M.rng(seed);
    return { skin: M.pick(SKIN, r), cloth: M.pick(CLOTH, r), hair: M.pick(HAIR, r), hat: r() < 0.14 ? (r() < 0.5 ? 'gorra' : 'parpusa') : null, guiri: false };
  };
  A.heavyLook = function (k) { return { skin: '#f1c9a5', cloth: k ? '#1c1d22' : '#2a3350', hair: k ? '#3a2a1c' : '#111', hat: null, guiri: false, heavy: true };
  };
  A.drawPed = function (g, x, y, a, look, walk, sc) {
    g.save(); g.translate(x, y); g.rotate(a); if (sc) g.scale(sc, sc);
    var sw = Math.sin(walk) * 3.2;
    g.fillStyle = 'rgba(20,20,40,.22)'; g.beginPath(); g.ellipse(1, 1.5, 6.5, 5, 0, 0, 7); g.fill();
    g.fillStyle = '#2a2d35'; g.fillRect(-1 + sw, -4.4, 4, 2.6); g.fillRect(-1 - sw, 1.8, 4, 2.6);
    g.lineWidth = 1.5; g.strokeStyle = INK;
    g.fillStyle = look.cloth; g.beginPath(); g.ellipse(0, 0, 3.6, 6.4, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = look.skin; g.beginPath(); g.arc(1 - sw * 0.6, -6, 1.5, 0, 7); g.arc(1 + sw * 0.6, 6, 1.5, 0, 7); g.fill();
    g.fillStyle = look.hair; g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill(); g.stroke();
    g.fillStyle = look.skin; g.beginPath(); g.arc(1.2, 0, 2.7, -1.3, 1.3); g.fill();
    if (look.hat === 'gorra') { g.fillStyle = '#d0352c'; g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill(); g.fillRect(2, -2, 3.5, 4); }
    else if (look.hat === 'parpusa') { g.fillStyle = '#e9e6de'; g.beginPath(); g.arc(0, 0, 3.7, 0, 7); g.fill(); g.fillStyle = '#30343c'; g.fillRect(-2, -2, 2, 2); g.fillRect(0, 0, 2, 2); g.fillRect(2, -3, 3, 6); }
    if (look.guiri) { g.fillStyle = '#111'; g.fillRect(3.4, -1.6, 2.6, 3.2); }
    if (look.heavy) { g.fillStyle = look.hair; g.beginPath(); g.ellipse(-2.4, 0, 3.2, 5.4, 0, 0, 7); g.fill(); g.fillStyle = '#c9ccd1'; g.fillRect(-1, -6.6, 1.6, 1.6); g.fillRect(-1, 5, 1.6, 1.6); }
    g.restore();
  };
})();
