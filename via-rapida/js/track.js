// Trazado sin fin generado por tramos: curvas con transición progresiva,
// rasantes y peralte. Todo en metros; el rumbo 0 mira hacia -Z.
import { SEG, STAGE_SEGS, ROAD_HALF } from './config.js';
import { mulberry32, clamp, lerp } from './util.js';

export class Track {
  constructor(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.px = [0]; this.py = [6]; this.pz = [0];
    this.hd = [0]; this.cv = [0]; this.sl = [0];
    this.curT = 0; this.curLeft = 70;     // recta de salida
    this.slT = 0; this.slLeft = 70;
    this.wasCurve = false;
  }

  ensure(n) { while (this.px.length <= n + 2) this._gen(); }

  _gen() {
    const i = this.px.length, j = i - 1, rng = this.rng;
    const stage = Math.floor(i / STAGE_SEGS);
    const diff = Math.min(stage, 8) / 8;
    const coast = stage % 4 === 0;
    const h0 = this.hd[j], y0 = this.py[j];

    if (--this.curLeft <= 0) {
      if (this.wasCurve && rng() < 0.6) {
        this.curT = 0; this.curLeft = 18 + Math.floor(rng() * 50); this.wasCurve = false;
      } else {
        const rmin = lerp(540, 285, diff);
        const r = rmin + Math.pow(rng(), 1.6) * 950;
        const c = 1 / r;
        let sign = rng() < 0.5 ? -1 : 1;
        if (Math.abs(h0) > 0.45) sign = h0 > 0 ? -1 : 1;
        let len = 40 + Math.floor(rng() * 80);
        len = Math.min(len, Math.floor(1.05 / (c * SEG)));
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

    const c = this.cv[j] + clamp(this.curT - this.cv[j], -0.00006, 0.00006);
    let sl = this.sl[j] + clamp(this.slT - this.sl[j], -0.0011, 0.0011);
    if (y0 < 4 && sl < 0) sl *= 0.6;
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
