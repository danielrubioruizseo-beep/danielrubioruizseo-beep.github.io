// Vía Rápida — bucle principal, física del coche, tráfico, turbo, monedas, garaje e interfaz.
import * as THREE from '../vendor/three.min.js';
import { SEG, LANES, LANE_W, ROAD_HALF, RAIL_OFF, STAGE_LEN, MIS_STAGES, MISSIONS, CONTINENTS, NMIS, RULES, CARS, TRAFFIC_TYPES, TRAFFIC_COLORS, LANE_SPEED, PAYMENTS, TEST_UNLOCK, STARS, starsFor, roadOf, SIGN_COLORS, laneX, stageOf, UPG, tuned, CATS, catOf, ADS, DAYNIGHT, QUALITY, PRICE, RACE, MODES, PRO, CUPS, TOUR } from './config.js';
import { t as tr, translateDom, LANG, LOCALE, LANGS, setLang, dec, ord, MISSING } from './i18n.js';
import { clamp, lerp, damp, smooth, mulberry32 } from './util.js';
import { Track } from './track.js';
import { World, START_SEG } from './world.js';
import * as CR from './cars.js';
import { flameTexture } from './textures.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { Weather } from './weather.js';
import { save, persist, loadGhost, saveGhost } from './store.js';
import { GhostRec, decodeGhost, ghostAt, ghostTime } from './ghost.js';
import { Post } from './post.js';
import { Cockpit } from './cockpit.js';
import { Ads } from './ads.js';
import { CONT_MAPS, COUNTRY_MAPS } from './maps.js';
import { outline, reverseRace, buildPlan } from './layout.js';
import { PIT, pitZone, pitU, pitLat, pitApproach, PitCrew } from './pits.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const AUTO = Q.has('auto'), AUTO_STEER = Q.has('asteer'), AUTO_LEFT = Q.get('fork') === 'l';      // ?fork=l: el piloto automático toma el ramal izquierdo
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
// Vibración del móvil (navigator.vibrate: Android, en navegador y en la app; Safari de iPhone no la tiene).
// save.haptic: 0 no · 1 sólo golpes · 2 todo (golpes, pianos y arcén, roce con la valla y frenada).
const HAPTIC = typeof navigator.vibrate === 'function';
let hapEnd = 0, hapNext = 0, hapBrk = false;
// lvl: nivel de ajuste a partir del cual suena · force: corta la vibración en curso (un golpe manda sobre un piano)
function buzz(pat, lvl = 2, force = false) {
  if (!HAPTIC || save.haptic < lvl || document.hidden) return;
  const now = performance.now();
  if (!force && now < hapEnd) return;
  hapEnd = now + (typeof pat === 'number' ? pat : pat.reduce((a, b) => a + b, 0));
  try { navigator.vibrate(pat); } catch (e) { /* sin permiso o sin motor */ }
}
// vibración continua, a pulsos: roce con la valla, paso por los pianos o el arcén (más seguidos cuanto más rápido) y frenada
function hapticStep() {
  if (!HAPTIC || !save.haptic || G.state !== 'play') { hapBrk = false; return; }
  const now = performance.now(), brk = G.braking && !G.pit && G.v > 8;
  if (brk && !hapBrk) buzz(24);      // el pisotón al freno
  hapBrk = brk;
  if (now < hapNext) return;
  if (G.scrape) { buzz(34, 1); hapNext = now + 80; }
  else if (G.rumble) { buzz(16); hapNext = now + clamp(2400 / G.v, 45, 170); }
  else if (brk && G.brk > 0.5 && G.v > 14) { buzz(9); hapNext = now + 120; }
}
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
// La música del menú necesita el audio en marcha desde el principio. En la app arranca sola; el navegador no deja sonar
// nada hasta que se toca la pantalla, así que ahí empieza con el primer toque o tecla.
const wakeAudio = () => { try { sound.start(); sound.setMuted(!save.sound); } catch (e) { /* sin audio */ } };
wakeAudio();
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, wakeAudio, { once: true, capture: true });
input.sens = save.sens; input.invert = save.invert;
const S = CR.makeShared();
// país elegido y cuáles están abiertos: el primero de cada continente y los que siguen a uno ya completado
// La partida guardada identifica cada país por su id (K), no por su posición en la lista
const K = (m) => MISSIONS[m].id;
// país anterior y siguiente DENTRO del continente (−1 si no hay): los países se abren en cadena en cada continente
const prevOf = (m) => (MISSIONS[m].pos ? m - 1 : -1), nextOf = (m) => (m + 1 < NMIS && MISSIONS[m + 1].cont === MISSIONS[m].cont ? m + 1 : -1);
let mis = Math.max(0, MISSIONS.findIndex((M) => M.id === save.mission));
// Con TEST_UNLOCK (modo pruebas, ver config.js) todo cuenta como abierto sin tocar el progreso guardado.
const wonAny = (m) => save.won.includes(K(m)) || save.won.includes(K(m) + '~r');      // completado en cualquiera de los dos sentidos
const unlocked = (m) => TEST_UNLOCK || prevOf(m) < 0 || wonAny(m - 1) || wonAny(m);      // un país ya ganado no se vuelve a cerrar aunque se inserten países delante
const owns = (id) => TEST_UNLOCK || save.owned.includes(id);
// Modo de juego: 'circuit' (circuitos de tres ciudades) o 'street' (carrera callejera en la ciudad final de cada país).
// En carrera callejera la primera ciudad está abierta y cada una de las demás se abre al ganar en la anterior, siempre
// que su país ya esté abierto en el modo circuitos.
let mode = save.mode;
// Modo de juego (MODES): trayectoria, contrarreloj, carrera única o torneo. La carrera callejera sólo existe en la
// trayectoria. easy: conducción fácil (el coche frena solo en los trazados de autor; sin gasolina ni neumáticos) o pro.
let gm = save.gm, easy = save.easy;
// condiciones a la carta (0 de serie · 1 noche · 2 niebla · 3 noche y niebla), en todos los modos; un torneo corre
// todas sus carreras con las que tenía al empezar. ?cond=N las fuerza
const condNow = () => (Q.has('cond') ? +Q.get('cond') & 3 : gm === 'tour' && save.tour ? save.tour.cond & 3 : save.cond);
const isStreet = () => gm === 'career' && mode === 'street';
const misOf = (id) => MISSIONS.findIndex((M) => M.id === id);
let cup = Math.max(0, CUPS.findIndex((c) => save.tour && c.id === save.tour.cup));      // torneo elegido en el menú
const tourOn = () => (gm === 'tour' && save.tour && save.tour.cup === CUPS[cup].id ? save.tour : null);      // torneo en curso (el elegido)
const streetOpen = (m) => TEST_UNLOCK || prevOf(m) < 0 || ((save.street[K(m - 1)] === 1 || save.street[K(m)] > 0) && unlocked(m));
// Circuitos míticos (MISSIONS[m].race): trazado de autor y carrera contra rivales; no tienen modo callejero
const isMyth = (m) => !!MISSIONS[m].race;
const openNow = (m) => (isStreet() && !isMyth(m) ? streetOpen(m) : unlocked(m));
// Carrera en carretera: carrera única o de torneo en un país. Se corre contra rivales por su circuito de tres
// ciudades, con tráfico y sin bifurcación (todos por la misma carretera), de día o de noche según caiga.
const isRoad = (m) => (gm === 'single' || gm === 'tour') && !isMyth(m);
const cupsOf = (c) => CUPS.map((q, i) => i).filter((i) => CUPS[i].cont === c);
const cupOpen = (C) => C.races.every((id) => unlocked(misOf(id)));      // un torneo se abre con todos sus circuitos abiertos en la trayectoria
if (!openNow(mis)) mis = 0;
// Sentido invertido (sólo en modo circuito): un mítico se corre con su trazado al revés; un país, de la última ciudad
// a la primera. Sus estrellas, tiempos y puestos se guardan aparte, con la clave del circuito + '~r' (KR).
let rev = save.rev;
const isRev = (m) => rev && gm !== 'tour' && (!isStreet() || isMyth(m));
const KR = (m) => K(m) + (isRev(m) ? '~r' : '');
// Vueltas de un circuito mítico: las suyas en la trayectoria; en los demás modos, las elegidas (PRO.laps), sin pasar
// de PRO.maxKm. Una carrera de punta a punta no tiene vueltas.
const lapsFor = (m) => {
  const R = MISSIONS[m].race; if (!R) return 0; if (R.loop === false) return 1;
  const base = R.laps || 1; let want = gm === 'career' ? 0 : gm === 'tour' && save.tour ? save.tour.laps : save.laps;
  while (want > base && want * R.len / 1000 > PRO.maxKm) want = PRO.laps[PRO.laps.indexOf(want) - 1] || 0;
  return want || base;
};
// Boxes, gasolina y neumáticos: en carrera única y torneo, modo pro, desde PRO.pitLaps vueltas (o PRO.pitKm km)
const stratFor = (m) => { const R = MISSIONS[m].race, n = lapsFor(m); return !easy && (gm === 'single' || gm === 'tour') && !!R && !R.surf && R.loop !== false && n > 1 && (n >= PRO.pitLaps || n * R.len / 1000 >= PRO.pitKm); };
const raceOf = (m) => {
  const M = MISSIONS[m], base = isRev(m) ? M.raceR || (M.raceR = reverseRace(M.race)) : M.race, n = lapsFor(m);
  if (n === (base.laps || 1)) return base;
  buildPlan(base); return { ...base, laps: n };      // mismo trazado (comparte el plan), otro número de vueltas
};
// En contrarreloj la carretera de un país es siempre la misma (una por país y sentido): la marca y el coche fantasma
// se comparan sobre las mismas curvas. En los demás modos se genera en cada partida.
const ttSeed = (m) => 7919 * (m + 1) + (rev ? 104729 : 0);
const newTrack = () => (isMyth(mis) ? new Track((Math.random() * 1e9) | 0, mis * MIS_STAGES, false, raceOf(mis)) : isStreet() ? new Track((Math.random() * 1e9) | 0, mis * MIS_STAGES + MIS_STAGES - 1, true) : isRoad(mis) ? new Track((Math.random() * 1e9) | 0, mis * MIS_STAGES, false, null, isRev(mis), true) : new Track(gm === 'tt' ? ttSeed(mis) : (Math.random() * 1e9) | 0, mis * MIS_STAGES, false, null, rev));
let track = newTrack();
const world = new World(renderer, scene, track);
const glowTex = world.glowTex;
const trailCol = new THREE.Color();      // nube que levantan las ruedas en las pistas de tierra, hielo y nieve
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
const crew = new PitCrew(scene), crew2 = new PitCrew(scene);      // mecánicos del box del jugador y del rival que esté parando
const upOf = (def) => save.up[def.id] || {};
// ───────── Coche fantasma (contrarreloj) ─────────
// La mejor marca propia del circuito, en translúcido y sin colisión. Se dibuja en dos pasadas: una que sólo escribe
// profundidad y otra de color, para que no se vean las caras de dentro. data: trazada en uso (null = sin fantasma)
// stored: la guardada, se muestre o no · loop: la marca es una vuelta (origen en la línea de meta) · gap: segundos
// de diferencia con el fantasma en este punto (> 0 = por detrás) · s: dónde va (m) · live: está corriendo
const GH_OP = 0.62;      // opacidad del fantasma lejos del coche del jugador
const ghPre = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
const ghMat = new THREE.MeshLambertMaterial({ color: 0x8fdcff, emissive: 0x1878ac, transparent: true, opacity: GH_OP, depthWrite: false });
const gh = { g: new THREE.Group(), id: '', wheels: [], wr: 0.3, hover: 0, spin: 0, key: '', loop: false, stored: null, data: null, gap: null, s: 0, live: false };
gh.g.visible = false; scene.add(gh.g);
let rec = null, recBest = null;      // grabación de la vuelta (o de la marca) en curso y mejor vuelta cerrada de esta partida
const _g = {};
function setGhostCar(def) {
  if (gh.id === def.id) return;
  while (gh.g.children.length) gh.g.remove(gh.g.children[0]);
  const b = built[def.id] || (built[def.id] = CR.buildCar({ kind: def.kind, ...def.shape }, true));
  if (b.wheels.length) b.wheelGeo = b.wheelGeo || CR.wheelGeometry(b.wheelR, b.wheelW, b.wheelStyle);
  const part = (geo) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, ghPre)); g.add(new THREE.Mesh(geo, ghMat)); gh.g.add(g); return g; };
  part(b.geo);
  gh.wheels = b.wheels.map(([x, y, z], i) => {
    const m = part(b.wheelGeo); m.position.set(x, y, z);
    if (i >= b.frontWheels) { m.scale.x = b.rearScale; if (b.rearR) m.scale.y = m.scale.z = b.rearR; } else if (b.frontScale) m.scale.setScalar(b.frontScale);
    return m;
  });
  gh.id = def.id; gh.wr = b.wheelR || 0.3; gh.hover = b.hover || 0;
}
// Al empezar una contrarreloj: carga el fantasma del circuito (con el vehículo de aquella marca) y abre la grabación
function setupGhost() {
  rec = recBest = null; gh.data = gh.stored = null; gh.gap = null; gh.live = false; gh.g.visible = false;
  if (!G.tt) return;
  gh.key = K(G.mis) + (G.rev ? '~r' : ''); gh.loop = G.myth && track.plan.loop !== false; gh.spin = 0;
  gh.stored = decodeGhost(loadGhost(gh.key));
  if (save.ghost && gh.stored) { gh.data = gh.stored; setGhostCar(CARS.find((c) => c.id === gh.stored.car) || P.def); }
  rec = new GhostRec(gh.loop ? lineS(0) : 0);
}
// Fin de vuelta en contrarreloj: guarda la vuelta si es la mejor de la partida y abre la siguiente
function ghostLap(lt) {
  if (!rec) return;
  const o = rec.end(lt, G.v);
  if (o && (!recBest || o.t < recBest.t)) recBest = o;
  rec = new GhostRec(lineS(G.lap - 1));
}
// Fin de la contrarreloj: el fantasma pasa a ser la marca de esta partida si mejora a la del guardado (o no había)
function ghostFinish(last) {
  let o = rec ? rec.end(last, G.v) : null; rec = null;
  if (recBest && (!o || recBest.t <= o.t)) o = recBest;
  recBest = null;
  if (!o || (gh.stored && gh.stored.t <= o.t)) return false;
  o.car = P.def.id; o.fs = track.fork ? track.fork.side : 0;
  return saveGhost(gh.key, o);
}
function drawGhost(dt) {
  const D = gh.data; gh.gap = null; gh.live = false;
  if (!D || (G.state !== 'play' && G.state !== 'countdown' && G.state !== 'paused')) { gh.g.visible = false; return; }
  const t = G.state === 'countdown' ? 0 : G.clock - G.lapT, base = gh.loop ? lineS(G.lap - 1) : 0;
  if (G.state !== 'countdown') { const tg = ghostTime(D, G.s - base); if (tg != null) gh.gap = t - tg; }
  if (t > D.t) { gh.g.visible = false; return; }
  ghostAt(D, t, _g);
  const s = base + _g.s, ds = s - G.s, fk = track.fork;
  gh.s = s; gh.live = true;
  if (ds < -160 || ds > 760 || (fk && !fk.side && s > fk.b * SEG - 30)) { gh.g.visible = false; return; }
  // en una bifurcación va por el ramal que tomó al hacer la marca, aunque no sea el del jugador
  let x = _g.x, other = 0;
  if (fk && D.fs && s >= fk.a * SEG && s < fk.b * SEG) { if (D.fs < 0 && fk.side >= 0) { other = 2; x = -x; } else if (D.fs > 0 && fk.side < 0) other = 1; }
  place(gh.g, s, x, clamp(_g.yaw, -0.6, 0.6), 0, 0, other);
  if (gh.hover) gh.g.position.y += gh.hover;
  gh.spin += _g.v * dt / gh.wr; for (const w of gh.wheels) w.rotation.x = -gh.spin;
  // encima del coche del jugador se desvanece para no taparlo
  ghMat.opacity = GH_OP * (other ? 1 : clamp(Math.hypot(ds / 5, (x - G.x) / 2) - 0.5, 0.1, 1));
  gh.g.visible = true;
}

