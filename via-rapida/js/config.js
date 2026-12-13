// Constantes del juego, catálogo de coches, tráfico y entornos.
import { t, tn } from './i18n.js';

export const SEG = 4;                 // metros por tramo de carretera
export const LANES = 3;
export const LANE_W = 3.6;
export const SHOULDER = 1.6;
export const ROAD_HALF = LANES * LANE_W / 2 + SHOULDER;   // 7 m
export const RAIL_OFF = 0.55;         // quitamiedos, medido desde el borde del arcén
export const STAGE_SEGS = 1000;       // 4 km por etapa
export const STAGE_LEN = STAGE_SEGS * SEG;
export const MIS_STAGES = 3;          // ciudades por misión
export const MIS_SEGS = MIS_STAGES * STAGE_SEGS;
export const BLEND_SEGS = 110;        // transición entre entornos al final de cada etapa
export const WIN_AHEAD = 224;         // tramos dibujados por delante (~900 m)
export const WIN_BACK = 6;

export const laneX = (l) => (l - (LANES - 1) / 2) * LANE_W;

// Reglas de partida (m = número de misión, de 0 a 7)
export const RULES = {
  // Tiempo total = salida + 2 controles: 242 s en la misión 1 (el utilitario de salida la acaba con ~10 % de margen)
  // y 227 s en la 8, donde hace falta un vehículo de la gama del BRISA GT o superior.
  startTime: (m) => Math.round(90 - m),           // segundos al salir
  bonusTime: (m) => Math.round(76 - m * 0.5),     // segundos al cruzar cada control
  chargeTime: 22,          // s para llenar el turbo conduciendo limpio (sin racha)
  streakTime: 25,          // s sin toques para alcanzar la carga máxima
  streakBoost: 0.8,        // +80 % de carga con racha completa
  turboMin: 0.2,           // carga mínima para activar
  hitSide: 0.3,            // turbo perdido en un roce lateral
  hitRear: 0.6,            // turbo perdido en un alcance
  hitPause: 3,             // s sin cargar tras un toque
  nearMiss: 0.05,          // carga extra por adelantamiento apurado y limpio
  coinPer100m: 0.5,        // monedas de premio por distancia al acabar
  reward: (m, first) => (first ? 200 + 60 * m : 60 + 20 * m),     // monedas por completar la misión
};

// Estrellas por misión (m = número de misión, de 0 a 7). ★ = llegar a la meta. ★★ y ★★★ piden llegar con
// segundos de sobra en el reloj (lo que marca TIEMPO al cruzar la meta) y la tercera, además, conducir limpio.
// Umbrales calibrados con el piloto automático: la ★★ pide un vehículo algo mejor que el mínimo para acabar
// la misión (o una carrera muy buena) y la ★★★ uno claramente más rápido y casi sin toques.
export const STARS = {
  spare2: (m) => 30,                 // s de sobra para ★★
  spare3: (m) => 65 - 2 * m,         // s de sobra para ★★★
  hits3: 5,                          // toques máximos para ★★★
  coins: (m, star) => (star === 3 ? 300 + 100 * m : star === 2 ? 150 + 50 * m : 0),   // premio la primera vez que se logra cada estrella
};
export const starsFor = (m, spare, hits) => (spare >= STARS.spare3(m) && hits <= STARS.hits3 ? 3 : spare >= STARS.spare2(m) ? 2 : 1);

// ───────── Carrera callejera ─────────
// Segundo modo de juego: sprint nocturno de una etapa (la ciudad final de cada país) contra `rivals` vehículos
// conducidos por el juego, con tráfico, sin bifurcación y sin límite de tiempo. m = número de ciudad (de 0 a 7).
export const RACE = {
  rivals: 5,                 // rivales en parrilla (2 columnas × 3 filas; el jugador sale en la última)
  window: 5,                 // se eligen entre los vehículos a ± este número de puestos del jugador, ordenados por prestaciones
  skill: [0.965, 1.035],     // ritmo de los rivales: velocidad respecto a la de serie, repartida entre ellos
  turbo: [0.85, 1.25],       // lo que tardan en cargar el turbo respecto al jugador sin racha (×RULES.chargeTime)
  band: 0.08,                // «goma»: hasta ±8 % de velocidad…
  bandFrom: 150, bandTo: 400,   // …entre 150 m y 400 m de distancia al jugador (afloja el de delante, aprieta el de detrás)
  grace: 40,                 // s para cruzar la meta desde que llega el primer rival; después se acaba como último
  tune: 0.1,                 // los rivales corren hasta un 10 % más si el jugador lleva su vehículo mejorado al máximo (aceleración, manejo y turbo)
  coins: [250, 150, 80, 40, 20, 0],                   // monedas por puesto…
  cityK: 0.15,                                        // …× (1 + cityK × m)
  prize: (m, pos) => Math.round((RACE.coins[pos - 1] || 0) * (1 + RACE.cityK * m)),
  podium: 3, podiumStars: 1, // estrellas al monedero por acabar entre los `podium` primeros, en cada carrera
  // Apuestas (monedas del juego): se descuentan al salir y se pagan según el puesto (multiplicador sobre lo apostado)
  bets: [0, 100, 250, 500],
  betPay: [2, 1, 0, 0, 0, 0],
  // Persecución policial: a los `heatHits` toques del jugador sale una patrulla (como mucho una a la vez)
  heatHits: 3,
  copId: 'patrulla',         // vehículo de CARS que hace de patrulla
  copSpeed: 1.08,            // velocidad punta de la patrulla respecto a la de serie del jugador (sin turbo)
  copNear: 12,               // m: con la patrulla a menos de esto…
  bustV: 0.55,               // …y el jugador por debajo de esta fracción de su velocidad punta…
  bustTime: 3,               // …durante estos segundos acumulados: DETENIDO (último, sin apuesta y con multa)
  fine: (m) => Math.round(150 * (1 + 0.15 * m)),      // multa en monedas (nunca deja el saldo por debajo de 0)
  escapeDist: 250, escapeTime: 8,                     // m de ventaja durante estos segundos seguidos: la patrulla abandona
  escape: 150,               // monedas extra por despistarla (también al cruzar la meta con ella detrás)
  copFlash: 60,              // m: por debajo, destello rojo y azul en los bordes de la pantalla
};

// MODO PRUEBAS (temporal): con true, todos los vehículos y todas las misiones están abiertos sin comprar
// ni completar nada. No modifica el progreso guardado (monedas, compras, misiones ganadas): al ponerlo en
// false vuelve la progresión normal tal como estaba. PONER EN false ANTES DE PUBLICAR.
export const TEST_UNLOCK = true;

// Pagos con dinero real: DESACTIVADOS hasta conectar una pasarela (ver README).
// Para activarlos: enabled = true y checkout = async ({ type: 'vehicle' | 'coins', id, eur }) => boolean,
// que debe devolver true SOLO cuando la pasarela haya confirmado el cobro (Google Play Billing en la
// app Android, Stripe/Paddle en la web…). Sin esa confirmación el juego no entrega nada.
export const PAYMENTS = {
  enabled: false,
  checkout: null,
  packs: [
    { id: 'p1', coins: 3000, eur: 0.99 },
    { id: 'p2', coins: 10000, eur: 2.99 },
    { id: 'p3', coins: 30000, eur: 6.99 },
    { id: 'p4', coins: 80000, eur: 14.99 },
  ],
};

// Precio de los vehículos: se ordenan de menos a más prestaciones (ver el final del catálogo) y cada puesto
// cuesta un euro más que el anterior, o su equivalente en estrellas. Las estrellas se ganan en cada misión
// completada (de 1 a 3 por carrera) y se gastan aquí; las monedas pagan las mejoras.
export const PRICE = { eur0: 0.99, eurStep: 1, stars0: 3, starStep: 1, coinsPerStar: 500 };      // coinsPerStar: monedas que se cambian por una estrella

// Mejoras de cada vehículo: hasta 5 niveles por apartado, pagados con estrellas (save.bank).
// gain = ganancia por nivel; colores: cada nivel abre un diseño más (el primero viene de serie).
export const UPG = {
  max: 5,
  parts: [['acc', 'ACELERACIÓN'], ['han', 'MANEJO'], ['brk', 'FRENO'], ['tur', 'TURBO'], ['col', 'COLORES']],
  gain: { acc: 0.06, han: 0.04, brk: 0.06, turV: 0.012, turD: 0.06 },
  // estrellas para pasar del nivel `level` al siguiente: 1, 1, 2, 2, 3 (colores: 1 por nivel), más 1 por cada 14 puestos
  // del vehículo en prestaciones (colores: por cada 20)
  cost: (def, part, level) => (part === 'col' ? 1 + Math.floor(def.rank / 20) : Math.ceil((level + 1) / 2) + Math.floor(def.rank / 14)),
};
// Prestaciones del vehículo con sus mejoras: up = { acc, han, brk, tur } (niveles de 0 a 5)
export function tuned(def, up = {}) {
  const g = UPG.gain, n = (k) => Math.min(UPG.max, Math.max(0, up[k] | 0));
  return { power: def.power * (1 + g.acc * n('acc')), lat: def.lat * (1 + g.han * n('han')), brake: def.brake * (1 + g.brk * n('brk')),
    turboVmax: def.turboVmax * (1 + g.turV * n('tur')), turboDur: def.turboDur * (1 + g.turD * n('tur')) };
}

// Secciones del garaje
export const CATS = [['car', 'COCHES'], ['bike', 'MOTOS'], ['special', 'ESPECIALES'], ['legend', 'LEYENDAS']];
// cat (opcional) en la ficha del vehículo fija la sección cuando el tipo no basta (p. ej. un sidecar va con las motos)
export const catOf = (def) => def.cat || (def.kind === 'bike' ? 'bike' : def.kind === 'car' || def.kind === 'f1' ? 'car' : 'special');

