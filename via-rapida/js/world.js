// Mundo 3D: ventana de carretera que avanza con el jugador, terreno, quitamiedos,
// decorado instanciado, cielo, telón de fondo, mar e iluminación por entorno.
import * as THREE from '../vendor/three.min.js';
import { SEG, ROAD_HALF, RAIL_OFF, STAGE_SEGS, BLEND_SEGS, WIN_AHEAD, WIN_BACK, BIOMES } from './config.js';
import { clamp, lerp, smooth, mulberry32, fbm, vnoise } from './util.js';
import { bankOf } from './track.js';
import * as TX from './textures.js';

const N = WIN_AHEAD + WIN_BACK;
const E = [-1.0, 0, 1.4, 4, 9, 20, 42, 80, 140, 235];   // desplazamientos del terreno desde el borde
const TS = E.length * 2;
const SEA_Y = -3.2;
const START_SEG = 22;

export function biomeMix(i) {
  const st = Math.floor(i / STAGE_SEGS), r = i - st * STAGE_SEGS;
  return { a: st % 4, b: (st + 1) % 4, t: smooth(STAGE_SEGS - BLEND_SEGS, STAGE_SEGS, r) };
}

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const PAL = {
  verge: lin(0x8a8478),
  0: { a: lin(0x8c8a4a), b: lin(0x5f7a36), sand: lin(0xd9c89a), scrub: lin(0x93935a) },
  1: { a: lin(0x3f6b2a), b: lin(0x5a8234) },
  2: { a: lin(0xc58a5a), b: lin(0xa9683c) },
  3: { a: lin(0x3a403a), b: lin(0x2a2f2c) },
};
const AMP = [28, 30, 9, 1.2], RIDGE = [22, 26, 24, 0];

function terrH(bi, side, k, e, ey, wx, wz) {
  if (k === 0) return ey - 0.5;
  if (k === 1) return ey - 0.02;
  if (k === 2) return ey - 0.07;
  const n2 = vnoise(wx / 23, wz / 23);
  if (bi === 0 && side > 0) return lerp(ey - 0.45, SEA_Y - 2.6 + n2 * 1.4, smooth(2, 56, e));
  const n = fbm(wx / 110, wz / 110);
  return ey - 0.45 * smooth(1.4, 4, e) + smooth(4, 150, e) * AMP[bi] * (n * 1.7 - 0.45) + smooth(60, 235, e) * RIDGE[bi] + n2 * smooth(4, 30, e) * 1.6;
}
const _c = [0, 0, 0];
function terrC(bi, side, k, y, wx, wz) {
  if (k <= 2) { _c[0] = PAL.verge[0]; _c[1] = PAL.verge[1]; _c[2] = PAL.verge[2]; return _c; }
  const p = PAL[bi], m = vnoise(wx / 37, wz / 37);
  let A = p.a, B = p.b;
  if (bi === 0 && side > 0) { A = p.sand; B = y < 1.5 ? p.sand : p.scrub; }
  const v = 0.9 + 0.2 * vnoise(wx / 9, wz / 9);
  for (let q = 0; q < 3; q++) _c[q] = lerp(A[q], B[q], m) * v;
  return _c;
}

// ───────── Entorno (cielo, niebla, luces) interpolado entre etapas ─────────
const COLOR_KEYS = ['zenith', 'horizon', 'ground', 'cloud', 'cloudShade', 'sunColor', 'hemiSky', 'hemiGround', 'fog', 'mtnFar', 'mtnNear'];
const NUM_KEYS = ['cloudiness', 'sunEl', 'sunAz', 'sunI', 'hemiI', 'fogNear', 'exposure', 'night', 'stars', 'mtn', 'city'];
const BC = BIOMES.map((b) => { const o = {}; COLOR_KEYS.forEach((k) => (o[k] = new THREE.Color(b[k]))); return o; });

