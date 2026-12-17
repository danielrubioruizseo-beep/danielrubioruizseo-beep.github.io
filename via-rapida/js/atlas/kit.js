// Piezas comunes de los países: valores por defecto, cielos (SKY) y entornos (LAND).
// Colores en sRGB. El sol se indica con elevación y acimut (grados) respecto a la dirección general de la carretera.
// scatter: [tipo, probabilidad por lado y tramo, distMín, distMáx, potencia, escalaMín, escalaMáx, lados ('l' | 'r' | 'b')]
// row: [tipo, cada N tramos, distancia al borde, escalaMín, escalaMáx]
// build: [cada N tramos, distMín, distMáx, anchoMín, anchoMáx, altoMín, altoMáx, potencia de altura]
// mon: monumentos de la ciudad (ver monuments.js y atlas/mon-*.js) · road: [identificador, nombre] de la carretera
// Tipos de árbol para row y scatter: leafy (frondoso), palm (palmera), bush (arbusto), cypress (ciprés), upine (pino
// piñonero), cherry (cerezo en flor), spine (abeto nevado), fir (abeto verde), acacia (acacia de sabana), cactus,
// jungle (árbol alto de selva) y rock (roca).
export const BASE = {
  kind: 'land', fogFar: 864, rain: 0, snow: 0, dust: 0, wet: 0, grip: 1, snowRoad: 0,
  water: 0x1f5566, steel: 0x8a9096, win: 0xffc070, verge: 0x8a8478,
  tunnel: 1, bridge: 1, susp: false, lamps: false, row: null, scatter: [], build: [], tints: [0xb9bcc2], mon: [],
  amp: 10, ridge: 10, night: 0, stars: 0, mtn: 0, city: 0, exposure: 1, lmAz: 0.2,
};

