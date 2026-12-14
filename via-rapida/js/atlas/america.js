// Países de América. Cada país es un circuito de tres ciudades (cities) y, si tiene bifurcación, una ciudad
// alternativa a la central (alt). Formato y entornos disponibles: ver kit.js.
//   id: código ISO de dos letras (identifica el país en la partida guardada: no cambiarlo)
//   lvl: dificultad de 0 a 7 (tiempo, tráfico y curvas; también ordena los países dentro del continente)
//   sign: color de los paneles de carretera [fondo, texto]
// EN: nombres en inglés de países y ciudades y textos del tiempo que hace (los que no estén ya en i18n.js).
import { C } from './kit.js';

export const EN = {
  'MÉXICO': 'MEXICO', 'CIUDAD DE MÉXICO': 'MEXICO CITY', 'LA HABANA': 'HAVANA', 'CARTAGENA DE INDIAS': 'CARTAGENA', 'MEDELLÍN': 'MEDELLIN', 'BOGOTÁ': 'BOGOTA',
  'PERÚ': 'PERU', 'CUZCO': 'CUSCO',
  'Sol de mediodía entre cactus': 'Midday sun among the cacti', 'Día despejado entre agaves': 'Clear day among the agave fields', 'Tarde con bruma en el valle': 'Hazy afternoon in the valley',
  'Chubasco tropical': 'Tropical shower', 'Día despejado en el Caribe': 'Clear day in the Caribbean', 'Aguacero tropical': 'Tropical downpour', 'Atardecer en el Malecón': 'Sunset on the Malecón',
  'Tarde cálida entre palmas': 'Warm afternoon among the palms', 'Tarde cálida en el Caribe': 'Warm afternoon in the Caribbean', 'Día despejado en la cordillera': 'Clear day in the mountains',
  'Lluvia en el altiplano': 'Rain on the high plateau', 'Atardecer en el valle del Cauca': 'Sunset in the Cauca valley', 'Garúa en la Costa Verde': 'Coastal drizzle on the Costa Verde',
  'Sol de mediodía al pie del volcán': 'Midday sun at the foot of the volcano', 'Lluvia fina en los Andes': 'Light rain in the Andes', 'Cielo limpio del altiplano': 'Crisp sky over the high plateau',
};

