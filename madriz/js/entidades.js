'use strict';
/* Entidades y simulación: vehículos, tráfico, peatones, mobiliario, policía */
(function () {
  var T = M.T, map = M.map, VT = M.VT, A = M.art, TL = M.TILE;
  var G = M.G = {
    time: 0, vehicles: [], peds: [], props: [], pigeons: [], bubbles: [], floats: [], markers: [], gps: null,
    cam: { x: 0, y: 0, zoom: 1.5, vx: 0, vy: 0 }, player: null, heat: 0, wanted: 0, seen: 0, money: 0, likes: 0,
    combo: 0, comboT: 0, fade: 0, hint: null, boot: true, bustT: 0, shake: 0, stats: {}
  };
  var E = M.E = {}, uid = 0, activeSec = {}, lastSay = -9, CA = new Float32Array(6), CB = new Float32Array(6), res = { x: 0, y: 0 };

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
  E.say = say; E.float = float;

  /* ---------- Colisión con el mundo ---------- */
  function pushOut(cx, cy, r) {
    var px = 0, py = 0, tx0 = Math.floor((cx - r) / T), tx1 = Math.floor((cx + r) / T), ty0 = Math.floor((cy - r) / T), ty1 = Math.floor((cy + r) / T), tx, ty;
    for (ty = ty0; ty <= ty1; ty++) for (tx = tx0; tx <= tx1; tx++) {
      var k = (tx < 0 || ty < 0 || tx >= map.GW || ty >= map.GH) ? TL.X : map.tiles[ty * map.GW + tx];
      if (!map.SOLID[k]) continue;
      var x = cx + px, y = cy + py, nx = M.clamp(x, tx * T, tx * T + T), ny = M.clamp(y, ty * T, ty * T + T), dx = x - nx, dy = y - ny, d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) { var d = Math.sqrt(d2), f = (r - d) / d; px += dx * f; py += dy * f; }
      else { // centro dentro de la casilla: salir por el lado más cercano
        var l = x - tx * T, rt = tx * T + T - x, u = y - ty * T, b = ty * T + T - y, m = Math.min(l, rt, u, b);
        if (m === l) px -= l + r; else if (m === rt) px += rt + r; else if (m === u) py -= u + r; else py += b + r;
      }
    }
    var sx = M.clamp((cx / T / map.SEC) | 0, 0, map.SW - 1), sy = M.clamp((cy / T / map.SEC) | 0, 0, map.SH - 1);
    var fx = cx / (T * map.SEC) - sx, fy = cy / (T * map.SEC) - sy, ax = fx < 0.1 ? -1 : fx > 0.9 ? 1 : 0, ay = fy < 0.1 ? -1 : fy > 0.9 ? 1 : 0;
    for (var qy = Math.min(0, ay); qy <= Math.max(0, ay); qy++) for (var qx = Math.min(0, ax); qx <= Math.max(0, ax); qx++) {
      var ssx = sx + qx, ssy = sy + qy; if (ssx < 0 || ssy < 0 || ssx >= map.SW || ssy >= map.SH) continue;
      var st = map.statics[ssy * map.SW + ssx];
      for (var i = 0; i < st.length; i++) {
        var o = st[i], ex = cx + px - o.x, ey = cy + py - o.y, rr = r + o.r, e2 = ex * ex + ey * ey;
        if (e2 < rr * rr && e2 > 1e-6) { var e = Math.sqrt(e2), g2 = (rr - e) / e; px += ex * g2; py += ey * g2; }
      }
    }
    res.x = px; res.y = py; return px !== 0 || py !== 0;
  }
  E.pushOut = pushOut;
  function circles(v, out) {
    var c = Math.cos(v.a), s = Math.sin(v.a), h = v.half;
    out[0] = v.x - c * h; out[1] = v.y - s * h; out[2] = v.x; out[3] = v.y; out[4] = v.x + c * h; out[5] = v.y + s * h;
  }
  function collideWorld(v) {
    circles(v, CA);
    var tx = 0, ty = 0, hit = 0;
    for (var i = 0; i < 3; i++) {
      if (!pushOut(CA[i * 2] + tx, CA[i * 2 + 1] + ty, v.r)) continue;
      var d = Math.hypot(res.x, res.y), nx = res.x / d, ny = res.y / d, vn = v.vx * nx + v.vy * ny;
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
    var v = { id: ++uid, type: type, vt: vt, col: col || (type === 'taxi' || type === 'poli' || type === 'bus' ? null : M.pick(A.carColors)), x: x, y: y, a: a, vx: 0, vy: 0, spin: 0, speed: 0,
      ai: null, driver: false, stun: 0, r: vt.W * 0.55, half: vt.L / 2 - vt.W * 0.45, sec: -1, wps: null, block: 0, ghost: 0, honkT: 0 };
    if (type === 'furgo' && !col) v.col = M.pick(['#f1efe8', '#dcdcd6', '#8a8f98', '#2e6fb7', '#e0a020']);
    G.vehicles.push(v); return v;
  }
  E.mkVeh = mkVeh;
  function removeVeh(v) { var i = G.vehicles.indexOf(v); if (i >= 0) G.vehicles.splice(i, 1); }
  E.removeVeh = removeVeh;
  var TRAF = ['compacto', 'compacto', 'compacto', 'compacto', 'compacto', 'compacto', 'berlina', 'berlina', 'berlina', 'taxi', 'taxi', 'taxi', 'furgo', 'furgo', 'moto', 'moto', 'bus', 'deportivo', 'poli'];
  function cruise(e) { return e.m30 ? 300 : e.hw === 2 ? 215 : 165; }

  function planNext(v) {
    var n = v.to, opts = [], i, tot = 0;
    for (i = 0; i < n.edges.length; i++) {
      var e = n.edges[i]; if (e === v.edge && n.edges.length > 1) continue;
      var d = map.edgeDir(e, n), w = (d.x === v.din.x && d.y === v.din.y) ? 2.2 : 1;
      if (v.edge.m30 && e.m30) w *= 3;
      if (v.type === 'bus' && e.hw === 1) w *= 0.3;
      opts.push({ e: e, w: w }); tot += w;
    }
    var r = Math.random() * tot, pick = opts[0];
    for (i = 0; i < opts.length; i++) { r -= opts[i].w; if (r <= 0) { pick = opts[i]; break; } }
    var eo = pick.e, lo = eo.hw === 2 ? (v.edge.hw === 2 ? v.lane : (Math.random() < 0.5 ? 0 : 1)) : 0;
    var pts = map.junctionPath(n, v.din, v.lane, eo, lo), end = map.edgeEnd(eo, n, lo), dd = map.edgeDir(eo, n);
    pts.push({ x: end.x, y: end.y });
    v.wps = pts; v.edge = eo; v.from = n; v.to = dd.to; v.din = { x: dd.x, y: dd.y }; v.lane = lo; v.cruise = cruise(eo) * v.temper;
  }
  function spawnTraffic(e, t, fwd, type) {
    var from = fwd ? e.a : e.b, lane = e.hw === 2 ? (Math.random() < 0.5 ? 0 : 1) : 0, d = map.edgeDir(e, from);
    var s = map.edgeStart(e, from, lane), en = map.edgeEnd(e, from, lane);
    var x = M.lerp(s.x, en.x, t), y = M.lerp(s.y, en.y, t);
    for (var i = 0; i < G.vehicles.length; i++) { var o = G.vehicles[i]; if (Math.abs(o.x - x) < 120 && Math.abs(o.y - y) < 120) return null; }
    var v = mkVeh(type || M.pick(TRAF), x, y, Math.atan2(d.y, d.x));
    v.ai = 'traffic'; v.driver = true; v.edge = e; v.from = from; v.to = d.to; v.din = { x: d.x, y: d.y }; v.lane = lane;
    v.temper = 0.85 + Math.random() * 0.3; v.cruise = cruise(e) * v.temper; v.speed = v.cruise * 0.8; v.wps = [{ x: en.x, y: en.y }];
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
      if (lat > v.vt.W / 2 + wext + 3) continue;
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
    if (v.stun > 0) {
      v.stun -= dt; v.x += v.vx * dt; v.y += v.vy * dt; v.a += v.spin * dt;
      var k = Math.exp(-2.6 * dt); v.vx *= k; v.vy *= k; v.spin *= Math.exp(-3.5 * dt); v.speed = 0;
      collideWorld(v); return;
    }
    if (!v.wps.length) planNext(v);
    var wp = v.wps[0], dx = wp.x - v.x, dy = wp.y - v.y, d = Math.hypot(dx, dy);
    if (d < 12 + v.speed * dt * 1.5) { v.wps.shift(); if (!v.wps.length) planNext(v); wp = v.wps[0]; dx = wp.x - v.x; dy = wp.y - v.y; d = Math.hypot(dx, dy); }
    var diff = M.angDiff(v.a, Math.atan2(dy, dx)), target = wp.slow ? Math.min(v.cruise, 115) : v.cruise;
    if (Math.abs(diff) > 0.5) target = Math.min(target, 85);
    var look = 30 + v.speed * 0.75 + v.vt.L / 2, gap = sense(v, look);
    if (gap < look) { target = gap < 16 ? 0 : Math.min(target, gap * 2.1); }
    if (target === 0 && v.speed < 4) {
      v.block += dt;
      if (v.block > 2.2 && v.honkT <= 0 && R_inView(v)) { v.honkT = 2.5 + Math.random() * 3; if (M.audio) M.audio.honk(0.25, v); }
      if (v.block > 6) { v.ghost = 2.5; v.block = 0; }
    } else v.block = 0;
    if (v.ghost > 0) v.ghost -= dt;
    if (v.honkT > 0) v.honkT -= dt;
    v.speed += M.clamp(target - v.speed, -520 * dt, v.vt.acc * 0.7 * dt);
    if (v.speed < 0) v.speed = 0;
    var tr = 4.2 * M.clamp(v.speed / 60, 0.15, 1) * (v.type === 'bus' ? 0.75 : 1);
    v.a += M.clamp(diff, -tr * dt, tr * dt);
    v.vx = Math.cos(v.a) * v.speed; v.vy = Math.sin(v.a) * v.speed;
    v.x += v.vx * dt; v.y += v.vy * dt;
  }
  function R_inView(v) { return M.R.inView(v.x, v.y, 60); }

  function clearLine(ax, ay, bx, by) { // ¿hay línea recta sin edificios entre dos puntos?
    var d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 22);
    for (var i = 1; i < n; i++) { var t = i / n; if (map.solidAt(ax + (bx - ax) * t, ay + (by - ay) * t)) return false; }
    return true;
  }
  function roundGoal(v, n, after) { // rodea la rotonda por el anillo en vez de cruzar la isleta
    var dx = v.x - n.x, dy = v.y - n.y, d = Math.hypot(dx, dy) || 1, ring = (n.isl + 1.5) * T, ac = Math.atan2(dy, dx);
    if (d > (n.R + 1.2) * T) return { x: n.x + dx / d * ring, y: n.y + dy / d * ring };
    if (after) { var ae = Math.atan2(after.y - n.y, after.x - n.x); if (Math.abs(M.angDiff(ac, ae)) < 0.6) return { x: after.x, y: after.y }; }
    return { x: n.x + Math.cos(ac - 0.85) * ring, y: n.y + Math.sin(ac - 0.85) * ring };
  }
  function updPolice(v, dt) {
    var p = G.player, tx = p.x, ty = p.y, pv = p.veh;
    if (v.stun > 0) { v.stun -= dt; }
    v.replan -= dt;
    var dist = Math.hypot(tx - v.x, ty - v.y);
    if (v.goal && Math.hypot(v.goal.x - v.x, v.goal.y - v.y) < 44) v.replan = 0;
    if (v.replan <= 0) {
      v.replan = 0.4; v.goal = null;
      var nr = null, i;
      for (i = 0; i < map.rounds.length; i++) { var rn = map.rounds[i].node; if (Math.hypot(rn.x - v.x, rn.y - v.y) < (rn.R + 1.2) * T) nr = rn; }
      if (dist < 420 && !nr && clearLine(v.x, v.y, tx, ty)) v.goal = null;
      else {
        var fc = map.fieldTo(Math.round(tx / 96) * 96, Math.round(ty / 96) * 96), f = fc.f, n;
        if (nr) n = nr;
        else {
          var ne = map.nearestEdge(v.x, v.y), e = ne.e;
          var ca = Math.hypot(v.x - e.a.x, v.y - e.a.y) + f[e.a.id], cb = Math.hypot(v.x - e.b.x, v.y - e.b.y) + f[e.b.id];
          n = ca < cb ? e.a : e.b;
          if (!n.R && Math.hypot(v.x - n.x, v.y - n.y) < 70) { var nx = map.nextToward(n, f); if (nx) n = nx.n; }
        }
        if (n.R) { var nx2 = map.nextToward(n, f), aft = nx2 ? nx2.n : (Math.hypot(tx - n.x, ty - n.y) > (n.R + 1) * T ? { x: tx, y: ty } : null); v.goal = roundGoal(v, n, aft); }
        else v.goal = { x: n.x, y: n.y };
      }
    }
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
    if (v.vx === 0 && v.vy === 0 && v.spin === 0) return;
    v.x += v.vx * dt; v.y += v.vy * dt; v.a += v.spin * dt;
    var k = Math.exp(-3.2 * dt); v.vx *= k; v.vy *= k; v.spin *= Math.exp(-4 * dt);
    if (Math.abs(v.vx) + Math.abs(v.vy) < 3) { v.vx = v.vy = 0; if (Math.abs(v.spin) < 0.05) v.spin = 0; }
    collideWorld(v);
  }

  /* Coche del jugador: dirección absoluta (apuntas y el coche gira hacia ahí) */
  function updPlayerCar(v, dt, inp) {
    var vt = v.vt, c = Math.cos(v.a), s = Math.sin(v.a), vf = v.vx * c + v.vy * s, vl = -v.vx * s + v.vy * c, p = G.player;
    var m = inp.m, rot = 0, thr = 0, brake = 0, surf = map.tileAt(v.x, v.y), maxS = vt.max * (surf === TL.G || surf === TL.D ? 0.72 : 1);
    if (m > 0.08) {
      var diff = M.angDiff(v.a, inp.ang), ad = Math.abs(diff);
      if (p.rev) { if (ad < 1.25 || vf > 30) p.rev = false; }
      else if (ad > 2.25 && vf < 70) p.rev = true;
      if (p.rev) {
        var dr = M.angDiff(v.a + Math.PI, inp.ang);
        thr = -m; if (vf > 20) brake = 1;
        rot = M.clamp(dr * 2.4, -1, 1) * (vf < -5 ? 1 : 0.4);
      } else {
        rot = M.clamp(diff * 2.3, -1, 1); thr = m;
        if (ad > 0.85 && vf > 150) { brake = 0.75; thr = 0; }
        else if (ad > 0.5) thr *= 0.7;
        if (vf < -20) brake = 1;
      }
    }
    // atascado contra algo: marcha atrás automática un instante mientras gira
    if (m > 0.3 && !p.rev && Math.abs(vf) < 12 && !inp.hb) { p.stuckT = (p.stuckT || 0) + dt; if (p.stuckT > 0.45) { p.unstick = 0.6; p.stuckT = 0; } } else p.stuckT = 0;
    if (p.unstick > 0) { p.unstick -= dt; thr = -1; brake = 0; if (m > 0.08) rot = M.clamp(M.angDiff(v.a, inp.ang) * 2.3, -1, 1); }
    if (inp.hb) { brake = 1; thr = 0; }
    if (thr > 0) { vf += vt.acc * thr * dt * (vf < maxS * 0.5 ? 1.25 : 1); if (vf > maxS * thr + 20) vf -= Math.min(vf - maxS * thr, 260 * dt); }
    else if (thr < 0) { vf += vt.acc * 0.7 * thr * dt; if (vf < -maxS * 0.36) vf = -maxS * 0.36; }
    if (brake) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 560 * brake * dt);
    if (m <= 0.08) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (300 + Math.abs(vf) * 0.5) * dt); // soltar = frenar
    if (vf > maxS) vf -= Math.min(vf - maxS, 300 * dt);
    var grip = vt.grip * (inp.hb ? 0.28 : 1) * (surf === TL.G ? 0.6 : 1);
    vl *= Math.exp(-grip * dt);
    var sp = Math.abs(vf), turn = vt.turn * Math.max(M.clamp(sp / 70, 0, 1), m > 0.08 ? 0.18 : 0) * (1 - 0.3 * M.clamp(sp / vt.max, 0, 1)) * (inp.hb ? 1.35 : 1);
    v.a += rot * turn * dt + v.spin * dt; v.spin *= Math.exp(-6 * dt);
    c = Math.cos(v.a); s = Math.sin(v.a);
    v.vx = c * vf - s * vl; v.vy = s * vf + c * vl;
    v.x += v.vx * dt; v.y += v.vy * dt; v.speed = vf; v.slip = Math.abs(vl);
    var hit = collideWorld(v);
    if (hit > 60) E.impact(hit, v.x, v.y, 'muro');
  }

  function vmass(v) { return v.vt.mass * (v.ai === 'parked' ? 0.8 : 1); }
  function collidePair(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, lim = (a.vt.L + b.vt.L) / 2 + 2;
    if (dx * dx + dy * dy > lim * lim) return 0;
    circles(a, CA); circles(b, CB);
    var hit = 0, rr = a.r + b.r, ma = vmass(a), mb = vmass(b), i, j, sx = 0, sy = 0, tx = 0, ty = 0;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) {
      var ex = CA[i * 2] + sx - CB[j * 2] - tx, ey = CA[i * 2 + 1] + sy - CB[j * 2 + 1] - ty, d2 = ex * ex + ey * ey;
      if (d2 >= rr * rr || d2 < 1e-4) continue;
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
  E.impact = function (hit, x, y, kind) {
    G.shake = Math.min(1, hit / 260);
    if (M.audio) M.audio.bump(Math.min(1, hit / 300));
    if (navigator.vibrate && M.input && M.input.touchUsed) { try { navigator.vibrate(Math.min(60, 10 + hit / 6)); } catch (e) { } }
    if (M.mis && M.mis.onImpact) M.mis.onImpact(hit, kind);
  };
  function makePursuer(v) { v.ai = 'police'; v.siren = true; v.replan = 0; v.goal = null; v.wps = null; v.keep = false; }
  function spawnPolice() {
    var p = G.player, c = [], i;
    var ax = p.x + (p.veh ? p.veh.vx : 0) * 1.3, ay = p.y + (p.veh ? p.veh.vy : 0) * 1.3;
    for (i = 0; i < map.nodes.length; i++) { var n = map.nodes[i], d = Math.hypot(n.x - ax, n.y - ay); if (!n.R && d > 420 && d < 900 && !M.R.inView(n.x, n.y, 90)) c.push(n); }
    if (!c.length) return;
    var n2 = M.pick(c), v = mkVeh('poli', n2.x, n2.y, Math.atan2(p.y - n2.y, p.x - n2.x));
    v.driver = true; makePursuer(v); v.speed = 120;
  }
  function updWanted(dt) {
    var p = G.player, cops = 0, nearCop = 1e9, i, v;
    var seen = 0;
    for (i = 0; i < G.vehicles.length; i++) { v = G.vehicles[i]; if (v.ai === 'police') { cops++; var d = Math.hypot(v.x - p.x, v.y - p.y); if (d < nearCop) nearCop = d; if (d < 440 && clearLine(v.x, v.y, p.x, p.y)) seen = 1; } }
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
    var ne = map.nearestEdge(v.x, v.y), e = ne.e, lane = 0, fwd = Math.random() < 0.5, from = fwd ? e.a : e.b, d = map.edgeDir(e, from), en = map.edgeEnd(e, from, lane);
    var st = map.edgeStart(e, from, lane), tt = fwd ? ne.t : 1 - ne.t;
    v.ai = 'traffic'; v.siren = false; v.edge = e; v.from = from; v.to = d.to; v.din = { x: d.x, y: d.y }; v.lane = lane; v.temper = 1; v.cruise = cruise(e); v.stun = 0;
    v.wps = [{ x: M.lerp(st.x, en.x, tt), y: M.lerp(st.y, en.y, tt), slow: 1 }, { x: en.x, y: en.y }];
  }
  E.busted = function () {
    var p = G.player, fine = Math.min(G.money, 30 * G.wanted + 20);
    G.money -= fine; G.heat = 0; G.wanted = 0; G.bustT = 0; G.stats.multas = (G.stats.multas || 0) + 1;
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
    p.veh = v; p.auto = null; p.rev = false; p.x = v.x; p.y = v.y;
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
    for (i = 0; i < 4; i++) { var k = map.tiles[(ty + DY[i]) * map.GW + tx + DX[i]]; if (!map.WALK[k]) continue; w[i] = i === pd.dir ? 5 : i === (pd.dir + 2) % 4 ? 0.25 : 1; tot += w[i]; }
    if (tot === 0) { pd.pause = 1; pd.dir = (pd.dir + 2) % 4; return; }
    var r = Math.random() * tot;
    for (i = 0; i < 4; i++) { r -= w[i]; if (w[i] > 0 && r <= 0) break; }
    if (i > 3) i = pd.dir;
    pd.dir = i; pd.tx = (tx + DX[i] + 0.5) * T + (Math.random() - 0.5) * 16; pd.ty = (ty + DY[i] + 0.5) * T + (Math.random() - 0.5) * 16;
    if (Math.random() < 0.05) pd.pause = 1 + Math.random() * 3;
  }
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
      if (sp > 75) {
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
    if (pd.pause > 0) { pd.pause -= dt; return; }
    var tx = pd.tx - pd.x, ty = pd.ty - pd.y, td = Math.hypot(tx, ty);
    if (td < 3) { pickTarget(pd); return; }
    pd.a += M.clamp(M.angDiff(pd.a, Math.atan2(ty, tx)), -6 * dt, 6 * dt);
    pd.x += tx / td * pd.sp * dt; pd.y += ty / td * pd.sp * dt; pd.walk += dt * pd.sp * 0.21;
  }
  function flyPigeon(pg, fx, fy) { var a = Math.atan2(pg.y - fy, pg.x - fx) + (Math.random() - 0.5); pg.fly = 0.001; pg.a = a; pg.vx = Math.cos(a) * 190; pg.vy = Math.sin(a) * 190; }

  /* ---------- Sectores: aparcados, mobiliario y palomas ---------- */
  var PARKT = ['compacto', 'compacto', 'compacto', 'compacto', 'berlina', 'berlina', 'furgo', 'moto', 'moto', 'compacto', 'berlina', 'deportivo'];
  function activate(i) {
    var s = map.sectors[i]; activeSec[i] = 1;
    s.parked.forEach(function (o) {
      var ty = PARKT[o.s % PARKT.length]; if (ty === 'deportivo' && !(o.x > 150 * T && o.y < 148 * T) && o.s % 3) ty = 'compacto';
      var v = mkVeh(ty, o.x, o.y, o.a, ty === 'furgo' ? null : A.carColors[(o.s >> 4) % A.carColors.length]); v.ai = 'parked'; v.sec = i;
    });
    s.props.forEach(function (o) { var d = M.PROP[o.k]; G.props.push({ k: o.k, x: o.x, y: o.y, a: o.a || 0, c: o.c, vx: 0, vy: 0, va: 0, sec: i, r: d.r, m: d.m }); });
    s.pigeons.forEach(function (o) { var n = 3 + ((o.x * 7) | 0) % 4; for (var k = 0; k < n; k++) G.pigeons.push({ x: o.x + (M.hash2(o.x, k, 1) - 0.5) * 44, y: o.y + (M.hash2(o.y, k, 2) - 0.5) * 44, a: M.hash2(k, o.x, 3) * 6.28, fly: 0, sec: i, t: Math.random() * 3 }); });
  }
  function deactivate(i) {
    delete activeSec[i]; var p = G.player;
    G.props = G.props.filter(function (o) { return o.sec !== i; });
    G.pigeons = G.pigeons.filter(function (o) { return o.sec !== i; });
    G.vehicles = G.vehicles.filter(function (v) { return !(v.sec === i && v.ai === 'parked' && v !== p.veh && !v.keep); });
  }
  function updSectors() {
    var p = G.player, S = T * map.SEC;
    for (var sy = 0; sy < map.SH; sy++) for (var sx = 0; sx < map.SW; sx++) {
      var i = sy * map.SW + sx, d = Math.hypot((sx + 0.5) * S - p.x, (sy + 0.5) * S - p.y);
      if (d < 1250 && !activeSec[i]) activate(i); else if (d > 1750 && activeSec[i]) deactivate(i);
    }
  }
  E.resetWorld = function () { G.vehicles = []; G.peds = []; G.props = []; G.pigeons = []; G.bubbles = []; G.floats = []; activeSec = {}; G.boot = true; };

  function spawnAmbient() {
    var p = G.player, i, nT = 0, nP = G.peds.length, tries;
    for (i = 0; i < G.vehicles.length; i++) if (G.vehicles[i].ai === 'traffic') nT++;
    var maxT = G.lowFx ? 12 : 19, maxP = G.lowFx ? 16 : 28;
    var nearE = [], mvx = p.veh ? p.veh.vx : 0, mvy = p.veh ? p.veh.vy : 0, cxp = p.x + mvx * 1.5, cyp = p.y + mvy * 1.5;
    for (i = 0; i < map.edges.length; i++) { var ed = map.edges[i], emx = (ed.a.x + ed.b.x) / 2, emy = (ed.a.y + ed.b.y) / 2; if (Math.abs(emx - cxp) < 1500 + ed.len / 2 && Math.abs(emy - cyp) < 1500 + ed.len / 2) nearE.push(ed); }
    for (tries = 0; tries < (G.boot ? 90 : 9) && nT < maxT && nearE.length; tries++) {
      var e = M.pick(nearE), t = 0.1 + Math.random() * 0.8, x = e.h ? M.lerp(e.a.x, e.b.x, t) : e.a.x, y = e.h ? e.a.y : M.lerp(e.a.y, e.b.y, t), d = Math.hypot(x - cxp, y - cyp);
      if (d > 1400 || Math.hypot(x - p.x, y - p.y) < (G.boot ? 260 : 520)) continue;
      if (!G.boot && M.R.inView(x, y, 110)) continue;
      var free = e.len - e.a.box - e.b.box; if (free < 60) continue;
      if (spawnTraffic(e, t, Math.random() < 0.5)) nT++;
    }
    for (tries = 0; tries < (G.boot ? 140 : 10) && nP < maxP; tries++) {
      var a = Math.random() * 6.28, rr = (G.boot ? 120 : 360) + Math.random() * 520, px = p.x + mvx * 0.9 + Math.cos(a) * rr, py = p.y + mvy * 0.9 + Math.sin(a) * rr, k = map.tileAt(px, py);
      if (!map.WALK[k] || (k === TL.G && Math.random() < 0.6)) continue;
      if (!G.boot && M.R.inView(px, py, 30)) continue;
      var z = map.zoneAt(px, py); mkPed(px, py, k === TL.P && z && z.poi && Math.random() < 0.4); nP++;
    }
    G.boot = false;
    for (i = G.vehicles.length - 1; i >= 0; i--) {
      var v = G.vehicles[i]; if (v === p.veh || v.keep) continue;
      var dd = Math.hypot(v.x - p.x, v.y - p.y);
      if ((v.ai === 'traffic' && dd > 1650 && Math.hypot(v.x - cxp, v.y - cyp) > 1500) || (v.ai === 'police' && dd > 2400) || (v.sec < 0 && (v.ai === 'parked' || !v.ai) && dd > 1900)) G.vehicles.splice(i, 1);
    }
    for (i = G.peds.length - 1; i >= 0; i--) { var pd = G.peds[i]; if (Math.hypot(pd.x - p.x, pd.y - p.y) > 1050 && !M.R.inView(pd.x, pd.y, 60)) G.peds.splice(i, 1); }
  }

  /* ---------- Jugador a pie ---------- */
  function updFoot(dt, inp) {
    var p = G.player, mx = 0, my = 0, sp = 138;
    if (inp.m > 0.08) { mx = Math.cos(inp.ang) * inp.m; my = Math.sin(inp.ang) * inp.m; p.auto = null; }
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
    G.time += dt;
    // vehículos
    for (i = 0; i < G.vehicles.length; i++) {
      v = G.vehicles[i];
      if (v === p.veh) updPlayerCar(v, dt, inp);
      else if (v.ai === 'traffic') updTraffic(v, dt);
      else if (v.ai === 'police') updPolice(v, dt);
      else updParked(v, dt);
    }
    // choques entre vehículos (al menos uno "vivo": el del jugador, un patrulla o uno empujado)
    for (i = 0; i < G.vehicles.length; i++) {
      var a = G.vehicles[i], act = a === p.veh || a.ai === 'police' || ((a.ai === 'parked' || a.stun > 0) && (a.vx !== 0 || a.vy !== 0));
      if (!act) continue;
      for (j = 0; j < G.vehicles.length; j++) {
        var b = G.vehicles[j]; if (b === a) continue;
        var bAct = b === p.veh || b.ai === 'police' || ((b.ai === 'parked' || b.stun > 0) && (b.vx !== 0 || b.vy !== 0));
        if (bAct && j < i) continue;
        if (a.ai === 'police' && b.ai === 'traffic') continue; if (b.ai === 'police' && a.ai !== null && a.ai !== 'police' && a !== p.veh) continue;
        var hit = collidePair(a, b);
        if (hit > 0) {
          if (b.ai === 'traffic' && b.stun <= 0 && hit > 25) {
            b.stun = 1 + Math.min(1, hit / 300);
            if (a === p.veh) { say(b.x, b.y, M.pick(FR.bump)); E.liada(4, 6 + hit / 40, b.x, b.y, 'golpe'); if (M.audio) M.audio.honk(0.5, b); }
          }
          if (a === p.veh || b === p.veh) { if (hit > 40) E.impact(hit, a.x, a.y, 'coche'); var o = a === p.veh ? b : a; if (o.ai === 'parked' && hit > 90 && !o.mine) E.liada(3, 3, o.x, o.y, 'abolladura'); }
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
        v = G.vehicles[j]; var vs = Math.abs(v.vx) + Math.abs(v.vy); if (vs < 25) continue;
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
    if (slowT <= 0) { slowT = 0.3; updSectors(); spawnAmbient(); }
    updWanted(dt);
    if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
    for (i = G.bubbles.length - 1; i >= 0; i--) { G.bubbles[i].life -= dt; if (G.bubbles[i].life <= 0) G.bubbles.splice(i, 1); }
    for (i = G.floats.length - 1; i >= 0; i--) { var fl = G.floats[i]; fl.life -= dt; fl.y -= 26 * dt; if (fl.life <= 0) G.floats.splice(i, 1); }
    if (G.fade > 0) G.fade = Math.max(0, G.fade - dt * 0.9);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 3);
    // cámara
    var cam = G.cam, fx = p.veh ? p.veh.vx : p.vx || 0, fy = p.veh ? p.veh.vy : p.vy || 0, spd = Math.hypot(fx, fy);
    var zz = cam.zoom * (M.R.base || 1), hw = M.R.W / 2 / zz, hh = M.R.H / 2 / zz, la = p.veh ? 0.55 : 0.25;
    var tx = p.x + M.clamp(fx * la, -hw * 0.52, hw * 0.52), ty = p.y + M.clamp(fy * la, -hh * 0.4, hh * 0.4), kc = 1 - Math.exp(-4.5 * dt);
    cam.vx = fx; cam.vy = fy;
    cam.x += (tx - cam.x) * kc; cam.y += (ty - cam.y) * kc;
    var zt = p.veh ? M.lerp(1.1, 0.68, M.clamp(spd / 360, 0, 1)) : 1.5;
    cam.zoom += (zt - cam.zoom) * (1 - Math.exp(-2.2 * dt));
    if (G.shake > 0) { cam.x += (Math.random() - 0.5) * G.shake * 7; cam.y += (Math.random() - 0.5) * G.shake * 7; }
  };
})();
