// Vehículos generados por código: turismos y deportivos (carrocería por secciones,
// habitáculo acristalado, puertas, faros, llantas…), motos con piloto, monoplaza, coche volador
// y especiales (patinete, kart, camión, autobús, monster truck y tanque).
// Contrato de buildCar: { geo, kind, wheels, frontWheels, wheelR, wheelW, wheelStyle, rearScale,
//   dims: { L, W, H }, exhaust: [[x, y, z]…], flame, hover, glow: [[x, y, z, tamaño]…], pov }
// kind devuelto = clase física: 'car' | 'bike' | 'f1' | 'fly'. Ejes: +X derecha, +Y arriba, +Z zaga.
// pov = pista para la cámara en primera persona: { eye: [x, y, z], type: 'wheel' | 'bars' | 'own',
//   wheel: [x, y, z] | null (centro del volante que se dibuja superpuesto), wheelR, pitch (cabeceo hacia abajo sugerido, rad) }.
//   En las motos erguidas y el patinete el punto de vista va a la altura del pecho, dentro del tronco del piloto
//   (sus caras no se ven desde dentro), para que el manillar y las manos entren en el encuadre.
// beacons (opcional, vehículos de servicio) = balizas que el juego monta aparte de la malla fundida para poder encenderlas:
//   [[x, y, z, color, fase, tamaño del destello, [ancho, alto, fondo] de la lente]…]; fase 0 | 1 = destellan alternándose · 2 = luz fija.
import * as THREE from '../vendor/three.min.js';
import { lerp, clamp } from './util.js';
import * as TX from './textures.js';

// Índices de material dentro de la malla de un coche
export const M = { paint: 0, glass: 1, black: 2, tire: 3, rim: 4, tail: 5, head: 6, plate: 7, chrome: 8, doors: 9, accent: 10, roof: 11, sign: 12 };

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
  ribbon(x0, x1, z0, z1, yf, mi, lift = 0.012, nx = 3) {
    const nz = Math.max(2, Math.ceil(Math.abs(z1 - z0) / 0.06)), pos = [], nor = [];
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
  // Caja con giro libre (ángulos de Euler XYZ)
  obox(w, h, d, x, y, z, mi, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    return this.add(new THREE.BoxGeometry(w, h, d), mi, m);
  }
  // Cilindro centrado con el eje en 'x', 'y' o 'z': radio r0 en el extremo negativo y r1 en el positivo
  cyl(r0, r1, len, x, y, z, mi, axis = 'y', seg = 12) {
    const g = new THREE.CylinderGeometry(r1, r0, len, seg);
    if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    return this.add(g.translate(x, y, z), mi);
  }
  // Disco que mira hacia 'x+', 'x-', 'y+', 'y-', 'z+' o 'z-'
  disc(r, x, y, z, mi, dir = 'z+', seg = 16) {
    const g = new THREE.CircleGeometry(r, seg);
    if (dir === 'z-') g.rotateY(Math.PI); else if (dir === 'x+') g.rotateY(Math.PI / 2); else if (dir === 'x-') g.rotateY(-Math.PI / 2);
    else if (dir === 'y+') g.rotateX(-Math.PI / 2); else if (dir === 'y-') g.rotateX(Math.PI / 2);
    return this.add(g.translate(x, y, z), mi);
  }
  // Tubo que sigue una polilínea, con las uniones redondeadas
  tube(pts, r, mi, seg = 6) {
    for (let i = 0; i < pts.length - 1; i++) {
      this.limb(pts[i], pts[i + 1], r, r, mi, seg);
      if (i) this.add(new THREE.SphereGeometry(r, seg, 4).translate(pts[i][0], pts[i][1], pts[i][2]), mi);
    }
    return this;
  }
  // Guardabarros: arco de a0 a a1 (0 = arriba, positivo hacia la zaga) sobre una rueda centrada en (yc, zc); R = radio interior
  fender(zc, yc, R, w, a0, a1, mi, drop = 0.03) {
    const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 0.2)), am = (a0 + a1) / 2;
    const f = (off) => (u, v) => { const a = lerp(a0, a1, u), k = 2 * v - 1, rr = R + off - drop * k * k; return [k * w / 2, yc + Math.cos(a) * rr, zc + Math.sin(a) * rr]; };
    this.patch(f(0.014), n, 4, mi, [0, Math.cos(am), Math.sin(am)]);
    return this.patch(f(0), n, 4, mi, [0, -Math.cos(am), -Math.sin(am)]);
  }
  // Cuadrilátero plano orientado hacia hint; uv de (0,0) en p0 a (1,1) en p2
  quad(p0, p1, p2, p3, mi, hint) {
    const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], v = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((c) => c / l);
    let vs = [[p0, 0, 0], [p1, 1, 0], [p2, 1, 1], [p0, 0, 0], [p2, 1, 1], [p3, 0, 1]];
    if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { n = n.map((c) => -c); vs = [vs[0], vs[2], vs[1], vs[3], vs[5], vs[4]]; }
    const pos = [], nor = [], uv = [];
    for (const [p, a, c] of vs) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); uv.push(a, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return this.add(g, mi);
  }
  // Panel plano en un costado (x = sx · x), en el frente o la zaga (z fija, sz = ∓1) o mirando hacia arriba (y fija)
  flat(sx, z0, z1, y0, y1, x, mi) { return this.quad([sx * x, y0, z0], [sx * x, y0, z1], [sx * x, y1, z1], [sx * x, y1, z0], mi, [sx, 0, 0]); }
  face(sz, x0, x1, y0, y1, z, mi) {
    const a = sz < 0 ? Math.max(x0, x1) : Math.min(x0, x1), c = sz < 0 ? Math.min(x0, x1) : Math.max(x0, x1);
    return this.quad([a, y0, z], [c, y0, z], [c, y1, z], [a, y1, z], mi, [0, 0, sz]);
  }
  deck(x0, x1, z0, z1, y, mi) { return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], mi, [0, 1, 0]); }
  // Parche paramétrico: fn(u, v) → [x, y, z], con normales suaves orientadas hacia hint
  patch(fn, nu, nv, mi, hint) {
    const P = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); P.push(p[0], p[1], p[2]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + 1, d = a + nu + 1; idx.push(a, c, d + 1, a, d + 1, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal.array, m = ((nv >> 1) * (nu + 1) + (nu >> 1)) * 3;
    if (n[m] * hint[0] + n[m + 1] * hint[1] + n[m + 2] * hint[2] < 0) {
      for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
      g.setIndex(idx); g.computeVertexNormals();
    }
    return this.add(g, mi);
  }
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

// Rueda. Sin estilo: versión ligera para el tráfico. 'car', 'bike' (perfil redondo), 'scoot' (escúter y patinete: llanta pequeña),
// 'f1' (ancha, con banda de color), 'kart' (slick pequeño), 'truck' (llanta hundida y buje), 'monster' (tacos), 'tank' (rueda de rodaje)
// o 'knobby' (cross: perfil de moto con tacos).
export function wheelGeometry(r, ww, style) {
  const b = new Builder();
  if (!style) {
    b.add(new THREE.CylinderGeometry(r, r, ww, 18, 1).rotateZ(Math.PI / 2), M.tire);
    for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(r * 0.72, 18).rotateY(s * Math.PI / 2).translate(s * (ww / 2 + 0.004), 0, 0), M.rim);
    return b.build();
  }
  const h = ww / 2;
  if (style === 'knobby') {
    // cross: perfil redondo, tres filas de tacos y llanta estrecha con buje
    const ri = r * 0.8, rc = r - 0.018, n = 22;
    b.add(lathe([[ri, -h * 0.7], [rc * 0.9, -h], [rc * 0.975, -h * 0.55], [rc, 0], [rc * 0.975, h * 0.55], [rc * 0.9, h], [ri, h * 0.7]], 22), M.tire);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      b.add(new THREE.BoxGeometry(h * 0.62, 0.03, 0.036).translate(0, rc + 0.004, 0).rotateX(a), M.tire);
      for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(h * 0.5, 0.03, 0.036).rotateZ(-s * 0.5).translate(s * h * 0.62, rc * 0.975, 0).rotateX(a + Math.PI / n), M.tire);
    }
    for (const s of [-1, 1]) {
      b.add(new THREE.CircleGeometry(ri + 0.006, 22).rotateY(s * Math.PI / 2).translate(s * (h * 0.7 - 0.004), 0, 0), M.rim);
      b.add(new THREE.RingGeometry(r * 0.2, r * 0.42, 16).rotateY(s * Math.PI / 2).translate(s * (h * 0.7 + 0.008), 0, 0), M.chrome);
    }
    return b.build();
  }
  if (style === 'truck') {
    // neumático con surco central (en el eje trasero, ensanchado, pasa por rueda gemela), llanta hundida y buje
    const ri = r * 0.56, xd = h - 0.012, g = 0.02;
    b.add(lathe([[ri, -h + 0.03], [ri + 0.03, -h], [r - 0.06, -h], [r, -h + 0.05], [r, -g - 0.014], [r - 0.035, -g], [r - 0.035, g], [r, g + 0.014],
      [r, h - 0.05], [r - 0.06, h], [ri + 0.03, h], [ri, h - 0.03]], 28), M.tire);
    b.add(lathe([[ri * 0.9, -xd], [ri + 0.004, -h + 0.035], [ri + 0.004, h - 0.035], [ri * 0.9, xd]], 28), M.chrome);
    for (const s of [-1, 1]) {
      b.add(new THREE.CircleGeometry(ri * 0.92, 28).rotateY(s * Math.PI / 2).translate(s * (xd + 0.001), 0, 0), M.rim);
      b.cyl(r * (s > 0 ? 0.2 : 0.16), r * (s > 0 ? 0.16 : 0.2), 0.07, s * (xd + 0.035), 0, 0, M.chrome, 'x', 12);
      b.disc(r * 0.16, s * (xd + 0.0705), 0, 0, M.chrome, s > 0 ? 'x+' : 'x-', 12);
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; b.box(0.03, 0.035, 0.035, s * (xd + 0.012), Math.cos(a) * ri * 0.5, Math.sin(a) * ri * 0.5, M.chrome, a); }
    }
    return b.build();
  }
  if (style === 'monster') {
    // carcasa abombada, dos filas de tacos en espiga y llanta muy hundida
    const ri = r * 0.44, rc = r - 0.045, xd = h - 0.2, n = 18;
    b.add(lathe([[ri, -h + 0.07], [ri + 0.05, -h + 0.015], [rc * 0.72, -h], [rc * 0.9, -h + 0.04], [rc * 0.985, -h + 0.14], [rc, 0],
      [rc * 0.985, h - 0.14], [rc * 0.9, h - 0.04], [rc * 0.72, h], [ri + 0.05, h - 0.015], [ri, h - 0.07]], 30), M.tire);
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
      const a = ((k + (s > 0 ? 0.5 : 0)) / n) * Math.PI * 2;
      b.add(new THREE.BoxGeometry(h * 0.96, 0.07, 0.13).rotateY(s * 0.4).translate(s * h * 0.47, rc + 0.01, 0).rotateX(a), M.tire);
      b.add(new THREE.BoxGeometry(0.05, 0.17, 0.11).translate(s * (h - 0.045), rc * 0.88, 0).rotateX(a), M.tire);      // tacos del hombro
    }
    b.add(lathe([[ri * 0.8, -xd], [ri + 0.006, -h + 0.07], [ri + 0.006, h - 0.07], [ri * 0.8, xd]], 28), M.chrome);
    for (const s of [-1, 1]) {
      b.add(new THREE.CircleGeometry(ri * 0.82, 28).rotateY(s * Math.PI / 2).translate(s * xd, 0, 0), M.rim);
      b.cyl(0.1, 0.1, 0.12, s * (xd + 0.06), 0, 0, M.chrome, 'x', 12);
      b.disc(0.1, s * (xd + 0.121), 0, 0, M.black, s > 0 ? 'x+' : 'x-', 12);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.box(0.03, 0.04, 0.04, s * (xd + 0.012), Math.cos(a) * ri * 0.62, Math.sin(a) * ri * 0.62, M.chrome, a); }
    }
    return b.build();
  }
  if (style === 'tank') {
    // rueda de rodaje: banda de goma, disco pintado y buje con tornillos (solo dos materiales)
    b.add(lathe([[r * 0.82, -h], [r, -h + 0.014], [r, h - 0.014], [r * 0.82, h]], 20), M.tire);
    b.add(lathe([[0.001, -h * 0.74], [r * 0.2, -h * 0.74], [r * 0.3, -h * 0.5], [r * 0.6, -h * 0.6], [r * 0.83, -h * 0.94],
      [r * 0.83, h * 0.94], [r * 0.6, h * 0.6], [r * 0.3, h * 0.5], [r * 0.2, h * 0.74], [0.001, h * 0.74]], 20), M.paint);
    for (const s of [-1, 1]) {
      b.disc(r * 0.13, s * (h * 0.74 + 0.003), 0, 0, M.tire, s > 0 ? 'x+' : 'x-', 10);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.box(0.03, 0.045, 0.045, s * h * 0.6, Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46, M.tire, a); }
    }
    return b.build();
  }
  const bike = style === 'bike' || style === 'scoot', c = style === 'kart' ? 0.028 : 0.04;
  const ri = r * (style === 'scoot' ? 0.56 : bike ? 0.76 : style === 'f1' ? 0.6 : style === 'kart' ? 0.52 : 0.7);
  const pf = bike
    ? [[ri, -h * 0.7], [r * 0.9, -h], [r * 0.975, -h * 0.55], [r, 0], [r * 0.975, h * 0.55], [r * 0.9, h], [ri, h * 0.7]]
    : [[ri, -h + 0.02], [ri + 0.014, -h], [r - c, -h], [r, -h + c], [r, h - c], [r - c, h], [ri + 0.014, h], [ri, h - 0.02]];
  b.add(lathe(pf, 26), M.tire);
  const off = bike ? h * 0.7 - 0.004 : h - 0.018;
  for (const s of [-1, 1]) {
    b.add(new THREE.CircleGeometry(ri + 0.006, 26).rotateY(s * Math.PI / 2).translate(s * off, 0, 0), M.rim);
    if (style === 'f1' || style === 'kart') b.add(new THREE.RingGeometry(r * 0.8, r * 0.87, 26).rotateY(s * Math.PI / 2).translate(s * (h + 0.003), 0, 0), M.accent);
    if (style === 'bike') b.add(new THREE.RingGeometry(r * 0.3, r * 0.56, 20).rotateY(s * Math.PI / 2).translate(s * (off + 0.012), 0, 0), M.chrome);
  }
  return b.build();
}

// separateWheels = true: vehículo del jugador (ruedas aparte y todo el detalle); false: tráfico
export function buildCar(sh, separateWheels) {
  if (LIGEROS[sh.style]) return LIGEROS[sh.style](sh);      // vehículos ligeros y de ocio (bloque propio, antes del camión del tráfico)
  if (WORK[sh.style]) return WORK[sh.style](sh);      // vehículos de trabajo (bloque propio, más abajo)
  if (LEYENDAS_D[sh.style]) return LEYENDAS_D[sh.style](sh);      // leyendas II (bloque propio, antes del camión del tráfico)
  if (CALLE[sh.style]) return CALLE[sh.style](sh, separateWheels);      // coches de calle (bloque propio, antes del camión del tráfico)
  if (LEGENDS[sh.style]) return LEGENDS[sh.style](sh);      // leyendas (bloque propio, más abajo)
  if (LEGEND[sh.style]) return LEGEND[sh.style](sh);      // leyendas con constructor propio (tras buildOval)
  if (sh.kind === 'bike') return buildBike(sh);
  if (sh.kind === 'f1') return buildF1(sh);
  if (sh.kind === 'fly') return buildFlyer(sh);
  const service = { ambulancia: buildAmbulance, bomberos: buildFireEngine, trenecito: buildTrain }[sh.style];
  if (service) return service(sh);
  const special = { kick: buildKick, kart: buildKart, truck: buildRig, bus: buildBus, monster: buildMonster, tank: buildTank }[sh.kind];
  if (special) return special(sh);
  if (sh.kind === 'tuktuk') return buildTuktuk(sh);
  if (!sh.nose) return buildTruck(sh);
  if (sh.style === 'proto') return buildProto(sh);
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
  const pit = sh.open ? openPit(body, sh.open[0] * hl, sh.open[1] * hl) : null;      // descapotable: hueco del habitáculo
  b.add(loft(body, 28, e, 0.93, pit && pit.slot)[0], M.paint);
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
  const ce = sq ? 0.4 : 0.5, cg = sh.open ? [] : loft(cab, NR, ce, 0.8, slot);
  const cabY = surface(cab, ce, 0.8), cabX = flank(cab, ce, 0.8);
  if (cg[0]) b.add(cg[0], sh.roofBlack ? M.black : M.roof);
  if (cg[1]) b.add(cg[1], M.glass);

  // ruedas
  const r = sh.wheelR, ww = sh.wheelW || 0.27, fl = sh.flare || 0, ag = sh.archGap || 0;      // flare: pasos ensanchados · archGap: holgura del paso de rueda
  const wz = [-hl + 0.19 * L, hl - 0.2 * L], wx = hw - ww / 2 + 0.025 + fl, wxr = hw * hip - ww / 2 + 0.025 + fl;
  const wheels = [[-wx, r, wz[0]], [wx, r, wz[0]], [-wxr, r, wz[1]], [wxr, r, wz[1]]];
  if (!separateWheels) { const wg = wheelGeometry(r, ww); for (const [x, y, z] of wheels) b.merge(wg, x, y, z); }
  // aletas y pasos de rueda
  for (const [x, , z] of wheels) {
    const sx = Math.sign(x);
    b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale((sh.aero ? 0.185 : 0.2) + fl * 0.5, r + 0.05 + ag, r + (sh.aero ? 0.4 : 0.2) + ag).translate(x - sx * (0.09 + fl * 0.5), r, z), M.paint);
    b.add(new THREE.CylinderGeometry(r + 0.05 + ag, r + 0.05 + ag, 0.3, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2)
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
  if (!sh.bed && !sh.open) b.ribbon(-0.17, 0.17, sh.roofF1 * hl + (sq ? 0.1 : 0.03), sh.roofF1 * hl + (sq ? 0.13 : 0.06), cabY, M.tail, 0.01);   // tercera luz de freno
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
    } else if (hd === 'decal') {      // faros pintados (pegatina): no alumbran
      b.box(0.4, 0.1, 0.1, s * 0.56 * hw, nose - 0.02, -hl + 0.085, M.black);
      b.box(0.33, 0.055, 0.1, s * 0.56 * hw, nose - 0.02, -hl + 0.078, M.chrome);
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
    b.box(rw * W * 0.78, 0.03, 0.19, 0, H - 0.07, sh.cabR * hl - 0.04, M.black, -0.14);
    b.box(rw * W * 0.78, 0.012, 0.02, 0, H - 0.08, sh.cabR * hl + 0.055, M.accent);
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
    if (!(A.louvers === 2) && !sh.bed) b.ribbon(x0, x1, zR + 0.03, hl * 0.975, bodyY, M.accent);
  }
  if (sh.bed) b.ribbon(-fw * 0.9, fw * 0.9, zR + 0.14, hl - 0.12, bodyY, M.black, 0.006);      // caja abierta de pick-up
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

  // equipamiento de rally, stock car, raid, descapotable y fúnebre (devuelve lo que cambie del contrato)
  const kit = carKit(b, sh, { hl, hw, r, ww, wheels, wz, body, cab, ce, e, bodyY, sideX, cabY, cabX, fw, fy, rearW, zF, zR, zr0, zr1, pit, bump });
  // conductor a la izquierda: ojos bajo el techo, algo por detrás del parabrisas; el volante lo dibuja la cámara
  const eye = [-0.36, Math.min(H - 0.17, belt + 0.36), zr0 + 0.38];
  return { geo: b.build(), kind: 'car', wheels, frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: A.diffuser ? 1.18 : 1,
    dims: { L, W: Math.max(W, W * hip), H }, exhaust: ex.map((x) => [x, fy + 0.03, hl + 0.12]), flame: 1, hover: 0, glow: [],
    pov: { eye, type: 'wheel', wheel: [-0.36, eye[1] - 0.3, eye[2] - 0.42], wheelR: 0.18, pitch: 0 }, ...kit };
}

// ───────── Coches nuevos: piezas del descapotable, dorsales y equipamiento de rally, stock car, raid y fúnebre ─────────
// Punto j de un anillo de sección (la misma fórmula que usa loft): [x, y]
function ringPt(s, j, N, e, tw) {
  const a = (j / N) * Math.PI * 2 - Math.PI / 2, t = (spow(Math.sin(a), e) + 1) / 2;
  return [s.w * spow(Math.cos(a), e) * lerp(1, tw, t), lerp(s.y0, s.y1, t)];
}
// Hueco del habitáculo de un descapotable: añade al casco un anillo en z0 y otro en z1 y dice qué caras del lomo sobran
function openPit(body, z0, z1) {
  for (const z of [z0, z1]) body.splice(body.findIndex((s) => s.z > z), 0, { z, ...stAt(body, z) });
  const i0 = body.findIndex((s) => s.z === z0), i1 = body.findIndex((s) => s.z === z1);
  return { i0, i1, slot: (k, j) => (k >= i0 && k < i1 && j >= 11 && j <= 16 ? 1 : 0) };
}
// Cifras de bloque (siete segmentos, algo inclinadas) pegadas a una superficie: at(u, v) → [x, y, z], con u y v de 0 a 1
const SEGS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abfgcd'];
const SEG_BOX = { a: [0, 1, 0.83, 1], g: [0, 1, 0.415, 0.585], d: [0, 1, 0, 0.17], f: [0, 0.27, 0.5, 1], e: [0, 0.27, 0, 0.5], b: [0.73, 1, 0.5, 1], c: [0.73, 1, 0, 0.5] };
function digits(b, str, at, mi, hint) {
  const n = str.length;
  for (let i = 0; i < n; i++) for (const sg of SEGS[+str[i]] || '') {
    const [u0, u1, v0, v1] = SEG_BOX[sg];
    b.patch((p, q) => { const v = lerp(v0, v1, q); return at((i + 0.14 + 0.72 * lerp(u0, u1, p) + 0.14 * (v - 0.5)) / n, v); }, 1, v1 - v0 > 0.3 ? 6 : 3, mi, hint);
  }
}

// Conductor de un coche abierto: tronco, casco con visera, brazos al volante y muslos (el resto queda bajo el salpicadero).
// x = desplazamiento lateral · hip, sho, head = [y, z] · hands(s) → [x, y, z] · zk = hasta dónde llegan las rodillas. Devuelve los ojos.
function driver(b, x, [py, pz], [sy, sz], [hy, hz], hands, zk) {
  const d = new THREE.Vector3(0, sy - py, sz - pz), len = d.length();
  const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).setPosition(x, (py + sy) / 2, (pz + sz) / 2);
  b.add(new THREE.CylinderGeometry(0.135, 0.125, len + 0.06, 12).scale(1.5, 1, 1), M.black, m);
  b.limb([x, sy, sz], [x, hy - 0.08, hz + 0.02], 0.06, 0.06, M.black, 8);
  b.sph(0.14, x, hy, hz, M.roof, 0.95, 1, 1.12);
  b.add(new THREE.SphereGeometry(0.143, 14, 8, Math.PI * 1.5 - 0.95, 1.9, 1.05, 0.62).scale(0.95, 1, 1.12).translate(x, hy, hz), M.glass);
  const ball = (r, p) => b.add(new THREE.SphereGeometry(r, 8, 6).translate(p[0], p[1], p[2]), M.black);
  for (const s of [-1, 1]) {
    const sh0 = [x + s * 0.21, sy - 0.03, sz], hand = hands(s), el = joint(sh0, hand, 0.31, 0.3, [s * 0.8, -0.6, 0.2]);
    ball(0.085, sh0); ball(0.056, el); ball(0.05, hand);
    b.limb(sh0, el, 0.068, 0.055, M.black, 8); b.limb(el, hand, 0.055, 0.042, M.black, 8);
    b.limb([x + s * 0.1, py, pz - 0.02], [x + s * 0.13, py - 0.03, zk], 0.095, 0.075, M.black, 8);
  }
  return [x, hy + 0.02, hz - 0.08];
}

// Equipamiento opcional de buildCar (c = medidas y superficies del coche ya construido). Opciones de la forma:
//   trim (cromados y filete) · lamps: n (batería de faros en el capó) · flaps (faldillas) · num (dorsal en puertas y techo) ·
//   net (red de ventanilla) · raid (defensas, ruedas de repuesto, toma de techo…) · hearse (caja acristalada con cortinas y
//   barras de techo) · open: [f0, f1] (descapotable: habitáculo abierto entre esas fracciones de la semilongitud) ·
//   aero.wing: 3 (alerón alto de rally) · aero.lip (labio de stock car).
// Devuelve lo que cambia del contrato de buildCar (p. ej. pov en el descapotable).
function carKit(b, sh, c) {
  const { hl, hw, r, ww, wheels, wz, bodyY, sideX, cabY, cabX, rearW, zR, zr0, zr1 } = c;
  const { W, H, belt, deck, tail, nose, clear: cl } = sh, A = sh.aero || {}, out = {};
  const cabMat = sh.roofBlack ? M.black : M.roof, y0c = belt - 0.12;      // y0c: base de las secciones del habitáculo
  if (sh.legend) legendKit(b, sh, c);      // leyendas que salen de buildCar: cortes de puerta, lamas, alerón… (tras buildOval)
  // franja a lo largo del costado, entre dos fracciones de la altura del casco (sigue la línea de cintura)
  const strip = (s, f0, f1, t0, t1, mi, lift) => b.patch((u, v) => {
    const z = lerp(f0, f1, u) * hl, st = stAt(c.body, z), y = lerp(st.y0, st.y1, lerp(t0, t1, v));
    return [s * (sideX(z, y) + lift), y, z];
  }, 36, 1, mi, [s, 0, 0]);
  if (sh.flare) out.dims = { L: sh.L, W: Math.max(W, W * (sh.hip || 1)) + 2 * sh.flare, H };
  if (sh.trim) {      // cromados: paragolpes, moldura de cintura y filete de color
    b.box(c.fw * 1.62, 0.03, 0.06, 0, cl + 0.33, -hl - 0.005, M.chrome);
    b.box(c.fw * 1.86, 0.03, 0.05, 0, c.fy + 0.135, hl + 0.005, M.chrome);
    for (const s of [-1, 1]) {
      strip(s, -0.88, 0.93, 0.8, 0.83, M.chrome, 0.012);
      strip(s, -0.88, 0.93, 0.735, 0.753, M.accent, 0.008);
    }
  }
  if (sh.lamps) {      // batería de faros supletorios sobre el capó
    const z = -hl * 0.8, n = sh.lamps, y = bodyY(z, 0) + 0.085;
    b.box(n * 0.2 + 0.04, 0.035, 0.07, 0, y - 0.08, z + 0.02, M.black);
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * 0.2;
      b.cyl(0.09, 0.075, 0.09, x, y, z, M.black, 'z', 14);
      b.disc(0.078, x, y, z - 0.046, M.head, 'z-', 14);
    }
  }
  if (sh.flaps) {      // faldillas
    const fh = Math.min(cl + 0.02, 0.34);
    for (const [x, , z] of wheels) b.box(ww + 0.02, fh, 0.02, x - Math.sign(x) * 0.02, cl + 0.05 - fh / 2, z + r + 0.1 + (sh.archGap || 0), sh.raid ? M.black : M.accent, -0.12);
  }
  if (A.band) for (const s of [-1, 1]) strip(s, -0.95, 0.96, 0.06, 0.2, M.accent, 0.007);      // banda baja de color
  if (A.wing === 3) {      // alerón alto de rally sobre el portón: dos planos, derivas grandes y aletas interiores
    const zw = Math.min(hl - 0.14, zR + 0.04), y = H + 0.05;
    b.box(rearW * 0.96, 0.03, 0.3, 0, y, zw, M.paint, -0.16);
    b.box(rearW * 0.96, 0.045, 0.016, 0, y + 0.045, zw + 0.15, M.black);
    b.box(rearW * 0.88, 0.026, 0.22, 0, y - 0.22, zw + 0.03, M.black, -0.1);
    for (const s of [-1, 1]) {
      b.plate([[zw - 0.2, y + 0.04], [zw + 0.2, y + 0.11], [zw + 0.2, y - 0.3], [zw - 0.12, y - 0.3]], 0.02, s * rearW * 0.48, M.accent);
      b.plate([[zw - 0.13, y - 0.01], [zw + 0.14, y + 0.03], [zw + 0.14, y - 0.21], [zw - 0.1, y - 0.21]], 0.016, s * rearW * 0.2, M.black);
    }
  }
  if (A.lip) {      // labio trasero de stock car: una pala casi vertical al borde del maletero
    b.box(rearW * 0.9, 0.02, 0.2, 0, tail + 0.07, hl - 0.05, M.black, -1.0);
    for (const s of [-1, 1]) b.box(0.02, 0.1, 0.16, s * rearW * 0.3, tail + 0.03, hl - 0.12, M.black, -0.5);
  }
  if (sh.net) {      // red de la ventanilla del piloto
    const z0 = zr0 + 0.1, z1 = Math.min(zr1 - 0.04, zr0 + 0.95), y0 = lerp(y0c, H, 0.53), y1 = lerp(y0c, H, 0.88);
    for (let k = 0; k < 4; k++) { const y = lerp(y0, y1, (k + 0.5) / 4); b.side(-1, z0, z1, y - 0.011, y + 0.011, cabX, M.accent, 0.008); }
    for (let k = 0; k <= 5; k++) { const z = lerp(z0, z1, k / 5); b.side(-1, z - 0.011, z + 0.011, y0, y1, cabX, M.accent, 0.008); }
  }
  if (sh.num != null) {      // dorsal: en las puertas (se lee desde cada costado) y en el techo (se lee desde atrás)
    const str = String(sh.num), n = str.length, h = Math.min(0.46, belt - cl - 0.3), w = h * 0.64 * n;
    const zc = wz[0] + r + 0.74, yb = (cl + belt) / 2 - h / 2 + 0.02;      // centrado en la puerta, sin pisar la manilla
    for (const s of [-1, 1]) digits(b, str, (u, v) => { const z = zc - s * (u - 0.5) * w, y = yb + v * h; return [s * (sideX(z, y) + 0.008), y, z]; }, M.accent, [s, 0, 0]);
    const hr = Math.min(0.6, zr1 - zr0 - 0.22), wr = hr * 0.64 * n, zm = (zr0 + zr1) / 2 + 0.02;
    digits(b, str, (u, v) => { const x = (u - 0.5) * wr, z = zm + (0.5 - v) * hr; return [x, cabY(z, x) + 0.012, z]; }, M.accent, [0, 1, 0]);
  }
  if (sh.raid) {      // rally raid
    const wxm = Math.abs(wheels[0][0]), nz = -hl - 0.1, ym = (cl + nose) / 2 + 0.06, rr = wheelGeometry(r, ww, 'car').rotateY(Math.PI / 2).rotateX(-0.16);
    // defensa tubular, protector de bajos y estriberas
    b.tube([[-0.56, cl + 0.14, nz + 0.04], [-0.56, nose + 0.03, nz], [0.56, nose + 0.03, nz], [0.56, cl + 0.14, nz + 0.04]], 0.032, M.black, 8);
    b.limb([-0.56, ym, nz + 0.02], [0.56, ym, nz + 0.02], 0.026, 0.026, M.black, 8);
    b.box(W * 0.62, 0.022, 0.62, 0, cl + 0.005, -hl + 0.34, M.chrome, 0.3);
    b.limb([-0.66, cl + 0.2, hl + 0.07], [0.66, cl + 0.2, hl + 0.07], 0.032, 0.032, M.black, 8);
    for (const s of [-1, 1]) {
      b.limb([s * (hw + 0.05), cl + 0.04, wz[0] + r + 0.26], [s * (hw + 0.05), cl + 0.04, wz[1] - r - 0.26], 0.038, 0.038, M.black, 8);
      for (const z of [wz[0] + r + 0.4, wz[1] - r - 0.4]) b.limb([s * (hw - 0.1), cl + 0.06, z], [s * (hw + 0.05), cl + 0.04, z], 0.02, 0.02, M.black, 5);
      b.limb([s * 0.5, cl + 0.16, hl - 0.05], [s * 0.5, cl + 0.2, hl + 0.07], 0.022, 0.022, M.black, 5);
      // contrafuertes de la caja, de lo alto de la cabina a la zaga, y largueros del bastidor
      b.plate([[zr1 - 0.1, H - 0.07], [hl - 0.2, deck + 0.1], [hl - 0.2, deck - 0.16], [zr1 - 0.1, deck - 0.16]], 0.05, s * (hw - 0.045), M.paint);
      b.box(0.14, 0.18, sh.L * 0.8, s * 0.42, cl - 0.06, 0, M.black);
    }
    // suspensión de largo recorrido: ejes, diferenciales, trapecios y amortiguadores con muelle
    for (const z of wz) {
      b.sph(0.17, 0, r, z, M.black, 1.15, 1, 1);
      for (const s of [-1, 1]) {
        for (const d of [-0.2, 0.2]) b.limb([s * 0.2, r + 0.02, z + d], [s * (wxm - 0.2), r - 0.06, z], 0.022, 0.022, M.black, 6);
        const p0 = [s * (wxm - 0.24), r + 0.04, z], p1 = [s * (wxm - 0.36), cl + 0.2, z];
        b.limb(p0, p1, 0.02, 0.02, M.chrome, 6);
        b.limb(p0.map((v, i) => lerp(v, p1[i], 0.25)), p1, 0.05, 0.05, M.accent, 8);
      }
    }
    // dos ruedas de repuesto de pie tras la cabina
    for (const s of [-1, 1]) b.merge(rr, s * (r + 0.01), deck + 0.13, zR + 0.34);
    b.box(4 * r + 0.1, 0.04, 0.03, 0, deck + 0.3, zR + 0.34 + ww / 2 + 0.03, M.accent);      // cincha
    // toma de aire elevada y barra de focos en el techo
    c.bump(lerp(zr0, zr1, 0.36), (zr1 - zr0) * 0.72, 0.21, H - 0.05, H + 0.17, M.black);
    b.box(1.02, 0.03, 0.06, 0, H + 0.005, zr0 + 0.17, M.black);
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 0.25;
      b.cyl(0.085, 0.07, 0.09, x, H + 0.085, zr0 + 0.15, M.black, 'z', 14);
      b.disc(0.074, x, H + 0.085, zr0 + 0.104, M.head, 'z-', 14);
    }
  }
  if (sh.hearse) {      // caja acristalada con cortinas, montantes y barras de techo cromadas
    const zP = wz[0] + r + 1.52, zw0 = zP + 0.1, zw1 = zR - 0.16, yw0 = lerp(y0c, H, 0.5) + 0.012, yw1 = lerp(y0c, H, 0.9), xr = sh.roofW * hw * 0.6;
    for (const s of [-1, 1]) {
      b.side(s, zP - 0.1, zw0, yw0 - 0.03, yw1 + 0.03, cabX, cabMat, 0.007);
      b.side(s, zw1, zR - 0.01, yw0 - 0.03, yw1 + 0.03, cabX, cabMat, 0.007);
      b.side(s, zw0, zw1, belt + 0.04, yw0, cabX, M.glass, 0.004);               // la caja se acristala hasta la cintura
      b.side(s, zw0, zw1, yw1 - 0.06, yw1 + 0.012, cabX, M.accent, 0.009);      // bandó
      for (const [z, d] of [[zw0, 1], [zw1, -1]]) {      // cortinas recogidas con un alzapaños a cada extremo
        b.patch((u, v) => {
          const y = lerp(belt + 0.05, yw1 - 0.07, v), k = (v - 0.38) / 0.62, zz = z + d * u * (0.1 + 0.2 * k * k);
          return [s * (cabX(zz, y) + 0.009), y, zz];
        }, 3, 10, M.accent, [s, 0, 0]);
        const yt = lerp(belt + 0.05, yw1 - 0.07, 0.38);
        b.side(s, Math.min(z, z + d * 0.105), Math.max(z, z + d * 0.105), yt - 0.012, yt + 0.012, cabX, M.chrome, 0.013);
      }
      const rail = [zP + 0.1, zr1 - 0.2].map((z) => [s * xr, cabY(z, xr) + 0.075, z]);
      b.tube(rail, 0.016, M.chrome, 8);
      for (const p of rail) b.sph(0.026, p[0], p[1], p[2], M.chrome);
      for (let k = 0; k < 4; k++) { const z = lerp(rail[0][2] + 0.12, rail[1][2] - 0.12, k / 3); b.limb([s * xr, cabY(z, xr) - 0.01, z], [s * xr, cabY(z, xr) + 0.075, z], 0.011, 0.011, M.chrome, 6); }
    }
    for (const z of [zP + 0.22, zr1 - 0.32]) b.limb([-xr, cabY(z, xr) + 0.075, z], [xr, cabY(z, xr) + 0.075, z], 0.011, 0.011, M.chrome, 6);
  }
  if (sh.service) Object.assign(out, serviceKit(b, sh, c));      // patrulla o taxi: damero, rótulos y equipo de techo (ver más abajo)
  if (c.pit) {      // descapotable: bañera, salpicadero, volante, asientos, arcos, capota plegada, parabrisas con marco y conductor
    const rings = c.body.slice(c.pit.i0, c.pit.i1 + 1), last = rings.length - 1, N = 28, fy0 = cl + 0.07, dx = -0.36;
    const E = rings.map((s) => ringPt(s, 11, N, c.e, 0.93)), zd = rings[0].z, ze = rings[last].z, yd = E[0][1];
    for (let k = 0; k < last; k++) {
      const z0 = rings[k].z, z1 = rings[k + 1].z, [x0, y0] = E[k], [x1, y1] = E[k + 1];
      for (const s of [-1, 1]) b.quad([s * x0, y0, z0], [s * x1, y1, z1], [s * x1, fy0, z1], [s * x0, fy0, z0], M.black, [-s, 0, 0]);
      b.quad([-x0, fy0, z0], [x0, fy0, z0], [x1, fy0, z1], [-x1, fy0, z1], M.black, [0, 1, 0]);
    }
    for (const [ring, dir] of [[rings[0], 1], [rings[last], -1]]) for (let j = 11; j < 17; j++) {
      const p = ringPt(ring, j, N, c.e, 0.93), q = ringPt(ring, j + 1, N, c.e, 0.93);
      b.quad([p[0], p[1], ring.z], [q[0], q[1], ring.z], [q[0], fy0, ring.z], [p[0], fy0, ring.z], M.black, [0, 0, dir]);
    }
    // salpicadero con visera de instrumentos y volante
    b.box(2 * E[0][0] - 0.02, 0.2, 0.3, 0, yd - 0.09, zd + 0.13, M.black);
    b.box(0.36, 0.06, 0.2, dx, yd + 0.03, zd + 0.16, M.black, 0.2);
    b.box(0.5, 0.012, 0.26, -dx, yd + 0.013, zd + 0.13, M.accent);
    const zs = ze - 0.56, yb = fy0 + 0.44, hy = fy0 + 0.25;      // asiento, respaldo y cadera del conductor
    const wc = [dx, hy + 0.365, zs - 0.35], swm = new THREE.Matrix4().makeRotationX(-0.5).setPosition(wc[0], wc[1], wc[2]);
    b.add(new THREE.TorusGeometry(0.165, 0.017, 6, 22), M.black, swm);
    b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10).rotateX(Math.PI / 2), M.chrome, swm);
    for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) b.add(new THREE.BoxGeometry(0.02, 0.15, 0.01).translate(0, 0.08, 0).rotateZ(a), M.chrome, swm);
    b.limb([dx, yd - 0.1, zd + 0.2], wc, 0.02, 0.02, M.black, 6);
    // asientos con reposacabezas y arcos de seguridad detrás
    for (const x of [dx, -dx]) {
      b.box(0.46, 0.11, 0.5, x, fy0 + 0.12, zs, M.black);
      b.box(0.3, 0.02, 0.4, x, fy0 + 0.18, zs - 0.02, M.accent);
      b.box(0.46, 0.6, 0.11, x, yb, zs + 0.3, M.black, 0.22);
      b.box(0.3, 0.42, 0.02, x, yb + 0.02, zs + 0.24, M.accent, 0.22);
      b.box(0.26, 0.17, 0.09, x, yb + 0.39, zs + 0.387, M.black, 0.22);
      const hoop = []; for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI; hoop.push([x + Math.cos(a) * 0.2, E[last][1] - 0.05 + Math.sin(a) * 0.4, ze - 0.07]); }
      b.tube(hoop, 0.022, M.chrome, 6);
    }
    b.box(0.2, 0.16, 0.5, 0, fy0 + 0.08, zs - 0.1, M.black);      // túnel central
    const ty = bodyY(ze + 0.15, 0);
    b.add(loft(sect([[ze + 0.02, 0.6 * hw, ty - 0.04, ty + 0.045], [ze + 0.16, 0.66 * hw, ty - 0.04, ty + 0.08], [ze + 0.32, 0.6 * hw, ty - 0.04, ty + 0.035]]), 14, 0.45, 0.92)[0], M.black);
    // parabrisas: el paño delantero del habitáculo, con marco cromado
    const off = (j) => Math.abs(((j + 0.5) / N) * Math.PI * 2 - Math.PI), ws = c.cab.slice(0, 2);
    const g = loft(ws, N, c.ce, 0.8, (k, j) => (k === 0 && off(j) < 1.12 ? 1 : 2));
    if (g[1]) b.add(g[1], M.glass);
    const fr = [[...ringPt(ws[0], 9, N, c.ce, 0.8), ws[0].z]];
    for (let j = 9; j <= 19; j += 2) fr.push([...ringPt(ws[1], j, N, c.ce, 0.8), ws[1].z]);
    fr.push([...ringPt(ws[0], 19, N, c.ce, 0.8), ws[0].z]);
    b.tube(fr, 0.02, M.chrome, 6);
    // conductor: los ojos van dentro del casco, cuyas caras no se ven desde dentro
    const eye = driver(b, dx, [hy, zs + 0.07], [hy + 0.47, zs + 0.17], [hy + 0.685, zs + 0.15], (s) => [dx + s * 0.15, wc[1] + 0.03, wc[2] + 0.02], zd + 0.2);
    out.pov = { eye: [eye[0], eye[1] - 0.04, eye[2]], type: 'own', wheel: null, wheelR: 0, pitch: 0.1 };
  }
  return out;
}

// ───────── Prototipo de resistencia: casco bajo, cabina en burbuja, pasos de rueda carenados, aleta dorsal y alerón ancho ─────────
function buildProto(sh) {
  const { L, W, H, clear: cl, nose } = sh, hl = L / 2, hw = W / 2, b = new Builder(), r = sh.wheelR, ww = 0.3, e = 0.4;
  const zf = -hl + 0.2 * L, zr = hl - 0.2 * L, wx = hw - ww / 2, xc = wx - 0.067, ft = 2 * r + 0.07;
  // casco: morro en cuña entre los pasos de rueda, pontones bajos y zaga
  const body = sect([[-1, 0.42, cl + 0.07, nose - 0.08], [-0.97, 0.78, cl + 0.02, nose - 0.02], [-0.8, 0.9, cl, nose + 0.06], [-0.4, 0.9, cl, 0.44], [0, 0.9, cl, 0.5],
    [0.45, 0.9, cl, 0.54], [0.85, 0.9, cl, 0.52], [0.975, 0.9, cl + 0.05, 0.48], [1, 0.86, cl + 0.12, 0.44]], hl, hw);
  b.add(loft(body, 24, e, 0.92)[0], M.paint);
  const bodyY = surface(body, e, 0.92), sideX = flank(body, e, 0.92);
  // pasos de rueda carenados: cuatro cuerpos que suben por encima del casco
  const pod = (rows) => { for (const s of [-1, 1]) b.add(loft(sect(rows), 14, 0.45, 0.86)[0].translate(s * xc, 0, 0), M.paint); };
  pod([[zf - 0.78, 0.1, cl + 0.12, nose + 0.02], [zf - 0.5, 0.185, cl + 0.04, ft - 0.16], [zf - 0.1, 0.2, cl, ft], [zf + 0.3, 0.2, cl, ft - 0.03], [zf + 0.75, 0.17, cl, 0.56], [zf + 1.15, 0.1, cl + 0.04, 0.44]]);
  pod([[zr - 1.2, 0.1, cl + 0.04, 0.5], [zr - 0.7, 0.18, cl, 0.66], [zr - 0.15, 0.2, cl, ft + 0.02], [zr + 0.35, 0.2, cl, ft], [hl - 0.05, 0.19, cl + 0.06, ft - 0.1], [hl, 0.17, cl + 0.14, ft - 0.16]]);
  const wheels = [[-wx, r, zf], [wx, r, zf], [-wx, r, zr], [wx, r, zr]];
  for (const [x, , z] of wheels) b.add(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.3, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(x - Math.sign(x) * 0.007, r - 0.03, z), M.black);
  // cabina en burbuja que se prolonga en la cubierta del motor
  const can = sect([[-0.5, 0.2, 0.3, 0.4], [-0.3, 0.33, 0.36, 0.8], [-0.02, 0.385, 0.42, H], [0.2, 0.36, 0.44, H - 0.03], [0.6, 0.2, 0.46, 0.7], [0.9, 0.1, 0.46, 0.56]], hl, 1);
  const NC = 22, off = (j) => Math.abs(((j + 0.5) / NC) * Math.PI * 2 - Math.PI);
  const cg = loft(can, NC, 0.55, 0.72, (k, j) => ((k === 0 || k === 1) && off(j) < 1.2) || (k === 2 && off(j) > 0.62 && off(j) < 1.45) ? 1 : 0);
  b.add(cg[0], M.roof); if (cg[1]) b.add(cg[1], M.glass);
  const sc = loft(sect([[0.02, 0.1, H - 0.06, H + 0.07], [0.36, 0.12, H - 0.08, H + 0.075], [1.15, 0.06, 0.6, 0.76]]), 10, 0.6, 0.8, (k) => (k < 0 ? 1 : 0));
  b.add(sc[0], M.roof); if (sc[1]) b.add(sc[1], M.black);                                  // toma de aire del techo
  // aleta dorsal y alerón trasero a todo lo ancho, con las derivas apoyadas en los pasos de rueda
  b.plate([[0.5, 0.62], [0.85, H + 0.02], [hl - 0.42, H + 0.05], [hl - 0.22, H - 0.02], [hl - 0.2, 0.5]], 0.02, 0, M.paint);
  const wy = H + 0.03, zw = hl - 0.1, wwd = W * 0.96;
  b.box(wwd, 0.03, 0.36, 0, wy, zw, M.black, -0.1);
  b.box(wwd, 0.022, 0.13, 0, wy + 0.075, zw + 0.19, M.black, -0.5);
  b.box(wwd, 0.02, 0.016, 0, wy + 0.03, zw + 0.19, M.accent);
  for (const s of [-1, 1]) {
    b.plate([[zw - 0.22, wy + 0.08], [zw + 0.26, wy + 0.13], [zw + 0.26, ft - 0.2], [zw - 0.1, ft - 0.14]], 0.022, s * wwd / 2, M.paint);
    b.plate([[zw - 0.22, wy + 0.08], [zw + 0.26, wy + 0.13], [zw + 0.26, wy + 0.06], [zw - 0.22, wy + 0.01]], 0.028, s * wwd / 2, M.accent);
    b.box(0.03, 0.26, 0.02, s * wwd / 2, wy - 0.1, zw + 0.302, M.tail);
    // luces: faros en el frente de los pasos de rueda y pilotos verticales en su remate
    b.box(0.17, 0.03, 0.2, s * xc, (nose + ft) / 2 - 0.05, zf - 0.64, M.head, -0.78);
    b.box(0.05, 0.2, 0.04, s * xc, ft - 0.3, hl + 0.002, M.tail);
    // retrovisores sobre los pasos delanteros
    b.limb([s * (xc - 0.06), ft - 0.04, zf + 0.2], [s * (xc - 0.04), ft + 0.08, zf + 0.22], 0.012, 0.012, M.black, 5);
    b.box(0.17, 0.085, 0.075, s * (xc - 0.02), ft + 0.11, zf + 0.22, M.paint);
    b.add(new THREE.PlaneGeometry(0.14, 0.062).translate(s * (xc - 0.02), ft + 0.11, zf + 0.259), M.chrome);
    // tomas de los pontones, franja y derivas del morro
    b.box(0.06, 0.2, 0.5, s * (hw * 0.9 - 0.02), cl + 0.26, 0.06 * hl, M.black);
    b.side(s, -0.1 * hl, 0.1 * hl + 0.3, cl + 0.07, cl + 0.11, sideX, M.accent, 0.012);
    b.box(0.02, 0.1, 0.4, s * W * 0.5, cl + 0.035, -hl + 0.16, M.accent);
    b.box(0.2, 0.016, 0.18, s * hw * 0.74, cl + 0.2, -hl + 0.2, M.black, 0.3);
  }
  b.ribbon(-0.08, 0.08, -hl * 0.985, can[0].z - 0.04, bodyY, M.accent);
  // frente, fondo y zaga: toma del morro, divisor, difusor, luz de lluvia, matrícula y escapes
  b.box(hw * 0.74, 0.07, 0.04, 0, cl + 0.12, -hl - 0.002, M.black);
  b.box(W, 0.022, 0.44, 0, cl - 0.012, -hl + 0.16, M.black);
  b.box(W * 0.8, 0.03, 0.5, 0, cl + 0.075, hl - 0.13, M.black, -0.24);
  for (let k = 0; k < 7; k++) b.box(0.02, 0.15, 0.46, lerp(-0.38, 0.38, k / 6) * W, cl + 0.1, hl - 0.09, M.black, -0.24);
  b.box(0.08, 0.1, 0.03, 0, cl + 0.2, hl + 0.01, M.tail);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.37, hl + 0.004), M.plate);
  const ex = [-0.3, 0.3];
  for (const x of ex) {
    b.cyl(0.05, 0.05, 0.16, x, 0.34, hl - 0.03, M.chrome, 'z', 12);
    b.disc(0.04, x, 0.34, hl + 0.051, M.black, 'z+', 12);
  }
  const eye = [-0.16, H - 0.19, -0.1];
  return { geo: b.build(), kind: 'car', wheels, frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1.12,
    dims: { L, W, H }, exhaust: ex.map((x) => [x, 0.34, hl + 0.1]), flame: 1.2, hover: 0, glow: [],
    pov: { eye, type: 'wheel', wheel: [eye[0], eye[1] - 0.28, eye[2] - 0.42], wheelR: 0.15, pitch: 0 } };
}

// ───────── Monoplaza de óvalo: morro afilado, pantalla envolvente sobre el piloto, alerones pequeños y defensas tras las ruedas traseras ─────────
function buildOval(sh) {
  const b = new Builder(), r = 0.34, ww = 0.3, zf = -1.5, zr = 1.62, xf = 0.8, xr = 0.78;
  const mono = sect([[-2.52, 0.045, 0.2, 0.26], [-2.1, 0.08, 0.19, 0.32], [-1.5, 0.15, 0.15, 0.45], [-0.9, 0.26, 0.1, 0.57], [-0.3, 0.31, 0.08, 0.61], [0.45, 0.32, 0.08, 0.64], [1.2, 0.25, 0.1, 0.5], [1.9, 0.15, 0.14, 0.38], [2.38, 0.08, 0.2, 0.32]]);
  b.add(loft(mono, 18, 0.62, 0.8)[0], M.paint);
  const my = surface(mono, 0.62, 0.8);
  for (const [x0, x1] of [[-0.085, -0.03], [0.03, 0.085]]) b.ribbon(x0, x1, -2.48, -0.66, my, M.accent, 0.006);
  b.box(1.56, 0.03, 3.1, 0, 0.065, 0.3, M.black);                        // fondo plano
  // habitáculo y casco del piloto
  b.box(0.36, 0.05, 0.62, 0, 0.6, -0.18, M.black);
  b.sph(0.125, 0, 0.72, -0.06, M.accent, 1, 1, 1.1);
  b.add(new THREE.SphereGeometry(0.128, 12, 8, Math.PI * 1.5 - 0.9, 1.8, 1.1, 0.55).scale(1, 1, 1.1).translate(0, 0.72, -0.06), M.glass);
  // pantalla envolvente: vidrio apoyado en el casco, aro superior y tirantes hasta el arco de seguridad
  const base = (a) => { const x = Math.sin(a) * 0.27, z = -0.1 - Math.cos(a) * 0.46; return [x, my(z, x) - 0.015, z]; };
  const rim = (a) => [Math.sin(a) * 0.235, 0.93 - 0.012 * (1 - Math.cos(a)), 0.03 - Math.cos(a) * 0.41];
  b.patch((u, v) => { const a = lerp(-1.8, 1.8, u), p = base(a), q = rim(a); return p.map((w, i) => lerp(w, q[i], v)); }, 18, 3, M.glass, [0, 0.3, -1]);
  const hoop = []; for (let k = 0; k <= 12; k++) hoop.push(rim(lerp(-1.8, 1.8, k / 12)));
  b.tube(hoop, 0.015, M.black, 6);
  for (const s of [-1, 1]) b.limb(rim(s * 1.8), [s * 0.09, 0.94, 0.32], 0.015, 0.015, M.black, 6);
  b.limb([0, my(-1.0, 0) - 0.01, -1.0], [0, my(-0.56, 0) + 0.035, -0.56], 0.012, 0.03, M.black, 6);      // quilla delante de la pantalla
  // toma de aire sobre el piloto y cubierta del motor
  const air = sect([[0.16, 0.1, 0.6, 0.99], [0.5, 0.13, 0.58, 0.97], [1.25, 0.09, 0.44, 0.7], [1.95, 0.04, 0.33, 0.42]]);
  const ag = loft(air, 12, 0.7, 0.8, (k) => (k < 0 ? 1 : 0));
  b.add(ag[0], M.roof); if (ag[1]) b.add(ag[1], M.black);
  for (const s of [-1, 1]) {
    // pontones cortos, rampas ante las ruedas traseras y defensas detrás
    const pod = loft(sect([[-0.35, 0.16, 0.14, 0.46], [0.15, 0.23, 0.1, 0.5], [0.9, 0.22, 0.1, 0.4], [1.42, 0.14, 0.1, 0.3], [1.78, 0.06, 0.12, 0.22]]), 12, 0.5, 0.85, (k) => (k < 0 ? 1 : 0));
    b.add(pod[0].translate(s * 0.5, 0, 0), M.paint); if (pod[1]) b.add(pod[1].translate(s * 0.5, 0, 0), M.black);
    b.box(0.02, 0.18, 0.46, s * 0.735, 0.31, 0.2, M.accent);
    b.box(0.3, 0.02, 0.3, s * xr, 0.19, zr - 0.52, M.paint, -0.5);
    b.add(loft(sect([[zr + 0.4, 0.15, 0.12, 0.34], [zr + 0.62, 0.17, 0.1, 0.42], [zr + 0.86, 0.13, 0.12, 0.38]]), 10, 0.5, 0.85)[0].translate(s * xr, 0, 0), M.paint);
    b.box(0.13, 0.04, 0.02, s * xr, 0.29, zr + 0.865, M.tail);
    b.limb([s * 0.1, 0.3, zr + 0.46], [s * (xr - 0.14), 0.27, zr + 0.6], 0.016, 0.016, M.black, 5);
    // retrovisores
    b.limb([s * 0.27, 0.59, -0.56], [s * 0.41, 0.63, -0.54], 0.012, 0.012, M.black, 4);
    b.box(0.13, 0.06, 0.04, s * 0.46, 0.64, -0.54, M.paint);
    // suspensión
    for (const [z, x, y] of [[zf, xf, 0.47], [zr, xr, 0.42]]) {
      b.limb([s * 0.15, y - 0.06, z - 0.22], [s * (x - 0.14), 0.43, z], 0.014, 0.014, M.black, 4);
      b.limb([s * 0.15, y - 0.06, z + 0.2], [s * (x - 0.14), 0.43, z], 0.014, 0.014, M.black, 4);
      b.limb([s * 0.15, 0.2, z - 0.2], [s * (x - 0.14), 0.25, z], 0.014, 0.014, M.black, 4);
      b.limb([s * 0.15, 0.2, z + 0.22], [s * (x - 0.14), 0.25, z], 0.014, 0.014, M.black, 4);
      b.limb([s * 0.14, y - 0.02, z + 0.04], [s * (x - 0.14), 0.27, z + 0.02], 0.012, 0.012, M.chrome, 4);
    }
    // derivas de los alerones, soportes y pilotos
    b.plate([[-2.5, 0.25], [-2.2, 0.28], [-2.2, 0.08], [-2.52, 0.08]], 0.02, s * 0.87, M.accent);
    b.limb([s * 0.05, 0.25, -2.36], [s * 0.07, 0.17, -2.36], 0.014, 0.014, M.black, 4);
    b.plate([[2.08, 0.8], [2.52, 0.8], [2.52, 0.44], [2.14, 0.44]], 0.02, s * 0.58, M.accent);
    b.limb([s * 0.06, 0.36, 2.02], [s * 0.06, 0.73, 2.26], 0.014, 0.014, M.black, 4);
    b.box(0.03, 0.1, 0.02, s * 0.58, 0.56, 2.522, M.tail);
  }
  // alerones de óvalo: un plano delantero y otro trasero, bajos y con poca cuerda
  b.box(1.74, 0.022, 0.26, 0, 0.16, -2.36, M.paint, 0.1);
  b.box(1.74, 0.014, 0.03, 0, 0.19, -2.235, M.accent);
  b.box(1.16, 0.026, 0.3, 0, 0.74, 2.3, M.paint, -0.07);
  b.box(1.16, 0.035, 0.014, 0, 0.77, 2.452, M.black);
  b.box(1.1, 0.02, 0.14, 0, 0.46, 2.4, M.black, -0.15);
  b.box(0.9, 0.03, 0.44, 0, 0.15, 2.2, M.black, -0.28);                   // difusor
  b.box(0.07, 0.1, 0.03, 0, 0.28, 2.39, M.tail);                          // luz de lluvia
  const ex = [-0.1, 0.1];
  for (const x of ex) {
    b.cyl(0.042, 0.05, 0.26, x, 0.4, 2.2, M.chrome, 'z', 10);
    b.disc(0.04, x, 0.4, 2.331, M.black, 'z+', 10);
  }
  return { geo: b.build(), kind: 'f1', wheels: [[-xf, r, zf], [xf, r, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'f1', rearScale: 1.25,
    dims: { L: 5.06, W: 1.9, H: 1.0 }, exhaust: ex.map((x) => [x, 0.4, 2.4]), flame: 1.4, hover: 0, glow: [],
    // ojos dentro del casco, bajo el aro de la pantalla (el vidrio no se ve desde dentro)
    pov: { eye: [0, 0.78, -0.08], type: 'wheel', wheel: [0, 0.59, -0.4], wheelR: 0.13, pitch: 0 } };
}

// ───────── LEYENDAS: seis arquetipos históricos genéricos (silueta y época; sin marcas, emblemas ni decoraciones reales) ─────────
// pionero (turismo de los años 10), plata (monoplaza de gran premio de los 50), recluta (todoterreno militar de los 40) y
// burbuja (microcoche de los 50) tienen constructor propio; gaviota (cupé de acero de los 80) y grupob (rally de los 80)
// salen de buildCar con un equipamiento aparte (legendKit, opción legend de la forma).

// Rueda de época hecha aparte: el juego usa wheelGeo si el modelo la trae. o.tyre = altura del flanco · o.round: neumático
// de perfil redondo · o.spokes: n radios en relieve con aro y buje (van sin uv: toman el color liso de la llanta, que en la
// textura 'wire' es la esquina clara) · o.wire: disco con la textura de la llanta y tuerca central de aletas ·
// por defecto, disco de chapa del color de la carrocería con sus tuercas.
function legendWheel(r, ww, o) {
  const b = new Builder(), h = ww / 2, ri = r - o.tyre, bare = (g) => { g.deleteAttribute('uv'); return g; };
  b.add(lathe(o.round
    ? [[ri, -h * 0.72], [r * 0.94, -h], [r * 0.985, -h * 0.55], [r, 0], [r * 0.985, h * 0.55], [r * 0.94, h], [ri, h * 0.72]]
    : [[ri, -h + 0.02], [ri + 0.014, -h], [r - 0.04, -h], [r, -h + 0.04], [r, h - 0.04], [r - 0.04, h], [ri + 0.014, h], [ri, h - 0.02]], 24), M.tire);
  if (o.spokes) {
    const w = h * 0.7;
    b.add(bare(lathe([[ri - 0.035, -w * 0.8], [ri + 0.004, -w], [ri + 0.004, w], [ri - 0.035, w * 0.8], [ri - 0.035, -w * 0.8]], 24)), M.rim);
    for (let k = 0; k < o.spokes; k++) b.add(bare(new THREE.CylinderGeometry(0.013, 0.02, ri - 0.08, 5, 1, true).translate(0, (ri + 0.02) / 2, 0).rotateX((k / o.spokes) * Math.PI * 2)), M.rim);
    b.add(bare(new THREE.CylinderGeometry(0.06, 0.06, ww + 0.04, 10).rotateZ(Math.PI / 2)), M.rim);
    for (const s of [-1, 1]) b.cyl(0.032, 0.032, 0.03, s * (h + 0.035), 0, 0, M.accent, 'x', 8);
  } else if (o.wire) {
    const off = h * 0.72 - 0.006;
    for (const s of [-1, 1]) {
      b.add(new THREE.CircleGeometry(ri + 0.006, 24).rotateY(s * Math.PI / 2).translate(s * off, 0, 0), M.rim);
      b.cyl(s > 0 ? 0.045 : 0.024, s > 0 ? 0.024 : 0.045, 0.05, s * (off + 0.025), 0, 0, M.chrome, 'x', 10);
      b.box(0.014, 0.16, 0.03, s * (off + 0.04), 0, 0, M.chrome);
    }
  } else {
    const off = h - 0.035;
    for (const s of [-1, 1]) {
      b.add(bare(new THREE.CircleGeometry(ri + 0.006, 24).rotateY(s * Math.PI / 2).translate(s * off, 0, 0)), M.paint);
      b.add(bare(new THREE.RingGeometry(ri * 0.52, ri * 0.6, 20).rotateY(s * Math.PI / 2).translate(s * (off + 0.003), 0, 0)), M.black);
      b.add(bare(new THREE.CylinderGeometry(0.05, 0.065, 0.05, 10).rotateZ(-s * Math.PI / 2).translate(s * (off + 0.025), 0, 0)), M.paint);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; b.box(0.02, 0.026, 0.026, s * (off + 0.008), Math.cos(a) * ri * 0.36, Math.sin(a) * ri * 0.36, M.black, a); }
    }
  }
  return b.build();
}

// Interior de un hueco abierto con openPit en un casco de 28 puntos por anillo: paredes, suelo (a la altura fy0) y testeros
function pitInside(b, body, pit, e, tw, fy0) {
  const rings = body.slice(pit.i0, pit.i1 + 1), last = rings.length - 1, N = 28, E = rings.map((s) => ringPt(s, 11, N, e, tw));
  for (let k = 0; k < last; k++) {
    const z0 = rings[k].z, z1 = rings[k + 1].z, [x0, y0] = E[k], [x1, y1] = E[k + 1];
    for (const s of [-1, 1]) b.quad([s * x0, y0, z0], [s * x1, y1, z1], [s * x1, fy0, z1], [s * x0, fy0, z0], M.black, [-s, 0, 0]);
    b.quad([-x0, fy0, z0], [x0, fy0, z0], [x1, fy0, z1], [-x1, fy0, z1], M.black, [0, 1, 0]);
  }
  for (const [ring, dir] of [[rings[0], 1], [rings[last], -1]]) for (let j = 11; j < 17; j++) {
    const p = ringPt(ring, j, N, e, tw), q = ringPt(ring, j + 1, N, e, tw);
    b.quad([p[0], p[1], ring.z], [q[0], q[1], ring.z], [q[0], fy0, ring.z], [p[0], fy0, ring.z], M.black, [0, 0, dir]);
  }
}

// Conductor de época de un coche abierto: como driver(), pero con la cabeza a elegir. hat: 'cap' (gorra de visera, del color
// de la capota), 'bowl' (casco de media bola de los 50, tercer color) o 'steel' (casco de acero, del color de la carrocería);
// gafas en los tres. Devuelve los ojos, dentro de la cabeza (sus caras no se ven desde dentro).
function chauffeur(b, x, [py, pz], [sy, sz], [hy, hz], hands, zk, hat) {
  const d = new THREE.Vector3(0, sy - py, sz - pz), len = d.length();
  const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).setPosition(x, (py + sy) / 2, (pz + sz) / 2);
  b.add(new THREE.CylinderGeometry(0.135, 0.125, len + 0.06, 12).scale(1.5, 1, 1), M.black, m);
  b.limb([x, sy, sz], [x, hy - 0.08, hz + 0.02], 0.06, 0.06, M.black, 8);
  b.sph(0.118, x, hy, hz, M.black, 0.95, 1, 1.08);
  b.add(new THREE.SphereGeometry(0.122, 12, 3, Math.PI * 1.5 - 0.85, 1.7, 1.2, 0.36).scale(0.95, 1, 1.08).translate(x, hy, hz), M.glass);      // gafas
  const dome = (rad, th, mi, kx, ky, kz) => b.add(new THREE.SphereGeometry(rad, 14, 6, 0, Math.PI * 2, 0, th).scale(kx, ky, kz).translate(x, hy + 0.008, hz), mi);
  if (hat === 'cap') { dome(0.127, 1.12, M.roof, 0.97, 0.88, 1.12); b.box(0.15, 0.012, 0.06, x, hy + 0.062, hz - 0.155, M.roof, -0.2); }
  else if (hat === 'bowl') dome(0.13, 1.18, M.roof, 0.96, 1, 1.1);
  else dome(0.145, 1.3, M.paint, 1.02, 0.94, 1.14);
  const ball = (r, p) => b.add(new THREE.SphereGeometry(r, 8, 6).translate(p[0], p[1], p[2]), M.black);
  for (const s of [-1, 1]) {
    const sh0 = [x + s * 0.21, sy - 0.03, sz], hand = hands(s), el = joint(sh0, hand, 0.31, 0.3, [s * 0.8, -0.6, 0.2]);
    ball(0.085, sh0); ball(0.056, el); ball(0.05, hand);
    b.limb(sh0, el, 0.068, 0.055, M.black, 8); b.limb(el, hand, 0.055, 0.042, M.black, 8);
    b.limb([x + s * 0.1, py, pz - 0.02], [x + s * 0.13, py - 0.03, zk], 0.095, 0.075, M.black, 8);
  }
  return [x, hy + 0.02, hz - 0.07];
}

// Guardabarros curvo sobre una rueda en x: arco de a0 a a1 (0 = arriba, positivo hacia la zaga), con las dos caras
function mudguard(b, x, zc, yc, R, w, a0, a1, mi) {
  const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 0.2)), am = (a0 + a1) / 2;
  const f = (off) => (u, v) => { const a = lerp(a0, a1, u), k = 2 * v - 1, rr = R + off - 0.025 * k * k; return [x + k * w / 2, yc + Math.cos(a) * rr, zc + Math.sin(a) * rr]; };
  b.patch(f(0.014), n, 4, mi, [0, Math.cos(am), Math.sin(am)]);
  b.patch(f(0), n, 4, mi, [0, -Math.cos(am), -Math.sin(am)]);
}

// ───────── Pionero: turismo de los años 10. Alto y estrecho, radiador de latón, aletas separadas, estribos y capota de lona ─────────
function buildPionero(sh) {
  const b = new Builder(), r = 0.38, ww = 0.085, zf = -1.2, zr = 1.26, wx = 0.7, e = 0.3, tw = 0.96, dx = -0.28;
  // bastidor, ejes, ballestas transversales, transmisión y manivela de arranque
  for (const s of [-1, 1]) {
    b.box(0.055, 0.09, 3.0, s * 0.33, 0.55, 0.05, M.black);
    for (const z of [zf, zr]) b.limb([s * 0.56, r + 0.05, z], [0, 0.56, z], 0.02, 0.02, M.black, 5);
  }
  b.limb([-wx, r, zf], [wx, r, zf], 0.026, 0.026, M.black, 6);
  b.limb([-wx, r, zr], [wx, r, zr], 0.034, 0.034, M.black, 6);
  b.sph(0.12, 0, r, zr, M.black);
  b.limb([0, r, zr], [0, 0.5, 0.2], 0.03, 0.03, M.black, 6);
  b.tube([[0, 0.5, -1.4], [0, 0.5, -1.53], [0.09, 0.42, -1.53]], 0.012, M.chrome, 5);
  // radiador de latón con su tapón y capó de dos aguas con rejillas
  const rad = loft(sect([[-1.45, 0.25, 0.62, 1.16], [-1.33, 0.25, 0.62, 1.16]]), 16, 0.28, 0.92, (k) => (k < 0 ? 1 : 0));
  b.add(rad[0], M.accent); b.add(rad[1], M.black);                                    // el frente es el panal; el marco va encima
  for (const y of [0.65, 1.13]) b.box(0.5, 0.06, 0.02, 0, y, -1.452, M.accent);
  for (const s of [-1, 1]) b.box(0.05, 0.5, 0.02, s * 0.222, 0.89, -1.452, M.accent);
  b.cyl(0.035, 0.028, 0.05, 0, 1.185, -1.39, M.accent, 'y', 8);
  const hood = sect([[-1.33, 0.245, 0.63, 1.15], [-0.6, 0.37, 0.61, 1.2]]), hY = surface(hood, 0.3, 0.9), hX = flank(hood, 0.3, 0.9);
  b.add(loft(hood, 16, 0.3, 0.9)[0], M.paint);
  b.ribbon(-0.01, 0.01, -1.32, -0.61, hY, M.accent, 0.004, 1);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) b.side(s, -1.2 + k * 0.09, -1.18 + k * 0.09, 0.76, 1.0, hX, M.black, 0.004);
  // carrocería abierta de dos filas de asientos
  const body = sect([[-0.6, 0.4, 0.6, 1.2], [-0.32, 0.56, 0.6, 1.13], [0.3, 0.62, 0.6, 1.1], [0.9, 0.64, 0.6, 1.12], [1.42, 0.62, 0.62, 1.2], [1.52, 0.55, 0.7, 1.18]]);
  const pit = openPit(body, -0.36, 1.36), sX = flank(body, e, tw);
  b.add(loft(body, 28, e, tw, pit.slot)[0], M.paint);
  pitInside(b, body, pit, e, tw, 0.66);
  for (const s of [-1, 1]) {
    for (const z of [-0.22, 0.34, 0.56, 1.0]) b.side(s, z - 0.006, z + 0.006, 0.66, 1.07, sX, M.black, 0.004);      // juntas de las puertas
    b.side(s, -0.52, 1.46, 0.985, 1.0, sX, M.accent, 0.005);
  }
  for (const [z, w] of [[0.1, 0.94], [0.98, 1.0]]) {      // bancos corridos
    b.box(w, 0.16, 0.44, 0, 0.9, z, M.black);
    b.box(w + 0.04, 0.5, 0.1, 0, 1.18, z + 0.27, M.black, 0.14);
  }
  // volante casi horizontal al final de una columna larga
  const wc = [dx, 1.26, -0.1], swm = new THREE.Matrix4().makeRotationX(-1.0).setPosition(wc[0], wc[1], wc[2]);
  b.add(new THREE.TorusGeometry(0.2, 0.014, 6, 22), M.black, swm);
  for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(0.014, 0.19, 0.008).translate(0, 0.1, 0).rotateZ(k * Math.PI / 2 + Math.PI / 4), M.accent, swm);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8).rotateX(Math.PI / 2), M.accent, swm);
  b.limb([dx, wc[1] - 0.5, wc[2] - 0.32], wc, 0.016, 0.016, M.black, 6);
  // parabrisas vertical de dos hojas con marco y tirantes de latón
  const wA = [0.47, 1.17, -0.5], wB = [0.47, 1.8, -0.44], wM = wA.map((v, i) => lerp(v, wB[i], 0.3));
  for (const [p, q] of [[wA, wM], [wM, wB]]) b.quad([-p[0], p[1] + 0.02, p[2]], [p[0], p[1] + 0.02, p[2]], [q[0], q[1] - 0.02, q[2]], [-q[0], q[1] - 0.02, q[2]], M.glass, [0, 0.1, -1]);
  for (const p of [wA, wM, wB]) b.limb([-p[0], p[1], p[2]], p, 0.014, 0.014, M.accent, 5);
  for (const s of [-1, 1]) {
    b.limb([s * wA[0], 1.1, wA[2]], [s * wB[0], wB[1], wB[2]], 0.016, 0.016, M.accent, 5);
    b.limb([s * 0.47, 1.48, -0.47], [s * 0.3, 1.17, -1.25], 0.007, 0.007, M.accent, 4);
  }
  // capota de lona: techo, trasera con ventanilla, costados traseros y varillas
  b.add(loft(sect([[-0.58, 0.58, 1.86, 1.9], [-0.3, 0.66, 1.87, 1.95], [0.6, 0.68, 1.88, 1.96], [1.4, 0.67, 1.86, 1.95], [1.6, 0.62, 1.8, 1.88]]), 16, 0.35, 0.9)[0], M.roof);
  b.quad([-0.6, 1.2, 1.5], [0.6, 1.2, 1.5], [0.62, 1.83, 1.6], [-0.62, 1.83, 1.6], M.roof, [0, 0, 1]);
  b.quad([-0.2, 1.48, 1.555], [0.2, 1.48, 1.555], [0.2, 1.64, 1.58], [-0.2, 1.64, 1.58], M.glass, [0, 0, 1]);
  for (const s of [-1, 1]) {
    b.quad([s * 0.66, 1.89, 0.85], [s * 0.62, 1.83, 1.6], [s * 0.6, 1.2, 1.5], [s * 0.63, 1.14, 1.25], M.roof, [s, 0, 0]);
    b.limb([s * 0.6, 1.1, 0.42], [s * 0.66, 1.9, 0.3], 0.012, 0.012, M.black, 4);
    b.limb([s * 0.47, 1.8, -0.44], [s * 0.57, 1.88, -0.56], 0.012, 0.012, M.black, 4);
    // aletas separadas, estribo, faldones que bajan de las aletas al estribo y delantal bajo la carrocería
    mudguard(b, s * wx, zf, r, 0.45, 0.22, -1.25, 1.0, M.black);
    mudguard(b, s * wx, zr, r, 0.45, 0.22, -1.05, 1.25, M.black);
    b.box(0.24, 0.03, 1.36, s * 0.7, 0.45, 0.05, M.black);
    const fa = [r + Math.cos(1.0) * 0.457, zf + Math.sin(1.0) * 0.457], ra = [r + Math.cos(1.05) * 0.457, zr - Math.sin(1.05) * 0.457];
    for (const [[y, z], zb] of [[fa, -0.63], [ra, 0.73]]) for (const up of [1, -1])
      b.quad([s * (wx - 0.11), y, z], [s * (wx + 0.11), y, z], [s * (wx + 0.11), 0.465, zb], [s * (wx - 0.11), 0.465, zb], M.black, [0, up, 0]);
    b.flat(s, -0.63, 0.73, 0.45, 0.63, 0.58, M.black);
    // faros y faroles de latón; pilotos traseros
    b.cyl(0.105, 0.07, 0.15, s * 0.42, 0.9, -1.42, M.accent, 'z', 14);
    b.disc(0.092, s * 0.42, 0.9, -1.496, M.head, 'z-', 14);
    b.limb([s * 0.42, 0.8, -1.4], [s * 0.33, 0.6, -1.4], 0.012, 0.012, M.accent, 4);
    b.box(0.07, 0.1, 0.07, s * 0.5, 1.2, -0.58, M.accent);
    b.face(-1, s * 0.5 - 0.024, s * 0.5 + 0.024, 1.165, 1.235, -0.616, M.head);
    b.cyl(0.02, 0.012, 0.03, s * 0.5, 1.265, -0.58, M.accent, 'y', 6);
    b.add(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12, 1, true).rotateX(Math.PI / 2).translate(s * 0.44, 0.84, 1.55), M.accent);   // aro de latón sin tapas: una tapa de acento taparía el piloto
    b.disc(0.08, s * 0.44, 0.84, 1.53, M.black, 'z+', 12);
    b.disc(0.072, s * 0.44, 0.84, 1.572, M.tail, 'z+', 12);
  }
  b.add(new THREE.PlaneGeometry(0.36, 0.115).translate(0, 0.79, 1.526), M.plate);
  b.cyl(0.055, 0.02, 0.2, dx - 0.26, 1.15, -0.44, M.accent, 'z', 8);      // bocina de pera
  b.sph(0.04, dx - 0.26, 1.15, -0.32, M.black);
  b.limb([-0.25, 0.44, 0.7], [-0.25, 0.42, 1.52], 0.024, 0.024, M.black, 6);
  const eye = chauffeur(b, dx, [1.06, 0.22], [1.5, 0.31], [1.72, 0.29], (s) => [dx + s * 0.19, wc[1] + 0.012, wc[2] + 0.01], -0.2, 'cap');
  return { geo: b.build(), kind: 'car', wheels: [[-wx, r, zf], [wx, r, zf], [-wx, r, zr], [wx, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: 1,
    wheelGeo: legendWheel(r, ww, { tyre: 0.06, round: 1, spokes: 12 }),
    dims: { L: 3.34, W: 1.64, H: 1.96 }, exhaust: [[-0.25, 0.42, 1.58]], flame: 0.8, hover: 0, glow: [],
    pov: { eye, type: 'own', wheel: null, wheelR: 0, pitch: 0.08 } };
}

// ───────── Plata: monoplaza de gran premio de los 50. Puro con el motor delante, boca ovalada, ruedas finas de radios y escapes laterales ─────────
function buildPlata(sh) {
  const b = new Builder(), r = 0.34, ww = 0.15, rs = 1.25, zf = -1.28, zr = 1.12, xf = 0.65, xr = 0.635, e = 0.78, tw = 0.86;
  const body = sect([[-2.0, 0.17, 0.37, 0.62], [-1.93, 0.225, 0.32, 0.68], [-1.5, 0.31, 0.25, 0.78], [-0.9, 0.365, 0.21, 0.84], [-0.2, 0.4, 0.2, 0.88], [0.5, 0.41, 0.2, 0.87],
    [1.05, 0.37, 0.21, 0.83], [1.55, 0.27, 0.27, 0.75], [1.86, 0.15, 0.36, 0.64], [1.95, 0.06, 0.45, 0.56]]);
  const pit = openPit(body, 0.04, 0.86), g = loft(body, 28, e, tw, (k, j) => (k < 0 ? 2 : pit.slot(k, j)));
  b.add(g[0], M.paint); b.add(g[2], M.black);
  const my = surface(body, e, tw), sX = flank(body, e, tw), topW = (z) => stAt(body, z).w * tw * 0.98;
  pitInside(b, body, pit, e, tw, 0.27);
  // boca ovalada con aro y rejilla
  b.add(new THREE.TorusGeometry(1, 0.09, 6, 20).scale(0.17, 0.125, 0.2).translate(0, 0.495, -2.0), M.chrome);
  for (let k = -2; k <= 2; k++) b.box(0.012, Math.sqrt(1 - (k * 0.3) ** 2) * 0.23, 0.012, k * 0.052, 0.495, -2.006, M.chrome);
  for (const k of [-1, 0, 1]) b.box(Math.sqrt(1 - (k * 0.45) ** 2) * 0.31, 0.012, 0.012, 0, 0.495 + k * 0.058, -2.008, M.chrome);
  // correas del capó, rejillas, dorsal del morro, carenado tras la cabeza y tapón de llenado
  for (const z of [-1.72, -0.42]) b.ribbon(-topW(z), topW(z), z - 0.022, z + 0.022, my, M.black, 0.006, 10);
  for (const [xa, xb] of [[-0.21, -0.09], [0.09, 0.21]]) for (let k = 0; k < 7; k++) b.ribbon(xa, xb, -1.2 + k * 0.1, -1.178 + k * 0.1, my, M.black, 0.005, 2);
  b.patch((u, v) => { const a = u * Math.PI * 2, x = Math.sin(a) * 0.15 * v, z = -1.47 + Math.cos(a) * 0.15 * v; return [x, my(z, x) + 0.007, z]; }, 20, 1, M.accent, [0, 1, 0]);
  digits(b, '8', (u, v) => { const x = (0.5 - u) * 0.13, z = -1.47 + (v - 0.5) * 0.2; return [x, my(z, x) + 0.013, z]; }, M.black, [0, 1, 0]);
  b.add(loft(sect([[0.84, 0.14, 0.78, 1.04], [1.05, 0.13, 0.78, 1.0], [1.5, 0.07, 0.72, 0.82], [1.75, 0.03, 0.64, 0.68]]), 12, 0.7, 0.8)[0], M.paint);
  b.cyl(0.04, 0.04, 0.03, 0.15, my(1.4, 0.15) + 0.01, 1.4, M.chrome, 'y', 10);
  // parabrisas bajo envolvente
  const scr = (a, v) => { const x = Math.sin(a) * lerp(0.31, 0.28, v), z = lerp(-0.02, 0.07, v) - Math.cos(a) * lerp(0.2, 0.17, v); return [x, v ? 1.03 - 0.03 * (1 - Math.cos(a)) : my(z, x) - 0.01, z]; };
  b.patch((u, v) => { const a = lerp(-1.25, 1.25, u), p = scr(a, 0), q = scr(a, 1); return p.map((w, i) => lerp(w, q[i], v)); }, 14, 2, M.glass, [0, 0.3, -1]);
  // volante grande de tres radios, respaldo y piloto con casco de media bola y gafas
  const wc = [0, 0.82, 0.22], swm = new THREE.Matrix4().makeRotationX(-0.35).setPosition(wc[0], wc[1], wc[2]);
  b.add(new THREE.TorusGeometry(0.18, 0.014, 6, 24), M.black, swm);
  for (const a of [0, 2.2, -2.2]) b.add(new THREE.BoxGeometry(0.02, 0.17, 0.006).translate(0, 0.09, 0).rotateZ(a + Math.PI), M.chrome, swm);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8).rotateX(Math.PI / 2), M.chrome, swm);
  b.limb([0, 0.75, -0.06], wc, 0.016, 0.016, M.black, 6);
  b.box(0.46, 0.5, 0.05, 0, 0.6, 0.83, M.black, 0.1);
  const eye = chauffeur(b, 0, [0.44, 0.66], [0.92, 0.76], [1.14, 0.73], (s) => [s * 0.17, wc[1] + 0.02, wc[2] + 0.02], 0.12, 'bowl');
  // escapes por el costado izquierdo: cuatro colectores y dos tubos largos con bocina
  const px = (z, y) => -(sX(z, y) + 0.04), ex = [];
  for (const [y, z1] of [[0.5, 1.0], [0.42, 1.08]]) {
    const pts = [-1.05, -0.4, 0.3, z1 - 0.2].map((z) => [px(z, y), y, z]), end = [pts[3][0], y, z1];
    b.tube(pts, 0.03, M.chrome, 6);
    b.limb(pts[3], end, 0.03, 0.042, M.chrome, 8);
    b.disc(0.036, end[0], y, z1 + 0.001, M.black, 'z+', 8);
    ex.push([end[0], y, z1 + 0.05]);
  }
  for (let k = 0; k < 4; k++) { const z = -1.22 + k * 0.16; b.limb([-(sX(z, 0.6) - 0.02), 0.6, z], [px(z + 0.2, 0.46), 0.46, z + 0.2], 0.018, 0.018, M.chrome, 5); }
  for (const s of [-1, 1]) {
    // dorsal en un círculo junto al puesto de conducción
    b.patch((u, v) => { const a = u * Math.PI * 2, z = 0.42 + Math.cos(a) * 0.14 * v, y = 0.66 + Math.sin(a) * 0.14 * v; return [s * (sX(z, y) + 0.006), y, z]; }, 20, 1, M.accent, [s, 0, 0]);
    digits(b, '8', (u, v) => { const z = 0.42 - s * (u - 0.5) * 0.12, y = 0.565 + v * 0.19; return [s * (sX(z, y) + 0.012), y, z]; }, M.black, [s, 0, 0]);
    // tambores de freno, trapecios delanteros, palieres y tirantes traseros
    for (const [z, x] of [[zf, xf], [zr, xr]]) b.cyl(0.19, 0.19, 0.07, s * (x - 0.13), r, z, M.black, 'x', 16);
    for (const dz of [-0.13, 0.13]) {
      b.limb([s * 0.27, 0.66, zf + dz], [s * (xf - 0.15), 0.5, zf], 0.013, 0.013, M.black, 4);
      b.limb([s * 0.25, 0.27, zf + dz], [s * (xf - 0.15), 0.2, zf], 0.013, 0.013, M.black, 4);
    }
    b.limb([s * (xf - 0.15), 0.18, zf], [s * (xf - 0.15), 0.52, zf], 0.018, 0.018, M.black, 5);
    b.limb([s * 0.2, 0.36, zf - 0.2], [s * (xf - 0.16), 0.34, zf - 0.12], 0.009, 0.009, M.chrome, 4);
    b.limb([s * 0.1, r, zr], [s * (xr - 0.15), r, zr], 0.02, 0.02, M.black, 5);
    b.limb([s * (xr - 0.16), r + 0.08, zr], [s * 0.36, 0.5, zr - 0.62], 0.012, 0.012, M.black, 4);
    b.limb([s * (xr - 0.16), r - 0.1, zr], [s * 0.34, 0.26, zr - 0.62], 0.012, 0.012, M.black, 4);
    // retrovisores redondos y pilotos en la punta de la cola
    b.limb([s * 0.33, 0.83, -0.02], [s * 0.44, 0.9, 0.0], 0.008, 0.008, M.chrome, 4);
    b.cyl(0.045, 0.045, 0.02, s * 0.46, 0.92, 0.0, M.chrome, 'z', 10);
    b.cyl(0.056, 0.056, 0.05, s * 0.12, 0.5, 1.9, M.chrome, 'z', 10);
    b.disc(0.048, s * 0.12, 0.5, 1.928, M.tail, 'z+', 10);
  }
  b.limb([-(xr - 0.16), r - 0.02, zr + 0.14], [xr - 0.16, r - 0.02, zr + 0.14], 0.022, 0.022, M.black, 5);      // tubo del eje trasero
  return { geo: b.build(), kind: 'f1', wheels: [[-xf, r, zf], [xf, r, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: rs,
    wheelGeo: legendWheel(r, ww, { tyre: 0.09, round: 1, wire: 1 }),
    dims: { L: 3.98, W: 2 * xr + ww * rs, H: 1.28 }, exhaust: ex, flame: 1.1, hover: 0, glow: [],
    pov: { eye, type: 'own', wheel: null, wheelR: 0, pitch: 0.07 } };
}

// ───────── Recluta: todoterreno militar abierto de los 40. Capó y aletas planos, parrilla de ranuras, parabrisas abatible, sin puertas ─────────
function buildRecluta(sh) {
  const b = new Builder(), r = 0.36, ww = 0.19, zf = -0.98, zr = 1.02, wx = 0.665, hw = 0.74, dx = -0.36;
  const wheel = legendWheel(r, ww, { tyre: 0.13 });
  // bastidor, ballestas, ejes con su diferencial y parachoques con las puntas pintadas
  for (const s of [-1, 1]) {
    b.box(0.07, 0.1, 3.06, s * 0.36, 0.5, -0.05, M.black);
    for (const z of [zf, zr]) b.box(0.06, 0.04, 0.86, s * 0.43, r + 0.1, z, M.black);
    b.box(0.2, 0.1, 0.064, s * 0.63, 0.55, -1.61, M.accent);
    b.box(0.3, 0.1, 0.06, s * 0.5, 0.5, 1.56, M.paint);
  }
  b.box(1.06, 0.1, 0.06, 0, 0.55, -1.61, M.paint);
  for (const z of [zf, zr]) { b.limb([-wx + 0.08, r, z], [wx - 0.08, r, z], 0.04, 0.04, M.black, 6); b.sph(0.12, z === zf ? 0.16 : 0, r, z, M.black, 1.1, 1, 1); }
  // frontal plano con ranuras verticales y faros redondos; capó plano
  b.box(1.04, 0.5, 0.04, 0, 0.83, -1.38, M.paint);
  for (let k = 0; k < 8; k++) b.box(0.032, 0.3, 0.02, (k - 3.5) * 0.064, 0.84, -1.395, M.black);
  const hood = sect([[-1.36, 0.5, 0.62, 1.07], [-0.44, 0.6, 0.62, 1.13]]), hY = surface(hood, 0.2, 0.97), hX = flank(hood, 0.2, 0.97);
  b.add(loft(hood, 16, 0.2, 0.97)[0], M.paint);
  b.ribbon(-0.008, 0.008, -1.34, -0.46, hY, M.black, 0.004, 1);
  for (const s of [-1, 1]) {
    b.cyl(0.095, 0.095, 0.03, s * 0.39, 0.88, -1.4, M.black, 'z', 14);
    b.disc(0.078, s * 0.39, 0.88, -1.416, M.head, 'z-', 14);
    b.box(0.02, 0.06, 0.05, s * (hX(-0.9, 0.86) + 0.008), 0.86, -0.9, M.black);
    // aletas planas: tabla horizontal, faldón delantero y bajada hacia el estribo
    b.box(0.31, 0.035, 0.8, s * 0.635, 0.83, -1.02, M.paint);
    b.box(0.31, 0.035, 0.25, s * 0.635, 0.765, -1.52, M.paint, -0.55);
    b.box(0.31, 0.035, 0.34, s * 0.635, 0.7, -0.5, M.paint, 0.75);
    // costados de la caja: zócalo, panel trasero más alto (el hueco hace de puerta), paso de rueda y su cajón interior
    b.plate([[-0.44, 0.8], [1.5, 0.8], [1.5, 0.48], [-0.44, 0.48]], 0.03, s * (hw - 0.015), M.paint);
    b.plate([[0.52, 1.04], [1.5, 1.04], [1.5, 0.8], [0.34, 0.8]], 0.03, s * (hw - 0.015), M.paint);
    b.box(0.3, 0.3, 0.86, s * 0.59, 0.66, zr, M.paint);
    b.add(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.3, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(s * (hw + 0.006 - 0.15), r - 0.03, zr), M.black);
    b.box(0.12, 0.09, 0.03, s * 0.64, 0.58, 1.525, M.tail);
  }
  // torpedo con salpicadero, trasera y suelo
  b.box(2 * hw, 0.52, 0.24, 0, 0.87, -0.32, M.paint);
  b.face(1, -0.66, 0.66, 0.84, 1.11, -0.198, M.black);
  b.box(2 * hw, 0.56, 0.03, 0, 0.76, 1.5, M.paint);
  b.box(2 * hw - 0.04, 0.03, 1.94, 0, 0.5, 0.53, M.black);
  // asientos de lona, banco trasero entre los pasos de rueda y capota enrollada
  for (const x of [dx, -dx]) {
    b.box(0.44, 0.2, 0.4, x, 0.61, 0.16, M.black);
    b.box(0.46, 0.09, 0.44, x, 0.75, 0.16, M.roof);
    b.box(0.46, 0.36, 0.06, x, 0.99, 0.42, M.roof, 0.14);
  }
  b.box(0.84, 0.3, 0.36, 0, 0.66, 1.12, M.black);
  b.box(0.84, 0.09, 0.4, 0, 0.84, 1.12, M.roof);
  b.box(0.84, 0.3, 0.06, 0, 1.03, 1.36, M.roof, 0.1);
  b.cyl(0.085, 0.085, 1.36, 0, 1.11, 1.46, M.roof, 'x', 10);
  // volante y parabrisas abatible de dos hojas
  const wc = [dx, 1.13, -0.02], swm = new THREE.Matrix4().makeRotationX(-0.7).setPosition(wc[0], wc[1], wc[2]);
  b.add(new THREE.TorusGeometry(0.19, 0.016, 6, 22), M.black, swm);
  for (const a of [0, 2.1, -2.1]) b.add(new THREE.BoxGeometry(0.018, 0.18, 0.008).translate(0, 0.095, 0).rotateZ(a + Math.PI), M.black, swm);
  b.limb([dx, 0.86, -0.34], wc, 0.018, 0.018, M.black, 6);
  const wA = [0.68, 1.14, -0.3], wB = [0.68, 1.72, -0.2];
  for (const s of [-1, 1]) {
    b.quad([s * 0.03, wA[1] + 0.03, wA[2]], [s * 0.65, wA[1] + 0.03, wA[2]], [s * 0.65, wB[1] - 0.03, wB[2]], [s * 0.03, wB[1] - 0.03, wB[2]], M.glass, [0, 0.1, -1]);
    b.limb([s * wA[0], wA[1], wA[2]], [s * wB[0], wB[1], wB[2]], 0.022, 0.022, M.paint, 6);
  }
  b.limb([-wA[0], wA[1], wA[2]], wA, 0.022, 0.022, M.paint, 6);
  b.limb([-wB[0], wB[1], wB[2]], wB, 0.022, 0.022, M.paint, 6);
  b.limb([0, wA[1], wA[2]], [0, wB[1], wB[2]], 0.014, 0.014, M.paint, 5);
  // zaga: rueda de repuesto, bidón con su cincha, pala en el costado y escape
  b.box(0.2, 0.2, 0.05, 0.2, 0.86, 1.53, M.black);
  b.merge(wheel.clone().rotateY(Math.PI / 2), 0.2, 0.86, 1.545 + ww / 2);
  b.box(0.34, 0.46, 0.15, -0.46, 0.86, 1.6, M.paint);
  b.box(0.36, 0.035, 0.16, -0.46, 0.86, 1.6, M.black);
  b.box(0.2, 0.025, 0.03, -0.46, 1.125, 1.6, M.black);
  b.cyl(0.03, 0.03, 0.05, -0.34, 1.11, 1.6, M.black, 'y', 8);
  b.limb([-hw - 0.02, 0.62, -0.36], [-hw - 0.02, 0.62, 0.3], 0.014, 0.014, M.roof, 5);
  b.box(0.02, 0.13, 0.2, -hw - 0.02, 0.62, 0.38, M.black);
  b.limb([0.5, 0.42, 0.9], [0.52, 0.4, 1.54], 0.025, 0.025, M.black, 6);
  const eye = chauffeur(b, dx, [0.85, 0.26], [1.29, 0.36], [1.51, 0.34], (s) => [dx + s * 0.18, wc[1] + 0.01, wc[2] + 0.012], -0.12, 'steel');
  return { geo: b.build(), kind: 'car', wheels: [[-wx, r, zf], [wx, r, zf], [-wx, r, zr], [wx, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    wheelGeo: wheel, dims: { L: 3.38, W: 1.58, H: 1.74 }, exhaust: [[0.52, 0.4, 1.6]], flame: 0.9, hover: 0, glow: [],
    pov: { eye, type: 'own', wheel: null, wheelR: 0, pitch: 0.08 } };
}

// ───────── Burbuja: microcoche de los 50. Huevo acristalado con la puerta en el frente y la vía trasera muy estrecha ─────────
function buildBurbuja(sh) {
  const b = new Builder(), r = 0.24, ww = 0.12, zf = -0.6, zr = 0.74, xf = 0.6, xr = 0.26, e = 0.5, tw = 0.9;
  const body = sect([[-1.12, 0.4, 0.34, 0.74], [-1.06, 0.56, 0.24, 0.84], [-0.8, 0.655, 0.18, 0.88], [-0.3, 0.67, 0.17, 0.9], [0.3, 0.6, 0.18, 0.9], [0.75, 0.46, 0.22, 0.86], [1.02, 0.33, 0.3, 0.78], [1.12, 0.2, 0.4, 0.68]]);
  const pit = openPit(body, -0.92, 0.74);                                             // hueco bajo la burbuja: desde dentro no se ve el lomo del casco
  b.add(loft(body, 28, e, tw, pit.slot)[0], M.paint);
  pitInside(b, body, pit, e, tw, 0.3);
  const bY = surface(body, e, tw), sX = flank(body, e, tw);
  // burbuja acristalada hundida hasta la cintura: parabrisas, ventanillas corridas y luneta; techo de otro color con su lona enrollable
  const cab = sect([[-1.04, 0.42, 0.62, 0.86], [-0.74, 0.55, 0.46, 1.24], [-0.3, 0.575, 0.46, 1.345], [0.2, 0.545, 0.46, 1.33], [0.62, 0.44, 0.5, 1.2], [0.92, 0.3, 0.6, 0.9]]);
  const NC = 28, off = (j) => Math.abs(((j + 0.5) / NC) * Math.PI * 2 - Math.PI), cY = surface(cab, 0.55, 0.74), cX = flank(cab, 0.55, 0.74);
  const cg = loft(cab, NC, 0.55, 0.74, (k, j) => { const o = off(j);      // 0 techo y montantes · 1 vidrio · 2 bajo la cintura, del color de la carrocería
    return k < 0 || k >= cab.length - 1 ? 2 : o >= 1.5 ? 2 : k === 0 ? +(o < 1.3) : k === 4 ? +(o < 1.2) : +(o >= 0.45); });
  b.add(cg[0], M.roof); b.add(cg[1], M.glass); b.add(cg[2], M.paint);
  b.ribbon(-0.3, 0.3, -0.5, 0.3, cY, M.black, 0.006, 6);
  b.limb([0.06, 0.9, -1.01], [-0.26, 0.95, -0.975], 0.006, 0.006, M.black, 4);      // limpiaparabrisas
  for (const s of [-1, 1]) {
    // pasos de rueda delanteros, junta de la puerta frontal y filete de color
    b.add(new THREE.CylinderGeometry(r + 0.045, r + 0.045, 0.3, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(s * (xf + ww / 2 - 0.158), r - 0.02, zf), M.black);
    b.side(s, -0.9, -0.888, 0.27, 0.84, sX, M.black, 0.004);
    for (const z of [-0.74, -0.3]) b.side(s, z - 0.018, z + 0.018, 0.92, z < -0.5 ? 1.2 : 1.3, cX, M.roof, 0.004);      // montantes
    b.side(s, -0.86, 0.8, 0.585, 0.63, sX, M.accent, 0.006);
    b.box(0.012, 0.36, 0.012, s * 0.36, 0.54, -1.119, M.black);
    // faros en dos pequeñas góndolas, pilotos y soportes de los parachoques
    b.sph(0.1, s * 0.6, 0.72, -0.88, M.paint, 0.9, 0.9, 1.5);
    b.cyl(0.085, 0.085, 0.03, s * 0.6, 0.72, -1.02, M.chrome, 'z', 14);
    b.disc(0.07, s * 0.6, 0.72, -1.036, M.head, 'z-', 14);
    b.cyl(0.062, 0.062, 0.06, s * 0.2, 0.62, 1.09, M.chrome, 'z', 12);
    b.disc(0.054, s * 0.2, 0.62, 1.121, M.tail, 'z+', 12);
    b.limb([s * 0.5, 0.36, -1.165], [s * 0.6, 0.36, -1.0], 0.022, 0.022, M.chrome, 6);
    b.box(0.03, 0.11, 0.03, s * 0.24, 0.37, -1.178, M.chrome);
    b.limb([s * 0.3, 0.38, 1.16], [s * 0.34, 0.38, 1.0], 0.02, 0.02, M.chrome, 6);
  }
  b.limb([-0.5, 0.36, -1.165], [0.5, 0.36, -1.165], 0.022, 0.022, M.chrome, 6);
  b.limb([-0.3, 0.38, 1.16], [0.3, 0.38, 1.16], 0.02, 0.02, M.chrome, 6);
  b.box(0.1, 0.022, 0.03, 0.25, 0.62, -1.13, M.chrome);      // manilla de la puerta frontal
  for (let k = 0; k < 5; k++) b.side(1, 0.42 + k * 0.06, 0.435 + k * 0.06, 0.4, 0.56, sX, M.black, 0.004);      // rejilla del motor
  b.add(new THREE.PlaneGeometry(0.3, 0.1).translate(0, 0.53, 1.124), M.plate);
  b.limb([0.12, 0.27, 0.95], [0.13, 0.26, 1.15], 0.02, 0.02, M.chrome, 6);
  // portaequipajes con una maleta sobre la tapa del motor
  const ry = bY(0.92, 0) + 0.05;
  b.tube([[-0.25, ry, 0.78], [0.25, ry, 0.78], [0.25, ry - 0.03, 1.06], [-0.25, ry - 0.03, 1.06], [-0.25, ry, 0.78]], 0.01, M.chrome, 5);
  for (const s of [-1, 1]) for (const z of [0.8, 1.04]) b.limb([s * 0.22, ry - 0.01, z], [s * 0.22, bY(z, 0.22) - 0.01, z], 0.008, 0.008, M.chrome, 4);
  b.box(0.42, 0.15, 0.24, 0, ry + 0.08, 0.92, M.accent, 0.1);
  for (const s of [-1, 1]) b.box(0.03, 0.156, 0.246, s * 0.12, ry + 0.08, 0.92, M.black, 0.1);
  return { geo: b.build(), kind: 'car', wheels: [[-xf, r, zf], [xf, r, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L: 2.36, W: 1.36, H: 1.35 }, exhaust: [[0.13, 0.26, 1.2]], flame: 0.7, hover: 0, glow: [],
    pov: { eye: [-0.2, 1.1, -0.18], type: 'wheel', wheel: [-0.2, 0.85, -0.58], wheelR: 0.15, pitch: 0 } };
}

const LEGEND = { pionero: buildPionero, plata: buildPlata, recluta: buildRecluta, burbuja: buildBurbuja };

// Equipamiento de las dos leyendas que salen de buildCar (lo llama carKit con las medidas y superficies del coche, c)
function legendKit(b, sh, c) {
  const { hl, hw, r, ww, wheels, wz, sideX, cabY, cabX, rearW, zR, zr0, zr1, fw } = c, { H, belt, deck, tail, clear: cl } = sh;
  const strip = (s, f0, f1, t0, t1, mi, lift) => b.patch((u, v) => {      // franja a lo largo del costado, entre dos fracciones de su altura
    const z = lerp(f0, f1, u) * hl, st = stAt(c.body, z), y = lerp(st.y0, st.y1, lerp(t0, t1, v));
    return [s * (sideX(z, y) + lift), y, z];
  }, 36, 1, mi, [s, 0, 0]);
  const roofW = (z) => stAt(c.cab, z).w * 0.8 * 0.985;      // semianchura del techo hasta donde dobla hacia el costado
  if (sh.legend === 'gaviota') {
    // puertas de ala de gaviota (cerradas): el corte sube por el costado, cruza el techo y deja un nervio central
    const zS = Math.min(wz[1] - r - 0.16, wz[0] + r + 1.42), zH = zr0 + 0.05, xs = 0.2;
    for (const s of [-1, 1]) {
      b.ribbon(s * xs - 0.007, s * xs + 0.007, zH, zS, cabY, M.black, 0.005, 1);
      for (const z of [zH, zS]) b.ribbon(Math.min(s * xs, s * roofW(z)), Math.max(s * xs, s * roofW(z)), z - 0.007, z + 0.007, cabY, M.black, 0.005, 8);
      b.side(s, zS - 0.007, zS + 0.007, belt - 0.03, (belt - 0.12 + H) / 2 + 0.01, cabX, M.black, 0.005);
      strip(s, -0.94, 0.95, 0.42, 0.52, M.black, 0.006);      // moldura de protección
      strip(s, -0.94, 0.95, 0.455, 0.485, M.accent, 0.009);
    }
    // lamas sobre la luneta y zaga negra con los pilotos cuadriculados
    for (let k = 0; k < 7; k++) { const z = lerp(zr1 + 0.1, zR - 0.08, k / 6); b.box(roofW(z) * 1.9, 0.016, 0.11, 0, cabY(z, 0) + 0.035, z, M.black, 0.1); }
    b.box(fw * 1.98, 0.17, 0.02, 0, tail - 0.19, hl + 0.003, M.black);
    for (const s of [-1, 1]) {
      b.box(0.42, 0.008, 0.006, s * (fw - 0.3), tail - 0.19, hl + 0.028, M.black);
      for (const k of [-1, 0, 1]) b.box(0.008, 0.122, 0.006, s * (fw - 0.3) + k * 0.105, tail - 0.19, hl + 0.028, M.black);
    }
  }
  if (sh.legend === 'grupob') {
    const y2 = 2 * r;
    for (const [x, , z] of wheels) {      // pasos de rueda ensanchados y cuadrados: tabla, dos chaflanes y el canto exterior
      const s = Math.sign(x), xo = Math.abs(x) + ww / 2 + 0.02, xi = hw - 0.1, xc = s * (xi + xo) / 2, wf = xo - xi, zA = z - r * 0.8, zB = z + r * 0.8, xp = s * (xo - 0.01);
      b.box(wf, 0.045, zB - zA, xc, y2 + 0.06, z, M.paint);
      b.box(wf, 0.045, 0.34, xc, y2 - 0.056, zA - 0.124, M.paint, -0.75);
      b.box(wf, 0.045, 0.34, xc, y2 - 0.056, zB + 0.124, M.paint, 0.75);
      b.plate([[zA, y2 + 0.082], [zB, y2 + 0.082], [zB - 0.04, y2], [zA + 0.04, y2]], 0.02, xp, M.paint);
      b.plate([[zA - 0.25, y2 - 0.17], [zA, y2 + 0.082], [zA + 0.04, y2], [zA - 0.17, y2 - 0.17]], 0.02, xp, M.paint);
      b.plate([[zB + 0.17, y2 - 0.17], [zB - 0.04, y2], [zB, y2 + 0.082], [zB + 0.25, y2 - 0.17]], 0.02, xp, M.paint);
    }
    // alerón enorme: plano ancho con labio, segundo plano bajo y dos derivas que arrancan del portón
    const zw = hl - 0.16, yw = deck + 0.3;
    b.box(rearW, 0.035, 0.42, 0, yw, zw, M.paint, -0.16);
    b.box(rearW, 0.05, 0.016, 0, yw + 0.055, zw + 0.205, M.black);
    b.box(rearW * 0.9, 0.028, 0.24, 0, yw - 0.17, zw + 0.04, M.black, -0.1);
    for (const s of [-1, 1]) {
      b.plate([[zw - 0.44, deck - 0.3], [zw - 0.2, yw + 0.04], [zw + 0.24, yw + 0.1], [zw + 0.24, tail - 0.3]], 0.022, s * rearW * 0.47, M.paint);
      b.plate([[zw - 0.2, yw + 0.04], [zw + 0.24, yw + 0.1], [zw + 0.24, yw + 0.03], [zw - 0.23, yw - 0.02]], 0.028, s * rearW * 0.47, M.accent);
    }
    // batería de cuatro faros ante la calandra
    const yl = cl + 0.3;
    b.box(0.86, 0.03, 0.05, 0, yl - 0.1, -hl - 0.02, M.black);
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 0.215;
      b.cyl(0.096, 0.08, 0.09, x, yl, -hl - 0.03, M.black, 'z', 14);
      b.disc(0.084, x, yl, -hl - 0.076, M.head, 'z-', 14);
    }
    // franjas a lo largo del costado y dorsal en la puerta
    const zc = wz[0] + r + 0.72, yb = belt - 0.4;
    for (const s of [-1, 1]) {
      strip(s, -0.93, 0.95, 0.3, 0.5, M.accent, 0.003);
      strip(s, -0.93, 0.95, 0.2, 0.26, M.black, 0.005);
      b.side(s, zc - 0.2, zc + 0.2, yb, yb + 0.34, sideX, M.roof, 0.009);
      digits(b, '5', (u, v) => { const z = zc - s * (u - 0.5) * 0.17, y = yb + 0.05 + v * 0.24; return [s * (sideX(z, y) + 0.013), y, z]; }, M.black, [s, 0, 0]);
    }
    b.limb([0.3, cabY(zr0 + 0.3, 0.3), zr0 + 0.3], [0.32, H + 0.4, zr0 + 0.5], 0.006, 0.004, M.black, 4);      // antena
  }
}

// ───────── Moto con piloto. style: 'naked' (erguido) o 'sport' (carenada, piloto acoplado) ─────────
function buildBike(sh) {
  if (sh.style === 'scooter') return buildScooter(sh);
  if (sh.style === 'cruiser') return buildCruiser(sh);
  const moto = { sidecar: buildSidecar, moped: buildMoped, classic: buildClassic, roofed: buildRoofed, mx: buildMX, trike: buildTrike, tilt3: buildTilt3, chopper: buildChopper }[sh.style];
  if (moto) return moto(sh);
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
    dims: { L: 2.15, W: 0.8, H: hy + 0.15 }, exhaust: [[exE[0], exE[1], exE[2] + 0.05]], flame: 1, hover: 0, glow: [],
    pov: { eye: sport ? [0, hy + 0.08, hz + 0.08] : [0, 1.33, 0.06], type: 'bars', wheel: null, wheelR: 0, pitch: sport ? 0.3 : 0.08 } };
}

// ───────── Monoplaza: ruedas al aire, alerones, pontones, halo y casco del piloto ─────────
function buildF1(sh) {
  if (sh.style === 'oval') return buildOval(sh);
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
    dims: { L: 5.45, W: 1.96, H: 1.0 }, exhaust: [[0, 0.44, 2.42]], flame: 1.5, hover: 0, glow: [],
    // ojos justo por encima del halo (el aro no tapa la pista); el volante no está modelado
    pov: { eye: [0, 0.9, -0.24], type: 'wheel', wheel: [0, 0.64, -0.46], wheelR: 0.13, pitch: 0 } };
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
      glow.push([x, y - 0.12, z, 1.0]);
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
    dims: { L, W, H }, exhaust: [[-0.4, 0.52, hl + 0.14], [0.4, 0.52, hl + 0.14]], flame: 1.45, hover: sh.hover || 0.5, glow,
    pov: { eye: [0, H - 0.2, -0.06 * hl], type: 'wheel', wheel: [0, H - 0.47, -0.06 * hl - 0.42], wheelR: 0.15, pitch: 0 } };
}

// ───────── Piloto articulado (motos nuevas, patinete y kart) ─────────
// Codo o rodilla: articulación entre a y c con huesos l1 y l2, doblada hacia bend
function joint(a, c, l1, l2, bend) {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], len = Math.hypot(d[0], d[1], d[2]) || 1e-6, Lc = Math.min(len, (l1 + l2) * 0.999);
  const k = (l1 * l1 - l2 * l2 + Lc * Lc) / (2 * Lc), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  const u = d.map((v) => v / len), dot = bend[0] * u[0] + bend[1] * u[1] + bend[2] * u[2];
  let p = bend.map((v, i) => v - dot * u[i]); const pl = Math.hypot(p[0], p[1], p[2]) || 1; p = p.map((v) => v / pl);
  return [0, 1, 2].map((i) => a[i] + u[i] * k + p[i] * h);
}
// o = { hip: [y, z], sho: [y, z], head: [y, z], hands(s) → [x, y, z], feet(s) → tobillo [x, y, z],
//       elbow(s) y knee(s) → hacia dónde doblan, boot(s) → [rx, ry] de la bota }. s = −1 izquierda, 1 derecha.
function rider(b, o) {
  const [py, pz] = o.hip, [sy, sz] = o.sho, [hy, hz] = o.head;
  const flatCyl = (a, c, r0, r1, kx, mi) => {      // tronco: cilindro achatado
    const d = new THREE.Vector3(0, c[1] - a[1], c[2] - a[2]), len = d.length();
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).setPosition(0, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
    b.add(new THREE.CylinderGeometry(r1, r0, len, 12).scale(kx, 1, 1), mi, m);
  };
  const tl = Math.hypot(sy - py, sz - pz) || 1, by = -(sz - pz) / tl, bz = (sy - py) / tl;      // normal de la espalda
  flatCyl([0, py - 0.04, pz], [0, sy + 0.02, sz], 0.125, 0.135, 1.5, M.black);
  flatCyl([0, lerp(py, sy, 0.16) + by * 0.06, lerp(pz, sz, 0.16) + bz * 0.06], [0, lerp(py, sy, 0.92) + by * 0.065, lerp(pz, sz, 0.92) + bz * 0.065], 0.07, 0.085, 1.5, M.accent);
  b.sph(0.15, 0, py, pz, M.black, 1.3, 0.8, 1);
  b.limb([0, sy, sz], [0, hy - 0.08, hz + 0.02], 0.06, 0.06, M.black, 8);
  // casco integral con visera
  b.sph(0.14, 0, hy, hz, M.roof, 0.95, 1, 1.12);
  b.add(new THREE.SphereGeometry(0.143, 14, 8, Math.PI * 1.5 - 0.95, 1.9, 1.05, 0.62).scale(0.95, 1, 1.12).translate(0, hy, hz), M.glass);
  b.box(0.05, 0.1, 0.16, 0, hy + 0.06, hz + 0.02, M.accent);
  for (const s of [-1, 1]) {
    const sh0 = [s * 0.21, sy - 0.03, sz], hand = o.hands(s), el = joint(sh0, hand, 0.31, 0.3, o.elbow ? o.elbow(s) : [s * 0.7, -0.6, 0.5]);
    b.sph(0.085, sh0[0] - s * 0.015, sh0[1], sh0[2], M.black);
    b.limb(sh0, el, 0.068, 0.055, M.black, 8); b.limb(el, hand, 0.055, 0.042, M.black, 8);
    b.sph(0.056, el[0], el[1], el[2], M.black);
    const mix = (t) => [lerp(sh0[0], el[0], t) + s * 0.012, lerp(sh0[1], el[1], t), lerp(sh0[2], el[2], t)];
    b.limb(mix(0.15), mix(0.6), 0.064, 0.058, M.accent, 8);
    b.sph(0.05, hand[0], hand[1], hand[2], M.black);
    const hipJ = [s * (o.hipW || 0.12), py + 0.02, pz - 0.03], foot = o.feet(s), knee = joint(hipJ, foot, 0.44, 0.45, o.knee ? o.knee(s) : [s * 0.25, 0.5, -1]);
    b.limb(hipJ, knee, 0.095, 0.075, M.black, 8); b.limb(knee, foot, 0.07, 0.055, M.black, 8);
    b.sph(0.078, knee[0], knee[1], knee[2], M.black);
    const kd = [knee[0] * 2 - (hipJ[0] + foot[0]) / 2 - knee[0], knee[1] * 2 - (hipJ[1] + foot[1]) / 2 - knee[1], knee[2] * 2 - (hipJ[2] + foot[2]) / 2 - knee[2]], kl = Math.hypot(kd[0], kd[1], kd[2]) || 1;
    b.sph(0.05, knee[0] + kd[0] / kl * 0.045, knee[1] + kd[1] / kl * 0.045, knee[2] + kd[2] / kl * 0.045, M.accent);      // rodillera
    const [brx, bry] = o.boot ? o.boot(s) : [0, 0];
    const bm = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(brx, bry, 0, 'YXZ')).setPosition(foot[0], foot[1], foot[2]);
    b.add(new THREE.BoxGeometry(0.09, 0.08, 0.24).translate(0, -0.045, -0.05), M.black, bm);
  }
  return [0, hy + 0.02, hz - 0.08];      // ojos reales (dentro del casco, cuyas caras no se ven desde dentro)
}

// ───────── Escúter urbano: escudo, plataforma plana, ruedas pequeñas y piloto erguido ─────────
function buildScooter(sh) {
  const b = new Builder(), r = sh.wheelR || 0.22, ww = 0.115, zf = -0.66, zr = 0.6;
  // escudo frontal (deja sitio a la rueda por debajo) y guantera
  const shield = sect([[-0.64, 0.07, 0.57, 0.8], [-0.57, 0.19, 0.51, 0.95], [-0.47, 0.25, 0.4, 1.0], [-0.4, 0.26, 0.26, 0.99], [-0.36, 0.26, 0.26, 0.97]]);
  const sg = loft(shield, 18, 0.5, 0.7, (k) => (k === shield.length ? 1 : 0));
  b.add(sg[0], M.paint); if (sg[1]) b.add(sg[1], M.black);
  const shX = flank(shield, 0.5, 0.7);
  for (const s of [-1, 1]) {
    b.side(s, -0.56, -0.38, 0.62, 0.68, shX, M.accent, 0.006);
    b.box(0.07, 0.035, 0.03, s * 0.16, 0.84, -0.585, M.head, 0.3);                               // intermitentes
    b.limb([s * 0.075, r, zf], [s * 0.06, 0.6, -0.55], 0.022, 0.026, M.chrome, 8);               // horquilla
  }
  b.box(0.05, 0.11, 0.02, 0, 0.66, -0.648, M.black);                                             // rejilla del claxon
  b.fender(zf, r, r + 0.03, 0.17, -1.15, 0.95, M.paint, 0.035);
  // cabezal del manillar con faro y cuadro de instrumentos
  const head = sect([[-0.57, 0.09, 1.0, 1.08], [-0.5, 0.17, 0.97, 1.13], [-0.36, 0.16, 0.98, 1.12], [-0.29, 0.09, 1.01, 1.08]]);
  b.add(loft(head, 14, 0.55, 0.8)[0], M.paint);
  b.cyl(0.095, 0.08, 0.06, 0, 1.045, -0.575, M.chrome, 'z', 16);
  b.disc(0.08, 0, 1.045, -0.607, M.head, 'z-');
  b.box(0.16, 0.012, 0.09, 0, 1.133, -0.4, M.black, 0.15);
  b.limb([0, 0.6, -0.55], [0, 1.0, -0.44], 0.03, 0.03, M.black, 8);                              // columna de dirección
  b.tube([[-0.3, 1.09, -0.31], [-0.14, 1.09, -0.38], [0.14, 1.09, -0.38], [0.3, 1.09, -0.31]], 0.014, M.chrome, 6);
  for (const s of [-1, 1]) {
    b.limb([s * 0.2, 1.09, -0.355], [s * 0.33, 1.09, -0.3], 0.02, 0.02, M.tire, 8);              // puños
    b.limb([s * 0.17, 1.1, -0.39], [s * 0.31, 1.085, -0.345], 0.006, 0.006, M.chrome, 4);        // manetas
    b.limb([s * 0.17, 1.1, -0.37], [s * 0.3, 1.32, -0.4], 0.007, 0.007, M.black, 4);             // retrovisores
    b.box(0.12, 0.075, 0.02, s * 0.31, 1.345, -0.4, M.black);
    b.add(new THREE.PlaneGeometry(0.1, 0.058).translate(s * 0.31, 1.345, -0.389), M.chrome);
  }
  // plataforma plana
  b.box(0.42, 0.05, 0.56, 0, 0.275, -0.12, M.paint);
  b.box(0.3, 0.008, 0.44, 0, 0.303, -0.12, M.tire);
  b.box(0.28, 0.1, 0.56, 0, 0.21, -0.1, M.black);
  for (const s of [-1, 1]) b.box(0.012, 0.02, 0.52, s * 0.211, 0.275, -0.12, M.chrome);
  // carrocería trasera, asiento y asidero
  const rear = sect([[0.1, 0.2, 0.25, 0.74], [0.3, 0.215, 0.3, 0.78], [0.62, 0.2, 0.42, 0.8], [0.86, 0.14, 0.52, 0.82], [0.99, 0.06, 0.63, 0.8]]);
  b.add(loft(rear, 18, 0.55, 0.72)[0], M.paint);
  const rX = flank(rear, 0.55, 0.72);
  for (const s of [-1, 1]) {
    b.side(s, 0.16, 0.9, 0.6, 0.655, rX, M.accent, 0.006);
    b.side(s, 0.5, 0.74, 0.48, 0.56, rX, M.black, 0.006);                                         // rejilla de ventilación
    b.box(0.05, 0.035, 0.04, s * 0.13, 0.73, 0.985, M.head);                                      // intermitentes traseros
  }
  b.add(loft(sect([[0.06, 0.13, 0.76, 0.84], [0.3, 0.175, 0.78, 0.87], [0.52, 0.175, 0.8, 0.9], [0.8, 0.13, 0.82, 0.93], [0.9, 0.08, 0.84, 0.92]]), 14, 0.6, 0.85)[0], M.black);
  b.tube([[-0.17, 0.85, 0.62], [-0.16, 0.9, 1.0], [0.16, 0.9, 1.0], [0.17, 0.85, 0.62]], 0.014, M.chrome, 6);
  b.box(0.15, 0.05, 0.03, 0, 0.775, 1.0, M.tail);
  b.fender(zr, r, r + 0.03, 0.16, 0.55, 1.5, M.black, 0.03);
  b.box(0.2, 0.13, 0.012, 0, 0.53, 0.905, M.black, -0.25);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).rotateX(-0.25).translate(0, 0.53, 0.913), M.plate);
  // motor y transmisión (izquierda), escape (derecha) y amortiguador
  b.box(0.11, 0.17, 0.5, -0.125, 0.23, 0.38, M.black);
  b.cyl(0.1, 0.1, 0.03, -0.185, r, zr, M.chrome, 'x', 14);
  b.cyl(0.07, 0.07, 0.03, -0.185, 0.24, 0.22, M.chrome, 'x', 12);
  b.limb([0.12, 0.2, 0.16], [0.16, 0.24, 0.42], 0.022, 0.024, M.chrome, 6);
  b.limb([0.16, 0.24, 0.4], [0.175, 0.32, 0.92], 0.05, 0.06, M.chrome, 10);
  b.disc(0.045, 0.1754, 0.3206, 0.9215, M.black, 'z+', 10);
  b.limb([-0.16, 0.6, 0.5], [-0.15, 0.27, 0.62], 0.014, 0.014, M.chrome, 6);
  b.limb([-0.159, 0.56, 0.515], [-0.152, 0.34, 0.595], 0.03, 0.03, M.accent, 8);
  // piloto sentado y erguido, con los pies en la plataforma
  rider(b, { hip: [0.975, 0.3], sho: [1.47, 0.19], head: [1.685, 0.16],
    hands: (s) => [s * 0.27, 1.12, -0.32], elbow: (s) => [s * 0.8, -0.7, 0.3],
    feet: (s) => [s * 0.115, 0.4, -0.1], knee: (s) => [s * 0.25, 0.5, -1] });
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'scoot', rearScale: 1.15,
    dims: { L: 1.9, W: 0.74, H: 1.84 }, exhaust: [[0.176, 0.322, 0.96]], flame: 0.85, hover: 0, glow: [],
    pov: { eye: [0, 1.36, 0.21], type: 'bars', wheel: null, wheelR: 0, pitch: 0.05 } };
}

// ───────── Custom de carretera: larga y baja, horquilla lanzada, bicilíndrico en V y piloto recostado ─────────
function buildCruiser(sh) {
  const b = new Builder(), r = sh.wheelR || 0.33, ww = 0.13, zf = -0.98, zr = 0.8, rs = 1.9;
  // chasis
  b.limb([0, 0.96, -0.57], [0, 0.72, 0.22], 0.03, 0.03, M.black, 6);
  for (const s of [-1, 1]) {
    b.tube([[s * 0.05, 0.92, -0.57], [s * 0.1, 0.27, -0.3], [s * 0.12, 0.25, 0.3], [s * 0.13, 0.62, 0.48]], 0.022, M.black, 6);
    b.limb([s * 0.13, 0.4, 0.28], [s * 0.16, r, zr], 0.03, 0.026, M.black, 6);                    // basculante
    b.limb([s * 0.15, 0.64, 0.5], [s * 0.165, 0.37, 0.76], 0.014, 0.014, M.chrome, 6);            // amortiguadores
    b.limb([s * 0.152, 0.6, 0.54], [s * 0.163, 0.42, 0.71], 0.032, 0.032, M.chrome, 8);
    // horquilla lanzada: botellas, barras y tijas
    b.limb([s * 0.11, r, zf], [s * 0.11, 0.62, -0.807], 0.034, 0.034, M.black, 8);
    b.limb([s * 0.11, 0.6, -0.82], [s * 0.1, 1.0, -0.58], 0.024, 0.024, M.chrome, 8);
    b.box(0.1, 0.03, 0.07, s * 0.27, 0.33, -0.36, M.chrome);                                      // estriberas adelantadas
    b.limb([s * 0.12, 0.3, -0.3], [s * 0.26, 0.33, -0.36], 0.012, 0.012, M.chrome, 5);
  }
  b.box(0.3, 0.035, 0.08, 0, 0.985, -0.59, M.chrome, -0.54);
  b.box(0.3, 0.035, 0.08, 0, 0.8, -0.7, M.chrome, -0.54);
  b.fender(zf, r, r + 0.035, 0.17, -0.95, 0.85, M.paint, 0.035);
  // bicilíndrico en V con aletas, cárter y filtro de aire
  b.cyl(0.17, 0.17, 0.28, 0, 0.4, 0.02, M.black, 'x', 16);
  b.cyl(0.13, 0.13, 0.34, 0, 0.4, 0.02, M.chrome, 'x', 16);
  b.box(0.24, 0.22, 0.26, 0, 0.4, 0.24, M.black);
  for (const [z0, z1] of [[-0.05, -0.23], [0.1, 0.25]]) {
    const A = [0, 0.48, z0], B = [0, 0.8, z1], at = (t) => [0, lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
    b.limb(A, B, 0.085, 0.085, M.black, 12);
    for (let k = 0; k < 5; k++) b.limb(at(0.22 + k * 0.13), at(0.25 + k * 0.13), 0.108, 0.108, M.chrome, 12);
    b.limb(at(0.9), at(1.06), 0.095, 0.08, M.chrome, 12);
  }
  b.cyl(0.095, 0.095, 0.06, 0.16, 0.62, 0.01, M.chrome, 'x', 14);
  b.disc(0.07, 0.191, 0.62, 0.01, M.accent, 'x+', 14);
  b.box(0.22, 0.2, 0.2, 0, 0.56, 0.36, M.black);
  // depósito en gota con consola cromada
  const tank = sect([[-0.52, 0.07, 0.8, 0.9], [-0.42, 0.165, 0.76, 1.0], [-0.2, 0.2, 0.74, 1.02], [0.04, 0.16, 0.74, 0.94], [0.22, 0.07, 0.75, 0.84]]);
  b.add(loft(tank, 16, 0.62, 0.75)[0], M.paint);
  const tY = surface(tank, 0.62, 0.75), tX = flank(tank, 0.62, 0.75);
  b.ribbon(-0.03, 0.03, -0.46, 0.14, tY, M.chrome, 0.006);
  b.cyl(0.05, 0.05, 0.02, 0, tY(-0.28, 0) + 0.014, -0.28, M.black, 'y', 14);
  for (const s of [-1, 1]) b.side(s, -0.4, 0.08, 0.86, 0.93, tX, M.accent, 0.006);
  // asiento bajo y respaldo del pasajero
  b.add(loft(sect([[0.12, 0.14, 0.68, 0.79], [0.3, 0.2, 0.66, 0.765], [0.5, 0.2, 0.67, 0.8], [0.64, 0.15, 0.7, 0.87]]), 14, 0.6, 0.85)[0], M.black);
  b.add(loft(sect([[0.62, 0.12, 0.77, 0.87], [0.82, 0.125, 0.78, 0.875], [0.98, 0.08, 0.8, 0.86]]), 12, 0.6, 0.85)[0], M.black);
  // guardabarros trasero envolvente, piloto y matrícula
  b.fender(zr, r, r + 0.04, 0.3, -0.95, 1.62, M.paint, 0.06);
  for (const s of [-1, 1]) {
    b.limb([s * 0.145, 0.62, 0.5], [s * 0.145, 0.6, 1.14], 0.012, 0.012, M.chrome, 5);
    b.box(0.045, 0.045, 0.05, s * 0.19, 0.6, 1.14, M.tail);
    b.cyl(0.035, 0.03, 0.05, s * 0.2, 0.84, -0.68, M.chrome, 'z', 10);
    b.disc(0.028, s * 0.2, 0.84, -0.706, M.head, 'z-', 10);
  }
  b.box(0.11, 0.055, 0.04, 0, 0.5, 1.185, M.tail);
  b.box(0.2, 0.13, 0.012, 0, 0.36, 1.165, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.36, 1.172), M.plate);
  // faro grande y manillar ancho, echado hacia atrás
  b.cyl(0.115, 0.07, 0.17, 0, 0.9, -0.75, M.chrome, 'z', 16);
  b.disc(0.1, 0, 0.9, -0.837, M.head, 'z-');
  b.tube([[-0.41, 1.13, -0.1], [-0.33, 1.17, -0.36], [-0.09, 1.1, -0.57], [0.09, 1.1, -0.57], [0.33, 1.17, -0.36], [0.41, 1.13, -0.1]], 0.015, M.chrome, 6);
  for (const s of [-1, 1]) {
    b.limb([s * 0.08, 1.0, -0.58], [s * 0.09, 1.1, -0.57], 0.018, 0.018, M.chrome, 6);
    b.limb([s * 0.4, 1.135, -0.13], [s * 0.425, 1.125, -0.02], 0.021, 0.021, M.tire, 8);         // puños
    b.limb([s * 0.35, 1.16, -0.3], [s * 0.41, 1.33, -0.34], 0.007, 0.007, M.chrome, 4);          // retrovisores redondos
    b.cyl(0.06, 0.06, 0.02, s * 0.42, 1.36, -0.34, M.chrome, 'z', 12);
    // escapes: un colector por cilindro y un silenciador largo a cada lado
    b.tube([[s * 0.09, 0.66, s > 0 ? -0.17 : 0.2], [s * 0.19, 0.44, s > 0 ? -0.3 : 0.1], [s * 0.215, 0.27, -0.05], [s * 0.225, 0.265, 0.42]], 0.03, M.chrome, 8);
    b.limb([s * 0.225, 0.265, 0.38], [s * 0.25, 0.3, 1.14], 0.046, 0.06, M.chrome, 12);
    b.disc(0.046, s * 0.2501, 0.3002, 1.1405, M.black, 'z+', 12);
  }
  b.box(0.1, 0.07, 0.05, 0, 1.12, -0.6, M.black, -0.5);                                           // velocímetro
  // piloto recostado, con los pies adelantados
  const eye = rider(b, { hip: [0.875, 0.36], sho: [1.36, 0.45], head: [1.575, 0.43],
    hands: (s) => [s * 0.415, 1.16, -0.07], elbow: (s) => [s * 0.6, -1, 0.2],
    feet: (s) => [s * 0.26, 0.42, -0.33], knee: (s) => [s * 0.5, 1, -0.3], boot: () => [0.35, 0] });
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: rs,
    dims: { L: 2.5, W: 0.94, H: 1.73 }, exhaust: [[-0.25, 0.3, 1.18], [0.25, 0.3, 1.18]], flame: 0.9, hover: 0, glow: [],
    pov: { eye, type: 'bars', wheel: null, wheelR: 0, pitch: 0.05 } };
}

// ───────── Patinete eléctrico: tabla, mástil, manillar en T y piloto de pie ─────────
function buildKick(sh) {
  const b = new Builder(), r = 0.11, ww = 0.055, zf = -0.47, zr = 0.45;
  // tabla con batería, lija y tiras luminosas
  b.box(0.17, 0.045, 0.6, 0, 0.135, 0, M.paint);
  b.box(0.14, 0.006, 0.52, 0, 0.1595, 0, M.tire);
  b.box(0.13, 0.035, 0.52, 0, 0.097, 0, M.black);
  for (const s of [-1, 1]) {
    b.box(0.01, 0.014, 0.54, s * 0.087, 0.135, 0, M.accent);
    b.box(0.012, 0.045, 0.26, s * 0.052, 0.115, 0.38, M.black);                                   // horquilla trasera
    b.limb([s * 0.042, r, zf], [s * 0.034, 0.27, -0.432], 0.012, 0.012, M.black, 6);             // horquilla delantera
    b.cyl(0.03, 0.03, 0.012, s * 0.04, r, zr, M.chrome, 'x', 10);                                 // motor en el buje
  }
  b.fender(zr, r, r + 0.018, 0.075, -0.75, 1.4, M.paint, 0.012);
  b.fender(zf, r, r + 0.018, 0.07, -0.5, 0.9, M.black, 0.012);
  b.box(0.05, 0.022, 0.014, 0, r + Math.cos(1.25) * (r + 0.03), zr + Math.sin(1.25) * (r + 0.036), M.tail, 1.25);
  // cuello, pipa, mástil plegable y manillar en T
  b.limb([0, 0.14, -0.27], [0, 0.3, -0.42], 0.036, 0.034, M.paint, 8);
  b.limb([0, 0.25, -0.434], [0, 0.42, -0.418], 0.03, 0.03, M.black, 8);
  b.box(0.1, 0.03, 0.05, 0, 0.27, -0.432, M.black);
  b.limb([0, 0.4, -0.42], [0, 1.1, -0.35], 0.022, 0.02, M.paint, 10);
  b.box(0.06, 0.07, 0.06, 0, 0.47, -0.413, M.black, -0.1);                                        // cierre de plegado
  b.limb([-0.27, 1.1, -0.35], [0.27, 1.1, -0.35], 0.013, 0.013, M.black, 6);
  b.box(0.1, 0.02, 0.07, 0, 1.118, -0.35, M.black);
  b.box(0.07, 0.004, 0.045, 0, 1.13, -0.35, M.accent);                                            // pantalla
  b.box(0.055, 0.04, 0.035, 0, 0.99, -0.385, M.black);
  b.box(0.045, 0.03, 0.01, 0, 0.99, -0.405, M.head);                                              // faro
  for (const s of [-1, 1]) {
    b.limb([s * 0.17, 1.1, -0.35], [s * 0.28, 1.1, -0.35], 0.02, 0.02, M.tire, 8);               // puños
    b.limb([s * 0.13, 1.1, -0.365], [s * 0.25, 1.09, -0.395], 0.006, 0.006, M.chrome, 4);        // manetas de freno
  }
  b.limb([-0.075, 0.115, 0.1], [-0.13, 0.02, 0.17], 0.008, 0.008, M.black, 4);                    // pata de cabra
  // propulsor sobre el guardabarros trasero
  b.cyl(0.03, 0.036, 0.1, 0, 0.275, 0.53, M.chrome, 'z', 12);
  b.disc(0.03, 0, 0.275, 0.581, M.black, 'z+', 12);
  // piloto de pie, con un pie delante del otro y las manos en el manillar
  rider(b, { hip: [1.07, 0.07], sho: [1.56, -0.03], head: [1.775, -0.07], hipW: 0.1,
    hands: (s) => [s * 0.225, 1.13, -0.335], elbow: (s) => [s * 0.8, -0.4, 0.6],
    feet: (s) => (s < 0 ? [-0.03, 0.253, -0.1] : [0.035, 0.253, 0.19]), knee: (s) => [s * 0.3, 0, -1], boot: (s) => (s < 0 ? [0, 0.12] : [0, -0.5]) });
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'scoot', rearScale: 1,
    dims: { L: 1.24, W: 0.6, H: 1.93 }, exhaust: [[0, 0.275, 0.6]], flame: 0.5, hover: 0, glow: [],
    pov: { eye: [0, 1.34, 0.012], type: 'bars', wheel: null, wheelR: 0, pitch: 0.1 } };
}

// ───────── Kart de competición: chasis tubular, pontones, carenado frontal, motor trasero y piloto ─────────
function buildKart(sh) {
  const b = new Builder(), r = 0.14, ww = 0.13, rs = 1.65, zf = -0.56, zr = 0.5, xf = 0.52, xr = 0.57;
  // chasis tubular y bandeja
  for (const s of [-1, 1]) {
    b.tube([[s * 0.2, 0.08, -0.74], [s * 0.25, 0.08, -0.1], [s * 0.31, 0.08, 0.58]], 0.016, M.chrome, 6);
    b.limb([s * 0.2, 0.09, -0.6], [s * 0.44, 0.14, zf], 0.016, 0.016, M.chrome, 6);
    b.limb([s * 0.44, 0.08, zf], [s * 0.44, 0.21, zf], 0.016, 0.016, M.black, 6);                 // mangueta
    b.limb([0, 0.13, -0.62], [s * 0.43, 0.13, zf - 0.07], 0.007, 0.007, M.chrome, 4);             // bieletas de dirección
    b.limb([s * 0.25, 0.08, -0.1], [s * 0.52, 0.1, -0.12], 0.012, 0.012, M.chrome, 5);            // soportes del pontón
    b.limb([s * 0.28, 0.08, 0.26], [s * 0.52, 0.1, 0.18], 0.012, 0.012, M.chrome, 5);
    b.box(0.07, 0.012, 0.05, s * 0.15, 0.2, -0.7, M.chrome, -0.9);                                // pedales
  }
  b.limb([-0.2, 0.08, -0.74], [0.2, 0.08, -0.74], 0.016, 0.016, M.chrome, 6);
  b.limb([-0.31, 0.08, 0.58], [0.31, 0.08, 0.58], 0.016, 0.016, M.chrome, 6);
  b.limb([-0.25, 0.08, -0.1], [0.25, 0.08, -0.1], 0.014, 0.014, M.chrome, 6);
  b.box(0.42, 0.008, 0.62, 0, 0.066, -0.42, M.chrome);
  // eje trasero macizo, corona y disco de freno
  b.cyl(0.02, 0.02, 2 * xr, 0, r, zr, M.chrome, 'x', 8);
  b.cyl(0.08, 0.08, 0.008, 0.22, r, zr, M.black, 'x', 16);
  b.cyl(0.07, 0.07, 0.008, -0.2, r, zr, M.chrome, 'x', 16);
  b.box(0.03, 0.06, 0.05, -0.2, r + 0.06, zr - 0.02, M.accent);                                    // pinza
  // carenado frontal, portanúmeros y pontones
  const nose = sect([[-0.99, 0.28, 0.05, 0.13], [-0.92, 0.47, 0.045, 0.2], [-0.78, 0.5, 0.045, 0.23], [-0.73, 0.4, 0.05, 0.2]]);
  b.add(loft(nose, 20, 0.5, 0.9)[0], M.paint);
  b.ribbon(-0.22, 0.22, -0.95, -0.75, surface(nose, 0.5, 0.9), M.accent, 0.008, 12);
  b.box(0.3, 0.012, 0.012, 0, 0.1, -0.992, M.head);
  const panel = sect([[-0.75, 0.1, 0.2, 0.3], [-0.63, 0.17, 0.2, 0.47], [-0.5, 0.16, 0.26, 0.57], [-0.46, 0.1, 0.34, 0.55]]);
  b.add(loft(panel, 16, 0.5, 0.9)[0], M.paint);
  b.ribbon(-0.07, 0.07, -0.72, -0.5, surface(panel, 0.5, 0.9), M.accent, 0.008, 8);
  for (const s of [-1, 1]) {
    const pod = loft(sect([[-0.33, 0.05, 0.06, 0.15], [-0.22, 0.105, 0.05, 0.24], [0.2, 0.115, 0.05, 0.26], [0.31, 0.06, 0.06, 0.2]]), 12, 0.5, 0.8);
    b.add(pod[0].translate(s * 0.565, 0, 0), M.paint);
    b.box(0.008, 0.045, 0.4, s * 0.679, 0.15, -0.01, M.accent);
  }
  // paragolpes trasero
  b.box(1.12, 0.1, 0.045, 0, 0.16, 0.8, M.black);
  for (const s of [-1, 1]) b.limb([s * 0.3, 0.08, 0.58], [s * 0.3, 0.15, 0.79], 0.014, 0.014, M.chrome, 5);
  b.box(0.1, 0.035, 0.012, 0, 0.19, 0.826, M.tail);
  // asiento envolvente
  b.add(loft(sect([[-0.08, 0.17, 0.09, 0.16], [0.1, 0.205, 0.08, 0.2], [0.24, 0.205, 0.09, 0.3], [0.33, 0.19, 0.12, 0.56], [0.39, 0.16, 0.22, 0.58]]), 14, 0.5, 0.9)[0], M.black);
  // columna y volante
  b.limb([0, 0.1, -0.66], [0, 0.5, -0.2], 0.013, 0.013, M.chrome, 6);
  const swm = new THREE.Matrix4().makeRotationX(-0.716).setPosition(0, 0.5, -0.2);
  b.add(new THREE.TorusGeometry(0.125, 0.015, 6, 20), M.black, swm);
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10).rotateX(Math.PI / 2), M.accent, swm);
  for (const a of [0, 2.4, -2.4]) b.add(new THREE.BoxGeometry(0.018, 0.11, 0.008).translate(0, 0.07, 0).rotateZ(a + Math.PI), M.chrome, swm);
  b.box(0.2, 0.09, 0.2, 0, 0.13, -0.3, M.black);                                                  // depósito
  b.cyl(0.03, 0.03, 0.02, 0, 0.185, -0.3, M.chrome, 'y', 10);
  // motor (derecha), escape y radiador (izquierda)
  b.box(0.2, 0.17, 0.22, 0.37, 0.19, 0.3, M.black);
  for (let k = 0; k < 5; k++) b.box(0.17, 0.01, 0.16, 0.37, 0.3 + k * 0.024, 0.27, M.chrome);
  b.box(0.12, 0.03, 0.12, 0.37, 0.425, 0.27, M.black);
  b.cyl(0.055, 0.055, 0.14, 0.37, 0.33, 0.09, M.black, 'z', 12);
  b.disc(0.045, 0.37, 0.33, 0.019, M.accent, 'z-', 12);
  b.tube([[0.37, 0.3, 0.38], [0.36, 0.26, 0.5], [0.33, 0.23, 0.58]], 0.022, M.chrome, 6);
  b.limb([0.33, 0.23, 0.57], [0.3, 0.23, 0.7], 0.03, 0.052, M.chrome, 10);
  b.limb([0.3, 0.23, 0.7], [0.27, 0.23, 0.87], 0.052, 0.03, M.chrome, 10);
  b.disc(0.026, 0.2699, 0.23, 0.8705, M.black, 'z+', 10);
  b.obox(0.03, 0.24, 0.2, -0.37, 0.27, 0.27, M.chrome, 0, 0, 0.14);
  b.obox(0.012, 0.2, 0.16, -0.388, 0.272, 0.27, M.black, 0, 0, 0.14);
  b.limb([-0.34, 0.2, 0.3], [-0.2, 0.16, 0.4], 0.012, 0.012, M.black, 5);
  b.box(0.04, 0.09, 0.26, 0.22, 0.2, zr - 0.08, M.black);                                          // cubrecadena
  // piloto
  const eye = rider(b, { hip: [0.29, 0.2], sho: [0.72, 0.37], head: [0.925, 0.36],
    hands: (s) => [s * 0.125, 0.515, -0.19], elbow: (s) => [s * 0.8, -0.6, 0.2],
    feet: (s) => [s * 0.15, 0.2, -0.62], knee: (s) => [s * 0.55, 1, 0], boot: () => [0.9, 0] });
  return { geo: b.build(), kind: 'car', wheels: [[-xf, r, zf], [xf, r, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'kart', rearScale: rs,
    dims: { L: 1.86, W: 2 * xr + ww * rs, H: 1.07 }, exhaust: [[0.27, 0.23, 0.9]], flame: 0.75, hover: 0, glow: [],
    pov: { eye, type: 'own', wheel: null, wheelR: 0, pitch: 0.16 } };
}

// ───────── Camión rígido de tres ejes: cabina avanzada con todo su detalle y caja de carga ─────────
function buildRig(sh) {
  if (sh.semi) return buildSemi(sh);
  const L = sh.L || 8, W = sh.W || 2.5, H = sh.H || 3.4, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.52, ww = 0.32, rs = 1.85, z0 = -hl, z1 = -hl + 2.1, e = 0.2, tw = 0.955, cw = hw * 0.98;
  // cabina
  const cab = sect([[z0, 0.95, 0.72, 1.86], [z0 + 0.03, 0.985, 0.6, 1.98], [z0 + 0.3, 1, 0.56, 2.93], [z0 + 0.5, 1, 0.56, 2.97], [z1 - 0.08, 1, 0.56, 2.97], [z1, 0.97, 0.62, 2.9]], 1, cw);
  b.add(loft(cab, 24, e, tw)[0], M.paint);
  const cX = flank(cab, e, tw), cY = surface(cab, e, tw);
  // parabrisas (sigue la curvatura de la cabina), limpiaparabrisas y visera
  b.patch((u, v) => { const x = lerp(-0.86, 0.86, u) * cw * tw, z = lerp(z0 + 0.052, z0 + 0.272, v); return [x, cY(z, x) + 0.004, z - 0.012]; }, 10, 3, M.glass, [0, 0.3, -1]);
  b.box(W * 0.9, 0.1, 0.03, 0, 1.94, z0 + 0.012, M.black);
  for (const s of [-1, 1]) b.limb([s * 0.62, 2.04, z0 + 0.03], [s * 0.2, 2.34, z0 + 0.11], 0.009, 0.009, M.black, 4);
  b.box(W * 0.95, 0.03, 0.36, 0, 2.95, z0 + 0.08, M.black, -0.2);
  for (let k = -2; k <= 2; k++) b.box(0.07, 0.03, 0.02, k * 0.5, 2.925, z0 - 0.1, M.head, -0.2);       // luces de gálibo
  // frontal: calandra, paragolpes, faros y matrícula
  b.box(1.72, 0.74, 0.03, 0, 1.36, z0 - 0.004, M.black);
  for (let k = 0; k < 5; k++) b.box(1.62, 0.035, 0.03, 0, 1.08 + k * 0.14, z0 - 0.016, M.chrome);
  b.box(1.78, 0.03, 0.04, 0, 1.745, z0 - 0.008, M.chrome); b.box(1.78, 0.03, 0.04, 0, 0.985, z0 - 0.008, M.chrome);
  b.box(0.5, 0.075, 0.03, 0, 1.82, z0 - 0.004, M.accent);
  b.box(W * 0.985, 0.36, 0.2, 0, 0.72, z0 + 0.03, M.black);
  b.box(W * 0.9, 0.1, 0.12, 0, 0.52, z0 + 0.05, M.black);
  for (const s of [-1, 1]) {
    b.box(0.36, 0.13, 0.03, s * 0.9, 0.79, z0 - 0.065, M.head);
    b.box(0.12, 0.07, 0.03, s * 0.56, 0.66, z0 - 0.065, M.head);                                    // antiniebla
    b.box(0.36, 0.018, 0.035, s * 0.9, 0.87, z0 - 0.066, M.chrome);
  }
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.72, z0 - 0.072), M.plate);
  // costados: ventanillas, puertas, franja, estribos, pasos de rueda y retrovisores
  const zF = -hl + 1.35, xF = cw + 0.03 - ww / 2;
  for (const s of [-1, 1]) {
    b.side(s, z0 + 0.42, z0 + 1.3, 2.08, 2.74, cX, M.glass, 0.008);
    b.side(s, z0 + 1.46, z0 + 1.92, 2.08, 2.74, cX, M.glass, 0.008);
    for (const z of [z0 + 0.36, z0 + 1.38]) b.side(s, z - 0.008, z + 0.008, 1.02, 2.82, cX, M.black, 0.006);
    b.side(s, z0 + 0.36, z0 + 1.38, 1.02, 1.036, cX, M.black, 0.006);
    b.side(s, z0 + 1.2, z0 + 1.32, 1.9, 1.94, cX, M.chrome, 0.02);
    b.side(s, z0 + 0.05, z1 - 0.03, 1.66, 1.86, cX, M.accent, 0.007);
    for (const y of [0.64, 1.0]) { b.box(0.1, 0.05, 0.36, s * (cw - 0.02), y, z0 + 0.54, M.black); b.box(0.1, 0.008, 0.34, s * (cw - 0.015), y + 0.029, z0 + 0.54, M.chrome); }
    b.add(new THREE.CylinderGeometry(r + 0.1, r + 0.1, 0.4, 22, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(s * (cX(zF, 0.9) + 0.01 - 0.2), r - 0.02, zF), M.black);
    b.box(0.34, 0.5, 0.025, s * (cw - 0.2), 0.66, zF + r + 0.16, M.black);                          // faldilla
    b.limb([s * (cw - 0.03), 2.76, z0 + 0.36], [s * (hw + 0.24), 2.68, z0 + 0.3], 0.014, 0.014, M.black, 5);
    b.limb([s * (cw - 0.03), 2.02, z0 + 0.36], [s * (hw + 0.24), 2.1, z0 + 0.3], 0.014, 0.014, M.black, 5);
    b.box(0.2, 0.56, 0.07, s * (hw + 0.27), 2.39, z0 + 0.3, M.black);
    b.add(new THREE.PlaneGeometry(0.17, 0.36).translate(s * (hw + 0.27), 2.47, z0 + 0.337), M.chrome);
    b.add(new THREE.PlaneGeometry(0.17, 0.13).translate(s * (hw + 0.27), 2.19, z0 + 0.337), M.chrome);
    // bocinas, escapes verticales con protector y remate en bisel
    b.limb([s * 1.09, 3.03, z0 + 0.36], [s * 1.09, 3.03, z0 + 0.85], 0.045, 0.016, M.chrome, 10);
    const xs = s * (hw - 0.13), zs = z1 + 0.1;
    b.limb([xs, 0.95, zs], [xs, H + 0.1, zs], 0.062, 0.062, M.chrome, 12);
    b.cyl(0.082, 0.082, 1.1, xs, 2.0, zs, M.black, 'y', 12);
    b.limb([xs, H + 0.08, zs], [xs, H + 0.2, zs + 0.07], 0.062, 0.062, M.chrome, 12);
    b.add(new THREE.CircleGeometry(0.05, 12).rotateX(-Math.PI / 2 + 0.53).translate(xs, H + 0.2005, zs + 0.0703), M.black);
  }
  // deflector de techo
  const defl = sect([[z0 + 0.45, 0.78, 2.95, 3.0], [z0 + 1.1, 0.9, 2.95, 3.2], [z1 - 0.14, 0.96, 2.95, H], [z1 - 0.02, 0.96, 2.95, H]], 1, hw);
  const dg = loft(defl, 18, 0.35, 0.82, (k) => (k === defl.length ? 1 : 0));
  b.add(dg[0], M.paint); if (dg[1]) b.add(dg[1], M.black);
  const dY = surface(defl, 0.35, 0.82);
  b.ribbon(-0.42, 0.42, z0 + 0.55, z1 - 0.16, dY, M.accent, 0.008);
  // salpicadero (solo se ve desde dentro)
  b.box(W * 0.88, 0.4, 0.42, 0, 1.88, z0 + 0.29, M.black);
  // caja de carga: color de techo, franja de acento, cantoneras y puertas traseras
  const zb = z1 + 0.2, yb = 1.22, zm = (zb + hl) / 2, Lb = hl - zb;
  b.box(W, H - yb, Lb, 0, (H + yb) / 2, zm, M.roof);
  b.box(W + 0.02, 0.09, Lb + 0.02, 0, yb, zm, M.black);
  for (const s of [-1, 1]) {
    b.flat(s, zb + 0.07, hl - 0.07, 1.56, 2.02, hw + 0.006, M.paint);
    for (const y of [1.47, 2.06]) b.flat(s, zb + 0.07, hl - 0.07, y, y + 0.05, hw + 0.006, M.accent);
    for (const z of [zb + 0.03, hl - 0.03]) b.box(0.07, H - yb, 0.07, s * (hw - 0.02), (H + yb) / 2, z, M.chrome);
    b.box(0.06, 0.06, Lb, s * (hw - 0.015), H - 0.015, zm, M.chrome);
    b.box(0.13, 0.045, 0.03, s * (hw - 0.2), H - 0.07, hl + 0.012, M.tail);                         // gálibo trasero
    for (const y of [1.55, 2.3, 3.05]) b.box(0.05, 0.12, 0.03, s * (hw - 0.07), y, hl + 0.014, M.chrome);     // bisagras
    for (const x of [0.28, 0.8]) b.limb([s * x, yb + 0.08, hl + 0.03], [s * x, H - 0.1, hl + 0.03], 0.017, 0.017, M.chrome, 6);
    b.box(0.2, 0.05, 0.03, s * 0.28, 1.78, hl + 0.05, M.black);                                     // manetas
  }
  for (const z of [zb + 0.03, hl - 0.03]) b.box(W - 0.06, 0.06, 0.06, 0, H - 0.015, z, M.chrome);
  b.face(1, -hw + 0.07, hw - 0.07, 1.56, 2.02, hl + 0.006, M.paint);
  for (const y of [1.47, 2.06]) b.face(1, -hw + 0.07, hw - 0.07, y, y + 0.05, hl + 0.006, M.accent);
  b.box(0.022, H - yb - 0.12, 0.014, 0, (H + yb) / 2, hl + 0.006, M.black);
  // bastidor, ejes, depósitos, cajones y guardabarros
  for (const s of [-1, 1]) {
    b.box(0.09, 0.26, L - 1.3, s * 0.43, 0.98, 0.55, M.black);
    b.cyl(0.3, 0.3, 1.3, s * (hw - 0.34), 0.84, -0.86, M.chrome, 'z', 18);
    for (const z of [-1.3, -0.42]) b.cyl(0.306, 0.306, 0.05, s * (hw - 0.34), 0.84, z, M.black, 'z', 18);
    b.cyl(0.06, 0.06, 0.05, s * (hw - 0.34), 1.15, -1.0, M.black, 'y', 10);                          // tapón
    b.box(0.52, 0.42, 0.62, s * (hw - 0.3), 0.84, 0.3, M.black);
    b.box(0.5, 0.012, 0.6, s * (hw - 0.3), 1.056, 0.3, M.chrome);
    b.box(0.04, 0.03, 0.2, s * (hw - 0.035), 0.9, 0.3, M.chrome);
    b.box(0.64, 0.035, 2.62, s * 0.93, 1.1, hl - 1.45, M.black);
    b.box(0.62, 0.42, 0.025, s * 0.93, 0.8, hl - 0.13, M.black);
    b.box(0.62, 0.3, 0.025, s * 0.93, 0.96, hl - 2.77, M.black);
    b.box(0.34, 0.13, 0.04, s * (hw - 0.3), 0.9, hl - 0.005, M.tail);
    b.box(0.13, 0.03, 0.03, s * (hw - 0.62), 0.9, hl - 0.005, M.tail);
    b.cyl(0.06, 0.06, 0.3, s * 0.5, 0.72, hl - 0.13, M.chrome, 'z', 12);                             // salidas de escape
    b.disc(0.05, s * 0.5, 0.72, hl + 0.021, M.black, 'z+', 12);
  }
  for (const z of [hl - 2.1, hl - 0.8]) { b.cyl(0.075, 0.075, 1.9, 0, r, z, M.black, 'x', 8); b.sph(0.2, 0, r, z, M.black, 1, 1, 1.15); }
  b.cyl(0.05, 0.05, 2.1, 0, r, zF, M.black, 'x', 8);
  b.limb([0, 0.62, -0.3], [0, r, hl - 2.1], 0.04, 0.04, M.chrome, 6);                                // transmisión
  b.box(W * 0.98, 0.17, 0.06, 0, 0.9, hl - 0.04, M.black);
  b.box(W * 0.96, 0.11, 0.09, 0, 0.56, hl - 0.06, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.9, hl - 0.004), M.plate);
  const xR = hw - 0.03 - ww * rs / 2;
  const wheels = [[-xF, r, zF], [xF, r, zF]];
  for (const z of [hl - 2.1, hl - 0.8]) wheels.push([-xR, r, z], [xR, r, z]);
  return { geo: b.build(), kind: 'car', wheels, frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'truck', rearScale: rs,
    dims: { L, W, H }, exhaust: [[-0.5, 0.72, hl + 0.06], [0.5, 0.72, hl + 0.06]], flame: 1.6, hover: 0, glow: [],
    pov: { eye: [-0.6, 2.46, z0 + 0.88], type: 'wheel', wheel: [-0.6, 2.12, z0 + 0.52], wheelR: 0.25, pitch: 0.05 } };
}

// ───────── Autobús urbano de piso bajo: banda acristalada, puertas, rótulo de destino y equipos de techo ─────────
function buildBus(sh) {
  const L = sh.L || 10.5, W = sh.W || 2.55, H = sh.H || 3.0, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.48, ww = 0.3, rs = 1.75, e = 0.16, yR = H - 0.2, zF = -hl + 2.6, zR = hl - 2.1;
  const body = sect([[-hl, 0.93, 0.55, yR - 0.18], [-hl + 0.06, 0.985, 0.4, yR - 0.04], [-hl + 0.3, 1, 0.34, yR], [hl - 0.3, 1, 0.34, yR], [hl - 0.06, 0.985, 0.4, yR - 0.04], [hl, 0.94, 0.55, yR - 0.16]], 1, hw);
  const NB = 28, bg = loft(body, NB, e, 1, (k, j) => (k >= 0 && k < body.length && Math.abs(((j + 0.5) / NB) * Math.PI * 2 - Math.PI) < 1.0 ? 1 : 0));
  b.add(bg[0], M.paint); if (bg[1]) b.add(bg[1], M.roof);
  const bX = flank(body, e, 1), yW0 = 1.22, yW1 = 2.38, xs = hw + 0.005, zA = -hl + 0.36, zB = hl - 0.4;
  const doors = [[-hl + 0.5, -hl + 1.8], [-0.55, 0.85]];
  for (const s of [-1, 1]) {
    // banda de ventanas, montantes, franja de acento, zócalo y remate superior en color de techo
    b.flat(s, zA, zB, yW0, yW1, xs + 0.002, M.glass);
    b.side(s, zA, zB, yW1, yR - 0.1, bX, M.roof, 0.005);
    b.flat(s, zA, zB, 1.0, 1.17, xs, M.accent);
    b.flat(s, -hl + 0.3, hl - 0.3, 0.345, 0.5, xs, M.black);
    for (let z = zA + 1.42; z < zB - 0.5; z += 1.42) {
      if (s > 0 && doors.some(([d0, d1]) => z > d0 - 0.1 && z < d1 + 0.1)) continue;
      b.flat(s, z - 0.03, z + 0.03, yW0, yW1, xs + 0.005, M.black);
    }
    b.flat(s, zA, zB, yW0 + 0.52, yW0 + 0.535, xs + 0.005, M.black);                                // travesaño de las ventanas practicables
    // pasos de rueda
    for (const [z, x] of [[zF, hw], [zR, hw]]) b.add(new THREE.CylinderGeometry(r + 0.1, r + 0.1, 0.5, 22, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(s * (x + 0.01 - 0.25), r - 0.02, z), M.black);
    // retrovisores colgados por delante
    b.tube([[s * (hw - 0.06), yR - 0.2, -hl + 0.1], [s * (hw + 0.14), yR - 0.24, -hl - 0.2], [s * (hw + 0.16), yR - 0.5, -hl - 0.25]], 0.016, M.black, 6);
    b.box(0.2, 0.42, 0.075, s * (hw + 0.17), yR - 0.7, -hl - 0.25, M.accent);
    b.add(new THREE.PlaneGeometry(0.17, 0.37).translate(s * (hw + 0.17), yR - 0.7, -hl - 0.211), M.chrome);
    // luces
    for (const x of [0.98, 0.76]) { b.disc(0.085, s * x, 0.8, -hl - 0.012, M.head, 'z-'); b.add(new THREE.RingGeometry(0.085, 0.1, 16).rotateY(Math.PI).translate(s * x, 0.8, -hl - 0.011), M.chrome); }
    b.box(0.13, 0.5, 0.03, s * 1.04, 1.3, hl + 0.004, M.tail);
    b.box(0.13, 0.12, 0.03, s * 1.04, 0.92, hl + 0.004, M.head);
    b.box(0.11, 0.11, 0.03, s * 1.0, yR - 0.33, hl + 0.004, M.tail);
    b.limb([s * 0.55, 1.2, -hl - 0.012], [s * 0.1, 1.66, -hl - 0.014], 0.009, 0.009, M.black, 4);  // limpiaparabrisas
  }
  // puertas dobles acristaladas (lado derecho)
  for (const [d0, d1] of doors) {
    b.flat(1, d0, d1, 0.5, yW0 + 0.01, xs + 0.002, M.glass);
    for (const z of [d0, (d0 + d1) / 2, d1]) b.flat(1, z - 0.022, z + 0.022, 0.46, yW1 + 0.03, xs + 0.006, M.black);
    b.flat(1, d0, d1, 0.46, 0.5, xs + 0.006, M.black); b.flat(1, d0, d1, yW1, yW1 + 0.04, xs + 0.006, M.black);
    for (const z of [(d0 + d1) / 2 - 0.09, (d0 + d1) / 2 + 0.09]) b.flat(1, z - 0.012, z + 0.012, 1.1, 1.5, xs + 0.012, M.chrome);     // barras
  }
  b.flat(-1, zA, zA + 1.25, 0.95, yW0 + 0.01, xs + 0.002, M.glass);                                  // ventanilla baja del conductor
  // frontal: parabrisas, rótulo de destino, faros y paragolpes
  const zf = -hl - 0.004;
  b.face(-1, -1.1, 1.1, 1.08, yW1 + 0.19, zf, M.black);
  b.face(-1, -1.09, 1.09, 1.12, yW1 - 0.08, zf - 0.004, M.glass);
  b.quad([0.98, yW1 - 0.03, zf - 0.006], [-0.98, yW1 - 0.03, zf - 0.006], [-0.98, yW1 + 0.17, zf - 0.006], [0.98, yW1 + 0.17, zf - 0.006], M.sign, [0, 0, -1]);
  b.face(-1, -1.16, 1.16, 0.64, 0.96, zf, M.black);
  b.box(W * 0.95, 0.22, 0.14, 0, 0.5, -hl + 0.03, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.76, zf - 0.006), M.plate);
  b.face(-1, -0.6, 0.6, 0.99, 1.05, zf - 0.002, M.accent);
  // zaga: luneta, rótulo, rejilla del motor, paragolpes y escape
  const zt = hl + 0.004;
  b.face(1, -1.0, 1.0, 1.66, yW1 - 0.06, zt, M.glass);
  b.quad([-0.62, yW1 + 0.0, zt], [0.62, yW1 + 0.0, zt], [0.62, yW1 + 0.155, zt], [-0.62, yW1 + 0.155, zt], M.sign, [0, 0, 1]);
  b.face(1, -0.8, 0.8, 0.72, 1.46, zt, M.black);
  for (let k = 0; k < 6; k++) b.box(1.5, 0.022, 0.02, 0, 0.82 + k * 0.11, hl + 0.012, M.tire);
  b.face(1, -0.92, 0.92, 1.52, 1.6, zt, M.accent);
  b.box(W * 0.95, 0.22, 0.14, 0, 0.5, hl - 0.03, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.5, hl + 0.045), M.plate);
  b.cyl(0.055, 0.055, 0.2, -0.86, 0.41, hl - 0.02, M.chrome, 'z', 12);
  b.disc(0.045, -0.86, 0.41, hl + 0.081, M.black, 'z+', 12);
  // techo: climatización, módulo trasero y trampillas
  const ac = sect([[-1.7, 0.56, yR - 0.03, yR + 0.1], [-1.5, 0.7, yR - 0.03, H], [1.0, 0.7, yR - 0.03, H], [1.3, 0.58, yR - 0.03, yR + 0.12]], 1, hw);
  b.add(loft(ac, 16, 0.3, 0.86)[0], M.roof);
  const acY = surface(ac, 0.3, 0.86);
  for (const z of [-1.05, 0.05]) b.ribbon(-0.52, 0.52, z, z + 0.7, acY, M.black, 0.006);
  b.add(loft(sect([[2.5, 0.5, yR - 0.03, yR + 0.08], [2.7, 0.62, yR - 0.03, yR + 0.17], [4.5, 0.62, yR - 0.03, yR + 0.17], [4.7, 0.5, yR - 0.03, yR + 0.06]], 1, hw), 14, 0.3, 0.86)[0], M.roof);
  for (const z of [-3.3, 1.9]) { b.box(0.74, 0.03, 0.74, 0, yR + 0.012, z, M.black); b.box(0.64, 0.03, 0.64, 0, yR + 0.03, z, M.roof); }
  // puesto de conducción (solo se ve desde dentro)
  b.box(W * 0.86, 0.5, 0.46, 0, 1.27, -hl + 0.3, M.black);
  const xF = hw + 0.035 - ww / 2, xR = hw + 0.035 - ww * rs / 2;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zF], [xF, r, zF], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'truck', rearScale: rs,
    dims: { L, W, H }, exhaust: [[-0.86, 0.41, hl + 0.12]], flame: 1.5, hover: 0, glow: [],
    pov: { eye: [-0.72, 2.0, -hl + 0.95], type: 'wheel', wheel: [-0.72, 1.6, -hl + 0.54], wheelR: 0.25, pitch: 0.05 } };
}

// ───────── Monster truck: pick-up muy elevada sobre ruedas gigantes, chasis tubular y amortiguadores a la vista ─────────
function buildMonster(sh) {
  const lift = sh.lift || 1.0, r = sh.bigR || 0.8, ww = 0.62, b = new Builder();
  const base = buildCar({ ...sh, kind: 'car' }, true), hl = sh.L / 2, hw = sh.W / 2;      // carrocería de pick-up con todo su detalle
  b.merge(base.geo, 0, lift, 0);
  const zf = base.wheels[0][2], zr = base.wheels[2][2], wx = hw + 0.19, yc = lift + sh.clear - 0.04, top = lift + sh.H;
  // chasis tubular en color de acento
  for (const s of [-1, 1]) {
    b.tube([[s * 0.42, yc, zf - 0.55], [s * 0.42, yc, zr + 0.55]], 0.045, M.accent, 8);
    b.tube([[s * 0.36, yc - 0.3, zf + 0.45], [s * 0.36, yc - 0.3, zr - 0.45]], 0.04, M.accent, 8);
    for (let k = 0; k < 6; k++) {
      const za = lerp(zf + 0.45, zr - 0.45, k / 6), zb = lerp(zf + 0.45, zr - 0.45, (k + 1) / 6);
      b.limb([s * 0.36, yc - 0.3, k % 2 ? zb : za], [s * 0.42, yc, k % 2 ? za : zb], 0.025, 0.025, M.accent, 6);
    }
    b.limb([s * 0.42, yc, zf - 0.55], [s * 0.36, yc - 0.3, zf + 0.45], 0.035, 0.035, M.accent, 6);
    b.limb([s * 0.42, yc, zr + 0.55], [s * 0.36, yc - 0.3, zr - 0.45], 0.035, 0.035, M.accent, 6);
  }
  for (const z of [zf - 0.55, zr + 0.55]) b.limb([-0.42, yc, z], [0.42, yc, z], 0.04, 0.04, M.accent, 6);
  for (const z of [zf + 0.45, 0, zr - 0.45]) b.limb([-0.36, yc - 0.3, z], [0.36, yc - 0.3, z], 0.035, 0.035, M.accent, 6);
  b.box(0.66, 0.025, 1.1, 0, yc - 0.36, 0, M.chrome);                                               // protector de bajos
  b.box(0.34, 0.3, 0.46, 0, yc - 0.16, 0.05, M.black);                                              // caja de transferencia
  for (const [z, dir] of [[zf, 1], [zr, -1]]) {
    // eje rígido, diferencial, tirantes, transmisión y dos amortiguadores por rueda
    b.cyl(0.085, 0.085, 2 * wx - ww + 0.12, 0, r, z, M.black, 'x', 10);
    b.sph(0.25, 0, r, z, M.chrome, 1.15, 1, 1);
    b.limb([0, r + 0.05, z + dir * 0.22], [0, yc - 0.18, dir * 0.1 + 0.05], 0.04, 0.04, M.chrome, 8);
    for (const s of [-1, 1]) {
      b.limb([s * 0.6, r + 0.09, z], [s * 0.38, yc - 0.06, z + dir * 1.05], 0.032, 0.032, M.accent, 6);
      b.limb([s * 0.62, r - 0.09, z], [s * 0.36, yc - 0.3, z + dir * 1.15], 0.032, 0.032, M.accent, 6);
      for (const d of [-0.17, 0.17]) {
        const A = [s * 0.72, r + 0.1, z + d], B = [s * 0.56, yc + 0.5, z + d * 1.7], at = (t) => A.map((v, i) => lerp(v, B[i], t));
        b.limb(A, B, 0.028, 0.028, M.chrome, 8);
        b.limb(at(0.08), at(0.62), 0.062, 0.062, M.accent, 10);                                     // muelle
        b.limb(at(0.6), at(0.95), 0.045, 0.045, M.black, 8);
      }
    }
  }
  b.limb([-0.78, r - 0.04, zf - 0.24], [0.78, r - 0.04, zf - 0.24], 0.022, 0.022, M.chrome, 6);    // barra de dirección
  // defensa delantera, arco antivuelco y barra de focos
  b.tube([[-0.52, lift + sh.clear + 0.12, -hl - 0.1], [-0.52, lift + sh.nose + 0.02, -hl - 0.13], [0.52, lift + sh.nose + 0.02, -hl - 0.13], [0.52, lift + sh.clear + 0.12, -hl - 0.1]], 0.032, M.chrome, 8);
  b.limb([-0.52, lift + sh.clear + 0.4, -hl - 0.115], [0.52, lift + sh.clear + 0.4, -hl - 0.115], 0.026, 0.026, M.chrome, 8);
  const zh = sh.cabR * hl + 0.24, yd = lift + sh.deck - 0.02, hx = hw * 0.8;
  b.tube([[-hx - 0.03, yd, zh], [-hx, top + 0.1, zh], [hx, top + 0.1, zh], [hx + 0.03, yd, zh]], 0.045, M.chrome, 8);
  for (const s of [-1, 1]) {
    b.limb([s * hx, top + 0.06, zh], [s * (hx - 0.02), yd, zh + 1.05], 0.036, 0.036, M.chrome, 8);
    b.limb([s * hx, (top + yd) / 2, zh], [s * (hx - 0.01), yd, zh + 0.5], 0.026, 0.026, M.chrome, 6);
  }
  b.box(hx * 1.9, 0.045, 0.06, 0, top + 0.17, zh - 0.01, M.black);
  b.box(0.36, 0.035, 0.02, 0, top + 0.17, zh + 0.03, M.tail);                                        // tercera luz de freno
  for (let k = 0; k < 5; k++) {
    const x = lerp(-hx * 0.82, hx * 0.82, k / 4);
    b.cyl(0.085, 0.07, 0.1, x, top + 0.27, zh - 0.02, M.black, 'z', 14);
    b.disc(0.074, x, top + 0.27, zh - 0.071, M.head, 'z-', 14);
  }
  const ex = base.exhaust.map(([x, y, z]) => [x, y + lift, z]);
  return { geo: b.build(), kind: 'car', wheels: [[-wx, r, zf], [wx, r, zf], [-wx, r, zr], [wx, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'monster', rearScale: 1,
    dims: { L: sh.L, W: 2 * wx + ww, H: top + 0.36 }, exhaust: ex, flame: 1.3, hover: 0, glow: [],
    pov: { eye: [base.pov.eye[0], base.pov.eye[1] + lift, base.pov.eye[2]], type: 'wheel', wheel: [base.pov.wheel[0], base.pov.wheel[1] + lift, base.pov.wheel[2]], wheelR: 0.19, pitch: 0 } };
}

// ───────── Tanque: casco, torre, cañón largo, faldones, cadenas con eslabones y ruedas de rodaje ─────────
function buildTank(sh) {
  const b = new Builder(), r = 0.33, ww = 0.4, tx = 1.33, tw = 0.58, th = 0.08, R = r + th / 2;
  const zw = [0, 1, 2, 3, 4, 5].map((k) => -1.85 + k * 0.74), yw = r + th, zi = 2.74, yi = 0.68;
  // recorrido de la cadena: tramos rectos tangentes y arcos alrededor de las ruedas extremas, la tensora y la tractora
  const circ = [[zw[0], yw], [zw[5], yw], [zi, yi], [-zi, yi]], segs = [];
  let total = 0;
  for (let i = 0; i < 4; i++) {
    const A = circ[i], B = circ[(i + 1) % 4], C = circ[(i + 2) % 4];
    const d1 = Math.atan2(B[1] - A[1], B[0] - A[0]), d2 = Math.atan2(C[1] - B[1], C[0] - B[0]);
    let da = d2 - d1; while (da < 0) da += Math.PI * 2;
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    segs.push({ len, at: (s) => [A[0] + Math.sin(d1) * R + Math.cos(d1) * s, A[1] - Math.cos(d1) * R + Math.sin(d1) * s, d1] });
    segs.push({ len: da * R, at: (s) => { const a = d1 + s / R; return [B[0] + Math.sin(a) * R, B[1] - Math.cos(a) * R, a]; } });
    total += len + da * R;
  }
  const nl = Math.round(total / 0.155), step = total / nl, link = [];
  let off = 0;
  for (const sg of segs) { let s = off; for (; s < sg.len - 1e-6; s += step) link.push(sg.at(s)); off = s - sg.len; }
  for (const s of [-1, 1]) for (const [z, y, a] of link) {
    const m = new THREE.Matrix4().makeRotationX(-a).setPosition(s * tx, y, z);
    b.add(new THREE.BoxGeometry(tw, 0.06, step - 0.024).translate(0, 0.01, 0), M.black, m);        // eslabón (+y local = hacia dentro)
    b.add(new THREE.BoxGeometry(tw * 0.94, 0.02, 0.05).translate(0, -0.03, 0), M.black, m);        // garra
  }
  const wheels = [];
  for (const s of [-1, 1]) { for (const z of zw) wheels.push([s * tx, yw, z]); wheels.push([s * tx, yi, -zi], [s * tx, yi, zi]); }
  // casco inferior (entre cadenas) y superior (cubre las cadenas, con el glacis inclinado)
  const low = sect([[-3.22, 0.9, 0.88, 1.04], [-2.86, 1, 0.52, 1.12], [-2.2, 1, 0.42, 1.16], [2.5, 1, 0.42, 1.16], [2.95, 1, 0.62, 1.16], [3.14, 0.96, 0.8, 1.12]], 1, 1.02);
  b.add(loft(low, 16, 0.18, 1)[0], M.paint);
  const up = sect([[-3.3, 0.9, 1.02, 1.1], [-3.12, 0.97, 1.1, 1.2], [-2.15, 1, 1.15, 1.5], [-1.7, 1, 1.15, 1.52], [2.55, 1, 1.15, 1.52], [3.2, 1, 1.15, 1.44], [3.3, 0.97, 1.17, 1.38]], 1, 1.64);
  b.add(loft(up, 24, 0.16, 0.9)[0], M.paint);
  const uY = surface(up, 0.16, 0.9);
  for (const s of [-1, 1]) {
    // faldones en cinco paneles, guardabarros de goma y franja
    for (let k = 0; k < 5; k++) b.box(0.03, 0.5, 1.02, s * 1.65, 0.95, -2.03 + k * 1.04, M.paint);
    b.flat(s, -2.5, -1.56, 1.0, 1.1, 1.667, M.accent);
    b.box(tw, 0.3, 0.02, s * tx, 0.94, -3.3, M.tire); b.box(tw, 0.34, 0.02, s * tx, 0.93, 3.31, M.tire);
    // faros con protector, ganchos, cajones y luces traseras
    b.box(0.18, 0.12, 0.1, s * 1.18, 1.34, -2.86, M.black);
    b.disc(0.05, s * 1.18, 1.34, -2.911, M.head, 'z-', 12);
    b.tube([[s * 1.06, 1.26, -2.93], [s * 1.06, 1.44, -2.9], [s * 1.3, 1.44, -2.9], [s * 1.3, 1.26, -2.93]], 0.01, M.black, 4);
    b.box(0.07, 0.15, 0.12, s * 0.62, 0.9, -3.23, M.black); b.box(0.07, 0.15, 0.12, s * 0.62, 0.86, 3.16, M.black);
    b.box(0.34, 0.13, 0.95, s * 1.27, 1.585, 1.5, M.paint);
    b.box(0.3, 0.012, 0.03, s * 1.27, 1.655, 1.5, M.black);
    b.box(0.16, 0.07, 0.03, s * 1.36, 1.3, 3.305, M.tail);
    // rejillas del motor y del escape
    b.box(0.92, 0.02, 0.86, s * 0.56, uY(2.7, 0.56) + 0.004, 2.72, M.black, -0.06);
    for (let k = 0; k < 6; k++) b.box(0.86, 0.022, 0.03, s * 0.56, uY(2.36 + k * 0.145, 0.56) + 0.018, 2.36 + k * 0.145, M.paint);
    b.box(0.56, 0.2, 0.05, s * 0.9, 1.3, 3.295, M.black);
    for (let k = 0; k < 4; k++) b.box(0.5, 0.016, 0.03, s * 0.9, 1.235 + k * 0.045, 3.325, M.chrome);
    b.limb([s * 0.5, uY(-2.6, 0.5) + 0.03, -2.6], [s * 1.0, uY(-1.9, 1.0) + 0.03, -1.9], 0.018, 0.018, M.black, 5);     // cable de remolque
  }
  // escotilla y periscopios del conductor
  b.cyl(0.25, 0.25, 0.035, 0, 1.53, -1.98, M.paint, 'y', 18);
  b.cyl(0.27, 0.27, 0.012, 0, 1.512, -1.98, M.black, 'y', 18);
  for (const x of [-0.17, 0, 0.17]) { b.box(0.13, 0.05, 0.06, x, 1.5, -2.3, M.black, -0.36); b.box(0.11, 0.035, 0.01, x, 1.492, -2.335, M.glass, -0.36); }
  // torre (color de techo), anillo, mantelete y cañón
  const tur = sect([[-1.45, 0.42, 1.56, 1.84], [-1.2, 0.8, 1.52, 2.0], [-0.4, 1.08, 1.5, 2.1], [0.9, 1.1, 1.5, 2.12], [1.7, 0.98, 1.5, 2.08], [2.3, 0.8, 1.58, 2.02], [2.42, 0.72, 1.62, 1.96]]);
  b.add(loft(tur, 24, 0.3, 0.78)[0], M.roof);
  const tY = surface(tur, 0.3, 0.78), tX = flank(tur, 0.3, 0.78), gy = 1.74;
  b.cyl(1.0, 1.0, 0.07, 0, 1.5, 0.4, M.black, 'y', 28);
  b.add(loft(sect([[-1.78, 0.2, 1.6, 1.88], [-1.62, 0.34, 1.56, 1.94], [-1.36, 0.4, 1.54, 1.98]]), 14, 0.5, 0.85)[0], M.roof);
  b.cyl(0.082, 0.09, 2.9, 0, gy, -3.16, M.paint, 'z', 14);
  b.cyl(0.105, 0.105, 0.5, 0, gy, -2.15, M.paint, 'z', 14);
  b.cyl(0.1, 0.13, 0.12, 0, gy, -3.36, M.paint, 'z', 14); b.cyl(0.13, 0.13, 0.42, 0, gy, -3.09, M.paint, 'z', 14); b.cyl(0.13, 0.1, 0.12, 0, gy, -2.82, M.paint, 'z', 14);      // evacuador de humos
  b.cyl(0.094, 0.094, 0.09, 0, gy, -4.22, M.accent, 'z', 14);
  b.cyl(0.105, 0.105, 0.24, 0, gy, -4.49, M.black, 'z', 14);
  b.disc(0.07, 0, gy, -4.611, M.tire, 'z-', 14);
  b.limb([0.3, 1.8, -1.4], [0.3, 1.8, -1.95], 0.02, 0.016, M.black, 6);                              // ametralladora coaxial
  // cúpula del jefe de carro (centrada), escotilla del cargador con ametralladora, visor y lanzafumígenos
  b.cyl(0.31, 0.28, 0.17, 0, 2.2, 0.75, M.roof, 'y', 18);
  b.cyl(0.25, 0.25, 0.03, 0, 2.3, 0.75, M.black, 'y', 18);
  b.cyl(0.22, 0.2, 0.025, 0, 2.325, 0.75, M.roof, 'y', 18);
  for (let k = -2; k <= 2; k++) { const a = k * 0.5; b.add(new THREE.BoxGeometry(0.12, 0.05, 0.02).translate(0, 0, -0.305).rotateY(-a).translate(0, 2.22, 0.75), M.glass); }
  b.cyl(0.25, 0.25, 0.03, 0.56, tY(0.25, 0.56) + 0.012, 0.25, M.black, 'y', 16);
  b.cyl(0.22, 0.22, 0.03, 0.56, tY(0.25, 0.56) + 0.03, 0.25, M.roof, 'y', 16);
  b.limb([0.56, 2.12, -0.12], [0.56, 2.33, -0.12], 0.028, 0.022, M.black, 6);
  b.limb([0.56, 2.36, 0.2], [0.56, 2.36, -0.82], 0.024, 0.016, M.black, 6);
  b.box(0.07, 0.1, 0.34, 0.56, 2.36, 0.02, M.black); b.box(0.12, 0.13, 0.2, 0.67, 2.33, -0.02, M.black);
  b.box(0.3, 0.2, 0.36, -0.6, 2.19, -0.52, M.roof);
  b.add(new THREE.PlaneGeometry(0.22, 0.12).rotateY(Math.PI).translate(-0.6, 2.2, -0.702), M.glass);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const z = -0.5 + (k >> 1) * 0.15, y = 1.8 + (k & 1) * 0.11, x = tX(z, y);
      b.limb([s * (x - 0.02), y, z], [s * (x + 0.1), y + 0.07, z - 0.2], 0.042, 0.042, M.black, 8);
    }
    b.side(s, 0.3, 1.0, 1.72, 1.86, tX, M.accent, 0.006);                                            // marca táctica
    b.limb([s * 0.78, 2.04, 2.1], [s * 0.78, 3.3, 2.28], 0.012, 0.004, M.black, 5);                  // antenas
    b.cyl(0.03, 0.03, 0.08, s * 0.78, 2.07, 2.1, M.black, 'y', 8);
    for (const y of [1.7, 1.96]) b.limb([s * 0.82, y, 2.3], [s * 0.86, y, 2.78], 0.016, 0.016, M.black, 5);
    for (const z of [2.5, 2.78]) b.limb([s * 0.85, 1.7, z], [s * 0.85, 1.96, z], 0.014, 0.014, M.black, 5);
  }
  for (const y of [1.7, 1.96]) b.limb([-0.86, y, 2.78], [0.86, y, 2.78], 0.016, 0.016, M.black, 5);  // cesta de la torre
  b.box(1.5, 0.02, 0.36, 0, 1.69, 2.6, M.black);
  b.cyl(0.11, 0.11, 1.4, 0, 1.82, 2.62, M.tire, 'x', 10);                                            // lona enrollada
  for (const x of [-0.45, 0.45]) b.cyl(0.115, 0.115, 0.04, x, 1.82, 2.62, M.black, 'x', 10);
  return { geo: b.build(), kind: 'car', wheels, frontWheels: 0, wheelR: r, wheelW: ww, wheelStyle: 'tank', rearScale: 1,
    dims: { L: 7.2, W: 3.32, H: 2.4 }, exhaust: [[-0.9, 1.3, 3.36], [0.9, 1.3, 3.36]], flame: 1.3, hover: 0, glow: [],
    pov: { eye: [0, 2.8, 0.55], type: 'own', wheel: null, wheelR: 0, pitch: 0.05 } };
}

// ═════════ Motos y especiales de la versión 0.8 (sidecar, ciclomotor, escúteres, cross, trikes, chopper, motocarro y tráiler) ═════════
// Construye una parte centrada en x = 0 y la añade desplazada en x (y en z): piloto, guardabarros o moto fuera del eje
const shifted = (b, x, fn, z = 0) => { const s = new Builder(); fn(s); return b.merge(s.build(), x, 0, z); };

// ───────── Moto clásica con sidecar: bóxer de cilindros opuestos, sillín de muelles y barquilla con pasajero ─────────
function buildSidecar(sh) {
  const b = new Builder(), r = 0.33, ww = 0.1, zf = -0.74, zr = 0.7, xm = -0.47, xs = 0.39, xw = 0.83, zw = 0.3;
  shifted(b, xm, (m) => {
    // cuadro rígido de doble cuna y horquilla telescópica con fuelles
    m.limb([0, 0.97, -0.45], [0, 0.8, 0.2], 0.026, 0.026, M.black, 6);
    for (const s of [-1, 1]) {
      m.tube([[s * 0.04, 0.93, -0.46], [s * 0.09, 0.27, -0.26], [s * 0.1, 0.25, 0.3], [s * 0.1, r, zr]], 0.02, M.black, 6);
      m.limb([s * 0.07, 0.8, 0.2], [s * 0.1, r, zr], 0.018, 0.018, M.black, 6);
      m.limb([s * 0.09, r, zf], [s * 0.09, 1.0, -0.47], 0.02, 0.02, M.chrome, 8);
      m.limb([s * 0.09, 0.52, -0.663], [s * 0.09, 0.84, -0.535], 0.034, 0.034, M.black, 8);
    }
    m.box(0.25, 0.03, 0.07, 0, 0.99, -0.474, M.black, 0.38);
    m.box(0.25, 0.03, 0.07, 0, 0.86, -0.527, M.black, 0.38);
    m.cyl(0.1, 0.06, 0.15, 0, 0.9, -0.61, M.black, 'z', 16);
    m.cyl(0.106, 0.106, 0.02, 0, 0.9, -0.68, M.chrome, 'z', 16);
    m.disc(0.094, 0, 0.9, -0.691, M.head, 'z-');
    m.cyl(0.045, 0.045, 0.04, 0, 1.04, -0.53, M.chrome, 'y', 12);                                   // velocímetro
    m.fender(zf, r, r + 0.03, 0.16, -1.0, 1.1, M.paint, 0.05);
    m.fender(zr, r, r + 0.03, 0.18, -0.7, 1.45, M.paint, 0.05);
    // bóxer: cárter, cambio y un cilindro aleteado a cada lado
    m.box(0.24, 0.26, 0.4, 0, 0.44, -0.04, M.black);
    m.box(0.2, 0.2, 0.22, 0, 0.42, 0.26, M.black);
    m.cyl(0.1, 0.1, 0.05, 0, 0.44, -0.255, M.chrome, 'z', 14);
    for (const s of [-1, 1]) {
      m.cyl(0.075, 0.075, 0.2, s * 0.22, 0.44, -0.07, M.black, 'x', 12);
      for (let k = 0; k < 5; k++) m.cyl(0.1, 0.1, 0.012, s * (0.15 + k * 0.035), 0.44, -0.07, M.chrome, 'x', 12);
      m.cyl(s > 0 ? 0.085 : 0.07, s > 0 ? 0.07 : 0.085, 0.05, s * 0.345, 0.44, -0.07, M.chrome, 'x', 12);
      m.limb([s * 0.2, 0.52, -0.07], [s * 0.12, 0.6, 0.1], 0.018, 0.018, M.chrome, 5);            // admisión
      // escapes: colector hacia abajo y silenciador de cola de pez
      m.tube([[s * 0.28, 0.4, -0.15], [s * 0.26, 0.24, -0.08], [s * 0.2, 0.22, 0.45]], 0.022, M.chrome, 6);
      m.limb([s * 0.2, 0.22, 0.42], [s * 0.2, 0.27, 1.0], 0.04, 0.05, M.chrome, 10);
      m.disc(0.04, s * 0.2, 0.27, 1.004, M.black, 'z+', 10);
      m.box(0.1, 0.025, 0.05, s * 0.2, 0.335, 0.2, M.black);                                        // estriberas
      m.cyl(0.03, 0.03, 0.12, s * 0.1, 0.73, 0.5, M.chrome, 'y', 8);                                // muelles del sillín
    }
    // depósito con rodilleras de goma, sillín y almohadilla del pasajero
    const tank = sect([[-0.44, 0.07, 0.8, 0.9], [-0.34, 0.15, 0.77, 1.0], [-0.12, 0.17, 0.76, 1.02], [0.1, 0.14, 0.77, 0.96], [0.22, 0.07, 0.79, 0.88]]);
    m.add(loft(tank, 16, 0.62, 0.8)[0], M.paint);
    const tY = surface(tank, 0.62, 0.8), tX = flank(tank, 0.62, 0.8);
    m.cyl(0.04, 0.04, 0.02, 0, tY(-0.26, 0) + 0.012, -0.26, M.chrome, 'y', 12);
    for (const s of [-1, 1]) { m.side(s, -0.3, 0.02, 0.82, 0.93, tX, M.black, 0.006); m.side(s, -0.38, 0.14, 0.94, 0.965, tX, M.accent, 0.006); }
    m.add(loft(sect([[0.14, 0.1, 0.8, 0.87], [0.3, 0.17, 0.79, 0.88], [0.46, 0.18, 0.8, 0.9], [0.56, 0.12, 0.83, 0.9]]), 14, 0.6, 0.85)[0], M.black);
    m.add(loft(sect([[0.62, 0.1, 0.74, 0.8], [0.78, 0.13, 0.735, 0.8], [0.96, 0.09, 0.7, 0.76]]), 12, 0.6, 0.85)[0], M.black);
    // manillar ancho, retrovisores redondos, piloto trasero y matrícula
    m.tube([[-0.36, 1.08, -0.28], [-0.26, 1.1, -0.42], [-0.08, 1.04, -0.47], [0.08, 1.04, -0.47], [0.26, 1.1, -0.42], [0.36, 1.08, -0.28]], 0.013, M.chrome, 6);
    for (const s of [-1, 1]) {
      m.limb([s * 0.07, 0.99, -0.47], [s * 0.08, 1.04, -0.47], 0.015, 0.015, M.chrome, 6);
      m.limb([s * 0.33, 1.085, -0.32], [s * 0.375, 1.078, -0.255], 0.019, 0.019, M.tire, 8);
      m.limb([s * 0.3, 1.1, -0.38], [s * 0.36, 1.28, -0.4], 0.006, 0.006, M.chrome, 4);
      m.cyl(0.055, 0.055, 0.015, s * 0.37, 1.31, -0.4, M.chrome, 'z', 12);
    }
    m.box(0.07, 0.05, 0.04, 0, 0.535, 1.035, M.tail);
    m.box(0.2, 0.13, 0.012, 0, 0.42, 1.078, M.black);
    m.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.42, 1.085), M.plate);
    rider(m, { hip: [0.965, 0.36], sho: [1.46, 0.26], head: [1.675, 0.23],
      hands: (s) => [s * 0.35, 1.11, -0.29], elbow: (s) => [s * 0.8, -0.7, 0.3],
      feet: (s) => [s * 0.2, 0.43, 0.22], knee: (s) => [s * 0.3, 0.6, -1] });
  });
  // barquilla: casco en forma de bote, hueco del pasajero, parabrisas y faro
  const car = sect([[-1.12, 0.05, 0.5, 0.62], [-0.98, 0.17, 0.4, 0.72], [-0.7, 0.29, 0.31, 0.8], [-0.2, 0.345, 0.28, 0.84], [0.35, 0.345, 0.28, 0.84], [0.75, 0.3, 0.32, 0.8], [1.0, 0.2, 0.42, 0.72], [1.1, 0.08, 0.52, 0.64]]);
  const cY = surface(car, 0.6, 0.86), cX = flank(car, 0.6, 0.86);
  shifted(b, xs, (c) => {
    c.add(loft(car, 20, 0.6, 0.86)[0], M.paint);
    c.ribbon(-0.2, 0.2, -0.3, 0.5, cY, M.black, 0.006, 6);
    const rim = [[-0.21, -0.31], [0.21, -0.31], [0.21, 0.51], [-0.21, 0.51], [-0.21, -0.31]].map(([x, z]) => [x, cY(z, x) + 0.012, z]);
    c.tube(rim, 0.012, M.chrome, 5);
    const wy = cY(-0.33, 0);
    c.quad([-0.21, wy, -0.33], [0.21, wy, -0.33], [0.17, wy + 0.17, -0.22], [-0.17, wy + 0.17, -0.22], M.glass, [0, 0.4, -1]);
    c.tube([[-0.21, wy, -0.33], [-0.17, wy + 0.17, -0.22], [0.17, wy + 0.17, -0.22], [0.21, wy, -0.33]], 0.008, M.chrome, 5);
    for (const s of [-1, 1]) c.side(s, -0.9, 0.9, 0.55, 0.6, cX, M.accent, 0.006);
    c.cyl(0.05, 0.035, 0.08, 0, 0.6, -1.13, M.chrome, 'z', 12);
    c.disc(0.043, 0, 0.6, -1.171, M.head, 'z-', 12);
    c.ribbon(-0.24, 0.24, 0.62, 0.632, cY, M.black, 0.005, 6);                                     // tapa del maletero
    c.box(0.08, 0.015, 0.02, 0, cY(0.9, 0) + 0.015, 0.9, M.chrome);
    c.box(0.07, 0.04, 0.03, 0, 0.6, 1.095, M.tail);
    // pasajero recostado, con las manos en el borde
    rider(c, { hip: [0.6, 0.22], sho: [1.06, 0.34], head: [1.275, 0.33],
      hands: (s) => [s * 0.2, 0.87, -0.22], elbow: (s) => [s * 0.9, -0.5, 0.3],
      feet: (s) => [s * 0.1, 0.42, -0.55], knee: () => [0, 1, -0.3] });
  });
  // bastidor del sidecar y su rueda, con guardabarros y piloto
  b.tube([[xm + 0.1, 0.27, -0.26], [xs, 0.25, -0.5], [xw - 0.1, 0.27, zw - 0.1]], 0.022, M.black, 6);
  b.limb([xm + 0.1, 0.27, 0.3], [xw - 0.07, r, zw], 0.022, 0.022, M.black, 6);
  b.limb([xm + 0.08, 0.8, 0.2], [xs - 0.3, 0.5, 0.25], 0.016, 0.016, M.black, 6);
  b.limb([xm + 0.06, 0.9, -0.4], [xs - 0.26, 0.5, -0.5], 0.016, 0.016, M.black, 6);
  shifted(b, xw, (f) => f.fender(zw, r, r + 0.03, 0.17, -1.1, 1.1, M.paint, 0.05));
  b.sph(0.03, xw, r + 0.385, zw - 0.06, M.head, 1, 0.7, 1.4);
  b.box(0.05, 0.035, 0.03, xw, r + 0.2, zw + 0.345, M.tail);
  return { geo: b.build(), kind: 'car', wheels: [[xm, r, zf], [xm, r, zr], [xw, r, zw]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: 1.15,
    dims: { L: 2.3, W: 1.8, H: 1.83 }, exhaust: [[xm - 0.2, 0.27, 1.05], [xm + 0.2, 0.27, 1.05]], flame: 0.85, hover: 0, glow: [],
    pov: { eye: [xm, 1.34, 0.14], type: 'bars', wheel: null, wheelR: 0, pitch: 0.08 } };
}

// ───────── Ciclomotor de pedales: cuadro abierto, depósito bajo el asiento, ruedas finas y portabultos ─────────
function buildMoped(sh) {
  const b = new Builder(), r = 0.29, ww = 0.058, zf = -0.6, zr = 0.56;
  // cuadro: tubo único de la pipa al pedalier, tubo del sillín y tirantes
  b.tube([[0, 0.86, -0.37], [0, 0.44, -0.2], [0, 0.3, 0.04]], 0.034, M.paint, 8);
  b.limb([0, 0.3, 0.04], [0, 0.76, 0.2], 0.026, 0.026, M.paint, 8);
  b.limb([0, 0.72, -0.43], [0, 0.96, -0.335], 0.03, 0.03, M.paint, 8);
  b.box(0.14, 0.03, 0.06, 0, 0.705, -0.437, M.chrome, -0.37);
  for (const s of [-1, 1]) {
    b.limb([s * 0.05, r, zf], [s * 0.05, 0.7, -0.44], 0.013, 0.013, M.chrome, 6);                   // horquilla
    b.limb([s * 0.05, 0.5, -0.518], [s * 0.05, 0.67, -0.452], 0.021, 0.021, M.black, 6);
    b.limb([s * 0.05, 0.3, 0.06], [s * 0.06, r, zr], 0.014, 0.014, M.paint, 6);                     // vainas
    b.limb([0, 0.74, 0.18], [s * 0.075, 0.73, 0.46], 0.012, 0.012, M.paint, 5);
    b.limb([s * 0.075, 0.73, 0.44], [s * 0.07, r + 0.02, zr], 0.008, 0.008, M.chrome, 5);           // amortiguadores
    b.limb([s * 0.0745, 0.68, 0.456], [s * 0.0715, 0.44, 0.524], 0.022, 0.022, M.chrome, 8);
  }
  // depósito bajo el asiento, asiento corrido y portabultos
  const tk = sect([[0.08, 0.05, 0.6, 0.7], [0.16, 0.085, 0.56, 0.75], [0.44, 0.085, 0.58, 0.75], [0.54, 0.05, 0.64, 0.73]]);
  b.add(loft(tk, 12, 0.45, 0.9)[0], M.paint);
  const kX = flank(tk, 0.45, 0.9);
  for (const s of [-1, 1]) b.side(s, 0.14, 0.48, 0.63, 0.675, kX, M.accent, 0.005);
  b.cyl(0.022, 0.022, 0.02, 0.06, 0.755, 0.46, M.chrome, 'y', 8);                                    // tapón
  b.add(loft(sect([[0.02, 0.07, 0.75, 0.8], [0.14, 0.11, 0.75, 0.83], [0.4, 0.12, 0.75, 0.84], [0.6, 0.1, 0.76, 0.85], [0.66, 0.06, 0.78, 0.84]]), 12, 0.5, 0.85)[0], M.black);
  b.tube([[-0.08, 0.775, 0.6], [-0.08, 0.765, 0.9], [0.08, 0.765, 0.9], [0.08, 0.775, 0.6]], 0.008, M.chrome, 5);
  for (const z of [0.7, 0.8]) b.limb([-0.08, 0.768, z], [0.08, 0.768, z], 0.006, 0.006, M.chrome, 4);
  for (const s of [-1, 1]) b.limb([s * 0.08, 0.765, 0.88], [s * 0.065, r + 0.03, zr + 0.02], 0.006, 0.006, M.chrome, 4);
  b.fender(zr, r, r + 0.022, 0.085, -0.6, 1.45, M.chrome, 0.015);
  b.fender(zf, r, r + 0.022, 0.08, -0.7, 1.0, M.chrome, 0.015);
  b.box(0.05, 0.04, 0.03, 0, 0.475, 0.85, M.tail, 1.0);
  b.box(0.14, 0.095, 0.01, 0, 0.36, 0.886, M.black);
  b.add(new THREE.PlaneGeometry(0.13, 0.085).translate(0, 0.36, 0.892), M.plate);
  // motor de un cilindro, volante magnético, pedales y cubrecadena
  b.box(0.14, 0.14, 0.2, 0, 0.3, 0.04, M.black);
  b.limb([0, 0.33, -0.04], [0, 0.4, -0.2], 0.05, 0.05, M.black, 10);
  for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.2; b.limb([0, lerp(0.33, 0.4, t), lerp(-0.04, -0.2, t)], [0, lerp(0.33, 0.4, t + 0.06), lerp(-0.04, -0.2, t + 0.06)], 0.066, 0.066, M.chrome, 10); }
  b.cyl(0.075, 0.075, 0.03, -0.085, 0.3, 0.04, M.chrome, 'x', 14);
  b.cyl(0.07, 0.07, 0.03, 0.085, 0.3, 0.05, M.chrome, 'x', 14);
  const ped = [[-1, 0.21, -0.04], [1, 0.39, 0.2]];
  for (const [s, py, pz] of ped) {
    b.limb([s * 0.1, 0.3, 0.08], [s * 0.115, py, pz], 0.01, 0.01, M.chrome, 5);
    b.box(0.09, 0.02, 0.06, s * 0.165, py, pz, M.black);
  }
  b.box(0.012, 0.07, 0.5, -0.078, 0.31, 0.31, M.paint);
  b.cyl(0.09, 0.09, 0.008, -0.07, r, zr, M.chrome, 'x', 14);
  b.cyl(0.06, 0.06, 0.05, 0, r, zr, M.black, 'x', 10);
  // escape fino, faro rectangular y manillar alto
  b.tube([[0.03, 0.36, -0.16], [0.09, 0.22, -0.1], [0.1, 0.2, 0.2]], 0.012, M.chrome, 5);
  b.limb([0.1, 0.2, 0.18], [0.1, 0.23, 0.62], 0.028, 0.034, M.chrome, 10);
  b.disc(0.02, 0.1, 0.2305, 0.623, M.black, 'z+', 8);
  b.box(0.15, 0.11, 0.1, 0, 0.82, -0.48, M.black);
  b.box(0.12, 0.08, 0.01, 0, 0.82, -0.533, M.head);
  b.box(0.05, 0.03, 0.012, 0, 0.56, zf + 0.02, M.accent);
  b.cyl(0.04, 0.04, 0.03, 0, 0.91, -0.43, M.black, 'y', 10);
  b.limb([0, 0.95, -0.34], [0, 1.0, -0.335], 0.014, 0.014, M.chrome, 6);
  b.tube([[-0.27, 1.04, -0.22], [-0.2, 1.06, -0.33], [-0.06, 1.0, -0.34], [0.06, 1.0, -0.34], [0.2, 1.06, -0.33], [0.27, 1.04, -0.22]], 0.011, M.chrome, 6);
  for (const s of [-1, 1]) {
    b.limb([s * 0.245, 1.047, -0.26], [s * 0.28, 1.037, -0.2], 0.017, 0.017, M.tire, 8);
    b.limb([s * 0.2, 1.065, -0.345], [s * 0.27, 1.045, -0.275], 0.005, 0.005, M.chrome, 4);         // manetas
  }
  b.limb([-0.2, 1.06, -0.33], [-0.27, 1.22, -0.35], 0.005, 0.005, M.chrome, 4);
  b.cyl(0.045, 0.045, 0.012, -0.28, 1.25, -0.35, M.chrome, 'z', 10);
  // piloto erguido, con los pies en los pedales
  rider(b, { hip: [0.93, 0.36], sho: [1.42, 0.27], head: [1.635, 0.24],
    hands: (s) => [s * 0.26, 1.07, -0.23], elbow: (s) => [s * 0.8, -0.7, 0.3],
    feet: (s) => (s < 0 ? [-0.165, 0.295, -0.02] : [0.165, 0.475, 0.22]), knee: (s) => [s * 0.3, 0.5, -1] });
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: 1.1,
    dims: { L: 1.8, W: 0.64, H: 1.79 }, exhaust: [[0.1, 0.23, 0.66]], flame: 0.55, hover: 0, glow: [],
    pov: { eye: [0, 1.3, 0.16], type: 'bars', wheel: null, wheelR: 0, pitch: 0.1 } };
}

// ───────── Escúter clásico de chapa: escudo ancho, carrocería de una pieza, asiento largo y rueda de repuesto ─────────
function buildClassic(sh) {
  const b = new Builder(), r = 0.2, ww = 0.1, zf = -0.64, zr = 0.6;
  // escudo: chapa curvada hacia atrás en los bordes, con ribete cromado
  const sw = (v) => 0.31 * (1 - 0.35 * v * v * v * v) - 0.05 * (1 - v) * (1 - v);
  const sp = (u, v, o) => [u * sw(v), lerp(0.28, 1.0, v), -0.4 - 0.12 * Math.sin(v * Math.PI / 2) + 0.13 * Math.pow(Math.abs(u), 2.2) + o];
  b.patch((u, v) => sp(2 * u - 1, v, 0), 10, 8, M.paint, [0, 0, -1]);
  b.patch((u, v) => sp(2 * u - 1, v, 0.014), 10, 8, M.paint, [0, 0, 1]);
  b.patch((u, v) => sp(lerp(-0.2, 0.2, u), lerp(0.12, 0.9, v), -0.004), 4, 8, M.accent, [0, 0, -1]);
  for (const s of [-1, 1]) b.tube(Array.from({ length: 9 }, (_, k) => sp(s, k / 8, 0.007)), 0.01, M.chrome, 5);
  b.box(0.06, 0.1, 0.02, 0, 0.62, sp(0, 0.47, 0)[2] - 0.012, M.black);                               // rejilla del claxon
  // dirección, guardabarros delantero con cresta y cabezal con faro
  b.limb([0.07, r, zf], [0.05, 0.52, -0.56], 0.02, 0.024, M.chrome, 8);
  b.limb([0, 0.48, -0.575], [0, 1.0, -0.49], 0.032, 0.032, M.paint, 8);
  b.fender(zf, r, r + 0.03, 0.2, -1.25, 0.9, M.paint, 0.05);
  b.box(0.012, 0.03, 0.14, 0, r + 0.255, zf - 0.05, M.chrome, 0.2);
  const head = sect([[-0.62, 0.07, 0.98, 1.07], [-0.54, 0.13, 0.96, 1.11], [-0.43, 0.11, 0.98, 1.09], [-0.35, 0.06, 1.0, 1.07]]);
  b.add(loft(head, 14, 0.6, 0.8)[0], M.paint);
  b.cyl(0.08, 0.065, 0.05, 0, 1.035, -0.625, M.chrome, 'z', 14);
  b.disc(0.07, 0, 1.035, -0.652, M.head, 'z-', 14);
  b.cyl(0.045, 0.045, 0.012, 0, 1.108, -0.5, M.black, 'y', 12);                                      // velocímetro
  b.limb([-0.22, 1.045, -0.45], [0.22, 1.045, -0.45], 0.02, 0.02, M.paint, 8);
  for (const s of [-1, 1]) {
    b.limb([s * 0.2, 1.045, -0.45], [s * 0.32, 1.045, -0.44], 0.021, 0.021, M.tire, 8);              // puños
    b.cyl(0.024, 0.024, 0.012, s * 0.326, 1.045, -0.44, M.chrome, 'x', 8);
    b.limb([s * 0.18, 1.07, -0.47], [s * 0.3, 1.06, -0.475], 0.005, 0.005, M.chrome, 4);             // manetas
    b.limb([s * 0.17, 1.05, -0.46], [s * 0.34, 1.36, -0.48], 0.006, 0.006, M.chrome, 4);             // retrovisores redondos
    b.cyl(0.06, 0.06, 0.014, s * 0.35, 1.39, -0.48, M.chrome, 'z', 12);
  }
  // plataforma con túnel central y tiras de goma
  b.box(0.42, 0.04, 0.62, 0, 0.27, -0.1, M.paint);
  b.box(0.12, 0.05, 0.6, 0, 0.3, -0.09, M.paint);
  for (const x of [-0.165, -0.115, 0.115, 0.165]) b.box(0.026, 0.006, 0.5, x, 0.293, -0.12, M.tire);
  b.box(0.26, 0.09, 0.56, 0, 0.21, -0.08, M.black);
  // carrocería trasera con dos cofres laterales redondeados
  const rear = sect([[0.12, 0.17, 0.27, 0.62], [0.3, 0.2, 0.3, 0.72], [0.6, 0.2, 0.38, 0.74], [0.82, 0.15, 0.46, 0.72], [0.94, 0.07, 0.56, 0.68]]);
  b.add(loft(rear, 16, 0.6, 0.75)[0], M.paint);
  for (const s of [-1, 1]) {
    b.sph(0.2, s * 0.19, 0.46, 0.56, M.paint, 0.62, 0.95, 1.5);
    b.box(0.012, 0.014, 0.36, s * 0.313, 0.46, 0.56, M.chrome);
    b.box(0.045, 0.035, 0.03, s * 0.16, 0.67, 0.92, M.head);                                         // intermitentes
  }
  for (let k = 0; k < 4; k++) b.box(0.012, 0.012, 0.09, 0.31 - k * k * 0.004, 0.52 + k * 0.035, 0.44, M.black);   // rejilla del motor
  // asiento largo de dos plazas con correa
  b.add(loft(sect([[0.1, 0.1, 0.74, 0.8], [0.22, 0.15, 0.74, 0.84], [0.5, 0.16, 0.75, 0.86], [0.76, 0.15, 0.76, 0.87], [0.86, 0.09, 0.78, 0.86]]), 14, 0.6, 0.85)[0], M.black);
  b.box(0.335, 0.014, 0.035, 0, 0.862, 0.54, M.accent);
  // rueda de repuesto a la zaga, con tapa, soporte, piloto y matrícula
  b.merge(wheelGeometry(r, ww, 'scoot').rotateY(Math.PI / 2), 0, 0.62, 1.02);
  b.disc(0.118, 0, 0.62, 1.057, M.accent, 'z+', 20);
  b.disc(0.04, 0, 0.62, 1.059, M.chrome, 'z+', 12);
  for (const s of [-1, 1]) b.limb([s * 0.07, 0.64, 0.9], [s * 0.05, 0.62, 0.99], 0.01, 0.01, M.chrome, 5);
  b.limb([0, 0.74, 0.92], [0, 0.875, 1.02], 0.01, 0.01, M.chrome, 5);
  b.box(0.08, 0.05, 0.03, 0, 0.885, 1.03, M.tail);
  b.limb([0, 0.44, 0.98], [0, 0.36, 1.015], 0.01, 0.01, M.black, 5);
  b.box(0.2, 0.13, 0.012, 0, 0.33, 1.02, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.33, 1.027), M.plate);
  // escape bajo el cofre derecho
  b.limb([0.1, 0.2, 0.46], [0.12, 0.19, 0.86], 0.035, 0.04, M.chrome, 10);
  b.disc(0.03, 0.12, 0.19, 0.862, M.black, 'z+', 10);
  rider(b, { hip: [0.95, 0.24], sho: [1.44, 0.1], head: [1.655, 0.07],
    hands: (s) => [s * 0.27, 1.075, -0.42], elbow: (s) => [s * 0.8, -0.7, 0.3],
    feet: (s) => [s * 0.14, 0.385, -0.12], knee: (s) => [s * 0.25, 0.5, -1] });
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'scoot', rearScale: 1.1,
    dims: { L: 1.98, W: 0.82, H: 1.81 }, exhaust: [[0.12, 0.19, 0.9]], flame: 0.75, hover: 0, glow: [],
    pov: { eye: [0, 1.34, 0.12], type: 'bars', wheel: null, wheelR: 0, pitch: 0.05 } };
}

// ───────── Escúter con techo: parabrisas integral, techo, arco de seguridad y asiento con respaldo ─────────
function buildRoofed(sh) {
  const b = new Builder(), r = 0.23, ww = 0.12, zf = -0.8, zr = 0.74;
  // frontal carenado con doble faro
  const nose = sect([[-0.9, 0.08, 0.58, 0.8], [-0.82, 0.2, 0.52, 0.96], [-0.66, 0.27, 0.45, 1.04], [-0.5, 0.29, 0.3, 1.05], [-0.44, 0.29, 0.28, 1.03]]);
  const ng = loft(nose, 18, 0.5, 0.72, (k) => (k === nose.length ? 1 : 0));
  b.add(ng[0], M.paint); if (ng[1]) b.add(ng[1], M.black);
  const nX = flank(nose, 0.5, 0.72);
  for (const s of [-1, 1]) {
    b.box(0.1, 0.05, 0.05, s * 0.085, 0.84, -0.885, M.head, 0.35);
    b.side(s, -0.8, -0.46, 0.66, 0.72, nX, M.accent, 0.006);
    b.box(0.06, 0.03, 0.03, s * 0.2, 0.9, -0.8, M.head, 0.3);                                        // intermitentes
    b.limb([s * 0.08, r, zf], [s * 0.065, 0.62, -0.68], 0.022, 0.026, M.chrome, 8);                  // horquilla
  }
  b.fender(zf, r, r + 0.03, 0.17, -1.1, 0.8, M.paint, 0.035);
  // parabrisas curvo hasta el techo, con marco y limpiaparabrisas
  const A = [1.0, -0.72], B = [1.74, -0.6], C = [1.86, -0.18];
  const wp = (u, v) => { const k = 1 - v, x = u * lerp(0.27, 0.25, v);
    return [x, k * k * A[0] + 2 * k * v * B[0] + v * v * C[0], k * k * A[1] + 2 * k * v * B[1] + v * v * C[1] - 0.05 * (1 - u * u) * k]; };
  b.patch((u, v) => wp(2 * u - 1, v), 8, 10, M.glass, [0, 0.4, -1]);
  for (const s of [-1, 1]) b.tube(Array.from({ length: 9 }, (_, k) => wp(s, k / 8)), 0.017, M.black, 6);
  b.limb(wp(-1, 0), wp(1, 0), 0.014, 0.014, M.black, 5);
  b.limb(wp(0.1, 0.03), wp(-0.45, 0.42), 0.006, 0.006, M.black, 4);
  // techo y arco de seguridad trasero
  const roof = sect([[-0.2, 0.25, 1.84, 1.875], [0.1, 0.265, 1.87, 1.91], [0.6, 0.255, 1.87, 1.91], [0.86, 0.2, 1.84, 1.88]]);
  b.add(loft(roof, 14, 0.3, 0.9)[0], M.paint);
  b.ribbon(-0.1, 0.1, -0.1, 0.8, surface(roof, 0.3, 0.9), M.accent, 0.006);
  for (const s of [-1, 1]) {
    b.tube([[s * 0.21, 1.855, 0.8], [s * 0.2, 1.3, 1.1], [s * 0.19, 0.95, 1.12], [s * 0.17, 0.74, 1.0]], 0.024, M.black, 6);
    b.box(0.12, 0.08, 0.02, s * 0.37, 1.32, -0.6, M.black);                                          // retrovisores
    b.add(new THREE.PlaneGeometry(0.1, 0.06).translate(s * 0.37, 1.32, -0.589), M.chrome);
    b.limb(wp(s, 0.3), [s * 0.36, 1.32, -0.61], 0.008, 0.008, M.black, 4);
  }
  b.limb([-0.2, 1.3, 1.1], [0.2, 1.3, 1.1], 0.02, 0.02, M.black, 6);
  // salpicadero y manillar
  b.box(0.3, 0.1, 0.14, 0, 1.07, -0.5, M.black, 0.3);
  b.limb([0, 0.62, -0.68], [0, 1.06, -0.47], 0.03, 0.03, M.black, 8);
  b.tube([[-0.31, 1.12, -0.19], [-0.16, 1.1, -0.38], [0.16, 1.1, -0.38], [0.31, 1.12, -0.19]], 0.014, M.black, 6);
  for (const s of [-1, 1]) b.limb([s * 0.225, 1.112, -0.3], [s * 0.315, 1.121, -0.185], 0.02, 0.02, M.tire, 8);
  // plataforma, carrocería trasera, asiento con respaldo y baúl
  b.box(0.44, 0.05, 0.62, 0, 0.285, -0.14, M.paint);
  b.box(0.32, 0.008, 0.5, 0, 0.313, -0.14, M.tire);
  b.box(0.3, 0.1, 0.62, 0, 0.22, -0.12, M.black);
  const rear = sect([[0.14, 0.21, 0.26, 0.72], [0.36, 0.23, 0.3, 0.78], [0.72, 0.21, 0.44, 0.8], [0.98, 0.15, 0.54, 0.82], [1.1, 0.07, 0.64, 0.8]]);
  b.add(loft(rear, 18, 0.55, 0.72)[0], M.paint);
  const rX = flank(rear, 0.55, 0.72);
  for (const s of [-1, 1]) {
    b.side(s, 0.2, 1.0, 0.6, 0.655, rX, M.accent, 0.006);
    b.box(0.05, 0.035, 0.04, s * 0.14, 0.75, 1.09, M.head);
  }
  b.add(loft(sect([[0.1, 0.14, 0.76, 0.84], [0.3, 0.18, 0.78, 0.87], [0.56, 0.18, 0.79, 0.88], [0.7, 0.13, 0.8, 0.9]]), 14, 0.6, 0.85)[0], M.black);
  b.box(0.3, 0.36, 0.07, 0, 1.12, 0.6, M.black, 0.12);
  b.limb([0, 1.12, 0.63], [0, 1.3, 1.08], 0.016, 0.016, M.black, 5);
  b.add(loft(sect([[0.8, 0.15, 0.82, 1.08], [0.86, 0.17, 0.82, 1.12], [1.06, 0.17, 0.82, 1.12], [1.12, 0.15, 0.84, 1.08]]), 12, 0.35, 0.92)[0], M.accent);
  b.box(0.22, 0.04, 0.02, 0, 0.9, 1.125, M.tail);
  b.fender(zr, r, r + 0.03, 0.17, 0.5, 1.5, M.black, 0.03);
  b.box(0.2, 0.13, 0.012, 0, 0.5, 1.07, M.black, -0.3);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).rotateX(-0.3).translate(0, 0.5, 1.078), M.plate);
  // motor, transmisión y escape
  b.box(0.12, 0.18, 0.56, -0.13, 0.25, 0.46, M.black);
  b.cyl(0.11, 0.11, 0.03, -0.195, r, zr, M.chrome, 'x', 14);
  b.limb([0.13, 0.22, 0.2], [0.17, 0.26, 0.5], 0.024, 0.026, M.chrome, 6);
  b.limb([0.17, 0.26, 0.48], [0.185, 0.34, 1.05], 0.052, 0.062, M.chrome, 10);
  b.disc(0.046, 0.1853, 0.3407, 1.0515, M.black, 'z+', 10);
  b.limb([-0.17, 0.62, 0.62], [-0.16, 0.28, 0.76], 0.03, 0.03, M.accent, 8);
  // piloto dentro de la célula, algo recostado
  rider(b, { hip: [0.96, 0.34], sho: [1.45, 0.36], head: [1.665, 0.33],
    hands: (s) => [s * 0.27, 1.145, -0.24], elbow: (s) => [s * 0.8, -0.7, 0.3],
    feet: (s) => [s * 0.125, 0.41, -0.24], knee: (s) => [s * 0.25, 0.6, -1] });
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'scoot', rearScale: 1.2,
    dims: { L: 2.3, W: 0.86, H: 1.93 }, exhaust: [[0.185, 0.34, 1.09]], flame: 0.8, hover: 0, glow: [],
    pov: { eye: [0, 1.34, 0.26], type: 'bars', wheel: null, wheelR: 0, pitch: 0.05 } };
}

// ───────── Moto de cross: suspensiones largas, guardabarros alto, tacos y piloto con equipación ─────────
function buildMX(sh) {
  const b = new Builder(), r = 0.34, ww = 0.085, zf = -0.8, zr = 0.72;
  // cuadro perimetral, subchasis, basculante y horquilla invertida de largo recorrido
  for (const s of [-1, 1]) {
    b.tube([[s * 0.05, 1.06, -0.4], [s * 0.1, 0.82, 0.08], [s * 0.1, 0.5, 0.2]], 0.024, M.chrome, 6);
    b.tube([[s * 0.04, 0.98, -0.42], [s * 0.07, 0.42, -0.2], [s * 0.08, 0.36, 0.14]], 0.018, M.black, 6);
    b.limb([s * 0.09, 0.84, 0.1], [s * 0.08, 0.98, 0.86], 0.014, 0.014, M.chrome, 5);
    b.limb([s * 0.09, 0.56, 0.2], [s * 0.08, 0.94, 0.8], 0.012, 0.012, M.chrome, 5);
    b.limb([s * 0.1, 0.5, 0.2], [s * 0.11, r, zr], 0.03, 0.024, M.chrome, 6);
    b.limb([s * 0.1, r, zf], [s * 0.1, 0.72, -0.607], 0.02, 0.02, M.chrome, 8);
    b.limb([s * 0.1, 0.66, -0.637], [s * 0.1, 1.12, -0.405], 0.03, 0.03, M.accent, 8);
    b.box(0.03, 0.26, 0.05, s * 0.118, 0.5, -0.728, M.paint, 0.47);                                  // protectores de las barras
    b.box(0.09, 0.025, 0.06, s * 0.17, 0.42, 0.2, M.chrome);                                         // estriberas
    b.box(0.05, 0.2, 0.1, s * 0.135, 0.8, -0.32, M.black, 0.3);                                      // radiadores
  }
  b.box(0.27, 0.035, 0.08, 0, 1.1, -0.415, M.black, 0.47);
  b.box(0.27, 0.035, 0.08, 0, 0.9, -0.516, M.black, 0.47);
  // careta con faro y guardabarros delantero alto
  b.box(0.21, 0.25, 0.02, 0, 1.0, -0.535, M.accent, 0.47);
  b.box(0.11, 0.08, 0.02, 0, 1.01, -0.542, M.head, 0.47);
  b.add(loft(sect([[-1.14, 0.03, 0.8, 0.815], [-1.0, 0.075, 0.83, 0.855], [-0.75, 0.085, 0.86, 0.89], [-0.55, 0.08, 0.85, 0.885], [-0.42, 0.05, 0.8, 0.83]]), 10, 0.7, 0.7)[0], M.paint);
  // motor monocilíndrico, cubrecárter y amortiguador
  b.box(0.2, 0.24, 0.3, 0, 0.44, -0.02, M.black);
  b.limb([0, 0.52, -0.08], [0, 0.76, -0.16], 0.075, 0.075, M.black, 10);
  b.limb([0, 0.72, -0.147], [0, 0.8, -0.173], 0.085, 0.085, M.chrome, 10);
  b.cyl(0.085, 0.085, 0.03, 0.11, 0.42, 0.02, M.chrome, 'x', 14);
  b.cyl(0.07, 0.07, 0.03, -0.11, 0.42, -0.02, M.chrome, 'x', 12);
  b.box(0.2, 0.02, 0.42, 0, 0.3, -0.05, M.chrome);
  b.limb([0, 0.86, 0.14], [0, 0.46, 0.3], 0.036, 0.036, M.accent, 8);
  b.cyl(0.1, 0.1, 0.008, -0.075, r, zr, M.chrome, 'x', 14);
  b.cyl(0.12, 0.12, 0.006, -0.062, r, zf, M.chrome, 'x', 14);
  // depósito con aletas, asiento plano, placas laterales y guardabarros trasero
  const tank = sect([[-0.4, 0.07, 0.9, 1.02], [-0.28, 0.13, 0.86, 1.08], [-0.05, 0.14, 0.84, 1.05], [0.12, 0.1, 0.86, 0.98]]);
  b.add(loft(tank, 14, 0.6, 0.7)[0], M.paint);
  b.cyl(0.035, 0.035, 0.03, 0, surface(tank, 0.6, 0.7)(-0.24, 0) + 0.012, -0.24, M.black, 'y', 10);
  for (const s of [-1, 1]) {
    b.obox(0.025, 0.2, 0.44, s * 0.17, 0.86, -0.3, M.paint, -0.35, -s * 0.25, 0);
    b.obox(0.01, 0.07, 0.3, s * 0.187, 0.88, -0.3, M.accent, -0.35, -s * 0.25, 0);
    b.obox(0.02, 0.2, 0.34, s * 0.115, 0.82, 0.48, M.paint, -0.2, 0, 0);
    b.obox(0.008, 0.11, 0.2, s * 0.128, 0.83, 0.5, M.accent, -0.2, 0, 0);
  }
  b.add(loft(sect([[-0.02, 0.09, 0.9, 0.99], [0.2, 0.11, 0.9, 0.98], [0.5, 0.1, 0.93, 1.0], [0.72, 0.08, 0.96, 1.02]]), 12, 0.5, 0.8)[0], M.black);
  b.add(loft(sect([[0.6, 0.09, 0.95, 0.985], [0.85, 0.1, 0.99, 1.02], [1.08, 0.08, 1.04, 1.065], [1.2, 0.04, 1.07, 1.085]]), 10, 0.7, 0.7)[0], M.paint);
  b.box(0.06, 0.025, 0.03, 0, 1.045, 1.17, M.tail);
  b.box(0.2, 0.13, 0.012, 0, 0.94, 1.1, M.black, -0.5);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).rotateX(-0.5).translate(0, 0.944, 1.107), M.plate);
  // escape alto por la derecha
  b.tube([[0.02, 0.7, -0.22], [0.1, 0.56, -0.28], [0.14, 0.5, 0.0], [0.15, 0.7, 0.4]], 0.022, M.chrome, 6);
  b.limb([0.15, 0.68, 0.36], [0.17, 0.86, 0.92], 0.045, 0.055, M.chrome, 10);
  b.disc(0.04, 0.1703, 0.862, 0.923, M.black, 'z+', 10);
  // manillar ancho con protector y paramanos
  b.tube([[-0.4, 1.24, -0.3], [-0.2, 1.25, -0.38], [-0.07, 1.18, -0.4], [0.07, 1.18, -0.4], [0.2, 1.25, -0.38], [0.4, 1.24, -0.3]], 0.013, M.chrome, 6);
  b.cyl(0.03, 0.03, 0.2, 0, 1.25, -0.385, M.accent, 'x', 8);
  for (const s of [-1, 1]) {
    b.limb([s * 0.06, 1.11, -0.41], [s * 0.065, 1.18, -0.4], 0.016, 0.016, M.black, 6);
    b.limb([s * 0.33, 1.243, -0.327], [s * 0.41, 1.24, -0.296], 0.019, 0.019, M.tire, 8);
    b.box(0.11, 0.07, 0.02, s * 0.36, 1.245, -0.375, M.paint);
  }
  // piloto en posición de ataque, con casco de cross (visera y mentonera)
  rider(b, { hip: [1.07, 0.16], sho: [1.53, -0.05], head: [1.745, -0.11],
    hands: (s) => [s * 0.37, 1.27, -0.3], elbow: (s) => [s, 0.3, 0.3],
    feet: (s) => [s * 0.19, 0.505, 0.22], knee: (s) => [s * 0.3, 0.6, -1] });
  b.obox(0.2, 0.012, 0.14, 0, 1.855, -0.28, M.roof, 0.25);
  b.box(0.13, 0.07, 0.08, 0, 1.675, -0.25, M.roof);
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'knobby', rearScale: 1.3,
    dims: { L: 2.34, W: 0.84, H: 1.9 }, exhaust: [[0.17, 0.87, 0.96]], flame: 0.8, hover: 0, glow: [],
    pov: { eye: [0, 1.45, 0.0], type: 'bars', wheel: null, wheelR: 0, pitch: 0.12 } };
}

// ───────── Trike de turismo: carenado con pantalla, sillón con respaldo, baúl y eje trasero de dos ruedas ─────────
function buildTrike(sh) {
  const b = new Builder(), r = 0.33, ww = 0.13, zf = -1.1, zr = 0.82, xr = 0.6, rs = 1.9;
  // horquilla, guardabarros envolvente y carenado con faro central y dos auxiliares
  for (const s of [-1, 1]) {
    b.limb([s * 0.11, r, zf], [s * 0.1, 1.0, -0.72], 0.026, 0.026, M.chrome, 8);
    b.cyl(0.05, 0.045, 0.06, s * 0.23, 0.95, -0.925, M.chrome, 'z', 12);
    b.disc(0.042, s * 0.23, 0.95, -0.956, M.head, 'z-', 12);
    b.limb([s * 0.33, 1.08, -0.74], [s * 0.42, 1.12, -0.72], 0.012, 0.012, M.black, 5);              // retrovisores
    b.box(0.15, 0.09, 0.03, s * 0.47, 1.13, -0.72, M.paint);
    b.add(new THREE.PlaneGeometry(0.13, 0.07).translate(s * 0.47, 1.13, -0.704), M.chrome);
  }
  b.fender(zf, r, r + 0.035, 0.18, -0.95, 0.85, M.paint, 0.04);
  const fair = sect([[-0.98, 0.1, 0.86, 1.02], [-0.9, 0.3, 0.8, 1.14], [-0.8, 0.4, 0.8, 1.2], [-0.72, 0.42, 0.84, 1.2], [-0.66, 0.36, 0.9, 1.16]]);
  const fg = loft(fair, 18, 0.6, 0.8, (k) => (k === fair.length ? 1 : 0));
  b.add(fg[0], M.paint); if (fg[1]) b.add(fg[1], M.black);
  b.cyl(0.1, 0.09, 0.05, 0, 0.98, -0.975, M.chrome, 'z', 16);
  b.disc(0.088, 0, 0.98, -1.001, M.head, 'z-');
  const ws = (u, v) => { const x = (2 * u - 1) * lerp(0.33, 0.24, v); return [x, lerp(1.17, 1.54, v), lerp(-0.8, -0.6, v) + 0.6 * x * x]; };
  b.patch(ws, 8, 4, M.glass, [0, 0.3, -1]);
  b.tube([ws(0, 0), ...Array.from({ length: 7 }, (_, k) => ws(k / 6, 1)), ws(1, 0)], 0.008, M.chrome, 5);
  // motor ancho, defensas cromadas y plataformas
  b.box(0.42, 0.26, 0.5, 0, 0.42, -0.2, M.black);
  for (const s of [-1, 1]) {
    b.box(0.03, 0.16, 0.42, s * 0.225, 0.42, -0.2, M.chrome);
    b.tube([[s * 0.2, 0.62, -0.5], [s * 0.36, 0.46, -0.44], [s * 0.3, 0.3, -0.22]], 0.016, M.chrome, 6);
    b.box(0.13, 0.02, 0.32, s * 0.33, 0.3, 0.0, M.black);
    b.limb([s * 0.05, 0.94, -0.7], [s * 0.2, 0.3, -0.4], 0.022, 0.022, M.black, 6);
  }
  // depósito, sillón del piloto, asiento del pasajero con respaldo y baúl
  const tank = sect([[-0.66, 0.16, 0.78, 0.98], [-0.5, 0.21, 0.74, 1.04], [-0.2, 0.22, 0.72, 1.02], [0.06, 0.18, 0.72, 0.92], [0.2, 0.1, 0.74, 0.84]]);
  b.add(loft(tank, 16, 0.6, 0.75)[0], M.paint);
  const tY = surface(tank, 0.6, 0.75), tX = flank(tank, 0.6, 0.75);
  b.ribbon(-0.035, 0.035, -0.6, 0.12, tY, M.chrome, 0.006);
  for (const s of [-1, 1]) b.side(s, -0.56, 0.1, 0.84, 0.9, tX, M.accent, 0.006);
  b.add(loft(sect([[0.1, 0.17, 0.66, 0.78], [0.3, 0.23, 0.64, 0.76], [0.52, 0.23, 0.66, 0.8], [0.62, 0.2, 0.7, 0.92]]), 14, 0.55, 0.85)[0], M.black);
  b.add(loft(sect([[0.6, 0.2, 0.76, 0.92], [0.8, 0.22, 0.78, 0.94], [0.98, 0.2, 0.8, 0.96]]), 14, 0.55, 0.85)[0], M.black);
  b.box(0.4, 0.34, 0.08, 0, 1.12, 1.05, M.black, 0.1);
  const trunk = sect([[1.1, 0.3, 0.88, 1.2], [1.16, 0.33, 0.86, 1.26], [1.44, 0.33, 0.86, 1.26], [1.52, 0.3, 0.9, 1.2]]);
  b.add(loft(trunk, 14, 0.35, 0.9)[0], M.paint);
  b.box(0.42, 0.05, 0.02, 0, 1.02, 1.527, M.tail);
  b.tube([[-0.22, 1.27, 1.2], [-0.22, 1.3, 1.42], [0.22, 1.3, 1.42], [0.22, 1.27, 1.2]], 0.01, M.chrome, 5);
  // carrocería trasera, aletas, pilotos, paragolpes y matrícula
  const rear = sect([[0.2, 0.3, 0.4, 0.7], [0.5, 0.42, 0.36, 0.8], [1.0, 0.44, 0.36, 0.86], [1.4, 0.44, 0.4, 0.86], [1.52, 0.38, 0.5, 0.82]]);
  b.add(loft(rear, 16, 0.4, 0.9)[0], M.paint);
  const rX = flank(rear, 0.4, 0.9);
  for (const s of [-1, 1]) {
    shifted(b, s * xr, (f) => f.fender(zr, r, r + 0.04, 0.3, -1.1, 1.3, M.paint, 0.05));
    b.side(s, 0.3, 1.45, 0.62, 0.68, rX, M.accent, 0.006);
    b.box(0.14, 0.07, 0.03, s * xr, 0.5, zr + 0.365, M.tail);
    b.box(0.07, 0.04, 0.03, s * xr, 0.42, zr + 0.385, M.head);
    // escapes
    b.limb([s * 0.3, 0.3, 0.3], [s * 0.33, 0.3, 1.5], 0.045, 0.055, M.chrome, 10);
    b.disc(0.045, s * 0.33, 0.3, 1.502, M.black, 'z+', 10);
  }
  b.cyl(0.05, 0.05, 1.0, 0, r, zr, M.black, 'x', 8);
  b.sph(0.13, 0, r, zr, M.black, 1, 1, 1.1);
  b.box(1.3, 0.05, 0.05, 0, 0.4, 1.53, M.chrome);
  b.box(0.2, 0.13, 0.012, 0, 0.64, 1.527, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.64, 1.534), M.plate);
  // manillar echado hacia atrás
  b.tube([[-0.38, 1.1, -0.12], [-0.3, 1.14, -0.5], [-0.1, 1.1, -0.66], [0.1, 1.1, -0.66], [0.3, 1.14, -0.5], [0.38, 1.1, -0.12]], 0.015, M.chrome, 6);
  for (const s of [-1, 1]) b.limb([s * 0.372, 1.105, -0.2], [s * 0.385, 1.095, -0.08], 0.021, 0.021, M.tire, 8);
  rider(b, { hip: [0.86, 0.34], sho: [1.35, 0.4], head: [1.565, 0.38],
    hands: (s) => [s * 0.385, 1.125, -0.13], elbow: (s) => [s * 0.6, -1, 0.2],
    feet: (s) => [s * 0.33, 0.395, -0.02], knee: (s) => [s * 0.5, 1, -0.5], boot: () => [0.1, 0] });
  return { geo: b.build(), kind: 'car', wheels: [[0, r, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: rs,
    dims: { L: 3.0, W: 1.54, H: 1.72 }, exhaust: [[-0.33, 0.3, 1.55], [0.33, 0.3, 1.55]], flame: 1, hover: 0, glow: [],
    pov: { eye: [0, 1.3, 0.3], type: 'bars', wheel: null, wheelR: 0, pitch: 0.05 } };
}

// ───────── Tres ruedas basculante: dos delanteras bajo un frontal ancho, carenado deportivo y una trasera ─────────
function buildTilt3(sh) {
  const b = new Builder(), r = 0.29, ww = 0.11, zf = -0.8, zr = 0.74, xf = 0.23;
  // tren delantero: una horquilla por rueda, brazos del paralelogramo y guardabarros
  for (const s of [-1, 1]) {
    for (const dz of [-0.035, 0.035]) b.limb([s * (xf + 0.085), r, zf + dz], [s * (xf + 0.07), 0.78, -0.63 + dz], 0.018, 0.022, M.chrome, 8);
    b.box(0.03, 0.05, 0.12, s * (xf + 0.07), 0.78, -0.63, M.black);
    shifted(b, s * xf, (f) => f.fender(zf, r, r + 0.028, 0.14, -0.9, 0.9, M.paint, 0.03));
    b.cyl(0.11, 0.11, 0.006, s * (xf + 0.058), r, zf, M.chrome, 'x', 14);                             // discos
  }
  for (const y of [0.64, 0.78]) b.limb([-xf - 0.07, y, -0.63], [xf + 0.07, y, -0.63], 0.022, 0.022, M.black, 6);
  b.limb([0, 0.7, -0.63], [0, 1.02, -0.46], 0.03, 0.03, M.black, 8);
  // frontal ancho con doble óptica, cúpula y franjas
  const nose = sect([[-1.0, 0.12, 0.72, 0.86], [-0.9, 0.3, 0.68, 0.98], [-0.72, 0.36, 0.68, 1.06], [-0.5, 0.33, 0.66, 1.08], [-0.3, 0.27, 0.5, 1.02], [-0.1, 0.24, 0.3, 0.9], [0.2, 0.2, 0.24, 0.7]]);
  b.add(loft(nose, 18, 0.55, 0.7)[0], M.paint);
  const nX = flank(nose, 0.55, 0.7);
  for (const s of [-1, 1]) {
    b.side(s, -0.985, -0.84, 0.8, 0.87, nX, M.head, 0.008);
    b.side(s, -0.7, 0.1, 0.71, 0.79, nX, M.accent, 0.006);
    b.side(s, -0.3, -0.06, 0.52, 0.66, nX, M.black, 0.006);
  }
  b.box(0.16, 0.05, 0.02, 0, 0.77, -1.0, M.black);
  b.add(loft(sect([[-0.86, 0.14, 0.97, 1.02], [-0.66, 0.21, 1.04, 1.22], [-0.5, 0.2, 1.07, 1.3]]), 12, 0.6, 0.7)[0], M.glass);
  // depósito, asiento en dos alturas y colín
  const tank = sect([[-0.5, 0.12, 0.86, 1.02], [-0.3, 0.17, 0.82, 1.08], [-0.05, 0.18, 0.8, 1.06], [0.16, 0.13, 0.8, 0.94]]);
  b.add(loft(tank, 14, 0.6, 0.8)[0], M.paint);
  b.ribbon(-0.035, 0.035, -0.44, 0.12, surface(tank, 0.6, 0.8), M.accent, 0.006);
  b.add(loft(sect([[0.1, 0.14, 0.78, 0.9], [0.36, 0.16, 0.78, 0.9], [0.52, 0.14, 0.82, 0.98]]), 12, 0.5, 0.85)[0], M.black);
  const tail = sect([[0.46, 0.14, 0.8, 0.96], [0.8, 0.12, 0.86, 1.02], [1.04, 0.05, 0.94, 1.03]]);
  b.add(loft(tail, 12, 0.6, 0.8)[0], M.paint);
  b.box(0.12, 0.035, 0.02, 0, 0.985, 1.05, M.tail);
  b.limb([0, 0.9, 0.98], [0, 0.74, 1.1], 0.02, 0.02, M.black, 5);
  b.box(0.2, 0.13, 0.012, 0, 0.7, 1.11, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.7, 1.117), M.plate);
  // motor, bastidor a la vista, basculante, guardabarros trasero y escape corto
  b.box(0.3, 0.3, 0.44, 0, 0.44, 0.02, M.black);
  b.box(0.3, 0.05, 0.5, 0, 0.26, 0.0, M.black);
  for (const s of [-1, 1]) {
    b.limb([s * 0.13, 0.94, -0.4], [s * 0.15, 0.46, 0.3], 0.03, 0.03, M.accent, 6);
    b.limb([s * 0.12, 0.44, 0.28], [s * 0.11, r, zr], 0.034, 0.028, M.chrome, 6);
    b.limb([s * 0.12, 0.8, 0.3], [s * 0.1, 0.88, 0.86], 0.02, 0.02, M.black, 5);
    b.box(0.07, 0.03, 0.09, s * 0.2, 0.42, 0.36, M.chrome);
  }
  b.fender(zr, r, r + 0.03, 0.18, -0.3, 0.9, M.black, 0.03);
  b.limb([0.14, 0.3, 0.1], [0.2, 0.4, 0.7], 0.05, 0.065, M.chrome, 10);
  b.disc(0.05, 0.2003, 0.4005, 0.703, M.black, 'z+', 10);
  // manillar plano, cuadro y retrovisores
  b.box(0.66, 0.03, 0.03, 0, 1.1, -0.44, M.black);
  b.box(0.18, 0.08, 0.05, 0, 1.11, -0.55, M.black, 0.5);
  for (const s of [-1, 1]) {
    b.limb([s * 0.08, 1.02, -0.47], [s * 0.08, 1.1, -0.44], 0.016, 0.016, M.black, 6);
    b.limb([s * 0.25, 1.1, -0.44], [s * 0.34, 1.1, -0.44], 0.02, 0.02, M.tire, 8);
    b.limb([s * 0.27, 1.1, -0.44], [s * 0.36, 1.3, -0.48], 0.008, 0.008, M.black, 4);
    b.box(0.11, 0.06, 0.02, s * 0.38, 1.32, -0.48, M.black);
    b.add(new THREE.PlaneGeometry(0.095, 0.045).translate(s * 0.38, 1.32, -0.469), M.chrome);
  }
  rider(b, { hip: [0.97, 0.3], sho: [1.43, 0.06], head: [1.64, 0.0],
    hands: (s) => [s * 0.3, 1.13, -0.41], elbow: (s) => [s * 0.8, -0.6, 0.4],
    feet: (s) => [s * 0.2, 0.5, 0.36], knee: (s) => [s * 0.3, 0.5, -1] });
  return { geo: b.build(), kind: 'bike', wheels: [[-xf, r, zf], [xf, r, zf], [0, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: 1.55,
    dims: { L: 2.25, W: 0.88, H: 1.79 }, exhaust: [[0.2, 0.4, 0.76]], flame: 0.95, hover: 0, glow: [],
    pov: { eye: [0, 1.32, 0.0], type: 'bars', wheel: null, wheelR: 0, pitch: 0.12 } };
}

// ───────── Chopper: horquilla muy larga y lanzada, manillar alto, asiento bajo, respaldo y rueda trasera ancha ─────────
function buildChopper(sh) {
  const b = new Builder(), r = 0.33, ww = 0.085, zf = -1.5, zr = 0.86, rs = 2.7, dz = 0.28;      // dz centra el conjunto
  let eye;
  shifted(b, 0, (m) => {
    // horquilla, tijas, faro pequeño y guardabarros mínimo
    for (const s of [-1, 1]) {
      m.limb([s * 0.08, r, zf], [s * 0.08, 1.1, -0.55], 0.02, 0.02, M.chrome, 8);
      m.limb([s * 0.08, r, zf], [s * 0.08, 0.5, -1.29], 0.028, 0.028, M.chrome, 8);
    }
    m.box(0.22, 0.03, 0.07, 0, 1.08, -0.575, M.chrome, 0.89);
    m.box(0.22, 0.03, 0.07, 0, 0.9, -0.797, M.chrome, 0.89);
    m.cyl(0.07, 0.045, 0.11, 0, 1.0, -0.84, M.chrome, 'z', 14);
    m.disc(0.062, 0, 1.0, -0.896, M.head, 'z-', 14);
    m.fender(zf, r, r + 0.02, 0.1, -0.3, 0.7, M.paint, 0.02);
    // cuadro rígido
    m.limb([0, 1.02, -0.6], [0, 0.64, 0.16], 0.03, 0.03, M.black, 6);
    for (const s of [-1, 1]) {
      m.tube([[s * 0.04, 0.96, -0.62], [s * 0.1, 0.26, -0.26], [s * 0.12, 0.24, 0.34], [s * 0.16, r, zr]], 0.022, M.black, 6);
      m.limb([s * 0.1, 0.62, 0.2], [s * 0.16, r, zr], 0.02, 0.02, M.black, 6);
      m.limb([s * 0.1, 0.28, -0.24], [s * 0.26, 0.34, -0.38], 0.014, 0.014, M.chrome, 5);            // mandos adelantados
      m.box(0.1, 0.03, 0.06, s * 0.29, 0.34, -0.38, M.chrome);
    }
    // bicilíndrico en V
    m.cyl(0.17, 0.17, 0.28, 0, 0.4, 0.04, M.black, 'x', 16);
    m.cyl(0.13, 0.13, 0.34, 0, 0.4, 0.04, M.chrome, 'x', 16);
    m.box(0.24, 0.22, 0.26, 0, 0.4, 0.26, M.black);
    for (const [z0, z1] of [[-0.03, -0.21], [0.12, 0.27]]) {
      const A = [0, 0.48, z0], B = [0, 0.78, z1], at = (t) => [0, lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
      m.limb(A, B, 0.085, 0.085, M.black, 12);
      for (let k = 0; k < 5; k++) m.limb(at(0.22 + k * 0.13), at(0.25 + k * 0.13), 0.108, 0.108, M.chrome, 12);
      m.limb(at(0.9), at(1.06), 0.095, 0.08, M.chrome, 12);
    }
    m.cyl(0.085, 0.07, 0.09, -0.19, 0.6, 0.03, M.chrome, 'x', 14);                                   // filtro de aire
    // depósito pequeño con llamas, asiento bajo, respaldo alto y guardabarros trasero
    const tank = sect([[-0.5, 0.06, 0.9, 0.98], [-0.4, 0.13, 0.84, 1.04], [-0.22, 0.15, 0.78, 1.0], [-0.04, 0.11, 0.74, 0.9], [0.06, 0.05, 0.74, 0.84]]);
    m.add(loft(tank, 14, 0.65, 0.8)[0], M.paint);
    const tY = surface(tank, 0.65, 0.8), tX = flank(tank, 0.65, 0.8);
    m.ribbon(-0.025, 0.025, -0.44, 0.0, tY, M.accent, 0.006);
    for (const s of [-1, 1]) { m.side(s, -0.44, -0.2, 0.9, 0.96, tX, M.accent, 0.006); m.side(s, -0.3, -0.06, 0.84, 0.89, tX, M.accent, 0.006); }
    m.cyl(0.035, 0.035, 0.02, 0, tY(-0.3, 0) + 0.012, -0.3, M.chrome, 'y', 10);
    m.add(loft(sect([[0.08, 0.12, 0.6, 0.7], [0.26, 0.18, 0.58, 0.68], [0.48, 0.18, 0.59, 0.72], [0.6, 0.14, 0.64, 0.84]]), 14, 0.55, 0.85)[0], M.black);
    m.fender(zr, r, r + 0.04, 0.27, -0.9, 1.2, M.paint, 0.05);
    m.tube([[-0.15, 0.5, 0.96], [-0.13, 1.3, 1.16], [0.13, 1.3, 1.16], [0.15, 0.5, 0.96]], 0.012, M.chrome, 6);
    m.box(0.2, 0.22, 0.05, 0, 1.06, 1.075, M.black, -0.24);
    m.box(0.09, 0.05, 0.04, 0, 0.52, 1.215, M.tail);
    m.box(0.13, 0.2, 0.012, -0.3, 0.44, 0.96, M.black);
    m.add(new THREE.PlaneGeometry(0.19, 0.12).rotateZ(Math.PI / 2).translate(-0.3, 0.44, 0.967), M.plate);
    m.limb([-0.17, r, zr], [-0.3, 0.4, 0.955], 0.012, 0.012, M.chrome, 5);
    // dos escapes largos y levantados por la derecha
    m.tube([[0.1, 0.62, -0.16], [0.2, 0.42, -0.26], [0.22, 0.3, 0.0], [0.23, 0.34, 0.5]], 0.028, M.chrome, 8);
    m.limb([0.23, 0.34, 0.46], [0.25, 0.56, 1.18], 0.035, 0.045, M.chrome, 10);
    m.tube([[0.1, 0.64, 0.2], [0.2, 0.5, 0.14], [0.23, 0.46, 0.5]], 0.028, M.chrome, 8);
    m.limb([0.23, 0.46, 0.46], [0.25, 0.72, 1.14], 0.035, 0.045, M.chrome, 10);
    // manillar alto y retrovisores
    m.tube([[-0.36, 1.48, 0.02], [-0.34, 1.5, -0.3], [-0.3, 1.14, -0.52], [-0.08, 1.1, -0.56], [0.08, 1.1, -0.56], [0.3, 1.14, -0.52], [0.34, 1.5, -0.3], [0.36, 1.48, 0.02]], 0.015, M.chrome, 6);
    for (const s of [-1, 1]) {
      m.limb([s * 0.352, 1.488, -0.1], [s * 0.36, 1.48, 0.03], 0.021, 0.021, M.tire, 8);
      m.limb([s * 0.345, 1.5, -0.24], [s * 0.42, 1.62, -0.26], 0.006, 0.006, M.chrome, 4);
      m.cyl(0.05, 0.05, 0.016, s * 0.43, 1.65, -0.26, M.chrome, 'z', 12);
    }
    // piloto recostado, brazos estirados y pies adelantados
    eye = rider(m, { hip: [0.78, 0.4], sho: [1.27, 0.48], head: [1.485, 0.47],
      hands: (s) => [s * 0.357, 1.51, -0.04], elbow: (s) => [s * 0.5, -1, 0.3],
      feet: (s) => [s * 0.28, 0.43, -0.34], knee: (s) => [s * 0.5, 1, -0.3], boot: () => [0.35, 0] });
  }, dz);
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf + dz], [0, r, zr + dz]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: rs,
    dims: { L: 3.1, W: 0.9, H: 1.7 }, exhaust: [[0.25, 0.57, 1.22 + dz], [0.25, 0.73, 1.18 + dz]], flame: 1, hover: 0, glow: [],
    pov: { eye: [0, eye[1], eye[2] + dz], type: 'bars', wheel: null, wheelR: 0, pitch: 0.05 } };
}

// ───────── Motocarro: morro redondeado con una rueda, manillar, toldo sobre pilares y banco trasero ─────────
function buildTuktuk(sh) {
  const b = new Builder(), r = 0.2, ww = 0.1, zf = -1.02, zr = 0.78, xr = 0.56, hw = 0.66;
  // morro con faro, salpicadero (la tapa trasera, que se ve desde dentro) y rueda delantera
  const cowl = sect([[-1.32, 0.16, 0.5, 0.8], [-1.24, 0.34, 0.46, 0.92], [-1.0, 0.46, 0.46, 1.0], [-0.78, 0.52, 0.44, 1.02], [-0.62, 0.52, 0.3, 1.0]]);
  const cg = loft(cowl, 18, 0.45, 0.8, (k) => (k === cowl.length ? 1 : 0));
  b.add(cg[0], M.paint); if (cg[1]) b.add(cg[1], M.black);
  const cX = flank(cowl, 0.45, 0.8);
  b.cyl(0.085, 0.07, 0.06, 0, 0.74, -1.315, M.chrome, 'z', 16);
  b.disc(0.074, 0, 0.74, -1.347, M.head, 'z-');
  for (const s of [-1, 1]) {
    b.side(s, -1.2, -0.64, 0.6, 0.67, cX, M.accent, 0.006);
    b.box(0.07, 0.05, 0.04, s * 0.3, 0.8, -1.25, M.head, 0.2);                                       // intermitentes
    b.limb([s * 0.075, r, zf], [s * 0.065, 0.5, -0.97], 0.02, 0.024, M.chrome, 8);
  }
  b.fender(zf, r, r + 0.03, 0.16, -1.2, 1.0, M.black, 0.03);
  b.box(0.5, 0.05, 0.06, 0, 0.47, -1.33, M.chrome);                                                  // defensa
  // parabrisas con marco, limpiaparabrisas y retrovisores
  const wA = [0.5, 1.0, -0.74], wB = [0.48, 1.6, -0.62];
  b.quad([-wA[0], wA[1], wA[2]], [wA[0], wA[1], wA[2]], wB, [-wB[0], wB[1], wB[2]], M.glass, [0, 0.2, -1]);
  for (const s of [-1, 1]) {
    b.limb([s * wA[0], wA[1], wA[2]], [s * wB[0], wB[1], wB[2]], 0.02, 0.02, M.black, 6);
    b.limb([s * 0.5, 1.3, -0.68], [s * 0.6, 1.3, -0.7], 0.008, 0.008, M.black, 4);
    b.box(0.1, 0.14, 0.02, s * 0.63, 1.3, -0.7, M.black);
    b.add(new THREE.PlaneGeometry(0.085, 0.12).translate(s * 0.63, 1.3, -0.689), M.chrome);
  }
  b.limb([-wA[0], wA[1], wA[2]], wA, 0.02, 0.02, M.black, 6);
  b.limb([-wB[0], wB[1], wB[2]], wB, 0.02, 0.02, M.black, 6);
  b.limb([0.05, 1.03, -0.745], [-0.25, 1.36, -0.68], 0.006, 0.006, M.black, 4);
  // suelo, estribos y asiento del conductor
  b.box(hw * 2 - 0.1, 0.05, 1.2, 0, 0.3, -0.1, M.black);
  for (const s of [-1, 1]) b.box(0.04, 0.14, 1.06, s * (hw - 0.04), 0.36, -0.12, M.paint);
  b.box(0.52, 0.1, 0.36, 0, 0.6, -0.12, M.black);
  b.box(0.3, 0.3, 0.3, 0, 0.44, -0.12, M.black);
  b.box(0.58, 0.4, 0.06, 0, 0.88, 0.09, M.black, -0.08);
  b.limb([-hw + 0.04, 0.9, 0.2], [hw - 0.04, 0.9, 0.2], 0.018, 0.018, M.paint, 6);
  // manillar y cuadro
  b.limb([0, 0.62, -0.84], [0, 1.03, -0.61], 0.028, 0.028, M.black, 8);
  b.tube([[-0.3, 1.06, -0.5], [-0.14, 1.04, -0.6], [0.14, 1.04, -0.6], [0.3, 1.06, -0.5]], 0.014, M.chrome, 6);
  for (const s of [-1, 1]) b.limb([s * 0.2, 1.048, -0.565], [s * 0.31, 1.062, -0.495], 0.02, 0.02, M.tire, 8);
  b.cyl(0.05, 0.05, 0.03, 0, 1.03, -0.68, M.chrome, 'y', 12);
  // caja trasera con banco, respaldo y tapa del motor
  const tub = sect([[0.38, 0.94, 0.34, 0.7], [0.46, 1, 0.3, 0.72], [1.24, 1, 0.3, 0.72], [1.34, 0.97, 0.34, 0.72], [1.38, 0.92, 0.42, 0.7]], 1, hw);
  b.add(loft(tub, 18, 0.3, 0.94)[0], M.paint);
  const tX = flank(tub, 0.3, 0.94);
  const top = sect([[0.98, 0.95, 0.7, 1.08], [1.04, 0.97, 0.7, 1.12], [1.3, 0.97, 0.7, 1.12], [1.38, 0.92, 0.7, 1.06]], 1, hw);
  b.add(loft(top, 16, 0.3, 0.92)[0], M.paint);
  b.box(hw * 2 - 0.16, 0.1, 0.5, 0, 0.77, 0.7, M.black);
  b.box(hw * 2 - 0.16, 0.4, 0.08, 0, 1.0, 0.95, M.black, -0.1);
  for (const s of [-1, 1]) {
    b.side(s, 0.44, 1.34, 0.54, 0.62, tX, M.accent, 0.006);
    b.add(new THREE.CylinderGeometry(r + 0.07, r + 0.07, 0.03, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(s * (hw - 0.005), r - 0.01, zr), M.black);
    b.box(0.14, 0.1, 0.03, s * 0.5, 0.58, 1.385, M.tail);
    b.box(0.07, 0.05, 0.03, s * 0.5, 0.47, 1.385, M.head);
    // pilares centrales y volante del toldo
    b.limb([s * (hw - 0.03), 0.34, 0.26], [s * (hw - 0.04), 1.66, 0.26], 0.02, 0.02, M.black, 6);
    b.limb([s * (hw - 0.03), 0.72, 1.34], [s * (hw - 0.04), 1.64, 1.38], 0.02, 0.02, M.black, 6);
    b.box(0.02, 0.1, 2.0, s * (hw - 0.012), 1.6, 0.38, M.roof);
    b.box(0.022, 0.03, 2.0, s * (hw - 0.011), 1.54, 0.38, M.accent);
  }
  for (let k = 0; k < 5; k++) b.box(0.56, 0.016, 0.01, 0, 0.84 + k * 0.05, 1.384, M.black);          // rejilla del motor
  b.box(hw * 2 + 0.04, 0.06, 0.06, 0, 0.36, 1.4, M.chrome);
  b.box(0.2, 0.13, 0.012, 0, 0.56, 1.384, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.56, 1.391), M.plate);
  b.cyl(0.04, 0.04, 1.0, 0, r, zr, M.black, 'x', 8);
  b.limb([0.3, 0.24, 1.0], [0.32, 0.24, 1.43], 0.03, 0.036, M.chrome, 10);
  b.disc(0.03, 0.32, 0.24, 1.432, M.black, 'z+', 10);
  // toldo abombado y lona trasera con ventanilla
  const roof = sect([[-0.7, 0.56, 1.6, 1.64], [-0.5, 0.62, 1.64, 1.72], [0.4, 0.66, 1.66, 1.76], [1.3, 0.66, 1.64, 1.74], [1.42, 0.62, 1.58, 1.66]]);
  b.add(loft(roof, 16, 0.5, 0.8)[0], M.roof);
  b.box(hw * 2 - 0.06, 0.52, 0.02, 0, 1.37, 1.4, M.roof);
  b.add(new THREE.PlaneGeometry(0.6, 0.2).translate(0, 1.42, 1.412), M.glass);
  b.box(hw * 2 - 0.06, 0.03, 0.024, 0, 1.13, 1.4, M.accent);
  // conductor
  rider(b, { hip: [0.74, -0.1], sho: [1.23, -0.02], head: [1.445, -0.04],
    hands: (s) => [s * 0.265, 1.085, -0.52], elbow: (s) => [s * 0.8, -0.7, 0.3],
    feet: (s) => [s * 0.15, 0.415, -0.52], knee: (s) => [s * 0.3, 0.6, -1] });
  return { geo: b.build(), kind: 'car', wheels: [[0, r, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'scoot', rearScale: 1.25,
    dims: { L: 2.78, W: 1.36, H: 1.78 }, exhaust: [[0.32, 0.24, 1.47]], flame: 0.8, hover: 0, glow: [],
    pov: { eye: [0, 1.22, -0.06], type: 'bars', wheel: null, wheelR: 0, pitch: 0.08 } };
}

// ───────── Tráiler: tractora de morro largo y tres ejes con cabina litera, y semirremolque de caja (modelo rígido) ─────────
function buildSemi(sh) {
  const L = sh.L || 13.6, W = sh.W || 2.55, H = sh.H || 4.0, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.52, ww = 0.32, rs = 1.85, z0 = -hl, cw = hw * 0.955, e = 0.2, tw = 0.94;
  const zA = z0 + 1.05, zH = z0 + 1.92, zC = z0 + 3.3, zS = z0 + 4.3;      // eje delantero, final del capó, final de la cabina y de la litera
  // capó largo con calandra cromada
  const hood = sect([[z0 + 0.08, 0.62, 0.9, 1.9], [z0 + 0.14, 0.7, 0.86, 2.0], [z0 + 1.2, 0.78, 0.86, 2.14], [zH - 0.06, 0.84, 0.86, 2.2], [zH, 0.84, 0.9, 2.2]]);
  b.add(loft(hood, 20, 0.3, 0.8)[0], M.paint);
  const hY = surface(hood, 0.3, 0.8), hX = flank(hood, 0.3, 0.8);
  for (const x of [-0.16, 0.16]) b.ribbon(x - 0.05, x + 0.05, z0 + 0.2, zH - 0.08, hY, M.accent, 0.008);
  b.box(1.04, 0.92, 0.05, 0, 1.42, z0 + 0.07, M.chrome);
  b.box(0.92, 0.8, 0.03, 0, 1.42, z0 + 0.045, M.black);
  for (let k = -3; k <= 3; k++) b.box(0.03, 0.8, 0.03, k * 0.13, 1.42, z0 + 0.035, M.chrome);
  b.box(0.05, 0.05, 0.12, 0, hY(z0 + 0.2, 0) + 0.03, z0 + 0.2, M.chrome);                            // mascarón
  // paragolpes, faros y aletas delanteras
  b.box(W * 0.99, 0.3, 0.16, 0, 0.66, z0 + 0.08, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.66, z0 - 0.002), M.plate);
  const xF = hw - 0.03 - ww / 2;
  for (const s of [-1, 1]) {
    shifted(b, s * (hw - 0.24), (f) => f.fender(zA, r, r + 0.08, 0.46, -1.25, 1.2, M.paint, 0.06));
    b.box(0.3, 0.2, 0.08, s * 0.86, 1.22, z0 + 0.12, M.chrome);
    b.box(0.25, 0.15, 0.02, s * 0.86, 1.22, z0 + 0.075, M.head);
    b.box(0.14, 0.07, 0.02, s * 0.8, 0.66, z0 - 0.003, M.head);                                      // antiniebla
    b.side(s, z0 + 0.3, zH - 0.02, 1.62, 1.8, hX, M.accent, 0.007);
    b.box(0.3, 0.5, 0.025, s * (hw - 0.22), 0.7, zA + r + 0.2, M.black);                             // faldilla
  }
  // cabina y litera con carenado de techo, en una sola pieza
  const cab = sect([[zH - 0.02, 0.9, 0.9, 2.22], [zH + 0.04, 0.99, 0.86, 2.3], [zH + 0.38, 1, 0.86, 3.04], [zH + 0.5, 1, 0.86, 3.08], [zC - 0.1, 1, 0.86, 3.1], [zC + 0.3, 1, 0.86, 3.6], [zC + 0.66, 1, 0.86, H - 0.1], [zS - 0.06, 1, 0.86, H - 0.06], [zS, 0.97, 0.9, H - 0.12]], 1, cw);
  b.add(loft(cab, 24, e, tw)[0], M.paint);
  const cX = flank(cab, e, tw), cY = surface(cab, e, tw);
  b.patch((u, v) => { const x = lerp(-0.86, 0.86, u) * cw * tw, z = lerp(zH + 0.07, zH + 0.36, v); return [x, cY(z, x) + 0.004, z - 0.012]; }, 10, 3, M.glass, [0, 0.3, -1]);
  b.box(0.03, 0.74, 0.03, 0, 2.68, zH + 0.2, M.black, 0.4);
  for (const s of [-1, 1]) b.limb([s * 0.6, 2.4, zH + 0.07], [s * 0.2, 2.72, zH + 0.2], 0.009, 0.009, M.black, 4);
  b.box(W * 0.93, 0.035, 0.42, 0, 3.08, zH + 0.26, M.chrome, -0.2);                                  // visera
  for (let k = -2; k <= 2; k++) b.box(0.08, 0.04, 0.03, k * 0.48, 3.16, zH + 0.52, M.head);          // luces de gálibo
  b.ribbon(-0.5, 0.5, zC + 0.1, zS - 0.1, cY, M.accent, 0.008);
  for (const s of [-1, 1]) {
    b.side(s, zH + 0.5, zC - 0.2, 2.12, 2.86, cX, M.glass, 0.008);
    b.side(s, zC + 0.24, zC + 0.62, 2.2, 2.7, cX, M.glass, 0.008);
    for (const z of [zH + 0.44, zC - 0.1]) b.side(s, z - 0.008, z + 0.008, 1.0, 2.94, cX, M.black, 0.006);
    b.side(s, zH + 0.44, zC - 0.1, 1.0, 1.016, cX, M.black, 0.006);
    b.side(s, zC - 0.34, zC - 0.22, 1.92, 1.96, cX, M.chrome, 0.02);
    b.side(s, zH + 0.06, zS - 0.03, 1.62, 1.8, cX, M.accent, 0.007);
    // retrovisores, bocinas, depósitos con estribos y escapes verticales
    b.limb([s * (cw - 0.03), 2.9, zH + 0.46], [s * (hw + 0.24), 2.82, zH + 0.4], 0.014, 0.014, M.chrome, 5);
    b.limb([s * (cw - 0.03), 2.16, zH + 0.46], [s * (hw + 0.24), 2.24, zH + 0.4], 0.014, 0.014, M.chrome, 5);
    b.box(0.2, 0.56, 0.07, s * (hw + 0.27), 2.53, zH + 0.4, M.chrome);
    b.add(new THREE.PlaneGeometry(0.17, 0.5).translate(s * (hw + 0.27), 2.53, zH + 0.437), M.glass);
    b.limb([s * 0.5, 3.17, zH + 0.6], [s * 0.5, 3.17, zH + 1.1], 0.05, 0.018, M.chrome, 10);
    b.cyl(0.32, 0.32, 1.7, s * (hw - 0.36), 0.86, zH + 1.4, M.chrome, 'z', 18);
    for (const z of [zH + 0.75, zH + 2.05]) b.cyl(0.326, 0.326, 0.05, s * (hw - 0.36), 0.86, z, M.black, 'z', 18);
    for (const [y, x] of [[0.72, hw - 0.02], [1.2, hw - 0.12]]) b.box(0.14, 0.02, 0.7, s * x, y, zH + 0.95, M.black);      // estribos
    const xs = s * (hw - 0.14), zs = zS + 0.16;
    b.limb([xs, 0.95, zs], [xs, H + 0.12, zs], 0.07, 0.07, M.chrome, 12);
    b.cyl(0.092, 0.092, 1.2, xs, 2.1, zs, M.black, 'y', 12);
    b.limb([xs, H + 0.1, zs], [xs, H + 0.22, zs + 0.08], 0.07, 0.07, M.chrome, 12);
  }
  // bastidor de la tractora, quinta rueda, guardabarros traseros y transmisión
  const zD = [z0 + 5.2, z0 + 6.5], zb = zS + 0.5, yb = 1.32;
  for (const s of [-1, 1]) {
    b.box(0.1, 0.28, 7.0, s * 0.43, 0.92, z0 + 3.9, M.black);
    b.box(0.66, 0.04, 2.5, s * 0.93, 1.13, z0 + 5.85, M.black);
    b.box(0.62, 0.5, 0.03, s * 0.93, 0.76, z0 + 7.18, M.black);
    b.box(0.3, 0.1, 0.04, s * 0.93, 0.9, z0 + 7.2, M.tail);
  }
  b.cyl(0.5, 0.5, 0.1, 0, 1.2, z0 + 5.85, M.black, 'y', 18);
  for (const z of zD) { b.cyl(0.075, 0.075, 1.9, 0, r, z, M.black, 'x', 8); b.sph(0.2, 0, r, z, M.black, 1, 1, 1.15); }
  b.cyl(0.05, 0.05, 2.1, 0, r, zA, M.black, 'x', 8);
  b.limb([0, 0.7, z0 + 3.2], [0, r, zD[0]], 0.04, 0.04, M.chrome, 6);
  // semirremolque: caja del color del techo con franja, cantoneras, puertas, patas y bogie de dos ejes
  const zm = (zb + hl) / 2, Lb = hl - zb, zT = [hl - 2.1, hl - 0.8];
  b.box(W, H - yb, Lb, 0, (H + yb) / 2, zm, M.roof);
  b.box(W + 0.02, 0.1, Lb + 0.02, 0, yb, zm, M.black);
  for (const s of [-1, 1]) {
    b.flat(s, zb + 0.07, hl - 0.07, 2.0, 2.62, hw + 0.006, M.paint);
    for (const y of [1.9, 2.67]) b.flat(s, zb + 0.07, hl - 0.07, y, y + 0.05, hw + 0.006, M.accent);
    for (const z of [zb + 0.03, hl - 0.03]) b.box(0.07, H - yb, 0.07, s * (hw - 0.02), (H + yb) / 2, z, M.chrome);
    b.box(0.06, 0.06, Lb, s * (hw - 0.015), H - 0.015, zm, M.chrome);
    for (let k = 1; k < 6; k++) b.box(0.012, H - yb - 0.1, 0.05, s * (hw + 0.004), (H + yb) / 2, zb + k * Lb / 6, M.chrome);     // costillas
    b.box(0.13, 0.045, 0.03, s * (hw - 0.2), H - 0.07, hl + 0.012, M.tail);
    for (const y of [1.6, 2.6, 3.6]) b.box(0.05, 0.12, 0.03, s * (hw - 0.07), y, hl + 0.014, M.chrome);
    for (const x of [0.28, 0.8]) b.limb([s * x, yb + 0.08, hl + 0.03], [s * x, H - 0.1, hl + 0.03], 0.017, 0.017, M.chrome, 6);
    b.box(0.2, 0.05, 0.03, s * 0.28, 1.9, hl + 0.05, M.black);
    b.box(0.1, 1.0, 0.1, s * 0.72, 0.8, zb + 2.6, M.black);                                          // patas de apoyo
    b.box(0.22, 0.03, 0.22, s * 0.72, 0.3, zb + 2.6, M.black);
    b.box(0.09, 0.3, 3.3, s * 0.5, 1.12, hl - 1.75, M.black);
    b.box(0.64, 0.035, 2.62, s * 0.93, 1.12, hl - 1.45, M.black);
    b.box(0.62, 0.44, 0.025, s * 0.93, 0.8, hl - 0.13, M.black);
    b.box(0.34, 0.13, 0.04, s * (hw - 0.3), 0.92, hl - 0.005, M.tail);
    b.box(0.13, 0.03, 0.03, s * (hw - 0.62), 0.92, hl - 0.005, M.head);
    b.cyl(0.06, 0.06, 0.3, s * 0.5, 0.72, hl - 0.13, M.chrome, 'z', 12);                              // salidas de escape
    b.disc(0.05, s * 0.5, 0.72, hl + 0.021, M.black, 'z+', 12);
  }
  for (const z of [zb + 0.03, hl - 0.03]) b.box(W - 0.06, 0.06, 0.06, 0, H - 0.015, z, M.chrome);
  b.face(1, -hw + 0.07, hw - 0.07, 2.0, 2.62, hl + 0.006, M.paint);
  for (const y of [1.9, 2.67]) b.face(1, -hw + 0.07, hw - 0.07, y, y + 0.05, hl + 0.006, M.accent);
  b.box(0.022, H - yb - 0.12, 0.014, 0, (H + yb) / 2, hl + 0.006, M.black);
  b.limb([-0.72, 0.9, zb + 2.6], [0.72, 0.9, zb + 2.6], 0.03, 0.03, M.black, 6);
  for (const z of zT) b.cyl(0.075, 0.075, 1.9, 0, r, z, M.black, 'x', 8);
  b.box(W * 0.98, 0.17, 0.06, 0, 0.92, hl - 0.04, M.black);
  b.box(W * 0.96, 0.11, 0.09, 0, 0.56, hl - 0.06, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.92, hl - 0.004), M.plate);
  const xR = hw - 0.03 - ww * rs / 2, wheels = [[-xF, r, zA], [xF, r, zA]];
  for (const z of [...zD, ...zT]) wheels.push([-xR, r, z], [xR, r, z]);
  return { geo: b.build(), kind: 'car', wheels, frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'truck', rearScale: rs,
    dims: { L, W, H }, exhaust: [[-0.5, 0.72, hl + 0.06], [0.5, 0.72, hl + 0.06]], flame: 1.6, hover: 0, glow: [],
    pov: { eye: [-0.55, 2.72, zH + 0.84], type: 'wheel', wheel: [-0.55, 2.2, zH + 0.44], wheelR: 0.25, pitch: 0.08 } };
}

// ═════════ Fin de las motos y especiales de la versión 0.8 ═════════

// ═════════ Vehículos de servicio: patrulla, taxi, ambulancia, bomberos y trenecito turístico ═════════
// Rotulación genérica (damero, bandas, galones y letras de bloque); sin emblemas ni nombres de cuerpos reales.
// Las lentes de las balizas no van en la malla: cada constructor las devuelve en `beacons` (ver el contrato, arriba).
const BLUE = 0x1f6bff, RED = 0xff2414;
// Letras de bloque en matriz de 5 × 7 (filas de arriba abajo)
const GLYPH = Object.fromEntries(Object.entries({
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', I: '111 010 010 010 010 010 111',
  L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', R: '11110 10001 10001 11110 10100 10010 10001',
  T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110', X: '10001 10001 01010 00100 01010 10001 10001',
}).map(([k, v]) => [k, v.split(' ')]));
const textCols = (str) => [...str].reduce((n, ch) => n + GLYPH[ch][0].length + 1, -1);      // anchura del rótulo en celdas
// Rótulo pegado a una superficie: at(u, v) → [x, y, z], con u de 0 (primera letra) a 1 y v de 0 (pie) a 1
function lettering(b, str, at, mi, hint) {
  const cols = textCols(str); let c0 = 0;
  for (const ch of str) {
    const g = GLYPH[ch];
    g.forEach((row, ri) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '1') continue;
        let j = i; while (row[j + 1] === '1') j++;
        const u0 = (c0 + i) / cols, u1 = (c0 + j + 1) / cols, v0 = 1 - (ri + 1) / 7, v1 = 1 - ri / 7;
        b.quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), mi, hint);
        i = j;
      }
    });
    c0 += g[0].length + 1;
  }
}
// Panel apoyado en un costado X(z, y), recto a lo largo y con ny tramos en altura (más de uno donde el costado se curva)
const panel = (b, s, X, za, zb, y0, y1, mi, lift = 0.006, ny = 1) => b.patch((u, v) => { const z = lerp(za, zb, u), y = lerp(y0, y1, v); return [s * (X(z, y) + lift), y, z]; }, 1, ny, mi, [s, 0, 0]);
// Damero de dos filas a lo largo de un costado, entre za y zb, con la base en y0 y casillas de lado q
function checker(b, s, X, za, zb, y0, q, mi, lift) {
  const n = Math.max(2, Math.round((zb - za) / q)), dz = (zb - za) / n;
  for (let k = 0; k < n; k++) { const y = y0 + q * (k & 1); panel(b, s, X, za + k * dz, za + (k + 1) * dz, y, y + q, mi, lift); }
}
// Galones traseros: franjas de anchura d a 45° que suben hacia el centro, recortadas al panel |x| ≤ xm, y0 ≤ y ≤ y1 (cara hacia +z)
function chevrons(b, z, xm, y0, y1, d, mi) {
  const h = y1 - y0, pos = [], nor = [];
  const clip = (poly, sg, lim) => {      // conserva la parte con sg · x ≤ lim
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], pi = sg * p[0] <= lim, qi = sg * q[0] <= lim;
      if (pi) out.push(p);
      if (pi !== qi) { const t = (sg * lim - p[0]) / (q[0] - p[0]); out.push([sg * lim, p[1] + t * (q[1] - p[1])]); }
    });
    return out;
  };
  for (let k = -Math.ceil(h / d) - 1; k * d < xm; k += 2) {
    const poly = clip(clip([[k * d + h, y0], [(k + 1) * d + h, y0], [(k + 1) * d, y1], [k * d, y1]], 1, xm), -1, 0);
    for (let i = 1; i < poly.length - 1; i++) for (const s of [-1, 1]) {
      for (const p of (s > 0 ? [poly[0], poly[i], poly[i + 1]] : [poly[0], poly[i + 1], poly[i]])) { pos.push(s * p[0], p[1], z); nor.push(0, 0, 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return b.add(g, mi);
}
// Paso de rueda pintado de negro (medio cilindro) en el costado s
const arch = (b, s, x, z, r, gap, w) => b.add(new THREE.CylinderGeometry(r + gap, r + gap, w, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(s * (x + 0.01 - w / 2), r - 0.02, z), M.black);

// Equipo de patrulla (service: 'police') o de taxi ('taxi') sobre una berlina de buildCar; c = medidas y superficies, como en carKit.
// Patrulla: damero y POLICE en las puertas, puente de luces, defensa delantera, foco de búsqueda, antena e indicativo en el techo.
// Taxi: damero y TAXI en las puertas, rótulo luminoso de techo y luz verde de libre.
function serviceKit(b, sh, c) {
  const { hl, hw, r, wz, bodyY, sideX, cabY, cabX, zR, zr0, zr1 } = c, { belt, nose, clear: cl } = sh;
  const police = sh.service === 'police', beacons = [], zA = wz[0] + r + 0.12, zB = wz[1] - r - 0.1, zc = (zA + zB) / 2;
  const word = police ? 'POLICE' : 'TAXI', th = police ? 0.2 : 0.24, tw = th / 7 * textCols(word);
  for (const s of [-1, 1]) {
    checker(b, s, sideX, zA, zB, belt - 0.35, 0.08, M.accent, 0.007);
    lettering(b, word, (u, v) => { const z = zc - s * (u - 0.5) * tw, y = cl + 0.15 + v * th; return [s * (sideX(z, y) + 0.008), y, z]; }, M.accent, [s, 0, 0]);
  }
  const zm = lerp(zr0, zr1, 0.36), bw = sh.roofW * hw, ry = cabY(zm, 0);
  if (police) {
    // puente de luces: base sobre dos pies, módulo central con foco blanco y una lente azul a cada lado
    const xf = bw * 0.72, yf = cabY(zm, xf) - 0.02, lw = bw * 0.86 - 0.12;
    b.box(bw * 1.72, 0.03, 0.3, 0, ry + 0.045, zm, M.black);
    for (const s of [-1, 1]) {
      b.box(0.08, ry + 0.04 - yf, 0.26, s * xf, (ry + 0.04 + yf) / 2, zm, M.black);
      beacons.push([s * (0.12 + lw / 2), ry + 0.105, zm, BLUE, s < 0 ? 0 : 1, 1.0, [lw, 0.09, 0.27]]);
    }
    b.box(0.2, 0.085, 0.28, 0, ry + 0.1, zm, M.chrome);
    b.box(0.14, 0.04, 0.02, 0, ry + 0.1, zm - 0.145, M.head);
    // defensa delantera
    const nz = -hl - 0.09, ym = (cl + nose) / 2 + 0.05;
    b.tube([[-0.42, cl + 0.12, nz + 0.05], [-0.42, nose + 0.03, nz], [0.42, nose + 0.03, nz], [0.42, cl + 0.12, nz + 0.05]], 0.028, M.black, 8);
    b.limb([-0.42, ym, nz + 0.02], [0.42, ym, nz + 0.02], 0.022, 0.022, M.black, 8);
    // foco de búsqueda en el montante izquierdo y antena en el maletero
    const zs = sh.cabF * hl + 0.5, xs = cabX(zs, belt + 0.2) + 0.08;
    b.limb([-(xs - 0.09), belt + 0.16, zs], [-xs, belt + 0.2, zs], 0.012, 0.012, M.chrome, 5);
    b.cyl(0.06, 0.05, 0.1, -xs, belt + 0.2, zs - 0.02, M.chrome, 'z', 12);
    b.disc(0.05, -xs, belt + 0.2, zs - 0.071, M.head, 'z-', 12);
    const za = zR + 0.3; b.limb([0.32, bodyY(za, 0.32), za], [0.32, bodyY(za, 0.32) + 0.5, za + 0.14], 0.007, 0.004, M.black, 4);
    // indicativo en el techo, tras el puente (se lee desde atrás)
    const hr = Math.min(0.42, zr1 - zm - 0.34), wr = hr * 0.64 * 2, zn = zm + 0.24 + hr / 2;
    digits(b, '47', (u, v) => { const x = (u - 0.5) * wr, z = zn + (0.5 - v) * hr; return [x, cabY(z, x) + 0.012, z]; }, M.accent, [0, 1, 0]);
  } else {
    // rótulo luminoso (la lente encendida es una baliza fija) con TAXI por delante y por detrás, y luz verde de libre
    const y = ry + 0.035;
    b.box(0.56, 0.03, 0.2, 0, y, zm, M.black);
    for (const s of [-1, 1]) b.box(0.03, 0.15, 0.13, s * 0.255, y + 0.085, zm, M.black);
    beacons.push([0, y + 0.085, zm, 0xffc61a, 2, 0.7, [0.48, 0.14, 0.12]], [0.31, y + 0.05, zm, 0x35ff6a, 2, 0.3, [0.07, 0.06, 0.08]]);
    for (const d of [-1, 1]) lettering(b, 'TAXI', (u, v) => [d * (u - 0.5) * 0.36, y + 0.04 + v * 0.09, zm + d * 0.066], M.black, [0, 0, d]);
  }
  return { beacons };
}

// ───────── Ambulancia: furgón de morro corto con caja sanitaria alta, damero, galones traseros y balizas azules ─────────
function buildAmbulance(sh) {
  const L = sh.L || 5.9, W = sh.W || 2.1, H = sh.H || 2.7, hl = L / 2, hw = W / 2, b = new Builder(), beacons = [];
  const r = 0.36, ww = 0.25, z0 = -hl, cw = hw * 0.93, e = 0.24, tw = 0.9, yT = 2.0, yB = 2.52;      // yT: techo de la cabina · yB: techo de la caja
  const zA = z0 + 0.98, zR = hl - 1.3, zW = z0 + 0.72, zT = z0 + 1.46, zC = z0 + 2.3;                // ejes, base y alto del parabrisas y frente de la caja
  // cabina
  const cab = sect([[z0, 0.9, 0.5, 0.98], [z0 + 0.06, 0.985, 0.42, 1.08], [zW, 1, 0.4, 1.24], [zT, 1, 0.4, yT], [zT + 0.3, 1, 0.4, yT + 0.04], [zC + 0.05, 1, 0.4, yT + 0.04]], 1, cw);
  b.add(loft(cab, 24, e, tw)[0], M.paint);
  const cX = flank(cab, e, tw), cY = surface(cab, e, tw), wsZ = (y) => zW + (y - 1.24) / (yT - 1.24) * (zT - zW);
  b.patch((u, v) => { const x = lerp(-0.86, 0.86, u) * cw * tw, z = lerp(zW + 0.07, zT - 0.05, v); return [x, cY(z, x) + 0.005, z - 0.008]; }, 10, 4, M.glass, [0, 0.6, -1]);
  for (const s of [-1, 1]) b.limb([s * 0.62, 1.32, wsZ(1.32) - 0.02], [s * 0.2, 1.62, wsZ(1.62) - 0.02], 0.009, 0.009, M.black, 4);
  // frontal: calandra, faros, paragolpes y matrícula
  b.box(1.0, 0.24, 0.03, 0, 0.82, z0 - 0.004, M.black);
  for (let k = 0; k < 3; k++) b.box(0.94, 0.022, 0.03, 0, 0.75 + k * 0.07, z0 - 0.014, M.chrome);
  b.box(W * 0.93, 0.22, 0.16, 0, 0.5, z0 + 0.04, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.5, z0 - 0.042), M.plate);
  for (const s of [-1, 1]) {
    b.box(0.3, 0.16, 0.05, s * 0.69, 0.86, z0, M.head);
    b.box(0.12, 0.06, 0.03, s * 0.72, 0.5, z0 - 0.03, M.head);                                       // antiniebla
  }
  // costados de la cabina: ventanilla en trapecio tras el montante, juntas, manilla, estribo, paso de rueda y retrovisor
  for (const s of [-1, 1]) {
    b.patch((u, v) => { const y = lerp(1.3, 1.88, v), z = lerp(wsZ(y) + 0.13, zC - 0.2, u); return [s * (cX(z, y) + 0.008), y, z]; }, 5, 4, M.glass, [s, 0, 0]);
    panel(b, s, cX, z0 + 1.372, z0 + 1.388, 0.84, 1.86, M.black, 0.011, 5);
    panel(b, s, cX, zC - 0.108, zC - 0.092, 0.46, 1.92, M.black, 0.011, 6);
    panel(b, s, cX, zC - 0.32, zC - 0.18, 1.2, 1.24, M.chrome, 0.02);
    b.box(0.1, 0.05, 0.6, s * (cw - 0.03), 0.42, z0 + 1.85, M.black);
    arch(b, s, cX(zA, 0.6), zA, r, 0.07, 0.36);
    b.limb([s * (cw - 0.02), 1.42, zW + 0.44], [s * (cw + 0.2), 1.46, zW + 0.38], 0.014, 0.014, M.black, 5);
    b.box(0.16, 0.28, 0.07, s * (cw + 0.24), 1.5, zW + 0.38, M.black);
    b.add(new THREE.PlaneGeometry(0.13, 0.24).translate(s * (cw + 0.24), 1.5, zW + 0.417), M.chrome);
  }
  // caja sanitaria y carenado sobre la cabina
  const box = sect([[zC, 0.95, 0.64, yB - 0.06], [zC + 0.07, 1, 0.56, yB], [hl - 0.06, 1, 0.56, yB], [hl, 0.985, 0.62, yB - 0.03]], 1, hw), be = 0.13, bt = 0.975;
  b.add(loft(box, 24, be, bt)[0], M.paint);
  const bX = flank(box, be, bt), zm = (zC + hl) / 2, zt = hl + 0.005, tW = 0.26 / 7 * textCols('AMBULANCE');
  b.add(loft(sect([[zT + 0.3, 0.78, yT, yT + 0.08], [zT + 0.5, 0.9, yT, yB - 0.22], [zC + 0.04, 0.95, yT, yB - 0.05]], 1, hw), 16, 0.3, 0.86)[0], M.paint);
  // puente de luces sobre la cabina y dos balizas en las esquinas traseras
  const zl = zT + 0.15, yl = yT + 0.03;
  b.box(1.5, 0.03, 0.24, 0, yl + 0.02, zl, M.black);
  b.box(0.16, 0.085, 0.22, 0, yl + 0.075, zl, M.chrome);
  for (const s of [-1, 1]) {
    beacons.push([s * 0.41, yl + 0.08, zl, BLUE, s < 0 ? 0 : 1, 1.1, [0.62, 0.09, 0.2]]);
    b.box(0.3, 0.03, 0.16, s * (hw - 0.24), yB + 0.01, hl - 0.16, M.black);
    beacons.push([s * (hw - 0.24), yB + 0.065, hl - 0.16, BLUE, s < 0 ? 1 : 0, 0.8, [0.26, 0.08, 0.12]]);
  }
  // costados: banda con damero (cabina y caja), filete, rótulo, ventana, línea de pulso y luces de escena
  const ecg = [[0, 0.3], [0.2, 0.3], [0.26, 0.44], [0.32, 0.3], [0.4, 0.3], [0.45, 0.16], [0.52, 1], [0.59, 0], [0.64, 0.3], [0.74, 0.3], [0.82, 0.52], [0.9, 0.3], [1, 0.3]];
  const zE0 = zC + 1.5, zE1 = hl - 0.26;
  for (const s of [-1, 1]) {
    for (const [X, za, zb] of [[cX, zA + r + 0.1, zC - 0.01], [bX, zC + 0.08, hl - 0.07]]) {
      panel(b, s, X, za, zb, 0.84, 1.16, M.roof, 0.005);
      checker(b, s, X, za, zb, 0.84, 0.16, M.accent, 0.009);
    }
    panel(b, s, bX, zC + 0.08, hl - 0.07, 2.4, 2.45, M.accent, 0.007);
    lettering(b, 'AMBULANCE', (u, v) => { const z = zm - s * (u - 0.5) * tW, y = 2.06 + v * 0.26; return [s * (bX(z, y) + 0.008), y, z]; }, M.accent, [s, 0, 0]);
    panel(b, s, bX, zC + 0.42, zC + 1.22, 1.4, 1.92, M.black, 0.006);
    panel(b, s, bX, zC + 0.46, zC + 1.18, 1.44, 1.88, M.glass, 0.009);
    for (let k = 0; k < ecg.length - 1; k++) {
      const p = [lerp(zE0, zE1, ecg[k][0]), 1.36 + ecg[k][1] * 0.54], q = [lerp(zE0, zE1, ecg[k + 1][0]), 1.36 + ecg[k + 1][1] * 0.54];
      const dz = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dz, dy), tz = dz / l * 0.02, ty = dy / l * 0.02;
      const at = (z, y) => [s * (bX(z, y) + 0.008), y, z];
      b.quad(at(p[0] - tz + ty, p[1] - ty - tz), at(q[0] + tz + ty, q[1] + ty - tz), at(q[0] + tz - ty, q[1] + ty + tz), at(p[0] - tz - ty, p[1] - ty + tz), M.accent, [s, 0, 0]);
    }
    for (const z of [zm - 1.5, zm + 1.28]) panel(b, s, bX, z, z + 0.22, 2.17, 2.24, M.head, 0.012);
    if (s > 0) for (const z of [zC + 0.3, zC + 1.36]) panel(b, s, bX, z - 0.008, z + 0.008, 0.6, 2.36, M.black, 0.012);      // puerta corredera
    arch(b, s, hw, zR, r, 0.07, 0.36);
  }
  // zaga: galones, puertas con ventanas, rótulo, pilotos, peldaño y matrícula
  b.face(1, -0.9, 0.9, 0.66, 1.4, zt - 0.002, M.roof);
  chevrons(b, zt, 0.9, 0.66, 1.4, 0.15, M.accent);
  for (const s of [-1, 1]) {
    b.face(1, s * 0.1, s * 0.78, 1.52, 2.0, zt, M.glass);
    b.box(0.09, 0.44, 0.03, s * 0.975, 1.1, hl + 0.006, M.tail);
    b.box(0.04, 0.2, 0.03, s * 0.06, 1.25, hl + 0.02, M.chrome);
    b.box(0.13, 0.045, 0.03, s * (hw - 0.3), yB - 0.11, hl + 0.006, M.tail);
  }
  b.box(0.02, 1.76, 0.012, 0, 1.5, zt + 0.004, M.black);
  lettering(b, 'AMBULANCE', (u, v) => [(u - 0.5) * 1.2, 2.13 + v * 0.16, zt], M.accent, [0, 0, 1]);
  b.box(W * 0.9, 0.09, 0.26, 0, 0.5, hl + 0.06, M.black);
  b.box(W * 0.86, 0.012, 0.22, 0, 0.551, hl + 0.07, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.5, hl + 0.192), M.plate);
  // bajos, ejes y escape
  b.box(W * 0.78, 0.2, L - 0.9, 0, 0.5, 0.15, M.black);
  for (const z of [zA, zR]) b.cyl(0.05, 0.05, W - 0.3, 0, r, z, M.black, 'x', 8);
  b.cyl(0.04, 0.04, 0.3, -0.62, 0.36, hl - 0.05, M.chrome, 'z', 10);
  b.disc(0.032, -0.62, 0.36, hl + 0.101, M.black, 'z+', 10);
  const xF = cw - ww / 2 + 0.01, xR = hw - ww / 2 - 0.015;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zA], [xF, r, zA], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L, W, H }, exhaust: [[-0.62, 0.36, hl + 0.14]], flame: 1.1, hover: 0, glow: [], beacons,
    pov: { eye: [-0.5, 1.7, zT + 0.46], type: 'wheel', wheel: [-0.5, 1.38, zT + 0.1], wheelR: 0.2, pitch: 0.05 } };
}

// ───────── Camión de bomberos: autobomba de cabina doble con persianas, bomba, escalera, mangueras y balizas rojas y azules ─────────
function buildFireEngine(sh) {
  const L = sh.L || 8.2, W = sh.W || 2.5, H = sh.H || 3.1, hl = L / 2, hw = W / 2, b = new Builder(), beacons = [];
  const r = 0.5, ww = 0.32, rs = 1.85, z0 = -hl, cw = hw * 0.98, e = 0.2, tw = 0.955, yC = 2.78, yB = 2.7;      // yC: techo de la cabina · yB: techo del carrozado
  const zF = z0 + 1.35, zR = hl - 1.95, zC = z0 + 2.7, zb = zC + 0.14;                                         // ejes, final de la cabina y frente del carrozado
  // cabina doble avanzada
  const cab = sect([[z0, 0.95, 0.72, 1.7], [z0 + 0.03, 0.985, 0.6, 1.82], [z0 + 0.36, 1, 0.56, yC - 0.05], [z0 + 0.56, 1, 0.56, yC], [zC - 0.08, 1, 0.56, yC], [zC, 0.97, 0.62, yC - 0.06]], 1, cw);
  b.add(loft(cab, 24, e, tw)[0], M.paint);
  const cX = flank(cab, e, tw), cY = surface(cab, e, tw);
  b.patch((u, v) => { const x = lerp(-0.86, 0.86, u) * cw * tw, z = lerp(z0 + 0.055, z0 + 0.33, v); return [x, cY(z, x) + 0.004, z - 0.012]; }, 10, 3, M.glass, [0, 0.3, -1]);
  b.box(W * 0.9, 0.09, 0.03, 0, 1.79, z0 + 0.012, M.black);
  for (const s of [-1, 1]) b.limb([s * 0.62, 1.9, z0 + 0.035], [s * 0.2, 2.2, z0 + 0.14], 0.009, 0.009, M.black, 4);
  b.box(W * 0.95, 0.03, 0.34, 0, yC - 0.02, z0 + 0.09, M.black, -0.2);                                // visera
  b.deck(-0.9, 0.9, z0 + 0.62, zC - 0.12, yC + 0.012, M.roof);                                       // techo de otro color
  // frontal: rótulo, calandra, paragolpes, faros, destellantes y matrícula
  lettering(b, 'FIRE', (u, v) => [(0.5 - u) * 0.5, 1.5 + v * 0.17, z0 - 0.006], M.accent, [0, 0, -1]);
  b.box(1.7, 0.46, 0.03, 0, 1.2, z0 - 0.004, M.black);
  for (let k = 0; k < 4; k++) b.box(1.6, 0.03, 0.03, 0, 1.04 + k * 0.105, z0 - 0.016, M.chrome);
  b.box(W * 0.985, 0.34, 0.2, 0, 0.72, z0 + 0.03, M.roof);
  b.box(W * 0.9, 0.1, 0.12, 0, 0.52, z0 + 0.05, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.72, z0 - 0.072), M.plate);
  for (const s of [-1, 1]) {
    b.box(0.36, 0.13, 0.03, s * 0.9, 0.76, z0 - 0.065, M.head);
    b.box(0.36, 0.018, 0.035, s * 0.9, 0.84, z0 - 0.066, M.chrome);
    beacons.push([s * 0.55, 1.2, z0 - 0.03, s < 0 ? BLUE : RED, s < 0 ? 1 : 0, 0.55, [0.22, 0.08, 0.03]]);
  }
  // costados de la cabina: ventanillas, puertas, banda, rótulo, estribos, paso de rueda, retrovisores y bocinas
  const zt = (z0 + 1.36 + zC - 0.12) / 2, tW = 0.24 / 7 * textCols('FIRE');
  for (const s of [-1, 1]) {
    panel(b, s, cX, z0 + 0.42, z0 + 1.22, 1.9, 2.56, M.glass, 0.008, 5);
    panel(b, s, cX, z0 + 1.5, zC - 0.24, 1.9, 2.56, M.glass, 0.008, 5);
    for (const z of [z0 + 0.36, z0 + 1.36, zC - 0.12]) panel(b, s, cX, z - 0.008, z + 0.008, 0.94, 2.64, M.black, 0.012, 8);
    for (const z of [z0 + 1.16, zC - 0.32]) panel(b, s, cX, z, z + 0.12, 1.74, 1.78, M.chrome, 0.02);
    panel(b, s, cX, z0 + 0.06, zC - 0.03, 1.14, 1.34, M.accent, 0.007);
    panel(b, s, cX, z0 + 0.06, zC - 0.03, 1.39, 1.43, M.roof, 0.007);
    lettering(b, 'FIRE', (u, v) => { const z = zt - s * (u - 0.5) * tW, y = 1.47 + v * 0.24; return [s * (cX(z, y) + 0.009), y, z]; }, M.accent, [s, 0, 0]);
    for (const z of [z0 + 0.6, z0 + 2.06]) { b.box(0.1, 0.05, 0.4, s * (cw - 0.02), 0.62, z, M.black); b.box(0.1, 0.008, 0.38, s * (cw - 0.015), 0.649, z, M.chrome); }
    arch(b, s, cX(zF, 0.9), zF, r, 0.1, 0.4);
    b.limb([s * (cw - 0.03), 2.57, z0 + 0.36], [s * (hw + 0.24), 2.49, z0 + 0.3], 0.014, 0.014, M.black, 5);
    b.limb([s * (cw - 0.03), 1.83, z0 + 0.36], [s * (hw + 0.24), 1.91, z0 + 0.3], 0.014, 0.014, M.black, 5);
    b.box(0.2, 0.56, 0.07, s * (hw + 0.27), 2.2, z0 + 0.3, M.black);
    b.add(new THREE.PlaneGeometry(0.17, 0.5).translate(s * (hw + 0.27), 2.2, z0 + 0.337), M.chrome);
    b.limb([s * 1.0, yC + 0.06, z0 + 1.3], [s * 1.0, yC + 0.06, z0 + 1.8], 0.045, 0.016, M.chrome, 10);
  }
  // puente de luces: una lente roja y otra azul
  const zl = z0 + 0.85;
  b.box(1.96, 0.035, 0.3, 0, yC + 0.035, zl, M.black);
  b.box(0.2, 0.1, 0.28, 0, yC + 0.1, zl, M.chrome);
  for (const s of [-1, 1]) beacons.push([s * 0.53, yC + 0.105, zl, s < 0 ? RED : BLUE, s < 0 ? 0 : 1, 1.3, [0.82, 0.105, 0.26]]);
  b.box(W * 0.88, 0.4, 0.42, 0, 1.69, z0 + 0.29, M.black);                                           // salpicadero (solo se ve desde dentro)
  // carrozado
  const body = sect([[zb, 0.985, 0.68, yB - 0.04], [zb + 0.05, 1, 0.62, yB], [hl - 0.05, 1, 0.62, yB], [hl, 0.985, 0.68, yB - 0.03]], 1, hw), be = 0.1, bt = 0.985;
  b.add(loft(body, 24, be, bt)[0], M.paint);
  const bX = flank(body, be, bt);
  const shutter = (s, za, zc) => {      // persiana de aluminio con tirador
    panel(b, s, bX, za, zc, 1.48, 2.5, M.chrome, 0.006);
    for (let y = 1.57; y < 2.48; y += 0.09) panel(b, s, bX, za, zc, y - 0.005, y + 0.005, M.black, 0.009);
    panel(b, s, bX, za + 0.1, zc - 0.1, 1.5, 1.535, M.black, 0.012);
  };
  for (const s of [-1, 1]) {
    // cuadro de la bomba: manómetros y bocas de impulsión con tapón
    panel(b, s, bX, zb + 0.14, zb + 1.2, 1.48, 2.5, M.black, 0.006);
    for (let k = 0; k < 4; k++) b.disc(0.075, s * (bX(zb + 0.67, 2.2) + 0.01), 2.25 - (k >> 1) * 0.24, zb + 0.5 + (k & 1) * 0.34, M.chrome, s > 0 ? 'x+' : 'x-', 12);
    for (const z of [zb + 0.42, zb + 0.92]) {
      b.cyl(0.075, 0.075, 0.12, s * (hw + 0.05), 1.68, z, M.chrome, 'x', 12);
      b.cyl(0.085, 0.085, 0.04, s * (hw + 0.12), 1.68, z, M.accent, 'x', 12);
    }
    shutter(s, zb + 1.34, zR - 0.7); shutter(s, zR - 0.56, zR + 0.56); shutter(s, zR + 0.7, hl - 0.14);
    panel(b, s, bX, zb + 0.04, hl - 0.04, 1.14, 1.34, M.accent, 0.007);
    panel(b, s, bX, zb + 0.04, hl - 0.04, 1.39, 1.43, M.roof, 0.007);
    panel(b, s, bX, zb + 0.04, hl - 0.04, 2.56, 2.62, M.accent, 0.007);
    for (const z of [zb + 1.27, zR - 0.72, zR + 0.72]) panel(b, s, bX, z - 0.008, z + 0.008, 0.68, 1.12, M.black, 0.009);      // cofres bajos
    arch(b, s, hw, zR, r, 0.1, 0.5);
    b.box(0.6, 0.4, 0.025, s * (hw - 0.32), 0.62, zR + r + 0.2, M.black);                            // faldilla
    // mangote de aspiración sobre el borde del techo
    b.cyl(0.075, 0.075, 3.3, s * (hw - 0.12), yB + 0.08, zb + 2.0, M.black, 'z', 10);
    for (const z of [zb + 0.4, zb + 3.6]) b.cyl(0.088, 0.088, 0.1, s * (hw - 0.12), yB + 0.08, z, M.chrome, 'z', 10);
  }
  // techo: pasarela, escalera de dos tramos sobre caballetes, monitor y devanadera
  b.deck(-hw + 0.24, hw - 0.24, zb + 0.1, hl - 0.1, yB + 0.005, M.black);
  const xl = 0.44, la = zb + 0.3, lb = hl + 0.28, yl = yB + 0.2;
  for (const z of [zb + 0.6, hl - 0.35]) b.box(0.78, 0.15, 0.07, xl, yB + 0.075, z, M.black);
  for (const s of [-1, 1]) {
    b.box(0.045, 0.085, lb - la, xl + s * 0.3, yl, (la + lb) / 2, M.chrome);
    b.box(0.04, 0.075, lb - la - 0.7, xl + s * 0.24, yl + 0.1, (la + lb) / 2 - 0.15, M.chrome);
  }
  for (let z = la + 0.16; z < lb - 0.05; z += 0.3) b.box(0.6, 0.03, 0.04, xl, yl, z, M.chrome);
  for (let z = la + 0.4; z < lb - 0.6; z += 0.3) b.box(0.48, 0.028, 0.036, xl, yl + 0.1, z, M.chrome);
  b.cyl(0.11, 0.09, 0.22, -0.5, yB + 0.11, zb + 0.7, M.chrome, 'y', 12);
  b.limb([-0.5, yB + 0.26, zb + 0.78], [-0.5, yB + 0.44, zb + 0.14], 0.06, 0.04, M.accent, 10);
  b.add(new THREE.SphereGeometry(0.085, 10, 6).translate(-0.5, yB + 0.25, zb + 0.74), M.chrome);
  b.cyl(0.24, 0.24, 0.5, -0.5, yB + 0.3, zb + 2.0, M.roof, 'x', 16);
  for (const s of [-1, 1]) { b.cyl(0.3, 0.3, 0.03, -0.5 + s * 0.265, yB + 0.3, zb + 2.0, M.chrome, 'x', 16); b.box(0.03, 0.3, 0.05, -0.5 + s * 0.29, yB + 0.15, zb + 2.0, M.black); }
  for (const z of [zb + 3.0, zb + 3.56, zb + 4.12]) { b.cyl(0.24, 0.24, 0.1, -0.5, yB + 0.055, z, M.roof, 'y', 16); b.disc(0.1, -0.5, yB + 0.107, z, M.black, 'y+', 12); }      // mangueras enrolladas
  // zaga: galones, persiana, pilotos, balizas, peldaño y matrícula
  const zq = hl + 0.005;
  b.face(1, -1.18, 1.18, 0.76, 2.5, zq - 0.002, M.roof);
  chevrons(b, zq, 1.18, 0.76, 2.5, 0.2, M.accent);
  b.face(1, -0.66, 0.66, 1.16, 2.44, zq + 0.003, M.black);
  b.face(1, -0.62, 0.62, 1.2, 2.4, zq + 0.004, M.paint);
  for (let y = 1.29; y < 2.38; y += 0.09) b.face(1, -0.62, 0.62, y - 0.005, y + 0.005, zq + 0.006, M.black);
  b.face(1, -0.5, 0.5, 1.225, 1.26, zq + 0.008, M.chrome);
  for (const s of [-1, 1]) {
    b.box(0.12, 0.42, 0.04, s * (hw - 0.13), 1.02, hl + 0.012, M.tail);
    b.box(0.13, 0.045, 0.03, s * (hw - 0.2), yB - 0.11, hl + 0.012, M.tail);
    b.box(0.34, 0.03, 0.2, s * (hw - 0.34), yB + 0.012, hl - 0.2, M.black);
    beacons.push([s * (hw - 0.34), yB + 0.072, hl - 0.2, s < 0 ? BLUE : RED, s < 0 ? 1 : 0, 0.9, [0.3, 0.09, 0.16]]);
  }
  b.box(W * 0.96, 0.1, 0.3, 0, 0.58, hl + 0.08, M.black);
  b.box(W * 0.92, 0.012, 0.26, 0, 0.636, hl + 0.09, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.58, hl + 0.232), M.plate);
  // bastidor, ejes, transmisión y escape
  for (const s of [-1, 1]) b.box(0.09, 0.26, L - 1.2, s * 0.43, 0.82, 0.4, M.black);
  b.box(W * 0.8, 0.3, zR - r - zF - r - 0.5, 0, 0.7, (zF + zR) / 2, M.black);
  b.cyl(0.05, 0.05, 2.1, 0, r, zF, M.black, 'x', 8);
  b.cyl(0.075, 0.075, 1.9, 0, r, zR, M.black, 'x', 8); b.add(new THREE.SphereGeometry(0.2, 10, 6).scale(1, 1, 1.15).translate(0, r, zR), M.black);
  b.cyl(0.06, 0.06, 0.3, -0.6, 0.5, hl - 0.1, M.chrome, 'z', 12);
  b.disc(0.05, -0.6, 0.5, hl + 0.051, M.black, 'z+', 12);
  const xF = cw + 0.03 - ww / 2, xR = hw - 0.03 - ww * rs / 2;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zF], [xF, r, zF], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'truck', rearScale: rs,
    dims: { L, W, H }, exhaust: [[-0.6, 0.5, hl + 0.1]], flame: 1.5, hover: 0, glow: [], beacons,
    pov: { eye: [-0.6, 2.28, z0 + 0.88], type: 'wheel', wheel: [-0.6, 1.94, z0 + 0.52], wheelR: 0.25, pitch: 0.05 } };
}

// ───────── Trenecito turístico: tractora con aspecto de locomotora antigua y dos vagones abiertos con bancos y toldo a rayas ─────────
// Va sobre ruedas de goma, por carretera; modelo rígido (como el tráiler): los enganches no articulan.
function buildTrain(sh) {
  const L = sh.L || 10, W = sh.W || 1.7, H = sh.H || 2.3, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.29, ww = 0.2, z0 = -hl, yf = 0.62, by = 1.0, br = 0.42;                                // yf: plataforma · by, br: eje y radio de la caldera
  const zS = z0 + 0.5, zK = z0 + 2.2, zE = z0 + 3.4, wx = hw - ww / 2 - 0.01, wheels = [], flat = () => hw;      // frente de la caldera, frente y final de la cabina
  // bastidor, topera con topes y apartavacas
  b.box(W - 0.3, 0.2, zE - z0 - 0.42, 0, yf - 0.1, (z0 + 0.42 + zE) / 2, M.black);
  b.box(W - 0.06, 0.16, 0.1, 0, yf - 0.06, z0 + 0.42, M.accent);
  for (const s of [-1, 1]) { b.cyl(0.07, 0.07, 0.07, s * 0.56, yf - 0.06, z0 + 0.34, M.chrome, 'z', 12); b.disc(0.07, s * 0.56, yf - 0.06, z0 + 0.304, M.chrome, 'z-', 12); }
  for (let k = -3; k <= 3; k++) b.limb([k * 0.21, yf - 0.13, z0 + 0.4], [k * 0.07, 0.15, z0 + 0.03], 0.02, 0.02, M.accent, 5);
  b.limb([-0.22, 0.15, z0 + 0.03], [0.22, 0.15, z0 + 0.03], 0.024, 0.024, M.accent, 5);
  // plataforma, caldera con aros, caja de humos con puerta, farol, chimenea, domo y silbato
  b.box(W, 0.05, zK - z0 - 0.47, 0, yf + 0.025, (z0 + 0.47 + zK) / 2, M.accent);
  b.cyl(br, br, zK - zS - 0.3, 0, by, (zS + 0.3 + zK) / 2, M.paint, 'z', 22);
  b.cyl(br + 0.02, br + 0.02, 0.34, 0, by, zS + 0.17, M.black, 'z', 22);
  b.add(new THREE.RingGeometry(br - 0.1, br - 0.045, 22).rotateY(Math.PI).translate(0, by, zS - 0.004), M.chrome);
  b.cyl(0.05, 0.035, 0.05, 0, by, zS - 0.02, M.chrome, 'z', 10);
  for (const y of [by - 0.14, by + 0.14]) b.box(br * 1.5, 0.026, 0.02, 0.05, y, zS - 0.008, M.chrome);
  for (const z of [zS + 0.62, zS + 1.08, zK - 0.1]) b.cyl(br + 0.008, br + 0.008, 0.045, 0, by, z, M.accent, 'z', 22);
  b.box(0.08, 0.1, 0.1, 0, by + br + 0.04, zS + 0.08, M.black);
  b.cyl(0.1, 0.085, 0.17, 0, by + br + 0.17, zS + 0.07, M.chrome, 'z', 14);
  b.disc(0.086, 0, by + br + 0.17, zS - 0.016, M.head, 'z-', 14);
  const zh = zS + 0.3, yh = by + br - 0.04;
  b.cyl(0.085, 0.105, 0.5, 0, yh + 0.25, zh, M.black, 'y', 14);
  b.cyl(0.105, 0.15, 0.1, 0, yh + 0.55, zh, M.black, 'y', 14);
  b.cyl(0.156, 0.156, 0.035, 0, yh + 0.6, zh, M.accent, 'y', 14);
  b.cyl(0.125, 0.105, 0.05, 0, yh + 0.02, zh, M.accent, 'y', 14);
  const zd = zS + 0.86;
  b.cyl(0.15, 0.15, 0.16, 0, by + br + 0.03, zd, M.accent, 'y', 14);
  b.add(new THREE.SphereGeometry(0.15, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, by + br + 0.11, zd), M.accent);
  b.cyl(0.012, 0.012, 0.16, 0, by + br + 0.06, zK - 0.3, M.chrome, 'y', 6);
  b.cyl(0.03, 0.03, 0.07, 0, by + br + 0.17, zK - 0.3, M.chrome, 'y', 8);
  // depósitos laterales, cabina acristalada con ojos de buey, pasamanos, estribos y techo abombado
  const zc = (zK + zE) / 2, cl = zE - zK;
  for (const s of [-1, 1]) {
    b.box(0.2, 0.36, 0.86, s * (hw - 0.1), yf + 0.23, zK - 0.45, M.paint);
    panel(b, s, flat, zK - 0.82, zK - 0.08, yf + 0.14, yf + 0.32, M.accent, 0.004);
    shifted(b, s * wx, (f) => f.fender(0, r, r + 0.045, ww + 0.1, -1.25, 1.25, M.accent, 0.02), z0 + 1.0);
  }
  b.add(loft(sect([[zK, 0.97, yf, 1.44], [zK + 0.05, 1, yf - 0.04, 1.46], [zE - 0.05, 1, yf - 0.04, 1.46], [zE, 0.97, yf, 1.44]], 1, hw), 20, 0.14, 0.99)[0], M.paint);
  b.box(W - 0.1, 0.64, cl - 0.1, 0, 1.76, zc, M.glass);
  b.face(-1, -hw + 0.02, hw - 0.02, 1.44, 2.1, zK + 0.005, M.paint);                                 // frente de la cabina: una sola cara, para no tapar la vista desde dentro
  for (const s of [-1, 1]) {
    b.disc(0.17, s * 0.5, 1.8, zK + 0.003, M.chrome, 'z-', 18); b.disc(0.14, s * 0.5, 1.8, zK - 0.001, M.glass, 'z-', 18);
    b.flat(s, zK, zK + 0.09, 1.44, 2.1, hw - 0.004, M.paint);
    b.box(0.08, 0.68, 0.08, s * (hw - 0.04), 1.78, zE - 0.04, M.paint);
    b.box(0.05, 0.66, 0.05, s * (hw - 0.03), 1.78, zc + 0.18, M.paint);
    for (const [ya, yc] of [[0.82, 0.86], [1.32, 1.36]]) panel(b, s, flat, zK + 0.12, zE - 0.12, ya, yc, M.accent, 0.004);
    for (const z of [zK + 0.12, zE - 0.16]) panel(b, s, flat, z, z + 0.04, 0.86, 1.32, M.accent, 0.004);
    panel(b, s, flat, zc + 0.172, zc + 0.188, 0.6, 1.46, M.black, 0.006);
    b.limb([s * (hw + 0.035), 0.9, zc + 0.26], [s * (hw + 0.035), 1.42, zc + 0.26], 0.012, 0.012, M.chrome, 6);
    b.box(0.12, 0.04, 0.36, s * (hw - 0.02), 0.36, zc + 0.44, M.black);
    shifted(b, s * wx, (f) => f.fender(0, r, r + 0.045, ww + 0.1, -1.25, 1.25, M.accent, 0.02), z0 + 2.8);
    b.box(0.07, 0.1, 0.03, s * 0.62, 0.72, zE + 0.004, M.tail);
  }
  b.add(loft(sect([[zK - 0.3, 0.92, 2.1, 2.15], [zK - 0.2, 1.08, 2.08, 2.28], [zE + 0.1, 1.08, 2.08, 2.28], [zE + 0.2, 0.92, 2.1, 2.15]], 1, hw), 16, 0.75, 0.7)[0], M.roof);
  for (const z of [z0 + 1.0, z0 + 2.8]) { wheels.push([-wx, r, z], [wx, r, z]); b.cyl(0.04, 0.04, W - 0.3, 0, r, z, M.black, 'x', 6); }
  // vagones: caja baja con franja, bancos, postes, toldo a rayas con faldón en picos y enganche
  const xe = hw + 0.08, n = 10, rise = 0.2, ye = 2.0;
  const wagon = (za, last) => {
    const zb = za + 2.9, zm = (za + zb) / 2, d = (zb - za + 0.2) / n;
    b.box(0.07, 0.07, 0.5, 0, 0.42, za - 0.2, M.black);
    b.add(loft(sect([[za, 0.97, 0.46, 0.96], [za + 0.05, 1, 0.42, 0.98], [zb - 0.05, 1, 0.42, 0.98], [zb, 0.97, 0.46, 0.96]], 1, hw), 20, 0.14, 0.99)[0], M.paint);
    b.deck(-hw + 0.07, hw - 0.07, za + 0.07, zb - 0.07, 0.984, M.black);
    b.box(W - 0.4, 0.14, 2.5, 0, 0.4, zm, M.black);
    for (let k = 0; k < 4; k++) {
      const z = za + 0.42 + k * 0.68;
      b.box(W - 0.26, 0.07, 0.4, 0, 1.02, z, M.accent);
      b.box(W - 0.26, 0.36, 0.06, 0, 1.22, z + 0.23, M.accent, -0.1);
    }
    for (const s of [-1, 1]) {
      panel(b, s, flat, za + 0.08, zb - 0.08, 0.76, 0.86, M.accent, 0.004);
      panel(b, s, flat, za + 0.08, zb - 0.08, 0.5, 0.53, M.accent, 0.004);
      for (const z of [za + 1.0, zb - 1.0]) panel(b, s, flat, z - 0.008, z + 0.008, 0.5, 0.96, M.black, 0.006);
      for (const z of [za + 0.06, zm, zb - 0.06]) {
        const x = hw - 0.045, k = x / xe;
        b.box(0.05, ye + rise * (1 - k * k) - 0.97, 0.05, s * x, (ye + rise * (1 - k * k) + 0.97) / 2, z, M.chrome);
      }
      for (const z of [za + 0.6, zb - 0.6]) arch(b, s, hw, z, r, 0.06, 0.3);
      for (let i = 0; i < n; i++) {      // faldón: un pico por franja
        const zi = za - 0.1 + i * d, mi = i % 2 ? M.paint : M.roof;
        b.quad([s * xe, ye - 0.1, zi], [s * xe, ye - 0.1, zi + d], [s * xe, ye + 0.004, zi + d], [s * xe, ye + 0.004, zi], mi, [s, 0, 0]);
        b.quad([s * xe, ye - 0.1, zi], [s * xe, ye - 0.1, zi + d], [s * xe, ye - 0.18, zi + d / 2], [s * xe, ye - 0.18, zi + d / 2], mi, [s, 0, 0]);
      }
    }
    const top = (za2, zb2, off) => (u, v) => { const k = 2 * u - 1; return [k * xe, ye + rise * (1 - k * k) + off, lerp(za2, zb2, v)]; };
    for (let i = 0; i < n; i++) b.patch(top(za - 0.1 + i * d, za - 0.1 + (i + 1) * d, 0), 8, 1, i % 2 ? M.paint : M.roof, [0, 1, 0]);
    b.patch(top(za - 0.1, zb + 0.1, -0.014), 8, 1, M.roof, [0, -1, 0]);
    for (const z of [za + 0.6, zb - 0.6]) { wheels.push([-wx, r, z], [wx, r, z]); b.cyl(0.04, 0.04, W - 0.3, 0, r, z, M.black, 'x', 6); }
    if (!last) return;
    // zaga del último vagón: pilotos, catadióptricos, paragolpes y matrícula
    for (const s of [-1, 1]) { b.box(0.16, 0.1, 0.03, s * 0.6, 0.72, zb + 0.004, M.tail); b.box(0.1, 0.03, 0.02, s * 0.36, 0.56, zb + 0.004, M.tail); }
    b.box(W - 0.1, 0.07, 0.06, 0, 0.44, zb + 0.02, M.black);
    b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.72, zb + 0.006), M.plate);
    b.cyl(0.03, 0.03, 0.24, -0.5, 0.34, zb - 0.06, M.chrome, 'z', 8);
  };
  wagon(zE + 0.36, false); wagon(zE + 3.62, true);
  // el fuego del turbo sale por la chimenea y, para que se vea desde atrás, por el escape del último vagón
  return { geo: b.build(), kind: 'car', wheels, frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L, W, H }, exhaust: [[0, yh + 0.64, zh + 0.04], [-0.5, 0.34, hl + 0.02]], flame: 0.5, hover: 0, glow: [],
    pov: { eye: [-0.36, 1.92, zK + 0.62], type: 'wheel', wheel: [-0.36, 1.6, zK + 0.26], wheelR: 0.19, pitch: 0.07 } };
}

// ═════════ Leyendas: coche a reacción, furgoneta de los 80, ambulancia familiar de los 50, vehículo lunar y moto de neón ═════════
// Arquetipos genéricos: siluetas reconocibles, sin nombres, emblemas ni decoraciones de marcas, películas, series o agencias.
// Los que llevan ruedas propias las devuelven en `wheelGeo` (el juego la usa en lugar de la de wheelGeometry).

// Franja a lo largo de un costado por secciones, entre dos fracciones (t0, t1) de su altura
const band = (b, st, X, s, za, zb, t0, t1, mi, lift = 0.007, n = 24) => b.patch((u, v) => {
  const z = lerp(za, zb, u), q = stAt(st, z), y = lerp(q.y0, q.y1, lerp(t0, t1, v));
  return [s * (X(z, y) + lift), y, z];
}, n, 1, mi, [s, 0, 0]);
const ball = (b, r, p, mi) => b.add(new THREE.SphereGeometry(r, 10, 6).translate(p[0], p[1], p[2]), mi);      // esfera ligera

// Rueda maciza de aluminio torneado (coche de récord): sin neumático, con banda de rodadura fina y tornillos
function solidWheel(r, ww) {
  const b = new Builder(), h = ww / 2;
  b.add(lathe([[r * 0.9, -h], [r, -h * 0.7], [r, h * 0.7], [r * 0.9, h]], 24), M.tire);
  b.add(lathe([[0.001, -h * 0.5], [r * 0.24, -h * 0.62], [r * 0.34, -h * 0.4], [r * 0.9, -h * 0.98], [r * 0.9, h * 0.98], [r * 0.34, h * 0.4], [r * 0.24, h * 0.62], [0.001, h * 0.5]], 24), M.chrome);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.box(0.02, 0.035, 0.035, s * h * 0.7, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, M.black, a); }
  return b.build();
}
// Rueda de coche con la llanta de plato del material mi (p. ej. el acento), tapacubos cromado y cinco ventanas
function dishWheel(r, ww, mi) {
  const b = new Builder(), h = ww / 2, ri = r * 0.68, xd = h * 0.86, xf = h * 0.7;
  b.add(lathe([[ri, -h + 0.02], [ri + 0.014, -h], [r - 0.04, -h], [r, -h + 0.04], [r, h - 0.04], [r - 0.04, h], [ri + 0.014, h], [ri, h - 0.02]], 22), M.tire);
  b.add(lathe([[0.001, -xd], [ri * 0.3, -xd], [ri * 0.44, -xf], [ri * 0.86, -xf], [ri + 0.004, -h + 0.03], [ri + 0.004, h - 0.03], [ri * 0.86, xf], [ri * 0.44, xf], [ri * 0.3, xd], [0.001, xd]], 20), mi);
  for (const s of [-1, 1]) {
    const dir = s > 0 ? 'x+' : 'x-';
    b.disc(ri * 0.26, s * (xd + 0.003), 0, 0, M.chrome, dir, 12);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; b.disc(ri * 0.13, s * (xf + 0.003), Math.cos(a) * ri * 0.65, Math.sin(a) * ri * 0.65, M.black, dir, 8); }
  }
  return b.build();
}
// Rueda de coche con banda blanca (del color del techo) en el flanco
function whitewallWheel(r, ww) {
  const b = new Builder(); b.merge(wheelGeometry(r, ww, 'car'), 0, 0, 0);
  for (const s of [-1, 1]) b.add(new THREE.RingGeometry(r * 0.77, r * 0.88, 24).rotateY(s * Math.PI / 2).translate(s * (ww / 2 + 0.002), 0, 0), M.roof);
  return b.build();
}
// Rueda de malla metálica: núcleo oscuro, aros y alambres cruzados, tacos en espiga y tapa de aluminio
function meshWheel(r, ww) {
  const b = new Builder(), h = ww / 2, n = 20;
  const pf = [[r * 0.64, -h * 0.8], [r * 0.82, -h], [r * 0.95, -h * 0.7], [r, 0], [r * 0.95, h * 0.7], [r * 0.82, h], [r * 0.64, h * 0.8]], m = pf.length - 1;
  const at = (t) => { const f = clamp(t, 0, 1) * m, i = Math.min(m - 1, Math.floor(f)), k = f - i; return [lerp(pf[i][0], pf[i + 1][0], k), lerp(pf[i][1], pf[i + 1][1], k)]; };
  b.add(lathe(pf.map(([q, x]) => [q * 0.975, x * 0.96]), n), M.tire);
  for (let k = 0; k < m; k++) b.add(lathe([at((k + 0.3) / m), at((k + 0.7) / m)], n), M.chrome);
  for (let j = 0; j < 18; j++) {
    const a = (j / 18) * Math.PI * 2;
    b.patch((u, v) => { const [q, x] = at(v), c = a + (u - 0.5) * 0.05; return [x, Math.cos(c) * q * 1.003, Math.sin(c) * q * 1.003]; }, 1, m, M.chrome, [0, Math.cos(a), Math.sin(a)]);
  }
  for (let k = 0; k < 12; k++) b.add(new THREE.BoxGeometry(h * 0.95, 0.014, 0.05).rotateY(k % 2 ? 0.55 : -0.55).translate(0, r + 0.004, 0).rotateX((k / 12) * Math.PI * 2), M.chrome);
  for (const s of [-1, 1]) {
    b.add(new THREE.CircleGeometry(r * 0.66, n).rotateY(s * Math.PI / 2).translate(s * h * 0.76, 0, 0), M.rim);
    b.cyl(r * (s > 0 ? 0.2 : 0.11), r * (s > 0 ? 0.11 : 0.2), 0.05, s * (h * 0.76 + 0.025), 0, 0, M.chrome, 'x', 10);
  }
  return b.build();
}
// Rueda lenticular con aros y radios luminosos (el acento)
function neonWheel(r, ww) {
  const b = new Builder(), h = ww / 2, x = h * 0.7;
  b.add(lathe([[r * 0.8, -x], [r * 0.92, -h], [r * 0.98, -h * 0.55], [r, 0], [r * 0.98, h * 0.55], [r * 0.92, h], [r * 0.8, x]], 26), M.tire);
  for (const s of [-1, 1]) {
    const face = (g, d, mi) => b.add(g.rotateY(s * Math.PI / 2).translate(s * (x + d), 0, 0), mi);
    face(new THREE.CircleGeometry(r * 0.81, 26), 0, M.black);
    face(new THREE.RingGeometry(r * 0.64, r * 0.75, 30), 0.004, M.accent);
    face(new THREE.RingGeometry(r * 0.19, r * 0.25, 16), 0.004, M.accent);
    for (let k = 0; k < 3; k++) b.add(new THREE.BoxGeometry(0.006, r * 0.37, 0.022).translate(s * (x + 0.003), r * 0.445, 0).rotateX((k / 3) * Math.PI * 2), M.accent);
  }
  return b.build();
}

// ───────── Coche de récord a reacción: fuselaje en aguja, dos góndolas de turbina a media altura, cabina mínima y deriva ─────────
function buildJet(sh) {
  const L = sh.L || 9.6, hl = L / 2, b = new Builder(), r = 0.26, ww = 0.18, e = 0.8, tw = 0.92;
  const xn = 0.82, yn = 0.8, rn = 0.36, zn0 = -0.3, zn1 = 3.3, zf = -hl + 2.3, zr = 2.3, xf = 0.42;      // góndolas (eje, radio y extremos) y ejes
  // fuselaje, franja del lomo y de los costados
  const fus = sect([[-hl, 0.03, 0.44, 0.5], [-hl + 0.5, 0.11, 0.36, 0.61], [-hl + 1.5, 0.24, 0.26, 0.78], [-hl + 3, 0.36, 0.19, 0.93], [-0.4, 0.42, 0.16, 0.99], [1.6, 0.42, 0.16, 0.99],
    [2.9, 0.34, 0.2, 0.95], [3.9, 0.2, 0.32, 0.85], [hl - 0.12, 0.07, 0.5, 0.69]]);
  b.add(loft(fus, 20, e, tw)[0], M.paint);
  const fY = surface(fus, e, tw), fX = flank(fus, e, tw);
  b.ribbon(-0.045, 0.045, -hl + 0.15, -2.4, fY, M.accent, 0.008, 1);
  for (const s of [-1, 1]) band(b, fus, fX, s, -hl + 0.4, 3.8, 0.5, 0.6, M.accent, 0.008, 36);
  // cabina: burbuja acristalada por delante que se prolonga en un lomo
  const can = sect([[-2.36, 0.1, 0.8, 0.885], [-1.95, 0.2, 0.8, 1.08], [-1.45, 0.24, 0.8, 1.17], [-0.8, 0.21, 0.8, 1.13], [0.5, 0.12, 0.8, 1.04], [1.7, 0.04, 0.8, 0.99]]);
  const cg = loft(can, 16, 0.7, 0.7, (k) => (k === 0 || k === 1 ? 1 : 0));
  b.add(cg[0], M.roof); b.add(cg[1], M.glass);
  for (const s of [-1, 1]) {
    // góndola con toma de aire de cono, aros de color, tobera y aro de pilotos
    const nac = loft(sect([[zn0, 0.3, yn - 0.3, yn + 0.3], [zn0 + 0.3, 0.35, yn - 0.35, yn + 0.35], [zn0 + 1.2, rn, yn - rn, yn + rn], [zn1 - 1, rn, yn - rn, yn + rn],
      [zn1 - 0.3, 0.32, yn - 0.32, yn + 0.32], [zn1, 0.27, yn - 0.27, yn + 0.27]]), 18, 1, 1, (k) => (k < 0 || k > 5 ? 1 : 0));
    b.add(nac[0].translate(s * xn, 0, 0), M.paint); b.add(nac[1].translate(s * xn, 0, 0), M.black);
    b.add(new THREE.TorusGeometry(0.3, 0.035, 6, 18).translate(s * xn, yn, zn0), M.chrome);
    b.cyl(0.01, 0.15, 0.42, s * xn, yn, zn0 - 0.05, M.chrome, 'z', 14);
    for (const z of [zn0 + 1.25, zn1 - 1.05]) b.cyl(rn + 0.006, rn + 0.006, 0.1, s * xn, yn, z, M.accent, 'z', 18);
    b.cyl(0.29, 0.23, 0.42, s * xn, yn, zn1 + 0.18, M.chrome, 'z', 18);
    b.disc(0.2, s * xn, yn, zn1 + 0.393, M.black, 'z+', 18);
    b.add(new THREE.TorusGeometry(0.295, 0.022, 6, 18).translate(s * xn, yn, zn1 + 0.01), M.tail);
    b.box(0.36, 0.14, 2.7, s * 0.52, 0.76, 1.4, M.paint);                                             // unión con el fuselaje
    // carenados de las ruedas, con faro delante y piloto detrás
    for (const [x, z] of [[xf, zf], [xn, zr]]) {
      b.add(loft(sect([[z - 0.72, 0.04, 0.37, 0.45], [z - 0.28, 0.135, 0.3, 0.55], [z + 0.3, 0.135, 0.3, 0.55], [z + 0.9, 0.04, 0.38, 0.46]]), 10, 0.6, 0.9)[0].translate(s * x, 0, 0), M.paint);
      b.box(0.06, 0.04, 0.03, s * x, 0.42, z + 0.9, M.tail);
    }
    b.box(0.2, 0.06, 0.5, s * 0.3, 0.45, zf, M.paint);
    b.box(0.07, 0.04, 0.04, s * xf, 0.41, zf - 0.71, M.head);
    b.box(0.03, 0.04, 0.48, s * 0.75, 1.28, 4.15, M.accent);
  }
  // deriva con punta de color, plano de cola, piloto y bote del paracaídas
  b.plate([[2.5, 0.9], [3.95, 1.8], [4.5, 1.8], [4.6, 0.7], [3.9, 0.76]], 0.05, 0, M.paint);
  b.plate([[3.79, 1.7], [3.95, 1.8], [4.5, 1.8], [4.51, 1.7]], 0.058, 0, M.accent);
  b.box(1.5, 0.03, 0.46, 0, 1.28, 4.15, M.paint);
  b.box(0.065, 0.26, 0.03, 0, 1.15, 4.565, M.tail);
  b.cyl(0.07, 0.07, 0.3, 0, 0.6, hl - 0.1, M.chrome, 'z', 12);
  b.disc(0.058, 0, 0.6, hl + 0.051, M.black, 'z+', 12);
  return { geo: b.build(), kind: 'car', wheels: [[-xf, r, zf], [xf, r, zf], [-xn, r, zr], [xn, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', wheelGeo: solidWheel(r, ww), rearScale: 1.3,
    dims: { L, W: 2 * (xn + rn), H: 1.8 }, exhaust: [[-xn, yn, zn1 + 0.44], [xn, yn, zn1 + 0.44]], flame: 2.2, hover: 0, glow: [],
    // ojos dentro de la burbuja (el vidrio no se ve desde dentro), con la aguja del morro por delante
    pov: { eye: [0, 1.07, -1.3], type: 'own', wheel: null, wheelR: 0, pitch: 0.05 } };
}

// ───────── Furgoneta de los 80: morro corto, caja alta, defensa tubular, alerón de techo, franja doble y llantas de color ─────────
function buildVan(sh) {
  const L = sh.L || 5.2, W = sh.W || 2.02, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.38, ww = 0.28, z0 = -hl, cw = hw * 0.96, e = 0.24, tw = 0.92, yR = 2.0;                // yR: techo
  const zA = z0 + 0.94, zR = hl - 1.12, zW = z0 + 0.86, zT = z0 + 1.46, zD = z0 + 2.52;              // ejes, base y alto del parabrisas y final de la puerta
  const body = sect([[z0, 0.9, 0.56, 1.0], [z0 + 0.06, 0.985, 0.46, 1.1], [zW, 1, 0.42, 1.22], [zT, 1, 0.42, yR - 0.04], [zT + 0.3, 1, 0.42, yR], [hl - 0.07, 1, 0.42, yR], [hl, 0.98, 0.5, yR - 0.04]], 1, cw);
  b.add(loft(body, 24, e, tw)[0], M.paint);
  const X = flank(body, e, tw), Y = surface(body, e, tw), wsZ = (y) => zW + (y - 1.22) / (yR - 1.26) * (zT - zW);
  b.patch((u, v) => { const x = lerp(-0.86, 0.86, u) * cw * tw, z = lerp(zW + 0.07, zT - 0.05, v); return [x, Y(z, x) + 0.005, z - 0.008]; }, 10, 4, M.glass, [0, 0.6, -1]);
  for (const s of [-1, 1]) b.limb([s * 0.62, 1.3, wsZ(1.3) - 0.02], [s * 0.2, 1.6, wsZ(1.6) - 0.02], 0.009, 0.009, M.black, 4);
  // frontal: calandra, faros rectangulares, paragolpes y matrícula
  b.box(0.96, 0.24, 0.03, 0, 0.84, z0 - 0.004, M.black);
  for (let k = 0; k < 3; k++) b.box(0.9, 0.022, 0.03, 0, 0.77 + k * 0.07, z0 - 0.014, M.chrome);
  b.box(W * 0.95, 0.2, 0.16, 0, 0.5, z0 + 0.03, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.5, z0 - 0.052), M.plate);
  for (const s of [-1, 1]) {
    b.box(0.32, 0.2, 0.04, s * 0.68, 0.84, z0 - 0.002, M.chrome);
    b.box(0.26, 0.15, 0.03, s * 0.68, 0.84, z0 - 0.016, M.head);
    b.box(0.14, 0.05, 0.03, s * 0.72, 0.64, z0 - 0.012, M.head);
  }
  // defensa tubular con dos faros supletorios
  const nz = z0 - 0.17;
  b.tube([[-0.46, 0.4, nz + 0.06], [-0.46, 1.06, nz], [0.46, 1.06, nz], [0.46, 0.4, nz + 0.06]], 0.03, M.chrome, 8);
  b.limb([-0.46, 0.74, nz + 0.03], [0.46, 0.74, nz + 0.03], 0.024, 0.024, M.chrome, 8);
  for (const s of [-1, 1]) {
    b.limb([s * 0.46, 0.5, nz + 0.05], [s * 0.46, 0.5, z0 + 0.02], 0.022, 0.022, M.black, 6);
    b.cyl(0.085, 0.07, 0.08, s * 0.24, 1.175, nz + 0.01, M.black, 'z', 14);
    b.disc(0.074, s * 0.24, 1.175, nz - 0.031, M.head, 'z-', 14);
  }
  // costados: ventanilla en trapecio, ventana trasera, juntas, manilla, estribo, pasos de rueda, retrovisor y la franja doble
  for (const s of [-1, 1]) {
    b.patch((u, v) => { const y = lerp(1.32, 1.86, v), z = lerp(wsZ(y) + 0.13, zD - 0.14, u); return [s * (X(z, y) + 0.008), y, z]; }, 5, 4, M.glass, [s, 0, 0]);
    panel(b, s, X, zD + 0.52, zD + 1.4, 1.34, 1.84, M.black, 0.006, 3);
    panel(b, s, X, zD + 0.56, zD + 1.36, 1.38, 1.8, M.glass, 0.009, 3);
    panel(b, s, X, z0 + 1.012, z0 + 1.028, 0.86, 1.3, M.black, 0.011, 3);
    panel(b, s, X, zD - 0.008, zD + 0.008, 0.5, 1.92, M.black, 0.011, 6);
    panel(b, s, X, zD - 0.32, zD - 0.18, 1.2, 1.24, M.chrome, 0.02);
    if (s > 0) panel(b, s, X, zD + 0.1, hl - 0.4, 1.26, 1.275, M.black, 0.012);                       // guía de la puerta corredera
    for (const [y0, y1] of [[0.9, 1.04], [0.82, 0.85]]) b.patch((u, v) => { const z = lerp(z0 + 0.08, hl - 0.07, u), y = lerp(y0, y1, v); return [s * (X(z, y) + 0.007), y, z]; }, 16, 1, M.accent, [s, 0, 0]);
    b.box(0.12, 0.05, zR - zA - 2 * r - 0.3, s * (cw - 0.01), 0.42, (zA + zR) / 2, M.black);
    for (const z of [zA, zR]) arch(b, s, X(z, 0.6), z, r, 0.07, 0.36);
    b.limb([s * (cw - 0.02), 1.4, zW + 0.5], [s * (cw + 0.2), 1.44, zW + 0.44], 0.014, 0.014, M.black, 5);
    b.box(0.16, 0.26, 0.07, s * (cw + 0.24), 1.48, zW + 0.44, M.black);
    b.add(new THREE.PlaneGeometry(0.13, 0.22).translate(s * (cw + 0.24), 1.48, zW + 0.477), M.chrome);
    // alerón de techo: soportes
    b.plate([[hl - 0.5, yR - 0.02], [hl - 0.36, yR + 0.16], [hl + 0.02, yR + 0.21], [hl - 0.04, yR - 0.02]], 0.035, s * (hw - 0.16), M.paint);
  }
  b.box(W * 0.9, 0.035, 0.44, 0, yR + 0.175, hl - 0.16, M.paint, -0.14);
  b.box(W * 0.9, 0.014, 0.03, 0, yR + 0.215, hl + 0.055, M.accent);
  b.limb([0.6, yR, zT + 0.5], [0.6, yR + 0.42, zT + 0.62], 0.007, 0.004, M.black, 4);                 // antena
  // zaga: dos puertas con ventanas, franja, pilotos verticales, paragolpes, matrícula y escapes
  const zt = hl + 0.005;
  b.box(0.02, 1.36, 0.012, 0, 1.24, zt, M.black);
  b.face(1, -cw + 0.2, cw - 0.2, 0.9, 1.04, zt - 0.001, M.accent);
  for (const s of [-1, 1]) {
    b.face(1, s * 0.1, s * 0.76, 1.38, 1.8, zt, M.glass);
    b.box(0.1, 0.42, 0.03, s * (cw - 0.1), 1.08, hl + 0.006, M.tail);
    b.box(0.04, 0.16, 0.03, s * 0.07, 1.2, hl + 0.02, M.chrome);
  }
  b.box(W * 0.94, 0.16, 0.14, 0, 0.5, hl + 0.02, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.72, hl + 0.008), M.plate);
  const ex = [-0.68, -0.52];
  for (const x of ex) { b.cyl(0.045, 0.045, 0.3, x, 0.36, hl - 0.02, M.chrome, 'z', 10); b.disc(0.036, x, 0.36, hl + 0.131, M.black, 'z+', 10); }
  // bajos y ejes
  b.box(W * 0.8, 0.2, L - 0.8, 0, 0.5, 0.1, M.black);
  for (const z of [zA, zR]) b.cyl(0.05, 0.05, W - 0.3, 0, r, z, M.black, 'x', 8);
  const xw = cw - ww / 2 + 0.01;
  return { geo: b.build(), kind: 'car', wheels: [[-xw, r, zA], [xw, r, zA], [-xw, r, zR], [xw, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', wheelGeo: dishWheel(r, ww, M.accent), rearScale: 1,
    dims: { L: L + 0.2, W, H: yR + 0.24 }, exhaust: ex.map((x) => [x, 0.36, hl + 0.16]), flame: 1.1, hover: 0, glow: [],
    pov: { eye: [-0.5, 1.68, zT + 0.46], type: 'wheel', wheel: [-0.5, 1.36, zT + 0.1], wheelR: 0.2, pitch: 0.05 } };
}

// ───────── Ambulancia familiar de finales de los 50: capó largo, techo alto corrido, aletas afiladas, cromados, balizas y baca con aparatos ─────────
function buildWagon(sh) {
  const L = sh.L || 6.4, W = sh.W || 2.04, hl = L / 2, hw = W / 2, b = new Builder(), beacons = [];
  const r = 0.37, ww = 0.24, cl = 0.22, belt = 1.03, yR = 1.6, e = 0.34, tw = 0.95, ce = 0.42, ct = 0.86;
  const zA = -hl + 1.12, zB = hl - 1.7, zF = -1.3, zT = -0.72, zE = hl - 0.45;                       // ejes, base y alto del parabrisas y final del techo
  const body = sect([[-hl, 0.88, 0.46, 0.88], [-hl + 0.07, 0.97, 0.36, 0.96], [-hl + 0.45, 1, 0.26, 1.0], [zF, 1, cl, belt], [0.4, 1, cl, belt], [hl - 1.3, 1, cl, belt - 0.02],
    [hl - 0.45, 0.985, 0.26, 0.97], [hl - 0.07, 0.95, 0.36, 0.9], [hl, 0.9, 0.46, 0.84]], 1, hw);
  b.add(loft(body, 26, e, tw)[0], M.paint);
  const bY = surface(body, e, tw), bX = flank(body, e, tw);
  // habitáculo: parabrisas envolvente, ventanillas corridas con montantes y luneta
  // (las secciones bajan por dentro del casco hasta yc para que su parte más ancha caiga en la cintura y el cristal arranque de ella)
  const yc = 2 * belt - yR, cab = sect([[zF - 0.02, 0.93, yc, belt + 0.02], [zT, 0.9, yc, yR - 0.05], [zT + 0.5, 0.9, yc, yR], [zE - 0.55, 0.9, yc, yR],
    [zE - 0.12, 0.9, yc, yR - 0.07], [zE + 0.1, 0.88, yc, belt + 0.04]], 1, hw);
  const NR = 28, off = (j) => Math.abs(((j + 0.5) / NR) * Math.PI * 2 - Math.PI);
  const cg = loft(cab, NR, ce, ct, (k, j) => (k < 0 || k > 4 ? 0 : k === 0 ? (off(j) < 1.2 ? 1 : 0) : k === 4 ? (off(j) < 1.05 ? 1 : 0) : off(j) >= 0.9 && off(j) < 1.5 ? 1 : 0));
  b.add(cg[0], M.roof); b.add(cg[1], M.glass);
  const cY = surface(cab, ce, ct), cX = flank(cab, ce, ct), seams = [zT + 0.1, zT + 1.08, zT + 2.1];
  b.ribbon(-0.012, 0.012, -hl + 0.12, zF - 0.1, bY, M.chrome, 0.006, 1);
  for (const s of [-1, 1]) b.limb([s * 0.6, belt + 0.08, zF + 0.05], [s * 0.2, belt + 0.3, zF + 0.3], 0.009, 0.009, M.chrome, 4);
  // frontal: paragolpes con ojivas, calandra de tacos, faros dobles y pilotos de posición
  b.box(W * 0.97, 0.14, 0.18, 0, 0.42, -hl - 0.01, M.chrome);
  b.box(1.02, 0.2, 0.04, 0, 0.62, -hl, M.black);
  for (let i = -4; i <= 4; i++) for (const y of [0.58, 0.66]) b.box(0.05, 0.035, 0.03, i * 0.11, y, -hl - 0.022, M.chrome);
  b.box(1.5, 0.03, 0.05, 0, 0.735, -hl - 0.012, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.42, -hl - 0.102), M.plate);
  for (const s of [-1, 1]) {
    for (const x of [0.6, 0.79]) {
      b.cyl(0.086, 0.086, 0.1, s * x, 0.8, -hl + 0.02, M.chrome, 'z', 14);
      b.disc(0.068, s * x, 0.8, -hl - 0.031, M.head, 'z-', 14);
    }
    b.cyl(0.02, 0.085, 0.2, s * 0.4, 0.45, -hl - 0.17, M.chrome, 'z', 12);
    b.box(0.16, 0.05, 0.03, s * 0.74, 0.6, -hl - 0.012, M.head);
  }
  // costados: molduras, filete de color, juntas, manillas, pasos de rueda, retrovisores, montantes y aletas con sus pilotos de ojiva
  for (const s of [-1, 1]) {
    band(b, body, bX, s, zF, hl - 0.5, 0.95, 0.985, M.chrome, 0.008, 12);
    band(b, body, bX, s, -hl + 0.5, hl - 0.2, 0.6, 0.63, M.chrome, 0.012, 22);
    band(b, body, bX, s, zT + 1.08, hl - 0.2, 0.5, 0.595, M.accent, 0.008, 14);
    band(b, body, bX, s, zA + r + 0.12, zB - r - 0.1, 0.035, 0.1, M.chrome, 0.008, 8);
    for (const z of seams) panel(b, s, bX, z - 0.007, z + 0.007, 0.34, belt - 0.05, M.black, 0.01, 6);
    for (const z of seams.slice(1)) panel(b, s, bX, z - 0.2, z - 0.07, 0.87, 0.895, M.chrome, 0.02);
    arch(b, s, bX(zA, 0.5), zA, r, 0.06, 0.34); arch(b, s, bX(zB, 0.5), zB, r, 0.035, 0.34);
    b.limb([s * (hw - 0.03), belt + 0.02, zT + 0.34], [s * (hw + 0.13), belt + 0.1, zT + 0.3], 0.01, 0.01, M.chrome, 5);
    b.cyl(0.062, 0.062, 0.03, s * (hw + 0.15), belt + 0.13, zT + 0.3, M.chrome, 'z', 12);
    for (const z of [zT + 0.06, zT + 1.08, zT + 2.1, zE - 0.62]) b.side(s, z - 0.035, z + 0.035, belt + 0.01, yR - 0.09, cX, M.roof, 0.006);
    const xa = s * (hw - 0.085);
    b.plate([[0.9, belt - 0.02], [hl + 0.07, 1.42], [hl + 0.04, 1.32], [hl - 0.1, 0.9], [0.9, 0.9]], 0.11, xa, M.accent);
    b.limb([xa, belt - 0.012, 0.9], [xa, 1.428, hl + 0.07], 0.014, 0.014, M.chrome, 5);
    for (const [y, z] of [[1.2, hl + 0.0], [1.06, hl - 0.045]]) {
      b.cyl(0.064, 0.064, 0.06, xa, y, z - 0.02, M.chrome, 'z', 10);
      b.cyl(0.05, 0.008, 0.17, xa, y, z + 0.09, M.tail, 'z', 10);
    }
    b.box(0.16, 0.2, 0.2, s * (hw - 0.1), 0.45, hl - 0.07, M.chrome);
    b.box(0.1, 0.05, 0.03, s * 0.52, 0.7, hl + 0.004, M.head);
  }
  // zaga: paragolpes, matrícula, tirador del portón y escapes
  b.box(W * 0.94, 0.13, 0.16, 0, 0.42, hl, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.62, hl + 0.006), M.plate);
  b.box(0.2, 0.03, 0.04, 0, 0.8, hl + 0.004, M.chrome);
  for (const s of [-1, 1]) { b.cyl(0.04, 0.04, 0.3, s * 0.62, 0.3, hl - 0.06, M.chrome, 'z', 10); b.disc(0.032, s * 0.62, 0.3, hl + 0.091, M.black, 'z+', 10); }
  b.box(W * 0.7, 0.16, L - 1.2, 0, 0.34, 0, M.black);
  for (const z of [zA, zB]) b.cyl(0.05, 0.05, W - 0.3, 0, r, z, M.black, 'x', 8);
  // techo: sirena de torpedo entre dos balizas azules, barra azul trasera y baca
  const z1 = zT + 0.62, yr = cY(z1, 0), za = zT + 1.1, zb = zE - 0.75, xr = 0.6, yk = yr + 0.15;
  b.box(0.1, 0.06, 0.14, 0, yr + 0.02, z1, M.chrome);
  b.cyl(0.02, 0.085, 0.16, 0, yr + 0.13, z1 - 0.1, M.chrome, 'z', 12);
  b.cyl(0.085, 0.07, 0.16, 0, yr + 0.13, z1 + 0.06, M.chrome, 'z', 12);
  for (const s of [-1, 1]) {
    const yb = cY(z1, 0.52);
    b.cyl(0.085, 0.075, 0.04, s * 0.52, yb + 0.015, z1, M.chrome, 'y', 14);
    beacons.push([s * 0.52, yb + 0.1, z1, BLUE, s < 0 ? 0 : 1, 0.9, [0.12, 0.13, 0.12]]);
    b.cyl(0.07, 0.03, 0.03, s * 0.52, yb + 0.18, z1, M.chrome, 'y', 12);
    beacons.push([s * 0.17, yr + 0.07, zE - 0.5, BLUE, s < 0 ? 1 : 0, 0.7, [0.3, 0.08, 0.1]]);
    // baca: largueros con sus pies
    b.limb([s * xr, yk, za], [s * xr, yk, zb], 0.016, 0.016, M.chrome, 6);
    for (let k = 0; k < 4; k++) { const z = lerp(za, zb, k / 3); b.limb([s * xr, cY(z, xr) - 0.01, z], [s * xr, yk, z], 0.012, 0.012, M.chrome, 5); }
  }
  b.box(0.7, 0.03, 0.12, 0, yr + 0.015, zE - 0.5, M.black);
  for (let k = 0; k < 4; k++) { const z = lerp(za, zb, k / 3); b.limb([-xr, yk, z], [xr, yk, z], 0.012, 0.012, M.chrome, 5); }
  // aparatos: dos depósitos, escalera, maleta con antena de aro y antena de varilla
  for (const x of [0.2, 0.42]) {
    b.cyl(0.095, 0.095, 0.86, x, yk + 0.11, za + 0.55, M.accent, 'z', 12);
    for (const d of [-1, 1]) b.cyl(d < 0 ? 0.05 : 0.098, d < 0 ? 0.098 : 0.05, 0.06, x, yk + 0.11, za + 0.55 + d * 0.46, M.chrome, 'z', 12);
  }
  for (const x of [-0.5, -0.2]) b.box(0.03, 0.04, zb - za - 0.1, x, yk + 0.035, (za + zb) / 2, M.chrome);
  for (let k = 0; k < 6; k++) b.box(0.3, 0.024, 0.03, -0.35, yk + 0.035, lerp(za + 0.14, zb - 0.14, k / 5), M.chrome);
  b.box(0.36, 0.17, 0.4, 0.32, yk + 0.1, zb - 0.24, M.black);
  b.limb([0.32, yk + 0.18, zb - 0.24], [0.32, yk + 0.26, zb - 0.24], 0.012, 0.012, M.chrome, 5);
  b.add(new THREE.TorusGeometry(0.1, 0.012, 5, 14).rotateY(Math.PI / 2).translate(0.32, yk + 0.36, zb - 0.24), M.chrome);
  b.limb([-0.64, cY(zE - 0.4, 0.64), zE - 0.4], [-0.64, yR + 0.5, zE - 0.16], 0.008, 0.004, M.black, 4);
  const xw = hw - ww / 2 - 0.02;
  return { geo: b.build(), kind: 'car', wheels: [[-xw, r, zA], [xw, r, zA], [-xw, r, zB], [xw, r, zB]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', wheelGeo: whitewallWheel(r, ww), rearScale: 1,
    dims: { L: L + 0.18, W, H: yR + 0.5 }, exhaust: [[-0.62, 0.3, hl + 0.12], [0.62, 0.3, hl + 0.12]], flame: 1, hover: 0, glow: [], beacons,
    pov: { eye: [-0.42, 1.4, zT + 0.44], type: 'wheel', wheel: [-0.42, 1.1, zT + 0.04], wheelR: 0.21, pitch: 0.03 } };
}

// Astronauta sentado: traje y mochila del color del techo, guantes y botas oscuros y visera dorada (el acento). Devuelve los ojos.
function astronaut(b, x, [py, pz], [sy, sz], [hy, hz], hands, feet) {
  b.limb([x, py - 0.03, pz], [x, sy + 0.04, sz], 0.19, 0.2, M.roof, 10);
  b.obox(0.42, 0.56, 0.2, x, lerp(py, sy, 0.66), lerp(pz, sz, 0.66) + 0.26, M.roof, Math.atan2(sz - pz, sy - py));
  b.sph(0.175, x, hy, hz, M.roof);
  b.add(new THREE.SphereGeometry(0.179, 14, 8, Math.PI * 1.5 - 1.05, 2.1, 0.75, 1.25).translate(x, hy, hz), M.accent);
  for (const s of [-1, 1]) {
    const sh0 = [x + s * 0.25, sy - 0.04, sz], hand = hands(s), el = joint(sh0, hand, 0.33, 0.32, [s * 0.8, -0.6, 0.2]);
    ball(b, 0.1, sh0, M.roof); ball(b, 0.078, el, M.roof); ball(b, 0.066, hand, M.black);
    b.limb(sh0, el, 0.085, 0.075, M.roof, 8); b.limb(el, hand, 0.075, 0.064, M.roof, 8);
    const hipJ = [x + s * 0.12, py, pz - 0.03], foot = feet(s), knee = joint(hipJ, foot, 0.46, 0.46, [s * 0.2, 1, -0.4]);
    ball(b, 0.098, knee, M.roof);
    b.limb(hipJ, knee, 0.11, 0.095, M.roof, 8); b.limb(knee, foot, 0.09, 0.08, M.roof, 8);
    b.box(0.12, 0.1, 0.28, foot[0], foot[1] - 0.04, foot[2] - 0.05, M.black);
  }
  return [x, hy + 0.02, hz - 0.1];
}

// ───────── Vehículo lunar: bastidor abierto de tubos, ruedas de malla con guardabarros, dos sillas, antena de sombrilla, cámara y cajas doradas ─────────
function buildRover(sh) {
  const b = new Builder(), r = 0.41, ww = 0.24, zf = -1.12, zr = 1.12, wx = 0.87, yc = 0.52, xr = 0.4, wheels = [];      // yc: altura del bastidor · xr: largueros
  // bastidor: largueros, travesaños y piso
  for (const s of [-1, 1]) b.tube([[s * xr * 0.7, yc, -1.56], [s * xr, yc, -1.1], [s * xr, yc, 1.1], [s * xr * 0.7, yc, 1.5]], 0.03, M.chrome, 6);
  for (const z of [-1.56, -1.1, -0.45, 0.45, 1.1, 1.5]) { const x = Math.abs(z) > 1.2 ? xr * 0.7 : xr; b.limb([-x, yc, z], [x, yc, z], 0.026, 0.026, M.chrome, 6); }
  b.box(xr * 2 - 0.04, 0.02, 1.5, 0, yc + 0.035, -0.1, M.paint);
  // suspensión, motores de buje y guardabarros
  for (const z of [zf, zr]) for (const s of [-1, 1]) {
    wheels.push([s * wx, r, z]);
    for (const d of [-0.17, 0.17]) {
      b.limb([s * xr, yc, z + d], [s * (wx - 0.17), r + 0.09, z], 0.015, 0.015, M.chrome, 5);
      b.limb([s * xr * 0.6, yc - 0.17, z + d], [s * (wx - 0.17), r - 0.09, z], 0.015, 0.015, M.chrome, 5);
    }
    b.limb([s * xr, yc, z], [s * xr * 0.6, yc - 0.17, z], 0.02, 0.02, M.chrome, 5);
    b.cyl(0.1, 0.1, 0.14, s * (wx - 0.19), r, z, M.black, 'x', 10);
    const a0 = z < 0 ? -1.15 : -0.75;
    shifted(b, s * wx, (f) => f.fender(0, r, r + 0.05, ww + 0.1, a0, a0 + 1.9, M.paint, 0.03), z);
    b.limb([s * xr, yc, z + (z < 0 ? 0.3 : -0.3)], [s * (wx - 0.15), 2 * r + 0.04, z + (z < 0 ? 0.1 : -0.1)], 0.012, 0.012, M.chrome, 5);
  }
  // sillas de tubo y cinchas, consola con mando en T y reposapiés
  for (const x of [-0.3, 0.3]) {
    b.box(0.44, 0.03, 0.42, x, yc + 0.25, 0.2, M.roof);
    b.box(0.44, 0.5, 0.03, x, yc + 0.52, 0.46, M.roof, -0.16);
    for (const d of [-0.23, 0.23]) b.tube([[x + d, yc + 0.02, 0.02], [x + d, yc + 0.25, -0.02], [x + d, yc + 0.25, 0.42], [x + d, yc + 0.8, 0.51]], 0.014, M.chrome, 5);
    b.box(0.34, 0.02, 0.22, x, yc + 0.11, -0.58, M.chrome, 0.5);
  }
  b.box(0.12, 0.25, 0.42, 0, yc + 0.165, 0.12, M.black);
  b.limb([0, yc + 0.28, 0.0], [0, yc + 0.5, -0.06], 0.014, 0.014, M.chrome, 5);
  b.limb([-0.075, yc + 0.5, -0.06], [0.075, yc + 0.5, -0.06], 0.02, 0.02, M.tire, 6);
  b.limb([0, yc, -0.52], [0, yc + 0.46, -0.44], 0.028, 0.028, M.chrome, 6);
  b.box(0.34, 0.2, 0.07, 0, yc + 0.54, -0.42, M.black, -0.5);
  b.box(0.28, 0.14, 0.012, 0, yc + 0.558, -0.39, M.chrome, -0.5);
  // delante: cajas de baterías con lámina dorada y radiadores de espejo, faros, cámara y antena de sombrilla
  b.box(0.74, 0.3, 0.42, 0, yc + 0.19, -1.3, M.accent);
  for (const s of [-1, 1]) {
    b.box(0.3, 0.012, 0.3, s * 0.19, yc + 0.347, -1.3, M.chrome);
    b.box(0.1, 0.06, 0.03, s * 0.26, yc + 0.2, -1.516, M.head);
    b.box(0.09, 0.06, 0.03, s * 0.36, yc + 0.22, 1.486, M.tail);
  }
  b.limb([0.2, yc + 0.3, -1.46], [0.2, 1.02, -1.5], 0.014, 0.014, M.chrome, 5);
  b.box(0.15, 0.13, 0.3, 0.2, 1.09, -1.52, M.accent);
  b.cyl(0.04, 0.046, 0.1, 0.2, 1.09, -1.72, M.black, 'z', 10);
  b.disc(0.035, 0.2, 1.09, -1.771, M.glass, 'z-', 10);
  const C = [0.64, 1.62, -1.3], d = [0.26, 0.9, 0.35].map((v) => v / Math.hypot(0.26, 0.9, 0.35)), ul = Math.hypot(d[1], d[0]);
  const u = [d[1] / ul, -d[0] / ul, 0], w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const dish = (o) => (p, q) => { const a = p * Math.PI * 2, R = lerp(0.03, 0.5, q), k = 0.55 * R * R + o; return C.map((c, i) => c + d[i] * k + (u[i] * Math.cos(a) + w[i] * Math.sin(a)) * R); };
  b.patch(dish(0), 16, 3, M.accent, d); b.patch(dish(-0.008), 16, 3, M.chrome, d.map((v) => -v));
  b.limb([0.64, yc, -1.3], C, 0.016, 0.016, M.chrome, 6);
  b.limb(C, C.map((c, i) => c + d[i] * 0.32), 0.01, 0.01, M.chrome, 5);
  ball(b, 0.035, C.map((c, i) => c + d[i] * 0.32), M.chrome);
  // detrás: palé con cajas doradas, pórtico de herramientas, bolsas y antena de varilla
  b.box(0.84, 0.34, 0.36, 0, yc + 0.2, 1.3, M.accent);
  b.tube([[-0.4, yc + 0.37, 1.44], [-0.4, 1.34, 1.44], [0.4, 1.34, 1.44], [0.4, yc + 0.37, 1.44]], 0.016, M.chrome, 5);
  b.box(0.3, 0.34, 0.14, -0.2, 1.1, 1.42, M.roof);
  b.box(0.26, 0.26, 0.12, 0.2, 1.14, 1.42, M.roof);
  b.limb([0.34, yc + 0.4, 1.52], [0.37, 1.5, 1.5], 0.01, 0.01, M.chrome, 5);
  b.box(0.1, 0.12, 0.02, 0.37, 1.55, 1.5, M.chrome);
  b.limb([-0.52, yc, 0.66], [-0.52, 1.46, 0.66], 0.011, 0.011, M.chrome, 5);
  b.cyl(0.035, 0.035, 0.16, -0.52, 1.54, 0.66, M.chrome, 'y', 8);
  // astronauta en la silla izquierda: la mano derecha en el mando y la izquierda en la rodilla
  const eye = astronaut(b, -0.3, [yc + 0.36, 0.3], [yc + 0.84, 0.4], [yc + 1.08, 0.38],
    (s) => (s > 0 ? [-0.05, yc + 0.53, -0.05] : [-0.5, yc + 0.46, -0.06]), (s) => [-0.3 + s * 0.11, yc + 0.17, -0.56]);
  return { geo: b.build(), kind: 'car', wheels, frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', wheelGeo: meshWheel(r, ww), rearScale: 1,
    dims: { L: 3.34, W: 2 * wx + ww + 0.1, H: 2.0 }, exhaust: [[-0.3, yc - 0.02, 1.56], [0.3, yc - 0.02, 1.56]], flame: 0.7, hover: 0, glow: [],
    pov: { eye, type: 'bars', wheel: null, wheelR: 0, pitch: 0.1 } };
}

// ───────── Moto de neón: quilla baja y larga, ruedas grandes bajo carenados, piloto tumbado y líneas luminosas (el acento) ─────────
function buildNeon(sh) {
  const b = new Builder(), r = 0.4, ww = 0.15, zf = -1.03, zr = 1.0, R = r + 0.045;
  // quilla entre las ruedas, con dos líneas de luz por costado y otra bajo el vientre
  const hull = sect([[-0.6, 0.08, 0.34, 0.86], [-0.3, 0.17, 0.2, 0.84], [0.1, 0.19, 0.17, 0.74], [0.42, 0.16, 0.2, 0.66], [0.6, 0.09, 0.36, 0.62]]);
  b.add(loft(hull, 16, 0.6, 0.8)[0], M.paint);
  const hX = flank(hull, 0.6, 0.8);
  for (const s of [-1, 1]) { band(b, hull, hX, s, -0.57, 0.57, 0.46, 0.53, M.accent, 0.006, 10); band(b, hull, hX, s, -0.5, 0.5, 0.13, 0.17, M.accent, 0.006, 10); }
  b.box(0.05, 0.012, 0.36, 0, 0.166, 0.1, M.accent);
  // morro sobre la rueda delantera, pantalla baja y faro
  const cowl = sect([[-1.38, 0.07, 0.72, 0.78], [-1.05, 0.12, 0.82, 0.93], [-0.75, 0.14, 0.74, 0.94], [-0.5, 0.12, 0.6, 0.88]]);
  b.add(loft(cowl, 14, 0.6, 0.8)[0], M.paint);
  b.ribbon(-0.012, 0.012, -1.34, -1.1, surface(cowl, 0.6, 0.8), M.accent, 0.006, 1);
  b.add(loft(sect([[-1.12, 0.07, 0.88, 0.92], [-0.92, 0.11, 0.9, 0.99], [-0.8, 0.1, 0.9, 1.0]]), 12, 0.6, 0.7)[0], M.glass);
  b.box(0.12, 0.025, 0.03, 0, 0.752, -1.385, M.head);
  // colín sobre la rueda trasera, piloto y matrícula
  b.add(loft(sect([[0.5, 0.13, 0.56, 0.7], [0.8, 0.13, 0.76, 0.86], [1.1, 0.11, 0.83, 0.92], [1.46, 0.04, 0.74, 0.8]]), 12, 0.6, 0.8)[0], M.paint);
  b.box(0.1, 0.03, 0.03, 0, 0.775, 1.468, M.tail);
  b.limb([0, 0.74, 1.44], [0, 0.6, 1.52], 0.014, 0.014, M.black, 4);
  b.box(0.2, 0.13, 0.012, 0, 0.56, 1.524, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.56, 1.531), M.plate);
  // carenados de las ruedas con el borde luminoso, brazos, semimanillares y estriberas
  for (const [zc, a0, a1] of [[zf, -1.9, 1.25], [zr, -1.25, 1.95]]) {
    b.fender(zc, r, R, 0.22, a0, a1, M.paint, 0.03);
    for (const s of [-1, 1]) b.patch((u, v) => { const a = lerp(a0, a1, u), q = lerp(R - 0.07, R - 0.028, v); return [s * 0.113, r + Math.cos(a) * q, zc + Math.sin(a) * q]; }, 16, 1, M.accent, [s, 0, 0]);
    b.patch((u, v) => { const a = lerp(a0 + 0.1, a1 - 0.1, u); return [lerp(-0.012, 0.012, v), r + Math.cos(a) * (R + 0.018), zc + Math.sin(a) * (R + 0.018)]; }, 16, 1, M.accent, [0, Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2)]);
  }
  for (const s of [-1, 1]) {
    b.limb([s * 0.105, r, zf], [s * 0.12, 0.5, -0.5], 0.03, 0.036, M.black, 6);
    b.limb([s * 0.125, r, zr], [s * 0.13, 0.42, 0.44], 0.032, 0.04, M.black, 6);
    b.limb([s * 0.1, 0.87, -0.66], [s * 0.3, 0.85, -0.58], 0.014, 0.014, M.black, 5);
    b.limb([s * 0.22, 0.857, -0.612], [s * 0.31, 0.849, -0.576], 0.02, 0.02, M.tire, 6);
    b.box(0.08, 0.025, 0.07, s * 0.17, 0.5, 0.88, M.black);
  }
  // piloto tumbado sobre la quilla (los ojos, dentro del casco)
  const eye = rider(b, { hip: [0.84, 0.5], sho: [0.98, -0.3], head: [1.05, -0.56],
    hands: (s) => [s * 0.27, 0.875, -0.57], elbow: (s) => [s * 0.5, -0.8, 0.3],
    feet: (s) => [s * 0.17, 0.56, 0.9], knee: (s) => [s * 0.5, -0.6, -1], boot: () => [0.5, 0] });
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', wheelGeo: neonWheel(r, ww), rearScale: 1.4,
    dims: { L: 2.95, W: 0.76, H: 1.2 }, exhaust: [[0, 0.7, 1.5]], flame: 1, hover: 0, glow: [[0, r, zf, 0.9], [0, r, zr, 0.9], [0, 0.12, 0, 1.5]],
    pov: { eye: [0, eye[1] + 0.03, eye[2] + 0.04], type: 'bars', wheel: null, wheelR: 0, pitch: 0.24 } };
}

const LEGENDS = { reactor: buildJet, comando: buildVan, espectro: buildWagon, selene: buildRover, neon: buildNeon };
// ═════════ Fin de las leyendas ═════════

// ═════════ Vehículos de trabajo: grúa, camión de la basura, hormigonera, quitanieves, furgón de helados y furgón blindado ═════════
// Arquetipos genéricos, sin rótulos ni emblemas de empresas u organismos. Los rotativos ámbar van en `beacons`.
// Las piezas que giran sobre su propio eje (la cuba de la hormigonera, el plato del esparcidor) no van en la malla fundida:
// se devuelven en `spin` = [{ geo, at: [x, y, z], rx, w }] y el juego las monta aparte, como las ruedas: geometría con el eje
// de giro en Z, colocada en `at`, inclinada `rx` (rad) sobre el eje X y girando a `w` rad/s.
const AMBER = 0xffa000;

// Rueda de camión ligera (unos 460 triángulos): neumático con surco central —ensanchada en el eje trasero pasa por gemela—,
// llanta hundida (lleva la textura de rimStyle) y buje
function workWheel(r, ww) {
  const b = new Builder(), h = ww / 2, ri = r * 0.56, xd = h - 0.03, g = 0.02;
  b.add(lathe([[ri, -xd], [r - 0.06, -h], [r, -h + 0.05], [r, -g - 0.014], [r - 0.035, -g], [r - 0.035, g], [r, g + 0.014], [r, h - 0.05], [r - 0.06, h], [ri, xd]], 20), M.tire);
  for (const s of [-1, 1]) {
    b.add(new THREE.CircleGeometry(ri + 0.004, 20).rotateY(s * Math.PI / 2).translate(s * (xd - 0.002), 0, 0), M.rim);
    b.cyl(r * 0.17, r * 0.17, 0.07, s * (xd + 0.03), 0, 0, M.chrome, 'x', 8);
  }
  return b.build();
}
// Franjas de aviso en diagonal sobre un costado plano (x = s · x): bandas de anchura d inclinadas 45° entre za y zb
function hazard(b, s, x, za, zb, y0, y1, d, mi) {
  const h = y1 - y0;
  for (let z = za; z + d + h <= zb + 1e-6; z += 2 * d) b.quad([s * x, y0, z], [s * x, y0, z + d], [s * x, y1, z + d + h], [s * x, y1, z + h], mi, [s, 0, 0]);
}
// Puente de rotativos ámbar: base, módulo central y una lente a cada lado, que destellan alternándose
function amberBar(b, beacons, y, z, w, k = 1.2) {
  const lw = w / 2 - 0.14;
  b.box(w, 0.035, 0.3, 0, y + 0.018, z, M.black);
  b.box(0.2, 0.1, 0.28, 0, y + 0.085, z, M.chrome);
  for (const s of [-1, 1]) beacons.push([s * (0.11 + lw / 2), y + 0.09, z, AMBER, s < 0 ? 0 : 1, k, [lw, 0.105, 0.26]]);
}
// Rotativo ámbar suelto sobre su base
function rotary(b, beacons, x, y, z, ph, k = 0.8) {
  b.cyl(0.085, 0.085, 0.03, x, y + 0.015, z, M.black, 'y', 10);
  beacons.push([x, y + 0.095, z, AMBER, ph, k, [0.13, 0.13, 0.13]]);
}

// Cabina avanzada de camión con su detalle: parabrisas, calandra, paragolpes, faros, puertas, estribos, pasos de rueda y
// retrovisores. o = { z0, zC (frente y final), cw (semianchura), y0 (bajos), yN (base del parabrisas), yR (techo),
// zF, r (eje y radio de la rueda delantera), band: [ya, yb] (franja de acento, opcional), bumper (material del paragolpes) }
// Devuelve { cX, cY (costado y techo), pov }.
function workCab(b, o) {
  const { z0, zC, cw, y0, yN, yR, zF, r } = o, e = 0.2, tw = 0.955, W = cw * 2, k = cw / 1.225, zW = z0 + 0.03 + (yR - yN) * 0.34;
  const cab = sect([[z0, 0.95, y0 + 0.16, yN - 0.12], [z0 + 0.03, 0.985, y0 + 0.04, yN], [zW, 1, y0, yR - 0.05], [zW + 0.2, 1, y0, yR], [zC - 0.08, 1, y0, yR], [zC, 0.97, y0 + 0.06, yR - 0.06]], 1, cw);
  b.add(loft(cab, 24, e, tw)[0], M.paint);
  const cX = flank(cab, e, tw), cY = surface(cab, e, tw), wsZ = (y) => z0 + 0.03 + (y - yN) * 0.34;
  // parabrisas (sigue la curvatura de la cabina), limpiaparabrisas y visera
  b.patch((u, v) => { const x = lerp(-0.86, 0.86, u) * cw * tw, z = lerp(z0 + 0.055, zW - 0.03, v); return [x, cY(z, x) + 0.004, z - 0.012]; }, 10, 3, M.glass, [0, 0.3, -1]);
  b.box(W * 0.92, 0.09, 0.03, 0, yN - 0.03, z0 + 0.012, M.black);
  for (const s of [-1, 1]) b.limb([s * 0.5 * cw, yN + 0.08, wsZ(yN + 0.08) - 0.022], [s * 0.16 * cw, yN + 0.38, wsZ(yN + 0.38) - 0.022], 0.009, 0.009, M.black, 4);
  b.box(W * 0.97, 0.03, 0.34, 0, yR - 0.02, zW - 0.27, M.black, -0.2);
  // frontal: calandra, paragolpes, faros y matrícula
  const yg = (y0 + 0.3 + yN - 0.14) / 2, hg = yN - 0.14 - (y0 + 0.3) - 0.1, n = Math.max(2, Math.round(hg / 0.11));
  b.box(1.7 * k, hg, 0.03, 0, yg, z0 - 0.004, M.black);
  for (let i = 0; i < n; i++) b.box(1.6 * k, 0.03, 0.03, 0, yg - hg / 2 + (i + 0.5) * hg / n, z0 - 0.016, M.chrome);
  b.box(W * 0.985, 0.32, 0.2, 0, y0 + 0.15, z0 + 0.03, o.bumper == null ? M.black : o.bumper);
  b.box(W * 0.9, 0.1, 0.12, 0, y0 - 0.05, z0 + 0.05, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, y0 + 0.15, z0 - 0.072), M.plate);
  for (const s of [-1, 1]) {
    b.box(0.36 * k, 0.13, 0.03, s * 0.9 * k, y0 + 0.19, z0 - 0.065, M.head);
    b.box(0.36 * k, 0.018, 0.035, s * 0.9 * k, y0 + 0.27, z0 - 0.066, M.chrome);
  }
  // costados: ventanilla, juntas de la puerta, manilla, franja, estribo, paso de rueda y retrovisores
  for (const s of [-1, 1]) {
    panel(b, s, cX, z0 + 0.42, zC - 0.3, yN + 0.08, yR - 0.22, M.glass, 0.008, 5);
    for (const z of [z0 + 0.36, zC - 0.14]) panel(b, s, cX, z - 0.008, z + 0.008, y0 + 0.38, yR - 0.14, M.black, 0.012, 8);
    panel(b, s, cX, zC - 0.34, zC - 0.22, yN - 0.08, yN - 0.04, M.chrome, 0.02);
    if (o.band) panel(b, s, cX, z0 + 0.06, zC - 0.03, o.band[0], o.band[1], M.accent, 0.007);
    b.box(0.1, 0.05, 0.4, s * (cw - 0.02), y0 + 0.06, zC - 0.36, M.black); b.box(0.1, 0.008, 0.38, s * (cw - 0.015), y0 + 0.089, zC - 0.36, M.chrome);
    arch(b, s, cX(zF, y0 + 0.34), zF, r, 0.1, 0.4);
    b.limb([s * (cw - 0.03), yR - 0.21, z0 + 0.36], [s * (cw + 0.27), yR - 0.29, z0 + 0.3], 0.014, 0.014, M.black, 5);
    b.limb([s * (cw - 0.03), yN + 0.01, z0 + 0.36], [s * (cw + 0.27), yN + 0.09, z0 + 0.3], 0.014, 0.014, M.black, 5);
    b.box(0.2, 0.52, 0.07, s * (cw + 0.3), (yN + yR) / 2 - 0.1, z0 + 0.3, M.black);
    b.add(new THREE.PlaneGeometry(0.17, 0.46).translate(s * (cw + 0.3), (yN + yR) / 2 - 0.1, z0 + 0.337), M.chrome);
  }
  b.box(W * 0.88, 0.4, 0.42, 0, yN - 0.13, z0 + 0.29, M.black);                                      // salpicadero (solo se ve desde dentro)
  return { cX, cY, pov: { eye: [-0.6 * k, yN + 0.46, z0 + 0.88], type: 'wheel', wheel: [-0.6 * k, yN + 0.12, z0 + 0.52], wheelR: 0.25, pitch: 0.05 } };
}
// Zaga de camión: travesaño con pilotos, matrícula y escape (a la izquierda). Devuelve el punto del escape.
function workTail(b, hw, hl, y, r) {
  b.box(hw * 2 - 0.1, 0.14, 0.1, 0, y, hl - 0.05, M.black);
  for (const s of [-1, 1]) {
    b.box(0.34, 0.12, 0.04, s * (hw - 0.32), y, hl + 0.004, M.tail);
    b.box(0.12, 0.03, 0.03, s * (hw - 0.62), y, hl + 0.004, M.tail);
    b.box(0.6, 0.36, 0.025, s * (hw - 0.34), y - 0.1, hl - 0.2, M.black);                            // faldilla
  }
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, y, hl + 0.002), M.plate);
  b.cyl(0.05, 0.05, 0.3, -0.56, r * 0.9, hl - 0.16, M.chrome, 'z', 10);
  b.disc(0.04, -0.56, r * 0.9, hl - 0.009, M.black, 'z+', 10);
  return [-0.56, r * 0.9, hl + 0.04];
}
// Bastidor, ejes y transmisión de un camión; axles = [z…] (el primero es el delantero)
function workFrame(b, za, zb, y, axles, r, w) {
  for (const s of [-1, 1]) b.box(0.09, 0.24, zb - za, s * 0.43, y, (za + zb) / 2, M.black);
  axles.forEach((z, i) => { b.cyl(i ? 0.075 : 0.05, i ? 0.075 : 0.05, w, 0, r, z, M.black, 'x', 8); if (i) b.add(new THREE.SphereGeometry(0.2, 10, 6).scale(1, 1, 1.15).translate(0, r, z), M.black); });
}

// ───────── Grúa de arrastre: camión ligero de cabina avanzada con plataforma, brazo telescópico con gancho y rotativos ámbar ─────────
function buildTow(sh) {
  const L = sh.L || 6.6, W = sh.W || 2.2, H = sh.H || 2.65, hl = L / 2, hw = W / 2, b = new Builder(), beacons = [];
  const r = 0.4, ww = 0.27, rs = 1.7, z0 = -hl, zC = z0 + 1.8, cw = hw * 0.96, y0 = 0.5, yN = 1.42, yR = 2.28, zF = z0 + 1.0, zR = hl - 1.75;
  const cab = workCab(b, { z0, zC, cw, y0, yN, yR, zF, r, band: [0.86, 1.02] });
  amberBar(b, beacons, yR, z0 + 1.0, 1.5);
  // plataforma: tablero, faldón con franjas de aviso y cajones de herramientas
  const zb = zC + 0.1, yd = 1.02, zm = (zb + hl) / 2;
  b.box(W, 0.16, hl - zb, 0, yd - 0.08, zm, M.paint);
  b.deck(-hw + 0.06, hw - 0.06, zb + 0.06, hl - 0.06, yd + 0.004, M.black);
  for (const s of [-1, 1]) {
    hazard(b, s, hw + 0.004, zb + 0.04, hl - 0.04, yd - 0.15, yd - 0.01, 0.14, M.accent);
    b.box(0.05, 0.05, hl - zb, s * (hw - 0.025), yd + 0.025, zm, M.chrome);                          // baranda baja
    for (const [za, zc] of [[zb + 0.12, zR - r - 0.2], [zR + r + 0.2, hl - 0.12]]) {
      b.box(0.5, 0.36, zc - za, s * (hw - 0.27), 0.7, (za + zc) / 2, M.paint);
      b.flat(s, za + 0.06, zc - 0.06, 0.56, 0.84, hw - 0.015, M.black); b.flat(s, za + 0.08, zc - 0.08, 0.58, 0.82, hw - 0.012, M.paint);
      b.box(0.03, 0.03, 0.16, s * (hw - 0.01), 0.78, (za + zc) / 2, M.chrome);
    }
    arch(b, s, hw, zR, r, 0.08, 0.5);
  }
  // cabecero tubular tras la cabina, con focos de trabajo
  for (const s of [-1, 1]) {
    b.tube([[s * 0.88, yd, zb + 0.1], [s * 0.88, yR + 0.12, zb + 0.1], [0, yR + 0.12, zb + 0.1]], 0.035, M.roof, 6);
    b.box(0.16, 0.1, 0.07, s * 0.55, yR + 0.04, zb + 0.16, M.black); b.box(0.13, 0.075, 0.02, s * 0.55, yR + 0.04, zb + 0.2, M.head);
  }
  for (const y of [1.5, 1.95]) b.limb([-0.88, y, zb + 0.1], [0.88, y, zb + 0.1], 0.025, 0.025, M.roof, 6);
  // torreta con cabrestante, brazo de dos tramos, cilindro hidráulico, cable y gancho
  const p0 = [0, 1.5, zb + 1.1], p1 = [0, 2.5, hl - 0.12], a = Math.atan2(p1[1] - p0[1], p1[2] - p0[2]), len = Math.hypot(p1[1] - p0[1], p1[2] - p0[2]);
  const at = (t, off = 0) => [0, lerp(p0[1], p1[1], t) + off * Math.cos(a), lerp(p0[2], p1[2], t) - off * Math.sin(a)];
  b.box(0.74, 0.52, 0.9, 0, yd + 0.26, zb + 0.95, M.roof);
  b.cyl(0.16, 0.16, 0.5, 0, yd + 0.6, zb + 0.62, M.black, 'x', 12);
  for (const s of [-1, 1]) b.cyl(0.21, 0.21, 0.03, s * 0.26, yd + 0.6, zb + 0.62, M.chrome, 'x', 12);
  for (const s of [-1, 1]) b.plate([[zb + 0.95, 1.66], [zb + 1.25, 1.66], [zb + 1.4, yd + 0.5], [zb + 0.8, yd + 0.5]], 0.05, s * 0.2, M.roof);
  const m0 = at(0.3), m1 = at(0.78);
  b.obox(0.27, 0.27, len * 0.62, m0[0], m0[1], m0[2], M.roof, -a);
  b.obox(0.19, 0.19, len * 0.46, m1[0], m1[1], m1[2], M.chrome, -a);
  b.obox(0.29, 0.29, 0.06, ...at(0.61), M.black, -a);
  b.limb([0, yd + 0.1, zb + 2.0], at(0.42, -0.14), 0.07, 0.07, M.black, 8);
  b.limb(at(0.42, -0.14), at(0.5, -0.14), 0.04, 0.04, M.chrome, 8);
  const tip = at(1, 0.02), yh = 1.62;
  b.cyl(0.11, 0.11, 0.1, 0, tip[1], tip[2], M.black, 'x', 12);
  b.limb([0, yd + 0.66, zb + 0.72], at(0.98, 0.16), 0.012, 0.012, M.black, 4);                       // cable del cabrestante a la polea
  b.limb([0, tip[1] - 0.1, tip[2] + 0.06], [0, yh + 0.12, tip[2] + 0.06], 0.012, 0.012, M.black, 4);
  b.box(0.1, 0.16, 0.12, 0, yh + 0.06, tip[2] + 0.06, M.accent);
  b.tube([[0, yh - 0.02, tip[2] + 0.06], [0, yh - 0.2, tip[2] + 0.06], [0, yh - 0.29, tip[2] + 0.12], [0, yh - 0.25, tip[2] + 0.22], [0, yh - 0.15, tip[2] + 0.22]], 0.022, M.chrome, 6);
  // zaga: panel con galones de aviso, pilotos, horquilla de arrastre plegada y bajos
  const zq = hl + 0.004;
  b.box(W, 0.4, 0.06, 0, yd - 0.28, hl - 0.03, M.paint);
  chevrons(b, zq, hw - 0.3, yd - 0.44, yd - 0.1, 0.11, M.accent);
  for (const s of [-1, 1]) b.box(0.2, 0.3, 0.04, s * (hw - 0.14), yd - 0.27, hl + 0.004, M.tail);
  b.box(0.14, 0.12, 0.9, 0, 0.44, hl - 0.5, M.black);
  b.box(1.5, 0.1, 0.1, 0, 0.44, hl - 0.06, M.black);
  for (const s of [-1, 1]) { b.box(0.1, 0.1, 0.3, s * 0.7, 0.44, hl - 0.2, M.black); b.box(0.12, 0.16, 0.04, s * 0.7, 0.47, hl - 0.012, M.accent); }
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, yd - 0.52, zq + 0.03).translate(0, 0, 0), M.plate);
  b.box(0.56, 0.14, 0.03, 0, yd - 0.52, hl + 0.016, M.black);
  workFrame(b, zC - 0.3, hl - 0.3, 0.74, [zF, zR], r, W - 0.4);
  b.cyl(0.045, 0.045, 0.3, -0.5, 0.36, hl - 0.2, M.chrome, 'z', 10);
  b.disc(0.036, -0.5, 0.36, hl - 0.049, M.black, 'z+', 10);
  const xF = cw + 0.03 - ww / 2, xR = hw - 0.03 - ww * rs / 2;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zF], [xF, r, zF], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelGeo: workWheel(r, ww), rearScale: rs,
    dims: { L, W, H }, exhaust: [[-0.5, 0.36, hl]], flame: 1.2, hover: 0, glow: [], beacons, pov: cab.pov };
}

// ───────── Camión de la basura: cabina avanzada, caja compactadora alta con nervios y tolva de carga trasera ─────────
function buildRefuse(sh) {
  const L = sh.L || 8.2, W = sh.W || 2.5, H = sh.H || 3.4, hl = L / 2, hw = W / 2, b = new Builder(), beacons = [];
  const r = 0.5, ww = 0.32, rs = 1.85, z0 = -hl, zC = z0 + 2.0, cw = hw * 0.98, y0 = 0.56, yN = 1.78, yR = 2.74, zF = z0 + 1.35, zR = hl - 2.75;
  const cab = workCab(b, { z0, zC, cw, y0, yN, yR, zF, r, band: [1.14, 1.34] });
  rotary(b, beacons, -0.55, yR, z0 + 1.0, 0, 0.9);
  // caja compactadora: cuerpo de color de techo, nervios verticales, larguero y franja de acento
  const zb = zC + 0.14, yb = 1.0, yB = 3.2, zt = hl - 0.25, zh = zt - 1.6, flat = () => hw;      // zh: unión con la tolva · zt: cara trasera
  b.add(loft(sect([[zb, 0.97, yb + 0.06, yB - 0.05], [zb + 0.06, 1, yb, yB], [zh, 1, yb, yB]], 1, hw), 20, 0.1, 0.99)[0], M.roof);
  for (const s of [-1, 1]) {
    for (let z = zb + 0.5; z < zh - 0.3; z += 0.72) b.box(0.07, yB - yb - 0.5, 0.09, s * (hw + 0.01), (yB + yb) / 2 + 0.04, z, M.roof);
    b.box(0.09, 0.1, zh - zb - 0.1, s * (hw + 0.015), yB - 0.2, (zb + zh) / 2, M.roof);
    panel(b, s, flat, zb + 0.06, zh, yb + 0.04, yb + 0.24, M.accent, 0.006);
    arch(b, s, hw, zR, r, 0.1, 0.5);
    // depósito, cajón y defensa lateral entre ejes
    b.cyl(0.27, 0.27, 1.0, s * (hw - 0.34), 0.76, zC + 0.9, s < 0 ? M.chrome : M.black, 'z', 14);
    b.box(0.05, 0.1, zR - r - 0.3 - (zC + 1.6), s * (hw - 0.04), 0.6, (zR - r - 0.3 + zC + 1.6) / 2, M.black);
    b.box(0.05, 0.1, zR - r - 0.3 - (zC + 1.6), s * (hw - 0.04), 0.84, (zR - r - 0.3 + zC + 1.6) / 2, M.black);
  }
  // tolva: costados en placa, techo, frente inclinado, boca de carga con la pala dentro y umbral con galones
  const yT = H - 0.02, side = [[zh, yT], [zt - 0.6, yT], [zt, 1.95], [zt, 1.08], [zt - 0.45, 0.8], [zh, yb - 0.02]];
  for (const s of [-1, 1]) {
    b.plate(side, 0.09, s * (hw - 0.03), M.roof);
    b.plate([[zh + 0.02, yT - 0.5], [zh + 0.34, yT - 0.5], [zt - 0.3, 1.55], [zt - 0.5, 1.4]], 0.03, s * (hw + 0.025), M.accent);      // refuerzo en diagonal
    b.limb([s * (hw + 0.07), yT - 0.3, zh - 0.5], [s * (hw + 0.07), 1.95, zt - 0.75], 0.055, 0.055, M.black, 8);                           // cilindro de la compuerta
    b.limb([s * (hw + 0.07), 1.95, zt - 0.75], [s * (hw + 0.07), 1.55, zt - 0.62], 0.03, 0.03, M.chrome, 8);
    b.box(0.16, 0.5, 0.04, s * (hw - 0.14), 1.5, zt + 0.004, M.tail);
    b.box(0.13, 0.05, 0.03, s * (hw - 0.3), yT - 0.07, zt - 0.585, M.tail);
    // estribo y asidero de los operarios
    b.box(0.44, 0.05, 0.27, s * (hw - 0.24), 0.5, hl - 0.13, M.black); b.box(0.44, 0.008, 0.25, s * (hw - 0.24), 0.529, hl - 0.13, M.chrome);
    b.box(0.05, 0.3, 0.05, s * (hw - 0.06), 0.66, zt - 0.03, M.black);
    b.tube([[s * (hw + 0.02), 1.3, zt - 0.1], [s * (hw + 0.1), 1.3, zt - 0.06], [s * (hw + 0.1), 1.85, zt - 0.06], [s * (hw + 0.02), 1.85, zt - 0.1]], 0.018, M.chrome, 5);
  }
  b.quad([-hw + 0.05, yT, zh], [hw - 0.05, yT, zh], [hw - 0.05, yT, zt - 0.6], [-hw + 0.05, yT, zt - 0.6], M.roof, [0, 1, 0]);
  b.quad([-hw + 0.05, 1.95, zt], [hw - 0.05, 1.95, zt], [hw - 0.05, yT, zt - 0.6], [-hw + 0.05, yT, zt - 0.6], M.roof, [0, 0.4, 1]);
  b.quad([-hw + 0.3, 2.2, zt - 0.1 + 0.006], [hw - 0.3, 2.2, zt - 0.1 + 0.006], [hw - 0.3, 2.6, zt - 0.27 + 0.006], [-hw + 0.3, 2.6, zt - 0.27 + 0.006], M.accent, [0, 0.4, 1]);
  b.box(W - 0.2, 0.95, 0.06, 0, 1.5, zt - 1.0, M.black);                                             // fondo de la boca
  b.box(W - 0.2, 0.06, 1.0, 0, 0.98, zt - 0.5, M.black);
  b.box(W - 0.24, 0.05, 0.7, 0, 1.5, zt - 0.62, M.roof, 0.75);                                     // pala compactadora
  b.box(W - 0.08, 0.3, 0.1, 0, 0.95, zt - 0.05, M.roof);
  chevrons(b, zt + 0.004, hw - 0.36, 0.83, 1.07, 0.1, M.accent);
  b.limb([-0.7, 1.2, zt + 0.06], [0.7, 1.2, zt + 0.06], 0.03, 0.03, M.chrome, 6);                    // peine del elevador de contenedores
  for (const s of [-1, 1]) b.limb([s * 0.5, 1.2, zt + 0.06], [s * 0.5, 0.9, zt + 0.01], 0.025, 0.025, M.black, 5);
  for (const s of [-1, 1]) rotary(b, beacons, s * (hw - 0.3), yT, zt - 0.95, s < 0 ? 1 : 0, 0.9);
  // zaga baja, bastidor y escape
  b.box(W - 0.9, 0.12, 0.08, 0, 0.62, zt - 0.02, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.62, zt + 0.022), M.plate);
  workFrame(b, zC - 0.3, zt - 0.5, 0.82, [zF, zR], r, W - 0.4);
  b.cyl(0.05, 0.05, 0.3, -0.5, 0.42, zt - 0.2, M.chrome, 'z', 10);
  b.disc(0.04, -0.5, 0.42, zt - 0.049, M.black, 'z+', 10);
  const xF = cw + 0.03 - ww / 2, xR = hw - 0.03 - ww * rs / 2;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zF], [xF, r, zF], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelGeo: workWheel(r, ww), rearScale: rs,
    dims: { L, W, H }, exhaust: [[-0.5, 0.42, zt]], flame: 1.4, hover: 0, glow: [], beacons, pov: cab.pov };
}

// ───────── Camión hormigonera: tres ejes, cuba inclinada con franjas helicoidales (pieza aparte, gira), tolva de carga y canaleta ─────────
function buildMixer(sh) {
  const L = sh.L || 8.6, W = sh.W || 2.5, H = sh.H || 3.7, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.5, ww = 0.3, rs = 1.85, z0 = -hl, zC = z0 + 2.0, cw = hw * 0.98, y0 = 0.56, yN = 1.78, yR = 2.74, zF = z0 + 1.35, zA = hl - 2.75, zB = hl - 1.4;
  const cab = workCab(b, { z0, zC, cw, y0, yN, yR, zF, r });
  for (const s of [-1, 1]) panel(b, s, cab.cX, z0 + 0.06, zC - 0.03, 1.14, 1.34, M.roof, 0.007);
  // cuba: sólido de revolución con el eje en Z (boca hacia la zaga), dos franjas en hélice y aro de rodadura
  const pA = [0, 1.92, zC + 0.95], pB = [0, 2.95, hl - 0.75], len = Math.hypot(pB[1] - pA[1], pB[2] - pA[2]), tilt = Math.atan2(pB[1] - pA[1], pB[2] - pA[2]), h = len / 2;
  const prof = [[0.45, -h], [0.86, -h + 0.13], [1.08, -h + 0.9], [1.14, -h + 1.9], [0.98, h - 1.8], [0.66, h - 0.6], [0.55, h]];
  const rad = (t) => { let k = 0; while (k < prof.length - 2 && t > prof[k + 1][1]) k++; return lerp(prof[k][0], prof[k + 1][0], clamp((t - prof[k][1]) / (prof[k + 1][1] - prof[k][1]), 0, 1)); };
  const d = new Builder();
  d.patch((u, v) => { const f = u * (prof.length - 1), k = Math.min(Math.floor(f), prof.length - 2), q = lerp(prof[k][0], prof[k + 1][0], f - k), a = v * Math.PI * 2; return [Math.cos(a) * q, Math.sin(a) * q, lerp(prof[k][1], prof[k + 1][1], f - k)]; }, prof.length - 1, 24, M.roof, [-1, 0, 0]);
  d.disc(0.45, 0, 0, -h, M.roof, 'z-', 24);
  d.add(new THREE.CylinderGeometry(0.53, 0.46, 0.3, 24, 1, true).scale(-1, 1, 1).rotateX(Math.PI / 2).translate(0, 0, h - 0.15), M.black);      // interior de la boca
  d.disc(0.46, 0, 0, h - 0.3, M.black, 'z+', 16);
  for (let k = 0; k < 2; k++) d.patch((u, v) => { const t = lerp(-h + 0.2, h - 0.12, u), a = u * Math.PI * 3.4 + k * Math.PI + v * 0.36 / rad(t), q = rad(t) + 0.016; return [Math.cos(a) * q, Math.sin(a) * q, t]; }, 44, 1, M.accent, [1, 0, 0]);
  d.add(new THREE.CylinderGeometry(rad(h - 1.25) + 0.03, rad(h - 1.37) + 0.03, 0.12, 24, 1, true).rotateX(Math.PI / 2).translate(0, 0, h - 1.31), M.chrome);
  const drum = d.build(), ctr = [0, (pA[1] + pB[1]) / 2, (pA[2] + pB[2]) / 2];
  // apoyo delantero con el reductor y depósito de agua tras la cabina
  b.box(1.1, 0.95, 0.5, 0, 1.52, zC + 0.6, M.paint);
  b.cyl(0.3, 0.3, 0.3, 0, pA[1] - 0.03, zC + 0.9, M.black, 'z', 12);
  b.cyl(0.3, 0.3, 1.5, 0, 2.3, zC + 0.42, M.chrome, 'x', 14);
  for (const s of [-1, 1]) b.cyl(0.31, 0.31, 0.05, s * 0.5, 2.3, zC + 0.42, M.black, 'x', 14);
  // falso bastidor, guardabarros del tándem, depósitos y defensa lateral
  b.box(1.0, 0.14, hl - 0.3 - zC, 0, 1.1, (zC + hl - 0.3) / 2, M.black);
  for (const s of [-1, 1]) {
    b.box(0.64, 0.05, zB - zA + 1.5, s * (hw - 0.33), 1.1, (zA + zB) / 2, M.black);
    for (const z of [zA - 0.75, zB + 0.75]) b.box(0.64, 0.34, 0.03, s * (hw - 0.33), 0.94, z, M.black);
    b.cyl(0.27, 0.27, 1.0, s * (hw - 0.34), 0.78, zC + 0.9, s < 0 ? M.chrome : M.paint, 'z', 14);
    b.box(0.05, 0.1, 1.0, s * (hw - 0.04), 0.72, zA - 1.5, M.black);
  }
  // pórtico trasero con rodillos, tolva de carga, canaleta de descarga y escalera
  const zp = pB[2] - 0.62;
  for (const s of [-1, 1]) {
    b.limb([s * 0.5, 1.15, zp + 0.5], [s * 0.86, 2.2, zp], 0.06, 0.06, M.paint, 6);
    b.limb([s * 0.86, 1.15, zp - 0.45], [s * 0.86, 2.2, zp], 0.06, 0.06, M.paint, 6);
    b.limb([s * 0.86, 2.2, zp], [s * 0.62, 3.42, pB[2] + 0.2], 0.05, 0.05, M.paint, 6);
    b.cyl(0.12, 0.12, 0.16, s * 0.6, pB[1] - 0.2 - 0.74, zp - 0.02, M.black, 'z', 10);               // rodillo
  }
  b.limb([-0.86, 2.2, zp], [0.86, 2.2, zp], 0.05, 0.05, M.paint, 6);
  b.limb([-0.62, 3.42, pB[2] + 0.2], [0.62, 3.42, pB[2] + 0.2], 0.04, 0.04, M.paint, 6);
  b.add(new THREE.CylinderGeometry(0.52, 0.26, 0.5, 14, 1, true).translate(0, H - 0.27, pB[2] + 0.22), M.paint);      // tolva (embudo abierto)
  b.add(new THREE.CylinderGeometry(0.5, 0.24, 0.5, 14, 1, true).scale(-1, 1, 1).translate(0, H - 0.27, pB[2] + 0.22), M.black);
  const c0 = [0, 2.3, pB[2] - 0.05], c1 = [0, 1.5, hl - 0.02], ca = Math.atan2(c0[1] - c1[1], c1[2] - c0[2]), cm = [0, (c0[1] + c1[1]) / 2, (c0[2] + c1[2]) / 2], cl = Math.hypot(c0[1] - c1[1], c1[2] - c0[2]);
  b.obox(0.5, 0.04, cl, cm[0], cm[1], cm[2], M.paint, ca);
  for (const s of [-1, 1]) b.obox(0.04, 0.16, cl, s * 0.26, cm[1] + 0.07, cm[2] + 0.04, M.paint, ca);
  b.limb([0, 1.15, hl - 0.5], [0, cm[1] - 0.04, cm[2]], 0.035, 0.035, M.black, 6);
  for (const s of [-1, 1]) b.limb([-1.0 + s * 0.17, 1.12, hl - 0.2], [-0.92 + s * 0.17, 3.3, pB[2] + 0.3], 0.022, 0.022, M.chrome, 5);
  for (let k = 1; k < 8; k++) { const t = k / 8; b.limb([-1.17 + 0.08 * t, 1.12 + 2.18 * t, lerp(hl - 0.2, pB[2] + 0.3, t)], [-0.83 + 0.08 * t, 1.12 + 2.18 * t, lerp(hl - 0.2, pB[2] + 0.3, t)], 0.016, 0.016, M.chrome, 4); }
  // zaga, bastidor y transmisión
  const ex = workTail(b, hw, hl, 0.9, r);
  workFrame(b, zC - 0.3, hl - 0.1, 0.86, [zF, zA, zB], r, W - 0.4);
  const xF = cw + 0.03 - ww / 2, xR = hw - 0.03 - ww * rs / 2, wheels = [[-xF, r, zF], [xF, r, zF]];
  for (const z of [zA, zB]) wheels.push([-xR, r, z], [xR, r, z]);
  return { geo: b.build(), kind: 'car', wheels, frontWheels: 2, wheelR: r, wheelW: ww, wheelGeo: workWheel(r, ww), rearScale: rs,
    dims: { L, W, H }, exhaust: [ex], flame: 1.4, hover: 0, glow: [], pov: cab.pov, spin: [{ geo: drum, at: ctr, rx: -tilt, w: 1.5 }] };
}

// ───────── Quitanieves: camión 4×4 con cuchilla en cuña, tolva de sal con esparcidor de plato (pieza aparte, gira) y rotativos ámbar ─────────
function buildPlough(sh) {
  const L = sh.L || 9.0, W = sh.W || 2.8, H = sh.H || 3.0, hl = L / 2, hw = 1.25, b = new Builder(), beacons = [];
  const r = 0.54, ww = 0.34, rs = 1.8, z0 = -hl + 1.15, zC = z0 + 2.0, cw = hw * 0.98, y0 = 0.62, yN = 1.84, yR = 2.8, zF = z0 + 1.35, zR = hl - 2.3;
  const cab = workCab(b, { z0, zC, cw, y0, yN, yR, zF, r, band: [1.2, 1.4] });
  amberBar(b, beacons, yR, z0 + 1.0, 1.9, 1.3);
  // cuchilla en cuña: dos vertederas curvas que se juntan en la proa, con filo de acero, y jalones en las puntas
  const xp = W / 2, zp = -hl + 0.04, ze = z0 - 0.1, dl = Math.hypot(xp, ze - zp), top = (u) => lerp(1.42, 1.14, u);
  for (const s of [-1, 1]) {
    const tx = s * xp / dl, tz = (ze - zp) / dl, nx = s * tz, nz = -Math.abs(tx);                    // tangente (de la proa a la punta) y normal hacia delante
    const wing = (lift, v0, v1) => (u, v) => { const w = lerp(v0, v1, v), k = 2 * w - 1, off = 0.24 * k * k - 0.1 + lift, d = u * dl; return [tx * d + nx * off, lerp(0.1, top(u), w), zp + tz * d + nz * off]; };
    b.patch(wing(0, 0, 1), 6, 6, M.accent, [nx, 0, nz]);
    b.patch(wing(-0.03, 0, 1), 6, 6, M.black, [-nx, 0, -nz]);
    b.patch(wing(0.012, 0, 0.13), 6, 1, M.chrome, [nx, 0, nz]);
    b.limb([s * (xp - 0.06), 1.12, ze + 0.02], [s * (xp - 0.02), 1.86, ze + 0.02], 0.014, 0.014, M.black, 4);
    b.box(0.07, 0.16, 0.02, s * (xp - 0.02), 1.86, ze + 0.02, M.accent);
    // brazos de empuje y faros elevados por encima de la cuchilla
    b.limb([s * 0.5, 0.74, z0 + 0.1], [s * 0.72, 0.62, lerp(zp, ze, 0.52) + 0.12], 0.06, 0.06, M.black, 6);
    b.limb([s * 0.82, y0 + 0.3, z0 - 0.05], [s * 0.82, yN - 0.2, z0 - 0.12], 0.025, 0.025, M.black, 5);
    b.box(0.3, 0.17, 0.1, s * 0.82, yN - 0.16, z0 - 0.13, M.black); b.box(0.25, 0.125, 0.02, s * 0.82, yN - 0.16, z0 - 0.19, M.head);
  }
  b.box(0.5, 0.5, 0.16, 0, 0.8, z0 - 0.1, M.black);                                                  // placa de enganche
  b.limb([0, 1.3, z0 - 0.08], [0, 0.72, zp + 0.5], 0.05, 0.05, M.chrome, 8);                         // cilindro de elevación
  b.box(0.16, 0.7, 0.3, 0, 0.62, zp + 0.42, M.black);
  // tolva de sal: caja en artesa con nervios, lona, escalerilla y portón con galones
  const zb = zC + 0.14, zt = hl - 0.55, yb = 1.24, yB = 2.62, wb = hw * 0.74, tw = 1.3, zm = (zb + zt) / 2;
  const sx = (y) => wb * lerp(1, tw, (y - yb) / (yB - yb)), wt = wb * tw;
  for (const s of [-1, 1]) b.quad([s * wb, yb, zb], [s * wb, yb, zt], [s * wt, yB, zt], [s * wt, yB, zb], M.paint, [s, -0.3, 0]);
  b.quad([-wb, yb, zb], [wb, yb, zb], [wt, yB, zb], [-wt, yB, zb], M.paint, [0, 0, -1]);
  for (const s of [-1, 1]) {
    for (let z = zb + 0.12; z < zt + 0.01; z += (zt - zb - 0.24) / 5) b.limb([s * (sx(yb) + 0.03), yb, z], [s * (sx(yB) + 0.03), yB, z], 0.04, 0.04, M.roof, 4);
    b.box(0.1, 0.1, zt - zb + 0.06, s * (sx(yB) + 0.01), yB, zm, M.roof);
    b.quad([s * sx(1.5), 1.5, zb + 0.2], [s * sx(1.5), 1.5, zt - 0.2], [s * sx(1.74), 1.74, zt - 0.2], [s * sx(1.74), 1.74, zb + 0.2], M.accent, [s, -0.3, 0]);
    b.box(0.6, 0.05, 1.5, s * (hw - 0.32), 1.18, zR, M.black);                                       // guardabarros
    arch(b, s, hw, zR, r, 0.1, 0.5);
    b.cyl(0.27, 0.27, 1.0, s * (hw - 0.34), 0.84, zC + 0.9, s < 0 ? M.chrome : M.black, 'z', 14);
    rotary(b, beacons, s * (sx(yB) - 0.12), yB + 0.05, zt - 0.14, s < 0 ? 1 : 0, 0.9);
  }
  for (const z of [zb, zt]) b.box(sx(yB) * 2 + 0.2, 0.1, 0.1, 0, yB, z, M.roof);
  b.deck(-sx(yB) + 0.04, sx(yB) - 0.04, zb + 0.04, zt - 0.04, yB + 0.012, M.black);                  // lona
  for (let z = zb + 0.5; z < zt - 0.2; z += 0.62) b.box(sx(yB) * 2, 0.035, 0.05, 0, yB + 0.03, z, M.roof);
  b.box(wb * 2, 0.16, zt - zb, 0, yb - 0.08, zm, M.black);
  const zq = zt + 0.004, cv = (y) => sx(y) - 0.1;
  b.quad([-sx(yb), yb, zt + 0.002], [sx(yb), yb, zt + 0.002], [sx(yB), yB, zt + 0.002], [-sx(yB), yB, zt + 0.002], M.paint, [0, 0, 1]);
  chevrons(b, zq, cv(1.5), 1.5, 2.4, 0.16, M.accent);
  // esparcidor: tolvín de caída, motor y guarda; el plato va aparte y gira
  b.box(0.7, 0.5, 0.44, 0, 1.0, hl - 0.4, M.roof);
  b.cyl(0.2, 0.3, 0.2, 0, 0.7, hl - 0.34, M.roof, 'y', 10);
  b.cyl(0.08, 0.08, 0.14, 0, 0.56, hl - 0.34, M.black, 'y', 8);
  b.add(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 14, 1, true, Math.PI * 0.5, Math.PI).translate(0, 0.46, hl - 0.34), M.black);
  const pl = new Builder();
  pl.add(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 16).rotateX(Math.PI / 2), M.chrome);
  for (let k = 0; k < 4; k++) pl.add(new THREE.BoxGeometry(0.28, 0.03, 0.07).translate(0.17, 0, -0.045).rotateZ(k * Math.PI / 2), M.black);
  // zaga, bastidor y transmisión a los dos ejes
  const ex = workTail(b, hw, hl - 0.6, 0.96, r);
  workFrame(b, zC - 0.3, hl - 0.7, 0.9, [zF, zR], r, 2.1);
  b.add(new THREE.SphereGeometry(0.2, 10, 6).scale(1, 1, 1.15).translate(0, r, zF), M.black);
  b.limb([0, r, zF], [0, r, zR], 0.04, 0.04, M.chrome, 6);
  const xF = cw + 0.05 - ww / 2, xR = hw - 0.01 - ww * rs / 2;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zF], [xF, r, zF], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelGeo: workWheel(r, ww), rearScale: rs,
    dims: { L, W, H }, exhaust: [ex], flame: 1.4, hover: 0, glow: [], beacons, pov: cab.pov, spin: [{ geo: pl.build(), at: [0, 0.44, hl - 0.34], rx: Math.PI / 2, w: 9 }] };
}

// Cabina de furgón de morro corto (la de la ambulancia, con parámetros): o = { z0, zC (frente del furgón y de la caja), cw, W,
// yT (techo de la cabina), r, zA (eje delantero), e (esquinas: menor = más cuadrada), armor (blindado: cristales pequeños con
// reja, calandra de lamas y defensa), round (faros redondos) }. Devuelve { cX, cY, zT (final del parabrisas), pov }.
function vanCab(b, o) {
  const { z0, zC, cw, W, yT, r, zA, e = 0.24, armor } = o, tw = 0.9, zW = z0 + 0.72, zT = z0 + 1.46;
  const cab = sect([[z0, 0.9, 0.5, 0.98], [z0 + 0.06, 0.985, 0.42, 1.08], [zW, 1, 0.4, 1.24], [zT, 1, 0.4, yT], [zT + 0.3, 1, 0.4, yT + 0.04], [zC + 0.05, 1, 0.4, yT + 0.04]], 1, cw);
  b.add(loft(cab, 24, e, tw)[0], M.paint);
  const cX = flank(cab, e, tw), cY = surface(cab, e, tw), wsZ = (y) => zW + (y - 1.24) / (yT - 1.24) * (zT - zW);
  // parabrisas (en el blindado, más pequeño y partido por un montante) y limpiaparabrisas
  const g0 = armor ? 0.22 : 0.07, g1 = armor ? 0.14 : 0.05;
  b.patch((u, v) => { const x = lerp(-0.86, 0.86, u) * cw * tw, z = lerp(zW + g0, zT - g1, v); return [x, cY(z, x) + 0.005, z - 0.008]; }, 10, 4, M.glass, [0, 0.6, -1]);
  if (armor) b.patch((u, v) => { const x = lerp(-0.045, 0.045, u), z = lerp(zW + g0 - 0.02, zT - g1 + 0.02, v); return [x, cY(z, x) + 0.012, z - 0.012]; }, 1, 4, M.paint, [0, 0.6, -1]);
  for (const s of [-1, 1]) b.limb([s * 0.62, 1.32 + g0 * 0.6, wsZ(1.32 + g0 * 0.6) - 0.02], [s * 0.2, 1.62, wsZ(1.62) - 0.02], 0.009, 0.009, M.black, 4);
  // frontal: calandra, faros, paragolpes y matrícula
  b.box(1.0, 0.24, 0.03, 0, 0.82, z0 - 0.004, M.black);
  for (let k = 0; k < 3; k++) b.box(0.94, armor ? 0.045 : 0.022, 0.03, 0, 0.75 + k * 0.07, z0 - 0.014, armor ? M.paint : M.chrome);
  b.box(W * 0.93, 0.22, 0.16, 0, 0.5, z0 + 0.04, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.5, z0 - 0.042), M.plate);
  for (const s of [-1, 1]) {
    if (o.round) { b.cyl(0.115, 0.115, 0.05, s * 0.72, 0.86, z0, M.chrome, 'z', 14); b.disc(0.095, s * 0.72, 0.86, z0 - 0.027, M.head, 'z-', 14); }
    else b.box(0.3, 0.16, 0.05, s * 0.69, 0.86, z0, M.head);
    b.box(0.12, 0.06, 0.03, s * 0.72, 0.5, z0 - 0.03, M.head);                                       // antiniebla
    if (armor) for (const x of [0.58, 0.69, 0.8]) b.box(0.016, 0.2, 0.016, s * x, 0.86, z0 - 0.04, M.black);      // reja de los faros
  }
  if (armor) {      // defensa tubular
    b.tube([[-0.5, 0.44, z0 - 0.08], [-0.5, 1.0, z0 - 0.12], [0.5, 1.0, z0 - 0.12], [0.5, 0.44, z0 - 0.08]], 0.032, M.black, 6);
    b.limb([-0.5, 0.72, z0 - 0.1], [0.5, 0.72, z0 - 0.1], 0.026, 0.026, M.black, 6);
  }
  // costados: ventanilla en trapecio tras el montante, juntas, manilla, estribo, paso de rueda y retrovisor
  const yw = armor ? 1.5 : 1.3, zw = armor ? zC - 0.34 : zC - 0.2;
  for (const s of [-1, 1]) {
    b.patch((u, v) => { const y = lerp(yw, 1.88, v), z = lerp(wsZ(y) + (armor ? 0.22 : 0.13), zw, u); return [s * (cX(z, y) + 0.008), y, z]; }, 5, 4, M.glass, [s, 0, 0]);
    if (armor) for (const y of [1.6, 1.69, 1.78]) panel(b, s, cX, wsZ(y) + 0.2, zw + 0.02, y - 0.009, y + 0.009, M.black, 0.014);      // reja
    panel(b, s, cX, z0 + 1.372, z0 + 1.388, 0.84, 1.86, M.black, 0.011, 5);
    panel(b, s, cX, zC - 0.108, zC - 0.092, 0.46, 1.92, M.black, 0.011, 6);
    panel(b, s, cX, zC - 0.32, zC - 0.18, 1.2, 1.24, M.chrome, 0.02);
    b.box(0.1, 0.05, 0.6, s * (cw - 0.03), 0.42, z0 + 1.85, M.black);
    arch(b, s, cX(zA, 0.6), zA, r, 0.07, 0.36);
    b.limb([s * (cw - 0.02), 1.42, zW + 0.44], [s * (cw + 0.2), 1.46, zW + 0.38], 0.014, 0.014, M.black, 5);
    b.box(0.16, 0.28, 0.07, s * (cw + 0.24), 1.5, zW + 0.38, M.black);
    b.add(new THREE.PlaneGeometry(0.13, 0.24).translate(s * (cw + 0.24), 1.5, zW + 0.417), M.chrome);
  }
  return { cX, cY, zT, pov: { eye: [-0.5, 1.7, zT + 0.46], type: 'wheel', wheel: [-0.5, 1.38, zT + 0.1], wheelR: 0.2, pitch: 0.05 } };
}

// ───────── Furgón de helados: caja con ventana de venta y toldo a rayas, nata que chorrea del techo, altavoces y cucurucho gigante ─────────
function buildIceCream(sh) {
  const L = sh.L || 5.7, W = sh.W || 2.1, H = sh.H || 3.5, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.35, ww = 0.24, z0 = -hl, cw = hw * 0.93, yT = 2.0, yB = 2.46, zA = z0 + 0.98, zR = hl - 1.25, zC = z0 + 2.2;
  const cab = vanCab(b, { z0, zC, cw, W, yT, r, zA, e: 0.3, round: true });
  // caja de esquinas redondeadas y carenado sobre la cabina
  const box = sect([[zC, 0.95, 0.64, yB - 0.08], [zC + 0.09, 1, 0.56, yB], [hl - 0.09, 1, 0.56, yB], [hl, 0.975, 0.64, yB - 0.06]], 1, hw), be = 0.2, bt = 0.97;
  b.add(loft(box, 24, be, bt)[0], M.paint);
  const bX = flank(box, be, bt), bY = surface(box, be, bt), zt = hl + 0.005;
  b.add(loft(sect([[cab.zT + 0.3, 0.78, yT, yT + 0.08], [cab.zT + 0.5, 0.9, yT, yB - 0.24], [zC + 0.04, 0.95, yT, yB - 0.07]], 1, hw), 16, 0.3, 0.86)[0], M.paint);
  // nata derretida: techo de color de acento con goterones que caen por los costados y la zaga
  b.ribbon(-hw * 0.86, hw * 0.86, zC + 0.1, hl - 0.1, bY, M.accent, 0.008, 4);
  const drip = [0.3, 0.14, 0.42, 0.2, 0.1, 0.34, 0.16, 0.26, 0.12, 0.38, 0.18, 0.3, 0.1, 0.22], yd = yB - 0.2;
  for (const s of [-1, 1]) {
    panel(b, s, bX, zC + 0.1, hl - 0.1, yd, yB - 0.04, M.accent, 0.007, 2);
    for (let k = 0, z = zC + 0.14; z < hl - 0.3; k++, z += 0.235) {
      const l = drip[(k + (s > 0 ? 5 : 0)) % drip.length];
      panel(b, s, bX, z, z + 0.14, yd - l, yd + 0.01, M.accent, 0.007);
      b.disc(0.07, s * (bX(z + 0.07, yd - l) + 0.007), yd - l, z + 0.07, M.accent, s > 0 ? 'x+' : 'x-', 10);
    }
    panel(b, s, bX, zC + 0.1, hl - 0.1, 0.6, 0.86, M.accent, 0.006);                                 // zócalo
    panel(b, s, cab.cX, zA + r + 0.1, zC - 0.01, 0.6, 0.86, M.accent, 0.006);
    arch(b, s, hw, zR, r, 0.07, 0.36);
  }
  for (let k = 0, x = -0.82; x < 0.75; k++, x += 0.235) {
    const l = drip[(k + 2) % drip.length] * 0.8;
    b.face(1, x, x + 0.14, yd - l, yB - 0.1, zt + 0.002, M.accent); b.disc(0.07, x + 0.07, yd - l, zt + 0.002, M.accent, 'z+', 10);
  }
  b.face(1, -0.9, 0.9, yd, yB - 0.1, zt + 0.002, M.accent);
  // costado derecho: ventana de venta con marco, mostrador y toldo a rayas con faldón de picos
  const wa = zC + 0.62, wb = zC + 2.3, xs = bX(wa, 1.6), n = 7, dz = (wb - wa + 0.2) / n, xo = xs + 0.38;
  panel(b, 1, bX, wa - 0.05, wb + 0.05, 1.2, 2.02, M.black, 0.006); panel(b, 1, bX, wa, wb, 1.26, 1.97, M.glass, 0.009);
  panel(b, 1, bX, (wa + wb) / 2 - 0.012, (wa + wb) / 2 + 0.012, 1.26, 1.97, M.black, 0.012);
  b.box(0.24, 0.04, wb - wa + 0.16, xs + 0.1, 1.19, (wa + wb) / 2, M.chrome);
  for (const z of [wa, wb]) b.limb([xs, 1.02, z], [xs + 0.2, 1.17, z], 0.014, 0.014, M.chrome, 4);
  for (let i = 0; i < n; i++) {
    const za = wa - 0.1 + i * dz, mi = i % 2 ? M.paint : M.accent;
    b.quad([xs, 2.2, za], [xs, 2.2, za + dz], [xo, 2.0, za + dz], [xo, 2.0, za], mi, [0.3, 1, 0]);
    b.quad([xo, 2.0, za], [xo, 2.0, za + dz], [xo, 1.9, za + dz / 2], [xo, 1.9, za + dz / 2], mi, [1, 0, 0]);
  }
  b.quad([xs, 2.19, wa - 0.1], [xs, 2.19, wb + 0.1], [xo, 1.99, wb + 0.1], [xo, 1.99, wa - 0.1], M.black, [-0.3, -1, 0]);
  for (const z of [wa - 0.08, wb + 0.08]) b.limb([xs, 2.06, z], [xo - 0.02, 2.0, z], 0.012, 0.012, M.chrome, 4);
  // costado izquierdo: dibujo de un cucurucho (triángulo y dos bolas) y ventanilla redonda
  const zi = zC + 1.05, xl = bX(zi, 1.5) + 0.007;
  b.quad([-xl, 1.02, zi], [-xl, 1.52, zi - 0.2], [-xl, 1.52, zi + 0.2], [-xl, 1.52, zi + 0.2], M.roof, [-1, 0, 0]);
  b.disc(0.24, -xl - 0.002, 1.62, zi, M.accent, 'x-', 18); b.disc(0.17, -xl - 0.004, 1.9, zi, M.head, 'x-', 16);
  b.disc(0.27, -xl, 1.56, zC + 2.25, M.chrome, 'x-', 18); b.disc(0.23, -xl - 0.003, 1.56, zC + 2.25, M.glass, 'x-', 18);
  // techo: dos altavoces de bocina y el cucurucho gigante con dos bolas y una guinda (que se enciende al frenar)
  for (const s of [-1, 1]) {
    b.cyl(0.14, 0.05, 0.26, s * 0.5, yB + 0.14, zC + 0.42, M.chrome, 'z', 12);
    b.disc(0.13, s * 0.5, yB + 0.14, zC + 0.289, M.black, 'z-', 12);
    b.box(0.05, 0.1, 0.05, s * 0.5, yB + 0.03, zC + 0.46, M.black);
  }
  const zk = (zC + hl) / 2 + 0.35, yc = yB - 0.01;
  b.cyl(0.13, 0.13, 0.06, 0, yc + 0.03, zk, M.black, 'y', 12);
  b.add(new THREE.CylinderGeometry(0.26, 0.07, 0.4, 16, 1, true).translate(0, yc + 0.25, zk), M.roof);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), c2 = Math.cos(a + 1.1), s2 = Math.sin(a + 1.1); b.limb([c * 0.078, yc + 0.06, zk + sn * 0.078], [c2 * 0.265, yc + 0.44, zk + s2 * 0.265], 0.008, 0.008, M.black, 3); }
  b.add(new THREE.TorusGeometry(0.26, 0.022, 5, 16).rotateX(Math.PI / 2).translate(0, yc + 0.45, zk), M.roof);
  b.sph(0.27, 0, yc + 0.5, zk, M.accent, 1, 0.8, 1);
  b.sph(0.2, 0, yc + 0.76, zk, M.paint, 1, 0.9, 1);
  b.add(new THREE.SphereGeometry(0.065, 10, 6).translate(0, yc + 0.96, zk), M.tail);
  b.limb([0, yc + 1.0, zk], [0.04, yc + 1.07, zk], 0.006, 0.006, M.black, 3);
  // zaga: puerta con ventanilla, pilotos redondos, peldaño, matrícula y escape
  b.box(0.012, 1.6, 0.012, 0.52, 1.36, zt, M.black); b.box(0.012, 1.6, 0.012, -0.52, 1.36, zt, M.black);
  b.face(1, -0.36, 0.36, 1.36, 1.86, zt, M.black); b.face(1, -0.32, 0.32, 1.4, 1.82, zt + 0.003, M.glass);
  b.box(0.04, 0.16, 0.03, 0.42, 1.2, hl + 0.02, M.chrome);
  for (const s of [-1, 1]) {
    b.cyl(0.085, 0.085, 0.03, s * (hw - 0.2), 1.02, hl + 0.006, M.tail, 'z', 12);
    b.cyl(0.06, 0.06, 0.03, s * (hw - 0.2), 0.82, hl + 0.006, M.head, 'z', 12);
    b.box(0.13, 0.045, 0.03, s * (hw - 0.34), yB - 0.5, hl + 0.006, M.tail);
  }
  b.box(W * 0.9, 0.09, 0.26, 0, 0.5, hl + 0.06, M.black);
  b.box(W * 0.86, 0.012, 0.22, 0, 0.551, hl + 0.07, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.5, hl + 0.192), M.plate);
  b.box(W * 0.78, 0.2, L - 0.9, 0, 0.5, 0.15, M.black);
  for (const z of [zA, zR]) b.cyl(0.05, 0.05, W - 0.3, 0, r, z, M.black, 'x', 8);
  b.cyl(0.04, 0.04, 0.3, -0.62, 0.36, hl - 0.05, M.chrome, 'z', 10);
  b.disc(0.032, -0.62, 0.36, hl + 0.101, M.black, 'z+', 10);
  const xF = cw - ww / 2 + 0.01, xR = hw - ww / 2 - 0.015;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zA], [xF, r, zA], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L, W, H }, exhaust: [[-0.62, 0.36, hl + 0.14]], flame: 1.0, hover: 0, glow: [], pov: cab.pov };
}

// ───────── Furgón blindado: caja alta de chapa gruesa remachada, ventanillas pequeñas enrejadas, troneras y puertas de seguridad ─────────
function buildArmoured(sh) {
  const L = sh.L || 6.0, W = sh.W || 2.2, H = sh.H || 2.75, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.4, ww = 0.3, z0 = -hl, cw = hw * 0.94, yT = 2.02, yB = 2.6, zA = z0 + 1.0, zR = hl - 1.35, zC = z0 + 2.25;
  const cab = vanCab(b, { z0, zC, cw, W, yT, r, zA, e: 0.13, armor: true });
  // caja acorazada y visera sobre la cabina
  const box = sect([[zC, 0.97, 0.62, yB - 0.04], [zC + 0.05, 1, 0.56, yB], [hl - 0.05, 1, 0.56, yB], [hl, 0.985, 0.62, yB - 0.03]], 1, hw), be = 0.07, bt = 0.985;
  b.add(loft(box, 20, be, bt)[0], M.paint);
  const bX = flank(box, be, bt), zt = hl + 0.005;
  b.add(loft(sect([[cab.zT + 0.2, 0.9, yT, yT + 0.1], [cab.zT + 0.42, 0.96, yT, yB - 0.2], [zC + 0.04, 0.97, yT, yB - 0.04]], 1, hw), 12, 0.12, 0.92)[0], M.paint);
  const rivet = (s, z, y) => b.disc(0.022, s * (bX(z, y) + 0.012), y, z, M.chrome, s > 0 ? 'x+' : 'x-', 5);
  const slit = (s, za, zb, ya, yb) => {      // ventanilla blindada: marco grueso, cristal y reja
    panel(b, s, bX, za - 0.06, zb + 0.06, ya - 0.06, yb + 0.06, M.roof, 0.014); panel(b, s, bX, za, zb, ya, yb, M.glass, 0.018);
    for (let z = za + 0.1; z < zb - 0.04; z += 0.1) panel(b, s, bX, z - 0.009, z + 0.009, ya - 0.02, yb + 0.02, M.black, 0.03);
  };
  const seams = [zC + 0.06, zC + 1.24, zC + 2.42, hl - 0.07];
  for (const s of [-1, 1]) {
    // zócalo oscuro, franja de acento, chapas solapadas con sus filas de remaches
    panel(b, s, bX, zC + 0.05, hl - 0.05, 0.6, 0.86, M.roof, 0.006);
    panel(b, s, cab.cX, zA + r + 0.1, zC - 0.01, 0.6, 0.86, M.roof, 0.006);
    panel(b, s, bX, zC + 0.05, hl - 0.05, 1.22, 1.4, M.accent, 0.006);
    panel(b, s, cab.cX, z0 + 1.0, zC - 0.01, 1.22, 1.4, M.accent, 0.007);
    for (const z of seams.slice(1, 3)) panel(b, s, bX, z - 0.01, z + 0.01, 0.88, yB - 0.1, M.black, 0.008);
    for (const z of seams) for (let y = 0.98; y < yB - 0.12; y += 0.2) { if (y > 1.2 && y < 1.42) continue; rivet(s, z + (z > 0.5 * (zC + hl) ? -0.06 : 0.06), y); }
    for (let z = zC + 0.22; z < hl - 0.2; z += 0.2) { rivet(s, z, yB - 0.12); rivet(s, z, 0.93); }
    slit(s, zC + 0.48, zC + 0.94, 1.78, 2.0);
    b.disc(0.07, s * (bX(zC + 0.7, 1.58) + 0.012), 1.58, zC + 0.71, M.roof, s > 0 ? 'x+' : 'x-', 10);       // tronera con su tapa
    b.disc(0.035, s * (bX(zC + 0.7, 1.58) + 0.016), 1.58, zC + 0.71, M.black, s > 0 ? 'x+' : 'x-', 8);
    arch(b, s, hw, zR, r, 0.08, 0.4);
  }
  // puerta lateral de seguridad (lado derecho): junta, bisagras, cerrojo y ventanilla
  const da = zC + 1.42, db = zC + 2.3;
  for (const z of [da, db]) panel(b, 1, bX, z - 0.012, z + 0.012, 0.62, 2.2, M.black, 0.009);
  panel(b, 1, bX, da, db, 2.19, 2.214, M.black, 0.009);
  for (const y of [0.9, 1.56, 2.06]) b.box(0.05, 0.14, 0.07, bX(db, y) + 0.02, y, db + 0.03, M.chrome);
  b.box(0.05, 0.05, 0.3, bX(da, 1.1) + 0.03, 1.1, da + 0.22, M.chrome);
  slit(1, da + 0.22, db - 0.22, 1.78, 2.0);
  b.box(0.12, 0.05, 0.7, hw - 0.02, 0.44, (da + db) / 2, M.black);
  slit(-1, zC + 1.7, zC + 2.16, 1.78, 2.0);
  // techo: trampilla, respiradero y antena
  b.box(0.7, 0.05, 0.7, 0, yB + 0.02, zC + 1.3, M.roof); b.box(0.08, 0.04, 0.2, 0.3, yB + 0.06, zC + 1.3, M.chrome);
  b.cyl(0.14, 0.14, 0.1, -0.5, yB + 0.05, hl - 0.7, M.black, 'y', 10); b.cyl(0.18, 0.18, 0.025, -0.5, yB + 0.11, hl - 0.7, M.roof, 'y', 10);
  b.limb([0.6, yB, zC + 0.3], [0.6, yB + 0.14, zC + 0.36], 0.008, 0.005, M.black, 4);
  // zaga: dos hojas con bisagras, falleba, ventanillas enrejadas, remaches, pilotos con reja, peldaño y matrícula
  b.box(0.02, 1.84, 0.012, 0, 1.5, zt + 0.004, M.black);
  b.limb([0.07, 0.7, zt + 0.03], [0.07, 2.3, zt + 0.03], 0.018, 0.018, M.chrome, 6);
  b.box(0.2, 0.06, 0.05, 0.07, 1.3, zt + 0.04, M.black);
  b.face(1, -hw + 0.08, hw - 0.08, 1.22, 1.4, zt + 0.002, M.accent);
  for (const s of [-1, 1]) {
    b.face(1, s * 0.24, s * 0.72, 1.72, 2.06, zt + 0.004, M.roof); b.face(1, s * 0.3, s * 0.66, 1.78, 2.0, zt + 0.008, M.glass);
    for (let x = 0.36; x < 0.64; x += 0.08) b.box(0.016, 0.26, 0.016, s * x, 1.89, zt + 0.02, M.black);
    for (const y of [0.86, 1.6, 2.3]) b.box(0.14, 0.05, 0.04, s * (hw - 0.12), y, hl + 0.016, M.chrome);
    for (let y = 0.78; y < 2.5; y += 0.2) { if (y > 1.2 && y < 1.42) continue; b.disc(0.022, s * 0.16, y, zt + 0.006, M.chrome, 'z+', 5); }
    for (let x = 0.3; x < hw - 0.2; x += 0.2) { b.disc(0.022, s * x, 2.44, zt + 0.006, M.chrome, 'z+', 5); b.disc(0.022, s * x, 0.72, zt + 0.006, M.chrome, 'z+', 5); }
    b.box(0.16, 0.34, 0.03, s * (hw - 0.16), 1.04, hl + 0.006, M.tail);
    for (const y of [0.95, 1.04, 1.13]) b.box(0.19, 0.014, 0.014, s * (hw - 0.16), y, hl + 0.03, M.black);
    b.box(0.13, 0.045, 0.03, s * (hw - 0.3), yB - 0.09, hl + 0.006, M.tail);
  }
  b.box(W * 0.94, 0.12, 0.3, 0, 0.5, hl + 0.08, M.black);
  b.box(W * 0.9, 0.012, 0.26, 0, 0.566, hl + 0.09, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.5, hl + 0.232), M.plate);
  b.box(W * 0.8, 0.22, L - 0.9, 0, 0.5, 0.15, M.black);
  for (const z of [zA, zR]) b.cyl(0.06, 0.06, W - 0.3, 0, r, z, M.black, 'x', 8);
  b.cyl(0.045, 0.045, 0.3, -0.62, 0.36, hl - 0.05, M.chrome, 'z', 10);
  b.disc(0.036, -0.62, 0.36, hl + 0.101, M.black, 'z+', 10);
  const xF = cw - ww / 2 + 0.03, xR = hw - ww / 2 + 0.01;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zA], [xF, r, zA], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L, W, H }, exhaust: [[-0.62, 0.36, hl + 0.14]], flame: 1.1, hover: 0, glow: [], pov: cab.pov };
}

const WORK = { grua: buildTow, basura: buildRefuse, hormigonera: buildMixer, quitanieves: buildPlough, helados: buildIceCream, blindado: buildArmoured };
// ═════════ Fin de los vehículos de trabajo ═════════
// ═════════ Leyendas II: furgoneta hippie, cuña de los 70, gran turismo de espías, bala de los años 20, aerodeslizador y carroza ═════════
// Arquetipos genéricos: la silueta de la época con una composición propia; sin matrículas, emblemas, artilugios ni decoraciones
// de marcas, películas o series. `spin` (aerodeslizador) = piezas que el juego monta aparte y hace girar sobre el eje
// longitudinal: [{ geo, at: [x, y, z], rx, w (rad/s) }…], como la cuba de la hormigonera.

// Dibujos pintados sobre una superficie: at(p, q, realce) → [x, y, z] lleva las dos coordenadas del dibujo al espacio
const dot2 = (b, at, p, q, r, mi, hint, lift, n = 8) => b.patch((u, v) => { const a = u * Math.PI * 2; return at(p + Math.cos(a) * r * v, q + Math.sin(a) * r * v, lift); }, n, 1, mi, hint);
// Flor de cinco pétalos con su botón
function flower(b, at, p, q, r, petal, heart, hint, turn = 0) {
  for (let k = 0; k < 5; k++) { const a = turn + (k / 5) * Math.PI * 2; dot2(b, at, p + Math.cos(a) * r * 0.6, q + Math.sin(a) * r * 0.6, r * 0.42, petal, hint, 0.008); }
  dot2(b, at, p, q, r * 0.33, heart, hint, 0.013);
}
// Onda de grosor h entre p0 y p1: q = q0 + amp · sin(fase); con `abs`, festón de medias ondas
const wave = (b, at, p0, p1, q0, amp, turns, h, mi, hint, n = 36, abs = false) => b.patch((u, v) => {
  const sn = Math.sin(u * turns * Math.PI * 2);
  return at(lerp(p0, p1, u), q0 + amp * (abs ? Math.abs(sn) : sn) + v * h, 0.008);
}, n, 1, mi, hint);
const costado = (s, X) => (z, y, lift) => [s * (X(z, y) + lift), y, z];      // at() de un costado X(z, y)

// ───────── Furgoneta de los 60: morro plano, techo alto, dos colores, baca con equipaje y flores y ondas pintadas ─────────
function buildHippie(sh) {
  const b = new Builder(), L = 4.3, hl = L / 2, z0 = -hl, hw = 0.86, r = 0.33, ww = 0.2, belt = 1.18, yR = 1.94;
  const e = 0.3, tw = 0.97, ce = 0.3, ct = 0.9, zA = z0 + 0.84, zB = hl - 1.02, xw = hw - ww / 2 - 0.012;
  // caja baja (pintura) y parte alta (color del techo), que asoma del hombro de la caja a la altura de la cintura
  const body = sect([[z0, 0.86, 0.5, 1.1], [z0 + 0.05, 0.97, 0.4, belt - 0.01], [z0 + 0.22, 1, 0.34, belt], [hl - 0.22, 1, 0.34, belt], [hl - 0.05, 0.97, 0.4, belt - 0.01], [hl, 0.88, 0.5, 1.1]], 1, hw);
  b.add(loft(body, 24, e, tw)[0], M.paint);
  const X = flank(body, e, tw);
  const yc = 2 * belt - yR, cab = sect([[z0 + 0.03, 0.9, yc, belt + 0.02], [z0 + 0.3, 0.95, yc, yR - 0.05], [z0 + 0.62, 0.955, yc, yR], [hl - 0.3, 0.955, yc, yR], [hl - 0.07, 0.95, yc, yR - 0.05], [hl - 0.01, 0.92, yc, yR - 0.16]], 1, hw);
  const NR = 28, off = (j) => Math.abs(((j + 0.5) / NR) * Math.PI * 2 - Math.PI);
  const cg = loft(cab, NR, ce, ct, (k, j) => (k === 0 && off(j) < 1.0 ? 1 : 0));      // el paño inclinado del frente es el parabrisas
  b.add(cg[0], M.roof); b.add(cg[1], M.glass);
  const cX = flank(cab, ce, ct), cY = surface(cab, ce, ct);
  for (const s of [-1, 1]) {
    // ventanillas con su goma, juntas de las puertas, manilla, moldura de cintura, pasos de rueda y retrovisor
    for (const [za, zb] of [[z0 + 0.42, z0 + 1.14], [z0 + 1.3, z0 + 2.18], [z0 + 2.34, z0 + 3.22], [z0 + 3.38, z0 + 4.0]]) {
      panel(b, s, cX, za - 0.03, zb + 0.03, 1.27, 1.81, M.black, 0.005, 4);
      panel(b, s, cX, za, zb, 1.3, 1.78, M.glass, 0.009, 4);
    }
    for (const z of [z0 + 0.36, z0 + 1.22]) panel(b, s, X, z - 0.006, z + 0.006, 0.42, 1.08, M.black, 0.014, 3);
    panel(b, s, X, z0 + 1.04, z0 + 1.16, 1.0, 1.03, M.chrome, 0.02);
    band(b, body, X, s, z0 + 0.1, hl - 0.1, 0.87, 0.91, M.chrome, 0.008, 12);
    for (const z of [zA, zB]) arch(b, s, X(z, 0.6), z, r, 0.05, 0.3);
    b.limb([s * (hw - 0.06), 1.36, z0 + 0.4], [s * (hw + 0.13), 1.42, z0 + 0.36], 0.01, 0.01, M.chrome, 5);
    b.cyl(0.07, 0.07, 0.02, s * (hw + 0.15), 1.44, z0 + 0.36, M.chrome, 'z', 12);
    // decoración: dos ondas a lo largo y flores de dos tamaños
    const at = costado(s, X), hint = [s, 0, 0];
    wave(b, at, z0 + 0.12, hl - 0.12, 0.86, 0.045, 3.5, 0.06, M.accent, hint, 40);
    wave(b, at, z0 + 0.12, hl - 0.12, 0.96, 0.045, 3.5, 0.04, M.roof, hint, 40);
    flower(b, at, -0.52, 0.58, 0.17, M.accent, M.roof, hint, 0.3);
    flower(b, at, 0.3, 0.52, 0.12, M.roof, M.accent, hint, 0.9);
    flower(b, at, -0.08, 0.72, 0.075, M.roof, M.accent, hint);
    flower(b, at, zB + 0.66, 0.66, 0.13, M.accent, M.roof, hint, 0.5);
    flower(b, at, z0 + 0.25, 0.7, 0.1, M.roof, M.accent, hint, 0.2);
    // faro redondo con aro, intermitente, piloto y limpiaparabrisas
    b.cyl(0.115, 0.115, 0.06, s * 0.52, 0.8, z0 + 0.005, M.chrome, 'z', 16);
    b.disc(0.095, s * 0.52, 0.8, z0 - 0.026, M.head, 'z-', 16);
    b.box(0.1, 0.045, 0.02, s * 0.52, 1.0, z0 - 0.004, M.head);
    b.box(0.09, 0.2, 0.03, s * 0.64, 0.82, hl + 0.008, M.tail);
    b.box(0.045, 0.17, 0.05, s * 0.44, 0.46, z0 - 0.09, M.chrome);
    b.limb([s * 0.5 - 0.08, 1.24, z0 + 0.02], [s * 0.5 + 0.2, 1.4, z0 + 0.075], 0.008, 0.008, M.black, 4);
  }
  // frente y zaga: flor grande en el morro, paragolpes cromados, tapa del motor con rejilla, luneta y escape
  flower(b, (x, y, lift) => [x, y, z0 - lift], 0, 0.82, 0.2, M.accent, M.roof, [0, 0, -1], 0.3);
  b.box(1.66, 0.1, 0.07, 0, 0.45, z0 - 0.045, M.chrome);
  b.box(1.66, 0.1, 0.07, 0, 0.45, hl + 0.045, M.chrome);
  flower(b, (x, y, lift) => [x, y, hl + lift], 0.36, 0.84, 0.14, M.accent, M.roof, [0, 0, 1], 0.3);
  b.face(1, -0.5, 0.5, 1.32, 1.72, hl - 0.004, M.glass);
  b.box(1.1, 0.012, 0.012, 0, 1.06, hl + 0.002, M.black);
  for (let k = 0; k < 5; k++) b.box(0.34, 0.02, 0.012, -0.3, 0.9 - k * 0.05, hl + 0.002, M.black);
  b.box(0.12, 0.02, 0.03, 0, 0.64, hl + 0.01, M.chrome);
  b.cyl(0.035, 0.035, 0.24, -0.4, 0.3, hl, M.chrome, 'z', 8);
  b.disc(0.027, -0.4, 0.3, hl + 0.121, M.black, 'z+', 8);
  b.box(1.4, 0.16, L - 0.9, 0, 0.37, 0, M.black);
  // baca: largueros, pies y travesaños; encima, una tabla, dos maletas y una manta enrollada
  const za = z0 + 1.0, zb = hl - 0.3, xr = 0.6, yk = yR + 0.13, zm = (za + zb) / 2;
  for (const s of [-1, 1]) {
    b.limb([s * xr, yk, za], [s * xr, yk, zb], 0.016, 0.016, M.chrome, 6);
    for (let k = 0; k < 4; k++) { const z = lerp(za, zb, k / 3); b.limb([s * xr, cY(z, xr) - 0.01, z], [s * xr, yk, z], 0.012, 0.012, M.chrome, 5); }
  }
  for (let k = 0; k < 5; k++) { const z = lerp(za, zb, k / 4); b.limb([-xr, yk, z], [xr, yk, z], 0.012, 0.012, M.chrome, 5); }
  b.add(new THREE.SphereGeometry(1, 12, 6).scale(0.25, 0.032, 1.2).translate(0.3, yk + 0.05, zm + 0.1), M.accent);
  b.box(0.05, 0.012, 1.9, 0.3, yk + 0.078, zm + 0.1, M.roof);
  b.box(0.5, 0.2, 0.7, -0.3, yk + 0.115, za + 0.48, M.paint);
  for (const d of [-0.2, 0.2]) b.box(0.51, 0.21, 0.04, -0.3, yk + 0.115, za + 0.48 + d, M.black);
  b.box(0.44, 0.16, 0.5, -0.3, yk + 0.095, za + 1.24, M.roof);
  b.box(0.12, 0.02, 0.03, -0.3, yk + 0.185, za + 1.24, M.black);
  b.cyl(0.1, 0.1, 0.52, -0.3, yk + 0.115, zb - 0.26, M.accent, 'x', 10);
  for (const d of [-0.14, 0.14]) b.cyl(0.104, 0.104, 0.03, -0.3 + d, yk + 0.115, zb - 0.26, M.black, 'x', 10);
  return { geo: b.build(), kind: 'car', wheels: [[-xw, r, zA], [xw, r, zA], [-xw, r, zB], [xw, r, zB]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', wheelGeo: whitewallWheel(r, ww), rearScale: 1,
    dims: { L: L + 0.16, W: 2 * hw, H: yk + 0.22 }, exhaust: [[-0.4, 0.3, hl + 0.15]], flame: 0.8, hover: 0, glow: [],
    pov: { eye: [-0.4, 1.62, z0 + 0.88], type: 'wheel', wheel: [-0.4, 1.3, z0 + 0.5], wheelR: 0.21, pitch: 0.05 } };
}

// ───────── Cuña de los 70: perfil de una sola línea del morro al techo, zaga alta y truncada, faros escamoteables y alerón ─────────
function buildCuna(sh) {
  const b = new Builder(), hl = 2.1, hw = 0.95, r = 0.3, ww = 0.25, rs = 1.24, cl = 0.13, zf = -1.26, zr = 1.26, e = 0.22, tw = 0.94, ce = 0.34, ct = 0.7, yR = 1.07;
  const line = (z) => 0.41 + (z + hl) * 0.31;      // la línea de la cuña
  const body = sect([[-hl, 0.82, 0.27, 0.4], [-hl + 0.06, 0.94, 0.19, line(-hl + 0.06)], [-1.72, 1, cl + 0.01, line(-1.72)], [-1.02, 1, cl, line(-1.02)], [-0.2, 1, cl, 0.765], [0.8, 1, cl, 0.87],
    [1.62, 1, cl + 0.01, 0.9], [hl - 0.07, 0.98, 0.2, 0.89], [hl, 0.95, 0.3, 0.85]], 1, hw);
  b.add(loft(body, 24, e, tw)[0], M.paint);
  const bY = surface(body, e, tw), X = flank(body, e, tw);
  // habitáculo: el parabrisas sigue la línea del capó; detrás, la cubierta del motor baja hasta la zaga
  const yc = 0.6, cab = sect([[-1.04, 0.84, yc, line(-1.04) + 0.004], [0.03, 0.78, yc, yR], [0.62, 0.78, yc, yR - 0.01], [1.36, 0.84, yc, 0.95], [1.72, 0.86, yc, 0.905]], 1, hw);
  const NR = 28, off = (j) => Math.abs(((j + 0.5) / NR) * Math.PI * 2 - Math.PI);
  const cg = loft(cab, NR, ce, ct, (k, j) => (k === 0 ? +(off(j) < 1.12) : k === 1 ? +(off(j) >= 0.8 && off(j) < 1.5) : 0));
  b.add(cg[0], M.paint); b.add(cg[1], M.glass);
  const cY = surface(cab, ce, ct);
  for (let k = 0; k < 5; k++) { const z = lerp(0.74, 1.28, k / 4); b.box(stAt(cab, z).w * ct * 1.8, 0.014, 0.1, 0, cY(z, 0) + 0.024, z, M.black, 0.16); }      // lamas sobre el motor
  b.ribbon(-0.8, 0.8, -1.1, -1.05, bY, M.black, 0.004, 4);
  b.limb([-0.1, line(-1.0) + 0.012, -1.0], [0.42, line(-0.72) + 0.014, -0.72], 0.008, 0.008, M.black, 4);
  for (const s of [-1, 1]) {
    // faros escamoteables levantados: tapa del color de la carrocería con dos ópticas
    const zp = -1.62, xp = s * 0.56, yp = bY(zp, xp);
    b.box(0.36, 0.14, 0.24, xp, yp + 0.03, zp, M.paint);
    b.face(-1, xp - 0.165, xp + 0.165, yp - 0.03, yp + 0.09, zp - 0.1205, M.black);
    for (const d of [-0.08, 0.08]) b.face(-1, xp + d - 0.065, xp + d + 0.065, yp - 0.015, yp + 0.075, zp - 0.123, M.head);
    b.box(0.24, 0.03, 0.02, s * 0.5, 0.335, -hl - 0.036, M.head);
    // costado: franja, juntas de la puerta, manilla, toma de aire, estribo, pasos de rueda y retrovisor
    band(b, body, X, s, -hl + 0.25, hl - 0.1, 0.18, 0.26, M.accent, 0.007, 20);
    for (const z of [-0.66, 0.5]) panel(b, s, X, z - 0.006, z + 0.006, 0.2, stAt(body, z).y1 - 0.04, M.black, 0.011, 5);
    panel(b, s, X, 0.3, 0.42, 0.7, 0.72, M.black, 0.012);
    panel(b, s, X, 0.62, 0.84, 0.48, 0.74, M.black, 0.009, 3);
    b.box(0.05, 0.07, 1.9, s * (hw - 0.03), cl + 0.02, -0.02, M.black);
    arch(b, s, X(zf, 0.5), zf, r, 0.03, 0.3); arch(b, s, X(zr, 0.5), zr, r, 0.04, 0.36);
    b.box(0.03, 0.07, 0.04, s * 0.84, bY(-0.5, 0.84) + 0.02, -0.5, M.black);
    b.box(0.14, 0.065, 0.08, s * 0.87, bY(-0.5, 0.84) + 0.08, -0.5, M.paint);
    // zaga: pilotos y escapes; alerón sobre dos soportes, con derivas
    b.box(0.44, 0.1, 0.02, s * 0.56, 0.68, hl + 0.008, M.tail);
    b.box(0.16, 0.1, 0.02, s * 0.2, 0.68, hl + 0.008, M.tail);
    for (const d of [-0.06, 0.06]) { b.cyl(0.04, 0.04, 0.16, s * 0.25 + d, 0.3, hl, M.chrome, 'z', 10); b.disc(0.031, s * 0.25 + d, 0.3, hl + 0.081, M.black, 'z+', 10); }
    b.plate([[hl - 0.38, 0.89], [hl - 0.22, 1.1], [hl - 0.06, 1.1], [hl - 0.1, 0.89]], 0.025, s * 0.5, M.black);
    b.plate([[hl - 0.3, 1.05], [hl - 0.27, 1.17], [hl + 0.02, 1.18], [hl + 0.02, 1.05]], 0.02, s * 0.9, M.roof);
  }
  b.box(1.79, 0.028, 0.27, 0, 1.105, hl - 0.13, M.roof, -0.1);
  b.box(1.62, 0.075, 0.05, 0, 0.33, -hl - 0.012, M.black);
  b.box(1.5, 0.06, 0.3, 0, 0.17, -hl + 0.2, M.black);
  b.face(1, -0.84, 0.84, 0.54, 0.82, hl + 0.003, M.black);
  b.box(1.72, 0.07, 0.06, 0, 0.43, hl + 0.01, M.black);
  b.box(1.5, 0.1, 0.24, 0, 0.24, hl - 0.12, M.black);
  b.box(1.5, 0.12, 3.2, 0, 0.2, 0, M.black);
  const xf = hw - ww / 2 - 0.012, xr = hw - ww * rs / 2 - 0.012;
  return { geo: b.build(), kind: 'car', wheels: [[-xf, r, zf], [xf, r, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: rs,
    dims: { L: 2 * hl + 0.06, W: 2 * hw, H: 1.18 }, exhaust: [[-0.25, 0.3, hl + 0.1], [0.25, 0.3, hl + 0.1]], flame: 1.2, hover: 0, glow: [],
    pov: { eye: [-0.36, 0.96, 0.22], type: 'wheel', wheel: [-0.36, 0.75, -0.19], wheelR: 0.16, pitch: 0.02 } };
}

// ───────── Gran turismo de los 60: cupé 2+2 de capó largo y zaga en caída, boca ovalada, cromados y llantas de radios ─────────
function buildEspia(sh) {
  const b = new Builder(), hl = 2.26, hw = 0.84, r = 0.34, ww = 0.19, cl = 0.17, zf = -1.4, zr = 1.26, e = 0.5, tw = 0.9, ce = 0.5, ct = 0.76, belt = 0.92, yR = 1.3;
  const body = sect([[-hl, 0.5, 0.42, 0.66], [-hl + 0.07, 0.72, 0.32, 0.75], [-1.9, 0.93, 0.23, 0.83], [zf, 1, cl + 0.01, 0.88], [-0.55, 1, cl, belt], [0.4, 1, cl, belt - 0.01], [zr, 1, cl + 0.01, 0.885],
    [1.9, 0.93, 0.24, 0.8], [hl - 0.07, 0.78, 0.33, 0.71], [hl, 0.6, 0.43, 0.63]], 1, hw);
  b.add(loft(body, 26, e, tw)[0], M.paint);
  const bY = surface(body, e, tw), X = flank(body, e, tw);
  const yc = 2 * belt - yR, cab = sect([[-0.57, 0.88, yc, belt + 0.01], [-0.12, 0.85, yc, 1.215], [0.1, 0.84, yc, 1.285], [0.45, 0.84, yc, yR], [0.85, 0.83, yc, 1.25], [1.25, 0.8, yc, 1.12], [1.74, 0.75, yc, 0.9], [2.0, 0.62, yc, 0.78]], 1, hw);
  const NR = 28, off = (j) => Math.abs(((j + 0.5) / NR) * Math.PI * 2 - Math.PI);
  const cg = loft(cab, NR, ce, ct, (k, j) => { const o = off(j); return k === 0 ? +(o < 1.05) : k >= 1 && k <= 3 ? +(o >= 0.85 && o < 1.5) : k === 5 ? +(o < 0.9) : 0; });      // parabrisas, ventanillas y luneta
  b.add(cg[0], M.roof); b.add(cg[1], M.glass);
  const cX = flank(cab, ce, ct);
  // capó: toma de aire baja y juntas; boca ovalada con aro y barras
  const sc = loft(sect([[-1.56, 0.13, 0.8, 0.9], [-1.3, 0.16, 0.8, 0.928], [-0.76, 0.1, 0.84, 0.93]]), 12, 0.6, 0.8, (k) => (k < 0 ? 1 : 0));
  b.add(sc[0], M.paint); b.add(sc[1], M.black);
  const oval = (k0, d0, d1, zz) => (u, v) => { const a = u * Math.PI * 2, k = lerp(k0, 1, v), d = lerp(d0, d1, v); return [Math.cos(a) * (0.235 * k + d), 0.52 + Math.sin(a) * (0.08 * k + d), zz]; };
  b.patch(oval(0, 0, 0, -hl - 0.004), 20, 1, M.black, [0, 0, -1]);
  b.patch(oval(1, 0, 0.022, -hl - 0.012), 20, 1, M.chrome, [0, 0, -1]);
  for (const y of [0.495, 0.545]) b.box(0.42, 0.008, 0.01, 0, y, -hl - 0.008, M.chrome);
  b.box(0.01, 0.15, 0.01, 0, 0.52, -hl - 0.008, M.chrome);
  for (const s of [-1, 1]) {
    // faros en la punta de las aletas, paragolpes partidos con sus topes y limpiaparabrisas
    b.cyl(0.108, 0.125, 0.4, s * 0.56, 0.675, -hl + 0.3, M.paint, 'z', 14);
    b.cyl(0.112, 0.112, 0.03, s * 0.56, 0.675, -hl + 0.095, M.chrome, 'z', 16);
    b.disc(0.092, s * 0.56, 0.675, -hl + 0.079, M.head, 'z-', 16);
    b.tube([[s * 0.2, 0.4, -hl - 0.07], [s * 0.5, 0.4, -hl - 0.03], [s * 0.76, 0.42, -hl + 0.24]], 0.028, M.chrome, 6);
    b.box(0.045, 0.13, 0.05, s * 0.3, 0.42, -hl - 0.075, M.chrome);
    b.box(0.045, 0.13, 0.05, s * 0.34, 0.43, hl + 0.05, M.chrome);
    b.limb([s * 0.5 - 0.1, belt + 0.03, -0.53], [s * 0.5 + 0.16, belt + 0.14, -0.41], 0.007, 0.007, M.chrome, 4);
    // costado: cromados de la cintura y del estribo, filete, juntas, manilla, branquias, pasos de rueda, montante y retrovisor
    band(b, body, X, s, -1.1, 1.75, 0.94, 0.975, M.chrome, 0.008, 14);
    band(b, body, X, s, -hl + 0.4, hl - 0.3, 0.6, 0.622, M.accent, 0.007, 22);
    band(b, body, X, s, zf + r + 0.1, zr - r - 0.1, 0.04, 0.1, M.chrome, 0.008, 8);
    for (const z of [-0.5, 0.52]) panel(b, s, X, z - 0.006, z + 0.006, 0.3, belt - 0.06, M.black, 0.01, 6);
    panel(b, s, X, 0.34, 0.46, 0.8, 0.82, M.chrome, 0.02);
    for (let k = 0; k < 3; k++) panel(b, s, X, zf + 0.52 + k * 0.06, zf + 0.545 + k * 0.06, 0.5, 0.67, M.black, 0.009, 2);
    arch(b, s, X(zf, 0.5), zf, r, 0.04, 0.3); arch(b, s, X(zr, 0.5), zr, r, 0.04, 0.3);
    b.side(s, 0.43, 0.47, belt + 0.03, yR - 0.08, cX, M.chrome, 0.005);
    b.limb([s * (hw - 0.04), belt + 0.01, -0.36], [s * (hw + 0.08), belt + 0.07, -0.38], 0.008, 0.008, M.chrome, 4);
    b.cyl(0.055, 0.055, 0.02, s * (hw + 0.09), belt + 0.09, -0.38, M.chrome, 'z', 12);
    // zaga: piloto vertical con su marco y escape
    b.box(0.095, 0.2, 0.05, s * 0.47, 0.6, hl - 0.062, M.chrome);
    b.box(0.07, 0.175, 0.05, s * 0.47, 0.6, hl - 0.05, M.tail);
    b.cyl(0.034, 0.034, 0.3, s * 0.3, 0.27, hl - 0.1, M.chrome, 'z', 10);
    b.disc(0.026, s * 0.3, 0.27, hl + 0.051, M.black, 'z+', 10);
  }
  b.tube([[-0.78, 0.43, hl - 0.24], [-0.52, 0.43, hl + 0.03], [0.52, 0.43, hl + 0.03], [0.78, 0.43, hl - 0.24]], 0.028, M.chrome, 6);
  b.ribbon(-0.6, 0.6, -0.66, -0.648, bY, M.black, 0.004, 6);
  b.ribbon(-0.5, 0.5, 2.0, 2.012, bY, M.black, 0.004, 6);
  b.cyl(0.045, 0.045, 0.02, 0.56, bY(1.62, 0.56) + 0.006, 1.62, M.chrome, 'y', 10);
  b.box(0.16, 0.025, 0.03, 0, 0.6, hl + 0.004, M.chrome);
  b.box(1.2, 0.14, 3.5, 0, 0.28, 0, M.black);
  const xw = hw - ww / 2 - 0.02;
  return { geo: b.build(), kind: 'car', wheels: [[-xw, r, zf], [xw, r, zf], [-xw, r, zr], [xw, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', wheelGeo: legendWheel(r, ww, { tyre: 0.085, wire: 1 }), rearScale: 1,
    dims: { L: 2 * hl + 0.14, W: 2 * hw, H: yR }, exhaust: [[-0.3, 0.27, hl + 0.08], [0.3, 0.27, hl + 0.08]], flame: 1.05, hover: 0, glow: [],
    pov: { eye: [-0.36, 1.14, 0.3], type: 'wheel', wheel: [-0.36, 0.9, -0.12], wheelR: 0.19, pitch: 0.02 } };
}

// ───────── Bala de los años 20: carrocería estrecha con cola en punta, radiador vertical, ruedas finas de radios al aire y piloto a la intemperie ─────────
function buildBala(sh) {
  const b = new Builder(), r = 0.37, ww = 0.11, zf = -1.32, zr = 1.12, wx = 0.68, e = 0.62, tw = 0.86, zN = -1.62;
  const body = sect([[zN, 0.25, 0.44, 0.99], [-0.3, 0.335, 0.38, 1.05], [0.5, 0.36, 0.36, 1.02], [1.1, 0.3, 0.38, 0.95], [1.6, 0.18, 0.46, 0.84], [1.95, 0.07, 0.57, 0.73], [2.08, 0.012, 0.63, 0.67]]);
  const pit = openPit(body, -0.2, 0.52);
  b.add(loft(body, 28, e, tw, pit.slot)[0], M.paint);
  pitInside(b, body, pit, e, tw, 0.5);
  const my = surface(body, e, tw), sX = flank(body, e, tw), topW = (z) => stAt(body, z).w * tw * 0.98;
  // radiador vertical: calandra niquelada, panal, tapón y manivela de arranque
  const rad = loft(sect([[zN - 0.12, 0.265, 0.43, 1.01], [zN + 0.01, 0.265, 0.43, 1.01]]), 16, 0.3, 0.9, (k) => (k < 0 ? 1 : 0));
  b.add(rad[0], M.chrome); b.add(rad[1], M.black);
  for (const y of [0.46, 0.98]) b.box(0.5, 0.06, 0.02, 0, y, zN - 0.122, M.chrome);
  for (const x of [-0.235, 0, 0.235]) b.box(x ? 0.05 : 0.016, 0.5, 0.02, x, 0.72, zN - 0.122, M.chrome);
  b.cyl(0.035, 0.028, 0.06, 0, 1.04, zN - 0.05, M.chrome, 'y', 8);
  b.tube([[0, 0.4, zN - 0.1], [0, 0.4, zN - 0.26], [0.09, 0.32, zN - 0.26]], 0.012, M.chrome, 5);
  // capó: dos correas de cuero con hebilla y persianas en los costados
  for (const z of [-1.3, -0.66]) {
    b.ribbon(-topW(z), topW(z), z - 0.03, z + 0.03, my, M.roof, 0.007, 10);
    for (const s of [-1, 1]) { panel(b, s, sX, z - 0.03, z + 0.03, 0.5, stAt(body, z).y1 - 0.07, M.roof, 0.007, 5); b.box(0.02, 0.05, 0.075, s * (sX(z, 0.86) + 0.012), 0.86, z, M.chrome); }
  }
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const z = -1.2 + k * 0.058 + (k > 4 ? 0.14 : 0); panel(b, s, sX, z, z + 0.022, 0.62, 0.86, M.black, 0.005, 2); }
  // parabrisas mínimo, volante grande de cuatro radios, respaldo, tapón de llenado y piloto con casco de cuero y gafas
  b.quad([-0.17, 1.06, -0.24], [0.17, 1.06, -0.24], [0.17, 1.19, -0.2], [-0.17, 1.19, -0.2], M.glass, [0, 0.2, -1]);
  b.tube([[-0.17, 1.04, -0.24], [-0.17, 1.19, -0.2], [0.17, 1.19, -0.2], [0.17, 1.04, -0.24]], 0.008, M.chrome, 4);
  const wc = [0, 1.02, 0.06], swm = new THREE.Matrix4().makeRotationX(-0.45).setPosition(wc[0], wc[1], wc[2]);
  b.add(new THREE.TorusGeometry(0.19, 0.014, 6, 22), M.black, swm);
  for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(0.018, 0.18, 0.006).translate(0, 0.095, 0).rotateZ(k * Math.PI / 2 + Math.PI / 4), M.chrome, swm);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8).rotateX(Math.PI / 2), M.chrome, swm);
  b.limb([0, 0.88, -0.2], wc, 0.016, 0.016, M.black, 6);
  b.box(0.5, 0.5, 0.05, 0, 0.78, 0.5, M.roof, 0.1);
  b.cyl(0.045, 0.045, 0.03, 0.08, my(1.0, 0.08) + 0.01, 1.0, M.chrome, 'y', 10);
  const eye = chauffeur(b, 0, [0.66, 0.3], [1.13, 0.4], [1.35, 0.38], (s) => [s * 0.17, wc[1] + 0.03, wc[2] + 0.03], -0.12, 'bowl');
  // bastidor: largueros con sus manos delanteras, ballestas, ejes rígidos, tambores y tirantes
  for (const s of [-1, 1]) {
    b.box(0.05, 0.085, 3.0, s * 0.3, 0.41, -0.3, M.black);
    b.tube([[s * 0.3, 0.41, -1.78], [s * 0.3, 0.38, -1.92], [s * 0.3, 0.3, -1.99]], 0.026, M.black, 5);
    b.box(0.045, 0.028, 0.84, s * 0.3, 0.305, zf - 0.1, M.black, 0.03);
    b.box(0.045, 0.028, 0.7, s * 0.3, 0.33, zr - 0.2, M.black, -0.06);
    for (const [z, x] of [[zf, wx], [zr, wx]]) b.cyl(0.16, 0.16, 0.05, s * (x - 0.09), r, z, M.black, 'x', 14);
    b.limb([s * 0.3, 0.41, zf + 0.5], [s * (wx - 0.1), r - 0.04, zf], 0.012, 0.012, M.black, 4);
    b.limb([s * 0.3, 0.41, zr - 0.6], [s * (wx - 0.1), r + 0.05, zr], 0.012, 0.012, M.black, 4);
    // dorsal en un círculo a cada lado de la cola y pilotos pequeños
    b.patch((u, v) => { const a = u * Math.PI * 2, z = 1.02 + Math.cos(a) * 0.17 * v, y = 0.68 + Math.sin(a) * 0.17 * v; return [s * (sX(z, y) + 0.006), y, z]; }, 18, 1, M.accent, [s, 0, 0]);
    digits(b, '4', (u, v) => { const z = 1.02 - s * (u - 0.5) * 0.15, y = 0.57 + v * 0.22; return [s * (sX(z, y) + 0.012), y, z]; }, M.black, [s, 0, 0]);
    b.limb([s * 0.12, 0.6, 1.62], [s * 0.22, 0.58, 1.66], 0.008, 0.008, M.chrome, 4);
    b.cyl(0.046, 0.046, 0.05, s * 0.22, 0.58, 1.68, M.chrome, 'z', 10);
    b.disc(0.039, s * 0.22, 0.58, 1.706, M.tail, 'z+', 10);
  }
  b.limb([-0.3, 0.3, -1.99], [0.3, 0.3, -1.99], 0.02, 0.02, M.black, 5);
  b.limb([-wx + 0.06, r, zf], [wx - 0.06, r, zf], 0.026, 0.026, M.black, 6);
  b.limb([-wx + 0.06, r, zr], [wx - 0.06, r, zr], 0.03, 0.03, M.black, 6);
  b.sph(0.1, 0, r, zr, M.black, 1, 1, 1.1);
  // escape libre por el costado izquierdo, palanca del freno por el derecho y retrovisor
  const px = (z, y) => -(sX(z, y) + 0.05), pipe = [-0.9, -0.2, 0.6, 1.3].map((z) => [px(z, 0.56), 0.56, z]), end = [pipe[3][0] - 0.02, 0.56, 1.62];
  b.tube(pipe, 0.032, M.chrome, 6);
  b.limb(pipe[3], end, 0.032, 0.045, M.chrome, 8);
  b.disc(0.038, end[0], 0.56, 1.621, M.black, 'z+', 8);
  for (let k = 0; k < 4; k++) { const z = -1.36 + k * 0.17; b.limb([-(sX(z, 0.66) - 0.02), 0.66, z], [px(z + 0.2, 0.56), 0.56, z + 0.2], 0.018, 0.018, M.chrome, 5); }
  b.limb([0.4, 0.6, 0.06], [0.43, 1.0, -0.08], 0.012, 0.012, M.chrome, 5);
  b.sph(0.028, 0.43, 1.02, -0.085, M.black);
  b.limb([0.3, 1.0, -0.22], [0.42, 1.1, -0.2], 0.007, 0.007, M.chrome, 4);
  b.cyl(0.045, 0.045, 0.02, 0.44, 1.12, -0.2, M.chrome, 'z', 10);
  return { geo: b.build(), kind: 'car', wheels: [[-wx, r, zf], [wx, r, zf], [-wx, r, zr], [wx, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: 1,
    wheelGeo: legendWheel(r, ww, { tyre: 0.075, round: 1, wire: 1 }),
    dims: { L: 4.1, W: 2 * wx + ww, H: 1.5 }, exhaust: [[end[0], 0.56, 1.67]], flame: 1.1, hover: 0, glow: [],
    pov: { eye, type: 'own', wheel: null, wheelR: 0, pitch: 0.07 } };
}

// ───────── Aerodeslizador: casco sobre un faldón de goma, cabina delante y, detrás, una hélice carenada con timones. No lleva ruedas: flota ─────────
function buildHover(sh) {
  const b = new Builder(), hl = 2.5, hw = 1.15, h0 = -0.2, yD = 0.48, yP = 1.42, zP = 1.92, R = 0.8, beacons = [];      // h0: borde del faldón · yD: cubierta · hélice
  // faldón: colchón negro de sección redondeada, con las costuras de sus gajos
  const skirt = sect([[-hl - 0.1, 0.35, -0.06, 0.2], [-hl + 0.08, 0.72, -0.17, 0.27], [-hl + 0.5, 0.95, h0, 0.3], [-1.2, 1.04, h0, 0.3], [1.9, 1.04, h0, 0.3], [hl - 0.3, 0.97, h0, 0.3],
    [hl, 0.8, -0.16, 0.27], [hl + 0.1, 0.5, -0.06, 0.2]], 1, hw);
  b.add(loft(skirt, 24, 0.8, 1)[0], M.tire);
  const kX = flank(skirt, 0.8, 1);
  for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const z = -2.0 + k * 0.42; b.side(s, z - 0.012, z + 0.012, -0.15, 0.16, kX, M.black, 0.004); }
  // casco con su franja y cubierta
  const hull = sect([[-hl + 0.02, 0.4, 0.16, 0.3], [-hl + 0.2, 0.74, 0.14, 0.4], [-hl + 0.7, 0.93, 0.12, yD - 0.02], [-1.0, 1, 0.12, yD], [1.9, 1, 0.12, yD], [hl - 0.25, 0.95, 0.12, yD - 0.02], [hl - 0.04, 0.8, 0.14, 0.4]], 1, hw - 0.07);
  b.add(loft(hull, 24, 0.3, 0.92)[0], M.paint);
  const hX = flank(hull, 0.3, 0.92), hY = surface(hull, 0.3, 0.92);
  for (const s of [-1, 1]) band(b, hull, hX, s, -hl + 0.3, hl - 0.3, 0.42, 0.7, M.accent, 0.006, 22);
  // cabina: parabrisas alto, ventanillas y techo de otro color
  const cab = sect([[-1.95, 0.5, -0.1, 0.52], [-1.5, 0.7, -0.1, 1.12], [-0.8, 0.74, -0.1, 1.24], [-0.1, 0.72, -0.1, 1.22], [0.36, 0.6, -0.1, 0.92]], 1, hw);
  const NR = 24, off = (j) => Math.abs(((j + 0.5) / NR) * Math.PI * 2 - Math.PI), ce = 0.45, ct = 0.8;
  const cg = loft(cab, NR, ce, ct, (k, j) => (k === 0 ? +(off(j) < 1.25) : k > 0 && k < 3 && off(j) < 0.7 ? 2 : 0));
  b.add(cg[0], M.paint); b.add(cg[1], M.glass); b.add(cg[2], M.roof);
  const cX = flank(cab, ce, ct), cY = surface(cab, ce, ct);
  for (const s of [-1, 1]) {
    for (const [za, zb] of [[-1.42, -0.82], [-0.72, -0.14]]) { panel(b, s, cX, za - 0.025, zb + 0.025, 0.755, 1.105, M.black, 0.005, 3); panel(b, s, cX, za, zb, 0.78, 1.08, M.glass, 0.009, 3); }
    b.limb([s * 0.3 - 0.1, 0.6, -1.9], [s * 0.3 + 0.14, 0.86, -1.72], 0.008, 0.008, M.black, 4);
    // faros en la proa, pilotos en la popa, barandilla y cornamusas
    b.box(0.2, 0.07, 0.05, s * 0.5, 0.36, -hl + 0.14, M.head);
    b.box(0.22, 0.07, 0.04, s * 0.6, 0.31, hl - 0.03, M.tail);
    b.tube([[s * 0.5, yD - 0.02, -2.12], [s * 0.5, yD + 0.2, -2.1], [s * 0.94, yD + 0.2, -1.5], [s * 0.94, yD, -1.36]], 0.014, M.chrome, 5);
    for (const z of [0.2, 1.2]) b.box(0.05, 0.05, 0.16, s * 0.95, yD + 0.025, z, M.chrome);
    // motor: tomas de aire, escapes de la turbina y soportes del carenado
    b.box(0.02, 0.2, 0.5, s * 0.53, 0.72, 0.86, M.black);
    b.cyl(0.055, 0.065, 0.3, s * 0.36, 0.86, 1.46, M.chrome, 'z', 10);
    b.disc(0.05, s * 0.36, 0.86, 1.611, M.black, 'z+', 10);
    b.plate([[zP - 0.2, yD - 0.02], [zP - 0.12, yP - R * 0.74], [zP + 0.16, yP - R * 0.74], [zP + 0.24, yD - 0.02]], 0.05, s * 0.56, M.paint);
  }
  b.add(loft(sect([[0.3, 0.54, yD - 0.05, 0.92], [1.0, 0.5, yD - 0.05, 0.9], [1.62, 0.3, yD - 0.05, 0.86]]), 14, 0.4, 0.86)[0], M.paint);
  b.plate([[1.3, 0.8], [zP - 0.1, yP + 0.04], [zP + 0.1, yP + 0.04], [zP + 0.1, 0.5], [1.3, 0.5]], 0.09, 0, M.paint);
  // carenado de la hélice (un aro de perfil de ala), buje, rejilla de protección y tres timones
  b.add(lathe([[R, -0.25], [R + 0.06, -0.21], [R + 0.085, -0.02], [R + 0.05, 0.22], [R + 0.012, 0.27], [R - 0.012, 0.2], [R - 0.02, -0.1], [R, -0.25]], 28).rotateY(-Math.PI / 2).translate(0, yP, zP), M.paint);
  b.add(new THREE.TorusGeometry(R + 0.05, 0.022, 5, 28).translate(0, yP, zP - 0.235), M.accent);
  b.cyl(0.12, 0.13, 0.2, 0, yP, zP - 0.04, M.chrome, 'z', 12);
  b.add(new THREE.SphereGeometry(0.13, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 1.5).translate(0, yP, zP + 0.06), M.chrome);
  for (const q of [0.4, 0.68]) b.add(new THREE.TorusGeometry(R * q, 0.009, 4, 20).translate(0, yP, zP - 0.2), M.black);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.26; b.limb([Math.cos(a) * 0.1, yP + Math.sin(a) * 0.1, zP - 0.2], [Math.cos(a) * R, yP + Math.sin(a) * R, zP - 0.2], 0.009, 0.009, M.black, 4); }
  for (const x of [-0.4, 0, 0.4]) {
    const h = Math.sqrt(R * R - x * x) - 0.04;
    b.plate([[zP + 0.3, yP - h], [zP + 0.3, yP + h], [zP + 0.66, yP + h * 0.9], [zP + 0.66, yP - h * 0.9]], 0.03, x, M.accent);
  }
  for (const d of [-1, 1]) b.limb([-0.44, yP + d * 0.62, zP + 0.36], [0.44, yP + d * 0.62, zP + 0.36], 0.014, 0.014, M.chrome, 5);
  // techo de la cabina: baliza ámbar, foco y antena; luces de costado (roja a babor y verde a estribor)
  const yT = cY(-0.7, 0);
  b.cyl(0.06, 0.05, 0.03, 0, yT + 0.012, -0.7, M.black, 'y', 10);
  beacons.push([0, yT + 0.075, -0.7, 0xffa01a, 0, 0.7, [0.09, 0.09, 0.09]]);
  b.cyl(0.07, 0.085, 0.12, 0, yT + 0.07, -1.2, M.chrome, 'z', 12);
  b.disc(0.062, 0, yT + 0.07, -1.262, M.head, 'z-', 12);
  b.limb([0.4, cY(-0.3, 0.4), -0.3], [0.4, yT + 0.75, -0.14], 0.007, 0.004, M.black, 4);
  beacons.push([-0.78, 0.98, -0.5, 0xff2414, 2, 0.3, [0.03, 0.07, 0.1]], [0.78, 0.98, -0.5, 0x22e060, 2, 0.3, [0.03, 0.07, 0.1]]);
  // hélice de cinco palas: pieza aparte, que el juego hace girar
  const p = new Builder();
  for (let k = 0; k < 5; k++) {
    const m = new THREE.Matrix4().makeRotationZ((k / 5) * Math.PI * 2).multiply(new THREE.Matrix4().makeRotationY(0.55));
    p.add(new THREE.BoxGeometry(0.2, R - 0.14, 0.022).translate(0, (R - 0.14) / 2 + 0.1, 0), M.black, m);
    p.add(new THREE.BoxGeometry(0.2, 0.08, 0.026).translate(0, R - 0.085, 0), M.accent, m);
  }
  return { geo: b.build(), kind: 'fly', wheels: [], frontWheels: 0, wheelR: 0.35, wheelW: 0.3, wheelStyle: null, rearScale: 1,
    dims: { L: 2 * hl + 0.2, W: 2 * hw * 1.04, H: yP + R + 0.09 }, exhaust: [[-0.36, 0.86, 1.64], [0.36, 0.86, 1.64]], flame: 0.55, hover: sh.hover || 0.3, glow: [], beacons,
    spin: [{ geo: p.build(), at: [0, yP, zP + 0.02], rx: 0, w: 27 }],
    pov: { eye: [-0.3, 1.03, -0.92], type: 'wheel', wheel: [-0.3, 0.78, -1.34], wheelR: 0.17, pitch: 0.05 } };
}

// Estrella de cinco puntas tallada en facetas, de cara a los costados (o, con `lon`, de cara a proa y popa): radio R, grueso t en el centro; centro en (y, z)
function starGem(b, R, t, y, z, mi, lon) {
  const pos = [], nor = [], P = [];
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + (k / 10) * Math.PI * 2, q = k % 2 ? R * 0.42 : R; P.push([0, y + Math.sin(a) * q, z + Math.cos(a) * q]); }
  for (const s of [-1, 1]) for (let k = 0; k < 10; k++) {
    const A = [s * t, y, z], B = P[k], C = P[(k + 1) % 10], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(n[0], n[1], n[2]) || 1, f = n[0] * s < 0;
    n = n.map((c) => (f ? -c : c) / l);
    for (const q of (f ? [A, C, B] : [A, B, C])) { pos.push(q[0], q[1], q[2]); nor.push(n[0], n[1], n[2]); }
  }
  if (lon) for (let i = 0; i < pos.length; i += 3) { const x = pos[i], nx = nor[i]; pos[i] = pos[i + 2] - z; pos[i + 2] = z - x; nor[i] = nor[i + 2]; nor[i + 2] = -nx; }      // cuarto de vuelta sobre el mástil
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  b.add(g, mi);
  return P;
}

// ───────── Carroza de desfile: plataforma con faldón hasta el suelo, guirnaldas, banderines, globos, una estrella gigante (dos cruzadas) y bombillas de colores ─────────
function buildCarroza(sh) {
  const b = new Builder(), L = 7.2, hl = L / 2, hw = 1.2, r = 0.3, ww = 0.2, yD = 1.0, e = 0.14, zA = -hl + 1.5, zB = hl - 1.4, beacons = [];
  const LAMPS = [0xff2a2a, 0xffc21a, 0x2ee06a, 0x2a8cff, 0xff4fd0];
  // plataforma: proa redondeada, faldón con festón y cenefa, y dos guirnaldas colgadas de borlas
  const base = sect([[-hl, 0.3, 0.16, yD - 0.12], [-hl + 0.1, 0.52, 0.13, yD - 0.03], [-hl + 0.45, 0.8, 0.12, yD], [-hl + 1.1, 1, 0.12, yD], [hl - 0.5, 1, 0.12, yD], [hl - 0.1, 0.93, 0.12, yD - 0.02], [hl, 0.82, 0.15, yD - 0.1]], 1, hw);
  b.add(loft(base, 24, e, 1)[0], M.paint);
  const X = flank(base, e, 1);
  for (const s of [-1, 1]) {
    const at = costado(s, X), hint = [s, 0, 0], za = -hl + 1.1, zb = hl - 0.5, n = 7, dz = (zb - za) / n;
    wave(b, at, za, zb, 0.13, 0.16, n, 0.1, M.roof, hint, 56, true);
    band(b, base, X, s, -hl + 0.5, hl - 0.12, 0.86, 0.95, M.roof, 0.007, 16);
    for (let k = 0; k < n; k++) {
      const z0 = za + k * dz;
      b.patch((u, v) => at(z0 + u * dz, 0.84 - 0.26 * 4 * u * (1 - u) - v * 0.08, 0.012), 8, 1, M.accent, hint);
      b.patch((u, v) => at(z0 + u * dz, 0.86 - 0.12 * 4 * u * (1 - u) - v * 0.05, 0.016), 8, 1, M.roof, hint);
    }
    for (let k = 0; k <= n; k++) {
      const z = za + k * dz;
      b.add(new THREE.SphereGeometry(0.075, 7, 5).translate(s * (X(z, 0.86) + 0.05), 0.86, z), M.accent);
      if (k < n) beacons.push([s * (X(z, 0.9) + 0.02), yD + 0.06, z + dz / 2, LAMPS[(k + (s > 0 ? 2 : 0)) % 5], (k + (s > 0 ? 1 : 0)) % 2, 0.42, [0.09, 0.09, 0.09]]);
    }
    // ventanilla lateral del conductor, faro, piloto y bombillas fijas en la proa
    b.side(s, -hl + 0.12, -hl + 1.0, 0.6, 0.84, X, M.glass, 0.006);
    b.cyl(0.085, 0.085, 0.04, s * 0.2, 0.4, -hl - 0.0, M.chrome, 'z', 12);
    b.disc(0.07, s * 0.2, 0.4, -hl - 0.021, M.head, 'z-', 12);
    b.box(0.2, 0.1, 0.03, s * 0.72, 0.5, hl + 0.004, M.tail);
  }
  b.face(-1, -0.33, 0.33, 0.6, 0.84, -hl - 0.004, M.glass);
  b.cyl(0.04, 0.04, 0.2, 0.5, 0.2, hl - 0.02, M.chrome, 'z', 8);
  b.disc(0.031, 0.5, 0.2, hl + 0.081, M.black, 'z+', 8);
  // segundo piso con su cenefa, pedestal y la estrella sobre un mástil
  const zS = 0.5, tier = sect([[zS - 1.9, 0.5, yD - 0.02, 1.36], [zS - 1.7, 0.7, yD - 0.02, 1.42], [zS + 1.7, 0.7, yD - 0.02, 1.42], [zS + 1.9, 0.5, yD - 0.02, 1.36]], 1, hw), tX = flank(tier, 0.2, 1);
  b.add(loft(tier, 20, 0.2, 1)[0], M.roof);
  for (const s of [-1, 1]) wave(b, costado(s, tX), zS - 1.6, zS + 1.6, 1.3, -0.14, 5, 0.06, M.accent, [s, 0, 0], 40, true);
  b.cyl(0.5, 0.42, 0.3, 0, 1.56, zS, M.paint, 'y', 16);
  b.cyl(0.52, 0.52, 0.05, 0, 1.44, zS, M.accent, 'y', 16);
  b.cyl(0.06, 0.05, 0.5, 0, 1.9, zS, M.chrome, 'y', 8);
  const yS = 2.62, tips = starGem(b, 0.85, 0.2, yS, zS, M.accent);
  starGem(b, 0.85, 0.2, yS, zS, M.accent, true);      // y otra cruzada, para que se vea también desde atrás
  for (let k = 0; k < 10; k += 2) b.add(new THREE.SphereGeometry(0.055, 7, 5).translate(0, tips[k][1], tips[k][2]), M.head);
  beacons.push([0, yS + 0.93, zS, 0xfff2c0, 2, 0.8, [0.08, 0.08, 0.08]]);
  // banderines de la punta de la estrella a un mástil en la proa y a otro en la popa
  const top = [0, yS + 0.86, zS], MI = [M.accent, M.roof, M.paint];
  for (const zm of [-hl + 0.6, hl - 0.4]) {
    const foot = [0, yD + 0.9, zm], n = 9;
    b.limb([0, yD, zm], foot, 0.022, 0.016, M.chrome, 6);
    b.add(new THREE.SphereGeometry(0.05, 7, 5).translate(0, yD + 0.93, zm), M.accent);
    const at = (t) => [0, lerp(top[1], foot[1], t) - 0.5 * 4 * t * (1 - t) * 0.6, lerp(top[2], foot[2], t)];
    for (let k = 0; k < n; k++) {
      const p0 = at((k + 0.12) / n), p1 = at((k + 0.88) / n), tip = [0, (p0[1] + p1[1]) / 2 - 0.3, (p0[2] + p1[2]) / 2];
      for (const s of [-1, 1]) b.quad(p0, p1, tip, tip, MI[k % 3], [s, 0, 0]);
    }
    for (let k = 0; k < 6; k++) b.limb(at(k / 6), at((k + 1) / 6), 0.006, 0.006, M.black, 3);
  }
  // globos sujetos a la proa y a la popa
  for (const [x, y, z, rr, mi] of [[-0.55, 2.3, -hl + 1.5, 0.34, M.accent], [0.5, 2.0, -hl + 1.25, 0.3, M.roof], [0.2, 2.62, -hl + 1.9, 0.27, M.paint], [0.6, 2.25, hl - 0.9, 0.3, M.accent], [-0.55, 2.0, hl - 1.1, 0.27, M.paint]]) {
    b.add(new THREE.SphereGeometry(rr, 12, 8).scale(1, 1.14, 1).translate(x, y, z), mi);
    b.limb([x * 0.8, yD, z + 0.1], [x, y - rr * 1.12, z], 0.005, 0.005, M.black, 3);
  }
  b.box(1.9, 0.1, L - 1.0, 0, 0.2, 0, M.black);
  const xw = hw - 0.3;
  return { geo: b.build(), kind: 'car', wheels: [[-xw, r, zA], [xw, r, zA], [-xw, r, zB], [xw, r, zB]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L, W: 2 * hw, H: yS + 0.95 }, exhaust: [[0.5, 0.2, hl + 0.1]], flame: 0.8, hover: 0, glow: [], beacons,
    pov: { eye: [0, 0.9, -hl + 0.8], type: 'wheel', wheel: [0, 0.64, -hl + 0.42], wheelR: 0.2, pitch: 0.03 } };
}

const LEYENDAS_D = { hippie: buildHippie, cuna: buildCuna, espia: buildEspia, bala: buildBala, aerodes: buildHover, carroza: buildCarroza };
// ═════════ Fin de las leyendas II ═════════
// ═════════ Coches de calle: tuner, drift, lowrider, hot rod, dragster, pick-up, limusina y furgoneta de reparto ═════════
// Arquetipos genéricos, sin marcas ni rótulos. tuner, derrape y lowrider salen de la berlina de buildCar con un equipo
// añadido; los demás tienen constructor propio. Campo nuevo del contrato: rearR = factor del diámetro de las ruedas
// traseras (hot rod y dragster: el juego escala la rueda; su altura ya viene en wheels). El ángulo de derrape, la caída
// de las ruedas (ficha drift) y el bote de la suspensión (ficha hop) los anima el juego.

// Casco y habitáculo de buildCar recalculados (las mismas secciones) para pegar piezas sobre el modelo ya construido
function calleShell(sh) {
  const { L, W, H, clear: cl, nose, hood, belt, deck, tail } = sh, hw = W / 2, hl = L / 2, e = sh.boxy || 0.45;
  const fH = Math.min(-0.62, sh.cabF - 0.1), noseW = sh.noseW || 0.62, waist = sh.waist || 1, hip = sh.hip || 1, rw = sh.roofW, sq = sh.squareBack;
  const body = sect([[-1.0, noseW, cl + 0.2, nose - 0.06], [-0.975, lerp(noseW, 1, 0.6), cl + 0.09, nose + 0.02], [-0.9, 0.955, cl + 0.02, lerp(nose, hood, 0.35)],
    [fH, 1.0, cl, lerp(nose, hood, 0.82)], [sh.cabF, lerp(1, waist, 0.5), cl, hood], [0.15, waist, cl, belt], [0.62, hip, cl, deck],
    [0.9, hip * 0.975, cl + 0.02, lerp(deck, tail, 0.5)], [0.975, hip * 0.93, cl + 0.08, tail], [1.0, hip * 0.86, cl + 0.16, tail - 0.05]], hl, hw);
  const cab = sect([[sh.cabF - 0.02, Math.min(0.96, rw + 0.12), hood - 0.12, hood + 0.01], [sh.roofF0, rw + 0.05, belt - 0.12, H - 0.03],
    [(sh.roofF0 + sh.roofF1) / 2, rw + 0.05, belt - 0.12, H], [sh.roofF1, rw + 0.04, belt - 0.12, H - 0.02],
    sq ? [sh.cabR, rw + 0.03, deck - 0.12, H - 0.1] : [sh.cabR, rw + 0.02, deck - 0.1, deck + 0.02]], hl, hw), ce = sq ? 0.4 : 0.5;
  const r = sh.wheelR, ww = sh.wheelW || 0.27, fl = sh.flare || 0;
  return { hl, hw, cl, body, bodyY: surface(body, e, 0.93), sideX: flank(body, e, 0.93), cabY: surface(cab, ce, 0.8), cabX: flank(cab, ce, 0.8),
    r, ww, zA: -hl + 0.19 * L, zB: hl - 0.2 * L, xA: hw - ww / 2 + 0.025 + fl, xB: hw * hip - ww / 2 + 0.025 + fl, rearW: W * hip, fy: cl + 0.16,
    zF: sh.cabF * hl, zR: sh.cabR * hl, zr0: sh.roofF0 * hl, zr1: sh.roofF1 * hl };
}
// La berlina genérica (buildCar sin estilo) vertida en un constructor nuevo, con sus medidas y superficies
function calleBase(sh, sep) {
  const base = buildCar({ ...sh, style: null }, sep), b = new Builder();
  b.merge(base.geo, 0, 0, 0);
  return { base, b, c: calleShell(sh) };
}
// Pegatina de cuatro vértices [z, y] (en orden) pegada al costado X(z, y); nu tramos de q0 a q1 y nv de q0 a q3
const pegatina = (b, s, X, q, mi, lift = 0.009, nu = 2, nv = 6) => b.patch((u, v) => {
  const z = lerp(lerp(q[0][0], q[1][0], u), lerp(q[3][0], q[2][0], u), v), y = lerp(lerp(q[0][1], q[1][1], u), lerp(q[3][1], q[2][1], u), v);
  return [s * (X(z, y) + lift), y, z];
}, nu, nv, mi, [s, 0, 0]);
// Toma de aire en gota apoyada en una superficie: boca negra hacia el frente
function calleScoop(b, z0, len, w, base, top, mi) {
  const g = loft(sect([[z0, w * 0.84, base, top - 0.015], [z0 + len * 0.3, w, base, top], [z0 + len, w * 0.5, base, base + 0.02]]), 12, 0.6, 0.78, (k) => (k < 0 ? 1 : 0));
  b.add(g[0], mi); if (g[1]) b.add(g[1], M.black);
}

// ───────── Tuner: cupé deportivo japonés de los 90 preparado. Alerón grande, toma en el capó, cañón de escape y neón bajo el coche ─────────
function buildTuner(sh, sep) {
  const { base, b, c } = calleBase(sh, sep), { hl, hw, cl, bodyY, sideX, cabY, r, rearW } = c, { H, belt } = sh;
  // alerón de dos planos sobre pies de chapa, con derivas del tercer color
  const zw = hl - 0.17, yd = bodyY(zw - 0.1, rearW * 0.3) - 0.03, yw = Math.max(yd + 0.47, H + 0.03);
  b.box(rearW * 1.02, 0.034, 0.34, 0, yw, zw, M.black, -0.12);
  b.box(rearW * 1.02, 0.022, 0.13, 0, yw + 0.075, zw + 0.19, M.paint, -0.5);
  for (const s of [-1, 1]) {
    b.plate([[zw - 0.25, yw + 0.1], [zw + 0.31, yw + 0.18], [zw + 0.31, yw - 0.12], [zw - 0.15, yw - 0.12]], 0.02, s * rearW * 0.51, M.roof);
    b.plate([[zw - 0.3, yd], [zw - 0.12, yw - 0.01], [zw + 0.06, yw - 0.01], [zw, yd]], 0.026, s * rearW * 0.3, M.black);
  }
  // toma de aire del capó y parasol en lo alto del parabrisas
  const zs = lerp(-hl, c.zF, 0.42), ys = bodyY(zs + 0.24, 0);
  calleScoop(b, zs, 0.74, 0.25, ys - 0.07, ys + 0.1, M.paint);
  b.ribbon(-sh.roofW * hw * 0.74, sh.roofW * hw * 0.74, c.zr0 - 0.17, c.zr0 - 0.02, cabY, M.roof, 0.007, 8);
  // vinilo del costado: tres barras inclinadas que se alargan hacia la zaga
  const y0 = cl + 0.2, y1 = belt - 0.08, zq = c.zB - r - 0.2;
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const z = zq - k * 0.27, t = 1 - k * 0.24, top = y0 + (y1 - y0) * t;
    pegatina(b, s, sideX, [[z - 0.15, y0], [z, y0], [z - (top - y0) * 0.9, top], [z - 0.15 - (top - y0) * 0.9, top]], M.roof);
  }
  // cañón de escape
  const ex = [-0.5 * hw, c.fy + 0.05, hl + 0.06];
  b.cyl(0.07, 0.085, 0.24, ex[0], ex[1], ex[2], M.chrome, 'z', 14);
  b.disc(0.07, ex[0], ex[1], ex[2] + 0.121, M.black, 'z+', 14);
  // neón: tubos bajo los faldones y los paragolpes (el acento, que en este coche es luminoso) y su resplandor sobre el asfalto
  const yn = Math.max(0.045, cl - 0.04), za = c.zA + r + 0.07, zb = c.zB - r - 0.07, glow = [];
  for (const s of [-1, 1]) {
    b.box(0.03, 0.03, zb - za, s * (hw - 0.06), yn, (za + zb) / 2, M.accent);
    b.box(hw * 1.3, 0.03, 0.03, 0, yn, s * (hl - 0.2), M.accent);
    for (let k = 0; k < 3; k++) glow.push([s * (hw + 0.04), 0.06, lerp(za, zb, k / 2), 1.25]);
    glow.push([0, 0.06, s * (hl + 0.02), 1.15]);
  }
  return { ...base, geo: b.build(), exhaust: [[ex[0], ex[1], ex[2] + 0.1]], flame: 1.3, glow };
}

// ───────── Drift: cupé de tracción trasera, bajo y ancho, con alerón de pato y pegatinas geométricas (el juego le da la caída de ruedas y el derrape) ─────────
function buildDrift(sh, sep) {
  const { base, b, c } = calleBase(sh, sep), { hl, hw, cl, sideX, cabY, r } = c, { belt } = sh;
  const y0 = cl + 0.3, y1 = belt - 0.07, zd = c.zA + r + 0.34;
  for (const s of [-1, 1]) {
    // damero bajo las puertas, barras inclinadas que se acortan y tres triángulos en la aleta trasera
    checker(b, s, sideX, c.zA + r + 0.12, c.zB - r - 0.1, cl + 0.11, 0.075, M.roof, 0.008);
    for (let k = 0; k < 4; k++) {
      const z = zd + k * 0.29, top = y0 + (y1 - y0) * (1 - k * 0.2), sl = (top - y0) * 0.7;
      pegatina(b, s, sideX, [[z, y0], [z + 0.17, y0], [z + 0.17 + sl, top], [z + sl, top]], k % 2 ? M.roof : M.accent);
    }
    for (let k = 0; k < 3; k++) {
      const z = c.zB + r + 0.16 + k * 0.17, y = belt - 0.3;
      pegatina(b, s, sideX, [[z, y], [z + 0.15, y], [z + 0.075, y + 0.16], [z + 0.075, y + 0.16]], M.accent, 0.009, 2, 3);
    }
  }
  // ganchos de remolque: delante a la derecha y detrás a la izquierda
  b.plate([[-hl - 0.13, cl + 0.27], [-hl - 0.01, cl + 0.33], [-hl - 0.01, cl + 0.21]], 0.02, hw * 0.52, M.accent);
  b.plate([[hl + 0.01, cl + 0.35], [hl + 0.13, cl + 0.29], [hl + 0.01, cl + 0.23]], 0.02, -hw * 0.52, M.accent);
  b.ribbon(-sh.roofW * hw * 0.74, sh.roofW * hw * 0.74, c.zr0 - 0.17, c.zr0 - 0.02, cabY, M.accent, 0.007, 8);      // parasol
  return { ...base, geo: b.build(), flame: 1.15 };
}

// ───────── Lowrider: berlina americana larga de los 60, muy baja. Cromados, faldones sobre las ruedas traseras, filetes y ruedas de radios con banda blanca ─────────
function buildLowrider(sh, sep) {
  const { base, b, c } = calleBase(sh, sep), { hl, hw, cl, bodyY, sideX, cabY, r, ww } = c, { W } = sh;
  for (const s of [-1, 1]) {
    // faldón que tapa media rueda trasera, con su moldura, y tubo lateral cromado bajo las puertas
    const xs = c.xB + 0.128;
    b.plate([[c.zB - r - 0.15, r + 0.25], [c.zB + r + 0.15, r + 0.25], [c.zB + r + 0.1, r - 0.05], [c.zB - r - 0.1, r - 0.05]], 0.03, s * xs, M.paint);
    b.box(0.012, 0.022, 2 * r + 0.2, s * (xs + 0.017), r - 0.03, c.zB, M.chrome);
    const zp = c.zB - r - 0.26;
    b.limb([s * (hw + 0.01), cl + 0.05, c.zA + r + 0.16], [s * (hw + 0.01), cl + 0.05, zp], 0.034, 0.034, M.chrome, 8);
    b.limb([s * (hw + 0.01), cl + 0.05, zp], [s * (hw + 0.04), cl + 0.05, zp + 0.12], 0.034, 0.046, M.chrome, 8);
    b.disc(0.04, s * (hw + 0.04), cl + 0.05, zp + 0.121, M.black, 'z+', 8);
    // lanza de color a lo largo del costado, de la aleta delantera a la zaga
    b.patch((u, v) => {
      const z = lerp(c.zA + r + 0.1, hl * 0.93, u), q = stAt(c.body, z), y = lerp(q.y0, q.y1, lerp(lerp(0.4, 0.56, u), lerp(0.7, 0.6, u), v));
      return [s * (sideX(z, y) + 0.007), y, z];
    }, 28, 3, M.accent, [s, 0, 0]);
    // filetes dobles en el capó y el maletero
    for (const x of [0.5, 0.56]) {
      b.ribbon(s * x * hw - 0.008, s * x * hw + 0.008, -hl * 0.93, c.zF - 0.06, bodyY, M.accent, 0.006, 1);
      b.ribbon(s * x * hw - 0.008, s * x * hw + 0.008, c.zR + 0.08, hl * 0.95, bodyY, M.accent, 0.006, 1);
    }
    // topes de los paragolpes
    for (const z of [-hl - 0.09, hl + 0.09]) b.cyl(0.04, 0.04, 0.16, s * 0.34, z < 0 ? cl + 0.19 : c.fy + 0.15, z, M.chrome, 'y', 10);
  }
  // motivo en punta sobre el capó y paño de color en el techo
  b.patch((u, v) => { const z = lerp(-hl * 0.9, c.zF - 0.1, u), x = (2 * v - 1) * lerp(0.03, 0.26, u * u); return [x, bodyY(z, x) + 0.008, z]; }, 12, 2, M.accent, [0, 1, 0]);
  b.ribbon(-sh.roofW * hw * 0.6, sh.roofW * hw * 0.6, c.zr0 + 0.16, c.zr1 - 0.1, cabY, M.accent, 0.008, 6);
  // paragolpes cromados de lado a lado
  b.box(W * 0.98, 0.1, 0.1, 0, cl + 0.16, -hl - 0.04, M.chrome);
  b.box(W * 0.97, 0.1, 0.1, 0, c.fy + 0.14, hl + 0.04, M.chrome);
  b.limb([0.62, bodyY(c.zR + 0.3, 0.62), c.zR + 0.3], [0.62, bodyY(c.zR + 0.3, 0.62) + 0.62, c.zR + 0.5], 0.006, 0.004, M.chrome, 4);      // antena
  return { ...base, geo: b.build(), wheelGeo: whitewallWheel(r, ww), flame: 0.9, dims: { L: sh.L + 0.16, W: W + 0.1, H: sh.H } };
}

// ───────── Hot rod: cupé de los años 30 rebajado, sin aletas delanteras, con el motor al aire y las ruedas traseras mucho mayores ─────────
function buildHotrod(sh) {
  const b = new Builder(), r = 0.29, ww = 0.15, rk = 1.42, rs = 2.3, R = r * rk, zf = -1.5, zr = 1.18, xf = 0.72, xr = 0.7, e = 0.34, tw = 0.92, dx = -0.3;
  // bastidor, eje delantero rebajado con ballesta transversal y tirantes, tambores y eje trasero con su diferencial
  for (const s of [-1, 1]) {
    b.box(0.07, 0.1, 3.5, s * 0.33, 0.37, 0.07, M.black);
    for (const dy of [-0.05, 0.05]) b.limb([s * (xf - 0.14), r + dy, zf], [s * 0.36, 0.38, -0.5], 0.011, 0.011, M.chrome, 5);
    b.cyl(0.15, 0.15, 0.06, s * (xf - 0.12), r, zf, M.black, 'x', 14);
    b.limb([s * 0.33, 0.4, zf + 0.02], [s * (xf - 0.2), r + 0.02, zf + 0.02], 0.014, 0.014, M.black, 5);
  }
  b.tube([[-(xf - 0.08), r, zf], [-0.34, r - 0.09, zf], [0.34, r - 0.09, zf], [xf - 0.08, r, zf]], 0.026, M.chrome, 8);
  b.box(0.92, 0.03, 0.07, 0, r + 0.07, zf + 0.02, M.black);
  for (const z of [-1.7, 1.84]) b.limb([-0.4, 0.37, z], [0.4, 0.37, z], 0.02, 0.02, M.chrome, 8);
  b.cyl(0.04, 0.04, 2 * xr - 0.3, 0, R, zr, M.black, 'x', 8);
  b.sph(0.14, 0, R, zr, M.black, 1, 1, 1.1);
  // calandra alta y estrecha: marco pintado, panal negro y barras cromadas, con su tapón
  const gr = loft(sect([[-1.42, 0.2, 0.44, 1.0], [-1.36, 0.235, 0.42, 1.03], [-1.2, 0.235, 0.42, 1.03]]), 16, 0.3, 0.8, (k) => (k < 0 ? 1 : 0));
  b.add(gr[0], M.paint); b.add(gr[1], M.black);
  for (let k = -3; k <= 3; k++) b.box(0.012, 0.52 - Math.abs(k) * 0.012, 0.012, k * 0.046, 0.72, -1.424, M.chrome);
  b.cyl(0.03, 0.022, 0.04, 0, 1.05, -1.3, M.chrome, 'y', 8);
  // motor al aire: bloque, cárter, culatas en V con tapas cromadas, compresor con su correa y toma de admisión
  b.box(0.34, 0.26, 0.68, 0, 0.5, -0.8, M.black);
  b.box(0.24, 0.1, 0.5, 0, 0.34, -0.8, M.black);
  for (const s of [-1, 1]) {
    b.obox(0.17, 0.13, 0.64, s * 0.17, 0.66, -0.8, M.black, 0, 0, -s * 0.7);
    b.obox(0.155, 0.05, 0.62, s * 0.225, 0.725, -0.8, M.chrome, 0, 0, -s * 0.7);
  }
  b.box(0.2, 0.13, 0.46, 0, 0.775, -0.8, M.chrome);
  for (let k = 0; k < 5; k++) b.box(0.21, 0.1, 0.012, 0, 0.775, -0.98 + k * 0.09, M.black);
  calleScoop(b, -1.08, 0.5, 0.125, 0.83, 0.93, M.accent);
  b.cyl(0.07, 0.07, 0.04, 0, 0.78, -1.14, M.black, 'z', 12);
  b.cyl(0.09, 0.09, 0.04, 0, 0.5, -1.16, M.black, 'z', 12);
  b.box(0.04, 0.3, 0.02, 0, 0.64, -1.17, M.black);
  b.box(0.4, 0.5, 0.03, 0, 0.66, -1.19, M.black);      // radiador tras la calandra
  // escapes laterales: cuatro colectores por lado a un tubo que acaba junto a las puertas
  const ex = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) { const z = -1.04 + k * 0.16; b.tube([[s * 0.25, 0.64, z], [s * 0.44, 0.6, z + 0.05], [s * 0.54, 0.44, z + 0.2]], 0.021, M.chrome, 6); }
    b.limb([s * 0.55, 0.43, -0.9], [s * 0.57, 0.4, -0.3], 0.045, 0.05, M.chrome, 10);
    b.limb([s * 0.57, 0.4, -0.3], [s * 0.6, 0.4, -0.12], 0.05, 0.06, M.chrome, 10);
    b.disc(0.052, s * 0.6, 0.4, -0.119, M.black, 'z+', 10);
    ex.push([s * 0.6, 0.4, -0.06]);
  }
  // carrocería: del cortafuegos a la zaga caída, y techo rebajado con ventanillas bajas
  const body = sect([[-0.4, 0.4, 0.42, 0.98], [-0.3, 0.46, 0.38, 1.0], [0.1, 0.52, 0.34, 1.0], [0.75, 0.53, 0.34, 0.99], [1.25, 0.5, 0.36, 0.95], [1.62, 0.44, 0.42, 0.84], [1.8, 0.36, 0.5, 0.74]]);
  const bg = loft(body, 24, e, tw, (k) => (k < 0 ? 1 : 0)), X = flank(body, e, tw), Y = surface(body, e, tw);
  b.add(bg[0], M.paint); b.add(bg[1], M.black);
  const yR = 1.3, belt = 0.985, yc = 2 * belt - yR, NR = 24, off = (j) => Math.abs(((j + 0.5) / NR) * Math.PI * 2 - Math.PI);
  const cab = sect([[-0.3, 0.44, yc, belt + 0.01], [-0.12, 0.43, yc, yR - 0.04], [0.2, 0.44, yc, yR], [0.72, 0.44, yc, yR - 0.01], [1.02, 0.42, yc, yR - 0.1], [1.22, 0.4, yc, belt]]);
  const cg = loft(cab, NR, 0.4, 0.86, (k, j) => (k === 0 ? (off(j) < 1.2 ? 1 : 0) : k === 1 || k === 2 ? (off(j) >= 0.95 && off(j) < 1.5 ? 1 : 0) : k === 4 ? (off(j) < 0.62 ? 1 : 0) : 0));
  b.add(cg[0], M.paint); b.add(cg[1], M.glass);
  const cX = flank(cab, 0.4, 0.86);
  for (const s of [-1, 1]) {
    b.side(s, 0.36, 0.42, belt + 0.01, yR - 0.07, cX, M.paint, 0.006);
    for (const z of [-0.14, 0.62]) panel(b, s, X, z - 0.007, z + 0.007, 0.4, belt - 0.03, M.black, 0.008, 5);
    panel(b, s, X, 0.44, 0.56, belt - 0.13, belt - 0.105, M.chrome, 0.016);
    band(b, body, X, s, -0.36, 1.6, 0.86, 0.9, M.chrome, 0.007, 12);
    // llamas pintadas que salen del cortafuegos
    for (const [ya, yb, len] of [[0.5, 0.62, 0.95], [0.64, 0.74, 0.7], [0.76, 0.86, 1.15]])
      pegatina(b, s, X, [[-0.37, ya], [-0.37 + len, (ya + yb) / 2 + 0.05], [-0.37 + len, (ya + yb) / 2 + 0.05], [-0.37, yb]], M.accent, 0.008, 8, 2);
    // aletas traseras recortadas, faros de bala sobre varillas y pilotos redondos
    mudguard(b, s * xr, zr, R, R + 0.05, 0.42, -0.95, 1.25, M.paint);
    b.cyl(0.085, 0.03, 0.2, s * 0.4, 0.76, -1.44, M.chrome, 'z', 14);
    b.disc(0.074, s * 0.4, 0.76, -1.541, M.head, 'z-', 14);
    b.limb([s * 0.4, 0.69, -1.42], [s * 0.33, 0.42, -1.42], 0.012, 0.012, M.chrome, 5);
    b.cyl(0.052, 0.052, 0.05, s * 0.2, 0.65, 1.79, M.chrome, 'z', 10);
    b.disc(0.043, s * 0.2, 0.65, 1.816, M.tail, 'z+', 10);
    b.limb([s * 0.47, belt + 0.03, -0.2], [s * 0.6, belt + 0.09, -0.22], 0.008, 0.008, M.chrome, 4);
    b.cyl(0.05, 0.05, 0.02, s * 0.62, belt + 0.11, -0.22, M.chrome, 'z', 10);
  }
  b.ribbon(-0.3, 0.3, 1.3, 1.312, Y, M.black, 0.004, 4);      // junta del maletero
  b.add(new THREE.PlaneGeometry(0.36, 0.115).translate(0, 0.5, 1.845), M.plate);
  const xo = xr + ww * rs / 2;
  return { geo: b.build(), kind: 'car', wheels: [[-xf, r, zf], [xf, r, zf], [-xr, R, zr], [xr, R, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', wheelGeo: dishWheel(r, ww, M.accent),
    rearScale: rs, rearR: rk, dims: { L: 3.7, W: 2 * xo, H: yR }, exhaust: ex, flame: 0.8, hover: 0, glow: [],
    pov: { eye: [dx, 1.15, 0.34], type: 'wheel', wheel: [dx, 0.85, -0.04], wheelR: 0.19, pitch: 0.03 } };
}

// Rueda del dragster: la misma pieza hace de rueda delantera fina y, ensanchada y agrandada por el juego, de slick trasero
function dragWheel(r, ww) {
  const b = new Builder(), h = ww / 2, ri = r * 0.6;
  b.add(lathe([[ri, -h * 0.8], [r * 0.86, -h], [r * 0.97, -h * 0.72], [r, -h * 0.4], [r, h * 0.4], [r * 0.97, h * 0.72], [r * 0.86, h], [ri, h * 0.8]], 26), M.tire);
  for (const s of [-1, 1]) {
    b.add(new THREE.CircleGeometry(ri + 0.004, 24).rotateY(s * Math.PI / 2).translate(s * h * 0.78, 0, 0), M.rim);
    b.add(new THREE.RingGeometry(ri * 0.88, ri + 0.012, 24).rotateY(s * Math.PI / 2).translate(s * (h * 0.78 + 0.002), 0, 0), M.chrome);
    b.cyl(r * (s > 0 ? 0.16 : 0.1), r * (s > 0 ? 0.1 : 0.16), 0.008, s * (h * 0.78 + 0.004), 0, 0, M.chrome, 'x', 10);
  }
  return b.build();
}

// ───────── Dragster: larguísimo y estrecho. Ruedas delanteras finas, slicks enormes, piloto ante el motor, casi sobre el eje trasero, y alerón alto ─────────
function buildDragster(sh) {
  const b = new Builder(), r = 0.26, ww = 0.07, rk = 1.85, rs = 6.4, R = r * rk, zf = -3.3, zr = 2.75, xf = 0.56, xr = 0.74, e = 0.5, tw = 0.8;
  // fuselaje en cuña con el puesto del piloto abierto
  const body = sect([[-3.85, 0.05, 0.3, 0.38], [-3.6, 0.09, 0.26, 0.42], [-2.4, 0.15, 0.22, 0.5], [-0.8, 0.23, 0.19, 0.6], [0.6, 0.32, 0.17, 0.74], [1.0, 0.37, 0.17, 0.84],
    [1.9, 0.37, 0.17, 0.88], [2.1, 0.32, 0.19, 0.8], [2.32, 0.22, 0.24, 0.6]]);
  const pit = openPit(body, 1.08, 1.74), X = flank(body, e, tw), Y = surface(body, e, tw);
  b.add(loft(body, 28, e, tw, pit.slot)[0], M.paint);
  pitInside(b, body, pit, e, tw, 0.3);
  b.ribbon(-0.035, 0.035, -3.7, 0.95, Y, M.accent, 0.006, 1);
  for (const s of [-1, 1]) {
    band(b, body, X, s, -3.5, 2.0, 0.4, 0.58, M.accent, 0.006, 30);
    band(b, body, X, s, -3.5, 2.0, 0.64, 0.68, M.roof, 0.006, 30);
  }
  // volante de mariposa, deflector y piloto (los ojos van dentro del casco)
  const wc = [0, 0.8, 1.2], swm = new THREE.Matrix4().makeRotationX(-0.3).setPosition(wc[0], wc[1], wc[2]);
  b.add(new THREE.TorusGeometry(0.11, 0.014, 5, 16), M.black, swm);
  b.limb([0, 0.7, 0.95], wc, 0.014, 0.014, M.black, 5);
  b.quad([-0.2, Y(1.07, 0.2) - 0.01, 1.07], [0.2, Y(1.07, 0.2) - 0.01, 1.07], [0.17, 1.0, 1.16], [-0.17, 1.0, 1.16], M.glass, [0, 0.4, -1]);
  const eye = driver(b, 0, [0.46, 1.5], [0.91, 1.62], [1.12, 1.6], (s) => [s * 0.11, wc[1] + 0.02, wc[2] + 0.02], 1.14);
  // jaula: arco delantero, arco trasero y largueros
  const cage = (pts) => b.tube(pts, 0.02, M.black, 6);
  cage([[-0.33, 0.82, 1.1], [-0.27, 1.28, 1.32], [0.27, 1.28, 1.32], [0.33, 0.82, 1.1]]);
  cage([[-0.33, 0.84, 1.84], [-0.28, 1.36, 1.76], [0.28, 1.36, 1.76], [0.33, 0.84, 1.84]]);
  for (const s of [-1, 1]) { b.limb([s * 0.27, 1.28, 1.32], [s * 0.28, 1.36, 1.76], 0.02, 0.02, M.black, 6); b.limb([s * 0.28, 1.36, 1.76], [s * 0.2, 0.9, 2.3], 0.018, 0.018, M.black, 6); }
  // motor tras el piloto: bloque, culatas en V, compresor con correa, toma de admisión y cuatro escapes por lado hacia arriba y atrás
  b.box(0.36, 0.3, 0.72, 0, 0.6, 2.36, M.black);
  for (const s of [-1, 1]) {
    b.obox(0.18, 0.14, 0.66, s * 0.18, 0.78, 2.36, M.black, 0, 0, -s * 0.7);
    b.obox(0.165, 0.05, 0.64, s * 0.238, 0.85, 2.36, M.chrome, 0, 0, -s * 0.7);
    for (let k = 0; k < 4; k++) { const z = 2.1 + k * 0.165; b.limb([s * 0.27, 0.78, z], [s * 0.5, 0.98, z + 0.24], 0.03, 0.036, M.chrome, 7); }
  }
  b.box(0.24, 0.2, 0.5, 0, 0.98, 2.36, M.chrome);
  for (let k = 0; k < 5; k++) b.box(0.25, 0.16, 0.012, 0, 0.98, 2.17 + k * 0.095, M.black);
  calleScoop(b, 2.04, 0.56, 0.15, 1.07, 1.33, M.accent);
  b.cyl(0.08, 0.08, 0.04, 0, 0.98, 1.98, M.black, 'z', 12);
  b.cyl(0.1, 0.1, 0.04, 0, 0.6, 1.975, M.black, 'z', 12);
  b.box(0.05, 0.4, 0.02, 0, 0.79, 1.965, M.black);
  // eje trasero, diferencial, paracaídas, piloto trasero y barras antiencabritado con sus ruedecillas
  b.cyl(0.05, 0.05, 2 * xr - 0.4, 0, R, zr, M.black, 'x', 8);
  b.sph(0.17, 0, R, zr, M.black, 1, 1, 1.15);
  b.box(0.26, 0.2, 0.2, 0, 0.78, 2.94, M.accent);
  b.box(0.16, 0.05, 0.02, 0, 0.62, 3.0, M.tail);
  for (const s of [-1, 1]) {
    b.limb([s * 0.26, R - 0.12, zr], [s * 0.2, 0.09, 3.56], 0.014, 0.014, M.chrome, 5);
    b.limb([s * 0.26, R + 0.1, zr + 0.1], [s * 0.2, 0.09, 3.56], 0.012, 0.012, M.chrome, 5);
    b.cyl(0.065, 0.065, 0.03, s * 0.2, 0.066, 3.58, M.black, 'x', 10);
    b.limb([s * 0.2, 0.5, 2.25], [s * 0.3, R, zr], 0.02, 0.02, M.black, 5);
    // alerón alto: dos montantes por lado, plano, flap y derivas con los pilotos en el canto
    b.limb([s * 0.2, 0.86, 2.2], [s * 0.36, 1.62, 3.16], 0.018, 0.018, M.black, 6);
    b.limb([s * 0.3, R, zr + 0.05], [s * 0.36, 1.62, 3.34], 0.018, 0.018, M.black, 6);
    b.plate([[2.94, 1.82], [3.6, 1.9], [3.6, 1.5], [2.98, 1.54]], 0.02, s * 0.77, M.roof);
    b.box(0.024, 0.22, 0.02, s * 0.77, 1.7, 3.605, M.tail);
    // tren delantero: brazos al fuselaje y deriva del alerón de morro
    b.limb([s * 0.1, 0.34, zf - 0.12], [s * (xf - 0.05), r, zf], 0.011, 0.011, M.chrome, 5);
    b.limb([s * 0.1, 0.34, zf + 0.3], [s * (xf - 0.05), r, zf], 0.011, 0.011, M.chrome, 5);
    b.plate([[-3.86, 0.4], [-3.56, 0.44], [-3.56, 0.24], [-3.86, 0.26]], 0.014, s * 0.47, M.accent);
  }
  b.limb([-0.2, 0.09, 3.56], [0.2, 0.09, 3.56], 0.012, 0.012, M.chrome, 5);
  b.box(1.54, 0.04, 0.54, 0, 1.68, 3.22, M.paint, -0.2);
  b.box(1.54, 0.03, 0.2, 0, 1.79, 3.5, M.accent, -0.55);
  b.limb([-(xf - 0.03), r, zf], [xf - 0.03, r, zf], 0.016, 0.016, M.chrome, 6);
  b.box(0.94, 0.02, 0.28, 0, 0.31, -3.7, M.paint, 0.12);
  return { geo: b.build(), kind: 'f1', wheels: [[-xf, r, zf], [xf, r, zf], [-xr, R, zr], [xr, R, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', wheelGeo: dragWheel(r, ww),
    rearScale: rs, rearR: rk, dims: { L: 7.5, W: 2 * xr + ww * rs, H: 1.9 }, exhaust: [[-0.52, 1.0, 2.82], [0.52, 1.0, 2.82]], flame: 1.5, hover: 0, glow: [],
    pov: { eye: [eye[0], eye[1] - 0.03, eye[2]], type: 'own', wheel: null, wheelR: 0, pitch: 0.06 } };
}

// ───────── Pick-up: camioneta americana elevada de doble cabina. Caja abierta de verdad, barra antivuelco con focos, aletines y neumáticos grandes ─────────
function buildPickup(sh) {
  const L = sh.L || 5.7, W = sh.W || 2.02, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.44, ww = 0.34, z0 = -hl, cw = hw * 0.94, e = 0.26, tw = 0.9, y0 = 0.66, yH = 1.34, yR = 1.94, yB = yH - 0.06;      // y0: bajo de la carrocería · yH: capó y cintura · yR: techo · yB: borda de la caja
  const zA = z0 + 1.0, zR = hl - 1.22, zW = z0 + 1.5, zT = z0 + 2.05, zC = z0 + 3.55, zD0 = zW + 0.1, zD1 = zT + 0.98;                     // ejes, base y alto del parabrisas, trasera de la cabina y juntas de las puertas
  const body = sect([[z0, 0.9, y0 + 0.1, 1.2], [z0 + 0.07, 0.985, y0, 1.28], [zW, 1, y0, yH], [zT, 1, y0, yR - 0.05], [zT + 0.3, 1, y0, yR], [zC - 0.06, 1, y0, yR], [zC, 0.98, y0 + 0.04, yR - 0.03]], 1, cw);
  b.add(loft(body, 24, e, tw)[0], M.paint);
  const X = flank(body, e, tw), Y = surface(body, e, tw), wsZ = (y) => zW + (y - yH) / (yR - 0.05 - yH) * (zT - zW);
  b.patch((u, v) => { const x = lerp(-0.86, 0.86, u) * cw * tw, z = lerp(zW + 0.07, zT - 0.05, v); return [x, Y(z, x) + 0.005, z - 0.008]; }, 10, 4, M.glass, [0, 0.6, -1]);
  for (const s of [-1, 1]) b.limb([s * 0.6, yH + 0.06, wsZ(yH + 0.06) - 0.02], [s * 0.18, yH + 0.34, wsZ(yH + 0.34) - 0.02], 0.009, 0.009, M.black, 4);
  b.ribbon(-0.3, 0.3, z0 + 0.5, z0 + 0.512, Y, M.black, 0.004, 4);
  calleScoop(b, z0 + 0.5, 0.7, 0.22, Y(z0 + 0.7, 0) - 0.05, Y(z0 + 0.7, 0) + 0.07, M.paint);
  // frontal: calandra con barras, faros, paragolpes cromado con antinieblas, protector de bajos y ganchos
  b.box(1.16, 0.4, 0.03, 0, 1.0, z0 - 0.004, M.black);
  b.box(1.22, 0.03, 0.04, 0, 1.21, z0 - 0.01, M.chrome);
  for (let k = 0; k < 4; k++) b.box(1.1, 0.03, 0.03, 0, 0.86 + k * 0.095, z0 - 0.014, M.chrome);
  b.box(W * 0.97, 0.2, 0.2, 0, 0.66, z0 + 0.02, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.66, z0 - 0.082), M.plate);
  b.box(W * 0.6, 0.02, 0.5, 0, 0.5, z0 + 0.22, M.chrome, 0.35);
  for (const s of [-1, 1]) {
    b.box(0.26, 0.2, 0.04, s * 0.74, 1.06, z0 - 0.002, M.chrome);
    b.box(0.21, 0.15, 0.03, s * 0.74, 1.06, z0 - 0.016, M.head);
    b.box(0.21, 0.06, 0.03, s * 0.74, 0.9, z0 - 0.012, M.head);
    b.box(0.13, 0.06, 0.03, s * 0.66, 0.66, z0 - 0.07, M.head);
    b.box(0.04, 0.09, 0.07, s * 0.36, 0.53, z0 - 0.07, M.accent);
  }
  // costados de la cabina: ventanillas de las dos puertas, juntas, manillas, estribo, retrovisor y franja baja de color
  for (const s of [-1, 1]) {
    b.patch((u, v) => { const y = lerp(yH + 0.08, yR - 0.13, v), z = lerp(wsZ(y) + 0.13, zD1 - 0.07, u); return [s * (X(z, y) + 0.008), y, z]; }, 5, 4, M.glass, [s, 0, 0]);
    panel(b, s, X, zD1 + 0.07, zC - 0.2, yH + 0.08, yR - 0.13, M.glass, 0.008, 4);
    for (const z of [zD0, zD1, zC - 0.1]) panel(b, s, X, z - 0.008, z + 0.008, y0 + 0.05, z === zD0 ? yH : yR - 0.1, M.black, 0.011, 6);
    for (const z of [zD1, zC - 0.1]) panel(b, s, X, z - 0.24, z - 0.1, yH - 0.13, yH - 0.09, M.black, 0.02);
    panel(b, s, X, zA + r + 0.2, zC - 0.07, y0 + 0.1, y0 + 0.26, M.accent, 0.007, 3);
    b.box(0.2, 0.05, zR - zA - 2 * r - 0.34, s * (cw + 0.03), y0 - 0.13, (zA + zR) / 2, M.black);
    for (const z of [zA + r + 0.34, zR - r - 0.34]) b.limb([s * (cw - 0.2), y0 - 0.06, z], [s * (cw + 0.03), y0 - 0.12, z], 0.02, 0.02, M.black, 5);
    b.limb([s * (cw - 0.02), yH + 0.12, zW + 0.42], [s * (cw + 0.2), yH + 0.16, zW + 0.36], 0.014, 0.014, M.black, 5);
    b.box(0.16, 0.26, 0.07, s * (cw + 0.24), yH + 0.2, zW + 0.36, M.black);
    b.add(new THREE.PlaneGeometry(0.13, 0.22).translate(s * (cw + 0.24), yH + 0.2, zW + 0.397), M.chrome);
    // pasos de rueda con aletines negros
    for (const z of [zA, zR]) { arch(b, s, cw, z, r, 0.1, 0.4); mudguard(b, s * (cw - 0.03), z, r - 0.02, r + 0.1, 0.24, -1.2, 1.2, M.black); }
    // caja: costado con su franja, borda negra, piloto vertical y gancho de amarre
    b.box(0.08, yB - y0, hl - zC - 0.04, s * (cw - 0.04), (yB + y0) / 2, (hl + zC) / 2 + 0.02, M.paint);
    b.box(0.1, 0.025, hl - zC - 0.04, s * (cw - 0.04), yB + 0.012, (hl + zC) / 2 + 0.02, M.black);
    b.flat(s, zC + 0.05, zR - r - 0.14, y0 + 0.1, y0 + 0.26, cw + 0.004, M.accent);
    b.flat(s, zR + r + 0.14, hl - 0.02, y0 + 0.1, y0 + 0.26, cw + 0.004, M.accent);
    b.box(0.1, 0.42, 0.03, s * (cw - 0.07), 1.0, hl + 0.006, M.tail);
    // amortiguadores a la vista (el acento) y largueros
    for (const z of [zA, zR]) { b.limb([s * (cw - 0.42), r + 0.02, z + 0.1], [s * (cw - 0.5), y0 + 0.1, z + 0.14], 0.016, 0.016, M.chrome, 5); b.limb([s * (cw - 0.44), r + 0.1, z + 0.11], [s * (cw - 0.5), y0 + 0.1, z + 0.14], 0.045, 0.045, M.accent, 8); }
    b.box(0.1, 0.14, L - 0.5, s * 0.42, y0 - 0.1, 0.05, M.black);
  }
  // trasera de la cabina: luneta y tercera luz de freno
  b.face(1, -0.62, 0.62, yH + 0.12, yR - 0.16, zC + 0.004, M.glass);
  b.box(0.3, 0.03, 0.02, 0, yR - 0.09, zC + 0.006, M.tail);
  // caja abierta: testero, suelo, portón con su tirador, paragolpes con peldaño, matrícula y escape
  b.box(2 * cw - 0.16, yB - y0 - 0.14, 0.05, 0, (yB + y0) / 2 + 0.07, zC + 0.06, M.paint);
  b.deck(-cw + 0.08, cw - 0.08, zC + 0.08, hl - 0.07, y0 + 0.16, M.black);
  b.box(2 * cw - 0.16, yB - y0, 0.07, 0, (yB + y0) / 2, hl - 0.035, M.paint);
  b.face(1, -cw + 0.2, cw - 0.2, y0 + 0.1, y0 + 0.26, hl + 0.002, M.accent);
  b.box(0.26, 0.05, 0.02, 0, yB - 0.12, hl + 0.006, M.black);
  b.box(W * 0.95, 0.16, 0.18, 0, 0.62, hl + 0.05, M.chrome);
  b.box(0.7, 0.012, 0.16, 0, 0.703, hl + 0.06, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.62, hl + 0.142), M.plate);
  const ex = [-(cw - 0.26), 0.5, hl - 0.04];
  b.cyl(0.05, 0.05, 0.4, ex[0], ex[1], ex[2] - 0.1, M.chrome, 'z', 10);
  b.disc(0.04, ex[0], ex[1], ex[2] + 0.101, M.black, 'z+', 10);
  // barra antivuelco tras la cabina, con sus tirantes y cuatro focos
  const zb = zC + 0.34, yb = yR + 0.04, xb = cw - 0.14;
  b.tube([[-xb, y0 + 0.2, zb], [-xb, yb - 0.1, zb], [-xb + 0.12, yb, zb], [xb - 0.12, yb, zb], [xb, yb - 0.1, zb], [xb, y0 + 0.2, zb]], 0.036, M.black, 8);
  for (const s of [-1, 1]) b.limb([s * xb, yb - 0.12, zb], [s * xb, yB, zb + 0.8], 0.03, 0.03, M.black, 8);
  for (let k = 0; k < 4; k++) {
    const x = (k - 1.5) * 0.3;
    b.cyl(0.092, 0.075, 0.1, x, yb + 0.115, zb, M.black, 'z', 14);
    b.disc(0.08, x, yb + 0.115, zb - 0.051, M.head, 'z-', 14);
  }
  // ejes con su diferencial y bajos
  for (const z of [zA, zR]) { b.cyl(0.055, 0.055, W - 0.4, 0, r, z, M.black, 'x', 8); b.sph(0.16, 0, r, z, M.black, 1.1, 1, 1); }
  b.box(W * 0.7, 0.18, L - 0.9, 0, y0 + 0.02, 0.1, M.black);
  const xw = cw + 0.06 - ww / 2;
  return { geo: b.build(), kind: 'car', wheels: [[-xw, r, zA], [xw, r, zA], [-xw, r, zR], [xw, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L: L + 0.2, W: 2 * (cw + 0.09), H: yb + 0.21 }, exhaust: [[ex[0], ex[1], ex[2] + 0.14]], flame: 1.1, hover: 0, glow: [],
    pov: { eye: [-0.46, 1.7, zT + 0.46], type: 'wheel', wheel: [-0.46, 1.4, zT + 0.08], wheelR: 0.2, pitch: 0.05 } };
}

// ───────── Limusina: tres volúmenes larguísimos, una fila de ventanillas oscuras entre montantes, cromados y antena en el maletero ─────────
function buildLimo(sh) {
  const L = sh.L || 8.5, W = sh.W || 1.96, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.34, ww = 0.24, cl = 0.17, belt = 0.93, yR = 1.45, e = 0.32, tw = 0.95, ce = 0.42, ct = 0.86;
  const zA = -hl + 1.1, zB = hl - 1.45, zF = -hl + 1.95, zT = zF + 0.62, zE = hl - 1.25;      // ejes, base y alto del parabrisas y final del techo
  const body = sect([[-hl, 0.88, 0.4, 0.8], [-hl + 0.07, 0.97, 0.3, 0.86], [-hl + 0.5, 1, 0.2, 0.89], [zF, 1, cl, belt], [zE, 1, cl, belt], [hl - 0.5, 0.985, 0.2, 0.91],
    [hl - 0.07, 0.95, 0.3, 0.86], [hl, 0.9, 0.4, 0.8]], 1, hw);
  b.add(loft(body, 26, e, tw)[0], M.paint);
  const bY = surface(body, e, tw), bX = flank(body, e, tw);
  // habitáculo: parabrisas, banda corrida de cristal oscuro que luego trocean los montantes, y luneta
  const yc = 2 * belt - yR, cab = sect([[zF - 0.02, 0.93, yc, belt + 0.02], [zT, 0.88, yc, yR - 0.05], [zT + 0.5, 0.88, yc, yR], [zE - 0.8, 0.88, yc, yR],
    [zE - 0.22, 0.88, yc, yR - 0.06], [zE + 0.12, 0.86, yc, belt + 0.03]], 1, hw);
  const NR = 28, off = (j) => Math.abs(((j + 0.5) / NR) * Math.PI * 2 - Math.PI);
  const cg = loft(cab, NR, ce, ct, (k, j) => (k < 0 || k > 4 ? 0 : k === 0 ? (off(j) < 1.2 ? 1 : 0) : k === 4 ? (off(j) < 1.0 ? 1 : 0) : off(j) >= 0.9 && off(j) < 1.5 ? 1 : 0));
  b.add(cg[0], M.roof); b.add(cg[1], M.glass);
  const cY = surface(cab, ce, ct), cX = flank(cab, ce, ct);
  const zD = zT + 1.08, zG = zE - 0.86, nw = 4, step = (zG - 0.86 - zD) / nw, pillars = [zT + 0.06, zD];      // zD: final de la puerta delantera · zG: final de la trasera
  for (let k = 1; k <= nw; k++) pillars.push(zD + k * step);
  for (const s of [-1, 1]) {
    for (const z of pillars) b.side(s, z - 0.035, z + 0.035, belt + 0.01, yR - 0.09, cX, M.chrome, 0.006);
    b.side(s, zG - 0.03, zE - 0.2, belt + 0.01, yR - 0.09, cX, M.roof, 0.006);      // montante trasero ancho, con su luz de cortesía
    b.side(s, zG + 0.2, zG + 0.26, belt + 0.14, yR - 0.2, cX, M.head, 0.01);
    // molduras cromadas, filete de color, juntas y manillas de las cuatro puertas, pasos de rueda y retrovisor
    band(b, body, bX, s, zF, zE, 0.955, 0.99, M.chrome, 0.008, 30);
    band(b, body, bX, s, -hl + 0.5, hl - 0.3, 0.5, 0.535, M.chrome, 0.012, 34);
    band(b, body, bX, s, -hl + 0.5, hl - 0.3, 0.575, 0.6, M.accent, 0.008, 34);
    band(b, body, bX, s, zA + r + 0.12, zB - r - 0.1, 0.03, 0.1, M.chrome, 0.008, 20);
    for (const z of [zT + 0.08, zD, zG - 0.86, zG]) panel(b, s, bX, z - 0.007, z + 0.007, 0.26, belt - 0.04, M.black, 0.01, 6);
    for (const z of [zD, zG]) panel(b, s, bX, z - 0.2, z - 0.07, belt - 0.15, belt - 0.125, M.chrome, 0.02);
    arch(b, s, bX(zA, 0.5), zA, r, 0.05, 0.34); arch(b, s, bX(zB, 0.5), zB, r, 0.04, 0.34);
    b.limb([s * (hw - 0.03), belt + 0.02, zT + 0.3], [s * (hw + 0.12), belt + 0.09, zT + 0.26], 0.01, 0.01, M.chrome, 5);
    b.box(0.15, 0.09, 0.06, s * (hw + 0.14), belt + 0.11, zT + 0.26, M.paint);
    // faros dobles, intermitentes, pilotos verticales y escapes
    for (const x of [0.56, 0.75]) { b.box(0.17, 0.1, 0.05, s * x, 0.69, -hl - 0.006, M.chrome); b.box(0.14, 0.075, 0.03, s * x, 0.69, -hl - 0.026, M.head); }
    b.box(0.2, 0.04, 0.03, s * 0.66, 0.57, -hl - 0.014, M.head);
    b.box(0.1, 0.27, 0.03, s * (hw - 0.17), 0.63, hl + 0.004, M.tail);
    b.box(0.03, 0.31, 0.035, s * (hw - 0.1), 0.63, hl + 0.004, M.chrome);
    b.cyl(0.04, 0.04, 0.3, s * 0.6, 0.28, hl - 0.06, M.chrome, 'z', 10); b.disc(0.032, s * 0.6, 0.28, hl + 0.091, M.black, 'z+', 10);
    b.limb([s * 0.6, belt + 0.07, zF + 0.05], [s * 0.2, belt + 0.3, zF + 0.3], 0.009, 0.009, M.black, 4);
  }
  // calandra de barras verticales, paragolpes cromados, matrículas, tirador del maletero y junta del capó
  b.box(0.8, 0.24, 0.04, 0, 0.65, -hl, M.black);
  for (let i = -4; i <= 4; i++) b.box(0.022, 0.22, 0.03, i * 0.085, 0.65, -hl - 0.014, M.chrome);
  b.box(0.86, 0.025, 0.05, 0, 0.775, -hl - 0.01, M.chrome);
  b.box(W * 0.98, 0.13, 0.18, 0, 0.4, -hl - 0.01, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.4, -hl - 0.102), M.plate);
  b.box(W * 0.96, 0.13, 0.17, 0, 0.4, hl + 0.005, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.62, hl + 0.006), M.plate);
  b.box(0.2, 0.03, 0.04, 0, 0.8, hl + 0.004, M.chrome);
  b.ribbon(-0.012, 0.012, -hl + 0.1, zF - 0.1, bY, M.chrome, 0.006, 1);
  // techo: dos lunas practicables y, sobre el maletero, antena en bumerán
  for (const z of [zT + 1.5, zT + 3.1]) b.ribbon(-0.36, 0.36, z, z + 0.8, cY, M.glass, 0.007, 4);
  const za = zE + 0.7, ya = bY(za, 0);
  b.limb([0, ya - 0.01, za], [0, ya + 0.1, za], 0.012, 0.012, M.chrome, 5);
  for (const s of [-1, 1]) b.limb([0, ya + 0.1, za], [s * 0.42, ya + 0.16, za + 0.2], 0.014, 0.008, M.chrome, 5);
  b.box(W * 0.7, 0.16, L - 1.2, 0, 0.3, 0, M.black);
  for (const z of [zA, zB]) b.cyl(0.05, 0.05, W - 0.3, 0, r, z, M.black, 'x', 8);
  const xw = hw - ww / 2 - 0.02;
  return { geo: b.build(), kind: 'car', wheels: [[-xw, r, zA], [xw, r, zA], [-xw, r, zB], [xw, r, zB]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L: L + 0.18, W, H: yR }, exhaust: [[-0.6, 0.28, hl + 0.12], [0.6, 0.28, hl + 0.12]], flame: 1, hover: 0, glow: [],
    pov: { eye: [-0.42, 1.25, zT + 0.44], type: 'wheel', wheel: [-0.42, 0.96, zT + 0.04], wheelR: 0.2, pitch: 0.03 } };
}

// ───────── Furgoneta de reparto: morro corto, parabrisas grande partido, caja cuadrada de techo alto con franja lisa y portón trasero de persiana ─────────
function buildDelivery(sh) {
  const L = sh.L || 6.3, W = sh.W || 2.2, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.38, ww = 0.26, rs = 1.7, z0 = -hl, cw = hw * 0.97, e = 0.17, tw = 0.96, y0 = 0.5, yW = 1.3, yT = 2.5, yR = 2.76;      // yW e yT: pie y alto del parabrisas · yR: techo
  const zA = z0 + 0.95, zR = hl - 1.55, zW = z0 + 0.5, zT = z0 + 1.05, zD = z0 + 2.0;                                              // ejes, base y alto del parabrisas y final de la puerta
  const body = sect([[z0, 0.9, 0.66, 1.1], [z0 + 0.06, 0.985, 0.54, 1.2], [zW, 1, y0, yW], [zT, 1, y0, yT], [zT + 0.35, 1, y0, yR], [hl - 0.06, 1, y0, yR], [hl, 0.985, 0.56, yR - 0.03]], 1, cw);
  b.add(loft(body, 24, e, tw)[0], M.paint);
  const X = flank(body, e, tw), Y = surface(body, e, tw), wsZ = (y) => zW + (y - yW) / (yT - yW) * (zT - zW);
  b.patch((u, v) => { const x = lerp(-0.9, 0.9, u) * cw * tw, z = lerp(zW + 0.05, zT - 0.07, v); return [x, Y(z, x) + 0.005, z - 0.008]; }, 10, 4, M.glass, [0, 0.4, -1]);
  b.limb([0, yW + 0.1, wsZ(yW + 0.1) - 0.02], [0, yT - 0.16, wsZ(yT - 0.16) - 0.02], 0.016, 0.016, M.black, 5);
  for (const s of [-1, 1]) b.limb([s * 0.74, yW + 0.14, wsZ(yW + 0.14) - 0.025], [s * 0.3, yW + 0.5, wsZ(yW + 0.5) - 0.025], 0.01, 0.01, M.black, 4);
  // frontal: calandra, faros redondos con aro, intermitentes, paragolpes y matrícula
  b.box(1.0, 0.26, 0.03, 0, 0.92, z0 - 0.004, M.black);
  for (let k = 0; k < 3; k++) b.box(0.94, 0.022, 0.03, 0, 0.85 + k * 0.07, z0 - 0.014, M.chrome);
  b.box(W * 0.95, 0.2, 0.16, 0, 0.56, z0 + 0.03, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.56, z0 - 0.052), M.plate);
  for (const s of [-1, 1]) {
    b.cyl(0.115, 0.115, 0.06, s * 0.76, 0.93, z0 - 0.002, M.chrome, 'z', 16);
    b.disc(0.095, s * 0.76, 0.93, z0 - 0.033, M.head, 'z-', 16);
    b.box(0.16, 0.055, 0.03, s * 0.76, 0.74, z0 - 0.012, M.head);
  }
  // costados: ventanilla de la cabina, puerta corredera, retrovisor de brazo, franja lisa de color, pasos de rueda y estribo
  for (const s of [-1, 1]) {
    b.patch((u, v) => { const y = lerp(yW + 0.12, yT - 0.2, v), z = lerp(wsZ(y) + 0.14, zD - 0.14, u); return [s * (X(z, y) + 0.008), y, z]; }, 5, 4, M.glass, [s, 0, 0]);
    for (const z of [zT + 0.02, zD]) panel(b, s, X, z - 0.008, z + 0.008, y0 + 0.06, yT - 0.06, M.black, 0.011, 6);
    panel(b, s, X, zD - 0.3, zD - 0.16, yW - 0.14, yW - 0.1, M.black, 0.02);
    panel(b, s, X, zT + 0.02, zD, yT - 0.068, yT - 0.052, M.black, 0.011);
    panel(b, s, X, zT + 0.03, hl - 0.07, 0.94, yW - 0.02, M.accent, 0.006, 2);
    panel(b, s, X, zW, zT + 0.012, 0.94, 1.12, M.accent, 0.006, 2);
    panel(b, s, X, z0 + 0.09, zW, 0.94, 1.12, M.accent, 0.006, 2);
    panel(b, s, X, zD + 0.02, hl - 0.07, yW + 0.02, yW + 0.07, M.accent, 0.006);
    for (const z of [zD + 1.35, zD + 2.7]) panel(b, s, X, z - 0.006, z + 0.006, y0 + 0.1, yR - 0.14, M.black, 0.009, 6);      // juntas de los paneles de la caja
    b.limb([s * (cw - 0.02), yW + 0.5, zW + 0.34], [s * (cw + 0.24), yW + 0.52, zW + 0.26], 0.014, 0.014, M.black, 5);
    b.limb([s * (cw - 0.02), yW + 0.2, zW + 0.3], [s * (cw + 0.24), yW + 0.3, zW + 0.26], 0.014, 0.014, M.black, 5);
    b.box(0.05, 0.4, 0.2, s * (cw + 0.25), yW + 0.42, zW + 0.26, M.black);
    b.add(new THREE.PlaneGeometry(0.17, 0.36).translate(s * (cw + 0.25), yW + 0.42, zW + 0.292), M.chrome);
    arch(b, s, X(zA, 0.7), zA, r, 0.07, 0.36); arch(b, s, X(zR, 0.7), zR, r, 0.07, 0.5);
    b.box(0.12, 0.05, 0.7, s * (cw - 0.02), y0 - 0.1, zT + 0.5, M.black);
    // zaga: pilotos verticales, luces de gálibo y bisagras del marco
    b.box(0.09, 0.4, 0.03, s * (cw - 0.07), 1.0, hl + 0.006, M.tail);
    b.box(0.12, 0.04, 0.03, s * (cw - 0.3), yR - 0.09, hl + 0.004, M.tail);
    b.box(0.06, 2.0, 0.02, s * (cw - 0.17), 1.66, hl + 0.004, M.black);
  }
  // portón trasero de persiana: lamas, tirador y cerrojo; paragolpes con peldaño y matrícula
  const zt = hl + 0.004;
  b.face(1, -cw + 0.2, cw - 0.2, 0.68, 2.62, zt, M.roof);
  for (let k = 1; k < 13; k++) b.box(2 * cw - 0.42, 0.012, 0.01, 0, 0.68 + k * 0.149, zt + 0.004, M.black);
  b.box(0.3, 0.04, 0.03, 0, 0.8, zt + 0.012, M.black);
  b.box(2 * cw - 0.3, 0.06, 0.02, 0, 2.66, zt, M.black);
  b.box(W * 0.93, 0.1, 0.3, 0, 0.5, hl + 0.08, M.black);
  b.box(W * 0.9, 0.012, 0.26, 0, 0.556, hl + 0.09, M.chrome);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.5, hl + 0.232), M.plate);
  // techo: nervios y panel traslúcido; bajos, ejes y escape
  for (let k = 0; k < 5; k++) b.box(2 * cw * tw - 0.3, 0.02, 0.05, 0, yR + 0.008, zD + 0.3 + k * 0.82, M.black);
  b.ribbon(-0.5, 0.5, zD + 0.6, zD + 1.5, Y, M.roof, 0.006, 2);
  b.box(W * 0.78, 0.22, L - 0.9, 0, 0.52, 0.15, M.black);
  for (const z of [zA, zR]) b.cyl(0.05, 0.05, W - 0.3, 0, r, z, M.black, 'x', 8);
  b.cyl(0.042, 0.042, 0.3, -0.7, 0.36, hl - 0.03, M.chrome, 'z', 10);
  b.disc(0.034, -0.7, 0.36, hl + 0.121, M.black, 'z+', 10);
  const xF = cw - ww / 2 + 0.01, xR = cw - ww * rs / 2 + 0.01;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zA], [xF, r, zA], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: rs,
    dims: { L: L + 0.24, W, H: yR + 0.02 }, exhaust: [[-0.7, 0.36, hl + 0.16]], flame: 1.1, hover: 0, glow: [],
    pov: { eye: [-0.54, 2.02, zT + 0.52], type: 'wheel', wheel: [-0.54, 1.7, zT + 0.16], wheelR: 0.21, pitch: 0.06 } };
}

const CALLE = { tuner: buildTuner, derrape: buildDrift, lowrider: buildLowrider, hotrod: buildHotrod, dragster: buildDragster, pickup: buildPickup, limusina: buildLimo, reparto: buildDelivery };
// ═════════ Fin de los coches de calle ═════════

// ═════════ Vehículos ligeros y de ocio: autocaravana, autobús escolar, tractor, carrito de golf, quad, café racer, moto de policía, bicicleta y monociclo ═════════
// Arquetipos genéricos, sin marcas ni rótulos. Las balizas van en `beacons`; el tractor devuelve además `frontScale`
// (escala de las ruedas delanteras respecto de las traseras, que son las que dan wheelR) y la bicicleta, `flame: 0` (sin fuego de turbo).

// Rueda de bicicleta de carretera: cubierta fina, aro de perfil, radios cruzados y buje
function roadWheel(r, ww) {
  const b = new Builder(), h = ww / 2, ri = r - 0.03;
  b.add(lathe([[ri + 0.004, -h * 0.8], [r - 0.012, -h], [r, 0], [r - 0.012, h], [ri + 0.004, h * 0.8]], 28), M.tire);
  b.add(lathe([[ri - 0.028, 0], [ri + 0.005, -h * 0.78], [ri + 0.005, h * 0.78], [ri - 0.028, 0]], 28), M.chrome);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, s = k % 2 ? 1 : -1, c = a + s * 0.14;
    b.limb([s * 0.03, Math.cos(a) * 0.018, Math.sin(a) * 0.018], [0, Math.cos(c) * (ri - 0.02), Math.sin(c) * (ri - 0.02)], 0.0035, 0.0035, M.chrome, 3);
  }
  b.cyl(0.02, 0.02, 0.08, 0, 0, 0, M.chrome, 'x', 8);
  return b.build();
}

// ───────── Bicicleta de carretera: cuadro de triángulo, manillar curvo, ruedas finas y ciclista acoplado (maillot del color del esquema) ─────────
function buildBicycle(sh) {
  const b = new Builder(), r = 0.34, ww = 0.032, zf = -0.5, zr = 0.5;
  const BB = [0, 0.275, 0.09], ST = [0, 0.79, 0.245], HT = [0, 0.84, -0.3], HB = [0, 0.72, -0.335];      // pedalier, nudo del sillín y pipa (arriba y abajo)
  // cuadro: tubos del sillín, horizontal y diagonal, pipa, tirantes, vainas y horquilla
  b.limb(BB, [0, 0.93, 0.287], 0.017, 0.014, M.paint, 8);
  b.limb(HT, ST, 0.016, 0.016, M.paint, 8);
  b.limb(HB, BB, 0.021, 0.021, M.paint, 8);
  b.limb([0, 0.69, -0.348], [0, 0.875, -0.292], 0.022, 0.022, M.paint, 8);
  b.cyl(0.026, 0.026, 0.07, 0, BB[1], BB[2], M.black, 'x', 10);
  for (const s of [-1, 1]) {
    b.limb([s * 0.012, 0.765, 0.24], [s * 0.058, r, zr], 0.008, 0.007, M.paint, 5);
    b.limb([s * 0.02, BB[1], BB[2] + 0.01], [s * 0.058, r, zr], 0.011, 0.008, M.paint, 5);
    b.tube([[s * 0.03, 0.69, -0.348], [s * 0.044, 0.5, -0.42], [s * 0.05, r, zf]], 0.011, M.paint, 5);
  }
  b.box(0.085, 0.03, 0.035, 0, 0.69, -0.35, M.paint);                                                // cabeza de la horquilla
  b.box(0.05, 0.035, 0.02, 0, 0.7, -0.375, M.black);                                                 // freno delantero
  b.box(0.05, 0.03, 0.02, 0, 0.7, 0.3, M.black, -0.5);                                               // freno trasero
  // sillín, potencia y manillar de carretera con cinta del color de acento, manetas y luz
  b.add(loft(sect([[0.15, 0.018, 0.948, 0.966], [0.26, 0.035, 0.942, 0.976], [0.37, 0.07, 0.942, 0.982], [0.425, 0.06, 0.952, 0.98]]), 10, 0.6, 0.8)[0], M.black);
  b.limb([0, 0.885, -0.29], [0, 0.9, -0.4], 0.014, 0.013, M.black, 6);
  b.limb([-0.09, 0.9, -0.4], [0.09, 0.9, -0.4], 0.013, 0.013, M.chrome, 6);
  for (const s of [-1, 1]) {
    b.tube([[s * 0.085, 0.9, -0.4], [s * 0.19, 0.9, -0.4], [s * 0.2, 0.9, -0.47], [s * 0.2, 0.86, -0.505], [s * 0.2, 0.79, -0.48], [s * 0.2, 0.76, -0.4]], 0.0125, M.accent, 6);
    b.box(0.03, 0.085, 0.04, s * 0.2, 0.925, -0.492, M.black, 0.35);
    b.limb([s * 0.2, 0.9, -0.525], [s * 0.2, 0.8, -0.53], 0.006, 0.005, M.chrome, 4);
  }
  b.box(0.04, 0.03, 0.05, 0, 0.93, -0.425, M.black);
  b.box(0.03, 0.022, 0.006, 0, 0.93, -0.452, M.head);
  // transmisión: plato, bielas y pedales, cadena, piñones y cambio
  b.cyl(0.095, 0.095, 0.006, 0.047, BB[1], BB[2], M.chrome, 'x', 20);
  b.cyl(0.05, 0.05, 0.01, 0.05, BB[1], BB[2], M.black, 'x', 12);
  const ped = [[1, 0.203, -0.064], [-1, 0.347, 0.244]];
  for (const [s, py, pz] of ped) {
    b.limb([s * 0.055, BB[1], BB[2]], [s * 0.075, py, pz], 0.01, 0.008, M.chrome, 5);
    b.box(0.075, 0.016, 0.06, s * 0.118, py, pz, M.black);
  }
  b.box(0.005, 0.008, 0.4, 0.047, 0.372, 0.295, M.black, 0.01);
  b.limb([0.047, 0.182, 0.1], [0.047, 0.245, 0.5], 0.004, 0.004, M.black, 4);
  b.cyl(0.028, 0.05, 0.028, 0.036, r, zr, M.chrome, 'x', 12);
  b.box(0.012, 0.1, 0.022, 0.052, 0.27, zr + 0.005, M.black, 0.15);
  // bidón, luz trasera en la tija y reflectante
  b.limb([0, 0.568, -0.12], [0, 0.421, 0.02], 0.033, 0.033, M.accent, 10);
  b.limb([0, 0.585, -0.136], [0, 0.568, -0.12], 0.016, 0.026, M.black, 8);
  b.box(0.045, 0.075, 0.03, 0, 0.87, 0.292, M.tail, 0.3);
  // ciclista: tronco tendido hacia el manillar, culote, maillot, casco con gafas y manos en las manetas
  const P = [1.0, 0.3], S = [1.33, -0.1], H = [1.47, -0.235];
  const flatCyl = (a, c, r0, r1, kx, mi) => {
    const d = new THREE.Vector3(0, c[0] - a[0], c[1] - a[1]), len = d.length();
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).setPosition(0, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
    b.add(new THREE.CylinderGeometry(r1, r0, len, 12).scale(kx, 1, 1), mi, m);
  };
  const at = (t) => [lerp(P[0], S[0], t), lerp(P[1], S[1], t)];
  flatCyl([P[0] - 0.04, P[1]], [S[0] + 0.02, S[1]], 0.112, 0.125, 1.45, M.paint);
  flatCyl(at(0.5), at(0.66), 0.125, 0.128, 1.45, M.accent);                                          // banda del maillot
  b.sph(0.14, 0, P[0], P[1], M.black, 1.25, 0.8, 1);
  b.limb([0, S[0], S[1]], [0, H[0] - 0.07, H[1] + 0.03], 0.052, 0.05, M.black, 8);
  b.sph(0.112, 0, H[0], H[1], M.black, 0.95, 1, 1.08);
  b.add(new THREE.SphereGeometry(0.116, 12, 3, Math.PI * 1.5 - 0.85, 1.7, 1.2, 0.36).scale(0.95, 1, 1.08).translate(0, H[0], H[1]), M.glass);
  b.add(new THREE.SphereGeometry(0.13, 14, 6, 0, Math.PI * 2, 0, 1.25).scale(0.98, 0.9, 1.25).translate(0, H[0] + 0.012, H[1] + 0.02), M.roof);
  for (const x of [-0.05, 0, 0.05]) b.box(0.018, 0.02, 0.17, x, H[0] + (x ? 0.112 : 0.122), H[1] + 0.02, M.black);
  for (const s of [-1, 1]) {
    const sh0 = [s * 0.18, S[0] - 0.03, S[1]], hand = [s * 0.2, 0.955, -0.475], el = joint(sh0, hand, 0.3, 0.29, [s * 0.6, -0.5, 0.6]);
    b.sph(0.072, sh0[0] - s * 0.012, sh0[1], sh0[2], M.paint);
    b.limb(sh0, el, 0.056, 0.046, M.paint, 8); b.limb(el, hand, 0.045, 0.036, M.black, 8);
    b.sph(0.047, el[0], el[1], el[2], M.black); b.sph(0.043, hand[0], hand[1], hand[2], M.black);
    const hipJ = [s * 0.085, P[0] - 0.02, P[1] - 0.04], foot = s > 0 ? [0.1, 0.3, -0.03] : [-0.1, 0.445, 0.275], knee = joint(hipJ, foot, 0.43, 0.44, [s * 0.12, 0.4, -1]);
    b.limb(hipJ, knee, 0.086, 0.066, M.black, 8); b.limb(knee, foot, 0.06, 0.042, M.black, 8);
    b.sph(0.067, knee[0], knee[1], knee[2], M.black);
    b.box(0.075, 0.06, 0.25, foot[0], foot[1] - 0.05, foot[2] - 0.055, M.roof, s > 0 ? 0.3 : -0.1);    // zapatillas
  }
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', wheelGeo: roadWheel(r, ww), rearScale: 1,
    dims: { L: 1.72, W: 0.6, H: 1.6 }, exhaust: [[0, 0.55, 0.86]], flame: 0, hover: 0, glow: [],
    pov: { eye: [0, 1.25, -0.02], type: 'bars', wheel: null, wheelR: 0, pitch: 0.3 } };
}

// ───────── Monociclo eléctrico: una rueda ancha bajo una carcasa con reposapiés, y piloto de pie con mochila ─────────
function buildUnicycle(sh) {
  const b = new Builder(), r = 0.24, ww = 0.1, R = 0.3, hw = 0.085, A = 1.95, yp = 0.165;      // R: radio de la carcasa · A: hasta dónde baja · yp: reposapiés
  // carcasa: dos tapas laterales y banda superior (la rueda asoma por debajo), aro luminoso, almohadillas y asa
  const pts = Array.from({ length: 17 }, (_, k) => { const a = -A + (k / 16) * 2 * A; return [Math.sin(a) * R, r + Math.cos(a) * R]; });
  for (const s of [-1, 1]) {
    b.plate(pts, 0.02, s * (hw - 0.01), M.paint);
    b.add(new THREE.RingGeometry(0.17, 0.19, 24).rotateY(s * Math.PI / 2).translate(s * (hw + 0.002), r, 0), M.accent);
    b.box(0.022, 0.17, 0.2, s * (hw + 0.008), r + 0.2, 0, M.black);
    // reposapiés abatible con lija
    b.box(0.13, 0.016, 0.24, s * (hw + 0.065), yp - 0.008, 0, M.black);
    b.box(0.11, 0.004, 0.2, s * (hw + 0.068), yp + 0.002, 0, M.tire);
    b.box(0.03, 0.05, 0.1, s * (hw + 0.012), yp + 0.012, 0, M.chrome);
  }
  b.fender(0, r, R - 0.014, 2 * hw, -A, A, M.paint, 0.012);
  b.tube([[0, r + R, -0.075], [0, r + R + 0.045, -0.055], [0, r + R + 0.045, 0.055], [0, r + R, 0.075]], 0.01, M.black, 6);
  for (const [a, mi, w] of [[-1.05, M.head, 0.05], [1.05, M.tail, 0.08]]) b.box(0.12, 0.012, w, 0, r + Math.cos(a) * (R + 0.006), Math.sin(a) * (R + 0.006), mi, a);
  b.box(0.1, 0.012, 0.04, 0, r + Math.cos(1.5) * (R + 0.006), Math.sin(1.5) * (R + 0.006), M.accent, 1.5);
  // piloto de pie, con las rodillas algo flexionadas y los brazos adelantados para guardar el equilibrio
  rider(b, { hip: [1.03, 0.02], sho: [1.5, -0.04], head: [1.715, -0.07], hipW: 0.13,
    hands: (s) => [s * 0.36, 1.14, -0.33], elbow: (s) => [s * 0.7, -0.7, 0.3],
    feet: (s) => [s * 0.155, yp + 0.087, 0.03], knee: (s) => [s * 0.1, 0, -1] });
  // mochila con bolsillo, correas y reflectante
  b.add(loft(sect([[0.1, 0.12, 1.1, 1.47], [0.18, 0.155, 1.07, 1.5], [0.27, 0.15, 1.08, 1.49], [0.31, 0.11, 1.13, 1.43]]), 12, 0.45, 0.88)[0], M.accent);
  b.box(0.2, 0.15, 0.03, 0, 1.2, 0.305, M.black);
  b.box(0.1, 0.03, 0.012, 0, 1.36, 0.312, M.tail);
  for (const s of [-1, 1]) b.tube([[s * 0.11, 1.47, 0.12], [s * 0.125, 1.535, -0.03], [s * 0.135, 1.42, -0.135], [s * 0.15, 1.18, -0.1]], 0.014, M.accent, 5);
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, 0]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'scoot', rearScale: 1,
    dims: { L: 0.72, W: 0.75, H: 1.86 }, exhaust: [[0, 0.3, 0.33]], flame: 0.5, hover: 0, glow: [],
    pov: { eye: [0, 1.68, -0.15], type: 'bars', wheel: null, wheelR: 0, pitch: 0.15 } };
}

// ───────── Café racer: clásica rebajada con semimanillares, depósito alargado, colín monoplaza, faro redondo y megáfonos ─────────
function buildCafe(sh) {
  const b = new Builder(), r = 0.31, ww = 0.11, zf = -0.72, zr = 0.7;
  // bicilíndrico en paralelo refrigerado por aire: cárter, bloque con aletas, tapa de balancines y carburadores con trompetas
  b.box(0.3, 0.2, 0.44, 0, 0.36, -0.02, M.black);
  b.box(0.25, 0.26, 0.17, 0, 0.59, -0.12, M.black, -0.3);
  for (let k = 0; k < 5; k++) b.box(0.3, 0.012, 0.21, 0, 0.5 + k * 0.045, -0.092 - k * 0.014, M.chrome, -0.3);
  b.box(0.24, 0.05, 0.19, 0, 0.735, -0.165, M.chrome, -0.3);
  for (const s of [-1, 1]) {
    b.cyl(0.11, 0.11, 0.03, s * 0.165, 0.37, 0.05, M.chrome, 'x', 14);
    b.cyl(0.032, 0.032, 0.1, s * 0.07, 0.62, 0.03, M.chrome, 'z', 10);
    b.cyl(0.03, 0.05, 0.05, s * 0.07, 0.62, 0.105, M.chrome, 'z', 10);
    b.disc(0.03, s * 0.07, 0.62, 0.131, M.black, 'z+', 10);
    // chasis de doble cuna, subchasis, basculante, amortiguadores con muelle y horquilla con fuelles
    b.tube([[s * 0.05, 0.9, -0.44], [s * 0.1, 0.27, -0.3], [s * 0.12, 0.25, 0.22], [s * 0.12, 0.66, 0.34]], 0.02, M.black, 6);
    b.limb([s * 0.11, 0.72, 0.26], [s * 0.09, 0.8, 0.86], 0.016, 0.016, M.black, 5);
    b.limb([s * 0.11, 0.4, 0.24], [s * 0.1, r, zr], 0.03, 0.024, M.chrome, 6);
    b.limb([s * 0.13, 0.75, 0.5], [s * 0.13, r + 0.03, zr - 0.04], 0.011, 0.011, M.chrome, 5);
    b.limb([s * 0.13, 0.71, 0.515], [s * 0.13, 0.5, 0.6], 0.03, 0.03, M.chrome, 8);
    b.limb([s * 0.09, r, zf], [s * 0.09, 0.96, -0.45], 0.022, 0.022, M.chrome, 8);
    b.limb([s * 0.09, 0.56, -0.616], [s * 0.09, 0.76, -0.533], 0.032, 0.032, M.black, 8);
    b.box(0.05, 0.03, 0.09, s * 0.2, 0.44, 0.36, M.chrome);                                          // estriberas retrasadas
    // escape: colector y megáfono a cada lado
    b.tube([[s * 0.07, 0.6, -0.2], [s * 0.15, 0.32, -0.29], [s * 0.19, 0.27, 0.0], [s * 0.2, 0.28, 0.3]], 0.022, M.chrome, 6);
    b.limb([s * 0.2, 0.28, 0.28], [s * 0.22, 0.36, 0.92], 0.028, 0.062, M.chrome, 12);
    b.disc(0.052, s * 0.2203, 0.3612, 0.9215, M.black, 'z+', 12);
  }
  b.limb([0, 0.9, -0.44], [0, 0.75, 0.22], 0.028, 0.028, M.black, 6);
  for (const [y, z] of [[0.955, -0.452], [0.78, -0.525]]) b.box(0.25, 0.03, 0.075, 0, y, z, M.black, -0.39);
  b.fender(zf, r, r + 0.03, 0.13, -0.45, 0.65, M.chrome, 0.03);
  b.fender(zr, r, r + 0.035, 0.15, -0.35, 1.0, M.chrome, 0.035);
  b.cyl(0.12, 0.12, 0.006, 0.066, r, zf, M.chrome, 'x', 16);                                           // disco de freno
  b.box(0.012, 0.03, 0.46, -0.1, 0.355, 0.47, M.black, -0.1);                                         // cadena
  b.cyl(0.09, 0.09, 0.008, -0.085, r, zr, M.chrome, 'x', 16);
  // faro redondo, dos relojes y semimanillares con retrovisores de extremo
  b.cyl(0.105, 0.06, 0.14, 0, 0.87, -0.6, M.chrome, 'z', 18);
  b.disc(0.094, 0, 0.87, -0.671, M.head, 'z-', 18);
  for (const s of [-1, 1]) {
    b.cyl(0.042, 0.042, 0.04, s * 0.055, 0.995, -0.5, M.chrome, 'y', 12);
    b.disc(0.036, s * 0.055, 1.016, -0.5, M.black, 'y+', 12);
    b.limb([s * 0.09, 0.93, -0.462], [s * 0.3, 0.89, -0.36], 0.013, 0.013, M.chrome, 6);
    b.limb([s * 0.235, 0.902, -0.392], [s * 0.315, 0.887, -0.353], 0.019, 0.019, M.tire, 8);
    b.limb([s * 0.2, 0.91, -0.43], [s * 0.3, 0.895, -0.405], 0.005, 0.005, M.chrome, 4);
    b.limb([s * 0.315, 0.887, -0.353], [s * 0.35, 0.85, -0.345], 0.006, 0.006, M.chrome, 4);
    b.cyl(0.04, 0.04, 0.012, s * 0.355, 0.83, -0.345, M.chrome, 'z', 12);
  }
  // depósito alargado con franja, tapón y rodilleras; asiento monoplaza y colín con piloto redondo
  const tank = sect([[-0.48, 0.09, 0.78, 0.9], [-0.38, 0.16, 0.74, 0.99], [-0.15, 0.175, 0.73, 1.0], [0.08, 0.145, 0.74, 0.96], [0.24, 0.1, 0.76, 0.9]]);
  b.add(loft(tank, 16, 0.6, 0.75)[0], M.paint);
  const tY = surface(tank, 0.6, 0.75), tX = flank(tank, 0.6, 0.75);
  b.ribbon(-0.045, 0.045, -0.45, 0.21, tY, M.accent, 0.006);
  b.cyl(0.035, 0.035, 0.02, 0, tY(-0.3, 0) + 0.014, -0.3, M.chrome, 'y', 12);
  for (const s of [-1, 1]) b.side(s, -0.08, 0.2, 0.8, 0.9, tX, M.black, 0.006);
  b.add(loft(sect([[0.2, 0.12, 0.78, 0.87], [0.4, 0.145, 0.78, 0.86], [0.56, 0.135, 0.8, 0.9]]), 12, 0.5, 0.85)[0], M.black);
  const hump = sect([[0.5, 0.13, 0.8, 0.92], [0.62, 0.145, 0.8, 1.0], [0.82, 0.125, 0.82, 0.99], [0.94, 0.07, 0.86, 0.96]]);
  b.add(loft(hump, 14, 0.6, 0.8)[0], M.paint);
  b.ribbon(-0.045, 0.045, 0.56, 0.92, surface(hump, 0.6, 0.8), M.accent, 0.006);
  b.cyl(0.05, 0.05, 0.03, 0, 0.9, 0.945, M.chrome, 'z', 12);
  b.disc(0.042, 0, 0.9, 0.961, M.tail, 'z+', 12);
  for (const s of [-1, 1]) b.sph(0.1, s * 0.12, 0.64, 0.36, M.paint, 0.3, 0.85, 1.25);                // tapas laterales
  b.box(0.2, 0.13, 0.012, 0, 0.52, 1.035, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.52, 1.042), M.plate);
  // piloto echado sobre el depósito, con los pies atrás
  rider(b, { hip: [0.93, 0.36], sho: [1.27, -0.08], head: [1.42, -0.24],
    hands: (s) => [s * 0.285, 0.925, -0.365], elbow: (s) => [s * 0.8, -0.5, 0.5],
    feet: (s) => [s * 0.2, 0.53, 0.38], knee: (s) => [s * 0.3, 0.5, -1], boot: () => [-0.3, 0] });
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: 1.3,
    dims: { L: 2.1, W: 0.74, H: 1.57 }, exhaust: [[-0.22, 0.36, 0.96], [0.22, 0.36, 0.96]], flame: 0.9, hover: 0, glow: [],
    pov: { eye: [0, 1.1, 0.1], type: 'bars', wheel: null, wheelR: 0, pitch: 0.22 } };
}

// ───────── Moto de policía: turismo con carenado y pantalla, bóxer con defensas, maletas, baliza en mástil y destellantes azules ─────────
// Blanca con una franja el primer esquema; sin escudos ni rótulos.
function buildPoliceBike(sh) {
  const b = new Builder(), r = 0.32, ww = 0.13, zf = -0.86, zr = 0.8, rs = 1.5, px = 0.34, beacons = [];
  // horquilla, guardabarros y carenado con doble óptica, franja y salpicadero (la tapa trasera)
  for (const s of [-1, 1]) b.limb([s * 0.1, r, zf], [s * 0.09, 0.98, -0.56], 0.026, 0.026, M.chrome, 8);
  b.fender(zf, r, r + 0.035, 0.17, -0.9, 0.9, M.paint, 0.04);
  const fair = sect([[-1.04, 0.1, 0.82, 0.98], [-0.96, 0.3, 0.74, 1.12], [-0.82, 0.4, 0.7, 1.2], [-0.64, 0.42, 0.66, 1.2], [-0.54, 0.38, 0.68, 1.14]]);
  const fg = loft(fair, 18, 0.55, 0.75, (k) => (k === fair.length ? 1 : 0));
  b.add(fg[0], M.paint); if (fg[1]) b.add(fg[1], M.black);
  const fX = flank(fair, 0.55, 0.75);
  for (const s of [-1, 1]) {
    b.side(s, -1.025, -0.9, 0.88, 0.97, fX, M.head, 0.008);
    b.side(s, -0.9, -0.56, 0.78, 0.86, fX, M.accent, 0.006);
    // destellantes delanteros sobre soporte y retrovisores
    b.cyl(0.03, 0.03, 0.06, s * 0.3, 1.06, -0.93, M.black, 'z', 8);
    beacons.push([s * 0.3, 1.06, -0.975, BLUE, s < 0 ? 0 : 1, 0.5, [0.085, 0.085, 0.04]]);
    b.limb([s * 0.38, 1.12, -0.7], [s * 0.47, 1.17, -0.68], 0.012, 0.012, M.black, 5);
    b.box(0.15, 0.09, 0.03, s * 0.52, 1.19, -0.68, M.black);
    b.add(new THREE.PlaneGeometry(0.13, 0.07).translate(s * 0.52, 1.19, -0.664), M.chrome);
  }
  const ws = (u, v) => { const x = (2 * u - 1) * lerp(0.34, 0.24, v); return [x, lerp(1.17, 1.6, v), lerp(-0.82, -0.6, v) + 0.6 * x * x]; };
  b.patch(ws, 8, 4, M.glass, [0, 0.3, -1]);
  b.tube([ws(0, 0), ...Array.from({ length: 7 }, (_, k) => ws(k / 6, 1)), ws(1, 0)], 0.008, M.black, 5);
  b.box(0.2, 0.07, 0.05, 0, 1.15, -0.6, M.black, 0.5);
  // bóxer con tapas de culata y defensas cromadas, cardán y escape
  b.box(0.3, 0.3, 0.5, 0, 0.44, -0.12, M.black);
  b.box(0.26, 0.05, 0.56, 0, 0.27, -0.1, M.black);
  for (const s of [-1, 1]) {
    b.cyl(0.1, 0.1, 0.2, s * 0.24, 0.42, -0.2, M.black, 'x', 12);
    b.cyl(s > 0 ? 0.09 : 0.07, s > 0 ? 0.07 : 0.09, 0.05, s * 0.365, 0.42, -0.2, M.chrome, 'x', 12);
    b.tube([[s * 0.16, 0.66, -0.44], [s * 0.43, 0.54, -0.4], [s * 0.45, 0.34, -0.2], [s * 0.2, 0.27, 0.0]], 0.015, M.chrome, 6);
    b.limb([s * 0.13, 0.94, -0.52], [s * 0.15, 0.46, 0.3], 0.028, 0.028, M.black, 6);
    b.box(0.1, 0.03, 0.08, s * 0.22, 0.34, 0.02, M.chrome);
  }
  b.limb([-0.12, 0.36, 0.2], [-0.11, r, zr], 0.04, 0.036, M.black, 8);
  b.limb([0.13, 0.36, 0.2], [0.12, r, zr], 0.026, 0.024, M.black, 6);
  b.limb([0.2, 0.3, 0.1], [0.235, 0.33, 1.06], 0.042, 0.055, M.chrome, 10);
  b.disc(0.045, 0.2352, 0.3302, 1.0615, M.black, 'z+', 10);
  // depósito con franja, asiento individual, cofre de la emisora con antena y zaga
  const tank = sect([[-0.56, 0.2, 0.8, 1.0], [-0.4, 0.23, 0.76, 1.06], [-0.15, 0.22, 0.74, 1.04], [0.08, 0.17, 0.74, 0.94], [0.2, 0.1, 0.76, 0.86]]);
  b.add(loft(tank, 16, 0.6, 0.75)[0], M.paint);
  const tX = flank(tank, 0.6, 0.75);
  for (const s of [-1, 1]) b.side(s, -0.52, 0.12, 0.84, 0.92, tX, M.accent, 0.006);
  b.ribbon(-0.06, 0.06, -0.2, 0.14, surface(tank, 0.6, 0.75), M.black, 0.006);
  b.add(loft(sect([[0.12, 0.16, 0.7, 0.82], [0.3, 0.2, 0.68, 0.8], [0.5, 0.2, 0.7, 0.84], [0.62, 0.17, 0.74, 0.93]]), 14, 0.55, 0.85)[0], M.black);
  const rear = sect([[0.2, 0.19, 0.5, 0.72], [0.6, 0.2, 0.58, 0.86], [1.0, 0.17, 0.64, 0.88], [1.14, 0.1, 0.7, 0.84]]);
  b.add(loft(rear, 14, 0.45, 0.85)[0], M.paint);
  b.add(loft(sect([[0.68, 0.15, 0.87, 1.05], [0.72, 0.17, 0.86, 1.09], [1.0, 0.17, 0.86, 1.09], [1.04, 0.15, 0.87, 1.05]]), 14, 0.3, 0.92)[0], M.paint);
  b.box(0.345, 0.03, 0.34, 0, 0.975, 0.86, M.accent);
  b.limb([-0.12, 1.09, 0.96], [-0.13, 1.85, 1.08], 0.006, 0.003, M.black, 4);
  b.box(0.18, 0.05, 0.02, 0, 0.79, 1.148, M.tail);
  // maletas con franja, piloto y destellante; baliza en mástil a la derecha
  for (const s of [-1, 1]) {
    const pod = loft(sect([[0.44, 0.1, 0.46, 0.8], [0.52, 0.125, 0.42, 0.84], [1.02, 0.125, 0.42, 0.84], [1.1, 0.1, 0.46, 0.8]]), 14, 0.3, 0.92);
    b.add(pod[0].translate(s * px, 0, 0), M.paint);
    b.box(0.006, 0.08, 0.52, s * (px + 0.124), 0.66, 0.77, M.accent);
    b.box(0.13, 0.045, 0.02, s * px, 0.62, 1.1, M.tail);
    b.box(0.13, 0.02, 0.1, s * px, 0.845, 1.0, M.black);
    beacons.push([s * px, 0.885, 1.0, BLUE, s < 0 ? 1 : 0, 0.5, [0.11, 0.06, 0.085]]);
    b.limb([s * 0.2, 0.7, 0.7], [s * (px - 0.1), 0.66, 0.74], 0.012, 0.012, M.black, 5);
  }
  b.limb([0.2, 0.9, 1.04], [0.2, 1.42, 1.06], 0.012, 0.01, M.chrome, 6);
  b.cyl(0.035, 0.035, 0.03, 0.2, 1.425, 1.06, M.black, 'y', 10);
  beacons.push([0.2, 1.485, 1.06, BLUE, 0, 0.7, [0.075, 0.09, 0.075]]);
  b.fender(zr, r, r + 0.04, 0.2, 0.3, 1.3, M.black, 0.04);
  b.box(0.2, 0.13, 0.012, 0, 0.5, 1.2, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.5, 1.207), M.plate);
  // manillar de turismo
  b.tube([[-0.37, 1.13, -0.18], [-0.3, 1.15, -0.36], [-0.1, 1.08, -0.52], [0.1, 1.08, -0.52], [0.3, 1.15, -0.36], [0.37, 1.13, -0.18]], 0.014, M.chrome, 6);
  for (const s of [-1, 1]) {
    b.limb([s * 0.085, 0.98, -0.555], [s * 0.1, 1.08, -0.52], 0.016, 0.016, M.chrome, 6);
    b.limb([s * 0.345, 1.138, -0.245], [s * 0.372, 1.128, -0.17], 0.021, 0.021, M.tire, 8);
  }
  // agente erguido, con los pies en las plataformas
  rider(b, { hip: [0.9, 0.36], sho: [1.38, 0.2], head: [1.595, 0.16],
    hands: (s) => [s * 0.36, 1.155, -0.21], elbow: (s) => [s * 0.7, -0.8, 0.3],
    feet: (s) => [s * 0.22, 0.445, 0.04], knee: (s) => [s * 0.3, 0.6, -1] });
  return { geo: b.build(), kind: 'bike', wheels: [[0, r, zf], [0, r, zr]], frontWheels: 1, wheelR: r, wheelW: ww, wheelStyle: 'bike', rearScale: rs,
    dims: { L: 2.4, W: 0.96, H: 1.76 }, exhaust: [[0.235, 0.33, 1.1]], flame: 0.95, hover: 0, glow: [], beacons,
    pov: { eye: [0, 1.25, 0.24], type: 'bars', wheel: null, wheelR: 0, pitch: 0.08 } };
}

// Rueda de quad: neumático de balón con tacos en espiga y llanta hundida
function atvWheel(r, ww) {
  const b = new Builder(), h = ww / 2, ri = r * 0.5, rc = r - 0.022, n = 10;
  b.add(lathe([[ri, -h + 0.02], [rc * 0.8, -h], [rc * 0.95, -h * 0.72], [rc, -h * 0.3], [rc, h * 0.3], [rc * 0.95, h * 0.72], [rc * 0.8, h], [ri, h - 0.02]], 16), M.tire);
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
    const a = ((k + (s > 0 ? 0.5 : 0)) / n) * Math.PI * 2;
    b.add(new THREE.BoxGeometry(h * 0.95, 0.03, 0.06).rotateY(s * 0.45).translate(s * h * 0.46, rc + 0.006, 0).rotateX(a), M.tire);
  }
  b.add(lathe([[ri * 0.7, -h * 0.5], [ri + 0.004, 0], [ri * 0.7, h * 0.5]], 12), M.chrome);
  for (const s of [-1, 1]) {
    b.add(new THREE.CircleGeometry(ri * 0.72, 12).rotateY(s * Math.PI / 2).translate(s * h * 0.5, 0, 0), M.rim);
    b.cyl(0.035, 0.035, 0.03, s * (h * 0.5 + 0.015), 0, 0, M.chrome, 'x', 6);
  }
  return b.build();
}

// ───────── Quad deportivo: cuatro ruedas anchas de tacos, guardabarros de plástico, manillar y piloto a horcajadas (no tumba) ─────────
function buildQuad(sh) {
  const b = new Builder(), r = 0.27, ww = 0.2, rs = 1.2, zf = -0.62, zr = 0.6, xf = 0.46, xr = 0.44;
  // chasis tubular, motor, parachoques y estriberas con protector
  b.box(0.3, 0.34, 0.46, 0, 0.4, 0.06, M.black);
  b.tube([[-0.2, 0.3, -0.84], [-0.2, 0.6, -0.93], [0.2, 0.6, -0.93], [0.2, 0.3, -0.84]], 0.02, M.chrome, 5);
  b.box(0.3, 0.012, 0.4, 0, 0.21, -0.62, M.chrome);                                                    // cubrecárter
  for (const s of [-1, 1]) {
    b.tube([[s * 0.14, 0.26, -0.84], [s * 0.15, 0.24, -0.3], [s * 0.15, 0.24, 0.3], [s * 0.1, 0.5, 0.5]], 0.02, M.black, 4);
    b.tube([[s * 0.16, 0.26, -0.26], [s * 0.36, 0.28, -0.2], [s * 0.36, 0.28, 0.2], [s * 0.16, 0.26, 0.26]], 0.016, M.black, 4);
    b.box(0.15, 0.02, 0.09, s * 0.27, 0.3, 0.02, M.chrome);
    // triángulos de suspensión, amortiguador con muelle del color de acento y bieleta de dirección
    for (const dz of [-0.13, 0.13]) {
      b.limb([s * 0.15, 0.25, zf + dz], [s * (xf - 0.11), r - 0.07, zf], 0.013, 0.013, M.black, 5);
      b.limb([s * 0.13, 0.42, zf + dz], [s * (xf - 0.11), r + 0.07, zf], 0.013, 0.013, M.black, 5);
    }
    b.limb([s * 0.14, 0.66, zf + 0.02], [s * (xf - 0.14), r - 0.03, zf], 0.012, 0.012, M.chrome, 5);
    b.limb([s * 0.155, 0.63, zf + 0.018], [s * (xf - 0.2), 0.36, zf + 0.004], 0.03, 0.03, M.accent, 8);
    b.limb([0, 0.34, zf + 0.12], [s * (xf - 0.11), r, zf + 0.09], 0.008, 0.008, M.chrome, 4);
    b.cyl(0.03, 0.03, 0.1, s * (xf - 0.14), r, zf, M.black, 'x', 8);
    // basculante
    b.limb([s * 0.1, 0.34, 0.22], [s * 0.13, r, zr], 0.026, 0.024, M.black, 6);
  }
  b.cyl(0.024, 0.024, 2 * xr - 0.1, 0, r, zr, M.chrome, 'x', 8);
  b.cyl(0.085, 0.085, 0.01, -0.07, r, zr, M.chrome, 'x', 10);
  b.cyl(0.075, 0.075, 0.008, 0.08, r, zr, M.chrome, 'x', 10);
  b.limb([0, 0.62, 0.3], [0, 0.34, 0.5], 0.03, 0.03, M.accent, 8);
  // morro con faros, aletas delanteras, depósito, asiento largo y aletas traseras
  const nose = sect([[-0.9, 0.13, 0.58, 0.7], [-0.8, 0.22, 0.54, 0.82], [-0.56, 0.24, 0.52, 0.9], [-0.32, 0.2, 0.52, 0.93]]);
  b.add(loft(nose, 16, 0.5, 0.8)[0], M.paint);
  const nX = flank(nose, 0.5, 0.8);
  const tank = sect([[-0.36, 0.19, 0.56, 0.93], [-0.16, 0.21, 0.54, 0.97], [0.06, 0.17, 0.54, 0.9]]);
  b.add(loft(tank, 14, 0.55, 0.8)[0], M.paint);
  const tX = flank(tank, 0.55, 0.8);
  b.cyl(0.035, 0.035, 0.02, 0, 0.975, -0.18, M.black, 'y', 10);
  b.add(loft(sect([[0.0, 0.15, 0.62, 0.87], [0.2, 0.17, 0.62, 0.86], [0.56, 0.16, 0.64, 0.88], [0.8, 0.12, 0.68, 0.9]]), 14, 0.5, 0.85)[0], M.black);
  b.add(loft(sect([[0.42, 0.24, 0.6, 0.72], [0.7, 0.26, 0.62, 0.74], [0.9, 0.2, 0.64, 0.74], [0.96, 0.14, 0.66, 0.73]]), 12, 0.4, 0.9)[0], M.paint);
  for (const s of [-1, 1]) {
    b.side(s, -0.88, -0.76, 0.66, 0.74, nX, M.head, 0.008);
    b.side(s, -0.7, -0.36, 0.74, 0.82, nX, M.accent, 0.006);
    b.side(s, -0.3, 0.02, 0.7, 0.84, tX, M.accent, 0.006);
    mudguard(b, s * xf, zf, r, r + 0.06, 0.27, -1.0, 0.95, M.paint);
    mudguard(b, s * xr, zr, r, r + 0.07, 0.3, -0.95, 1.0, M.paint);
    for (const [z0, z1, x0, x1, y0, y1] of [[-0.78, -0.42, 0.2, 0.34, 0.8, 0.6], [0.4, 0.84, 0.22, 0.3, 0.73, 0.61]]) {
      b.quad([s * x0, y0, z0], [s * x1, y1, z0], [s * x1, y1, z1], [s * x0, y0, z1], M.paint, [s * 0.3, 1, 0]);
      b.quad([s * x0, y0 - 0.012, z0], [s * x1, y1 - 0.012, z0], [s * x1, y1 - 0.012, z1], [s * x0, y0 - 0.012, z1], M.black, [-s * 0.3, -1, 0]);
    }
  }
  // zaga: asidero, piloto y matrícula
  b.tube([[-0.16, 0.72, 0.9], [-0.16, 0.8, 1.03], [0.16, 0.8, 1.03], [0.16, 0.72, 0.9]], 0.014, M.chrome, 4);
  b.box(0.16, 0.045, 0.02, 0, 0.7, 0.968, M.tail);
  b.box(0.2, 0.13, 0.012, 0, 0.55, 0.972, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.55, 0.979), M.plate);
  b.limb([0, 0.64, 0.95], [0, 0.6, 0.972], 0.012, 0.012, M.black, 5);
  // escape alto por la derecha
  b.tube([[0.08, 0.56, -0.06], [0.19, 0.52, 0.1], [0.21, 0.56, 0.36]], 0.022, M.chrome, 6);
  b.limb([0.21, 0.56, 0.34], [0.2, 0.66, 0.98], 0.04, 0.052, M.chrome, 10);
  b.disc(0.042, 0.2, 0.6603, 0.9815, M.black, 'z+', 10);
  // columna de dirección y manillar con protector central
  b.limb([0, 0.46, -0.5], [0, 1.0, -0.33], 0.02, 0.02, M.black, 6);
  b.tube([[-0.37, 1.05, -0.24], [-0.2, 1.07, -0.33], [-0.07, 1.0, -0.34], [0.07, 1.0, -0.34], [0.2, 1.07, -0.33], [0.37, 1.05, -0.24]], 0.014, M.black, 4);
  b.limb([-0.17, 1.075, -0.33], [0.17, 1.075, -0.33], 0.025, 0.025, M.accent, 8);
  for (const s of [-1, 1]) {
    b.limb([s * 0.27, 1.06, -0.292], [s * 0.38, 1.048, -0.235], 0.02, 0.02, M.tire, 8);
    b.limb([s * 0.2, 1.08, -0.35], [s * 0.34, 1.065, -0.29], 0.005, 0.005, M.chrome, 4);
  }
  // piloto a horcajadas, con los codos abiertos
  rider(b, { hip: [0.93, 0.3], sho: [1.38, 0.06], head: [1.59, 0.0], hipW: 0.14,
    hands: (s) => [s * 0.33, 1.085, -0.265], elbow: (s) => [s * 0.9, -0.4, 0.3],
    feet: (s) => [s * 0.27, 0.395, 0.05], knee: (s) => [s * 0.6, 0.6, -1] });
  return { geo: b.build(), kind: 'car', wheels: [[-xf, r, zf], [xf, r, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'kart', wheelGeo: atvWheel(r, ww), rearScale: rs,
    dims: { L: 1.96, W: 2 * xr + ww * rs, H: 1.75 }, exhaust: [[0.2, 0.662, 1.01]], flame: 0.85, hover: 0, glow: [],
    pov: { eye: [0, 1.24, 0.12], type: 'bars', wheel: null, wheelR: 0, pitch: 0.1 } };
}

// ───────── Carrito de golf: morro redondeado, banco de dos plazas, techo sobre cuatro postes y bolsas de palos detrás ─────────
function buildGolfCart(sh) {
  const b = new Builder(), r = 0.22, ww = 0.19, zf = -0.82, zr = 0.8, hw = 0.58, wx = hw - ww / 2 + 0.01, dx = -0.28;      // dx: plaza del conductor
  // bastidor, suelo con alfombrilla y paragolpes
  b.box(1.0, 0.07, 1.9, 0, 0.3, 0.0, M.black);
  b.box(1.12, 0.03, 0.66, 0, 0.345, -0.38, M.paint);
  b.box(1.0, 0.006, 0.56, 0, 0.363, -0.38, M.tire);
  b.box(1.06, 0.07, 0.06, 0, 0.32, -1.21, M.black);
  b.box(1.06, 0.07, 0.06, 0, 0.32, 1.21, M.black);
  // morro con faros y salpicadero (la tapa trasera); columna y volante
  const cowl = sect([[-1.2, 0.72, 0.3, 0.54], [-1.14, 0.9, 0.26, 0.66], [-0.95, 1, 0.24, 0.8], [-0.74, 1, 0.24, 0.86], [-0.68, 0.98, 0.3, 0.86]], 1, hw);
  const cg = loft(cowl, 20, 0.4, 0.86, (k) => (k === cowl.length ? 1 : 0));
  b.add(cg[0], M.paint); if (cg[1]) b.add(cg[1], M.black);
  const cX = flank(cowl, 0.4, 0.86);
  b.ribbon(-0.3, 0.3, -1.1, -0.72, surface(cowl, 0.4, 0.86), M.accent, 0.006, 4);
  for (const s of [-1, 1]) {
    b.box(0.15, 0.07, 0.04, s * 0.3, 0.5, -1.172, M.head, 0.1);
    arch(b, s, cX(zf, 0.4), zf, r, 0.05, 0.3);
    arch(b, s, hw, zr, r, 0.05, 0.3);
  }
  b.limb([dx, 0.8, -0.62], [dx, 1.06, -0.2], 0.018, 0.018, M.black, 6);
  const swm = new THREE.Matrix4().makeRotationX(-0.554).setPosition(dx, 1.06, -0.2);
  b.add(new THREE.TorusGeometry(0.16, 0.014, 6, 20), M.black, swm);
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10).rotateX(Math.PI / 2), M.chrome, swm);
  for (const a of [0, 2.2, -2.2]) b.add(new THREE.BoxGeometry(0.018, 0.145, 0.008).translate(0, 0.085, 0).rotateZ(a + Math.PI), M.chrome, swm);
  // banco: base, dos cojines y respaldos (del color de acento), reposabrazos
  b.box(1.12, 0.3, 0.52, 0, 0.5, 0.2, M.paint);
  for (const s of [-1, 1]) {
    b.add(loft(sect([[-0.07, 0.24, 0.65, 0.73], [0.0, 0.26, 0.65, 0.76], [0.38, 0.26, 0.65, 0.76], [0.45, 0.24, 0.65, 0.73]]), 10, 0.3, 0.9)[0].translate(s * 0.28, 0, 0), M.accent);
    b.obox(0.5, 0.34, 0.09, s * 0.28, 0.97, 0.46, M.accent, -0.12);
    b.tube([[s * 0.56, 0.65, 0.0], [s * 0.56, 0.86, 0.05], [s * 0.56, 0.86, 0.42]], 0.014, M.black, 5);
  }
  b.limb([-0.5, 0.88, 0.5], [0.5, 0.88, 0.5], 0.016, 0.016, M.black, 5);
  // carrocería trasera con cesta, pilotos y matrícula
  const rear = sect([[0.44, 1, 0.3, 0.68], [0.52, 1, 0.26, 0.72], [1.1, 1, 0.26, 0.7], [1.2, 0.94, 0.32, 0.66]], 1, hw);
  b.add(loft(rear, 18, 0.35, 0.9)[0], M.paint);
  b.box(0.9, 0.012, 0.5, 0, 0.716, 0.86, M.black);
  for (const s of [-1, 1]) b.box(0.12, 0.06, 0.03, s * 0.4, 0.56, 1.2, M.tail);
  b.box(0.2, 0.13, 0.012, 0, 0.48, 1.2, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 0.48, 1.207), M.plate);
  // techo y sus cuatro postes
  b.add(loft(sect([[-0.8, 0.9, 1.8, 1.84], [-0.62, 1, 1.8, 1.88], [0.92, 1, 1.8, 1.88], [1.12, 0.92, 1.8, 1.85]], 1, 0.62), 16, 0.3, 0.9)[0], M.roof);
  for (const s of [-1, 1]) {
    b.limb([s * 0.52, 0.8, -0.7], [s * 0.55, 1.81, -0.62], 0.02, 0.02, M.black, 6);
    b.limb([s * 0.55, 0.7, 1.02], [s * 0.55, 1.81, 0.96], 0.02, 0.02, M.black, 6);
  }
  // dos bolsas de palos sujetas a una barra, con las cabezas de los palos asomando
  b.limb([-0.55, 1.18, 0.98], [0.55, 1.18, 0.98], 0.016, 0.016, M.black, 5);
  for (const [x, mi] of [[-0.22, M.accent], [0.22, M.black]]) {
    const A = [x, 0.72, 0.8], B = [x, 1.5, 0.94];
    b.limb(A, B, 0.1, 0.115, mi, 10);
    b.limb([x, 1.44, 0.929], [x, 1.5, 0.94], 0.122, 0.122, M.roof, 10);
    b.box(0.13, 0.2, 0.04, x, 1.0, 0.76, M.roof, 0.18);                                                // bolsillo
    for (let k = 0; k < 4; k++) {
      const cx = x + (k % 2 ? 0.045 : -0.045), cz = 0.94 + (k > 1 ? 0.04 : -0.04), top = 1.64 + (k % 3) * 0.035;
      b.limb([cx, 1.5, cz], [cx, top, cz + 0.02], 0.006, 0.006, M.chrome, 4);
      b.box(0.035, 0.03, 0.07, cx, top + 0.01, cz + 0.03, M.chrome, -0.5);
    }
  }
  // conductor con gorra y polo del color de la carrocería
  const hip = [0.86, 0.27], sho = [1.33, 0.33], head = [1.53, 0.3];
  const eye = chauffeur(b, dx, hip, sho, head, (s) => [dx + s * 0.16, 1.07, -0.205], -0.12, 'cap');
  const td = new THREE.Vector3(0, sho[0] - hip[0], sho[1] - hip[1]), tl = td.length();
  b.add(new THREE.CylinderGeometry(0.142, 0.132, tl * 0.82, 12).scale(1.5, 1, 1), M.paint,
    new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), td.normalize())).setPosition(dx, lerp(hip[0], sho[0], 0.56), lerp(hip[1], sho[1], 0.56)));
  for (const s of [-1, 1]) {
    b.limb([dx + s * 0.13, 0.83, -0.12], [dx + s * 0.14, 0.45, -0.3], 0.072, 0.055, M.black, 8);
    b.sph(0.075, dx + s * 0.13, 0.83, -0.12, M.black);
    b.box(0.09, 0.08, 0.24, dx + s * 0.14, 0.405, -0.36, M.black);
  }
  return { geo: b.build(), kind: 'car', wheels: [[-wx, r, zf], [wx, r, zf], [-wx, r, zr], [wx, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L: 2.48, W: 1.24, H: 1.9 }, exhaust: [[-0.3, 0.32, 1.26], [0.3, 0.32, 1.26]], flame: 0.6, hover: 0, glow: [],
    pov: { eye, type: 'own', wheel: null, wheelR: 0, pitch: 0.25 } };
}

// Rueda agrícola: carcasa alta, tacos en espiga y llanta de disco del color de acento
function farmWheel(r, ww) {
  const b = new Builder(), h = ww / 2, ri = r * 0.56, rc = r - 0.05, n = 12;
  b.add(lathe([[ri, -h + 0.05], [rc * 0.84, -h], [rc * 0.97, -h * 0.8], [rc, -h * 0.4], [rc, h * 0.4], [rc * 0.97, h * 0.8], [rc * 0.84, h], [ri, h - 0.05]], 18), M.tire);
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
    const a = ((k + (s > 0 ? 0.5 : 0)) / n) * Math.PI * 2;
    b.add(new THREE.BoxGeometry(h * 1.08, 0.07, 0.11).rotateY(s * 0.5).translate(s * h * 0.47, rc + 0.016, 0).rotateX(a), M.tire);
  }
  b.add(lathe([[0.001, -h * 0.2], [ri * 0.36, -h * 0.2], [ri * 0.5, -h * 0.46], [ri * 0.9, -h * 0.4], [ri + 0.006, -h + 0.07], [ri + 0.006, h - 0.07], [ri * 0.9, h * 0.4], [ri * 0.5, h * 0.46], [ri * 0.36, h * 0.2], [0.001, h * 0.2]], 14), M.accent);
  for (const s of [-1, 1]) {
    b.cyl(0.085, 0.085, 0.05, s * (h * 0.2 + 0.025), 0, 0, M.chrome, 'x', 8);
    b.add(new THREE.RingGeometry(ri * 0.2, ri * 0.3, 10).rotateY(s * Math.PI / 2).translate(s * (h * 0.2 + 0.004), 0, 0), M.black);
  }
  return b.build();
}

// ───────── Tractor agrícola: ruedas traseras enormes con tacos, delanteras pequeñas, cabina acristalada, escape vertical y rotativo ─────────
function buildTractor(sh) {
  const b = new Builder(), r = 0.82, ww = 0.5, fs = 0.6, rf = r * fs, zf = -1.3, zr = 1.05, xf = 0.72, xr = 0.86, cx = 0.6;      // fs: escala de las ruedas delanteras · cx: semianchura de la cabina
  // bastidor: bloque motor y transmisión, eje delantero pivotante, contrapesos y trompetas traseras
  b.box(0.5, 0.52, 2.5, 0, 0.84, -0.6, M.black);
  b.cyl(0.06, 0.06, 2 * xf - 0.2, 0, rf, zf, M.black, 'x', 8);
  b.box(0.3, 0.3, 0.3, 0, 0.62, zf, M.black);
  b.box(0.64, 0.28, 0.24, 0, 0.78, -2.0, M.black);
  for (let k = 0; k < 6; k++) b.box(0.012, 0.3, 0.26, -0.25 + k * 0.1, 0.78, -2.0, M.chrome);
  b.cyl(0.14, 0.14, 2 * xr - 0.3, 0, r, zr, M.black, 'x', 10);
  b.box(0.6, 0.6, 0.8, 0, 0.86, zr - 0.1, M.black);
  // capó con calandra, faros, rejillas laterales y franja
  const hood = sect([[-1.88, 0.3, 1.0, 1.38], [-1.8, 0.36, 0.94, 1.5], [-1.2, 0.38, 0.94, 1.58], [-0.3, 0.4, 0.96, 1.62], [-0.22, 0.4, 1.0, 1.62]]);
  b.add(loft(hood, 18, 0.35, 0.85)[0], M.paint);
  const hX = flank(hood, 0.35, 0.85);
  b.face(-1, -0.2, 0.2, 1.04, 1.3, -1.884, M.black);
  for (let k = 0; k < 4; k++) b.box(0.4, 0.015, 0.012, 0, 1.08 + k * 0.06, -1.888, M.chrome);
  for (const s of [-1, 1]) {
    b.side(s, -1.875, -1.74, 1.34, 1.44, hX, M.head, 0.008);
    b.side(s, -1.66, -0.9, 1.04, 1.26, hX, M.black, 0.006);
    b.side(s, -1.6, -0.34, 1.34, 1.42, hX, M.accent, 0.006);
    mudguard(b, s * xf, zf, rf, rf + 0.07, 0.34, -0.9, 0.9, M.paint);
    b.limb([s * 0.3, 1.0, zf], [s * (xf - 0.1), rf + rf + 0.07, zf], 0.02, 0.02, M.black, 5);
  }
  // prefiltro de aire (izquierda) y tubo de escape vertical junto al montante derecho
  b.limb([-0.26, 1.58, -0.95], [-0.26, 1.82, -0.95], 0.03, 0.03, M.black, 8);
  b.cyl(0.07, 0.07, 0.1, -0.26, 1.86, -0.95, M.chrome, 'y', 10);
  b.tube([[0.34, 1.5, -0.45], [0.66, 1.56, -0.36], [0.69, 1.74, -0.33]], 0.04, M.black, 6);
  b.limb([0.69, 1.72, -0.33], [0.69, 2.2, -0.33], 0.07, 0.07, M.black, 10);
  b.limb([0.69, 2.2, -0.33], [0.69, 2.9, -0.33], 0.04, 0.04, M.chrome, 8);
  b.box(0.1, 0.012, 0.1, 0.69, 2.92, -0.3, M.black, 0.5);
  // cabina acristalada: suelo, zócalo, montantes, cristales y techo con visera
  b.box(2 * cx, 0.1, 1.5, 0, 1.12, 0.5, M.black);
  b.box(2 * cx, 0.36, 0.08, 0, 1.3, -0.24, M.paint);
  b.face(1, -cx, cx, 1.1, 1.56, 1.25, M.paint);
  b.face(-1, -cx + 0.04, cx - 0.04, 1.48, 2.58, -0.262, M.glass);
  b.face(1, -cx + 0.04, cx - 0.04, 1.56, 2.58, 1.252, M.glass);
  for (const s of [-1, 1]) {
    b.flat(s, -0.22, 1.22, 1.17, 2.58, cx + 0.002, M.glass);
    for (const [z, y0] of [[-0.25, 1.12], [0.52, 1.12], [1.25, 1.12]]) b.limb([s * cx, y0, z], [s * cx, 2.6, z], 0.035, 0.035, M.black, 6);
    b.limb([s * (cx + 0.01), 1.17, -0.25], [s * (cx + 0.01), 1.17, 1.25], 0.03, 0.03, M.black, 5);
    b.box(0.03, 0.03, 0.12, s * (cx + 0.02), 1.7, 0.36, M.chrome);                                    // tirador
    // retrovisores, focos de trabajo, aletas traseras con piloto y su costado
    b.limb([s * cx, 2.1, -0.25], [s * (cx + 0.36), 2.14, -0.3], 0.014, 0.014, M.black, 5);
    b.box(0.04, 0.32, 0.17, s * (cx + 0.38), 2.1, -0.3, M.black);
    b.add(new THREE.PlaneGeometry(0.13, 0.27).translate(s * (cx + 0.38), 2.1, -0.214), M.chrome);
    b.box(0.16, 0.1, 0.06, s * 0.42, 2.5, -0.5, M.black);
    b.box(0.13, 0.075, 0.01, s * 0.42, 2.5, -0.534, M.head);
    mudguard(b, s * xr, zr, r, r + 0.08, 0.56, -1.25, 0.62, M.paint);
    b.plate(Array.from({ length: 9 }, (_, k) => { const a = -1.25 + (k / 8) * 1.87; return [zr + Math.sin(a) * (r + 0.08), r + Math.cos(a) * (r + 0.08)]; }), 0.03, s * (xr - 0.27), M.paint);
    b.box(0.2, 0.09, 0.04, s * xr, r + Math.cos(0.62) * (r + 0.1), zr + Math.sin(0.62) * (r + 0.1) + 0.01, M.tail, 0.62);
  }
  b.add(loft(sect([[-0.56, 0.9, 2.58, 2.66], [-0.42, 1, 2.57, 2.74], [1.3, 1, 2.57, 2.74], [1.42, 0.92, 2.58, 2.68]], 1, 0.7), 16, 0.3, 0.9)[0], M.roof);
  // rotativo ámbar sobre el techo
  b.cyl(0.07, 0.07, 0.03, -0.4, 2.755, 0.1, M.black, 'y', 10);
  const beacons = [[-0.4, 2.83, 0.1, 0xffa51a, 0, 1.0, [0.11, 0.12, 0.11]]];
  // zaga: enganche de tres puntos, barra de tiro, peldaños y matrícula
  for (const s of [-1, 1]) b.limb([s * 0.3, 0.62, 1.4], [s * 0.38, 0.5, 2.02], 0.03, 0.03, M.black, 6);
  b.limb([0, 1.08, 1.3], [0, 0.92, 1.96], 0.026, 0.026, M.chrome, 6);
  b.box(0.1, 0.04, 0.6, 0, 0.44, 1.72, M.black);
  b.limb([-0.38, 0.5, 2.02], [0.38, 0.5, 2.02], 0.022, 0.022, M.black, 5);
  for (const y of [0.56, 0.84]) b.box(0.2, 0.03, 0.3, -cx - 0.08, y, -0.05, M.chrome);
  b.box(0.03, 0.34, 0.03, -cx - 0.17, 0.72, -0.05, M.black);
  b.box(0.3, 0.3, 0.72, 0.42, 0.78, -0.2, M.paint);                                                    // depósito
  b.box(0.2, 0.13, 0.012, 0, 1.33, 1.256, M.black);
  b.add(new THREE.PlaneGeometry(0.19, 0.12).translate(0, 1.33, 1.263), M.plate);
  return { geo: b.build(), kind: 'car', wheels: [[-xf, rf, zf], [xf, rf, zf], [-xr, r, zr], [xr, r, zr]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'monster', wheelGeo: farmWheel(r, ww), rearScale: 1, frontScale: fs,
    dims: { L: 4.2, W: 2.22, H: 2.96 }, exhaust: [[0.69, 2.92, -0.3]], flame: 1.25, hover: 0, glow: [], beacons,
    pov: { eye: [0, 2.2, 0.5], type: 'wheel', wheel: [0, 1.82, 0.08], wheelR: 0.19, pitch: 0.1 } };
}

// ───────── Autocaravana: furgón con capuchina sobre la cabina, ventanas, puerta lateral, toldo recogido y portabicis trasero ─────────
function buildCamper(sh) {
  const L = sh.L || 6.6, W = sh.W || 2.2, H = sh.H || 3.05, hl = L / 2, hw = W / 2, b = new Builder();
  const r = 0.36, ww = 0.25, z0 = -hl, zB = hl - 0.56, cw = hw * 0.9, e = 0.24, tw = 0.9, yT = 1.92, yB = H - 0.12;      // zB: zaga de la caja (detrás va el portabicis) · yT, yB: techos de cabina y caja
  const zA = z0 + 0.98, zR = zB - 1.45, zW = z0 + 0.72, zT = z0 + 1.46, zC = z0 + 2.25, zO = z0 + 0.98;                  // ejes, base y alto del parabrisas, frente de la caja y de la capuchina
  // cabina
  const cab = sect([[z0, 0.9, 0.5, 0.98], [z0 + 0.06, 0.985, 0.42, 1.08], [zW, 1, 0.4, 1.24], [zT, 1, 0.4, yT], [zT + 0.3, 1, 0.4, yT + 0.03], [zC + 0.05, 1, 0.4, yT + 0.03]], 1, cw);
  b.add(loft(cab, 24, e, tw)[0], M.paint);
  const cX = flank(cab, e, tw), cY = surface(cab, e, tw), wsZ = (y) => zW + (y - 1.24) / (yT - 1.24) * (zT - zW);
  b.patch((u, v) => { const x = lerp(-0.86, 0.86, u) * cw * tw, z = lerp(zW + 0.07, zT - 0.05, v); return [x, cY(z, x) + 0.005, z - 0.008]; }, 10, 4, M.glass, [0, 0.6, -1]);
  for (const s of [-1, 1]) b.limb([s * 0.6, 1.32, wsZ(1.32) - 0.02], [s * 0.2, 1.6, wsZ(1.6) - 0.02], 0.009, 0.009, M.black, 4);
  b.box(1.0, 0.24, 0.03, 0, 0.82, z0 - 0.004, M.black);
  for (let k = 0; k < 3; k++) b.box(0.94, 0.022, 0.03, 0, 0.75 + k * 0.07, z0 - 0.014, M.chrome);
  b.box(W * 0.9, 0.22, 0.16, 0, 0.5, z0 + 0.04, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.5, z0 - 0.042), M.plate);
  for (const s of [-1, 1]) {
    b.box(0.3, 0.16, 0.05, s * 0.66, 0.86, z0, M.head);
    b.patch((u, v) => { const y = lerp(1.3, 1.82, v), z = lerp(wsZ(y) + 0.13, zC - 0.2, u); return [s * (cX(z, y) + 0.008), y, z]; }, 5, 4, M.glass, [s, 0, 0]);
    panel(b, s, cX, z0 + 1.372, z0 + 1.388, 0.84, 1.8, M.black, 0.011, 5);
    panel(b, s, cX, zC - 0.108, zC - 0.092, 0.46, 1.86, M.black, 0.011, 6);
    panel(b, s, cX, zC - 0.32, zC - 0.18, 1.2, 1.24, M.chrome, 0.02);
    panel(b, s, cX, zA + r + 0.1, zC - 0.01, 0.98, 1.12, M.accent, 0.006);
    b.box(0.1, 0.05, 0.6, s * (cw - 0.03), 0.42, z0 + 1.85, M.black);
    arch(b, s, cX(zA, 0.6), zA, r, 0.07, 0.36);
    b.limb([s * (cw - 0.02), 1.42, zW + 0.44], [s * (cw + 0.2), 1.46, zW + 0.38], 0.014, 0.014, M.black, 5);
    b.box(0.16, 0.28, 0.07, s * (cw + 0.24), 1.5, zW + 0.38, M.black);
    b.add(new THREE.PlaneGeometry(0.13, 0.24).translate(s * (cw + 0.24), 1.5, zW + 0.417), M.chrome);
  }
  // caja vivienda y capuchina (con su ventana delantera)
  const box = sect([[zC, 0.96, 0.66, yB - 0.05], [zC + 0.06, 1, 0.58, yB], [zB - 0.06, 1, 0.58, yB], [zB, 0.985, 0.64, yB - 0.04]], 1, hw), be = 0.13, bt = 0.975;
  b.add(loft(box, 24, be, bt)[0], M.paint);
  const bX = flank(box, be, bt), zt = zB + 0.005;
  const over = sect([[zO, 0.84, 2.24, yB - 0.4], [zO + 0.1, 0.95, 2.06, yB - 0.14], [zO + 0.4, 1, 1.95, yB - 0.01], [zC + 0.1, 1, 1.95, yB]], 1, hw);
  b.add(loft(over, 24, 0.2, bt)[0], M.paint);
  b.face(-1, -0.6, 0.6, 2.3, 2.47, zO - 0.004, M.black);
  b.face(-1, -0.57, 0.57, 2.325, 2.445, zO - 0.008, M.glass);
  const win = (s, za, zb, y0, y1) => { panel(b, s, bX, za - 0.04, zb + 0.04, y0 - 0.04, y1 + 0.04, M.black, 0.006); panel(b, s, bX, za, zb, y0, y1, M.glass, 0.009); };
  for (const s of [-1, 1]) {
    // zócalo, franja que sube hacia la zaga y filete
    panel(b, s, bX, zC + 0.07, zB - 0.07, 0.6, 0.84, M.roof, 0.005, 2);
    b.patch((u, v) => { const z = lerp(zC + 0.08, zB - 0.08, u), y = lerp(0.98, 1.42, u * u) + v * lerp(0.14, 0.07, u); return [s * (bX(z, y) + 0.007), y, z]; }, 12, 1, M.accent, [s, 0, 0]);
    b.patch((u, v) => { const z = lerp(zC + 0.6, zB - 0.08, u), y = lerp(0.9, 1.3, u * u) + v * 0.03; return [s * (bX(z, y) + 0.007), y, z]; }, 10, 1, M.accent, [s, 0, 0]);
    panel(b, s, bX, zO + 0.5, zC - 0.1, 2.3, 2.5, M.black, 0.006);                                    // ventanilla de la capuchina
    arch(b, s, hw, zR, r, 0.07, 0.36);
    b.box(0.06, 0.05, 0.03, s * (hw - 0.13), yB - 0.12, zB + 0.004, M.tail);
    b.box(0.09, 0.46, 0.03, s * (hw - 0.1), 1.1, zB + 0.006, M.tail);
    b.box(0.09, 0.1, 0.03, s * (hw - 0.1), 0.78, zB + 0.006, M.head);
  }
  win(-1, zC + 0.55, zC + 1.6, 1.52, 2.08); win(-1, zC + 2.3, zC + 3.2, 1.52, 2.08);
  win(1, zC + 1.55, zC + 2.6, 1.52, 2.08); win(1, zC + 3.05, zC + 3.5, 1.7, 2.08);
  // puerta de la vivienda (derecha) con ventanilla, tirador y peldaño
  const d0 = zC + 0.5, d1 = zC + 1.12;
  for (const z of [d0, d1]) panel(b, 1, bX, z - 0.008, z + 0.008, 0.62, 2.3, M.black, 0.012, 4);
  panel(b, 1, bX, d0, d1, 2.292, 2.308, M.black, 0.012);
  panel(b, 1, bX, d0 + 0.12, d1 - 0.12, 1.6, 2.1, M.glass, 0.009);
  panel(b, 1, bX, d1 - 0.1, d1 - 0.04, 1.2, 1.32, M.chrome, 0.016);
  b.box(0.16, 0.04, 0.6, hw - 0.02, 0.5, (d0 + d1) / 2, M.black);
  // toldo recogido en su estuche, en lo alto del costado derecho
  const zAw = (zC + zB) / 2 + 0.1, lAw = zB - zC - 0.7, xAw = hw + 0.045, yAw = yB - 0.17;
  b.cyl(0.065, 0.065, lAw, xAw, yAw, zAw, M.chrome, 'z', 10);
  for (const s of [-1, 1]) b.cyl(0.072, 0.072, 0.06, xAw, yAw, zAw + s * (lAw / 2 + 0.01), M.black, 'z', 10);
  b.box(0.012, 0.012, lAw - 0.1, xAw + 0.066, yAw, zAw, M.accent);
  // zaga: luneta, paragolpes y matrícula
  b.face(1, -0.5, 0.5, 2.0, 2.36, zt, M.black);
  b.face(1, -0.47, 0.47, 2.03, 2.33, zt + 0.004, M.glass);
  b.box(W * 0.9, 0.16, 0.12, 0, 0.56, zB + 0.03, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.74, zB + 0.012), M.plate);
  // portabicis: dos largueros, dos canales, mástil y dos bicicletas atravesadas (una en cada sentido)
  for (const s of [-1, 1]) b.box(0.04, 0.04, 0.44, s * 0.4, 0.92, zB + 0.22, M.black);
  b.tube([[-0.4, 0.94, zB + 0.03], [-0.4, 1.86, zB + 0.05], [0.4, 1.86, zB + 0.05], [0.4, 0.94, zB + 0.03]], 0.016, M.chrome, 5);
  const bike = (z, f, mi) => {
    const wr = 0.29, y = 0.965 + wr, P = (x, dy) => [x * f, y + dy, z];
    b.box(1.72, 0.025, 0.06, 0, 0.95, z, M.chrome);
    for (const x of [-0.5, 0.5]) b.add(new THREE.TorusGeometry(wr, 0.016, 4, 14).translate(x * f, y, z), M.tire);
    for (const [p, q] of [[P(-0.06, -0.03), P(-0.2, 0.46)], [P(-0.17, 0.38), P(0.36, 0.44)], [P(-0.06, -0.03), P(0.39, 0.32)], [P(-0.06, -0.03), P(-0.5, 0)], [P(-0.17, 0.38), P(-0.5, 0)], [P(0.35, 0.5), P(0.5, 0)]]) b.limb(p, q, 0.014, 0.014, mi, 4);
    b.box(0.2, 0.03, 0.07, -0.2 * f, y + 0.47, z, M.black);
    b.box(0.03, 0.03, 0.34, 0.35 * f, y + 0.51, z, M.black);
    b.limb([-0.4 * f, y + 0.3, zB + 0.05], [-0.19 * f, y + 0.36, z], 0.01, 0.01, M.black, 4);         // brazo de sujeción
  };
  bike(zB + 0.2, 1, M.accent); bike(zB + 0.38, -1, M.roof);
  // techo: claraboya, climatizador y antena parabólica plegada
  b.box(0.66, 0.05, 0.66, 0, yB + 0.02, zC + 0.9, M.black); b.box(0.56, 0.03, 0.56, 0, yB + 0.05, zC + 0.9, M.glass);
  b.add(loft(sect([[zC + 1.9, 0.3, yB - 0.02, yB + 0.07], [zC + 2.0, 0.34, yB - 0.02, yB + 0.12], [zC + 2.7, 0.34, yB - 0.02, yB + 0.12], [zC + 2.8, 0.3, yB - 0.02, yB + 0.06]], 1, hw), 12, 0.3, 0.86)[0], M.roof);
  b.cyl(0.26, 0.2, 0.05, 0, yB + 0.03, zC + 3.5, M.roof, 'y', 14);
  // bajos, ejes y escape
  b.box(W * 0.78, 0.2, zB - z0 - 0.9, 0, 0.5, (z0 + zB) / 2 + 0.15, M.black);
  for (const z of [zA, zR]) b.cyl(0.05, 0.05, W - 0.3, 0, r, z, M.black, 'x', 8);
  b.cyl(0.04, 0.04, 0.3, -0.62, 0.36, zB - 0.05, M.chrome, 'z', 10);
  b.disc(0.032, -0.62, 0.36, zB + 0.101, M.black, 'z+', 10);
  const xF = cw - ww / 2 + 0.01, xR = hw - ww / 2 - 0.015;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zA], [xF, r, zA], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'car', rearScale: 1,
    dims: { L, W, H }, exhaust: [[-0.62, 0.36, zB + 0.14]], flame: 1.1, hover: 0, glow: [],
    pov: { eye: [-0.5, 1.68, zT + 0.46], type: 'wheel', wheel: [-0.5, 1.38, zT + 0.1], wheelR: 0.2, pitch: 0.05 } };
}

// ───────── Autobús escolar: morro largo, carrocería con raíles, puerta de emergencia trasera y luces de aviso ámbar y rojas ─────────
function buildSchoolBus(sh) {
  const L = sh.L || 9.4, W = sh.W || 2.45, H = sh.H || 3.1, hl = L / 2, hw = W / 2, b = new Builder(), beacons = [], AMBER = 0xffa51a;
  const r = 0.5, ww = 0.3, rs = 1.75, e = 0.26, tw = 0.95, yR = H - 0.07, z0 = -hl + 0.08, zC = -hl + 2.05, zF = -hl + 1.05, zR = hl - 2.6, zE = hl - 0.02;      // zC: frente de la carrocería · zE: zaga
  // carrocería, con el techo en su propio color
  const body = sect([[zC, 0.97, 0.75, yR - 0.13], [zC + 0.08, 1, 0.58, yR - 0.02], [zC + 0.35, 1, 0.58, yR], [hl - 0.4, 1, 0.58, yR], [hl - 0.1, 0.995, 0.6, yR - 0.04], [zE, 0.96, 0.72, yR - 0.2]], 1, hw);
  const NB = 28, bg = loft(body, NB, e, tw, (k, j) => (k >= 0 && k < body.length && Math.abs(((j + 0.5) / NB) * Math.PI * 2 - Math.PI) < 0.95 ? 1 : 0));
  b.add(bg[0], M.paint); if (bg[1]) b.add(bg[1], M.roof);
  const bX = flank(body, e, tw), yW0 = 1.84, yW1 = 2.5, zD0 = zC + 0.14, zD1 = zC + 0.92, zW0 = zC + 1.06, zW1 = hl - 0.5;
  for (const s of [-1, 1]) {
    // ventanas (una hoja por fila de asientos), raíles y paso de rueda
    panel(b, s, bX, zW0, zW1, yW0, yW1, M.glass, 0.006, 4);
    for (let z = zW0; z < zW1 + 0.01; z += (zW1 - zW0) / 8) panel(b, s, bX, z - 0.035, z + 0.035, yW0 - 0.03, yW1 + 0.03, M.paint, 0.01, 4);
    panel(b, s, bX, zW0, zW1, yW0 + 0.36, yW0 + 0.375, M.black, 0.01);
    for (const [y, t] of [[1.14, 0.06], [1.44, 0.06], [1.74, 0.05]]) panel(b, s, bX, s > 0 ? zD1 + 0.04 : zC + 0.1, hl - 0.1, y, y + t, M.accent, 0.012);
    arch(b, s, hw, zR, r, 0.1, 0.5);
    // retrovisores: de puerta y de cruce sobre las aletas
    b.limb([s * (hw - 0.03), 2.2, zC + 0.06], [s * (hw + 0.24), 2.24, zC - 0.2], 0.016, 0.016, M.black, 5);
    b.box(0.18, 0.46, 0.07, s * (hw + 0.26), 2.1, zC - 0.2, M.black);
    b.add(new THREE.PlaneGeometry(0.15, 0.42).translate(s * (hw + 0.26), 2.1, zC - 0.163), M.chrome);
    b.tube([[s * (hw - 0.12), 1.16, z0 + 0.5], [s * (hw + 0.04), 1.7, z0 + 0.2], [s * (hw + 0.02), 1.86, z0 + 0.12]], 0.014, M.black, 5);
    b.sph(0.1, s * (hw + 0.02), 1.9, z0 + 0.1, M.black, 1, 1, 0.5);
    b.disc(0.085, s * (hw + 0.02), 1.9, z0 + 0.152, M.chrome, 'z+', 12);
    // luces de aviso: ámbar por dentro y rojas por fuera, alternas, delante y detrás
    for (const [z, d] of [[zC - 0.03, -1], [zE + 0.03, 1]]) {
      beacons.push([s * 0.99, yR - 0.33, z, RED, s * d < 0 ? 0 : 1, 0.9, [0.2, 0.17, 0.05]], [s * 0.74, yR - 0.33, z, AMBER, s * d < 0 ? 1 : 0, 0.8, [0.2, 0.17, 0.05]]);
      b.face(d, s * 0.6, s * 1.12, yR - 0.44, yR - 0.22, z - d * 0.024, M.black);
    }
  }
  // puerta de acceso (derecha) de dos hojas acristaladas y ventanilla del conductor (izquierda)
  panel(b, 1, bX, zD0, zD1, 0.66, yW1 + 0.04, M.black, 0.006, 6);
  for (const [za, zb] of [[zD0 + 0.05, (zD0 + zD1) / 2 - 0.025], [(zD0 + zD1) / 2 + 0.025, zD1 - 0.05]]) { panel(b, 1, bX, za, zb, 0.76, 1.5, M.glass, 0.01, 3); panel(b, 1, bX, za, zb, 1.6, yW1, M.glass, 0.01, 3); }
  panel(b, -1, bX, zC + 0.1, zD1 + 0.04, yW0 - 0.3, yW1 + 0.04, M.black, 0.006, 4);
  panel(b, -1, bX, zC + 0.15, zD1, yW0 - 0.26, yW1, M.glass, 0.01, 4);
  // señal de parada plegada contra el costado izquierdo (octógono rojo, sin texto)
  b.add(new THREE.CircleGeometry(0.23, 8, Math.PI / 8).rotateY(-Math.PI / 2).translate(-(bX(zC + 1.5, 1.44) + 0.03), 1.44, zC + 1.5), M.roof);
  b.add(new THREE.CircleGeometry(0.2, 8, Math.PI / 8).rotateY(-Math.PI / 2).translate(-(bX(zC + 1.5, 1.44) + 0.036), 1.44, zC + 1.5), M.tail);
  // frontal de la carrocería: parabrisas partido y limpiaparabrisas
  const zf = zC - 0.004;
  b.face(-1, -1.1, 1.1, 1.74, 2.58, zf, M.black);
  for (const s of [-1, 1]) {
    b.face(-1, s * 0.025, s * 1.06, 1.78, 2.54, zf - 0.004, M.glass);
    b.limb([s * 0.6, 1.8, zf - 0.012], [s * 0.2, 2.2, zf - 0.014], 0.009, 0.009, M.black, 4);
  }
  // morro: capó, aletas a todo el ancho, calandra, faros y paragolpes
  const hood = sect([[z0, 0.6, 0.8, 1.36], [z0 + 0.1, 0.68, 0.72, 1.5], [z0 + 0.6, 0.72, 0.7, 1.58], [zC + 0.02, 0.8, 0.7, 1.7]], 1, hw);
  b.add(loft(hood, 20, 0.3, 0.8)[0], M.paint);
  const wing = sect([[z0 + 0.02, 0.9, 0.62, 1.04], [z0 + 0.16, 1, 0.56, 1.2], [zC + 0.02, 1, 0.56, 1.24]], 1, hw - 0.01);
  b.add(loft(wing, 20, 0.3, 0.92)[0], M.paint);
  const hX = flank(hood, 0.3, 0.8);
  b.face(-1, -0.52, 0.52, 0.88, 1.32, z0 - 0.004, M.black);
  for (let k = 0; k < 5; k++) b.box(0.98, 0.022, 0.02, 0, 0.94 + k * 0.08, z0 - 0.012, M.chrome);
  for (const s of [-1, 1]) {
    b.box(0.26, 0.17, 0.05, s * 0.86, 0.88, z0 + 0.012, M.head);
    b.box(0.1, 0.07, 0.04, s * 0.86, 1.04, z0 + 0.03, M.head);
    b.side(s, z0 + 0.5, zC - 0.3, 1.3, 1.42, hX, M.black, 0.006);                                     // rejilla lateral del capó
    arch(b, s, hw - 0.01, zF, r, 0.08, 0.4);
  }
  b.box(W * 0.98, 0.24, 0.16, 0, 0.62, -hl + 0.08, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).rotateY(Math.PI).translate(0, 0.62, -hl - 0.004), M.plate);
  // zaga: puerta de emergencia con dos ventanas, lunetas laterales, pilotos, paragolpes y matrícula
  const zt = zE + 0.004;
  for (const x of [-0.46, 0.46]) b.box(0.02, 1.76, 0.012, x, 1.7, zt, M.black);
  b.box(0.94, 0.02, 0.012, 0, 2.58, zt, M.black); b.box(0.94, 0.02, 0.012, 0, 0.82, zt, M.black);
  b.face(1, -0.36, 0.36, yW0 - 0.04, yW1, zt, M.glass);
  b.face(1, -0.36, 0.36, 1.06, 1.5, zt, M.glass);
  b.box(0.05, 0.22, 0.03, 0.36, 1.62, zE + 0.02, M.chrome);
  for (const s of [-1, 1]) {
    b.face(1, s * 0.56, s * 1.06, yW0, yW1, zt, M.glass);
    b.box(0.2, 0.2, 0.03, s * 0.84, 1.42, zE + 0.006, M.tail);
    b.box(0.2, 0.12, 0.03, s * 0.84, 1.2, zE + 0.006, M.head);
    b.box(0.12, 0.12, 0.03, s * 0.84, 0.98, zE + 0.006, M.tail);
    for (const y of [1.14, 1.74]) b.face(1, s * 0.5, s * 1.14, y, y + 0.05, zt, M.accent);
  }
  for (const x of [-0.16, 0, 0.16]) b.box(0.07, 0.035, 0.03, x, yR - 0.16, zE - 0.03, M.tail);
  b.box(W * 0.98, 0.22, 0.14, 0, 0.62, hl - 0.07, M.black);
  b.add(new THREE.PlaneGeometry(0.5, 0.115).translate(0, 0.62, hl + 0.004), M.plate);
  // techo: dos trampillas
  for (const z of [-0.9, 2.3]) { b.box(0.74, 0.03, 0.74, 0, yR + 0.012, z, M.black); b.box(0.64, 0.04, 0.64, 0, yR + 0.04, z, M.roof); }
  // bajos, ejes, escape y puesto de conducción (solo se ve desde dentro)
  b.box(W * 0.7, 0.3, L - 1.3, 0, 0.62, 0.1, M.black);
  for (const z of [zF, zR]) b.cyl(0.06, 0.06, W - 0.4, 0, r, z, M.black, 'x', 8);
  b.cyl(0.05, 0.05, 0.24, -0.84, 0.45, hl - 0.06, M.chrome, 'z', 10);
  b.disc(0.04, -0.84, 0.45, hl + 0.061, M.black, 'z+', 10);
  b.box(W * 0.86, 0.45, 0.4, 0, 1.5, zC + 0.25, M.black);
  const xF = hw + 0.02 - ww / 2, xR = hw + 0.035 - ww * rs / 2;
  return { geo: b.build(), kind: 'car', wheels: [[-xF, r, zF], [xF, r, zF], [-xR, r, zR], [xR, r, zR]], frontWheels: 2, wheelR: r, wheelW: ww, wheelStyle: 'truck', rearScale: rs,
    dims: { L, W, H }, exhaust: [[-0.84, 0.45, hl + 0.1]], flame: 1.4, hover: 0, glow: [], beacons,
    pov: { eye: [-0.62, 2.2, zC + 0.95], type: 'wheel', wheel: [-0.62, 1.8, zC + 0.5], wheelR: 0.25, pitch: 0.05 } };
}

const LIGEROS = { autocaravana: buildCamper, escolar: buildSchoolBus, tractor: buildTractor, golf: buildGolfCart, quad: buildQuad, cafe: buildCafe, motopoli: buildPoliceBike, bici: buildBicycle, monociclo: buildUnicycle };
// ═════════ Fin de los vehículos ligeros y de ocio ═════════

// ───────── Camión del tráfico (versión ligera) ─────────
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
  return { geo: b.build(), kind: 'truck', wheels, frontWheels: 2, wheelR: r, wheelW: ww, rearScale: 1, dims: { L, W, H }, exhaust: [], flame: 1, hover: 0, glow: [],
    pov: { eye: [-0.6, 2.4, -hl + 0.9], type: 'wheel', wheel: [-0.6, 2.05, -hl + 0.5], wheelR: 0.24, pitch: 0 } };
}

// Rótulo luminoso de destino del autobús (texto ámbar sobre negro, con trama de puntos)
function signTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#050505'; g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#ffb21a'; g.textBaseline = 'middle';
  g.font = '900 54px system-ui, Arial, sans-serif'; g.fillText('27', 16, 35);
  g.font = '800 42px system-ui, Arial, sans-serif'; g.fillText('CENTRO · PLAYA', 120, 35, 376);
  g.fillStyle = 'rgba(0,0,0,0.42)';
  for (let x = 0; x < 512; x += 4) g.fillRect(x, 0, 1, 64);
  for (let y = 0; y < 64; y += 4) g.fillRect(0, y, 512, 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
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
  const signMap = signTexture();
  const sign = new THREE.MeshStandardMaterial({ map: signMap, emissive: 0xffffff, emissiveMap: signMap, emissiveIntensity: 1.1, roughness: 0.5 });
  const shadow = new THREE.MeshBasicMaterial({ map: TX.shadowTexture(), transparent: true, depthWrite: false, opacity: 0.8,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false, fog: false });
  return { glass, black, tire, rim, rimPlayer, tail, tailPlayer, head, plate, chrome, cargo, doors, sign, shadow };
}

export function materialSet(S, paint, opts = {}) {
  const a = [];
  a[M.paint] = paint; a[M.glass] = S.glass; a[M.black] = S.black; a[M.tire] = S.tire; a[M.rim] = opts.player ? S.rimPlayer : S.rim;
  a[M.accent] = opts.accent || paint; a[M.roof] = opts.roof || paint;
  a[M.tail] = opts.player ? S.tailPlayer : S.tail; a[M.head] = S.head; a[M.plate] = S.plate;
  a[M.chrome] = opts.truck ? S.cargo : S.chrome; a[M.doors] = S.doors; a[M.sign] = S.sign;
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
