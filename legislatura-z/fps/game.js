'use strict';
/* LEGISLATURA Z 3D · juego: jugador, armas, enemigos, efectos y mundo */

const EYE = .68, PR = .24;
const DIFFS = [{ name: 'Fácil', lives: 7, hp: .8, sp: .9, cd: 1.3 }, { name: 'Normal', lives: 5, hp: 1, sp: 1, cd: 1 }, { name: 'Hardcore', lives: 3, hp: 1.25, sp: 1.12, cd: .8 }];
const W3 = [
  { name: 'LA RECORTADA', sub: 'escopeta recortada', max: Infinity, start: Infinity, cd: .62 },
  { name: 'LA MOCIÓN', sub: 'ametralladora rotativa', tip: 'Ráfaga continua: barre grupos a distancia', max: 400, start: 150, cd: .075 },
  { name: 'LA QUEMA', sub: 'lanzallamas', tip: 'Corto alcance: prende a todo el que se acerque', max: 300, start: 130, cd: .045 },
  { name: 'EL VETO', sub: 'lanzacohetes', tip: 'Revienta grupos. No lo dispares de cerca', max: 20, start: 6, cd: .9 },
  { name: 'EL DECRETAZO', sub: 'cañón de raíl', tip: 'Atraviesa a toda la fila', max: 15, start: 5, cd: 1.1 },
  { name: 'LA DISOLUCIÓN', sub: 'onda electromagnética', tip: 'Revienta a los rasos de alrededor y castiga a los grandes', max: 6, start: 3, cd: 1.3 },
  { name: 'LA KATANA', sub: 'tajo y esquiva', max: Infinity, start: Infinity, cd: .34 }
];
/* comportamientos base; cada ciudad les pone su aspecto */
const EK = {
  walker: { ai: 'melee', hp: 4, sp: 1.2, pts: 100 },
  runner: { ai: 'melee', hp: 2.5, sp: 2.6, pts: 150, zig: 1, size: .95 },
  shooter: { ai: 'ranged', hp: 3.5, sp: 1.1, pts: 200, shot: 'bla', ssp: 3.6, ssz: .34 },
  tank: { ai: 'charger', hp: 16, sp: 1, pts: 500, heavy: true, size: 1.14, r: .3 },
  ronin: { ai: 'melee', hp: 6, sp: 1.8, pts: 250, block: .4, wind: .55 },
  ninja: { ai: 'ranged', hp: 3, sp: 2.2, pts: 250, shot: 'star', ssp: 5.2, ssz: .2, tele: 1, size: .95 },
  torch: { ai: 'melee', hp: 3, sp: 2.3, pts: 200, size: .97 }
};

const G = { state: 'title', li: 0, diff: 1, t: 0, time: 0, kills: 0, score: 0, tKills: 0, tScore: 0, shake: 0, red: 0, white: 0, banner: null, toasts: [], boss: null, bossOn: false, bossDead: false, clearT: 0, overT: 0, cp: null, ms: {}, obj: null, best: 0, texFor: -1, ff: null, ffCell: -1, ffT: 0, hint: null, lock: false, touch: false, drops: [] };
const DF = () => DIFFS[G.diff];
let P = null, M = null, LD = null, doorAt = [];
const foes = [], shots = [], pshots = [], parts = [], picks = [], props = [], dls = [], circles = [];
let nextId = 1;

/* ---------- entrada: un stick que mueve y gira, y tres botones ---------- */
const Ctl = {
  sx: 0, sy: 0, fire: false, swapQ: false, turnQ: false, pauseQ: false, muteQ: false, look: 0, keys: new Set(), pad: { fire: 0, swap: 0, turn: 0 }, mx: 0, my: 0, strafe: 0, mouseFire: false,
  refresh() {
    let x = this.sx, y = this.sy, st = 0; const k = this.keys;
    if (k.has('ArrowLeft') || k.has('KeyA')) x = -1; if (k.has('ArrowRight') || k.has('KeyD')) x = 1;
    if (k.has('ArrowUp') || k.has('KeyW')) y = 1; if (k.has('ArrowDown') || k.has('KeyS')) y = -1;
    if (k.has('KeyQ')) st = -1; if (k.has('KeyE')) st = 1;
    this.mx = x; this.my = y; this.strafe = st;
    this.fire = this.pad.fire > 0 || this.mouseFire || k.has('Space') || k.has('KeyJ') || k.has('KeyX') || k.has('ControlLeft');
  },
  clear() { this.swapQ = this.turnQ = false; this.look = 0; }
};
addEventListener('keydown', e => {
  const c = e.code;
  if (e.target && /BUTTON|INPUT/.test(e.target.tagName) && (c === 'Space' || c === 'Enter')) return;
  if (/^(Arrow|Key[WASDQEJXKCLPM]|Space|ControlLeft|ShiftLeft|Tab|Escape)/.test(c)) e.preventDefault(); else return;
  if (e.repeat) return;
  Ctl.keys.add(c);
  if (c === 'KeyK' || c === 'KeyC' || c === 'Tab') Ctl.swapQ = true;
  else if (c === 'KeyL' || c === 'ShiftLeft') Ctl.turnQ = true;
  else if (c === 'KeyP' || c === 'Escape') Ctl.pauseQ = true;
  else if (c === 'KeyM') Ctl.muteQ = true;
}, true);
addEventListener('keyup', e => Ctl.keys.delete(e.code), true);
addEventListener('blur', () => Ctl.keys.clear());

function bindTouch(el) {
  const btns = [...el.querySelectorAll('[data-b]')], stick = el.querySelector('#stick'), knob = el.querySelector('#knob'), ptr = new Map();
  let sid = null, ox = 0, oy = 0;
  const hit = (x, y) => { let best = null, bd = 1e9; for (const b of btns) { const r = b.getBoundingClientRect(); if (!r.width) continue; const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) / (r.width / 2); if (d < 1.25 && d < bd) { bd = d; best = b; } } return best; };
  const press = (b, on) => { const k = b.dataset.b; Ctl.pad[k] = Math.max(0, Ctl.pad[k] + (on ? 1 : -1)); b.classList.toggle('on', Ctl.pad[k] > 0); if (on && k === 'swap') Ctl.swapQ = true; if (on && k === 'turn') Ctl.turnQ = true; };
  const R = () => Math.max(34, innerHeight * .15);
  const stickSet = (x, y) => { const r = R(); let dx = (x - ox) / r, dy = (y - oy) / r; const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; if (d > 1.5) { ox = x - dx * r * 1.5; oy = y - dy * r * 1.5; stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; } } const dz = .16; Ctl.sx = Math.abs(dx) < dz ? 0 : (dx - Math.sign(dx) * dz) / (1 - dz); Ctl.sy = Math.abs(dy) < dz ? 0 : -(dy - Math.sign(dy) * dz) / (1 - dz); knob.style.transform = `translate(${(dx * r).toFixed(1)}px,${(dy * r).toFixed(1)}px)`; };
  const stickEnd = () => { sid = null; Ctl.sx = Ctl.sy = 0; knob.style.transform = ''; stick.classList.remove('on'); stick.style.left = ''; stick.style.top = ''; };
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return; e.preventDefault(); G.touch = true;
    const b = hit(e.clientX, e.clientY);
    if (b) { press(b, true); ptr.set(e.pointerId, { b, x: e.clientX }); return; }
    if (sid === null && e.clientX < innerWidth * .5) { sid = e.pointerId; ox = e.clientX; oy = e.clientY; stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; stick.classList.add('on'); stickSet(ox, oy); return; }
    ptr.set(e.pointerId, { b: null, x: e.clientX });
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId === sid) { stickSet(e.clientX, e.clientY); return; }
    const p = ptr.get(e.pointerId); if (!p) return;
    Ctl.look += (e.clientX - p.x) / innerWidth * (p.b ? 2.2 : 3.4); p.x = e.clientX; // arrastrar a la derecha (también sobre DISPARAR) gira la vista
  });
  const up = e => { if (e.pointerId === sid) { stickEnd(); return; } const p = ptr.get(e.pointerId); if (p && p.b) press(p.b, false); ptr.delete(e.pointerId); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', e => e.preventDefault());
  Ctl.resetPad = () => { stickEnd(); for (const [, p] of ptr) if (p.b) press(p.b, false); ptr.clear(); for (const k in Ctl.pad) Ctl.pad[k] = 0; btns.forEach(b => b.classList.remove('on')); Ctl.mouseFire = false; };
  // ratón: clic captura el cursor; mover gira y el botón dispara
  const cvs = document.getElementById('c');
  el.addEventListener('mousedown', e => { if (G.state !== 'play') return; if (document.pointerLockElement !== cvs && cvs.requestPointerLock) { try { cvs.requestPointerLock(); } catch (er) { /* sin captura */ } } Ctl.mouseFire = true; });
  addEventListener('mouseup', () => { Ctl.mouseFire = false; });
  addEventListener('mousemove', e => { if (document.pointerLockElement === cvs) Ctl.look += e.movementX * .0026; });
}

