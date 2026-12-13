// Puesto de conducción para la vista desde el volante. Las carrocerías son cascos cerrados sin interior, así que
// al meter la cámara dentro se añade lo que el piloto tiene delante: salpicadero, volante que gira con la dirección,
// relojes, montantes del parabrisas, techo y retrovisor. Se monta con la pista `pov` de cada modelo (cars.js):
//   { eye: [x, y, z], type: 'wheel' | 'bars' | 'own', wheel: [x, y, z] | null, wheelR, bar: [x, y, z] (opcional) }
// 'wheel' = se dibuja volante (y cabina en los vehículos cerrados) · 'bars' = el modelo ya tiene manillar ·
// 'own' = nada: el propio modelo se ve desde dentro.
import * as THREE from '../vendor/three.min.js';

const CLOSED = { car: 1, truck: 1, bus: 1, monster: 1 };      // vehículos con cabina cerrada (montantes y techo)

export class Cockpit {
  constructor() {
    this.g = new THREE.Group(); this.g.visible = false;
    this.trim = new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.78, metalness: 0.05 });
    this.grip = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.42, metalness: 0.15 });
    this.metal = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.35, metalness: 0.9 });
    this.face = new THREE.MeshBasicMaterial({ color: 0x050607 });
    this.lit = new THREE.MeshBasicMaterial({ color: 0xffb020, toneMapped: false });
    this.red = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
    this.wheel = null; this.needles = [];
  }

  // Monta el puesto dentro del grupo del coche y devuelve los datos de cámara: { eye, roll, tilt }
  fit(pc, b, def) {
    const g = this.g;
    for (const o of [...g.children]) { g.remove(o); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); }
    this.wheel = null; this.needles = [];
    pc.add(g);
    const pov = b.pov || { eye: [0, b.dims.H * 0.9, 0], type: 'own' }, W = b.dims.W;
    let eye = pov.eye, tilt = -0.045;
    // manillar: la cámara baja de los ojos al pecho y mira algo hacia abajo, para que se vean el manillar y los
    // espejos (bar = centro del manillar, si el modelo lo indica)
    if (pov.type === 'bars') { eye = pov.bar ? [0, pov.bar[1] + 0.3, pov.bar[2] + 0.55] : [eye[0], eye[1] - 0.3, eye[2] + 0.05]; tilt = -0.2; }
    const out = { eye, roll: b.kind === 'bike' ? 0.6 : b.kind === 'fly' ? 0.5 : 1, tilt };
    if (pov.type !== 'wheel' || !pov.wheel) return out;
    const [wx, wy, wz] = pov.wheel, R = pov.wheelR || 0.18, k = R / 0.18;
    const box = (w, h, d, x, y, z, mat = this.trim, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m; };

    // volante: aro, cubo y tres radios; la columna sale hacia el salpicadero
    const col = new THREE.Group(); col.position.set(wx, wy, wz); col.rotation.x = -0.42; g.add(col);
    const wh = new THREE.Group(); col.add(wh); this.wheel = wh;
    wh.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.02 * k, 10, 36), this.grip));
    wh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.052 * k, 0.06 * k, 0.045, 18).rotateX(Math.PI / 2), this.trim));
    for (const a of [0, Math.PI, -Math.PI / 2]) { const s = new THREE.Mesh(new THREE.BoxGeometry(R - 0.03 * k, 0.03 * k, 0.014), this.trim); s.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0); s.rotation.z = a; wh.add(s); }
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.022 * k, 0.03 * k, 0.046 * k), this.red); mark.position.set(0, R, 0); wh.add(mark);      // marca de las doce
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.34, 10).rotateX(Math.PI / 2), this.trim); stem.position.z = -0.17; col.add(stem);

    // salpicadero con visera y dos relojes (revoluciones y velocidad)
    const closed = !!CLOSED[def.kind], dw = closed ? W - 0.1 : Math.min(W - 0.1, R * 4.4), dx = closed ? 0 : wx;
    const top = wy + 0.03, zf = wz - 0.62 * (closed ? 1 : 0.6);
    box(dw, 0.2, wz - 0.1 - zf, dx, top - 0.1, (wz - 0.1 + zf) / 2);
    box(R * 2.5, 0.07, 0.2, wx, top + 0.03, wz - 0.25);
    for (const s of [-1, 1]) {
      const d = new THREE.Group(); d.position.set(wx + s * R * 0.6, top + 0.035, wz - 0.158); d.rotation.x = -0.25; g.add(d);
      d.add(new THREE.Mesh(new THREE.CircleGeometry(0.058 * k, 24), this.face));
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.05 * k, 0.058 * k, 28, 1, -Math.PI * 0.25, Math.PI * 1.5), this.lit); ring.position.z = 0.002; d.add(ring);
      const n = new THREE.Group(); n.position.z = 0.004; d.add(n);
      const ndl = new THREE.Mesh(new THREE.BoxGeometry(0.006 * k, 0.05 * k, 0.002), this.red); ndl.position.y = 0.022 * k; n.add(ndl);
      this.needles.push(n);
    }
    if (!closed) return out;

    // cabina: tapizado sobre la cintura, montantes del parabrisas, techo y retrovisor
    const hw = W / 2, zr = eye[2] + 0.55, ry = eye[1] + 0.2, zh = eye[2] - 0.44;
    box(W - 0.08, 0.02, zr - zf, 0, wy - 0.06, (zr + zf) / 2);
    for (const s of [-1, 1]) box(0.09, 0.16, zr - zf, s * (hw - 0.09), wy + 0.01, (zr + zf) / 2);      // remate de las puertas
    box(W - 0.2, 0.05, zr - zh, 0, ry, (zr + zh) / 2);
    box(W - 0.2, 0.07, 0.07, 0, ry - 0.02, zh);
    for (const s of [-1, 1]) {
      const a = new THREE.Vector3(s * (hw - 0.07), top, zf + 0.06), c = new THREE.Vector3(s * (hw - 0.16), ry, zh), p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, a.distanceTo(c), 8), this.trim);
      p.position.copy(a).add(c).multiplyScalar(0.5); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()); g.add(p);
    }
    box(0.24, 0.07, 0.02, 0, ry - 0.09, zh + 0.05, this.trim);
    box(0.21, 0.052, 0.004, 0, ry - 0.09, zh + 0.062, this.metal);
    return out;
  }

  // on: vista interior activa · steer -1…1 · v en m/s · rpm 0…1 · night 0…1
  update(on, steer, v, rpm, night) {
    this.g.visible = on;
    if (!on) return;
    if (this.wheel) this.wheel.rotation.z = -steer * 1.45;
    if (this.needles.length) { this.needles[0].rotation.z = 2.3 - rpm * 4.6; this.needles[1].rotation.z = 2.3 - Math.min(1, v / 110) * 4.6; }
    const k = 0.55 + 0.9 * night; this.lit.color.setRGB(1.0 * k, 0.69 * k, 0.13 * k);
  }
}
