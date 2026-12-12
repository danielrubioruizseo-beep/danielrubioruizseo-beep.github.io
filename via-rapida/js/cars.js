// Vehículos generados por código: turismos y deportivos (carrocería por secciones,
// habitáculo acristalado, puertas, faros, llantas…), motos con piloto, monoplaza y coche volador.
// Contrato de buildCar: { geo, kind, wheels, frontWheels, wheelR, wheelW, wheelStyle, rearScale,
//   dims: { L, W, H }, exhaust: [[x, y, z]…], flame, hover, glow: [[x, y, z, tamaño]…] }
import * as THREE from '../vendor/three.min.js';
import { lerp, clamp } from './util.js';
import * as TX from './textures.js';

// Índices de material dentro de la malla de un coche
export const M = { paint: 0, glass: 1, black: 2, tire: 3, rim: 4, tail: 5, head: 6, plate: 7, chrome: 8, doors: 9, accent: 10, roof: 11 };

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
  // Parche pegado al costado: z de z0 a z1, y de y0 a y1, x = sx · xf(z, y)
  side(sx, z0, z1, y0, y1, xf, mi, lift = 0.006) {
    const nz = Math.max(1, Math.ceil(Math.abs(z1 - z0) / 0.14)), ny = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.07)), pos = [], nor = [];
    const P = (i, j) => { const z = lerp(z0, z1, i / nz), y = lerp(y0, y1, j / ny); return [sx * (xf(z, y) + lift), y, z]; };
    for (let i = 0; i < nz; i++) for (let j = 0; j < ny; j++) {
      const a = P(i, j), c = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1);
      for (const v of (sx > 0 ? [a, d, c, a, e, d] : [a, c, d, a, d, e])) { pos.push(v[0], v[1], v[2]); nor.push(sx, 0, 0); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return this.add(g, mi);
  }
  // Cilindro (o tronco de cono) entre dos puntos
  limb(a, c, r0, r1, mi, seg = 8) {
    const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), len = d.length();
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
      .setPosition((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
    return this.add(new THREE.CylinderGeometry(r1, r0, len, seg), mi, m);
  }
  sph(r, x, y, z, mi, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z), mi); }
  // Añade una geometría con varios grupos de material (p. ej. una rueda) desplazada
  merge(geo, x, y, z) {
    const g = geo.clone().translate(x, y, z);
    for (const gr of geo.groups) {
      const part = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'uv']) {
        const at = g.attributes[k];
        part.setAttribute(k, new THREE.BufferAttribute(at.array.slice(gr.start * at.itemSize, (gr.start + gr.count) * at.itemSize), at.itemSize));
      }
      this.add(part, gr.materialIndex);
    }
    return this;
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

// Sección interpolada de una superficie por secciones en z
function stAt(st, z) {
  let k = 0; while (k < st.length - 2 && z > st[k + 1].z) k++;
  const t = clamp((z - st[k].z) / (st[k + 1].z - st[k].z), 0, 1), a = st[k], c = st[k + 1];
  return { w: lerp(a.w, c.w, t), y0: lerp(a.y0, c.y0, t), y1: lerp(a.y1, c.y1, t) };
}
// Semianchura del costado de una superficie por secciones en (z, y)
function flank(st, e, tw) {
  return (z, y) => {
    const s = stAt(st, z), t = clamp((y - s.y0) / (s.y1 - s.y0), 0.03, 0.97);
    const sn = spow(2 * t - 1, 1 / e), cs = Math.sqrt(Math.max(0, 1 - sn * sn));
    return s.w * Math.pow(cs, e) * lerp(1, tw, t);
  };
}
const sect = (rows, kz = 1, kw = 1) => rows.map(([z, w, y0, y1]) => ({ z: z * kz, w: w * kw, y0, y1 }));

// Sólido de revolución alrededor del eje X con las caras hacia fuera. pts = [[radio, x]…]
function lathe(pts, seg) {
  const g = new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x)), seg).toNonIndexed();
  const p = g.attributes.position.array; let vol = 0;
  for (let i = 0; i < p.length; i += 9) {
    vol += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  }
  if (vol < 0) {
    const n = g.attributes.normal.array, u = g.attributes.uv.array;
    for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; const m = n[i + 3 + k]; n[i + 3 + k] = n[i + 6 + k]; n[i + 6 + k] = m; }
    for (let i = 0; i < u.length; i += 6) for (let k = 0; k < 2; k++) { const t = u[i + 2 + k]; u[i + 2 + k] = u[i + 4 + k]; u[i + 4 + k] = t; }
  }
  g.computeVertexNormals();
  return g.rotateZ(-Math.PI / 2);
}

