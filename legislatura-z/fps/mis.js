'use strict';
/* LEGISLATURA Z 3D · misiones históricas: una por ciudad, integrada en el recorrido */

const MISSIONS = {};
const thing = k => M.things.find(t => t.kind === k), thingsOf = k => M.things.filter(t => t.kind === k);
function waveSpawn(kinds, n, o = {}) { // reparte n enemigos por los puntos de aparición: los más lejanos, o los más cercanos que no estén encima
  let pts = (o.pts || thingsOf(o.at || 'spawn')).slice().sort((a, b) => Math.hypot(b.x - P.x, b.z - P.z) - Math.hypot(a.x - P.x, a.z - P.z));
  if (o.near) pts = pts.filter(t => Math.hypot(t.x - P.x, t.z - P.z) > 3.5).reverse().slice(0, 3); else pts = pts.slice(0, Math.max(2, Math.ceil(pts.length * .75)));
  const out = [];
  for (let i = 0; i < n; i++) { const t = pts[i % pts.length], e = spawnFoe(kinds[i % kinds.length], t.x + rnd(-.3, .3), t.z + rnd(-.3, .3), Object.assign({ wave: true, noSnap: true, noDrop: Math.random() < .5 }, o.e || {})); wake(e, false); puff(e.x, .5, e.z, 'smoke', 3, .5); out.push(e); }
  return out;
}
/* campo de distancias hasta un punto, y cómo seguirlo (para quien no persigue al jugador) */
function fieldTo(x, z) {
  const w = M.w, n = w * M.h, d = new Int16Array(n).fill(-1), s = cellAt(x, z), q = [s]; d[s] = 0;
  for (let h = 0; h < q.length; h++) { const c = q[h]; for (const o of [1, -1, w, -w]) { const j = c + o; if (j < 0 || j >= n || d[j] >= 0 || M.solid[j] || (M.door[j] && doorAt[j].locked)) continue; d[j] = d[c] + 1; q.push(j); } }
  return d;
}
function followField(e, ff, sp, dt) {
  const w = M.w, c = cellAt(e.x, e.z); if (c < 0) return; let best = -1, bd = ff[c] < 0 ? 999 : ff[c];
  for (const o of [1, -1, w, -w]) { const j = c + o; if (j < 0 || j >= ff.length || ff[j] < 0) continue; if (ff[j] < bd) { bd = ff[j]; best = j; } }
  if (best >= 0) steer(e, best % w + .5, Math.floor(best / w) + .5, sp, dt);
}
function failMission(txt, sub) { if (P.dead) return; banner(txt, sub, 2.6); P.dead = true; P.deadT = 0; G.overT = 2.4; G.white = 1; G.shake = 1; Snd.play('boom'); Snd.play('die'); Snd.stopMusic(); }
const fmtT = t => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
function bar(g, W, y, u, k, col) { const bw = 220 * u, x = W / 2 - bw / 2; g.fillStyle = 'rgba(10,6,6,.7)'; g.fillRect(x - 3 * u, y - 3 * u, bw + 6 * u, 16 * u); g.fillStyle = col; g.fillRect(x, y, bw * clamp(k, 0, 1), 10 * u); }
const waveLeft = () => foes.reduce((n, e) => n + (e.wave && !e.dead ? 1 : 0), 0);

/* ENCERRONAS (en cualquier ciudad): al pisar la zona se cierran las puertas y llegan oleadas; al acabar se abre el paso.
   En el mapa: 'amb' {id, r, waves:[{k:[tipos], n}], msg}, 'aspawn' {id} por donde entran, puertas con tag 'lock:id'
   (se cierran mientras dura) y verjas ':' con tag 'amb:id' (no se abren hasta superarla). */