// Vehículos del jugador. kind: 'car' | 'bike' | 'f1' | 'fly' y los especiales ('kick', 'kart', 'truck', 'bus',
// 'monster', 'tank'). Velocidades en km/h, potencia en W/kg, agarre en m/s de desplazamiento lateral máximo,
// freno en m/s². El precio (eur, stars) y el puesto (rank) se calculan al final del catálogo.
// colors = diseños: [pintura, acento, techo/casco opcional]. awd = parte del agarre que conserva con mal tiempo.
// ram = cuánto aguanta un golpe sin perder velocidad ni turbo (0 nada … 1 del todo): vehículos pesados.
export const CARS = [
  {
    id: 'urbano', kind: 'car', name: 'URBANO 1.0', tag: 'Utilitario', rim: 0xe8eaed, rimStyle: 'steel',
    vmax: 215, power: 120, lat: 5.8, brake: 9.5, turboVmax: 262, turboDur: 4,
    colors: [[0xd8322a, 0xd8322a], [0xf2f2f2, 0xf2f2f2], [0x2f7fd1, 0xf2f2f2, 0xf2f2f2], [0xf4c20d, 0x14181c, 0x14181c], [0x7ac143, 0xf2f2f2, 0xf2f2f2], [0x8d99a6, 0xd8322a, 0x14181c]],
    shape: { L: 3.62, W: 1.66, H: 1.5, clear: 0.16, nose: 0.68, hood: 0.92, belt: 0.98, deck: 1.0, tail: 1.0,
      cabF: -0.46, roofF0: -0.18, roofF1: 0.72, cabR: 0.97, roofW: 0.84, wheelR: 0.29, noseW: 0.72, squareBack: true, boxy: 0.4,
      doors: 2, headl: 'round', grille: 1, lights: 'tall', exhaust: 1 },
  },
  {
    id: 'lince', kind: 'car', name: 'LINCE 16V', tag: 'Compacto deportivo', rim: 0x2a2d31, rimStyle: 'star',
    vmax: 232, power: 150, lat: 6.3, brake: 10, turboVmax: 282, turboDur: 4,
    colors: [[0xc21a1a, 0x14181c, 0x14181c], [0xf2f2f2, 0xc21a1a], [0x14181c, 0xc21a1a], [0x1565c0, 0xf2f2f2, 0xf2f2f2], [0xf2b705, 0x14181c, 0x14181c], [0x5a6570, 0x7CFFB2]],
    shape: { L: 4.1, W: 1.8, H: 1.42, clear: 0.14, nose: 0.6, hood: 0.84, belt: 0.92, deck: 0.95, tail: 0.95,
      cabF: -0.36, roofF0: -0.12, roofF1: 0.74, cabR: 0.96, roofW: 0.8, wheelR: 0.32, noseW: 0.66, squareBack: true, boxy: 0.42,
      doors: 4, headl: 'quad', grille: 1, lights: 'pair', exhaust: 2, aero: { splitter: 1, skirts: 1, roofSpoiler: 1, stripes: 'offset' } },
  },
  {
    id: 'mistral', kind: 'car', name: 'MISTRAL 2.0', tag: 'Berlina', rim: 0xdfe3e8, rimStyle: 'multi',
    vmax: 245, power: 170, lat: 6.1, brake: 10, turboVmax: 298, turboDur: 4.5,
    colors: [[0x23306a, 0x23306a], [0xb9bec4, 0xb9bec4], [0x15171a, 0x15171a], [0x7a1420, 0x7a1420, 0x14181c], [0xe9ebee, 0xe9ebee, 0x14181c], [0x1f4d3a, 0xc9a227]],
    shape: { L: 4.72, W: 1.84, H: 1.42, clear: 0.15, nose: 0.58, hood: 0.82, belt: 0.92, deck: 0.98, tail: 0.94,
      cabF: -0.34, roofF0: -0.1, roofF1: 0.4, cabR: 0.74, roofW: 0.78, wheelR: 0.33, noseW: 0.66,
      doors: 4, headl: 'slim', grille: 2, sunroof: 1, lights: 'bar', exhaust: 2 },
  },
  {
    id: 'cumbre', kind: 'car', name: 'CUMBRE 4×4', tag: 'Todoterreno · agarra con mal tiempo', rim: 0x2a2d31, rimStyle: 'star', awd: 0.6,
    vmax: 238, power: 185, lat: 6.0, brake: 10, turboVmax: 290, turboDur: 4.5,
    colors: [[0x3d4a2f, 0x14181c], [0xb5a58a, 0x14181c, 0x14181c], [0xe9ebee, 0x14181c, 0x14181c], [0x15171a, 0xd35400], [0x8f1d1d, 0x14181c, 0xe9ebee], [0x1c3f7a, 0xf2f2f2, 0xf2f2f2]],
    shape: { L: 4.72, W: 1.96, H: 1.76, clear: 0.27, nose: 0.82, hood: 1.08, belt: 1.14, deck: 1.16, tail: 1.14,
      cabF: -0.36, roofF0: -0.14, roofF1: 0.8, cabR: 0.97, roofW: 0.84, wheelR: 0.4, noseW: 0.8, squareBack: true, boxy: 0.36,
      doors: 4, headl: 'quad', grille: 2, rails: 1, lights: 'tall', exhaust: 2 },
  },
  {
    id: 'brisa', kind: 'car', name: 'BRISA GT', tag: 'Cupé ligero', rim: 0xf2f2f2, rimStyle: 'five',
    vmax: 262, power: 215, lat: 6.7, brake: 10.5, turboVmax: 322, turboDur: 4.5,
    colors: [[0x1565c0, 0xf2f2f2], [0xd9dde2, 0xc21a1a], [0xf2b705, 0x14181c], [0x14181c, 0xf2b705], [0xc21a1a, 0xc21a1a], [0x0f7a3a, 0xf2f2f2, 0x14181c], [0xf2f2f2, 0x1565c0, 0x1565c0]],
    shape: { L: 4.3, W: 1.84, H: 1.2, clear: 0.14, nose: 0.46, hood: 0.68, belt: 0.8, deck: 0.86, tail: 0.86,
      cabF: -0.3, roofF0: -0.02, roofF1: 0.34, cabR: 0.8, roofW: 0.72, wheelR: 0.34, noseW: 0.56, waist: 0.95, hip: 1.03,
      doors: 2, headl: 'slim', lights: 'bar', exhaust: 2, aero: { splitter: 1, skirts: 1, diffuser: 3, duck: 1, stripes: 'twin' } },
  },
  {
    id: 'avispa', kind: 'bike', name: 'AVISPA 650', tag: 'Moto naked · estrecha y ágil', rim: 0xf2b705, rimStyle: 'bike',
    vmax: 255, power: 290, lat: 7.4, brake: 10, turboVmax: 318, turboDur: 4,
    colors: [[0xf2b705, 0x14181c, 0x14181c], [0xc21a1a, 0xf2f2f2, 0xf2f2f2], [0x14181c, 0x7CFFB2, 0x14181c], [0x1565c0, 0xf2f2f2, 0x1565c0], [0xf2f2f2, 0xd35400, 0xd35400], [0x6a1b9a, 0xf2b705, 0xf2f2f2]],
    shape: { style: 'naked' },
  },
  {
    id: 'halcon', kind: 'car', name: 'HALCÓN RS', tag: 'Deportivo de circuito', rim: 0x2a2d31, rimStyle: 'star',
    vmax: 278, power: 255, lat: 7.2, brake: 11.5, turboVmax: 340, turboDur: 4.5,
    colors: [[0xe8e8ea, 0xc21a1a], [0x0f7a3a, 0xf2f2f2], [0xc21a1a, 0x14181c], [0x2a2f36, 0x2fd0ff], [0xf2b705, 0x14181c, 0x14181c], [0x1565c0, 0xf2b705], [0x14181c, 0x14181c]],
    shape: { L: 4.45, W: 1.9, H: 1.18, clear: 0.12, nose: 0.42, hood: 0.66, belt: 0.78, deck: 0.88, tail: 0.86,
      cabF: -0.28, roofF0: 0, roofF1: 0.3, cabR: 0.84, roofW: 0.7, wheelR: 0.345, noseW: 0.54, waist: 0.93, hip: 1.05,
      doors: 2, headl: 'slim', lights: 'bar', exhaust: 2, aero: { splitter: 2, skirts: 1, diffuser: 5, wing: 1, stripes: 'offset', vents: 1, intakes: 1 } },
  },
  {
    id: 'tormenta', kind: 'car', name: 'TORMENTA V8', tag: 'Muscle car', rim: 0x6a6f76, rimStyle: 'five',
    vmax: 290, power: 305, lat: 6.5, brake: 10.5, turboVmax: 360, turboDur: 5,
    colors: [[0x2a2d31, 0xd35400], [0xd35400, 0x14181c], [0x6a1b9a, 0xf2f2f2], [0xcfd4d9, 0x14181c], [0x8f1d1d, 0xf2f2f2, 0x14181c], [0x0b3d2e, 0xc9a227], [0x15171a, 0x15171a]],
    shape: { L: 4.9, W: 1.98, H: 1.3, clear: 0.16, nose: 0.6, hood: 0.84, belt: 0.9, deck: 0.92, tail: 0.92,
      cabF: -0.1, roofF0: 0.14, roofF1: 0.46, cabR: 0.8, roofW: 0.76, wheelR: 0.37, noseW: 0.7, waist: 0.97, hip: 1.04, boxy: 0.36,
      doors: 2, headl: 'quad', grille: 1, lights: 'triple', exhaust: 4, aero: { splitter: 1, skirts: 1, diffuser: 3, duck: 2, stripes: 'wide', shaker: 1, louvers: 1 } },
  },
  {
    id: 'aguila', kind: 'car', name: 'ÁGUILA GT', tag: 'Gran turismo', rim: 0xcfd3d8, rimStyle: 'multi',
    vmax: 300, power: 335, lat: 7.0, brake: 11.5, turboVmax: 366, turboDur: 5,
    colors: [[0x0b3d2e, 0xc9a227], [0x9aa3ad, 0x14181c], [0x7a1420, 0xe9ebee], [0x14181c, 0xc21a1a], [0x23306a, 0xe9ebee, 0x14181c], [0xe9ebee, 0x23306a, 0x14181c]],
    shape: { L: 4.8, W: 1.96, H: 1.26, clear: 0.13, nose: 0.5, hood: 0.74, belt: 0.84, deck: 0.9, tail: 0.88,
      cabF: -0.14, roofF0: 0.1, roofF1: 0.4, cabR: 0.86, roofW: 0.72, wheelR: 0.36, noseW: 0.62, waist: 0.95, hip: 1.05,
      doors: 2, headl: 'slim', grille: 1, sunroof: 1, lights: 'bar', exhaust: 4, aero: { splitter: 1, skirts: 1, diffuser: 4, duck: 1, vents: 1 } },
  },
  {
    id: 'rayo', kind: 'car', name: 'RAYO E', tag: 'Eléctrico de altas prestaciones', ev: true, rim: 0x9fb4c7, rimStyle: 'turbine', glow: true,
    vmax: 302, power: 390, lat: 7.6, brake: 12, turboVmax: 372, turboDur: 5,
    colors: [[0x9fb4c7, 0x18e0d0], [0x0b0d10, 0x18e0d0], [0xf5f5f5, 0xff3d7f], [0x23306a, 0xffd23f], [0x3a0f52, 0xb26bff], [0xd9dde2, 0x7CFFB2]],
    shape: { L: 4.75, W: 1.94, H: 1.24, clear: 0.12, nose: 0.44, hood: 0.66, belt: 0.82, deck: 0.9, tail: 0.9,
      cabF: -0.44, roofF0: -0.14, roofF1: 0.28, cabR: 0.92, roofW: 0.7, wheelR: 0.355, noseW: 0.6, waist: 0.94, hip: 1.04, roofBlack: true,
      doors: 4, headl: 'slim', lights: 'bar', exhaust: 0, aero: { splitter: 1, skirts: 1, diffuser: 4, wing: 2, fin: 1, glow: 1 } },
  },
  {
    id: 'centella', kind: 'bike', name: 'CENTELLA 1000 RR', tag: 'Superbike carenada', rim: 0xe8eaed, rimStyle: 'bike',
    vmax: 318, power: 450, lat: 7.8, brake: 11, turboVmax: 392, turboDur: 4.5,
    colors: [[0xc21a1a, 0xf2f2f2, 0xc21a1a], [0x1565c0, 0xf2b705, 0x1565c0], [0x14181c, 0xc21a1a, 0x14181c], [0xf2f2f2, 0x1565c0, 0xf2f2f2], [0x0f7a3a, 0x14181c, 0x7CFFB2], [0xd35400, 0x14181c, 0xf2f2f2]],
    shape: { style: 'sport' },
  },
  {
    id: 'ciclon', kind: 'bike', name: 'CICLÓN 125', tag: 'Escúter urbano', rim: 0xd9dde2, rimStyle: 'steel',
    vmax: 205, power: 105, lat: 7.0, brake: 9, turboVmax: 252, turboDur: 4,
    colors: [[0xe9ebee, 0xc21a1a, 0xe9ebee], [0x12c6b8, 0xf2f2f2, 0xf2f2f2], [0xf2b705, 0x14181c, 0x14181c], [0xc21a1a, 0xf2f2f2, 0x14181c], [0x14181c, 0xff3d7f, 0xff3d7f], [0x7ac143, 0xf2f2f2, 0x1565c0]],
    shape: { style: 'scooter' },
  },
  {
    id: 'trueno', kind: 'bike', name: 'TRUENO 1200', tag: 'Custom de carretera', rim: 0xcfd3d8, rimStyle: 'multi',
    vmax: 268, power: 250, lat: 6.6, brake: 10, turboVmax: 330, turboDur: 5,
    colors: [[0x7a1420, 0xc9a227, 0x14181c], [0x14181c, 0xd35400, 0x14181c], [0x23306a, 0xe9ebee, 0xe9ebee], [0x0b3d2e, 0xc9a227, 0x0b3d2e], [0xcfd4d9, 0x14181c, 0xcfd4d9], [0x5b2a86, 0x18e0d0, 0x14181c]],
    shape: { style: 'cruiser' },
  },
  {
    id: 'tandem', kind: 'bike', name: 'TÁNDEM SIDECAR', tag: 'Moto clásica con sidecar · no tumba', en: 'Classic sidecar outfit · stays flat', rim: 0xcfd3d8, rimStyle: 'multi',
    vmax: 226, power: 160, lat: 6.0, brake: 9.5, turboVmax: 278, turboDur: 5,
    colors: [[0x14181c, 0xc9a227, 0x14181c], [0x3d4a2f, 0xe9ebee, 0x3d4a2f], [0x7a1420, 0xe9ebee, 0xe9ebee], [0x23306a, 0xcfd4d9, 0x23306a], [0xe6dcc3, 0x7a1420, 0x7a1420], [0x0f5a4a, 0xf2b705, 0x14181c]],
    shape: { style: 'sidecar' },
  },
  {
    id: 'petardo', kind: 'bike', name: 'PETARDO 49', tag: 'Ciclomotor de pedales · el más lento', en: 'Pedal moped · the slowest ride', rim: 0xd9dde2, rimStyle: 'multi',
    vmax: 200, power: 96, lat: 6.8, brake: 8, turboVmax: 246, turboDur: 4,
    colors: [[0xd8322a, 0xf2f2f2, 0xf2f2f2], [0x1565c0, 0xf2b705, 0x14181c], [0xf2b705, 0x14181c, 0xf2b705], [0x0f7a3a, 0xf2f2f2, 0xf2f2f2], [0x14181c, 0xd35400, 0xd35400], [0xe9ebee, 0x12c6b8, 0x12c6b8]],
    shape: { style: 'moped' },
  },
  {
    id: 'dolce', kind: 'bike', name: 'DOLCE 150', tag: 'Escúter clásico de chapa', en: 'Classic steel-bodied scooter', rim: 0xe8eaed, rimStyle: 'steel',
    vmax: 210, power: 115, lat: 7.0, brake: 9, turboVmax: 258, turboDur: 4,
    colors: [[0x9fd4c3, 0xf2f2f2, 0xf2f2f2], [0xc21a1a, 0xf2f2f2, 0x14181c], [0xe6dcc3, 0x7a1420, 0xe6dcc3], [0x1c3f7a, 0xe9ebee, 0xe9ebee], [0xf2b705, 0x14181c, 0x14181c], [0xff7eb6, 0xf2f2f2, 0xf2f2f2]],
    shape: { style: 'classic' },
  },
  {
    id: 'cupula', kind: 'bike', name: 'CÚPULA 200', tag: 'Escúter con techo y parabrisas', en: 'Roofed scooter with windscreen', rim: 0xb9bdc2, rimStyle: 'star',
    vmax: 218, power: 135, lat: 6.8, brake: 9.5, turboVmax: 268, turboDur: 4.5,
    colors: [[0xb9bec4, 0x1565c0, 0x14181c], [0x1565c0, 0xf2f2f2, 0xf2f2f2], [0xc21a1a, 0x14181c, 0xc21a1a], [0x14181c, 0xd9f24a, 0xd9f24a], [0xe9ebee, 0xd35400, 0x14181c], [0x0f7a3a, 0xf2b705, 0xe9ebee]],
    shape: { style: 'roofed' },
  },
  {
    id: 'salto', kind: 'bike', name: 'SALTO 450 MX', tag: 'Motocross · agarra con mal tiempo', en: 'Motocross bike · grips in bad weather', rim: 0x2a2d31, rimStyle: 'multi', awd: 0.7,
    vmax: 240, power: 230, lat: 7.6, brake: 10.5, turboVmax: 296, turboDur: 4,
    colors: [[0xd35400, 0x14181c, 0xd35400], [0x1565c0, 0xf2f2f2, 0xf2f2f2], [0xc21a1a, 0xf2f2f2, 0xc21a1a], [0x0f7a3a, 0xd9f24a, 0x14181c], [0xf2b705, 0x14181c, 0xf2b705], [0xe9ebee, 0xff3d7f, 0x14181c]],
    shape: { style: 'mx' },
  },
  {
    id: 'trio', kind: 'bike', name: 'TRÍO 1800', tag: 'Trike de turismo · no tumba', en: 'Touring trike · stays flat', rim: 0xcfd3d8, rimStyle: 'multi',
    vmax: 262, power: 260, lat: 6.4, brake: 10.5, turboVmax: 322, turboDur: 5.5,
    colors: [[0x7a1420, 0xc9a227, 0x14181c], [0x15171a, 0xcfd4d9, 0x15171a], [0x23306a, 0xe9ebee, 0xe9ebee], [0xcfd4d9, 0x1565c0, 0xcfd4d9], [0x0b3d2e, 0xc9a227, 0x0b3d2e], [0xe9ebee, 0xc21a1a, 0x14181c]],
    shape: { style: 'trike' },
  },
  {
    id: 'arpon', kind: 'bike', name: 'ARPÓN 900', tag: 'Tres ruedas basculante · dos delante', en: 'Leaning three-wheeler · two up front', rim: 0x2a2d31, rimStyle: 'bike', awd: 0.35,
    vmax: 284, power: 330, lat: 7.6, brake: 11.5, turboVmax: 350, turboDur: 5,
    colors: [[0x2a2f36, 0x2fd0ff, 0x14181c], [0xc21a1a, 0x14181c, 0xc21a1a], [0xe9ebee, 0x1565c0, 0xe9ebee], [0xf2b705, 0x14181c, 0x14181c], [0x14181c, 0xd9f24a, 0xd9f24a], [0x1a2a6c, 0xff3d7f, 0xe9ebee]],
    shape: { style: 'tilt3' },
  },
  {
    id: 'forajido', kind: 'bike', name: 'FORAJIDO 1600', tag: 'Chopper de horquilla larga', en: 'Long-fork chopper', rim: 0xdfe3e8, rimStyle: 'multi',
    vmax: 276, power: 300, lat: 6.2, brake: 10, turboVmax: 340, turboDur: 5.5,
    colors: [[0x14181c, 0xd35400, 0x14181c], [0x7a1420, 0xf2b705, 0x14181c], [0x1a2a6c, 0xe9ebee, 0x1a2a6c], [0x5b2a86, 0x18e0d0, 0x14181c], [0xc9a227, 0x14181c, 0xc9a227], [0x0b3d2e, 0xe9ebee, 0xe9ebee]],
    shape: { style: 'chopper' },
  },
  {
    id: 'titan', kind: 'car', name: 'TITÁN X', tag: 'Hiperdeportivo', rim: 0xd9b65a, rimStyle: 'race',
    vmax: 328, power: 440, lat: 8.0, brake: 12.5, turboVmax: 402, turboDur: 5.5,
    colors: [[0x8a0f2e, 0x101317], [0x101317, 0xc9a227], [0xc9a227, 0x101317], [0x3b4a6b, 0xf2f2f2], [0xe9ebee, 0xc21a1a], [0x0f5a4a, 0xf2b705], [0x4a1a6b, 0x18e0d0]],
    shape: { L: 4.65, W: 2.02, H: 1.1, clear: 0.1, nose: 0.36, hood: 0.56, belt: 0.74, deck: 0.86, tail: 0.84,
      cabF: -0.4, roofF0: -0.12, roofF1: 0.2, cabR: 0.7, roofW: 0.62, wheelR: 0.355, noseW: 0.5, waist: 0.9, hip: 1.08, roofBlack: true,
      doors: 2, headl: 'slim', lights: 'bar', exhaust: 3, aero: { splitter: 2, skirts: 1, diffuser: 7, wing: 1, fin: 1, scoop: 1, louvers: 2, stripes: 'center', intakes: 1 } },
  },
  {
    id: 'flecha', kind: 'f1', name: 'FLECHA F1', tag: 'Monoplaza de competición', rim: 0x2a2d31, rimStyle: 'race',
    vmax: 345, power: 560, lat: 9.2, brake: 15, turboVmax: 420, turboDur: 5.5,
    colors: [[0xc21a1a, 0xf2f2f2, 0xc21a1a], [0x12c6b8, 0x14181c, 0x14181c], [0x1a2a6c, 0xf2b705, 0xc21a1a], [0xf47a1f, 0x2fd0ff, 0x14181c], [0xe9ebee, 0xc21a1a, 0x1565c0], [0x0f7a3a, 0xd9f24a, 0x14181c], [0x14181c, 0xff3d7f, 0x14181c]],
    shape: {},
  },
  {
    id: 'vector', kind: 'car', label: 'PROTOTIPO', name: 'VECTOR P1', tag: 'Prototipo de resistencia', en: 'Endurance prototype', rim: 0xd9dde2, rimStyle: 'race',
    vmax: 338, power: 500, lat: 8.6, brake: 13.5, turboVmax: 412, turboDur: 5.5,
    colors: [[0xe9ebee, 0xc21a1a, 0x14181c], [0x101317, 0xd9f24a], [0x1a2a6c, 0xf47a1f, 0xe9ebee], [0xc21a1a, 0xf2f2f2, 0x14181c], [0x12c6b8, 0x14181c, 0x14181c], [0xf2b705, 0x14181c, 0x14181c], [0x4a1a6b, 0x18e0d0, 0xe9ebee]],
    shape: { style: 'proto', L: 4.7, W: 2.0, H: 1.05, clear: 0.08, nose: 0.3, wheelR: 0.345 },
  },
  {
    id: 'grava', kind: 'car', label: 'RALLY', name: 'GRAVA 4×4 RALLY', tag: 'Coche de rally · agarra con mal tiempo', en: 'Rally car · grips in bad weather', rim: 0xf2f2f2, rimStyle: 'multi', awd: 0.75,
    vmax: 250, power: 240, lat: 7.0, brake: 11, turboVmax: 306, turboDur: 4.5,
    colors: [[0x1565c0, 0xf2b705], [0xe9ebee, 0xc21a1a, 0x1565c0], [0xc21a1a, 0xf2f2f2], [0x14181c, 0x7CFFB2], [0xf2b705, 0x14181c, 0x14181c], [0x0f7a3a, 0xf2f2f2, 0xf2f2f2], [0xd35400, 0x23306a, 0xe9ebee]],
    shape: { L: 4.05, W: 1.84, H: 1.42, clear: 0.2, nose: 0.66, hood: 0.88, belt: 0.96, deck: 0.98, tail: 0.98,
      cabF: -0.36, roofF0: -0.1, roofF1: 0.72, cabR: 0.95, roofW: 0.78, wheelR: 0.34, noseW: 0.7, squareBack: true, boxy: 0.4,
      doors: 2, headl: 'slim', grille: 1, lights: 'pair', exhaust: 1, flare: 0.07, lamps: 4, flaps: 1,
      aero: { splitter: 1, skirts: 1, wing: 3, scoop: 1, stripes: 'offset' } },
  },
  {
    id: 'stock', kind: 'car', label: 'STOCK CAR', name: 'TRONADOR STOCK', tag: 'Stock car de óvalo · mucha punta, poco giro', en: 'Oval stock car · big top speed, little turn-in', rim: 0xe8eaed, rimStyle: 'steel',
    vmax: 318, power: 380, lat: 6.0, brake: 9.5, turboVmax: 388, turboDur: 5.5,
    colors: [[0xc21a1a, 0xf2f2f2], [0x1565c0, 0xf2b705], [0xf2b705, 0x14181c], [0x14181c, 0xd35400], [0xe9ebee, 0x1565c0, 0xc21a1a], [0x0f7a3a, 0xf2f2f2], [0x5b2a86, 0xd9f24a]],
    shape: { L: 5.0, W: 1.98, H: 1.3, clear: 0.12, nose: 0.6, hood: 0.8, belt: 0.88, deck: 0.92, tail: 0.9,
      cabF: -0.16, roofF0: 0.06, roofF1: 0.42, cabR: 0.74, roofW: 0.74, wheelR: 0.36, noseW: 0.78, boxy: 0.36,
      doors: 2, headl: 'decal', grille: 1, lights: 'pair', exhaust: 2, num: 58, net: 1, aero: { splitter: 1, skirts: 1, lip: 1, band: 1 } },
  },
  {
    id: 'saeta', kind: 'f1', name: 'SAETA OVAL', tag: 'Monoplaza de óvalo', en: 'Oval open-wheel racer', rim: 0xd9dde2, rimStyle: 'race',
    vmax: 352, power: 520, lat: 8.4, brake: 13, turboVmax: 428, turboDur: 5.5,
    colors: [[0x1a2a6c, 0xf2f2f2, 0xc21a1a], [0xf2b705, 0x14181c, 0x14181c], [0xe9ebee, 0x12c6b8, 0x14181c], [0xc21a1a, 0xf2b705, 0xf2f2f2], [0x14181c, 0xd35400, 0xd35400], [0x0f7a3a, 0xf2f2f2, 0xf2b705], [0xff3d7f, 0x14181c, 0xe9ebee]],
    shape: { style: 'oval' },
  },
  {
    id: 'duna', kind: 'car', label: 'RAID', name: 'DUNA RAID', tag: 'Todoterreno de rally raid · aguanta los golpes', en: 'Rally-raid off-roader · shrugs off knocks', rim: 0xd9dde2, rimStyle: 'beadlock', awd: 0.85, ram: 0.25,
    vmax: 244, power: 230, lat: 6.1, brake: 10, turboVmax: 300, turboDur: 5,
    colors: [[0xb5a58a, 0xd35400, 0x14181c], [0xe9ebee, 0xc21a1a, 0x1c3f7a], [0x14181c, 0xf2b705], [0x1c3f7a, 0xf2f2f2, 0xf2f2f2], [0xd35400, 0x14181c, 0x14181c], [0x3d4a2f, 0xb5a58a], [0xc21a1a, 0xf2f2f2, 0x14181c]],
    shape: { L: 4.8, W: 2.1, H: 2.0, clear: 0.52, nose: 1.02, hood: 1.2, belt: 1.3, deck: 1.3, tail: 1.2,
      cabF: -0.36, roofF0: -0.16, roofF1: 0.22, cabR: 0.34, roofW: 0.86, wheelR: 0.46, wheelW: 0.34, noseW: 0.82, boxy: 0.34,
      doors: 2, headl: 'quad', grille: 2, lights: 'tall', exhaust: 1, bed: true, archGap: 0.08, flare: 0.05, flaps: 1, raid: 1, aero: { stripes: 'offset' } },
  },
  {
    id: 'alisio', kind: 'car', label: 'CABRIO', name: 'ALISIO CABRIO', tag: 'Descapotable biplaza', en: 'Two-seat convertible', rim: 0xdfe3e8, rimStyle: 'multi',
    vmax: 258, power: 200, lat: 6.9, brake: 10.5, turboVmax: 316, turboDur: 4.5,
    colors: [[0xc21a1a, 0xc9a07a, 0xf2f2f2], [0x0b3d2e, 0xb5895a, 0xe9ebee], [0xe9ebee, 0x8f1d1d, 0x14181c], [0x1565c0, 0xe4d9c4, 0xf2f2f2], [0x14181c, 0xc21a1a, 0xc21a1a], [0xf2b705, 0x2a2d31, 0x14181c], [0x9aa3ad, 0x7a1420, 0xe9ebee]],
    shape: { L: 4.1, W: 1.78, H: 1.3, clear: 0.13, nose: 0.48, hood: 0.7, belt: 0.8, deck: 0.82, tail: 0.8,
      cabF: -0.22, roofF0: -0.02, roofF1: 0.3, cabR: 0.5, roofW: 0.76, wheelR: 0.32, noseW: 0.6, waist: 0.97, hip: 1.02,
      doors: 2, headl: 'round', grille: 1, lights: 'pair', exhaust: 2, open: [-0.16, 0.42], trim: 1 },
  },
  {
    id: 'silueta', kind: 'car', label: 'COUPÉ', name: 'SILUETA COUPÉ', tag: 'Cupé 2+2 de capó largo', en: 'Long-bonnet 2+2 coupé', rim: 0xcfd3d8, rimStyle: 'multi',
    vmax: 284, power: 280, lat: 6.8, brake: 11, turboVmax: 348, turboDur: 5,
    colors: [[0x7a1420, 0xc9a227], [0x23306a, 0xe9ebee], [0x15171a, 0xc9a227], [0xb9bec4, 0x14181c], [0x0b3d2e, 0xc9a227, 0x14181c], [0xe9ebee, 0x7a1420, 0x14181c], [0x3a2a1e, 0xe4d9c4]],
    shape: { L: 4.78, W: 1.9, H: 1.3, clear: 0.14, nose: 0.54, hood: 0.78, belt: 0.86, deck: 0.88, tail: 0.8,
      cabF: -0.06, roofF0: 0.2, roofF1: 0.46, cabR: 0.92, roofW: 0.72, wheelR: 0.35, noseW: 0.62, waist: 0.96, hip: 1.03,
      doors: 2, headl: 'round', grille: 2, lights: 'triple', exhaust: 2, trim: 1 },
  },
  // ── leyendas: arquetipos históricos genéricos (cat: 'legend') ──
  {
    id: 'pionero', kind: 'car', cat: 'legend', label: 'ÉPOCA', name: 'PIONERO 1912', tag: 'Automóvil de los años 10 · latón, lona y mucha calma', en: 'Brass-era motor car · brass, canvas and no hurry at all', rim: 0xb08a55, rimStyle: 'wire',
    vmax: 208, power: 106, lat: 5.4, brake: 8.5, turboVmax: 254, turboDur: 5,
    colors: [[0x15171a, 0xc9a227, 0x8a7a5c], [0x7a1420, 0xc9a227, 0xe4d9c4], [0x0b3d2e, 0xc9a227, 0x14181c], [0x1a2a6c, 0xcfd3d8, 0xc2a878], [0xe4d9c4, 0xc9a227, 0x7a1420], [0xf2b705, 0x14181c, 0x14181c]],
    shape: { style: 'pionero' },
  },
  {
    id: 'gaviota', kind: 'car', cat: 'legend', label: 'CUPÉ', name: 'GAVIOTA INOX', tag: 'Cupé de acero inoxidable · puertas de ala de gaviota', en: 'Stainless-steel coupé · gullwing doors', rim: 0xb9bdc2, rimStyle: 'turbine',
    vmax: 262, power: 215, lat: 6.8, brake: 10.5, turboVmax: 322, turboDur: 4.5,
    colors: [[0x8d949b, 0x3a3e44], [0x15171a, 0xc21a1a], [0xc9a227, 0x14181c], [0x7a1420, 0xcfd3d8], [0x23306a, 0x2fd0ff], [0xe9ebee, 0xff3d7f]],
    shape: { L: 4.22, W: 1.86, H: 1.14, clear: 0.14, nose: 0.55, hood: 0.69, belt: 0.79, deck: 0.86, tail: 0.82,
      cabF: -0.34, roofF0: -0.02, roofF1: 0.3, cabR: 0.82, roofW: 0.72, wheelR: 0.31, noseW: 0.9, boxy: 0.3,
      doors: 2, headl: 'quad', grille: 1, lights: 'pair', exhaust: 2, legend: 'gaviota' },
  },
  {
    id: 'grupob', kind: 'car', cat: 'legend', label: 'RALLY B', name: 'FURIA GRUPO B', tag: 'Rally de los 80 · tracción total, agarra con mal tiempo', en: '1980s rally monster · all-wheel drive, grips in bad weather', rim: 0xf2f2f2, rimStyle: 'star', awd: 0.8,
    vmax: 272, power: 300, lat: 7.4, brake: 11.5, turboVmax: 334, turboDur: 4.5,
    colors: [[0xe9ebee, 0x12c6b8, 0xe9ebee], [0xc21a1a, 0xf2f2f2, 0xf2f2f2], [0x14181c, 0xf2b705, 0x14181c], [0x1565c0, 0xf47a1f, 0xf2f2f2], [0xf2b705, 0x5b2a86, 0xf2f2f2], [0x0f7a3a, 0xff3d7f, 0xf2f2f2]],
    shape: { L: 3.98, W: 1.66, H: 1.34, clear: 0.17, nose: 0.62, hood: 0.8, belt: 0.88, deck: 0.92, tail: 0.9,
      cabF: -0.3, roofF0: -0.06, roofF1: 0.5, cabR: 0.8, roofW: 0.8, wheelR: 0.33, wheelW: 0.3, noseW: 0.9, boxy: 0.3,
      doors: 2, headl: 'quad', grille: 1, lights: 'pair', exhaust: 1, flare: 0.08, flaps: 1, legend: 'grupob',
      aero: { splitter: 1, intakes: 1, vents: 1, stripes: 'center' } },
  },
  {
    id: 'plata', kind: 'f1', cat: 'legend', label: 'GRAN PREMIO', name: 'BALA DE PLATA', tag: 'Gran premio de los años 50 · motor delantero y ruedas finas', en: '1950s grand prix racer · front engine and skinny tyres', rim: 0xd9dde2, rimStyle: 'wire',
    vmax: 300, power: 360, lat: 7.4, brake: 10.5, turboVmax: 366, turboDur: 5,
    colors: [[0xc3c8ce, 0xf2f2f2, 0x8f1d1d], [0x8f1d1d, 0xf2f2f2, 0xf2f2f2], [0x0b3d2e, 0xf2d21a, 0xe9ebee], [0x1c3f7a, 0xf2f2f2, 0x14181c], [0xf2d21a, 0xf2f2f2, 0x14181c], [0x15171a, 0xc9a227, 0xc9a227]],
    shape: { style: 'plata' },
  },
  {
    id: 'recluta', kind: 'car', cat: 'legend', label: 'MILITAR', name: 'RECLUTA 4×4', tag: 'Todoterreno militar de los 40 · agarra y aguanta', en: '1940s army 4×4 · grips and shrugs off knocks', rim: 0x4b5a32, rimStyle: 'steel', awd: 0.9, ram: 0.2,
    vmax: 226, power: 150, lat: 5.8, brake: 9.5, turboVmax: 278, turboDur: 5,
    colors: [[0x4b5a32, 0xe9ebee, 0x6b6444], [0xc2a878, 0x14181c, 0x8a7a5c], [0x5a6570, 0xf2b705, 0x2a2d31], [0x2e4a36, 0xf2f2f2, 0xc2a878], [0xe4e7ea, 0x1565c0, 0x5a6570], [0xc21a1a, 0xf2f2f2, 0x14181c]],
    shape: { style: 'recluta' },
  },
  {
    id: 'burbuja', kind: 'car', cat: 'legend', label: 'MICROCOCHE', name: 'BURBUJA 250', tag: 'Microcoche burbuja de los 50 · se entra por delante', en: '1950s bubble car · you climb in through the front', rim: 0xe8eaed, rimStyle: 'steel',
    vmax: 206, power: 104, lat: 6.4, brake: 9, turboVmax: 252, turboDur: 4,
    colors: [[0xd8322a, 0xf2f2f2, 0xf2ead8], [0x7ec8e3, 0xf2f2f2, 0xf2f2f2], [0xf4c20d, 0x14181c, 0xf2f2f2], [0x9bd3ae, 0xf2f2f2, 0xf2ead8], [0xff7eb6, 0xf2f2f2, 0xf2f2f2], [0x14181c, 0xc21a1a, 0xc9a227]],
    shape: { style: 'burbuja' },
  },
  {
    id: 'aero', kind: 'fly', name: 'AERO X', tag: 'Coche volador · no pisa el asfalto', ev: true, glow: true, awd: 1,
    vmax: 370, power: 620, lat: 9.0, brake: 13, turboVmax: 455, turboDur: 6,
    colors: [[0xe9ebee, 0x2fd0ff, 0x14181c], [0x14181c, 0x18e0d0, 0x14181c], [0xc21a1a, 0xffb347, 0x14181c], [0x23306a, 0x7CFFB2, 0xe9ebee], [0xc9a227, 0xff3d7f, 0x14181c], [0x5b2a86, 0xb26bff, 0xe9ebee]],
    shape: { L: 4.9, W: 2.24, H: 1.16, hover: 0.5 },
  },
  {
    id: 'ultimo', kind: 'car', label: 'FÚNEBRE', cat: 'special', name: 'ÚLTIMO VIAJE', tag: 'Coche fúnebre · lento y solemne', en: 'Hearse · slow and solemn', rim: 0xcfd3d8, rimStyle: 'steel', ram: 0.3,
    vmax: 222, power: 125, lat: 5.4, brake: 9, turboVmax: 272, turboDur: 5,
    colors: [[0x0d0e10, 0xe4d9c4], [0x0d0e10, 0x6a3fa0], [0x1a2238, 0xc9a227], [0x3a0d14, 0xe4d9c4], [0x2a2d31, 0xe9ebee], [0xe4e7ea, 0x8d99a6, 0xe4e7ea], [0x15171a, 0x8f1d1d, 0x2a2d31]],
    shape: { L: 5.7, W: 1.96, H: 1.68, clear: 0.16, nose: 0.66, hood: 0.9, belt: 0.98, deck: 1.0, tail: 0.98,
      cabF: -0.42, roofF0: -0.16, roofF1: 0.9, cabR: 0.975, roofW: 0.84, wheelR: 0.35, noseW: 0.74, squareBack: true, boxy: 0.38,
      doors: 2, headl: 'quad', grille: 2, lights: 'tall', exhaust: 1, trim: 1, hearse: 1 },
  },
  {
    id: 'chispa', kind: 'kick', name: 'CHISPA E', tag: 'Patinete eléctrico · cabe en cualquier hueco', ev: true, rim: 0x2a2d31, rimStyle: 'turbine',
    vmax: 212, power: 130, lat: 8.2, brake: 9, turboVmax: 262, turboDur: 4,
    colors: [[0xe9ebee, 0x18e0d0, 0x14181c], [0x14181c, 0xff3d7f, 0xff3d7f], [0x2fd0ff, 0xf2f2f2, 0xf2f2f2], [0xf2b705, 0x14181c, 0xf2b705], [0xc21a1a, 0xf2f2f2, 0x14181c], [0x5b2a86, 0xb26bff, 0xe9ebee]],
    shape: {},
  },
  {
    id: 'mosquito', kind: 'kart', name: 'MOSQUITO 125', tag: 'Kart de competición', rim: 0xd9dde2, rimStyle: 'race',
    vmax: 236, power: 210, lat: 8.8, brake: 12, turboVmax: 290, turboDur: 4,
    colors: [[0xc21a1a, 0xf2f2f2, 0xf2f2f2], [0x1565c0, 0xf2b705, 0xf2b705], [0x14181c, 0x7CFFB2, 0x14181c], [0xf2b705, 0x14181c, 0xc21a1a], [0xe9ebee, 0xd35400, 0x1565c0], [0x0f7a3a, 0xd9f24a, 0xe9ebee]],
    shape: {},
  },
  {
    id: 'coloso', kind: 'truck', name: 'COLOSO 480', tag: 'Camión · aparta el tráfico', rim: 0xd9dde2, rimStyle: 'truck', ram: 0.6,
    vmax: 238, power: 150, lat: 5.3, brake: 8.5, turboVmax: 292, turboDur: 5.5,
    colors: [[0xc21a1a, 0xf2f2f2, 0xe9ebee], [0x1c3f7a, 0xf2b705, 0xe9ebee], [0xe9ebee, 0xc21a1a, 0x23306a], [0x14181c, 0xd35400, 0x2a2d31], [0x0f7a3a, 0xf2f2f2, 0xcfd4d9], [0xf2b705, 0x14181c, 0xf2b705]],
    shape: { L: 8.0, W: 2.5, H: 3.4 },
  },
  {
    id: 'linea', kind: 'bus', name: 'LÍNEA 27', tag: 'Autobús urbano', rim: 0xb9bdc2, rimStyle: 'truck', ram: 0.7,
    vmax: 228, power: 135, lat: 5.2, brake: 8.5, turboVmax: 280, turboDur: 5.5,
    colors: [[0xc21a1a, 0xf2f2f2, 0xe9ebee], [0x1565c0, 0xf2b705, 0xe9ebee], [0x0f7a3a, 0xd9f24a, 0xe9ebee], [0xf2b705, 0x14181c, 0x14181c], [0xe9ebee, 0x12c6b8, 0x12c6b8], [0x5b2a86, 0xff3d7f, 0x14181c]],
    shape: { L: 10.5, W: 2.55, H: 3.0 },
  },
  {
    id: 'goliat', kind: 'monster', name: 'GOLIAT', tag: 'Monster truck · agarra con mal tiempo', rim: 0xcfd3d8, rimStyle: 'beadlock', awd: 0.8, ram: 0.5,
    vmax: 256, power: 270, lat: 6.2, brake: 10, turboVmax: 316, turboDur: 5,
    colors: [[0x1565c0, 0xf2b705], [0xc21a1a, 0xf2f2f2, 0x14181c], [0x14181c, 0x7CFFB2], [0xf2b705, 0xc21a1a, 0x14181c], [0x6a1b9a, 0xd9f24a], [0xe9ebee, 0xd35400, 0x14181c]],
    shape: { L: 5.3, W: 1.92, H: 1.84, clear: 0.3, nose: 0.96, hood: 1.12, belt: 1.18, deck: 1.2, tail: 1.18,
      cabF: -0.24, roofF0: -0.11, roofF1: 0.2, cabR: 0.26, roofW: 0.86, wheelR: 0.5, noseW: 0.84, boxy: 0.34,
      doors: 2, headl: 'quad', grille: 2, lights: 'tall', exhaust: 2, bed: true, lift: 1.0, bigR: 0.8, aero: { stripes: 'twin' } },
  },
  {
    id: 'acorazado', kind: 'tank', name: 'ACORAZADO', tag: 'Tanque · nada lo frena', rim: 0x3a3d42, rimStyle: 'steel', awd: 1, ram: 1,
    vmax: 232, power: 300, lat: 5.0, brake: 12, turboVmax: 286, turboDur: 6,
    colors: [[0x4b5a32, 0xe9ebee, 0x3f4c2a], [0xc2a878, 0x14181c, 0xa98f62], [0xe4e7ea, 0xc21a1a, 0xcfd4d9], [0x6a7079, 0xf2b705, 0x4a4f57], [0x15171a, 0xd35400], [0xff7eb6, 0xf2f2f2, 0xff4f9a]],
    shape: {},
  },
  {
    id: 'tuktuk', kind: 'tuktuk', name: 'TUK-TUK 200', tag: 'Motocarro de tres ruedas', en: 'Three-wheeled auto rickshaw', rim: 0xd9dde2, rimStyle: 'steel',
    vmax: 208, power: 110, lat: 5.6, brake: 8.5, turboVmax: 254, turboDur: 4.5,
    colors: [[0x0f7a3a, 0xf2b705, 0xf2b705], [0x14181c, 0xf2b705, 0xf2b705], [0x1565c0, 0xf2f2f2, 0xf2f2f2], [0xc21a1a, 0xe6dcc3, 0xe6dcc3], [0xf2b705, 0x14181c, 0x2a2d31], [0xff7eb6, 0x12c6b8, 0x12c6b8]],
    shape: {},
  },
  {
    id: 'mastodonte', kind: 'truck', name: 'MASTODONTE 750', tag: 'Tráiler de tres ejes · arrolla el tráfico', en: 'Three-axle semi truck · ploughs through traffic', rim: 0xd9dde2, rimStyle: 'truck', ram: 0.85,
    vmax: 246, power: 190, lat: 5.0, brake: 8.5, turboVmax: 302, turboDur: 6,
    colors: [[0x1c3f7a, 0xcfd4d9, 0xe9ebee], [0xc21a1a, 0xf2b705, 0xe9ebee], [0x14181c, 0xd35400, 0x2a2d31], [0xe9ebee, 0x1565c0, 0xcfd4d9], [0x0b3d2e, 0xc9a227, 0xe6dcc3], [0x5b2a86, 0xd9f24a, 0x14181c]],
    shape: { semi: true, L: 13.6, W: 2.55, H: 4.0 },
  },
  {
    id: 'patrulla', kind: 'car', label: 'POLICÍA', cat: 'special', name: 'CENTINELA V6', tag: 'Coche patrulla · rápido, con puente de luces', en: 'Patrol car · fast, with a flashing light bar', rim: 0x2a2d31, rimStyle: 'steel', ram: 0.15,
    vmax: 270, power: 260, lat: 7.0, brake: 11, turboVmax: 330, turboDur: 4.5,
    colors: [[0xf2f2f2, 0x1565c0, 0xf2f2f2], [0x14181c, 0xf2f2f2, 0xf2f2f2], [0x1c3f7a, 0xf2d21a, 0x1c3f7a], [0xb9bec4, 0x14181c, 0x14181c], [0xf2f2f2, 0x0f7a3a, 0x0f7a3a], [0x23262b, 0xd9f24a, 0x23262b]],
    shape: { L: 4.82, W: 1.88, H: 1.45, clear: 0.15, nose: 0.6, hood: 0.84, belt: 0.93, deck: 0.98, tail: 0.95,
      cabF: -0.32, roofF0: -0.08, roofF1: 0.42, cabR: 0.76, roofW: 0.78, wheelR: 0.34, noseW: 0.68,
      doors: 4, headl: 'quad', grille: 2, lights: 'bar', exhaust: 2, service: 'police' },
  },
  {
    id: 'taxi', kind: 'car', label: 'TAXI', cat: 'special', name: 'TAXI LIBRE', tag: 'Taxi · berlina con rótulo luminoso', en: 'Taxi · saloon with a lit roof sign', rim: 0xcfd3d8, rimStyle: 'steel',
    vmax: 240, power: 160, lat: 6.0, brake: 10, turboVmax: 292, turboDur: 4.5,
    colors: [[0xf4c20d, 0x14181c, 0xf4c20d], [0x14181c, 0xf4c20d, 0x14181c], [0xf2f2f2, 0xc21a1a, 0xf2f2f2], [0xe6dcc3, 0x14181c, 0xe6dcc3], [0xf2f2f2, 0x0f7a3a, 0x0f7a3a], [0x12c6b8, 0xf2f2f2, 0xf2f2f2]],
    shape: { L: 4.6, W: 1.82, H: 1.48, clear: 0.15, nose: 0.6, hood: 0.84, belt: 0.94, deck: 1.0, tail: 0.96,
      cabF: -0.36, roofF0: -0.12, roofF1: 0.44, cabR: 0.78, roofW: 0.8, wheelR: 0.32, noseW: 0.68,
      doors: 4, headl: 'slim', grille: 1, lights: 'pair', exhaust: 1, service: 'taxi' },
  },
  {
    id: 'bomberos', kind: 'truck', label: 'BOMBEROS', name: 'BRIGADA 7', tag: 'Autobomba con escalera · pesada, aparta el tráfico', en: 'Fire engine with ladder · heavy, shoves traffic aside', rim: 0xd9dde2, rimStyle: 'truck', ram: 0.75,
    vmax: 240, power: 200, lat: 5.2, brake: 8.8, turboVmax: 294, turboDur: 5.5,
    colors: [[0xc21a1a, 0xf2d21a, 0xf2f2f2], [0xc21a1a, 0xf2f2f2, 0xc21a1a], [0xd9f24a, 0xc21a1a, 0xf2f2f2], [0xf2f2f2, 0xc21a1a, 0xc21a1a], [0x7a1420, 0xc9a227, 0x14181c], [0xf2b705, 0xc21a1a, 0x14181c]],
    shape: { style: 'bomberos', L: 8.2, W: 2.5, H: 3.1 },
  },
  {
    id: 'ambulancia', kind: 'truck', label: 'AMBULANCIA', name: 'AUXILIO UVI', tag: 'Ambulancia · furgón de caja alta', en: 'Ambulance · high-roof box van', rim: 0xd9dde2, rimStyle: 'steel', ram: 0.35,
    vmax: 236, power: 180, lat: 5.7, brake: 9.5, turboVmax: 288, turboDur: 5,
    colors: [[0xf2f2f2, 0x0f8a4a, 0xf2d21a], [0xf2d21a, 0x0f8a4a, 0xf2f2f2], [0xf2f2f2, 0xff6a00, 0xf2f2f2], [0xf2f2f2, 0x1565c0, 0xf2d21a], [0xc21a1a, 0xf2f2f2, 0xf2d21a], [0x14181c, 0xd9f24a, 0x2a2d31]],
    shape: { style: 'ambulancia', L: 5.9, W: 2.1, H: 2.7 },
  },
  {
    id: 'trenecito', kind: 'bus', label: 'TRENECITO', name: 'TREN PLAYERO', tag: 'Trenecito turístico · lento y muy largo', en: 'Seaside road train · slow and very long', rim: 0xc21a1a, rimStyle: 'steel', ram: 0.4,
    vmax: 202, power: 100, lat: 5.2, brake: 8.5, turboVmax: 248, turboDur: 5,
    colors: [[0xc21a1a, 0xf2b705, 0xf2f2f2], [0x1565c0, 0xf2b705, 0xf2f2f2], [0x0f7a3a, 0xc21a1a, 0xf2e6c8], [0xf2f2f2, 0x12c6b8, 0x12c6b8], [0xf2b705, 0x1565c0, 0xf2f2f2], [0xff7eb6, 0x12c6b8, 0xf2f2f2]],
    shape: { style: 'trenecito', L: 10, W: 1.7, H: 2.3 },
  },
  {
    id: 'reactor', kind: 'car', cat: 'legend', label: 'REACTOR', name: 'ESTAMPIDO JET', tag: 'Coche de récord a reacción · el más rápido; gira y frena poco', en: 'Jet-powered record car · the fastest; slow to turn and stop', rim: 0xcfd3d8, rimStyle: 'turbine',
    vmax: 395, power: 700, lat: 7.1, brake: 9.6, turboVmax: 485, turboDur: 6,
    colors: [[0xd9dde2, 0xd35400, 0x14181c], [0x14181c, 0xf2b705, 0x2a2d31], [0x1565c0, 0xf2f2f2, 0xf2f2f2], [0xc21a1a, 0xf2f2f2, 0x14181c], [0xf2b705, 0x14181c, 0x14181c], [0x0f7a3a, 0xd9f24a, 0xe9ebee]],
    shape: { style: 'reactor', L: 9.6 },
  },
  {
    id: 'comando', kind: 'car', cat: 'legend', label: 'FURGONETA', name: 'COMANDO V8', tag: 'Furgoneta de los 80 · alerón, defensa y franja de color', en: "'80s van · roof spoiler, bull bar and a colour stripe", rim: 0xcfd3d8, rimStyle: 'steel', ram: 0.35,
    vmax: 244, power: 190, lat: 5.9, brake: 9.5, turboVmax: 298, turboDur: 5,
    colors: [[0x16233f, 0xf2a20c], [0x15171a, 0x12c6b8], [0x4a1218, 0xe6dcc3], [0x2f3a24, 0xd35400], [0x23262b, 0xd9f24a], [0xe4e7ea, 0x1565c0]],
    shape: { style: 'comando', L: 5.2, W: 2.02 },
  },
  {
    id: 'espectro', kind: 'car', cat: 'legend', label: 'AMBULANCIA 59', name: 'SIRENA 59', tag: 'Ambulancia familiar de los 50 · aletas, cromados y balizas azules', en: "'50s ambulance wagon · tail fins, chrome and blue beacons", rim: 0xe8eaed, rimStyle: 'steel', ram: 0.3,
    vmax: 238, power: 175, lat: 5.6, brake: 9.2, turboVmax: 292, turboDur: 5,
    colors: [[0xf2f2f2, 0x0f8f8a, 0xf2f2f2], [0xa7d8c9, 0xf2f2f2, 0xf2f2f2], [0xf3dfa2, 0x14181c, 0xf2f2f2], [0x8fb8de, 0x23306a, 0xf2f2f2], [0xf4b6c2, 0xf2f2f2, 0xf2f2f2], [0x15171a, 0xc9a227, 0xe6dcc3]],
    shape: { style: 'espectro', L: 6.4, W: 2.04 },
  },
  {
    id: 'selene', kind: 'car', cat: 'legend', label: 'LUNAR', name: 'SELENE ROVER', tag: 'Vehículo lunar · lento, pero agarra en cualquier suelo', en: 'Moon rover · slow, but grips on any surface', ev: true, rim: 0xd9dde2, rimStyle: 'beadlock', awd: 1,
    vmax: 208, power: 112, lat: 6.6, brake: 9.5, turboVmax: 256, turboDur: 4.5,
    colors: [[0xdfe3e6, 0xd9a520, 0xf2f2f2], [0x2a2d31, 0xd9a520, 0xe9ebee], [0xc9c2b2, 0xd35400, 0xf2f2f2], [0xe9ebee, 0x2fd0ff, 0x23306a], [0x8d99a6, 0xc21a1a, 0xf2b705], [0x14181c, 0x7CFFB2, 0xe9ebee]],
    shape: { style: 'selene' },
  },
  {
    id: 'neon', kind: 'bike', cat: 'legend', label: 'NEÓN', name: 'FULGOR NEÓN', tag: 'Moto futurista de neón · baja, larga y luminosa', en: 'Futuristic neon bike · low, long and glowing', ev: true, glow: true, rim: 0x2a2d31, rimStyle: 'bike',
    vmax: 325, power: 470, lat: 7.9, brake: 11.5, turboVmax: 400, turboDur: 4.5,
    colors: [[0x1a1d24, 0x9dff3a, 0x1a1d24], [0xe9ebee, 0xff3d7f, 0xe9ebee], [0x14181c, 0xffd23f, 0x14181c], [0x23104a, 0xb26bff, 0x23104a], [0x0b2a2a, 0x7CFFB2, 0x0b2a2a], [0xcfd4d9, 0x2f6bff, 0x14181c]],
    shape: { style: 'neon' },
  },
];

