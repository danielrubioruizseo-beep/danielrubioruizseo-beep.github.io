'use strict';
// Personajes: esqueleto 2D animado por poses, capa con física y dibujo vectorial.
// Ángulos: 0 = hacia abajo, +PI/2 = hacia delante (según mira el personaje), PI = hacia arriba.

const SK = { thigh: 19.5, shin: 19, torso: 23, neck: 9.5, headR: 6.2, upper: 12.5, fore: 12 };
const PKEYS = ['hx', 'hipH', 'auto', 'lean', 'head', 'thF', 'knF', 'thB', 'knB', 'shF', 'elF', 'shB', 'elB', 'sw', 'ik', 'hfx', 'hfy', 'hbx', 'hby'];
const PBASE = { hx: 0, hipH: 38, auto: 1, lean: 0, head: 0, thF: 0, knF: 0, thB: 0, knB: 0, shF: 0, elF: 0.2, shB: 0, elB: 0.2, sw: 2.3, ik: 0, hfx: 11, hfy: -81, hbx: 7, hby: -81 };
const P = (o) => Object.assign({}, PBASE, o);
function lerpPose(a, b, t, out = {}) { for (const k of PKEYS) out[k] = a[k] + (b[k] - a[k]) * t; return out; }
function keyframes(frames, u) {
  if (u <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) if (u <= frames[i][0]) return lerpPose(frames[i - 1][1], frames[i][1], smooth((u - frames[i - 1][0]) / (frames[i][0] - frames[i - 1][0])));
  return frames[frames.length - 1][1];
}

