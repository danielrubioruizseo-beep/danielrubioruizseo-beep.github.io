// Países de África. Cada país es un circuito de tres ciudades (cities) y, si tiene bifurcación, una ciudad
// alternativa a la central (alt). Formato y entornos disponibles: ver kit.js.
//   id: código ISO de dos letras (identifica el país en la partida guardada: no cambiarlo)
//   lvl: dificultad de 0 a 7 (tiempo, tráfico y curvas; también ordena los países dentro del continente)
//   sign: color de los paneles de carretera [fondo, texto]
// EN: nombres en inglés de países y ciudades y textos del tiempo que hace (los que no estén ya en i18n.js).
import { C } from './kit.js';

export const EN = {};

export default [
  { id: 'EG', lvl: 5, sign: ['#0a6e3a', '#ffffff'], country: 'EGIPTO', cities: [
    C('ALEJANDRÍA', 'day', 'costa', { sky: 'Bruma marina', fog: 0xdfe2dc, fogNear: 90, horizon: 0xe6e6da, amp: 8, ridge: 6, mtn: 0.2, ta: 0xd9b47a, tb: 0xc79a5c, verge: 0xc2a678, sand: 0xe2cc9a, scrub: 0xc9aa72,
      row: ['palm', 5, 3.4, 0.85, 1.2], scatter: [['palm', 0.12, 8, 60, 1, 0.8, 1.2, 'l'], ['bush', 0.2, 5, 60, 1, 0.6, 1.2, 'l']],
      build: [[9, 22, 70, 12, 20, 8, 22, 1]], tints: [0xe6d9bc, 0xd9c8a4, 0xf0e6cc], water: 0x1f6a8a, mon: ['qaitbay', 'mezquita'] }),
    C('LUXOR', 'noon', 'desierto', { sky: 'Sol de mediodía', row: ['palm', 9, 3.6, 0.85, 1.2], mon: ['templo', 'colosos'] }),
    C('EL CAIRO', 'dust', 'desierto', { sky: 'Tormenta de arena', mon: ['piramides', 'esfinge', 'torrecairo'] }),
  ],
  alt: C('ASUÁN', 'sunset', 'desierto', { sky: 'Atardecer con calima junto al Nilo', dust: 0.3, grip: 0.96, fogNear: 110, fogFar: 760, amp: 14, ridge: 18, mtn: 0.9, ta: 0xd9a86a, tb: 0xc48a4e,
    row: ['palm', 6, 3.6, 0.85, 1.2], scatter: [['palm', 0.18, 6, 70, 1, 0.8, 1.2, 'b'], ['rock', 0.3, 5, 150, 1, 0.6, 3.6, 'b'], ['bush', 0.1, 5, 60, 1, 0.6, 1.2, 'b']],
    tints: [0xe6cfa0, 0xd9b888, 0xf0dcb4], bridge: 1.8, water: 0x2f6a6a, mon: ['filae', 'agakhan'] })  },
];