// Puesto y precio de cada vehículo: el de salida es gratis y el resto, de menos a más prestaciones
export const STARTER = 'urbano';
const carScore = (c) => c.vmax + c.turboVmax * 0.5 + c.power * 0.15 + c.lat * 12 + c.brake * 3 + (c.ram || 0) * 30 + (c.awd || 0) * 15;
for (const c of CARS) { c.rank = 0; c.eur = 0; c.stars = 0; c.score = carScore(c); }      // score: prestaciones (ordena también a los rivales de la carrera callejera)
CARS.filter((c) => c.id !== STARTER).sort((a, b) => carScore(a) - carScore(b)).forEach((c, n) => {
  c.rank = n + 1; c.eur = Math.round((PRICE.eur0 + PRICE.eurStep * n) * 100) / 100; c.stars = PRICE.stars0 + PRICE.starStep * n;
});

// Tráfico. speed = [mín, máx] km/h por carril (0 = izquierdo, el rápido).
export const TRAFFIC_TYPES = [
  { id: 'sedan', w: 3, shape: { L: 4.6, W: 1.82, H: 1.44, clear: 0.17, nose: 0.6, hood: 0.84, belt: 0.92, deck: 0.98, tail: 0.94,
      cabF: -0.34, roofF0: -0.1, roofF1: 0.42, cabR: 0.72, roofW: 0.78, wheelR: 0.32, lights: 'pair', exhaust: 1 } },
  { id: 'hatch', w: 3, shape: { L: 4.05, W: 1.76, H: 1.48, clear: 0.17, nose: 0.62, hood: 0.86, belt: 0.94, deck: 0.96, tail: 0.96,
      cabF: -0.38, roofF0: -0.14, roofF1: 0.78, cabR: 0.97, roofW: 0.8, wheelR: 0.31, lights: 'pair', exhaust: 1, squareBack: true } },
  { id: 'suv', w: 3, shape: { L: 4.7, W: 1.92, H: 1.72, clear: 0.24, nose: 0.78, hood: 1.04, belt: 1.1, deck: 1.12, tail: 1.1,
      cabF: -0.36, roofF0: -0.14, roofF1: 0.8, cabR: 0.97, roofW: 0.82, wheelR: 0.38, lights: 'pair', exhaust: 1, squareBack: true, boxy: 0.38 } },
  { id: 'van', w: 1.5, shape: { L: 5.3, W: 2.0, H: 2.25, clear: 0.24, nose: 0.9, hood: 1.15, belt: 1.25, deck: 1.3, tail: 1.3,
      cabF: -0.72, roofF0: -0.5, roofF1: 0.9, cabR: 0.985, roofW: 0.9, wheelR: 0.36, lights: 'tall', exhaust: 0, squareBack: true, boxy: 0.3, panel: true } },
  { id: 'truck', w: 1.3, truck: true, shape: { L: 9.2, W: 2.5, H: 3.5 } },
];

