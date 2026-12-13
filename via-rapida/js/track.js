// Trazado sin fin generado por tramos: curvas con transición progresiva,
// rasantes y peralte. Todo en metros; el rumbo 0 mira hacia -Z.
import { SEG, STAGE_SEGS, MIS_STAGES, ROAD_HALF, RAIL_OFF, NMAIN, ALT, FORK, STAGES, stageOf } from './config.js';
import { mulberry32, clamp, lerp, smooth } from './util.js';

const FORK_C = 0.0024, FORK_DH = 0.4;   // curvatura y giro total con que se separa cada ramal

export class Track {
  // base: índice de la primera etapa (ciudad) de la misión
  // street: carrera callejera, una sola etapa por la ciudad `base`, sin bifurcación (la meta está al final de esa etapa)
  constructor(seed, base = 0, street = false) {
    this.seed = seed; this.base = base;
    this.rng = mulberry32(seed);
    this.goal = street ? 1 : MIS_STAGES;      // etapas hasta la meta
    // ciudades por las que pasa la misión; la bifurcación puede cambiar la central
    this.route = []; for (let k = 0; k < MIS_STAGES; k++) this.route.push(street ? base : base + k);
    this.px = [0]; this.py = [6]; this.pz = [0];
    this.hd = [0]; this.cv = [0]; this.sl = [0]; this.bk = [0];
    // copia «de obra»: igual que el eje real salvo en la bifurcación, donde guarda siempre el ramal derecho
    // (el izquierdo es su simétrico); con ella se dibuja el mundo, elija lo que elija el jugador
    this.wx = [0]; this.wz = [0]; this.wh = [0]; this.wc = [0];
    this.curT = 0; this.curLeft = 42;     // recta de salida
    this.slT = 0; this.slLeft = 50;
    this.wasCurve = false;
    this.ft = [0];                         // 0 = nada, 1 = túnel, 2 = puente
    this.feats = [];                       // { type, a, b, y, coast, susp, stage }
    this.cur = null;
    // bifurcación: a…b tramos de la zona de dos ramales, pick = tramo donde se decide ramal (los dos aún coinciden:
    // el cambio de eje no se nota), nose = tramo donde los separa la isleta,
    // side = 0 sin decidir · 1 ramal derecho · −1 izquierdo, cl[i − a] = distancia del eje del ramal al eje de simetría
    const alt = ALT[STAGES[base].mission];
    this.fork = alt >= 0 && !street ? { a: FORK.stage * STAGE_SEGS + FORK.a, b: FORK.stage * STAGE_SEGS + FORK.b, k: FORK.stage + 1, pick: FORK.stage * STAGE_SEGS + FORK.a + 1, nose: -1, side: 0,
      alt, left: alt, right: base + FORK.stage + 1, ax: 0, az: 0, ah: 0, cl: [] } : null;
    this._plan(70);
  }

  // Programa el siguiente túnel o puente, lejos de salidas, controles de paso y bifurcaciones.
  _plan(from) {
    const rng = this.rng, fk = this.fork;
    for (let guard = 0; guard < 20; guard++) {
      let a = from + 90 + Math.floor(rng() * 170);
      const st = Math.floor(a / STAGE_SEGS), def = this.def(st);
      const tw = def.tunnel, bw = def.bridge;
      const type = rng() * (tw + bw) < tw ? 1 : 2;
      const len = type === 1 ? 60 + Math.floor(rng() * 90) : (def.susp ? 60 + Math.floor(rng() * 24) : 30 + Math.floor(rng() * 22));
      const r = a - st * STAGE_SEGS;
      if (r < 90) a = st * STAGE_SEGS + 90 + Math.floor(rng() * 40);
      if (a + len - st * STAGE_SEGS > STAGE_SEGS - 270) { from = (st + 1) * STAGE_SEGS - 40; continue; }
      if (fk && a + len > fk.a - 160 && a < fk.b + 30) { from = fk.b + 10; continue; }
      this.cur = { type, a, b: a + len, y: 0, coast: def.kind === 'coast', susp: type === 2 && def.susp, stage: st };
      return;
    }
  }

  // Ciudad del tramo de etapa st: tras la meta se mantiene la última de la misión
  stage(st) { return this.route[Math.min(Math.max(st, 0), MIS_STAGES - 1)]; }
  def(st) { return stageOf(this.stage(st)); }

  // Túnel o puente que afecta al tramo i (con margen m a cada lado), o null
  featNear(i, m) {
    const F = this.feats;
    for (let k = F.length - 1; k >= 0; k--) {
      const f = F[k];
      if (i > f.b + m) return null;
      if (i >= f.a - m) return f;
    }
    return null;
  }

