// Países de Oceanía. Cada país es un circuito de tres ciudades (cities) y, si tiene bifurcación, una ciudad
// alternativa a la central (alt). Formato y entornos disponibles: ver kit.js.
//   id: código ISO de dos letras (identifica el país en la partida guardada: no cambiarlo)
//   lvl: dificultad de 0 a 7 (tiempo, tráfico y curvas; también ordena los países dentro del continente)
//   sign: color de los paneles de carretera [fondo, texto]
// EN: nombres en inglés de países y ciudades y textos del tiempo que hace (los que no estén ya en i18n.js).
import { C } from './kit.js';

export const EN = {
  'NUEVA ZELANDA': 'NEW ZEALAND', 'SÍDNEY': 'SYDNEY',
  'Tarde soleada junto al Índico': 'Sunny afternoon by the Indian Ocean', 'Sol de mediodía en el desierto rojo': 'Midday sun in the red desert', 'Chubascos y claros': 'Showers and sunny spells', 'Día despejado en la bahía': 'Clear day on the harbour',
  'Día despejado junto al lago Wakatipu': 'Clear day by Lake Wakatipu', 'Viento y llovizna': 'Wind and drizzle', 'Bruma y vapor de las fumarolas': 'Mist and steam from the fumaroles', 'Atardecer en el golfo de Hauraki': 'Sunset over the Hauraki Gulf',
};

