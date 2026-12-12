// Modelos de coche generados por código: carrocería por secciones (loft),
// habitáculo acristalado, ruedas, pilotos, matrícula, escapes y alerón.
import * as THREE from '../vendor/three.min.js';
import { lerp, clamp } from './util.js';
import * as TX from './textures.js';

// Índices de material dentro de la malla de un coche
export const M = { paint: 0, glass: 1, black: 2, tire: 3, rim: 4, tail: 5, head: 6, plate: 7, chrome: 8, doors: 9, accent: 10 };

class Builder {
  constructor() { this.b = []; }
  add(geo, mi, m4) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m4) g.applyMatrix4(m4);
    const bk = this.b[mi] || (this.b[mi] = { pos: [], nor: [], uv: [] });
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv && g.attributes.uv.array;
    for (let i = 0; i < p.length; i++) { bk.pos.push(p[i]); bk.nor.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) { bk.uv.push(u ? u[i * 2] : 0, u ? u[i * 2 + 1] : 0); }
    return this;
  }
  box(w, h, d, x, y, z, mi, rx = 0) {
    const m = new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z);
    return this.add(new THREE.BoxGeometry(w, h, d), mi, m);
  }
  // Placa vertical de grosor t centrada en x, con contorno convexo pts = [[z, y]...]
  plate(pts, t, x, mi) {
    const pos = [], nor = [], n = pts.length, h = t / 2;
    const tri = (a, b, c, nx, ny, nz) => { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); nor.push(nx, ny, nz); } };
    for (let k = 1; k < n - 1; k++) for (const sg of [1, -1]) {
      const P = (q) => [x + sg * h, pts[q][1], pts[q][0]];
      if (sg > 0) tri(P(0), P(k), P(k + 1), 1, 0, 0); else tri(P(0), P(k + 1), P(k), -1, 0, 0);
    }
    for (let k = 0; k < n; k++) {
      const a = pts[k], b = pts[(k + 1) % n], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, ny = dz / l, nz = -dy / l;
      const A0 = [x - h, a[1], a[0]], A1 = [x + h, a[1], a[0]], B0 = [x - h, b[1], b[0]], B1 = [x + h, b[1], b[0]];
      tri(A0, B0, B1, 0, ny, nz); tri(A0, B1, A1, 0, ny, nz);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return this.add(g, mi);
  }
  // Banda pegada a una superficie: x de x0 a x1, z de z0 a z1, altura yf(z, x)
  ribbon(x0, x1, z0, z1, yf, mi, lift = 0.012) {
    const nz = Math.max(2, Math.ceil(Math.abs(z1 - z0) / 0.06)), nx = 3, pos = [], nor = [];
    const P = (i, j) => { const z = lerp(z0, z1, i / nz), x = lerp(x0, x1, j / nx); return [x, yf(z, x) + lift, z]; };
    for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) {
      const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j);
      for (const v of [a, c, b, a, d, c]) { pos.push(v[0], v[1], v[2]); nor.push(0, 1, 0); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return this.add(g, mi);
  }
  build() {
    const pos = [], nor = [], uv = [], geo = new THREE.BufferGeometry();
    this.b.forEach((bk, mi) => {
      if (!bk) return;
      geo.addGroup(pos.length / 3, bk.pos.length / 3, mi);
      for (let i = 0; i < bk.pos.length; i++) { pos.push(bk.pos[i]); nor.push(bk.nor[i]); }
      for (let i = 0; i < bk.uv.length; i++) uv.push(bk.uv[i]);
    });
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    return geo;
  }
}

const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

// Altura de la cara superior de una superficie por secciones en (z, x)
function surface(st, e, tw) {
  const at = (s, x) => {
    const c = Math.pow(clamp(Math.abs(x) / (s.w * tw), 0, 1), 1 / e), sn = Math.sqrt(1 - c * c);
    return lerp(s.y0, s.y1, (Math.pow(sn, e) + 1) / 2);
  };
  return (z, x) => {
    let k = 0; while (k < st.length - 2 && z > st[k + 1].z) k++;
    const t = clamp((z - st[k].z) / (st[k + 1].z - st[k].z), 0, 1);
    return lerp(at(st[k], x), at(st[k + 1], x), t);
  };
}

