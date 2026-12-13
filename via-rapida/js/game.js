// Vía Rápida — bucle principal, física del coche, tráfico, turbo, monedas, garaje e interfaz.
import * as THREE from '../vendor/three.min.js';
import { SEG, LANES, LANE_W, ROAD_HALF, RAIL_OFF, STAGE_LEN, MIS_STAGES, MISSIONS, NMIS, RULES, CARS, TRAFFIC_TYPES, TRAFFIC_COLORS, LANE_SPEED, PAYMENTS, TEST_UNLOCK, STARS, starsFor, roadOf, SIGN_COLORS, laneX, stageOf, UPG, tuned, CATS, catOf, ADS, DAYNIGHT, QUALITY, PRICE } from './config.js';
import { t as tr, translateDom, LANG, LOCALE, LANGS, setLang, dec, ord, MISSING } from './i18n.js';
import { clamp, lerp, damp, smooth, mulberry32 } from './util.js';
import { Track } from './track.js';
import { World, START_SEG } from './world.js';
import * as CR from './cars.js';
import { flameTexture } from './textures.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { Weather } from './weather.js';
import { save, persist } from './store.js';
import { Post } from './post.js';
import { Cockpit } from './cockpit.js';
import { Ads } from './ads.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const AUTO = Q.has('auto'), AUTO_LEFT = Q.get('fork') === 'l';      // ?fork=l: el piloto automático toma el ramal izquierdo
const TOUCH = matchMedia('(pointer: coarse)').matches;
const fmt = (n) => Math.round(n).toLocaleString(LANG === 'en' ? 'en-US' : 'de-DE');      // millares: 1,800 en inglés y 1.800 en español
const fmtTime = (s) => `${Math.floor(s / 60)}:${dec((s % 60).toFixed(1).padStart(4, '0'))}`;

// ───────── Render ─────────
const app = $('app'), canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 0.5, 0.4, 1500);
scene.add(camera);
// Calidad: 0 ALTA (aspecto de cine: posprocesado y sombras reales) · 1 BAJA (sin ellos, a resolución 1× y con menos
// distancia de dibujo) · 2 AHORRO (como BAJA y a 30 imágenes por segundo). ?fx=0 quita el posprocesado; ?q=N fuerza la calidad.
let quality = Q.has('q') ? clamp(+Q.get('q') | 0, 0, 2) : save.quality, fxDrop = false;
let pixelRatio = Q.has('pr') ? +Q.get('pr') : Math.min(window.devicePixelRatio || 1, quality ? 1 : 2);
let baseFov = 60, weather = null, vw = 2, vh = 1;
const FX_OFF = Q.get('fx') === '0';
let postFx = null, post = null;      // post: el posprocesado en uso (null = dibujo directo)
function resize() {
  const w = vw = app.clientWidth, h = vh = app.clientHeight;
  renderer.setPixelRatio(pixelRatio); renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // apaisado: 100° de campo horizontal; el vertical sale de la proporción de la pantalla
  baseFov = clamp(2 * Math.atan(Math.tan(50 * Math.PI / 180) / camera.aspect) * 180 / Math.PI, 50, 76);
  camera.fov = baseFov; camera.updateProjectionMatrix();
  if (weather) weather.resize(w, h);
  if (post) post.resize();
}
addEventListener('resize', resize);

const sound = new Sound(), input = new Input();
input.sens = save.sens; input.invert = save.invert;
const S = CR.makeShared();
// misión elegida (país) y cuáles están abiertas: la primera y las que siguen a una ya completada
let mis = clamp(save.mission | 0, 0, NMIS - 1);
// Con TEST_UNLOCK (modo pruebas, ver config.js) todo cuenta como abierto sin tocar el progreso guardado.
const unlocked = (m) => TEST_UNLOCK || m === 0 || save.won.includes(m - 1);
const owns = (id) => TEST_UNLOCK || save.owned.includes(id);
if (!unlocked(mis)) mis = 0;
let track = new Track((Math.random() * 1e9) | 0, mis * MIS_STAGES);
const world = new World(renderer, scene, track);
const glowTex = world.glowTex;
weather = new Weather(camera, scene, glowTex, $('fx'));
function applyQuality() {
  const hi = quality === 0 && !FX_OFF && !fxDrop;
  if (hi && !postFx) postFx = new Post(renderer);
  post = hi ? postFx : null;
  if (!Q.has('pr')) pixelRatio = Math.min(pixelRatio, window.devicePixelRatio || 1, quality ? 1 : 2);
  world.setShadows(hi); world.setQuality(quality);
  weather.link(renderer, post);
  resize();
}
function setQuality(q) {
  quality = save.quality = q; fxDrop = false; persist();
  if (!Q.has('pr')) pixelRatio = Math.min(window.devicePixelRatio || 1, q ? 1 : 2);
  applyQuality();
}
applyQuality();
// Publicidad: campañas del fichero ads/ads.json repartidas entre las vallas, y recuento de impresiones
const ads = new Ads(ADS, (k, img) => world.setAd(k, img));
ads.load().then(() => ads.assign(mis, MISSIONS[mis]));

// ───────── Coche del jugador ─────────
const pc = new THREE.Group(); scene.add(pc);
const built = {};
let P = null, pWheels = [], pPaint = null, pAccent = null, pRoof = null, pShadow = null, pGlow = [], flames = [];
let pBeacons = [];      // balizas del vehículo de servicio: { lens, halo, col, ph, k }
// Fuego del turbo: por cada escape, tres conos de llama (cola, cuerpo y núcleo) con mezcla aditiva y un destello;
// además, resplandor sobre el asfalto, chispas y una bocanada de humo al cortar. Eléctricos y volador: chorro de plasma azul.
const flameTex = flameTexture();
const addMat = (o) => ({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false, ...o });
const FIRE = { gas: [0xff4a10, 0xffa424, 0xd6e6ff, 0xffa64d], plasma: [0x2450ff, 0x30ccff, 0xf2fbff, 0x59c8ff] };
const flameMats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial(addMat({ map: flameTex, side: THREE.DoubleSide })));
const flameMat = new THREE.SpriteMaterial(addMat({ map: glowTex }));
const flameGeo = new THREE.LatheGeometry([[0.045, 0], [0.11, 0.1], [0.15, 0.28], [0.115, 0.6], [0.0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 12).rotateX(Math.PI / 2);
const FIRE_HDR = [2.2, 2.6, 3];
const FLAME_LAYERS = [[1, 2.4], [0.68, 1.6], [0.4, 0.9]];        // [grosor, longitud] de cola, cuerpo y núcleo
const hoverMat = new THREE.SpriteMaterial(addMat({ map: glowTex, opacity: 0.5 }));
const fireGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(addMat({ map: glowTex, opacity: 0 })));
fireGlow.renderOrder = 2; fireGlow.visible = false; scene.add(fireGlow);
const SMK = 14, smoke = [];
for (let i = 0; i < SMK; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x3a3836, transparent: true, depthWrite: false, opacity: 0 }));
  sp.visible = false; scene.add(sp); smoke.push({ sp, life: 0, max: 1, p: [0, 0, 0], v: [0, 0, 0] });
}
let smokeN = 0, wasTurbo = false;
const headlight = new THREE.SpotLight(0xfff1d6, 0, 150, 0.42, 0.7, 1.4);
scene.add(headlight); scene.add(headlight.target);

// Balanceo según el tipo: [por giro, por curva]. Los coches se inclinan hacia fuera; motos y volador, hacia dentro.
const ROLL = { car: [-0.035, -0.02], f1: [-0.012, -0.008], bike: [0.42, 0.2], fly: [0.2, 0.07] };
const cockpit = new Cockpit();
const upOf = (def) => save.up[def.id] || {};
function setPlayerCar(def, color) {
  while (pc.children.length) pc.remove(pc.children[0]);
  const b = built[def.id] || (built[def.id] = CR.buildCar({ kind: def.kind, ...def.shape }, true));
  if (pPaint) { pPaint.dispose(); pAccent.dispose(); if (pRoof) pRoof.dispose(); }
  pPaint = CR.playerPaint(color[0]); pAccent = CR.accentPaint(color[1], def.glow);
  pRoof = color[2] != null ? CR.playerPaint(color[2]) : null;
  // de noche la pintura conserva un mínimo de su color para que el vehículo no quede en silueta negra
  pPaint.emissive.copy(pPaint.color); if (pRoof) pRoof.emissive.copy(pRoof.color);
  pPaint.emissiveIntensity = 0; if (pRoof) pRoof.emissiveIntensity = 0;
  S.rimPlayer.color.setHex(def.rim || 0xffffff); S.rimPlayer.map = CR.rimMap(def.rimStyle || 'five');
  const mats = CR.materialSet(S, pPaint, { player: true, accent: pAccent, roof: pRoof });
  const body = new THREE.Mesh(b.geo, mats); body.castShadow = body.receiveShadow = true; pc.add(body);
  if (b.wheels.length) b.wheelGeo = b.wheelGeo || CR.wheelGeometry(b.wheelR, b.wheelW, b.wheelStyle);
  pWheels = b.wheels.map(([x, y, z], i) => {
    const m = new THREE.Mesh(b.wheelGeo, mats); m.position.set(x, y, z); m.userData.y0 = y; m.rotation.order = 'YXZ'; m.castShadow = m.receiveShadow = true;
    if (i >= b.frontWheels) m.scale.x = b.rearScale;
    pc.add(m); return m;
  });
  if (pShadow) { scene.remove(pShadow); pShadow.geometry.dispose(); }
  pShadow = CR.shadowMesh(S, b.dims); scene.add(pShadow);
  // llamas del turbo en cada escape (los eléctricos sin escape, dos toberas de plasma bajo la zaga)
  const ex = b.exhaust.length ? b.exhaust : [[-0.5, 0.42, b.dims.L / 2 + 0.1], [0.5, 0.42, b.dims.L / 2 + 0.1]];
  const plasma = !!def.ev, cols = plasma ? FIRE.plasma : FIRE.gas;
  // colores por encima de 1: con el resplandor HDR del posprocesado las llamas deslumbran
  flameMats.forEach((m, i) => m.color.setHex(cols[i]).multiplyScalar(FIRE_HDR[i])); flameMat.color.setHex(cols[3]).multiplyScalar(1.8); fireGlow.material.color.setHex(cols[3]).multiplyScalar(1.6);
  flames = ex.map(([x, y, z]) => {
    const g = new THREE.Group(); g.position.set(x, y, z - 0.04); g.visible = false;
    const cones = flameMats.map((m, i) => { const c = new THREE.Mesh(flameGeo, m); c.renderOrder = 3 + i; g.add(c); return c; });
    const halo = new THREE.Sprite(flameMat); halo.position.z = 0.1; g.add(halo);
    pc.add(g); return { g, cones, halo };
  });
  // resplandor de los rotores del volador
  hoverMat.color.setHex(color[1]);
  pGlow = b.glow.map(([x, y, z, k]) => { const sp = new THREE.Sprite(hoverMat); sp.position.set(x, y, z); sp.userData.k = k; pc.add(sp); return sp; });
  // balizas (cars.js: beacons = [[x, y, z, color, fase, tamaño, [ancho, alto, fondo]]…]): una lente y un destello por cada una
  for (const q of pBeacons) { q.lens.geometry.dispose(); q.lens.material.dispose(); q.halo.material.dispose(); }
  pBeacons = (b.beacons || []).map(([x, y, z, col, ph, k, d]) => {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(d[0], d[1], d[2]), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial(addMat({ map: glowTex, color: col })));
    lens.position.set(x, y, z); halo.position.set(x, y + d[1] * 0.3, z); pc.add(lens); pc.add(halo);
    return { lens, halo, col: new THREE.Color(col), ph, k };
  });
  // prestaciones con las mejoras compradas; la resistencia al aire sale de la potencia de serie, así que más
  // potencia es más aceleración (y algo más de punta) sin cambiar el carácter del vehículo
  const T = tuned(def, upOf(def));
  const vm = def.vmax / 3.6, vt = T.turboVmax / 3.6, kd = def.power / (vm * vm * vm), roll = ROLL[b.kind] || ROLL.car;
  P = { def, kind: b.kind, vm, vt, kd, Pt: kd * vt * vt * vt, L: b.dims.L, W: b.dims.W, H: b.dims.H, r: b.wheelR, front: b.frontWheels, hover: b.hover, flame: b.flame, ex, plasma,
    power: T.power, lat: T.lat, brake: T.brake, turboDur: T.turboDur, ram: def.ram || 0,
    rollS: roll[0], rollC: roll[1], steerK: b.kind === 'bike' ? 0.09 : 0.22, pitchK: b.kind === 'bike' ? 2.4 : 1 };
  // vista desde el volante: punto de los ojos y puesto de conducción
  P.pov = cockpit.fit(pc, b, def, mats);
  sound.setVehicle(def);
}
// Diseño elegido: [pintura, acento, techo]. El primero viene de serie; los demás se abren con la mejora COLORES.
const colMax = (def) => Math.min(def.colors.length - 1, upOf(def).col | 0);
const carColor = (def) => def.colors[Math.min(save.colors[def.id] || 0, colMax(def))] || def.colors[0];