// Piezas que giran sobre su propio eje (cars.js: spin = [{ geo, at, rx, w }]; la cuba de la hormigonera, el plato del quitanieves, la hélice del aerodeslizador):
// una malla aparte por pieza, como las ruedas, que se orienta sola con el reloj del juego antes de dibujarse
function spinParts(b, g, mats) {
  for (const q of b.spin || []) {
    const m = new THREE.Mesh(q.geo, mats); m.position.set(q.at[0], q.at[1], q.at[2]); m.rotation.x = q.rx; m.castShadow = true;
    m.onBeforeRender = () => { m.rotation.z = G.t * q.w; };
    g.add(m);
  }
}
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
    if (i >= b.frontWheels) { m.scale.x = b.rearScale; if (b.rearR) m.scale.y = m.scale.z = b.rearR; }      // ruedas traseras de otro ancho o diámetro (hot rod, dragster)
    else if (b.frontScale) m.scale.setScalar(b.frontScale);      // tractor: ruedas delanteras más pequeñas que las traseras
    pc.add(m); return m;
  });
  spinParts(b, pc, mats);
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
    rollS: roll[0], rollC: roll[1], steerK: b.kind === 'bike' ? 0.09 : 0.22, pitchK: b.kind === 'bike' ? 2.4 : 1, ...dynOf(def, b) };
  if (!b.flame) { P.plasma = true; fireGlow.material.color.setScalar(0); }      // sin motor (bicicleta): el turbo no echa fuego, chispas ni humo
  // vista desde el volante: punto de los ojos y puesto de conducción
  P.pov = cockpit.fit(pc, b, def, mats);
  sound.setVehicle(def);
}
// Carácter dinámico de un vehículo. drive: eje motriz ('f' delantero, 'r' trasero, '4' total) · driveK: tracción al
// acelerar (el peso se va atrás: el tracción delantera pierde y el total gana) · overK: cuánto se abre la zaga al dar
// gas en curva · resp: rapidez con que obedece al volante (los pesados y largos, menos) · mass: masa relativa
// (superficie en planta, más lo que pese de más un vehículo de embestida), para repartir los golpes
const FWD = new Set(['urbano', 'lince', 'mistral', 'alisio', 'taxi', 'reparto', 'helados', 'autocaravana', 'ambulancia', 'tuktuk']);
function dynOf(def, b) {
  const bike = b.kind === 'bike', drive = def.drive || ((def.awd || 0) >= 0.5 ? '4' : FWD.has(def.id) ? 'f' : 'r'), ram = def.ram || 0;
  return { drive, driveK: drive === '4' ? 1.08 : drive === 'f' ? 0.92 : 1, overK: def.drift || b.kind === 'fly' ? 0 : (drive === 'r' ? 0.19 : drive === '4' ? 0.07 : 0) * (bike ? 0.5 : 1),
    resp: 9 * clamp(1.08 - 0.3 * ram - Math.max(0, b.dims.L - 4.6) * 0.035, 0.62, 1.1), mass: b.dims.L * b.dims.W * (1 + 2.5 * ram) };
}
const massOf = (t) => t.L * t.W * (t.truck ? 2.5 : 1) * (1 + 2.5 * ((t.def && t.def.ram) || 0));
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
tailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(80 * 3), 3).setUsage(THREE.DynamicDrawUsage));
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
    m.sp.material.color.setHex(0x3a3836);
    m.max = m.life = 0.55 + Math.random() * 0.4;
  }
}
// Humo de neumáticos del coche de derrape: sale de las ruedas traseras, claro, y se queda atrás (comparte las motas del escape).
function tyreSmoke() {
  _f.set(0, 0, -1).applyQuaternion(pc.quaternion);
  const w = pWheels[P.front + ((Math.random() * (pWheels.length - P.front)) | 0)]; if (!w) return;
  const m = smoke[smokeN++ % SMK], e = _e.set(w.position.x, 0.12, w.position.z + 0.2).applyQuaternion(pc.quaternion).add(pc.position), sp = G.v * (0.5 + Math.random() * 0.2);
  m.sp.material.color.setHex(0xd4d6d8);
  m.p[0] = e.x + world.ox; m.p[1] = e.y + world.oy; m.p[2] = e.z + world.oz;
  m.v[0] = _f.x * sp + (Math.random() - 0.5) * 1.2; m.v[1] = 0.5 + Math.random() * 1.1; m.v[2] = _f.z * sp + (Math.random() - 0.5) * 1.2;
  m.max = m.life = 0.45 + Math.random() * 0.3;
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
// Trazados de autor (curvas de verdad cerradas). cornerV: velocidad de paso por una curva, contando con que a poca
// velocidad el volante da menos de sí. brakeV: velocidad a la que hay que ir ya para llegar frenando a cada curva
// de los próximos metros (lat y brake, los del vehículo; grip, el agarre del firme)
// Carga sobre las ruedas a la distancia s y velocidad v (1 = el peso; en un cambio de rasante el coche se aligera y
// en una vaguada se aplasta): 1 + v²·κ/g, con κ la curvatura vertical del perfil. De ella sale el agarre de verdad.
const _l = {};
const LOAD_MIN = 0.35, LOAD_MAX = 1.6;
function loadAt(s, v) {
  const kv = (track.sample(s + 6, _l).sl - track.sample(Math.max(0, s - 6), _l).sl) / 12;
  return clamp(1 + kv * v * v / 9.81, LOAD_MIN, LOAD_MAX);
}
// Curva de par: el motor empuja poco a bajo régimen, da lo mejor cerca del 75 % y afloja al llegar al corte
// (los eléctricos, par constante). Media ≈ 1 en las marchas largas: no cambia la punta, sólo cómo llega.
const torque = (def, r) => (def.ev ? 1 : 0.7 + 0.33 * smooth(0.12, 0.74, r) - 0.06 * smooth(0.88, 1.02, r));
// Círculo de adherencia: lo que el neumático gasta en girar (u = 0…1) no lo tiene para acelerar o frenar, y al revés
const K_DRIVE = 0.5, K_BRAKE = 0.36, K_TURN = 0.16;
// Frenada: cuanto más deprisa se va, más frena el coche (el aire y el apoyo aerodinámico ayudan): ×1,15 a poca
// velocidad y hasta ×1,9 por encima de ~290 km/h. Sin esto, parar desde la punta pedía casi 300 m.
const BRK_BASE = 1.15, BRK_AERO = 0.75;
const brakeK = (v) => BRK_BASE + BRK_AERO * smooth(22, 80, v);
// Volante según la velocidad (sólo el del jugador): a mucha velocidad los giros pequeños mueven menos el coche,
// para que no se vuelva nervioso; a tope de volante sigue girando lo mismo.
const steerCurve = (st, v) => st * (1 - 0.4 * smooth(45, 85, v) * (1 - Math.abs(st)));
const REST = 0.3;      // parte de la velocidad relativa que se devuelve en un choque
const cornerV = (c, lat, grip) => Math.min(curveV(c, lat * grip * 0.93), 0.2 * grip / (Math.max(c, 1e-5) * KCF));
function brakeV(s, v, lat, brake, grip) {
  let lim = 1e9; const b0 = brake * grip * 0.78, span = Math.min(460, 40 + v * v / (2 * b0 * brakeK(v * 0.7)));
  for (let d = 0; d <= span; d += 8) {
    const c = Math.abs(track.sample(s + d, _q).c); if (c < 0.0015) continue;
    let vc = cornerV(c, lat, grip); const ld = loadAt(s + d, vc); if (ld < 1) vc = cornerV(c, lat, grip * Math.pow(ld, 0.9));      // curva en cambio de rasante: menos agarre
    const dd = Math.max(0, d - 8); let vm = Math.sqrt(vc * vc + 2 * b0 * brakeK(vc) * dd);
    vm = Math.sqrt(vc * vc + 2 * b0 * brakeK((vc + vm) / 2) * dd);      // la frenada depende de la velocidad: se afina con la media
    if (vm < lim) lim = vm;
  }
  return lim;
}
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
  track = newTrack();
  // los boxes, antes de montar el mundo: todo circuito cerrado tiene su calle de boxes; con gasolina y neumáticos, además se usa
  track.pitZ = isMyth(mis) && !track.surf ? pitZone(track) : null; track.pitSide = track.pitZ ? track.pitZ.side : 1; track.pits = !!track.pitZ && stratFor(mis);
  crew.clear(); rec = recBest = null; gh.data = null; gh.g.visible = false;
  G.cond = condNow(); world.lit = G.cond > 0;      // con noche o niebla a la carta, los circuitos se alumbran
  world.reset(track);
  clearRivals();
  // carrera callejera: pos = puesto · limit = cuenta atrás desde que llega el primer rival (−1 = aún no) · out = 'time' | 'bust' (fuera de carrera)
  // bet = monedas apostadas · heat = alerta policial (toques) · cop = patrulla que persigue · bust = segundos de detención acumulados
  // gm: modo · tt: contrarreloj (sin rivales, tráfico ni límite de tiempo) · strat: con gasolina, neumáticos y boxes
  // fuel: km de autonomía · tyre: compuesto (PRO.tyres) · wear: desgaste (1 = gastados) · pit: 0 en pista, 1 entrando,
  // 2 parado en su puesto sin confirmar, 3 en plena parada, 4 saliendo · pitS: dónde está su puesto · pitOk: parada confirmada ·
  // pitMan: entrada sin guía (pro) · pitPen: sanción por pasar la línea del limitador deprisa · cue: hay que frenar ya
  const strat = !!track.pits, raceKm = isMyth(mis) ? track.laps * track.plan.len / 1000 : 0;
  Object.assign(G, { gm, tt: gm === 'tt', easy, strat, raceKm, fuel: strat ? PRO.fuel[save.fuel] * raceKm * PRO.fuelMargin : 0, tyre: save.tyre, wear: 0, fuelUsed: 0, fuelKm: 0, tyreK: 1, fuelK: 1, fuelG: 1, uLat: 0,
    pit: 0, pitReq: false, pitT: 0, pitT0: 1, pitS: 0, pitTx: 0, pitOk: false, pitMan: false, pitIn: false, pitPen: 0, pitHint: -1, pitMiss: -1, pitO: null, pitSw: false, pitCam: 0, crewS: 0, crewX: 0, crewT: -1, crew2: null, pitN: 0, pitSel: null, warnF: 0, warnT: 0, cue: false, cueT: 0, vlim: 1e9, bestLap: 0 });
  Object.assign(G, { street: isStreet() || isMyth(mis) || isRoad(mis), road: isRoad(mis), myth: isMyth(mis), rev: track.rev, lap: 1, lapT: 0, noteN: 0, pos: 1, finPos: 0, limit: -1, out: '', bet: 0, heat: 0, cop: null, bust: 0, escT: 0, copCoins: 0, noteT: 0, bumps: 0 });
  Object.assign(G, { mis, base: track.base, rank: MISSIONS[mis].lvl * MIS_STAGES + (isStreet() && !isMyth(mis) ? MIS_STAGES - 1 : 0), clock: 0, doneT: 0, autoBrake: false, s: S0, x: laneX(1), v: 0, vx: 0, kick: 0, steer: 0, yaw: 0, roll: 0, pitch: 0, gear: 1, rpm: 0.12, shiftT: 0, spin: 0,
    turbo: 0, turboOn: false, turboFx: 0, chargePause: 0, clean: 0, sinceHit: 9, time: RULES.startTime(mis), stage: 0, dist: 0, coinsRun: 0, topV: 0, hits: 0, hitsIn: 0, lx: 0, load: 1, brk: 0, draft: 0, draftT: 0, draftCD: 0, rollV: 0, pitchV: 0, slide: 0, latMax: 1, wspin: 0,
    shake: 0, rumble: 0, scrape: 0, railT: 0, squeal: 0, throttle: 0, braking: false, t: 0, cd: 0, tun: 0, mudT: 0, grip: 1, nextCoin: S0 + 260, camX: laneX(1), camY: null, lookY: null, autoLane: 1, spawnT: 0,
    tod: Q.has('tod') ? +Q.get('tod') : Math.random() < 0.8 ? Math.random() * DAYNIGHT.day : Math.random() * DAYNIGHT.cycle, adQ: [], adI: 0 });
  coins = []; weather.clearLens(); camFix.k = 0;
  for (const t of traffic) { t.on = false; t.g.visible = false; }
  let tries = 0, made = 0;
  while (!G.myth && !G.tt && made < 9 + MISSIONS[mis].lvl && tries++ < 80) if (spawnTraffic(S0 + 200, S0 + 840)) made++;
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
// Avisos de carrera. Todos salen en la columna de la derecha (#notes), que no tapa la carretera: toast para los sucesos
// (vuelta, etapa, toque, meta) y side para los de conducción (adelantamientos, curva lenta, rebufo). Uno de cada a la vez.
function note(id, text, cls) {
  const el = $(id); el.textContent = text; el.className = ''; void el.offsetWidth; el.className = 'show ' + cls;
  el.onanimationend = () => { el.className = ''; };
}
function toast(text, cls = 'info') { note('toast', text, cls); }
function side(text, cls = 'info') { note('side', text, cls); }
// Rótulo al entrar en una etapa: ciudad, país y tiempo que hace
function announce(stage, pre) {
  if (G.myth) {
    const M = MISSIONS[G.mis], km = dec((track.laps * track.plan.len / 1000).toFixed(1));
    toast(`${M.country}${G.rev ? ' · ' + tr('INVERTIDO') : ''}\n${track.laps > 1 ? tr('{n} vueltas', { n: track.laps }) + ' · ' : ''}${km} km\n${track.defAt(START_SEG).sky}`, 'info'); return;
  }
  const d = stageOf(track.stage(stage));
  toast(`${pre}${d.name} · ${d.country}\n${G.rev && !pre ? tr('INVERTIDO') + ' · ' : ''}${roadOf(d.name).join(' · ')}\n${d.sky}`, pre ? 'good' : 'info');
}
// mine: es el jugador quien golpea. Sólo entonces cuenta como toque (marcador, estrellas, turbo y alerta policial);
// si es el otro el que se le echa encima, queda el golpe —ruido, sacudida, chispas— pero no se le apunta nada.
function onHit(kind, strength, s, x, mine = true) {
  if (G.state !== 'play') return;
  const rm = P.ram, loss = (kind === 'side' ? RULES.hitSide : RULES.hitRear) * (1 - rm);
  G.sinceHit = 0;
  G.shake = Math.max(G.shake, (kind === 'side' ? 0.5 : 0.9) * (1 - 0.5 * rm) * (mine ? 1 : 0.7));
  sound.crash(clamp(strength, 0.2, 1));
  buzz(kind === 'side' ? 60 : [90, 40, 110], 1, true);
  sparks(s, x, kind === 'side' ? 14 : 22);
  weather.splash('h', kind === 'side' ? 8 : 16);      // agua sucia, arena o nieve según el firme; nada en seco
  if (!mine) { G.hitsIn++; side(tr('TE HAN GOLPEADO\nNo cuenta como toque'), 'info'); return; }
  if (rm < 0.95) { if (G.turboOn) sound.blowoff(); G.turboOn = false; }
  G.turbo = Math.max(0, G.turbo - loss); G.chargePause = RULES.hitPause * (1 - rm); G.clean = 0; G.hits++;
  toast(loss >= 0.005 ? tr('TOQUE · −{n} % TURBO', { n: Math.round(loss * 100) }) : tr('EMBESTIDA'), 'bad');
  // carrera callejera: cada toque sube la alerta y, al llenarse, sale una patrulla
  if (G.street && !G.myth && !G.road && !G.cop) { G.heat = Math.min(RACE.heatHits, G.heat + 1); if (G.heat >= RACE.heatHits) spawnCop(); }
}

function autoSteer(c) {
  let best = G.autoLane, blocked = false;
  // Un rival sólo estorba si se le está alcanzando: cuenta como un coche del tráfico al que se tardaría lo mismo en llegar
  const rdist = (t) => { const gap = t.s - G.s - (t.L + P.L) / 2, dv = G.v - t.v; return gap <= 1 ? t.s - G.s : dv > 0.5 ? Math.min(400, 1 + gap * Math.max(G.v - 30, 5) / dv) : 400; };
  const dist = (l) => { let d = 400; for (const t of cars) if (t.on && !t.ghost && !t.pit && t.s > G.s - 6 && Math.abs(t.x - laneX(l)) < 2.6) d = Math.min(d, t.rival ? rdist(t) : t.s - G.s); return d; };
  if (dist(G.autoLane) < 60 + G.v * 1.4) blocked = true;
  if (blocked) { let bd = -1; for (let l = 0; l < LANES; l++) { const d = dist(l) - Math.abs(l - G.autoLane) * 25; if (d > bd) { bd = d; best = l; } } G.autoLane = best; }
  // ante una bifurcación se coloca en el carril de su ramal (?fork=l: el izquierdo)
  const fk = track.fork; if (fk && !fk.side && G.s > (fk.a - 90) * SEG) G.autoLane = AUTO_LEFT ? 0 : LANES - 1;
  const lat = Math.max(1, G.latMax);
  let cm = Math.abs(c); for (let k = 1; k <= 6; k++) cm = Math.max(cm, Math.abs(track.sample(G.s + k * G.v * 0.3, _q).c));
  G.autoBrake = G.v > (track.plan ? brakeV(G.s, G.v, P.lat, P.brake, G.grip * G.tyreK * G.fuelG) : curveV(cm, P.lat * G.grip * 0.95)) || dist(G.autoLane) < 10 + G.v * 0.45;
  // carrera callejera: con rivales al lado no siempre hay carril libre; frena a tiempo ante lo que tiene justo delante
  if (G.street && !G.autoBrake) for (const t of cars) {
    if (!t.on || t.pit || t.s <= G.s || Math.abs(t.x - G.x) > (t.W + P.W) / 2 + 0.4) continue;
    const gap = t.s - G.s - (t.L + P.L) / 2, dv = G.v - t.v;
    if (dv > 0 && gap < 4 + dv * 0.15 + dv * dv / (1.6 * P.brake * G.grip)) { G.autoBrake = true; break; }
  }
  return clamp((laneX(G.autoLane) - G.x) * 0.9 / lat * 3 + curveF(c, G.v) / lat, -1, 1);
}

// ───────── Carrera callejera: rivales, parrilla y patrulla ─────────
// Los rivales (y la patrulla) llevan los mismos campos que un coche del tráfico (on, s, x, v, L, W, kick, hitCD, lane,
// tl…): así el jugador choca con ellos con las mismas reglas. `cars` es todo lo que le estorba: el tráfico y, en
// carrera callejera, también ellos. Sus mallas usan la geometría que el garaje ya tenga montada o una propia
// (rOwn), que se libera con sus materiales al acabar la carrera.
const rivals = [], rOwn = {};
let cars = traffic;
const beaconGeo = new THREE.BoxGeometry(1, 1, 1);
const rFlash = new THREE.SpriteMaterial(addMat({ map: glowTex, color: 0xff9a40 }));      // fogonazo del turbo de un rival
const GRID_X = 1.9;                                             // las dos columnas de la parrilla
const posOrd = (n) => (LANG === 'en' ? ord(n) : n + '.º');
const nRace = () => { let n = 1; for (const r of rivals) if (!r.cop) n++; return n; };
// apuesta en vigor: la última elegida o, si no hay saldo, la mayor que se pueda pagar
const betNow = () => { let b = 0; for (const v of RACE.bets) if (v <= save.bet && v <= save.coins) b = Math.max(b, v); return b; };

function addRival(def, color, cop) {
  let b = built[def.id];
  if (!b) b = rOwn[def.id] || (rOwn[def.id] = CR.buildCar({ kind: def.kind, ...def.shape }, true));
  if (b.wheels.length) b.wheelGeo = b.wheelGeo || CR.wheelGeometry(b.wheelR, b.wheelW, b.wheelStyle);
  const paint = CR.playerPaint(color[0]), accent = CR.accentPaint(color[1], def.glow), roof = color[2] != null ? CR.playerPaint(color[2]) : null;
  paint.emissive.copy(paint.color); paint.emissiveIntensity = 0;
  if (roof) { roof.emissive.copy(roof.color); roof.emissiveIntensity = 0; }
  const mats = CR.materialSet(S, paint, { accent, roof });
  const g = new THREE.Group(), body = new THREE.Mesh(b.geo, mats); body.castShadow = body.receiveShadow = true; g.add(body);
  const wheels = b.wheels.map(([x, y, z], i) => {
    const m = new THREE.Mesh(b.wheelGeo, mats); m.position.set(x, y, z); m.userData.y0 = y; m.rotation.order = 'YXZ';
    if (i >= b.frontWheels) { m.scale.x = b.rearScale; if (b.rearR) m.scale.y = m.scale.z = b.rearR; }      // ruedas traseras de otro ancho o diámetro (hot rod, dragster)
    else if (b.frontScale) m.scale.setScalar(b.frontScale);
    g.add(m); return m;
  });
  spinParts(b, g, mats);
  const sh = new THREE.Mesh(unitShadow, S.shadow); sh.renderOrder = 1; sh.scale.set(b.dims.W * 1.75, 1, b.dims.L * 1.42);
  // balizas de los vehículos de servicio, como las del jugador: una lente y un destello por cada una
  const beacons = (b.beacons || []).map(([x, y, z, col, ph, k, d]) => {
    const lens = new THREE.Mesh(beaconGeo, new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); lens.scale.set(d[0], d[1], d[2]);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial(addMat({ map: glowTex, color: col })));
    lens.position.set(x, y, z); halo.position.set(x, y + d[1] * 0.3, z); g.add(lens); g.add(halo);
    return { lens, halo, col: new THREE.Color(col), ph, k };
  });
  const flash = new THREE.Sprite(rFlash); flash.position.set(0, 0.5, b.dims.L / 2 + 0.3); flash.visible = false; g.add(flash);
  g.visible = sh.visible = false; scene.add(g); scene.add(sh);
  const T = tuned(def, {}), vm = def.vmax / 3.6, vt = T.turboVmax / 3.6, kd = def.power / (vm * vm * vm), roll = ROLL[b.kind] || ROLL.car, narrow = b.dims.W < 1.2;
  const r = { on: true, rival: true, cop: !!cop, def, g, sh, wheels, beacons, flash, mats: [paint, accent, roof],
    s: 0, x: 0, v: 0, vx: 0, kick: 0, lat: 0, lane: 1, tl: 1, hitCD: 0, passed: false, truck: false, ghost: 0, blink: 0,
    L: b.dims.L, W: b.dims.W, wr: b.wheelR, front: b.frontWheels, kind: b.kind, hover: b.hover || 0, steerK: b.kind === 'bike' ? 0.09 : 0.22,
    vm, vt, kd, power: T.power, Pt: kd * vt * vt * vt, latG: T.lat, brake: T.brake, turboDur: T.turboDur, awd: def.awd || 0, rollS: roll[0], rollC: roll[1], driveK: dynOf(def, b).driveK,
    tailY: def.shape && def.shape.tail ? def.shape.tail - 0.17 : clamp(b.dims.H * 0.45, 0.5, 0.95), tailX: narrow ? 0.05 : b.dims.W / 2 - 0.3,
    yaw: 0, roll: 0, spin: 0, steer: 0, cm: 0, turbo: 0, turboOn: false, turboFx: 0, braking: false, skill: 1, ck: 1, off: 0, gx: 0, hold: 0, react: 0, think: 0,
    fin: 0, ahead: true, aimX: null, vT: 0, cool: 0, stun: 0, plan: 0, act: 0, actX: 0, actV: 0, gone: false, pit: 0, pits: [], pitT: 0, pitS: 0, pitO: null, crewT: -1, boxN: 0, stintS: 0, stintLen: 1e9 };
  rivals.push(r); cars = traffic.concat(rivals);
  return r;
}
function removeRival(r) {
  scene.remove(r.g); scene.remove(r.sh);
  for (const m of r.mats) if (m) m.dispose();
  for (const q of r.beacons) { q.lens.material.dispose(); q.halo.material.dispose(); }
  const i = rivals.indexOf(r); if (i >= 0) rivals.splice(i, 1);
  cars = rivals.length ? traffic.concat(rivals) : traffic;
  if (G.cop === r) G.cop = null;
}
function clearRivals() {
  crew2.clear(); G.crew2 = null;
  while (rivals.length) removeRival(rivals[rivals.length - 1]);
  for (const id in rOwn) for (const q of rOwn[id].spin || []) q.geo.dispose();
  for (const id in rOwn) { const b = rOwn[id]; b.geo.dispose(); if (b.wheelGeo) b.wheelGeo.dispose(); delete rOwn[id]; }
  cars = traffic; G.cop = null;
}

// Rivales de puesto parecido al del jugador (±RACE.window, ampliando si no hay bastantes), sin repetir modelo, y parrilla.
// El puesto es el orden por prestaciones (score), que coincide con `rank` salvo para el vehículo de salida: su rank
// es 0 por ser gratis, pero corre contra los de su nivel real.
function setupRace(def) {
  const ok = (c) => c.id !== def.id && c.id !== RACE.copId && (c.kind !== 'fly' || def.kind === 'fly');
  // Rivales de la misma clase que el vehículo del jugador (motos con motos, monoplazas con monoplazas, turismos con
  // turismos…) y, dentro de ella, los de prestaciones más parecidas; si la clase no da para llenar la parrilla, se
  // completa con los más parecidos de las demás.
  const grp = (c) => (c.kind === 'bike' || c.kind === 'f1' || c.kind === 'fly' ? c.kind : catOf(c));
  const key = (c) => Math.abs(c.score - def.score) + (grp(c) === grp(def) ? 0 : 1000);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0, q = a[i]; a[i] = a[j]; a[j] = q; } return a; };
  const T = G.gm === 'tour' ? save.tour : null;
  let pool;
  if (T && T.riv.length) pool = T.riv.map((q) => CARS.find((c) => c.id === q.id)).filter(Boolean);      // torneo: los mismos rivales en todas las carreras
  else if (def.kind === 'kart') pool = new Array(RACE.rivals).fill(def);      // con un kart, parrilla de karts: no hay nada parecido en el garaje
  else { pool = shuffle(CARS.filter(ok).sort((p, q) => key(p) - key(q)).slice(0, RACE.rivals + 3)); pool.length = Math.min(pool.length, RACE.rivals); }
  const u = upOf(def), tune = 1 + RACE.tune * ((u.acc | 0) + (u.han | 0) + (u.tur | 0)) / (3 * UPG.max);      // rivales a la altura de un vehículo mejorado
  const n = pool.length, skills = shuffle(pool.map((d, i) => lerp(RACE.skill[0], RACE.skill[1], n > 1 ? i / (n - 1) : 0.5)));
  // colores variados: cada rival toma un diseño cuya pintura no se parezca a las ya usadas (la del jugador incluida)
  const used = [carColor(def)[0]], far = (a, b) => Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
  // Equilibrio de prestaciones: cada rival corre con las del vehículo del jugador (de serie) en un PRO.bop y con las
  // suyas en el resto, de modo que nadie saca una punta o una frenada de otra categoría
  const Tp = tuned(def, {}), mix = (own, mine) => lerp(own, mine, PRO.bop);
  pool.forEach((d, i) => {
    const saved = T && T.riv[i] && T.riv[i].col;
    const opts = shuffle(d.colors.slice()), col = saved || opts.find((c) => used.every((u) => far(c[0], u) > 110)) || opts[0];
    used.push(col[0]);
    const r = addRival(d, col, false);
    r.vm = mix(r.vm, def.vmax / 3.6); r.vt = mix(r.vt, Tp.turboVmax / 3.6); r.power = mix(r.power, Tp.power); r.latG = mix(r.latG, Tp.lat); r.brake = mix(r.brake, Tp.brake); r.turboDur = mix(r.turboDur, Tp.turboDur);
    r.kd = r.power / (r.vm * r.vm * r.vm); r.Pt = r.kd * r.vt * r.vt * r.vt;
    if (T) { if (!T.riv[i]) T.riv[i] = { id: d.id, col, skill: skills[i] }; skills[i] = T.riv[i].skill; }
    if (G.strat) {
      // plan de boxes: una parada hacia la mitad o, en carreras largas, dos; pierde ritmo según gasta cada tanda
      const L = track.laps, two = L >= 12 && rng() < 0.35;
      r.pits = (two ? [0.3 + rng() * 0.08, 0.63 + rng() * 0.08] : [0.44 + rng() * 0.16]).map((f) => clamp(Math.round(L * f), 1, L - 1));
      r.boxN = i; r.stintLen = track.laps * track.plan.len / (r.pits.length + 1) * 1.1;
    }
    r.skill = skills[i] * tune * (easy ? PRO.easyPace : 1);      // en conducción fácil los rivales aflojan un poco r.ck = lerp(RACE.turbo[0], RACE.turbo[1], rng()); r.turbo = rng() * 0.4; r.off = r.W > 2.3 ? 0 : (rng() - 0.5) * 0.5;
    r.hold = 1.2 + rng() * 1.4; r.react = (i >> 1) * 0.07 + rng() * 0.1;      // los de delante salen antes: nadie se echa encima del que tiene delante
  });
  // parrilla de 2 columnas × 3 filas: el jugador, en la última fila; la separación entre filas depende de lo largos que sean
  const len = (slot) => (slot < n ? rivals[slot].L : slot === n ? P.L : 0), rowS = [0, 0, S0];
  for (let row = 1; row >= 0; row--) rowS[row] = rowS[row + 1] + Math.max(8, Math.max(len(row * 2) + len(row * 2 + 2), len(row * 2 + 1) + len(row * 2 + 3)) / 2 + 2.6 + 1.5);
  // con vehículos muy largos la primera fila quedaría más allá del pórtico de salida: toda la parrilla se retrasa
  const back = clamp(rowS[0] + 1.5 + Math.max(len(0), len(1)) / 2 - (START_SEG * SEG - 2), 0, S0 - 34);
  rivals.forEach((r, i) => {
    r.s = rowS[i >> 1] - back + (i & 1 ? 0 : 1.5); r.x = r.gx = i & 1 ? GRID_X : -GRID_X;
    r.lane = r.tl = clamp(Math.round(r.x / LANE_W + (LANES - 1) / 2), 0, LANES - 1); r.ahead = true; r.stintS = r.s;
  });
  if (T) persist();
  G.s = S0 - back; G.x = G.camX = n & 1 ? GRID_X : -GRID_X; G.autoLane = n & 1 ? LANES - 1 : 0; G.pos = n + 1;
}