const POSE = {
  idle(t) { const b = Math.sin(t * 2.1); return P({ lean: 0.03 + b * 0.012, thF: 0.13, knF: 0.16, thB: -0.13, knB: 0.1, shF: 0.1 + b * 0.02, elF: 0.22, shB: -0.12 - b * 0.02, elB: 0.2, head: 0.02 }); },
  run(ph, k) {
    const s = Math.sin(ph), A = lerp(0.4, 0.86, k);
    const kn = (q) => 0.22 + lerp(0.55, 1.3, k) * Math.pow(Math.max(0, Math.cos(q + 0.6)), 2);
    const arm = lerp(0.35, 0.95, k);
    return P({ lean: lerp(0.07, 0.25, k), thF: 0.14 + A * s, knF: kn(ph), thB: 0.14 - A * s, knB: kn(ph + Math.PI), shF: 0.1 - arm * s, elF: lerp(0.45, 1.25, k) + 0.2 * s, shB: 0.1 + arm * s, elB: lerp(0.45, 1.25, k) - 0.2 * s, head: 0.04 });
  },
  jump() { return P({ lean: 0.12, thF: 1.15, knF: 1.55, thB: -0.3, knB: 0.45, shF: 2.3, elF: 0.5, shB: -0.8, elB: 0.7, head: -0.1 }); },
  fall(t) { const w = Math.sin(t * 13) * 0.12; return P({ lean: -0.04, thF: 0.55 + w, knF: 0.75, thB: -0.2 - w, knB: 0.55, shF: 2.5 + w, elF: 0.3, shB: -2.2 + w, elB: -0.3, head: 0.1 }); },
  land() { return P({ lean: 0.55, thF: 1.05, knF: 1.9, thB: 0.35, knB: 1.55, shF: 0.7, elF: 0.5, shB: -0.2, elB: 0.6, head: -0.25 }); },
  hang(t) { const w = Math.sin(t * 2.2) * 0.06; return P({ auto: 0, hipH: 40, hx: 2.5, lean: 0.02, thF: 0.2 + w, knF: 0.35, thB: -0.02 + w, knB: 0.3, ik: 1, head: -0.22 }); },
  climb(u) {
    return keyframes([
      [0, POSE.hang(0)],
      [0.32, P({ auto: 0, hipH: 36, hx: 2, lean: 0.3, thF: 1.5, knF: 1.9, thB: 0.1, knB: 0.5, ik: 1, head: -0.1 })],
      [0.62, P({ auto: 0, hipH: 22, lean: 0.75, thF: 1.5, knF: 2.2, thB: 0.3, knB: 1.3, ik: 1 })],
      [0.82, P({ lean: 0.5, thF: 1.0, knF: 1.8, thB: 0.3, knB: 1.4, shF: 0.6, elF: 0.4, shB: 0.2, elB: 0.4 })],
      [1, POSE.idle(0)],
    ], u);
  },
  stance(t, ph, moving) {
    const m = moving ? 0.17 * Math.sin(ph) : 0;
    return P({ lean: 0.14, thF: 0.5 + m, knF: 0.55 + Math.max(0, m) * 1.4, thB: -0.5 - m, knB: 0.28 + Math.max(0, -m) * 1.4, shF: 0.95, elF: 0.85, sw: 2.3 + Math.sin(t * 2) * 0.04, shB: -0.55, elB: 0.5 });
  },
  block() { return P({ lean: -0.03, thF: 0.4, knF: 0.5, thB: -0.55, knB: 0.3, shF: 1.45, elF: 1.05, sw: 3.06, shB: -0.3, elB: 0.9, head: -0.05 }); },
  // u: 0..0.28 armado, ~0.42 impacto, hasta 1 recuperación
  strike(kind, u) {
    const st = POSE.stance(0, 0, false);
    if (kind === 1) return keyframes([[0, st],
      [0.28, P({ lean: 0, thF: 0.3, knF: 0.5, thB: -0.4, knB: 0.35, shF: -0.2, elF: 1.75, sw: 1.55, shB: 0.6, elB: 0.6 })],
      [0.42, P({ lean: 0.42, thF: 0.95, knF: 0.8, thB: -0.85, knB: 0.15, shF: 1.5, elF: 0.05, sw: 1.6, shB: -1.0, elB: 0.3 })],
      [0.62, P({ lean: 0.4, thF: 0.95, knF: 0.8, thB: -0.85, knB: 0.15, shF: 1.48, elF: 0.08, sw: 1.62, shB: -1.0, elB: 0.3 })], [1, st]], u);
    if (kind === 2) return keyframes([[0, st],
      [0.28, P({ lean: -0.2, thF: 0.35, knF: 0.5, thB: -0.5, knB: 0.3, shF: 3.0, elF: 0.3, sw: 3.7, shB: 2.4, elB: 0.5 })],
      [0.42, P({ lean: 0.42, thF: 0.85, knF: 0.85, thB: -0.75, knB: 0.2, shF: 1.05, elF: 0.1, sw: 0.95, shB: 0.9, elB: 0.5 })],
      [0.65, P({ lean: 0.45, thF: 0.85, knF: 0.9, thB: -0.75, knB: 0.2, shF: 0.8, elF: 0.1, sw: 0.75, shB: 0.7, elB: 0.5 })], [1, st]], u);
    return keyframes([[0, st],
      [0.28, P({ lean: -0.12, thF: 0.35, knF: 0.45, thB: -0.5, knB: 0.3, shF: 2.75, elF: 0.55, sw: 3.95, shB: 0.3, elB: 0.8 })],
      [0.42, P({ lean: 0.34, thF: 0.85, knF: 0.75, thB: -0.75, knB: 0.2, shF: 1.25, elF: 0.12, sw: 1.2, shB: -0.9, elB: 0.4 })],
      [0.62, P({ lean: 0.36, thF: 0.85, knF: 0.8, thB: -0.75, knB: 0.2, shF: 0.9, elF: 0.15, sw: 0.85, shB: -0.9, elB: 0.4 })], [1, st]], u);
  },
  unsheathe(u) {
    return keyframes([[0, POSE.idle(0)],
      [0.42, P({ lean: 0.1, thF: 0.3, knF: 0.35, thB: -0.3, knB: 0.2, shF: -0.55, elF: 1.25, sw: 0.5, shB: -0.2, elB: 0.5 })],
      [0.75, P({ lean: 0.05, thF: 0.45, knF: 0.5, thB: -0.45, knB: 0.25, shF: 1.6, elF: 0.6, sw: 2.9, shB: -0.5, elB: 0.5 })],
      [1, POSE.stance(0, 0, false)]], u);
  },
  hurt() { return P({ lean: -0.38, head: -0.3, thF: 0.3, knF: 0.6, thB: -0.4, knB: 0.5, shF: 1.7, elF: 0.6, shB: -1.3, elB: 0.5, sw: 2.9 }); },
  die(u) {
    return keyframes([[0, POSE.hurt()],
      [0.45, P({ auto: 0, hipH: 24, lean: -0.7, thF: 0.9, knF: 1.5, thB: 0.4, knB: 1.4, shF: -1.0, elF: 0.4, shB: -1.6, elB: 0.3, head: -0.4, sw: 2.0 })],
      [1, P({ auto: 0, hipH: 5.5, lean: -1.5, thF: 1.42, knF: 0.12, thB: 1.3, knB: 0.3, shF: -1.45, elF: 0.3, shB: -1.65, elB: 0.2, head: -0.1, sw: 1.62 })]], u);
  },
  prone(u) {
    return keyframes([[0, POSE.fall(0)],
      [1, P({ auto: 0, hipH: 5.5, lean: 1.5, thF: -1.4, knF: 0.1, thB: -1.3, knB: 0.25, shF: 1.7, elF: 0.2, shB: 1.4, elB: 0.3, head: 0.2, sw: 1.6 })]], u);
  },
  aim(t) { return P({ lean: 0.06, thF: 0.42, knF: 0.5, thB: -0.5, knB: 0.3, shF: 1.5, elF: 0.06, sw: 1.57 + Math.sin(t * 3) * 0.015, shB: 1.25, elB: 0.5, head: 0.05 }); },
  wall() { return P({ lean: -0.12, thF: 0.9, knF: 1.3, thB: 0.2, knB: 0.9, shF: 2.3, elF: 0.5, shB: 2.0, elB: 0.6, head: -0.1 }); },
  slide() { return P({ auto: 0, hipH: 10, lean: -0.95, head: 0.6, thF: 1.3, knF: -0.1, thB: 2.0, knB: 2.0, shF: 1.2, elF: 0.4, shB: -0.5, elB: 0.1 }); },
  kneel(t) { const b = Math.sin(t * 1.6) * 0.02; return P({ auto: 0, hipH: 21, lean: 0.3 + b, head: 0.5, thF: 1.45, knF: 1.5, thB: 0.1, knB: 1.55, shF: 0.5, elF: 0.9, shB: 0.3, elB: 1.1 }); },
  cheer(t) { const b = Math.sin(t * 2.4) * 0.04; return P({ lean: -0.05, thF: 0.16, knF: 0.16, thB: -0.16, knB: 0.1, shF: 2.9 + b, elF: 0.2, sw: 3.2, shB: -0.2, elB: 0.3, head: -0.25 }); },
};

function ik2(sx, sy, tx, ty, l1, l2, bend) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.05;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  d = Math.max(d, 0.5);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = sx + (dx * a) / d, my = sy + (dy * a) / d;
  return { ex: mx - (bend * dy * h) / d, ey: my + (bend * dx * h) / d, hx: sx + dx, hy: sy + dy };
}