// ───────── Tráfico ─────────
const tGeo = TRAFFIC_TYPES.map((t) => CR.buildCar(t.shape, false));
const tMats = TRAFFIC_COLORS.map((c) => CR.materialSet(S, CR.trafficPaint(c)));
const tMatsTruck = [0xe9ebee, 0x1c3f7a, 0x8f1d1d].map((c) => CR.materialSet(S, CR.trafficPaint(c), { truck: true }));
const blinkMat = new THREE.MeshBasicMaterial({ color: 0xffa200, toneMapped: false });
const unitShadow = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blinkGeo = new THREE.BoxGeometry(0.16, 0.1, 0.05);
const traffic = [];
for (let i = 0; i < 34; i++) {
  const g = new THREE.Group(), body = new THREE.Mesh(tGeo[0].geo, tMats[0]), sh = new THREE.Mesh(unitShadow, S.shadow);
  body.castShadow = body.receiveShadow = true; sh.position.y = 0.035; sh.renderOrder = 1;
  const bl = new THREE.Mesh(blinkGeo, blinkMat), br = new THREE.Mesh(blinkGeo, blinkMat);
  g.add(body, sh, bl, br); g.visible = false; scene.add(g);
  traffic.push({ on: false, g, body, sh, bl, br, s: 0, x: 0, lane: 0, tl: 0, v: 0, vc: 0, L: 4, W: 1.8, kick: 0, lat: 0, hitCD: 0, passed: false, blink: 0, lc: 0 });
}
const tailGeo = new THREE.BufferGeometry();
tailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(68 * 3), 3).setUsage(THREE.DynamicDrawUsage));
const tailMat = new THREE.PointsMaterial({ map: glowTex, size: 1.5, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xff2a14, fog: false, toneMapped: false });
const tailPts = new THREE.Points(tailGeo, tailMat); tailPts.frustumCulled = false; scene.add(tailPts);
let rng = mulberry32(1);
const ALL_LANES = (1 << LANES) - 1;

function spawnTraffic(sMin, sMax) {
  const t = traffic.find((c) => !c.on); if (!t) return false;
  t.ghost = false;
  let tot = 0; for (const ty of TRAFFIC_TYPES) tot += ty.w;
  let r = rng() * tot, ti = 0; while (r > TRAFFIC_TYPES[ti].w) { r -= TRAFFIC_TYPES[ti].w; ti++; }
  const ty = TRAFFIC_TYPES[ti];
  const lane = ty.truck || ty.id === 'van' ? 1 + ((rng() * (LANES - 1)) | 0) : (rng() * LANES) | 0;
  const s = lerp(sMin, sMax, rng());
  if (track.fork && !track.fork.side && s > track.fork.b * SEG - 30) return false;      // más allá de una bifurcación sin decidir no hay carretera
  let mask = 1 << lane;
  for (const o of traffic) {
    if (!o.on) continue;
    if ((o.lane === lane || o.tl === lane) && Math.abs(o.s - s) < 42) return false;
    if (Math.abs(o.s - s) < 70) mask |= (1 << o.lane) | (1 << o.tl);
  }
  if (mask === ALL_LANES) return false;      // nunca una barrera de coches de lado a lado
  const [v0, v1] = LANE_SPEED[lane];
  Object.assign(t, { on: true, s, x: laneX(lane), lane, tl: lane, vc: lerp(v0, v1, rng()) / 3.6 * (ty.truck ? 0.92 : 1), L: ty.shape.L, W: ty.shape.W,
    kick: 0, lat: 0, hitCD: 0, passed: false, blink: 0, lc: 4 + rng() * 10, truck: !!ty.truck });
  t.v = t.vc;
  if (track.fork && !track.fork.side && s >= track.fork.a * SEG && laneX(lane) < 0) toLeft(t);
  t.body.geometry = tGeo[ti].geo;
  t.body.material = ty.truck ? tMatsTruck[(rng() * tMatsTruck.length) | 0] : tMats[(rng() * tMats.length) | 0];
  t.sh.scale.set(t.W * 1.75, 1, t.L * 1.42);
  const by = ty.truck ? 0.92 : ty.shape.tail - 0.06;
  t.bl.position.set(-t.W / 2 + 0.16, by, t.L / 2 + 0.02); t.br.position.set(t.W / 2 - 0.16, by, t.L / 2 + 0.02);
  t.tailY = ty.truck ? 0.76 : ty.shape.tail - 0.17;
  t.g.visible = true;
  return true;
}

// ───────── Monedas ─────────
const COIN_CAP = 110, COIN_X = LANES * LANE_W / 2 - 0.9;
const coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.44, 0.44, 0.09, 24).rotateX(Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xffc933, metalness: 0.85, roughness: 0.3, emissive: 0xd98a00, emissiveIntensity: 0.9 }), COIN_CAP);
coinMesh.frustumCulled = false; coinMesh.count = 0; scene.add(coinMesh);
let coins = [];
function spawnCoins() {
  while (G.nextCoin < G.s + 820) {
    const n = 6 + ((rng() * 5) | 0), l0 = (rng() * LANES) | 0, kind = rng();
    let l1 = l0;
    if (kind > 0.55) l1 = clamp(l0 + (rng() < 0.5 ? -1 : 1), 0, LANES - 1);
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1);
      const x = kind > 0.85 ? laneX(l0) + Math.sin(u * Math.PI * 2) * LANE_W * 0.9 : lerp(laneX(l0), laneX(l1), smooth(0.15, 0.85, u));
      const cs = G.nextCoin + k * 9, fk = track.fork;
      if (!fk || cs < fk.a * SEG - 40 || cs > fk.b * SEG) coins.push({ s: cs, x: clamp(x, -COIN_X, COIN_X) });
    }
    G.nextCoin += n * 9 + 170 + rng() * 250;
  }
}

// ───────── Chispas y líneas de velocidad ─────────
const SP = 170, spk = { p: new Float64Array(SP * 3), v: new Float32Array(SP * 3), life: new Float32Array(SP), n: 0 };
const spkGeo = new THREE.BufferGeometry();
spkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SP * 3), 3).setUsage(THREE.DynamicDrawUsage));
const spkPts = new THREE.Points(spkGeo, new THREE.PointsMaterial({ map: glowTex, size: 0.28, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffc070, fog: false, toneMapped: false }));
spkPts.frustumCulled = false; scene.add(spkPts);
const _o = {}, _q = {};
function sparks(s, x, n) {
  track.point(s, x, _q);
  for (let k = 0; k < n; k++) {
    const i = spk.n++ % SP;
    spk.p[i * 3] = _q.x; spk.p[i * 3 + 1] = _q.y + 0.3 + Math.random() * 0.5; spk.p[i * 3 + 2] = _q.z;
    const a = _q.h + (Math.random() - 0.5) * 1.6, sp = G.v * (0.5 + Math.random() * 0.4);
    spk.v[i * 3] = Math.sin(a) * sp + (Math.random() - 0.5) * 6; spk.v[i * 3 + 1] = 1 + Math.random() * 4; spk.v[i * 3 + 2] = -Math.cos(a) * sp + (Math.random() - 0.5) * 6;
    spk.life[i] = 0.25 + Math.random() * 0.35;
  }
}
// Chispas y humo que salen de los escapes (posición en coordenadas de escena)
const _e = new THREE.Vector3(), _f = new THREE.Vector3();
function exhaustPos(k) { const e = P.ex[k % P.ex.length]; return _e.set(e[0], e[1], e[2] + 0.1).applyQuaternion(pc.quaternion).add(pc.position); }
function exhaustSparks(n) {
  _f.set(0, 0, -1).applyQuaternion(pc.quaternion);
  for (let k = 0; k < n; k++) {
    const i = spk.n++ % SP, e = exhaustPos((Math.random() * P.ex.length) | 0), sp = G.v * (0.62 + Math.random() * 0.3);
    spk.p[i * 3] = e.x + world.ox; spk.p[i * 3 + 1] = e.y + world.oy; spk.p[i * 3 + 2] = e.z + world.oz;
    spk.v[i * 3] = _f.x * sp + (Math.random() - 0.5) * 5; spk.v[i * 3 + 1] = 0.5 + Math.random() * 3.5; spk.v[i * 3 + 2] = _f.z * sp + (Math.random() - 0.5) * 5;
    spk.life[i] = 0.18 + Math.random() * 0.4;
  }
}
function exhaustSmoke() {
  _f.set(0, 0, -1).applyQuaternion(pc.quaternion);
  for (let k = 0; k < Math.min(SMK, P.ex.length * 3); k++) {
    const m = smoke[smokeN++ % SMK], e = exhaustPos(k), sp = G.v * (0.8 + Math.random() * 0.12);
    m.p[0] = e.x + world.ox; m.p[1] = e.y + world.oy + 0.1; m.p[2] = e.z + world.oz;
    m.v[0] = _f.x * sp + (Math.random() - 0.5) * 1.5; m.v[1] = 0.6 + Math.random() * 1.2; m.v[2] = _f.z * sp + (Math.random() - 0.5) * 1.5;
    m.max = m.life = 0.55 + Math.random() * 0.4;
  }
}
const NL = 70, lineGeo = new THREE.BufferGeometry(), lineSeed = [];
lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NL * 6), 3).setUsage(THREE.DynamicDrawUsage));
for (let i = 0; i < NL; i++) { lineSeed.push([(Math.random() < 0.5 ? -1 : 1) * (3.2 + Math.random() * 6), -2.2 + Math.random() * 4.2, -Math.random() * 70]); }
const lineMat = new THREE.LineBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
const lines = new THREE.LineSegments(lineGeo, lineMat); lines.frustumCulled = false; camera.add(lines);

// ───────── Estado ─────────
const S0 = 62;                       // punto de salida (m)
const GEARS = [0.25, 0.41, 0.57, 0.73, 0.88, 1.03];
// Empuje de la curva hacia fuera (m/s de deriva lateral). Hasta KCF_V0 crece con v²; por encima, solo con v
// (apoyo aerodinámico), para que los vehículos rápidos sigan pudiendo girar a su velocidad punta: en la curva
// más cerrada piden casi todo el volante a fondo y solo con turbo obligan a levantar.
const KCF = 0.30, KCF_V0 = 58;       // KCF_V0 en m/s (~210 km/h)
const curveF = (c, v) => c * KCF * v * Math.min(v, KCF_V0);
// velocidad a la que una curva de curvatura c consume un desplazamiento lateral `lat`
const curveV = (c, lat) => { const k = lat / (Math.max(c, 1e-5) * KCF); return k <= KCF_V0 * KCF_V0 ? Math.sqrt(k) : k / KCF_V0; };
const G = { state: 'menu' };
// Anochecer progresivo: el reloj del día corre durante la partida (DAYNIGHT) y la noche puede caer en cualquier
// ciudad. 0 = la luz propia de la etapa · 1 = noche cerrada. ?tod=segundos fija la hora de salida; ?dark=0..1, la oscuridad.
function darkAt(t) {
  const D = DAYNIGHT; t = ((t % D.cycle) + D.cycle) % D.cycle;
  if (t < D.day) return 0;
  if ((t -= D.day) < D.dusk) return smooth(0, D.dusk, t);
  if ((t -= D.dusk) < D.night) return 1;
  return 1 - smooth(0, D.dawn, t - D.night);
}
function resetRun() {
  rng = mulberry32((Math.random() * 1e9) | 0);
  track = new Track((Math.random() * 1e9) | 0, mis * MIS_STAGES); world.reset(track);
  Object.assign(G, { mis, base: mis * MIS_STAGES, clock: 0, doneT: 0, autoBrake: false, s: S0, x: laneX(1), v: 0, vx: 0, kick: 0, steer: 0, yaw: 0, roll: 0, pitch: 0, gear: 1, rpm: 0.12, shiftT: 0, spin: 0,
    turbo: 0, turboOn: false, turboFx: 0, chargePause: 0, clean: 0, sinceHit: 9, time: RULES.startTime(mis), stage: 0, dist: 0, coinsRun: 0, topV: 0, hits: 0,
    shake: 0, rumble: 0, scrape: 0, squeal: 0, throttle: 0, braking: false, t: 0, cd: 0, tun: 0, mudT: 0, grip: 1, nextCoin: S0 + 260, camX: laneX(1), camY: null, lookY: null, autoLane: 1, spawnT: 0,
    tod: Q.has('tod') ? +Q.get('tod') : Math.random() < 0.8 ? Math.random() * DAYNIGHT.day : Math.random() * DAYNIGHT.cycle, adQ: [], adI: 0 });
  coins = []; weather.clearLens(); camFix.k = 0;
  for (const t of traffic) { t.on = false; t.g.visible = false; }
  let tries = 0, made = 0;
  while (made < 9 + mis && tries++ < 80) if (spawnTraffic(S0 + 200, S0 + 840)) made++;
}

