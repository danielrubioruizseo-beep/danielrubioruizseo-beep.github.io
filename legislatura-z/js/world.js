'use strict';
/* LEGISLATURA Z · ciudades: paletas, edificios genéricos y monumentos (todo procedural) */

const FARB = 432, MIDB = 424;   // líneas de base de las capas lejana y media

/* ---------- temas ---------- */
const THEMES = {
  madrid: {
    sky: [[0, '#27325c'], [.34, '#6b4a7a'], [.6, '#d9744f'], [.82, '#f7b267'], [1, '#ffe1a8']],
    sun: { x: .7, y: 366, r: 38, c: '#fff3cf', glow: '#ffb24a' }, stars: 0,
    clouds: { n: 7, c: '#f29a6a', c2: '#7a4a6e', a: .75, y0: 40, y1: 260 },
    far: '#7a4a5e', haze: '#f0a070', hazeA: .34, farLit: .1,
    walls: ['#d9b98a', '#c98f6b', '#e3cfa6', '#b5694f', '#ddd0b8', '#cfa77a'], trim: '#efe3c8', frame: '#3b2a20',
    glass: ['#4a5d7c', '#e0935a'], lit: ['#ffd27a', '#ffbf5e'], litP: .22, roof: 'tile', roofCol: '#9c4f35',
    st: { mat: 'stucco', bays: ['shop', 'shop', 'door', 'shutter', 'cafe', 'arch'], upper: 'balcony', shutters: ['#3f5a44', '#5a3a28', '#2f4a5a'] },
    shopCols: ['#2e4a38', '#5a2026', '#23344f', '#3a2a1e', '#1f1f22'], shopNames: ['BAR MANOLO', 'ESTANCO', 'FARMACIA', 'ULTRAMARINOS', 'CHURRERÍA', 'LOTERÍAS', 'MESÓN', 'FERRETERÍA'],
    awnP: .55, awnCols: ['#b3261e', '#2e6b46', '#c98a1f', '#27406b'], doorCols: ['#4a2f1c', '#2f3d2f', '#3a1f1f'], shopLit: .45,
    slogans: ['VOTA MUERTE', 'MÁS SOBRES', 'PROMETO', 'CEREBROS', 'CAJA B'], slogans2: ['PARA TODOS', 'Y NO CUMPLO', 'SIN IMPUESTOS', 'YA', 'SIEMPRE'],
    hoardCol: '#3f6a8a', hoardTxt: 'OBRAS', foliage: '#2f4a2a', foliage2: '#4f6a34',
    ground: { walk: '#a3978a', road: '#3c3a3d', line: '#e8e2d0', style: 'asphalt', tile: 42, wet: 0, zebra: true },
    lamp: '#ffcf8a', lampStyle: 'lantern', grade: ['rgba(70,40,130,.28)', 'rgba(255,140,40,.26)'], weather: 'dust',
    car: { body: '#ecebe6', stripe: '#c8102e', sign: 'TAXI' }, special: 'kiosk'
  },
  paris: {
    sky: [[0, '#060a1c'], [.5, '#131b3e'], [.8, '#2a2f5e'], [1, '#55426e']],
    moon: { x: .2, y: 86, r: 22, c: '#f4f0dc', glow: '#9fb4ff' }, stars: 150,
    clouds: { n: 5, c: '#2a3260', c2: '#101533', a: .7, y0: 60, y1: 240 },
    far: '#181f44', haze: '#232a5c', hazeA: .4, farLit: .55,
    walls: ['#77705f', '#6c6658', '#807a6a', '#666258'], trim: '#948c7a', frame: '#17161b',
    glass: ['#0e1526', '#1c2440'], lit: ['#ffcf7a', '#ffe0a0', '#ffb65c', '#dbe8ff'], litP: .42, roof: 'mansard', roofCol: '#2a2f3d',
    st: { mat: 'stone', bays: ['cafe', 'shop', 'door', 'shop', 'arch', 'shutter'], upper: 'balcony', shutters: null },
    shopCols: ['#5a1a1f', '#16324a', '#1d3a2a', '#2a2420', '#3a2a4a'], shopNames: ['TABAC', 'BOULANGERIE', 'CAFÉ DE LA MORT', 'BRASSERIE', 'FROMAGERIE', 'LIBRAIRIE', 'BISTROT', 'PHARMACIE'],
    awnP: .7, awnCols: ['#8f1d22', '#1f3d2f', '#1c2c52'], doorCols: ['#1f3a4a', '#2a2a2e', '#4a1f1f'], shopLit: .8,
    slogans: ['VOTEZ MORT', 'LIBERTÉ', 'DES CERVEAUX', 'LA RÉPUBLIQUE', 'ENCORE'], slogans2: ['POUR TOUS', 'ÉGALITÉ CERVEAUX', 'EN MARCHE LENTE', 'DES MORTS', 'ET ENCORE'],
    hoardCol: '#2c4a3a', hoardTxt: 'TRAVAUX', scaf: 'SANS PERMIS', foliage: '#16241c', foliage2: '#243a2a',
    ground: { walk: '#56525a', road: '#34333a', line: '#b9b4a6', style: 'cobble', tile: 38, wet: .4 },
    lamp: '#ffc070', lampStyle: 'lantern', grade: ['rgba(20,30,110,.3)', 'rgba(255,170,80,.14)'], weather: 'none', night: true,
    car: { body: '#3d4450', stripe: null, sign: null }, special: 'morris'
  },
  londres: {
    sky: [[0, '#39424b'], [.5, '#5b666e'], [.85, '#8a9296'], [1, '#aeb0a6']],
    stars: 0, clouds: { n: 12, c: '#6a747b', c2: '#2c333a', a: .85, y0: 0, y1: 300 },
    far: '#566068', haze: '#8d979b', hazeA: .46, farLit: .3,
    walls: ['#6e4a3a', '#7a5a45', '#5a4038', '#8a7a5c', '#4a4442'], trim: '#cfc8b8', frame: '#e8e4da',
    glass: ['#2a343c', '#56636b'], lit: ['#ffd58a', '#ffe7b5'], litP: .38, roof: 'chimneys', roofCol: '#33373c',
    st: { mat: 'brick', bays: ['pub', 'shop', 'door', 'shutter', 'shop', 'arch'], upper: 'sash', shutters: null },
    shopCols: ['#143024', '#5a1418', '#101a30', '#141414', '#3a2a14'], shopNames: ['THE WHIP & BALLOT', 'FISH & CHIPS', 'BOOKMAKER', 'OFF LICENCE', 'THE ROTTEN BOROUGH', 'NEWSAGENT', 'TAILOR', 'THE HUNG PARLIAMENT'],
    awnP: .25, awnCols: ['#1c3a2a', '#6a1a1a'], doorCols: ['#141414', '#5a1418', '#12263a', '#1c3a2a'], shopLit: .75,
    slogans: ['VOTE UNDEAD', 'BRAINS', 'TAX THE LIVING', 'ORDER!', 'KEEP CALM'], slogans2: ['FOR ALL', 'AND EAT ON', 'ORDER!', 'NO REFUNDS', 'CARRY ON ROTTING'],
    hoardCol: '#22324a', hoardTxt: 'KEEP OUT', scaf: 'NO PERMIT', foliage: '#1f2c22', foliage2: '#34443a',
    ground: { walk: '#6c6e70', road: '#2c2f33', line: '#e6c62a', style: 'asphalt', tile: 46, wet: .85, yellow: true },
    lamp: '#ffe2a8', lampStyle: 'lantern', grade: ['rgba(40,80,100,.3)', 'rgba(140,160,130,.16)'], weather: 'rain',
    car: { body: '#151517', stripe: null, sign: 'TAXI', cab: true }, special: 'phonebox'
  },
  washington: {
    sky: [[0, '#1b1626'], [.4, '#4a2238'], [.68, '#a23a36'], [.88, '#e8793a'], [1, '#ffc27a']],
    sun: { x: .28, y: 392, r: 30, c: '#ffe1b0', glow: '#ff6a2a' }, stars: 40,
    clouds: { n: 10, c: '#b8453a', c2: '#2a1626', a: .8, y0: 10, y1: 280 },
    far: '#3a2233', haze: '#9a4a40', hazeA: .32, farLit: .25,
    walls: ['#cfcabd', '#bdb8ac', '#d8d3c6', '#a9a59b'], trim: '#e6e1d4', frame: '#2a2622',
    glass: ['#28202e', '#7a3c38'], lit: ['#ffd9a0', '#fff0c8'], litP: .2, roof: 'flat', roofCol: '#8f8a80',
    st: { mat: 'marble', bays: ['columns', 'door', 'columns', 'shop', 'shutter'], upper: 'pediment', shutters: null },
    shopCols: ['#1f2a44', '#3a1a1a', '#1a2a22', '#2a2622'], shopNames: ['LOBBY & SONS', 'DINER', 'PAWN SHOP', 'FEDERAL BANK', 'LIQUOR', 'THINK TANK', 'SUPER PAC', 'K STREET GRILL'],
    awnP: .3, awnCols: ['#1f2f6f', '#8f1d22'], doorCols: ['#3a2a1a', '#22262e', '#4a3a22'], shopLit: .5,
    slogans: ['VOTE ZOMBIE', 'FREE BRAINS', 'WE THE DEAD', 'FILIBUSTER', 'LOBBY'], slogans2: ['FOREVER', 'FOR DONORS', 'OF THE PEOPLE', 'TILL YOU DROP', 'HARDER'],
    hoardCol: '#4a4d52', hoardTxt: 'NO ENTRY', scaf: 'UNLICENSED', foliage: '#2a1f26', foliage2: '#4a2a30',
    ground: { walk: '#a8a39a', road: '#4a4850', line: '#e8e2d0', style: 'concrete', tile: 64, wet: .15 },
    lamp: '#fff1d0', lampStyle: 'globe', grade: ['rgba(70,10,70,.3)', 'rgba(255,90,40,.24)'], weather: 'ash', storm: true,
    car: { body: '#0e0e10', stripe: null, sign: null, suv: true }, special: 'flags'
  },
  tokio: {
    sky: [[0, '#05040f'], [.5, '#150b2e'], [.84, '#3a1552'], [1, '#7a2262']],
    moon: { x: .82, y: 70, r: 16, c: '#ffe9f2', glow: '#ff7ad0' }, stars: 60,
    clouds: { n: 5, c: '#4a1e62', c2: '#120a26', a: .6, y0: 60, y1: 240 },
    far: '#1b1238', haze: '#4a1c6a', hazeA: .34, farLit: .8,
    walls: ['#3a3d4a', '#2e3440', '#454552', '#33303d', '#3d3640'], trim: '#565a66', frame: '#0e0e12',
    glass: ['#0c1220', '#1a2a44'], lit: ['#9fe8ff', '#ffd27a', '#ff8fd0', '#f4f4ff'], litP: .55, roof: 'neo', roofCol: '#22242c',
    neon: ['#ff2d95', '#00e5ff', '#ffe600', '#7cff5a', '#ff5a2d', '#b35cff'],
    st: { mat: 'tile', bays: ['neon', 'shutter', 'neon', 'shop', 'door', 'neon'], upper: 'signs', shutters: null },
    shopCols: ['#1a1c24', '#2a1420', '#14222a', '#241c14'], shopNames: ['ラーメン', '居酒屋', 'カラオケ', '寿司', 'パチンコ', '薬局', '焼肉', 'ゲーム'],
    kana: ['ラーメン', 'カラオケ', 'ホテル', 'パチンコ', '居酒屋', '寿司', '酒', '薬', '東京', 'ビール', '焼肉', 'ゲーム', '国会'],
    awnP: .15, awnCols: ['#8f1d22', '#14324a'], doorCols: ['#22262e', '#3a2a1a'], shopLit: .95,
    slogans: ['ゾンビ党', '投票', '脳', '国会', 'DIET'], slogans2: ['万歳', 'ZOMBIE', '増税', '脳みそ', 'OF MEAT'],
    hoardCol: '#d8d8d2', hoardTxt: '工事中', scaf: '無許可', foliage: '#3a1f34', foliage2: '#ff9ec8',
    ground: { walk: '#3c3e48', road: '#191a22', line: '#e8e8f0', style: 'asphalt', tile: 40, wet: 1, kanji: true },
    lamp: '#cfe8ff', lampStyle: 'modern', grade: ['rgba(90,0,170,.26)', 'rgba(0,200,255,.13)'], weather: 'petals', night: true,
    car: { body: '#e6c21a', stripe: '#1f7a3a', sign: 'タクシー' }, special: 'vending'
  }
};

