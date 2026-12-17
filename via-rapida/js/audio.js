// Sonido sintetizado con Web Audio: motor propio de cada vehículo, viento, rodadura,
// turbo, chirrido, bandas sonoras, roces y avisos. Sin ficheros de audio.
//
// El motor es un grafo fijo y pequeño que se reajusta con los datos de cada vehículo:
//   · dos osciladores con tabla de ondas (sin gas / con gas) cuyo periodo es el ciclo completo del
//     motor (720° de cigüeñal): cada cilindro es un pulso en su ángulo de encendido, así que los
//     encendidos irregulares (V8 en cruz, bicilíndrico en V, bóxer) dan solos sus medios órdenes;
//   · saturación, paso alto, dos resonancias (admisión y escape) y un paso bajo que abre con el gas;
//   · ruido de escape troceado por los pulsos, tableteo (diésel, orugas) y tres silbidos libres
//     (motor eléctrico, compresor, turbo, caja de cambios, turbina).

const clamp01 = (v) => (v > 0 ? (v > 1 ? 1 : v) : 0);     // también convierte NaN y undefined en 0
const mix = (a, b, k) => a + (b - a) * k;
const E = (n) => Array.from({ length: n }, (_, i) => (720 * i) / n);   // encendido regular de n cilindros
const XP = [1, 0.6, 0.6, 1, 0.6, 1, 1, 0.6];                           // V8 con cigüeñal en cruz: I D D I D I I D

// Valores comunes; cada vehículo sólo indica lo que cambia.
export const ENGINE_BASE = {
  cfg: 'L4', ev: false,
  fire: E(4),            // ángulos de encendido dentro del ciclo de 720° (null = sin motor de explosión)
  amp: null,             // peso de cada cilindro con gas (colectores o bancadas desiguales)
  ampOff: null,          // ídem sin gas (por defecto, igual que amp)
  un: 0.18, sk: 3,       // irregularidad entre cilindros: amplitud (±) y ángulo (±°)
  ord: null,             // refuerzo de armónicos del ciclo: { armónico: factor }
  idle: 800, red: 6500,  // régimen real (rpm) al que corresponden st.rpm = 0 y 1
  map: [0, 1],           // parte del régimen que se usa de verdad
  slur: 0,               // s de retardo del régimen (convertidor de par)
  cvt: null,             // variador: [régimen con gas a 0 km/h, a velocidad punta, sin gas a punta]
  w: [70, 45],           // duración del pulso de escape en ° de cigüeñal: sin gas / con gas
  b: [12, 30],           // brillo del pulso (armónico de corte): sin gas / con gas
  drive: [0.6, 1.2],     // saturación: sin gas / con gas
  hp: 50,                // paso alto (Hz): cuerpo del escape
  fm: [[450, 1.2, 4], [1800, 1.4, 3]],   // resonancias: [Hz, Q, dB]
  lp: [500, 4000, 0.45], // paso bajo: base + tramo·régimen·(parte sin gas … 1 con gas)
  nz: { src: 'rpm', f: [500, 1800], q: 0.8, g: [0.06, 0.3, 0.15, 0], mod: 0.7 },   // soplido: g = [base, gas, régimen, velocidad]
  clat: null,            // tableteo: { src: 'fire' | 'vrel', mul, f, q, g: [base, gas, régimen, velocidad] }
  wh: [],                // hasta 3 silbidos: { t, src, f: [Hz, Hz], pw, g: [base, gas, fuente] }; src (0..1) = 'rpm' (régimen del
                         // motor), 'gear' (régimen del juego, cae en cada marcha), 'vrel' (velocidad / punta) o 'boost' (soplado del turbo)
  lv: [0.38, 0.5, 0.12], // nivel: base + gas + régimen
  jit: [16, 5],          // temblor del régimen en centésimas de semitono: ralentí / corte
  vol: 1,                // ajuste de sonoridad (medido, para igualar vehículos)
  pops: 0,               // petardeo al soltar gas
  pv: 1.5,               // fuerza de cada petardo (antilag: más)
  jake: null,            // freno motor de camión al frenar en marcha: [nivel añadido, tableteo añadido]
  air: false,            // soplido de frenos neumáticos al soltar el freno
  turbo: { hiss: 0.12, tone: 0.035, type: 'sine', f: [1300, 900, 600] },   // turbo del juego: f = base + turbo + régimen
};

const EV_TURBO = { hiss: 0.2, tone: 0.035, type: 'triangle', f: [2100, 1500, 500] };   // siseo de plasma
const HOT_TURBO = { hiss: 0.15, tone: 0.045, type: 'sine', f: [1500, 1000, 700] };     // motores agudos: el turbo debe oírse por encima

