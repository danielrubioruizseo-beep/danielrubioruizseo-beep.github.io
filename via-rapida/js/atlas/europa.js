// Países de Europa. Cada país es un circuito de tres ciudades (cities) y, si tiene bifurcación, una ciudad
// alternativa a la central (alt). Formato y entornos disponibles: ver kit.js.
//   id: código ISO de dos letras (identifica el país en la partida guardada: no cambiarlo)
//   lvl: dificultad de 0 a 7 (tiempo, tráfico y curvas; también ordena los países dentro del continente)
//   sign: color de los paneles de carretera [fondo, texto]
// EN: nombres en inglés de países y ciudades y textos del tiempo que hace (los que no estén ya en i18n.js).
import { C } from './kit.js';

export const EN = {};

export default [
  { id: 'ES', lvl: 0, sign: ['#0b4aa0', '#ffffff'], country: 'ESPAÑA', cities: [
    C('BARCELONA', 'sunset', 'costa', { sky: 'Atardecer en la costa', susp: true, steel: 0xe6e6e2, mon: ['sagrada', 'glories', 'colon'] }),
    C('SEVILLA', 'warm', 'campo', { sky: 'Tarde de calor con calima', dust: 0.25, grip: 0.97, amp: 6, ridge: 4, mtn: 0.3, ta: 0xa89a58, tb: 0x8a8a44,
      row: ['palm', 7, 3.4, 0.8, 1.1], scatter: [['bush', 0.4, 5, 70, 1, 0.6, 1.4, 'b'], ['upine', 0.15, 20, 150, 1, 0.8, 1.3, 'b']],
      build: [[11, 22, 60, 12, 20, 7, 12, 1]], tints: [0xf2ead8, 0xe8c36a, 0xf6f0e2, 0xd9a05a], tunnel: 0.4, bridge: 1.6, mon: ['giralda', 'oro', 'plaza'] }),
    C('MADRID', 'day', 'ciudad', { sky: 'Día despejado', mtn: 0.6, ta: 0x8a8a4a, tb: 0x6f8a44,
      build: [[6, 18, 24, 20, 25, 18, 26, 1], [9, 60, 160, 22, 34, 24, 60, 2]], tints: [0xc9735a, 0xe2d2b8, 0xb8604a, 0xd9c8a8], mon: ['kio', 'alcala', 'cuatro'] }),
  ],
  // alt: ciudad alternativa a la central (la otra rama de la bifurcación)
  alt: C('GRANADA', 'overcast', 'campo', { sky: 'Tormenta de verano', rain: 0.5, wet: 0.85, grip: 0.9, mtn: 1, amp: 24, ridge: 26, mtnFar: 0xe6ecf0, mtnNear: 0x7a8490, ta: 0x7f8a4a, tb: 0x66803c,
    row: ['cypress', 6, 3.5, 0.8, 1.15], scatter: [['upine', 0.45, 8, 150, 2, 0.8, 1.4, 'b'], ['bush', 0.35, 5, 70, 1, 0.6, 1.4, 'b'], ['rock', 0.06, 8, 90, 1, 0.5, 1.8, 'b']],
    build: [[13, 24, 70, 12, 18, 7, 12, 1]], tints: [0xf4efe2, 0xe9dcc0, 0xd9b48a, 0xf0e6d2], tunnel: 1.4, bridge: 0.8, mon: ['alhambra', 'catgranada'] })  },
  { id: 'FR', lvl: 1, sign: ['#0b4aa0', '#ffffff'], country: 'FRANCIA', cities: [
    C('MARSELLA', 'day', 'costa', { sky: 'Día despejado en la costa', tints: [0xf0e4cc, 0xe6c8a0, 0xf6eede], water: 0x1a5f8a, mon: ['garde', 'major', 'if'] }),
    C('LYON', 'overcast', 'ciudad', { sky: 'Llovizna', rain: 0.45, wet: 0.8, grip: 0.9, mtn: 0.5, tints: [0xe2c8a0, 0xd9b48a, 0xe8d4b4, 0xc9a078], bridge: 2.2, mon: ['fourviere', 'crayon'] }),
    C('PARÍS', 'dusk', 'ciudad', { sky: 'Anochecer', mtn: 0, city: 1, mon: ['eiffel', 'arco', 'sacre'] }),
  ],
  alt: C('BURDEOS', 'warm', 'campo', { sky: 'Tarde soleada entre viñedos', amp: 7, ridge: 5, mtn: 0.15, ta: 0x7f9a44, tb: 0x93a04e,
    row: ['bush', 2, 4.2, 0.9, 1.2], scatter: [['bush', 1.3, 8, 90, 1, 0.7, 1.1, 'b'], ['leafy', 0.12, 20, 150, 1, 0.8, 1.3, 'b'], ['cypress', 0.05, 10, 80, 1, 0.8, 1.2, 'b']],
    build: [[19, 26, 80, 14, 22, 7, 12, 1]], tints: [0xe9dcbc, 0xdccba4, 0xf2e8d0], tunnel: 0.3, bridge: 2, water: 0x6a7a5a, mon: ['stmichel', 'bourse'] })  },
  { id: 'IT', lvl: 2, sign: ['#0a6e3a', '#ffffff'], country: 'ITALIA', cities: [
    C('MILÁN', 'fog', 'ciudad', { sky: 'Niebla', mtn: 0, tints: [0xc9c2b4, 0xb8b0a2, 0xd9d2c4, 0xa8a094], mon: ['duomo', 'unicredit'] }),
    C('FLORENCIA', 'warm', 'campo', { sky: 'Tarde cálida', amp: 18, tunnel: 1.2, mon: ['fiore', 'vecchio'] }),
    C('ROMA', 'sunset', 'campo', { sky: 'Atardecer', row: ['upine', 6, 4.5, 0.75, 1.0], mon: ['coliseo', 'pedro', 'angelo'] }),
  ],
  alt: C('VENECIA', 'overcast', 'costa', { sky: 'Llovizna en la laguna', rain: 0.4, wet: 0.85, grip: 0.9, mtn: 0, amp: 3, ridge: 2, ta: 0x6f8a4a, tb: 0x5a7a44, sand: 0x9a9a82, scrub: 0x6f8458,
    row: ['cypress', 8, 3.4, 0.8, 1.1], scatter: [['bush', 0.5, 6, 90, 2, 0.7, 1.6, 'l'], ['leafy', 0.1, 14, 120, 1, 0.8, 1.2, 'l']],
    build: [[7, 22, 60, 12, 18, 9, 15, 1], [17, 60, 140, 16, 24, 10, 18, 1]], tints: [0xd98a5a, 0xe6c79a, 0xc96a52, 0xeedcc0], water: 0x4a7a78, bridge: 2.4, tunnel: 0.2, mon: ['campanile', 'sanmarco'] })  },
  { id: 'CH', lvl: 3, sign: ['#0a6e3a', '#ffffff'], country: 'SUIZA', cities: [
    C('GINEBRA', 'day', 'costa', { sky: 'Día despejado junto al lago', ta: 0x5a8a3a, tb: 0x4a7a3a, sand: 0x7a9a5a, scrub: 0x5f8a4a, amp: 22,
      row: ['leafy', 6, 3.4, 0.7, 0.95], scatter: [['spine', 0.6, 8, 150, 2, 0.8, 1.4, 'l'], ['bush', 0.4, 6, 80, 1, 0.7, 1.5, 'l'], ['bush', 0.12, 5, 20, 1, 0.6, 1.1, 'r']],
      tints: [0xf0ece0, 0xe6dcc8, 0xd9d2c0], water: 0x2a6a9a, steel: 0xb0b6bc, mon: ['jet', 'stpierre'] }),
    C('BERNA', 'snow', 'alpes', { sky: 'Nevada ligera', snow: 0.45, grip: 0.87, snowRoad: 0.3, fogNear: 140, fogFar: 760, cloudiness: 0.75, sunI: 2.0, night: 0,
      amp: 24, ridge: 24, build: [[19, 26, 80, 11, 16, 7, 11, 1]], tints: [0xd9d2c0, 0xc9bca0, 0x9a6a48], tunnel: 1.5, bridge: 1.5, mon: ['zytglogge', 'munster'] }),
    C('ZÚRICH', 'snow', 'alpes', { sky: 'Nevada en los Alpes', mon: ['gross', 'frau'] }),
  ],
  alt: C('LUCERNA', 'sunset', 'alpes', { sky: 'Atardecer despejado en los Alpes', grip: 0.95, snowRoad: 0.12, wet: 0.15, mtnFar: 0xf2e2d6, mtnNear: 0x9a94a6, amp: 26, ridge: 26,
    build: [[17, 26, 80, 11, 16, 7, 12, 1]], tints: [0xf0e8d8, 0xd9c8a8, 0x9a6a48], tunnel: 2, bridge: 1.4, mon: ['kapell', 'hofkirche'] })  },
  { id: 'GB', lvl: 4, sign: ['#0b4aa0', '#ffffff'], country: 'REINO UNIDO', cities: [
    C('LIVERPOOL', 'overcast', 'costa', { sky: 'Cielo cubierto', amp: 6, ridge: 4, mtn: 0.2, city: 0.6, ta: 0x4f6a3e, tb: 0x3f5a36, sand: 0x6a6a62, scrub: 0x4f6044,
      row: ['leafy', 8, 3.4, 0.7, 0.95], lamps: true, scatter: [['bush', 0.3, 5, 40, 1, 0.6, 1.2, 'l']],
      build: [[7, 20, 34, 15, 22, 10, 20, 1], [13, 70, 160, 20, 30, 16, 40, 1]], tints: [0x8a5a44, 0x6e4a3a, 0xa8a49a], water: 0x4a5a5c, steel: 0x6f8fa8, mon: ['liver', 'radio'] }),
    C('EDIMBURGO', 'fog', 'campo', { sky: 'Niebla y llovizna', rain: 0.35, wet: 0.8, grip: 0.89, fogNear: 30, fogFar: 520, amp: 22, ridge: 18, ta: 0x4f7a3e, tb: 0x5a6a3a,
      row: null, scatter: [['bush', 0.6, 5, 90, 2, 0.6, 1.6, 'b'], ['rock', 0.1, 6, 90, 1, 0.6, 2.4, 'b'], ['leafy', 0.1, 10, 120, 1, 0.8, 1.3, 'b']],
      build: [[13, 22, 70, 12, 18, 10, 18, 1]], tints: [0x7a7468, 0x8a8478, 0x6a6258], tunnel: 1.4, mon: ['castillo', 'scott'] }),
    C('LONDRES', 'rain', 'gris', { sky: 'Lluvia', mon: ['bigben', 'ojo', 'shard'] }),
  ],
  alt: C('MÁNCHESTER', 'dusk', 'gris', { sky: 'Anochecer con el asfalto mojado', wet: 0.6, grip: 0.95, tints: [0x8a4a3a, 0x9a5a44, 0x7a7a7e, 0x6e4a3a],
    build: [[5, 20, 34, 15, 22, 12, 30, 1], [8, 70, 180, 22, 36, 30, 90, 2]], mon: ['townhall', 'beetham'] })  },
];
