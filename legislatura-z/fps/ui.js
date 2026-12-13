'use strict';
/* LEGISLATURA Z 3D · dibujo de la escena, marcador, pantallas y arranque */

const FONT = 'Impact, Haettenschweiler, "Arial Narrow Bold", "Roboto Condensed", "Helvetica Neue", sans-serif';
const SL = [], POOL = []; let pn = 0;
const LT = [1, 1, 1];
function lightOf(x, z, min = .3) {
  const l = R3.lightAt(x, z); let r = l[0], g = l[1], b = l[2];
  for (const d of dls) { const dx = d.x - x, dz = d.z - z, k = 1 - (dx * dx + dz * dz) / (d.r * d.r); if (k > 0) { r += d.c[0] * k * k; g += d.c[1] * k * k; b += d.c[2] * k * k; } }
  LT[0] = clamp(r, min, 1.8); LT[1] = clamp(g, min, 1.8); LT[2] = clamp(b, min, 1.8); return LT;
}
function SP(f, x, y, z, w, h, r = 1, g = 1, b = 1, a = 1) {
  const s = POOL[pn] || (POOL[pn] = {}); pn++;
  s.f = ART.F[f]; s.x = x; s.y = y; s.z = z; s.w = w; s.h = h; s.r = r; s.g = g; s.b = b; s.a = a; s.kind = 0; s.rot = 0; s.mir = false; s.add = false;
  if (s.f) SL.push(s); return s;
}
function foeFrame(e) {
  const k = e.boss ? 'boss' : e.k, st = e.st;
  const f = st === 'wind' || st === 'tele2' ? 'w' : st === 'strike' || st === 'charge' ? 's' : st === 'pain' || st === 'stun' || st === 'tired' ? 'h' : Math.sin(e.ph) > 0 ? 'a' : 'b';
  return k + '_' + f;
}
const CAM = { x: 0, y: EYE, z: 0, a: 0, p: 0, fov: 1.1 };
function buildScene() {
  SL.length = 0; pn = 0;
  for (const e of foes) {
    if (e.dead) continue;
    const l = lightOf(e.x, e.z, .34), hs = .98 * e.size, fl = e.flash > 0 ? 1 : 0, bn = e.burn > 0 ? 1 : 0, y0 = e.fly ? .5 + Math.sin(G.t * 2 + e.id) * .08 : -.02;
    const jx = e.st === 'tele2' ? rnd(-.02, .02) : 0;
    const s = SP(foeFrame(e), e.x + jx, y0, e.z, hs, hs, l[0] * (1 + fl * 1.4 + bn * .8), l[1] * (1 - fl * .3 + bn * .2), l[2] * (1 - fl * .3 - bn * .3));
    if (e.st === 'stun' || e.st === 'tired') s.rot = Math.sin(G.t * 9) * .05;
    const sh = SP('shadow', e.x, .012, e.z, hs * .62, hs * .62, 1, 1, 1, e.fly ? .45 : .8); sh.kind = 1;
    if (e.draw) e.draw(e, l);
  }
  for (const p of props) {
    if (p.dead) continue;
    if (p.mark) { const k = 1 - p.t / p.max, s = SP('mark', p.x, .02, p.z, p.R * 2, p.R * 2, 1, 1, 1, .45 + k * .55); s.kind = 1; s.rot = G.t * 2; s.add = true; const c = SP('mark', p.x, .025, p.z, p.R * 2 * k, p.R * 2 * k, 1, .6, .4, .9); c.kind = 1; c.add = true; continue; }
    if (p.add) { const c = p.col || [1, .9, .7], s = SP(p.f, p.x, (p.y || 0) - p.h / 2, p.z, p.w, p.h, c[0], c[1], c[2], .9); s.add = true; continue; }
    if (p.lit) { SP(p.f, p.x, 0, p.z, p.w, p.h, 1, .96, .9); const gl = SP('glow', p.x, p.glowY - .5, p.z, 1, 1, 1, .8, .5, .5); gl.add = true; continue; }
    if (p.hidden) continue;
    const l = lightOf(p.x, p.z, .25); SP(p.f, p.x, p.y || 0, p.z, p.w, p.h, l[0], l[1], l[2], p.a === undefined ? 1 : p.a);
    if (p.shadow !== false) { const sh = SP('shadow', p.x, .011, p.z, p.w * .9, p.w * .9, 1, 1, 1, .7); sh.kind = 1; }
    if (p.fuse !== undefined && p.fuse < 9 && Math.sin(G.t * 40) > 0) { const s = SP('glow', p.x, .1, p.z, .8, .8, 1, .4, .2, .7); s.add = true; }
  }
  for (const k of picks) {
    if (k.dead) continue; const y = .16 + Math.sin(k.t * 3) * .05, f = k.kind === 'life' ? 'heart' : k.kind === 'ammo' ? 'ammo' : k.kind === 'key' ? 'key' : 'wp' + k.wi, sz = k.kind === 'wp' ? .56 : .42;
    SP(f, k.x, y, k.z, sz, sz, 1.25, 1.25, 1.25); const gl = SP('glow', k.x, y - .2, k.z, .9, .9, 1, .85, .5, .28 + Math.sin(k.t * 4) * .1); gl.add = true;
  }
  for (const s of shots) { if (s.dead) continue; const q = SP(s.f, s.x, s.y - s.size / 2, s.z, s.size, s.size, 1.2, 1.2, 1.2); q.rot = s.rot; q.add = s.add; if (s.add) { const gl = SP('glow', s.x, s.y - .4, s.z, .8, .8, .5, 1, 1.2, .5); gl.add = true; } if (s.defl) { const gl = SP('glow', s.x, s.y - .3, s.z, .6, .6, .5, 1, .6, .7); gl.add = true; } }
  for (const s of pshots) { if (s.dead) continue; SP('rocket', s.x, s.y - .12, s.z, .24, .24, 1.3, 1.3, 1.3); const gl = SP('glow', s.x, s.y - .4, s.z, .8, .8, 1, .7, .3, .8); gl.add = true; }
  for (const q of parts) {
    const k = Math.min(1, q.life / q.max * 2.5), a = q.a * k;
    let r = q.r, g = q.g, b = q.b; if (q.lit) { const l = lightOf(q.x, q.z, .3); r *= l[0]; g *= l[1]; b *= l[2]; }
    const s = SP(q.f, q.x, q.flat ? q.y : q.y - q.s / 2, q.z, q.s, q.s, r, g, b, a); s.add = q.add; s.rot = q.rot; if (q.flat) s.kind = 1;
  }
  if (MIS_ && MIS_.draw) MIS_.draw();
  weather();
}
/* lluvia, ascuas o polvo: partículas que acompañan al jugador y solo caen donde no hay techo */
const WX = []; let wxT = 0;
function weather() {
  const kind = LD.weather; if (!kind || R3.quality < 1) return;
  const now = performance.now() / 1000, dt = Math.min(.05, Math.max(0, now - wxT)); wxT = now;
  const n = kind === 'rain' ? 170 : kind === 'drizzle' ? 90 : 46, R = 6.5, cx = CAM.x, cz = CAM.z;
  while (WX.length < n) WX.push({ x: cx + rnd(-R, R), z: cz + rnd(-R, R), y: rnd(0, 3.2), s: rnd(.7, 1.3), ph: rnd(TAU) });
  WX.length = n;
  const rain = kind === 'rain' || kind === 'drizzle', vy = kind === 'rain' ? -7.5 : kind === 'drizzle' ? -5.5 : kind === 'embers' ? .35 : -.06;
  for (const q of WX) {
    q.y += vy * q.s * dt; if (!rain) { q.x += Math.sin(now * .7 + q.ph) * .12 * dt + (kind === 'embers' ? .25 * dt : 0); q.z += Math.cos(now * .5 + q.ph) * .12 * dt; }
    if (q.y < 0 || q.y > 3.4) { q.y = q.y < 0 ? 3.2 : 0; q.x = cx + rnd(-R, R); q.z = cz + rnd(-R, R); }
    if (q.x < cx - R) q.x += 2 * R; else if (q.x > cx + R) q.x -= 2 * R; if (q.z < cz - R) q.z += 2 * R; else if (q.z > cz + R) q.z -= 2 * R;
    const ci = cellAt(q.x, q.z); if (ci < 0 || M.solid[ci] || !M.cell[ci] || !M.cell[ci].out) continue;
    let s;
    if (rain) { s = SP('glow', q.x, q.y, q.z, .022, .42 * q.s, .62, .7, .82, kind === 'rain' ? .5 : .36); }
    else if (kind === 'embers') { const f = .5 + .5 * Math.sin(now * 6 + q.ph); s = SP('ember', q.x, q.y, q.z, .05 * q.s, .05 * q.s, 1.2, .6 + f * .3, .2, .5 + f * .4); }
    else { s = SP('glow', q.x, q.y, q.z, .05 * q.s, .05 * q.s, 1, .78, .5, .22 + .12 * Math.sin(now * 2 + q.ph)); }
    s.add = true;
  }
}
function lightsNow() { const out = []; for (let i = dls.length - 1; i >= 0 && out.length < 3; i--) out.push(dls[i]); for (const s of shots) if (s.glow && out.length < 4) out.push({ x: s.x, y: s.y, z: s.z, r: 3, c: s.glow }); return out; }