export class Env {
  constructor() {
    COLOR_KEYS.forEach((k) => (this[k] = new THREE.Color()));
    this.sunDir = new THREE.Vector3();
    this.set(0, 0, 0);
  }
  set(a, b, t) {
    this.a = a; this.b = b; this.t = t;
    COLOR_KEYS.forEach((k) => this[k].lerpColors(BC[a][k], BC[b][k], t));
    NUM_KEYS.forEach((k) => (this[k] = lerp(BIOMES[a][k], BIOMES[b][k], t)));
    const el = this.sunEl * Math.PI / 180, az = this.sunAz * Math.PI / 180;
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    return this;
  }
  at(s) { const m = biomeMix(Math.floor(s / SEG)); return this.set(m.a, m.b, m.t); }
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

export class World {
  constructor(renderer, scene, track) {
    this.renderer = renderer; this.scene = scene; this.track = track;
    this.i0 = -1; this.ox = 0; this.oy = 0; this.oz = 0;
    this.segs = new Map();
    this.env = new Env();
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // calzada
    this.roadGeo = new THREE.BufferGeometry();
    const rp = new Float32Array((N + 1) * 6), ridx = [];
    this.roadGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3).setUsage(THREE.DynamicDrawUsage));
    this.roadGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.roadGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((N + 1) * 4), 2).setUsage(THREE.DynamicDrawUsage));
    for (let n = 0; n < N; n++) { const a = n * 2; ridx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    this.roadGeo.setIndex(ridx);
    this.roadMat = new THREE.MeshStandardMaterial({ map: TX.roadTexture(aniso), roughness: 0.8, metalness: 0, envMapIntensity: 0.55 });
    this.road = new THREE.Mesh(this.roadGeo, this.roadMat); this.road.frustumCulled = false; scene.add(this.road);

    // terreno
    this.terGeo = new THREE.BufferGeometry();
    const tv = (N + 1) * TS, tidx = [];
    for (const [k, sz] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) {
      this.terGeo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(tv * sz), sz).setUsage(THREE.DynamicDrawUsage));
    }
    for (let n = 0; n < N; n++) for (let k = 0; k < TS - 1; k++) {
      const a = n * TS + k, b = a + 1, c = a + TS + 1, d = a + TS; tidx.push(a, b, c, a, c, d);
    }
    this.terGeo.setIndex(tidx);
    this.terMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: TX.groundTexture(), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
    this.terrain = new THREE.Mesh(this.terGeo, this.terMat); this.terrain.frustumCulled = false; scene.add(this.terrain);

    // quitamiedos
    this.railGeo = new THREE.BufferGeometry();
    const lidx = [];
    for (const [k, sz] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      this.railGeo.setAttribute(k, new THREE.BufferAttribute(new Float32Array((N + 1) * 4 * sz), sz).setUsage(THREE.DynamicDrawUsage));
    }
    for (let n = 0; n < N; n++) for (const o of [0, 2]) { const a = n * 4 + o; lidx.push(a, a + 1, a + 5, a, a + 5, a + 4); }
    this.railGeo.setIndex(lidx);
    this.railMat = new THREE.MeshStandardMaterial({ map: TX.railTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.7, envMapIntensity: 0.9 });
    this.rail = new THREE.Mesh(this.railGeo, this.railMat); this.rail.frustumCulled = false; scene.add(this.rail);

    // decorado instanciado
    const T = TX.treeTextures();
    const leaf = (map) => new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
    const bt = TX.buildingTextures(), bb = TX.billboardTextures();
    this.buildMat = new THREE.MeshLambertMaterial({ map: bt.map, emissiveMap: bt.emissive, emissive: 0xffffff, emissiveIntensity: 0 });
    const rock = new THREE.IcosahedronGeometry(1, 1), rr = mulberry32(7), rpos = rock.attributes.position;
    for (let i = 0; i < rpos.count; i++) {
      const x = rpos.getX(i), y = rpos.getY(i), z = rpos.getZ(i), k = 0.8 + 0.4 * vnoise(x * 3 + 5, y * 3 + z * 2 + 9) + rr() * 0;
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
    const bbGeo = mergeSimple([
      [new THREE.PlaneGeometry(11, 5.5).translate(0, 7.6, 0.05), 0],
      [new THREE.BoxGeometry(11.3, 5.8, 0.08).translate(0, 7.6, 0), 1],
      [new THREE.BoxGeometry(0.3, 5, 0.3).translate(-3.4, 2.5, -0.1), 1],
      [new THREE.BoxGeometry(0.3, 5, 0.3).translate(3.4, 2.5, -0.1), 1],
    ]);
    const postGeo = mergeSimple([
      [new THREE.BoxGeometry(0.12, 1.05, 0.05).translate(0, 0.52, 0), 0],
      [new THREE.BoxGeometry(0.125, 0.16, 0.055).translate(0, 0.86, 0), 1],
    ]);
    const postMat = [new THREE.MeshLambertMaterial({ color: 0xe8e8e8 }), new THREE.MeshLambertMaterial({ color: 0x222222, emissive: 0xffb020, emissiveIntensity: 0.25 })];
    const defs = [
      ['leafy', crossQuad(9, 9), leaf(T.leafy), 380],
      ['pine', crossQuad(6, 12), leaf(T.pine), 1400],
      ['palm', crossQuad(10, 10, 0.47), leaf(T.palm), 300],
      ['bush', crossQuad(3.2, 1.6), leaf(T.bush), 520],
      ['cactus', crossQuad(2.6, 5.2), leaf(T.cactus), 220],
      ['rock', rock, new THREE.MeshLambertMaterial({ color: 0x8d7b6a }), 260],
      ['lamp', lampGeo, [steel, this.lampHead], 100],
      ['build', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), this.buildMat, 260],
      ['post', postGeo, postMat, 90],
      ['bb0', bbGeo, [new THREE.MeshLambertMaterial({ map: bb[0] }), steel], 6],
      ['bb1', bbGeo, [new THREE.MeshLambertMaterial({ map: bb[1] }), steel], 6],
    ];
    this.inst = {};
    this.typeIds = {};
    defs.forEach(([name, geo, mat, cap], id) => {
      const m = new THREE.InstancedMesh(geo, mat, cap);
      m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.inst[id] = m; this.typeIds[name] = id; scene.add(m);
    });
    this.nTypes = defs.length;

    // halos de farolas
    this.glowTex = TX.glowTexture();
    this.lampGlowGeo = new THREE.BufferGeometry();
    this.lampGlowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.lampGlowMat = new THREE.PointsMaterial({ map: this.glowTex, size: 6.5, sizeAttenuation: true, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffd9a0, fog: false, toneMapped: false });
    this.lampGlow = new THREE.Points(this.lampGlowGeo, this.lampGlowMat); this.lampGlow.frustumCulled = false; scene.add(this.lampGlow);

    // cielo y telón de fondo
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

    // mar
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x0b4a5e, roughness: 0.22, metalness: 0.1, envMapIntensity: 1.1 }));
    this.sea.frustumCulled = false; scene.add(this.sea);

    // luces
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2); scene.add(this.sun); scene.add(this.sun.target);
    scene.fog = new THREE.Fog(0xffffff, 150, (WIN_AHEAD - 8) * SEG);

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
    this.gStart = mkGantry('SALIDA'); this.gCtrl = mkGantry('CONTROL');

    this._buildEnvMaps();
  }

  _buildEnvMaps() {
    const pm = new THREE.PMREMGenerator(this.renderer), sc = new THREE.Scene(), u = skyUniforms(); u.uEnv.value = 1;
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), new THREE.ShaderMaterial({ uniforms: u, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, toneMapped: false })));
    const e = new Env();
    this.envMaps = BIOMES.map((_, i) => { applySky(u, e.set(i, i, 0)); return pm.fromScene(sc, 0, 1, 500).texture; });
    pm.dispose();
  }

  reset(track) { this.track = track; this.segs.clear(); this.i0 = -1; }

  seg(i) {
    let s = this.segs.get(i);
    if (s) return s;
    const tr = this.track; tr.ensure(i);
    const cx = tr.px[i], cy = tr.py[i], cz = tr.pz[i], h = tr.hd[i], rx = Math.cos(h), rz = Math.sin(h), bank = bankOf(tr.cv[i]);
    const { a, b, t } = biomeMix(i);
    const tp = new Float32Array(TS * 3), tc = new Float32Array(TS * 3);
    const H = (side, k, e) => {
      const d = side * (ROAD_HALF + e), wx = cx + rx * d, wz = cz + rz * d, ey = cy - bank * side * ROAD_HALF;
      const ya = terrH(a, side, k, e, ey, wx, wz);
      return t > 0 ? lerp(ya, terrH(b, side, k, e, ey, wx, wz), t) : ya;
    };
    for (let q = 0; q < TS; q++) {
      const side = q < E.length ? -1 : 1, k = side < 0 ? E.length - 1 - q : q - E.length, e = E[k];
      const d = side * (ROAD_HALF + e), wx = cx + rx * d, wz = cz + rz * d, y = H(side, k, e);
      tp[q * 3] = rx * d; tp[q * 3 + 1] = y - cy; tp[q * 3 + 2] = rz * d;
      const ca = terrC(a, side, k, y, wx, wz), r0 = ca[0], g0 = ca[1], b0 = ca[2];
      const cb = t > 0 ? terrC(b, side, k, y, wx, wz) : ca;
      tc[q * 3] = lerp(r0, cb[0], t); tc[q * 3 + 1] = lerp(g0, cb[1], t); tc[q * 3 + 2] = lerp(b0, cb[2], t);
    }
    // decorado
    const items = [], lamps = [], rng = mulberry32(i * 7919 + tr.seed), ID = this.typeIds;
    const put = (type, side, e, sx, sy, sz, rot, sink = 0.25) => {
      const d = side * (ROAD_HALF + e);
      items.push(type, rx * d, H(side, e < 1.5 ? 2 : 9, e) - cy - sink, rz * d, sx, sy, sz, rot);
    };
    const bi = rng() < t ? b : a;
    if (i % 12 === 0 && i > START_SEG) for (const s of [-1, 1]) put(ID.post, s, 1.05, 1, 1, 1, -h, 0);
    if (i > 60 && i % 131 === 17 && bi !== 3) put(rng() < 0.5 ? ID.bb0 : ID.bb1, i % 262 === 17 ? -1 : 1, bi === 0 ? 5.5 : 8, 1, 1, 1, -h, 0.3);
    if (bi === 0) {
      if (i % 6 === 0) for (const s of [-1, 1]) { const k = 0.85 + rng() * 0.4; put(ID.palm, s, 3.4, k, k, k, rng() * 6.28); }
      for (let n = 0; n < 2; n++) if (rng() < 0.55) { const k = 0.8 + rng() * 1.3; put(ID.bush, -1, 6 + rng() * rng() * 110, k, k, k, rng() * 6.28, 0.1); }
      if (rng() < 0.1) { const k = 0.8 + rng() * 0.4; put(ID.palm, 1, 9 + rng() * 26, k, k, k, rng() * 6.28); }
      if (rng() < 0.12) { const k = 0.6 + rng() * 2.2; put(ID.rock, rng() < 0.5 ? -1 : 1, 6 + rng() * 60, k, k * 0.8, k, rng() * 6.28); }
    } else if (bi === 1) {
      for (const s of [-1, 1]) {
        const n = 2 + (rng() < 0.6 ? 1 : 0);
        for (let q = 0; q < n; q++) {
          const k = 0.75 + rng() * 0.8, e = 5 + rng() * rng() * 170;
          put(rng() < 0.72 ? ID.pine : ID.leafy, s, e, k, k, k, rng() * 6.28);
        }
        if (rng() < 0.3) { const k = 0.7 + rng(); put(ID.bush, s, 4.5 + rng() * 20, k, k, k, rng() * 6.28, 0.1); }
      }
    } else if (bi === 2) {
      for (const s of [-1, 1]) {
        if (rng() < 0.2) { const k = 0.7 + rng() * 0.8; put(ID.cactus, s, 6 + rng() * 90, k, k, k, rng() * 6.28); }
        if (rng() < 0.22) { const k = 0.5 + rng() * rng() * 4; put(ID.rock, s, 5 + rng() * 150, k, k * (0.6 + rng() * 0.8), k, rng() * 6.28); }
        if (rng() < 0.3) { const k = 0.6 + rng() * 0.8; put(ID.bush, s, 5 + rng() * 60, k, k * 0.8, k, rng() * 6.28, 0.1); }
      }
    } else {
      if (i % 10 === 0) for (const s of [-1, 1]) {
        put(ID.lamp, s, 2.0, 1, 1, 1, s > 0 ? -h + Math.PI : -h, 0);
        const d = s * (ROAD_HALF + 2.0 - 2.4);
        lamps.push(rx * d, 8.8 - bank * d, rz * d);
      }
      for (const s of [-1, 1]) {
        if (i % 5 === (s > 0 ? 0 : 2)) put(ID.build, s, 24 + rng() * 26, 15 + rng() * 9, 14 + rng() * rng() * 60, 15 + rng() * 6, -h, 2);
        if (i % 7 === (s > 0 ? 3 : 5)) put(ID.build, s, 78 + rng() * 110, 22 + rng() * 14, 40 + rng() * 100, 22 + rng() * 14, -h + rng(), 2);
        if (rng() < 0.12) { const k = 0.7 + rng() * 0.4; put(ID.leafy, s, 5 + rng() * 9, k, k, k, rng() * 6.28); }
      }
    }
    s = { tp, tc, items, lamps };
    this.segs.set(i, s);
    return s;
  }

  rebuild(i0) {
    const tr = this.track; tr.ensure(i0 + N + 2);
    // limpiar caché antigua
    if (this.segs.size > N * 3) for (const k of this.segs.keys()) if (k < i0 - 20 || k > i0 + N * 2) this.segs.delete(k);
    this.i0 = i0;
    const ic = i0 + WIN_BACK;
    const ox = (this.ox = tr.px[ic]), oy = (this.oy = tr.py[ic]), oz = (this.oz = tr.pz[ic]);
    const rp = this.roadGeo.attributes.position.array, rn = this.roadGeo.attributes.normal.array, ru = this.roadGeo.attributes.uv.array;
    const tp = this.terGeo.attributes.position.array, tc = this.terGeo.attributes.color.array, tu = this.terGeo.attributes.uv.array;
    const lp = this.railGeo.attributes.position.array, ln = this.railGeo.attributes.normal.array, lu = this.railGeo.attributes.uv.array;
    const vBase = Math.floor(i0 / 6) * 6, uo = ((ox / 12) % 1), vo = ((oz / 12) % 1);
    const counts = new Int32Array(this.nTypes), arrs = [], caps = [];
    for (let k = 0; k < this.nTypes; k++) { arrs.push(this.inst[k].instanceMatrix.array); caps.push(this.inst[k].instanceMatrix.count); }
    const gp = this.lampGlowGeo.attributes.position.array; let gn = 0;
    const RL = ROAD_HALF + RAIL_OFF;
    for (let n = 0; n <= N; n++) {
      const i = i0 + n, cx = tr.px[i] - ox, cy = tr.py[i] - oy, cz = tr.pz[i] - oz, h = tr.hd[i];
      const rx = Math.cos(h), rz = Math.sin(h), bank = bankOf(tr.cv[i]), sl = tr.sl[i];
      // calzada
      let o = n * 6;
      rp[o] = cx - rx * ROAD_HALF; rp[o + 1] = cy + bank * ROAD_HALF; rp[o + 2] = cz - rz * ROAD_HALF;
      rp[o + 3] = cx + rx * ROAD_HALF; rp[o + 4] = cy - bank * ROAD_HALF; rp[o + 5] = cz + rz * ROAD_HALF;
      let nx = bank * rx - sl * Math.sin(h), nz = bank * rz + sl * Math.cos(h), nl = 1 / Math.hypot(nx, 1, nz);
      rn[o] = rn[o + 3] = nx * nl; rn[o + 1] = rn[o + 4] = nl; rn[o + 2] = rn[o + 5] = nz * nl;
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
      const sg = this.seg(i), st = sg.tp, sc = sg.tc; o = n * TS * 3; let uo2 = n * TS * 2;
      for (let q = 0; q < TS; q++) {
        const x = st[q * 3] + cx, z = st[q * 3 + 2] + cz;
        tp[o] = x; tp[o + 1] = st[q * 3 + 1] + cy; tp[o + 2] = z;
        tc[o] = sc[q * 3]; tc[o + 1] = sc[q * 3 + 1]; tc[o + 2] = sc[q * 3 + 2]; o += 3;
        tu[uo2++] = x / 12 + uo; tu[uo2++] = z / 12 + vo;
      }
      // decorado
      const it = sg.items;
      for (let q = 0; q < it.length; q += 8) {
        const ty = it[q], c = counts[ty]; if (c >= caps[ty]) continue;
        const m = arrs[ty], b = c * 16, sx = it[q + 4], sy = it[q + 5], sz = it[q + 6], cs = Math.cos(it[q + 7]), sn = Math.sin(it[q + 7]);
        m[b] = sx * cs; m[b + 1] = 0; m[b + 2] = -sx * sn; m[b + 3] = 0;
        m[b + 4] = 0; m[b + 5] = sy; m[b + 6] = 0; m[b + 7] = 0;
        m[b + 8] = sz * sn; m[b + 9] = 0; m[b + 10] = sz * cs; m[b + 11] = 0;
        m[b + 12] = it[q + 1] + cx; m[b + 13] = it[q + 2] + cy; m[b + 14] = it[q + 3] + cz; m[b + 15] = 1;
        counts[ty] = c + 1;
      }
      const lm = sg.lamps;
      for (let q = 0; q < lm.length && gn < 120; q += 3, gn++) { gp[gn * 3] = lm[q] + cx; gp[gn * 3 + 1] = lm[q + 1] + cy; gp[gn * 3 + 2] = lm[q + 2] + cz; }
    }
    for (const g of [this.roadGeo, this.railGeo]) { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.attributes.uv.needsUpdate = true; }
    this.terGeo.attributes.position.needsUpdate = true; this.terGeo.attributes.color.needsUpdate = true; this.terGeo.attributes.uv.needsUpdate = true;
    this.terGeo.computeVertexNormals();
    for (let k = 0; k < this.nTypes; k++) { this.inst[k].count = counts[k]; this.inst[k].instanceMatrix.needsUpdate = true; }
    this.lampGlowGeo.setDrawRange(0, gn); this.lampGlowGeo.attributes.position.needsUpdate = true;

    // pórticos
    const place = (g, si) => {
      const vis = si >= i0 && si <= i0 + N; g.visible = vis;
      if (vis) { g.position.set(tr.px[si] - ox, tr.py[si] - oy, tr.pz[si] - oz); g.rotation.y = -tr.hd[si]; }
    };
    place(this.gStart, START_SEG);
    const nb = Math.ceil((i0 + WIN_BACK + 1) / STAGE_SEGS) * STAGE_SEGS;
    place(this.gCtrl, nb);
    // mar visible sólo cerca de la costa
    const s0 = Math.floor(i0 / STAGE_SEGS), s1 = Math.floor((i0 + N) / STAGE_SEGS);
    this.sea.visible = s0 % 4 === 0 || s1 % 4 === 0 || (s0 + 3) % 4 === 0 && (i0 % STAGE_SEGS) > STAGE_SEGS - N - BLEND_SEGS;
  }

  // Llamar una vez por fotograma antes de colocar los objetos
  update(playerS, time) {
    const i0 = Math.max(0, Math.floor(playerS / SEG) - WIN_BACK);
    if (i0 !== this.i0) this.rebuild(i0);
    this.skyU.uTime.value = time;
  }

  applyEnv(camera, shared) {
    const env = this.env, sc = this.scene;
    applySky(this.skyU, env);
    sc.fog.color.copy(env.fog); sc.fog.near = env.fogNear;
    this.hemi.color.copy(env.hemiSky); this.hemi.groundColor.copy(env.hemiGround); this.hemi.intensity = env.hemiI;
    this.sun.color.copy(env.sunColor); this.sun.intensity = env.sunI;
    this.sun.position.copy(env.sunDir).multiplyScalar(100); this.sun.target.position.set(0, 0, 0);
    sc.environment = this.envMaps[env.t < 0.5 ? env.a : env.b];
    this.renderer.toneMappingExposure = env.exposure;
    this.sky.position.copy(camera.position);
    const H = 230;
    for (const [m, w] of [[this.mountains, env.mtn], [this.skyline, env.city]]) {
      const u = m.userData.u;
      m.visible = w > 0.01;
      m.position.set(camera.position.x, camera.position.y + 0.23 * H - (1 - w) * H * 0.8, camera.position.z);
      u.uNear.value.copy(env.mtnNear); u.uFar.value.copy(env.mtnFar); u.uFog.value.copy(env.fog);
    }
    this.skyline.userData.u.uWin.value.setRGB(1.0, 0.75, 0.4).multiplyScalar(env.night * 0.9);
    this.sea.position.set(camera.position.x, SEA_Y - this.oy, camera.position.z);
    const n = env.night;
    this.buildMat.emissiveIntensity = n * 1.3;
    this.lampHead.emissiveIntensity = n * 3;
    this.lampGlowMat.opacity = clamp(n * 1.2 - 0.2, 0, 1);
    this.lampGlow.visible = n > 0.2;
    if (shared) {
      shared.tail.emissiveIntensity = 0.6 + n * 0.9;
      shared.shadow.opacity = lerp(0.8, 0.45, n);
    }
  }
}

export { START_SEG, SEA_Y };
