// Países de África. Cada país es un circuito de tres ciudades (cities) y, si tiene bifurcación, una ciudad
// alternativa a la central (alt). Formato y entornos disponibles: ver kit.js.
//   id: código ISO de dos letras (identifica el país en la partida guardada: no cambiarlo)
//   lvl: dificultad de 0 a 7 (tiempo, tráfico y curvas; también ordena los países dentro del continente)
//   sign: color de los paneles de carretera [fondo, texto]
// EN: nombres en inglés de países y ciudades y textos del tiempo que hace (los que no estén ya en i18n.js).
import { C } from './kit.js';

export const EN = {
  'MARRUECOS': 'MOROCCO', 'UARZAZAT': 'OUARZAZATE', 'KENIA': 'KENYA', 'MASÁI MARA': 'MAASAI MARA', 'IBADÁN': 'IBADAN', 'ABUYA': 'ABUJA',
  'ZANZÍBAR': 'ZANZIBAR', 'SUDÁFRICA': 'SOUTH AFRICA', 'JOHANNESBURGO': 'JOHANNESBURG', 'CIUDAD DEL CABO': 'CAPE TOWN',
  'Brisa del Atlántico': 'Atlantic breeze', 'Tarde cálida entre olivares': 'Warm afternoon among olive groves',
  'Atardecer ocre con el Atlas nevado al fondo': 'Ochre sunset with the snowy Atlas behind', 'Sol de mediodía a las puertas del Sáhara': 'Midday sun at the gates of the Sahara',
  'Bochorno sobre la laguna': 'Sultry haze over the lagoon', 'Aguacero tropical': 'Tropical downpour', 'Calima del harmatán': 'Harmattan haze',
  'Tarde despejada entre cerros de granito': 'Clear afternoon among granite hills',
  'Calor húmedo junto al Índico': 'Humid heat by the Indian Ocean', 'Sol de mediodía en la sabana': 'Midday sun on the savanna',
  'Llovizna al pie del monte Kenia': 'Drizzle at the foot of Mount Kenya', 'Atardecer sobre la sabana': 'Sunset over the savanna',
  'Mañana despejada al pie del monte Meru': 'Clear morning at the foot of Mount Meru', 'Atardecer bajo las nieves del Kilimanjaro': 'Sunset beneath the snows of Kilimanjaro',
  'Sol de mediodía sobre aguas turquesas': 'Midday sun over turquoise waters', 'Anochecer junto al Índico': 'Dusk by the Indian Ocean',
  'Tormenta de verano en el Highveld': 'Summer thunderstorm on the Highveld', 'Tarde húmeda junto al Índico': 'Humid afternoon by the Indian Ocean',
  'Anochecer en el Karoo': 'Dusk in the Karoo', 'Viento del sureste y cielo limpio': 'South-easter wind and a clear sky',
};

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
  // Marruecos: del Atlántico a la medina ocre de Marrakech, por Fez o por la kasbah del sur
  { id: 'MA', lvl: 0, sign: ['#0b4aa0', '#ffffff'], country: 'MARRUECOS', cities: [
    C('CASABLANCA', 'day', 'costa', { sky: 'Brisa del Atlántico', road: ['A1', 'Boulevard de la Corniche'], amp: 7, ridge: 5, mtn: 0.15, city: 0.5, lamps: true,
      ta: 0xa8a05a, tb: 0x8a9a4a, sand: 0xe2d2a4, scrub: 0xa8a468, row: ['palm', 5, 3.4, 0.85, 1.2],
      scatter: [['palm', 0.14, 8, 60, 1, 0.8, 1.2, 'l'], ['bush', 0.3, 5, 70, 1, 0.6, 1.3, 'l'], ['rock', 0.05, 6, 50, 1, 0.6, 2.2, 'r']],
      build: [[7, 22, 60, 14, 22, 9, 22, 1], [15, 70, 150, 20, 30, 16, 40, 1]], tints: [0xf6f2e8, 0xece6d8, 0xfaf6ee, 0xe2d8c4],
      tunnel: 0.4, bridge: 1, water: 0x1f5f8a, mon: ['ma_hassan2', 'ma_twin'] }),
    C('FEZ', 'warm', 'campo', { sky: 'Tarde cálida entre olivares', road: ['A2', 'Autoroute Rabat-Fès'], amp: 18, ridge: 16, mtn: 0.7, ta: 0xa89a58, tb: 0x8f8a48, verge: 0x9a8f6c,
      row: ['cypress', 6, 3.5, 0.8, 1.15], scatter: [['bush', 0.9, 6, 110, 1, 0.9, 1.7, 'b'], ['upine', 0.12, 12, 150, 1, 0.8, 1.3, 'b'], ['cypress', 0.08, 8, 80, 1, 0.8, 1.2, 'b'], ['rock', 0.05, 8, 90, 1, 0.5, 1.8, 'b']],
      build: [[8, 22, 80, 10, 17, 6, 12, 1]], tints: [0xe8dcc0, 0xd9c8a0, 0xf0e6cc, 0xcfb890], tunnel: 0.8, bridge: 1, mon: ['ma_boujloud', 'ma_qarawiyin'] }),
    C('MARRAKECH', 'sunset', 'desierto', { sky: 'Atardecer ocre con el Atlas nevado al fondo', road: ['A3', 'Avenue Mohammed VI'], lamps: true, mtn: 1, mtnFar: 0xf6e6da, mtnNear: 0x9a7a72,
      amp: 6, ridge: 6, ta: 0xc98e5e, tb: 0xb87c4e, verge: 0xb89070, row: ['palm', 6, 3.6, 0.8, 1.1],
      scatter: [['palm', 0.3, 7, 110, 1, 0.8, 1.3, 'b'], ['bush', 0.25, 5, 70, 1, 0.6, 1.3, 'b'], ['rock', 0.05, 6, 120, 1, 0.5, 2, 'b']],
      build: [[6, 22, 80, 12, 20, 6, 12, 1]], tints: [0xd08a62, 0xc47a52, 0xdc9a70, 0xb86e4a], win: 0xffb060, tunnel: 0.3, bridge: 0.8, mon: ['ma_kutubia', 'ma_menara', 'ma_murallas'] }),
  ],
  alt: C('UARZAZAT', 'noon', 'desierto', { sky: 'Sol de mediodía a las puertas del Sáhara', road: ['N9', 'Avenue Mohammed V'], amp: 16, ridge: 22, mtn: 0.9, ta: 0xd0a070, tb: 0xbb8656, verge: 0xbf9a70,
    row: null, scatter: [['palm', 0.1, 6, 70, 1, 0.8, 1.2, 'b'], ['rock', 0.35, 5, 150, 1, 0.6, 3.6, 'b'], ['bush', 0.12, 5, 60, 1, 0.6, 1.2, 'b']],
    build: [[19, 24, 90, 10, 16, 5, 9, 1]], tints: [0xc98f62, 0xb87a50, 0xd9a878], tunnel: 0.7, bridge: 0.8, mon: ['ma_benhaddou', 'ma_taourirt'] })  },
  // Nigeria: de la laguna de Lagos a la capital entre cerros de granito, por la selva de Ibadán o por el Sahel de Kano
  { id: 'NG', lvl: 2, sign: ['#0a6e3a', '#ffffff'], country: 'NIGERIA', cities: [
    C('LAGOS', 'overcast', 'costa', { sky: 'Bochorno sobre la laguna', road: ['3MB', 'Third Mainland Bridge'], fog: 0xc9cbc0, fogNear: 110, fogFar: 700, horizon: 0xd0d0c2,
      amp: 4, ridge: 3, mtn: 0, city: 0.8, lamps: true, ta: 0x4f7a3a, tb: 0x3f6a34, sand: 0x8a8a62, scrub: 0x5a7a44, row: ['palm', 6, 3.4, 0.85, 1.2],
      scatter: [['palm', 0.2, 7, 70, 1, 0.8, 1.25, 'l'], ['bush', 0.4, 5, 60, 1, 0.6, 1.4, 'l'], ['jungle', 0.15, 20, 150, 1, 0.75, 1.2, 'l']],
      build: [[6, 20, 50, 14, 22, 9, 30, 1], [11, 70, 170, 20, 32, 24, 80, 2]], tints: [0xe6e0d0, 0xc9c4b8, 0xd9b890, 0xa8b0b8],
      tunnel: 0.15, bridge: 3, steel: 0xb8b4a8, water: 0x56705e, mon: ['ng_teatro', 'ng_catedral'] }),
    C('IBADÁN', 'rain', 'selva', { sky: 'Aguacero tropical', road: ['A1', 'Lagos–Ibadan Expressway'], rain: 0.8, grip: 0.88, night: 0.15, amp: 14, ridge: 10, mtn: 0.4,
      build: [[6, 20, 90, 10, 16, 4, 8, 1]], tints: [0x9a5a3a, 0xb06a44, 0xd9c8a8, 0x8a4a30, 0xc9b08a], tunnel: 0.3, bridge: 1.4, mon: ['ng_cocoa', 'ng_mapo'] }),
    C('ABUYA', 'warm', 'sabana', { sky: 'Tarde despejada entre cerros de granito', road: ['Ring Road 1', 'Nnamdi Azikiwe Expressway'], city: 0.4, lamps: true, mtn: 0.85, mtnNear: 0x7a7a70, mtnFar: 0xb4b4aa,
      amp: 13, ridge: 16, ta: 0x8f9a4a, tb: 0x7a8a40, verge: 0x8a8a60, row: ['leafy', 6, 3.4, 0.75, 1.0],
      scatter: [['acacia', 0.2, 10, 160, 1, 0.8, 1.3, 'b'], ['leafy', 0.15, 12, 150, 1, 0.8, 1.3, 'b'], ['bush', 0.35, 5, 80, 1, 0.6, 1.4, 'b'], ['rock', 0.16, 6, 140, 1, 1, 4.2, 'b']],
      build: [[7, 22, 60, 16, 24, 9, 22, 1], [15, 70, 160, 20, 30, 16, 46, 1]], tints: [0xf0ece0, 0xe2dccc, 0xd9cdb4, 0xc8d0d4], tunnel: 0.6, bridge: 1.2, mon: ['ng_mezquita', 'ng_zuma', 'ng_cristiano'] }),
  ],
  alt: C('KANO', 'dust', 'sabana', { sky: 'Calima del harmatán', road: ['A2', 'Zaria Road'], dust: 0.5, grip: 0.93, fogNear: 60, fogFar: 620, sunEl: 34, amp: 4, ridge: 3, mtn: 0.1,
    ta: 0xc9a468, tb: 0xb89054, verge: 0xb89a6c, scatter: [['acacia', 0.12, 10, 150, 1, 0.8, 1.2, 'b'], ['bush', 0.25, 5, 80, 1, 0.6, 1.2, 'b'], ['palm', 0.04, 8, 60, 1, 0.8, 1.1, 'b']],
    build: [[8, 20, 80, 10, 18, 5, 9, 1]], tints: [0xc9a070, 0xb88a5a, 0xd9b888, 0xa87a50], tunnel: 0.1, bridge: 0.8, mon: ['ng_kofar', 'ng_kano'] })  },
  // Kenia: de la costa suajili a Nairobi, por la sabana del Masái Mara o por las faldas del monte Kenia
  { id: 'KE', lvl: 3, sign: ['#0a6e3a', '#ffffff'], country: 'KENIA', cities: [
    C('MOMBASA', 'warm', 'costa', { sky: 'Calor húmedo junto al Índico', road: ['A109', 'Moi Avenue'], amp: 8, ridge: 6, mtn: 0.1, ta: 0x6f9a44, tb: 0x5a8a3a, sand: 0xf0e2c0, scrub: 0x7a9a50,
      row: ['palm', 4, 3.4, 0.85, 1.3], scatter: [['palm', 0.5, 7, 110, 1, 0.8, 1.3, 'l'], ['bush', 0.5, 5, 80, 1, 0.7, 1.5, 'l'], ['palm', 0.15, 8, 30, 1, 0.8, 1.2, 'r'], ['jungle', 0.1, 25, 150, 1, 0.7, 1.1, 'l']],
      build: [[9, 22, 70, 12, 20, 7, 16, 1]], tints: [0xf4f0e4, 0xe8d8b8, 0xf2e2c4, 0xd9c0a0], tunnel: 0.2, bridge: 1.6, water: 0x1f8a9a, mon: ['ke_colmillos', 'ke_fortjesus'] }),
    C('MASÁI MARA', 'noon', 'sabana', { sky: 'Sol de mediodía en la sabana', road: ['C12', 'Narok–Sekenani Road'], dust: 0.2, grip: 0.95, amp: 9, ridge: 9, mtn: 0.45, mtnNear: 0x9a9a6a, mtnFar: 0xc8c8a0,
      scatter: [['acacia', 0.26, 10, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.35, 5, 100, 1, 0.6, 1.4, 'b'], ['rock', 0.08, 6, 120, 1, 0.5, 2.6, 'b']],
      build: [[67, 28, 90, 8, 12, 3.5, 5, 1]], tints: [0xa87a54, 0x8f6a48, 0xb89068], tunnel: 0, bridge: 1, water: 0x8a7a50, mon: ['ke_globo', 'ke_sekenani'] }),
    C('NAIROBI', 'sunset', 'ciudad', { sky: 'Atardecer sobre la sabana', road: ['A104', 'Uhuru Highway'], mtn: 0.3, city: 0.9, ta: 0x9a9a4e, tb: 0x848a42, verge: 0x8a8468,
      row: ['acacia', 7, 4.2, 0.6, 0.8], scatter: [['acacia', 0.14, 30, 170, 1, 0.8, 1.3, 'b'], ['leafy', 0.1, 30, 160, 1, 0.8, 1.3, 'b'], ['bush', 0.2, 5, 14, 1, 0.6, 1.1, 'b']],
      build: [[6, 18, 30, 18, 25, 14, 36, 1], [9, 60, 170, 22, 34, 24, 90, 2]], tints: [0xd9d2c0, 0xb8b4a8, 0xc9a888, 0x9aa8b4], mon: ['ke_kicc', 'ke_parlamento', 'ke_jamia'] }),
  ],
  alt: C('NANYUKI', 'overcast', 'boreal', { sky: 'Llovizna al pie del monte Kenia', road: ['A2', 'Nairobi–Nanyuki Road'], rain: 0.4, wet: 0.8, grip: 0.9, mtn: 1, mtnFar: 0xdfe6ea, mtnNear: 0x5f7068,
    amp: 22, ridge: 18, ta: 0x5a8a3c, tb: 0x4a7a36, scatter: [['leafy', 0.7, 6, 170, 2, 0.8, 1.5, 'b'], ['fir', 0.25, 10, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.5, 5, 60, 1, 0.6, 1.4, 'b'], ['rock', 0.06, 6, 90, 1, 0.6, 2.2, 'b']],
    build: [[31, 26, 90, 10, 15, 4, 7, 1]], tints: [0xd9d2c0, 0x9a5a3a, 0xc9b890], tunnel: 0.8, bridge: 1.2, mon: ['ke_montekenia', 'ke_ecuador'] })  },
  // Tanzania: de Arusha a Dar es Salaam, bajo el Kilimanjaro o por las playas de Zanzíbar
  { id: 'TZ', lvl: 4, sign: ['#0a6e3a', '#ffffff'], country: 'TANZANIA', cities: [
    C('ARUSHA', 'day', 'sabana', { sky: 'Mañana despejada al pie del monte Meru', road: ['A104', 'Sokoine Road'], mtn: 0.9, mtnNear: 0x5f7a6a, mtnFar: 0x9ab0c0, amp: 11, ridge: 12,
      ta: 0xa8a050, tb: 0x8a9044, verge: 0x94906a, scatter: [['acacia', 0.3, 9, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.35, 5, 90, 1, 0.6, 1.4, 'b'], ['leafy', 0.08, 12, 120, 1, 0.8, 1.2, 'b'], ['rock', 0.06, 6, 120, 1, 0.5, 2.4, 'b']],
      build: [[13, 24, 80, 10, 16, 5, 10, 1]], tints: [0xe2d8c0, 0xc98a5a, 0xd9c8a0, 0xb8c0b0], tunnel: 0.3, bridge: 1, mon: ['tz_uhuru', 'tz_reloj'] }),
    C('MOSHI', 'sunset', 'campo', { sky: 'Atardecer bajo las nieves del Kilimanjaro', road: ['A23', 'Arusha–Himo Road'], amp: 16, ridge: 12, mtn: 0.5, mtnNear: 0x5a6a6e, mtnFar: 0xd9c0b4,
      ta: 0x4f8a3a, tb: 0x5f9a40, verge: 0x6a7a50, row: ['palm', 5, 3.6, 0.7, 1.0], scatter: [['jungle', 0.5, 8, 160, 2, 0.7, 1.2, 'b'], ['palm', 0.35, 6, 90, 1, 0.7, 1.1, 'b'], ['bush', 0.7, 5, 80, 1, 0.7, 1.6, 'b'], ['leafy', 0.2, 10, 140, 1, 0.8, 1.3, 'b']],
      build: [[17, 24, 80, 10, 16, 4, 8, 1]], tints: [0xe6dcc4, 0xb0603c, 0xd9c8a8, 0x9ab0a0], tunnel: 0.5, bridge: 1.6, water: 0x4a6a58, mon: ['tz_kilimanjaro', 'tz_marangu'] }),
    C('DAR ES SALAAM', 'dusk', 'costa', { sky: 'Anochecer junto al Índico', road: ['A7', 'Morogoro Road'], amp: 5, ridge: 4, mtn: 0, city: 0.85, lamps: true, wet: 0.35, grip: 0.95,
      ta: 0x4f7a3a, tb: 0x3f6a34, sand: 0xc9b88a, scrub: 0x5a7a44, row: ['palm', 5, 3.4, 0.85, 1.25], scatter: [['palm', 0.3, 7, 80, 1, 0.8, 1.3, 'l'], ['bush', 0.4, 5, 60, 1, 0.6, 1.4, 'l']],
      build: [[6, 20, 50, 14, 22, 10, 34, 1], [10, 70, 170, 20, 32, 24, 90, 2]], tints: [0xe6e0d0, 0xb8c4cc, 0xd9c8a8, 0x9aa8b8], win: 0xffc880,
      susp: true, steel: 0xe6e6e2, tunnel: 0.3, bridge: 2.2, water: 0x1c3a52, mon: ['tz_azania', 'tz_pspf', 'tz_askari'] }),
  ],
  alt: C('ZANZÍBAR', 'noon', 'costa', { sky: 'Sol de mediodía sobre aguas turquesas', road: ['Mizingani', 'Mizingani Road'], amp: 5, ridge: 4, mtn: 0, ground: 0x4a5a40, horizon: 0xe2eee8,
    ta: 0x5f9a40, tb: 0x4f8a3a, sand: 0xf6ecd0, scrub: 0x7aa050, row: ['palm', 3, 3.4, 0.85, 1.35],
    scatter: [['palm', 0.8, 7, 120, 1, 0.8, 1.35, 'l'], ['bush', 0.5, 5, 80, 1, 0.7, 1.5, 'l'], ['palm', 0.25, 8, 34, 1, 0.8, 1.2, 'r'], ['jungle', 0.12, 30, 150, 1, 0.7, 1.1, 'l']],
    build: [[9, 22, 70, 11, 18, 7, 14, 1]], tints: [0xf6f2e6, 0xeae2ce, 0xd9cdb4, 0xf0e6d0], tunnel: 0.1, bridge: 1.4, water: 0x2aa8a8, mon: ['tz_maravillas', 'tz_fuerte'] })  },
  // Sudáfrica: de Johannesburgo a Ciudad del Cabo, por la costa de Durban o por el Karoo
  { id: 'ZA', lvl: 6, sign: ['#0b4aa0', '#ffffff'], country: 'SUDÁFRICA', cities: [
    C('JOHANNESBURGO', 'rain', 'metro', { sky: 'Tormenta de verano en el Highveld', road: ['M1', 'De Villiers Graaff Motorway'], rain: 0.85, grip: 0.87, night: 0.25, amp: 5, ridge: 3,
      ta: 0x8a8a4a, tb: 0x6f7a40, verge: 0x6a6a5a, row: ['leafy', 6, 3.4, 0.7, 0.95], scatter: [['leafy', 0.3, 8, 120, 1, 0.8, 1.3, 'b'], ['bush', 0.2, 5, 14, 1, 0.6, 1.1, 'b']],
      build: [[5, 24, 50, 15, 24, 12, 50, 2], [8, 78, 188, 22, 36, 30, 110, 1]], tints: [0xb0aca0, 0x8a6a54, 0x9aa4ac, 0xc9b89a, 0x70787f],
      susp: true, steel: 0xe6e6e2, tunnel: 0.6, bridge: 2, water: 0x3a4640, mon: ['za_hillbrow', 'za_ponte', 'za_castillete'] }),
    C('DURBAN', 'warm', 'costa', { sky: 'Tarde húmeda junto al Índico', road: ['M4', 'Ruth First Highway'], amp: 16, ridge: 12, mtn: 0.4, city: 0.7, lamps: true,
      ta: 0x5a9a3a, tb: 0x4a8a36, sand: 0xe6d4a4, scrub: 0x6a9a48, row: ['palm', 5, 3.4, 0.85, 1.25],
      scatter: [['bush', 0.9, 6, 110, 2, 0.8, 1.8, 'l'], ['palm', 0.25, 7, 70, 1, 0.8, 1.25, 'l'], ['palm', 0.12, 9, 35, 1, 0.8, 1.2, 'r'], ['leafy', 0.2, 14, 150, 1, 0.8, 1.3, 'l']],
      build: [[7, 22, 60, 14, 22, 12, 40, 1], [13, 70, 160, 20, 30, 20, 60, 1]], tints: [0xf2eee4, 0xe6d8c0, 0xc8d8dc, 0xf0dcc8], tunnel: 0.6, bridge: 1.6, water: 0x1f6a8a, mon: ['za_mabhida', 'za_durban'] }),
    C('CIUDAD DEL CABO', 'day', 'costa', { sky: 'Viento del sureste y cielo limpio', road: ['N2', 'Nelson Mandela Boulevard'], amp: 30, ridge: 26, mtn: 1, mtnNear: 0x6f7a78, mtnFar: 0xa8b8c8, city: 0.4, lamps: true,
      ta: 0x7a8450, tb: 0x66783e, sand: 0xe8dcb8, scrub: 0x7f8a58, row: ['upine', 6, 4.4, 0.75, 1.05],
      scatter: [['bush', 1.0, 6, 116, 2, 0.8, 1.9, 'l'], ['upine', 0.25, 12, 150, 1, 0.7, 1.2, 'l'], ['rock', 0.1, 6, 80, 1, 0.6, 2.8, 'b'], ['palm', 0.06, 9, 30, 1, 0.8, 1.1, 'r']],
      build: [[6, 22, 70, 11, 18, 6, 12, 1], [15, 70, 150, 20, 30, 18, 50, 1]], tints: [0xf4f0e6, 0xe86a8a, 0x4ab0c8, 0xf2d04a, 0x7ac86a, 0xe6dcc8], tunnel: 0.8, bridge: 1, water: 0x1a5a8a, mon: ['za_mesa', 'za_ayuntamiento', 'za_faro'] }),
  ],
  alt: C('GRAAFF-REINET', 'dusk', 'desierto', { sky: 'Anochecer en el Karoo', road: ['N9', 'Church Street'], stars: 0.8, amp: 12, ridge: 18, mtn: 0.9, ta: 0xa8905a, tb: 0x8f7c50, verge: 0x9a8a68,
    scatter: [['bush', 0.8, 5, 140, 1, 0.5, 1.2, 'b'], ['rock', 0.22, 5, 150, 1, 0.5, 3, 'b'], ['cactus', 0.1, 6, 90, 1, 0.7, 1.2, 'b']],
    build: [[23, 24, 80, 10, 16, 4.5, 7, 1]], tints: [0xf4f0e6, 0xeae4d4, 0xf8f4ec], tunnel: 0.5, bridge: 0.8, mon: ['za_grootkerk', 'za_molino'] })  },
];