// Superficie por secciones. st: [{z, w, y0, y1}], N puntos por anillo.
// slot(k, j) decide en qué geometría cae cada cara (k = -1 tapa delantera, k = K tapa trasera).
function loft(st, N, e, tw, slot) {
  const K = st.length, P = [];
  for (let k = 0; k < K; k++) {
    const s = st[k];
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2 - Math.PI / 2;
      const cx = spow(Math.cos(a), e), cy = spow(Math.sin(a), e), t = (cy + 1) / 2;
      P.push(s.w * cx * lerp(1, tw, t), lerp(s.y0, s.y1, t), s.z);
    }
  }
  const c0 = P.length / 3; P.push(0, (st[0].y0 + st[0].y1) / 2, st[0].z);
  const c1 = c0 + 1; P.push(0, (st[K - 1].y0 + st[K - 1].y1) / 2, st[K - 1].z);
  const idx = [], tag = [];
  for (let k = 0; k < K - 1; k++) for (let j = 0; j < N; j++) {
    const a = k * N + j, b = k * N + (j + 1) % N, c = (k + 1) * N + (j + 1) % N, d = (k + 1) * N + j;
    idx.push(a, b, c, a, c, d); const s = slot ? slot(k, j) : 0; tag.push(s, s);
  }
  for (let j = 0; j < N; j++) {
    idx.push(c0, (j + 1) % N, j); tag.push(slot ? slot(-1, j) : 0);
    idx.push(c1, (K - 1) * N + j, (K - 1) * N + (j + 1) % N); tag.push(slot ? slot(K, j) : 0);
  }
  const tmp = new THREE.BufferGeometry();
  tmp.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  tmp.setIndex(idx); tmp.computeVertexNormals();
  const Nn = tmp.attributes.normal.array, out = [];
  for (let t = 0; t < tag.length; t++) {
    const o = out[tag[t]] || (out[tag[t]] = { pos: [], nor: [] });
    for (let v = 0; v < 3; v++) {
      const i = idx[t * 3 + v] * 3;
      o.pos.push(P[i], P[i + 1], P[i + 2]); o.nor.push(Nn[i], Nn[i + 1], Nn[i + 2]);
    }
  }
  return out.map((o) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3));
    return g;
  });
}

export function wheelGeometry(r, ww) {
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(r, r, ww, 22, 1).rotateZ(Math.PI / 2), M.tire);
  for (const s of [-1, 1]) {
    b.add(new THREE.CircleGeometry(r * 0.72, 22).rotateY(s * Math.PI / 2).translate(s * (ww / 2 + 0.004), 0, 0), M.rim);
  }
  return b.build();
}

