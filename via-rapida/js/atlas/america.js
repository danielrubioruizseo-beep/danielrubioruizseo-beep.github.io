// Países de América. Cada país es un circuito de tres ciudades (cities) y, si tiene bifurcación, una ciudad
// alternativa a la central (alt). Formato y entornos disponibles: ver kit.js.
//   id: código ISO de dos letras (identifica el país en la partida guardada: no cambiarlo)
//   lvl: dificultad de 0 a 7 (tiempo, tráfico y curvas; también ordena los países dentro del continente)
//   sign: color de los paneles de carretera [fondo, texto]
// EN: nombres en inglés de países y ciudades y textos del tiempo que hace (los que no estén ya en i18n.js).
import { C } from './kit.js';

export const EN = {};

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
];
