// Ilustraciones SVG de producto generadas por código.
// Son imágenes de muestra para el catálogo de prueba: sustituir por fotografía real
// (ver README) antes de abrir la tienda.

const f = (n) => Number(n.toFixed(1));

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function rgbToHex(rgb) {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
/** Mezcla un color con blanco (t > 0) o con negro (t < 0). */
export function tono(hex, t) {
  const rgb = hexToRgb(hex);
  const target = t >= 0 ? 255 : 0;
  const k = Math.abs(t);
  return rgbToHex(rgb.map((v) => v + (target - v) * k));
}

function azar(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function semilla(texto) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const VERDE = '#5f7a5a';
const VERDE_OSCURO = '#3f5a43';
const EUCALIPTO = '#8fa89a';
const MADERA = '#b98d5e';

// ---------- Piezas ----------

/** Rosa vista desde arriba. */
function rosaTop(cx, cy, r, color, giro = 0) {
  const anillos = [
    { n: 6, dist: 0.5, radio: 0.56, t: -0.12 },
    { n: 5, dist: 0.36, radio: 0.47, t: 0 },
    { n: 5, dist: 0.23, radio: 0.37, t: 0.1 },
    { n: 4, dist: 0.12, radio: 0.27, t: -0.04 },
    { n: 3, dist: 0.05, radio: 0.17, t: -0.16 },
  ];
  const borde = tono(color, -0.3);
  let out = `<g stroke="${borde}" stroke-width="${f(r * 0.028)}" stroke-opacity=".55">`;
  out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.98)}" fill="${tono(color, -0.2)}" stroke="none"/>`;
  anillos.forEach((a, i) => {
    for (let k = 0; k < a.n; k++) {
      const ang = giro + i * 0.7 + (k / a.n) * Math.PI * 2;
      const x = cx + Math.cos(ang) * a.dist * r;
      const y = cy + Math.sin(ang) * a.dist * r;
      out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(a.radio * r)}" fill="${tono(color, a.t + (k % 2 ? 0.05 : 0))}"/>`;
    }
  });
  out += `<path d="M ${f(cx - r * 0.07)} ${f(cy)} a ${f(r * 0.07)} ${f(r * 0.07)} 0 1 1 ${f(r * 0.1)} ${f(r * 0.05)}" fill="none" stroke-opacity=".8"/>`;
  return out + '</g>';
}

/** Rosa vista de lado (capullo abierto), s = tamaño del capullo. */
function rosaLado(cx, cy, s, color) {
  const o = tono(color, -0.28);
  const p = (d) => d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => `${f(cx + x * s)},${f(cy + y * s)}`);
  return `<g stroke="${o}" stroke-width="${f(s * 0.022)}" stroke-opacity=".5" stroke-linejoin="round">
<path d="${p('M -0.2,0.55 L -0.42,0.78 L -0.05,0.66 L 0,0.86 L 0.05,0.66 L 0.42,0.78 L 0.2,0.55 Z')}" fill="${VERDE}" stroke="none"/>
<path d="${p('M -0.3,-0.42 C -0.78,-0.3 -0.86,0.28 -0.36,0.56 C -0.14,0.68 0.14,0.68 0.36,0.56 C 0.86,0.28 0.78,-0.3 0.3,-0.42 Z')}" fill="${tono(color, -0.16)}"/>
<path d="${p('M -0.34,-0.52 C -0.52,-0.1 -0.36,0.42 0,0.64 C 0.36,0.42 0.52,-0.1 0.34,-0.52 C 0.12,-0.66 -0.12,-0.66 -0.34,-0.52 Z')}" fill="${color}"/>
<path d="${p('M -0.24,-0.56 C -0.1,-0.3 0.1,-0.3 0.24,-0.56 C 0.1,-0.68 -0.1,-0.68 -0.24,-0.56 Z')}" fill="${tono(color, -0.3)}"/>
<path d="${p('M -0.62,-0.06 C -0.5,0.4 -0.2,0.6 0.04,0.64 C -0.16,0.36 -0.2,0 -0.14,-0.3 C -0.3,-0.06 -0.46,-0.02 -0.62,-0.06 Z')}" fill="${tono(color, 0.1)}"/>
<path d="${p('M 0.66,-0.1 C 0.56,0.38 0.26,0.6 -0.02,0.64 C 0.2,0.4 0.3,0.1 0.28,-0.24 C 0.4,-0.06 0.52,-0.04 0.66,-0.1 Z')}" fill="${tono(color, 0.04)}"/>
</g>`;
}

