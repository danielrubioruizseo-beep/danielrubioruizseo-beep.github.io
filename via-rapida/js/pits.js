// Boxes de los circuitos: dónde va la calle de boxes, por dónde la recorre un coche, el decorado fijo (calle,
// muro, puestos pintados, equipos esperando) y el equipo de mecánicos que atiende la parada a la vista.
import * as THREE from '../vendor/three.min.js';
import { SEG, ROAD_HALF, RAIL_OFF, START_SEG, RACE } from './config.js';
import { clamp, lerp, smooth } from './util.js';
import { Builder } from './monkit.js';
import { monument } from './monuments.js';

// Medidas de la calle de boxes. Las distancias a lo largo (m) se cuentan desde el puesto del jugador, el último
// antes de la salida; los rivales tienen los suyos detrás, uno cada `gap` metros. Las laterales, desde el eje de la pista.
export const PIT = {
  in0: -88, in1: -56,        // hueco de entrada en el muro: del arcén a la calle; en in1 está la línea del limitador
  out0: 24, out1: 56,        // hueco de salida: de la calle a la pista
  gap: 8,                    // separación entre puestos
  lane: 10.0, bay: 15.0,     // eje del carril rápido y de los puestos
  laneOut: 12.3,             // raya que separa el carril rápido de los puestos
  wall: ROAD_HALF + RAIL_OFF,
  swingIn: 16, swingOut: 14, // metros en los que el coche pasa del carril a su puesto, y del puesto al carril
  guide: 260,                // con la entrada guiada, el coche se lleva solo desde aquí
  lift: 0.11,                // lo que sube el coche sobre los gatos
};

// Zona de boxes de un circuito cerrado: lado, posición del puesto del jugador respecto a la línea de meta (B, en
// metros; puede quedar antes o después) y distancia del eje a los portones de los garajes. Los puestos quedan
// delante del edificio de boxes; la zona nunca pisa la línea de meta (ni su pórtico).
export function pitZone(tk) {
  const P = tk.plan; if (!P || !P.loop) return null;
  const m = P.mons.find((q) => /box/.test(q.id) && q.side), M = m && monument(m.id), L = P.n * SEG;
  let bc = m ? m.i * SEG : 60; if (bc > L / 2) bc -= L;
  let B = Math.round((bc + 36) / SEG) * SEG;
  if (B + PIT.in0 < 8 && B + PIT.out1 > -8) B = bc < -20 ? -64 : 96;
  return { side: m ? m.side : 1, B, door: ROAD_HALF + (M ? M.gap + (M.door || 2.3) : 11.3), n: P.n };
}
// Distancia (m) del tramo i al puesto del jugador de la línea de meta más cercana
export const pitU = (Z, i) => { const n = Z.n; let d = (((i - START_SEG) % n) + n) % n; if (d > n / 2) d -= n; return d * SEG - Z.B; };
// Desplazamiento lateral (sin signo) de un coche que recorre la calle de boxes: u = metros desde el puesto del
// jugador, ub = dónde está su propio puesto, W = su ancho
export function pitLat(u, ub, W) {
  const edge = ROAD_HALF - W / 2 - 0.25;
  if (u < PIT.in1) return lerp(edge, PIT.lane, smooth(PIT.in0, PIT.in1, u));
  if (u > PIT.out0) return lerp(PIT.lane, edge, smooth(PIT.out0, PIT.out1, u));
  const d = u - ub;
  return lerp(PIT.lane, PIT.bay, d < 0 ? smooth(-PIT.swingIn, -0.5, d) : 1 - smooth(0.5, PIT.swingOut, d));
}
// Velocidad a la que se llega a la línea del limitador (in1) y al puesto: frenada progresiva hasta vmax y, al final, hasta parar
export const pitApproach = (u, ub, vmax) => Math.min(Math.sqrt(vmax * vmax + 24 * Math.max(0, PIT.in1 - u)), Math.sqrt(Math.max(0, 10 * (ub - u - 0.5))));

