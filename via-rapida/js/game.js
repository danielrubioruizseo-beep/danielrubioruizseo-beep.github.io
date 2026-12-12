// Vía Rápida — bucle principal, física del coche, tráfico, turbo, monedas, garaje e interfaz.
import * as THREE from '../vendor/three.min.js';
import { SEG, LANES, LANE_W, ROAD_HALF, RAIL_OFF, STAGE_LEN, MIS_STAGES, MISSIONS, NMIS, RULES, CARS, TRAFFIC_TYPES, TRAFFIC_COLORS, LANE_SPEED, PAYMENTS, laneX, stageOf } from './config.js';
import { clamp, lerp, damp, smooth, mulberry32 } from './util.js';
import { Track } from './track.js';
import { World, START_SEG } from './world.js';
import * as CR from './cars.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { Weather } from './weather.js';
import { save, persist } from './store.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const AUTO = Q.has('auto');
const TOUCH = matchMedia('(pointer: coarse)').matches;
const fmt = (n) => Math.round(n).toLocaleString('es-ES');
const fmtTime = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;

// ───────── Render ─────────
const app = $('app'), canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 0.5, 0.4, 1500);
scene.add(camera);
let pixelRatio = Q.has('pr') ? +Q.get('pr') : Math.min(window.devicePixelRatio || 1, 2);
let baseFov = 70, weather = null;
function resize() {
  const w = app.clientWidth, h = app.clientHeight;
  renderer.setPixelRatio(pixelRatio); renderer.setSize(w, h, false);
  camera.aspect = w / h;
  baseFov = clamp(2 * Math.atan(Math.tan(24 * Math.PI / 180) / camera.aspect) * 180 / Math.PI, 56, 88);
  camera.fov = baseFov; camera.updateProjectionMatrix();
  if (weather) weather.resize(w, h);
}
addEventListener('resize', resize);

const sound = new Sound(), input = new Input();
input.sens = save.sens; input.invert = save.invert;
const S = CR.makeShared();
// misión elegida (país) y cuáles están abiertas: la primera y las que siguen a una ya completada
let mis = clamp(save.mission | 0, 0, NMIS - 1);
const unlocked = (m) => m === 0 || save.won.includes(m - 1);
if (!unlocked(mis)) mis = 0;
let track = new Track((Math.random() * 1e9) | 0, mis * MIS_STAGES);
const world = new World(renderer, scene, track);
const glowTex = world.glowTex;
weather = new Weather(camera, scene, glowTex, $('fx'));

// ───────── Coche del jugador ─────────
const pc = new THREE.Group(); scene.add(pc);
const built = {};
let P = null, pWheels = [], pPaint = null, pAccent = null, flames = [], pShadow = null;
const flameMat = new THREE.SpriteMaterial({ map: glowTex, color: 0x7fd8ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false });
const headlight = new THREE.SpotLight(0xfff1d6, 0, 150, 0.42, 0.7, 1.4);
scene.add(headlight); scene.add(headlight.target);

function setPlayerCar(def, color) {
  while (pc.children.length) pc.remove(pc.children[0]);
  const b = built[def.id] || (built[def.id] = CR.buildCar(def.shape, true));
  if (pPaint) { pPaint.dispose(); pAccent.dispose(); }
  pPaint = CR.playerPaint(color[0]); pAccent = CR.accentPaint(color[1], def.glow);
  S.rimPlayer.color.setHex(def.rim || 0xffffff);
  const mats = CR.materialSet(S, pPaint, { player: true, accent: pAccent });
  pc.add(new THREE.Mesh(b.geo, mats));
  b.wheelGeo = b.wheelGeo || CR.wheelGeometry(b.wheelR, b.wheelW);
  pWheels = b.wheels.map(([x, y, z], i) => { const m = new THREE.Mesh(b.wheelGeo, mats); m.position.set(x, y, z); m.rotation.order = 'YXZ'; if (i > 1) m.scale.x = b.rearScale; pc.add(m); return m; });
  if (pShadow) { scene.remove(pShadow); pShadow.geometry.dispose(); }
  pShadow = CR.shadowMesh(S, b.dims); scene.add(pShadow);
  const ex = b.exhaust.length ? b.exhaust : [[-0.5, 0.42, b.dims.L / 2 + 0.1], [0.5, 0.42, b.dims.L / 2 + 0.1]];
  flames = ex.map(([x, y, z]) => { const s = new THREE.Sprite(flameMat); s.position.set(x, y, z + 0.15); s.visible = false; pc.add(s); return s; });
  const vm = def.vmax / 3.6, vt = def.turboVmax / 3.6, kd = def.power / (vm * vm * vm);
  P = { def, vm, vt, kd, Pt: kd * vt * vt * vt, L: b.dims.L, W: b.dims.W, r: b.wheelR };
  sound.setEngine(!!def.ev);
}
const carColor = (def) => def.colors[save.colors[def.id] || 0] || def.colors[0];   // [pintura, acento]

