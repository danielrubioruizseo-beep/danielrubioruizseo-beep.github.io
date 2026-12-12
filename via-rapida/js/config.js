// Constantes del juego, catálogo de coches, tráfico y entornos.

export const SEG = 4;                 // metros por tramo de carretera
export const LANES = 4;
export const LANE_W = 3.6;
export const SHOULDER = 1.6;
export const ROAD_HALF = LANES * LANE_W / 2 + SHOULDER;   // 8.8 m
export const RAIL_OFF = 0.55;         // quitamiedos, medido desde el borde del arcén
export const STAGE_SEGS = 1000;       // 4 km por etapa
export const STAGE_LEN = STAGE_SEGS * SEG;
export const BLEND_SEGS = 110;        // transición entre entornos al final de cada etapa
export const WIN_AHEAD = 224;         // tramos dibujados por delante (~900 m)
export const WIN_BACK = 6;

export const laneX = (l) => (l - (LANES - 1) / 2) * LANE_W;

// Reglas de partida
export const RULES = {
  startTime: 75,
  bonusTime: (stage) => Math.max(52, Math.round(64 - stage * 1.5)),   // segundos al cruzar el control
  chargeTime: 22,          // s para llenar el turbo conduciendo limpio (sin racha)
  streakTime: 25,          // s sin toques para alcanzar la carga máxima
  streakBoost: 0.8,        // +80 % de carga con racha completa
  turboMin: 0.2,           // carga mínima para activar
  hitSide: 0.25,           // turbo perdido en un roce lateral
  hitRear: 0.5,            // turbo perdido en un alcance
  hitPause: 2.5,           // s sin cargar tras un toque
  nearMiss: 0.04,          // carga extra por adelantamiento apurado y limpio
  coinPer100m: 1,          // monedas de premio por distancia al acabar
};

// Pagos con dinero real: desactivado hasta conectar una pasarela (ver README).
export const PAYMENTS = {
  enabled: false,
  packs: [
    { id: 'p1', coins: 2000, price: '0,99 €' },
    { id: 'p2', coins: 6000, price: '2,49 €' },
    { id: 'p3', coins: 15000, price: '4,99 €' },
  ],
};