// Rueda. Sin estilo: versión ligera para el tráfico. 'car', 'bike' (perfil redondo) o 'f1' (ancha, con banda de color).
export function wheelGeometry(r, ww, style) {
  const b = new Builder();
  if (!style) {
    b.add(new THREE.CylinderGeometry(r, r, ww, 18, 1).rotateZ(Math.PI / 2), M.tire);
    for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(r * 0.72, 18).rotateY(s * Math.PI / 2).translate(s * (ww / 2 + 0.004), 0, 0), M.rim);
    return b.build();
  }
  const h = ww / 2, bike = style === 'bike', ri = r * (bike ? 0.76 : style === 'f1' ? 0.6 : 0.7);
  const pf = bike
    ? [[ri, -h * 0.7], [r * 0.9, -h], [r * 0.975, -h * 0.55], [r, 0], [r * 0.975, h * 0.55], [r * 0.9, h], [ri, h * 0.7]]
    : [[ri, -h + 0.02], [ri + 0.014, -h], [r - 0.04, -h], [r, -h + 0.04], [r, h - 0.04], [r - 0.04, h], [ri + 0.014, h], [ri, h - 0.02]];
  b.add(lathe(pf, 26), M.tire);
  const off = bike ? h * 0.7 - 0.004 : h - 0.018;
  for (const s of [-1, 1]) {
    b.add(new THREE.CircleGeometry(ri + 0.006, 26).rotateY(s * Math.PI / 2).translate(s * off, 0, 0), M.rim);
    if (style === 'f1') b.add(new THREE.RingGeometry(r * 0.8, r * 0.87, 26).rotateY(s * Math.PI / 2).translate(s * (h + 0.003), 0, 0), M.accent);
    if (bike) b.add(new THREE.RingGeometry(r * 0.3, r * 0.56, 20).rotateY(s * Math.PI / 2).translate(s * (off + 0.012), 0, 0), M.chrome);
  }
  return b.build();
}