/* ---------- utilidades del mundo ---------- */
const cellAt = (x, z) => (x < 0 || z < 0 || x >= M.w || z >= M.h) ? -1 : Math.floor(z) * M.w + Math.floor(x);
function solidCell(cx, cz) { if (cx < 0 || cz < 0 || cx >= M.w || cz >= M.h) return true; const i = cz * M.w + cx; return !!M.solid[i] || (M.door[i] && doorAt[i].open < .7); }
function solidAt(x, z) { return solidCell(Math.floor(x), Math.floor(z)); }
function hitsWall(x, z, r) {
  if (solidAt(x - r, z - r) || solidAt(x + r, z - r) || solidAt(x - r, z + r) || solidAt(x + r, z + r)) return true;
  for (const b of M.boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true;
  return false;
}
function moveBody(o, dx, dz, r) { let hit = false; if (!hitsWall(o.x + dx, o.z, r)) o.x += dx; else hit = true; if (!hitsWall(o.x, o.z + dz, r)) o.z += dz; else hit = true; return hit; }
function pushOut(o, r, vx = 0, vz = 0, dt = 0) { // saca al cuerpo de farolas, barriles y bancos, y lo hace resbalar alrededor para que no se enganche
  for (const c of circles) {
    if (c.dead) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), m = r + c.r; if (d >= m || d < 1e-4) continue;
    const k = (m - d) / d; if (!hitsWall(o.x + dx * k, o.z + dz * k, r)) { o.x += dx * k; o.z += dz * k; } else if (!hitsWall(o.x + dx * k, o.z, r)) o.x += dx * k; else if (!hitsWall(o.x, o.z + dz * k, r)) o.z += dz * k;
    const sp = Math.hypot(vx, vz); if (sp < .3 || !dt) continue;
    // el lado por el que se rodea se mantiene mientras dure el contacto: si se recalcula cada fotograma, entre un poste y una esquina se queda oscilando
    const tx = -dz / d, tz = dx / d, st = sp * dt * .85; let s = o.sc === c && G.t - o.sct < .4 ? o.ss : tx * vx + tz * vz >= 0 ? 1 : -1;
    if (hitsWall(o.x + tx * s * .2, o.z + tz * s * .2, r)) s = -s;
    o.sc = c; o.ss = s; o.sct = G.t;
    if (!hitsWall(o.x + tx * s * st, o.z + tz * s * st, r)) { o.x += tx * s * st; o.z += tz * s * st; }
  }
}
/* pilares y cajas: quien choca de frente resbala hacia el lado libre en vez de quedarse clavado */
function slideBoxes(o, r, vx, vz, dt) {
  const sp = Math.hypot(vx, vz); if (sp < .3) return;
  for (const b of M.boxes) {
    const e = r + .05; if (o.x < b.x0 - e || o.x > b.x1 + e || o.z < b.z0 - e || o.z > b.z1 + e) continue;
    const dx = o.x - (b.x0 + b.x1) / 2, dz = o.z - (b.z0 + b.z1) / 2; if (dx * vx + dz * vz >= 0) continue;
    const st = sp * dt * .8;
    if (Math.abs(dx) > Math.abs(dz)) { let s = Math.abs(vz) > .4 * sp ? Math.sign(vz) : dz >= 0 ? 1 : -1; if (hitsWall(o.x, o.z + s * st, r)) s = -s; if (!hitsWall(o.x, o.z + s * st, r)) o.z += s * st; }
    else { let s = Math.abs(vx) > .4 * sp ? Math.sign(vx) : dx >= 0 ? 1 : -1; if (hitsWall(o.x + s * st, o.z, r)) s = -s; if (!hitsWall(o.x + s * st, o.z, r)) o.x += s * st; }
  }
}
/* red de seguridad: si algo deja un cuerpo metido en un muro, vuelve hacia el centro de su celda */
function unstick(o, r) { for (let i = 0; i < 12 && hitsWall(o.x, o.z, r); i++) { const cx = Math.floor(o.x) + .5, cz = Math.floor(o.z) + .5; o.x += clamp(cx - o.x, -.03, .03); o.z += clamp(cz - o.z, -.03, .03); } }
const RH = { hit: false, x: 0, z: 0, nx: 0, nz: 0, door: false };
function castRay(x, z, dx, dz, max) {
  let cx = Math.floor(x), cz = Math.floor(z), d = max; const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tdx = Math.abs(1 / (dx || 1e-9)), tdz = Math.abs(1 / (dz || 1e-9));
  let tx = (dx > 0 ? cx + 1 - x : x - cx) * tdx, tz = (dz > 0 ? cz + 1 - z : z - cz) * tdz; RH.hit = false;
  for (let k = 0; k < 240; k++) {
    let t, side; if (tx < tz) { t = tx; tx += tdx; cx += sx; side = 0; } else { t = tz; tz += tdz; cz += sz; side = 1; }
    if (t > max) break;
    if (solidCell(cx, cz)) { d = t; RH.hit = true; RH.x = x + dx * t; RH.z = z + dz * t; RH.nx = side === 0 ? -sx : 0; RH.nz = side === 1 ? -sz : 0; RH.door = cx >= 0 && cz >= 0 && cx < M.w && cz < M.h && !!M.door[cz * M.w + cx]; break; }
  }
  for (const b of M.boxes) { // pilares y cajas
    if (b.y1 < .6) continue;
    const t1 = (b.x0 - x) / (dx || 1e-9), t2 = (b.x1 - x) / (dx || 1e-9), t3 = (b.z0 - z) / (dz || 1e-9), t4 = (b.z1 - z) / (dz || 1e-9);
    const tn = Math.max(Math.min(t1, t2), Math.min(t3, t4)), tf = Math.min(Math.max(t1, t2), Math.max(t3, t4));
    if (tn < tf && tn > 0 && tn < d) { d = tn; RH.hit = true; RH.x = x + dx * tn; RH.z = z + dz * tn; RH.door = true; }
  }
  return d;
}
function los(x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz); if (d < .05) return true; return castRay(x0, z0, dx / d, dz / d, d) >= d - .02; }
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

function flow() { // distancia en celdas hasta el jugador, para que los enemigos rodeen muros
  const w = M.w, n = w * M.h; if (!G.ff || G.ff.length !== n) G.ff = new Int16Array(n);
  const ff = G.ff; ff.fill(-1); const s = cellAt(P.x, P.z); if (s < 0) return; ff[s] = 0; const q = [s];
  for (let h = 0; h < q.length; h++) { const c = q[h], dc = ff[c]; if (dc > 70) continue; for (const o of [1, -1, w, -w]) { const j = c + o; if (j < 0 || j >= n || ff[j] >= 0 || M.solid[j]) continue; if (M.door[j] && doorAt[j].locked) continue; ff[j] = dc + 1; q.push(j); } }
}

/* ---------- mensajes ---------- */
function banner(txt, sub, t = 2.8) { G.banner = { txt, sub: sub || '', t, max: t }; }
function toast(txt, col = '#efe6d2') { G.toasts.push({ txt, col, t: 1.5 }); if (G.toasts.length > 4) G.toasts.shift(); }

/* ---------- efectos ---------- */
function part(o) { if (parts.length > 700) parts.splice(0, 60); parts.push(Object.assign({ x: 0, y: .5, z: 0, vx: 0, vy: 0, vz: 0, life: 1, max: 1, s: .2, f: 'drop', add: false, grav: 0, grow: 0, rot: 0, vr: 0, r: 1, g: 1, b: 1, a: 1, lit: false, bounce: 0, stain: 0 }, o)); return parts[parts.length - 1]; }
function dlight(x, y, z, r, c, t) { dls.push({ x, y, z, r, c, t, max: t, c0: c.slice() }); if (dls.length > 10) dls.shift(); }
function splatFloor(x, z, s) { if (solidAt(x, z)) return; R3.decalFloor(x, z, s, rnd(TAU), ART.F['splat' + rndi(0, 5)], rnd(.75, 1)); }
function gore(x, z, k = 1, dx = 0, dz = 0) { // sangre por todas partes: nube, trozos, charcos y paredes
  const n = Math.round(16 * k);
  for (let i = 0; i < n; i++) { const a = rnd(TAU), sp = rnd(.6, 3.2) * (.7 + k * .3); part({ x, y: rnd(.3, .8), z, vx: Math.cos(a) * sp + dx * 2, vz: Math.sin(a) * sp + dz * 2, vy: rnd(1, 4.4), life: 1.4, s: rnd(.05, .13), f: 'drop', grav: 9, lit: true, stain: .5 }); }
  for (let i = 0; i < Math.round(5 * k); i++) { const a = rnd(TAU), sp = rnd(.8, 3); part({ x, y: rnd(.3, .7), z, vx: Math.cos(a) * sp + dx * 2.5, vz: Math.sin(a) * sp + dz * 2.5, vy: rnd(2, 5), life: 7, s: rnd(.1, .2), f: 'meat' + rndi(0, 3), grav: 9, lit: true, bounce: .35, vr: rnd(-9, 9), stain: 1 }); }
  for (let i = 0; i < 4; i++) part({ x: x + rnd(-.15, .15), y: rnd(.3, .7), z: z + rnd(-.15, .15), vy: rnd(.2, .8), life: .5, s: rnd(.5, .9), f: 'mist', grow: 1.6, lit: true, a: .8 });
  splatFloor(x, z, rnd(.42, .62) * k);
  for (let i = 0; i < 4; i++) { const a = rnd(TAU), d = rnd(.3, 1.1); splatFloor(x + Math.cos(a) * d, z + Math.sin(a) * d, rnd(.14, .34)); }
  for (let i = 0; i < 6; i++) { const a = rnd(TAU), dxr = Math.cos(a), dzr = Math.sin(a), d = castRay(x, z, dxr, dzr, 1.7); if (RH.hit && !RH.door && d < 1.7) R3.decalWall(RH.x, rnd(.25, .95), RH.z, RH.nx, RH.nz, rnd(.22, .46) * (1.2 - d * .3), ART.F['splat' + rndi(0, 5)], rnd(.7, 1)); }
}
function puff(x, y, z, f = 'smoke', n = 3, s = .3) { for (let i = 0; i < n; i++) part({ x: x + rnd(-.08, .08), y: y + rnd(-.08, .08), z: z + rnd(-.08, .08), vy: rnd(.1, .5), vx: rnd(-.3, .3), vz: rnd(-.3, .3), life: rnd(.3, .6), s: s * rnd(.7, 1.2), f, grow: 1.2, lit: f === 'smoke', a: .7, add: f !== 'smoke' && f !== 'mist' }); }
function sparks(x, y, z, n = 5) { for (let i = 0; i < n; i++) part({ x, y, z, vx: rnd(-2, 2), vy: rnd(.5, 3), vz: rnd(-2, 2), life: rnd(.15, .35), s: rnd(.04, .08), f: 'spark', add: true, grav: 9 }); }
function boom(x, z, R, dmg, fromPlayer = true) {
  Snd.play('boom'); G.shake = Math.max(G.shake, .5 * clamp(1.6 - Math.hypot(x - P.x, z - P.z) / 8, .2, 1));
  dlight(x, .6, z, R * 3.2, [2.4, 1.5, .6], .35);
  for (let i = 0; i < 12; i++) { const a = rnd(TAU), d = rnd(R * .5); part({ x: x + Math.cos(a) * d, y: rnd(.2, .9), z: z + Math.sin(a) * d, vx: Math.cos(a) * rnd(.5, 2), vz: Math.sin(a) * rnd(.5, 2), vy: rnd(.3, 1.6), life: rnd(.3, .6), s: rnd(.6, 1.2), f: 'fire', add: true, grow: 1.5 }); }
  for (let i = 0; i < 7; i++) part({ x: x + rnd(-.4, .4), y: rnd(.4, 1), z: z + rnd(-.4, .4), vy: rnd(.5, 1.2), life: rnd(.8, 1.5), s: rnd(.7, 1.3), f: 'smoke', grow: .8, lit: true, a: .7 });
  sparks(x, .5, z, 12);
  if (!solidAt(x, z)) R3.decalFloor(x, z, R * .6, rnd(TAU), ART.F.shadow, .9);
  for (const e of foes) { if (e.dead) continue; const d = Math.hypot(e.x - x, e.z - z); if (d < R + e.r && (d < .6 || los(x, z, e.x, e.z))) hitFoe(e, dmg * clamp(1.25 - d / R, .3, 1), { x, z, boom: true }); }
  for (const p of props) if (p.barrel && !p.dead && Math.hypot(p.x - x, p.z - z) < R) { p.fuse = Math.min(p.fuse || 9, rnd(.12, .3)); }
  if (Math.hypot(P.x - x, P.z - z) < R * (fromPlayer ? .55 : .8)) hurt(x, z);
  if (MIS_ && MIS_.onBoom) MIS_.onBoom(x, z, R);
}