// ───────── Colocación sobre la carretera ─────────
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4();
function place(obj, s, x, yaw = 0, roll = 0, pitch = 0, other = false) {
  if (other) { track.wpoint(s, x, _o); if (other === 2) { track.mirror(_o); _o.c = -_o.c; } }      // other: sobre el ramal que no tomó el jugador (2 = el izquierdo)
  else track.point(s, x, _o);
  const h = _o.h + yaw;
  Z.set(-Math.sin(h), -(_o.sl + pitch), Math.cos(h)).normalize();
  X.set(Math.cos(h), -(_o.bank + roll), Math.sin(h)).normalize();
  Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z);
  M4.makeBasis(X, Y, Z); obj.quaternion.setFromRotationMatrix(M4);
  obj.position.set(_o.x - world.ox, _o.y - world.oy, _o.z - world.oz);
}

// ───────── Bifurcaciones ─────────
// El ramal se decide justo donde los dos empiezan a separarse (fork.pick): mitad izquierda de la calzada, ramal
// izquierdo; mitad derecha, el derecho. En ese punto los dos ejes aún coinciden, así que el cambio de eje no se
// nota: el coche sigue su ramal como una curva más. Si es el izquierdo, el eje del trazado pasa a ser el de ese
// ramal y se recolocan sobre él el coche y la cámara, en el mismo punto del mundo.
const camFix = { px: 0, pz: 0, tx: 0, tz: 0, k: 0 };
function forkCommit() {
  const fk = track.fork, left = G.x < -track.forkOpen(G.s);
  // El tráfico de delante ya se ha repartido por carriles al llegar a la bifurcación (toLeft). Si el jugador toma el
  // ramal izquierdo, los que iban por él pasan a ser tráfico normal y los del derecho quedan en el otro ramal.
  // ghost: 1 = va por el ramal derecho y el jugador por el izquierdo · 2 = va por el izquierdo y el jugador por el derecho
  if (left) for (const t of traffic) {
    if (!t.on) continue;
    if (t.ghost === 2) { t.ghost = 0; t.x = -t.x; t.lane = t.tl = LANES - 1 - t.lane; t.kick = -t.kick; t.lat = -t.lat; t.lc = 4 + rng() * 10; }
    else if (t.s >= fk.a * SEG) { t.ghost = 1; t.tl = t.lane; t.blink = 0; t.lc = 1e9; }
  }
  if (left) {
    const camD = 6.5, P = track.point(G.s, G.x, {}), C = track.point(G.s - camD, G.camX, {}), T = track.point(G.s + 17, G.x * 0.7, {}), h0 = P.h;
    track.commit(-1);
    let s = G.s, x = 0;
    for (let k = 0; k < 5; k++) { track.sample(s, _o); const dx = P.x - _o.x, dz = P.z - _o.z; s += dx * Math.sin(_o.h) - dz * Math.cos(_o.h); x = dx * Math.cos(_o.h) + dz * Math.sin(_o.h); }
    G.camX += x - G.x; G.s = s; G.x = x; G.yaw += h0 - _o.h;
    // la cámara no salta: arrastra la diferencia y la suelta en medio segundo
    track.point(G.s - camD, G.camX, _o); camFix.px = C.x - _o.x; camFix.pz = C.z - _o.z;
    track.point(G.s + 17, G.x * 0.7, _o); camFix.tx = T.x - _o.x; camFix.tz = T.z - _o.z; camFix.k = 1;
    for (let k = 0; k < 6; k++) spawnTraffic(G.s + 300 + k * 100, G.s + 390 + k * 100);
  } else track.commit(1);
  world.forkChosen();
  const d = stageOf(track.stage(fk.k));
  side(tr('RUMBO A {city}', { city: d.name }) + '\n' + roadOf(d.name).join(' · '), 'good');
}
// Un coche que llega por la mitad izquierda a una bifurcación aún sin decidir toma el ramal izquierdo: se dibuja
// como simétrico del derecho, con su posición lateral reflejada
function toLeft(t) { t.ghost = 2; t.x = -t.x; t.lane = t.tl = LANES - 1 - t.tl; t.blink = 0; t.kick = -t.kick; t.lat = -t.lat; t.lc = 1e9; }
// Posición lateral de un coche del otro ramal medida sobre el eje del jugador (sólo cuenta mientras los ramales se tocan)
const ghostX = (t) => (t.ghost === 2 ? -t.x - 2 * track.forkCl(t.s) : t.x + 2 * track.forkCl(t.s));

// ───────── Sucesos ─────────
function toast(text, cls = 'info') {
  const el = $('toast'); el.textContent = text; el.className = ''; void el.offsetWidth; el.className = 'show ' + cls;
}
// Avisos que no deben tapar la carretera (adelantamientos, rumbo tras la bifurcación): columna de la derecha
function side(text, cls = 'info') {
  const el = $('side'); el.textContent = text; el.className = ''; void el.offsetWidth; el.className = 'show ' + cls;
}
// Rótulo al entrar en una etapa: ciudad, país y tiempo que hace
function announce(stage, pre) {
  const d = stageOf(track.stage(stage));
  toast(`${pre}${d.name} · ${d.country}\n${roadOf(d.name).join(' · ')} · ${d.sky}`, pre ? 'good' : 'info');
}
function onHit(kind, strength, s, x) {
  if (G.state !== 'play') return;
  const rm = P.ram, loss = (kind === 'side' ? RULES.hitSide : RULES.hitRear) * (1 - rm);
  if (rm < 0.95) { if (G.turboOn) sound.blowoff(); G.turboOn = false; }
  G.turbo = Math.max(0, G.turbo - loss); G.chargePause = RULES.hitPause * (1 - rm); G.clean = 0; G.sinceHit = 0; G.hits++;
  G.shake = Math.max(G.shake, (kind === 'side' ? 0.5 : 0.9) * (1 - 0.5 * rm));
  sound.crash(clamp(strength, 0.2, 1));
  if (navigator.vibrate) navigator.vibrate(kind === 'side' ? 50 : [80, 40, 80]);
  sparks(s, x, kind === 'side' ? 14 : 22);
  weather.splash('h', kind === 'side' ? 8 : 16);      // agua sucia, arena o nieve según el firme; nada en seco
  toast(loss >= 0.005 ? tr('TOQUE · −{n} % TURBO', { n: Math.round(loss * 100) }) : tr('EMBESTIDA'), 'bad');
}

function autoSteer(c) {
  let best = G.autoLane, blocked = false;
  const dist = (l) => { let d = 400; for (const t of traffic) if (t.on && !t.ghost && t.s > G.s - 6 && Math.abs(t.x - laneX(l)) < 2.6) d = Math.min(d, t.s - G.s); return d; };
  if (dist(G.autoLane) < 60 + G.v * 1.4) blocked = true;
  if (blocked) { let bd = -1; for (let l = 0; l < LANES; l++) { const d = dist(l) - Math.abs(l - G.autoLane) * 25; if (d > bd) { bd = d; best = l; } } G.autoLane = best; }
  // ante una bifurcación se coloca en el carril de su ramal (?fork=l: el izquierdo)
  const fk = track.fork; if (fk && !fk.side && G.s > (fk.a - 90) * SEG) G.autoLane = AUTO_LEFT ? 0 : LANES - 1;
  const lat = Math.max(1, Math.min(G.v * 0.22, P.lat) * G.grip);
  let cm = Math.abs(c); for (let k = 1; k <= 6; k++) cm = Math.max(cm, Math.abs(track.sample(G.s + k * G.v * 0.3, _q).c));
  G.autoBrake = G.v > curveV(cm, P.lat * G.grip * 0.95) || dist(G.autoLane) < 10 + G.v * 0.45;
  return clamp((laneX(G.autoLane) - G.x) * 0.9 / lat * 3 + curveF(c, G.v) / lat, -1, 1);
}

