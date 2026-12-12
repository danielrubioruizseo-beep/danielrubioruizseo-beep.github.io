// Progreso guardado en el dispositivo (localStorage).
const KEY = 'viaRapida.v1';
// won: misiones completadas · times: mejor tiempo (s) de cada misión · mission: la elegida
const DEF = { coins: 0, owned: ['brisa'], car: 'brisa', colors: {}, mission: 0, won: [], times: {}, sens: 1, sound: true, invert: false };

function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    const s = { ...DEF, ...o };
    if (!Array.isArray(s.owned) || !s.owned.includes('brisa')) s.owned = ['brisa'];
    s.coins = Math.max(0, Math.floor(+s.coins || 0));
    if (!Array.isArray(s.won)) s.won = [];
    if (!s.times || typeof s.times !== 'object') s.times = {};
    return s;
  } catch (e) { return { ...DEF, won: [], times: {} }; }
}

export const save = load();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* almacenamiento no disponible */ } }
