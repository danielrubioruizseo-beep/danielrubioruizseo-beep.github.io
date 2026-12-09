'use strict';
/* Entidades y simulación: vehículos, tráfico, peatones, mobiliario, policía */
(function () {
  var T = M.T, map = null, VT = M.VT, A = M.art, TL = M.TILE;
  (M.onMap = M.onMap || []).push(function () { map = M.map; HIST = {}; });
  var G = M.G = {
    time: 0, vehicles: [], peds: [], props: [], pigeons: [], bubbles: [], floats: [], markers: [], gps: null,
    cam: { x: 0, y: 0, zoom: 1.5, vx: 0, vy: 0 }, player: null, heat: 0, wanted: 0, seen: 0, money: 0, likes: 0,
    combo: 0, comboT: 0, fade: 0, hint: null, boot: true, bustT: 0, shake: 0, stats: {},
    shots: [], parts: [], helis: [], pickups: [], rockets: 0, ayuda: true, view3d: false, guiado: true, gpsAuto: false, nav: null
  };
  var E = M.E = {}, uid = 0, activeSec = {}, lastSay = -9, CA = new Float32Array(6), CB = new Float32Array(6), res = { x: 0, y: 0 }, airW = false;

  var FR = {
    dodge: ['¡Pero tú estás tonto!', '¡Que te veo, majo!', '¡Chalao!', '¡Habrase visto!', '¡Anda y que te ondulen!', '¡Mira por dónde vas, pichón!', '¡Qué barbaridad!', '¡Serás melón!', '¡Me cachis en la mar!', '¡Ojo, chaval!', '¡Vaya tela!', '¡Ni que fueras piloto!', '¡Que esto no es Montmeló!', '¡Por la acera no, alma de cántaro!'],
    bump: ['¡Que es de renting!', '¡El parte, el parte!', '¡Que lo acabo de lavar!', '¡Pero niño!', '¡Como venga mi cuñado...!', '¡Tú el carné, ¿en una tómbola?', '¡Mi retrovisor!'],
    eject: ['¡Eh, que ese es mi coche!', '¡Que tengo la compra dentro!', '¡Devuélvemelo con gasolina!', '¡Que es prestado, dice!', '¡Mamá, me lo han cogido otra vez!'],
    guiri: ['Oh my God!', 'Where is the paella?', 'So typical!', 'Olé!', 'Sangria, please!', 'Amazing!'],
    poli: ['¡Alto ahí, figura!', '¡Documentación!', '¡Para, hombre, para!', '¡Que te veo!', '¡Arrímese a la derecha!'],
    honk: ['¡Que ya voy!', '¡Qué prisas!', '¡Pita, pita, que no me muevo!', '¡Tranqui, campeón!']
  };
  E.FR = FR;
  function say(x, y, t, life) {
    if (G.time - lastSay < 0.45 || G.bubbles.length > 4) return;
    lastSay = G.time; G.bubbles.push({ x: x, y: y, t: t, life: life || 1.9 });
  }
  function float(x, y, t, col, big) { G.floats.push({ x: x, y: y, t: t, col: col, big: big, life: 1.3 }); }
  E.say = say; E.float = float; E.removeVeh = function (v) { removeVeh(v); };

  /* ---------- Colisión con el mundo ---------- */
  function pushOut(cx, cy, r) { // saca un círculo de las paredes siguiendo la forma real de la calle
    var px = 0, py = 0, it, i;
    for (it = 0; it < 2; it++) {
      var x = cx + px, y = cy + py, d = map.sdfAt(x, y);
      if (d <= -r) break;
      if (airW && map.tileAt(x, y) === TL.W) break;
      var gx = map.sdfAt(x + 7, y) - map.sdfAt(x - 7, y), gy = map.sdfAt(x, y + 7) - map.sdfAt(x, y - 7), gl = Math.hypot(gx, gy);
      if (gl < 0.02) break;
      var pen = Math.min(d + r, 40); px -= gx / gl * pen; py -= gy / gl * pen;
    }
    var sx = Math.floor(cx / map.CH), sy = Math.floor(cy / map.CH), fx = cx / map.CH - sx, fy = cy / map.CH - sy, ax = fx < 0.1 ? -1 : fx > 0.9 ? 1 : 0, ay = fy < 0.1 ? -1 : fy > 0.9 ? 1 : 0;
    for (var qy = Math.min(0, ay); qy <= Math.max(0, ay); qy++) for (var qx = Math.min(0, ax); qx <= Math.max(0, ax); qx++) {
      var sc = map.secAt(sx + qx, sy + qy); if (!sc) continue;
      var st = sc.statics;
      for (i = 0; i < st.length; i++) {
        var o = st[i], ex = cx + px - o.x, ey = cy + py - o.y, rr = r + o.r, e2 = ex * ex + ey * ey;
        if (e2 < rr * rr && e2 > 1e-6) { var e = Math.sqrt(e2), g2 = (rr - e) / e; px += ex * g2; py += ey * g2; }
      }
    }
    res.x = px; res.y = py; return px !== 0 || py !== 0;
  }
  E.pushOut = pushOut; E.pushRes = function () { return res; };
  function circles(v, out) {
    var c = Math.cos(v.a), s = Math.sin(v.a), h = v.half;
    out[0] = v.x - c * h; out[1] = v.y - s * h; out[2] = v.x; out[3] = v.y; out[4] = v.x + c * h; out[5] = v.y + s * h;
  }
  function collideWorld(v) {
    circles(v, CA);
    var tx = 0, ty = 0, hit = 0;
    for (var i = 0; i < 3; i++) {
      if (!pushOut(CA[i * 2] + tx, CA[i * 2 + 1] + ty, v.r)) continue;
      var d = Math.hypot(res.x, res.y); if (!d) continue; var nx = res.x / d, ny = res.y / d, vn = v.vx * nx + v.vy * ny;
      tx += res.x; ty += res.y;
      if (vn < 0) { v.vx -= 1.22 * vn * nx; v.vy -= 1.22 * vn * ny; if (-vn > hit) hit = -vn; }
      var ox = CA[i * 2] - v.x, oy = CA[i * 2 + 1] - v.y;
      v.a += M.clamp((ox * res.y - oy * res.x) * 0.0024, -0.07, 0.07);
    }
    v.x += tx; v.y += ty;
    return hit;
  }

  /* ---------- Vehículos ---------- */
  function mkVeh(type, x, y, a, col) {
    var vt = VT[type];
    var v = { id: ++uid, type: type, vt: vt, col: col || (type === 'taxi' || type === 'poli' || type === 'bus' || type === 'limusina' ? null : M.pick(A.carColors)), x: x, y: y, a: a, vx: 0, vy: 0, spin: 0, speed: 0,
      ai: null, driver: false, stun: 0, hp: 100, z: 0, vz: 0, r: vt.W * 0.55, half: vt.L / 2 - vt.W * 0.45, sec: -1, wps: null, block: 0, ghost: 0, honkT: 0 };
    if (type === 'furgo' && !col) v.col = M.pick(['#f1efe8', '#dcdcd6', '#8a8f98', '#2e6fb7', '#e0a020']);
    if (type === 'limusina') v.col = null;
    G.vehicles.push(v); return v;
  }
  E.mkVeh = mkVeh;
  function removeVeh(v) { var i = G.vehicles.indexOf(v); if (i >= 0) G.vehicles.splice(i, 1); }
  E.removeVeh = removeVeh;
  var TRAF = ['compacto', 'compacto', 'compacto', 'compacto', 'berlina', 'berlina', 'berlina', 'taxi', 'taxi', 'taxi', 'furgo', 'furgo', 'moto', 'moto', 'motaza', 'bus', 'deportivo', 'descapotable', 'todoterreno', 'todoterreno', 'pickup', 'clasico', 'camion', 'limusina', 'poli'];
  function cruise(e) { return [300, 230, 200, 180, 150, 150, 90][e.cls] || 150; }
  function planNext(v) {
    var e = v.edge, N = v.dir > 0 ? e.b : e.a, q0 = map.edgePos(e, v.dir > 0 ? e.len : 0), inA = Math.atan2(q0.ty * v.dir, q0.tx * v.dir), opts = [], tot = 0, i;
    for (i = 0; i < N.edges.length; i++) {
      var o = N.edges[i]; if (o === e || o.peat) continue;
      var d2 = o.a === N ? 1 : -1; if (o.oneway && d2 < 0) continue;
      var q = map.edgePos(o, d2 > 0 ? 0 : o.len), w = 1 + 2.2 * Math.max(0, Math.cos(M.angDiff(inA, Math.atan2(q.ty * d2, q.tx * d2))));
      if (o.name && o.name === e.name) w *= 1.5; if (e.cls === 0 && o.cls === 0) w *= 3; if (v.vt.L > 80 && o.cls >= 4) w *= 0.25;
      opts.push({ e: o, d: d2, w: w }); tot += w;
    }
    if (!opts.length) { if (e.oneway) { v.dead = true; return; } opts.push({ e: e, d: -v.dir, w: 1 }); tot = 1; }
    var r = Math.random() * tot, pick = opts[0];
    for (i = 0; i < opts.length; i++) { r -= opts[i].w; if (r <= 0) { pick = opts[i]; break; } }
    var l2 = Math.min(v.lane, pick.e.lanes - 1); if (pick.e.lanes > 1 && e.lanes === 1) l2 = (Math.random() * pick.e.lanes) | 0;
    v.wps = (pick.e === e ? [] : map.connector(N, e, v.dir, v.lane, pick.e, pick.d, l2)).concat(map.lanePath(pick.e, pick.d, l2));
    v.edge = pick.e; v.dir = pick.d; v.lane = l2; v.cruise = cruise(pick.e) * v.temper;
  }
  function spawnTraffic(e, t, fwd, type) {
    var dir = e.oneway ? 1 : (fwd ? 1 : -1), lane = (Math.random() * e.lanes) | 0, s = t * e.len, q = map.lanePoint(e, s, dir, lane);
    for (var i = 0; i < G.vehicles.length; i++) { var o = G.vehicles[i]; if (Math.abs(o.x - q.x) < 120 && Math.abs(o.y - q.y) < 120) return null; }
    var v = mkVeh(type || M.pick(TRAF), q.x, q.y, Math.atan2(q.ty, q.tx));
    v.ai = 'traffic'; v.driver = true; v.edge = e; v.dir = dir; v.lane = lane;
    v.temper = 0.85 + Math.random() * 0.3; v.cruise = cruise(e) * v.temper; v.speed = v.cruise * 0.8; v.wps = map.lanePath(e, dir, lane, s);
    v.rider = M.pick(['#30343c', '#d0473a', '#2e6fb7', '#3f9b55']); v.helmet = M.pick(['#e8e8e8', '#222', '#d0352c', '#f2c230']);
    return v;
  }
  E.spawnTraffic = spawnTraffic;

  function sense(v, look) { // distancia libre por delante
    var c = Math.cos(v.a), s = Math.sin(v.a), best = 1e9, i, p = G.player;
    for (i = 0; i < G.vehicles.length; i++) {
      var o = G.vehicles[i]; if (o === v) continue;
      var dx = o.x - v.x, dy = o.y - v.y; if (Math.abs(dx) > look + 60 || Math.abs(dy) > look + 60) continue;
      var f = dx * c + dy * s; if (f <= 0) continue;
      var lat = Math.abs(-dx * s + dy * c), da = o.a - v.a, ext = Math.abs(Math.cos(da)) * o.vt.L / 2 + Math.abs(Math.sin(da)) * o.vt.W / 2;
      var wext = Math.abs(Math.sin(da)) * o.vt.L / 2 + Math.abs(Math.cos(da)) * o.vt.W / 2;
      if (lat > v.vt.W / 2 + wext + (o.ai === 'parked' && !o.vx && !o.vy ? -7 : 3)) continue;   // los aparcados junto al bordillo no cortan el carril
      if (v.ghost > 0 && o !== p.veh) continue;
      var gap = f - ext - v.vt.L / 2; if (gap < best) { best = gap; v.blocker = o; }
    }
    if (!p.veh) {
      var px = p.x - v.x, py = p.y - v.y, pf = px * c + py * s;
      if (pf > 0 && Math.abs(-px * s + py * c) < v.vt.W / 2 + 10) { var pg = pf - 8 - v.vt.L / 2; if (pg < best) { best = pg; v.blocker = p; } }
    }
    return best;
  }

  function updTraffic(v, dt) {
    if (v.ciego) return ciego(v, dt);
    if (v.stun > 0) {
      v.stun -= dt; v.x += v.vx * dt; v.y += v.vy * dt; v.a += v.spin * dt;
      var k = Math.exp(-2.6 * dt); v.vx *= k; v.vy *= k; v.spin *= Math.exp(-3.5 * dt); v.speed = 0;
      collideWorld(v); return;
    }
    if (v.backT > 0) {   // cede el paso al jugador dando un poco de marcha atrás
      v.backT -= dt; v.speed = 0; v.x -= Math.cos(v.a) * 75 * dt; v.y -= Math.sin(v.a) * 75 * dt; v.vx = v.vy = 0; return;
    }
    if (v.backCd > 0) v.backCd -= dt;
    if (v.asideCd > 0) v.asideCd -= dt;
    if (v.aside > 0) {   // apartado: se echa a su derecha y espera a que pase el jugador
      v.aside -= dt; v.speed = 0; v.vx = v.vy = 0;
      if (v.aside > 1.4) { v.x -= Math.sin(v.a) * map.side * 48 * dt; v.y += Math.cos(v.a) * map.side * 48 * dt; }
      return;
    }
    if (!v.wps.length) planNext(v);
    if (v.dead || !v.wps.length) { removeVeh(v); return; }
    var wp = v.wps[0], dx = wp.x - v.x, dy = wp.y - v.y, d = Math.hypot(dx, dy);
    if (d < 12 + v.speed * dt * 1.5) { v.wps.shift(); if (!v.wps.length) planNext(v); if (v.dead || !v.wps.length) { removeVeh(v); return; } wp = v.wps[0]; dx = wp.x - v.x; dy = wp.y - v.y; d = Math.hypot(dx, dy); }
    var diff = M.angDiff(v.a, Math.atan2(dy, dx)), target = wp.slow ? Math.min(v.cruise, 115) : v.cruise;
    if (Math.abs(diff) > 0.5) target = Math.min(target, 85);
    var look = 30 + v.speed * 0.75 + v.vt.L / 2, gap = sense(v, look);
    if (gap < look) { target = gap < 16 ? 0 : Math.min(target, gap * 2.1); }
    if (target === 0 && v.speed < 4) {
      v.block += dt;
      if (v.block > 2.2 && v.honkT <= 0 && R_inView(v)) { v.honkT = 2.5 + Math.random() * 3; if (M.audio) M.audio.honk(0.25, v); }
      if (v.block > 6) { v.ghost = 2.5; v.block = 0; }
      if (v.blocker === G.player.veh && v.block > 0.35 && Math.cos(v.a - v.blocker.a) < -0.4 && !(v.asideCd > 0) && Math.abs(v.blocker.speed) > 45) { v.aside = 2.1; v.asideCd = 6; v.block = 0; if (R_inView(v) && M.audio) M.audio.honk(0.3, v); }   // viene de frente: se sube a la acera
      else if (v.block > 1.3 && v.blocker === G.player.veh && !(v.backCd > 0)) { v.backT = 1.1; v.backCd = 5; v.block = 0; }
    } else v.block = 0;
    if (v.ghost > 0) v.ghost -= dt;
    if (v.honkT > 0) v.honkT -= dt;
    v.speed += M.clamp(target - v.speed, -520 * dt, v.vt.acc * 0.7 * dt);
    if (v.speed < 0) v.speed = 0;
    var tr = 4.2 * M.clamp(v.speed / 60, 0.15, 1) * (v.vt.L > 80 ? 0.75 : 1);
    v.a += M.clamp(diff, -tr * dt, tr * dt);
    v.vx = Math.cos(v.a) * v.speed; v.vy = Math.sin(v.a) * v.speed;
    v.x += v.vx * dt; v.y += v.vy * dt;
  }
  function R_inView(v) { return M.R.inView(v.x, v.y, 60); }
  /* Huevazo en el parabrisas: el conductor no ve, hace eses cada vez más abiertas y acaba chocando */
  var CIEGO = 5.5;
  E.cegar = function (v) {
    v.ciego = { t: CIEGO, f: Math.random() * 6.28, b: (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.3), v0: M.clamp(Math.abs(v.speed) + 50, 160, 270) };
    v.stun = 0; v.backT = 0; v.aside = 0; v.block = 0;
  };
  function ciego(v, dt) {
    var c = v.ciego; c.t -= dt;
    v.speed += M.clamp(c.v0 - v.speed, -260 * dt, 220 * dt);
    v.a += (Math.sin(G.time * 6.5 + c.f) * 1.7 + c.b * Math.min(1.6, (CIEGO - c.t) * 0.9)) * dt;
    v.vx = Math.cos(v.a) * v.speed; v.vy = Math.sin(v.a) * v.speed; v.x += v.vx * dt; v.y += v.vy * dt;
    var hit = collideWorld(v);
    if (hit > 30) E.choque(v, hit);
    else if (c.t <= 0) {   // no ha encontrado contra qué chocar: trompo y a limpiar el cristal
      v.ciego = null; v.spin = (c.b > 0 ? 1 : -1) * 5; v.stun = v.ai === 'police' ? 2.4 : 1.8; v.speed = 0;
      say(v.x, v.y, M.pick(['¡Por los pelos!', '¿Dónde está el limpia?', '¡Vaya trompo!']));
    }
  }
  E.choque = function (v, hit) {
    if (!v.ciego || v.ciego.t > CIEGO - 0.8) return;   // los primeros instantes solo hace eses: que se vea antes del golpe
    var cop = v.ai === 'police', i; v.ciego = null; v.speed = 0; v.spin = (Math.random() - 0.5) * 5; v.stun = cop ? 3.2 : 2.6;
    sparks(v.x, v.y, 9); pow(v.x, v.y - 26, '¡CRAS!', '#ffd23f');
    for (i = 0; i < 4; i++) part(v.x + Math.cos(v.a) * v.vt.L * 0.4 + (Math.random() - 0.5) * 14, v.y + Math.sin(v.a) * v.vt.L * 0.4 + (Math.random() - 0.5) * 14, 8 + Math.random() * 6, '#c9ccd1', 0.9, { vy: -24, grow: 1.4, al: 0.6 });
    if (R_inView(v)) { G.shake = Math.max(G.shake, 0.4); if (M.audio) M.audio.bump(0.7); }
    E.liada(cop ? 10 : 6, 0, v.x, v.y, cop ? 'patrulla estampada' : 'estampado');
    E.damage(v, 55, 'huevo');   // al segundo huevazo, siniestro: el conductor se baja por su pie
    if (!v.wreck) say(v.x, v.y, M.pick(cop ? ['¡Central, he tenido un percance!', '¡Me cago en la tortilla!', '¡El parte lo rellenas tú!'] : ['¡Mi coche!', '¡Yo no he sido!', '¡Llama a la grúa!']));
  };

  function clearLine(ax, ay, bx, by) { // ¿hay línea recta sin edificios entre dos puntos?
    var d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 22);
    for (var i = 1; i < n; i++) { var t = i / n; if (map.solidAt(ax + (bx - ax) * t, ay + (by - ay) * t)) return false; }
    return true;
  }
  var copF = { t: -9, fc: null };
  function copField() { // un solo cálculo de rutas hacia el jugador, compartido por todos los patrullas
    if (G.time - copF.t > 0.9 || !copF.fc) { copF.t = G.time; copF.fc = map.fieldTo(G.player.x, G.player.y); }
    return copF.fc;
  }
  function updPolice(v, dt) {
    var p = G.player, tx = p.x, ty = p.y, pv = p.veh;
    if (v.ciego) return ciego(v, dt);
    if (v.stun > 0) { v.stun -= dt; }
    v.replan -= dt;
    var dist = Math.hypot(tx - v.x, ty - v.y);
    if (v.goal && Math.hypot(v.goal.x - v.x, v.goal.y - v.y) < 40) v.replan = 0;
    if (v.replan <= 0) {
      v.replan = 0.35; v.goal = null;
      if (!(dist < 420 && clearLine(v.x, v.y, tx, ty))) {
        var f = copField().f, ne = map.nearestEdge(v.x, v.y), e = ne.e, ca = ne.s + f[e.a.id], cb = e.len - ne.s + f[e.b.id], n = ca < cb ? e.a : e.b, rem = n === e.a ? ne.s : e.len - ne.s;
        if (rem > 60) { var q = map.edgePos(e, n === e.a ? Math.max(0, ne.s - 130) : Math.min(e.len, ne.s + 130)); v.goal = { x: q.x, y: q.y }; }
        else { var nx = map.nextToward(n, f); if (nx) { var q2 = map.edgePos(nx.e, nx.e.a === n ? Math.min(nx.e.len, 120) : Math.max(0, nx.e.len - 120)); v.goal = { x: q2.x, y: q2.y }; } else v.goal = { x: n.x, y: n.y }; }
      }
    }
    policeFire(v, dt, dist);
    var gx = v.goal ? v.goal.x : tx + (pv ? pv.vx * 0.3 : 0), gy = v.goal ? v.goal.y : ty + (pv ? pv.vy * 0.3 : 0);
    if (!v.goal && dist > 70) { var fl = (v.id % 2 ? 1 : -1) * Math.min(34, dist * 0.2); gx += -(ty - v.y) / dist * fl; gy += (tx - v.x) / dist * fl; }
    var diff = M.angDiff(v.a, Math.atan2(gy - v.y, gx - v.x)), top = M.clamp((pv ? pv.vt.max : 250) * (0.83 + G.wanted * 0.06), 250, 470);
    var target = Math.abs(diff) > 0.7 ? 120 : Math.abs(diff) > 0.3 ? 205 : top;
    if (!v.goal && dist < 90) target = Math.min(target, 60 + dist);
    if (v.stun > 0) target = 0;
    if (v.backT > 0) { // marcha atrás para desatascarse
      v.backT -= dt; v.speed = -100; v.a += v.backDir * 1.6 * dt;
      v.vx = Math.cos(v.a) * v.speed; v.vy = Math.sin(v.a) * v.speed; v.x += v.vx * dt; v.y += v.vy * dt; collideWorld(v); v.speed = 0; return;
    }
    v.speed += M.clamp(target - v.speed, -480 * dt, v.vt.acc * dt);
    var tr = 3.6 * M.clamp(v.speed / 70, 0.25, 1);
    v.a += M.clamp(diff, -tr * dt, tr * dt) + v.spin * dt; v.spin *= Math.exp(-5 * dt);
    v.vx = Math.cos(v.a) * v.speed; v.vy = Math.sin(v.a) * v.speed;
    v.x += v.vx * dt; v.y += v.vy * dt;
    var hit = collideWorld(v);
    if (hit > 40) v.speed *= 0.55;
    v.speed = Math.max(0, v.vx * Math.cos(v.a) + v.vy * Math.sin(v.a));
    if (v.speed < 18 && target > 100) { v.stuck = (v.stuck || 0) + dt; if (v.stuck > 0.7) { v.backT = 0.65; v.backDir = diff > 0 ? -1 : 1; v.stuck = 0; v.replan = 0; } } else v.stuck = 0;
  }

  function updParked(v, dt) {
    if (v.wreck) { if (Math.random() < 0.12 && M.R.inView(v.x, v.y, 40)) part(v.x, v.y, 7 + Math.random() * 6, '#2a2a2e', 1.1, { vy: -26, grow: 1.6, al: 0.5 }); v.wreckT -= dt; if (v.wreckT <= 0 && !M.R.inView(v.x, v.y, 80)) { removeVeh(v); return; } }
    if (v.vx === 0 && v.vy === 0 && v.spin === 0) return;
    v.x += v.vx * dt; v.y += v.vy * dt; v.a += v.spin * dt;
    var k = Math.exp(-3.2 * dt); v.vx *= k; v.vy *= k; v.spin *= Math.exp(-4 * dt);
    if (Math.abs(v.vx) + Math.abs(v.vy) < 3) { v.vx = v.vy = 0; if (Math.abs(v.spin) < 0.05) v.spin = 0; }
    collideWorld(v);
  }

  /* ---------- Ayudas de conducción ----------
     Mantiene el coche centrado en su carril cuando apuntas más o menos a lo largo de la calle, y guarda
     el giro para el siguiente cruce cuando apuntas hacia un lado donde solo hay edificios. */
  var AS = { ang: 0, cap: 1e9 };
  function blockedSide(x, y, ang) { // ¿hay edificio a ese lado al salir de la calzada?
    var c = Math.cos(ang), s = Math.sin(ang), k, t;
    for (k = 1; k <= 8; k++) {
      t = map.tileAt(x + c * T * k * 0.9, y + s * T * k * 0.9);
      if (t === TL.R) continue;
      if (map.SOLID[t]) return true;
      if (t === TL.S) return map.solidAt(x + c * T * (k * 0.9 + 1), y + s * T * (k * 0.9 + 1)) || map.solidAt(x + c * T * (k * 0.9 + 2), y + s * T * (k * 0.9 + 2));
      return false;
    }
    return false;
  }
  function laneAngle(e, v, dir, ang, weight) { // rumbo para seguir el carril derecho más cercano en el sentido `dir`
    var base = e.h ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    var rx = -Math.sin(base), ry = Math.cos(base), cx = e.h ? v.x : e.a.x, cy = e.h ? e.a.y : v.y;
    var lat = (v.x - cx) * rx + (v.y - cy) * ry, best = 1e9, off = 0;
    for (var k = 0; k < e.hw; k++) { var o = (k + 0.5) * T; if (Math.abs(lat - o) < best) { best = Math.abs(lat - o); off = o; } }
    AS.lat = lat - off;
    var target = base - M.clamp((lat - off) / 105, -0.38, 0.38);
    return weight >= 1 ? target : ang + M.angDiff(ang, target) * weight;
  }
  function assist(v, ang) {
    AS.ang = ang; AS.cap = 1e9;
    if (!G.ayuda || map.real) return AS;   // en el mapa real la ayuda es la conducción guiada
    var ne = map.nearestEdge(v.x, v.y), e = ne.e;
    if (ne.d > e.hw * T + 8) return AS;                        // fuera de la calzada: libre
    var along = e.h ? v.x : v.y, a0 = e.h ? e.a.x : e.a.y, b0 = e.h ? e.b.x : e.b.y;
    var nd = (along - a0 < e.a.box * 0.92) ? e.a : (b0 - along < e.b.box * 0.92) ? e.b : null, i;
    if (nd) {
      if (nd.R) return AS;                                     // rotondas: a mano
      var bestC = -2, bestE = null, bd = null, headC = -2, headE = null, hd = null;
      for (i = 0; i < nd.edges.length; i++) {
        var d = map.edgeDir(nd.edges[i], nd), aa = Math.atan2(d.y, d.x), cI = Math.cos(M.angDiff(ang, aa)), cH = Math.cos(M.angDiff(v.a, aa));
        if (cI > bestC) { bestC = cI; bestE = nd.edges[i]; bd = d; }
        if (cH > headC) { headC = cH; headE = nd.edges[i]; hd = d; }
      }
      if (bestC < 0.6) { if (headC > 0.7) { bestE = headE; bd = hd; } else return AS; }
      var armA = Math.atan2(bd.y, bd.x), turning = Math.abs(M.angDiff(v.a, armA)) > 0.5, tgt = laneAngle(bestE, v, bestE.h ? bd.x : bd.y, ang, 1);
      if (turning) {
        AS.cap = 185;
        // aún lejos del carril de destino: sigue recto por tu eje y gira cuando toque
        if (Math.abs(AS.lat) > 82) { AS.ang = Math.round(v.a / (Math.PI / 2)) * (Math.PI / 2); return AS; }
      }
      AS.ang = tgt;
      return AS;
    }
    var ax = e.h ? 1 : 0, ay = e.h ? 0 : 1, dot = Math.cos(ang) * ax + Math.sin(ang) * ay;
    if (Math.abs(dot) > 0.5) {                                  // a lo largo de la calle: ayuda de carril
      var dir = dot > 0 ? 1 : -1, base = e.h ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      var w = 1 - M.clamp((Math.abs(M.angDiff(ang, base)) - 0.14) / 0.3, 0, 1);
      if (w > 0) AS.ang = laneAngle(e, v, dir, ang, w);
      return AS;
    }
    if (!blockedSide(v.x, v.y, ang)) return AS;                 // hay plaza o parque a ese lado: libre
    var hdot = Math.cos(v.a) * ax + Math.sin(v.a) * ay, dir2 = hdot >= 0 ? 1 : -1;   // giro guardado para el cruce
    AS.ang = laneAngle(e, v, dir2, ang, 1);
    var next = dir2 > 0 ? e.b : e.a, dist = Math.abs((e.h ? next.x : next.y) - along) - next.box;
    if (dist < 230) AS.cap = 185 + Math.max(0, dist) * 0.5;
    return AS;
  }
  function turnPos(v, nd, e, d) { // posición proyectada para medir el carril del brazo al que se gira
    return v;
  }

  /* ---------- Conducción guiada por gestos ----------
     El coche sigue su carril y pasa de un tramo al siguiente él solo. El jugador solo decide:
     dedo puesto = acelerar, soltar = frenar, deslizar a un lado = girar en el próximo cruce,
     deslizar abajo = frenazo o media vuelta, deslizar arriba = adelantar. */
  var GD = { ang: 0, cap: 1e9, gas: false, brake: false };
  function outAngle(o, N) { var q = map.edgePos(o, o.a === N ? 0.01 : o.len - 0.01), d = o.a === N ? 1 : -1; return Math.atan2(q.ty * d, q.tx * d); }
  var RT = null;   // ruta hacia el dedo (modo «sigue al dedo»); manda sobre el GPS y los giros
  var HIST = {};   // tramos recorridos hace poco, para no dar vueltas a la misma manzana
  function paso(e) { var h = HIST[e.id]; if (h && G.time - h.t < 60) { h.n++; h.t = G.time; } else HIST[e.id] = { t: G.time, n: 1 }; }
  function repetido(e) { var h = HIST[e.id]; return h && h.n >= 2 && G.time - h.t < 60; }
  function pickOut(N, e, dir, turn) {
    var q = map.edgePos(e, dir > 0 ? e.len - 0.01 : 0.01), inA = Math.atan2(q.ty * dir, q.tx * dir), i;
    var st = null, sr = 9, lf = null, ll = 9, rt = null, rr = 9, gps = null, gn = G.gps && G.gps.nodes, fr = null, kr = RT ? RT.nodes.indexOf(N) : -1, nuevo = null, nr = 9;
    for (i = 0; i < N.edges.length; i++) {
      var o = N.edges[i]; if (o === e) continue;
      var d2 = o.a === N ? 1 : -1, contra = o.oneway && d2 < 0, esF = kr >= 0 && RT.eds[kr] === o; if (contra && !esF) continue;
      var rel = M.angDiff(inA, outAngle(o, N)), c = { e: o, dir: d2, rel: rel };
      if (esF) fr = c;
      if (contra) continue;   // a contramano solo si el dedo lo pide
      if (Math.abs(rel) < sr) { sr = Math.abs(rel); st = c; }
      if (Math.abs(rel) < nr && Math.abs(rel) < 2.85 && !repetido(o)) { nr = Math.abs(rel); nuevo = c; }
      if (rel < -0.3 && rel > -2.85 && Math.abs(rel + 1.57) < ll) { ll = Math.abs(rel + 1.57); lf = c; }
      if (rel > 0.3 && rel < 2.85 && Math.abs(rel - 1.57) < rr) { rr = Math.abs(rel - 1.57); rt = c; }
      if (gn) { var k = gn.indexOf(N), other = o.a === N ? o.b : o.a; if (k >= 0 && gn[k + 1] === other) gps = c; }
    }
    var pick = null;
    if (fr) pick = fr;
    else if (turn === 'L' && lf) pick = lf; else if (turn === 'R' && rt) pick = rt;
    else if (G.gpsAuto && gps) pick = gps;
    else if (st && sr < 0.95) pick = st;
    else pick = gps || rt || lf || st;
    if (pick && !fr && !turn && pick !== gps && nuevo && repetido(pick.e)) pick = nuevo;   // ya ha pasado dos veces por ahí: prueba otra calle
    if (!pick) return { e: e, dir: -dir, rel: Math.PI, kind: 'U', gps: null };
    pick.kind = Math.abs(pick.rel) < 0.5 ? 'S' : pick.rel < 0 ? 'L' : 'R';
    pick.gps = gps ? (Math.abs(gps.rel) < 0.5 ? 'S' : gps.rel < 0 ? 'L' : 'R') : null;
    return pick;
  }
  function alDedo(v, inp) {   // sin calle que seguir: rumbo directo al dedo
    var fw = inp.fw; GD.cap = 1e9; GD.brake = false; GD.ang = v.a; GD.gas = false;
    if (!fw) return GD;
    var d = Math.hypot(fw.x - v.x, fw.y - v.y);
    if (d < 30) { GD.brake = true; return GD; }
    GD.ang = Math.atan2(fw.y - v.y, fw.x - v.x); GD.gas = true; GD.cap = 70 + d * 1.1;
    G.fing = { x: fw.x, y: fw.y, pts: null, vx: v.x, vy: v.y };
    return GD;
  }
  /* Dos pulgares: cada uno gira hacia su lado mientras pulsa; al soltar, el coche sigue la calle solo.
     Los dos a la vez frenan y, si se mantienen, dan marcha atrás. Hasta el primer toque el coche espera parado. */
  var PM = { m: 0, rot: 0, thr: 0, brake: 0, cap: 1e9 };
  function mejorCalle(v) {   // la calle cercana que mejor casa con el rumbo que lleva el coche
    var es = map.edgesNear ? map.edgesNear(v.x, v.y, 90) : null, ca = Math.cos(v.a), sa = Math.sin(v.a), best = null, bs = 1e9, i;
    if (!es) return null;
    for (i = 0; i < es.length; i++) {
      var e = es[i], pr = map.edgeProj(e, v.x, v.y); if (pr.d > e.w + 34) continue;
      var q = map.edgePos(e, pr.s), al = ca * q.tx + sa * q.ty, sc = pr.d / (e.w + 34) + (1 - Math.abs(al)) * 2.4;
      if (Math.abs(al) > 0.45 && sc < bs) { bs = sc; best = { e: e, dir: al >= 0 ? 1 : -1 }; }
    }
    return best;
  }
  function enCirculo(v) {
    var Ms = M.mis, pts, i, ca = Math.cos(v.a), sa = Math.sin(v.a);
    if (!Ms || !Ms.puntos || G.wanted > 0) return false;
    pts = Ms.puntos();
    for (i = 0; i < pts.length; i++) {
      var q = pts[i], dx = q.x - v.x, dy = q.y - v.y; if (Math.abs(dx) > 160 || Math.abs(dy) > 160 || q.pie || Ms.cooldown === q.id || (q.tipo === 'mision' && Ms.active)) continue;
      var d = Math.hypot(dx, dy); if (d < q.r + 10) return true;
      if (d < q.r + 95 && Math.abs(dx * -sa + dy * ca) < q.r && dx * ca + dy * sa > 0) return true;   // lo tiene justo delante
    }
    return false;
  }
  function pulgares(v, inp, dt, vf) {
    var p = G.player, pu = p.pu || (p.pu = { auto: false, hold: 0, rev: 0 }), nv = p.nav || (p.nav = { e: null, dir: 1, turn: null, over: 0, brakeT: 0, msgT: 0 });
    var both = !!inp.pb || (inp.pl && inp.pr), side = both ? 0 : inp.pl ? -1 : inp.pr ? 1 : 0;
    if (pu.veh !== v) { pu.veh = v; pu.auto = false; pu.hold = 0; pu.rev = 0; nv.e = null; }
    PM.m = 0; PM.rot = 0; PM.thr = 0; PM.brake = 0; PM.cap = 1e9; G.pul = both ? 2 : side; nv.turn = null;
    if (inp.swipes) inp.swipes.length = 0;
    if (both) {
      pu.hold = 0; nv.e = null; G.nav = null;
      if (vf > 22) { PM.brake = 1; pu.rev = 0; }
      else { pu.auto = false; pu.rev += dt; if (pu.rev > 0.22) { PM.thr = -1; PM.m = 0.2; } else PM.brake = 1; }
      return PM;
    }
    pu.rev = 0;
    if (side) {   // giro a mano: un toque corto corrige poco; mantenido, gira del todo y modera la velocidad
      pu.auto = true; pu.hold += dt; nv.e = null; G.nav = null;
      PM.m = 1; PM.thr = 1; PM.rot = side * Math.min(0.78, 0.3 + pu.hold * 1.5); if (pu.hold > 0.12) PM.cap = 165;
      if (vf < -20) PM.brake = 1;
      return PM;
    }
    pu.hold = 0; if (inp.pg) pu.auto = true;
    if (!pu.auto) return PM;
    if (!nv.e) { var c = mejorCalle(v); if (c) { nv.e = c.e; nv.dir = c.dir; nv.path = null; } }
    inp.gas = true;
    var g = guide(v, inp, dt, vf);
    if (g) {
      g.cap = Math.min(g.cap, v.vt.max * 0.85);   // de crucero no va a fondo: da tiempo a reaccionar
      if (enCirculo(v)) g.cap = Math.min(g.cap, 68);   // sobre un círculo afloja solo, para que salte la oferta sin tener que clavar el frenazo
      return g;
    }
    PM.m = 1; PM.thr = 1; PM.cap = 150; return PM;   // fuera de la calzada: recto y sin correr
  }
  function guide(v, inp, dt, vf) {
    var p = G.player, nv = p.nav || (p.nav = { e: null, dir: 1, turn: null, over: 0, brakeT: 0, msgT: 0 }), g;
    while (inp.swipes && inp.swipes.length) {
      g = inp.swipes.shift();
      if (g === 'L' || g === 'R') nv.turn = (nv.turn && nv.turn !== g) ? null : g;       // el gesto contrario cancela
      else if (g === 'D') { nv.turn = null; if (vf > 120) nv.brakeT = 0.8; else nv.uturn = true; }
      else if (g === 'U') nv.over = 2.4;
    }
    if (nv.libreT > 0) { nv.libreT -= dt; nv.e = null; nv.fr = null; G.nav = null; return G.dedo && !G.view3d && inp.fw ? alDedo(v, inp) : null; }
    var ne = map.nearestEdge(v.x, v.y), pr = nv.e ? map.edgeProj(nv.e, v.x, v.y) : null;
    var N0 = nv.e ? (nv.dir > 0 ? nv.e.b : nv.e.a) : null, enRot = N0 && N0.R && Math.hypot(v.x - N0.x, v.y - N0.y) < (N0.R + 1.4) * T;
    if (!nv.e || (pr.d > nv.e.w + 70 && !enRot)) {
      if (ne.d > ne.e.w + ne.e.sw + 12) { nv.e = null; nv.fr = null; G.nav = null; return G.dedo && !G.view3d && inp.fw ? alDedo(v, inp) : null; }   // fuera de la calzada: control libre
      nv.e = ne.e; pr = map.edgeProj(nv.e, v.x, v.y);
      var q0 = map.edgePos(nv.e, pr.s); nv.dir = (Math.cos(v.a) * q0.tx + Math.sin(v.a) * q0.ty) >= 0 ? 1 : -1;
      if (nv.e.oneway && !G.pulg && !(G.dedo && !G.view3d && inp.fw)) nv.dir = 1;
      if (nv.e === nv.uE && G.time - nv.uT < 4.5) nv.dir = nv.uDir;   // en plena media vuelta no se deshace el cambio de sentido
      nv.path = null;
    }
    var e = nv.e;
    if (nv.uturn) { nv.uturn = false; if (!e.oneway) { nv.dir = -nv.dir; nv.path = null; } }
    var s = pr.s, rem = nv.dir > 0 ? e.len - s : s, N = nv.dir > 0 ? e.b : e.a, fw = G.dedo && !G.view3d ? inp.fw : null, fd = 0;
    RT = null;
    if (G.dedo && G.view3d && inp.touch && inp.fnx !== undefined) nv.turn = inp.fnx < -0.36 ? 'L' : inp.fnx > 0.36 ? 'R' : null;   // vista trasera: dedo a un lado = girar en el cruce
    if (nv.utCd > 0) nv.utCd -= dt;
    if (fw) {
      /* Sigue al dedo: se busca la calle que hay bajo el dedo y el coche va hasta allí por las calles */
      nv.turn = null; fd = Math.hypot(fw.x - v.x, fw.y - v.y); nv.fT = (nv.fT || 0) - dt;
      if (nv.fT <= 0 && !(nv.fr && rem < 70 && Math.abs(vf) > 70 && nv.fr.nodes[0] === N)) {
        nv.fT = 0.2;
        var tc = map.calle(fw.x, fw.y, { max: 700 });
        if (tc && tc.e === e && fd > 95 && Math.abs(tc.s - s) < 70) {   // el dedo está sobre la manzana de al lado: se busca la calle de más allá, no la propia
          for (var kk = 1; kk <= 3; kk++) { var t2 = map.calle(fw.x + (fw.x - v.x) / fd * 70 * kk, fw.y + (fw.y - v.y) / fd * 70 * kk, { max: 260 }); if (t2 && t2.e !== e) { tc = t2; break; } }
        }
        nv.fr = tc ? map.rutaCorta(e, s, nv.dir, tc.e, tc.s) : null;
        if (nv.fr && nv.fr.uturn && !(nv.utCd > 0)) {
          if (vf > 150) nv.brakeT = 0.25;
          else { nv.dir = -nv.dir; nv.path = null; nv.utCd = 1.6; rem = nv.dir > 0 ? e.len - s : s; N = nv.dir > 0 ? e.b : e.a; nv.fr = map.rutaCorta(e, s, nv.dir, tc.e, tc.s); }
        }
        nv.libre = !tc || (Math.hypot(tc.x - fw.x, tc.y - fw.y) > tc.e.w + 46 && !map.solidAt(fw.x, fw.y) && clearLine(v.x, v.y, fw.x, fw.y));
      }
      if (nv.libre || !nv.fr) { G.nav = null; nv.fr = null; return alDedo(v, inp); }   // el dedo señala campo abierto: va recto hacia él
      RT = nv.fr;
    } else nv.fr = null;
    var out = pickOut(N, e, nv.dir, nv.turn);
    // ¿ya estamos en el tramo siguiente?
    var uRem = out.kind === 'U' ? Math.max(46, e.w + 28) : 0;   // fondo de saco: la media vuelta empieza antes de llegar al final
    if (rem < Math.max(40, N.box * 0.55, uRem)) {
      var p2 = map.edgeProj(out.e, v.x, v.y), s2 = out.dir > 0 ? p2.s : out.e.len - p2.s;
      if ((out.e !== e && s2 > Math.min(8, out.e.len * 0.25) && p2.d < out.e.w + 40) || (out.e === e && rem < Math.max(30, e.w + 8, uRem))) {
        if (out.kind === nv.turn) nv.turn = null;
        if (out.kind === 'U') {   // media vuelta: se mantiene el nuevo sentido aunque el morro aún mire al fondo; dos seguidas en extremos opuestos = tramo aislado, mejor por libre
          if (G.time - (nv.uT || -99) < 9 && nv.uDir === -out.dir && nv.uE === e) nv.libreT = 5;
          nv.uT = G.time; nv.uE = e; nv.uDir = out.dir;
        }
        nv.e = e = out.e; paso(e); nv.dir = out.dir; nv.path = null; pr = p2; s = pr.s; rem = nv.dir > 0 ? e.len - s : s; N = nv.dir > 0 ? e.b : e.a; out = pickOut(N, e, nv.dir, nv.turn);
      }
    }
    if (nv.turn && ((nv.turn === 'L' && out.kind !== 'L') || (nv.turn === 'R' && out.kind !== 'R')) && rem < 60 && G.time - nv.msgT > 3) nv.msgT = G.time;
    // carril: el exterior; al adelantar, uno a la izquierda (o el contrario si no hay más)
    var lane = e.lanes - 1 - (nv.over > 0 ? 1 : 0), LA = (50 + Math.abs(vf) * 0.3) * (nv.skip > 0 ? 2.3 : 1), tgt;
    if (e.oneway && lane < 0) lane = 0;
    if (nv.skip > 0) nv.skip -= dt;
    if (N.R && rem < N.box + LA) {                              // rotonda del mapa esquemático: seguir su anillo
      if (!nv.path || nv.pathN !== N || nv.pathE !== out.e) {
        var qa = map.edgePos(e, nv.dir > 0 ? e.len : 0);
        nv.path = map.junctionPath(N, { x: Math.round(qa.tx * nv.dir), y: Math.round(qa.ty * nv.dir) }, Math.max(0, e.lanes - 1), out.e, Math.max(0, out.e.lanes - 1)); nv.pathN = N; nv.pathE = out.e; nv.pi = 0;
      }
      while (nv.pi < nv.path.length - 1 && Math.hypot(nv.path[nv.pi].x - v.x, nv.path[nv.pi].y - v.y) < 70) nv.pi++;
      tgt = nv.path[nv.pi];
      if (nv.pi >= nv.path.length - 1 && Math.hypot(tgt.x - v.x, tgt.y - v.y) < 80) { if (out.kind === nv.turn) nv.turn = null; nv.e = out.e; paso(out.e); nv.dir = out.dir; nv.path = null; }
      GD.cap = 170;
    } else {
      if (rem > LA) tgt = map.lanePoint(e, s + nv.dir * LA, nv.dir, lane);
      else {   // el objetivo cae más allá del cruce: se encadenan los tramos cortos para no quedarse girando sobre uno
        var need = LA - rem + (out.kind === 'S' ? 0 : 26), cur = out, hop = 0;
        while (need > cur.e.len && hop++ < 4 && cur.kind !== 'U') { var Nn = cur.dir > 0 ? cur.e.b : cur.e.a, nx = pickOut(Nn, cur.e, cur.dir, null); if (!nx || nx.kind === 'U' || nx.e === cur.e) break; need -= cur.e.len; cur = nx; }
        var l2 = cur.e.lanes - 1 - (nv.over > 0 ? 1 : 0), d2 = Math.min(cur.e.len, need); if (cur.e.oneway && l2 < 0) l2 = 0;
        tgt = map.lanePoint(cur.e, cur.dir > 0 ? d2 : cur.e.len - d2, cur.dir, cur.e === e ? lane : l2);
      }
      GD.cap = 1e9;
      if (out.kind !== 'S' && rem < 250) GD.cap = (out.kind === 'U' ? 105 : 175) + Math.max(0, rem - 70) * 0.55;
    }
    // tráfico delante: adelanta solo si puede; si no, guarda la distancia
    var look = 40 + Math.abs(vf) * 0.55 + v.vt.L / 2, gap = sense(v, look);
    if (gap < look) {
      var bk = v.blocker;
      if (nv.over <= 0 && gap < 90 && inp.gas && bk && bk !== p && rem > 170 && Math.cos((bk.a || 0) - v.a) > 0.7 && Math.hypot(bk.vx || 0, bk.vy || 0) < Math.abs(vf) - 20) nv.over = 1.7;
      if (nv.over <= 0 && !(nv.pushT > 0 && bk && bk.ai === 'parked')) GD.cap = Math.min(GD.cap, Math.max(0, gap - 12) * 2.4);
    }
    if (nv.over > 0) nv.over -= dt;
    if (nv.brakeT > 0) nv.brakeT -= dt;
    // atascado sin nadie delante: se vuelve a enganchar a la calle y mira más lejos
    if (inp.gas && Math.abs(vf) < 16 && !(gap < look)) { nv.stuckT = (nv.stuckT || 0) + dt; if (nv.stuckT > 1.5) { nv.stuckT = 0; nv.skip = 2.6; nv.e = null; } } else nv.stuckT = 0;
    // parado tras un coche aparcado que no se va a mover: lo aparta a empujones
    if (nv.pushT > 0) nv.pushT -= dt;
    if (inp.gas && Math.abs(vf) < 16 && gap < look && v.blocker && v.blocker.ai === 'parked') { nv.parkT = (nv.parkT || 0) + dt; if (nv.parkT > 1.2) { nv.parkT = 0; nv.pushT = 2.5; } } else nv.parkT = 0;
    // cola parada delante: tras esperar un poco, la rodea por el carril de al lado
    if (inp.gas && Math.abs(vf) < 16 && gap < look && v.blocker && v.blocker.ai === 'traffic' && nv.over <= 0 && Math.hypot(v.blocker.vx || 0, v.blocker.vy || 0) < 12 && !(v.blocker.speed > 12)) { nv.waitT = (nv.waitT || 0) + dt; if (nv.waitT > 2.2) { nv.waitT = 0; nv.over = 2.6; } } else nv.waitT = 0;
    GD.ang = Math.atan2(tgt.y - v.y, tgt.x - v.x); GD.gas = !!inp.gas; GD.brake = nv.brakeT > 0;
    if (fw) {   // cuanto más lejos el dedo, más deprisa; al llegar bajo el dedo, se para
      GD.cap = Math.min(GD.cap, 90 + fd * 1.15);
      var fr2 = nv.fr;
      if (fr2 && e === fr2.te && nv.dir === fr2.tdir && nv.dir * (fr2.ts - s) > -10) { var ah = nv.dir * (fr2.ts - s); GD.cap = Math.min(GD.cap, Math.max(0, ah - 16) * 2.2); if (ah < 20) { GD.gas = false; GD.brake = true; } }
      else if (fd < 30) { GD.gas = false; GD.brake = true; }
      G.fing = { x: fw.x, y: fw.y, pts: fr2 ? fr2.pts : null, vx: v.x, vy: v.y };
    }
    G.nav = { turn: nv.turn, kind: out.kind, gps: out.gps, x: N.x, y: N.y, a: out.kind === 'U' ? v.a + Math.PI : outAngle(out.e, N), rem: rem };
    return GD;
  }

  /* ---------- Daños, chispas y explosiones ---------- */
  function part(x, y, r, col, life, o) { var q = { x: x, y: y, z: 0, r: r, col: col, life: life, max: life, vx: 0, vy: 0, grow: 0, al: 0.8 }; if (o) for (var k in o) q[k] = o[k]; if (G.parts.length < 160) G.parts.push(q); return q; }
  E.part = part;
  function sparks(x, y, n, col) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, sp = 60 + Math.random() * 160; part(x, y, 2 + Math.random() * 2, col || '#ffd866', 0.25 + Math.random() * 0.2, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, al: 1 }); } }
  E.damage = function (v, amt, why) {
    if (v.wreck || amt <= 0) return;
    if (v.up && v.up.b) amt *= 1 - 0.22 * v.up.b;      // blindaje del taller
    if (v.type === 'tanque') amt *= 0.12;
    v.hp -= amt;
    if (v.hp > 0) return;
    v.hp = 0; v.wreck = true; v.siren = false; v.stun = 0;
    var p = G.player, mine = v === p.veh, wasCop = v.ai === 'police', had = v.driver && !mine;
    E.explode(v.x, v.y, 46, false, true);
    if (mine) {
      E.exitVeh(true); lastSay = -9; say(p.x, p.y, M.pick(['¡Cof, cof! Estoy bien.', '¡Mi pelo!', 'Eso lo cubre el seguro, ¿no?']), 2.4);
      if (M.hud) M.hud.flash('¡SINIESTRO TOTAL!');
      if (M.mis && M.mis.onWreck) M.mis.onWreck(v);
    } else if (had) {
      var sx = -Math.sin(v.a), sy = Math.cos(v.a), pd = mkPed(v.x - sx * (v.vt.W / 2 + 14), v.y - sy * (v.vt.W / 2 + 14)); pd.pause = 2.5;
      if (wasCop) { say(pd.x, pd.y, M.pick(['¡Central, me he quedado sin coche!', '¡Esto lo pagas tú!', '¡Mi gorra!']), 2.4); if (why === 'cohete' || why === 'huevo') { G.likes += 60; float(v.x, v.y - 20, '+60 patrulla fuera', '#ffd60a', true); G.heat += 30; G.stats.patrullas = (G.stats.patrullas || 0) + 1; } }
      else say(pd.x, pd.y, M.pick(FR.bump), 2.2);
    }
    v.ai = 'parked'; v.driver = false; v.speed = 0; v.wps = null; v.sec = -1; v.wreckT = 40;
  };
  E.explode = function (x, y, rad, mine, soft) {
    var i, p = G.player;
    part(x, y, rad * 0.9, '#fff7c2', 0.18, { al: 0.95 }); part(x, y, rad * 0.7, '#ff9d2e', 0.45, { grow: 0.6 });
    for (i = 0; i < 9; i++) { var a = Math.random() * 6.28, d = Math.random() * rad * 0.6; part(x + Math.cos(a) * d, y + Math.sin(a) * d, 12 + Math.random() * 14, i % 3 ? '#3a3a40' : '#ff6a1f', 0.7 + Math.random() * 0.7, { vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 20, grow: 1.2, al: 0.7 }); }
    sparks(x, y, 10); pow(x, y - 20, soft ? '¡PUF!' : '¡BOOM!', '#ff5a2a');
    G.shake = Math.max(G.shake, M.clamp(1.4 - Math.hypot(x - p.x, y - p.y) / 500, 0, 1));
    if (M.audio && M.audio.boom) M.audio.boom(M.clamp(1.2 - Math.hypot(x - p.x, y - p.y) / 900, 0.1, 1));
    if (soft) return;
    for (i = 0; i < G.vehicles.length; i++) {
      var v = G.vehicles[i], dx = v.x - x, dy = v.y - y, dd = Math.hypot(dx, dy); if (dd > rad + v.vt.L / 2) continue;
      var f = 1 - dd / (rad + v.vt.L / 2), k = 420 * f / v.vt.mass; dd = dd || 1;
      if (v.ai === 'traffic' || v.ai === 'police') { v.vx = Math.cos(v.a) * v.speed; v.vy = Math.sin(v.a) * v.speed; }
      v.vx += dx / dd * k; v.vy += dy / dd * k; v.spin += (Math.random() - 0.5) * 6 * f;
      if (v === p.veh) { if (!mine) E.damage(v, 22 * f + 4, 'cohete'); else E.damage(v, 10 * f, 'cohete'); }
      else if (mine && (v.ai === 'police' || v.ai === 'traffic')) { if (f > 0.25) { v.ciego = null; E.damage(v, 200, 'cohete'); if (v.wreck) { v.vuela = 1; v.z = 0.1; v.vz = 300 + Math.random() * 90; v.giro = (Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 4); v.fuego = 12; } } else v.stun = 1.5; if (v.ai === 'traffic' && !v.wreck) v.stun = 1.5; }
      else if (v.ai === 'traffic') v.stun = 1.2;
    }
    for (i = 0; i < G.props.length; i++) { var o = G.props[i], px = o.x - x, py = o.y - y, pd2 = Math.hypot(px, py); if (pd2 < rad * 1.3) { pd2 = pd2 || 1; o.vx = px / pd2 * 380 / (1 + o.m); o.vy = py / pd2 * 380 / (1 + o.m); o.va = (Math.random() - 0.5) * 20; } }
    for (i = 0; i < G.peds.length; i++) { var q = G.peds[i], qx = q.x - x, qy = q.y - y, qd = Math.hypot(qx, qy); if (qd < rad * 2.2 && q.jump <= 0 && !q.fijo) { qd = qd || 1; jumpPed(q, qx / qd, qy / qd, Math.random() < 0.5 ? M.pick(['¡Las Fallas no son aquí!', '¡Qué susto, hijo!', '¡Verbena!', '¡Eso es de mascletá!']) : null); } }
    if (mine) { E.liada(10, 28, x, y, 'petardazo'); if (M.mis && M.mis.onBoom) M.mis.onBoom(); }
  };
  E.fire = function () {
    var p = G.player, v = p.veh; if (!(G.rockets > 0) || (G.fireT || 0) > 0) return;
    G.rockets--; G.fireT = 0.45;
    var a = v ? v.a : p.a, d = v ? v.vt.L / 2 + 10 : 12, sp = 620 + (v ? Math.max(0, v.speed) : 0);
    G.shots.push({ k: 'cohete', mine: true, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, a: a, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.25 });
    if (M.audio && M.audio.shot) M.audio.shot(true);
  };
  function updShots(dt) {
    var p = G.player, i, j;
    for (i = G.shots.length - 1; i >= 0; i--) {
      var s = G.shots[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      var dead = s.life <= 0, hitV = null;
      if (s.k === 'cohete' && Math.random() < 0.6) part(s.x - Math.cos(s.a) * 12, s.y - Math.sin(s.a) * 12, 5, '#c9ccd1', 0.35, { grow: 1.5, al: 0.5 });
      if (!dead && map.solidAt(s.x, s.y) && map.tileAt(s.x, s.y) !== TL.W) dead = true;
      if (!dead) for (j = 0; j < G.vehicles.length; j++) {
        var v = G.vehicles[j]; if (s.mine ? v === p.veh : v !== p.veh) continue;
        if ((v.z || 0) > 26) continue;
        if (Math.abs(v.x - s.x) < v.vt.L * 0.5 && Math.abs(v.y - s.y) < v.vt.L * 0.5 && Math.hypot(v.x - s.x, v.y - s.y) < v.vt.L * 0.46) { hitV = v; dead = true; break; }
      }
      if (s.k === 'cohete' && !s.mine && s.tx !== undefined && Math.hypot(s.tx - s.x, s.ty - s.y) < 18) dead = true;
      if (!dead) continue;
      if (s.k === 'bala') { sparks(s.x, s.y, 4); if (hitV) { E.damage(hitV, 2.2, 'bala'); if (M.audio) M.audio.bump(0.2, true); } }
      else if (M.X && M.X.impacto(s, hitV)) { }
      else E.explode(s.x, s.y, s.mine ? 96 : 84, !!s.mine);
      G.shots.splice(i, 1);
    }
    for (i = G.parts.length - 1; i >= 0; i--) { var q = G.parts[i]; q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.94; q.vy *= 0.94; if (q.life <= 0) G.parts.splice(i, 1); }
    if (G.fireT > 0) G.fireT -= dt;
  }
  function policeFire(v, dt, dist) { // a partir de dos sirenas disparan al coche, nunca a las personas
    var p = G.player, pv = p.veh; if (!pv || G.wanted < 2 || dist > 430 || dist < 50 || v.stun > 0 || v.wreck) return;
    v.fireT = (v.fireT || 0.8) - dt; if (v.fireT > 0) return;
    v.fireT = [0, 0, 1.5, 1.15, 0.95][G.wanted] * (0.8 + Math.random() * 0.4);
    if (!clearLine(v.x, v.y, p.x, p.y)) return;
    var t = dist / 640, a = Math.atan2(p.y + pv.vy * t * 0.7 - v.y, p.x + pv.vx * t * 0.7 - v.x) + (Math.random() - 0.5) * 0.2;
    G.shots.push({ k: 'bala', x: v.x + Math.cos(a) * 30, y: v.y + Math.sin(a) * 30, a: a, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, life: 0.9 });
    if (M.audio && M.audio.shot) M.audio.shot(false);
  }
  function updHeli(dt) { // con cuatro sirenas llega el helicóptero con cohetes
    var p = G.player, h = G.helis[0];
    if (G.wanted < 4) { if (h) { h.y -= 420 * dt; h.x += 200 * dt; h.rot += dt * 30; if (!M.R.inView(h.x, h.y, 300)) G.helis.length = 0; } return; }
    if (!h) { h = { x: p.x - 700, y: p.y - 900, a: 0, rot: 0, fireT: 3, tx: p.x, ty: p.y }; G.helis.push(h); if (M.hud) M.hud.flash('¡EL HELICÓPTERO!'); }
    var gx = p.x + Math.cos(G.time * 0.5) * 190, gy = p.y - 150 + Math.sin(G.time * 0.5) * 120, dx = gx - h.x, dy = gy - h.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(520, d * 1.6);
    h.x += dx / d * sp * dt; h.y += dy / d * sp * dt; h.a += M.angDiff(h.a, Math.atan2(p.y - h.y, p.x - h.x)) * Math.min(1, dt * 3); h.rot += dt * 30;
    var pv = p.veh, lx = p.x + (pv ? pv.vx : 0) * 0.9, ly = p.y + (pv ? pv.vy : 0) * 0.9; h.tx += (lx - h.tx) * Math.min(1, dt * 2.2); h.ty += (ly - h.ty) * Math.min(1, dt * 2.2);
    h.fireT -= dt;
    if (h.fireT <= 0 && pv && d < 420) {
      h.fireT = 4; var a = Math.atan2(h.ty - h.y, h.tx - h.x);
      G.shots.push({ k: 'cohete', x: h.x, y: h.y, a: a, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, life: 2.6, tx: h.tx, ty: h.ty });
      if (M.audio && M.audio.shot) M.audio.shot(true);
    }
  }

  /* ---------- Baches, resaltos, socavones y rampas ---------- */
  function hazards(v, vf) {
    var sc = map.sec(v.x, v.y), hz = sc.haz, p = G.player, i, sp = Math.abs(vf);
    for (i = 0; i < hz.length; i++) {
      var h = hz[i], dx = v.x - h.x, dy = v.y - h.y;
      if (Math.abs(dx) > 80 || Math.abs(dy) > 80 || (h.cool || 0) > G.time) continue;
      if (h.k === 'bache') {
        if (Math.hypot(dx, dy) < h.r + v.vt.W * 0.4 && sp > 70) { h.cool = G.time + 0.7; G.shake = Math.max(G.shake, 0.45); v.spin += (Math.random() - 0.5) * 0.9; E.damage(v, 1.5, 'bache'); if (M.audio) M.audio.bump(0.35, true); vf *= 0.93; if (Math.random() < 0.3) say(v.x, v.y, M.pick(['¡Mis amortiguadores!', '¡Vaya bache!', '¡Esto lo arreglan en 2040!'])); }
      } else if (h.k === 'resalto') {
        var ca2 = Math.cos(h.a), sa2 = Math.sin(h.a);
        if (Math.abs(dx * ca2 + dy * sa2) < 9 && Math.abs(-dx * sa2 + dy * ca2) < h.w) {
          h.cool = G.time + 0.8;
          if (sp > 165) { v.vz = 95 + sp * 0.32; v.z = 0.1; v.air0 = G.time; p.ground = { x: v.x - v.vx * 0.05, y: v.y - v.vy * 0.05 }; }
          else if (sp > 50) { G.shake = Math.max(G.shake, 0.25); if (M.audio) M.audio.bump(0.2, true); }
        }
      } else if (h.k === 'socavon') {
        if (Math.hypot(dx, dy) < h.r + 4) {
          h.cool = G.time + 2.5; E.damage(v, 22, 'socavon'); G.shake = 1; G.fade = 0.45;
          var d = Math.hypot(v.vx, v.vy) || 1; v.x = h.x - v.vx / d * (h.r + v.vt.L * 0.7); v.y = h.y - v.vy / d * (h.r + v.vt.L * 0.7); v.vx = v.vy = 0; vf = 0;
          if (M.hud) M.hud.flash('¡SOCAVÓN!'); if (M.audio) M.audio.bump(1); lastSay = -9; say(v.x, v.y, M.pick((map.ciu && map.ciu.socavon) || ['¡Llevan tres años de obras!', '¡La ciudad del agujero!', '¡Por aquí pasaba el metro!']), 2.4);
        }
      } else if (h.k === 'rampa') {
        var c = Math.cos(h.a), s = Math.sin(h.a), lx = dx * c + dy * s, ly = -dx * s + dy * c, va = v.vx * c + v.vy * s;
        if (Math.abs(lx) < 32 && Math.abs(ly) < h.w / 2 + 6 && va > 130) { h.cool = G.time + 1.2; v.vz = 150 + va * 0.86; v.z = 0.1; v.air0 = G.time; v.vx *= 1.08; v.vy *= 1.08; p.ground = { x: h.x - c * 60, y: h.y - s * 60 }; if (M.audio) M.audio.bump(0.3, true); }
      }
    }
    return vf;
  }
  function land(v) {
    var p = G.player, air = G.time - (v.air0 || G.time), k = map.tileAt(v.x, v.y);
    v.z = 0; G.shake = Math.max(G.shake, M.clamp(-v.vz / 500, 0.2, 0.9)); v.vz = 0;
    if (k === TL.W) {
      if (M.hud) M.hud.flash('¡AL AGUA, PATO!'); if (M.audio && M.audio.splash) M.audio.splash();
      for (var i = 0; i < 10; i++) part(v.x + (Math.random() - 0.5) * 50, v.y + (Math.random() - 0.5) * 50, 8 + Math.random() * 8, '#d8f0fa', 0.6, { grow: 1.2 });
      E.damage(v, 24, 'agua'); G.fade = 0.5;
      if (p.ground && !v.wreck) { v.x = p.ground.x; v.y = p.ground.y; } v.vx = v.vy = 0; return;
    }
    if (M.audio) M.audio.bump(0.5);
    if (air > 0.5) pow(v.x, v.y - 34, air > 0.85 ? '¡YIIIJA!' : '¡HOP!', '#39d0ff');
    if (air > 0.35) { var pts = Math.round(air * 12); E.liada(pts, 1, v.x, v.y, air > 0.85 ? '¡saltazo!' : 'salto'); G.stats.saltos = (G.stats.saltos || 0) + 1; if (M.mis && M.mis.onJump) M.mis.onJump(air); }
  }

  /* Coche del jugador: apuntas y el coche gira hacia ahí (en vista trasera: izquierda/derecha relativas) */
  function updPlayerCar(v, dt, inp) {
    var vt = v.vt, c = Math.cos(v.a), s = Math.sin(v.a), vf = v.vx * c + v.vy * s, vl = -v.vx * s + v.vy * c, p = G.player;
    if (v.z > 0) { // en el aire: sin control
      v.z += v.vz * dt; v.vz -= 760 * dt; v.x += v.vx * dt; v.y += v.vy * dt; v.a += v.spin * dt; v.speed = vf;
      airW = true; collideWorld(v); airW = false;
      if (v.z <= 0) land(v);
      return;
    }
    var m = inp.m, ang = inp.ang, rot = 0, thr = 0, brake = 0, surf = map.tileAt(v.x, v.y), off = (surf === TL.G || surf === TL.D) && !vt.campo, maxS = vt.max * (off ? 0.72 : 1) * (v.hp < 30 ? 0.8 : 1);
    var m3 = null, gain = 2.1, gd = null, pm = null;
    if (G.pulg) { pm = pulgares(v, inp, dt, vf); if (pm !== PM) { gd = pm; pm = null; } }
    else if (G.guiado && !inp.hb) gd = guide(v, inp, dt, vf);
    G.turn3 = 0; if (!gd) G.nav = null;
    if (gd) { m = gd.gas ? 1 : 0; ang = gd.ang; gain = 2.7; }
    else if (pm) { m = pm.m; ang = v.a + pm.rot * 0.8; }
    else if (G.view3d) {
      /* Vista trasera: con el dedo puesto, acelera solo. El pulgar a los lados no gira «a pelo»:
         cerca del centro mantiene el carril, un poco más allá cambia de carril, y a fondo pide
         «gira en el próximo cruce» (se queda memorizado hasta que vuelves al centro). */
      var sx = inp.sx || 0, sy = inp.sy || 0, ax3 = Math.abs(sx), sg = sx < 0 ? -1 : 1;
      m = inp.touch ? 1 : 0;
      if (!m) p.t3 = null;
      else if (sy > 0.5 && ax3 < 0.8) { m3 = vf > 45 ? 'freno' : 'atras'; p.t3 = null; ang = v.a + Math.PI - sx * 0.6; }
      else {
        var ne3 = map.nearestEdge(v.x, v.y), e3 = ne3.e, al3 = e3.h ? v.x : v.y;
        var n3 = (al3 - (e3.h ? e3.a.x : e3.a.y) < e3.a.box) ? e3.a : ((e3.h ? e3.b.x : e3.b.y) - al3 < e3.b.box) ? e3.b : null;
        if (!map.real && G.ayuda && ne3.d <= e3.hw * T + 8 && !(n3 && n3.R)) {
          var base3 = Math.round(v.a / (Math.PI / 2)) * (Math.PI / 2);
          if (ax3 > 0.62) { if (p.t3 == null) { p.t3 = base3 + sg * Math.PI / 2; p.t3s = sg; } }
          else if (ax3 < 0.4) p.t3 = null;
          if (p.t3 != null) { ang = p.t3; if (Math.abs(M.angDiff(v.a, p.t3)) > 0.6) G.turn3 = p.t3s; }
          else if (ax3 < 0.2) ang = base3;
          else ang = base3 + sg * (ax3 - 0.2) / 0.42 * 0.55;
        } else { p.t3 = null; ang = v.a + sx * 0.85; gain = 1.25; }   // campo, plazas y rotondas: giro proporcional y suave
      }
    }
    var cap = 1e9;
    if (m3 === 'freno') { brake = 1; rot = M.clamp((inp.sx || 0) * 0.5, -0.5, 0.5); }
    else if (gd) { // guiado: el volante lo lleva el coche; tú, el gas
      var dg = M.angDiff(v.a, ang), pivote = Math.abs(dg) > 1.5; rot = M.clamp(dg * gain, -1, 1); cap = gd.cap; p.rev = false;
      if (gd.brake) brake = 1;
      else if (pivote) { brake = 1; }                       // media vuelta: frena y gira sobre sí mismo
      else if (m) { thr = 1; if (vf > cap) { thr = 0; brake = vf > cap + 40 ? 0.8 : 0.25; } else if (Math.abs(dg) > 0.9 && vf > 160) { thr = 0; brake = 0.7; } if (vf < -20) brake = 1; }
    }
    else if (pm) { rot = pm.rot; thr = pm.thr; brake = pm.brake; p.rev = false; if (thr > 0 && vf > pm.cap) { thr = 0; brake = vf > pm.cap + 40 ? 0.7 : 0.25; } }
    else if (m > 0.08) {
      if (!m3) { var as = assist(v, ang); ang = as.ang; cap = as.cap; }
      var diff = M.angDiff(v.a, ang), ad = Math.abs(diff);
      if (p.rev) { if (ad < 1.25 || vf > 30) p.rev = false; }
      else if (ad > 2.25 && vf < 70) p.rev = true;
      if (p.rev) {
        var dr = M.angDiff(v.a + Math.PI, ang);
        thr = -m; if (vf > 20) brake = 1;
        rot = M.clamp(dr * 2.4, -1, 1) * (vf < -5 ? 1 : 0.4);
      } else {
        rot = M.clamp(diff * gain, -1, 1); thr = m;
        if (ad > 0.85 && vf > 150) { brake = 0.75; thr = 0; }
        else if (ad > 0.5) thr *= 0.7;
        if (vf > cap) { thr = 0; brake = Math.max(brake, 0.6); }
        if (vf < -20) brake = 1;
      }
    }
    // atascado contra algo: marcha atrás automática un instante mientras gira
    if (m > 0.3 && !p.rev && Math.abs(vf) < 12 && !inp.hb && !(gd && (gd.brake || Math.abs(M.angDiff(v.a, ang)) > 1.5 || gd.cap < 30))) { p.stuckT = (p.stuckT || 0) + dt; if (p.stuckT > 0.45) { p.unstick = 0.6; p.stuckT = 0; } } else p.stuckT = 0;
    if (p.unstick > 0) { p.unstick -= dt; thr = -1; brake = 0; if (m > 0.08) rot = M.clamp(M.angDiff(v.a, ang) * 2.3, -1, 1); }
    if (inp.hb) { brake = 1; thr = 0; }
    if (thr > 0) { vf += vt.acc * thr * dt * (vf < maxS * 0.5 ? 1.25 : 1); if (vf > maxS * thr + 20) vf -= Math.min(vf - maxS * thr, 260 * dt); }
    else if (thr < 0) { vf += vt.acc * 0.7 * thr * dt; if (vf < -maxS * 0.36) vf = -maxS * 0.36; }
    if (brake) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 560 * brake * dt);
    if (m <= 0.08) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (300 + Math.abs(vf) * 0.5) * dt); // soltar = frenar
    if (vf > maxS) vf -= Math.min(vf - maxS, 300 * dt);
    vf = hazards(v, vf);
    if (v.z > 0) { v.speed = vf; return; }
    var grip = vt.grip * (inp.hb ? 0.28 : 1) * (surf === TL.G && !vt.campo ? 0.6 : 1);
    vl *= Math.exp(-grip * dt);
    var sp = Math.abs(vf), turn = vt.turn * (gd ? 1.25 : 1) * Math.max(M.clamp(sp / 70, 0, 1), m > 0.08 ? 0.18 : 0, gd && Math.abs(M.angDiff(v.a, ang)) > 1.5 ? 0.85 : 0) * (1 - 0.3 * M.clamp(sp / vt.max, 0, 1)) * (inp.hb ? 1.35 : 1);
    v.a += rot * turn * dt + v.spin * dt; v.spin *= Math.exp(-6 * dt);
    c = Math.cos(v.a); s = Math.sin(v.a);
    v.vx = c * vf - s * vl; v.vy = s * vf + c * vl;
    v.x += v.vx * dt; v.y += v.vy * dt; v.speed = vf; v.slip = Math.abs(vl);
    var hit = collideWorld(v);
    if (hit > 60) { E.impact(hit, v.x, v.y, 'muro'); if (hit > 150) E.damage(v, (hit - 150) / 14, 'golpe'); }
    if (v.hp < 50 && Math.random() < (v.hp < 25 ? 0.5 : 0.2)) part(v.x + c * vt.L * 0.3, v.y + s * vt.L * 0.3, 6 + Math.random() * 5, v.hp < 25 ? '#2a2a2e' : '#9aa0a8', 0.9, { vx: -v.vx * 0.2, vy: -v.vy * 0.2 - 20, grow: 1.6, al: 0.55 });
  }

  function vmass(v) { return v.vt.mass * (v.ai === 'parked' ? 0.8 : 1); }
  function collidePair(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, lim = (a.vt.L + b.vt.L) / 2 + 2;
    if (dx * dx + dy * dy > lim * lim) return 0;
    circles(a, CA); circles(b, CB);
    var hit = 0, rr = a.r + b.r, ma = vmass(a), mb = vmass(b), i, j, sx = 0, sy = 0, tx = 0, ty = 0;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) {
      var ex = CA[i * 2] + sx - CB[j * 2] - tx, ey = CA[i * 2 + 1] + sy - CB[j * 2 + 1] - ty, d2 = ex * ex + ey * ey;
      if (!(d2 < rr * rr) || d2 < 1e-4) continue;   // también descarta posiciones no numéricas
      var d = Math.sqrt(d2), nx = ex / d, ny = ey / d, pen = rr - d, ta = mb / (ma + mb);
      sx += nx * pen * ta; sy += ny * pen * ta; tx -= nx * pen * (1 - ta); ty -= ny * pen * (1 - ta);
      var vr = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (vr < 0) {
        var jj = -1.3 * vr / (1 / ma + 1 / mb);
        a.vx += jj / ma * nx; a.vy += jj / ma * ny; b.vx -= jj / mb * nx; b.vy -= jj / mb * ny;
        var oax = CA[i * 2] - a.x, oay = CA[i * 2 + 1] - a.y, obx = CB[j * 2] - b.x, oby = CB[j * 2 + 1] - b.y;
        a.spin += M.clamp((oax * ny - oay * nx) * jj / ma * 0.0009, -1.5, 1.5); b.spin -= M.clamp((obx * ny - oby * nx) * jj / mb * 0.0012, -2.5, 2.5);
        if (-vr > hit) hit = -vr;
      }
    }
    a.x += sx; a.y += sy; b.x += tx; b.y += ty;
    return hit;
  }

  /* ---------- Gamberradas ---------- */
  var COMBO = [[3, '¡La que estás liando!'], [6, '¡LIADA PARDA!'], [10, '¡TRENDING TOPIC!'], [15, '¡SALES EN EL TELEDIARIO!'], [22, '¡LEYENDA DEL BARRIO!']];
  E.liada = function (pts, heat, x, y, label) {
    if (G.comboT > 0) G.combo++; else G.combo = 1;
    G.comboT = 2.6;
    var mult = 1 + Math.floor(G.combo / 4), gain = pts * mult;
    G.likes += gain; G.heat += heat; G.stats.liadas = (G.stats.liadas || 0) + 1;
    float(x, y - 14, '+' + gain + (label ? ' ' + label : ''), '#ffd60a');
    for (var i = 0; i < COMBO.length; i++) if (G.combo === COMBO[i][0]) { if (M.hud) M.hud.flash(COMBO[i][1]); G.likes += COMBO[i][0] * 5; }
    // testigos: un patrulla cerca sube la búsqueda
    for (i = 0; i < G.vehicles.length; i++) { var v = G.vehicles[i]; if (v.type === 'poli' && v.ai === 'traffic' && Math.hypot(v.x - x, v.y - y) < 330 && heat > 0) { G.heat = Math.max(G.heat, 34); makePursuer(v); } }
  };
  var ONO = ['¡ZAS!', '¡PUM!', '¡CRASH!', '¡PAF!', '¡CATAPLÁN!', '¡BONK!'];
  function pow(x, y, t, col) { if (G.floats.length < 8) G.floats.push({ x: x, y: y, t: t, col: '#14162b', big: true, life: 0.9, pow: col || '#ffd60a' }); }
  E.pow = pow;
  E.impact = function (hit, x, y, kind) {
    if (hit > 110 && G.time - (G.powT || 0) > 0.5) { G.powT = G.time; pow(x, y - 30, M.pick(ONO), kind === 'coche' ? '#ff7d1f' : '#ffd60a'); }
    G.shake = Math.min(1, hit / 260);
    if (M.audio) M.audio.bump(Math.min(1, hit / 300));
    if (navigator.vibrate && M.input && M.input.touchUsed) { try { navigator.vibrate(Math.min(60, 10 + hit / 6)); } catch (e) { } }
    if (M.mis && M.mis.onImpact) M.mis.onImpact(hit, kind);
  };
  function makePursuer(v) { v.ai = 'police'; v.siren = true; v.replan = 0; v.goal = null; v.wps = null; v.keep = false; }
  function spawnPolice() {
    var p = G.player, c = [], i;
    var ax = p.x + (p.veh ? p.veh.vx : 0) * 1.3, ay = p.y + (p.veh ? p.veh.vy : 0) * 1.3;
    var near = map.edgesNear(ax, ay, 900);
    for (i = 0; i < near.length; i++) { if (near[i].peat) continue; var n = near[i].a, d = Math.hypot(n.x - ax, n.y - ay); if (d > 420 && d < 900 && !M.R.inView(n.x, n.y, 90)) c.push(n); }
    if (!c.length) return;
    var n2 = M.pick(c), v = mkVeh('poli', n2.x, n2.y, Math.atan2(p.y - n2.y, p.x - n2.x));
    v.driver = true; makePursuer(v); v.speed = 120;
  }
  function updWanted(dt) {
    var p = G.player, cops = 0, nearCop = 1e9, i, v;
    var seen = 0;
    for (i = 0; i < G.vehicles.length; i++) { v = G.vehicles[i]; if (v.ai === 'police' && !v.wreck) { cops++; var d = Math.hypot(v.x - p.x, v.y - p.y); if (d < nearCop) nearCop = d; if (d < 440 && clearLine(v.x, v.y, p.x, p.y)) seen = 1; } }
    var lvl = G.heat >= 240 ? 4 : G.heat >= 150 ? 3 : G.heat >= 80 ? 2 : G.heat >= 30 ? 1 : 0;
    if (lvl !== G.wanted) {
      if (lvl > G.wanted && M.hud) M.hud.flash(['', '¡QUE VIENE LA POLI!', '¡TE BUSCA MEDIO MADRID!', '¡LA QUE HAS LIADO, POLLITO!', '¡TE BUSCA HASTA EL ALCALDE!'][lvl]);
      if (lvl === 0 && G.wanted > 0) { if (M.hud) M.hud.flash('¡Les has dado esquinazo!'); G.likes += 50 * G.wanted; G.stats.huidas = (G.stats.huidas || 0) + 1; }
      G.wanted = lvl;
    }
    G.seen = seen;
    if (G.wanted === 0) { G.heat = Math.max(0, G.heat - 4 * dt); G.wantedAge = 0; }
    else {
      G.wantedAge = (G.wantedAge || 0) + dt;
      if (seen) { var floor = [0, 44, 100, 175, 262][G.wanted]; G.heat = Math.min(300, Math.max(G.heat, floor) + 1.2 * dt); }
      else if (G.wantedAge > 6) G.heat -= (nearCop > 640 ? 12 : 6) * dt; // sin que te vean, se enfría
    }
    if (G.wanted > 0) {
      G.copT = (G.copT || 0) - dt;
      if (cops < Math.min(4, G.wanted) && G.copT <= 0) { spawnPolice(); G.copT = 2.2; }
      // pillado: patrulla encima y tú parado o a pie
      var sp = p.veh ? Math.abs(p.veh.speed) : 999 * 0;
      if (nearCop < (p.veh ? 78 : 60) && (p.veh ? sp < 55 : true)) { G.bustT += dt; if (G.bustT > (p.veh ? 1.5 : 0.9)) E.busted(); }
      else G.bustT = Math.max(0, G.bustT - dt * 0.7);
    } else {
      G.bustT = 0;
      for (i = G.vehicles.length - 1; i >= 0; i--) { v = G.vehicles[i]; if (v.ai === 'police') { if (M.R.inView(v.x, v.y, 80)) backToTraffic(v); else G.vehicles.splice(i, 1); } }
    }
  }
  function backToTraffic(v) {
    var ne = map.nearestEdge(v.x, v.y), e = ne.e, dir = e.oneway ? 1 : (Math.random() < 0.5 ? 1 : -1), q = map.lanePoint(e, ne.s, dir, 0);
    v.ai = 'traffic'; v.siren = false; v.edge = e; v.dir = dir; v.lane = 0; v.temper = 1; v.cruise = cruise(e); v.stun = 0; v.dead = false;
    v.wps = [{ x: q.x, y: q.y, slow: 1 }].concat(map.lanePath(e, dir, 0, ne.s));
  }
  E.busted = function () {
    var p = G.player, fine = Math.min(G.money, 30 * G.wanted + 20);
    G.money -= fine; G.heat = 0; G.wanted = 0; G.bustT = 0; G.shots.length = 0; G.stats.multas = (G.stats.multas || 0) + 1;
    say(p.x, p.y, M.pick(FR.poli), 2.4);
    if (M.mis) M.mis.fail('Te ha pillado la poli');
    if (M.hud) M.hud.big('¡MULTAZO!', fine > 0 ? 'Te cae una receta de ' + fine + ' €. Y el coche, al depósito.' : 'No llevas ni un euro: te vas con una regañina.', 'mal');
    if (M.audio) M.audio.jingle(false);
    if (p.veh) { var v = p.veh; E.exitVeh(true); removeVeh(v); }
    for (var i = G.vehicles.length - 1; i >= 0; i--) if (G.vehicles[i].ai === 'police') backToTraffic(G.vehicles[i]);
    G.fade = 1;
  };

  /* ---------- Subir y bajar ---------- */
  function vehDist(v, x, y) { circles(v, CA); var b = 1e9; for (var i = 0; i < 3; i++) { var d = Math.hypot(CA[i * 2] - x, CA[i * 2 + 1] - y) - v.r; if (d < b) b = d; } return b; }
  E.vehDist = vehDist;
  E.nearestVeh = function (x, y, maxD) {
    var best = null, bd = maxD;
    for (var i = 0; i < G.vehicles.length; i++) { var v = G.vehicles[i]; if (Math.abs(v.x - x) > 120 || Math.abs(v.y - y) > 120) continue; var d = vehDist(v, x, y); if (d < bd) { bd = d; best = v; } }
    return best;
  };
  E.enterVeh = function (v) {
    var p = G.player;
    if (v.wreck) { say(v.x, v.y, 'Esto ya solo vale para el desguace'); p.auto = null; return false; }
    if (v.type === 'poli' && v.ai) { say(v.x, v.y, '¡Ni se te ocurra, figura!'); G.heat += 18; p.auto = null; return false; }
    if (v.type === 'bus' && v.ai === 'traffic') { say(v.x, v.y, '¡El billete, chato! ...Bueno, conduce tú.'); }
    if (v.ai === 'traffic') {
      var side = { x: -Math.sin(v.a), y: Math.cos(v.a) }, ex = v.x - side.x * (v.vt.W / 2 + 12), ey = v.y - side.y * (v.vt.W / 2 + 12);
      if (map.solidAt(ex, ey)) { ex = v.x + side.x * (v.vt.W / 2 + 12); ey = v.y + side.y * (v.vt.W / 2 + 12); }
      var pd = mkPed(ex, ey); pd.pause = 2.2; pd.a = Math.atan2(v.y - ey, v.x - ex);
      lastSay = -9; say(ex, ey, M.pick(FR.eject), 2.4);
      E.liada(8, 22, v.x, v.y, 'coche «prestado»');
    } else if (!v.mine) { E.liada(2, 3, v.x, v.y, ''); }
    v.ai = null; v.mine = true; v.sec = -1; v.driver = true; v.stun = 0; v.wps = null; v.rider = p.look.cloth; v.helmet = '#ffd60a';
    v.vx = Math.cos(v.a) * v.speed; v.vy = Math.sin(v.a) * v.speed;
    p.veh = v; p.auto = null; p.rev = false; p.x = v.x; p.y = v.y; p.nav = null;
    if (M.audio) M.audio.door();
    if (M.mis && M.mis.onEnter) M.mis.onEnter(v);
    return true;
  };
  E.exitVeh = function (force) {
    var p = G.player, v = p.veh; if (!v) return;
    if (!force && Math.abs(v.speed) > 70) return;
    var sx = -Math.sin(v.a), sy = Math.cos(v.a), off = v.vt.W / 2 + 11, c = [[-sx * off, -sy * off], [sx * off, sy * off], [-Math.cos(v.a) * (v.vt.L / 2 + 11), -Math.sin(v.a) * (v.vt.L / 2 + 11)], [Math.cos(v.a) * (v.vt.L / 2 + 11), Math.sin(v.a) * (v.vt.L / 2 + 11)]];
    var ox = c[0][0], oy = c[0][1];
    for (var i = 0; i < c.length; i++) if (!pushOut(v.x + c[i][0], v.y + c[i][1], 7)) { ox = c[i][0]; oy = c[i][1]; break; }
    p.x = v.x + ox; p.y = v.y + oy; p.a = Math.atan2(oy, ox); p.veh = null; p.vx = p.vy = 0;
    v.ai = 'parked'; v.driver = false; v.speed = 0;
    if (M.audio) M.audio.door();
    if (M.mis && M.mis.onExit) M.mis.onExit(v);
  };
  E.honk = function () {
    var p = G.player, v = p.veh; if (!v) return;
    if (M.audio) M.audio.honk(1, v);
    if (G.time - (G.mocT || 0) > 1.2) { G.mocT = G.time; pow(v.x + Math.cos(v.a) * 50, v.y + Math.sin(v.a) * 50 - 20, v.vt.forma === 'moto' ? '¡PIII!' : '¡MOC MOC!', '#fffaf0'); }
    var i;
    for (i = 0; i < G.peds.length; i++) { var pd = G.peds[i], d = Math.hypot(pd.x - v.x, pd.y - v.y); if (d < 120 && pd.jump <= 0) { var a = Math.atan2(pd.y - v.y, pd.x - v.x); jumpPed(pd, Math.cos(a), Math.sin(a), M.pick(pd.look.guiri ? FR.guiri : FR.honk)); } }
    for (i = 0; i < G.pigeons.length; i++) { var pg = G.pigeons[i]; if (!pg.fly && Math.hypot(pg.x - v.x, pg.y - v.y) < 200) flyPigeon(pg, v.x, v.y); }
    for (i = 0; i < G.vehicles.length; i++) { var o = G.vehicles[i]; if (o.ai === 'traffic' && o.blocker === v) { } }
  };

  /* ---------- Peatones ---------- */
  function mkPed(x, y, guiri) {
    var pd = { x: x, y: y, a: Math.random() * 6.28, look: A.pedLook((Math.random() * 1e9) | 0), walk: Math.random() * 6, sp: 34 + Math.random() * 26, tx: x, ty: y, dir: (Math.random() * 4) | 0, jump: 0, jx: 0, jy: 0, pause: 0 };
    if (guiri) { pd.look.guiri = true; pd.look.skin = '#ffb199'; pd.look.hat = Math.random() < 0.6 ? 'gorra' : null; pd.sp *= 0.8; }
    G.peds.push(pd); return pd;
  }
  E.mkPed = mkPed;
  var DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  function pickTarget(pd) {
    var tx = Math.floor(pd.x / T), ty = Math.floor(pd.y / T), tot = 0, w = [0, 0, 0, 0], i;
    for (i = 0; i < 4; i++) { var k = map.tAt(tx + DX[i], ty + DY[i]); if (!map.WALK[k]) continue; w[i] = i === pd.dir ? 5 : i === (pd.dir + 2) % 4 ? 0.25 : 1; tot += w[i]; }
    if (tot === 0) { pd.pause = 1; pd.dir = (pd.dir + 2) % 4; return; }
    var r = Math.random() * tot;
    for (i = 0; i < 4; i++) { r -= w[i]; if (w[i] > 0 && r <= 0) break; }
    if (i > 3) i = pd.dir;
    var wx = (tx + DX[i] + 0.5) * T, wy = (ty + DY[i] + 0.5) * T, an = map.tAt(tx + DX[i], ty + DY[i]) === TL.S ? map.acera(wx, wy) : null;
    pd.dir = i; pd.tx = (an ? an.x : wx) + (Math.random() - 0.5) * (an ? 6 : 16); pd.ty = (an ? an.y : wy) + (Math.random() - 0.5) * (an ? 6 : 16);
    if (Math.random() < 0.05) pd.pause = 1 + Math.random() * 3;
  }
  E.jumpPed = function (pd, dx, dy, txt) { jumpPed(pd, dx, dy, txt); };
  function jumpPed(pd, dx, dy, txt) {
    pd.jump = 0.001; pd.jx = dx * 120; pd.jy = dy * 120; pd.a = Math.atan2(dy, dx);
    if (txt) say(pd.x, pd.y, txt);
  }
  function updPed(pd, dt) {
    var i, v;
    if (pd.jump > 0) {
      pd.jump += dt / 0.38; var nx = pd.x + pd.jx * dt, ny = pd.y + pd.jy * dt;
      if (!map.solidAt(nx, ny)) { pd.x = nx; pd.y = ny; }
      if (pd.jump >= 1) { pd.jump = 0; pd.pause = 0.9 + Math.random(); pd.tx = pd.x; pd.ty = pd.y; }
      return;
    }
    for (i = 0; i < G.vehicles.length; i++) {
      v = G.vehicles[i]; var dx = pd.x - v.x, dy = pd.y - v.y;
      if (Math.abs(dx) > 150 || Math.abs(dy) > 150) continue;
      var sp = Math.hypot(v.vx, v.vy);
      if (sp > 75 && !((v.z || 0) > 12) && !pd.fijo) {
        var ux = v.vx / sp, uy = v.vy / sp, along = dx * ux + dy * uy, lat = -dx * uy + dy * ux;
        if (along > -8 && along < sp * 0.5 + 24 && Math.abs(lat) < v.vt.W / 2 + 11) {
          var sgn = lat >= 0 ? 1 : -1, mine = v === G.player.veh;
          jumpPed(pd, -uy * sgn, ux * sgn, mine || Math.random() < 0.3 ? M.pick(pd.look.guiri ? FR.guiri : FR.dodge) : null);
          if (mine) E.liada(2, sp > 150 ? 3 : 1.5, pd.x, pd.y, 'susto');
          return;
        }
      } else if (Math.abs(dx) < 40 && Math.abs(dy) < 40) {
        circles(v, CA);
        for (var j = 0; j < 3; j++) { var ex = pd.x - CA[j * 2], ey = pd.y - CA[j * 2 + 1], d = Math.hypot(ex, ey), rr = v.r + 5; if (d < rr && d > 0.01) { pd.x += ex / d * (rr - d); pd.y += ey / d * (rr - d); } }
      }
    }
    if (pd.fijo) return;
    if (pd.pause > 0) { pd.pause -= dt; return; }
    var tx = pd.tx - pd.x, ty = pd.ty - pd.y, td = Math.hypot(tx, ty);
    if (td < 3) { pickTarget(pd); return; }
    pd.a += M.clamp(M.angDiff(pd.a, Math.atan2(ty, tx)), -6 * dt, 6 * dt);
    pd.x += tx / td * pd.sp * dt; pd.y += ty / td * pd.sp * dt; pd.walk += dt * pd.sp * 0.21;
  }
  function flyPigeon(pg, fx, fy) { var a = Math.atan2(pg.y - fy, pg.x - fx) + (Math.random() - 0.5); pg.fly = 0.001; pg.a = a; pg.vx = Math.cos(a) * 190; pg.vy = Math.sin(a) * 190; }

  /* ---------- Sectores: aparcados, mobiliario y palomas ---------- */
  var PARKT = ['compacto', 'compacto', 'berlina', 'todoterreno', 'berlina', 'clasico', 'furgo', 'moto', 'motaza', 'compacto', 'descapotable', 'deportivo', 'pickup', 'moto', 'compacto', 'todoterreno'];
  function activate(i, s, scx, scy) {
    activeSec[i] = { far: function (p) { return Math.hypot((scx + 0.5) * map.CH - p.x, (scy + 0.5) * map.CH - p.y) > 2300; } };
    s.parked.forEach(function (o) {
      var ty = PARKT[o.s % PARKT.length]; if ((ty === 'deportivo' || ty === 'descapotable') && o.s % 3) ty = 'compacto';
      var v = mkVeh(ty, o.x, o.y, o.a, ty === 'furgo' ? null : A.carColors[(o.s >> 4) % A.carColors.length]); v.ai = 'parked'; v.sec = i;
    });
    s.props.forEach(function (o) { var d = M.PROP[o.k]; G.props.push({ k: o.k, x: o.x, y: o.y, a: o.a || 0, c: o.c, vx: 0, vy: 0, va: 0, sec: i, r: d.r * 1.2, m: d.m }); });
    s.pigeons.forEach(function (o) { var n = 3 + ((o.x * 7) | 0) % 4; for (var k = 0; k < n; k++) G.pigeons.push({ x: o.x + (M.hash2(o.x, k, 1) - 0.5) * 44, y: o.y + (M.hash2(o.y, k, 2) - 0.5) * 44, a: M.hash2(k, o.x, 3) * 6.28, fly: 0, sec: i, t: Math.random() * 3 }); });
  }
  function deactivate(i) {
    delete activeSec[i]; var p = G.player;
    G.props = G.props.filter(function (o) { return o.sec !== i; });
    G.pigeons = G.pigeons.filter(function (o) { return o.sec !== i; });
    G.vehicles = G.vehicles.filter(function (v) { return !(v.sec === i && v.ai === 'parked' && v !== p.veh && !v.keep); });
  }
  function updSectors() {
    var p = G.player, S = map.CH, cx0 = Math.floor(p.x / S), cy0 = Math.floor(p.y / S);
    for (var sy = cy0 - 3; sy <= cy0 + 3; sy++) for (var sx = cx0 - 3; sx <= cx0 + 3; sx++) {
      var i = map.secIdx(sx, sy); if (i < 0) continue;
      var d = Math.hypot((sx + 0.5) * S - p.x, (sy + 0.5) * S - p.y);
      if (d < 1150 && !activeSec[i]) activate(i, map.secAt(sx, sy), sx, sy); else if (d > 1650 && activeSec[i]) deactivate(i);
    }
    for (var k2 in activeSec) { if (activeSec[k2].far(p)) deactivate(+k2); }
  }
  E.resetWorld = function () {
    G.vehicles = []; G.peds = []; G.props = []; G.pigeons = []; G.bubbles = []; G.floats = []; G.shots = []; G.parts = []; G.helis = []; activeSec = {}; G.boot = true; heavies = null;
    G.pickups = map.petardos.map(function (q) { return { x: q.x, y: q.y, t: 0 }; });
    G.slicks = []; G.ondas = [];
  };
  var heavies = null, HEAVY = ['¡Larga vida al rocanrol!', 'Aquí estamos, como todas las tardes.', '¿Tú sabes la tienda de discos que había aquí?', 'Esto con vinilos no pasaba.', '¡Esos cuernos, arriba!', 'Ni lluvia ni ola de calor: aquí, firmes.', '¡Menos reguetón y más guitarras!'];
  E.HEAVY = HEAVY;
  function updHeavies() { // los dos heavies de la Gran Vía, siempre en su sitio
    if (!map.heavies) return;
    var p = G.player, h0 = map.heavies[0], d = Math.hypot(h0.x - p.x, h0.y - p.y);
    if (d < 1100 && !heavies) { heavies = map.heavies.map(function (q, k) { var pd = mkPed(q.x, q.y); pd.fijo = true; pd.look = A.heavyLook(k); pd.a = -Math.PI / 2 + (k ? -0.3 : 0.3); return pd; }); }
    else if (d > 1500 && heavies) { heavies.forEach(function (pd) { var k = G.peds.indexOf(pd); if (k >= 0) G.peds.splice(k, 1); }); heavies = null; }
    if (heavies && d < 240 && Math.random() < 0.07) say(heavies[(Math.random() * 2) | 0].x, heavies[0].y, M.pick(HEAVY), 2.6);
  }

  function spawnAmbient() {
    var p = G.player, i, nT = 0, nP = G.peds.length, tries;
    for (i = 0; i < G.vehicles.length; i++) if (G.vehicles[i].ai === 'traffic') nT++;
    var maxT = G.lowFx ? 12 : 19, maxP = G.lowFx ? 16 : 28;
    var mvx = p.veh ? p.veh.vx : 0, mvy = p.veh ? p.veh.vy : 0, cxp = p.x + mvx * 1.5, cyp = p.y + mvy * 1.5;
    var nearE = map.edgesNear(cxp, cyp, 1400).filter(function (q) { return !q.peat && q.len > 150; });
    for (tries = 0; tries < (G.boot ? 90 : 9) && nT < maxT && nearE.length; tries++) {
      var e = M.pick(nearE), t = 0.15 + Math.random() * 0.7, q0 = map.edgePos(e, t * e.len), x = q0.x, y = q0.y, d = Math.hypot(x - cxp, y - cyp);
      if (d > 1400 || Math.hypot(x - p.x, y - p.y) < (G.boot ? 260 : 520)) continue;
      if (!G.boot && M.R.inView(x, y, 110)) continue;
      if (spawnTraffic(e, t, Math.random() < 0.5)) nT++;
    }
    for (tries = 0; tries < (G.boot ? 140 : 10) && nP < maxP; tries++) {
      var a = Math.random() * 6.28, rr = (G.boot ? 120 : 360) + Math.random() * 520, px = p.x + mvx * 0.9 + Math.cos(a) * rr, py = p.y + mvy * 0.9 + Math.sin(a) * rr, k = map.tileAt(px, py);
      if (!map.WALK[k] || (k === TL.G && Math.random() < 0.6)) continue;
      if (!G.boot && M.R.inView(px, py, 30)) continue;
      if (map.sdfAt(px, py) > -3) { var an = map.acera(px, py); if (!an) continue; px = an.x; py = an.y; }
      mkPed(px, py, k === TL.P && Math.random() < 0.35); nP++;
    }
    G.boot = false;
    for (i = G.vehicles.length - 1; i >= 0; i--) {
      var v = G.vehicles[i]; if (v === p.veh || v.keep) continue;
      var dd = Math.hypot(v.x - p.x, v.y - p.y);
      if ((v.ai === 'traffic' && dd > 1650 && Math.hypot(v.x - cxp, v.y - cyp) > 1500) || (v.ai === 'police' && dd > 2400) || (v.sec < 0 && (v.ai === 'parked' || !v.ai) && dd > 1900)) G.vehicles.splice(i, 1);
    }
    for (i = G.peds.length - 1; i >= 0; i--) { var pd = G.peds[i]; if (!pd.fijo && Math.hypot(pd.x - p.x, pd.y - p.y) > 1050 && !M.R.inView(pd.x, pd.y, 60)) G.peds.splice(i, 1); }
  }

  /* ---------- Jugador a pie ---------- */
  function updFoot(dt, inp) {
    var p = G.player, mx = 0, my = 0, sp = 138;
    if ((G.dedo || G.pulg) && inp.fw) { var fdx = inp.fw.x - p.x, fdy = inp.fw.y - p.y, fdd = Math.hypot(fdx, fdy); if (fdd > 12 && inp.held > 0.16) { var fm = Math.min(1, fdd / 45); mx = fdx / fdd * fm; my = fdy / fdd * fm; p.auto = null; } }
    else if (inp.m > 0.08) { mx = Math.cos(inp.ang) * inp.m; my = Math.sin(inp.ang) * inp.m; p.auto = null; }
    else if (p.auto) {
      var tx = p.auto.veh ? p.auto.veh.x : p.auto.x, ty = p.auto.veh ? p.auto.veh.y : p.auto.y, d = Math.hypot(tx - p.x, ty - p.y);
      if (p.auto.veh) {
        if (G.vehicles.indexOf(p.auto.veh) < 0) p.auto = null;
        else if (vehDist(p.auto.veh, p.x, p.y) < 13) { E.enterVeh(p.auto.veh); return; }
      } else if (d < 6) p.auto = null;
      if (p.auto) { mx = (tx - p.x) / d; my = (ty - p.y) / d; p.auto.t = (p.auto.t || 0) + dt; if (p.auto.t > 9) p.auto = null; }
    }
    var mm = Math.hypot(mx, my);
    if (mm > 0.01) {
      p.a += M.clamp(M.angDiff(p.a, Math.atan2(my, mx)), -14 * dt, 14 * dt);
      p.x += mx * sp * dt; p.y += my * sp * dt; p.walk += dt * sp * mm * 0.2;
      p.vx = mx * sp; p.vy = my * sp;
    } else { p.vx = p.vy = 0; }
    if (pushOut(p.x, p.y, 7)) { p.x += res.x; p.y += res.y; }
    for (var i = 0; i < G.vehicles.length; i++) {
      var v = G.vehicles[i]; if (Math.abs(v.x - p.x) > 70 || Math.abs(v.y - p.y) > 70) continue;
      circles(v, CA);
      for (var j = 0; j < 3; j++) { var ex = p.x - CA[j * 2], ey = p.y - CA[j * 2 + 1], dd = Math.hypot(ex, ey), rr = v.r + 7; if (dd < rr && dd > 0.01) { p.x += ex / dd * (rr - dd); p.y += ey / dd * (rr - dd); } }
    }
    if (pushOut(p.x, p.y, 7)) { p.x += res.x; p.y += res.y; }
  }

  /* ---------- Bucle de simulación ---------- */
  var slowT = 0;
  E.update = function (dt, inp) {
    var p = G.player, i, j, v;
    G.time += dt; G.fing = null;
    // vehículos
    for (i = 0; i < G.vehicles.length; i++) {
      v = G.vehicles[i];
      if (v === p.veh) {
        updPlayerCar(v, dt, inp);
        if (isFinite(v.x + v.y + v.a + v.vx + v.vy + v.speed)) { v.sx = v.x; v.sy = v.y; v.sa = v.a; }   // red de seguridad numérica
        else { v.x = v.sx; v.y = v.sy; v.a = v.sa; v.vx = v.vy = v.speed = 0; v.spin = 0; if (p.nav) p.nav.e = null; }
      }
      else if (v.ai === 'traffic') updTraffic(v, dt);
      else if (v.ai === 'police') updPolice(v, dt);
      else updParked(v, dt);
      if (v !== p.veh && !isFinite(v.x + v.y + v.a)) { if (window.__dbgNan) window.__dbgNan(v); G.vehicles.splice(i--, 1); }   // red de seguridad numérica: un vehículo sin posición válida se retira
    }
    // choques entre vehículos (al menos uno "vivo": el del jugador, un patrulla o uno empujado)
    for (i = 0; i < G.vehicles.length; i++) {
      var a = G.vehicles[i], act = a === p.veh || a.ai === 'police' || !!a.ciego || ((a.ai === 'parked' || a.stun > 0) && (a.vx !== 0 || a.vy !== 0));
      if (!act) continue;
      for (j = 0; j < G.vehicles.length; j++) {
        var b = G.vehicles[j]; if (b === a) continue;
        var bAct = b === p.veh || b.ai === 'police' || !!b.ciego || ((b.ai === 'parked' || b.stun > 0) && (b.vx !== 0 || b.vy !== 0));
        if (bAct && j < i) continue;
        if (!a.ciego && !b.ciego) { if (a.ai === 'police' && b.ai === 'traffic') continue; if (b.ai === 'police' && a.ai !== null && a.ai !== 'police' && a !== p.veh) continue; }
        if ((a.z || 0) > 16 || (b.z || 0) > 16) continue;
        var hit = collidePair(a, b);
        if (hit > 0) {
          if (hit > 30) { if (a.ciego) E.choque(a, hit); if (b.ciego) E.choque(b, hit); }
          if (b.ai === 'traffic' && b.stun <= 0 && hit > 25) {
            b.stun = 1 + Math.min(1, hit / 300);
            if (a === p.veh) { say(b.x, b.y, M.pick(FR.bump)); E.liada(4, 6 + hit / 40, b.x, b.y, 'golpe'); if (M.audio) M.audio.honk(0.5, b); }
          }
          if (a === p.veh || b === p.veh) { if (hit > 40) E.impact(hit, a.x, a.y, 'coche'); if (hit > 140) E.damage(p.veh, (hit - 140) / 16, 'golpe'); var o = a === p.veh ? b : a; if (o.ai === 'parked' && hit > 90 && !o.mine) E.liada(3, 3, o.x, o.y, 'abolladura'); }
          if (b.ai === 'police') { b.speed = Math.max(0, b.vx * Math.cos(b.a) + b.vy * Math.sin(b.a)); if (hit > 120) b.stun = 0.5; }
          if (a.ai === 'police') { a.speed = Math.max(0, a.vx * Math.cos(a.a) + a.vy * Math.sin(a.a)); }
        }
      }
    }
    if (p.veh) { p.x = p.veh.x; p.y = p.veh.y; p.a = p.veh.a; } else updFoot(dt, inp);
    // mobiliario
    for (i = 0; i < G.props.length; i++) {
      var o2 = G.props[i];
      if (o2.vx !== 0 || o2.vy !== 0) {
        var nx = o2.x + o2.vx * dt, ny = o2.y + o2.vy * dt;
        if (map.solidAt(nx, o2.y)) { o2.vx *= -0.4; nx = o2.x; } if (map.solidAt(nx, ny)) { o2.vy *= -0.4; ny = o2.y; }
        o2.x = nx; o2.y = ny; o2.a += o2.va * dt;
        var kf = Math.exp(-2.8 * dt); o2.vx *= kf; o2.vy *= kf; o2.va *= kf;
        if (Math.abs(o2.vx) + Math.abs(o2.vy) < 4) { o2.vx = o2.vy = 0; o2.va = 0; }
      }
      if (Math.abs(o2.x - p.x) > 700 || Math.abs(o2.y - p.y) > 900) continue;
      for (j = 0; j < G.vehicles.length; j++) {
        v = G.vehicles[j]; var vs = Math.abs(v.vx) + Math.abs(v.vy); if (vs < 25 || (v.z || 0) > 12) continue;
        var dx = o2.x - v.x, dy = o2.y - v.y, lim = v.vt.L / 2 + o2.r + 2; if (Math.abs(dx) > lim || Math.abs(dy) > lim) continue;
        circles(v, CA);
        for (var q = 0; q < 3; q++) {
          var ex = o2.x - CA[q * 2], ey = o2.y - CA[q * 2 + 1], d = Math.hypot(ex, ey), rr = v.r + o2.r;
          if (d < rr) {
            var f = 1 / (1 + o2.m * 0.6), first = Math.abs(o2.vx) + Math.abs(o2.vy) < 20; d = d || 1;
            o2.vx = v.vx * 1.15 * f + ex / d * 70; o2.vy = v.vy * 1.15 * f + ey / d * 70; o2.va = (Math.random() - 0.5) * 16; o2.x += ex / d * (rr - d); o2.y += ey / d * (rr - d);
            if (v === p.veh) { var sl = 1 - Math.min(0.25, 0.05 * o2.m); v.vx *= sl; v.vy *= sl; if (first) { var pts = { stall: 8, table: 4, mailbox: 4, bench: 3, box: 3, scooter: 2, cone: 1, chair: 1 }[o2.k] || 3; E.liada(pts, pts * 0.7, o2.x, o2.y, ''); if (M.audio) M.audio.bump(0.25 + o2.m * 0.15, true); } }
            break;
          }
        }
      }
      if (!p.veh && (o2.vx === 0 && o2.vy === 0)) { var px = o2.x - p.x, py = o2.y - p.y, pdist = Math.hypot(px, py); if (pdist < o2.r + 7 && pdist > 0.01) { if (o2.m < 0.4) { o2.vx = px / pdist * 60; o2.vy = py / pdist * 60; o2.va = 4; } else { p.x -= px / pdist * (o2.r + 7 - pdist); p.y -= py / pdist * (o2.r + 7 - pdist); } } }
    }
    // palomas
    var mover = p.veh || p, msp = Math.abs(mover.vx || 0) + Math.abs(mover.vy || 0), burst = 0;
    for (i = G.pigeons.length - 1; i >= 0; i--) {
      var pg = G.pigeons[i];
      if (pg.fly > 0) { pg.fly += dt * 0.9; pg.x += pg.vx * dt; pg.y += pg.vy * dt; if (pg.fly > 1.15) G.pigeons.splice(i, 1); continue; }
      pg.t -= dt; if (pg.t < 0) { pg.t = 1 + Math.random() * 3; pg.a += (Math.random() - 0.5) * 2; pg.x += Math.cos(pg.a) * 3; pg.y += Math.sin(pg.a) * 3; }
      if (msp > 20 && Math.abs(pg.x - mover.x) < 70 && Math.abs(pg.y - mover.y) < 70 && Math.hypot(pg.x - mover.x, pg.y - mover.y) < (p.veh ? 68 : 38)) { flyPigeon(pg, mover.x, mover.y); burst++; }
    }
    if (burst > 0) { E.liada(burst, 0, mover.x, mover.y, 'palomas'); if (M.audio) M.audio.flutter(); }
    // peatones
    for (i = 0; i < G.peds.length; i++) updPed(G.peds[i], dt);
    // gestión lenta
    slowT -= dt;
    if (slowT <= 0) { slowT = 0.3; updSectors(); spawnAmbient(); updHeavies(); }
    updWanted(dt); updShots(dt); updHeli(dt);
    for (i = 0; i < G.pickups.length; i++) { var pk = G.pickups[i]; if (pk.t > 0) { pk.t -= dt; continue; } if (Math.abs(pk.x - p.x) < 34 && Math.abs(pk.y - p.y) < 34) { pk.t = 80; if (M.X) M.X.caja(p); else { G.rockets = Math.min(9, G.rockets + 3); float(p.x, p.y - 24, '+3 cohetes de feria', '#ffd60a', true); } if (M.audio) M.audio.pick(); if (M.game && M.game.tip) M.game.tip('cohete'); } }
    if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
    for (i = G.bubbles.length - 1; i >= 0; i--) { G.bubbles[i].life -= dt; if (G.bubbles[i].life <= 0) G.bubbles.splice(i, 1); }
    for (i = G.floats.length - 1; i >= 0; i--) { var fl = G.floats[i]; fl.life -= dt; fl.y -= 26 * dt; if (fl.life <= 0) G.floats.splice(i, 1); }
    if (G.fade > 0) G.fade = Math.max(0, G.fade - dt * 0.9);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 3);
    if (M.X) M.X.update(dt);
    // cámara
    var cam = G.cam, fx = p.veh ? p.veh.vx : p.vx || 0, fy = p.veh ? p.veh.vy : p.vy || 0, spd = Math.hypot(fx, fy);
    var zz = cam.zoom * (M.R.base || 1), hw = M.R.W / 2 / zz, hh = M.R.H / 2 / zz, la = p.veh ? 0.55 : 0.25;
    var tx = p.x + M.clamp(fx * la, -hw * 0.52, hw * 0.52), kv = M.R.W > M.R.H * 1.15 ? 0.55 : 0.4, ty = p.y + M.clamp(fy * la, -hh * kv, hh * kv), kc = 1 - Math.exp(-4.5 * dt);
    cam.vx = fx; cam.vy = fy;
    cam.x += (tx - cam.x) * kc; cam.y += (ty - cam.y) * kc;
    var zt = p.veh ? M.lerp(1.22, 0.8, M.clamp(spd / 380, 0, 1)) - M.clamp((p.veh.z || 0) / 600, 0, 0.14) : 1.45;
    cam.zoom += (zt - cam.zoom) * (1 - Math.exp(-2.2 * dt));
    if (G.shake > 0) { cam.x += (Math.random() - 0.5) * G.shake * 7; cam.y += (Math.random() - 0.5) * G.shake * 7; }
  };
})();