function hoja(x, y, largo, ang, color = VERDE) {
  const w = largo * 0.36;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})"><path d="M 0 0 C ${f(largo * 0.3)} ${f(-w)} ${f(largo * 0.75)} ${f(-w)} ${f(largo)} 0 C ${f(largo * 0.75)} ${f(w)} ${f(largo * 0.3)} ${f(w)} 0 0 Z" fill="${color}"/><path d="M 0 0 L ${f(largo * 0.9)} 0" stroke="${tono(color, -0.25)}" stroke-width="${f(largo * 0.025)}" fill="none" stroke-opacity=".6"/></g>`;
}

/** Rama de eucalipto: tallo curvo con hojas redondas en pares. */
function eucalipto(x, y, largo, ang, color = EUCALIPTO) {
  let out = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})"><path d="M 0 0 Q ${f(largo * 0.5)} ${f(-largo * 0.08)} ${f(largo)} 0" stroke="${tono(color, -0.3)}" stroke-width="${f(largo * 0.016)}" fill="none"/>`;
  const pares = 6;
  for (let i = 1; i <= pares; i++) {
    const t = i / pares;
    const px = largo * t;
    const py = -largo * 0.08 * 4 * t * (1 - t) * 0.5;
    const r = largo * (0.085 - t * 0.035);
    out += `<ellipse cx="${f(px)}" cy="${f(py - r * 1.05)}" rx="${f(r)}" ry="${f(r * 0.9)}" fill="${tono(color, i % 2 ? 0 : 0.12)}"/>`;
    out += `<ellipse cx="${f(px - r * 0.4)}" cy="${f(py + r * 1.05)}" rx="${f(r)}" ry="${f(r * 0.9)}" fill="${tono(color, i % 2 ? 0.1 : -0.06)}"/>`;
  }
  return out + '</g>';
}

function lavanda(x, y, largo, ang, color = '#8a78b8') {
  let out = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})"><path d="M 0 0 L ${f(largo)} 0" stroke="#7d9273" stroke-width="${f(largo * 0.014)}"/>`;
  for (let i = 0; i < 9; i++) {
    const px = largo * (0.52 + i * 0.055);
    const r = largo * (0.034 - i * 0.002);
    out += `<ellipse cx="${f(px)}" cy="${f(i % 2 ? -r : r)}" rx="${f(r * 1.25)}" ry="${f(r)}" fill="${tono(color, i % 3 === 0 ? 0.15 : 0)}"/>`;
  }
  return out + '</g>';
}

function paniculata(x, y, largo, ang, rnd, color = '#ffffff') {
  let out = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})" stroke="#93a48a" stroke-width="${f(largo * 0.01)}" fill="none">`;
  out += `<path d="M 0 0 L ${f(largo * 0.6)} 0"/>`;
  const puntas = [];
  for (let i = 0; i < 7; i++) {
    const a = (rnd() - 0.5) * 1.5;
    const l = largo * (0.25 + rnd() * 0.2);
    const bx = largo * (0.35 + rnd() * 0.3);
    const ex = bx + Math.cos(a) * l;
    const ey = Math.sin(a) * l;
    out += `<path d="M ${f(bx)} 0 L ${f(ex)} ${f(ey)}"/>`;
    puntas.push([ex, ey]);
  }
  out += '</g>';
  out += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})">`;
  for (const [ex, ey] of puntas) out += `<circle cx="${f(ex)}" cy="${f(ey)}" r="${f(largo * 0.03)}" fill="${color}" stroke="${tono('#c9c2b4', 0)}" stroke-width="${f(largo * 0.006)}"/>`;
  return out + '</g>';
}

