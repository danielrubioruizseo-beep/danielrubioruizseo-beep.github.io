// Coche fantasma de la contrarreloj: la trazada de la mejor marca propia, grabada y guardada en el dispositivo.
// Una muestra cada GHOST.dt segundos con la distancia recorrida desde el origen de la marca (la línea de meta de
// esa vuelta en los circuitos cerrados; la salida en el resto) y la posición lateral. Cada muestra ocupa 4
// caracteres: 12 bits de avance desde la anterior (cm) y 12 de posición lateral (cm, desplazada GHOST.xOff).
// Aquí sólo hay datos; el coche translúcido se monta y se dibuja en game.js.
import { clamp } from './util.js';

export const GHOST = { v: 1, dt: 0.125, max: 5760, xOff: 20.47 };      // max: 12 minutos; una marca más larga no se graba
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', INV = {};
for (let i = 0; i < 64; i++) INV[A[i]] = i;

export class GhostRec {
  // base: distancia (m) del origen de la marca
  constructor(base = 0) { this.base = base; this.n = 0; this.q = 0; this.s0 = 0; this.d = []; this.pt = -1; this.ps = 0; this.px = 0; this.full = false; }
  _push(s, x) {
    const c = Math.round(s * 100);
    if (!this.n) this.s0 = this.q = c;
    const ds = clamp(c - this.q, 0, 4095), xi = clamp(Math.round((x + GHOST.xOff) * 100), 0, 4095);
    this.q += ds; this.d.push(A[ds >> 6], A[ds & 63], A[xi >> 6], A[xi & 63]);
    if (++this.n >= GHOST.max) this.full = true;
  }
  // Estado en el instante t (s desde el origen de la marca): s = distancia (m), x = posición lateral (m).
  // Se llama en cada paso de la física; las muestras se interpolan a su instante exacto.
  add(t, s, x) {
    s -= this.base;
    if (this.pt < 0) { this.pt = t; this.ps = s; this.px = x; }
    while (!this.full && this.n * GHOST.dt <= t) {
      const k = t > this.pt ? clamp((this.n * GHOST.dt - this.pt) / (t - this.pt), 0, 1) : 1;
      this._push(this.ps + (s - this.ps) * k, this.px + (x - this.px) * k);
    }
    this.pt = t; this.ps = s; this.px = x;
  }
  // Cierra la marca, de duración T, con el coche a v m/s: añade las muestras que cubren el final y devuelve el
  // fantasma listo para guardar (null si no hay marca válida)
  end(T, v) {
    if (this.pt < 0 || !(T > 1)) return null;
    while (!this.full && (this.n - 1) * GHOST.dt < T + GHOST.dt) this._push(this.ps + v * (this.n * GHOST.dt - this.pt), this.px);
    if (this.full) return null;
    return { v: GHOST.v, t: Math.round(T * 1000) / 1000, dt: GHOST.dt, s0: this.s0 / 100, d: this.d.join('') };
  }
}

// De lo guardado a tablas: S = distancia desde el origen (m), X = posición lateral (m). null si no es válido.
export function decodeGhost(o) {
  if (!o || o.v !== GHOST.v || typeof o.d !== 'string' || !(o.t > 1) || !(o.dt > 0) || o.d.length % 4 || o.d.length < 16) return null;
  const n = o.d.length / 4, S = new Float32Array(n), X = new Float32Array(n);
  let q = Math.round((+o.s0 || 0) * 100);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const a = INV[o.d[j]], b = INV[o.d[j + 1]], c = INV[o.d[j + 2]], e = INV[o.d[j + 3]];
    if (a === undefined || b === undefined || c === undefined || e === undefined) return null;
    q += a * 64 + b; S[i] = q / 100; X[i] = (c * 64 + e) / 100 - GHOST.xOff;
  }
  if ((n - 1) * o.dt < o.t) return null;
  return { t: o.t, dt: o.dt, n, S, X, car: typeof o.car === 'string' ? o.car : '', fs: o.fs < 0 ? -1 : o.fs > 0 ? 1 : 0 };
}

// Dónde estaba el fantasma en el instante t: out.s (m desde el origen), out.x, out.v (m/s) y out.yaw (rumbo
// respecto del eje de la carretera, de la pendiente de la trazada)
export function ghostAt(D, t, out) {
  const f = clamp(t / D.dt, 0, D.n - 1.001), i = Math.floor(f), u = f - i, S = D.S, X = D.X;
  const p0 = X[Math.max(i - 1, 0)], p1 = X[i], p2 = X[i + 1], p3 = X[Math.min(i + 2, D.n - 1)], ds = S[i + 1] - S[i];
  out.s = S[i] + ds * u; out.v = ds / D.dt;
  out.x = 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
  const dx = 0.5 * ((p2 - p0) + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * u + 3 * (3 * p1 - p0 - 3 * p2 + p3) * u * u);
  out.yaw = Math.atan2(dx, Math.max(ds, 0.5));
  return out;
}

// En qué instante pasó el fantasma por la distancia s (null si aún no había salido de ahí o no llegó)
export function ghostTime(D, s) {
  const S = D.S; let lo = 0, hi = D.n - 1;
  if (!(s > S[0]) || s >= S[hi]) return null;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
  return (lo + (s - S[lo]) / Math.max(S[hi] - S[lo], 1e-6)) * D.dt;
}