// Posiciones de articulaciones en coordenadas locales (origen: centro de los pies; y negativa hacia arriba).
function solveJoints(p, blade) {
  const s = SK, J = {};
  const kFx = s.thigh * Math.sin(p.thF), kFy = s.thigh * Math.cos(p.thF), sF = p.thF - p.knF;
  const aFx = kFx + s.shin * Math.sin(sF), aFy = kFy + s.shin * Math.cos(sF);
  const kBx = s.thigh * Math.sin(p.thB), kBy = s.thigh * Math.cos(p.thB), sB = p.thB - p.knB;
  const aBx = kBx + s.shin * Math.sin(sB), aBy = kBy + s.shin * Math.cos(sB);
  const hipH = lerp(p.hipH, Math.max(aFy, aBy) + 2.6, p.auto);
  const hx = p.hx, hy = -hipH;
  J.hip = { x: hx, y: hy };
  J.kF = { x: hx + kFx, y: hy + kFy }; J.aF = { x: hx + aFx, y: hy + aFy }; J.sF = sF;
  J.kB = { x: hx + kBx, y: hy + kBy }; J.aB = { x: hx + aBx, y: hy + aBy }; J.sB = sB;
  const ux = Math.sin(p.lean), uy = -Math.cos(p.lean);
  J.u = { x: ux, y: uy };
  J.neck = { x: hx + ux * s.torso, y: hy + uy * s.torso };
  J.sh = { x: hx + ux * (s.torso - 2.5), y: hy + uy * (s.torso - 2.5) };
  const ha = p.lean + p.head;
  J.head = { x: J.neck.x + Math.sin(ha) * s.neck, y: J.neck.y - Math.cos(ha) * s.neck };
  let eFx = J.sh.x + s.upper * Math.sin(p.shF), eFy = J.sh.y + s.upper * Math.cos(p.shF);
  let hFx = eFx + s.fore * Math.sin(p.shF + p.elF), hFy = eFy + s.fore * Math.cos(p.shF + p.elF);
  let eBx = J.sh.x + s.upper * Math.sin(p.shB), eBy = J.sh.y + s.upper * Math.cos(p.shB);
  let hBx = eBx + s.fore * Math.sin(p.shB + p.elB), hBy = eBy + s.fore * Math.cos(p.shB + p.elB);
  if (p.ik > 0.001) {
    const f = ik2(J.sh.x, J.sh.y, p.hfx, p.hfy, s.upper, s.fore, -1), b = ik2(J.sh.x, J.sh.y, p.hbx, p.hby, s.upper, s.fore, -1);
    eFx = lerp(eFx, f.ex, p.ik); eFy = lerp(eFy, f.ey, p.ik); hFx = lerp(hFx, f.hx, p.ik); hFy = lerp(hFy, f.hy, p.ik);
    eBx = lerp(eBx, b.ex, p.ik); eBy = lerp(eBy, b.ey, p.ik); hBx = lerp(hBx, b.hx, p.ik); hBy = lerp(hBy, b.hy, p.ik);
  }
  J.eF = { x: eFx, y: eFy }; J.hF = { x: hFx, y: hFy }; J.eB = { x: eBx, y: eBy }; J.hB = { x: hBx, y: hBy };
  J.sd = { x: Math.sin(p.sw), y: Math.cos(p.sw) };
  J.tip = { x: hFx + J.sd.x * blade, y: hFy + J.sd.y * blade };
  return J;
}

