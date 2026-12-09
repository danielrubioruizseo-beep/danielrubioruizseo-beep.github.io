'use strict';
/* Entrada. A pie: el dedo marca adónde ir. Al volante: cada pulgar pulsa en su mitad de la pantalla (izquierda o derecha).
   Se conservan el arrastre y los gestos para los otros modos de conducción. */
(function () {
  var I = M.input = { stick: { active: false, touch: false, ox: 0, oy: 0, dx: 0, dy: 0 }, m: 0, ang: 0, hb: false, taps: [], actionQ: false, honkQ: false, mapQ: false, pauseQ: false, fireQ: false, camQ: false, swipes: [], touchUsed: false, keys: {} };
  var MAXR = 58, DEAD = 7, sid = null, hid = null, pts = {}, t0 = 0, moved = 0, sx = 0, sy = 0, el = null, st = I.stick, gx = 0, gy = 0, SW = 34;
  function pos(e) { var r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  I.attach = function (canvas) {
    el = canvas;
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault(); if (e.pointerType !== 'mouse') I.touchUsed = true;
      var p = pos(e); pts[e.pointerId] = p.x < el.clientWidth / 2 ? -1 : 1;
      if (sid === null) {
        sid = e.pointerId; st.active = true; st.touch = true; I.px = p.x; I.py = p.y; st.ox = sx = gx = p.x; st.oy = sy = gy = p.y; st.dx = st.dy = 0; t0 = performance.now(); moved = 0;
        try { el.setPointerCapture(e.pointerId); } catch (err) { }
      } else if (hid === null) { hid = e.pointerId; I.hb = true; }
    });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== sid) return;
      var p = pos(e), dx = p.x - st.ox, dy = p.y - st.oy, d = Math.hypot(dx, dy); I.px = p.x; I.py = p.y;
      moved = Math.max(moved, Math.hypot(p.x - sx, p.y - sy));
      // gesto: un desplazamiento claro en una dirección; el punto de referencia se recoloca para encadenar gestos sin levantar el dedo
      var ex = p.x - gx, ey = p.y - gy;
      if (Math.abs(ex) > SW || Math.abs(ey) > SW) { I.swipes.push(Math.abs(ex) > Math.abs(ey) ? (ex < 0 ? 'L' : 'R') : (ey < 0 ? 'U' : 'D')); gx = p.x; gy = p.y; if (I.swipes.length > 4) I.swipes.shift(); }
      if (d > MAXR) { st.ox += dx / d * (d - MAXR); st.oy += dy / d * (d - MAXR); dx = p.x - st.ox; dy = p.y - st.oy; }
      st.dx = dx / MAXR; st.dy = dy / MAXR;
    });
    function up(e) {
      delete pts[e.pointerId];
      if (e.pointerId === sid) {
        if (e.type === 'pointerup' && performance.now() - t0 < 300 && moved < 13) I.taps.push({ x: sx, y: sy });
        sid = null; st.active = false; st.dx = st.dy = 0;
      } else if (e.pointerId === hid) { hid = null; I.hb = false; }
    }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', function (e) { if (e.pointerId === sid) { sid = null; st.active = false; st.dx = st.dy = 0; } });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (e.repeat) return;
      I.keys[e.code] = true;
      if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') { I.actionQ = true; e.preventDefault(); }
      if (e.code === 'KeyH') I.honkQ = true;
      if (e.code === 'KeyF' || e.code === 'KeyX') I.fireQ = true;
      if (e.code === 'KeyC') I.camQ = true;
      if (e.code === 'KeyR') I.armaQ = true;
      if (e.code === 'KeyM') I.mapQ = true;
      if (e.code === 'Escape' || e.code === 'KeyP') I.pauseQ = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') I.swipes.push('L');
      if (e.code === 'ArrowRight' || e.code === 'KeyD') I.swipes.push('R');
      if (e.code === 'ArrowDown' || e.code === 'KeyS') I.swipes.push('D');
      if (e.code === 'KeyQ') I.swipes.push('U');
      if (e.code.indexOf('Arrow') === 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { I.keys[e.code] = false; });
    window.addEventListener('blur', function () { I.keys = {}; pts = {}; sid = hid = null; st.active = false; st.dx = st.dy = 0; I.hb = false; });
  };
  I.reset = function () { pts = {}; sid = hid = null; st.active = false; st.dx = st.dy = 0; I.hb = false; I.taps.length = 0; I.swipes.length = 0; I.actionQ = I.honkQ = false; };
  I.read = function () {
    var k = I.keys, kx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), ky = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0);
    var sx = st.dx, sy = st.dy;
    if (kx || ky) { I.m = 1; I.ang = Math.atan2(ky, kx); st.touch = false; sx = kx; sy = ky > 0 ? 1 : ky < 0 ? -1 : 0; }
    else {
      var d = Math.hypot(st.dx, st.dy) * MAXR;
      I.m = st.active && d > DEAD ? M.clamp((d - DEAD) / (MAXR - DEAD - 8), 0, 1) : 0;
      if (I.m > 0) I.ang = Math.atan2(st.dy, st.dx);
    }
    I.hbAll = (I.hb && !I.pulg) || !!(k.ShiftLeft || k.ShiftRight);
    var pl = kx < 0, pr = kx > 0, id; for (id in pts) { if (pts[id] < 0) pl = true; else pr = true; }
    return { pl: pl, pr: pr, pb: ky > 0, pg: ky < 0, held: st.active && st.touch ? (performance.now() - t0) / 1000 : 0, px: st.active && st.touch ? I.px : null, py: I.py, m: I.m, ang: I.ang, hb: I.hbAll, sx: M.clamp(sx, -1, 1), sy: M.clamp(sy, -1, 1), touch: st.active || !!(kx || ky), gas: st.active || !!(k.ArrowUp || k.KeyW), swipes: I.swipes };
  };
})();