// Devuelve { geo, wheels: [[x,y,z]...], wheelR, wheelW, dims }
export function buildCar(sh, separateWheels) {
  if (!sh.nose) return buildTruck(sh);
  const { L, W, H, clear: cl, nose, hood, belt, deck, tail } = sh;
  const hw = W / 2, hl = L / 2, e = sh.boxy || 0.45, b = new Builder();
  const fH = Math.min(-0.62, sh.cabF - 0.1);
  const noseW = sh.noseW || 0.62, waist = sh.waist || 1, hip = sh.hip || 1, A = sh.aero || {};
  const body = [
    [-1.0, noseW, cl + 0.2, nose - 0.06],
    [-0.975, lerp(noseW, 1, 0.6), cl + 0.09, nose + 0.02],
    [-0.9, 0.955, cl + 0.02, lerp(nose, hood, 0.35)],
    [fH, 1.0, cl, lerp(nose, hood, 0.82)],
    [sh.cabF, lerp(1, waist, 0.5), cl, hood],
    [0.15, waist, cl, belt],
    [0.62, hip, cl, deck],
    [0.9, hip * 0.975, cl + 0.02, lerp(deck, tail, 0.5)],
    [0.975, hip * 0.93, cl + 0.08, tail],
    [1.0, hip * 0.86, cl + 0.16, tail - 0.05],
  ].map(([f, w, y0, y1]) => ({ z: f * hl, w: w * hw, y0, y1 }));
  b.add(loft(body, 28, e, 0.93)[0], M.paint);
  const bodyY = surface(body, e, 0.93);

  // habitáculo
  const rw = sh.roofW, sq = sh.squareBack;
  const cab = [
    [sh.cabF - 0.02, Math.min(0.96, rw + 0.12), hood - 0.12, hood + 0.01],
    [sh.roofF0, rw + 0.05, belt - 0.12, H - 0.03],
    [(sh.roofF0 + sh.roofF1) / 2, rw + 0.05, belt - 0.12, H],
    [sh.roofF1, rw + 0.04, belt - 0.12, H - 0.02],
    sq ? [sh.cabR, rw + 0.03, deck - 0.12, H - 0.1] : [sh.cabR, rw + 0.02, deck - 0.1, deck + 0.02],
  ].map(([f, w, y0, y1]) => ({ z: f * hl, w: w * hw, y0, y1 }));
  const NR = 28, last = cab.length - 2;
  // Pintura por defecto; cristal en parabrisas, luneta y ventanillas (deja montantes y techo pintados).
  const slot = (k, j) => {
    const a = ((j + 0.5) / NR) * Math.PI * 2 - Math.PI / 2, off = Math.abs(a - Math.PI / 2);
    if (k < 0) return 0;
    if (k >= cab.length) return sh.panel ? 0 : (off < 1.25 ? 1 : 0);
    if (k === 0) return off < 1.12 ? 1 : 0;
    if (k === last && !sq) return off < 1.02 ? 1 : 0;
    if (sh.panel && k >= 2) return 0;
    return off >= 0.86 && off < 1.5 ? 1 : 0;
  };
  const cg = loft(cab, NR, 0.5, 0.8, slot);
  const cabY = surface(cab, 0.5, 0.8);
  if (cg[0]) b.add(cg[0], sh.roofBlack ? M.black : M.paint);
  if (cg[1]) b.add(cg[1], M.glass);

  // ruedas
  const r = sh.wheelR, ww = 0.27;
  const wz = [-hl + 0.19 * L, hl - 0.2 * L], wx = hw - ww / 2 + 0.025, wxr = hw * hip - ww / 2 + 0.025;
  const wheels = [[-wx, r, wz[0]], [wx, r, wz[0]], [-wxr, r, wz[1]], [wxr, r, wz[1]]];
  if (!separateWheels) {
    const wg = wheelGeometry(r, ww);
    for (const [x, y, z] of wheels) {
      const m = new THREE.Matrix4().setPosition(x, y, z);
      const g = wg.clone(); g.applyMatrix4(m);
      for (const gr of wg.groups) {
        const part = new THREE.BufferGeometry();
        for (const k of ['position', 'normal', 'uv']) {
          const at = g.attributes[k];
          part.setAttribute(k, new THREE.BufferAttribute(at.array.slice(gr.start * at.itemSize, (gr.start + gr.count) * at.itemSize), at.itemSize));
        }
        b.add(part, gr.materialIndex);
      }
    }
  }
  // aletas y pasos de rueda
  for (const [x, , z] of wheels) {
    const sx = Math.sign(x);
    b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(sh.aero ? 0.185 : 0.2, r + 0.05, r + (sh.aero ? 0.4 : 0.2)).translate(x - sx * 0.09, r, z), M.paint);
    b.add(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.3, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2)
      .translate(x - sx * 0.022, r - 0.03, z), M.black);
  }

  // zaga
  const zr = hl + 0.012, fy = cl + 0.16, fw = 0.86 * hw * hip;
  b.box(fw * 1.9, 0.17, 0.14, 0, fy + 0.03, hl - 0.05, M.black);
  if (sh.lights === 'bar') {
    b.box(fw * 1.82, 0.05, 0.03, 0, tail - 0.15, zr, M.tail);
    for (const s of [-1, 1]) b.box(0.2, 0.1, 0.03, s * (fw - 0.14), tail - 0.17, zr, M.tail);
  } else if (sh.lights === 'triple') {
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.box(0.08, 0.2, 0.03, s * (fw - 0.1 - k * 0.13), tail - 0.2, zr, M.tail);
  } else if (sh.lights === 'tall') {
    for (const s of [-1, 1]) b.box(0.1, 0.55, 0.03, s * (fw - 0.02), belt + 0.1, zr, M.tail);
  } else {
    for (const s of [-1, 1]) b.box(0.44, 0.12, 0.03, s * (fw - 0.26), tail - 0.18, zr, M.tail);
  }
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, fy + 0.24, zr + 0.004), M.plate);
  const ex = { 1: [-0.5 * hw], 2: [-0.52 * hw, 0.52 * hw], 3: [-0.11, 0, 0.11], 4: [-0.6 * hw, -0.45 * hw, 0.45 * hw, 0.6 * hw] }[sh.exhaust] || [];
  for (const x of ex) {
    b.add(new THREE.CylinderGeometry(0.052, 0.052, 0.14, 12).rotateX(Math.PI / 2).translate(x, fy + 0.03, hl + 0.03), M.chrome);
    b.add(new THREE.CircleGeometry(0.04, 12).translate(x, fy + 0.03, hl + 0.101), M.black);
  }
  if (sh.spoiler === 1) b.box(fw * 1.9, 0.035, 0.22, 0, deck + 0.05, hl - 0.16, M.paint, -0.25);
  if (sh.spoiler === 2) {
    b.box(W * 0.98, 0.035, 0.3, 0, deck + 0.27, hl - 0.2, M.paint, -0.1);
    for (const s of [-1, 1]) { b.box(0.035, 0.26, 0.14, s * hw * 0.52, deck + 0.13, hl - 0.2, M.black); b.box(0.03, 0.12, 0.34, s * W * 0.49, deck + 0.3, hl - 0.2, M.black); }
  }
  // frontal y retrovisores
  for (const s of [-1, 1]) {
    b.box(0.34, 0.07, 0.12, s * 0.56 * hw, nose - 0.01, -hl + 0.09, M.head);
    b.box(0.15, 0.085, 0.07, s * (hw * 0.9 + 0.02), belt + 0.03, sh.cabF * hl + 0.5, M.black);
  }
  b.box(fw * 1.5, 0.12, 0.06, 0, cl + 0.24, -hl + 0.02, M.black);

  // ───── aerodinámica y detalles de los deportivos ─────
  const zF = sh.cabF * hl, zR = sh.cabR * hl, zr0 = sh.roofF0 * hl, zr1 = sh.roofF1 * hl, rearW = W * hip;
  if (A.splitter) {
    b.box(W * (A.splitter > 1 ? 1.04 : 0.96), 0.025, 0.36, 0, cl - 0.005, -hl + 0.12, M.black);
    if (A.splitter > 1) for (const s of [-1, 1]) {
      b.box(0.2, 0.018, 0.2, s * hw * 0.93, cl + 0.2, -hl + 0.27, M.black, 0.32);
      b.box(0.16, 0.018, 0.17, s * hw * 0.95, cl + 0.31, -hl + 0.3, M.black, 0.32);
      b.box(0.02, 0.1, 0.36, s * W * 0.515, cl + 0.03, -hl + 0.12, M.accent);
    }
  }
  if (A.skirts) for (const s of [-1, 1]) {
    b.box(0.07, 0.07, L * 0.44, s * (hw * lerp(1, waist, 0.6) + 0.005), cl + 0.02, 0.02 * L, M.black);
    b.box(0.022, 0.03, L * 0.4, s * (hw * lerp(1, waist, 0.6) + 0.042), cl + 0.07, 0.02 * L, M.accent);
  }
  if (A.diffuser) {
    b.box(fw * 1.75, 0.03, 0.44, 0, cl + 0.075, hl - 0.1, M.black, -0.22);
    for (let k = 0; k < A.diffuser; k++) b.box(0.02, 0.15, 0.4, lerp(-fw * 0.8, fw * 0.8, k / (A.diffuser - 1)), cl + 0.1, hl - 0.06, M.black, -0.22);
    b.box(fw * 1.84, 0.02, 0.03, 0, cl + 0.19, hl + 0.012, M.accent);
  }
  if (A.intakes) for (const s of [-1, 1]) {
    const z = 0.34 * hl, x = hw * lerp(waist, hip, 0.42);
    b.box(0.07, 0.2, 0.44, s * (x - 0.03), cl + 0.42, z, M.black);
    b.box(0.02, 0.025, 0.46, s * (x + 0.003), cl + 0.535, z, M.accent);
  }
  if (A.vents) for (const s of [-1, 1]) {
    const z = lerp(-hl, zF, 0.62), x = s * hw * 0.42, sl = Math.atan2(bodyY(z + 0.1, x) - bodyY(z - 0.1, x), 0.2);
    for (let k = 0; k < 3; k++) b.box(0.26, 0.012, 0.05, x, bodyY(z + k * 0.09, x) + 0.006, z + k * 0.09, M.black, -sl);
  }
  const bump = (z0, len, w, base, top, front) => {      // toma de aire sobre el capó o el techo
    const st = [[z0, w * 0.82, base, top - 0.02], [z0 + len * 0.3, w, base, top], [z0 + len, w * 0.55, base, base + 0.02]].map(([z, ww2, y0, y1]) => ({ z, w: ww2, y0, y1 }));
    const g = loft(st, 12, 0.6, 0.78, (k) => (k < 0 ? 1 : 0));
    b.add(g[0], front); if (g[1]) b.add(g[1], M.black);
  };
  if (A.shaker) { const z = lerp(-hl, zF, 0.5); bump(z, 0.72, 0.24, bodyY(z + 0.2, 0) - 0.06, bodyY(z + 0.2, 0) + 0.13, M.black); }
  if (A.scoop) bump(lerp(zr0, zr1, 0.25), (zR - zr0) * 0.8, 0.15, H - 0.06, H + 0.085, M.black);
  if (A.louvers === 1) for (let k = 0; k < 5; k++) {
    const z = lerp(zr1 + 0.05, zR - 0.05, k / 4);
    b.box(sh.roofW * W * 0.72, 0.014, 0.12, 0, cabY(z, 0) + 0.02, z, M.black, 0.18);
  }
  if (A.louvers === 2) for (let k = 0; k < 5; k++) {
    const z = lerp(zR + 0.1, hl * 0.86, k / 4);
    b.box(rearW * 0.4, 0.02, 0.07, 0, bodyY(z, 0) + 0.014, z, M.black, -0.35);
  }
  // franjas de competición
  const stripes = { twin: [[-0.2, -0.05], [0.05, 0.2]], wide: [[-0.34, -0.06], [0.06, 0.34]], offset: [[0.22, 0.44], [0.48, 0.53]], center: [[-0.13, 0.13], [-0.2, -0.165], [0.165, 0.2]] }[A.stripes] || [];
  for (const [x0, x1] of stripes) {
    b.ribbon(x0, x1, -hl * 0.985, zF - 0.02, bodyY, M.accent);
    if (!sh.roofBlack) b.ribbon(x0, x1, zr0 + 0.02, zr1 - 0.02, cabY, M.accent);
    if (!(A.louvers === 2)) b.ribbon(x0, x1, zR + 0.03, hl * 0.975, bodyY, M.accent);
  }
  if (A.glow) {
    b.box(fw * 1.5, 0.022, 0.03, 0, nose - 0.02, -hl + 0.035, M.head);
    for (const s of [-1, 1]) b.box(0.016, 0.026, L * 0.56, s * (hw * lerp(1, waist, 0.7) + 0.004), belt - 0.2, 0.03 * L, M.accent);
    b.ribbon(-0.016, 0.016, -hl * 0.97, zF - 0.02, bodyY, M.accent);
  }
  // alerones
  const wingY = Math.max(deck + 0.4, H + 0.04);
  if (A.duck) {
    b.box(rearW * 0.88, 0.03, 0.24, 0, tail + 0.04, hl - 0.1, M.paint, -0.42);
    if (A.duck > 1) b.box(rearW * 0.9, 0.028, 0.14, 0, tail + 0.115, hl - 0.005, M.black, -0.6);
  }
  if (A.wing === 1) {
    const ww2 = rearW * 1.02, zw = hl - 0.1;
    b.box(ww2, 0.032, 0.34, 0, wingY, zw, M.black, -0.13);
    b.box(ww2, 0.022, 0.13, 0, wingY + 0.075, zw + 0.17, M.black, -0.45);
    b.box(ww2, 0.02, 0.016, 0, wingY + 0.035, zw + 0.175, M.accent);
    for (const s of [-1, 1]) {
      b.plate([[zw - 0.24, wingY + 0.1], [zw + 0.26, wingY + 0.16], [zw + 0.26, wingY - 0.14], [zw - 0.1, wingY - 0.14]], 0.022, s * ww2 / 2, M.accent);
      b.plate([[zw - 0.36, deck - 0.03], [zw - 0.2, wingY - 0.01], [zw - 0.05, wingY - 0.01], [zw - 0.22, deck - 0.03]], 0.03, s * rearW * 0.3, M.black);
    }
  }
  if (A.wing === 2) {
    b.box(rearW * 0.94, 0.026, 0.26, 0, tail + 0.14, hl - 0.1, M.black, -0.2);
    b.box(rearW * 0.94, 0.012, 0.02, 0, tail + 0.165, hl + 0.025, M.accent);
    for (const s of [-1, 1]) b.box(0.05, 0.14, 0.1, s * rearW * 0.27, tail + 0.06, hl - 0.14, M.black);
  }
  if (A.fin) {       // aleta dorsal
    const zE = hl - 0.3, base = (z) => (z < zR ? cabY(z, 0) : bodyY(z, 0)) - 0.02, zA = zr1 + 0.05;
    const top = A.wing === 1 ? Math.max(base(zA) + 0.02, base(zE) + 0.25) : base(zE) + 0.24;
    b.plate([[zA, base(zA)], [zE - 0.1, top], [zE + 0.06, top - 0.02], [zE + 0.1, base(zE + 0.1)]], 0.022, 0, sh.roofBlack ? M.black : M.paint);
  }

  return { geo: b.build(), wheels, wheelR: r, wheelW: ww, rearScale: A.diffuser ? 1.18 : 1, dims: { L, W: Math.max(W, W * hip), H }, exhaust: ex.map((x) => [x, fy + 0.03, hl + 0.12]) };
}

