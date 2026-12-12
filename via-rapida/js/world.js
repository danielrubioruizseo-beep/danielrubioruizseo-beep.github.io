// Mundo 3D: ventana de carretera que avanza con el jugador, terreno, quitamiedos,
// decorado instanciado, túneles, puentes, cielo, telón de fondo, monumentos, mar e
// iluminación de cada etapa.
import * as THREE from '../vendor/three.min.js';
import { SEG, ROAD_HALF, RAIL_OFF, STAGE_SEGS, MIS_STAGES, MIS_SEGS, BLEND_SEGS, WIN_AHEAD, WIN_BACK, STAGES, ADS } from './config.js';
import { clamp, lerp, smooth, mulberry32, fbm, vnoise } from './util.js';
import { bankOf } from './track.js';
import * as TX from './textures.js';
import { monument } from './monuments.js';

const N = WIN_AHEAD + WIN_BACK;
const E = [-1.0, 0, 1.4, 4, 9, 20, 42, 80, 140, 235];   // desplazamientos del terreno desde el borde
const TS = E.length * 2;
const QL = E.length - 1 - 3, QR = E.length + 3;         // vértices del terreno a 4 m del borde (izq. y dcha.)
const SEA_Y = -3.2;
const START_SEG = 22;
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
const FAR_D = 820;                                    // distancia a la que se dibuja la silueta lejana de la ciudad

// Mezcla de entornos en el tramo i de una misión cuya primera etapa es base
export function stageMix(i, base) {
  const st = Math.min(Math.max(Math.floor(i / STAGE_SEGS), 0), MIS_STAGES - 1), r = i - st * STAGE_SEGS, last = st === MIS_STAGES - 1;
  return { a: base + st, b: base + (last ? st : st + 1), t: last ? 0 : smooth(STAGE_SEGS - BLEND_SEGS, STAGE_SEGS, r) };
}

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

