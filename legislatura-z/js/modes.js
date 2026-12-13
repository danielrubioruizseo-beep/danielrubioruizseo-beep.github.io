'use strict';
/* LEGISLATURA Z · piezas comunes de los modos de ciudad: entidades a medida, vehículos, jinetes y chatarra */

/* entidad enemiga con lógica y dibujo propios (se mueve con e.upd y se pinta con e.draw) */
function mkEnt(o) {
  const e = Object.assign({ kind: 'ent', x: 0, y: GROUND, vx: 0, vy: 0, w: 60, h: 60, sc: 1, dir: -1, hp: 1, t: 0, ph: 0, seed: rnd(TAU), active: true, dead: false, onGround: true, stag: 0, burn: 0, atk: 0, kx: 0, keep: true, pts: 100 }, o);
  e.hp *= (1 + G.li * .1) * DF().hp; e.mhp = e.hp; enemies.push(e); return e;
}
const hpK = () => (1 + G.li * .1) * DF().hp;

const VS = { cache: {} };
function vsGet(key, make) { return VS.cache[key] || (VS.cache[key] = make()); }

/* rueda con llanta de radios: se dibuja girada cada fotograma */
function vsWheel(r, spokes) {
  return vsGet('wh' + r + spokes, () => centered(r * 2 + 4, r * 2 + 4, r + 2, r + 2, g => {
    g.fillStyle = '#0c0c0e'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.strokeStyle = '#2b2b2f'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, r - 1.5, 0, TAU); g.stroke();
    g.fillStyle = rgrad(g, -2, -2, 1, r * .66, [[0, '#d7dade'], [.6, '#7c8088'], [1, '#34363b']]); g.beginPath(); g.arc(0, 0, r * .62, 0, TAU); g.fill();
    g.strokeStyle = '#17181b'; g.lineWidth = r * .13; for (let i = 0; i < spokes; i++) { const a = i * TAU / spokes; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * .6, Math.sin(a) * r * .6); g.stroke(); }
    g.fillStyle = '#1c1d20'; g.beginPath(); g.arc(0, 0, r * .2, 0, TAU); g.fill();
  }, 2));
}
function drawWheel(g, x, y, r, rot, spokes = 5) { const s = vsWheel(r, spokes); g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(s.c, -s.px, -s.py, s.w, s.h); g.restore(); }

/* moto: origen en el suelo, bajo el centro; ruedas en x = ±37 */
function vsBike(col, police) {
  return vsGet('bike' + col + (police ? 1 : 0), () => centered(140, 84, 70, 80, g => {
    const st = '#2a2c31', ch = hgrad(g, -50, 10, [[0, '#f0f2f4'], [.5, '#8d939b'], [1, '#3c4046']]);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = st; g.lineWidth = 5; g.beginPath(); g.moveTo(-37, -19); g.lineTo(-6, -27); g.stroke();                       // basculante
    g.strokeStyle = '#5c6068'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(37, -19); g.lineTo(23, -60); g.stroke();                 // horquilla
    g.strokeStyle = ch; g.lineWidth = 5.5; g.beginPath(); g.moveTo(6, -22); g.quadraticCurveTo(-20, -18, -54, -31); g.stroke();   // escape
    g.fillStyle = '#17181b'; g.beginPath(); g.ellipse(-55, -31.5, 5, 3.6, -.2, 0, TAU); g.fill();
    g.fillStyle = vgrad(g, -44, -16, [[0, '#6a6f78'], [.5, '#33363c'], [1, '#141518']]); rr(g, -14, -42, 30, 26, 5); g.fill(); edge(g, .5);   // motor
    g.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 4; i++) g.fillRect(-11, -39 + i * 5, 24, 1.4);
    g.fillStyle = vgrad(g, -60, -42, [[0, shade(col, .35)], [.5, col], [1, shade(col, -.5)]]);                                     // depósito
    g.beginPath(); g.moveTo(-6, -45); g.quadraticCurveTo(-2, -60, 14, -59); g.quadraticCurveTo(27, -57, 26, -45); g.closePath(); g.fill(); edge(g, .45);
    g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(9, -55, 9, 2, -.1, 0, TAU); g.fill();
    g.fillStyle = '#0c0c0e'; g.beginPath(); g.moveTo(-40, -47); g.quadraticCurveTo(-22, -53, -5, -47); g.lineTo(-7, -42); g.lineTo(-38, -42); g.closePath(); g.fill();   // asiento
    g.fillStyle = vgrad(g, -50, -38, [[0, shade(col, .2)], [1, shade(col, -.5)]]); poly(g, [-60, -50, -38, -47, -38, -40, -52, -40]); g.fill(); edge(g, .4);              // colín
    g.fillStyle = '#ff3b2f'; g.fillRect(-61, -49, 3, 5);
    g.strokeStyle = shade(col, -.2); g.lineWidth = 3.4; g.beginPath(); g.arc(37, -19, 23, PI * 1.08, PI * 1.72); g.stroke();       // guardabarros
    g.strokeStyle = '#17181b'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(23, -60); g.lineTo(17, -67); g.stroke();                 // manillar
    g.fillStyle = '#1b1c1f'; g.beginPath(); g.arc(30, -55, 6.5, 0, TAU); g.fill(); g.fillStyle = '#fff2c0'; g.beginPath(); g.arc(31.5, -55, 4.4, -1.2, 1.2); g.fill();   // faro
    if (police) { g.fillStyle = '#e8eaee'; g.fillRect(-58, -53, 20, 3); g.fillStyle = '#2f6fe0'; g.fillRect(-52, -60, 6, 7); g.fillStyle = '#17181b'; g.fillRect(-50.5, -53, 3, 4); }
  }, 2, true));
}
function drawBike(g, spr, wr, bob = 0) {
  drawWheel(g, -37, -19, 19, wr); drawWheel(g, 37, -19, 19, wr);
  g.drawImage(spr.c, -spr.px, -spr.py + bob, spr.w, spr.h);
}