// ───────── Física ─────────
function step(h) {
  G.t += h;
  if (G.state === 'countdown') {
    const before = Math.ceil(G.cd); G.cd -= h; const after = Math.ceil(G.cd);
    if (after !== before) {
      if (after > 0) { $('big').textContent = after; sound.beep(false); }
      else { $('big').textContent = tr('¡YA!'); sound.beep(true); G.state = 'play'; input.calibrate(2400); setTimeout(() => { $('big').textContent = ''; }, 700); announce(0, ''); }
    }
    G.rpm = 0.2 + 0.25 * Math.abs(Math.sin(G.t * 5)); G.throttle = 0.4;
  }
  const playing = G.state === 'play', done = G.state === 'done', moving = playing || done || G.state === 'timeup';
  if (moving) {
    // un salto más allá de una bifurcación sin decidir (sólo ocurre en pruebas) toma el ramal derecho
    if (track.fork && !track.fork.side && G.s >= (track.fork.a + 40) * SEG) { track.commit(1); world.forkChosen(); }
    const car = P, def = P.def;
    track.sample(G.s, _o); const c = _o.c, sl = _o.sl;
    // agarre según el clima; dentro de un túnel el firme está seco
    const grip = (G.grip = lerp(lerp(world.env.grip, 1, G.tun), 1, def.awd || 0));      // awd: tracción total; el volador no pisa el firme
    let steer = AUTO || done ? autoSteer(c) : input.steer;
    const braking = playing ? (AUTO ? G.autoBrake : input.braking) : true;
    const want = playing && (input.boosting || (AUTO && G.turbo > 0.9));
    if (playing) { G.clock += h; G.tod += h; }
    // turbo
    if (G.turboOn) {
      G.turbo -= h / car.turboDur;
      if (G.turbo <= 0 || !(input.boosting || AUTO) || braking) { G.turbo = Math.max(0, G.turbo); G.turboOn = false; sound.blowoff(); }
    } else if (want && G.turbo >= RULES.turboMin && !braking) {
      G.turboOn = true;
    } else if (playing) {
      if (G.chargePause > 0) G.chargePause -= h;
      else {
        G.clean += h;
        G.turbo = Math.min(1, G.turbo + h * (1 + RULES.streakBoost * Math.min(1, G.clean / RULES.streakTime)) / RULES.chargeTime * smooth(8, 30, G.v));
      }
    }
    G.sinceHit += h;
    // longitudinal
    let a = 0; G.throttle = 0;
    if (playing && !braking) {
      if (G.shiftT > 0) G.shiftT -= h;
      else { a = Math.min((G.turboOn ? 12.5 : 9.6) * grip, (G.turboOn ? car.Pt : car.power) / Math.max(G.v, 4)); G.throttle = 1; }
    }
    if (braking) a -= playing ? car.brake * grip : done ? 7 : 3.4;
    const edge = LANES * LANE_W / 2 - car.W / 2 + 0.2;
    const out = car.kind !== 'fly' && Math.abs(G.x) > edge;
    G.rumble = out && G.v > 6 ? 1 : 0;
    a -= car.kd * G.v * G.v + (G.v > 0.3 ? 0.22 : 0) + 9.81 * sl * 0.7 * (G.v > 0.3 || playing ? 1 : 0) + (out ? 0.9 : 0);
    G.v = Math.max(0, G.v + a * h);
    G.braking = braking && G.v > 0.2;
    // cambio de marchas
    if (def.ev) { G.gear = 0; G.rpm = clamp(G.v / car.vt, 0, 1); }
    else {
      let hi = GEARS[G.gear - 1] * car.vm;
      if (G.gear < 6 && G.v > hi * 0.985) { G.gear++; G.shiftT = 0.13; hi = GEARS[G.gear - 1] * car.vm; }
      else if (G.gear > 1 && G.v < GEARS[G.gear - 2] * car.vm * 0.86) { G.gear--; hi = GEARS[G.gear - 1] * car.vm; }
      G.rpm = clamp(0.12 + 0.88 * G.v / hi, 0, 1) + (G.v > hi ? Math.sin(G.t * 90) * 0.012 : 0);
    }
    // lateral
    const latMax = Math.min(G.v * 0.22, car.lat) * grip, cf = curveF(c, G.v);
    G.steer = steer;
    G.vx = damp(G.vx, steer * latMax, 9 * grip * grip, h);
    G.kick = damp(G.kick, 0, 5, h);
    G.x += (G.vx - cf + G.kick) * h;
    const lim = ROAD_HALF + RAIL_OFF - car.W / 2 - 0.1;
    G.scrape = 0;
    if (Math.abs(G.x) > lim) {
      const sg = Math.sign(G.x); G.x = sg * lim;
      if (G.v > 4) { G.scrape = 1; G.v = Math.max(0, G.v - (8 + G.v * 0.13) * h); G.shake = Math.max(G.shake, 0.3); if (Math.random() < h * 40) sparks(G.s - 1, G.x + sg * car.W / 2, 2); }
      if (G.vx * sg > 0) G.vx *= 0.5;
    }
    const slip = clamp((Math.abs(cf) / Math.max(latMax, 1) - 0.72) / 0.3, 0, 1);
    G.squeal = G.v > 20 && car.kind !== 'fly' ? Math.max(slip, Math.abs(steer) > 0.92 ? 0.45 : 0, G.braking && G.v > 30 ? 0.25 : 0) : 0;
    G.v = Math.max(0, G.v - slip * 3.4 * h);
    G.s += G.v * h; G.spin += G.v / car.r * h;
    // guiñada: el morro apunta hacia donde va el coche (positivo = derecha) y, al límite en curva, la zaga se abre un poco
    G.yaw = damp(G.yaw, clamp(Math.atan2(G.vx + G.kick * 0.6, Math.max(G.v, 14)) * 1.7 + Math.sign(c) * slip * 0.06, -0.21, 0.21), 9, h);
    G.roll = damp(G.roll, clamp(steer * car.rollS * smooth(5, 40, G.v) + clamp(c * G.v * G.v / 9.81, -1.5, 1.5) * car.rollC, -0.6, 0.6), 8, h);
    G.pitch = damp(G.pitch, (G.braking ? -0.024 : G.throttle * 0.009 * (a > 0 ? 1 : 0.3) + G.turboFx * 0.01) * car.pitchK, 7, h);
    G.topV = Math.max(G.topV, G.v); G.dist = G.s - S0;
    if (track.fork && !track.fork.side && G.s >= track.fork.pick * SEG) forkCommit();

    // colisiones y adelantamientos
    for (const t of traffic) {
      if (!t.on) continue;
      // un coche del otro ramal sólo estorba mientras los dos ramales comparten asfalto
      const gs = t.ghost === 2 ? -1 : 1, gx = t.ghost ? ghostX(t) : t.x;
      if (t.ghost && Math.abs(gx - G.x) > 8) continue;
      const ds = t.s - G.s, dx = gx - G.x, hl = (t.L + car.L) / 2, hw = (t.W + car.W) / 2 - 0.07;
      if (Math.abs(ds) < hl && Math.abs(dx) < hw) {
        const pS = hl - Math.abs(ds), pX = hw - Math.abs(dx);
        if (pX / hw < pS / hl) {
          // ram: los vehículos pesados apenas se desvían ni pierden velocidad; es el otro el que sale despedido
          const dir = Math.sign(dx) || 1, rm = car.ram;
          G.x -= dir * pX * 0.55 * (1 - rm * 0.8); t.x += gs * dir * pX * (0.45 + rm * 0.5);
          G.kick = -dir * 3.2 * (1 - rm * 0.8); t.kick = gs * dir * (2.2 + rm * 3); G.vx *= 0.3 + 0.7 * rm;
          if (t.hitCD <= 0) { G.v *= 1 - 0.1 * (1 - rm); onHit('side', 0.4 + G.v / 200, G.s + ds * 0.5, G.x + dir * car.W / 2); }
        } else if (ds > 0) {
          const dv = G.v - t.v, rm = car.ram;
          if (dv > 0) {
            G.v = Math.max(0, lerp(t.v - 1.2, G.v - dv * 0.12, rm)); t.v = Math.max(t.v + dv * 0.4, G.v + 4 * rm);
            // el embestido se aparta al carril de al lado
            if (rm > 0.2 && !t.ghost) { const sd = dx >= 0 ? 1 : -1, nl = t.lane + sd >= 0 && t.lane + sd < LANES ? t.lane + sd : t.lane - sd; t.tl = nl; t.blink = 0; t.kick = (nl > t.lane ? 1 : -1) * 4 * rm; }
          }
          G.s = t.s - hl - 0.02;
          if (t.hitCD <= 0) onHit('rear', dv / 35, G.s + car.L / 2, G.x + dx * 0.5);
        } else {
          t.v = Math.min(t.v, Math.max(0, G.v - 1)); G.v += 1.2; t.s = G.s - hl - 0.02;
          if (t.hitCD <= 0) onHit('rear', 0.35, G.s - car.L / 2, G.x + dx * 0.5);
        }
        t.hitCD = 0.9;
      }
      if (!t.passed && ds < -hl) {
        t.passed = true;
        if (playing && Math.abs(dx) < hw + 0.95 && G.v - t.v > 14 && G.sinceHit > 1.5) {
          G.turbo = Math.min(1, G.turbo + RULES.nearMiss); side(tr('ADELANTAMIENTO APURADO\n+TURBO'), 'good');
        }
        // al pasar pegado a un camión con el firme mojado, su rocío salpica la pantalla
        if (t.truck && Math.abs(dx) < 4.6 && world.env.wet * (1 - G.tun) > 0.4) weather.splash('w', 18, Math.sign(dx));
      } else if (t.passed && ds > hl + 3) t.passed = false;
    }
    // monedas
    for (let i = coins.length - 1; i >= 0; i--) {
      const cn = coins[i];
      if (cn.s < G.s - 30) { coins.splice(i, 1); continue; }
      if (Math.abs(cn.s - G.s) < 2.6 && Math.abs(cn.x - G.x) < 1.45) { coins.splice(i, 1); G.coinsRun++; sound.coin(); }
    }
    spawnCoins();
    // tiempo y controles de paso
    if (playing) {
      G.time -= h;
      if (G.time <= 0) { G.time = 0; G.state = 'timeup'; if (G.turboOn) sound.blowoff(); G.turboOn = false; toast(tr('¡TIEMPO AGOTADO!'), 'bad'); }
    }
    const st = Math.floor(G.s / STAGE_LEN);
    if (st > G.stage && !done) {
      sound.chime();
      if (st >= MIS_STAGES) {       // meta: misión cumplida
        G.state = 'done'; if (G.turboOn) sound.blowoff(); G.turboOn = false; toast(tr('¡META!'), 'good');
      } else {
        G.stage = st; const b = RULES.bonusTime(G.mis); G.time += b;
        if (G.state === 'timeup') G.state = 'play';
        announce(st, tr('CONTROL · +{n} s\n', { n: b }));
      }
    }
    if (done && (G.doneT += h) > 2.4) finish(true);
    if (G.state === 'timeup' && G.v < 0.4) finish(false);
  }
  G.tun = damp(G.tun, track.ft[Math.floor((G.s - 4) / SEG)] === 1 ? 1 : 0, 7, h);
  // por el arcén, con mal tiempo, la rueda levanta barro contra la pantalla
  if (G.rumble && moving && G.v > 12) {
    G.mudT -= h;
    const e = world.env, bad = Math.max(e.wet, e.dust, e.snow) * (1 - G.tun);
    if (G.mudT <= 0 && bad > 0.3) { G.mudT = 0.3; weather.splash('m', 3, Math.sign(G.x)); }
  }
  G.turboFx = damp(G.turboFx, G.turboOn ? 1 : 0, 6, h);
  G.shake = damp(G.shake, 0, 4, h);

  // tráfico
  if (G.state !== 'menu') {
    for (const t of traffic) {
      if (!t.on) continue;
      t.hitCD -= h;
      let lead = 1e9, leadV = t.vc;
      for (const o of traffic) if (o !== t && o.on && !o.ghost === !t.ghost && o.s > t.s && Math.abs(o.x - t.x) < 2.3 && o.s - t.s < lead) { lead = o.s - t.s - (o.L + t.L) / 2; leadV = o.v; }
      if (!t.ghost && G.s > t.s && Math.abs(G.x - t.x) < 2.1 && G.s - t.s - (P.L + t.L) / 2 < lead) { lead = G.s - t.s - (P.L + t.L) / 2; leadV = G.v; }
      let vT = t.vc;
      const gap = Math.max(7, t.v * 1.3);
      if (lead < gap) vT = Math.min(vT, leadV * clamp(lead / gap, 0, 1) + (lead < 4 ? -2 : 0));
      t.v = Math.max(0, t.v + clamp(vT - t.v, -7.5 * h, 2.2 * h));
      const fk = track.fork, sA = fk && !fk.side ? fk.a * SEG : 1e12, s0 = t.s;
      t.s += t.v * h;
      if (s0 < sA && t.s >= sA && !t.ghost && laneX(t.tl) < 0) toLeft(t);
      // cambio de carril
      t.lc -= h;
      if (t.lc <= 0 && t.tl === t.lane && !t.truck) {
        t.lc = (5 + rng() * 12) * (1 - 0.45 * G.base / 21);
        const nl = t.lane + (rng() < 0.5 ? -1 : 1);
        if (nl >= 0 && nl < LANES) {
          let free = !(G.s > t.s - 12 && G.s < t.s + 45 && Math.abs(G.x - laneX(nl)) < 3) && !(G.s < t.s && t.s - G.s < 70 + G.v * 0.8);
          let mask = 1 << nl;
          for (const o of traffic) if (o !== t && o.on) {
            if ((o.lane === nl || o.tl === nl) && Math.abs(o.s - t.s) < 32) free = false;
            if (Math.abs(o.s - t.s) < 60) mask |= (1 << o.lane) | (1 << o.tl);
          }
          if (mask === ALL_LANES) free = false;
          if (free) { t.tl = nl; t.blink = nl > t.lane ? 1 : -1; t.blinkT = 1.1; }
        }
      }
      const tx = laneX(t.tl), x0 = t.x;
      if (t.blink && (t.blinkT -= h) > 0) { /* intermitente antes de moverse */ }
      else if (Math.abs(tx - t.x) > 0.02) t.x += clamp(tx - t.x, -1.5 * h, 1.5 * h);
      else if (t.blink) { t.lane = t.tl; t.blink = 0; }
      t.x += t.kick * h; t.kick = damp(t.kick, 0, 4, h);
      const tl = ROAD_HALF + RAIL_OFF - t.W / 2 - 0.1; t.x = clamp(t.x, -tl, tl);
      t.lat = damp(t.lat, (t.x - x0) / h, 8, h);
      if (t.s < G.s - 130 || t.s > G.s + 1000 || (fk && (t.ghost || !fk.side) && t.s > fk.b * SEG - 16)) { t.on = false; t.g.visible = false; }
    }
    G.spawnT -= h;
    if (G.spawnT <= 0 && moving) {
      G.spawnT = 0.28;
      let n = 0; for (const t of traffic) if (t.on && !t.ghost) n++;
      if (n < clamp(Math.round(12 + (G.base + G.stage) * 0.8), 12, 31)) spawnTraffic(G.s + 790, G.s + 880);
    }
  }
}

function finish(won) {
  G.state = 'over';
  const M = MISSIONS[G.mis], first = won && !save.won.includes(G.mis), next = G.mis + 1 < NMIS;
  // estrellas: segundos que sobran en el reloj al cruzar la meta y toques; cada estrella nueva da monedas una sola vez
  const spare = Math.floor(G.time), stars = won ? starsFor(G.mis, spare, G.hits) : 0, had = save.stars[G.mis] || 0;
  let starCoins = 0; for (let k = had + 1; k <= stars; k++) starCoins += STARS.coins(G.mis, k);
  if (stars > had) save.stars[G.mis] = stars;
  save.bank += stars;      // las estrellas de cada circuito completado se guardan para comprar vehículos y mejoras
  ads.flush({ mission: G.mis, won, seconds: Math.round(G.clock) });
  const bonus = Math.floor(G.dist / 100 * RULES.coinPer100m) + (won ? RULES.reward(G.mis, first) : 0) + starCoins;
  const prev = save.times[G.mis], record = won && (!prev || G.clock < prev);
  save.coins += G.coinsRun + bonus;
  if (first) save.won.push(G.mis);
  if (record) save.times[G.mis] = Math.round(G.clock * 10) / 10;
  persist();
  $('oTitle').textContent = won ? tr('CIRCUITO COMPLETADO') : tr('TIEMPO AGOTADO');
  $('rMis').textContent = M.country;
  $('rStageL').textContent = won ? tr('Tiempo de sobra') : tr('Ciudades');
  $('rStage').textContent = won ? `${spare} s` : tr('{a} · {b} de {c}', { a: stageOf(track.stage(G.stage)).name, b: G.stage + 1, c: MIS_STAGES });
  $('rTime').textContent = fmtTime(G.clock);
  $('rStars').innerHTML = starsHtml(stars); $('rStars').hidden = !won;
  $('rTop').textContent = Math.round(G.topV * 3.6) + ' km/h';
  $('rHits').textContent = G.hits; $('rCoins').textContent = fmt(G.coinsRun); $('rBonus').textContent = '+' + fmt(bonus);
  $('rBank').textContent = won ? tr('+{n} ★ · tienes {b}', { n: stars, b: fmt(save.bank) }) : '—';
  $('rBest').textContent = won
    ? (stars > had && stars > 1 ? tr('¡{n} ESTRELLAS! +{c} monedas · ', { n: stars, c: fmt(starCoins) }) : '') + (record ? tr('¡NUEVO MEJOR TIEMPO!') : tr('Mejor tiempo: {t}', { t: fmtTime(prev) }))
      + (first && next ? '\n' + tr('Nuevo circuito: {c}', { c: MISSIONS[G.mis + 1].country }) : '') + (Math.max(stars, had) < 3 ? '\n' + starGoal(G.mis, Math.max(stars, had) + 1) : '')
    : tr('Te han faltado {n} km para la meta', { n: dec(((MIS_STAGES * STAGE_LEN - G.s) / 1000).toFixed(1)) });
  $('bNextM').hidden = !(won && next);
  $('bAgain').className = 'btn' + (won && next ? ' alt' : '');
  show('over'); $('hud').hidden = true;
  releaseWake();
}

