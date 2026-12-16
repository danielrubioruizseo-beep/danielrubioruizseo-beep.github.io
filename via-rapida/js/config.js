// Constantes del juego, catálogo de coches, tráfico y entornos.
import { t, tn, addEN } from './i18n.js';
import { BASE, SKY, LAND } from './atlas/kit.js';
import europa, { EN as enEuropa } from './atlas/europa.js';
import america, { EN as enAmerica } from './atlas/america.js';
import america2, { EN as enAmerica2 } from './atlas/america2.js';
import asia, { EN as enAsia } from './atlas/asia.js';
import asia2, { EN as enAsia2 } from './atlas/asia2.js';
import africa, { EN as enAfrica } from './atlas/africa.js';
import oceania, { EN as enOceania } from './atlas/oceania.js';
import miticos, { EN as enMiticos } from './atlas/miticos.js';
import pistas, { EN as enPistas } from './atlas/pistas.js';

// Continentes en el orden del menú: [id, nombre, traducciones, países]
const ATLAS = [['eu', 'EUROPA', enEuropa, europa], ['am', 'AMÉRICA', { ...enAmerica, ...enAmerica2 }, [...america, ...america2]], ['as', 'ASIA', { ...enAsia, ...enAsia2 }, [...asia, ...asia2]], ['af', 'ÁFRICA', enAfrica, africa], ['oc', 'OCEANÍA', enOceania, oceania],
  ['mi', 'MÍTICOS', enMiticos, miticos],
  // especialidades: trazados de autor con firme propio (race.surf), un grupo por disciplina
  ...[['ka', 'KARTING', ['kart']], ['ov', 'ÓVALOS DE TIERRA', ['clay']], ['ti', 'TIERRA', ['dirt']], ['hi', 'HIELO Y NIEVE', ['ice', 'snow']]].map(([id, name, sf]) => [id, name, enPistas, pistas.filter((d) => sf.includes(d.race.surf))])];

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
export const START_SEG = 22;         // tramo de la línea de salida

export const laneX = (l) => (l - (LANES - 1) / 2) * LANE_W;

// Reglas de partida (m = número de misión, de 0 a 7)
// En las reglas, m es el número de país (índice en MISSIONS) y lv(m) su nivel de dificultad, de 0 a 7
const lv = (m) => MISSIONS[m].lvl;
export const RULES = {
  // Tiempo total = salida + 2 controles: 242 s en la misión 1 (el utilitario de salida la acaba con ~10 % de margen)
  // y 227 s en la 8, donde hace falta un vehículo de la gama del BRISA GT o superior.
  startTime: (m) => Math.round(90 - lv(m)),           // segundos al salir
  bonusTime: (m) => Math.round(76 - lv(m) * 0.5),     // segundos al cruzar cada control
  chargeTime: 22,          // s para llenar el turbo conduciendo limpio (sin racha)
  streakTime: 25,          // s sin toques para alcanzar la carga máxima
  streakBoost: 0.8,        // +80 % de carga con racha completa
  turboMin: 0.2,           // carga mínima para activar
  hitSide: 0.3,            // turbo perdido en un roce lateral
  hitRear: 0.6,            // turbo perdido en un alcance
  hitPause: 3,             // s sin cargar tras un toque
  nearMiss: 0.05,          // carga extra por adelantamiento apurado y limpio
  coinPer100m: 0.5,        // monedas de premio por distancia al acabar
  reward: (m, first) => (first ? 200 + 60 * lv(m) : 60 + 20 * lv(m)),     // monedas por completar la misión
};

