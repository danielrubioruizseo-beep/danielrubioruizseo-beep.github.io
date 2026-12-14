// Circuitos y carreras míticas. Cada uno es una carrera contra rivales sobre un trazado de autor (race), sin
// tráfico: circuito cerrado de `laps` vueltas o carrera de punta a punta (loop: false). Formato del trazado
// (layout): ver ../layout.js. Los trazados son aproximaciones hechas a mano: orden, sentido y carácter de las curvas,
// longitudes y desniveles orientativos. Las tres fichas (cities) son los entornos del recorrido: cada sección del
// trazado dice con `z` desde cuál se ve; en un circuito conviene que las tres compartan cielo.
//   id: identifica el circuito en la partida guardada (no cambiarlo) · lvl: dificultad de 0 a 7 (ordena y da premios)
//   country: nombre del circuito · place: dónde está · race.len: longitud real de la vuelta en metros
import { C } from './kit.js';

export const EN = {
  'MÍTICOS': 'ICONIC', 'MÓNACO': 'MONACO', 'INDIANÁPOLIS': 'INDIANAPOLIS',
  'Montecarlo · Mónaco': 'Monte Carlo · Monaco', 'Indiana · Estados Unidos': 'Indiana · United States',
  'Tarde de primavera en el puerto': 'Spring afternoon at the harbour', 'Mediodía de mayo en el óvalo': 'May midday at the oval',
};

const S = (L, deg = 0, o) => [L, deg, o];

export default [
  { id: 'indianapolis', lvl: 0, sign: ['#1a2a4a', '#ffffff'], country: 'INDIANÁPOLIS', place: 'Indiana · Estados Unidos',
    cities: [
      C('RECTA DE META', 'day', 'campo', { sky: 'Mediodía de mayo en el óvalo', amp: 1.5, ridge: 0, mtn: 0, city: 0.2, ta: 0x5a8a3a, tb: 0x4f7a34, row: null, scatter: [['leafy', 0.05, 60, 170, 1, 0.8, 1.3, 'b']], build: [], tunnel: 0, bridge: 0 }),
      C('CONTRARRECTA', 'day', 'campo', { sky: 'Mediodía de mayo en el óvalo', amp: 1.5, ridge: 0, mtn: 0, city: 0.2, ta: 0x5a8a3a, tb: 0x4f7a34, row: null, scatter: [['leafy', 0.12, 40, 170, 1, 0.8, 1.3, 'b']], build: [], tunnel: 0, bridge: 0 }),
      C('CURVA 4', 'day', 'campo', { sky: 'Mediodía de mayo en el óvalo', amp: 1.5, ridge: 0, mtn: 0, city: 0.2, ta: 0x5a8a3a, tb: 0x4f7a34, row: null, scatter: [['leafy', 0.05, 60, 170, 1, 0.8, 1.3, 'b']], build: [], tunnel: 0, bridge: 0 }),
    ],
    race: { laps: 4, len: 4023, layout: [
      S(120, 0, { z: 0, mon: 'mi_pagoda', side: -1 }), S(140, 0, { mon: 'mi_grada2', side: 1 }), S(240, 0, { mon: 'mi_grada', side: -1 }), S(402, -90, { bank: 0.16, name: 'CURVA 1' }), S(201), S(402, -90, { bank: 0.16, name: 'CURVA 2' }),
      S(1006, 0, { z: 1 }), S(402, -90, { bank: 0.16, name: 'CURVA 3', z: 2 }), S(201), S(402, -90, { bank: 0.16, name: 'CURVA 4' }), S(506, 0, { z: 0 }),
    ] } },
  { id: 'monaco', lvl: 3, sign: ['#a01820', '#ffffff'], country: 'MÓNACO', place: 'Montecarlo · Mónaco',
    cities: [
      C('EL PUERTO', 'warm', 'costa', { sky: 'Tarde de primavera en el puerto', city: 0.9, mtn: 0.6, amp: 10, ridge: 8, row: null, lamps: true, scatter: [['palm', 0.08, 9, 30, 1, 0.8, 1.1, 'l']],
        build: [[5, 16, 26, 16, 24, 18, 40, 1], [9, 60, 150, 22, 34, 30, 70, 1]], tints: [0xf0dcc0, 0xe8c8a8, 0xf4e8d4, 0xd9b890], tunnel: 0, bridge: 0, water: 0x1c5a7a }),
      C('MONTECARLO', 'warm', 'ciudad', { sky: 'Tarde de primavera en el puerto', city: 1, mtn: 0.6, amp: 4, row: null, lamps: true, scatter: [['palm', 0.1, 9, 24, 1, 0.8, 1.1, 'b']],
        build: [[4, 14, 22, 16, 24, 20, 44, 1], [9, 60, 150, 22, 34, 30, 80, 1]], tints: [0xf0dcc0, 0xe8c8a8, 0xf4e8d4, 0xd9b890], tunnel: 0, bridge: 0 }),
      C('EL TÚNEL', 'warm', 'costa', { sky: 'Tarde de primavera en el puerto', city: 0.9, mtn: 0.6, amp: 12, ridge: 10, row: null, lamps: true, scatter: [],
        build: [[6, 18, 30, 16, 24, 18, 50, 1]], tints: [0xf0dcc0, 0xe8c8a8, 0xf4e8d4, 0xd9b890], tunnel: 0, bridge: 0, water: 0x1c5a7a }),
    ],
    race: { laps: 3, len: 3337, layout: [
      S(250, 10, { z: 0 }), S(40, 90, { name: 'SAINTE-DÉVOTE', z: 1 }), S(250, -10, { dy: 15 }), S(250, 10, { dy: 15 }),
      S(130, -100, { name: 'MASSENET', dy: 5 }), S(50, 80, { name: 'CASINO' }), S(200, 5, { dy: -8 }),
      S(50, 100, { name: 'MIRABEAU', dy: -4 }), S(90, 0, { dy: -6 }), S(70, -180, { name: 'LA HORQUILLA', dy: -4 }), S(60, 0, { dy: -4 }),
      S(40, 90, { name: 'MIRABEAU BAJO', dy: -3 }), S(80), S(45, 90, { name: 'PORTIER', dy: -2, z: 2 }),
      S(100, 8), S(400, 30, { ft: 1, dy: -2, name: 'EL TÚNEL' }), S(100, 2), S(250, 0, { dy: -4, z: 0 }),
      S(25, -50, { name: 'CHICANE' }), S(25, 50), S(220), S(55, -80, { name: 'TABAC' }), S(120),
      S(30, -40, { name: 'PISCINA' }), S(30, 40), S(70), S(25, 50), S(25, -50), S(130),
      S(60, 140, { name: 'LA RASCASSE' }), S(50), S(35, 75, { name: 'ANTHONY NOGHÈS', dy: 2 }), S(120),
    ] } },
];
