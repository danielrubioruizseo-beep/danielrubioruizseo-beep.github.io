// Progreso guardado en el dispositivo (localStorage).
import { TEST_UNLOCK, STARTER, UPG, RACE, MODES, PRO, CUPS } from './config.js';

const KEY = 'viaRapida.v1';
// Vehículo de salida: siempre en propiedad. Las partidas guardadas con versiones anteriores
// conservan lo que ya tenían (el BRISA GT era entonces el coche inicial).
// won: misiones completadas · times: mejor tiempo (s) de cada misión · stars: mejor marca de estrellas (1-3) de cada misión
// bank: estrellas por gastar (se ganan en cada misión completada) · up: mejoras por vehículo { id: { acc, han, brk, tur, col } }
// quality: 0 alta · 1 baja · 2 ahorro · view: 0 exterior · 1 desde el volante · mission: la elegida
// mode: 'circuit' | 'street' (carrera callejera) · street: mejor puesto en la carrera callejera de cada país { m: 1…6 }
// rev: sentido invertido (sólo en modo circuito); sus marcas se guardan aparte, con la clave del circuito + '~r'
// bet: última apuesta elegida para la carrera callejera (monedas)
// gm: modo de juego (MODES) · easy: conducción fácil (frena solo en los trazados de autor; sin gasolina ni neumáticos) o pro
// laps: vueltas elegidas (0 = las del circuito) · fuel, tyre: carga de gasolina y neumáticos de salida (índices de PRO)
// tt: mejores marcas de contrarreloj { circuito: s } (mejor vuelta en los circuitos, tiempo total en los demás)
// ghost: coche fantasma en la contrarreloj (las trazadas van aparte, una clave por circuito y sentido: GKEY + circuito)
// tour: torneo en curso { cup, i, laps, easy, car, pts, riv } o null · cups: mejor puesto final en cada torneo
// v: versión del formato. Desde la 2, los países se guardan por su id ('ES', 'FR'…) en mission, won, times, stars y street;
// antes iban por su posición en la lista de ocho países (OLD_IDS).
const OLD_IDS = ['ES', 'FR', 'IT', 'CH', 'GB', 'EG', 'US', 'JP'];
const DEF = { v: 2, coins: 0, bank: null, owned: [STARTER], car: STARTER, colors: {}, up: {}, mission: 'ES', won: [], times: {}, stars: {}, sens: 1, sound: true, haptic: 2, invert: false, quality: 0, view: 0, mode: 'circuit', rev: false, street: {}, bet: 0, gm: 'career', easy: true, laps: 0, fuel: 1, tyre: 1, tt: {}, tour: null, cups: {}, pitGuide: false, cond: 0, ghost: true };