export const TRAFFIC_COLORS = [0xe9ebee, 0xb9bec4, 0x15171a, 0x4a4f57, 0x8f1d1d, 0x1c3f7a, 0x1f4d3a, 0xb5a58a, 0x6d7c8a, 0xf0f0ee];

export const LANE_SPEED = [[124, 148], [102, 124], [82, 102]];

// ───────── Misiones: cada una es un país y cada etapa, una de sus ciudades ─────────
// Colores en sRGB. El sol se indica con elevación y acimut (grados) respecto a la
// dirección general de la carretera.
// scatter: [tipo, probabilidad por lado y tramo, distMín, distMáx, potencia, escalaMín, escalaMáx, lados]
// row: [tipo, cada N tramos, distancia al borde, escalaMín, escalaMáx]
// build: [cada N tramos, distMín, distMáx, anchoMín, anchoMáx, altoMín, altoMáx, potencia de altura]
// mon: monumentos de la ciudad (ver monuments.js)
const BASE = {
  kind: 'land', fogFar: 864, rain: 0, snow: 0, dust: 0, wet: 0, grip: 1, snowRoad: 0,
  water: 0x1f5566, steel: 0x8a9096, win: 0xffc070, verge: 0x8a8478,
  tunnel: 1, bridge: 1, susp: false, lamps: false, row: null, scatter: [], build: [], tints: [0xb9bcc2], mon: [],
  amp: 10, ridge: 10, night: 0, stars: 0, mtn: 0, city: 0, exposure: 1, lmAz: 0.2,
};

