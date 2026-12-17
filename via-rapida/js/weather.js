// Clima: lluvia, nieve y polvo en 3D alrededor de la cámara, rociones tras los coches,
// calzada mojada/nevada/con arena (parche del sombreador de la calzada) y efectos sobre la
// «lente»: gotas que refractan la imagen y resbalan, regueros, nieve que se pega, se derrite y
// se acumula, vaho, escarcha, motas de polvo y salpicones de barro que chorrean y se secan.
// El agua de la lente se pinta en un mapa de refracción que usa el posprocesado (post.js) y lo
// que tapa (barro, nieve, escarcha…) lo dibuja la GPU encima de la imagen final. Sin posprocesado
// (?fx=0 o calidad baja) todo va en la propia escena, pegado a la cámara. El lienzo 2D no se usa.
import * as THREE from '../vendor/three.min.js';
import { clamp, damp, smooth, vnoise, fbm } from './util.js';
import { ROAD_HALF, LANE_W, LANES } from './config.js';
import { ROAD_TEX_LEN } from './textures.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const WHITE = new THREE.Color(0xffffff);
const NP = 360;          // rociones
const NLENS = 360;       // gotas y regueros que caben en el mapa de la lente
const NL = 6;            // luces que se reflejan en el asfalto mojado (pilotos)
const NOV = 1024;        // manchas que caben en la capa de suciedad de la lente
const NMUD = 22;         // salpicones de barro a la vez; si llegan más, los viejos se desprenden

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

// ───────── Lo que se pega a la lente y tapa (barro, nieve, polvo, escarcha): se dibuja con la GPU sobre la imagen final ─────────
// Manchas sueltas. iA = x, y, semiancho, semialto (px, y hacia abajo) · iB = giro, opacidad, tipo, parámetro · iC = color y brillo.
// Tipo < 100: celda del atlas (parámetro = cuánto se ha deshecho) · 100: reguero (parámetro = opacidad de la cola) · 101: gota de agua.
const OV_VS = `
  attribute vec4 iA, iB, iC; uniform vec2 uRes;
  varying vec2 vQ, vUv; varying vec4 vB, vC;
  void main() {
    vQ = position.xy; vB = iB; vC = iC;
    float c = cos(iB.x), s = sin(iB.x), k = iB.z;
    vec2 p = iA.xy + vec2(c, s) * vQ.x * iA.z + vec2(-s, c) * vQ.y * iA.w;
    vec3 cell = k < 7.5 ? vec3(mod(k, 4.0) * 128.0, floor(k / 4.0) * 128.0, 128.0) : vec3(mod(k - 8.0, 8.0) * 64.0, 256.0 + floor((k - 8.0) / 8.0) * 64.0, 64.0);
    vUv = (cell.xy + (vQ * 0.5 + 0.5) * cell.z) / 512.0;
    gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
  }`;
const OV_FS = `
  uniform sampler2D tAtlas; uniform vec3 uAmb, uSpec;
  varying vec2 vQ, vUv; varying vec4 vB, vC;
  void main() {
    vec3 col; float al;
    if (vB.z < 99.5) {
      // mancha con relieve: la ilumina la luz de la escena y, mojada, brilla; al deshacerse desaparece antes lo fino
      vec4 t = texture2D(tAtlas, vUv);
      al = t.a * smoothstep(vB.w - 0.14, vB.w + 0.02, t.b);
      col = vC.rgb * (0.45 + 0.85 * t.r) * mix(1.22 - 0.36 * t.b, 1.0, vC.a) * uAmb + uSpec * t.g * vC.a;
    } else if (vB.z < 100.5) {
      // reguero: lámina fina con vetas, más tenue hacia la cola
      float ax = abs(vQ.x), ty = vQ.y * 0.5 + 0.5;
      al = smoothstep(1.0, 0.3, ax) * smoothstep(0.0, 0.12, ty) * smoothstep(1.0, 0.86, ty) * mix(vB.w, 1.0, ty * ty) * (0.78 + 0.22 * sin(vQ.x * 6.5 + vC.a * 37.0));
      col = vC.rgb * uAmb;
    } else {
      // gota de agua cuando no hay posprocesado que refracte: borde oscuro, la escena invertida (claro abajo) y un brillo
      float r = length(vQ), t = clamp(vQ.y * 0.55 + 0.5, 0.0, 1.0);
      float ab = smoothstep(0.9, 0.82, r) * mix(mix(0.3, 0.1, smoothstep(0.0, 0.55, t)), 0.42, smoothstep(0.55, 1.0, t));
      col = mix(vec3(0.12, 0.14, 0.17), vec3(0.9, 0.94, 0.98), smoothstep(0.1, 0.8, t)) * uAmb * ab; al = ab;
      float ar = 0.45 * smoothstep(0.5, 0.86, r) * smoothstep(1.0, 0.9, r);
      col = col * (1.0 - ar) + vec3(0.04, 0.055, 0.08) * uAmb * ar; al += ar * (1.0 - al);
      float ah = 0.8 * smoothstep(0.2, 0.06, length((vQ - vec2(-0.32, -0.42)) * vec2(1.0, 1.5)));
      col = col * (1.0 - ah) + uSpec * ah; al += ah * (1.0 - al);
      gl_FragColor = vec4(col, al) * vB.y; return;
    }
    al *= vB.y;
    gl_FragColor = vec4(col * al, al);
  }`;
// Velo de los bordes: vaho, polvo fino, escarcha que crece y aguanieve que se acumula. uVeil = vaho, escarcha, polvo, aguanieve.
const VEIL_VS = 'varying vec2 vUv; void main() { vUv = position.xy; gl_Position = vec4(position.x * 2.0 - 1.0, 1.0 - position.y * 2.0, 0.0, 1.0); }';
const VEIL_FS = `
  uniform sampler2D tVeil, tFrost; uniform vec4 uVeil; uniform vec3 uAmb, uSpec; uniform float uAspect;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec4 t = texture2D(tVeil, vUv);
    // superelipse centrada: vale 0 en el hueco del centro (que no se dibuja) y crece hacia los bordes
    vec2 q = (vUv - vec2(0.5, 0.43)) / 0.23; q *= q;
    float g = smoothstep(1.19, 3.2, pow(dot(q, q), 0.25));
    float ed = min(min(vUv.x, 1.0 - vUv.x) * uAspect, min(vUv.y, 1.0 - vUv.y));      // distancia al borde, en alturas de pantalla
    vec3 c = vec3(0.0); float a = 0.0, al;
    // vaho
    al = uVeil.x * 0.62 * clamp(g * (0.7 + 0.6 * t.b), 0.0, 1.0);
    c = vec3(0.84, 0.88, 0.91) * al; a = al;
    // polvo fino
    al = uVeil.z * 0.62 * clamp(g * 0.9 * (0.6 + 0.8 * t.b) + 0.12 * t.b * g, 0.0, 1.0);
    c = c * (1.0 - al) + vec3(0.69, 0.53, 0.33) * al; a += al * (1.0 - a);
    if (uVeil.y > 0.004) {
      // escarcha: plumas de hielo que avanzan desde el borde (la textura guarda cuándo llega cada punto) sobre hielo granulado
      vec2 f = texture2D(tFrost, vUv).rg; float gr = hash(floor(gl_FragCoord.xy * 0.7));
      float fern = smoothstep(uVeil.y + 0.02, uVeil.y - 0.1, f.r) * f.g;
      float rime = smoothstep(0.02 + 0.13 * uVeil.y, 0.0, ed + (t.b - 0.5) * 0.07) * (0.5 + 0.5 * gr) * min(uVeil.y * 3.0, 1.0);
      al = clamp(fern * (0.8 + 0.2 * gr) + rime * 0.55, 0.0, 0.92);
      vec3 fc = vec3(0.9, 0.95, 1.0) * (0.9 + 0.12 * fern) + uSpec * 0.4 * fern * step(0.94, gr);
      c = c * (1.0 - al) + fc * al; a += al * (1.0 - a);
    }
    if (uVeil.w > 0.004) {
      // aguanieve: va cubriendo desde abajo y las esquinas. El frente es agua con hielo, gris y translúcida; detrás, nieve blanca con grumos
      float th = uVeil.w - t.r, cov = smoothstep(0.0, 0.035, th), thick = smoothstep(0.02, 0.16, th), gr = hash(gl_FragCoord.xy);
      vec3 sc = mix(vec3(0.62, 0.68, 0.75), vec3(1.0), thick) * (0.84 + 0.2 * t.g + 0.1 * smoothstep(0.1, 0.3, th) - 0.12 * smoothstep(0.3, 0.9, th)) * (0.97 + 0.05 * gr);
      sc += uSpec * 0.4 * thick * step(0.985, gr);
      al = cov * mix(0.5, 0.98, thick);
      c = c * (1.0 - al) + sc * al; a += al * (1.0 - a);
    }
    gl_FragColor = vec4(c * uAmb, a);
  }`;

