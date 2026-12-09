'use strict';
/* Extras: armas de broma, tienda de bromas, casas con garaje, mejoras del taller y vehículos especiales */
(function () {
  var G = M.G, E = M.E, VT = M.VT, map = null, X = M.X = { ui: null };
  var ARMAS = {
    huevo: { n: 'HUEVOS', pl: 'huevos de corral', max: 36, cd: 0.3 },
    aceite: { n: 'ACEITE', pl: 'garrafas de aceite', max: 20, cd: 0.6 },
    cohete: { n: 'COHETE', pl: 'cohetes de feria', max: 9 }
  }, ORDEN = ['huevo', 'aceite', 'cohete'];
  var TIENDA = [['huevo', 12, 20], ['aceite', 4, 30], ['cohete', 3, 45]];
  var CASAS = [{ n: 'Estudio interior', precio: 600, plazas: 2, d: 500 }, { n: 'Piso con garaje', precio: 2000, plazas: 4, d: 2800 }, { n: 'Casoplón', precio: 5000, plazas: 8, d: 6500 }];
  var MEJ = [{ k: 'm', n: 'Motor', d: 'más velocidad y aceleración' }, { k: 'r', n: 'Neumáticos', d: 'más agarre y giro' }, { k: 'b', n: 'Blindaje', d: 'aguanta más golpes' }], COSTE = [120, 250, 450];
  var VENTA = [['todoterreno', 700], ['motaza', 600], ['bus', 800], ['deportivo', 1500], ['tanque', 3000]];
  X.ARMAS = ARMAS; X.casas = {};
  /* Tres armas, las tres contra coches (nunca contra personas):
     huevos  -> le tapan el parabrisas al que reciba: hace eses hasta chocar
     aceite  -> charco detrás de ti: quien te persiga derrapa
     cohetes -> el coche sale por los aires y se queda ardiendo (el conductor salta a tiempo) */
  var KIT = { huevo: 12, aceite: 5, cohete: 3 };
  function kit() { for (var k in KIT) { if (k === 'cohete') G.rockets = Math.max(G.rockets || 0, KIT[k]); else G.mun[k] = Math.max(G.mun[k] || 0, KIT[k]); } }
  G.mun = {}; G.arma = 'huevo'; G.slicks = []; kit();

  /* ---------- Guardado ---------- */
  X.datos = function () { return { mun: G.mun, arma: G.arma, casas: X.casas }; };
  X.carga = function (s) {
    var m = s && s.mun ? s.mun : {}, viejas = (m.tomate || 0) + (m.confeti || 0) + (m.pompa || 0) + (m.bafle || 0);   // partidas de antes: sus armas se canjean por huevos
    G.mun = { huevo: Math.min(ARMAS.huevo.max, (m.huevo || 0) + viejas), aceite: Math.min(ARMAS.aceite.max, m.aceite || 0) };
    if (!s || s.kit !== 2) kit();
    G.arma = s && s.arma && ARMAS[s.arma] ? s.arma : 'huevo'; X.casas = s && s.casas ? s.casas : {}; pinta();
  };
  function guarda() { if (M.game) M.game.save(); }
  function flash(t) { if (M.hud) M.hud.flash(t); }
  function son(k, a) { var A = M.audio; if (A && A[k]) A[k](a); }

  /* ---------- Armas ---------- */
  function tiene(k) { return k === 'cohete' ? G.rockets > 0 : (G.mun[k] || 0) > 0; }
  function cuantas(k) { return k === 'cohete' ? G.rockets : (G.mun[k] || 0); }
  function suma(k, n) { if (k === 'cohete') G.rockets = Math.min(ARMAS[k].max, (G.rockets || 0) + n); else G.mun[k] = Math.min(ARMAS[k].max, (G.mun[k] || 0) + n); }
  function actual() {
    if (M.mis && M.mis.pide && M.mis.pide() === 'cohete' && G.rockets > 0) return 'cohete';   // la misión manda
    if (tiene(G.arma)) return G.arma;
    for (var i = 0; i < ORDEN.length; i++) if (tiene(ORDEN[i])) { G.arma = ORDEN[i]; return G.arma; }
    return null;
  }
  X.otra = function () {
    var i = ORDEN.indexOf(G.arma), k;
    for (k = 1; k <= ORDEN.length; k++) { var o = ORDEN[(i + k) % ORDEN.length]; if (tiene(o)) { G.arma = o; flash(ARMAS[o].n + ' ×' + cuantas(o)); son('tick'); return; } }
  };
  X.hud = function () {
    var p = G.player, v = p && p.veh, n = 0, i;
    if (v && v.type === 'tanque') return { lab: 'SALVA', sub: '∞', multi: false };
    var k = actual(); if (!k) return null;
    for (i = 0; i < ORDEN.length; i++) if (tiene(ORDEN[i])) n++;
    return { lab: ARMAS[k].n, sub: '×' + cuantas(k), multi: n > 1 };
  };
  function boca(d) { var p = G.player, v = p.veh, a = v ? v.a : p.a, l = (v ? v.vt.L / 2 : 2) + d; return { a: a, x: p.x + Math.cos(a) * l, y: p.y + Math.sin(a) * l, vf: v ? Math.max(0, v.speed) : 0 }; }
  function tiro(k, sp, life) { var b = boca(10); G.shots.push({ k: k, mine: true, x: b.x, y: b.y, a: b.a, vx: Math.cos(b.a) * (sp + b.vf), vy: Math.sin(b.a) * (sp + b.vf), life: life }); }
  X.fire = function () {
    var p = G.player, v = p.veh; if ((G.fireT || 0) > 0) return;
    if (v && v.type === 'tanque') {           // salva de fogueo: asusta y aparta coches, como los cohetes
      G.fireT = 1.1; tiro('bola', 640, 0.85); v.vx -= Math.cos(v.a) * 70; v.vy -= Math.sin(v.a) * 70; G.shake = Math.max(G.shake, 0.5); son('shot', true); return;
    }
    var k = actual(); if (!k) return;
    if (k === 'cohete') { G.rockets--; G.fireT = 0.45; tiro('cohete', 620, 1.25); son('shot', true); return; }
    G.mun[k]--; G.fireT = ARMAS[k].cd;
    if (k === 'huevo') { tiro('huevo', 540, 0.9); son('shot', false); }
    else if (k === 'aceite') aceite();
    if (!tiene(k)) actual();
  };
  E.fire = X.fire;

  function mio(v) { return v === G.player.veh; }
  function deVel(v) { if (v.ai === 'traffic' || v.ai === 'police') { v.vx = Math.cos(v.a) * v.speed; v.vy = Math.sin(v.a) * v.speed; } }
  function aceite() {
    var p = G.player, v = p.veh, a = v ? v.a : p.a, d = v ? v.vt.L / 2 + 22 : 18;
    G.slicks.push({ x: p.x - Math.cos(a) * d, y: p.y - Math.sin(a) * d, r: 42, t: 18, rot: Math.random() * 6.28 });
    if (G.slicks.length > 12) G.slicks.shift();
    E.float(p.x, p.y - 26, 'Aceite de oliva virgen extra', '#c9b03a'); son('splash');
  }
  /* Impacto de los proyectiles propios (lo llama la simulación) */
  X.impacto = function (s, v) {
    var i;
    if (s.k === 'bola') { E.explode(s.x, s.y, 128, true); return true; }
    if (s.k === 'huevo') {
      for (i = 0; i < 10; i++) { var a = Math.random() * 6.28, sp = 40 + Math.random() * 150; E.part(s.x, s.y, 3 + Math.random() * 3, i % 3 ? '#fdfaf0' : '#f4b400', 0.4 + Math.random() * 0.3, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, al: 0.95 }); }
      E.pow(s.x, s.y - 16, '¡CHOF!', '#f4b400'); son('splash');
      if (v && !v.wreck) {
        v.mancha = { c: 'huevo', t: 16 };
        if ((v.ai === 'police' || v.ai === 'traffic') && !v.ciego) {
          E.cegar(v); G.stats.huevazos = (G.stats.huevazos || 0) + 1;
          E.say(v.x, v.y, M.pick(v.ai === 'police' ? ['¡El parabrisas!', '¡No veo nada!', '¡Central, me han hecho una tortilla!'] : ['¡Recién lavado!', '¡Que no veo!', '¡Mi coche!']));
          E.liada(6, v.ai === 'police' ? 4 : 7, s.x, s.y, 'huevazo');
        }
      }
      for (i = 0; i < G.peds.length; i++) { var q = G.peds[i], qx = q.x - s.x, qy = q.y - s.y, qd = Math.hypot(qx, qy); if (qd < 46 && q.jump <= 0 && !q.fijo) { qd = qd || 1; E.jumpPed(q, qx / qd, qy / qd, '¡Casi me da!'); break; } }
      return true;
    }
    return false;
  };
  X.caja = function (p) {
    var k = Math.random() < 0.6 ? 'huevo' : 'aceite', n = k === 'huevo' ? 6 : 3;
    suma('cohete', 2); suma(k, n); if (!tiene(G.arma)) G.arma = 'cohete';
    E.float(p.x, p.y - 24, '+2 cohetes · +' + n + ' ' + ARMAS[k].pl, '#ffd60a', true);
  };

  X.update = function (dt) {
    var i, j, p = G.player;
    for (i = G.slicks.length - 1; i >= 0; i--) {
      var s = G.slicks[i]; s.t -= dt; if (s.t <= 0) { G.slicks.splice(i, 1); continue; }
      for (j = 0; j < G.vehicles.length; j++) {
        var v = G.vehicles[j]; if (mio(v) || v.wreck || (v.resb || 0) > G.time || v.ai === 'parked' || !v.ai) continue;
        if (Math.abs(v.x - s.x) > s.r + 20 || Math.abs(v.y - s.y) > s.r + 20 || Math.hypot(v.x - s.x, v.y - s.y) > s.r + v.vt.W * 0.4 || Math.abs(v.speed) < 50) continue;
        v.resb = G.time + 3; deVel(v); v.spin = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 3); v.stun = Math.max(v.stun, v.ai === 'police' ? 2.4 : 1.7); v.patina = 1.5;
        E.pow(v.x, v.y - 24, '¡FIUUU!', '#c9b03a'); if (v.ai === 'police') { E.say(v.x, v.y, M.pick(['¡Que patinoooo!', '¡Esto resbala!', '¡Aceite en la calzada!'])); E.liada(6, 0, v.x, v.y, 'patinazo policial'); }
      }
    }
    for (j = 0; j < G.vehicles.length; j++) {
      var w = G.vehicles[j];
      if (w.patina > 0) { w.patina -= dt; if (w.ai === 'police') { w.a += w.spin * dt * 0.8; w.x += w.vx * dt * 0.6; w.y += w.vy * dt * 0.6; w.vx *= 0.97; w.vy *= 0.97; w.speed = 0; } }
      if (w.vuela) {   // cohetazo: el coche sube dando vueltas y cae a plomo
        w.z = (w.z || 0) + w.vz * dt; w.vz -= 760 * dt; w.a += (w.giro || 0) * dt;
        if (w.z <= 0 && w.vz < 0) { w.z = 0; w.vz = 0; w.vuela = 0; w.spin *= 0.25; G.shake = Math.max(G.shake, 0.55); son('bump', 0.7); E.pow(w.x, w.y - 30, '¡CATAPLÁN!', '#ff5a2a'); for (var c = 0; c < 6; c++) E.part(w.x + (Math.random() - 0.5) * 30, w.y + (Math.random() - 0.5) * 30, 9 + Math.random() * 8, '#3a3a40', 0.8, { vy: -20, grow: 1.3, al: 0.6 }); }
      }
      if (w.fuego > 0) {   // arde un rato; luego solo humea
        w.fuego -= dt;
        if (Math.random() < dt * 16 && M.R.inView(w.x, w.y, 60)) { var fa = Math.random() * 6.28, fd = Math.random() * w.vt.W * 0.45, gr = Math.random() < 0.35; E.part(w.x + Math.cos(fa) * fd, w.y + Math.sin(fa) * fd, gr ? 11 + Math.random() * 5 : 5 + Math.random() * 4, Math.random() < 0.5 ? '#ff9d2e' : Math.random() < 0.5 ? '#ffd23f' : '#ff5a1f', 0.35 + Math.random() * 0.3, { vy: -34 - Math.random() * 30, vx: (Math.random() - 0.5) * 24, grow: 0.5, al: 0.9, z: (w.z || 0) + 10 }); }
      }
      if (w.mancha) { w.mancha.t -= dt; if (w.mancha.t <= 0) w.mancha = null; }
    }
    if (p.veh && p.veh.up && !p.veh.upOk) X.aplica(p.veh);
  };

  /* ---------- Dibujo (vista aérea) ---------- */
  X.drawSuelo = function (g, inView) {
    for (var i = 0; i < G.slicks.length; i++) {
      var s = G.slicks[i]; if (!inView(s.x, s.y, 50)) continue;
      g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.globalAlpha = Math.min(1, s.t / 2) * 0.85;
      g.fillStyle = '#b8a02a'; g.beginPath(); g.ellipse(0, 0, s.r, s.r * 0.72, 0, 0, 7); g.fill();
      g.fillStyle = '#e6d45a'; g.beginPath(); g.ellipse(-s.r * 0.25, -s.r * 0.18, s.r * 0.42, s.r * 0.24, 0.4, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(s.r * 0.2, -s.r * 0.3, s.r * 0.16, s.r * 0.07, -0.3, 0, 7); g.fill();
      g.restore();
    }
  };
  X.drawShot = function (g, s) {
    if (s.k === 'huevo') { g.rotate(G.time * 14); g.fillStyle = '#14162b'; g.beginPath(); g.ellipse(0, 0, 7.2, 5.6, 0, 0, 7); g.fill(); g.fillStyle = '#fdf6e3'; g.beginPath(); g.ellipse(0, 0, 5.8, 4.3, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(-1.8, -1.4, 1.3, 0, 7); g.fill(); return true; }
    if (s.k === 'bola') { g.fillStyle = '#2b2f22'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,200,60,.6)'; g.fillRect(-22, -2.2, 16, 4.4); return true; }
    return false;
  };
  X.drawVeh = function (g, v) {   // en coordenadas del coche
    var vt = v.vt, i, m = v.mancha;
    if (m) {   // huevo estrellado en el parabrisas
      g.globalAlpha = Math.min(1, m.t / 3);
      g.fillStyle = '#fdfaf0'; g.beginPath(); g.ellipse(vt.L * 0.17, 0, vt.L * 0.15, vt.W * 0.4, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(vt.L * 0.05, vt.W * 0.26, 3.4, 0, 7); g.arc(vt.L * 0.3, -vt.W * 0.24, 2.6, 0, 7); g.arc(vt.L * 0.29, vt.W * 0.2, 2, 0, 7); g.fill();
      g.fillStyle = '#f4b400'; g.beginPath(); g.arc(vt.L * 0.16, -vt.W * 0.1, 3, 0, 7); g.arc(vt.L * 0.2, vt.W * 0.16, 2.4, 0, 7); g.fill();
      g.globalAlpha = 1;
    }
  };

  /* ---------- Mejoras ---------- */
  X.aplica = function (v) {
    var u = v.up, b = VT[v.type]; v.upOk = 1; if (!u) { v.vt = b; return; }
    var t = Object.create(b); t.max = b.max * (1 + 0.09 * (u.m || 0)); t.acc = b.acc * (1 + 0.14 * (u.m || 0)); t.grip = b.grip * (1 + 0.1 * (u.r || 0)); t.turn = b.turn * (1 + 0.05 * (u.r || 0)); v.vt = t;
  };
  function resumen(u) { return u && (u.m || u.r || u.b) ? 'Motor ' + (u.m || 0) + ' · Neumáticos ' + (u.r || 0) + ' · Blindaje ' + (u.b || 0) : 'de serie'; }
  function mejoras(q) {
    var v = G.player.veh; if (!v) return; var u = v.up || {};
    var ops = MEJ.map(function (m) { var n = u[m.k] || 0; return n >= 3 ? { txt: m.n + ' al máximo', sub: 'nivel 3', dis: true } : { txt: m.n + ' nivel ' + (n + 1), sub: COSTE[n] + ' € · ' + m.d, dis: G.money < COSTE[n] }; });
    ops.push({ txt: 'Volver', sec: 1 });
    X.ui.menu({ icon: '🛠️', col: '#5a5f6a', titulo: 'Mejorar: ' + v.vt.nombre, quien: resumen(u), txt: '«Las mejoras van con el coche. Guárdalo en el garaje de tu casa o las pierdes con él.»', pie: 'Tienes ' + G.money + ' €', ops: ops },
      function (i) {
        if (i >= MEJ.length) return X.ui.offer(q);
        var m = MEJ[i], n = u[m.k] || 0; G.money -= COSTE[n]; u[m.k] = n + 1; v.up = u; v.keep = true; X.aplica(v); flash(m.n + ' nivel ' + (n + 1)); son('pick'); guarda(); mejoras(q);
      });
  }
  function nuevoCoche(t, col, cerca) {   // aparca un vehículo nuevo junto a `cerca` y sube al jugador
    var p = G.player, old = p.veh, a = old ? old.a : (cerca.a || 0), x = cerca.x, y = cerca.y, L = VT[t].L, k, d;
    if (old) { E.exitVeh(true); old.keep = true; for (k = 0; k < 4; k++) { d = (k % 2 ? -1 : 1) * (old.vt.L / 2 + L / 2 + 16 + (k > 1 ? 40 : 0)); x = old.x + Math.cos(a) * d; y = old.y + Math.sin(a) * d; if (!map.solidAt(x, y)) break; } }
    var v = E.mkVeh(t, x, y, a, col || (t === 'tanque' ? '#6f8f3d' : undefined)); v.ai = 'parked'; v.keep = true; v.mine = true;
    E.enterVeh(v); return v;
  }
  function compra(q) {
    var ops = VENTA.map(function (o) { return { txt: VT[o[0]].nombre, sub: o[1] + ' €', dis: G.money < o[1] }; }); ops.push({ txt: 'Volver', sec: 1 });
    X.ui.menu({ icon: '🚗', col: '#5a5f6a', titulo: 'Vehículos de ocasión', quien: 'Un solo dueño. O varios, quién sabe', txt: '«El tanque es de un desfile que se canceló. Dispara salvas de fogueo y no le entra un arañazo.»', pie: 'Tienes ' + G.money + ' €', lista: 1, ops: ops },
      function (i) {
        if (i >= VENTA.length) return X.ui.offer(q);
        var o = VENTA[i]; G.money -= o[1]; nuevoCoche(o[0], null, q); G.stats.comprados = (G.stats.comprados || 0) + 1; flash('¡' + VT[o[0]].nombre + ' para ti! Guárdalo en tu garaje'); son('jingle', true); guarda();
      });
  }
  X.tallerOps = function () { return [{ txt: 'Mejorar el coche', sub: 'motor, neumáticos, blindaje' }, { txt: 'Comprar vehículo', sub: 'bus, tanque…' }]; };
  X.taller = function (k, q) { if (k === 0) mejoras(q); else compra(q); };

  /* ---------- Tienda de bromas ---------- */
  function tienda(q) {
    var ops = TIENDA.map(function (o) { var a = ARMAS[o[0]], lleno = cuantas(o[0]) >= a.max; return { txt: a.pl.charAt(0).toUpperCase() + a.pl.slice(1) + ' ×' + o[1], sub: lleno ? 'no te caben más' : o[2] + ' € · tienes ' + cuantas(o[0]), dis: lleno || G.money < o[2] }; });
    ops.push({ txt: 'Nada más, gracias', sec: 1 });
    X.ui.menu({ icon: '🎭', col: '#9b4fd0', titulo: 'Tienda de bromas', quien: 'Artículos de fiesta y disgustos varios', txt: '«Todo homologado: mancha, resbala y hace ruido, pero no hace daño a nadie.»', pie: 'Tienes ' + G.money + ' €', lista: 1, ops: ops },
      function (i) {
        if (i >= TIENDA.length) return;
        var o = TIENDA[i]; G.money -= o[2]; suma(o[0], o[1]); G.arma = o[0]; son('pick'); guarda(); tienda(q);
      });
  }

  /* ---------- Casas con garaje ---------- */
  function clave(c) { return X.ciudad + ':' + c.i; }
  function pinta() { if (map && map.casas) map.casas.forEach(function (c) { if (c.spr) c.spr.key = X.casas[clave(c)] ? 'casaMia' : 'casa'; }); }
  function casa(q) {
    var c = q.casa, k = clave(c), mia = X.casas[k], p = G.player, v = p.veh, ops = [], acc = [];
    if (!mia) {
      X.ui.menu({ icon: '🏠', col: '#2f7fe0', titulo: c.n, quien: 'Se vende · garaje de ' + c.plazas + ' plazas', txt: '«Exterior, luminoso a ratos y con garaje. Los coches que guardes aquí, con sus mejoras, te esperan siempre.»', pie: 'Tienes ' + G.money + ' €',
        ops: [{ txt: 'Comprar', sub: c.precio + ' €', dis: G.money < c.precio }, { txt: 'Ahora no', sec: 1 }] },
        function (i) { if (i !== 0) return; G.money -= c.precio; X.casas[k] = { coches: [] }; pinta(); G.likes += 100; if (M.hud.big) M.hud.big('¡CASA PROPIA!', c.n + ' · garaje de ' + c.plazas + ' plazas', 'bien'); son('jingle', true); if (M.mis) M.mis.refresh(); guarda(); });
      return;
    }
    var mision = M.mis && M.mis.active && M.mis.active.veh === v;
    if (v) { ops.push({ txt: 'Guardar ' + v.vt.nombre, sub: mision ? 'es de la misión' : mia.coches.length >= c.plazas ? 'garaje lleno' : resumen(v.up), dis: mision || mia.coches.length >= c.plazas || v.type === 'poli' }); acc.push(['g']); }
    mia.coches.forEach(function (o, j) { ops.push({ txt: 'Sacar ' + VT[o.t].nombre, sub: resumen(o.up), dot: o.col || undefined }); acc.push(['s', j]); });
    if (G.wanted > 0) { ops.push({ txt: 'Esconderte en casa', sub: 'la policía te pierde la pista' }); acc.push(['e']); }
    ops.push({ txt: 'Salir', sec: 1 }); acc.push(['x']);
    X.ui.menu({ icon: '🏠', col: '#2f7fe0', titulo: c.n, quien: 'Tu casa · garaje ' + mia.coches.length + '/' + c.plazas, txt: mia.coches.length || v ? '' : 'El garaje está vacío. Ven con un coche para guardarlo.', lista: ops.length > 4, ops: ops },
      function (i) {
        var a = acc[i]; if (!a || a[0] === 'x') return;
        if (a[0] === 'g') { mia.coches.push({ t: v.type, col: v.col, up: v.up || null, hp: Math.max(40, Math.round(v.hp)) }); E.exitVeh(true); E.removeVeh(v); flash(VT[v.type].nombre + ' guardado en el garaje'); son('door'); }
        else if (a[0] === 's') { var o = mia.coches.splice(a[1], 1)[0], n = nuevoCoche(o.t, o.col, q); n.hp = o.hp || 100; if (o.up) { n.up = o.up; X.aplica(n); } flash('Sacas el ' + VT[o.t].nombre.toLowerCase()); }
        else if (a[0] === 'e') { G.heat = 0; G.wanted = 0; flash('Persianas bajadas. Aquí no vive nadie'); son('door'); }
        guarda();
      });
  }
  X.oferta = function (q) {
    if (q.tipo === 'casa') { casa(q); return true; }
    if (q.tipo === 'tienda') { tienda(q); return true; }
    return false;
  };

  /* ---------- Colocación en el mapa ---------- */
  function norte(e) {   // punto del bordillo que queda «arriba» en pantalla, para que el edificio no tape la calle
    var q = map.edgePos(e, e.len / 2), nx = -q.ty, ny = q.tx; if (ny > 0) { nx = -nx; ny = -ny; }
    var off = e.w + (e.sw || 8) + 8; return { x: q.x, y: q.y, sx: q.x + nx * off, sy: q.y + ny * off, a: Math.atan2(q.ty, q.tx), llano: Math.abs(q.tx) };
  }
  (M.onMap = M.onMap || []).push(function () {
    map = M.map; map.casas = []; map.tiendas = [];
    var ini = map.inicio, cs = [], ts = [], usados = [];
    map.edges.forEach(function (e) {
      if (e.tun || e.rb || e.peat || e.dual || e.len < 240 || e.cls < 2 || e.cls > 4) return;
      var m = e.id % 3; if (m === 0) return;   // esas calles son de los talleres
      var n = norte(e); if (n.llano < 0.55) return; n.e = e; n.d = Math.hypot(n.x - ini.x, n.y - ini.y);
      if (m === 2 && e.cls >= 3) cs.push(n); else if (m === 1) ts.push(n);
    });
    cs.sort(function (a, b) { return a.d - b.d; });
    CASAS.forEach(function (def, i) {
      var c = null, j;
      for (j = 0; j < cs.length; j++) if (cs[j].d >= def.d && usados.indexOf(cs[j]) < 0) { c = cs[j]; break; }
      if (!c) for (j = cs.length - 1; j >= 0; j--) if (usados.indexOf(cs[j]) < 0) { c = cs[j]; break; }
      if (!c) return; usados.push(c);
      var spr = { key: 'casa', x: c.sx, y: c.sy, r: 0, sc: 1.25 }; map.addSprite(spr); map.clearAt({ x: c.sx, y: c.sy }); map.clearAt(c);
      map.casas.push({ i: i, n: def.n + ' en ' + map.barrioAt(c.x, c.y), precio: def.precio, plazas: def.plazas, x: c.x, y: c.y, a: c.a, r: c.e.w + 10, spr: spr });
    });
    map.spread(ts, map.ciu.nTiendas || 8, [{ x: ini.x - 600, y: ini.y + 300 }]).forEach(function (t) {
      map.addSprite({ key: 'bromas', x: t.sx, y: t.sy, r: 0, sc: 1.2 }); map.clearAt({ x: t.sx, y: t.sy }); map.clearAt(t);
      map.tiendas.push({ x: t.x, y: t.y, r: t.e.w + 10 });
    });
    map.bucket(); pinta();
  });
})();