/* coche visto de lado, morro a la derecha. kind: berline, limo, van, suv */
function vsCar(kind, col) {
  return vsGet('car' + kind + col, () => {
    const L = { berline: 204, limo: 330, van: 216, suv: 236 }[kind], H = { berline: 74, limo: 74, van: 104, suv: 92 }[kind], hl = L / 2;
    const s = centered(L + 24, H + 22, hl + 12, H + 16, g => {
      const body = vgrad(g, -H, -10, [[0, shade(col, .45)], [.28, shade(col, .12)], [.6, col], [1, shade(col, -.6)]]);
      g.lineJoin = 'round';
      const P = new Path2D();
      if (kind === 'van') { P.moveTo(-hl, -14); P.lineTo(-hl, -H + 6); P.quadraticCurveTo(-hl, -H, -hl + 8, -H); P.lineTo(hl - 62, -H); P.quadraticCurveTo(hl - 40, -H + 2, hl - 26, -58); P.lineTo(hl - 6, -52); P.quadraticCurveTo(hl, -50, hl, -40); P.lineTo(hl, -14); P.closePath(); }
      else if (kind === 'suv') { P.moveTo(-hl + 2, -16); P.lineTo(-hl, -58); P.quadraticCurveTo(-hl + 4, -H + 2, -hl + 20, -H); P.lineTo(hl * .36, -H); P.quadraticCurveTo(hl * .5, -H + 2, hl * .62, -62); P.lineTo(hl - 8, -56); P.quadraticCurveTo(hl, -52, hl, -40); P.lineTo(hl - 2, -16); P.closePath(); }
      else { P.moveTo(-hl + 4, -14); P.lineTo(-hl, -42); P.quadraticCurveTo(-hl + 2, -48, -hl + 30, -49); P.lineTo(-hl + 58, -H + 2); P.quadraticCurveTo(-hl + 64, -H, -hl + 76, -H); P.lineTo(hl * .3, -H); P.quadraticCurveTo(hl * .38, -H, hl * .46, -64); P.lineTo(hl * .62, -48); P.lineTo(hl - 10, -43); P.quadraticCurveTo(hl, -40, hl, -30); P.lineTo(hl - 4, -14); P.closePath(); }
      g.fillStyle = body; g.fill(P); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1; g.stroke(P);
      g.save(); g.clip(P);
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-hl, -H, L, 3); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(-hl, -H * .62, L, 1.6);
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-hl, -19, L, 6);
      g.restore();
      // ventanas tintadas
      const win = vgrad(g, -H + 4, -46, [[0, '#2c3f5c'], [.5, '#111a2a'], [1, '#05070c']]), W = (pts) => { g.fillStyle = win; poly(g, pts); g.fill(); g.strokeStyle = 'rgba(200,210,225,.35)'; g.lineWidth = 1; g.stroke(); };
      if (kind === 'van') { W([hl - 60, -H + 6, hl - 44, -H + 8, hl - 28, -60, hl - 60, -60]); W([hl - 96, -H + 6, hl - 66, -H + 6, hl - 66, -60, hl - 96, -60]); }
      else if (kind === 'suv') { W([hl * .34, -H + 5, hl * .46, -H + 6, hl * .58, -62, hl * .34, -62]); for (let i = 0; i < 3; i++) { const x0 = -hl + 18 + i * (hl * .42); W([x0, -H + 5, x0 + hl * .38, -H + 5, x0 + hl * .38, -62, x0, -62]); } }
      else { const x0 = -hl + 64, x1 = hl * .42, n = kind === 'limo' ? 5 : 2, ww = (x1 - x0) / n; W([x0 - 6, -H + 5, x0 + ww - 4, -H + 5, x0 + ww - 4, -51, x0 - 22, -51]); for (let i = 1; i < n - 1; i++) W([x0 + i * ww, -H + 5, x0 + (i + 1) * ww - 4, -H + 5, x0 + (i + 1) * ww - 4, -51, x0 + i * ww, -51]); W([x0 + (n - 1) * ww, -H + 5, x1 - 10, -H + 5, x1 + 14, -51, x0 + (n - 1) * ww, -51]); }
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-hl + 80, -H + 10); g.lineTo(-hl + 66, -54); g.stroke();
      // cromados, faros y pasos de rueda
      g.fillStyle = hgrad(g, -hl, hl, [[0, '#9aa0a8'], [.5, '#e9ecef'], [1, '#9aa0a8']]); g.fillRect(-hl + 2, -30, L - 4, 1.8);
      g.fillStyle = '#c9cdd3'; rr(g, hl - 10, -24, 14, 9, 3); g.fill(); rr(g, -hl - 4, -24, 14, 9, 3); g.fill();
      g.fillStyle = '#fff2c0'; rr(g, hl - 12, -40, 11, 8, 2.5); g.fill(); g.fillStyle = '#b3121d'; rr(g, -hl, -41, 7, 9, 2); g.fill();
      for (const wx of kind === 'limo' ? [-hl + 52, hl - 56] : [-hl + 44, hl - 46]) { g.fillStyle = '#060607'; g.beginPath(); g.arc(wx, -17, 24, PI, TAU); g.fill(); }
      if (kind === 'berline' || kind === 'limo' || kind === 'suv') { for (const fx of [hl - 34, hl - 22]) { g.strokeStyle = '#d7dade'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(fx, kind === 'suv' ? -57 : -46); g.lineTo(fx, kind === 'suv' ? -76 : -64); g.stroke(); const fy = kind === 'suv' ? -76 : -64, c3 = kind === 'suv' ? ['#b3121d', '#f2f2f2', '#1f3fa8'] : ['#1f3fa8', '#f2f2f2', '#c8102e']; c3.forEach((c, i) => { g.fillStyle = c; g.fillRect(fx - 12 + i * 4, fy, 4, 7); }); } }
      if (kind === 'van') { g.fillStyle = '#e8eaee'; g.fillRect(-hl + 2, -66, L - 70, 12); g.fillStyle = '#17306a'; g.font = 'bold 10px ' + FONT; g.textAlign = 'center'; g.fillText('PROTOCOLE', -hl + (L - 66) / 2, -56.5); g.fillStyle = '#2f6fe0'; rr(g, hl - 92, -H - 7, 26, 8, 3); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-hl + 3, -H + 8); g.lineTo(-hl + 3, -16); g.stroke(); }
    }, 2, true);
    s.L = L; s.H = H; s.wx = kind === 'limo' ? [-hl + 52, hl - 56] : [-hl + 44, hl - 46];
    return s;
  });
}
function drawCar(g, s, wr, bob = 0) { g.drawImage(s.c, -s.px, -s.py + bob, s.w, s.h); for (const wx of s.wx) drawWheel(g, wx, -17, 17, wr, 6); }