/* ---------- piezas comunes ---------- */
function stains(g, w, r, y0, y1) {
  const n = Math.ceil(w / 55);
  for (let i = 0; i < n; i++) {
    const x = r() * w, len = r.r(30, 150), ww = r.r(3, 12), y = r.p([y0, 202, 172]);
    g.fillStyle = vgrad(g, y, y + len, [[0, 'rgba(0,0,0,.2)'], [1, 'rgba(0,0,0,0)']]);
    g.fillRect(x, y, ww, Math.min(len, y1 - y));
  }
}

function win(g, x, y, w, h, T, r, o = {}) {
  const wall = o.wall || '#888888';
  g.fillStyle = shade(wall, -.5); g.fillRect(x - 2, y - 2, w + 4, h + 4);
  const lit = r.c(o.litP !== undefined ? o.litP : T.litP);
  if (lit) { const c = r.p(T.lit); g.fillStyle = vgrad(g, y, y + h, [[0, shade(c, .2)], [1, shade(c, -.3)]]); }
  else g.fillStyle = vgrad(g, y, y + h, [[0, T.glass[0]], [1, T.glass[1]]]);
  g.fillRect(x, y, w, h);
  if (lit) { g.fillStyle = 'rgba(60,20,0,.22)'; g.fillRect(x, y, w * r.r(.15, .4), h); if (r.c(.3)) g.fillRect(x + w * .55, y + h * .45, w * .3, h * .55); }
  else { g.fillStyle = 'rgba(255,255,255,.08)'; poly(g, [x, y + h * .7, x + w * .7, y, x + w, y, x + w, y + h * .15, x, y + h]); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, y, w, Math.min(5, h * .12));
  g.strokeStyle = o.frame || T.frame; g.lineWidth = o.fw || 1.6;
  g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h);
  const bars = o.bars || 0; for (let i = 1; i <= bars; i++) { g.moveTo(x, y + h * i / (bars + 1)); g.lineTo(x + w, y + h * i / (bars + 1)); }
  g.stroke();
  if (o.sill !== false) { g.fillStyle = shade(wall, .22); g.fillRect(x - 5, y + h + 1, w + 10, 3.5); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 5, y + h + 4.5, w + 10, 2.5); }
  if (lit && o.glow !== false) glow(g, x + w / 2, y + h / 2, Math.max(w, h) * 1.1, r.p(T.lit), .16);
  return lit;
}