export const ENGINES = {
  // ── coches ──
  urbano: { cfg: 'L3 1.0', fire: E(3), idle: 900, red: 6300, un: 0.24, sk: 5, w: [60, 40], b: [14, 40], drive: [0.6, 1.3],
    hp: 115, fm: [[620, 1.4, 5], [2300, 1.2, 4]], lp: [700, 3800, 0.45], jit: [22, 6],
    nz: { src: 'rpm', f: [700, 2200], q: 0.8, g: [0.06, 0.27, 0.15, 0], mod: 0.7 }, vol: 0.47 },
  lince: { cfg: 'L4 16V', idle: 950, red: 7400, un: 0.2, sk: 6, w: [55, 32], b: [16, 70], drive: [0.7, 2.0],
    hp: 70, fm: [[520, 1.6, 5], [2600, 1.8, 7]], lp: [800, 5200, 0.4], pops: 0.35,
    nz: { src: 'rpm', f: [700, 2600], q: 0.9, g: [0.06, 0.42, 0.21, 0], mod: 0.8 }, turbo: HOT_TURBO, vol: 0.38 },
  mistral: { cfg: 'L4 2.0', idle: 750, red: 6200, un: 0.1, sk: 2, w: [80, 55], b: [10, 20], drive: [0.4, 0.7],
    hp: 60, fm: [[320, 1, 4], [1200, 1, 2]], lp: [500, 2400, 0.5], jit: [10, 3], lv: [0.32, 0.48, 0.12],
    nz: { src: 'rpm', f: [400, 1300], q: 0.7, g: [0.045, 0.15, 0.09, 0], mod: 0.5 }, vol: 0.61 },
  cumbre: { cfg: 'L5 turbodiésel', fire: E(5), idle: 750, red: 4400, un: 0.25, sk: 5, w: [40, 30], b: [30, 55], drive: [0.9, 1.5],
    hp: 50, fm: [[260, 1.4, 6], [1300, 1.2, 4]], lp: [650, 2800, 0.55], jit: [14, 5],
    clat: { src: 'fire', mul: 1, f: 2400, q: 1.8, g: [0.8, 0.35, -0.35, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2600, 5600], pw: 1, g: [0, 0, 0.022] }], vol: 0.39 },
  brisa: { cfg: 'bóxer 4', fire: [0, 202, 360, 562], amp: [1, 0.7, 0.92, 0.66], idle: 850, red: 7800, un: 0.1, sk: 2,
    w: [60, 36], b: [14, 48], drive: [0.6, 1.5], hp: 60, fm: [[380, 1.5, 6], [1700, 1.4, 4]], lp: [650, 4600, 0.42], pops: 0.2,
    nz: { src: 'rpm', f: [550, 2000], q: 0.8, g: [0.06, 0.4, 0.2, 0], mod: 0.8 }, vol: 0.4 },
  halcon: { cfg: 'bóxer 6', fire: E(6), idle: 950, red: 9000, un: 0.14, sk: 3, w: [50, 30], b: [18, 80], drive: [0.7, 1.8],
    hp: 70, fm: [[820, 2.5, 8], [2900, 3, 8]], lp: [900, 6500, 0.4], pops: 0.5, jit: [12, 4],
    nz: { src: 'rpm', f: [800, 3000], q: 1, g: [0.08, 0.42, 0.25, 0], mod: 0.8 }, turbo: HOT_TURBO, vol: 0.3 },
  tormenta: { cfg: 'V8 en cruz', fire: E(8), amp: XP, idle: 700, red: 6200, un: 0.15, sk: 6, w: [70, 48], b: [10, 30], drive: [0.9, 1.6],
    ord: { 4: 1.5 }, hp: 35, fm: [[160, 1.2, 7], [900, 1, 3]], lp: [450, 3200, 0.5], pops: 0.3, jit: [30, 6],
    nz: { src: 'rpm', f: [350, 1300], q: 0.7, g: [0.16, 0.54, 0.27, 0], mod: 0.9 }, vol: 0.32 },
  aguila: { cfg: 'V12', fire: E(12), amp: [1, 0.88, 1, 0.88, 1, 0.88, 1, 0.88, 1, 0.88, 1, 0.88], idle: 900, red: 8200, un: 0.08, sk: 2,
    w: [70, 50], b: [26, 60], drive: [0.5, 1.1], hp: 50, fm: [[420, 1.2, 4], [1500, 1.5, 5]], lp: [700, 5200, 0.45], jit: [8, 3],
    nz: { src: 'rpm', f: [600, 2200], q: 0.8, g: [0.06, 0.29, 0.21, 0], mod: 0.5 }, vol: 0.3 },
  rayo: { cfg: 'eléctrico', ev: true, fire: null, lv: [0.36, 0.64, 0], turbo: EV_TURBO,
    nz: { src: 'rpm', f: [900, 3200], q: 0.7, g: [0, 0.09, 0.09, 0], mod: 0 },
    wh: [{ t: 'sine', src: 'rpm', f: [110, 1250], pw: 0.85, g: [0.05, 0.05, 0.22] },         // orden del motor
      { t: 'triangle', src: 'rpm', f: [296, 3360], pw: 0.85, g: [0.015, 0.035, 0.09] },   // engranaje de la reductora (×2,69: no es un armónico)
      { t: 'sine', src: 'rpm', f: [55, 625], pw: 0.85, g: [0.03, 0.03, 0.05] }], vol: 0.45 },
  titan: { cfg: 'V10', fire: E(10), amp: [1, 0.72, 1, 0.72, 1, 0.72, 1, 0.72, 1, 0.72], idle: 1000, red: 9200, un: 0.12, sk: 3,
    w: [52, 30], b: [30, 110], drive: [0.8, 2.0], hp: 70, fm: [[650, 2, 6], [2400, 2.2, 8]], lp: [900, 7000, 0.4], pops: 0.4, jit: [10, 3],
    nz: { src: 'rpm', f: [900, 3400], q: 1, g: [0.11, 0.54, 0.38, 0], mod: 0.7 }, turbo: HOT_TURBO, vol: 0.22 },
  flecha: { cfg: 'V8 plano de competición', fire: E(8), idle: 4000, red: 18500, un: 0.16, sk: 3, w: [45, 28], b: [40, 120], drive: [0.9, 2.2],
    hp: 120, fm: [[1100, 2, 6], [3400, 2.5, 7]], lp: [1500, 9000, 0.45], pops: 0.5, jit: [6, 2],
    nz: { src: 'rpm', f: [1500, 4500], q: 1, g: [0.11, 0.49, 0.38, 0], mod: 0.6 },
    wh: [{ t: 'triangle', src: 'gear', f: [900, 3800], pw: 1, g: [0, 0.006, 0.02] }], turbo: HOT_TURBO, vol: 0.22 },
  // ── motos ──
  ciclon: { cfg: 'monocilíndrico 125 con variador', fire: [0], idle: 1700, red: 8600, cvt: [0.6, 0.93, 0.5], slur: 0.18, un: 0, sk: 0,
    w: [38, 26], b: [30, 70], drive: [0.9, 1.8], hp: 120, fm: [[480, 1.6, 6], [1900, 1.3, 5]], lp: [650, 3600, 0.5], jit: [25, 8],
    nz: { src: 'rpm', f: [600, 2000], q: 0.8, g: [0.05, 0.2, 0.1, 0], mod: 0.9 },
    wh: [{ t: 'triangle', src: 'vrel', f: [240, 720], pw: 1, g: [0, 0.01, 0.03] }], vol: 0.6 },
  avispa: { cfg: 'bicilíndrico en paralelo 650 (180°)', fire: [0, 180], idle: 1300, red: 10200, un: 0.1, sk: 2, w: [45, 28], b: [26, 80], drive: [0.8, 1.7],
    hp: 70, fm: [[420, 1.5, 6], [2100, 1.5, 5]], lp: [700, 5000, 0.42], pops: 0.25,
    nz: { src: 'rpm', f: [600, 2400], q: 0.9, g: [0.06, 0.3, 0.18, 0], mod: 0.9 }, vol: 0.44 },
  trueno: { cfg: 'bicilíndrico en V a 45°', fire: [0, 315], idle: 850, red: 5600, un: 0.1, sk: 0, w: [36, 27], b: [36, 80], drive: [1.0, 1.7],
    hp: 48, fm: [[170, 1.3, 6], [750, 1.2, 5]], lp: [650, 3200, 0.55], jit: [35, 8],
    nz: { src: 'rpm', f: [300, 1100], q: 0.7, g: [0.09, 0.33, 0.12, 0], mod: 1 }, vol: 0.56 },
  centella: { cfg: 'L4 1000', idle: 1300, red: 14200, un: 0.2, sk: 4, w: [36, 22], b: [40, 140], drive: [0.9, 2.2],
    hp: 140, fm: [[520, 1.5, 5], [3900, 2, 8]], lp: [1200, 9000, 0.4], pops: 0.3, jit: [12, 3],
    nz: { src: 'rpm', f: [1200, 4200], q: 0.9, g: [0.06, 0.4, 0.3, 0], mod: 0.8 }, turbo: HOT_TURBO, vol: 0.31 },
  // ── especiales ──
  chispa: { cfg: 'eléctrico de buje', ev: true, fire: null, lv: [0.4, 0.6, 0], turbo: EV_TURBO,
    nz: { src: 'rpm', f: [1200, 2600], q: 0.8, g: [0, 0.06, 0.15, 0], mod: 0 },
    wh: [{ t: 'triangle', src: 'rpm', f: [170, 980], pw: 0.9, g: [0.04, 0.05, 0.2] },
      { t: 'sine', src: 'rpm', f: [408, 2350], pw: 0.9, g: [0, 0.03, 0.07] },
      { t: 'square', src: 'rpm', f: [85, 490], pw: 0.9, g: [0.008, 0.015, 0.02] }], vol: 0.49 },
  mosquito: { cfg: 'monocilíndrico de 2 tiempos', fire: [0, 360], ampOff: [1, 0.4], idle: 2200, red: 14500, un: 0.12, sk: 2,
    w: [30, 20], b: [40, 110], drive: [1.2, 2.2], hp: 150, fm: [[1250, 3.5, 10], [3300, 2.5, 7]], lp: [1200, 7000, 0.5], jit: [30, 10],
    nz: { src: 'rpm', f: [1200, 3800], q: 1, g: [0.12, 0.48, 0.24, 0], mod: 0.8 }, turbo: HOT_TURBO, vol: 0.43 },
  coloso: { cfg: 'L6 diésel de 13 litros', fire: E(6), idle: 600, red: 2300, un: 0.2, sk: 4, w: [30, 24], b: [40, 70], drive: [1.1, 1.7],
    hp: 52, fm: [[190, 1.3, 6], [850, 1, 5]], lp: [650, 2400, 0.6], jit: [12, 5], air: true,
    clat: { src: 'fire', mul: 1, f: 2100, q: 1.6, g: [0.75, 0.4, -0.2, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2200, 5200], pw: 1, g: [0, 0, 0.06] }],
    turbo: { hiss: 0.1, tone: 0.05, type: 'sine', f: [2400, 1400, 500] }, vol: 0.32 },
  linea: { cfg: 'L4 diésel con cambio automático', idle: 650, red: 2500, map: [0.08, 0.86], slur: 0.22, un: 0.2, sk: 4, w: [40, 32], b: [26, 40], drive: [0.7, 1.1],
    hp: 55, fm: [[240, 2.2, 9], [700, 1, 3]], lp: [520, 1700, 0.65], jit: [12, 5], air: true,
    clat: { src: 'fire', mul: 1, f: 1700, q: 1.5, g: [0.45, 0.2, -0.15, 0] },
    wh: [{ t: 'triangle', src: 'gear', f: [280, 1050], pw: 1, g: [0, 0.008, 0.035] }], vol: 0.41 },
  goliat: { cfg: 'V8 en cruz con compresor', fire: E(8), amp: XP, idle: 1100, red: 7600, un: 0.25, sk: 8, w: [42, 30], b: [24, 90], drive: [1.4, 2.6],
    ord: { 4: 1.4 }, hp: 40, fm: [[240, 1.3, 7], [1300, 1.3, 6]], lp: [700, 5200, 0.5], pops: 0.6, jit: [40, 8],
    nz: { src: 'rpm', f: [500, 2200], q: 0.7, g: [0.24, 0.77, 0.38, 0], mod: 1 },
    wh: [{ t: 'triangle', src: 'rpm', f: [150, 1000], pw: 1, g: [0.01, 0.02, 0.03] },
      { t: 'sine', src: 'rpm', f: [520, 3600], pw: 1, g: [0.008, 0.012, 0.03] }],
    turbo: { hiss: 0.17, tone: 0.05, type: 'sawtooth', f: [900, 500, 1500] }, vol: 0.27 },
  acorazado: { cfg: 'V12 diésel, turbina y orugas', fire: E(12), idle: 600, red: 2600, un: 0.15, sk: 4, w: [44, 34], b: [40, 70], drive: [1.0, 1.5],
    hp: 45, fm: [[150, 1.2, 6], [650, 1, 5]], lp: [600, 2200, 0.65], jit: [10, 4],
    clat: { src: 'vrel', mul: 190, f: 1500, q: 1.2, g: [0, 0, 0, 2.2] },
    wh: [{ t: 'sine', src: 'boost', f: [1500, 4200], pw: 1, g: [0.004, 0, 0.03] },
      { t: 'triangle', src: 'vrel', f: [110, 680], pw: 1, g: [0, 0, 0.03] }], vol: 0.27 },
  aero: { cfg: 'eléctrico de rotores carenados', ev: true, fire: E(14), idle: 2600, red: 6400, un: 0.12, sk: 2, w: [30, 30], b: [20, 34], drive: [0.5, 0.8],
    hp: 90, fm: [[380, 1, 3], [2400, 0.8, 4]], lp: [1500, 5000, 0.7], jit: [5, 3], lv: [0.45, 0.4, 0.15], turbo: { ...EV_TURBO, hiss: 0.27 },
    nz: { src: 'vrel', f: [400, 1800], q: 0.6, g: [0.09, 0.12, 0, 0.4], mod: 0.15 },
    wh: [{ t: 'triangle', src: 'rpm', f: [314, 773], pw: 1, g: [0.05, 0.03, 0.03] },
      { t: 'sine', src: 'rpm', f: [1700, 5200], pw: 1, g: [0.006, 0.006, 0.02] }], vol: 0.35 },
  // ── ampliación 0.8: coches ──
  vector: { cfg: 'V6 biturbo híbrido', fire: [0, 90, 240, 330, 480, 570], idle: 1800, red: 9000, un: 0.1, sk: 2, w: [44, 28], b: [34, 120], drive: [0.8, 1.9],
    hp: 90, fm: [[700, 1.8, 6], [2700, 2, 7]], lp: [1100, 7500, 0.45], pops: 0.3, jit: [8, 3],
    nz: { src: 'rpm', f: [1000, 3600], q: 1, g: [0.08, 0.45, 0.3, 0], mod: 0.6 },
    wh: [{ t: 'sine', src: 'vrel', f: [500, 3400], pw: 0.8, g: [0.006, 0.02, 0.05] },      // motor eléctrico del eje
      { t: 'sine', src: 'boost', f: [3000, 6800], pw: 1, g: [0, 0, 0.03] },
      { t: 'triangle', src: 'gear', f: [700, 2600], pw: 1, g: [0, 0.004, 0.015] }], turbo: { ...HOT_TURBO, hiss: 0.2 }, vol: 0.29 },
  grava: { cfg: 'L4 turbo con antilag', idle: 1500, red: 8000, un: 0.25, sk: 7, w: [42, 26], b: [30, 100], drive: [1.1, 2.4],
    hp: 80, fm: [[450, 1.6, 6], [2000, 1.6, 7]], lp: [900, 6000, 0.5], pops: 1.5, pv: 2.4, jit: [20, 6],
    nz: { src: 'rpm', f: [700, 2800], q: 0.8, g: [0.1, 0.5, 0.25, 0], mod: 0.9 },
    wh: [{ t: 'sine', src: 'boost', f: [2800, 6200], pw: 1, g: [0, 0, 0.045] }], turbo: HOT_TURBO, vol: 0.32 },
  stock: { cfg: 'V8 atmosférico de varillas', fire: E(8), amp: [1, 0.78, 0.78, 1, 0.78, 1, 1, 0.78], idle: 1100, red: 9200, un: 0.2, sk: 6,
    w: [40, 26], b: [34, 120], drive: [1.3, 2.6], hp: 55, fm: [[330, 1.4, 6], [1600, 1.5, 7]], lp: [900, 6800, 0.5], pops: 0.5, jit: [28, 6],
    lv: [0.42, 0.5, 0.12], nz: { src: 'rpm', f: [600, 2600], q: 0.7, g: [0.2, 0.8, 0.4, 0], mod: 0.9 }, turbo: { ...HOT_TURBO, hiss: 0.2 }, vol: 0.25 },
  saeta: { cfg: 'V6 biturbo de competición', fire: E(6), idle: 3000, red: 12200, un: 0.1, sk: 2, w: [46, 30], b: [30, 90], drive: [0.9, 2.0],
    hp: 110, fm: [[900, 2, 6], [2300, 2, 6]], lp: [1200, 6500, 0.45], pops: 0.4, jit: [6, 2],
    nz: { src: 'rpm', f: [1200, 3800], q: 1, g: [0.1, 0.45, 0.3, 0], mod: 0.6 },
    wh: [{ t: 'sine', src: 'boost', f: [3200, 7000], pw: 1, g: [0, 0, 0.04] },
      { t: 'triangle', src: 'gear', f: [800, 3000], pw: 1, g: [0, 0.005, 0.018] }], turbo: { ...HOT_TURBO, hiss: 0.2 }, vol: 0.27 },
  duna: { cfg: 'V8 turbodiésel de competición', fire: E(8), amp: XP, idle: 800, red: 5000, un: 0.2, sk: 5, w: [36, 26], b: [40, 90], drive: [1.2, 2.1],
    hp: 60, fm: [[290, 1.4, 6], [1400, 1.4, 6]], lp: [800, 4600, 0.55], jit: [14, 5],
    nz: { src: 'rpm', f: [450, 1700], q: 0.7, g: [0.1, 0.4, 0.2, 0], mod: 0.9 },
    clat: { src: 'fire', mul: 1, f: 2300, q: 1.6, g: [0.4, 0.2, -0.25, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2400, 6000], pw: 1, g: [0, 0, 0.07] }],
    turbo: { hiss: 0.12, tone: 0.05, type: 'sine', f: [2200, 1400, 500] }, vol: 0.28 },
  alisio: { cfg: 'V6 atmosférico', fire: E(6), amp: [1, 0.82, 1, 0.82, 1, 0.82], idle: 700, red: 6800, un: 0.1, sk: 2, w: [75, 52], b: [12, 26], drive: [0.45, 0.9],
    hp: 55, fm: [[350, 1.2, 4], [1100, 1.2, 3]], lp: [520, 3000, 0.5], jit: [9, 3],
    nz: { src: 'rpm', f: [450, 1500], q: 0.7, g: [0.045, 0.18, 0.1, 0], mod: 0.5 }, vol: 0.42 },
  silueta: { cfg: 'L6', fire: E(6), idle: 650, red: 7200, un: 0.05, sk: 1, w: [60, 40], b: [22, 60], drive: [0.5, 1.2],
    hp: 60, fm: [[520, 1.5, 5], [2200, 1.6, 5]], lp: [700, 5000, 0.42], jit: [7, 2],
    nz: { src: 'rpm', f: [600, 2200], q: 0.8, g: [0.04, 0.2, 0.14, 0], mod: 0.4 }, vol: 0.4 },
  // ── coches de calle ──
  tuner: { cfg: 'L6 biturbo preparado', fire: E(6), idle: 950, red: 8200, un: 0.1, sk: 3, w: [50, 32], b: [26, 84], drive: [0.9, 2.0],
    hp: 75, fm: [[480, 1.5, 6], [2100, 1.7, 6]], lp: [850, 6000, 0.45], pops: 1.1, pv: 1.8, jit: [10, 3],
    nz: { src: 'rpm', f: [650, 2600], q: 0.8, g: [0.07, 0.36, 0.22, 0], mod: 0.6 },
    wh: [{ t: 'sine', src: 'boost', f: [3000, 6800], pw: 1, g: [0, 0, 0.05] }], turbo: HOT_TURBO, vol: 0.33 },
  derrape: { cfg: 'L4 turbo de escape libre', idle: 1200, red: 8000, un: 0.2, sk: 6, w: [44, 28], b: [30, 96], drive: [1.1, 2.3],
    hp: 80, fm: [[430, 1.5, 6], [1900, 1.6, 7]], lp: [900, 6000, 0.5], pops: 1.3, pv: 2.1, jit: [18, 5],
    nz: { src: 'rpm', f: [700, 2700], q: 0.8, g: [0.1, 0.48, 0.25, 0], mod: 0.9 },
    wh: [{ t: 'sine', src: 'boost', f: [2800, 6200], pw: 1, g: [0, 0, 0.04] }], turbo: HOT_TURBO, vol: 0.32 },
  lowrider: { cfg: 'V8 de bloque pequeño, tranquilo', fire: E(8), amp: XP, idle: 600, red: 4800, un: 0.14, sk: 5, w: [80, 58], b: [9, 20], drive: [0.6, 1.0],
    ord: { 4: 1.4 }, hp: 36, fm: [[150, 1.2, 6], [620, 1, 3]], lp: [360, 1900, 0.55], jit: [26, 6], lv: [0.3, 0.45, 0.1],
    nz: { src: 'rpm', f: [300, 1000], q: 0.7, g: [0.06, 0.2, 0.1, 0], mod: 0.8 }, vol: 0.42 },
  hotrod: { cfg: 'V8 en cruz con compresor y escapes laterales', fire: E(8), amp: XP, idle: 1000, red: 7000, un: 0.25, sk: 8, w: [44, 30], b: [24, 88], drive: [1.4, 2.5],
    ord: { 4: 1.45 }, hp: 40, fm: [[220, 1.3, 7], [1200, 1.3, 6]], lp: [680, 5000, 0.5], pops: 0.7, jit: [40, 8],
    nz: { src: 'rpm', f: [480, 2100], q: 0.7, g: [0.24, 0.74, 0.36, 0], mod: 1 },
    wh: [{ t: 'triangle', src: 'rpm', f: [140, 930], pw: 1, g: [0.01, 0.02, 0.03] },
      { t: 'sine', src: 'rpm', f: [500, 3300], pw: 1, g: [0.008, 0.012, 0.028] }], vol: 0.3 },
  dragster: { cfg: 'V8 sobrealimentado de aceleración', fire: E(8), amp: XP, idle: 1900, red: 8600, un: 0.3, sk: 9, w: [38, 26], b: [30, 110], drive: [1.6, 2.8],
    ord: { 4: 1.5 }, hp: 48, fm: [[260, 1.4, 8], [1500, 1.4, 7]], lp: [800, 6000, 0.5], pops: 0.9, jit: [46, 9],
    nz: { src: 'rpm', f: [550, 2500], q: 0.7, g: [0.3, 0.85, 0.42, 0], mod: 1 },
    wh: [{ t: 'triangle', src: 'rpm', f: [190, 1150], pw: 1, g: [0.012, 0.024, 0.034] },
      { t: 'sine', src: 'rpm', f: [640, 4100], pw: 1, g: [0.01, 0.014, 0.032] }], vol: 0.27 },
  pickup: { cfg: 'V8 en cruz de gran cilindrada', fire: E(8), amp: XP, idle: 650, red: 5600, un: 0.16, sk: 6, w: [72, 50], b: [10, 28], drive: [0.9, 1.5],
    ord: { 4: 1.5 }, hp: 34, fm: [[150, 1.2, 7], [820, 1, 3]], lp: [420, 2900, 0.52], pops: 0.2, jit: [30, 6],
    nz: { src: 'rpm', f: [330, 1200], q: 0.7, g: [0.14, 0.48, 0.24, 0], mod: 0.9 }, vol: 0.34 },
  limusina: { cfg: 'V8 grande y silencioso', fire: E(8), amp: [1, 0.9, 0.9, 1, 0.9, 1, 1, 0.9], idle: 560, red: 4600, un: 0.06, sk: 2, w: [88, 68], b: [7, 14], drive: [0.35, 0.6],
    hp: 40, fm: [[150, 1.1, 4], [460, 1, 3]], lp: [300, 1400, 0.55], jit: [10, 3], lv: [0.3, 0.45, 0.1],
    nz: { src: 'rpm', f: [300, 850], q: 0.7, g: [0.025, 0.09, 0.045, 0], mod: 0.4 }, vol: 0.46 },
  reparto: { cfg: 'L4 turbodiésel de furgón de reparto', idle: 780, red: 4000, un: 0.24, sk: 5, w: [40, 30], b: [28, 50], drive: [0.9, 1.5],
    hp: 55, fm: [[230, 1.4, 6], [1100, 1.2, 4]], lp: [600, 2500, 0.58], jit: [15, 5],
    clat: { src: 'fire', mul: 1, f: 2200, q: 1.7, g: [0.8, 0.38, -0.3, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2400, 5200], pw: 1, g: [0, 0, 0.026] }], vol: 0.39 },
  ultimo: { cfg: 'V8 grande de bajo régimen', fire: E(8), amp: [1, 0.85, 0.85, 1, 0.85, 1, 1, 0.85], idle: 550, red: 4500, un: 0.1, sk: 3, w: [85, 65], b: [8, 16], drive: [0.4, 0.7],
    hp: 40, fm: [[150, 1.1, 5], [480, 1, 3]], lp: [320, 1500, 0.55], jit: [14, 4], lv: [0.3, 0.45, 0.1],
    nz: { src: 'rpm', f: [300, 900], q: 0.7, g: [0.03, 0.1, 0.05, 0], mod: 0.5 }, vol: 0.46 },
  // ── leyendas ──
  pionero: { cfg: 'L4 de 2,9 litros y válvulas laterales, lento y petardeante', idle: 480, red: 2200, un: 0.3, sk: 8, w: [60, 46], b: [10, 22], drive: [0.8, 1.4],
    hp: 40, fm: [[210, 1.4, 6], [760, 1.2, 4]], lp: [420, 1700, 0.6], pops: 0.6, jit: [45, 12],
    nz: { src: 'rpm', f: [300, 900], q: 0.7, g: [0.08, 0.28, 0.1, 0], mod: 1 },
    clat: { src: 'fire', mul: 1, f: 1500, q: 1.4, g: [0.3, 0.15, 0.1, 0] }, vol: 0.5 },
  gaviota: { cfg: 'V6 a 90° de encendido irregular', fire: [0, 90, 240, 330, 480, 570], idle: 800, red: 6200, un: 0.12, sk: 3, w: [66, 44], b: [14, 36], drive: [0.5, 1.1],
    hp: 55, fm: [[330, 1.3, 5], [1250, 1.2, 4]], lp: [560, 3400, 0.5], jit: [12, 4],
    nz: { src: 'rpm', f: [450, 1600], q: 0.7, g: [0.05, 0.22, 0.12, 0], mod: 0.6 }, vol: 0.4 },
  grupob: { cfg: 'L5 turbo de rally, con silbido y petardeo', fire: E(5), idle: 1400, red: 8200, un: 0.22, sk: 6, w: [44, 27], b: [28, 95], drive: [1.1, 2.3],
    hp: 75, fm: [[420, 1.7, 7], [1750, 1.6, 7]], lp: [900, 6000, 0.5], pops: 1.3, pv: 2.2, jit: [20, 6],
    nz: { src: 'rpm', f: [650, 2600], q: 0.8, g: [0.1, 0.5, 0.25, 0], mod: 0.9 },
    wh: [{ t: 'sine', src: 'boost', f: [2400, 6400], pw: 1, g: [0, 0, 0.07] },
      { t: 'triangle', src: 'gear', f: [600, 2200], pw: 1, g: [0, 0.004, 0.015] }], turbo: { ...HOT_TURBO, hiss: 0.2 }, vol: 0.31 },
  plata: { cfg: 'L8 de competición de 2,5 litros', fire: E(8), idle: 1800, red: 8700, un: 0.1, sk: 2, w: [44, 28], b: [30, 100], drive: [0.9, 2.1],
    hp: 85, fm: [[620, 1.9, 6], [2100, 2, 7]], lp: [1000, 6800, 0.45], pops: 0.4, jit: [9, 3],
    nz: { src: 'rpm', f: [900, 3200], q: 0.9, g: [0.1, 0.48, 0.3, 0], mod: 0.7 },
    wh: [{ t: 'triangle', src: 'gear', f: [500, 2000], pw: 1, g: [0, 0.005, 0.016] }], turbo: HOT_TURBO, vol: 0.26 },
  recluta: { cfg: 'L4 de 2,2 litros y válvulas laterales, con reductora', idle: 650, red: 4000, un: 0.22, sk: 5, w: [58, 42], b: [12, 30], drive: [0.8, 1.4],
    hp: 48, fm: [[250, 1.4, 6], [1000, 1.2, 4]], lp: [520, 2600, 0.55], jit: [22, 7],
    nz: { src: 'rpm', f: [400, 1400], q: 0.7, g: [0.07, 0.3, 0.13, 0], mod: 0.9 },
    wh: [{ t: 'triangle', src: 'gear', f: [260, 900], pw: 1, g: [0, 0.008, 0.03] }], vol: 0.45 },
  burbuja: { cfg: 'monocilíndrico 250 de 4 tiempos refrigerado por aire', fire: [0], idle: 1100, red: 5800, un: 0, sk: 0, w: [40, 30], b: [24, 56], drive: [1.0, 1.8],
    hp: 95, fm: [[320, 1.5, 6], [1200, 1.4, 5]], lp: [600, 2800, 0.55], jit: [28, 9],
    nz: { src: 'rpm', f: [500, 1700], q: 0.8, g: [0.06, 0.24, 0.1, 0], mod: 0.9 },
    clat: { src: 'fire', mul: 2, f: 2800, q: 1.5, g: [0.25, 0.12, 0.18, 0] }, vol: 0.56 },
  // ── ampliación 0.8: motos ──
  tandem: { cfg: 'bóxer bicilíndrico refrigerado por aire', fire: [0, 360], amp: [1, 0.82], idle: 900, red: 6500, un: 0.08, sk: 3, w: [44, 32], b: [26, 60], drive: [0.9, 1.6],
    hp: 55, fm: [[220, 1.3, 6], [900, 1.2, 4]], lp: [600, 3400, 0.5], jit: [22, 7],
    nz: { src: 'rpm', f: [400, 1500], q: 0.7, g: [0.08, 0.3, 0.12, 0], mod: 0.9 },
    clat: { src: 'fire', mul: 1, f: 3200, q: 2, g: [0.3, 0.1, 0.1, 0] }, vol: 0.52 },
  petardo: { cfg: 'monocilíndrico 49 de 2 tiempos con variador', fire: [0, 360], ampOff: [1, 0.3], idle: 1800, red: 9000, cvt: [0.62, 0.95, 0.5], slur: 0.15, un: 0.15, sk: 3,
    w: [26, 18], b: [40, 100], drive: [1.2, 2.2], hp: 320, fm: [[1500, 3, 9], [3300, 2, 6]], lp: [1400, 5500, 0.5], jit: [35, 12],
    nz: { src: 'rpm', f: [1500, 3600], q: 1, g: [0.12, 0.45, 0.2, 0], mod: 0.8 }, turbo: HOT_TURBO, vol: 0.41 },
  dolce: { cfg: 'monocilíndrico 150 de 2 tiempos', fire: [0, 360], ampOff: [1, 0.35], idle: 1300, red: 7000, un: 0.12, sk: 3, w: [34, 24], b: [30, 80], drive: [1.0, 1.9],
    hp: 110, fm: [[650, 2.5, 8], [1900, 2, 5]], lp: [800, 4200, 0.5], jit: [28, 9],
    nz: { src: 'rpm', f: [700, 2400], q: 0.9, g: [0.1, 0.4, 0.18, 0], mod: 0.9 },
    wh: [{ t: 'triangle', src: 'gear', f: [200, 700], pw: 1, g: [0, 0.006, 0.02] }], vol: 0.49 },
  cupula: { cfg: 'monocilíndrico 200 de 4 tiempos con variador', fire: [0], idle: 1400, red: 7600, cvt: [0.5, 0.86, 0.45], slur: 0.2, un: 0, sk: 0, w: [44, 32], b: [24, 50], drive: [0.8, 1.5],
    hp: 80, fm: [[330, 1.5, 6], [1300, 1.3, 4]], lp: [550, 2800, 0.5], jit: [20, 7],
    nz: { src: 'rpm', f: [450, 1500], q: 0.8, g: [0.04, 0.16, 0.08, 0], mod: 0.8 },
    wh: [{ t: 'triangle', src: 'vrel', f: [180, 560], pw: 1, g: [0, 0.012, 0.035] }], vol: 0.63 },
  salto: { cfg: 'monocilíndrico 450 de 4 tiempos', fire: [0], idle: 1900, red: 11500, un: 0, sk: 0, w: [34, 25], b: [50, 130], drive: [1.3, 2.6],
    hp: 95, fm: [[380, 1.4, 6], [1500, 1.4, 7]], lp: [1000, 7000, 0.5], pops: 0.5, jit: [22, 6],
    nz: { src: 'rpm', f: [700, 3000], q: 0.8, g: [0.1, 0.45, 0.2, 0], mod: 0.6 }, turbo: HOT_TURBO, vol: 0.47 },
  trio: { cfg: 'bóxer 6', fire: E(6), amp: [1, 0.9, 0.94, 1, 0.9, 0.94], idle: 800, red: 6000, un: 0.06, sk: 1, w: [70, 50], b: [14, 30], drive: [0.5, 0.9],
    hp: 85, fm: [[260, 1.3, 5], [900, 1, 2]], lp: [450, 2300, 0.5], jit: [8, 3],
    nz: { src: 'rpm', f: [400, 1300], q: 0.7, g: [0.04, 0.14, 0.08, 0], mod: 0.5 },
    wh: [{ t: 'triangle', src: 'gear', f: [300, 1100], pw: 1, g: [0, 0.004, 0.014] }], vol: 0.39 },
  arpon: { cfg: 'tricilíndrico en línea 900', fire: E(3), idle: 1200, red: 11500, un: 0.12, sk: 3, w: [42, 26], b: [30, 110], drive: [0.9, 2.0],
    hp: 85, fm: [[560, 1.8, 6], [2500, 2, 7]], lp: [900, 6800, 0.42], pops: 0.35, jit: [14, 4],
    nz: { src: 'rpm', f: [800, 3200], q: 0.9, g: [0.07, 0.36, 0.24, 0], mod: 0.8 }, turbo: HOT_TURBO, vol: 0.38 },
  forajido: { cfg: 'bicilíndrico en V 1600', fire: [0, 315], ampOff: [1, 0.5], idle: 600, red: 4600, un: 0.1, sk: 0, w: [38, 29], b: [44, 100], drive: [1.3, 2.3],
    hp: 42, fm: [[300, 1.6, 7], [1600, 1.5, 9]], lp: [1100, 5500, 0.65], pops: 0.5, jit: [55, 10],
    nz: { src: 'rpm', f: [500, 2200], q: 0.7, g: [0.2, 0.7, 0.25, 0], mod: 0.7 }, turbo: { ...HOT_TURBO, hiss: 0.19 }, vol: 0.34 },
  // ── vehículos ligeros y de ocio ──
  autocaravana: { cfg: 'L4 2.3 turbodiésel de autocaravana, cargado y tranquilo', idle: 780, red: 3900, un: 0.22, sk: 5, w: [42, 31], b: [26, 46], drive: [0.9, 1.4],
    hp: 52, fm: [[220, 1.4, 6], [1050, 1.2, 4]], lp: [580, 2400, 0.58], jit: [14, 5],
    clat: { src: 'fire', mul: 1, f: 2200, q: 1.7, g: [0.7, 0.32, -0.3, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2400, 5200], pw: 1, g: [0, 0, 0.026] }], vol: 0.37 },
  escolar: { cfg: 'V8 diésel de 7 litros con cambio automático', fire: E(8), amp: XP, idle: 620, red: 2800, map: [0.06, 0.88], slur: 0.2, un: 0.2, sk: 4, w: [36, 28], b: [30, 52], drive: [0.9, 1.4],
    hp: 48, fm: [[180, 1.6, 8], [760, 1, 4]], lp: [560, 2000, 0.62], jit: [14, 5], air: true,
    clat: { src: 'fire', mul: 1, f: 1900, q: 1.5, g: [0.55, 0.28, -0.18, 0] },
    wh: [{ t: 'triangle', src: 'gear', f: [240, 900], pw: 1, g: [0, 0.008, 0.03] }], vol: 0.31 },
  tractor: { cfg: 'L4 diésel agrícola de 4,5 litros: lento, con mucho tableteo y silbido de turbo', idle: 800, red: 2400, un: 0.28, sk: 6, w: [34, 26], b: [34, 60], drive: [1.1, 1.7],
    hp: 50, fm: [[170, 1.5, 8], [820, 1.2, 5]], lp: [600, 2100, 0.62], jit: [20, 7],
    clat: { src: 'fire', mul: 1, f: 2000, q: 1.5, g: [0.9, 0.4, -0.2, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2000, 4600], pw: 1, g: [0, 0, 0.04] },
      { t: 'triangle', src: 'vrel', f: [120, 520], pw: 1, g: [0, 0, 0.03] }],            // zumbido de los tacos sobre el asfalto
    turbo: { hiss: 0.1, tone: 0.05, type: 'sine', f: [2200, 1300, 500] }, vol: 0.31 },
  golf: { cfg: 'eléctrico de 48 V con reductora: zumbido grave y poco más', ev: true, fire: null, lv: [0.4, 0.6, 0], turbo: EV_TURBO,
    nz: { src: 'rpm', f: [600, 1500], q: 0.8, g: [0, 0.04, 0.08, 0], mod: 0 },
    wh: [{ t: 'triangle', src: 'rpm', f: [95, 520], pw: 0.9, g: [0.04, 0.05, 0.17] },
      { t: 'sine', src: 'rpm', f: [250, 1370], pw: 0.9, g: [0, 0.03, 0.06] },
      { t: 'square', src: 'rpm', f: [47, 260], pw: 0.9, g: [0.008, 0.012, 0.016] }], vol: 0.48 },
  quad: { cfg: 'monocilíndrico 700 de 4 tiempos', fire: [0], idle: 1500, red: 9200, un: 0, sk: 0, w: [36, 26], b: [44, 110], drive: [1.3, 2.4],
    hp: 80, fm: [[300, 1.4, 7], [1250, 1.4, 7]], lp: [900, 6000, 0.5], pops: 0.45, jit: [26, 7],
    nz: { src: 'rpm', f: [600, 2600], q: 0.8, g: [0.1, 0.45, 0.2, 0], mod: 0.7 }, turbo: HOT_TURBO, vol: 0.46 },
  cafe: { cfg: 'bicilíndrico en paralelo 750 (360°) refrigerado por aire, con megáfonos', fire: [0, 360], amp: [1, 0.88], idle: 1100, red: 8200, un: 0.1, sk: 3, w: [40, 27], b: [34, 96], drive: [1.1, 2.1],
    hp: 60, fm: [[340, 1.6, 7], [1500, 1.6, 7]], lp: [900, 5600, 0.5], pops: 0.45, jit: [26, 7],
    nz: { src: 'rpm', f: [550, 2300], q: 0.8, g: [0.12, 0.5, 0.2, 0], mod: 0.9 }, vol: 0.4 },
  motopoli: { cfg: 'bóxer bicilíndrico 1200 de turismo (sin sirena)', fire: [0, 360], amp: [1, 0.86], idle: 950, red: 7600, un: 0.07, sk: 2, w: [50, 34], b: [22, 60], drive: [0.8, 1.5],
    hp: 60, fm: [[250, 1.3, 6], [1100, 1.3, 4]], lp: [650, 4200, 0.48], jit: [16, 5], pops: 0.12,
    nz: { src: 'rpm', f: [450, 1800], q: 0.7, g: [0.07, 0.3, 0.14, 0], mod: 0.9 },
    wh: [{ t: 'triangle', src: 'gear', f: [280, 1000], pw: 1, g: [0, 0.004, 0.014] }], vol: 0.44 },
  bici: { cfg: 'sin motor: rodadura de neumático fino, zumbido de la cadena al pedalear y tic-tic del piñón libre al soltar', fire: null, hp: 200, jit: [0, 0], lv: [0.5, 0.2, 0],
    fm: [[900, 0.8, 2], [3200, 1, 3]], lp: [2500, 3000, 1],
    nz: { src: 'vrel', f: [1100, 2800], q: 0.6, g: [0, 0.015, 0, 0.05], mod: 0 },         // rodadura y viento en los radios
    clat: { src: 'vrel', mul: 70, f: 4200, q: 3, g: [0, -1, 0, 0.5] },                   // piñón libre: suena solo sin pedalear
    wh: [{ t: 'triangle', src: 'gear', f: [70, 210], pw: 1, g: [0, 0.012, 0.006] }],     // cadena: cadencia, que cae en cada cambio
    turbo: { hiss: 0.07, tone: 0, type: 'sine', f: [300, 0, 0] }, vol: 0.3 },
  monociclo: { cfg: 'eléctrico de buje en una sola rueda, agudo', ev: true, fire: null, lv: [0.4, 0.6, 0], turbo: EV_TURBO,
    nz: { src: 'rpm', f: [1400, 3000], q: 0.8, g: [0, 0.05, 0.13, 0], mod: 0 },
    wh: [{ t: 'triangle', src: 'rpm', f: [210, 1240], pw: 0.9, g: [0.04, 0.05, 0.2] },
      { t: 'sine', src: 'rpm', f: [520, 3050], pw: 0.9, g: [0, 0.03, 0.07] },
      { t: 'square', src: 'rpm', f: [105, 620], pw: 0.9, g: [0.006, 0.012, 0.018] }], vol: 0.46 },
  // ── ampliación 0.8: especiales ──
  tuktuk: { cfg: 'monocilíndrico 200', fire: [0], idle: 1100, red: 5500, un: 0, sk: 0, w: [40, 30], b: [26, 60], drive: [1.0, 1.8],
    hp: 100, fm: [[300, 1.5, 6], [1100, 1.5, 6]], lp: [600, 2600, 0.55], jit: [30, 10],
    nz: { src: 'rpm', f: [500, 1600], q: 0.8, g: [0.06, 0.25, 0.1, 0], mod: 0.9 },
    clat: { src: 'fire', mul: 2, f: 2600, q: 1.4, g: [0.3, 0.15, 0.2, 0] }, vol: 0.55 },
  mastodonte: { cfg: 'V8 diésel de 16 litros', fire: E(8), amp: XP, idle: 500, red: 1900, un: 0.2, sk: 4, w: [30, 24], b: [44, 76], drive: [1.2, 1.8],
    hp: 40, fm: [[130, 1.3, 7], [560, 1, 5]], lp: [550, 2300, 0.6], jit: [16, 5], air: true, jake: [0.35, 1.3],
    clat: { src: 'fire', mul: 1, f: 1700, q: 1.5, g: [0.75, 0.4, -0.2, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [1600, 4200], pw: 1, g: [0, 0, 0.06] }],
    turbo: { hiss: 0.1, tone: 0.05, type: 'sine', f: [1900, 1200, 400] }, vol: 0.31 },
  // ── vehículos de servicio (sin sirena) ──
  patrulla: { cfg: 'V6 3.5 de persecución', fire: E(6), amp: [1, 0.8, 1, 0.8, 1, 0.8], idle: 750, red: 7000, un: 0.12, sk: 3, w: [62, 40], b: [16, 44], drive: [0.6, 1.4],
    hp: 50, fm: [[300, 1.3, 5], [1300, 1.3, 4]], lp: [600, 4000, 0.48], jit: [10, 3], pops: 0.15,
    nz: { src: 'rpm', f: [450, 1700], q: 0.7, g: [0.06, 0.3, 0.16, 0], mod: 0.7 }, vol: 0.35 },
  taxi: { cfg: 'L4 2.0 turbodiésel con muchos kilómetros', idle: 800, red: 4600, un: 0.22, sk: 5, w: [44, 32], b: [24, 44], drive: [0.8, 1.3],
    hp: 60, fm: [[300, 1.3, 5], [1400, 1.2, 4]], lp: [600, 2600, 0.55], jit: [14, 5],
    clat: { src: 'fire', mul: 1, f: 2600, q: 1.8, g: [0.6, 0.25, -0.3, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2800, 5800], pw: 1, g: [0, 0, 0.02] }], vol: 0.43 },
  ambulancia: { cfg: 'L4 2.3 turbodiésel de furgón', idle: 800, red: 4200, un: 0.24, sk: 5, w: [40, 30], b: [28, 50], drive: [0.9, 1.5],
    hp: 55, fm: [[240, 1.4, 6], [1150, 1.2, 4]], lp: [620, 2600, 0.58], jit: [14, 5],
    clat: { src: 'fire', mul: 1, f: 2300, q: 1.7, g: [0.75, 0.35, -0.3, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2500, 5400], pw: 1, g: [0, 0, 0.028] }], vol: 0.39 },
  bomberos: { cfg: 'L6 diésel de 9 litros', fire: E(6), idle: 650, red: 2500, un: 0.2, sk: 4, w: [32, 25], b: [38, 68], drive: [1.1, 1.7],
    hp: 55, fm: [[210, 1.3, 6], [900, 1, 5]], lp: [650, 2500, 0.6], jit: [12, 5], air: true,
    clat: { src: 'fire', mul: 1, f: 2200, q: 1.6, g: [0.7, 0.4, -0.2, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2300, 5400], pw: 1, g: [0, 0, 0.06] }],
    turbo: { hiss: 0.1, tone: 0.05, type: 'sine', f: [2500, 1400, 500] }, vol: 0.31 },
  trenecito: { cfg: 'tricilíndrico diésel pequeño y lento', fire: E(3), idle: 850, red: 3200, un: 0.25, sk: 6, w: [42, 32], b: [22, 40], drive: [0.9, 1.4],
    hp: 70, fm: [[230, 1.5, 7], [900, 1.2, 4]], lp: [520, 1900, 0.6], jit: [24, 8],
    clat: { src: 'fire', mul: 1, f: 1900, q: 1.5, g: [0.7, 0.3, -0.2, 0] }, vol: 0.42 },
  // ── vehículos de trabajo ──
  grua: { cfg: 'L4 3.0 turbodiésel de camión ligero', idle: 750, red: 3800, un: 0.22, sk: 5, w: [40, 30], b: [28, 52], drive: [0.9, 1.5],
    hp: 52, fm: [[230, 1.4, 6], [1100, 1.2, 4]], lp: [620, 2600, 0.58], jit: [14, 5],
    clat: { src: 'fire', mul: 1, f: 2200, q: 1.7, g: [0.75, 0.35, -0.3, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2400, 5400], pw: 1, g: [0, 0, 0.035] }], vol: 0.38 },
  basura: { cfg: 'L6 diésel de 7 litros con cambio automático y bomba hidráulica', fire: E(6), idle: 650, red: 2400, map: [0.08, 0.88], slur: 0.2, un: 0.2, sk: 4,
    w: [36, 28], b: [30, 50], drive: [0.9, 1.4], hp: 55, fm: [[220, 1.8, 8], [800, 1, 4]], lp: [560, 2000, 0.62], jit: [12, 5], air: true,
    clat: { src: 'fire', mul: 1, f: 1900, q: 1.5, g: [0.6, 0.3, -0.18, 0] },
    wh: [{ t: 'triangle', src: 'gear', f: [240, 900], pw: 1, g: [0, 0.008, 0.03] }], vol: 0.36 },
  hormigonera: { cfg: 'L6 diésel de 11 litros, con el rumor del reductor de la cuba', fire: E(6), idle: 600, red: 2200, un: 0.2, sk: 4, w: [30, 24], b: [40, 70], drive: [1.1, 1.7],
    hp: 50, fm: [[180, 1.3, 6], [800, 1, 5]], lp: [620, 2300, 0.6], jit: [12, 5], air: true, jake: [0.25, 1.0],
    clat: { src: 'fire', mul: 1, f: 2000, q: 1.6, g: [0.75, 0.4, -0.2, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2100, 5000], pw: 1, g: [0, 0, 0.06] },
      { t: 'triangle', src: 'rpm', f: [96, 150], pw: 1, g: [0.02, 0.005, 0] }],
    turbo: { hiss: 0.1, tone: 0.05, type: 'sine', f: [2300, 1400, 500] }, vol: 0.31 },
  quitanieves: { cfg: 'L6 diésel de 13 litros con tracción total y reductora', fire: E(6), idle: 620, red: 2400, un: 0.2, sk: 4, w: [30, 24], b: [42, 72], drive: [1.1, 1.8],
    hp: 50, fm: [[200, 1.3, 6], [880, 1, 5]], lp: [650, 2500, 0.6], jit: [12, 5], air: true,
    clat: { src: 'fire', mul: 1, f: 2100, q: 1.6, g: [0.75, 0.4, -0.2, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2200, 5300], pw: 1, g: [0, 0, 0.06] },
      { t: 'triangle', src: 'gear', f: [300, 1150], pw: 1, g: [0, 0.01, 0.035] }],
    turbo: { hiss: 0.1, tone: 0.05, type: 'sine', f: [2400, 1400, 500] }, vol: 0.31 },
  // `tune`: melodía propia del vehículo (ver Sound._tune): caja de música original en sol mayor, compás de 6/8.
  // beat = segundos por corchea · vol = nivel · notes = [nota MIDI (0 = silencio), corcheas]
  helados: { cfg: 'L4 1.6 de gasolina con muchos veranos encima (y caja de música)', idle: 850, red: 5200, un: 0.26, sk: 6, w: [62, 44], b: [12, 30], drive: [0.6, 1.2],
    hp: 80, fm: [[380, 1.3, 5], [1500, 1.2, 3]], lp: [600, 3000, 0.5], jit: [20, 6],
    nz: { src: 'rpm', f: [500, 1700], q: 0.8, g: [0.05, 0.22, 0.12, 0], mod: 0.7 }, vol: 0.42,
    tune: { beat: 0.2, vol: 0.055, notes: [
      [74, 1], [79, 1], [83, 1], [86, 1], [83, 1], [79, 1], [76, 1], [79, 1], [84, 1], [88, 2], [84, 1],
      [78, 1], [81, 1], [84, 1], [86, 1], [84, 1], [81, 1], [83, 2], [79, 1], [74, 3],
      [76, 1], [79, 1], [83, 1], [88, 1], [86, 1], [83, 1], [84, 2], [88, 1], [91, 2], [88, 1],
      [90, 1], [88, 1], [86, 1], [84, 1], [81, 1], [78, 1], [79, 2], [83, 1], [79, 3], [0, 6]] } },
  blindado: { cfg: 'V8 turbodiésel de 6,6 litros con mucho peso encima', fire: E(8), amp: XP, idle: 650, red: 3600, un: 0.2, sk: 5, w: [38, 28], b: [34, 64], drive: [1.1, 1.8],
    hp: 45, fm: [[170, 1.3, 7], [900, 1.1, 5]], lp: [600, 2800, 0.58], jit: [14, 5],
    nz: { src: 'rpm', f: [400, 1500], q: 0.7, g: [0.08, 0.3, 0.15, 0], mod: 0.9 },
    clat: { src: 'fire', mul: 1, f: 2000, q: 1.6, g: [0.5, 0.25, -0.22, 0] },
    wh: [{ t: 'sine', src: 'boost', f: [2300, 5600], pw: 1, g: [0, 0, 0.05] }], vol: 0.33 },
  // ── leyendas ──
  reactor: { cfg: 'dos turborreactores con posquemador: sin pistones, silbido de compresor y rugido de tobera', fire: null, hp: 60, jit: [4, 2], lv: [0.42, 0.48, 0.1],
    fm: [[300, 0.8, 4], [2600, 1, 5]], lp: [900, 5000, 0.7],
    nz: { src: 'vrel', f: [260, 1100], q: 0.5, g: [0.2, 0.55, 0, 0.5], mod: 0 },
    wh: [{ t: 'sine', src: 'vrel', f: [1900, 5600], pw: 0.6, g: [0.02, 0.012, 0.03] },      // compresor
      { t: 'triangle', src: 'vrel', f: [520, 1500], pw: 0.6, g: [0.012, 0.01, 0.02] },      // turbina
      { t: 'sawtooth', src: 'boost', f: [70, 150], pw: 1, g: [0, 0.02, 0.05] }],            // posquemador
    turbo: { hiss: 0.3, tone: 0.03, type: 'sawtooth', f: [140, 120, 0] }, vol: 0.4 },
  comando: { cfg: 'V8 5.7 en cruz de furgoneta americana', fire: E(8), amp: XP, idle: 650, red: 5200, un: 0.16, sk: 6, w: [72, 50], b: [10, 26], drive: [0.8, 1.5],
    ord: { 4: 1.5 }, hp: 36, fm: [[150, 1.2, 7], [800, 1, 3]], lp: [420, 2800, 0.5], pops: 0.25, jit: [28, 6],
    nz: { src: 'rpm', f: [320, 1200], q: 0.7, g: [0.14, 0.48, 0.24, 0], mod: 0.9 }, vol: 0.34 },
  espectro: { cfg: 'V8 6.4 grande y tranquilo de los años 50', fire: E(8), amp: [1, 0.82, 0.82, 1, 0.82, 1, 1, 0.82], idle: 520, red: 4400, un: 0.12, sk: 4, w: [88, 66], b: [8, 15], drive: [0.4, 0.75],
    hp: 38, fm: [[140, 1.1, 5], [460, 1, 3]], lp: [310, 1500, 0.55], jit: [18, 5], lv: [0.3, 0.45, 0.1],
    nz: { src: 'rpm', f: [280, 850], q: 0.7, g: [0.03, 0.1, 0.05, 0], mod: 0.5 }, vol: 0.46 },
  selene: { cfg: 'eléctrico lento con un motor en cada rueda', ev: true, fire: null, lv: [0.4, 0.6, 0], turbo: EV_TURBO,
    nz: { src: 'rpm', f: [700, 1800], q: 0.8, g: [0, 0.05, 0.1, 0], mod: 0 },
    wh: [{ t: 'triangle', src: 'rpm', f: [120, 620], pw: 0.9, g: [0.04, 0.05, 0.18] },
      { t: 'sine', src: 'rpm', f: [300, 1550], pw: 0.9, g: [0, 0.03, 0.07] },
      { t: 'square', src: 'rpm', f: [60, 310], pw: 0.9, g: [0.008, 0.012, 0.018] }], vol: 0.5 },
  neon: { cfg: 'eléctrico de alto régimen', ev: true, fire: null, lv: [0.36, 0.64, 0], turbo: EV_TURBO,
    nz: { src: 'rpm', f: [1200, 4200], q: 0.7, g: [0, 0.08, 0.1, 0], mod: 0 },
    wh: [{ t: 'sine', src: 'rpm', f: [160, 1900], pw: 0.85, g: [0.05, 0.05, 0.22] },         // orden del motor
      { t: 'triangle', src: 'rpm', f: [430, 5100], pw: 0.85, g: [0.012, 0.03, 0.08] },      // reductora
      { t: 'sawtooth', src: 'rpm', f: [80, 950], pw: 0.85, g: [0.006, 0.012, 0.03] }], vol: 0.42 },
  hippie: { cfg: 'bóxer 4 de 1,5 litros refrigerado por aire, perezoso y traqueteante', fire: [0, 202, 360, 562], amp: [1, 0.72, 0.9, 0.68], idle: 800, red: 4400, un: 0.16, sk: 4,
    w: [56, 40], b: [14, 34], drive: [0.8, 1.5], hp: 70, fm: [[300, 1.5, 6], [1100, 1.3, 5]], lp: [560, 2600, 0.55], jit: [26, 8],
    nz: { src: 'rpm', f: [450, 1500], q: 0.8, g: [0.07, 0.26, 0.12, 0], mod: 0.9 },
    clat: { src: 'fire', mul: 2, f: 2400, q: 1.5, g: [0.22, 0.1, 0.14, 0] }, vol: 0.5 },
  cuna: { cfg: 'V12 a 60° de 4 litros con carburadores, agudo y rabioso', fire: E(12), amp: [1, 0.86, 1, 0.86, 1, 0.86, 1, 0.86, 1, 0.86, 1, 0.86], idle: 1000, red: 8600, un: 0.1, sk: 2,
    w: [58, 36], b: [26, 84], drive: [0.7, 1.7], hp: 60, fm: [[520, 1.5, 5], [2000, 1.9, 7]], lp: [800, 6200, 0.42], pops: 0.35, jit: [9, 3],
    nz: { src: 'rpm', f: [700, 2700], q: 0.9, g: [0.08, 0.4, 0.28, 0], mod: 0.6 }, turbo: HOT_TURBO, vol: 0.27 },
  espia: { cfg: 'L6 de 4 litros con tres carburadores, redondo y elegante', fire: E(6), idle: 700, red: 6000, un: 0.07, sk: 2, w: [62, 42], b: [20, 54], drive: [0.55, 1.3],
    hp: 55, fm: [[420, 1.5, 5], [1700, 1.6, 5]], lp: [650, 4400, 0.45], pops: 0.15, jit: [9, 3],
    nz: { src: 'rpm', f: [550, 2000], q: 0.8, g: [0.05, 0.24, 0.15, 0], mod: 0.5 }, vol: 0.38 },
  bala: { cfg: 'L8 de 2 litros con compresor volumétrico y escape libre', fire: E(8), idle: 1200, red: 6200, un: 0.16, sk: 4, w: [46, 30], b: [26, 84], drive: [1.0, 2.1],
    hp: 75, fm: [[480, 1.8, 6], [1700, 1.8, 6]], lp: [850, 5200, 0.5], pops: 0.5, jit: [18, 6],
    nz: { src: 'rpm', f: [700, 2600], q: 0.9, g: [0.1, 0.46, 0.26, 0], mod: 0.8 },
    wh: [{ t: 'triangle', src: 'rpm', f: [700, 3300], pw: 1, g: [0.004, 0.02, 0.035] }], turbo: HOT_TURBO, vol: 0.3 },      // aullido del compresor
  aerodes: { cfg: 'turbina de gas y hélice carenada de cinco palas: sin pistones, zumbido de palas, silbido de turbina y soplido de aire', fire: null, hp: 50, jit: [5, 2], lv: [0.4, 0.46, 0.12],
    fm: [[220, 0.9, 5], [1900, 1, 4]], lp: [800, 4200, 0.7],
    nz: { src: 'vrel', f: [300, 1300], q: 0.5, g: [0.17, 0.4, 0, 0.45], mod: 0 },
    wh: [{ t: 'sawtooth', src: 'vrel', f: [64, 132], pw: 0.7, g: [0.05, 0.05, 0.05] },      // paso de las palas
      { t: 'triangle', src: 'vrel', f: [128, 264], pw: 0.7, g: [0.02, 0.02, 0.03] },        // su segundo armónico
      { t: 'sine', src: 'vrel', f: [2300, 5200], pw: 0.6, g: [0.012, 0.008, 0.02] }],       // turbina
    turbo: { hiss: 0.26, tone: 0.03, type: 'sine', f: [1700, 900, 400] }, vol: 0.4 },
  carroza: { cfg: 'L4 diésel de tractor escondido bajo la plataforma, lento y con reductora', idle: 700, red: 2400, un: 0.24, sk: 6, w: [44, 34], b: [22, 40], drive: [0.9, 1.4],
    hp: 60, fm: [[200, 1.5, 7], [800, 1.2, 4]], lp: [480, 1700, 0.6], jit: [22, 8],
    clat: { src: 'fire', mul: 1, f: 1800, q: 1.5, g: [0.7, 0.3, -0.2, 0] },
    wh: [{ t: 'triangle', src: 'gear', f: [220, 760], pw: 1, g: [0, 0.008, 0.03] }], vol: 0.42 },
  // ── genéricos (vehículos sin perfil propio) ──
  _car: { cfg: 'L4 genérico', idle: 800, red: 6600, vol: 0.48 },
  _bike: { cfg: 'bicilíndrico genérico', fire: [0, 270], idle: 1300, red: 9500, w: [45, 30], b: [24, 70], drive: [0.8, 1.6],
    hp: 70, fm: [[400, 1.4, 5], [2000, 1.4, 4]], lp: [700, 4800, 0.42], vol: 0.53 },
};
ENGINES._ev = { ...ENGINES.rayo, cfg: 'eléctrico genérico' };