/* helicóptero: morro a la izquierda (viene hacia el jugador); origen en el centro del fuselaje */
function vsHeli(col, txt) {
  return vsGet('heli' + col + txt, () => centered(250, 110, 110, 62, g => {
    const body = vgrad(g, -34, 30, [[0, shade(col, .4)], [.4, col], [1, shade(col, -.6)]]);
    g.fillStyle = body; g.beginPath(); g.moveTo(-78, 6); g.quadraticCurveTo(-82, -22, -44, -31); g.lineTo(26, -31); g.quadraticCurveTo(48, -28, 58, -10); g.lineTo(128, -6); g.lineTo(132, 2); g.lineTo(52, 12); g.quadraticCurveTo(34, 30, 6, 30); g.lineTo(-46, 30); g.quadraticCurveTo(-74, 28, -78, 6); g.closePath(); g.fill(); edge(g, .5);
    g.fillStyle = vgrad(g, -26, 12, [[0, '#9fd0f0'], [.5, '#2c5578'], [1, '#0b1826']]); g.beginPath(); g.moveTo(-74, 4); g.quadraticCurveTo(-76, -18, -46, -26); g.lineTo(-30, -26); g.lineTo(-30, 8); g.closePath(); g.fill(); edge(g, .5);
    g.fillStyle = 'rgba(255,255,255,.35)'; poly(g, [-66, -8, -52, -22, -46, -22, -60, -6]); g.fill();
    g.fillStyle = '#07080a'; rr(g, -18, -18, 40, 34, 3); g.fill();                                                                // portón abierto
    g.fillStyle = shade(col, -.35); poly(g, [118, -8, 138, -34, 146, -32, 134, 0]); g.fill(); edge(g, .5);                        // deriva
    g.fillStyle = shade(col, -.5); g.fillRect(-8, -40, 14, 10); g.fillStyle = '#17181b'; g.fillRect(-3, -47, 4, 8);
    g.strokeStyle = '#2b2d32'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-54, 44); g.lineTo(40, 44); g.moveTo(-36, 30); g.lineTo(-40, 44); g.moveTo(18, 30); g.lineTo(22, 44); g.stroke();
    g.fillStyle = '#fff2c0'; g.beginPath(); g.arc(-62, 22, 5, 0, TAU); g.fill();
    if (txt) { g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold 9px ' + FONT; g.textAlign = 'center'; g.fillText(txt, 82, 2); }
    g.fillStyle = '#b3121d'; g.fillRect(28, -30, 22, 3);
  }, 2, true));
}
function drawHeli(g, s, t, flip) {
  g.save(); if (flip) g.scale(-1, 1);
  g.drawImage(s.c, -s.px, -s.py, s.w, s.h);
  const k = Math.sin(t * 46);                                                                                                       // rotor: disco borroso que parpadea
  g.fillStyle = 'rgba(20,22,26,.42)'; g.beginPath(); g.ellipse(-1, -48, 128 * (.82 + .18 * Math.abs(k)), 4.4, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(230,235,240,.25)'; g.beginPath(); g.ellipse(-1 + 40 * k, -48.6, 46, 1.5, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(20,22,26,.5)'; g.beginPath(); g.ellipse(142, -30, 3, 17 * (.5 + .5 * Math.abs(Math.cos(t * 60))), 0, 0, TAU); g.fill();
  g.restore();
}

/* jinete: tronco, cabeza y piernas de un juego de sprites (héroe o zombi) sentado; devuelve hombro y cuello */
function drawSeated(g, S, D, o) {
  const hipY = o.hipY, lean = o.lean, cl = Math.cos(lean), sl = Math.sin(lean);
  const sx = D.sh[0] * cl - D.sh[1] * sl, sy = hipY + D.sh[0] * sl + D.sh[1] * cl, nx = D.neck[0] * cl - D.neck[1] * sl, ny = hipY + D.neck[0] * sl + D.neck[1] * cl;
  if (o.backArm) o.backArm(sx + 3, sy + 1);
  leg(g, S.thighB, S.shinB, -2, hipY, o.t2 === undefined ? o.t1 : o.t2, o.k2 === undefined ? o.k1 : o.k2);
  leg(g, S.thigh, S.shin, 2, hipY, o.t1, o.k1);
  g.save(); g.translate(0, hipY); g.rotate(lean); g.drawImage(S.torso.c, -S.torso.px, -S.torso.py, S.torso.w, S.torso.h); g.restore();
  g.save(); g.translate(nx, ny); g.rotate(lean * .4 + (o.hd || 0)); g.scale(D.hs, D.hs); g.drawImage(S.head.c, -S.head.px, -S.head.py, S.head.w, S.head.h); if (o.hat) drawHat(g, { hat: o.hat }); g.restore();
  return [sx, sy, nx, ny];
}

/* chatarra que salta al reventar un vehículo */
function vsScrap() {
  return vsGet('scrap', () => [0, 1, 2, 3].map(i => centered(26, 20, 13, 10, g => {
    const r = RNG(40 + i); g.fillStyle = hgrad(g, -12, 12, [[0, '#2a2c31'], [.5, '#6a6f78'], [1, '#1b1c1f']]);
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, d = r.r(5, 11); g.lineTo(Math.cos(a) * d, Math.sin(a) * d * .7); } g.closePath(); g.fill(); edge(g, .6);
  }, 2)));
}
function wreck(e, o = {}) { // el vehículo revienta: fuego, humo, chatarra y ruedas sueltas
  const cx = e.x, cy = e.y - e.h * .5, R = o.R || 90;
  explode(cx, cy, R, o.dmg === undefined ? 5 : o.dmg);
  const sc = vsScrap(), n = o.n || 8;
  for (let i = 0; i < n; i++) gibs.push({ img: pick(sc), x: cx + rnd(-e.w, e.w) * .3, y: cy + rnd(-20, 10), vx: rnd(-420, 260) + (o.vx || 0), vy: rnd(-640, -220), rot: rnd(TAU), vr: rnd(-16, 16), sc: rnd(.8, 1.6), gy: GROUND + rnd(0, 40), bn: 0, small: true, life: 4 });
  for (let i = 0; i < (o.wheels || 2); i++) gibs.push({ img: vsWheel(o.wr || 17, 6), x: cx + rnd(-40, 40), y: e.y - 20, vx: rnd(-380, 300) + (o.vx || 0), vy: rnd(-560, -300), rot: 0, vr: rnd(-20, 20), sc: 1, gy: GROUND + rnd(4, 30), bn: -2, small: true, life: 5 });
  Snd.play('crash');
}
/* tripulante que sale despedido en trozos */
function goreAt(set, x, y, o = {}) { gore({ x, y, h: 112, sc: o.sc || 1, set }, Object.assign({ power: 1.3 }, o)); }

