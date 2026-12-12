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
  bonusTime: (stage) => Math.max(50, 62 - stage * 2),   // segundos al cruzar el control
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
// desplazamiento lateral máximo, freno en m/s².
export const CARS = [
  {
    id: 'brisa', name: 'BRISA GT', price: 0, tag: 'Cupé ligero',
    vmax: 270, power: 215, lat: 6.6, brake: 10.5, turboVmax: 330, turboDur: 4.5,
    colors: [0x1565c0, 0xd9dde2, 0xf2b705, 0x14181c],
    shape: { L: 4.3, W: 1.82, H: 1.25, clear: 0.15, nose: 0.5, hood: 0.72, belt: 0.82, deck: 0.86, tail: 0.84,
      cabF: -0.32, roofF0: -0.04, roofF1: 0.34, cabR: 0.82, roofW: 0.74, wheelR: 0.33, spoiler: 0, lights: 'pair', exhaust: 2 },
  },
  {
    id: 'halcon', name: 'HALCÓN RS', price: 600, tag: 'Deportivo de circuito',
    vmax: 285, power: 255, lat: 7.1, brake: 11.5, turboVmax: 345, turboDur: 4.5,
    colors: [0xe8e8ea, 0x0f7a3a, 0xc21a1a, 0x2a2f36],
    shape: { L: 4.45, W: 1.88, H: 1.22, clear: 0.13, nose: 0.46, hood: 0.7, belt: 0.8, deck: 0.9, tail: 0.86,
      cabF: -0.3, roofF0: -0.02, roofF1: 0.3, cabR: 0.86, roofW: 0.72, wheelR: 0.34, spoiler: 2, lights: 'bar', exhaust: 2 },
  },
  {
    id: 'tormenta', name: 'TORMENTA V8', price: 1800, tag: 'Muscle car',
    vmax: 295, power: 305, lat: 6.4, brake: 10.5, turboVmax: 365, turboDur: 5,
    colors: [0x2a2d31, 0xd35400, 0x6a1b9a, 0xcfd4d9],
    shape: { L: 4.85, W: 1.94, H: 1.33, clear: 0.17, nose: 0.62, hood: 0.86, belt: 0.9, deck: 0.92, tail: 0.9,
      cabF: -0.12, roofF0: 0.12, roofF1: 0.44, cabR: 0.8, roofW: 0.76, wheelR: 0.36, spoiler: 1, lights: 'triple', exhaust: 4, boxy: 0.36 },
  },
  {
    id: 'rayo', name: 'RAYO E', price: 4500, tag: 'Eléctrico de altas prestaciones', ev: true,
    vmax: 300, power: 390, lat: 7.6, brake: 12, turboVmax: 370, turboDur: 5,
    colors: [0x9fb4c7, 0x0b0d10, 0x0aa5a5, 0xf5f5f5],
    shape: { L: 4.7, W: 1.92, H: 1.3, clear: 0.14, nose: 0.52, hood: 0.74, belt: 0.86, deck: 0.92, tail: 0.9,
      cabF: -0.42, roofF0: -0.12, roofF1: 0.3, cabR: 0.9, roofW: 0.72, wheelR: 0.35, spoiler: 0, lights: 'bar', exhaust: 0 },
  },
  {
    id: 'titan', name: 'TITÁN X', price: 10000, tag: 'Hiperdeportivo',
    vmax: 320, power: 430, lat: 8.0, brake: 12.5, turboVmax: 400, turboDur: 5.5,
    colors: [0x8a0f2e, 0x101317, 0xc9a227, 0x3b4a6b],
    shape: { L: 4.6, W: 1.98, H: 1.16, clear: 0.11, nose: 0.4, hood: 0.62, belt: 0.76, deck: 0.88, tail: 0.84,
      cabF: -0.38, roofF0: -0.1, roofF1: 0.22, cabR: 0.8, roofW: 0.66, wheelR: 0.35, spoiler: 2, lights: 'bar', exhaust: 3 },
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

// Entornos. Colores en sRGB. El sol se indica con elevación y acimut (grados)
// respecto a la dirección general de la carretera.
export const BIOMES = [
  {
    id: 'costa', name: 'COSTA',
    zenith: 0x2c68ad, horizon: 0xffcf9e, ground: 0x4a4038, cloud: 0xffe2c4, cloudShade: 0xd08f7a, cloudiness: 0.42,
    sunEl: 13, sunAz: -24, sunColor: 0xffd29a, sunI: 2.7, hemiSky: 0xbfd5ff, hemiGround: 0x8a7558, hemiI: 1.25,
    fog: 0xf6cfa6, fogNear: 180, exposure: 1.0, night: 0, stars: 0,
    mtnFar: 0xd9a98e, mtnNear: 0x8a7a78, mtn: 1, city: 0,
  },
  {
    id: 'sierra', name: 'SIERRA',
    zenith: 0x2463c2, horizon: 0xbfdcf3, ground: 0x3a4032, cloud: 0xffffff, cloudShade: 0xb9c6d6, cloudiness: 0.5,
    sunEl: 52, sunAz: 35, sunColor: 0xfff6e6, sunI: 3.2, hemiSky: 0xcfe2ff, hemiGround: 0x6f7a55, hemiI: 1.35,
    fog: 0xc3ddf2, fogNear: 240, exposure: 1.0, night: 0, stars: 0,
    mtnFar: 0xa9c2dc, mtnNear: 0x6f8a9c, mtn: 1, city: 0,
  },
  {
    id: 'desierto', name: 'DESIERTO',
    zenith: 0x35377e, horizon: 0xff8e52, ground: 0x4a2f24, cloud: 0xffb07a, cloudShade: 0x8a4a5e, cloudiness: 0.36,
    sunEl: 4.5, sunAz: 14, sunColor: 0xff7a36, sunI: 2.2, hemiSky: 0x9a8fd0, hemiGround: 0x7a4a34, hemiI: 1.05,
    fog: 0xf28f5c, fogNear: 150, exposure: 1.0, night: 0.15, stars: 0.15,
    mtnFar: 0xc9704e, mtnNear: 0x6e3b3c, mtn: 1, city: 0,
  },
  {
    id: 'ciudad', name: 'CIUDAD',
    zenith: 0x04060d, horizon: 0x1b2242, ground: 0x08090d, cloud: 0x2a3050, cloudShade: 0x0c0f1c, cloudiness: 0.3,
    sunEl: 38, sunAz: -40, sunColor: 0xa8b8ff, sunI: 0.5, hemiSky: 0x39456e, hemiGround: 0x2a2620, hemiI: 0.95,
    fog: 0x161c36, fogNear: 110, exposure: 1.05, night: 1, stars: 1,
    mtnFar: 0x1a2040, mtnNear: 0x10142a, mtn: 0, city: 1,
  },
];