export default [
  { id: 'US', lvl: 6, sign: ['#0a6e3a', '#ffffff'], country: 'EE. UU.', cities: [
    C('SAN FRANCISCO', 'fog', 'costa', { sky: 'Niebla en la bahía', fogNear: 30, fogFar: 520, amp: 24, row: ['upine', 7, 4.5, 0.7, 1.0],
      build: [[7, 22, 60, 12, 18, 8, 16, 1], [17, 70, 150, 20, 30, 20, 60, 2]], tints: [0xe8dcc8, 0xd9b8a0, 0xc8d4d9, 0xf0e6d8],
      susp: true, steel: 0xc0392b, bridge: 3.5, tunnel: 0.5, water: 0x3a5a66, mon: ['transamerica', 'coit', 'alcatraz'] }),
    C('LAS VEGAS', 'dusk', 'desierto', { sky: 'Anochecer en el desierto', city: 0.5, lamps: true, row: ['palm', 6, 3.4, 0.85, 1.2], win: 0xff58c8,
      build: [[7, 22, 50, 16, 26, 14, 44, 1], [17, 24, 90, 9, 16, 5, 10, 1]], tints: [0xd9b888, 0x8a7aa8, 0xb89a70, 0x6a80a8], tunnel: 0.3, mon: ['strat', 'luxorp', 'rueda'] }),
    C('NUEVA YORK', 'night', 'metro', { sky: 'Noche', mon: ['empire', 'libertad', 'wtc'] }),
  ],
  alt: C('CHICAGO', 'snow', 'metro', { sky: 'Ventisca', snow: 0.8, grip: 0.82, snowRoad: 0.45, night: 0.3, ta: 0xe6eaf0, tb: 0xd2d9e2, verge: 0xdde2e8,
    tints: [0x7a8494, 0x5f6876, 0x9a8f84, 0x8a94a4], steel: 0x8a3a30, water: 0x2a3a4a, bridge: 2.5, mon: ['willis', 'hancock'] })  },
  // México: del desierto de cactus del norte a los campos de agave y al valle de la capital; por el ramal izquierdo, la selva baja de Yucatán
  { id: 'MX', lvl: 0, sign: ['#0a6e3a', '#ffffff'], country: 'MÉXICO', cities: [
    C('MONTERREY', 'noon', 'desierto', { sky: 'Sol de mediodía entre cactus', road: ['MEX-85', 'Avenida Constitución'], mtn: 1, amp: 12, ridge: 26, ta: 0xc9a870, tb: 0xb08a58, verge: 0xb89c70,
      mtnFar: 0xbfae94, mtnNear: 0x8f7c66, scatter: [['cactus', 0.5, 6, 150, 1.5, 0.7, 1.5, 'b'], ['bush', 0.3, 5, 90, 1, 0.6, 1.2, 'b'], ['rock', 0.14, 5, 150, 1, 0.5, 3, 'b']],
      build: [[13, 24, 90, 12, 20, 6, 14, 1]], tints: [0xd9c8a8, 0xc9a880, 0xe2d2b4, 0xb8b0a4], tunnel: 0.5, bridge: 0.8, mon: ['mx_faro', 'mx_fundidora'] }),
    C('GUADALAJARA', 'day', 'campo', { sky: 'Día despejado entre agaves', road: ['MEX-15', 'Avenida Vallarta'], amp: 10, ridge: 8, mtn: 0.5, ta: 0x8a9a5a, tb: 0x6a9070, verge: 0x9a8a6a,
      row: ['palm', 8, 3.5, 0.8, 1.1], scatter: [['bush', 1.2, 7, 100, 1, 0.6, 1.0, 'b'], ['cactus', 0.07, 8, 90, 1, 0.8, 1.3, 'b'], ['leafy', 0.1, 20, 150, 1, 0.8, 1.3, 'b']],
      build: [[9, 22, 70, 12, 20, 7, 13, 1]], tints: [0xe8c890, 0xd98a5a, 0xf0e2c8, 0xc96a4a], tunnel: 0.5, bridge: 1.4, mon: ['mx_catgdl', 'mx_arcos'] }),
    C('CIUDAD DE MÉXICO', 'warm', 'ciudad', { sky: 'Tarde con bruma en el valle', road: ['Periférico', 'Paseo de la Reforma'], mtn: 0.9, city: 1, fogNear: 150, mtnFar: 0xe6ddd2, mtnNear: 0x8f8a92,
      ta: 0x6f8a44, tb: 0x5a7a3a, build: [[5, 18, 26, 18, 25, 16, 30, 1], [8, 60, 170, 22, 34, 24, 80, 2]], tints: [0xd9c8b0, 0xc98a6a, 0xb8c0c8, 0xe2d2b8, 0xd9a05a], mon: ['mx_angel', 'mx_bellas', 'mx_latino'] }),
  ],
  alt: C('MÉRIDA', 'overcast', 'selva', { sky: 'Chubasco tropical', road: ['MEX-180', 'Paseo de Montejo'], rain: 0.45, wet: 0.8, grip: 0.92, amp: 4, ridge: 3, mtn: 0,
    scatter: [['jungle', 0.4, 8, 170, 1, 0.7, 1.2, 'b'], ['palm', 0.3, 6, 100, 1, 0.8, 1.25, 'b'], ['bush', 0.8, 5, 80, 1, 0.7, 1.6, 'b']],
    build: [[17, 24, 80, 10, 16, 5, 9, 1]], tints: [0xf0e6d0, 0xe8c36a, 0xd98a6a, 0xf6f0e2], tunnel: 0.2, bridge: 1, mon: ['mx_kukulcan', 'mx_patria'] })  },
  // Cuba: de la costa de la Sierra Maestra a los cañaverales del centro y al Malecón; por el ramal izquierdo, las casas de colores de Trinidad
  { id: 'CU', lvl: 1, sign: ['#0b4aa0', '#ffffff'], country: 'CUBA', cities: [
    C('SANTIAGO DE CUBA', 'day', 'costa', { sky: 'Día despejado en el Caribe', road: ['CC', 'Carretera Central'], amp: 30, ridge: 28, ta: 0x5f8a3a, tb: 0x3f7a34, sand: 0xe8dcb4, scrub: 0x6f9a4a, water: 0x1a8aa0,
      row: ['palm', 5, 3.4, 0.9, 1.3], scatter: [['jungle', 0.5, 12, 150, 2, 0.7, 1.2, 'l'], ['palm', 0.3, 7, 80, 1, 0.8, 1.3, 'l'], ['bush', 0.6, 6, 90, 1, 0.7, 1.6, 'l'], ['palm', 0.12, 9, 35, 1, 0.8, 1.2, 'r']],
      build: [[23, 40, 120, 12, 20, 6, 12, 1]], tints: [0xf0d890, 0xe89a7a, 0x8ac8c8, 0xf0e6d0, 0xb8d8a0], tunnel: 0.8, bridge: 1, mon: ['cu_roca', 'cu_catstgo'] }),
    C('SANTA CLARA', 'rain', 'campo', { sky: 'Aguacero tropical', road: ['A1', 'Autopista Nacional'], rain: 0.8, grip: 0.87, night: 0.15, amp: 6, ridge: 5, mtn: 0.3, ta: 0x4f8a3a, tb: 0x6f9a44,
      row: ['palm', 6, 3.6, 0.9, 1.3], scatter: [['bush', 1.0, 6, 90, 1, 0.8, 1.3, 'b'], ['palm', 0.3, 10, 150, 1, 0.9, 1.4, 'b'], ['leafy', 0.08, 20, 150, 1, 0.8, 1.3, 'b']],
      build: [[19, 24, 80, 10, 18, 5, 9, 1]], tints: [0xf0d890, 0x8ac8c8, 0xe8a090, 0xf0e6d0], tunnel: 0.3, bridge: 1.5, mon: ['cu_che', 'cu_glorieta'] }),
    C('LA HABANA', 'sunset', 'costa', { sky: 'Atardecer en el Malecón', road: ['Malecón', 'Avenida de Maceo'], city: 0.8, lamps: true, amp: 5, ridge: 4, mtn: 0.1, ta: 0x6f8a44, tb: 0x5a7a3a,
      row: ['palm', 7, 3.4, 0.85, 1.25], scatter: [['palm', 0.14, 8, 60, 1, 0.8, 1.2, 'l'], ['bush', 0.2, 5, 30, 1, 0.6, 1.2, 'l']],
      build: [[5, 20, 36, 14, 22, 10, 22, 1], [11, 60, 150, 18, 28, 16, 50, 2]], tints: [0xf0c8a0, 0x8ac0c8, 0xe8a0a0, 0xf0e0a0, 0xa8d0a8, 0xd9d2c0], water: 0x1f6a8a, tunnel: 0.6, bridge: 0.8,
      mon: ['cu_capitolio', 'cu_morro', 'cu_marti'] }),
  ],
  alt: C('TRINIDAD', 'warm', 'campo', { sky: 'Tarde cálida entre palmas', road: ['Circuito Sur', 'Carretera de Cienfuegos'], amp: 18, ridge: 20, mtn: 0.9, ta: 0x5f8f3a, tb: 0x4a7a34, mtnFar: 0x9ab89a, mtnNear: 0x5f8468,
    row: ['palm', 5, 3.5, 0.9, 1.3], scatter: [['jungle', 0.35, 14, 150, 2, 0.7, 1.2, 'b'], ['palm', 0.35, 7, 100, 1, 0.8, 1.3, 'b'], ['bush', 0.5, 5, 70, 1, 0.7, 1.5, 'b']],
    build: [[7, 20, 60, 10, 16, 5, 8, 1]], tints: [0xf0d060, 0x6ab8c8, 0xe88a8a, 0x8ac88a, 0xf0a060, 0xf0e6d0], tunnel: 0.6, bridge: 1.2, mon: ['cu_sanfco', 'cu_iznaga'] })  },
  // Colombia: del Caribe amurallado al valle verde de la cordillera y a la sabana lluviosa de la capital; por el ramal izquierdo, los cañaverales del Cauca
  { id: 'CO', lvl: 2, sign: ['#0a6e3a', '#ffffff'], country: 'COLOMBIA', cities: [
    C('CARTAGENA DE INDIAS', 'warm', 'costa', { sky: 'Tarde cálida en el Caribe', road: ['Ruta 90', 'Avenida Santander'], amp: 6, ridge: 4, mtn: 0.1, ta: 0x7f9a4a, tb: 0x5f8a3c, sand: 0xe6d8b0, scrub: 0x7a9a52, water: 0x1f8a9a,
      row: ['palm', 5, 3.4, 0.9, 1.3], scatter: [['palm', 0.25, 7, 70, 1, 0.8, 1.3, 'l'], ['bush', 0.5, 6, 90, 1, 0.7, 1.5, 'l'], ['palm', 0.12, 9, 35, 1, 0.8, 1.2, 'r']],
      build: [[7, 22, 60, 12, 18, 7, 13, 1], [19, 70, 150, 18, 26, 30, 70, 2]], tints: [0xe8b840, 0xd9603a, 0x3f7ab8, 0xf0e6d0, 0xe88aa0], tunnel: 0.3, bridge: 1.2, mon: ['co_sanfelipe', 'co_reloj'] }),
    C('MEDELLÍN', 'day', 'selva', { sky: 'Día despejado en la cordillera', road: ['Ruta 25', 'Avenida Regional'], amp: 30, ridge: 32, mtn: 1, city: 0.5, lamps: true, ta: 0x3f7a34, tb: 0x4f8a3a, mtnFar: 0x86ac94, mtnNear: 0x4f7a58,
      scatter: [['jungle', 0.6, 10, 170, 1, 0.75, 1.3, 'b'], ['palm', 0.2, 6, 90, 1, 0.8, 1.25, 'b'], ['bush', 0.6, 5, 60, 1, 0.7, 1.6, 'b']],
      build: [[7, 22, 60, 14, 20, 12, 40, 2], [13, 70, 160, 16, 24, 20, 60, 1]], tints: [0xb8603c, 0xc9704a, 0xa85a3a, 0xd9cdb8], tunnel: 1.6, bridge: 1.6, mon: ['co_coltejer', 'co_uribe'] }),
    C('BOGOTÁ', 'rain', 'ciudad', { sky: 'Lluvia en el altiplano', road: ['Calle 26', 'Avenida El Dorado'], rain: 0.7, grip: 0.87, mtn: 1, amp: 8, ridge: 22, city: 0.9, ta: 0x4f7a3e, tb: 0x3f6a38, mtnFar: 0x6f8478, mtnNear: 0x3f5a48,
      build: [[5, 18, 26, 18, 25, 14, 30, 1], [8, 60, 170, 22, 34, 24, 90, 2]], tints: [0xb0583a, 0xc0684a, 0x9a9a9a, 0xd0c8b8], mon: ['co_monserrate', 'co_primada', 'co_colpatria'] }),
  ],
  alt: C('CALI', 'sunset', 'sabana', { sky: 'Atardecer en el valle del Cauca', road: ['Ruta 25', 'Autopista Suroriental'], amp: 6, ridge: 18, mtn: 0.9, ta: 0x7f9a44, tb: 0x93a04e, verge: 0x8a8a5a,
    row: ['palm', 6, 3.5, 0.9, 1.3], scatter: [['bush', 1.2, 6, 100, 1, 0.8, 1.3, 'b'], ['palm', 0.2, 8, 120, 1, 0.8, 1.3, 'b'], ['leafy', 0.12, 16, 150, 1, 0.8, 1.4, 'b']],
    build: [[11, 22, 70, 12, 20, 7, 16, 1]], tints: [0xf0ece2, 0xe8d8b0, 0xd98a5a, 0xc8d4d9], tunnel: 0.4, bridge: 1.4, mon: ['co_cristorey', 'co_ermita'] })  },
  // Perú: de la garúa de la costa al desierto del volcán y a la sierra de piedra del Cuzco; por el ramal izquierdo, el altiplano del Titicaca
  { id: 'PE', lvl: 3, sign: ['#0a6e3a', '#ffffff'], country: 'PERÚ', cities: [
    C('LIMA', 'fog', 'costa', { sky: 'Garúa en la Costa Verde', road: ['Costa Verde', 'Circuito de Playas'], fogNear: 40, fogFar: 560, wet: 0.5, grip: 0.91, amp: 18, ridge: 16, mtn: 0.3,
      ta: 0xb09a70, tb: 0x8a8a5a, sand: 0xa8a090, scrub: 0x8a8a62, water: 0x4a6a70, row: ['palm', 7, 3.4, 0.85, 1.2],
      scatter: [['bush', 0.5, 6, 90, 2, 0.7, 1.6, 'l'], ['palm', 0.1, 9, 50, 1, 0.8, 1.2, 'l'], ['rock', 0.1, 6, 80, 1, 0.6, 2.4, 'b']],
      build: [[7, 30, 90, 14, 22, 12, 40, 2]], tints: [0xe6d8b0, 0xd9c8b8, 0xc8d0d4, 0xe8c070], tunnel: 0.4, bridge: 1, mon: ['pe_catlima', 'pe_faro'] }),
    C('AREQUIPA', 'noon', 'desierto', { sky: 'Sol de mediodía al pie del volcán', road: ['PE-34A', 'Variante de Uchumayo'], mtn: 1, amp: 16, ridge: 30, mtnFar: 0xf0ece6, mtnNear: 0x8a7a70, ta: 0xc9b088, tb: 0xa89a70,
      scatter: [['cactus', 0.3, 6, 150, 1.5, 0.7, 1.3, 'b'], ['rock', 0.3, 5, 150, 1, 0.5, 3.2, 'b'], ['bush', 0.25, 5, 80, 1, 0.6, 1.2, 'b']],
      build: [[11, 24, 80, 10, 18, 6, 11, 1]], tints: [0xf2eee2, 0xe8e2d2, 0xf6f2ea, 0xd9d2c0], tunnel: 1, bridge: 1.2, mon: ['pe_catarequipa', 'pe_yanahuara'] }),
    C('CUZCO', 'overcast', 'campo', { sky: 'Lluvia fina en los Andes', road: ['PE-3S', 'Avenida de la Cultura'], rain: 0.55, wet: 0.88, grip: 0.87, amp: 30, ridge: 30, mtn: 1, mtnFar: 0xe8ecf0, mtnNear: 0x6f7a70,
      ta: 0x8a8a4a, tb: 0x6a7a3c, verge: 0x7a7a5a, row: null, scatter: [['bush', 0.5, 5, 90, 2, 0.6, 1.4, 'b'], ['rock', 0.15, 6, 100, 1, 0.6, 2.6, 'b'], ['leafy', 0.15, 10, 140, 1, 0.8, 1.4, 'b']],
      build: [[7, 22, 70, 10, 16, 5, 9, 1]], tints: [0xf0e8d8, 0xc98a5a, 0xa87a62, 0xe2d2b8], tunnel: 1.6, bridge: 0.8, mon: ['pe_machu', 'pe_catcuzco', 'pe_sacsay'] }),
  ],
  alt: C('PUNO', 'day', 'costa', { sky: 'Cielo limpio del altiplano', road: ['PE-3S', 'Avenida Costanera'], zenith: 0x1f5fc8, horizon: 0xc4dcf4, cloudiness: 0.25, fog: 0xc8def2, fogNear: 300, amp: 14, ridge: 12, mtn: 0.8, mtnFar: 0xeef2f6, mtnNear: 0x8a8a7a,
    ta: 0xb09a50, tb: 0x8a7a40, verge: 0x9a8a5a, sand: 0xa89858, scrub: 0x9a8a4a, water: 0x1f4a8a, row: null,
    scatter: [['bush', 0.5, 6, 100, 2, 0.6, 1.2, 'l'], ['rock', 0.2, 6, 120, 1, 0.6, 2.6, 'l']],
    build: [[13, 30, 100, 10, 16, 5, 9, 1]], tints: [0xb8704a, 0xc98a5a, 0xa86a4a, 0xd9c8a8], tunnel: 0.5, bridge: 1, mon: ['pe_uros', 'pe_sillustani'] })  },
];