/* vestuario propio de cada ciudad (juegos de sprites de zombi con otra ropa) */
function castSet(id) {
  return _zcache['cast' + id] || (_zcache['cast' + id] = buildZombie(Object.assign({ seed: 1 }, {
    gendarme: { seed: 21, jacket: '#1a274a', trousers: '#111a33', tie: '#0b0b0d', hair: 0, skin: '#86956f', pin: '#c9a227' },
    chofer: { seed: 22, jacket: '#0f0f12', tie: '#0b0b0d', hair: 1, hairCol: '#101010', glasses: true, skin: '#7f8f84' },
    lord: { seed: 23, jacket: '#7a1420', jacket2: '#5a0e18', trousers: '#16161a', wig: true, jabot: true, hair: 0, skin: '#96a078', fat: true },
    beefeater: { seed: 24, jacket: '#a3121c', trousers: '#7a0d15', stripes: true, armor: true, hair: 0, skin: '#8b9a6d', bowtie: '#c9a227' },
    conspirador: { seed: 25, jacket: '#1b1714', trousers: '#12100e', tie: '#3a2a1a', hair: 2, hairCol: '#2a1c12', goatee: true, skin: '#8f9a78' },
    casaca: { seed: 26, jacket: '#a8161f', trousers: '#e6e0d0', sash: ['#f2f2f2'], tie: '#f2f2f2', hair: 3, hairCol: '#3a2a1a', skin: '#869274' },
    marine: { seed: 27, jacket: '#39422f', trousers: '#2c3325', tie: '#20261a', hair: 0, skin: '#7f8f84', glasses: true },
    ronin: { seed: 28, jacket: '#1b2440', jacket2: '#141a30', trousers: '#2a2a33', sash: ['#8a1020'], tie: '#8a1020', hair: 2, hairCol: '#0b0b0d', skin: '#8b9a6d' },
    ronin2: { seed: 29, jacket: '#3d1418', jacket2: '#2a0e11', trousers: '#18181c', sash: ['#c9a227'], tie: '#c9a227', hair: 2, hairCol: '#0b0b0d', skin: '#7f8f84' },
    ninja: { seed: 30, jacket: '#0e0e12', trousers: '#0b0b0e', tie: '#0e0e12', hair: 0, skin: '#7f8f84', visor: true },
    sumo: { seed: 31, jacket: '#9aa17f', jacket2: '#8b9370', trousers: '#16161a', tie: '#9aa17f', hair: 2, hairCol: '#0b0b0d', skin: '#96a078', fat: true, ss: 3 },
    oficinista: { seed: 32, jacket: '#e6e6e0', trousers: '#22242c', tie: '#22242c', hair: 1, hairCol: '#101010', glasses: true, skin: '#8b9a6d' },
    maestro: { seed: 33, jacket: '#e9e4d4', jacket2: '#d6d0bd', trousers: '#15151a', sash: ['#b3121d'], tie: '#b3121d', hair: 2, hairCol: '#d9d5c9', goatee: true, skin: '#869274', ss: 3 }
  }[id])));
}
