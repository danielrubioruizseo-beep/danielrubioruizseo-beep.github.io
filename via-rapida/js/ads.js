// Publicidad en las vallas: reparto de campañas entre los espacios y recuento de impresiones.
//
// Las campañas se leen de un fichero JSON (ADS.manifest, por defecto ads/ads.json), sin tocar el código:
//   { "campaigns": [ {
//       "id": "marca-verano",            identificador único (obligatorio)
//       "name": "Marca · Verano",        nombre que se ve en el panel (opcional)
//       "img": "ads/marca-verano.jpg",   imagen 2:1, p. ej. 2048 × 1024 (obligatorio)
//       "from": "2026-06-01", "to": "2026-08-31",   fechas de emisión, ambas incluidas (opcionales)
//       "missions": ["ESPAÑA", 2],       países o números de misión (opcional: todas)
//       "cities": ["MADRID"],            sólo en misiones que pasan por estas ciudades (opcional)
//       "slots": ["A1", "A2"],           espacios fijos (opcional: se reparte por peso entre los libres)
//       "weight": 2                      peso en el reparto (opcional, 1)
//   } ] }
// Los espacios sin campaña enseñan su cartel de reserva. El recuento se guarda en el dispositivo y, si
// ADS.report es una función, se le entrega el resumen de cada partida (para enviarlo a un servidor).
const KEY = 'viaRapida.ads';
const day = (d) => d.toISOString().slice(0, 10);

function loadStats() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { since: typeof o.since === 'string' ? o.since : day(new Date()), runs: +o.runs || 0, slots: o.slots && typeof o.slots === 'object' ? o.slots : {}, camps: o.camps && typeof o.camps === 'object' ? o.camps : {} };
  } catch (e) { return { since: day(new Date()), runs: 0, slots: {}, camps: {} }; }
}

import { t } from './i18n.js';

export class Ads {
  // paint(k, img): pinta en la valla k la imagen de la campaña (o el cartel de reserva con null)
  constructor(cfg, paint) {
    this.cfg = cfg; this.paint = paint;
    this.campaigns = [];                           // todas las del fichero, ya validadas
    this.slotCamp = cfg.slots.map(() => null);     // campaña de cada espacio en la misión actual
    this.stats = loadStats(); this.run = new Map(); this.imgs = new Map(); this.ctx = null;
  }

  async load() {
    if (!this.cfg.manifest) return;
    try {
      const r = await fetch(this.cfg.manifest, { cache: 'no-cache' });
      if (!r.ok) return;
      const j = await r.json();
      this.campaigns = (Array.isArray(j.campaigns) ? j.campaigns : [])
        .filter((c) => c && typeof c.id === 'string' && c.id && typeof c.img === 'string' && c.img)
        .map((c) => ({ id: c.id, name: typeof c.name === 'string' && c.name ? c.name : c.id, img: c.img, from: c.from || null, to: c.to || null,
          missions: Array.isArray(c.missions) ? c.missions : null, cities: Array.isArray(c.cities) ? c.cities.map((x) => String(x).toUpperCase()) : null,
          slots: Array.isArray(c.slots) ? c.slots.map(String) : null, weight: Math.max(0.01, +c.weight || 1) }));
    } catch (e) { /* sin fichero o mal formado: carteles de reserva */ }
  }

  // campañas que tocan hoy en la misión mi (M = su definición: país y ciudades)
  active(mi, M, today = day(new Date())) {
    const cities = M ? [...M.cities, ...(M.alt ? [M.alt] : [])].flatMap((c) => [c.name, c.key]) : [];      // nombre traducido y original
    return this.campaigns.filter((c) => (!c.from || today >= c.from) && (!c.to || today <= c.to)
      && (!c.missions || c.missions.some((m) => m === mi + 1 || (M && (String(m).toUpperCase() === M.country || String(m).toUpperCase() === M.key || String(m).toUpperCase() === M.id))))
      && (!c.cities || c.cities.some((n) => cities.includes(n))));
  }

