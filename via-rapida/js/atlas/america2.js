// Países de América (segunda parte). Cada país es un circuito de tres ciudades (cities) y, si tiene bifurcación, una ciudad
// alternativa a la central (alt). Formato y entornos disponibles: ver kit.js.
//   id: código ISO de dos letras (identifica el país en la partida guardada: no cambiarlo)
//   lvl: dificultad de 0 a 7 (tiempo, tráfico y curvas; también ordena los países dentro del continente)
//   sign: color de los paneles de carretera [fondo, texto]
// EN: nombres en inglés de países y ciudades y textos del tiempo que hace (los que no estén ya en i18n.js).
import { C } from './kit.js';

export const EN = {
  'BRASIL': 'BRAZIL', 'CANADÁ': 'CANADA', 'VALPARAÍSO': 'VALPARAISO', 'MANAOS': 'MANAUS', 'RÍO DE JANEIRO': 'RIO DE JANEIRO', 'QUEBEC': 'QUEBEC CITY',
  'Sol del desierto junto al Pacífico': 'Desert sun by the Pacific', 'Nublado costero sobre los cerros': 'Coastal cloud over the hills',
  'Atardecer bajo la cordillera nevada': 'Sunset beneath the snowy Andes', 'Lluvia del sur entre bosques': 'Southern rain in the forests',
  'Nevada en la Patagonia': 'Snowfall in Patagonia', 'Día de viento en la pampa': 'Windy day on the pampas',
  'Anochecer junto al Río de la Plata': 'Dusk by the River Plate', 'Tarde soleada al pie de los Andes': 'Sunny afternoon at the foot of the Andes',
  'Aguacero en la selva': 'Downpour in the rainforest', 'Sol de mediodía en el Planalto': 'Midday sun on the Planalto',
  'Día de playa entre morros': 'Beach day among the hills', 'Llovizna entre rascacielos': 'Drizzle among the skyscrapers',
  'Nevada junto al San Lorenzo': 'Snowfall by the St. Lawrence', 'Aguanieve': 'Sleet',
  'Noche junto al lago Ontario': 'Night by Lake Ontario', 'Día frío y despejado entre bosques': 'Cold, clear day in the forest',
};