function buildTruck(sh) {
  const { L, W, H } = sh, hw = W / 2, hl = L / 2, b = new Builder();
  const cabL = 2.3, cz = -hl + cabL / 2;
  const st = [[-1, 0.93, 0.62, 2.7], [-0.9, 1, 0.5, 2.95], [0.9, 1, 0.5, 3.0], [1, 0.97, 0.55, 2.95]]
    .map(([f, w, y0, y1]) => ({ z: cz + f * cabL / 2, w: w * hw * 0.98, y0, y1 }));
  b.add(loft(st, 16, 0.22, 0.96)[0], M.paint);
  b.box(W * 0.86, 0.85, 0.05, 0, 2.25, -hl - 0.005, M.glass);
  b.box(W, 2.6, L - cabL - 0.25, 0, H - 1.3, hl - (L - cabL - 0.25) / 2, M.chrome);   // caja: en camiones este hueco es la pintura de la caja
  b.add(new THREE.PlaneGeometry(W - 0.06, 2.56).translate(0, H - 1.3, hl + 0.012), M.doors);
  b.box(W * 0.9, 0.3, L - 1, 0, 0.75, 0.3, M.black);
  b.box(W * 0.96, 0.12, 0.1, 0, 0.56, hl - 0.06, M.black);
  for (const s of [-1, 1]) {
    b.box(0.3, 0.12, 0.04, s * (hw - 0.3), 0.76, hl + 0.01, M.tail);
    b.box(0.5, 0.6, 0.03, s * (hw - 0.3), 0.6, hl - 0.75, M.black);
    b.box(0.36, 0.14, 0.1, s * (hw - 0.4), 0.9, -hl - 0.01, M.head);
    b.box(0.1, 0.34, 0.2, s * (hw + 0.12), 2.3, -hl + 0.5, M.black);
  }
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.76, hl + 0.014), M.plate);
  const r = 0.5, ww = 0.32, wg = wheelGeometry(r, ww), wheels = [];
  for (const z of [-hl + 1.35, hl - 1.5, hl - 2.75]) for (const s of [-1, 1]) wheels.push([s * (hw - ww / 2 - 0.02), r, z]);
  for (const [x, y, z] of wheels) {
    const g = wg.clone().translate(x, y, z);
    for (const gr of wg.groups) {
      const part = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'uv']) {
        const at = g.attributes[k];
        part.setAttribute(k, new THREE.BufferAttribute(at.array.slice(gr.start * at.itemSize, (gr.start + gr.count) * at.itemSize), at.itemSize));
      }
      b.add(part, gr.materialIndex);
    }
  }
  return { geo: b.build(), wheels, wheelR: r, wheelW: ww, dims: { L, W, H }, exhaust: [] };
}

