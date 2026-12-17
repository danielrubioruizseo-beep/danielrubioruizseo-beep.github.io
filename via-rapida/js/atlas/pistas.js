// Especialidades: karting, óvalos de tierra, tramos de tierra y pistas de hielo y nieve. Son carreras contra rivales
// sobre trazados de autor, como los circuitos míticos (formato: ./miticos.js y ../layout.js), pero con firme propio:
//   race.surf: 'kart' | 'clay' | 'dirt' | 'ice' | 'snow' (ver SURF en ../config.js: textura de la pista, protecciones,
//   polvo o nieve que levantan las ruedas). El agarre lo da cada entorno (grip): 1 en asfalto, menos en tierra y hielo;
//   los vehículos de tracción total (awd) pierden menos.
// Son pistas inventadas (nombres y trazados): no reproducen ninguna real. Sin boxes ni estrategia de gasolina.
// Los circuitos cerrados salen de un polígono de puntos de control con las esquinas redondeadas, así que cierran
// sobre sí mismos. Una vuelta mide como poco 1,2 km: el motor dibuja ~900 m por delante y no puede verse a sí misma.
import { C } from './kit.js';

export const EN = {
  'ESPECIALIDADES': 'DISCIPLINES', 'KARTING': 'KARTING', 'ÓVALOS DE TIERRA': 'DIRT OVALS', 'TIERRA': 'DIRT', 'HIELO Y NIEVE': 'ICE AND SNOW', 'KARTING LA RIBERA': 'RIVERSIDE KARTING', 'KARTING DEL PUERTO': 'HARBOUR KARTING', 'ÓVALO DE ARCILLA': 'CLAY OVAL',
  'TRIÓVALO DEL CONDADO': 'COUNTY TRI-OVAL', 'GRAVA DEL PINAR': 'PINEWOOD GRAVEL', 'RAMBLA SECA': 'DRY WASH', 'LAGO HELADO': 'FROZEN LAKE', 'PUERTO NEVADO': 'SNOWY PASS',
  'Karting · 1,7 km': 'Karting · 1.7 km', 'Karting nocturno · 1,3 km': 'Night karting · 1.3 km', 'Óvalo de tierra · 1,4 km': 'Dirt oval · 1.4 km',
  'Trióvalo de tierra · 1,6 km': 'Dirt tri-oval · 1.6 km', 'Tierra · circuito de 3,2 km': 'Dirt · 3.2 km circuit', 'Tierra · tramo de 5,4 km': 'Dirt · 5.4 km stage',
  'Hielo · circuito de 2,3 km': 'Ice · 2.3 km circuit', 'Nieve · subida de 3,9 km': 'Snow · 3.9 km hill climb',
  'Mañana de sábado en el kartódromo': 'Saturday morning at the kart track', 'Noche de carreras en el puerto': 'Race night at the harbour',
  'Atardecer en el óvalo': 'Sunset at the oval', 'Tarde de feria en el condado': 'County fair afternoon', 'Mañana despejada en el pinar': 'Clear morning in the pinewood',
  'Sol de mediodía en la rambla': 'Midday sun in the dry wash', 'Mañana helada sobre el lago': 'Freezing morning on the lake', 'Nevada en la subida al puerto': 'Snowfall on the climb to the pass',
  'PADDOCK': 'PADDOCK', 'LA ESE': 'THE S-BEND', 'CURVA DEL FONDO': 'FAR CORNER', 'LA RÁPIDA': 'THE FAST ONE', 'CURVA DEL MUELLE': 'QUAY CORNER', 'EL MUELLE': 'THE QUAY',
  'CURVAS 1 Y 2': 'TURNS 1 AND 2', 'CURVAS 3 Y 4': 'TURNS 3 AND 4', 'CURVA DEL CORTAFUEGOS': 'FIREBREAK CORNER', 'LA VAGUADA': 'THE GULLY', 'LA LARGA': 'THE LONG ONE',
  'LAS ZETAS': 'THE ZIGZAGS', 'EL PINAR': 'THE PINEWOOD', 'EL CORTAFUEGOS': 'THE FIREBREAK', 'CURVA DE LA ISLA': 'ISLAND CORNER', 'LA BAHÍA': 'THE BAY', 'CURVA DEL EMBARCADERO': 'JETTY CORNER',
  'EL EMBARCADERO': 'THE JETTY', 'LA ISLA': 'THE ISLAND', 'LA RAMBLA': 'THE WASH', 'CURVA DEL CORTIJO': 'FARMHOUSE CORNER', 'EL BALCÓN': 'THE BALCONY', 'HORQUILLA DEL POZO': 'WELL HAIRPIN',
  'EL CORTIJO': 'THE FARMHOUSE', 'EL POZO': 'THE WELL', 'PRIMERA HORQUILLA': 'FIRST HAIRPIN', 'SEGUNDA HORQUILLA': 'SECOND HAIRPIN', 'LA PALA': 'THE SHOVEL', 'ÚLTIMA HORQUILLA': 'LAST HAIRPIN',
  'EL PUERTO': 'THE PASS', 'EL VALLE': 'THE VALLEY', 'EL BOSQUE': 'THE FOREST', 'RECTA DE ATRÁS': 'BACK STRAIGHT', 'LA TRIBUNA': 'THE GRANDSTAND', 'LA FERIA': 'THE FAIRGROUND',
};

