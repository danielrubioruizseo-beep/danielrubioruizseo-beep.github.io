// Progreso guardado en el dispositivo (localStorage).
const KEY = 'viaRapida.v1';
const DEF = { coins: 0, owned: ['brisa'], car: 'brisa', colors: {}, best: 0, sens: 1, sound: true, invert: false };

function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    const s = { ...DEF, ...o };
    if (!Array.isArray(s.owned) || !s.owned.includes('brisa')) s.owned = ['brisa'];
    s.coins = Math.max(0, Math.floor(+s.coins || 0));
    return s;
  } catch (e) { return { ...DEF }; }
}

export const save = load();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* almacenamiento no disponible */ } }
