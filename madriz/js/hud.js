'use strict';
/* HUD en DOM: marcadores, misión, minimapa, mapa grande, hojas y avisos */
(function () {
  var T = M.T, G = M.G, map = M.map, TL = M.TILE;
  var H = M.hud = {}, $ = function (id) { return document.getElementById(id); }, el = {}, last = {}, mapImg, miniG, miniN = 0, flashT = 0, bigT = 0, placaT = 0;
  function set(k, node, v) { if (last[k] !== v) { last[k] = v; node.textContent = v; } }
  function fmt(n) { return n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.', ',') + ' mil' : String(Math.round(n)); }
  H.init = function () {
    ['hud', 'cMoney', 'cLikes', 'sirens', 'mision', 'misNom', 'misTxt', 'misTime', 'misFrag', 'misFragB', 'misFragN', 'placa', 'placaB', 'placaS', 'flash', 'hint', 'bAct', 'actL', 'actS', 'miniCv', 'sheet', 'shIcon', 'shNom', 'shQuien', 'shTxt', 'shPremio', 'big', 'bigT', 'bigS', 'mapa', 'mapCv', 'pausa', 'portada', 'snap', 'bust'].forEach(function (k) { el[k] = $(k); });
    var c = document.createElement('canvas'); c.width = map.GW; c.height = map.GH; var g = c.getContext('2d'), col = [];
    col[TL.B] = '#cf9a78'; col[TL.R] = '#5a5f6a'; col[TL.S] = '#d6cfc1'; col[TL.P] = '#efe4cb'; col[TL.G] = '#8fbf6a'; col[TL.W] = '#63b0d6'; col[TL.D] = '#e2d2a6'; col[TL.L] = '#b9a98c'; col[TL.X] = '#3a6a35';
    for (var y = 0; y < map.GH; y++) for (var x = 0; x < map.GW; x++) { g.fillStyle = col[map.tiles[y * map.GW + x]]; g.fillRect(x, y, 1, 1); }
    mapImg = c; miniG = el.miniCv.getContext('2d');
  };
  H.flash = function (t) { el.flash.textContent = t; el.flash.classList.remove('on'); void el.flash.offsetWidth; el.flash.classList.add('on'); flashT = 2; };
  H.big = function (t, s, kind) { el.bigT.textContent = t; el.bigS.textContent = s; el.big.className = 'big ' + kind; el.big.hidden = false; void el.big.offsetWidth; el.big.classList.add('on'); bigT = 3.6; };
  H.placa = function (t, s) { el.placaB.textContent = t; el.placaS.textContent = s || ''; el.placa.classList.add('on'); placaT = 2.8; };
  H.snap = function () { el.snap.classList.remove('on'); void el.snap.offsetWidth; el.snap.classList.add('on'); };
  H.hint = function (t) { if (last.hint === t) return; last.hint = t; el.hint.textContent = t || ''; el.hint.classList.toggle('on', !!t); };
  H.sheet = function (d) {
    el.shIcon.textContent = d.icon; el.shIcon.style.background = d.col; el.shNom.textContent = d.nombre; el.shQuien.textContent = d.quien; el.shTxt.textContent = d.intro;
    el.shPremio.textContent = '+' + d.premio + ' €  ·  +' + d.likes + ' seguidores' + (M.mis.done[d.id] ? '  ·  ya superada' : '');
    el.sheet.hidden = false;
  };
  H.show = function (id, on) { el[id].hidden = !on; };

  function drawMini() {
    var p = G.player, c = el.miniCv, s = c.width, span = 50, k = s / span, tx = p.x / T, ty = p.y / T, i;
    miniG.imageSmoothingEnabled = false; miniG.fillStyle = '#3a6a35'; miniG.fillRect(0, 0, s, s);
    miniG.drawImage(mapImg, tx - span / 2, ty - span / 2, span, span, 0, 0, s, s);
    function P(wx, wy) { return { x: (wx / T - tx + span / 2) * k, y: (wy / T - ty + span / 2) * k }; }
    if (G.gps && G.gps.length > 1) { miniG.strokeStyle = '#d6287a'; miniG.lineWidth = k * 1.3; miniG.lineJoin = 'round'; miniG.beginPath(); for (i = 0; i < G.gps.length; i++) { var q = P(G.gps[i].x, G.gps[i].y); if (i) miniG.lineTo(q.x, q.y); else miniG.moveTo(q.x, q.y); } miniG.stroke(); }
    for (i = 0; i < G.markers.length; i++) {
      var m = G.markers[i], a = P(m.x, m.y), pad = 7 * s / 100; a.x = M.clamp(a.x, pad, s - pad); a.y = M.clamp(a.y, pad, s - pad);
      miniG.fillStyle = '#fff'; miniG.beginPath(); miniG.arc(a.x, a.y, s * 0.058, 0, 7); miniG.fill(); miniG.fillStyle = m.col; miniG.beginPath(); miniG.arc(a.x, a.y, s * 0.042, 0, 7); miniG.fill();
    }
    for (i = 0; i < G.vehicles.length; i++) { var v = G.vehicles[i]; if (v.ai !== 'police') continue; var b = P(v.x, v.y); miniG.fillStyle = ((G.time * 5) | 0) % 2 ? '#ff3b30' : '#3b82ff'; miniG.beginPath(); miniG.arc(M.clamp(b.x, 4, s - 4), M.clamp(b.y, 4, s - 4), s * 0.04, 0, 7); miniG.fill(); }
    miniG.save(); miniG.translate(s / 2, s / 2); miniG.rotate(p.a); miniG.fillStyle = '#14162b'; miniG.beginPath(); miniG.moveTo(s * 0.09, 0); miniG.lineTo(-s * 0.06, -s * 0.06); miniG.lineTo(-s * 0.03, 0); miniG.lineTo(-s * 0.06, s * 0.06); miniG.fill();
    miniG.fillStyle = '#ffd60a'; miniG.beginPath(); miniG.moveTo(s * 0.065, 0); miniG.lineTo(-s * 0.04, -s * 0.04); miniG.lineTo(-s * 0.018, 0); miniG.lineTo(-s * 0.04, s * 0.04); miniG.fill(); miniG.restore();
  }
  var MAPL = [['Sol', 102, 148], ['Plaza Mayor', 86, 158], ['Palacio Real', 58, 145], ['Debod', 58, 110], ['Gran Vía', 108, 131], ['Cibeles', 139, 144], ['Pta. Alcalá', 180, 144], ['El Retiro', 186, 178], ['El Prado', 159, 175], ['Atocha', 164, 211], ['El Rastro', 100, 193], ['Malasaña', 94, 111], ['Chueca', 126, 121], ['Lavapiés', 125, 184], ['El Estadio', 166, 50], ['Cuatro Torres', 122, 21], ['Pza. Castilla', 150, 29], ['Las Ventas', 222, 131], ['Casa de Campo', 20, 110], ['Matadero', 132, 212], ['AZCA', 138, 50], ['M-30', 210, 239], ['Salamanca', 190, 98], ['Chamberí', 110, 86], ['La Latina', 76, 180], ['El Pirulí', 221, 172]];
  H.mapScale = 1;
  H.drawMap = function () {
    var c = el.mapCv, dpr = Math.min(window.devicePixelRatio || 1, 2), box = el.mapa.getBoundingClientRect(), s = Math.min((box.width - 20) / map.GW, (box.height - 150) / map.GH), g = c.getContext('2d'), i, p = G.player;
    H.mapScale = s; c.style.width = map.GW * s + 'px'; c.style.height = map.GH * s + 'px'; c.width = Math.round(map.GW * s * dpr); c.height = Math.round(map.GH * s * dpr);
    g.setTransform(dpr * s, 0, 0, dpr * s, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(mapImg, 0, 0);
    if (G.gps && G.gps.length > 1) { g.strokeStyle = '#d6287a'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.beginPath(); for (i = 0; i < G.gps.length; i++) { if (i) g.lineTo(G.gps[i].x / T, G.gps[i].y / T); else g.moveTo(G.gps[i].x / T, G.gps[i].y / T); } g.stroke(); }
    g.font = '700 ' + (9.5 / s) + 'px Rubik, system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 2.6 / s; g.strokeStyle = 'rgba(255,253,246,.9)'; g.fillStyle = '#14162b';
    MAPL.forEach(function (l) { g.strokeText(l[0], l[1], l[2]); g.fillText(l[0], l[1], l[2]); });
    G.markers.forEach(function (m) {
      var x = m.x / T, y = m.y / T, r = 9 / s;
      g.fillStyle = m.col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.76, 0, 7); g.fill();
      g.font = (r * 1.05) + 'px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#14162b'; g.fillText(m.icon, x, y + r * 0.08); g.textBaseline = 'alphabetic';
    });
    g.save(); g.translate(p.x / T, p.y / T); g.rotate(p.a); var a = 7 / s; g.fillStyle = '#14162b'; g.beginPath(); g.moveTo(a * 1.5, 0); g.lineTo(-a, -a); g.lineTo(-a * 0.5, 0); g.lineTo(-a, a); g.fill(); g.fillStyle = '#ffd60a'; g.beginPath(); g.moveTo(a * 1.05, 0); g.lineTo(-a * 0.62, -a * 0.62); g.lineTo(-a * 0.3, 0); g.lineTo(-a * 0.62, a * 0.62); g.fill(); g.restore();
  };
  H.update = function (dt, state) {
    var p = G.player, v = p.veh, i;
    set('money', el.cMoney, fmt(G.money) + ' €'); set('likes', el.cLikes, fmt(G.likes));
    var sk = G.wanted + (G.wanted > 0 && !G.seen ? 'e' : '') + (G.bustT > 0.2 ? 'b' : '');
    if (last.sirens !== sk) { last.sirens = sk; el.sirens.className = 'sirens n' + G.wanted + (G.wanted > 0 && !G.seen ? ' esc' : ''); el.sirens.setAttribute('aria-label', G.wanted ? 'Nivel de búsqueda ' + G.wanted + ' de 4' : 'Nadie te busca'); el.bust.hidden = !(G.bustT > 0.2); }
    // botón de acción
    var lab = '', sub = '';
    if (state === 'play') {
      if (v) { if (Math.abs(v.speed) < 70) { lab = 'BAJAR'; sub = v.vt.nombre; } else { lab = 'PITAR'; sub = ''; } }
      else if (G.hint && G.hint.veh) { lab = 'SUBIR'; sub = G.hint.veh.vt.nombre; }
    }
    if (last.act !== lab + sub) { last.act = lab + sub; el.actL.textContent = lab; el.actS.textContent = sub; el.bAct.hidden = !lab; el.bAct.className = 'act ' + (lab === 'PITAR' ? 'pitar' : lab === 'BAJAR' ? 'bajar' : 'subir'); }
    // misión
    var mh = M.mis.hud();
    if (mh) {
      if (last.misOn !== 1) { last.misOn = 1; el.mision.hidden = false; }
      set('misNom', el.misNom, mh.nombre); set('misTxt', el.misTxt, mh.txt);
      var tt = mh.t === null ? '' : Math.floor(Math.max(0, mh.t) / 60) + ':' + ('0' + Math.floor(Math.max(0, mh.t) % 60)).slice(-2);
      set('misTime', el.misTime, tt); var urg = mh.t !== null && mh.t < 10; if (last.urg !== urg) { last.urg = urg; el.misTime.classList.toggle('urg', urg); }
      var fr = mh.frag === null ? -1 : Math.round(mh.frag);
      if (last.frag !== fr) { last.frag = fr; el.misFrag.hidden = fr < 0; el.misFragB.style.width = Math.min(100, Math.max(0, fr)) + '%'; el.misFragN.textContent = mh.fragN; }
    } else if (last.misOn !== 0) { last.misOn = 0; el.mision.hidden = true; }
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) el.flash.classList.remove('on'); }
    if (bigT > 0) { bigT -= dt; if (bigT <= 0) { el.big.classList.remove('on'); el.big.hidden = true; } }
    if (placaT > 0) { placaT -= dt; if (placaT <= 0) el.placa.classList.remove('on'); }
    if ((miniN++ % 4) === 0 && state !== 'title') drawMini();
  };
})();
