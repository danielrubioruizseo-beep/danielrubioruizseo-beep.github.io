'use strict';
/* Minijuegos de deporte para jugar con un pulgar: penaltis, tiros de baloncesto y peloteo de tenis.
   API: M.dep.start(tipo, opts, alTerminar) · M.dep.cancelar() · M.dep.activo */
(function () {
  var D = M.dep = { activo: false }, S = null, TAU = Math.PI * 2;

  var CSS = [
    '.dep{position:absolute;inset:0;z-index:60;background:var(--noche,#14162b);color:var(--cal,#fffaf0);font:15px/1.35 var(--texto,system-ui,sans-serif);touch-action:none;-webkit-user-select:none;user-select:none;overflow:hidden}',
    '.dep canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}',
    '.dep-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;gap:10px;padding:calc(10px + var(--sat,0px)) var(--gr,16px) 0 var(--gl,16px);pointer-events:none}',
    '.dep-salir{pointer-events:auto;flex:none;width:72px;min-height:42px;border-radius:12px;background:rgba(20,22,43,.78);color:var(--cal,#fffaf0);font:800 14px/1 var(--texto,system-ui,sans-serif);border:0;cursor:pointer;touch-action:manipulation}',
    '.dep-salir:focus-visible{outline:3px solid var(--albero,#f4b400);outline-offset:2px}',
    '.dep-hueco{flex:none;width:72px}',
    '.dep-marc{flex:1;min-width:0;text-align:center}',
    '.dep-marc b{display:block;font:30px/1 var(--rotulo,"Arial Black",sans-serif);color:var(--albero,#f4b400);text-shadow:0 3px 0 var(--clavel,#e23b3b),0 0 12px var(--noche,#14162b);font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.dep-marc span{display:block;margin-top:5px;font-weight:700;font-size:13px;text-shadow:0 1px 4px var(--noche,#14162b);font-variant-numeric:tabular-nums}',
    '.dep-capa{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:calc(66px + var(--sat,0px)) var(--gr,16px) calc(16px + var(--sab,0px)) var(--gl,16px);background:rgba(12,13,30,.6)}',
    '.dep-capa .hoja{text-align:center}',
    '.dep-tit{font:22px/1.05 var(--rotulo,"Arial Black",sans-serif);margin:0;text-wrap:balance}',
    '.dep-lugar{font-size:12.5px;font-weight:700;color:#6a6f8c;margin-top:5px}',
    '.dep-frase{margin:12px 0 6px;font-size:15.5px;line-height:1.4;text-wrap:balance}',
    '.dep-meta{font-weight:800;color:var(--azulejo,#1d4f91);font-size:14px}',
    '.dep-res{font:44px/1 var(--rotulo,"Arial Black",sans-serif);margin:10px 0 2px;font-variant-numeric:tabular-nums}',
    '.dep-capa .btn{width:100%;margin-top:14px;flex:none}',
    '@media (max-height:480px){.dep-marc b{font-size:22px}.dep-marc span{margin-top:2px;font-size:12px}.dep-capa{padding-top:calc(52px + var(--sat,0px))}.dep-frase{margin:8px 0 4px;font-size:14px}.dep-res{font-size:32px;margin:4px 0 0}.dep-capa .btn{min-height:44px;margin-top:8px}}'
  ].join('\n');

  /* ---------- utilidades ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function snd(k, a) { try { if (M.audio && M.audio[k]) M.audio[k](a); } catch (e) { } }
  function el(tag, cls, txt, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
  function circ(g, x, y, r, f) { g.fillStyle = f; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); }
  function ell(g, x, y, rx, ry, f) { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU); g.fill(); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function rotulo(px) { return '400 ' + Math.round(px) + 'px Bungee, "Arial Black", Impact, sans-serif'; }
  var C = { noche: '#14162b', tinta: '#1b1f3b', cal: '#fffaf0', clavel: '#e23b3b', albero: '#f4b400', azulejo: '#1d4f91', hoja: '#2f9e62' };
  function leeColores(host) {
    try { var cs = getComputedStyle(host); for (var k in C) { var v = cs.getPropertyValue('--' + k).trim(); if (v) C[k] = v; } } catch (e) { }
  }
  function aviso(txt, col, big) { S.msg = { t: txt, col: col || C.albero, life: big ? 1.5 : 1.15, max: big ? 1.5 : 1.15 }; }

  /* ========================================================================
     FÚTBOL · tanda de 5 penaltis
     ======================================================================== */
  function Futbol(o) {
    var dif = o.dificultad, J = { n: 0, goles: 0, hist: [], fin: false }, T = 0.55;
    var fase = 'apunta', reloj = 8, t = 0, kx = 0, k0 = 0, k1 = 0, bx = 0, by = 0, vt = 0, res = '', pausa = 0, drag = null, salva = false, grada = [];
    for (var i = 0; i < 90; i++) grada.push([Math.random(), Math.random(), pick(['#e23b3b', '#f4b400', '#fffaf0', '#1d4f91', '#2f9e62', '#d86a9c'])]);
    J.intro = { titulo: 'Tanda de penaltis', frase: 'Desliza el dedo desde el balón hacia la portería: la dirección apunta y el largo del gesto da la altura.', meta: 'Marca 3 de 5 y te llevas la gloria.' };
    function geo() {
      var P = S.P, half = Math.min(P.w * 0.37, P.h * 0.5), gh = half * 0.66, gb = P.y + Math.max(P.h * 0.42, gh + P.h * 0.12);
      return { cx: P.x + P.w / 2, half: half, gh: gh, gb: gb, bx: P.x + P.w / 2, by: P.y + P.h * 0.82, r: Math.max(9, P.w * 0.042) };
    }
    function objetivo(d) { // gesto -> punto en el plano de la portería
      var G = geo(), dx = d.x1 - d.x0, dy = d.y0 - d.y1, len = Math.hypot(dx, dy);
      if (dy < 18 || len < 28) return null;
      return { bx: clamp(dx / dy * 1.9, -1.6, 1.6), by: clamp((len / S.P.h - 0.1) * 3.1, 0.03, 1.6) };
    }
    function chuta(tg) {
      bx = tg.bx; by = tg.by; fase = 'vuelo'; vt = 0; k0 = kx; snd('bump', 0.5);
      var lee = Math.random() < [0.26, 0.44, 0.62][dif - 1], destino = lee ? clamp(bx + rnd(-0.16, 0.16), -0.85, 0.85) : pick([-0.72, 0, 0.72]);
      var alc = [1.45, 1.9, 2.35][dif - 1] * T; k1 = k0 + clamp(destino - k0, -alc, alc);
      var dentro = Math.abs(bx) < 0.955 && by < 0.93;
      salva = dentro && by < 0.9 && Math.abs(bx - k1) < (by < 0.55 ? 0.27 : 0.19);
      if (by >= 0.99) res = 'nubes'; else if (Math.abs(bx) >= 1.04) res = 'fuera'; else if (!dentro) res = 'palo'; else res = salva ? 'parada' : 'gol';
    }
    function resuelve() {
      fase = 'pausa'; pausa = 1.15; J.n++; J.hist.push(res === 'gol');
      if (res === 'gol') { J.goles++; aviso(pick(['¡GOOOL!', '¡GOLAZO!', '¡Por la escuadra!']), C.albero, true); snd('pick'); }
      else if (res === 'parada') { aviso(pick(['¡Paradón!', '¡Qué manos tiene!']), C.cal); snd('bump', 0.7); }
      else if (res === 'palo') { aviso('¡Al palo!', C.cal); snd('tick'); }
      else if (res === 'nubes') aviso(pick(['¡A las nubes!', '¡Esa cae en Vallecas!']), C.cal);
      else if (res === 'tarde') aviso('¡Pitido! Fuera de tiempo', C.cal);
      else aviso(pick(['¡Fuera!', '¡Al córner... de la grada!']), C.cal);
    }
    J.update = function (dt) {
      t += dt;
      if (fase === 'apunta') {
        kx = Math.sin(t * 1.7) * 0.24; reloj -= dt;
        if (reloj <= 0) { res = 'tarde'; bx = 0; by = 0; drag = null; resuelve(); }
      } else if (fase === 'vuelo') {
        vt += dt / T; kx = lerp(k0, k1, Math.min(1, vt * 1.15));
        if (vt >= 1) resuelve();
      } else if (fase === 'pausa') {
        pausa -= dt;
        if (pausa <= 0) { if (J.n >= 5) J.fin = true; else { fase = 'apunta'; reloj = 8; kx = 0; drag = null; res = ''; } }
      }
    };
    J.down = function (p) { if (fase === 'apunta') drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; };
    J.move = function (p) { if (drag) { drag.x1 = p.x; drag.y1 = p.y; } };
    J.up = function (p) { if (!drag || fase !== 'apunta') { drag = null; return; } drag.x1 = p.x; drag.y1 = p.y; var tg = objetivo(drag); drag = null; if (tg) chuta(tg); };
    J.marcador = function () { return [J.goles + ' ' + (J.goles === 1 ? 'GOL' : 'GOLES'), J.n >= 5 ? 'Final de la tanda' : 'Penalti ' + (J.n + 1) + ' de 5' + (fase === 'apunta' ? ' · ' + Math.ceil(reloj) + ' s' : '')]; };
    J.resultado = function () { var g = J.goles >= 3; return { gana: g, puntos: J.goles, rival: J.n - J.goles, cifra: J.goles + ' de 5', frase: g ? pick(['Ni el portero la vio pasar.', 'Te piden autógrafos en el bar.']) : pick(['El larguero también juega.', 'Hoy el portero había desayunado bien.']) }; };
    J.draw = function (g, W, H) {
      var G = geo(), P = S.P, i;
      // grada y césped
      g.fillStyle = '#1c2140'; g.fillRect(0, 0, W, G.gb - G.gh - 4);
      for (i = 0; i < grada.length; i++) circ(g, grada[i][0] * W, grada[i][1] * (G.gb - G.gh - 14) + 4, 3.2, grada[i][2]);
      g.fillStyle = 'rgba(20,22,43,.35)'; g.fillRect(0, 0, W, G.gb - G.gh - 4);
      g.fillStyle = '#3f9b4a'; g.fillRect(0, G.gb - G.gh * 0.25, W, H);
      for (i = 0; i < 7; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,40,0,.07)'; g.fillRect(0, G.gb + i * (H - G.gb) / 7, W, (H - G.gb) / 7 + 1); }
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, G.gb); g.lineTo(W, G.gb); g.stroke();
      g.beginPath(); g.ellipse(G.bx, G.by + G.r * 0.4, G.half * 0.9, G.r * 1.2, 0, Math.PI, TAU); g.stroke();
      // portería y red
      var x0 = G.cx - G.half, y0 = G.gb - G.gh;
      g.fillStyle = 'rgba(20,22,43,.3)'; g.fillRect(x0, y0, G.half * 2, G.gh);
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.beginPath();
      for (i = 1; i < 14; i++) { g.moveTo(x0 + i * G.half / 7, y0); g.lineTo(x0 + i * G.half / 7, G.gb); }
      for (i = 1; i < 6; i++) { g.moveTo(x0, y0 + i * G.gh / 6); g.lineTo(x0 + G.half * 2, y0 + i * G.gh / 6); }
      g.stroke();
      g.strokeStyle = '#fffdf6'; g.lineWidth = Math.max(4, G.half * 0.045); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, G.gb); g.lineTo(x0, y0); g.lineTo(x0 + G.half * 2, y0); g.lineTo(x0 + G.half * 2, G.gb); g.stroke();
      // portero
      var ks = G.gh / 2.3, kxs = G.cx + kx * G.half, tilt = fase === 'apunta' ? 0 : clamp((k1 - k0) * 1.3, -1.25, 1.25) * Math.min(1, vt * 1.4);
      g.save(); g.translate(kxs, G.gb); g.rotate(tilt); g.translate(0, fase === 'apunta' ? 0 : -Math.abs(tilt) * ks * 0.25);
      g.fillStyle = C.tinta; g.fillRect(-ks * 0.3, -ks * 0.62, ks * 0.24, ks * 0.62); g.fillRect(ks * 0.06, -ks * 0.62, ks * 0.24, ks * 0.62);
      rr(g, -ks * 0.36, -ks * 1.5, ks * 0.72, ks * 0.95, ks * 0.14); g.fillStyle = C.albero; g.fill();
      var arm = fase === 'apunta' ? 0.5 + Math.sin(t * 6) * 0.08 : 1.25;
      g.strokeStyle = C.albero; g.lineWidth = ks * 0.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-ks * 0.3, -ks * 1.36); g.lineTo(-ks * (0.3 + 0.5 * Math.cos(arm)), -ks * (1.36 + 0.55 * Math.sin(arm))); g.moveTo(ks * 0.3, -ks * 1.36); g.lineTo(ks * (0.3 + 0.5 * Math.cos(arm)), -ks * (1.36 + 0.55 * Math.sin(arm))); g.stroke();
      circ(g, -ks * (0.3 + 0.5 * Math.cos(arm)), -ks * (1.36 + 0.55 * Math.sin(arm)), ks * 0.14, '#fffdf6'); circ(g, ks * (0.3 + 0.5 * Math.cos(arm)), -ks * (1.36 + 0.55 * Math.sin(arm)), ks * 0.14, '#fffdf6');
      circ(g, 0, -ks * 1.74, ks * 0.25, '#e0ac69'); g.fillStyle = '#2b1d14'; g.beginPath(); g.arc(0, -ks * 1.78, ks * 0.25, Math.PI, TAU); g.fill();
      g.restore();
      // mira del tiro mientras arrastras
      if (drag && fase === 'apunta') {
        var tg = objetivo(drag);
        if (tg) {
          var ax = G.cx + tg.bx * G.half, ay = G.gb - tg.by * G.gh;
          g.strokeStyle = 'rgba(255,250,240,.75)'; g.lineWidth = 3; g.setLineDash([8, 9]); g.beginPath(); g.moveTo(G.bx, G.by); g.lineTo(lerp(G.bx, ax, dif >= 3 ? 0.35 : 1), lerp(G.by, ay, dif >= 3 ? 0.35 : 1)); g.stroke(); g.setLineDash([]);
          if (dif < 3) { g.strokeStyle = C.albero; g.lineWidth = 3; g.beginPath(); g.arc(ax, ay, G.r * 0.8, 0, TAU); g.moveTo(ax - G.r * 1.2, ay); g.lineTo(ax + G.r * 1.2, ay); g.moveTo(ax, ay - G.r * 1.2); g.lineTo(ax, ay + G.r * 1.2); g.stroke(); }
        }
      }
      // balón
      var px = G.bx, py = G.by, sc = 1;
      if (fase === 'vuelo' || (fase === 'pausa' && res !== 'tarde')) {
        var f = fase === 'vuelo' ? Math.min(1, vt) : 1, tx = G.cx + bx * G.half, ty = G.gb - by * G.gh;
        px = lerp(G.bx, tx, f); py = lerp(G.by, ty, f) - Math.sin(f * Math.PI) * P.h * 0.05; sc = lerp(1, 0.46, f);
        if (fase === 'pausa') { var q = 1 - pausa / 1.15; if (res === 'parada') { px += (bx > k1 ? 1 : -1) * q * G.half * 0.5; py += q * G.gh * 0.7; } else if (res === 'gol') py = Math.min(G.gb - G.r * 0.4, py + q * q * G.gh); else if (res === 'palo') { px += (bx > 0 ? 1 : -1) * q * G.half * 0.4; py += q * G.gh * 0.5; sc = lerp(0.46, 0.7, q); } else sc = lerp(0.46, 0.3, q); }
      }
      ell(g, px + 3, (fase === 'apunta' ? G.by : Math.min(G.gb, py + G.r * 2)) + G.r * sc * 0.9, G.r * sc, G.r * sc * 0.32, 'rgba(10,20,10,.3)');
      circ(g, px, py, G.r * sc, '#fffdf6'); g.fillStyle = C.tinta;
      for (i = 0; i < 5; i++) { var a = i * TAU / 5 + (fase === 'apunta' ? 0 : vt * 7); circ(g, px + Math.cos(a) * G.r * sc * 0.58, py + Math.sin(a) * G.r * sc * 0.58, G.r * sc * 0.2, C.tinta); }
      circ(g, px, py, G.r * sc * 0.22, C.tinta);
      // marcador de tiros
      var dw = Math.min(26, P.w * 0.06);
      for (i = 0; i < 5; i++) { var dx = G.cx + (i - 2) * dw * 1.5, dy = P.y + P.h - dw * 0.9; circ(g, dx, dy, dw * 0.5, 'rgba(20,22,43,.55)'); if (i < J.hist.length) circ(g, dx, dy, dw * 0.36, J.hist[i] ? C.hoja : C.clavel); else if (i === J.n) { g.strokeStyle = C.albero; g.lineWidth = 2.5; g.beginPath(); g.arc(dx, dy, dw * 0.36, 0, TAU); g.stroke(); } }
    };
    return J;
  }

  /* ========================================================================
     BALONCESTO · 45 s de tiros con tirachinas
     ======================================================================== */
  function Basket(o) {
    var dif = o.dificultad, J = { pts: 0, obj: [10, 13, 16][dif - 1], fin: false, tiros: 0, dentro: 0 };
    var t = 0, reloj = 45, racha = 0, drag = null, b = null, espera = 0, red = 0, spawnU = 0;
    J.intro = { titulo: 'Concurso de tiros', frase: 'Tira del balón hacia atrás, como un tirachinas, y suelta: cuanto más estiras, más lejos llega.', meta: 'Llega a ' + J.obj + ' puntos en 45 segundos.' };
    function geo() {
      var P = S.P, cx = P.x + P.w / 2, amp = dif === 1 ? 0 : dif === 2 ? 0.14 : 0.2;
      return { cx: cx, hx: cx + Math.sin(t * (dif === 3 ? 1.7 : 1.1)) * amp * P.w, hy: P.y + P.h * 0.3, rw: P.w * 0.088, r0: Math.max(13, P.w * 0.062), sy: P.y + P.h * 0.8, g: 2.6 * P.h, k: 8, floor: P.y + P.h * 0.86 };
    }
    function nueva() { spawnU = rnd(-0.3, 0.3); if (Math.abs(spawnU) < 0.08) spawnU = 0; b = { est: 'mano', x: 0, y: 0, vx: 0, vy: 0, ft: 0, sub: false, minY: 1e9, botes: 0, hecho: false, triple: Math.abs(spawnU) > 0.19 }; }
    function tiro() { // vector de lanzamiento a partir del gesto
      if (!drag) return null; var P = S.P, G = geo(), px = drag.x1 - drag.x0, py = drag.y1 - drag.y0, mx = 0.34 * P.h, l = Math.hypot(px, py);
      if (l > mx) { px *= mx / l; py *= mx / l; }
      if (py < 0.035 * P.h) return null;
      return { vx: -px * G.k * 0.55, vy: -py * G.k, px: px, py: py };
    }
    nueva();
    J.update = function (dt) {
      t += dt; var P = S.P, G = geo();
      if (reloj > 0) { reloj -= dt; if (reloj <= 0) { reloj = 0; drag = null; } }
      if (red > 0) red -= dt;
      if (b.est === 'mano') { b.x = G.cx + spawnU * P.w; b.y = G.sy; if (reloj <= 0) J.fin = true; }
      else if (b.est === 'aire') {
        var py0 = b.y; b.ft += dt; b.vy += G.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < b.minY) b.minY = b.y;
        var r1 = G.r0 * 0.62;
        if (b.y < G.hy - r1) b.sub = true;
        if (b.sub && b.vy > 0 && py0 < G.hy && b.y >= G.hy && !b.hecho) {
          var dx = b.x - G.hx, largo = b.minY < G.hy - 0.37 * P.h && b.botes === 0;
          if (largo) { b.hecho = true; b.vy *= -0.35; b.vx = (dx >= 0 ? 1 : -1) * P.w * 0.5; b.y = G.hy - 1; b.fallo = pick(['¡Te has pasado, figura!', '¡Al tablero y fuera!']); snd('bump', 0.5); }
          else if (Math.abs(dx) < G.rw - r1 * 0.4) {
            b.hecho = true; b.ok = true; var p = b.triple ? 3 : 2; racha++; if (racha >= 3) p++;
            J.pts += p; J.dentro++; red = 0.4; b.vx *= 0.25; snd('pick');
            aviso((b.botes ? '¡Con suspense! ' : b.triple ? '¡TRIPLE! ' : racha >= 3 ? '¡En racha! ' : pick(['¡Chof! ', '¡Limpia! ', '¡Canasta! '])) + '+' + p, C.albero);
          } else if (Math.abs(dx) < G.rw + r1 && b.botes < 2) { b.botes++; b.vy *= -0.5; b.vx = (dx >= 0 ? 1 : -1) * P.w * rnd(0.12, 0.3) * (b.botes === 1 && Math.abs(dx) < G.rw ? -0.6 : 1); b.y = G.hy - 1; b.sub = true; snd('tick'); if (b.botes === 1) b.fallo = '¡Aro!'; }
          else { b.hecho = true; b.fallo = pick(['¡Ni el aro!', '¡Agua!', '¡Esa va para la cantera!']); }
        }
        if (b.y > P.y + P.h + G.r0 * 2 || b.x < -80 || b.x > S.W + 80 || b.ft > 3) {
          if (!b.ok) { racha = 0; aviso(b.fallo || (b.sub ? '¡Ni el aro!' : '¡Se quedó corta!'), C.cal); }
          b.est = 'fuera'; espera = 0.18;
        }
      } else { espera -= dt; if (espera <= 0) { if (reloj <= 0) J.fin = true; else nueva(); } }
    };
    J.down = function (p) { if (b.est === 'mano' && reloj > 0) drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; };
    J.move = function (p) { if (drag) { drag.x1 = p.x; drag.y1 = p.y; } };
    J.up = function (p) {
      if (!drag) return; drag.x1 = p.x; drag.y1 = p.y; var v = tiro(); drag = null;
      if (v && b.est === 'mano') { b.est = 'aire'; b.vx = v.vx; b.vy = v.vy; b.ft = 0; J.tiros++; snd('bump', 0.3); }
    };
    J.marcador = function () { var s = Math.ceil(reloj); return [J.pts + ' / ' + J.obj, (reloj > 0 ? '0:' + (s < 10 ? '0' : '') + s : 'Tiempo') + ' · objetivo ' + J.obj + ' puntos']; };
    J.resultado = function () { var g = J.pts >= J.obj; return { gana: g, puntos: J.pts, rival: J.obj, cifra: J.pts + ' pts', frase: g ? pick(['Muñeca de seda, oiga.', 'Te han pedido que no vuelvas: dejas mal al resto.']) : pick(['Hoy el aro estaba cerrado por obras.', 'Te han faltado ' + (J.obj - J.pts) + '. Y un poco de muñeca.']) }; };
    J.draw = function (g, W, H) {
      var P = S.P, G = geo(), i;
      g.fillStyle = '#20264a'; g.fillRect(0, 0, W, G.floor);
      g.fillStyle = 'rgba(255,255,255,.04)'; for (i = 0; i < 9; i++) g.fillRect(0, P.y + i * P.h * 0.1, W, P.h * 0.045);
      g.fillStyle = '#d9a066'; g.fillRect(0, G.floor, W, H - G.floor);
      g.strokeStyle = 'rgba(120,70,30,.35)'; g.lineWidth = 2; g.beginPath(); for (i = -8; i <= 8; i++) { g.moveTo(G.cx + i * P.w * 0.09, G.floor); g.lineTo(G.cx + i * P.w * 0.2, H); } g.stroke();
      g.strokeStyle = 'rgba(255,250,240,.7)'; g.lineWidth = 3; g.beginPath(); g.ellipse(G.cx, G.floor + (H - G.floor) * 0.5, P.w * 0.34, (H - G.floor) * 0.42, 0, 0, TAU); g.stroke();
      // tablero y aro
      var bw = G.rw * 3.3, bh = G.rw * 2.1;
      g.fillStyle = '#7d8491'; g.fillRect(G.hx - 4, G.hy, 8, G.floor - G.hy);
      rr(g, G.hx - bw / 2, G.hy - bh * 0.92, bw, bh, 6); g.fillStyle = '#fffdf6'; g.fill(); g.strokeStyle = C.tinta; g.lineWidth = 3; g.stroke();
      g.strokeStyle = C.clavel; g.lineWidth = 3; g.strokeRect(G.hx - G.rw * 0.62, G.hy - bh * 0.5, G.rw * 1.24, bh * 0.42);
      var detras = b.est === 'aire' && b.sub && b.vy > 0 && b.y > G.hy - G.r0 * 0.4;
      function aroTrasero() { g.strokeStyle = '#b42a2a'; g.lineWidth = 5; g.beginPath(); g.ellipse(G.hx, G.hy, G.rw, G.rw * 0.3, 0, Math.PI, TAU); g.stroke(); }
      function aroDelantero() {
        var sw = red > 0 ? Math.sin(red * 40) * 3 : 0;
        g.strokeStyle = 'rgba(255,250,240,.85)'; g.lineWidth = 1.6; g.beginPath();
        for (i = 0; i <= 6; i++) { var u = i / 6 * 2 - 1; g.moveTo(G.hx + u * G.rw, G.hy + Math.sqrt(Math.max(0, 1 - u * u)) * G.rw * 0.3); g.lineTo(G.hx + u * G.rw * 0.55 + sw, G.hy + G.rw * (1.15 + (red > 0 ? 0.15 : 0))); }
        g.moveTo(G.hx - G.rw * 0.8, G.hy + G.rw * 0.55); g.lineTo(G.hx + G.rw * 0.8, G.hy + G.rw * 0.55); g.stroke();
        g.strokeStyle = C.clavel; g.lineWidth = 5; g.beginPath(); g.ellipse(G.hx, G.hy, G.rw, G.rw * 0.3, 0, 0, Math.PI); g.stroke();
      }
      function balon() {
        if (b.est === 'fuera') return;
        var sc = b.est === 'mano' ? 1 : lerp(1, 0.62, clamp(b.ft / 0.85, 0, 1)), r = G.r0 * sc, x = b.x, y = b.y;
        if (b.est === 'mano' && drag) { var v = tiro(), l = Math.hypot(drag.x1 - drag.x0, drag.y1 - drag.y0), mx = 0.34 * P.h, f = l > mx ? mx / l : 1; x += (drag.x1 - drag.x0) * f * 0.45; y += (drag.y1 - drag.y0) * f * 0.45; }
        if (b.est === 'mano') ell(g, x, G.floor + (H - G.floor) * 0.3, r * 1.1, r * 0.32, 'rgba(60,30,10,.3)');
        circ(g, x, y, r, '#e8782a'); g.strokeStyle = '#5a2c10'; g.lineWidth = Math.max(1.4, r * 0.09); g.beginPath(); g.arc(x, y, r, 0, TAU); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
        g.beginPath(); g.arc(x - r * 1.25, y, r * 0.95, -0.75, 0.75); g.stroke(); g.beginPath(); g.arc(x + r * 1.25, y, r * 0.95, Math.PI - 0.75, Math.PI + 0.75); g.stroke();
        if (b.est === 'mano' && b.triple) { g.font = rotulo(Math.max(12, P.w * 0.036)); g.textAlign = 'center'; g.fillStyle = C.albero; g.strokeStyle = C.tinta; g.lineWidth = 4; g.strokeText('VALE 3', b.x, b.y + G.r0 * 1.9); g.fillText('VALE 3', b.x, b.y + G.r0 * 1.9); }
      }
      aroTrasero();
      if (detras) { balon(); aroDelantero(); } else { aroDelantero(); balon(); }
      // trayectoria prevista
      if (b.est === 'mano' && drag) {
        var v = tiro();
        if (v) {
          var n = [9, 6, 4][dif - 1], sx = b.x + v.px * 0.45, sy = b.y + v.py * 0.45;
          for (i = 1; i <= n; i++) { var tt = i * 0.075; circ(g, b.x + v.vx * tt, b.y + v.vy * tt + 0.5 * G.g * tt * tt, Math.max(2, 5.5 - i * 0.35), 'rgba(255,250,240,' + (0.85 - i * 0.07) + ')'); }
          g.strokeStyle = 'rgba(255,250,240,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(sx, sy); g.stroke();
        }
      }
      if (reloj > 0 && reloj < 10) { g.font = rotulo(Math.max(20, P.w * 0.07)); g.textAlign = 'center'; g.fillStyle = 'rgba(226,59,59,.85)'; g.fillText(Math.ceil(reloj), P.x + P.w * 0.9, G.floor - 10); }
    };
    return J;
  }

  /* ========================================================================
     TENIS · peloteo a 5 puntos
     ======================================================================== */
  function Tenis(o) {
    var dif = o.dificultad, J = { yo: 0, rival: 0, fin: false };
    var VP = 0.92, VR = 0.08, pw = [0.24, 0.21, 0.18][dif - 1], rw = 0.2, base = [0.68, 0.78, 0.88][dif - 1];
    var pu = 0, pt = 0, ru = 0, rt = 0, err = 0, b = null, pausa = 0.9, saca = 'yo', sp = base, golpes = 0, t = 0, swingP = 0, swingR = 0, dedo = false;
    J.intro = { titulo: 'Peloteo a 5 puntos', frase: 'Arrastra el dedo a los lados para mover la raqueta: si le das con el borde, la bola sale cruzada.', meta: 'Gana quien llegue antes a 5.' };
    function geo() { var P = S.P; return { cx: P.x + P.w / 2, half: P.w * 0.43, y0: P.y + P.h * 0.11, y1: P.y + P.h * 0.9 }; }
    function sc(v) { return lerp(0.6, 1, v); }
    function X(u, v) { var G = geo(); return G.cx + u * G.half * sc(v); }
    function Y(v) { var G = geo(); return lerp(G.y0, G.y1, v); }
    function saque() {
      sp = base; golpes = 0;
      if (saca === 'yo') b = { u: pu, v: VP - 0.02, du: rnd(-0.25, 0.25) * sp, dv: -sp, ult: 'yo', v0: VP };
      else b = { u: ru, v: VR + 0.02, du: rnd(-0.35, 0.35) * sp, dv: sp, ult: 'rival', v0: VR };
      err = rnd(-1, 1) * [0.3, 0.19, 0.1][dif - 1];
    }
    function punto(quien, txt) {
      if (quien === 'yo') { J.yo++; aviso(txt || pick(['¡Punto!', '¡Toma ya!', '¡Qué derechazo!']), C.albero); snd('pick'); }
      else { J.rival++; aviso(txt || pick(['Punto del rival', '¡Se te ha colado!', 'Esa no la olías']), C.cal); snd('tick'); }
      b = null; pausa = 1.0; saca = quien === 'yo' ? 'rival' : 'yo';
      if (J.yo >= 5 || J.rival >= 5) J.fin = true;
    }
    J.update = function (dt) {
      t += dt; if (swingP > 0) swingP -= dt; if (swingR > 0) swingR -= dt;
      pu += clamp(pt - pu, -5.5 * dt, 5.5 * dt);
      if (!b) { rt = 0; ru += clamp(rt - ru, -1.2 * dt, 1.2 * dt); if (!J.fin) { pausa -= dt; if (pausa <= 0) saque(); } return; }
      // rival
      if (b.dv < 0) rt = clamp(b.u + b.du * (b.v - VR) / -b.dv + err * (b.v > 0.3 ? 1 : 0.5), -1.05, 1.05); else rt = ru * 0.6;
      var vmax = [0.95, 1.3, 1.65][dif - 1]; ru += clamp(rt - ru, -vmax * dt, vmax * dt);
      var v0 = b.v; b.u += b.du * dt; b.v += b.dv * dt;
      // golpe del jugador
      if (b.dv > 0 && v0 < VP && b.v >= VP) {
        if (Math.abs(b.u - pu) < pw + 0.045) {
          var off = clamp((b.u - pu) / pw, -1, 1); sp = Math.min(1.55, sp * 1.055); golpes++;
          b.du = off * 1.05 * sp; b.dv = -sp; b.v = VP; b.ult = 'yo'; b.v0 = VP; swingP = 0.18; err = rnd(-1, 1) * [0.3, 0.19, 0.1][dif - 1]; snd('bump', 0.35);
        }
      }
      // golpe del rival
      if (b && b.dv < 0 && v0 > VR && b.v <= VR) {
        if (Math.abs(b.u) > 1.04) { punto('rival', pick(['¡Fuera! La has mandado a la Castellana', '¡Fuera por un palmo!'])); return; }
        if (Math.abs(b.u - ru) < rw + 0.04) {
          sp = Math.min(1.55, sp * 1.055); golpes++;
          var dest = clamp(pu + (Math.random() < 0.5 + dif * 0.12 ? (pu > 0 ? -1 : 1) * rnd(0.35, 0.9) : rnd(-0.5, 0.5)), -0.92, 0.92);
          if (dif === 1 && Math.random() < 0.1) dest = (Math.random() < 0.5 ? -1 : 1) * 1.2;
          b.du = (dest - b.u) / ((VP - VR) / sp); b.dv = sp; b.v = VR; b.ult = 'rival'; b.v0 = VR; swingR = 0.18; snd('bump', 0.25);
        }
      }
      if (!b) return;
      if (b.v > 1.1) { if (Math.abs(b.u) > 1.04 && b.ult === 'rival') punto('yo', '¡Fuera! Punto tuyo'); else punto('rival'); }
      else if (b.v < -0.1) punto('yo', golpes <= 1 ? '¡Saque directo!' : null);
    };
    function mueve(p) { var G = geo(); pt = clamp((p.x - G.cx) / (G.half * sc(VP)), -1.08, 1.08); }
    J.down = function (p) { dedo = true; mueve(p); };
    J.move = function (p) { if (dedo) mueve(p); };
    J.up = function () { dedo = false; };
    J.marcador = function () { return ['TÚ ' + J.yo + ' – ' + J.rival + ' RIVAL', J.fin ? 'Final del partido' : !b ? (saca === 'yo' ? 'Sacas tú' : 'Saca el rival') : 'A 5 puntos']; };
    J.resultado = function () { var g = J.yo >= 5; return { gana: g, puntos: J.yo, rival: J.rival, cifra: J.yo + ' – ' + J.rival, frase: g ? pick(['Juego, set y cañas.', 'Te han ofrecido dar clases en el polideportivo.']) : pick(['Te han dado un baño. Con toalla y todo.', 'La raqueta estaba destensada, seguro.']) }; };
    function jugador(g, u, v, col, arriba, sw) {
      var x = X(u, v), y = Y(v), k = sc(v) * S.P.w * 0.05, dir = arriba ? 1 : -1;
      ell(g, x + 2, y + k * 0.35, k * 0.95, k * 0.4, 'rgba(10,30,60,.28)');
      g.save(); g.translate(x, y); g.rotate(sw > 0 ? dir * (0.9 - sw * 9) : dir * -0.5);
      g.strokeStyle = '#8a5a36'; g.lineWidth = k * 0.16; g.lineCap = 'round'; g.beginPath(); g.moveTo(k * 0.5, 0); g.lineTo(k * 1.15, 0); g.stroke();
      g.strokeStyle = '#fffdf6'; g.lineWidth = k * 0.13; g.beginPath(); g.ellipse(k * 1.6, 0, k * 0.5, k * 0.38, 0, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fill();
      g.restore();
      ell(g, x, y, k * 0.72, k * 0.42, col); circ(g, x, y, k * 0.33, '#e0ac69'); g.fillStyle = arriba ? '#5a3a22' : '#2b1d14'; g.beginPath(); g.arc(x, y, k * 0.33, arriba ? 0 : Math.PI, arriba ? Math.PI : TAU); g.fill();
    }
    J.draw = function (g, W, H) {
      var P = S.P, G = geo(), i;
      g.fillStyle = '#2f7f52'; g.fillRect(0, 0, W, H);
      function quad(u0, u1, v0, v1, f) { g.fillStyle = f; g.beginPath(); g.moveTo(X(u0, v0), Y(v0)); g.lineTo(X(u1, v0), Y(v0)); g.lineTo(X(u1, v1), Y(v1)); g.lineTo(X(u0, v1), Y(v1)); g.closePath(); g.fill(); }
      quad(-1.25, 1.25, -0.08, 1.08, '#3a9463'); quad(-1, 1, 0, 1, '#c8693c');
      for (i = 0; i < 6; i++) quad(-1, 1, i / 6, (i + 0.5) / 6, 'rgba(255,255,255,.045)');
      g.strokeStyle = '#fffdf6'; g.lineWidth = 3; g.lineJoin = 'round';
      function ln(u0, v0, u1, v1) { g.beginPath(); g.moveTo(X(u0, v0), Y(v0)); g.lineTo(X(u1, v1), Y(v1)); g.stroke(); }
      ln(-1, 0, 1, 0); ln(1, 0, 1, 1); ln(1, 1, -1, 1); ln(-1, 1, -1, 0); ln(-0.78, 0, -0.78, 1); ln(0.78, 0, 0.78, 1); ln(-0.78, 0.27, 0.78, 0.27); ln(-0.78, 0.73, 0.78, 0.73); ln(0, 0.27, 0, 0.73);
      // alcance de la raqueta
      g.fillStyle = 'rgba(244,180,0,.3)'; rr(g, X(pu - pw, VP), Y(VP) + P.w * 0.045, X(pu + pw, VP) - X(pu - pw, VP), 6, 3); g.fill();
      jugador(g, ru, VR, C.azulejo, true, swingR);
      // red
      var ny = Y(0.5), nh = P.h * 0.035;
      g.fillStyle = 'rgba(20,22,43,.55)'; g.fillRect(X(-1.12, 0.5), ny - nh, X(1.12, 0.5) - X(-1.12, 0.5), nh);
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.beginPath(); for (i = 0; i <= 24; i++) { var nx = lerp(X(-1.12, 0.5), X(1.12, 0.5), i / 24); g.moveTo(nx, ny - nh); g.lineTo(nx, ny); } g.stroke();
      g.fillStyle = '#fffdf6'; g.fillRect(X(-1.12, 0.5), ny - nh - 3, X(1.12, 0.5) - X(-1.12, 0.5), 4); g.fillStyle = '#7d8491'; g.fillRect(X(-1.12, 0.5) - 3, ny - nh - 5, 5, nh + 7); g.fillRect(X(1.12, 0.5) - 2, ny - nh - 5, 5, nh + 7);
      // bola con bote aparente
      if (b) {
        var fr = clamp(Math.abs(b.v - b.v0) / (VP - VR), 0, 1), h = Math.sin(fr * Math.PI), bx = X(b.u, b.v), by = Y(b.v), r = P.w * 0.017 * sc(b.v) * (1 + h * 0.5);
        ell(g, bx + 2, by + 3, r, r * 0.45, 'rgba(10,30,60,.3)'); circ(g, bx, by - h * P.h * 0.07, r, '#e9f24a'); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2; g.beginPath(); g.arc(bx - r * 0.9, by - h * P.h * 0.07, r, -0.6, 0.6); g.stroke();
      }
      jugador(g, pu, VP, C.clavel, false, swingP);
    };
    return J;
  }

  var JUEGOS = { futbol: Futbol, basket: Basket, tenis: Tenis };
  var NOMBRE = { futbol: 'Fútbol', basket: 'Baloncesto', tenis: 'Tenis' };
  var RIVAL = { futbol: 'el portero del barrio', basket: 'el marcador', tenis: 'la campeona del polideportivo' };

  /* ---------- armazón común ---------- */
  function mide() {
    if (!S) return;
    var r = S.root.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), W = Math.max(1, r.width), H = Math.max(1, r.height);
    S.W = W; S.H = H; S.dpr = dpr; S.cv.width = Math.round(W * dpr); S.cv.height = Math.round(H * dpr);
    var tb = S.top.getBoundingClientRect(), top = Math.max(0, tb.bottom - r.top) + 6, cs = getComputedStyle(S.top), gl = parseFloat(cs.paddingLeft) || 16, gr = parseFloat(cs.paddingRight) || 16;
    var bot = 10, h = Math.max(120, H - top - bot), ratio = S.tipo === 'tenis' ? 0.8 : 1.15, w = Math.min(W - Math.max(0, gl - 16) - Math.max(0, gr - 16), h * ratio);
    S.P = { x: (W - w) / 2, y: top, w: w, h: h };
  }
  function pinta() {
    var g = S.g, W = S.W, H = S.H;
    g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); g.clearRect(0, 0, W, H);
    S.juego.draw(g, W, H);
    if (S.msg) {
      var m = S.msg, f = 1 - m.life / m.max, a = f < 0.12 ? f / 0.12 : m.life < 0.25 ? m.life / 0.25 : 1, px = Math.min(34, Math.max(18, S.P.w * 0.085)), k = f < 0.12 ? 0.6 + f / 0.12 * 0.4 : 1;
      g.save(); g.translate(W / 2, S.P.y + S.P.h * 0.5); g.rotate(-0.05); g.scale(k, k); g.globalAlpha = clamp(a, 0, 1);
      g.font = rotulo(px); g.textAlign = 'center'; g.textBaseline = 'middle';
      var maxw = W - 28, tw = g.measureText(m.t).width; if (tw > maxw) { g.font = rotulo(px * maxw / tw); }
      g.lineJoin = 'round'; g.lineWidth = px * 0.3; g.strokeStyle = C.noche; g.strokeText(m.t, 0, 0); g.fillStyle = m.col; g.fillText(m.t, 0, 0);
      g.restore(); g.textBaseline = 'alphabetic';
    }
  }
  function marcador() {
    var m = S.juego.marcador();
    if (m[0] !== S.m0) { S.m0 = m[0]; S.mB.textContent = m[0]; }
    if (m[1] !== S.m1) { S.m1 = m[1]; S.mS.textContent = m[1]; }
  }
  function tick(ts) {
    if (!S) return;
    S.raf = requestAnimationFrame(tick);
    var dt = Math.min(0.034, Math.max(0, (ts - S.last) / 1000) || 0.016); S.last = ts;
    if (S.fase === 'juego') {
      if (!S.juego.fin) S.juego.update(dt);
      else { S.finT -= dt; if (S.finT <= 0) final(); }
    }
    if (S.msg) { S.msg.life -= dt; if (S.msg.life <= 0) S.msg = null; }
    pinta(); marcador();
  }
  function final() {
    S.fase = 'fin'; var r = S.juego.resultado(); S.res = r;
    var capa = el('div', 'dep-capa', null, S.root), h = el('div', 'hoja', null, capa);
    h.setAttribute('role', 'dialog');
    var t = el('h2', 'dep-tit', r.gana ? pick(['¡Victoria!', '¡Olé tú!', '¡Así se hace!']) : pick(['Otra vez será', 'Casi, casi', 'Hoy no era el día']), h);
    t.style.color = r.gana ? C.hoja : C.clavel;
    el('div', 'dep-res', r.cifra, h); el('p', 'dep-frase', r.frase, h);
    var b = el('button', 'btn', 'Seguir', h); b.type = 'button';
    b.addEventListener('click', function (e) { e.preventDefault(); cierra(false); });
    snd('jingle', r.gana);
    try { b.focus({ preventScroll: true }); } catch (e) { }
  }
  function cierra(abandono) {
    if (!S || S.cerrado) return; S.cerrado = true;
    var s = S, r = s.res || s.juego.resultado(), out = { gana: abandono ? false : !!r.gana, puntos: r.puntos, rival: r.rival, tipo: s.tipo };
    if (abandono) out.abandono = true;
    cancelAnimationFrame(s.raf); window.removeEventListener('resize', s.onResize);
    if (s.root.parentNode) s.root.parentNode.removeChild(s.root);
    if (s.style.parentNode) s.style.parentNode.removeChild(s.style);
    S = null; D.activo = false;
    if (typeof s.cb === 'function') { try { s.cb(out); } catch (e) { if (window.console) console.error(e); } }
  }

  D.start = function (tipo, opts, alTerminar) {
    if (S || !JUEGOS[tipo]) return false;
    if (typeof opts === 'function') { alTerminar = opts; opts = null; }
    opts = opts || {};
    var o = { rival: opts.rival || RIVAL[tipo], lugar: opts.lugar || '', dificultad: clamp(Math.round(opts.dificultad || 1), 1, 3) };
    var host = document.getElementById('game') || document.body;
    leeColores(host);
    var style = el('style', null, CSS, document.head), root = el('div', 'dep', null, host);
    root.setAttribute('role', 'application'); root.setAttribute('aria-label', 'Minijuego de ' + NOMBRE[tipo].toLowerCase());
    var cv = el('canvas', null, null, root), top = el('div', 'dep-top', null, root);
    var salir = el('button', 'dep-salir', 'Salir', top); salir.type = 'button';
    var marc = el('div', 'dep-marc', null, top), mB = el('b', null, '', marc), mS = el('span', null, '', marc);
    marc.setAttribute('aria-live', 'polite'); el('div', 'dep-hueco', null, top);
    S = { tipo: tipo, cb: alTerminar, root: root, style: style, cv: cv, g: cv.getContext('2d'), top: top, mB: mB, mS: mS, fase: 'intro', msg: null, finT: 0.95, last: performance.now(), W: 1, H: 1, dpr: 1, P: { x: 0, y: 0, w: 1, h: 1 } };
    S.juego = JUEGOS[tipo](o);
    // cartel inicial
    var capa = el('div', 'dep-capa', null, root), h = el('div', 'hoja', null, capa), it = S.juego.intro;
    h.setAttribute('role', 'dialog');
    el('h2', 'dep-tit', it.titulo, h);
    el('div', 'dep-lugar', (o.lugar ? o.lugar + ' · ' : '') + 'Contra ' + o.rival, h);
    el('p', 'dep-frase', it.frase, h); el('div', 'dep-meta', it.meta, h);
    var go = el('button', 'btn', '¡Al lío!', h); go.type = 'button';
    go.addEventListener('click', function (e) { e.preventDefault(); if (!S || S.fase !== 'intro') return; root.removeChild(capa); S.fase = 'juego'; S.last = performance.now(); snd('pick'); });
    salir.addEventListener('click', function (e) { e.preventDefault(); cierra(true); });
    // puntero
    var pid = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) {
      if (!S || S.fase !== 'juego' || pid !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (err) { }
      S.juego.down(pos(e));
    });
    cv.addEventListener('pointermove', function (e) { if (S && e.pointerId === pid && S.fase === 'juego') { e.preventDefault(); S.juego.move(pos(e)); } });
    function suelta(e) { if (e.pointerId !== pid) return; pid = null; if (S && S.fase === 'juego') S.juego.up(pos(e)); }
    cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
    cv.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    S.onResize = function () { mide(); };
    window.addEventListener('resize', S.onResize);
    D.activo = true; mide();
    S.raf = requestAnimationFrame(tick);
    try { go.focus({ preventScroll: true }); } catch (e) { }
    return true;
  };
  D.cancelar = function () { if (S) cierra(true); };
})();
