'use strict';
/* Misiones: encargos gamberros por Madrid, sin violencia */
(function () {
  var T = M.T, G = M.G, map = M.map, E = M.E;
  var Ms = M.mis = { active: null, done: {}, cooldown: null, waypoint: null };
  var DEFS = Ms.defs = [], puntos = null;
  (M.onMap = M.onMap || []).push(function () { map = M.map; });
  /* Carga las misiones de una ciudad y ajusta cada punto a su calle o acera real */
  Ms.cargar = function (ciu) {
    var C = M.CIU, pre = map.id + ':';
    function ref(r) { return C.ref(map, ciu, r); }
    function pie(r, rad) { var w = ref(r), p = map.snapWalk(w.x, w.y); map.clearAt(p); return { x: p.x, y: p.y, r: rad || 44 }; }
    function coche(r, rad, o) { // punto sobre la calzada, alcanzable en coche y a pie
      var w = ref(r), c = map.calle(w.x, w.y, { max: 900 }) || map.calle(w.x, w.y, { max: 2600 });
      if (!c) return pie(r, rad);
      var out = { x: c.x, y: c.y, r: Math.max(rad || 46, c.e.w + 18) }; if (o && o.tramo) { out.e = c.e; out.s = c.s; }
      return out;
    }
    function mixto(r, rad, forzar) { // donde está el sitio si se llega andando; si no, en la calle de al lado
      var w = ref(r), c = map.calle(w.x, w.y, { maxW: 60, max: 500 }) || map.calle(w.x, w.y, { max: 900 });
      if (!c || (!forzar && c.d > c.e.w + c.e.sw + 150)) return pie(r, rad);
      var k = c.d > 1 ? Math.min(1, c.e.w * 0.5 / c.d) : 0, p = { x: c.x + (w.x - c.x) * k, y: c.y + (w.y - c.y) * k, r: Math.max(rad || 44, c.e.w * 1.5 + 14) };
      map.clearAt(p); return p;
    }
    function ruta(st) {
      var ws = st.pts.map(ref), out = [];
      ws.forEach(function (w, k) {
        var a = ws[Math.max(0, k - 1)], b = ws[Math.min(ws.length - 1, k + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, o = { max: st.lejos ? 3600 : st.cls === 0 ? 2400 : 900, dir: { x: dx / l, y: dy / l }, llano: st.cls === undefined ? 1 : 0 };
        if (st.cls !== undefined) o.cls = st.cls;
        var c = map.calle(w.x, w.y, o) || map.calle(w.x, w.y, { max: 3600 });
        out.push(c ? { x: c.x, y: c.y, r: Math.max(st.r || 80, c.e.w + (st.cls === 0 ? 110 : 34)) } : { x: w.x, y: w.y, r: st.r || 120 });
      });
      return out;
    }
    function estacion(r) { var w = ref(r), best = null, bd = 1e18; map.metro.forEach(function (m) { var d = Math.hypot(m.x - w.x, m.y - w.y); if (d < bd) { bd = d; best = m; } }); return best; }
    function rampa(r) { var w = ref(r), best = null, bd = 900; map.rampas.forEach(function (h) { var d = Math.hypot(h.x - w.x, h.y - w.y); if (d < bd) { bd = d; best = h; } }); return best ? { x: best.x - Math.cos(best.a) * 40, y: best.y - Math.sin(best.a) * 40, r: 46 } : coche(r); }
    DEFS = Ms.defs = (ciu.mis || []).map(function (d) {
      var enC = !!d.enCoche;
      d.uid = pre + d.id; d.p = mixto(d.at, 40, enC || !!(d.req && d.req.formas));
      if (d.veh) { var cv = coche(d.veh.a, 0, { tramo: 1 }), bq = cv.e ? map.edgePos(cv.e, cv.s) : { tx: 1, ty: 0 }, sg = cv.e && !cv.e.oneway ? map.side : 1, off = cv.e ? cv.e.w + 4 : 0; d.veh.p = { x: cv.x - bq.ty * off * sg, y: cv.y + bq.tx * off * sg, ang: Math.atan2(bq.ty, bq.tx) }; }
      d.pasos.forEach(function (st) {
        var car = enC || st.enCoche || st.conVeh;
        if (st.t === 'ruta') st.P = ruta(st);
        else if (st.t === 'varios') st.pts.forEach(function (q) { q.p = st.pie ? pie(q.a, st.r) : car ? coche(q.a, st.r) : mixto(q.a, st.r); });
        else if (st.t === 'metro') { var m = estacion(st.est || st.a); st.estN = m ? m.n : null; }
        else if (st.t === 'salto') st.p = rampa(st.a);
        else if (st.a) st.p = st.pie ? pie(st.a, st.r) : (car || st.t === 'trae') ? coche(st.a, st.r) : mixto(st.a, st.r);
      });
      return d;
    });
    puntos = null; Ms.active = null; Ms.waypoint = null; Ms.cooldown = null;
  };
  function rlen(ax, ay, bx, by) { var r = map.route(ax, ay, bx, by), l = 0; for (var i = 1; i < r.length; i++) l += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); return l; }
  function cur() { var A = Ms.active; return A ? A.def.pasos[A.i] : null; }
  function nHechas() { var n = 0, pre = map.id + ':'; for (var k in Ms.done) if (k.indexOf(pre) === 0) n++; return n; }
  var NOMF = { limusina: 'limusina', berlina: 'berlina', descapotable: 'descapotable', furgo: 'furgoneta', pickup: 'ranchera', camion: 'camión', todoterreno: 'todoterreno', moto: 'moto', motaza: 'moto', deportivo: 'deportivo' };

  /* Requisitos para empezar una misión */
  Ms.cumple = function (d) {
    var r = d.req, p = G.player; if (!r) return { ok: true };
    var ok = true;
    if (r.likes && G.likes < r.likes) ok = false;
    if (r.hechas && nHechas() < r.hechas) ok = false;
    if (r.mision && !Ms.done[map.id + ':' + r.mision]) ok = false;
    if (r.formas && !(p.veh && (r.formas.indexOf(p.veh.type) >= 0 || r.formas.indexOf(p.veh.vt.forma) >= 0))) ok = false;
    return { ok: ok, falta: r.txt };
  };

  Ms.targets = function () { // puntos objetivo del paso actual
    var A = Ms.active, st = cur(), out = [], p = G.player;
    if (!st) return out;
    if ((st.t === 'ir' || st.t === 'trae' || st.t === 'salto' || st.t === 'juego' || st.t === 'habla') && st.p) out.push({ x: st.p.x, y: st.p.y, r: st.p.r });
    else if (st.t === 'varios') A.left.forEach(function (q) { out.push({ x: q.p.x, y: q.p.y, r: q.p.r, n: q.n }); });
    else if (st.t === 'ruta') { var q = st.P[A.k]; out.push({ x: q.x, y: q.y, r: q.r }); }
    else if (st.t === 'subir' && A.veh) out.push({ x: A.veh.x, y: A.veh.y, r: 30, veh: 1 });
    else if (st.t === 'metro') { var best = null, bd = 1e9; map.metro.forEach(function (m) { var d = Math.hypot(m.x - p.x, m.y - p.y); if (d < bd) { bd = d; best = m; } }); if (best) out.push({ x: best.x, y: best.y, r: 30, icon: '🚇' }); }
    return out;
  };
  /* Puntos del mapa con los que se puede interactuar: misiones, metro, talleres y deporte */
  Ms.puntos = function () {
    if (puntos) return puntos;
    puntos = [];
    DEFS.forEach(function (d) { puntos.push({ id: 'm:' + d.id, tipo: 'mision', def: d, x: d.p.x, y: d.p.y, r: d.p.r, col: d.col, icon: d.icon }); });
    map.metro.forEach(function (m) { puntos.push({ id: 'e:' + m.n, tipo: 'metro', est: m, x: m.x, y: m.y, r: 30, col: '#1d4f91', icon: '🚇', svc: 1, pie: 1 }); });
    map.talleres.forEach(function (t, i) { puntos.push({ id: 't:' + i, tipo: 'taller', x: t.x, y: t.y, r: t.r || 40, col: '#5a5f6a', icon: '🔧', svc: 1, coche: 1 }); });
    (map.casas || []).forEach(function (c, i) { puntos.push({ id: 'c:' + i, tipo: 'casa', casa: c, x: c.x, y: c.y, r: c.r, col: '#2f7fe0', icon: '🏠', svc: 1 }); });
    (map.tiendas || []).forEach(function (t, i) { puntos.push({ id: 'b:' + i, tipo: 'tienda', x: t.x, y: t.y, r: t.r, col: '#9b4fd0', icon: '🎭', svc: 1 }); });
    map.deportes.forEach(function (d, i) { puntos.push({ id: 'd:' + i, tipo: 'deporte', dep: d, x: d.x, y: d.y, r: 36, col: '#2f9e62', icon: d.k === 'futbol' ? '⚽' : d.k === 'basket' ? '🏀' : '🎾', svc: 1, pie: 1 }); });
    return puntos;
  };
  Ms.refresh = function () {
    var mk = [], A = Ms.active, p = G.player;
    if (A) Ms.targets().forEach(function (t) { mk.push({ x: t.x, y: t.y, r: t.r, col: A.def.col === '#111827' ? '#e23b3b' : A.def.col, icon: t.icon || A.def.icon, arrow: true }); });
    var best = null, bd = 1e9;
    Ms.puntos().forEach(function (q) {
      if (A && q.tipo === 'mision') return;
      var done = q.def && Ms.done[q.def.uid], lock = q.def && q.def.req && !Ms.cumple(q.def).ok && !(q.def.req.formas);
      var m = { x: q.x, y: q.y, r: q.tipo === 'metro' || q.tipo === 'deporte' ? 26 : Math.max(30, q.r - 8), col: lock ? '#8a8f98' : q.col, icon: done ? '✓' : lock ? '🔒' : q.icon, arrow: false, svc: q.svc, tipo: q.tipo };
      mk.push(m);
      if (q.tipo === 'mision' && !lock) { var dd = Math.hypot(q.x - p.x, q.y - p.y) * (done ? 4 : 1); if (dd < bd) { bd = dd; best = m; } }
    });
    if (best && !Ms.waypoint && !A) best.arrow = true;
    if (Ms.waypoint) mk.push({ x: Ms.waypoint.x, y: Ms.waypoint.y, r: 30, col: '#d6287a', icon: '📍', arrow: true });
    G.markers = mk;
  };
  Ms.pide = function () { var st = Ms.active && cur(); return st ? st.t : null; };
  Ms.gpsTarget = function () {
    var p = G.player, ts = Ms.targets(), best = null, bd = 1e9;
    ts.forEach(function (t) { var d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; best = t; } });
    return best || Ms.waypoint;
  };
  function setup() {
    var A = Ms.active, st = cur(), p = G.player, add = 0, pace = A.def.ritmo || 150;
    A.n = 0; A.dlg = false;
    if (st.t === 'ir' || st.t === 'trae') add = st.sinCrono ? 0 : st.tiempo || (rlen(p.x, p.y, st.p.x, st.p.y) / (st.pie ? 60 : pace) + 9);
    else if (st.t === 'varios') {
      A.left = st.pts.slice(); var x = p.x, y = p.y, rest = st.pts.slice();
      while (rest.length) { var bi = 0, bl = 1e9; rest.forEach(function (q, i) { var l = rlen(x, y, q.p.x, q.p.y); if (l < bl) { bl = l; bi = i; } }); add += bl / pace + 9; x = rest[bi].p.x; y = rest[bi].p.y; rest.splice(bi, 1); }
      add *= 1.12;
    } else if (st.t === 'ruta') { A.k = 0; var px = p.x, py = p.y; st.P.forEach(function (q) { add += Math.max(rlen(px, py, q.x, q.y), Math.hypot(q.x - px, q.y - py)); px = q.x; py = q.y; }); add = add * 1.08 / pace + 14; }
    else if (st.t === 'subir') add = rlen(p.x, p.y, A.veh.x, A.veh.y) / pace + 12;
    else if (st.t === 'huir') { G.heat = Math.max(G.heat, [0, 46, 102, 178, 265][st.nivel]); A.huirT = 0; }
    else if (st.t === 'metro') add = st.tiempo || 0;
    else if (st.t === 'fin') return complete();
    if (st.sinCrono) A.t = null; else if (add > 0) A.t = (A.t || 0) + add;
    Ms.refresh();
  }
  function goto(idx, sayTxt) {
    var A = Ms.active, p = G.player;
    if (sayTxt) E.say(p.x, p.y, sayTxt, 2.4);
    A.i = idx;
    if (A.i >= A.def.pasos.length) return complete();
    if (A.i > 0 && M.audio) M.audio.pick();
    setup();
  }
  function next(sayTxt) {
    var A = Ms.active, st = cur(), i;
    if (st) { if (st.likes) A.bl += st.likes; if (st.sinPremio) A.sinP = true; }
    if (st && st.sig) {
      if (st.sig === 'fin') { if (sayTxt) E.say(G.player.x, G.player.y, sayTxt, 2.4); return complete(); }
      for (i = 0; i < A.def.pasos.length; i++) if (A.def.pasos[i].id === st.sig) return goto(i, sayTxt);
    }
    goto(A.i + 1, sayTxt);
  }
  function elegir(op) { // resultado de una decisión dentro de la misión
    var A = Ms.active, i; if (!A) return;
    if (op.cuesta) G.money -= op.cuesta;
    if (op.premio) A.bp += op.premio; if (op.likes) A.bl += op.likes; if (op.heat) G.heat += op.heat;
    G.stats.decisiones = (G.stats.decisiones || 0) + 1;
    if (op.falla) { if (op.dice) E.say(G.player.x, G.player.y, op.dice, 2.4); return Ms.fail(op.falla); }
    if (op.fin) return complete();
    if (op.ir) { for (i = 0; i < A.def.pasos.length; i++) if (A.def.pasos[i].id === op.ir) return goto(i, op.dice); }
    goto(A.i + 1, op.dice);
  }
  Ms.start = function (def) {
    var A = Ms.active = { def: def, i: -1, t: null, frag: 0, left: null, veh: null, bp: 0, bl: 0, n: 0 };
    if (def.veh) { var w = def.veh.p; A.veh = E.mkVeh(def.veh.tipo, w.x, w.y, w.ang, def.veh.col); A.veh.ai = 'parked'; A.veh.keep = true; }
    Ms.waypoint = null; G.stats.empezadas = (G.stats.empezadas || 0) + 1;
    goto(0);
  };
  function cleanup() { var A = Ms.active; if (A && A.veh) A.veh.keep = false; Ms.active = null; Ms.refresh(); }
  function complete() {
    var A = Ms.active, d = A.def, pr = (A.sinP ? 0 : d.premio) + A.bp, lk = d.likes + A.bl;
    G.money += pr; G.likes += lk; Ms.done[d.uid] = (Ms.done[d.uid] || 0) + 1;
    if (M.hud) M.hud.big('¡MISIÓN CUMPLIDA!', d.nombre + ' · +' + pr + ' € · +' + lk + ' seguidores', 'bien');
    if (M.audio) M.audio.jingle(true);
    Ms.cooldown = 'm:' + d.id; cleanup(); if (M.game) M.game.save();
  }
  Ms.fail = function (why) {
    var A = Ms.active; if (!A) return;
    if (M.hud) M.hud.big('MISIÓN FALLIDA', why + '. Vuelve al círculo para repetirla.', 'mal');
    if (M.audio) M.audio.jingle(false);
    Ms.cooldown = 'm:' + A.def.id; cleanup();
  };
  Ms.abandon = function () { if (Ms.active) { Ms.cooldown = 'm:' + Ms.active.def.id; cleanup(); } };
  Ms.onImpact = function (hit) {
    var A = Ms.active; if (!A || !A.def.fragil || hit < 75) return;
    var st = cur(); if (!st || st.t === 'coche' || st.t === 'habla') return;
    A.frag += hit / 6.5; E.say(G.player.x, G.player.y, M.pick(A.def.fragil.dice));
    if (A.frag >= 100) Ms.fail(A.def.fragil.fallo);
  };
  Ms.onEnter = function (v) { var A = Ms.active; if (A && v === A.veh && A.def.alSubir) G.heat = Math.max(G.heat, A.def.alSubir); };
  Ms.onWreck = function (v) { var A = Ms.active; if (A && v === A.veh) Ms.fail('Te has cargado el coche'); };
  Ms.onJump = function (air) { var A = Ms.active, st = cur(); if (A && st && st.t === 'salto' && air >= st.min) { A.n++; E.float(G.player.x, G.player.y - 30, A.n + '/' + st.n, '#fff', true); if (A.n >= st.n) next(st.dice); } };
  Ms.onBoom = function () { var A = Ms.active, st = cur(); if (A && st && st.t === 'cohete') { A.n++; if (A.n >= st.n) next('¡Viva la traca!'); } };
  Ms.onMetro = function (name) { var A = Ms.active, st = cur(); if (A && st && st.t === 'metro') { if (st.estN === name || !st.estN) next(); else Ms.refresh(); } };
  Ms.hud = function () {
    var A = Ms.active, st = cur(); if (!A || !st) return null;
    var txt = st.txt || '', p = G.player;
    if (st.t === 'varios') txt += ' (' + (st.pts.length - A.left.length) + '/' + st.pts.length + ')';
    if (st.t === 'ruta') txt += ' (' + A.k + '/' + st.P.length + ')';
    if (st.t === 'salto' || st.t === 'cohete') txt += ' (' + A.n + '/' + st.n + ')';
    if (st.t === 'cohete' && !(G.rockets > 0)) txt = 'Busca una caja de petardos (' + A.n + '/' + st.n + ')';
    if (st.t === 'habla') txt = st.p ? 'Habla con ' + st.quien : '';
    if (st.t === 'metro' && st.estN) txt = st.txt + ' · ' + st.estN;
    if (st.t === 'ir' || st.t === 'varios' || st.t === 'ruta' || st.t === 'salto') {
      if (st.pie && p.veh) txt = 'Bájate: esto se hace a pie';
      else if (st.conVeh && p.veh !== A.veh) txt = 'Vuelve al deportivo';
      else if ((A.def.enCoche || st.enCoche) && !p.veh && !st.pie) txt = 'Vuelve al coche';
    }
    return { nombre: A.def.nombre, txt: txt, t: A.t, frag: A.def.fragil ? A.frag : null, fragN: A.def.fragil ? A.def.fragil.nombre : '' };
  };
  Ms.update = function (dt) {
    var p = G.player, A = Ms.active, i, sp = p.veh ? Math.abs(p.veh.speed) : 0;
    if (Ms.waypoint && Math.hypot(Ms.waypoint.x - p.x, Ms.waypoint.y - p.y) < 80) { Ms.waypoint = null; Ms.refresh(); if (M.audio) M.audio.pick(); }
    // ofertas al entrar en un círculo
    var pts = Ms.puntos(), inCd = false;
    for (i = 0; i < pts.length; i++) {
      var q = pts[i]; if (Math.abs(q.x - p.x) > 160 || Math.abs(q.y - p.y) > 160) continue;
      var d = Math.hypot(q.x - p.x, q.y - p.y); if (d > q.r + (p.veh ? 10 : 0)) continue;
      if (Ms.cooldown === q.id) { inCd = true; continue; }
      if (q.tipo === 'mision' && (A || G.wanted > 0)) continue;
      if (q.pie && p.veh) continue; if (q.coche && !p.veh) continue;
      if (sp > 80 || (p.veh && (p.veh.z || 0) > 0)) continue;
      if (q.tipo === 'metro' && A && cur() && cur().t !== 'metro' && A.def.enCoche) continue;
      if (M.game) { Ms.cooldown = q.id; M.game.offer(q); return; }
    }
    if (Ms.cooldown && !inCd) { var cd = null; for (i = 0; i < pts.length; i++) if (pts[i].id === Ms.cooldown) cd = pts[i]; if (!cd || Math.hypot(cd.x - p.x, cd.y - p.y) > cd.r + 50) Ms.cooldown = null; }
    if (!A) return;
    var st = cur();
    if (A.t !== null && st.t !== 'coche' && st.t !== 'habla') { var was = A.t; A.t -= dt; if (A.t < 10 && Math.floor(was) !== Math.floor(A.t) && M.audio) M.audio.tick(); if (A.t <= 0) { Ms.fail('Se acabó el tiempo'); return; } }
    var enC = A.def.enCoche || st.enCoche, okMode = (!st.pie || !p.veh) && (!st.conVeh || p.veh === A.veh) && (!enC || st.pie || !!p.veh);
    var at = st.p ? Math.hypot(st.p.x - p.x, st.p.y - p.y) < st.p.r + (p.veh ? 14 : 0) : true;
    if (st.t === 'coche') { if (p.veh && !p.veh.wreck && (st.moto || A.def.moto || p.veh.vt.forma !== 'moto')) next(); else if (p.veh && !A.warn) { A.warn = 1; E.say(p.x, p.y, '¡En moto no cabemos todos!'); } }
    else if (st.t === 'subir') { if (p.veh === A.veh) next('¡Arranca, arranca!'); else if (G.time % 0.5 < dt) Ms.refresh(); }
    else if (st.t === 'ir') { if (okMode && at) next(st.dice); }
    else if (st.t === 'trae') {
      if (at && p.veh && sp < 90) {
        var okF = st.formas.indexOf(p.veh.type) >= 0 || st.formas.indexOf(p.veh.vt.forma) >= 0;
        if (okF && p.veh.hp >= st.hpMin) next(st.dice);
        else if (!A.warnT || G.time - A.warnT > 4) { A.warnT = G.time; E.say(p.x, p.y, okF ? 'Así no: tiene golpes. Pásate por un taller.' : 'Eso no es lo que te he pedido.', 2.6); }
      }
    }
    else if (st.t === 'habla') { if (at && !A.dlg && sp < 90 && M.game) { A.dlg = true; M.game.dialogo(A.def, st, elegir); } }
    else if (st.t === 'juego') { if (at && !A.dlg && !p.veh && M.game) { A.dlg = true; M.game.minijuego(st.k, { rival: st.rival, lugar: A.def.nombre, dificultad: st.dificultad || 1 }, function (r) { if (!Ms.active) return; if (r.gana) next('¡Toma ya!'); else Ms.fail(r.abandono ? 'Has dejado el partido a medias' : 'Has perdido el partido'); }); } }
    else if (st.t === 'varios') {
      for (i = A.left.length - 1; i >= 0; i--) {
        var w = A.left[i];
        if (okMode && Math.hypot(w.p.x - p.x, w.p.y - p.y) < w.p.r + (p.veh ? 14 : 0)) {
          A.left.splice(i, 1); E.float(p.x, p.y - 20, w.n, '#fff', true);
          if (st.dice) { E.say(p.x, p.y, st.dice[(st.pts.length - A.left.length - 1) % st.dice.length], 2.2); }
          if (st.foto && M.hud) M.hud.snap();
          if (A.left.length) { if (M.audio) M.audio.pick(); Ms.refresh(); } else { next(); return; }
        }
      }
    }
    else if (st.t === 'ruta') { var c = st.P[A.k]; if (okMode && Math.hypot(c.x - p.x, c.y - p.y) < c.r) { A.k++; if (A.k >= st.P.length) next('¡Hecho!'); else { if (M.audio) M.audio.pick(); Ms.refresh(); } } }
    else if (st.t === 'huir') { A.huirT += dt; if (A.huirT > 2.5 && G.wanted === 0) next('¡Ni rastro de ellos!'); }
  };
})();