const AMB = {
  list: [],
  init() {
    if (!G.ms.amb) G.ms.amb = {};
    this.list = thingsOf('amb').map(t => ({ t, id: t.id, st: G.ms.amb[t.id] === 2 ? 2 : 0, wave: 0, tm: 0, pts: M.things.filter(q => q.kind === 'aspawn' && q.id === t.id) }));
  },
  active() { return this.list.find(a => a.st === 1) || null; },
  next() { return this.list.find(a => a.st === 0) || null; },
  doors(a, locked) { for (const d of M.doors) if (d.tag === 'lock:' + a.id) { d.locked = locked; if (locked) d.hold = 0; } G.ffCell = -1; },
  update(dt) {
    for (const a of this.list) {
      const t = a.t;
      if (a.st === 0) {
        if (Math.hypot(P.x - t.x, P.z - t.z) < (t.r || 2.5)) { a.st = 1; a.wave = 0; a.tm = 1.4; this.doors(a, true); banner('¡ENCERRONA!', t.msg || 'Han cerrado las salidas: aguanta hasta el final', 2.8); Snd.play('door'); Snd.play('groan'); G.shake = Math.max(G.shake, .3); }
      } else if (a.st === 1) {
        a.tm -= dt;
        if (a.tm <= 0 && waveLeft() === 0) {
          if (a.wave >= t.waves.length) {
            a.st = 2; G.ms.amb[a.id] = 2; this.doors(a, false); openGate('amb:' + a.id);
            addPick('life', t.x, t.z); if (!LD.katana) addPick('ammo', t.x + .6, t.z + .3);
            banner('ZONA DESPEJADA', t.done || 'Se abre el paso', 2.6); Snd.play('bugle'); saveCp();
          } else { const w = t.waves[a.wave++]; waveSpawn(w.k, w.n + (G.diff > 1 ? 1 : 0) - (G.diff < 1 ? 1 : 0), { pts: a.pts }); toast(`OLEADA ${a.wave} DE ${t.waves.length}`, '#f2d21b'); Snd.play('groan'); a.tm = 1.2; }
        }
      }
    }
  }
};

/* MADRID · 2 de mayo de 1808: defender el cañón; al acabar, el cañón abre la puerta del Congreso */
MISSIONS.madrid = {
  init() {
    const S = G.ms, c = this.c = thing('cannon'); if (S.st === undefined || S.st === 1) { S.st = 0; S.wave = 0; }
    props.push({ f: 'cannon', x: c.x, z: c.z, h: .95, w: .95 }); circles.push({ x: c.x, z: c.z, r: .34 }); this.t = 0;
  },
  update(dt) {
    const S = G.ms, c = this.c;
    if (S.st === 0 && Math.hypot(P.x - c.x, P.z - c.z) < 2.8) { S.st = 1; S.wave = 0; this.t = 2.6; banner('MADRID · 2 DE MAYO DE 1808', 'Defiende el cañón del parque de Monteleón', 3.4); Snd.play('bugle'); }
    else if (S.st === 1) {
      this.t -= dt;
      if (waveLeft() === 0 && this.t <= 0) {
        if (S.wave >= 3) {
          S.st = 2; const g = M.doors.find(d => d.tag === 'gate'); Snd.play('cannon'); G.white = .9; G.shake = 1;
          dlight(c.x, .6, c.z, 8, [2.2, 1.6, .8], .4); for (let i = 0; i < 8; i++) part({ x: c.x + rnd(-.2, .2), y: .5, z: c.z - .4, vz: -rnd(1, 3), vy: rnd(.2, 1), life: rnd(.6, 1.2), s: rnd(.5, 1), f: 'smoke', grow: 1, lit: true, a: .7 });
          setTimeout3(.25, () => { boom(g.x + .5, g.z + .9, 1.4, 0, true); openGate('gate'); banner('¡FUEGO!', 'La puerta del Congreso ha volado · +1 vida', 3.2); if (P.lives < 9) P.lives++; saveCp(); });
        } else { S.wave++; waveSpawn(S.wave === 1 ? ['walker'] : S.wave === 2 ? ['walker', 'runner', 'walker'] : ['walker', 'runner', 'shooter', 'walker', 'runner'], 4 + S.wave * 2); toast('OLEADA ' + S.wave + ' DE 3', '#f2d21b'); Snd.play('groan'); this.t = 1.2; }
      }
    }
  },
  obj() { const S = G.ms; return S.st === 0 ? { x: this.c.x, z: this.c.z, label: 'CAÑÓN' } : S.st === 1 ? { x: this.c.x, z: this.c.z, label: 'DEFIENDE EL CAÑÓN' } : null; },
  hud(g, W, H, u) { const S = G.ms; if (S.st === 1) txt(g, `OLEADA ${Math.max(1, S.wave)} DE 3 · QUEDAN ${waveLeft()}`, W / 2, 84 * u, 17 * u, '#f2d21b', 'center'); }
};