/* ---------- jugador ---------- */
function newPlayer(keep) {
  const own = keep ? keep.own.slice() : W3.map((w, i) => i === 0), ammo = W3.map((w, i) => !own[i] ? 0 : keep ? Math.max(keep.ammo[i], Math.min(w.start, w.max)) : w.start);
  return { x: 1, z: 1, a: 0, vx: 0, vz: 0, own, ammo, wi: 0, lives: DF().lives, inv: 0, cd: 0, kick: 0, flash: 0, bob: 0, keys: 0, dead: false, deadT: 0, turnT: 0, turnD: 0, swing: 0, combo: 0, comboT: 0, dashT: 0, dashCd: 0, low: 0, sway: 0, mount: null, heat: 0, hot: false, lockT: 0, step: 0, lockE: null };
}
function hurt(sx, sz) {
  const p = P; if (p.inv > 0 || p.dead || G.state !== 'play' || G.clearT > 0) return;
  if (p.dashT > 0) { toast('ESQUIVADO', '#8affa0'); return; }
  p.lives--; p.inv = 1.3; G.red = 1; G.shake = Math.max(G.shake, .6); Snd.play('hurt');
  if (sx !== undefined && !p.mount) { const dx = p.x - sx, dz = p.z - sz, d = Math.hypot(dx, dz) || 1; p.vx += dx / d * 3; p.vz += dz / d * 3; }
  if (p.lives <= 0) { p.dead = true; p.deadT = 0; Snd.play('die'); Snd.stopMusic(); G.overT = 2; if (G.bossOn) G.bossTries = (G.bossTries || 0) + 1; }
}
function giveWeapon(wi) {
  const p = P, W = W3[wi], had = p.own[wi]; p.own[wi] = true; p.ammo[wi] = Math.min(W.max, p.ammo[wi] + W.start);
  if (!had) { p.wi = wi; p.low = 1; banner(W.name, W.tip || W.sub, 3); Snd.play('weapon'); } else { toast('+ MUNICIÓN · ' + W.name, '#f2d21b'); Snd.play('ammo'); }
}
function giveAmmo(k = .35) { let any = false; for (let i = 1; i < 6; i++) if (P.own[i] && P.ammo[i] < W3[i].max) { P.ammo[i] = Math.min(W3[i].max, P.ammo[i] + Math.ceil(W3[i].max * k)); any = true; } toast(any ? '+ MUNICIÓN' : 'MUNICIÓN AL MÁXIMO', '#f2d21b'); Snd.play('ammo'); }
function swapWeapon() { const p = P; if (LD.katana) return; for (let k = 1; k <= 6; k++) { const i = (p.wi + k) % 6; if (p.own[i] && (p.ammo[i] > 0 || i === 0)) { if (i !== p.wi) { p.wi = i; p.low = 1; p.cd = Math.max(p.cd, .25); Snd.play('swap'); G.wflash = 1.6; } return; } } }

/* objetivo más alineado con la mira (apuntado asistido) */
function aimTarget(cone, range) {
  let best = null, bs = 1e9;
  for (const e of foes) {
    if (e.dead || !e.awake && !e.seen) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > range || d < .05) continue;
    const da = Math.abs(angDiff(Math.atan2(dz, dx), P.a)), lim = cone + Math.atan2(e.r * 1.2, d); if (da > lim) continue;
    if (!los(P.x, P.z, e.x, e.z)) continue;
    const s = da * 3 + d * .08; if (s < bs) { bs = s; best = e; }
  }
  return best;
}
/* rayo de bala: devuelve el enemigo alcanzado o null; deja chispa en el muro */
function shootRay(a, max, dmg, o = {}) {
  const dx = Math.cos(a), dz = Math.sin(a), wd = castRay(P.x, P.z, dx, dz, max), wh = RH.hit, wx = RH.x, wz = RH.z, wnx = RH.nx, wnz = RH.nz;
  let hitE = null, hd = wd; const all = [];
  for (const e of foes) { if (e.dead) continue; const ex = e.x - P.x, ez = e.z - P.z, al = ex * dx + ez * dz; if (al <= 0 || al > hd + (o.pierce ? 99 : 0)) continue; const pr = Math.abs(ex * dz - ez * dx); if (pr < e.r * 1.25 * (o.wide || 1) && al < wd) { if (o.pierce) all.push(e); else { hd = al; hitE = e; } } }
  for (const s of shots) { if (s.dead || !s.hp) continue; const ex = s.x - P.x, ez = s.z - P.z, al = ex * dx + ez * dz; if (al > 0 && al < hd && Math.abs(ex * dz - ez * dx) < s.size * .7) { s.dead = true; puff(s.x, s.y, s.z, 'smoke', 2, .25); } }
  for (const p of props) { if (!p.barrel || p.dead) continue; const ex = p.x - P.x, ez = p.z - P.z, al = ex * dx + ez * dz; if (al > 0 && al < hd && Math.abs(ex * dz - ez * dx) < .22) { hd = al; hitE = null; p.hp -= dmg; if (p.hp <= 0) p.fuse = Math.min(p.fuse || 9, .02); sparks(p.x, .4, p.z, 3); all.length = 0; if (!o.pierce) return null; } }
  if (o.pierce) { for (const e of all) hitFoe(e, dmg, { x: P.x, z: P.z, ax: dx, az: dz }); }
  else if (hitE) { const k = o.fall ? clamp(1.15 - hd / max, .25, 1) : 1; hitFoe(hitE, dmg * k, { x: P.x, z: P.z, ax: dx, az: dz }); }
  if ((!hitE || o.pierce) && wh && !o.quiet) { sparks(wx + wnx * .03, rnd(.3, .9), wz + wnz * .03, 2); if (Math.random() < .3) puff(wx + wnx * .05, rnd(.4, .8), wz + wnz * .05, 'smoke', 1, .16); }
  return o.pierce ? (all.length ? all[0] : null) : hitE;
}