// Cielo, luz y tiempo que hace
const SKY = {
  sunset: { sky: 'Atardecer', zenith: 0x2c68ad, horizon: 0xffcf9e, ground: 0x4a4038, cloud: 0xffe2c4, cloudShade: 0xd08f7a, cloudiness: 0.42,
    sunEl: 13, sunAz: -24, sunColor: 0xffd29a, sunI: 2.7, hemiSky: 0xbfd5ff, hemiGround: 0x8a7558, hemiI: 1.25,
    fog: 0xf6cfa6, fogNear: 180, mtnFar: 0xd9a98e, mtnNear: 0x8a7a78 },
  day: { sky: 'Día despejado', zenith: 0x3f7fd0, horizon: 0xd4e4f2, ground: 0x3a4032, cloud: 0xffffff, cloudShade: 0xb9c6d6, cloudiness: 0.55,
    sunEl: 42, sunAz: -32, sunColor: 0xfff6e6, sunI: 3.1, hemiSky: 0xcfe2ff, hemiGround: 0x7a8060, hemiI: 1.35,
    fog: 0xcfe0ee, fogNear: 230, mtnFar: 0xa9c2dc, mtnNear: 0x7f96a6 },
  warm: { sky: 'Tarde cálida', zenith: 0x3b6fc0, horizon: 0xf5d9b0, ground: 0x4a4030, cloud: 0xfff0dc, cloudShade: 0xd9b090, cloudiness: 0.32,
    sunEl: 27, sunAz: 38, sunColor: 0xffdcaa, sunI: 3.0, hemiSky: 0xc8dcff, hemiGround: 0x8a7a50, hemiI: 1.3,
    fog: 0xf0d8b8, fogNear: 200, mtnFar: 0xcdb9a8, mtnNear: 0x8f8a78 },
  noon: { sky: 'Sol de mediodía', zenith: 0x2f7fe0, horizon: 0xf2e6c8, ground: 0x8a6a40, cloud: 0xffffff, cloudShade: 0xd9c9a8, cloudiness: 0.12,
    sunEl: 66, sunAz: 15, sunColor: 0xfff4d8, sunI: 3.4, hemiSky: 0xd9e6ff, hemiGround: 0xb0905a, hemiI: 1.35,
    fog: 0xecdcb8, fogNear: 220, mtnFar: 0xd9c096, mtnNear: 0xb0905e },
  overcast: { sky: 'Cielo cubierto', zenith: 0x8a97a6, horizon: 0xc4ccd4, ground: 0x4a4e50, cloud: 0xdfe4ea, cloudShade: 0x8a929c, cloudiness: 0.95,
    sunEl: 40, sunAz: 25, sunColor: 0xf0f2f6, sunI: 1.2, hemiSky: 0xd4dce6, hemiGround: 0x7a7e78, hemiI: 1.45,
    fog: 0xbfc8d0, fogNear: 140, fogFar: 760, mtnFar: 0x9aa6b2, mtnNear: 0x6f7a84 },
  fog: { sky: 'Niebla', zenith: 0xaab4bc, horizon: 0xd9dee2, ground: 0x6a6e70, cloud: 0xe6eaee, cloudShade: 0xaab2ba, cloudiness: 1,
    sunEl: 30, sunAz: -15, sunColor: 0xfff4e4, sunI: 0.9, hemiSky: 0xe0e6ec, hemiGround: 0x8a8e8a, hemiI: 1.5,
    fog: 0xd0d6da, fogNear: 22, fogFar: 330, mtnFar: 0xc4ccd2, mtnNear: 0xa0a8b0, wet: 0.35, grip: 0.94 },
  snow: { sky: 'Nevada', zenith: 0x8fa3b8, horizon: 0xdfe6ee, ground: 0x9aa4b0, cloud: 0xf2f4f7, cloudShade: 0xb4bcc8, cloudiness: 0.88,
    sunEl: 24, sunAz: 20, sunColor: 0xfff0e0, sunI: 1.5, hemiSky: 0xe4ecf8, hemiGround: 0xc4ccd8, hemiI: 1.5,
    fog: 0xdde4ec, fogNear: 80, fogFar: 640, mtnFar: 0xeef2f6, mtnNear: 0xa3b0c0,
    snow: 0.9, wet: 0.25, grip: 0.8, snowRoad: 0.55, night: 0.12 },
  rain: { sky: 'Lluvia', zenith: 0x5a636e, horizon: 0x9aa3ab, ground: 0x3a3e42, cloud: 0x8c949c, cloudShade: 0x565d66, cloudiness: 1.0,
    sunEl: 35, sunAz: -20, sunColor: 0xdfe6f0, sunI: 0.7, hemiSky: 0xb8c2cc, hemiGround: 0x6a6e70, hemiI: 1.3,
    fog: 0x99a2aa, fogNear: 70, fogFar: 620, mtnFar: 0x7f8890, mtnNear: 0x59616a, night: 0.3, rain: 1, wet: 1, grip: 0.86 },
  dust: { sky: 'Tormenta de arena', zenith: 0xb89a66, horizon: 0xe0b878, ground: 0x6a4a2a, cloud: 0xd9b27a, cloudShade: 0xa9824e, cloudiness: 0.55,
    sunEl: 19, sunAz: 10, sunColor: 0xffc27a, sunI: 2.0, hemiSky: 0xe8cfa0, hemiGround: 0x9a7a4a, hemiI: 1.25,
    fog: 0xd9b077, fogNear: 45, fogFar: 540, mtnFar: 0xd0a468, mtnNear: 0xb0844c, dust: 1, grip: 0.9 },
  dusk: { sky: 'Anochecer', zenith: 0x141c48, horizon: 0xe8865a, ground: 0x1c1822, cloud: 0xd08a70, cloudShade: 0x3a2a4a, cloudiness: 0.4,
    sunEl: 4, sunAz: -22, sunColor: 0xff9a66, sunI: 1.0, hemiSky: 0x8088c8, hemiGround: 0x4a3c44, hemiI: 1.1,
    fog: 0x6e4c66, fogNear: 150, exposure: 1.05, night: 0.8, stars: 0.5, mtnFar: 0x6a4a72, mtnNear: 0x2c2442 },
  night: { sky: 'Noche', zenith: 0x04060d, horizon: 0x1b2242, ground: 0x08090d, cloud: 0x2a3050, cloudShade: 0x0c0f1c, cloudiness: 0.3,
    sunEl: 38, sunAz: -40, sunColor: 0xa8b8ff, sunI: 0.5, hemiSky: 0x39456e, hemiGround: 0x2a2620, hemiI: 0.95,
    fog: 0x161c36, fogNear: 110, exposure: 1.05, night: 1, stars: 1, mtnFar: 0x1a2040, mtnNear: 0x10142a },
  nightRain: { sky: 'Lluvia nocturna', zenith: 0x0a0a14, horizon: 0x2c2040, ground: 0x0a090e, cloud: 0x3a2f4a, cloudShade: 0x14101c, cloudiness: 0.85,
    sunEl: 40, sunAz: 30, sunColor: 0xb0a8ff, sunI: 0.35, hemiSky: 0x5a4a7a, hemiGround: 0x2a2430, hemiI: 1.0,
    fog: 0x241a36, fogNear: 80, fogFar: 700, exposure: 1.05, night: 1, mtnFar: 0x2a2040, mtnNear: 0x161224, rain: 0.8, wet: 1, grip: 0.86 },
};