export default [
  // Chile: del desierto de Atacama a la capital, al pie de la cordillera nevada; por el otro ramal, la lluvia y los bosques del sur
  { id: 'CL', lvl: 3, sign: ['#0a6e3a', '#ffffff'], country: 'CHILE', cities: [
    C('ANTOFAGASTA', 'noon', 'costa', { sky: 'Sol del desierto junto al Pacífico', road: ['Ruta 1', 'Avenida Costanera'], amp: 26, ridge: 24,
      ta: 0xcfa878, tb: 0xb98a58, verge: 0xbfa27a, sand: 0xdcc494, scrub: 0xc4a070, row: null,
      scatter: [['rock', 0.3, 5, 150, 1, 0.6, 3.2, 'l'], ['cactus', 0.1, 8, 90, 1, 0.8, 1.3, 'l'], ['bush', 0.06, 5, 50, 1, 0.5, 1, 'l'], ['rock', 0.08, 6, 60, 1, 0.6, 2.4, 'r']],
      build: [[23, 24, 90, 10, 18, 5, 12, 1]], tints: [0xe6d2b0, 0xd9b48a, 0xf0e4cc, 0xc9a078], water: 0x1f5f8a, tunnel: 0.5, bridge: 0.8, mon: ['cl_mano', 'cl_portada'] }),
    C('VALPARAÍSO', 'overcast', 'costa', { sky: 'Nublado costero sobre los cerros', road: ['Ruta 68', 'Avenida España'], fogNear: 100, fogFar: 660, amp: 32, ridge: 26,
      ta: 0x7a8450, tb: 0x66783c, sand: 0x9a947a, scrub: 0x6f7a4c, lamps: true, city: 0.35, row: ['palm', 9, 3.4, 0.85, 1.15],
      scatter: [['bush', 0.5, 6, 100, 2, 0.7, 1.6, 'l'], ['upine', 0.15, 14, 150, 1, 0.7, 1.2, 'l'], ['palm', 0.06, 9, 30, 1, 0.8, 1.1, 'r'], ['rock', 0.05, 6, 60, 1, 0.6, 2.2, 'b']],
      build: [[4, 20, 70, 9, 14, 7, 14, 1], [9, 70, 150, 10, 16, 8, 16, 1]], tints: [0xe8b83a, 0xd9543a, 0x3f7fc0, 0x4aa880, 0xe88a3a, 0xd97aa0, 0xf0e6d0],
      water: 0x3a5f6e, tunnel: 0.6, bridge: 1.2, mon: ['cl_ascensor', 'cl_armada'] }),
    C('SANTIAGO', 'sunset', 'ciudad', { sky: 'Atardecer bajo la cordillera nevada', road: ['Ruta 5', 'Autopista Central'], mtn: 1, mtnFar: 0xfff2ec, mtnNear: 0x8a7a8c, horizon: 0xe69a7e, amp: 6,
      ta: 0x8a8a4a, tb: 0x76803e, city: 0, build: [[14, 22, 38, 18, 24, 9, 16, 1], [11, 90, 180, 22, 34, 24, 64, 2]], tints: [0xd9d2c4, 0xb8c4cc, 0xc9b8a0, 0xa8b4c0],
      mon: ['cl_costanera', 'cl_moneda', 'cl_cristobal'] }),
  ],
  alt: C('PUERTO MONTT', 'rain', 'boreal', { sky: 'Lluvia del sur entre bosques', road: ['Ruta 5', 'Panamericana Sur'], rain: 0.8, grip: 0.88, night: 0.2, amp: 20,
    ta: 0x3f6a34, tb: 0x33582e, mtnFar: 0xe6ecf0, mtnNear: 0x5a6a72,
    scatter: [['fir', 0.9, 5, 175, 2, 0.75, 1.5, 'b'], ['leafy', 0.5, 8, 150, 2, 0.9, 1.5, 'b'], ['bush', 0.4, 5, 50, 1, 0.6, 1.3, 'b'], ['rock', 0.05, 5, 90, 1, 0.6, 2.2, 'b']],
    build: [[19, 26, 80, 9, 14, 5, 9, 1]], tints: [0x9a3a30, 0xd9c25a, 0x4a8a8a, 0xe6dfd0], tunnel: 0.8, bridge: 1.6, water: 0x3a5a66, mon: ['cl_pmcatedral', 'cl_sentados'] })  },

  // Argentina: de los lagos nevados de la Patagonia a Buenos Aires cruzando la pampa; por el otro ramal, los viñedos de Mendoza bajo los Andes
  { id: 'AR', lvl: 4, sign: ['#0a6e3a', '#ffffff'], country: 'ARGENTINA', cities: [
    C('BARILOCHE', 'snow', 'costa', { sky: 'Nevada en la Patagonia', road: ['RN 40', 'Avenida Bustillo'], snow: 0.5, grip: 0.9, snowRoad: 0.35, fogNear: 120, fogFar: 720, night: 0.05,
      amp: 30, ridge: 26, ta: 0xf2f5f8, tb: 0xdde5ee, verge: 0xe2e7ee, sand: 0xe4e9ee, scrub: 0xd0d8e0, row: null,
      scatter: [['spine', 1.3, 5, 175, 2, 0.75, 1.55, 'l'], ['rock', 0.08, 5, 80, 1, 0.6, 2.4, 'b'], ['spine', 0.12, 8, 30, 1, 0.7, 1.1, 'r']],
      build: [[17, 26, 80, 11, 16, 6, 10, 1]], tints: [0x8a6a4a, 0x9c9c8c, 0x6e4c36], water: 0x2f5a78, steel: 0xb0b6bc, tunnel: 1.2, bridge: 1, mon: ['ar_civico', 'ar_catbariloche'] }),
    C('ROSARIO', 'day', 'campo', { sky: 'Día de viento en la pampa', road: ['A008', 'Avenida de Circunvalación'], cloudiness: 0.7, amp: 2.5, ridge: 1, mtn: 0, city: 0.3,
      ta: 0x8aa04a, tb: 0x9aa858, verge: 0x8a8a5a, row: null, scatter: [['bush', 0.5, 5, 120, 1, 0.5, 1.0, 'b'], ['leafy', 0.05, 15, 160, 1, 0.9, 1.5, 'b']],
      build: [[31, 30, 100, 12, 20, 5, 9, 1]], tints: [0xe8e0cc, 0xc9b490, 0xb8553c], susp: true, steel: 0xe8e8e4, bridge: 2.2, tunnel: 0.15, water: 0x8a7a5a,
      mon: ['ar_bandera', 'ar_macro'] }),
    C('BUENOS AIRES', 'dusk', 'ciudad', { sky: 'Anochecer junto al Río de la Plata', road: ['AU1', 'Avenida 9 de Julio'], mtn: 0, city: 1, amp: 2,
      row: ['cherry', 5, 3.3, 0.75, 1.0], build: [[5, 18, 24, 20, 25, 20, 34, 1], [8, 60, 160, 22, 34, 26, 80, 2]], tints: [0xd9d2c4, 0xc8beb0, 0xe2dccf, 0xb0a898],
      water: 0x6a5a48, bridge: 1.2, tunnel: 0.8, mon: ['ar_obelisco', 'ar_rosada', 'ar_floralis'] }),
  ],
  alt: C('MENDOZA', 'warm', 'campo', { sky: 'Tarde soleada al pie de los Andes', road: ['RN 7', 'Acceso Este'], amp: 8, ridge: 6, mtn: 1, mtnFar: 0xffffff, mtnNear: 0x7a6a62, horizon: 0x8eaad4, fog: 0xc8d2de,
    ta: 0x8a9a48, tb: 0x9a9450, row: ['cypress', 7, 4, 0.8, 1.1], scatter: [['bush', 1.2, 8, 90, 1, 0.7, 1.1, 'b'], ['leafy', 0.1, 20, 150, 1, 0.8, 1.3, 'b'], ['rock', 0.04, 8, 90, 1, 0.5, 1.6, 'b']],
    build: [[19, 26, 80, 12, 20, 6, 10, 1]], tints: [0xe8dcc0, 0xd9b890, 0xc98a5a], tunnel: 0.3, bridge: 1.2, water: 0x5a7a6a, mon: ['ar_gloria', 'ar_portones'] })  },

  // Brasil: de la selva amazónica a las playas de Río pasando por la capital, en la sabana roja del Planalto; por el otro ramal, la llovizna de São Paulo
  { id: 'BR', lvl: 5, sign: ['#0a6e3a', '#ffffff'], country: 'BRASIL', cities: [
    C('MANAOS', 'rain', 'selva', { sky: 'Aguacero en la selva', road: ['BR-174', 'Avenida Torquato Tapajós'], rain: 0.9, grip: 0.87, night: 0.18, fogNear: 60, fogFar: 560, amp: 10, ridge: 8, mtn: 0.2,
      scatter: [['jungle', 0.8, 36, 170, 2, 0.75, 1.35, 'b'], ['jungle', 0.12, 15, 36, 1, 0.7, 1.1, 'b'], ['palm', 0.14, 16, 90, 1, 0.8, 1.25, 'b'], ['bush', 0.6, 5, 60, 1, 0.7, 1.6, 'b']],
      build: [[17, 24, 80, 10, 18, 5, 12, 1]], tints: [0xe2a4a0, 0xe8d9a0, 0xa8c8d4, 0xf0e2c8], water: 0x2a2620, susp: true, steel: 0xe6e6e0, bridge: 2.4, tunnel: 0.3,
      mon: ['br_amazonas', 'br_arena'] }),
    C('BRASILIA', 'noon', 'sabana', { sky: 'Sol de mediodía en el Planalto', road: ['DF-002', 'Eixo Rodoviário'], cloudiness: 0.35, amp: 5, ridge: 5, mtn: 0.1, city: 0.4,
      ta: 0x9a8a48, tb: 0x8a9040, verge: 0xb06a44, scatter: [['acacia', 0.2, 10, 170, 1, 0.8, 1.2, 'b'], ['bush', 0.4, 5, 90, 1, 0.6, 1.3, 'b'], ['palm', 0.05, 8, 80, 1, 0.8, 1.2, 'b']],
      build: [[13, 30, 110, 26, 40, 10, 18, 1]], tints: [0xf0eee8, 0xe2e0d8, 0xd9d2c4], tunnel: 0.5, bridge: 1, water: 0x3a6a8a, mon: ['br_catedral', 'br_congreso'] }),
    C('RÍO DE JANEIRO', 'day', 'costa', { sky: 'Día de playa entre morros', road: ['BR-101', 'Avenida Brasil'], amp: 34, ridge: 28, mtnFar: 0x86a890, mtnNear: 0x4f7a50,
      ta: 0x3f7a34, tb: 0x4f8a3a, sand: 0xf0e2b8, scrub: 0x6a9a50, city: 0, lamps: true, row: ['palm', 8, 3.4, 0.9, 1.2],
      scatter: [['jungle', 0.7, 15, 170, 2, 0.75, 1.3, 'l'], ['palm', 0.3, 16, 80, 1, 0.8, 1.25, 'l'], ['bush', 0.5, 5, 60, 1, 0.7, 1.5, 'l'], ['palm', 0.14, 9, 35, 1, 0.8, 1.2, 'r']],
      build: [[6, 22, 60, 14, 20, 14, 36, 1], [15, 70, 150, 18, 28, 20, 50, 1]], tints: [0xf0ece0, 0xe6dcc8, 0xd9e2e6, 0xe8d4b8], water: 0x1f7a9a, tunnel: 1.4, bridge: 1.2,
      mon: ['br_cristo', 'br_pan', 'br_lapa'] }),
  ],
  alt: C('SÃO PAULO', 'overcast', 'metro', { sky: 'Llovizna entre rascacielos', road: ['SP-015', 'Marginal Tietê'], rain: 0.35, wet: 0.75, grip: 0.92, ta: 0x4a5a3e, tb: 0x3a4a34,
    row: ['leafy', 8, 3.3, 0.7, 0.95], build: [[4, 22, 50, 15, 24, 20, 70, 1], [6, 78, 188, 22, 36, 40, 120, 1]], tints: [0xc8c4bc, 0xa8a8a8, 0xd9d2c4, 0x8a94a0, 0xb8a898],
    steel: 0xe8e8e6, bridge: 2, tunnel: 1, water: 0x4a4a3e, mon: ['br_masp', 'br_copan'] })  },

  // Canadá: de la nieve de Quebec a los rascacielos de Toronto junto al lago, pasando por Montreal; por el otro ramal, los bosques de Ottawa
  { id: 'CA', lvl: 5, sign: ['#0a6e3a', '#ffffff'], country: 'CANADÁ', cities: [
    C('QUEBEC', 'snow', 'alpes', { sky: 'Nevada junto al San Lorenzo', road: ['A-40', 'Boulevard Champlain'], snow: 0.7, grip: 0.84, snowRoad: 0.45, amp: 16, ridge: 14, mtn: 0.5, lamps: true,
      scatter: [['spine', 1.0, 5, 175, 2, 0.75, 1.5, 'b'], ['rock', 0.06, 5, 80, 1, 0.6, 2.2, 'b']],
      build: [[11, 24, 80, 11, 16, 8, 14, 1]], tints: [0x9c968a, 0xb4683f, 0xd9d2c0, 0x8a4a3a], susp: true, steel: 0x6f8a80, water: 0x3a5068, tunnel: 1, bridge: 1.6,
      mon: ['ca_frontenac', 'ca_stlouis'] }),
    C('MONTREAL', 'overcast', 'gris', { sky: 'Aguanieve', road: ['A-15', 'Autoroute Décarie'], rain: 0.3, snow: 0.25, wet: 0.8, grip: 0.9, snowRoad: 0.1, fogNear: 110, fogFar: 700,
      ta: 0x7a8474, tb: 0x9aa09a, verge: 0x8a8c88, steel: 0x5a7a6a, mon: ['ca_olimpico', 'ca_biosfera'] }),
    C('TORONTO', 'night', 'costa', { sky: 'Noche junto al lago Ontario', road: ['QEW', 'Gardiner Expressway'], city: 1, mtn: 0, amp: 3, ridge: 2,
      ta: 0x3a463a, tb: 0x2e3a30, verge: 0x55554f, sand: 0x4a4e4a, scrub: 0x3a443a, lamps: true, row: ['leafy', 8, 3.3, 0.7, 0.95],
      scatter: [['leafy', 0.12, 6, 30, 1, 0.7, 1.1, 'l'], ['bush', 0.2, 5, 14, 1, 0.6, 1.1, 'l']],
      build: [[5, 24, 50, 15, 24, 14, 74, 2], [7, 78, 188, 22, 36, 40, 140, 1]], tints: [0x9aa4b0, 0x707a88, 0xb0a090, 0x8a8f9c, 0x7fa8c8],
      tunnel: 0.6, bridge: 2, water: 0x0a1626, steel: 0x8a9096, win: 0xffd28a, mon: ['ca_cn', 'ca_domo', 'ca_ayto'] }),
  ],
  alt: C('OTTAWA', 'day', 'boreal', { sky: 'Día frío y despejado entre bosques', road: ['ON-417', 'Queensway'], amp: 14, ridge: 12, mtn: 0.4,
    scatter: [['fir', 1.0, 5, 175, 2, 0.75, 1.5, 'b'], ['leafy', 0.4, 8, 150, 2, 0.9, 1.4, 'b'], ['rock', 0.08, 5, 90, 1, 0.6, 2.4, 'b'], ['bush', 0.2, 5, 40, 1, 0.6, 1.2, 'b']],
    build: [[23, 28, 90, 12, 18, 6, 12, 1]], tints: [0xb9a888, 0x9a3a30, 0xd9d2c0, 0x6a4a38], water: 0x2f5a7a, bridge: 1.8, tunnel: 0.8, mon: ['ca_parlamento', 'ca_galeria'] })  },
];