function fireWeapon() {
  const p = P, wi = p.wi, W = W3[wi];
  if (p.ammo[wi] <= 0) { Snd.play('empty'); p.cd = .3; swapWeapon(); return; }
  if (W.max !== Infinity) p.ammo[wi]--;
  p.cd = W.cd; wakeNoise(wi === 2 ? 5 : 11);
  const tg = aimTarget(G.lock ? .05 : .1, wi === 0 ? 9 : 22), aim = tg ? Math.atan2(tg.z - p.z, tg.x - p.x) : p.a;
  const fx = Math.cos(p.a), fz = Math.sin(p.a);
  if (wi === 0) {
    Snd.play('shotgun'); p.kick = 1; p.flash = 1; G.shake = Math.max(G.shake, .25); dlight(p.x + fx * .4, .7, p.z + fz * .4, 5.5, [1.9, 1.4, .7], .09);
    for (let i = 0; i < 9; i++) shootRay(aim + rnd(-.13, .13), 9, 1.15, { fall: true, quiet: i > 2 });
  } else if (wi === 1) {
    Snd.play('mg'); p.kick = Math.min(1, p.kick + .35); p.flash = .8; dlight(p.x + fx * .4, .7, p.z + fz * .4, 4.5, [1.6, 1.2, .6], .06);
    shootRay(aim + rnd(-.035, .035), 22, 1.15);
  } else if (wi === 2) {
    Snd.flameOn(true); p.flash = .5; p.kick = Math.min(.4, p.kick + .1);
    for (let i = 0; i < 2; i++) { const a = p.a + rnd(-.2, .2), sp = rnd(4.5, 6.5); part({ x: p.x + fx * .35, y: EYE - .16, z: p.z + fz * .35, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: rnd(-.2, .5), life: rnd(.4, .6), s: .22, f: 'fire', add: true, grow: 3.2, wall: true }); }
    if (Math.random() < .3) dlight(p.x + fx * 1.5, .6, p.z + fz * 1.5, 5, [1.8, .9, .3], .12);
    for (const e of foes) { if (e.dead) continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d < 3.5 + e.r && Math.abs(angDiff(Math.atan2(dz, dx), p.a)) < .42 + .2 / Math.max(.4, d) && los(p.x, p.z, e.x, e.z)) { hitFoe(e, .55, { x: p.x, z: p.z, fire: true }); e.burn = 2.2; } }
    for (const q of props) if (q.barrel && !q.dead && Math.hypot(q.x - p.x, q.z - p.z) < 3 && Math.abs(angDiff(Math.atan2(q.z - p.z, q.x - p.x), p.a)) < .35) q.fuse = Math.min(q.fuse || 9, .5);
  } else if (wi === 3) {
    Snd.play('rocket'); p.kick = 1; p.flash = 1; G.shake = Math.max(G.shake, .3);
    pshots.push({ x: p.x + fx * .4, y: EYE - .12, z: p.z + fz * .4, vx: Math.cos(aim) * 10, vz: Math.sin(aim) * 10, life: 3, t: 0 });
  } else if (wi === 4) {
    Snd.play('rail'); p.kick = 1; p.flash = 1; G.shake = Math.max(G.shake, .4); dlight(p.x + fx, .7, p.z + fz, 7, [.6, 1.6, 2], .2);
    const d = castRay(p.x, p.z, Math.cos(aim), Math.sin(aim), 30);
    for (let t = .5; t < d; t += .3) part({ x: p.x + Math.cos(aim) * t, y: EYE - .14 + t * .004, z: p.z + Math.sin(aim) * t, life: .28 + t * .01, s: .16, f: 'plasma', add: true, grow: -.3 });
    if (RH.hit) { sparks(RH.x, .6, RH.z, 10); dlight(RH.x, .6, RH.z, 4, [.6, 1.6, 2], .25); }
    shootRay(aim, 30, 18, { pierce: true, wide: 1.5, quiet: true });
  } else if (wi === 5) {
    Snd.play('emp'); p.kick = .8; p.flash = 1; G.white = .7; G.shake = Math.max(G.shake, .5); dlight(p.x, .7, p.z, 9, [1.4, .9, 2.2], .4);
    part({ x: p.x, y: .06, z: p.z, life: .5, s: 1, f: 'ring', add: true, grow: 22, flat: true });
    for (const e of foes) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d > 6) continue; if (e.boss) hitFoe(e, e.mhp * .1, { x: p.x, z: p.z }); else if (e.K.heavy) { hitFoe(e, e.mhp * .6, { x: p.x, z: p.z }); e.st = 'stun'; e.t = 1.6; } else hitFoe(e, 999, { x: p.x, z: p.z, boom: true }); }
    for (const s of shots) if (Math.hypot(s.x - p.x, s.z - p.z) < 6) s.dead = true;
  }
}
function slash() { // katana: tajo en arco; el tercero seguido pega doble y cualquiera devuelve lo que venga volando
  const p = P; p.cd = W3[6].cd; p.swing = .001; p.combo = p.comboT > 0 ? p.combo % 3 + 1 : 1; p.comboT = .8; Snd.play('slash'); wakeNoise(5);
  const big = p.combo === 3, dmg = big ? 10 : 5; let hits = 0;
  for (const e of foes) {
    if (e.dead) continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d > 1.35 + e.r) continue; if (Math.abs(angDiff(Math.atan2(dz, dx), p.a)) > .85) continue;
    const back = e.awake && Math.abs(angDiff(Math.atan2(p.z - e.z, p.x - e.x), e.face || 0)) > 1.9, open = e.st === 'stun' || e.st === 'rec' || e.st === 'tired';
    if (e.K.block && !back && !open && e.st !== 'wind' && e.st !== 'strike' && Math.random() < e.K.block) { Snd.play('clang'); sparks(e.x - dx / d * .3, .7, e.z - dz / d * .3, 6); e.vx += dx / d * 1.5; e.vz += dz / d * 1.5; e.cd = Math.min(e.cd, .25); toast('BLOQUEADO', '#c8ccd2'); continue; }
    hitFoe(e, dmg * (back ? 2 : 1) * (open ? 1.5 : 1), { x: p.x, z: p.z, ax: dx / d, az: dz / d, cut: true }); hits++; if (back) toast('POR LA ESPALDA', '#f2d21b');
  }
  for (const s of shots) { if (s.dead || s.defl) continue; const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz); if (d < 1.5 && Math.abs(angDiff(Math.atan2(dz, dx), p.a)) < 1) { if (s.own && !s.own.dead) { const ex = s.own.x - s.x, ez = s.own.z - s.z, ed = Math.hypot(ex, ez) || 1, sp = Math.hypot(s.vx, s.vz) * 1.8; s.vx = ex / ed * sp; s.vz = ez / ed * sp; s.defl = true; s.life = 3; toast('DEVUELTO', '#8affa0'); } else s.dead = true; Snd.play('parry'); sparks(s.x, s.y, s.z, 6); } }
  if (hits) { G.shake = Math.max(G.shake, big ? .35 : .18); }
}

function updPlayer(dt) {
  const p = P;
  if (p.dead) { p.deadT += dt; return; }
  p.inv = Math.max(0, p.inv - dt); p.cd -= dt; p.kick = Math.max(0, p.kick - dt * 5); p.flash = Math.max(0, p.flash - dt * 9); p.low = Math.max(0, p.low - dt * 3.5); p.comboT -= dt; p.dashCd -= dt;
  if (p.swing > 0) { p.swing += dt * 4.2; if (p.swing >= 1) p.swing = 0; }
  // giro: stick, arrastre y giro rápido
  const tx = Ctl.mx, turn = Math.sign(tx) * tx * tx * 2.7 + tx * .5;
  p.a += turn * dt + Ctl.look;
  if (Ctl.turnQ && p.turnT <= 0) { p.turnT = .2; p.turnD = PI; Snd.play('whoosh'); }
  if (p.turnT > 0) { const k = Math.min(dt, p.turnT); p.a += p.turnD * k / .2; p.turnT -= dt; }
  // imán suave hacia el enemigo más cercano a la mira
  G.lock = document.pointerLockElement === document.getElementById('c');
  const tg = aimTarget(.3, 14); p.lockE = tg;
  if (tg && !G.lock && Math.abs(Ctl.look) < .002 && p.turnT <= 0) { const want = Math.atan2(tg.z - p.z, tg.x - p.x), d = angDiff(want, p.a), k = (tg.awake ? 1 : 0) * (1 - Math.min(1, Math.abs(tx) * 3)) * (Ctl.fire ? 2.6 : 1.3); p.a += clamp(d, -k * dt, k * dt); }
  p.a = (p.a + TAU * 4) % TAU;
  const fx = Math.cos(p.a), fz = Math.sin(p.a);
  if (p.mount) { p.vx = p.vz = 0; }
  else {
    // avance
    const fwd = Ctl.my * (Ctl.my > 0 ? 3.5 : 2.5), st = Ctl.strafe * 2.7;
    let wx = fx * fwd - fz * st, wz = fz * fwd + fx * st;
    if (p.dashT > 0) { p.dashT -= dt; wx = p.dx * 9.5; wz = p.dz * 9.5; if (Math.random() < .6) part({ x: p.x, y: .5, z: p.z, life: .25, s: .5, f: 'glow', add: true, a: .3 }); }
    const acc = 1 - Math.exp(-dt * 12); p.vx += (wx - p.vx) * acc; p.vz += (wz - p.vz) * acc;
    unstick(p, PR); if (moveBody(p, p.vx * dt, p.vz * dt, PR)) slideBoxes(p, PR, p.vx, p.vz, dt); pushOut(p, PR, p.vx, p.vz, dt);
    for (const e of foes) { if (e.dead || e.fly) continue; const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz), m = PR + e.r + .04; if (d < m && d > 1e-3 && p.dashT <= 0) { const k = (m - d) / d; if (!hitsWall(p.x + dx * k, p.z + dz * k, PR)) { p.x += dx * k; p.z += dz * k; } } }
    const sp = Math.hypot(p.vx, p.vz); p.bob += sp * dt * 2.6; p.sway += ((turn + Ctl.look / Math.max(dt, .001) * .3) * -.05 - p.sway) * Math.min(1, dt * 8);
    p.step -= sp * dt; if (p.step <= 0 && sp > .6) { p.step = 1.25; Snd.play('step'); }
  }
  // armas
  if (LD.katana && !p.mount) {
    if (Ctl.fire && p.cd <= 0) slash();
    if (Ctl.swapQ && p.dashCd <= 0) { const mv = Math.hypot(Ctl.mx, Ctl.my) > .2 && Ctl.my < -.3; p.dx = mv ? -fx : fx; p.dz = mv ? -fz : fz; p.dashT = .2; p.dashCd = .8; Snd.play('dash'); }
  } else if (p.mount) { if (MIS_ && MIS_.mounted) MIS_.mounted(dt); }
  else {
    if (Ctl.swapQ) swapWeapon();
    if (Ctl.fire && p.cd <= 0) fireWeapon();
    if (!(Ctl.fire && p.wi === 2 && p.ammo[2] > 0)) Snd.flameOn(false);
  }
}

