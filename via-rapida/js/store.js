// Progreso guardado en el dispositivo (localStorage).
import { TEST_UNLOCK } from './config.js';

const KEY = 'viaRapida.v1';
// Vehículo de salida: siempre en propiedad. Las partidas guardadas con versiones anteriores
// conservan lo que ya tenían (el BRISA GT era entonces el coche inicial).
const STARTER = 'urbano';
// won: misiones completadas · times: mejor tiempo (s) de cada misión · mission: la elegida
const DEF = { coins: 0, owned: [STARTER], car: STARTER, colors: {}, mission: 0, won: [], times: {}, sens: 1, sound: true, invert: false };

function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    const s = { ...DEF, ...o };
    s.owned = Array.isArray(s.owned) ? s.owned.filter((id) => typeof id === 'string') : [];
    if (!s.owned.includes(STARTER)) s.owned.unshift(STARTER);
    if (!TEST_UNLOCK && !s.owned.includes(s.car)) s.car = STARTER;
    s.coins = Math.max(0, Math.floor(+s.coins || 0));
    if (!s.colors || typeof s.colors !== 'object') s.colors = {};
    if (!Array.isArray(s.won)) s.won = [];
    if (!s.times || typeof s.times !== 'object') s.times = {};
    return s;
  } catch (e) { return { ...DEF, owned: [STARTER], colors: {}, won: [], times: {} }; }
}

export const save = load();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* almacenamiento no disponible */ } }