// Estrellas por misión (m = número de misión, de 0 a 7). ★ = llegar a la meta. ★★ y ★★★ piden llegar con
// segundos de sobra en el reloj (lo que marca TIEMPO al cruzar la meta) y la tercera, además, conducir limpio.
// Umbrales calibrados con el piloto automático: la ★★ pide un vehículo algo mejor que el mínimo para acabar
// la misión (o una carrera muy buena) y la ★★★ uno claramente más rápido y casi sin toques.
export const STARS = {
  spare2: (m) => 30,                 // s de sobra para ★★
  spare3: (m) => Math.round(65 - 2 * lv(m)),         // s de sobra para ★★★
  hits3: 5,                          // toques máximos para ★★★
  coins: (m, star) => (star === 3 ? 300 + 100 * lv(m) : star === 2 ? 150 + 50 * lv(m) : 0),   // premio la primera vez que se logra cada estrella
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
  prize: (m, pos) => Math.round((RACE.coins[pos - 1] || 0) * (1 + RACE.cityK * lv(m))),
  podium: 3, podiumStars: 1, // estrellas al monedero por acabar entre los `podium` primeros, en cada carrera
  // Circuitos míticos: estrellas por puesto (1.º ★★★, podio ★★, cruzar la meta ★), premio ×mythK y más margen tras el primero
  mythStars: [3, 2, 2, 1, 1, 1], mythK: 2, mythGrace: 60,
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
  fine: (m) => Math.round(150 * (1 + 0.15 * lv(m))),      // multa en monedas (nunca deja el saldo por debajo de 0)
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
    id: 'autocaravana', kind: 'truck', cat: 'special', label: 'AUTOCARAVANA', name: 'NÓMADA 7', tag: 'Autocaravana con capuchina · toldo y portabicis', en: 'Overcab motorhome · awning and bike rack', rim: 0xd9dde2, rimStyle: 'steel', ram: 0.4,
    vmax: 222, power: 150, lat: 5.5, brake: 9, turboVmax: 272, turboDur: 5,
    colors: [[0xf2f2f2, 0x1565c0, 0xe9ebee], [0xe6dcc3, 0x7a1420, 0xe6dcc3], [0xcfd4d9, 0xd35400, 0x2a2d31], [0xf2f2f2, 0x0f7a3a, 0xf2f2f2], [0x9fd4c3, 0xf2f2f2, 0xf2f2f2], [0x2a2f36, 0xd9f24a, 0xcfd4d9]],
    shape: { style: 'autocaravana', L: 6.6, W: 2.2, H: 3.05 },
  },
  {
    id: 'escolar', kind: 'bus', cat: 'special', label: 'ESCOLAR', name: 'RUTA ESCOLAR', tag: 'Autobús escolar de morro largo · luces de aviso', en: 'Long-nose school bus · warning lights', rim: 0x2a2d31, rimStyle: 'truck', ram: 0.6,
    vmax: 225, power: 190, lat: 5.2, brake: 8.6, turboVmax: 275, turboDur: 5.5,
    colors: [[0xf4b20a, 0x14181c, 0xf4b20a], [0xf4b20a, 0x14181c, 0xf2f2f2], [0xf2f2f2, 0x1565c0, 0xf2f2f2], [0xd35400, 0xf2f2f2, 0xf2f2f2], [0x12a39a, 0xf2f2f2, 0xf2f2f2], [0x23262b, 0xf4b20a, 0x23262b]],
    shape: { style: 'escolar', L: 9.4, W: 2.45, H: 3.1 },
  },
  {
    id: 'tractor', kind: 'tractor', cat: 'special', label: 'TRACTOR', name: 'SURCO 110', tag: 'Tractor agrícola · lento, agarra en cualquier suelo', en: 'Farm tractor · slow, grips on any surface', rim: 0xd9dde2, rimStyle: 'steel', awd: 1, ram: 0.35,
    vmax: 210, power: 220, lat: 5.4, brake: 8.8, turboVmax: 258, turboDur: 5.5,
    colors: [[0xc21a1a, 0xe6dcc3, 0xe9ebee], [0x2e8b2e, 0xe9ebee, 0xe9ebee], [0x1565c0, 0xe9ebee, 0xe9ebee], [0xd35400, 0x23262b, 0xe6dcc3], [0xf2c20d, 0x14181c, 0x14181c], [0x23262b, 0xc21a1a, 0x8d99a6]],
    shape: { style: 'tractor' },
  },
  {
    id: 'golf', kind: 'golf', cat: 'special', label: 'GOLF', name: 'HOYO 19', tag: 'Carrito de golf eléctrico · tan lento como el ciclomotor', en: 'Electric golf cart · as slow as the moped', ev: true, rim: 0xe8eaed, rimStyle: 'steel',
    vmax: 200, power: 112, lat: 5.8, brake: 8.5, turboVmax: 246, turboDur: 4,
    colors: [[0xf2f2f2, 0xd9c9a3, 0xf2f2f2], [0x0f5a3a, 0xe6dcc3, 0xe6dcc3], [0x7a1420, 0xe6dcc3, 0xf2f2f2], [0x1c3f7a, 0xcfd4d9, 0xf2f2f2], [0x15171a, 0xc21a1a, 0x15171a], [0xf7a8c4, 0xf2f2f2, 0xf2f2f2]],
    shape: { style: 'golf' },
  },
  {
    id: 'quad', kind: 'quad', cat: 'bike', label: 'QUAD', name: 'ZARPA 700', tag: 'Quad deportivo · no tumba, agarra con mal tiempo', en: 'Sport quad · stays flat, grips in bad weather', rim: 0x2a2d31, rimStyle: 'steel', awd: 0.6,
    vmax: 255, power: 230, lat: 6.8, brake: 10.5, turboVmax: 312, turboDur: 4.5,
    colors: [[0xc21a1a, 0xf2f2f2, 0xc21a1a], [0x1565c0, 0xf2f2f2, 0xf2f2f2], [0xf2b705, 0x14181c, 0x14181c], [0x0f7a3a, 0xd9f24a, 0x14181c], [0x14181c, 0xd35400, 0xd35400], [0xe9ebee, 0xff3d7f, 0x14181c]],
    shape: { style: 'quad' },
  },
  {
    id: 'cafe', kind: 'bike', label: 'CAFÉ RACER', name: 'CORTADO 750', tag: 'Café racer · clásica rebajada, semimanillares', en: 'Café racer · stripped-down classic with clip-ons', rim: 0xcfd3d8, rimStyle: 'wire',
    vmax: 285, power: 330, lat: 7.3, brake: 10.8, turboVmax: 350, turboDur: 4.5,
    colors: [[0x0b3d2e, 0xc9a227, 0xe6dcc3], [0x14181c, 0xcfd4d9, 0x14181c], [0x7a1420, 0xe6dcc3, 0xe6dcc3], [0xcfd4d9, 0x14181c, 0xcfd4d9], [0x1a2a6c, 0xe9ebee, 0x1a2a6c], [0xe6dcc3, 0xc21a1a, 0x7a1420]],
    shape: { style: 'cafe' },
  },
  {
    id: 'motopoli', kind: 'bike', label: 'MOTO POLICÍA', name: 'VIGÍA 1200', tag: 'Moto de policía · carenado, maletas y balizas azules', en: 'Police motorcycle · fairing, panniers and blue beacons', rim: 0x2a2d31, rimStyle: 'star',
    vmax: 270, power: 290, lat: 7.0, brake: 10.8, turboVmax: 332, turboDur: 5,
    colors: [[0xf2f2f2, 0x1565c0, 0xf2f2f2], [0x14181c, 0xf2f2f2, 0xf2f2f2], [0x1c3f7a, 0xf2d21a, 0xf2f2f2], [0xb9bec4, 0x14181c, 0x14181c], [0xf2f2f2, 0x0f7a3a, 0x0f7a3a], [0x23262b, 0xd9f24a, 0x23262b]],
    shape: { style: 'motopoli' },
  },
  {
    id: 'bici', kind: 'bike', label: 'BICICLETA', name: 'ESCAPADA', tag: 'Bicicleta de carretera · a pedales, sin motor', en: 'Road bicycle · pedal power, no engine', rim: 0xcfd3d8, rimStyle: 'wire',
    vmax: 200, power: 106, lat: 7.0, brake: 8, turboVmax: 246, turboDur: 4,
    colors: [[0xd8322a, 0xf2f2f2, 0xf2f2f2], [0xf2c20d, 0x14181c, 0x14181c], [0x1565c0, 0xf2f2f2, 0x1565c0], [0x0f7a3a, 0xd9f24a, 0xf2f2f2], [0xff5aa5, 0x14181c, 0xff5aa5], [0x14181c, 0x18e0d0, 0x14181c]],
    shape: { style: 'bici' },
  },
  {
    id: 'monociclo', kind: 'bike', label: 'MONOCICLO', name: 'GIRO E', tag: 'Monociclo eléctrico · una rueda, piloto de pie', en: 'Electric unicycle · one wheel, rider standing', ev: true, rim: 0x2a2d31, rimStyle: 'turbine',
    vmax: 205, power: 118, lat: 7.6, brake: 8.5, turboVmax: 252, turboDur: 4,
    colors: [[0x14181c, 0x18e0d0, 0xe9ebee], [0xe9ebee, 0xff3d7f, 0x14181c], [0xc21a1a, 0xf2f2f2, 0xc21a1a], [0xf2b705, 0x14181c, 0xf2b705], [0x1565c0, 0xd9f24a, 0xf2f2f2], [0x5b2a86, 0xb26bff, 0xe9ebee]],
    shape: { style: 'monociclo' },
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
  // ── coches de calle. drift = cuánto derrapa (0–1: ángulo de la carrocería al girar e inercia lateral) · hop = bote de la suspensión (0–1) ──
  {
    id: 'tuner', kind: 'car', label: 'TUNER', name: 'TIFÓN BITURBO', tag: 'Cupé japonés preparado · alerón grande y neón bajo el coche', en: 'Tuned Japanese coupé · big wing and underglow neon', rim: 0xe9ebee, rimStyle: 'multi', glow: true,
    vmax: 300, power: 400, lat: 7.4, brake: 11.5, turboVmax: 372, turboDur: 5,
    colors: [[0xe9ebee, 0x2f6bff, 0x14181c], [0x14181c, 0x9dff3a, 0x2a2d31], [0xf47a1f, 0xb26bff, 0x14181c], [0x1565c0, 0xff3d7f, 0xe9ebee], [0xc21a1a, 0x18e0d0, 0x14181c], [0x6a1b9a, 0xffd23f, 0xe9ebee]],
    shape: { style: 'tuner', L: 4.52, W: 1.8, H: 1.25, clear: 0.11, nose: 0.5, hood: 0.7, belt: 0.82, deck: 0.87, tail: 0.85,
      cabF: -0.2, roofF0: 0.05, roofF1: 0.36, cabR: 0.8, roofW: 0.72, wheelR: 0.335, noseW: 0.6, waist: 0.96, hip: 1.03, flare: 0.04,
      doors: 2, headl: 'slim', lights: 'bar', exhaust: 1, aero: { splitter: 2, skirts: 1, diffuser: 4, vents: 1 } },
  },
  {
    id: 'derrape', kind: 'car', label: 'DRIFT', name: 'CONTRAVOLANTE', tag: 'Cupé de drift · cruza la zaga en cada curva', en: 'Drift coupé · hangs the tail out in every corner', rim: 0xd9b65a, rimStyle: 'star', drift: 1,
    vmax: 285, power: 360, lat: 7.0, brake: 11, turboVmax: 352, turboDur: 4.5,
    colors: [[0xe9ebee, 0xc21a1a, 0x14181c], [0x12c6b8, 0xff3d7f, 0xe9ebee], [0x14181c, 0xd9f24a, 0xe9ebee], [0xf2b705, 0x14181c, 0xe9ebee], [0x1a2a6c, 0xf47a1f, 0xe9ebee], [0xff7eb6, 0x14181c, 0xf2f2f2]],
    shape: { style: 'derrape', L: 4.42, W: 1.76, H: 1.19, clear: 0.09, nose: 0.5, hood: 0.69, belt: 0.8, deck: 0.83, tail: 0.84,
      cabF: -0.16, roofF0: 0.08, roofF1: 0.38, cabR: 0.84, roofW: 0.72, wheelR: 0.32, wheelW: 0.3, noseW: 0.64, waist: 0.97, hip: 1.03, flare: 0.1, boxy: 0.4,
      doors: 2, headl: 'quad', lights: 'triple', exhaust: 2, aero: { splitter: 1, skirts: 1, duck: 2, diffuser: 3, vents: 1 } },
  },
  {
    id: 'lowrider', kind: 'car', label: 'LOWRIDER', name: 'BULEVAR HIDRO', tag: 'Berlina de los 60 a ras de suelo · la suspensión bota', en: "Slammed '60s saloon · hopping suspension", rim: 0xd9b65a, rimStyle: 'wire', hop: 1,
    vmax: 235, power: 170, lat: 5.8, brake: 9.5, turboVmax: 288, turboDur: 5,
    colors: [[0x7a1420, 0xc9a227, 0xf2ead8], [0x5b2a86, 0xd9b65a, 0xf2f2f2], [0x0f5a4a, 0xe4d9c4, 0xf2ead8], [0x1a2a6c, 0x7ec8e3, 0xf2f2f2], [0x15171a, 0xc21a1a, 0xe9ebee], [0xd35400, 0xf2d21a, 0xf2ead8]],
    shape: { style: 'lowrider', L: 5.45, W: 1.98, H: 1.36, clear: 0.1, nose: 0.66, hood: 0.8, belt: 0.86, deck: 0.84, tail: 0.8,
      cabF: -0.2, roofF0: -0.02, roofF1: 0.34, cabR: 0.54, roofW: 0.8, wheelR: 0.3, wheelW: 0.2, noseW: 0.92, boxy: 0.32,
      doors: 2, headl: 'quad', grille: 2, lights: 'triple', exhaust: 2, trim: 1 },
  },
  {
    id: 'hotrod', kind: 'car', label: 'HOT ROD', name: 'CALDERA V8', tag: 'Cupé de los años 30 rebajado · motor al aire y escapes laterales', en: "Chopped '30s coupé · engine in the open and side pipes", rim: 0xcfd3d8, rimStyle: 'steel',
    vmax: 290, power: 390, lat: 6.4, brake: 10, turboVmax: 360, turboDur: 5,
    colors: [[0x15171a, 0xd35400], [0xc21a1a, 0xf2b705], [0x0f5a4a, 0xe4d9c4], [0xf2b705, 0xc21a1a], [0x5b2a86, 0xd9f24a], [0x8d99a6, 0xc21a1a]],
    shape: { style: 'hotrod' },
  },
  {
    id: 'dragster', kind: 'f1', label: 'DRAGSTER', name: 'LUZ VERDE', tag: 'Dragster · nada acelera más y casi nada gira menos', en: 'Dragster · nothing launches harder, almost nothing turns worse', rim: 0xd9dde2, rimStyle: 'beadlock',
    vmax: 380, power: 800, lat: 5.8, brake: 11, turboVmax: 470, turboDur: 6,
    colors: [[0xc21a1a, 0xf2f2f2, 0x14181c], [0x1565c0, 0xf2b705, 0xf2f2f2], [0x14181c, 0xd9f24a, 0xe9ebee], [0xf2b705, 0x14181c, 0xc21a1a], [0xe9ebee, 0xf47a1f, 0x1a2a6c], [0x6a1b9a, 0x18e0d0, 0xe9ebee]],
    shape: { style: 'dragster' },
  },
  {
    id: 'pickup', kind: 'car', label: 'PICK-UP', name: 'MESETA 4×4', tag: 'Camioneta elevada de doble cabina · agarra y aguanta los golpes', en: 'Lifted crew-cab pick-up · grips and shrugs off knocks', rim: 0x2a2d31, rimStyle: 'beadlock', awd: 0.5, ram: 0.3,
    vmax: 250, power: 230, lat: 6.0, brake: 10, turboVmax: 305, turboDur: 5,
    colors: [[0x15171a, 0xc21a1a], [0xc21a1a, 0x14181c], [0xe9ebee, 0x1565c0], [0x1c3f7a, 0xcfd4d9], [0x3d4a2f, 0xd35400], [0xb5a58a, 0x2a2d31]],
    shape: { style: 'pickup', L: 5.7, W: 2.02 },
  },
  {
    id: 'limusina', kind: 'car', label: 'LIMUSINA', name: 'ALFOMBRA ROJA', tag: 'Limusina larguísima · torpe en las curvas', en: 'Stretch limousine · clumsy in the corners', rim: 0xdfe3e8, rimStyle: 'turbine', ram: 0.25,
    vmax: 240, power: 200, lat: 5.3, brake: 9.2, turboVmax: 295, turboDur: 5.5,
    colors: [[0x0d0e10, 0xcfd3d8, 0x0d0e10], [0xf2f2f2, 0xc9a227, 0xf2f2f2], [0xe9ebee, 0x14181c, 0x15171a], [0x1a2238, 0xc9a227, 0x15171a], [0xff7eb6, 0xf2f2f2, 0xf2f2f2], [0xc9a227, 0x14181c, 0x15171a]],
    shape: { style: 'limusina', L: 8.5, W: 1.96 },
  },
  {
    id: 'reparto', kind: 'car', label: 'REPARTO', name: 'ÚLTIMA MILLA', tag: 'Furgoneta de reparto de techo alto · lenta y dura', en: 'High-roof delivery van · slow and sturdy', rim: 0xe8eaed, rimStyle: 'steel', ram: 0.4,
    vmax: 225, power: 150, lat: 5.5, brake: 9, turboVmax: 275, turboDur: 5,
    colors: [[0xe9ebee, 0x0f7a3a, 0xcfd4d9], [0x1c3f7a, 0xe9ebee, 0xcfd4d9], [0xc21a1a, 0xf2f2f2, 0xe9ebee], [0xb9bec4, 0x12c6b8, 0xe9ebee], [0x2f3a24, 0xe6dcc3, 0xcfd4d9], [0x12c6b8, 0xf2f2f2, 0xe9ebee]],
    shape: { style: 'reparto', L: 6.3, W: 2.2 },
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
    id: 'grua', kind: 'truck', cat: 'special', label: 'GRÚA', name: 'REMOLQUE 24H', tag: 'Grúa de arrastre · brazo con gancho y rotativos ámbar', en: 'Tow truck · boom with hook and amber beacons', rim: 0xd9dde2, rimStyle: 'truck', ram: 0.45,
    vmax: 235, power: 190, lat: 5.6, brake: 9.2, turboVmax: 288, turboDur: 5,
    colors: [[0xf2b705, 0x14181c, 0xc21a1a], [0xc21a1a, 0xf2f2f2, 0x14181c], [0xf2f2f2, 0xff6a00, 0x1565c0], [0x1565c0, 0xf2d21a, 0xf2f2f2], [0x14181c, 0xd9f24a, 0xd9f24a], [0x0f7a3a, 0xf2d21a, 0xe9ebee]],
    shape: { style: 'grua', L: 6.6, W: 2.2, H: 2.65 },
  },
  {
    id: 'basura', kind: 'truck', cat: 'special', label: 'BASURA', name: 'COMPACTA 26', tag: 'Camión de la basura · caja compactadora, aparta el tráfico', en: 'Refuse truck · compactor body, shoves traffic aside', rim: 0xd9dde2, rimStyle: 'truck', ram: 0.6,
    vmax: 222, power: 180, lat: 5.1, brake: 8.6, turboVmax: 272, turboDur: 5.5,
    colors: [[0xf2f2f2, 0xf2d21a, 0x0f8a4a], [0xf2f2f2, 0x14181c, 0xff6a00], [0x1565c0, 0xf2d21a, 0xe9ebee], [0xf2b705, 0x14181c, 0x2a2d31], [0x0b3d2e, 0xd9f24a, 0xe6dcc3], [0xc21a1a, 0xf2f2f2, 0xb9bec4]],
    shape: { style: 'basura', L: 8.2, W: 2.5, H: 3.4 },
  },
  {
    id: 'hormigonera', kind: 'truck', cat: 'special', label: 'HORMIGONERA', name: 'CUBA 9 M3', tag: 'Camión hormigonera · la cuba gira; pesada, aparta el tráfico', en: 'Concrete mixer · spinning drum; heavy, shoves traffic aside', rim: 0xd9dde2, rimStyle: 'truck', ram: 0.65,
    vmax: 220, power: 185, lat: 5.0, brake: 8.5, turboVmax: 270, turboDur: 5.5,
    colors: [[0xc21a1a, 0xc21a1a, 0xf2f2f2], [0xf2b705, 0x14181c, 0xe9ebee], [0x1565c0, 0x1565c0, 0xf2f2f2], [0xff6a00, 0xf2f2f2, 0x2a2d31], [0x0f7a3a, 0xf2d21a, 0xe6dcc3], [0x14181c, 0xd9f24a, 0xb9bec4]],
    shape: { style: 'hormigonera', L: 8.6, W: 2.5, H: 3.7 },
  },
  {
    id: 'quitanieves', kind: 'truck', cat: 'special', label: 'QUITANIEVES', name: 'VENTISCA 4×4', tag: 'Quitanieves · cuña y esparcidor; agarra con nieve y aparta el tráfico', en: 'Snowplough · wedge blade and spreader; grips on snow, shoves traffic aside', rim: 0xd9dde2, rimStyle: 'truck', awd: 1, ram: 0.7,
    vmax: 228, power: 200, lat: 5.2, brake: 8.8, turboVmax: 280, turboDur: 5.5,
    colors: [[0xff6a00, 0xf2d21a, 0x2a2d31], [0xf2b705, 0xc21a1a, 0x2a2d31], [0xf2f2f2, 0xff6a00, 0x1565c0], [0x1565c0, 0xf2d21a, 0xe9ebee], [0xc21a1a, 0xf2f2f2, 0x14181c], [0x0f7a3a, 0xf2d21a, 0x2a2d31]],
    shape: { style: 'quitanieves', L: 9.0, W: 2.8, H: 3.0 },
  },
  {
    id: 'helados', kind: 'truck', cat: 'special', label: 'HELADOS', name: 'POLO DE FRESA', tag: 'Furgón de helados · cucurucho gigante y musiquilla propia', en: 'Ice-cream van · giant cone and its own little tune', rim: 0xf2f2f2, rimStyle: 'steel',
    vmax: 215, power: 140, lat: 5.6, brake: 9.2, turboVmax: 262, turboDur: 5,
    colors: [[0xffc4d6, 0x9be3d0, 0xd9a35c], [0xbfe6ff, 0xffc4d6, 0xd9a35c], [0xfff1b8, 0xff9ec4, 0xd9a35c], [0xc9f2c7, 0xfff1b8, 0xd9a35c], [0xe2d1ff, 0xfff1b8, 0xd9a35c], [0xfdf6ec, 0xff8fa3, 0xd9a35c]],
    shape: { style: 'helados', L: 5.7, W: 2.1, H: 3.5 },
  },
  // loot = monedas que suelta por cada golpe que da a un coche del tráfico (no a los rivales ni a la patrulla de la carrera callejera)
  {
    id: 'blindado', kind: 'truck', cat: 'special', label: 'BLINDADO', name: 'CAUDALES B7', tag: 'Furgón blindado · suelta monedas al golpear el tráfico', en: 'Armoured cash van · drops coins when it hits traffic', rim: 0x8d9197, rimStyle: 'steel', ram: 0.55, loot: 5,
    vmax: 230, power: 210, lat: 5.6, brake: 9.4, turboVmax: 282, turboDur: 5,
    colors: [[0x5d6b78, 0xf2b705, 0x3a444d], [0x2f3a24, 0xe6dcc3, 0x23291c], [0x14181c, 0xc21a1a, 0x2a2d31], [0xb9bec4, 0x1565c0, 0x8d9197], [0x16233f, 0xd9dde2, 0x101a30], [0x6b4a2b, 0xf2d21a, 0x4a321c]],
    shape: { style: 'blindado', L: 6.0, W: 2.2, H: 2.75 },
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
  {
    id: 'hippie', kind: 'car', cat: 'legend', label: 'HIPPIE', name: 'FLORIPONDIA 68', tag: 'Furgoneta de los 60 · flores, baca y ninguna prisa', en: "'60s flower van · flowers, a roof rack and no hurry at all", rim: 0xe8eaed, rimStyle: 'steel',
    vmax: 215, power: 120, lat: 5.6, brake: 9, turboVmax: 262, turboDur: 4.5,
    colors: [[0x19a7a0, 0xff7a1a, 0xf2ead8], [0xf2a20c, 0xd8322a, 0xf2ead8], [0x7ac143, 0xf4c20d, 0xf2f2f2], [0x5b8fd9, 0xf4c20d, 0xf2f2f2], [0xd8322a, 0xf2b705, 0xf2ead8], [0x6a3fa0, 0xff7eb6, 0xf3dfa2]],
    shape: { style: 'hippie' },
  },
  {
    id: 'cuna', kind: 'car', cat: 'legend', label: 'CUÑA', name: 'ARISTA 74', tag: 'Deportivo en cuña de los 70 · bajísimo, afilado y con faros escamoteables', en: "'70s wedge sports car · very low, sharp-edged, pop-up headlights", rim: 0xd9dde2, rimStyle: 'turbine',
    vmax: 330, power: 500, lat: 8.0, brake: 12, turboVmax: 408, turboDur: 5,
    colors: [[0xd8322a, 0x14181c, 0x14181c], [0xf4c20d, 0x14181c, 0xf4c20d], [0xf2f2f2, 0xc21a1a, 0xf2f2f2], [0x14181c, 0xc9a227, 0x14181c], [0xf47a1f, 0x14181c, 0x14181c], [0x1f8a4c, 0xf2f2f2, 0x1f8a4c]],
    shape: { style: 'cuna' },
  },
  {
    id: 'espia', kind: 'car', cat: 'legend', label: 'ESPÍA', name: 'INCÓGNITO GT', tag: 'Gran turismo británico de los 60 · capó largo, cromados y llantas de radios', en: "'60s British grand tourer · long bonnet, chrome and wire wheels", rim: 0xdfe3e8, rimStyle: 'wire',
    vmax: 290, power: 360, lat: 7.1, brake: 10.8, turboVmax: 358, turboDur: 5,
    colors: [[0xb4b9bf, 0x7a1420, 0xb4b9bf], [0x0b3d2e, 0xc9a227, 0x0b3d2e], [0x15171a, 0xc21a1a, 0x15171a], [0x7a1420, 0xe6dcc3, 0x7a1420], [0x1c3f7a, 0xcfd3d8, 0x1c3f7a], [0xe6dcc3, 0x0b3d2e, 0x15171a]],
    shape: { style: 'espia' },
  },
  {
    id: 'bala', kind: 'car', cat: 'legend', label: 'AÑOS 20', name: 'BÓLIDO 1924', tag: 'Coche de carreras de los años 20 · estrecho, con cola de bala y el piloto al aire', en: '1920s racing car · narrow, boat-tailed and open to the wind', rim: 0xc9cdd2, rimStyle: 'wire',
    vmax: 262, power: 250, lat: 6.5, brake: 9, turboVmax: 322, turboDur: 5,
    colors: [[0x1f4fa8, 0xf2f2f2, 0x6b4423], [0x0b3d2e, 0xf2f2f2, 0x6b4423], [0xb3161b, 0xf2f2f2, 0x3a2a1c], [0xd9dde2, 0xf2d21a, 0x6b4423], [0xf2d21a, 0xf2f2f2, 0x3a2a1c], [0x15171a, 0xc9a227, 0x6b4423]],
    shape: { style: 'bala' },
  },
  {
    id: 'aerodes', kind: 'fly', cat: 'legend', label: 'AERODESLIZADOR', name: 'VUELO RASANTE', tag: 'Aerodeslizador · flota a un palmo del suelo y se desliza en las curvas', en: 'Hovercraft · floats a hand above the ground and slides through the bends', awd: 1,
    vmax: 268, power: 280, lat: 5.3, brake: 8.6, turboVmax: 330, turboDur: 5.5,
    colors: [[0xe8572a, 0xf2f2f2, 0xf2f2f2], [0xf2f2f2, 0x1565c0, 0x1565c0], [0xf2b705, 0x14181c, 0x14181c], [0x1c3f7a, 0xf2b705, 0xe9ebee], [0x12a88f, 0xf2f2f2, 0xf2f2f2], [0x14181c, 0xd9f24a, 0x2a2d31]],
    shape: { style: 'aerodes', hover: 0.3 },
  },
  {
    id: 'carroza', kind: 'car', cat: 'legend', label: 'CARROZA', name: 'GRAN CABALGATA', tag: 'Carroza de desfile · guirnaldas, luces de colores y una estrella gigante; lentísima', en: 'Parade float · garlands, coloured lights and a giant star; very slow', rim: 0x2a2d31, rimStyle: 'steel', ram: 0.5,
    vmax: 206, power: 105, lat: 5.0, brake: 8.2, turboVmax: 252, turboDur: 5,
    colors: [[0xc21a1a, 0xf2c21a, 0xf2f2f2], [0x1565c0, 0xf2c21a, 0xf2f2f2], [0x6a3fa0, 0xf2c21a, 0xff7eb6], [0x0f7a3a, 0xf2f2f2, 0xc21a1a], [0xff7eb6, 0xf2f2f2, 0x7ec8e3], [0x14181c, 0xf2c21a, 0xc21a1a]],
    shape: { style: 'carroza' },
  },
];

// Puesto y precio de cada vehículo: el de salida es gratis y el resto, de menos a más prestaciones
// Modos de juego, vueltas a elegir y modo pro (gasolina, neumáticos y boxes)
// career: trayectoria (lo de siempre: países, míticos y carrera callejera, con su progreso) · tt: contrarreloj (sin
// rivales ni tráfico) · single: carrera única en un circuito mítico · tour: torneo (varias carreras con puntos)
export const MODES = [['career', 'TRAYECTORIA'], ['tt', 'CONTRARRELOJ'], ['single', 'CARRERA ÚNICA'], ['tour', 'TORNEO']];
// Firmes de las pistas de especialidad (race.surf, en atlas/pistas.js). El agarre lo pone el entorno de cada pista (grip).
//   tex: textura de la pista (textures.js: surfaceTexture) · rail: protección en vez del quitamiedos (barrierTexture) y su alto
//   trail: color de la nube que levantan las ruedas (null: no levantan) · loose: cuánta · mud: lo que salpica la pantalla
//   al pisar el borde ('tierra' | 'arena' | 'nieve') · rough, shine: rugosidad y reflejo del firme (por defecto, los del asfalto)
export const SURF = {
  kart: { id: 'kart', name: 'KARTING', tex: 'kart', rail: 'tyres', railH: 0.9, trail: null, loose: 0 },
  clay: { id: 'clay', name: 'ÓVALO DE TIERRA', tex: 'clay', rail: 'wall', railH: 1.1, trail: 0xb87648, loose: 0.9, mud: 'arena', rough: 0.95, shine: 0.25 },
  dirt: { id: 'dirt', name: 'TIERRA', tex: 'dirt', rail: 'berm', railH: 1.0, trail: 0xb89a6c, loose: 0.8, mud: 'tierra', rough: 0.95, shine: 0.25 },
  ice: { id: 'ice', name: 'HIELO', tex: 'ice', rail: 'snow', railH: 1.0, trail: 0xf2f6fa, loose: 0.45, mud: 'nieve', rough: 0.22, shine: 1.5 },
  snow: { id: 'snow', name: 'NIEVE', tex: 'snow', rail: 'snow', railH: 1.0, trail: 0xf2f6fa, loose: 0.9, mud: 'nieve', rough: 0.75, shine: 0.6 },
};
export const PRO = {
  laps: [0, 3, 5, 10, 15, 20],      // vueltas a elegir (0 = las propias del circuito)
  maxKm: 160,                       // una carrera no pasa de esta distancia: en los circuitos largos no se ofrecen todas
  pitLaps: 10, pitKm: 60,           // boxes, gasolina y neumáticos: desde 10 vueltas (o 60 km de carrera), sólo en modo pro
  // Gasolina: se mide en km de autonomía. Carga de salida, como parte de la distancia de carrera (con un margen)
  fuel: [0.35, 0.5, 0.75, 1], fuelMargin: 1.25, fuelRate0: 1.12,
  fuelTurbo: 1.5, fuelLift: 0.2,    // gasto con turbo y sin gas, respecto a ir a fondo (1 km por km)
  fuelAcc: 0.0007, fuelGrip: 0.0002,     // lo que pesa cada km de gasolina a bordo: menos aceleración y menos agarre
  dry: 0.3,                         // sin gasolina el motor da esta parte de su potencia
  // Neumáticos: grip = agarre de nuevos · life = lo que duran, como parte de la distancia de carrera (así toda
  // carrera con boxes pide al menos una parada) · wet = de lluvia (agarran en mojado; en seco duran poco)
  tyres: [
    { id: 'soft', name: 'BLANDOS', grip: 1.035, life: 0.36 },
    { id: 'med', name: 'MEDIOS', grip: 1, life: 0.56 },
    { id: 'hard', name: 'DUROS', grip: 0.975, life: 0.8 },
    { id: 'wet', name: 'LLUVIA', grip: 0.93, life: 0.45, wet: true },
  ],
  wearFade: 0.03, wearCliff: 0.16,  // agarre que se pierde de forma gradual hasta el 100 % de desgaste y de golpe a partir del 70 %
  // Boxes (la calle y sus medidas, en pits.js): se recorre a pitV m/s. La parada dura pitBase más lo que más tarde de
  // las dos cosas, que se hacen a la vez: el cambio de ruedas (pitTyres) o el repostaje (pitFuel s por cada 10 % de la
  // distancia de carrera). En pro, pasar la línea del limitador a más de pitV + pitOver cuesta pitPen s parado.
  pitV: 22, pitBase: 1.2, pitTyres: 3.4, pitFuel: 0.6, pitPen: 3, pitOver: 3,
  band: 0.4,                        // en modo pro con boxes la «goma» de los rivales se queda en esta parte
  prizeK: 1.25,                     // premio en monedas en modo pro
  easyPace: 0.975,                  // en conducción fácil los rivales corren a este ritmo
  bop: 0.85,                        // equilibrio de prestaciones: cada rival corre con las del vehículo del jugador en esta parte (el resto, las suyas)
};
// Torneos: carreras seguidas en circuitos míticos con los mismos rivales; puntos por puesto y premio final
export const CUPS = [
  { id: 'clasica', name: 'COPA CLÁSICA', races: ['indianapolis', 'monza', 'silverstone', 'interlagos'] },
  { id: 'tecnica', name: 'COPA TÉCNICA', races: ['lagunaseca', 'suzuka', 'spa', 'monaco'] },
  { id: 'leyenda', name: 'COPA LEYENDA', races: ['bathurst', 'lasarthe', 'pikespeak', 'infiernoverde'] },
  { id: 'gran', name: 'GRAN TORNEO', races: ['indianapolis', 'monza', 'silverstone', 'interlagos', 'lagunaseca', 'suzuka', 'spa', 'monaco', 'bathurst', 'lasarthe', 'pikespeak', 'infiernoverde'] },
  // especialidades (grp: grupo del menú al que pertenecen)
  { id: 'karting', name: 'COPA KARTING', races: ['kribera', 'kpuerto'], grp: 'ka' },
  { id: 'tierra', name: 'COPA TIERRA', races: ['oarcilla', 'otriovalo', 'tpinar', 'trambla'], grp: 'ti' },
  { id: 'hielo', name: 'COPA HIELO', races: ['hlago', 'hnevado'], grp: 'hi' },
  { id: 'todoterreno', name: 'GRAN PREMIO TODOTERRENO', races: ['kribera', 'kpuerto', 'oarcilla', 'otriovalo', 'tpinar', 'trambla', 'hlago', 'hnevado'], grp: 'ti' },
];
export const TOUR = { points: [10, 6, 4, 3, 2, 1], coins: [400, 250, 120], stars: [2, 1, 1] };      // monedas y estrellas por carrera del torneo, según el puesto final (podio)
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

// ───────── Continentes, países y ciudades ─────────
// Los datos de cada país están en js/atlas/ (un fichero por continente; formato en atlas/kit.js). Cada país es un
// circuito de tres ciudades. MISSIONS es la lista plana, por continentes y, dentro de cada uno, de menor a mayor
// dificultad (lvl, de 0 a 7).
// name y sky (el tiempo que hace) salen ya en el idioma del juego; key conserva el nombre original
for (const [, , en] of ATLAS) addEN(en);
const city = (c) => ({ ...BASE, ...SKY[c.sky], ...LAND[c.land], ...c.o, name: tn(c.name), key: c.name, sky: t(c.o.sky || SKY[c.sky].sky) });
export const CONTINENTS = ATLAS.map(([id, name, , list]) => ({ id, key: name, name: tn(name), from: 0, n: 0, myth: list.some((d) => d.race) }));
export const MISSIONS = ATLAS.flatMap(([, , , list], ci) => [...list].sort((a, b) => a.lvl - b.lvl).map((d) => (
  { id: d.id, key: d.country, country: tn(d.country), cont: ci, lvl: d.lvl, sign: d.sign || ['#0b4aa0', '#ffffff'], cities: d.cities.map(city), alt: d.alt ? city(d.alt) : null, race: d.race || null, place: d.place ? t(d.place) : '' })));
MISSIONS.forEach((m, i) => { const c = CONTINENTS[m.cont]; if (!c.n) c.from = i; c.n++; m.pos = i - c.from; });
export const NMIS = MISSIONS.length;
// Torneos por continente: los de los circuitos míticos (arriba) y, en cada continente de países, la gira completa
// («GIRA EUROPA») y, si tiene 8 países o más, dos mitades («EUROPA I» y «EUROPA II»). cont: continente al que pertenece.
CONTINENTS.forEach((C, ci) => {
  if (C.myth) { for (const q of CUPS) if (q.cont == null && (q.grp || 'mi') === C.id) q.cont = ci; return; }
  const ids = MISSIONS.slice(C.from, C.from + C.n).map((m) => m.id), h = Math.ceil(ids.length / 2);
  if (ids.length >= 8) CUPS.push({ id: C.id + '1', name: C.key + ' I', races: ids.slice(0, h), cont: ci }, { id: C.id + '2', name: C.key + ' II', races: ids.slice(h), cont: ci });
  CUPS.push({ id: C.id, name: 'GIRA ' + C.key, races: ids, cont: ci });
});
// Lista plana de etapas: la misión m ocupa los índices m·3 … m·3+2. Detrás van las ciudades alternativas
// (MISSIONS[m].alt, una por misión como mucho): sustituyen a la ciudad central cuando el jugador toma el
// ramal izquierdo de la bifurcación. rank = dificultad de la etapa (0 … MAXRANK), según el nivel del país.
export const MAXRANK = 7 * MIS_STAGES + MIS_STAGES - 1;
export const lvlOf = (m) => MISSIONS[m].lvl;
const flat = (c, m, mi, ci, alt) => ({ ...c, country: m.country, mission: mi, idx: ci, rank: m.lvl * MIS_STAGES + ci, alt, lmAz: (ci % 2 ? 1 : -1) * c.lmAz });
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
for (const st of STAGES) if (st.road) ROADS[st.key] = st.road;      // las de los países de js/atlas/ van en su ficha (road)
for (const k of Object.keys(ROADS)) ROADS[tn(k)] = ROADS[k];      // también por el nombre traducido
export const roadOf = (name) => ROADS[name] || ['', ''];
// Color de los paneles de cada país: [fondo, texto]
export const SIGN_COLORS = MISSIONS.map((m) => m.sign);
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
