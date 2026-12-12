// Modelos de coche generados por código: carrocería por secciones (loft),
// habitáculo acristalado, ruedas, pilotos, matrícula, escapes y alerón.
import * as THREE from '../vendor/three.min.js';
import { lerp, clamp } from './util.js';
import * as TX from './textures.js';

// Índices de material dentro de la malla de un coche
export const M = { paint: 0, glass: 1, black: 2, tire: 3, rim: 4, tail: 5, head: 6, plate: 7, chrome: 8, doors: 9 };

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
  const body = [
    [-1.0, 0.62, cl + 0.2, nose - 0.06],
    [-0.975, 0.85, cl + 0.09, nose + 0.02],
    [-0.9, 0.955, cl + 0.02, lerp(nose, hood, 0.35)],
    [fH, 1.0, cl, lerp(nose, hood, 0.82)],
    [sh.cabF, 1.0, cl, hood],
    [0.15, 1.0, cl, belt],
    [0.62, 1.0, cl, deck],
    [0.9, 0.975, cl + 0.02, lerp(deck, tail, 0.5)],
    [0.975, 0.93, cl + 0.08, tail],
    [1.0, 0.86, cl + 0.16, tail - 0.05],
  ].map(([f, w, y0, y1]) => ({ z: f * hl, w: w * hw, y0, y1 }));
  b.add(loft(body, 28, e, 0.93)[0], M.paint);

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
  if (cg[0]) b.add(cg[0], M.paint);
  if (cg[1]) b.add(cg[1], M.glass);

  // ruedas
  const r = sh.wheelR, ww = 0.27;
  const wz = [-hl + 0.19 * L, hl - 0.2 * L], wx = hw - ww / 2 + 0.025;
  const wheels = [[-wx, r, wz[0]], [wx, r, wz[0]], [-wx, r, wz[1]], [wx, r, wz[1]]];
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
    b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.2, r + 0.05, r + 0.2).translate(sx * (hw - 0.2), r, z), M.paint);
    b.add(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.3, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2)
      .translate(x - sx * 0.022, r - 0.03, z), M.black);
  }

  // zaga
  const zr = hl + 0.012, fy = cl + 0.16, fw = 0.86 * hw;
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

  return { geo: b.build(), wheels, wheelR: r, wheelW: ww, dims: { L, W, H }, exhaust: ex.map((x) => [x, fy + 0.03, hl + 0.12]) };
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
  const tail = new THREE.MeshStandardMaterial({ color: 0x4a0404, emissive: 0xff0800, emissiveIntensity: 0.8, roughness: 0.3 });
  const tailPlayer = tail.clone();
  const head = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 1.2 });
  const plate = new THREE.MeshStandardMaterial({ map: TX.plateTexture(), roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.18, metalness: 1 });
  const cargo = new THREE.MeshStandardMaterial({ color: 0xe4e6e8, roughness: 0.7, metalness: 0.1 });
  const doors = new THREE.MeshStandardMaterial({ map: TX.doorsTexture(), roughness: 0.7 });
  const shadow = new THREE.MeshBasicMaterial({ map: TX.shadowTexture(), transparent: true, depthWrite: false, opacity: 0.8,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false, fog: false });
  return { glass, black, tire, rim, tail, tailPlayer, head, plate, chrome, cargo, doors, shadow };
}

export function materialSet(S, paint, opts = {}) {
  const a = [];
  a[M.paint] = paint; a[M.glass] = S.glass; a[M.black] = S.black; a[M.tire] = S.tire; a[M.rim] = S.rim;
  a[M.tail] = opts.player ? S.tailPlayer : S.tail; a[M.head] = S.head; a[M.plate] = S.plate;
  a[M.chrome] = opts.truck ? S.cargo : S.chrome; a[M.doors] = S.doors;
  return a;
}

export function playerPaint(color) {
  return new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.25 });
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