// Materiales compartidos
export function makeShared() {
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a0e12, roughness: 0.08, metalness: 0.9, envMapIntensity: 1.3 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.6, metalness: 0.2 });
  const tire = new THREE.MeshStandardMaterial({ color: 0x101011, roughness: 0.9 });
  const rim = new THREE.MeshStandardMaterial({ map: TX.rimTexture(), roughness: 0.35, metalness: 0.7 });
  const rimPlayer = rim.clone();
  const tail = new THREE.MeshStandardMaterial({ color: 0x4a0404, emissive: 0xff0800, emissiveIntensity: 0.8, roughness: 0.3 });
  const tailPlayer = tail.clone();
  const head = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 1.2 });
  const plate = new THREE.MeshStandardMaterial({ map: TX.plateTexture(), roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.18, metalness: 1 });
  const cargo = new THREE.MeshStandardMaterial({ color: 0xe4e6e8, roughness: 0.7, metalness: 0.1 });
  const doors = new THREE.MeshStandardMaterial({ map: TX.doorsTexture(), roughness: 0.7 });
  const shadow = new THREE.MeshBasicMaterial({ map: TX.shadowTexture(), transparent: true, depthWrite: false, opacity: 0.8,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false, fog: false });
  return { glass, black, tire, rim, rimPlayer, tail, tailPlayer, head, plate, chrome, cargo, doors, shadow };
}

export function materialSet(S, paint, opts = {}) {
  const a = [];
  a[M.paint] = paint; a[M.glass] = S.glass; a[M.black] = S.black; a[M.tire] = S.tire; a[M.rim] = opts.player ? S.rimPlayer : S.rim;
  a[M.accent] = opts.accent || paint;
  a[M.tail] = opts.player ? S.tailPlayer : S.tail; a[M.head] = S.head; a[M.plate] = S.plate;
  a[M.chrome] = opts.truck ? S.cargo : S.chrome; a[M.doors] = S.doors;
  return a;
}

export function playerPaint(color) {
  return new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.25 });
}
export function accentPaint(color, glow) {
  return new THREE.MeshPhysicalMaterial({ color, metalness: 0.3, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.1,
    emissive: color, emissiveIntensity: glow ? 1.6 : 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
}
export function trafficPaint(color) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.34, envMapIntensity: 1.0 });
}

export function shadowMesh(S, dims) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(dims.W * 1.75, dims.L * 1.42).rotateX(-Math.PI / 2), S.shadow);
  m.renderOrder = 1;
  return m;
}

export { clamp };