// ───────── Decorado fijo ─────────
const TEAM = [0xc8281e, 0x1f5fa8, 0xe8a81c, 0x2a8a4a, 0x7a3a9a, 0xd86a1c, 0x2a9a9a];
// Mecánico de pie (figura fija): x, z = dónde; f = hacia dónde mira en X (±1); c = color del mono
function crewman(b, x, y, z, f, c) {
  b.box(0x22252b, x, y, z - 0.11, 0.17, 0.86, 0.15).box(0x22252b, x, y, z + 0.11, 0.17, 0.86, 0.15);
  b.box(c, x, y + 0.86, z, 0.25, 0.58, 0.46).box(c, x + f * 0.05, y + 0.8, z - 0.29, 0.12, 0.6, 0.11).box(c, x + f * 0.05, y + 0.8, z + 0.29, 0.12, 0.6, 0.11);
  b.box(0xe9e9e4, x, y + 1.47, z, 0.27, 0.27, 0.25).box(0x15171a, x + f * 0.13, y + 1.55, z, 0.04, 0.09, 0.2);
}
// Calle de boxes de la pista tk (zona Z), en el sistema del tramo ancla: origen en el puesto del jugador sobre el
// borde de la calzada, X hacia la derecha de la pista, Z a lo largo. Devuelve la geometría (colores por vértice).
export function pitSetGeometry(tk, Z) {
  const s0 = (START_SEG + tk.lapSegs) * SEG + Z.B, o = {}, sd = Z.side;
  tk.sample(s0, o);
  const ax = o.x, ay = o.y - o.bank * sd * ROAD_HALF, az = o.z, ch = Math.cos(o.h), sh = Math.sin(o.h);
  // punto a u metros del puesto y a x metros del eje (hacia boxes), a la altura del borde de la calzada (+y)
  const pt = (u, x, y = 0) => { tk.sample(s0 + u, o); const dx = o.x + Math.cos(o.h) * sd * x - ax, dz = o.z + Math.sin(o.h) * sd * x - az; return [dx * ch + dz * sh, o.y - o.bank * sd * ROAD_HALF - ay + y, -dx * sh + dz * ch]; };
  const b = new Builder(), fz = Math.sign(pt(2, 0)[2] - pt(0, 0)[2]) || 1;      // sentido de la marcha en el eje Z local
  // cinta horizontal entre dos desplazamientos (que pueden variar a lo largo), de u0 a u1
  const strip = (col, u0, u1, xa, xb, y, g = 0, step = 2) => {
    const fa = typeof xa === 'function' ? xa : () => xa, fb = typeof xb === 'function' ? xb : () => xb, n = Math.max(1, Math.ceil((u1 - u0) / step));
    for (let k = 0; k < n; k++) {
      const a = u0 + (u1 - u0) * k / n, c = u0 + (u1 - u0) * (k + 1) / n;
      if (Math.abs(fb(a) - fa(a)) < 0.02 && Math.abs(fb(c) - fa(c)) < 0.02) continue;
      const p = pt(a, fa(a), y), q = pt(a, fb(a), y), r = pt(c, fb(c), y), t = pt(c, fa(c), y);
      b._quad(p, q, r, t, col, g, null, [p[0], p[1] - 5, p[2]]);
    }
  };
  // pared vertical a lo largo (del suelo a la altura h), vista desde el lado `out` (±1 en x)
  const wallFace = (col, u0, u1, x, y0, y1, out, g = 0) => {
    const n = Math.max(1, Math.ceil((u1 - u0) / 4));
    for (let k = 0; k < n; k++) {
      const a = u0 + (u1 - u0) * k / n, c = u0 + (u1 - u0) * (k + 1) / n;
      const p = pt(a, x, y0), q = pt(c, x, y0), r = pt(c, x, y1), t = pt(a, x, y1), m = pt((a + c) / 2, x - out, (y0 + y1) / 2);
      b._quad(p, q, r, t, col, g, null, m);
    }
  };
  const I0 = PIT.in0, I1 = PIT.in1, O0 = PIT.out0, O1 = PIT.out1, first = -PIT.gap * RACE.rivals, door = Z.door - 0.05;
  // borde exterior del firme: se abre en la entrada, se ensancha hasta los portones delante de los puestos y se cierra en la salida
  const outer = (u) => u < I1 ? lerp(ROAD_HALF, PIT.laneOut, clamp((u - I0) / (I1 - I0), 0, 1))
    : u > O0 ? lerp(PIT.laneOut, ROAD_HALF, clamp((u - O0) / (O1 - O0), 0, 1))
      : lerp(PIT.laneOut, door, Math.min(smooth(first - 16, first - 9, u), 1 - smooth(8, 16, u)));
  strip(0x74787f, I0, O1, ROAD_HALF, (u) => Math.min(outer(u), PIT.laneOut), 0.02);                   // carril rápido
  strip(0xa9a9a3, first - 16, 16, PIT.laneOut, (u) => Math.max(outer(u), PIT.laneOut), 0.02);         // puestos (hormigón claro)
  // rayas: borde junto al muro, separación de los puestos y líneas del limitador
  strip(0xf2f2ee, I1, O0, PIT.wall + 0.42, PIT.wall + 0.56, 0.05);
  strip(0xf2f2ee, I1, O0, PIT.laneOut - 0.08, PIT.laneOut + 0.08, 0.05);
  for (const u of [I1, O0]) strip(0xf2f2ee, u - 0.25, u + 0.25, PIT.wall + 0.4, PIT.laneOut, 0.05);
  strip(0xf2f2ee, I0, I1, (u) => lerp(ROAD_HALF + 0.1, PIT.laneOut - 0.08, (u - I0) / (I1 - I0)), (u) => lerp(ROAD_HALF + 0.26, PIT.laneOut + 0.08, (u - I0) / (I1 - I0)), 0.05);
  strip(0xf2f2ee, O0, O1, (u) => lerp(PIT.laneOut - 0.08, ROAD_HALF + 0.1, (u - O0) / (O1 - O0)), (u) => lerp(PIT.laneOut + 0.08, ROAD_HALF + 0.26, (u - O0) / (O1 - O0)), 0.05);
  // muro de boxes entre los dos huecos, con su valla de protección y un puesto de cronometraje frente al box del jugador
  const wx = PIT.wall, wt = 0.16, wh = 0.95;
  wallFace(0xd9d8d2, I1, O0, wx - wt, 0, wh, -1); wallFace(0xd9d8d2, I1, O0, wx + wt, 0, wh, 1); strip(0xeceae4, I1, O0, wx - wt, wx + wt, wh, 0, 4);
  wallFace(0xc8281e, I1, O0, wx - wt - 0.005, wh - 0.3, wh - 0.12, -1); wallFace(0xc8281e, I1, O0, wx + wt + 0.005, wh - 0.3, wh - 0.12, 1);
  for (const [u, f] of [[I1, -1], [O0, 1]]) {      // testeros del muro, a franjas
    const p = pt(u, wx - wt), q = pt(u, wx + wt), r = pt(u, wx + wt, wh), t = pt(u, wx - wt, wh), m = pt(u - f, wx, 0.4);
    b._quad(p, q, r, t, 0xffc21a, 0, null, m);
  }
  for (let u = I1 + 4; u <= O0 - 4; u += 8) { const p = pt(u, wx, wh), q = pt(u, wx, wh + 1.6); b.beam(0x8d9399, p[0], p[1], p[2], q[0], q[1], q[2], 0.08); }
  for (const y of [wh + 0.8, wh + 1.6]) for (let u = I1 + 4; u < O0 - 4; u += 8) { const p = pt(u, wx, y), q = pt(u + 8, wx, y); b.beam(0x8d9399, p[0], p[1], p[2], q[0], q[1], q[2], 0.045); }
  {
    const c = pt(2, wx + 0.62), y = c[1];      // puesto de cronometraje: techo sobre cuatro pies y dos ingenieros ante sus pantallas
    for (const dz of [-1.5, 1.5]) for (const dx of [-0.34, 0.34]) b.box(0x3a3f47, c[0] + dx, y, c[2] + dz, 0.07, 2.25, 0.07);
    b.box(0xe9e9e4, c[0], y + 2.25, c[2], 1.0, 0.1, 3.5).box(0x22252b, c[0] - sd * 0.3, y + 0.95, c[2], 0.2, 0.5, 3).box(0x6fd0ff, c[0] - sd * 0.19, y + 1.12, c[2], 0.02, 0.26, 2.6, 1);
    for (const dz of [-0.7, 0.7]) crewman(b, c[0] + sd * 0.14, y, c[2] + dz, -sd, TEAM[0]);
  }
  // señales de límite de velocidad en la entrada (disco blanco con orla roja, hacia los coches que llegan)
  for (const x of [wx + 0.05, PIT.laneOut + 1.6]) {
    const p = pt(I1 - (x > wx + 1 ? 0 : 1.2), x), dir = fz > 0 ? 2 : 0;
    b.box(0x8d9399, p[0], p[1], p[2], 0.09, 2.3, 0.09).disc(0xc8281e, p[0], p[1] + 2.65, p[2] - fz * 0.06, 0.48, dir, 1).disc(0xf2f2ee, p[0], p[1] + 2.65, p[2] - fz * 0.08, 0.34, dir, 1);
  }
  // puestos: recuadro pintado, número de garaje en el color del equipo y, en los de los rivales, el equipo esperando con sus ruedas
  for (let k = 0; k <= RACE.rivals; k++) {
    const ub = -PIT.gap * k, me = k === 0, col = me ? 0xffc21a : 0xf2f2ee, w = me ? 0.14 : 0.09, x0 = PIT.bay - 1.75, x1 = PIT.bay + 1.75, y = 0.05;
    strip(col, ub - 3.1, ub + 3.1, x0, x0 + w, y); strip(col, ub - 3.1, ub + 3.1, x1 - w, x1, y);
    strip(col, ub - 3.1, ub - 3.1 + w, x0, x1, y); strip(col, ub + 3.1 - w, ub + 3.1, x0, x1, y);
    strip(TEAM[k % TEAM.length], ub + 3.1, ub + 3.6, x0 + 0.5, x1 - 0.5, y);      // franja del equipo, donde para el morro
    if (me) continue;
    const c = pt(ub, door - 0.75), tc = TEAM[k % TEAM.length];
    for (const dz of [-1.6, -0.5, 1.7]) crewman(b, c[0], c[1], c[2] + dz, -sd, tc);
    for (const dz of [0.45, 1.05]) for (let j = 0; j < 2; j++) b.cyl(0x17181b, c[0] - sd * 0.05, c[1] + j * 0.33, c[2] + dz, 0.33, 0.31, 10);
    b.box(tc, c[0] + sd * 0.55, c[1] + 2.55, c[2], 0.08, 0.5, 4.4);      // rótulo del equipo sobre su portón
  }
  const g = b.geometry(); g.computeBoundingSphere();
  return g;
}