const _n = { gap: 0, v: 0 };
// Primer estorbo por delante en la trayectoria de r (tráfico, otros rivales y, si withPlayer, el jugador):
// deja en _n el hueco hasta él (m) y su velocidad
function rivalAhead(r, withPlayer) {
  let gap = 1e9, v = 0;
  const see = (os, ox, ov, oL, oW) => {
    const d = os - r.s; if (d <= 0 || Math.abs(ox - r.x) > (oW + r.W) / 2 + 0.35) return;
    const q = d - (oL + r.L) / 2; if (q < gap) { gap = q; v = ov; }
  };
  for (const t of traffic) if (t.on && !t.ghost) see(t.s, t.x, t.v, t.L, t.W);
  for (const o of rivals) if (o !== r && o.on && !o.pit) see(o.s, o.x, o.v, o.L, o.W);
  if (withPlayer && !G.pit) see(G.s, G.x, G.v, P.L, P.W);
  _n.gap = gap; _n.v = v;
}
// Segundos que tardaría r en alcanzar al primer estorbo del carril l (9 = libre). own: es su propio carril (cuenta
// lo que tiene delante de verdad); si no, 0 = ocupado a su altura y 0,2 = alguien llega por él mucho más deprisa
function laneTime(r, l, own, withPlayer) {
  const lx = own ? r.x : laneX(l); let best = 9;
  const see = (os, ox, ov, oL, oW, otl) => {
    if (Math.abs(ox - lx) > (oW + r.W) / 2 + 0.45 && otl !== l) return;
    const hl = (oL + r.L) / 2, d = os - r.s;
    if (d > hl + 2) { const dv = r.v - ov; if (dv > 0.5) best = Math.min(best, (d - hl - 2) / dv); }
    else if (own) return;
    else if (d > -hl - 2) best = 0;
    else if (ov - r.v > 2 && -d - hl < (ov - r.v) * (otl === -1 ? 2 : 1.2) + 3) best = Math.min(best, 0.2);
  };
  for (const t of traffic) if (t.on && !t.ghost) see(t.s, t.x, t.v, t.L, t.W, t.tl);
  for (const o of rivals) if (o !== r && o.on && !o.pit) see(o.s, o.x, o.v, o.L, o.W, o.tl);
  if (withPlayer && !G.pit) see(G.s, G.x, G.v, P.L, P.W, -1);      // al jugador se le deja más sitio: no se le cruzan si llega en menos de 2 s
  return best;
}
// Decisiones (10 veces por segundo): la curva más cerrada de lo que viene y el carril. Cambia al carril de al lado
// cuando por el suyo va a alcanzar a alguien en menos de 3 s y por el otro tarda claramente más.
function rivalThink(r, withPlayer) {
  const cur = clamp(Math.round(r.x / LANE_W + (LANES - 1) / 2), 0, LANES - 1); r.lane = cur;
  let cm = 0; for (let k = 0; k <= 6; k++) cm = Math.max(cm, Math.abs(track.sample(r.s + k * r.v * 0.3, _q).c)); r.cm = cm;
  if (r.hold > 0) return;
  if (r.tl !== cur) { if (laneTime(r, r.tl, false, withPlayer) < 0.15) r.tl = cur; return; }      // cambio en marcha: se deshace si el hueco se cierra
  const t0 = laneTime(r, cur, true, withPlayer);
  if (t0 > 3.2) return;
  let bl = cur, bt = t0 + 0.6;
  for (const l of [cur - 1, cur + 1]) {
    if (l < 0 || l >= LANES) continue;
    const t = laneTime(r, l, false, withPlayer) + rng() * 0.05;
    if (t > bt && t > 1) { bt = t; bl = l; }
  }
  r.tl = bl;
}
// La patrulla en acción: lejos, alcanza al jugador; cerca, alterna dos maniobras. Plan 0: se pone a su altura por el
// carril de al lado y se le echa encima. Plan 1: lo rebasa, se cruza delante en el carril por el que va y frena
// (2 s; no lo sigue si cambia de carril). Tras cada golpe o maniobra se descuelga unos segundos (cool).
function copThink(c) {
  const hl = (P.L + c.L) / 2, rel = c.s - G.s, top = P.vm * RACE.copSpeed, over = Math.abs(c.x - G.x) < (P.W + c.W) / 2 + 0.4;
  c.aimX = null;
  if (rel < -45) { c.act = 0; c.vT = Math.min(top, G.v + 8 - rel * 0.1); return; }
  if (c.cool > 0) { c.act = 0; c.vT = Math.max(0, G.v + clamp((-(hl + 10) - rel) * 0.6, -8, 6)); return; }
  if (c.act > 0) {
    c.aimX = c.actX; c.vT = c.actV;
    if ((c.act -= 0.1) <= 0) { c.cool = 3; c.plan = 0; }
    return;
  }
  c.vT = clamp(G.v + ((c.plan ? hl + 10 : 0) - rel) * 0.9, 0, top + 4);
  if (c.plan && rel > hl + 8) { c.act = 2; c.actX = G.x; c.actV = Math.max(G.v - 7, P.vm * 0.35); }
  else if (!c.plan && Math.abs(rel) <= hl + 1.5) c.aimX = G.x;
  else if (over) {
    // en su mismo carril, delante o detrás: no lo empuja ni le estorba; se pasa al carril de al lado más despejado
    const pl = clamp(Math.round(G.x / LANE_W + (LANES - 1) / 2), 0, LANES - 1);
    let bl = -1, bt = -1;
    for (const l of [pl - 1, pl + 1]) { if (l < 0 || l >= LANES) continue; const t = laneTime(c, l, false, false); if (t > bt) { bt = t; bl = l; } }
    if (bl >= 0) c.tl = bl;
    if (rel < 0) c.vT = Math.min(c.vT, G.v + (-rel - hl - 4) * 0.8);
  }
}
function driveRival(r, h, racing) {
  track.sample(r.s, _o); const c = _o.c, sl = _o.sl;
  const tun = track.ft[Math.floor((r.s - 4) / SEG)] === 1 ? 1 : 0, grip = lerp(lerp(world.env.grip, 1, tun), 1, r.awd);
  const chase = r.cop && G.cop === r, wp = !chase || r.cool > 0;      // la patrulla en acción no esquiva al jugador: va a por él
  r.hitCD -= h; r.cool -= h;
  if (racing && r.hold > 0) r.hold -= h;
  if ((r.think -= h) <= 0) { r.think = 0.1; rivalThink(r, wp); if (track.plan) r.vlim = brakeV(r.s, r.v, r.latG, r.brake, grip); if (chase) copThink(r); }
  rivalAhead(r, wp);
  const gN = grip * Math.pow(r.kind === 'fly' ? 1 : loadAt(r.s, r.v), 0.9), latCap = Math.min(r.v * 0.22, r.latG) * gN, uLat = clamp(Math.abs(r.vx) / Math.max(latCap, 1), 0, 1);
  const dv = r.v - _n.v, go = racing && (r.react -= h) <= 0, v0 = r.v;
  // boxes: cada rival para en las vueltas de su plan (r.pits): entra por la calle de boxes hasta su puesto y vuelve a pista
  // con neumáticos nuevos. Al que entra con el equipo libre se le ve la parada entera.
  let pitV = -1;
  if (G.strat && !r.cop && !r.fin) {
    const ub = -PIT.gap * (r.boxN + 1);
    if (!r.pit && r.pits.length) {
      const k = Math.round((r.s / SEG - START_SEG) / track.lapSegs), sb = lineS(k) + track.pitZ.B, u = r.s - sb;
      if (k >= r.pits[0] && k >= 1 && k < track.laps && u >= -PIT.guide && u < PIT.in0 - 20) {
        const slow = rng() * 1.2, fu = PRO.pitFuel * (3 + rng() * 2);
        r.pit = 1; r.pitS = sb; r.pits.shift(); r.crewT = -1;
        r.pitO = { pen: 0, pre: PRO.pitBase / 2 + slow, ty: PRO.pitTyres, fu, post: PRO.pitBase / 2 }; r.pitT = r.pitO.pre + Math.max(r.pitO.ty, fu) + r.pitO.post;
        if (!G.crew2) { G.crew2 = r; r.crewS = sb + ub - 0.5; r.crewX = track.pitSide * PIT.bay; crew2.setup({ wheels: r.wheels, L: r.L, W: r.W, H: 1.3, kind: r.kind, tank: r.wheels.length > 6 }, track.pitSide, crewColor(r.mats[0].color, r.mats[1].color)); }
      }
    }
    if (r.pit) {
      const u = r.s - r.pitS, d = ub - u;
      if (r.pit === 1) { pitV = pitApproach(u, ub, PRO.pitV); if (d < 0.8 || (d < 8 && r.v < 0.5)) { r.pit = 3; r.pitT0 = r.pitT; if (G.crew2 === r) { r.crewS = r.s; r.crewX = r.x; crew2.start(r.pitO); } } }
      else if (r.pit === 3) { pitV = 0; r.pitT -= h; r.crewT = r.pitT0 - r.pitT; if (r.pitT <= 0) { r.pit = 4; r.stintS = r.s; } }
      else { pitV = u < PIT.out0 ? PRO.pitV : -1; r.crewT += h; if (u > PIT.out1 + 10) { r.pit = 0; if (G.crew2 === r) { G.crew2 = null; crew2.clear(); } } }
    }
  }
  let brake = !go || (dv > 0 && _n.gap < 3 + dv * 0.2 + dv * dv / (1.5 * r.brake * grip));
  if (r.cop) {
    // la patrulla no tiene la física de un rival: sigue una velocidad objetivo (r.vT) con aceleración y frenada limitadas
    let vT = Math.min(chase ? r.vT : 22, curveV(r.cm, 8.6 * grip));
    if (r.stun > 0) { r.stun -= h; vT *= 0.5; }
    if (brake) vT = Math.min(vT, Math.max(0, _n.v - 2));
    r.v = Math.max(0, r.v + clamp(vT - r.v, -15 * h, 11 * grip * h));
    brake = vT < r.v - 1;
  } else {
    brake = brake || r.v > (track.plan ? r.vlim : curveV(r.cm, r.latG * grip * 0.95));
    const lift = _n.gap < 5 + r.v * 0.08 && dv > -1;
    // ritmo: el propio de cada rival y la «goma» según la distancia al jugador; tras cruzar la meta, levanta
    let pace = r.skill;
    if (r.fin) pace = 0.8;
    else {
      const d = r.s - G.s, band = RACE.band * (G.strat ? PRO.band : 1); pace *= d > 0 ? 1 - band * smooth(RACE.bandFrom, RACE.bandTo, d) : 1 + band * smooth(RACE.bandFrom, RACE.bandTo, -d);
      if (G.strat) { const w = Math.min(1.25, (r.s - r.stintS) / r.stintLen); pace *= 1 - 0.028 * w * w; }      // neumáticos: pierde ritmo al final de cada tanda
    }
    if (r.turboOn) {
      r.turbo -= h / r.turboDur;
      if (r.turbo <= 0 || brake) { r.turbo = Math.max(0, r.turbo); r.turboOn = false; }
    } else if (go && !r.fin) {
      r.turbo = Math.min(1, r.turbo + h / (RULES.chargeTime * r.ck) * smooth(8, 30, r.v));
      if (r.turbo >= 1 && !brake && !lift && r.cm < 0.0022 && (!track.plan || r.vlim > r.v + 12)) r.turboOn = true;
    }
    // mismas reglas de agarre que el jugador: carga en los rasantes y círculo de adherencia
    let a = 0;
    if (!brake && !lift) {
      const cap = (r.turboOn ? 12.5 : 9.6) * gN * r.driveK * Math.sqrt(1 - K_DRIVE * uLat * uLat), push = (r.turboOn ? r.Pt : r.power) * pace / Math.max(r.v, 4);
      a = Math.min(cap, push) * (1 - 0.2 * clamp(push / cap - 1, 0, 1) * uLat);      // si patina en pleno giro, pierde empuje (como el jugador)
    }
    if (brake) a -= r.brake * brakeK(r.v) * gN * Math.sqrt(1 - K_BRAKE * uLat * uLat);
    a -= r.kd / (pace * pace) * r.v * r.v + (r.v > 0.3 ? 0.22 : 0) + 9.81 * sl * (r.v > 0.3 || go ? 1 : 0);
    r.v = Math.max(0, r.v + a * h);
  }
  if (pitV >= 0) { r.v = Math.max(0, v0 + clamp(pitV - v0, -22 * h, 5 * h)); brake = r.pit === 1 && r.v > 1; }
  // lateral: como el jugador con el piloto automático
  const latMax = latCap * (brake && !r.cop ? Math.sqrt(1 - K_TURN) : 1), lm = Math.max(latMax, 1), cf = curveF(c, r.v);
  const tx = r.pit ? track.pitSide * pitLat(r.s - r.pitS, -PIT.gap * (r.boxN + 1), r.W) : r.aimX != null ? r.aimX : r.hold > 0 ? r.gx : laneX(r.tl) + r.off;
  const steer = (r.steer = clamp((tx - r.x) * 0.9 / lm * 3 + cf / lm, -1, 1));
  if (r.pit) { const pre = r.s - r.pitS < PIT.in0, vl = pre ? 4 : Math.min(0.45 * r.v + 0.6, 8); r.vx = cf + clamp((tx - r.x) * (pre ? 1.5 : 5), -vl, vl); r.kick = 0; }      // por la calle de boxes, sin física de agarre ni valla
  else { r.vx = damp(r.vx, steer * latMax, 9 * grip * grip, h); r.kick = damp(r.kick, 0, 5, h); }
  const x0 = r.x; r.x += (r.vx - cf + r.kick) * h;
  const lim = ROAD_HALF + RAIL_OFF - r.W / 2 - 0.1;
  if (!r.pit && Math.abs(r.x) > lim) { r.x = Math.sign(r.x) * lim; r.v = Math.max(0, r.v - (8 + r.v * 0.13) * h); }
  r.lat = damp(r.lat, (r.x - x0) / h, 8, h);      // velocidad lateral real: decide quién golpea a quién en un roce
  r.v = Math.max(0, r.v - clamp((Math.abs(cf) / lm - 0.72) / 0.3, 0, 1) * 3.4 * h);
  r.s += r.v * h; r.spin += r.v / r.wr * h;
  r.yaw = damp(r.yaw, r.pit ? clamp(Math.atan2((r.x - x0) / h, Math.max(r.v, 4)), -0.5, 0.5) : clamp(Math.atan2(r.vx + r.kick * 0.6, Math.max(r.v, 14)) * 1.7, -0.21, 0.21), 9, h);
  r.roll = damp(r.roll, clamp(steer * r.rollS * smooth(5, 40, r.v) + clamp(c * r.v * r.v / 9.81, -1.5, 1.5) * r.rollC, -0.6, 0.6), 8, h);
  r.turboFx = damp(r.turboFx, r.turboOn ? 1 : 0, 6, h); r.braking = brake && r.v > 0.2;
}
// Contacto entre un rival y otro coche (tráfico o rival): se separan; el de detrás pierde el empuje
function rivalBump(a, o) {
  if (a.pit || o.pit) return;
  const ds = o.s - a.s, dx = o.x - a.x, hl = (o.L + a.L) / 2, hw = (o.W + a.W) / 2 - 0.07;
  if (Math.abs(ds) >= hl || Math.abs(dx) >= hw) return;
  const pS = hl - Math.abs(ds), pX = hw - Math.abs(dx);
  if (pX / hw < pS / hl) {
    const dir = Math.sign(dx) || 1;
    a.x -= dir * pX * 0.5; o.x += dir * pX * 0.5; a.kick = -dir * 2.2; o.kick = dir * 2.2; a.vx *= 0.3; if (o.rival) o.vx *= 0.3;
  } else {
    const f = ds > 0 ? a : o, b = ds > 0 ? o : a, dv = f.v - b.v;      // f: el que viene por detrás · b: el alcanzado
    if (dv > 0) { f.v = Math.max(0, b.v - 1); b.v += dv * 0.3; if (dv > 2) G.bumps++; }
    f.s = b.s - hl - 0.02;
    if (f.rival) { f.turboOn = false; if (f.cop) f.stun = Math.max(f.stun, 1.2); }
  }
}
// Golpe entre el jugador y un rival o la patrulla (rear: el jugador lo ha alcanzado por detrás)
function rivalHit(r, rear) {
  r.turboOn = false; r.turbo *= 0.6;
  if (r.cop) { r.cool = 3; r.plan ^= 1; r.act = 0; if (rear) r.stun = 2.5; }
}
// Sale la patrulla: detrás del jugador, por el carril más despejado
function spawnCop() {
  if (G.cop || G.state !== 'play' || G.s > track.goal * STAGE_LEN - 400) return;
  const def = CARS.find((c) => c.id === RACE.copId); if (!def) return;
  const c = rivals.find((r) => r.cop) || addRival(def, def.colors[0], true);
  if (!c.gone) {
    c.s = Math.max(12, G.s - 110); c.v = G.v + 6;
    let bl = 1, bd = -1;
    for (let l = 0; l < LANES; l++) { let d = 1e3; for (const t of cars) if (t !== c && t.on && !t.ghost && Math.abs(t.x - laneX(l)) < 2.4) d = Math.min(d, Math.abs(t.s - c.s)); if (d > bd) { bd = d; bl = l; } }
    c.x = laneX(bl); c.lane = c.tl = bl;
  }
  c.gone = false; c.cool = 0; c.stun = 0; c.act = 0; c.plan = rng() < 0.5 ? 0 : 1; c.vT = c.v;
  G.cop = c; G.bust = 0; G.escT = 0;
  side(tr('¡POLICÍA!\nUna patrulla te persigue'), 'bad');
}
// La patrulla abandona; si el jugador la ha despistado, hay premio y la alerta vuelve a cero
function copLeaves(escaped) {
  const c = G.cop; if (!c) return;
  G.cop = null; G.heat = 0; G.bust = 0; G.escT = 0; c.gone = true; c.aimX = null;
  if (escaped) { G.copCoins += RACE.escape; side(tr('¡PATRULLA DESPISTADA!\n+{n} monedas', { n: RACE.escape }), 'good'); }
}
// El jugador cruza la meta: se fija su puesto y, si llevaba a la patrulla detrás, la despista
function raceCross() {
  let p = 1; for (const r of rivals) if (!r.cop && r.fin) p++;
  G.finPos = p; G.pos = p; G.limit = -1;
  copLeaves(true);
}
// Fuera de carrera: 'time' (no ha llegado a tiempo) o 'bust' (detenido). El coche frena y la carrera acaba
function raceOut(why, text) {
  G.out = why; G.state = 'timeup'; G.doneT = 0; G.limit = -1;
  if (G.turboOn) sound.blowoff(); G.turboOn = false;
  toast(text, 'bad');
}
// Circuito mítico: paso por meta en cada vuelta y aviso de la curva que viene (con la velocidad de paso si hay que frenar)
// ───────── Modo pro: gasolina, neumáticos y boxes ─────────
const lineS = (lap) => (START_SEG + lap * track.lapSegs) * SEG;      // línea de meta al acabar la vuelta `lap`
// ¿está s en uno de los huecos del muro de boxes (entrada o salida)? Allí no hay valla contra la que rozar
const pitGap = (s) => { const Z = track.pitZ; if (!Z) return false; const u = pitU(Z, Math.round(s / SEG)); return (u >= PIT.in0 && u <= PIT.in1) || (u >= PIT.out0 && u <= PIT.out1); };
const fuelCap = () => G.raceKm * PRO.fuelMargin;                    // depósito lleno, en km
// gasto real por km recorrido (el turbo gasta más): con él se calculan las vueltas que quedan y el repostaje
const fuelRate = () => (G.fuelKm > 2 ? clamp(G.fuelUsed / G.fuelKm, 0.8, 1.5) : PRO.fuelRate0);
const wetness = () => clamp((1 - world.env.grip) / 0.25, 0, 1) * (1 - G.tun);
// Consumo, desgaste y lo que suponen: el peso de la gasolina quita aceleración y algo de agarre; el neumático pierde
// agarre poco a poco y, pasado el 70 % de desgaste, deprisa. Avisa cuando queda gasolina para poco más de una vuelta.
function stratStep(h, playing) {
  const T = PRO.tyres[G.tyre], wt = wetness(), lapKm = track.plan.len / 1000;
  if (playing && !G.pit) {
    const ds = G.v * h / 1000, had = G.fuel > 0;
    const use = ds * (G.turboOn ? PRO.fuelTurbo : G.throttle ? 1 : PRO.fuelLift);
    G.fuel = Math.max(0, G.fuel - use); G.fuelUsed += use; G.fuelKm += ds;
    G.wear += ds * (0.7 + G.uLat * G.uLat + 0.4 * G.brk + 3 * Math.abs(G.slide)) * (T.wet ? 1 + 1.2 * (1 - wt) : 1) / (T.life * G.raceKm);
    if (had && !G.fuel) toast(tr('SIN GASOLINA\nEl motor apenas empuja: entra a boxes'), 'bad');
    const left = (lineS(track.laps) - G.s) / 1000;
    if ((G.warnF -= h) <= 0 && G.fuel > 0 && G.fuel < lapKm * fuelRate() * 1.5 && left * fuelRate() > G.fuel && !G.pitReq) { G.warnF = 25; side(tr('GASOLINA BAJA\nPulsa BOXES para repostar'), 'bad'); }
    if ((G.warnT -= h) <= 0 && G.wear > 0.8 && left > lapKm && !G.pitReq) { G.warnT = 40; side(tr('NEUMÁTICOS GASTADOS\nPulsa BOXES para cambiarlos'), 'bad'); }
  }
  G.tyreK = (T.wet ? lerp(T.grip, 1, wt) : T.grip) * (1 - PRO.wearFade * Math.min(G.wear, 1) - PRO.wearCliff * smooth(0.7, 1.15, G.wear));
  G.fuelK = (G.fuel > 0 ? 1 : PRO.dry) / (1 + PRO.fuelAcc * G.fuel); G.fuelG = 1 - PRO.fuelGrip * G.fuel;
}
// Parada: al entrar en la calle de boxes se elige cuánta gasolina llevar al salir (en pasos del 5 % del depósito) y qué
// neumáticos montar; de entrada, la gasolina justa para acabar y un juego nuevo del mismo compuesto. Confirmado, el
// equipo trabaja en cuanto el coche para en su puesto: repostaje y cambio de ruedas a la vez.
// mono del equipo: el color del coche; si es casi blanco o casi negro (no se distinguiría del casco o de los guantes), el de su franja
const crewColor = (a, b) => { const l = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11, ok = (c) => l(c) > 0.06 && l(c) < 0.6; return ok(a) ? a.getHex() : ok(b) ? b.getHex() : 0xc8281e; };
function pitEnter(sb, man) {
  G.pit = 1; G.pitS = sb; G.pitMan = man; G.pitIn = false; G.pitPen = 0; G.pitOk = false; G.pitSw = G.pitGun = false; G.crewT = -1;
  G.crewS = sb - 0.5; G.crewX = track.pitSide * PIT.bay;
  crew.setup({ wheels: pWheels, L: P.L, W: P.W, H: P.H, kind: P.kind, tank: pWheels.length > 6 }, track.pitSide, crewColor(pPaint.color, pAccent.color));
  toast(tr('ENTRADA A BOXES'), 'info');
  if (!man) openPit();      // sin guía, el panel espera a la línea del limitador: hasta allí hay que frenar
}
function openPit() {
  const left = (lineS(track.laps) - G.pitS) / 1000, cap = fuelCap();
  G.pitSel = { fuel: clamp(Math.ceil(Math.max(G.fuel, left * fuelRate() * 1.05) / cap * 20) / 20, 0, 1), tyre: G.tyre, change: true };
  renderPit(); $('pit').hidden = false; $('pitS').hidden = true;
  if (AUTO && !Q.has('pithold')) pitGo();
}
const pitFuelT = () => PRO.pitFuel * Math.max(0, G.pitSel.fuel * fuelCap() - G.fuel) / G.raceKm * 10;
const pitTime = () => PRO.pitBase + Math.max(G.pitSel.change ? PRO.pitTyres : 0, pitFuelT());
function renderPit() {
  const S = G.pitSel, lapKm = track.plan.len / 1000;
  $('pitF').textContent = Math.round(S.fuel * 100) + (LANG === 'en' ? '%' : ' %') + ' · ' + tr('{n} vueltas', { n: dec((S.fuel * fuelCap() / (lapKm * fuelRate())).toFixed(1)) });
  $('pitFm').disabled = S.fuel * fuelCap() <= G.fuel + 0.01; $('pitFp').disabled = S.fuel >= 1;
  const box = $('pitTy'); box.innerHTML = '';
  PRO.tyres.forEach((T, i) => { const b = document.createElement('button'); b.textContent = tr(T.name); b.className = S.change && S.tyre === i ? 'sel' : ''; b.onclick = () => { S.change = true; S.tyre = i; renderPit(); }; box.appendChild(b); });
  const keep = document.createElement('button'); keep.textContent = tr('NO CAMBIAR'); keep.className = S.change ? '' : 'sel'; keep.onclick = () => { S.change = false; renderPit(); }; box.appendChild(keep);
  $('pitInfo').textContent = tr('Quedan {l} vueltas · desgaste {w} % · parada de {t} s', { l: track.laps - track.lapAt(G.pitS), w: Math.round(Math.min(G.wear, 1.3) * 100), t: dec(pitTime().toFixed(1)) });
}
// Confirmar la parada: si el coche ya está en su puesto, el equipo empieza; si aún va por la calle, empezará al llegar
function pitGo() { if ((G.pit !== 1 && G.pit !== 2) || G.pitOk) return; G.pitOk = true; $('pit').hidden = true; $('pitS').hidden = false; hudCache.pitS = ''; if (G.pit === 2) pitStart(); }
function pitStart() {
  const S = G.pitSel, o = { pen: G.pitPen, pre: PRO.pitBase / 2, ty: S.change ? PRO.pitTyres : 0, fu: pitFuelT(), post: PRO.pitBase / 2 };
  G.pitO = o; G.pitF0 = G.fuel; G.pitF1 = Math.max(G.fuel, S.fuel * fuelCap());
  G.pitT = G.pitT0 = o.pen + o.pre + Math.max(o.ty, o.fu) + o.post; G.pit = 3; G.crewT = 0; G.crewS = G.s; G.crewX = G.x; crew.start(o);
}
// En plena parada: la gasolina entra poco a poco y los neumáticos nuevos cuentan desde que se montan
function pitWork(h) {
  const S = G.pitSel, o = G.pitO, e = (G.crewT = G.pitT0 - (G.pitT -= h)) - o.pen - o.pre;
  if (o.fu > 0) G.fuel = lerp(G.pitF0, G.pitF1, clamp(e / o.fu, 0, 1));
  if (o.ty && !G.pitSw && e >= o.ty * 0.63) { G.pitSw = true; G.tyre = S.tyre; G.wear = 0; sound.gun(); }
  if (o.ty && !G.pitGun && e >= o.ty * 0.06) { G.pitGun = true; sound.gun(); }
  if (G.pitT <= 0) pitDone();
}
function pitDone() {
  const S = G.pitSel; G.fuel = Math.max(G.fuel, G.pitF1);
  if (S.change) { G.tyre = S.tyre; G.wear = 0; }
  G.pit = 4; G.pitN++; G.pitGun = false; G.warnF = G.warnT = 0; $('pit').hidden = true; $('pitS').hidden = true; sound.chime();
}
function mythStep() {
  const lap = track.lapAt(G.s), pl = track.plan, N = pl.notes;
  if (lap > G.lap) {
    G.lap = lap; sound.chime();
    const lt = G.clock - G.lapT; if (!G.bestLap || lt < G.bestLap) G.bestLap = lt;
    ghostLap(lt);
    toast((lap === track.laps ? tr('ÚLTIMA VUELTA') : tr('VUELTA {a}/{b}', { a: lap, b: track.laps })) + '\n' + fmtTime(lt), 'good'); G.lapT = G.clock;
  }
  if (!N.length || G.state !== 'play') return;
  const nl = Math.floor(G.noteN / N.length), nt = N[G.noteN % N.length];
  if (!pl.loop && nl > 0) return;
  const at = (START_SEG + nl * pl.n + nt.i) * SEG;
  if (G.s < at - clamp(G.v * 3.4, 50, 260)) return;
  G.noteN++;
  if (G.s > at + 30) return;
  const vc = cornerV(nt.c, P.lat, G.grip), slow = nt.dir && vc < P.vm * 0.8;
  if (!slow) return;      // sin nombres de curva: sólo se avisa de las lentas, con el sentido y la velocidad de paso
  side((nt.dir < 0 ? '◀ ' : '') + Math.round(vc * 3.6 / 5) * 5 + ' km/h' + (nt.dir > 0 ? ' ▶' : ''), 'bad');
  G.noteT = 1.6;
}
function raceStep(h, playing) {
  const racing = G.state === 'play' || G.state === 'done' || G.state === 'timeup' || G.state === 'over';
  for (const r of rivals) if (r.on) driveRival(r, h, racing);
  for (let i = 0; i < rivals.length; i++) {
    const r = rivals[i]; if (!r.on) continue;
    for (const t of traffic) if (t.on && !t.ghost) rivalBump(r, t);
    for (let k = i + 1; k < rivals.length; k++) if (rivals[k].on) rivalBump(r, rivals[k]);
  }
  // la patrulla que ha abandonado desaparece cuando queda atrás
  for (const r of rivals) if (r.gone && G.cop !== r && r.s < G.s - 150) { removeRival(r); break; }
  if (!playing) return;
  // puestos, llegadas y avisos de adelantamiento
  const goal = track.goal * STAGE_LEN;
  let pos = 1, ev = null;
  for (const r of rivals) {
    if (r.cop) continue;
    if (!r.fin && r.s >= goal) {
      r.fin = G.clock || 0.01;
      if (G.limit < 0) { G.limit = G.myth ? RACE.mythGrace + (track.laps > 4 ? 4 * track.laps : 0) : G.road ? RACE.mythGrace : RACE.grace; toast(tr('{name} HA CRUZADO LA META\nTienes {n} s para llegar', { name: r.def.name, n: G.limit }), 'bad'); }
    }
    const was = r.ahead;
    if (r.fin) r.ahead = true; else if (was && r.s < G.s - 1.5) r.ahead = false; else if (!was && r.s > G.s + 1.5) r.ahead = true;
    if (r.ahead) pos++;
    if (r.ahead !== was) ev = r;
  }
  G.pos = pos; G.noteT -= h;
  if (ev && G.clock > 4 && G.noteT <= 0) {
    G.noteT = 2.4;
    side(tr(ev.ahead ? 'TE ADELANTA {name}\nPUESTO {p}' : 'ADELANTAS A {name}\nPUESTO {p}', { name: ev.def.name, p: pos + '/' + nRace() }), ev.ahead ? 'bad' : 'good');
  }
  if (G.limit > 0 && (G.limit -= h) <= 0) { raceOut('time', tr('¡FUERA DE TIEMPO!')); return; }
  // patrulla: detención si lo tiene al lado y va despacio; abandona si le saca mucha ventaja durante un rato
  const c = G.cop;
  if (c) {
    const far = G.s - c.s, near = Math.abs(far) - (P.L + c.L) / 2 < RACE.copNear && G.v < P.vm * RACE.bustV;
    G.bust = clamp(G.bust + (near ? h : -h * 0.5), 0, RACE.bustTime);
    G.escT = far > RACE.escapeDist ? G.escT + h : 0;
    if (G.bust >= RACE.bustTime) raceOut('bust', tr('¡DETENIDO!'));
    else if (G.escT >= RACE.escapeTime) copLeaves(true);
  }
}
// Final de una carrera callejera: puesto, premio, apuesta, patrulla y desbloqueo de la ciudad siguiente
function finishStreet(crossed) {
  G.state = 'over';
  const m = G.mis, N = nRace(), city = stageOf(track.stage(0)).name, bust = G.out === 'bust';
  const pos = crossed && !G.out ? G.finPos || N : N;
  const prize = RACE.prize(m, pos), star = pos <= RACE.podium ? RACE.podiumStars : 0;
  const betBack = Math.round(G.bet * (RACE.betPay[pos - 1] || 0));
  const had = save.street[K(m)] || 0, best = !bust && (!had || pos < had), first = pos === 1 && had !== 1, next = nextOf(m) >= 0;
  const total = save.coins + G.coinsRun + prize + betBack + G.copCoins, fine = bust ? Math.min(total, RACE.fine(m)) : 0;
  save.coins = total - fine; save.bank += star;
  if (best) save.street[K(m)] = pos;
  ads.flush({ mission: m, won: pos === 1, seconds: Math.round(G.clock) });
  persist();
  const open = next && streetOpen(m + 1);
  $('oTitle').textContent = bust ? tr('DETENIDO') : G.out ? tr('FUERA DE TIEMPO') : pos === 1 ? tr('¡VICTORIA!') : pos <= RACE.podium ? tr('PODIO') : tr('CARRERA TERMINADA');
  $('rMisL').textContent = tr('Ciudad'); $('rMis').textContent = city;
  $('rStageL').textContent = tr('Puesto'); $('rStage').textContent = tr('{p} de {n}', { p: posOrd(pos), n: N });
  $('rTime').textContent = G.out ? '—' : fmtTime(G.clock);
  $('rStars').hidden = true;
  $('rTop').textContent = Math.round(G.topV * 3.6) + ' km/h';
  $('rHits').textContent = G.hits; $('rCoins').textContent = fmt(G.coinsRun); $('rBonus').textContent = '+' + fmt(prize);
  $('rBank').textContent = star ? tr('+{n} ★ · tienes {b}', { n: star, b: fmt(save.bank) }) : '—';
  $('rBetL').hidden = $('rBet').hidden = !G.bet;
  $('rBet').textContent = betBack > G.bet ? tr('{a} · ganas {b}', { a: fmt(G.bet), b: fmt(betBack - G.bet) }) : betBack === G.bet ? tr('{a} · recuperada', { a: fmt(G.bet) }) : tr('{a} · perdida', { a: fmt(G.bet) });
  $('rCopL').hidden = $('rCop').hidden = !(G.copCoins || bust);
  $('rCop').textContent = [G.copCoins ? tr('escape +{n}', { n: fmt(G.copCoins) }) : '', bust ? tr('multa −{n}', { n: fmt(fine) }) : ''].filter(Boolean).join(' · ');
  $('rBest').textContent = (bust ? tr('La patrulla te ha detenido: último, sin apuesta y con multa') : G.out ? tr('No has cruzado la meta a tiempo')
    : best ? tr('¡NUEVO MEJOR PUESTO!') : tr('Mejor puesto: {p}', { p: posOrd(had) }))
    + (!next ? '' : open ? (first ? '\n' + tr('Nueva ciudad: {c}', { c: MISSIONS[m + 1].cities[MIS_STAGES - 1].name }) : '')
      : '\n' + (save.street[K(m)] === 1 ? tr('Completa el circuito de {c} para abrir la ciudad siguiente', { c: MISSIONS[m].country }) : tr('Gana para abrir la ciudad siguiente')));
  $('bNextM').hidden = !(pos === 1 && open); $('bNextM').textContent = tr('SIGUIENTE CIUDAD');
  $('bAgain').textContent = tr('REVANCHA'); $('bAgain').className = 'btn' + (pos === 1 && open ? ' alt' : '');
  show('over'); $('hud').hidden = true; $('copFx').hidden = true;
  sound.siren(0);
  releaseWake();
}

