// extract.mjs: vuelca a JSON los datos del juego (config, atlas, trazados, sonido) para montar el Excel de datos.
// Uso: VR_LANG=es node extract.mjs salida.json  (después: python3 build_xlsx.py salida.json ../../docs/via-rapida-datos.xlsx)
import fs from 'fs';
const dir = new URL('../../../via-rapida/', import.meta.url).pathname;
const c = await import(dir + 'js/config.js');
const { buildPlan, R_PHYS } = await import(dir + 'js/layout.js');
let engineFor = null; try { ({ engineFor } = await import(dir + 'js/audio.js')); } catch (e) { console.error('audio.js no carga en node:', e.message); }
const KIND = { car: 'COCHE', bike: 'MOTO', f1: 'MONOPLAZA', fly: 'VOLADOR', kick: 'PATINETE', kart: 'KART', truck: 'CAMIÓN', bus: 'AUTOBÚS', monster: 'MONSTER TRUCK', tank: 'TANQUE', tuktuk: 'MOTOCARRO',
  proto: 'PROTOTIPO', rally: 'RALLY', stock: 'STOCK CAR', indy: 'MONOPLAZA', raid: 'RAID', cabrio: 'CABRIO', coupe: 'COUPÉ', hearse: 'FÚNEBRE' };
const STYLE = { sidecar: 'SIDECAR', moped: 'CICLOMOTOR', scooter: 'ESCÚTER', classic: 'ESCÚTER', roofed: 'ESCÚTER', mx: 'MOTOCROSS', trike: 'TRIKE', tilt3: 'TRES RUEDAS', chopper: 'CHOPPER', cruiser: 'CUSTOM' };
const kindOf = (d) => d.label || ((d.shape || {}).semi && 'TRÁILER') || STYLE[(d.shape || {}).style] || KIND[d.kind] || (c.catOf(d) === 'bike' ? 'MOTO' : 'COCHE');
const CAT = Object.fromEntries(c.CATS);
const hex = (n) => '#' + n.toString(16).padStart(6, '0').toUpperCase();
const cars = c.CARS.map((d) => { let e = null; try { e = engineFor ? engineFor(d) : null; } catch (x) { e = null; }
  return { id: d.id, name: d.name, tag: d.tag, cat: CAT[c.catOf(d)], kind: d.kind, type: kindOf(d), rank: d.rank, stars: d.stars, eur: d.eur, score: +d.score.toFixed(1),
    vmax: d.vmax, turboVmax: d.turboVmax, turboDur: d.turboDur, power: d.power, lat: d.lat, brake: d.brake, awd: d.awd || 0, ram: d.ram || 0, ev: !!d.ev, drift: d.drift || 0,
    L: d.shape.L ?? null, W: d.shape.W ?? null, H: d.shape.H ?? null, ncol: d.colors.length, color0: hex(d.colors[0][0]), starter: d.id === c.STARTER,
    cfg: e ? e.cfg || '' : '', idle: e ? e.idle ?? null : null, red: e ? e.red ?? null : null, hop: !!d.hop, loot: !!d.loot, glow: !!d.glow }; });
const cupsOf = (id) => c.CUPS.filter((q) => q.races.includes(id)).map((q) => q.name);
const cityRow = (x, m, role) => ({ country: m.country, mid: m.id, cont: c.CONTINENTS[m.cont].name, role, name: x.name, sky: x.sky, road: c.roadOf(x.key).filter(Boolean).join(' · '), grip: x.grip, rain: x.rain, snow: x.snow, dust: x.dust, wet: x.wet,
  fogNear: x.fogNear, fogFar: x.fogFar, night: x.night, tunnel: x.tunnel, bridge: x.bridge, susp: !!x.susp, lamps: !!x.lamps, city: x.city, mtn: x.mtn, amp: x.amp, mon: (x.mon || []).length });
