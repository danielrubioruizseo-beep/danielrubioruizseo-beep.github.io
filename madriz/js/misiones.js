'use strict';
/* Misiones: encargos gamberros por Madrid, sin violencia */
(function () {
  var T = M.T, G = M.G, map = M.map, E = M.E;
  var Ms = M.mis = { active: null, done: {}, cooldown: null, waypoint: null };
  var DEFS = Ms.defs = [
    { id: 'taxi', nombre: "Taxi pa' guiris", icon: '🚕', col: '#f4b400', at: [105.2, 151.4], quien: 'Tres guiris con chanclas y calcetines',
      intro: '«Excuse me! ¿Tú, taxi?» No lo eres, pero ellos no lo saben. Dales un tour exprés antes de que se les pase la sangría.',
      premio: 120, likes: 150, enCoche: true, ritmo: 105, pasos: [
        { t: 'coche', txt: 'Consigue un coche (en moto no caben)' },
        { t: 'ir', a: [66, 112], txt: 'Llévalos al Templo de Debod', dice: 'Is this Egypt?!' },
        { t: 'ir', a: [150, 53], txt: 'Ahora, al Estadio de Chamartín', dice: 'Goooal! Photo, photo!' },
        { t: 'ir', a: [166, 139.6], txt: 'Y remata en la Puerta de Alcalá', dice: '¡Propina en dólares!' }] },
    { id: 'bocatas', nombre: 'Bocatas que vuelan', icon: '🥖', col: '#e2572b', at: [86.5, 161.6], quien: 'Paco, el del bar de los soportales',
      intro: 'Tres bocatas de calamares recién hechos y tres clientes con hambre. Si llegan fríos, Paco te pone a fregar. A pie o en lo que pilles.',
      premio: 90, likes: 100, ritmo: 105, pasos: [
        { t: 'varios', txt: 'Reparte los bocatas', pts: [{ a: [94.5, 111.5], n: 'Malasaña' }, { a: [125.5, 125.5], n: 'Chueca' }, { a: [125.5, 179.5], n: 'Lavapiés' }], dice: ['¡Con su limoncito!', '¡Ya era hora, majo!', '¡Calentitos, olé!'] }] },
    { id: 'selfies', nombre: 'Ruta del postureo', icon: '📸', col: '#c13584', at: [93, 139.4], quien: 'Tu yo influencer',
      intro: 'Sin selfi no hay prueba de que estuviste. Hazte la foto A PIE en cinco sitios míticos, en el orden que quieras.',
      premio: 40, likes: 700, ritmo: 90, pasos: [
        { t: 'varios', pie: true, r: 44, txt: 'Hazte el selfi a pie', pts: [{ a: [104.8, 144.6], n: 'el Oso y el Madroño' }, { a: [150, 150.7], n: 'Cibeles' }, { a: [166, 150.1], n: 'la Puerta de Alcalá' }, { a: [57.5, 112.3], n: 'el Templo de Debod' }, { a: [86.5, 156.3], n: 'la Plaza Mayor' }], dice: ['¡Patataaa!', '#MadrizMeMata', '¡Qué luz, qué todo!', 'Sin filtros, ¿eh?', '¡Otra, que he salido con ojos cerraos!'] }] },
    { id: 'grua', nombre: 'La grúa no perdona', icon: '🚨', col: '#2e6fb7', at: [125.5, 123.6], quien: 'Tu primo el Richi',
      intro: 'El Richi ha dejado el deportivo de su jefe en doble fila en Serrano «un minutito». La grúa ya está de camino. Llega antes, llévatelo y escóndelo en Embajadores.',
      premio: 200, likes: 200, ritmo: 125, veh: { tipo: 'deportivo', a: [166.5, 110], ang: -Math.PI / 2, col: '#d8a21f' }, alSubir: 46, pasos: [
        { t: 'subir', txt: 'Llega al deportivo antes que la grúa' },
        { t: 'ir', a: [118.5, 190], conVeh: true, txt: 'Escóndelo en Embajadores', dice: '¡Ni un rasguño! ...casi.' }] },
    { id: 'despedida', nombre: 'Despedida de soltero', icon: '🎉', col: '#8e44ad', at: [94.5, 109.6], quien: 'El novio, disfrazado de chulapo',
      intro: 'Hay que recoger a tres colegas repartidos por los bares y plantarlos en Atocha antes de que salga el tren. Conduce fino: van perjudicados y se marean.',
      premio: 180, likes: 250, enCoche: true, ritmo: 105, fragil: { nombre: 'Mareo', fallo: 'Te han dejado la tapicería perdida', dice: ['¡Ay, ay, ay, que poto!', '¡Más despacio, Fernando!', '¡Mi cubata!'] }, pasos: [
        { t: 'coche', txt: 'Consigue un coche (en moto no caben)' },
        { t: 'varios', txt: 'Recoge a los colegas', pts: [{ a: [79.5, 177.5], n: 'el Jony' }, { a: [109.5, 155.5], n: 'el Peluca' }, { a: [125.5, 126.5], n: 'el Tato' }], dice: ['¡Sube, que nos vamos!', '¡Espera, que pago!', '¡Shhh, que me ve mi madre!'] },
        { t: 'ir', a: [160, 200.5], txt: 'A la estación de Atocha', dice: '¡Viva los novios!' }] },
    { id: 'huida', nombre: 'Barquillos sin licencia', icon: '🍦', col: '#27ae60', at: [184.5, 172.5], quien: 'El barquillero del Retiro',
      intro: 'Te deja el carrito «solo un momento» y justo aparecen los municipales pidiendo la licencia. No la tienes. Piérdelos de vista.',
      premio: 250, likes: 300, pasos: [{ t: 'huir', nivel: 3, txt: 'Dales esquinazo: aléjate hasta que se apaguen las sirenas' }] },
    { id: 'm30', nombre: 'Vuelta a la M-30', icon: '🏁', col: '#111827', at: [51.5, 170.5], quien: 'Los domingueros de Madrid Río',
      intro: 'Una vuelta entera a la M-30 contra el crono. Dicen que en hora punta es imposible. Tú no has mirado la hora.',
      premio: 300, likes: 350, enCoche: true, ritmo: 195, moto: true, pasos: [
        { t: 'coche', moto: true, txt: 'Súbete a algo con motor' },
        { t: 'ruta', r: 85, txt: 'Da la vuelta a la M-30', pts: [[48, 206], [86, 242], [150, 242], [214, 242], [232, 200], [232, 104], [232, 30], [198, 6], [102, 6], [48, 40], [48, 104], [48, 166]] }] },
    { id: 'rastro', nombre: 'Chollos del Rastro', icon: '🏺', col: '#b9770e', at: [100.5, 192.5], quien: 'La Mari, anticuaria de toda la vida',
      intro: 'Un jarrón «de la dinastía Ming» (de Parla) para una señora del barrio de Salamanca. Si llega entero, cobras. Cada golpe es una grieta.',
      premio: 150, likes: 150, enCoche: true, ritmo: 95, fragil: { nombre: 'Jarrón', fallo: 'El jarrón ya es un puzle de mil piezas', dice: ['¡Crac!', '¡Ay, el Ming!', '¡Que es frágil!'] }, pasos: [
        { t: 'coche', txt: 'Consigue un coche (en moto se te cae)' },
        { t: 'ir', a: [182, 97], txt: 'Entrégalo en la calle Velázquez', dice: '¡Divino! ¿Es auténtico?' }] }
  ];
  function W(a) { return { x: a[0] * T, y: a[1] * T }; }
  function rlen(ax, ay, bx, by) { var r = map.route(ax, ay, bx, by), l = 0; for (var i = 1; i < r.length; i++) l += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); return l; }
  function cur() { var A = Ms.active; return A ? A.def.pasos[A.i] : null; }

  Ms.targets = function () { // puntos objetivo del paso actual
    var A = Ms.active, st = cur(), out = [];
    if (!st) return out;
    if (st.t === 'ir') out.push({ x: st.a[0] * T, y: st.a[1] * T, r: st.r || 46 });
    else if (st.t === 'varios') A.left.forEach(function (p) { out.push({ x: p.a[0] * T, y: p.a[1] * T, r: st.r || 46, n: p.n }); });
    else if (st.t === 'ruta') { var q = st.pts[A.k]; out.push({ x: q[0] * T, y: q[1] * T, r: st.r || 80 }); }
    else if (st.t === 'subir' && A.veh) out.push({ x: A.veh.x, y: A.veh.y, r: 30, veh: 1 });
    return out;
  };
  Ms.refresh = function () {
    var mk = [], A = Ms.active, p = G.player;
    if (A) Ms.targets().forEach(function (t) { mk.push({ x: t.x, y: t.y, r: t.r, col: A.def.col === '#111827' ? '#e23b3b' : A.def.col, icon: A.def.icon, arrow: true }); });
    else {
      var best = null, bd = 1e9;
      DEFS.forEach(function (d) { var w = W(d.at), m = { x: w.x, y: w.y, r: 34, col: d.col, icon: Ms.done[d.id] ? '✓' : d.icon, def: d, arrow: false }; mk.push(m); var dd = Math.hypot(w.x - p.x, w.y - p.y) * (Ms.done[d.id] ? 3 : 1); if (dd < bd) { bd = dd; best = m; } });
      if (best && !Ms.waypoint) best.arrow = true;
    }
    if (Ms.waypoint) mk.push({ x: Ms.waypoint.x, y: Ms.waypoint.y, r: 30, col: '#d6287a', icon: '📍', arrow: true });
    G.markers = mk;
  };
  Ms.gpsTarget = function () {
    var p = G.player, ts = Ms.targets(), best = null, bd = 1e9;
    ts.forEach(function (t) { var d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; best = t; } });
    return best || Ms.waypoint;
  };
  function setup() {
    var A = Ms.active, st = cur(), p = G.player, add = 0, pace = A.def.ritmo || 150;
    if (st.t === 'ir') add = rlen(p.x, p.y, st.a[0] * T, st.a[1] * T) / pace + 9;
    else if (st.t === 'varios') {
      A.left = st.pts.slice(); var x = p.x, y = p.y, rest = st.pts.slice();
      while (rest.length) { var bi = 0, bl = 1e9; rest.forEach(function (q, i) { var l = rlen(x, y, q.a[0] * T, q.a[1] * T); if (l < bl) { bl = l; bi = i; } }); add += bl / pace + 9; x = rest[bi].a[0] * T; y = rest[bi].a[1] * T; rest.splice(bi, 1); }
      add *= 1.12;
    } else if (st.t === 'ruta') { A.k = 0; var px = p.x, py = p.y; st.pts.forEach(function (q) { add += Math.hypot(q[0] * T - px, q[1] * T - py); px = q[0] * T; py = q[1] * T; }); add = add / pace + 12; }
    else if (st.t === 'subir') add = rlen(p.x, p.y, A.veh.x, A.veh.y) / pace + 12;
    else if (st.t === 'huir') { G.heat = Math.max(G.heat, [0, 46, 102, 178, 265][st.nivel]); A.huirT = 0; }
    if (add > 0) A.t = (A.t || 0) + add;
    Ms.refresh();
  }
  function next(sayTxt) {
    var A = Ms.active, p = G.player;
    if (sayTxt) E.say(p.x, p.y, sayTxt, 2.2);
    A.i++;
    if (A.i >= A.def.pasos.length) return complete();
    if (A.i > 0 && M.audio) M.audio.pick();
    setup();
  }
  Ms.start = function (def) {
    var A = Ms.active = { def: def, i: -1, t: null, frag: 0, left: null, veh: null };
    if (def.veh) { var w = W(def.veh.a); A.veh = E.mkVeh(def.veh.tipo, w.x, w.y, def.veh.ang, def.veh.col); A.veh.ai = 'parked'; A.veh.keep = true; }
    Ms.waypoint = null; G.stats.empezadas = (G.stats.empezadas || 0) + 1;
    next();
  };
  function cleanup() { var A = Ms.active; if (A && A.veh) A.veh.keep = false; Ms.active = null; Ms.refresh(); }
  function complete() {
    var A = Ms.active, d = A.def;
    G.money += d.premio; G.likes += d.likes; Ms.done[d.id] = (Ms.done[d.id] || 0) + 1;
    if (M.hud) M.hud.big('¡MISIÓN CUMPLIDA!', d.nombre + ' · +' + d.premio + ' € · +' + d.likes + ' seguidores', 'bien');
    if (M.audio) M.audio.jingle(true);
    Ms.cooldown = d.id; cleanup(); if (M.game) M.game.save();
  }
  Ms.fail = function (why) {
    var A = Ms.active; if (!A) return;
    if (M.hud) M.hud.big('MISIÓN FALLIDA', why + '. Vuelve al círculo para repetirla.', 'mal');
    if (M.audio) M.audio.jingle(false);
    Ms.cooldown = A.def.id; cleanup();
  };
  Ms.abandon = function () { if (Ms.active) { Ms.cooldown = Ms.active.def.id; cleanup(); } };
  Ms.onImpact = function (hit) {
    var A = Ms.active; if (!A || !A.def.fragil || hit < 75) return;
    var st = cur(); if (!st || st.t === 'coche') return;
    A.frag += hit / 6.5; E.say(G.player.x, G.player.y, M.pick(A.def.fragil.dice));
    if (A.frag >= 100) Ms.fail(A.def.fragil.fallo);
  };
  Ms.onEnter = function (v) { var A = Ms.active; if (A && v === A.veh && A.def.alSubir) G.heat = Math.max(G.heat, A.def.alSubir); };
  Ms.hud = function () {
    var A = Ms.active, st = cur(); if (!A || !st) return null;
    var txt = st.txt, p = G.player;
    if (st.t === 'varios') txt += ' (' + (st.pts.length - A.left.length) + '/' + st.pts.length + ')';
    if (st.t === 'ruta') txt += ' (' + A.k + '/' + st.pts.length + ')';
    if ((st.t === 'ir' || st.t === 'varios' || st.t === 'ruta')) {
      if (st.pie && p.veh) txt = 'Bájate: el selfi se hace a pie';
      else if (st.conVeh && p.veh !== A.veh) txt = 'Vuelve al deportivo';
      else if (A.def.enCoche && !p.veh) txt = 'Vuelve al coche';
    }
    return { nombre: A.def.nombre, txt: txt, t: A.t, frag: A.def.fragil ? A.frag : null, fragN: A.def.fragil ? A.def.fragil.nombre : '' };
  };
  Ms.update = function (dt) {
    var p = G.player, A = Ms.active, i, sp = p.veh ? Math.abs(p.veh.speed) : 0;
    if (Ms.waypoint && Math.hypot(Ms.waypoint.x - p.x, Ms.waypoint.y - p.y) < 70) { Ms.waypoint = null; Ms.refresh(); if (M.audio) M.audio.pick(); }
    if (!A) {
      var inAny = false;
      for (i = 0; i < DEFS.length; i++) {
        var w = W(DEFS[i].at), d = Math.hypot(w.x - p.x, w.y - p.y);
        if (d < 40) { inAny = true; if (Ms.cooldown !== DEFS[i].id && sp < 80 && G.wanted === 0 && M.game) { Ms.cooldown = DEFS[i].id; M.game.offer(DEFS[i]); } }
      }
      if (!inAny && Ms.cooldown) { var cd = null; DEFS.forEach(function (q) { if (q.id === Ms.cooldown) cd = q; }); if (!cd || Math.hypot(cd.at[0] * T - p.x, cd.at[1] * T - p.y) > 90) Ms.cooldown = null; }
      return;
    }
    var st = cur();
    if (A.t !== null && st.t !== 'coche') { var was = A.t; A.t -= dt; if (A.t < 10 && Math.floor(was) !== Math.floor(A.t) && M.audio) M.audio.tick(); if (A.t <= 0) { Ms.fail('Se acabó el tiempo'); return; } }
    var okMode = (!st.pie || !p.veh) && (!st.conVeh || p.veh === A.veh) && (!A.def.enCoche || !!p.veh);
    if (st.t === 'coche') { if (p.veh && (st.moto || p.veh.type !== 'moto')) next(); else if (p.veh && !A.warn) { A.warn = 1; E.say(p.x, p.y, '¡En moto no cabemos todos!'); } }
    else if (st.t === 'subir') { if (p.veh === A.veh) next('¡Arranca, arranca!'); else if (G.time % 0.5 < dt) Ms.refresh(); }
    else if (st.t === 'ir') { if (okMode && Math.hypot(st.a[0] * T - p.x, st.a[1] * T - p.y) < (st.r || 46) + (p.veh ? 14 : 0)) next(st.dice); }
    else if (st.t === 'varios') {
      for (i = A.left.length - 1; i >= 0; i--) {
        var q = A.left[i];
        if (okMode && Math.hypot(q.a[0] * T - p.x, q.a[1] * T - p.y) < (st.r || 46) + (p.veh ? 14 : 0)) {
          A.left.splice(i, 1); E.float(p.x, p.y - 20, q.n, '#fff', true);
          if (st.dice) { E.say(p.x, p.y, st.dice[(st.pts.length - A.left.length - 1) % st.dice.length], 2.2); }
          if (st.pie && M.hud) M.hud.snap();
          if (A.left.length) { if (M.audio) M.audio.pick(); Ms.refresh(); } else { next(); return; }
        }
      }
    }
    else if (st.t === 'ruta') { var c = st.pts[A.k]; if (okMode && Math.hypot(c[0] * T - p.x, c[1] * T - p.y) < (st.r || 80)) { A.k++; if (A.k >= st.pts.length) next('¡Vuelta completa!'); else { if (M.audio) M.audio.pick(); Ms.refresh(); } } }
    else if (st.t === 'huir') { A.huirT += dt; if (A.huirT > 2.5 && G.wanted === 0) next('¡Ni rastro de ellos!'); }
  };
})();