/** Hortensia: cúmulo de florecillas de cuatro pétalos. */
function hortensia(cx, cy, r, color, rnd) {
  let out = `<g><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${tono(color, -0.18)}"/>`;
  const n = 19;
  for (let i = 0; i < n; i++) {
    const ang = i * 2.399963;
    const d = r * 0.86 * Math.sqrt((i + 0.5) / n);
    const x = cx + Math.cos(ang) * d;
    const y = cy + Math.sin(ang) * d;
    const pr = r * 0.17;
    const c = tono(color, (rnd() - 0.4) * 0.3);
    out += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rnd() * 90)})" fill="${c}">`;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out += `<circle cx="${f(dx * pr * 0.72)}" cy="${f(dy * pr * 0.72)}" r="${f(pr * 0.78)}"/>`;
    out += `<circle r="${f(pr * 0.24)}" fill="${tono(color, -0.35)}"/></g>`;
  }
  return out + '</g>';
}

function pino(x, y, largo, ang, color = '#3e6b4f') {
  let out = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})" stroke="${color}" stroke-width="${f(largo * 0.022)}" stroke-linecap="round" fill="none"><path d="M 0 0 L ${f(largo)} 0" stroke="${tono(color, -0.3)}"/>`;
  for (let i = 1; i <= 9; i++) {
    const px = (largo * i) / 9.5;
    const l = largo * (0.3 - i * 0.016);
    out += `<path d="M ${f(px)} 0 l ${f(l * 0.62)} ${f(-l * 0.78)} M ${f(px)} 0 l ${f(l * 0.62)} ${f(l * 0.78)}" stroke="${tono(color, i % 2 ? 0 : 0.14)}"/>`;
  }
  return out + '</g>';
}

function pina(cx, cy, s, ang = 0) {
  const c = '#8a5a3a';
  let out = `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${f(ang)})"><ellipse rx="${f(s * 0.62)}" ry="${f(s)}" fill="${c}"/>`;
  for (let fila = -3; fila <= 3; fila++) {
    const ancho = Math.sqrt(1 - (fila / 3.8) ** 2) * s * 0.62;
    const n = Math.max(1, Math.round(ancho / (s * 0.24)));
    for (let k = 0; k < n; k++) {
      const x = n === 1 ? 0 : -ancho * 0.7 + (k / (n - 1)) * ancho * 1.4;
      out += `<path d="M ${f(x - s * 0.15)} ${f(fila * s * 0.26)} q ${f(s * 0.15)} ${f(s * 0.24)} ${f(s * 0.3)} 0" fill="${tono(c, 0.2)}" stroke="${tono(c, -0.3)}" stroke-width="${f(s * 0.03)}"/>`;
    }
  }
  return out + '</g>';
}

function bayas(cx, cy, r, color = '#b3262e') {
  return `<g><circle cx="${f(cx - r)}" cy="${f(cy)}" r="${f(r)}" fill="${color}"/><circle cx="${f(cx + r * 0.8)}" cy="${f(cy - r * 0.5)}" r="${f(r)}" fill="${tono(color, -0.12)}"/><circle cx="${f(cx + r * 0.2)}" cy="${f(cy + r * 1.1)}" r="${f(r)}" fill="${tono(color, 0.1)}"/><circle cx="${f(cx - r * 1.2)}" cy="${f(cy - r * 0.3)}" r="${f(r * 0.25)}" fill="#fff" fill-opacity=".6"/></g>`;
}