// Final de una contrarreloj: la marca es la mejor vuelta en un circuito de varias vueltas y el tiempo total en los
// demás (países, circuitos de una vuelta y carreras de punta a punta). No da premio: sólo las monedas recogidas.
function finishTT() {
  G.state = 'over';
  const m = G.mis, M = MISSIONS[m], kq = K(m) + (G.rev ? '~r' : ''), loop = G.myth && track.plan.loop && track.laps > 1;
  const last = G.clock - G.lapT, mark = loop ? (G.bestLap ? Math.min(G.bestLap, last) : last) : G.clock;
  const prev = save.tt[kq], record = !prev || mark < prev;
  if (record) save.tt[kq] = Math.round(mark * 100) / 100;
  const ghostNew = ghostFinish(last);
  save.coins += G.coinsRun; ads.flush({ mission: m, won: true, seconds: Math.round(G.clock) }); persist();
  $('oTitle').textContent = record ? tr('¡NUEVO RÉCORD!') : tr('CONTRARRELOJ');
  $('rMis').textContent = M.country + (G.rev ? ' · ' + tr('INVERTIDO') : '');
  $('rStageL').textContent = loop ? tr('Mejor vuelta') : tr('Marca'); $('rStage').textContent = fmtTime(mark);
  $('rTime').textContent = fmtTime(G.clock); $('rStars').hidden = true;
  $('rTop').textContent = Math.round(G.topV * 3.6) + ' km/h';
  $('rHits').textContent = G.hits; $('rCoins').textContent = fmt(G.coinsRun); $('rBonus').textContent = '—'; $('rBank').textContent = '—';
  $('rBest').textContent = !prev ? tr('Primera marca en este circuito') : record ? tr('Mejoras tu marca en {n} s', { n: dec((prev - mark).toFixed(1)) }) : tr('Tu récord: {t} · te has quedado a {n} s', { t: fmtTime(prev), n: dec((mark - prev).toFixed(1)) });
  if (ghostNew) $('rBest').textContent += ' · ' + tr('fantasma guardado');
  $('bNextM').hidden = true; $('bAgain').className = 'btn';
  show('over'); $('hud').hidden = true;
  releaseWake();
}
// Final de una carrera única o de una carrera de torneo. Premio: el de la trayectoria, en proporción a las vueltas
// (entre la mitad y el cuádruple) y con un extra en modo pro; estrellas, las del puesto si se corren al menos las
// vueltas propias del circuito. No cambia el progreso de la trayectoria. En torneo suma puntos y, tras la última
// carrera, da el premio final según la clasificación.
function finishFree(crossed) {
  G.state = 'over';
  const m = G.mis, M = MISSIONS[m], R = M.race, N = nRace(), fin = crossed && !G.out, pos = fin ? G.finPos || N : N, base = R ? R.laps || 1 : 0;
  const k = (R ? clamp(track.laps / base, 0.5, 4) : 1) * (G.easy ? 1 : PRO.prizeK);
  const prize = fin ? Math.round(RACE.prize(m, pos) * RACE.mythK * k) : 0, stars = fin && track.laps >= base ? RACE.mythStars[pos - 1] || 1 : 0;
  let extra = '', bonusC = 0, bonusS = 0;
  const T = G.gm === 'tour' ? save.tour : null, C = T && CUPS.find((c) => c.id === T.cup);
  let more = false;
  if (T && C) {
    // puntos: el jugador, por su puesto; los rivales, por orden de llegada (los que aún no han llegado, por distancia)
    const rk = rivals.filter((r) => !r.cop).map((r, i) => ({ i, key: r.fin ? r.fin : 1e7 - r.s })).sort((a, b) => a.key - b.key);
    let p = 1; for (const q of rk) { if (p === pos) p++; T.pts[q.i + 1] = (T.pts[q.i + 1] || 0) + (TOUR.points[p - 1] || 0); p++; }
    T.pts[0] += TOUR.points[pos - 1] || 0; T.i++;
    const same = T.riv.length > 1 && T.riv.every((q) => q.id === T.riv[0].id);      // parrilla de un solo modelo (karts): se numeran
    const names = [tr('TÚ')].concat(T.riv.map((q, n) => ((CARS.find((c) => c.id === q.id) || {}).name || '?') + (same ? ' #' + (n + 2) : '')));
    const tab = T.pts.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v || a.i - b.i), my = tab.findIndex((q) => q.i === 0) + 1;
    extra = tr('CLASIFICACIÓN · carrera {a} de {b}', { a: T.i, b: C.races.length }) + '\n' + tab.map((q, n) => `${n + 1}. ${names[q.i]} ${q.v}`).join(' · ');
    more = T.i < C.races.length;
    if (!more) {
      // fin del torneo: premio según el puesto final, por cada carrera disputada
      bonusC = (TOUR.coins[my - 1] || 0) * C.races.length; bonusS = (TOUR.stars[my - 1] || 0) * C.races.length;
      if (!save.cups[C.id] || my < save.cups[C.id]) save.cups[C.id] = my;
      extra = (my === 1 ? tr('{c}: ¡CAMPEÓN!', { c: tr(C.name) }) : tr('{c}: acabas {p}', { c: tr(C.name), p: posOrd(my) })) + (bonusC ? ' · ' + tr('+{a} monedas y +{b} ★', { a: fmt(bonusC), b: bonusS }) : '') + '\n' + extra.split('\n')[1];
      save.tour = null;
    }
  }
  save.coins += G.coinsRun + prize + bonusC; save.bank += stars + bonusS;
  ads.flush({ mission: m, won: pos === 1, seconds: Math.round(G.clock) });
  persist();
  $('oTitle').textContent = G.out ? tr('FUERA DE TIEMPO') : pos === 1 ? tr('¡VICTORIA!') : pos <= RACE.podium ? tr('PODIO') : tr('CARRERA TERMINADA');
  $('rMisL').textContent = tr('Circuito'); $('rMis').textContent = M.country + (G.rev ? ' · ' + tr('INVERTIDO') : '') + (R ? ' · ' + (track.laps === 1 ? tr('1 vuelta') : tr('{n} vueltas', { n: track.laps })) : '');
  $('rStageL').textContent = tr('Puesto'); $('rStage').textContent = tr('{p} de {n}', { p: posOrd(pos), n: N });
  $('rTime').textContent = fin ? fmtTime(G.clock) : '—';
  $('rStars').innerHTML = starsHtml(stars); $('rStars').hidden = !stars;
  $('rTop').textContent = Math.round(G.topV * 3.6) + ' km/h';
  $('rHits').textContent = G.hits; $('rCoins').textContent = fmt(G.coinsRun); $('rBonus').textContent = '+' + fmt(prize + bonusC);
  $('rBank').textContent = stars + bonusS ? tr('+{n} ★ · tienes {b}', { n: stars + bonusS, b: fmt(save.bank) }) : '—';
  $('rBest').textContent = (!fin ? tr('No has cruzado la meta a tiempo') : (G.bestLap ? tr('Mejor vuelta: {t}', { t: fmtTime(Math.min(G.bestLap, G.clock - G.lapT)) }) : '') + (G.strat ? (G.bestLap ? ' · ' : '') + (G.pitN === 1 ? tr('1 parada en boxes') : tr('{n} paradas en boxes', { n: G.pitN })) : ''))
    + (extra ? '\n' + extra : '');
  $('bNextM').hidden = !more; $('bNextM').textContent = tr('SIGUIENTE CARRERA');
  $('bAgain').hidden = !!T; $('bAgain').textContent = tr('REVANCHA'); $('bAgain').className = 'btn';
  show('over'); $('hud').hidden = true; $('pit').hidden = $('pitS').hidden = true;
  releaseWake();
}