function railing(g, x, y, w, h, o = {}) {
  g.fillStyle = o.slab || '#8a8378'; g.fillRect(x - 3, y + h, w + 6, 5); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 3, y + h + 5, w + 6, 3);
  g.strokeStyle = '#111215'; g.lineWidth = 1.3;
  g.beginPath(); for (let i = 0; i <= w; i += 5) { g.moveTo(x + i, y); g.lineTo(x + i, y + h); } g.stroke();
  g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + w + 2, y); g.moveTo(x - 2, y + h - 3); g.lineTo(x + w + 2, y + h - 3); g.stroke();
  g.lineWidth = 1; g.beginPath(); for (let i = 6; i < w - 4; i += 12) { g.moveTo(x + i + 4, y + h * .5); g.arc(x + i, y + h * .5, 4, 0, TAU); } g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = .7; g.beginPath(); g.moveTo(x - 2, y - 1); g.lineTo(x + w + 2, y - 1); g.stroke();
}

function awning(g, x, y, w, col, r) {
  const d = 36;
  g.save();
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + 7, y + d); g.lineTo(x - 7, y + d); g.closePath(); g.clip();
  g.fillStyle = col; g.fillRect(x - 8, y, w + 16, d);
  g.fillStyle = 'rgba(245,238,220,.9)'; const n = Math.round(w / 16);
  for (let i = 0; i < n; i += 2) { const a = i / n, b = (i + 1) / n; poly(g, [x + a * w, y, x + b * w, y, x - 7 + b * (w + 14), y + d, x - 7 + a * (w + 14), y + d]); g.fill(); }
  g.fillStyle = vgrad(g, y, y + d, [[0, 'rgba(0,0,0,.35)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.25)']]); g.fillRect(x - 8, y, w + 16, d);
  g.restore();
  g.fillStyle = shade(col, -.2); for (let i = -7; i < w + 7; i += 9) { g.beginPath(); g.arc(x + i + 4.5, y + d, 4.5, 0, PI); g.fill(); }
  g.fillStyle = vgrad(g, y + d, y + d + 40, [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(x - 4, y + d + 4, w + 8, 40);
}

function poster(g, x, y, w, h, r, T) {
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(r.r(-.06, .06)); g.translate(-w / 2, -h / 2);
  const bgs = ['#d9c36a', '#b3121d', '#1f3f7a', '#e8e2d0', '#2e7d4f', '#e07a1f'], bi = r.i(0, 5), light = bi === 0 || bi === 3;
  g.fillStyle = bgs[bi]; g.fillRect(0, 0, w, h);
  g.fillStyle = light ? '#26262a' : '#101014'; g.beginPath(); g.ellipse(w / 2, h * .86, w * .44, h * .3, 0, PI, TAU); g.fill();
  g.fillStyle = '#e8e2d0'; poly(g, [w * .44, h * .6, w * .56, h * .6, w * .5, h * .78]); g.fill();
  g.fillStyle = r.p(['#b3121d', '#c9a227', '#1f4ea8']); poly(g, [w * .48, h * .62, w * .52, h * .62, w * .53, h * .8, w * .47, h * .8]); g.fill();
  g.fillStyle = r.p(ZPAL.skins); g.beginPath(); g.ellipse(w / 2, h * .44, w * .19, h * .17, 0, 0, TAU); g.fill();
  g.fillStyle = '#ffe9a0'; g.fillRect(w * .39, h * .41, w * .07, h * .025); g.fillRect(w * .54, h * .41, w * .07, h * .025);
  g.fillStyle = '#1a0606'; g.fillRect(w * .42, h * .5, w * .16, h * .035);
  g.fillStyle = light ? '#15151a' : '#ffffff'; g.textAlign = 'center';
  g.font = `bold ${Math.round(h * .15)}px Impact, "Arial Narrow", sans-serif`; g.fillText(r.p(T.slogans), w / 2, h * .2, w - 4);
  g.font = `bold ${Math.round(h * .1)}px Impact, "Arial Narrow", sans-serif`; g.fillText(r.p(T.slogans2), w / 2, h * .975, w - 4);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 1.5, h);
  if (r.c(.4)) { g.fillStyle = 'rgba(0,0,0,.35)'; poly(g, [w, 0, w - w * .3, 0, w, h * .22]); g.fill(); }
  g.restore();
}

function graffiti(g, x, y, w, h, r) {
  const cols = ['#ff2d95', '#00e5ff', '#ffe600', '#7cff5a', '#ffffff', '#ff5a2d', '#b3121d'];
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const n = r.i(1, 3);
  for (let k = 0; k < n; k++) {
    g.strokeStyle = r.p(cols); g.lineWidth = r.r(2.5, 5); g.globalAlpha = .85;
    let px = x + r() * w * .6, py = y + r.r(.2, .8) * h;
    g.beginPath(); g.moveTo(px, py);
    for (let i = 0; i < 7; i++) { const nx = px + r.r(6, 20), ny = y + r.r(.15, .85) * h; g.quadraticCurveTo(px + r.r(-8, 14), py + r.r(-18, 18), nx, ny); px = nx; py = ny; }
    g.stroke();
    g.lineWidth = 1.4; g.beginPath(); g.moveTo(px, py); g.lineTo(px + r.r(-2, 2), py + r.r(10, 30)); g.stroke();
  }
  g.restore();
}

function tree(g, x, T, r, h = 300) {
  g.fillStyle = hgrad(g, x - 9, x + 9, [[0, '#17110d'], [.6, '#3d2f24'], [1, '#1f1712']]);
  poly(g, [x - 9, WALL_BASE, x + 9, WALL_BASE, x + 5, WALL_BASE - h * .55, x - 5, WALL_BASE - h * .55]); g.fill();
  g.strokeStyle = '#241a14'; g.lineWidth = 5; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x, WALL_BASE - h * (.45 + i * .06)); g.lineTo(x + r.r(-60, 60), WALL_BASE - h * r.r(.65, .9)); g.stroke(); }
  for (let i = 0; i < 26; i++) {
    const cx = x + r.r(-85, 85), cy = WALL_BASE - h * r.r(.55, 1.02), rad = r.r(20, 44);
    g.fillStyle = rgrad(g, cx - rad * .3, cy - rad * .3, 2, rad, [[0, mix(T.foliage, T.foliage2, r.r(.3, .9))], [1, T.foliage]]);
    g.save(); g.translate(cx, cy); blob(g, r, 10, rad, .5); g.fill(); g.restore();
  }
}

/* ---------- edificios de fondo ---------- */
function farBox(g, w, h, T, r, kinds) {
  const y = FARB - h, c = mix(T.far, T.haze, r.r(0, .32));
  g.fillStyle = vgrad(g, y - 20, FARB, [[0, c], [1, mix(c, T.haze, .6)]]);
  const kind = r.p(kinds);
  g.fillRect(0, y, w, h);
  if (kind === 'box') { if (r.c(.35)) g.fillRect(w * .25, y - 7, w * .5, 7); if (r.c(.25)) g.fillRect(w / 2 - .6, y - 22, 1.2, 22); }
  else if (kind === 'gable') { poly(g, [-2, y, w / 2, y - w * .32, w + 2, y]); g.fill(); g.fillRect(w * .7, y - w * .3, 3, w * .2); }
  else if (kind === 'mansard') { poly(g, [0, y, 3, y - 10, w - 3, y - 10, w, y]); g.fill(); g.fillRect(w * .2, y - 15, 3, 6); g.fillRect(w * .7, y - 16, 4, 7); }
  else if (kind === 'step') { g.fillRect(w * .15, y - h * .18, w * .7, h * .18); g.fillRect(w * .35, y - h * .3, w * .3, h * .12); g.fillRect(w / 2 - .6, y - h * .3 - 16, 1.2, 16); }
  else if (kind === 'dome') { g.beginPath(); g.ellipse(w / 2, y, w * .3, w * .34, 0, PI, TAU); g.fill(); g.fillRect(w / 2 - 1, y - w * .34 - 8, 2, 8); }
  if (T.farLit > 0) {
    const n = Math.floor(w * h / 90 * T.farLit);
    for (let i = 0; i < n; i++) { g.fillStyle = rgba(r.p(T.lit), r.r(.35, .9)); g.fillRect(2 + r() * (w - 5), y + 3 + r() * (h - 8), 1.5, 2); }
  }
  if (kind === 'step' && T.night) { g.fillStyle = '#ff3b2f'; g.fillRect(w / 2 - 1, y - h * .3 - 18, 2, 2); }
}