function lazo(cx, cy, s, color) {
  const o = tono(color, -0.25);
  return `<g transform="translate(${f(cx)} ${f(cy)})" stroke="${o}" stroke-width="${f(s * 0.03)}" stroke-linejoin="round">
<path d="M 0 0 L ${f(-s * 0.55)} ${f(s * 1.2)} L ${f(-s * 0.25)} ${f(s * 1.05)} L ${f(-s * 0.1)} ${f(s * 1.3)} Z" fill="${tono(color, -0.1)}"/>
<path d="M 0 0 L ${f(s * 0.55)} ${f(s * 1.2)} L ${f(s * 0.25)} ${f(s * 1.05)} L ${f(s * 0.1)} ${f(s * 1.3)} Z" fill="${tono(color, -0.1)}"/>
<path d="M 0 0 C ${f(-s * 0.5)} ${f(-s * 0.7)} ${f(-s * 1.3)} ${f(-s * 0.5)} ${f(-s * 1.2)} 0 C ${f(-s * 1.3)} ${f(s * 0.5)} ${f(-s * 0.5)} ${f(s * 0.5)} 0 0 Z" fill="${color}"/>
<path d="M 0 0 C ${f(s * 0.5)} ${f(-s * 0.7)} ${f(s * 1.3)} ${f(-s * 0.5)} ${f(s * 1.2)} 0 C ${f(s * 1.3)} ${f(s * 0.5)} ${f(s * 0.5)} ${f(s * 0.5)} 0 0 Z" fill="${color}"/>
<rect x="${f(-s * 0.2)}" y="${f(-s * 0.24)}" width="${f(s * 0.4)}" height="${f(s * 0.48)}" rx="${f(s * 0.12)}" fill="${tono(color, 0.12)}"/></g>`;
}