// Final de un circuito mítico: estrellas y premio según el puesto; el podio abre el circuito siguiente
function finishMyth(crossed) {
  G.state = 'over';
  const m = G.mis, kq = K(m) + (G.rev ? '~r' : ''), M = MISSIONS[m], N = nRace(), fin = crossed && !G.out, pos = fin ? G.finPos || N : N;
  const stars = fin ? RACE.mythStars[pos - 1] || 1 : 0, had = save.stars[kq] || 0, hadPos = save.street[kq] || 0;
  const prize = fin ? Math.round(RACE.prize(m, pos) * RACE.mythK) : 0, podium = fin && pos <= RACE.podium;
  let starCoins = 0; for (let k = had + 1; k <= stars; k++) starCoins += STARS.coins(m, k);
  const first = podium && !save.won.includes(kq), opens = podium && !wonAny(m), next = nextOf(m) >= 0, best = fin && (!hadPos || pos < hadPos);
  const prev = save.times[kq], record = fin && (!prev || G.clock < prev);
  save.coins += G.coinsRun + prize + starCoins; save.bank += stars;
  if (stars > had) save.stars[kq] = stars;
  if (best) save.street[kq] = pos;
  if (first) save.won.push(kq);
  if (record) save.times[kq] = Math.round(G.clock * 10) / 10;
  ads.flush({ mission: m, won: pos === 1, seconds: Math.round(G.clock) });
  persist();
  const open = next && unlocked(m + 1);
  $('oTitle').textContent = G.out ? tr('FUERA DE TIEMPO') : pos === 1 ? tr('¡VICTORIA!') : podium ? tr('PODIO') : tr('CARRERA TERMINADA');
  $('rMisL').textContent = tr('Circuito'); $('rMis').textContent = M.country + (G.rev ? ' · ' + tr('INVERTIDO') : '');
  $('rStageL').textContent = tr('Puesto'); $('rStage').textContent = tr('{p} de {n}', { p: posOrd(pos), n: N });
  $('rTime').textContent = fin ? fmtTime(G.clock) : '—';
  $('rStars').innerHTML = starsHtml(stars); $('rStars').hidden = !fin;
  $('rTop').textContent = Math.round(G.topV * 3.6) + ' km/h';
  $('rHits').textContent = G.hits; $('rCoins').textContent = fmt(G.coinsRun); $('rBonus').textContent = '+' + fmt(prize + starCoins);
  $('rBank').textContent = stars ? tr('+{n} ★ · tienes {b}', { n: stars, b: fmt(save.bank) }) : '—';
  $('rBest').textContent = (!fin ? tr('No has cruzado la meta a tiempo')
    : (stars > had && stars > 1 ? tr('¡{n} ESTRELLAS! +{c} monedas · ', { n: stars, c: fmt(starCoins) }) : '') + (record ? tr('¡NUEVO MEJOR TIEMPO!') : tr('Mejor tiempo: {t}', { t: fmtTime(prev) })))
    + (!next ? '' : opens ? '\n' + tr('Nuevo circuito: {c}', { c: MISSIONS[m + 1].country }) : open ? '' : '\n' + tr('Acaba en el podio para abrir el circuito siguiente'));
  $('bNextM').hidden = !(podium && open);
  $('bAgain').textContent = tr('REVANCHA'); $('bAgain').className = 'btn' + (podium && open ? ' alt' : '');
  show('over'); $('hud').hidden = true;
  releaseWake();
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
    const grip = (G.grip = lerp(lerp(G.strat && PRO.tyres[G.tyre].wet ? lerp(world.env.grip, 1, 0.55) : world.env.grip, 1, G.tun), 1, def.awd || 0));      // awd: tracción total; el volador no pisa el firme
    let steer = AUTO || AUTO_STEER || done ? autoSteer(c) : steerCurve(input.steer, G.v);
    // Trazados de autor: aviso de frenada (cue) cuando ya hay que frenar para la curva que viene y, en modo fácil,
    // el coche frena solo en ese punto (el jugador puede frenar antes o más)
    if (playing && !AUTO && car.kind !== 'fly') { if ((G.cueT -= h) <= 0) { G.cueT = 0.06;
      // en un trazado de autor, la velocidad de la que aún se puede frenar para la curva que viene; en carretera abierta (curvas amplias), la de paso por lo que hay en los próximos dos segundos
      if (track.plan) G.vlim = brakeV(G.s, G.v, car.lat, car.brake, grip * G.tyreK * G.fuelG);
      else { let cm = Math.abs(c); for (let k = 1; k <= 6; k++) cm = Math.max(cm, Math.abs(track.sample(G.s + k * G.v * 0.3, _q).c)); G.vlim = curveV(cm, car.lat * grip * 0.95); } } G.cue = G.v > G.vlim * (G.cue ? 0.97 : 1.0) && G.v > 8; }
    else G.cue = false;
    const braking = playing ? (AUTO ? G.autoBrake : input.braking || (G.cue && easy)) : true;
    // Boxes: pedida la parada, el coche entra por el hueco del muro a la calle de boxes, para en su puesto y sale por el otro
    // hueco. Con la entrada guiada (AJUSTES) el coche va solo desde 260 m antes. Sin ella hay que llegar por el lado de boxes y frenar
    // uno mismo: quien pasa la línea del limitador deprisa paga una sanción con el coche parado.
    let pitV = -1;
    if (G.strat && playing) {
      const sd = track.pitSide;
      if (!G.pit && G.pitReq) {
        const k = Math.round((G.s / SEG - START_SEG) / track.lapSegs), sb = lineS(k) + track.pitZ.B, u = G.s - sb, man = !easy && !AUTO && !save.pitGuide;
        if (k >= 1 && k < track.laps && u > -PIT.guide - 320 && u < PIT.in0 + 40) {
          if (man) {
            if (G.pitHint !== k && u < PIT.in0 - 80) { G.pitHint = k; side(tr(sd > 0 ? 'BOXES: ENTRADA A LA DERECHA\nPégate a ese lado y frena a 80' : 'BOXES: ENTRADA A LA IZQUIERDA\nPégate a ese lado y frena a 80'), 'info'); }
            if (G.v > Math.sqrt(PRO.pitV * PRO.pitV + 1.5 * car.brake * grip * Math.max(0, PIT.in1 - 8 - u)) && G.x * sd > -2.4) G.cue = true;
            if (u >= PIT.in0 - 44 && u < PIT.in0 + 8 && G.x * sd > 0.5) pitEnter(sb, true);      // por la mitad de la pista del lado de boxes: desde ahí el coche se va solo al hueco
            else if (u >= PIT.in0 + 8 && G.pitMiss !== k) { G.pitMiss = k; side(tr('ENTRADA A BOXES PERDIDA\nLlega pegado al lado de boxes'), 'bad'); }
          } else if (G.pitMiss !== k) {
            // guiada: el coche toma el mando con sitio para frenar a 12 m/s² (antes cuanto más deprisa se llega; como poco, 260 m
            // antes del puesto). Si la parada se pide ya sin sitio para frenar o para cruzar la pista, queda para la vuelta siguiente
            const v2 = G.v * G.v - PRO.pitV * PRO.pitV;
            if (u >= Math.min(-PIT.guide, PIT.in1 - v2 / 24 - 30) && u < PIT.in0 + 8) {
              if (u < PIT.in0 - 20 && v2 <= 40 * (PIT.in1 - u) && ROAD_HALF - car.W / 2 - 0.25 - G.x * sd <= 7 * (PIT.in0 - u) / Math.max(G.v, 12)) pitEnter(sb, false);
              else { G.pitMiss = k; side(tr('PARADA PEDIDA TARDE\nEntrarás a boxes en la vuelta siguiente'), 'info'); }
            }
          }
        }
      }
      if (G.pit) {
        const u = G.s - G.pitS;
        if (G.pit === 1) {
          if (!G.pitMan || u >= PIT.in1) pitV = pitApproach(u, 0, PRO.pitV);
          else G.cue = G.v > Math.sqrt(PRO.pitV * PRO.pitV + 1.5 * car.brake * grip * Math.max(0, PIT.in1 - 4 - u));
          if (!G.pitIn && u >= PIT.in1) {
            G.pitIn = true; G.cue = false; if (G.pitMan) openPit();
            if (G.pitMan && G.v > PRO.pitV + PRO.pitOver) { G.pitPen = PRO.pitPen; toast(tr('EXCESO DE VELOCIDAD EN BOXES\nSanción de {n} s en la parada', { n: PRO.pitPen }), 'bad'); }
          }
          if (-u < 0.8 || (-u < 8 && G.v < 0.5)) { G.pit = 2; G.v = 0; G.crewS = G.s; G.crewX = G.x; G.crewT = -0.5; if (G.pitOk) pitStart(); }
        }
        else if (G.pit === 2) pitV = 0;
        else if (G.pit === 3) { pitV = 0; pitWork(h); }
        else { if (u < PIT.out0) pitV = PRO.pitV; G.crewT += h; if (u > PIT.out1 + 10) { G.pit = 0; G.pitReq = false; crew.clear(); side(tr('¡A PISTA!'), 'good'); } }
        G.pitTx = sd * pitLat(u, 0, car.W); steer = clamp((G.pitTx - G.x) * 0.6, -1, 1);
        if (G.turboOn) { G.turboOn = false; sound.blowoff(); }
      }
    }
    const want = playing && !G.pit && (input.boosting || (AUTO && G.turbo > 0.9));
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
    // Agarre disponible. Carga sobre las ruedas (rasantes), firme (arcén) y presión de freno, que tarda una décima en subir
    const fly = car.kind === 'fly';
    G.load = fly ? 1 : damp(G.load, loadAt(G.s, G.v), 14, h);
    const edge = LANES * LANE_W / 2 - car.W / 2 + 0.2;
    const out = !fly && !G.pit && Math.abs(G.x) > edge;
    G.rumble = out && G.v > 6 ? 1 : 0;
    if (G.strat) stratStep(h, playing);
    const gripN = grip * Math.pow(G.load, 0.9) * (out ? 0.82 : 1) * G.tyreK * G.fuelG;
    G.brk = damp(G.brk, braking ? 1 : 0, braking ? 16 : 24, h);
    const latCap = Math.min(G.v * 0.22, car.lat) * gripN;
    const uLat = (G.uLat = fly ? 0 : clamp(Math.abs(G.vx) / Math.max(latCap, 1), 0, 1));      // parte del agarre que se gasta en girar
    // longitudinal: empuje del motor (curva de par) limitado por la tracción; el freno, por el agarre que quede
    let a = 0, spin = 0; G.throttle = 0;
    if (playing && !braking) {
      if (G.shiftT > 0) G.shiftT -= h;
      else if (G.railT > 0) G.railT -= h;      // tras un golpe fuerte contra la valla el motor tarda en volver a empujar
      else {
        const cap = (G.turboOn ? 12.5 : 9.6) * gripN * car.driveK * Math.sqrt(1 - K_DRIVE * uLat * uLat);
        const push = (G.turboOn ? car.Pt : car.power) * torque(def, G.rpm) * G.fuelK / Math.max(G.v, 4);
        spin = fly ? 0 : clamp(push / cap - 1, 0, 1);      // el motor pide más de lo que el neumático agarra: patina
        a = Math.min(cap, push) * (1 - 0.6 * (def.drift ? 0 : Math.abs(G.slide))); G.throttle = 1;
      }
    }
    G.wspin = damp(G.wspin, spin * uLat, 8, h);
    if (braking) a -= playing ? car.brake * brakeK(G.v) * gripN * G.brk * Math.sqrt(1 - K_BRAKE * uLat * uLat) : done ? 7 : G.out ? 9 : 3.4;
    const aT = a;      // lo que hacen los neumáticos: es lo que cabecea la carrocería
    a -= car.kd * (1 - 0.28 * G.draft) * G.v * G.v + (G.v > 0.3 ? 0.22 : 0) + 9.81 * sl * (G.v > 0.3 || playing ? 1 : 0) + (out ? 0.9 : 0);
    G.v = pitV >= 0 ? Math.max(0, G.v + clamp(pitV - G.v, -22 * h, 5 * h)) : Math.max(0, G.v + a * h);
    G.braking = (braking || (pitV >= 0 && G.pit === 1)) && G.v > 0.2;
    // cambio de marchas
    if (def.ev) { G.gear = 0; G.rpm = clamp(G.v / car.vt, 0, 1); }
    else {
      let hi = GEARS[G.gear - 1] * car.vm;
      if (G.gear < 6 && G.v > hi * 0.985) { G.gear++; G.shiftT = 0.13; hi = GEARS[G.gear - 1] * car.vm; }
      else if (G.gear > 1 && G.v < GEARS[G.gear - 2] * car.vm * 0.86) { G.gear--; hi = GEARS[G.gear - 1] * car.vm; }
      G.rpm = clamp(0.12 + 0.88 * G.v / hi, 0, 1) + (G.v > hi ? Math.sin(G.t * 90) * 0.012 : 0);
    }
    // lateral: frenando queda menos agarre para girar, pero el morro, cargado, obedece antes; acelerando a fondo
    // con poca velocidad, el tracción delantera se va de morro y al trasera se le abre la zaga
    const kT = fly ? 1 : 1 - (car.drive === 'f' ? 0.28 : car.drive === '4' ? 0.14 : 0.08) * spin;
    const latMax = (G.latMax = latCap * Math.sqrt(1 - K_TURN * G.brk * G.brk) * kT), cf = curveF(c, G.v);
    G.steer = steer;
    if (G.pit) {      // en boxes el coche sigue la calle, por fuera de la calzada: sin física de agarre ni valla
      // antes del hueco: suave si hay sitio; si hay que cruzar la pista con poco margen (entrada guiada pedida tarde), lo justo para llegar
      const uP = G.s - G.pitS, pre = uP < PIT.in0, dX = G.pitTx - G.x, need = pre && !G.pitMan ? Math.abs(dX) / Math.max((PIT.in0 - uP) / Math.max(G.v, 12), 0.25) * 1.3 : 0;
      const vl = pre ? (G.pitMan ? 7 : clamp(need, 4, 7)) : Math.min(0.45 * G.v + 0.6, 8);
      G.vx = cf + clamp(dX * (pre ? (G.pitMan || need > 4 ? 4 : 1.5) : 5), -vl, vl); G.kick = 0;
    } else {
      G.vx = damp(G.vx, steer * latMax, car.resp * grip * grip * (1 + 0.25 * G.brk) * (1 - 0.15 * spin), h);
      if (def.drift) G.vx = steer * latMax + (G.vx - steer * latMax) * Math.exp(3.5 * def.drift * grip * grip * h);      // derrape: más inercia lateral (tarda más en obedecer)
      G.kick = damp(G.kick, 0, 5, h);
    }
    G.lx = G.vx - cf + G.kick; G.x += G.lx * h;
    const lim = ROAD_HALF + RAIL_OFF - car.W / 2 - 0.1;
    G.scrape = 0;
    if (!G.pit && Math.abs(G.x) > lim && pitGap(G.s) && Math.sign(G.x) === track.pitSide) { G.x = Math.sign(G.x) * lim; if (G.vx * G.x > 0) G.vx *= 0.5; }      // hueco del muro de boxes: no se pasa, pero no hay valla que rozar
    else if (!G.pit && Math.abs(G.x) > lim) {
      const sg = Math.sign(G.x); G.x = sg * lim;
      // apoyarse en la valla para girar sale caro: cuanto más giro le pide el coche a la valla (lo que el neumático no da), más frena
      // y un golpe fuerte (entrar muy pasado) corta el empuje un momento: frenar a tiempo siempre es más rápido que usar la valla de freno
      const pin = -cf * sg > 0 ? clamp((Math.abs(cf) - latMax) / Math.max(latMax, 1), 0, 2) : 0, hard = smooth(0.25, 1.1, pin);
      if (hard > 0 && G.v > 12 && playing) {
        if (G.railT <= 0 && hard > 0.3) { G.v *= 1 - 0.7 * hard; G.shake = Math.max(G.shake, 0.9); sound.crash(); buzz([120, 50, 90], 1, true); side(tr('GOLPE CONTRA LA VALLA\nFrena antes de la curva'), 'bad'); }
        G.railT = Math.max(G.railT, 0.6 + 1.9 * hard); if (G.turboOn) { G.turboOn = false; sound.blowoff(); }
      }
      if (G.v > 4) { G.scrape = 1; G.v = Math.max(0, G.v - (8 + G.v * 0.13 + 16 * pin + 45 * hard) * h); G.shake = Math.max(G.shake, 0.3); if (Math.random() < h * 40) sparks(G.s - 1, G.x + sg * car.W / 2, 2); }
      // el guardarraíl devuelve parte del golpe: el coche rebota hacia dentro
      if (G.lx * sg > 1.2) G.kick = -sg * Math.min(2.6, 0.5 + G.lx * sg * 0.35);
      if (G.vx * sg > 0) G.vx *= 0.5;
    }
    const slip = clamp((Math.abs(cf) / Math.max(latMax, 1) - 0.72) / 0.3, 0, 1);
    G.squeal = G.v > 20 && !fly ? Math.max(slip, Math.abs(steer) > 0.92 ? 0.45 : 0, G.braking && G.v > 30 ? 0.25 : 0) : 0;
    if (!fly && G.v > 8) G.squeal = Math.max(G.squeal, Math.min(1, G.wspin * 1.2));
    G.v = Math.max(0, G.v - slip * 3.4 * h);
    G.s += G.v * h; G.spin += G.v / car.r * h;
    // guiñada: el morro apunta hacia donde va el coche (positivo = derecha) y, al límite en curva, la zaga se abre un poco
    G.yaw = damp(G.yaw - G.slide, G.pit ? clamp(Math.atan2(G.lx, Math.max(G.v, 4)), -0.5, 0.5) : clamp(Math.atan2(G.vx + G.kick * 0.6, Math.max(G.v, 14)) * 1.7 + Math.sign(c) * slip * 0.06, -0.21, 0.21), 9, h);
    // G.slide: ángulo de más con que se abre la zaga (el contravolante se dibuja con él). En el coche de derrape,
    // al girar; en los demás, cuando el eje trasero pierde agarre: gas a fondo en curva lenta (tracción trasera),
    // frenada en apoyo (el peso se va al morro) o un cambio de rasante en pleno giro
    {
      const s0 = G.v > 2 ? G.slide : 0;
      const tgt = def.drift ? def.drift * clamp(steer * 0.75 + Math.sign(c) * slip * 0.22, -0.48, 0.48) * smooth(8, 26, G.v)
        : fly ? 0 : clamp(Math.sign(G.vx) * uLat * smooth(9, 22, G.v) * (car.overK * spin + 0.1 * G.brk * smooth(18, 40, G.v) + 0.16 * clamp(1 - G.load, 0, 0.65)), -0.26, 0.26);
      G.slide = damp(s0, tgt, def.drift ? 3.6 : Math.abs(tgt) > Math.abs(s0) ? 7 : 4.5, h); G.yaw += G.slide;
      if (G.v > 20) G.squeal = Math.max(G.squeal, Math.min(1, Math.abs(G.slide) * (def.drift ? 3 : 4.5)));
      if (!def.drift) G.v = Math.max(0, G.v - Math.abs(G.slide) * 3 * h);      // un derrapaje no buscado frena
    }
    // carrocería: balanceo y cabeceo sobre muelles (se pasa un poco y vuelve); las motos tumban sin rebote
    const rollT = clamp(steer * car.rollS * smooth(5, 40, G.v) + clamp(c * G.v * G.v / 9.81, -1.5, 1.5) * car.rollC, -0.6, 0.6);
    if (car.kind === 'bike' || fly) G.roll = damp(G.roll, rollT, 8, h);
    else { G.rollV += ((rollT - G.roll) * 120 - G.rollV * 13) * h; G.roll += G.rollV * h; }
    const pitchT = (clamp(aT, -13, 10) * 0.0021 + G.turboFx * 0.006 + (1 - G.load) * 0.012) * car.pitchK;
    G.pitchV += ((pitchT - G.pitch) * 150 - G.pitchV * 14) * h; G.pitch += G.pitchV * h;
    G.topV = Math.max(G.topV, G.v); G.dist = G.s - S0;
    if (track.fork && !track.fork.side && G.s >= track.fork.pick * SEG) forkCommit();

    // colisiones y adelantamientos (en carrera callejera, también con los rivales y la patrulla)
    let draft = 0;
    for (const t of cars) {
      if (!t.on || G.pit || t.pit) continue;
      // un coche del otro ramal sólo estorba mientras los dos ramales comparten asfalto
      const gs = t.ghost === 2 ? -1 : 1, gx = t.ghost ? ghostX(t) : t.x;
      if (t.ghost && Math.abs(gx - G.x) > 8) continue;
      const ds = t.s - G.s, dx = gx - G.x, hl = (t.L + car.L) / 2, hw = (t.W + car.W) / 2 - 0.07;
      // rebufo: pegado a la zaga de otro vehículo el aire frena menos (más cuanto más cerca y más alineado; un camión abre más hueco)
      if (ds > hl && ds < hl + 45 && Math.abs(dx) < 1.9) draft = Math.max(draft, (1 - (ds - hl) / 45) * (1 - Math.abs(dx) / 1.9) * (t.truck ? 1.25 : 1));
      if (Math.abs(ds) < hl && Math.abs(dx) < hw) {
        const pS = hl - Math.abs(ds), pX = hw - Math.abs(dx), mT = massOf(t); let mine = true;
        if (pX / hw < pS / hl) {
          // el golpe se reparte según las masas: el pesado apenas se desvía ni pierde velocidad; es el otro el que sale despedido
          const dir = Math.sign(dx) || 1, rm = car.ram, wP = 2 * mT / (car.mass + mT), wT = 2 - wP;      // 1 y 1 a igual masa
          G.x -= dir * pX * 0.55 * Math.min(wP, 1.6); t.x += gs * dir * pX * 0.45 * Math.min(wT, 1.9);
          G.kick = -dir * 3.2 * Math.min(wP, 1.5); t.kick = gs * dir * 2.2 * Math.min(wT, 2.4); G.vx *= clamp(1 - 0.7 * wP, 0.2, 1);
          // roce lateral: golpea quien se estaba echando encima del otro (el que más deprisa cerraba el hueco)
          if (t.hitCD <= 0) { mine = G.lx * dir >= -t.lat * gs * dir; G.v *= 1 - (mine ? 0.1 : 0.04) * (1 - rm); onHit('side', 0.4 + G.v / 200, G.s + ds * 0.5, G.x + dir * car.W / 2, mine); }
        } else if (ds > 0) {
          const dv = G.v - t.v, rm = car.ram;
          if (dv > 0) {
            // choque por alcance: se conserva la cantidad de movimiento y rebota una parte (REST); un vehículo ligero
            // contra uno pesado se queda casi a su velocidad, y uno pesado apenas nota al que se lleva por delante
            const pm = car.mass * G.v + mT * t.v, M = car.mass + mT;
            G.v = Math.max(0, (pm - mT * REST * dv) / M); t.v = (pm + car.mass * REST * dv) / M + 0.6;
            // el embestido se aparta al carril de al lado
            if (rm > 0.2 && !t.ghost) { const sd = dx >= 0 ? 1 : -1, nl = t.lane + sd >= 0 && t.lane + sd < LANES ? t.lane + sd : t.lane - sd; t.tl = nl; t.blink = 0; t.kick = (nl > t.lane ? 1 : -1) * 4 * rm; }
          }
          G.s = t.s - hl - 0.02;
          // alcance: golpea el jugador, salvo que el otro se le acabe de cruzar delante (cambio de carril o la patrulla cerrándole el paso)
          mine = !(Math.abs(t.lat) > 0.5 && -t.lat * gs * (Math.sign(dx) || 1) > 0) && !(t.cop && t.act > 0);
          if (t.hitCD <= 0) onHit('rear', dv / 35, G.s + car.L / 2, G.x + dx * 0.5, mine);
        } else {
          // le alcanzan a él por detrás: nunca es un toque suyo
          const dv = t.v - G.v;
          if (dv > 0) { const pm = car.mass * G.v + mT * t.v, M = car.mass + mT; G.v = (pm + mT * REST * dv) / M + 0.4; t.v = Math.max(0, (pm - car.mass * REST * dv) / M); }
          t.s = G.s - hl - 0.02; mine = false;
          if (t.hitCD <= 0) onHit('rear', 0.35, G.s - car.L / 2, G.x + dx * 0.5, false);
        }
        // furgón blindado (ficha: loot): cada golpe que da a un coche del tráfico —no a un rival ni a la patrulla— le hace soltar monedas
        if (t.hitCD <= 0 && mine && !t.rival && def.loot && playing) { G.coinsRun += def.loot; sound.coin(); side(tr('¡SALTAN MONEDAS!\n+{n}', { n: def.loot }), 'good'); }
        t.hitCD = 0.9;
        if (t.rival) rivalHit(t, ds > 0 && pX / hw >= pS / hl);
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
    G.draft = damp(G.draft, clamp(draft, 0, 1) * smooth(22, 42, G.v), 2.5, h);
    G.draftCD -= h; G.draftT = G.draft > 0.4 ? G.draftT + h : 0;
    if (playing && G.draftT > 0.8 && G.draftCD <= 0 && G.noteT <= 0) { G.draftCD = 14; side(tr('REBUFO\nEl aire frena menos'), 'good'); }
    // monedas
    for (let i = coins.length - 1; i >= 0; i--) {
      const cn = coins[i];
      if (cn.s < G.s - 30) { coins.splice(i, 1); continue; }
      if (Math.abs(cn.s - G.s) < 2.6 && Math.abs(cn.x - G.x) < 1.45) { coins.splice(i, 1); G.coinsRun++; sound.coin(); }
    }
    spawnCoins();
    // tiempo y controles de paso
    if (playing && !G.street && !G.tt) {
      G.time -= h;
      if (G.time <= 0) { G.time = 0; G.state = 'timeup'; if (G.turboOn) sound.blowoff(); G.turboOn = false; toast(tr('¡TIEMPO AGOTADO!'), 'bad'); }
    }
    const st = Math.floor(G.s / STAGE_LEN), fin = G.s >= track.goal * STAGE_LEN;
    if (G.myth && !fin && !done && !G.out) mythStep();
    if (rec && playing) rec.add(G.clock - G.lapT, G.s, G.x);
    if ((G.myth ? fin : st > G.stage) && !done && !G.out) {
      sound.chime();
      if (fin) {       // meta: misión cumplida
        G.state = 'done'; if (G.turboOn) sound.blowoff(); G.turboOn = false; toast(tr('¡META!'), 'good');
        if (G.street) raceCross();
      } else {
        G.stage = st; const b = RULES.bonusTime(G.mis); if (!G.tt) G.time += b;
        if (G.state === 'timeup') G.state = 'play';
        announce(st, G.tt || G.road ? tr('CONTROL · {t}\n', { t: fmtTime(G.clock) }) : tr('CONTROL · +{n} s\n', { n: b }));
      }
    }
    if (done && (G.doneT += h) > 2.4) finish(true);
    if (G.state === 'timeup' && (G.v < 0.4 || (G.out && (G.doneT += h) > 2.6))) finish(false);
  }
  G.tun = damp(G.tun, track.ft[Math.floor((G.s - 4) / SEG)] === 1 ? 1 : 0, 7, h);
  hapticStep();
  // por el arcén, con mal tiempo, la rueda levanta barro contra la pantalla
  if (G.rumble && moving && G.v > 12) {
    G.mudT -= h;
    const e = world.env, sf = track.surf, bad = Math.max(e.wet, e.dust, e.snow, sf && sf.mud ? 0.6 : 0) * (1 - G.tun);
    if (G.mudT <= 0 && bad > 0.3) { G.mudT = 0.3; weather.splash('m', 3, Math.sign(G.x), sf ? sf.mud : undefined); }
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
      for (const o of rivals) if (o.on && o.s > t.s && Math.abs(o.x - t.x) < 2.3 && o.s - t.s - (o.L + t.L) / 2 < lead) { lead = o.s - t.s - (o.L + t.L) / 2; leadV = o.v; }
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
        t.lc = (5 + rng() * 12) * (1 - 0.45 * G.rank / 21);
        const nl = t.lane + (rng() < 0.5 ? -1 : 1);
        if (nl >= 0 && nl < LANES) {
          let free = !(G.s > t.s - 12 && G.s < t.s + 45 && Math.abs(G.x - laneX(nl)) < 3) && !(G.s < t.s && t.s - G.s < 70 + G.v * 0.8);
          let mask = 1 << nl;
          for (const o of traffic) if (o !== t && o.on) {
            if ((o.lane === nl || o.tl === nl) && Math.abs(o.s - t.s) < 32) free = false;
            if (Math.abs(o.s - t.s) < 60) mask |= (1 << o.lane) | (1 << o.tl);
          }
          if (mask === ALL_LANES) free = false;
          for (const o of rivals) if (o.on && Math.abs(o.x - laneX(nl)) < 3 && o.s > t.s - 70 - o.v * 0.8 && o.s < t.s + 45) free = false;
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
    if (G.spawnT <= 0 && moving && !G.myth && !G.tt) {
      G.spawnT = 0.28;
      let n = 0; for (const t of traffic) if (t.on && !t.ghost) n++;
      if (n < clamp(Math.round(12 + (G.rank + G.stage) * 0.8), 12, 31)) spawnTraffic(G.s + 790, G.s + 880);
    }
    if (G.street) raceStep(h, playing);
  }
}

function finish(won) {
  $('rMisL').textContent = tr('Circuito'); $('bNextM').textContent = tr('SIGUIENTE CIRCUITO'); $('bAgain').textContent = tr('OTRA VEZ');
  for (const id of ['rBetL', 'rBet', 'rCopL', 'rCop']) $(id).hidden = true;
  $('bAgain').hidden = false;
  if (G.tt) { finishTT(); return; }
  if ((G.myth || G.road) && G.gm !== 'career') { finishFree(won); return; }
  if (G.myth) { finishMyth(won); return; }
  if (G.street) { finishStreet(won); return; }
  G.state = 'over';
  const kq = K(G.mis) + (G.rev ? '~r' : ''), opens = won && !wonAny(G.mis);
  const M = MISSIONS[G.mis], first = won && !save.won.includes(kq), next = nextOf(G.mis) >= 0;
  // estrellas: segundos que sobran en el reloj al cruzar la meta y toques; cada estrella nueva da monedas una sola vez
  const spare = Math.floor(G.time), stars = won ? starsFor(G.mis, spare, G.hits) : 0, had = save.stars[kq] || 0;
  let starCoins = 0; for (let k = had + 1; k <= stars; k++) starCoins += STARS.coins(G.mis, k);
  if (stars > had) save.stars[kq] = stars;
  save.bank += stars;      // las estrellas de cada circuito completado se guardan para comprar vehículos y mejoras
  ads.flush({ mission: G.mis, won, seconds: Math.round(G.clock) });
  const bonus = Math.floor(G.dist / 100 * RULES.coinPer100m) + (won ? RULES.reward(G.mis, first) : 0) + starCoins;
  const prev = save.times[kq], record = won && (!prev || G.clock < prev);
  save.coins += G.coinsRun + bonus;
  if (first) save.won.push(kq);
  if (record) save.times[kq] = Math.round(G.clock * 10) / 10;
  persist();
  $('oTitle').textContent = won ? tr('CIRCUITO COMPLETADO') : tr('TIEMPO AGOTADO');
  $('rMis').textContent = M.country + (G.rev ? ' · ' + tr('INVERTIDO') : '');
  $('rStageL').textContent = won ? tr('Tiempo de sobra') : tr('Ciudades');
  $('rStage').textContent = won ? `${spare} s` : tr('{a} · {b} de {c}', { a: stageOf(track.stage(G.stage)).name, b: G.stage + 1, c: MIS_STAGES });
  $('rTime').textContent = fmtTime(G.clock);
  $('rStars').innerHTML = starsHtml(stars); $('rStars').hidden = !won;
  $('rTop').textContent = Math.round(G.topV * 3.6) + ' km/h';
  $('rHits').textContent = G.hits; $('rCoins').textContent = fmt(G.coinsRun); $('rBonus').textContent = '+' + fmt(bonus);
  $('rBank').textContent = won ? tr('+{n} ★ · tienes {b}', { n: stars, b: fmt(save.bank) }) : '—';
  $('rBest').textContent = won
    ? (stars > had && stars > 1 ? tr('¡{n} ESTRELLAS! +{c} monedas · ', { n: stars, c: fmt(starCoins) }) : '') + (record ? tr('¡NUEVO MEJOR TIEMPO!') : tr('Mejor tiempo: {t}', { t: fmtTime(prev) }))
      + (opens && next ? '\n' + tr('Nuevo circuito: {c}', { c: MISSIONS[G.mis + 1].country }) : '') + (Math.max(stars, had) < 3 ? '\n' + starGoal(G.mis, Math.max(stars, had) + 1) : '')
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
// ¿toca la vista de la parada? Con el coche quieto en su puesto (también para quien conduce desde el volante)
const pitView = () => G.pit === 2 || G.pit === 3, camP = new THREE.Vector3();
function updateCamera(dt) {
  if (G.state === 'menu') {
    if (camera.near !== 0.4) camera.near = 0.4;
    const big = Math.max(0, P.H - 1.9), a = G.t * 0.22 + 2.5, r = Math.max(7.4, P.L * 0.95 + 2.6) + big * 1.1;      // los vehículos largos o altos, desde más lejos
    track.point(G.s, G.x, _o);
    const px = _o.x - world.ox, py = _o.y - world.oy, pz = _o.z - world.oz;
    const rx = Math.min(r, ROAD_HALF + RAIL_OFF - 0.6 - Math.abs(G.x));                 // de lado, sin salir de la calzada: el quitamiedos no tapa el vehículo
    camera.position.set(px + Math.sin(a) * rx, py + 1.75 + Math.sin(G.t * 0.13) * 0.25, pz + Math.cos(a) * r);
    camera.up.set(0, 1, 0); camera.lookAt(px, py - 1.15 + big * 0.85, pz);
    // pasos 1 y 2 (continente y país): el coche centrado y arriba, sobre las tarjetas · paso 3: a la izquierda, fuera del panel del garaje
    camera.fov = Math.min(baseFov, 64) + Math.min(18, (r - rx) * Math.abs(Math.sin(a)) * 4);     // vehículo largo visto de lado: más angular para que quepa
    if (mstep === 0) camera.setViewOffset(vw, vh, -vw * 0.27, -vh * 0.03, vw, vh); else if (mstep !== 3) camera.setViewOffset(vw, vh, 0, vh * 0.07, vw, vh); else camera.setViewOffset(vw, vh, vw * 0.2, -vh * 0.04, vw, vh);
    return;
  }
  if (camera.view) camera.clearViewOffset();
  const sp = clamp(G.v / P.vm, 0, 1.3), pv2 = pitView();
  G.pitCam = view === 1 ? (pv2 ? 1 : 0) : damp(G.pitCam, pv2 ? 1 : 0, 3.2, dt);
  if (view === 1 && !pv2) {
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
  G.camX = damp(G.camX, G.pit ? G.x - track.pitSide * 0.5 : G.x * 0.84, 7, dt);
  track.point(G.s - dist, G.camX, _o);
  const cy = _o.y + 2.1 + big * 0.95;
  G.camY = G.camY == null ? cy : damp(G.camY, cy, 10, dt);
  camFix.k = damp(camFix.k, 0, 5, dt);
  camera.position.set(_o.x + camFix.px * camFix.k - world.ox, G.camY - world.oy, _o.z + camFix.pz * camFix.k - world.oz);
  track.point(G.s + 17, G.x * (G.pit ? 0.92 : 0.7), _q);
  const ly = _q.y + 0.8; G.lookY = G.lookY == null ? ly : damp(G.lookY, ly, 8, dt);
  camT.set(_q.x + camFix.tx * camFix.k - world.ox, G.lookY - world.oy, _q.z + camFix.tz * camFix.k - world.oz);
  const sh = G.shake * 0.22 + sp * sp * sp * 0.03 + G.rumble * 0.03 + G.turboFx * 0.025;
  camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh;
  if (G.pitCam > 0.002) {
    // parada en boxes: la cámara pasa a un tres cuartos delantero desde el carril, con los garajes de fondo
    const k = G.pitCam * G.pitCam * (3 - 2 * G.pitCam), sd = track.pitSide;
    track.point(G.s + 4.6 + P.L * 0.45, G.x - sd * (3.1 + P.W * 0.9), _o); camP.set(_o.x - world.ox, _o.y + 1.5 + big * 0.7 - world.oy, _o.z - world.oz); camera.position.lerp(camP, k);
    track.point(G.s - 0.2, G.x + sd * 0.7, _o); camP.set(_o.x - world.ox, _o.y + 0.75 - world.oy, _o.z - world.oz); camT.lerp(camP, k);
  }
  camera.up.set(0, 1, 0); camera.lookAt(camT);
  camera.rotateZ(-G.steer * 0.022 * smooth(5, 40, G.v) + (Math.random() - 0.5) * G.shake * 0.02);
  camera.fov = Math.min(baseFov + 9 * sp * sp + 7 * G.turboFx, 96); camera.updateProjectionMatrix();
  if (pv2 && !$('pit').hidden) camera.setViewOffset(vw, vh, vw * 0.17, 0, vw, vh);      // con el panel abierto, el coche a la izquierda
}

// ───────── Dibujo por fotograma ─────────
const dummy = new THREE.Object3D();
function draw(dt) {
  world.update(G.s, G.t);
  const cnd = G.state === 'menu' ? 0 : G.cond | 0;      // condiciones a la carta: 1 noche · 2 niebla · 3 las dos
  world.env.mist = cnd & 2 ? 1 : Q.has('mist') ? +Q.get('mist') : 0;
  world.env.dark = G.state === 'menu' ? 0 : cnd & 1 ? 1 : G.myth ? (Q.has('dark') ? +Q.get('dark') : 0) : G.street && !G.road ? 1 : Q.has('dark') ? +Q.get('dark') : darkAt(G.tod);      // la carrera callejera es siempre de noche
  world.env.at(G.s);
  const env = world.env, night = Math.max(env.night, G.tun, env.haze * 0.55);      // con niebla se circula con las luces puestas
  const lensOn = G.state === 'play' || G.state === 'countdown' || G.state === 'timeup' || G.state === 'done' || G.state === 'paused';
  // El coche gira sobre el eje delantero: el morro entra en la curva y la zaga se desplaza hacia fuera.
  const piv = P.L * 0.27 * Math.sin(G.yaw), running = G.state !== 'menu', inside = running && view === 1 && !pitView();
  cockpit.update(inside, G.steer, G.v, clamp(G.rpm, 0, 1), night);
  place(pShadow, G.s, G.x - piv, G.yaw, 0, 0); pShadow.position.y += 0.05;
  place(pc, G.s, G.x - piv, G.yaw, G.roll, G.pitch);
  // boxes: el equipo en su puesto y, durante el cambio de ruedas, el coche subido en los gatos
  if (crew.car) { place(crew.g, G.crewS, G.crewX); const up = crew.frame(G.crewT, G.t); if (G.pit === 3) pc.position.y += up * PIT.lift; }
  if (G.crew2) { place(crew2.g, G.crew2.crewS, G.crew2.crewX); G.crew2.up = crew2.frame(G.crew2.crewT, G.t + 0.3); }
  if (P.hover) pc.position.y += P.hover + Math.sin(G.t * 2.3) * 0.045 + Math.sin(G.t * 5.1) * 0.012;      // el volador flota; su sombra sigue en el suelo
  if (P.def.hop && pWheels.length > P.front) {      // suspensión que bota: el morro y la zaga suben y caen a contratiempo; las ruedas siguen en el suelo
    const k = P.def.hop * (1 - 0.8 * smooth(3, 45, G.v)), u = (running ? G.t : performance.now() / 1000) * 2.1, f0 = u - Math.floor(u), f1 = u + 0.5 - Math.floor(u + 0.5);
    const yF = k * 0.2 * 4 * f0 * (1 - f0), yR = k * 0.075 * 4 * f1 * (1 - f1), zf = pWheels[0].position.z, th = (yF - yR) / (pWheels[P.front].position.z - zf);
    pc.rotateX(th); pc.position.y += yF + zf * th;
    for (let i = 0; i < pWheels.length; i++) pWheels[i].position.y = pWheels[i].userData.y0 - (i < P.front ? yF : yR);
  }
  for (let i = 0; i < pWheels.length; i++) { pWheels[i].rotation.x = -G.spin; pWheels[i].rotation.y = i < P.front ? -G.steer * P.steerK : 0; }
  if (P.def.drift) {      // coche de derrape: caída de ruedas, contravolante y humo de las traseras cuando va cruzado
    const sl = running ? G.slide || 0 : 0;
    for (let i = 0; i < pWheels.length; i++) { const w = pWheels[i]; w.rotation.order = 'YZX'; w.rotation.z = Math.sign(w.position.x) * 0.12; if (i < P.front) w.rotation.y += sl * 0.85; }
    if (running && dt > 0 && G.v > 12 && Math.abs(sl) > 0.13 && Math.random() < dt * 28) tyreSmoke();
  }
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
  drawGhost(dt);
  // rivales y patrulla de la carrera callejera
  for (const r of rivals) {
    const vis = r.on && r.s > G.s - 170 && r.s < G.s + 760;
    r.g.visible = r.sh.visible = vis; if (!vis) continue;
    const rp = r.L * 0.27 * Math.sin(r.yaw);
    place(r.sh, r.s, r.x - rp, r.yaw, 0, 0); r.sh.position.y += 0.05;
    place(r.g, r.s, r.x - rp, r.yaw, r.roll, 0);
    if (r.hover) r.g.position.y += r.hover + Math.sin(G.t * 2.3 + r.off * 9) * 0.045;
    if (r === G.crew2 && r.pit === 3) r.g.position.y += r.up * PIT.lift;
    for (let i = 0; i < r.wheels.length; i++) { r.wheels[i].rotation.x = -r.spin; r.wheels[i].rotation.y = i < r.front ? -r.steer * r.steerK : 0; }
    if (r.kind === 'bike' && r.front > 1) for (let i = 0; i < r.front; i++) r.wheels[i].position.y = r.wheels[i].userData.y0 + r.wheels[i].position.x * Math.tan(r.roll);
    r.mats[0].emissiveIntensity = night * 0.1; if (r.mats[2]) r.mats[2].emissiveIntensity = night * 0.1;
    r.flash.visible = r.turboFx > 0.05; if (r.flash.visible) r.flash.scale.setScalar((0.9 + Math.random() * 0.5) * r.turboFx * 1.5);
    const lit = !r.gone;      // la patrulla que abandona apaga las balizas
    for (const q of r.beacons) {
      const fixed = q.ph > 1, on = lit && (fixed || q.ph === bph);
      q.lens.material.color.copy(q.col).multiplyScalar(fixed ? 1.2 : on ? 2.6 : 0.14);
      q.halo.visible = on;
      if (on) q.halo.scale.setScalar(q.k * (fixed ? 0.7 : 1) * (1 + night * 0.6));
    }
    if (tn < 78) for (const sd of [-1, 1]) {
      dummy.position.set(sd * r.tailX, r.tailY, r.L / 2 + 0.06).applyQuaternion(r.g.quaternion).add(r.g.position);
      tp[tn * 3] = dummy.position.x; tp[tn * 3 + 1] = dummy.position.y; tp[tn * 3 + 2] = dummy.position.z; tn++;
    }
  }
  tailGeo.setDrawRange(0, tn); tailGeo.attributes.position.needsUpdate = true;
  tailMat.opacity = clamp(night * 1.1, 0, 0.9); tailPts.visible = night > 0.05;
  // rociones tras las ruedas con el firme mojado, nevado o polvoriento
  const sf = track.surf, slick = Math.max(env.wet, env.snow * 0.8, env.dust * 0.8, sf ? sf.loose : 0) * (1 - G.tun);      // en tierra, arcilla, hielo y nieve las ruedas levantan nube siempre
  if (sf && sf.trail != null) trailCol.setHex(sf.trail);
  if (slick > 0.25 && dt > 0) {
    const emit = (s, x, v, rate) => {
      if (v < 8 || Math.random() > dt * rate * Math.min(1, v / 40)) return;
      track.point(s, x + (Math.random() - 0.5) * 1.4, _o);
      const k = v * 0.3;
      weather.puff(_o.x, _o.y + 0.25, _o.z, Math.sin(_o.h) * k + (Math.random() - 0.5) * 2, 1.6 + Math.random() * 1.6, -Math.cos(_o.h) * k + (Math.random() - 0.5) * 2);
    };
    if (P.kind !== 'fly') emit(G.s - P.L / 2 - 0.4, G.x, G.v, 34 * slick);
    for (const t of cars) if (t.on && !t.ghost && t.s > G.s - 15 && t.s < G.s + 190 && !t.hover) emit(t.s - t.L / 2 - 0.4, t.x, t.v, 16 * slick);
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
    trail: track.surf && track.surf.trail != null ? trailCol : null, env, s: G.s, x: G.x, camX: G.camX, cars, brake: G.braking, tail: P.kind === 'fly' ? 0 : 1, lamp: world.lampU ? world.lampU.uLamp.value : undefined });
  if (post) {
    // el aspecto de la imagen sigue a la luz de la escena: limpia y con color de día, de película de noche; cálida sólo
    // si el sol o las farolas lo son, y fría sobre nieve y hielo
    const sc = env.sunColor, wSun = clamp(((sc.r - sc.b) / Math.max(sc.r, 0.001) - 0.25) / 0.45, 0, 1) ** 2 * (1 - 0.35 * env.cloudiness) * (1 - env.night);
    const white = track.surf && (track.surf.id === 'ice' || track.surf.id === 'snow') ? 0.8 : 0;
    post.setScene(1 - Math.max(env.night, G.tun), Math.max(wSun * (1 - G.tun), 0.35 * env.night, 0.6 * G.tun), clamp(Math.max(env.snow * 1.8, (env.snowRoad || 0) * 1.8, white), 0, 1) * (1 - G.tun));
  }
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
  if (G.tt) { setText('hTime', `${Math.floor(G.clock / 60)}:${String(Math.floor(G.clock % 60)).padStart(2, '0')}`); $('hTime').classList.remove('low'); }
  else if (G.street) { setText('hTime', G.pos + '/' + nRace()); $('hTime').classList.toggle('low', G.limit > 0 && G.limit < 10); }
  else { setText('hTime', G.time < 10 ? dec(G.time.toFixed(1)) : Math.ceil(G.time)); $('hTime').classList.toggle('low', G.time < 10); }
  // diferencia con el fantasma en este punto del circuito
  const gp = G.tt && gh.data && gh.gap != null ? Math.round(gh.gap * 10) / 10 : null, gs = gp == null ? '' : (gp < 0 ? '−' : gp > 0 ? '+' : '') + dec(Math.abs(gp).toFixed(1)) + ' s';
  if (hudCache.gap !== gs) { hudCache.gap = gs; const el = $('hGap'); el.hidden = !gs; el.className = gp < 0 ? 'good' : gp > 0 ? 'bad' : ''; $('hGapV').textContent = gs; }
  const fk = track.fork, fs = fk && !fk.side ? fk.a * SEG - G.s : 1e9, showF = fs < 900;      // aviso de bifurcación
  if (hudCache.fork !== showF) { hudCache.fork = showF; $('fork').hidden = !showF; }
  if (showF) { setText('fkL', '◀ ' + stageOf(fk.left).name); setText('fkR', stageOf(fk.right).name + ' ▶'); setText('fkD', fs > 40 ? tr('BIFURCACIÓN A {n} m', { n: Math.ceil(fs / 50) * 50 }) : tr('ELIGE LADO'));
    const sd = G.x < 0 ? 'l' : 'r'; if (hudCache.fkS !== sd) { hudCache.fkS = sd; $('fork').dataset.side = sd; } }
  const cur = G.myth ? (track.laps > 1 ? tr('VUELTA {a}/{b}', { a: G.lap, b: track.laps }) : MISSIONS[G.mis].country) : stageOf(track.stage(G.stage)).name;
  setText('hRoad', G.myth ? '' : roadOf(cur)[0]);
  const hits = G.hits === 1 ? tr('1 toque') : tr('{n} toques', { n: G.hits });
  if (G.street) hudRace(cur, hits);
  else { setText('hStage', `${cur} · ${Math.min(G.stage, MIS_STAGES - 1) + 1}/${MIS_STAGES}`); setText('hDist', dec((G.dist / 1000).toFixed(2)) + ' km · ' + hits); }
  setText('hCoins', fmt(G.coinsRun));
  setText('hGear', P.def.ev ? 'D' : G.street ? tr('M{n}', { n: G.gear }) : ord(G.gear));      // en carrera, sin ordinal: no se confunde con el puesto
  setText('hTurbo', Math.round(G.turbo * 100) + (LANG === 'en' ? '%' : ' %'));
  $('hProg').style.width = ((G.street ? clamp(G.s / (track.goal * STAGE_LEN), 0, 1) : (G.s % STAGE_LEN) / STAGE_LEN) * 100).toFixed(1) + '%';
  $('hRpm').style.width = (clamp(G.rpm, 0, 1) * 100).toFixed(0) + '%';
  const bt = $('bTurbo'); bt.style.setProperty('--p', (G.turbo * 100).toFixed(1));
  bt.classList.toggle('ready', G.turbo >= RULES.turboMin && !G.turboOn); bt.classList.toggle('on', G.turboOn);
  const cue = G.cue && (!G.pit || (G.pitMan && !G.pitIn)) && G.state === 'play'; if (hudCache.cue !== cue) { hudCache.cue = cue; $('bBrake').classList.toggle('cue', cue); }
  if (G.strat) {
    // gasolina en vueltas que quedan en el depósito; neumáticos: compuesto y lo que les queda
    const lapKm = track.plan.len / 1000, fl = G.fuel / (lapKm * fuelRate()), ty = Math.round(clamp(1 - G.wear, 0, 1) * 100);
    setText('hFuel', dec(fl.toFixed(1)) + ' ' + tr('v')); setText('hTyre', tr(PRO.tyres[G.tyre].name).slice(0, 3) + ' ' + ty + (LANG === 'en' ? '%' : ' %'));
    const st = (fl < 1.5 ? 1 : 0) + (ty < 25 ? 2 : 0) + (G.pitReq ? 4 : 0) + (G.pit || G.lap >= track.laps ? 8 : 0);
    if (hudCache.strat !== st) { hudCache.strat = st; $('hFuel').parentNode.classList.toggle('low', !!(st & 1)); $('hTyre').parentNode.classList.toggle('low', !!(st & 2)); $('bPit').classList.toggle('on', !!(st & 4)); $('bPit').disabled = !!(st & 8); }
    if (G.pit && G.pitOk) {
      // franja de la parada: qué se va a hacer y, con el coche parado, qué se está haciendo y cuánto falta
      const S = G.pitSel, o = G.pitO, pc2 = (v) => Math.round(v / fuelCap() * 100) + (LANG === 'en' ? '%' : ' %'), t = G.pit === 3 ? G.pitT0 - G.pitT : -1;
      const ttl = G.pit !== 3 ? tr('EQUIPO PREPARADO') : t < o.pen ? tr('SANCIÓN: {n} s', { n: Math.ceil(o.pen - t) }) : G.pitT < o.post ? tr('¡LISTO!') : o.ty && crew.W.length && o.fu > 0 && t < o.pen + o.pre + Math.min(o.ty, o.fu) ? tr('RUEDAS Y GASOLINA') : o.fu > 0 && t < o.pen + o.pre + o.fu ? tr('REPOSTANDO') : o.ty && crew.W.length && t < o.pen + o.pre + o.ty ? tr('CAMBIANDO RUEDAS') : tr('REVISIÓN');
      const sub = tr('GASOLINA') + ' ' + (G.pit === 3 && o.fu > 0 ? pc2(G.fuel) + ' → ' : '') + pc2(G.pit === 3 ? G.pitF1 : Math.max(G.fuel, S.fuel * fuelCap())) + ' · ' + (S.change ? tr(PRO.tyres[S.tyre].name) : tr('NO CAMBIAR'));
      if (hudCache.pitS !== ttl + sub) { hudCache.pitS = ttl + sub; $('pitSt').textContent = ttl; $('pitSi').textContent = sub; }
      $('pitBar').style.width = (G.pit === 3 ? clamp(1 - G.pitT / G.pitT0, 0, 1) * 100 : 0).toFixed(0) + '%';
    }
  }
  $('tilt').hidden = !input.tiltSeen;
  $('tiltDot').style.transform = `translateX(${(G.steer * 56).toFixed(1)}px)`;
}

// Marcador de la carrera callejera: lo que queda hasta la meta, distancia al rival de delante (o al de detrás si se va
// primero), marcas de los rivales en la barra de progreso, alerta policial y patrulla
function hudRace(city, hits) {
  const goal = track.goal * STAGE_LEN, marks = $('hRiv').children;
  setText('hStage', `${city} · ${dec((clamp(goal - G.s, 0, goal) / 1000).toFixed(1))} km`);
  let up = 1e9, dn = 1e9, k = 0;
  for (const r of rivals) {
    const mk = marks[k++], d = r.s - G.s;
    if (!mk) break;
    const cls = r.cop ? 'cop' : r.ahead ? '' : 'b'; if (mk.className !== cls) mk.className = cls;
    mk.hidden = false; mk.style.left = (clamp(r.s / goal, 0, 1) * 100).toFixed(1) + '%';
    if (r.cop || r.fin) continue;
    if (d > 0) up = Math.min(up, d); else dn = Math.min(dn, -d);
  }
  for (; k < marks.length; k++) marks[k].hidden = true;
  const m = (d) => Math.max(1, Math.round(d));
  if (G.tt) {
    setText('hDist', fmtTime(G.clock - G.lapT) + (G.bestLap ? ' · ' + tr('mejor {t}', { t: fmtTime(G.bestLap) }) : ''));
    for (const mk of marks) mk.hidden = true;
    if (gh.live && marks[0]) { const mk = marks[0]; if (mk.className !== 'gh') mk.className = 'gh'; mk.hidden = false; mk.style.left = (clamp(gh.s / goal, 0, 1) * 100).toFixed(1) + '%'; }      // el fantasma, en la barra de progreso
    return;
  }
  setText('hDist', (G.limit > 0 ? tr('META CERRADA EN {n} s', { n: Math.ceil(G.limit) }) : up < 1e9 ? tr('DELANTE A {n} m', { n: m(up) }) : dn < 1e9 ? tr('DETRÁS A {n} m', { n: m(dn) }) : tr('EN CABEZA')) + ' · ' + hits);
  // alerta: un segmento por toque; con la patrulla en marcha, parpadea
  const c = G.cop, heat = c ? 'cop' : String(G.heat);
  if (hudCache.heat !== heat) { hudCache.heat = heat; const el = $('hHeat'); el.className = c ? 'cop' : ''; for (let i = 0; i < el.children.length; i++) el.children[i].className = !c && i < G.heat ? 'on' : ''; }
  if (hudCache.cop !== !!c) { hudCache.cop = !!c; $('cop').hidden = !c; }
  const flash = !!c && Math.abs(c.s - G.s) < RACE.copFlash && quality !== 2 && G.state !== 'paused';      // en AHORRO, sin destello
  if (hudCache.copFx !== flash) { hudCache.copFx = flash; $('copFx').hidden = !flash; }
  if (c) { setText('copD', tr('POLICÍA · {n} m', { n: Math.round(Math.abs(G.s - c.s)) })); $('copB').style.width = (G.bust / RACE.bustTime * 100).toFixed(0) + '%'; }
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
    rain: run ? world.env.rain : 0, tunnel: run ? G.tun : 0, brake: run && G.braking ? 1 : 0, gear: G.gear, music: G.state === 'menu' });
  // sirena de la patrulla: más fuerte cuanto más cerca
  if (G.street) sound.siren(G.cop && run ? clamp(1.15 - Math.abs(G.cop.s - G.s) / 260, 0.12, 1) : 0);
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
// El menú va en tres pasos: 1) continente, 2) país (o ciudad, en carrera callejera) y 3) vehículo (secciones, mejoras y JUGAR).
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
  while (f > min && el.scrollWidth > el.clientWidth) el.style.fontSize = (f -= 1) + 'px';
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
// ── Menú «parrilla» ──
// Pantallas (mstep): 0 INICIO · 1 CORRER o TORNEOS (disciplina, pista o copa, formato y reglas) · 3 PARRILLA (vehículo
// para la carrera elegida) o GARAJE (garOnly: abierto desde INICIO, sin carrera) · 4 PROGRESO. El 2 equivale al 1.
// silueta del mapa (maps.js): [ancho, alto, trazado], con un margen para el trazo
const mapSvg = (m) => (m ? `<svg viewBox="-6 -6 ${m[0] + 12} ${m[1] + 12}" aria-hidden="true"><path d="${m[2]}"/></svg>` : '<svg aria-hidden="true"></svg>');
// dibujo en planta de un circuito mítico, a partir de su trazado
const trackMaps = {}, trackMap = (m) => trackMaps[m] || (trackMaps[m] = outline(MISSIONS[m].race, 100));
let cont = MISSIONS[mis].cont;      // continente a la vista
const cIdx = (id) => CONTINENTS.findIndex((c) => c.id === id);
const LANDS = CONTINENTS.map((c, i) => i).filter((i) => !CONTINENTS[i].myth && CONTINENTS[i].n), MI = cIdx('mi'), SPEC = ['ka', 'ov', 'ti', 'hi'].map(cIdx);
let land = LANDS.includes(cont) ? cont : LANDS[0];      // último continente de países que se ha visto
let garOnly = false, runGm = gm === 'tour' ? 'career' : gm;      // runGm: formato al que vuelve CORRER al salir de TORNEOS
// Disciplinas del carrusel de CORRER: los grupos de pistas que abarca cada una (conts). La callejera es la trayectoria
// en modo «street». En TORNEOS las copas se reparten en tres grupos.
const DISC = [{ id: 'paises', name: 'PAÍSES', conts: LANDS }, { id: 'calle', name: 'CALLEJERAS', conts: LANDS, street: true }, { id: 'miticos', name: 'MÍTICOS', conts: [MI] },
  { id: 'karting', name: 'KARTING', conts: [SPEC[0]], isNew: true }, { id: 'ovalos', name: 'ÓVALOS', conts: [SPEC[1]], isNew: true },
  { id: 'tierra', name: 'TIERRA', conts: [SPEC[2]], isNew: true }, { id: 'hielo', name: 'HIELO Y NIEVE', conts: [SPEC[3]], isNew: true }];
const TDISC = [{ id: 'paises', name: 'PAÍSES', conts: LANDS }, { id: 'miticos', name: 'MÍTICOS', conts: [MI] }, { id: 'esp', img: 'tierra', name: 'ESPECIALIDADES', conts: SPEC, isNew: true }];
const discs = () => (gm === 'tour' ? TDISC : DISC);
const discNow = () => { const L = discs(), my = CONTINENTS[cont].myth; return L.find((d) => d.conts.includes(cont) && (my || gm === 'tour' || !!d.street === isStreet())) || L[0]; };
const discMis = (d) => MISSIONS.map((M, m) => m).filter((m) => d.conts.includes(MISSIONS[m].cont));
// copas a la vista con el grupo c: las de su continente o, en las especialidades, las cuatro juntas
const cupsAt = (c) => (SPEC.includes(c) ? CUPS.map((q, i) => i).filter((i) => SPEC.includes(CUPS[i].cont)) : cupsOf(c));
// ciudad de la carrera callejera del país m (la última de su circuito) y texto de su mejor puesto
const cityOf = (m) => MISSIONS[m].cities[MIS_STAGES - 1];
const bestPos = (m) => (save.street[K(m)] ? tr('Mejor puesto: {p}', { p: posOrd(save.street[K(m)]) + ' ' + tr('de {n}', { n: RACE.rivals + 1 }) }) : tr('Sin puesto aún'));
const contRange = (c) => { const C = CONTINENTS[c], r = []; for (let m = C.from; m < C.from + C.n; m++) r.push(m); return r; };
// Carrusel de disciplinas: una tarjeta con foto por disciplina; la elegida, más grande y centrada. Se elige tocando
// una tarjeta o deslizando la fila (al parar, se queda con la del centro).
let dKey = '';
function buildDisc() {
  const key = gm === 'tour' ? 't' : 'r'; if (key === dKey) return;
  dKey = key; const box = $('dCards'); box.innerHTML = ''; $('dDots').innerHTML = '';
  discs().forEach((d, n) => {
    const b = document.createElement('button'); b.className = 'dcard'; b.dataset.d = n;
    b.innerHTML = `<span class="im" style="background-image:url(img/disc-${d.img || d.id}.jpg)"></span>${d.isNew ? `<span class="nw">${tr('NUEVO')}</span>` : ''}<span class="tx"><b>${tr(d.name)}</b><small></small></span><i></i>`;
    b.onclick = () => pickDisc(n); box.appendChild(b); $('dDots').appendChild(document.createElement('i'));
  });
}
function renderDisc() {
  buildDisc();
  const L = discs(), cur = L.indexOf(discNow()), tour = gm === 'tour';
  [...$('dCards').children].forEach((b, n) => {
    const d = L[n], ms = discMis(d), my = CONTINENTS[d.conts[0]].myth; let txt, k = 0;
    if (tour) { const Q = CUPS.filter((q) => d.conts.includes(q.cont)); txt = save.tour && Q.some((q) => q.id === save.tour.cup) ? tr('Torneo en curso') : tr('{n} torneos', { n: Q.length }); k = Q.filter((q) => save.cups[q.id]).length / Q.length; }
    else if (d.street) { const w = ms.filter((m) => save.street[K(m)] === 1).length; txt = w ? tr('{a}/{b} victorias', { a: w, b: ms.length }) : tr('{n} ciudades', { n: ms.length }); k = w / ms.length; }
    else if (gm === 'tt') { const w = ms.filter((m) => save.tt[K(m)] || save.tt[K(m) + '~r']).length; txt = tr('{a}/{b} marcas', { a: w, b: ms.length }); k = w / ms.length; }
    else if (gm === 'career') { const w = ms.filter(wonAny).length; let st = 0; for (const m of ms) st += (save.stars[K(m)] || 0) + (save.stars[K(m) + '~r'] || 0); txt = `${tr(my ? '{a}/{b} circuitos' : '{a}/{b} países', { a: w, b: ms.length })}<span class="star">★</span>${st}`; k = w / ms.length; }
    else txt = tr(my ? '{n} circuitos' : '{n} países', { n: ms.length });
    b.className = 'dcard' + (n === cur ? ' sel' : ''); b.querySelector('small').innerHTML = txt; b.lastElementChild.style.width = k * 100 + '%';
  });
  [...$('dDots').children].forEach((i, n) => { i.className = n === cur ? 'on' : ''; });
}
let dQuiet = 0;      // hasta cuándo no se atiende al deslizamiento del carrusel (lo mueve el propio menú)
function centerDisc(smooth) {
  const b = $('dCards').querySelector('.sel'), box = $('dScroll'); if (!b) return;
  dQuiet = performance.now() + 500; box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
}
// continentes de los países (y de sus callejeras y torneos)
function renderChips() {
  const box = $('cChips'); box.hidden = discNow().conts !== LANDS; if (box.hidden) return;
  if (!box.children.length) for (const c of LANDS) { const b = document.createElement('button'); b.dataset.c = c; b.textContent = CONTINENTS[c].name; b.onclick = () => pickContinent(c); box.appendChild(b); }
  for (const b of box.children) b.className = +b.dataset.c === cont ? 'sel' : '';
}
// Tarjetas de las pistas del grupo a la vista (o de sus copas); se rehacen al cambiar de grupo
let cardsOf = -1;
function buildCards() {
  const key = gm === 'tour' ? 'tour' + (SPEC.includes(cont) ? 's' : cont) : cont;
  if (cardsOf === key) return;
  cardsOf = key; $('mCards').innerHTML = '';
  if (gm === 'tour') {      // torneo: una tarjeta por copa, con el dibujo de su primer circuito
    cupsAt(cont).forEach((i, n) => {
      const C = CUPS[i], m0 = misOf(C.races[0]), b = document.createElement('button'); b.className = 'mcard'; b.dataset.m = i;
      b.innerHTML = `${mapSvg(isMyth(m0) ? trackMap(m0) : COUNTRY_MAPS[C.races[0]])}<i>${String(n + 1).padStart(2, '0')}</i><b></b><small></small>`; b.onclick = () => pickCup(i);
      $('mCards').appendChild(b);
    });
    return;
  }
  for (const m of contRange(cont)) {
    const b = document.createElement('button'); b.className = 'mcard'; b.dataset.m = m;
    b.innerHTML = `${mapSvg(isMyth(m) ? trackMap(m) : COUNTRY_MAPS[MISSIONS[m].id])}<i>${String(MISSIONS[m].pos + 1).padStart(2, '0')}</i><b></b><small></small>`; b.onclick = () => pickMission(m);
    $('mCards').appendChild(b);
  }
}
// deja a la vista la tarjeta de la pista elegida
function showSel(smooth) {
  const b = $('mCards').querySelector('.sel'), box = $('mScroll');
  if (b) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
}
function renderMissions() {
  const C = CONTINENTS[cont], street = isStreet() && !C.myth, tour = gm === 'tour';
  for (const [id] of MODES) { const b = $('bGm_' + id); if (b) b.className = id === gm ? 'sel' : ''; }
  $('rTitle').textContent = tour ? tr('TORNEOS') : tr('CORRER'); $('gmRow').style.display = tour || street ? 'none' : '';      // la callejera es sólo de la trayectoria
  $('bTourNew').hidden = true; $('bToCar').firstElementChild.textContent = tr('A LA PARRILLA');
  renderDisc(); renderChips();
  buildCards(); $('mCities').style.fontSize = '';
  if (tour) { renderCups(); return; }
  if (street) {
    // carrera callejera: cada tarjeta es la ciudad final del país, con el mejor puesto conseguido en ella
    for (const b of $('mCards').children) {
      const m = +b.dataset.m, open = streetOpen(m), bp = save.street[K(m)];
      b.className = 'mcard' + (m === mis ? ' sel' : '') + (open ? '' : ' lock');
      b.children[2].textContent = cityOf(m).name;
      b.children[3].textContent = !open ? tr('BLOQUEADO') : bp ? tr('Mejor: {p}', { p: posOrd(bp) }) : MISSIONS[m].country;
    }
    const open = streetOpen(mis);
    $('mName').textContent = cityOf(mis).name;
    $('mCities').textContent = open ? tr('Sprint nocturno · {k} km · {n} rivales · sin límite de tiempo', { k: STAGE_LEN / 1000, n: RACE.rivals })
      : save.street[K(mis - 1)] === 1 ? tr('Bloqueado: completa el circuito de {c}', { c: MISSIONS[mis].country }) : tr('Bloqueado: gana en {c}', { c: cityOf(mis - 1).name });
    $('mGoal').textContent = tr('1.º: {a} monedas · podio: +{n} ★', { a: fmt(RACE.prize(mis, 1)), n: RACE.podiumStars });
    $('bToCar').disabled = !open;
    return;
  }
  for (const b of $('mCards').children) {
    const m = +b.dataset.m, M = MISSIONS[m], open = unlocked(m), bt = save.times[KR(m)];
    b.className = 'mcard' + (m === mis ? ' sel' : '') + (open ? '' : ' lock') + (M.race ? ' trk' : '');
    b.children[2].textContent = M.country;
    b.children[3].innerHTML = !open ? tr('BLOQUEADO') : gm === 'tt' ? (save.tt[KR(m)] ? fmtTime(save.tt[KR(m)]) : tr('Sin marca')) : gm === 'single' ? M.place || M.cities[isRev(m) ? 0 : M.cities.length - 1].name : `<span class="stars">${starsHtml(save.stars[KR(m)] || 0)}</span>${bt ? fmtTime(bt) : ''}`;
  }
  const ttGoal = () => tr('Sin rivales ni tráfico · ') + (save.tt[KR(mis)] ? tr('tu marca: {t}', { t: fmtTime(save.tt[KR(mis)]) }) : tr('Sin marca'));
  const M = MISSIONS[mis], open = unlocked(mis);
  $('mName').textContent = M.country;
  if (M.race) {
    // circuito mítico: dónde está, vueltas, distancia y rivales; estrellas y premio según el puesto
    const R = M.race, laps = lapsFor(mis), km = dec((laps * R.len / 1000).toFixed(1));
    $('mCities').textContent = open ? `${M.place} · ${R.loop === false ? tr('de punta a punta') : laps === 1 ? tr('1 vuelta') : tr('{n} vueltas', { n: laps })} · ${km} km${gm === 'tt' ? '' : ' · ' + tr('{n} rivales', { n: RACE.rivals })}`
      : tr('Bloqueado: acaba en el podio en {c}', { c: MISSIONS[mis - 1].country });
    $('mGoal').textContent = gm === 'tt' ? ttGoal() : gm === 'single' ? tr('1.º: {a} monedas', { a: fmt(Math.round(RACE.prize(mis, 1) * RACE.mythK * clamp(laps / (R.laps || 1), 0.5, 4) * (easy ? 1 : PRO.prizeK))) }) + (stratFor(mis) ? ' · ' + tr('con boxes, gasolina y neumáticos') : '')
      : tr('1.º ★★★ · podio ★★ · meta ★ · 1.º: {a} monedas', { a: fmt(Math.round(RACE.prize(mis, 1) * RACE.mythK)) });
    $('bToCar').disabled = !open; fitText($('mCities'), 9);
    return;
  }
  const names = M.cities.map((c, k) => c.name + (k === 1 && M.alt && !isRoad(mis) ? tr(' o ') + M.alt.name : ''));      // la carrera con rivales no tiene bifurcación
  $('mCities').textContent = open ? (isRev(mis) ? names.reverse() : names).join(' › ') : tr('Bloqueado: completa {c}', { c: MISSIONS[mis - 1].country });
  $('mGoal').textContent = gm === 'tt' ? ttGoal() : gm === 'single' ? tr('{k} km · {n} rivales · con tráfico', { k: MIS_STAGES * STAGE_LEN / 1000, n: RACE.rivals }) + ' · ' + tr('1.º: {a} monedas', { a: fmt(Math.round(RACE.prize(mis, 1) * RACE.mythK * (easy ? 1 : PRO.prizeK))) })
    : tr('★★ sobran {a} s · ★★★ {b} s, máx. {h} toques', { a: STARS.spare2(mis), b: STARS.spare3(mis), h: STARS.hits3 });
  $('bToCar').disabled = !open;
}
// Torneos (paso 2 en modo torneo): cada tarjeta, una copa; el pie dice sus circuitos y, si está en curso, cómo va
function renderCups() {
  const T = save.tour;
  for (const b of $('mCards').children) {
    const i = +b.dataset.m, C = CUPS[i], best = save.cups[C.id], on = T && T.cup === C.id;
    b.className = 'mcard' + (CONTINENTS[C.cont].myth ? ' trk' : '') + (i === cup ? ' sel' : '') + (cupOpen(C) ? '' : ' lock');
    b.children[2].textContent = tr(C.name);
    b.children[3].textContent = !cupOpen(C) ? tr('BLOQUEADO') : on ? tr('EN CURSO · {a}/{b}', { a: T.i + 1, b: C.races.length }) : best ? tr('Mejor: {p}', { p: posOrd(best) }) : tr('{n} carreras', { n: C.races.length });
  }
  const C = CUPS[cup], on = T && T.cup === C.id, nm = (id) => MISSIONS[misOf(id)].country;
  $('mName').textContent = tr(C.name);
  $('mCities').textContent = C.races.length > 5 ? tr('{n} carreras', { n: C.races.length }) + ': ' + nm(C.races[0]) + ' › … › ' + nm(C.races[C.races.length - 1]) : C.races.map(nm).join(' › '); fitText($('mCities'), 8);
  const my = on ? T.pts.filter((v, i) => i && v > T.pts[0]).length + 1 : 0;
  $('mGoal').textContent = !cupOpen(C) ? tr('Bloqueado: abre antes todos sus circuitos en la trayectoria') : on ? tr('En curso: carrera {a} de {b} · vas {p} con {n} puntos', { a: T.i + 1, b: C.races.length, p: posOrd(my), n: T.pts[0] })
    : T ? tr('Empezarlo abandona el torneo en curso ({c})', { c: tr(CUPS.find((q) => q.id === T.cup).name) }) : tr('Puntos por puesto: {p} · los mismos rivales en todas las carreras', { p: TOUR.points.join('-') });
  $('bToCar').disabled = !on && !cupOpen(C); $('bToCar').firstElementChild.textContent = on ? tr('CONTINUAR') : tr('A LA PARRILLA'); $('bTourNew').hidden = !on;
}
const tourMis = () => { const C = CUPS[cup], T = save.tour && save.tour.cup === C.id ? save.tour : null; return misOf(C.races[T ? Math.min(T.i, C.races.length - 1) : 0]); };
function pickCup(i) {
  if (i === cup) { $('bToCar').click(); return; }
  cup = i; cont = CUPS[i].cont; mis = tourMis(); save.mission = K(mis); persist(); toMenu(2);
}
// copa a la vista al entrar en un grupo: la que esté en curso, si es suya; si no, la primera
const cupFor = (c) => { const L = cupsAt(c), on = L.find((i) => save.tour && CUPS[i].id === save.tour.cup); return on != null ? on : L.includes(cup) ? cup : L[0]; };
// Siguiente carrera del torneo en curso, con el vehículo y el nivel con que se empezó
function launchTour() {
  const T = save.tour, C = CUPS.find((c) => c.id === T.cup);
  cup = CUPS.indexOf(C); cont = C.cont; mis = misOf(C.races[Math.min(T.i, C.races.length - 1)]); save.mission = K(mis); save.car = T.car; easy = save.easy = T.easy; persist(); startFlow(true);
}
// Cambio de formato (trayectoria, carrera única, contrarreloj) o entrada en TORNEOS: se queda en el grupo a la vista
// (en torneo, en el del torneo en curso si lo hay)
function setGm(g) {
  if (g === gm) return;
  gm = save.gm = g; cardsOf = -1; if (g !== 'tour') runGm = g;
  if (g === 'tour') { if (save.tour) cont = (CUPS.find((q) => q.id === save.tour.cup) || CUPS[cup]).cont; cup = cupFor(cont); mis = tourMis(); }
  if (!openNow(mis)) mis = CONTINENTS[cont].from;
  save.mission = K(mis); persist(); toMenu(1);
}
// Formato y reglas (cada botón pasa al valor siguiente): sentido, vueltas, conducción, condiciones y, con boxes, la
// gasolina, los neumáticos de salida y la entrada a boxes
const COND = ['DE SERIE', 'NOCHE', 'NIEBLA', 'NOCHE Y NIEBLA'];
function renderRaceOpts() {
  const box = $('optRow'), R = MISSIONS[mis].race, items = [], tour = gm === 'tour', street = isStreet() && !R;
  const loops = tour && CUPS[cup].races.some((id) => { const q = MISSIONS[misOf(id)].race; return q && q.loop !== false; });      // torneo con circuitos de vueltas
  if (!street && !tourOn() && (tour ? cupOpen(CUPS[cup]) : openNow(mis))) {
    if (!tour) items.push(['SENTIDO', tr(isRev(mis) ? 'INVERTIDO' : 'NORMAL'), () => setMode('circuit', !rev)]);
    if (gm !== 'career' && (tour ? loops : R && R.loop !== false)) {
      const opts = PRO.laps.filter((n) => !n || tour || (n !== (R.laps || 1) && n * R.len / 1000 <= PRO.maxKm));
      items.push(['VUELTAS', tour ? (save.laps ? String(save.laps) : tr('DE SERIE')) : String(lapsFor(mis)), () => { save.laps = opts[(opts.indexOf(save.laps) + 1) % opts.length]; }]);
    }
    items.push(['CONDUCCIÓN', tr(easy ? 'FÁCIL' : 'PRO'), () => { easy = save.easy = !easy; }]);
    items.push(['CONDICIONES', tr(COND[save.cond]), () => { save.cond = (save.cond + 1) % COND.length; }]);
    if (gm === 'tt') items.push(['FANTASMA', tr(save.ghost ? 'SÍ' : 'NO'), () => { save.ghost = !save.ghost; }]);
    if (tour ? loops && !easy && save.laps >= PRO.pitLaps : stratFor(mis)) {
      items.push(['GASOLINA', Math.round(PRO.fuel[save.fuel] * 100) + (LANG === 'en' ? '%' : ' %'), () => { save.fuel = (save.fuel + 1) % PRO.fuel.length; }]);
      items.push(['NEUMÁTICOS', tr(PRO.tyres[save.tyre].name), () => { save.tyre = (save.tyre + 1) % PRO.tyres.length; }]);
      items.push(['BOXES', tr(save.pitGuide ? 'ENTRADA GUIADA' : 'ENTRADA MANUAL'), () => { save.pitGuide = !save.pitGuide; }]);
    }
  }
  // la carrera callejera es siempre de noche: sólo se le puede añadir la niebla
  if (street && openNow(mis)) items.push(['CONDICIONES', tr(save.cond & 2 ? 'NIEBLA' : 'DE SERIE'), () => { save.cond ^= 2; }]);
  box.hidden = !items.length; box.innerHTML = '';
  for (const [label, val, fn] of items) { const b = document.createElement('button'); b.innerHTML = `<small>${tr(label)}</small><b>${val}</b>`; b.onclick = () => { fn(); persist(); renderGarage(); }; box.appendChild(b); }
}
// primera pista del grupo c que quede por completar (o la última abierta)
const firstTodo = (c) => {
  const L = contRange(c), done = (m) => (isStreet() && !isMyth(m) ? save.street[K(m)] === 1 : save.won.includes(KR(m)));
  let m = L.find((q) => openNow(q) && !done(q));
  if (m == null) m = [...L].reverse().find(openNow);
  return m == null ? L[0] : m;
};
// Elegir disciplina: se entra en su grupo (en los países, en el último continente visto), con la primera pista por completar
function pickDisc(n) {
  const d = discs()[n]; if (!d) return;
  if (d === discNow()) { centerDisc(true); return; }
  if (gm === 'tour') {
    const on = save.tour && CUPS.find((q) => q.id === save.tour.cup);
    cont = on && d.conts.includes(on.cont) ? on.cont : d.conts.includes(land) ? land : d.conts[0]; cup = cupFor(cont); mis = tourMis();
  } else {
    if (d.street) { gm = save.gm = runGm = 'career'; mode = save.mode = 'street'; } else if (mode === 'street') mode = save.mode = 'circuit';
    cont = d.conts.includes(land) ? land : d.conts[0]; mis = firstTodo(cont);
  }
  cardsOf = -1; save.mission = K(mis); persist(); ads.assign(mis, MISSIONS[mis]); toMenu(1);
}
function pickContinent(c) {
  if (gm === 'tour') { cont = c; cup = cupFor(c); mis = tourMis(); save.mission = K(mis); persist(); ads.assign(mis, MISSIONS[mis]); toMenu(1); return; }
  if (c !== cont || MISSIONS[mis].cont !== c) { cont = c; mis = firstTodo(c); save.mission = K(mis); persist(); ads.assign(mis, MISSIONS[mis]); }
  toMenu(1);
}
function pickMission(m) {
  if (m === mis) { if (openNow(m)) goStep(3); return; }      // segundo toque en el país elegido: adelante
  mis = m; cont = MISSIONS[m].cont; save.mission = K(mis); persist(); ads.assign(mis, MISSIONS[mis]); toMenu(1);
}
// Cambio de modo (circuito o carrera callejera): el fondo del menú pasa a ser el trazado de ese modo
// y de sentido (rv: circuito invertido; la carrera callejera no lo tiene)
function setMode(md, rv = false) {
  md = md === 'street' ? 'street' : 'circuit'; rv = md === 'circuit' && !!rv;
  if (md === mode && rv === rev) return;
  rev = save.rev = rv; mode = save.mode = md; if (!openNow(mis)) { mis = CONTINENTS[cont].from; save.mission = K(mis); } persist(); toMenu(mstep === 3 ? 2 : mstep);
}
// Apuesta de la carrera callejera: botones de RACE.bets, hasta donde llegue el saldo
function renderBets(show) {
  $('betRow').hidden = !show; if (!show) return;
  const box = $('betBtns'), cur = betNow(); box.innerHTML = '';
  for (const v of RACE.bets) {
    const b = document.createElement('button'); b.textContent = fmt(v); b.className = v === cur ? 'sel' : ''; b.disabled = v > save.coins;
    b.onclick = () => { save.bet = v; persist(); renderBets(true); };
    box.appendChild(b);
  }
}
// INICIO: CONTINUAR lleva en un toque a la parrilla de la siguiente carrera de la trayectoria (o a la del torneo en curso)
const nextCareer = () => {
  const todo = (m) => unlocked(m) && !save.won.includes(K(m));
  if (runGm === 'career' && todo(mis)) return mis;      // la que se tenía a medias en la trayectoria
  const m = MISSIONS.findIndex((M, q) => todo(q));
  return m < 0 ? mis : m;
};
const tourCup = () => (save.tour ? CUPS.find((q) => q.id === save.tour.cup) : null);
function goNext() {
  if (tourCup()) { gm = save.gm = 'tour'; launchTour(); return; }
  const m = nextCareer();
  gm = save.gm = runGm = 'career'; mode = save.mode = 'circuit'; rev = save.rev = false; cardsOf = -1;
  mis = m; save.mission = K(mis); persist(); ads.assign(mis, MISSIONS[mis]); toMenu(3);
}
const sumOf = (o) => Object.values(o).reduce((a, v) => a + (+v || 0), 0);
function renderHome() {
  const T = tourCup(), def = CARS[idx], p2 = (n) => String(n).padStart(2, '0');
  if (T) {
    const i = Math.min(save.tour.i, T.races.length - 1);
    $('iGoK').textContent = tr('TORNEO EN CURSO · CARRERA {a} DE {b}', { a: i + 1, b: T.races.length }); $('iGoS').textContent = tr(T.name) + ' · ' + MISSIONS[misOf(T.races[i])].country; $('iNum').textContent = p2(i + 1);
  } else {
    const M = MISSIONS[nextCareer()], C = CONTINENTS[M.cont];
    $('iGoK').textContent = tr('TRAYECTORIA · {c} · {a} DE {b}', { c: C.name, a: M.pos + 1, b: C.n });
    $('iGoS').textContent = M.country + ' · ' + (M.race ? M.place : M.cities.map((c) => c.name).join(' › ')); $('iNum').textContent = p2(M.pos + 1);
  }
  $('iRunS').textContent = tr('{n} pistas · {d} disciplinas', { n: NMIS, d: DISC.length });
  $('iTourS').textContent = T ? tr(T.name) + ' · ' + (Math.min(save.tour.i, T.races.length - 1) + 1) + '/' + T.races.length : tr('{n} torneos', { n: CUPS.length });
  $('iGarS').textContent = tr('{n} vehículos · tienes {m}', { n: CARS.length, m: CARS.filter((c) => owns(c.id)).length });
  $('iProgS').textContent = sumOf(save.stars) + ' ★ · ' + tr('{n} récords · {m} copas', { n: Object.keys(save.tt).length, m: CUPS.filter((q) => save.cups[q.id] === 1).length });
  $('iCar').textContent = def.name + ' · ' + tr('EN PARRILLA');
}
// PROGRESO: totales y lo completado en cada disciplina
function renderProg() {
  const tot = [[sumOf(save.stars), '', 'ESTRELLAS GANADAS'], [save.bank, '', 'ESTRELLAS LIBRES'], [MISSIONS.filter((M, m) => wonAny(m)).length, NMIS, 'PISTAS COMPLETADAS'],
    [Object.keys(save.tt).length, '', 'RÉCORDS CRONO'], [CUPS.filter((q) => save.cups[q.id] === 1).length, CUPS.length, 'COPAS GANADAS'], [CARS.filter((c) => save.owned.includes(c.id)).length, CARS.length, 'VEHÍCULOS TUYOS']];
  $('pTot').innerHTML = tot.map(([a, b, l]) => `<div><b class="num">${fmt(a)}${b ? `<span> / ${b}</span>` : ''}</b><small>${tr(l)}</small></div>`).join('');
  $('pRows').innerHTML = DISC.map((d) => {
    const ms = discMis(d), a = ms.filter((m) => (d.street ? save.street[K(m)] === 1 : wonAny(m))).length; let st = 0; for (const m of ms) st += (save.stars[K(m)] || 0) + (save.stars[K(m) + '~r'] || 0);
    return `<div class="pg"><b>${tr(d.name)}</b><div class="bar"><i style="width:${a / ms.length * 100}%"></i></div><span class="num">${a}/${ms.length}${d.street ? '' : `<span class="star">★</span>${st}`}</span></div>`;
  }).join('');
}
function goStep(n) {
  if (n === 2) n = 1;
  if (n !== 3) garOnly = false;
  mstep = n; closeTune();
  if (LANDS.includes(cont)) land = cont;
  $('menu').className = 'screen s' + n;
  $('vHome').hidden = n !== 0; $('vRun').hidden = n !== 1; $('gCar').hidden = $('cTop').hidden = n !== 3; $('vProg').hidden = n !== 4;
  renderGarage();
  if (n === 0) renderHome(); else if (n === 4) renderProg();
  else if (n === 1) { showSel(false); centerDisc(false); }
}
// ── Paso 3: vehículo ──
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
  for (const e of document.querySelectorAll('.wCoins')) e.textContent = fmt(save.coins);
  for (const e of document.querySelectorAll('.wStars')) e.textContent = fmt(save.bank);      // estrellas por gastar
  renderMissions();
  $('cName').textContent = def.name; fitText($('cName')); $('cTag').textContent = tagOf(def);
  $('cKind').textContent = `${kindOf(def)} · ${L.indexOf(def) + 1}/${L.length}`; $('cKind').className = 'kind k-' + def.kind; fitText($('cKind'), 7);
  for (const b of $('tabs').children) { b.className = b.dataset.cat === cat ? 'sel' : ''; fitText(b, 7); }
  // barras: en ámbar lo de serie; en verde, lo que añaden las mejoras
  $('sV').style.width = pct(def.vmax, 'vmax');
  $('sA').style.width = pct(def.power, 'power'); $('sAu').style.width = pct(T.power, 'power');
  $('sG').style.width = pct(def.lat, 'lat'); $('sGu').style.width = pct(T.lat, 'lat');
  $('sB').style.width = pct(def.brake, 'brake'); $('sBu').style.width = pct(T.brake, 'brake');
  $('sT').style.width = pct(def.turboVmax, 'turboVmax'); $('sTu').style.width = pct(T.turboVmax, 'turboVmax');
  $('sLv').textContent = tr('MEJORAS {a}/{b}', { a: upTotal(def), b: UPG.max * UPG.parts.length });
  const M = MISSIONS[mis], street = isStreet() && !M.race, open = openNow(mis), bt = save.times[KR(mis)];
  $('mNum').textContent = `${CONTINENTS[M.cont].name} · ${M.pos + 1}/${CONTINENTS[M.cont].n}`; $('mName2').textContent = gm === 'tour' ? tr(CUPS[cup].name) : street ? cityOf(mis).name : M.country; fitText($('mName2'), 9);
  if (gm !== 'career') $('mStars2').textContent = ''; else if (street) $('mStars2').textContent = save.street[K(mis)] ? posOrd(save.street[K(mis)]) : ''; else $('mStars2').innerHTML = starsHtml(save.stars[KR(mis)] || 0);
  $('mBest').textContent = gm === 'tt' ? (save.tt[KR(mis)] ? tr('tu marca: {t}', { t: fmtTime(save.tt[KR(mis)]) }) : tr('Sin marca')) : gm === 'tour' ? (save.cups[CUPS[cup].id] ? tr('Mejor: {p}', { p: posOrd(save.cups[CUPS[cup].id]) }) : tr('Sin marca')) : gm === 'single' ? tr('Carrera única') : street ? bestPos(mis) : bt ? (M.race && save.street[KR(mis)] ? posOrd(save.street[KR(mis)]) + ' · ' : '') + tr('Mejor tiempo: {t}', { t: fmtTime(bt) }) : tr('Sin marca');
  renderBets(street && owned && open && !garOnly); renderRaceOpts();
  if (garOnly) { $('mNum').textContent = tr('INICIO'); $('mName2').textContent = tr('GARAJE'); $('mStars2').textContent = ''; }
  colorDots($('dots'), def);
  const bp = $('bPlay');
  bp.className = 'btn' + (owned ? '' : ' buy');
  bp.textContent = !owned ? tr('COMPRAR · {n} ★', { n: def.stars }) : garOnly ? tr('IR A CORRER') : open ? tr('JUGAR') : street ? tr('CIUDAD BLOQUEADA') : tr('CIRCUITO BLOQUEADO');
  bp.disabled = owned && !open && !garOnly;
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
  mis = (mis + d + NMIS) % NMIS; save.mission = K(mis); persist();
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
  $('bEasy').textContent = tr('CONDUCCIÓN: {v}', { v: tr(easy ? 'FÁCIL (FRENA SOLO)' : 'PRO') });
  $('bPitG').textContent = tr(save.pitGuide ? 'BOXES: ENTRADA GUIADA' : 'BOXES: ENTRADA MANUAL');
  $('bHap').textContent = HAPTIC ? tr('VIBRACIÓN: {v}', { v: tr(['NO', 'SÓLO GOLPES', 'TODO'][save.haptic]) }) : tr('VIBRACIÓN: NO DISPONIBLE'); $('bHap').disabled = !HAPTIC;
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
  cont = MISSIONS[mis].cont;
  $('hud').hidden = true; show('menu'); goStep(n >= 0 && n <= 4 ? n : mstep);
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
  setupGhost();
  if (G.street) {
    // carrera callejera: rivales en parrilla y apuesta, que se descuenta al salir
    if (!G.tt) setupRace(def);
    G.bet = G.myth || G.road ? 0 : betNow(); save.coins -= G.bet; persist();
    const marks = $('hRiv'); marks.innerHTML = ''; for (let k = 0; k <= RACE.rivals; k++) marks.appendChild(document.createElement('i'));
  }
  $('hTimeL').textContent = G.street && !G.tt ? tr('PUESTO') : tr('TIEMPO');
  $('strat').hidden = !G.strat; $('pit').hidden = $('pitS').hidden = true; $('bPit').className = 'sp';
  $('hRiv').hidden = !G.street; $('hHeat').hidden = !G.street || G.myth || G.road; $('cop').hidden = $('copFx').hidden = true; $('fork').hidden = true;
  $('pauseNote').hidden = !G.bet;
  G.state = 'countdown'; G.cd = 3.999; $('big').textContent = '3'; sound.beep(false);
  for (const k in hudCache) delete hudCache[k];
  show(null); $('hud').hidden = false;
  input.calibrate(300); keepAwake();
  if (gh.data) side(tr('FANTASMA') + ' · ' + fmtTime(gh.data.t), 'info');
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
  G.prev = G.state; G.state = 'paused'; sound.suspend(); show('pause'); $('copFx').hidden = true; hudCache.copFx = false;
}
function resume() {
  if (G.state !== 'paused') return;
  G.state = G.prev; last = performance.now(); sound.resume(); show(null); keepAwake(); goFullscreen();
}

$('testTag').hidden = !TEST_UNLOCK;
$('bPrev').onclick = () => selectCar(-1);
$('bNext').onclick = () => selectCar(1);
$('bToCar').onclick = () => { if (tourOn()) { launchTour(); return; } if (openNow(mis)) goStep(3); };
$('bTourNew').onclick = () => { save.tour = null; persist(); toMenu(1); };
for (const [id] of MODES) { const b = $('bGm_' + id); if (b) b.onclick = () => setGm(id); }
$('bEasy').onclick = () => { easy = save.easy = !easy; persist(); renderGarage(); };
// entrada a boxes: a mano (lado de boxes y frenar a 80) o guiada (el coche entra y frena solo desde 260 m antes)
$('bPitG').onclick = () => { save.pitGuide = !save.pitGuide; persist(); showOpts(); };
$('bHap').onclick = () => { save.haptic = (save.haptic + 2) % 3; persist(); showOpts(); buzz(save.haptic === 2 ? [16, 60, 16, 60, 16] : 60, 1, true); };
$('bPit').onclick = () => { if (!G.strat || G.pit || G.state !== 'play') return; G.pitReq = !G.pitReq; side(G.pitReq ? tr('BOXES PEDIDO\nEntras al acabar esta vuelta') : tr('BOXES ANULADO'), 'info'); };
$('pitFm').onclick = () => { const S = G.pitSel; if (!S || G.pitOk || (G.pit !== 1 && G.pit !== 2)) return; S.fuel = Math.max(Math.ceil(G.fuel / fuelCap() * 20) / 20, Math.round((S.fuel - 0.05) * 20) / 20); renderPit(); };
$('pitFp').onclick = () => { const S = G.pitSel; if (!S || G.pitOk || (G.pit !== 1 && G.pit !== 2)) return; S.fuel = Math.min(1, Math.round((S.fuel + 0.05) * 20) / 20); renderPit(); };
$('pitGo').onclick = pitGo;
$('bToMis').onclick = () => (garOnly ? toMenu(0) : goStep(1));
$('bHome').onclick = $('bHome2').onclick = () => toMenu(0);
$('iGo').onclick = goNext;
$('iRun').onclick = () => { if (gm === 'tour') setGm(runGm); else toMenu(1); };
$('iTour').onclick = () => { if (gm !== 'tour') setGm('tour'); else toMenu(1); };
$('iGar').onclick = () => { garOnly = true; toMenu(3); };
$('iProg').onclick = () => toMenu(4);
$('iTick').onclick = () => { if (gm === 'tour') { gm = save.gm = runGm; cardsOf = -1; } pickDisc(3); if (mstep !== 1) toMenu(1); };      // novedades: a la primera disciplina nueva
// carrusel de disciplinas: al dejar de deslizar, se elige la tarjeta que queda en el centro
{
  let tm = 0; const box = $('dScroll');
  const settle = () => {
    if (mstep !== 1 || G.state !== 'menu' || performance.now() < dQuiet) return;
    const mid = box.scrollLeft + box.clientWidth / 2; let best = -1, bd = 1e9;
    [...$('dCards').children].forEach((b, n) => { const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = n; } });
    if (best >= 0 && discs()[best] !== discNow()) pickDisc(best);
  };
  box.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(settle, 160); }, { passive: true });
  box.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { box.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
}
// con ratón, la rueda desliza la fila de países
$('mScroll').addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $('mScroll').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
$('bNextM').onclick = () => { if (gm === 'tour' && save.tour) { launchTour(); return; } const n = nextOf(mis); if (n >= 0 && openNow(n)) { mis = n; save.mission = K(mis); persist(); } startFlow(true); };
$('bPlay').onclick = () => {
  const def = CARS[idx];
  if (owns(def.id)) {
    if (garOnly) { save.car = def.id; persist(); if (gm === 'tour') setGm(runGm); else toMenu(1); return; }
    if (!openNow(mis)) return;
    save.car = def.id;
    if (gm === 'tour') {      // torneo nuevo: empieza por su primer circuito; los rivales se fijan en la primera parrilla
      const C = CUPS[cup]; save.tour = { cup: C.id, i: 0, laps: save.laps, easy, cond: save.cond, car: def.id, pts: new Array(RACE.rivals + 1).fill(0), riv: [] };
      mis = misOf(C.races[0]); save.mission = K(mis);
    }
    persist(); startFlow(false); return;
  }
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
$('bOpts').onclick = $('bOpts0').onclick = $('bOpts1').onclick = () => { showOpts(); $('opts').hidden = false; };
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
$('bQuit').onclick = () => { sound.resume(); sound.siren(0); releaseWake(); toMenu(gm === 'tour' ? 2 : 3); };
$('bAgain').onclick = () => startFlow(true);
$('bGarage').onclick = () => toMenu(gm === 'tour' ? 2 : 3);
$('bPermRetry').onclick = () => startFlow(false);
$('bPermSkip').onclick = () => startFlow(true);
input.bindButton($('bBrake'), 'brake');
input.bindButton($('bTurbo'), 'turbo');
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') (G.state === 'paused' ? resume : pause)();
  else if (e.code === 'KeyC' || e.code === 'KeyV') setView(view ^ 1);
});
document.addEventListener('visibilitychange', () => {
  if (G.state === 'menu') { if (document.hidden) sound.suspend(); else sound.resume(); }      // la música del menú calla con la app en segundo plano
  if (document.hidden) pause(); else if (wake === null && G.state !== 'menu') keepAwake();
});
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
// el juego es apaisado: con el móvil de pie se pausa y se pide girarlo
const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
const onUpright = () => { $('rotate').hidden = !upright.matches; if (upright.matches) pause(); };
upright.addEventListener('change', onUpright); onUpright();