// Coches del jugador. Velocidades en km/h, potencia en W/kg, agarre en m/s de
// desplazamiento lateral máximo, freno en m/s². colors = [pintura, acento].
export const CARS = [
  {
    id: 'brisa', name: 'BRISA GT', price: 0, tag: 'Cupé ligero', rim: 0xf2f2f2,
    vmax: 270, power: 215, lat: 6.6, brake: 10.5, turboVmax: 330, turboDur: 4.5,
    colors: [[0x1565c0, 0xf2f2f2], [0xd9dde2, 0xc21a1a], [0xf2b705, 0x14181c], [0x14181c, 0xf2b705]],
    shape: { L: 4.3, W: 1.84, H: 1.2, clear: 0.14, nose: 0.46, hood: 0.68, belt: 0.8, deck: 0.86, tail: 0.86,
      cabF: -0.3, roofF0: -0.02, roofF1: 0.34, cabR: 0.8, roofW: 0.72, wheelR: 0.34, noseW: 0.56, waist: 0.95, hip: 1.03,
      lights: 'bar', exhaust: 2, aero: { splitter: 1, skirts: 1, diffuser: 3, duck: 1, stripes: 'twin' } },
  },
  {
    id: 'halcon', name: 'HALCÓN RS', price: 600, tag: 'Deportivo de circuito', rim: 0x2a2d31,
    vmax: 285, power: 255, lat: 7.1, brake: 11.5, turboVmax: 345, turboDur: 4.5,
    colors: [[0xe8e8ea, 0xc21a1a], [0x0f7a3a, 0xf2f2f2], [0xc21a1a, 0x14181c], [0x2a2f36, 0x2fd0ff]],
    shape: { L: 4.45, W: 1.9, H: 1.18, clear: 0.12, nose: 0.42, hood: 0.66, belt: 0.78, deck: 0.88, tail: 0.86,
      cabF: -0.28, roofF0: 0, roofF1: 0.3, cabR: 0.84, roofW: 0.7, wheelR: 0.345, noseW: 0.54, waist: 0.93, hip: 1.05,
      lights: 'bar', exhaust: 2, aero: { splitter: 2, skirts: 1, diffuser: 5, wing: 1, stripes: 'offset', vents: 1, intakes: 1 } },
  },
  {
    id: 'tormenta', name: 'TORMENTA V8', price: 1800, tag: 'Muscle car', rim: 0x6a6f76,
    vmax: 295, power: 305, lat: 6.4, brake: 10.5, turboVmax: 365, turboDur: 5,
    colors: [[0x2a2d31, 0xd35400], [0xd35400, 0x14181c], [0x6a1b9a, 0xf2f2f2], [0xcfd4d9, 0x14181c]],
    shape: { L: 4.9, W: 1.98, H: 1.3, clear: 0.16, nose: 0.6, hood: 0.84, belt: 0.9, deck: 0.92, tail: 0.92,
      cabF: -0.1, roofF0: 0.14, roofF1: 0.46, cabR: 0.8, roofW: 0.76, wheelR: 0.37, noseW: 0.7, waist: 0.97, hip: 1.04, boxy: 0.36,
      lights: 'triple', exhaust: 4, aero: { splitter: 1, skirts: 1, diffuser: 3, duck: 2, stripes: 'wide', shaker: 1, louvers: 1 } },
  },
  {
    id: 'rayo', name: 'RAYO E', price: 4500, tag: 'Eléctrico de altas prestaciones', ev: true, rim: 0x9fb4c7, glow: true,
    vmax: 300, power: 390, lat: 7.6, brake: 12, turboVmax: 370, turboDur: 5,
    colors: [[0x9fb4c7, 0x18e0d0], [0x0b0d10, 0x18e0d0], [0xf5f5f5, 0xff3d7f], [0x23306a, 0xffd23f]],
    shape: { L: 4.75, W: 1.94, H: 1.24, clear: 0.12, nose: 0.44, hood: 0.66, belt: 0.82, deck: 0.9, tail: 0.9,
      cabF: -0.44, roofF0: -0.14, roofF1: 0.28, cabR: 0.92, roofW: 0.7, wheelR: 0.355, noseW: 0.6, waist: 0.94, hip: 1.04, roofBlack: true,
      lights: 'bar', exhaust: 0, aero: { splitter: 1, skirts: 1, diffuser: 4, wing: 2, fin: 1, glow: 1 } },
  },
  {
    id: 'titan', name: 'TITÁN X', price: 10000, tag: 'Hiperdeportivo', rim: 0xd9b65a,
    vmax: 320, power: 430, lat: 8.0, brake: 12.5, turboVmax: 400, turboDur: 5.5,
    colors: [[0x8a0f2e, 0x101317], [0x101317, 0xc9a227], [0xc9a227, 0x101317], [0x3b4a6b, 0xf2f2f2]],
    shape: { L: 4.65, W: 2.02, H: 1.1, clear: 0.1, nose: 0.36, hood: 0.56, belt: 0.74, deck: 0.86, tail: 0.84,
      cabF: -0.4, roofF0: -0.12, roofF1: 0.2, cabR: 0.7, roofW: 0.62, wheelR: 0.355, noseW: 0.5, waist: 0.9, hip: 1.08, roofBlack: true,
      lights: 'bar', exhaust: 3, aero: { splitter: 2, skirts: 1, diffuser: 7, wing: 1, fin: 1, scoop: 1, louvers: 2, stripes: 'center', intakes: 1 } },
  },
];

// Tráfico. speed = [mín, máx] km/h por carril (0 = izquierdo, el rápido).
export const TRAFFIC_TYPES = [
  { id: 'sedan', w: 3, shape: { L: 4.6, W: 1.82, H: 1.44, clear: 0.17, nose: 0.6, hood: 0.84, belt: 0.92, deck: 0.98, tail: 0.94,
      cabF: -0.34, roofF0: -0.1, roofF1: 0.42, cabR: 0.72, roofW: 0.78, wheelR: 0.32, lights: 'pair', exhaust: 1 } },
  { id: 'hatch', w: 3, shape: { L: 4.05, W: 1.76, H: 1.48, clear: 0.17, nose: 0.62, hood: 0.86, belt: 0.94, deck: 0.96, tail: 0.96,
      cabF: -0.38, roofF0: -0.14, roofF1: 0.78, cabR: 0.97, roofW: 0.8, wheelR: 0.31, lights: 'pair', exhaust: 1, squareBack: true } },
  { id: 'suv', w: 3, shape: { L: 4.7, W: 1.92, H: 1.72, clear: 0.24, nose: 0.78, hood: 1.04, belt: 1.1, deck: 1.12, tail: 1.1,
      cabF: -0.36, roofF0: -0.14, roofF1: 0.8, cabR: 0.97, roofW: 0.82, wheelR: 0.38, lights: 'pair', exhaust: 1, squareBack: true, boxy: 0.38 } },
  { id: 'van', w: 1.5, shape: { L: 5.3, W: 2.0, H: 2.25, clear: 0.24, nose: 0.9, hood: 1.15, belt: 1.25, deck: 1.3, tail: 1.3,
      cabF: -0.72, roofF0: -0.5, roofF1: 0.9, cabR: 0.985, roofW: 0.9, wheelR: 0.36, lights: 'tall', exhaust: 0, squareBack: true, boxy: 0.3, panel: true } },
  { id: 'truck', w: 1.3, truck: true, shape: { L: 9.2, W: 2.5, H: 3.5 } },
];