/* ---------- enemigos ---------- */
function spawnFoe(k, x, z, o = {}) {
  const K = Object.assign({}, EK[LD.kinds && LD.kinds[k] ? LD.kinds[k].base || k : k] || EK.walker, LD.kinds && LD.kinds[k] || {}), hp = K.hp * DF().hp * (1 + G.li * .08);
  const e = Object.assign({ id: nextId++, k, K, x, z, hp, mhp: hp, st: 'sleep', t: rnd(1), ph: rnd(TAU), cd: rnd(.5, 1.5), awake: false, r: K.r || .24, size: K.size || 1, burn: 0, flash: 0, vx: 0, vz: 0, dead: false, face: rnd(TAU), zig: rnd(TAU), seen: false, reg: M.region[cellAt(x, z)] }, o);
  if (hitsWall(e.x, e.z, e.r + .02)) { const cx = Math.floor(x) + .5, cz = Math.floor(z) + .5; if (!hitsWall(cx, cz, e.r)) { e.x = cx; e.z = cz; } } // nacer pegado a un muro lo dejaba clavado
  foes.push(e); return e;
}
function wake(e, loud) { if (e.awake || e.dead) return; e.awake = true; e.st = 'chase'; e.t = 0; if (loud !== false && Math.random() < .5) Snd.play('groan'); }
function wakeNoise(R) { const reg = M.region[cellAt(P.x, P.z)]; for (const e of foes) if (!e.awake && !e.dead && !e.hold && (e.reg === reg || R > 8 && los(P.x, P.z, e.x, e.z)) && Math.hypot(e.x - P.x, e.z - P.z) < R) wake(e); }
function hitFoe(e, dmg, src = {}) {
  if (e.dead) return;
  if (e.onHit && e.onHit(e, dmg, src) === false) return;
  e.hp -= dmg; e.flash = .12; wake(e, false);
  const hx = e.x + (src.x !== undefined ? clamp(src.x - e.x, -1, 1) * e.r : 0), hz = e.z + (src.z !== undefined ? clamp(src.z - e.z, -1, 1) * e.r : 0);
  if (!src.fire || Math.random() < .2) { for (let i = 0; i < 3; i++) part({ x: hx, y: rnd(.4, .75) * e.size, z: hz, vx: rnd(-1, 1), vy: rnd(.5, 2.4), vz: rnd(-1, 1), life: .7, s: rnd(.04, .1), f: 'drop', grav: 9, lit: true, stain: .25 }); Snd.play('hit'); }
  if (src.ax !== undefined && !e.K.heavy && !e.boss) { e.vx += src.ax * 1.6; e.vz += src.az * 1.6; }
  if (e.hp <= 0) { killFoe(e, src); return; }
  if (!e.K.heavy && !e.boss && e.st !== 'strike' && dmg >= 1 && Math.random() < .7) { e.st = 'pain'; e.t = .16; }
}
function killFoe(e, src = {}) {
  if (e.dead) return; e.dead = true; e.hp = 0;
  const dx = src.x !== undefined ? e.x - src.x : 0, dz = src.z !== undefined ? e.z - src.z : 0, d = Math.hypot(dx, dz) || 1;
  if (e.fly) { boom(e.x, e.z, 1.6, 0, true); } else { gore(e.x, e.z, e.boss ? 2.4 : e.K.heavy ? 1.6 : 1, dx / d * .6, dz / d * .6); Snd.play('splat'); }
  if (Math.hypot(e.x - P.x, e.z - P.z) < 1.5) G.drops.push({ x: rnd(.1, .9), y: rnd(.1, .7), s: rnd(.02, .05), t: rnd(2, 3.5) }, { x: rnd(.1, .9), y: rnd(.1, .7), s: rnd(.015, .035), t: rnd(2, 3) });
  if (e.prop) return;
  G.kills++; G.score += e.K.pts || 100; if (!e.noSnap) G.deadIds.add(e.sid);
  if (!e.boss && !e.noDrop) { const r = Math.random(); if (r < (LD.katana ? .12 : .05) && P.lives < 6) addPick('life', e.x, e.z); else if (r < .2 && !LD.katana) addPick('ammo', e.x, e.z); }
  if (MIS_ && MIS_.onKill) MIS_.onKill(e);
  if (e.boss) bossDown(e);
}
function foeShot(e, o = {}) {
  const K = e.K, a = o.a !== undefined ? o.a : Math.atan2(P.z - e.z, P.x - e.x), sp = (o.sp || K.ssp || 3.6) * DF().sp;
  shots.push({ x: e.x + Math.cos(a) * .3, y: o.y || .62 * e.size, z: e.z + Math.sin(a) * .3, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, f: o.f || K.shot || 'paper', size: o.size || K.ssz || .3, spin: o.spin === undefined ? rnd(-8, 8) : o.spin, rot: 0, life: 6, own: e, hp: o.hp === undefined ? 1 : o.hp, add: !!o.add, glow: o.glow, dead: false, defl: false });
}
function steer(e, tx, tz, sp, dt) {
  const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz); if (d < .02) return false;
  e.face = Math.atan2(dz, dx); const hit = moveBody(e, dx / d * sp * dt, dz / d * sp * dt, e.r); if (hit) slideBoxes(e, e.r, dx / d * sp, dz / d * sp, dt); return hit;
}
function chase(e, sp, dt) { // directo si hay línea de visión; si no, por el campo de distancias
  const d = Math.hypot(P.x - e.x, P.z - e.z);
  if (d < 9 && los(e.x, e.z, P.x, P.z)) { let tx = P.x, tz = P.z; if (e.K.zig && d > 1.6) { e.zig += dt * 5; const px = -(P.z - e.z) / d, pz = (P.x - e.x) / d, k = Math.sin(e.zig) * .9; tx += px * k; tz += pz * k; } steer(e, tx, tz, sp, dt); return; }
  const w = M.w, c = cellAt(e.x, e.z), ff = G.ff; if (c < 0 || !ff) return;
  let best = -1, bd = ff[c] < 0 ? 999 : ff[c];
  for (const o of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) { const j = c + o; if (j < 0 || j >= ff.length || ff[j] < 0) continue; if (Math.abs(o) !== 1 && Math.abs(o) !== w) { const ox = o === w + 1 || o === -w + 1 ? 1 : -1, oz = o > 0 ? w : -w; if (ff[c + ox] < 0 || ff[c + oz] < 0) continue; } if (ff[j] < bd) { bd = ff[j]; best = j; } }
  if (best >= 0) steer(e, best % w + .5, Math.floor(best / w) + .5, sp, dt);
}
function updFoe(e, dt) {
  const K = e.K, p = P; e.flash = Math.max(0, e.flash - dt); e.t -= dt; e.cd -= dt;
  if (e.burn > 0) { e.burn -= dt; if (Math.random() < dt * 14) part({ x: e.x + rnd(-.12, .12), y: rnd(.2, .8) * e.size, z: e.z + rnd(-.12, .12), vy: rnd(.5, 1.4), life: .4, s: .3, f: 'fire', add: true, grow: 1 }); e.hp -= dt * 2.2; if (e.hp <= 0) { killFoe(e, {}); return; } }
  if (Math.abs(e.vx) + Math.abs(e.vz) > .01) { moveBody(e, e.vx * dt, e.vz * dt, e.r); const k = Math.exp(-dt * 7); e.vx *= k; e.vz *= k; }
  const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
  if (!e.awake) {
    e.ph += dt * .8;
    if (e.hold) return;
    if (d < 2.2 || (d < 9 && e.reg === M.region[cellAt(p.x, p.z)] && (d < 5 || los(e.x, e.z, p.x, p.z)))) { e.seen = true; if (d < 6.5 || e.reg === M.region[cellAt(p.x, p.z)]) wake(e); }
    return;
  }
  if (p.dead) { e.ph += dt * 2; return; }
  if (e.upd) { e.upd(e, dt, d); return; }
  const sp = K.sp * DF().sp * (e.burn > 0 ? 1.25 : 1);
  if (e.st === 'pain' || e.st === 'stun' || e.st === 'tired') { if (e.t <= 0) e.st = 'chase'; return; }
  if (e.st === 'wind') { e.face = Math.atan2(dz, dx); if (e.t <= 0) { e.st = 'strike'; e.t = .22; if (K.ai === 'ranged' || e.ranged) { foeShot(e); Snd.play(K.shot === 'bla' ? 'bla' : 'throw'); } else { Snd.play('whoosh'); if (d < (K.reach || .95) + e.r && los(e.x, e.z, p.x, p.z)) hurt(e.x, e.z); } } return; }
  if (e.st === 'strike') { if (e.t <= 0) { e.st = 'rec'; e.t = (K.ai === 'ranged' ? .35 : .45) * DF().cd; } return; }
  if (e.st === 'rec') { if (e.t <= 0) e.st = 'chase'; return; }
  if (e.st === 'tele') { if (e.t <= 0) { e.st = 'chase'; e.cd = rnd(.5, 1); } return; }
  if (e.st === 'charge') {
    const hit = moveBody(e, e.cx * 6.8 * dt, e.cz * 6.8 * dt, e.r); e.ph += dt * 22;
    if (d < .62 + e.r) { hurt(e.x, e.z); e.st = 'rec'; e.t = .7; return; }
    if (hit) { e.st = 'stun'; e.t = 1.5; G.shake = Math.max(G.shake, .4); Snd.play('crash'); puff(e.x, .5, e.z, 'smoke', 4, .5); return; }
    if (e.t <= 0) { e.st = 'tired'; e.t = .9; } return;
  }
  if (e.st === 'tele2') { e.face = Math.atan2(dz, dx); if (Math.random() < dt * 30) part({ x: e.x + rnd(-.2, .2), y: .05, z: e.z + rnd(-.2, .2), life: .3, s: .2, f: 'spark', add: true, vy: 1 }); if (e.t <= 0) { e.st = 'charge'; e.t = 1.15; e.cx = dx / d; e.cz = dz / d; Snd.play('roar'); } return; }
  // persecución
  e.ph += dt * sp * 4.4;
  const see = d < 10 && los(e.x, e.z, p.x, p.z);
  if (K.ai === 'ranged') {
    if (K.tele && e.cd <= 0 && d < 2.2 && Math.random() < .6) { // bomba de humo: reaparece más lejos
      for (let k = 0; k < 12; k++) { const a = rnd(TAU), r = rnd(3, 5), nx = p.x + Math.cos(a) * r, nz = p.z + Math.sin(a) * r; if (!hitsWall(nx, nz, e.r + .05) && los(nx, nz, p.x, p.z)) { puff(e.x, .5, e.z, 'smoke', 5, .6); e.x = nx; e.z = nz; puff(nx, .5, nz, 'smoke', 5, .6); Snd.play('whoosh'); e.st = 'tele'; e.t = .35; return; } }
    }
    if (see && d < 8.5 && e.cd <= 0) { e.st = 'wind'; e.t = .5 * DF().cd; e.cd = rnd(2, 3.2) * DF().cd; return; }
    if (!see || d > 5.5) chase(e, sp, dt); else if (d < 2.6) steer(e, e.x - dx, e.z - dz, sp * .7, dt); else e.face = Math.atan2(dz, dx);
    return;
  }
  if (K.ai === 'charger' && see && d > 2.4 && d < 7.5 && e.cd <= 0) { e.st = 'tele2'; e.t = .75 * DF().cd; e.cd = rnd(4, 6); Snd.play('stomp'); return; }
  const reach = (K.reach || .95) + e.r - .2;
  if (d < reach && see) { if (e.cd <= 0) { e.st = 'wind'; e.t = (K.wind || .42) * DF().cd; e.cd = .5; } e.face = Math.atan2(dz, dx); return; }
  if (d > .5 + e.r) chase(e, sp, dt);
}
function separate() { // que no se apilen
  for (let i = 0; i < foes.length; i++) { const a = foes[i]; if (a.dead || !a.awake || a.fly) continue; for (let j = i + 1; j < foes.length; j++) { const b = foes[j]; if (b.dead || !b.awake || b.fly) continue; const dx = b.x - a.x, dz = b.z - a.z, m = a.r + b.r; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz); if (d < m && d > 1e-3) { const k = (m - d) / d * .5, ax = dx * k, az = dz * k; if (!hitsWall(a.x - ax, a.z - az, a.r)) { a.x -= ax; a.z -= az; } if (!hitsWall(b.x + ax, b.z + az, b.r)) { b.x += ax; b.z += az; } } } }
}