let VWp = 960, VHp = 540, hud = null, hg = null, DPR = 1;
function fit() {
  const w = innerWidth, h = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2);
  const gs = Math.min(DPR, 1.5, 900 / h, 1700 / w) * [.72, .86, 1, 1][R3.quality];
  R3.resize(w, h, Math.max(.5, gs));
  const c = document.getElementById('c'); c.style.width = w + 'px'; c.style.height = h + 'px';
  hud.width = Math.round(w * DPR); hud.height = Math.round(h * DPR); hud.style.width = w + 'px'; hud.style.height = h + 'px'; VWp = hud.width; VHp = hud.height;
}
const ENV = { fog: null, fogD: 0, wet: 0, grade: null }, VSP = [{}, {}, {}], VL = [0, 0, 0];
/* arma y brazos del jugador: malla con su luz y su fogonazo, ya en espacio de cámara */
function armsView() {
  const p = P, wi = p.mount ? 1 : p.wi, l = lightOf(p.x, p.z, .16), lm = (l[0] + l[1] + l[2]) / 3; for (let i = 0; i < 3; i++) VL[i] = Math.min(.95, l[i] * .6 + lm * .4); // la luz del sitio, algo menos teñida
  const v = ARMS.pose({ wi, bob: p.bob, kick: p.kick, flash: p.flash, swing: p.swing, combo: p.combo, sway: p.sway, low: p.low, firing: p.flash > .05, t: G.t, mount: !!p.mount, cd: p.cd }, VL);
  v.sprites.length = 0;
  if (p.flash > .02 && v.fs > 0) {
    const m = v.mz, k = p.flash, c = v.flashC, put = (i, f, s, a, rot) => { const q = VSP[i]; q.f = ART.F[f]; q.x = m[0]; q.z = m[2] - .012 * i; q.y = m[1] - s / 2; q.w = s; q.h = s; q.r = c[0] * .6; q.g = c[1] * .6; q.b = c[2] * .6; q.a = a; q.kind = 0; q.rot = rot; q.mir = false; q.add = true; if (q.f) v.sprites.push(q); };
    put(0, 'glow', v.fs * (1.5 + k), k * .55, 0); put(1, v.ff, v.fs * (.55 + k * .6), Math.min(1, k * 1.5), (Math.floor(G.t * 60) * 2.4) % TAU || .01);
  }
  return v;
}
function render() {
  const p = P, asp = innerWidth / innerHeight, sh = G.shake * G.shake;
  CAM.fov = clamp(2 * Math.atan(Math.tan(.84) / asp), .82, 1.22);
  if (G.state === 'title' || G.state === 'load') { const t = performance.now() / 1000, o = LD.orbit || { x: p.x, z: p.z }; CAM.x = o.x; CAM.z = o.z; CAM.y = o.y || EYE + .25; CAM.a = (o.a || 0) + t * .07; CAM.p = .03; }
  else {
    CAM.x = p.x + rnd(-1, 1) * sh * .05; CAM.z = p.z + rnd(-1, 1) * sh * .05; CAM.a = p.a + rnd(-1, 1) * sh * .02;
    CAM.y = EYE + Math.sin(p.bob * 2) * .014 + rnd(-1, 1) * sh * .03 - (p.dead ? Math.min(.5, p.deadT * .9) : 0) - (p.duck || 0) * .3;
    CAM.p = p.kick * .028 * (p.wi === 1 ? .4 : 1) - (p.dead ? Math.min(.5, p.deadT * .6) : 0);
  }
  buildScene();
  ENV.fog = LD.fog; ENV.fogD = LD.fogD; ENV.wet = LD.wet || 0; ENV.grade = LD.grade;
  R3.frame(CAM, ENV, SL, lightsNow(), G.state === 'play' && !p.dead ? armsView() : null);
  drawHud();
}