// Relieve, vegetación y edificios corrientes
const LAND = {
  costa: { kind: 'coast', mtn: 1, amp: 28, ridge: 22, ta: 0x8c8a4a, tb: 0x5f7a36, sand: 0xd9c89a, scrub: 0x93935a,
    row: ['palm', 6, 3.4, 0.85, 1.25],
    scatter: [['bush', 0.9, 6, 116, 2, 0.8, 2.1, 'l'], ['palm', 0.1, 9, 35, 1, 0.8, 1.2, 'r'], ['rock', 0.06, 6, 66, 1, 0.6, 2.8, 'b'], ['upine', 0.22, 14, 150, 1, 0.7, 1.2, 'l']],
    build: [[41, 60, 150, 16, 26, 8, 16, 1]], tints: [0xe6d2ae, 0xd9b890, 0xf0e2c8], tunnel: 0.7, bridge: 1 },
  ciudad: { mtn: 0.25, city: 0.75, amp: 5, ridge: 0, ta: 0x5a8a3a, tb: 0x6f9a44,
    row: ['leafy', 5, 3.3, 0.72, 0.95], lamps: true,
    scatter: [['leafy', 0.12, 40, 170, 1, 0.8, 1.4, 'b'], ['bush', 0.2, 5, 14, 1, 0.6, 1.1, 'b']],
    build: [[6, 17, 22, 21, 25, 19, 25, 1], [9, 60, 160, 22, 34, 20, 34, 1]], tints: [0xe8dcc0, 0xd9cdb0, 0xf0e6d0, 0xcfc4ae],
    tunnel: 0.6, bridge: 1.4, steel: 0xcfc4a8, water: 0x3a5f5a },
  alpes: { mtn: 1, amp: 34, ridge: 30, ta: 0xf2f5f8, tb: 0xdde5ee, verge: 0xe2e7ee,
    scatter: [['spine', 1.5, 5, 175, 2, 0.75, 1.55, 'b'], ['rock', 0.08, 5, 80, 1, 0.6, 2.4, 'b']],
    build: [[53, 30, 90, 10, 14, 5, 8, 1]], tints: [0x8a5a3c, 0x9a6a48], tunnel: 3, bridge: 0.7, steel: 0xb0b6bc, water: 0x35586a },
  campo: { mtn: 0.8, amp: 14, ridge: 10, ta: 0x9a9450, tb: 0x7a8a3c,
    row: ['cypress', 4, 3.5, 0.8, 1.2],
    scatter: [['upine', 0.5, 8, 150, 2, 0.8, 1.4, 'b'], ['bush', 0.3, 5, 60, 1, 0.6, 1.4, 'b'], ['rock', 0.04, 8, 90, 1, 0.5, 1.6, 'b']],
    build: [[23, 26, 80, 12, 20, 7, 13, 1]], tints: [0xd9a066, 0xc98a5a, 0xe0b080, 0xe8c9a0], steel: 0xc9b08a, water: 0x4a6a4a },
  gris: { city: 1, amp: 2.5, ridge: 0, ta: 0x4f6a3e, tb: 0x3f5a36, verge: 0x6a6a66,
    row: ['leafy', 9, 3.4, 0.7, 0.95], lamps: true,
    scatter: [['bush', 0.15, 5, 12, 1, 0.6, 1.1, 'b']],
    build: [[5, 20, 34, 15, 22, 12, 28, 1], [7, 70, 180, 22, 36, 30, 110, 2]], tints: [0x8a5a44, 0x9a9a9a, 0x6e4a3a, 0xa8a49a, 0x70787f],
    tunnel: 0.6, bridge: 2, susp: true, steel: 0x6f8fa8, water: 0x4a5650 },
  desierto: { mtn: 0.7, amp: 9, ridge: 14, ta: 0xd9b47a, tb: 0xc79a5c, verge: 0xc2a678,
    scatter: [['palm', 0.05, 6, 60, 1, 0.8, 1.2, 'b'], ['rock', 0.2, 5, 150, 1, 0.5, 3.4, 'b'], ['bush', 0.14, 5, 60, 1, 0.6, 1.2, 'b']],
    build: [[17, 24, 90, 9, 16, 5, 10, 1]], tints: [0xd9b888, 0xc9a474, 0xe2c79a], tunnel: 0.5, bridge: 1, steel: 0xc9b48a, water: 0x3f6a58 },
  metro: { city: 1, amp: 1.2, ridge: 0, ta: 0x3a403a, tb: 0x2a2f2c, verge: 0x55554f, lamps: true,
    scatter: [['leafy', 0.12, 5, 14, 1, 0.7, 1.1, 'b']],
    build: [[5, 24, 50, 15, 24, 14, 74, 2], [7, 78, 188, 22, 36, 40, 140, 1]], tints: [0x9aa4b0, 0x707a88, 0xb0a090, 0x8a8f9c],
    tunnel: 1, bridge: 3, susp: true, steel: 0x8a7868, water: 0x0a1626 },
};
// name y sky (el tiempo que hace) salen ya en el idioma del juego; key conserva el nombre original
const city = (name, sky, land, o) => ({ ...BASE, ...SKY[sky], ...LAND[land], ...o, name: tn(name), key: name, sky: t(o.sky) });

