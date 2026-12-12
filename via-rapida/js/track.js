// Trazado sin fin generado por tramos: curvas con transición progresiva,
// rasantes y peralte. Todo en metros; el rumbo 0 mira hacia -Z.
import { SEG, STAGE_SEGS, MIS_STAGES, ROAD_HALF, NST, stageOf } from './config.js';
import { mulberry32, clamp, lerp } from './util.js';

export class Track {
  // base: índice de la primera etapa (ciudad) de la misión
  constructor(seed, base = 0) {
    this.seed = seed; this.base = base;
    this.rng = mulberry32(seed);
    this.px = [0]; this.py = [6]; this.pz = [0];
    this.hd = [0]; this.cv = [0]; this.sl = [0];
    this.curT = 0; this.curLeft = 42;     // recta de salida
    this.slT = 0; this.slLeft = 50;
    this.wasCurve = false;
    this.ft = [0];                         // 0 = nada, 1 = túnel, 2 = puente
    this.feats = [];                       // { type, a, b, y, coast, susp, stage }
    this.cur = null;
    this._plan(70);
  }

  // Programa el siguiente túnel o puente, lejos de salidas y controles de paso.
  _plan(from) {
    const rng = this.rng;
    for (let guard = 0; guard < 20; guard++) {
      let a = from + 90 + Math.floor(rng() * 170);
      const st = Math.floor(a / STAGE_SEGS), def = this.def(st);
      const tw = def.tunnel, bw = def.bridge;
      const type = rng() * (tw + bw) < tw ? 1 : 2;
      const len = type === 1 ? 60 + Math.floor(rng() * 90) : (def.susp ? 60 + Math.floor(rng() * 24) : 30 + Math.floor(rng() * 22));
      const r = a - st * STAGE_SEGS;
      if (r < 90) a = st * STAGE_SEGS + 90 + Math.floor(rng() * 40);
      if (a + len - st * STAGE_SEGS > STAGE_SEGS - 270) { from = (st + 1) * STAGE_SEGS - 40; continue; }
      this.cur = { type, a, b: a + len, y: 0, coast: def.kind === 'coast', susp: type === 2 && def.susp, stage: st };
      return;
    }
  }

  // Ciudad del tramo de etapa st: tras la meta se mantiene la última de la misión
  stage(st) { return this.base + Math.min(Math.max(st, 0), MIS_STAGES - 1); }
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

  ensure(n) { while (this.px.length <= n + 2) this._gen(); }

  _gen() {
    const i = this.px.length, j = i - 1, rng = this.rng;
    const stage = Math.floor(i / STAGE_SEGS);
    const diff = this.stage(stage) / (NST - 1);
    const coast = this.def(stage).kind === 'coast';
    const h0 = this.hd[j], y0 = this.py[j];
    const f = this.cur;
    // un puente se traza recto y llano: se endereza la carretera antes de llegar
    const flat = f.type === 2 && i >= f.a - 26 && i <= f.b + 2;
    const calm = f.type === 1 && i >= f.a - 40 && i <= f.b + 10;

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

    const cT = flat ? 0 : this.curT, sT = flat ? 0 : calm ? clamp(this.slT, -0.025, 0.025) : this.slT;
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
    o.bank = bankOf(o.c);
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
}

export const bankOf = (c) => clamp(c * 16, -0.055, 0.055);
export const edgeY = (cy, c, side) => cy - bankOf(c) * side * ROAD_HALF;