function midBldg(g, w, h, T, r) {
  const top = MIDB - h, wall = r.p(T.walls);
  g.fillStyle = vgrad(g, top, MIDB, [[0, shade(wall, .05)], [1, shade(wall, -.32)]]); g.fillRect(0, top, w, h);
  const fh = 25, gf = 32, rows = Math.max(1, Math.floor((h - gf - 8) / fh)), cols = Math.max(1, Math.floor((w - 8) / 17)), cw = (w - 8) / cols;
  for (let i = 0; i < rows; i++) {
    const y = top + 9 + i * fh;
    for (let j = 0; j < cols; j++) {
      const x = 4 + j * cw + cw * .24, ww = cw * .52, hh = fh * .62;
      g.fillStyle = shade(wall, -.5); g.fillRect(x - 1, y - 1, ww + 2, hh + 2);
      const lit = r.c(T.litP);
      g.fillStyle = lit ? r.p(T.lit) : vgrad(g, y, y + hh, [[0, T.glass[0]], [1, T.glass[1]]]); g.fillRect(x, y, ww, hh);
      if (lit) { g.fillStyle = 'rgba(80,30,0,.25)'; g.fillRect(x, y, ww * .4, hh); }
      g.fillStyle = shade(wall, .2); g.fillRect(x - 2, y + hh + 1, ww + 4, 1.5);
      if (T.st.upper === 'balcony' && r.c(.5)) { g.fillStyle = '#16171a'; g.fillRect(x - 2, y + hh - 5, ww + 4, 1); g.fillRect(x - 2, y + hh - 5, 1, 6); g.fillRect(x + ww + 1, y + hh - 5, 1, 6); }
    }
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y + fh * .8, w, 1.3); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y + fh * .8 - 1, w, 1);
  }
  // cornisa y cubierta
  g.fillStyle = shade(wall, .22); g.fillRect(-2, top - 3, w + 4, 4);
  if (T.roof === 'tile') { g.fillStyle = vgrad(g, top - 13, top, [[0, shade(T.roofCol, .1)], [1, shade(T.roofCol, -.25)]]); poly(g, [-2, top - 3, 4, top - 13, w - 4, top - 13, w + 2, top - 3]); g.fill(); if (r.c(.2)) { g.fillStyle = '#3a4046'; g.beginPath(); g.ellipse(w * .5, top - 13, 11, 16, 0, PI, TAU); g.fill(); g.fillStyle = '#c9a227'; g.fillRect(w * .5 - 1, top - 36, 2, 8); } }
  else if (T.roof === 'mansard') {
    g.fillStyle = vgrad(g, top - 24, top, [[0, shade(T.roofCol, .12)], [1, shade(T.roofCol, -.2)]]); poly(g, [-1, top - 3, 5, top - 24, w - 5, top - 24, w + 1, top - 3]); g.fill();
    for (let j = 0; j < cols; j += 2) { const x = 4 + j * cw + cw * .3; g.fillStyle = shade(wall, -.1); g.fillRect(x - 1, top - 19, cw * .5 + 2, 13); g.fillStyle = r.c(.4) ? r.p(T.lit) : T.glass[0]; g.fillRect(x, top - 17, cw * .5, 10); }
    for (let j = 0; j < 2; j++) { const x = r.r(6, w - 14); g.fillStyle = '#5a3a30'; g.fillRect(x, top - 34, 8, 12); g.fillStyle = '#8a5a48'; g.fillRect(x + 1, top - 38, 2, 4); g.fillRect(x + 5, top - 38, 2, 4); }
  }
  else if (T.roof === 'chimneys') { g.fillStyle = T.roofCol; poly(g, [-1, top - 3, 4, top - 12, w - 4, top - 12, w + 1, top - 3]); g.fill(); for (let j = 0; j < 2; j++) { const x = r.r(4, w - 16); g.fillStyle = shade(wall, -.15); g.fillRect(x, top - 28, 11, 18); g.fillStyle = '#a0603a'; for (let k = 0; k < 3; k++) g.fillRect(x + 1 + k * 3.5, top - 33, 2.2, 5); } }
  else if (T.roof === 'flat') { g.fillStyle = shade(wall, .1); for (let x = 2; x < w - 2; x += 5) g.fillRect(x, top - 9, 2, 6); g.fillRect(-1, top - 10, w + 2, 1.6); }
  else if (T.roof === 'neo') {
    g.fillStyle = '#16171c'; g.fillRect(w * .15, top - 9, w * .3, 6); g.fillRect(w * .7, top - 20, 1.5, 17);
    if (r.c(.6)) { const c = r.p(T.neon), bw = Math.min(w - 6, r.r(30, 60)), bx = (w - bw) / 2; g.fillStyle = '#0c0c10'; g.fillRect(bx, top - 34, bw, 26); g.fillStyle = rgba(c, .9); g.fillRect(bx + 2, top - 32, bw - 4, 22); g.fillStyle = '#0c0c10'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText(r.p(T.kana), bx + bw / 2, top - 15, bw - 6); glow(g, bx + bw / 2, top - 21, bw, c, .35); }
    if (r.c(.7)) { const c = r.p(T.neon), sx = r.c(.5) ? 2 : w - 13, sh2 = Math.min(h - 50, r.r(60, 120)); g.fillStyle = rgba(c, .92); g.fillRect(sx, top + 12, 11, sh2); g.fillStyle = '#101014'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; const s = r.p(T.kana); for (let k = 0; k < s.length && k * 12 < sh2 - 10; k++) g.fillText(s[k], sx + 5.5, top + 24 + k * 12); glow(g, sx + 5, top + 12 + sh2 / 2, sh2 * .7, c, .28); }
  }
  // bajos
  g.fillStyle = shade(wall, -.5); g.fillRect(0, MIDB - gf, w, gf);
  for (let j = 0; j < cols; j += 2) { const x = 4 + j * cw; const lit = r.c(T.shopLit || .4); g.fillStyle = lit ? r.p(T.lit) : T.glass[0]; g.fillRect(x, MIDB - gf + 8, cw * 1.6, gf - 12); if (r.c(.4)) { g.fillStyle = r.p(T.awnCols); g.fillRect(x - 1, MIDB - gf + 3, cw * 1.6 + 2, 6); } }
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(w - 4, top, 4, h);
  tex(g, -4, top - 40, w + 8, h + 40, .9);
}

