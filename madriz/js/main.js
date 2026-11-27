'use strict';
/* Arranque, bucle principal, guardado y enlaces de interfaz */
(function () {
  var T = M.T, G = M.G, E = M.E, R = M.R, map = M.map, I = M.input, H = M.hud, Ms = M.mis, Au = M.audio;
  var Game = M.game = { state: 'title' }, last = 0, KEY = 'madriz-gamberro-v1', opts = { sound: true, left: false, low: false }, tut = {}, slowT = 0, zoneK = '', gpsT = 0, saveT = 0, pending = null, fpsAcc = 0, fpsN = 0, ZERO = { m: 0, ang: 0, hb: false };
  var $ = function (id) { return document.getElementById(id); };
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { G.money = s.money || 0; G.likes = s.likes || 0; Ms.done = s.done || {}; G.stats = s.stats || {}; tut = s.tut || {}; if (s.opts) for (var k in s.opts) opts[k] = s.opts[k]; } } catch (e) { }
  }
  Game.save = function () { try { localStorage.setItem(KEY, JSON.stringify({ money: G.money, likes: G.likes, done: Ms.done, stats: G.stats, tut: tut, opts: opts })); } catch (e) { } };
  function applyOpts() {
    Au.setOn(opts.sound); $('game').classList.toggle('zurdo', !!opts.left); G.lowFx = !!opts.low;
    $('oSound').textContent = 'Sonido: ' + (opts.sound ? 'sí' : 'no'); $('oHand').textContent = 'Botón de acción: ' + (opts.left ? 'izquierda' : 'derecha'); $('oGfx').textContent = 'Gráficos: ' + (opts.low ? 'ligeros' : 'completos');
    $('oSound').setAttribute('aria-pressed', opts.sound); $('oHand').setAttribute('aria-pressed', !!opts.left); $('oGfx').setAttribute('aria-pressed', !!opts.low);
  }
  function spawnPlayer() {
    E.resetWorld();
    var p = G.player = { x: 98.6 * T, y: 150.8 * T, a: 0.4, vx: 0, vy: 0, veh: null, walk: 0, look: { skin: '#e0ac69', cloth: '#e23b3b', hair: '#2b1d14', hat: 'parpusa' }, auto: null, rev: false };
    G.cam.x = p.x; G.cam.y = p.y; G.cam.zoom = 1.5; G.heat = 0; G.wanted = 0; G.bustT = 0;
    var m = E.mkVeh('moto', 97.2 * T, 152.2 * T, -0.5, '#e23b3b'); m.ai = 'parked'; m.keep = true;
    var c = E.mkVeh('compacto', 99.6 * T, 149.9 * T, 0, '#f4b400'); c.ai = 'parked'; c.keep = true;
    Ms.active = null; Ms.waypoint = null; Ms.refresh();
  }
  function setState(s) {
    Game.state = s; I.reset();
    H.show('pausa', s === 'pause'); H.show('mapa', s === 'map'); H.show('sheet', s === 'sheet'); H.show('portada', s === 'title');
    $('hud').classList.toggle('off', s === 'title');
    if (s === 'map') H.drawMap();
  }
  Game.offer = function (def) { pending = def; H.sheet(def); setState('sheet'); };
  function doAction() {
    var p = G.player;
    if (p.veh) { if (Math.abs(p.veh.speed) < 70) E.exitVeh(); else E.honk(); }
    else if (G.hint && G.hint.veh) p.auto = { veh: G.hint.veh };
  }
  function handleTaps() {
    var p = G.player;
    while (I.taps.length) {
      var t = I.taps.shift();
      if (p.veh) { E.honk(); continue; }
      var w = R.toWorld(t.x, t.y), v = E.nearestVeh(w.x, w.y, 20);
      if (v) p.auto = { veh: v }; else p.auto = { x: w.x, y: w.y };
    }
    if (I.actionQ) { I.actionQ = false; doAction(); }
    if (I.honkQ) { I.honkQ = false; E.honk(); }
  }
  function hints() {
    var p = G.player, kb = !I.touchUsed && (I.keys.KeyW !== undefined || I.keys.ArrowUp !== undefined || Object.keys(I.keys).length > 0), t = null;
    if (Ms.active) t = null;
    else if (!tut.moved) { t = kb ? 'Muévete con WASD o las flechas' : 'Arrastra el dedo por la pantalla para andar'; if (Math.hypot(p.x - 98.6 * T, p.y - 150.8 * T) > 60) tut.moved = 1; }
    else if (!tut.car) { t = kb ? 'Acércate a un coche y pulsa E para subir' : 'Toca un coche o una moto para subirte'; if (p.veh) { tut.car = 1; tut.carT = G.time; } }
    else if (!tut.drove) { t = kb ? 'Apunta con las flechas: el coche gira solo. Suelta para frenar' : 'Arrastra hacia donde quieras ir. Suelta para frenar'; if (p.veh && Math.abs(p.veh.speed) > 150) { tut.drove = 1; tut.droveT = G.time; } }
    else if (!tut.hb) { t = kb ? 'Mayús = freno de mano · H = pitar' : 'Un segundo dedo = freno de mano · un toque = pitar'; if (G.time - (tut.droveT || 0) > 7) { tut.hb = 1; tut.hbT = G.time; Game.save(); } }
    else if (!tut.mis) { t = 'Entra en un círculo de color para empezar una misión'; if (G.time - (tut.hbT || 0) > 9) { tut.mis = 1; Game.save(); } }
    H.hint(t);
  }
  function slow(dt) {
    var p = G.player;
    G.hint = (!p.veh) ? { veh: E.nearestVeh(p.x, p.y, 26) } : null;
    if (G.hint && !G.hint.veh) G.hint = null;
    if (p.auto && p.auto.veh) G.hint = { veh: p.auto.veh };
    slowT -= dt; if (slowT > 0) return; slowT = 0.35;
    var z = map.zoneAt(p.x, p.y), b = map.barrioAt(p.x, p.y), name = z && z.poi ? z.name : null, i;
    if (!name) for (i = 0; i < map.rounds.length; i++) { var r = map.rounds[i]; if (Math.hypot(r.x * T - p.x, r.y * T - p.y) < (r.R + 1) * T) { name = r.name; break; } }
    var k = name || b;
    if (k !== zoneK) { zoneK = k; if (Game.state === 'play') H.placa(k, name ? b : 'Madrid'); }
    var gt = Ms.gpsTarget();
    G.gps = gt && Math.hypot(gt.x - p.x, gt.y - p.y) > 170 ? map.route(p.x, p.y, gt.x, gt.y) : null;
    if (!Ms.active) Ms.refresh();
    hints();
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    var st = Game.state;
    if (st === 'play' || st === 'title') {
      var inp = st === 'play' ? I.read() : ZERO, n = dt > 0.024 ? 2 : 1;
      if (st === 'play') handleTaps();
      for (var i = 0; i < n; i++) { E.update(dt / n, inp); if (st === 'play') Ms.update(dt / n); if (Game.state !== st) break; }
      if (st === 'title') { G.cam.x = 101 * T + Math.sin(G.time * 0.12) * 120; G.cam.y = 149 * T + Math.cos(G.time * 0.1) * 70; G.cam.zoom = 1.05; }
      slow(dt);
      saveT += dt; if (saveT > 20) { saveT = 0; Game.save(); }
      fpsAcc += dt; fpsN++;
      if (fpsN >= 150) { if (!opts.low && !Game.autoLow && fpsAcc / fpsN > 0.03 && G.time > 6) { Game.autoLow = true; opts.low = true; applyOpts(); R.setQuality(true); } fpsAcc = 0; fpsN = 0; }
    }
    if (I.pauseQ) { I.pauseQ = false; if (st === 'play') setState('pause'); else if (st === 'pause' || st === 'map') setState('play'); }
    if (I.mapQ) { I.mapQ = false; if (st === 'play') setState('map'); else if (st === 'map') setState('play'); }
    R.frame(G);
    H.update(dt, Game.state);
    Au.update(G);
  }
  function on(id, fn) { $(id).addEventListener('click', function (e) { e.preventDefault(); fn(e); }); }
  Game.boot = function () {
    var cv = $('cv');
    load(); R.init(cv); R.setQuality(!!opts.low); H.init(); I.attach(cv); applyOpts();
    spawnPlayer();
    R.prewarm(G.player.x, G.player.y, 700);
    window.addEventListener('resize', function () { R.resize(); if (Game.state === 'map') H.drawMap(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { if (Game.state === 'play') setState('pause'); Au.suspend(true); Game.save(); } else Au.suspend(false); });
    on('bStart', function () { Au.start(); Au.setOn(opts.sound); G.fade = 0.6; G.cam.x = G.player.x; G.cam.y = G.player.y; setState('play'); zoneK = ''; });
    on('bPause', function () { setState('pause'); });
    on('mini', function () { setState('map'); });
    $('bAct').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (Game.state === 'play') doAction(); });
    on('pResume', function () { setState('play'); });
    on('pMap', function () { setState('map'); });
    on('oSound', function () { opts.sound = !opts.sound; applyOpts(); Game.save(); });
    on('oHand', function () { opts.left = !opts.left; applyOpts(); Game.save(); });
    on('oGfx', function () { opts.low = !opts.low; Game.autoLow = true; applyOpts(); R.setQuality(opts.low); Game.save(); });
    on('pQuit', function () { Ms.abandon(); setState('play'); });
    on('pReset', function () { var b = $('pReset'); if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Borrar partida'; G.money = 0; G.likes = 0; Ms.done = {}; G.stats = {}; tut = {}; Game.save(); spawnPlayer(); setState('play'); } else { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; } });
    on('shYes', function () { var d = pending; pending = null; setState('play'); if (d) Ms.start(d); });
    on('shNo', function () { pending = null; setState('play'); });
    on('mapClose', function () { setState('play'); });
    on('mapClear', function () { Ms.waypoint = null; Ms.refresh(); G.gps = null; H.drawMap(); });
    $('mapCv').addEventListener('click', function (e) {
      var r = e.currentTarget.getBoundingClientRect(), tx = (e.clientX - r.left) / H.mapScale, ty = (e.clientY - r.top) / H.mapScale;
      if (Ms.active) return;
      var ne = map.nearestEdge(tx * T, ty * T), ex = ne.e.h ? ne.e.a.x + ne.t * ne.e.len : ne.e.a.x, ey = ne.e.h ? ne.e.a.y : ne.e.a.y + ne.t * ne.e.len;
      Ms.waypoint = ne.d < 200 ? { x: ex, y: ey } : { x: tx * T, y: ty * T };
      Ms.refresh(); G.gps = map.route(G.player.x, G.player.y, Ms.waypoint.x, Ms.waypoint.y); H.drawMap();
    });
    setState('title');
    requestAnimationFrame(function (t) { last = t; frame(t); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Game.boot); else Game.boot();
})();