translateDom(document.body);
document.documentElement.lang = LANG;
document.documentElement.classList.remove('i18n');      // ya traducida: se muestra la interfaz (ver el <script> de index.html)
if (!TOUCH) $('mHow').textContent = tr('Flechas: girar · ↓ freno · espacio turbo · C vista');
// Botón «atrás» de la app Android: pausa en vez de salir a mitad de partida.
window.__vrBack = () => {
  if (!$('shop').hidden) { $('shop').hidden = true; return true; }
  if (!$('adsP').hidden) { $('adsP').hidden = true; $('opts').hidden = false; return true; }
  if (!$('opts').hidden) { $('opts').hidden = true; return true; }
  if (!$('gTune').hidden) { closeTune(); return true; }
  if (G.state === 'menu' && mstep > 0) { goStep(mstep === 3 && !garOnly ? 1 : 0); return true; }
  if (G.state === 'play' || G.state === 'countdown' || G.state === 'timeup' || G.state === 'done') { pause(); return true; }
  if (G.state === 'paused') { resume(); return true; }
  if (G.state === 'over') { toMenu(gm === 'tour' ? 2 : 3); return true; }
  return false;
};
const IN_APP = location.hostname === 'appassets.androidplatform.net';
if (!IN_APP && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
resize();
// al abrir en modo torneo: el continente y la copa del torneo en curso (o la primera del continente guardado)
if (gm === 'tour') { const q = save.tour && CUPS.find((c) => c.id === save.tour.cup); if (q) cont = q.cont; cup = cupFor(cont); mis = tourMis(); }
toMenu(0);
if (Q.has('debug')) window.__vr = { sound, MISSIONS, CONTINENTS, unlocked, streetOpen, get track() { return track; }, forkCommit, ads, MISSING, get traffic() { return traffic; }, goStep, cockpit, setView, setQuality, upgrade, selectCat, darkAt, get post() { return post; }, get view() { return view; }, get quality() { return quality; }, G, save, input, world, weather, CARS, MISSIONS, setPlayerCar, selectMission, setMission(m) { mis = m; save.mission = K(m); toMenu(); }, swapCoins, pickMission, traffic, pc, S, scene, camera, renderer, spawnTraffic, TRAFFIC_TYPES, tGeo, tMats, tMatsTruck, beginRun, finish, persist, renderGarage, selectCar, toMenu,
  RACE, rivals, rOwn, built, setMode, setGm, pickCup, pickDisc, pickContinent, DISC, TDISC, discNow, goNext, get mstep() { return mstep; }, get garOnly() { return garOnly; }, get cont() { return cont; }, launchTour, pitGo, crew, crew2, PIT, PRO, CUPS, get gm() { return gm; }, get easy() { return easy; }, setEasy(v) { easy = save.easy = !!v; }, spawnCop, copLeaves, streetOpen, sound, get mode() { return mode; }, get cars() { return cars; },
  ff(sec) { for (let i = 0; i < sec * 120; i++) { if (i % 12 === 0) { world.env.at(G.s); if (G.state === 'play') trackAds(); } step(1 / 120); } },
  warp(s) { const f = track.fork; if (f && !f.side && s / SEG >= f.a + 20) { track.commit(1); world.forkChosen(); } G.s = s; G.stage = Math.min(Math.floor(s / STAGE_LEN), MIS_STAGES - 1); G.nextCoin = s + 100; for (const t of traffic) { t.on = false; t.g.visible = false; } for (let k = 0; k < 40; k++) spawnTraffic(s + 120, s + 800); },
  get track() { return track; }, get P() { return P; }, gh, get rec() { return rec; } };
if (AUTO) beginRun();
requestAnimationFrame(frame);