// separateWheels = true: vehículo del jugador (ruedas aparte y todo el detalle); false: tráfico
export function buildCar(sh, separateWheels) {
  if (sh.kind === 'bike') return buildBike(sh);
  if (sh.kind === 'f1') return buildF1(sh);
  if (sh.kind === 'fly') return buildFlyer(sh);
  if (!sh.nose) return buildTruck(sh);
  const { L, W, H, clear: cl, nose, hood, belt, deck, tail } = sh, hi = !!separateWheels;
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
  const bodyY = surface(body, e, 0.93), sideX = flank(body, e, 0.93);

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
  const ce = sq ? 0.4 : 0.5, cg = loft(cab, NR, ce, 0.8, slot);
  const cabY = surface(cab, ce, 0.8), cabX = flank(cab, ce, 0.8);
  if (cg[0]) b.add(cg[0], sh.roofBlack ? M.black : M.roof);
  if (cg[1]) b.add(cg[1], M.glass);

  // ruedas
  const r = sh.wheelR, ww = 0.27;
  const wz = [-hl + 0.19 * L, hl - 0.2 * L], wx = hw - ww / 2 + 0.025, wxr = hw * hip - ww / 2 + 0.025;
  const wheels = [[-wx, r, wz[0]], [wx, r, wz[0]], [-wxr, r, wz[1]], [wxr, r, wz[1]]];
  if (!separateWheels) { const wg = wheelGeometry(r, ww); for (const [x, y, z] of wheels) b.merge(wg, x, y, z); }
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
    for (const s of [-1, 1]) b.box(0.1, sh.panel ? 0.55 : 0.34, 0.03, s * (fw - (sh.panel ? 0.02 : 0.1)), sh.panel ? belt + 0.1 : tail - 0.23, zr, M.tail);
  } else {
    for (const s of [-1, 1]) b.box(0.42, 0.12, 0.03, s * (fw - 0.3), tail - 0.19, zr, M.tail);
  }
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, fy + 0.24, zr + 0.004), M.plate);
  const ex = { 1: [-0.5 * hw], 2: [-0.52 * hw, 0.52 * hw], 3: [-0.11, 0, 0.11], 4: [-0.6 * hw, -0.45 * hw, 0.45 * hw, 0.6 * hw] }[sh.exhaust] || [];
  for (const x of ex) {
    b.add(new THREE.CylinderGeometry(0.052, 0.052, 0.14, 12).rotateX(Math.PI / 2).translate(x, fy + 0.03, hl + 0.03), M.chrome);
    b.add(new THREE.CircleGeometry(0.04, 12).translate(x, fy + 0.03, hl + 0.101), M.black);
  }
  for (const s of [-1, 1]) b.box(0.13, 0.03, 0.02, s * fw * 0.78, fy - 0.01, hl + 0.024, M.tail);      // catadióptricos
  b.ribbon(-0.17, 0.17, sh.roofF1 * hl + (sq ? 0.1 : 0.03), sh.roofF1 * hl + (sq ? 0.13 : 0.06), cabY, M.tail, 0.01);   // tercera luz de freno
  if (hi) b.box(0.13, 0.03, 0.012, 0, tail - 0.06, zr, M.chrome);
  if (sh.spoiler === 1) b.box(fw * 1.9, 0.035, 0.22, 0, deck + 0.05, hl - 0.16, M.paint, -0.25);
  if (sh.spoiler === 2) {
    b.box(W * 0.98, 0.035, 0.3, 0, deck + 0.27, hl - 0.2, M.paint, -0.1);
    for (const s of [-1, 1]) { b.box(0.035, 0.26, 0.14, s * hw * 0.52, deck + 0.13, hl - 0.2, M.black); b.box(0.03, 0.12, 0.34, s * W * 0.49, deck + 0.3, hl - 0.2, M.black); }
  }
  // frontal y retrovisores
  const zM = sh.cabF * hl + 0.46, hd = sh.headl;
  for (const s of [-1, 1]) {
    if (hd === 'round') {
      const lx = s * 0.66 * noseW * hw, ly = nose - 0.17;
      b.add(new THREE.CylinderGeometry(0.105, 0.105, 0.1, 16).rotateX(Math.PI / 2).translate(lx, ly, -hl + 0.03), M.chrome);
      b.add(new THREE.CircleGeometry(0.088, 16).rotateY(Math.PI).translate(lx, ly, -hl - 0.022), M.head);
    } else if (hd === 'quad') {
      for (const k of [0, 1]) b.box(0.15, 0.075, 0.1, s * (0.66 - k * 0.24) * hw, nose - 0.03, -hl + 0.085, M.head);
    } else if (hd === 'slim') {
      b.box(0.4, 0.035, 0.12, s * 0.56 * hw, nose, -hl + 0.09, M.head);
      b.box(0.1, 0.06, 0.1, s * 0.4 * hw, nose - 0.07, -hl + 0.06, M.head);
    } else b.box(0.34, 0.07, 0.12, s * 0.56 * hw, nose - 0.01, -hl + 0.09, M.head);
    // retrovisor: pie, carcasa pintada y espejo
    const mx = cabX(zM, belt + 0.03);
    b.box(0.13, 0.03, 0.06, s * (mx + 0.05), belt + 0.03, zM, M.black);
    b.box(0.17, 0.1, 0.085, s * (mx + 0.17), belt + 0.07, zM, hi ? M.paint : M.black);
    if (hi) b.add(new THREE.PlaneGeometry(0.14, 0.075).translate(s * (mx + 0.17), belt + 0.07, zM + 0.044), M.chrome);
  }
  b.box(fw * 1.5, 0.12, 0.06, 0, cl + 0.24, -hl + 0.02, M.black);
  if (sh.grille) {      // calandra
    const gw = noseW * hw * (sh.grille > 1 ? 1.25 : 0.9), gh = sh.grille > 1 ? 0.2 : 0.09, gy = nose - 0.1 - gh / 2;
    b.box(gw, gh, 0.05, 0, gy, -hl - 0.004, M.black);
    if (hi) { b.box(gw + 0.03, 0.016, 0.055, 0, gy + gh / 2, -hl - 0.006, M.chrome); b.box(gw * 0.9, 0.014, 0.058, 0, gy, -hl - 0.006, M.chrome); }
  }
  if (hi) {
    b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, cl + 0.25, -hl - 0.013), M.plate);
    for (const s of [-1, 1]) b.box(0.1, 0.04, 0.03, s * fw * 0.82, cl + 0.24, -hl + 0.02, M.head);      // antiniebla
    // puertas: juntas, manillas y estribo
    const zA = wz[0] + r + 0.2, zB = wz[1] - r - 0.16, yb = cl + 0.12, yt = belt - 0.04, four = sh.doors === 4;
    const seams = four ? [zA, (zA + zB) / 2 + 0.05, zB] : [zA, Math.min(zB, zA + 1.22)];
    for (const s of [-1, 1]) {
      for (const z of seams) b.side(s, z - 0.008, z + 0.008, yb, yt, sideX, M.black, 0.004);
      for (let k = 1; k < seams.length; k++) b.side(s, seams[k] - 0.2, seams[k] - 0.06, belt - 0.15, belt - 0.12, sideX, sh.aero ? M.black : M.chrome, 0.014);
      if (!A.skirts) b.side(s, wz[0] + r + 0.08, wz[1] - r - 0.06, cl + 0.015, cl + 0.1, sideX, M.black, 0.008);
      if (four) { const zp = seams[1] - 0.02; b.side(s, zp - 0.04, zp + 0.04, belt + 0.02, H - 0.1, cabX, M.black, 0.005); }
      // juntas del capó y limpiaparabrisas
      b.ribbon(s * 0.64 * hw - 0.006, s * 0.64 * hw + 0.006, -hl * 0.88, sh.cabF * hl - 0.05, bodyY, M.black, 0.004);
      b.box(0.5, 0.016, 0.022, s * 0.24 * hw + 0.08, hood + 0.035, sh.cabF * hl + 0.03, M.black);
    }
    if (!sq) b.ribbon(-fw * 0.9, fw * 0.9, sh.cabR * hl + 0.05, sh.cabR * hl + 0.062, bodyY, M.black, 0.004);
    if (sh.sunroof) b.ribbon(-rw * hw * 0.62, rw * hw * 0.62, sh.roofF0 * hl + 0.16, lerp(sh.roofF0, sh.roofF1, 0.62) * hl, cabY, M.glass, 0.007);
  }
  if (sh.rails) for (const s of [-1, 1]) {      // barras de techo
    b.box(0.035, 0.03, (sh.roofF1 - sh.roofF0) * hl * 0.86, s * rw * hw * 0.84, H + 0.035, (sh.roofF0 + sh.roofF1) / 2 * hl, M.black);
    for (const k of [-1, 1]) b.box(0.035, 0.05, 0.06, s * rw * hw * 0.84, H + 0.005, ((sh.roofF0 + sh.roofF1) / 2 + k * (sh.roofF1 - sh.roofF0) * 0.38) * hl, M.black);
  }
  if (A.roofSpoiler) {
    b.box(rw * W * 0.78, 0.03, 0.24, 0, H - 0.07, sh.cabR * hl - 0.03, M.black, -0.14);
    b.box(rw * W * 0.78, 0.012, 0.02, 0, H - 0.082, sh.cabR * hl + 0.09, M.accent);
  }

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

  return { geo: b.build(), kind: 'car', wheels, frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: A.diffuser ? 1.18 : 1,
    dims: { L, W: Math.max(W, W * hip), H }, exhaust: ex.map((x) => [x, fy + 0.03, hl + 0.12]), flame: 1, hover: 0, glow: [] };
}