// ───────── Cámara ─────────
// view: 0 = exterior, detrás del coche · 1 = desde el volante
const camT = new THREE.Vector3(), rig = new THREE.Object3D();
let view = Q.has('view') ? +Q.get('view') & 1 : save.view;
const VIEW_NAME = ['EXTERIOR', 'VOLANTE'];
function setView(v) {
  view = save.view = v & 1; persist(); showOpts();
  if (G.state !== 'menu' && G.state !== 'paused' && G.state !== 'over') toast(tr('VISTA: {v}', { v: tr(VIEW_NAME[view]) }), 'info');
}
function updateCamera(dt) {
  if (G.state === 'menu') {
    if (camera.near !== 0.4) camera.near = 0.4;
    const big = Math.max(0, P.H - 1.9), a = G.t * 0.22 + 2.5, r = Math.max(7.4, P.L * 0.95 + 2.6) + big * 1.1;      // los vehículos largos o altos, desde más lejos
    track.point(G.s, G.x, _o);
    const px = _o.x - world.ox, py = _o.y - world.oy, pz = _o.z - world.oz;
    const rx = Math.min(r, ROAD_HALF + RAIL_OFF - 0.6 - Math.abs(G.x));                 // de lado, sin salir de la calzada: el quitamiedos no tapa el vehículo
    camera.position.set(px + Math.sin(a) * rx, py + 1.75 + Math.sin(G.t * 0.13) * 0.25, pz + Math.cos(a) * r);
    camera.up.set(0, 1, 0); camera.lookAt(px, py - 1.15 + big * 0.85, pz);
    // paso 1 (circuitos): el coche centrado y arriba, sobre la rejilla · paso 2: a la izquierda, fuera del panel del garaje
    camera.fov = Math.min(baseFov, 64) + Math.min(18, (r - rx) * Math.abs(Math.sin(a)) * 4);     // vehículo largo visto de lado: más angular para que quepa
    if (mstep === 1) camera.setViewOffset(vw, vh, 0, vh * 0.07, vw, vh); else camera.setViewOffset(vw, vh, vw * 0.2, -vh * 0.04, vw, vh);
    return;
  }
  if (camera.view) camera.clearViewOffset();
  const sp = clamp(G.v / P.vm, 0, 1.3);
  if (view === 1) {
    // desde el volante: los ojos del piloto; la cámara sigue al coche, con el balanceo y la guiñada amortiguados
    const pv = P.pov, piv = P.L * 0.27 * Math.sin(G.yaw);
    place(rig, G.s, G.x - piv, G.yaw * 0.55, G.roll * pv.roll, G.pitch * 0.5);
    camera.quaternion.copy(rig.quaternion);
    camera.position.set(pv.eye[0], pv.eye[1], pv.eye[2]).applyQuaternion(pc.quaternion).add(pc.position);
    const sh = G.shake * 0.05 + sp * sp * sp * 0.006 + G.rumble * 0.012 + G.turboFx * 0.006;
    camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh;
    camera.rotateX(pv.tilt + (Math.random() - 0.5) * G.shake * 0.012);
    camera.rotateZ((Math.random() - 0.5) * G.shake * 0.015);
    camera.fov = Math.min(baseFov + 4 + 6 * sp * sp + 5 * G.turboFx, 96);
    if (camera.near !== 0.1) camera.near = 0.1;
    camera.updateProjectionMatrix();
    track.point(G.s + 40, G.x, _q); camT.set(_q.x - world.ox, _q.y - world.oy + 1, _q.z - world.oz);
    G.camX = G.x; G.camY = G.lookY = null; camFix.k = 0;
    return;
  }
  if (camera.near !== 0.4) camera.near = 0.4;
  // cámara baja y pegada al coche: el asfalto y el arcén pasan más deprisa por la pantalla
  // (camión, autobús, monster truck y tanque: más lejos y más alta, para que no tapen la carretera)
  const big = Math.max(0, P.H - 1.9), dist = 6.5 + Math.max(0, P.L - 5.2) * 0.62 + big * 1.5 - G.turboFx * 0.7 + sp * 0.5;
  G.camX = damp(G.camX, G.x * 0.84, 7, dt);
  track.point(G.s - dist, G.camX, _o);
  const cy = _o.y + 2.1 + big * 0.95;
  G.camY = G.camY == null ? cy : damp(G.camY, cy, 10, dt);
  camFix.k = damp(camFix.k, 0, 5, dt);
  camera.position.set(_o.x + camFix.px * camFix.k - world.ox, G.camY - world.oy, _o.z + camFix.pz * camFix.k - world.oz);
  track.point(G.s + 17, G.x * 0.7, _q);
  const ly = _q.y + 0.8; G.lookY = G.lookY == null ? ly : damp(G.lookY, ly, 8, dt);
  camT.set(_q.x + camFix.tx * camFix.k - world.ox, G.lookY - world.oy, _q.z + camFix.tz * camFix.k - world.oz);
  const sh = G.shake * 0.22 + sp * sp * sp * 0.03 + G.rumble * 0.03 + G.turboFx * 0.025;
  camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh;
  camera.up.set(0, 1, 0); camera.lookAt(camT);
  camera.rotateZ(-G.steer * 0.022 * smooth(5, 40, G.v) + (Math.random() - 0.5) * G.shake * 0.02);
  camera.fov = Math.min(baseFov + 9 * sp * sp + 7 * G.turboFx, 96); camera.updateProjectionMatrix();
}