export const MISSIONS = [
  { country: 'ESPAÑA', cities: [
    city('BARCELONA', 'sunset', 'costa', { sky: 'Atardecer en la costa', susp: true, steel: 0xe6e6e2, mon: ['sagrada', 'glories', 'colon'] }),
    city('SEVILLA', 'warm', 'campo', { sky: 'Tarde de calor con calima', dust: 0.25, grip: 0.97, amp: 6, ridge: 4, mtn: 0.3, ta: 0xa89a58, tb: 0x8a8a44,
      row: ['palm', 7, 3.4, 0.8, 1.1], scatter: [['bush', 0.4, 5, 70, 1, 0.6, 1.4, 'b'], ['upine', 0.15, 20, 150, 1, 0.8, 1.3, 'b']],
      build: [[11, 22, 60, 12, 20, 7, 12, 1]], tints: [0xf2ead8, 0xe8c36a, 0xf6f0e2, 0xd9a05a], tunnel: 0.4, bridge: 1.6, mon: ['giralda', 'oro', 'plaza'] }),
    city('MADRID', 'day', 'ciudad', { sky: 'Día despejado', mtn: 0.6, ta: 0x8a8a4a, tb: 0x6f8a44,
      build: [[6, 18, 24, 20, 25, 18, 26, 1], [9, 60, 160, 22, 34, 24, 60, 2]], tints: [0xc9735a, 0xe2d2b8, 0xb8604a, 0xd9c8a8], mon: ['kio', 'alcala', 'cuatro'] }),
  ],
  // alt: ciudad alternativa a la central (la otra rama de la bifurcación)
  alt: city('GRANADA', 'overcast', 'campo', { sky: 'Tormenta de verano', rain: 0.5, wet: 0.85, grip: 0.9, mtn: 1, amp: 24, ridge: 26, mtnFar: 0xe6ecf0, mtnNear: 0x7a8490, ta: 0x7f8a4a, tb: 0x66803c,
    row: ['cypress', 6, 3.5, 0.8, 1.15], scatter: [['upine', 0.45, 8, 150, 2, 0.8, 1.4, 'b'], ['bush', 0.35, 5, 70, 1, 0.6, 1.4, 'b'], ['rock', 0.06, 8, 90, 1, 0.5, 1.8, 'b']],
    build: [[13, 24, 70, 12, 18, 7, 12, 1]], tints: [0xf4efe2, 0xe9dcc0, 0xd9b48a, 0xf0e6d2], tunnel: 1.4, bridge: 0.8, mon: ['alhambra', 'catgranada'] }) },
  { country: 'FRANCIA', cities: [
    city('MARSELLA', 'day', 'costa', { sky: 'Día despejado en la costa', tints: [0xf0e4cc, 0xe6c8a0, 0xf6eede], water: 0x1a5f8a, mon: ['garde', 'major', 'if'] }),
    city('LYON', 'overcast', 'ciudad', { sky: 'Llovizna', rain: 0.45, wet: 0.8, grip: 0.9, mtn: 0.5, tints: [0xe2c8a0, 0xd9b48a, 0xe8d4b4, 0xc9a078], bridge: 2.2, mon: ['fourviere', 'crayon'] }),
    city('PARÍS', 'dusk', 'ciudad', { sky: 'Anochecer', mtn: 0, city: 1, mon: ['eiffel', 'arco', 'sacre'] }),
  ],
  alt: city('BURDEOS', 'warm', 'campo', { sky: 'Tarde soleada entre viñedos', amp: 7, ridge: 5, mtn: 0.15, ta: 0x7f9a44, tb: 0x93a04e,
    row: ['bush', 2, 4.2, 0.9, 1.2], scatter: [['bush', 1.3, 8, 90, 1, 0.7, 1.1, 'b'], ['leafy', 0.12, 20, 150, 1, 0.8, 1.3, 'b'], ['cypress', 0.05, 10, 80, 1, 0.8, 1.2, 'b']],
    build: [[19, 26, 80, 14, 22, 7, 12, 1]], tints: [0xe9dcbc, 0xdccba4, 0xf2e8d0], tunnel: 0.3, bridge: 2, water: 0x6a7a5a, mon: ['stmichel', 'bourse'] }) },
  { country: 'ITALIA', cities: [
    city('MILÁN', 'fog', 'ciudad', { sky: 'Niebla', mtn: 0, tints: [0xc9c2b4, 0xb8b0a2, 0xd9d2c4, 0xa8a094], mon: ['duomo', 'unicredit'] }),
    city('FLORENCIA', 'warm', 'campo', { sky: 'Tarde cálida', amp: 18, tunnel: 1.2, mon: ['fiore', 'vecchio'] }),
    city('ROMA', 'sunset', 'campo', { sky: 'Atardecer', row: ['upine', 6, 4.5, 0.75, 1.0], mon: ['coliseo', 'pedro', 'angelo'] }),
  ],
  alt: city('VENECIA', 'overcast', 'costa', { sky: 'Llovizna en la laguna', rain: 0.4, wet: 0.85, grip: 0.9, mtn: 0, amp: 3, ridge: 2, ta: 0x6f8a4a, tb: 0x5a7a44, sand: 0x9a9a82, scrub: 0x6f8458,
    row: ['cypress', 8, 3.4, 0.8, 1.1], scatter: [['bush', 0.5, 6, 90, 2, 0.7, 1.6, 'l'], ['leafy', 0.1, 14, 120, 1, 0.8, 1.2, 'l']],
    build: [[7, 22, 60, 12, 18, 9, 15, 1], [17, 60, 140, 16, 24, 10, 18, 1]], tints: [0xd98a5a, 0xe6c79a, 0xc96a52, 0xeedcc0], water: 0x4a7a78, bridge: 2.4, tunnel: 0.2, mon: ['campanile', 'sanmarco'] }) },
  { country: 'SUIZA', cities: [
    city('GINEBRA', 'day', 'costa', { sky: 'Día despejado junto al lago', ta: 0x5a8a3a, tb: 0x4a7a3a, sand: 0x7a9a5a, scrub: 0x5f8a4a, amp: 22,
      row: ['leafy', 6, 3.4, 0.7, 0.95], scatter: [['spine', 0.6, 8, 150, 2, 0.8, 1.4, 'l'], ['bush', 0.4, 6, 80, 1, 0.7, 1.5, 'l'], ['bush', 0.12, 5, 20, 1, 0.6, 1.1, 'r']],
      tints: [0xf0ece0, 0xe6dcc8, 0xd9d2c0], water: 0x2a6a9a, steel: 0xb0b6bc, mon: ['jet', 'stpierre'] }),
    city('BERNA', 'snow', 'alpes', { sky: 'Nevada ligera', snow: 0.45, grip: 0.87, snowRoad: 0.3, fogNear: 140, fogFar: 760, cloudiness: 0.75, sunI: 2.0, night: 0,
      amp: 24, ridge: 24, build: [[19, 26, 80, 11, 16, 7, 11, 1]], tints: [0xd9d2c0, 0xc9bca0, 0x9a6a48], tunnel: 1.5, bridge: 1.5, mon: ['zytglogge', 'munster'] }),
    city('ZÚRICH', 'snow', 'alpes', { sky: 'Nevada en los Alpes', mon: ['gross', 'frau'] }),
  ],
  alt: city('LUCERNA', 'sunset', 'alpes', { sky: 'Atardecer despejado en los Alpes', grip: 0.95, snowRoad: 0.12, wet: 0.15, mtnFar: 0xf2e2d6, mtnNear: 0x9a94a6, amp: 26, ridge: 26,
    build: [[17, 26, 80, 11, 16, 7, 12, 1]], tints: [0xf0e8d8, 0xd9c8a8, 0x9a6a48], tunnel: 2, bridge: 1.4, mon: ['kapell', 'hofkirche'] }) },
  { country: 'REINO UNIDO', cities: [
    city('LIVERPOOL', 'overcast', 'costa', { sky: 'Cielo cubierto', amp: 6, ridge: 4, mtn: 0.2, city: 0.6, ta: 0x4f6a3e, tb: 0x3f5a36, sand: 0x6a6a62, scrub: 0x4f6044,
      row: ['leafy', 8, 3.4, 0.7, 0.95], lamps: true, scatter: [['bush', 0.3, 5, 40, 1, 0.6, 1.2, 'l']],
      build: [[7, 20, 34, 15, 22, 10, 20, 1], [13, 70, 160, 20, 30, 16, 40, 1]], tints: [0x8a5a44, 0x6e4a3a, 0xa8a49a], water: 0x4a5a5c, steel: 0x6f8fa8, mon: ['liver', 'radio'] }),
    city('EDIMBURGO', 'fog', 'campo', { sky: 'Niebla y llovizna', rain: 0.35, wet: 0.8, grip: 0.89, fogNear: 30, fogFar: 520, amp: 22, ridge: 18, ta: 0x4f7a3e, tb: 0x5a6a3a,
      row: null, scatter: [['bush', 0.6, 5, 90, 2, 0.6, 1.6, 'b'], ['rock', 0.1, 6, 90, 1, 0.6, 2.4, 'b'], ['leafy', 0.1, 10, 120, 1, 0.8, 1.3, 'b']],
      build: [[13, 22, 70, 12, 18, 10, 18, 1]], tints: [0x7a7468, 0x8a8478, 0x6a6258], tunnel: 1.4, mon: ['castillo', 'scott'] }),
    city('LONDRES', 'rain', 'gris', { sky: 'Lluvia', mon: ['bigben', 'ojo', 'shard'] }),
  ],
  alt: city('MÁNCHESTER', 'dusk', 'gris', { sky: 'Anochecer con el asfalto mojado', wet: 0.6, grip: 0.95, tints: [0x8a4a3a, 0x9a5a44, 0x7a7a7e, 0x6e4a3a],
    build: [[5, 20, 34, 15, 22, 12, 30, 1], [8, 70, 180, 22, 36, 30, 90, 2]], mon: ['townhall', 'beetham'] }) },
  { country: 'EGIPTO', cities: [
    city('ALEJANDRÍA', 'day', 'costa', { sky: 'Bruma marina', fog: 0xdfe2dc, fogNear: 90, horizon: 0xe6e6da, amp: 8, ridge: 6, mtn: 0.2, ta: 0xd9b47a, tb: 0xc79a5c, verge: 0xc2a678, sand: 0xe2cc9a, scrub: 0xc9aa72,
      row: ['palm', 5, 3.4, 0.85, 1.2], scatter: [['palm', 0.12, 8, 60, 1, 0.8, 1.2, 'l'], ['bush', 0.2, 5, 60, 1, 0.6, 1.2, 'l']],
      build: [[9, 22, 70, 12, 20, 8, 22, 1]], tints: [0xe6d9bc, 0xd9c8a4, 0xf0e6cc], water: 0x1f6a8a, mon: ['qaitbay', 'mezquita'] }),
    city('LUXOR', 'noon', 'desierto', { sky: 'Sol de mediodía', row: ['palm', 9, 3.6, 0.85, 1.2], mon: ['templo', 'colosos'] }),
    city('EL CAIRO', 'dust', 'desierto', { sky: 'Tormenta de arena', mon: ['piramides', 'esfinge', 'torrecairo'] }),
  ],
  alt: city('ASUÁN', 'sunset', 'desierto', { sky: 'Atardecer con calima junto al Nilo', dust: 0.3, grip: 0.96, fogNear: 110, fogFar: 760, amp: 14, ridge: 18, mtn: 0.9, ta: 0xd9a86a, tb: 0xc48a4e,
    row: ['palm', 6, 3.6, 0.85, 1.2], scatter: [['palm', 0.18, 6, 70, 1, 0.8, 1.2, 'b'], ['rock', 0.3, 5, 150, 1, 0.6, 3.6, 'b'], ['bush', 0.1, 5, 60, 1, 0.6, 1.2, 'b']],
    tints: [0xe6cfa0, 0xd9b888, 0xf0dcb4], bridge: 1.8, water: 0x2f6a6a, mon: ['filae', 'agakhan'] }) },
  { country: 'EE. UU.', cities: [
    city('SAN FRANCISCO', 'fog', 'costa', { sky: 'Niebla en la bahía', fogNear: 30, fogFar: 520, amp: 24, row: ['upine', 7, 4.5, 0.7, 1.0],
      build: [[7, 22, 60, 12, 18, 8, 16, 1], [17, 70, 150, 20, 30, 20, 60, 2]], tints: [0xe8dcc8, 0xd9b8a0, 0xc8d4d9, 0xf0e6d8],
      susp: true, steel: 0xc0392b, bridge: 3.5, tunnel: 0.5, water: 0x3a5a66, mon: ['transamerica', 'coit', 'alcatraz'] }),
    city('LAS VEGAS', 'dusk', 'desierto', { sky: 'Anochecer en el desierto', city: 0.5, lamps: true, row: ['palm', 6, 3.4, 0.85, 1.2], win: 0xff58c8,
      build: [[7, 22, 50, 16, 26, 14, 44, 1], [17, 24, 90, 9, 16, 5, 10, 1]], tints: [0xd9b888, 0x8a7aa8, 0xb89a70, 0x6a80a8], tunnel: 0.3, mon: ['strat', 'luxorp', 'rueda'] }),
    city('NUEVA YORK', 'night', 'metro', { sky: 'Noche', mon: ['empire', 'libertad', 'wtc'] }),
  ],
  alt: city('CHICAGO', 'snow', 'metro', { sky: 'Ventisca', snow: 0.8, grip: 0.82, snowRoad: 0.45, night: 0.3, ta: 0xe6eaf0, tb: 0xd2d9e2, verge: 0xdde2e8,
    tints: [0x7a8494, 0x5f6876, 0x9a8f84, 0x8a94a4], steel: 0x8a3a30, water: 0x2a3a4a, bridge: 2.5, mon: ['willis', 'hancock'] }) },
  { country: 'JAPÓN', cities: [
    city('OSAKA', 'sunset', 'metro', { sky: 'Atardecer', row: ['cherry', 8, 3.3, 0.7, 0.95], night: 0.35, win: 0xffb060,
      build: [[5, 22, 46, 14, 22, 12, 46, 2], [8, 74, 188, 20, 34, 30, 100, 1]], tints: [0xc8c4bc, 0xa8a8b0, 0xd9c8b8, 0x9098a8], susp: false, bridge: 1.5, steel: 0xb0b6bc, water: 0x3a5a6a, mon: ['ocastle', 'tsutenkaku'] }),
    city('KIOTO', 'fog', 'campo', { sky: 'Niebla matinal', fogNear: 35, fogFar: 520, amp: 22, ridge: 20, ta: 0x4f7a3e, tb: 0x5f8a44,
      row: ['cherry', 5, 3.4, 0.7, 1.0], scatter: [['spine', 0.7, 8, 150, 2, 0.8, 1.4, 'b'], ['bush', 0.3, 5, 60, 1, 0.6, 1.3, 'b'], ['cherry', 0.1, 10, 90, 1, 0.8, 1.2, 'b']],
      build: [[17, 24, 70, 10, 16, 5, 8, 1]], tints: [0x5a4234, 0x6e5240, 0xd9d2c0], tunnel: 1.8, mon: ['pagoda', 'torii', 'kinkaku'] }),
    city('TOKIO', 'nightRain', 'metro', { sky: 'Lluvia nocturna', row: ['cherry', 6, 3.3, 0.7, 0.95], win: 0xff8fd0,
      build: [[4, 22, 46, 14, 22, 16, 70, 2], [6, 74, 188, 20, 34, 40, 150, 1]], tints: [0xb0b4c0, 0x8a8f9c, 0xc0a8b8, 0x9098b0],
      tunnel: 1.5, bridge: 1.5, steel: 0xe8e8ee, water: 0x100e1c, mon: ['torretokio', 'skytree'] }),
  ],
  alt: city('NAGOYA', 'day', 'metro', { sky: 'Día despejado', row: ['cherry', 7, 3.3, 0.7, 0.95], ta: 0x4f6a3e, tb: 0x40583a,
    build: [[5, 22, 46, 14, 22, 12, 40, 2], [8, 74, 188, 20, 34, 30, 90, 1]], tints: [0xc8c4bc, 0xb0b4bc, 0xd9d0c0, 0x98a0ac],
    susp: false, bridge: 1.2, tunnel: 1.2, steel: 0xb0b6bc, water: 0x3a6a8a, mon: ['ncastle', 'spiral'] }) },
];
export const NMIS = MISSIONS.length;
// Lista plana de etapas: la misión m ocupa los índices m·3 … m·3+2. Detrás van las ciudades alternativas
// (MISSIONS[m].alt, una por misión como mucho): sustituyen a la ciudad central cuando el jugador toma el
// ramal izquierdo de la bifurcación. rank = dificultad de la etapa (0 … NMAIN − 1).
for (const m of MISSIONS) { m.key = m.country; m.country = tn(m.country); }
const flat = (c, m, mi, ci, alt) => ({ ...c, country: m.country, mission: mi, idx: ci, rank: mi * MIS_STAGES + ci, alt, lmAz: (ci % 2 ? 1 : -1) * c.lmAz });
export const STAGES = MISSIONS.flatMap((m, mi) => m.cities.map((c, ci) => flat(c, m, mi, ci, false)));
export const NMAIN = STAGES.length;
// ALT[m] = índice en STAGES de la ciudad alternativa de la misión m, o −1 si no tiene bifurcación
export const ALT = MISSIONS.map((m, mi) => (m.alt ? STAGES.push(flat(m.alt, m, mi, 1, true)) - 1 : -1));
export const NST = STAGES.length;