// ───────── Moto con piloto. style: 'naked' (erguido) o 'sport' (carenada, piloto acoplado) ─────────
function buildBike(sh) {
  const b = new Builder(), sport = sh.style === 'sport', r = sh.wheelR || 0.31, zf = -0.72, zr = 0.7, ww = 0.115;
  // motor, chasis y basculante
  b.box(0.3, 0.3, 0.46, 0, 0.44, -0.06, M.black);
  b.box(0.24, 0.16, 0.2, 0, 0.64, -0.14, M.chrome, -0.3);
  b.box(0.26, 0.26, 0.05, 0, 0.5, -0.36, M.black, -0.2);
  for (const s of [-1, 1]) {
    b.limb([s * 0.13, 0.9, -0.44], [s * 0.14, 0.44, 0.26], 0.035, 0.035, sport ? M.chrome : M.accent, 6);
    b.limb([s * 0.11, 0.42, 0.24], [s * 0.1, r, zr], 0.035, 0.028, M.chrome, 6);
    b.limb([s * 0.095, r, zf], [s * 0.1, 0.97, -0.47], 0.026, 0.03, M.chrome, 8);          // horquilla
    b.limb([s * 0.1, 0.78, 0.34], [s * 0.07, 0.86, 0.9], 0.02, 0.02, M.black, 5);           // subchasis
    b.box(0.05, 0.03, 0.09, s * 0.2, 0.36, 0.3, M.chrome);                                  // estriberas
  }
  b.box(0.3, 0.05, 0.08, 0, 0.97, -0.47, M.black);
  // guardabarros delantero y colín
  for (const a of [-0.5, 0.1, 0.7]) b.box(0.14, 0.02, 0.22, 0, r + Math.cos(a) * (r + 0.035), zf + Math.sin(a) * (r + 0.035), M.paint, a);
  const tank = sect([[-0.46, 0.1, 0.74, 0.92], [-0.3, 0.16, 0.72, 1.01], [-0.05, 0.17, 0.72, 1.0], [0.14, 0.13, 0.74, 0.88]]);
  b.add(loft(tank, 14, 0.6, 0.8)[0], M.paint);
  b.ribbon(-0.035, 0.035, -0.42, 0.1, surface(tank, 0.6, 0.8), M.accent, 0.006);
  b.add(loft(sect([[0.1, 0.14, 0.74, 0.86], [0.36, 0.15, 0.76, 0.86], [0.56, 0.11, 0.78, 0.88]]), 12, 0.5, 0.85)[0], M.black);
  const tailS = sect([[0.5, 0.12, 0.76, 0.88], [0.8, 0.1, 0.8, 0.95], [1.02, 0.045, 0.88, 0.97]]);
  b.add(loft(tailS, 12, 0.6, 0.8)[0], M.paint);
  b.box(0.11, 0.035, 0.02, 0, 0.925, 1.03, M.tail);
  b.limb([0, 0.86, 0.95], [0, 0.66, 1.06], 0.02, 0.02, M.black, 5);
  b.add(new THREE.PlaneGeometry(0.2, 0.13).translate(0, 0.66, 1.075), M.plate);
  b.box(0.2, 0.13, 0.012, 0, 0.66, 1.068, M.black);
  // manillar y retrovisores
  const hbY = sport ? 0.95 : 1.06, hbW = sport ? 0.27 : 0.33, hbZ = sport ? -0.5 : -0.42;
  if (!sport) b.box(0.66, 0.03, 0.03, 0, hbY, hbZ, M.black);
  for (const s of [-1, 1]) {
    if (sport) b.limb([s * 0.09, 0.96, -0.47], [s * hbW, hbY - 0.02, hbZ + 0.06], 0.016, 0.016, M.black, 5);
    b.limb([s * (hbW - 0.06), hbY, hbZ], [s * (hbW + 0.03), hbY + 0.2, hbZ - 0.04], 0.008, 0.008, M.black, 4);
    b.box(0.11, 0.06, 0.02, s * (hbW + 0.05), hbY + 0.22, hbZ - 0.04, M.black);
  }
  // escape
  const exE = sport ? [0.17, 0.62, 0.86] : [0.19, 0.5, 0.92];
  b.limb([0.12, 0.3, -0.2], [0.16, 0.32, 0.3], 0.028, 0.03, M.chrome, 6);
  b.limb([0.16, 0.32, 0.3], exE, 0.05, 0.062, M.chrome, 10);
  b.limb(exE, [exE[0], exE[1] + 0.006, exE[2] + 0.01], 0.045, 0.045, M.black, 10);
  if (sport) {      // carenado integral, cúpula y faros
    const fair = sect([[-1.0, 0.05, 0.64, 0.8], [-0.84, 0.17, 0.52, 0.98], [-0.58, 0.215, 0.36, 1.03], [-0.2, 0.215, 0.22, 0.8], [0.2, 0.18, 0.2, 0.62], [0.42, 0.1, 0.24, 0.46]]);
    b.add(loft(fair, 16, 0.55, 0.78)[0], M.paint);
    const fx = flank(fair, 0.55, 0.78);
    for (const s of [-1, 1]) {
      b.side(s, -0.62, 0.2, 0.36, 0.44, fx, M.accent, 0.006);
      b.box(0.1, 0.045, 0.06, s * 0.075, 0.8, -0.965, M.head, 0.5);
      b.side(s, -0.3, -0.05, 0.5, 0.62, fx, M.black, 0.006);
    }
    b.add(loft(sect([[-0.88, 0.1, 0.93, 0.99], [-0.7, 0.15, 0.98, 1.15], [-0.56, 0.14, 1.02, 1.2]]), 12, 0.6, 0.7)[0], M.glass);
    b.box(0.3, 0.05, 0.5, 0, 0.2, 0.0, M.black);
  } else {          // faro redondo, radiador a la vista e instrumentos
    b.add(new THREE.CylinderGeometry(0.1, 0.085, 0.13, 16).rotateX(Math.PI / 2).translate(0, 0.9, -0.62), M.black);
    b.add(new THREE.CircleGeometry(0.088, 16).rotateY(Math.PI).translate(0, 0.9, -0.687), M.head);
    b.box(0.16, 0.07, 0.05, 0, 1.03, -0.56, M.black, -0.5);
    for (const s of [-1, 1]) b.box(0.03, 0.14, 0.3, s * 0.165, 0.8, -0.36, M.accent, -0.2);
  }
  // piloto
  const k = sport ? 1 : 0, sy = lerp(1.4, 1.2, k), sz = lerp(0.0, -0.3, k), hy = sy + lerp(0.2, 0.1, k), hz = sz - lerp(0.05, 0.2, k);
  const torso = (a, c, r0, r1, kx, mi) => {      // tronco: cilindro achatado entre cadera y hombros
    const d = new THREE.Vector3(0, c[1] - a[1], c[2] - a[2]), len = d.length();
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).setPosition(0, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
    b.add(new THREE.CylinderGeometry(r1, r0, len, 12).scale(kx, 1, 1), mi, m);
  };
  torso([0, 0.86, 0.36], [0, sy + 0.02, sz], 0.125, 0.135, 1.5, M.black);
  torso([0, 0.98, 0.385], [0, sy - 0.03, sz + 0.075], 0.07, 0.085, 1.5, M.accent);       // espaldera
  b.sph(0.15, 0, 0.9, 0.37, M.black, 1.3, 0.8, 1);
  b.limb([0, sy, sz], [0, hy - 0.08, hz + 0.02], 0.06, 0.06, M.black, 8);
  b.sph(0.14, 0, hy, hz, M.roof, 0.95, 1, 1.12);
  b.add(new THREE.SphereGeometry(0.143, 14, 8, Math.PI * 1.5 - 0.95, 1.9, 1.05, 0.62).scale(0.95, 1, 1.12).translate(0, hy, hz), M.glass);
  b.box(0.05, 0.1, 0.16, 0, hy + 0.06, hz + 0.02, M.accent);
  for (const s of [-1, 1]) {
    const sh0 = [s * 0.21, sy - 0.03, sz], el = [s * (hbW + 0.06), lerp(sy - 0.24, hbY + 0.12, 0.6), lerp(sz, hbZ, 0.5) + 0.06], hand = [s * hbW, hbY + 0.03, hbZ + 0.03];
    b.sph(0.085, sh0[0] - s * 0.015, sh0[1], sh0[2], M.black);
    b.limb(sh0, el, 0.068, 0.055, M.black, 8); b.limb(el, hand, 0.055, 0.042, M.black, 8);
    b.limb([lerp(sh0[0], el[0], 0.15) + s * 0.012, lerp(sh0[1], el[1], 0.15), lerp(sh0[2], el[2], 0.15)], [lerp(sh0[0], el[0], 0.6) + s * 0.012, lerp(sh0[1], el[1], 0.6), lerp(sh0[2], el[2], 0.6)], 0.064, 0.058, M.accent, 8);
    b.sph(0.05, hand[0], hand[1], hand[2], M.black);
    const hip = [s * 0.12, 0.92, 0.34], knee = [s * 0.23, 0.76, -0.12], foot = [s * 0.2, 0.4, 0.3];
    b.limb(hip, knee, 0.095, 0.075, M.black, 8); b.limb(knee, foot, 0.07, 0.055, M.black, 8);
    b.sph(0.078, knee[0], knee[1], knee[2], M.black); b.sph(0.05, knee[0] + s * 0.04, knee[1], knee[2] - 0.035, M.accent);
    b.box(0.09, 0.08, 0.24, foot[0], foot[1] - 0.02, foot[2] - 0.04, M.black);
  }
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: sport ? 1.6 : 1.45,
    dims: { L: 2.15, W: 0.8, H: hy + 0.15 }, exhaust: [[exE[0], exE[1], exE[2] + 0.05]], flame: 0.8, hover: 0, glow: [] };
}