function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    const s = { ...DEF, ...o };
    if (!o.v || o.v < 2) {      // partida anterior a los continentes: de posiciones a ids de país
      const id = (k) => OLD_IDS[+k], map = (obj) => { const r = {}; if (obj && typeof obj === 'object') for (const k of Object.keys(obj)) if (id(k)) r[id(k)] = obj[k]; return r; };
      s.won = Array.isArray(o.won) ? o.won.map(id).filter(Boolean) : [];
      s.times = map(o.times); s.stars = map(o.stars); s.street = map(o.street); s.mission = id(o.mission | 0) || 'ES'; s.v = 2;
    }
    if (typeof s.mission !== 'string') s.mission = 'ES';
    s.won = Array.isArray(s.won) ? s.won.filter((x) => typeof x === 'string') : [];
    s.owned = Array.isArray(s.owned) ? s.owned.filter((id) => typeof id === 'string') : [];
    if (!s.owned.includes(STARTER)) s.owned.unshift(STARTER);
    if (!TEST_UNLOCK && !s.owned.includes(s.car)) s.car = STARTER;
    s.coins = Math.max(0, Math.floor(+s.coins || 0));
    if (!s.colors || typeof s.colors !== 'object') s.colors = {};
    if (!Array.isArray(s.won)) s.won = [];
    if (!s.times || typeof s.times !== 'object') s.times = {};
    if (!s.stars || typeof s.stars !== 'object') s.stars = {};
    for (const k of Object.keys(s.stars)) s.stars[k] = Math.max(0, Math.min(3, Math.floor(+s.stars[k] || 0)));
    for (const m of s.won) if (!s.stars[m]) s.stars[m] = 1;      // partidas guardadas antes de que hubiera estrellas
    // partidas guardadas antes de que las estrellas se gastaran: empiezan con las que ya tenían ganadas
    if (typeof s.bank !== 'number' || !isFinite(s.bank)) { s.bank = 0; for (const k of Object.keys(s.stars)) s.bank += s.stars[k]; }
    s.bank = Math.max(0, Math.floor(s.bank));
    if (!s.up || typeof s.up !== 'object') s.up = {};
    for (const id of Object.keys(s.up)) { const u = s.up[id] && typeof s.up[id] === 'object' ? s.up[id] : (s.up[id] = {}); for (const k of Object.keys(u)) u[k] = Math.max(0, Math.min(UPG.max, Math.floor(+u[k] || 0))); }
    s.quality = [0, 1, 2].includes(s.quality) ? s.quality : 0; s.view = s.view === 1 ? 1 : 0;
    s.mode = s.mode === 'street' ? 'street' : 'circuit'; s.rev = s.rev === true;
    if (!s.street || typeof s.street !== 'object' || Array.isArray(s.street)) s.street = {};
    for (const k of Object.keys(s.street)) { const v = Math.floor(+s.street[k] || 0); if (v >= 1 && v <= RACE.rivals + 1) s.street[k] = v; else delete s.street[k]; }
    s.bet = RACE.bets.includes(s.bet) ? s.bet : 0;
    s.gm = MODES.some(([id]) => id === s.gm) ? s.gm : 'career'; s.easy = s.easy !== false; s.pitGuide = s.pitGuide === true; s.cond = s.cond >= 0 && s.cond <= 3 ? s.cond | 0 : 0; s.haptic = s.haptic >= 0 && s.haptic <= 2 ? s.haptic | 0 : 2; delete s.style; s.ghost = s.ghost !== false;
    s.laps = PRO.laps.includes(s.laps) ? s.laps : 0; s.fuel = PRO.fuel[s.fuel] ? s.fuel | 0 : 1; s.tyre = PRO.tyres[s.tyre] ? s.tyre | 0 : 1;
    if (!s.tt || typeof s.tt !== 'object' || Array.isArray(s.tt)) s.tt = {};
    for (const k of Object.keys(s.tt)) if (!(+s.tt[k] > 0)) delete s.tt[k];
    if (!s.cups || typeof s.cups !== 'object' || Array.isArray(s.cups)) s.cups = {};
    const T = s.tour;
    if (!T || typeof T !== 'object' || !CUPS.some((c) => c.id === T.cup) || !Array.isArray(T.pts) || !Array.isArray(T.riv) || !(T.i >= 0)) s.tour = null;
    return s;
  } catch (e) { return { ...DEF, bank: 0, owned: [STARTER], colors: {}, up: {}, won: [], times: {}, stars: {}, street: {}, tt: {}, cups: {}, tour: null }; }
}

export const save = load();
// Trazadas del coche fantasma: una por circuito y sentido, fuera de la partida para no reescribirlas en cada guardado
const GKEY = 'viaRapida.ghost.';
export function loadGhost(k) { try { return JSON.parse(localStorage.getItem(GKEY + k) || 'null'); } catch (e) { return null; } }
export function saveGhost(k, o) { try { localStorage.setItem(GKEY + k, JSON.stringify(o)); return true; } catch (e) { return false; } }
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* almacenamiento no disponible */ } }
