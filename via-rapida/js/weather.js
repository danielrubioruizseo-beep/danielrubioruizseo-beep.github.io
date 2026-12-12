// Clima: lluvia, nieve y polvo en 3D alrededor de la cámara, rociones tras los coches,
// calzada mojada/nevada/con arena (parche del sombreador de la calzada) y efectos sobre la
// «lente»: gotas que refractan la imagen y resbalan, regueros, copos que se derriten, vaho,
// escarcha, motas de polvo y salpicaduras de barro.
// El agua de la lente se pinta en un mapa de refracción que usa el posprocesado (post.js);
// sin posprocesado (?fx=0) se dibuja, como el resto, en un lienzo 2D sobre el juego.
import * as THREE from '../vendor/three.min.js';
import { clamp, damp } from './util.js';
import { ROAD_HALF, LANE_W, LANES } from './config.js';
import { ROAD_TEX_LEN } from './textures.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const WHITE = new THREE.Color(0xffffff);
const NP = 360;          // rociones
const NLENS = 360;       // gotas y regueros que caben en el mapa de la lente
const NL = 6;            // luces que se reflejan en el asfalto mojado (pilotos)

function sprite(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size); return c;
}

// ───────── Calzada: charcos, reflejos de luces, rodadas en la nieve y arena que cruza ─────────
export const roadWx = {
  uWx: { value: new THREE.Vector4() },       // mojado, nieve, polvo, tiempo
  uWxCam: { value: new THREE.Vector4() },    // x de la cámara (m), altura sobre la calzada, s de la cámara (m), farolas encendidas
  uWxL: { value: Array.from({ length: NL }, () => new THREE.Vector4()) },   // x (m), distancia por delante de la cámara, intensidad, altura
};
// Se llama desde onBeforeCompile del material de la calzada (MeshStandardMaterial con vMapUv y vViewPosition).
export function patchRoad(sh) {
  Object.assign(sh.uniforms, roadWx);
  const W = (ROAD_HALF * 2).toFixed(2), TL = ROAD_TEX_LEN.toFixed(1), F = sh.fragmentShader;
  if (!F.includes('#include <color_fragment>') || !F.includes('#include <opaque_fragment>')) return;
  sh.fragmentShader = F.replace('#include <common>', `#include <common>
    uniform vec4 uWx, uWxCam; uniform vec4 uWxL[${NL}];
    float wxH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    // ruido de valor que se repite cada ny celdas a lo largo de la calzada (la textura también se repite)
    float wxN(vec2 p, float ny) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      float y0 = mod(i.y, ny), y1 = mod(i.y + 1.0, ny);
      return mix(mix(wxH(vec2(i.x, y0)), wxH(vec2(i.x + 1.0, y0)), f.x), mix(wxH(vec2(i.x, y1)), wxH(vec2(i.x + 1.0, y1)), f.x), f.y);
    }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    vec2 wxP = vec2((vMapUv.x - 0.5) * ${W}, vMapUv.y * ${TL});       // m: a lo ancho y a lo largo
    float wxD = length(vViewPosition), wxPud = 0.0, wxCov = 0.0, wxRip = 0.0;
    // rodadas: donde pisan las ruedas de cada carril
    float wxLane = (wxP.x + ${(LANES * LANE_W / 2).toFixed(2)}) / ${LANE_W.toFixed(2)};
    float wxRut = exp(-pow((abs(fract(wxLane) - 0.5) - 0.236) * ${LANE_W.toFixed(2)}, 2.0) / 0.09) * step(0.0, wxLane) * step(wxLane, ${LANES.toFixed(1)});
    if (uWx.x > 0.02) {
      // el agua se queda en las rodadas y en manchas sueltas; ahí el asfalto es más oscuro y hace de espejo
      float n = wxN(wxP * vec2(0.7, 0.3333), 8.0) * 0.65 + wxN(wxP * vec2(2.1, 1.0), 24.0) * 0.35;
      wxPud = smoothstep(0.42, 0.7, n + wxRut * 0.3) * uWx.x;
      diffuseColor.rgb *= 1.0 - 0.38 * wxPud;
      // ondas de la lluvia en el agua, solo cerca
      wxRip = (wxN(wxP * vec2(2.4, 1.0) + uWx.w * vec2(0.9, 2.2), 24.0) - 0.5) * uWx.x * smoothstep(45.0, 6.0, wxD);
    }
    if (uWx.y > 0.02) {
      // nieve pisada: blanca fuera de las rodadas, gris y húmeda dentro
      float n = wxN(wxP * vec2(1.3, 0.5), 12.0);
      wxCov = uWx.y * clamp(1.0 - wxRut * 0.9 + (n - 0.5) * 0.7, 0.0, 1.0) * smoothstep(0.25, 0.6, n * 0.5 + abs(vMapUv.x - 0.5) * 1.6 + 0.2 * uWx.y + (1.0 - wxRut) * 0.25);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.84, 0.9), wxCov * 0.85);
    }
    if (uWx.z > 0.02) {
      // arena que el viento arrastra en lenguas a través de la calzada y se acumula en los bordes
      float w1 = wxN(vec2(wxP.x * 0.18 - uWx.w * 1.3, wxP.y * 0.6667 + wxP.x * 0.5), 16.0);
      float w2 = wxN(vec2(wxP.x * 0.5 - uWx.w * 2.6, wxP.y * 2.0 + wxP.x * 1.2), 48.0);
      float sand = smoothstep(0.5, 0.85, w1 * 0.7 + w2 * 0.45) * 0.75 + smoothstep(0.3, 0.5, abs(vMapUv.x - 0.5)) * (0.35 + 0.4 * w1);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.58, 0.37), clamp(sand, 0.0, 1.0) * uWx.z * 0.8);
    }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    roughnessFactor = mix(roughnessFactor + 0.2 * uWx.x, 0.05, wxPud);
    roughnessFactor = mix(roughnessFactor, 0.85, wxCov);`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    normal = normalize(normal + vec3(wxRip, 0.0, wxRip * 0.7) * 0.05);`)
    .replace('#include <opaque_fragment>', `
    if (uWx.x > 0.02) {
      // reflejos alargados de los pilotos y de las farolas sobre el asfalto mojado (aproximación en el plano de la calzada)
      float hc = uWxCam.y, shine = uWx.x * (0.35 + 0.65 * wxPud), wob = wxRip * 0.5 + (wxN(wxP * vec2(1.6, 0.6667), 16.0) - 0.5) * 0.3;
      vec3 wxR = vec3(0.0);
      for (int i = 0; i < ${NL}; i++) {
        vec4 L = uWxL[i];
        float t = hc / (hc + L.w), dr = L.y * t, xr = uWxCam.x + (L.x - uWxCam.x) * t;
        float al = (wxD - dr) / (dr * 0.3 + 0.9), ac = (wxP.x - xr + wob) / (0.5 + 0.012 * dr);
        wxR += vec3(1.0, 0.07, 0.03) * L.z * exp(-ac * ac) * exp(-al * al * (al > 0.0 ? 2.2 : 0.7)) * (0.7 + 0.3 * cos(ac * 4.2));
      }
      if (uWxCam.w > 0.01) {
        // farolas: una fila cada 40 m a cada lado; su reflejo corre hacia la cámara
        float t = hc / (hc + 8.8), ph = fract((uWxCam.z + wxD / t) / 40.0), row = exp(-pow((abs(ph - 0.5) - 0.5) * 40.0 * t / 2.6, 2.0));
        for (int s = -1; s <= 1; s += 2) {
          float xr = uWxCam.x + (float(s) * 6.6 - uWxCam.x) * t, ac = (wxP.x - xr + wob) / (0.55 + 0.01 * wxD);
          wxR += vec3(1.0, 0.72, 0.42) * uWxCam.w * 1.5 * exp(-ac * ac) * (0.3 + 0.7 * row);
        }
      }
      outgoingLight += wxR * shine * smoothstep(1.5, 5.0, wxD);
    }
    #include <opaque_fragment>`);
}

// ───────── Partículas alrededor de la cámara (lluvia, nieve, polvo): todo el movimiento va en el sombreador ─────────
const PT_VS = `
  attribute vec3 seed; attribute vec3 corner;
  uniform vec3 uOff, uMin, uSize, uVel; uniform vec4 uShape;      // exposición (s), semiancho (m), deriva (m), —
  uniform float uAspect, uPx, uCount, uTime;
  varying vec2 vC; varying float vA;
  void main() {
    vec3 p = uMin + mod(seed * uSize + uOff, uSize);
    p.x += sin(uTime * 1.3 + seed.y * 43.0) * uShape.z; p.y += cos(uTime * 0.9 + seed.x * 37.0) * uShape.z * 0.4;
    float sp = length(uVel); vec3 dir = uVel / max(sp, 1e-3);
    float len = max(sp * uShape.x * (0.6 + 0.8 * seed.z), uShape.y * 2.0);
    vec4 ca = projectionMatrix * vec4(p + dir * len * 0.5, 1.0), cb = projectionMatrix * vec4(p - dir * len * 0.5, 1.0);
    vec2 d = (ca.xy / max(ca.w, 1e-3) - cb.xy / max(cb.w, 1e-3)) * vec2(uAspect, 1.0);
    d = dot(d, d) > 1e-10 ? normalize(d) : vec2(0.0, 1.0);
    vec4 c = corner.y > 0.0 ? ca : cb;
    // en pantalla el trazo se alarga un poco más allá de sus extremos para que el copo quede redondo
    c.xy += vec2(d.x / uAspect, d.y) * corner.y * uShape.y * projectionMatrix[1][1] * uShape.w;
    c.xy += vec2(-d.y / uAspect, d.x) * corner.x * max(uShape.y * projectionMatrix[1][1], uPx * c.w);
    float z = -p.z;
    vA = smoothstep(-uMin.z, -uMin.z * 0.55, z) * smoothstep(1.2, 3.2, z) * step(corner.z, uCount);
    vC = corner.xy; gl_Position = vA > 0.0 ? c : vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const PT_FS = `
  uniform vec3 uCol; uniform float uAlpha, uRound;
  varying vec2 vC; varying float vA;
  void main() {
    float x = 1.0 - abs(vC.x), streak = x * x * (0.2 + 0.8 * (vC.y * 0.5 + 0.5)), disc = smoothstep(1.0, 0.15, length(vC));
    gl_FragColor = vec4(uCol, mix(streak, disc, uRound) * vA * uAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
class Particles {
  // box: [x, y0, y1, z0] (el volumen llega hasta 1,2 m de la cámara)
  constructor(n, box, shape, round) {
    this.n = n; this.size = new THREE.Vector3(box[0] * 2, box[2] - box[1], -1.2 - box[3]);
    const seed = new Float32Array(n * 12), corner = new Float32Array(n * 12), idx = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random(), b = Math.random(), c = Math.random();
      for (let k = 0; k < 4; k++) {
        const o = (i * 4 + k) * 3;
        seed[o] = a; seed[o + 1] = b; seed[o + 2] = c;
        corner[o] = k & 1 ? 1 : -1; corner[o + 1] = k & 2 ? 1 : -1; corner[o + 2] = (i + 0.5) / n;
      }
      idx.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 3)); g.setAttribute('corner', new THREE.BufferAttribute(corner, 3)); g.setIndex(idx);
    this.u = {
      uOff: { value: new THREE.Vector3() }, uMin: { value: new THREE.Vector3(-box[0], box[1], box[3]) }, uSize: { value: this.size }, uVel: { value: new THREE.Vector3(0, -1, 0) },
      uShape: { value: new THREE.Vector4(shape[0], shape[1], shape[2], round ? 1 : 0) }, uAspect: { value: 2 }, uPx: { value: 0.002 }, uCount: { value: 1 }, uTime: { value: 0 },
      uCol: { value: new THREE.Color(0xffffff) }, uAlpha: { value: 0 }, uRound: { value: round ? 1 : 0 },
    };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: PT_VS, fragmentShader: PT_FS, transparent: true, depthWrite: false, depthTest: true, fog: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 5;
  }
  get visible() { return this.mesh.visible; }
  step(dt, on, vx, vy, vz, amount, alpha, time, aspect, px) {
    this.mesh.visible = on;
    if (!on) return;
    const u = this.u, o = u.uOff.value, s = this.size;
    o.x = (((o.x + vx * dt) % s.x) + s.x) % s.x; o.y = (((o.y + vy * dt) % s.y) + s.y) % s.y; o.z = (((o.z + vz * dt) % s.z) + s.z) % s.z;
    u.uVel.value.set(vx, vy, vz); u.uCount.value = clamp(amount, 0, 1); u.uAlpha.value = alpha; u.uTime.value = time; u.uAspect.value = aspect; u.uPx.value = px;
  }
}

// ───────── Mapa de agua sobre la lente: rg = desvío de la imagen, b = borde oscuro / brillo, a = cobertura ─────────
const LENS_VS = `
  attribute vec4 iA, iB; uniform vec2 uRes;
  varying vec2 vQ, vE0, vE1, vCtr; varying vec3 vK;
  void main() {
    vQ = position.xy; vK = iB.yzw;                       // opacidad, tipo (0 gota, 1 reguero), aumento
    float c = cos(iB.x), s = sin(iB.x);
    vE0 = vec2(c, -s) * iA.z / uRes; vE1 = vec2(-s, -c) * iA.w / uRes;      // ejes del cuadrado en uv de pantalla
    vCtr = vec2(iA.x / uRes.x, 1.0 - iA.y / uRes.y);
    gl_Position = vec4((vCtr + vQ.x * vE0 + vQ.y * vE1) * 2.0 - 1.0, 0.0, 1.0);
  }`;
const LENS_FS = `
  varying vec2 vQ, vE0, vE1, vCtr; varying vec3 vK; uniform float uBias;
  void main() {
    vec2 off; float sh, m;
    if (vK.y < 0.5) {
      // gota: lente gran angular, enseña la escena invertida y encogida, con el borde oscuro y un brillo arriba
      float r = length(vQ); m = smoothstep(1.0, 0.82, r);
      off = (vec2(0.5, 0.56) - vCtr) * 0.3 - (vQ.x * vE0 + vQ.y * vE1) * vK.z * (0.5 + 0.9 * r * r);
      sh = -(vK.z < 3.0 ? 0.28 : 0.6) * smoothstep(0.5, 1.0, r) + 0.9 * smoothstep(0.32, 0.04, length(vQ - vec2(-0.36, -0.44)));
    } else {
      // reguero que deja la gota al resbalar: una lámina estrecha que deforma poco
      float ax = abs(vQ.x), t = vQ.y * 0.5 + 0.5;
      m = smoothstep(1.0, 0.45, ax) * t * 0.9; off = -vQ.x * vE0 * 3.2; sh = -0.25 * smoothstep(0.3, 1.0, ax) + 0.2 * smoothstep(0.35, 0.0, ax);
    }
    gl_FragColor = vec4(clamp(off, -0.45, 0.45) + uBias, sh + uBias, m * vK.x);
  }`;

export class Weather {
  constructor(camera, scene, glowTex, canvas) {
    this.scene = scene; this.camera = camera; this.t = 0;
    // lluvia: trazos con profundidad · nieve: copos que derivan · polvo: velo en capas y granos que cruzan
    this.rain = new Particles(760, [15, -7, 12, -58], [0.03, 0.013, 0, 0], false);
    this.snow = new Particles(900, [15, -7, 11, -46], [0.012, 0.045, 0.4, 1], true);
    this.dust = new Particles(110, [20, -3, 8, -62], [0.0, 4.6, 0.8, 1], true);
    this.grit = new Particles(320, [15, -2.2, 6, -40], [0.02, 0.013, 0.2, 0], false);
    for (const p of [this.rain, this.snow, this.dust, this.grit]) camera.add(p.mesh);
    this.dust.mesh.renderOrder = 4;
    // rociones (en coordenadas del mundo)
    this.pp = new Float64Array(NP * 3); this.pv = new Float32Array(NP * 3); this.pl = new Float32Array(NP); this.pm = new Float32Array(NP); this.pn = 0;
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(NP * 2), 2).setUsage(THREE.DynamicDrawUsage));
    this.puffGeo = pg;
    this.puffU = { uCol: { value: new THREE.Color(0xdfe6ee) }, uAlpha: { value: 0.2 }, uScale: { value: 400 } };
    this.puffs = new THREE.Points(pg, new THREE.ShaderMaterial({
      uniforms: this.puffU, transparent: true, depthWrite: false,
      vertexShader: `attribute vec2 aLife; uniform float uScale; varying float vA;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          float f = aLife.x; vA = f * smoothstep(1.0, 0.82, f) * 1.5; gl_PointSize = min(aLife.y * (1.0 + (1.0 - f) * 2.6) * uScale / max(-mv.z, 0.5), 320.0); }`,
      fragmentShader: `uniform vec3 uCol; uniform float uAlpha; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uCol, smoothstep(1.0, 0.1, d) * vA * uAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.puffs.frustumCulled = false; this.puffs.renderOrder = 4; this.puffs.visible = false; scene.add(this.puffs);

    // lente
    this.cv = canvas; this.g = canvas.getContext('2d'); this.dirty = false;
    this.items = [];            // { k: 'w' gota | 's' copo | 'd' mota | 'm' barro, x, y, r, vx, vy, life, max, rot, mi (gotita fija) }
    this.mist = 0; this.frost = 0; this.film = 0; this.acc = { w: 0, s: 0, d: 0, mi: 0 };
    this.post = null; this.renderer = null; this.lensOn = false;
    this.sDrop = sprite(64, (g, S) => {
      const c = S / 2;
      let gr = g.createRadialGradient(c, c, c * 0.5, c, c, c * 0.98);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(10,14,20,0.42)'); gr.addColorStop(1, 'rgba(10,14,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
      gr = g.createLinearGradient(0, c * 0.3, 0, S * 0.95);
      gr.addColorStop(0, 'rgba(30,36,44,0.28)'); gr.addColorStop(0.55, 'rgba(200,215,230,0.1)'); gr.addColorStop(1, 'rgba(235,242,250,0.42)');
      g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.86, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(c * 0.7, c * 0.6, c * 0.17, c * 0.1, -0.6, 0, 7); g.fill();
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
    // escarcha: se cierra desde los bordes con cristales en forma de helecho
    this.sFrost = sprite(512, (g, S) => {
      g.drawImage(haze('236,244,252', 0.34, 40), 0, 0, S, S);
      g.lineCap = 'round';
      const fern = (x, y, a, l, w, depth) => {
        const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l;
        g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
        if (depth <= 0 || l < 5) return;
        for (let k = 1; k <= 3; k++) for (const s of [-1, 1]) fern(x + Math.cos(a) * l * k / 3.4, y + Math.sin(a) * l * k / 3.4, a + s * 1.05, l * 0.36 * (1.1 - k * 0.2), w * 0.7, depth - 1);
        fern(x1, y1, a + rnd(-0.25, 0.25), l * 0.62, w * 0.8, depth - 1);
      };
      for (let k = 0; k < 46; k++) {
        const a = Math.random() * 6.28, x = S / 2 + Math.cos(a) * S * 0.74, y = S / 2 + Math.sin(a) * S * 0.74;
        g.strokeStyle = `rgba(255,255,255,${rnd(0.25, 0.6).toFixed(2)})`;
        fern(x, y, a + Math.PI + rnd(-0.5, 0.5), rnd(34, 86), rnd(1.2, 2.4), 3);
      }
    });
    this.sFilm = haze('176,136,84', 0.12, 40);
  }

  // Con posprocesado, el agua de la lente refracta la imagen: se pinta en un mapa que lee el pase final.
  link(renderer, post) {
    this.renderer = renderer; this.post = post || null;
    if (!post) return;
    const type = post.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.bias = post.hdr ? 0 : 128 / 255;
    this.lensRT = new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2);
    g.setAttribute('position', q.attributes.position); g.setIndex(q.index);
    this.lA = new Float32Array(NLENS * 4); this.lB = new Float32Array(NLENS * 4);
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(this.lA, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(this.lB, 4).setUsage(THREE.DynamicDrawUsage));
    this.lensGeo = g;
    this.lensU = { uRes: { value: new THREE.Vector2(1, 1) }, uBias: { value: this.bias } };
    this.lensMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.lensU, vertexShader: LENS_VS, fragmentShader: LENS_FS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.lensMesh.frustumCulled = false;
    this.lensScene = new THREE.Scene(); this.lensScene.add(this.lensMesh);
    this.lensCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.clearCol = new THREE.Color(this.bias, this.bias, this.bias); this._c = new THREE.Color(); this._v2 = new THREE.Vector2();
    this._sizeLens();
  }
  _sizeLens() {
    if (!this.lensRT) return;
    const s = this.renderer.getDrawingBufferSize(this._v2);
    this.lensRT.setSize(Math.max(2, s.x >> 1), Math.max(2, s.y >> 1));
  }

  resize(w, h) { this.cv.width = Math.max(1, Math.round(w)); this.cv.height = Math.max(1, Math.round(h)); this.dirty = true; this._sizeLens(); }

  // Nube de agua, nieve o polvo en un punto del mundo. size: diámetro inicial en metros
  puff(x, y, z, vx, vy, vz, size = 1.5) {
    const i = this.pn++ % NP;
    this.pp[i * 3] = x; this.pp[i * 3 + 1] = y; this.pp[i * 3 + 2] = z;
    this.pv[i * 3] = vx; this.pv[i * 3 + 1] = vy; this.pv[i * 3 + 2] = vz; this.pl[i] = this.pm[i] = rnd(0.55, 1.0);
    this.puffGeo.attributes.aLife.array[i * 2 + 1] = size * rnd(0.7, 1.3);
  }

  // Salpicadura sobre la lente: 'w' agua, 'm' barro. side: -1 izquierda, 1 derecha, 0 toda la pantalla
  splash(kind, n, side = 0) {
    const w = this.cv.width, h = this.cv.height, k = h / 390;
    for (let q = 0; q < n && this.items.length < 240; q++) {
      const x = side ? (side < 0 ? rnd(0, 0.45) : rnd(0.55, 1)) * w : rnd(0, w), y = kind === 'm' ? rnd(0.3, 1) * h : rnd(0.05, 0.95) * h;
      const max = kind === 'm' ? rnd(3, 5.5) : rnd(1.2, 2.8);
      this.items.push({ k: kind, x, y, r: (kind === 'm' ? rnd(5, 22) : rnd(5, 19)) * k, vx: 0, vy: 0, life: max, max, rot: rnd(0, 6.28), v: (Math.random() * 2) | 0 });
    }
  }

  clearLens() { this.items.length = 0; this.mist = this.frost = this.film = 0; this.dirty = true; if (this.post) this.post.setLens(null); this.lensOn = false; }

  // Para pruebas: qué hay activo ahora mismo
  stat() { return { lensGpu: this.lensOn, grit3d: this.grit.visible, wetRoad: +roadWx.uWx.value.x.toFixed(2), lights: roadWx.uWxL.value.filter((l) => l.z > 0).length, lamps: +roadWx.uWxCam.value.w.toFixed(2) }; }

  // st: { rain, snow, dust, v (m/s), speedN (0..1), tun (0..1), lens (dibujar efectos de pantalla), ox, oy, oz, fog (THREE.Color) }
  // y, opcionales: env (entorno actual), s y x del jugador, camX, cars (tráfico), brake, lamp (farolas encendidas 0..1)
  update(dt, st) {
    const out = 1 - st.tun, rain = st.rain * out, snow = st.snow * out, dust = st.dust * out, v = st.v, env = st.env || {};
    const cam = this.camera, aspect = cam.aspect || 2, bufH = this.renderer ? this.renderer.getDrawingBufferSize(V2).y : this.cv.height, px = 0.75 / Math.max(bufH, 1);
    const night = env.night || 0, lum = clamp(0.2126 * st.fog.r + 0.7152 * st.fog.g + 0.0722 * st.fog.b, 0.02, 1);
    this.t += dt;
    // ── lluvia, nieve y polvo en 3D ──
    const gust = Math.sin(this.t * 0.7) * 1.2;
    this.rain.step(dt, rain > 0.02, 1.6 + gust, -19, v * 0.92 + 2, 0.25 + 0.75 * rain, 0.62 * clamp(rain * 1.5, 0, 1), this.t, aspect, px * 1.35);
    this.rain.u.uCol.value.copy(st.fog).lerp(WHITE, 0.55).multiplyScalar(1.15 + night * 0.9);
    this.snow.step(dt, snow > 0.02, 0.5 + gust * 0.5, -1.9, v * 0.85 + 1, 0.2 + 0.8 * snow, 0.92 * clamp(snow * 1.5, 0, 1), this.t, aspect, px * 1.6);
    this.snow.u.uCol.value.copy(st.fog).lerp(WHITE, 0.8).multiplyScalar(1.2);
    this.dust.step(dt, dust > 0.02, 3.5, 0, v * 0.8 + 3, dust, 0.12 * clamp(dust, 0, 1), this.t, aspect, px);
    this.dust.u.uCol.value.copy(st.fog);
    this.grit.step(dt, dust > 0.02, 10 + gust * 2, -0.4, v * 0.9 + 4, dust, 0.42 * clamp(dust, 0, 1), this.t, aspect, px);
    this.grit.u.uCol.value.copy(st.fog).multiplyScalar(0.8);
    // ── rociones ──
    const pa = this.puffGeo.attributes.position.array, pl = this.puffGeo.attributes.aLife.array; let alive = 0;
    for (let i = 0; i < NP; i++) {
      const o = i * 3;
      if (this.pl[i] > 0) {
        this.pl[i] -= dt; this.pv[o + 1] -= 2.2 * dt; this.pv[o] *= 1 - 1.2 * dt; this.pv[o + 2] *= 1 - 1.2 * dt;
        for (let q = 0; q < 3; q++) this.pp[o + q] += this.pv[o + q] * dt;
        pa[o] = this.pp[o] - st.ox; pa[o + 1] = this.pp[o + 1] - st.oy; pa[o + 2] = this.pp[o + 2] - st.oz; pl[i * 2] = Math.max(0, this.pl[i] / this.pm[i]); alive++;
      } else { pa[o + 1] = -9999; pl[i * 2] = 0; }
    }
    this.puffs.visible = alive > 0;
    if (alive) {
      this.puffGeo.attributes.position.needsUpdate = true; this.puffGeo.attributes.aLife.needsUpdate = true;
      this.puffU.uCol.value.copy(st.fog).lerp(WHITE, (dust > 0.3 ? 0.12 : 0.5) * (1 - 0.8 * night)).multiplyScalar(1 + night * 0.6);
      this.puffU.uAlpha.value = dust > 0.3 ? 0.3 : snow > 0.3 ? 0.3 : 0.26; this.puffU.uScale.value = bufH * 0.5 * cam.projectionMatrix.elements[5];
    }
    // ── calzada ──
    const wet = (env.wet != null ? env.wet : Math.max(st.rain, st.snow * 0.3)) * out, U = roadWx;
    U.uWx.value.set(wet, (env.snowRoad != null ? env.snowRoad : st.snow * 0.6) * out, dust, this.t % 600);
    const camX = st.camX || 0, cs = (st.s || 0) - 6.5, L = U.uWxL.value;
    U.uWxCam.value.set(camX, 2.1, ((cs % 40) + 40) % 40, wet > 0.05 ? (st.lamp != null ? st.lamp : night) * out : 0);
    let n = 0;
    if (wet > 0.05 && st.s != null) {
      L[n++].set(st.x || 0, 4.6, (st.brake ? 1.2 : 0.22 + 0.45 * night) * (st.tail === 0 ? 0 : 1), 0.75);
      if (st.cars) for (const t of st.cars) {
        if (n >= NL) break;
        const d = t.s - cs - t.L / 2;
        if (t.on && d > 9 && d < 150) L[n++].set(t.x, d, (0.3 + 0.75 * night) * (1 - d / 170), 0.8);
      }
    }
    for (; n < NL; n++) L[n].set(0, 50, 0, 1);
    // la niebla y la lluvia de noche agrandan el halo de las luces
    if (this.post) this.post.bloomK = 1 + clamp(1 - (env.fogNear != null ? env.fogNear : 200) / 90, 0, 1) * 0.7 * out + rain * night * 0.35;
    // al seguir de cerca a otro coche sobre mojado, su rocío llega a la lente
    let spray = 0;
    if (wet > 0.3 && st.cars && st.s != null && v > 12) for (const t of st.cars) { const d = t.s - st.s; if (t.on && d > 0 && d < 34 && Math.abs(t.x - (st.x || 0)) < 3) spray = Math.max(spray, (1 - d / 34) * (t.truck ? 1.6 : 1)); }
    this._lens(dt, st, rain, snow, dust, spray * wet, lum);
  }

  _lens(dt, st, rain, snow, dust, spray, lum) {
    const g = this.g, w = this.cv.width, h = this.cv.height, on = st.lens, sp = clamp(st.speedN, 0, 1.2), it = this.items, K = h / 390;
    const fx = w * 0.5, fy = h * 0.42, gpu = !!this.post;
    if (on && dt > 0) {
      // aparición de gotas, copos y motas según el clima y la velocidad
      const spawn = (k, rate, cap, make) => { this.acc[k] += rate * dt; while (this.acc[k] >= 1) { this.acc[k]--; if (it.length < cap) it.push(make()); } };
      spawn('w', rain * (8 + 52 * sp) + spray * 46, 190, () => { const max = rnd(1.4, 3.6); return { k: 'w', x: rnd(0, w), y: rnd(0, h), r: (4 + Math.pow(Math.random(), 2.4) * 20) * K, life: max, max, vx: 0, vy: 0, rot: 0, v: 0, tr: 0 }; });
      // gotitas finas que se quedan pegadas: son las que dan el aspecto de cristal mojado
      spawn('mi', rain * 34 + spray * 30, 300, () => { const max = rnd(2.5, 6) * (1 - 0.45 * sp); return { k: 'w', mi: 1, x: rnd(0, w), y: rnd(0, h), r: rnd(1.6, 4.4) * K, life: max, max, vx: 0, vy: 0, rot: 0, v: 0, tr: 0 }; });
      spawn('s', snow * (5 + 22 * sp), 260, () => { const max = rnd(1.4, 2.8); return { k: 's', x: rnd(0, w), y: rnd(0, h), r: rnd(4, 16) * K, life: max, max, vx: 0, vy: 0, rot: 0, v: 0, tr: 0 }; });
      spawn('d', dust * (4 + 16 * sp), 280, () => { const max = rnd(5, 10); return { k: 'd', x: rnd(0, w), y: rnd(0, h), r: rnd(2, 9) * K, life: max, max, vx: 0, vy: 0, rot: rnd(0, 6.28), v: (Math.random() * 3) | 0 }; });
    }
    const hide = on ? 1 : 0;
    this.mist = damp(this.mist, hide * clamp(Math.max(rain * 0.75, snow * 0.85) * (1 - 0.55 * sp), 0, 1), 0.6, dt);
    this.frost = damp(this.frost, hide * snow * 0.9, 0.35, dt);
    this.film = damp(this.film, hide * dust * 0.6, 0.4, dt);
    if (!on && it.length) for (const d of it) d.life = Math.min(d.life, 0.4);
    const solid = this.mist > 0.004 || this.frost > 0.004 || this.film > 0.004;
    if (!it.length && !solid) {
      if (this.dirty) { g.clearRect(0, 0, w, h); this.dirty = false; }
      if (this.lensOn) { this.post.setLens(null); this.lensOn = false; }
      return;
    }
    g.clearRect(0, 0, w, h); this.dirty = true;
    if (this.mist > 0.004) { g.globalAlpha = this.mist * 0.62; g.drawImage(this.sMist, 0, 0, w, h); }
    if (this.frost > 0.004) { g.globalAlpha = Math.min(1, this.frost * 1.05); g.drawImage(this.sFrost, 0, 0, w, h); }
    if (this.film > 0.004) { g.globalAlpha = this.film * 0.62; g.drawImage(this.sFilm, 0, 0, w, h); }
    const A = this.lA, B = this.lB; let ni = 0;
    const inst = (x, y, rx, ry, rot, a, kind, zoom) => { if (ni >= NLENS) return; const o = ni++ * 4; A[o] = x; A[o + 1] = y; A[o + 2] = rx; A[o + 3] = ry; B[o] = rot; B[o + 1] = a; B[o + 2] = kind; B[o + 3] = zoom; };
    const dry = st.tun > 0.5 ? 3 : 1;            // en túnel el aire seca la lente
    for (let i = it.length - 1; i >= 0; i--) {
      const d = it[i];
      d.life -= dt * (d.k === 'w' ? dry : 1);
      if (d.life <= 0 || d.x < -60 || d.x > w + 60 || d.y < -60 || d.y > h + 80) { it.splice(i, 1); continue; }
      const f = d.life / d.max, a = clamp(f * 3, 0, 1) * clamp((1 - f) * 12, 0, 1);
      if (d.k === 'w' || (d.k === 's' && f < 0.5)) {
        // el viento empuja la gota desde el centro hacia fuera; parada, resbala hacia abajo a tirones
        const dx = d.x - fx, dy = d.y - fy, l = Math.hypot(dx, dy) || 1, rr = d.r / K, r = d.k === 's' ? d.r * 0.55 : d.r;
        const k = (24 + 200 * sp) * sp * (rr / 9) * K * (d.mi ? 0.3 : 1), slip = d.mi ? 0 : (1 - sp) * 30 * (rr / 9) * K * (0.35 + 0.65 * Math.max(0, Math.sin(this.t * 2.3 + d.max * 9)));
        d.vx = damp(d.vx, dx / l * k, 5, dt); d.vy = damp(d.vy, dy / l * k + slip, 5, dt);
        d.x += d.vx * dt; d.y += d.vy * dt;
        const vl = Math.hypot(d.vx, d.vy), rot = vl > 6 ? Math.atan2(-d.vx, d.vy) : 0, st1 = Math.min(1.9, 1 + vl / (260 * K));
        // de vez en cuando la gota que resbala deja una gotita atrás
        if (!d.mi && vl > 14 * K && (d.tr += vl * dt) > 26 * K && it.length < 300) { d.tr = 0; const max = rnd(1.5, 3); it.push({ k: 'w', mi: 1, x: d.x - d.vx / vl * r * 1.3, y: d.y - d.vy / vl * r * 1.3, r: Math.max(1.4 * K, r * rnd(0.16, 0.3)), life: max * 0.9, max, vx: 0, vy: 0, rot: 0, v: 0, tr: 0 }); }
        if (gpu) {
          if (vl > 20 * K && !d.mi) { const tl = Math.min(r * 7, vl * 0.16); inst(d.x - d.vx / vl * tl, d.y - d.vy / vl * tl, r * 0.5, tl, rot, a * 0.75, 1, 0); }
          inst(d.x, d.y, r / Math.sqrt(st1), r * st1, rot, a, 0, d.mi ? 2.2 : 3.6 + 26 * K / r);
        } else {
          if (vl > 24 * K) {
            const t = Math.min(0.16, 46 / vl);
            g.globalAlpha = a * 0.16; g.strokeStyle = '#e6eef6'; g.lineWidth = r * 0.7; g.lineCap = 'round';
            g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.vx * t, d.y - d.vy * t); g.stroke();
          }
          g.globalAlpha = a; g.drawImage(this.sDrop, d.x - r, d.y - r, r * 2, r * 2);
        }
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
    if (gpu) {
      if (ni > 0) {
        const r = this.renderer, geo = this.lensGeo;
        geo.instanceCount = ni; geo.attributes.iA.needsUpdate = true; geo.attributes.iB.needsUpdate = true;
        this.lensU.uRes.value.set(w, h);
        const prev = r.getRenderTarget(), pc = r.getClearColor(this._c).getHex(), pa = r.getClearAlpha();
        r.setRenderTarget(this.lensRT); r.setClearColor(this.clearCol, 0); r.clear(true, false, false); r.render(this.lensScene, this.lensCam);
        r.setRenderTarget(prev); r.setClearColor(pc, pa);
        this.post.setLens(this.lensRT.texture, this.bias, 0.35 + lum * 1.4); this.lensOn = true;
      } else if (this.lensOn) { this.post.setLens(null); this.lensOn = false; }
    }
  }
}
const V2 = new THREE.Vector2();
