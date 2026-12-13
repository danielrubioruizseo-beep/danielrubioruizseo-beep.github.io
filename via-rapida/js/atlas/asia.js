// Países de Asia. Cada país es un circuito de tres ciudades (cities) y, si tiene bifurcación, una ciudad
// alternativa a la central (alt). Formato y entornos disponibles: ver kit.js.
//   id: código ISO de dos letras (identifica el país en la partida guardada: no cambiarlo)
//   lvl: dificultad de 0 a 7 (tiempo, tráfico y curvas; también ordena los países dentro del continente)
//   sign: color de los paneles de carretera [fondo, texto]
// EN: nombres en inglés de países y ciudades y textos del tiempo que hace (los que no estén ya en i18n.js).
import { C } from './kit.js';

export const EN = {};

export default [
  { id: 'JP', lvl: 7, sign: ['#0a6e3a', '#ffffff'], country: 'JAPÓN', cities: [
    C('OSAKA', 'sunset', 'metro', { sky: 'Atardecer', row: ['cherry', 8, 3.3, 0.7, 0.95], night: 0.35, win: 0xffb060,
      build: [[5, 22, 46, 14, 22, 12, 46, 2], [8, 74, 188, 20, 34, 30, 100, 1]], tints: [0xc8c4bc, 0xa8a8b0, 0xd9c8b8, 0x9098a8], susp: false, bridge: 1.5, steel: 0xb0b6bc, water: 0x3a5a6a, mon: ['ocastle', 'tsutenkaku'] }),
    C('KIOTO', 'fog', 'campo', { sky: 'Niebla matinal', fogNear: 35, fogFar: 520, amp: 22, ridge: 20, ta: 0x4f7a3e, tb: 0x5f8a44,
      row: ['cherry', 5, 3.4, 0.7, 1.0], scatter: [['spine', 0.7, 8, 150, 2, 0.8, 1.4, 'b'], ['bush', 0.3, 5, 60, 1, 0.6, 1.3, 'b'], ['cherry', 0.1, 10, 90, 1, 0.8, 1.2, 'b']],
      build: [[17, 24, 70, 10, 16, 5, 8, 1]], tints: [0x5a4234, 0x6e5240, 0xd9d2c0], tunnel: 1.8, mon: ['pagoda', 'torii', 'kinkaku'] }),
    C('TOKIO', 'nightRain', 'metro', { sky: 'Lluvia nocturna', row: ['cherry', 6, 3.3, 0.7, 0.95], win: 0xff8fd0,
      build: [[4, 22, 46, 14, 22, 16, 70, 2], [6, 74, 188, 20, 34, 40, 150, 1]], tints: [0xb0b4c0, 0x8a8f9c, 0xc0a8b8, 0x9098b0],
      tunnel: 1.5, bridge: 1.5, steel: 0xe8e8ee, water: 0x100e1c, mon: ['torretokio', 'skytree'] }),
  ],
  alt: C('NAGOYA', 'day', 'metro', { sky: 'Día despejado', row: ['cherry', 7, 3.3, 0.7, 0.95], ta: 0x4f6a3e, tb: 0x40583a,
    build: [[5, 22, 46, 14, 22, 12, 40, 2], [8, 74, 188, 20, 34, 30, 90, 1]], tints: [0xc8c4bc, 0xb0b4bc, 0xd9d0c0, 0x98a0ac],
    susp: false, bridge: 1.2, tunnel: 1.2, steel: 0xb0b6bc, water: 0x3a6a8a, mon: ['ncastle', 'spiral'] })  },
];