// Perfil de los vehículos sin entrada propia, según su tipo.
export const ENGINE_KIND = { car: '_car', bike: '_bike', f1: 'flecha', fly: 'aero', kick: 'chispa', kart: 'mosquito',
  truck: 'coloso', bus: 'linea', monster: 'goliat', tank: 'acorazado' };

// Clave del perfil de un vehículo: por id, luego por tipo y, si no cuadra, por ser eléctrico o no.
export function engineKey(def) {
  if (!def) return '_car';
  if (def.id && ENGINES[def.id] && def.id[0] !== '_') return def.id;
  const k = ENGINE_KIND[def.kind];
  if (k && (!def.ev || ENGINES[k].ev)) return k;
  return def.ev ? '_ev' : k || '_car';
}
const _resolved = {};
export function engineFor(def) {
  const key = typeof def === 'string' ? def : engineKey(def);
  return _resolved[key] || (_resolved[key] = { ...ENGINE_BASE, ...ENGINES[key], key });
}

// Tabla de ondas de un ciclo de motor: un pulso de escape por cilindro, en su ángulo y con su peso.
function cycleWave(ctx, fire, amp, width, bright, ord, K = 512) {
  const re = new Float32Array(K + 1), im = new Float32Array(K + 1), k1 = 114.6 / width;
  let pw = 0;
  for (let k = 1; k <= K; k++) {
    let cr = 0, ci = 0;
    for (let i = 0; i < fire.length; i++) { const ph = (k * fire[i] * Math.PI) / 360; cr += amp[i] * Math.cos(ph); ci -= amp[i] * Math.sin(ph); }
    // pulso con ataque brusco y caída: 1 / ((1 + jk/k1)(1 + jk/brillo))
    const a = k / k1, b = k / bright, da = 1 + a * a, db = 1 + b * b;
    const pr = (1 - a * b) / (da * db), pi = -(a + b) / (da * db), o = (ord && ord[k]) || 1;
    const xr = (cr * pr - ci * pi) * o, xi = (cr * pi + ci * pr) * o;
    re[k] = xr; im[k] = -xi; pw += xr * xr + xi * xi;
  }
  const s = 0.3 / Math.sqrt(pw / 2 || 1);                 // misma potencia en todas las tablas
  for (let k = 1; k <= K; k++) { re[k] *= s; im[k] *= s; }
  return ctx.createPeriodicWave(re, im, { disableNormalization: true });
}
// Números fijos por vehículo: el mismo motor suena siempre igual.
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return ((h >>> 0) / 4294967296) * 2 - 1; };
}