function sombra(cx, cy, rx, ry, op = 0.16) {
  return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="#3a2a1e" fill-opacity="${op}"/>`;
}

// ---------- Composiciones ----------

function cupula({ colores, n = 1, led = false, mini = false }) {
  const cx = 400;
  const baseY = mini ? 610 : 640;
  const ancho = mini ? 190 : n === 3 ? 300 : 230;
  const alto = mini ? 300 : n === 3 ? 430 : 420;
  const top = baseY - alto;
  let out = sombra(cx, baseY + 46, ancho * 0.72, 22);
  // base de madera
  out += `<ellipse cx="${cx}" cy="${baseY + 26}" rx="${f(ancho / 2 + 34)}" ry="24" fill="${tono(MADERA, -0.22)}"/>`;
  out += `<rect x="${f(cx - ancho / 2 - 34)}" y="${baseY}" width="${f(ancho + 68)}" height="26" fill="${tono(MADERA, -0.1)}"/>`;
  out += `<ellipse cx="${cx}" cy="${baseY}" rx="${f(ancho / 2 + 34)}" ry="24" fill="${MADERA}"/>`;
  out += `<ellipse cx="${cx}" cy="${baseY}" rx="${f(ancho / 2)}" ry="16" fill="${tono(MADERA, 0.18)}"/>`;
  // rosas
  const tallos = n === 3 ? [[-74, 250, 62, 0], [0, 330, 70, 1], [78, 220, 58, 2]] : [[0, mini ? 190 : 290, mini ? 62 : 82, 0]];
  const pintar = [...tallos].sort((a, b) => a[1] - b[1]);
  for (const [dx, h, s, i] of pintar) {
    const x = cx + dx;
    const color = colores[i % colores.length];
    out += `<path d="M ${x} ${baseY - 4} C ${x + 10} ${f(baseY - h * 0.4)} ${x - 10} ${f(baseY - h * 0.7)} ${x} ${f(baseY - h + s * 0.6)}" stroke="${VERDE_OSCURO}" stroke-width="${mini ? 6 : 7}" fill="none" stroke-linecap="round"/>`;
    out += hoja(x + 2, baseY - h * 0.42, s * 0.95, -32, VERDE);
    out += hoja(x - 2, baseY - h * 0.6, s * 0.85, -150, tono(VERDE, -0.12));
    out += rosaLado(x, baseY - h, s, color);
  }
  // pétalos caídos
  out += `<ellipse cx="${f(cx - ancho * 0.26)}" cy="${baseY - 2}" rx="17" ry="7" fill="${colores[0]}" transform="rotate(-12 ${f(cx - ancho * 0.26)} ${baseY - 2})"/>`;
  out += `<ellipse cx="${f(cx + ancho * 0.28)}" cy="${baseY + 2}" rx="14" ry="6" fill="${tono(colores[0], -0.15)}" transform="rotate(16 ${f(cx + ancho * 0.28)} ${baseY + 2})"/>`;
  // luces
  if (led) {
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const y = baseY - 14 - t * (alto - 80);
      const x = cx + Math.sin(t * Math.PI * 4.2) * (ancho / 2 - 30) * (1 - t * 0.35);
      pts.push([x, y]);
    }
    out += `<path d="M ${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L ')}" stroke="#c9a54a" stroke-width="1.6" fill="none" stroke-opacity=".7"/>`;
    for (const [x, y] of pts) out += `<circle cx="${f(x)}" cy="${f(y)}" r="11" fill="#ffd97a" fill-opacity=".28"/><circle cx="${f(x)}" cy="${f(y)}" r="4.5" fill="#ffe9a8"/>`;
  }
  // cristal
  const r = ancho / 2;
  const d = `M ${cx - r} ${baseY} L ${cx - r} ${f(top + r)} A ${r} ${r} 0 0 1 ${cx + r} ${f(top + r)} L ${cx + r} ${baseY}`;
  out += `<path d="${d}" fill="#ffffff" fill-opacity=".2" stroke="#ffffff" stroke-width="5" stroke-opacity=".9"/>`;
  out += `<path d="${d}" fill="none" stroke="#9fb0ad" stroke-width="1.5" stroke-opacity=".7"/>`;
  out += `<path d="M ${f(cx - r + 22)} ${f(baseY - 40)} L ${f(cx - r + 22)} ${f(top + r)} A ${f(r - 22)} ${f(r - 22)} 0 0 1 ${f(cx - r * 0.3)} ${f(top + 30)}" fill="none" stroke="#fff" stroke-width="9" stroke-opacity=".55" stroke-linecap="round"/>`;
  out += `<circle cx="${cx}" cy="${f(top - 12)}" r="13" fill="#ffffff" fill-opacity=".5" stroke="#9fb0ad" stroke-width="1.5"/>`;
  return out;
}

const POSICIONES = {
  redonda: {
    1: [[0, 0]],
    7: [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * 2, Math.sin((i * Math.PI) / 3) * 2])],
    12: [
      ...Array.from({ length: 3 }, (_, i) => [Math.cos((i * 2 * Math.PI) / 3 - Math.PI / 2) * 1.16, Math.sin((i * 2 * Math.PI) / 3 - Math.PI / 2) * 1.16]),
      ...Array.from({ length: 9 }, (_, i) => [Math.cos((i * 2 * Math.PI) / 9 - Math.PI / 2 + 0.35) * 3.02, Math.sin((i * 2 * Math.PI) / 9 - Math.PI / 2 + 0.35) * 3.02]),
    ],
  },
  cuadrada: {
    1: [[0, 0]],
    9: [-2, 0, 2].flatMap((y) => [-2, 0, 2].map((x) => [x, y])),
  },
  corazon: {
    16: [
      [-3, -3], [-1, -3], [1, -3], [3, -3],
      [-4, -1.25], [-2, -1.25], [0, -1.25], [2, -1.25], [4, -1.25],
      [-3, 0.5], [-1, 0.5], [1, 0.5], [3, 0.5],
      [-1, 2.25], [1, 2.25],
      [0, 4],
    ],
  },
};

function caja({ forma = 'redonda', n = 7, colores, cajaColor = '#1f1f22', lazoColor }) {
  const cx = 400;
  const cy = forma === 'corazon' ? 395 : 400;
  const pos = POSICIONES[forma][n];
  const extension = Math.max(...pos.map(([x, y]) => Math.hypot(x, y))) + 1;
  const radioCaja = forma === 'corazon' ? 300 : n === 1 ? 170 : 262;
  const u = forma === 'corazon' ? 52 : (radioCaja - 16) / extension; // radio de cada rosa = u
  const borde = tono(cajaColor, cajaColor === '#1f1f22' ? 0.18 : -0.12);
  let out = '';
  if (forma === 'redonda') {
    out += sombra(cx + 10, cy + 20, radioCaja + 16, radioCaja + 10, 0.18);
    out += `<circle cx="${cx}" cy="${cy}" r="${radioCaja + 14}" fill="${cajaColor}"/>`;
    out += `<circle cx="${cx}" cy="${cy}" r="${radioCaja + 14}" fill="none" stroke="${borde}" stroke-width="3"/>`;
    out += `<circle cx="${cx}" cy="${cy}" r="${radioCaja}" fill="${tono(cajaColor, -0.35)}"/>`;
  } else if (forma === 'cuadrada') {
    const L = radioCaja * (n === 1 ? 1.0 : 0.86) + 14;
    out += `<rect x="${f(cx - L + 10)}" y="${f(cy - L + 22)}" width="${f(L * 2)}" height="${f(L * 2)}" rx="20" fill="#3a2a1e" fill-opacity=".18"/>`;
    out += `<rect x="${f(cx - L)}" y="${f(cy - L)}" width="${f(L * 2)}" height="${f(L * 2)}" rx="18" fill="${cajaColor}" stroke="${borde}" stroke-width="3"/>`;
    out += `<rect x="${f(cx - L + 14)}" y="${f(cy - L + 14)}" width="${f(L * 2 - 28)}" height="${f(L * 2 - 28)}" rx="10" fill="${tono(cajaColor, -0.35)}"/>`;
  } else {
    const k = 1.0;
    const h = (s, extra) => {
      const p = (x, y) => `${f(cx + x * s * k)} ${f(cy + y * s * k + (extra || 0))}`;
      return `M ${p(0, -3.1)} C ${p(1.2, -5.4)} ${p(5.9, -5.2)} ${p(5.7, -1.6)} C ${p(5.5, 1.4)} ${p(2.2, 3.6)} ${p(0, 5.9)} C ${p(-2.2, 3.6)} ${p(-5.5, 1.4)} ${p(-5.7, -1.6)} C ${p(-5.9, -5.2)} ${p(-1.2, -5.4)} ${p(0, -3.1)} Z`;
    };
    out += `<path d="${h(u * 1.06, 22)}" fill="#3a2a1e" fill-opacity=".18" transform="translate(10 0)"/>`;
    out += `<path d="${h(u * 1.06)}" fill="${cajaColor}" stroke="${borde}" stroke-width="3"/>`;
    out += `<path d="${h(u * 0.99)}" fill="${tono(cajaColor, -0.35)}"/>`;
  }
  pos.forEach(([x, y], i) => {
    const color = colores[i % colores.length];
    out += rosaTop(cx + x * u, cy + y * u, u * (n === 1 ? 0.9 : 0.97), color, i * 1.3);
  });
  if (lazoColor) out += lazo(cx + (forma === 'cuadrada' ? 150 : 185), cy + (forma === 'corazon' ? 150 : 195), 46, lazoColor);
  return out;
}

function tallo({ colores, n = 1, lazoColor = '#e9dcc7' }) {
  let out = sombra(400, 706, 190, 16, 0.12);
  const cfg = n === 3 ? [[-18, 330, 200, 0], [16, 470, 215, 2], [0, 400, 150, 1]] : [[8, 400, 190, 0]];
  const nudo = [400, 560];
  for (const [giro, x, y, i] of cfg) {
    const color = colores[i % colores.length];
    out += `<g transform="rotate(${giro} ${nudo[0]} ${nudo[1]})">`;
    out += `<path d="M ${nudo[0]} 700 C ${nudo[0] + 8} 600 ${x - 6} ${y + 250} ${x} ${y + 60}" stroke="${VERDE_OSCURO}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    out += hoja(x + 2, y + 190, 96, -34, VERDE);
    out += hoja(x - 2, y + 260, 86, -148, tono(VERDE, -0.12));
    out += rosaLado(x, y, 104, color);
    out += '</g>';
  }
  if (n === 3) out += lazo(nudo[0], nudo[1] + 20, 44, lazoColor);
  return out;
}