export const TRAFFIC_COLORS = [0xe9ebee, 0xb9bec4, 0x15171a, 0x4a4f57, 0x8f1d1d, 0x1c3f7a, 0x1f4d3a, 0xb5a58a, 0x6d7c8a, 0xf0f0ee];

export const LANE_SPEED = [[142, 168], [122, 144], [102, 124], [84, 102]];

// Etapas: cada una es una ciudad. Colores en sRGB. El sol se indica con elevación
// y acimut (grados) respecto a la dirección general de la carretera.
// scatter: [tipo, probabilidad por lado y tramo, distMín, distMáx, potencia, escalaMín, escalaMáx, lados]
// row: [tipo, cada N tramos, distancia al borde, escalaMín, escalaMáx]
// build: [cada N tramos, distMín, distMáx, anchoMín, anchoMáx, altoMín, altoMáx, potencia de altura]
const BASE = {
  kind: 'land', fogFar: 864, rain: 0, snow: 0, dust: 0, wet: 0, grip: 1, snowRoad: 0,
  water: 0x1f5566, steel: 0x8a9096, win: 0xffc070, verge: 0x8a8478,
  tunnel: 1, bridge: 1, susp: false, lamps: false, bb: false, row: null, scatter: [], build: [], tints: [0xb9bcc2],
  amp: 10, ridge: 10, night: 0, stars: 0, mtn: 0, city: 0, exposure: 1, lmAz: 0.16,
};
export const STAGES = [
  {
    name: 'BARCELONA', country: 'ESPAÑA', sky: 'Atardecer en la costa', kind: 'coast',
    zenith: 0x2c68ad, horizon: 0xffcf9e, ground: 0x4a4038, cloud: 0xffe2c4, cloudShade: 0xd08f7a, cloudiness: 0.42,
    sunEl: 13, sunAz: -24, sunColor: 0xffd29a, sunI: 2.7, hemiSky: 0xbfd5ff, hemiGround: 0x8a7558, hemiI: 1.25,
    fog: 0xf6cfa6, fogNear: 180, mtnFar: 0xd9a98e, mtnNear: 0x8a7a78, mtn: 1,
    amp: 28, ridge: 22, ta: 0x8c8a4a, tb: 0x5f7a36, sand: 0xd9c89a, scrub: 0x93935a,
    row: ['palm', 6, 3.4, 0.85, 1.25],
    scatter: [['bush', 0.9, 6, 116, 2, 0.8, 2.1, 'l'], ['palm', 0.1, 9, 35, 1, 0.8, 1.2, 'r'], ['rock', 0.06, 6, 66, 1, 0.6, 2.8, 'b'], ['upine', 0.22, 14, 150, 1, 0.7, 1.2, 'l']],
    build: [[41, 60, 150, 16, 26, 8, 16, 1]], tints: [0xe6d2ae, 0xd9b890, 0xf0e2c8],
    tunnel: 0.7, bridge: 1, susp: true, steel: 0xe6e6e2, landmark: 0, lmAz: -0.17, bb: true,
  },
  {
    name: 'PARÍS', country: 'FRANCIA', sky: 'Día despejado',
    zenith: 0x3f7fd0, horizon: 0xd4e4f2, ground: 0x3a4032, cloud: 0xffffff, cloudShade: 0xb9c6d6, cloudiness: 0.55,
    sunEl: 42, sunAz: -32, sunColor: 0xfff6e6, sunI: 3.1, hemiSky: 0xcfe2ff, hemiGround: 0x7a8060, hemiI: 1.35,
    fog: 0xcfe0ee, fogNear: 230, mtnFar: 0xa9c2dc, mtnNear: 0x7f96a6, mtn: 0.25, city: 0.75,
    amp: 5, ridge: 0, ta: 0x5a8a3a, tb: 0x6f9a44,
    row: ['leafy', 5, 3.3, 0.72, 0.95], lamps: true,
    scatter: [['leafy', 0.12, 40, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.2, 5, 14, 1, 0.6, 1.1, 'b']],
    build: [[6, 17, 22, 21, 25, 19, 25, 1], [9, 60, 160, 22, 34, 20, 34, 1]], tints: [0xe8dcc0, 0xd9cdb0, 0xf0e6d0, 0xcfc4ae],
    tunnel: 0.6, bridge: 1.4, steel: 0xcfc4a8, water: 0x3a5f5a, landmark: 1, lmAz: 0.17,
  },
  {
    name: 'ZÚRICH', country: 'SUIZA', sky: 'Nevada en los Alpes',
    zenith: 0x8fa3b8, horizon: 0xdfe6ee, ground: 0x9aa4b0, cloud: 0xf2f4f7, cloudShade: 0xb4bcc8, cloudiness: 0.88,
    sunEl: 24, sunAz: 20, sunColor: 0xfff0e0, sunI: 1.5, hemiSky: 0xe4ecf8, hemiGround: 0xc4ccd8, hemiI: 1.5,
    fog: 0xdde4ec, fogNear: 80, fogFar: 640, mtnFar: 0xeef2f6, mtnNear: 0xa3b0c0, mtn: 1,
    amp: 34, ridge: 30, ta: 0xf2f5f8, tb: 0xdde5ee, verge: 0xe2e7ee,
    scatter: [['spine', 1.5, 5, 175, 2, 0.75, 1.55, 'b'], ['rock', 0.08, 5, 80, 1, 0.6, 2.4, 'b']],
    build: [[53, 30, 90, 10, 14, 5, 8, 1]], tints: [0x8a5a3c, 0x9a6a48],
    snow: 0.9, wet: 0.25, grip: 0.8, snowRoad: 0.55, night: 0.12,
    tunnel: 3, bridge: 0.7, steel: 0xb0b6bc, water: 0x35586a, landmark: 2, lmAz: -0.16,
  },
  {
    name: 'ROMA', country: 'ITALIA', sky: 'Tarde cálida',
    zenith: 0x3b6fc0, horizon: 0xf5d9b0, ground: 0x4a4030, cloud: 0xfff0dc, cloudShade: 0xd9b090, cloudiness: 0.32,
    sunEl: 27, sunAz: 38, sunColor: 0xffdcaa, sunI: 3.0, hemiSky: 0xc8dcff, hemiGround: 0x8a7a50, hemiI: 1.3,
    fog: 0xf0d8b8, fogNear: 200, mtnFar: 0xcdb9a8, mtnNear: 0x8f8a78, mtn: 0.8,
    amp: 14, ridge: 10, ta: 0x9a9450, tb: 0x7a8a3c,
    row: ['cypress', 4, 3.5, 0.8, 1.2],
    scatter: [['upine', 0.5, 8, 150, 2, 0.8, 1.4, 'b'], ['bush', 0.3, 5, 60, 1, 0.6, 1.4, 'b'], ['rock', 0.04, 8, 90, 1, 0.5, 1.6, 'b']],
    build: [[23, 26, 80, 12, 20, 7, 13, 1]], tints: [0xd9a066, 0xc98a5a, 0xe0b080, 0xe8c9a0],
    tunnel: 1, bridge: 1, steel: 0xc9b08a, water: 0x4a6a4a, landmark: 3, lmAz: 0.16,
  },
  {
    name: 'LONDRES', country: 'REINO UNIDO', sky: 'Lluvia',
    zenith: 0x5a636e, horizon: 0x9aa3ab, ground: 0x3a3e42, cloud: 0x8c949c, cloudShade: 0x565d66, cloudiness: 1.0,
    sunEl: 35, sunAz: -20, sunColor: 0xdfe6f0, sunI: 0.7, hemiSky: 0xb8c2cc, hemiGround: 0x6a6e70, hemiI: 1.3,
    fog: 0x99a2aa, fogNear: 70, fogFar: 620, mtnFar: 0x7f8890, mtnNear: 0x59616a, city: 1, night: 0.3,
    amp: 2.5, ridge: 0, ta: 0x4f6a3e, tb: 0x3f5a36, verge: 0x6a6a66,
    row: ['leafy', 9, 3.4, 0.7, 0.95], lamps: true,
    scatter: [['bush', 0.15, 5, 12, 1, 0.6, 1.1, 'b']],
    build: [[5, 20, 34, 15, 22, 12, 28, 1], [7, 70, 180, 22, 36, 30, 110, 2]], tints: [0x8a5a44, 0x9a9a9a, 0x6e4a3a, 0xa8a49a, 0x70787f],
    rain: 1, wet: 1, grip: 0.86,
    tunnel: 0.6, bridge: 2, susp: true, steel: 0x6f8fa8, water: 0x4a5650, landmark: 4, lmAz: -0.17,
  },
  {
    name: 'EL CAIRO', country: 'EGIPTO', sky: 'Tormenta de arena',
    zenith: 0xb89a66, horizon: 0xe0b878, ground: 0x6a4a2a, cloud: 0xd9b27a, cloudShade: 0xa9824e, cloudiness: 0.55,
    sunEl: 19, sunAz: 10, sunColor: 0xffc27a, sunI: 2.0, hemiSky: 0xe8cfa0, hemiGround: 0x9a7a4a, hemiI: 1.25,
    fog: 0xd9b077, fogNear: 45, fogFar: 540, mtnFar: 0xd0a468, mtnNear: 0xb0844c, mtn: 0.7,
    amp: 9, ridge: 14, ta: 0xd9b47a, tb: 0xc79a5c, verge: 0xc2a678,
    scatter: [['palm', 0.05, 6, 60, 1, 0.8, 1.2, 'b'], ['rock', 0.2, 5, 150, 1, 0.5, 3.4, 'b'], ['bush', 0.14, 5, 60, 1, 0.6, 1.2, 'b']],
    build: [[17, 24, 90, 9, 16, 5, 10, 1]], tints: [0xd9b888, 0xc9a474, 0xe2c79a],
    dust: 1, grip: 0.9,
    tunnel: 0.5, bridge: 1, steel: 0xc9b48a, water: 0x3f6a58, landmark: 5, lmAz: 0.18,
  },
  {
    name: 'NUEVA YORK', country: 'EE. UU.', sky: 'Noche',
    zenith: 0x04060d, horizon: 0x1b2242, ground: 0x08090d, cloud: 0x2a3050, cloudShade: 0x0c0f1c, cloudiness: 0.3,
    sunEl: 38, sunAz: -40, sunColor: 0xa8b8ff, sunI: 0.5, hemiSky: 0x39456e, hemiGround: 0x2a2620, hemiI: 0.95,
    fog: 0x161c36, fogNear: 110, exposure: 1.05, night: 1, stars: 1, mtnFar: 0x1a2040, mtnNear: 0x10142a, city: 1,
    amp: 1.2, ridge: 0, ta: 0x3a403a, tb: 0x2a2f2c, verge: 0x55554f,
    lamps: true, scatter: [['leafy', 0.12, 5, 14, 1, 0.7, 1.1, 'b']],
    build: [[5, 24, 50, 15, 24, 14, 74, 2], [7, 78, 188, 22, 36, 40, 140, 1]], tints: [0x9aa4b0, 0x707a88, 0xb0a090, 0x8a8f9c],
    tunnel: 1, bridge: 3, susp: true, steel: 0x8a7868, water: 0x0a1626, landmark: 6, lmAz: -0.16,
  },
  {
    name: 'TOKIO', country: 'JAPÓN', sky: 'Lluvia nocturna',
    zenith: 0x0a0a14, horizon: 0x2c2040, ground: 0x0a090e, cloud: 0x3a2f4a, cloudShade: 0x14101c, cloudiness: 0.85,
    sunEl: 40, sunAz: 30, sunColor: 0xb0a8ff, sunI: 0.35, hemiSky: 0x5a4a7a, hemiGround: 0x2a2430, hemiI: 1.0,
    fog: 0x241a36, fogNear: 80, fogFar: 700, exposure: 1.05, night: 1, mtnFar: 0x2a2040, mtnNear: 0x161224, city: 1,
    amp: 1.5, ridge: 0, ta: 0x343a36, tb: 0x262b28, verge: 0x4e4e4c,
    row: ['cherry', 6, 3.3, 0.7, 0.95], lamps: true,
    build: [[4, 22, 46, 14, 22, 16, 70, 2], [6, 74, 188, 20, 34, 40, 150, 1]], tints: [0xb0b4c0, 0x8a8f9c, 0xc0a8b8, 0x9098b0],
    rain: 0.8, wet: 1, grip: 0.86, win: 0xff8fd0,
    tunnel: 1.5, bridge: 1.5, susp: true, steel: 0xe8e8ee, water: 0x100e1c, landmark: 7, lmAz: 0.17,
  },
].map((s) => ({ ...BASE, ...s }));
export const NST = STAGES.length;
export const stageOf = (n) => STAGES[((n % NST) + NST) % NST];