// ───── Música del menú ─────
// Tema orquestal original, sintetizado (sin muestras ni archivos): ostinato de cuerdas, bajo, coro de fondo, metales,
// bombo grande, caja y platos. Re menor, 100 pulsos por minuto, 16 compases en bucle (38,4 s): 4 de entrada (cuerdas,
// bajo y bombo), 4 con el tema en las trompas y 8 con toda la orquesta, que acaban en la dominante y vuelven al principio.
// El paso es la semicorchea (16 por compás).
const MUSIC = {
  bpm: 100, vol: 0.8,
  // acorde de cada compás: fundamental, tercera y quinta (notas MIDI, octava grave)
  chords: [
    [38, 41, 45], [38, 41, 45], [34, 38, 41], [34, 38, 41], [41, 45, 48], [41, 45, 48], [36, 40, 43], [36, 40, 43],      // Re m · Si♭ · Fa · Do
    [38, 41, 45], [34, 38, 41], [41, 45, 48], [36, 40, 43], [43, 46, 50], [34, 38, 41], [33, 37, 40], [33, 37, 40]],     // Re m · Si♭ · Fa · Do · Sol m · Si♭ · La · La
  ost: [0, 2, 3, 2, 1, 2, 3, 2, 0, 2, 3, 2, 1, 2, 3, 2],      // ostinato: qué nota del acorde (3 = fundamental una octava arriba) suena en cada paso
  // tema de los metales: [compás, paso, duración en pasos, nota]
  lead: [
    [4, 0, 12, 69], [4, 12, 4, 72], [5, 0, 8, 69], [5, 8, 4, 67], [5, 12, 4, 65], [6, 0, 12, 67], [6, 12, 4, 64], [7, 0, 8, 64], [7, 8, 4, 67], [7, 12, 4, 72],
    [8, 0, 12, 74], [8, 12, 2, 76], [8, 14, 2, 77], [9, 0, 8, 77], [9, 8, 4, 74], [9, 12, 4, 70], [10, 0, 12, 72], [10, 12, 4, 69], [11, 0, 8, 67], [11, 8, 4, 72], [11, 12, 4, 76],
    [12, 0, 8, 74], [12, 8, 4, 70], [12, 12, 4, 74], [13, 0, 8, 77], [13, 8, 4, 74], [13, 12, 4, 77], [14, 0, 12, 76], [14, 12, 4, 73], [15, 0, 8, 69], [15, 8, 4, 73], [15, 12, 4, 76]],
  drum: [[0], [0], [0], [0, 12, 14], [0, 10], [0, 10], [0, 10], [0, 8, 12, 14]],      // bombo en los ocho primeros compases; después, un patrón fijo
  full: [0, 6, 8, 14],
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Sound {
  constructor() {
    this.ctx = null; this.muted = false; this.ev = false;
    this._p = engineFor('_car'); this._pend = null; this._vtop = 0.7; this._vt = 0.85; this._waveCache = new Map();
    this._th = 0; this._r = 0; this._boost = 0; this._on = false; this._t = 0; this._snap = true;
    this._onT = 0; this._offT = 9; this._brT = 0; this._jk = 0; this._xs = { rpm: 0, vrel: 0, boost: 0, gear: 0 };
  }

  // ctx (opcional): cualquier BaseAudioContext, p. ej. un OfflineAudioContext para medir el sonido.
  start(ctx) {
    if (this.ctx) { this.ctx.resume(); return; }
    if (!ctx || typeof ctx.createGain !== 'function') {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ctx = new C();
    }
    this.ctx = ctx;
    this._build(ctx);
  }

  _build(ctx) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(comp); comp.connect(ctx.destination);

    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true; noise.start();

    const g = (v = 0) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const f = (type, freq, q = 1) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; return n; };
    const osc = (type, freq) => { const o = ctx.createOscillator(); if (type) o.type = type; o.frequency.value = freq; o.start(); return o; };

    // ── motor ──
    const e = (this.eng = {});
    this.engG = g(0);                                   // nivel del motor (y toma del eco de túnel)
    e.sw = g(1); e.sw.connect(this.master);             // se cierra un instante al cambiar de vehículo
    this.engG.connect(e.sw);
    // explosiones: tabla sin gas (A) y con gas (B) → saturación → paso alto → resonancias → paso bajo
    e.A = osc(null, 20); e.B = osc(null, 20); e.gA = g(0); e.gB = g(0); e.pre = g(1);
    e.sh = ctx.createWaveShaper();
    const cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) cv[i] = Math.tanh(2.5 * (i / 1024 - 1)) / Math.tanh(2.5);
    e.sh.curve = cv; e.sh.oversample = '2x';
    e.hp = f('highpass', 50, 0.7); e.pk = [f('peaking', 450, 1.2), f('peaking', 1800, 1.4)]; e.lp = f('lowpass', 800, 0.8);
    e.A.connect(e.gA).connect(e.pre); e.B.connect(e.gB).connect(e.pre);
    e.pre.connect(e.sh).connect(e.hp).connect(e.pk[0]).connect(e.pk[1]).connect(e.lp).connect(g(0.35)).connect(this.engG);
    // temblor del régimen: ruido muy lento sobre la afinación (ralentí irregular)
    const jn = 2048, jb = ctx.createBuffer(1, jn, ctx.sampleRate), jd = jb.getChannelData(0);
    let a1 = 0, a2 = 0, pw = 0;
    for (let i = 0; i < jn * 3; i++) { a1 += (Math.random() * 2 - 1 - a1) * 0.2; a2 += (a1 - a2) * 0.2; if (i >= jn * 2) jd[i - jn * 2] = a2; }
    for (let i = 0; i < 64; i++) jd[i] = mix(jd[jn - 64 + i], jd[i], i / 64);      // el bucle empalma sin salto
    for (let i = 0; i < jn; i++) pw += jd[i] * jd[i];
    pw = Math.sqrt(pw / jn) || 1; for (let i = 0; i < jn; i++) jd[i] /= pw;
    const js = ctx.createBufferSource(); js.buffer = jb; js.loop = true; js.loopEnd = (jn - 64) / ctx.sampleRate;
    js.playbackRate.value = jn / (9.7 * ctx.sampleRate); js.start();
    e.jit = g(0); js.connect(e.jit); e.jit.connect(e.A.detune); e.jit.connect(e.B.detune);
    // soplido del escape, troceado por los pulsos del motor
    e.nBP = f('bandpass', 900, 0.8); e.nAM = g(1); e.nDep = g(0); e.nG = g(0);
    noise.connect(e.nBP).connect(e.nAM).connect(e.nG).connect(this.engG); e.B.connect(e.nDep).connect(e.nAM.gain);
    // tableteo: ruido en ráfagas cortas (golpeteo diésel, eslabones de las orugas)
    const K = 4, cr = new Float32Array(K + 1), ci = new Float32Array(K + 1); for (let k = 1; k <= K; k++) cr[k] = 0.3 / Math.sqrt(K / 2);
    e.cO = osc(null, 30); e.cO.setPeriodicWave(ctx.createPeriodicWave(cr, ci, { disableNormalization: true }));
    e.cBP = f('bandpass', 2200, 1.6); e.cAM = g(0.2); e.cG = g(0);
    noise.connect(e.cBP).connect(e.cAM).connect(e.cG).connect(this.engG); e.cO.connect(e.cAM.gain); e.jit.connect(e.cO.detune);
    // silbidos
    e.wO = [osc('sine', 400), osc('sine', 800), osc('sine', 1600)]; e.wG = [g(0), g(0), g(0)];
    e.wO.forEach((o, i) => o.connect(e.wG[i]).connect(this.engG));

    // eco de túnel
    const dl = ctx.createDelay(0.3), fb = g(0.45); dl.delayTime.value = 0.085;
    this.echoG = g(0); this.engG.connect(dl); dl.connect(fb).connect(dl); dl.connect(this.echoG).connect(e.sw);
    // lluvia
    this.rainG = g(0); noise.connect(f('highpass', 5200)).connect(this.rainG).connect(this.master);
    // viento y rodadura
    this.windF = f('bandpass', 600, 0.5); this.windG = g(0); noise.connect(this.windF).connect(this.windG).connect(this.master);
    this.roadG = g(0); noise.connect(f('lowpass', 170)).connect(this.roadG).connect(this.master);
    // chirrido de neumáticos
    this.sqG = g(0); noise.connect(f('bandpass', 1850, 10)).connect(this.sqG).connect(this.master);
    // turbo
    this.tG = g(0); noise.connect(f('highpass', 2600)).connect(this.tG).connect(this.master);
    this.tw = osc('sine', 1200); this.twG = g(0); this.tw.connect(this.twG).connect(this.master);
    // banda sonora del arcén y roce con el quitamiedos
    this.rumG = g(0); osc('square', 62).connect(f('lowpass', 260)).connect(this.rumG).connect(this.master);
    this.scG = g(0); noise.connect(f('bandpass', 3100, 1.4)).connect(this.scG).connect(this.master);

    this._apply(this._pend || this._p); this._pend = null;
  }

  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05); }
  suspend() { if (this.ctx) this.ctx.suspend(); }
  resume() { if (this.ctx) this.ctx.resume(); }

  // Compatibilidad: motor genérico de explosión o eléctrico.
  setEngine(ev) { this.setVehicle({ kind: 'car', ev: !!ev }); }
  // def: entrada de CARS ({ id, kind, ev, vmax… }). Vale antes de start() y tantas veces como se quiera.
  setVehicle(def) {
    const p = engineFor(def);
    this.ev = !!p.ev;
    this._vtop = def && def.vmax > 0 ? def.vmax / 360 : 0.7;                        // punta en unidades de st.speed
    this._vt = def && def.turboVmax > 0 ? def.turboVmax / 360 : this._vtop * 1.22;   // punta con turbo
    if (!this.ctx) { this._p = p; return; }
    if (p === this._p) {                                 // se vuelve al que ya sonaba: se anula el cambio pendiente
      if (this._pend) { this._pend = null; this.eng.sw.gain.setTargetAtTime(1, this.ctx.currentTime, 0.02); }
      return;
    }
    if (!this._pend) {                                   // el motor se apaga 45 ms y update() hace el cambio en silencio
      const t = this.ctx.currentTime;
      this.eng.sw.gain.setTargetAtTime(0, t, 0.008); this._swAt = t + 0.045;
    }
    this._pend = p;
  }

  _waves(p) {
    if (!p.fire) return null;
    let w = this._waveCache.get(p.key);
    if (!w) {
      const rnd = seeded(p.key), n = p.fire.length;
      const fire = p.fire.map((a) => a + p.sk * rnd()), dev = p.fire.map(() => 1 + p.un * rnd());
      const on = (p.amp || p.fire.map(() => 1)).map((a, i) => a * dev[i % n]), off = (p.ampOff || p.amp || p.fire.map(() => 1)).map((a, i) => a * dev[i % n]);
      w = [cycleWave(this.ctx, fire, off, p.w[0], p.b[0], p.ord), cycleWave(this.ctx, fire, on, p.w[1], p.b[1], p.ord)];
      this._waveCache.set(p.key, w);
    }
    return w;
  }

  // Reajusta el grafo del motor con otro perfil (sin crear nodos).
  _apply(p) {
    const e = this.eng, t = this.ctx.currentTime, q = (prm, v) => { prm._v = v; prm.setTargetAtTime(v, t, 0.004); };
    this._p = p;
    const w = this._waves(p);
    if (w) { e.A.setPeriodicWave(w[0]); e.B.setPeriodicWave(w[1]); }
    q(e.hp.frequency, p.hp);
    p.fm.forEach((m, i) => { q(e.pk[i].frequency, m[0]); q(e.pk[i].Q, m[1]); q(e.pk[i].gain, m[2]); });
    q(e.nBP.Q, p.nz.q); q(e.nAM.gain, w ? 1 - 0.6 * p.nz.mod : 1); q(e.nDep.gain, w ? p.nz.mod : 0);
    if (p.clat) { q(e.cBP.frequency, p.clat.f); q(e.cBP.Q, p.clat.q); }
    e.wO.forEach((o, i) => { if (p.wh[i]) o.type = p.wh[i].t; });
    this.tw.type = p.turbo.type;
    this._snap = true; this._onT = 0; this._offT = 9; this._brT = 0; this._jk = 0;
  }

  // st: { on, rpm, throttle, speed, turbo, squeal, rumble, scrape, rain, tunnel } (todo entre 0 y 1);
  // opcional: brake (frenando), para el soplido de los frenos neumáticos de camión y autobús.
  update(st) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, dt = Math.min(0.1, Math.max(0, t - this._t)); this._t = t;
    const set = (p, v, k = 0.04) => { if (Math.abs(v - p._v) <= 1e-4 * (1 + Math.abs(v))) return; p._v = v; p.setTargetAtTime(v, t, k); };
    if (this._pend && t >= this._swAt) {
      this._apply(this._pend); this._pend = null;
      this.eng.sw.gain.setTargetAtTime(1, t + 0.02, 0.02);
    }
    const rpm = clamp01(st.rpm), speed = clamp01(st.speed), turbo = clamp01(st.turbo), tunnel = clamp01(st.tunnel);
    this._engine(st, rpm, clamp01(st.throttle), speed, dt, set);
    this._tune(this._p.tune, !!st.on, t);
    this.music(!!st.music);
    const tb = this._p.turbo;
    set(this.windG.gain, speed * speed * 0.22); set(this.windF.frequency, 400 + speed * 900);
    set(this.roadG.gain, speed * (0.5 + 0.4 * tunnel));
    set(this.echoG.gain, tunnel * 0.7, 0.12); set(this.rainG.gain, clamp01(st.rain) * (1 - tunnel) * (0.05 + 0.05 * speed), 0.2);
    set(this.sqG.gain, clamp01(st.squeal) * 0.16, 0.08);
    set(this.tG.gain, turbo * tb.hiss); set(this.twG.gain, turbo * tb.tone); set(this.tw.frequency, tb.f[0] + turbo * tb.f[1] + rpm * tb.f[2]);
    set(this.rumG.gain, clamp01(st.rumble) * 0.3, 0.02);
    set(this.scG.gain, clamp01(st.scrape) * 0.22, 0.03);
  }

  _engine(st, rpm, thr, sp, dt, set) {
    const p = this._p, e = this.eng, snap = this._snap, k = snap ? 0.004 : 0.04, ease = (tau) => (snap ? 1 : 1 - Math.exp(-dt / tau));
    const vr = clamp01(sp / this._vtop), on = !!st.on;
    this._snap = false; this._on = on;
    // tiempo con gas y sin gas; con convertidor o variador no se oyen los cortes breves de los cambios de marcha
    if (thr > 0.5) { this._onT += dt; this._offT = 0; } else { this._offT += dt; if (this._offT > 1.1) this._onT = 0; }
    const hold = p.slur && thr <= 0.5 && this._onT > 0 && this._offT < 0.2;
    const th = (this._th += ((hold ? 1 : thr) - this._th) * ease(0.05));     // el gas del juego es todo o nada: se suaviza
    // régimen: el del juego, el de la velocidad en los eléctricos o el propio de un variador / convertidor de par
    let r = rpm;
    if (p.ev && sp < 0.999) r = Math.min(r, sp / this._vt + 0.02);           // parado no "da acelerones"
    if (p.cvt) r = th * mix(p.cvt[0], p.cvt[1], vr * vr) + (1 - th) * p.cvt[2] * vr;
    r = mix(p.map[0], p.map[1], r);
    if (p.slur) r = this._r += (r - this._r) * ease(p.slur); else this._r = r;
    // freno motor: al frenar en marcha el escape ladra como si el motor fuera cargado
    const jk = p.jake ? (this._jk += ((on && thr <= 0.5 && vr > 0.04 && (st.brake !== undefined ? !!st.brake : this._offT > 0.25) ? clamp01((r - 0.25) * 3) : 0) - this._jk) * ease(0.08)) : 0;
    const tt = Math.max(th, jk);                                             // carga que se oye en el tono del escape
    const bt = th * (0.25 + 0.75 * r); this._boost += (bt - this._boost) * ease(bt > this._boost ? 0.5 : 0.25);   // el turbo tarda en soplar
    const xs = this._xs; xs.rpm = r; xs.vrel = vr; xs.boost = this._boost; xs.gear = rpm;
    const fc = (p.idle + (p.red - p.idle) * r) / 120, n = p.fire ? p.fire.length : 0;   // Hz del ciclo de 720°
    // explosiones
    set(e.A.frequency, fc, k); set(e.B.frequency, fc, k);
    set(e.gA.gain, n ? 1 - tt : 0, k); set(e.gB.gain, n ? tt : 0, k);
    set(e.pre.gain, mix(p.drive[0], p.drive[1], tt), k);
    set(e.jit.gain, mix(p.jit[0], p.jit[1], r), 0.1);
    set(e.lp.frequency, p.lp[0] + p.lp[1] * r * mix(p.lp[2], 1, tt), k);
    // soplido del escape
    const z = p.nz, zx = xs[z.src];
    set(e.nBP.frequency, mix(z.f[0], z.f[1], zx), k);
    set(e.nG.gain, Math.max(0, z.g[0] + z.g[1] * th + z.g[2] * r + z.g[3] * vr), k);
    // tableteo
    const c = p.clat;
    if (c) {
      set(e.cO.frequency, Math.max(0.01, (c.src === 'fire' ? fc * n : xs[c.src]) * c.mul), k);
      set(e.cG.gain, Math.max(0, c.g[0] + c.g[1] * th + c.g[2] * r + c.g[3] * vr + (jk ? p.jake[1] * jk : 0)), k);
    } else set(e.cG.gain, 0, k);
    // silbidos
    for (let i = 0; i < 3; i++) {
      const w = p.wh[i];
      if (!w) { set(e.wG[i].gain, 0, k); continue; }
      const x = xs[w.src];
      set(e.wO[i].frequency, mix(w.f[0], w.f[1], Math.pow(x, w.pw || 1)), k);
      set(e.wG[i].gain, Math.max(0, w.g[0] + w.g[1] * th + w.g[2] * x), k);
    }
    set(this.engG.gain, on ? p.vol * (p.lv[0] + p.lv[1] * th + p.lv[2] * r + (jk ? p.jake[0] * jk : 0)) : 0, k);
    // petardeo al soltar gas después de acelerar (no en los cortes breves de cada cambio de marcha)
    if (p.pops && on && this._onT > 0.8 && this._offT > 0.17 && r > 0.4 && Math.random() < p.pops * dt * 9) {
      this._burst(0.04 + 0.05 * Math.random(), 1300 + 1300 * Math.random(), 240, p.pv, 'lowpass', this.engG);
    }
    // frenos neumáticos: soplido al soltar el pedal
    if (p.air && st.brake !== undefined) {
      if (st.brake) this._brT += dt;
      else { if (this._brT > 0.35 && on) this._burst(0.45, 7000, 3000, 0.1, 'highpass'); this._brT = 0; }
    }
  }

  _burst(dur, f0, f1, vol, type = 'lowpass', dest = this.master) {
    const ctx = this.ctx, t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const gn = ctx.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(fl).connect(gn).connect(dest); src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  _tone(freq, dur, vol, type = 'sine', when = 0, f1) {
    const ctx = this.ctx, t = ctx.currentTime + when, o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  // Sirena de la patrulla (carrera callejera): dos tonos alternos, suavizados; k = cercanía de 0 a 1 (0 la apaga).
  // Sale por el volumen general, así que respeta el silencio; el oscilador se crea la primera vez que hace falta.
  siren(k) {
    if (!this.ctx || (!this.sir && !(k > 0))) return;
    const t = this.ctx.currentTime;
    if (!this.sir) {
      const o = this.ctx.createOscillator(), lp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      o.type = 'triangle'; o.frequency.value = 650; lp.type = 'lowpass'; lp.frequency.value = 2200; g.gain.value = 0;
      o.connect(lp).connect(g).connect(this.master); o.start();
      this.sir = { o, g, k: 0, hi: false };
    }
    const q = this.sir, hi = t % 1.2 < 0.6, v = clamp01(k) * 0.05;
    if (hi !== q.hi) { q.hi = hi; q.o.frequency.setTargetAtTime(hi ? 870 : 650, t, 0.03); }
    if (Math.abs(v - q.k) > 0.002 || (v === 0 && q.k !== 0)) { q.k = v; q.g.gain.setTargetAtTime(v, t, 0.15); }
  }
  // Melodía de caja de música del vehículo que la lleve en su perfil (`tune`: el furgón de helados). Suena en bucle mientras se
  // conduce (on) y calla al acabar la partida o cambiar de vehículo. Sale por el volumen general, así que respeta el ajuste de
  // sonido; en pausa el contexto está suspendido y, al volver, empieza de nuevo. Las notas se programan con medio segundo de adelanto.
  _tune(tn, on, t) {
    let m = this.mus;
    if (!tn || !on) { if (m && m.on) { m.on = false; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, 0.04); } return; }
    if (!m) { m = this.mus = { g: this.ctx.createGain(), on: false, i: 0, at: 0, n: 0 }; m.g.gain.value = 0; m.g.connect(this.master); }
    if (!m.on) {
      m.on = true; m.i = 0; m.at = Math.max(m.at, t) + 0.35;
      m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(tn.vol, m.at - 0.05, 0.015);
    }
    if (m.at < t) m.at = t + 0.05;                       // tras un parón (pestaña oculta) sigue sin amontonar notas
    while (m.at < t + 0.5) {
      const [note, len] = tn.notes[m.i++ % tn.notes.length];
      if (note) this._pluck(440 * Math.pow(2, (note - 69) / 12), m.at, m.g);
      m.at += len * tn.beat; m.n++;
    }
  }
  // Música del menú (ver MUSIC). on: suena (menú) o calla (carrera). Las notas se programan con `ahead` segundos de adelanto,
  // así que si la página deja de dibujar (pestaña oculta) se apaga sola. Sale por el volumen general: respeta SONIDO: NO.
  music(on, ahead = 0.4) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime; let m = this.mz;
    if (!on) { if (m && m.on) { m.on = false; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, 0.1); } return; }
    if (!m) m = this.mz = this._musicBus();
    if (!m.on) { m.on = true; m.i = 0; m.at = t + 0.3; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(MUSIC.vol, t, 0.25); }
    if (m.at < t) m.at = t + 0.05;                       // tras un parón sigue sin amontonar notas
    const st = 15 / MUSIC.bpm;
    while (m.at < t + ahead) { this._musicStep(m, m.i % 256, m.at, st, m.i >= 256); m.i++; m.at += st; }
  }
  // Mesa de la música: una entrada por sección (con su filtro), algo de sala (reverberación generada) y salida al volumen general
  _musicBus() {
    const ctx = this.ctx, g = ctx.createGain(); g.gain.value = 0; g.connect(this.master);
    const f = (type, freq, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; n.connect(g); return n; };
    const len = Math.floor(ctx.sampleRate * 1.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const rv = ctx.createConvolver(), wet = ctx.createGain(); rv.buffer = ir; wet.gain.value = 0.22; g.connect(rv).connect(wet).connect(this.master);
    return { g, on: false, i: 0, at: 0, str: f('lowpass', 3400), pad: f('lowpass', 1100), bass: f('lowpass', 520), hi: f('highpass', 4500) };
  }
  // nota de oscilador con ataque y caída lineales
  _mn(dest, type, midi, at, dur, vol, att = 0.01, rel = 0.08, det = 0) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz(midi); o.detune.value = det;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + att);
    g.gain.setValueAtTime(vol, Math.max(at + att, at + dur - rel)); g.gain.linearRampToValueAtTime(0, at + dur);
    o.connect(g).connect(dest); o.start(at); o.stop(at + dur + 0.03);
  }
  // metal: dos sierras desafinadas y un filtro que se abre con el ataque
  _brass(dest, midi, at, dur, vol, bright = 4) {
    const ctx = this.ctx, fl = ctx.createBiquadFilter(), f0 = hz(midi);
    fl.type = 'lowpass'; fl.Q.value = 1.1; fl.frequency.setValueAtTime(f0 * 1.3, at);
    fl.frequency.linearRampToValueAtTime(Math.min(f0 * (bright + 1.5), 4200), at + 0.08); fl.frequency.setTargetAtTime(Math.min(f0 * bright, 3400), at + 0.08, 0.25);
    fl.connect(dest);
    this._mn(fl, 'sawtooth', midi, at, dur, vol, 0.045, 0.12, -8); this._mn(fl, 'sawtooth', midi, at, dur, vol, 0.045, 0.12, 8);
  }
  // golpe de ruido filtrado (caja, plato, parche del bombo); up > 0: crece durante `up` segundos antes del golpe (redoble de plato)
  _hit(dest, at, dur, vol, type, f0, f1, up = 0) {
    const ctx = this.ctx, src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = this.noiseBuf; src.loop = true;
    fl.type = type; fl.frequency.setValueAtTime(f0, at - up); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, at + dur);
    if (up) { g.gain.setValueAtTime(0.0001, at - up); g.gain.exponentialRampToValueAtTime(vol, at); } else { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.004); }
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(fl).connect(g).connect(dest); src.start(at - up, (at * 7.13) % 1.5); src.stop(at + dur + 0.05);
  }
  // bombo grande: tono que cae y parche
  _boom(dest, at, vol) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(52, at + 0.16);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.75);
    o.connect(g).connect(dest); o.start(at); o.stop(at + 0.8);
    this._hit(dest, at, 0.28, vol * 0.5, 'lowpass', 900, 140);
  }
  // un paso (semicorchea) del bucle: i = 0…255; again: no es la primera vuelta (el plato del primer compás sólo suena al repetir)
  _musicStep(m, i, at, st, again) {
    const bar = i >> 4, q = i & 15, ch = MUSIC.chords[bar], full = bar >= 8, mid = bar >= 4, g = m.g;
    // cuerdas: ostinato en semicorcheas, con acento en cada tiempo
    const on = ch[MUSIC.ost[q] % 3] + 12 + (MUSIC.ost[q] === 3 ? 12 : 0);
    this._mn(m.str, 'sawtooth', on, at, st * 0.92, (q % 4 ? 0.07 : 0.115) * (full ? 1.3 : mid ? 1 : 0.75), 0.004, st * 0.8);
    if (full) this._mn(m.str, 'sawtooth', on + 12, at, st * 0.9, q % 4 ? 0.04 : 0.07, 0.004, st * 0.8, 6);
    if (q === 0) {
      const bl = st * 16;
      // coro de fondo: el acorde entero, con ataque lento
      for (const n of [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24]) { this._mn(m.pad, 'sawtooth', n, at, bl * 1.04, 0.034, 0.5, 0.5, -9); this._mn(m.pad, 'sawtooth', n, at, bl * 1.04, 0.034, 0.5, 0.5, 9); }
      // bajo tenido en la entrada
      if (!full) { this._mn(m.bass, 'sawtooth', ch[0], at, bl, 0.16, 0.06, 0.3); this._mn(g, 'sine', ch[0] + 12, at, bl, 0.07, 0.06, 0.3); }
      if (bar === 8 || (bar === 0 && again)) this._hit(m.hi, at, 2.2, 0.16, 'highpass', 5200, 0);      // plato
      if (bar === 7 || bar === 15) this._hit(m.hi, at + bl, 0.05, 0.1, 'highpass', 3800, 0, bl * 0.95);      // redoble de plato que crece hasta el compás siguiente
    }
    // bajo en corcheas con toda la orquesta
    if (full && !(q & 1)) { this._mn(m.bass, 'sawtooth', ch[0], at, st * 1.7, q % 4 ? 0.17 : 0.24, 0.006, st * 0.9); this._mn(g, 'sine', ch[0] + 12, at, st * 1.7, 0.05, 0.006, st * 0.9); }
    // percusión
    if ((full ? MUSIC.full : MUSIC.drum[bar]).includes(q)) this._boom(g, at, (q === 0 ? 0.75 : 0.5) * (full ? 1.15 : 1));
    if (full && (q === 4 || q === 12)) this._hit(g, at, 0.16, 0.3, 'bandpass', 1900, 1200);      // caja
    if (bar === 15 && q >= 8) this._hit(g, at, 0.09, 0.05 + 0.014 * (q - 8), 'bandpass', 1900, 1400);      // redoble final
    // metales: el tema, doblado a la octava baja con toda la orquesta
    for (const [b, s0, len, n] of MUSIC.lead) if (b === bar && s0 === q) {
      this._brass(g, n, at, len * st * 0.96, full ? 0.13 : 0.1, full ? 5 : 3.2);
      if (full) this._brass(g, n - 12, at, len * st * 0.96, 0.1, 4.5);
    }
  }
  // Nota de caja de música: lengüeta pulsada (fundamental y un armónico agudo) que se apaga sola
  _pluck(freq, at, dest) {
    const ctx = this.ctx, o = ctx.createOscillator(), h = ctx.createOscillator(), g = ctx.createGain(), hg = ctx.createGain();
    o.frequency.value = freq; h.frequency.value = freq * 4; hg.gain.value = 0.2;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(1, at + 0.006); g.gain.exponentialRampToValueAtTime(0.001, at + 1.1);
    o.connect(g); h.connect(hg).connect(g); g.connect(dest);
    o.start(at); h.start(at); o.stop(at + 1.15); h.stop(at + 1.15);
  }
  crash(k) { if (!this.ctx) return; this._burst(0.4, 1800, 180, 0.35 + 0.45 * k); this._tone(95, 0.3, 0.5 * k + 0.2, 'sine', 0, 38); }
  // pistola neumática de los boxes: carraca corta sobre un soplido de aire
  gun() { if (!this.ctx) return; for (let i = 0; i < 9; i++) this._tone(170 + (i % 2) * 45, 0.035, 0.09, 'sawtooth', i * 0.05); this._burst(0.5, 2600, 1400, 0.1, 'bandpass'); }
  blowoff() { if (this.ctx) this._burst(0.35, 3200, 700, 0.22, 'bandpass'); }
  coin() { if (!this.ctx) return; this._tone(1320, 0.07, 0.1, 'square'); this._tone(1760, 0.12, 0.1, 'square', 0.06); }
  beep(hi) { if (this.ctx) this._tone(hi ? 1040 : 520, hi ? 0.5 : 0.18, 0.22, 'square'); }
  chime() { if (!this.ctx) return; [660, 880, 1320].forEach((fq, i) => this._tone(fq, 0.25, 0.16, 'triangle', i * 0.09)); }
  buy() { if (!this.ctx) return; [523, 659, 784, 1047].forEach((fq, i) => this._tone(fq, 0.2, 0.14, 'triangle', i * 0.07)); }
}