/* ---------- monumentos ---------- */
function lmAlcala(g, W) {
  const H = W * .5, st = '#d2c4ae';
  g.fillStyle = vgrad(g, -H * 1.1, 0, [[0, shade(st, .12)], [1, shade(st, -.3)]]);
  g.fillRect(-W / 2, -H * .74, W, H * .74); g.fillRect(-W * .17, -H * .96, W * .34, H * .24);
  poly(g, [-W * .16, -H * .96, 0, -H * 1.08, W * .16, -H * .96]); g.fill();
  g.fillStyle = shade(st, .25); g.fillRect(-W / 2 - 3, -H * .77, W + 6, H * .04); g.fillRect(-W * .185, -H * .985, W * .37, H * .035);
  g.fillStyle = shade(st, -.4); g.fillRect(-W / 2, -H * .73, W, H * .022); g.fillRect(-W * .1, -H * .92, W * .2, H * .11);
  g.globalCompositeOperation = 'destination-out';
  const aw = W * .115;
  for (const c of [-.2, 0, .2]) { const x = c * W; g.beginPath(); g.moveTo(x - aw / 2, 1); g.lineTo(x - aw / 2, -H * .42); g.arc(x, -H * .42, aw / 2, PI, TAU); g.lineTo(x + aw / 2, 1); g.fill(); }
  for (const c of [-.39, .39]) g.fillRect(c * W - W * .045, -H * .44, W * .09, H * .45);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = shade(st, .2); for (const c of [-.475, -.305, -.285, -.115, -.095, .095, .115, .285, .305, .475]) g.fillRect(c * W - W * .007, -H * .72, W * .014, H * .72);
  g.fillStyle = 'rgba(0,0,0,.25)'; for (const c of [-.475, -.305, -.285, -.115, -.095, .095, .115, .285, .305, .475]) g.fillRect(c * W + W * .007, -H * .72, W * .006, H * .72);
  g.fillStyle = shade(st, -.12); for (const c of [-.42, -.28, .28, .42]) { g.beginPath(); g.ellipse(c * W, -H * .82, W * .018, H * .07, 0, 0, TAU); g.fill(); }
  tex(g, -W / 2 - 4, -H * 1.1, W + 8, H * 1.1, 1);
}

function lmTower(g, H, o) {
  const hw = t => Math.max(H * .006, H * o.base / 2 * Math.exp(-o.k * t)), top = H * .86, N = 26;
  g.save(); g.lineCap = 'round';
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = H * .035; }
  g.fillStyle = rgba(o.col, .2); g.beginPath(); g.moveTo(-hw(0), 0);
  for (let i = 1; i <= N; i++) g.lineTo(-hw(i / N), -i / N * top);
  for (let i = N; i >= 0; i--) g.lineTo(hw(i / N), -i / N * top);
  g.closePath(); g.fill();
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N, y0 = -t0 * top, y1 = -t1 * top, a = hw(t0), b = hw(t1);
    g.strokeStyle = (o.col2 && i % 4 > 1) ? o.col2 : o.col;
    g.lineWidth = Math.max(.9, H * .0045); g.beginPath(); g.moveTo(-a, y0); g.lineTo(-b, y1); g.moveTo(a, y0); g.lineTo(b, y1); g.stroke();
    g.lineWidth = Math.max(.5, H * .0024); g.beginPath(); g.moveTo(-a, y0); g.lineTo(b, y1); g.moveTo(a, y0); g.lineTo(-b, y1); g.moveTo(-b, y1); g.lineTo(b, y1); g.stroke();
  }
  g.shadowBlur = 0;
  const aw = hw(0) * .6, ah = H * .12;
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(0, 2, aw, ah, 0, PI, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = H * .03; }
  g.strokeStyle = o.col; g.lineWidth = Math.max(1, H * .006); g.beginPath(); g.ellipse(0, 2, aw, ah, 0, PI, TAU); g.stroke();
  for (const d of o.decks) { const y = -d[0] * top, w = hw(d[0]) * d[1]; g.fillStyle = d[3] || o.col; g.fillRect(-w, y - d[2] * H, w * 2, d[2] * H); }
  g.strokeStyle = o.col; g.lineWidth = Math.max(1, H * .005); g.beginPath(); g.moveTo(0, -top); g.lineTo(0, -H); g.stroke();
  g.restore();
}

function lmArc(g, W) {
  const H = W * 1.02;
  g.fillStyle = vgrad(g, -H, 0, [[0, '#7d7566'], [.5, '#b5a583'], [1, '#e6d19c']]); g.fillRect(-W / 2, -H, W, H);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(-W / 2, -H * .8, W, H * .03); g.fillRect(-W / 2, -H * .995, W, H * .03);
  g.fillStyle = 'rgba(255,240,200,.3)'; g.fillRect(-W / 2 - 3, -H * .83, W + 6, H * .03); g.fillRect(-W / 2 - 3, -H * 1.02, W + 6, H * .03);
  const aw = W * .36;
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-aw / 2, 1); g.lineTo(-aw / 2, -H * .47); g.arc(0, -H * .47, aw / 2, PI, TAU); g.lineTo(aw / 2, 1); g.fill(); g.globalCompositeOperation = 'source-over';
  g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = W * .02; g.beginPath(); g.moveTo(-aw / 2, 0); g.lineTo(-aw / 2, -H * .47); g.arc(0, -H * .47, aw / 2, PI, TAU); g.lineTo(aw / 2, 0); g.stroke();
  g.fillStyle = 'rgba(70,50,30,.45)';
  for (const s of [-1, 1]) { g.save(); g.translate(s * W * .34, -H * .2); blob(g, RNG(9 + s), 9, W * .1, .5); g.fill(); g.restore(); g.fillRect(s * W * .34 - W * .09, -H * .7, W * .18, H * .14); }
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-W * .4 + i * W * .1, -H * .91, W * .022, 0, TAU); g.fill(); }
  tex(g, -W / 2 - 4, -H - 6, W + 8, H + 6, 1);
}

function lmNotreDame(g, W, col, lit) {
  const H = W * .95; g.fillStyle = col;
  g.fillRect(-W * .45, -H, W * .3, H); g.fillRect(W * .15, -H, W * .3, H); g.fillRect(-W * .16, -H * .62, W * .32, H * .62);
  poly(g, [-W * .16, -H * .62, 0, -H * .76, W * .16, -H * .62]); g.fill();
  g.fillRect(W * .45, -H * .5, W * 1.1, H * .5); poly(g, [W * .45, -H * .5, W * .5, -H * .62, W * 1.5, -H * .62, W * 1.55, -H * .5]); g.fill();
  poly(g, [W * .98, -H * .62, W * 1.0, -H * 1.25, W * 1.02, -H * .62]); g.fill();
  for (let i = 0; i < 5; i++) { poly(g, [W * (.6 + i * .2), -H * .5, W * (.66 + i * .2), 0, W * (.56 + i * .2), 0]); g.fill(); }
  g.fillStyle = rgba(lit, .85); g.beginPath(); g.arc(0, -H * .46, W * .075, 0, TAU); g.fill(); glow(g, 0, -H * .46, W * .3, lit, .4);
  g.fillStyle = rgba(lit, .6); for (const s of [-.3, .3]) { g.fillRect(s * W - W * .03, -H * .85, W * .025, H * .16); g.fillRect(s * W + W * .01, -H * .85, W * .025, H * .16); }
}