const countries = [], cities = [], tracks = [];
c.MISSIONS.forEach((m, mi) => {
  const cont = c.CONTINENTS[m.cont];
  if (!m.race) {
    countries.push({ cont: cont.name, id: m.id, country: m.country, lvl: m.lvl, pos: m.pos + 1, c1: m.cities[0].name, c2: m.cities[1].name, c3: m.cities[2].name, alt: m.alt ? m.alt.name : '',
      sky1: m.cities[0].sky, sky2: m.cities[1].sky, sky3: m.cities[2].sky, skyAlt: m.alt ? m.alt.sky : '', start: c.RULES.startTime(mi), bonus: c.RULES.bonusTime(mi),
      rewFirst: c.RULES.reward(mi, true), rewRep: c.RULES.reward(mi, false), s2: c.STARS.spare2(mi), s3: c.STARS.spare3(mi), coin2: c.STARS.coins(mi, 2), coin3: c.STARS.coins(mi, 3),
      gripMin: Math.min(...m.cities.map((x) => x.grip)), street1: c.RACE.prize(mi, 1), fine: c.RACE.fine(mi), cups: cupsOf(m.id).join(' · '), km: c.MIS_STAGES * c.STAGE_LEN / 1000 });
    m.cities.forEach((x, i) => cities.push(cityRow(x, m, 'Etapa ' + (i + 1))));
    if (m.alt) cities.push(cityRow(m.alt, m, 'Alternativa (ramal izquierdo)'));
  } else {
    const R = m.race, P = buildPlan(R), L = R.layout;
    const curves = L.filter((s) => (s[1] || 0) !== 0);
    let rmin = Infinity, bank = 0, maxSl = 0, minSl = 0; for (const [len, deg = 0, o] of L) { if (deg) rmin = Math.min(rmin, len / Math.abs(deg * Math.PI / 180)); if (o && o.bank) bank = Math.max(bank, o.bank); }
    for (let i = 0; i < P.n; i++) { maxSl = Math.max(maxSl, P.sl[i]); minSl = Math.min(minSl, P.sl[i]); }
    let ymax = 0; for (let i = 0; i <= P.n; i++) ymax = Math.max(ymax, P.y[i]);
    let tun = 0, bri = 0; for (let i = 0; i < P.n; i++) { if (P.ft[i] === 1) tun++; else if (P.ft[i] === 2) bri++; }
    const S = R.surf ? c.SURF[R.surf] : null, x0 = m.cities[0];
    tracks.push({ group: cont.name, id: m.id, name: m.country, place: m.place, lvl: m.lvl, loop: R.loop !== false, laps: R.laps, len: P.len, surf: S ? S.name : 'ASFALTO', rail: S ? S.rail : 'guardarraíl',
      curves: curves.length, left: curves.filter((s) => s[1] < 0).length, right: curves.filter((s) => s[1] > 0).length, named: P.notes.length, rmin: Math.round(rmin), slow: curves.filter((s) => s[0] / Math.abs(s[1] * Math.PI / 180) < 60).length,
      bank: +(bank * 180 / Math.PI).toFixed(1), climb: R.climb || 0, drop: +ymax.toFixed(0), slUp: +(maxSl * 100).toFixed(1), slDown: +(minSl * 100).toFixed(1), tunnel: tun * c.SEG, bridge: bri * c.SEG,
      sky: x0.sky, grip: Math.min(...m.cities.map((x) => x.grip)), night: Math.max(...m.cities.map((x) => x.night)), rain: Math.max(...m.cities.map((x) => x.rain)), snow: Math.max(...m.cities.map((x) => x.snow)),
      zones: m.cities.map((x) => x.name).join(' · '), pits: !R.surf && R.loop !== false, loose: S ? S.loose : 0, cups: cupsOf(m.id).join(' · '), prize1: Math.round(c.RACE.prize(mi, 1) * c.RACE.mythK) });
  }
});
const nameOf = (id) => { const m = c.MISSIONS.find((q) => q.id === id); return m ? m.country : id; };
const cups = c.CUPS.map((q) => ({ id: q.id, name: q.name, group: c.CONTINENTS[q.cont].name, n: q.races.length, races: q.races.map(nameOf).join(' · ') }));
const out = { cars, countries, cities, tracks, cups, continents: c.CONTINENTS.map((x) => ({ name: x.name, n: x.n, myth: x.myth })),
  SURF: c.SURF, PRO: c.PRO, TOUR: c.TOUR, UPG: { max: c.UPG.max, parts: c.UPG.parts, gain: c.UPG.gain }, PRICE: c.PRICE, DAYNIGHT: c.DAYNIGHT, QUALITY: c.QUALITY, MODES: c.MODES,
  RULES: Object.fromEntries(Object.entries(c.RULES).filter(([, v]) => typeof v !== 'function')), STARS: { hits3: c.STARS.hits3 },
  RACE: Object.fromEntries(Object.entries(c.RACE).filter(([, v]) => typeof v !== 'function')),
  K: { SEG: c.SEG, LANES: c.LANES, LANE_W: c.LANE_W, SHOULDER: c.SHOULDER, STAGE_LEN: c.STAGE_LEN, MIS_STAGES: c.MIS_STAGES, STARTER: c.STARTER, TEST_UNLOCK: c.TEST_UNLOCK, R_PHYS, payments: c.PAYMENTS.enabled } };
fs.writeFileSync(process.argv[2] || 'data.json', JSON.stringify(out));
console.log('coches', cars.length, 'países', countries.length, 'ciudades', cities.length, 'pistas', tracks.length, 'torneos', cups.length);