/* ---------- objetos ---------- */
function addPick(kind, x, z, o = {}) { const k = Object.assign({ kind, x, z, t: rnd(TAU), dead: false, sid: o.sid || 0 }, o); picks.push(k); return k; }
function updPicks(dt) {
  for (const k of picks) {
    if (k.dead) continue; k.t += dt;
    if (Math.hypot(k.x - P.x, k.z - P.z) > .6 || P.dead) continue;
    if (k.kind === 'life') { if (P.lives >= 9) continue; P.lives++; Snd.play('pick'); toast('+1 VIDA', '#ff6a6a'); }
    else if (k.kind === 'ammo') giveAmmo();
    else if (k.kind === 'wp') giveWeapon(k.wi);
    else if (k.kind === 'key') { P.keys++; Snd.play('pick'); banner('ACTA DE DIPUTADO', 'Abre la puerta precintada', 2.4); }
    k.dead = true; if (k.sid) G.tookIds.add(k.sid);
  }
}
function updDoors(dt) {
  for (const d of M.doors) {
    const cx = d.x + .5, cz = d.z + .5, pd = Math.hypot(P.x - cx, P.z - cz);
    let near = pd < 1.5;
    if (d.locked) { if (near && d.kind === '=' && P.keys > 0 && !d.boss) { d.locked = false; G.ffCell = -1; Snd.play('door'); toast('PUERTA ABIERTA', '#8affa0'); G.doorIds.add(d.i); } else if (near && pd < 1.15 && !d.msgT) { d.msgT = 3; toast(d.boss ? 'CERRADA HASTA QUE CAIGA EL JEFE' : d.kind === '=' ? 'PRECINTADA: BUSCA EL ACTA' : (LD.gateMsg || 'CERRADA'), '#ff8a6a'); Snd.play('empty'); } if (d.msgT) d.msgT = Math.max(0, d.msgT - dt); near = false; }
    else if (!near) for (const e of foes) if (!e.dead && e.awake && Math.abs(e.x - cx) < 1.3 && Math.abs(e.z - cz) < 1.3) { near = true; break; }
    if (near || d.stay) d.hold = 1.6; else d.hold -= dt;
    const want = d.hold > 0 && !d.locked ? 1 : 0;
    if (want !== d.want) { d.want = want; if (pd < 9) Snd.play('door'); }
    d.open = approach(d.open, want, dt * 2.4);
  }
}
function updShots(dt) {
  for (const s of shots) {
    if (s.dead) continue; s.life -= dt; s.rot += s.spin * dt; s.x += s.vx * dt; s.z += s.vz * dt;
    if (s.life <= 0 || solidAt(s.x, s.z)) { s.dead = true; puff(s.x, s.y, s.z, 'smoke', 2, .2); continue; }
    if (s.defl) { for (const e of foes) if (!e.dead && Math.hypot(e.x - s.x, e.z - s.z) < e.r + .25) { hitFoe(e, e.boss ? 24 : 12, { x: s.x - s.vx, z: s.z - s.vz }); s.dead = true; if (e.boss && e.onDefl) e.onDefl(e); break; } continue; }
    if (Math.hypot(s.x - P.x, s.z - P.z) < PR + s.size * .35) { s.dead = true; if (P.mount && Math.abs(angDiff(Math.atan2(-s.vz, -s.vx), P.a)) < 1.35) { Snd.play('clank'); sparks(s.x, s.y, s.z, 6); G.shake = Math.max(G.shake, .15); } else hurt(s.x - s.vx, s.z - s.vz); } // el escudo de la torreta para lo que venga de frente
  }
  for (const s of pshots) {
    if (s.dead) continue; s.life -= dt; s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt;
    if (Math.random() < .8) part({ x: s.x, y: s.y, z: s.z, life: .4, s: .2, f: 'smoke', grow: 1.4, lit: true, a: .6 }); part({ x: s.x, y: s.y, z: s.z, life: .12, s: .3, f: 'fire', add: true });
    let hit = s.life <= 0 || solidAt(s.x, s.z);
    for (const e of foes) if (!e.dead && Math.hypot(e.x - s.x, e.z - s.z) < e.r + .15) hit = true;
    for (const b of M.boxes) if (s.x > b.x0 && s.x < b.x1 && s.z > b.z0 && s.z < b.z1) hit = true;
    if (hit) { s.dead = true; boom(s.x - s.vx * dt, s.z - s.vz * dt, 1.9, 15, true); }
  }
}
function updParts(dt) {
  for (const q of parts) {
    q.life -= dt; if (q.life <= 0) continue;
    q.vy -= q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.s = Math.max(.01, q.s + q.grow * dt * (q.flat ? 1 : q.s)); q.rot += q.vr * dt;
    if (q.grav && q.y < .03) {
      if (q.stain && Math.random() < q.stain && !solidAt(q.x, q.z)) R3.decalFloor(q.x, q.z, q.bounce ? rnd(.1, .2) : rnd(.05, .13), rnd(TAU), ART.F['splat' + rndi(0, 5)], .9);
      if (q.bounce && Math.abs(q.vy) > 1) { q.y = .03; q.vy = -q.vy * q.bounce; q.vx *= .6; q.vz *= .6; q.vr *= .5; q.stain *= .5; } else if (q.bounce) { q.y = .03; q.vy = 0; q.vx = q.vz = 0; q.vr = 0; q.grav = 0; } else q.life = 0;
    }
    if ((q.grav || q.wall) && solidAt(q.x, q.z)) { if (q.stain && !q.bounce) q.life = 0; else { q.x -= q.vx * dt; q.z -= q.vz * dt; q.vx *= -.3; q.vz *= -.3; if (q.wall) q.life = Math.min(q.life, .12); } }
  }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
  for (let i = dls.length - 1; i >= 0; i--) { const l = dls[i]; l.t -= dt; if (l.t <= 0) { dls.splice(i, 1); continue; } const k = l.t / l.max; l.c[0] = l.c0[0] * k; l.c[1] = l.c0[1] * k; l.c[2] = l.c0[2] * k; }
}
function updProps(dt) {
  for (const p of props) { if (p.dead) continue; if (p.fuse !== undefined && p.fuse < 9) { p.fuse -= dt; if (p.fuse <= 0) { p.dead = true; if (p.c) p.c.dead = true; boom(p.x, p.z, 2.1, 14, true); } } }
}