function florDe(tipo, x, y, r, color, rnd, i) {
  if (tipo === 'hortensia') return hortensia(x, y, r, color, rnd);
  return rosaTop(x, y, r * 0.95, color, i * 1.1);
}

function ramo({ flores, ramas = [], papel = '#d9c3a3', lazoColor = '#f2ece2' }, rnd) {
  const cx = 400;
  let out = sombra(cx, 742, 150, 14, 0.12);
  // ramas de fondo
  const nR = 9;
  for (let i = 0; i < nR; i++) {
    const tipo = ramas[i % Math.max(1, ramas.length)];
    if (!tipo) break;
    const ang = -165 + (i / (nR - 1)) * 150;
    const rad = (ang * Math.PI) / 180;
    const x = cx + Math.cos(rad) * 110;
    const y = 330 + Math.sin(rad) * 90;
    const largo = 185 + rnd() * 40;
    if (tipo === 'eucalipto') out += eucalipto(x, y, largo, ang);
    else if (tipo === 'lavanda') out += lavanda(x, y, largo * 1.05, ang);
    else if (tipo === 'paniculata') out += paniculata(x, y, largo, ang, rnd);
    else if (tipo === 'pino') out += pino(x, y, largo, ang);
    else if (tipo === 'tierra') out += eucalipto(x, y, largo, ang, '#c49a6c');
  }
  // papel
  out += `<path d="M ${cx - 196} 360 L ${cx - 36} 730 L ${cx + 36} 730 L ${cx + 196} 360 Z" fill="${papel}"/>`;
  out += `<path d="M ${cx - 196} 360 L ${cx - 36} 730 L ${cx} 730 L ${cx - 40} 380 Z" fill="${tono(papel, -0.1)}"/>`;
  out += `<path d="M ${cx + 196} 360 L ${cx + 36} 730 L ${cx + 10} 730 L ${cx + 70} 380 Z" fill="${tono(papel, 0.2)}"/>`;
  // flores
  const slots = [
    [-150, 330, 64], [150, 330, 64], [-84, 262, 68], [84, 262, 68], [0, 222, 70],
    [-104, 372, 66], [104, 372, 66], [0, 330, 80], [-48, 416, 60], [52, 420, 60],
  ];
  slots.forEach(([dx, y, r], i) => {
    const fl = flores[i % flores.length];
    out += florDe(fl.tipo, cx + dx, y, r, fl.color, rnd, i);
  });
  out += lazo(cx, 600, 40, lazoColor);
  return out;
}

