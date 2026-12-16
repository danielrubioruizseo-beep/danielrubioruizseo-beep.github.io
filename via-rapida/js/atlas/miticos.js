// Circuitos y carreras míticas. Cada uno es una carrera contra rivales sobre un trazado de autor (race), sin
// tráfico: circuito cerrado de `laps` vueltas o carrera de punta a punta (loop: false). Formato del trazado
// (layout): ver ../layout.js. Los trazados son aproximaciones hechas a mano: orden, sentido y carácter de las curvas,
// longitudes y desniveles orientativos. Las tres fichas (cities) son los entornos del recorrido: cada sección del
// trazado dice con `z` desde cuál se ve; en un circuito conviene que las tres compartan cielo.
//   id: identifica el circuito en la partida guardada (no cambiarlo) · lvl: dificultad de 0 a 7 (ordena y da premios)
//   country: nombre del circuito · place: dónde está · race.len: longitud real de la vuelta en metros
//   race.turn: giro total de la vuelta en grados si no es una vuelta completa (0 en un trazado en ocho)
//   race.climb: desnivel total que se reparte por todo el recorrido (subidas de montaña) · race.road: carretera
//   abierta, con líneas de carril en vez de pianos
// Monumentos y piezas de borde de pista (gradas, boxes…): atlas/mon-miticos.js.
import { C } from './kit.js';

export const EN = {
  'MÍTICOS': 'ICONIC', 'MÓNACO': 'MONACO', 'INDIANÁPOLIS': 'INDIANAPOLIS', 'INFIERNO VERDE': 'GREEN HELL',
  'Indiana · Estados Unidos': 'Indiana · United States', 'Lombardía · Italia': 'Lombardy · Italy', 'Northamptonshire · Inglaterra': 'Northamptonshire · England',
  'São Paulo · Brasil': 'São Paulo · Brazil', 'California · Estados Unidos': 'California · United States', 'Mie · Japón': 'Mie · Japan',
  'Ardenas · Bélgica': 'Ardennes · Belgium', 'Montecarlo · Mónaco': 'Monte Carlo · Monaco', 'Nueva Gales del Sur · Australia': 'New South Wales · Australia',
  'Le Mans · Francia': 'Le Mans · France', 'Colorado · Estados Unidos': 'Colorado · United States', 'Montes Eifel · Alemania': 'Eifel mountains · Germany',
  'Mediodía de mayo en el óvalo': 'May midday at the oval', 'Tarde de septiembre en el parque': 'September afternoon in the park', 'Cielo cubierto sobre el aeródromo': 'Overcast over the airfield',
  'Nubes de tormenta sobre la ciudad': 'Storm clouds over the city', 'Sol y colinas doradas': 'Sun and golden hills', 'Día despejado junto a la bahía': 'Clear day by the bay',
  'Claros y chubascos en el bosque': 'Sunny spells and showers in the forest', 'Tarde de primavera en el puerto': 'Spring afternoon at the harbour', 'Mañana de octubre en el monte': 'October morning on the mountain',
  'Cae la tarde sobre el circuito': 'Evening falls over the circuit', 'Noche cerrada en la recta': 'Dead of night on the straight', 'Amanece tras la noche de carrera': 'Dawn after the night of racing',
  'Amanecer entre los pinos': 'Sunrise among the pines', 'Mañana fría sobre el límite del bosque': 'Cold morning above the tree line', 'Nieve y viento en la cumbre': 'Snow and wind at the summit',
  'Bruma en el bosque': 'Mist in the forest', 'Niebla en el valle': 'Fog in the valley', 'Claros sobre la meseta': 'Sunny spells over the plateau',
  'CURVA 1': 'TURN 1', 'CURVA 2': 'TURN 2', 'CURVA 3': 'TURN 3', 'CURVA 4': 'TURN 4', 'LA HORQUILLA': 'THE HAIRPIN', 'EL TÚNEL': 'THE TUNNEL', 'PISCINA': 'SWIMMING POOL',
  'EL SACACORCHOS': 'THE CORKSCREW', 'EL CARRUSEL': 'THE CAROUSEL', 'PEQUEÑO CARRUSEL': 'LITTLE CAROUSEL', 'LAS ESES': 'THE ESSES', 'LA CUCHARA': 'SPOON', 'CURVAS RÁPIDAS': 'FAST CURVES',
  'LAS W': "THE W'S", 'LÍMITE DEL BOSQUE': 'TREE LINE', 'LA CUMBRE': 'THE SUMMIT', 'EL SALTO': 'THE JUMP', 'RECTA LARGA': 'LONG STRAIGHT', 'LA BAJADA': 'THE DESCENT', 'LA SUBIDA': 'THE CLIMB',
};

// Sección del trazado: longitud (m), giro (grados: + derecha, − izquierda) y opciones
const S = (L, deg = 0, o) => [L, deg, o];
// Entorno de circuito: sin arbolado en fila; t = texto del tiempo que hace
const E = (name, sky, land, t, o = {}) => C(name, sky, land, { sky: t, row: null, tunnel: 0, bridge: 0, ...o });
const GRASS = { ta: 0x5a8a3a, tb: 0x4f7a34 };