// ───────── Tráfico ─────────
const tGeo = TRAFFIC_TYPES.map((t) => CR.buildCar(t.shape, false));
const tMats = TRAFFIC_COLORS.map((c) => CR.materialSet(S, CR.trafficPaint(c)));
const tMatsTruck = [0xe9ebee, 0x1c3f7a, 0x8f1d1d].map((c) => CR.materialSet(S, CR.trafficPaint(c), { truck: true }));
const blinkMat = new THREE.MeshBasicMaterial({ color: 0xffa200, toneMapped: false });
const unitShadow = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blinkGeo = new THREE.BoxGeometry(0.16, 0.1, 0.05);
const traffic = [];
for (let i = 0; i < 34; i++) {
  const g = new THREE.Group(), body = new THREE.Mesh(tGeo[0].geo, tMats[0]), sh = new THREE.Mesh(unitShadow, S.shadow);
  sh.position.y = 0.035; sh.renderOrder = 1;
  const bl = new THREE.Mesh(blinkGeo, blinkMat), br = new THREE.Mesh(blinkGeo, blinkMat);
  g.add(body, sh, bl, br); g.visible = false; scene.add(g);
  traffic.push({ on: false, g, body, sh, bl, br, s: 0, x: 0, lane: 0, tl: 0, v: 0, vc: 0, L: 4, W: 1.8, kick: 0, hitCD: 0, passed: false, blink: 0, lc: 0 });
}
const tailGeo = new THREE.BufferGeometry();
tailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(68 * 3), 3).setUsage(THREE.DynamicDrawUsage));
const tailMat = new THREE.PointsMaterial({ map: glowTex, size: 1.5, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xff2a14, fog: false, toneMapped: false });
const tailPts = new THREE.Points(tailGeo, tailMat); tailPts.frustumCulled = false; scene.add(tailPts);
let rng = mulberry32(1);
const ALL_LANES = (1 << LANES) - 1;

function spawnTraffic(sMin, sMax) {
  const t = traffic.find((c) => !c.on); if (!t) return false;
  let tot = 0; for (const ty of TRAFFIC_TYPES) tot += ty.w;
  let r = rng() * tot, ti = 0; while (r > TRAFFIC_TYPES[ti].w) { r -= TRAFFIC_TYPES[ti].w; ti++; }
  const ty = TRAFFIC_TYPES[ti];
  const lane = ty.truck || ty.id === 'van' ? 1 + ((rng() * (LANES - 1)) | 0) : (rng() * LANES) | 0;
  const s = lerp(sMin, sMax, rng());
  let mask = 1 << lane;
  for (const o of traffic) {
    if (!o.on) continue;
    if ((o.lane === lane || o.tl === lane) && Math.abs(o.s - s) < 42) return false;
    if (Math.abs(o.s - s) < 70) mask |= (1 << o.lane) | (1 << o.tl);
  }
  if (mask === ALL_LANES) return false;      // nunca una barrera de coches de lado a lado
  const [v0, v1] = LANE_SPEED[lane];
  Object.assign(t, { on: true, s, x: laneX(lane), lane, tl: lane, vc: lerp(v0, v1, rng()) / 3.6 * (ty.truck ? 0.92 : 1), L: ty.shape.L, W: ty.shape.W,
    kick: 0, hitCD: 0, passed: false, blink: 0, lc: 4 + rng() * 10, truck: !!ty.truck });
  t.v = t.vc;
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
      coins.push({ s: G.nextCoin + k * 9, x: clamp(x, -COIN_X, COIN_X) });
    }
    G.nextCoin += n * 9 + 170 + rng() * 250;
  }
}

// ───────── Chispas y líneas de velocidad ─────────
const SP = 90, spk = { p: new Float64Array(SP * 3), v: new Float32Array(SP * 3), life: new Float32Array(SP), n: 0 };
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
const NL = 70, lineGeo = new THREE.BufferGeometry(), lineSeed = [];
lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NL * 6), 3).setUsage(THREE.DynamicDrawUsage));
for (let i = 0; i < NL; i++) { lineSeed.push([(Math.random() < 0.5 ? -1 : 1) * (3.2 + Math.random() * 6), -2.2 + Math.random() * 4.2, -Math.random() * 70]); }
const lineMat = new THREE.LineBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
const lines = new THREE.LineSegments(lineGeo, lineMat); lines.frustumCulled = false; camera.add(lines);

