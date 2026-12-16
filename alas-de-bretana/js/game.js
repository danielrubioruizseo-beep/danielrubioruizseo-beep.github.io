'use strict';
// Motor: simulación, combate, cámara, luz dinámica, transiciones poéticas y composición final.

(() => {
  const $ = (id) => document.getElementById(id);
  const app = $('app'), canvas = $('view'), M = canvas.getContext('2d');
  const A = mkCanvas(2, 2), Ac = A.getContext('2d');        // arte sin iluminar
  const B = mkCanvas(2, 2), Bc = B.getContext('2d');        // copia para recuperar la transparencia
  const Lcv = mkCanvas(2, 2), Lx = Lcv.getContext('2d');    // mapa de luz de la vista
  let viewW = 800, S = 1, vignette = null, grainPat = null;

  const GRAV = 1600, RUN = 240, JUMP = 530, STEP = 1 / 120, STAND_H = 72, SLIDE_H = 34;
  const sfx = audio.sfx;
  const sign = (v) => (v < 0 ? -1 : 1);
  const approach = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));

  const G = { state: 'title', stage: 0, act: 0, time: 0, playTime: 0, deaths: 0, checkpoint: -1, tension: 0, hitstop: 0, respawn: -1, dawn: 0, endT: 0, poemT: 0, poem: -1,
    bossDown: false, bellT: 4, breathT: 2, hudT: 0, told: {}, plumes: {} };
  const cam = { x: 0, y: 0, lookX: 60, groundY: L.start.y, shake: 0 };
  const parts = [], flashes = [], bolts = [];
  let crown = null, bird = null, rowena = null, flies = [];

  // ---------------------------------------------------------------- Personajes
  function makeFigure(skinName, x, y) {
    const skin = SKINS[skinName];
    const e = { x, y, vx: 0, vy: 0, hw: 10 * skin.scale, h: STAND_H * skin.scale, dir: 1, onGround: true, hitWall: 0, skin, pose: POSE.idle(0), J: null,
      swordOut: false, flash: 0, st: 0, state: 'move', runPh: 0, trail: [], reach: 52 };
    e.J = solveJoints(e.pose, skin.blade); capeInit(e);
    return e;
  }
  const pl = makeFigure('eamon', L.start.x, L.start.y);
  Object.assign(pl, { hp: 4, maxHp: 4, drawn: false, coyote: 0, peakY: pl.y, inv: 0, grabCool: 0, ledge: null, rope: null, strikeKind: 0, strikeHit: false, strikeId: 0, queued: false,
    blocking: false, blockT: 0, calm: 0, hop: 0, landT: 0, slideCool: 0, autoX: 0, autoSp: 104, fastT: 0, fastD: 1, deadKind: 'die',
    wallT: 0, wallD: 0, wallLock: 0, wallS: false, wj: 0, noCut: 0, plat: null, gust: 0 });

  const CFG = {
    guard: { hp: 3, speed: 96, reach: 56, windup: 0.56, recover: 0.62, cool: [0.5, 1.2], block: 0.3, dmg: 1, see: 340 },
    lancer: { hp: 3, speed: 84, reach: 86, windup: 0.7, recover: 0.82, cool: [0.6, 1.3], block: 0.12, dmg: 1, see: 380, thrust: true },
    sergeant: { hp: 4, speed: 122, reach: 60, windup: 0.46, recover: 0.52, cool: [0.35, 0.9], block: 0.5, dmg: 1, see: 380 },
    archer: { hp: 2, speed: 70, reach: 44, windup: 0.95, recover: 1.5, cool: [0.3, 0.8], block: 0, dmg: 1, see: 640, ranged: true },
    shield: { hp: 3, speed: 84, reach: 58, windup: 0.6, recover: 0.78, cool: [0.6, 1.3], block: 0, dmg: 1, see: 360, shield: true },
    brute: { hp: 5, speed: 62, reach: 92, windup: 0.95, recover: 1.25, cool: [0.7, 1.4], block: 0, dmg: 2, see: 400, heavy: 1 },
    captain: { hp: 8, speed: 126, reach: 66, windup: 0.5, recover: 0.6, cool: [0.3, 0.8], block: 0.55, dmg: 1, see: 420, combo: 0.7, feint: 0.25, boss: 'CAPITÁN DE LA GUARDIA' },
    king: { hp: 12, speed: 128, reach: 80, windup: 0.52, recover: 0.64, cool: [0.3, 0.8], block: 0.6, dmg: 1, see: 640, combo: 0.6, feint: 0.4, boss: 'REY ALDRED' },
    // sin el manto: más rápido, embiste desde lejos y a veces descarga un golpe que no se puede parar
    king2: { hp: 12, speed: 150, reach: 80, windup: 0.44, recover: 0.6, cool: [0.25, 0.65], block: 0.6, dmg: 1, see: 640, combo: 0.7, feint: 0.3, heavy: 0.3, lunge: true, boss: 'REY ALDRED' },
  };
  let foes = [], boss = null, npcs = [];
  function spawnFoes() {
    foes = L.enemies.map((d) => {
      const e = makeFigure(d.type, d.x, d.y);
      Object.assign(e, { def: d, cfg: CFG[d.type], type: d.type, hp: CFG[d.type].hp, state: 'patrol', pdir: hash2(d.x, 3) < 0.5 ? -1 : 1, pause: 0, min: d.min, max: d.max, cool: 0, lost: 0, kind: 0, hit: false, seenStrike: -1, comboLeft: 0, deadKind: 'die', gone: false, chain: 0, parried: 0, wu: 0, heavy: false, lunge: false, loaded: false, guardUp: false, phase2: false });
      e.reach = e.cfg.reach; e.dir = e.pdir;
      // Correa: ningún soldado persigue más allá de dos losas de su ronda, ni espera al borde mismo de un salto.
      const row = Math.round(d.y / T), walk = (x) => tileAt(x, row) === SOLID && !isSolid(x, row - 1) && !isSolid(x, row - 2) && tileAt(x, row - 1) !== SPIKE;
      let a = Math.floor(d.x / T), c = a; while (a > 0 && walk(a - 1)) a--; while (c < LW - 1 && walk(c + 1)) c++;
      const edgeL = !isSolid(a - 1, row - 1), edgeR = !isSolid(c + 1, row - 1);
      e.lo = Math.min(d.min, Math.max(d.min - 2 * T, edgeL ? (a + 2) * T : -1e9)); e.hi = Math.max(d.max, Math.min(d.max + 2 * T, edgeR ? (c - 1) * T : 1e9));
      return e;
    });
    boss = foes.find((f) => f.cfg.boss) || null; if (boss) $('bossName').textContent = boss.cfg.boss;
    npcs = L.npcs.map((d) => { const e = makeFigure(d.skin, d.x, d.y); e.dir = d.dir; e.poseKind = d.pose; e.pose = d.pose === 'kneel' ? POSE.kneel(0) : POSE.idle(0); e.J = solveJoints(e.pose, e.skin.blade); return e; });
  }

  // ---------------------------------------------------------------- Partículas
  function spawn(o) { if (parts.length < 800) { o.max = o.life; parts.push(o); } }
  function sparks(x, y, n, dx = 0) {
    for (let i = 0; i < n; i++) spawn({ k: 'spark', x, y, vx: rand(-200, 200) + dx * 140, vy: rand(-280, 40), life: rand(0.15, 0.45), g: 900 });
    flashes.push({ x, y, r: 170, life: 0.14, max: 0.14 });
  }
  function dust(x, y, n, vx = 0) { for (let i = 0; i < n; i++) spawn({ k: 'dust', x: x + rand(-7, 7), y: y - rand(0, 4), vx: rand(-34, 34) + vx, vy: rand(-42, -6), life: rand(0.35, 0.8), size: rand(9, 20), g: -18 }); }
  function blood(x, y, dir) { for (let i = 0; i < 4; i++) spawn({ k: 'drop', x, y, vx: dir * rand(40, 190) + rand(-30, 30), vy: rand(-200, -20), life: rand(0.3, 0.6), g: 1100 }); }
  function debris(x, y, n, wood) { for (let i = 0; i < n; i++) spawn({ k: 'debris', x: x + rand(-20, 20), y: y + rand(-6, 14), vx: rand(-70, 70), vy: rand(-120, 30), life: rand(0.6, 1.2), size: rand(2.5, 6.5), g: 1300, rot: rand(TAU), wood }); }
  function flame(x, y, w, power, dt) {
    let n = 46 * power * dt; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) spawn({ k: 'flame', x: x + rand(-w, w), y: y + rand(-2, 2), vx: rand(-9, 9), vy: -rand(34, 78) * (0.7 + power * 0.3), life: rand(0.3, 0.62), size: rand(7, 12) * (0.8 + power * 0.25), g: -60 });
    if (Math.random() < 1.6 * power * dt) spawn({ k: 'ember', x: x + rand(-w, w), y: y - 6, vx: rand(-16, 16), vy: -rand(40, 90), life: rand(0.9, 2.2), g: -14, ph: rand(TAU) });
  }
  function updateParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt;
      if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
      p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'ember') p.x += Math.sin(G.time * 5 + p.ph) * 14 * dt;
      if (p.k === 'debris' || p.k === 'drop' || p.k === 'blade') { if (isSolid(Math.floor(p.x / T), Math.floor(p.y / T))) { p.vy *= -0.25; p.vx *= 0.5; p.y -= 2; if (p.k === 'drop') p.life = Math.min(p.life, 0.08); if (p.k === 'blade') p.spin = 0; } }
    }
    for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].life -= dt; if (flashes[i].life <= 0) flashes.splice(i, 1); }
  }

  // ---------------------------------------------------------------- Física
  function gateRect(g) { const h = g.h * T; return { x0: g.tx * T + 8, x1: g.tx * T + T - 8, y0: g.ty * T, y1: g.ty * T + h - g.open * (h - 10) }; }
  function moveBody(e, dt) {
    e.hitWall = 0;
    let nx = e.x + e.vx * dt;
    if (e.vx !== 0) {
      const d = e.vx > 0 ? 1 : -1, tx = Math.floor((nx + d * e.hw) / T);
      const ty0 = Math.floor((e.y - e.h + 0.5) / T), ty1 = Math.floor((e.y - 0.5) / T);
      for (let ty = ty0; ty <= ty1; ty++) if (isSolid(tx, ty)) { nx = d > 0 ? tx * T - e.hw - 0.01 : (tx + 1) * T + e.hw + 0.01; e.vx = 0; e.hitWall = d; break; }
    }
    for (const g of L.gates) {
      const r = gateRect(g); if (r.y1 - r.y0 < 12) continue;
      if (e.y - e.h < r.y1 && e.y > r.y0 && nx + e.hw > r.x0 && nx - e.hw < r.x1) {
        if (e.x <= (r.x0 + r.x1) / 2) { nx = r.x0 - e.hw - 0.01; if (e.vx > 0) { e.vx = 0; e.hitWall = 1; } } else { nx = r.x1 + e.hw + 0.01; if (e.vx < 0) { e.vx = 0; e.hitWall = -1; } }
      }
    }
    e.x = nx;
    let ny = e.y + e.vy * dt; e.onGround = false;
    const tx0 = Math.floor((e.x - e.hw + 0.5) / T), tx1 = Math.floor((e.x + e.hw - 0.5) / T);
    if (e.vy >= 0) {
      const ty = Math.floor(ny / T);
      for (let tx = tx0; tx <= tx1; tx++) if (isSolid(tx, ty) && ny - ty * T < 26) { ny = ty * T; e.vy = 0; e.onGround = true; break; }
    } else {
      const ty = Math.floor((ny - e.h) / T);
      for (let tx = tx0; tx <= tx1; tx++) if (isSolid(tx, ty)) { ny = (ty + 1) * T + e.h + 0.01; e.vy = 0; break; }
    }
    e.y = ny;
  }
  function onSpikes(e) {
    const ty = Math.floor((e.y - 3) / T);
    for (const ox of [-6, 6]) { const tx = Math.floor((e.x + ox) / T); if (tileAt(tx, ty) === SPIKE && e.y > (ty + 1) * T - 27) return true; }
    return false;
  }
  function headBlocked(p) { // ¿cabría de pie?
    const ty0 = Math.floor((p.y - STAND_H + 0.5) / T), ty1 = Math.floor((p.y - SLIDE_H - 1) / T);
    for (let ty = ty0; ty <= ty1; ty++) for (const tx of [Math.floor((p.x - p.hw + 0.5) / T), Math.floor((p.x + p.hw - 0.5) / T)]) if (isSolid(tx, ty)) return true;
    for (const b of L.blades) { // bajo una cuchilla alta no hay sitio para ponerse en pie
      const low = b.ay + b.len + 22;
      if (low > p.y - STAND_H && low <= p.y - SLIDE_H + 2 && Math.abs(b.ay + b.len - p.y) < 120 && Math.abs(b.ax - p.x) < Math.sin(b.amp) * b.len + 44) return true;
    }
    return false;
  }

  // Plataformas móviles: tablones colgados y palas de noria. Solo se pisan por arriba.
  function updatePlats() {
    for (const m of L.plats) {
      const ox = m.x, oy = m.y;
      if (m.type === 'orb') { const a = G.time * m.sp + m.ph; m.x = m.cx + Math.cos(a) * m.r; m.y = m.cy + Math.sin(a) * m.r; }
      else { const u = clamp((0.5 - 0.5 * Math.cos((G.time / m.period) * TAU + m.ph)) * 1.3 - 0.15, 0, 1); m.x = m.bx + m.dx * u; m.y = m.by + m.dy * u; } // se detiene un momento en cada extremo
      m.sx = m.x - ox; m.sy = m.y - oy;
    }
  }
  function ridePlats(e, y0) {
    let on = null;
    if (e.vy >= 0) for (const m of L.plats) {
      if (e.x + e.hw < m.x - m.w / 2 + 2 || e.x - e.hw > m.x + m.w / 2 - 2) continue;
      if (isSolid(Math.floor(e.x / T), Math.floor((m.y - 2) / T))) continue; // la pala se hunde en el suelo
      if (e.plat === m ? Math.abs(e.y - m.y) < 16 + Math.abs(m.sy) * 2 : y0 <= m.y - m.sy + 3 && e.y >= m.y - 1) { on = m; break; }
    }
    if (on) {
      e.y = on.y; e.vy = 0; e.onGround = true;
      if (on.sx) { const nx = e.x + on.sx, tx = Math.floor((nx + sign(on.sx) * e.hw) / T); if (!isSolid(tx, Math.floor((e.y - 4) / T)) && !isSolid(tx, Math.floor((e.y - e.h + 2) / T))) e.x = nx; }
    }
    e.plat = on;
  }

  // ---------------------------------------------------------------- Jugador
  function setState(p, s) { p.state = s; p.st = 0; }
  function nearestFoe(p, range) {
    let best = null, bd = range;
    for (const e of foes) { if (e.state === 'dead') continue; const d = Math.abs(e.x - p.x); if (d < bd && Math.abs(e.y - p.y) < 90) { bd = d; best = e; } }
    return best;
  }
  function tryGrab(p) {
    if (p.vy < -380 || p.grabCool > 0 || input.my > 0.5) return false;
    const dir = p.dir;
    if (!(input.mx * dir > 0.2 || p.vx * dir > 30 || p.hitWall === dir)) return false;
    const wtx = Math.floor((p.x + dir * (p.hw + 3)) / T), top = p.y - p.h, t0 = Math.floor(top / T);
    for (let ty = t0; ty <= t0 + 1; ty++) {
      const ly = ty * T;
      if (top < ly - 10 || top > ly + 24) continue;
      if (!isSolid(wtx, ty) || isSolid(wtx, ty - 1) || isSolid(wtx, ty - 2) || tileAt(wtx, ty - 1) === SPIKE) continue;
      if (isSolid(wtx - dir, ty - 1) || isSolid(wtx - dir, ty) || isSolid(wtx - dir, ty + 1)) continue;
      const wx = dir > 0 ? wtx * T : (wtx + 1) * T;
      p.ledge = { x: wx, y: ly, dir, tx: wtx, ty };
      p.x = wx - dir * (p.hw + 0.02); p.y = ly + 8 + p.h; p.vx = p.vy = 0;
      setState(p, 'hang'); sfx.grab(); dust(wx, ly, 3);
      return true;
    }
    return false;
  }
  // Maromas: se agarran en el aire y devuelven el impulso.
  function tryRope(p) {
    if (p.grabCool > 0 || input.my > 0.5) return false;
    for (const r of L.ropes) {
      const dx = Math.sin(r.th), dy = Math.cos(r.th), rx = p.x - r.ax, ry = p.y - 64 - r.ay, s = rx * dx + ry * dy;
      if (s < r.len * 0.42 || s > r.len + 4 || Math.abs(rx * dy - ry * dx) > 22) continue;
      r.r = clamp(s, r.len * 0.42, r.len - 8); r.th = Math.atan2(rx, ry);
      r.om = (p.vx * Math.cos(r.th) - p.vy * Math.sin(r.th)) / r.r;
      if (Math.abs(r.om) < 1.15) r.om = sign(p.vx || p.dir) * 1.15;
      p.rope = r; setState(p, 'swing'); sfx.grab(); sfx.rope();
      return true;
    }
    return false;
  }
  function startStrike(p) {
    setState(p, 'strike'); p.strikeHit = false; p.queued = false; p.strikeId++; p.blocking = false; input.swordBuf = 0; sfx.swing();
  }
  function hurtPlayer(n, fromX, kb = 230) {
    const p = pl;
    if (p.inv > 0 || p.state === 'dead' || G.state !== 'play') return;
    p.hp -= n; p.flash = 1; cam.shake = Math.max(cam.shake, 7); blood(p.x, p.y - 44, sign(p.x - fromX)); G.hitstop = 0.06;
    if (p.state === 'slide') p.h = STAND_H; p.rope = null;
    if (p.hp <= 0) { killPlayer('die'); p.vx = sign(p.x - fromX) * 160; }
    else { setState(p, 'hurt'); p.vx = sign(p.x - fromX) * kb; p.vy = -130; p.inv = 0.75; p.blocking = false; sfx.hurt(); }
    updateHud();
  }
  function killPlayer(kind) {
    const p = pl; if (p.state === 'dead') return;
    p.hp = 0; p.h = STAND_H; p.rope = null; setState(p, 'dead'); p.deadKind = kind; p.blocking = false; G.deaths++; G.respawn = 1.7; sfx.die(); updateHud();
  }
  function flyBlade(e) { spawn({ k: 'blade', x: e.x + e.dir * 14, y: e.y - 56, vx: -e.dir * rand(120, 220), vy: -rand(260, 360), life: 3.5, g: 1100, rot: rand(TAU), spin: 14, len: e.skin.blade }); }
  function foeDown(e) { if (!G.told.sheathe) { G.told.sheathe = true; setTimeout(() => showHint('sheathe'), 900); } }
  // Ni el capitán ni el rey mueren: uno rinde la espada; el otro cae de rodillas y su corona rueda sin gloria.
  function bossFalls(e) {
    setState(e, 'dead'); e.noWeapon = true; e.hp = 0; G.bossDown = true; flyBlade(e); sfx.die(); G.hitstop = 0.25; cam.shake = 10;
    if (e.type === 'king') { e.deadKind = 'kneel'; e.noCrown = true; crown = { x: e.x, y: e.y - 84, vx: pl.dir * 170, vy: -280, rot: 0, bounces: 0 }; sfx.crown(); toast('EL REY HA CAÍDO'); }
    else { e.deadKind = 'yield'; sfx.disarm(); toast('EL CAPITÁN RINDE LA ESPADA'); }
    for (const g of L.gates) if (g.boss) { g.timer = 1e9; sfx.gate(); }
  }
  function kingRage(e) { // a media vida, Aldred arroja el manto
    e.phase2 = true; e.cfg = CFG.king2; e.cape = null; e.chain = 0; e.comboLeft = 0; e.armor = false; setState(e, 'stagger'); e.st = 0.3;
    cam.shake = 10; G.hitstop = 0.2; sfx.rage(); toast('EL REY ARROJA EL MANTO'); setTimeout(() => showHint('king2', 8), 700);
    for (let i = 0; i < 16; i++) spawn({ k: 'debris', x: e.x + rand(-14, 14), y: e.y - rand(30, 80), vx: -e.dir * rand(40, 220), vy: rand(-220, -40), life: rand(0.7, 1.3), size: rand(4, 8), g: 500, rot: rand(TAU), cloth: true });
  }
  function damageFoe(e, n, dir, hx, hy) {
    const big = !!e.cfg.boss;
    e.hp -= n; e.chain++; e.flash = 1; e.vx = dir * (big || e.type === 'brute' ? 130 : 220); blood(hx, hy, dir); sparks(hx, hy, 5, dir); sfx.hit(); cam.shake = Math.max(cam.shake, 5); G.hitstop = 0.07;
    if (e.hp <= 0) { if (big) bossFalls(e); else { setState(e, 'dead'); e.deadKind = 'die'; e.loaded = false; sfx.die(); foeDown(e); } return; }
    if (e.type === 'king' && !e.phase2 && e.hp <= 6) { kingRage(e); return; }
    if (!((e.armor || (big && Math.random() < 0.5)) && (e.state === 'windup' || e.state === 'strike'))) { setState(e, 'hurt'); e.loaded = false; }
  }
  const openGuard = (e) => e.state === 'stagger' || e.state === 'recover' || e.state === 'hurt' || e.state === 'strike';
  function playerHit() {
    const p = pl; let hitAny = false;
    for (const e of foes) {
      if (e.state === 'dead') continue;
      const dx = e.x - p.x;
      if (sign(dx) !== p.dir && Math.abs(dx) > 10) continue;
      if (Math.abs(dx) > p.reach + e.hw || Math.abs(e.y - p.y) > 54) continue;
      const hx = lerp(p.x, e.x, 0.6), hy = p.y - 46;
      // tras dos golpes seguidos el enemigo se cubre y responde: machacar el botón no basta
      const forced = e.chain >= (e.phase2 ? 1 : 2) && e.state !== 'stagger' && !e.cfg.ranged; // sin el manto, el rey responde a cada tajo
      const shielded = !!e.cfg.shield && !openGuard(e); // el escudo solo se abre cuando su dueño falla o es desviado
      if ((forced || shielded || e.state === 'block' || (e.state === 'windup' && e.cfg.boss && Math.random() < 0.35)) && e.dir === -p.dir) {
        sparks(hx, hy, 12, -p.dir); sfx.clash(); p.vx = -p.dir * 150; e.vx = p.dir * 70; cam.shake = Math.max(cam.shake, 3); G.hitstop = 0.04; hitAny = true;
        if (forced) { setState(e, 'block'); e.st = 0.2; e.chain = 0; e.cool = 0; e.riposte = true; }
        else if (shielded && !G.told.shield) { G.told.shield = true; showHint('shield', 8); }
        continue;
      }
      damageFoe(e, 1, p.dir, hx, hy); hitAny = true;
    }
    for (const b of L.bows) { // una ballesta se rompe de un tajo
      if (b.broken || Math.abs(b.x - p.x) > p.reach + 12 || sign(b.x - p.x) !== p.dir || Math.abs(b.fy - p.y) > 40) continue;
      b.broken = true; debris(b.x, b.y, 8, true); sparks(b.x, b.y, 6, p.dir); sfx.chop(); cam.shake = Math.max(cam.shake, 4); hitAny = true;
    }
    for (const lg of L.logs) { // el tronco seco cae al segundo tajo
      if (lg.fallen || lg.t >= 0 || Math.abs(lg.x - p.x) > p.reach + 16 || sign(lg.x - p.x) !== p.dir || Math.abs(lg.y - p.y) > 40) continue;
      lg.hp--; lg.shake = 0.3; debris(lg.x, lg.y - 30, 7, true); sfx.chop(); cam.shake = Math.max(cam.shake, 4); G.hitstop = 0.05; hitAny = true;
      if (lg.hp <= 0) { lg.t = 0; sfx.logFall(); }
    }
    for (const d of L.drops) { // un tajo en el amarre y la carga cae
      if (d.t >= 0 || Math.abs(d.tieX - p.x) > p.reach + 14 || sign(d.tieX - p.x) !== p.dir || Math.abs(d.tieY + 44 - p.y) > 50) continue;
      d.t = 0; d.vy = 0; sparks(d.tieX, d.tieY, 6, p.dir); debris(d.tieX, d.tieY, 4, true); sfx.chop(); cam.shake = Math.max(cam.shake, 3); hitAny = true;
    }
    return hitAny;
  }

  function updatePlayer(dt) {
    const p = pl; p.st += dt;
    p.inv = Math.max(0, p.inv - dt); p.grabCool = Math.max(0, p.grabCool - dt); p.flash = Math.max(0, p.flash - dt * 5); p.landT = Math.max(0, p.landT - dt); p.slideCool = Math.max(0, p.slideCool - dt);
    const mx = input.mx, my = input.my, wasGround = p.onGround;
    if (p.onGround && Math.abs(p.vx) > 150) { p.fastT = 0.2; p.fastD = sign(p.vx); } else p.fastT = Math.max(0, p.fastT - dt); // margen para deslizarse aunque el joystick pase por el centro
    p.noCut = Math.max(0, p.noCut - dt); p.wallT = Math.max(0, p.wallT - dt); p.wallS = false;
    if (p.onGround) { p.wallLock = 0; p.wallT = 0; p.wj = 0; }
    else if (p.state === 'move') { // ¿roza un muro? Sirve de apoyo para impulsarse hacia el de enfrente
      for (const d of [1, -1]) {
        const tx = Math.floor((p.x + d * (p.hw + 2.5)) / T);
        if (!isSolid(tx, Math.floor((p.y - 14) / T)) || !isSolid(tx, Math.floor((p.y - 58) / T))) continue;
        if (mx * d > 0.2 || p.hitWall === d) { p.wallT = 0.15; p.wallD = d; p.wallS = p.vy > 0 && mx * d > 0.2; }
      }
    }

    if (p.state === 'hang') {
      p.vx = p.vy = 0;
      if (!isSolid(p.ledge.tx, p.ledge.ty)) { setState(p, 'move'); return; }
      if (p.st > 0.12 && (my < -0.5 || input.jumpBuf > 0)) { input.jumpBuf = 0; setState(p, 'climb'); p.cx0 = p.x; p.cy0 = p.y; sfx.climb(); }
      else if (my > 0.6) { setState(p, 'move'); p.grabCool = 0.35; p.peakY = p.y; }
      return;
    }
    if (p.state === 'climb') {
      const u = Math.min(1, p.st / 0.62), l = p.ledge;
      p.y = lerp(p.cy0, l.y, ease(u / 0.6)); p.x = lerp(p.cx0, l.x + l.dir * (p.hw + 6), ease((u - 0.3) / 0.6));
      if (u >= 1) { p.x = l.x + l.dir * (p.hw + 6); p.y = l.y; p.onGround = true; p.peakY = p.y; setState(p, 'move'); }
      return;
    }
    if (p.state === 'swing') {
      const r = p.rope, th0 = r.th;
      r.om += (-(GRAV / r.r) * Math.sin(r.th) + mx * 1.9 * Math.cos(r.th) - r.om * 0.22) * dt;
      r.th += r.om * dt;
      if (Math.abs(r.th) > 1.15) { r.th = sign(r.th) * 1.15; r.om *= -0.3; }
      let nx = r.ax + Math.sin(r.th) * r.r, ny = r.ay + Math.cos(r.th) * r.r + 64;
      if (isSolid(Math.floor((nx + sign(r.om) * p.hw) / T), Math.floor((ny - 8) / T)) || isSolid(Math.floor(nx / T), Math.floor((ny - 50) / T))) { r.th = th0; r.om *= -0.35; nx = r.ax + Math.sin(r.th) * r.r; ny = r.ay + Math.cos(r.th) * r.r + 64; }
      p.x = nx; p.y = ny; p.vx = r.om * r.r * Math.cos(r.th); p.vy = -r.om * r.r * Math.sin(r.th); p.onGround = false; p.peakY = p.y;
      if (Math.abs(mx) > 0.2) p.dir = sign(mx); else if (Math.abs(r.om) > 0.2) p.dir = sign(r.om);
      p.ledge = { x: nx, y: ny - 64 };
      if (input.jumpBuf > 0 && p.st > 0.1) { input.jumpBuf = 0; p.vx = p.vx + p.dir * 130; p.vy = Math.min(p.vy, 0) - 400; p.rope = null; p.grabCool = 0.6; r.om *= 0.5; setState(p, 'move'); sfx.jump(); }
      else if (my > 0.6 && p.st > 0.25) { p.rope = null; p.grabCool = 0.6; setState(p, 'move'); }
      return;
    }

    let target = 0, accel = p.onGround ? 2100 : 1500, control = true;
    switch (p.state) {
      case 'move':
        if (p.wj > 0) { p.wj -= dt; control = false; }
        else { if (Math.abs(mx) > 0.15) p.dir = sign(mx); target = mx * RUN; }
        if (input.jumpBuf > 0 && (p.onGround || p.coyote > 0)) { p.vy = -JUMP; p.onGround = false; p.coyote = 0; input.jumpBuf = 0; sfx.jump(); dust(p.x, p.y, 3); }
        else if (input.jumpBuf > 0 && p.wallT > 0 && p.wallLock !== p.wallD) { // impulso contra el muro
          const d = p.wallD; input.jumpBuf = 0; p.vx = -d * 270; p.vy = -520; p.dir = -d; p.wallLock = d; p.wallT = 0; p.wj = 0.16; p.noCut = 0.34; p.wallS = false;
          sfx.kick(); dust(p.x + d * p.hw, p.y - 26, 4, -d * 40);
        }
        else if (p.onGround && my > 0.5 && p.fastT > 0 && p.slideCool <= 0) { setState(p, 'slide'); p.h = SLIDE_H; p.vx = p.fastD * 340; p.dir = p.fastD; p.fastT = 0; sfx.slide(); dust(p.x, p.y, 5, -p.dir * 30); }
        else if (input.swordBuf > 0 && p.onGround) { input.swordBuf = 0; setState(p, 'draw'); sfx.draw(); }
        break;
      case 'slide': {
        control = false;
        const low = headBlocked(p);
        p.vx = approach(p.vx, p.dir * (low ? 150 : 90), 460 * dt);
        if (low && p.hitWall) { p.dir *= -1; p.vx = p.dir * 150; }
        if (Math.random() < dt * 22) dust(p.x - p.dir * 12, p.y, 1, -p.dir * 20);
        if (!low && (p.st > 0.5 || !p.onGround || input.jumpBuf > 0)) { p.h = STAND_H; p.slideCool = 0.25; setState(p, 'move'); }
        break;
      }
      case 'draw': if (p.st > 0.12) p.swordOut = true; if (p.st >= 0.3) { p.drawn = true; p.calm = 0; setState(p, 'stance'); } break;
      case 'sheathe': if (p.st > 0.14) p.swordOut = false; if (p.st >= 0.26) { p.drawn = false; setState(p, 'move'); } break;
      case 'stance': {
        const foe = nearestFoe(p, 430);
        if (foe) p.dir = sign(foe.x - p.x); else if (Math.abs(mx) > 0.15) p.dir = sign(mx);
        const back = !!foe && mx * p.dir < -0.3;
        if (back && !p.blocking) { p.blocking = true; p.blockT = G.time; }
        if (!back) p.blocking = false;
        target = mx * (p.blocking ? 78 : 124); accel = 1500;
        if (p.onGround && !p.plat && target !== 0) { // en guardia no se pisa en falso: nadie cae al vacío por cubrirse
          const sg = sign(target);
          if (!isSolid(Math.floor((p.x + sg * (p.hw + 4)) / T), Math.floor((p.y + 4) / T))) { target = 0; if (p.vx * sg > 0) p.vx = 0; }
        }
        p.hop = Math.max(0, p.hop - dt); if (p.hop > 0) control = false;
        const alert = foes.some((e) => e.state !== 'dead' && e.state !== 'patrol' && Math.abs(e.x - p.x) < 620) || bolts.some((b) => !b.spent && Math.abs(b.x - p.x) < 620);
        p.calm = alert ? 0 : p.calm + dt;
        if (input.swordBuf > 0) startStrike(p);
        else if (input.jumpBuf > 0 && p.onGround) { input.jumpBuf = 0; p.vx = -p.dir * 310; p.vy = -250; p.hop = 0.26; p.onGround = false; p.blocking = false; sfx.jump(); dust(p.x, p.y, 4); }
        else if (p.onGround && (my > 0.6 || p.calm > 2.8)) { setState(p, 'sheathe'); p.blocking = false; sfx.sheathe(); }
        break;
      }
      case 'strike': {
        const u = p.st / 0.44; control = false;
        if (u > 0.18 && u < 0.46) p.vx = p.dir * 150; else p.vx = approach(p.vx, 0, 1800 * dt);
        if (!p.strikeHit && u >= 0.4) { p.strikeHit = true; playerHit(); }
        if (input.swordBuf > 0 && u > 0.3) { p.queued = true; input.swordBuf = 0; }
        if (u >= 0.78 && p.queued) { p.strikeKind = (p.strikeKind + 1) % 3; startStrike(p); }
        else if (u >= 1) { setState(p, 'stance'); p.strikeKind = 0; }
        break;
      }
      case 'hurt': control = false; p.vx = approach(p.vx, 0, 600 * dt); if (p.st >= 0.32) setState(p, p.drawn ? 'stance' : 'move'); break;
      case 'land': control = false; p.vx = approach(p.vx, 0, 1600 * dt); if (p.st >= 0.42) setState(p, 'move'); break;
      case 'dead': control = false; p.vx = approach(p.vx, 0, (p.onGround ? 900 : 100) * dt); break;
      case 'auto': { const dx = p.autoX - p.x; target = Math.abs(dx) > 3 ? clamp(dx * 4, -p.autoSp, p.autoSp) : 0; p.dir = Math.abs(dx) > 8 ? sign(dx) : 1; accel = 900; break; }
    }
    if (p.gust && control && (p.state === 'move' || p.state === 'stance')) target += p.gust * (p.onGround ? 60 * Math.abs(mx) : 200); // la racha empuja sobre todo en el aire
    if (control) p.vx = approach(p.vx, target, (target === 0 && p.onGround ? 2600 : accel) * dt);
    p.vy = Math.min(p.wallS ? 150 : 940, p.vy + GRAV * dt + (p.vy < 0 && !input.jump && p.state === 'move' && p.noCut <= 0 ? 1900 * dt : 0));
    if (p.wallS) { p.peakY = Math.max(p.peakY, p.y - 96); if (Math.random() < dt * 18) dust(p.x + p.wallD * p.hw, p.y - 50, 1); } // frenar contra el muro amortigua la caída
    const y0 = p.y; moveBody(p, dt); ridePlats(p, y0);

    if (p.onGround) { p.coyote = 0.1; } else { p.coyote = Math.max(0, p.coyote - dt); p.peakY = Math.min(p.peakY, p.y); }
    if (!wasGround && p.onGround) {
      const fall = p.y - p.peakY;
      if (p.state !== 'dead') {
        if (fall > 9 * T) { killPlayer('prone'); cam.shake = 9; }
        else if (fall > 5.5 * T) { sfx.land(1.5); dust(p.x, p.y, 10); cam.shake = 6; p.inv = 0; hurtPlayer(1, p.x - p.dir); if (p.state !== 'dead') setState(p, 'land'); }
        else if (fall > 60) { sfx.land(clamp(fall / 200, 0.4, 1)); dust(p.x, p.y, 4 + fall / 50); p.landT = fall > 110 ? 0.2 : 0.1; }
      } else { sfx.land(1); dust(p.x, p.y, 8); }
    }
    if (p.onGround) p.peakY = p.y;
    if (p.state === 'move' && !p.onGround && !tryGrab(p)) tryRope(p);

    if (p.state !== 'dead') {
      if (onSpikes(p)) { p.y = (Math.floor((p.y - 3) / T) + 1) * T - 6; p.vx = 0; p.vy = 0; killPlayer('prone'); sfx.spikes(); blood(p.x, p.y - 20, 1); blood(p.x, p.y - 20, -1); cam.shake = 8; }
      else if (p.y > LH * T + 160) { killPlayer('prone'); G.respawn = 0.7; }
      // Los guardias cierran el paso.
      for (const e of foes) {
        if (e.state === 'dead' || Math.abs(p.y - e.y) > 40) continue;
        const dx = p.x - e.x, min = p.hw + e.hw + 2;
        if (Math.abs(dx) < min) { const nx = e.x + sign(dx || -p.dir) * min; if (!isSolid(Math.floor((nx + sign(dx) * p.hw) / T), Math.floor((p.y - 20) / T))) p.x = nx; if (p.vx * -sign(dx) > 0) p.vx = 0; }
      }
    }
  }

  function animatePlayer(dt) {
    const p = pl; let tgt, rate = 20;
    const ikLedge = (t) => { if (p.ledge) { t.hfx = (p.ledge.x - p.x) * p.dir + 2.5; t.hfy = p.ledge.y - p.y - 1.5; t.hbx = t.hfx - 4.5; t.hby = t.hfy; } return t; };
    switch (p.state) {
      case 'move': case 'auto':
        if (!p.onGround && p.coyote <= 0) tgt = p.wallS ? POSE.wall() : p.vy < -70 ? POSE.jump() : POSE.fall(G.time);
        else {
          const sp = Math.abs(p.vx);
          if (sp > 22) {
            const prev = p.runPh; p.runPh += (sp / 116) * TAU * dt; tgt = POSE.run(p.runPh, clamp(sp / RUN, 0, 1));
            if (Math.floor(prev / Math.PI + 0.5) !== Math.floor(p.runPh / Math.PI + 0.5)) { sfx.step(); if (sp > 150) dust(p.x - p.dir * 6, p.y, 1, -p.dir * 20); }
          } else tgt = POSE.idle(G.time);
          if (p.landT > 0) tgt = lerpPose(tgt, POSE.land(), clamp(p.landT / 0.14, 0, 0.8));
        }
        break;
      case 'slide': tgt = POSE.slide(); rate = 34; break;
      case 'land': tgt = POSE.land(); rate = 26; break;
      case 'hang': tgt = ikLedge(POSE.hang(G.time)); rate = 30; break;
      case 'swing': { tgt = ikLedge(POSE.hang(G.time)); const om = p.rope ? p.rope.om * p.dir : 0; tgt.lean = clamp(-om * 0.22, -0.5, 0.5); tgt.thF = 0.2 + clamp(om * 0.5, -0.6, 0.9); tgt.thB = -0.02 + clamp(om * 0.35, -0.6, 0.6); rate = 30; break; }
      case 'climb': tgt = ikLedge(POSE.climb(Math.min(1, p.st / 0.62))); rate = 44; break;
      case 'draw': tgt = POSE.unsheathe(p.st / 0.3); rate = 40; break;
      case 'sheathe': tgt = POSE.unsheathe(1 - p.st / 0.26); rate = 40; break;
      case 'stance': {
        const sp = Math.abs(p.vx); if (sp > 12 && p.onGround) p.runPh += (sp / 60) * TAU * dt;
        tgt = p.blocking ? POSE.block() : POSE.stance(G.time, p.runPh, sp > 12 && p.onGround); rate = 26; break;
      }
      case 'strike': tgt = POSE.strike(p.strikeKind, p.st / 0.44); rate = 70; break;
      case 'hurt': tgt = POSE.hurt(); rate = 30; break;
      case 'dead': tgt = p.deadKind === 'prone' ? POSE.prone(Math.min(1, p.st / 0.3)) : POSE.die(Math.min(1, p.st / 0.8)); rate = 32; break;
    }
    lerpPose(p.pose, tgt, 1 - Math.exp(-rate * dt), p.pose);
    p.J = solveJoints(p.pose, p.skin.blade);
    trailStep(p, p.state === 'strike' && p.st / 0.44 > 0.24 && p.st / 0.44 < 0.62, dt);
  }
  function trailStep(e, active, dt) {
    for (let i = e.trail.length - 1; i >= 0; i--) { e.trail[i].life -= dt; if (e.trail[i].life <= 0) e.trail.splice(i, 1); }
    if (active && (e.swordOut || e.skin.spear)) {
      const sc = e.skin.scale, J = e.J;
      e.trail.push({ x1: e.x + e.dir * sc * (J.hF.x + J.sd.x * 9), y1: e.y + sc * (J.hF.y + J.sd.y * 9), x2: e.x + e.dir * sc * J.tip.x, y2: e.y + sc * J.tip.y, life: 0.16 });
    }
  }

  // ---------------------------------------------------------------- Enemigos
  function canSee(e) {
    const p = pl, c = e.cfg, dx = p.x - e.x;
    if (p.state === 'dead' || Math.abs(dx) > c.see) return false;
    const a = Math.floor(Math.min(e.x, p.x) / T), b = Math.floor(Math.max(e.x, p.x) / T);
    if (c.ranged) { // el ballestero ve en diagonal: le basta una línea limpia hasta el pecho
      const oy = e.y - 50, dy = p.y - 40 - oy, d = Math.hypot(dx, dy);
      if (Math.abs(dy) > 270) return false;
      if (d > 4 && castRay(e.x, oy, dx / d, dy / d, d) < d - 2) return false;
    } else {
      if (Math.abs(p.y - e.y) > 62) return false;
      const ty = Math.floor((e.y - 40) / T);
      for (let tx = a; tx <= b; tx++) if (isSolid(tx, ty)) return false;
    }
    for (const g of L.gates) if (g.open < 0.5 && g.tx >= a && g.tx <= b && Math.abs((g.ty + g.h) * T - e.y) < 8) return false;
    return true;
  }
  function shoot(e) {
    const p = pl, ox = e.x + e.dir * 18, oy = e.y - 50 * e.skin.scale;
    let dx = p.x - ox, dy = p.y - (p.state === 'slide' ? 18 : 40) - oy;
    if (dx * e.dir < 24) dx = e.dir * 24;
    dy = clamp(dy, -Math.abs(dx) * 1.4, Math.abs(dx) * 1.4);
    const d = Math.hypot(dx, dy), vx = (dx / d) * 560, vy = (dy / d) * 560, sg = sign(vx);
    bolts.push({ x: ox, y: oy, vx, vy, life: 1.7, rot: Math.atan2(vy * sg, vx * sg) });
    sfx.bolt(); e.vx = -e.dir * 40;
  }
  function enemyHit(e) {
    const p = pl, dx = p.x - e.x, c = e.cfg;
    if (p.state === 'dead' || G.state !== 'play') return;
    if (sign(dx) !== e.dir && Math.abs(dx) > 10) return;
    if (Math.abs(dx) > c.reach + 12 || Math.abs(p.y - e.y) > 54) return;
    const sc = e.skin.scale, hx = lerp(e.x, p.x, 0.62), hy = e.y - 46 * sc, dmg = e.heavy ? 2 : c.dmg;
    if (p.drawn && p.blocking && p.dir === -e.dir && p.state === 'stance') {
      const parry = G.time - p.blockT < (e.heavy ? 0.17 : 0.3);
      if (e.heavy && !parry) { // el golpe pesado rompe la guardia
        sparks(hx, hy, 16, e.dir); sfx.clash(); p.blocking = false; hurtPlayer(1, e.x, 340); return;
      }
      sparks(hx, hy, parry ? 22 : 12, e.dir); cam.shake = Math.max(cam.shake, parry ? 6 : 3); G.hitstop = parry ? 0.09 : 0.04;
      if (parry) {
        e.parried++; e.chain = 0; e.comboLeft = 0; e.vx = -e.dir * 120;
        // Dos desvíos limpios desarman al guardia, que se rinde: no son monstruos, sino engranajes.
        if (!c.boss && e.parried >= 2) { setState(e, 'dead'); e.deadKind = 'yield'; e.noWeapon = true; e.hp = 0; flyBlade(e); sfx.disarm(); toast('SE RINDE'); foeDown(e); }
        else { setState(e, 'stagger'); sfx.parry(); }
      } else { sfx.clash(); p.vx = e.dir * 170; }
      return;
    }
    hurtPlayer(p.drawn ? dmg : dmg + 1, e.x, e.heavy ? 320 : 230);
  }
  const striking = (o) => !o.cfg.ranged && (o.state === 'windup' || o.state === 'strike');
  function updateFoe(e, dt) {
    if (e.gone) return;
    e.st += dt; e.flash = Math.max(0, e.flash - dt * 5);
    const c = e.cfg, p = pl, dx = p.x - e.x, dist = Math.abs(dx), dy = Math.abs(p.y - e.y);
    let want = 0, free = true;
    switch (e.state) {
      case 'patrol':
        if (e.pause > 0) e.pause -= dt;
        else { want = e.pdir * 40; e.dir = e.pdir; if ((e.pdir > 0 && e.x > e.max - 8) || (e.pdir < 0 && e.x < e.min + 8)) { e.pdir *= -1; e.pause = rand(1, 2.6); } }
        if (G.state === 'play' && canSee(e)) { setState(e, 'alert'); e.dir = sign(dx); sfx.alert(); }
        break;
      case 'alert': e.swordOut = e.st > 0.2; if (e.st > 0.46) { setState(e, 'fight'); e.cool = rand(0.25, 0.6); } break;
      case 'fight':
        if (dist > 4) e.dir = sign(dx);
        if (p.state === 'dead' || dist > (c.ranged ? 780 : 640) || dy > (c.ranged ? 300 : 150)) { e.lost += dt; if (e.lost > (p.state === 'dead' ? 0.9 : 1.8)) { setState(e, 'patrol'); e.swordOut = false; e.lost = 0; } }
        else e.lost = 0;
        if (c.ranged) { // el ballestero cede terreno, apunta y dispara
          if (p.state === 'dead') break;
          if (dist < 120 && dy < 60) want = -e.dir * c.speed;
          e.cool -= dt;
          if (e.cool <= 0 && canSee(e)) { setState(e, 'aim'); e.loaded = true; e.glint = false; sfx.cock(); if (!G.told.archer) { G.told.archer = true; showHint('archer', 8); } }
          break;
        }
        if (dy < 70 && p.state !== 'dead') {
          const ideal = c.reach - 12;
          if (dist > ideal + 4) want = e.dir * c.speed; else if (dist < ideal - 18) want = -e.dir * c.speed * 0.6;
          for (const o of foes) if (o !== e && !o.gone && o.state !== 'dead' && Math.abs(o.y - e.y) < 30 && Math.abs(o.x - e.x) < 44 && Math.abs(o.x - p.x) <= dist && sign(o.x - p.x) === sign(e.x - p.x)) want = -e.dir * 50; // no se amontonan
          if (p.state === 'strike' && p.strikeId !== e.seenStrike && dist < p.reach + 22) { e.seenStrike = p.strikeId; if (Math.random() < c.block) setState(e, 'block'); }
          e.cool -= dt;
          if (e.state === 'fight' && e.cool <= 0 && dist < c.reach + (c.lunge ? 64 : 8)) {
            if (foes.some((o) => o !== e && striking(o) && Math.abs(o.x - p.x) < 240 && Math.abs(o.y - p.y) < 80)) e.cool = 0.22; // atacan de uno en uno
            else {
              setState(e, 'windup'); e.chain = 0;
              e.heavy = c.heavy === 1 || (!e.riposte && c.heavy > 0 && Math.random() < c.heavy);
              e.armor = !!e.riposte || !!c.thrust || e.heavy; // ni la lanza ni el golpe pesado se dejan interrumpir
              e.wu = e.heavy ? Math.max(c.windup, 0.85) : c.windup;
              if (e.riposte) { e.riposte = false; e.st = e.wu * 0.35; }
              e.kind = c.thrust ? 1 : e.heavy ? 0 : (Math.random() * 3) | 0;
              e.comboLeft = !e.heavy && c.combo && Math.random() < c.combo ? 1 : 0; e.feint = !e.armor && c.feint && Math.random() < c.feint;
              e.lunge = !!c.lunge && dist > c.reach - 6;
              const sc = e.skin.scale, life = e.heavy ? 0.55 : 0.2;
              flashes.push({ x: e.x + e.dir * 6, y: e.y - 70 * sc, r: e.heavy ? 150 : 90, life, max: life, glint: true, red: e.heavy });
              if (e.heavy) { sfx.rage(); if (!G.told.heavy) { G.told.heavy = true; showHint('heavy', 8); } }
            }
          }
        }
        break;
      case 'aim':
        if (dist > 4) e.dir = sign(dx);
        if (!e.glint && e.st >= c.windup - 0.3) { e.glint = true; flashes.push({ x: e.x + e.dir * 22, y: e.y - 50 * e.skin.scale, r: 60, life: 0.25, max: 0.25, glint: true }); }
        if (e.st >= c.windup) { shoot(e); e.loaded = false; setState(e, 'recover'); }
        break;
      case 'windup':
        if (dist > 4 && e.st < e.wu * 0.6) e.dir = sign(dx); want = dist > c.reach - 8 ? e.dir * c.speed * 0.45 : 0;
        if (e.feint && e.st >= e.wu * 0.62) { e.feint = false; e.st = 0; e.kind = (e.kind + 1) % 3; } // finta: el amago se recoge y vuelve a armarse
        else if (e.st >= e.wu) { setState(e, 'strike'); e.hit = false; sfx.swing(); if (e.lunge) e.vx = e.dir * 430; }
        break;
      case 'strike':
        want = e.st < 0.12 ? e.dir * (e.lunge ? 430 : 150) : 0;
        if (!e.hit && e.st >= 0.09) { e.hit = true; enemyHit(e); }
        if (e.state === 'strike') {
          if (e.st >= 0.24 && e.comboLeft > 0) { e.comboLeft--; setState(e, 'windup'); e.wu = c.windup; e.st = e.wu * 0.5; e.kind = (e.kind + 1) % 3; e.lunge = false; e.heavy = false; }
          else if (e.st >= 0.4) setState(e, 'recover');
        }
        break;
      case 'recover': e.armor = false; if (e.st >= c.recover) { setState(e, 'fight'); e.cool = rand(c.cool[0], c.cool[1]); } break;
      case 'block': want = -e.dir * 24; if (e.st >= 0.5) { setState(e, 'fight'); e.cool = Math.min(e.cool, 0.22); } break;
      case 'hurt': free = false; if (e.st >= (c.boss ? 0.24 : 0.36)) { setState(e, 'fight'); e.cool = rand(0.2, 0.55); } break;
      case 'stagger': free = false; if (e.st >= 0.8) { setState(e, 'fight'); e.cool = rand(0.3, 0.6); } break;
      case 'dead': free = false; break;
    }
    if (!c.boss && e.state !== 'patrol' && ((want < 0 && e.x <= e.lo) || (want > 0 && e.x >= e.hi))) want = 0;
    if (want !== 0 && e.onGround) { // no se despeñan ni pisan pinchos
      const ax = e.x + sign(want) * (e.hw + 8), tx = Math.floor(ax / T), ty = Math.floor((e.y + 4) / T);
      const step = !!c.boss && isSolid(tx, ty + 1) && tileAt(tx, ty) !== SPIKE; // un jefe sí baja un escalón para salir al encuentro
      if ((!isSolid(tx, ty) && !step) || tileAt(tx, ty - 1) === SPIKE) { want = 0; if (e.state === 'strike' && e.lunge) e.vx = 0; }
    }
    e.vx = free ? approach(e.vx, want, 1500 * dt) : approach(e.vx, 0, (e.onGround ? 700 : 60) * dt);
    e.vy = Math.min(940, e.vy + GRAV * dt);
    const was = e.onGround; moveBody(e, dt);
    if (!was && e.onGround && e.state === 'dead') { dust(e.x, e.y, 6); sfx.land(0.8); }
    if (e.state !== 'dead' && onSpikes(e)) { setState(e, 'dead'); e.deadKind = 'prone'; e.hp = 0; e.vx = 0; sfx.spikes(); blood(e.x, e.y - 20, 1); }
    if (e.y > LH * T + 200) { e.gone = true; if (e.state !== 'dead') { e.state = 'dead'; e.hp = 0; } }
  }
  function animateFoe(e, dt) {
    if (e.gone) return;
    let tgt, rate = 22; const sp = Math.abs(e.vx);
    e.guardUp = !!e.cfg.shield && (e.state === 'fight' || e.state === 'block' || e.state === 'windup' || e.state === 'alert');
    switch (e.state) {
      case 'patrol': if (sp > 8) { e.runPh += (sp / 60) * TAU * dt; tgt = POSE.run(e.runPh, 0.12); } else tgt = POSE.idle(G.time + e.def.x); break;
      case 'alert': tgt = POSE.unsheathe(e.st / 0.46); rate = 36; break;
      case 'fight': case 'recover': if (sp > 10) e.runPh += (sp / 60) * TAU * dt; tgt = POSE.stance(G.time + e.def.x, e.runPh, sp > 10); break;
      case 'aim': tgt = POSE.aim(G.time); rate = 18; break;
      case 'windup': tgt = POSE.strike(e.kind, 0.28 * ease(e.st / (e.wu * 0.8))); rate = e.heavy ? 14 : 30; break;
      case 'strike': tgt = POSE.strike(e.kind, 0.28 + 0.72 * Math.min(1, e.st / 0.4)); rate = 70; break;
      case 'block': tgt = POSE.block(); rate = 40; break;
      case 'hurt': case 'stagger': tgt = POSE.hurt(); rate = 30; break;
      case 'dead':
        if (e.deadKind === 'yield' || e.deadKind === 'kneel') { tgt = POSE.kneel(G.time + e.def.x); if (e.deadKind === 'kneel') tgt.head = 0.75; rate = 9; }
        else tgt = e.deadKind === 'prone' ? POSE.prone(Math.min(1, e.st / 0.3)) : POSE.die(Math.min(1, e.st / 0.8));
        if (rate > 9) rate = 32; break;
    }
    lerpPose(e.pose, tgt, 1 - Math.exp(-rate * dt), e.pose);
    e.J = solveJoints(e.pose, e.skin.blade);
    trailStep(e, e.state === 'strike' && e.st < 0.2, dt);
  }

  // ---------------------------------------------------------------- Mundo
  const bodies = () => [pl, ...foes.filter((f) => !f.gone && f.state !== 'dead')];
  function updateWorld(dt) {
    const bs = bodies(), p = pl;
    for (const c of L.crumbles) {
      if (c.gone) { // vuelve a su sitio al cabo de un rato, para no dejar el camino cortado
        c.back -= dt;
        if (c.back <= 0 && !bs.some((b) => Math.abs(b.x - (c.tx + 0.5) * T) < 40 && b.y > c.ty * T - 4 && b.y - b.h < (c.ty + 1) * T)) { c.gone = false; c.t = -1; c.fall = 0; tiles[idx(c.tx, c.ty)] = CRUMBLE; }
        continue;
      }
      if (c.t < 0) {
        for (const b of bs) if (b.onGround && Math.abs(b.y - c.ty * T) < 1.5 && b.x + b.hw > c.tx * T + 2 && b.x - b.hw < (c.tx + 1) * T - 2) { c.t = 0; sfx.crumble(); debris((c.tx + 0.5) * T, c.ty * T + 20, 3, mat[idx(c.tx, c.ty)] === WOOD_M); break; }
      } else {
        c.t += dt;
        if (!c.fall && c.t > 0.5) { c.fall = 1; c.vy = 0; c.off = 0; tiles[idx(c.tx, c.ty)] = EMPTY; debris((c.tx + 0.5) * T, c.ty * T + 10, 8, mat[idx(c.tx, c.ty)] === WOOD_M); }
        if (c.fall) { c.vy += GRAV * dt; c.off += c.vy * dt; if (c.off > 900) { c.gone = true; c.back = 3.5; } }
      }
    }
    for (const pt of L.plates) {
      let on = false;
      for (const b of bs) if (b.onGround && Math.abs(b.y - pt.ty * T) < 2 && b.x > pt.tx * T + 2 && b.x < (pt.tx + 1) * T - 2) on = true;
      const g = L.gates[pt.gate];
      if (on) { if (pt.down < 0.5) sfx.plate(); if (g.timer <= 0 && g.open < 0.1) sfx.gate(); g.timer = 6; }
      pt.down = approach(pt.down, on ? 1 : 0, dt * 9);
    }
    for (const g of L.gates) {
      if (g.timer > 0) { g.timer -= dt; g.open = Math.min(1, g.open + dt * 1.5); }
      else if (g.open > 0) {
        const cx = (g.tx + 0.5) * T, floor = (g.ty + g.h) * T;
        const under = bs.some((b) => Math.abs(b.x - cx) < 24 + b.hw && b.y > g.ty * T && b.y - b.h < floor);
        if (!under) { g.open = Math.max(0, g.open - dt * 0.6); if (g.open === 0) { sfx.gateShut(); cam.shake = Math.max(cam.shake, 4); dust(cx, floor, 8); } }
      }
    }
    const wind = L.theme.wind;
    for (const r of L.ropes) if (p.rope !== r) { // vaivén al viento
      r.om += (-(GRAV / r.len) * Math.sin(r.th) - r.om * 0.6 + Math.sin(G.time * 0.8 + r.ph) * 0.35 * Math.min(wind, 0.5)) * dt; r.th += r.om * dt; r.r = r.len;
    }
    for (const lg of L.logs) {
      lg.shake = Math.max(0, lg.shake - dt);
      if (lg.t >= 0 && !lg.fallen) {
        lg.t += dt;
        if (lg.t >= 0.9) {
          lg.fallen = true;
          for (let x = lg.tx0; x < lg.tx0 + lg.len; x++) { tiles[idx(x, lg.row)] = SOLID; mat[idx(x, lg.row)] = LOG_M; }
          cam.shake = 9; for (let x = lg.tx0; x < lg.tx0 + lg.len; x++) dust((x + 0.5) * T, lg.y, 4);
        }
      }
    }
    // Ballestas: disparan a compás mientras el jugador ande cerca.
    for (const b of L.bows) {
      if (b.broken) continue;
      const active = G.state === 'play' && p.state !== 'dead' && Math.abs(p.x - b.x) < 760 && Math.abs(p.y - b.fy) < 130;
      if (!active) { b.t = Math.min(b.t, b.period * 0.5); b.cocked = false; continue; }
      b.t += dt;
      if (!b.cocked && b.t > b.period - 0.5) { b.cocked = true; sfx.cock(); flashes.push({ x: b.x + b.dir * 16, y: b.y, r: 60, life: 0.25, max: 0.25, glint: true }); }
      if (b.t >= b.period) { b.t = 0; b.cocked = false; bolts.push({ x: b.x + b.dir * 22, y: b.y, vx: b.dir * 620, vy: 0, life: 1.5, rot: 0 }); sfx.bolt(); }
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      const o = bolts[i]; o.life -= dt; o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.spent) { o.vy += GRAV * dt; o.rot += dt * 14; }
      let dead = o.life <= 0;
      if (!dead && isSolid(Math.floor(o.x / T), Math.floor(o.y / T))) { dead = true; if (!o.spent) { sparks(o.x, o.y, 4, -sign(o.vx)); sfx.crackle(); } }
      if (!dead && !o.spent) for (const g of L.gates) { const r = gateRect(g); if (o.x > r.x0 && o.x < r.x1 && o.y > r.y0 && o.y < r.y1) { dead = true; sparks(o.x, o.y, 4, -sign(o.vx)); } }
      if (!dead && o.mine) { // virote devuelto: hiere a quien lo disparó
        const d = sign(o.vx);
        for (const e of foes) {
          if (e.gone || e.state === 'dead' || Math.abs(o.x - e.x) > e.hw + 8 || o.y < e.y - e.h || o.y > e.y) continue;
          dead = true;
          if (e.cfg.shield && e.dir === -d && !openGuard(e)) { sparks(o.x, o.y, 8, -d); sfx.clash(); } else damageFoe(e, 1, d, o.x, o.y);
          break;
        }
        if (!dead) for (const b of L.bows) if (!b.broken && Math.abs(o.x - b.x) < 18 && Math.abs(o.y - b.y) < 24) { b.broken = true; debris(b.x, b.y, 8, true); sfx.chop(); dead = true; }
      } else if (!dead && !o.spent && p.state !== 'dead' && Math.abs(o.x - p.x) < p.hw + 7 && o.y > p.y - p.h && o.y < p.y) {
        const d = sign(o.vx), u = p.st / 0.44;
        if (p.drawn && p.state === 'strike' && p.dir === -d && u > 0.08 && u < 0.75) { // un tajo a tiempo lo devuelve
          o.vx *= -0.95; o.vy *= -0.95; o.mine = true; o.life = 1.5; const sg = sign(o.vx); o.rot = Math.atan2(o.vy * sg, o.vx * sg);
          sparks(o.x, o.y, 14, -d); sfx.parry(); cam.shake = Math.max(cam.shake, 4); G.hitstop = 0.06;
          if (!G.told.reflect) { G.told.reflect = true; toast('VIROTE DEVUELTO'); }
        } else if (p.drawn && (p.state === 'stance' || p.state === 'strike') && p.dir === -d) { // la daga desvía el virote
          o.spent = true; o.vx = -o.vx * 0.3; o.vy = -260; o.life = 0.9; sparks(o.x, o.y, 10, -d); sfx.clash(); p.vx += d * 60; cam.shake = Math.max(cam.shake, 3); G.hitstop = 0.03;
        } else if (p.inv <= 0) { hurtPlayer(1, o.x - d * 10, 110); dead = true; }
      }
      if (dead) bolts.splice(i, 1);
    }
    // Péndulos: la hoja barre el paso y se alza en los extremos del vaivén.
    const alive = p.state !== 'dead' && G.state === 'play';
    for (const b of L.blades) {
      const th0 = b.th; b.th = b.amp * Math.sin(G.time * b.sp + b.ph);
      const ex = b.ax + Math.sin(b.th) * b.len, ey = b.ay + Math.cos(b.th) * b.len;
      if (th0 * b.th < 0 && Math.abs(b.ax - p.x) < 520 && Math.abs(ey - p.y) < 260) sfx.whoosh();
      if (alive && p.inv <= 0 && Math.abs(ex - p.x) < 24 + p.hw && ey + 22 > p.y - p.h && ey - 12 < p.y) { sparks(ex, ey + 8, 6, sign(b.th - th0)); hurtPlayer(1, ex - sign(b.th - th0) * 30, 280); }
    }
    // Fogones: la rejilla se pone al rojo antes de soltar la llamarada.
    for (const j of L.jets) {
      const u = (G.time + j.ph) % j.period, on = u < j.on, warn = u > j.period - 0.75, near = Math.abs(j.x - p.x) < viewW && Math.abs(j.y - p.y) < 400;
      j.hot = on ? 1 : warn ? 0.15 + 0.55 * ((u - (j.period - 0.75)) / 0.75) : Math.max(0, j.hot - dt * 2.5);
      if (on && near) { for (let k = 4; k < j.h - 20; k += 24) flame(j.x, j.y - k, 7, 1.5, dt); if (!j.was) sfx.jet(); }
      else if (warn && near && Math.random() < dt * 16) spawn({ k: 'ember', x: j.x + rand(-10, 10), y: j.y - 4, vx: rand(-14, 14), vy: -rand(50, 120), life: rand(0.4, 0.9), g: -14, ph: rand(TAU) });
      j.was = on;
      if (on && alive && p.inv <= 0 && Math.abs(p.x - j.x) < 12 + p.hw && p.y > j.y - j.h && p.y - p.h < j.y + 2) { hurtPlayer(1, j.x - (p.vx >= 0 ? 1 : -1) * 20, 250); p.vy = -260; }
    }
    // Rachas de viento.
    p.gust = 0;
    for (const g of L.gusts) {
      const u = (G.time + g.ph) % g.period, was = g.on; g.on = u < g.dur;
      const near = p.x > g.x0 - viewW && p.x < g.x1 + viewW && Math.abs(p.y - (g.y0 + g.y1) / 2) < 500;
      if (g.on && p.x > g.x0 && p.x < g.x1 && p.y > g.y0 && p.y <= g.y1) p.gust = g.dir;
      if (g.on && !was && near) sfx.gust();
      if (near && (g.on || u > g.period - 0.5)) { // estelas: avisan y marcan hacia dónde sopla
        let n = (g.on ? 60 : 14) * dt; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
        for (let k = 0; k < n; k++) spawn({ k: 'wind', x: rand(g.x0, g.x1) - g.dir * 80, y: rand(g.y0 - 60, g.y1), vx: g.dir * rand(520, 820) * (g.on ? 1 : 0.4), vy: rand(-20, 20), life: rand(0.3, 0.6), g: 0 });
      }
    }
    // Cargas colgadas.
    for (const d of L.drops) {
      if (d.t < 0 || d.done) continue;
      d.t += dt; d.vy += GRAV * dt; d.y += d.vy * dt;
      if (d.y < d.floor) continue;
      d.y = d.floor; d.done = true; cam.shake = 11; sfx.logFall(); debris(d.x, d.floor - 12, 14, true); for (let k = -1; k <= 1; k++) dust(d.x + k * 26, d.floor, 4);
      for (const e of foes) {
        if (e.gone || e.state === 'dead' || Math.abs(e.x - d.x) > 46 + e.hw || Math.abs(e.y - d.floor) > 60) continue;
        if (e.cfg.boss) { damageFoe(e, 3, sign(e.x - d.x), e.x, e.y - 50); if (e.state !== 'dead') setState(e, 'stagger'); }
        else { setState(e, 'dead'); e.deadKind = 'prone'; e.hp = 0; e.loaded = false; sfx.die(); blood(e.x, e.y - 30, 1); foeDown(e); toast('APLASTADO'); }
      }
      if (alive && Math.abs(p.x - d.x) < 34 && Math.abs(p.y - d.floor) < 60) hurtPlayer(1, d.x, 260);
    }
    if (crown) {
      const c = crown; c.vy += GRAV * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += (c.vx / 9) * dt;
      const ty = Math.floor(c.y / T);
      if (c.vy > 0 && isSolid(Math.floor(c.x / T), ty)) { c.y = ty * T; if (c.vy > 120) { c.vy *= -0.42; c.bounces++; sfx.crackle(); } else c.vy = 0; c.vx = approach(c.vx, 0, (c.bounces > 3 ? 90 : 30) * dt + Math.abs(c.vx) * 0.6 * dt); }
      if (isSolid(Math.floor((c.x + sign(c.vx) * 8) / T), Math.floor((c.y - 6) / T))) c.vx *= -0.5;
    }
    for (const s of L.smokes) if (Math.random() < dt * 5 && Math.abs(s.x - p.x) < viewW) spawn({ k: 'smoke', x: s.x + rand(-20, 20), y: s.y - 4, vx: rand(-10, 4) - 16, vy: -rand(14, 30), life: rand(1.6, 3), size: rand(10, 22), g: -6 });

    if (p.state !== 'dead' && G.state === 'play') {
      L.checkpoints.forEach((c, i) => {
        if (!c.lit && Math.abs(p.x - c.x) < 36 && Math.abs(p.y - c.y) < 50) {
          c.lit = true; G.checkpoint = Math.max(G.checkpoint, i); p.hp = p.maxHp; updateHud(); sfx.checkpoint(); toast('HOGUERA ENCENDIDA');
          flashes.push({ x: c.x, y: c.y - 34, r: 260, life: 0.5, max: 0.5 }); save();
        }
      });
      for (const o of L.potions) if (!o.taken && Math.abs(p.x - o.x) < 22 && Math.abs(p.y - o.y) < 52) { o.taken = true; p.hp = Math.min(p.maxHp, p.hp + 2); updateHud(); sfx.potion(); sparks(o.x, o.y - 14, 8); }
      for (const o of L.pickups) if (!o.taken && Math.abs(p.x - o.x) < 30 && Math.abs(p.y - 40 - o.y) < 60) { o.taken = true; sfx.feather(); showHint('feather', 9); flashes.push({ x: o.x, y: o.y, r: 220, life: 0.7, max: 0.7 }); }
      for (const o of L.plumes) if (!o.taken && Math.abs(p.x - o.x) < 28 && Math.abs(p.y - 40 - o.y) < 56) { // plumas ocultas
        o.taken = true; G.plumes[o.id] = 1; sfx.plume(); flashes.push({ x: o.x, y: o.y, r: 200, life: 0.6, max: 0.6 }); sparks(o.x, o.y, 6);
        toast('PLUMA ' + Object.keys(G.plumes).length + ' DE ' + PLUME_TOTAL); if (!G.told.plume) { G.told.plume = true; showHint('plume'); } save();
      }
      for (const h of L.hints) if (!h.done && p.x > h.x0 && p.x < h.x1 && p.y > h.y0 && p.y <= h.y1 + 2) { h.done = true; showHint(h.key); }
      if (L.exit && p.onGround && p.x > L.exit.x && p.y >= L.exit.y0 && p.y <= L.exit.y1 + 4) stageDone();
      const f = L.finale;
      if (f && p.onGround && Math.abs(p.y - f.y) < 4 && p.x > f.doorX - 190) startEnding();
      if (L.def.bell) { G.bellT -= dt; if (G.bellT <= 0) { G.bellT = 24; sfx.bell(); } } // la campana de la torre lejana
      G.breathT -= dt; // aliento en el frío
      if (G.breathT <= 0 && isOut(Math.floor(p.x / T), Math.floor((p.y - 40) / T))) { G.breathT = 1 + 1.6 * (p.hp / p.maxHp); spawn({ k: 'dust', x: p.x + p.dir * 9, y: p.y - p.h + 12, vx: p.dir * 14 + p.vx * 0.3, vy: -8, life: 0.9, size: 9, g: -10 }); }
    }
  }

  function resetWorld() {
    const p = pl, c = G.checkpoint >= 0 ? L.checkpoints[G.checkpoint] : null;
    p.x = c ? c.x - 30 : L.start.x; p.y = c ? c.y : L.start.y; p.vx = p.vy = 0; p.hp = p.maxHp; p.h = STAND_H; p.dir = 1; p.drawn = false; p.swordOut = false; p.inv = 1; p.onGround = true; p.peakY = p.y; p.blocking = false; p.rope = null; p.plat = null; p.wj = 0; p.gust = 0;
    setState(p, 'move'); p.pose = POSE.idle(0); p.J = solveJoints(p.pose, p.skin.blade); capeInit(p);
    for (const e of foes) {
      if (e.state === 'dead') continue;
      e.cfg = CFG[e.type]; e.phase2 = false; e.loaded = false; e.heavy = false; e.x = e.def.x; e.y = e.def.y; e.vx = e.vy = 0; e.hp = e.cfg.hp; e.swordOut = false; e.lost = 0; e.chain = 0; setState(e, 'patrol'); capeInit(e);
    }
    for (const cr of L.crumbles) { cr.t = -1; cr.fall = 0; cr.gone = false; tiles[idx(cr.tx, cr.ty)] = CRUMBLE; }
    for (const g of L.gates) { g.open = g.boss && G.bossDown ? 1 : 0; g.timer = g.boss && G.bossDown ? 1e9 : 0; }
    for (const d of L.drops) { d.t = -1; d.vy = 0; d.y = d.y0; d.done = false; }
    for (const r of L.ropes) { r.th = 0; r.om = 0; r.r = r.len; }
    parts.length = 0; bolts.length = 0; snapCamera(); updateHud();
  }

  // ---------------------------------------------------------------- Actos, guardado y final
  function save() { try { localStorage.setItem('alas.save', JSON.stringify({ s: G.stage, cp: G.checkpoint, f: Object.keys(G.plumes), d: G.deaths, t: Math.floor(G.playTime) })); } catch (_) {} }
  function loadSave() {
    try {
      const raw = localStorage.getItem('alas.save'); if (!raw) return null;
      if (raw[0] === '{') { const o = JSON.parse(raw); return { s: clamp(o.s | 0, 0, STAGES.length - 1), cp: o.cp >= 0 ? o.cp | 0 : -1, f: Array.isArray(o.f) ? o.f : [], d: o.d | 0, t: o.t | 0 }; }
      const a = parseInt(raw, 10); // partida guardada con la versión de cuatro escenas
      if (a > 0) return { s: Math.max(0, STAGES.findIndex((d) => d.act === a)), cp: -1, f: [], d: 0, t: 0 };
    } catch (_) {}
    return null;
  }
  const PLUME_TOTAL = STAGES.reduce((n, d) => n + (d.plumes || 0), 0);
  function enterStage(n, cp = -1) {
    loadStage(n); cp = Math.min(cp, L.checkpoints.length - 1);
    G.stage = n; G.act = L.def.act; G.checkpoint = cp; G.bossDown = false; G.dawn = 0; G.respawn = -1; G.bellT = 4; crown = bird = rowena = null;
    clearChunks(); buildSky(); bakeStaticLight(); spawnFoes();
    for (let i = 0; i <= cp; i++) L.checkpoints[i].lit = true;
    if (cp >= 0) for (const h of L.hints) h.done = true;
    for (const o of L.plumes) o.taken = !!G.plumes[o.id];
    if (boss && cp >= L.bossCp) { // la hoguera queda más allá del jefe: ya cayó
      boss.state = 'dead'; boss.hp = 0; boss.noWeapon = true; boss.deadKind = boss.type === 'king' ? 'kneel' : 'yield'; boss.noCrown = boss.type === 'king'; G.bossDown = true;
    }
    flies = [];
    if (L.theme.id === 'forest') { const R = rng(7); for (let i = 0; i < 34; i++) flies.push({ x: R() * LW * T, y: (16 + R() * 9) * T, ph: R() * TAU, sp: 0.4 + R() * 0.8 }); }
    updatePlats(); resetWorld(); pl.inv = 0;
    audio.setMood(L.def.mood); audio.setRain(L.theme.rain);
    save();
  }
  function actCard() {
    const d = L.def; $('acNum').textContent = 'ACTO ' + d.num; $('acName').textContent = d.name; $('acSub').textContent = d.sub;
    $('actCard').classList.add('on'); G.cardT = 4.4; hideHint();
  }
  const POEMS = [
    'Nos llamaron polvo, y aun así el polvo supo recordar el nombre de la lluvia; en cada cabaña apagada arde una chispa que ningún edicto puede extinguir.',
    'Quien ama de verdad no levanta muros alrededor del alma ajena, sino que aprende a abrir las puertas incluso cuando le tiemblan las manos.',
    'No es la espada la que vence a la tiranía, sino el instante en que un hombre pobre decide que su miedo vale menos que la dignidad de los suyos.',
    'Cuando las alas rotas sanan, el cielo deja de ser un sueño lejano; y el amor, libre al fin, vuelve a ser canto.',
  ];
  function verse(el, text, delay = 0.9) { // las palabras llegan de una en una, como dichas en voz baja
    el.innerHTML = text.split(' ').map((w, i) => `<span style="animation-delay:${(delay + i * 0.16).toFixed(2)}s">${i === 0 ? `<i class="cap">${w[0]}</i>${w.slice(1)}` : w}</span>`).join(' ');
    return delay + text.split(' ').length * 0.16;
  }
  function playUi(on) { $('hud').classList.toggle('on', on); $('touch').classList.toggle('on', on && input.touch); if (!on) { $('boss').classList.remove('on'); $('toast').classList.remove('on'); $('actCard').classList.remove('on'); toastTimer = 0; G.cardT = 0; G.pendHint = null; hideHint(); } }
  function stageDone() { // dentro de un acto se pasa de escena con un fundido; entre actos, con los versos
    const next = STAGES[G.stage + 1];
    if (!next || G.state !== 'play') return;
    if (next.act !== L.def.act) { actDone(); return; }
    G.state = 'leaving'; playUi(false); $('fade').classList.add('on');
    setTimeout(() => { enterStage(G.stage + 1); G.state = 'play'; resize(); playUi(true); updateHud(); actCard(); setTimeout(() => $('fade').classList.remove('on'), 150); }, 750);
  }
  function actDone() {
    G.state = 'leaving'; G.poem = G.act; G.heart = 0; G.doorS = false; playUi(false);
    $('fade').classList.add('on');
    setTimeout(() => {
      G.state = 'poem'; resize();
      $('pHead').textContent = 'FIN DEL ACTO ' + L.def.num;
      const end = verse($('pVerse'), POEMS[G.act]);
      const el = $('poem'); el.classList.remove('hidden'); $('btnPoem').classList.remove('show');
      setTimeout(() => $('btnPoem').classList.add('show'), Math.min(7, end) * 1000);
      G.poemT = 0; audio.setRain(G.act === 0 ? 0.6 : 0); $('fade').classList.remove('on');
    }, 750);
  }
  function nextAct() {
    if (G.state !== 'poem') return;
    $('btnPoem').classList.remove('show'); $('fade').classList.add('on');
    setTimeout(() => {
      enterStage(G.stage + 1); G.state = 'play'; resize(); $('poem').classList.add('hidden'); playUi(true); updateHud(); actCard();
      setTimeout(() => $('fade').classList.remove('on'), 150);
    }, 750);
  }
  function startEnding() {
    G.state = 'ending'; G.endT = 0; G.ended = false; playUi(false); audio.setMood(4); sfx.dawn();
    const p = pl; p.drawn = p.swordOut = false; p.blocking = false; p.h = STAND_H; setState(p, 'auto'); p.autoSp = 104; p.autoX = L.finale.doorX - 58;
    try { localStorage.removeItem('alas.save'); } catch (_) {}
  }
  function updateEnding(dt) {
    const t = (G.endT += dt), f = L.finale, was = t - dt;
    if (t > 1.1) f.open = Math.min(1, f.open + dt / 1.5);
    if (was <= 1.1 && t > 1.1) sfx.door();
    if (t > 2.7 && !rowena) { rowena = makeFigure('rowena', f.doorX, f.y); rowena.alpha = 0; rowena.moving = false; }
    if (rowena) {
      rowena.alpha = Math.min(1, rowena.alpha + dt * 1.3);
      const dx = f.edgeX - rowena.x; rowena.moving = t > 3.8 && dx > 2; // camina hacia el viento
      if (rowena.moving) { rowena.x += 78 * dt; rowena.runPh += (78 / 72) * TAU * dt; }
      if (t > 4.8) { pl.autoSp = 84; pl.autoX = rowena.x - 52; } // Eamon la sigue; no la lleva
    }
    G.dawn = clamp((t - 3) / 13, 0, 1);
    if (t > 10.6) f.flag = Math.min(1, f.flag + dt / 2.6);
    if (was <= 10.6 && t > 10.6) sfx.banner();
    if (was <= 13.4 && t > 13.4) { bird = { x: f.edgeX + 30, y: f.y - 96, t: 0 }; sfx.bird(); }
    if (bird) { bird.t += dt; bird.x += (58 + bird.t * 16) * dt; bird.y -= (24 + bird.t * 6) * dt; }
    if (t > 17.5 && !G.ended) { G.ended = true; showEnd(); }
  }
  function showEnd() {
    $('fade').classList.add('on');
    setTimeout(() => {
      G.state = 'end'; resize();
      const s = Math.floor(G.playTime); $('stTime').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('stDeaths').textContent = G.deaths; $('stPlumes').textContent = Object.keys(G.plumes).length + '/' + PLUME_TOTAL;
      verse($('eVerse'), POEMS[3], 1.6); $('end').classList.remove('hidden'); G.poemT = 0; $('fade').classList.remove('on');
    }, 900);
  }

  // ---------------------------------------------------------------- Cámara
  function camTarget() {
    const p = pl;
    if (p.onGround || p.state === 'hang' || p.state === 'climb' || p.state === 'swing') cam.groundY = p.state === 'hang' || p.state === 'climb' ? p.y - 20 : p.state === 'swing' ? p.rope.ay + p.rope.len + 30 : p.y;
    else if (p.y > cam.groundY + 30) cam.groundY = p.y - 30;
    else if (p.y < cam.groundY - 170) cam.groundY = p.y + 170;
    let tx = p.x + cam.lookX - viewW / 2, ty = cam.groundY - 324;
    if (boss && boss.state !== 'dead' && boss.state !== 'patrol' && Math.abs(boss.x - p.x) < viewW * 0.8) tx = (p.x + boss.x) / 2 - viewW / 2;
    if (G.state === 'ending' || G.state === 'end') { const f = L.finale; tx = (rowena && G.endT > 4.6 ? Math.min(rowena.x + 40, f.edgeX + 6) : f.doorX + 30) - viewW / 2; ty = f.y - 336; }
    return [clamp(tx, 0, LW * T - viewW), clamp(ty, 0, LH * T - VIEW_H)];
  }
  function updateCamera(dt) {
    cam.lookX = lerp(cam.lookX, pl.dir * 70, 1 - Math.exp(-2 * dt));
    const [tx, ty] = camTarget(), slow = G.state === 'ending';
    cam.x = lerp(cam.x, tx, 1 - Math.exp(-(slow ? 1.6 : 6) * dt)); cam.y = lerp(cam.y, ty, 1 - Math.exp(-(slow ? 1.6 : 4.5) * dt));
    cam.shake = Math.max(0, cam.shake - dt * 26);
  }
  function snapCamera() { cam.lookX = pl.dir * 70; cam.groundY = pl.y; const [tx, ty] = camTarget(); cam.x = tx; cam.y = ty; }

  // ---------------------------------------------------------------- Render
  const fires = []; // fuegos visibles este fotograma
  function collectFires(sx, sy, dt) {
    fires.length = 0;
    const vis = (x, y, r) => x + r > sx && x - r < sx + viewW && y + r > sy && y - r < sy + VIEW_H;
    const fl = (ph) => 0.86 + 0.09 * Math.sin(G.time * 11 + ph) + 0.05 * Math.sin(G.time * 23.7 + ph * 2.3) + (Math.random() - 0.5) * 0.04;
    for (const t of L.torches) if (vis(t.x, t.y, t.r)) { fires.push({ x: t.x, y: t.y - 6, r: t.r, poly: t.poly, i: fl(t.ph), w: t.w || 3, p: t.p || 1 }); }
    for (const c of L.checkpoints) if (c.lit && vis(c.x, c.ly, c.r)) fires.push({ x: c.x, y: c.ly, r: c.r, poly: c.poly, i: fl(c.x), w: 8, p: 1.5 });
    for (const b of L.bowls) if (vis(b.x, b.ly, b.r)) fires.push({ x: b.x, y: b.ly - 4, r: b.r, poly: b.poly, i: fl(b.x), w: 10, p: 1.7 });
    const nj = fires.length;
    for (const j of L.jets) if (j.hot > 0.1 && vis(j.x, j.y - 56, 250)) fires.push({ x: j.x, y: j.y - 56, r: 250, poly: j.poly, i: j.hot * fl(j.x), w: 2, p: 1, jet: true });
    for (let k = 0; k < nj; k++) { const f = fires[k]; if (!(f.x > sx - 40 && f.x < sx + viewW + 40 && f.y > sy - 60 && f.y < sy + VIEW_H + 60)) continue;
      flame(f.x, f.y, f.w, f.p, dt);
      if (audio.ready && Math.random() < dt * 5 && Math.abs(f.x - pl.x) < 260) sfx.crackle();
    }
  }

  function renderLight(sx, sy) {
    Lx.setTransform(1, 0, 0, 1, 0, 0); Lx.globalCompositeOperation = 'source-over'; Lx.globalAlpha = 1;
    Lx.fillStyle = css(L.theme.ambIn); Lx.fillRect(0, 0, Lcv.width, Lcv.height);
    Lx.drawImage(SPR.staticLight, -sx * LM, -sy * LM);
    Lx.globalCompositeOperation = 'lighter';
    if (G.dawn > 0) { Lx.fillStyle = rgba(150, 96, 60, G.dawn * 0.8); Lx.fillRect(0, 0, Lcv.width, Lcv.height); } // el alba calienta la piedra
    Lx.setTransform(LM, 0, 0, LM, -sx * LM, -sy * LM);
    for (const f of fires) { Lx.save(); Lx.clip(f.poly); Lx.globalAlpha = Math.min(1, f.i); Lx.drawImage(SPR.light, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); if (f.i > 1) { Lx.globalAlpha = f.i - 1; Lx.drawImage(SPR.light, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } Lx.restore(); }
    Lx.globalAlpha = 0.34; Lx.drawImage(SPR.cool, pl.x - 150, pl.y - 190, 300, 300);
    for (const o of L.potions) if (!o.taken) { Lx.globalAlpha = 0.5; Lx.drawImage(SPR.red, o.x - 46, o.y - 60, 92, 92); }
    for (const m of L.plats) if (m.type === 'lin') { Lx.globalAlpha = 0.85; Lx.drawImage(SPR.light, m.x - m.w / 2 - 124, m.y - 156, 260, 260); }
    for (const o of L.pickups) if (!o.taken) { Lx.globalAlpha = 0.7; Lx.drawImage(SPR.cool, o.x - 90, o.y - 90, 180, 180); }
    for (const o of L.plumes) if (!o.taken) { Lx.globalAlpha = 0.6; Lx.drawImage(SPR.cool, o.x - 70, o.y - 70, 140, 140); }
    for (const f of flashes) { Lx.globalAlpha = (f.life / f.max) * (f.glint ? 0.5 : 0.9); Lx.drawImage(SPR.light, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
    Lx.globalAlpha = 1;
  }

  function drawWorld(c, sx, sy) {
    const x0 = sx - 80, x1 = sx + viewW + 80, y0 = sy - 140, y1 = sy + VIEW_H + 140;
    const vis = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
    for (const b of L.banners) if (vis(b.x, b.y)) drawBanner(c, b, G.time);
    if (L.finale) drawFinale(c, L.finale, G.time);
    for (const w of L.wheels) if (vis(w.x, w.y) || vis(w.x - w.r, w.y) || vis(w.x + w.r, w.y)) drawWheel(c, w, G.time);
    for (const t of L.torches) if (vis(t.x, t.y)) drawSconce(c, t);
    for (const g of L.gates) if (vis(g.tx * T, g.ty * T)) drawGate(c, g);
    for (const p of L.plates) if (vis(p.tx * T, p.ty * T)) drawPlate(c, p);
    for (const lg of L.logs) if (vis(lg.x, lg.y) || vis(lg.x + lg.len * T, lg.y)) drawLog(c, lg);
    for (const cr of L.crumbles) {
      if (cr.gone || !vis(cr.tx * T, cr.ty * T + (cr.off || 0))) continue;
      const wood = mat[idx(cr.tx, cr.ty)] === WOOD_M;
      if (cr.fall) drawCrumble(c, cr.tx * T, cr.ty * T + cr.off, 0, cr.off * 0.0016 * (cr.tx & 1 ? 1 : -1), wood);
      else drawCrumble(c, cr.tx * T, cr.ty * T, cr.t >= 0 ? Math.sin(cr.t * 90) * 1.6 : 0, 0, wood);
    }
    for (const cp of L.checkpoints) if (vis(cp.x, cp.y)) drawBrazier(c, cp.x, cp.y, false);
    for (const b of L.bowls) if (vis(b.x, b.y)) drawBrazier(c, b.x, b.y, true);
    for (const b of L.bows) if (vis(b.x, b.y)) drawBow(c, b);
    for (const j of L.jets) if (vis(j.x, j.y)) drawJet(c, j);
    for (const d of L.drops) if (vis(d.x, d.y) || vis(d.tieX, d.tieY)) drawDrop(c, d);
    for (const m of L.plats) if (vis(m.x, m.y)) drawPlat(c, m);
    for (const r of L.ropes) if (vis(r.ax, r.ay + r.len) || vis(r.ax, r.ay)) drawRope(c, r);
    for (const o of L.potions) if (!o.taken && vis(o.x, o.y)) drawPotion(c, o.x, o.y, G.time);
    for (const o of L.pickups) if (!o.taken && vis(o.x, o.y)) drawFeather(c, o.x, o.y, G.time);
    for (const o of L.plumes) if (!o.taken && vis(o.x, o.y)) drawPlume(c, o.x, o.y, G.time);
    for (const e of npcs) if (vis(e.x, e.y)) drawFigure(c, e, G.time);
    for (const e of foes) if (!e.gone && e.state === 'dead' && vis(e.x, e.y)) drawFigure(c, e, G.time);
    for (const e of foes) if (!e.gone && e.state !== 'dead' && vis(e.x, e.y)) drawFigure(c, e, G.time);
    if (crown) drawCrown(c, crown);
    if (rowena) { c.globalAlpha = rowena.alpha; drawFigure(c, rowena, G.time); c.globalAlpha = 1; }
    if (!(pl.inv > 0 && pl.state !== 'hurt' && pl.state !== 'dead' && Math.floor(G.time * 16) % 2 === 0 && G.state === 'play')) drawFigure(c, pl, G.time);
    for (const o of bolts) drawBolt(c, o);
    for (const b of L.blades) if (vis(b.ax, b.ay + b.len)) drawBlade(c, b);
    for (const p of parts) {
      const t = p.life / p.max;
      if (p.k === 'dust') { c.globalAlpha = t * 0.7; const s = p.size * (1.6 - t * 0.6); c.drawImage(SPR.dust, p.x - s / 2, p.y - s / 2, s, s); }
      else if (p.k === 'smoke') { c.globalAlpha = Math.sin(t * Math.PI) * 0.3; c.fillStyle = '#16130f'; c.beginPath(); c.arc(p.x, p.y, p.size * (1.7 - t * 0.7), 0, TAU); c.fill(); }
      else if (p.k === 'wind') { c.globalAlpha = Math.sin(t * Math.PI) * 0.34; c.fillStyle = '#e4ecf2'; c.fillRect(p.x - Math.abs(p.vx) * 0.05, p.y, Math.abs(p.vx) * 0.1, 1.3); }
      else if (p.k === 'debris') { c.globalAlpha = Math.min(1, t * 3); c.fillStyle = p.cloth ? '#7a1420' : p.wood ? '#6b4f30' : '#8d877f'; c.save(); c.translate(p.x, p.y); c.rotate(p.rot + p.life * 6); c.fillRect(-p.size / 2, -p.size / 2, p.size * (p.wood ? 2.2 : 1), p.size * 0.8); c.restore(); }
      else if (p.k === 'drop') { c.globalAlpha = Math.min(1, t * 3); c.fillStyle = '#6a1a1c'; c.beginPath(); c.arc(p.x, p.y, 1.5, 0, TAU); c.fill(); }
      else if (p.k === 'blade') { p.rot += p.spin * 0.016; c.globalAlpha = Math.min(1, t * 2); c.save(); c.translate(p.x, p.y - 2); c.rotate(p.rot); c.fillStyle = '#c4ccd8'; c.fillRect(-p.len / 2, -1.2, p.len, 2.4); c.fillStyle = '#8a6c44'; c.fillRect(-p.len / 2 - 5, -1.4, 6, 2.8); c.restore(); }
    }
    c.globalAlpha = 1;
  }

  function drawGlow(c, sx, sy) {
    c.globalCompositeOperation = 'lighter';
    for (const s of L.shafts) { // haces de luna
      if (s.pts[2] < sx - 300 || s.pts[0] > sx + viewW + 300 || s.y1 < sy || s.y0 > sy + VIEW_H) continue;
      const k = s.col, g = c.createLinearGradient(0, s.y0, 0, s.y1);
      g.addColorStop(0, rgba(k[0], k[1], k[2], 0.17 * s.alpha)); g.addColorStop(1, rgba(k[0], k[1], k[2], 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(s.pts[0], s.pts[1]); for (let i = 2; i < 8; i += 2) c.lineTo(s.pts[i], s.pts[i + 1]); c.closePath(); c.fill();
      const w = s.pts[2] - s.pts[0], len = s.y1 - s.y0;
      for (let i = 0; i < 7; i++) { // motas de polvo en la luz
        const u = (G.time * 0.035 + i * 0.143 + s.y0 * 0.001) % 1, yy = s.y0 + u * len, kk = (yy - s.y0) / len;
        const xx = lerp(s.pts[0], s.pts[6], kk) + (0.5 + 0.42 * Math.sin(G.time * 0.6 + i * 2.4)) * (w + kk * len * 0.24);
        c.globalAlpha = Math.sin(u * Math.PI) * 0.4 * Math.min(1, s.alpha); c.drawImage(SPR.white, xx - 2, yy - 2, 4, 4);
      }
      c.globalAlpha = 1;
    }
    for (const f of fires) { const r = (62 + f.w * 3) * f.i; c.globalAlpha = 0.8; c.drawImage(SPR.halo, f.x - r, f.y - r - 4, r * 2, r * 2); }
    for (const o of L.potions) if (!o.taken) { c.globalAlpha = 0.5 + 0.2 * Math.sin(G.time * 3); c.drawImage(SPR.red, o.x - 20, o.y - 34, 40, 40); }
    for (const o of L.pickups) if (!o.taken) { c.globalAlpha = 0.5 + 0.2 * Math.sin(G.time * 2); c.drawImage(SPR.white, o.x - 30, o.y - 30, 60, 60); }
    for (const o of L.plumes) if (!o.taken) { c.globalAlpha = 0.4 + 0.2 * Math.sin(G.time * 2.4 + o.x); c.drawImage(SPR.white, o.x - 24, o.y - 24, 48, 48); }
    for (const fy of flies) { // luciérnagas
      const x = fy.x + Math.sin(G.time * fy.sp + fy.ph) * 40, y = fy.y + Math.sin(G.time * fy.sp * 1.7 + fy.ph * 2) * 22;
      if (x < sx - 20 || x > sx + viewW + 20) continue;
      c.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(G.time * 1.6 + fy.ph * 5)); c.drawImage(SPR.fly, x - 6, y - 6, 12, 12);
    }
    if (pl.swordOut && pl.J) { // la daga brilla más cuanto más entero está Eamon
      const J = pl.J, tx = pl.x + pl.dir * (J.hF.x + J.sd.x * 10), ty = pl.y + J.hF.y + J.sd.y * 10, k = pl.hp / pl.maxHp;
      c.globalAlpha = 0.16 + 0.5 * k; c.drawImage(SPR.cool, tx - 22, ty - 22, 44, 44);
    }
    for (const p of parts) {
      const t = p.life / p.max;
      if (p.k === 'flame') { const s = p.size * (0.35 + 0.65 * t); c.globalAlpha = Math.min(1, t * 2.4) * 0.9; c.drawImage(t > 0.62 ? SPR.fl0 : t > 0.3 ? SPR.fl1 : SPR.fl2, p.x - s, p.y - s, s * 2, s * 2); }
      else if (p.k === 'ember') { c.globalAlpha = Math.min(1, t * 2); c.drawImage(SPR.fl1, p.x - 2.2, p.y - 2.2, 4.4, 4.4); }
      else if (p.k === 'spark') { c.globalAlpha = Math.min(1, t * 2.5); c.strokeStyle = '#ffe9b0'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke(); }
    }
    for (const f of flashes) {
      const t = f.life / f.max;
      if (f.glint) { c.globalAlpha = t; const s = 26 * (1.4 - t * 0.4) * (f.red ? 1.7 : 1); if (f.red) c.drawImage(SPR.red, f.x - s * 2.4, f.y - s * 2.4, s * 4.8, s * 4.8); c.drawImage(SPR.white, f.x - s * 1.6, f.y - 2.5, s * 3.2, 5); c.drawImage(SPR.white, f.x - 2.5, f.y - s * 1.6, 5, s * 3.2); c.drawImage(SPR.white, f.x - s / 2, f.y - s / 2, s, s); }
      else { c.globalAlpha = t * 0.8; c.drawImage(SPR.white, f.x - 30, f.y - 30, 60, 60); }
    }
    for (const e of [pl, ...foes]) { // estela del acero
      const tr = e.trail; if (!tr || tr.length < 2) continue;
      for (let i = 1; i < tr.length; i++) {
        const a = tr[i - 1], b = tr[i];
        c.globalAlpha = (b.life / 0.16) * 0.55; c.fillStyle = '#dfe9ff';
        c.beginPath(); c.moveTo(a.x1, a.y1); c.lineTo(a.x2, a.y2); c.lineTo(b.x2, b.y2); c.lineTo(b.x1, b.y1); c.closePath(); c.fill();
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (bird) drawBird(c, bird.x, bird.y, bird.t * 9, Math.max(0.35, 1 - bird.t * 0.06));
  }

  function finish() { // viñeta y grano
    M.setTransform(S, 0, 0, S, 0, 0); M.globalAlpha = 1; M.globalCompositeOperation = 'source-over';
    if (vignette) M.drawImage(vignette, 0, 0, viewW, VIEW_H);
    if (grainPat) {
      M.globalCompositeOperation = 'overlay'; M.globalAlpha = 0.09; M.fillStyle = grainPat;
      const ox = (Math.random() * 128) | 0, oy = (Math.random() * 128) | 0;
      M.setTransform(1, 0, 0, 1, -ox, -oy); M.fillRect(ox, oy, canvas.width, canvas.height);
      M.globalAlpha = 1; M.globalCompositeOperation = 'source-over';
    }
  }

  function render(dt) {
    ART.frame++;
    const shx = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0, shy = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;
    const sx = clamp(cam.x + shx, 0, LW * T - viewW), sy = clamp(cam.y + shy, 0, LH * T - VIEW_H);
    collectFires(sx, sy, dt);

    Ac.setTransform(1, 0, 0, 1, 0, 0); Ac.globalCompositeOperation = 'source-over'; Ac.clearRect(0, 0, A.width, A.height);
    const CH = ART.CH, cx0 = Math.max(0, Math.floor(sx / CH)), cx1 = Math.min(Math.ceil((LW * T) / CH) - 1, Math.floor((sx + viewW) / CH));
    const cy0 = Math.max(0, Math.floor(sy / CH)), cy1 = Math.min(Math.ceil((LH * T) / CH) - 1, Math.floor((sy + VIEW_H) / CH));
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const cv = getChunk(cx, cy), dx0 = Math.round((cx * CH - sx) * S), dx1 = Math.round(((cx + 1) * CH - sx) * S), dy0 = Math.round((cy * CH - sy) * S), dy1 = Math.round(((cy + 1) * CH - sy) * S);
      Ac.drawImage(cv, dx0, dy0, dx1 - dx0, dy1 - dy0);
    }
    // Un trozo vecino por fotograma, para que el avance no dé tirones.
    warm: for (let cy = cy0 - 1; cy <= cy1 + 1; cy++) for (let cx = cx0 - 1; cx <= cx1 + 1; cx++) {
      if (cx < 0 || cy < 0 || cx * CH >= LW * T || cy * CH >= LH * T || hasChunk(cx, cy)) continue;
      getChunk(cx, cy); break warm;
    }
    Ac.setTransform(S, 0, 0, S, -sx * S, -sy * S);
    drawWorld(Ac, sx, sy);

    Bc.setTransform(1, 0, 0, 1, 0, 0); Bc.globalCompositeOperation = 'copy'; Bc.drawImage(A, 0, 0);
    renderLight(sx, sy);
    Ac.setTransform(1, 0, 0, 1, 0, 0); Ac.imageSmoothingEnabled = true;
    Ac.globalCompositeOperation = 'multiply'; Ac.drawImage(Lcv, 0, 0, Lcv.width, Lcv.height, 0, 0, (Lcv.width * S) / LM, (Lcv.height * S) / LM);
    Ac.globalCompositeOperation = 'destination-in'; Ac.drawImage(B, 0, 0);
    Ac.globalCompositeOperation = 'source-over';

    M.setTransform(S, 0, 0, S, 0, 0); M.globalAlpha = 1; M.globalCompositeOperation = 'source-over';
    const camv = { x: sx, y: sy };
    drawSky(M, camv, viewW, G.time, G.dawn);
    M.setTransform(1, 0, 0, 1, 0, 0); M.drawImage(A, 0, 0);
    M.setTransform(S, 0, 0, S, -sx * S, -sy * S);
    drawGlow(M, sx, sy);
    M.setTransform(S, 0, 0, S, 0, 0);
    drawFore(M, camv, viewW, G.time);
    M.globalAlpha = 0.26; tileX(M, SPR.fog, -sx * 0.6 - G.time * 9, VIEW_H - 150, 1024, 230, viewW);
    M.globalAlpha = 0.16; tileX(M, SPR.fog, -sx * 0.9 + G.time * 5, VIEW_H - 100, 1400, 200, viewW);
    M.globalAlpha = 1;
    if (G.state === 'play' && pl.hp <= 1 && pl.state !== 'dead') { // el pulso en las sienes cuando queda un soplo de vida
      const g = M.createRadialGradient(viewW / 2, VIEW_H / 2, VIEW_H * 0.3, viewW / 2, VIEW_H / 2, viewW * 0.62);
      g.addColorStop(0, 'rgba(90,10,16,0)'); g.addColorStop(1, rgba(90, 10, 16, 0.3 + 0.2 * Math.sin(G.time * 5.4)));
      M.fillStyle = g; M.fillRect(0, 0, viewW, VIEW_H);
    }
    finish();
  }

  // ---------------------------------------------------------------- Lienzos de las transiciones
  function renderPoem(dt) {
    const t = (G.poemT += dt), w = viewW, h = VIEW_H, c = M;
    c.setTransform(S, 0, 0, S, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (G.poem === 0) { // la lluvia sobre el barro se vuelve gotas en un cristal empañado
      let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d2629'); g.addColorStop(0.55, '#3b4947'); g.addColorStop(1, '#55625a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) { c.globalAlpha = 0.05; const bx = (hash2(i, 1) * w + t * (4 + i)) % (w + 300) - 150; c.drawImage(SPR.white, bx - 190, 120 + hash2(i, 2) * 220 - 150, 380, 300); }
      c.globalAlpha = 0.5; c.drawImage(SPR.halo, w * 0.7 - 120, h * 0.5 - 120, 240, 240); c.globalAlpha = 1;
      c.fillStyle = 'rgba(176,192,186,.1)'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) { // regueros
        const x = (0.06 + hash2(i, 5) * 0.88) * w, t0 = 0.6 + hash2(i, 6) * 5, sp = 34 + hash2(i, 7) * 80; if (t < t0) continue;
        const y = Math.min(h + 20, (t - t0) * sp), wob = (yy) => Math.sin(yy * 0.045 + i * 2) * 5;
        c.strokeStyle = 'rgba(190,214,214,.11)'; c.lineWidth = 5 + hash2(i, 8) * 4; c.lineCap = 'round'; c.beginPath();
        for (let yy = -10; yy <= y; yy += 12) c.lineTo(x + wob(yy), yy); c.stroke();
        c.globalAlpha = 0.9; c.drawImage(SPR.white, x + wob(y) - 6, y - 7, 12, 15); c.globalAlpha = 1;
      }
      c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 90; i++) { // gotas prendidas en el vidrio
        if (i / 90 > t / 5) break;
        const x = hash2(i, 11) * w, y = hash2(i, 12) * h, r = 1.4 + hash2(i, 13) * 3.8;
        c.fillStyle = 'rgba(14,20,22,.3)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.fillStyle = 'rgba(226,240,238,.55)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.32, r * 0.42, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(206,224,222,.22)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y, r, 0.4, 2.6); c.stroke();
      }
    } else if (G.poem === 1) { // las ramas se entrelazan como rejas de catedral; la luz se vuelve fría y plateada
      let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#02080a'); g.addColorStop(1, '#0c2228'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      const k = Math.min(1, t / 7);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + 0.6 * k; c.drawImage(SPR.cool, w / 2 - 330, 150 - 330, 660, 660);
      c.globalAlpha = 0.3 * k; c.drawImage(SPR.white, w / 2 - 170, 150 - 170, 340, 340); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      const bars = Math.max(0, Math.min(1, (t - 2.4) / 4));
      if (bars > 0) { // la reja
        c.strokeStyle = rgba(3, 9, 11, bars); c.lineWidth = 7; c.lineCap = 'butt';
        const n = Math.ceil(w / 92) + 1, x0 = w / 2 - (n * 92) / 2;
        for (let i = 0; i <= n; i++) { const x = x0 + i * 92; c.beginPath(); c.moveTo(x, h); c.lineTo(x, 150); c.stroke(); if (i < n) { c.beginPath(); gothicPath(c, x + 46, h + 10, 170, 92); c.stroke(); } }
        c.lineWidth = 4; for (const yy of [250, 350]) { c.beginPath(); c.moveTo(0, yy); c.lineTo(w, yy); c.stroke(); }
      }
      c.strokeStyle = '#030a0c'; c.lineCap = 'round';
      for (let i = 0; i < 18; i++) { // ramas que crecen desde los bordes
        const left = i & 1, y0 = hash2(i, 21) * h, x0 = left ? -10 : w + 10, dir = left ? 1 : -1, len = w * (0.42 + hash2(i, 22) * 0.3), prog = clamp((t - hash2(i, 23) * 2) / 5, 0, 1);
        if (prog <= 0) continue;
        c.lineWidth = 3 + hash2(i, 24) * 9; c.setLineDash([len * 1.25 * prog, 4000]);
        c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 + dir * len * 0.4, y0 - 60 + hash2(i, 25) * 120, x0 + dir * len * 0.7, 150 + (y0 - 150) * 0.6, x0 + dir * len, 120 + hash2(i, 26) * 160); c.stroke();
        c.lineWidth *= 0.45; c.beginPath(); c.moveTo(x0 + dir * len * 0.5, y0 + (150 - y0) * 0.25); c.quadraticCurveTo(x0 + dir * len * 0.62, y0 - 70, x0 + dir * len * 0.82, y0 - 110 + hash2(i, 27) * 60); c.stroke();
      }
      c.setLineDash([]);
    } else { // el eco de las espadas se apaga; queda un latido y una puerta pesada que cede
      c.fillStyle = '#030305'; c.fillRect(0, 0, w, h);
      if (t < 2.2) { c.strokeStyle = '#ffe9b0'; c.lineWidth = 1.4; for (let i = 0; i < 10; i++) { c.globalAlpha = (1 - t / 2.2) * 0.6 * Math.random(); const a = Math.random() * TAU, r = 20 + Math.random() * 90; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 0.6); c.lineTo(w / 2 + Math.cos(a) * (r + 12), h / 2 + Math.sin(a) * (r + 12) * 0.6); c.stroke(); } c.globalAlpha = 1; }
      const ph = t % 1.2, beat = Math.floor(t / 1.2), pulse = Math.exp(-ph * 7) + (ph > 0.26 ? 0.6 * Math.exp(-(ph - 0.26) * 9) : 0);
      if (beat !== G.heart && t > 1) { G.heart = beat; sfx.heart(); }
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = t > 1 ? 0.1 + 0.3 * pulse : 0; const rr = 250 + pulse * 50; c.drawImage(SPR.red, w / 2 - rr, h / 2 - rr * 0.8, rr * 2, rr * 1.6);
      const o = clamp((t - 3.4) / 6, 0, 1);
      if (o > 0) {
        if (!G.doorS) { G.doorS = true; sfx.door(); }
        const dw = 2 + o * 40;
        c.globalAlpha = 0.6 * o; c.drawImage(SPR.sun, w / 2 - 260, h / 2 - 300, 520, 600);
        c.globalAlpha = 1; let g = c.createLinearGradient(0, 40, 0, h - 50); g.addColorStop(0, '#ffdc9c'); g.addColorStop(1, '#f2b062'); c.fillStyle = g; c.fillRect(w / 2 - dw / 2, 40, dw, h - 90);
        g = c.createLinearGradient(0, h - 50, 0, h); g.addColorStop(0, rgba(255, 214, 160, 0.5 * o)); g.addColorStop(1, 'rgba(255,214,160,0)'); c.fillStyle = g;
        c.beginPath(); c.moveTo(w / 2 - dw / 2, h - 50); c.lineTo(w / 2 + dw / 2, h - 50); c.lineTo(w / 2 + dw * 2 + 40, h); c.lineTo(w / 2 - dw * 2 - 40, h); c.fill();
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    finish();
  }

  // Epílogo: Eamon y Rowena ante el amanecer; un ave alza el vuelo.
  let duo = null;
  function renderEpilogue(dt) {
    const t = (G.poemT += dt), w = viewW, h = VIEW_H, c = M;
    c.setTransform(S, 0, 0, S, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c4380'); g.addColorStop(0.4, '#9a82ac'); g.addColorStop(0.68, '#f0a47c'); g.addColorStop(0.86, '#ffdca0'); g.addColorStop(1, '#ffe9c0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sy = 262 - Math.min(44, t * 2.4);
    c.globalCompositeOperation = 'lighter'; c.drawImage(SPR.sun, w * 0.66 - 380, sy - 380, 760, 760); c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#fffef6'; c.beginPath(); c.arc(w * 0.66, sy, 21, 0, TAU); c.fill();
    tileX(c, SKY.clouds[0], -t * 3, 30, 1024, 220, w);
    for (const [base, amp, per, seed, col] of [[300, 46, 5, 3, '#a9788c'], [330, 40, 7, 9, '#74546e'], [362, 34, 9, 17, '#463650']]) { // colinas
      c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, base - pfbm1((x + seed * 400) / 2048 * per, per, seed, 3) * amp);
      c.lineTo(w, h); c.fill();
      const hz = c.createLinearGradient(0, base, 0, base + 60); hz.addColorStop(0, 'rgba(255,214,170,0)'); hz.addColorStop(1, 'rgba(255,214,170,.3)'); c.fillStyle = hz; c.fillRect(0, base, w, 60);
    }
    const dx0 = Math.max(-34, w * 0.3 - 120), lx = Math.max(w * 0.46, dx0 + 168);
    c.fillStyle = '#17131f'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 372); c.lineTo(lx, 372); c.lineTo(lx + 18, 386); c.lineTo(lx + 5, 404); c.lineTo(lx + 28, h); c.fill(); // la piedra
    c.fillStyle = 'rgba(255,226,180,.4)'; c.fillRect(0, 372, lx, 1.6);
    if (!duo) { // siluetas a contraluz
      duo = mkCanvas(360, 280); const dc = duo.getContext('2d'); dc.scale(2, 2);
      const a = makeFigure('eamon', 60, 132), b = makeFigure('rowena', 104, 132); a.dir = 1; b.dir = 1; a.cape = null;
      a.pose = POSE.idle(0); a.pose.head = -0.12; a.J = solveJoints(a.pose, 17); b.pose = POSE.idle(1); b.pose.head = -0.14; b.J = solveJoints(b.pose, 1);
      drawFigure(dc, a, 0); drawFigure(dc, b, 0);
      dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-atop'; dc.fillStyle = 'rgba(22,16,30,.8)'; dc.fillRect(0, 0, 360, 280);
    }
    c.drawImage(duo, dx0, 372 - 264 * 0.62, 360 * 0.62, 280 * 0.62);
    const bt = t * 0.11 % 1.4, bx = lerp(w * 0.44, w * 0.68, Math.min(1, bt)), by = lerp(330, 250, Math.min(1, bt)) - Math.sin(bt * 3) * 16; // el ave
    c.globalAlpha = clamp((1.25 - bt) * 3, 0, 1); drawBird(c, bx, by, t * 8, 1.5 - Math.min(1, bt) * 1.1); c.globalAlpha = 1;
    finish();
  }

  // ---------------------------------------------------------------- Interfaz
  const HINTS = {
    move: ['Mueve el <b>JOYSTICK</b> para avanzar.', '<b>← →</b> o <b>A D</b> para avanzar.'],
    jump: ['Salta con el botón <b>▲</b>.', '<b>ESPACIO</b> para saltar.'],
    climb: ['Salta contra el muro para agarrarte al borde. Sube el joystick o pulsa <b>▲</b> para trepar.', 'Salta contra el muro para agarrarte al borde. <b>↑</b> o <b>ESPACIO</b> para trepar, <b>↓</b> para soltarte.'],
    stakes: 'Estacas afiladas en el barro. Coge carrerilla y salta.',
    slide: ['El granero del diezmo cierra el camino. Corre y baja el joystick para deslizarte por debajo.', 'El granero del diezmo cierra el camino. Corre y pulsa <b>↓</b> para deslizarte por debajo.'],
    checkpoint: 'Cada hoguera guarda tu avance y cura tus heridas.',
    sword: ['Saca la daga con <b>⚔</b> y vuelve a pulsar para golpear. Retrocede justo antes del golpe para desviarlo: dos desvíos limpios y el guardia se rinde.', '<b>X</b> saca la daga y golpea. Retrocede justo antes del golpe para desviarlo: dos desvíos limpios y el guardia se rinde.'],
    sheathe: ['Con la daga en la mano no puedes trepar ni correr. Baja el joystick para envainar.', 'Con la daga en la mano no puedes trepar ni correr. <b>↓</b> para envainar.'],
    bridge: 'Las tablas del puente están podridas. No te detengas.',
    toll: 'La barrera del peaje se alza con una losa. Búscala en lo alto del muro y corre.',
    forest: 'Más allá de las lindes, el bosque guarda silencio. Sigue la luz de la luna.',
    thorns: 'Zarzas. Salta de rama en rama.',
    rope: ['Salta hacia la maroma para agarrarte. Suéltate con <b>▲</b> en lo alto del vaivén.', 'Salta hacia la maroma para agarrarte. Suéltate con <b>ESPACIO</b> en lo alto del vaivén.'],
    log: 'Ese tronco seco está a punto de caer. Dos tajos con la daga y tendrás puente.',
    bow: 'Una ballesta emboscada. Deslízate bajo el roble caído, o avanza con la daga en la mano para desviar los virotes.',
    feather: 'Una pluma blanca junto a una cinta azul, rota. Alguien, allá arriba, sueña con el viento.',
    cliff: 'Subir al castillo es subir contra el viento.',
    yard: 'El patio de armas. Una losa en lo alto abre la puerta de la torre del homenaje.',
    bowcover: 'La ballesta dispara a compás. Cuenta, y corre entre virote y virote.',
    gallery: 'Pasarelas podridas sobre las brasas. No te detengas, y salta por encima de los virotes.',
    stairs: 'La escalera de caracol se hundió hace años. Trepa de repisa en repisa.',
    elite: 'La guardia de élite. Atrae a uno bajo la carga y corta el amarre; con el otro, desvía, golpea dos veces y vuelve a cubrirte.',
    king: 'El rey Aldred. No todos sus amagos acaban en golpe: espera al de verdad.',
    tower: 'La torre. Arriba, una puerta que nadie ha abierto en años.',
    plume: 'Una pluma blanca. Hay más, escondidas fuera del camino.',
    mill: 'El molino del diezmo muele el grano que no es de quien lo siembra. El camino pasa por su noria.',
    plat: 'Los tablones colgados van y vienen sobre el río. Espera a que lleguen y salta.',
    drop: ['Esa carga cuelga de una maroma atada al poste. Saca la daga con <b>⚔</b>, espera junto al poste a que el guardia venga a por ti y corta el amarre cuando lo tengas debajo.', 'Esa carga cuelga de una maroma atada al poste. Saca la daga (<b>X</b>), espera junto al poste a que el guardia venga a por ti y corta el amarre cuando lo tengas debajo.'],
    wheel: 'La noria no se detiene. Súbete a una pala y deja que te alce hasta la terraza.',
    archer: 'Un ballestero. Con la daga en la mano y de cara a él, desvías sus virotes; si golpeas justo cuando llegan, se los devuelves.',
    walljump: ['Entre dos muros cercanos: salta contra uno y pulsa <b>▲</b> otra vez para impulsarte hacia el otro. Así se sube donde no hay repisas.', 'Entre dos muros cercanos: salta contra uno y pulsa <b>ESPACIO</b> otra vez para impulsarte hacia el otro. Así se sube donde no hay repisas.'],
    pair: 'Dos a la vez. Solo uno ataca cada vez: desvía, responde y no dejes que te rodeen.',
    shield: 'El escudo para todos tus tajos. Desvía su golpe, o deja que falle, y ataca mientras se recompone.',
    heavy: ['El destello rojo anuncia un golpe que rompe la guardia. Apártate: retrocede o salta hacia atrás con <b>▲</b>.', 'El destello rojo anuncia un golpe que rompe la guardia. Apártate: retrocede o salta hacia atrás con <b>ESPACIO</b>.'],
    crypt: 'Bajo la capilla duermen los que el reino olvidó. Los acantilados quedan al otro lado.',
    shieldman: 'Un escudero hace la ronda entre los sepulcros. Sobre su paso cuelga una carga.',
    chimney: 'Una chimenea estrecha. De muro a muro, hasta arriba.',
    duo: 'Un escudero delante y un ballestero detrás. Cúbrete de los virotes mientras abres la guardia del primero.',
    gust: 'El viento sopla a rachas. Esa grieta es demasiado ancha: salta cuando empuje a tu favor.',
    cliffbow: 'Un ballestero en lo alto. Trepa entre virote y virote.',
    headwind: 'Aquí el viento sopla de cara. Espera a que amaine antes de cada salto.',
    chimney2: 'Una grieta en la roca. De muro a muro, hasta la meseta.',
    brute: 'Un alabardero guarda la poterna. Su golpe no se puede parar: sal de su alcance y castígalo mientras recupera el arma.',
    jet: 'Los fogones sueltan llamaradas a compás. La rejilla se pone al rojo antes de escupir fuego.',
    drop2: 'Otra carga colgada. Al escudero no le servirá el escudo si lo atraes debajo.',
    jets2: 'Los fogones se turnan. Entre los dos pares hay sitio para esperar.',
    lift: 'El montaplatos sube y baja sin descanso. Arriba, a un lado la despensa; al otro, el comedor de la guardia.',
    firepit: 'El tablón cruza sobre los hierros. Con la daga en la mano, los virotes no te tocarán.',
    blade: 'Las cuchillas del reloj. La hoja se alza en los extremos de su vaivén: síguela y cruza cuando esté en lo alto.',
    lift2: 'Un montacargas lleva al primer piso de la maquinaria.',
    weight: 'El contrapeso cuelga junto al muro. De uno a otro, hasta arriba.',
    slideblade: ['Esa cuchilla cuelga más alta. Corre y baja el joystick para pasar deslizándote.', 'Esa cuchilla cuelga más alta. Corre y pulsa <b>↓</b> para pasar deslizándote.'],
    hall: 'La antesala del trono. Una losa en lo alto abre el rastrillo.',
    captain: 'El capitán de la guardia. Encadena golpes y amaga: desvía, responde dos veces y vuelve a cubrirte.',
    king2: 'Sin el manto, el rey es más rápido y embiste desde lejos. Su destello rojo no se puede parar.',
  };
  let hintTimer = 0, toastTimer = 0;
  function showHint(key, secs = 6.5) { if (G.state !== 'play') return; if (G.cardT > 0) { G.pendHint = [key, secs]; return; } const el = $('hint'), h = HINTS[key]; el.innerHTML = Array.isArray(h) ? h[input.touch ? 0 : 1] : h; el.classList.add('on'); hintTimer = secs; }
  function hideHint() { $('hint').classList.remove('on'); hintTimer = 0; }
  function toast(txt) { const el = $('toast'); el.textContent = txt; el.classList.add('on'); toastTimer = 2.6; }
  // La vida se cuenta en plumas, y solo asoma cuando cambia o cuando escasea.
  const PIP = '<svg viewBox="0 0 16 30"><path class="fill" d="M8 28C3 20 2 10 8 1.5C14 10 13 20 8 28Z" fill="#f1efe6" stroke="rgba(20,24,30,.8)" stroke-width="1"/><path d="M8 29.5V5M8 20L4.6 16M8 14l3.2-4" fill="none" stroke="rgba(60,70,90,.7)" stroke-width="1"/></svg>';
  function updateHud() {
    const hp = $('hp');
    if (hp.children.length !== pl.maxHp) hp.innerHTML = PIP.repeat(pl.maxHp);
    [...hp.children].forEach((el, i) => el.classList.toggle('off', i >= pl.hp));
    G.hudT = 4; hp.classList.add('show'); hp.classList.toggle('low', pl.hp <= 2);
  }
  function touchUi() {
    $('touch').classList.toggle('on', input.touch && G.state === 'play');
    $('keysHelp').innerHTML = input.touch ? 'Joystick para moverte y deslizarte · <b>⚔</b> daga · <b>▲</b> salto' : '<b>← →</b> moverse · <b>ESPACIO</b> saltar · <b>X</b> daga · <b>↓</b> deslizarse, envainar o soltarse · <b>M</b> sonido';
  }
  input.onTouchMode = touchUi;

  function startGame(cont) {
    audio.init();
    let st = 0, cp = -1;
    const sv = cont ? loadSave() : null;
    G.told = {}; G.plumes = {};
    if (sv) { st = sv.s; cp = sv.cp; sv.f.forEach((id) => { G.plumes[id] = 1; }); G.deaths = sv.d; G.playTime = sv.t; }
    else { G.deaths = 0; G.playTime = 0; }
    enterStage(st, cp);
    G.state = 'play'; resize(); $('title').classList.add('hidden'); $('end').classList.add('hidden'); playUi(true); touchUi(); updateHud(); actCard();
    input.jumpBuf = input.swordBuf = 0;
  }
  $('btnStart').addEventListener('click', () => startGame(false));
  $('btnContinue').addEventListener('click', () => startGame(true));
  $('btnAgain').addEventListener('click', () => { $('fade').classList.add('on'); setTimeout(() => { startGame(false); $('fade').classList.remove('on'); }, 700); });
  $('btnPoem').addEventListener('click', nextAct);
  $('btnMute').addEventListener('click', () => { audio.init(); $('muteWave').style.display = audio.toggleMute() ? 'none' : ''; });
  $('btnFull').addEventListener('click', () => { try { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else app.requestFullscreen().catch(() => {}); } catch (_) {} });
  input.onKey = (code) => {
    if (G.state === 'title' && (code === 'Enter' || code === 'Space')) $('btnStart').click();
    if (G.state === 'poem' && (code === 'Enter' || code === 'Space') && $('btnPoem').classList.contains('show')) nextAct();
    if (code === 'KeyM') $('btnMute').click();
  };
  { const sv = loadSave(); if (sv && (sv.s > 0 || sv.cp >= 0)) $('btnContinue').hidden = false; }

  function resize() {
    const W = app.clientWidth || innerWidth, H = app.clientHeight || innerHeight;
    const portrait = H > W * 1.08;
    let cw = W, ch = H;
    if (portrait && G.state !== 'poem' && G.state !== 'end') ch = Math.round(Math.min(H * 0.56, W * 0.86)); // los lienzos poéticos ocupan toda la pantalla
    if (cw / ch > 2.5) cw = Math.round(ch * 2.5);
    app.classList.toggle('portrait', portrait);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px'; canvas.style.left = Math.round((W - cw) / 2) + 'px';
    viewW = (VIEW_H * cw) / ch;
    let s = (Math.min(window.devicePixelRatio || 1, 2) * ch) / VIEW_H;
    s = Math.min(s, 2.2, Math.sqrt(2.4e6 / (viewW * VIEW_H)));
    s = Math.round(s * 8) / 8;
    if (s !== S) { S = s; ART.S = s; clearChunks(); }
    canvas.width = A.width = B.width = Math.round(viewW * S); canvas.height = A.height = B.height = Math.round(VIEW_H * S);
    Lcv.width = Math.ceil(viewW * LM) + 2; Lcv.height = Math.ceil(VIEW_H * LM) + 2;
    vignette = mkCanvas(256, 128); const vc = vignette.getContext('2d');
    const g = vc.createRadialGradient(128, 58, 30, 128, 64, 150); g.addColorStop(0, 'rgba(0,0,8,0)'); g.addColorStop(0.6, 'rgba(0,0,8,.16)'); g.addColorStop(1, 'rgba(0,0,8,.72)');
    vc.fillStyle = g; vc.fillRect(0, 0, 256, 128);
    grainPat = M.createPattern(SPR.grain, 'repeat');
    snapCamera();
  }

  // ---------------------------------------------------------------- Bucle
  function step(dt) {
    pollInput(dt);
    if (G.state !== 'play') { input.mx = input.my = 0; input.jump = false; input.jumpBuf = input.swordBuf = 0; }
    G.time += dt;
    if (G.state === 'play') G.playTime += dt;
    if (G.state === 'poem' || G.state === 'end') return;
    updatePlats(); updatePlayer(dt);
    for (const e of foes) updateFoe(e, dt);
    updateWorld(dt);
    if (G.state === 'ending') updateEnding(dt);
    if (G.respawn > 0 && pl.state === 'dead') {
      G.respawn -= dt;
      if (G.respawn <= 0.5) $('fade').classList.add('on');
      if (G.respawn <= 0) { G.respawn = -1; resetWorld(); setTimeout(() => $('fade').classList.remove('on'), 120); }
    }
  }

  let last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (document.hidden) return;
    if (G.hitstop > 0) G.hitstop -= dt;
    else if (!window.__alas.manual) { acc += dt; let n = 0; while (acc >= STEP && n++ < 8) { step(STEP); acc -= STEP; } if (acc > STEP) acc = 0; }
    if (G.state === 'poem') { renderPoem(dt); return; }
    if (G.state === 'end') { renderEpilogue(dt); return; }
    animatePlayer(dt);
    for (const e of foes) animateFoe(e, dt);
    for (const e of npcs) { lerpPose(e.pose, e.poseKind === 'kneel' ? POSE.kneel(G.time) : POSE.idle(G.time + e.x), 1 - Math.exp(-8 * dt), e.pose); e.J = solveJoints(e.pose, e.skin.blade); }
    if (rowena) { lerpPose(rowena.pose, rowena.moving ? POSE.run(rowena.runPh, 0.14) : POSE.idle(G.time), 1 - Math.exp(-10 * dt), rowena.pose); rowena.J = solveJoints(rowena.pose, 1); }
    const out = isOut(Math.floor(pl.x / T), Math.floor((pl.y - 40) / T)) ? 1 : 0, wind = out * L.theme.wind * (pl.x > L.windFrom ? 1.8 : 1);
    capeUpdate(pl, dt, -pl.vx * 0.2 + wind * -90 + pl.gust * 240, G.time);
    for (const e of foes) if (e.cape && !e.gone && Math.abs(e.x - pl.x) < viewW) capeUpdate(e, dt, -e.vx * 0.2 - 70 * L.theme.wind, G.time);
    updateParts(dt); updateCamera(dt);
    const fighting = foes.some((e) => e.state !== 'dead' && e.state !== 'patrol');
    G.tension = lerp(G.tension, fighting ? 1 : 0, 1 - Math.exp(-1.5 * dt));
    audio.setTension(G.tension); audio.setWind(Math.min(1, wind));
    if (boss) { const on = G.state === 'play' && boss.state !== 'dead' && boss.state !== 'patrol'; $('boss').classList.toggle('on', on); if (on) $('bossFill').style.width = (100 * boss.hp) / boss.cfg.hp + '%'; }
    if (G.cardT > 0) { G.cardT -= dt; if (G.cardT <= 0) { $('actCard').classList.remove('on'); if (G.pendHint) { const h = G.pendHint; G.pendHint = null; setTimeout(() => showHint(h[0], h[1]), 900); } } }
    if (hintTimer > 0) { hintTimer -= dt; if (hintTimer <= 0) hideHint(); }
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').classList.remove('on'); }
    if (G.hudT > 0) { G.hudT -= dt; if (G.hudT <= 0 && pl.hp > 2) $('hp').classList.remove('show'); }
    render(dt);
  }

  buildSprites(); buildSky(); bakeStaticLight(); spawnFoes();
  if (matchMedia('(pointer: coarse)').matches) input.touch = true;
  touchUi(); resize();
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.suspend(); else { audio.resume(); last = performance.now(); } });
  window.__alas = { G, pl, cam, get L() { return L; }, get foes() { return foes; }, get bolts() { return bolts; },
    go(tx, row) { pl.drawn = pl.swordOut = false; pl.h = STAND_H; pl.rope = null; pl.x = tx * T; pl.y = row * T; pl.vx = pl.vy = 0; pl.peakY = pl.y; setState(pl, 'move'); snapCamera(); },
    get parts() { return parts; }, CFG, total: PLUME_TOTAL,
    hit(e, n = 1) { damageFoe(e, n, pl.dir, e.x, e.y - 46); },
    act(n, cp = -1) { this.stage(Math.max(0, STAGES.findIndex((d) => d.act === n)), cp); },
    stage(n, cp = -1) { enterStage(n, cp); G.state = 'play'; $('fade').classList.remove('on'); $('title').classList.add('hidden'); $('poem').classList.add('hidden'); $('end').classList.add('hidden'); playUi(true); updateHud(); },
    step, render, start: startGame };
  requestAnimationFrame(frame);
})();