/* PARÍS · agosto de 1944: la orden era volar la ciudad. Cuatro cargas con el reloj en marcha */
MISSIONS.paris = {
  init() {
    const S = G.ms; if (S.st === undefined) { S.st = 0; S.done = []; S.time = [285, 240, 205][G.diff]; }
    this.b = thingsOf('bomb').map((t, i) => ({ t, i, k: 0, p: null, amb: false })); this.time = S.time; this.tick = 0;
    for (const b of this.b) if (!S.done.includes(b.i)) { b.p = { f: 'bomb', x: b.t.x, z: b.t.z, h: .62, w: .62, blink: true }; props.push(b.p); }
  },
  left() { return this.b.filter(b => !G.ms.done.includes(b.i)); },
  update(dt) {
    const S = G.ms; if (S.st === 2) return;
    if (S.st === 0) { S.st = 1; banner('PARÍS · AGOSTO DE 1944', '«¿Arde París?» Desactiva las 4 cargas antes de que estallen', 4.2); Snd.play('beep'); }
    this.time -= dt; S.time = this.time; this.tick -= dt;
    let near = null; for (const b of this.left()) if (Math.hypot(P.x - b.t.x, P.z - b.t.z) < 1.3) near = b;
    for (const b of this.b) if (b !== near) b.k = Math.max(0, b.k - dt * .4);
    this.cur = near;
    if (near) {
      if (!near.amb) { near.amb = true; waveSpawn(['runner', 'walker', 'runner'], 3 + (G.diff > 1 ? 1 : 0), { near: true }); Snd.play('groan'); }
      near.k += dt / 2.6; if (this.tick <= 0) { this.tick = .32; Snd.play('tick'); }
      if (near.k >= 1) {
        S.done.push(near.i); near.p.dead = true; Snd.play('defuse'); this.time += 30; S.time = this.time; sparks(near.t.x, .4, near.t.z, 8);
        if (this.left().length === 0) { S.st = 2; openGate('gate'); banner('PARÍS NO ARDE', 'El palacio está abierto · +1 vida', 3.2); if (P.lives < 9) P.lives++; Snd.play('bugle'); }
        else toast(`CARGA DESACTIVADA · ${S.done.length} DE ${this.b.length} · +30 s`, '#8affa0');
        saveCp();
      }
    } else if (this.time < 30 && this.tick <= 0) { this.tick = 1; Snd.play('beep'); }
    if (this.time <= 0) { this.time = 45; S.time = 45; banner('¡HA ESTALLADO UNA CARGA!', 'La onda te alcanza · date prisa con las demás', 2.6); Snd.play('boom'); G.white = .9; G.shake = 1; P.inv = 0; hurt(); }
  },
  obj() { const S = G.ms; if (S.st === 2) return null; let best = null, bd = 1e9; for (const b of this.left()) { const d = Math.hypot(b.t.x - P.x, b.t.z - P.z); if (d < bd) { bd = d; best = b; } } return best ? { x: best.t.x, z: best.t.z, label: 'CARGA' } : null; },
  hud(g, W, H, u) {
    const S = G.ms; if (S.st !== 1) return; const low = this.time < 30;
    txt(g, `CARGAS ${S.done.length}/${this.b.length} · ${fmtT(this.time)}`, W / 2, 84 * u, 18 * u, low && Math.sin(G.t * 10) > 0 ? '#ff5a4a' : '#f2d21b', 'center');
    if (this.cur) { bar(g, W, H * .7, u, this.cur.k, '#8affa0'); txt(g, 'DESACTIVANDO… NO TE MUEVAS', W / 2, H * .7 - 16 * u, 14 * u, '#8affa0', 'center'); }
  }
};