export default [
  { id: 'AU', lvl: 1, sign: ['#0a6e3a', '#ffffff'], country: 'AUSTRALIA', cities: [
    C('PERTH', 'warm', 'costa', { sky: 'Tarde soleada junto al Índico', road: ['SR2', 'Mitchell Freeway'], amp: 10, ridge: 8, mtn: 0.15, city: 0.4, ta: 0x9a9a52, tb: 0x7a8a44, sand: 0xeedfb4, scrub: 0xa8a868,
      row: ['palm', 6, 3.4, 0.85, 1.2], scatter: [['bush', 0.8, 6, 110, 2, 0.8, 2, 'l'], ['leafy', 0.2, 12, 140, 1, 0.8, 1.3, 'l'], ['palm', 0.08, 9, 35, 1, 0.8, 1.2, 'r']],
      build: [[13, 40, 140, 16, 26, 8, 30, 2]], tints: [0xe8e0cc, 0xc8d4dc, 0xd9c8a8, 0xf0ece0], water: 0x1a7a9a, tunnel: 0.3, bridge: 1.2, mon: ['au_campanas', 'au_rottnest', 'au_kingspark'] }),
    C('ALICE SPRINGS', 'noon', 'sabana', { sky: 'Sol de mediodía en el desierto rojo', road: ['A87', 'Stuart Highway'], ta: 0xb5532c, tb: 0xa84a2a, verge: 0xa85a3a, amp: 6, ridge: 12, mtn: 0.5, mtnFar: 0xc88a6a, mtnNear: 0x9a4a30,
      ground: 0x9a5030, hemiGround: 0xc07a50, fog: 0xe8d0b0,
      scatter: [['acacia', 0.12, 10, 170, 1, 0.8, 1.3, 'b'], ['bush', 0.5, 5, 120, 1, 0.6, 1.3, 'b'], ['rock', 0.1, 6, 120, 1, 0.5, 2.6, 'b']],
      build: [[61, 30, 90, 9, 14, 4, 6, 1]], tints: [0xd9c8a8, 0xb8a080, 0xc8ccd0], tunnel: 0.1, bridge: 0.6, water: 0xb08a5c, steel: 0x9a8a78, mon: ['au_uluru', 'au_katatjuta'] }),
    C('SÍDNEY', 'day', 'costa', { sky: 'Día despejado en la bahía', road: ['M1', 'Cahill Expressway'], city: 0.8, lamps: true, amp: 14, ridge: 10, mtn: 0.1, ta: 0x5a8a3a, tb: 0x4a7a34, sand: 0xc8b890, scrub: 0x6a8a4a,
      row: ['leafy', 6, 3.4, 0.75, 1.0], scatter: [['leafy', 0.3, 10, 120, 1, 0.8, 1.4, 'l'], ['bush', 0.5, 6, 90, 2, 0.7, 1.6, 'l'], ['palm', 0.06, 9, 35, 1, 0.8, 1.2, 'r']],
      build: [[6, 22, 60, 14, 22, 12, 40, 2], [11, 70, 160, 22, 34, 40, 110, 2]], tints: [0xd9c8a0, 0x9ab4c8, 0xc8d0d8, 0xb8a888],
      water: 0x1a5a8a, susp: false, steel: 0x5f666e, bridge: 1.6, tunnel: 0.8, mon: ['au_sydneytower', 'au_opera', 'au_qvb', 'au_harbour'] }),
  ],
  alt: C('MELBOURNE', 'overcast', 'ciudad', { sky: 'Chubascos y claros', road: ['M1', 'Monash Freeway'], rain: 0.25, wet: 0.5, grip: 0.97, city: 1, mtn: 0, row: ['leafy', 5, 3.3, 0.72, 0.95],
    build: [[6, 17, 22, 21, 25, 16, 24, 1], [9, 60, 160, 22, 34, 24, 70, 2]], tints: [0x8a5a44, 0xd9c8a0, 0x9aa4b0, 0xc8beb0], bridge: 1.8, tunnel: 0.8, water: 0x5a6a52, mon: ['au_flinders', 'au_eureka'] }) },
  { id: 'NZ', lvl: 3, sign: ['#0a6e3a', '#ffffff'], country: 'NUEVA ZELANDA', cities: [
    C('QUEENSTOWN', 'day', 'boreal', { sky: 'Día despejado junto al lago Wakatipu', road: ['SH6A', 'Frankton Road'], kind: 'coast', sand: 0x8a9488, scrub: 0x7a8a50, mtn: 1, amp: 30, ridge: 30, mtnFar: 0xf2f5f8, mtnNear: 0x7a8a9a,
      ta: 0x7a8a44, tb: 0x5a7a3c, water: 0x2a6a8a, scatter: [['fir', 0.9, 6, 160, 2, 0.75, 1.4, 'l'], ['rock', 0.12, 5, 90, 1, 0.6, 2.4, 'b'], ['bush', 0.4, 5, 60, 1, 0.6, 1.2, 'l']],
      tunnel: 1, bridge: 1, mon: ['nz_kawarau', 'nz_wakatipu', 'nz_gondola'] }),
    C('WELLINGTON', 'overcast', 'ciudad', { sky: 'Viento y llovizna', road: ['SH1', 'Wellington Urban Motorway'], rain: 0.35, wet: 0.8, grip: 0.9, amp: 16, ridge: 14, mtn: 0.5, city: 0.7, ta: 0x4f7a3e, tb: 0x40683a,
      scatter: [['bush', 0.7, 5, 90, 2, 0.7, 1.6, 'b'], ['leafy', 0.2, 20, 160, 1, 0.8, 1.3, 'b']],
      build: [[5, 18, 40, 10, 14, 7, 12, 1], [11, 60, 150, 20, 30, 20, 50, 2]], tints: [0xe8e4d8, 0xc8d4c0, 0xd9b890, 0x8aa0b0, 0xb85a4a], tunnel: 1.6, bridge: 0.8, water: 0x3a5a66, mon: ['nz_colmena', 'nz_cablecar'] }),
    C('AUCKLAND', 'sunset', 'costa', { sky: 'Atardecer en el golfo de Hauraki', road: ['SH1', 'Auckland Northern Motorway'], city: 0.8, lamps: true, amp: 14, ridge: 12, mtn: 0.2, ta: 0x5a8a3a, tb: 0x4a7a34, sand: 0xb8a888, scrub: 0x6a8a4a,
      row: ['palm', 7, 3.4, 0.85, 1.2], scatter: [['leafy', 0.3, 10, 120, 1, 0.8, 1.4, 'l'], ['bush', 0.5, 6, 90, 2, 0.7, 1.6, 'l'], ['palm', 0.06, 9, 35, 1, 0.8, 1.2, 'r']],
      build: [[7, 22, 60, 12, 20, 10, 36, 2], [13, 70, 160, 20, 32, 30, 90, 2]], tints: [0xe6e0d0, 0xa8bcc8, 0xc8d0d8, 0xd9c8a8],
      water: 0x2a5a7a, susp: false, steel: 0x8a9096, bridge: 2, tunnel: 0.6, mon: ['nz_skytower', 'nz_rangitoto', 'nz_onetree'] }),
  ],
  alt: C('ROTORUA', 'fog', 'boreal', { sky: 'Bruma y vapor de las fumarolas', road: ['SH5', 'Thermal Explorer Highway'], fog: 0xd8dcd8, fogNear: 40, fogFar: 520, grip: 0.95, wet: 0.3, amp: 14, ridge: 14, ta: 0x4a7a38, tb: 0x3f6a34,
    scatter: [['fir', 0.8, 6, 170, 2, 0.75, 1.4, 'b'], ['jungle', 0.3, 8, 120, 1, 0.7, 1.1, 'b'], ['bush', 0.7, 5, 60, 1, 0.7, 1.5, 'b'], ['rock', 0.08, 5, 90, 1, 0.6, 2.2, 'b']],
    tints: [0x9a3a30, 0xd9d2c0, 0xc9b070], water: 0x4a9a9a, tunnel: 0.5, bridge: 1.2, mon: ['nz_geiser', 'nz_wharenui'] }) },
];