function corona({ estilo = 'eucalipto', colores = [] }, rnd) {
  const cx = 400;
  const cy = 400;
  const R = 232;
  let out = `<circle cx="${cx + 8}" cy="${cy + 18}" r="${R}" fill="none" stroke="#3a2a1e" stroke-opacity=".12" stroke-width="96"/>`;
  out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${estilo === 'navidad' ? '#2f5540' : '#7d9486'}" stroke-width="54"/>`;
  const n = estilo === 'navidad' ? 30 : 44;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const deg = (a * 180) / Math.PI;
    for (const lado of [-1, 0, 1]) {
      if (estilo === 'navidad' && lado === 0) continue;
      const rr = R + lado * (estilo === 'navidad' ? 16 : 20);
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      const ang = deg + 90 + lado * 38 + (rnd() - 0.5) * 20;
      if (estilo === 'navidad') out += pino(x, y, 92, ang, i % 3 ? '#3e6b4f' : '#4f7f5e');
      else out += hoja(x, y, 58 + rnd() * 16, ang, tono(EUCALIPTO, [0, 0.16, -0.16, 0.06][(i + lado + 1) % 4]));
    }
  }
  if (estilo === 'navidad') {
    for (const [a, tipo] of [[200, 'pina'], [228, 'bayas'], [252, 'pina'], [20, 'bayas'], [100, 'bayas'], [320, 'pina'], [150, 'bayas']]) {
      const rad = (a * Math.PI) / 180;
      const x = cx + Math.cos(rad) * R;
      const y = cy + Math.sin(rad) * R;
      out += tipo === 'pina' ? pina(x, y, 38, a) : bayas(x, y, 13);
    }
    out += lazo(cx, cy + R - 6, 62, '#b3262e');
  } else {
    const arcos = [[118, 58], [148, 70], [182, 60], [210, 46]];
    arcos.forEach(([a, r], i) => {
      const rad = (a * Math.PI) / 180;
      out += rosaTop(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R, r, colores[i % colores.length], i);
    });
  }
  return out;
}