// ───────── Equipo de mecánicos ─────────
// Coordenadas del coche: X a su derecha, Z hacia atrás (el morro mira a −Z). gs = lado de los garajes (±1).
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _p3 = new THREE.Vector3(), _p4 = new THREE.Vector3();
const ease = (a, b, x) => smooth(a, b, x);
export class PitCrew {
  constructor(scene) {
    this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g);
    const L = (c) => new THREE.MeshLambertMaterial({ color: c });
    this.M = { suit: L(0xc8281e), dark: L(0x22252b), helm: L(0xe9e9e4), visor: L(0x15171a), steel: L(0x9aa0a6), red: L(0xc8281e), hose: L(0x1c1d20), stop: L(0xd8281e), go: L(0x2aa84a), hub: L(0x55595f), tyre: L(0x17181b) };
    this.box = new THREE.BoxGeometry(1, 1, 1); this.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10); this.cylZ = this.cyl.clone().rotateX(Math.PI / 2);
    this.men = []; this.props = new THREE.Group(); this.g.add(this.props);
    this.o = null; this.car = null; this.W = []; this.J = [];
  }
  _m(geo, mat, sx, sy, sz, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); parent.add(m); return m; }
  // figura articulada: mira a +Z; cadera a 0,9 m; brazos y piernas giran en el hombro, la cadera y la rodilla
  _man() {
    const M = this.M, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    this._m(this.box, M.suit, 0.46, 0.58, 0.26, 0, 0.3, 0, body);
    this._m(this.box, M.helm, 0.26, 0.28, 0.28, 0, 0.75, 0, body); this._m(this.box, M.visor, 0.21, 0.1, 0.05, 0, 0.78, 0.13, body);
    const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.29, 0.54, 0); body.add(a); this._m(this.box, M.suit, 0.12, 0.56, 0.13, 0, -0.26, 0, a); this._m(this.box, M.dark, 0.13, 0.12, 0.14, 0, -0.58, 0, a); return a; });
    const legs = [-1, 1].map((s) => {
      const l = new THREE.Group(); l.position.set(s * 0.12, 0, 0); body.add(l); this._m(this.box, M.suit, 0.17, 0.46, 0.19, 0, -0.23, 0, l);
      const k = new THREE.Group(); k.position.y = -0.46; l.add(k); this._m(this.box, M.suit, 0.15, 0.4, 0.17, 0, -0.2, 0, k); this._m(this.box, M.dark, 0.16, 0.08, 0.26, 0, -0.42, 0.04, k);
      return { l, k };
    });
    const man = { g, body, arms, legs, x: 0, z: 0, rot: 0 };
    this.g.add(g); this.men.push(man); return man;
  }
  // postura: k = 0 de pie … 1 agachado junto a la rueda; reach = brazos hacia delante (0…1)
  _pose(m, k, reach, jit = 0) {
    m.body.position.y = lerp(0.92, 0.57, k); m.body.rotation.x = lerp(0.03, 0.5, k);
    for (const { l, k: kn } of m.legs) { l.rotation.x = lerp(0, -1.8, k); kn.rotation.x = lerp(0, 2.0, k); }
    m.arms[0].rotation.x = m.arms[1].rotation.x = -lerp(0.12, 1.25, reach) - m.body.rotation.x * 0.4 + jit;
  }
  _put(m, x, z, rot) { m.g.position.set(x, 0, z); m.g.rotation.y = rot; }
  // Prepara el equipo para un vehículo: car = { wheels: mallas de sus ruedas, L, W, H, kind }, gs = lado de los garajes, color del mono
  setup(car, gs, color) {
    this.clear();
    this.car = car; this.gs = gs; this.M.suit.color.setHex(color);
    const ws = car.kind === 'fly' || car.tank ? [] : car.wheels, pick = ws.length > 4 ? [0, 1, ws.length - 2, ws.length - 1] : ws.map((_, i) => i);
    this.jacks = ws.length >= 3;
    // una rueda nueva y una vieja por cada rueda que se cambia, con su mecánico y su pistola
    this.W = pick.map((i) => {
      const w = ws[i], x = w.position.x, sx = Math.abs(x) < 0.05 ? gs : Math.sign(x), r = w.userData.y0, ww = (w.geometry.boundingBox || w.geometry.computeBoundingBox() || w.geometry.boundingBox).max.x * w.scale.x;
      const man = this._man(), gun = this._m(this.box, this.M.steel, 0.09, 0.3, 0.13, 0, -0.62, 0.1, man.arms[1]); gun.visible = true;
      const neu = w.clone(), old = w.clone(); for (const q of [neu, old]) { q.rotation.set(0, 0, 0); q.castShadow = false; this.props.add(q); }
      const hub = this._m(this.cyl, this.M.hub, r * 1.1, 0.06, r * 1.1, x - sx * ww * 0.3, r, w.position.z, this.props); hub.rotation.z = Math.PI / 2; hub.visible = false;
      return { w, x, z: w.position.z, r, sx, ww, man, neu, old, hub, off: sx * (ww + 0.62 + Math.max(0, r - 0.4) * 0.5) };
    });
    const hl = car.L / 2, hw = car.W / 2;
    // gatos: palanca con ruedas; el de delante se retira hacia los garajes al acabar
    this.J = this.jacks ? [-1, 1].map((f) => {
      const man = this._man(), jg = new THREE.Group(); this.props.add(jg);
      this._m(this.box, this.M.red, 0.5, 0.09, 0.9, 0, 0.12, 0, jg); this._m(this.box, this.M.steel, 0.05, 0.05, 1.3, 0, 0.5, -0.75, jg).rotation.x = 0.6; this._m(this.box, this.M.steel, 0.6, 0.05, 0.05, 0, 0.86, -1.28, jg);
      for (const s of [-1, 1]) this._m(this.cyl, this.M.dark, 0.16, 0.07, 0.16, s * 0.27, 0.08, 0.3, jg).rotation.z = Math.PI / 2;
      return { f, man, jg, z: f * (hl + 0.25) };
    }) : [];
    // repostaje: torre con depósito junto al garaje, manguera en tres tramos y el mecánico con la boquilla
    const fm = this._man(), rig = new THREE.Group(); this.props.add(rig);
    const rx = gs * Math.max(hw + 1.95, 2.6), rz = -0.35;
    this._m(this.box, this.M.steel, 0.09, 2.5, 0.09, 0, 1.25, 0, rig); this._m(this.box, this.M.dark, 0.7, 0.08, 0.7, 0, 0.04, 0, rig);
    this._m(this.cyl, this.M.red, 0.62, 0.95, 0.62, 0, 2.2, 0, rig); this._m(this.cyl, this.M.steel, 0.66, 0.06, 0.66, 0, 2.7, 0, rig);
    rig.position.set(rx, 0, rz);
    this.F = { man: fm, rig, rx, rz, x: gs * (hw + 0.5), z: car.kind === 'bike' ? 0 : -hl * 0.02, y: Math.min(car.H * 0.72, 1.05), segs: [0, 1, 2].map(() => this._m(this.cylZ, this.M.hose, 0.075, 0.075, 1, 0, 0, 0, this.props)),
      noz: this._m(this.cylZ, this.M.steel, 0.11, 0.11, 0.34, 0, 0, 0, this.props) };
    // piruleta: el que da la salida, en la esquina delantera del lado de los garajes
    const lm = this._man();
    this._m(this.box, this.M.steel, 0.04, 1.7, 0.04, 0, -1.43, 0, lm.arms[1]); this.sign = this._m(this.cyl, this.M.stop, 0.5, 0.04, 0.5, 0, -2.33, 0, lm.arms[1]); this.sign.rotation.z = Math.PI / 2;
    this.Lm = { man: lm, x: gs * (hw + 0.55), z: -hl - 0.75 };
    // neumáticos de recambio apilados y carro de herramientas, junto al garaje
    const sx0 = gs * Math.max(hw + 1.75, 2.5), sz0 = -hl - 2.6;
    for (let k = 0; k < (ws.length ? 2 : 0); k++) for (let j = 0; j < 2; j++) this._m(this.cyl, this.M.tyre, 0.66, 0.3, 0.66, sx0, 0.15 + j * 0.32, sz0 - k * 0.75, this.props);
    this._m(this.box, this.M.red, 0.55, 0.8, 0.9, sx0, 0.45, sz0 - 2, this.props); this._m(this.box, this.M.steel, 0.6, 0.05, 0.95, sx0, 0.87, sz0 - 2, this.props);
    this.o = null; this.frame(-1, 0);
    this.g.visible = true;
  }
  clear() {
    if (this.car) for (const w of this.car.wheels) w.visible = true;
    for (const m of this.men) this.g.remove(m.g);
    this.men.length = 0;
    while (this.props.children.length) this.props.remove(this.props.children[0]);
    this.car = null; this.W = []; this.J = []; this.g.visible = false; this.o = null;
  }
  // Empieza el servicio: o = { pen, pre, ty, fu, post } en segundos (ty = 0: sin cambio de ruedas · fu = 0: sin repostar)
  start(o) { this.o = o; }
  _link(m, p0, p1) { _a.copy(p1).sub(p0); const l = _a.length() || 1e-3; m.position.copy(p0).addScaledVector(_a, 0.5); m.scale.z = l; m.quaternion.setFromUnitVectors(_b.set(0, 0, 1), _a.multiplyScalar(1 / l)); }
  // Coloca al equipo en el instante t de la parada (segundos desde que empieza a trabajar; −1: esperando al coche;
  // −0,5: con el coche ya parado, a la espera de la orden); time = reloj
  // para las vibraciones. Devuelve cuánto están subidos los gatos (0…1).
  frame(t, time) {
    if (!this.car) return 0;
    const o = this.o, gs = this.gs, run = !!o && t >= 0;
    const t0 = run ? o.pen + o.pre : 0, work = run ? Math.max(o.ty, o.fu) : 0, end = t0 + work, tot = end + (run ? o.post : 0);
    const conv = run ? ease(o.pen, o.pen + o.pre * 0.7, t) : 0;            // el equipo se echa sobre el coche
    const away = run ? ease(end, tot, t) : 0;                                // y se aparta al terminar
    const f = run && o.ty ? clamp((t - t0) / o.ty, 0, 1.001) : -1;           // avance del cambio de ruedas
    const lift = f < 0 ? 0 : ease(0, 0.1, f) * (1 - ease(0.88, 1, f)), ly = lift * PIT.lift;
    const rattle = Math.sin(time * 70) * 0.06;
    // ruedas
    for (const W of this.W) {
      const m = W.man, sx = W.sx, wait = W.off + sx * 0.75, tyres = run && o.ty;
      const kn = tyres ? conv * (1 - ease(0.9, 1.0, f)) : 0, mx = W.x + lerp(wait, W.off, tyres ? conv * (1 - 0.6 * ease(0.92, 1.0, f)) : 0) + (tyres ? away * sx * 0.5 : 0);
      this._put(m, mx, W.z + 0.08, -sx * Math.PI / 2);
      const gunning = f >= 0 && ((f > 0.06 && f < 0.28) || (f > 0.64 && f < 0.88));
      this._pose(m, kn, f < 0 ? 0.25 : gunning ? 0.95 : f < 0.9 ? 0.7 : 0.2, gunning ? rattle : 0);
      // rueda vieja: sale del buje y queda tumbada detrás del mecánico · rueda nueva: de pie a su lado, luego al buje
      const hubX = W.x, y0 = W.r + ly, a = f < 0 ? 0 : ease(0.28, 0.45, f), c = f < 0 ? 0 : ease(0.47, 0.63, f);
      W.w.visible = !(f >= 0.28 && f < 0.63);
      W.hub.visible = !W.w.visible; W.hub.position.y = W.r + ly;
      W.old.visible = f >= 0.28;
      W.old.position.set(lerp(hubX, W.x + W.off + sx * 0.95, a), lerp(y0, W.ww + 0.02, ease(0.5, 1, a)), W.z + 0.55 * a);
      W.old.rotation.z = sx * ease(0.45, 1, a) * Math.PI / 2;
      W.neu.visible = !!tyres && f < 0.63;
      W.neu.position.set(lerp(W.x + W.off + sx * 0.25, hubX, c), lerp(W.r, y0, c), W.z - 0.62 * (1 - c));
    }
    // gatos
    for (const J of this.J) {
      // esperan a un lado (el coche llega por detrás y sale por delante); con el coche parado se ponen en su sitio
      const m = J.man, on = run && o.ty ? conv : 0, side = gs * 1.8 * (1 - on + (J.f < 0 ? away : 0)), back = J.f > 0 ? away * 0.9 : 0;
      const z = J.z + J.f * (lerp(1.2, 0.0, on) + back);
      J.jg.position.set(side, 0, z + J.f * 0.05); J.jg.rotation.y = J.f < 0 ? 0 : Math.PI; J.jg.visible = run && !!o.ty;
      this._put(m, side, z + J.f * 1.45, J.f < 0 ? 0 : Math.PI);
      this._pose(m, lift * 0.45, J.jg.visible ? 0.75 : 0.15);
    }
    // repostaje
    {
      const F = this.F, m = F.man, fu = run && o.fu > 0, on = fu ? conv * (1 - ease(t0 + o.fu, t0 + o.fu + 0.35, t)) : 0;
      const mx = F.x + gs * lerp(0.95, 0.42, on), mz = F.z + 0.5;
      this._put(m, mx, mz, -gs * Math.PI / 2 + gs * 0.5);
      this._pose(m, 0, lerp(0.35, 0.9, on));
      const tip = _p0.set(F.x - gs * lerp(-0.75, 0.42, on), lerp(1.05, F.y + ly, on), F.z + lerp(0.35, 0, on)), top = _p1.set(F.rx - gs * 0.1, 2.6, F.rz);
      const hand = _p2.copy(tip); hand.x += gs * 0.34; hand.y += 0.02;
      const m1 = _p3.copy(hand).lerp(top, 0.3); m1.y = hand.y - 0.22; const m2 = _p4.copy(hand).lerp(top, 0.75); m2.y = lerp(hand.y, top.y, 0.45);
      this._link(F.noz, tip, hand); this._link(F.segs[0], hand, m1); this._link(F.segs[1], m1, m2); this._link(F.segs[2], m2, top);
    }
    // piruleta: bajada delante del coche mientras se trabaja; arriba (y en verde) para dar la salida
    {
      const Lm = this.Lm, m = Lm.man, here = t > -0.9, up = run ? ease(end + o.post * 0.35, tot, t) : here ? 0 : 1, stop = run ? t < end + o.post * 0.35 : here;
      this._put(m, Lm.x + gs * 0.9 * (run ? away : 0), Lm.z, -gs * Math.PI / 2);
      this._pose(m, 0, 0.2);
      m.arms[1].rotation.x = -lerp(1.5, 2.95, up);
      this.sign.material = stop ? this.M.stop : this.M.go;
    }
    return lift;
  }
}
