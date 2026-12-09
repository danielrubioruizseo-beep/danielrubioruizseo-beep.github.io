'use strict';
/* Mapa real de una ciudad a partir de datos de OpenStreetMap (ver tools/osm_ciudad.py).
   Las calles conservan su trazado verdadero; se rasterizan en casillas para la lógica y en un
   campo de distancias para que las colisiones sigan la forma real de la calle. */
(function () {
  var T = M.T, U = 1.5, SEC = 16, CH = SEC * T, SWK = 24;
  var B = 0, R = 1, S = 2, P = 3, G = 4, W = 5, D = 6, L = 7, X = 8;
  M.TILE = { B: B, R: R, S: S, P: P, G: G, W: W, D: D, L: L, X: X };
  var SOLID = []; SOLID[B] = 1; SOLID[W] = 1; SOLID[L] = 1; SOLID[X] = 1;
  var WALK = []; WALK[S] = 1; WALK[P] = 1; WALK[G] = 1; WALK[D] = 1;
  // por clase de vía: [medio ancho, carriles por sentido, ancho de carril] en doble sentido y en sentido único
  var VIA = [[84, 2, 42, 56, 2, 46], [80, 2, 40, 52, 2, 44], [46, 1, 46, 44, 2, 40], [44, 1, 44, 34, 1, 44], [36, 1, 36, 27, 1, 40], [36, 1, 36, 30, 1, 40], [22, 1, 22, 22, 1, 22]];

  M.buildMap = function (cd, cfg) {
    cfg = cfg || {};
    var SX0 = Math.floor(cd.bb[0] * U / CH) - 1, SY0 = Math.floor(cd.bb[1] * U / CH) - 1, SX1 = Math.ceil(cd.bb[2] * U / CH) + 1, SY1 = Math.ceil(cd.bb[3] * U / CH) + 1;
    var X0 = SX0 * SEC, Y0 = SY0 * SEC, X1 = SX1 * SEC, Y1 = SY1 * SEC, GW = X1 - X0, GH = Y1 - Y0, SW = SX1 - SX0, SH = SY1 - SY0, OX = -X0, OY = -Y0;
    var tiles = new Uint8Array(GW * GH), sdf = new Int8Array(GW * GH).fill(127), zmap = new Uint8Array(GW * GH), zones = [null], side = cd.izq ? -1 : 1, i, j, k;
    function I(x, y) { return (y + OY) * GW + x + OX; }
    function inb(x, y) { return x >= X0 && y >= Y0 && x < X1 && y < Y1; }
    function tAt(x, y) { return inb(x, y) ? tiles[I(x, y)] : X; }
    function dec(a, o) { var p = [], x = a[o] * U, y = a[o + 1] * U; p.push({ x: x, y: y }); for (var q = o + 2; q < a.length; q += 2) { x += a[q] * U; y += a[q + 1] * U; p.push({ x: x, y: y }); } return p; }
    function LL(lat, lon) { return { x: (lon - cd.lon0) * cd.kx * 2 * U, y: -(lat - cd.lat0) * cd.ky * 2 * U }; }

    /* ---------- 1. Parques, agua y plazas ---------- */
    function fillPoly(p, t, zn) {
      var y0 = 1e9, y1 = -1e9, q; for (q = 0; q < p.length; q++) { if (p[q].y < y0) y0 = p[q].y; if (p[q].y > y1) y1 = p[q].y; }
      for (var ty = Math.max(Y0, Math.floor(y0 / T)); ty <= Math.min(Y1 - 1, Math.floor(y1 / T)); ty++) {
        var yy = (ty + 0.5) * T, xs = [];
        for (q = 0; q < p.length; q++) { var a = p[q], b = p[(q + 1) % p.length]; if ((a.y <= yy && b.y > yy) || (b.y <= yy && a.y > yy)) xs.push(a.x + (yy - a.y) / (b.y - a.y) * (b.x - a.x)); }
        xs.sort(function (m, n) { return m - n; });
        for (q = 0; q + 1 < xs.length; q += 2) for (var tx = Math.max(X0, Math.ceil(xs[q] / T - 0.5)); tx <= Math.min(X1 - 1, Math.floor(xs[q + 1] / T - 0.5)); tx++) { tiles[I(tx, ty)] = t; if (zn) zmap[I(tx, ty)] = zn; }
      }
    }
    function cen(p) { var x = 0, y = 0; for (var q = 0; q < p.length; q++) { x += p[q].x; y += p[q].y; } return { x: x / p.length, y: y / p.length }; }
    var polys = { parques: [], agua: [], plazas: [] };
    ['parques', 'agua', 'plazas'].forEach(function (kind) {
      cd[kind].forEach(function (a) {
        var p = dec(a, 1), name = cd.nombres[a[0]], zn = 0, c = cen(p);
        if (name && kind !== 'agua' && zones.length < 255) { zones.push({ name: name, poi: 1, x: c.x, y: c.y, kind: kind }); zn = zones.length - 1; }
        polys[kind].push({ p: p, name: name, c: c, x0: Math.min.apply(null, p.map(function (q) { return q.x; })), x1: Math.max.apply(null, p.map(function (q) { return q.x; })), y0: Math.min.apply(null, p.map(function (q) { return q.y; })), y1: Math.max.apply(null, p.map(function (q) { return q.y; })) });
        fillPoly(p, kind === 'parques' ? G : kind === 'agua' ? W : P, zn);
      });
    });
    /* ---------- 2. Mar: relleno desde puntos de mar, con la línea de costa como barrera ---------- */
    var costa = cd.costa.map(function (a) { return dec(a, 0); });
    if (cd.mar && cd.mar.length && costa.length) {
      var bar = new Uint8Array(GW * GH), n = 0, st = [], idx;
      costa.forEach(function (p) { for (var q = 1; q < p.length; q++) { var l = Math.hypot(p[q].x - p[q - 1].x, p[q].y - p[q - 1].y), m = Math.max(1, Math.ceil(l / (T / 3))); for (var s = 0; s <= m; s++) { var tx = Math.floor((p[q - 1].x + (p[q].x - p[q - 1].x) * s / m) / T), ty = Math.floor((p[q - 1].y + (p[q].y - p[q - 1].y) * s / m) / T); if (inb(tx, ty)) bar[I(tx, ty)] = 1; } } });
      var sea = new Uint8Array(GW * GH), mx0 = Math.floor(cd.bb[0] * U / T) + OX, my0 = Math.floor(cd.bb[1] * U / T) + OY, mx1 = Math.floor(cd.bb[2] * U / T) + OX, my1 = Math.floor(cd.bb[3] * U / T) + OY;
      cd.mar.forEach(function (m) { var tx = Math.floor(m[0] * U / T), ty = Math.floor(m[1] * U / T); if (inb(tx, ty) && !bar[I(tx, ty)]) st.push(I(tx, ty)); });
      while (st.length) {
        idx = st.pop(); if (sea[idx] || bar[idx] || tiles[idx] !== B) continue;
        var xx = idx % GW, yy0 = (idx - xx) / GW; if (xx < mx0 || xx > mx1 || yy0 < my0 || yy0 > my1) continue;   // el margen exterior no conecta mar y tierra
        sea[idx] = 1; n++;
        if (xx > 0) st.push(idx - 1); if (xx < GW - 1) st.push(idx + 1); if (idx >= GW) st.push(idx - GW); if (idx < GW * (GH - 1)) st.push(idx + GW);
      }
      if (n < GW * GH * 0.75) for (idx = 0; idx < sea.length; idx++) {
        var ex = idx % GW, ey = (idx - ex) / GW;
        if (sea[idx] || (tiles[idx] === B && (ex < mx0 || ex > mx1 || ey < my0 || ey > my1) && sea[M.clamp(ey, my0, my1) * GW + M.clamp(ex, mx0, mx1)])) tiles[idx] = W;
      }
    }

    /* ---------- 3. Grafo de calles ---------- */
    var nodes = [], nodeKey = {}, edges = [], peat = [];
    function node(x, y) { var key = Math.round(x) + ',' + Math.round(y), nd = nodeKey[key]; if (!nd) { nd = nodeKey[key] = { id: nodes.length, x: x, y: y, edges: [], R: 0, box: 0 }; nodes.push(nd); } return nd; }
    cd.vias.forEach(function (a) {
      var cls = a[0] & 15, pts = dec(a, 3), ow = !!a[2], v = VIA[cls], w = ow ? v[3] : v[0], cum = [0], len = 0;
      for (var q = 1; q < pts.length; q++) { len += Math.hypot(pts[q].x - pts[q - 1].x, pts[q].y - pts[q - 1].y); cum.push(len); }
      if (len < 2) return;
      var e = { id: edges.length, a: node(pts[0].x, pts[0].y), b: node(pts[pts.length - 1].x, pts[pts.length - 1].y), pts: pts, cum: cum, len: len, cls: cls, rb: !!(a[0] & 16), tun: !!(a[0] & 32), name: cd.nombres[a[1]] || '', oneway: ow, w: w, lanes: ow ? v[4] : v[1], lw: ow ? v[5] : v[2], m30: cls === 0, hw: w / T, peat: cls === 6, sw: cls === 6 ? 8 : cls >= 4 ? 15 : SWK };
      if (cls === 6) e.oneway = false;
      if (e.a === e.b && len < 30) return;
      edges.push(e); e.a.edges.push(e); if (e.b !== e.a) e.b.edges.push(e);
    });
    // Avenidas de doble calzada: dos sentidos únicos paralelos se reparten el ancho para no pisarse
    (function () {
      var cell = 256, grid = {}, ows = edges.filter(function (e) { return e.oneway && !e.rb && !e.peat; }), PASO = 50;
      ows.forEach(function (e) {
        for (var s = Math.min(15, e.len / 2); s < e.len; s += PASO) { var q = edgePos(e, s), k = Math.floor(q.x / cell) + ',' + Math.floor(q.y / cell); (grid[k] = grid[k] || []).push({ e: e, x: q.x, y: q.y, tx: q.tx, ty: q.ty }); }
      });
      ows.forEach(function (e) {
        var best = 1e9, sg = 0;
        for (var s = Math.min(15, e.len / 2); s < e.len; s += PASO) {
          var q = edgePos(e, s), cx = Math.floor(q.x / cell), cy = Math.floor(q.y / cell);
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
            var l = grid[(cx + dx) + ',' + (cy + dy)]; if (!l) continue;
            for (var z = 0; z < l.length; z++) {
              var o = l[z]; if (o.e === e || q.tx * o.tx + q.ty * o.ty > -0.6) continue;
              var rx = o.x - q.x, ry = o.y - q.y, lat = -rx * q.ty + ry * q.tx; if (Math.abs(rx * q.tx + ry * q.ty) > PASO * 0.6 || Math.abs(lat) < 6) continue;
              if (Math.abs(lat) < best) { best = Math.abs(lat); sg = lat > 0 ? 1 : -1; }
            }
          }
        }
        if (best < e.w * 2 + 6) e.dual = { d: best, sg: sg };
      });
      ows.forEach(function (e) {
        if (!e.dual) return;
        var d = e.dual.d, w = Math.max(15, Math.min(e.w, d / 2 - 1));
        e.off = d < 32 ? -e.dual.sg * (32 - d) / 2 : 0;          // muy juntas: los carriles se abren hacia fuera
        e.w = w; e.lanes = w >= 34 ? 2 : 1; e.lw = 2 * w / e.lanes; e.hw = w / T;
      });
    })();
    // Sentidos únicos sin salida legal (recorte del mapa, peatonales…): pasan a doble sentido para poder dar la vuelta
    edges.forEach(function (e) {
      if (!e.oneway || e.peat) return;
      for (var i = 0; i < e.b.edges.length; i++) { var o = e.b.edges[i]; if (o !== e && !o.peat && (!o.oneway || o.a === e.b)) return; }
      e.oneway = false; e.lanes = Math.max(1, Math.round(e.lanes / 2)); e.lw = e.w / e.lanes; e.off = 0;
    });
    // Bolsas de calles de las que solo se sale a contramano: el sentido único por el que se entra pasa a doble sentido
    var nBolsas = 0;
    (function () {
      function otro(o, n) { return o.a === n ? o.b : o.a; }
      function alcance(n0, atras) {   // nodos a los que se llega desde n0 (o, hacia atrás, desde los que se llega a n0)
        var seen = {}, st = [n0], c = 0; seen[n0.id] = 1;
        while (st.length) {
          var n = st.pop(); c++;
          for (var i = 0; i < n.edges.length; i++) { var o = n.edges[i]; if (o.peat) continue; var y = otro(o, n); if (seen[y.id]) continue; if (o.oneway && (atras ? o.b !== n : o.a !== n)) continue; seen[y.id] = 1; st.push(y); }
        }
        return { seen: seen, n: c };
      }
      var cand = nodes.filter(function (n) { return n.edges.length >= 4; }), seed = null, best = 0, k, vuelta;
      for (k = 0; k < 6 && cand.length; k++) { var c0 = cand[Math.floor(cand.length * (k + 0.5) / 6)], r = alcance(c0, false).n; if (r > best) { best = r; seed = c0; } }
      nBolsas = 0;
      for (vuelta = 0; seed && vuelta < 6; vuelta++) {
        var ok = alcance(seed, true).seen, cambios = 0;
        edges.forEach(function (e) { if (e.oneway && !e.peat && ok[e.a.id] && !ok[e.b.id]) { e.oneway = false; e.lanes = Math.max(1, Math.round(e.lanes / 2)); e.lw = e.w / e.lanes; e.off = 0; cambios++; } });
        nBolsas += cambios; if (!cambios) break;
      }
    })();
    nodes.forEach(function (nd) { var m = 30; nd.edges.forEach(function (e) { if (e.w > m) m = e.w; }); nd.box = m + 18; });

    /* ---------- 4. Rasterizado de calles: casillas y campo de distancias ---------- */
    function paint(pts, w, sw, kind) {
      var rad = w + sw + T * 0.75;
      for (var q = 1; q < pts.length; q++) {
        var ax = pts[q - 1].x, ay = pts[q - 1].y, dx = pts[q].x - ax, dy = pts[q].y - ay, l2 = dx * dx + dy * dy || 1;
        var tx0 = Math.max(X0, Math.floor((Math.min(ax, ax + dx) - rad) / T)), tx1 = Math.min(X1 - 1, Math.floor((Math.max(ax, ax + dx) + rad) / T)), ty0 = Math.max(Y0, Math.floor((Math.min(ay, ay + dy) - rad) / T)), ty1 = Math.min(Y1 - 1, Math.floor((Math.max(ay, ay + dy) + rad) / T));
        for (var ty = ty0; ty <= ty1; ty++) for (var tx = tx0; tx <= tx1; tx++) {
          var px = (tx + 0.5) * T - ax, py = (ty + 0.5) * T - ay, t = M.clamp((px * dx + py * dy) / l2, 0, 1), d = Math.hypot(px - dx * t, py - dy * t), id = I(tx, ty), f = Math.round((d - w - sw) / 4);
          if (f < sdf[id]) sdf[id] = f < -127 ? -127 : f;
          if (d < w) { if (tiles[id] !== R) tiles[id] = kind; }
          else if (d < w + sw + 14 && tiles[id] === B) tiles[id] = S;
        }
      }
    }
    edges.forEach(function (e) { if (e.peat) paint(e.pts, e.w, e.sw, P); });
    edges.forEach(function (e) { if (!e.peat) paint(e.pts, e.w + Math.abs(e.off || 0), e.sw, R); });
    // isletas de rotonda
    var sprites = [], rbPar = {};
    function rbFind(q) { while (rbPar[q] !== undefined && rbPar[q] !== q) q = rbPar[q]; return q; }
    edges.forEach(function (e) { if (e.rb) { var a = rbFind(e.a.id), b = rbFind(e.b.id); rbPar[a] = a; rbPar[b] = a; } });
    var rbG = {};
    edges.forEach(function (e) { if (e.rb) { var r = rbFind(e.a.id); (rbG[r] = rbG[r] || []).push(e); } });
    Object.keys(rbG).forEach(function (r) {
      var es = rbG[r], sx = 0, sy = 0, n = 0, w = 0; es.forEach(function (e) { e.pts.forEach(function (q) { sx += q.x; sy += q.y; n++; }); w = Math.max(w, e.w); });
      var cx = sx / n, cy = sy / n, rad = 0; es.forEach(function (e) { e.pts.forEach(function (q) { rad += Math.hypot(q.x - cx, q.y - cy); }); }); rad = rad / n - w - 6;
      if (rad < 26) return;
      for (var ty = Math.floor((cy - rad) / T); ty <= (cy + rad) / T; ty++) for (var tx = Math.floor((cx - rad) / T); tx <= (cx + rad) / T; tx++) if (inb(tx, ty) && Math.hypot((tx + 0.5) * T - cx, (ty + 0.5) * T - cy) < rad && tiles[I(tx, ty)] !== R) { tiles[I(tx, ty)] = P; }
      if (rad > 44) sprites.push({ key: rad > 90 ? 'fuente' : 'fuentePeq', x: cx, y: cy + 4, r: rad > 90 ? 34 : 18, sc: rad > 90 ? Math.min(1.5, rad / 80) : 1, isla: rad });
    });
    // sectores sin ninguna calle a dos sectores a la redonda
    var hay = new Uint8Array(SW * SH), vacio = new Uint8Array(SW * SH);
    edges.forEach(function (e) { e.pts.forEach(function (q) { var cx = Math.floor(q.x / CH) - SX0, cy = Math.floor(q.y / CH) - SY0; if (cx >= 0 && cy >= 0 && cx < SW && cy < SH) hay[cy * SW + cx] = 1; }); });
    for (j = 0; j < SH; j++) for (i = 0; i < SW; i++) { var any = 0; for (var dy2 = -2; dy2 <= 2 && !any; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++) { var xx2 = i + dx2, yy2 = j + dy2; if (xx2 >= 0 && yy2 >= 0 && xx2 < SW && yy2 < SH && hay[yy2 * SW + xx2]) { any = 1; break; } } vacio[j * SW + i] = any ? 0 : 1; }
    // remate: zonas libres, agua, huecos sin calles y borde
    for (j = Y0; j < Y1; j++) for (i = X0; i < X1; i++) {
      var id = I(i, j), t = tiles[id];
      if (i < X0 + 2 || j < Y0 + 2 || i >= X1 - 2 || j >= Y1 - 2) { tiles[id] = X; sdf[id] = 60; continue; }
      if (t === B && sdf[id] >= 112 && vacio[Math.floor((j - Y0) / SEC) * SW + Math.floor((i - X0) / SEC)]) { tiles[id] = t = G; }   // descampado lejos de toda calle
      if ((t === G || t === P || t === D) && sdf[id] > -5) sdf[id] = -5;
      else if (t === W && sdf[id] >= 0) sdf[id] = 30;
    }
    function sdfAt(wx, wy) { // distancia a la pared más cercana (negativa = libre), interpolada
      var gx = wx / T - 0.5, gy = wy / T - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
      if (ix < X0 || iy < Y0 || ix >= X1 - 1 || iy >= Y1 - 1) return 200;
      var o = I(ix, iy);
      return ((sdf[o] * (1 - fx) + sdf[o + 1] * fx) * (1 - fy) + (sdf[o + GW] * (1 - fx) + sdf[o + GW + 1] * fx) * fy) * 4;
    }
    function tileAt(wx, wy) { return tAt(Math.floor(wx / T), Math.floor(wy / T)); }
    function solidAt(wx, wy) { var tx = Math.floor(wx / T), ty = Math.floor(wy / T); return !inb(tx, ty) || sdf[I(tx, ty)] > 0; }

    /* ---------- 5. Índice espacial de tramos ---------- */
    var segIdx = [], edgeIdx = [];
    for (i = 0; i < SW * SH; i++) { segIdx.push(null); edgeIdx.push(null); }
    function secIdx(cx, cy) { return (cx < SX0 || cy < SY0 || cx >= SX1 || cy >= SY1) ? -1 : (cy - SY0) * SW + cx - SX0; }
    edges.forEach(function (e) {
      var m = e.w + e.sw + 10, seen = {};
      for (var q = 1; q < e.pts.length; q++) {
        var a = e.pts[q - 1], b = e.pts[q];
        for (var cy = Math.floor((Math.min(a.y, b.y) - m) / CH); cy <= Math.floor((Math.max(a.y, b.y) + m) / CH); cy++) for (var cx = Math.floor((Math.min(a.x, b.x) - m) / CH); cx <= Math.floor((Math.max(a.x, b.x) + m) / CH); cx++) {
          var s = secIdx(cx, cy); if (s < 0) continue;
          (segIdx[s] = segIdx[s] || []).push(e, q);
          if (!seen[s]) { seen[s] = 1; (edgeIdx[s] = edgeIdx[s] || []).push(e); }
        }
      }
    });
    function edgesNear(wx, wy, rad) { // tramos cuyas casillas de sector tocan el círculo
      var out = [], c0 = Math.floor((wx - rad) / CH), c1 = Math.floor((wx + rad) / CH), r0 = Math.floor((wy - rad) / CH), r1 = Math.floor((wy + rad) / CH);
      for (var cy = r0; cy <= r1; cy++) for (var cx = c0; cx <= c1; cx++) { var s = secIdx(cx, cy), l = s < 0 ? null : edgeIdx[s]; if (l) for (var q = 0; q < l.length; q++) if (out.indexOf(l[q]) < 0) out.push(l[q]); }
      return out;
    }
    function nearestEdge(px, py) {
      var best = null, bd = 1e18, bs = 0, bx = 0, by = 0, sx = Math.floor(px / CH), sy = Math.floor(py / CH);
      for (var rad = 1; rad <= 9 && !best; rad += (rad < 3 ? 2 : 3)) {
        for (var cy = sy - rad; cy <= sy + rad; cy++) for (var cx = sx - rad; cx <= sx + rad; cx++) {
          var s = secIdx(cx, cy), l = s < 0 ? null : segIdx[s]; if (!l) continue;
          for (var q = 0; q < l.length; q += 2) {
            var e = l[q], k2 = l[q + 1], a = e.pts[k2 - 1], dx = e.pts[k2].x - a.x, dy = e.pts[k2].y - a.y, l2 = dx * dx + dy * dy || 1, t = M.clamp(((px - a.x) * dx + (py - a.y) * dy) / l2, 0, 1), qx = a.x + dx * t, qy = a.y + dy * t, d = (px - qx) * (px - qx) + (py - qy) * (py - qy);
            if (d < bd) { bd = d; best = e; bs = e.cum[k2 - 1] + Math.sqrt(l2) * t; bx = qx; by = qy; }
          }
        }
      }
      if (!best) { best = edges[0]; bs = 0; bx = best.pts[0].x; by = best.pts[0].y; bd = (px - bx) * (px - bx) + (py - by) * (py - by); }
      return { e: best, d: Math.sqrt(bd), s: bs, t: bs / best.len, x: bx, y: by };
    }
    function edgePos(e, s) {
      var c = e.cum, Pp = e.pts, q = 1; s = M.clamp(s, 0, e.len);
      while (q < c.length - 1 && c[q] < s) q++;
      var l = c[q] - c[q - 1] || 1, t = (s - c[q - 1]) / l;
      return { x: Pp[q - 1].x + (Pp[q].x - Pp[q - 1].x) * t, y: Pp[q - 1].y + (Pp[q].y - Pp[q - 1].y) * t, tx: (Pp[q].x - Pp[q - 1].x) / l, ty: (Pp[q].y - Pp[q - 1].y) / l };
    }
    function edgeProj(e, px, py) {
      var Pp = e.pts, bd = 1e18, bs = 0, bx = 0, by = 0;
      for (var q = 1; q < Pp.length; q++) {
        var ax = Pp[q - 1].x, ay = Pp[q - 1].y, dx = Pp[q].x - ax, dy = Pp[q].y - ay, l2 = dx * dx + dy * dy || 1, t = M.clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1), qx = ax + dx * t, qy = ay + dy * t, d = (px - qx) * (px - qx) + (py - qy) * (py - qy);
        if (d < bd) { bd = d; bs = e.cum[q - 1] + Math.sqrt(l2) * t; bx = qx; by = qy; }
      }
      return { s: bs, d: Math.sqrt(bd), x: bx, y: by };
    }
    function laneOffset(e, lane) { return e.oneway ? (lane - (e.lanes - 1) / 2) * e.lw + (e.off || 0) : (lane + 0.5) * e.lw * side; }
    function lanePoint(e, s, dir, lane) {
      var q = edgePos(e, s), dx = q.tx * dir, dy = q.ty * dir, off = laneOffset(e, lane);
      return { x: q.x - dy * off, y: q.y + dx * off, tx: dx, ty: dy };
    }
    function trim(e, nd) { return Math.min(nd.box, e.len * 0.42); }
    // puntos de paso de un carril, del principio al final del tramo en el sentido dir
    function lanePath(e, dir, lane, s0) {
      var out = [], a = trim(e, e.a), b = e.len - trim(e, e.b), from = dir > 0 ? Math.max(a, s0 === undefined ? a : s0) : Math.min(b, s0 === undefined ? b : s0), to = dir > 0 ? b : a, q;
      if (dir > 0) { for (q = 1; q < e.cum.length - 1; q++) if (e.cum[q] > from + 12 && e.cum[q] < to - 12) out.push(lanePoint(e, e.cum[q], dir, lane)); }
      else { for (q = e.cum.length - 2; q > 0; q--) if (e.cum[q] < from - 12 && e.cum[q] > to + 12) out.push(lanePoint(e, e.cum[q], dir, lane)); }
      out.push(lanePoint(e, to, dir, lane));
      return out;
    }
    // enlace curvo entre el final de un carril y el principio del siguiente
    function connector(nd, e1, d1, l1, e2, d2, l2) {
      var p0 = lanePoint(e1, d1 > 0 ? e1.len - trim(e1, e1.b) : trim(e1, e1.a), d1, l1), p2 = lanePoint(e2, d2 > 0 ? trim(e2, e2.a) : e2.len - trim(e2, e2.b), d2, l2), out = [];
      var den = p0.tx * p2.ty - p0.ty * p2.tx, cxp, cyp;
      if (Math.abs(den) < 0.15) { cxp = (p0.x + p2.x) / 2; cyp = (p0.y + p2.y) / 2; }
      else { var tt = ((p2.x - p0.x) * p2.ty - (p2.y - p0.y) * p2.tx) / den; tt = M.clamp(tt, 0, 400); cxp = p0.x + p0.tx * tt; cyp = p0.y + p0.ty * tt; }
      for (var q = 1; q <= 3; q++) { var t = q / 4, u = 1 - t; out.push({ x: u * u * p0.x + 2 * u * t * cxp + t * t * p2.x, y: u * u * p0.y + 2 * u * t * cyp + t * t * p2.y, slow: 1 }); }
      out.push({ x: p2.x, y: p2.y, slow: 1 });
      return out;
    }

    /* ---------- 6. Rutas ---------- */
    var fieldCache = { key: '' };
    function fieldTo(tx, ty) {
      var key = Math.round(tx / 8) + ',' + Math.round(ty / 8);
      if (fieldCache.key === key) return fieldCache;
      var ne = nearestEdge(tx, ty), f = new Float64Array(nodes.length).fill(1e9), heap = [], hn = 0;
      function push(d, id) { var q = hn++; heap[q] = [d, id]; while (q > 0) { var pq = (q - 1) >> 1; if (heap[pq][0] <= heap[q][0]) break; var tmp = heap[pq]; heap[pq] = heap[q]; heap[q] = tmp; q = pq; } }
      function pop() { var top = heap[0]; hn--; if (hn > 0) { heap[0] = heap[hn]; var q = 0; for (;;) { var l = q * 2 + 1, r = l + 1, m = q; if (l < hn && heap[l][0] < heap[m][0]) m = l; if (r < hn && heap[r][0] < heap[m][0]) m = r; if (m === q) break; var tmp = heap[m]; heap[m] = heap[q]; heap[q] = tmp; q = m; } } return top; }
      f[ne.e.a.id] = ne.s; push(ne.s, ne.e.a.id);
      if (!ne.e.oneway || true) { f[ne.e.b.id] = Math.min(f[ne.e.b.id], ne.e.len - ne.s); push(ne.e.len - ne.s, ne.e.b.id); }
      while (hn) {
        var it = pop(), d = it[0], u = nodes[it[1]]; if (d > f[u.id]) continue;
        for (var q = 0; q < u.edges.length; q++) {
          var e = u.edges[q], o = e.a === u ? e.b : e.a; if (e.oneway && e.b !== u) continue;   // se llega a u circulando de o hacia u
          var w = d + e.len * (e.cls === 0 ? 0.7 : e.cls <= 2 ? 0.85 : e.cls === 6 ? 3 : 1);
          if (w < f[o.id]) { f[o.id] = w; push(w, o.id); }
        }
      }
      fieldCache = { key: key, f: f, ne: ne };
      return fieldCache;
    }
    function nextToward(nd, f) {
      var best = null, bd = f[nd.id];
      for (var q = 0; q < nd.edges.length; q++) { var e = nd.edges[q], o = e.a === nd ? e.b : e.a; if (e.oneway && e.a !== nd) continue; if (f[o.id] < bd - 0.01) { bd = f[o.id]; best = { n: o, e: e }; } }
      return best;
    }
    function route(px, py, tx, ty) {
      var fc = fieldTo(tx, ty), f = fc.f, ne = nearestEdge(px, py), e = ne.e, pts = [{ x: px, y: py }, { x: ne.x, y: ne.y }], q;
      pts.nodes = [];
      function along(ed, s0, s1) { var c = ed.cum; if (s1 > s0) { for (q = 1; q < c.length - 1; q++) if (c[q] > s0 && c[q] < s1) pts.push(ed.pts[q]); } else { for (q = c.length - 2; q > 0; q--) if (c[q] < s0 && c[q] > s1) pts.push(ed.pts[q]); } }
      if (e === fc.ne.e) along(e, ne.s, fc.ne.s);
      else {
        var ca = ne.s + f[e.a.id] + (e.oneway ? 400 : 0), cb = e.len - ne.s + f[e.b.id], nd = ca < cb ? e.a : e.b, guard = 0;
        along(e, ne.s, nd === e.a ? 0 : e.len); pts.push({ x: nd.x, y: nd.y }); pts.nodes.push(nd);
        while (nd !== fc.ne.e.a && nd !== fc.ne.e.b && guard++ < 1500) {
          var nx = nextToward(nd, f); if (!nx) break;
          along(nx.e, nx.e.a === nd ? 0 : nx.e.len, nx.e.a === nd ? nx.e.len : 0);
          nd = nx.n; pts.push({ x: nd.x, y: nd.y }); pts.nodes.push(nd);
        }
        along(fc.ne.e, nd === fc.ne.e.a ? 0 : fc.ne.e.len, fc.ne.s);
      }
      pts.push({ x: fc.ne.x, y: fc.ne.y }, { x: tx, y: ty });
      return pts;
    }

    /* Ruta corta y acotada, para conducir siguiendo el dedo: desde el tramo e0 (posición s0, sentido dir0)
       hasta el punto ts del tramo te. Va por donde el jugador señala: admite media vuelta y sentido contrario
       (con recargo, para preferir el camino legal si es parecido), salvo en autopista. */
    function rutaCorta(e0, s0, dir0, te, ts, lim) {
      lim = lim || 3400;
      var rem = dir0 > 0 ? e0.len - s0 : s0, UP = 190, pts = [], q;
      function tramo(ed, a, b2) { var c = ed.cum, k; if (b2 > a) { for (k = 1; k < c.length - 1; k++) if (c[k] > a && c[k] < b2) pts.push(ed.pts[k]); } else { for (k = c.length - 2; k > 0; k--) if (c[k] < a && c[k] > b2) pts.push(ed.pts[k]); } var z = edgePos(ed, b2); pts.push({ x: z.x, y: z.y }); }
      if (te === e0) {
        var ah = dir0 * (ts - s0);
        if (ah >= -8) { tramo(e0, s0, ts); return { same: 1, nodes: [], eds: [], te: te, ts: ts, tdir: dir0, cost: Math.max(0, ah), pts: pts }; }
        if (!(e0.oneway && e0.cls === 0)) { tramo(e0, s0, ts); return { same: 1, uturn: 1, nodes: [], eds: [], te: te, ts: ts, tdir: -dir0, cost: -ah + UP, pts: pts }; }
      }
      var dist = {}, prev = {}, pe = {}, heap = [], hn = 0, N0 = dir0 > 0 ? e0.b : e0.a, B0 = dir0 > 0 ? e0.a : e0.b;
      function push(d, n) { var i = hn++; heap[i] = [d, n]; while (i > 0) { var pi = (i - 1) >> 1; if (heap[pi][0] <= heap[i][0]) break; var t = heap[pi]; heap[pi] = heap[i]; heap[i] = t; i = pi; } }
      function pop() { var top = heap[0]; hn--; if (hn > 0) { heap[0] = heap[hn]; var i = 0; for (;;) { var l = i * 2 + 1, r = l + 1, m = i; if (l < hn && heap[l][0] < heap[m][0]) m = l; if (r < hn && heap[r][0] < heap[m][0]) m = r; if (m === i) break; var t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m; } } return top; }
      function rel(d, n, from, ed) { if (dist[n.id] === undefined || d < dist[n.id]) { dist[n.id] = d; prev[n.id] = from; pe[n.id] = ed; push(d, n); } }
      rel(rem, N0, null, null);
      if (!(e0.oneway && e0.cls === 0) && B0 !== N0) rel((e0.len - rem) * (e0.oneway && dir0 > 0 ? 1.6 : 1) + UP, B0, null, null);
      var best = 1e9, goal = null, gdir = 1;
      while (hn) {
        var it = pop(), d = it[0], u = it[1]; if (d > dist[u.id]) continue; if (d >= best || d > lim) break;
        if (u === te.a && d + ts < best && !(prev[u.id] === null && te === e0)) { best = d + ts; goal = u; gdir = 1; }
        var wb = (te.len - ts) * (te.oneway ? 1.6 : 1);
        if (u === te.b && !(te.oneway && te.cls === 0) && d + wb < best && !(prev[u.id] === null && te === e0)) { best = d + wb; goal = u; gdir = -1; }
        for (q = 0; q < u.edges.length; q++) {
          var ed = u.edges[q], contra = ed.oneway && ed.a !== u; if (contra && ed.cls === 0) continue; if (prev[u.id] === null && ed === e0) continue;
          var o = ed.a === u ? ed.b : ed.a; if (o === u) continue;
          rel(d + ed.len * (ed.cls === 0 ? 0.7 : ed.cls <= 2 ? 0.85 : ed.cls === 6 ? 3 : 1) * (contra ? 1.6 : 1), o, u, ed);
        }
      }
      if (!goal) return null;
      var nodes = [goal], eds = [te], n = goal;
      while (prev[n.id]) { eds.unshift(pe[n.id]); n = prev[n.id]; nodes.unshift(n); }
      var ut = n === B0 && B0 !== N0;
      tramo(e0, s0, n === e0.b ? e0.len : 0);
      for (q = 0; q < eds.length - 1; q++) tramo(eds[q], eds[q].a === nodes[q] ? 0 : eds[q].len, eds[q].a === nodes[q] ? eds[q].len : 0);
      tramo(te, gdir > 0 ? 0 : te.len, ts);
      return { nodes: nodes, eds: eds, te: te, ts: ts, tdir: gdir, cost: best, uturn: ut ? 1 : 0, pts: pts };
    }

    /* ---------- 7. Sectores: edificios, árboles, aparcados y mobiliario, generados al acercarse ---------- */
    var secs = {}, sprIdx = {}, BINS = ['binY', 'binB', 'binG', 'binK'], extraHaz = {};
    function addSprite(o) { sprites.push(o); }
    function bucket() { sprIdx = {}; sprites.forEach(function (o) { var s = secIdx(Math.floor(o.x / CH), Math.floor(o.y / CH)); if (s >= 0) (sprIdx[s] = sprIdx[s] || []).push(o); }); for (var q in secs) if (secs[q]) { secs[q].sprites = sprIdx[q] || []; } }
    function secAt(cx, cy) {
      var si = secIdx(cx, cy); if (si < 0) return null;
      var sc = secs[si]; if (sc) return sc;
      sc = secs[si] = { parked: [], props: [], trees: [], lamps: [], pigeons: [], builds: [], sprites: sprIdx[si] || [], haz: (extraHaz[si] || []).slice(), statics: [], cx: cx, cy: cy };
      var tx0 = cx * SEC, ty0 = cy * SEC, used = new Uint8Array(SEC * SEC), x, y, q;
      function free(bx, by) { return bx >= 0 && by >= 0 && bx < SEC && by < SEC && tiles[I(tx0 + bx, ty0 + by)] === B && !used[by * SEC + bx]; }
      var seed = (cx * 73856093) ^ (cy * 19349663), rng = M.rng(seed);
      for (y = 0; y < SEC; y++) for (x = 0; x < SEC; x++) {
        if (!free(x, y)) continue;
        var mw = 2 + ((rng() * 4) | 0), mh = 2 + ((rng() * 4) | 0), w = 0, h = 1;
        while (w < mw && free(x + w, y)) w++;
        if (free(x + w, y) && !free(x + w + 1, y)) w++;
        outer: while (h < mh) { for (q = 0; q < w; q++) if (!free(x + q, y + h)) break outer; h++; }
        var ok = true; for (q = 0; q < w; q++) if (!free(x + q, y + h)) ok = false; if (ok && !free(x, y + h + 1)) h++;
        for (var by = 0; by < h; by++) for (var bx = 0; bx < w; bx++) used[(y + by) * SEC + x + bx] = 1;
        sc.builds.push({ x: tx0 + x, y: ty0 + y, w: w, h: h, st: styleAt((tx0 + x) * T, (ty0 + y) * T), seed: (rng() * 1e9) | 0 });
      }
      for (y = 0; y < SEC; y++) for (x = 0; x < SEC; x++) {
        var tx = tx0 + x, ty = ty0 + y, t = tiles[I(tx, ty)], hh = M.hash2(tx, ty, 7), wx = (tx + 0.5) * T, wy = (ty + 0.5) * T;
        if (t === S) {
          if (hh < 0.05) {
            var ne = nearestEdge(wx, wy), e = ne.e, da = ne.s, db = e.len - ne.s;
            if (e.cls > 0 && !e.peat && ne.d > e.w * 0.6 && ne.d < e.w + e.sw + 26 && da > e.a.box + 40 && db > e.b.box + 40) {
              var qd = edgePos(e, ne.s), sd = ((wx - ne.x) * -qd.ty + (wy - ne.y) * qd.tx) >= 0 ? 1 : -1, off = e.w + Math.abs(e.off || 0) + (e.sw > 20 ? 13 : 3);
              if (e.dual && sd === e.dual.sg) continue;                    // nunca en la mediana de una avenida doble
              if (e.sw < 20 && sd !== ((e.id & 1) ? 1 : -1)) continue;   // en calles estrechas se aparca a un solo lado
              var dir = e.oneway ? 1 : sd * side;
              sc.parked.push({ x: ne.x - qd.ty * off * sd, y: ne.y + qd.tx * off * sd, a: Math.atan2(qd.ty * dir, qd.tx * dir), s: (hh * 1e6) | 0 });
            }
          } else if (hh < 0.17 && ((tx + ty) & 1) === 0 && sdfAt(wx, wy) < -8) sc.trees.push({ x: wx, y: wy, r: 15 + hh * 30 % 5, k: 0 });
          else if (hh > 0.30 && hh < 0.33 && sdfAt(wx, wy) < -5) sc.props.push({ x: wx, y: wy, k: BINS[(hh * 1e4 | 0) % 4] });
          else if (hh > 0.33 && hh < 0.345 && sdfAt(wx, wy) < -5) sc.props.push({ x: wx, y: wy, k: 'scooter', a: hh * 100 });
          else if (hh > 0.345 && hh < 0.355 && sdfAt(wx, wy) < -5) sc.props.push({ x: wx, y: wy, k: 'cone' });
          else if (hh > 0.36 && hh < 0.39 && sdfAt(wx, wy) < -6) sc.lamps.push({ x: wx, y: wy });
          else if (hh > 0.39 && hh < 0.398 && sdfAt(wx, wy) < -5) sc.props.push({ x: wx, y: wy, k: 'bench', a: hh * 50 });
          else if (hh > 0.398 && hh < 0.404 && sdfAt(wx, wy) < -5) sc.props.push({ x: wx, y: wy, k: 'mailbox' });
          else if (hh > 0.404 && hh < 0.41 && sdfAt(wx, wy) < -5) sc.props.push({ x: wx, y: wy, k: 'box' });
        } else if (t === G) {
          var zn = zmap[I(tx, ty)];
          if (hh < (zn ? 0.13 : 0.06)) sc.trees.push({ x: wx + (M.hash2(tx, ty, 1) - 0.5) * 20, y: wy + (M.hash2(tx, ty, 2) - 0.5) * 20, r: 16 + M.hash2(tx, ty, 5) * 10, k: 1 + ((hh * 100 | 0) % 2) });
          else if (hh > 0.5 && hh < 0.506) sc.props.push({ x: wx, y: wy, k: 'bench', a: hh * 50 });
        } else if (t === P) {
          if (hh < 0.05) { sc.props.push({ x: wx, y: wy, k: 'table' }); for (q = 0; q < 3; q++) sc.props.push({ x: wx + Math.cos(q * 2.1 + hh * 9) * 13, y: wy + Math.sin(q * 2.1 + hh * 9) * 13, k: 'chair', a: q * 2.1 + hh * 9 + Math.PI }); }
          else if (hh > 0.2 && hh < 0.235) sc.pigeons.push({ x: wx, y: wy });
          else if (hh > 0.3 && hh < 0.32) sc.lamps.push({ x: wx, y: wy });
          else if (hh > 0.4 && hh < 0.415) sc.props.push({ x: wx, y: wy, k: 'bench', a: hh * 50 });
        } else if (t === R && hh < 0.004) sc.haz.push({ k: 'bache', x: wx + (M.hash2(tx, ty, 4) - 0.5) * 14, y: wy + (M.hash2(tx, ty, 6) - 0.5) * 14, r: 9 + hh * 1500 });
      }
      sc.trees.forEach(function (o) { sc.statics.push({ x: o.x, y: o.y, r: 4.5 }); });
      sc.lamps.forEach(function (o) { sc.statics.push({ x: o.x, y: o.y, r: 2.5 }); });
      sc.sprites.forEach(function (o) { if (o.r) sc.statics.push({ x: o.x, y: o.y, r: o.r }); });
      // despeja alrededor de los puntos de interés (bocas de metro, talleres, misiones)
      var cl = clearIdx[si];
      if (cl) { var far = function (o) { for (var z = 0; z < cl.length; z++) if (Math.abs(o.x - cl[z].x) < 46 && Math.abs(o.y - cl[z].y) < 46) return false; return true; }; sc.trees = sc.trees.filter(far); sc.props = sc.props.filter(far); sc.parked = sc.parked.filter(far); sc.lamps = sc.lamps.filter(far); sc.pigeons = sc.pigeons.filter(far); sc.statics = sc.statics.filter(function (o) { return o.r > 6 || far(o); }); }
      return sc;
    }
    var clearIdx = {};
    function clearAt(p) { var s = secIdx(Math.floor(p.x / CH), Math.floor(p.y / CH)); if (s >= 0) (clearIdx[s] = clearIdx[s] || []).push(p); }
    function addHaz(h) { var s = secIdx(Math.floor(h.x / CH), Math.floor(h.y / CH)); if (s >= 0) (extraHaz[s] = extraHaz[s] || []).push(h); }
    var nuc = cd.nuc ? { x0: cd.nuc[0] * U, y0: cd.nuc[1] * U, x1: cd.nuc[2] * U, y1: cd.nuc[3] * U } : null;
    function styleAt(wx, wy) { // estilo de tejado según la zona
      if (cfg.estilo) return cfg.estilo(wx, wy, nuc);
      if (nuc && (wx < nuc.x0 || wx > nuc.x1 || wy < nuc.y0 || wy > nuc.y1)) return 3;
      return (M.hash2(Math.floor(wx / 900), Math.floor(wy / 900), 3) < 0.25) ? 4 : 0;
    }
    function bHeight(b) { var r = (b.seed % 1000) / 1000; return b.st === 2 ? 130 + r * 260 : b.st === 1 ? 80 + r * 50 : b.st === 3 ? 60 + r * 80 : 62 + r * 48; }
    // resaltos, socavones y rampas
    edges.forEach(function (e) {
      var hq = M.hash2(e.id, 11, 5);
      if (e.cls === 4 && !e.oneway && e.len > 420 && hq < 0.3) { var q = edgePos(e, e.len * 0.5); addHaz({ k: 'resalto', x: q.x, y: q.y, a: Math.atan2(q.ty, q.tx), w: e.w }); }
      else if (e.cls >= 1 && e.cls <= 3 && e.len > 500 && hq < 0.012 && !e.tun) { var q2 = lanePoint(e, e.len * 0.5, 1, 0); addHaz({ k: 'socavon', x: q2.x, y: q2.y, r: 15 }); }
    });

    /* ---------- 8. Utilidades de colocación ---------- */
    function snap(wx, wy, kinds, rad) { // centro de la casilla del tipo pedido más cercana
      var tx = Math.floor(wx / T), ty = Math.floor(wy / T), best = null, bd = 1e9, r = rad || 7;
      for (var yy = ty - r; yy <= ty + r; yy++) for (var xx = tx - r; xx <= tx + r; xx++) {
        var q = tAt(xx, yy); if (kinds.indexOf(q) < 0) continue;
        var cx = (xx + 0.5) * T, cy = (yy + 0.5) * T, d = Math.hypot(cx - wx, cy - wy); if (sdfAt(cx, cy) > -4) continue;
        if (d < bd) { bd = d; best = { x: cx, y: cy }; }
      }
      return best;
    }
    function acera(wx, wy) { // punto de la acera real más cercano a esa casilla
      var ne = nearestEdge(wx, wy), e = ne.e;
      if (ne.d > e.w + e.sw + 34 || ne.d < 1) return null;
      var k2 = (e.w + e.sw * 0.5) / ne.d;
      return { x: ne.x + (wx - ne.x) * k2, y: ne.y + (wy - ne.y) * k2 };
    }
    function snapWalk(wx, wy) { return snap(wx, wy, [S, P, G, D], 9) || snap(wx, wy, [S, P, G, D, R], 16) || { x: wx, y: wy }; }
    // tramo transitable en coche más cercano. o.cls: solo esa clase · o.maxW: anchura máxima · o.max: radio · o.dir: sentido preferido
    function calle(wx, wy, o) {
      o = o || {}; var es = edgesNear(wx, wy, o.max || 900), best = null, bd = 1e18, bp = null, q, e, pr, cands = [];
      for (q = 0; q < es.length; q++) {
        e = es[q]; if (e.peat) continue;
        if (o.cls !== undefined ? e.cls !== o.cls : (e.cls === 0 || e.cls === 5)) continue;
        if (o.maxW && e.w > o.maxW) continue; if (o.llano && (e.tun || e.rb)) continue; if (o.minLen && e.len < o.minLen) continue;
        pr = edgeProj(e, wx, wy); cands.push([e, pr]); if (pr.d < bd) { bd = pr.d; best = e; bp = pr; }
      }
      if (!best) return null;
      if (o.dir) for (q = 0; q < cands.length; q++) { // entre calzadas paralelas, la del sentido de la marcha
        e = cands[q][0]; pr = cands[q][1]; if (pr.d > bd + 170 || !e.oneway) continue;
        var t = edgePos(e, pr.s), t0 = edgePos(best, bp.s);
        if (t.tx * o.dir.x + t.ty * o.dir.y > 0.3 && (!best.oneway || t0.tx * o.dir.x + t0.ty * o.dir.y < 0)) { best = e; bp = pr; }
      }
      return { e: best, s: bp.s, d: bp.d, x: bp.x, y: bp.y };
    }
    function snapRoad(wx, wy) { var ne = nearestEdge(wx, wy); return { x: ne.x, y: ne.y, e: ne.e, s: ne.s }; }
    function barrioAt(wx, wy) {
      var best = cd.nombre, bd = 2600 * 2600 * 9;
      for (var q = 0; q < cd.barrios.length; q++) { var b = cd.barrios[q], dx = b[1] * U - wx, dy = b[2] * U - wy, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = b[0]; } }
      return best;
    }
    function zoneAt(wx, wy) { var tx = Math.floor(wx / T), ty = Math.floor(wy / T); return inb(tx, ty) ? zones[zmap[I(tx, ty)]] : null; }
    // estaciones de metro: una selección repartida por toda la ciudad
    function spread(list, n, first) {
      var out = [], rest = list.slice(), q, z;
      if (first) first.forEach(function (f) { var bi = -1, bd = 1e18; rest.forEach(function (o, k2) { var d = (o.x - f.x) * (o.x - f.x) + (o.y - f.y) * (o.y - f.y); if (d < bd) { bd = d; bi = k2; } }); if (bi >= 0 && bd < 900 * 900) out.push(rest.splice(bi, 1)[0]); });
      if (!out.length && rest.length) out.push(rest.shift());
      while (out.length < n && rest.length) {
        var bi2 = 0, bd2 = -1;
        for (q = 0; q < rest.length; q++) { var md = 1e18; for (z = 0; z < out.length; z++) { var d2 = (rest[q].x - out[z].x) * (rest[q].x - out[z].x) + (rest[q].y - out[z].y) * (rest[q].y - out[z].y); if (d2 < md) md = d2; } if (md > bd2) { bd2 = md; bi2 = q; } }
        out.push(rest.splice(bi2, 1)[0]);
      }
      return out;
    }
    function miniCanvas(step) { // imagen del mapa completo para el minimapa
      var w = Math.ceil(GW / step), h = Math.ceil(GH / step), c = document.createElement('canvas'); c.width = w; c.height = h;
      var g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, col = [[224, 150, 110], [84, 88, 112], [236, 224, 196], [255, 233, 176], [122, 196, 84], [70, 176, 230], [243, 207, 120], [217, 203, 166], [60, 130, 70]];
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var t = tiles[(y * step) * GW + x * step], o = (y * w + x) * 4, cc = col[t]; d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; d[o + 3] = 255; }
      g.putImageData(im, 0, 0);
      g.setTransform(1 / (T * step), 0, 0, 1 / (T * step), OX / step, OY / step); g.lineCap = 'round'; g.lineJoin = 'round';
      [[0, '#3a3d55', 2.6], [1, '#4a4e6a', 2], [2, '#565a78', 1.5], [3, '#565a78', 1.2]].forEach(function (L2) {
        g.strokeStyle = L2[1]; g.lineWidth = L2[2] * T * step; g.beginPath();
        edges.forEach(function (e) { if (e.cls !== L2[0]) return; g.moveTo(e.pts[0].x, e.pts[0].y); for (var q = 1; q < e.pts.length; q++) g.lineTo(e.pts[q].x, e.pts[q].y); });
        g.stroke();
      });
      return c;
    }

    var map = M.map = { bolsas: nBolsas,
      real: true, T: T, id: cd.id, nombre: cd.nombre, izq: !!cd.izq, GW: GW, GH: GH, SEC: SEC, SW: SW, SH: SH, CH: CH, OX: OX, OY: OY, K: 1, U: U,
      X0: X0, Y0: Y0, X1: X1, Y1: Y1, SX0: SX0, SY0: SY0, SX1: SX1, SY1: SY1, bb: { x0: cd.bb[0] * U, y0: cd.bb[1] * U, x1: cd.bb[2] * U, y1: cd.bb[3] * U },
      tiles: tiles, sdf: sdf, zones: zones, nodes: nodes, edges: edges, peat: peat, polys: polys, costa: costa, rounds: [], sprites: sprites,
      SOLID: SOLID, WALK: WALK, I: I, inb: inb, tAt: tAt, tileAt: tileAt, sdfAt: sdfAt, solidAt: solidAt,
      walkAt: function (wx, wy) { return WALK[tileAt(wx, wy)] === 1; },
      secAt: secAt, secIdx: secIdx, sec: function (wx, wy) { return secAt(M.clamp(Math.floor(wx / CH), SX0, SX1 - 1), M.clamp(Math.floor(wy / CH), SY0, SY1 - 1)); },
      edgeIdx: edgeIdx, edgesNear: edgesNear, nearestEdge: nearestEdge, edgePos: edgePos, edgeProj: edgeProj, lanePoint: lanePoint, lanePath: lanePath, connector: connector, laneOffset: laneOffset,
      fieldTo: fieldTo, nextToward: nextToward, route: route, rutaCorta: rutaCorta, bHeight: bHeight, zoneAt: zoneAt, barrioAt: barrioAt,
      LL: LL, calle: calle, side: side, acera: acera, snap: snap, snapWalk: snapWalk, snapRoad: snapRoad, spread: spread, clearAt: clearAt, addHaz: addHaz, addSprite: addSprite, bucket: bucket, miniCanvas: miniCanvas,
      metroTodo: cd.metro.map(function (m) { return { n: m[0], x: m[1] * U, y: m[2] * U }; }),
      barrios: cd.barrios.map(function (b) { return { n: b[0], x: b[1] * U, y: b[2] * U }; }),
      metro: [], talleres: [], deportes: [], petardos: [], rampas: [], heavies: null
    };
    return map;
  };
})();