// Atlas de manchas (se genera una vez, sin imágenes). En cada celda: r = relieve iluminado desde arriba a la izquierda,
// g = brillos de mojado o destellos de hielo, b = grosor (lo fino se deshace antes), a = cobertura.
// Celdas de 128 px: 0–3 salpicón de barro con lóbulos, 4–7 pegote de nieve. De 64 px: 8–11 gota de barro,
// 12–15 cristal de nieve, 16–19 motas de polvo, 20–23 rociada de gotitas.
const AT = 512;
function lensAtlas() {
  const data = new Uint8Array(AT * AT * 4), R = Math.random;
  const origin = (cell) => (cell < 8 ? [(cell % 4) * 128, (cell >> 2) * 128, 128] : [((cell - 8) % 8) * 64, 256 + ((cell - 8) >> 3) * 64, 64]);
  // campo de «metabolas»: suma de discos suaves [x, y, radio, peso]
  const field = (S, discs) => {
    const f = new Float32Array(S * S);
    for (const [cx, cy, r, wt = 1] of discs) {
      const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(S - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(S - 1, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = ((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (r * r); if (d < 1) f[y * S + x] += wt * (1 - d) * (1 - d); }
    }
    return f;
  };
  // pasa un campo a una celda. o: thr y edge (umbral y suavidad del borde), hk (campo que hace falta para el grosor máximo), lump (grumos),
  // bump (relieve), amb (luz mínima), pow y spec (brillo), tk (peso del grosor al deshacerse), grain (borde granulado), spark (destellos sueltos)
  const put = (cell, f, o) => {
    const [ox, oy, S] = origin(cell), H = new Float32Array(S * S), sx = R() * 99, sy = R() * 99;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
      const v = f[i];
      if (v > o.thr - o.edge) H[i] = Math.pow(clamp((v - o.thr + o.edge) / o.hk, 0, 1), 0.6) * (1 + (fbm(x * 0.21 + sx, y * 0.21 + sy) - 0.5) * o.lump);
    }
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const i = y * S + x, cov = smooth(o.thr - o.edge, o.thr + o.edge, f[i]);
      if (cov <= 0) continue;
      let nx = (H[i - 1] - H[i + 1]) * o.bump, ny = (H[i - S] - H[i + S]) * o.bump; const nz = 1 / Math.hypot(nx, ny, 1); nx *= nz; ny *= nz;
      const diff = Math.max(0, -0.42 * nx - 0.62 * ny + 0.66 * nz), hl = Math.pow(Math.max(0, -0.231 * nx - 0.34 * ny + 0.911 * nz), o.pow) * o.spec;
      const h = Math.min(1, H[i]), n = fbm(x * 0.3 + sy, y * 0.3 + sx), p = ((oy + y) * AT + ox + x) * 4;
      data[p] = 255 * clamp(o.amb + (1 - o.amb) * diff, 0, 1);
      data[p + 1] = 255 * clamp(hl + (o.spark && R() > 0.92 ? o.spark * h : 0), 0, 1);
      data[p + 2] = 255 * clamp(0.07 + 0.83 * (h * o.tk + n * (1 - o.tk)), 0, 1);
      data[p + 3] = 255 * cov * (1 - (o.grain || 0) * R() * (1 - h));
    }
  };
  const MUDO = { thr: 0.5, edge: 0.07, hk: 1.3, lump: 0.5, bump: 5.5, amb: 0.12, pow: 26, spec: 1.5, tk: 0.6 };
  for (let v = 0; v < 4; v++) {
    // salpicón lanzado hacia abajo en la celda: cuerpo grueso e irregular, bultos alrededor y, por delante, dedos acabados en gota
    const cx = 64, cy = 50, ds = [];
    for (let k = 0; k < 8; k++) { const a = R() * 6.28, d = R(); ds.push([cx + Math.cos(a) * d * 11, cy + Math.sin(a) * d * 15, rnd(20, 28)]); }
    for (let k = 0, n = 5 + ((R() * 3) | 0), a0 = R() * 6.28; k < n; k++) { const a = a0 + (k + rnd(-0.3, 0.3)) * 6.283 / n, d = rnd(21, 29); ds.push([cx + Math.cos(a) * d * 0.9, cy + Math.sin(a) * d, rnd(9, 15)]); }
    for (let k = 0, n = 2 + ((R() * 3) | 0); k < n; k++) {
      const a = 1.571 + (n > 1 ? (k / (n - 1) - 0.5) * 1.5 : 0) + rnd(-0.2, 0.2), len = rnd(12, 38), steps = 2 + ((len / 6) | 0), r0 = rnd(10, 14);
      for (let q = 0; q <= steps; q++) { const t = q / steps, d = 20 + len * t; ds.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, r0 * (1 - 0.55 * t) * (q === steps ? rnd(1.15, 1.6) : 1)]); }
    }
    put(v, field(128, ds), MUDO);
    // gota suelta, algo alargada: gorda por delante (abajo en la celda) y con cola
    const hd = rnd(15, 19), g = [[32, 36, hd], [32 + rnd(-3, 3), 36 - rnd(7, 12), hd * rnd(0.6, 0.8)], [32 + rnd(-4, 4), 36 - rnd(14, 20), hd * rnd(0.35, 0.5)]];
    put(8 + v, field(64, g), { ...MUDO, hk: 1.0, bump: 4, lump: 0.25 });
    // rociada: gotitas en abanico desde arriba (de donde vienen) hacia abajo
    const sp = [];
    for (let k = 0, n = 14 + ((R() * 10) | 0); k < n; k++) { const y = 7 + 50 * Math.pow(R(), 0.8); sp.push([32 + rnd(-1, 1) * (3 + (y - 7) * 0.42), y, rnd(2.6, 6.2) * (1 - (y - 7) / 110)]); }
    put(20 + v, field(64, sp), { ...MUDO, hk: 0.5, bump: 3, lump: 0, edge: 0.12 });
    // motas de polvo: un puñado de puntos planos y traslúcidos
    const du = [];
    for (let k = 0, n = 7 + ((R() * 7) | 0); k < n; k++) { const a = R() * 6.28, d = Math.pow(R(), 0.7) * 19; du.push([32 + Math.cos(a) * d, 32 + Math.sin(a) * d, rnd(4, 11) * (1 - d / 34), rnd(0.5, 1)]); }
    put(16 + v, field(64, du), { thr: 0.3, edge: 0.28, hk: 2, lump: 0, bump: 0.6, amb: 0.75, pow: 1, spec: 0, tk: 0.5 });
    // pegote de nieve: grumos apelotonados, con cristalitos pegados al borde que lo hacen irregular y alguna miga suelta
    const c = 64, sn = [], ex = rnd(0.85, 1.25);
    for (let k = 0, n = 6 + ((R() * 5) | 0); k < n; k++) { const a = R() * 6.28, d = R() * 17; sn.push([c + Math.cos(a) * d * ex, c + Math.sin(a) * d / ex, rnd(14, 23)]); }
    for (let k = 0; k < 20; k++) { const a = R() * 6.28, d = rnd(19, 33); sn.push([c + Math.cos(a) * d * ex, c + Math.sin(a) * d / ex, rnd(5, 10), rnd(0.7, 1.3)]); }
    for (let k = 0; k < 5; k++) { const a = R() * 6.28, d = rnd(38, 50); sn.push([c + Math.cos(a) * d * ex, c + Math.sin(a) * d / ex, rnd(3, 5.5)]); }
    put(4 + v, field(128, sn), { thr: 0.42, edge: 0.16, hk: 1.6, lump: 0.7, bump: 2.6, amb: 0.5, pow: 1, spec: 0, tk: 0.8, grain: 0.5, spark: 0.9 });
  }
  // cristales de nieve: estrellas de seis brazos con ramitas, enteras o rotas, dibujadas con líneas
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.strokeStyle = '#fff'; g.lineCap = 'round';
  for (let v = 0; v < 4; v++) {
    const cx = v * 64 + 32, cy = 32, arms = v === 3 ? 4 : 6, a0 = R() * 1.05, L = rnd(20, 25);
    for (let k = 0; k < arms; k++) {
      const a = a0 + k * 1.0472, l = L * (v >= 2 ? rnd(0.45, 1) : rnd(0.85, 1)), ca = Math.cos(a), sa = Math.sin(a);
      g.lineWidth = 2.6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + ca * l, cy + sa * l); g.stroke();
      g.lineWidth = 1.7;
      for (let b = 1; b <= 3; b++) for (const s of [-1, 1]) {
        const t = b / 3.6, bl = l * (v === 1 ? 0.2 : 0.34) * (1.15 - t), bx = cx + ca * l * t, by = cy + sa * l * t;
        g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + s * 1.0472) * bl, by + Math.sin(a + s * 1.0472) * bl); g.stroke();
      }
    }
    if (v === 1) { g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(cx + Math.cos(a0 + k * 1.0472) * L * 0.42, cy + Math.sin(a0 + k * 1.0472) * L * 0.42); g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 3.4, 0, 7); g.fill();
  }
  const px = g.getImageData(0, 0, 256, 64).data;
  for (let v = 0; v < 4; v++) {
    const [ox, oy] = origin(12 + v);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const a = px[(y * 256 + v * 64 + x) * 4 + 3], p = ((oy + y) * AT + ox + x) * 4;
      if (!a) continue;
      data[p] = 215; data[p + 1] = a * 0.55; data[p + 2] = 255 * clamp(0.9 - Math.hypot(x - 32, y - 32) / 34, 0.07, 0.9); data[p + 3] = a;
    }
  }
  const tex = new THREE.DataTexture(data, AT, AT, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}