// ───────── Dibujo por fotograma ─────────
const dummy = new THREE.Object3D();
function draw(dt) {
  world.update(G.s, G.t);
  world.env.dark = G.state === 'menu' ? 0 : Q.has('dark') ? +Q.get('dark') : darkAt(G.tod);
  world.env.at(G.s);
  const env = world.env, night = Math.max(env.night, G.tun);
  const lensOn = G.state === 'play' || G.state === 'countdown' || G.state === 'timeup' || G.state === 'done' || G.state === 'paused';
  // El coche gira sobre el eje delantero: el morro entra en la curva y la zaga se desplaza hacia fuera.
  const piv = P.L * 0.27 * Math.sin(G.yaw), running = G.state !== 'menu', inside = running && view === 1;
  cockpit.update(inside, G.steer, G.v, clamp(G.rpm, 0, 1), night);
  place(pShadow, G.s, G.x - piv, G.yaw, 0, 0); pShadow.position.y += 0.05;
  place(pc, G.s, G.x - piv, G.yaw, G.roll, G.pitch);
  if (P.hover) pc.position.y += P.hover + Math.sin(G.t * 2.3) * 0.045 + Math.sin(G.t * 5.1) * 0.012;      // el volador flota; su sombra sigue en el suelo
  for (let i = 0; i < pWheels.length; i++) { pWheels[i].rotation.x = -G.spin; pWheels[i].rotation.y = i < P.front ? -G.steer * P.steerK : 0; }
  // tres ruedas basculante: las dos delanteras suben y bajan para seguir en el suelo cuando el vehículo tumba
  if (P.kind === 'bike' && P.front > 1) for (let i = 0; i < P.front; i++) pWheels[i].position.y = pWheels[i].userData.y0 + pWheels[i].position.x * Math.tan(G.roll);
  S.tailPlayer.emissiveIntensity = G.braking ? 2.6 : 0.5 + night * 0.7;
  if (pPaint) { pPaint.emissiveIntensity = night * 0.1; if (pRoof) pRoof.emissiveIntensity = night * 0.1; }
  for (const sp of pGlow) sp.scale.setScalar(sp.userData.k * (0.85 + Math.random() * 0.15 + G.turboFx * 0.35));
  // balizas: las de fase 0 y 1 se alternan a 2 Hz (un cuarto de segundo cada una); las de fase 2 son luces fijas
  const bph = (G.t * 2) % 1 < 0.5 ? 0 : 1;
  for (const q of pBeacons) {
    const fixed = q.ph > 1, on = fixed || q.ph === bph;
    q.lens.material.color.copy(q.col).multiplyScalar(fixed ? 1.2 : on ? 2.6 : 0.14);
    q.halo.visible = on && !inside;
    if (on) q.halo.scale.setScalar(q.k * (fixed ? 0.7 : 1) * (1 + night * 0.6));
  }
  // fuego del turbo (el volador lleva siempre las toberas encendidas al ralentí)
  const fire = Math.max(G.turboFx, P.kind === 'fly' ? 0.2 + 0.12 * clamp(G.v / P.vm, 0, 1) : 0), fireOn = fire > 0.03;
  flameTex.offset.x = Math.random();
  for (const f of flames) {
    f.g.visible = fireOn; if (!fireOn) continue;
    const k = P.flame * (0.35 + 0.65 * fire);
    for (let i = 0; i < 3; i++) {
      const w = k * FLAME_LAYERS[i][0] * (0.85 + Math.random() * 0.3);
      f.cones[i].scale.set(w, w, P.flame * fire * FLAME_LAYERS[i][1] * (0.72 + Math.random() * 0.56));
    }
    f.halo.scale.setScalar(k * (0.95 + Math.random() * 0.5));
  }
  fireGlow.visible = G.turboFx > 0.03;
  if (fireGlow.visible) {
    place(fireGlow, G.s - P.L / 2 - 1.5, G.x - piv * 2, G.yaw, 0, 0); fireGlow.position.y += 0.07;
    fireGlow.scale.set(P.W * 1.5 + 2.2, 1, 5.5 + Math.random() * 1.2);
    fireGlow.material.opacity = G.turboFx * (0.42 + Math.random() * 0.2);
  }
  if (running && dt > 0) {
    if (G.turboOn && !P.plasma && Math.random() < dt * 70) exhaustSparks(1 + ((Math.random() * 2) | 0));
    if (wasTurbo && !G.turboOn && !P.plasma) exhaustSmoke();
  }
  wasTurbo = running && G.turboOn;
  for (const m of smoke) {
    if (m.life <= 0) { m.sp.visible = false; continue; }
    m.life -= dt; const u = 1 - Math.max(0, m.life) / m.max;
    for (let k = 0; k < 3; k++) m.p[k] += m.v[k] * dt;
    m.sp.visible = true; m.sp.position.set(m.p[0] - world.ox, m.p[1] - world.oy, m.p[2] - world.oz);
    m.sp.scale.setScalar(0.5 + u * 2.4); m.sp.material.opacity = 0.5 * (1 - u) * (1 - u);
  }
  // faros
  headlight.intensity = night * 1500;
  if (night > 0.02) {
    track.point(G.s + 1.5, G.x, _o); headlight.position.set(_o.x - world.ox, _o.y - world.oy + 0.75, _o.z - world.oz);
    track.point(G.s + 45, G.x, _o); headlight.target.position.set(_o.x - world.ox, _o.y - world.oy, _o.z - world.oz);
  }
  // tráfico
  const tp = tailGeo.attributes.position.array; let tn = 0;
  const blinkOn = (G.t * 2.6) % 1 < 0.5;
  for (const t of traffic) {
    if (!t.on) continue;
    place(t.g, t.s, t.x, clamp(Math.atan2(t.lat, Math.max(t.v, 12)) * 1.4, -0.12, 0.12), 0, 0, t.ghost);
    t.bl.visible = t.blink < 0 && blinkOn; t.br.visible = t.blink > 0 && blinkOn;
    if (tn < 66) for (const sd of [-1, 1]) {
      dummy.position.set(sd * (t.W / 2 - 0.3), t.tailY, t.L / 2 + 0.06).applyQuaternion(t.g.quaternion).add(t.g.position);
      tp[tn * 3] = dummy.position.x; tp[tn * 3 + 1] = dummy.position.y; tp[tn * 3 + 2] = dummy.position.z; tn++;
    }
  }
  tailGeo.setDrawRange(0, tn); tailGeo.attributes.position.needsUpdate = true;
  tailMat.opacity = clamp(night * 1.1, 0, 0.9); tailPts.visible = night > 0.05;
  // rociones tras las ruedas con el firme mojado, nevado o polvoriento
  const slick = Math.max(env.wet, env.snow * 0.8, env.dust * 0.8) * (1 - G.tun);
  if (slick > 0.25 && dt > 0) {
    const emit = (s, x, v, rate) => {
      if (v < 8 || Math.random() > dt * rate * Math.min(1, v / 40)) return;
      track.point(s, x + (Math.random() - 0.5) * 1.4, _o);
      const k = v * 0.3;
      weather.puff(_o.x, _o.y + 0.25, _o.z, Math.sin(_o.h) * k + (Math.random() - 0.5) * 2, 1.6 + Math.random() * 1.6, -Math.cos(_o.h) * k + (Math.random() - 0.5) * 2);
    };
    if (P.kind !== 'fly') emit(G.s - P.L / 2 - 0.4, G.x, G.v, 34 * slick);
    for (const t of traffic) if (t.on && !t.ghost && t.s > G.s - 15 && t.s < G.s + 190) emit(t.s - t.L / 2 - 0.4, t.x, t.v, 16 * slick);
  }
  // monedas
  let cn = 0;
  for (const c of coins) {
    if (cn >= COIN_CAP || c.s > G.s + 760) continue;
    track.point(c.s, c.x, _o);
    dummy.position.set(_o.x - world.ox, _o.y - world.oy + 0.85 + Math.sin(G.t * 3 + c.s * 0.2) * 0.07, _o.z - world.oz);
    dummy.rotation.set(0, G.t * 3.2 + c.s * 0.11, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    coinMesh.setMatrixAt(cn++, dummy.matrix);
  }
  coinMesh.count = cn; coinMesh.instanceMatrix.needsUpdate = true;
  // chispas
  const sa = spkGeo.attributes.position.array;
  for (let i = 0; i < SP; i++) {
    if (spk.life[i] > 0) {
      spk.life[i] -= dt; spk.v[i * 3 + 1] -= 14 * dt;
      for (let k = 0; k < 3; k++) spk.p[i * 3 + k] += spk.v[i * 3 + k] * dt;
      sa[i * 3] = spk.p[i * 3] - world.ox; sa[i * 3 + 1] = spk.p[i * 3 + 1] - world.oy; sa[i * 3 + 2] = spk.p[i * 3 + 2] - world.oz;
    } else sa[i * 3 + 1] = -9999;
  }
  spkGeo.attributes.position.needsUpdate = true;
  // líneas de velocidad
  const rush = G.state === 'menu' ? 0 : Math.max(G.turboFx, smooth(0.6, 1, G.v / P.vm) * 0.6) * (inside ? 0.6 : 1);
  lineMat.opacity = rush * 0.22; lines.visible = rush > 0.02;
  if (lines.visible) {
    const la = lineGeo.attributes.position.array;
    for (let i = 0; i < NL; i++) {
      const L = lineSeed[i]; L[2] += G.v * dt * 1.2; if (L[2] > -2) L[2] = -70;
      la[i * 6] = L[0]; la[i * 6 + 1] = L[1]; la[i * 6 + 2] = L[2]; la[i * 6 + 3] = L[0]; la[i * 6 + 4] = L[1]; la[i * 6 + 5] = L[2] - 3.5 * rush;
    }
    lineGeo.attributes.position.needsUpdate = true;
  }
  updateCamera(dt);
  track.sample(G.s, _o);
  world.applyEnv(camera, S, G.tun, _o.h);
  weather.update(dt, { rain: env.rain, snow: env.snow, dust: env.dust, v: G.state === 'menu' ? 0 : G.v, speedN: G.v / 80, tun: G.tun, lens: lensOn, ox: world.ox, oy: world.oy, oz: world.oz, fog: env.fog,
    env, s: G.s, x: G.x, camX: G.camX, cars: traffic, brake: G.braking, tail: P.kind === 'fly' ? 0 : 1, lamp: world.lampU ? world.lampU.uLamp.value : undefined });
  if (post) post.setCool(clamp(Math.max(env.snow, env.snowRoad || 0) * 1.8, 0, 1) * (1 - G.tun));
  if (post) post.render(scene, camera, G.state === 'menu' ? 0 : clamp(smooth(0.3, 1, G.v / P.vm) * 0.75 + G.turboFx * 0.5, 0, 1) * (inside ? 0.7 : 1), inside ? camT : pc.position, G.t);
  else renderer.render(scene, camera);
}

// ───────── Publicidad ─────────
// Una impresión = una valla que el jugador ha tenido delante y ha rebasado en carrera. La exposición es el tiempo
// que ha estado a menos de ADS.range metros por delante. Las vallas de cada tramo las apunta world.seg().
function trackAds() {
  const i = Math.floor(G.s / SEG), ahead = i + Math.round(ADS.range / SEG);
  if (G.adI < i) G.adI = i;
  for (; G.adI < ahead; G.adI++) { const sg = world.seg(G.adI + 1); if (sg.ad != null) G.adQ.push([G.adI + 1, sg.ad, G.clock]); }
  while (G.adQ.length && G.adQ[0][0] <= i) { const q = G.adQ.shift(); ads.seen(q[1], Math.min(30, G.clock - q[2])); }
}

// ───────── HUD ─────────
const hudCache = {};
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function updateHud() {
  if (G.state === 'menu' || G.state === 'over') return;
  setText('hSpeed', Math.round(G.v * 3.6));
  setText('hTime', G.time < 10 ? dec(G.time.toFixed(1)) : Math.ceil(G.time));
  $('hTime').classList.toggle('low', G.time < 10);
  const fk = track.fork, fs = fk && !fk.side ? fk.a * SEG - G.s : 1e9, showF = fs < 900;      // aviso de bifurcación
  if (hudCache.fork !== showF) { hudCache.fork = showF; $('fork').hidden = !showF; }
  if (showF) { setText('fkL', '◀ ' + stageOf(fk.left).name); setText('fkR', stageOf(fk.right).name + ' ▶'); setText('fkD', fs > 40 ? tr('BIFURCACIÓN A {n} m', { n: Math.ceil(fs / 50) * 50 }) : tr('ELIGE LADO'));
    const sd = G.x < 0 ? 'l' : 'r'; if (hudCache.fkS !== sd) { hudCache.fkS = sd; $('fork').dataset.side = sd; } }
  const cur = stageOf(track.stage(G.stage)).name;
  setText('hRoad', roadOf(cur)[0]); setText('hStage', `${cur} · ${Math.min(G.stage, MIS_STAGES - 1) + 1}/${MIS_STAGES}`);
  setText('hDist', dec((G.dist / 1000).toFixed(2)) + ' km · ' + (G.hits === 1 ? tr('1 toque') : tr('{n} toques', { n: G.hits })));
  setText('hCoins', fmt(G.coinsRun));
  setText('hGear', P.def.ev ? 'D' : ord(G.gear));
  setText('hTurbo', Math.round(G.turbo * 100) + (LANG === 'en' ? '%' : ' %'));
  $('hProg').style.width = ((G.s % STAGE_LEN) / STAGE_LEN * 100).toFixed(1) + '%';
  $('hRpm').style.width = (clamp(G.rpm, 0, 1) * 100).toFixed(0) + '%';
  const bt = $('bTurbo'); bt.style.setProperty('--p', (G.turbo * 100).toFixed(1));
  bt.classList.toggle('ready', G.turbo >= RULES.turboMin && !G.turboOn); bt.classList.toggle('on', G.turboOn);
  $('tilt').hidden = !input.tiltSeen;
  $('tiltDot').style.transform = `translateX(${(G.steer * 56).toFixed(1)}px)`;
}

// ───────── Bucle ─────────
let last = performance.now(), perfT = 0, perfN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (quality === 2 && now - last < 30) return;      // modo ahorro: 30 imágenes por segundo
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  input.update(dt);
  if (G.state !== 'paused') {
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (let k = 0; k < n; k++) step(h);
  }
  draw(G.state === 'paused' ? 0 : dt);
  updateHud();
  if (G.state === 'play') trackAds();
  const run = G.state === 'play' || G.state === 'timeup' || G.state === 'done' || G.state === 'countdown';
  sound.update({ on: run && G.state !== 'timeup', rpm: clamp(G.rpm, 0, 1), throttle: G.throttle, speed: run ? clamp(G.v / 100, 0, 1) : 0,
    turbo: G.turboFx, squeal: run ? G.squeal : 0, rumble: run ? G.rumble : 0, scrape: run ? G.scrape : 0,
    rain: run ? world.env.rain : 0, tunnel: run ? G.tun : 0, brake: run && G.braking ? 1 : 0, gear: G.gear });
  // calidad adaptativa (sólo en ALTA; BAJA y AHORRO ya van al mínimo)
  if (!Q.has('pr') && quality === 0 && G.state !== 'paused') {
    perfT += dt; perfN++;
    if (perfN >= 120) {
      const avg = perfT / perfN; perfT = 0; perfN = 0;
      // si el móvil no llega a 45 fps: primero baja la resolución; si no basta, quita las sombras reales y,
      // por último, el posprocesado
      if (avg > 1 / 45 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); resize(); }
      else if (avg > 1 / 40 && world.shadows) world.setShadows(false);
      else if (avg > 1 / 34 && post) { fxDrop = true; applyQuality(); }
    }
  }
}

