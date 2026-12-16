// Mundo 3D: ventana de carretera que avanza con el jugador, terreno, quitamiedos,
// decorado instanciado, túneles, puentes, cielo, telón de fondo, monumentos, mar e
// iluminación de cada etapa.
import * as THREE from '../vendor/three.min.js';
import { SEG, ROAD_HALF, RAIL_OFF, STAGE_SEGS, MIS_STAGES, BLEND_SEGS, WIN_AHEAD, WIN_BACK, START_SEG, STAGES, ADS, SIGN_COLORS, roadOf } from './config.js';
import { clamp, lerp, smooth, mulberry32, fbm, vnoise } from './util.js';
import * as TX from './textures.js';
import { monument } from './monuments.js';
import { patchRoad } from './weather.js';
import { t as tl, dec } from './i18n.js';
import { PIT, pitU, pitSetGeometry } from './pits.js';

const N = WIN_AHEAD + WIN_BACK;
const LOW_SEGS = 150;      // calidad baja: decorado y niebla hasta 600 m
const E = [-1.0, 0, 1.4, 4, 9, 20, 42, 80, 140, 235];   // desplazamientos del terreno desde el borde
const TS = E.length * 2;
const QL = E.length - 1 - 3, QR = E.length + 3;         // vértices del terreno a 4 m del borde (izq. y dcha.)
const SEA_Y = -3.2;
const RAMP_B = 14, RAMP_T = 12;       // tramos de transición en puentes y túneles
const TUN_H = 9.6;                    // altura del terreno sobre la boca del túnel
const BR_DEPTH = 19, WATER_UP = 3;    // fondo bajo el puente y altura de la lámina de agua
const TOWER_H = 46, CABLE_H = 44;
const TW = ROAD_HALF + 0.5;
// sección del túnel (x, y) y su coordenada u en la textura
const RING = [[-TW, -0.3], [-TW, 2.4], [-TW, 4.5], [-TW * 0.84, 6.1], [-TW * 0.52, 7.1], [0, 7.6], [TW * 0.52, 7.1], [TW * 0.84, 6.1], [TW, 4.5], [TW, 2.4], [TW, -0.3]];
const RU = [0, 0.1, 0.2, 0.28, 0.38, 0.5, 0.62, 0.72, 0.8, 0.9, 1];
const RP = RING.length;

const SLOTS = [130, 310, 490, 670, 850];              // tramos de cada etapa donde se levanta un monumento
const SH_R = 140, SH_D = 112;                           // sombras: media anchura de la zona cubierta y distancia a su centro
const FAR_D = 820;                                    // distancia a la que se dibuja la silueta lejana de la ciudad

// Mezcla de entornos en el tramo i de una misión cuya primera etapa es base
export function stageMix(i, tr) { return tr.mixAt(i); }
// Copia simétrica de una fila de vértices (posiciones, direcciones, colores o uv) respecto de un plano vertical
// que pasa por (ax, az) con normal (nx, nz). Los vértices van en bloques de blk; se invierte el orden de los
// bloques para que las caras sigan mirando hacia fuera. kind: 0 posición · 1 dirección · 2 copia · 3 uv con u invertida
function mirRow(src, row, verts, size, blk, kind, ax, az, nx, nz) {
  const nb = verts / blk, o0 = row * verts * size;
  for (let b = 0; b < nb; b++) for (let v = 0; v < blk; v++) {
    const s = o0 + (b * blk + v) * size, d = o0 + ((nb - 1 - b) * blk + v) * size;
    if (kind <= 1) {
      const x = src[s], z = src[s + 2], k = 2 * (kind ? x * nx + z * nz : (x - ax) * nx + (z - az) * nz);
      TMP[d - o0] = x - k * nx; TMP[d - o0 + 1] = src[s + 1]; TMP[d - o0 + 2] = z - k * nz;
    } else if (kind === 3) { TMP[d - o0] = 1 - src[s]; TMP[d - o0 + 1] = src[s + 1]; }
    else for (let c = 0; c < size; c++) TMP[d - o0 + c] = src[s + c];
  }
  return TMP;
}
const TMP = new Float32Array(256), MO = { x: 0, z: 0 };

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const PAL = STAGES.map((d) => ({ a: lin(d.ta), b: lin(d.tb), verge: lin(d.verge), sand: d.sand && lin(d.sand), scrub: d.scrub && lin(d.scrub), tints: d.tints.map(lin) }));

function terrH(bi, side, k, e, ey, wx, wz) {
  if (k === 0) return ey - 0.5;
  if (k === 1) return ey - 0.02;
  if (k === 2) return ey - 0.07;
  const d = STAGES[bi], n2 = vnoise(wx / 23, wz / 23);
  if (d.kind === 'coast' && side > 0) return lerp(ey - 0.45, SEA_Y - 2.6 + n2 * 1.4, smooth(2, 56, e));
  const n = fbm(wx / 110, wz / 110);
  return ey - 0.45 * smooth(1.4, 4, e) + smooth(4, 150, e) * d.amp * (n * 1.7 - 0.45) + smooth(60, 235, e) * d.ridge + n2 * smooth(4, 30, e) * 1.6;
}
const _c = [0, 0, 0];
function terrC(bi, side, k, y, wx, wz) {
  const p = PAL[bi];
  if (k <= 2) { _c[0] = p.verge[0]; _c[1] = p.verge[1]; _c[2] = p.verge[2]; return _c; }
  const m = vnoise(wx / 37, wz / 37);
  let A = p.a, B = p.b;
  if (p.sand && side > 0) { A = p.sand; B = y < 1.5 ? p.sand : p.scrub; }
  const v = 0.9 + 0.2 * vnoise(wx / 9, wz / 9);
  for (let q = 0; q < 3; q++) _c[q] = lerp(A[q], B[q], m) * v;
  return _c;
}

// ───────── Entorno (cielo, niebla, luces) interpolado entre etapas ─────────
const COLOR_KEYS = ['zenith', 'horizon', 'ground', 'cloud', 'cloudShade', 'sunColor', 'hemiSky', 'hemiGround', 'fog', 'mtnFar', 'mtnNear', 'water', 'steel', 'win'];
const NUM_KEYS = ['cloudiness', 'sunEl', 'sunAz', 'sunI', 'hemiI', 'fogNear', 'fogFar', 'exposure', 'night', 'stars', 'mtn', 'city', 'rain', 'snow', 'dust', 'wet', 'grip', 'snowRoad'];
const BC = STAGES.map((b) => { const o = {}; COLOR_KEYS.forEach((k) => (o[k] = new THREE.Color(b[k]))); return o; });
// colores de la noche cerrada y tinte del crepúsculo (anochecer progresivo, ver Env.set)
const NIGHT_KEYS = ['zenith', 'horizon', 'ground', 'cloud', 'cloudShade', 'hemiSky', 'hemiGround', 'fog', 'mtnFar', 'mtnNear', 'water'];
const NIGHT = { zenith: 0x04060d, horizon: 0x1b2242, ground: 0x08090d, cloud: 0x2a3050, cloudShade: 0x0c0f1c, hemiSky: 0x39456e, hemiGround: 0x2a2620, fog: 0x161c36, mtnFar: 0x1a2040, mtnNear: 0x10142a, water: 0x0a1a2c, sunColor: 0xa8b8ff };
for (const k in NIGHT) NIGHT[k] = new THREE.Color(NIGHT[k]);
const MIST_DAY = new THREE.Color(0xd0d6da), MIST_NIGHT = new THREE.Color(0x2a3039), MISTC = new THREE.Color();
const MIST_KEYS = [['zenith', 0.8], ['horizon', 0.96], ['fog', 1], ['cloud', 0.8], ['cloudShade', 0.8], ['mtnFar', 0.92], ['mtnNear', 0.8], ['ground', 0.45], ['water', 0.5]];
const DUSK = { horizon: new THREE.Color(0xf08a52), sun: new THREE.Color(0xff8a4a), cloud: new THREE.Color(0xe89a78), fog: new THREE.Color(0xa87868) };

export class Env {
  constructor() {
    COLOR_KEYS.forEach((k) => (this[k] = new THREE.Color()));
    this.sunDir = new THREE.Vector3(); this.base = 0;
    this.dark = 0;        // 0 = la luz propia de la etapa … 1 = noche cerrada (lo fija el juego: anochecer progresivo)
    this.baseNight = 0;   // oscuridad de la etapa sin contar el anochecer
    this.mist = 0;        // 0 = el aire propio de la etapa … 1 = niebla cerrada (condición que elige el jugador)
    this.haze = 0;        // 0…1: cuánto acorta la vista la niebla (enciende farolas y faros aunque sea de día)
    this.set(0, 0, 0);
  }
  set(a, b, t) {
    this.a = a; this.b = b; this.t = t;
    COLOR_KEYS.forEach((k) => this[k].lerpColors(BC[a][k], BC[b][k], t));
    NUM_KEYS.forEach((k) => (this[k] = lerp(STAGES[a][k], STAGES[b][k], t)));
    this.baseNight = this.night;
    const k = this.dark;
    if (k > 0.001) {
      // Anochecer sobre cualquier cielo: primero el sol baja y todo se tiñe de naranja; después los colores se
      // van a los de la noche, salen las estrellas y la luna toma el relevo del sol. El tiempo que haga no cambia.
      const w = smooth(0.15, 1, k), glow = Math.sin(Math.PI * smooth(0, 0.85, k)) * (1 - 0.6 * this.cloudiness);
      this.horizon.lerp(DUSK.horizon, glow * 0.7); this.sunColor.lerp(DUSK.sun, glow * 0.85); this.cloud.lerp(DUSK.cloud, glow * 0.5); this.fog.lerp(DUSK.fog, glow * 0.3);
      for (const c of NIGHT_KEYS) this[c].lerp(NIGHT[c], w);
      const down = smooth(0, 0.55, k), moon = smooth(0.6, 0.9, k);
      this.sunEl = moon > 0 ? lerp(8, 38, moon) : lerp(this.sunEl, 2.5, down);
      if (moon > 0) this.sunColor.lerp(NIGHT.sunColor, 1);
      this.sunI = moon > 0 ? 0.5 * moon * (1 - 0.6 * this.cloudiness) : this.sunI * (1 - down) * (1 - down);
      this.hemiI = lerp(this.hemiI, 0.95, w); this.exposure = lerp(this.exposure, 1.05, w);
      this.night = lerp(this.night, 1, smooth(0.2, 0.9, k));
      this.stars = Math.max(this.stars, smooth(0.55, 1, k) * (1 - 0.8 * smooth(0.5, 1, this.cloudiness)));
    }
    const m = this.mist;
    if (m > 0.001) {
      // Niebla sobre cualquier cielo: todo se va a un gris lechoso (más oscuro cuanto más de noche), el cielo se cubre,
      // el sol apenas alumbra y la vista se acorta. Solo cambia lo que se ve: el agarre sigue siendo el de la pista.
      MISTC.copy(MIST_DAY).lerp(MIST_NIGHT, this.night);
      for (const [c, w] of MIST_KEYS) this[c].lerp(MISTC, w * m);
      this.cloudiness = lerp(this.cloudiness, 1, m); this.sunI *= 1 - 0.75 * m; this.stars *= 1 - m;
      this.fogNear = lerp(this.fogNear, Math.min(this.fogNear, 18), m); this.fogFar = lerp(this.fogFar, Math.min(this.fogFar, 250), m);
    }
    this.haze = clamp((600 - this.fogFar) / 270, 0, 1);
    const el = this.sunEl * Math.PI / 180, az = this.sunAz * Math.PI / 180;
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    return this;
  }
  at(s) { const m = stageMix(Math.floor(s / SEG), this.track); return this.set(m.a, m.b, m.t); }
}