export class Env {
  constructor() {
    COLOR_KEYS.forEach((k) => (this[k] = new THREE.Color()));
    this.sunDir = new THREE.Vector3(); this.base = 0;
    this.set(0, 0, 0);
  }
  set(a, b, t) {
    this.a = a; this.b = b; this.t = t;
    COLOR_KEYS.forEach((k) => this[k].lerpColors(BC[a][k], BC[b][k], t));
    NUM_KEYS.forEach((k) => (this[k] = lerp(STAGES[a][k], STAGES[b][k], t)));
    const el = this.sunEl * Math.PI / 180, az = this.sunAz * Math.PI / 180;
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    return this;
  }
  at(s) { const m = stageMix(Math.floor(s / SEG), this.base); return this.set(m.a, m.b, m.t); }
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

function crossQuad(w, h, ox = 0) {
  const g = new THREE.BufferGeometry(), p = [], uv = [], nr = [], ix = [];
  for (let q = 0; q < 2; q++) {
    const cx = q ? 0 : 1, cz = q ? 1 : 0, b = q * 4;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const l = (u - 0.5) * w + ox;
      p.push(l * cx, v * h, l * cz); uv.push(u, v); nr.push(0, 1, 0);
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
    this.env = new Env(); this.env.base = track.base;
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
    this.roadMat = new THREE.MeshStandardMaterial({ map: TX.roadTexture(aniso), roughness: 0.8, metalness: 0, envMapIntensity: 0.55, vertexColors: true, emissive: 0xc4d0e6, emissiveIntensity: 0 });
    // de noche, cada farola deja su charco de luz cálida sobre el asfalto (hay una cada 10 tramos)
    this.lampU = { uLamp: { value: 0 }, uLampV: { value: 0 } };
    this.roadMat.onBeforeCompile = (sh) => {
      sh.uniforms.uLamp = this.lampU.uLamp; sh.uniforms.uLampV = this.lampU.uLampV;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamp, uLampV;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float lampD = abs(fract((vMapUv.y * ${(TX.ROAD_TEX_LEN / SEG).toFixed(1)} + uLampV) / 10.0 + 0.5) - 0.5) * ${(10 * SEG).toFixed(1)};
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.46) * uLamp * (0.25 + 0.75 * exp(-lampD * lampD / 150.0)) * (0.75 + 0.5 * abs(vMapUv.x - 0.5));`);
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
    this.railMat = new THREE.MeshStandardMaterial({ map: TX.railTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.7, envMapIntensity: 0.9 });
    this.rail = add(this.railGeo, [this.railMat]);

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
    // follaje en dos planos cruzados: se ilumina igual por las dos caras, sin el corte oscuro de la cara trasera
    const leaf = (map) => {
      const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
      m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
      return m;
    };
    const bb = TX.billboardTextures(ADS.slots), cab = TX.cableTextures();
    // edificios: la fachada se pinta en el sombreador a escala real (plantas de 3,1 m y vanos de ~3,2 m),
    // sea cual sea el tamaño del bloque: escaparates abajo, ventanas con marco que reflejan el cielo,
    // forjados marcados, peto y cubierta; de noche se encienden ventanas sueltas
    this.buildMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.buildMat.onBeforeCompile = (sh) => {
      for (const k in this.monU) sh.uniforms[k] = this.monU[k];
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP, vBN; flat varying vec3 vBS;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vBS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          #else
            vBS = vec3(1.0);
          #endif
          vBP = position * vBS; vBN = normal;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec3 vBP, vBN; flat varying vec3 vBS; uniform vec3 uWin, uSkyLo, uSkyHi;
          float bhash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          float bbox(vec2 f, vec2 a, vec2 b, vec2 w) { vec2 s = smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); return s.x * s.y; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float roofF = step(0.5, abs(vBN.y)), onX = step(0.5, abs(vBN.x));
          float fw = mix(vBS.x, vBS.z, onX), fu = mix(vBP.x, vBP.z, onX) + fw * 0.5;
          float seed = floor(fract(vBS.x * 7.31 + vBS.y * 3.17 + vBS.z * 5.71) * 97.0) / 97.0, kind = step(0.62, seed);   // 0 viviendas · 1 oficinas
          float nb = max(1.0, floor(fw / mix(3.2, 2.4, kind)));
          vec2 cell = vec2(fu * nb / fw, vBP.y / 3.1), id = floor(cell), f = fract(cell), aw = fwidth(cell) * 0.75;
          float floors = max(2.0, floor(vBS.y / 3.1)), ground = 1.0 - step(0.5, id.y), attic = step(floors - 0.5, id.y);
          float h1 = bhash(id + seed * 91.7), h2 = bhash(id * 1.7 + seed * 13.1);
          // hueco de ventana según el tipo de edificio y escaparate en la planta baja
          vec2 wa = mix(mix(vec2(0.2, 0.3), vec2(0.05, 0.26), kind), vec2(0.07, 0.04), ground);
          vec2 wb = mix(mix(vec2(0.8, 0.84), vec2(0.95, 0.9), kind), vec2(0.93, 0.76), ground);
          float win = bbox(f, wa, wb, aw) * (1.0 - attic) * (1.0 - roofF);
          float inner = bbox(f, wa + vec2(0.035, 0.04), wb - vec2(0.035, 0.04), aw);
          float mull = (1.0 - kind) * (1.0 - ground) * (1.0 - smoothstep(0.012, 0.012 + aw.x * 2.0, abs(f.x - 0.5)));
          float glassM = win * inner * (1.0 - mull);
          // de lejos el dibujo se funde en un tono medio para que no centellee
          float lod = 1.0 - smoothstep(0.35, 0.9, max(aw.x, aw.y));
          vec3 wall = diffuseColor.rgb * (0.92 + 0.16 * bhash(floor(vec2(fu, vBP.y) * 1.5) + seed));
          wall *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.07, f.y)) * (1.0 - ground);                    // canto del forjado
          wall *= 1.0 - 0.1 * (1.0 - kind) * (1.0 - ground) * step(f.y, wa.y) * step(wa.x, f.x) * step(f.x, wb.x) * (0.4 + 0.6 * h2);   // chorreones bajo los alféizares
          wall = mix(wall, wall * 1.12, attic * step(0.55, f.y));                                       // peto
          wall = mix(wall, mix(vec3(0.62, 0.2, 0.16), vec3(0.16, 0.3, 0.42), step(0.5, bhash(vec2(id.x, seed)))) * 0.8, ground * step(0.8, f.y) * step(f.y, 0.95) * step(0.35, bhash(vec2(id.x, seed * 7.0)))); // toldos
          vec3 sky = mix(uSkyLo, uSkyHi, 0.3 + 0.7 * h1);
          vec3 room = mix(vec3(0.035, 0.04, 0.05), vec3(0.5, 0.47, 0.42), step(0.72, h2) * (1.0 - ground) * (1.0 - kind) * step(0.45, f.y)); // interior oscuro o cortina
          vec3 glass = mix(room, sky, mix(0.42, 0.7, kind) * (0.55 + 0.45 * h1));
          vec3 frame = mix(vec3(0.86, 0.85, 0.82), vec3(0.14, 0.15, 0.17), step(0.5, bhash(vec2(seed, 3.0))));
          vec3 fac = mix(wall, mix(frame, glass, inner * (1.0 - mull)), win);
          vec3 flat0 = mix(diffuseColor.rgb, sky * 0.5 + vec3(0.04), 0.33 * (1.0 - attic) * (1.0 - roofF));
          vec3 roofC = vec3(0.3, 0.29, 0.28) * (0.85 + 0.3 * bhash(floor(vBP.xz * 0.7)));
          diffuseColor.rgb = mix(mix(flat0, fac, lod), roofC, roofF) * mix(0.7, 1.0, smoothstep(0.0, 9.0, vBP.y + roofF * 99.0));
          float litW = glassM * (1.0 - roofF) * mix(step(0.6, h2), step(0.3, h2), ground);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += uWin * mix(vec3(1.0, 0.86, 0.62), vec3(0.82, 0.9, 1.0), step(0.8, h1)) * (0.5 + 0.5 * h1) * mix(0.28, litW, lod) * (1.0 - roofF)
            + sky * glassM * lod * 0.22 * (1.0 - roofF);`);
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
    // valla publicitaria de 14 × 7 m sobre un mástil, con pasarela y focos
    const bbGeo = mergeSimple([
      [new THREE.PlaneGeometry(14, 7).translate(0, 10.5, 0.16), 0],
      [new THREE.BoxGeometry(14.5, 7.5, 0.3).translate(0, 10.5, 0), 1],
      [new THREE.CylinderGeometry(0.42, 0.5, 7.4, 10).translate(0, 3.7, -0.4), 1],
      [new THREE.BoxGeometry(14.5, 0.12, 1.1).translate(0, 6.7, 0.6), 1],
      ...[-5, -1.7, 1.7, 5].map((x) => [new THREE.BoxGeometry(0.5, 0.16, 0.9).translate(x, 6.9, 1.3), 2]),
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
      ['leafy', crossQuad(9, 9), leaf(T.leafy), 380],
      ['palm', crossQuad(10, 10, 0.47), leaf(T.palm), 300],
      ['bush', crossQuad(3.2, 1.6), leaf(T.bush), 520],
      ['cypress', crossQuad(3.6, 13), leaf(T.cypress), 260],
      ['upine', crossQuad(11, 12), leaf(T.upine), 420],
      ['cherry', crossQuad(8.5, 8.5), leaf(T.cherry), 200],
      ['spine', crossQuad(6, 12), leaf(T.spine), 1400],
      ['rock', rock, new THREE.MeshLambertMaterial({ color: 0x8d7b6a }), 260],
      ['lamp', lampGeo, [steel, this.lampHead], 100],
      ['build', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), this.buildMat, 280],
      ['post', postGeo, postMat, 180],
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
    this.shadows = false; this._fw = new THREE.Vector3();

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
    this.gStart = mkGantry('SALIDA'); this.gCtrl = mkGantry('CONTROL'); this.gMeta = mkGantry('META');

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
    for (let k = 0; k < MIS_STAGES; k++) { const d = STAGES[this.track.stage(k)]; this.envMap(this.track.stage(k)); d.mon.forEach(monument); }
  }

  // Monumentos de la etapa st: dónde van, a qué lado y hacia dónde miran
  _slots(st) {
    let L = this.slots.get(st);
    if (L) return L;
    L = []; this.slots.set(st, L);
    if (st < 0 || st >= MIS_STAGES) return L;
    const tr = this.track, D = STAGES[tr.stage(st)], coast = D.kind === 'coast';
    tr.ensure((st + 1) * STAGE_SEGS + 80);
    const all = D.mon.map(monument), sea = coast ? all.filter((m) => m.sea) : [], land = sea.length ? all.filter((m) => !m.sea) : all;
    let nl = 0, ns = 0;
    SLOTS.forEach((s0, k) => {
      const M = sea.length && k % 2 ? sea[ns++ % sea.length] : land[nl++ % land.length];
      if (!M) return;
      const mg = Math.ceil(M.R / SEG) + 26;
      let seg = -1;
      for (const d of [0, 50, -50, 100, -100]) { const c = st * STAGE_SEGS + s0 + d; if (!tr.featNear(c, mg)) { seg = c; break; } }
      if (seg < 0 || (L.length && seg - L[L.length - 1].seg < 110)) return;
      const side = M.sea ? 1 : coast ? -1 : (k + tr.seed) % 2 ? 1 : -1, e = (M.sea ? 56 : 14) + M.R, d = side * (ROAD_HALF + e), h = tr.hd[seg];
      const x = tr.px[seg] + Math.cos(h) * d, z = tr.pz[seg] + Math.sin(h) * d, q = Math.max(0, seg - 45);
      L.push({ M, seg, side, e, x, z, y: M.sea ? SEA_Y : tr.py[seg] - 0.5, R: M.R, sea: M.sea, rot: Math.atan2(tr.px[q] - x, tr.pz[q] - z) });
    });
    return L;
  }

  reset(track) { this.track = track; this.env.base = track.base; this.segs.clear(); this.slots.clear(); this.i0 = -1; this._prepare(); }

  seg(i) {
    let s = this.segs.get(i);
    if (s) return s;
    const tr = this.track; tr.ensure(i + RAMP_B + 4);
    const cx = tr.px[i], cy = tr.py[i], cz = tr.pz[i], h = tr.hd[i], rx = Math.cos(h), rz = Math.sin(h), bank = bankOf(tr.cv[i]);
    const { a, b, t } = stageMix(i, tr.base);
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
    const H = (side, k, e) => {
      const d = side * (ROAD_HALF + e), wx = cx + rx * d, wz = cz + rz * d, ey = cy - bank * side * ROAD_HALF;
      let y = terrH(a, side, k, e, ey, wx, wz);
      if (t > 0) y = lerp(y, terrH(b, side, k, e, ey, wx, wz), t);
      if (k >= 3) for (const m of mons) if (!m.sea && m.side === side) { const dd = Math.hypot(wx - m.x, wz - m.z); if (dd < m.R + 120) y = lerp(m.y, y, smooth(m.R + 8, m.R + 120, dd)); }
      if (wB > 0) y = lerp(y, bed + vnoise(wx / 23, wz / 23) * 1.2, wB);
      if (wT > 0 && k >= 3) y = lerp(y, Math.max(y, ey + TUN_H + smooth(4, 70, e) * 7), wT);
      return y;
    };
    for (let q = 0; q < TS; q++) {
      const side = q < E.length ? -1 : 1, k = side < 0 ? E.length - 1 - q : q - E.length, e = E[k];
      const d = side * (ROAD_HALF + e), wx = cx + rx * d, wz = cz + rz * d, y = H(side, k, e);
      tp[q * 3] = rx * d; tp[q * 3 + 1] = y - cy; tp[q * 3 + 2] = rz * d;
      const ca = terrC(a, side, k, y, wx, wz), r0 = ca[0], g0 = ca[1], b0 = ca[2];
      const cb = t > 0 ? terrC(b, side, k, y, wx, wz) : ca;
      const sh = inT && k <= 2 ? 0.3 : 1 - 0.4 * wB;
      tc[q * 3] = lerp(r0, cb[0], t) * sh; tc[q * 3 + 1] = lerp(g0, cb[1], t) * sh; tc[q * 3 + 2] = lerp(b0, cb[2], t) * sh;
    }
    // decorado: [tipo, x, y, z, sx, sy, sz, giro, r, g, b] por elemento
    const items = [], lamps = [], rng = mulberry32(i * 7919 + tr.seed), ID = this.typeIds;
    const raw = (type, d, y, sx, sy, sz, rot, tint) => items.push(type, rx * d, y, rz * d, sx, sy, sz, rot, tint ? tint[0] : 1, tint ? tint[1] : 1, tint ? tint[2] : 1);
    const put = (type, side, e, sx, sy, sz, rot, sink = 0.25, tint) => raw(type, side * (ROAD_HALF + e), H(side, e < 1.5 ? 2 : 9, e) - cy - sink, sx, sy, sz, rot, tint);
    const lamp = (s, e, y) => {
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
      if (!near && i > 60 && i % ADS.every === 40) {
        const n = Math.floor(i / ADS.every), s = D.kind === 'coast' || n % 2 ? -1 : 1;
        if (!(mons.length && clear(s, 7, 26, false))) put(ID['bb' + n % ADS.slots.length], s, 7, 1, 1, 1, -h - s * 0.32, 0.3);
      }
      if (D.row && !near && i % D.row[1] === 0) for (const s of [-1, 1]) { const k = lerp(D.row[3], D.row[4], rng()); put(ID[D.row[0]], s, D.row[2], k, k, k, rng() * 6.28); }
      if (D.lamps && !near && i % 10 === 0) for (const s of [-1, 1]) lamp(s, 2.0, 0);
      for (const sc of D.scatter) for (const s of [-1, 1]) {
        if ((sc[7] === 'l' && s > 0) || (sc[7] === 'r' && s < 0)) continue;
        let n = Math.floor(sc[1]); if (rng() < sc[1] - n) n++;
        for (let q = 0; q < n; q++) {
          const e = sc[2] + Math.pow(rng(), sc[4]) * (sc[3] - sc[2]), k = lerp(sc[5], sc[6], rng()), rot = rng() * 6.28;
          if ((near && e < 9) || (mons.length && clear(s, e, 8, false))) continue;
          if (sc[0] === 'rock') put(ID.rock, s, e, k, k * (0.6 + rng() * 0.5), k, rot);
          else put(ID[sc[0]], s, e, k, k, k, rot, sc[0] === 'bush' ? 0.1 : 0.25);
        }
      }
      for (const bd of D.build) for (const s of [-1, 1]) {
        if ((i + (s > 0 ? 0 : (bd[0] >> 1))) % bd[0] !== 0) continue;
        const e = lerp(bd[1], bd[2], rng()), w = lerp(bd[3], bd[4], rng()), hh = lerp(bd[5], bd[6], Math.pow(rng(), bd[7])), dp = 14 + rng() * 8;
        const tint = PAL[bi].tints[(rng() * PAL[bi].tints.length) | 0];
        if ((D.kind === 'coast' && s > 0) || (near && e < 30) || (mons.length && clear(s, e, 22, true))) continue;
        put(ID.build, s, e, dp, hh, w, -h + (e > 55 ? rng() - 0.5 : 0), 2, tint);
      }
    }
    s = { tp, tc, items, lamps, ft: inT ? 1 : onB ? 2 : 0 };
    this.segs.set(i, s);
    return s;
  }

  rebuild(i0) {
    const tr = this.track; tr.ensure(i0 + N + RAMP_B + 6);
    // limpiar caché antigua
    if (this.segs.size > N * 3) for (const k of this.segs.keys()) if (k < i0 - 20 || k > i0 + N * 2) this.segs.delete(k);
    this.i0 = i0;
    const ic = i0 + WIN_BACK;
    const ox = (this.ox = tr.px[ic]), oy = (this.oy = tr.py[ic]), oz = (this.oz = tr.pz[ic]);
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
    const gp = this.lampGlowGeo.attributes.position.array; let gn = 0;
    const RL = ROAD_HALF + RAIL_OFF, DE = ROAD_HALF + 1.3;
    const tunR = [], brR = [], railR = [];
    let runT = -1, runB = -1, runR = 0, prev = 0;
    for (let n = 0; n <= N; n++) {
      const i = i0 + n, cx = tr.px[i] - ox, cy = tr.py[i] - oy, cz = tr.pz[i] - oz, h = tr.hd[i];
      const rx = Math.cos(h), rz = Math.sin(h), bank = bankOf(tr.cv[i]), sl = tr.sl[i];
      const sg = this.seg(i), ft = sg.ft;
      // tramos consecutivos de túnel y de puente
      if (ft === 1 && prev !== 1) { runT = n; if (n > runR) railR.push([runR, n]); }
      if (ft !== 1 && prev === 1) { tunR.push([runT, n - 1]); runR = n - 1; }
      if (ft === 2 && prev !== 2) runB = n;
      if (ft !== 2 && prev === 2) brR.push([runB, n - 1]);
      prev = ft;
      // calzada
      let o = n * 6;
      rp[o] = cx - rx * ROAD_HALF; rp[o + 1] = cy + bank * ROAD_HALF; rp[o + 2] = cz - rz * ROAD_HALF;
      rp[o + 3] = cx + rx * ROAD_HALF; rp[o + 4] = cy - bank * ROAD_HALF; rp[o + 5] = cz + rz * ROAD_HALF;
      let nx = bank * rx - sl * Math.sin(h), nz = bank * rz + sl * Math.cos(h), nl = 1 / Math.hypot(nx, 1, nz);
      rn[o] = rn[o + 3] = nx * nl; rn[o + 1] = rn[o + 4] = nl; rn[o + 2] = rn[o + 5] = nz * nl;
      if (ft === 1) { rc[o] = rc[o + 3] = 0.8; rc[o + 1] = rc[o + 4] = 0.66; rc[o + 2] = rc[o + 5] = 0.52; }
      else rc[o] = rc[o + 1] = rc[o + 2] = rc[o + 3] = rc[o + 4] = rc[o + 5] = 1;
      const v = (i - vBase) * SEG / TX.ROAD_TEX_LEN;
      o = n * 4; ru[o] = 0; ru[o + 1] = v; ru[o + 2] = 1; ru[o + 3] = v;
      // quitamiedos
      o = n * 12;
      for (let sd = 0; sd < 2; sd++) {
        const s = sd ? 1 : -1, x = cx + rx * RL * s, z = cz + rz * RL * s, y = cy - bank * RL * s - 0.06, q = o + sd * 6;
        lp[q] = x; lp[q + 1] = y; lp[q + 2] = z; lp[q + 3] = x; lp[q + 4] = y + 0.8; lp[q + 5] = z;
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
      // decorado
      const it = sg.items;
      for (let q = 0; q < it.length; q += 11) {
        const c = inst(it[q], it[q + 1] + cx, it[q + 2] + cy, it[q + 3] + cz, it[q + 4], it[q + 5], it[q + 6], it[q + 7]);
        if (c >= 0 && it[q] === ID.build) { bcol[c * 3] = it[q + 8]; bcol[c * 3 + 1] = it[q + 9]; bcol[c * 3 + 2] = it[q + 10]; }
      }
      const lm = sg.lamps;
      for (let q = 0; q < lm.length && gn < 120; q += 3, gn++) { gp[gn * 3] = lm[q] + cx; gp[gn * 3 + 1] = lm[q + 1] + cy; gp[gn * 3 + 2] = lm[q + 2] + cz; }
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
    const nb = Math.ceil((i0 + WIN_BACK + 1) / STAGE_SEGS) * STAGE_SEGS;
    place(this.gCtrl, nb < MIS_SEGS ? nb : -1); place(this.gMeta, MIS_SEGS);
    // mar visible sólo cerca de la costa
    this.sea.visible = tr.def(Math.floor(i0 / STAGE_SEGS)).kind === 'coast' || tr.def(Math.floor((i0 + N) / STAGE_SEGS)).kind === 'coast';
  }

  // Sombras reales del sol sobre la calzada y el terreno (además de la mancha bajo cada coche)
  setShadows(on) {
    this.shadows = on; this.renderer.shadowMap.enabled = on;
    const sh = this.sun.shadow, c = sh.camera;
    sh.mapSize.set(2048, 2048); sh.bias = -0.0004; sh.normalBias = 0.08;
    c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.near = 10; c.far = 400; c.updateProjectionMatrix();
    for (const m of [this.road, this.terrain, this.lid, this.deck]) m.receiveShadow = on;
    const T = this.typeIds, cast = [this.rail, this.gStart, this.gCtrl, this.gMeta, ...this.monPool];
    for (const k in T) if (k !== 'cabM' && k !== 'cabS') cast.push(this.inst[T[k]]);
    for (const o of cast) o.traverse((m) => { if (m.isMesh) m.castShadow = on; });
    for (const m of [this.inst[T.build], ...this.monPool]) m.receiveShadow = on;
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
    sc.fog.color.copy(env.fog).lerp(TUN_FOG, tun); sc.fog.near = lerp(env.fogNear, 60, tun); sc.fog.far = env.fogFar;
    this.hemi.color.copy(env.hemiSky).lerp(TUN_LIGHT, tun); this.hemi.groundColor.copy(env.hemiGround).lerp(TUN_GROUND, tun);
    // alumbrado: con farolas, la noche no es negra (luz ambiente cálida y charcos de luz en la calzada)
    const lampOn = env.night * (STAGES[env.t < 0.5 ? env.a : env.b].lamps ? 1 : 0.25) * (1 - tun);
    this.lampU.uLamp.value = lampOn * 0.55; this.lampU.uLampV.value = this.vBase % 10;
    this.hemi.intensity = lerp(env.hemiI, 1.25, tun) + lampOn * 0.45;
    this.sun.color.copy(env.sunColor); this.sun.intensity = env.sunI * (1 - tun);
    if (this.shadows) {
      // el mapa de sombras cubre la calzada por delante del coche
      const t = this.sun.target.position; camera.getWorldDirection(this._fw); t.copy(cp).addScaledVector(this._fw, 46); t.y = cp.y - 2;
      this.sun.position.copy(t).addScaledVector(env.sunDir, 160); this.sun.castShadow = env.sunDir.y > 0.06 && tun < 0.9;
    } else { this.sun.position.copy(env.sunDir).multiplyScalar(100); this.sun.target.position.set(0, 0, 0); }
    sc.environment = this.envMap(env.t < 0.5 ? env.a : env.b);
    sc.environmentIntensity = 1 - 0.8 * tun;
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
      const ms = D.mon.map(monument); let tot = 0, hm = 1;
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
    rm.roughness = lerp(0.8, 0.2, wet); rm.envMapIntensity = lerp(0.55, 1.6, wet);
    rm.color.setScalar(lerp(1, 0.62, wet)); rm.emissiveIntensity = env.snowRoad * 0.3 * (1 - tun);
    const n = env.night;
    this.lampHead.emissiveIntensity = n * 3; this.adLamp.emissiveIntensity = n * 3;
    for (const m of this.adMats) m.emissiveIntensity = n * 0.55;
    this.lampGlowMat.opacity = clamp(n * 1.2 - 0.2, 0, 1);
    this.lampGlow.visible = n > 0.2;
    if (shared) {
      shared.tail.emissiveIntensity = 0.6 + Math.max(n, tun) * 0.9;
      shared.shadow.opacity = lerp(0.8, 0.45, Math.max(n, tun, env.rain * 0.8, env.snow * 0.6)) * (this.shadows ? 0.5 : 1);
    }
  }
}
const TUN_FOG = new THREE.Color(0x1c150f), TUN_LIGHT = new THREE.Color(0xffc48a), TUN_GROUND = new THREE.Color(0x4a3a2a);

export { START_SEG, SEA_Y };