const S = (L, deg = 0, o) => [L, deg, o];
const E = (name, sky, land, t, o = {}) => C(name, sky, land, { sky: t, row: null, tunnel: 0, bridge: 0, build: [], mon: [], ...o });
const GRASS = { ta: 0x5a8a3a, tb: 0x4f7a34 }, DRY = { ta: 0xa89a5a, tb: 0x8a8444, verge: 0x9a8660 };
const FLAT = { amp: 1.5, ridge: 0, mtn: 0.4, city: 0.15 };

export default [
  // ── Karting de día: recta de meta, una ese y dos horquillas enlazadas; todo en radio corto ──
  { id: 'kribera', lvl: 0, sign: ['#1c54aa', '#f4ce28'], country: 'KARTING LA RIBERA', place: 'Karting · 1,7 km',
    cities: [
      E('RECTA DE META', 'day', 'campo', 'Mañana de sábado en el kartódromo', { ...GRASS, ...FLAT, scatter: [['leafy', 0.2, 30, 160, 1, 0.8, 1.3, 'b'], ['bush', 0.2, 8, 30, 1, 0.6, 1.1, 'b']] }),
      E('LA ESE', 'day', 'campo', 'Mañana de sábado en el kartódromo', { ...GRASS, ...FLAT, scatter: [['bush', 0.3, 8, 30, 1, 0.6, 1.1, 'b']] }),
      E('CURVA DEL FONDO', 'day', 'campo', 'Mañana de sábado en el kartódromo', { ...GRASS, ...FLAT, scatter: [['leafy', 0.35, 20, 160, 1, 0.8, 1.4, 'b']] }),
    ],
    race: { laps: 4, len: 1666, surf: 'kart', layout: [
      S(110, 0, { z: 0, mon: 'mi_grada2', side: 1 }), S(63, 90, { name: 'CURVA 1' }), S(80), S(63, 90), S(20, 0, { mon: 'mi_marcador', side: 1 }),
      S(63, 90, { name: 'LA ESE', z: 1 }), S(63, -90), S(20), S(63, -90, { name: 'LA HORQUILLA' }), S(80), S(63, -90), S(120),
      S(63, 90, { z: 2 }), S(15), S(71, 90, { name: 'CURVA DEL FONDO' }), S(210), S(71, 90), S(255), S(63, 90), S(110, 0, { z: 0, mon: 'mi_torre', side: -1 }),
    ] } },

  // ── Karting de noche junto al puerto, con focos: una curva rápida, una ese y la vuelta por el muelle ──
  { id: 'kpuerto', lvl: 1, sign: ['#14141c', '#ff8a2a'], country: 'KARTING DEL PUERTO', place: 'Karting nocturno · 1,3 km',
    cities: [
      E('PADDOCK', 'night', 'ciudad', 'Noche de carreras en el puerto', { amp: 1.2, ridge: 0, mtn: 0.2, city: 0.85, lamps: true, scatter: [['palm', 0.12, 16, 70, 1, 0.8, 1.2, 'b']], build: [[9, 70, 180, 18, 30, 10, 28, 1]] }),
      E('LA ESE', 'night', 'ciudad', 'Noche de carreras en el puerto', { amp: 1.2, ridge: 0, mtn: 0.2, city: 0.85, lamps: true, scatter: [['palm', 0.12, 16, 70, 1, 0.8, 1.2, 'b']], build: [[9, 70, 180, 18, 30, 10, 28, 1]] }),
      E('EL MUELLE', 'night', 'ciudad', 'Noche de carreras en el puerto', { amp: 1.2, ridge: 0, mtn: 0.2, city: 0.85, lamps: true, scatter: [['palm', 0.2, 12, 70, 1, 0.8, 1.2, 'b']], build: [[11, 80, 180, 18, 30, 8, 18, 1]] }),
    ],
    race: { laps: 5, len: 1324, surf: 'kart', layout: [
      S(130, 0, { z: 0, mon: 'mi_grada2', side: 1 }), S(110, -90, { name: 'LA RÁPIDA' }), S(65), S(63, -90, { z: 1 }), S(45), S(63, 90, { name: 'LA ESE' }), S(95), S(63, -90),
      S(150, 0, { z: 2 }), S(94, -90, { name: 'CURVA DEL MUELLE' }), S(245, 0, { mon: 'mi_noria', side: 1 }), S(71, -90), S(130, 0, { z: 0 }),
    ] } },

  // ── Óvalo de arcilla: dos rectas de 320 m y dos curvas de 180° peraltadas; se corre de lado, a la izquierda ──
  { id: 'oarcilla', lvl: 2, sign: ['#8a3a1a', '#ffffff'], country: 'ÓVALO DE ARCILLA', place: 'Óvalo de tierra · 1,4 km',
    cities: [
      E('LA TRIBUNA', 'sunset', 'campo', 'Atardecer en el óvalo', { ...DRY, ...FLAT, lamps: true, grip: 0.8, scatter: [['leafy', 0.06, 60, 170, 1, 0.8, 1.3, 'b']] }),
      E('RECTA DE ATRÁS', 'sunset', 'campo', 'Atardecer en el óvalo', { ...DRY, ...FLAT, lamps: true, grip: 0.8, scatter: [['leafy', 0.1, 50, 170, 1, 0.8, 1.3, 'b']] }),
      E('CURVAS 3 Y 4', 'sunset', 'campo', 'Atardecer en el óvalo', { ...DRY, ...FLAT, lamps: true, grip: 0.8, scatter: [['leafy', 0.06, 60, 170, 1, 0.8, 1.3, 'b']] }),
    ],
    race: { laps: 6, len: 1400, surf: 'clay', layout: [
      S(160, 0, { z: 0, mon: 'mi_grada', side: 1 }), S(380, -180, { bank: 0.1, name: 'CURVAS 1 Y 2' }), S(160, 0, { z: 1 }), S(160, 0, { mon: 'mi_marcador', side: 1 }),
      S(380, -180, { bank: 0.1, name: 'CURVAS 3 Y 4', z: 2 }), S(160, 0, { z: 0, mon: 'mi_grada2', side: 1 }),
    ] } },

  // ── Trióvalo de tierra: tres rectas y tres curvas de 120°, más rápido que el óvalo ──
  { id: 'otriovalo', lvl: 2, sign: ['#a8641c', '#14141c'], country: 'TRIÓVALO DEL CONDADO', place: 'Trióvalo de tierra · 1,6 km',
    cities: [
      E('LA TRIBUNA', 'warm', 'campo', 'Tarde de feria en el condado', { ...DRY, ...FLAT, grip: 0.8, scatter: [['leafy', 0.08, 60, 170, 1, 0.8, 1.3, 'b']] }),
      E('RECTA DE ATRÁS', 'warm', 'campo', 'Tarde de feria en el condado', { ...DRY, ...FLAT, grip: 0.8, scatter: [['leafy', 0.14, 40, 170, 1, 0.8, 1.3, 'b']] }),
      E('LA FERIA', 'warm', 'campo', 'Tarde de feria en el condado', { ...DRY, ...FLAT, grip: 0.8, scatter: [['leafy', 0.08, 60, 170, 1, 0.8, 1.3, 'b']] }),
    ],
    race: { laps: 5, len: 1585, surf: 'clay', layout: [
      S(118, 0, { z: 0, mon: 'mi_grada', side: 1 }), S(293, -120, { bank: 0.08, name: 'CURVA 1' }), S(235, 0, { z: 1, mon: 'mi_marcador', side: 1 }), S(293, -120, { bank: 0.08, name: 'CURVA 2' }),
      S(235, 0, { mon: 'mi_noria', side: 1 }), S(293, -120, { bank: 0.08, name: 'CURVA 3', z: 2 }), S(118, 0, { z: 0, mon: 'mi_grada2', side: 1 }),
    ] } },

  // ── Circuito de grava en un pinar: enlazadas, cambios de rasante y un salto ──
  { id: 'tpinar', lvl: 3, sign: ['#2a5a2a', '#ffffff'], country: 'GRAVA DEL PINAR', place: 'Tierra · circuito de 3,2 km',
    cities: [
      E('EL PINAR', 'day', 'boreal', 'Mañana despejada en el pinar', { amp: 12, ridge: 8, grip: 0.78, verge: 0x8a7654 }),
      E('LA VAGUADA', 'day', 'boreal', 'Mañana despejada en el pinar', { amp: 14, ridge: 10, grip: 0.78, verge: 0x8a7654 }),
      E('EL CORTAFUEGOS', 'day', 'boreal', 'Mañana despejada en el pinar', { amp: 10, ridge: 6, grip: 0.78, verge: 0x8a7654, scatter: [['fir', 0.7, 10, 175, 2, 0.75, 1.5, 'b'], ['bush', 0.4, 5, 40, 1, 0.6, 1.2, 'b'], ['rock', 0.1, 5, 90, 1, 0.6, 2.2, 'b']] }),
    ],
    race: { laps: 2, len: 3186, surf: 'dirt', layout: [
      S(227, 0, { z: 0, mon: 'mi_grada2', side: 1 }), S(70, 57.5, { name: 'CURVA DEL CORTAFUEGOS' }), S(148, 0, { dy: 7 }), S(107, 102.5), S(113, 0, { dy: -5 }),
      S(74, -85.3, { name: 'LA VAGUADA' }), S(141, 0, { dy: 6, z: 1 }), S(74, 60.3), S(145), S(118, 75.3, { name: 'LA LARGA' }), S(162, 0, { dy: -8 }), S(79, -75.3), S(163, 0, { dy: 5 }),
      S(113, 92.5, { name: 'EL SALTO', z: 2 }), S(185, 0, { dy: -6 }), S(116, 74.1), S(169), S(102, -97.6, { name: 'LAS ZETAS' }), S(83, 0, { dy: 4 }), S(74, 84.5), S(137),
      S(116, 82.9), S(227, 0, { dy: -3 }), S(16, -11.3), S(227, 0, { z: 0 }),
    ] } },

  // ── Tramo de tierra de punta a punta por una rambla seca: rápido, con rasantes y dos horquillas ──
  { id: 'trambla', lvl: 4, sign: ['#b8862a', '#14141c'], country: 'RAMBLA SECA', place: 'Tierra · tramo de 5,4 km',
    cities: [
      E('LA RAMBLA', 'noon', 'desierto', 'Sol de mediodía en la rambla', { grip: 0.76 }),
      E('EL CORTIJO', 'noon', 'desierto', 'Sol de mediodía en la rambla', { grip: 0.76, amp: 12 }),
      E('EL POZO', 'noon', 'desierto', 'Sol de mediodía en la rambla', { grip: 0.76 }),
    ],
    race: { laps: 1, loop: false, len: 5450, surf: 'dirt', layout: [
      S(300, 0, { z: 0 }), S(120, 40), S(180), S(160, -70, { name: 'LA RAMBLA' }), S(220, 0, { dy: 6 }), S(90, 35), S(90, -35), S(260, 0, { dy: -5 }), S(200, 90, { name: 'CURVA DEL CORTIJO' }),
      S(300, 0, { z: 1 }), S(140, -60), S(110, 60), S(350, 0, { dy: 8 }), S(180, -100, { name: 'EL BALCÓN' }), S(240, 0, { dy: -10 }), S(120, 45), S(400),
      S(160, -80, { name: 'LAS ZETAS', z: 2 }), S(160, 80), S(300), S(140, -50), S(250, 0, { dy: 5 }), S(200, 110, { name: 'HORQUILLA DEL POZO' }), S(300, 0, { dy: -4 }), S(100, -30), S(380),
    ] } },

  // ── Circuito sobre un lago helado: llano, curvas largas y muy poco agarre ──
  { id: 'hlago', lvl: 5, sign: ['#2a6a9a', '#ffffff'], country: 'LAGO HELADO', place: 'Hielo · circuito de 2,3 km',
    cities: [
      E('EL EMBARCADERO', 'day', 'alpes', 'Mañana helada sobre el lago', { amp: 1, ridge: 0, mtn: 1, grip: 0.6, snowRoad: 0.04, scatter: [['spine', 0.25, 60, 175, 2, 0.75, 1.5, 'b']] }),
      E('LA ISLA', 'day', 'alpes', 'Mañana helada sobre el lago', { amp: 1, ridge: 0, mtn: 1, grip: 0.6, snowRoad: 0.04, scatter: [['spine', 0.5, 40, 175, 2, 0.75, 1.5, 'b'], ['rock', 0.05, 30, 90, 1, 0.6, 2, 'b']] }),
      E('LA BAHÍA', 'day', 'alpes', 'Mañana helada sobre el lago', { amp: 1, ridge: 0, mtn: 1, grip: 0.6, snowRoad: 0.04, scatter: [['spine', 0.25, 60, 175, 2, 0.75, 1.5, 'b']] }),
    ],
    race: { laps: 3, len: 2252, surf: 'ice', layout: [
      S(144, 0, { z: 0, mon: 'mi_grada2', side: -1 }), S(110, 57.4, { name: 'LA LARGA' }), S(185), S(94, 60), S(195, 0, { z: 1 }), S(99, 71, { name: 'CURVA DE LA ISLA' }), S(179), S(69, -56.2), S(146),
      S(163, 103.5, { name: 'LA BAHÍA', z: 2 }), S(135), S(98, 56), S(206), S(19, 9.2), S(173), S(93, 59, { name: 'CURVA DEL EMBARCADERO' }), S(144, 0, { z: 0 }),
    ] } },

  // ── Subida nevada a un puerto de montaña, de punta a punta: horquillas y 300 m de desnivel ──
  { id: 'hnevado', lvl: 6, sign: ['#3a4a6a', '#ffffff'], country: 'PUERTO NEVADO', place: 'Nieve · subida de 3,9 km',
    cities: [
      E('EL VALLE', 'snow', 'alpes', 'Nevada en la subida al puerto', { snow: 0.5, grip: 0.7, amp: 22 }),
      E('EL BOSQUE', 'snow', 'alpes', 'Nevada en la subida al puerto', { snow: 0.6, grip: 0.7 }),
      E('EL PUERTO', 'snow', 'alpes', 'Nevada en la subida al puerto', { snow: 0.75, grip: 0.68, scatter: [['spine', 0.3, 8, 175, 2, 0.7, 1.3, 'b'], ['rock', 0.2, 5, 80, 1, 0.6, 2.6, 'b']] }),
    ],
    race: { laps: 1, loop: false, len: 3930, climb: 300, surf: 'snow', layout: [
      S(260, 0, { z: 0 }), S(110, 50), S(140), S(130, -150, { name: 'PRIMERA HORQUILLA' }), S(220), S(130, 150, { name: 'SEGUNDA HORQUILLA' }), S(260, 0, { z: 1 }), S(100, -40), S(100, 40), S(240),
      S(140, -160, { name: 'LA PALA' }), S(200), S(140, 160), S(320, 0, { z: 2 }), S(120, -60), S(180), S(110, 70, { name: 'LÍMITE DEL BOSQUE' }), S(260), S(130, -150, { name: 'ÚLTIMA HORQUILLA' }), S(240),
      S(100, 40), S(300, 0, { name: 'EL PUERTO', mon: 'mi_cumbre' }),
    ] } },
];
