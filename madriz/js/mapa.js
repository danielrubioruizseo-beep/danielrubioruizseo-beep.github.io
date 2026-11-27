'use strict';
/* Mapa esquemático de Madrid: casillas, calles, grafo de tráfico, zonas y mobiliario */
(function () {
  var T = M.T, GW = 242, GH = 252, SEC = 16;
  var B = 0, R = 1, S = 2, P = 3, G = 4, W = 5, D = 6, L = 7, X = 8;
  M.TILE = { B: B, R: R, S: S, P: P, G: G, W: W, D: D, L: L, X: X };
  var tiles = new Uint8Array(GW * GH), zmap = new Uint8Array(GW * GH);
  var zones = [null], zoneById = {};

  function rect(t, x1, y1, x2, y2, z) {
    x1 = Math.max(0, x1); y1 = Math.max(0, y1); x2 = Math.min(GW - 1, x2); y2 = Math.min(GH - 1, y2);
    for (var y = y1; y <= y2; y++) for (var x = x1; x <= x2; x++) { tiles[y * GW + x] = t; if (z !== undefined) zmap[y * GW + x] = z; }
  }
  function disc(t, cx, cy, r, z, rin) {
    for (var y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (var x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
      if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      var d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d < r && (!rin || d >= rin)) { tiles[y * GW + x] = t; if (z !== undefined) zmap[y * GW + x] = z; }
    }
  }
  function zone(id, name, t, x1, y1, x2, y2, opt) {
    var z = { id: id, name: name, x1: x1, y1: y1, x2: x2, y2: y2 };
    if (opt) for (var k in opt) z[k] = opt[k];
    zones.push(z); zoneById[id] = z; z.n = zones.length - 1;
    rect(t, x1, y1, x2, y2, z.n);
    return z;
  }

  /* ---------- 1. Naturaleza y río ---------- */
  rect(G, 0, 0, 37, GH - 1);            // monte y Casa de Campo
  rect(G, 38, 228, 45, GH - 1);
  rect(W, 38, 0, 43, 227);              // Manzanares, tramo norte-sur
  rect(W, 38, 222, GW - 1, 227);        // Manzanares, tramo este
  rect(G, 44, 0, 45, 221);              // Madrid Río
  rect(G, 50, 219, 229, 221);
  rect(G, 44, 228, 229, 230);
  zone('casacampo', 'Casa de Campo', G, 2, 60, 37, 221, { forest: 1 });
  zone('lago', 'Lago de la Casa de Campo', D, 17, 136, 34, 162);
  rect(W, 19, 138, 32, 160);

  /* ---------- 2. Parques, plazas y monumentos ---------- */
  zone('dehesa', 'Dehesa de la Villa', G, 51, 9, 83, 37, { forest: 1 });
  zone('oeste', 'Parque del Oeste', G, 51, 83, 63, 134);
  zone('debod', 'Templo de Debod', P, 54, 107, 61, 118, { poi: 1 });
  rect(W, 56, 113, 59, 117); rect(L, 56, 109, 59, 110);
  zone('palacio', 'Palacio Real', P, 51, 135, 63, 169, { poi: 1 });
  rect(G, 51, 135, 52, 169);
  rect(L, 54, 139, 62, 149); rect(L, 55, 160, 61, 166);
  zone('faro', 'Faro de Moncloa', P, 55, 68, 60, 73, { poi: 1 });
  rect(L, 57, 70, 58, 71);

  zone('espana', 'Plaza de España', P, 68, 123, 84, 130, { poi: 1 });
  rect(L, 69, 120, 74, 122); rect(L, 77, 120, 80, 122);
  zone('oriente', 'Plaza de Oriente', P, 68, 137, 76, 145, { poi: 1 });
  zone('teatro', 'Teatro Real', L, 78, 138, 84, 144);
  zone('callao', 'Plaza del Callao', P, 90, 137, 96, 141, { poi: 1 });
  zone('capitol', 'Gran Vía', L, 91, 127, 95, 130);
  zone('sol', 'Puerta del Sol', P, 96, 143, 108, 153, { poi: 1 });
  zone('correos', 'Real Casa de Correos', L, 96, 154, 99, 157);
  zone('mayor', 'Plaza Mayor', L, 78, 151, 94, 165, { poi: 1, terrazas: 1 });
  rect(P, 80, 153, 92, 163);
  rect(P, 85, 150, 86, 152); rect(P, 85, 164, 86, 170); rect(P, 93, 157, 100, 158); rect(P, 67, 157, 79, 158);
  zone('dosdemayo', 'Plaza del Dos de Mayo', P, 91, 108, 97, 114, { poi: 1, terrazas: 1 });
  rect(P, 94, 106, 95, 107, zoneById.dosdemayo.n); rect(P, 98, 111, 100, 112, zoneById.dosdemayo.n);
  zone('chueca', 'Plaza de Chueca', P, 123, 123, 128, 128, { poi: 1, terrazas: 1 });
  rect(P, 125, 120, 126, 122, zoneById.chueca.n); rect(P, 129, 125, 132, 126, zoneById.chueca.n);
  zone('santaana', 'Plaza de Santa Ana', P, 106, 153, 113, 158, { poi: 1, terrazas: 1 });
  rect(P, 104, 155, 105, 156, zoneById.santaana.n); rect(P, 109, 151, 110, 152, zoneById.santaana.n);
  zone('lavapies', 'Plaza de Lavapiés', P, 122, 176, 128, 182, { poi: 1, terrazas: 1 });
  rect(P, 124, 174, 125, 175, zoneById.lavapies.n); rect(P, 120, 178, 121, 179, zoneById.lavapies.n);
  zone('rastro', 'El Rastro', P, 98, 187, 103, 198, { poi: 1 });
  zone('cebada', 'La Latina', P, 76, 174, 83, 181, { poi: 1, terrazas: 1 });
  zone('sanfrancisco', 'San Francisco el Grande', P, 68, 188, 76, 197);
  rect(L, 69, 189, 75, 196);
  zone('metropolis', 'Edificio Metrópolis', L, 138, 138, 142, 143);
  zone('congreso', 'Congreso de los Diputados', L, 138, 152, 145, 157);
  zone('palaciocibeles', 'Palacio de Cibeles', L, 155, 152, 160, 158);
  zone('prado', 'Museo del Prado', P, 153, 164, 162, 181, { poi: 1 });
  rect(L, 155, 169, 162, 180);
  zone('botanico', 'Jardín Botánico', G, 154, 183, 163, 193);
  zone('reinasofia', 'Museo Reina Sofía', L, 137, 189, 142, 195);
  zone('atocha', 'Estación de Atocha', L, 157, 205, 174, 216, { poi: 1 });
  zone('matadero', 'Matadero Madrid', P, 121, 207, 143, 217, { poi: 1 });
  rect(L, 122, 208, 127, 216); rect(L, 130, 208, 135, 216); rect(L, 138, 208, 142, 216);
  zone('tierno', 'Parque Tierno Galván', G, 178, 204, 195, 217);
  disc(L, 186.5, 210.5, 2.6);

  zone('retiro', 'Parque del Retiro', G, 168, 151, 203, 197, { poi: 1 });
  rect(D, 176, 156, 191, 170); rect(W, 178, 158, 189, 168);       // estanque
  rect(D, 168, 174, 203, 175); rect(D, 184, 171, 185, 197); rect(D, 198, 151, 199, 197);
  rect(D, 184, 151, 185, 155);
  rect(L, 192, 182, 196, 185); rect(W, 190, 187, 197, 189);         // Palacio de Cristal

  zone('colon', 'Plaza de Colón', P, 156, 107, 163, 115, { poi: 1 });
  zone('azca', 'AZCA', P, 130, 43, 146, 57, { poi: 1 });
  rect(L, 133, 46, 136, 49); rect(L, 140, 51, 143, 54);
  zone('ministerios', 'Nuevos Ministerios', L, 131, 64, 146, 76);
  rect(P, 135, 67, 142, 73);
  zone('cuatrotorres', 'Cuatro Torres', P, 110, 10, 136, 18, { poi: 1 });
  for (var ti = 0; ti < 4; ti++) rect(L, 113 + ti * 6, 12, 115 + ti * 6, 14);
  zone('kio', 'Plaza de Castilla', L, 142, 11, 145, 15);
  rect(L, 154, 11, 157, 15, zoneById.kio.n);
  zone('chamartin', 'Estación de Chamartín', L, 160, 10, 192, 18);
  zone('estadio', 'El Estadio de Chamartín', P, 154, 43, 178, 57, { poi: 1 });
  for (var ey = 43; ey <= 57; ey++) for (var ex = 154; ex <= 178; ex++) {
    var edx = (ex + 0.5 - 166.5) / 10.6, edy = (ey + 0.5 - 50.5) / 6.6;
    if (edx * edx + edy * edy < 1) tiles[ey * GW + ex] = L;
  }
  zone('berlin', 'Parque de Berlín', G, 204, 14, 224, 32);
  zone('ventas', 'Las Ventas', P, 217, 124, 228, 139, { poi: 1 });
  disc(L, 222.5, 131.5, 5.7, zoneById.ventas.n, 3.3);
  disc(D, 222.5, 131.5, 3.3, zoneById.ventas.n);
  zone('piruli', 'Torrespaña · El Pirulí', L, 220, 166, 222, 168);

  /* ---------- 3. Calles ---------- */
  var streets = [];
  function H(name, y, x1, x2, hw) { streets.push({ name: name, h: true, c: y, a: x1, b: x2, hw: hw || 1 }); }
  function V(name, x, y1, y2, hw) { streets.push({ name: name, h: false, c: x, a: y1, b: y2, hw: hw || 1 }); }
  // M-30
  V('M-30', 48, 6, 242, 2); V('M-30', 232, 6, 242, 2); H('M-30', 6, 48, 232, 2); H('M-30', 242, 48, 232, 2);
  // Eje Castellana
  V('Paseo de la Castellana', 150, 6, 104, 2); V('Paseo de Recoletos', 150, 104, 148, 2);
  V('Paseo del Prado', 150, 148, 200, 2); V('Paseo de las Delicias', 150, 200, 242, 2);
  // Verticales oeste y centro
  V('Av. de Pablo Iglesias', 66, 40, 80); V('Calle de la Princesa', 66, 80, 134); V('Calle de Bailén', 66, 134, 172);
  V('Gran Vía de San Francisco', 66, 172, 200);
  V('Paseo de la Dirección', 86, 6, 40); V('Calle de Guzmán el Bueno', 86, 40, 80); V('Calle de San Bernardo', 86, 80, 134);
  V('Calle del Arenal', 86, 134, 148); V('Calle de Toledo', 86, 172, 242);
  V('Calle de Bravo Murillo', 102, 6, 104); V('Calle de Fuencarral', 102, 104, 134); V('Calle de la Montera', 102, 134, 148);
  V('Calle de Carretas', 102, 148, 172);
  V('Calle de Santa Engracia', 118, 80, 104); V('Calle de Hortaleza', 118, 104, 134); V('Calle de Sevilla', 118, 134, 148);
  V('Calle de la Cruz', 118, 148, 172); V('Calle de Embajadores', 118, 172, 242);
  V('Calle de Orense', 126, 22, 80);
  V('Calle de Almagro', 134, 80, 104); V('Calle del Barquillo', 134, 104, 148); V('Calle de Cedaceros', 134, 148, 162);
  V('Calle de Santa Isabel', 134, 162, 200);
  // Verticales este
  V('Calle del Padre Damián', 166, 22, 40); V('Calle de Serrano', 166, 60, 148); V('Calle de Alfonso XII', 166, 148, 200);
  V('Calle de Velázquez', 182, 60, 148);
  V('Calle del Príncipe de Vergara', 198, 6, 148); V('Calle de Méndez Álvaro', 198, 200, 242);
  V('Av. de Menéndez Pelayo', 206, 148, 200); V('Calle del Doctor Esquerdo', 214, 60, 200);
  // Casa de Campo
  V('Paseo de los Castaños', 14, 130, 172); H('Paseo del Embarcadero', 130, 14, 48);
  // Horizontales
  H('Av. de Asturias', 22, 102, 150); H('Calle de Mateo Inurria', 22, 150, 198);
  H('Calle de Francos Rodríguez', 40, 48, 102); H('Av. del General Perón', 40, 102, 150);
  H('Calle de Alberto Alcocer', 40, 150, 198); H('Av. de Alfonso XIII', 40, 198, 232);
  H('Av. de la Reina Victoria', 60, 48, 102); H('Calle de Raimundo Fernández Villaverde', 60, 102, 150);
  H('Av. de Concha Espina', 60, 150, 214);
  H('Calle de Cea Bermúdez', 80, 48, 102); H('Calle de José Abascal', 80, 102, 150);
  H('Calle de María de Molina', 80, 150, 198); H('Av. de América', 80, 198, 232);
  H('Calle de Eloy Gonzalo', 92, 66, 150); H('Calle de José Ortega y Gasset', 92, 150, 214);
  H('Calle de Alberto Aguilera', 104, 66, 102); H('Calle de Sagasta', 104, 102, 134); H('Calle de Génova', 104, 134, 150);
  H('Calle de Goya', 104, 150, 232);
  H('Calle del Conde Duque', 118, 66, 86); H('Calle de la Palma', 118, 86, 102); H('Calle de Augusto Figueroa', 118, 102, 150);
  H('Calle de Jorge Juan', 118, 150, 214);
  H('Gran Vía', 134, 66, 150, 2); H('Calle de Villanueva', 134, 150, 198);
  H('Calle Mayor', 148, 66, 102); H('Calle de Alcalá', 148, 102, 232, 2);
  H('Calle de las Huertas', 162, 102, 150); H('Calle de Felipe IV', 162, 150, 166);
  H('Calle de Segovia', 172, 14, 86); H('Calle de Atocha', 172, 86, 150);
  H('Calle de Argumosa', 186, 66, 150);
  H('Ronda de Toledo', 200, 48, 150); H('Av. de la Ciudad de Barcelona', 200, 150, 232);

  var roundDefs = [
    { x: 150, y: 148, R: 6, name: 'Plaza de Cibeles', sprite: 'cibeles', poi: 1 },
    { x: 166, y: 148, R: 5, name: 'Puerta de Alcalá', sprite: 'puertaAlcala', poi: 1 },
    { x: 150, y: 162, R: 5, name: 'Fuente de Neptuno', sprite: 'neptuno' },
    { x: 150, y: 200, R: 6, name: 'Glorieta de Atocha', sprite: 'fuente' },
    { x: 150, y: 104, R: 5, name: 'Plaza de Colón', sprite: 'fuente' },
    { x: 150, y: 22, R: 5, name: 'Plaza de Castilla', sprite: 'obelisco' },
    { x: 102, y: 60, R: 4, name: 'Cuatro Caminos', sprite: 'fuentePeq' },
    { x: 102, y: 104, R: 4, name: 'Glorieta de Bilbao', sprite: 'fuentePeq' },
    { x: 86, y: 200, R: 4, name: 'Puerta de Toledo', sprite: 'puertaToledo', poi: 1 }
  ];

  streets.forEach(function (s) {
    if (s.h) rect(R, s.a - s.hw, s.c - s.hw, s.b + s.hw - 1, s.c + s.hw - 1);
    else rect(R, s.c - s.hw, s.a - s.hw, s.c + s.hw - 1, s.b + s.hw - 1);
  });
  roundDefs.forEach(function (r) { r.isl = r.R - 2.8; disc(R, r.x, r.y, r.R + 0.3); disc(P, r.x, r.y, r.isl); });

  /* ---------- 4. Aceras y borde del mundo ---------- */
  var x, y, i;
  for (y = 1; y < GH - 1; y++) for (x = 1; x < GW - 1; x++) {
    var tt = tiles[y * GW + x];
    if (tt !== B && tt !== L) continue;
    var near = false;
    for (var dy = -1; dy <= 1 && !near; dy++) for (var dx = -1; dx <= 1; dx++) if (tiles[(y + dy) * GW + x + dx] === R) { near = true; break; }
    if (near) tiles[y * GW + x] = S;
  }
  for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) if (x < 2 || y < 2 || x >= GW - 2 || y >= GH - 2) tiles[y * GW + x] = X;

  /* ---------- 5. Grafo de tráfico ---------- */
  var nodes = [], nodeKey = {}, edges = [];
  function node(nx, ny) {
    var k = nx + ',' + ny;
    if (nodeKey[k]) return nodeKey[k];
    var n = { id: nodes.length, tx: nx, ty: ny, x: nx * T, y: ny * T, edges: [], R: 0, hw: 1 };
    nodes.push(n); nodeKey[k] = n; return n;
  }
  streets.forEach(function (s) {
    var pts = [s.a, s.b];
    streets.forEach(function (o) {
      if (o.h === s.h) return;
      if (o.c >= s.a && o.c <= s.b && s.c >= o.a && s.c <= o.b) pts.push(o.c);
    });
    pts.sort(function (p, q) { return p - q; });
    pts = pts.filter(function (p, j) { return j === 0 || p !== pts[j - 1]; });
    for (var j = 0; j < pts.length; j++) {
      var n = s.h ? node(pts[j], s.c) : node(s.c, pts[j]);
      n.hw = Math.max(n.hw, s.hw);
      if (j > 0) {
        var a = s.h ? node(pts[j - 1], s.c) : node(s.c, pts[j - 1]);
        var e = { id: edges.length, a: a, b: n, st: s, hw: s.hw, h: s.h, len: (pts[j] - pts[j - 1]) * T, m30: s.name === 'M-30' };
        edges.push(e); a.edges.push(e); n.edges.push(e);
      }
    }
  });
  roundDefs.forEach(function (r) {
    var n = nodeKey[r.x + ',' + r.y]; n.R = r.R; n.isl = r.isl; n.round = r; r.node = n;
  });
  nodes.forEach(function (n) { n.box = n.R ? (n.R + 0.5) * T : (n.hw + 1) * T; });

  // máscara de cruces (para no aparcar ni plantar en las esquinas)
  var nodeMask = new Uint8Array(GW * GH);
  nodes.forEach(function (n) {
    var r = n.R ? n.R + 2 : n.hw + 2;
    for (var yy = n.ty - r; yy < n.ty + r; yy++) for (var xx = n.tx - r; xx < n.tx + r; xx++)
      if (xx >= 0 && yy >= 0 && xx < GW && yy < GH) nodeMask[yy * GW + xx] = 1;
  });

  /* Geometría de carriles */
  function edgeDir(e, from) { // dirección saliendo de `from`
    var o = e.a === from ? e.b : e.a;
    return { x: Math.sign(o.x - from.x), y: Math.sign(o.y - from.y), to: o };
  }
  function laneOff(lane) { return (lane + 0.5) * T; }
  function edgeEnd(e, from, lane) { // punto final del tramo al llegar al otro nodo
    var d = edgeDir(e, from), o = d.to, off = laneOff(lane);
    return { x: o.x - d.x * o.box - d.y * off, y: o.y - d.y * o.box + d.x * off };
  }
  function edgeStart(e, from, lane) {
    var d = edgeDir(e, from), off = laneOff(lane);
    return { x: from.x + d.x * from.box - d.y * off, y: from.y + d.y * from.box + d.x * off };
  }
  // Camino a través de un cruce: llega con dirección din (carril lin) y sale por eOut
  function junctionPath(n, din, lin, eOut, lout) {
    var d = edgeDir(eOut, n), pts = [], off0 = laneOff(lin), off1 = laneOff(lout);
    var p0 = { x: n.x - din.x * n.box - din.y * off0, y: n.y - din.y * n.box + din.x * off0 };
    var p2 = { x: n.x + d.x * n.box - d.y * off1, y: n.y + d.y * n.box + d.x * off1 };
    if (n.R) {
      var rc = (n.isl + 0.85 + (n.R >= 5 ? lout * 1.1 : 0)) * T, dl = 0.55;
      var a0 = Math.atan2(-din.y, -din.x) - dl, a1 = Math.atan2(d.y, d.x) + dl;
      while (a1 > a0) a1 -= M.TAU;
      while (a0 - a1 > M.TAU) a1 += M.TAU;
      var steps = Math.max(1, Math.ceil((a0 - a1) / 0.3));
      for (var k = 0; k <= steps; k++) { var a = a0 + (a1 - a0) * k / steps; pts.push({ x: n.x + Math.cos(a) * rc, y: n.y + Math.sin(a) * rc, slow: 1 }); }
    } else if (d.x === din.x && d.y === din.y) {
      // recto
    } else if (d.x === -din.x && d.y === -din.y) {
      pts.push({ x: n.x + din.x * T * 0.6, y: n.y + din.y * T * 0.6, slow: 1 });
    } else {
      var c = din.x !== 0 ? { x: p2.x, y: p0.y } : { x: p0.x, y: p2.y };
      for (var q = 1; q < 4; q++) {
        var t = q / 4, u = 1 - t;
        pts.push({ x: u * u * p0.x + 2 * u * t * c.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * c.y + t * t * p2.y, slow: 1 });
      }
    }
    pts.push({ x: p2.x, y: p2.y, slow: 1 });
    return pts;
  }
  function nearestEdge(px, py) {
    var best = null, bd = 1e9, bt = 0;
    for (var k = 0; k < edges.length; k++) {
      var e = edges[k], d, t;
      if (e.h) { t = M.clamp((px - e.a.x) / e.len, 0, 1); d = Math.hypot(px - (e.a.x + t * e.len), py - e.a.y); }
      else { t = M.clamp((py - e.a.y) / e.len, 0, 1); d = Math.hypot(px - e.a.x, py - (e.a.y + t * e.len)); }
      if (d < bd) { bd = d; best = e; bt = t; }
    }
    return { e: best, d: bd, t: bt };
  }
  // Dijkstra desde un destino: distancia de cada nodo al destino
  var fieldCache = { key: '', f: null, ne: null };
  function fieldTo(tx, ty) {
    var key = Math.round(tx) + ',' + Math.round(ty);
    if (fieldCache.key === key) return fieldCache;
    var ne = nearestEdge(tx, ty), f = new Float32Array(nodes.length).fill(1e9), done = new Uint8Array(nodes.length);
    f[ne.e.a.id] = ne.t * ne.e.len; f[ne.e.b.id] = (1 - ne.t) * ne.e.len;
    for (var it = 0; it < nodes.length; it++) {
      var u = -1, ud = 1e9;
      for (var k = 0; k < nodes.length; k++) if (!done[k] && f[k] < ud) { ud = f[k]; u = k; }
      if (u < 0) break;
      done[u] = 1;
      var n = nodes[u];
      for (var j = 0; j < n.edges.length; j++) {
        var e = n.edges[j], o = e.a === n ? e.b : e.a, w = e.len * (e.m30 ? 0.8 : 1);
        if (f[o.id] > ud + w) f[o.id] = ud + w;
      }
    }
    fieldCache = { key: key, f: f, ne: ne };
    return fieldCache;
  }
  function nextToward(n, f) { // vecino que más acerca al destino
    var best = null, bd = f[n.id];
    for (var j = 0; j < n.edges.length; j++) { var e = n.edges[j], o = e.a === n ? e.b : e.a; if (f[o.id] < bd - 0.01) { bd = f[o.id]; best = { n: o, e: e }; } }
    return best;
  }
  function route(px, py, tx, ty) { // polilínea por calles
    var fc = fieldTo(tx, ty), f = fc.f, ne = nearestEdge(px, py), e = ne.e;
    var onx = e.h ? e.a.x + ne.t * e.len : e.a.x, ony = e.h ? e.a.y : e.a.y + ne.t * e.len;
    var tex = fc.ne.e.h ? fc.ne.e.a.x + fc.ne.t * fc.ne.e.len : fc.ne.e.a.x, tey = fc.ne.e.h ? fc.ne.e.a.y : fc.ne.e.a.y + fc.ne.t * fc.ne.e.len;
    var pts = [{ x: px, y: py }, { x: onx, y: ony }];
    if (e !== fc.ne.e) {
      var ca = ne.t * e.len + f[e.a.id], cb = (1 - ne.t) * e.len + f[e.b.id];
      var n = ca < cb ? e.a : e.b, guard = 0;
      pts.push({ x: n.x, y: n.y });
      while (n !== fc.ne.e.a && n !== fc.ne.e.b && guard++ < 200) {
        var nx = nextToward(n, f); if (!nx) break;
        n = nx.n; pts.push({ x: n.x, y: n.y });
      }
    }
    pts.push({ x: tex, y: tey }, { x: tx, y: ty });
    return pts;
  }

  /* ---------- 6. Edificios ---------- */
  var buildings = [], used = new Uint8Array(GW * GH), brng = M.rng(20261127);
  function styleAt(tx, ty) {
    if (ty < 60) return 2;                                   // norte financiero
    if (tx > 152 && ty >= 60 && ty < 148) return 1;          // Salamanca
    if (ty > 200) return 3;                                  // sur
    if (ty < 104) return 4;                                  // Chamberí
    return 0;                                                // centro castizo
  }
  for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
    if (tiles[y * GW + x] !== B || used[y * GW + x]) continue;
    var mw = 3 + ((brng() * 5) | 0), mh = 3 + ((brng() * 5) | 0), w = 0, h = 1;
    while (w < mw && x + w < GW && tiles[y * GW + x + w] === B && !used[y * GW + x + w]) w++;
    // evita dejar tiras de 1 casilla
    if (x + w + 1 < GW && tiles[y * GW + x + w] === B && !used[y * GW + x + w] && tiles[y * GW + x + w + 1] !== B) w++;
    outer: while (h < mh && y + h < GH) {
      for (i = 0; i < w; i++) if (tiles[(y + h) * GW + x + i] !== B || used[(y + h) * GW + x + i]) break outer;
      h++;
    }
    if (y + h + 1 < GH) { var ok = true; for (i = 0; i < w; i++) { if (tiles[(y + h) * GW + x + i] !== B || used[(y + h) * GW + x + i]) ok = false; } var below = y + h + 1 < GH && tiles[(y + h + 1) * GW + x] === B; if (ok && !below) h++; }
    for (var by = 0; by < h; by++) for (var bx = 0; bx < w; bx++) used[(y + by) * GW + x + bx] = 1;
    buildings.push({ x: x, y: y, w: w, h: h, st: styleAt(x, y), seed: (brng() * 1e9) | 0 });
  }

  /* ---------- 7. Mobiliario, árboles y aparcados por sectores ---------- */
  var SW = Math.ceil(GW / SEC), SH = Math.ceil(GH / SEC), sectors = [];
  for (i = 0; i < SW * SH; i++) sectors.push({ parked: [], props: [], trees: [], lamps: [], pigeons: [], builds: [], sprites: [] });
  function sec(wx, wy) { return sectors[M.clamp((wy / T / SEC) | 0, 0, SH - 1) * SW + M.clamp((wx / T / SEC) | 0, 0, SW - 1)]; }
  buildings.forEach(function (b) {
    for (var sy = (b.y / SEC) | 0; sy <= ((b.y + b.h - 1) / SEC) | 0; sy++) for (var sx = (b.x / SEC) | 0; sx <= ((b.x + b.w - 1) / SEC) | 0; sx++) sectors[sy * SW + sx].builds.push(b);
  });
  var BINS = ['binY', 'binB', 'binG', 'binK'];
  function terraza(cx, cy, s) {
    var sc = sec(cx, cy);
    sc.props.push({ x: cx, y: cy, k: 'table' });
    var nch = 2 + ((M.hash2(cx, cy, 3) * 3) | 0);
    for (var c = 0; c < nch; c++) { var a = c / nch * M.TAU + s; sc.props.push({ x: cx + Math.cos(a) * 13, y: cy + Math.sin(a) * 13, k: 'chair', a: a + Math.PI }); }
  }
  for (y = 2; y < GH - 2; y++) for (x = 2; x < GW - 2; x++) {
    var t = tiles[y * GW + x], hh = M.hash2(x, y, 7), cx = (x + 0.5) * T, cy = (y + 0.5) * T, sc = sec(cx, cy), z = zones[zmap[y * GW + x]];
    if (t === S) {
      var rn = tiles[(y - 1) * GW + x] === R, rs = tiles[(y + 1) * GW + x] === R, rw = tiles[y * GW + x - 1] === R, re = tiles[y * GW + x + 1] === R;
      var adj = rn || rs || rw || re, nm = nodeMask[y * GW + x];
      if (!adj) { if (hh < 0.5) sc.lamps.push({ x: cx, y: cy }); continue; }
      if (!nm && hh < 0.07) {
        var ang = rs ? Math.PI : rn ? 0 : re ? Math.PI / 2 : -Math.PI / 2;
        sc.parked.push({ x: cx + (re ? 3 : rw ? -3 : 0), y: cy + (rs ? 3 : rn ? -3 : 0), a: ang, s: (hh * 1e6) | 0 });
      } else if (hh < 0.24 && ((x + y) & 1) === 0 && !nm) {
        sc.trees.push({ x: cx + (rw ? 6 : re ? -6 : 0), y: cy + (rn ? 6 : rs ? -6 : 0), r: 15 + hh * 30 % 5, k: 0 });
      } else if (hh > 0.30 && hh < 0.335) sc.props.push({ x: cx, y: cy, k: BINS[(hh * 1e4 | 0) % 4] });
      else if (hh > 0.335 && hh < 0.35) sc.props.push({ x: cx, y: cy, k: 'scooter', a: hh * 100 });
      else if (hh > 0.35 && hh < 0.362) sc.props.push({ x: cx, y: cy, k: 'cone' });
      else if (hh > 0.362 && hh < 0.385) sc.lamps.push({ x: cx + (rw ? -9 : re ? 9 : 0), y: cy + (rn ? -9 : rs ? 9 : 0) });
      else if (hh > 0.385 && hh < 0.395) sc.props.push({ x: cx, y: cy, k: 'bench', a: (rn || rs) ? 0 : Math.PI / 2 });
      else if (hh > 0.395 && hh < 0.402) sc.props.push({ x: cx, y: cy, k: 'mailbox' });
      else if (hh > 0.402 && hh < 0.41 && !nm) sc.props.push({ x: cx, y: cy, k: 'box' });
    } else if (t === G) {
      var dens = z && z.forest ? 0.26 : (x < 38 ? 0.3 : 0.13);
      if (hh < dens) sc.trees.push({ x: cx + (M.hash2(x, y, 1) - 0.5) * 20, y: cy + (M.hash2(x, y, 2) - 0.5) * 20, r: 16 + M.hash2(x, y, 5) * 10, k: 1 + ((hh * 100 | 0) % 2) });
      else if (hh > 0.5 && hh < 0.508) sc.props.push({ x: cx, y: cy, k: 'bench', a: hh * 50 });
    } else if (t === P) {
      if (!z || nodeMask[y * GW + x]) continue;
      if (z.terrazas) {
        if (hh < 0.11) terraza(cx, cy, hh * 9);
        else if (hh > 0.2 && hh < 0.24) sc.pigeons.push({ x: cx, y: cy });
        else if (hh > 0.3 && hh < 0.32) sc.lamps.push({ x: cx, y: cy });
      } else {
        if (hh < 0.035) sc.pigeons.push({ x: cx, y: cy });
        else if (hh > 0.3 && hh < 0.325) sc.lamps.push({ x: cx, y: cy });
        else if (hh > 0.4 && hh < 0.42) sc.props.push({ x: cx, y: cy, k: 'bench', a: hh * 50 });
      }
    }
  }
  // El Rastro: dos filas de puestos
  for (y = 188; y <= 197; y += 2) [98.6, 103.4].forEach(function (sx, k) {
    var px = sx * T, py = (y + 0.5) * T, s = sec(px, py);
    s.props.push({ x: px, y: py, k: 'stall', a: 0, c: (y + k) % 4 });
    s.props.push({ x: px + (k ? -22 : 22), y: py + 8, k: 'box' });
  });

  /* ---------- 8. Monumentos (dibujos en alzado) y colisiones fijas ---------- */
  var sprites = [];
  function spr(key, tx, ty, r, name, sc) { var o = { key: key, x: tx * T, y: ty * T, r: r || 0, name: name, sc: sc || 1 }; sprites.push(o); sec(o.x, o.y).sprites.push(o); return o; }
  roundDefs.forEach(function (r) {
    var big = { cibeles: 1.55, neptuno: 1.3, fuente: r.R === 6 ? 1.6 : 1.2, obelisco: 1.1 }[r.sprite] || 1;
    spr(r.sprite, r.x, r.y + (r.sprite === 'puertaAlcala' || r.sprite === 'puertaToledo' ? 0.5 : 0.1), r.sprite === 'fuentePeq' ? 22 : r.sprite === 'puertaAlcala' ? 34 : r.sprite === 'puertaToledo' ? 24 : r.sprite === 'obelisco' ? 16 : r.isl * T * 0.62, r.name, big);
  });
  spr('oso', 106.3, 145.2, 9, 'El Oso y el Madroño'); spr('ecuestre', 99, 145.4, 9);
  spr('correos', 98, 158, 0); spr('ecuestre', 86.5, 158.8, 9);
  spr('palacio', 58.5, 150, 0); spr('almudena', 58.5, 167, 0); spr('debod', 58, 111.2, 0);
  spr('edificioEspana', 72, 123, 0); spr('torreMadrid', 79, 123, 0); spr('cervantes', 76.5, 127.5, 11);
  spr('capitol', 93.5, 131, 0); spr('metropolis', 140.5, 144, 0); spr('palacioCibeles', 158, 159, 0);
  spr('prado', 159, 181, 0); spr('congreso', 142, 158, 0); spr('ecuestre', 72.5, 141.5, 9);
  spr('bandera', 160, 112, 5, 'La bandera de Colón');
  spr('kioL', 144, 16, 0); spr('kioR', 156, 16, 0);
  for (i = 0; i < 4; i++) spr('torre' + i, 114.5 + i * 6, 15, 0);
  spr('picasso', 135, 50, 0); spr('torreEuropa', 142, 55, 0);
  spr('piruli', 221.5, 169, 0); spr('faro', 58, 72, 0);
  spr('alfonsoXII', 184, 158.6, 0); spr('cristal', 194.5, 186, 0); spr('angel', 186.6, 191, 8);
  spr('reinasofia', 140, 196, 0);

  var statics = [];
  for (i = 0; i < SW * SH; i++) statics.push([]);
  function addStatic(o) { statics[M.clamp((o.y / T / SEC) | 0, 0, SH - 1) * SW + M.clamp((o.x / T / SEC) | 0, 0, SW - 1)].push(o); }
  sectors.forEach(function (s) {
    s.trees.forEach(function (t) { addStatic({ x: t.x, y: t.y, r: 4.5 }); });
    s.lamps.forEach(function (l) { addStatic({ x: l.x, y: l.y, r: 2.5 }); });
  });
  sprites.forEach(function (s) { if (s.r) addStatic({ x: s.x, y: s.y, r: s.r }); });

  /* ---------- 9. Barrios ---------- */
  var barrios = [
    ['Sol', 94, 140, 110, 156], ['Barrio de las Letras', 102, 148, 150, 172], ['Austrias', 50, 134, 102, 172],
    ['Malasaña', 86, 104, 102, 134], ['Chueca', 102, 104, 150, 134], ['Argüelles', 50, 80, 86, 134],
    ['Chamberí', 86, 80, 150, 104], ['Barrio de Salamanca', 150, 60, 214, 148], ['Las Ventas', 214, 104, 234, 148],
    ['Retiro', 166, 148, 206, 200], ['Pacífico', 206, 148, 234, 200], ['La Latina', 50, 172, 102, 200],
    ['Lavapiés', 102, 172, 150, 200], ['Atocha', 150, 172, 166, 220], ['Arganzuela', 46, 200, 234, 244],
    ['Tetuán', 86, 22, 150, 80], ['Chamartín', 150, 6, 234, 60], ['Moncloa', 46, 6, 86, 80],
    ['Casa de Campo', 0, 60, 38, 222], ['El Pardo', 0, 0, 46, 60], ['Guindalera', 198, 60, 234, 104]
  ];
  function barrioAt(wx, wy) {
    var tx = wx / T, ty = wy / T;
    for (var k = 0; k < barrios.length; k++) { var b = barrios[k]; if (tx >= b[1] && tx < b[3] && ty >= b[2] && ty < b[4]) return b[0]; }
    return 'Madrid';
  }
  function zoneAt(wx, wy) {
    var tx = (wx / T) | 0, ty = (wy / T) | 0;
    if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) return null;
    return zones[zmap[ty * GW + tx]];
  }
  function tileAt(wx, wy) {
    var tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) return X;
    return tiles[ty * GW + tx];
  }
  var SOLID = []; SOLID[B] = 1; SOLID[W] = 1; SOLID[L] = 1; SOLID[X] = 1;
  var WALK = []; WALK[S] = 1; WALK[P] = 1; WALK[G] = 1; WALK[D] = 1;

  M.map = {
    GW: GW, GH: GH, SEC: SEC, SW: SW, SH: SH, W: GW * T, H: GH * T,
    tiles: tiles, zmap: zmap, zones: zones, zoneById: zoneById, streets: streets, nodes: nodes, edges: edges, nodeKey: nodeKey,
    rounds: roundDefs, buildings: buildings, sectors: sectors, statics: statics, sprites: sprites, barrios: barrios,
    SOLID: SOLID, WALK: WALK, nodeMask: nodeMask,
    tileAt: tileAt, zoneAt: zoneAt, barrioAt: barrioAt, sec: sec,
    edgeDir: edgeDir, edgeEnd: edgeEnd, edgeStart: edgeStart, laneOff: laneOff, junctionPath: junctionPath,
    nearestEdge: nearestEdge, route: route, fieldTo: fieldTo, nextToward: nextToward,
    solidAt: function (wx, wy) { return SOLID[tileAt(wx, wy)] === 1; },
    walkAt: function (wx, wy) { return WALK[tileAt(wx, wy)] === 1; },
    pos: function (tx, ty) { return { x: tx * T, y: ty * T }; }
  };
})();
