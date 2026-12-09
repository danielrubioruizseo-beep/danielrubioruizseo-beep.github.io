'use strict';
/* HUD en DOM: marcadores, misión, minimapa, mapa grande, menús y avisos */
(function () {
  var T = M.T, G = M.G, map = M.map, TL = M.TILE;
  var H = M.hud = {}, $ = function (id) { return document.getElementById(id); }, el = {}, last = {}, mapImg, miniG, miniN = 0, flashT = 0, bigT = 0, placaT = 0, menuCb = null;
  function set(k, node, v) { if (last[k] !== v) { last[k] = v; node.textContent = v; } }
  function fmt(n) { return n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.', ',') + ' mil' : String(Math.round(n)); }
  H.init = function () {
    ['hud', 'cMoney', 'cLikes', 'sirens', 'mision', 'misNom', 'misTxt', 'misTime', 'misFrag', 'misFragB', 'misFragN', 'placa', 'placaB', 'placaS', 'flash', 'hint', 'bAct', 'actL', 'actS', 'bFire', 'fireL', 'fireS', 'bArma', 'bCam', 'bGuia', 'pulL', 'pulR', 'vida', 'vidaB', 'miniCv', 'sheet', 'shIcon', 'shNom', 'shQuien', 'shTxt', 'shPremio', 'shOps', 'big', 'bigT', 'bigS', 'mapa', 'mapCv', 'pausa', 'portada', 'snap', 'bust', 'carga', 'cargaT'].forEach(function (k) { el[k] = $(k); });
    miniG = el.miniCv.getContext('2d');
  };
  var MS = 2;   // casillas por píxel de la imagen del mapa
  (M.onMap = M.onMap || []).push(function () { map = M.map; MS = Math.max(2, Math.ceil(Math.max(map.GW, map.GH) / 1400)); mapImg = map.miniCanvas(MS); });
  H.cargando = function (on, txt) { el.carga.hidden = !on; if (txt) el.cargaT.textContent = txt; };
  H.flash = function (t) { el.flash.textContent = t; el.flash.classList.remove('on'); void el.flash.offsetWidth; el.flash.classList.add('on'); flashT = 2; };
  H.big = function (t, s, kind) { el.bigT.textContent = t; el.bigS.textContent = s; el.big.className = 'big ' + kind; el.big.hidden = false; void el.big.offsetWidth; el.big.classList.add('on'); bigT = 3.6; };
  H.placa = function (t, s) { el.placaB.textContent = t; el.placaS.textContent = s || ''; el.placa.classList.add('on'); placaT = 2.8; };
  H.snap = function () { el.snap.classList.remove('on'); void el.snap.offsetWidth; el.snap.classList.add('on'); };
  H.hint = function (t) { if (last.hint === t) return; last.hint = t; el.hint.textContent = t || ''; el.hint.classList.toggle('on', !!t); };
  /* Menú genérico: oferta de misión, diálogo con decisiones, metro, taller y deporte */
  H.menu = function (cfg, cb) {
    el.shIcon.textContent = cfg.icon || ''; el.shIcon.style.background = cfg.col || 'var(--albero)'; el.shNom.textContent = cfg.titulo; el.shQuien.textContent = cfg.quien || '';
    el.shTxt.textContent = cfg.txt || ''; el.shTxt.hidden = !cfg.txt; el.shPremio.textContent = cfg.pie || ''; el.shPremio.hidden = !cfg.pie;
    el.shOps.textContent = ''; el.shOps.className = 'botones' + (cfg.lista ? ' lista' : cfg.col2 ? '' : ' col');
    menuCb = cb;
    cfg.ops.forEach(function (o, i) {
      var b = document.createElement('button'); b.className = 'btn' + (o.sec ? ' sec' : '') + (o.rojo ? ' rojo' : ''); b.disabled = !!o.dis; b.id = 'shOp' + i;
      if (o.dot) { var d = document.createElement('i'); d.style.background = o.dot; b.appendChild(d); }
      var sp = document.createElement('span'); sp.textContent = o.txt; b.appendChild(sp);
      if (o.sub) { var sm = document.createElement('small'); sm.textContent = o.sub; b.appendChild(sm); }
      b.addEventListener('click', function (e) { e.preventDefault(); var f = menuCb; menuCb = null; if (f) f(i, o); });
      el.shOps.appendChild(b);
    });
    el.sheet.hidden = false; el.shOps.scrollTop = 0;
  };
  H.show = function (id, on) { el[id].hidden = !on; };

  function drawMini() {
    var p = G.player, c = el.miniCv, s = c.width, span = 2300, k = s / span, u = MS * T, i, q, e;
    miniG.imageSmoothingEnabled = true; miniG.fillStyle = '#7ac454'; miniG.fillRect(0, 0, s, s);
    miniG.drawImage(mapImg, (p.x - span / 2) / u + map.OX / MS, (p.y - span / 2) / u + map.OY / MS, span / u, span / u, 0, 0, s, s);
    function P(wx, wy) { return { x: (wx - p.x + span / 2) * k, y: (wy - p.y + span / 2) * k }; }
    // calles cercanas, con su trazado real
    var es = map.edgesNear(p.x, p.y, span * 0.55), ox = span / 2 - p.x, oy = span / 2 - p.y;
    miniG.lineCap = 'round'; miniG.lineJoin = 'round';
    for (var pass = 0; pass < 3; pass++) {
      miniG.strokeStyle = pass === 2 ? '#f1e6c8' : '#545870'; miniG.lineWidth = Math.max(1.5, (pass === 0 ? 150 : pass === 1 ? 74 : 40) * k); miniG.beginPath();
      for (i = 0; i < es.length; i++) {
        e = es[i]; if ((pass === 2) !== e.peat || (!e.peat && (pass === 0) !== (e.w > 50))) continue;
        miniG.moveTo((e.pts[0].x + ox) * k, (e.pts[0].y + oy) * k); for (q = 1; q < e.pts.length; q++) miniG.lineTo((e.pts[q].x + ox) * k, (e.pts[q].y + oy) * k);
      }
      miniG.stroke();
    }
    if (G.gps && G.gps.length > 1) { miniG.strokeStyle = '#d6287a'; miniG.lineWidth = Math.max(3, 60 * k); miniG.beginPath(); for (i = 0; i < G.gps.length; i++) { var g1 = P(G.gps[i].x, G.gps[i].y); if (i) miniG.lineTo(g1.x, g1.y); else miniG.moveTo(g1.x, g1.y); } miniG.stroke(); }
    for (i = 0; i < G.markers.length; i++) {
      var m = G.markers[i], a = P(m.x, m.y), pad = 7 * s / 100, inside = a.x > 0 && a.y > 0 && a.x < s && a.y < s;
      if (!inside && !m.arrow) continue;
      a.x = M.clamp(a.x, pad, s - pad); a.y = M.clamp(a.y, pad, s - pad);
      var rr = m.svc ? 0.036 : 0.058;
      miniG.fillStyle = '#fff'; miniG.beginPath(); miniG.arc(a.x, a.y, s * rr, 0, 7); miniG.fill(); miniG.fillStyle = m.col; miniG.beginPath(); miniG.arc(a.x, a.y, s * rr * 0.72, 0, 7); miniG.fill();
    }
    for (i = 0; i < G.vehicles.length; i++) { var v = G.vehicles[i]; if (v.ai !== 'police') continue; var b = P(v.x, v.y); miniG.fillStyle = ((G.time * 5) | 0) % 2 ? '#ff3b30' : '#3b82ff'; miniG.beginPath(); miniG.arc(M.clamp(b.x, 4, s - 4), M.clamp(b.y, 4, s - 4), s * 0.04, 0, 7); miniG.fill(); }
    miniG.save(); miniG.translate(s / 2, s / 2); miniG.rotate(p.a); miniG.fillStyle = '#14162b'; miniG.beginPath(); miniG.moveTo(s * 0.09, 0); miniG.lineTo(-s * 0.06, -s * 0.06); miniG.lineTo(-s * 0.03, 0); miniG.lineTo(-s * 0.06, s * 0.06); miniG.fill();
    miniG.fillStyle = '#ffd60a'; miniG.beginPath(); miniG.moveTo(s * 0.065, 0); miniG.lineTo(-s * 0.04, -s * 0.04); miniG.lineTo(-s * 0.018, 0); miniG.lineTo(-s * 0.04, s * 0.04); miniG.fill(); miniG.restore();
  }
  /* Mapa grande: toda la ciudad, o ampliado alrededor del jugador */
  var view = { s: 1, x0: 0, y0: 0 };
  H.mapZoom = false;
  H.mapToWorld = function (px, py) { return { x: px / view.s + view.x0, y: py / view.s + view.y0 }; };
  H.drawMap = function () {
    var c = el.mapCv, dpr = Math.min(window.devicePixelRatio || 1, 2), box = el.mapa.getBoundingClientRect(), g = c.getContext('2d'), i, p = G.player, u = MS * T;
    var bw = map.bb.x1 - map.bb.x0, bh = map.bb.y1 - map.bb.y0, land = box.width > box.height * 1.2 && box.height < 540, aw = box.width - (land ? 270 : 20), ah = box.height - (land ? 44 : 150), s = Math.min(aw / bw, ah / bh), cw = bw * s, ch = bh * s, x0 = map.bb.x0, y0 = map.bb.y0;
    if (H.mapZoom) { s *= 3.2; x0 = M.clamp(p.x - cw / s / 2, map.bb.x0, map.bb.x1 - cw / s); y0 = M.clamp(p.y - ch / s / 2, map.bb.y0, map.bb.y1 - ch / s); }
    view.s = s; view.x0 = x0; view.y0 = y0;
    c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = true;
    g.drawImage(mapImg, x0 / u + map.OX / MS, y0 / u + map.OY / MS, cw / s / u, ch / s / u, 0, 0, cw, ch);
    function X(wx) { return (wx - x0) * s; } function Y(wy) { return (wy - y0) * s; }
    if (G.gps && G.gps.length > 1) { g.strokeStyle = '#d6287a'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); for (i = 0; i < G.gps.length; i++) { if (i) g.lineTo(X(G.gps[i].x), Y(G.gps[i].y)); else g.moveTo(X(G.gps[i].x), Y(G.gps[i].y)); } g.stroke(); }
    g.textAlign = 'center'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,253,246,.92)'; g.fillStyle = '#14162b';
    var puestos = [];
    (map.etiquetas || []).forEach(function (l) {
      var x = X(l.x), y = Y(l.y) - (l.k ? 9 : 0); if (x < 0 || y < 12 || x > cw || y > ch - 6) return;
      g.font = (l.k ? '800 10px' : '600 10px') + ' Rubik, system-ui, sans-serif'; var hw = g.measureText(l.n).width / 2 + 4; if (hw * 2 > cw * 0.6) return; x = M.clamp(x, hw, cw - hw);
      for (i = 0; i < puestos.length; i++) if (Math.abs(puestos[i].x - x) < puestos[i].hw + hw && Math.abs(puestos[i].y - y) < 13) return;
      puestos.push({ x: x, y: y, hw: hw }); g.strokeText(l.n, x, y); g.fillText(l.n, x, y);
    });
    G.markers.forEach(function (m) {
      var x = X(m.x), y = Y(m.y), r = m.svc ? 4.2 : 7.5; if (x < -10 || y < -10 || x > cw + 10 || y > ch + 10) return;
      g.fillStyle = m.col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.74, 0, 7); g.fill();
      if (m.svc) { if (m.tipo === 'metro') { g.fillStyle = m.col; g.beginPath(); g.arc(x, y, r * 0.42, 0, 7); g.fill(); } return; }
      g.font = (r * 1.05) + 'px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#14162b'; g.fillText(m.icon, x, y + r * 0.08); g.textBaseline = 'alphabetic';
    });
    g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.a); var a = 7; g.fillStyle = '#14162b'; g.beginPath(); g.moveTo(a * 1.5, 0); g.lineTo(-a, -a); g.lineTo(-a * 0.5, 0); g.lineTo(-a, a); g.fill(); g.fillStyle = '#ffd60a'; g.beginPath(); g.moveTo(a * 1.05, 0); g.lineTo(-a * 0.62, -a * 0.62); g.lineTo(-a * 0.3, 0); g.lineTo(-a * 0.62, a * 0.62); g.fill(); g.restore();
  };
  H.update = function (dt, state) {
    var p = G.player, v = p.veh;
    set('money', el.cMoney, fmt(G.money) + ' €'); set('likes', el.cLikes, fmt(G.likes));
    var sk = G.wanted + (G.wanted > 0 && !G.seen ? 'e' : '') + (G.bustT > 0.2 ? 'b' : '');
    if (last.sirens !== sk) { last.sirens = sk; el.sirens.className = 'sirens n' + G.wanted + (G.wanted > 0 && !G.seen ? ' esc' : ''); el.sirens.setAttribute('aria-label', G.wanted ? 'Nivel de búsqueda ' + G.wanted + ' de 4' : 'Nadie te busca'); el.bust.hidden = !(G.bustT > 0.2); }
    var hp = v ? Math.round(v.hp / 5) * 5 : -1;
    if (last.hp !== hp) { last.hp = hp; el.vida.hidden = hp < 0; el.vidaB.style.width = Math.max(0, hp) + '%'; el.vida.classList.toggle('mal', hp < 35); }
    // botones del pulgar
    var lab = '', sub = '', play = state === 'play';
    if (play) {
      if (v) { if (Math.abs(v.speed) < 70) { lab = 'BAJAR'; sub = v.vt.nombre; } else { lab = 'PITAR'; sub = ''; } }
      else if (G.hint && G.hint.veh) { lab = 'SUBIR'; sub = G.hint.veh.vt.nombre; }
    }
    if (last.act !== lab + sub) { last.act = lab + sub; el.actL.textContent = lab; el.actS.textContent = sub; el.bAct.hidden = !lab; el.bAct.className = 'act ' + (lab === 'PITAR' ? 'pitar' : lab === 'BAJAR' ? 'bajar' : 'subir'); }
    var fx = play ? M.X.hud() : null, rk = fx ? fx.lab + fx.sub + (fx.multi ? '+' : '') : '';
    if (last.rk !== rk) { last.rk = rk; el.bFire.hidden = !fx; el.bArma.hidden = !(fx && fx.multi); if (fx) { el.fireL.textContent = fx.lab; el.fireS.textContent = fx.sub; } }
    var cam = play && v && M.V3 && M.V3.ok ? (G.view3d ? 'VISTA AÉREA' : 'VISTA 3D') : '';
    if (last.cam !== cam) { last.cam = cam; el.bCam.hidden = !cam; el.bCam.textContent = cam; }
    var pk = play && v && G.pulg ? 'v' + (G.pul || 0) : '';
    if (last.pk !== pk) { last.pk = pk; el.pulL.hidden = el.pulR.hidden = !pk; el.pulL.classList.toggle('on', pk === 'v-1' || pk === 'v2'); el.pulR.classList.toggle('on', pk === 'v1' || pk === 'v2'); el.pulL.classList.toggle('freno', pk === 'v2'); el.pulR.classList.toggle('freno', pk === 'v2'); }
    var gu = play && v && !G.dedo && !G.pulg ? (G.guiado ? 'IR POR LIBRE' : 'IR GUIADO') : '';
    if (last.gu !== gu) { last.gu = gu; el.bGuia.hidden = !gu; el.bGuia.textContent = gu; }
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