// Cielo, luz y tiempo que hace
export const SKY = {
  sunset: { sky: 'Atardecer', zenith: 0x2c68ad, horizon: 0xffcf9e, ground: 0x4a4038, cloud: 0xffe2c4, cloudShade: 0xd08f7a, cloudiness: 0.42,
    sunEl: 13, sunAz: -24, sunColor: 0xffd29a, sunI: 2.7, hemiSky: 0xbfd5ff, hemiGround: 0x8a7558, hemiI: 1.25,
    fog: 0xf6cfa6, fogNear: 180, mtnFar: 0xd9a98e, mtnNear: 0x8a7a78 },
  day: { sky: 'Día despejado', zenith: 0x3f7fd0, horizon: 0xd4e4f2, ground: 0x3a4032, cloud: 0xffffff, cloudShade: 0xb9c6d6, cloudiness: 0.55,
    sunEl: 42, sunAz: -32, sunColor: 0xfff6e6, sunI: 3.1, hemiSky: 0xcfe2ff, hemiGround: 0x7a8060, hemiI: 1.35,
    fog: 0xcfe0ee, fogNear: 230, mtnFar: 0xa9c2dc, mtnNear: 0x7f96a6 },
  warm: { sky: 'Tarde cálida', zenith: 0x3b6fc0, horizon: 0xf5d9b0, ground: 0x4a4030, cloud: 0xfff0dc, cloudShade: 0xd9b090, cloudiness: 0.32,
    sunEl: 27, sunAz: 38, sunColor: 0xffdcaa, sunI: 3.0, hemiSky: 0xc8dcff, hemiGround: 0x8a7a50, hemiI: 1.3,
    fog: 0xf0d8b8, fogNear: 200, mtnFar: 0xcdb9a8, mtnNear: 0x8f8a78 },
  noon: { sky: 'Sol de mediodía', zenith: 0x2f7fe0, horizon: 0xf2e6c8, ground: 0x8a6a40, cloud: 0xffffff, cloudShade: 0xd9c9a8, cloudiness: 0.12,
    sunEl: 66, sunAz: 15, sunColor: 0xfff4d8, sunI: 3.4, hemiSky: 0xd9e6ff, hemiGround: 0xb0905a, hemiI: 1.35,
    fog: 0xecdcb8, fogNear: 220, mtnFar: 0xd9c096, mtnNear: 0xb0905e },
  overcast: { sky: 'Cielo cubierto', zenith: 0x8a97a6, horizon: 0xc4ccd4, ground: 0x4a4e50, cloud: 0xdfe4ea, cloudShade: 0x8a929c, cloudiness: 0.95,
    sunEl: 40, sunAz: 25, sunColor: 0xf0f2f6, sunI: 1.2, hemiSky: 0xd4dce6, hemiGround: 0x7a7e78, hemiI: 1.45,
    fog: 0xbfc8d0, fogNear: 140, fogFar: 760, mtnFar: 0x9aa6b2, mtnNear: 0x6f7a84 },
  fog: { sky: 'Niebla', zenith: 0xaab4bc, horizon: 0xd9dee2, ground: 0x6a6e70, cloud: 0xe6eaee, cloudShade: 0xaab2ba, cloudiness: 1,
    sunEl: 30, sunAz: -15, sunColor: 0xfff4e4, sunI: 0.9, hemiSky: 0xe0e6ec, hemiGround: 0x8a8e8a, hemiI: 1.5,
    fog: 0xd0d6da, fogNear: 22, fogFar: 330, mtnFar: 0xc4ccd2, mtnNear: 0xa0a8b0, wet: 0.35, grip: 0.94 },
  snow: { sky: 'Nevada', zenith: 0x8fa3b8, horizon: 0xdfe6ee, ground: 0x9aa4b0, cloud: 0xf2f4f7, cloudShade: 0xb4bcc8, cloudiness: 0.88,
    sunEl: 24, sunAz: 20, sunColor: 0xfff0e0, sunI: 1.5, hemiSky: 0xe4ecf8, hemiGround: 0xc4ccd8, hemiI: 1.5,
    fog: 0xdde4ec, fogNear: 80, fogFar: 640, mtnFar: 0xeef2f6, mtnNear: 0xa3b0c0,
    snow: 0.9, wet: 0.25, grip: 0.8, snowRoad: 0.55, night: 0.12 },
  rain: { sky: 'Lluvia', zenith: 0x5a636e, horizon: 0x9aa3ab, ground: 0x3a3e42, cloud: 0x8c949c, cloudShade: 0x565d66, cloudiness: 1.0,
    sunEl: 35, sunAz: -20, sunColor: 0xdfe6f0, sunI: 0.7, hemiSky: 0xb8c2cc, hemiGround: 0x6a6e70, hemiI: 1.3,
    fog: 0x99a2aa, fogNear: 70, fogFar: 620, mtnFar: 0x7f8890, mtnNear: 0x59616a, night: 0.3, rain: 1, wet: 1, grip: 0.86 },
  dust: { sky: 'Tormenta de arena', zenith: 0xb89a66, horizon: 0xe0b878, ground: 0x6a4a2a, cloud: 0xd9b27a, cloudShade: 0xa9824e, cloudiness: 0.55,
    sunEl: 19, sunAz: 10, sunColor: 0xffc27a, sunI: 2.0, hemiSky: 0xe8cfa0, hemiGround: 0x9a7a4a, hemiI: 1.25,
    fog: 0xd9b077, fogNear: 45, fogFar: 540, mtnFar: 0xd0a468, mtnNear: 0xb0844c, dust: 1, grip: 0.9 },
  dusk: { sky: 'Anochecer', zenith: 0x141c48, horizon: 0xe8865a, ground: 0x1c1822, cloud: 0xd08a70, cloudShade: 0x3a2a4a, cloudiness: 0.4,
    sunEl: 4, sunAz: -22, sunColor: 0xff9a66, sunI: 1.0, hemiSky: 0x8088c8, hemiGround: 0x4a3c44, hemiI: 1.1,
    fog: 0x6e4c66, fogNear: 150, exposure: 1.05, night: 0.8, stars: 0.5, mtnFar: 0x6a4a72, mtnNear: 0x2c2442 },
  night: { sky: 'Noche', zenith: 0x04060d, horizon: 0x1b2242, ground: 0x08090d, cloud: 0x2a3050, cloudShade: 0x0c0f1c, cloudiness: 0.3,
    sunEl: 38, sunAz: -40, sunColor: 0xa8b8ff, sunI: 0.5, hemiSky: 0x39456e, hemiGround: 0x2a2620, hemiI: 0.95,
    fog: 0x161c36, fogNear: 110, exposure: 1.05, night: 1, stars: 1, mtnFar: 0x1a2040, mtnNear: 0x10142a },
  nightRain: { sky: 'Lluvia nocturna', zenith: 0x0a0a14, horizon: 0x2c2040, ground: 0x0a090e, cloud: 0x3a2f4a, cloudShade: 0x14101c, cloudiness: 0.85,
    sunEl: 40, sunAz: 30, sunColor: 0xb0a8ff, sunI: 0.35, hemiSky: 0x5a4a7a, hemiGround: 0x2a2430, hemiI: 1.0,
    fog: 0x241a36, fogNear: 80, fogFar: 700, exposure: 1.05, night: 1, mtnFar: 0x2a2040, mtnNear: 0x161224, rain: 0.8, wet: 1, grip: 0.86 },
};

