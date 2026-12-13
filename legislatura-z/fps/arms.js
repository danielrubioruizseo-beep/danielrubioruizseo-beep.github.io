'use strict';
/* LEGISLATURA Z 3D · armas, manos y brazos en primera persona.
   Son mallas de verdad hechas con código (tornos, cajas, perfiles extruidos y cápsulas), con color por vértice.
   Espacio del arma: x a la derecha, y arriba, z hacia la boca del cañón; el origen va en el eje del cañón, al final del cajón.
   Cada arma se coloca abajo y a la derecha, apuntando hacia la mira, para dejar libre el centro de la pantalla. */

const ARMS = (() => {
  const V = [];
  let col = [1, 1, 1], mat = 0;
  const hx = s => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
  const ink = (c, m = 0) => { col = typeof c === 'string' ? hx(c) : c; mat = m; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lin = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const vtx = (p, n) => { V.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], mat); };
  const quad = (a, b, c, d, n) => { vtx(a, n); vtx(b, n); vtx(c, n); vtx(a, n); vtx(c, n); vtx(d, n); };

  /* torno: perfil [[t, radio, color?, brillo?], …] a lo largo de p0→p1; sx/sy aplastan la sección */
  function lathe(p0, p1, prof, o = {}) {
    const n = o.n || 10, d = sub(p1, p0), L = len(d), ax = mul(d, 1 / L);
    let u = o.u ? sub(o.u, mul(ax, dot(o.u, ax))) : cross(Math.abs(ax[1]) < .9 ? [0, 1, 0] : [1, 0, 0], ax); u = norm(u);
    const v = cross(ax, u), sx = o.sx || 1, sy = o.sy || 1, a0 = o.a0 || 0, a1 = o.a1 === undefined ? TAU : o.a1;
    const P = (t, r, a) => add(add(p0, mul(ax, t * L)), add(mul(u, Math.cos(a) * r * sx), mul(v, Math.sin(a) * r * sy)));
    const N = (a, s) => norm(add(add(mul(u, Math.cos(a) / sx), mul(v, Math.sin(a) / sy)), mul(ax, -s)));
    const m = prof.length, sl = [];
    for (let i = 0; i < m - 1; i++) sl.push((prof[i + 1][1] - prof[i][1]) / Math.max(1e-5, (prof[i + 1][0] - prof[i][0]) * L));
    const vs = i => i === 0 ? sl[0] : i === m - 1 ? sl[m - 2] : (sl[i - 1] + sl[i]) / 2;
    for (let i = 0; i < m - 1; i++) {
      const t0 = prof[i][0], r0 = prof[i][1], t1 = prof[i + 1][0], r1 = prof[i + 1][1];
      if (prof[i][2]) ink(prof[i][2], prof[i][3] === undefined ? mat : prof[i][3]);
      const s0 = o.smooth ? vs(i) : sl[i], s1 = o.smooth ? vs(i + 1) : sl[i];
      for (let j = 0; j < n; j++) {
        const a = a0 + (a1 - a0) * j / n, b = a0 + (a1 - a0) * (j + 1) / n;
        const A = P(t0, r0, a), B = P(t0, r0, b), C = P(t1, r1, b), D = P(t1, r1, a);
        if (r0 > 1e-5) { vtx(A, N(a, s0)); vtx(B, N(b, s0)); vtx(C, N(b, s1)); }
        if (r1 > 1e-5) { vtx(A, N(a, s0)); vtx(C, N(b, s1)); vtx(D, N(a, s1)); }
      }
    }
    if (o.cap !== false) for (const e of [0, m - 1]) {
      const t = prof[e][0], r = prof[e][1]; if (r < 1e-5) continue;
      const c = add(p0, mul(ax, t * L)), nn = mul(ax, e ? 1 : -1);
      for (let j = 0; j < n; j++) { const a = a0 + (a1 - a0) * j / n, b = a0 + (a1 - a0) * (j + 1) / n; vtx(c, nn); vtx(P(t, r, a), nn); vtx(P(t, r, b), nn); }
    }
  }
  const tube = (p0, p1, r, o) => lathe(p0, p1, [[0, r], [1, r]], o);
  /* cápsula: cilindro con los extremos redondeados */
  function caps(p0, p1, r0, r1, o = {}) {
    const L = len(sub(p1, p0)) || 1e-4, pr = [];
    for (const q of [0, .5, 1]) { const a = q * Math.PI / 2; pr.push([-r0 * Math.cos(a) / L, r0 * Math.sin(a)]); }
    for (const q of [1, .5, 0]) { const a = q * Math.PI / 2; pr.push([1 + r1 * Math.cos(a) / L, r1 * Math.sin(a)]); }
    lathe(p0, p1, pr, Object.assign({ n: 7, smooth: true, cap: false }, o));
  }
  /* bulto redondeado: elipsoide de semiejes h sobre la base B = [X, Y, Z] */
  function blob(c, h, B, o = {}) {
    const X = B ? B[0] : [1, 0, 0], Y = B ? B[1] : [0, 1, 0], Z = B ? B[2] : [0, 0, 1], pw = o.pw || 2, pr = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, q = Math.abs(2 * t - 1); pr.push([t, Math.pow(Math.max(0, 1 - Math.pow(q, pw)), 1 / pw)]); }
    lathe(sub(c, mul(Z, h[2])), add(c, mul(Z, h[2])), pr, { n: o.n || 10, smooth: true, cap: false, u: X, sx: h[0], sy: h[1] });
  }
  function box(c, h, B) {
    const X = B ? B[0] : [1, 0, 0], Y = B ? B[1] : [0, 1, 0], Z = B ? B[2] : [0, 0, 1];
    const P = (i, j, k) => add(c, add(add(mul(X, i * h[0]), mul(Y, j * h[1])), mul(Z, k * h[2])));
    quad(P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1), X); quad(P(-1, -1, -1), P(-1, 1, -1), P(-1, 1, 1), P(-1, -1, 1), mul(X, -1));
    quad(P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1), Y); quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), mul(Y, -1));
    quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), Z); quad(P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1), mul(Z, -1));
  }
  /* perfil lateral [[z, y], …] extruido en x: culatas, cajones y empuñaduras; bv achaflana los cantos */
  function slab(pts, x0, x1, bv = 0) {
    let ar = 0; const m = pts.length;
    for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % m]; ar += a[0] * b[1] - b[0] * a[1]; }
    const s = ar > 0 ? 1 : -1, cx = pts.reduce((q, p) => q + p[0], 0) / m, cy = pts.reduce((q, p) => q + p[1], 0) / m;
    const inn = bv ? pts.map(p => { const dz = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dz, dy) || 1; return [p[0] - dz / l * bv, p[1] - dy / l * bv]; }) : pts;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % m], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, n = [0, -s * dz / l, s * dy / l];
      quad([x0 + bv, a[1], a[0]], [x1 - bv, a[1], a[0]], [x1 - bv, b[1], b[0]], [x0 + bv, b[1], b[0]], n);
      if (bv) { const ia = inn[i], ib = inn[(i + 1) % m]; for (const [xe, xi, sg] of [[x0, x0 + bv, -1], [x1, x1 - bv, 1]]) quad([xi, a[1], a[0]], [xi, b[1], b[0]], [xe, ib[1], ib[0]], [xe, ia[1], ia[0]], norm([sg * .7, n[1] * .7, n[2] * .7])); }
    }
    const idx = pts.map((_, i) => i), tri = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const inT = (p, a, b, c) => { const d1 = cr(a, b, p) * s, d2 = cr(b, c, p) * s, d3 = cr(c, a, p) * s; return d1 > 0 && d2 > 0 && d3 > 0; };
    for (let g = 0; idx.length > 3 && g < 400; g++) for (let k = 0; k < idx.length; k++) {
      const a = idx[(k + idx.length - 1) % idx.length], b = idx[k], c = idx[(k + 1) % idx.length];
      if (cr(pts[a], pts[b], pts[c]) * s <= 0) continue;
      let ok = true; for (const j of idx) if (j !== a && j !== b && j !== c && inT(pts[j], pts[a], pts[b], pts[c])) { ok = false; break; }
      if (ok) { tri.push([a, b, c]); idx.splice(k, 1); break; }
    }
    if (idx.length === 3) tri.push(idx);
    for (const [x, sg] of [[x0, -1], [x1, 1]]) for (const t of tri) for (const i of t) vtx([x, inn[i][1], inn[i][0]], [sg, 0, 0]);
  }
  function torus(c, ax, R, r, o = {}) {
    const n = o.n || 18, m = o.m || 6, a0 = o.a0 || 0, a1 = o.a1 === undefined ? TAU : o.a1;
    ax = norm(ax); const u = o.u ? norm(sub(o.u, mul(ax, dot(o.u, ax)))) : norm(cross(Math.abs(ax[1]) < .9 ? [0, 1, 0] : [1, 0, 0], ax)), v = cross(ax, u);
    const P = (t, f) => { const e = add(mul(u, Math.cos(t)), mul(v, Math.sin(t))), nn = add(mul(e, Math.cos(f)), mul(ax, Math.sin(f))); return [add(c, add(mul(e, R), mul(nn, r))), nn]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n, f0 = TAU * j / m, f1 = TAU * (j + 1) / m;
      const A = P(t0, f0), B = P(t1, f0), C = P(t1, f1), D = P(t0, f1);
      vtx(A[0], A[1]); vtx(B[0], B[1]); vtx(C[0], C[1]); vtx(A[0], A[1]); vtx(C[0], C[1]); vtx(D[0], D[1]);
    }
  }
  const hose = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) caps(pts[i], pts[i + 1], r, r, { n: 8 }); };

  /* ---------- manos y brazos ---------- */
  const SKIN = '#4a2c1e', SKIN2 = '#3d2418', NAIL = '#7a5646', GLOVE = '#1b1c20', PAD = '#2e3138', STRAP = '#3a2a1c';
  /* mano cerrada sobre una barra. C centro de la barra, A eje (del meñique al índice), S hacia el dorso de la mano,
     F a lo largo del dorso (de la muñeca a los nudillos), R radio de la barra, E codo */
  function hand(C, A, S, F, R, E, o = {}) {
    const k = o.k || 1.18, fr = .0096 * k, wA = .0212 * k, wr = (o.wrap || 3.3);
    A = norm(A); S = norm(sub(S, mul(A, dot(S, A)))); F = norm(sub(sub(F, mul(A, dot(F, A))), mul(S, dot(F, S))));
    const at = (ang, rad, a) => add(C, add(add(mul(S, Math.cos(ang) * rad), mul(F, Math.sin(ang) * rad)), mul(A, a)));
    const Rf = (R + fr) / .86;
    for (let i = 0; i < 4; i++) { // dedos: primera falange con guante, las otras dos al aire
      const a = (1.5 - i) * wA, ln = [.98, 1.05, 1, .86][i], r = fr * [1, 1.04, .98, .88][i], a0 = .3, sw = wr * ln;
      const p = [0, .37, .7, 1].map(q => at(a0 + sw * q, q === 1 ? Rf * .93 : Rf, a));
      ink(GLOVE, .22); caps(p[0], p[1], r * 1.12, r * 1.06);
      ink(SKIN, .34); caps(p[1], p[2], r, r * .95); caps(p[2], p[3], r * .95, r * .86);
      ink(NAIL, .6); blob(add(p[3], mul(norm(sub(p[3], C)), r * .5)), [r * .6, r * .28, r * .7], [A, norm(sub(p[3], C)), norm(sub(p[3], p[2]))], { n: 6 });
    }
    // dorso con guante y nudillera
    const pc = add(C, add(mul(S, R + .0125 * k), mul(F, -.03 * k)));
    ink(GLOVE, .22); blob(pc, [.047 * k, .0155 * k, .05 * k], [A, S, F], { pw: 3.2, n: 12 });
    ink(PAD, .5); for (let i = 0; i < 4; i++) blob(at(.16, R + .021 * k, (1.5 - i) * wA), [.0088 * k, .006 * k, .0125 * k], [A, S, F], { pw: 2.6, n: 6 });
    ink(PAD, .45); box(add(pc, mul(S, .0152 * k)), [.02 * k, .0022 * k, .016 * k], [A, S, F]);
    // pulgar: sale del lado del índice y abraza la barra por el otro lado
    const th = o.thumb || 1, aT = 1.5 * wA + .017 * k, t0 = at(-.75, R + .017 * k, aT - .012 * k), t1 = at(-.75 - th, R + .0135 * k, aT + .002 * k + (1 - th) * .03), t2 = at(-.75 - th * 1.95, R + .0115 * k, aT + .008 * k + (1 - th) * .075);
    ink(GLOVE, .22); blob(at(-.45, R + .014 * k, aT - .02 * k), [.021 * k, .017 * k, .026 * k], [A, S, F], { n: 8 });
    caps(t0, t1, .0128 * k, .0118 * k); ink(SKIN, .34); caps(t1, t2, .0114 * k, .0098 * k);
    ink(NAIL, .6); blob(add(t2, mul(norm(sub(t2, C)), .005 * k)), [.0066 * k, .003 * k, .0078 * k], [A, norm(sub(t2, C)), norm(sub(t2, t1))], { n: 6 });
    // muñeca, pulsera y antebrazo
    const W0 = add(C, add(mul(S, R + .013 * k), mul(F, -.078 * k))), dir = norm(sub(E, W0)), L = len(sub(E, W0));
    ink(GLOVE, .22); lathe(add(W0, mul(dir, -.02 * k)), add(W0, mul(dir, .03 * k)), [[0, .03 * k], [.5, .034 * k], [1, .0335 * k]], { n: 12, smooth: true, u: A, sx: 1.1, sy: .86 });
    ink(STRAP, .4); lathe(add(W0, mul(dir, .026 * k)), add(W0, mul(dir, .042 * k)), [[0, .0372 * k], [1, .0372 * k]], { n: 14, u: A, sx: 1.1, sy: .88 });
    const pf = [[.012, .0315], [.036, .034], [.09, .045], [.15, .0545], [.216, .058], [.27, .056], [.33, .053]].map(q => [q[0] / L, q[1] * k]); if (L > .37) pf.push([1, .06 * k]);
    ink(SKIN, .3); lathe(W0, add(W0, mul(dir, L)), pf, { n: 14, smooth: true, u: A, sx: 1.08, sy: .88, cap: false });
    // músculo del antebrazo y tendón, para que no sea un tubo liso
    const side = norm(sub(S, mul(dir, dot(S, dir)))), ax2 = norm(cross(dir, side));
    ink(SKIN, .32); blob(add(add(W0, mul(dir, .185)), mul(side, .017 * k)), [.03 * k, .041 * k, .1], [ax2, side, dir], { n: 10 });
    ink(SKIN2, .28); blob(add(add(W0, mul(dir, .2)), mul(side, -.02 * k)), [.036 * k, .034 * k, .11], [ax2, side, dir], { n: 10 });
    if (o.watch) { ink('#101114', .7); box(add(add(W0, mul(dir, .034 * k)), mul(side, .034 * k)), [.016 * k, .005 * k, .013 * k], [ax2, side, dir]); ink([.35, 1.2, .7], 2); box(add(add(W0, mul(dir, .034 * k)), mul(side, .0395 * k)), [.011 * k, .0006, .008 * k], [ax2, side, dir]); }
  }

  /* ---------- colocación ---------- */
  const basis = (f, uref) => { f = norm(f); const r = norm(cross(f, uref)), u = cross(r, f); return { r, u, f }; };
  function fromYPR(yaw, pitch, roll = 0) { // yaw > 0 gira hacia la izquierda (hacia la mira), pitch > 0 levanta la boca
    const f = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], b = basis(f, [0, 1, 0]);
    if (roll) { const c = Math.cos(roll), s = Math.sin(roll), r = add(mul(b.r, c), mul(b.u, s)), u = add(mul(b.u, c), mul(b.r, -s)); b.r = r; b.u = u; }
    return b;
  }
  const toGun = (pose, v) => { const d = sub(v, pose.p); return [dot(d, pose.b.r), dot(d, pose.b.u), dot(d, pose.b.f)]; };
  const toView = (p, b, g) => add(p, add(add(mul(b.r, g[0]), mul(b.u, g[1])), mul(b.f, g[2])));

  const DEF = [], GM = '#2a2d33', GM2 = '#3b3f47', POLY = '#17181b', WOOD = '#6e4022', OLIVE = '#4c5436', BRASS = '#b88a3a';
  const HOLE = (c, r, n = 10) => { ink('#040405', .05); lathe(add(c, [0, 0, -.0005]), add(c, [0, 0, .0006]), [[0, r], [1, r]], { n }); };
  /* dos manos en la postura normal: derecha en la empuñadura, izquierda delante */
  function hands(pose, g) {
    const eR = toGun(pose, g.eR || [.36, -.52, .06]), eL = toGun(pose, g.eL || [-.17, -.5, -.06]);
    if (g.rC) hand(g.rC, g.rA || [0, .9, .3], g.rS || [1, 0, 0], g.rF || [0, -.3, .9], g.rR || .021, eR, { watch: false });
    if (g.lC) hand(g.lC, g.lA || [0, 0, 1], g.lS || [-.5, -.86, 0], g.lF || [.86, -.5, 0], g.lR || .026, eL, { watch: true, wrap: g.lWrap, thumb: g.lThumb });
  }
  const grip = (z, y0, y1, th = .019, lean = .035) => { ink(POLY, .3); slab([[z - .017, y0], [z + .019, y0], [z + .019 - lean, y1], [z - .021 - lean, y1], [z - .026 - lean * .6, (y0 + y1) / 2]], -th, th, .004); };

  function weapon(pose, muzzle, build, o = {}) {
    const first = V.length / 10; build(pose); const mid = V.length / 10; let spin = null;
    if (o.spin) { o.spin(); spin = { first: mid, count: V.length / 10 - mid, px: o.pivot ? o.pivot[0] : 0, py: o.pivot ? o.pivot[1] : 0, m: new Float32Array(16) }; }
    DEF.push(Object.assign({}, o, { first, count: mid - first, spin, pose, muzzle, m: new Float32Array(16) }));
  }
  const P0 = (x, y, z, yaw, pitch, roll) => ({ p: [x - .006, y + .012, z], b: fromYPR(yaw, pitch, roll - .075) }); // algo ladeada: se ve la mano del gatillo

  function build() {
    V.length = 0; DEF.length = 0;
    /* 0 · LA RECORTADA: escopeta de dos cañones con culata de pistola */
    weapon(P0(.17, -.146, -.33, .1, .05, -.03), [0, 0, .43], pose => {
      for (const s of [-1, 1]) { ink('#272a31', .88); lathe([s * .0168, 0, .0], [s * .0168, 0, .4], [[0, .0172], [.96, .0168], [1, .0158]], { n: 14 }); HOLE([s * .0168, 0, .4], .0128, 12); }
      ink('#1f2228', .8); box([0, .0135, .2], [.0045, .004, .195]); box([0, -.014, .2], [.004, .003, .19]);
      ink(BRASS, .9); blob([0, .021, .388], [.0042, .0042, .0042]);
      ink('#30343b', .82); slab([[-.085, .02], [-.07, .03], [.03, .03], [.04, .022], [.04, -.03], [-.015, -.036], [-.06, -.02], [-.092, .0]], -.035, .035, .009);
      ink('#9a9fa6', .92); slab([[-.06, .016], [.022, .016], [.022, -.02], [-.025, -.024], [-.06, -.012]], -.0358, .0358, .002); // pletinas grabadas
      ink(BRASS, .9); for (const s of [-1, 1]) for (const z of [-.045, .008]) blob([s * .0362, -.002, z], [.0018, .0042, .0042], null, { n: 6 });
      ink('#1c1e22', .8); for (const s of [-1, 1]) { box([s * .016, .038, -.064], [.0045, .011, .0045], [[1, 0, 0], [0, .86, -.5], [0, .5, .86]]); blob([s * .016, .05, -.071], [.0062, .0045, .0062], null, { n: 6 }); }
      box([0, .0325, -.02], [.004, .003, .026]); blob([0, .036, -.046], [.006, .004, .008], null, { n: 6 });
      ink(WOOD, .42); lathe([0, -.02, .05], [0, -.02, .285], [[0, .02], [.07, .031], [.5, .033], [.92, .031], [1, .022]], { n: 14, sx: 1.22, sy: .74, smooth: true });
      slab([[-.06, .01], [-.088, .012], [-.118, -.012], [-.15, -.07], [-.168, -.128], [-.132, -.14], [-.108, -.108], [-.084, -.055], [-.05, -.032], [-.02, -.034]], -.022, .022, .007);
      ink(GM, .8); box([0, -.068, -.03], [.0045, .003, .034]); box([0, -.052, .002], [.0045, .016, .003]); box([0, -.05, -.034], [.003, .012, .003], [[1, 0, 0], [0, .94, -.34], [0, .34, .94]]); box([0, -.05, -.016], [.003, .012, .003], [[1, 0, 0], [0, .94, -.34], [0, .34, .94]]);
      hands(pose, { rC: [0, -.082, -.125], rA: [0, .86, .5], rF: [0, -.5, .86], rR: .023, lC: [0, -.022, .18], lR: .034, lWrap: 2.3, lThumb: .45 });
    }, { back: .07, rise: .2, flashC: [1.9, 1.35, .6], fs: .26 });

    /* 1 · LA MOCIÓN: ametralladora rotativa de seis cañones */
    weapon(P0(.2, -.185, -.33, .11, .055, -.03), [0, 0, .5], pose => {
      ink('#34393f', .62); lathe([0, 0, -.13], [0, 0, .1], [[0, .03], [.06, .046], [.8, .046], [.86, .052], [1, .052]], { n: 16 });
      ink(BRASS, .85); lathe([0, 0, .1], [0, 0, .112], [[0, .044], [1, .044]], { n: 16 });
      ink(GM, .7); box([0, .05, -.02], [.012, .006, .09]); for (let i = 0; i < 6; i++) box([0, .0575, -.09 + i * .028], [.012, .0025, .006]);
      ink(OLIVE, .32); slab([[-.085, -.03], [.045, -.03], [.045, -.125], [-.085, -.125]], -.105, -.04, .006);
      ink('#d8b01e', .4); box([-.0725, -.05, .046], [.03, .012, .0012]);
      ink(BRASS, .8); for (let i = 0; i < 5; i++) tube([-.05 + i * .008, -.012 - i * .004, -.03], [-.05 + i * .008, -.012 - i * .004, .03], .0045, { n: 6 });
      ink(GM, .7); box([-.03, -.02, 0], [.014, .02, .04]);
      grip(-.105, -.036, -.15); grip(.05, -.05, -.15, .017, .012);
      ink(GM, .7); box([0, -.045, .05], [.012, .008, .03]);
      hands(pose, { rC: [0, -.1, -.127], rA: [0, .96, .29], rF: [0, -.29, .96], rR: .022, lC: [0, -.105, .044], lA: [0, 1, .1], lS: [-1, 0, 0], lF: [0, -.1, 1], lR: .021 });
    }, {
      back: .022, rise: .03, flashC: [1.7, 1.2, .55], fs: .2, pivot: [0, 0], spin: () => {
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6, x = Math.cos(a) * .0255, y = Math.sin(a) * .0255; ink('#23262b', .9); tube([x, y, .1], [x, y, .49], .0082, { n: 8 }); HOLE([x, y, .49], .0056, 8); }
        ink('#454a52', .75); for (const z of [.15, .3, .455]) lathe([0, 0, z], [0, 0, z + .012], [[0, .038], [1, .038]], { n: 18 });
        ink(GM, .7); tube([0, 0, .1], [0, 0, .47], .009, { n: 8 });
      }
    });

    /* 2 · LA QUEMA: lanzallamas con depósito y llama piloto */
    weapon(P0(.195, -.17, -.33, .11, .05, -.03), [0, 0, .5], pose => {
      ink('#30343a', .75); tube([0, 0, -.08], [0, 0, .4], .0165, { n: 12 });
      ink('#5a4034', .7); lathe([0, 0, .34], [0, 0, .5], [[0, .02], [.14, .031], [.9, .031], [1, .027]], { n: 14 }); HOLE([0, 0, .5], .022, 14);
      ink('#1c1e22', .5); for (let i = 0; i < 5; i++) torus([0, 0, .375 + i * .024], [0, 0, 1], .0315, .0028, { n: 14, m: 4 });
      ink(GM, .7); tube([0, -.038, .36], [0, -.038, .49], .0055, { n: 6 }); box([0, -.02, .4], [.004, .014, .004]);
      ink([.45, .85, 2.2], 2); blob([0, -.038, .497], [.007, .007, .012]);
      ink('#8f2019', .7); lathe([0, -.066, -.01], [0, -.066, .25], [[0, .012], [.05, .036], [.12, .042], [.88, .042], [.95, .036], [1, .012]], { n: 16, smooth: true });
      ink('#e0b020', .5); lathe([0, -.066, .1], [0, -.066, .14], [[0, .0428], [1, .0428]], { n: 16, cap: false });
      ink('#17181b', .45); lathe([0, -.066, .112], [0, -.066, .128], [[0, .0432], [1, .0432]], { n: 16, cap: false });
      ink(GM2, .7); slab([[-.11, .03], [.01, .03], [.01, -.03], [-.11, -.03]], -.026, .026, .006);
      ink(BRASS, .85); tube([0, -.03, .02], [0, -.012, .06], .007, { n: 8 }); torus([0, .038, -.05], [0, 1, 0], .014, .0035, { n: 12, m: 5 }); tube([0, .028, -.05], [0, .04, -.05], .004, { n: 6 });
      ink('#e8e4d6', .6); lathe([-.027, .008, -.05], [-.033, .012, -.05], [[0, .016], [1, .016]], { n: 14 }); ink(GM, .8); torus([-.03, .01, -.05], [-.8, .55, 0], .016, .003, { n: 14, m: 5 }); ink('#b3191f', .4); box([-.0335, .0124, -.05], [.001, .001, .011], [[.55, .8, 0], [-.8, .55, 0], [0, .5, .86]]);
      ink('#141416', .4); hose([[0, -.02, -.1], [.02, -.06, -.15], [.07, -.16, -.2], [.12, -.34, -.24]], .0115);
      grip(-.085, -.03, -.14); grip(.3, -.016, -.118, .017, .012);
      hands(pose, { rC: [0, -.092, -.106], rA: [0, .96, .29], rF: [0, -.29, .96], rR: .022, lC: [0, -.072, .295], lA: [0, 1, .1], lS: [-1, 0, 0], lF: [0, -.1, 1], lR: .021 });
    }, { back: .012, rise: .012, flashC: [1.8, .9, .3], fs: 0 });

    /* 3 · EL VETO: lanzacohetes al hombro */
    weapon(P0(.215, -.15, -.25, .09, .045, -.05), [0, 0, .62], pose => {
      ink(OLIVE, .36); lathe([0, 0, -.1], [0, 0, .52], [[0, .058], [.03, .05], [.9, .05], [.93, .06], [1, .062]], { n: 18 });
      HOLE([0, 0, .52], .05, 18);
      ink('#b3191f', .6); lathe([0, 0, .44], [0, 0, .6], [[0, .041], [.5, .041], [.8, .026], [1, 0]], { n: 14, smooth: true }); ink('#e0b020', .5); lathe([0, 0, .47], [0, 0, .49], [[0, .0415], [1, .0415]], { n: 14, cap: false });
      ink('#30351f', .3); for (const z of [.06, .2, .38]) lathe([0, 0, z], [0, 0, z + .02], [[0, .053], [1, .053]], { n: 18, cap: false });
      ink(GM, .7); slab([[.1, .05], [.2, .05], [.2, .1], [.1, .1]], -.07, -.03, .005); ink('#0c1418', .95); lathe([-.05, .075, .0988], [-.05, .075, .0996], [[0, .011], [1, .011]], { n: 10 }); ink([.9, .25, .2], 2); blob([-.05, .075, .099], [.002, .002, .002], null, { n: 6 }); ink(GM, .7); box([-.03, .05, .15], [.01, .012, .03]);
      box([0, .058, .46], [.003, .012, .003]); box([0, .072, .46], [.014, .003, .003]);
      ink('#e8e4d6', .3); box([.0505, 0, .3], [.0006, .012, .05]);
      grip(.14, -.048, -.155, .018, .02); grip(.33, -.048, -.15, .017, .012);
      ink(GM, .7); box([0, -.052, .15], [.012, .006, .04]);
      hands(pose, { rC: [0, -.107, .128], rA: [0, .98, .18], rF: [0, -.18, .98], rR: .022, lC: [0, -.104, .324], lA: [0, 1, .1], lS: [-1, 0, 0], lF: [0, -.1, 1], lR: .021, eR: [.42, -.5, -.02] });
    }, { back: .09, rise: .1, flashC: [1.9, 1.2, .5], fs: .34 });

    /* 4 · EL DECRETAZO: cañón de raíl con bobinas y núcleo encendido */
    weapon(P0(.195, -.165, -.33, .105, .05, -.03), [0, 0, .62], pose => {
      ink('#2a2f3a', .88); box([0, .023, .33], [.012, .0075, .28]); box([0, -.023, .33], [.012, .0075, .28]);
      ink([.3, 1.1, 1.7], 2); box([0, 0, .33], [.0045, .0125, .272]);
      for (const z of [.13, .23, .33, .43, .53]) { ink('#b86a32', .85); lathe([0, 0, z], [0, 0, z + .026], [[0, .034], [.2, .038], [.8, .038], [1, .034]], { n: 14, cap: false }); ink('#1c1e22', .5); lathe([0, 0, z - .004], [0, 0, z], [[0, .035], [1, .035]], { n: 14 }); lathe([0, 0, z + .026], [0, 0, z + .03], [[0, .035], [1, .035]], { n: 14 }); }
      ink('#343a44', .65); slab([[-.15, .04], [.09, .04], [.09, -.04], [-.01, -.05], [-.07, -.034], [-.15, -.02]], -.032, .032, .007);
      ink(GM, .75); tube([0, .066, -.1], [0, .066, .06], .017, { n: 12 }); box([0, .046, -.02], [.006, .008, .05]);
      ink([.3, 1, 1.5], 2); lathe([0, .066, -.1012], [0, .066, -.1], [[0, .013], [1, .013]], { n: 12 });
      for (const y of [.012, -.022]) { ink('#1d2c3e', .7); tube([-.046, y, -.06], [-.046, y, .05], .0135, { n: 10 }); ink([.3, 1, 1.5], 2); lathe([-.046, y, -.0612], [-.046, y, -.06], [[0, .009], [1, .009]], { n: 10 }); }
      ink('#e0b020', .4); box([.0325, .0, -.05], [.0006, .012, .03]);
      grip(-.105, -.03, -.15); grip(.06, -.046, -.148, .017, .012);
      hands(pose, { rC: [0, -.098, -.127], rA: [0, .96, .29], rF: [0, -.29, .96], rR: .022, lC: [0, -.103, .054], lA: [0, 1, .1], lS: [-1, 0, 0], lF: [0, -.1, 1], lR: .021 });
    }, { back: .1, rise: .12, flashC: [.5, 1.4, 2], fs: .3, flashF: 'plasma' });

    /* 5 · LA DISOLUCIÓN: emisor de onda con núcleo y anillos que giran */
    weapon(P0(.185, -.165, -.33, .1, .06, -.03), [0, .005, .25], pose => {
      ink('#2b2e36', .7); lathe([0, 0, -.11], [0, 0, .11], [[0, .028], [.1, .042], [.75, .042], [.85, .05], [1, .05]], { n: 16 });
      for (let i = 0; i < 6; i++) { ink('#b86a32', .85); torus([0, 0, -.07 + i * .024], [0, 0, 1], .043, .0058, { n: 16, m: 5 }); }
      ink('#1a1b20', .5); lathe([0, 0, .11], [0, 0, .15], [[0, .05], [1, .03]], { n: 16 });
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5, u = [Math.cos(a), Math.sin(a), 0]; ink('#8c9097', .9); torus(add([0, 0, .2], mul(u, .0)), cross(u, [0, 0, 1]), .075, .0055, { n: 10, m: 5, a0: -.5, a1: 1.15, u: mul(u, 1) }); }
      ink([1.25, .5, 2.1], 2); blob([0, 0, .215], [.036, .036, .036], null, { n: 12 });
      ink('#e0b020', .4); box([0, .0505, 0], [.012, .0006, .03]);
      ink(GM, .7); box([-.058, -.01, .02], [.018, .006, .006]); box([-.058, -.01, -.06], [.018, .006, .006]); ink(POLY, .3); tube([-.078, -.01, -.085], [-.078, -.01, .045], .0155, { n: 10 });
      grip(-.07, -.036, -.15);
      hands(pose, { rC: [0, -.098, -.092], rA: [0, .96, .29], rF: [0, -.29, .96], rR: .022, lC: [-.078, -.01, -.02], lA: [0, 0, 1], lS: [-.6, .8, 0], lF: [.8, .6, 0], lR: .0165, lWrap: 3.5 });
    }, {
      back: .06, rise: .08, flashC: [1.4, .7, 2.2], fs: .5, flashF: 'plasma', pivot: [0, 0], spin: () => {
        ink('#c8ccd4', .95); torus([0, 0, .215], [.5, .3, .8], .056, .0035, { n: 20, m: 5 }); torus([0, 0, .215], [-.6, .5, .6], .064, .003, { n: 20, m: 5 });
        ink([1.25, .5, 2.1], 2); blob([.056 * .86, 0, .215 - .056 * .5], [.006, .006, .006], null, { n: 6 });
      }
    });

    /* 6 · LA KATANA: a dos manos, el filo hacia fuera */
    const kp = { p: [.2, -.075, -.36], b: basis([.1, .86, -.5], [.9, .1, .45]) };
    weapon(kp, [0, 0, .5], pose => {
      const band = []; for (let i = 0; i <= 12; i++) band.push([i / 12, .0158, i % 2 ? '#d9d2ba' : '#191c28', i % 2 ? .25 : .35]);
      lathe([0, 0, -.275], [0, 0, 0], band, { n: 10, u: [1, 0, 0], sx: .82, sy: 1.18 });
      ink('#191c28', .35); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) box([s * .0128, 0, -.275 + (i + .5) * .0229], [.0016, .012, .0045], [[1, 0, 0], [0, .8, s * (i % 2 ? .6 : -.6)], [0, s * (i % 2 ? -.6 : .6), .8]]);
      ink(BRASS, .85); lathe([0, 0, -.29], [0, 0, -.275], [[0, .012], [.4, .0172], [1, .0172]], { n: 10, u: [1, 0, 0], sx: .82, sy: 1.18 }); lathe([0, 0, -.004], [0, 0, .004], [[0, .018], [1, .018]], { n: 10, u: [1, 0, 0], sx: .82, sy: 1.18 });
      ink('#25221f', .6); lathe([0, 0, .004], [0, 0, .011], [[0, .041], [1, .041]], { n: 20 }); ink(BRASS, .85); torus([0, 0, .0075], [0, 0, 1], .041, .0038, { n: 20, m: 5 });
      lathe([0, .001, .011], [0, .001, .034], [[0, .0165], [1, .0155]], { n: 8, u: [1, 0, 0], sx: .36, sy: 1.05 });
      // hoja: lomo, plano y bisel pulido, curvada hacia el lomo
      const N = 16, st = [];
      for (let i = 0; i <= N; i++) { const t = i / N, z = .03 + .7 * t, y0 = .05 * t * t, tip = Math.max(0, (t - .9) / .1), w = (.0165 - .0035 * t) * (1 - tip * tip), top = y0 + (.0165 - .0035 * t), th = .0034 * (1 - tip * .9); st.push({ S: [[-th * .8, top, z], [th * .8, top, z]], R: [[-th, top - w * .7, z], [th, top - w * .7, z]], E: [0, top - w * 2, z] }); }
      const face = (a, b, c, d, sgn) => { let n = norm(cross(sub(b, a), sub(d, a))); if ((sgn[0] && n[0] * sgn[0] < 0) || (sgn[1] && n[1] * sgn[1] < 0)) n = mul(n, -1); quad(a, b, c, d, n); };
      for (let i = 0; i < N; i++) {
        const a = st[i], b = st[i + 1];
        ink('#7d858f', .9); face(a.S[0], a.S[1], b.S[1], b.S[0], [0, 1]);
        for (const s of [0, 1]) { ink('#7f8892', .9); face(a.S[s], a.R[s], b.R[s], b.S[s], [s ? 1 : -1, 0]); ink('#b4bcc5', .92); face(a.R[s], a.E, b.E, b.R[s], [s ? 1 : -1, 0]); }
      }
      const g = { rC: [0, 0, -.068], rA: [0, 0, 1], rS: [.62, .78, 0], rF: [-.78, .62, 0], rR: .017, lC: [0, 0, -.212], lA: [0, 0, 1], lS: [-.62, .78, 0], lF: [.78, .62, 0], lR: .017, eR: [.44, -.5, .0], eL: [.04, -.58, -.04], lWrap: 3.4 };
      hands(pose, g);
    }, { back: 0, rise: 0, flashC: [0, 0, 0], fs: 0, blade: true });
    return new Float32Array(V);
  }

  /* ---------- animación ---------- */
  const view = { parts: [], amb: [1, 1, 1], key: [1, 1, 1], flash: [0, 0, -1, 0], flashC: [1, 1, 1], glow: 0, sprites: [], fov: .96 };
  let spinA = 0, spinV = 0, lastT = 0, idle = 0;
  function setM(m, r, u, f, p) { m[0] = r[0]; m[1] = r[1]; m[2] = r[2]; m[3] = 0; m[4] = u[0]; m[5] = u[1]; m[6] = u[2]; m[7] = 0; m[8] = f[0]; m[9] = f[1]; m[10] = f[2]; m[11] = 0; m[12] = p[0]; m[13] = p[1]; m[14] = p[2]; m[15] = 1; }
  const rotAx = (v, ax, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(v, ax), cr = cross(ax, v); return [v[0] * c + cr[0] * s + ax[0] * d * (1 - c), v[1] * c + cr[1] * s + ax[1] * d * (1 - c), v[2] * c + cr[2] * s + ax[2] * d * (1 - c)]; };
  /* tajos de katana: postura (posición, dirección de la hoja) en varios instantes */
  const UREF = [.9, .1, .45];
  const CUT = [
    null,
    [[0, [.2, -.075, -.36], [.1, .86, -.5]], [.22, [.3, -.06, -.33], [.4, .86, -.1]], [.5, [.04, -.17, -.44], [-.42, .2, -.9]], [.72, [-.2, -.32, -.38], [-.9, -.12, -.5]], [1, [.2, -.075, -.36], [.1, .86, -.5]]],
    [[0, [.2, -.075, -.36], [.1, .86, -.5]], [.22, [-.12, -.13, -.35], [-.85, .4, -.3]], [.5, [.06, -.17, -.44], [.1, .12, -1]], [.72, [.32, -.26, -.38], [.85, .02, -.55]], [1, [.2, -.075, -.36], [.1, .86, -.5]]],
    [[0, [.2, -.075, -.36], [.1, .86, -.5]], [.22, [.1, -.02, -.3], [.05, .95, .32]], [.5, [.07, -.16, -.46], [-.03, .28, -.96]], [.72, [.05, -.36, -.42], [-.05, -.4, -.9]], [1, [.2, -.075, -.36], [.1, .86, -.5]]]
  ];
  const ease = t => t * t * (3 - 2 * t);
  /* st: { wi, bob, kick, flash, swing, combo, sway, low, firing, t, mount } → lo que hay que dibujar */
  function pose(st, amb) {
    const D = DEF[st.wi], dt = Math.min(.05, Math.max(0, st.t - lastT)); lastT = st.t; idle += dt;
    let p = D.pose.p.slice(), b = D.pose.b, r = b.r, u = b.u, f = b.f;
    if (D.blade && st.swing > 0) {
      const K = CUT[st.combo || 1] || CUT[1]; let i = 0; while (i < K.length - 2 && st.swing > K[i + 1][0]) i++;
      const q = ease(clamp((st.swing - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1)), nb = basis(lin(K[i][2], K[i + 1][2], q), UREF);
      p = lin(K[i][1], K[i + 1][1], q); r = nb.r; u = nb.u; f = nb.f;
    }
    if (st.mount) { p[0] = .0; p[1] -= .035; const nb = fromYPR(0, .03, 0); r = nb.r; u = nb.u; f = nb.f; }
    // respiración, paso, inercia del giro, retroceso y cambio de arma
    const k = st.kick, bx = Math.cos(st.bob) * .0065, by = -Math.abs(Math.sin(st.bob)) * .0075 + Math.sin(idle * 1.6) * .0022;
    p[0] += bx + st.sway * .05; p[1] += by - st.low * .34; p[2] += k * D.back;
    let yaw = st.sway * .35, pit = k * D.rise - st.low * .5 + Math.sin(idle * 1.1) * .004;
    if (yaw) { r = rotAx(r, [0, 1, 0], yaw); u = rotAx(u, [0, 1, 0], yaw); f = rotAx(f, [0, 1, 0], yaw); }
    if (pit) { const ax = r; u = rotAx(u, ax, pit); f = rotAx(f, ax, pit); }
    setM(D.m, r, u, f, p);
    view.parts.length = 0; view.parts.push(D);
    if (D.spin) {
      spinV += ((st.firing ? (st.wi === 1 ? 34 : 9) : (st.wi === 1 ? 0 : 1.6)) - spinV) * Math.min(1, dt * (st.firing ? 9 : 2.2)); spinA += spinV * dt;
      const c = Math.cos(spinA), s = Math.sin(spinA), S = D.spin, r2 = add(mul(r, c), mul(u, s)), u2 = add(mul(u, c), mul(r, -s));
      const pp = add(p, add(add(mul(r, S.px), mul(u, S.py)), add(mul(r2, -S.px), mul(u2, -S.py))));
      setM(S.m, r2, u2, f, pp); view.parts.push(S);
    }
    const mz = toView(p, { r, u, f }, D.muzzle), fl = st.flash;
    view.flash[0] = mz[0]; view.flash[1] = mz[1]; view.flash[2] = mz[2]; view.flash[3] = fl * 2.4;
    view.flashC = D.flashC; view.glow = st.wi === 4 ? .5 + (1 - Math.min(1, st.cd || 0)) * .7 + fl * 2 : st.wi === 5 ? .7 + Math.sin(idle * 5) * .25 + fl * 2 : .8 + Math.sin(idle * 20) * .15;
    const lo = Math.max(amb[0], amb[1], amb[2]), lift = lo < .34 ? .34 - lo : 0; // en lo oscuro, que al menos se lea el arma
    view.amb[0] = amb[0] + lift; view.amb[1] = amb[1] + lift; view.amb[2] = amb[2] + lift;
    view.key[0] = .26 + amb[0] * .6; view.key[1] = .26 + amb[1] * .6; view.key[2] = .26 + amb[2] * .6;
    view.mz = mz; view.fs = D.fs; view.ff = D.flashF || 'flash';
    return view;
  }
  return { build, pose, DEF };
})();