function lmBigBen(g, H) {
  const W = H * .17, st = '#b89a62';
  g.fillStyle = hgrad(g, -W / 2, W / 2, [[0, shade(st, .12)], [.6, st], [1, shade(st, -.4)]]); g.fillRect(-W / 2, -H * .74, W, H * .74);
  g.strokeStyle = 'rgba(40,25,5,.4)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 7; i++) { g.moveTo(-W / 2 + i * W / 7, -H * .72); g.lineTo(-W / 2 + i * W / 7, 0); } g.stroke();
  g.fillStyle = 'rgba(40,25,5,.35)'; for (let i = 0; i < 9; i++) g.fillRect(-W / 2, -H * .08 * i - 3, W, 2);
  g.fillStyle = hgrad(g, -W * .58, W * .58, [[0, shade(st, .18)], [.6, st], [1, shade(st, -.4)]]); g.fillRect(-W * .58, -H * .87, W * 1.16, H * .14);
  g.fillStyle = '#2b2416'; g.beginPath(); g.arc(0, -H * .8, W * .44, 0, TAU); g.fill();
  g.fillStyle = '#fff4cf'; g.beginPath(); g.arc(0, -H * .8, W * .38, 0, TAU); g.fill();
  g.strokeStyle = '#2b2416'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -H * .8); g.lineTo(0, -H * .8 - W * .3); g.moveTo(0, -H * .8); g.lineTo(W * .2, -H * .8 + W * .1); g.stroke();
  g.lineWidth = .8; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * W * .3, -H * .8 + Math.sin(a) * W * .3); g.lineTo(Math.cos(a) * W * .36, -H * .8 + Math.sin(a) * W * .36); g.stroke(); }
  glow(g, 0, -H * .8, W * 1.6, '#ffe9a8', .5);
  g.fillStyle = shade(st, -.1); g.fillRect(-W * .52, -H * .905, W * 1.04, H * .04); g.fillStyle = '#231c10'; for (let i = 0; i < 5; i++) g.fillRect(-W * .44 + i * W * .19, -H * .9, W * .1, H * .03);
  g.fillStyle = hgrad(g, -W * .58, W * .58, [[0, '#566068'], [1, '#22272c']]);
  poly(g, [-W * .58, -H * .905, -W * .3, -H * .95, W * .3, -H * .95, W * .58, -H * .905]); g.fill();
  g.fillStyle = shade(st, .05); g.fillRect(-W * .26, -H * .97, W * .52, H * .025);
  g.fillStyle = '#2b3036'; poly(g, [-W * .28, -H * .97, 0, -H * 1.045, W * .28, -H * .97]); g.fill();
  g.fillStyle = '#c9a227'; g.fillRect(-.8, -H * 1.07, 1.6, H * .03);
  tex(g, -W, -H * 1.08, W * 2, H * 1.08, 1);
}

function lmParliament(g, W, H, T, r) {
  const st = '#a88d5c';
  g.fillStyle = vgrad(g, -H, 0, [[0, shade(st, .08)], [1, shade(st, -.38)]]); g.fillRect(0, -H, W, H);
  for (let x = 6; x < W - 6; x += 13) {
    g.fillStyle = r.c(.3) ? '#ffe0a0' : '#2a2216'; g.fillRect(x, -H * .72, 5, H * .3); g.beginPath(); g.arc(x + 2.5, -H * .72, 2.5, PI, TAU); g.fill();
    g.fillStyle = r.c(.25) ? '#ffe0a0' : '#2a2216'; g.fillRect(x, -H * .34, 5, H * .22);
    g.fillStyle = shade(st, -.1); g.fillRect(x - 3.6, -H - 12, 2.2, H + 12); poly(g, [x - 5, -H - 12, x - 2.5, -H - 22, x, -H - 12]); g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, -H * .4, W, 2); g.fillRect(0, -H * .78, W, 2);
  g.fillStyle = '#3a4046'; g.fillRect(0, -H - 5, W, 6);
  // torre Victoria y aguja central
  g.fillStyle = hgrad(g, -34, 10, [[0, shade(st, .1)], [1, shade(st, -.4)]]); g.fillRect(-34, -H * 1.9, 44, H * 1.9);
  g.fillStyle = shade(st, -.1); for (const x of [-36, -12, 8]) { g.fillRect(x, -H * 2.02, 5, H * 2.02); poly(g, [x - 1, -H * 2.02, x + 2.5, -H * 2.14, x + 6, -H * 2.02]); g.fill(); }
  g.fillStyle = '#2a2216'; for (let i = 0; i < 4; i++) g.fillRect(-24 + (i % 2) * 14, -H * (1.7 - Math.floor(i / 2) * .5), 6, H * .3);
  g.strokeStyle = '#444'; g.lineWidth = 1; g.beginPath(); g.moveTo(-12, -H * 2.02); g.lineTo(-12, -H * 2.34); g.stroke(); g.fillStyle = '#8f1d22'; g.fillRect(-12, -H * 2.34, 14, 8);
  g.fillStyle = shade(st, -.15); poly(g, [W * .52, -H, W * .55, -H * 1.75, W * .58, -H]); g.fill(); g.fillRect(W * .5, -H * 1.12, W * .1, H * .12);
  tex(g, -40, -H * 2.4, W + 44, H * 2.4, 1);
}

function lmEye(g, R, col) {
  const cy = -R - 16;
  g.strokeStyle = col; g.lineWidth = 2.4; g.beginPath(); g.arc(0, cy, R, 0, TAU); g.stroke();
  g.lineWidth = 1; g.beginPath(); g.arc(0, cy, R * .92, 0, TAU); g.stroke();
  g.lineWidth = .5; g.globalAlpha = .7; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.moveTo(0, cy); g.lineTo(Math.cos(a) * R * .92, cy + Math.sin(a) * R * .92); } g.stroke(); g.globalAlpha = 1;
  g.lineWidth = 3; g.beginPath(); g.moveTo(0, cy); g.lineTo(-R * .5, 0); g.moveTo(0, cy); g.lineTo(-R * .12, 0); g.stroke();
  g.fillStyle = col; g.beginPath(); g.arc(0, cy, 4, 0, TAU); g.fill();
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; g.fillStyle = '#dfe9ee'; g.beginPath(); g.ellipse(Math.cos(a) * (R + 3), cy + Math.sin(a) * (R + 3), 2.6, 1.8, 0, 0, TAU); g.fill(); }
}

function lmTowerBridge(g, S, col) {
  g.fillStyle = col;
  for (const s of [-1, 1]) {
    const x = s * 52 * S;
    g.fillRect(x - 11 * S, -104 * S, 22 * S, 104 * S); poly(g, [x - 12 * S, -104 * S, x, -128 * S, x + 12 * S, -104 * S]); g.fill();
    for (const d of [-11, 9]) { g.fillRect(x + d * S, -114 * S, 3 * S, 14 * S); poly(g, [x + d * S - 1, -114 * S, x + (d + 1.5) * S, -122 * S, x + (d + 3) * S + 1, -114 * S]); g.fill(); }
    g.fillRect(x + s * 96 * S - 6 * S, -40 * S, 12 * S, 40 * S);
  }
  g.fillRect(-52 * S, -86 * S, 104 * S, 4 * S); g.fillRect(-52 * S, -76 * S, 104 * S, 3 * S);
  g.fillRect(-160 * S, -26 * S, 320 * S, 5 * S);
  g.strokeStyle = col; g.lineWidth = 2 * S;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 63 * S, -98 * S); g.quadraticCurveTo(s * 100 * S, -40 * S, s * 148 * S, -38 * S); g.stroke(); g.lineWidth = .7; for (let i = 1; i < 8; i++) { const t = i / 8, x = lerp(63, 148, t) * s * S, y = lerp(lerp(-98, -40, t), lerp(-40, -38, t), t) * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x, -26 * S); g.stroke(); } g.lineWidth = 2 * S; }
}