// ───────── Monoplaza: ruedas al aire, alerones, pontones, halo y casco del piloto ─────────
function buildF1(sh) {
  const b = new Builder(), r = 0.36, ww = 0.3, zf = -1.62, zr = 1.82, xf = 0.83, xr = 0.79;
  const mono = sect([[-2.6, 0.06, 0.2, 0.28], [-2.15, 0.1, 0.2, 0.37], [-1.62, 0.16, 0.17, 0.5], [-0.9, 0.25, 0.1, 0.6], [-0.3, 0.3, 0.08, 0.63], [0.45, 0.3, 0.08, 0.66], [1.2, 0.22, 0.1, 0.5], [1.9, 0.12, 0.15, 0.36], [2.4, 0.06, 0.22, 0.31]]);
  b.add(loft(mono, 18, 0.62, 0.8)[0], M.paint);
  const my = surface(mono, 0.62, 0.8);
  b.ribbon(-0.035, 0.035, -2.55, -0.62, my, M.accent, 0.006);
  b.box(1.5, 0.03, 3.3, 0, 0.065, 0.35, M.black);                       // fondo plano
  for (const s of [-1, 1]) b.box(0.03, 0.05, 2.6, s * 0.74, 0.1, 0.4, M.accent);
  // habitáculo, casco, halo y toma de aire
  b.box(0.36, 0.05, 0.62, 0, 0.615, -0.2, M.black);
  b.sph(0.125, 0, 0.72, -0.08, M.accent, 1, 1, 1.1);
  b.add(new THREE.SphereGeometry(0.128, 12, 8, Math.PI * 1.5 - 0.9, 1.8, 1.1, 0.55).scale(1, 1, 1.1).translate(0, 0.72, -0.08), M.glass);
  b.add(new THREE.TorusGeometry(0.27, 0.03, 6, 18, Math.PI).rotateX(-Math.PI / 2 - 0.12).scale(1, 1, 1.6).translate(0, 0.8, 0.08), M.black);
  b.limb([0, 0.6, -0.56], [0, 0.755, -0.36], 0.022, 0.026, M.black, 6);
  const air = sect([[0.08, 0.1, 0.62, 0.96], [0.5, 0.12, 0.6, 0.95], [1.3, 0.07, 0.46, 0.72], [2.0, 0.03, 0.34, 0.46]]);
  const ag = loft(air, 12, 0.7, 0.8, (k) => (k < 0 ? 1 : 0));
  b.add(ag[0], M.roof); if (ag[1]) b.add(ag[1], M.black);
  b.plate([[0.7, 0.86], [1.95, 0.9], [2.1, 0.86], [2.1, 0.44], [1.0, 0.6]], 0.018, 0, M.roof);      // aleta de tiburón
  // pontones
  for (const s of [-1, 1]) {
    const pod = loft(sect([[-0.55, 0.19, 0.14, 0.52], [0.1, 0.24, 0.1, 0.52], [0.9, 0.22, 0.1, 0.42], [1.55, 0.13, 0.1, 0.3], [1.95, 0.05, 0.12, 0.22]]), 12, 0.5, 0.85, (k) => (k < 0 ? 1 : 0));
    b.add(pod[0].translate(s * 0.5, 0, 0), M.paint); if (pod[1]) b.add(pod[1].translate(s * 0.5, 0, 0), M.black);
    b.box(0.02, 0.2, 0.5, s * 0.745, 0.33, -0.2, M.accent);
    b.limb([s * 0.28, 0.6, -0.62], [s * 0.42, 0.64, -0.6], 0.012, 0.012, M.black, 4);
    b.box(0.13, 0.06, 0.04, s * 0.47, 0.65, -0.6, M.paint);
    // suspensión
    for (const [z, x, y] of [[zf, xf, 0.5], [zr, xr, 0.42]]) {
      b.limb([s * 0.15, y - 0.06, z - 0.22], [s * (x - 0.14), 0.44, z], 0.014, 0.014, M.black, 4);
      b.limb([s * 0.15, y - 0.06, z + 0.2], [s * (x - 0.14), 0.44, z], 0.014, 0.014, M.black, 4);
      b.limb([s * 0.15, 0.2, z - 0.2], [s * (x - 0.14), 0.26, z], 0.014, 0.014, M.black, 4);
      b.limb([s * 0.15, 0.2, z + 0.22], [s * (x - 0.14), 0.26, z], 0.014, 0.014, M.black, 4);
      b.limb([s * 0.14, y - 0.02, z + 0.04], [s * (x - 0.14), 0.28, z + 0.02], 0.012, 0.012, M.chrome, 4);
    }
    // alerón delantero: aletas y deriva
    b.box(0.72, 0.02, 0.2, s * 0.56, 0.2, -2.42, M.paint, 0.3);
    b.box(0.7, 0.018, 0.14, s * 0.57, 0.27, -2.3, M.accent, 0.5);
    b.plate([[-2.78, 0.07], [-2.2, 0.07], [-2.2, 0.36], [-2.62, 0.3]], 0.02, s * 0.94, M.accent);
    b.limb([s * 0.07, 0.24, -2.42], [s * 0.1, 0.12, -2.5], 0.016, 0.016, M.black, 4);
    // alerón trasero: derivas
    b.plate([[2.1, 0.32], [2.72, 0.32], [2.72, 1.04], [2.22, 1.04]], 0.02, s * 0.5, M.paint);
    b.box(0.022, 0.1, 0.5, s * 0.5, 0.99, 2.47, M.accent);
    b.box(0.03, 0.1, 0.02, s * 0.5, 0.6, 2.722, M.tail);
    b.limb([s * 0.05, 0.5, 2.0], [s * 0.05, 0.9, 2.42], 0.014, 0.014, M.black, 4);
  }
  b.box(1.9, 0.024, 0.46, 0, 0.11, -2.5, M.black);
  b.box(0.98, 0.03, 0.34, 0, 0.92, 2.42, M.black, -0.18);
  b.box(0.98, 0.024, 0.17, 0, 1.01, 2.6, M.accent, -0.55);
  b.box(0.92, 0.02, 0.16, 0, 0.44, 2.5, M.black, -0.2);
  b.box(1.0, 0.03, 0.5, 0, 0.16, 2.3, M.black, -0.3);                    // difusor
  for (let k = 0; k < 5; k++) b.box(0.016, 0.14, 0.46, lerp(-0.44, 0.44, k / 4), 0.17, 2.3, M.black, -0.3);
  b.box(0.07, 0.11, 0.03, 0, 0.3, 2.42, M.tail);                         // luz de lluvia
  b.add(new THREE.CylinderGeometry(0.06, 0.05, 0.3, 12).rotateX(Math.PI / 2).translate(0, 0.44, 2.22), M.chrome);
  b.add(new THREE.CircleGeometry(0.048, 12).translate(0, 0.44, 2.372), M.black);
  return { geo: b.build(), kind: 'f1', wheels: [[-xf, r, zf], [xf, r, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'f1', rearScale: 1.3,
    dims: { L: 5.45, W: 1.96, H: 1.0 }, exhaust: [[0, 0.44, 2.42]], flame: 1.5, hover: 0, glow: [] };
}

// ───────── Coche volador: fuselaje, cúpula, cuatro rotores carenados y dos toberas ─────────
function buildFlyer(sh) {
  const { L, W, H } = sh, hl = L / 2, hw = W / 2, b = new Builder(), e = 0.55;
  const fus = sect([[-1, 0.16, 0.36, 0.44], [-0.93, 0.36, 0.27, 0.54], [-0.62, 0.56, 0.17, 0.68], [-0.15, 0.64, 0.12, 0.8], [0.35, 0.64, 0.12, 0.84], [0.74, 0.55, 0.18, 0.82], [0.95, 0.44, 0.27, 0.74], [1, 0.38, 0.33, 0.68]], hl, hw);
  b.add(loft(fus, 26, e, 0.9)[0], M.paint);
  const fy = surface(fus, e, 0.9), fx = flank(fus, e, 0.9);
  // cúpula
  const can = sect([[-0.5, 0.3, 0.6, 0.7], [-0.22, 0.44, 0.66, H - 0.04], [0.08, 0.45, 0.7, H], [0.36, 0.4, 0.72, H - 0.06], [0.62, 0.2, 0.76, 0.9]], hl, hw);
  const cg = loft(can, 22, 0.6, 0.8, (k) => (k >= 3 || k < 0 ? 0 : 1));
  if (cg[0]) b.add(cg[0], M.roof); if (cg[1]) b.add(cg[1], M.glass);
  for (const [x0, x1] of [[-0.2, -0.06], [0.06, 0.2]]) { b.ribbon(x0, x1, -hl * 0.97, -0.52 * hl, fy, M.accent); b.ribbon(x0, x1, 0.64 * hl, hl * 0.97, fy, M.accent); }
  // rotores
  const fans = [[-0.5 * hl, 0.4], [0.52 * hl, 0.46]], fxp = hw - 0.4, glow = [];
  for (const s of [-1, 1]) {
    for (const [z, y] of fans) {
      const x = s * fxp;
      b.add(new THREE.TorusGeometry(0.34, 0.075, 8, 24).rotateX(Math.PI / 2).translate(x, y, z), M.paint);
      b.add(new THREE.TorusGeometry(0.34, 0.03, 6, 24).rotateX(Math.PI / 2).translate(x, y + 0.07, z), M.black);
      b.add(new THREE.RingGeometry(0.09, 0.3, 22).rotateX(-Math.PI / 2).translate(x, y - 0.01, z), M.accent);
      b.add(new THREE.CircleGeometry(0.3, 22).rotateX(Math.PI / 2).translate(x, y - 0.05, z), M.accent);
      b.add(new THREE.CylinderGeometry(0.09, 0.07, 0.13, 12).translate(x, y + 0.02, z), M.chrome);
      for (let k = 0; k < 3; k++) b.add(new THREE.BoxGeometry(0.62, 0.014, 0.07).rotateY(k * Math.PI / 3 + 0.3).translate(x, y + 0.03, z), M.black);
      b.box(fxp - fx(z, y) + 0.1, 0.07, 0.32, s * (fx(z, y) + fxp - 0.3) / 2, y, z, M.paint);
      glow.push([x, y - 0.12, z, 1.5]);
    }
    b.side(s, -0.56 * hl, 0.66 * hl, 0.3, 0.335, fx, M.accent, 0.008);
    // toberas principales
    b.add(new THREE.CylinderGeometry(0.2, 0.15, 0.8, 18).rotateX(Math.PI / 2).translate(s * 0.4, 0.52, hl - 0.28), M.chrome);
    b.add(new THREE.TorusGeometry(0.2, 0.03, 6, 20).translate(s * 0.4, 0.52, hl + 0.12), M.black);
    b.add(new THREE.CircleGeometry(0.185, 20).translate(s * 0.4, 0.52, hl + 0.1), M.accent);
    // derivas y faros
    b.plate([[hl * 0.5, 0.8], [hl * 0.96, 1.3], [hl * 1.04, 1.28], [hl * 0.93, 0.72]], 0.03, s * 0.56 * hw, M.paint);
    b.plate([[hl * 0.9, 1.22], [hl * 0.96, 1.3], [hl * 1.04, 1.28], [hl * 1.0, 1.2]], 0.034, s * 0.56 * hw, M.accent);
    b.box(0.3, 0.035, 0.1, s * 0.3 * hw, 0.5, -hl + 0.1, M.head);
    b.box(0.34, 0.02, 0.2, s * 0.5 * hw, 0.3, -hl + 0.3, M.black, 0.2);
  }
  b.box(0.5, 0.035, 0.03, 0, 0.72, hl - 0.012, M.tail);
  b.box(0.3, 0.02, 0.03, 0, 0.47, -hl + 0.02, M.head);
  return { geo: b.build(), kind: 'fly', wheels: [], frontWheels: 0, wheelR: 0.35, wheelW: 0.3, wheelStyle: null, rearScale: 1,
    dims: { L, W, H }, exhaust: [[-0.4, 0.52, hl + 0.14], [0.4, 0.52, hl + 0.14]], flame: 1.7, hover: sh.hover || 0.5, glow };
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
  for (const [x, y, z] of wheels) b.merge(wg, x, y, z);
  return { geo: b.build(), kind: 'truck', wheels, frontWheels: 2, wheelR: r, wheelW: ww, rearScale: 1, dims: { L, W, H }, exhaust: [], flame: 1, hover: 0, glow: [] };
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
  a[M.accent] = opts.accent || paint; a[M.roof] = opts.roof || paint;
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

// Llantas del jugador: una textura por estilo, en caché
const rimMaps = {};
export function rimMap(style) { return rimMaps[style] || (rimMaps[style] = TX.rimStyleTexture(style)); }

export function shadowMesh(S, dims) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(dims.W * 1.75, dims.L * 1.42).rotateX(-Math.PI / 2), S.shadow);
  m.renderOrder = 1;
  return m;
}

export { clamp };