  // Mientras no se ha elegido ramal, el trazado no pasa del final de la bifurcación
  ensure(n) {
    const lim = this.fork && !this.fork.side ? this.fork.b : Infinity;
    while (this.px.length <= n + 2 && this.px.length <= lim) this._gen();
  }

  _gen() {
    const i = this.px.length, j = i - 1, rng = this.rng;
    const stage = Math.floor(i / STAGE_SEGS);
    const diff = this.def(stage).rank / (NMAIN - 1);
    const coast = this.def(stage).kind === 'coast';
    const h0 = this.hd[j], y0 = this.py[j];
    const f = this.cur, fk = this.fork;
    // un puente se traza recto y llano: se endereza la carretera antes de llegar
    const flat = f.type === 2 && i >= f.a - 26 && i <= f.b + 2;
    const calm = f.type === 1 && i >= f.a - 40 && i <= f.b + 10;
    // bifurcación: llegada recta y, desde a, el ramal (derecho) se abre con una curva suave y sigue recto
    const inF = fk && i >= fk.a - 34 && i <= fk.b - 24;
    let fT = 0;
    if (inF && i >= fk.a) fT = h0 - fk.ah < FORK_DH - 0.085 ? FORK_C : 0;

    if (--this.curLeft <= 0) {
      // pocas rectas y cortas: lo normal es enlazar una curva con la siguiente
      if (this.wasCurve && rng() < 0.3) {
        this.curT = 0; this.curLeft = 6 + Math.floor(rng() * 17); this.wasCurve = false;
      } else {
        const rmin = lerp(330, 215, diff);
        const r = rmin + Math.pow(rng(), 1.5) * 520;
        const c = 1 / r;
        let sign = rng() < 0.5 ? -1 : 1;
        if (Math.abs(h0) > 0.45) sign = h0 > 0 ? -1 : 1;
        let len = 34 + Math.floor(rng() * 62);
        len = Math.min(len, Math.floor(1.05 / (c * SEG)));
        // el rumbo no se aleja más de unos 55° de la dirección general
        const room = 0.95 - sign * h0; len = Math.max(10, Math.min(len, Math.floor(room / (c * SEG))));
        this.curT = c * sign; this.curLeft = len; this.wasCurve = true;
      }
    }
    if (--this.slLeft <= 0) {
      const maxS = coast ? 0.035 : 0.07;
      let t = rng() < 0.28 ? 0 : (rng() * 2 - 1) * maxS;
      const top = coast ? 26 : 58;
      if (y0 > top) t = -Math.abs(t) - 0.01;
      if (y0 < 9) t = Math.abs(t) + 0.01;
      this.slT = t; this.slLeft = 28 + Math.floor(rng() * 70);
    }

    const cT = flat ? 0 : inF ? fT : this.curT, sT = flat ? 0 : calm || inF ? clamp(this.slT, -0.025, 0.025) : this.slT;
    const c = this.cv[j] + clamp(cT - this.cv[j], -0.00017, 0.00017);
    let sl = this.sl[j] + clamp(sT - this.sl[j], -0.0011, 0.0011);
    if (y0 < 4 && sl < 0) sl *= 0.6;
    if (flat && i >= f.a) sl = 0;
    this.ft.push(i >= f.a && i <= f.b ? f.type : 0);
    if (i === f.a) { f.y = y0; this.feats.push(f); }
    if (i === f.b + 1) this._plan(f.b);
    const h = h0 + c * SEG;
    this.cv.push(c); this.sl.push(sl); this.hd.push(h);
    this.px.push(this.px[j] + Math.sin(h) * SEG);
    this.pz.push(this.pz[j] - Math.cos(h) * SEG);
    this.py.push(Math.max(2.5, y0 + sl * SEG));
    // sin peralte donde la calzada es doble: los dos ramales comparten rasante hasta la isleta
    this.bk.push(bankOf(c) * (fk ? 1 - smooth(fk.a - 12, fk.a, i) * (1 - smooth(fk.a + 46, fk.a + 62, i)) : 1));
    this.wx.push(this.px[i]); this.wz.push(this.pz[i]); this.wh.push(h); this.wc.push(c);
    if (fk && i >= fk.a && i <= fk.b) {
      if (i === fk.a) { fk.ax = this.px[i]; fk.az = this.pz[i]; fk.ah = h; }
      const d = (this.px[i] - fk.ax) * Math.cos(fk.ah) + (this.pz[i] - fk.az) * Math.sin(fk.ah);
      const cl = Math.max(0, d) / Math.max(0.3, Math.cos(h - fk.ah));
      fk.cl.push(cl);
      if (fk.nose < 0 && cl >= ROAD_HALF + RAIL_OFF + 0.5) fk.nose = i;
    }
  }