/* ---------- marcador ---------- */
function heart(g, x, y, s, full) {
  g.beginPath(); g.moveTo(x, y + s * .36); g.bezierCurveTo(x - s * .56, y - s * .02, x - s * .36, y - s * .46, x, y - s * .16); g.bezierCurveTo(x + s * .36, y - s * .46, x + s * .56, y - s * .02, x, y + s * .36);
  g.fillStyle = full ? '#e01828' : 'rgba(0,0,0,.45)'; g.fill(); g.strokeStyle = full ? '#5a0408' : 'rgba(239,230,210,.35)'; g.lineWidth = s * .08; g.stroke();
  if (full) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x - s * .18, y - s * .14, s * .09, s * .06, -.6, 0, TAU); g.fill(); }
}
function txt(g, t, x, y, px, col, al = 'left', sh = true) { g.font = `${px}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; if (sh) { g.fillStyle = 'rgba(0,0,0,.75)'; g.fillText(t, x + px * .06, y + px * .08); } g.fillStyle = col; g.fillText(t, x, y); }
let navT = 0, navA = null, navKey = '';
function navAngle(o) { // dirección a seguir hacia el objetivo, rodeando muros
  const w = M.w, n = w * M.h, key = Math.floor(o.x) + ',' + Math.floor(o.z) + ',' + cellAt(P.x, P.z);
  if (key === navKey && G.t - navT < 1) return navA; navKey = key; navT = G.t;
  const dist = new Int16Array(n).fill(-1), s = cellAt(o.x, o.z), pc = cellAt(P.x, P.z); if (s < 0 || pc < 0) return navA = null;
  dist[s] = 0; const q = [s];
  for (let h = 0; h < q.length; h++) { const c = q[h]; if (c === pc) break; for (const d of [1, -1, w, -w]) { const j = c + d; if (j < 0 || j >= n || dist[j] >= 0 || M.solid[j] || (M.door[j] && doorAt[j].locked)) continue; dist[j] = dist[c] + 1; q.push(j); } }
  if (dist[pc] < 0) return navA = Math.atan2(o.z - P.z, o.x - P.x);
  let c = pc; for (let k = 0; k < 3 && dist[c] > 0; k++) { let b = c; for (const d of [1, -1, w, -w]) { const j = c + d; if (j >= 0 && j < n && dist[j] >= 0 && dist[j] < dist[b]) b = j; } c = b; }
  const tx = c === s ? o.x : c % w + .5, tz = c === s ? o.z : Math.floor(c / w) + .5;
  return navA = Math.atan2(tz - P.z, tx - P.x);
}
/* radar: gira con el jugador (delante = arriba). Muros en tenue, enemigos en rojo (apagado si aún no te han visto),
   botín en color, puertas cerradas y el objetivo en el borde si queda lejos */
let radM = null, radC = null;
const RAD_R = 11;
function radarMap() {
  radM = M; const k = 4; radC = document.createElement('canvas'); radC.width = M.w * k; radC.height = M.h * k;
  const c = radC.getContext('2d');
  for (let z = 0; z < M.h; z++) for (let x = 0; x < M.w; x++) { const i = z * M.w + x; if (M.solid[i]) continue; c.fillStyle = M.door[i] ? 'rgba(239,230,210,.6)' : M.cell[i] && M.cell[i].out ? 'rgba(239,230,210,.3)' : 'rgba(239,230,210,.42)'; c.fillRect(x * k, z * k, k, k); }
}
function radar(g, cx, cy, R, u) {
  if (radM !== M) radarMap();
  const p = P, s = R / RAD_R, ca = Math.cos(p.a), sa = Math.sin(p.a);
  const X = (x, z) => (-(x - p.x) * sa + (z - p.z) * ca) * s, Y = (x, z) => -((x - p.x) * ca + (z - p.z) * sa) * s;
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fillStyle = 'rgba(8,8,10,.62)'; g.fill(); g.clip();
  g.save(); g.translate(cx, cy); g.transform(-sa * s, -ca * s, ca * s, -sa * s, 0, 0); g.translate(-p.x, -p.z); g.drawImage(radC, 0, 0, M.w, M.h); g.restore();
  g.translate(cx, cy);
  // cono de visión
  const fv = g.createRadialGradient(0, 0, 0, 0, 0, R); fv.addColorStop(0, 'rgba(242,210,27,.2)'); fv.addColorStop(1, 'rgba(242,210,27,0)'); g.fillStyle = fv; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, -Math.PI / 2 - .6, -Math.PI / 2 + .6); g.closePath(); g.fill();
  for (const d of M.doors) { if (!d.locked) continue; const x = X(d.x + .5, d.z + .5), y = Y(d.x + .5, d.z + .5); if (x * x + y * y > R * R) continue; g.fillStyle = d.kind === '=' ? '#f2d21b' : '#ff7a3a'; g.fillRect(x - 2.4 * u, y - 2.4 * u, 4.8 * u, 4.8 * u); }
  for (const k of picks) { if (k.dead) continue; const x = X(k.x, k.z), y = Y(k.x, k.z); if (x * x + y * y > R * R) continue; g.fillStyle = k.kind === 'life' ? '#ff6a8a' : k.kind === 'key' ? '#8affa0' : k.kind === 'ammo' ? '#f2d21b' : '#6ad8ff'; g.fillRect(x - 1.8 * u, y - 1.8 * u, 3.6 * u, 3.6 * u); }
  let far = 0;
  for (const e of foes) {
    if (e.dead) continue; let x = X(e.x, e.z), y = Y(e.x, e.z); const d = Math.hypot(x, y), out = d > R - 3 * u;
    if (out) { if (!e.awake && !e.boss) continue; x *= (R - 3 * u) / d; y *= (R - 3 * u) / d; far++; }
    const r = (e.boss ? 5 : 3) * u * (out ? .7 : 1);
    g.fillStyle = e.boss ? '#ff3a2a' : e.awake ? (Math.sin(G.t * 9 + e.id) > -.4 ? '#ff3a2a' : '#ff8a6a') : 'rgba(200,70,60,.6)';
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (e.boss) { g.strokeStyle = '#f2d21b'; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(x, y, r + 2.5 * u, 0, TAU); g.stroke(); }
  }
  const o = G.clearT <= 0 ? objective() : null;
  if (o) { let x = X(o.x, o.z), y = Y(o.x, o.z); const d = Math.hypot(x, y), a = Math.atan2(y, x); if (d > R - 5 * u) { x *= (R - 5 * u) / d; y *= (R - 5 * u) / d; } g.save(); g.translate(x, y); g.rotate(d > R - 5 * u ? a + Math.PI / 2 : 0); g.fillStyle = '#8affa0'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(0, -5 * u); g.lineTo(4.2 * u, 0); g.lineTo(0, 5 * u); g.lineTo(-4.2 * u, 0); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  // el jugador
  g.fillStyle = '#efe6d2'; g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(0, -6 * u); g.lineTo(4.4 * u, 4.6 * u); g.lineTo(0, 2.2 * u); g.lineTo(-4.4 * u, 4.6 * u); g.closePath(); g.stroke(); g.fill();
  g.restore();
  g.strokeStyle = 'rgba(239,230,210,.55)'; g.lineWidth = 2 * u; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(239,230,210,.14)'; g.lineWidth = 1 * u; g.beginPath(); g.arc(cx, cy, R * .5, 0, TAU); g.stroke();
}
function drawHud() {
  const g = hg, W = VWp, H = VHp, u = H / 540, p = P; g.clearRect(0, 0, W, H);
  if (G.state === 'title' || G.state === 'load') return;
  if (G.state !== 'play') { g.fillStyle = 'rgba(8,4,4,.5)'; g.fillRect(0, 0, W, H); return; } // con un menú encima, ni rótulos ni marcador
  // sangre en la pantalla
  for (const d of G.drops) { const a = Math.min(1, d.t); g.fillStyle = `rgba(120,6,10,${a * .8})`; g.beginPath(); g.ellipse(d.x * W, d.y * H, d.s * H, d.s * H * 1.3, 0, 0, TAU); g.fill(); g.fillRect(d.x * W - d.s * H * .2, d.y * H, d.s * H * .4, d.s * H * 3); }
  // viñeta, daño y destellos
  if (!R3.post || R3.quality < 1) { const vg = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
  const low = p.lives === 1 && !p.dead ? .25 + Math.sin(G.t * 6) * .12 : 0, red = Math.max(G.red * .7, low);
  if (red > .01) { const rg = g.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .95); rg.addColorStop(0, 'rgba(160,0,0,0)'); rg.addColorStop(1, `rgba(190,0,0,${red})`); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
  if (G.white > .01) { g.fillStyle = `rgba(255,250,235,${G.white * .6})`; g.fillRect(0, 0, W, H); }
  if (p.dead) { g.fillStyle = `rgba(60,0,0,${Math.min(.6, p.deadT * .5)})`; g.fillRect(0, 0, W, H); }
  // mira
  if (!p.dead) { const lock = !!p.lockE, c = lock ? '#ff4a3a' : 'rgba(239,230,210,.85)', s = (lock ? 11 : 8) * u; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4 * u; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(W / 2 - s, H / 2); g.lineTo(W / 2 - s * .35, H / 2); g.moveTo(W / 2 + s * .35, H / 2); g.lineTo(W / 2 + s, H / 2); g.moveTo(W / 2, H / 2 - s); g.lineTo(W / 2, H / 2 - s * .35); g.moveTo(W / 2, H / 2 + s * .35); g.lineTo(W / 2, H / 2 + s); g.stroke(); g.strokeStyle = c; g.lineWidth = 2 * u; } if (lock) { g.beginPath(); g.arc(W / 2, H / 2, s * 1.5, 0, TAU); g.stroke(); } }
  // vidas y arma
  const mx = 16 * u + (window.SAFE_L || 0), max = Math.max(DF().lives, p.lives);
  for (let i = 0; i < max; i++) heart(g, mx + 14 * u + i * 30 * u, 26 * u, 26 * u, i < p.lives);
  const Wd = p.mount && MIS_ && MIS_.wpn ? MIS_.wpn() : W3[p.wi], am = p.mount ? '∞' : p.ammo[p.wi] === Infinity ? '∞' : String(p.ammo[p.wi]);
  txt(g, Wd.name, mx, 58 * u, 20 * u, G.wflash > 0 ? '#f2d21b' : '#efe6d2'); txt(g, am, mx, 84 * u, 28 * u, p.ammo[p.wi] > 0 || p.mount ? '#f2d21b' : '#ff5a4a');
  if (!p.mount && !LD.katana) { let x = mx + 62 * u; for (let i = 0; i < 6; i++) if (p.own[i]) { g.fillStyle = i === p.wi ? '#f2d21b' : p.ammo[i] > 0 ? 'rgba(239,230,210,.6)' : 'rgba(255,90,74,.5)'; g.fillRect(x, 78 * u, 14 * u, 12 * u); x += 18 * u; } }
  if (p.keys > 0) txt(g, 'ACTA ×' + p.keys, mx, 110 * u, 16 * u, '#8affa0');
  // puntos (a la derecha, bajo la pausa)
  txt(g, String(G.score).padStart(6, '0'), W - 16 * u - (window.SAFE_R || 0), 74 * u, 20 * u, '#efe6d2', 'right'); txt(g, G.kills + ' BAJAS', W - 16 * u - (window.SAFE_R || 0), 96 * u, 13 * u, '#b5aa96', 'right');
  if (!p.dead) radar(g, W - 14 * u - (window.SAFE_R || 0) - 62 * u, 174 * u, 62 * u, u);
  // objetivo o barra del jefe
  if (G.bossOn && G.boss) {
    const bw = Math.min(W * .44, 520 * u), x = W / 2 - bw / 2, y = 22 * u, k = clamp(G.boss.hp / G.boss.mhp, 0, 1);
    g.fillStyle = 'rgba(10,6,6,.7)'; g.fillRect(x - 3 * u, y - 3 * u, bw + 6 * u, 20 * u); g.fillStyle = '#c4161c'; g.fillRect(x, y, bw * k, 14 * u); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y, bw * k, 5 * u); txt(g, LD.boss.name, W / 2, y + 32 * u, 16 * u, '#efe6d2', 'center');
  }
  const o = !p.dead && G.clearT <= 0 ? objective() : null;
  if (o) {
    const na = navAngle(o), rel = na === null ? 0 : angDiff(na, p.a), d = Math.hypot(o.x - p.x, o.z - p.z), y = (G.bossOn ? 84 : 30) * u, on = Math.abs(rel) < .5;
    g.save(); g.translate(W / 2, y); g.rotate(rel); g.fillStyle = on ? '#8affa0' : '#f2d21b'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(0, -16 * u); g.lineTo(12 * u, 10 * u); g.lineTo(0, 4 * u); g.lineTo(-12 * u, 10 * u); g.closePath(); g.stroke(); g.fill(); g.restore();
    if (!G.bossOn) txt(g, `${o.label} · ${Math.round(d * 2.4)} M`, W / 2, y + 30 * u, 14 * u, '#efe6d2', 'center');
  }
  const amb_ = AMB.active();
  if (amb_) txt(g, `ENCERRONA · OLEADA ${Math.max(1, amb_.wave)} DE ${amb_.t.waves.length} · QUEDAN ${waveLeft()}`, W / 2, 84 * u, 16 * u, '#ff5a4a', 'center');
  else if (MIS_ && MIS_.hud && G.ms.arr) MIS_.hud(g, W, H, u);
  // rótulos
  if (G.banner) { const b = G.banner, a = Math.min(1, b.t * 2.5, (b.max - b.t) * 5); g.globalAlpha = Math.max(0, a); g.fillStyle = 'rgba(10,6,6,.55)'; g.fillRect(0, H * .19, W, H * (b.sub ? .2 : .14)); txt(g, b.txt, W / 2, H * .25, Math.min(54 * u, W / Math.max(8, b.txt.length) * 1.5), '#f2d21b', 'center'); if (b.sub) txt(g, b.sub, W / 2, H * .34, Math.min(20 * u, W / Math.max(10, b.sub.length) * 1.7), '#efe6d2', 'center'); g.globalAlpha = 1; }
  G.toasts.forEach((t, i) => { g.globalAlpha = Math.min(1, t.t * 2); txt(g, t.txt, W / 2, H * .6 + i * 24 * u, 19 * u, t.col, 'center'); }); g.globalAlpha = 1;
  if (G.hint && G.time < 9 && !G.bossOn) { g.globalAlpha = Math.min(1, (9 - G.time) * .8); const hw = Math.min(W * .9, G.hint.length * 9.6 * u); g.fillStyle = 'rgba(10,6,6,.6)'; g.fillRect(W / 2 - hw / 2, H * .455, hw, 28 * u); txt(g, G.hint, W / 2, H * .455 + 14 * u, 15 * u, '#f2d21b', 'center', false); g.globalAlpha = 1; }
}

/* ---------- pantallas ---------- */
const $ = id => document.getElementById(id);
function show(id) { document.querySelectorAll('.ov').forEach(e => e.classList.toggle('show', e.id === id)); }
function setPlayUi(on) { $('pad').hidden = !on; $('b-pause').hidden = !on; if (!on && Ctl.resetPad) Ctl.resetPad(); if (!on && document.exitPointerLock) document.exitPointerLock(); }
function store(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* sin almacenamiento */ } }
function load(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : +v; } catch (e) { return d; } }
function goFull() { if (!G.touch && !matchMedia('(pointer: coarse)').matches) return; const el = document.documentElement; try { if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen({ navigationUI: 'hide' }).then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); }).catch(() => { }); } catch (e) { /* sin pantalla completa */ } }
function setLabels() { $('b-fire').lastElementChild.textContent = LD.katana ? 'KATANA' : 'DISPARAR'; $('b-swap').lastElementChild.textContent = LD.katana ? 'ESQUIVA' : 'ARMA'; }
function loading(fn) { G.state = 'load'; show('s-load'); setPlayUi(false); setTimeout(() => { try { fn(); } catch (e) { $('ld-t').textContent = 'No se ha podido cargar: ' + e.message; throw e; } }, 40); }
function play(i, o) {
  Snd.init(); goFull();
  loading(() => { startLevel(i, o); setLabels(); G.state = 'play'; G.done = null; show(''); setPlayUi(true); G.hint = LD.hint || (G.touch || matchMedia('(pointer: coarse)').matches ? 'Stick: avanza y gira · Arrastra a la derecha para afinar la mira · GIRO: media vuelta' : 'Flechas o WASD: avanza y gira · Espacio/J: dispara · K: arma · L: media vuelta · clic: mirar con el ratón'); });
}
function begin(i) { G.tKills = 0; G.tScore = 0; G.mode = 'campaign'; play(i, {}); }
function toTitle() { G.state = 'title'; setPlayUi(false); Snd.stopMusic(); Snd.stopAmb(); Snd.flameOn(false); buildTitle(); show('s-title'); }
function buildTitle() {
  const df = $('df'); df.innerHTML = ''; DIFFS.forEach((d, i) => { const b = document.createElement('button'); b.textContent = `${d.name} · ${d.lives} vidas`; b.className = i === G.diff ? 'sel' : ''; b.addEventListener('click', () => { G.diff = i; store('lz3_diff', i); buildTitle(); }); df.appendChild(b); });
  const lv = $('lv'); lv.innerHTML = ''; LV3.forEach((D, i) => { const b = document.createElement('button'); b.textContent = D.tag ? `${D.city} · ${D.tag}` : D.city; b.addEventListener('click', () => begin(i)); lv.appendChild(b); });
  $('rec').textContent = G.best ? `Mejor puntuación: ${G.best}` : '';
}
function endLevel() {
  G.state = 'clear'; setPlayUi(false); Snd.flameOn(false); Snd.play('clear');
  G.tKills += G.kills; G.tScore += G.score + P.lives * 500; if (G.tScore > G.best) { G.best = G.tScore; store('lz3_best', G.best); }
  if (G.li >= LV3.length - 1) { $('w-k').textContent = G.tKills; $('w-s').textContent = G.tScore; show('s-win'); return; }
  $('cl-c').textContent = LD.city + ', limpia'; $('st-k').textContent = G.kills; $('st-t').textContent = `${Math.floor(G.time / 60)}:${String(Math.floor(G.time % 60)).padStart(2, '0')}`; $('st-s').textContent = G.score + P.lives * 500; $('next').textContent = 'Siguiente: ' + LV3[G.li + 1].city; show('s-clear');
}
function gameOver() { G.state = 'over'; setPlayUi(false); Snd.flameOn(false); $('ov-rec').textContent = `${LD.city} · ${G.kills} bajas · ${G.score} puntos`; $('retry').textContent = G.cp ? 'Seguir desde el control' : 'Reintentar nivel'; show('s-over'); }
function pause(on) { if (on && G.state === 'play') { G.state = 'pause'; setPlayUi(false); Snd.suspend(true); show('s-pause'); } else if (!on && G.state === 'pause') { G.state = 'play'; Snd.suspend(false); show(''); setPlayUi(true); } }

/* calidad gráfica: −1 automática (baja un escalón si el móvil no llega a ~40 fps), 0–3 fija */
const GQ = { mode: -1, auto: 3, n: 0, ms: 0, warm: 0, names: ['Baja', 'Media', 'Alta', 'Máxima'] };
function gqApply() { const q = GQ.mode < 0 ? GQ.auto : GQ.mode; if (q !== R3.quality) { R3.setQuality(q); if (hud) fit(); } GQ.n = 0; GQ.ms = 0; GQ.warm = 1.5; const b = $('gq'); if (b) b.textContent = 'Gráficos: ' + (GQ.mode < 0 ? `auto (${GQ.names[q].toLowerCase()})` : GQ.names[q].toLowerCase()); }
function gqCycle() { GQ.mode = GQ.mode < 0 ? 3 : GQ.mode - 1; if (GQ.mode < 0) GQ.auto = 3; store('lz3_gq', GQ.mode); store('lz3_gqa', GQ.auto); gqApply(); }
function gqMeasure(ms) {
  if (GQ.mode >= 0 || GQ.auto < 1 || ms > 250) return;
  if (GQ.warm > 0) { GQ.warm -= ms / 1000; return; }
  GQ.ms += ms; if (++GQ.n < 90) return;
  const avg = GQ.ms / GQ.n; GQ.n = 0; GQ.ms = 0;
  if (avg > 24) { GQ.auto--; store('lz3_gqa', GQ.auto); gqApply(); }
}

let lastT = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const raw = t - lastT, dt = Math.min(.05, raw / 1000 || .016); lastT = t; if (G.state === 'play') gqMeasure(raw); else GQ.warm = 1.5;
  if (Ctl.muteQ) { Ctl.muteQ = false; Snd.setMuted(!Snd.muted); $('mute').textContent = 'Sonido: ' + (Snd.muted ? 'no' : 'sí'); }
  if (Ctl.pauseQ) { Ctl.pauseQ = false; if (G.state === 'play') pause(true); else if (G.state === 'pause') pause(false); }
  if (G.state === 'play') { const n = dt > .034 ? 2 : 1; for (let k = 0; k < n; k++) sim(dt / n); if (G.done === 'clear') { G.done = null; endLevel(); } else if (G.done === 'over') { G.done = null; gameOver(); } }
  if (M) render();
}
function boot() {
  hud = $('hud'); hg = hud.getContext('2d'); initCore();
  if (!R3.init($('c'))) { $('s-title').querySelector('.sub').textContent = 'Este dispositivo no admite gráficos 3D (WebGL 2). Puedes jugar a la versión 2D.'; $('go').hidden = true; return; }
  G.diff = clamp(load('lz3_diff', 1), 0, 2); G.best = load('lz3_best', 0);
  GQ.mode = clamp(load('lz3_gq', -1), -1, 3); GQ.auto = clamp(load('lz3_gqa', 3), 0, 3); gqApply();
  $('c').addEventListener('webglcontextlost', e => { e.preventDefault(); if (G.state === 'play') pause(true); }); $('c').addEventListener('webglcontextrestored', () => location.reload());
  R3.loadView(ARMS.build());
  bindTouch($('pad')); addEventListener('resize', fit); fit();
  $('go').addEventListener('click', () => begin(0));
  $('resume').addEventListener('click', () => pause(false)); $('b-pause').addEventListener('click', () => pause(true));
  $('gq').addEventListener('click', gqCycle);
  $('mute').addEventListener('click', () => { Snd.setMuted(!Snd.muted); $('mute').textContent = 'Sonido: ' + (Snd.muted ? 'no' : 'sí'); });
  $('quit').addEventListener('click', () => { Snd.suspend(false); toTitle(); }); $('over-quit').addEventListener('click', toTitle); $('again').addEventListener('click', toTitle);
  $('retry').addEventListener('click', () => play(G.li, { cp: G.cp, keep: G.cp ? null : G.lvKeep }));
  $('next').addEventListener('click', () => play(G.li + 1, { keep: P }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
  window.LZ3 = { G, get P() { return P; }, get M() { return M; }, get LD() { return LD; }, foes, shots, picks, props, parts, sim, render, startLevel, play, Ctl, LV3, W3, giveWeapon, spawnFoe, hurt, killFoe, hitFoe, objective, saveCp, get MIS() { return MIS_; } };
  // fondo del título: la primera ciudad, con la cámara girando
  buildTitle(); G.state = 'load';
  setTimeout(() => { startLevel(0, {}); Snd.stopMusic(); G.state = 'title'; show('s-title'); requestAnimationFrame(frame); }, 30);
}