// ───────── Bifurcaciones ─────────
// Al final de la primera ciudad la calzada se abre en dos ramales: el derecho lleva a la ciudad central de
// la misión y el izquierdo a su alternativa. Se elige con la posición del coche al llegar a la isleta.
// Tramos, dentro de la etapa, donde empieza a abrirse la calzada y donde acaba la zona de dos ramales.
export const FORK = { stage: 0, a: 610, b: 890 };

// ───────── Carteles de carretera ─────────
// Carretera o calle por la que se circula en cada ciudad: [identificador, nombre].
export const ROADS = {
  'BARCELONA': ['B-10', 'Ronda Litoral'], 'SEVILLA': ['SE-30', 'Ronda de circunvalación'], 'GRANADA': ['A-44', 'Autovía de Sierra Nevada'], 'MADRID': ['M-30', 'Paseo de la Castellana'],
  'MARSELLA': ['A7', 'Corniche Kennedy'], 'LYON': ['A6', 'Quai du Rhône'], 'BURDEOS': ['A630', 'Rocade de Bordeaux'], 'PARÍS': ['BP', 'Boulevard Périphérique'],
  'MILÁN': ['A4', 'Tangenziale Est'], 'FLORENCIA': ['A1', 'Autostrada del Sole'], 'VENECIA': ['A57', 'Ponte della Libertà'], 'ROMA': ['A90', 'Grande Raccordo Anulare'],
  'GINEBRA': ['A1', 'Quai du Mont-Blanc'], 'BERNA': ['A1', 'Grauholzautobahn'], 'LUCERNA': ['A2', 'Gotthard-Route'], 'ZÚRICH': ['A1', 'Nordumfahrung'],
  'LIVERPOOL': ['M62', 'The Strand'], 'EDIMBURGO': ['M8', 'Queensferry Road'], 'MÁNCHESTER': ['M60', 'Mancunian Way'], 'LONDRES': ['M25', 'The Embankment'],
  'ALEJANDRÍA': ['Corniche', 'El Geish Road'], 'LUXOR': ['Corniche', 'Kornish Al Nile'], 'ASUÁN': ['Corniche', 'Kornish Al Nile'], 'EL CAIRO': ['Ring Road', 'Autopista de circunvalación'],
  'SAN FRANCISCO': ['US-101', 'Bayshore Freeway'], 'LAS VEGAS': ['I-15', 'Las Vegas Boulevard'], 'CHICAGO': ['I-90', 'Lake Shore Drive'], 'NUEVA YORK': ['I-495', 'FDR Drive'],
  'OSAKA': ['Hanshin', 'Autopista Hanshin'], 'KIOTO': ['Meishin', 'Autopista Meishin'], 'NAGOYA': ['Tomei', 'Autopista Tomei'], 'TOKIO': ['Shuto C1', 'Autopista Shuto'],
};
for (const k of Object.keys(ROADS)) ROADS[tn(k)] = ROADS[k];      // también por el nombre traducido
export const roadOf = (name) => ROADS[name] || ['', ''];
// Color de los paneles de cada país: [fondo, texto]
export const SIGN_COLORS = [['#0b4aa0', '#ffffff'], ['#0b4aa0', '#ffffff'], ['#0a6e3a', '#ffffff'], ['#0a6e3a', '#ffffff'], ['#0b4aa0', '#ffffff'], ['#0a6e3a', '#ffffff'], ['#0a6e3a', '#ffffff'], ['#0a6e3a', '#ffffff']];
export const stageOf = (n) => STAGES[clampI(n, 0, NST - 1)];
function clampI(v, a, b) { return v < a ? a : v > b ? b : v; }

// ───────── Espacios publicitarios ─────────
// Vallas de 22 × 11 m junto a la carretera, en todas las ciudades. Cada espacio enseña un cartel de reserva
// hasta que tenga anunciante. Los anuncios se insertan sin tocar el código, con el fichero ads/ads.json
// (ver README): cada campaña indica su imagen (proporción 2:1, p. ej. 2048 × 1024), fechas, países o ciudades
// y peso; el juego reparte las campañas activas entre los espacios y cuenta las impresiones de cada una.
export const ADS = {
  every: 85,          // tramos entre vallas (340 m): unas 35 por misión
  w: 22, h: 11,       // tamaño del cartel (m)
  range: 320,         // metros por delante desde los que una valla cuenta como «a la vista» (tiempo de exposición)
  manifest: 'ads/ads.json',
  // Envío de estadísticas al terminar cada partida: null = no se envía nada (sólo se guardan en el dispositivo).
  // Para activarlo: report = async (datos) => { … } (p. ej. un fetch al servidor de anuncios).
  report: null,
  slots: [
    { id: 'A1', title: 'TU MARCA AQUÍ', sub: 'Espacio publicitario disponible', bg: '#0d3b66', fg: '#f4d35e' },
    { id: 'A2', title: 'ANÚNCIATE', sub: 'Miles de conductores pasan por aquí', bg: '#1b1b1e', fg: '#ff5a36' },
    { id: 'A3', title: 'ESPACIO LIBRE', sub: 'Valla de 22 × 11 m', bg: '#f4f1ea', fg: '#0a7d5a' },
    { id: 'A4', title: 'VÍA RÁPIDA', sub: 'Publicidad en carrera', bg: '#5a189a', fg: '#ffd166' },
    { id: 'A5', title: 'TU ANUNCIO', sub: 'Visible en todas las misiones', bg: '#b3261e', fg: '#ffffff' },
    { id: 'A6', title: 'RESERVA YA', sub: 'Publicidad por ciudades y países', bg: '#0b3d2e', fg: '#c9f29b' },
  ],
};

// ───────── Día y noche ─────────
// En cualquier etapa puede hacerse de noche poco a poco (y volver a amanecer). El reloj da una vuelta cada
// `cycle` segundos de carrera: día → anochecer → noche → amanecer; cada partida empieza en un momento al azar del día
// o del atardecer. Las ciudades que ya son nocturnas no cambian.
export const DAYNIGHT = { cycle: 300, day: 110, dusk: 50, night: 90, dawn: 50 };

// ───────── Calidad gráfica ─────────
// 0 ALTA: posprocesado de cine y sombras (baja sola la resolución y quita las sombras si el móvil no llega).
// 1 BAJA: sin posprocesado ni sombras, resolución 1×, menos distancia de dibujo y menos partículas.
// 2 AHORRO: como BAJA y además a 30 imágenes por segundo, para cuidar batería y temperatura.
export const QUALITY = ['ALTA', 'BAJA', 'AHORRO'];