// Velo de los bordes (256×128): r = orden en que el aguanieve va cubriendo (0 lo primero, 1 nunca), g = grumos de su superficie, b = nubes del vaho y del polvo
function veilTexture() {
  const W = 256, H = 128, data = new Uint8Array(W * H * 4);
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p += 4) {
    const u = (x + 0.5) / W, v = (y + 0.5) / H, e = Math.abs(u * 2 - 1), ed = Math.min(u, 1 - u);
    // abajo, más alto hacia las esquinas; una franja estrecha en los lados y montoncitos en las esquinas de arriba, que llegan más tarde
    let T = (1 - v) / (0.065 + 0.15 * Math.pow(e, 2.4));
    T = Math.min(T, 0.3 + ed / 0.028 / (0.15 + 0.85 * v * v), 0.52 + Math.hypot(ed * 2.1, v) / 0.2);
    const n = fbm(u * 13, v * 6.5);
    T = T * (0.7 + 0.6 * n) + (n - 0.5) * 0.36;
    data[p] = 255 * clamp(T, 0, 1); data[p + 1] = 255 * fbm(u * 26 + 11, v * 13 + 3); data[p + 2] = 255 * fbm(u * 7 + 40, v * 3.5 + 7); data[p + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}
// Escarcha (1024×512): r = cuándo alcanza el hielo cada punto (0 pronto, 1 nunca), g = cuánto blanquea. Son plumas de hielo que nacen
// en los bordes: un tallo curvo con ramas a 60° a los dos lados (más largas hacia el medio) y barbas en cada rama, sobre una lámina fina.
function frostTexture() {
  const W = 1024, H = 512, NQ = 32;
  const mk = (bg) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.lineCap = 'round'; return g; };
  const go = mk('#fff'), gi = mk('#000'), grey = (v) => { v = Math.round(clamp(v, 0, 1) * 255); return `rgb(${v},${v},${v})`; };
  go.globalCompositeOperation = 'darken'; gi.globalCompositeOperation = 'lighten';
  const bk = Array.from({ length: NQ * 3 }, () => []);      // tramos agrupados por momento de llegada y grosor, para trazarlos de una vez
  const seg = (x0, y0, x1, y1, t, d) => bk[clamp((t * NQ) | 0, 0, NQ - 1) * 3 + d].push(x0, y0, x1, y1);
  const fern = (x, y, a, len, t0, dt) => {
    const n = Math.max(5, (len / 6) | 0), bend = rnd(-0.7, 0.7) / n, sl = len / n, x0 = x, y0 = y, L = [], Rr = [];
    for (let k = 0; k < n; k++) {
      const f = (k + 1) / n, x1 = x + Math.cos(a) * sl, y1 = y + Math.sin(a) * sl, t = t0 + dt * f;
      seg(x, y, x1, y1, t, 0);
      x = x1; y = y1; a += bend;
      // ramas: las más largas en la base (el borde de la pantalla) y cada vez más cortas hacia la punta, como una hoja de helecho
      const bl = len * 0.4 * Math.pow(1 - f, 0.75);
      for (const s of [-1, 1]) {
        const l = bl * rnd(0.7, 1.1), b = a + s * (1.047 + rnd(-0.09, 0.09)), cb = Math.cos(b), sb = Math.sin(b), tb = dt * l / len * 1.3;
        (s < 0 ? L : Rr).push(x + cb * l, y + sb * l);
        if (l < 4) continue;
        seg(x, y, x + cb * l, y + sb * l, t + tb * 0.5, 1);
        for (let q = 4; q < l - 3; q += 4.5) { const c = b - s * 1.047, ql = (l - q) * 0.55; seg(x + cb * q, y + sb * q, x + cb * q + Math.cos(c) * ql, y + sb * q + Math.sin(c) * ql, t + tb * (0.5 + q / l), 2); }
      }
    }
    // lámina de hielo entre las ramas: llega algo después que ellas y blanquea poco
    const gr = go.createLinearGradient(x0, y0, x, y); gr.addColorStop(0, grey(t0 + 0.05)); gr.addColorStop(1, grey(t0 + dt + 0.12));
    for (const g of [go, gi]) {
      g.fillStyle = g === go ? gr : grey(rnd(0.14, 0.3)); g.beginPath(); g.moveTo(x0, y0);
      for (let k = 0; k < L.length; k += 2) g.lineTo(L[k], L[k + 1]);
      g.lineTo(x, y);
      for (let k = Rr.length - 2; k >= 0; k -= 2) g.lineTo(Rr[k], Rr[k + 1]);
      g.fill();
    }
  };
  for (let k = 0; k < 92; k++) {
    // raíz en el perímetro, apuntando hacia dentro; las de arriba y abajo son más cortas para no tapar el centro
    const side = k % 4, f = (Math.floor(k / 4) + rnd(0, 1)) / 23, horiz = side < 2, corner = Math.pow(Math.abs(f * 2 - 1), 1.5);
    const x = horiz ? (side ? W + 6 : -6) : f * W, y = horiz ? f * H : (side === 2 ? -6 : H + 6);
    const a = (horiz ? (side ? Math.PI : 0) : (side === 2 ? 1 : -1) * Math.PI / 2) + rnd(-0.75, 0.75);
    const len = (horiz ? rnd(50, 150) : rnd(36, 92)) * (0.65 + 0.55 * corner) * (k % 3 ? 1 : 0.55);
    fern(x, y, a, len, rnd(0.02, 0.32), 0.22 + len / 150 * 0.4);
  }
  bk.forEach((b, i) => {
    if (!b.length) return;
    for (const g of [go, gi]) {
      g.strokeStyle = g === go ? grey((((i / 3) | 0) + 0.5) / NQ * 0.94) : grey([1, 0.8, 0.6][i % 3]); g.lineWidth = [2.2, 1.4, 1][i % 3]; g.beginPath();
      for (let k = 0; k < b.length; k += 4) { g.moveTo(b[k], b[k + 1]); g.lineTo(b[k + 2], b[k + 3]); }
      g.stroke();
    }
  });
  const po = go.getImageData(0, 0, W, H).data, pi = gi.getImageData(0, 0, W, H).data, data = new Uint8Array(W * H * 2);
  for (let i = 0; i < W * H; i++) { data[i * 2] = po[i * 4]; data[i * 2 + 1] = pi[i * 4]; }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGFormat);
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}

