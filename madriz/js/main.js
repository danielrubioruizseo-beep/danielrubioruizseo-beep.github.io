'use strict';
/* Arranque, bucle principal, guardado, menús y servicios (metro, taller, deporte) */
(function () {
  var T = M.T, G = M.G, E = M.E, R = M.R, map = M.map, I = M.input, H = M.hud, Ms = M.mis, Au = M.audio, V3 = M.V3;
  var Game = M.game = { state: 'title' }, last = 0, KEY = 'madriz-gamberro-v3', ciudad = 'madrid', ciu = null, cargando = false, andando = false, opts = { sound: true, left: false, low: false, ayuda: true, cam3d: false, conduc: 'pulgares', gpsAuto: false, luz: 'ciclo', full: true }, tut = {}, slowT = 0, zoneK = '', saveT = 0, fpsAcc = 0, fpsN = 0, ZERO = { m: 0, ang: 0, hb: false, sx: 0, sy: 0, touch: false }, use3d = false, tipT = 0, tipTxt = null;
  var $ = function (id) { return document.getElementById(id); }, CONDUC = ['pulgares', 'dedo', 'gestos', 'libre'], LUCES = ['ciclo', 'dia', 'noche'];
  /* En el móvil el juego es siempre apaisado. Al empezar se pide pantalla completa y se fija la orientación donde el
     navegador lo permite (Android). Donde no (iPhone, giro bloqueado, visor incrustado) y la pantalla sigue en vertical,
     todo el juego se gira 90° con CSS: hay que coger el móvil de lado sí o sí. */
  function tactil() { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); }
  function completa() {
    if (!opts.full || !tactil()) return;
    try {
      var d = document.documentElement, fija = function () { try { var o = screen.orientation, r = o && o.lock ? o.lock('landscape') : null; if (r && r.catch) r.catch(function () { }); } catch (e) { } };
      if (!document.fullscreenElement && d.requestFullscreen) { var f = d.requestFullscreen({ navigationUI: 'hide' }); if (f && f.then) f.then(fija, function () { }); } else fija();
    } catch (e) { }
  }
  function orienta() {
    var g = $('game'), w = window.innerWidth, h = window.innerHeight, gir = tactil() && h > w * 1.05, gw = gir ? h : w, gh = gir ? w : h;
    M.girado = gir; g.classList.toggle('girado', gir);
    g.style.width = gir ? h + 'px' : ''; g.style.height = gir ? w + 'px' : ''; g.style.transform = gir ? 'translateX(' + w + 'px) rotate(90deg)' : '';
    var ap = gw > gh * 1.15 && gh < 540, pista = $('hint'), sitio = $(ap ? 'medio' : 'abajo');
    g.classList.toggle('apaisado', ap);
    G.safeX = ap ? 100 : 46;   // apaisado: los avisos del borde no pisan las flechas de los pulgares
    if (pista.parentNode !== sitio) { if (ap) sitio.appendChild(pista); else sitio.insertBefore(pista, sitio.firstChild); }   // apaisado: las pistas van arriba, bajo la misión
  }
  function otraConduc() { opts.conduc = CONDUC[(CONDUC.indexOf(opts.conduc) + 1) % CONDUC.length]; applyOpts(); Game.save(); }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { G.money = s.money || 0; G.likes = s.likes || 0; G.rockets = s.rockets || 0; Ms.done = s.done || {}; G.stats = s.stats || {}; tut = s.tut || {}; if (s.ciudad && M.CIU[s.ciudad]) ciudad = s.ciudad; if (s.opts) for (var k in s.opts) opts[k] = s.opts[k]; M.X.carga(s); } } catch (e) { }
  }
  Game.save = function () { try { localStorage.setItem(KEY, JSON.stringify({ ciudad: ciudad, money: G.money, likes: G.likes, rockets: G.rockets, done: Ms.done, stats: G.stats, tut: tut, opts: opts, mun: G.mun, arma: G.arma, casas: M.X.casas, kit: 2 })); } catch (e) { } };
  function applyOpts() {
    Au.setOn(opts.sound); $('game').classList.toggle('zurdo', !!opts.left); G.lowFx = !!opts.low; G.ayuda = !!opts.ayuda; if (CONDUC.indexOf(opts.conduc) < 0 || !opts.pv) { opts.conduc = 'pulgares'; opts.pv = 1; } G.pulg = I.pulg = opts.conduc === 'pulgares'; G.guiado = opts.conduc === 'dedo' || opts.conduc === 'gestos'; G.dedo = opts.conduc === 'dedo'; G.gpsAuto = !!opts.gpsAuto;
    $('oGuia').textContent = 'Conducción: ' + { pulgares: 'dos pulgares', dedo: 'sigue al dedo', gestos: 'por gestos', libre: 'libre, arrastrando' }[opts.conduc]; $('oGps').textContent = 'Seguir el GPS solo: ' + (opts.gpsAuto ? 'sí' : 'no');
    $('oGuia').setAttribute('aria-pressed', opts.conduc === 'pulgares'); $('oGps').setAttribute('aria-pressed', !!opts.gpsAuto); $('oGps').hidden = opts.conduc !== 'gestos'; $('oAyuda').hidden = opts.conduc !== 'libre';
    $('oSound').textContent = 'Sonido: ' + (opts.sound ? 'sí' : 'no'); $('oHand').textContent = 'Botones: ' + (opts.left ? 'izquierda' : 'derecha'); $('oGfx').textContent = 'Gráficos: ' + (opts.low ? 'ligeros' : 'completos');
    $('oCam').textContent = 'Cámara al volante: ' + (opts.cam3d ? 'trasera 3D' : 'aérea'); $('oAyuda').textContent = 'Ayuda de carril: ' + (opts.ayuda ? 'sí' : 'no');
    $('oSound').setAttribute('aria-pressed', opts.sound); $('oHand').setAttribute('aria-pressed', !!opts.left); $('oGfx').setAttribute('aria-pressed', !!opts.low); $('oCam').setAttribute('aria-pressed', !!opts.cam3d); $('oAyuda').setAttribute('aria-pressed', !!opts.ayuda);
    $('oCam').hidden = !(V3 && V3.ok);
    $('oFull').hidden = !(tactil() && document.documentElement.requestFullscreen); $('oFull').textContent = 'Pantalla completa: ' + (opts.full ? 'sí' : 'no'); $('oFull').setAttribute('aria-pressed', !!opts.full);
    if (LUCES.indexOf(opts.luz) < 0) opts.luz = 'ciclo'; G.luz = opts.luz; $('oLuz').textContent = 'Luz: ' + { ciclo: 'ciclo de día y noche', dia: 'siempre de día', noche: 'siempre de noche' }[opts.luz]; $('oLuz').hidden = !!opts.low;
  }
  function spawnPlayer() {
    E.resetWorld();
    var ini = map.inicio, p = G.player = { x: ini.x, y: ini.y, a: ini.a, vx: 0, vy: 0, veh: null, walk: 0, look: { skin: '#e0ac69', cloth: '#e23b3b', hair: '#2b1d14', hat: 'parpusa' }, auto: null, rev: false };
    G.cam.x = p.x; G.cam.y = p.y; G.cam.zoom = 1.45; G.heat = 0; G.wanted = 0; G.bustT = 0;
    var m = E.mkVeh('moto', ini.moto.x, ini.moto.y, ini.moto.a, '#e23b3b'); m.ai = 'parked'; m.keep = true;
    var c = E.mkVeh('compacto', ini.coche.x, ini.coche.y, ini.coche.a, '#f4b400'); c.ai = 'parked'; c.keep = true;
    Ms.active = null; Ms.waypoint = null; Ms.refresh();
  }
  /* ----- Ciudades: se descarga el callejero y se monta el mundo ----- */
  function pintaCiudades() {
    var box = $('ciudades'); if (!box) return;
    if (!box.firstChild) M.CIU.orden.forEach(function (id) {
      var c = M.CIU[id]; if (!c) return;
      var b = document.createElement('button'), i = document.createElement('i'), sp = document.createElement('span'); b.type = 'button'; b.dataset.id = id; i.textContent = c.icono || ''; sp.textContent = c.nombre; b.appendChild(i); b.appendChild(sp);
      b.addEventListener('click', function (e) { e.preventDefault(); if (id !== ciudad && !cargando) Game.cargar(id); });
      box.appendChild(b);
    });
    Array.prototype.forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', b.dataset.id === ciudad ? 'true' : 'false'); });
    if (ciu) $('lema').textContent = ciu.lema || '';
  }
  Game.cargar = function (id, cb) {
    var c = M.CIU[id]; if (!c || cargando) return;
    cargando = true; H.cargando(true, c.nombre);
    function falla() { cargando = false; H.cargando(false); H.flash('No se ha podido cargar ' + c.nombre); if (!M.map && id !== 'madrid') Game.cargar('madrid', cb); }
    function monta() {
      setTimeout(function () {   // deja pintar el aviso antes del cálculo
        try {
          var cd = M.ciudades[id];
          M.buildMap(cd, { estilo: M.CIU.estilo(id, cd) }); map = M.map; M.poblar(map, c); M.X.ciudad = id;
          (M.onMap || []).forEach(function (f) { f(); });
          ciudad = id; G.ciudad = id; ciu = c; Ms.cargar(c); delete M.ciudades[id];
          spawnPlayer(); R.prewarm(G.player.x, G.player.y, 700); zoneK = '';
        } catch (e) { if (window.console) console.error(e); return falla(); }
        cargando = false; H.cargando(false); setState('title'); Game.save(); if (cb) cb();
      }, 40);
    }
    if (M.ciudades && M.ciudades[id]) return monta();
    var s = document.createElement('script'); s.src = 'datos/' + id + '.js'; s.onload = function () { s.remove(); if (M.ciudades && M.ciudades[id]) monta(); else falla(); }; s.onerror = function () { s.remove(); falla(); };
    document.head.appendChild(s);
  };
  function setState(s) {
    Game.state = s; I.reset();
    H.show('pausa', s === 'pause'); H.show('mapa', s === 'map'); H.show('sheet', s === 'sheet'); H.show('portada', s === 'title'); H.show('tuto', s === 'tuto'); if (s === 'title') pintaCiudades();
    $('hud').classList.toggle('off', s === 'title' || s === 'mini' || s === 'tuto');
    if (s === 'map') H.drawMap();
  }
  function menu(cfg, cb) { H.menu(cfg, function (i, o) { setState('play'); cb(i, o); }); setState('sheet'); }
  function tip(t, secs) { tipTxt = t; tipT = secs || 5; }
  /* Mini tutorial: cuatro pantallas antes de la primera partida; se repasa en Pausa o en la portada → «Cómo se juega».
     t/d/x: título, dibujo y texto con pantalla táctil; tk/dk/xk: con teclado. */
  function ficha(ic, tit, txt) { return '<div class="tFicha">' + ic + '<b>' + tit + '</b><span>' + txt + '</span></div>'; }
  function tecla(t) { return '<span class="tTecla">' + t + '</span>'; }
  var TUTO = [
    { t: 'Conduce con los dos pulgares', tk: 'Conduce con las flechas',
      d: '<div class="tMovil"><div class="tMitad"><b>◀</b>MITAD IZQUIERDA<br>GIRA A LA IZQUIERDA</div><div class="tMitad"><b>▶</b>MITAD DERECHA<br>GIRA A LA DERECHA</div></div>',
      x: 'Sin tocar, el coche acelera y sigue la calle solo. Los dos pulgares a la vez: frena y, si los mantienes, marcha atrás.',
      dk: ficha('<i>' + tecla('◀') + ' ' + tecla('▶') + '</i>', 'GIRAR', 'o las teclas A y D') + ficha('<i>' + tecla('▼') + '</i>', 'FRENAR', 'mantenla: marcha atrás'),
      xk: 'Sin tocar nada, el coche acelera y sigue la calle solo.' },
    { t: 'A pie y al volante',
      d: ficha('<i>👆</i>', 'ANDAR', 'Mantén el dedo: vas hacia él') + ficha('<i>🚗</i>', 'SUBIR', 'Toca un coche o una moto') + ficha('<i>🔘</i>', 'BOTÓN GRANDE', 'Parado: bajar. En marcha: pitar'),
      x: 'Cualquier coche vale. Si se rompe, bájate y coge otro.',
      dk: ficha('<i>' + tecla('W') + tecla('A') + tecla('S') + tecla('D') + '</i>', 'ANDAR', 'o las flechas') + ficha('<i>' + tecla('E') + '</i>', 'SUBIR Y BAJAR', 'junto a un coche o una moto') + ficha('<i>' + tecla('H') + '</i>', 'PITAR', 'C cambia la cámara') },
    { t: 'Tus tres armas',
      d: ficha('<i>🥚</i>', 'HUEVOS', 'Le tapas el cristal: hace eses hasta chocar') + ficha('<i>🛢️</i>', 'ACEITE', 'Quien te persigue derrapa') + ficha('<i>🚀</i>', 'COHETE', 'El coche salta por los aires y arde'),
      x: 'Dispara con el botón que lleva el nombre del arma. CAMBIAR ARMA elige otra. Hay más en las tiendas de bromas 🎭 y en las cajas de la calle.',
      xk: 'F dispara y R cambia de arma. Hay más en las tiendas de bromas 🎭 y en las cajas de la calle.' },
    { t: 'Misiones y policía',
      d: ficha('<i class="tAro"></i>', 'MISIONES', 'Entra en un círculo de color') + ficha('<i class="tRuta"></i>', 'GPS', 'Sigue la línea rosa hasta la bandera') + ficha('<i class="tSirenas"><u></u><u></u><u></u><u></u></i>', 'SIRENAS', 'Te busca la policía: piérdela de vista'),
      x: 'El mapa de arriba a la derecha se abre al tocarlo. Arriba a la izquierda tienes la pausa.',
      xk: 'M abre el mapa y P pausa la partida.' }
  ], tuN = 0, tuDesde = 'title';
  function tutoPinta() {
    var t = TUTO[tuN], tac = tactil(), i, pts = '';
    $('tuPaso').textContent = 'Cómo se juega · ' + (tuN + 1) + ' de ' + TUTO.length; $('tuTit').textContent = tac ? t.t : (t.tk || t.t);
    $('tuDib').innerHTML = tac ? t.d : (t.dk || t.d); $('tuTxt').textContent = tac ? t.x : (t.xk || t.x);
    for (i = 0; i < TUTO.length; i++) pts += '<i' + (i === tuN ? ' class="on"' : '') + '></i>';
    $('tuPuntos').innerHTML = pts; $('tuSig').textContent = tuN === TUTO.length - 1 ? (tuDesde === 'title' ? '¡A la calle!' : 'Entendido') : 'Siguiente'; $('tuSaltar').hidden = tuN === TUTO.length - 1;
  }
  function tutoAbre(desde) { tuDesde = desde; tuN = 0; tutoPinta(); setState('tuto'); }
  function tutoCierra() { if (!tut.intro) { tut.intro = 1; Game.save(); } if (tuDesde === 'title') empieza(); else setState(tuDesde === 'portada' ? 'title' : 'play'); }
  function empieza() { G.fade = 0.6; G.cam.x = G.player.x; G.cam.y = G.player.y; setState('play'); zoneK = ''; }
  M.X.ui = { menu: menu, offer: function (q) { Game.offer(q); } };
  Game.tip = function (k) { if (k === 'cohete' && !tut.cohete) { tut.cohete = 1; tip(I.touchUsed ? 'Botón rojo: usar el arma. CAMBIAR ARMA: elegir otra' : 'F usa el arma de broma y R cambia de arma', 6); } };

  /* ----- Ofertas al entrar en un círculo ----- */
  Game.offer = function (q) {
    var p = G.player;
    if (M.X.oferta(q)) return;
    if (q.tipo === 'mision') {
      var d = q.def, c = Ms.cumple(d);
      menu({ icon: d.icon, col: d.col, titulo: d.nombre, quien: d.quien, txt: d.intro, col2: true,
        pie: (c.ok ? '' : '🔒 ' + c.falta + '  ·  ') + '+' + d.premio + ' €  ·  +' + d.likes + ' seguidores' + (Ms.done[d.id] ? '  ·  ya superada' : ''),
        ops: [{ txt: 'Ahora no', sec: 1 }, { txt: '¡Venga, va!', dis: !c.ok }] }, function (i) { if (i === 1) Ms.start(d); });
    } else if (q.tipo === 'metro') {
      var ops = [{ txt: 'Ahora no', sec: 1 }], ests = map.metro.filter(function (m) { return m !== q.est; }).sort(function (a, b) { return a.n.localeCompare(b.n, 'es'); });
      ests.forEach(function (m) { ops.push({ txt: m.n, sec: 1, dot: m.col, sub: Math.round(Math.hypot(m.x - p.x, m.y - p.y) / 300) / 10 + ' km' }); });
      var cuela = G.money < 2;
      menu({ icon: '🚇', col: '#1d4f91', titulo: ciu.metro + ' · ' + q.est.n, quien: cuela ? 'No llevas ni 2 €: te cuelas saltando el torno' : 'Billete sencillo: 2 €', txt: G.wanted > 0 ? 'En el andén no te sigue ni el helicóptero.' : '¿A qué estación vas?', lista: true, ops: ops },
        function (i) { if (i > 0) viajar(ests[i - 1], cuela); });
    } else if (q.tipo === 'taller') {
      var v = p.veh, lvl = Math.max(1, G.wanted), c2 = 60 * lvl, roto = v.hp < 100;
      menu({ icon: '🔧', col: '#5a5f6a', titulo: ciu.taller || 'El taller', quien: 'Chapa, pintura y discreción', txt: (ciu.tallerDice || ['«Esto te lo dejo niquelao en un momento.»', '«El coche está perfecto. ¿Un cambio de color, por si acaso?»'])[roto ? 0 : 1],
        ops: [{ txt: 'Reparar el coche', sub: '30 €', dis: !roto || G.money < 30 }, { txt: G.wanted ? 'Repintar y despistar a la poli' : 'Repintar', sub: c2 + ' €', dis: G.money < c2 }].concat(M.X.tallerOps(), [{ txt: 'Ahora no', sec: 1 }]) },
        function (i) {
          if (i === 0) { G.money -= 30; v.hp = 100; H.flash('¡Como nuevo!'); Au.pick(); }
          else if (i === 1) { G.money -= c2; v.hp = 100; if (v.col) v.col = M.pick(M.art.carColors.filter(function (k) { return k !== v.col; })); if (G.wanted) { G.heat = 0; H.flash('¿Qué coche? Yo no he visto nada'); } else H.flash('¡Qué color más torero!'); Au.pick(); }
          else if (i === 2 || i === 3) return M.X.taller(i - 2, q);
          Game.save();
        });
    } else if (q.tipo === 'deporte') {
      var dep = q.dep, nom = { futbol: 'Tanda de penaltis', basket: 'Concurso de triples', tenis: 'Partido de tenis' }[dep.k];
      menu({ icon: q.icon, col: '#2f9e62', titulo: nom, quien: dep.n, txt: '¿Echamos una? Si apuestas y ganas, te llevas el doble.',
        ops: [{ txt: 'Amistoso', sub: 'gratis' }, { txt: 'Apostar 25 €', sub: 'ganas 50 €', dis: G.money < 25 }, { txt: 'Apostar 60 €', sub: 'ganas 120 €', dis: G.money < 60 }, { txt: 'Ahora no', sec: 1 }] },
        function (i) {
          if (i > 2) return; var bet = [0, 25, 60][i];
          G.money -= bet;
          Game.minijuego(dep.k, { rival: M.pick(['Los del barrio', 'El equipo del bar', 'Las veteranas', 'Los cuñados']), lugar: dep.n, dificultad: 1 + i }, function (r) {
            if (r.gana) { G.money += bet * 2; G.likes += 80 + bet * 2; H.big('¡VICTORIA!', (bet ? '+' + bet * 2 + ' € · ' : '') + '+' + (80 + bet * 2) + ' seguidores', 'bien'); Au.jingle(true); G.stats.partidos = (G.stats.partidos || 0) + 1; }
            else H.big('OTRA VEZ SERÁ', bet ? 'Has perdido los ' + bet + ' € de la apuesta.' : 'Era un amistoso: aquí no ha pasado nada.', 'mal');
            Game.save();
          });
        });
    }
  };
  Game.dialogo = function (def, st, cb) {
    var ops = st.ops.map(function (o) {
      var dis = (o.cuesta && G.money < o.cuesta) || (o.reqLikes && G.likes < o.reqLikes), sub = o.cuesta ? o.cuesta + ' €' : o.sub || (o.likes ? '+' + o.likes + ' seguidores' : o.premio ? '+' + o.premio + ' €' : o.heat ? 'la policía se entera' : '');
      return { txt: o.txt, sub: sub, dis: !!dis, sec: 1 };
    });
    menu({ icon: def.icon, col: def.col, titulo: st.quien, quien: def.nombre, txt: st.txt, ops: ops }, function (i) { cb(st.ops[i]); });
  };
  Game.minijuego = function (k, o, cb) {
    if (!M.dep) { cb({ gana: true, puntos: 0, rival: 0, tipo: k }); return; }
    if (G.player.veh) E.exitVeh(true);
    setState('mini');
    if (!M.dep.start(k, o, function (r) { setState('play'); Ms.cooldown = Ms.cooldown || 'x'; cb(r); })) { setState('play'); cb({ gana: false, abandono: true, tipo: k }); }
  };
  function viajar(est, cuela) {
    var p = G.player;
    if (cuela) { G.likes += 5; G.heat += 6; } else G.money -= 2;
    Au.metro(); G.fade = 1; p.x = est.x; p.y = est.y + 22; p.auto = null; G.cam.x = p.x; G.cam.y = p.y; G.boot = true;
    if (G.wanted > 0) { G.heat = 0; G.shots.length = 0; for (var i = G.vehicles.length - 1; i >= 0; i--) if (G.vehicles[i].ai === 'police') G.vehicles.splice(i, 1); H.flash('¡Esquinazo en el andén!'); }
    Ms.cooldown = 'e:' + est.n; G.stats.metro = (G.stats.metro || 0) + 1; zoneK = '';
    H.placa(est.n, ciu.metro);
    R.prewarm(p.x, p.y, 500);
    Ms.onMetro(est.n);
  }

  function doAction() {
    var p = G.player;
    if (p.veh) { if (Math.abs(p.veh.speed) < 70) E.exitVeh(); else E.honk(); }
    else if (G.hint && G.hint.veh) p.auto = { veh: G.hint.veh };
  }
  function toggleCam() { opts.cam3d = !opts.cam3d; applyOpts(); Game.save(); if (opts.cam3d && (tut.cam || 0) < 3) { tut.cam = (tut.cam || 0) + 1; tip(G.dedo ? 'Vista 3D: deja el dedo puesto para avanzar; ponlo a un lado para girar en el próximo cruce' : 'Vista 3D: se conduce igual, con los mismos gestos', 7); } }
  function handleTaps() {
    var p = G.player;
    while (I.taps.length) {
      var t = I.taps.shift();
      if (p.veh) { if (!G.pulg) E.honk(); continue; }
      var w = R.toWorld(t.x, t.y), v = E.nearestVeh(w.x, w.y, 24);
      if (v) p.auto = { veh: v }; else p.auto = { x: w.x, y: w.y };
    }
    if (I.actionQ) { I.actionQ = false; doAction(); }
    if (I.honkQ) { I.honkQ = false; E.honk(); }
    if (I.fireQ) { I.fireQ = false; E.fire(); }
    if (I.armaQ) { I.armaQ = false; M.X.otra(); }
    if (I.camQ) { I.camQ = false; if (V3 && V3.ok) toggleCam(); }
  }
  function hints(dt) {
    var p = G.player, kb = !I.touchUsed && Object.keys(I.keys).length > 0, t = null;
    var nv = G.nav, FL = { L: '⬅ Girará a la izquierda en el próximo cruce', R: 'Girará a la derecha en el próximo cruce ➡' };
    if (nv && nv.turn) { H.hint(FL[nv.turn]); if (!tut.giro && tut.gas) { tut.giro = 1; tut.giroT = G.time; } return; }
    if (G.view3d && G.turn3) { H.hint(G.turn3 < 0 ? FL.L : FL.R); return; }
    if (nv && Ms.gpsTarget() && !G.gpsAuto && (nv.gps === 'L' || nv.gps === 'R') && nv.rem < 420) { H.hint(G.pulg ? (nv.gps === 'L' ? '⬅ GPS: gira a la izquierda' : 'GPS: gira a la derecha ➡') : nv.gps === 'L' ? '⬅ GPS: desliza a la izquierda' : 'GPS: desliza a la derecha ➡'); return; }
    if (tipT > 0) { tipT -= dt * 3.5; H.hint(tipTxt); return; }
    var guia = G.guiado && !G.dedo, dedo = G.dedo, pul = G.pulg;
    if (Ms.active) t = null;
    else if (!tut.moved) { t = kb ? 'Muévete con WASD o las flechas' : (dedo || pul) ? 'Mantén el dedo en la pantalla: tu personaje va hacia él' : 'Arrastra el dedo por la pantalla para andar'; if (Math.hypot(p.x - map.inicio.x, p.y - map.inicio.y) > 70) tut.moved = 1; }
    else if (!tut.car) { t = kb ? 'Acércate a un coche y pulsa E para subir' : 'Toca un coche o una moto para subirte'; if (p.veh) { tut.car = 1; } }
    else if (pul && !tut.pul) { t = kb ? 'Flechas IZQUIERDA y DERECHA para girar. Si sueltas, el coche sigue la calle solo' : 'Pulgar izquierdo: gira a la izquierda. Pulgar derecho: a la derecha. Si sueltas, el coche sigue la calle solo'; if (p.veh && Math.abs(p.veh.speed) > 120) { tut.pulN = (tut.pulN || 0) + 0.35; if (tut.pulN > 7) { tut.pul = 1; tut.pulT = G.time; Game.save(); } } }
    else if (pul && !tut.pul2) { t = kb ? 'Flecha ABAJO: frena. Mantenla para ir marcha atrás' : 'Los dos pulgares a la vez: frena. Si los mantienes, marcha atrás'; if (G.time - (tut.pulT || 0) > 10) { tut.pul2 = 1; tut.masT = G.time; Game.save(); } }
    else if (pul && !tut.mis) { t = 'Círculos de color: misiones. 🚇 metro, 🔧 taller, 🏠 casas, 🎭 bromas'; if (G.time - (tut.masT || 0) > 9) { tut.mis = 1; Game.save(); } }
    else if (pul && !tut.arm) { t = kb ? 'F dispara y R cambia de arma: huevos, aceite y cohetes' : 'Botón rojo: disparar. CAMBIAR ARMA: huevos, aceite o cohetes'; tut.armN = (tut.armN || 0) + 0.35; if (tut.armN > 9) { tut.arm = 1; Game.save(); } }
    else if (pul) { }
    else if (dedo && !kb && !tut.dedo) { t = G.view3d ? 'Deja el dedo puesto para avanzar. Ponlo a un lado para girar en el próximo cruce' : 'Mantén el dedo sobre la calle a la que quieras ir: el coche va solo hasta ahí. Suelta para frenar'; if (p.veh && Math.abs(p.veh.speed) > 150) { tut.dedoN = (tut.dedoN || 0) + 0.35; if (tut.dedoN > 6) { tut.dedo = 1; tut.gas = tut.giro = tut.mas = 1; tut.masT = G.time; Game.save(); } } }
    else if (dedo && !kb) { if (!tut.mis) { t = 'Círculos de color: misiones. 🚇 metro, 🔧 taller, 🏠 casas, 🎭 bromas'; if (G.time - (tut.masT || 0) > 9) { tut.mis = 1; Game.save(); } } }
    else if ((guia || dedo) && !tut.gas) { t = kb ? 'Mantén ARRIBA para acelerar. El coche sigue la calle solo' : 'Deja el dedo puesto para acelerar: el coche sigue la calle solo. Suelta para frenar'; if (p.veh && Math.abs(p.veh.speed) > 150) { tut.gas = 1; tut.gasT = G.time; } }
    else if ((guia || dedo) && !tut.giro) { t = kb ? 'Pulsa IZQUIERDA o DERECHA: girará en el próximo cruce' : 'Desliza el dedo a un lado: girará en el próximo cruce'; if (G.time - (tut.gasT || 0) > 14) { tut.giro = 1; tut.giroT = G.time; } }
    else if ((guia || dedo) && !tut.mas) { t = kb ? 'ABAJO: frenazo o media vuelta · Q: adelantar' : 'Desliza abajo: frenazo o media vuelta · arriba: adelantar'; if (G.time - (tut.giroT || 0) > 9) { tut.mas = 1; tut.masT = G.time; Game.save(); } }
    else if (!guia && !tut.drove) { t = kb ? 'Apunta con las flechas: el coche gira solo. Suelta para frenar' : 'Arrastra hacia donde quieras ir. Suelta para frenar'; if (p.veh && Math.abs(p.veh.speed) > 150) { tut.drove = 1; tut.masT = G.time; } }
    else if (!tut.mis) { t = 'Círculos de color: misiones. 🚇 metro, 🔧 taller, 🏠 casas, 🎭 bromas'; if (G.time - (tut.masT || 0) > 9) { tut.mis = 1; Game.save(); } }
    H.hint(t);
  }
  function slow(dt) {
    var p = G.player;
    G.hint = (!p.veh) ? { veh: E.nearestVeh(p.x, p.y, 30) } : null;
    if (G.hint && (!G.hint.veh || G.hint.veh.wreck)) G.hint = null;
    if (p.auto && p.auto.veh) G.hint = { veh: p.auto.veh };
    slowT -= dt; if (slowT > 0) return; slowT = 0.35;
    var z = map.zoneAt(p.x, p.y), b = map.barrioAt(p.x, p.y), name = z && z.poi ? z.name : null, i;
    var k = name || b;
    if (k !== zoneK) { zoneK = k; if (Game.state === 'play') H.placa(k, name && name !== b ? b : map.nombre); }
    var gt = Ms.gpsTarget();
    G.gps = gt && Math.hypot(gt.x - p.x, gt.y - p.y) > 200 ? map.route(p.x, p.y, gt.x, gt.y) : null;
    Ms.refresh();
    hints(0.35);
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    if (cargando || !M.map) { last = ts; return; }
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    var st = Game.state, p = G.player;
    if (st === 'play' || st === 'title') {
      var inp = st === 'play' ? I.read() : ZERO, n = dt > 0.024 ? 2 : 1;
      if (G.pulg && p.veh) inp.px = null;
      if ((G.dedo || G.pulg) && inp.px != null) { inp.fnx = inp.px / R.W * 2 - 1; inp.fny = inp.py / R.H; if (!use3d) inp.fw = R.toWorld(inp.px, inp.py); }
      if (st === 'play') handleTaps();
      if (!p.veh || !G.guiado) I.swipes.length = 0;
      for (var i = 0; i < n; i++) { E.update(dt / n, inp); if (st === 'play') Ms.update(dt / n); if (Game.state !== st) break; }
      if (st === 'title') { G.cam.x = map.inicio.x + Math.sin(G.time * 0.12) * 220; G.cam.y = map.inicio.y - 60 + Math.cos(G.time * 0.1) * 120; G.cam.zoom = 0.8; }
      slow(dt);
      saveT += dt; if (saveT > 20) { saveT = 0; Game.save(); }
      fpsAcc += dt; fpsN++;
      if (fpsN >= 150) { if (!opts.low && !Game.autoLow && fpsAcc / fpsN > 0.03 && G.time > 6) { Game.autoLow = true; opts.low = true; applyOpts(); R.setQuality(true); } fpsAcc = 0; fpsN = 0; }
    }
    if (I.pauseQ) { I.pauseQ = false; if (st === 'play') setState('pause'); else if (st === 'pause' || st === 'map') setState('play'); }
    if (I.mapQ) { I.mapQ = false; if (st === 'play') setState('map'); else if (st === 'map') setState('play'); }
    var want3d = !!(opts.cam3d && V3 && V3.ok && p.veh && Game.state !== 'title');
    if (want3d !== use3d) { use3d = want3d; G.view3d = use3d; V3.setOn(use3d); if (!use3d) { G.cam.x = p.x; G.cam.y = p.y; } }
    if (Game.state !== 'mini') {
      if (use3d) { R.setView(p.x, p.y, 760); V3.frame(G, dt); } else R.frame(G);
    }
    H.update(dt, Game.state);
    Au.update(G);
  }
  function on(id, fn) { $(id).addEventListener('click', function (e) { e.preventDefault(); fn(e); }); }
  function press(id, fn) { $(id).addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (Game.state === 'play') fn(); }); }
  Game.boot = function () {
    var cv = $('cv');
    load(); orienta(); R.init(cv); R.setQuality(!!opts.low); H.init(); I.attach(cv);
    if (V3) { try { V3.init(); } catch (e) { V3.ok = false; } }
    applyOpts();
    window.addEventListener('resize', function () { orienta(); R.resize(); if (V3 && V3.ok) V3.resize(); if (Game.state === 'map') H.drawMap(); });
    on('oFull', function () { opts.full = !opts.full; applyOpts(); Game.save(); if (opts.full) completa(); else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { if (Game.state === 'play') setState('pause'); Au.suspend(true); Game.save(); } else Au.suspend(false); });
    on('bStart', function () { if (cargando || !M.map) return; completa(); Au.start(); Au.setOn(opts.sound); if (tut.intro) empieza(); else tutoAbre('title'); });
    on('bAyuda', function () { if (cargando || !M.map) return; tutoAbre('portada'); });
    on('pAyuda', function () { tutoAbre('pausa'); });
    on('tuSig', function () { if (tuN < TUTO.length - 1) { tuN++; tutoPinta(); } else tutoCierra(); });
    on('tuSaltar', tutoCierra);
    on('bPause', function () { setState('pause'); });
    on('mini', function () { setState('map'); });
    press('bAct', doAction); press('bFire', function () { E.fire(); }); press('bArma', function () { M.X.otra(); }); press('bCam', toggleCam); press('bGuia', function () { opts.conduc = opts.conduc === 'libre' ? 'gestos' : 'libre'; applyOpts(); Game.save(); tip(opts.conduc === 'gestos' ? 'Guiado: deja el dedo puesto y desliza para girar en el cruce' : 'Por libre: arrastra hacia donde quieras ir, también fuera de la calle', 6); });
    on('pResume', function () { setState('play'); });
    on('pMap', function () { setState('map'); });
    on('oSound', function () { opts.sound = !opts.sound; applyOpts(); Game.save(); });
    on('oHand', function () { opts.left = !opts.left; applyOpts(); Game.save(); });
    on('oCam', function () { toggleCam(); });
    on('oAyuda', function () { opts.ayuda = !opts.ayuda; applyOpts(); Game.save(); });
    on('oGuia', otraConduc);
    on('oGps', function () { opts.gpsAuto = !opts.gpsAuto; applyOpts(); Game.save(); });
    on('oLuz', function () { opts.luz = LUCES[(LUCES.indexOf(opts.luz) + 1) % 3]; applyOpts(); Game.save(); });
    on('oGfx', function () { opts.low = !opts.low; Game.autoLow = true; applyOpts(); R.setQuality(opts.low); Game.save(); });
    on('pQuit', function () { Ms.abandon(); setState('play'); });
    on('pReset', function () { var b = $('pReset'); if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Borrar partida'; G.money = 0; G.likes = 0; G.rockets = 0; M.X.carga(null); Ms.done = {}; G.stats = {}; tut = {}; Game.save(); spawnPlayer(); R.prewarm(G.player.x, G.player.y, 700); setState('play'); } else { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; } });
    on('mapClose', function () { setState('play'); });
    on('mapZoom', function () { H.mapZoom = !H.mapZoom; $('mapZoom').textContent = H.mapZoom ? 'Ver todo' : 'Ampliar'; H.drawMap(); });
    on('pCity', function () { Ms.abandon(); Game.save(); G.heat = 0; setState('title'); });
    on('mapClear', function () { Ms.waypoint = null; Ms.refresh(); G.gps = null; H.drawMap(); });
    $('mapCv').addEventListener('click', function (e) {
      var q = M.pos(e, e.currentTarget), w = H.mapToWorld(q.x, q.y);
      if (Ms.active) return;
      var ne = map.calle(w.x, w.y, { max: 1500 }) || map.nearestEdge(w.x, w.y);
      Ms.waypoint = { x: ne.x, y: ne.y };
      Ms.refresh(); G.gps = map.route(G.player.x, G.player.y, Ms.waypoint.x, Ms.waypoint.y); H.drawMap();
    });
    Game.state = 'title'; $('hud').classList.add('off');
    Game.cargar(ciudad);
    requestAnimationFrame(function (t) { last = t; frame(t); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Game.boot); else Game.boot();
})();