/* ---------- jefe genérico: patrones por nombre ---------- */
function spawnBoss() {
  const B = LD.boss, t = M.things.find(q => q.kind === 'boss');
  const e = spawnFoe('boss', t.x, t.z, { boss: true, K: Object.assign({ ai: 'boss', pts: 5000, heavy: true, sp: B.sp || 1.3 }, B), size: B.size || 2.1, r: B.r || .5, pat: 0, pt: 2, fly: !!B.fly, noSnap: true });
  e.hp = e.mhp = B.hp * DF().hp * Math.max(.55, 1 - .15 * (G.bossTries || 0)); e.awake = true; e.st = 'chase'; e.upd = updBoss; // cada caída ante el jefe lo ablanda un poco
  G.boss = e; G.bossOn = true; banner(B.name, 'JEFE DE ' + LD.city.toUpperCase(), 3); Snd.play('roar'); Snd.music(LD.song, true);
  if (MIS_ && MIS_.bossInit) MIS_.bossInit(e);
  return e;
}
function mark(x, z, R, t, o = {}) { props.push({ mark: true, x, z, R, t, max: t, o, dead: false }); }
function updMarks(dt) {
  for (const m of props) { if (!m.mark || m.dead) continue; m.t -= dt; if (m.t <= 0) { m.dead = true; if (m.o.fn) m.o.fn(m); else boom(m.x, m.z, m.R * 1.25, 0, false); } }
}
function updBoss(e, dt, d) {
  const B = e.K, p = P, dx = p.x - e.x, dz = p.z - e.z; e.pt -= dt; e.ph += dt * 3;
  const rage = e.hp < e.mhp * .5 ? 1 : 0, cdK = DF().cd * (rage ? .75 : 1);
  if (e.st === 'stun') { if (e.t <= 0) e.st = 'chase'; return; }
  if (e.st === 'wind') { e.face = Math.atan2(dz, dx); if (e.t <= 0) { e.st = 'strike'; e.t = .35; bossAct(e, e.cur, d, rage); } return; }
  if (e.st === 'strike') { if (e.t <= 0) { e.st = 'chase'; } return; }
  if (e.st === 'charge') { const hit = moveBody(e, e.cx * 7.5 * dt, e.cz * 7.5 * dt, e.r); if (d < e.r + .5) { hurt(e.x, e.z); e.st = 'chase'; e.pt = 1; return; } if (hit || e.t <= 0) { if (hit) { G.shake = .6; Snd.play('crash'); e.st = 'stun'; e.t = 2; toast('¡AHORA!', '#8affa0'); } else e.st = 'chase'; } return; }
  // moverse: los que vuelan orbitan, los demás acosan
  const sp = B.sp * DF().sp * (rage ? 1.2 : 1);
  if (e.fly) { e.orb = (e.orb || 0) + dt * .5 * (rage ? 1.4 : 1); const c = e.home, tx = c.x + Math.cos(e.orb) * c.r, tz = c.z + Math.sin(e.orb * 1.3) * c.r * .6; steer(e, tx, tz, sp * 1.6, dt); }
  else if (d > (B.keep || 2.6)) chase(e, sp, dt); else if (d < 1.3 && e.cd <= 0 && !B.noTouch) { e.cd = 1.4 * cdK; hurt(e.x, e.z); Snd.play('whoosh'); }
  e.face = Math.atan2(dz, dx);
  if (e.pt <= 0) { e.cur = B.pats[e.pat++ % B.pats.length]; e.st = 'wind'; e.t = (e.cur === 'charge' ? .9 : .6) * cdK; e.pt = (B.gap || 2.4) * cdK; if (e.cur === 'charge') Snd.play('stomp'); if (LD.shout && Math.random() < .5) toast('«' + pick(LD.shout) + '»', '#ffd27a'); }
}
function bossAct(e, a, d, rage) {
  const B = e.K, p = P, base = Math.atan2(p.z - e.z, p.x - e.x);
  if (a === 'fan') { const n = rage ? 7 : 5; for (let i = 0; i < n; i++) foeShot(e, { a: base + (i - (n - 1) / 2) * .2, f: B.shot || 'coin', sp: 4.2, size: .3, y: e.fly ? .9 : .9 }); Snd.play('throw'); }
  else if (a === 'burst') { for (let i = 0; i < (rage ? 5 : 3); i++) setTimeout3(i * .16, () => { if (!e.dead) { foeShot(e, { a: Math.atan2(P.z - e.z, P.x - e.x) + rnd(-.06, .06), f: B.shot || 'bottle', sp: B.bsp || 4.6, size: .32, y: .9 }); Snd.play('throw'); } }); }
  else if (a === 'orbs') { for (let i = 0; i < (rage ? 4 : 3); i++) setTimeout3(i * .3, () => { if (!e.dead) { foeShot(e, { a: Math.atan2(P.z - e.z, P.x - e.x) + rnd(-.1, .1), f: 'plasma', sp: 3.4, size: .5, y: .7, add: true, spin: 0, hp: 0, glow: [.5, 1.4, 1.8] }); Snd.play('zap'); } }); }
  else if (a === 'summon') { const n = (rage ? 3 : 2), ks = B.minions || ['walker']; let k = 0; for (const t of M.things) { if (t.kind !== 'bspawn' || k >= n) continue; if (Math.hypot(t.x - p.x, t.z - p.z) < 2) continue; const m = spawnFoe(pick(ks), t.x, t.z, { noDrop: Math.random() < .6, noSnap: true }); wake(m, false); puff(t.x, .5, t.z, 'smoke', 6, .7); k++; } Snd.play('groan'); }
  else if (a === 'marks') { const n = rage ? 6 : 4; for (let i = 0; i < n; i++) { const a2 = rnd(TAU), r = i === 0 ? 0 : rnd(.8, 2.6); mark(p.x + Math.cos(a2) * r, p.z + Math.sin(a2) * r, .85, 1.15 + i * .12); } Snd.play(B.markSnd || 'bell'); G.shake = Math.max(G.shake, .3); }
  else if (a === 'line') { const n = 7; for (let i = 1; i <= n; i++) mark(e.x + Math.cos(base) * i * 1.1, e.z + Math.sin(base) * i * 1.1, .6, .95 + i * .1); Snd.play('zap'); }
  else if (a === 'ring') { mark(e.x, e.z, 1.75, .95); Snd.play('stomp'); G.shake = Math.max(G.shake, .3); }
  else if (a === 'charge') { e.st = 'charge'; e.t = 1.3; e.cx = Math.cos(base); e.cz = Math.sin(base); Snd.play('roar'); }
}
const timers = [];
function setTimeout3(t, fn) { timers.push({ t, fn }); }
function bossDown(e) {
  G.bossDead = true; G.bossOn = false; G.clearT = 3.2; Snd.stopMusic(); Snd.play('boom'); G.white = 1; G.shake = 1;
  for (const f of foes) if (!f.dead && f !== e) { f.dead = true; gore(f.x, f.z, 1); }
  for (const s of shots) s.dead = true;
  for (let i = 0; i < 5; i++) setTimeout3(i * .3, () => { const a = rnd(TAU); gore(e.x + Math.cos(a) * .6, e.z + Math.sin(a) * .6, 1.3); Snd.play('splat'); });
  for (const d of M.doors) if (d.boss) { d.boss = false; d.locked = false; }
}

/* ---------- nivel ---------- */
let MIS_ = null;
function buildSprites() {
  ART.reset(); ART.common();
  const K = LD.kinds || {};
  for (const k in K) if (K[k].look) ART.foeSet(k, K[k].look);
  const B = LD.boss;
  if (B.look === 'heli') { ART.full('boss_a', g => ART.heli(g, 0)); ART.full('boss_b', g => ART.heli(g, 1)); ART.F.boss_w = ART.F.boss_a; ART.F.boss_s = ART.F.boss_b; ART.F.boss_h = ART.F.boss_a; }
  else if (B.look === 'mecha') { ART.full('boss_a', g => ART.mecha(g, { step: 1 })); ART.full('boss_b', g => ART.mecha(g, { step: -1 })); ART.full('boss_w', g => ART.mecha(g, { arms: 'up', open: 1 })); ART.full('boss_s', g => ART.mecha(g, { open: 1 })); ART.F.boss_h = ART.F.boss_a; }
  else ART.foeSet('boss', B.look);
  const pr = LD.props || {};
  ART.tall('lamp', (g, w, h) => ART.PROP[pr.lamp || 'lamp'](g, w, h, pr.lampO || {}));
  ART.tall('tree', (g, w, h) => ART.PROP[pr.tree || 'tree'](g, w, h, {}));
  ART.tall('flag', (g, w, h) => ART.PROP.flag(g, w, h, {}));
  for (const n of ['cannon', 'turret', 'desk', 'bench', 'keg', 'bomb']) ART.cell(n, 2, ART.ITEMS[n]);
  R3.loadSprites(ART.layers);
}
function clearWorld() { foes.length = shots.length = pshots.length = parts.length = picks.length = props.length = dls.length = circles.length = timers.length = 0; G.toasts.length = 0; G.drops.length = 0; G.banner = null; G.boss = null; G.bossOn = false; G.bossDead = false; G.clearT = 0; G.overT = 0; G.red = 0; G.white = 0; G.shake = 0; G.ffCell = -1; G.obj = null; }
function startLevel(i, o = {}) {
  const cp = o.cp || null, keep = o.keep || null;
  G.li = i; LD = LV3[i]; clearWorld(); nextId = 1;
  M = compileLevel(LD); doorAt = []; for (const d of M.doors) doorAt[d.i] = d;
  if (G.texFor !== i) { R3.loadWorld(M.names.map((k, j) => TX.make(LD.tex[k], 100 + j * 17 + i * 1000))); R3.loadSky(TX.sky(LD.sky, 7 + i)); buildSprites(); G.texFor = i; }
  R3.setMap(M);
  P = newPlayer(keep); if (LD.katana) { P.wi = 6; P.own[6] = true; P.ammo[6] = Infinity; }
  P.x = LD.start.x; P.z = LD.start.z; P.a = LD.start.a;
  G.deadIds = new Set(cp ? cp.dead : []); G.tookIds = new Set(cp ? cp.took : []); G.doorIds = new Set(cp ? cp.doors : []); G.ms = cp ? JSON.parse(JSON.stringify(cp.ms)) : {};
  if (!cp) { G.kills = 0; G.score = 0; G.time = 0; G.bossTries = 0; G.lvKeep = keep ? { own: keep.own.slice(), ammo: keep.ammo.slice() } : null; }
  let sid = 0;
  for (const t of M.things) {
    sid++;
    if (t.kind === 'foe') { if (!G.deadIds.has(sid)) spawnFoe(t.k, t.x, t.z, { sid, hold: !!t.hold, tag: t.tag }); }
    else if (t.kind === 'life' || t.kind === 'ammo' || t.kind === 'key' || t.kind === 'wp') { if (!G.tookIds.has(sid) && !(LD.katana && (t.kind === 'ammo' || t.kind === 'wp'))) addPick(t.kind, t.x, t.z, { sid, wi: t.wi }); }
    else if (t.kind === 'lamp') { props.push({ f: 'lamp', x: t.x, z: t.z, h: 1.78, w: .58, glowY: 1.6, lit: true }); }
    else if (t.kind === 'ceil') { const C = M.cell[cellAt(t.x, t.z)]; props.push({ f: 'glow', x: t.x, z: t.z, y: (C ? C.h : 1.3) - .2, h: .5, w: .5, add: true, col: t.c || LD.ceil.c }); }
    else if (t.kind === 'tree') { if (!t.flush) circles.push({ x: t.x, z: t.z, r: .14 }); props.push({ f: 'tree', x: t.x, z: t.z, h: 2.5, w: .8 }); }
    else if (t.kind === 'barrel') { const c = { x: t.x, z: t.z, r: .2 }; circles.push(c); props.push({ f: 'barrel', x: t.x, z: t.z, h: .62, w: .62, barrel: true, hp: 2, c, fuse: 9 }); }
    else if (t.kind === 'desk' || t.kind === 'bench') { circles.push({ x: t.x, z: t.z, r: .3 }); props.push({ f: t.kind, x: t.x, z: t.z, h: .72, w: .72 }); }
    else if (t.kind === 'cp') props.push({ f: 'flag', x: t.x, z: t.z, h: 1.3, w: .42, cp: true, sid, used: !!(cp && cp.cps && cp.cps.includes(sid)) });
  }
  if (cp) { for (const d of M.doors) if (G.doorIds.has(d.i)) { d.locked = false; if (d.kind === ':') d.stay = true; } P.x = cp.x; P.z = cp.z; P.a = cp.a; P.keys = cp.keys; P.own = cp.own.slice(); P.ammo = cp.ammo.map((a, j) => Math.max(a, P.own[j] ? Math.min(W3[j].start, W3[j].max) * .5 : 0)); P.wi = cp.wi; }
  if (cp && G.bossTries) P.lives = Math.min(9, DF().lives + Math.min(2, G.bossTries)); // tras caer ante el jefe, una vida extra por intento (hasta dos)
  G.cp = cp; G.cpIds = cp && cp.cps ? cp.cps.slice() : [];
  AMB.init(); G.msAt = M.things.find(q => q.kind === 'mstart') || null; if (!G.msAt) G.ms.arr = true;
  MIS_ = MISSIONS[LD.id] || null; if (MIS_ && MIS_.init) MIS_.init(!!cp);
  flow(); Snd.music(LD.song); Snd.ambience(LD.id);
  if (!cp) banner(LD.city.toUpperCase(), LD.title, 3.4);
}
function saveCp(x, z, a) {
  G.cp = { x: x === undefined ? P.x : x, z: z === undefined ? P.z : z, a: a === undefined ? P.a : a, keys: P.keys, own: P.own.slice(), ammo: P.ammo.slice(), wi: P.wi, dead: [...G.deadIds], took: [...G.tookIds], doors: [...G.doorIds], ms: JSON.parse(JSON.stringify(G.ms)), cps: G.cpIds.slice() };
}
function openGate(tag) { for (const d of M.doors) if (d.kind === ':' && (!tag || d.tag === tag)) { d.locked = false; d.stay = true; G.doorIds.add(d.i); } G.ffCell = -1; }