function lmCapitol(g, W) {
  const H = W * .46, c = '#e9e2d0', sh = '#7d7480';
  const fill = (y0, y1) => vgrad(g, y0, y1, [[0, c], [1, shade(c, -.34)]]);
  g.fillStyle = fill(-H * .3, 0); g.fillRect(-W / 2, -H * .3, W, H * .3); g.fillRect(-W * .2, -H * .4, W * .4, H * .4);
  for (let x = -W * .48; x < W * .48; x += W * .028) { if (Math.abs(x) < W * .12 || Math.abs(Math.abs(x) - W * .38) < W * .08) continue; g.fillStyle = '#3a2f3a'; g.fillRect(x, -H * .24, W * .012, H * .07); g.fillRect(x, -H * .12, W * .012, H * .07); }
  for (const [cx, pw, n] of [[0, W * .22, 8], [-W * .38, W * .15, 6], [W * .38, W * .15, 6]]) {
    const top = -H * (cx ? .3 : .4);
    g.fillStyle = '#3a2f3a'; g.fillRect(cx - pw / 2, top, pw, -top - H * .04);
    g.fillStyle = fill(top - H * .08, top); poly(g, [cx - pw / 2 - 3, top, cx, top - H * .075, cx + pw / 2 + 3, top]); g.fill();
    g.fillRect(cx - pw / 2 - 3, top, pw + 6, H * .025);
    for (let i = 0; i < n; i++) { const x = cx - pw / 2 + (i + .5) * pw / n; g.fillStyle = hgrad(g, x - W * .006, x + W * .006, [[0, c], [1, sh]]); g.fillRect(x - W * .006, top + H * .025, W * .012, -top - H * .065); }
    g.fillStyle = shade(c, -.12); poly(g, [cx - pw / 2 - 6, 0, cx - pw / 2, -H * .045, cx + pw / 2, -H * .045, cx + pw / 2 + 6, 0]); g.fill();
  }
  g.fillStyle = '#3a2f3a'; g.fillRect(-W * .105, -H * .56, W * .21, H * .16);
  for (let i = 0; i < 12; i++) { const x = -W * .1 + (i + .5) * W * .2 / 12; g.fillStyle = hgrad(g, x - W * .005, x + W * .005, [[0, c], [1, sh]]); g.fillRect(x - W * .005, -H * .555, W * .01, H * .15); }
  g.fillStyle = fill(-H * .6, -H * .55); g.fillRect(-W * .112, -H * .575, W * .224, H * .022);
  g.fillStyle = hgrad(g, -W * .09, W * .09, [[0, c], [.55, shade(c, -.1)], [1, sh]]); g.fillRect(-W * .09, -H * .665, W * .18, H * .09);
  g.fillStyle = '#3a2f3a'; for (let i = 0; i < 9; i++) g.fillRect(-W * .082 + i * W * .0195, -H * .65, W * .008, H * .06);
  g.fillStyle = hgrad(g, -W * .09, W * .09, [[0, c], [.55, shade(c, -.1)], [1, sh]]);
  g.beginPath(); g.moveTo(-W * .088, -H * .665); g.bezierCurveTo(-W * .088, -H * .85, -W * .035, -H * .91, 0, -H * .91); g.bezierCurveTo(W * .035, -H * .91, W * .088, -H * .85, W * .088, -H * .665); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(60,40,60,.3)'; g.lineWidth = 1; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * W * .024, -H * .665); g.quadraticCurveTo(i * W * .02, -H * .84, i * W * .004, -H * .91); g.stroke(); }
  g.fillStyle = c; g.fillRect(-W * .016, -H * .975, W * .032, H * .07); g.beginPath(); g.arc(0, -H * .975, W * .017, PI, TAU); g.fill(); g.fillRect(-W * .004, -H * 1.045, W * .008, H * .055);
  glow(g, 0, -H * .7, W * .3, '#fff1d0', .22);
  tex(g, -W / 2 - 8, -H * 1.06, W + 16, H * 1.06, 1);
}

function lmMemorial(g, W) {
  const H = W * .4, c = '#e2dbc9';
  g.fillStyle = vgrad(g, -H, 0, [[0, c], [1, shade(c, -.32)]]); g.fillRect(-W / 2, -H, W, H);
  g.fillStyle = '#33283a'; g.fillRect(-W * .46, -H * .72, W * .92, H * .64);
  for (let i = 0; i < 12; i++) { const x = -W * .46 + (i + .5) * W * .92 / 12; g.fillStyle = hgrad(g, x - W * .016, x + W * .016, [[0, c], [1, shade(c, -.45)]]); g.fillRect(x - W * .016, -H * .72, W * .032, H * .64); }
  g.fillStyle = shade(c, .05); g.fillRect(-W / 2 - 4, -H * .78, W + 8, H * .07); g.fillRect(-W * .4, -H * 1.14, W * .8, H * .14);
  g.fillStyle = shade(c, -.15); poly(g, [-W * .2, 0, -W * .16, -H * .08, W * .16, -H * .08, W * .2, 0]); g.fill();
  tex(g, -W / 2 - 4, -H * 1.2, W + 8, H * 1.2, 1);
}

function lmObelisk(g, H, c) {
  g.fillStyle = hgrad(g, -9, 9, [[0, shade(c, .25)], [.5, c], [.52, shade(c, -.25)], [1, shade(c, -.4)]]);
  poly(g, [-9, 0, 9, 0, 6, -H * .93, 0, -H, -6, -H * .93]); g.fill();
  g.fillStyle = '#ff3b2f'; g.fillRect(-3, -H * .94, 2, 2); g.fillRect(2, -H * .94, 2, 2); glow(g, 0, -H * .94, 14, '#ff3b2f', .6);
}

function lmPagoda(g, W, tiers) {
  let y = 0, w = W;
  g.fillStyle = '#4a4650'; g.fillRect(-w * .62, -8, w * 1.24, 8); y = -8;
  for (let i = 0; i < tiers; i++) {
    const bh = W * .27, rw = w * 1.62;
    g.fillStyle = hgrad(g, -w / 2, w / 2, [[0, '#c23a2c'], [.6, '#9a2a20'], [1, '#5a1410']]); g.fillRect(-w / 2, y - bh, w, bh);
    g.fillStyle = '#e8dcc0'; for (let j = 0; j < 3; j++) g.fillRect(-w * .36 + j * w * .27, y - bh * .78, w * .18, bh * .5);
    g.fillStyle = 'rgba(255,200,110,.75)'; g.fillRect(-w * .09, y - bh * .78, w * .18, bh * .5);
    g.fillStyle = '#2a0c0a'; g.fillRect(-w / 2, y - bh, w, 2);
    y -= bh;
    g.fillStyle = vgrad(g, y - W * .12, y + 6, [[0, '#3a3f4a'], [1, '#14161b']]);
    g.beginPath(); g.moveTo(-rw / 2, y - 3); g.quadraticCurveTo(-rw * .44, y + 6, -rw * .3, y + 5); g.lineTo(rw * .3, y + 5); g.quadraticCurveTo(rw * .44, y + 6, rw / 2, y - 3);
    g.quadraticCurveTo(w * .5, y - 1, w * .37, y - W * .11); g.lineTo(-w * .37, y - W * .11); g.quadraticCurveTo(-w * .5, y - 1, -rw / 2, y - 3); g.closePath(); g.fill();
    g.strokeStyle = '#c9a227'; g.lineWidth = 1; g.beginPath(); g.moveTo(-rw * .3, y + 5); g.lineTo(rw * .3, y + 5); g.stroke();
    y -= W * .11; w *= .84;
  }
  g.strokeStyle = '#c9a227'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.lineTo(0, y - W * .5); g.stroke();
  g.fillStyle = '#c9a227'; for (let i = 0; i < 5; i++) g.fillRect(-4 + i * .5, y - W * .12 - i * W * .07, 8 - i, 2);
}