/* LONDRES · 5 de noviembre de 1605: la Conspiración de la Pólvora. Que no prendan los barriles del sótano */
MISSIONS.londres = {
  init() {
    const S = G.ms; if (S.st === undefined || S.st === 1) { S.st = 0; S.wave = 0; S.lost = []; }
    this.kegs = thingsOf('keg').map((t, i) => { const k = { t, i, alive: !S.lost.includes(i), p: null, c: null, ff: null }; if (k.alive) { k.p = { f: 'keg', x: t.x, z: t.z, h: .7, w: .7 }; k.c = { x: t.x, z: t.z, r: .26 }; props.push(k.p); circles.push(k.c); } return k; });
    this.t = 0; this.reg = M.region[cellAt(this.kegs[0].t.x, this.kegs[0].t.z)];
  },
  alive() { return this.kegs.filter(k => k.alive); },
  lose(k, e) {
    if (!k.alive) return; k.alive = false; G.ms.lost.push(k.i); k.p.dead = true; k.c.dead = true;
    boom(k.t.x, k.t.z, 2.4, 14, false); toast(`¡BARRIL PERDIDO! QUEDAN ${this.alive().length}`, '#ff5a4a');
    if (this.alive().length < 2 && G.ms.st === 1) failMission('EL PARLAMENTO HA VOLADO', 'Tienen que quedar al menos dos barriles');
  },
  torchUpd(e, dt) {
    const m = MISSIONS.londres;
    if (e.st === 'pain') { if (e.t <= 0) e.st = 'chase'; return; }
    if (!e.keg || !e.keg.alive) { const a = m.alive(); if (!a.length || G.ms.st !== 1) { e.upd = null; return; } e.keg = a.reduce((b, k) => Math.hypot(k.t.x - e.x, k.t.z - e.z) < Math.hypot(b.t.x - e.x, b.t.z - e.z) ? k : b); }
    const k = e.keg; if (!k.ff) k.ff = fieldTo(k.t.x, k.t.z);
    e.ph += dt * 9; if (Math.random() < dt * 8) part({ x: e.x + rnd(-.1, .1), y: .95, z: e.z + rnd(-.1, .1), vy: rnd(.3, .8), life: .35, s: .16, f: 'fire', add: true, grow: 1 });
    const d = Math.hypot(k.t.x - e.x, k.t.z - e.z);
    if (d < .85) { e.noDrop = true; e.dead = true; m.lose(k, e); return; }
    if (d < 1.6) steer(e, k.t.x, k.t.z, e.K.sp * DF().sp, dt); else followField(e, k.ff, e.K.sp * DF().sp, dt);
  },
  update(dt) {
    const S = G.ms;
    if (S.st === 0 && M.region[cellAt(P.x, P.z)] === this.reg) { S.st = 1; S.wave = 0; this.t = 3; banner('LONDRES · 5 DE NOVIEMBRE DE 1605', 'La Conspiración de la Pólvora: que no prendan los barriles', 3.6); Snd.play('bell'); }
    else if (S.st === 1) {
      this.t -= dt;
      if (waveLeft() === 0 && this.t <= 0) {
        if (S.wave >= 3) { S.st = 2; openGate('gate'); banner('PÓLVORA A SALVO', `${this.alive().length} barriles intactos · la cámara está abierta · +1 vida`, 3.4); if (P.lives < 9) P.lives++; Snd.play('bugle'); saveCp(); }
        else {
          S.wave++; const n = 2 + S.wave + (G.diff > 1 ? 1 : 0), al = this.alive(); toast(S.wave === 1 ? 'OLEADA 1 DE 3 · ANTORCHAS POR EL PATIO' : `OLEADA ${S.wave} DE 3 · POR EL PATIO Y POR LA ARMERÍA`, '#f2d21b'); Snd.play('groan'); this.t = 1.5;
          const pts = thingsOf('spawn').filter(t => S.wave > 1 || !t.side);
          for (let i = 0; i < n; i++) { const t = pts[(i * 3 + S.wave) % pts.length], e = spawnFoe('torch', t.x + rnd(-.3, .3), t.z + rnd(-.3, .3), { wave: true, noSnap: true, noDrop: i % 2 === 0, upd: this.torchUpd, keg: al[(i + S.wave) % al.length], awake: true, st: 'chase', torch: true }); puff(e.x, .5, e.z, 'smoke', 3, .5); }
          waveSpawn(['walker', 'runner'], S.wave, { near: true });
        }
      }
    }
  },
  onBoom(x, z, R) { if (G.ms.st > 1) return; for (const k of this.kegs) if (k.alive && Math.hypot(k.t.x - x, k.t.z - z) < R * .8 && Math.hypot(k.t.x - x, k.t.z - z) > .05) this.lose(k); },
  obj() {
    const S = G.ms; if (S.st === 0) return { x: this.kegs[2].t.x, z: this.kegs[2].t.z + 1, label: 'SÓTANO' }; if (S.st !== 1) return null;
    let best = null, bd = 1e9; for (const e of foes) if (e.torch && !e.dead) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; best = e; } }
    return best ? { x: best.x, z: best.z, label: 'ANTORCHA' } : { x: this.kegs[2].t.x, z: this.kegs[2].t.z + 1, label: 'DEFIENDE LA PÓLVORA' };
  },
  hud(g, W, H, u) { const S = G.ms; if (S.st === 1) txt(g, `OLEADA ${Math.max(1, S.wave)} DE 3 · BARRILES ${this.alive().length}/5 (MÍNIMO 2)`, W / 2, 84 * u, 16 * u, this.alive().length < 3 ? '#ff5a4a' : '#f2d21b', 'center'); }
};