const SKINS = {
  // Eamon: lana cruda, botas gastadas y una daga forjada por él mismo.
  eamon: { head: 'hair', hair: [58, 42, 30], tunic: [170, 152, 114], trim: [110, 86, 56], pants: [88, 72, 56], boot: [60, 46, 34], sleeve: [150, 134, 100], glove: [222, 178, 140], skin: [224, 180, 142], hood: [150, 134, 100], belt: [70, 48, 30], steel: [200, 208, 218], hilt: [96, 74, 52], cape: [182, 172, 146], capeN: 6, capeSeg: 5.2, capeW0: 8, capeW1: 12, blade: 17, scale: 1, baldric: true },
  guard: { head: 'kettle', tunic: [138, 30, 42], trim: [201, 163, 90], pants: [58, 60, 72], boot: [30, 30, 36], sleeve: [124, 132, 146], glove: [64, 66, 76], skin: [216, 172, 138], hood: [78, 84, 98], belt: [32, 28, 26], steel: [184, 194, 208], hilt: [128, 132, 142], blade: 28, scale: 1, tabard: true },
  lancer: { head: 'kettle', tunic: [118, 28, 40], trim: [201, 163, 90], pants: [64, 58, 62], boot: [30, 30, 36], sleeve: [112, 96, 84], glove: [64, 56, 50], skin: [210, 168, 134], hood: [78, 84, 98], belt: [32, 28, 26], steel: [190, 198, 210], hilt: [128, 132, 142], blade: 48, scale: 1, tabard: true, spear: true },
  sergeant: { head: 'kettle', tunic: [104, 20, 32], trim: [201, 163, 90], pants: [50, 50, 60], boot: [28, 26, 30], sleeve: [132, 140, 154], glove: [56, 56, 64], skin: [210, 166, 132], hood: [70, 74, 88], belt: [30, 26, 24], steel: [196, 204, 216], hilt: [201, 163, 90], cape: [122, 24, 36], capeN: 6, capeSeg: 5.6, capeW0: 9, capeW1: 13, blade: 30, scale: 1.06, pauldron: true, tabard: true },
  // Ballestero: sin tabardo, capucha parda y ballesta.
  archer: { head: 'hood', tunic: [98, 84, 62], trim: [138, 30, 42], pants: [62, 56, 50], boot: [34, 30, 28], sleeve: [86, 76, 60], glove: [60, 50, 42], skin: [212, 170, 136], hood: [112, 34, 42], belt: [36, 30, 26], steel: [178, 186, 198], hilt: [96, 70, 46], blade: 20, scale: 0.98, noSword: true, xbow: true },
  // Escudero: solo se abre tras un desvío o al fallar su golpe.
  shield: { head: 'kettle', tunic: [128, 26, 38], trim: [201, 163, 90], pants: [54, 56, 68], boot: [30, 30, 36], sleeve: [140, 148, 162], glove: [64, 66, 76], skin: [214, 170, 136], hood: [78, 84, 98], belt: [32, 28, 26], steel: [192, 200, 214], hilt: [128, 132, 142], blade: 27, scale: 1.04, tabard: true, shield: true, pauldron: true },
  // Alabardero: lento, enorme, y su golpe no se para.
  brute: { head: 'hood', tunic: [52, 44, 46], trim: [138, 30, 42], pants: [44, 40, 44], boot: [24, 22, 24], sleeve: [70, 62, 62], glove: [40, 36, 38], skin: [200, 160, 130], hood: [36, 30, 34], belt: [138, 30, 42], steel: [176, 182, 194], hilt: [80, 60, 40], blade: 56, scale: 1.24, spear: true, halberd: true, pauldron: true },
  // Capitán de la guardia: penacho carmesí y capa.
  captain: { head: 'kettle', plume: [150, 26, 40], tunic: [112, 22, 34], trim: [224, 190, 110], pants: [46, 46, 58], boot: [26, 24, 28], sleeve: [150, 158, 172], glove: [56, 56, 64], skin: [208, 166, 134], hood: [70, 74, 88], belt: [224, 190, 110], steel: [206, 212, 224], hilt: [224, 190, 110], cape: [112, 20, 32], capeN: 7, capeSeg: 6, capeW0: 10, capeW1: 16, blade: 34, scale: 1.1, tabard: true, pauldron: true },
  // Aldred: mirada cansada, manto carmesí y una corona que pesa.
  king: { head: 'crown', hair: [158, 156, 152], tunic: [46, 38, 50], trim: [201, 163, 90], pants: [40, 36, 46], boot: [24, 22, 28], sleeve: [70, 60, 74], glove: [38, 34, 42], skin: [204, 166, 138], hood: [66, 68, 82], belt: [201, 163, 90], steel: [170, 178, 192], hilt: [201, 163, 90], cape: [132, 22, 34], capeN: 8, capeSeg: 7, capeW0: 11, capeW1: 20, blade: 38, scale: 1.16, pauldron: true, tabard: true },
  rowena: { head: 'long', hair: [132, 76, 38], tunic: [72, 104, 156], trim: [201, 163, 90], pants: [72, 104, 156], boot: [54, 58, 80], sleeve: [96, 126, 174], glove: [228, 188, 156], skin: [228, 188, 156], hood: [72, 104, 156], belt: [201, 163, 90], steel: [0, 0, 0], hilt: [201, 163, 90], blade: 1, scale: 0.96, skirt: [64, 94, 146], noSword: true },
  elder: { head: 'hood', tunic: [116, 108, 94], trim: [80, 74, 64], pants: [78, 70, 60], boot: [50, 42, 34], sleeve: [104, 96, 84], glove: [206, 170, 138], skin: [206, 170, 138], hood: [98, 92, 84], belt: [60, 46, 32], steel: [0, 0, 0], hilt: [60, 46, 32], blade: 1, scale: 0.94, noSword: true },
};

function capeInit(e) {
  const s = e.skin; if (!s.cape) { e.cape = null; return; }
  e.cape = [];
  for (let i = 0; i < s.capeN; i++) { const x = e.x - e.dir * i * 1.5, y = e.y - 60 * s.scale + i * s.capeSeg; e.cape.push({ x, y, px: x, py: y }); }
}
function capeUpdate(e, dt, wind, t) {
  if (!e.cape || !e.J) return;
  const s = e.skin, sc = s.scale, pts = e.cape, J = e.J;
  const ax = e.x + e.dir * sc * (J.neck.x - 3.2), ay = e.y + sc * (J.neck.y + 1.5);
  pts[0].x = ax; pts[0].y = ay;
  const h = Math.min(dt, 0.033), g = 760 * h * h;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], vx = (p.x - p.px) * 0.9, vy = (p.y - p.py) * 0.9;
    p.px = p.x; p.py = p.y;
    const gust = (wind + Math.sin(t * 3.1 + i * 0.9) * (30 + Math.abs(wind) * 0.5)) * h * h * 14;
    p.x += vx + gust - e.dir * 1.2 * h * 14; p.y += vy + g;
  }
  const seg = s.capeSeg * sc;
  for (let it = 0; it < 3; it++) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], p = pts[i]; let dx = p.x - a.x, dy = p.y - a.y; const d = Math.hypot(dx, dy) || 0.01;
    p.x = a.x + (dx / d) * seg; p.y = a.y + (dy / d) * seg;
    if (p.y > e.y - 1.5) p.y = e.y - 1.5;
  }
}
function drawCape(c, e, lit) {
  const pts = e.cape, s = e.skin, n = pts.length, L_ = [], R_ = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let nx = -(b.y - a.y), ny = b.x - a.x; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
    const w = lerp(s.capeW0, s.capeW1, i / (n - 1)) * s.scale * 0.5;
    L_.push(pts[i].x + nx * w, pts[i].y + ny * w); R_.push(pts[i].x - nx * w, pts[i].y - ny * w);
  }
  c.beginPath(); c.moveTo(L_[0], L_[1]);
  for (let i = 1; i < n; i++) c.lineTo(L_[i * 2], L_[i * 2 + 1]);
  if (s.capeW1 > 8) { // bajo raído
    const lx = L_[n * 2 - 2], ly = L_[n * 2 - 1], rx = R_[n * 2 - 2], ry = R_[n * 2 - 1], a = pts[n - 2], b = pts[n - 1];
    let tx = b.x - a.x, ty = b.y - a.y; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
    for (let k = 1; k < 6; k++) { const f = k / 6, o = k & 1 ? 5 * s.scale : -1; c.lineTo(lerp(lx, rx, f) + tx * o, lerp(ly, ry, f) + ty * o); }
  }
  for (let i = n - 1; i >= 0; i--) c.lineTo(R_[i * 2], R_[i * 2 + 1]);
  c.closePath();
  c.fillStyle = shade(s.cape, lit); c.fill();
  c.strokeStyle = 'rgba(14,10,18,.85)'; c.lineWidth = 1; c.lineJoin = 'round'; c.stroke();
  c.strokeStyle = shade(s.cape, lit * 1.35); c.lineWidth = 1; c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < n - 1; i++) c.lineTo(pts[i].x, pts[i].y); c.stroke();
}