// Relieve, vegetación y edificios corrientes
export const LAND = {
  costa: { kind: 'coast', mtn: 1, amp: 28, ridge: 22, ta: 0x8c8a4a, tb: 0x5f7a36, sand: 0xd9c89a, scrub: 0x93935a,
    row: ['palm', 6, 3.4, 0.85, 1.25],
    scatter: [['bush', 0.9, 6, 116, 2, 0.8, 2.1, 'l'], ['palm', 0.1, 9, 35, 1, 0.8, 1.2, 'r'], ['rock', 0.06, 6, 66, 1, 0.6, 2.8, 'b'], ['upine', 0.22, 14, 150, 1, 0.7, 1.2, 'l']],
    build: [[41, 60, 150, 16, 26, 8, 16, 1]], tints: [0xe6d2ae, 0xd9b890, 0xf0e2c8], tunnel: 0.7, bridge: 1 },
  ciudad: { mtn: 0.25, city: 0.75, amp: 5, ridge: 0, ta: 0x5a8a3a, tb: 0x6f9a44,
    row: ['leafy', 5, 3.3, 0.72, 0.95], lamps: true,
    scatter: [['leafy', 0.12, 40, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.2, 5, 14, 1, 0.6, 1.1, 'b']],
    build: [[6, 17, 22, 21, 25, 19, 25, 1], [9, 60, 160, 22, 34, 20, 34, 1]], tints: [0xe8dcc0, 0xd9cdb0, 0xf0e6d0, 0xcfc4ae],
    tunnel: 0.6, bridge: 1.4, steel: 0xcfc4a8, water: 0x3a5f5a },
  alpes: { mtn: 1, amp: 34, ridge: 30, ta: 0xf2f5f8, tb: 0xdde5ee, verge: 0xe2e7ee,
    scatter: [['spine', 1.5, 5, 175, 2, 0.75, 1.55, 'b'], ['rock', 0.08, 5, 80, 1, 0.6, 2.4, 'b']],
    build: [[53, 30, 90, 10, 14, 5, 8, 1]], tints: [0x8a5a3c, 0x9a6a48], tunnel: 3, bridge: 0.7, steel: 0xb0b6bc, water: 0x35586a },
  campo: { mtn: 0.8, amp: 14, ridge: 10, ta: 0x9a9450, tb: 0x7a8a3c,
    row: ['cypress', 4, 3.5, 0.8, 1.2],
    scatter: [['upine', 0.5, 8, 150, 2, 0.8, 1.4, 'b'], ['bush', 0.3, 5, 60, 1, 0.6, 1.4, 'b'], ['rock', 0.04, 8, 90, 1, 0.5, 1.6, 'b']],
    build: [[23, 26, 80, 12, 20, 7, 13, 1]], tints: [0xd9a066, 0xc98a5a, 0xe0b080, 0xe8c9a0], steel: 0xc9b08a, water: 0x4a6a4a },
  gris: { city: 1, amp: 2.5, ridge: 0, ta: 0x4f6a3e, tb: 0x3f5a36, verge: 0x6a6a66,
    row: ['leafy', 9, 3.4, 0.7, 0.95], lamps: true,
    scatter: [['bush', 0.15, 5, 12, 1, 0.6, 1.1, 'b']],
    build: [[5, 20, 34, 15, 22, 12, 28, 1], [7, 70, 180, 22, 36, 30, 110, 2]], tints: [0x8a5a44, 0x9a9a9a, 0x6e4a3a, 0xa8a49a, 0x70787f],
    tunnel: 0.6, bridge: 2, susp: true, steel: 0x6f8fa8, water: 0x4a5650 },
  desierto: { mtn: 0.7, amp: 9, ridge: 14, ta: 0xd9b47a, tb: 0xc79a5c, verge: 0xc2a678,
    scatter: [['palm', 0.05, 6, 60, 1, 0.8, 1.2, 'b'], ['rock', 0.2, 5, 150, 1, 0.5, 3.4, 'b'], ['bush', 0.14, 5, 60, 1, 0.6, 1.2, 'b']],
    build: [[17, 24, 90, 9, 16, 5, 10, 1]], tints: [0xd9b888, 0xc9a474, 0xe2c79a], tunnel: 0.5, bridge: 1, steel: 0xc9b48a, water: 0x3f6a58 },
  metro: { city: 1, amp: 1.2, ridge: 0, ta: 0x3a403a, tb: 0x2a2f2c, verge: 0x55554f, lamps: true,
    scatter: [['leafy', 0.12, 5, 14, 1, 0.7, 1.1, 'b']],
    build: [[5, 24, 50, 15, 24, 14, 74, 2], [7, 78, 188, 22, 36, 40, 140, 1]], tints: [0x9aa4b0, 0x707a88, 0xb0a090, 0x8a8f9c],
    tunnel: 1, bridge: 3, susp: true, steel: 0x8a7868, water: 0x0a1626 },
  // selva tropical: verde oscuro y denso, con árboles altos, palmeras y casas bajas
  selva: { mtn: 0.6, amp: 16, ridge: 14, ta: 0x2f6a2c, tb: 0x3f7a30, verge: 0x5a6a44,
    row: ['palm', 7, 3.5, 0.85, 1.2],
    scatter: [['jungle', 1.1, 7, 170, 2, 0.75, 1.35, 'b'], ['palm', 0.25, 6, 90, 1, 0.8, 1.25, 'b'], ['bush', 0.6, 5, 60, 1, 0.7, 1.6, 'b']],
    build: [[29, 24, 80, 10, 16, 5, 9, 1]], tints: [0xe6d9bc, 0xd9a878, 0xc8d4c0, 0xf0e2c8], tunnel: 0.6, bridge: 1.8, steel: 0xb0b6a8, water: 0x4a6a48 },
  // sabana: hierba seca, acacias sueltas y roca
  sabana: { mtn: 0.35, amp: 7, ridge: 8, ta: 0xb8a458, tb: 0xa08a44, verge: 0xa8946a,
    scatter: [['acacia', 0.16, 10, 170, 1, 0.8, 1.3, 'b'], ['bush', 0.3, 5, 90, 1, 0.6, 1.3, 'b'], ['rock', 0.08, 6, 120, 1, 0.5, 2.6, 'b']],
    build: [[37, 26, 90, 9, 15, 4, 8, 1]], tints: [0xd9b888, 0xc98a5a, 0xe2c79a], tunnel: 0.3, bridge: 1, steel: 0xc9b48a, water: 0x6a7a58 },
  // bosque boreal: abetos verdes, lagos y roca; sin nieve (para nevado, 'alpes')
  boreal: { mtn: 0.8, amp: 20, ridge: 18, ta: 0x4a7038, tb: 0x3a5f30, verge: 0x6a7058,
    scatter: [['fir', 1.4, 5, 175, 2, 0.75, 1.5, 'b'], ['rock', 0.1, 5, 90, 1, 0.6, 2.4, 'b'], ['bush', 0.2, 5, 40, 1, 0.6, 1.2, 'b']],
    build: [[43, 28, 90, 10, 15, 5, 9, 1]], tints: [0x9a3a30, 0xd9d2c0, 0x6a4a38, 0xc9b070], tunnel: 1.6, bridge: 1.4, steel: 0xb0b6bc, water: 0x2f5a6a },
};

// Ciudad: nombre (en español), cielo de SKY, entorno de LAND y lo que cambie respecto a ellos. o.sky es el texto del
// tiempo que hace (en español; su traducción, en EN del fichero del continente o en i18n.js).
export const C = (name, sky, land, o = {}) => ({ name, sky, land, o });