// ───────── Pantallas y garaje ─────────
// El menú va en dos pasos: 1) circuito (rejilla con los ocho) y 2) vehículo (secciones, mejoras y JUGAR).
const SCREENS = ['menu', 'shop', 'opts', 'adsP', 'pause', 'over', 'perm'];
function show(id) { for (const s of SCREENS) $(s).hidden = s !== id; }
let mstep = 1;
let idx = Math.max(0, CARS.findIndex((c) => c.id === save.car));
// secciones del garaje: dentro de cada una, de menos a más prestaciones (y precio)
let cat = catOf(CARS[idx]);
const catList = (c) => CARS.filter((d) => catOf(d) === c).sort((p, q) => p.rank - q.rank);
const eur = (v) => (LANG === 'en' ? '€' + v.toFixed(2) : v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
// etiqueta del tipo de vehículo; los tipos sin etiqueta propia usan la del propio vehículo (def.label) o la de su sección
const KIND = { car: 'COCHE', bike: 'MOTO', f1: 'MONOPLAZA', fly: 'VOLADOR', kick: 'PATINETE', kart: 'KART', truck: 'CAMIÓN', bus: 'AUTOBÚS', monster: 'MONSTER TRUCK', tank: 'TANQUE', tuktuk: 'MOTOCARRO',
  proto: 'PROTOTIPO', rally: 'RALLY', stock: 'STOCK CAR', indy: 'MONOPLAZA', raid: 'RAID', cabrio: 'CABRIO', coupe: 'COUPÉ', hearse: 'FÚNEBRE' };
// variantes dentro de un mismo tipo (shape.style de las motos, tráiler)
const STYLE = { sidecar: 'SIDECAR', moped: 'CICLOMOTOR', scooter: 'ESCÚTER', classic: 'ESCÚTER', roofed: 'ESCÚTER', mx: 'MOTOCROSS', trike: 'TRIKE', tilt3: 'TRES RUEDAS', chopper: 'CHOPPER', cruiser: 'CUSTOM' };
const kindOf = (def) => {
  if (def.label) return (LANG === 'en' && def.labelEn) || tr(def.label);
  const sh = def.shape || {};
  return tr((sh.semi && 'TRÁILER') || STYLE[sh.style] || KIND[def.kind] || (catOf(def) === 'bike' ? 'MOTO' : 'COCHE'));
};
// encoge la letra hasta que el texto cabe en su caja (nombres largos en pantallas estrechas)
function fitText(el, min = 11) {
  el.style.fontSize = '';
  let f = parseFloat(getComputedStyle(el).fontSize);
  while (f > min && el.scrollWidth > el.clientWidth + 1) el.style.fontSize = (f -= 1) + 'px';
}
const tagOf = (def) => (LANG === 'en' && def.en) || tr(def.tag);
// barras del garaje: recorrido entre el vehículo más modesto y el mejor del catálogo con todas las mejoras
const TOP = tuned({ power: 1, lat: 1, brake: 1, turboVmax: 1, turboDur: 1 }, { acc: UPG.max, han: UPG.max, brk: UPG.max, tur: UPG.max });
const span = (k, top = 1) => { let a = 1e9, b = 0; for (const c of CARS) { a = Math.min(a, c[k]); b = Math.max(b, c[k]); } return [a - (b - a) * 0.12, b * top]; };
const SPAN = { vmax: span('vmax'), power: span('power', TOP.power), lat: span('lat', TOP.lat), brake: span('brake', TOP.brake), turboVmax: span('turboVmax', TOP.turboVmax) };
const pct = (v, k) => clamp((v - SPAN[k][0]) / (SPAN[k][1] - SPAN[k][0]), 0.05, 1) * 100 + '%';
// ★★☆: n estrellas encendidas de 3
const starsHtml = (n) => [1, 2, 3].map((k) => `<i${k <= n ? ' class="on"' : ''}>★</i>`).join('');
const starGoal = (m, k) => (k === 2 ? tr('Para ★★: llega con {n} s de sobra', { n: STARS.spare2(m) }) : tr('Para ★★★: llega con {n} s de sobra y como mucho {h} toques', { n: STARS.spare3(m), h: STARS.hits3 }));
const upTotal = (def) => { const u = upOf(def); let n = 0; for (const [k] of UPG.parts) n += u[k] | 0; return n; };
for (const [id, label] of CATS) {
  if (!CARS.some((d) => catOf(d) === id)) continue;                 // sección sin vehículos: sin pestaña
  const b = document.createElement('button'); b.textContent = tr(label); b.dataset.cat = id; b.onclick = () => selectCat(id); $('tabs').appendChild(b);
}
// ── Paso 1: circuitos ──
MISSIONS.forEach((M, m) => {
  const b = document.createElement('button'); b.className = 'mcard'; b.dataset.m = m; b.style.setProperty('--mc', SIGN_COLORS[m][0]);
  b.innerHTML = `<i>${m + 1}</i><b></b><small></small>`; b.onclick = () => pickMission(m);
  $('mCards').appendChild(b);
});
function renderMissions() {
  for (const b of $('mCards').children) {
    const m = +b.dataset.m, M = MISSIONS[m], open = unlocked(m), bt = save.times[m];
    b.className = 'mcard' + (m === mis ? ' sel' : '') + (open ? '' : ' lock');
    b.children[1].textContent = M.country;
    b.children[2].innerHTML = open ? `<span class="stars">${starsHtml(save.stars[m] || 0)}</span>${bt ? fmtTime(bt) : ''}` : tr('BLOQUEADO');
  }
  const M = MISSIONS[mis], open = unlocked(mis);
  $('mName').textContent = M.country;
  $('mCities').textContent = open ? M.cities.map((c, k) => c.name + (k === 1 && M.alt ? tr(' o ') + M.alt.name : '')).join(' › ') : tr('Bloqueado: completa {c}', { c: MISSIONS[mis - 1].country });
  $('mGoal').textContent = tr('★★ sobran {a} s · ★★★ {b} s, máx. {h} toques', { a: STARS.spare2(mis), b: STARS.spare3(mis), h: STARS.hits3 });
  $('bToCar').disabled = !open;
}
function pickMission(m) {
  if (m === mis) { if (unlocked(m)) goStep(2); return; }      // segundo toque en el circuito elegido: adelante
  mis = m; save.mission = mis; persist(); ads.assign(mis, MISSIONS[mis]); toMenu(1);
}
function goStep(n) {
  mstep = n; closeTune();
  $('menu').className = 'screen s' + n; $('gMis').hidden = n !== 1; $('gCar').hidden = n !== 2;
  renderGarage();
}
// ── Paso 2: vehículo ──
function colorDots(box, def) {
  box.innerHTML = '';
  const sel = Math.min(save.colors[def.id] || 0, colMax(def));
  def.colors.forEach((c, i) => {
    const lock = i > colMax(def), b = document.createElement('button'); b.className = 'dot' + (sel === i ? ' sel' : '') + (lock ? ' lock' : '');
    b.style.background = c[2] != null && c[2] !== c[0]
      ? `linear-gradient(135deg, ${hex(c[0])} 50%, ${hex(c[1])} 50% 74%, ${hex(c[2])} 74%)`
      : `linear-gradient(135deg, ${hex(c[0])} 62%, ${hex(c[1])} 62%)`;
    b.setAttribute('aria-label', tr('Diseño {n}', { n: i + 1 }) + (lock ? tr(' (bloqueado)') : ''));
    b.onclick = () => {
      if (lock) { $('gTune').hidden ? openTune() : 0; $('tuneNote').textContent = tr('El diseño {n} se abre con COLORES nivel {l}.', { n: i + 1, l: i }); return; }
      save.colors[def.id] = i; persist(); setPlayerCar(def, carColor(def)); renderGarage();
    };
    box.appendChild(b);
  });
}
function renderGarage() {
  const def = CARS[idx], owned = owns(def.id), L = catList(cat), T = tuned(def, upOf(def));
  $('mCoins').textContent = fmt(save.coins); $('mStarsTot').textContent = fmt(save.bank);      // estrellas por gastar
  renderMissions();
  $('cName').textContent = def.name; fitText($('cName')); $('cTag').textContent = tagOf(def);
  $('cKind').textContent = `${kindOf(def)} · ${L.indexOf(def) + 1}/${L.length}`; $('cKind').className = 'kind k-' + def.kind; fitText($('cKind'), 7);
  for (const b of $('tabs').children) b.className = b.dataset.cat === cat ? 'sel' : '';
  // barras: en ámbar lo de serie; en verde, lo que añaden las mejoras
  $('sV').style.width = pct(def.vmax, 'vmax');
  $('sA').style.width = pct(def.power, 'power'); $('sAu').style.width = pct(T.power, 'power');
  $('sG').style.width = pct(def.lat, 'lat'); $('sGu').style.width = pct(T.lat, 'lat');
  $('sB').style.width = pct(def.brake, 'brake'); $('sBu').style.width = pct(T.brake, 'brake');
  $('sT').style.width = pct(def.turboVmax, 'turboVmax'); $('sTu').style.width = pct(T.turboVmax, 'turboVmax');
  $('sLv').textContent = tr('MEJORAS {a}/{b}', { a: upTotal(def), b: UPG.max * UPG.parts.length });
  const M = MISSIONS[mis], open = unlocked(mis), bt = save.times[mis];
  $('mNum').textContent = `${tr('CIRCUITO')} ${mis + 1}/${NMIS}`; $('mName2').textContent = M.country; $('mStars2').innerHTML = starsHtml(save.stars[mis] || 0);
  $('mBest').textContent = bt ? tr('Mejor tiempo: {t}', { t: fmtTime(bt) }) : tr('Sin marca');
  colorDots($('dots'), def);
  const bp = $('bPlay');
  bp.className = 'btn' + (owned ? '' : ' buy');
  bp.textContent = !owned ? tr('COMPRAR · {n} ★', { n: def.stars }) : open ? tr('JUGAR') : tr('CIRCUITO BLOQUEADO');
  bp.disabled = owned && !open;
  bp.parentNode.className = 'go' + (owned ? '' : ' one');      // sin comprar no hay nada que mejorar
  const be = $('bBuyEur'); be.hidden = owned || !(def.eur > 0);
  be.textContent = tr('COMPRA DIRECTA · {p}', { p: eur(def.eur || 0) });
  if (!$('gTune').hidden) renderTune();
  showOpts();
}
function selectCar(d) {
  const L = catList(cat), def = L[(L.indexOf(CARS[idx]) + d + L.length) % L.length];
  idx = CARS.indexOf(def);
  if (owns(def.id)) { save.car = def.id; persist(); }
  setPlayerCar(def, carColor(def)); renderGarage();
}
function selectCat(c) {
  if (c === cat) return;
  cat = c;
  const L = catList(c), def = L.find((d) => d.id === save.car) || L.find((d) => owns(d.id)) || L[0];
  idx = CARS.indexOf(def);
  if (owns(def.id)) { save.car = def.id; persist(); }
  setPlayerCar(def, carColor(def)); renderGarage();
}
function selectMission(d) {
  mis = (mis + d + NMIS) % NMIS; save.mission = mis; persist();
  ads.assign(mis, MISSIONS[mis]);
  toMenu();
}
// ───────── Mejoras ─────────
// Cinco niveles por apartado, pagados con estrellas. En modo pruebas son gratis y, al llegar al máximo, el botón
// las devuelve a cero para poder comparar.
const pc100 = (v) => Math.round(v * 100);
const UP_INFO = { acc: tr('+{n} % de potencia por nivel', { n: pc100(UPG.gain.acc) }), han: tr('+{n} % de agarre lateral por nivel', { n: pc100(UPG.gain.han) }),
  brk: tr('+{n} % de frenada por nivel', { n: pc100(UPG.gain.brk) }), tur: tr('+{n} % de duración y más punta por nivel', { n: pc100(UPG.gain.turD) }), col: tr('Cada nivel abre un diseño más') };
function renderTune() {
  const def = CARS[idx], owned = owns(def.id), u = upOf(def), box = $('tuneRows');
  $('tuneName').textContent = def.name; $('tuneStars').textContent = fmt(save.bank);
  box.innerHTML = '';
  for (const [k, label] of UPG.parts) {
    const lv = u[k] | 0, top = k === 'col' ? Math.min(UPG.max, def.colors.length - 1) : UPG.max, full = lv >= top, cost = UPG.cost(def, k, lv);
    const row = document.createElement('div'); row.className = 'trow';
    row.innerHTML = `<span>${tr(label)}<small>${UP_INFO[k]}</small></span><div class="pips">${[1, 2, 3, 4, 5].map((n) => `<i${n <= lv ? ' class="on"' : ''}></i>`).join('')}</div>`;
    const b = document.createElement('button'); b.className = 'btn' + (full ? ' alt' : '');
    b.innerHTML = full ? (TEST_UNLOCK ? tr('A CERO') : tr('MÁXIMO')) : TEST_UNLOCK ? tr('GRATIS') : `<span class="star">★</span>${fmt(cost)}`;
    b.disabled = !owned || (full && !TEST_UNLOCK);
    b.onclick = () => upgrade(def, k);
    row.appendChild(b); box.appendChild(row);
  }
  colorDots($('dots2'), def);
  $('tuneNote').textContent = !owned ? tr('Compra el vehículo para poder mejorarlo.') : TEST_UNLOCK ? tr('Modo pruebas: las mejoras no cuestan estrellas.') : tr('Las mejoras se pagan con estrellas y son para este vehículo.');
}
function upgrade(def, k) {
  if (!owns(def.id)) return;
  const u = save.up[def.id] || (save.up[def.id] = {}), lv = u[k] | 0, top = k === 'col' ? Math.min(UPG.max, def.colors.length - 1) : UPG.max;
  if (lv >= top) { if (!TEST_UNLOCK) return; u[k] = 0; }
  else {
    const cost = TEST_UNLOCK ? 0 : UPG.cost(def, k, lv);
    if (save.bank < cost) { openShop(tr('Te faltan {n} ★ para esta mejora.', { n: fmt(cost - save.bank) }), 'Estrellas'); return; }
    save.bank -= cost; u[k] = lv + 1;
    sound.start(); sound.setMuted(!save.sound); sound.buy();
  }
  persist(); setPlayerCar(def, carColor(def)); renderGarage();
}
function openTune() { $('gMain').hidden = true; $('gTune').hidden = false; renderTune(); }
function closeTune() { $('gTune').hidden = true; $('gMain').hidden = false; }
// ───────── Ajustes ─────────
const QUAL_NOTE = [tr('ALTA: sombras reales y efectos de cine. Si el móvil no llega, el juego los va quitando solo.'),
  tr('BAJA: sin sombras ni efectos de cine, menos resolución y menos distancia de dibujo. Más fluidez, menos batería y menos calor.'),
  tr('AHORRO: como BAJA y a 30 imágenes por segundo. El móvil gasta y se calienta lo mínimo.')];
function showOpts() {
  $('bSens').textContent = tr('GIRO: {v}', { v: tr(['SUAVE', 'MEDIO', 'RÁPIDO'][save.sens]) });
  $('bSound').textContent = tr('SONIDO: {v}', { v: tr(save.sound ? 'SÍ' : 'NO') });
  $('bQual').textContent = $('bQualP').textContent = tr('CALIDAD: {v}', { v: tr(QUALITY[quality]) });
  $('bViewM').textContent = $('bViewP').textContent = tr('VISTA: {v}', { v: tr(VIEW_NAME[view]) });
  $('bInvM').textContent = $('bInv').textContent = tr('INVERTIR GIRO: {v}', { v: tr(save.invert ? 'SÍ' : 'NO') });
  $('bLang').textContent = tr('IDIOMA: {v}', { v: LANGS.find(([id]) => id === LANG)[1] });
  $('qualNote').textContent = QUAL_NOTE[quality];
}
// ───────── Panel de publicidad ─────────
function openAds() {
  const st = ads.summary(), box = $('adsRows');
  $('adsIntro').textContent = tr('{n} espacios (vallas de {w} × {h} m, una cada {d} m). ', { n: ADS.slots.length, w: ADS.w, h: ADS.h, d: ADS.every * SEG })
    + (st.campaigns ? tr('Campañas activas en este circuito: {n}.', { n: st.campaigns }) : tr('Sin campañas en {f}: se enseñan los carteles de reserva.', { f: ADS.manifest }))
    + tr(' Recuento guardado en este dispositivo') + (st.since ? tr(' desde el {d}', { d: st.since }) : '') + '.';
  box.innerHTML = '';
  const row = (a, b, c) => { const d = document.createElement('div'); d.className = 'adrow'; d.innerHTML = `<b>${a}</b><span>${b}</span><small class="num">${c}</small>`; box.appendChild(d); };
  const cnt = (r) => tr('{a} impr. · {b} s', { a: fmt(r.n), b: fmt(r.sec) });
  for (const r of st.slots) row(r.id, r.name, cnt(r));
  for (const r of st.camps) row('▸', r.name, cnt(r));
  row('Σ', tr('{n} partidas', { n: fmt(st.runs) }), cnt(st));
  $('opts').hidden = true; $('adsP').hidden = false;
}
// ───────── Dinero real ─────────
// ÚNICO punto de enganche con la pasarela de pago. Hoy PAYMENTS.enabled es false y no se cobra ni se entrega nada.
// Al conectar una pasarela (Google Play Billing en la app, Stripe/Paddle en la web…), PAYMENTS.checkout(item) debe
// iniciar el cobro y resolver a true SOLO con el pago confirmado; item = { type: 'vehicle' | 'coins', id, eur }.
async function pay(item) {
  if (!PAYMENTS.enabled || typeof PAYMENTS.checkout !== 'function') return false;
  try { return (await PAYMENTS.checkout(item)) === true; } catch (e) { return false; }
}
function grantCar(def) {
  if (!save.owned.includes(def.id)) save.owned.push(def.id);
  save.car = def.id; persist();
  sound.start(); sound.setMuted(!save.sound); sound.buy(); renderGarage();
}
const PAY_OFF = tr('Los pagos con dinero real todavía no están disponibles: de momento los vehículos y las mejoras se consiguen con estrellas.');
// Tienda: canje de monedas por estrellas (PRICE.coinsPerStar) y packs de monedas con dinero real (desactivados)
function openShop(note, title = 'Monedas', packs = true) {
  $('shopTitle').textContent = tr(title); $('shopIntro').hidden = !packs;
  const sw = $('bSwap'); sw.hidden = !packs && title !== 'Estrellas';
  sw.textContent = tr('CAMBIAR {c} MONEDAS POR 1 ★', { c: fmt(PRICE.coinsPerStar) }); sw.disabled = save.coins < PRICE.coinsPerStar;
  const box = $('packs'); box.innerHTML = '';
  for (const p of packs ? PAYMENTS.packs : []) {
    const d = document.createElement('div'); d.className = 'pack';
    d.innerHTML = `<div><span class="coin"></span><b>${fmt(p.coins)}</b> ${tr('monedas')}</div>`;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = eur(p.eur); b.disabled = !PAYMENTS.enabled;
    b.onclick = async () => {
      b.disabled = true;
      if (await pay({ type: 'coins', id: p.id, eur: p.eur })) { save.coins += p.coins; persist(); sound.buy(); renderGarage(); openShop(''); }
      b.disabled = false;
    };
    d.appendChild(b); box.appendChild(d);
  }
  $('payNote').textContent = (note ? note + ' ' : '') + (sw.hidden || !sw.disabled ? '' : tr('Te faltan {n} monedas para cambiar por una estrella.', { n: fmt(PRICE.coinsPerStar - save.coins) }) + ' ') + (PAYMENTS.enabled ? '' : PAY_OFF);
  $('shop').dataset.note = note || ''; $('shop').dataset.title = title; $('shop').dataset.packs = packs ? 1 : '';
  $('shop').hidden = false;
}
function swapCoins() {
  if (save.coins < PRICE.coinsPerStar) return;
  save.coins -= PRICE.coinsPerStar; save.bank += 1; persist();
  sound.start(); sound.setMuted(!save.sound); sound.buy(); renderGarage();
  const d = $('shop').dataset; openShop('', d.title, !!d.packs);
}
// Compra directa de un vehículo con dinero real: nunca se entrega sin cobro confirmado.
async function buyDirect() {
  const def = CARS[idx];
  if (owns(def.id) || !(def.eur > 0)) return;
  if (!PAYMENTS.enabled) { openShop(tr('Compra directa del {name} por {p}.', { name: def.name, p: eur(def.eur) }), 'Compra directa', false); return; }
  const b = $('bBuyEur'); b.disabled = true;
  const ok = await pay({ type: 'vehicle', id: def.id, eur: def.eur });
  b.disabled = false;
  if (ok) grantCar(def); else openShop(tr('No se ha completado el pago: no se ha cobrado ni entregado nada.'), 'Compra directa', false);
}
function toMenu(n) {
  resetRun(); G.state = 'menu';
  for (const c of traffic) { c.on = false; c.g.visible = false; }
  const def = CARS[idx]; setPlayerCar(def, carColor(def));
  cat = catOf(def);
  $('hud').hidden = true; show('menu'); goStep(n === 1 || n === 2 ? n : mstep);
}

// ───────── Arranque de partida ─────────
let wake = null;
async function keepAwake() { try { if (navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); } catch (e) { /* sin permiso */ } }
function releaseWake() { try { if (wake) wake.release(); } catch (e) { /* nada */ } wake = null; }
function goFullscreen() {
  if (!TOUCH) return;
  const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!rq || document.fullscreenElement) return;
  try {
    const p = rq.call(el, { navigationUI: 'hide' });
    if (p && p.then) p.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {});
  } catch (e) { /* no disponible */ }
}
function beginRun() {
  resetRun();
  document.documentElement.style.setProperty('--sign', SIGN_COLORS[mis][0]);      // color de las señales del país
  const def = CARS.find((c) => c.id === save.car) || CARS[0]; idx = CARS.indexOf(def);
  setPlayerCar(def, carColor(def)); ads.assign(mis, MISSIONS[mis]);
  G.state = 'countdown'; G.cd = 3.999; $('big').textContent = '3'; sound.beep(false);
  for (const k in hudCache) delete hudCache[k];
  show(null); $('hud').hidden = false;
  input.calibrate(300); keepAwake();
  if (TOUCH) setTimeout(() => { if (!input.tiltSeen && (G.state === 'countdown' || G.state === 'play')) toast(tr('No se detecta el sensor de movimiento'), 'bad'); }, 2500);
}
async function startFlow(force) {
  sound.start(); sound.setMuted(!save.sound);
  const r = await input.enableTilt();
  goFullscreen();
  // Algunos navegadores responden «denegado» y aun así entregan datos: se espera un instante antes de avisar.
  if (r === 'denied' && !force) await new Promise((ok) => setTimeout(ok, 450));
  if (r === 'denied' && !force && !input.tiltSeen) {
    $('permText').textContent = tr('El coche se dirige inclinando el móvil. Para eso el navegador tiene que dar acceso al sensor de movimiento. Si lo has denegado, vuelve a permitirlo en los ajustes del navegador para esta página.');
    show('perm'); return;
  }
  beginRun();
}
function pause() {
  if (G.state !== 'play' && G.state !== 'countdown' && G.state !== 'timeup' && G.state !== 'done') return;
  G.prev = G.state; G.state = 'paused'; sound.suspend(); show('pause');
}
function resume() {
  if (G.state !== 'paused') return;
  G.state = G.prev; last = performance.now(); sound.resume(); show(null); keepAwake(); goFullscreen();
}