// ───────── Estado ─────────
const S0 = 62;                       // punto de salida (m)
const GEARS = [0.25, 0.41, 0.57, 0.73, 0.88, 1.03];
const KCF = 0.36;                    // cuánto empuja la curva hacia fuera
const G = { state: 'menu' };
function resetRun() {
  rng = mulberry32((Math.random() * 1e9) | 0);
  track = new Track((Math.random() * 1e9) | 0, mis * MIS_STAGES); world.reset(track);
  Object.assign(G, { mis, base: mis * MIS_STAGES, clock: 0, doneT: 0, autoBrake: false, s: S0, x: laneX(1), v: 0, vx: 0, kick: 0, steer: 0, yaw: 0, roll: 0, pitch: 0, gear: 1, rpm: 0.12, shiftT: 0, spin: 0,
    turbo: 0, turboOn: false, turboFx: 0, chargePause: 0, clean: 0, sinceHit: 9, time: RULES.startTime(mis), stage: 0, dist: 0, coinsRun: 0, topV: 0, hits: 0,
    shake: 0, rumble: 0, scrape: 0, squeal: 0, throttle: 0, braking: false, t: 0, cd: 0, tun: 0, mudT: 0, grip: 1, nextCoin: S0 + 260, camX: laneX(1), camY: null, lookY: null, autoLane: 1, spawnT: 0 });
  coins = []; weather.clearLens();
  for (const t of traffic) { t.on = false; t.g.visible = false; }
  let tries = 0, made = 0;
  while (made < 9 + mis && tries++ < 80) if (spawnTraffic(S0 + 200, S0 + 840)) made++;
}

// ───────── Colocación sobre la carretera ─────────
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4();
function place(obj, s, x, yaw = 0, roll = 0, pitch = 0) {
  track.point(s, x, _o);
  const h = _o.h + yaw;
  Z.set(-Math.sin(h), -(_o.sl + pitch), Math.cos(h)).normalize();
  X.set(Math.cos(h), -(_o.bank + roll), Math.sin(h)).normalize();
  Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z);
  M4.makeBasis(X, Y, Z); obj.quaternion.setFromRotationMatrix(M4);
  obj.position.set(_o.x - world.ox, _o.y - world.oy, _o.z - world.oz);
}

// ───────── Sucesos ─────────
function toast(text, cls = 'info') {
  const el = $('toast'); el.textContent = text; el.className = ''; void el.offsetWidth; el.className = 'show ' + cls;
}
// Rótulo al entrar en una etapa: ciudad, país y tiempo que hace
function announce(stage, pre) {
  const d = stageOf(G.base + stage);
  toast(`${pre}${d.name} · ${d.country}\n${d.sky}`, pre ? 'good' : 'info');
}
function onHit(kind, strength, s, x) {
  if (G.state !== 'play') return;
  const loss = kind === 'side' ? RULES.hitSide : RULES.hitRear;
  if (G.turboOn) sound.blowoff();
  G.turbo = Math.max(0, G.turbo - loss); G.turboOn = false; G.chargePause = RULES.hitPause; G.clean = 0; G.sinceHit = 0; G.hits++;
  G.shake = Math.max(G.shake, kind === 'side' ? 0.5 : 0.9);
  sound.crash(clamp(strength, 0.2, 1));
  if (navigator.vibrate) navigator.vibrate(kind === 'side' ? 50 : [80, 40, 80]);
  sparks(s, x, kind === 'side' ? 14 : 22);
  if (world.env.wet * (1 - G.tun) > 0.4) weather.splash('w', kind === 'side' ? 8 : 16);
  toast(`TOQUE · −${Math.round(loss * 100)} % TURBO`, 'bad');
}

function autoSteer(c) {
  let best = G.autoLane, blocked = false;
  const dist = (l) => { let d = 400; for (const t of traffic) if (t.on && t.s > G.s - 6 && Math.abs(t.x - laneX(l)) < 2.6) d = Math.min(d, t.s - G.s); return d; };
  if (dist(G.autoLane) < 60 + G.v * 1.4) blocked = true;
  if (blocked) { let bd = -1; for (let l = 0; l < LANES; l++) { const d = dist(l) - Math.abs(l - G.autoLane) * 25; if (d > bd) { bd = d; best = l; } } G.autoLane = best; }
  const lat = Math.max(1, Math.min(G.v * 0.22, P.def.lat) * G.grip);
  let cm = Math.abs(c); for (let k = 1; k <= 6; k++) cm = Math.max(cm, Math.abs(track.sample(G.s + k * G.v * 0.3, _q).c));
  G.autoBrake = G.v > Math.sqrt(P.def.lat * G.grip * 0.95 / (Math.max(cm, 1e-5) * KCF)) || dist(G.autoLane) < 10 + G.v * 0.45;
  return clamp((laneX(G.autoLane) - G.x) * 0.9 / lat * 3 + c * G.v * G.v * KCF / lat, -1, 1);
}