function cuadro({ flores, marco = '#c9a97c', fondo = '#fbf8f2' }, rnd) {
  let out = `<rect x="182" y="122" width="460" height="580" rx="6" fill="#3a2a1e" fill-opacity=".16"/>`;
  out += `<rect x="170" y="110" width="460" height="580" rx="6" fill="${marco}"/>`;
  out += `<rect x="170" y="110" width="460" height="580" rx="6" fill="none" stroke="${tono(marco, -0.2)}" stroke-width="3"/>`;
  out += `<rect x="204" y="144" width="392" height="512" fill="${fondo}"/>`;
  out += `<rect x="204" y="144" width="392" height="512" fill="none" stroke="${tono(marco, -0.3)}" stroke-width="2" stroke-opacity=".5"/>`;
  out += eucalipto(400, 560, 250, -118);
  out += eucalipto(400, 560, 230, -62);
  out += lavanda(400, 580, 300, -100);
  out += lavanda(400, 580, 280, -78);
  out += paniculata(400, 540, 230, -138, rnd);
  out += paniculata(400, 540, 230, -42, rnd);
  out += `<path d="M 400 620 L 400 470" stroke="${VERDE_OSCURO}" stroke-width="6"/>`;
  const slots = [[-70, 430, 54], [72, 436, 52], [0, 372, 62], [0, 480, 50]];
  slots.forEach(([dx, y, r], i) => {
    const fl = flores[i % flores.length];
    out += florDe(fl.tipo, 400 + dx, y, r, fl.color, rnd, i);
  });
  out += lazo(400, 588, 26, '#e7dcc8');
  return out;
}

function centro({ flores, ramas = ['eucalipto'], base = '#ece5d8' }, rnd) {
  const cx = 400;
  let out = sombra(cx, 668, 250, 20, 0.14);
  for (let i = 0; i < 8; i++) {
    const ang = -172 + (i / 7) * 164;
    const rad = (ang * Math.PI) / 180;
    const x = cx + Math.cos(rad) * 150;
    const y = 470 + Math.sin(rad) * 70;
    const tipo = ramas[i % ramas.length];
    if (tipo === 'pino') out += pino(x, y, 170, ang);
    else if (tipo === 'paniculata') out += paniculata(x, y, 170, ang, rnd);
    else out += eucalipto(x, y, 170, ang);
  }
  out += `<path d="M 190 520 L 610 520 C 600 620 540 660 400 660 C 260 660 200 620 190 520 Z" fill="${base}"/>`;
  out += `<ellipse cx="${cx}" cy="520" rx="210" ry="22" fill="${tono(base, -0.14)}"/>`;
  const slots = [[-170, 492, 56], [170, 492, 56], [-104, 440, 62], [104, 440, 62], [0, 404, 66], [-56, 498, 60], [60, 500, 60], [0, 470, 58]];
  slots.forEach(([dx, y, r], i) => {
    const fl = flores[i % flores.length];
    if (fl.tipo === 'pina') out += pina(cx + dx, y, r * 0.62, (i % 2 ? 1 : -1) * 20);
    else out += florDe(fl.tipo, cx + dx, y, r, fl.color, rnd, i);
  });
  return out;
}

const COMPOSICIONES = { cupula, caja, tallo, ramo, corona, cuadro, centro };

/**
 * Devuelve el SVG completo (800x800) de un producto.
 * @param {{slug:string, nombre:string, ilustracion:{tipo:string, fondo?:string}}} producto
 */
export function ilustrar(producto) {
  const { tipo, fondo = '#f3ece2', ...opciones } = producto.ilustracion;
  const dibujar = COMPOSICIONES[tipo];
  if (!dibujar) throw new Error(`Ilustración desconocida «${tipo}» en ${producto.slug}`);
  const rnd = azar(semilla(producto.slug));
  const cuerpo = dibujar(opciones, rnd);
  const titulo = producto.nombre.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img" aria-label="${titulo}">
<title>${titulo}</title>
<defs><radialGradient id="g" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="${tono(fondo, 0.45)}"/><stop offset="1" stop-color="${fondo}"/></radialGradient></defs>
<rect width="800" height="800" fill="url(#g)"/>
${cuerpo}
</svg>
`;
}

/** Icono del sitio: una rosa vista desde arriba. */
export function iconoRosa(color = '#a8324a') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${rosaTop(32, 32, 28, color, 0.4)}</svg>\n`;
}