$('testTag').hidden = !TEST_UNLOCK;
$('bPrev').onclick = () => selectCar(-1);
$('bNext').onclick = () => selectCar(1);
$('bToCar').onclick = () => { if (unlocked(mis)) goStep(2); };
$('bToMis').onclick = () => goStep(1);
$('bNextM').onclick = () => { if (unlocked(mis + 1)) { mis++; save.mission = mis; persist(); } startFlow(true); };
$('bPlay').onclick = () => {
  const def = CARS[idx];
  if (owns(def.id)) { if (!unlocked(mis)) return; save.car = def.id; persist(); startFlow(false); return; }
  if (save.bank >= def.stars) { save.bank -= def.stars; grantCar(def); }
  else openShop(tr('Te faltan {n} ★ para el {name}. Las estrellas se ganan completando circuitos: de 1 a 3 por carrera, también al repetirlos.', { n: def.stars - save.bank, name: def.name }), 'Estrellas', false);
};
$('bBuyEur').onclick = buyDirect;
$('bShop').onclick = () => openShop('');
$('bShopClose').onclick = () => { $('shop').hidden = true; };
$('bSwap').onclick = swapCoins;
$('bLang').onclick = () => { setLang(LANG === 'en' ? 'es' : 'en'); location.reload(); };
$('bSens').onclick = () => { save.sens = (save.sens + 1) % 3; input.sens = save.sens; persist(); showOpts(); };
$('bSound').onclick = () => { save.sound = !save.sound; sound.setMuted(!save.sound); persist(); showOpts(); };
$('bTune').onclick = openTune;
$('bTuneClose').onclick = closeTune;
$('bOpts').onclick = $('bOpts1').onclick = () => { showOpts(); $('opts').hidden = false; };
$('bOptsClose').onclick = () => { $('opts').hidden = true; };
$('bQual').onclick = $('bQualP').onclick = () => { setQuality((quality + 1) % QUALITY.length); showOpts(); };
$('bViewM').onclick = $('bViewP').onclick = $('bView').onclick = () => setView(view ^ 1);
$('bAds').onclick = openAds;
$('bAdsClose').onclick = () => { $('adsP').hidden = true; $('opts').hidden = false; };
$('bPause').onclick = pause;
$('bResume').onclick = resume;
$('bCalib').onclick = () => { input.calibrate(300); resume(); toast(tr('Inclinación recalibrada'), 'info'); };
// por si el sensor del móvil da la inclinación al revés con la pantalla apaisada
$('bInv').onclick = $('bInvM').onclick = () => { save.invert = !save.invert; input.invert = save.invert; persist(); showOpts(); };
$('bQuit').onclick = () => { sound.resume(); releaseWake(); toMenu(2); };
$('bAgain').onclick = () => startFlow(true);
$('bGarage').onclick = () => toMenu(2);
$('bPermRetry').onclick = () => startFlow(false);
$('bPermSkip').onclick = () => startFlow(true);
input.bindButton($('bBrake'), 'brake');
input.bindButton($('bTurbo'), 'turbo');
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') (G.state === 'paused' ? resume : pause)();
  else if (e.code === 'KeyC' || e.code === 'KeyV') setView(view ^ 1);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (wake === null && G.state !== 'menu') keepAwake(); });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
// el juego es apaisado: con el móvil de pie se pausa y se pide girarlo
const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
const onUpright = () => { $('rotate').hidden = !upright.matches; if (upright.matches) pause(); };
upright.addEventListener('change', onUpright); onUpright();

translateDom(document.body);
if (!TOUCH) $('mHow').textContent = tr('Flechas: girar · ↓ freno · espacio turbo · C vista');
// Botón «atrás» de la app Android: pausa en vez de salir a mitad de partida.
window.__vrBack = () => {
  if (!$('shop').hidden) { $('shop').hidden = true; return true; }
  if (!$('adsP').hidden) { $('adsP').hidden = true; $('opts').hidden = false; return true; }
  if (!$('opts').hidden) { $('opts').hidden = true; return true; }
  if (!$('gTune').hidden) { closeTune(); return true; }
  if (G.state === 'menu' && mstep === 2) { goStep(1); return true; }
  if (G.state === 'play' || G.state === 'countdown' || G.state === 'timeup' || G.state === 'done') { pause(); return true; }
  if (G.state === 'paused') { resume(); return true; }
  if (G.state === 'over') { toMenu(2); return true; }
  return false;
};
const IN_APP = location.hostname === 'appassets.androidplatform.net';
if (!IN_APP && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
resize();
toMenu(1);
if (Q.has('debug')) window.__vr = { get track() { return track; }, forkCommit, ads, MISSING, get traffic() { return traffic; }, goStep, cockpit, setView, setQuality, upgrade, selectCat, darkAt, get post() { return post; }, get view() { return view; }, get quality() { return quality; }, G, save, input, world, weather, CARS, MISSIONS, setPlayerCar, selectMission, setMission(m) { mis = m; save.mission = m; toMenu(); }, swapCoins, pickMission, traffic, pc, S, scene, camera, renderer, spawnTraffic, TRAFFIC_TYPES, tGeo, tMats, tMatsTruck, beginRun, finish, persist, renderGarage, selectCar, toMenu,
  ff(sec) { for (let i = 0; i < sec * 120; i++) { if (i % 12 === 0) { world.env.at(G.s); if (G.state === 'play') trackAds(); } step(1 / 120); } },
  warp(s) { const f = track.fork; if (f && !f.side && s / SEG >= f.a + 20) { track.commit(1); world.forkChosen(); } G.s = s; G.stage = Math.min(Math.floor(s / STAGE_LEN), MIS_STAGES - 1); G.nextCoin = s + 100; for (const t of traffic) { t.on = false; t.g.visible = false; } for (let k = 0; k < 40; k++) spawnTraffic(s + 120, s + 800); },
  get track() { return track; }, get P() { return P; } };
if (AUTO) beginRun();
requestAnimationFrame(frame);
