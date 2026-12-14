// Países de Asia (segunda parte). Cada país es un circuito de tres ciudades (cities) y, si tiene bifurcación, una ciudad
// alternativa a la central (alt). Formato y entornos disponibles: ver kit.js.
//   id: código ISO de dos letras (identifica el país en la partida guardada: no cambiarlo)
//   lvl: dificultad de 0 a 7 (tiempo, tráfico y curvas; también ordena los países dentro del continente)
//   sign: color de los paneles de carretera [fondo, texto]
// EN: nombres en inglés de países y ciudades y textos del tiempo que hace (los que no estén ya en i18n.js).
import { C } from './kit.js';

export const EN = {
  'COREA DEL SUR': 'SOUTH KOREA',
  'HANÓI': 'HANOI', 'HUÉ': 'HUE', 'CIUDAD HO CHI MINH': 'HO CHI MINH CITY', 'YAKARTA': 'JAKARTA', 'SHANGHÁI': 'SHANGHAI', 'PEKÍN': 'BEIJING', 'SEÚL': 'SEOUL',
  'Bruma entre los islotes': 'Mist among the islets', 'Bochorno bajo un cielo cubierto': 'Muggy and overcast', 'Lluvia de monzón sobre los arrozales': 'Monsoon rain over the rice paddies', 'Tarde tropical': 'Tropical afternoon',
  'Atardecer junto al Índico': 'Sunset by the Indian Ocean', 'Mañana despejada entre volcanes': 'Clear morning among volcanoes', 'Aguacero tropical': 'Tropical downpour', 'Anochecer tras la lluvia': 'Dusk after the rain',
  'Calima sobre el Huangpu': 'Haze over the Huangpu', 'Polvo de loess': 'Loess dust', 'Llovizna entre picos de caliza': 'Drizzle among limestone peaks', 'Día frío y despejado': 'Cold, clear day',
  'Tarde despejada en el puerto': 'Clear afternoon in the harbour', 'Primavera con los cerezos en flor': 'Spring with the cherry trees in blossom', 'Nevada en las montañas': 'Snowfall in the mountains', 'Noche de neones sobre el asfalto mojado': 'Neon night on wet tarmac',
};