/* ---------- simulación ---------- */
function sim(dt) {
  G.t += dt; G.time += dt;
  Ctl.refresh();
  updPlayer(dt);
  const pc = cellAt(P.x, P.z); G.ffT -= dt; if (pc !== G.ffCell || G.ffT <= 0) { G.ffCell = pc; G.ffT = .5; flow(); }
  updDoors(dt);
  for (const e of foes) if (!e.dead) updFoe(e, dt);
  separate();
  for (let i = foes.length - 1; i >= 0; i--) if (foes[i].dead) foes.splice(i, 1);
  updShots(dt); for (let i = shots.length - 1; i >= 0; i--) if (shots[i].dead) shots.splice(i, 1); for (let i = pshots.length - 1; i >= 0; i--) if (pshots[i].dead) pshots.splice(i, 1);
  updProps(dt); updMarks(dt); updParts(dt); updPicks(dt);
  for (let i = timers.length - 1; i >= 0; i--) { const t = timers[i]; t.t -= dt; if (t.t <= 0) { timers.splice(i, 1); t.fn(); } }
  // puntos de control y entrada a la sala del jefe
  for (const q of props) if (q.cp && !q.used && Math.hypot(q.x - P.x, q.z - P.z) < .8 && !P.dead) { q.used = true; G.cpIds.push(q.sid); saveCp(); Snd.play('pick'); banner('PUNTO DE CONTROL', '', 1.8); if (P.lives < DF().lives) P.lives++; }
  if (!G.bossOn && !G.bossDead && !P.dead) { const t = M.things.find(q => q.kind === 'boss'); if (t && M.region[cellAt(P.x, P.z)] === M.region[cellAt(t.x, t.z)] && (!MIS_ || !MIS_.bossGate || MIS_.bossGate())) { const breg = M.region[cellAt(t.x, t.z)]; for (const d of M.doors) { let adj = 0; for (const o of [1, -1, M.w, -M.w]) if (M.region[d.i + o] === breg) adj = o; if (adj) { d.locked = true; d.boss = true; d.stay = false; d.hold = 0; const cx = d.x + .5, cz = d.z + .5, nx = adj === 1 ? 1 : adj === -1 ? -1 : 0, nz = adj === M.w ? 1 : adj === -M.w ? -1 : 0; if (!P.mount && Math.abs(P.x - cx) < 1 && Math.abs(P.z - cz) < 1 && (P.x - cx) * nx + (P.z - cz) * nz < 1.05) { P.x = nx ? cx + nx * 1.05 : P.x; P.z = nz ? cz + nz * 1.05 : P.z; } } } saveCp(); spawnBoss(); } }
  if (!P.dead) AMB.update(dt);
  if (!G.ms.arr && G.msAt && Math.hypot(P.x - G.msAt.x, P.z - G.msAt.z) < 3.2) { G.ms.arr = true; saveCp(); } // la misión de la ciudad empieza al llegar a su barrio
  if (MIS_ && MIS_.update && !P.dead && G.ms.arr) MIS_.update(dt);
  for (let i = props.length - 1; i >= 0; i--) if (props[i].dead) props.splice(i, 1);
  // temporizadores de pantalla
  G.shake = Math.max(0, G.shake - dt * 2.2); G.red = Math.max(0, G.red - dt * 1.6); G.white = Math.max(0, G.white - dt * 2.5); G.wflash = Math.max(0, (G.wflash || 0) - dt);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  for (let i = G.toasts.length - 1; i >= 0; i--) { G.toasts[i].t -= dt; if (G.toasts[i].t <= 0) G.toasts.splice(i, 1); }
  for (let i = G.drops.length - 1; i >= 0; i--) { G.drops[i].t -= dt; G.drops[i].y += dt * .02; if (G.drops[i].t <= 0) G.drops.splice(i, 1); }
  if (G.clearT > 0) { G.clearT -= dt; if (G.clearT <= 0) { G.clearT = 0; G.done = 'clear'; } }
  if (G.overT > 0) { G.overT -= dt; if (G.overT <= 0) { G.overT = 0; G.done = 'over'; } }
  Ctl.clear();
}

/* objetivo actual para la flecha */
/* celdas a las que se llega andando desde el jugador sin cruzar puertas cerradas (se recalcula cada medio segundo) */
let reachT = -9, reach = null;
function canReach(x, z) {
  if (!reach || G.t - reachT > .5 || G.t < reachT) {
    reachT = G.t; const w = M.w, n = w * M.h; reach = new Uint8Array(n); const s = cellAt(P.x, P.z); if (s < 0) return true; reach[s] = 1; const q = [s];
    for (let h = 0; h < q.length; h++) { const c = q[h]; for (const d of [1, -1, w, -w]) { const j = c + d; if (j < 0 || j >= n || reach[j] || M.solid[j] || (M.door[j] && doorAt[j].locked)) continue; reach[j] = 1; q.push(j); } }
  }
  const c = cellAt(x, z); return c >= 0 && !!reach[c];
}
/* a dónde hay que ir: el primer objetivo, por orden de urgencia, al que se pueda llegar */
function objective() {
  if (G.bossOn && G.boss) return { x: G.boss.x, z: G.boss.z, label: 'JEFE' };
  const c = [], am = AMB.active();
  if (am) { let best = null, bd = 1e9; for (const e of foes) if (e.wave && !e.dead) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; best = e; } } return best ? { x: best.x, z: best.z, label: 'ENCERRONA' } : { x: am.t.x, z: am.t.z, label: 'AGUANTA' }; }
  if (MIS_ && MIS_.obj && G.ms.arr) { const o = MIS_.obj(); if (o) c.push(o); }
  const kd = M.doors.filter(d => d.kind === '=' && d.locked && !d.boss);
  if (kd.length) { if (P.keys > 0) for (const d of kd) c.push({ x: d.x + .5, z: d.z + .5, label: 'PUERTA', door: true }); for (const k of picks) if (!k.dead && k.kind === 'key') c.push({ x: k.x, z: k.z, label: 'ACTA' }); }
  const na = AMB.next(); if (na) c.push({ x: na.t.x, z: na.t.z, label: na.t.label || 'AVANZA' });
  if (!G.ms.arr && G.msAt) c.push({ x: G.msAt.x, z: G.msAt.z, label: 'AVANZA' });
  const b = M.things.find(q => q.kind === 'boss'); if (b && !G.bossDead) c.push({ x: b.x, z: b.z, label: 'JEFE' });
  for (const o of c) if (o.door ? [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => canReach(o.x + d[0], o.z + d[1])) : canReach(o.x, o.z)) return o;
  return c[0] || null;
}