/* WASHINGTON · 24 de agosto de 1814: los casacas rojas vienen a quemar la capital. Aguanta en la torreta */
MISSIONS.washington = {
  init() {
    const S = G.ms, t = this.tu = thing('turret'); if (S.st === undefined || S.st === 1) { S.st = 0; S.wave = 0; }
    this.t = 0; this.p = null; this.c = null;
    if (S.st === 0) { this.p = { f: 'turret', x: t.x, z: t.z, h: .95, w: .95 }; this.c = { x: t.x, z: t.z, r: .3 }; props.push(this.p); circles.push(this.c); } else this.mount(true);
  },
  mount(quiet) { const t = this.tu; P.mount = t; P.x = t.x; P.z = t.z; P.vx = P.vz = 0; if (this.p) { this.p.dead = true; this.c.dead = true; } if (!quiet) { Snd.play('clank'); P.a = N_; } },
  update(dt) {
    const S = G.ms, t = this.tu;
    if (P.mount) { P.x = t.x; P.z = t.z; }
    if (S.st === 0 && Math.hypot(P.x - t.x, P.z - t.z) < 1.05) { saveCp(t.x, t.z, N_); this.mount(); S.st = 1; S.wave = 0; this.t = 3.2; banner('WASHINGTON · 24 DE AGOSTO DE 1814', 'Vienen a quemar la capital: aguanta en la torreta', 3.6); Snd.play('bugle'); }
    else if (S.st === 1) {
      this.t -= dt;
      if (waveLeft() === 0 && this.t <= 0) {
        if (S.wave >= 3) { S.st = 2; this.t = 2.5; banner('LA CAPITAL AGUANTA', 'Algo se acerca por el aire… · +1 vida', 2.6); if (P.lives < 9) P.lives++; Snd.play('bugle'); saveCp(t.x, t.z, P.a); }
        else { S.wave++; const ks = S.wave === 1 ? ['walker', 'torch'] : S.wave === 2 ? ['walker', 'torch', 'shooter', 'torch'] : ['torch', 'walker', 'shooter', 'tank', 'torch', 'walker']; waveSpawn(ks, 4 + S.wave * 2 + (G.diff ? 1 : 0)); if (S.wave === 3) { waveSpawn(['torch', 'walker'], 2 + (G.diff ? 1 : 0), { at: 'spawn2' }); toast('OLEADA 3 DE 3 · ¡TAMBIÉN POR DETRÁS!', '#ff8a6a'); } else toast('OLEADA ' + S.wave + ' DE 3', '#f2d21b'); Snd.play('groan'); this.t = 1.2; }
      }
    } else if (S.st === 2) this.t -= dt;
  },
  bossGate() { return G.ms.st === 2 && this.t <= 0; },
  bossInit(e) { const t = this.tu; e.home = { x: t.x, z: t.z - 1.5, r: 5.6 }; e.orb = -PI / 2; },
  mounted(dt) {
    const p = P;
    if (Ctl.fire && p.cd <= 0) {
      p.cd = .07; Snd.play('mg'); p.kick = Math.min(1, p.kick + .3); p.flash = .8; wakeNoise(12);
      const tg = aimTarget(.12, 26), aim = tg ? Math.atan2(tg.z - p.z, tg.x - p.x) : p.a; dlight(p.x + Math.cos(p.a) * .5, .7, p.z + Math.sin(p.a) * .5, 4.5, [1.6, 1.2, .6], .06);
      shootRay(aim + rnd(-.03, .03), 26, 1.45);
      for (const s of shots) { if (s.dead) continue; const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < 14 && Math.abs(angDiff(Math.atan2(s.z - p.z, s.x - p.x), aim)) < .2 + .25 / Math.max(1, d)) { s.dead = true; puff(s.x, s.y, s.z, 'smoke', 3, .3); sparks(s.x, s.y, s.z, 4); } }
    }
  },
  wpn() { return { name: 'LA ENMIENDA' }; },
  obj() { const S = G.ms; return S.st === 0 ? { x: this.tu.x, z: this.tu.z, label: 'TORRETA' } : null; },
  hud(g, W, H, u) { const S = G.ms; if (S.st === 1) txt(g, `OLEADA ${Math.max(1, S.wave)} DE 3 · QUEDAN ${waveLeft()}`, W / 2, 30 * u, 17 * u, '#f2d21b', 'center'); }
};