export default [
  // ── Óvalo de 2,5 millas: cuatro curvas iguales de 90° peraltadas 9°, dos rectas largas y dos cortas ──
  { id: 'indianapolis', lvl: 0, sign: ['#1a2a4a', '#ffffff'], country: 'INDIANÁPOLIS', place: 'Indiana · Estados Unidos',
    cities: [
      E('RECTA DE META', 'day', 'campo', 'Mediodía de mayo en el óvalo', { ...GRASS, amp: 1.5, ridge: 0, mtn: 0, city: 0.25, scatter: [['leafy', 0.05, 70, 170, 1, 0.8, 1.3, 'b']], build: [], mon: ['mi_pagoda'] }),
      E('CONTRARRECTA', 'day', 'campo', 'Mediodía de mayo en el óvalo', { ...GRASS, amp: 1.5, ridge: 0, mtn: 0, city: 0.25, scatter: [['leafy', 0.14, 40, 170, 1, 0.8, 1.3, 'b']], build: [], mon: ['mi_pagoda'] }),
      E('CURVA 4', 'day', 'campo', 'Mediodía de mayo en el óvalo', { ...GRASS, amp: 1.5, ridge: 0, mtn: 0, city: 0.25, scatter: [['leafy', 0.05, 70, 170, 1, 0.8, 1.3, 'b']], build: [], mon: ['mi_pagoda'] }),
    ],
    race: { laps: 4, len: 4023, layout: [
      S(110, 0, { z: 0, mon: 'mi_boxes', side: -1 }), S(20, 0, { mon: 'mi_grada2', side: 1 }), S(110, 0, { mon: 'mi_marcador', side: -1 }), S(260, 0, { mon: 'mi_grada', side: 1 }),
      S(402, -90, { bank: 0.16, name: 'CURVA 1', mon: 'mi_grada', side: 1 }), S(201), S(402, -90, { bank: 0.16, name: 'CURVA 2' }),
      S(500, 0, { z: 1 }), S(506, 0, { mon: 'mi_grada', side: 1 }), S(402, -90, { bank: 0.16, name: 'CURVA 3', z: 2 }), S(201), S(402, -90, { bank: 0.16, name: 'CURVA 4', mon: 'mi_grada', side: 1 }),
      S(200, 0, { z: 0, mon: 'mi_grada2', side: 1 }), S(180, 0, { mon: 'mi_pagoda', side: -1 }), S(126, 0, { mon: 'mi_grada2', side: 1 }),
    ] } },

  // ── El templo de la velocidad: rectas larguísimas en un parque, tres chicanes y la parabólica final ──
  { id: 'monza', lvl: 1, sign: ['#0a6a3a', '#ffffff'], country: 'MONZA', place: 'Lombardía · Italia',
    cities: [
      E('RECTA DE META', 'warm', 'campo', 'Tarde de septiembre en el parque', { ...GRASS, amp: 2, ridge: 0, mtn: 0.5, city: 0.2, scatter: [['leafy', 0.5, 30, 170, 1, 0.9, 1.5, 'b']], build: [], mon: ['mi_peralte'] }),
      E('EL PARQUE', 'warm', 'campo', 'Tarde de septiembre en el parque', { ...GRASS, amp: 3, ridge: 0, mtn: 0.5, city: 0, scatter: [['leafy', 1.6, 9, 170, 2, 0.9, 1.6, 'b'], ['bush', 0.3, 5, 40, 1, 0.6, 1.2, 'b']], build: [], mon: ['mi_peralte'] }),
      E('PARABÓLICA', 'warm', 'campo', 'Tarde de septiembre en el parque', { ...GRASS, amp: 2, ridge: 0, mtn: 0.5, city: 0.2, scatter: [['leafy', 0.8, 16, 170, 2, 0.9, 1.5, 'b']], build: [], mon: ['mi_peralte'] }),
    ],
    race: { laps: 2, len: 5793, layout: [
      S(200, 0, { z: 0, mon: 'mi_boxes', side: 1 }), S(250, 0, { mon: 'mi_grada2', side: -1 }), S(250, 0, { z: 1 }),
      S(25, 85, { name: 'PRIMA VARIANTE' }), S(30, -85), S(150),
      S(470, 80, { name: 'CURVA GRANDE', dy: 3 }), S(380, 0, { dy: 3 }),
      S(30, -60, { name: 'VARIANTE DELLA ROGGIA' }), S(30, 60), S(200, 0, { dy: 2 }),
      S(110, 85, { name: 'LESMO 1' }), S(180), S(70, 60, { name: 'LESMO 2' }),
      S(350, 0, { dy: -3 }), S(100, -15, { name: 'SERRAGLIO', mon: 'mi_peralte' }), S(700, 0, { dy: -6 }),
      S(60, -60, { name: 'VARIANTE ASCARI', z: 2 }), S(80, 75), S(70, -45),
      S(1000, 0, { dy: 1 }), S(120, 70, { name: 'PARABÓLICA', mon: 'mi_grada', side: -1 }), S(350, 110),
      S(300, 0, { z: 0, mon: 'mi_grada', side: -1 }), S(200, 0, { mon: 'mi_torre', side: 1 }),
    ] } },

  // ── Antiguo aeródromo: llano, ancho y rapidísimo, con el enlace Maggotts-Becketts ──
  { id: 'silverstone', lvl: 2, sign: ['#0a3a7a', '#ffffff'], country: 'SILVERSTONE', place: 'Northamptonshire · Inglaterra',
    cities: [
      E('RECTA DE META', 'overcast', 'campo', 'Cielo cubierto sobre el aeródromo', { ...GRASS, amp: 1.5, ridge: 0, mtn: 0, city: 0.1, scatter: [['leafy', 0.08, 60, 170, 1, 0.8, 1.3, 'b']], build: [], mon: ['mi_hangar'] }),
      E('EL AERÓDROMO', 'overcast', 'campo', 'Cielo cubierto sobre el aeródromo', { ...GRASS, amp: 1.5, ridge: 0, mtn: 0, city: 0.1, scatter: [['leafy', 0.1, 50, 170, 1, 0.8, 1.3, 'b'], ['bush', 0.2, 20, 90, 1, 0.6, 1.2, 'b']], build: [], mon: ['mi_hangar'] }),
      E('RECTA DEL HANGAR', 'overcast', 'campo', 'Cielo cubierto sobre el aeródromo', { ...GRASS, amp: 1.5, ridge: 0, mtn: 0, city: 0.1, scatter: [['leafy', 0.08, 60, 170, 1, 0.8, 1.3, 'b']], build: [], mon: ['mi_hangar'] }),
    ],
    race: { laps: 2, len: 5891, layout: [
      S(150, 0, { z: 0, mon: 'mi_boxes2', side: 1 }), S(200, 0, { mon: 'mi_grada2', side: -1 }),
      S(120, 60, { name: 'ABBEY', z: 1 }), S(120, -40, { name: 'FARM' }), S(150),
      S(60, 100, { name: 'VILLAGE' }), S(75, -190, { name: 'THE LOOP' }), S(80, -30, { name: 'AINTREE' }), S(720),
      S(110, -100, { name: 'BROOKLANDS', mon: 'mi_grada', side: 1 }), S(220, 190, { name: 'LUFFIELD' }), S(150, 40, { name: 'WOODCOTE' }), S(600, 0, { mon: 'mi_grada', side: -1 }),
      S(140, 80, { name: 'COPSE' }), S(450),
      S(70, -20, { name: 'MAGGOTTS' }), S(70, 40), S(80, -50, { name: 'BECKETTS', mon: 'mi_grada', side: 1 }), S(90, 110), S(80, -20, { name: 'CHAPEL' }),
      S(450, 0, { z: 2, mon: 'mi_hangar' }), S(450), S(200, 110, { name: 'STOWE', mon: 'mi_grada', side: -1 }), S(280),
      S(40, -80, { name: 'VALE' }), S(230, 160, { name: 'CLUB', mon: 'mi_grada', side: -1 }), S(200, 0, { z: 0 }),
    ] } },

  // ── Corto, en sentido antihorario y en cuesta: la S del principio, el lago y la larga subida a meta ──
  { id: 'interlagos', lvl: 2, sign: ['#0a7a3a', '#ffe000'], country: 'INTERLAGOS', place: 'São Paulo · Brasil',
    cities: [
      E('RECTA DE META', 'overcast', 'ciudad', 'Nubes de tormenta sobre la ciudad', { ...GRASS, amp: 5, ridge: 4, mtn: 0.2, city: 1, rain: 0.25, wet: 0.45, grip: 0.96, lamps: false, scatter: [['leafy', 0.1, 40, 170, 1, 0.8, 1.3, 'b']], build: [[13, 90, 190, 20, 32, 20, 60, 2]], mon: [] }),
      E('EL LAGO', 'overcast', 'campo', 'Nubes de tormenta sobre la ciudad', { ...GRASS, amp: 6, ridge: 4, mtn: 0.2, city: 1, rain: 0.25, wet: 0.45, grip: 0.96, scatter: [['leafy', 0.3, 20, 170, 1, 0.8, 1.4, 'b'], ['palm', 0.08, 12, 60, 1, 0.8, 1.2, 'b']], build: [], mon: [] }),
      E('LA SUBIDA', 'overcast', 'ciudad', 'Nubes de tormenta sobre la ciudad', { ...GRASS, amp: 5, ridge: 4, mtn: 0.2, city: 1, rain: 0.25, wet: 0.45, grip: 0.96, lamps: false, scatter: [['leafy', 0.15, 30, 170, 1, 0.8, 1.3, 'b']], build: [[13, 90, 190, 20, 32, 20, 60, 2]], mon: [] }),
    ],
    race: { laps: 3, len: 4309, layout: [
      S(150, 0, { z: 0, dy: -2, mon: 'mi_boxes', side: -1 }), S(200, 0, { dy: -4, mon: 'mi_grada2', side: 1 }),
      S(60, -110, { name: 'S DO SENNA', dy: -6, mon: 'mi_grada', side: 1 }), S(60, 70, { dy: -4 }), S(200, -90, { name: 'CURVA DO SOL', z: 1 }), S(650, 0, { dy: -10 }),
      S(70, -95, { name: 'DESCIDA DO LAGO', dy: -2 }), S(80), S(70, -70, { dy: -2 }), S(300, 0, { dy: 12 }),
      S(180, 160, { name: 'FERRADURA', dy: 6 }), S(100), S(100, 50, { name: 'LARANJINHA' }), S(60),
      S(70, -150, { name: 'PINHEIRINHO', dy: -8 }), S(150), S(55, 160, { name: 'BICO DE PATO' }), S(100),
      S(110, -90, { name: 'MERGULHO', dy: -10 }), S(200), S(70, -110, { name: 'JUNÇÃO', z: 2 }),
      S(700, -60, { name: 'SUBIDA DOS BOXES', dy: 26 }), S(350, -25, { dy: 4, z: 0, mon: 'mi_grada2', side: 1 }),
    ] } },

  // ── Colinas secas de California: subida continua hasta el Sacacorchos, que cae seis pisos en dos curvas ──
  { id: 'lagunaseca', lvl: 3, sign: ['#8a5a1a', '#ffffff'], country: 'LAGUNA SECA', place: 'California · Estados Unidos',
    cities: [
      E('RECTA DE META', 'noon', 'sabana', 'Sol y colinas doradas', { ta: 0xc8b070, tb: 0xb89a58, amp: 12, ridge: 12, mtn: 0.6, scatter: [['leafy', 0.1, 30, 170, 1, 0.8, 1.3, 'b'], ['bush', 0.3, 8, 100, 1, 0.6, 1.3, 'b']], build: [], mon: [] }),
      E('LA SUBIDA', 'noon', 'sabana', 'Sol y colinas doradas', { ta: 0xc8b070, tb: 0xb89a58, amp: 16, ridge: 14, mtn: 0.6, scatter: [['leafy', 0.14, 20, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.3, 8, 100, 1, 0.6, 1.3, 'b'], ['rock', 0.05, 8, 90, 1, 0.5, 1.8, 'b']], build: [], mon: [] }),
      E('EL SACACORCHOS', 'noon', 'sabana', 'Sol y colinas doradas', { ta: 0xc8b070, tb: 0xb89a58, amp: 18, ridge: 16, mtn: 0.6, scatter: [['leafy', 0.2, 16, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.3, 8, 100, 1, 0.6, 1.3, 'b']], build: [], mon: [] }),
    ],
    race: { laps: 3, len: 3602, layout: [
      S(110, 0, { z: 0, mon: 'mi_boxes', side: 1 }), S(140, -25, { dy: 4 }),
      S(130, -190, { name: 'LA HORQUILLA', dy: -4, mon: 'mi_grada', side: 1 }), S(120), S(70, 85, { name: 'CURVA 3' }), S(200), S(90, 80, { name: 'CURVA 4' }),
      S(420, 0, { dy: 6, z: 1 }), S(100, -100, { name: 'CURVA 5', dy: 8, bank: 0.07 }), S(300, 0, { dy: 14 }), S(80, -90, { name: 'CURVA 6', dy: 4 }),
      S(380, 10, { dy: 22, z: 2 }), S(60, 20, { dy: 2 }),
      S(35, -85, { name: 'EL SACACORCHOS', dy: -5 }), S(40, 85, { dy: -6 }), S(120, 0, { dy: -8 }),
      S(160, -120, { name: 'CURVA 9', dy: -14 }), S(180, 0, { dy: -8 }), S(80, 80, { name: 'CURVA 10', dy: -4 }), S(250, 0, { dy: -3, z: 0 }),
      S(50, -110, { name: 'CURVA 11' }), S(300, 0, { mon: 'mi_grada', side: 1 }),
    ] } },

  // ── El único gran circuito en ocho: eses encadenadas, la horquilla, la Cuchara y la curva rápida del final ──
  { id: 'suzuka', lvl: 3, sign: ['#b01828', '#ffffff'], country: 'SUZUKA', place: 'Mie · Japón',
    cities: [
      E('RECTA DE META', 'day', 'campo', 'Día despejado junto a la bahía', { ...GRASS, amp: 6, ridge: 6, mtn: 0.7, city: 0.3, scatter: [['leafy', 0.2, 30, 170, 1, 0.8, 1.3, 'b'], ['cherry', 0.1, 14, 80, 1, 0.8, 1.2, 'b']], build: [], mon: ['mi_noria'] }),
      E('LAS ESES', 'day', 'campo', 'Día despejado junto a la bahía', { ...GRASS, amp: 9, ridge: 8, mtn: 0.7, city: 0.2, scatter: [['leafy', 0.5, 20, 170, 2, 0.8, 1.4, 'b'], ['cherry', 0.1, 14, 80, 1, 0.8, 1.2, 'b']], build: [], mon: ['mi_noria'] }),
      E('LA CUCHARA', 'day', 'campo', 'Día despejado junto a la bahía', { ...GRASS, amp: 9, ridge: 8, mtn: 0.7, city: 0.2, scatter: [['leafy', 0.7, 16, 170, 2, 0.8, 1.4, 'b'], ['bush', 0.3, 8, 60, 1, 0.6, 1.2, 'b']], build: [], mon: ['mi_noria'] }),
    ],
    race: { laps: 2, len: 5807, turn: 0, layout: [
      S(150, 0, { z: 0, dy: -2, mon: 'mi_boxes', side: 1 }), S(250, 0, { dy: -3, mon: 'mi_grada2', side: -1 }), S(300, 0, { dy: -3 }),
      S(120, 60, { name: 'CURVA 1', mon: 'mi_grada', side: -1 }), S(90, 120, { name: 'CURVA 2' }), S(120, 0, { z: 1 }),
      S(100, -60, { name: 'LAS ESES', dy: 4 }), S(100, 70, { dy: 5 }), S(100, -70, { dy: 5 }), S(100, 50, { dy: 5 }),
      S(300, -90, { name: 'DUNLOP', dy: 10 }), S(150),
      S(50, 70, { name: 'DEGNER 1' }), S(80), S(40, 90, { name: 'DEGNER 2' }), S(200), S(150, 20),
      S(70, -170, { name: 'LA HORQUILLA', mon: 'mi_grada', side: 1 }), S(150), S(500, 90, { name: 'CURVA 200R', dy: 6, z: 2 }),
      S(150, -100, { name: 'LA CUCHARA', dy: -4 }), S(110, -90, { dy: -4 }),
      S(500, 0, { dy: 4 }), S(90, 0, { ft: 2 }), S(400, 0, { dy: 2 }), S(200, -70, { name: 'CURVA 130R' }), S(200, 0, { z: 0 }),
      S(25, 80, { name: 'LA CHICANE', mon: 'mi_grada', side: -1 }), S(25, -80), S(180, 80, { dy: -6, mon: 'mi_noria', side: -1 }), S(300, 0, { dy: -3 }),
    ] } },

  // ── Las Ardenas: bajada a fondo, el muro de Eau Rouge, bosque, lluvia a ratos y la vuelta más larga del mundial ──
  { id: 'spa', lvl: 4, sign: ['#7a1a1a', '#ffe000'], country: 'SPA', place: 'Ardenas · Bélgica',
    cities: [
      E('LA SOURCE', 'overcast', 'boreal', 'Claros y chubascos en el bosque', { amp: 14, ridge: 12, mtn: 0.8, wet: 0.3, grip: 0.97, scatter: [['fir', 0.5, 24, 175, 2, 0.8, 1.5, 'b'], ['leafy', 0.2, 20, 120, 1, 0.8, 1.3, 'b']], build: [], mon: [] }),
      E('EL BOSQUE', 'overcast', 'boreal', 'Claros y chubascos en el bosque', { amp: 22, ridge: 18, mtn: 0.8, wet: 0.3, grip: 0.97, scatter: [['fir', 1.6, 9, 175, 2, 0.8, 1.5, 'b'], ['bush', 0.2, 5, 40, 1, 0.6, 1.2, 'b']], build: [], mon: [] }),
      E('BLANCHIMONT', 'overcast', 'boreal', 'Claros y chubascos en el bosque', { amp: 18, ridge: 16, mtn: 0.8, wet: 0.3, grip: 0.97, scatter: [['fir', 1.2, 12, 175, 2, 0.8, 1.5, 'b'], ['leafy', 0.2, 20, 120, 1, 0.8, 1.3, 'b']], build: [], mon: [] }),
    ],
    race: { laps: 2, len: 7004, layout: [
      S(150, 0, { z: 0, dy: 1, mon: 'mi_boxes', side: 1 }), S(200, 0, { dy: 1, mon: 'mi_grada2', side: -1 }),
      S(60, 160, { name: 'LA SOURCE', mon: 'mi_grada', side: -1 }), S(600, -10, { dy: -30 }),
      S(60, -35, { name: 'EAU ROUGE', dy: 4, mon: 'mi_grada', side: -1 }), S(80, 50, { name: 'RAIDILLON', dy: 12 }), S(80, -30, { dy: 10, z: 1 }),
      S(1100, 5, { dy: 26, name: 'RECTA LARGA' }),
      S(50, 80, { name: 'LES COMBES' }), S(50, -70), S(70, 70), S(250, 0, { dy: -12 }),
      S(170, 190, { name: 'BRUXELLES', dy: -14 }), S(150, 0, { dy: -8 }), S(60, -80, { dy: -4 }), S(350, 0, { dy: -18 }),
      S(380, -140, { name: 'POUHON', dy: -12 }), S(450, 0, { dy: -2 }),
      S(80, 70, { name: 'FAGNES' }), S(80, -70), S(180),
      S(110, 100, { name: 'STAVELOT' }), S(100), S(140, 90, { dy: 2, z: 2 }),
      S(800, 0, { dy: 16 }), S(300, -50, { name: 'BLANCHIMONT', dy: 8 }), S(250, 0, { dy: 5 }),
      S(25, 100, { name: 'LA CHICANE', mon: 'mi_grada', side: -1 }), S(30, -70), S(250, 0, { dy: 2, z: 0, mon: 'mi_torre', side: 1 }),
    ] } },

  // ── Las calles del principado: sin escapatorias, la horquilla más lenta, el túnel y el puerto ──
  { id: 'monaco', lvl: 4, sign: ['#a01820', '#ffffff'], country: 'MÓNACO', place: 'Montecarlo · Mónaco',
    cities: [
      E('EL PUERTO', 'warm', 'costa', 'Tarde de primavera en el puerto', { city: 0.9, mtn: 0.6, amp: 10, ridge: 8, lamps: true, scatter: [['palm', 0.08, 9, 30, 1, 0.8, 1.1, 'l']],
        build: [[5, 16, 26, 16, 24, 18, 40, 1], [9, 60, 150, 22, 34, 30, 70, 1]], tints: [0xf0dcc0, 0xe8c8a8, 0xf4e8d4, 0xd9b890], water: 0x1c5a7a, mon: ['mi_roca', 'mi_yates'] }),
      E('MONTECARLO', 'warm', 'ciudad', 'Tarde de primavera en el puerto', { city: 1, mtn: 0.6, amp: 4, lamps: true, scatter: [['palm', 0.1, 9, 24, 1, 0.8, 1.1, 'b']],
        build: [[4, 14, 22, 16, 24, 20, 44, 1], [9, 60, 150, 22, 34, 30, 80, 1]], tints: [0xf0dcc0, 0xe8c8a8, 0xf4e8d4, 0xd9b890], mon: ['mi_casino'] }),
      E('EL TÚNEL', 'warm', 'costa', 'Tarde de primavera en el puerto', { city: 0.9, mtn: 0.6, amp: 12, ridge: 10, lamps: true, scatter: [],
        build: [[6, 18, 30, 16, 24, 18, 50, 1]], tints: [0xf0dcc0, 0xe8c8a8, 0xf4e8d4, 0xd9b890], water: 0x1c5a7a, mon: ['mi_roca', 'mi_yates'] }),
    ],
    race: { laps: 3, len: 3337, layout: [
      S(120, 5, { z: 0, mon: 'mi_boxes', side: 1 }), S(130, 5, { mon: 'mi_grada', side: -1 }), S(40, 90, { name: 'SAINTE-DÉVOTE', z: 1 }), S(250, -10, { dy: 15 }), S(250, 10, { dy: 15 }),
      S(130, -100, { name: 'MASSENET', dy: 5 }), S(50, 80, { name: 'CASINO', mon: 'mi_casino', side: -1 }), S(200, 5, { dy: -8 }),
      S(50, 100, { name: 'MIRABEAU', dy: -4 }), S(90, 0, { dy: -6 }), S(70, -180, { name: 'LA HORQUILLA', dy: -4 }), S(60, 0, { dy: -4 }),
      S(40, 90, { name: 'MIRABEAU BAJO', dy: -3 }), S(80), S(45, 90, { name: 'PORTIER', dy: -2, z: 2 }),
      S(100, 8), S(400, 30, { ft: 1, dy: -2, name: 'EL TÚNEL' }), S(100, 2), S(250, 0, { dy: -4, z: 0 }),
      S(25, -50, { name: 'LA CHICANE' }), S(25, 50), S(110, 0, { mon: 'mi_yates', side: 1 }), S(110, 0, { mon: 'mi_grada', side: -1 }), S(55, -80, { name: 'TABAC' }), S(120),
      S(30, -40, { name: 'PISCINA' }), S(30, 40), S(70), S(25, 50), S(25, -50), S(130),
      S(60, 140, { name: 'LA RASCASSE' }), S(50), S(35, 75, { name: 'ANTHONY NOGHÈS', dy: 2 }), S(120),
    ] } },

  // ── Carretera de montaña convertida en circuito: sube 174 m, serpentea por la cresta y baja por una recta de casi 2 km ──
  { id: 'bathurst', lvl: 5, sign: ['#0a3a2a', '#ffd000'], country: 'MOUNT PANORAMA', place: 'Nueva Gales del Sur · Australia',
    cities: [
      E('RECTA DE META', 'day', 'sabana', 'Mañana de octubre en el monte', { ta: 0xa8a860, tb: 0x8a9a50, amp: 8, ridge: 8, mtn: 0.7, scatter: [['leafy', 0.2, 24, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.3, 8, 90, 1, 0.6, 1.3, 'b']], build: [], mon: ['mi_letras'] }),
      E('LA CRESTA', 'day', 'sabana', 'Mañana de octubre en el monte', { ta: 0xa8a860, tb: 0x8a9a50, amp: 20, ridge: 16, mtn: 0.7, scatter: [['leafy', 0.6, 12, 170, 2, 0.8, 1.5, 'b'], ['rock', 0.1, 8, 90, 1, 0.5, 2, 'b'], ['bush', 0.3, 8, 90, 1, 0.6, 1.3, 'b']], build: [], mon: ['mi_letras'] }),
      E('LA BAJADA', 'day', 'sabana', 'Mañana de octubre en el monte', { ta: 0xa8a860, tb: 0x8a9a50, amp: 12, ridge: 10, mtn: 0.7, scatter: [['leafy', 0.3, 20, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.3, 8, 90, 1, 0.6, 1.3, 'b']], build: [], mon: ['mi_letras'] }),
    ],
    race: { laps: 2, len: 6213, layout: [
      S(120, 0, { z: 0, mon: 'mi_boxes', side: -1 }), S(130, 0, { mon: 'mi_grada', side: 1 }), S(50, -90, { name: 'HELL CORNER' }),
      S(600, 0, { dy: 24, mon: 'mi_letras', side: -1 }), S(500, 0, { dy: 38 }), S(70, 70, { name: 'GRIFFINS BEND', dy: 8, z: 1 }), S(150, 0, { dy: 14 }),
      S(45, -110, { name: 'THE CUTTING', dy: 7 }), S(250, 0, { dy: 20 }), S(80, 40, { name: 'REID PARK', dy: 8 }), S(80, -50, { dy: 6 }),
      S(100, 30, { name: 'SULMAN PARK', dy: 4 }), S(150, 0, { dy: 2 }), S(200, -40, { name: 'MCPHILLAMY PARK', dy: 2 }), S(60, 30, { name: 'SKYLINE', dy: -4 }),
      S(50, -50, { name: 'LAS ESES', dy: -8 }), S(50, 60, { dy: -8 }), S(50, -60, { dy: -8 }), S(50, 50, { dy: -8 }),
      S(40, -30, { name: 'THE DIPPER', dy: -6 }), S(100, 0, { dy: -10 }), S(60, -120, { name: "FORREST'S ELBOW", dy: -8, z: 2 }),
      S(900, 0, { dy: -40, name: 'RECTA LARGA' }), S(1000, 0, { dy: -32 }),
      S(120, 30, { name: 'THE CHASE' }), S(70, -85), S(70, 55), S(450, 0, { dy: -3, z: 0 }),
      S(45, -90, { name: "MURRAY'S CORNER", mon: 'mi_grada', side: 1 }), S(250),
    ] } },

  // ── La gran clásica de resistencia: una sola vuelta de 13,6 km que empieza al caer la tarde y acaba amaneciendo ──
  { id: 'lasarthe', lvl: 5, sign: ['#1a3a8a', '#ffffff'], country: 'LA SARTHE', place: 'Le Mans · Francia',
    cities: [
      E('RECTA DE META', 'dusk', 'campo', 'Cae la tarde sobre el circuito', { ...GRASS, amp: 4, ridge: 2, mtn: 0.2, city: 0.3, lamps: true, scatter: [['leafy', 0.4, 24, 170, 1, 0.8, 1.4, 'b']], build: [], mon: ['mi_noria'] }),
      E('LA GRAN RECTA', 'night', 'campo', 'Noche cerrada en la recta', { ...GRASS, amp: 3, ridge: 2, mtn: 0.2, city: 0.1, scatter: [['fir', 1.2, 9, 170, 2, 0.8, 1.4, 'b'], ['leafy', 0.4, 12, 170, 1, 0.8, 1.4, 'b']], build: [[47, 22, 60, 10, 16, 6, 9, 1]], mon: [] }),
      E('CURVAS RÁPIDAS', 'sunset', 'campo', 'Amanece tras la noche de carrera', { ...GRASS, amp: 4, ridge: 2, mtn: 0.2, city: 0.2, scatter: [['leafy', 0.5, 20, 170, 1, 0.8, 1.4, 'b']], build: [], mon: ['mi_noria'] }),
    ],
    race: { laps: 1, len: 13626, layout: [
      S(150, 0, { z: 0, mon: 'mi_boxes2', side: 1 }), S(200, 0, { mon: 'mi_grada2', side: -1 }), S(200, 0, { dy: 6, mon: 'mi_grada2', side: -1 }),
      S(180, 55, { name: 'DUNLOP', dy: 8, mon: 'mi_noria', side: -1 }), S(40, -50), S(40, 60), S(300, 0, { dy: -14 }),
      S(90, -60, { name: 'LAS ESES' }), S(90, 70), S(150), S(130, 90, { name: 'TERTRE ROUGE', z: 1 }),
      S(2000, 0, { name: 'RECTA LARGA' }), S(40, 40, { name: 'CHICANE 1' }), S(50, -80), S(40, 40),
      S(1900), S(40, -40, { name: 'CHICANE 2' }), S(50, 80), S(40, -40),
      S(900, 15, { dy: 5 }), S(800, 0, { dy: -5 }), S(50, 110, { name: 'MULSANNE' }),
      S(1700, 10), S(150, 35, { name: 'INDIANÁPOLIS' }), S(50, -95, { bank: 0.08 }), S(300),
      S(35, 100, { name: 'ARNAGE' }), S(1100, 0, { z: 2 }),
      S(200, 80, { name: 'CURVAS RÁPIDAS' }), S(150, -60), S(150, -50), S(160, 70), S(120, -40), S(350),
      S(100, -30, { name: 'MAISON BLANCHE' }), S(100, 30), S(400, 0, { z: 0 }),
      S(30, -50, { name: 'CHICANES FORD', mon: 'mi_grada', side: -1 }), S(35, 60), S(60), S(30, -60), S(35, 70), S(350, 0, { mon: 'mi_grada2', side: -1 }),
    ] } },

  // ── La carrera a las nubes: carretera de montaña de punta a punta, del bosque a la cumbre nevada (versión corta) ──
  { id: 'pikespeak', lvl: 6, sign: ['#5a3a1a', '#ffffff'], country: 'PIKES PEAK', place: 'Colorado · Estados Unidos',
    cities: [
      E('EL BOSQUE', 'sunset', 'boreal', 'Amanecer entre los pinos', { amp: 24, ridge: 22, mtn: 1, scatter: [['fir', 1.5, 6, 175, 2, 0.8, 1.6, 'b'], ['rock', 0.12, 5, 90, 1, 0.6, 2.4, 'b']], build: [], mon: ['mi_cumbre'] }),
      E('LÍMITE DEL BOSQUE', 'day', 'desierto', 'Mañana fría sobre el límite del bosque', { ta: 0xa89878, tb: 0x8f8468, verge: 0x9a8c74, amp: 30, ridge: 28, mtn: 1, mtnFar: 0xc9d4e0, mtnNear: 0x8a8478,
        scatter: [['rock', 0.5, 5, 170, 1, 0.6, 3.2, 'b'], ['fir', 0.12, 12, 120, 1, 0.6, 1.0, 'b'], ['bush', 0.2, 5, 60, 1, 0.5, 1, 'b']], build: [], mon: ['mi_cumbre'] }),
      E('LA CUMBRE', 'snow', 'alpes', 'Nieve y viento en la cumbre', { amp: 34, ridge: 32, mtn: 1, snow: 0.35, grip: 0.9, snowRoad: 0.15, scatter: [['rock', 0.5, 5, 170, 1, 0.6, 3.4, 'b']], build: [], mon: ['mi_cumbre'] }),
    ],
    race: { laps: 1, loop: false, len: 12420, climb: 990, road: true, layout: [
      S(350, 0, { z: 0 }), S(140, 40), S(160, -50), S(200, 30), S(120, -70, { name: 'CRYSTAL CREEK' }), S(260, 20), S(150, 60), S(180, -40),
      S(90, 110, { name: "HANSEN'S CORNER" }), S(240, -20), S(110, -120, { name: 'HORSESHOE' }), S(300, 25), S(160, 70), S(200, -60), S(260, 15),
      S(100, 95, { name: "ENGINEER'S CORNER" }), S(220, -30), S(130, -80), S(280, 20), S(120, 100, { name: 'BROWN BUSH' }), S(320, -25), S(150, 60, { name: 'BIG SPRING' }),
      S(260, -40), S(180, 50), S(110, -110, { name: "HEITMAN'S HILL" }), S(240, 20), S(90, 120, { name: "GILLY'S CORNER" }), S(300, -15, { z: 1 }),
      S(140, 70, { name: 'GLEN COVE' }), S(200, -50), S(80, 150, { name: "GEORGE'S CORNER" }), S(260, -20), S(90, -160, { name: 'COVE CREEK' }), S(280, 20),
      S(150, 70, { name: 'RAGGED EDGE' }), S(320, -30), S(160, 40, { name: 'ELK PARK' }), S(200),
      S(75, -170, { name: 'LAS W' }), S(240), S(75, 170), S(260), S(75, -170), S(240), S(75, 170), S(300, -20),
      S(200, 50, { name: "DEVIL'S PLAYGROUND", z: 2 }), S(420, -30), S(160, -70, { name: 'BOTTOMLESS PIT' }), S(380, 25), S(140, 90, { name: 'UPPER GRAVEL PIT' }),
      S(340, -35), S(180, 60, { name: 'BOULDER PARK' }), S(260, -45), S(80, -150, { name: 'COG CUT' }), S(300, 30), S(80, 150, { name: 'OLYMPIC' }), S(220, -20),
      S(120, 60, { name: 'LA CUMBRE', mon: 'mi_cumbre' }), S(200),
    ] } },

  // ── 20,8 km de bosque, 73 curvas, 300 m de desnivel y un carrusel de hormigón: la vuelta más temida ──
  { id: 'infiernoverde', lvl: 7, sign: ['#1a5a2a', '#ffffff'], country: 'INFIERNO VERDE', place: 'Montes Eifel · Alemania',
    cities: [
      E('LA MESETA', 'overcast', 'boreal', 'Claros sobre la meseta', { amp: 14, ridge: 12, mtn: 0.9, scatter: [['fir', 1.0, 10, 175, 2, 0.8, 1.5, 'b'], ['leafy', 0.4, 12, 120, 1, 0.8, 1.4, 'b']], build: [], mon: ['mi_castillo'] }),
      E('EL VALLE', 'fog', 'boreal', 'Niebla en el valle', { amp: 26, ridge: 22, mtn: 0.9, fogNear: 60, fogFar: 520, wet: 0.25, grip: 0.96, scatter: [['fir', 1.8, 7, 175, 2, 0.8, 1.6, 'b'], ['bush', 0.3, 5, 40, 1, 0.6, 1.2, 'b']], build: [[61, 26, 70, 9, 14, 5, 8, 1]], tints: [0xe8e0d0, 0x8a5a44, 0xd9d2c0], mon: ['mi_castillo'] }),
      E('EL BOSQUE ALTO', 'overcast', 'boreal', 'Bruma en el bosque', { amp: 22, ridge: 20, mtn: 0.9, fogNear: 110, scatter: [['fir', 1.7, 8, 175, 2, 0.8, 1.6, 'b'], ['leafy', 0.3, 12, 120, 1, 0.8, 1.4, 'b']], build: [], mon: ['mi_castillo'] }),
    ],
    race: { laps: 1, len: 20832, layout: [
      S(110, 0, { z: 0, mon: 'mi_boxes', side: 1 }), S(90, 0, { mon: 'mi_grada', side: -1 }), S(300, 0, { dy: -4 }),
      S(150, -40, { name: 'HATZENBACH', dy: -4 }), S(90, 30), S(70, -50, { dy: -3 }), S(70, 55), S(70, -50, { dy: -3 }), S(70, 50), S(140),
      S(70, 80, { name: 'HOCHEICHEN', dy: -8 }), S(80, -60, { dy: -8 }), S(250), S(400, 0, { dy: 16, name: 'QUIDDELBACHER HÖHE' }),
      S(120, 50, { name: 'FLUGPLATZ', dy: 3 }), S(140, 60), S(900, 0, { dy: -22 }),
      S(200, -35, { name: 'SCHWEDENKREUZ', dy: -4 }), S(120, 0, { dy: -4 }), S(90, 120, { name: 'AREMBERG', dy: -6, z: 1 }),
      S(300, -15, { dy: -24, name: 'FUCHSRÖHRE' }), S(300, 15, { dy: -24 }), S(250, -30, { dy: 20 }),
      S(50, -70, { name: 'ADENAUER FORST' }), S(40, 90), S(50, -60), S(450, 0, { dy: -8 }),
      S(130, -60, { name: 'METZGESFELD', dy: -6 }), S(90, -50, { dy: -4 }), S(160, 0, { dy: -6 }), S(90, 130, { name: 'KALLENHARD', dy: -10 }), S(300, 0, { dy: -12 }),
      S(180, 90, { dy: -8 }), S(100, 0, { dy: -6 }), S(50, -110, { name: 'WEHRSEIFEN', dy: -8 }), S(50, 60, { dy: -4 }), S(400, 0, { dy: -16 }),
      S(80, -40, { name: 'BREIDSCHEID' }), S(60, 0, { ft: 2 }), S(60, 100, { name: 'EX-MÜHLE', dy: 9 }), S(250, 0, { dy: 20 }),
      S(150, -30, { name: 'LAUDA-LINKS', dy: 6 }), S(120, 0, { dy: 4 }), S(80, 120, { name: 'BERGWERK', dy: 2 }),
      S(650, -25, { dy: 30, name: 'KESSELCHEN' }), S(600, 25, { dy: 28 }), S(600, -40, { dy: 26 }), S(550, 30, { dy: 22, z: 2 }),
      S(150, -50, { name: 'MUTKURVE', dy: 8 }), S(180, 0, { dy: 8 }), S(120, 80, { name: 'KLOSTERTAL', dy: 6 }), S(200, 0, { dy: 10 }), S(60, -60, { name: 'STEILSTRECKE', dy: 4 }), S(150, 0, { dy: 10 }),
      S(120, -200, { name: 'EL CARRUSEL', bank: 0.3, dy: 4 }), S(400, 10, { dy: 18 }), S(400, -10, { dy: 18 }),
      S(110, 100, { name: 'HOHE ACHT', dy: 4 }), S(120, 0, { dy: -4 }),
      S(70, -50, { name: 'WIPPERMANN', dy: -4 }), S(70, 60, { dy: -4 }), S(130, 0, { dy: -6 }), S(80, -70, { name: 'ESCHBACH', dy: -8 }), S(120, 0, { dy: -8 }),
      S(90, 80, { name: 'BRÜNNCHEN', dy: -8 }), S(100), S(80, 70, { dy: 4 }), S(200, 0, { dy: 6 }), S(70, -80, { name: 'EISKURVE' }),
      S(400, 0, { dy: -16, name: 'PFLANZGARTEN' }), S(100, 40, { dy: -6 }), S(100, -30, { dy: -8, name: 'EL SALTO' }), S(200, 0, { dy: -6 }),
      S(120, -30, { name: 'S RÁPIDA' }), S(120, 30), S(120, -30), S(350, 0, { dy: -4 }),
      S(110, 130, { name: 'SCHWALBENSCHWANZ', dy: -4 }), S(120, -30), S(70, -110, { name: 'PEQUEÑO CARRUSEL', bank: 0.2 }), S(350, 0, { dy: 6 }),
      S(260, 170, { name: 'GALGENKOPF', dy: 8, z: 0 }),
      S(1300, 0, { dy: 6, name: 'RECTA LARGA' }), S(1300, -8, { dy: -6 }), S(200, -20, { name: 'ANTONIUSBUCHE' }),
      S(200, -20, { name: 'TIERGARTEN', dy: -10 }), S(200, 30, { dy: 10 }),
      S(40, 50, { name: 'HOHENRAIN' }), S(40, -70), S(40, 40), S(300, 0, { mon: 'mi_castillo' }),
    ] } },
];
