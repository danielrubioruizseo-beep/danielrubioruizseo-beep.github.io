// Clima: lluvia, nieve y polvo en 3D alrededor de la cámara, rociones tras los coches
// y efectos sobre la «lente»: gotas que resbalan, copos que se derriten, vaho,
// escarcha, motas de polvo y salpicaduras de barro (lienzo 2D sobre el juego).
import * as THREE from '../vendor/three.min.js';
import { clamp, damp } from './util.js';

const BOX = { x: 14, y0: -7, y1: 11, z0: -36, z1: -1.2 };
const NR = 460, NS = 620, ND = 90, NP = 170;
const rnd = (a, b) => a + Math.random() * (b - a);

function sprite(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size); return c;
}

export class Weather {
  constructor(camera, scene, glowTex, canvas) {
    this.scene = scene;
    const dynPos = (n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); return g; };
    const seed = (n) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = rnd(-BOX.x, BOX.x); a[i * 3 + 1] = rnd(BOX.y0, BOX.y1); a[i * 3 + 2] = rnd(BOX.z0, BOX.z1); } return a; };
    // lluvia
    this.rp = seed(NR); this.rainGeo = dynPos(NR * 2);
    this.rainMat = new THREE.LineBasicMaterial({ color: 0xcdd8e8, transparent: true, opacity: 0, depthWrite: false, fog: false });
    this.rain = new THREE.LineSegments(this.rainGeo, this.rainMat);
    // nieve
    this.sp = seed(NS); this.snowGeo = dynPos(NS);
    this.snowMat = new THREE.PointsMaterial({ map: glowTex, size: 0.2, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, fog: false, color: 0xffffff });
    this.snow = new THREE.Points(this.snowGeo, this.snowMat);
    // polvo
    this.dp = seed(ND); this.dustGeo = dynPos(ND);
    this.dustMat = new THREE.PointsMaterial({ map: glowTex, size: 11, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, fog: false, color: 0xd9b077 });
    this.dust = new THREE.Points(this.dustGeo, this.dustMat);
    for (const m of [this.rain, this.snow, this.dust]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 5; camera.add(m); }
    // rociones (en coordenadas del mundo)
    this.pp = new Float64Array(NP * 3); this.pv = new Float32Array(NP * 3); this.pl = new Float32Array(NP); this.pn = 0;
    this.puffGeo = dynPos(NP);
    this.puffMat = new THREE.PointsMaterial({ map: glowTex, size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0.16, depthWrite: false, color: 0xdfe6ee });
    this.puffs = new THREE.Points(this.puffGeo, this.puffMat); this.puffs.frustumCulled = false; this.puffs.renderOrder = 4; scene.add(this.puffs);

    // lente
    this.cv = canvas; this.g = canvas.getContext('2d'); this.dirty = false;
    this.items = [];            // { k: 'w' gota | 's' copo | 'd' mota | 'm' barro, x, y, r, vx, vy, life, max, rot }
    this.mist = 0; this.frost = 0; this.film = 0; this.acc = { w: 0, s: 0, d: 0 };
    this.sDrop = sprite(64, (g, S) => {
      const c = S / 2;
      let gr = g.createRadialGradient(c, c, c * 0.55, c, c, c * 0.98);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(10,14,20,0.34)'); gr.addColorStop(1, 'rgba(10,14,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
      gr = g.createRadialGradient(c, c * 1.3, 0, c, c, c * 0.9);
      gr.addColorStop(0, 'rgba(255,255,255,0.3)'); gr.addColorStop(0.6, 'rgba(210,225,240,0.1)'); gr.addColorStop(1, 'rgba(210,225,240,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.9, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(c * 0.72, c * 0.62, c * 0.16, c * 0.1, -0.6, 0, 7); g.fill();
    });
    this.sFlake = sprite(64, (g, S) => {
      const c = S / 2, gr = g.createRadialGradient(c, c, 0, c, c, c);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.45, 'rgba(245,250,255,0.6)'); gr.addColorStop(1, 'rgba(240,248,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    });
    const blotch = (col, n) => sprite(64, (g) => {
      for (let k = 0; k < n; k++) {
        const a = Math.random() * 6.28, d = Math.pow(Math.random(), 0.7) * 20, r = rnd(3, 11) * (1 - d / 34);
        g.fillStyle = `rgba(${col},${rnd(0.35, 0.8).toFixed(2)})`;
        g.beginPath(); g.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r, 0, 7); g.fill();
      }
    });
    this.sDirt = [blotch('120,88,52', 9), blotch('104,76,44', 13), blotch('138,104,64', 7)];
    this.sMud = [blotch('74,52,30', 16), blotch('88,62,36', 20)];
    const haze = (col, edge, blobs) => sprite(256, (g, S) => {
      const gr = g.createRadialGradient(S / 2, S * 0.46, S * edge, S / 2, S * 0.46, S * 0.78);
      gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.55, `rgba(${col},0.5)`); gr.addColorStop(1, `rgba(${col},0.95)`);
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
      for (let k = 0; k < blobs; k++) {
        const a = Math.random() * 6.28, d = rnd(0.34, 0.62) * S, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 1.1, r = rnd(14, 46);
        const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, `rgba(${col},0.3)`); b.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = b; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    });
    this.sMist = haze('214,224,232', 0.2, 60);
    this.sFrost = sprite(256, (g, S) => {
      g.drawImage(haze('236,244,252', 0.36, 30), 0, 0);
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1;
      for (let k = 0; k < 150; k++) {
        const a = Math.random() * 6.28, d = rnd(0.4, 0.7) * S, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 1.1;
        for (let q = 0; q < 6; q++) { const b = q * Math.PI / 3 + a, l = rnd(3, 9); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); }
      }
    });
    this.sFilm = haze('176,136,84', 0.12, 40);
  }

  resize(w, h) { this.cv.width = Math.max(1, Math.round(w)); this.cv.height = Math.max(1, Math.round(h)); this.dirty = true; }

  // Nube de agua, nieve o polvo en un punto del mundo
  puff(x, y, z, vx, vy, vz) {
    const i = this.pn++ % NP;
    this.pp[i * 3] = x; this.pp[i * 3 + 1] = y; this.pp[i * 3 + 2] = z;
    this.pv[i * 3] = vx; this.pv[i * 3 + 1] = vy; this.pv[i * 3 + 2] = vz; this.pl[i] = rnd(0.45, 0.8);
  }

  // Salpicadura sobre la lente: 'w' agua, 'm' barro. side: -1 izquierda, 1 derecha, 0 toda la pantalla
  splash(kind, n, side = 0) {
    const w = this.cv.width, h = this.cv.height;
    for (let k = 0; k < n && this.items.length < 150; k++) {
      const x = side ? (side < 0 ? rnd(0, 0.45) : rnd(0.55, 1)) * w : rnd(0, w), y = kind === 'm' ? rnd(0.3, 1) * h : rnd(0.05, 0.95) * h;
      const max = kind === 'm' ? rnd(3, 5.5) : rnd(1, 2.4);
      this.items.push({ k: kind, x, y, r: kind === 'm' ? rnd(5, 22) : rnd(3, 13), vx: 0, vy: 0, life: max, max, rot: rnd(0, 6.28), v: (Math.random() * 2) | 0 });
    }
  }

  clearLens() { this.items.length = 0; this.mist = this.frost = this.film = 0; this.dirty = true; }

  // st: { rain, snow, dust, v (m/s), speedN (0..1), tun (0..1), lens (dibujar efectos de pantalla), ox, oy, oz, fog (THREE.Color) }
  update(dt, st) {
    const out = 1 - st.tun, rain = st.rain * out, snow = st.snow * out, dust = st.dust * out, v = st.v;
    // ── lluvia ──
    this.rain.visible = rain > 0.02;
    if (this.rain.visible) {
      const p = this.rp, a = this.rainGeo.attributes.position.array, n = Math.round(NR * clamp(rain, 0, 1));
      const vy = -19, vz = v * 0.92 + 2, k = Math.min(0.045, 2.8 / Math.hypot(vy, vz));
      for (let i = 0; i < n; i++) {
        const o = i * 3;
        p[o + 1] += vy * dt; p[o + 2] += vz * dt; p[o] += 1.5 * dt;
        if (p[o + 1] < BOX.y0) { p[o + 1] = BOX.y1; p[o] = rnd(-BOX.x, BOX.x); p[o + 2] = rnd(BOX.z0, BOX.z1); }
        else if (p[o + 2] > BOX.z1) { p[o + 2] = BOX.z0 + Math.random() * 4; p[o] = rnd(-BOX.x, BOX.x); p[o + 1] = rnd(BOX.y0, BOX.y1); }
        const q = i * 6;
        a[q] = p[o]; a[q + 1] = p[o + 1]; a[q + 2] = p[o + 2];
        a[q + 3] = p[o] - 1.5 * k; a[q + 4] = p[o + 1] - vy * k; a[q + 5] = p[o + 2] - vz * k;
      }
      this.rainGeo.setDrawRange(0, n * 2); this.rainGeo.attributes.position.needsUpdate = true;
      this.rainMat.opacity = 0.3 * clamp(rain * 1.4, 0, 1);
    }
    // ── nieve ──
    this.snow.visible = snow > 0.02;
    if (this.snow.visible) {
      const p = this.sp, a = this.snowGeo.attributes.position.array, n = Math.round(NS * clamp(snow, 0, 1)), vz = v * 0.85 + 1;
      this.t = (this.t || 0) + dt;
      for (let i = 0; i < n; i++) {
        const o = i * 3;
        p[o] += Math.sin(this.t * 1.3 + i) * 0.9 * dt; p[o + 1] -= (1.8 + (i % 5) * 0.25) * dt; p[o + 2] += vz * dt;
        if (p[o + 1] < BOX.y0) { p[o + 1] = BOX.y1; p[o] = rnd(-BOX.x, BOX.x); p[o + 2] = rnd(BOX.z0, BOX.z1); }
        else if (p[o + 2] > BOX.z1) { p[o + 2] = BOX.z0 + Math.random() * 4; p[o] = rnd(-BOX.x, BOX.x); p[o + 1] = rnd(BOX.y0, BOX.y1); }
        a[o] = p[o]; a[o + 1] = p[o + 1]; a[o + 2] = p[o + 2];
      }
      this.snowGeo.setDrawRange(0, n); this.snowGeo.attributes.position.needsUpdate = true;
      this.snowMat.opacity = 0.9 * clamp(snow * 1.4, 0, 1);
    }
    // ── polvo ──
    this.dust.visible = dust > 0.02;
    if (this.dust.visible) {
      const p = this.dp, a = this.dustGeo.attributes.position.array, n = Math.round(ND * clamp(dust, 0, 1)), vz = v * 0.8 + 3;
      for (let i = 0; i < n; i++) {
        const o = i * 3;
        p[o] += (3 + (i % 4)) * dt; p[o + 2] += vz * dt;
        if (p[o] > BOX.x * 1.4) p[o] = -BOX.x * 1.4;
        if (p[o + 2] > -5) { p[o + 2] = BOX.z0 * 1.5 + Math.random() * 6; p[o] = rnd(-BOX.x, BOX.x) * 1.4; p[o + 1] = rnd(-3, 7); }
        a[o] = p[o]; a[o + 1] = p[o + 1]; a[o + 2] = p[o + 2];
      }
      this.dustGeo.setDrawRange(0, n); this.dustGeo.attributes.position.needsUpdate = true;
      this.dustMat.opacity = 0.13 * clamp(dust, 0, 1); this.dustMat.color.copy(st.fog);
    }
    // ── rociones ──
    const pa = this.puffGeo.attributes.position.array; let alive = 0;
    for (let i = 0; i < NP; i++) {
      const o = i * 3;
      if (this.pl[i] > 0) {
        this.pl[i] -= dt; this.pv[o + 1] -= 2.5 * dt;
        for (let q = 0; q < 3; q++) this.pp[o + q] += this.pv[o + q] * dt;
        pa[o] = this.pp[o] - st.ox; pa[o + 1] = this.pp[o + 1] - st.oy; pa[o + 2] = this.pp[o + 2] - st.oz; alive++;
      } else pa[o + 1] = -9999;
    }
    this.puffs.visible = alive > 0;
    if (alive) { this.puffGeo.attributes.position.needsUpdate = true; this.puffMat.color.copy(st.fog).lerp(WHITE, dust > 0.3 ? 0.15 : 0.6); this.puffMat.opacity = dust > 0.3 ? 0.22 : 0.15; }

    this._lens(dt, st, rain, snow, dust);
  }

  _lens(dt, st, rain, snow, dust) {
    const g = this.g, w = this.cv.width, h = this.cv.height, on = st.lens, sp = clamp(st.speedN, 0, 1.2), it = this.items;
    const fx = w * 0.5, fy = h * 0.42;
    if (on && dt > 0) {
      // aparición de gotas, copos y motas según el clima y la velocidad
      const spawn = (k, rate, cap, make) => { this.acc[k] += rate * dt; while (this.acc[k] >= 1) { this.acc[k]--; if (it.length < cap) it.push(make()); } };
      spawn('w', rain * (5 + 30 * sp), 95, () => { const max = rnd(1.1, 3.2); return { k: 'w', x: rnd(0, w), y: rnd(0, h), r: 2.5 + Math.pow(Math.random(), 2.2) * 11, life: max, max, vx: 0, vy: 0, rot: 0, v: 0 }; });
      spawn('s', snow * (4 + 20 * sp), 90, () => { const max = rnd(1.4, 2.6); return { k: 's', x: rnd(0, w), y: rnd(0, h), r: rnd(4, 15), life: max, max, vx: 0, vy: 0, rot: 0, v: 0 }; });
      spawn('d', dust * (3 + 13 * sp), 110, () => { const max = rnd(5, 10); return { k: 'd', x: rnd(0, w), y: rnd(0, h), r: rnd(2, 8), life: max, max, vx: 0, vy: 0, rot: rnd(0, 6.28), v: (Math.random() * 3) | 0 }; });
    }
    const hide = on ? 1 : 0;
    this.mist = damp(this.mist, hide * clamp(Math.max(rain * 0.75, snow * 0.85) * (1 - 0.55 * sp), 0, 1), 0.6, dt);
    this.frost = damp(this.frost, hide * snow * 0.8, 0.35, dt);
    this.film = damp(this.film, hide * dust * 0.55, 0.4, dt);
    if (!on && it.length) for (const d of it) d.life = Math.min(d.life, 0.4);
    if (!it.length && this.mist < 0.004 && this.frost < 0.004 && this.film < 0.004) {
      if (this.dirty) { g.clearRect(0, 0, w, h); this.dirty = false; }
      return;
    }
    g.clearRect(0, 0, w, h); this.dirty = true;
    if (this.mist > 0.004) { g.globalAlpha = this.mist * 0.62; g.drawImage(this.sMist, 0, 0, w, h); }
    if (this.frost > 0.004) { g.globalAlpha = this.frost * 0.8; g.drawImage(this.sFrost, 0, 0, w, h); }
    if (this.film > 0.004) { g.globalAlpha = this.film * 0.6; g.drawImage(this.sFilm, 0, 0, w, h); }
    for (let i = it.length - 1; i >= 0; i--) {
      const d = it[i];
      d.life -= dt;
      if (d.life <= 0 || d.x < -40 || d.x > w + 40 || d.y < -40 || d.y > h + 60) { it.splice(i, 1); continue; }
      const f = d.life / d.max, a = clamp(f * 3, 0, 1) * clamp((1 - f) * 12, 0, 1);
      if (d.k === 'w' || (d.k === 's' && f < 0.5)) {
        // el viento empuja la gota desde el centro hacia fuera; parada, resbala hacia abajo
        const dx = d.x - fx, dy = d.y - fy, l = Math.hypot(dx, dy) || 1, k = (30 + 330 * sp) * sp * (d.r / 9), r = d.k === 's' ? d.r * 0.55 : d.r;
        d.vx = damp(d.vx, dx / l * k, 5, dt); d.vy = damp(d.vy, dy / l * k + (1 - sp) * 26 * (d.r / 9), 5, dt);
        d.x += d.vx * dt; d.y += d.vy * dt;
        const vl = Math.hypot(d.vx, d.vy);
        if (vl > 24) {
          const t = Math.min(0.16, 46 / vl);
          g.globalAlpha = a * 0.13; g.strokeStyle = '#e6eef6'; g.lineWidth = r * 0.6; g.lineCap = 'round';
          g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.vx * t, d.y - d.vy * t); g.stroke();
        }
        g.globalAlpha = a; g.drawImage(this.sDrop, d.x - r, d.y - r, r * 2, r * 2);
      } else if (d.k === 's') {
        const r = d.r * (0.5 + f);
        g.globalAlpha = a * 0.9; g.drawImage(this.sFlake, d.x - r, d.y - r, r * 2, r * 2);
      } else {
        if (d.k === 'm') d.y += 5 * dt;
        const r = d.r, s = (d.k === 'm' ? this.sMud : this.sDirt)[d.v];
        g.globalAlpha = clamp(f * 2.2, 0, 1) * (d.k === 'm' ? 0.92 : 0.7);
        g.save(); g.translate(d.x, d.y); g.rotate(d.rot); g.drawImage(s, -r, -r, r * 2, r * 2); g.restore();
      }
    }
    g.globalAlpha = 1;
  }
}
const WHITE = new THREE.Color(0xffffff);