// ───────── Física ─────────
function step(h) {
  G.t += h;
  if (G.state === 'countdown') {
    const before = Math.ceil(G.cd); G.cd -= h; const after = Math.ceil(G.cd);
    if (after !== before) {
      if (after > 0) { $('big').textContent = after; sound.beep(false); }
      else { $('big').textContent = '¡YA!'; sound.beep(true); G.state = 'play'; input.calibrate(2400); setTimeout(() => { $('big').textContent = ''; }, 700); announce(0, ''); }
    }
    G.rpm = 0.2 + 0.25 * Math.abs(Math.sin(G.t * 5)); G.throttle = 0.4;
  }
  const playing = G.state === 'play', done = G.state === 'done', moving = playing || done || G.state === 'timeup';
  if (moving) {
    const car = P, def = P.def;
    track.sample(G.s, _o); const c = _o.c, sl = _o.sl;
    // agarre según el clima; dentro de un túnel el firme está seco
    const grip = (G.grip = lerp(world.env.grip, 1, G.tun));
    let steer = AUTO || done ? autoSteer(c) : input.steer;
    const braking = playing ? (AUTO ? G.autoBrake : input.braking) : true;
    const want = playing && (input.boosting || (AUTO && G.turbo > 0.9));
    if (playing) G.clock += h;
    // turbo
    if (G.turboOn) {
      G.turbo -= h / def.turboDur;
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
      else { a = Math.min((G.turboOn ? 12.5 : 9.6) * grip, (G.turboOn ? car.Pt : def.power) / Math.max(G.v, 4)); G.throttle = 1; }
    }
    if (braking) a -= playing ? def.brake * grip : done ? 7 : 3.4;
    const out = Math.abs(G.x) > LANES * LANE_W / 2 - car.W / 2 + 0.2;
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
    const latMax = Math.min(G.v * 0.22, def.lat) * grip, cf = c * G.v * G.v * KCF;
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
    G.squeal = G.v > 20 ? Math.max(slip, Math.abs(steer) > 0.92 ? 0.45 : 0, G.braking && G.v > 30 ? 0.25 : 0) : 0;
    G.v = Math.max(0, G.v - slip * 3.4 * h);
    G.s += G.v * h; G.spin += G.v / car.r * h;
    G.yaw = damp(G.yaw, clamp(Math.atan2(G.vx + G.kick * 0.6, Math.max(G.v, 14)) * 1.15, -0.13, 0.13), 10, h);
    G.roll = damp(G.roll, -steer * 0.035 * smooth(5, 40, G.v) - clamp(c * G.v * G.v / 9.81, -1.5, 1.5) * 0.02, 8, h);
    G.pitch = damp(G.pitch, G.braking ? -0.024 : G.throttle * 0.009 * (a > 0 ? 1 : 0.3) + G.turboFx * 0.01, 7, h);
    G.topV = Math.max(G.topV, G.v); G.dist = G.s - S0;

    // colisiones y adelantamientos
    for (const t of traffic) {
      if (!t.on) continue;
      const ds = t.s - G.s, dx = t.x - G.x, hl = (t.L + car.L) / 2, hw = (t.W + car.W) / 2 - 0.07;
      if (Math.abs(ds) < hl && Math.abs(dx) < hw) {
        const pS = hl - Math.abs(ds), pX = hw - Math.abs(dx);
        if (pX / hw < pS / hl) {
          const dir = Math.sign(dx) || 1;
          G.x -= dir * pX * 0.55; t.x += dir * pX * 0.45;
          G.kick = -dir * 3.2; t.kick = dir * 2.2; G.vx *= 0.3;
          if (t.hitCD <= 0) { G.v *= 0.9; onHit('side', 0.4 + G.v / 200, G.s + ds * 0.5, G.x + dir * car.W / 2); }
        } else if (ds > 0) {
          const dv = G.v - t.v;
          if (dv > 0) { G.v = Math.max(0, t.v - 1.2); t.v += dv * 0.4; }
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
          G.turbo = Math.min(1, G.turbo + RULES.nearMiss); toast('ADELANTAMIENTO APURADO · +TURBO', 'good');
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
      if (G.time <= 0) { G.time = 0; G.state = 'timeup'; if (G.turboOn) sound.blowoff(); G.turboOn = false; toast('¡TIEMPO AGOTADO!', 'bad'); }
    }
    const st = Math.floor(G.s / STAGE_LEN);
    if (st > G.stage && !done) {
      sound.chime();
      if (st >= MIS_STAGES) {       // meta: misión cumplida
        G.state = 'done'; if (G.turboOn) sound.blowoff(); G.turboOn = false; toast('¡META!', 'good');
      } else {
        G.stage = st; const b = RULES.bonusTime(G.mis); G.time += b;
        if (G.state === 'timeup') G.state = 'play';
        announce(st, `CONTROL · +${b} s\n`);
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
    if (G.mudT <= 0 && bad > 0.3) { G.mudT = 0.3; weather.splash(e.snow > 0.3 ? 'w' : 'm', 3, Math.sign(G.x)); }
  }
  G.turboFx = damp(G.turboFx, G.turboOn ? 1 : 0, 6, h);
  G.shake = damp(G.shake, 0, 4, h);

  // tráfico
  if (G.state !== 'menu') {
    for (const t of traffic) {
      if (!t.on) continue;
      t.hitCD -= h;
      let lead = 1e9, leadV = t.vc;
      for (const o of traffic) if (o !== t && o.on && o.s > t.s && Math.abs(o.x - t.x) < 2.3 && o.s - t.s < lead) { lead = o.s - t.s - (o.L + t.L) / 2; leadV = o.v; }
      if (G.s > t.s && Math.abs(G.x - t.x) < 2.1 && G.s - t.s - (P.L + t.L) / 2 < lead) { lead = G.s - t.s - (P.L + t.L) / 2; leadV = G.v; }
      let vT = t.vc;
      const gap = Math.max(7, t.v * 1.3);
      if (lead < gap) vT = Math.min(vT, leadV * clamp(lead / gap, 0, 1) + (lead < 4 ? -2 : 0));
      t.v = Math.max(0, t.v + clamp(vT - t.v, -7.5 * h, 2.2 * h));
      t.s += t.v * h;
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
      const tx = laneX(t.tl);
      if (t.blink && (t.blinkT -= h) > 0) { /* intermitente antes de moverse */ }
      else if (Math.abs(tx - t.x) > 0.02) t.x += clamp(tx - t.x, -1.5 * h, 1.5 * h);
      else if (t.blink) { t.lane = t.tl; t.blink = 0; }
      t.x += t.kick * h; t.kick = damp(t.kick, 0, 4, h);
      const tl = ROAD_HALF + RAIL_OFF - t.W / 2 - 0.1; t.x = clamp(t.x, -tl, tl);
      if (t.s < G.s - 130 || t.s > G.s + 1000) { t.on = false; t.g.visible = false; }
    }
    G.spawnT -= h;
    if (G.spawnT <= 0 && moving) {
      G.spawnT = 0.28;
      let n = 0; for (const t of traffic) if (t.on) n++;
      if (n < clamp(Math.round(12 + (G.base + G.stage) * 0.8), 12, 31)) spawnTraffic(G.s + 790, G.s + 880);
    }
  }
}

function finish(won) {
  G.state = 'over';
  const M = MISSIONS[G.mis], first = won && !save.won.includes(G.mis), next = G.mis + 1 < NMIS;
  const bonus = Math.floor(G.dist / 100) * RULES.coinPer100m + (won ? RULES.reward(G.mis, first) : 0);
  const prev = save.times[G.mis], record = won && (!prev || G.clock < prev);
  save.coins += G.coinsRun + bonus;
  if (first) save.won.push(G.mis);
  if (record) save.times[G.mis] = Math.round(G.clock * 10) / 10;
  persist();
  $('oTitle').textContent = won ? 'MISIÓN COMPLETADA' : 'TIEMPO AGOTADO';
  $('rMis').textContent = M.country;
  $('rStage').textContent = won ? `${MIS_STAGES} de ${MIS_STAGES}` : `${stageOf(G.base + G.stage).name} · ${G.stage + 1} de ${MIS_STAGES}`;
  $('rTime').textContent = fmtTime(G.clock);
  $('rTop').textContent = Math.round(G.topV * 3.6) + ' km/h';
  $('rHits').textContent = G.hits; $('rCoins').textContent = fmt(G.coinsRun); $('rBonus').textContent = '+' + fmt(bonus);
  $('rBest').textContent = won
    ? (record ? '¡NUEVO MEJOR TIEMPO!' : `Mejor tiempo: ${fmtTime(prev)}`) + (first && next ? `\nNueva misión: ${MISSIONS[G.mis + 1].country}` : '')
    : `Te han faltado ${((MIS_STAGES * STAGE_LEN - G.s) / 1000).toFixed(1).replace('.', ',')} km para la meta`;
  $('bNextM').hidden = !(won && next);
  $('bAgain').className = 'btn' + (won && next ? ' alt' : '');
  show('over'); $('hud').hidden = true;
  releaseWake();
}

// ───────── Cámara ─────────
const camT = new THREE.Vector3();
function updateCamera(dt) {
  if (G.state === 'menu') {
    const a = G.t * 0.22 + 2.5, r = 7.4;
    track.point(G.s, G.x, _o);
    const px = _o.x - world.ox, py = _o.y - world.oy, pz = _o.z - world.oz;
    camera.position.set(px + Math.sin(a) * r, py + 1.75 + Math.sin(G.t * 0.13) * 0.25, pz + Math.cos(a) * r);
    camera.up.set(0, 1, 0); camera.lookAt(px, py - 1.15, pz);
    camera.fov = Math.min(baseFov, 64); camera.updateProjectionMatrix();
    return;
  }
  // cámara baja y pegada al coche: el asfalto y el arcén pasan más deprisa por la pantalla
  const sp = clamp(G.v / P.vm, 0, 1.3), dist = 6.5 - G.turboFx * 0.7 + sp * 0.5;
  G.camX = damp(G.camX, G.x * 0.84, 7, dt);
  track.point(G.s - dist, G.camX, _o);
  const cy = _o.y + 2.1;
  G.camY = G.camY == null ? cy : damp(G.camY, cy, 10, dt);
  camera.position.set(_o.x - world.ox, G.camY - world.oy, _o.z - world.oz);
  track.point(G.s + 17, G.x * 0.7, _q);
  const ly = _q.y + 0.8; G.lookY = G.lookY == null ? ly : damp(G.lookY, ly, 8, dt);
  camT.set(_q.x - world.ox, G.lookY - world.oy, _q.z - world.oz);
  const sh = G.shake * 0.22 + sp * sp * sp * 0.03 + G.rumble * 0.03 + G.turboFx * 0.025;
  camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh;
  camera.up.set(0, 1, 0); camera.lookAt(camT);
  camera.rotateZ(-G.steer * 0.022 * smooth(5, 40, G.v) + (Math.random() - 0.5) * G.shake * 0.02);
  camera.fov = Math.min(baseFov + 10 * sp * sp + 7 * G.turboFx, 104); camera.updateProjectionMatrix();
}

// ───────── Dibujo por fotograma ─────────
const dummy = new THREE.Object3D();
function draw(dt) {
  world.update(G.s, G.t);
  world.env.at(G.s);
  const env = world.env, night = Math.max(env.night, G.tun);
  const lensOn = G.state === 'play' || G.state === 'countdown' || G.state === 'timeup' || G.state === 'done' || G.state === 'paused';
  place(pShadow, G.s, G.x, -G.yaw, 0, 0); pShadow.position.y += 0.05;
  place(pc, G.s, G.x, -G.yaw, G.roll, G.pitch);
  for (let i = 0; i < pWheels.length; i++) { pWheels[i].rotation.x = -G.spin; pWheels[i].rotation.y = i < 2 ? -G.steer * 0.22 : 0; }
  S.tailPlayer.emissiveIntensity = G.braking ? 2.6 : 0.5 + night * 0.7;
  for (const f of flames) {
    f.visible = G.turboFx > 0.05;
    if (f.visible) { const k = G.turboFx * (0.5 + Math.random() * 0.5); f.scale.set(k * 0.9, k * 0.9, 1); }
  }
  flameMat.color.setHex(P.def.ev ? 0x66e0ff : 0xffa64d);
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
    place(t.g, t.s, t.x, -clamp(t.kick * 0.03, -0.1, 0.1), 0, 0);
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
    emit(G.s - P.L / 2 - 0.4, G.x, G.v, 34 * slick);
    for (const t of traffic) if (t.on && t.s > G.s - 15 && t.s < G.s + 190) emit(t.s - t.L / 2 - 0.4, t.x, t.v, 16 * slick);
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
  const rush = G.state === 'menu' ? 0 : Math.max(G.turboFx, smooth(0.6, 1, G.v / P.vm) * 0.6);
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
  weather.update(dt, { rain: env.rain, snow: env.snow, dust: env.dust, v: G.state === 'menu' ? 0 : G.v, speedN: G.v / 80, tun: G.tun, lens: lensOn, ox: world.ox, oy: world.oy, oz: world.oz, fog: env.fog });
  renderer.render(scene, camera);
}

// ───────── HUD ─────────
const hudCache = {};
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function updateHud() {
  if (G.state === 'menu' || G.state === 'over') return;
  setText('hSpeed', Math.round(G.v * 3.6));
  setText('hTime', G.time < 10 ? G.time.toFixed(1).replace('.', ',') : Math.ceil(G.time));
  $('hTime').classList.toggle('low', G.time < 10);
  setText('hStage', `${stageOf(G.base + G.stage).name} · ${Math.min(G.stage, MIS_STAGES - 1) + 1}/${MIS_STAGES}`);
  setText('hDist', (G.dist / 1000).toFixed(2).replace('.', ',') + ' km');
  setText('hCoins', fmt(G.coinsRun));
  setText('hGear', P.def.ev ? 'D' : G.gear + 'ª');
  setText('hTurbo', Math.round(G.turbo * 100) + ' %');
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
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  input.update(dt);
  if (G.state !== 'paused') {
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (let k = 0; k < n; k++) step(h);
  }
  draw(G.state === 'paused' ? 0 : dt);
  updateHud();
  const run = G.state === 'play' || G.state === 'timeup' || G.state === 'done' || G.state === 'countdown';
  sound.update({ on: run && G.state !== 'timeup', rpm: clamp(G.rpm, 0, 1), throttle: G.throttle, speed: run ? clamp(G.v / 100, 0, 1) : 0,
    turbo: G.turboFx, squeal: run ? G.squeal : 0, rumble: run ? G.rumble : 0, scrape: run ? G.scrape : 0,
    rain: run ? world.env.rain : 0, tunnel: run ? G.tun : 0 });
  // resolución adaptativa
  if (!Q.has('pr')) {
    perfT += dt; perfN++;
    if (perfN >= 120) {
      const avg = perfT / perfN; perfT = 0; perfN = 0;
      if (avg > 1 / 45 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); resize(); }
    }
  }
}

// ───────── Pantallas y garaje ─────────
const SCREENS = ['menu', 'shop', 'pause', 'over', 'perm'];
function show(id) { for (const s of SCREENS) $(s).hidden = s !== id; }
let idx = Math.max(0, CARS.findIndex((c) => c.id === save.car));
const pct = (v, a, b) => clamp((v - a) / (b - a), 0.06, 1) * 100 + '%';
function renderGarage() {
  const def = CARS[idx], owned = save.owned.includes(def.id);
  $('cName').textContent = def.name; $('cTag').textContent = def.tag;
  $('sV').style.width = pct(def.vmax, 240, 325); $('sA').style.width = pct(def.power, 150, 440);
  $('sG').style.width = pct(def.lat, 5.6, 8.1); $('sT').style.width = pct(def.turboVmax, 300, 405);
  $('mCoins').textContent = fmt(save.coins);
  const M = MISSIONS[mis], open = unlocked(mis), bt = save.times[mis];
  $('mNum').textContent = `MISIÓN ${mis + 1} DE ${NMIS}` + (save.won.includes(mis) ? ' · COMPLETADA' : '');
  $('mName').textContent = M.country;
  $('mCities').textContent = open ? M.cities.map((c) => c.name).join(' › ') : `Bloqueada: completa ${MISSIONS[mis - 1].country}`;
  $('mBest').textContent = bt ? fmtTime(bt) : '—';
  const dots = $('dots'); dots.innerHTML = '';
  def.colors.forEach((c, i) => {
    const b = document.createElement('button'); b.className = 'dot' + ((save.colors[def.id] || 0) === i ? ' sel' : '');
    b.style.background = `linear-gradient(135deg, #${c[0].toString(16).padStart(6, '0')} 62%, #${c[1].toString(16).padStart(6, '0')} 62%)`; b.setAttribute('aria-label', 'Color ' + (i + 1));
    b.onclick = () => { save.colors[def.id] = i; persist(); setPlayerCar(def, carColor(def)); renderGarage(); };
    dots.appendChild(b);
  });
  const bp = $('bPlay');
  bp.className = 'btn' + (owned ? '' : ' buy');
  bp.textContent = !owned ? `COMPRAR · ${fmt(def.price)} MONEDAS` : open ? 'JUGAR' : 'MISIÓN BLOQUEADA';
  bp.disabled = owned && !open;
  $('bSens').textContent = 'GIRO: ' + ['SUAVE', 'MEDIO', 'RÁPIDO'][save.sens];
  $('bSound').textContent = 'SONIDO: ' + (save.sound ? 'SÍ' : 'NO');
}
function selectCar(d) {
  idx = (idx + d + CARS.length) % CARS.length;
  const def = CARS[idx];
  if (save.owned.includes(def.id)) { save.car = def.id; persist(); }
  setPlayerCar(def, carColor(def)); renderGarage();
}
function selectMission(d) {
  mis = (mis + d + NMIS) % NMIS; save.mission = mis; persist();
  toMenu();
}
function openShop(note) {
  const box = $('packs'); box.innerHTML = '';
  for (const p of PAYMENTS.packs) {
    const d = document.createElement('div'); d.className = 'pack';
    d.innerHTML = `<div><span class="coin"></span><b>${fmt(p.coins)}</b> monedas</div>`;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = PAYMENTS.enabled ? p.price : 'PRÓXIMAMENTE'; b.disabled = !PAYMENTS.enabled;
    d.appendChild(b); box.appendChild(d);
  }
  $('payNote').textContent = (note ? note + ' ' : '') + (PAYMENTS.enabled ? '' : 'La compra de monedas con dinero real todavía no está disponible.');
  $('shop').hidden = false;
}
function toMenu() {
  resetRun(); G.state = 'menu';
  for (const t of traffic) { t.on = false; t.g.visible = false; }
  const def = CARS[idx]; setPlayerCar(def, carColor(def));
  $('hud').hidden = true; show('menu'); renderGarage();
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
    if (p && p.then) p.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => {}); }).catch(() => {});
  } catch (e) { /* no disponible */ }
}
function beginRun() {
  resetRun();
  const def = CARS.find((c) => c.id === save.car) || CARS[0]; idx = CARS.indexOf(def);
  setPlayerCar(def, carColor(def));
  G.state = 'countdown'; G.cd = 3.999; $('big').textContent = '3'; sound.beep(false);
  for (const k in hudCache) delete hudCache[k];
  show(null); $('hud').hidden = false;
  input.calibrate(300); keepAwake();
  if (TOUCH) setTimeout(() => { if (!input.tiltSeen && (G.state === 'countdown' || G.state === 'play')) toast('No se detecta el sensor de movimiento', 'bad'); }, 2500);
}
async function startFlow(force) {
  sound.start(); sound.setMuted(!save.sound);
  const r = await input.enableTilt();
  goFullscreen();
  // Algunos navegadores responden «denegado» y aun así entregan datos: se espera un instante antes de avisar.
  if (r === 'denied' && !force) await new Promise((ok) => setTimeout(ok, 450));
  if (r === 'denied' && !force && !input.tiltSeen) {
    $('permText').textContent = 'El coche se dirige inclinando el móvil. Para eso el navegador tiene que dar acceso al sensor de movimiento. Si lo has denegado, vuelve a permitirlo en los ajustes del navegador para esta página.';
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

$('bPrev').onclick = () => selectCar(-1);
$('bNext').onclick = () => selectCar(1);
$('mPrev').onclick = () => selectMission(-1);
$('mNext').onclick = () => selectMission(1);
$('bNextM').onclick = () => { if (unlocked(mis + 1)) { mis++; save.mission = mis; persist(); } startFlow(true); };
$('bPlay').onclick = () => {
  const def = CARS[idx];
  if (save.owned.includes(def.id)) { if (!unlocked(mis)) return; save.car = def.id; persist(); startFlow(false); return; }
  if (save.coins >= def.price) {
    save.coins -= def.price; save.owned.push(def.id); save.car = def.id; persist();
    sound.start(); sound.setMuted(!save.sound); sound.buy(); renderGarage();
  } else openShop(`Te faltan ${fmt(def.price - save.coins)} monedas para el ${def.name}.`);
};
$('bShop').onclick = () => openShop('');
$('bShopClose').onclick = () => { $('shop').hidden = true; };
$('bSens').onclick = () => { save.sens = (save.sens + 1) % 3; input.sens = save.sens; persist(); renderGarage(); };
$('bSound').onclick = () => { save.sound = !save.sound; sound.setMuted(!save.sound); persist(); renderGarage(); };
$('bPause').onclick = pause;
$('bResume').onclick = resume;
$('bCalib').onclick = () => { input.calibrate(300); resume(); toast('Inclinación recalibrada', 'info'); };
$('bQuit').onclick = () => { sound.resume(); releaseWake(); toMenu(); };
$('bAgain').onclick = () => startFlow(true);
$('bGarage').onclick = toMenu;
$('bPermRetry').onclick = () => startFlow(false);
$('bPermSkip').onclick = () => startFlow(true);
input.bindButton($('bBrake'), 'brake');
input.bindButton($('bTurbo'), 'turbo');
addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') (G.state === 'paused' ? resume : pause)(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (wake === null && G.state !== 'menu') keepAwake(); });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
const land = matchMedia('(orientation: landscape) and (pointer: coarse)');
const onLand = () => { $('rotate').hidden = !land.matches; if (land.matches) pause(); };
land.addEventListener('change', onLand); onLand();

if (!TOUCH) $('mHow').textContent = 'Flechas: girar · ↓ freno · espacio turbo';
// Botón «atrás» de la app Android: pausa en vez de salir a mitad de partida.
window.__vrBack = () => {
  if (!$('shop').hidden) { $('shop').hidden = true; return true; }
  if (G.state === 'play' || G.state === 'countdown' || G.state === 'timeup' || G.state === 'done') { pause(); return true; }
  if (G.state === 'paused') { resume(); return true; }
  if (G.state === 'over') { toMenu(); return true; }
  return false;
};
const IN_APP = location.hostname === 'appassets.androidplatform.net';
if (!IN_APP && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
resize();
toMenu();
if (Q.has('debug')) window.__vr = { G, save, input, world, weather, CARS, MISSIONS, setPlayerCar, selectMission, setMission(m) { mis = m; save.mission = m; toMenu(); }, traffic, pc, S, scene, camera, renderer, spawnTraffic, TRAFFIC_TYPES, tGeo, tMats, tMatsTruck, beginRun, finish, persist, renderGarage, selectCar, toMenu,
  ff(sec) { for (let i = 0; i < sec * 120; i++) { if (i % 12 === 0) world.env.at(G.s); step(1 / 120); } },
  warp(s) { G.s = s; G.stage = Math.min(Math.floor(s / STAGE_LEN), MIS_STAGES - 1); G.nextCoin = s + 100; for (const t of traffic) { t.on = false; t.g.visible = false; } for (let k = 0; k < 40; k++) spawnTraffic(s + 120, s + 800); },
  get track() { return track; }, get P() { return P; } };
if (AUTO) beginRun();
requestAnimationFrame(frame);