/* TOKIO · los 47 ronin (Edo, 1703): a katana, que no quede ni uno; después, el Shogun */
MISSIONS.tokio = {
  init() { const S = G.ms; if (S.st === undefined) S.st = 0; this.total = thingsOf('foe').filter(t => t.tag !== 'pre').length; this.said = false; this.k = 0; this.due = false; },
  onKill(e) { if (e.sid && e.tag !== 'pre' && ++this.k % 8 === 0) this.due = true; },
  left() { let n = 0; for (const e of foes) if (!e.dead && e.sid && !e.boss && e.tag !== 'pre') n++; return n; },
  update() {
    const S = G.ms;
    if (S.st === 0 && !this.said) { this.said = true; if (!G.cp) banner('TOKIO · LOS 47 RONIN', 'Edo, 1703: que no quede ni uno. Después, el Shogun', 4); }
    if (this.due && S.st === 0 && !P.dead && !foes.some(e => e.awake && !e.dead && Math.hypot(e.x - P.x, e.z - P.z) < 7)) { this.due = false; saveCp(); toast('PUNTO DE CONTROL · ' + (this.total - this.left()) + ' DE ' + this.total, '#8affa0'); Snd.play('pick'); }
    if (S.st === 0 && this.left() === 0) { S.st = 1; openGate('gate'); banner('LOS 47 HAN CAÍDO', 'La torre del Shogun está abierta · +1 vida', 3.4); if (P.lives < 9) P.lives++; Snd.play('taiko'); saveCp(); }
  },
  obj() {
    if (G.ms.st !== 0) return null; let best = null, bd = 1e9; for (const e of foes) if (!e.dead && e.sid && !e.boss && e.tag !== 'pre') { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; best = e; } }
    return best ? { x: best.x, z: best.z, label: 'RONIN' } : null;
  },
  hud(g, W, H, u) { if (G.ms.st === 0) txt(g, `CAÍDOS ${this.total - this.left()} DE ${this.total}`, W / 2, 84 * u, 17 * u, '#f2d21b', 'center'); }
};
