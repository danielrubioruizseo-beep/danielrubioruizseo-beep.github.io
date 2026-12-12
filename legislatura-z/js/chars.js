'use strict';
/* LEGISLATURA Z · personajes: héroe, zombis, armas y atrezo (todo dibujado por código) */

/* ---------- utilidades de esqueleto ---------- */
function capPath(g, len, w0, w1) { const r0 = w0 / 2, r1 = w1 / 2; g.beginPath(); g.arc(0, 0, r0, PI, 0); g.lineTo(r1, len); g.arc(0, len, r1, 0, PI); g.closePath(); }
function limbFill(g, col, hw) { return hgrad(g, -hw, hw, [[0, shade(col, -.45)], [.35, col], [.75, shade(col, .2)], [1, shade(col, -.08)]]); }
function edge(g, a = .24) { g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = .8; g.stroke(); }
function makeLimb(len, w0, w1, paint, o = {}) {
  const hw = Math.max(w0, w1) / 2, padL = o.padL || 3, padR = o.padR || 3, padT = 3, padB = o.padB || 3;
  const W = hw * 2 + padL + padR, H = len + w0 / 2 + w1 / 2 + padT + padB, px = padL + hw, py = padT + w0 / 2;
  const s = spr(W, H, g => { g.translate(px, py); paint(g); tex(g, -px, -py, W, H, .5); }, o.ss || SS);
  s.px = px; s.py = py; s.len = len; return s;
}
/* Luz ambiente de la ciudad: tiñe los sprites para que el personaje pertenezca a la escena */
let AMB = null;
function setAmbient(a) { AMB = a; for (const k in _zcache) delete _zcache[k]; }
function ambient(s, top) {
  if (!AMB) return;
  const c = s.c, w = c.width, h = c.height, t = cv(w, h), tg = t.getContext('2d');
  tg.drawImage(c, 0, 0);
  tg.globalCompositeOperation = 'multiply'; tg.fillStyle = AMB.mul; tg.fillRect(0, 0, w, h);
  tg.globalCompositeOperation = 'destination-in'; tg.drawImage(c, 0, 0);
  if (top) { // luz principal desde arriba y contraluz
    tg.globalCompositeOperation = 'source-atop';
    const gr = tg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, rgba(AMB.key, AMB.ka)); gr.addColorStop(.5, rgba(AMB.key, 0)); tg.fillStyle = gr; tg.fillRect(0, 0, w, h);
    const g2 = tg.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, rgba(AMB.key, AMB.ka * .7)); g2.addColorStop(.3, rgba(AMB.key, 0)); tg.fillStyle = g2; tg.fillRect(0, 0, w, h);
    const g3 = tg.createLinearGradient(0, h * .55, 0, h); g3.addColorStop(0, 'rgba(0,0,0,0)'); g3.addColorStop(1, 'rgba(0,0,0,.28)'); tg.fillStyle = g3; tg.fillRect(0, 0, w, h);
  }
  const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(t, 0, 0); g.restore();
}
function darker(s, a) { const c = cv(s.c.width, s.c.height), g = c.getContext('2d'); g.drawImage(s.c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(6,5,10,${a})`; g.fillRect(0, 0, c.width, c.height); return Object.assign({}, s, { c }); }
/* ángulo: 0 = hacia abajo, positivo = hacia delante */
function limb(g, s, x, y, a) { g.save(); g.translate(x, y); g.rotate(-a); g.drawImage(s.c, -s.px, -s.py, s.w, s.h); g.restore(); }
function leg(g, th, sh, x, y, t, k) { limb(g, th, x, y, t); limb(g, sh, x + th.len * Math.sin(t), y + th.len * Math.cos(t), t - k); }
function ik2(sx, sy, tx, ty, l1, l2, bend) {
  const dx = tx - sx, dy = ty - sy, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + .01, l1 + l2 - .01);
  const base = Math.atan2(dx, dy), A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const a1 = base + bend * A, ex = sx + l1 * Math.sin(a1), ey = sy + l1 * Math.cos(a1);
  return [a1, Math.atan2(tx - ex, ty - ey), ex, ey];
}
function centered(w, h, px, py, paint, ss, grain) { const s = spr(w, h, g => { g.translate(px, py); paint(g); if (grain) tex(g, -px - 80, -py - 80, w + 160, h + 160, .5); }, ss || SS); s.px = px; s.py = py; return s; }

/* ---------- armas ---------- */
const WEAPONS = [
  { id: 'recortada', name: 'LA RECORTADA', sub: 'escopeta recortada', max: Infinity, start: Infinity, cd: .6, hold: [12, 17], grip: [-2, 3], fore: [24, 3], muzzle: [46, -3.5] },
  { id: 'mocion', name: 'LA MOCIÓN', sub: 'ametralladora rotativa', tip: 'ráfaga continua, barre grupos a distancia', max: 400, start: 160, cd: .06, hold: [4, 25], grip: [-10, 2], fore: [7, -13], muzzle: [69, 0] },
  { id: 'quema', name: 'LA QUEMA', sub: 'lanzallamas', tip: 'corto alcance, prende a todo el que se acerque', max: 300, start: 130, cd: .035, hold: [7, 20], grip: [0, 3], fore: [26, 6], muzzle: [59, -1.5] },
  { id: 'veto', name: 'EL VETO', sub: 'lanzacohetes', tip: 'explosivo, revienta grupos y atraviesa a los AFORADOS', max: 20, start: 6, cd: .85, hold: [9, 8], grip: [2, 8], fore: [20, 8], muzzle: [58, -1] },
  { id: 'decretazo', name: 'EL DECRETAZO', sub: 'cañón de raíl', tip: 'atraviesa a toda la fila y cualquier blindaje', max: 15, start: 5, cd: 1.1, hold: [10, 17], grip: [2, 8], fore: [30, 6], muzzle: [71, -.5] },
  { id: 'disolucion', name: 'LA DISOLUCIÓN', sub: 'onda electromagnética', tip: 'manda a volar a los rasos y castiga a los grandes', max: 6, start: 3, cd: 1.3, hold: [10, 17], grip: [2, 8], fore: [30, 5], muzzle: [66, -.5] }
];
const steel = (g, y0, y1, base = '#4a4d52') => vgrad(g, y0, y1, [[0, shade(base, .4)], [.3, base], [1, shade(base, -.55)]]);

function buildWeapons() {
  const mk = (x0, y0, x1, y1, paint) => centered(x1 - x0, y1 - y0, -x0, -y0, paint, 3);
  // Escopeta recortada
  WEAPONS[0].spr = mk(-15, -11, 49, 13, g => {
    g.fillStyle = vgrad(g, -5, 11, [[0, '#96633a'], [.5, '#6b4324'], [1, '#3d2412']]);
    g.beginPath(); g.moveTo(-13, 10); g.quadraticCurveTo(-14, 2, -6, -1); g.lineTo(6, -5); g.lineTo(8, 1); g.quadraticCurveTo(0, 3, -4, 11); g.closePath(); g.fill(); edge(g, .5);
    g.fillStyle = steel(g, -8, 2, '#5b5f66'); rr(g, 3, -8, 13, 9.5, 1.5); g.fill(); edge(g, .5);
    g.fillStyle = steel(g, -8.2, -3.8, '#3f4248'); g.fillRect(15, -8.2, 31, 4.4);
    g.fillStyle = steel(g, -3.6, .8, '#35383d'); g.fillRect(15, -3.6, 31, 4.4);
    g.fillStyle = '#08080a'; g.fillRect(45, -7.5, 1.4, 3); g.fillRect(45, -2.9, 1.4, 3);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(15, -7.8, 30, .7);
    g.fillStyle = vgrad(g, 0, 6, [[0, '#8a5730'], [1, '#3f2412']]); rr(g, 17, .6, 17, 5, 2.2); g.fill(); edge(g, .5);
    g.strokeStyle = '#1d1f23'; g.lineWidth = 1.2; g.beginPath(); g.arc(8.5, 3.2, 3.6, 0, PI); g.stroke();
    g.fillStyle = '#1d1f23'; g.fillRect(8, 2, 1.2, 3.5);
  });
  // Ametralladora rotativa
  WEAPONS[1].spr = mk(-18, -18, 72, 18, g => {
    g.fillStyle = steel(g, -6, 6, '#3a3d42'); rr(g, -17, -6, 10, 12, 3); g.fill();          // motor
    g.fillStyle = steel(g, -9, 9, '#4b4f55'); rr(g, -8, -9, 27, 18, 2); g.fill(); edge(g, .5); // cuerpo
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = .7; g.strokeRect(-4, -6, 8, 5); g.strokeRect(7, -6, 8, 12);
    g.fillStyle = '#c8a03a'; g.fillRect(-3, -5, 6, 3);
    g.strokeStyle = '#26282c'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -9); g.lineTo(3, -15); g.lineTo(11, -15); g.lineTo(14, -9); g.stroke(); // asa
    for (let i = 0; i < 3; i++) { const y = -6 + i * 5; g.fillStyle = steel(g, y - 1.6, y + 1.6, '#2f3237'); g.fillRect(19, y - 1.6, 50, 3.2); } // cañones
    g.fillStyle = steel(g, -8, 8, '#55595f'); g.fillRect(42, -8, 4, 16); g.fillRect(62, -8, 4, 16); g.fillRect(19, -8.5, 3, 17);
    g.fillStyle = '#08080a'; for (let i = 0; i < 3; i++) g.fillRect(68, -7.2 + i * 5, 1.2, 2.4);
    g.fillStyle = vgrad(g, 9, 18, [[0, '#566038'], [1, '#2b311c']]); rr(g, -5, 9, 16, 8.5, 1.5); g.fill(); edge(g, .5); // caja munición
    g.fillStyle = '#c8a03a'; for (let i = 0; i < 5; i++) g.fillRect(11 + i * 1.7, 8 - i * .6, 1.1, 3.2);                // cinta
    g.fillStyle = '#1b1c1f'; rr(g, -13, 0, 5, 9, 2); g.fill();
  });
  // Lanzallamas
  WEAPONS[2].spr = mk(-16, -13, 64, 18, g => {
    g.fillStyle = vgrad(g, 3, 15, [[0, '#d9482b'], [.5, '#a62a18'], [1, '#5e1208']]); rr(g, 2, 3, 22, 12, 6); g.fill(); edge(g, .5); // depósito
    g.fillStyle = '#f2d21b'; g.save(); rr(g, 2, 3, 22, 12, 6); g.clip(); for (let i = 0; i < 4; i++) { poly(g, [8 + i * 6, 3, 11 + i * 6, 3, 7 + i * 6, 15, 4 + i * 6, 15]); g.fill(); } g.restore();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(5, 4.5, 15, 1.2);
    g.fillStyle = steel(g, -5, 1.5, '#5a5e64'); g.fillRect(-10, -5, 60, 6);                                 // tubo
    g.fillStyle = steel(g, -7, 4, '#2a2a2c'); poly(g, [48, -5.5, 60, -8, 60, 4.5, 48, 2]); g.fill();         // boquilla
    g.fillStyle = '#111'; g.fillRect(52, -7, 1.3, 11); g.fillRect(56, -7.6, 1.3, 12);
    g.strokeStyle = '#2b2d31'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 9); g.quadraticCurveTo(34, 16, 40, 2); g.stroke(); // manguera
    g.fillStyle = '#1e1f22'; rr(g, -2, 1, 5, 9, 2); g.fill(); rr(g, 24, 1, 5, 9, 2); g.fill();                // empuñaduras
    g.fillStyle = steel(g, -9, -5, '#70757c'); g.fillRect(-14, -8, 9, 5);
    g.fillStyle = '#c8a03a'; g.fillRect(44, -8.5, 3, 3.5);
  });
  // Lanzacohetes
  WEAPONS[3].spr = mk(-38, -14, 62, 14, g => {
    g.fillStyle = vgrad(g, -7, 5, [[0, '#7c8656'], [.4, '#566038'], [1, '#2a301b']]); g.fillRect(-30, -6.5, 80, 11); // tubo
    poly(g, [-30, -6.5, -37, -9.5, -37, 7.5, -30, 4.5]); g.fill();                                                    // tobera
    poly(g, [50, -6.5, 55, -8.5, 55, 6.5, 50, 4.5]); g.fill();
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-12, -6.5, 2, 11); g.fillRect(30, -6.5, 2, 11); g.fillRect(-37, -9.5, 1.5, 17);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-30, -5.6, 80, 1);
    g.fillStyle = vgrad(g, -7, 5, [[0, '#59603f'], [1, '#22271a']]); g.beginPath(); g.moveTo(55, -5); g.quadraticCurveTo(63, -1, 55, 3.5); g.closePath(); g.fill(); // cabeza
    g.fillStyle = '#b3121d'; g.fillRect(53.5, -5.5, 1.6, 9.5);
    g.fillStyle = steel(g, -13, -6, '#2c2e33'); rr(g, 6, -13, 11, 6.5, 1.5); g.fill(); g.fillStyle = '#7fd0ff'; g.fillRect(15.4, -11.6, 1.2, 3.6); // mira
    g.fillStyle = '#1b1c1f'; rr(g, 0, 4.5, 5, 9, 2); g.fill(); rr(g, 18, 4.5, 5, 8, 2); g.fill();
    g.fillStyle = '#f2d21b'; g.font = 'bold 4px sans-serif'; g.fillText('VETO', -8, 1);
  });
  // Cañón de raíl
  WEAPONS[4].spr = mk(-17, -13, 74, 14, g => {
    g.fillStyle = steel(g, -5, 8, '#2b2e36'); poly(g, [-15, -3, -8, -5, -8, 7, -15, 8]); g.fill();     // culata
    g.fillStyle = steel(g, -8, 7, '#3b3f4a'); rr(g, -8, -8, 33, 15, 2.5); g.fill(); edge(g, .5);        // cuerpo
    g.fillStyle = '#61e6ff'; for (let i = 0; i < 3; i++) g.fillRect(-3 + i * 7, -4.5, 4.5, 2.6);
    g.fillStyle = 'rgba(97,230,255,.35)'; g.fillRect(25, -3.2, 44, 5.4);                               // energía
    g.fillStyle = steel(g, -7.5, -3.5, '#70757f'); g.fillRect(25, -7.5, 46, 4);                         // raíles
    g.fillStyle = steel(g, 2, 6, '#5c616b'); g.fillRect(25, 2, 46, 4);
    for (let i = 0; i < 3; i++) { g.fillStyle = hgrad(g, 31 + i * 13, 36 + i * 13, [[0, '#7a4a20'], [.5, '#e09a4a'], [1, '#6b3d18']]); g.fillRect(31 + i * 13, -9, 5, 16.5); }
    g.fillStyle = '#16171b'; rr(g, 0, 6, 5, 8, 2); g.fill(); rr(g, 28, 6, 5, 7, 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(25, -7.2, 46, .7);
  });
  // Emisor de onda electromagnética
  WEAPONS[5].spr = mk(-17, -16, 70, 16, g => {
    g.fillStyle = steel(g, -5, 8, '#2e2b3a'); poly(g, [-15, -3, -8, -5, -8, 7, -15, 8]); g.fill();      // culata
    g.fillStyle = steel(g, -8, 7, '#454152'); rr(g, -8, -8, 37, 15, 3); g.fill(); edge(g, .5);           // cuerpo
    for (let i = 0; i < 3; i++) {                                                                        // condensadores
      g.fillStyle = hgrad(g, -4 + i * 10, 4 + i * 10, [[0, '#6b3d18'], [.5, '#e8a55a'], [1, '#6b3d18']]); rr(g, -4 + i * 10, -14, 8, 7.5, 2); g.fill();
      g.fillStyle = 'rgba(0,0,0,.35)'; for (let j = 0; j < 3; j++) g.fillRect(-4 + i * 10, -12.4 + j * 2, 8, .6);
    }
    g.fillStyle = '#c9a6ff'; g.fillRect(-4, -3.6, 26, 2.6);                                              // carga
    g.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 1; i < 5; i++) g.fillRect(-4 + i * 5.2, -3.6, .8, 2.6);
    g.fillStyle = steel(g, -4, 4, '#5c5868'); g.fillRect(29, -4, 21, 7);                                  // cuello
    for (let i = 0; i < 3; i++) { g.fillStyle = steel(g, -6.5, 6, '#807a92'); g.fillRect(32 + i * 6, -6.5, 2.4, 12); }
    g.fillStyle = steel(g, -14, 13, '#8f8aa0');                                                          // plato emisor
    g.beginPath(); g.moveTo(50, -3.5); g.quadraticCurveTo(57, -6, 62, -14.5); g.lineTo(65, -13.5); g.quadraticCurveTo(57.5, -.5, 65, 12.5); g.lineTo(62, 13.5); g.quadraticCurveTo(57, 5, 50, 2.5); g.closePath(); g.fill(); edge(g, .5);
    g.strokeStyle = '#b9b3c9'; g.lineWidth = 1; g.beginPath(); g.moveTo(58, -.5); g.lineTo(64, -.5); g.stroke();
    g.fillStyle = 'rgba(190,150,255,.45)'; g.beginPath(); g.arc(65, -.5, 4.4, 0, TAU); g.fill();
    g.fillStyle = '#f1e8ff'; g.beginPath(); g.arc(65, -.5, 2.2, 0, TAU); g.fill();                       // núcleo
    g.fillStyle = '#16171b'; rr(g, 0, 6, 5, 8, 2); g.fill(); rr(g, 28, 3, 5, 9, 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-6, -7.3, 33, .7);
  });
}

/* ---------- héroe ---------- */
const HD = { L1: 27, L2: 27, FH: 5, UA: 20, FA: 22, sh: [-5, -42], neck: [-2, -49], hs: .68 };
let Hero = null;

function buildHero() {
  const sk = '#6b4631', skD = '#3a2318', skL = '#986a4c';
  const camo = (g, r, x, y, w, h) => { const cols = ['#343b24', '#636e47', '#252a19', '#4f5a3a']; for (let i = 0; i < 14; i++) { g.fillStyle = cols[i % 4]; g.save(); g.translate(x + r() * w, y + r() * h); blob(g, r, 7, r.r(2.5, 5.5), .8); g.fill(); g.restore(); } };
  const H = {};
  H.uarm = makeLimb(20, 18, 13, g => {
    capPath(g, 20, 18, 13); g.fillStyle = limbFill(g, sk, 9); g.fill(); edge(g);
    g.save(); g.clip();
    g.fillStyle = rgba(skL, .6); g.beginPath(); g.ellipse(2.5, -1.5, 5.5, 6, 0, 0, TAU); g.fill();
    g.fillStyle = rgba(skL, .45); g.beginPath(); g.ellipse(3.6, 11, 3.6, 6.5, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba(skD, .7); g.lineWidth = 1; g.beginPath(); g.moveTo(-4, 5.5); g.quadraticCurveTo(2, 8, 8, 4.5); g.stroke();
    g.beginPath(); g.moveTo(-1.5, 8); g.quadraticCurveTo(-.5, 14, -2.5, 19); g.stroke();
    g.restore();
  });
  H.farm = makeLimb(19, 13, 9.5, g => {
    capPath(g, 19, 13, 9.5); g.fillStyle = limbFill(g, sk, 6.5); g.fill(); edge(g);
    g.save(); g.clip();
    g.fillStyle = rgba(skL, .45); g.beginPath(); g.ellipse(2.5, 5, 3, 6, 0, 0, TAU); g.fill();
    g.fillStyle = '#24211f'; g.fillRect(-8, 12.5, 16, 5.5); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(-8, 13.4, 16, .9); g.fillRect(-8, 15.6, 16, .9);
    g.restore();
    g.fillStyle = hgrad(g, -6, 6, [[0, '#0e0d0d'], [.6, '#2e2b29'], [1, '#161514']]); g.beginPath(); g.ellipse(.4, 22, 6, 6.2, 0, 0, TAU); g.fill(); edge(g, .5);
    g.fillStyle = sk; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-2.6 + i * 3, 26.4, 1.5, 0, TAU); g.fill(); }
  }, { padB: 12 });
  H.thigh = makeLimb(27, 17, 13.5, g => {
    capPath(g, 27, 17, 13.5); g.fillStyle = limbFill(g, '#48512f', 8.5); g.fill(); edge(g);
    g.save(); g.clip(); g.globalAlpha = .75; camo(g, RNG(5), -10, -9, 20, 46); g.globalAlpha = 1;
    g.fillStyle = hgrad(g, -9, 9, [[0, 'rgba(0,0,0,.4)'], [.4, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.12)']]); g.fillRect(-10, -10, 20, 50);
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = .8; g.strokeRect(-2.5, 6, 8, 9); g.beginPath(); g.moveTo(-2.5, 8.5); g.lineTo(5.5, 8.5); g.stroke();
    g.restore();
  });
  H.shin = makeLimb(27, 13.5, 10.5, g => {
    capPath(g, 27, 13.5, 10.5); g.fillStyle = limbFill(g, '#48512f', 6.75); g.fill(); edge(g);
    g.save(); g.clip(); g.globalAlpha = .75; camo(g, RNG(9), -8, -7, 16, 27); g.globalAlpha = 1;
    g.fillStyle = hgrad(g, -7, 7, [[0, 'rgba(0,0,0,.4)'], [.4, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.12)']]); g.fillRect(-8, -8, 16, 46);
    g.restore();
    // bota
    g.translate(0, 5);
    g.fillStyle = hgrad(g, -7, 16, [[0, '#090909'], [.4, '#2b2826'], [1, '#121110']]);
    g.beginPath(); g.moveTo(-6.5, 11); g.lineTo(6.5, 11); g.lineTo(7, 19); g.quadraticCurveTo(16, 20, 17, 25.5); g.lineTo(17, 27.5); g.lineTo(-7.5, 27.5); g.closePath(); g.fill(); edge(g, .6);
    g.fillStyle = '#050505'; g.fillRect(-7.5, 26, 24.5, 2.2);
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = .8; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(1.5, 13 + i * 2.6); g.lineTo(6.5, 13.6 + i * 2.6); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(11, 22.5, 4, 1.4, .3, 0, TAU); g.fill();
  }, { padR: 14, padB: 6 });
  // torso
  H.torso = centered(54, 62, 24, 56, g => {
    g.translate(-24, -56);
    const T = new Path2D();
    T.moveTo(12, 56); T.bezierCurveTo(8, 44, 6, 31, 9, 20); T.bezierCurveTo(10, 12, 13, 8, 18, 5); T.lineTo(28, 4);
    T.bezierCurveTo(35, 7, 41, 12, 42, 21); T.bezierCurveTo(42, 28, 38, 31, 36, 34); T.bezierCurveTo(36, 42, 36, 49, 35, 56); T.closePath();
    g.fillStyle = hgrad(g, 6, 44, [[0, skD], [.4, sk], [.85, skL], [1, sk]]); g.fill(T);
    g.save(); g.clip(T);
    // camiseta de tirantes
    g.fillStyle = hgrad(g, 6, 44, [[0, '#6f6b60'], [.45, '#b9b3a2'], [.85, '#dcd6c4'], [1, '#aaa493']]);
    poly(g, [19, 4, 25, 4, 29, 13, 43, 17, 44, 58, 6, 58, 6, 31, 14, 26, 18, 14]); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(41, 25); g.quadraticCurveTo(35, 32, 26, 29); g.stroke();              // pectoral
    g.lineWidth = .8; g.beginPath(); g.moveTo(36, 38); g.lineTo(29, 39); g.moveTo(36, 44); g.lineTo(29, 45); g.moveTo(31, 34); g.lineTo(31, 49); g.stroke();
    g.fillStyle = 'rgba(60,40,20,.18)'; g.beginPath(); g.ellipse(22, 44, 6, 9, 0, 0, TAU); g.fill();
    // canana
    g.strokeStyle = '#2d2319'; g.lineWidth = 5.5; g.beginPath(); g.moveTo(13, 9); g.lineTo(38, 50); g.stroke();
    g.fillStyle = '#b3121d'; for (let i = 0; i < 6; i++) { g.save(); g.translate(17 + i * 3.7, 15.6 + i * 6); g.rotate(1.02); g.fillRect(-2.6, -1.3, 5.2, 2.6); g.fillStyle = '#c8a03a'; g.fillRect(-2.6, -1.3, 1.5, 2.6); g.restore(); g.fillStyle = '#b3121d'; }
    // cinturón
    g.fillStyle = '#1f1914'; g.fillRect(4, 50, 42, 6.5); g.fillStyle = '#c8a03a'; g.fillRect(30, 50.8, 5, 4.6);
    g.fillStyle = '#3a4227'; rr(g, 12, 46.5, 9, 9.5, 1.5); g.fill();
    g.restore();
    // cuello y trapecio
    g.fillStyle = hgrad(g, 14, 30, [[0, skD], [.5, sk], [1, skL]]);
    poly(g, [17, 6, 19, -1, 27, -1, 29, 6, 27, 9, 20, 9]); g.fill();
    // placas
    g.strokeStyle = 'rgba(220,220,220,.7)'; g.lineWidth = .6; g.beginPath(); g.moveTo(21, 6); g.quadraticCurveTo(27, 16, 31, 18); g.stroke();
    g.fillStyle = '#c9ccd1'; g.fillRect(30, 17, 2.8, 4.6);
    g.strokeStyle = 'rgba(0,0,0,.26)'; g.lineWidth = .8; g.stroke(T);
  }, SS, true);
  // cabeza
  H.head = centered(38, 40, 15, 35, g => {
    g.translate(-15, -35);
    const P = new Path2D();
    P.moveTo(9, 31); P.bezierCurveTo(3, 25, 2, 13, 8, 7); P.bezierCurveTo(13, 1, 24, 1, 28.5, 7);
    P.lineTo(30, 12); P.lineTo(33.5, 18); P.lineTo(30.5, 20); P.lineTo(31, 23); P.lineTo(29.5, 25); P.lineTo(30, 28.5);
    P.quadraticCurveTo(27, 34, 21, 33); P.lineTo(15, 35); P.closePath();
    g.fillStyle = rgrad(g, 23, 10, 2, 28, [[0, skL], [.5, sk], [1, skD]]); g.fill(P);
    g.save(); g.clip(P);
    g.fillStyle = vgrad(g, 0, 15, [[0, 'rgba(8,6,6,.8)'], [.6, 'rgba(8,6,6,.45)'], [1, 'rgba(8,6,6,0)']]); g.fillRect(0, 0, 23, 16);  // pelo rapado
    g.fillStyle = hgrad(g, 0, 12, [[0, 'rgba(8,6,6,.7)'], [1, 'rgba(8,6,6,0)']]); g.fillRect(0, 8, 12, 20);
    g.fillStyle = 'rgba(10,7,6,.85)'; g.beginPath(); g.moveTo(14, 21); g.quadraticCurveTo(20, 23, 23, 20); g.lineTo(31, 21.5); g.lineTo(31, 36); g.lineTo(12, 36); g.closePath(); g.fill(); // barba
    g.fillStyle = sk; g.beginPath(); g.ellipse(27.6, 24.3, 2.6, 1, -.1, 0, TAU); g.fill();                                                    // labio
    g.fillStyle = rgba(skL, .5); g.beginPath(); g.ellipse(23.5, 17.5, 4, 2.2, 0, 0, TAU); g.fill();
    g.restore();
    g.fillStyle = skD; g.beginPath(); g.ellipse(14.5, 17.5, 2.7, 4.2, 0, 0, TAU); g.fill(); g.fillStyle = sk; g.beginPath(); g.ellipse(15, 17.5, 1.5, 2.9, 0, 0, TAU); g.fill();
    g.fillStyle = '#f1ece0'; g.beginPath(); g.ellipse(26.2, 13.4, 2.3, 1.4, .1, 0, TAU); g.fill();
    g.fillStyle = '#120c08'; g.beginPath(); g.arc(27, 13.4, 1.15, 0, TAU); g.fill();
    g.strokeStyle = '#0c0807'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(22.5, 10.4); g.lineTo(29.6, 11.7); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.moveTo(27.5, 24.4); g.lineTo(31, 23.8); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.26)'; g.lineWidth = .8; g.stroke(P);
  }, 3, true);
  for (const k of ['uarm', 'farm', 'thigh', 'shin']) ambient(H[k]);
  ambient(H.torso, true); ambient(H.head, true);
  H.uarmB = darker(H.uarm, .42); H.farmB = darker(H.farm, .42); H.thighB = darker(H.thigh, .42); H.shinB = darker(H.shin, .42);
  Hero = H;
}

/* Mancha de sangre sobre el propio héroe */
function bloodyHero(n) {
  if (!Hero) return;
  const parts = [Hero.torso, Hero.torso, Hero.torso, Hero.head, Hero.uarm, Hero.farm, Hero.thigh, Hero.shin];
  for (let i = 0; i < n; i++) {
    const s = pick(parts), g = s.c.getContext('2d'), sp = pick(Splats), z = rnd(7, 16);
    const k = s.c.width / s.w; g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .9;
    g.translate(rnd(s.w), rnd(s.h)); g.rotate(rnd(TAU)); g.drawImage(sp.c, -z / 2, -z / 2, z, z); g.restore();
  }
}

/* Mezcla suave entre poses: cada valor persigue a su objetivo en vez de saltar de una postura a otra */
function easePose(cur, tgt, d, rate) { if (!cur) return Object.assign({}, tgt); const k = 1 - Math.exp(-rate * d); for (const q in tgt) cur[q] += (tgt[q] - cur[q]) * k; return cur; }

function heroPose(p) {
  const D = HD, d = clamp(p.t - (p.pt === undefined ? p.t : p.pt), 0, .05); p.pt = p.t;
  const sp = Math.abs(p.vx), run = clamp(sp / 205, 0, 1), mv = p.vx * p.face, br = Math.sin(p.t * 2.2);
  // inercia: se vence hacia delante al arrancar y se echa atrás al frenar
  const acc = d > 0 ? (p.vx - (p.pvx || 0)) / d : 0; p.pvx = p.vx;
  p.accS = (p.accS || 0) + (clamp(acc * p.face / 1800, -1, 1) - (p.accS || 0)) * Math.min(1, d * 10);
  if (p.landed) p.cr = 1; p.cr = approach(p.cr || 0, 0, d * 5);                               // encoge las piernas al caer
  p.fs = approach(p.fs === undefined ? p.face : p.fs, p.face, d * 13);                         // se gira, no se voltea de golpe
  let T;
  if (p.dead) T = { tf: .5, kf: .7, tb: -.1, kb: .5, lean: .1, hd: .3 };
  else if (!p.onGround) { const u = clamp((p.vy + 150) / 700, 0, 1); T = { tf: lerp(1.1, .5, u), kf: lerp(1.6, .5, u), tb: lerp(-.5, -.12, u), kb: lerp(1.15, .3, u), lean: lerp(.26, .06, u), hd: lerp(-.1, .14, u) }; }   // sube encogido, cae buscando el suelo
  else if (sp > 25) { const s = Math.sin(p.walkPh), c = Math.cos(p.walkPh), A = lerp(.4, .66, run), K = .5 + .6 * run; T = { tf: A * s, kf: .12 + K * Math.max(0, c), tb: -A * s, kb: .12 + K * Math.max(0, -c), lean: (.05 + .1 * run) * Math.sign(mv) + .11 * p.accS, hd: .04 * s }; }
  else T = { tf: .2, kf: .16 + .03 * br, tb: -.24, kb: .2 + .03 * br, lean: .05 + .014 * Math.sin(p.t * .9) + .11 * p.accS, hd: .03 * Math.sin(p.t * .7) };
  const cr = p.cr, fl = !p.dead && p.inv > 1.25 ? (p.inv - 1.25) / .35 : 0;                   // recién herido: se dobla
  T.kf += cr * .75; T.tf += cr * .35; T.kb += cr * .8; T.tb -= cr * .1; T.lean += cr * .12 - fl * .3 - p.recoil * .006; T.hd -= fl * .35;
  const S = p.ps = easePose(p.ps, T, d, p.onGround ? 20 : 13);
  const tf = S.tf, kf = S.kf, tb = S.tb, kb = S.kb, lean = S.lean;
  const fy = (t, k) => D.L1 * Math.cos(t) + D.L2 * Math.cos(t - k);
  const hipT = p.onGround ? -(Math.max(fy(tf, kf), fy(tb, kb)) + D.FH) + (sp > 25 ? 0 : br * .6) : -55;
  const hipY = p.hipS = p.hipS === undefined ? hipT : p.hipS + (hipT - p.hipS) * (1 - Math.exp(-d * 26));
  const cl = Math.cos(lean), sl = Math.sin(lean), up = sp > 25 || !p.onGround ? 0 : br * .5;   // respira: suben los hombros
  const sx = D.sh[0] * cl - D.sh[1] * sl, sy = hipY + D.sh[0] * sl + D.sh[1] * cl - up;
  const nx = D.neck[0] * cl - D.neck[1] * sl, ny = hipY + D.neck[0] * sl + D.neck[1] * cl - up;
  const W = p.wpn || WEAPONS[p.wi], a = p.aim - p.recoil * .014, ca = Math.cos(a), sa = Math.sin(a);
  const R = (x, y) => [x * ca - y * sa, x * sa + y * ca];
  const sway = p.onGround && sp > 25 ? Math.sin(p.walkPh * 2) * 1.1 * run : 0;                 // el arma acompaña al paso
  const h = R(W.hold[0] - p.recoil, W.hold[1]), gx = sx + h[0], gy = sy + h[1] + sway;
  const f = R(W.fore[0] - W.grip[0], W.fore[1] - W.grip[1]), m = R(W.muzzle[0] - W.grip[0], W.muzzle[1] - W.grip[1]);
  return { tf, kf, tb, kb, lean, hd: S.hd, br: sp > 25 || !p.onGround ? 0 : br, hipY, sx, sy, nx, ny, a, gx, gy, fx: gx + f[0], fy: gy + f[1], mx: gx + m[0], my: gy + m[1] };
}

function drawHero(g, p) {
  const P = p.pose, D = HD, H = Hero, W = p.wpn || WEAPONS[p.wi];
  const fs = p.fs === undefined ? p.face : p.fs;
  g.save(); g.translate(p.x, p.y); g.scale(Math.abs(fs) < .22 ? .22 * (fs < 0 ? -1 : 1) : fs, 1);
  if (p.dead) { const k = Math.min(1, p.deadT * 2.4); g.rotate(-k * 1.5); g.translate(0, -k * 7); }
  else if (p.flip > 0) { g.translate(0, -62); g.rotate((1 - p.flip / p.flipT) * TAU); g.translate(0, 62); }      // voltereta
  else if (p.sq > 0) { const k = p.sq / .14; g.scale(1 + .06 * k, 1 - .09 * k); }                               // encaja la caída
  else if (!p.onGround && p.vy < 0) { const k = Math.min(1, -p.vy / 600); g.scale(1 - .035 * k, 1 + .05 * k); }   // se estira al saltar
  const sbx = P.sx + 3, sby = P.sy + 1;
  let r = ik2(sbx, sby, P.fx, P.fy, D.UA, D.FA, -1);
  limb(g, H.uarmB, sbx, sby, r[0]); limb(g, H.farmB, r[2], r[3], r[1]);
  leg(g, H.thighB, H.shinB, -2, P.hipY, P.tb, P.kb);
  leg(g, H.thigh, H.shin, 2, P.hipY, P.tf, P.kf);
  g.save(); g.translate(0, P.hipY); g.rotate(P.lean); g.scale(1 + .008 * P.br, 1 + .014 * P.br); g.drawImage(H.torso.c, -H.torso.px, -H.torso.py, H.torso.w, H.torso.h); g.restore();
  g.save(); g.translate(P.nx, P.ny); g.rotate(P.lean * .5 + clamp(P.a, -.6, .4) * .5 + P.hd); g.scale(D.hs, D.hs); g.drawImage(H.head.c, -H.head.px, -H.head.py, H.head.w, H.head.h); g.restore();
  g.save(); g.translate(P.gx, P.gy); g.rotate(P.a);
  g.drawImage(W.spr.c, -W.spr.px - W.grip[0], -W.spr.py - W.grip[1], W.spr.w, W.spr.h);
  if (W.id === 'mocion' && p.spin > 0) { g.fillStyle = 'rgba(255,255,255,.28)'; const o = (p.t * 60 * p.spin) % 5; for (let i = 0; i < 3; i++) g.fillRect(19 - W.grip[0], -8 + ((i * 5 + o) % 15) - W.grip[1], 44, .9); }
  if (W.id === 'quema') { g.globalCompositeOperation = 'lighter'; const z = 7 + Math.sin(p.t * 40) * 2; g.drawImage(Soft.plasma.c, 60 - W.grip[0] - z / 2, -1.5 - W.grip[1] - z / 2, z, z); g.globalCompositeOperation = 'source-over'; }
  if (W.id === 'decretazo') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 + .3 * Math.sin(p.t * 9); g.drawImage(Soft.plasma.c, 25 - W.grip[0], -10 - W.grip[1], 46, 19); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  g.restore();
  r = ik2(P.sx, P.sy, P.gx, P.gy, D.UA, D.FA, -1);
  limb(g, H.uarm, P.sx, P.sy, r[0]); limb(g, H.farm, r[2], r[3], r[1]);
  g.restore();
}

/* ---------- zombis ---------- */
const ZD = { L1: 26, L2: 26, FH: 5, UA: 19, FA: 21, sh: [-4, -42], neck: [-1, -49], hs: .7 };

function buildZombie(o) {
  const ss = o.ss || SS, sk = o.skin || '#8b9a6d', skD = shade(sk, -.45), J = o.jacket, J2 = o.jacket2 || J, TR = o.trousers || shade(J, -.25);
  const F = o.fat ? 10 : 0, r = RNG(o.seed || 1);
  const Z = { o };
  const wound = (g, x, y, rad) => { g.fillStyle = '#5a0707'; g.save(); g.translate(x, y); blob(g, r, 8, rad, .7); g.fill(); g.fillStyle = '#9c1414'; blob(g, r, 7, rad * .55, .7); g.fill(); g.restore(); };
  const sleeve = o.armor ? '#6c727c' : J;
  Z.uarm = makeLimb(19, 14, 11, g => {
    capPath(g, 19, 14, 11); g.fillStyle = limbFill(g, sleeve, 7); g.fill(); edge(g);
    g.save(); g.clip(); if (r.c(.6)) wound(g, r.r(-3, 3), r.r(4, 14), r.r(2, 3.5));
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-6, 9); g.quadraticCurveTo(0, 12, 6, 8); g.stroke(); g.restore();
  }, { ss });
  Z.farm = makeLimb(18, 11, 8, g => {
    capPath(g, 18, 11, 8); g.save(); g.clip();
    g.fillStyle = limbFill(g, sleeve, 6); g.fillRect(-9, -9, 18, 20);
    g.fillStyle = '#c9c2ae'; g.fillRect(-9, 10.5, 18, 3);
    g.fillStyle = limbFill(g, sk, 5); g.fillRect(-9, 13.5, 18, 16); g.restore();
    capPath(g, 18, 11, 8); edge(g);
    g.fillStyle = hgrad(g, -5, 5, [[0, skD], [.6, sk], [1, shade(sk, .15)]]); g.beginPath(); g.ellipse(.5, 20.5, 4.4, 4.8, 0, 0, TAU); g.fill(); edge(g, .5);
    g.strokeStyle = shade(sk, -.25); g.lineWidth = 1.5; g.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(1 + i * 2.4, 23); g.lineTo(2.6 + i * 3.2, 28.5); g.stroke(); }
    g.fillStyle = '#5a0707'; g.beginPath(); g.arc(-1, 15.5, 1.6, 0, TAU); g.fill();
  }, { ss, padB: 12 });
  Z.thigh = makeLimb(26, 13.5, 10.5, g => { capPath(g, 26, 13.5, 10.5); g.fillStyle = limbFill(g, TR, 7); g.fill(); edge(g); g.save(); g.clip(); if (r.c(.5)) wound(g, r.r(-3, 3), r.r(6, 20), 3); g.restore(); }, { ss });
  Z.shin = makeLimb(26, 10.5, 8.5, g => {
    capPath(g, 26, 10.5, 8.5); g.fillStyle = limbFill(g, TR, 5.25); g.fill(); edge(g);
    g.translate(0, 5);
    g.fillStyle = hgrad(g, -6, 14, [[0, '#070707'], [.5, '#2a2624'], [1, '#0e0d0d']]);
    g.beginPath(); g.moveTo(-5, 17); g.lineTo(5, 17); g.quadraticCurveTo(13, 19.5, 14.5, 24); g.lineTo(14.5, 26); g.lineTo(-6, 26); g.closePath(); g.fill(); edge(g, .6);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(9, 21.5, 3.4, 1.1, .35, 0, TAU); g.fill();
  }, { ss, padR: 12, padB: 5 });
  // torso
  Z.torso = centered(58 + F, 62, 22, 56, g => {
    g.translate(-22, -56);
    const T = new Path2D();
    T.moveTo(12, 56); T.bezierCurveTo(8, 44, 7, 30, 10, 19); T.bezierCurveTo(11, 12, 14, 8, 18, 6); T.lineTo(26, 6);
    T.bezierCurveTo(31, 9, 35, 14, 36, 22); T.bezierCurveTo(38 + F, 30, 38 + F, 45, 34 + F * .6, 56); T.closePath();
    g.fillStyle = hgrad(g, 6, 40 + F, [[0, shade(J, -.5)], [.4, J], [.8, shade(J2, .16)], [1, shade(J2, -.1)]]); g.fill(T);
    g.save(); g.clip(T);
    if (J2 !== J) { g.fillStyle = hgrad(g, 22, 44, [[0, shade(J2, -.1)], [1, shade(J2, .16)]]); g.fillRect(24, 0, 40, 62); }
    if (o.stripes) { g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = .6; for (let x = 6; x < 52 + F; x += 3.4) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 1.5, 58); g.stroke(); } }
    // camisa y corbata
    g.fillStyle = '#cfc8b4'; poly(g, [24, 5, 30, 9, 35, 20, 32 + F * .3, 31, 27, 15]); g.fill();
    if (o.jabot) { g.fillStyle = '#ece8dc'; poly(g, [26, 7, 33, 10, 36, 24, 31, 27, 29, 20]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(28 + i, 10 + i * 4); g.lineTo(34 + i * .5, 13 + i * 4); g.stroke(); } }
    else if (o.bowtie) { g.fillStyle = o.bowtie; poly(g, [27, 9, 31, 11.5, 27, 14]); g.fill(); poly(g, [35, 9, 31, 11.5, 35, 14]); g.fill(); }
    else { g.fillStyle = o.tie || '#a31420'; poly(g, [28, 10, 31.5, 12, 34 + F * .5, 34, 31 + F * .5, 38, 29 + F * .4, 33]); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; poly(g, [28, 10, 31.5, 12, 30.5, 15, 28, 13.5]); g.fill(); }
    // solapa y abertura
    g.strokeStyle = shade(J, -.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(25, 6); g.lineTo(28.5, 24); g.quadraticCurveTo(33 + F, 40, 32 + F * .6, 58); g.stroke();
    g.strokeStyle = shade(J, .3); g.lineWidth = .7; g.beginPath(); g.moveTo(23, 7); g.lineTo(26.5, 24); g.stroke();
    g.fillStyle = shade(J, -.6); g.beginPath(); g.arc(31 + F * .7, 37, 1.1, 0, TAU); g.arc(31.5 + F * .7, 45, 1.1, 0, TAU); g.fill();
    // insignia de campaña
    if (o.pin) { g.fillStyle = o.pin; g.beginPath(); g.arc(18, 20, 4, 0, TAU); g.fill(); g.fillStyle = '#f2ecdd'; g.beginPath(); g.arc(18, 20, 2, 0, TAU); g.fill(); g.fillStyle = o.pin; poly(g, [16, 23, 15, 30, 17.5, 28, 18, 23.5]); g.fill(); poly(g, [18, 23.5, 19, 28, 21.5, 30, 20, 23]); g.fill(); }
    if (o.sash) { const c = o.sash; for (let i = 0; i < c.length; i++) { g.strokeStyle = c[i]; g.lineWidth = 9 / c.length + .4; g.beginPath(); const d = (i - (c.length - 1) / 2) * (9 / c.length); g.moveTo(10 + d, 8 - d * .5); g.lineTo(40 + F + d, 52 - d * .5); g.stroke(); } }
    if (o.notes) { for (let i = 0; i < 4; i++) { g.save(); g.translate(13 + i * 3, 40 + (i % 2) * 2); g.rotate(-.5 + i * .25); g.fillStyle = i % 2 ? '#86b66f' : '#a7cf8e'; g.fillRect(-2.5, -8, 5, 9); g.strokeStyle = '#3d6b2f'; g.lineWidth = .5; g.strokeRect(-2.5, -8, 5, 9); g.restore(); } g.fillStyle = shade(J, -.4); g.fillRect(10, 41, 13, 9); }
    if (o.armor) { g.fillStyle = hgrad(g, 8, 44, [[0, '#3f444d'], [.6, '#8b929c'], [1, '#5a606a']]); poly(g, [9, 18, 37, 16, 39, 36, 30, 44, 10, 40]); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = .8; g.stroke(); g.fillStyle = '#ff3b2f'; g.beginPath(); g.arc(27, 28, 3.6, 0, TAU); g.fill(); g.fillStyle = '#ffd0b0'; g.beginPath(); g.arc(27, 28, 1.6, 0, TAU); g.fill(); g.fillStyle = '#2b2e35'; g.fillRect(8, 43, 30, 3); }
    // heridas y sangre
    wound(g, 15, 34, 5); g.strokeStyle = '#e4dcc6'; g.lineWidth = 1.1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(11.5, 31 + i * 2.6); g.quadraticCurveTo(15, 30 + i * 2.6, 18.5, 32 + i * 2.6); g.stroke(); }
    g.fillStyle = 'rgba(110,8,10,.8)'; g.save(); g.translate(30, 16); blob(g, r, 8, 4.5, .9); g.fill(); g.restore();
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(100,6,8,.7)'; g.save(); g.translate(r.r(10, 34), r.r(24, 54)); blob(g, r, 7, r.r(1.5, 3.5), .9); g.fill(); g.restore(); }
    g.restore();
    // cuello
    g.fillStyle = hgrad(g, 15, 28, [[0, skD], [.6, sk], [1, shade(sk, .12)]]); poly(g, [18, 7, 19.5, 0, 26, 0, 27, 7, 25, 9, 20, 9]); g.fill();
    if (o.armor) { g.fillStyle = hgrad(g, 0, 16, [[0, '#737a85'], [1, '#3a3e46']]); rr(g, 0, 0, 16, 13, 2); g.fill(); edge(g, .6); g.fillStyle = '#b3121d'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(4 + i * 4, 3.5, 1.5, 0, TAU); g.fill(); } }
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = .8; g.stroke(T);
  }, ss, true);
  // cabeza (con margen para sombreros y pelucas)
  Z.head = centered(52, 60, 22, 51, g => {
    g.translate(-22 + 8, -51 + 18);
    const P = new Path2D();
    P.moveTo(8, 30); P.bezierCurveTo(3, 24, 2, 13, 8, 7); P.bezierCurveTo(13, 1, 23, 1, 27, 7);
    P.lineTo(28.5, 12); P.lineTo(32, 18); P.lineTo(29, 20); P.lineTo(29.5, 22); P.lineTo(22, 23.5); P.lineTo(27.5, 29.5); P.lineTo(25.5, 33.5);
    P.quadraticCurveTo(19, 35.5, 13, 32); P.lineTo(12, 34); P.closePath();
    if (o.wig) { g.fillStyle = '#d8d4c8'; for (let i = 0; i < 11; i++) { const a = PI * 1.72 - i * .33, cx = 15 + Math.cos(a) * 13.5, cy = 15 + Math.sin(a) * 14; g.beginPath(); g.arc(cx, cy, 4.6, 0, TAU); g.fill(); } g.fillRect(3, 16, 13, 22); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(6 + (i % 2) * 6, 26 + i * 4.5, 4.4, 0, TAU); g.fill(); } }
    g.fillStyle = rgrad(g, 22, 10, 2, 28, [[0, shade(sk, .18)], [.5, sk], [1, skD]]); g.fill(P);
    g.save(); g.clip(P);
    // pelo
    const hc = o.hairCol || '#2a2522';
    if (o.hair === 1) { g.fillStyle = hc; g.beginPath(); g.moveTo(-2, 22); g.lineTo(-2, -2); g.lineTo(30, -2); g.lineTo(27, 7); g.quadraticCurveTo(17, 5, 12, 12); g.quadraticCurveTo(9, 18, 10, 24); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(10, 6); g.quadraticCurveTo(18, 2, 25, 5); g.stroke(); }
    else if (o.hair === 2) { g.fillStyle = hc; g.beginPath(); g.moveTo(-2, 36); g.lineTo(-2, -2); g.lineTo(30, -2); g.lineTo(27, 8); g.quadraticCurveTo(19, 6, 16, 14); g.quadraticCurveTo(17, 26, 13, 31); g.lineTo(8, 36); g.closePath(); g.fill(); }
    else if (o.hair === 3) { g.fillStyle = hc; g.fillRect(-2, 12, 12, 16); g.strokeStyle = hc; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(6, 8 - i); g.quadraticCurveTo(16, 1 + i, 27, 6 + i * .5); g.stroke(); } }
    else { g.fillStyle = rgba(hc, .9); g.fillRect(-2, 14, 11, 13); }
    // podredumbre
    g.fillStyle = 'rgba(40,60,30,.35)'; g.beginPath(); g.ellipse(14, 9, 6, 4, .4, 0, TAU); g.fill();
    wound(g, 18.5, 24, 3.6); g.strokeStyle = '#e8e0cc'; g.lineWidth = .9; g.beginPath(); g.moveTo(16.5, 23.5); g.lineTo(20.5, 23.5); g.moveTo(16.8, 25.3); g.lineTo(20.3, 25.3); g.stroke();
    g.strokeStyle = 'rgba(40,60,30,.6)'; g.lineWidth = .6; g.beginPath(); g.moveTo(16, 9); g.lineTo(19, 12); g.lineTo(18, 15); g.moveTo(19, 12); g.lineTo(22, 12); g.stroke();
    g.restore();
    // boca abierta y dientes
    g.fillStyle = '#1a0606'; poly(g, [29.5, 22, 22, 23.5, 27.5, 29.5, 29, 26]); g.fill();
    g.fillStyle = '#e9e1c8'; for (let i = 0; i < 3; i++) { g.fillRect(24 + i * 1.9, 22.6 - i * .25, 1.2, 1.9); g.fillRect(24.6 + i * 1.5, 26.4 + i * .7, 1.1, -1.7); }
    g.strokeStyle = '#8f0d0d'; g.lineWidth = 1; g.beginPath(); g.moveTo(27, 30); g.lineTo(27.3, 36); g.stroke();
    // ojo
    g.fillStyle = '#140d0a'; g.beginPath(); g.ellipse(24, 13.5, 3.5, 2.7, .1, 0, TAU); g.fill();
    g.fillStyle = o.visor ? '#ff3b2f' : '#d9d5c6'; g.beginPath(); g.arc(24.8, 13.6, 1.35, 0, TAU); g.fill();
    g.strokeStyle = skD; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(20.5, 10.6); g.lineTo(28, 10.2); g.stroke();
    g.fillStyle = skD; g.beginPath(); g.ellipse(13.5, 17.5, 2.5, 4, 0, 0, TAU); g.fill();
    if (o.glasses) { g.strokeStyle = '#111'; g.lineWidth = .9; g.strokeRect(20.5, 10.8, 7.5, 5.6); g.beginPath(); g.moveTo(20.5, 12.5); g.lineTo(13.5, 14.5); g.stroke(); g.fillStyle = 'rgba(180,220,255,.25)'; g.fillRect(20.5, 10.8, 7.5, 5.6); }
    if (o.goatee) { g.fillStyle = '#d9d5c9'; poly(g, [24, 32.5, 27.5, 32, 28, 41, 25, 38]); g.fill(); }
    if (o.visor) { g.fillStyle = '#2b2e35'; g.fillRect(17, 9.2, 15, 7); g.fillStyle = '#ff3b2f'; g.fillRect(19, 11, 13, 3.2); g.fillStyle = '#ffd0c0'; g.fillRect(27, 11.7, 4, 1.4); g.fillStyle = hgrad(g, 18, 30, [[0, '#4a4f58'], [1, '#8b929c']]); poly(g, [21, 27, 27.5, 29.5, 25.5, 33.5, 18, 34]); g.fill(); g.fillStyle = '#f2ecdd'; g.fillRect(5, 5.5, 23, 3.4); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(24, 7.2, 1.5, 0, TAU); g.fill(); }
    if (o.tophat) { g.fillStyle = hgrad(g, 4, 26, [[0, '#0e1a44'], [.6, '#24398a'], [1, '#162458']]); g.fillRect(5.5, -14, 20, 16); g.fillStyle = '#f2f2f2'; g.fillRect(5.5, -4.5, 20, 6); g.fillStyle = '#b3121d'; for (let i = 0; i < 4; i++) g.fillRect(6.5 + i * 5, -4.5, 2.5, 6); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(8 + i * 5, -9.5, 1.1, 0, TAU); g.fill(); } g.fillStyle = '#1a2a6a'; g.beginPath(); g.ellipse(15.5, 2.5, 17, 2.6, -.05, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = .8; g.stroke(P);
  }, Math.max(3, ss), true);
  for (const k of ['uarm', 'farm', 'thigh', 'shin']) ambient(Z[k]);
  ambient(Z.torso, true); ambient(Z.head, true);
  Z.uarmB = darker(Z.uarm, .45); Z.farmB = darker(Z.farm, .45); Z.thighB = darker(Z.thigh, .45); Z.shinB = darker(Z.shin, .45);
  return Z;
}

const ZPAL = { jackets: ['#232c42', '#3a3f48', '#25262b', '#4b4f57', '#2c3440', '#1d2233', '#514a44'], ties: ['#a31420', '#1f4ea8', '#c9a227', '#2e7d4f', '#7a2a8a', '#d0661a'], pins: ['#e0a800', '#d04a8c', '#3aa6a0', '#8f4fd0', '#e0622a'], hairs: ['#2a2522', '#6f6a62', '#4a3525', '#9a958b'], skins: ['#8f917a', '#868d86', '#9b947e', '#7f8778'] };
const _zcache = {};
function zombieSet(kind, v) {
  const key = kind + v; if (_zcache[key]) return _zcache[key];
  const r = RNG(kind.length * 97 + v * 31 + 5);
  const o = { seed: 11 + v * 7 + kind.length, jacket: r.p(ZPAL.jackets), tie: r.p(ZPAL.ties), pin: r.c(.7) ? r.p(ZPAL.pins) : null, hair: r.i(0, 3), hairCol: r.p(ZPAL.hairs), skin: r.p(ZPAL.skins), glasses: r.c(.3) };
  if (kind === 'runner') { o.jacket2 = r.p(ZPAL.jackets.filter(c => c !== o.jacket)); o.jacket = '#6a2c2c'; o.jacket2 = '#2c456a'; if (v % 2) { o.jacket = '#2f5a41'; o.jacket2 = '#5a3a6a'; } }
  if (kind === 'tank') { o.fat = true; o.stripes = true; o.jacket = '#24242b'; o.sash = [r.p(ZPAL.pins)]; o.ss = 3; }
  if (kind === 'shooter') o.jacket = r.p(['#5a2230', '#4a2630', '#3d2a45']);
  if (kind === 'aforado') { o.armor = true; o.jacket = '#1d2026'; o.glasses = true; o.pin = null; }
  if (kind === 'thrower') { o.jacket = r.p(['#55585e', '#4c4a45', '#3f4650']); o.notes = true; }
  return (_zcache[key] = buildZombie(o));
}
const BOSS_LOOK = {
  tesorero: { seed: 3, jacket: '#15151a', stripes: true, glasses: true, hair: 1, hairCol: '#1c1917', tie: '#c9a227', notes: true, fat: true, skin: '#8b9a6d' },
  president: { seed: 4, jacket: '#1c2340', sash: ['#1f3fa8', '#f2f2f2', '#c8102e'], hair: 3, hairCol: '#6f6a62', tie: '#8a1020', skin: '#7f8f84' },
  speaker: { seed: 5, jacket: '#0e0e11', wig: true, jabot: true, hair: 0, skin: '#96a078', fat: true },
  filibuster: { seed: 6, jacket: '#1d2f6f', tophat: true, bowtie: '#b3121d', goatee: true, hair: 0, hairCol: '#d9d5c9', stripes: true, skin: '#869274' },
  mecha: { seed: 7, jacket: '#30343c', armor: true, visor: true, hair: 1, hairCol: '#111', tie: '#b3121d', skin: '#7f8f84' }
};
function bossSet(id) { const k = 'boss' + id; return _zcache[k] || (_zcache[k] = buildZombie(Object.assign({ ss: 4 }, BOSS_LOOK[id]))); }

function drawZombie(g, e) {
  const Z = e.set, D = ZD, t = e.t, ph = e.ph, k = e.look, sd = e.seed, gait = e.gait || 0;
  const d = clamp(t - (e.pt === undefined ? t : e.pt), 0, .05); e.pt = t;
  const s1 = Math.sin(ph), c1 = Math.cos(ph), air = k === 'flyer';
  const mv = clamp(Math.abs(e.vx) / 22, 0, 1);                                                  // 0 parado … 1 andando
  const hero = typeof P !== 'undefined' && P && !P.dead ? P : null;
  const fwd = hero ? Math.abs(hero.x - e.x) : 600, facing = hero ? (hero.x - e.x) * e.dir >= 0 : false;
  const look = hero && facing && fwd < 560 ? clamp(Math.atan2((hero.y - 80) - (e.y - 92 * e.sc), Math.max(40, fwd)), -.7, .45) : null;   // mira al jugador
  const near = hero && facing ? clamp(1 - (fwd - 50) / 170, 0, 1) : 0;                          // cerca: estira los brazos hacia él
  const T = { tf: .42 * s1, kf: .1 + .6 * Math.max(0, c1), tb: -.3 * s1 - .08, kb: .1 + .45 * Math.max(0, -c1), lean: .26 + .05 * s1, hd: .22 + .14 * Math.sin(ph * .7 + sd), af: 1.45 + .12 * Math.sin(ph * 1.3 + sd), ef: 0, ab: 1.2 + .12 * Math.sin(ph * 1.1 + 2), eb: 0, hop: 0 };
  T.ef = T.af + .25; T.eb = T.ab + .22;
  if (k === 'walker') { // cada uno anda a su manera: brazos al frente, cojo, encorvado o nervioso
    if (gait === 1) { T.tf = .5 * s1; T.kf = .1 + .75 * Math.max(0, c1); T.tb = -.12 * s1 - .22; T.kb = .06; T.lean = .2 + .11 * s1; T.af = .9 + .28 * s1; T.ef = T.af + .5; T.ab = 1.5 + .1 * c1; T.eb = T.ab + .2; T.hd = .3 + .12 * s1; }
    else if (gait === 2) { T.tf = .34 * s1; T.tb = -.26 * s1 - .1; T.lean = .5 + .05 * s1; T.af = .35 + .4 * s1; T.ef = T.af + .25; T.ab = .3 - .4 * s1; T.eb = T.ab + .2; T.hd = .02 + .1 * c1; }
    else if (gait === 3) { T.lean = .2 + .04 * s1; T.af = 2 + .25 * Math.sin(ph * 2 + sd); T.ef = T.af - .55; T.ab = .8 + .3 * s1; T.eb = T.ab + .6; T.hd = .1 + .2 * Math.sin(ph * 1.9 + sd); }
    if (near > 0 && !e.hold) { const aim = clamp(Math.atan2(Math.max(30, fwd), (hero.y - 80) - (e.y - 98 * e.sc)), 1, 2.5), q = near * .85; T.af = lerp(T.af, aim + .05 * s1, q); T.ef = lerp(T.ef, aim + .14, q); T.ab = lerp(T.ab, aim - .16 - .05 * s1, q * .9); T.eb = lerp(T.eb, aim, q * .9); }
    // parado no desfila en el sitio: planta los pies y se mece
    const st = 1 - mv, w = Math.sin(t * 1.6 + sd);
    T.tf = lerp(.14, T.tf, mv); T.kf = lerp(.1 + .03 * w, T.kf, mv); T.tb = lerp(-.18, T.tb, mv); T.kb = lerp(.12 - .03 * w, T.kb, mv); T.lean += st * .04 * w; T.af += st * (.06 * w - .12); T.ab += st * (.05 * Math.sin(t * 1.3 + sd) - .15);
  }
  else if (k === 'runner') {
    T.lean = .55; T.tf = .95 * s1; T.kf = .2 + 1.2 * Math.max(0, c1); T.tb = -.95 * s1; T.kb = .2 + 1.2 * Math.max(0, -c1); T.af = 1.95 + .4 * s1; T.ef = T.af - .3; T.ab = .1 - .9 * s1; T.eb = T.ab + .9; T.hop = 3.5 * Math.abs(c1) * mv; T.hd = -.2;
    if (mv < .5 && e.onGround) { T.tf = .3; T.kf = .5; T.tb = -.3; T.kb = .5; T.lean = .42 + .05 * Math.sin(t * 5 + sd); T.af = 1.5; T.ef = 1.9; T.ab = 1.2; T.eb = 1.7; }   // parado: agazapado y nervioso
  }
  else if (k === 'thrower') {
    T.af = .55 + .05 * Math.sin(t * 3 + sd); T.ef = 1.7 + .08 * Math.sin(t * 3 + sd); T.ab = .2 + .2 * s1 * mv; T.eb = T.ab + .3; T.lean = .18 + .03 * Math.sin(t * 1.4 + sd);
    if (mv < 1) { T.tf = lerp(.14, T.tf, mv); T.kf = lerp(.1, T.kf, mv); T.tb = lerp(-.18, T.tb, mv); T.kb = lerp(.12, T.kb, mv); }
    if (e.atk > 0) { const u = 1 - e.atk; T.af = u < .5 ? lerp(.55, -1.4, u * 2) : lerp(-1.4, 2.5, (u - .5) * 2); T.ef = T.af + (u < .5 ? .9 : .2); T.lean = u < .5 ? .02 : .36; T.tf = u < .5 ? .05 : .45; T.tb = u < .5 ? -.3 : -.4; }
  }
  else if (k === 'shooter') {
    T.af = 1.05; T.ef = 2.55 + .04 * Math.sin(t * 2 + sd); T.lean = .12 + .03 * Math.sin(t * 1.4 + sd); T.hd = -.05; T.ab = .3 + .15 * s1 * mv; T.eb = .6 + .15 * s1 * mv;
    if (mv < 1) { T.tf = lerp(.14, T.tf, mv); T.kf = lerp(.1, T.kf, mv); T.tb = lerp(-.18, T.tb, mv); T.kb = lerp(.12, T.kb, mv); }
    if (e.atk > 0) { T.lean = -.06; T.hd = -.24; T.ef = 2.7; T.ab = .9; T.eb = 1.6; }
  }
  else if (k === 'flyer') { T.lean = .08 * Math.sin(t * 1.7); T.af = PI - .12; T.ef = PI - .04; T.ab = .25 + .1 * Math.sin(t * 1.9); T.eb = .6; T.tf = .15 + .2 * Math.sin(t * 2.2); T.kf = .35; T.tb = -.1 + .2 * Math.sin(t * 2.2 + 1.3); T.kb = .45; T.hd = .3; }
  else if (k === 'boss') {
    T.lean = .14 + .02 * Math.sin(t * 1.3); T.af = 1.2 + .1 * s1; T.ef = T.af + .4; T.ab = .9; T.eb = 1.3; T.hd = .05;
    if (e.cast > 0) { T.af = 2.7; T.ef = 2.95; T.ab = 2.4; T.eb = 2.7; T.lean = -.1; T.hd = -.28; }
  }
  if (look !== null && k !== 'flyer' && k !== 'boss') T.hd = lerp(T.hd, look + .04, .6);
  const tw = (t * .31 + sd) % 1; if (k !== 'boss' && tw < .07) T.hd += Math.sin(tw / .07 * TAU) * .3;                // tic nervioso
  if (e.torch) { T.af = 2.2 + .06 * s1; T.ef = 2.75; }
  if (e.wind > 0) { // toma impulso antes de lanzarse
    if (k === 'runner') { T.tf = .9; T.kf = 1.5; T.tb = -.2; T.kb = 1.3; T.lean = .8; T.af = -.4; T.ef = .3; T.ab = -.6; T.eb = .1; T.hd = -.5; }
    else { T.lean = .02; T.af = 2.6; T.ef = 1.4; T.ab = 2.4; T.eb = 1.3; T.hd = -.3; T.tf = .3; T.kf = .5; T.tb = -.3; T.kb = .4; }
  }
  if (e.lunge > 0) { T.lean = .5; T.af = 1.7; T.ef = 1.82; T.ab = 1.55; T.eb = 1.72; T.hd = -.12; }                   // arreón
  if (e.arm) { T.af = e.arm[0]; T.ef = e.arm[1]; if (e.arm.length > 2) T.lean = e.arm[2]; }                          // postura dictada por el modo (ronin, mecha)
  if (e.win && e.wm === 'jump') { T.lean = .34; T.af = 1.9; T.ef = 1.6; T.ab = 1.7; T.eb = 1.4; }                    // encaramado a la ventana
  if (e.emerge > 0 && e.em === 'hole') { T.lean = .02; T.af = 2.85; T.ef = 3.05; T.ab = 2.6; T.eb = 2.9; T.hd = -.3; } // trepa de la alcantarilla
  if (e.dropIn && !e.onGround) { T.af = 2.6; T.ef = 2.9; T.ab = 2.3; T.eb = 2.7; T.lean = .1; }
  if (e.hit > 0) { const q = e.hit / .18 * (k === 'boss' ? .3 : 1), fr = e.hitD || 1; T.lean -= .32 * q * fr; T.hd -= .4 * q * fr; T.af += .5 * q; T.ab += .4 * q; }   // encaja el impacto
  if (e.stag > 0 && k !== 'boss') { T.lean = -.2; T.af = 2.5; T.ef = 2.9; T.ab = 2.1; T.eb = 2.6; T.hd = -.4; }
  if (e.burn > 0 && k !== 'boss') { T.af = 2.4 + Math.sin(t * 23); T.ef = T.af + .4; T.ab = 2.2 + Math.sin(t * 19 + 1); T.eb = T.ab + .4; }
  if (!e.onGround && !air) {
    if (k === 'runner' && !e.fling) { T.tf = -.3; T.kf = .5; T.tb = -1; T.kb = .7; T.lean = .85; T.af = 1.8; T.ef = 1.62; T.ab = 1.62; T.eb = 1.45; T.hd = -.55; }   // salto al cuello: estirado, garras por delante
    else { T.tf = .6; T.kf = .9; T.tb = -.3; T.kb = .7; }
  }
  const S = e.pz = easePose(e.pz, T, d, e.burn > 0 ? 45 : e.lunge > 0 || e.atk > 0 || e.hit > 0 ? 28 : 16);
  const tf = S.tf, kf = S.kf, tb = S.tb, kb = S.kb, lean = S.lean, hd = S.hd, af = S.af, ef = S.ef, ab = S.ab, eb = S.eb;
  const fy = (a, b) => D.L1 * Math.cos(a) + D.L2 * Math.cos(a - b);
  const hipT = (air || !e.onGround) ? -56 : -(Math.max(fy(tf, kf), fy(tb, kb)) + D.FH) - S.hop;
  const hipY = e.hipS = e.hipS === undefined || air ? hipT : e.hipS + (hipT - e.hipS) * (1 - Math.exp(-d * 24));
  const cl = Math.cos(lean), sl = Math.sin(lean);
  const sx = D.sh[0] * cl - D.sh[1] * sl, sy = hipY + D.sh[0] * sl + D.sh[1] * cl;
  const nx = D.neck[0] * cl - D.neck[1] * sl, ny = hipY + D.neck[0] * sl + D.neck[1] * cl;
  const hand = (a, b) => [sx + D.UA * Math.sin(a) + D.FA * Math.sin(b), sy + D.UA * Math.cos(a) + D.FA * Math.cos(b)];
  e.ds = approach(e.ds === undefined ? e.dir : e.ds, e.dir, d * 9);                             // se gira, no se voltea de golpe
  const ds = Math.abs(e.ds) < .22 ? .22 * (e.ds < 0 ? -1 : 1) : e.ds, sq = e.sqz > 0 ? e.sqz / .14 : 0;
  g.save(); g.translate(e.x, e.y); g.scale(ds * e.sc * (1 + .07 * sq), e.sc * (1 - .1 * sq));
  const hf = hand(af, ef), hb = hand(ab, eb);
  if (k === 'flyer') { // globos de campaña
    const cols = e.cols || ['#d0312d', '#2e6fd0', '#e0b400'];
    const B = [[-17, -80], [3, -96], [21, -76]];
    g.strokeStyle = 'rgba(230,230,230,.7)'; g.lineWidth = .7;
    for (let i = 0; i < 3; i++) { const bx = hf[0] + B[i][0] + Math.sin(t * 1.3 + i) * 3, by = hf[1] + B[i][1]; g.beginPath(); g.moveTo(hf[0], hf[1]); g.quadraticCurveTo(hf[0] + B[i][0] * .3, hf[1] + B[i][1] * .5, bx, by + 21); g.stroke(); }
    for (let i = 0; i < 3; i++) {
      const bx = hf[0] + B[i][0] + Math.sin(t * 1.3 + i) * 3, by = hf[1] + B[i][1];
      g.fillStyle = rgrad(g, bx - 5, by - 7, 1, 24, [[0, shade(cols[i], .55)], [.4, cols[i]], [1, shade(cols[i], -.5)]]);
      g.beginPath(); g.ellipse(bx, by, 16, 20, 0, 0, TAU); g.fill();
      poly(g, [bx - 2.5, by + 22.5, bx + 2.5, by + 22.5, bx, by + 19]); g.fill();
    }
  }
  limb(g, Z.uarmB, sx + 2, sy + 1, ab); limb(g, Z.farmB, sx + 2 + D.UA * Math.sin(ab), sy + 1 + D.UA * Math.cos(ab), eb);
  if (e.brief) { const b = Props.briefcase; g.drawImage(b.c, hb[0] - 9, hb[1] + 1, b.w, b.h); }
  leg(g, Z.thighB, Z.shinB, -2, hipY, tb, kb);
  leg(g, Z.thigh, Z.shin, 2, hipY, tf, kf);
  g.save(); g.translate(0, hipY); g.rotate(lean); g.drawImage(Z.torso.c, -Z.torso.px, -Z.torso.py, Z.torso.w, Z.torso.h); g.restore();
  g.save(); g.translate(nx, ny); g.rotate(lean * .4 + hd); g.scale(D.hs, D.hs); g.drawImage(Z.head.c, -Z.head.px, -Z.head.py, Z.head.w, Z.head.h); if (e.hat) drawHat(g, e); g.restore();
  limb(g, Z.uarm, sx, sy, af); limb(g, Z.farm, sx + D.UA * Math.sin(af), sy + D.UA * Math.cos(af), ef);
  if (e.torch || e.katana) drawHeld(g, e, hf[0], hf[1], ef);
  if (k === 'shooter') { const m = Props.megaphone; g.save(); g.translate(hf[0], hf[1]); g.rotate(-.08); g.drawImage(m.c, -4, -m.h / 2 - 2, m.w, m.h); g.restore(); }
  else if (k === 'thrower' && !(e.atk > 0 && e.atk < .3)) { const m = Props.sobre; g.save(); g.translate(hf[0], hf[1]); g.rotate(.5 - ef * .3); g.drawImage(m.c, -m.w / 2, -m.h / 2, m.w, m.h); g.restore(); }
  g.restore();
  e.hx = e.x + e.dir * e.sc * hf[0]; e.hy = e.y + e.sc * hf[1];   // mano delantera (para lanzar)
  e.mx = e.x + e.dir * e.sc * (nx + 12 * D.hs); e.my = e.y + e.sc * (ny - 16 * D.hs); // boca
}

/* ---------- atrezo ---------- */
const Props = {};
function buildProps() {
  Props.sobre = spr(20, 13, g => {
    g.fillStyle = '#86b66f'; g.fillRect(4, 0, 12, 6); g.fillStyle = '#a7cf8e'; g.fillRect(6, 1, 12, 6); g.strokeStyle = '#3d6b2f'; g.lineWidth = .5; g.strokeRect(6, 1, 12, 6);
    g.fillStyle = vgrad(g, 3, 13, [[0, '#f4ecd6'], [1, '#c9bfa3']]); g.fillRect(0, 3.5, 20, 9.5);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .7; g.strokeRect(.3, 3.8, 19.4, 9); g.beginPath(); g.moveTo(0, 13); g.lineTo(10, 7.5); g.lineTo(20, 13); g.stroke();
  }, 3);
  Props.briefcase = spr(26, 22, g => {
    g.strokeStyle = '#1a1310'; g.lineWidth = 2; rr(g, 9, 1, 8, 6, 2); g.stroke();
    g.fillStyle = vgrad(g, 4, 22, [[0, '#6a4426'], [1, '#2f1c0e']]); rr(g, 0, 4, 26, 18, 2.5); g.fill(); edge(g, .6);
    g.fillStyle = '#c8a03a'; g.fillRect(5, 4, 3, 4); g.fillRect(18, 4, 3, 4); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(1, 6, 24, 1.2);
    g.fillStyle = '#86b66f'; g.fillRect(22, 14, 6, 3);
  }, 3);
  Props.megaphone = spr(26, 20, g => {
    g.fillStyle = hgrad(g, 0, 26, [[0, '#b9b9b9'], [1, '#f4f4f4']]); poly(g, [3, 7.5, 22, 1, 22, 19, 3, 12.5]); g.fill(); edge(g, .5);
    g.fillStyle = '#c8102e'; g.fillRect(21, 0, 4, 20); g.fillStyle = '#2a2a2e'; g.fillRect(0, 7, 4, 6); g.fillRect(6, 12, 3.5, 7);
  }, 3);
  Props.bundle = spr(20, 18, g => {
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#e9e2cf' : '#f6f1e2'; g.fillRect(1 + (i % 2), 2 + i * 3, 18, 3); }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .6; g.strokeRect(1, 2, 19, 15); g.strokeStyle = '#b3121d'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(10, 1); g.lineTo(10, 18); g.moveTo(0, 9.5); g.lineTo(20, 9.5); g.stroke();
  }, 3);
  Props.missile = centered(30, 12, 15, 6, g => {
    g.fillStyle = vgrad(g, -4, 4, [[0, '#e7e7e7'], [1, '#77797d']]); g.beginPath(); g.moveTo(-12, -3.5); g.lineTo(6, -3.5); g.quadraticCurveTo(14, 0, 6, 3.5); g.lineTo(-12, 3.5); g.closePath(); g.fill(); edge(g, .5);
    g.fillStyle = '#c8102e'; g.fillRect(2, -3.5, 3, 7); poly(g, [-12, -3.5, -15, -6, -9, -3.5]); g.fill(); poly(g, [-12, 3.5, -15, 6, -9, 3.5]); g.fill();
  }, 3);
  Props.notes = ['#86b66f', '#b48ad0', '#e0b46a'].map(c => centered(18, 10, 9, 5, g => {
    g.fillStyle = c; g.fillRect(-8, -4, 16, 8); g.strokeStyle = shade(c, -.5); g.lineWidth = .7; g.strokeRect(-7.3, -3.3, 14.6, 6.6);
    g.fillStyle = shade(c, .4); g.beginPath(); g.ellipse(0, 0, 3, 2.4, 0, 0, TAU); g.fill(); g.fillStyle = shade(c, -.4); g.fillRect(-6, -2, 2, 1); g.fillRect(4, 1, 2, 1);
  }, 2));
  Props.shell = centered(10, 6, 5, 3, g => { g.fillStyle = '#b3121d'; g.fillRect(-4, -1.6, 6, 3.2); g.fillStyle = '#d4a93a'; g.fillRect(2, -1.8, 2.4, 3.6); }, 3);
  Props.casing = centered(8, 4, 4, 2, g => { g.fillStyle = hgrad(g, -3, 3, [[0, '#8a6a20'], [.5, '#f0d070'], [1, '#8a6a20']]); g.fillRect(-3, -1, 6, 2); }, 3);
  Props.heart = centered(30, 28, 15, 14, g => {
    g.beginPath(); g.moveTo(0, 11); g.bezierCurveTo(-16, -1, -12, -13, -5.5, -11); g.bezierCurveTo(-2, -10, 0, -7, 0, -5.5); g.bezierCurveTo(0, -7, 2, -10, 5.5, -11); g.bezierCurveTo(12, -13, 16, -1, 0, 11); g.closePath();
    g.fillStyle = rgrad(g, -4, -6, 1, 18, [[0, '#ff8a8a'], [.35, '#e0202a'], [1, '#7a060c']]); g.fill(); g.strokeStyle = 'rgba(40,0,0,.7)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-5.5, -6.5, 3, 1.8, -.6, 0, TAU); g.fill();
  }, 3);
  Props.ammo = centered(36, 28, 18, 26, g => {
    g.fillStyle = vgrad(g, -22, 0, [[0, '#6c7648'], [1, '#30361f']]); rr(g, -16, -21, 32, 21, 2); g.fill(); edge(g, .6);
    g.fillStyle = '#262b18'; g.fillRect(-16, -15, 32, 2); g.fillStyle = '#f2d21b'; g.fillRect(-16, -6.5, 32, 3);
    g.strokeStyle = '#1b1e12'; g.lineWidth = 2; rr(g, -6, -25, 12, 6, 2); g.stroke();
    g.fillStyle = '#d4a93a'; for (let i = 0; i < 4; i++) { g.fillRect(-10 + i * 6, -13.5, 2.6, 5.5); g.beginPath(); g.arc(-8.7 + i * 6, -13.5, 1.3, PI, 0); g.fill(); }
  }, 3);
}