// barro según el terreno, en valores de pantalla: [mojado, seco]. 0 tierra (lluvia), 1 arena rojiza (desierto), 2 gris de nieve sucia
const MUD = [
  [[0.17, 0.11, 0.06], [0.5, 0.39, 0.27]],
  [[0.47, 0.23, 0.09], [0.77, 0.56, 0.33]],
  [[0.27, 0.25, 0.23], [0.56, 0.54, 0.51]],
];
const GROUND = { tierra: 0, arena: 1, nieve: 2 };
const TUNNEL_LIGHT = new THREE.Color(0.6, 0.45, 0.27), GREY = new THREE.Color();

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

    // ── lente ──
    // El lienzo 2D ya no se usa (todo lo de la lente lo dibuja la GPU): se deja en 1×1 para que no ocupe memoria ni haya que componerlo.
    this.w = 844; this.h = 390;
    if (canvas) { this.w = canvas.width || 844; this.h = canvas.height || 390; canvas.width = canvas.height = 1; }
    this.items = [];            // { k: 'w' gota | 's' nieve pegada | 'd' mota de polvo, x, y, r, vx, vy, … }
    this.mud = [];              // salpicones de barro, del más viejo al más nuevo
    this.mist = 0; this.frost = 0; this.film = 0; this.slush = 0; this.acc = { w: 0, s: 0, d: 0, mi: 0 };
    this.env = {}; this.out = 1; this.rainNow = 0;
    this.post = null; this.renderer = null; this.lensOn = false; this.lensRT = null; this.lensMesh = null; this.bias = 0;
    this.amb = new THREE.Color(1, 1, 1); this.spec = new THREE.Color(1, 1, 1);
    // capa de suciedad: un velo para los bordes (con un hueco en el centro, que nunca se tapa) y las manchas sueltas
    const ring = new THREE.BufferGeometry(), X = [0, 0.27, 0.73, 1], Y = [0, 0.2, 0.66, 1], pos = [], idx = [];
    for (const y of Y) for (const x of X) pos.push(x, y, 0);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { if (i === 1 && j === 1) continue; const a = j * 4 + i; idx.push(a, a + 1, a + 5, a, a + 5, a + 4); }
    ring.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); ring.setIndex(idx);
    const om = (vertexShader, fragmentShader, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
    this.veilU = { tVeil: { value: veilTexture() }, tFrost: { value: frostTexture() }, uVeil: { value: new THREE.Vector4() }, uAmb: { value: this.amb }, uSpec: { value: this.spec }, uAspect: { value: 2 } };
    this.veil = new THREE.Mesh(ring, om(VEIL_VS, VEIL_FS, this.veilU));
    const ig = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2);
    ig.setAttribute('position', q.attributes.position); ig.setIndex(q.index);
    this.oA = new Float32Array(NOV * 4); this.oB = new Float32Array(NOV * 4); this.oC = new Float32Array(NOV * 4);
    for (const [n, a] of [['iA', this.oA], ['iB', this.oB], ['iC', this.oC]]) ig.setAttribute(n, new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage));
    ig.instanceCount = 0; this.ovGeo = ig;
    this.ovU = { tAtlas: { value: lensAtlas() }, uRes: { value: new THREE.Vector2(this.w, this.h) }, uAmb: { value: this.amb }, uSpec: { value: this.spec } };
    this.spots = new THREE.Mesh(ig, om(OV_VS, OV_FS, this.ovU));
    this.ov = new THREE.Object3D(); this.ov.visible = false; this.ovScene = new THREE.Scene(); this.ovScene.visible = false;
    let ro = 1000;
    for (const m of [this.veil, this.spots]) { m.frustumCulled = false; m.renderOrder = ro++; m.visible = false; this.ov.add(m); }
    camera.add(this.ov);       // sin posprocesado va con la escena, lo último; con él, link() la pasa a dibujarse tras el pase final
  }

  // Con posprocesado, el agua de la lente refracta la imagen (se pinta en un mapa que lee el pase final) y la suciedad se dibuja
  // después de ese pase; sin él (post = null), todo va en la propia escena. Se puede llamar las veces que haga falta para cambiar de modo.
  link(renderer, post) {
    post = post || null; this.renderer = renderer;
    if (this.post && this.post !== post) { this.post.setLens(null); if (this.post.setOverlay) this.post.setOverlay(null); this.post.bloomK = 1; }
    this.post = post; this.lensOn = false;
    if (post && post.setOverlay) { this.ovScene.add(this.ov); post.setOverlay(this.ovScene); } else this.camera.add(this.ov);
    if (!post) { if (this.lensRT) { this.lensRT.dispose(); this.lensRT = null; } return; }
    post.setLens(null);
    const type = post.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.bias = post.hdr ? 0 : 128 / 255;
    if (this.lensRT && this.lensRT.texture.type !== type) { this.lensRT.dispose(); this.lensRT = null; }
    if (!this.lensRT) this.lensRT = new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    if (!this.lensMesh) {
      const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2);
      g.setAttribute('position', q.attributes.position); g.setIndex(q.index);
      this.lA = new Float32Array(NLENS * 4); this.lB = new Float32Array(NLENS * 4);
      g.setAttribute('iA', new THREE.InstancedBufferAttribute(this.lA, 4).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('iB', new THREE.InstancedBufferAttribute(this.lB, 4).setUsage(THREE.DynamicDrawUsage));
      this.lensGeo = g;
      this.lensU = { uRes: { value: new THREE.Vector2(1, 1) }, uBias: { value: 0 } };
      this.lensMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.lensU, vertexShader: LENS_VS, fragmentShader: LENS_FS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      this.lensMesh.frustumCulled = false;
      this.lensScene = new THREE.Scene(); this.lensScene.add(this.lensMesh);
      this.lensCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.clearCol = new THREE.Color(); this._c = new THREE.Color();
    }
    this.lensU.uBias.value = this.bias; this.clearCol.setRGB(this.bias, this.bias, this.bias);
    this._sizeLens();
  }
  _sizeLens() {
    if (!this.lensRT || !this.renderer) return;
    const s = this.renderer.getDrawingBufferSize(V2);
    this.lensRT.setSize(Math.max(2, s.x >> 1), Math.max(2, s.y >> 1));
  }

  resize(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const kx = w / this.w, ky = h / this.h;
    if (kx !== 1 || ky !== 1) for (const d of this.items.concat(this.mud)) { d.x *= kx; d.y *= ky; }
    this.w = w; this.h = h; this._sizeLens();
  }

  // Nube de agua, nieve o polvo en un punto del mundo. size: diámetro inicial en metros
  puff(x, y, z, vx, vy, vz, size = 1.5) {
    const i = this.pn++ % NP;
    this.pp[i * 3] = x; this.pp[i * 3 + 1] = y; this.pp[i * 3 + 2] = z;
    this.pv[i * 3] = vx; this.pv[i * 3 + 1] = vy; this.pv[i * 3 + 2] = vz; this.pl[i] = this.pm[i] = rnd(0.55, 1.0);
    this.puffGeo.attributes.aLife.array[i * 2 + 1] = size * rnd(0.7, 1.3);
  }

  // Salpicadura sobre la lente. kind: 'w' agua · 'm' barro del terreno por el que se va (tierra con lluvia, arena rojiza en el
  // desierto, gris con nieve) · 'h' golpe: lo que haya en la calzada (agua sucia, arena o nieve; nada si está seca y limpia).
  // side: -1 izquierda, 1 derecha, 0 toda la pantalla. ground (opcional, para 'm'): 'tierra' | 'arena' | 'nieve' si se quiere forzar.
  splash(kind, n, side = 0, ground) {
    const w = this.w, h = this.h, K = h / 390, e = this.env, wet = (e.wet != null ? e.wet : Math.max(e.rain || 0, (e.snow || 0) * 0.3)) * this.out;
    const pal = ground in GROUND ? GROUND[ground] : (e.dust || 0) > 0.3 ? 1 : Math.max(e.snow || 0, e.snowRoad || 0) > 0.3 ? 2 : 0;
    if (kind === 'h') {
      if (wet > 0.4) this.splash('w', n, side);
      else if (Math.max(e.dust || 0, e.snow || 0) * this.out > 0.3) { this._mud(Math.ceil(n / 3), side, pal, 0); if (pal === 2) this._flakes(Math.ceil(n / 4), side); }
      return;
    }
    if (kind === 'm') {
      // un salpicón gordo por cada tres, y el resto gotas sueltas; con nieve salta también algún pegote blanco
      const big = Math.ceil(n / 3);
      this._mud(big, side, pal, 1); this._mud(n - big, side, pal, 0);
      if (pal === 2) this._flakes(big, side);
      return;
    }
    for (let q = 0; q < n && this.items.length < 240; q++) {
      const x = side ? (side < 0 ? rnd(0, 0.45) : rnd(0.55, 1)) * w : rnd(0, w), y = rnd(0.05, 0.95) * h, max = rnd(1.2, 2.8);
      this.items.push({ k: 'w', x, y, r: rnd(5, 19) * K, vx: 0, vy: 0, life: max, max, rot: 0, v: 0, tr: 0 });
    }
    // el agua que levanta un camión o un golpe viene sucia: deja además unas motas
    if (n >= 8 && wet > 0.3) this._mud(Math.round(n / 5), side, pal, 0);
  }
  // Barro: big = salpicón con lóbulos, gotas satélite lanzadas hacia donde iba y chorretones; si no, gotas sueltas
  _mud(n, side, pal, big) {
    const w = this.w, h = this.h, K = h / 390, mud = this.mud;
    const ox = (side ? (side < 0 ? 0.06 : 0.94) : 0.5) * w, oy = 1.15 * h;      // sale de la rueda de ese lado, por debajo de la pantalla
    for (let q = 0; q < n; q++) {
      let x = (side ? (side < 0 ? rnd(0.02, 0.42) : rnd(0.58, 0.98)) : rnd(0.02, 0.98)) * w;
      const y = (big ? rnd(0.16, 0.86) : rnd(0.1, 0.98)) * h;
      const r = (big ? (q === 0 && n > 1 ? rnd(40, 62) : 22 + 32 * Math.pow(Math.random(), 2)) : rnd(4, 13)) * K;
      if (big) {
        // lo gordo no cae en el centro, que es por donde se mira la carretera
        const ax = 0.2 * w + r * 0.6, ex = (x - 0.5 * w) / ax, ey = (y - 0.45 * h) / (0.27 * h + r * 0.6);
        if (ex * ex + ey * ey < 1) x = 0.5 * w + (side || (ex < 0 ? -1 : 1)) * ax * Math.sqrt(1 - ey * ey) * rnd(1, 1.3);
      }
      const a = Math.atan2(y - oy, x - ox) + rnd(-0.3, 0.3), ca = Math.cos(a), sa = Math.sin(a), sat = [], dr = [];
      const cell4 = () => (Math.random() * 4) | 0;
      for (let k = 0, ns = big ? 2 + cell4() : Math.random() < 0.3 ? 1 : 0; k < ns; k++) {
        const b = a + rnd(-0.6, 0.6) * (Math.random() < 0.2 ? 3 : 1), d = r * (big ? rnd(0.85, 1.9) : rnd(1.5, 3)), sr = r * (big ? rnd(0.09, 0.24) : rnd(0.3, 0.6));
        sat.push({ ox: Math.cos(b) * d, oy: Math.sin(b) * d, rx: sr, ry: sr * rnd(1.1, 2), rot: Math.atan2(-Math.cos(b), Math.sin(b)), cell: 8 + cell4() });
      }
      if (big) {
        sat.push({ ox: ca * r * 1.2, oy: sa * r * 1.2, rx: r * rnd(0.6, 0.9), ry: r * rnd(0.9, 1.3), rot: Math.atan2(-ca, sa), cell: 20 + cell4() });      // rociada fina por delante
        for (let k = 0, nd = (r > 34 * K ? 2 : 1) + (Math.random() < 0.35 ? 1 : 0) - (r < 22 * K && Math.random() < 0.5 ? 1 : 0); k < nd; k++)
          dr.push({ ox: rnd(-0.25, 0.25) * r, oy: r * rnd(0, 0.2), len: r * rnd(0.9, 2.4), tau: rnd(0.9, 2), w: r * rnd(0.06, 0.11), t0: rnd(0.15, 1.3), l: 0, dx: 0, dy: 1, set: 0, cell: 8 + cell4() });
      }
      mud.push({ x, y, r, rot: Math.atan2(-ca, sa) + (big ? rnd(-0.4, 0.4) : 0), cell: big ? cell4() : (Math.random() < 0.25 ? 20 : 8) + cell4(), pal, big, age: 0,
        wet: big ? rnd(1.6, 2.8) : rnd(0.6, 1.4), dry: big ? rnd(2, 3) : rnd(1.2, 2), hold: big ? rnd(1.5, 3.5) : rnd(0.8, 2), w0: rnd(0.7, 1.5), dq: 0, er: 0, kill: 0, sat, dr });
    }
    // tope: si hay demasiado, lo más viejo se desprende ya
    let live = 0; for (const d of mud) if (!d.kill) live++;
    for (let k = 0; live > NMUD && k < mud.length; k++) if (!mud[k].kill) { mud[k].kill = 1; live--; }
  }
  // pegotes de nieve que saltan con la salpicadura
  _flakes(n, side) {
    const w = this.w, h = this.h, K = h / 390;
    for (let q = 0; q < n && this.items.length < 260; q++) {
      const x = (side ? (side < 0 ? rnd(0.02, 0.45) : rnd(0.55, 0.98)) : rnd(0.02, 0.98)) * w, r = rnd(5, 13) * K;
      this.items.push({ k: 's', x, y: rnd(0.3, 1) * h, r, cell: 4 + ((Math.random() * 4) | 0), rot: rnd(0, 6.28), age: 0, hold: rnd(0.8, 2), mt: rnd(1.8, 3.2), melt: 0, vx: 0, vy: 0, max: Math.random(), bead: 0 });
    }
  }

  clearLens() {
    this.items.length = 0; this.mud.length = 0; this.mist = this.frost = this.film = this.slush = 0;
    if (this.post) this.post.setLens(null);
    this.lensOn = false; this.ov.visible = this.ovScene.visible = false;
  }

  // Para pruebas: qué hay activo ahora mismo
  stat() {
    return { lensGpu: this.lensOn, grit3d: this.grit.visible, wetRoad: +roadWx.uWx.value.x.toFixed(2), lights: roadWx.uWxL.value.filter((l) => l.z > 0).length, lamps: +roadWx.uWxCam.value.w.toFixed(2),
      post: !!this.post, items: this.items.length, mud: this.mud.length, spots: this.ovGeo.instanceCount, veil: this.veil.visible, mist: +this.mist.toFixed(2), frost: +this.frost.toFixed(2), film: +this.film.toFixed(2), slush: +this.slush.toFixed(2) };
  }

  // st: { rain, snow, dust, v (m/s), speedN (0..1), tun (0..1), lens (dibujar efectos de pantalla), ox, oy, oz, fog (THREE.Color) }
  // y, opcionales: env (entorno actual), s y x del jugador, camX, cars (tráfico), brake, lamp (farolas encendidas 0..1)
  update(dt, st) {
    const out = 1 - st.tun, rain = st.rain * out, snow = st.snow * out, dust = st.dust * out, v = st.v, env = st.env || {};
    const cam = this.camera, aspect = cam.aspect || 2, bufH = this.renderer ? this.renderer.getDrawingBufferSize(V2).y : this.h, px = 0.75 / Math.max(bufH, 1);
    const night = env.night || 0, lum = clamp(0.2126 * st.fog.r + 0.7152 * st.fog.g + 0.0722 * st.fog.b, 0.02, 1);
    this.t += dt; this.env = env; this.out = out; this.rainNow = rain;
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
      this.puffU.uAlpha.value = dust > 0.3 ? 0.3 : snow > 0.3 ? 0.3 : 0.26;
      if (st.trail) { this.puffU.uCol.value.copy(st.trail).multiplyScalar((0.5 + 0.6 * lum) * (1 - 0.5 * night)).lerp(st.fog, 0.15); this.puffU.uAlpha.value = 0.36; }      // pista de tierra o nieve: la nube tiene el color del firme this.puffU.uScale.value = bufH * 0.5 * cam.projectionMatrix.elements[5];
    }
    // ── calzada ──
    const wet = (env.wet != null ? env.wet : Math.max(st.rain, st.snow * 0.3)) * out, U = roadWx;
    U.uWx.value.set(wet, (env.snowRoad != null ? env.snowRoad : st.snow * 0.6) * out, dust, this.t % 600);
    const camX = st.camX || 0, cs = (st.s || 0) - 6.5, L = U.uWxL.value, lamp = st.lamp != null ? st.lamp : night;
    U.uWxCam.value.set(camX, 2.1, ((cs % 40) + 40) % 40, wet > 0.05 ? lamp * out : 0);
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
    // luz que recibe lo pegado a la lente, en valores de pantalla: la del cielo; de noche, la de las farolas; en túnel, la de sus lámparas.
    // Así la nieve y el barro no brillan en la oscuridad.
    const amb = this.amb.copy(st.fog).convertLinearToSRGB();
    amb.lerp(GREY.setScalar(0.3 * amb.r + 0.59 * amb.g + 0.11 * amb.b), 0.3);
    amb.r += 0.2 * lamp * out; amb.g += 0.14 * lamp * out; amb.b += 0.08 * lamp * out;
    amb.lerp(TUNNEL_LIGHT, st.tun);
    amb.setRGB(clamp(amb.r, 0.07, 1), clamp(amb.g, 0.07, 1), clamp(amb.b, 0.07, 1));
    this.spec.setRGB(Math.min(1, amb.r * 1.3 + 0.1), Math.min(1, amb.g * 1.3 + 0.1), Math.min(1, amb.b * 1.3 + 0.1));
    this._lens(dt, st, rain, snow, dust, spray * wet, lum + (0.14 - lum) * st.tun);
  }

  _lens(dt, st, rain, snow, dust, spray, lum) {
    const w = this.w, h = this.h, on = st.lens, sp = clamp(st.speedN, 0, 1.2), it = this.items, mud = this.mud, K = h / 390;
    const fx = w * 0.5, fy = h * 0.42, gpu = !!this.post, tun = st.tun > 0.5;
    if (on && dt > 0) {
      // aparición de gotas, copos y motas según el clima y la velocidad
      const spawn = (k, rate, cap, make) => { this.acc[k] += rate * dt; while (this.acc[k] >= 1) { this.acc[k]--; if (it.length < cap) it.push(make()); } };
      spawn('w', rain * (8 + 52 * sp) + spray * 46, 190, () => { const max = rnd(1.4, 3.6); return { k: 'w', x: rnd(0, w), y: rnd(0, h), r: (4 + Math.pow(Math.random(), 2.4) * 20) * K, life: max, max, vx: 0, vy: 0, rot: 0, v: 0, tr: 0 }; });
      // gotitas finas que se quedan pegadas: son las que dan el aspecto de cristal mojado
      spawn('mi', rain * 34 + spray * 30, 300, () => { const max = rnd(2.5, 6) * (1 - 0.45 * sp); return { k: 'w', mi: 1, x: rnd(0, w), y: rnd(0, h), r: rnd(1.6, 4.4) * K, life: max, max, vx: 0, vy: 0, rot: 0, v: 0, tr: 0 }; });
      // nieve: casi todo copos sueltos (cristales) y, de vez en cuando, un pegote; los grandes, fuera del centro
      spawn('s', snow * (5 + 20 * sp), 230, () => {
        const x = rnd(0, w), y = rnd(0, h), ex = (x - fx) / (0.22 * w), ey = (y - 0.46 * h) / (0.3 * h);
        const rr = (2.4 + 12 * Math.pow(Math.random(), 2.6)) * (ex * ex + ey * ey < 1 ? 0.6 : 1), cry = rr < 4.6;
        return { k: 's', x, y, r: rr * K, cell: (cry ? 12 : 4) + ((Math.random() * 4) | 0), rot: rnd(0, 6.28), age: 0, hold: (0.3 + rr * 0.13) * rnd(0.6, 1.4), mt: (0.9 + rr * 0.2) * rnd(0.8, 1.3), melt: 0, vx: 0, vy: 0, max: Math.random(), bead: 0 };
      });
      spawn('d', dust * (4 + 16 * sp), 280, () => { const max = rnd(5, 10); return { k: 'd', x: rnd(0, w), y: rnd(0, h), r: rnd(2, 9) * K, life: max, max, vx: 0, vy: 0, rot: rnd(0, 6.28), v: (Math.random() * 4) | 0 }; });
    }
    const hide = on ? 1 : 0, lam = (cur, to, up, down) => damp(cur, to, on ? (to > cur ? up : down) : 3, dt);
    this.mist = damp(this.mist, hide * clamp(Math.max(rain * 0.75, snow * 0.6) * (1 - 0.55 * sp), 0, 1), on ? 0.6 : 3, dt);
    this.film = damp(this.film, hide * dust * 0.6, on ? 0.4 : 3, dt);
    // la escarcha crece despacio mientras nieva; el aguanieve se acumula más cuanto más nieva y más deprisa se va. Las dos se retiran
    // en pocos segundos al entrar en un túnel o al dejar de nevar.
    this.frost = lam(this.frost, hide * clamp(snow, 0, 1) * 0.9, 0.11, 0.45);
    this.slush = lam(this.slush, hide * smooth(0.35, 0.95, snow) * (0.5 + 0.5 * Math.min(1, sp * 1.4)) * 0.93, 0.05 + 0.09 * sp, 0.4);
    if (!on) { for (const d of it) { if (d.k === 's') { d.hold = 0; d.mt = Math.min(d.mt, 0.4); } else d.life = Math.min(d.life, 0.4); } for (const d of mud) d.kill = 1; }
    const veil = this.mist > 0.004 || this.frost > 0.004 || this.film > 0.004 || this.slush > 0.004;
    this.veil.visible = veil;
    if (veil) { this.veilU.uVeil.value.set(this.mist, this.frost, this.film, this.slush); this.veilU.uAspect.value = w / h; }
    if (!it.length && !mud.length) {
      this.spots.visible = false; this.ovGeo.instanceCount = 0; this.ov.visible = this.ovScene.visible = veil;
      if (this.lensOn) { this.post.setLens(null); this.lensOn = false; }
      return;
    }
    const A = this.lA, B = this.lB, oA = this.oA, oB = this.oB, oC = this.oC; let ni = 0, no = 0;
    // agua que refracta (mapa de la lente, solo con posprocesado)
    const inst = (x, y, rx, ry, rot, a, kind, zoom) => { if (ni >= NLENS) return; const o = ni++ * 4; A[o] = x; A[o + 1] = y; A[o + 2] = rx; A[o + 3] = ry; B[o] = rot; B[o + 1] = a; B[o + 2] = kind; B[o + 3] = zoom; };
    // mancha que tapa (capa de suciedad)
    const ov = (x, y, rx, ry, rot, a, kind, p, r, g, b, q) => { if (no >= NOV) return; const o = no++ * 4; oA[o] = x; oA[o + 1] = y; oA[o + 2] = rx; oA[o + 3] = ry; oB[o] = rot; oB[o + 1] = a; oB[o + 2] = kind; oB[o + 3] = p; oC[o] = r; oC[o + 1] = g; oC[o + 2] = b; oC[o + 3] = q; };
    const dry = tun ? 3 : 1;            // en túnel el aire seca la lente
    for (let i = it.length - 1; i >= 0; i--) {
      const d = it[i];
      if (d.k === 's') {
        // nieve pegada: aguanta un momento, se va derritiendo desde los bordes y, ya mojada, resbala
        d.age += dt;
        if (d.age > d.hold) d.melt += dt / d.mt * dry;
        if (d.melt >= 1) {
          // lo que queda es una gota de agua
          if (d.bead) { it.splice(i, 1); continue; }
          d.k = 'w'; d.r *= 0.42; d.max = rnd(1.3, 2.4); d.life = d.max * 0.9; d.mi = d.r < 3 * K ? 1 : 0; d.rot = 0; d.v = 0; d.tr = 0;
        }
      } else d.life -= dt * (d.k === 'w' ? dry : 1);
      if ((d.k !== 's' && d.life <= 0) || d.x < -60 || d.x > w + 60 || d.y < -60 || d.y > h + 80) { it.splice(i, 1); continue; }
      if (d.k === 'w') {
        const f = d.life / d.max, a = clamp(f * 3, 0, 1) * clamp((1 - f) * 12, 0, 1);
        // el viento empuja la gota desde el centro hacia fuera; parada, resbala hacia abajo a tirones
        const dx = d.x - fx, dy = d.y - fy, l = Math.hypot(dx, dy) || 1, rr = d.r / K, r = d.r;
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
          if (vl > 24 * K && !d.mi) { const tl = Math.min(0.08, 23 / vl) * vl; ov(d.x - d.vx / vl * tl, d.y - d.vy / vl * tl, r * 0.4, tl, rot, a * 0.2, 100, 0.2, 0.9, 0.93, 0.96, d.max); }
          ov(d.x, d.y, r / Math.sqrt(st1), r * st1, rot, a, 101, 0, 0, 0, 0, 0);
        }
      } else if (d.k === 's') {
        const m = d.melt, dx = d.x - fx, dy = d.y - fy, l = Math.hypot(dx, dy) || 1, sz = Math.sqrt(d.r / K / 7), grip = 0.1 + 0.9 * m;
        // parada, baja a tirones; en marcha, el aire la barre del centro hacia los bordes (más deprisa cuanto más derretida)
        const k = (16 + 170 * sp) * sp * sz * K * grip, slip = (1 - Math.min(1, sp)) * (4 + 24 * m) * sz * K * (0.3 + 0.7 * Math.max(0, Math.sin(this.t * 1.9 + d.max * 9)));
        d.vx = damp(d.vx, dx / l * k, 4, dt); d.vy = damp(d.vy, dy / l * k + slip, 4, dt);
        d.x += d.vx * dt; d.y += d.vy * dt;
        const vl = Math.hypot(d.vx, d.vy), ux = vl > 1 ? d.vx / vl : 0, uy = vl > 1 ? d.vy / vl : 1, cry = d.cell >= 12;
        // a medio derretir suelta una gota, que se adelanta
        if (!d.bead && m > 0.45 && !cry && it.length < 300) { d.bead = 1; const max = rnd(1.4, 2.6), br = d.r * rnd(0.3, 0.42); it.push({ k: 'w', mi: br < 3 * K ? 1 : 0, x: d.x + ux * d.r * 0.5, y: d.y + uy * d.r * 0.5, r: br, life: max * 0.9, max, vx: d.vx, vy: d.vy, rot: 0, v: 0, tr: 0 }); }
        // rastro de agua que deja al resbalar
        if (vl > 8 * K && m > 0.04) {
          const tl = Math.min(d.r * 4.5, 5 * K + vl * 0.2), ta = Math.min(1, m * 4) * (1 - 0.5 * m), rot = Math.atan2(-d.vx, d.vy);
          if (gpu) inst(d.x - ux * tl, d.y - uy * tl, d.r * 0.5, tl, rot, ta * 0.7, 1, 0);
          else ov(d.x - ux * tl, d.y - uy * tl, d.r * 0.45, tl, rot, ta * 0.2, 100, 0.15, 0.9, 0.93, 0.96, d.max);
        }
        const s = d.r * (cry ? 1.7 : 1.5) * (1 - 0.28 * m), c = 0.93 - 0.2 * m;
        ov(d.x, d.y, s, s, d.rot, Math.min(1, d.age / 0.06) * (1 - 0.3 * m), d.cell, m * 0.97, c, c * 1.025, c * 1.06, 0.5 * (1 - m));
      } else {
        const f = d.life / d.max;
        ov(d.x, d.y, d.r * 1.15, d.r * 1.15, d.rot, clamp(f * 2.2, 0, 1) * 0.8, 16 + d.v, 0, 0.5 + 0.06 * d.v, 0.37 + 0.04 * d.v, 0.21 + 0.03 * d.v, 0);
      }
    }
    // barro: salpica, brilla mojado, se descuelga en chorretones, se seca en costra más clara y se desprende; la lluvia lo lava antes
    let nm = 0;
    for (let i = 0; i < mud.length; i++) {
      const d = mud[i], wash = this.rainNow > 0.2 && d.age > d.w0 && !d.kill;
      d.age += dt;
      if (d.kill) d.er += dt / 0.45;
      else if (wash) d.er += dt / 2.6 * clamp(this.rainNow / 0.35, 0.6, 2);
      else if (d.dq < 1) { if (d.age > d.wet) d.dq = Math.min(1, d.dq + dt / d.dry); }
      else if ((d.hold -= dt) < 0) d.er += dt / 1.8;
      if (d.er >= 1 || d.y > h + d.r * 2) continue;
      mud[nm++] = d;
      const a = d.age, dq = d.dq, P = MUD[d.pal], cr = P[0][0] + (P[1][0] - P[0][0]) * dq, cg = P[0][1] + (P[1][1] - P[0][1]) * dq, cb = P[0][2] + (P[1][2] - P[0][2]) * dq;
      const q = (1 - dq) * (1 - dq) * 0.95, p = (wash ? d.er * Math.sqrt(d.er) : d.er) * 1.05, sag = 1 - Math.exp(-a / 1.3), y = d.y + d.r * 0.05 * sag;
      const pop = a < 0.07 ? 0.45 + 0.55 * a / 0.07 : 1 + 0.1 * Math.exp(-(a - 0.07) * 16);
      // con velocidad, el aire arrastra lo que escurre hacia fuera en vez de hacia abajo
      const flow = (t) => { const rx = d.x - fx, ry = d.y - fy, rl = Math.hypot(rx, ry) || 1, wk = Math.min(1, sp); let dx = rx / rl * 1.6 * wk, dy = 1 - 0.8 * wk + ry / rl * 1.6 * wk; const l = Math.hypot(dx, dy) || 1; t.dx = dx / l; t.dy = dy / l; t.set = 1; };
      if (wash) {
        // la lluvia lo arrastra: una veta ancha y translúcida que se alarga mientras el pegote se deshace
        if (!d.set) flow(d);
        const len = d.r * (0.5 + 2.6 * Math.sqrt(d.er)) * (d.big ? 1 : 1.6), wa = 0.55 * Math.min(1, d.er * 6) * Math.min(1, (1 - d.er) * 2.5);
        ov(d.x + d.dx * len * 0.5, y + d.dy * len * 0.5, d.r * (d.big ? 0.4 : 0.3), len * 0.5, Math.atan2(-d.dx, d.dy), wa, 100, 0.5, P[0][0] * 1.8, P[0][1] * 1.8, P[0][2] * 1.8, d.w0);
      }
      for (const t of d.dr) {
        if (a < t.t0) continue;
        if (!t.set) flow(t);
        t.l += (t.len * (wash ? 2 : 1) - t.l) * (1 - Math.exp(-dt / t.tau)) * (wash ? 2 : 1 - dq);
        const sx = d.x + t.ox, sy = y + t.oy, hx = sx + t.dx * t.l, hy = sy + t.dy * t.l, rot = Math.atan2(-t.dx, t.dy), tk = 1.7 - 0.7 * dq;
        // la lámina fina y translúcida que deja atrás y, delante, la gota gorda
        ov((sx + hx) / 2, (sy + hy) / 2, t.w, t.l / 2 + t.w * 0.5, rot, 0.6 * (1 - d.er), 100, 0.45, cr * tk, cg * tk, cb * tk, t.t0);
        ov(hx, hy, t.w * 2, t.w * 2.6, rot, 1, t.cell, p, cr, cg, cb, q);
      }
      ov(d.x, y, d.r * pop, d.r * pop * (1 + 0.06 * sag), d.rot, 1, d.cell, p, cr, cg, cb, q);
      const fl = Math.min(1, a / 0.11), e = 1 - (1 - fl) * (1 - fl);
      for (const s of d.sat) ov(d.x + s.ox * e, y + s.oy * e, s.rx, s.ry, s.rot, 1, s.cell, p, cr, cg, cb, q);
    }
    mud.length = nm;
    // capa de suciedad
    this.spots.visible = no > 0; this.ov.visible = this.ovScene.visible = veil || no > 0;
    this.ovGeo.instanceCount = no;
    if (no > 0) {
      this.ovU.uRes.value.set(w, h);
      for (const n of ['iA', 'iB', 'iC']) { const at = this.ovGeo.attributes[n]; at.clearUpdateRanges(); at.addUpdateRange(0, no * 4); at.needsUpdate = true; }
    }
    // mapa de agua
    if (gpu) {
      if (ni > 0) {
        const r = this.renderer, geo = this.lensGeo;
        geo.instanceCount = ni;
        for (const n of ['iA', 'iB']) { const at = geo.attributes[n]; at.clearUpdateRanges(); at.addUpdateRange(0, ni * 4); at.needsUpdate = true; }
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