  // Reparte las campañas activas entre los espacios: primero las que piden espacios fijos; el resto, por peso
  // (mayor resto) entre los que quedan libres. Con el mismo día y la misma misión el reparto es siempre el mismo.
  assign(mi, M) {
    const ids = this.cfg.slots.map((s) => s.id), out = ids.map(() => null), act = this.active(mi, M);
    for (const c of act) if (c.slots) for (const id of c.slots) { const k = ids.indexOf(id); if (k >= 0 && !out[k]) out[k] = c; }
    const free = out.map((c, k) => (c ? -1 : k)).filter((k) => k >= 0), rest = act.filter((c) => !c.slots);
    if (rest.length && free.length) {
      const tot = rest.reduce((a, c) => a + c.weight, 0), q = rest.map((c) => ({ c, x: free.length * c.weight / tot }));
      for (const e of q) e.n = Math.floor(e.x);
      let left = free.length - q.reduce((a, e) => a + e.n, 0);
      for (const e of [...q].sort((a, b) => (b.x - b.n) - (a.x - a.n))) if (left-- > 0) e.n++;
      // intercalados, para que dos vallas seguidas no repitan anunciante si hay con qué evitarlo
      const seq = []; for (let r = 0; seq.length < free.length; r++) { let any = false; for (const e of q) if (e.n > r) { seq.push(e.c); any = true; } if (!any) break; }
      free.forEach((k, j) => { out[k] = seq[(j + mi) % seq.length] || null; });
    }
    this.slotCamp = out; this.ctx = mi;
    out.forEach((c, k) => {
      if (!c) { this.paint(k, null); return; }
      const hit = this.imgs.get(c.img);
      if (hit && hit.complete && hit.naturalWidth) { this.paint(k, hit); return; }
      this.paint(k, null);      // mientras carga (o si falla), el cartel de reserva
      const im = hit || new Image();
      if (!hit) { im.crossOrigin = 'anonymous'; this.imgs.set(c.img, im); im.src = c.img; }
      im.addEventListener('load', () => { if (this.slotCamp[k] === c) { try { this.paint(k, im); } catch (e) { this.paint(k, null); } } }, { once: true });
    });
  }

  // El jugador ha rebasado la valla del espacio k tras tenerla sec segundos a la vista
  seen(k, sec) {
    const slot = this.cfg.slots[k]; if (!slot) return;
    const c = this.slotCamp[k], key = slot.id + '|' + (c ? c.id : '');
    const add = (o, id, name) => { const e = o[id] || (o[id] = [0, 0, name]); e[0]++; e[1] = Math.round((e[1] + sec) * 10) / 10; if (name) e[2] = name; };
    add(this.stats.slots, slot.id); if (c) add(this.stats.camps, c.id, c.name);
    const r = this.run.get(key) || { slot: slot.id, campaign: c ? c.id : null, n: 0, sec: 0 }; r.n++; r.sec += sec; this.run.set(key, r);
  }

  // Fin de partida: guarda el recuento y, si hay ADS.report, le entrega el resumen de la partida
  flush(info = {}) {
    this.stats.runs++;
    try { localStorage.setItem(KEY, JSON.stringify(this.stats)); } catch (e) { /* almacenamiento no disponible */ }
    const impressions = [...this.run.values()].map((r) => ({ ...r, sec: Math.round(r.sec * 10) / 10 })); this.run.clear();
    if (typeof this.cfg.report === 'function' && impressions.length) {
      try { Promise.resolve(this.cfg.report({ ...info, date: new Date().toISOString(), impressions })).catch(() => {}); } catch (e) { /* el envío nunca rompe el juego */ }
    }
    return impressions;
  }

  summary() {
    const S = this.stats, slots = this.cfg.slots.map((s, k) => { const e = S.slots[s.id] || [0, 0], c = this.slotCamp[k]; return { id: s.id, name: c ? c.name : t('Libre · cartel de reserva'), n: e[0], sec: Math.round(e[1]) }; });
    const camps = Object.keys(S.camps).map((id) => ({ id, name: S.camps[id][2] || id, n: S.camps[id][0], sec: Math.round(S.camps[id][1]) }));
    return { since: S.since.split('-').reverse().join('/'), runs: S.runs, campaigns: new Set(this.slotCamp.filter(Boolean)).size, slots, camps,
      n: slots.reduce((a, r) => a + r.n, 0), sec: slots.reduce((a, r) => a + r.sec, 0) };
  }
}