const OUTLINE = 'rgba(14,10,18,.92)';
function seg(c, x1, y1, x2, y2, w, col, hl) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = OUTLINE; c.lineWidth = w + 2.2; c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
  if (hl) { c.beginPath(); c.moveTo(x1 - 0.8, y1 - 0.8); c.lineTo(x2 - 0.8, y2 - 0.8); c.strokeStyle = hl; c.lineWidth = w * 0.38; c.stroke(); }
}

// e: { x, y, dir, pose, J, skin, swordOut, flash, alpha }
function drawFigure(c, e, time) {
  const s = e.skin, J = e.J, fl = e.flash > 0 ? Math.min(1, e.flash) : 0;
  const col = (rgbv, f = 1) => (fl ? css(mix([rgbv[0] * f, rgbv[1] * f, rgbv[2] * f], [255, 236, 220], fl)) : shade(rgbv, f));
  const hl = 'rgba(255,255,255,.2)';
  if (e.cape) drawCape(c, e, fl ? 1.6 : 1);
  c.save(); c.translate(e.x, e.y); c.scale(e.dir * s.scale, s.scale);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const R = SK.headR, u = J.u, n = { x: -u.y, y: u.x }; // n: perpendicular al torso, hacia delante

  const line = (x1, y1, x2, y2, w, st) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = st; c.lineWidth = w; c.stroke(); };
  // Dos tramos sin línea de contorno en la articulación.
  const chain = (ax, ay, bx, by, cx2, cy2, w1, w2, c1, c2, light) => {
    line(ax, ay, bx, by, w1 + 2.2, OUTLINE); line(bx, by, cx2, cy2, w2 + 2.2, OUTLINE);
    line(ax, ay, bx, by, w1, c1); line(bx, by, cx2, cy2, w2, c2);
    if (light) { line(ax - 0.9, ay - 0.5, bx - 0.9, by - 0.5, w1 * 0.36, hl); line(bx - 0.8, by - 0.4, cx2 - 0.8, cy2 - 0.4, w2 * 0.34, hl); }
  };
  const leg = (k, a, sAng, f) => {
    const fa = sAng + Math.PI / 2 - 0.22;
    seg(c, a.x, a.y, a.x + Math.sin(fa) * 6.6, a.y + Math.cos(fa) * 6.6 + 0.6, 4.8, col(s.boot, f));
    chain(J.hip.x, J.hip.y + 1, k.x, k.y, a.x, a.y, 7.8, 6.4, col(s.pants, f), col(s.pants, f * 0.96), f > 0.9);
    const bx = lerp(k.x, a.x, 0.42), by = lerp(k.y, a.y, 0.42);
    line(bx, by, a.x, a.y, 6.6, col(s.boot, f));
    line(bx - 2.6 * Math.cos(sAng), by + 2.6 * Math.sin(sAng), bx + 2.6 * Math.cos(sAng), by - 2.6 * Math.sin(sAng), 1.6, col(s.boot, f * 1.5));
  };
  const arm = (el, h, f) => {
    chain(J.sh.x, J.sh.y + 1, el.x, el.y, h.x, h.y, 5.8, 4.9, col(s.sleeve, f), col(s.sleeve, f * 0.95), f > 0.9);
    c.beginPath(); c.arc(h.x, h.y, 2.8, 0, TAU); c.fillStyle = OUTLINE; c.fill();
    c.beginPath(); c.arc(h.x, h.y, 2.2, 0, TAU); c.fillStyle = col(s.glove, f); c.fill();
  };

  arm(J.eB, J.hB, 0.7);
  leg(J.kB, J.aB, J.sB, 0.7);

  // Vaina (y empuñadura si la espada está envainada)
  if (!s.noSword && !s.spear) { const sx = J.hip.x - 3, sy = J.hip.y - 2, a = -0.62, L2 = s.blade - 1;
    seg(c, sx, sy, sx + Math.sin(a) * L2, sy + Math.cos(a) * L2, 3.4, col([52, 36, 26], 1));
    if (!e.swordOut) { seg(c, sx, sy, sx - Math.sin(a) * 7, sy - Math.cos(a) * 7, 2.2, col([40, 28, 20])); seg(c, sx - 3.4, sy + 2.4, sx + 3.4, sy - 2.4, 2, col(s.hilt)); } }

  // Torso y faldón
  const hx = J.hip.x, hy = J.hip.y;
  const hemF = hx + 6.2 + 13 * Math.sin(Math.max(e.pose.thF, e.pose.thB)), hemB = hx - 6.2 + 13 * Math.sin(Math.min(e.pose.thF, e.pose.thB));
  c.beginPath(); c.moveTo(hx - 5.8, hy - 1); c.lineTo(hx + 6, hy - 1); c.lineTo(hemF, hy + 13); c.lineTo((hemF + hemB) / 2, hy + 11.5); c.lineTo(hemB, hy + 13.5); c.closePath();
  c.fillStyle = col(s.tunic, 0.82); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke();
  const T0 = (a, b) => ({ x: hx + u.x * a + n.x * b, y: hy + u.y * a + n.y * b });
  const p1 = T0(-1, -5.4), p2 = T0(-1, 5.6), p3 = T0(14, 7), p4 = T0(SK.torso - 1, 4.6), p5 = T0(SK.torso - 1, -4.8), p6 = T0(14, -6.2);
  c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.quadraticCurveTo(p3.x, p3.y, p4.x, p4.y); c.lineTo(p5.x, p5.y); c.quadraticCurveTo(p6.x, p6.y, p1.x, p1.y); c.closePath();
  c.fillStyle = col(s.tunic, 1); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke();
  { const a = T0(4, 5.2), b = T0(SK.torso - 3, 3.6); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.stroke(); }
  if (s.baldric) { const a = T0(SK.torso - 2, -4), b = T0(2, 5); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = col(s.belt); c.lineWidth = 2.2; c.stroke(); }
  else if (s.tabard) { const a = T0(8, 1), b = T0(17, 1); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = col(s.trim); c.lineWidth = 4.2; c.stroke(); c.beginPath(); const m = T0(12.5, 1); c.arc(m.x, m.y, 2.6, 0, TAU); c.fillStyle = col(s.trim); c.fill(); }
  { const a = T0(1.5, -5.8), b = T0(1.5, 6); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = col(s.belt); c.lineWidth = 2.8; c.stroke(); const m = T0(1.5, 3.4); c.fillStyle = col(s.hilt); c.fillRect(m.x - 1.3, m.y - 1.3, 2.6, 2.6); }

  leg(J.kF, J.aF, J.sF, 1);
  if (s.skirt) { // vestido largo
    const fy = Math.max(J.aF.y, J.aB.y) - 2.5, fx = Math.max(J.aF.x, J.aB.x) + 6, bx = Math.min(J.aF.x, J.aB.x) - 7, sw = Math.sin(time * 2.2 + e.x * 0.02) * 1.6;
    c.beginPath(); c.moveTo(hx - 6, hy - 2); c.lineTo(hx + 6.4, hy - 2); c.quadraticCurveTo(hx + 9, hy + 14, fx, fy); c.quadraticCurveTo((fx + bx) / 2, fy + 2.5, bx - sw, fy - 0.5); c.quadraticCurveTo(hx - 10, hy + 14, hx - 6, hy - 2); c.closePath();
    c.fillStyle = col(s.skirt); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(hx + 2, hy + 3); c.quadraticCurveTo(hx + 5, hy + 16, lerp(bx, fx, 0.66), fy - 2); c.stroke();
    c.strokeStyle = 'rgba(0,0,10,.25)'; c.beginPath(); c.moveTo(hx - 2.5, hy + 3); c.quadraticCurveTo(hx - 4, hy + 16, lerp(bx, fx, 0.3), fy - 2); c.stroke();
  }

  // Cabeza
  const H = J.head;
  seg(c, J.neck.x, J.neck.y, H.x, H.y, 4.2, col(s.skin, 0.75));
  const face = () => { c.beginPath(); c.arc(H.x + 1.2, H.y + 0.6, R - 1.3, -1.15, 1.3); c.closePath(); c.fillStyle = col(s.skin); c.fill(); c.fillStyle = 'rgba(20,12,10,.85)'; c.beginPath(); c.arc(H.x + 3.5, H.y - 0.3, 0.75, 0, TAU); c.fill(); };
  if (s.head === 'hood') {
    seg(c, J.neck.x - 1, J.neck.y + 1.5, J.neck.x + 1.5, J.neck.y + 2, 8.5, col(s.hood, 0.9));
    c.beginPath(); c.moveTo(H.x - 4.4, H.y - 4.6); c.lineTo(H.x - 11.5, H.y + 2.6); c.lineTo(H.x - 4.6, H.y + 4.4); c.closePath(); c.fillStyle = col(s.hood, 0.86); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.arc(H.x - 0.6, H.y - 0.4, R + 1.3, 0, TAU); c.fillStyle = col(s.hood); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke();
    face();
    c.beginPath(); c.arc(H.x + 1.2, H.y + 0.6, R - 1.1, -1.25, -0.2); c.strokeStyle = col(s.hood, 0.7); c.lineWidth = 1.4; c.stroke();
    c.beginPath(); c.arc(H.x - 0.6, H.y - 0.4, R + 0.2, 3.5, 4.9); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.4; c.stroke();
  } else if (s.head === 'hair' || s.head === 'long' || s.head === 'crown') {
    const sw = Math.sin(time * 2 + e.x * 0.01) * 2.4;
    if (s.head === 'long') { // melena al viento
      c.beginPath(); c.moveTo(H.x - 1, H.y - R - 1.4); c.quadraticCurveTo(H.x - R - 6, H.y - 2, H.x - R - 4 + sw * 0.4, H.y + 11); c.quadraticCurveTo(H.x - R - 8 + sw, H.y + 21, H.x - R - 3 + sw * 1.5, H.y + 29); c.quadraticCurveTo(H.x - 2, H.y + 17, H.x - 0.5, H.y + 3); c.closePath();
      c.fillStyle = col(s.hair, 0.86); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1; c.stroke();
    }
    c.beginPath(); c.arc(H.x, H.y, R, 0, TAU); c.fillStyle = col(s.skin); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke();
    c.fillStyle = 'rgba(20,12,10,.85)'; c.beginPath(); c.arc(H.x + 3.4, H.y - 0.2, 0.75, 0, TAU); c.fill();
    c.beginPath(); c.arc(H.x - 0.5, H.y - 0.7, R + 1, Math.PI * 0.74, Math.PI * 1.88); c.quadraticCurveTo(H.x + 2.4, H.y - 3.4, H.x - 0.6, H.y - 1.6); c.quadraticCurveTo(H.x - 3.6, H.y + 1, H.x - R + 0.4, H.y + 4.2); c.closePath();
    c.fillStyle = col(s.hair); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.arc(H.x - 0.5, H.y - 0.7, R, 3.5, 4.8); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1.3; c.stroke();
    if (s.head === 'long') { c.beginPath(); c.arc(H.x - 0.3, H.y - 0.6, R + 0.6, Math.PI * 1.22, Math.PI * 1.86); c.strokeStyle = col(s.trim); c.lineWidth = 1.5; c.stroke(); }
    if (s.head === 'crown') {
      c.beginPath(); c.moveTo(H.x + R - 0.6, H.y + 0.6); c.quadraticCurveTo(H.x + R + 1.4, H.y + R + 3, H.x + 1.6, H.y + R + 5); c.quadraticCurveTo(H.x - 2.4, H.y + R + 0.5, H.x - 1.4, H.y + 2.6); c.closePath(); // barba
      c.fillStyle = col(s.hair, 0.94); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1; c.stroke();
      if (!e.noCrown) { const cy = H.y - R + 0.8; c.beginPath(); c.moveTo(H.x - 5.8, cy); c.lineTo(H.x - 6.8, cy - 6.6); c.lineTo(H.x - 3.2, cy - 3); c.lineTo(H.x, cy - 7.6); c.lineTo(H.x + 3.2, cy - 3); c.lineTo(H.x + 6.8, cy - 6.6); c.lineTo(H.x + 5.8, cy); c.closePath(); c.fillStyle = col(s.trim); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1; c.stroke(); c.fillStyle = col([150, 30, 44]); c.beginPath(); c.arc(H.x, cy - 2.2, 1.2, 0, TAU); c.fill(); }
    }
  } else if (s.head === 'kettle') {
    c.beginPath(); c.arc(H.x, H.y, R + 0.7, 0, TAU); c.fillStyle = col(s.hood); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke();
    seg(c, J.neck.x - 1, J.neck.y + 1.5, J.neck.x + 1.5, J.neck.y + 2, 8, col(s.hood, 0.9));
    face();
    c.beginPath(); c.arc(H.x, H.y - 1.4, R + 1.3, Math.PI, 0); c.closePath(); c.fillStyle = col(s.steel); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke();
    seg(c, H.x - R - 3.6, H.y - 1.2, H.x + R + 4.4, H.y - 0.6, 2.4, col(s.steel, 0.8));
    c.beginPath(); c.arc(H.x, H.y - 1.4, R - 0.4, 3.6, 4.7); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.stroke();
  } else {
    if (s.plume) { const sw = Math.sin(time * 2.2 + e.x * 0.01) * 1.8; c.beginPath(); c.moveTo(H.x - 1, H.y - R - 1.5); c.quadraticCurveTo(H.x - 4, H.y - R - 12, H.x - 13 + sw, H.y - R - 7); c.quadraticCurveTo(H.x - 17 + sw, H.y - R, H.x - 13 + sw, H.y + 4); c.quadraticCurveTo(H.x - 9, H.y - R - 2, H.x + 2, H.y - R - 1); c.closePath(); c.fillStyle = col(s.plume); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1; c.stroke(); }
    const x0 = H.x - R - 0.8, y0 = H.y - R - 1.6, w = R * 2 + 2.2, h = R * 2 + 3.6, r = 3.2;
    c.beginPath(); c.moveTo(x0 + r, y0); c.lineTo(x0 + w - r, y0); c.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); c.lineTo(x0 + w, y0 + h); c.lineTo(x0, y0 + h); c.lineTo(x0, y0 + r); c.quadraticCurveTo(x0, y0, x0 + r, y0); c.closePath();
    c.fillStyle = col(s.steel, 0.62); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke();
    c.fillStyle = col(s.trim); c.fillRect(H.x + 1.6, y0 + 0.6, 1.8, h - 1.2); c.fillRect(H.x - 1, H.y - 2.6, x0 + w - H.x + 0.6, 1.5);
    c.fillStyle = '#06060a'; c.fillRect(H.x + 0.2, H.y - 1.2, x0 + w - H.x - 0.6, 1.6);
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x0 + 1.4, y0 + 1.2, 1.6, h - 3);
  }

  // Brazo de la espada
  if (s.spear && !e.noWeapon) { // lanza
    const h = J.hF, d = J.sd, Lb = s.blade;
    seg(c, h.x - d.x * 20, h.y - d.y * 20, h.x + d.x * (Lb - 9), h.y + d.y * (Lb - 9), 2.2, col([92, 68, 44]));
    const px = -d.y, py = d.x, bx = h.x + d.x * (Lb - 10), by = h.y + d.y * (Lb - 10);
    c.beginPath(); c.moveTo(bx + px * 2.6, by + py * 2.6); c.lineTo(h.x + d.x * Lb, h.y + d.y * Lb); c.lineTo(bx - px * 2.6, by - py * 2.6); c.lineTo(bx - d.x * 2.4, by - d.y * 2.4); c.closePath();
    c.fillStyle = col(s.steel); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 0.9; c.stroke();
    if (s.halberd) { // hoja de hacha y gancho bajo la punta
      const ax = h.x + d.x * (Lb - 13), ay = h.y + d.y * (Lb - 13), bx2 = h.x + d.x * (Lb - 25), by2 = h.y + d.y * (Lb - 25);
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + px * 13 + d.x * 3, ay + py * 13 + d.y * 3, bx2 + px * 12, by2 + py * 12); c.lineTo(bx2, by2); c.closePath();
      c.fillStyle = col(s.steel, 0.9); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(ax - d.x * 4, ay - d.y * 4); c.lineTo(ax - d.x * 7 - px * 7, ay - d.y * 7 - py * 7); c.lineTo(bx2 + d.x * 3, by2 + d.y * 3); c.closePath(); c.fillStyle = col(s.steel, 0.75); c.fill(); c.stroke();
    }
  } else if (s.xbow && !e.noWeapon) { // ballesta
    const h = J.hF, d = J.sd, px = -d.y, py = d.x;
    seg(c, h.x - d.x * 7, h.y - d.y * 7, h.x + d.x * 15, h.y + d.y * 15, 3, col([84, 60, 40]));
    c.beginPath(); c.moveTo(h.x + d.x * 9 + px * 10, h.y + d.y * 9 + py * 10); c.quadraticCurveTo(h.x + d.x * 17, h.y + d.y * 17, h.x + d.x * 9 - px * 10, h.y + d.y * 9 - py * 10);
    c.strokeStyle = OUTLINE; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = col(s.steel, 0.8); c.lineWidth = 1.8; c.stroke();
    c.beginPath(); c.moveTo(h.x + d.x * 9 + px * 10, h.y + d.y * 9 + py * 10); c.lineTo(h.x + d.x * (e.loaded ? 2 : 8), h.y + d.y * (e.loaded ? 2 : 8)); c.lineTo(h.x + d.x * 9 - px * 10, h.y + d.y * 9 - py * 10); c.strokeStyle = 'rgba(230,226,210,.7)'; c.lineWidth = 0.7; c.stroke();
    if (e.loaded) seg(c, h.x + d.x * 3, h.y + d.y * 3, h.x + d.x * 17, h.y + d.y * 17, 1.2, col([210, 214, 222]));
  } else if (e.swordOut && !s.noSword && !e.noWeapon) {
    const h = J.hF, d = J.sd, px = -d.y, py = d.x, Lb = s.blade;
    c.beginPath(); c.moveTo(h.x + d.x * 3 + px * 1.7, h.y + d.y * 3 + py * 1.7); c.lineTo(h.x + d.x * (Lb - 5) + px * 1.2, h.y + d.y * (Lb - 5) + py * 1.2); c.lineTo(h.x + d.x * Lb, h.y + d.y * Lb); c.lineTo(h.x + d.x * (Lb - 5) - px * 1.2, h.y + d.y * (Lb - 5) - py * 1.2); c.lineTo(h.x + d.x * 3 - px * 1.7, h.y + d.y * 3 - py * 1.7); c.closePath();
    c.fillStyle = col(s.steel); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 0.9; c.stroke();
    c.beginPath(); c.moveTo(h.x + d.x * 4, h.y + d.y * 4); c.lineTo(h.x + d.x * (Lb - 2), h.y + d.y * (Lb - 2)); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.8; c.stroke();
    seg(c, h.x + d.x * 2.6 + px * 4.6, h.y + d.y * 2.6 + py * 4.6, h.x + d.x * 2.6 - px * 4.6, h.y + d.y * 2.6 - py * 4.6, 2, col(s.hilt));
    seg(c, h.x - d.x * 3.4, h.y - d.y * 3.4, h.x + d.x * 2, h.y + d.y * 2, 2, col([44, 30, 22]));
    c.beginPath(); c.arc(h.x - d.x * 4.4, h.y - d.y * 4.4, 1.8, 0, TAU); c.fillStyle = col(s.hilt); c.fill();
  }
  arm(J.eF, J.hF, 1);
  if (s.shield && !e.noWeapon) { // escudo de cometa, adelantado cuando se cubre
    const up = e.guardUp ? 1 : 0, sx = J.sh.x + 5 + up * 5, sy = J.sh.y + 13, t = 0.12 - up * 0.1;
    c.save(); c.translate(sx, sy); c.rotate(t);
    c.beginPath(); c.moveTo(-7, -13); c.lineTo(7, -13); c.quadraticCurveTo(8.5, 2, 0, 15); c.quadraticCurveTo(-8.5, 2, -7, -13); c.closePath();
    c.fillStyle = col(s.tunic, 1.05); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.moveTo(0, -13); c.lineTo(0, 15); c.moveTo(-7.4, -4); c.lineTo(7.4, -4); c.strokeStyle = col(s.trim); c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.arc(0, -4, 2.2, 0, TAU); c.fillStyle = col(s.steel); c.fill();
    c.beginPath(); c.moveTo(-5.4, -11.4); c.lineTo(-5.6, 0); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; c.stroke();
    c.restore();
  }
  if (s.pauldron) { c.beginPath(); c.arc(J.sh.x - 0.4, J.sh.y + 0.8, 4.9, 0, TAU); c.fillStyle = col(s.steel, 0.86); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1; c.stroke(); c.beginPath(); c.arc(J.sh.x - 0.4, J.sh.y + 0.8, 3.3, 3.5, 5); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.1; c.stroke(); }
  c.restore();
}