const SKY_VS = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FS = `
uniform vec3 uZenith, uHorizon, uGround, uFog, uSunDir, uSunColor, uCloud, uCloudShade;
uniform float uCloudiness, uStars, uTime, uEnv;
varying vec3 vDir;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 4; k++){ v += a*noise(p); p = p*2.03 + vec2(17.0, 9.0); a *= 0.5; } return v; }
void main(){
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(h, 0.5));
  float sd = max(dot(d, uSunDir), 0.0);
  col += uSunColor * (pow(sd, 5.0)*0.2 + pow(sd, 48.0)*0.45);
  if (d.y > 0.005) {
    vec2 uv = d.xz / (d.y + 0.2) * 1.3 + vec2(uTime*0.004, 0.0);
    float n = fbm(uv);
    float c = smoothstep(1.0 - uCloudiness, 1.28 - uCloudiness, n) * smoothstep(0.005, 0.14, d.y);
    float lit = clamp(0.35 + 0.65*fbm(uv*2.3 + 3.0) + pow(sd, 3.0)*0.5, 0.0, 1.0);
    col = mix(col, mix(uCloudShade, uCloud, lit), c*0.92);
  }
  col += uSunColor * smoothstep(0.99955, 0.9998, sd) * 6.0;
  if (uStars > 0.01) {
    vec3 p = d*150.0; vec3 ip = floor(p);
    float r = fract(sin(dot(ip, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float s = step(0.9965, r) * pow(max(0.0, 1.0 - length(fract(p) - 0.5)*2.2), 2.0);
    col += vec3(s) * uStars * smoothstep(0.0, 0.25, d.y);
  }
  vec3 below = mix(uFog, uGround, uEnv);
  col = mix(below, col, smoothstep(-0.012, mix(0.05, 0.0, uEnv), d.y));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
const BACK_FS = `
uniform sampler2D map; uniform vec3 uNear, uFar, uFog, uWin; varying vec2 vUv;
void main(){
  vec4 t = texture2D(map, vUv); if (t.a < 0.5) discard;
  vec3 col = mix(uNear, uFar, t.r) + uWin * t.g;
  col = mix(uFog, col, smoothstep(0.2, 0.36, vUv.y));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
const BACK_VS = `varying vec2 vUv; void main(){ vUv = uv * vec2(2.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// Silueta lejana de los monumentos: color propio velado por la bruma
const FAR_VS = `attribute float glow; varying vec3 vCol; varying vec3 vN; varying float vGlow;
void main(){ vCol = color; vGlow = glow; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FAR_FS = `
uniform vec3 uFog, uAmb, uSun, uSunDir; uniform float uVis, uGlow; varying vec3 vCol; varying vec3 vN; varying float vGlow;
void main(){
  vec3 col = vCol * (uAmb + uSun * max(dot(normalize(vN), uSunDir), 0.0)) + vCol * step(0.75, vGlow) * uGlow;
  gl_FragColor = vec4(mix(uFog, min(col, vec3(1.0)), uVis), 1.0);
  #include <colorspace_fragment>
}`;

function skyUniforms() {
  return {
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() },
    uCloud: { value: new THREE.Color() }, uCloudShade: { value: new THREE.Color() },
    uCloudiness: { value: 0.4 }, uStars: { value: 0 }, uTime: { value: 0 }, uEnv: { value: 0 },
  };
}
function applySky(u, env) {
  u.uZenith.value.copy(env.zenith); u.uHorizon.value.copy(env.horizon); u.uGround.value.copy(env.ground);
  u.uFog.value.copy(env.fog); u.uSunDir.value.copy(env.sunDir); u.uSunColor.value.copy(env.sunColor);
  u.uCloud.value.copy(env.cloud); u.uCloudShade.value.copy(env.cloudShade);
  u.uCloudiness.value = env.cloudiness; u.uStars.value = env.stars;
}

// Dos planos verticales cruzados con el tronco en el eje. La normal es la de cada plano: el sombreador del
// follaje la usa para desvanecer el que se ve de canto (la luz la calcula con la forma de la copa)
function crossQuad(w, h) {
  const g = new THREE.BufferGeometry(), p = [], uv = [], nr = [], ix = [];
  for (let q = 0; q < 2; q++) {
    const cx = q ? 0 : 1, cz = q ? 1 : 0, b = q * 4;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const l = (u - 0.5) * w;
      p.push(l * cx, v * h, l * cz); uv.push(u, v); nr.push(cz, 0, cx);
    }
    ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  return g;
}

function mergeSimple(parts) {   // [[geo, materialIndex]...] → geometría con grupos
  const pos = [], nor = [], uv = [], g = new THREE.BufferGeometry();
  parts.sort((x, y) => x[1] - y[1]);
  for (const [geo, mi] of parts) {
    const n = geo.index ? geo.toNonIndexed() : geo, c = n.attributes.position.count, start = pos.length / 3;
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); uv.push(...n.attributes.uv.array);
    const last = g.groups[g.groups.length - 1];
    if (last && last.materialIndex === mi) last.count += c; else g.addGroup(start, c, mi);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// Guarda en la geometría los tramos [n0, n1) que deben dibujarse (per = índices por tramo).
function setRanges(geo, ranges, per) {
  geo.clearGroups();
  for (const [n0, n1] of ranges) if (n1 > n0) geo.addGroup(n0 * per, (n1 - n0) * per, 0);
}

export class World {
  constructor(renderer, scene, track) {
    this.renderer = renderer; this.scene = scene; this.track = track;
    this.i0 = -1; this.ox = 0; this.oy = 0; this.oz = 0;
    this.segs = new Map();
    this.env = new Env(); this.env.track = track;
    this.slots = new Map();
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const dyn = (geo, defs, count) => { for (const [k, sz] of defs) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(count * sz), sz).setUsage(THREE.DynamicDrawUsage)); };
    const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m); return m; };

    // calzada
    this.roadGeo = new THREE.BufferGeometry();
    dyn(this.roadGeo, [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]], (N + 1) * 2);
    const ridx = [];
    for (let n = 0; n < N; n++) { const a = n * 2; ridx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    this.roadGeo.setIndex(ridx);
    this.roadTex = { road: TX.roadTexture(aniso) }; this.aniso = aniso; this.surf = null; this.railH = 0.8;
    this.roadMat = new THREE.MeshStandardMaterial({ map: this.roadTex.road, roughness: 0.8, metalness: 0, envMapIntensity: 0.55, vertexColors: true, emissive: 0xc4d0e6, emissiveIntensity: 0 });
    // de noche, cada farola deja su charco de luz cálida sobre el asfalto (hay una cada 10 tramos)
    this.lampU = { uLamp: { value: 0 }, uLampV: { value: 0 } };
    this.roadMat.onBeforeCompile = (sh) => {
      sh.uniforms.uLamp = this.lampU.uLamp; sh.uniforms.uLampV = this.lampU.uLampV;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamp, uLampV;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float lampD = abs(fract((vMapUv.y * ${(TX.ROAD_TEX_LEN / SEG).toFixed(1)} + uLampV) / 10.0 + 0.5) - 0.5) * ${(10 * SEG).toFixed(1)};
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.46) * uLamp * (0.25 + 0.75 * exp(-lampD * lampD / 150.0)) * (0.75 + 0.5 * abs(vMapUv.x - 0.5));`);
      patchRoad(sh);      // clima: charcos, reflejos de luces, nieve pisada y arena (weather.js)
    };
    this.road = add(this.roadGeo, this.roadMat);

    // terreno
    this.terGeo = new THREE.BufferGeometry();
    dyn(this.terGeo, [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]], (N + 1) * TS);
    const tidx = [];
    for (let n = 0; n < N; n++) for (let k = 0; k < TS - 1; k++) {
      const a = n * TS + k, b = a + 1, c = a + TS + 1, d = a + TS; tidx.push(a, b, c, a, c, d);
    }
    this.terGeo.setIndex(tidx);
    this.terMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: TX.groundTexture(), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
    this.terrain = add(this.terGeo, this.terMat);

    // quitamiedos (no se dibujan dentro de los túneles)
    this.railGeo = new THREE.BufferGeometry();
    dyn(this.railGeo, [['position', 3], ['normal', 3], ['uv', 2]], (N + 1) * 4);
    const lidx = [];
    for (let n = 0; n < N; n++) for (const o of [0, 2]) { const a = n * 4 + o; lidx.push(a, a + 1, a + 5, a, a + 5, a + 4); }
    this.railGeo.setIndex(lidx);
    this.railTex = { rail: TX.railTexture() };
    this.railMat = new THREE.MeshStandardMaterial({ map: this.railTex.rail, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.7, envMapIntensity: 0.9 });
    this.rail = add(this.railGeo, [this.railMat]);
    // segundo ramal de las bifurcaciones: copia simétrica de la calzada, el terreno y los quitamiedos
    const gh = (this.ghost = {});
    gh.roadGeo = new THREE.BufferGeometry(); dyn(gh.roadGeo, [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]], (N + 1) * 2); gh.roadGeo.setIndex(ridx);
    gh.terGeo = new THREE.BufferGeometry(); dyn(gh.terGeo, [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]], (N + 1) * TS); gh.terGeo.setIndex(tidx);
    gh.railGeo = new THREE.BufferGeometry(); dyn(gh.railGeo, [['position', 3], ['normal', 3], ['uv', 2]], (N + 1) * 4); gh.railGeo.setIndex(lidx);
    gh.road = add(gh.roadGeo, this.roadMat); gh.terrain = add(gh.terGeo, this.terMat); gh.rail = add(gh.railGeo, [this.railMat]);
    gh.road.visible = gh.terrain.visible = gh.rail.visible = false;

    // túnel: bóveda y tapa de terreno
    this.tubeGeo = new THREE.BufferGeometry();
    dyn(this.tubeGeo, [['position', 3], ['uv', 2]], (N + 1) * RP);
    const uidx = [];
    for (let n = 0; n < N; n++) for (let j = 0; j < RP - 1; j++) { const a = n * RP + j, b = a + 1, c = a + RP + 1, d = a + RP; uidx.push(a, b, c, a, c, d); }
    this.tubeGeo.setIndex(uidx);
    this.tubeMat = new THREE.MeshBasicMaterial({ map: TX.tunnelTexture(), side: THREE.DoubleSide });
    this.tube = add(this.tubeGeo, [this.tubeMat]);
    this.lidGeo = new THREE.BufferGeometry();
    dyn(this.lidGeo, [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]], (N + 1) * 2);
    this.lidGeo.setIndex(ridx);
    this.lid = add(this.lidGeo, [this.terMat]);
    const concrete = new THREE.MeshLambertMaterial({ color: 0x9a968c, side: THREE.DoubleSide });
    const ps = new THREE.Shape(), pw = ROAD_HALF + 4.4;
    ps.moveTo(-pw, -0.8); ps.lineTo(pw, -0.8); ps.lineTo(pw, TUN_H + 0.9); ps.lineTo(-pw, TUN_H + 0.9); ps.closePath();
    const hole = new THREE.Path(); RING.forEach(([x, y], k) => (k ? hole.lineTo(x, y) : hole.moveTo(x, y))); hole.closePath(); ps.holes.push(hole);
    const portalGeo = new THREE.ShapeGeometry(ps);
    this.portals = [0, 1, 2, 3].map(() => { const m = add(portalGeo, concrete); m.visible = false; return m; });

    // puente: borde del tablero y lámina de agua
    this.deckGeo = new THREE.BufferGeometry();
    dyn(this.deckGeo, [['position', 3], ['normal', 3]], (N + 1) * 8);
    const didx = [];
    for (let n = 0; n < N; n++) for (const o of [0, 2, 4, 6]) { const a = n * 8 + o; didx.push(a, a + 1, a + 9, a, a + 9, a + 8); }
    this.deckGeo.setIndex(didx);
    this.deck = add(this.deckGeo, [new THREE.MeshLambertMaterial({ color: 0xa8a49a, side: THREE.DoubleSide })]);
    this.waterMat = new THREE.MeshStandardMaterial({ color: 0x1f5566, roughness: 0.2, metalness: 0.1, envMapIntensity: 1.1 });
    const waterGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.waters = [0, 1].map(() => { const m = add(waterGeo, this.waterMat); m.visible = false; return m; });

    // decorado instanciado
    const T = TX.treeTextures();
    // follaje en dos planos cruzados. El sombreador le da volumen: la luz se calcula con la normal de un elipsoide
    // del tamaño de la copa (centro a cy m del suelo, radio rx y semialtura ry), así el sol ilumina un lado, el
    // otro queda en sombra con algo de luz que atraviesa las hojas, y las dos caras de cada plano se ven igual.
    // Además desvanece el plano que se ve de canto, suaviza el borde del recorte (y evita que adelgace de lejos)
    // y da a cada ejemplar su tono, su talla y un leve vaivén (sway, m en la punta) a partir de su giro.
    const leaf = (map, h, cy, rx, ry, sway) => {
      map.anisotropy = Math.min(4, aniso);
      const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = this.skyU.uTime;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vLfN, vLfT;')
          .replace('#include <begin_vertex>', `
          float lfA = 0.5, lfB = 0.5, lfS = 1.0;
          #ifdef USE_INSTANCING
            lfA = fract(sin(dot(instanceMatrix[0].xz, vec2(12.9898, 78.233))) * 43758.5453); lfB = fract(lfA * 61.7 + 0.31);
            lfS = length(instanceMatrix[0].xyz);
          #endif
          vec3 transformed = position * vec3(0.93 + 0.14 * lfB, 0.9 + 0.2 * lfA, 0.93 + 0.14 * lfB);
          transformed.x += sin(uTime * (0.9 + 0.8 * lfA) + lfB * 6.28) * position.y * position.y * ${(sway / (h * h)).toFixed(5)};
          vec3 lfR = vec3(position.x * ${(1 / rx).toFixed(3)}, clamp((position.y - ${cy.toFixed(2)}) * ${(1 / ry).toFixed(3)}, -0.45, 1.0), position.z * ${(1 / rx).toFixed(3)});
          #ifdef USE_INSTANCING
            lfR = mat3(instanceMatrix) * lfR / lfS;
          #endif
          vLfN = normalMatrix * lfR;
          vLfT = (0.84 + 0.3 * lfA) * mix(vec3(1.08, 1.0, 0.84), vec3(0.92, 1.0, 1.06), lfB);`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLfN, vLfT;')
          .replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.rgb *= vLfT;
          vec2 lfQ = vMapUv * vec2(textureSize(map, 0));
          float lfLod = max(0.0, 0.5 * log2(max(dot(dFdx(lfQ), dFdx(lfQ)), dot(dFdy(lfQ), dFdy(lfQ)))));
          diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 0.3 * lfLod)) * smoothstep(0.1, 0.34, abs(dot(normalize(vNormal), normalize(vViewPosition))));`)
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vLfN + normalize(vViewPosition) * 0.55);')
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
            // lo que no viene del sol (los faros, de frente) solo alcanza las hojas de fuera: cuenta un tercio
            vec3 lfC = directionalLights[0].color * diffuseColor.rgb * RECIPROCAL_PI;
            vec3 lfD = lfC * max(dot(normal, directionalLights[0].direction), 0.0);
            reflectedLight.directDiffuse = min(reflectedLight.directDiffuse, lfD) + max(reflectedLight.directDiffuse - lfD, 0.0) * 0.35;
            // y algo de sol atraviesa la copa por el lado de sombra
            reflectedLight.directDiffuse += lfC * max(-dot(normal, directionalLights[0].direction), 0.0) * 0.3;
          #endif`);
      };
      return m;
    };
    const bb = TX.billboardTextures(ADS.slots), cab = TX.cableTextures();
    // edificios: cajas cuya fachada se pinta en el sombreador a escala real, sea cual sea su tamaño. Según la
    // altura, el tinte y un azar propio, cada uno es de viviendas (revoco o ladrillo visto, con persianas,
    // cortinas, alféizares, balcones con barandilla, impostas y cornisa), de oficinas (bandas de ventanas o
    // retícula con pilastras) o una torre de muro cortina; abajo llevan locales con rótulo, toldo y portal, y
    // arriba, teja o cubierta plana con peto, casetones y máquinas. El relieve se finge con el sol de verdad:
    // sombra del dintel y la jamba sobre la ventana retranqueada, de balcones, cornisa y aparatos de cubierta.
    // Los vidrios reflejan el cielo según el ángulo desde el que se miran; de noche se encienden ventanas
    // sueltas (o plantas enteras en las oficinas) y los escaparates. De lejos todo se funde en un tono medio.
    this.buildMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.buildMat.onBeforeCompile = (sh) => {
      for (const k in this.monU) sh.uniforms[k] = this.monU[k];
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP, vBN; flat varying vec3 vBS, vBX;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vBS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
            vBX = normalize((modelViewMatrix * vec4(instanceMatrix[0].xyz, 0.0)).xyz);
          #else
            vBS = vec3(1.0); vBX = normalize(modelViewMatrix[0].xyz);
          #endif
          vBP = position * vBS; vBN = normal;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec3 vBP, vBN; flat varying vec3 vBS, vBX; uniform vec3 uWin, uSkyLo, uSkyHi;
          float bhash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
          float bband(float f, float a, float b, float w) { return smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); }
          float bbox(vec2 f, vec2 a, vec2 b, vec2 w) { vec2 s = smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); return s.x * s.y; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 bEm = vec3(0.0); float bSun = 1.0;
          {
            vec3 tint = diffuseColor.rgb, col = tint, stone = mix(tint, vec3(0.8, 0.77, 0.7), 0.6);
            float roofF = step(0.5, abs(vBN.y)), onX = step(0.5, abs(vBN.x)), face = onX * 2.0 + step(0.0, vBN.x + vBN.z);
            float fw = mix(vBS.x, vBS.z, onX), fu = mix(vBP.x, vBP.z, onX) + fw * 0.5;
            float tall = vBS.y - 2.0, gy = vBP.y - 2.0, hT = vBS.y - vBP.y;        // la caja se hunde 2 m: gy = altura sobre la acera
            float seed = floor(fract(vBS.x * 7.31 + vBS.y * 3.17 + vBS.z * 5.71) * 97.0) / 97.0, s2 = fract(seed * 7.77 + 0.13), s3 = fract(seed * 23.3 + 0.61);
            // 0 viviendas · 2 oficinas · 3 torre de vidrio; las casas bajas son siempre viviendas, sin local
            float kind = tall > 40.0 ? (seed < 0.62 ? 3.0 : seed < 0.85 ? 2.0 : 0.0) : tall > 15.0 ? (seed < 0.5 ? 0.0 : (seed < 0.76 || tall < 22.0) ? 2.0 : 3.0) : 0.0;
            bool isOff = kind > 1.5, isGls = kind > 2.5, low = tall < 10.5, brick = tint.r > tint.g * 2.2;
            // el sol visto desde la fachada (a lo largo, hacia arriba, hacia fuera) → desplazamiento de las sombras por metro de vuelo
            vec3 nV = normalize(vNormal), upV = viewMatrix[1].xyz, eyeV = normalize(vViewPosition), zV = cross(vBX, upV), sunV = upV, sunC = vec3(0.0);
            #if NUM_DIR_LIGHTS > 0
              sunV = directionalLights[0].direction; sunC = directionalLights[0].color;
            #endif
            vec3 sunF = vec3(dot(sunV, mix(vBX, zV, onX)), dot(sunV, upV), dot(sunV, nV));
            vec2 shd = sunF.z > 0.03 ? clamp(sunF.xy / max(sunF.z, 0.25), -3.0, 3.0) : vec2(0.0);
            // y la vista: lo que queda más adentro (ventanas) o más afuera (balcones) se desplaza según el ángulo desde el que se mira
            vec2 pxy = vec2(dot(eyeV, mix(vBX, zV, onX)), dot(eyeV, upV)) / max(dot(eyeV, nV), 0.35);
            vec2 mW = fwidth(vec2(fu, gy)) * 0.75, rW = fwidth(vBP.xz);          // metros por píxel (× 0,75)
            float G = low ? 0.0 : isGls ? 5.2 : 3.8, FH = isGls ? 3.7 : isOff ? 3.5 : low ? 2.9 : 3.1;
            float nb = max(1.0, floor(fw / (isGls ? 1.55 : isOff ? 2.8 : mix(3.4, 2.7, s2)) + 0.5)), bw = fw / nb;
            vec2 cell = vec2(fu / bw, (gy - G) / FH), id = floor(cell), f = fract(cell), aw = mW / vec2(bw, FH);
            float nf = max(1.0, floor((tall - G - 0.7) / FH)), body = step(0.0, cell.y) * step(cell.y, nf);
            float lod = 1.0 - smoothstep(0.3, 0.8, max(aw.x, aw.y));              // de lejos el dibujo se funde en un tono medio
            float h1 = bhash(id + vec2(seed * 91.7, face * 17.0)), h2 = fract(h1 * 37.13 + 0.71), h3 = fract(h1 * 71.9 + 0.37);
            float glassK = 0.0, litK = 0.0, cool = 0.0, ao = 1.0, sun = 1.0;
            vec3 gt = isGls ? mix(vec3(0.45, 0.58, 0.66), tint, 0.55) * 1.3 : vec3(1.0);
            if (roofF > 0.5) {
              // ── cubierta ──
              float edge = min(vBS.x * 0.5 - abs(vBP.x), vBS.z * 0.5 - abs(vBP.z)), rw = max(rW.x, rW.y), rlod = 1.0 - smoothstep(0.2, 0.6, rw);
              vec2 sunR = vec2(dot(sunV, vBX), dot(sunV, zV)) / max(dot(sunV, upV), 0.25);
              if (low || (!isOff && tall < 13.0)) {
                // teja a dos aguas (fingidas): el caballete va por el lado largo y un faldón mira más al sol que el otro
                float wide = step(vBS.z, vBS.x), ac = mix(vBP.x, vBP.z, wide), al = mix(vBP.z, vBP.x, wide), row = abs(ac) / 0.36;
                vec3 tile = s3 > 0.82 ? vec3(0.2, 0.21, 0.23) : mix(vec3(0.52, 0.2, 0.1), vec3(0.42, 0.25, 0.17), s2);
                float tl = 1.0 - smoothstep(0.03, 0.09, rw);
                col = tile * mix(0.9, (0.72 + 0.36 * fract(row)) * (0.86 + 0.28 * bhash(floor(vec2(al / 0.24 + 0.5 * floor(row), row)) + seed)), tl);
                col *= clamp(0.85 + 0.45 * sign(ac) * mix(sunR.x, sunR.y, wide), 0.45, 1.25);
                col = mix(col, tile * 1.25, (1.0 - smoothstep(0.12, 0.12 + rw, abs(ac))) * rlod);
              } else {
                // cubierta plana: grava, albardilla del peto y, repartidos, casetón de escalera, máquinas de aire, lucernario o placas
                col = mix(vec3(0.27, 0.265, 0.26), vec3(0.4, 0.38, 0.35), s2) * (0.9 + 0.2 * bhash(floor(vBP.xz * 1.3) + seed));
                vec2 rc = vBP.xz / 5.6 + seed * 13.0, q = (fract(rc) - 0.5) * 5.6;
                float rh = bhash(floor(rc) + seed * 31.0), r2 = fract(rh * 51.7), ok = step(2.9, edge) * rlod;
                vec2 hz = rh < 0.24 ? vec2(0.85, 0.6) : rh < 0.4 ? vec2(1.6, 1.3) : rh < 0.5 ? vec2(1.2, 0.8) : rh < 0.64 ? vec2(1.9, 1.2) : vec2(0.0);
                float ht = rh < 0.24 ? 0.9 : rh < 0.4 ? 2.6 : rh < 0.5 ? 0.3 : 0.25;
                if (r2 > 0.5) hz = hz.yx;
                float it = bbox(q, -hz, hz, rW) * ok * step(0.01, hz.x);
                vec3 ic = rh < 0.24 ? mix(vec3(0.62, 0.63, 0.64), vec3(0.1), 1.0 - smoothstep(0.33, 0.4, length(q))) : rh < 0.4 ? mix(tint, vec3(0.6), 0.5)
                  : rh < 0.5 ? mix(uSkyLo, uSkyHi, 0.6) * 0.6 + 0.05 : vec3(0.05, 0.08, 0.16) + 0.1 * step(0.9, fract(q.x * 1.6)) + 0.1 * step(0.9, fract(q.y * 1.1));
                sun = 1.0 - max(bbox(q + sunR * ht, -hz, hz, rW), bbox(q + sunR * ht * 0.5, -hz, hz, rW)) * (1.0 - it) * ok * step(0.01, hz.x);
                col = mix(col, ic, it);
                // peto: albardilla clara y su sombra hacia dentro
                col *= 0.72 + 0.28 * smoothstep(0.35, 1.6, edge);
                col = mix(col, mix(tint, vec3(0.62), 0.5), 1.0 - smoothstep(0.32, 0.32 + rw, edge));
              }
              lod = 1.0;
            } else if (gy < G) {
              // ── bajos: zócalo, escaparates con rótulo y toldo (o vestíbulo acristalado en las torres) y portal ──
              float ng = max(1.0, floor(fw / 4.3 + 0.5)), gw = fw / ng, gid = floor(fu / gw), gf = fract(fu / gw), gaw = mW.x / gw;
              float hs = bhash(vec2(gid + face * 31.0, seed * 53.0 + 1.0)), hs2 = fract(hs * 37.13 + 0.71), hs3 = fract(hs * 71.9 + 0.37);
              bool door = abs(gid - floor(ng * 0.5)) < 0.25, shop = !door && !isGls && !low;
              float glod = 1.0 - smoothstep(0.03, 0.1, mW.y), top = G - (isGls ? 0.6 : 1.0);
              vec2 ga = door ? vec2(0.28, 0.1) : vec2(0.06, 0.55), gb = door ? vec2(0.72, top - 0.25) : vec2(0.94, top), gp = vec2(gf, gy), gw2 = vec2(gaw, mW.y);
              vec2 gq = gp - pxy * vec2(0.3 / gw, 0.3);                    // el escaparate va 30 cm hacia dentro
              float opg = bbox(gp, ga, gb, gw2), inq = bbox(gq, ga, gb, gw2), glg = bbox(gq, ga + vec2(0.012, 0.05), gb - vec2(0.012, 0.05), gw2) * smoothstep(0.006, 0.006 + gaw * 1.5, abs(gq.x - 0.5));
              vec3 wallG = (brick && !isOff ? tint : mix(tint, stone, 0.5)) * (0.95 + 0.05 * sin(fu * 1.7 + seed * 9.0));
              wallG = mix(stone * 0.42, wallG, smoothstep(0.5 - mW.y, 0.5 + mW.y, gy));                           // zócalo
              // rótulo: banda de color con letras claras
              vec3 signC = hs3 < 0.2 ? vec3(0.42, 0.07, 0.06) : hs3 < 0.4 ? vec3(0.05, 0.22, 0.14) : hs3 < 0.6 ? vec3(0.06, 0.11, 0.3) : hs3 < 0.75 ? vec3(0.62, 0.45, 0.08) : hs3 < 0.9 ? vec3(0.05, 0.055, 0.06) : vec3(0.7, 0.66, 0.56);
              float sgn = shop ? bbox(gp, vec2(0.04, G - 0.86), vec2(0.96, G - 0.22), gw2) : 0.0;
              float ltr = sgn * step(0.36, bhash(vec2(floor(fu * 4.4), gid + seed * 7.0))) * bband(gy, G - 0.68, G - 0.4, mW.y) * bband(gf, 0.2, 0.8, gaw) * glod;
              wallG = mix(wallG, mix(signC, vec3(0.92, 0.9, 0.84), ltr), sgn);
              if (isGls) wallG = mix(wallG, vec3(0.5, 0.52, 0.54), bband(gy, G - 0.5, G - 0.15, mW.y));           // marquesina
              // interior: oscuro, con el género del escaparate abajo; persiana metálica echada en algunos
              float shut = shop && hs3 < 0.14 ? 1.0 : 0.0;
              vec3 inC = vec3(0.035, 0.04, 0.045) + (shop ? vec3(0.1, 0.09, 0.08) * bhash(floor(vec2((fu - pxy.x * 0.9) * 3.1, 1.0)) + hs) * (1.0 - smoothstep(0.7, 1.9, gq.y)) * glod : vec3(0.0));
              inC = mix(inC, vec3(0.4, 0.41, 0.42) * (0.82 + 0.18 * mix(0.5, step(0.5, fract(gy * 11.0)), glod)), shut);
              if (door && !isGls) inC = mix(mix(vec3(0.13, 0.085, 0.05), vec3(0.06, 0.1, 0.08), s2), inC, step(top - 1.0, gq.y));  // puerta de madera con montante de vidrio
              col = mix(wallG, mix(wallG * (gq.y > gb.y ? 0.5 : 0.75), mix(vec3(0.1, 0.105, 0.11), inC, glg), inq), opg);
              glassK = opg * inq * glg * (1.0 - shut) * (door && !isGls && gq.y < top - 1.0 ? 0.0 : 1.0);
              // toldo de rayas y su sombra sobre el escaparate
              float awn = shop && hs2 > 0.6 ? 1.0 : 0.0, aband = awn * bbox(gp, vec2(0.03, top - 0.45), vec2(0.97, top + 0.12), gw2);
              col = mix(col, mix(signC * 1.6 + 0.05, vec3(0.88, 0.86, 0.8), step(0.5, fract(fu * 2.2)) * glod), aband);
              sun = 1.0 - opg * (1.0 - bbox(gq + shd * vec2(0.3 / gw, 0.3 + 0.8 * awn), ga, gb, gw2)) * (1.0 - aband);
              ao = 1.0 - 0.3 * opg * smoothstep(gb.y - 0.4, gb.y, gy) * (1.0 - aband);
              glassK *= 1.0 - aband;
              float on = shut > 0.5 ? 0.0 : door ? 0.7 : step(0.22, hs);
              // de noche el escaparate deja ver el género a contraluz y el techo más claro
              float gen = shop ? 1.0 - 0.5 * glod * step(gq.y, 0.75 + 1.1 * bhash(floor(vec2((fu - pxy.x * 0.9) * 3.1, 1.0)) + hs)) : 1.0;
              litK = glassK * on * (isGls ? 1.0 : 1.5) * (0.6 + 0.5 * smoothstep(ga.y, gb.y, gy)) * gen;
              cool = shop ? step(0.5, hs2) * 0.7 : 0.3;
              bEm = (signC * (sgn - ltr) * 0.9 + vec3(0.9, 0.88, 0.8) * ltr) * dot(uWin, vec3(0.6)) * step(0.3, hs);      // rótulos encendidos
              lod = 1.0;
            } else if (lod > 0.0 && isGls) {
              // ── muro cortina: paños de vidrio entre montantes, con antepecho opaco a la altura del forjado ──
              float sp = 0.27, sty = s2 < 0.4 ? 0.0 : s2 < 0.7 ? 1.0 : 2.0;      // 0 todo vidrio · 1 costillas verticales claras · 2 bandas horizontales
              float mv = 1.0 - smoothstep(sty == 1.0 ? 0.07 : 0.028, (sty == 1.0 ? 0.07 : 0.028) + aw.x * 1.5, min(f.x, 1.0 - f.x));
              float mh = 1.0 - smoothstep(0.012, 0.012 + aw.y * 1.5, min(abs(f.y - sp), min(f.y, 1.0 - f.y)));
              float span = 1.0 - smoothstep(sp - aw.y, sp + aw.y, f.y), frame = max(mv, mh);
              vec3 metal = sty == 0.0 ? vec3(0.06, 0.07, 0.08) : sty == 1.0 ? vec3(0.6, 0.62, 0.64) : mix(tint, vec3(0.7), 0.35);
              float by = 1.0 - 0.7 * h3;
              vec3 inC = vec3(0.03, 0.035, 0.045) + step(0.75, h2) * vec3(0.24, 0.24, 0.22) * smoothstep(by - aw.y, by + aw.y, f.y);   // estores
              col = mix(inC, metal, frame);
              glassK = 1.0 - frame;
              if (sty == 2.0) { col = mix(col, metal * (0.92 + 0.12 * h1), span * (1.0 - mh)); glassK *= 1.0 - span; } else glassK *= 1.0 - 0.35 * span;
              // de noche: plantas con más o menos despachos encendidos, en grupos; se ve el techo iluminado
              float hf = bhash(vec2(id.y, seed * 77.0 + face)), grp = floor(id.x / (2.0 + floor(hf * 5.0)));
              float on = step(0.92 - 0.75 * hf, bhash(vec2(grp, id.y + seed * 57.0)));
              litK = (1.0 - frame) * (1.0 - span) * on * (0.45 + 0.95 * smoothstep(sp, 1.0, f.y)) * (0.6 + 0.4 * h1);
              cool = step(0.45, fract(hf * 7.3)) * 0.9;
              // coronación: lamas de las instalaciones
              float cr = 1.0 - smoothstep(FH * 1.1, FH * 1.1 + mW.y, hT);
              col = mix(col, vec3(0.11, 0.115, 0.12) * (0.7 + 0.5 * mix(0.5, step(0.5, fract(gy * 3.5)), 1.0 - smoothstep(0.05, 0.14, mW.y))), cr);
              glassK *= (1.0 - cr) * body; litK *= (1.0 - cr) * body;
              col = mix(mix(tint, vec3(0.6), 0.4), col, max(body, cr));
            } else if (lod > 0.0) {
              // ── fachada de obra: viviendas (revoco o ladrillo) y oficinas ──
              bool ribbon = isOff && s2 < 0.5;
              float balc = isOff || low ? 0.0 : s3 < 0.4 ? 0.0 : s3 < 0.75 ? step(0.5, mod(id.x + floor(s3 * 8.0), 2.0)) : 1.0;
              bool door = low && id.y < 0.5 && abs(id.x - floor(nb * 0.5)) < 0.25;
              vec2 wa = isOff ? vec2(ribbon ? -1.0 : 0.09, 0.33) : door ? vec2(0.32, -0.02) : vec2(mix(0.27, 0.2, balc), mix(0.3, 0.06, balc));
              vec2 wb = isOff ? vec2(ribbon ? 2.0 : 0.91, 0.9) : door ? vec2(0.68, 0.74) : vec2(1.0 - wa.x, 0.8);
              // muro: hiladas de ladrillo de cerca, o revoco con manchas suaves; paneles con juntas en las oficinas
              float mpp = max(mW.x, mW.y);
              vec3 wall = tint;
              if (brick) {
                // (algo más grande que el de verdad para que se lea desde el coche; la llaga se ensancha con el píxel y no hace moaré)
                vec2 bq = vec2(fu / 0.36, gy / 0.12); bq.x += 0.5 * mod(floor(bq.y), 2.0);
                vec2 bf = fract(bq), bp = mW / vec2(0.36, 0.12);
                float bl = 1.0 - smoothstep(0.011, 0.028, mpp), face2 = smoothstep(0.015, 0.05 + bp.x, bf.x) * smoothstep(0.06, 0.16 + bp.y, bf.y);
                wall = mix(tint * 0.96, mix(mix(tint, vec3(0.66, 0.63, 0.58), 0.7), tint * (0.8 + 0.4 * bhash(floor(bq) + seed * 13.0)), face2), bl);
              } else if (isOff) {
                wall *= (0.93 + 0.12 * h2) * (1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.008 + aw.x, min(f.x, 1.0 - f.x))));
              } else wall *= 0.94 + 0.1 * (0.5 + 0.5 * sin(fu * 0.83 + seed * 40.0) * sin(gy * 0.61 + seed * 9.0));
              // imposta en cada forjado, pilastras en las esquinas y cornisa con su sombra
              float crs = (1.0 - smoothstep(0.035, 0.035 + aw.y, f.y)) * body;
              wall = mix(wall, isOff ? wall * 0.8 : mix(wall, stone, 0.55), crs * (isOff ? 0.6 : step(0.3, s2)));
              wall *= 1.0 - 0.2 * smoothstep(0.96, 1.0, f.y) * body * step(0.3, s2);
              wall = mix(wall, mix(wall, stone, 0.5), (1.0 - smoothstep(0.45, 0.45 + mW.x, min(fu, fw - fu))) * step(0.55, s3));
              float cor = 1.0 - smoothstep(0.42, 0.42 + mW.y, hT), cdy = hT - 0.42;
              wall = mix(wall, stone, cor);
              sun = 1.0 - (1.0 - cor) * (1.0 - smoothstep(0.38 * shd.y - 0.03, 0.38 * shd.y + 0.03, cdy)) * step(0.01, shd.y);
              ao = 1.0 - 0.32 * (1.0 - cor) * (1.0 - smoothstep(0.0, 0.5, cdy));
              // churretes que bajan de la cornisa
              wall *= 1.0 - 0.13 * (0.5 + 0.5 * sin(fu * 7.3 + seed * 30.0) * sin(fu * 2.1 + seed * 11.0)) * (1.0 - smoothstep(0.4, 6.0, hT));
              // hueco, marco y vidrio; montante central (y entre paños en las bandas corridas)
              // la ventana va retranqueada: se ve desplazada según el ángulo, asoman la jamba, el dintel o el alféizar,
              // el sol le echa encima la sombra del hueco y el rincón de arriba queda más oscuro
              vec2 fr = vec2(0.05 / bw, 0.05 / FH), dep = (isOff ? 0.3 : 0.22) / vec2(bw, FH), fq = f - pxy * dep;
              float op = bbox(f, wa, wb, aw) * body, inq = bbox(fq, wa, wb, aw), gl = bbox(fq, wa + fr, wb - fr, aw);
              float mx = ribbon ? min(abs(fq.x - 0.5), min(fq.x, 1.0 - fq.x)) : abs(fq.x - 0.5);
              float mul = 1.0 - smoothstep(fr.x * 0.5, fr.x * 0.5 + aw.x * 1.5, mx);
              sun *= 1.0 - op * (1.0 - bbox(fq + shd * dep, wa, wb, aw));
              ao *= 1.0 - 0.35 * op * smoothstep(wb.y - 0.1, wb.y, fq.y);
              // persiana a medio bajar (lamas de cerca), cortinas a los lados
              float by = wb.y - (wb.y - wa.y) * (0.1 + 0.9 * h3 * h3), blind = door ? 0.0 : step(0.3, h2) * smoothstep(by - aw.y, by + aw.y, fq.y);
              vec3 blindC = isOff ? vec3(0.66, 0.67, 0.66) : s2 < 0.4 ? vec3(0.78, 0.74, 0.66) : s2 < 0.7 ? vec3(0.34, 0.43, 0.36) : vec3(0.5, 0.36, 0.25);
              blindC *= 0.84 + 0.16 * mix(0.5, step(0.4, fract(gy * 18.0)), 1.0 - smoothstep(0.012, 0.03, mW.y));
              float cur = isOff || door ? 0.0 : step(0.5, h1) * smoothstep(0.0, aw.x * 2.0 + 0.004, abs(fq.x - 0.5) - 0.04 - 0.1 * h3);
              vec3 inC = mix(vec3(0.03, 0.035, 0.045), vec3(0.36, 0.34, 0.3), cur);
              inC = mix(inC, blindC, blind);
              if (door) inC = mix(vec3(0.16, 0.1, 0.06), vec3(0.08, 0.14, 0.11), s2) * (0.8 + 0.2 * step(0.08, abs(fq.x - 0.5)));
              vec3 frameC = isOff ? vec3(0.1, 0.105, 0.11) : fract(seed * 5.3) < 0.6 ? vec3(0.84, 0.83, 0.8) : vec3(0.13, 0.12, 0.11);
              float pane = gl * (1.0 - mul * (1.0 - blind));
              col = mix(wall, mix(wall * (fq.y > wb.y ? 0.5 : fq.y < wa.y ? 1.0 : 0.74), mix(frameC, inC, pane), inq), op);
              pane *= inq;
              glassK = door ? 0.0 : op * pane * (1.0 - blind);
              // de noche: ventanas sueltas en las viviendas, grupos por planta en las oficinas; la persiana deja pasar algo de luz
              float on = isOff ? step(0.52, bhash(vec2(floor(id.x / 3.0) + face * 7.0, id.y + seed * 57.0))) * step(0.12, h1) : step(0.64, fract(h1 * 113.7 + 0.2));
              // cada una con su intensidad y su tono (alguna azulada, de tele o fluorescente) y con muebles a contraluz
              float fur = 1.0 - 0.45 * lod * step(fq.y, wa.y + (wb.y - wa.y) * (0.1 + 0.34 * bhash(vec2(floor(fq.x * bw / 0.55) + id.x * 9.0, id.y + seed * 31.0))));
              litK = door ? 0.0 : op * pane * on * mix(mix(0.5, 1.3, smoothstep(wa.y, wb.y, fq.y)) * mix(1.0, 0.8, cur) * fur, 0.32, blind) * (0.5 + 0.75 * fract(h2 * 37.0));
              cool = isOff ? 0.55 + 0.45 * step(0.5, fract(h3 * 9.0)) : step(0.86, h3) + 0.45 * fract(h3 * 17.0);
              if (balc > 0.5) {
                // balcón: losa, barandilla de barrotes con pasamanos y la sombra de la losa del piso de arriba
                // vuela 80 cm: la barandilla se ve desplazada sobre el muro y, desde abajo, asoma la cara inferior de la losa
                vec2 pb = vec2(clamp(pxy.x * 0.8 / bw, -0.3, 0.3), clamp(pxy.y * 0.8 / FH, -0.45, 0.0)), fb = f + pb;
                float bx0 = wa.x - 0.13, bx1 = wb.x + 0.13, inx = bband(f.x + pb.x * 0.5, bx0, bx1, aw.x) * body, dy = (1.0 - f.y) * FH, above = step(id.y + 1.5, nf);
                float inr = bband(fb.x, bx0, bx1, aw.x) * body;
                float slab = inx * bband(f.y, -0.01, 0.045 - pb.y, aw.y), edge = inr * bband(fb.y, -0.01, 0.045, aw.y);
                float bars = mix(0.3, step(fract((fu + pb.x * bw) / 0.11), 0.24), 1.0 - smoothstep(0.02, 0.05, mW.x));
                float rail = inr * max(bband(fb.y, 0.045, 0.34, aw.y) * bars, bband(fb.y, 0.33, 0.362, aw.y));
                col = mix(col, stone * 0.45, slab * (1.0 - edge));
                col = mix(col, stone * 0.95, edge);
                col = mix(col, s2 < 0.55 ? vec3(0.055, 0.06, 0.065) : vec3(0.78, 0.77, 0.74), rail);
                float cov = max(max(slab, edge), rail); glassK *= 1.0 - cov; litK *= 1.0 - 0.85 * cov;
                sun *= 1.0 - above * step(0.01, shd.y) * bband(f.x + shd.x * dy / max(shd.y, 0.05) / bw, bx0, bx1, aw.x) * (1.0 - smoothstep(0.85 * shd.y - 0.04, 0.85 * shd.y + 0.04, dy));
                ao *= 1.0 - 0.3 * above * inx * (1.0 - smoothstep(0.0, 0.35, dy));
              } else if (!isOff && !door) {
                // alféizar de piedra con su sombra y churretes debajo; recerco claro (o dintel, en el ladrillo)
                float sill = bbox(f, vec2(wa.x - 0.03, wa.y - 0.04), vec2(wb.x + 0.03, wa.y), aw) * body;
                float sur = (bbox(f, wa - vec2(brick ? 0.035 : 0.03, 0.0), wb + vec2(brick ? 0.035 : 0.03, 0.06), aw) * body - op) * (brick ? step(wb.y, f.y) : step(0.45, fract(s3 * 5.0)));
                col = mix(col, stone, max(sill * (1.0 - op), max(sur, 0.0)));
                float t = (wa.y - 0.04 - f.y) / (wa.y - 0.04), under = step(0.0, t) * bband(f.x, wa.x - 0.03, wb.x + 0.03, aw.x) * body;
                ao *= 1.0 - 0.34 * under * (1.0 - smoothstep(0.0, 0.16, t));
                col *= 1.0 - 0.16 * under * (1.0 - t) * (0.3 + 0.7 * h2) * (0.5 + 0.5 * sin(fu * 31.0 + h1 * 20.0));
              }
            }
            if (roofF < 0.5 && gy >= G) {
              // tono medio de la fachada (lo que se ve de lejos) y mezcla con el detalle
              float wf = isGls ? 0.8 : isOff ? (s2 < 0.5 ? 0.55 : 0.46) : 0.26;
              vec3 colF = isGls ? mix(vec3(0.05), tint, 0.12) : mix(tint * (brick ? 0.92 : 0.97), vec3(0.2, 0.2, 0.19), wf * 0.9);
              col = mix(mix(tint, colF, body), col, lod); glassK = mix(wf * 0.62 * body, glassK, lod);
              litK = mix(wf * body * (isOff ? 0.36 : 0.26), litK, lod); cool = mix(isOff ? 0.6 : 0.15, cool, lod);
              sun = mix(1.0, sun, lod); ao = mix(1.0, ao, lod);
            }
            // los vidrios reflejan el cielo según desde dónde se miren (más de refilón), cada paño con una inclinación algo distinta, y destellan con el sol
            float fc = 1.0 - max(dot(eyeV, nV), 0.0), fres = fc * fc * fc;
            vec3 rV = reflect(-eyeV, nV); float ru = dot(rV, upV) + (h1 - 0.5) * 0.24 * lod;
            vec3 skyR = mix(uSkyLo * mix(0.4, 1.0, smoothstep(-0.2, 0.12, ru)), uSkyHi, smoothstep(0.08, 0.85, ru));
            bEm += skyR * gt * glassK * mix(isGls ? 0.34 : 0.22, 1.0, fres) * 0.8
              + sunC * glassK * pow(max(dot(rV, sunV), 0.0), 90.0) * 1.2
              + mix(uWin * vec3(1.0, 0.84, 0.6), dot(uWin, vec3(0.3333)) * vec3(0.8, 0.94, 1.12), min(cool, 1.0)) * litK * 1.2;
            bSun = sun;
            diffuseColor.rgb = col * ao * mix(0.72, 1.0, smoothstep(-1.0, 8.0, gy + roofF * 99.0));
          }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += bEm;')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= bSun;   // sombras arrojadas del relieve fingido');
    };
    const rock = new THREE.IcosahedronGeometry(1, 1), rpos = rock.attributes.position;
    for (let i = 0; i < rpos.count; i++) {
      const x = rpos.getX(i), y = rpos.getY(i), z = rpos.getZ(i), k = 0.8 + 0.4 * vnoise(x * 3 + 5, y * 3 + z * 2 + 9);
      rpos.setXYZ(i, x * k, Math.max(-0.2, y * k * 0.7), z * k);
    }
    rock.computeVertexNormals();
    const steel = new THREE.MeshLambertMaterial({ color: 0x4a4f55 });
    const lampGeo = mergeSimple([
      [new THREE.CylinderGeometry(0.07, 0.11, 9, 8).translate(0, 4.5, 0), 0],
      [new THREE.BoxGeometry(2.6, 0.1, 0.12).translate(1.25, 9, 0), 0],
      [new THREE.BoxGeometry(0.7, 0.12, 0.3).translate(2.4, 8.94, 0), 1],
    ]);
    this.lampHead = new THREE.MeshLambertMaterial({ color: 0x777777, emissive: 0xffe2b0, emissiveIntensity: 0 });
    // valla publicitaria de ADS.w × ADS.h m (22 × 11) sobre dos mástiles, con pasarela y focos
    const BW = ADS.w, BH = ADS.h, BY = 8 + BH / 2;
    const bbGeo = mergeSimple([
      [new THREE.PlaneGeometry(BW, BH).translate(0, BY, 0.2), 0],
      [new THREE.BoxGeometry(BW + 0.6, BH + 0.6, 0.36).translate(0, BY, 0), 1],
      ...[-BW * 0.27, BW * 0.27].map((x) => [new THREE.CylinderGeometry(0.5, 0.62, 8.6, 10).translate(x, 4.3, -0.45), 1]),
      [new THREE.BoxGeometry(BW + 0.6, 0.14, 1.3).translate(0, 7.75, 0.7), 1],
      ...[-0.4, -0.24, -0.08, 0.08, 0.24, 0.4].map((k) => [new THREE.BoxGeometry(0.6, 0.18, 1).translate(k * BW, 7.95, 1.5), 2]),
    ]);
    this.adLamp = new THREE.MeshLambertMaterial({ color: 0x555555, emissive: 0xfff0d0, emissiveIntensity: 0 });
    this.adMats = bb.map((map) => new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0 }));
    const postGeo = mergeSimple([
      [new THREE.BoxGeometry(0.12, 1.05, 0.05).translate(0, 0.52, 0), 0],
      [new THREE.BoxGeometry(0.125, 0.16, 0.055).translate(0, 0.86, 0), 1],
    ]);
    const postMat = [new THREE.MeshLambertMaterial({ color: 0xe8e8e8 }), new THREE.MeshLambertMaterial({ color: 0x222222, emissive: 0xffb020, emissiveIntensity: 0.25 })];
    const tx = ROAD_HALF + 2.3;
    const towerGeo = mergeSimple([
      [new THREE.BoxGeometry(2.4, TOWER_H + 26, 3.2).translate(-tx, (TOWER_H - 26) / 2, 0), 0],
      [new THREE.BoxGeometry(2.4, TOWER_H + 26, 3.2).translate(tx, (TOWER_H - 26) / 2, 0), 0],
      [new THREE.BoxGeometry(tx * 2, 2.8, 2.6).translate(0, TOWER_H - 1.4, 0), 0],
      [new THREE.BoxGeometry(tx * 2, 2.2, 2.4).translate(0, 25, 0), 0],
      [new THREE.BoxGeometry(tx * 2, 2.6, 2.6).translate(0, -4, 0), 0],
    ]);
    this.steelMat = new THREE.MeshLambertMaterial({ color: 0x8a9096 });
    const cable = (map) => new THREE.MeshLambertMaterial({ map, alphaTest: 0.22, side: THREE.DoubleSide });
    this.cableMats = [cable(cab.main), cable(cab.side)];
    const cabGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const defs = [
      ['leafy', crossQuad(9, 9), leaf(T.leafy, 9, 5.5, 3.9, 3, 0.05), 646],
      ['palm', crossQuad(10, 10), leaf(T.palm, 10, 6.8, 3.6, 2.6, 0.12), 510],
      ['bush', crossQuad(3.2, 1.6), leaf(T.bush, 1.6, 0.7, 1.4, 0.8, 0.015), 884],
      ['cypress', crossQuad(3.6, 13), leaf(T.cypress, 13, 6.5, 1.5, 6.5, 0.07), 442],
      ['upine', crossQuad(11, 12), leaf(T.upine, 12, 9.5, 5, 1.8, 0.05), 714],
      ['cherry', crossQuad(8.5, 8.5), leaf(T.cherry, 8.5, 5.2, 3.6, 2.6, 0.05), 340],
      ['spine', crossQuad(6, 12), leaf(T.spine, 12, 5, 2.6, 6, 0.04), 2380],
      ['fir', crossQuad(6.5, 13), leaf(T.fir, 13, 5.4, 2.8, 6.5, 0.04), 2380],
      ['acacia', crossQuad(15, 9.5), leaf(T.acacia, 9.5, 7.6, 6.8, 1.5, 0.04), 520],
      ['cactus', crossQuad(3.4, 6.8), leaf(T.cactus, 6.8, 3.4, 1.2, 3.2, 0), 520],
      ['jungle', crossQuad(13, 17), leaf(T.leafy, 17, 10.5, 5.6, 5.4, 0.05), 1400],
      ['rock', rock, new THREE.MeshLambertMaterial({ color: 0x8d7b6a }), 442],
      ['lamp', lampGeo, [steel, this.lampHead], 170],
      ['build', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), this.buildMat, 476],
      ['post', postGeo, postMat, 306],
      ...this.adMats.map((m, k) => ['bb' + k, bbGeo, [m, steel, this.adLamp], 4]),
      ['pier', new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0), new THREE.MeshLambertMaterial({ color: 0x8f8b82 }), 60],
      ['tower', towerGeo, this.steelMat, 6],
      ['cabM', cabGeo, this.cableMats[0], 6],
      ['cabS', cabGeo, this.cableMats[1], 12],
    ];
    this.inst = {};
    this.typeIds = {};
    defs.forEach(([name, geo, mat, cap], id) => {
      const m = new THREE.InstancedMesh(geo, mat, cap);
      m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.inst[id] = m; this.typeIds[name] = id; scene.add(m);
    });
    this.nTypes = defs.length;
    const bm = this.inst[this.typeIds.build];
    bm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(bm.instanceMatrix.count * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);

    // halos de farolas
    this.glowTex = TX.glowTexture();
    this.lampGlowGeo = new THREE.BufferGeometry();
    this.lampGlowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.lampGlowMat = new THREE.PointsMaterial({ map: this.glowTex, size: 6.5, sizeAttenuation: true, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffd9a0, fog: false, toneMapped: false });
    this.lampGlow = new THREE.Points(this.lampGlowGeo, this.lampGlowMat); this.lampGlow.frustumCulled = false; scene.add(this.lampGlow);

    // cielo, telón de fondo y monumento de la ciudad
    this.skyU = skyUniforms();
    const skyGeo = new THREE.SphereGeometry(900, 32, 20);
    this.sky = new THREE.Mesh(skyGeo, new THREE.ShaderMaterial({ uniforms: this.skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS,
      side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    this.sky.renderOrder = -10; this.sky.frustumCulled = false; scene.add(this.sky);
    const bd = TX.backdropTextures();
    const mkBack = (map) => {
      const u = { map: { value: map }, uNear: { value: new THREE.Color() }, uFar: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uWin: { value: new THREE.Color(0, 0, 0) } };
      const m = new THREE.Mesh(new THREE.CylinderGeometry(860, 860, 230, 64, 1, true), new THREE.ShaderMaterial({ uniforms: u, vertexShader: BACK_VS, fragmentShader: BACK_FS,
        side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
      m.renderOrder = -9; m.frustumCulled = false; scene.add(m); m.userData.u = u; return m;
    };
    this.mountains = mkBack(bd.mountains); this.skyline = mkBack(bd.skyline);
    this.skyline.rotation.y = 1.3;
    // monumentos: de cerca, con luz, niebla y ventanas; de lejos, como silueta de la ciudad
    this.monU = { uGlow: { value: 0.5 }, uWin: { value: new THREE.Color() }, uSkyLo: { value: new THREE.Color() }, uSkyHi: { value: new THREE.Color() } };
    this.monMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffe2b8, emissiveIntensity: 0 });
    this.monMat.onBeforeCompile = (sh) => {
      for (const k in this.monU) sh.uniforms[k] = this.monU[k];
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; varying vec3 vOP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vOP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying vec3 vOP; uniform float uGlow; uniform vec3 uWin, uSkyLo, uSkyHi;')
        .replace('#include <emissivemap_fragment>', `
          float wsel = step(0.25, vGlow) * step(vGlow, 0.75), wsc = vGlow < 0.42 ? 2.6 : 1.0, isGlass = step(0.42, vGlow);
          vec2 wg = vec2(vOP.y / (3.6 * wsc), (vOP.x + vOP.z) / (3.0 * wsc)), wf = fract(wg);
          float win = wsel * step(0.2, wf.x) * step(0.16, wf.y);
          float wh = fract(sin(dot(floor(wg), vec2(12.9898, 78.233))) * 43758.5453);
          // los vidrios reflejan el cielo, con un tono algo distinto en cada paño; los huecos de piedra quedan en sombra
          vec3 glass = mix(uSkyLo, uSkyHi, 0.3 + 0.7 * wh) * (0.6 + 0.4 * wh);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 0.42, glass, isGlass * 0.85), win);
          // sillares con ligera variación y base algo más oscura
          float gr = fract(sin(dot(floor(vOP.xy * 0.6 + vOP.z * 0.6), vec2(41.3, 289.1))) * 9871.3);
          diffuseColor.rgb *= (0.93 + 0.14 * gr * (1.0 - win)) * mix(0.72, 1.0, smoothstep(0.0, 16.0, vOP.y));
          totalEmissiveRadiance = vColor.rgb * (emissive * (1.0 - win) + step(0.75, vGlow) * uGlow) + uWin * win * step(0.52, wh) * isGlass + glass * win * isGlass * 0.3;`);
    };
    this.monPool = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), this.monMat); m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
    // calle de boxes de los circuitos (pits.js): una sola malla, que se coloca en la vuelta que esté a la vista
    this.pitMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.monMat); this.pitMesh.visible = false; scene.add(this.pitMesh); this.pitZ = null;
    this.farU = { uFog: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uVis: { value: 0.6 }, uGlow: { value: 0.5 } };
    this.farMat = new THREE.ShaderMaterial({ uniforms: this.farU, vertexShader: FAR_VS, fragmentShader: FAR_FS, vertexColors: true, fog: false, toneMapped: false });
    this.far = new THREE.Group(); this.far.userData.stage = -1; scene.add(this.far);

    // mar
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x0b4a5e, roughness: 0.22, metalness: 0.1, envMapIntensity: 1.1 }));
    this.sea.frustumCulled = false; scene.add(this.sea);

    // luces
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2); scene.add(this.sun); scene.add(this.sun.target);
    scene.fog = new THREE.Fog(0xffffff, 150, (WIN_AHEAD - 8) * SEG);
    this.shadows = false; this.shPass = false; this.shGoal = 0; this.shK = 0;
    this._fw = new THREE.Vector3(); this._sx = new THREE.Vector3(); this._sy = new THREE.Vector3();

    // pórticos
    const mkGantry = (text) => {
      const gr = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.6, metalness: 0.5 });
      const banner = new THREE.MeshBasicMaterial({ map: TX.gantryTexture(text), toneMapped: false });
      const w = (ROAD_HALF + 1.4) * 2;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, 0.5), [dark, dark, dark, dark, banner, dark]); beam.position.y = 8;
      gr.add(beam);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8, 0.5), dark); p.position.set(s * (w / 2 - 0.25), 4, 0); gr.add(p); }
      gr.visible = false; scene.add(gr); gr.userData.banner = banner; return gr;
    };
    this.gStart = mkGantry(tl('SALIDA')); this.gCtrl = mkGantry(tl('CONTROL')); this.gMeta = mkGantry(tl('META'));
    // señales de carretera: laterales (ciudad, distancias) y pórticos de bifurcación; cada una con su lienzo
    const galv = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.5, metalness: 0.7 }), back = new THREE.MeshStandardMaterial({ color: 0x6f7478, roughness: 0.6, metalness: 0.4 });
    this.signMats = [];
    const mkSign = (wide) => {
      const gr = new THREE.Group(), t = TX.signTexture(wide ? 1024 : 512, wide ? 320 : 256);
      const face = new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0 }); this.signMats.push(face);
      const pw = wide ? 16.4 : 8, ph = wide ? 5.125 : 4, py = wide ? 8.7 : 5.2, top = py + ph / 2;
      const p = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.1), [back, back, back, back, face, back]); p.position.set(0, py, 0.2); gr.add(p);
      if (wide) {
        const w = pw + 1.4;
        for (const y of [py - ph / 2 + 0.3, top - 0.3]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, 0.35), galv); b.position.set(0, y, -0.1); gr.add(b); }
        for (const sd of [-1, 1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.45, top + 3, 0.45), galv); q.position.set(sd * w / 2, (top - 3) / 2, -0.1); gr.add(q); }
      } else for (const sd of [-1, 1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.22, top + 4, 0.22), galv); q.position.set(sd * 2.6, (top - 4) / 2, 0.05); gr.add(q); }
      gr.visible = false; gr.userData = { tex: t, key: '' }; scene.add(gr); return gr;
    };
    this.signs = [mkSign(false), mkSign(false), mkSign(false), mkSign(true), mkSign(true)];
    this.signList = []; this.signClear = new Map();
    // Carteles de frenada de los trazados de autor (200, 150, 100 y 50 m antes de cada curva lenta, por fuera) y de
    // entrada a boxes: un cartel con su poste; la cara se cambia según lo que toque enseñar
    const bFace = (txt, bg, fg) => {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 144; const g = cv.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, 256, 144); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(7, 7, 242, 130);
      g.fillStyle = fg; g.font = '900 ' + (txt.length > 2 ? 96 : 112) + 'px system-ui, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 78);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      return new THREE.MeshBasicMaterial({ map: t, color: 0xd8d8d8 });
    };
    this.boardMats = { 200: bFace('200', '#f4f3ee', '#15171a'), 150: bFace('150', '#f4f3ee', '#15171a'), 100: bFace('100', '#f4f3ee', '#15171a'), 50: bFace('50', '#f4f3ee', '#c81e12'), BOX: bFace('BOX', '#ffb020', '#15171a') };
    const bGeo = new THREE.BoxGeometry(2.7, 1.5, 0.08), bPost = new THREE.BoxGeometry(0.14, 2.6, 0.14);
    this.boardPool = [];
    for (let k = 0; k < 18; k++) {
      const gr = new THREE.Group(), pn = new THREE.Mesh(bGeo, [back, back, back, back, this.boardMats[100], back]); pn.position.y = 2.55; gr.add(pn);
      const ps = new THREE.Mesh(bPost, galv); ps.position.set(0, 0.9, -0.1); gr.add(ps);
      gr.visible = false; gr.userData.panel = pn; scene.add(gr); this.boardPool.push(gr);
    }
    this.boards = [];

    this.envMaps = [];
    this._prepare();
  }

  // Mapa de reflejos del cielo de la etapa i (se genera la primera vez que hace falta)
  envMap(i) {
    if (this.envMaps[i]) return this.envMaps[i];
    if (!this.pm) {
      this.pm = new THREE.PMREMGenerator(this.renderer); this.pmScene = new THREE.Scene(); this.pmU = skyUniforms(); this.pmU.uEnv.value = 1; this.pmEnv = new Env();
      this.pmScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), new THREE.ShaderMaterial({ uniforms: this.pmU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, toneMapped: false })));
    }
    applySky(this.pmU, this.pmEnv.set(i, i, 0));
    return (this.envMaps[i] = this.pm.fromScene(this.pmScene, 0, 1, 500).texture);
  }
  // Deja listo lo que la misión va a necesitar, para que no haya parones en carrera
  _prepare() {
    const ids = [...this.track.route]; if (this.track.fork) ids.push(this.track.fork.alt);
    for (const id of ids) { this.envMap(id); STAGES[id].mon.forEach(monument); }
    if (this.track.plan) for (const m of this.track.plan.mons) monument(m.id);
  }

  // Monumentos de la etapa st: dónde van, a qué lado y hacia dónde miran
  _slots(st) {
    let L = this.slots.get(st);
    if (L) return L;
    L = []; this.slots.set(st, L);
    const tr = this.track;
    if (tr.plan) return this._lapSlots(st, L);
    if (st < 0 || st >= MIS_STAGES) return L;
    const D = STAGES[tr.stage(st)], coast = D.kind === 'coast', fk = tr.fork;
    tr.ensure((st + 1) * STAGE_SEGS + 80);
    const all = D.mon.map(monument), sea = coast ? all.filter((m) => m.sea) : [], land = sea.length ? all.filter((m) => !m.sea) : all;
    let nl = 0, ns = 0;
    SLOTS.forEach((s0, k) => {
      const M = sea.length && k % 2 ? sea[ns++ % sea.length] : land[nl++ % land.length];
      if (!M) return;
      const mg = Math.ceil(M.R / SEG) + 26;
      let seg = -1;
      for (const d of [0, 50, -50, 100, -100]) {
        const c = st * STAGE_SEGS + s0 + d;
        if (c >= tr.px.length - 2 || (fk && c > fk.a - mg - 20 && c < fk.b + mg)) continue;     // ni en la bifurcación ni más allá de lo trazado
        if (!tr.featNear(c, mg)) { seg = c; break; }
      }
      if (seg < 0 || (L.length && seg - L[L.length - 1].seg < 110)) return;
      const side = M.sea ? 1 : coast ? -1 : (k + tr.seed) % 2 ? 1 : -1, e = (M.sea ? 56 : 14) + M.R, d = side * (ROAD_HALF + e), h = tr.hd[seg];
      const x = tr.px[seg] + Math.cos(h) * d, z = tr.pz[seg] + Math.sin(h) * d, q = Math.max(0, seg - 45);
      L.push({ M, seg, side, e, x, z, y: M.sea ? SEA_Y : tr.py[seg] - 0.5, R: M.R, sea: M.sea, rot: Math.atan2(tr.px[q] - x, tr.pz[q] - z) });
    });
    return L;
  }

  // Trazado de autor: los monumentos van donde dice el trazado (los mismos en cada vuelta), al lado indicado o, si
  // no se indica, al que tenga más sitio; ninguno donde no quepa
  _lapSlots(st, L) {
    const tr = this.track, P = tr.plan, a = st * STAGE_SEGS, b = a + STAGE_SEGS;
    if (st < 0 || !P.mons.length) return L;
    tr.ensure(b + 80);
    for (let lap = Math.floor((a - START_SEG) / P.n); lap <= Math.floor((b - START_SEG) / P.n); lap++) {
      if (lap < 0 || (!P.loop && lap > 0)) continue;
      for (const m of P.mons) {
        const seg = START_SEG + lap * P.n + m.i;
        if (seg < a || seg >= b || seg < 30) continue;
        const M = monument(m.id); if (!M) continue;
        const cl = tr.clearance(seg), e = M.side ? M.gap + M.hd : (M.sea ? 56 : 14) + M.R, need = ROAD_HALF + e + (M.side ? M.hd : M.R) + 6;
        const side = M.sea ? 1 : m.side || (cl[0] >= cl[1] ? -1 : 1);      // el mar queda siempre a la derecha, también en sentido contrario
        if (cl[side < 0 ? 0 : 1] < need) continue;
        const d = side * (ROAD_HALF + e), h = tr.hd[seg], x = tr.px[seg] + Math.cos(h) * d, z = tr.pz[seg] + Math.sin(h) * d, q = Math.max(0, seg - 45);
        // las piezas de borde de pista (gradas, boxes) van paralelas a la calzada y mirando hacia ella
        L.push({ M, seg, side, e, x, z, y: M.sea ? SEA_Y : tr.py[seg] - 0.5, R: M.R, sea: M.sea, rot: M.side ? Math.atan2(-side * Math.cos(h), -side * Math.sin(h)) : Math.atan2(tr.px[q] - x, tr.pz[q] - z) });
      }
    }
    L.sort((p, q) => p.seg - q.seg);
    return L;
  }

  // calzada de carretera o de circuito (pianos, sin líneas de carril); la de circuito se pinta la primera vez que hace falta
  // y los firmes de especialidad (surf: tierra, arcilla, hielo, nieve, karting), que además cambian el quitamiedos por su protección
  _surface(race, surf) {
    const k = surf ? surf.tex : race ? 'race' : 'road';
    if (!this.roadTex[k]) this.roadTex[k] = surf ? TX.surfaceTexture(this.aniso, k) : TX.roadTexture(this.aniso, true);
    if (this.roadMat.map !== this.roadTex[k]) { this.roadMat.map = this.roadTex[k]; this.roadMat.needsUpdate = true; }
    const rk = surf ? surf.rail : 'rail', rm = this.railMat;
    if (!this.railTex[rk]) this.railTex[rk] = TX.barrierTexture(rk);
    if (rm.map !== this.railTex[rk]) { rm.map = this.railTex[rk]; rm.metalness = surf ? 0 : 0.7; rm.roughness = surf ? 0.9 : 0.45; rm.envMapIntensity = surf ? 0.3 : 0.9; rm.needsUpdate = true; }
    this.surf = surf || null; this.railH = surf ? surf.railH : 0.8;
  }
  reset(track) {
    this.track = track; this.env.track = track; this._surface(!!track.plan && track.kerbs, track.surf); this.segs.clear(); this.slots.clear(); this.signs.forEach((g) => (g.userData.key = '')); this.i0 = -1; this._prepare();
    this.pitZ = track.pitZ || null; this.pitMesh.geometry.dispose(); this.pitMesh.geometry = this.pitZ ? pitSetGeometry(track, this.pitZ) : new THREE.BufferGeometry(); this.pitMesh.visible = false;
    this._signs();
  }
  // Tras elegir ramal en una bifurcación: lo ya construido no cambia (los dos ramales son simétricos), pero hay
  // que rehacer la ventana para que la malla principal siga al ramal elegido
  forkChosen() { this.i0 = -1; this._signs(); }

  // Señales de la misión: entrada a cada ciudad (con la carretera por la que se circula), distancias a las
  // siguientes y pórticos antes de la bifurcación. Ninguna dentro de la zona de dos ramales.
  _signs() {
    const tr = this.track, fk = tr.fork, L = [], [bg, fg] = SIGN_COLORS[tr.def(0).mission] || SIGN_COLORS[0];
    const name = (k) => STAGES[tr.stage(k)].name, km = (n) => dec((n * SEG / 1000).toFixed(1)) + ' km';
    for (let k = 0; k < (tr.plan ? 0 : tr.goal); k++) {      // en un trazado de autor no hay paneles de carretera
      const S0 = k * STAGE_SEGS, rd = roadOf(name(k));
      L.push({ i: S0 + (k ? 40 : START_SEG + 36), d: { kind: 'city', bg, fg, city: name(k), id: rd[0], name: rd[1] } });
      for (const o of [250, 500, 750]) {
        const i = S0 + o, rows = [];
        if (fk && i > fk.a - 300 && i < fk.b + 20) continue;
        for (let q = k + 1; q < tr.goal; q++) {
          // antes de la bifurcación aún no se sabe por cuál de las dos ciudades se pasará
          if (fk && q === fk.k && i < fk.a) rows.push([STAGES[fk.right].name, km(q * STAGE_SEGS - i)], [STAGES[fk.left].name, km(q * STAGE_SEGS - i)]);
          else rows.push([name(q), km(q * STAGE_SEGS - i)]);
        }
        if (!rows.length) rows.push([tl('META'), km(tr.goal * STAGE_SEGS - i)]);
        L.push({ i, d: { kind: 'dist', bg, fg, rows } });
      }
    }
    if (fk) {
      const side = (st) => ({ city: STAGES[st].name, id: roadOf(STAGES[st].name)[0] });
      for (const [o, dist] of [[250, '1000 m'], [125, '500 m'], [8, '']]) L.push({ i: fk.a - o, wide: true, d: { kind: 'fork', bg, fg, left: side(fk.left), right: side(fk.right), dist } });
      // panel en la isleta, entre los dos ramales, donde ya hay sitio para él
      tr.ensure(fk.a + 90); const j = fk.cl.findIndex((c) => c >= ROAD_HALF + RAIL_OFF + 5.2);
      if (j > 0) L.push({ i: fk.a + j, gore: true, d: { kind: 'gore', bg, fg, left: STAGES[fk.left].name, right: STAGES[fk.right].name } });
    }
    // carteles de frenada: curvas que piden frenar (radio de menos de ~125 m) a las que se llega por un tramo casi recto
    this.boards = [];
    if (tr.plan) {
      const P = tr.plan, n = P.n, at = (i) => P.cp[P.loop ? ((i % n) + n) % n : Math.min(Math.max(i, 0), n - 1)], C0 = 0.008;
      for (let i = 0; i < n; i++) {
        if (Math.abs(at(i)) < C0 || Math.abs(at(i - 1)) >= C0 || (!P.loop && i < 55)) continue;
        let m = 0; for (let d = 2; d <= 31; d++) m += Math.abs(at(i - d));
        if (m / 30 > 0.0035) continue;
        let pk = 0, sg = 1; for (let d = 0; d < 40; d++) { const c = at(i + d); if (Math.abs(c) > pk) { pk = Math.abs(c); sg = Math.sign(c) || 1; } }
        for (const d of pk >= 0.014 ? [200, 150, 100, 50] : [150, 100, 50]) this.boards.push({ p: (((i - Math.round(d / SEG)) % n) + n) % n, lab: d, side: -sg });
      }
      // junto a la calle de boxes los carteles de frenada pasan al otro lado; el de BOX, donde empieza la entrada guiada
      const PZ = this.pitZ;
      if (PZ) for (const b of this.boards) { const u = pitU(PZ, START_SEG + b.p); if (b.side === PZ.side && u > PIT.in0 - 12 && u < PIT.out1 + 12) b.side = -b.side; }
      if (PZ && tr.pits) this.boards.push({ p: (((Math.round((PZ.B - PIT.guide) / SEG)) % n) + n) % n, lab: 'BOX', side: PZ.side, pit: true });
    }
    L.sort((p, q) => p.i - q.i);
    let nn = 0, nw = 0;
    for (const e of L) { e.g = e.wide ? this.signs[3 + nw++ % 2] : this.signs[nn++ % 3]; e.key = e.i + JSON.stringify(e.d); }
    this.signList = L;
    const C = (this.signClear = new Map());
    for (const e of L) for (let i = e.gore ? fk.a : e.i - (e.wide ? 10 : 18); i <= e.i + 3; i++) C.set(i, e.gore ? [60, 0] : e.wide ? [7, 7] : [0, 17]);
  }

  // ¿Lleva farolas la etapa? Las de ciudad, siempre. En un circuito, además, cuando se va a ver poco: de noche,
  // con lluvia cerrada o niebla, o si el jugador ha pedido noche o niebla (lit, que el juego fija antes de reset).
  hasLamps(D) { return D.lamps || (!!this.track.plan && (this.lit || D.night >= 0.3 || D.fogFar <= 560)); }

  seg(i) {
    let s = this.segs.get(i);
    if (s) return s;
    const tr = this.track; tr.ensure(i + RAMP_B + 4);
    // en una bifurcación el tramo se construye siempre sobre el ramal derecho (su simétrico se dibuja aparte):
    // cl = distancia al eje de simetría, que el lado izquierdo no puede cruzar
    // En un trazado de autor, cada lado llega hasta donde empieza el terreno de otro tramo (interior de una curva
    // cerrada, la otra pata de una horquilla): clr = [izquierda, derecha, altura al otro lado izq., der.]
    const fk = tr.fork, cl = tr.clearAt(i), inF = cl < Infinity, clr = tr.plan ? tr.clearance(i) : null;
    const CL = clr ? (side) => clr[side < 0 ? 0 : 1] : (side) => (side < 0 ? cl : Infinity);
    const cx = tr.wx[i], cy = tr.py[i], cz = tr.wz[i], h = tr.wh[i], rx = Math.cos(h), rz = Math.sin(h), bank = tr.bk[i] * (inF && fk.side < 0 ? -1 : 1);
    // pasada la bifurcación por el ramal izquierdo, el relieve enlaza con el simétrico del derecho
    const mb = fk && fk.side < 0 && i > fk.b ? 1 - smooth(fk.b, fk.b + 24, i) : 0;
    const { a, b, t } = stageMix(i, tr);
    // monumentos cercanos: el terreno se allana a su alrededor y se despeja el decorado
    const mons = this._slots(Math.floor(i / STAGE_SEGS)).filter((m) => Math.hypot(cx - m.x, cz - m.z) < m.R + 300);
    // túnel o puente cercano
    const f = tr.featNear(i, RAMP_B);
    let wB = 0, bed = 0, wT = 0, inT = false, onB = false;
    if (f && f.type === 2) {
      wB = smooth(f.a, f.a + RAMP_B, i) * (1 - smooth(f.b - RAMP_B, f.b, i)); onB = i >= f.a && i <= f.b;
      bed = f.coast ? SEA_Y - 2.5 : f.y - BR_DEPTH;
    } else if (f) { wT = smooth(f.a - RAMP_T, f.a, i) * (1 - smooth(f.b, f.b + RAMP_T, i)); inT = i >= f.a && i <= f.b; }
    const tp = new Float32Array(TS * 3), tc = new Float32Array(TS * 3);
    // calle de boxes: a su lado el terreno queda llano a la altura de la calzada y sin decorado
    const PZ = this.pitZ, pu = PZ ? pitU(PZ, i) : 0, pw = PZ ? smooth(PIT.in0 - 20, PIT.in0 - 6, pu) * (1 - smooth(PIT.out1 + 6, PIT.out1 + 20, pu)) : 0;
    const H = (side, k, e) => {
      const d = side * (ROAD_HALF + e), wx = cx + rx * d, wz = cz + rz * d, ey = cy - bank * side * ROAD_HALF;
      let y = terrH(a, side, k, e, ey, wx, wz);
      if (mb > 0 && k >= 3) { MO.x = wx; MO.z = wz; tr.mirror(MO); y = lerp(y, terrH(a, -side, k, e, ey, MO.x, MO.z), mb); }
      if (t > 0) y = lerp(y, terrH(b, side, k, e, ey, wx, wz), t);
      if (k >= 3) for (const m of mons) if (!m.sea && m.side === side) { const dd = Math.hypot(wx - m.x, wz - m.z); if (dd < m.R + 120) y = lerp(m.y, y, smooth(m.R + 8, m.R + 120, dd)); }
      if (wB > 0) y = lerp(y, bed + vnoise(wx / 23, wz / 23) * 1.2, wB);
      if (wT > 0 && k >= 3) y = lerp(y, Math.max(y, ey + TUN_H + smooth(4, 70, e) * 7), wT);
      return y;
    };
    for (let q = 0; q < TS; q++) {
      const side = q < E.length ? -1 : 1, k = side < 0 ? E.length - 1 - q : q - E.length, e = E[k];
      let d = side * (ROAD_HALF + e), y;
      if (clr) {
        // el relieve se allana hacia la línea de encuentro, a media altura entre las dos calzadas
        const c = clr[side < 0 ? 0 : 1], ys = (cy + clr[side < 0 ? 2 : 3]) / 2 - 0.25;
        if (ROAD_HALF + e >= c) { d = side * c; y = ys; }
        else { y = H(side, k, e); if (c < Infinity && k >= 2) y = lerp(y, ys, smooth(c * 0.45, c, ROAD_HALF + e)); }
      } else if (side < 0 && ROAD_HALF + e > cl) { d = -cl; y = cl - ROAD_HALF < 1.4 ? cy - 0.12 : H(side, k, cl - ROAD_HALF); }      // hasta el eje de simetría y no más
      else y = H(side, k, e);
      if (pw > 0 && side === PZ.side && k >= 1 && k <= 4 && Math.abs(d) === ROAD_HALF + e) y = lerp(y, cy - bank * side * ROAD_HALF - 0.1, pw);
      const wx = cx + rx * d, wz = cz + rz * d;
      tp[q * 3] = rx * d; tp[q * 3 + 1] = y - cy; tp[q * 3 + 2] = rz * d;
      const ca = terrC(a, side, k, y, wx, wz), r0 = ca[0], g0 = ca[1], b0 = ca[2];
      const cb = t > 0 ? terrC(b, side, k, y, wx, wz) : ca;
      const sh = inT && k <= 2 ? 0.3 : 1 - 0.4 * wB;
      tc[q * 3] = lerp(r0, cb[0], t) * sh; tc[q * 3 + 1] = lerp(g0, cb[1], t) * sh; tc[q * 3 + 2] = lerp(b0, cb[2], t) * sh;
    }
    // decorado: [tipo, x, y, z, sx, sy, sz, giro, r, g, b] por elemento
    const items = [], lamps = [], rng = mulberry32(i * 7919 + tr.seed), ID = this.typeIds;
    let ad = null;
    const raw = (type, d, y, sx, sy, sz, rot, tint) => items.push(type, rx * d, y, rz * d, sx, sy, sz, rot, tint ? tint[0] : 1, tint ? tint[1] : 1, tint ? tint[2] : 1);
    const sc = this.signClear.get(i);     // junto a una señal no se planta nada que la tape
    const put = (type, side, e, sx, sy, sz, rot, sink = 0.25, tint) => (ROAD_HALF + e > CL(side) - 1.5) || (pw > 0.05 && side === PZ.side && e < 26) || (sc && e > 1.5 && e < sc[side < 0 ? 0 : 1]) || raw(type, side * (ROAD_HALF + e), H(side, e < 1.5 ? 2 : 9, e) - cy - sink, sx, sy, sz, rot, tint);
    const lamp = (s, e, y) => {
      if (ROAD_HALF + e > CL(s) - 1.5 || (pw > 0.05 && s === PZ.side)) return;
      raw(ID.lamp, s * (ROAD_HALF + e), y - bank * s * (ROAD_HALF + e), 1, 1, 1, s > 0 ? -h + Math.PI : -h);
      const d = s * (ROAD_HALF + e - 2.4); lamps.push(rx * d, 8.8 - bank * d, rz * d);
    };
    const bi = rng() < t ? b : a, D = STAGES[bi];
    // ¿cae el punto (lado, distancia) dentro de la zona despejada de un monumento? front: también lo que lo taparía desde la carretera
    const clear = (side, e, pad, front) => {
      const d = side * (ROAD_HALF + e), wx = cx + rx * d, wz = cz + rz * d;
      for (const m of mons) if (m.side === side) { const dd = Math.hypot(wx - m.x, wz - m.z); if (dd < m.R + pad || (front && e < m.e && dd < m.R + 120)) return true; }
      return false;
    };
    if (onB) {
      if (i % 10 === 0) for (const s of [-1, 1]) lamp(s, 0.95, 0);
      const k = i - f.a, depth = cy - 1.8 - bed + 1.5;
      if (wB > 0.5 && k % 10 === 5 && depth > 3) raw(ID.pier, 0, -1.8, ROAD_HALF * 2 - 2.2, depth, 2.6, -h);
    } else if (wB < 0.01) {
      const near = wT > 0.02;
      if (i % 3 === 0 && i > START_SEG && !inT) for (const s of [-1, 1]) put(ID.post, s, 1.05, 1, 1, 1, -h, 0);
      // espacios publicitarios: una valla cada ADS.every tramos, alternando lado y anunciante
      if (!near && !inF && i > 60 && i % ADS.every === 40) {
        const n = Math.floor(i / ADS.every), s = D.kind === 'coast' || n % 2 ? -1 : 1;
        const k = n % ADS.slots.length, c0 = items.length;
        if (!(mons.length && clear(s, 13, 30, false))) put(ID['bb' + k], s, 13, 1, 1, 1, -h - s * 0.3, 0.5);
        if (items.length > c0) ad = k;      // valla colocada: el juego cuenta la impresión al pasar por aquí
      }
      // delante de cada valla se despeja la vegetación de su lado, para que el cartel se lea desde lejos
      const ia = i + ((40 - i % ADS.every) % ADS.every + ADS.every) % ADS.every, sA = D.kind === 'coast' || Math.floor(ia / ADS.every) % 2 ? -1 : 1;
      const adC = (s, e) => s === sA && ia - i <= 30 && e < 36 && ia > 60;
      if (D.row && !near && i % D.row[1] === 0) for (const s of [-1, 1]) { const k = lerp(D.row[3], D.row[4], rng()); if (adC(s, D.row[2])) continue; put(ID[D.row[0]], s, D.row[2], k, k, k, rng() * 6.28); }
      if (this.hasLamps(D) && !near && i % 10 === 0) for (const s of [-1, 1]) lamp(s, 2.0, 0);
      for (const sc of D.scatter) for (const s of [-1, 1]) {
        if ((sc[7] === 'l' && s > 0) || (sc[7] === 'r' && s < 0)) continue;
        let n = Math.floor(sc[1]); if (rng() < sc[1] - n) n++;
        for (let q = 0; q < n; q++) {
          const e = sc[2] + Math.pow(rng(), sc[4]) * (sc[3] - sc[2]), k = lerp(sc[5], sc[6], rng()), rot = rng() * 6.28;
          if ((near && e < 9) || (mons.length && clear(s, e, 8, false)) || (adC(s, e) && sc[0] !== 'bush' && sc[0] !== 'rock')) continue;
          if (sc[0] === 'rock') put(ID.rock, s, e, k, k * (0.6 + rng() * 0.5), k, rot);
          else put(ID[sc[0]], s, e, k, k, k, rot, sc[0] === 'bush' ? 0.1 : 0.25);
        }
      }
      for (const bd of D.build) for (const s of [-1, 1]) {
        if ((i + (s > 0 ? 0 : (bd[0] >> 1))) % bd[0] !== 0) continue;
        const e = lerp(bd[1], bd[2], rng()), w = lerp(bd[3], bd[4], rng()), hh = lerp(bd[5], bd[6], Math.pow(rng(), bd[7])), dp = 14 + rng() * 8;
        const tint = PAL[bi].tints[(rng() * PAL[bi].tints.length) | 0];
        if ((D.kind === 'coast' && s > 0) || (near && e < 30) || (mons.length && clear(s, e, 22, true)) || ROAD_HALF + e + 18 > CL(s)) continue;
        put(ID.build, s, e, dp, hh, w, -h + (e > 55 ? rng() - 0.5 : 0), 2, tint);
      }
    }
    s = { tp, tc, items, lamps, ft: inT ? 1 : onB ? 2 : 0, cl, ad };
    this.segs.set(i, s);
    return s;
  }

  rebuild(i0) {
    const tr = this.track, fk = tr.fork;
    if (fk && !fk.side && i0 + N + RAMP_B + 6 > fk.b) tr.commit(1);       // red de seguridad: nunca se dibuja más allá de una bifurcación sin decidir
    tr.ensure(i0 + N + RAMP_B + 6);
    // plano de simetría de la bifurcación, en coordenadas de la ventana
    const FN = fk ? Math.cos(fk.ah) : 1, FM = fk ? Math.sin(fk.ah) : 0, FSW = fk && fk.side < 0;
    let FA = 0, FZ = 0;
    // limpiar caché antigua
    if (this.segs.size > N * 3) for (const k of this.segs.keys()) if (k < i0 - 20 || k > i0 + N * 2) this.segs.delete(k);
    this.i0 = i0;
    const ic = i0 + WIN_BACK;
    const ox = (this.ox = tr.px[ic]), oy = (this.oy = tr.py[ic]), oz = (this.oz = tr.pz[ic]);
    if (fk) { FA = fk.ax - ox; FZ = fk.az - oz; }
    const RA = this.roadGeo.attributes, TA = this.terGeo.attributes, LA = this.railGeo.attributes, UA = this.tubeGeo.attributes, DA = this.lidGeo.attributes, KA = this.deckGeo.attributes;
    const rp = RA.position.array, rn = RA.normal.array, ru = RA.uv.array, rc = RA.color.array;
    const tp = TA.position.array, tc = TA.color.array, tu = TA.uv.array;
    const lp = LA.position.array, ln = LA.normal.array, lu = LA.uv.array;
    const up = UA.position.array, uu = UA.uv.array;
    const dp = DA.position.array, dn = DA.normal.array, dc = DA.color.array, du = DA.uv.array;
    const kp = KA.position.array, kn = KA.normal.array;
    const vBase = this.vBase = Math.floor(i0 / 12) * 12, uo = ((ox / 12) % 1), vo = ((oz / 12) % 1);
    const counts = new Int32Array(this.nTypes), arrs = [], caps = [], ID = this.typeIds;
    for (let k = 0; k < this.nTypes; k++) { arrs.push(this.inst[k].instanceMatrix.array); caps.push(this.inst[k].instanceMatrix.count); }
    const bcol = this.inst[ID.build].instanceColor.array;
    const inst = (ty, x, y, z, sx, sy, sz, rot) => {
      const c = counts[ty]; if (c >= caps[ty]) return -1;
      const m = arrs[ty], b = c * 16, cs = Math.cos(rot), sn = Math.sin(rot);
      m[b] = sx * cs; m[b + 1] = 0; m[b + 2] = -sx * sn; m[b + 3] = 0;
      m[b + 4] = 0; m[b + 5] = sy; m[b + 6] = 0; m[b + 7] = 0;
      m[b + 8] = sz * sn; m[b + 9] = 0; m[b + 10] = sz * cs; m[b + 11] = 0;
      m[b + 12] = x; m[b + 13] = y; m[b + 14] = z; m[b + 15] = 1;
      counts[ty] = c + 1; return c;
    };
    // copia simétrica del elemento c (para el otro ramal de la bifurcación): se refleja la matriz y se invierte
    // un eje propio, de modo que siga siendo un giro y las caras no queden del revés
    const mir = (ty, c) => {
      const c2 = counts[ty]; if (c < 0 || c2 >= caps[ty]) return -1;
      const m = arrs[ty], s = c * 16, d = c2 * 16, fc = ty === ID.lamp ? 2 : 0;
      for (let col = 0; col < 4; col++) {
        const x = m[s + col * 4], z = m[s + col * 4 + 2], sg = col === fc ? -1 : 1;
        const k = 2 * (col < 3 ? x * FN + z * FM : (x - FA) * FN + (z - FZ) * FM);
        m[d + col * 4] = (x - k * FN) * sg; m[d + col * 4 + 1] = m[s + col * 4 + 1] * sg; m[d + col * 4 + 2] = (z - k * FM) * sg; m[d + col * 4 + 3] = m[s + col * 4 + 3];
      }
      counts[ty] = c2 + 1; return c2;
    };
    const gp = this.lampGlowGeo.attributes.position.array; let gn = 0;
    const RL = ROAD_HALF + RAIL_OFF, DE = ROAD_HALF + 1.3, VN = this.q ? LOW_SEGS : N;
    const tunR = [], brR = [], railR = [], PZ = this.pitZ;
    let runT = -1, runB = -1, runR = 0, prev = 0;
    for (let n = 0; n <= N; n++) {
      const i = i0 + n, cx = tr.wx[i] - ox, cy = tr.py[i] - oy, cz = tr.wz[i] - oz, h = tr.wh[i];
      const sg = this.seg(i), ft = sg.ft, inF = sg.cl < Infinity, hl = Math.min(ROAD_HALF, sg.cl);
      const rx = Math.cos(h), rz = Math.sin(h), bank = tr.bk[i] * (inF && FSW ? -1 : 1), sl = tr.sl[i];
      // tramos consecutivos de túnel y de puente
      if (ft === 1 && prev !== 1) { runT = n; if (n > runR) railR.push([runR, n]); }
      if (ft !== 1 && prev === 1) { tunR.push([runT, n - 1]); runR = n - 1; }
      if (ft === 2 && prev !== 2) runB = n;
      if (ft !== 2 && prev === 2) brR.push([runB, n - 1]);
      prev = ft;
      // calzada
      let o = n * 6;
      rp[o] = cx - rx * hl; rp[o + 1] = cy + bank * hl; rp[o + 2] = cz - rz * hl;        // en la bifurcación la calzada llega sólo hasta el eje de simetría
      rp[o + 3] = cx + rx * ROAD_HALF; rp[o + 4] = cy - bank * ROAD_HALF; rp[o + 5] = cz + rz * ROAD_HALF;
      let nx = bank * rx - sl * Math.sin(h), nz = bank * rz + sl * Math.cos(h), nl = 1 / Math.hypot(nx, 1, nz);
      rn[o] = rn[o + 3] = nx * nl; rn[o + 1] = rn[o + 4] = nl; rn[o + 2] = rn[o + 5] = nz * nl;
      if (ft === 1) { rc[o] = rc[o + 3] = 0.8; rc[o + 1] = rc[o + 4] = 0.66; rc[o + 2] = rc[o + 5] = 0.52; }
      else rc[o] = rc[o + 1] = rc[o + 2] = rc[o + 3] = rc[o + 4] = rc[o + 5] = 1;
      const v = (i - vBase) * SEG / TX.ROAD_TEX_LEN;
      o = n * 4; ru[o] = 0.5 - hl / (2 * ROAD_HALF); ru[o + 1] = v; ru[o + 2] = 1; ru[o + 3] = v;
      // quitamiedos
      o = n * 12;
      const pg = PZ ? pitU(PZ, i) : 0, pOpen = PZ && pg >= PIT.in0 && pg <= PIT.out1;
      for (let sd = 0; sd < 2; sd++) {
        const s = sd ? 1 : -1, x = cx + rx * RL * s, z = cz + rz * RL * s, y = cy - bank * RL * s - 0.06, q = o + sd * 6;
        lp[q] = x; lp[q + 1] = y; lp[q + 2] = z; lp[q + 3] = x; lp[q + 4] = y + ((s < 0 && sg.cl < RL + 0.7) || (PZ && s === PZ.side && pOpen) ? 0 : this.railH); lp[q + 5] = z;      // sin valla en la bifurcación ni a lo largo de la calle de boxes (allí hay muro)
        ln[q] = ln[q + 3] = -rx * s; ln[q + 1] = ln[q + 4] = 0.2; ln[q + 2] = ln[q + 5] = -rz * s;
        const u = n * 8 + sd * 4; lu[u] = i - vBase; lu[u + 1] = 0; lu[u + 2] = i - vBase; lu[u + 3] = 1;
      }
      // terreno
      const st = sg.tp, sc = sg.tc; o = n * TS * 3; let uo2 = n * TS * 2;
      for (let q = 0; q < TS; q++) {
        const x = st[q * 3] + cx, z = st[q * 3 + 2] + cz;
        tp[o] = x; tp[o + 1] = st[q * 3 + 1] + cy; tp[o + 2] = z;
        tc[o] = sc[q * 3]; tc[o + 1] = sc[q * 3 + 1]; tc[o + 2] = sc[q * 3 + 2]; o += 3;
        tu[uo2++] = x / 12 + uo; tu[uo2++] = z / 12 + vo;
      }
      if (ft === 1) {
        // bóveda
        o = n * RP * 3; let u2 = n * RP * 2; const vv = (i - vBase) / 4;
        for (let j = 0; j < RP; j++) {
          const x = RING[j][0];
          up[o++] = cx + rx * x; up[o++] = cy - bank * x + RING[j][1]; up[o++] = cz + rz * x;
          uu[u2++] = RU[j]; uu[u2++] = vv;
        }
        // tapa: une el terreno de ambos lados por encima de la bóveda
        o = n * 6; let c2 = n * 4;
        for (const q of [QL, QR]) {
          const x = st[q * 3] + cx, z = st[q * 3 + 2] + cz;
          dp[o] = x; dp[o + 1] = st[q * 3 + 1] + cy; dp[o + 2] = z; dn[o] = 0; dn[o + 1] = 1; dn[o + 2] = 0;
          dc[o] = sc[q * 3]; dc[o + 1] = sc[q * 3 + 1]; dc[o + 2] = sc[q * 3 + 2]; o += 3;
          du[c2++] = x / 12 + uo; du[c2++] = z / 12 + vo;
        }
      } else if (ft === 2) {
        // borde del tablero
        o = n * 24;
        for (let sd = 0; sd < 2; sd++) {
          const s = sd ? 1 : -1, xa = cx + rx * ROAD_HALF * s, za = cz + rz * ROAD_HALF * s, xb = cx + rx * DE * s, zb = cz + rz * DE * s, y = cy - bank * ROAD_HALF * s - 0.03;
          const P = [xa, y, za, xb, y, zb, xb, y, zb, xb, y - 1.9, zb], Nn = [0, 1, 0, 0, 1, 0, rx * s, 0, rz * s, rx * s, 0, rz * s];
          for (let q = 0; q < 12; q++) { kp[o + q] = P[q]; kn[o + q] = Nn[q]; }
          o += 12;
        }
      }
      // decorado (en calidad baja, sólo hasta donde llega la niebla)
      const it = sg.items;
      if (n <= VN) for (let q = 0; q < it.length; q += 11) {
        const c = inst(it[q], it[q + 1] + cx, it[q + 2] + cy, it[q + 3] + cz, it[q + 4], it[q + 5], it[q + 6], it[q + 7]);
        if (c >= 0 && it[q] === ID.build) { bcol[c * 3] = it[q + 8]; bcol[c * 3 + 1] = it[q + 9]; bcol[c * 3 + 2] = it[q + 10]; }
        if (inF) { const c2 = mir(it[q], c); if (c2 >= 0 && it[q] === ID.build) { bcol[c2 * 3] = it[q + 8]; bcol[c2 * 3 + 1] = it[q + 9]; bcol[c2 * 3 + 2] = it[q + 10]; } }
      }
      const lm = sg.lamps;
      for (let q = 0; q < lm.length && gn < 120; q += 3, gn++) {
        const x = lm[q] + cx, z = lm[q + 2] + cz; gp[gn * 3] = x; gp[gn * 3 + 1] = lm[q + 1] + cy; gp[gn * 3 + 2] = z;
        if (inF && gn < 119) { const k = 2 * ((x - FA) * FN + (z - FZ) * FM); gn++; gp[gn * 3] = x - k * FN; gp[gn * 3 + 1] = lm[q + 1] + cy; gp[gn * 3 + 2] = z - k * FM; }
      }
    }
    if (prev === 1) tunR.push([runT, N]); else if (N > runR) railR.push([runR, N]);
    if (prev === 2) brR.push([runB, N]);
    setRanges(this.tubeGeo, tunR, (RP - 1) * 6); setRanges(this.lidGeo, tunR, 6);
    setRanges(this.deckGeo, brR, 24); setRanges(this.railGeo, railR, 12);
    this.tube.visible = this.lid.visible = tunR.length > 0; this.deck.visible = brR.length > 0;

    // túneles y puentes a la vista: bocas, agua, torres y cables
    let np = 0, nw = 0;
    for (let k = tr.feats.length - 1; k >= 0; k--) {
      const f = tr.feats[k];
      if (f.b < i0 - 4) break;
      if (f.a > i0 + N) continue;
      tr.ensure(f.b + 2);
      const P = (i, lat, o) => { const hh = tr.hd[i]; o.x = tr.px[i] - ox + Math.cos(hh) * lat; o.y = tr.py[i] - oy; o.z = tr.pz[i] - oz + Math.sin(hh) * lat; o.h = hh; return o; };
      const q = {}, r = {};
      if (f.type === 1) {
        for (const i of [f.a, f.b]) if (np < 4 && i >= i0 - 2 && i <= i0 + N) {
          const m = this.portals[np++]; P(i, 0, q);
          m.position.set(q.x, q.y, q.z); m.rotation.set(0, -q.h, 0); m.visible = true;
        }
      } else {
        if (!f.coast && nw < 2) {
          const m = this.waters[nw++], ia = f.a + 9, ib = f.b - 9; P(ia, 0, q); P(ib, 0, r);
          m.position.set((q.x + r.x) / 2, f.y - BR_DEPTH + WATER_UP - oy, (q.z + r.z) / 2);
          m.rotation.set(0, -q.h, 0); m.scale.set((ROAD_HALF + E[E.length - 1] + 1) * 2, 1, (ib - ia) * SEG); m.visible = true;
        }
        if (f.susp) {
          const L = f.b - f.a, ta = f.a + Math.round(L * 0.24), tb = f.b - Math.round(L * 0.24), lat = ROAD_HALF + 1.5;
          for (const i of [ta, tb]) { P(i, 0, q); inst(ID.tower, q.x, q.y, q.z, 1, 1, 1, -q.h); }
          for (const s of [-1, 1]) {
            P(ta, s * lat, q); P(tb, s * lat, r);
            inst(ID.cabM, (q.x + r.x) / 2, q.y + 0.2, (q.z + r.z) / 2, (tb - ta) * SEG, CABLE_H, 1, Math.PI / 2 - q.h);
            P(f.a + 2, s * lat, r);
            inst(ID.cabS, (q.x + r.x) / 2, q.y + 0.2, (q.z + r.z) / 2, (ta - f.a - 2) * SEG, CABLE_H, 1, Math.PI * 1.5 - q.h);
            P(tb, s * lat, q); P(f.b - 2, s * lat, r);
            inst(ID.cabS, (q.x + r.x) / 2, q.y + 0.2, (q.z + r.z) / 2, (f.b - 2 - tb) * SEG, CABLE_H, 1, Math.PI / 2 - q.h);
          }
        }
      }
    }
    for (let k = np; k < 4; k++) this.portals[k].visible = false;
    for (let k = nw; k < 2; k++) this.waters[k].visible = false;
    // monumentos a la vista
    let nm = 0;
    for (let st = Math.floor((i0 - 60) / STAGE_SEGS); st <= Math.floor((i0 + N + 40) / STAGE_SEGS); st++) for (const m of this._slots(st)) {
      if (m.seg < i0 - 60 || m.seg > i0 + N + 40 || nm >= this.monPool.length) continue;
      const o = this.monPool[nm++];
      o.geometry = m.M.geo; o.position.set(m.x - ox, m.y - oy, m.z - oz); o.rotation.y = m.rot; o.visible = true;
    }
    for (let k = nm; k < this.monPool.length; k++) this.monPool[k].visible = false;
    // calle de boxes: la de la línea de meta que entre en la ventana
    const pm = this.pitMesh; pm.visible = false;
    if (PZ) {
      const nl = tr.lapSegs, k0 = Math.round((i0 + N / 2 - START_SEG) / nl);
      for (const k of [k0, k0 - 1, k0 + 1]) {
        const ia = START_SEG + k * nl + PZ.B / SEG;
        if (k < 0 || ia < 1 || ia < i0 - 80 || ia > i0 + N + 60) continue;
        tr.ensure(ia + 2);
        pm.position.set(tr.px[ia] - ox, tr.py[ia] - tr.bk[ia] * PZ.side * ROAD_HALF - oy, tr.pz[ia] - oz); pm.rotation.y = -tr.hd[ia]; pm.visible = true; break;
      }
    }

    // bifurcación a la vista: el otro ramal es el simétrico del que hay en las mallas principales; si el jugador
    // ha tomado el izquierdo se intercambian, para que la malla principal sea continua con lo que viene después
    const gh = this.ghost, na = fk ? Math.max(0, fk.a - i0) : 0, nb = fk ? Math.min(N, fk.b - i0) : -1, gv = nb > na;
    if (gv) {
      const GR = gh.roadGeo.attributes, GT = gh.terGeo.attributes, GL = gh.railGeo.attributes, gtp = GT.position.array, gtu = GT.uv.array;
      const sets = [[rp, GR.position.array, 2, 3, 1, 0], [rn, GR.normal.array, 2, 3, 1, 1], [rc, GR.color.array, 2, 3, 1, 2], [ru, GR.uv.array, 2, 2, 1, 3],
        [tp, gtp, TS, 3, 1, 0], [tc, GT.color.array, TS, 3, 1, 2], [lp, GL.position.array, 4, 3, 2, 0], [ln, GL.normal.array, 4, 3, 2, 1], [lu, GL.uv.array, 4, 2, 2, 2]];
      for (let n = na; n <= nb; n++) {
        for (const [src, dst, verts, size, blk, kind] of sets) {
          const len = verts * size, o = n * len, m = mirRow(src, n, verts, size, blk, kind, FA, FZ, FN, FM);
          if (FSW) for (let q = 0; q < len; q++) { dst[o + q] = src[o + q]; src[o + q] = m[q]; }
          else for (let q = 0; q < len; q++) dst[o + q] = m[q];
        }
        for (let q = 0, o = n * TS * 3, u = n * TS * 2; q < TS; q++, o += 3, u += 2) {
          gtu[u] = gtp[o] / 12 + uo; gtu[u + 1] = gtp[o + 2] / 12 + vo;
          if (FSW) { tu[u] = tp[o] / 12 + uo; tu[u + 1] = tp[o + 2] / 12 + vo; }
        }
      }
      gh.roadGeo.setDrawRange(na * 6, (nb - na) * 6); gh.terGeo.setDrawRange(na * (TS - 1) * 6, (nb - na) * (TS - 1) * 6); setRanges(gh.railGeo, [[na, nb]], 12);
      for (const g of [gh.roadGeo, gh.terGeo, gh.railGeo]) for (const k in g.attributes) g.attributes[k].needsUpdate = true;
      gh.terGeo.computeVertexNormals();
    }
    gh.road.visible = gh.terrain.visible = gh.rail.visible = gv;

    for (const g of [this.roadGeo, this.railGeo]) { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.attributes.uv.needsUpdate = true; }
    RA.color.needsUpdate = true;
    TA.position.needsUpdate = true; TA.color.needsUpdate = true; TA.uv.needsUpdate = true;
    this.terGeo.computeVertexNormals();
    if (tunR.length) { UA.position.needsUpdate = true; UA.uv.needsUpdate = true; DA.position.needsUpdate = true; DA.normal.needsUpdate = true; DA.color.needsUpdate = true; DA.uv.needsUpdate = true; }
    if (brR.length) { KA.position.needsUpdate = true; KA.normal.needsUpdate = true; }
    for (let k = 0; k < this.nTypes; k++) { this.inst[k].count = counts[k]; this.inst[k].instanceMatrix.needsUpdate = true; }
    this.inst[ID.build].instanceColor.needsUpdate = true;
    this.lampGlowGeo.setDrawRange(0, gn); this.lampGlowGeo.attributes.position.needsUpdate = true;

    // pórticos
    const place = (g, si) => {
      const vis = si >= i0 && si <= i0 + N; g.visible = vis;
      if (vis) { g.position.set(tr.px[si] - ox, tr.py[si] - oy, tr.pz[si] - oz); g.rotation.y = -tr.hd[si]; }
    };
    place(this.gStart, START_SEG);
    // control de paso: el siguiente fin de etapa o, en un circuito, la línea de meta de la vuelta en curso
    const lapN = tr.plan ? Math.ceil((i0 + WIN_BACK + 1 - START_SEG) / tr.lapSegs) : 0;
    const nc = tr.plan ? (lapN >= 1 ? START_SEG + lapN * tr.lapSegs : -1) : Math.ceil((i0 + WIN_BACK + 1) / STAGE_SEGS) * STAGE_SEGS;
    const goal = Math.round(tr.goal * STAGE_SEGS);      // la meta: al final de la misión (o de la única etapa de una carrera callejera)
    place(this.gCtrl, nc < goal ? nc : -1); place(this.gMeta, goal);
    // señales: fuera de túneles, puentes y sus rampas
    for (const g of this.signs) g.visible = false;
    for (const e of this.signList) {
      if (e.i < i0 + 2 || e.i > i0 + N - 2 || tr.featNear(e.i, 30)) continue;
      const g = e.g, u = g.userData, h = tr.hd[e.i], x = e.wide ? 0 : ROAD_HALF + 6.5, tp = e.wide || e.gore ? null : this.seg(e.i).tp, q = (E.length + 3) * 3 + 1;
      if (u.key !== e.key) { u.key = e.key; TX.drawSign(u.tex, e.d); }
      if (e.gore) { const wh = tr.wh[e.i], c = fk.cl[e.i - fk.a]; g.position.set(tr.wx[e.i] - Math.cos(wh) * c - ox, tr.py[e.i] - 0.6 - oy, tr.wz[e.i] - Math.sin(wh) * c - oz); g.rotation.y = -fk.ah; }
      else { g.position.set(tr.px[e.i] + Math.cos(h) * x - ox, tr.py[e.i] + (tp ? (tp[q] + tp[q + 3]) / 2 : 0) - oy, tr.pz[e.i] + Math.sin(h) * x - oz); g.rotation.y = -h; }
      g.visible = true;
    }
    // carteles de frenada y de boxes: en cada vuelta que entre en la ventana, pegados al quitamiedos
    let bn = 0;
    if (tr.plan && this.boards.length) {
      const n = tr.lapSegs, goal = Math.round(tr.goal * STAGE_SEGS), l0 = Math.max(0, Math.floor((i0 - START_SEG) / n));
      for (let lap = l0; lap <= l0 + 1 && (tr.plan.loop || lap === 0); lap++) for (const b of this.boards) {
        const si = START_SEG + lap * n + b.p;
        if (si < i0 + 2 || si > i0 + N - 2 || si >= goal - (b.pit ? 2 : 0) || tr.ft[si] === 1 || bn >= this.boardPool.length) continue;
        const g = this.boardPool[bn++], h = tr.hd[si], x = b.side * (ROAD_HALF + RAIL_OFF + 1.25), pn = g.userData.panel, mat = this.boardMats[b.lab];
        if (pn.material[4] !== mat) pn.material[4] = mat;
        g.position.set(tr.px[si] + Math.cos(h) * x - ox, tr.py[si] - oy, tr.pz[si] + Math.sin(h) * x - oz); g.rotation.y = -h; g.visible = true;
      }
    }
    for (; bn < this.boardPool.length; bn++) this.boardPool[bn].visible = false;
    // mar visible sólo cerca de la costa
    this.sea.visible = tr.defAt(i0).kind === 'coast' || tr.defAt(i0 + N).kind === 'coast';
  }

  // Sombras reales del sol sobre la calzada y el terreno (además de la mancha bajo cada coche).
  // Al quitarlas no desaparecen de golpe: se desvanecen y luego se apaga la pasada (applyEnv).
  // Calidad: 0 alta · 1 y 2 baja (menos distancia de dibujo: la niebla cierra antes y el decorado lejano no se coloca)
  setQuality(q) { if (this.q !== q) { this.q = q; this.i0 = -1; } }
  // Cartel de una valla: img = imagen de la campaña, o null para el cartel de reserva
  setAd(k, img) { const m = this.adMats[k]; if (m) m.map.userData.paint(img); }
  setShadows(on) {
    this.shadows = on; this.shGoal = on ? 1 : 0;
    if (on) this._shadowPass(true);
  }
  _shadowPass(on) {
    this.shPass = on; this.renderer.shadowMap.enabled = on;
    const sh = this.sun.shadow, c = sh.camera;
    sh.mapSize.set(2048, 2048); sh.normalBias = 0.16;
    c.left = -SH_R; c.right = SH_R; c.top = SH_R; c.bottom = -SH_R; c.near = 1; c.far = 600; c.updateProjectionMatrix();
    if (!on) this.sun.castShadow = false;
    for (const m of [this.road, this.terrain, this.lid, this.deck, this.ghost.road, this.ghost.terrain]) m.receiveShadow = on;
    const T = this.typeIds, cast = [this.rail, this.ghost.rail, this.gStart, this.gCtrl, this.gMeta, ...this.signs, ...this.monPool];
    for (const k in T) if (k !== 'cabM' && k !== 'cabS') cast.push(this.inst[T[k]]);
    for (const o of cast) o.traverse((m) => { if (m.isMesh) m.castShadow = on; });
    for (const m of [this.inst[T.build], ...this.monPool, this.pitMesh]) m.receiveShadow = on;
  }

  // Llamar una vez por fotograma antes de colocar los objetos
  update(playerS, time) {
    const i0 = Math.max(0, Math.floor(playerS / SEG) - WIN_BACK);
    if (i0 !== this.i0) this.rebuild(i0);
    this.skyU.uTime.value = time;
  }

  // tun: 0 fuera … 1 dentro de un túnel. heading: rumbo de la carretera donde está el jugador.
  applyEnv(camera, shared, tun = 0, heading = 0) {
    const env = this.env, sc = this.scene, cp = camera.position;
    applySky(this.skyU, env);
    sc.fog.color.copy(env.fog).lerp(TUN_FOG, tun); sc.fog.near = lerp(env.fogNear, 60, tun); sc.fog.far = this.q ? Math.min(env.fogFar, LOW_SEGS * SEG - 20) : env.fogFar;
    if (this.q) sc.fog.near = Math.min(sc.fog.near, 150);
    this.hemi.color.copy(env.hemiSky).lerp(TUN_LIGHT, tun); this.hemi.groundColor.copy(env.hemiGround).lerp(TUN_GROUND, tun);
    // alumbrado: con farolas, la noche no es negra (luz ambiente cálida y charcos de luz en la calzada)
    const lampOn = env.night * (this.hasLamps(STAGES[env.t < 0.5 ? env.a : env.b]) ? 1 : 0.25) * (1 - tun);
    this.lampU.uLamp.value = lampOn * 0.55; this.lampU.uLampV.value = this.vBase % 10;
    this.hemi.intensity = lerp(env.hemiI, 1.25, tun) + lampOn * 0.45;
    this.sun.color.copy(env.sunColor); this.sun.intensity = env.sunI * (1 - tun);
    let shK = 0;
    if (this.shPass) {
      // las sombras se desvanecen con el sol bajo, el cielo cubierto y dentro de los túneles, en vez de saltar
      this.shK += clamp(this.shGoal - this.shK, -0.03, 0.03);
      const sd = env.sunDir, sh = this.sun.shadow, c = sh.camera;
      shK = this.shK * smooth(0.05, 0.17, sd.y) * (1 - 0.75 * smooth(0.55, 1, env.cloudiness)) * (1 - tun);
      sh.intensity = shK; this.sun.castShadow = shK > 0.01;
      if (!this.shK && !this.shGoal) this._shadowPass(false);
      // la caja de sombras cubre SH_R m alrededor de un punto SH_D m por delante del coche y avanza a saltos de un
      // téxel medidos en coordenadas absolutas: así los bordes no tiemblan y nada «aparece» cerca de la cámara
      const t = this.sun.target.position, f = camera.getWorldDirection(this._fw); f.y = 0; f.normalize();
      t.copy(cp).addScaledVector(f, SH_D); t.y = cp.y - 3;
      const X = this._sx.set(sd.z, 0, -sd.x).normalize(), Y = this._sy.crossVectors(sd, X), tx = 2 * SH_R / sh.mapSize.x;
      const ax = (t.x + this.ox) * X.x + (t.z + this.oz) * X.z, ay = (t.x + this.ox) * Y.x + (t.y + this.oy) * Y.y + (t.z + this.oz) * Y.z;
      t.addScaledVector(X, Math.round(ax / tx) * tx - ax).addScaledVector(Y, Math.round(ay / tx) * tx - ay);
      // con el sol bajo el suelo se aleja mucho de la luz dentro de la caja: la profundidad crece con la cotangente
      const cot = Math.sqrt(Math.max(0, 1 - sd.y * sd.y)) / Math.max(0.05, sd.y), half = Math.min(1100, SH_R * cot + 90), far = Math.ceil(half / 50) * 100 + 2;
      if (c.far !== far) { c.far = far; c.updateProjectionMatrix(); }
      sh.bias = -Math.min(1.2, 0.1 + 0.55 * tx * cot) / (far - 1);
      this.sun.position.copy(t).addScaledVector(sd, far / 2);
    } else { this.sun.position.copy(env.sunDir).multiplyScalar(100); this.sun.target.position.set(0, 0, 0); }
    sc.environment = this.envMap(env.t < 0.5 ? env.a : env.b);
    // el reflejo del cielo de la etapa se apaga al anochecer
    sc.environmentIntensity = (1 - 0.8 * tun) * (1 - 0.82 * env.dark * (1 - env.baseNight));
    this.renderer.toneMappingExposure = env.exposure;
    this.sky.position.copy(cp);
    const H = 230;
    for (const [m, w] of [[this.mountains, env.mtn], [this.skyline, env.city]]) {
      const u = m.userData.u;
      m.visible = w > 0.01;
      m.position.set(cp.x, cp.y + 0.23 * H - (1 - w) * H * 0.8, cp.z);
      u.uNear.value.copy(env.mtnNear); u.uFar.value.copy(env.mtnFar); u.uFog.value.copy(env.fog);
    }
    this.skyline.userData.u.uWin.value.setRGB(1.0, 0.75, 0.4).multiplyScalar(env.night * 0.9);
    // silueta lejana de la ciudad: la de la etapa actual se hunde al final y asoma la siguiente
    const si = env.t < 0.5 ? env.a : env.b, D = STAGES[si], w = smooth(0, 1, Math.abs(env.t * 2 - 1)), fu = this.farU, far = this.far;
    if (far.userData.stage !== si) {
      far.userData.stage = si; far.clear();
      const ms = D.mon.map(monument).filter(Boolean); let tot = 0, hm = 1;
      for (const m of ms) { tot += m.hw * 2 + 14; hm = Math.max(hm, m.H); }
      let x = -tot / 2;
      for (const m of ms) { const o = new THREE.Mesh(m.geo, this.farMat); o.frustumCulled = false; o.position.set(x + m.hw + 7, m.sea ? 4 : 0, 0); x += m.hw * 2 + 14; far.add(o); }
      far.scale.setScalar(Math.min(175 / hm, 400 / tot));
    }
    const az = heading * 0.8 + D.lmAz;
    far.position.set(cp.x + Math.sin(az) * FAR_D, cp.y - 14 - (1 - w) * 240, cp.z - Math.cos(az) * FAR_D); far.rotation.y = -az;
    far.visible = tun < 0.9;
    fu.uFog.value.copy(env.fog); fu.uSunDir.value.copy(env.sunDir); fu.uVis.value = clamp(0.1 + env.fogNear / 300, 0.16, 0.8);
    fu.uAmb.value.copy(env.hemiSky).multiplyScalar(env.hemiI * 0.45).addScalar(env.night * 0.16); fu.uSun.value.copy(env.sunColor).multiplyScalar(env.sunI * 0.3);
    fu.uGlow.value = 0.4 + env.night * 1.2;
    this.monMat.emissiveIntensity = env.night * 0.5; this.monU.uGlow.value = 0.35 + env.night * 1.5; this.monU.uWin.value.copy(env.win).multiplyScalar(env.night * 1.3);
    this.monU.uSkyLo.value.copy(env.horizon); this.monU.uSkyHi.value.copy(env.zenith);
    this.sea.position.set(cp.x, SEA_Y - this.oy, cp.z); this.sea.material.color.copy(env.water).multiplyScalar(0.7);
    this.waterMat.color.copy(env.water);
    this.steelMat.color.copy(env.steel); this.cableMats[0].color.copy(env.steel); this.cableMats[1].color.copy(env.steel);
    // calzada mojada o nevada
    const wet = env.wet * (1 - tun), rm = this.roadMat;
    const sf = this.surf, r0 = sf && sf.rough != null ? sf.rough : 0.8, e0 = sf && sf.shine != null ? sf.shine : 0.55;      // el hielo brilla; la tierra, nada
    rm.roughness = lerp(r0, Math.min(r0, 0.2), wet); rm.envMapIntensity = lerp(e0, Math.max(e0, 1.6), wet);
    rm.color.setScalar(lerp(1, 0.62, wet)); rm.emissiveIntensity = env.snowRoad * 0.3 * (1 - tun);
    const n = env.night, nl = Math.max(n, env.haze * 0.75);      // con niebla las farolas se encienden aunque sea de día
    this.lampHead.emissiveIntensity = nl * 3; this.adLamp.emissiveIntensity = n * 3;
    for (const m of this.adMats) m.emissiveIntensity = n * 0.55;
    for (const m of this.signMats) m.emissiveIntensity = 0.22 + n * 0.45;
    this.lampGlowMat.opacity = clamp(nl * 1.2 - 0.2, 0, 1);
    this.lampGlow.visible = nl > 0.2; this.lampGlowMat.size = 6.5 * (1 + 0.7 * env.haze);      // en la niebla el halo de cada farola se ensancha
    if (shared) {
      shared.tail.emissiveIntensity = 0.6 + Math.max(n, tun) * 0.9;
      shared.shadow.opacity = lerp(0.8, 0.45, Math.max(n, tun, env.rain * 0.8, env.snow * 0.6)) * lerp(1, 0.5, shK);
    }
  }
}
const TUN_FOG = new THREE.Color(0x1c150f), TUN_LIGHT = new THREE.Color(0xffc48a), TUN_GROUND = new THREE.Color(0x4a3a2a);

export { START_SEG, SEA_Y };