  // Distancia del eje del ramal al eje de simetría en el tramo i (Infinity fuera de la bifurcación)
  clearAt(i) { const f = this.fork; return f && i >= f.a && i <= f.b ? f.cl[i - f.a] : Infinity; }
  // Lo mismo a la distancia s, sólo mientras la calzada es doble y no se ha elegido ramal (si no, 0)
  forkOpen(s) {
    const f = this.fork; if (!f || f.side) return 0;
    const q = s / SEG, i = Math.floor(q);
    if (i < f.a || i >= f.b) return 0;
    return lerp(f.cl[i - f.a], f.cl[i + 1 - f.a], q - i);
  }
  // Distancia al eje de simetría a la distancia s, se haya elegido ramal o no (0 antes de la bifurcación)
  forkCl(s) {
    const f = this.fork; if (!f) return 0;
    const q = s / SEG, i = Math.floor(q);
    if (i < f.a) return 0;
    if (i >= f.b || i + 1 - f.a >= f.cl.length) return 1e6;
    return lerp(f.cl[i - f.a], f.cl[i + 1 - f.a], q - i);
  }
  // Simétrico de un punto y un rumbo respecto del eje de la bifurcación
  mirror(o) {
    const f = this.fork, c = Math.cos(f.ah), s = Math.sin(f.ah), d = (o.x - f.ax) * c + (o.z - f.az) * s;
    o.x -= 2 * d * c; o.z -= 2 * d * s; if (o.h !== undefined) o.h = 2 * f.ah - o.h;
    return o;
  }
  // Elige ramal (1 derecho, −1 izquierdo). El izquierdo lleva a la ciudad alternativa: el eje real pasa a ser el
  // simétrico del trazado ya generado y, a partir de ahí, el trazado sigue con los parámetros de esa ciudad.
  commit(side) {
    const f = this.fork; if (!f || f.side) return;
    this.ensure(f.b);
    f.side = side;
    if (side < 0) {
      const o = {};
      for (let i = f.a; i <= f.b; i++) {
        o.x = this.px[i]; o.z = this.pz[i]; o.h = this.hd[i]; this.mirror(o);
        this.px[i] = o.x; this.pz[i] = o.z; this.hd[i] = o.h; this.cv[i] = -this.cv[i]; this.bk[i] = -this.bk[i];
      }
      this.route[f.k] = f.alt;
    }
    this.curT = 0; this.curLeft = 10; this.wasCurve = false;
    if (!this.cur || this.cur.a > f.b) this._plan(f.b + 10);
  }

  // Punto del eje a la distancia s
  sample(s, o) {
    const f = Math.max(0, s / SEG), i = Math.floor(f), t = f - i;
    this.ensure(i + 1);
    o.x = lerp(this.px[i], this.px[i + 1], t);
    o.y = lerp(this.py[i], this.py[i + 1], t);
    o.z = lerp(this.pz[i], this.pz[i + 1], t);
    o.h = lerp(this.hd[i], this.hd[i + 1], t);
    o.c = lerp(this.cv[i], this.cv[i + 1], t);
    o.sl = (this.py[i + 1] - this.py[i]) / SEG;
    o.bank = lerp(this.bk[i], this.bk[i + 1], t);
    return o;
  }

  // Punto sobre la calzada a distancia s y desplazamiento lateral x (+ derecha)
  point(s, x, o) {
    this.sample(s, o);
    o.x += Math.cos(o.h) * x;
    o.z += Math.sin(o.h) * x;
    o.y -= o.bank * x;
    return o;
  }
  // Lo mismo sobre el ramal derecho de la bifurcación, aunque el jugador haya tomado el izquierdo
  // (para el tráfico que siguió por allí)
  wpoint(s, x, o) {
    const f = Math.max(0, s / SEG), i = Math.min(Math.floor(f), this.wx.length - 2), t = Math.min(1, f - i);
    o.h = lerp(this.wh[i], this.wh[i + 1], t);
    o.x = lerp(this.wx[i], this.wx[i + 1], t) + Math.cos(o.h) * x;
    o.y = lerp(this.py[i], this.py[i + 1], t);
    o.z = lerp(this.wz[i], this.wz[i + 1], t) + Math.sin(o.h) * x;
    o.c = lerp(this.wc[i], this.wc[i + 1], t); o.sl = (this.py[i + 1] - this.py[i]) / SEG; o.bank = 0;
    return o;
  }
}

export const bankOf = (c) => clamp(c * 16, -0.055, 0.055);
export const edgeY = (cy, c, side) => cy - bankOf(c) * side * ROAD_HALF;