export default [
  { id: 'VN', lvl: 4, sign: ['#0a6e3a', '#ffffff'], country: 'VIETNAM', cities: [
    C('HA LONG', 'fog', 'costa', { sky: 'Bruma entre los islotes', road: ['QL18', 'Duong Ha Long'], fogNear: 50, fogFar: 640, wet: 0.2, grip: 0.96, amp: 30, ridge: 26, mtnFar: 0xb4c2c0, mtnNear: 0x7f948c,
      ta: 0x4f7a3e, tb: 0x3f6a34, sand: 0xb8b49a, scrub: 0x5f8a4a, row: ['palm', 7, 3.4, 0.85, 1.2],
      scatter: [['jungle', 0.5, 8, 150, 2, 0.75, 1.25, 'l'], ['bush', 0.7, 6, 100, 2, 0.8, 1.8, 'l'], ['rock', 0.14, 6, 90, 1, 0.8, 3.2, 'b'], ['palm', 0.1, 8, 40, 1, 0.8, 1.2, 'r']],
      build: [[23, 40, 130, 14, 22, 8, 20, 1]], tints: [0xe8dcb8, 0xd9c890, 0xc8d4c4, 0xf0e6cc], water: 0x3f7a70, tunnel: 0.9, bridge: 1.2, mon: ['vn_baitho', 'vn_halong', 'vn_baichay'] }),
    C('HANÓI', 'overcast', 'ciudad', { sky: 'Bochorno bajo un cielo cubierto', road: ['QL1A', 'Duong Giai Phong'], mtn: 0, city: 0.9, ta: 0x4f8a3a, tb: 0x5f9a44,
      row: ['leafy', 4, 3.3, 0.75, 1.0], scatter: [['leafy', 0.2, 30, 170, 1, 0.8, 1.4, 'b'], ['palm', 0.08, 8, 60, 1, 0.8, 1.2, 'b'], ['bush', 0.3, 5, 20, 1, 0.6, 1.2, 'b']],
      build: [[4, 17, 24, 8, 12, 14, 24, 1], [9, 60, 160, 20, 30, 20, 50, 2]], tints: [0xe6c86a, 0xd9d2b8, 0xc8b490, 0xa8c4b8, 0xe2a070], water: 0x5a7a5a, bridge: 2, tunnel: 0.4, mon: ['vn_mausoleo', 'vn_thaprua'] }),
    C('CIUDAD HO CHI MINH', 'warm', 'metro', { sky: 'Tarde tropical', road: ['QL52', 'Xa lo Ha Noi'], row: ['palm', 6, 3.4, 0.85, 1.2], ta: 0x3f6a34, tb: 0x356030, verge: 0x5a6a48,
      scatter: [['palm', 0.14, 5, 30, 1, 0.8, 1.2, 'b'], ['bush', 0.2, 5, 14, 1, 0.6, 1.1, 'b']],
      build: [[5, 22, 48, 14, 22, 12, 50, 2], [7, 76, 188, 22, 34, 30, 120, 1]], tints: [0xc8d0d8, 0x9ab0c0, 0xe6dcc0, 0xb0a898, 0xd9b890],
      susp: false, bridge: 2, tunnel: 0.8, steel: 0xd0d4d8, water: 0x6a7a5a, mon: ['vn_bitexco', 'vn_notredame', 'vn_landmark81'] }),
  ],
  alt: C('HUÉ', 'rain', 'campo', { sky: 'Lluvia de monzón sobre los arrozales', road: ['QL1A', 'Duong Le Loi'], rain: 0.7, wet: 0.95, grip: 0.88, night: 0.15, amp: 4, ridge: 6, mtn: 0.7, mtnFar: 0x8a9a94, mtnNear: 0x56705e,
    ta: 0x6fae3e, tb: 0x86b84a, verge: 0x6a7a50, row: ['palm', 8, 3.5, 0.85, 1.2],
    scatter: [['bush', 0.5, 5, 80, 1, 0.6, 1.2, 'b'], ['palm', 0.14, 8, 120, 1, 0.8, 1.25, 'b'], ['jungle', 0.12, 30, 170, 1, 0.8, 1.2, 'b']],
    build: [[27, 26, 90, 10, 16, 5, 9, 1]], tints: [0xe6d9a8, 0xd9b878, 0xb85a3a], water: 0x6a8a5a, tunnel: 0.3, bridge: 2.2, mon: ['vn_ngomon', 'vn_thienmu'] }) },
  { id: 'ID', lvl: 4, sign: ['#0a6e3a', '#ffffff'], country: 'INDONESIA', cities: [
    C('DENPASAR', 'sunset', 'costa', { sky: 'Atardecer junto al Índico', road: ['Bypass', 'Jalan Bypass Ngurah Rai'], amp: 20, ta: 0x4f8a3a, tb: 0x3f7a30, sand: 0xd9c8a0, scrub: 0x5f8a44, row: ['palm', 5, 3.4, 0.85, 1.25],
      scatter: [['palm', 0.35, 7, 100, 1, 0.8, 1.3, 'l'], ['jungle', 0.3, 12, 150, 2, 0.75, 1.2, 'l'], ['bush', 0.6, 6, 90, 2, 0.8, 1.8, 'l'], ['palm', 0.12, 8, 36, 1, 0.8, 1.2, 'r']],
      build: [[19, 30, 120, 12, 18, 6, 11, 1]], tints: [0xd98a5a, 0xe6d2ae, 0xb8a890], water: 0x2a6a8a, tunnel: 0.3, bridge: 1.2, mon: ['id_gwk', 'id_tanahlot', 'id_bentar'] }),
    C('YOGYAKARTA', 'day', 'selva', { sky: 'Mañana despejada entre volcanes', road: ['Ring Road', 'Jalan Ring Road Utara'], mtn: 1, amp: 18, ridge: 30, mtnFar: 0x9ab0c8, mtnNear: 0x4f7a58, cloudiness: 0.4,
      tints: [0xe6d9bc, 0xd9a878, 0xb8603c, 0xf0e2c8], tunnel: 0.8, bridge: 1.6, mon: ['id_borobudur', 'id_prambanan'] }),
    C('YAKARTA', 'dusk', 'metro', { sky: 'Anochecer tras la lluvia', road: ['Tol Dalam Kota', 'Jalan Jenderal Sudirman'], wet: 0.6, grip: 0.93, fogNear: 90, fogFar: 720, row: ['palm', 6, 3.4, 0.85, 1.2], ta: 0x3a5a34, tb: 0x30502e, win: 0xffc878,
      scatter: [['palm', 0.12, 5, 30, 1, 0.8, 1.2, 'b'], ['bush', 0.2, 5, 14, 1, 0.6, 1.1, 'b']],
      tints: [0xa8b0bc, 0x7a8696, 0xc8bca8, 0x9098a8], susp: false, bridge: 2.2, tunnel: 0.6, steel: 0xc8ccd0, water: 0x1a2a2a, mon: ['id_monas', 'id_istiqlal', 'id_gbk'] }),
  ],
  alt: C('SURABAYA', 'rain', 'costa', { sky: 'Aguacero tropical', road: ['Tol', 'Jalan Tol Surabaya-Gempol'], rain: 0.9, grip: 0.87, city: 0.7, lamps: true, amp: 5, ridge: 4, mtn: 0.1,
    ta: 0x4f7a3e, tb: 0x3f6a36, sand: 0x7a7a6a, scrub: 0x5a7048, row: ['palm', 8, 3.4, 0.85, 1.2], scatter: [['bush', 0.3, 5, 40, 1, 0.6, 1.2, 'l'], ['leafy', 0.1, 20, 120, 1, 0.8, 1.2, 'l']],
    build: [[6, 20, 40, 14, 22, 10, 26, 1], [11, 70, 170, 20, 32, 20, 60, 2]], tints: [0xe8e0d0, 0xc8b8a0, 0xb8563c, 0xa8b4bc], water: 0x4a5a56, steel: 0xc8ccd0, bridge: 2, tunnel: 0.3, mon: ['id_pahlawan', 'id_suramadu', 'id_surabaya'] }) },
  { id: 'CN', lvl: 5, sign: ['#0a6e3a', '#ffffff'], country: 'CHINA', cities: [
    C('SHANGHÁI', 'overcast', 'metro', { sky: 'Calima sobre el Huangpu', road: ['S20', 'Waihuan Gaosu'], fog: 0xc4c6bc, fogNear: 70, fogFar: 660, horizon: 0xcfd0c4, row: ['leafy', 6, 3.3, 0.72, 0.95],
      build: [[5, 22, 48, 14, 24, 14, 70, 2], [7, 76, 188, 22, 36, 40, 140, 1]], tints: [0xa8b4c0, 0x8090a4, 0xc0b8a8, 0x98a0ac],
      susp: false, bridge: 2.4, tunnel: 1.2, steel: 0xd0d4d8, water: 0x6a705a, mon: ['cn_perla', 'cn_lujiazui'] }),
    C("XI'AN", 'dust', 'desierto', { sky: 'Polvo de loess', road: ['G3001', "Xi'an Raocheng Gaosu"], dust: 0.45, grip: 0.94, fogNear: 80, fogFar: 660, amp: 12, ridge: 16, mtn: 0.6, city: 0.4, lamps: true,
      ta: 0xc8a86a, tb: 0xb89a5c, verge: 0xb8a070, row: ['cypress', 5, 3.5, 0.9, 1.3],
      scatter: [['bush', 0.3, 5, 70, 1, 0.6, 1.3, 'b'], ['rock', 0.1, 6, 120, 1, 0.5, 2.6, 'b'], ['cypress', 0.12, 10, 90, 1, 0.8, 1.3, 'b']],
      build: [[9, 22, 70, 14, 22, 8, 20, 1]], tints: [0x9a948a, 0xb8a888, 0x8a8478, 0xc9b490], tunnel: 0.5, bridge: 1, mon: ['cn_murallaxian', 'cn_ocas', 'cn_campana'] }),
    C('PEKÍN', 'day', 'ciudad', { sky: 'Día frío y despejado', road: ['G6', 'Badaling Gaosu'], mtn: 0.7, city: 0.8, zenith: 0x3a78c8, ta: 0x8a8a4a, tb: 0x7a7a44, row: ['upine', 6, 4.5, 0.75, 1.0],
      scatter: [['leafy', 0.14, 40, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.2, 5, 14, 1, 0.6, 1.1, 'b']],
      build: [[6, 18, 24, 20, 26, 14, 24, 1], [9, 60, 160, 24, 36, 24, 70, 2]], tints: [0xb8b4ac, 0xa85a48, 0xc8beb0, 0x8a8a8c], tunnel: 0.5, bridge: 1.6, mon: ['cn_cielo', 'cn_muralla', 'cn_tiananmen'] }),
  ],
  alt: C('GUILIN', 'rain', 'selva', { sky: 'Llovizna entre picos de caliza', road: ['G65', 'Baomao Gaosu'], rain: 0.45, wet: 0.85, grip: 0.9, night: 0.1, fog: 0xa8b4b0, fogNear: 70, fogFar: 640,
    mtn: 1, mtnFar: 0x9aaab0, mtnNear: 0x5a7a68, amp: 10, ridge: 26, ta: 0x4f8a3e, tb: 0x5f9a48, row: ['leafy', 6, 3.4, 0.75, 1.0],
    scatter: [['jungle', 0.5, 8, 170, 2, 0.75, 1.3, 'b'], ['bush', 0.7, 5, 70, 1, 0.7, 1.6, 'b'], ['rock', 0.12, 6, 100, 1, 1, 3.6, 'b']],
    tints: [0xe8e4d8, 0xc8c4b8, 0x8a8a88], water: 0x4a7a6a, bridge: 2.4, tunnel: 1.2, mon: ['cn_lijiang', 'cn_elefante', 'cn_solyluna'] }) },
  { id: 'KR', lvl: 6, sign: ['#0a6e3a', '#ffffff'], country: 'COREA DEL SUR', cities: [
    C('BUSAN', 'warm', 'costa', { sky: 'Tarde despejada en el puerto', road: ['1', 'Gyeongbu Gosokdoro'], city: 0.7, lamps: true, amp: 26, ridge: 24, row: ['upine', 7, 4.5, 0.7, 1.0],
      build: [[7, 22, 60, 14, 20, 12, 40, 2], [15, 70, 150, 20, 30, 30, 90, 2]], tints: [0xd8dce0, 0xb8c4d0, 0xe6e0d0, 0x9aa8b8],
      susp: true, steel: 0xe6e8ea, bridge: 3, tunnel: 1.4, water: 0x1f5a7a, mon: ['kr_busantower', 'kr_gwangan', 'kr_lct'] }),
    C('GYEONGJU', 'day', 'campo', { sky: 'Primavera con los cerezos en flor', road: ['7', 'Saneop-ro'], amp: 12, ridge: 14, mtn: 0.9, ta: 0x6f9a44, tb: 0x5a8a3c, row: ['cherry', 4, 3.4, 0.75, 1.05],
      scatter: [['cherry', 0.25, 8, 90, 1, 0.8, 1.2, 'b'], ['upine', 0.4, 12, 150, 2, 0.8, 1.3, 'b'], ['bush', 0.3, 5, 60, 1, 0.6, 1.3, 'b']],
      build: [[19, 24, 70, 10, 16, 5, 8, 1]], tints: [0xd9d2c0, 0x6e5240, 0xe6dcc8], tunnel: 1.2, bridge: 1, mon: ['kr_cheomseongdae', 'kr_bulguksa', 'kr_tumulos'] }),
    C('SEÚL', 'night', 'metro', { sky: 'Noche de neones sobre el asfalto mojado', road: ['88', 'Olympic-daero'], wet: 0.7, grip: 0.9, mtn: 0.7, win: 0x9fe0ff, row: ['leafy', 7, 3.3, 0.7, 0.95],
      build: [[4, 22, 46, 14, 22, 16, 64, 2], [6, 74, 188, 20, 34, 40, 130, 1]], tints: [0xa8b0c0, 0x808898, 0xb8a8b0, 0x9098b0],
      susp: false, bridge: 2.4, tunnel: 1.6, steel: 0xd8dce0, water: 0x0c1826, mon: ['kr_namsan', 'kr_gwanghwamun', 'kr_lotte'] }),
  ],
  alt: C('PYEONGCHANG', 'snow', 'alpes', { sky: 'Nevada en las montañas', road: ['50', 'Yeongdong Gosokdoro'], snow: 0.7, grip: 0.84, snowRoad: 0.45, tunnel: 2.4, bridge: 1,
    build: [[37, 30, 90, 10, 14, 5, 8, 1]], tints: [0x6e5240, 0xd9d2c0, 0x8a5a3c], mon: ['kr_alpensia', 'kr_woljeongsa'] }) },
];