function lmTorii(g, W, col = '#c8321e') {
  const H = W * .8;
  g.fillStyle = hgrad(g, -W / 2, W / 2, [[0, shade(col, .12)], [.5, col], [1, shade(col, -.4)]]);
  for (const s of [-1, 1]) { poly(g, [s * W * .36 - 6, 0, s * W * .36 + 6, 0, s * W * .33 + 5, -H * .88, s * W * .33 - 5, -H * .88]); g.fill(); g.fillStyle = '#15161a'; g.fillRect(s * W * .36 - 8, -10, 16, 10); g.fillStyle = hgrad(g, -W / 2, W / 2, [[0, shade(col, .12)], [.5, col], [1, shade(col, -.4)]]); }
  g.fillRect(-W * .43, -H * .68, W * .86, H * .065);
  g.beginPath(); g.moveTo(-W * .57, -H * 1.02); g.quadraticCurveTo(0, -H * .93, W * .57, -H * 1.02); g.lineTo(W * .55, -H * .9); g.quadraticCurveTo(0, -H * .83, -W * .55, -H * .9); g.closePath(); g.fill();
  g.fillStyle = '#15161a'; g.beginPath(); g.moveTo(-W * .58, -H * 1.045); g.quadraticCurveTo(0, -H * .955, W * .58, -H * 1.045); g.lineTo(W * .57, -H * 1.0); g.quadraticCurveTo(0, -H * .91, -W * .57, -H * 1.0); g.closePath(); g.fill();
  g.fillStyle = '#15161a'; g.fillRect(-W * .045, -H * .86, W * .09, H * .18); g.fillStyle = '#c9a227'; g.fillRect(-W * .03, -H * .84, W * .06, H * .14);
}

function lmSkytree(g, H, col) {
  g.fillStyle = hgrad(g, -8, 8, [[0, shade(col, .3)], [1, shade(col, -.3)]]);
  poly(g, [-8, 0, 8, 0, 3, -H * .72, -3, -H * .72]); g.fill();
  g.fillRect(-7, -H * .76, 14, H * .04); g.fillRect(-5, -H * .82, 10, H * .035); g.fillRect(-1, -H, 2, H * .2);
  g.strokeStyle = 'rgba(190,160,255,.8)'; g.lineWidth = .6; g.beginPath(); for (let i = 0; i < 16; i++) { g.moveTo(-8 + i * .3, -i * H * .045); g.lineTo(8 - i * .3, -(i + 1) * H * .045); } g.stroke();
  glow(g, 0, -H * .78, 26, '#b08cff', .7); g.fillStyle = '#ff3b2f'; g.fillRect(-1, -H, 2, 2);
}

function lmFuji(g, W) {
  const H = W * .3;
  g.fillStyle = vgrad(g, -H, 0, [[0, '#3a2a62'], [1, '#2a1650']]);
  g.beginPath(); g.moveTo(-W / 2, 0); g.bezierCurveTo(-W * .25, -H * .1, -W * .12, -H * .7, -W * .05, -H); g.lineTo(W * .05, -H); g.bezierCurveTo(W * .12, -H * .7, W * .25, -H * .1, W / 2, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(220,210,245,.85)';
  g.beginPath(); g.moveTo(-W * .05, -H); g.lineTo(W * .05, -H); g.lineTo(W * .105, -H * .66); g.lineTo(W * .07, -H * .74); g.lineTo(W * .04, -H * .62); g.lineTo(W * .01, -H * .76); g.lineTo(-W * .03, -H * .6); g.lineTo(-W * .06, -H * .75); g.lineTo(-W * .105, -H * .66); g.closePath(); g.fill();
}

function lmGlass(g, kind, col) {
  if (kind === 'shard') { g.fillStyle = hgrad(g, -17, 17, [[0, shade(col, .3)], [.5, col], [1, shade(col, -.3)]]); poly(g, [-17, 0, 17, 0, 4, -196, 1, -186, -2, -204]); g.fill(); g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = .5; for (let i = 1; i < 14; i++) { g.beginPath(); g.moveTo(-17 + i * 1.1, -i * 14); g.lineTo(17 - i * .95, -i * 14); g.stroke(); } g.fillStyle = '#ff3b2f'; g.fillRect(-2, -204, 2, 2); }
  else if (kind === 'gherkin') { g.fillStyle = hgrad(g, -17, 17, [[0, shade(col, .3)], [.5, col], [1, shade(col, -.3)]]); g.beginPath(); g.moveTo(-13, 0); g.bezierCurveTo(-22, -50, -16, -100, 0, -112); g.bezierCurveTo(16, -100, 22, -50, 13, 0); g.closePath(); g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = .6; for (let i = -6; i < 12; i++) { g.beginPath(); g.moveTo(-20, -i * 12); g.lineTo(20, -i * 12 - 40); g.moveTo(20, -i * 12); g.lineTo(-20, -i * 12 - 40); g.stroke(); } g.restore(); }
  else if (kind === 'kio') { for (const s of [-1, 1]) { g.fillStyle = hgrad(g, s * 52 - 14, s * 52 + 14, [[0, shade(col, .2)], [1, shade(col, -.25)]]); poly(g, [s * 58 - 13, 0, s * 58 + 13, 0, s * 26 + 13, -118, s * 26 - 13, -118]); g.fill(); g.strokeStyle = 'rgba(255,220,180,.25)'; g.lineWidth = .6; for (let i = 1; i < 10; i++) { const t = i / 10; g.beginPath(); g.moveTo(lerp(s * 58, s * 26, t) - 13, -118 * t); g.lineTo(lerp(s * 58, s * 26, t) + 13, -118 * t); g.stroke(); } } }
  else if (kind === 'torres') { const hs = [168, 150, 160, 172], ws = [20, 24, 18, 22]; for (let i = 0; i < 4; i++) { const x = -78 + i * 50; g.fillStyle = hgrad(g, x - ws[i] / 2, x + ws[i] / 2, [[0, shade(col, .25)], [1, shade(col, -.25)]]); g.fillRect(x - ws[i] / 2, -hs[i], ws[i], hs[i]); if (i === 0) { g.globalCompositeOperation = 'destination-out'; g.fillRect(x - 5, -hs[i] + 4, 10, 16); g.globalCompositeOperation = 'source-over'; } else if (i === 1) { poly(g, [x - 12, -hs[i], x - 4, -hs[i] - 14, x + 12, -hs[i]]); g.fill(); } else if (i === 3) { g.beginPath(); g.arc(x, -hs[i], 11, PI, TAU); g.fill(); } g.fillStyle = '#ff3b2f'; g.fillRect(x - 1, -hs[i] - 3, 2, 2); } }
  else if (kind === 'piruli') { g.fillStyle = col; g.fillRect(-2.5, -150, 5, 150); g.fillRect(-9, -112, 18, 9); g.fillRect(-11, -122, 22, 10); g.fillRect(-7, -128, 14, 6); g.fillRect(-.7, -182, 1.4, 34); g.fillStyle = '#ff3b2f'; g.fillRect(-1, -183, 2, 2); }
  else if (kind === 'stpaul') { g.fillStyle = col; g.fillRect(-34, -38, 68, 38); g.fillRect(-18, -58, 36, 20); g.beginPath(); g.ellipse(0, -58, 18, 24, 0, PI, TAU); g.fill(); g.fillRect(-3, -94, 6, 14); g.fillRect(-.8, -104, 1.6, 10); for (const s of [-1, 1]) { g.fillRect(s * 40 - 5, -62, 10, 62); poly(g, [s * 40 - 5, -62, s * 40, -74, s * 40 + 5, -62]); g.fill(); } }
}
