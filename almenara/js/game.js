'use strict';
// Motor: simulación, combate, cámara, luz dinámica y composición final.

(() => {
  const $ = (id) => document.getElementById(id);
  const app = $('app'), canvas = $('view'), M = canvas.getContext('2d');
  const A = mkCanvas(2, 2), Ac = A.getContext('2d');        // arte sin iluminar
  const B = mkCanvas(2, 2), Bc = B.getContext('2d');        // copia para recuperar la transparencia
  const Lcv = mkCanvas(2, 2), Lx = Lcv.getContext('2d');    // mapa de luz de la vista
  let viewW = 800, S = 1, vignette = null, grainPat = null;

  const GRAV = 1600, RUN = 240, JUMP = 530, STEP = 1 / 120;
  const sfx = audio.sfx;
  const sign = (v) => (v < 0 ? -1 : 1);
  const approach = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));

  const G = { state: 'title', time: 0, playTime: 0, deaths: 0, checkpoint: -1, tension: 0, fires: 0, winT: 0, hitstop: 0, respawn: -1 };
  const cam = { x: 0, y: 0, lookX: 60, groundY: L.start.y, shake: 0 };
  const parts = [], flashes = [];

  // ---------------------------------------------------------------- Personajes
  function makeFigure(skinName, x, y) {
    const skin = SKINS[skinName];
    const e = { x, y, vx: 0, vy: 0, hw: 10 * skin.scale, h: 72 * skin.scale, dir: 1, onGround: true, hitWall: 0, skin, pose: POSE.idle(0), J: null,
      swordOut: false, flash: 0, st: 0, state: 'move', runPh: 0, trail: [], reach: 58 };
    e.J = solveJoints(e.pose, skin.blade); capeInit(e);
    return e;
  }
  const pl = makeFigure('hero', L.start.x, L.start.y);
  Object.assign(pl, { hp: 4, maxHp: 4, drawn: false, coyote: 0, peakY: pl.y, inv: 0, grabCool: 0, ledge: null, strikeKind: 0, strikeHit: false, strikeId: 0, queued: false,
    blocking: false, blockT: 0, calm: 0, hop: 0, landT: 0, deadKind: 'die' });

  const CFG = {
    guard: { hp: 3, speed: 96, reach: 56, windup: 0.56, recover: 0.62, cool: [0.5, 1.2], block: 0.3, dmg: 1, see: 340 },
    sergeant: { hp: 4, speed: 122, reach: 60, windup: 0.46, recover: 0.52, cool: [0.35, 0.9], block: 0.5, dmg: 1, see: 380 },
    boss: { hp: 8, speed: 132, reach: 78, windup: 0.5, recover: 0.66, cool: [0.3, 0.8], block: 0.62, dmg: 1, see: 560, combo: 0.55 },
  };
  let foes = [], boss = null;
  function spawnFoes() {
    foes = L.enemies.map((d) => {
      const e = makeFigure(d.type, d.x, d.y);
      Object.assign(e, { def: d, cfg: CFG[d.type], type: d.type, hp: CFG[d.type].hp, state: 'patrol', pdir: hash2(d.x, 3) < 0.5 ? -1 : 1, pause: 0, min: d.min, max: d.max, cool: 0, lost: 0, kind: 0, hit: false, seenStrike: -1, comboLeft: 0, deadKind: 'die', gone: false });
      e.reach = e.cfg.reach; e.dir = e.pdir;
      return e;
    });
    boss = foes.find((f) => f.type === 'boss');
  }
  spawnFoes();

  // ---------------------------------------------------------------- Partículas
  function spawn(o) { if (parts.length < 800) { o.max = o.life; parts.push(o); } }
  function sparks(x, y, n, dx = 0) {
    for (let i = 0; i < n; i++) spawn({ k: 'spark', x, y, vx: rand(-200, 200) + dx * 140, vy: rand(-280, 40), life: rand(0.15, 0.45), g: 900 });
    flashes.push({ x, y, r: 170, life: 0.14, max: 0.14 });
  }
  function dust(x, y, n, vx = 0) { for (let i = 0; i < n; i++) spawn({ k: 'dust', x: x + rand(-7, 7), y: y - rand(0, 4), vx: rand(-34, 34) + vx, vy: rand(-42, -6), life: rand(0.35, 0.8), size: rand(9, 20), g: -18 }); }
  function blood(x, y, dir) { for (let i = 0; i < 7; i++) spawn({ k: 'drop', x, y, vx: dir * rand(40, 190) + rand(-30, 30), vy: rand(-200, -20), life: rand(0.3, 0.6), g: 1100 }); }
  function debris(x, y, n) { for (let i = 0; i < n; i++) spawn({ k: 'debris', x: x + rand(-20, 20), y: y + rand(-6, 14), vx: rand(-70, 70), vy: rand(-120, 30), life: rand(0.6, 1.2), size: rand(2.5, 6.5), g: 1300, rot: rand(TAU) }); }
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
      if (p.k === 'debris' || p.k === 'drop') { if (isSolid(Math.floor(p.x / T), Math.floor(p.y / T))) { p.vy *= -0.25; p.vx *= 0.5; p.y -= 2; if (p.k === 'drop') p.life = Math.min(p.life, 0.08); } }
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
  function startStrike(p) {
    setState(p, 'strike'); p.strikeHit = false; p.queued = false; p.strikeId++; p.blocking = false; input.swordBuf = 0; sfx.swing();
  }
  function hurtPlayer(n, fromX) {
    const p = pl;
    if (p.inv > 0 || p.state === 'dead' || G.state !== 'play') return;
    p.hp -= n; p.flash = 1; cam.shake = Math.max(cam.shake, 7); blood(p.x, p.y - 44, sign(p.x - fromX)); G.hitstop = 0.06;
    if (p.hp <= 0) { killPlayer('die'); p.vx = sign(p.x - fromX) * 160; }
    else { setState(p, 'hurt'); p.vx = sign(p.x - fromX) * 230; p.vy = -130; p.inv = 0.75; p.blocking = false; sfx.hurt(); }
    updateHud();
  }
  function killPlayer(kind) {
    const p = pl; if (p.state === 'dead') return;
    p.hp = 0; setState(p, 'dead'); p.deadKind = kind; p.blocking = false; G.deaths++; G.respawn = 1.7; sfx.die(); updateHud();
  }
  function playerHit() {
    const p = pl; let hitAny = false;
    for (const e of foes) {
      if (e.state === 'dead') continue;
      const dx = e.x - p.x;
      if (sign(dx) !== p.dir && Math.abs(dx) > 10) continue;
      if (Math.abs(dx) > p.reach + e.hw || Math.abs(e.y - p.y) > 54) continue;
      const hx = lerp(p.x, e.x, 0.6), hy = p.y - 46;
      // tras dos golpes seguidos el enemigo se cubre y responde: machacar el botón no basta
      const forced = (e.chain || 0) >= 2 && e.state !== 'stagger';
      if ((forced || e.state === 'block' || (e.state === 'windup' && e.type === 'boss' && Math.random() < 0.35)) && e.dir === -p.dir) {
        sparks(hx, hy, 12, -p.dir); sfx.clash(); p.vx = -p.dir * 150; e.vx = p.dir * 70; cam.shake = Math.max(cam.shake, 3); G.hitstop = 0.04; hitAny = true;
        if (forced) { setState(e, 'block'); e.st = 0.2; e.chain = 0; e.cool = 0; e.riposte = true; }
        continue;
      }
      e.hp--; e.chain = (e.chain || 0) + 1; e.flash = 1; e.vx = p.dir * (e.type === 'boss' ? 130 : 220); blood(hx, hy, p.dir); sparks(hx, hy, 4, p.dir); sfx.hit(); cam.shake = Math.max(cam.shake, 5); G.hitstop = 0.07; hitAny = true;
      if (e.hp <= 0) { setState(e, 'dead'); e.deadKind = 'die'; sfx.die(); }
      else if (!((e.armor || (e.type === 'boss' && Math.random() < 0.5)) && (e.state === 'windup' || e.state === 'strike'))) setState(e, 'hurt');
    }
    return hitAny;
  }

  function updatePlayer(dt) {
    const p = pl; p.st += dt;
    p.inv = Math.max(0, p.inv - dt); p.grabCool = Math.max(0, p.grabCool - dt); p.flash = Math.max(0, p.flash - dt * 5); p.landT = Math.max(0, p.landT - dt);
    const mx = input.mx, my = input.my, wasGround = p.onGround;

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

    let target = 0, accel = p.onGround ? 2100 : 1500, control = true;
    switch (p.state) {
      case 'move':
        if (Math.abs(mx) > 0.15) p.dir = sign(mx);
        target = mx * RUN;
        if (input.jumpBuf > 0 && (p.onGround || p.coyote > 0)) { p.vy = -JUMP; p.onGround = false; p.coyote = 0; input.jumpBuf = 0; sfx.jump(); dust(p.x, p.y, 3); }
        if (input.swordBuf > 0 && p.onGround) { input.swordBuf = 0; setState(p, 'draw'); sfx.draw(); }
        break;
      case 'draw': if (p.st > 0.12) p.swordOut = true; if (p.st >= 0.3) { p.drawn = true; p.calm = 0; setState(p, 'stance'); } break;
      case 'sheathe': if (p.st > 0.14) p.swordOut = false; if (p.st >= 0.26) { p.drawn = false; setState(p, 'move'); } break;
      case 'stance': {
        const foe = nearestFoe(p, 430);
        if (foe) p.dir = sign(foe.x - p.x); else if (Math.abs(mx) > 0.15) p.dir = sign(mx);
        const back = !!foe && mx * p.dir < -0.3;
        if (back && !p.blocking) { p.blocking = true; p.blockT = G.time; }
        if (!back) p.blocking = false;
        target = mx * (p.blocking ? 78 : 124); accel = 1500;
        p.hop = Math.max(0, p.hop - dt); if (p.hop > 0) control = false;
        const alert = foes.some((e) => e.state !== 'dead' && e.state !== 'patrol' && Math.abs(e.x - p.x) < 620);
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
      case 'win': control = false; p.vx = approach(p.vx, 0, 1600 * dt); break;
    }
    if (control) p.vx = approach(p.vx, target, (target === 0 && p.onGround ? 2600 : accel) * dt);
    p.vy = Math.min(940, p.vy + GRAV * dt + (p.vy < 0 && !input.jump && p.state === 'move' ? 1900 * dt : 0));
    moveBody(p, dt);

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
    if (p.state === 'move' && !p.onGround) tryGrab(p);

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
      case 'move':
        if (!p.onGround && p.coyote <= 0) tgt = p.vy < -70 ? POSE.jump() : POSE.fall(G.time);
        else {
          const sp = Math.abs(p.vx);
          if (sp > 22) {
            const prev = p.runPh; p.runPh += (sp / 116) * TAU * dt; tgt = POSE.run(p.runPh, clamp(sp / RUN, 0, 1));
            if (Math.floor(prev / Math.PI + 0.5) !== Math.floor(p.runPh / Math.PI + 0.5)) { sfx.step(); if (sp > 150) dust(p.x - p.dir * 6, p.y, 1, -p.dir * 20); }
          } else tgt = POSE.idle(G.time);
          if (p.landT > 0) tgt = lerpPose(tgt, POSE.land(), clamp(p.landT / 0.14, 0, 0.8));
        }
        break;
      case 'land': tgt = POSE.land(); rate = 26; break;
      case 'hang': tgt = ikLedge(POSE.hang(G.time)); rate = 30; break;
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
      case 'win': tgt = POSE.cheer(G.time); rate = 6; break;
    }
    lerpPose(p.pose, tgt, 1 - Math.exp(-rate * dt), p.pose);
    p.J = solveJoints(p.pose, p.skin.blade);
    trailStep(p, p.state === 'strike' && p.st / 0.44 > 0.24 && p.st / 0.44 < 0.62, dt);
  }
  function trailStep(e, active, dt) {
    for (let i = e.trail.length - 1; i >= 0; i--) { e.trail[i].life -= dt; if (e.trail[i].life <= 0) e.trail.splice(i, 1); }
    if (active && e.swordOut) {
      const sc = e.skin.scale, J = e.J;
      e.trail.push({ x1: e.x + e.dir * sc * (J.hF.x + J.sd.x * 9), y1: e.y + sc * (J.hF.y + J.sd.y * 9), x2: e.x + e.dir * sc * J.tip.x, y2: e.y + sc * J.tip.y, life: 0.16 });
    }
  }

  // ---------------------------------------------------------------- Enemigos
  function canSee(e) {
    const p = pl, c = e.cfg, dx = p.x - e.x;
    if (p.state === 'dead' || Math.abs(dx) > c.see || Math.abs(p.y - e.y) > 62) return false;
    const ty = Math.floor((e.y - 40) / T), a = Math.floor(Math.min(e.x, p.x) / T), b = Math.floor(Math.max(e.x, p.x) / T);
    for (let tx = a; tx <= b; tx++) if (isSolid(tx, ty)) return false;
    for (const g of L.gates) if (g.open < 0.5 && g.tx >= a && g.tx <= b && Math.abs((g.ty + g.h) * T - e.y) < 8) return false;
    return true;
  }
  function enemyHit(e) {
    const p = pl, dx = p.x - e.x;
    if (p.state === 'dead' || G.state !== 'play') return;
    if (sign(dx) !== e.dir && Math.abs(dx) > 10) return;
    if (Math.abs(dx) > e.cfg.reach + 12 || Math.abs(p.y - e.y) > 54) return;
    const sc = e.skin.scale, hx = lerp(e.x, p.x, 0.62), hy = e.y - 46 * sc;
    if (p.drawn && p.blocking && p.dir === -e.dir && p.state === 'stance') {
      const parry = G.time - p.blockT < 0.3;
      sparks(hx, hy, parry ? 22 : 12, e.dir); cam.shake = Math.max(cam.shake, parry ? 6 : 3); G.hitstop = parry ? 0.09 : 0.04;
      if (parry) { setState(e, 'stagger'); e.chain = 0; e.vx = -e.dir * 120; e.comboLeft = 0; sfx.parry(); } else { sfx.clash(); p.vx = e.dir * 170; }
      return;
    }
    hurtPlayer(p.drawn ? e.cfg.dmg : e.cfg.dmg + 1, e.x);
  }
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
        if (p.state === 'dead' || dist > 640 || dy > 150) { e.lost += dt; if (e.lost > (p.state === 'dead' ? 0.9 : 1.8)) { setState(e, 'patrol'); e.swordOut = false; e.lost = 0; } }
        else e.lost = 0;
        if (dy < 70 && p.state !== 'dead') {
          const ideal = c.reach - 12;
          if (dist > ideal + 4) want = e.dir * c.speed; else if (dist < ideal - 18) want = -e.dir * c.speed * 0.6;
          if (p.state === 'strike' && p.strikeId !== e.seenStrike && dist < p.reach + 22) { e.seenStrike = p.strikeId; if (Math.random() < c.block) setState(e, 'block'); }
          e.cool -= dt;
          if (e.state === 'fight' && e.cool <= 0 && dist < c.reach + 8) {
            setState(e, 'windup'); e.chain = 0; e.armor = !!e.riposte; if (e.riposte) { e.riposte = false; e.st = c.windup * 0.35; } e.kind = (Math.random() * 3) | 0; e.comboLeft = c.combo && Math.random() < c.combo ? 1 : 0;
            const sc = e.skin.scale; flashes.push({ x: e.x + e.dir * 6, y: e.y - 70 * sc, r: 90, life: 0.2, max: 0.2, glint: true });
          }
        }
        break;
      case 'windup': if (dist > 4 && e.st < c.windup * 0.6) e.dir = sign(dx); want = dist > c.reach - 8 ? e.dir * c.speed * 0.45 : 0; if (e.st >= c.windup) { setState(e, 'strike'); e.hit = false; sfx.swing(); } break;
      case 'strike':
        want = e.st < 0.12 ? e.dir * 150 : 0;
        if (!e.hit && e.st >= 0.09) { e.hit = true; enemyHit(e); }
        if (e.state === 'strike') {
          if (e.st >= 0.24 && e.comboLeft > 0) { e.comboLeft--; setState(e, 'windup'); e.st = c.windup * 0.5; e.kind = (e.kind + 1) % 3; }
          else if (e.st >= 0.4) setState(e, 'recover');
        }
        break;
      case 'recover': e.armor = false; if (e.st >= c.recover) { setState(e, 'fight'); e.cool = rand(c.cool[0], c.cool[1]); } break;
      case 'block': want = -e.dir * 24; if (e.st >= 0.5) { setState(e, 'fight'); e.cool = Math.min(e.cool, 0.22); } break;
      case 'hurt': free = false; if (e.st >= (e.type === 'boss' ? 0.24 : 0.36)) { setState(e, 'fight'); e.cool = rand(0.2, 0.55); } break;
      case 'stagger': free = false; if (e.st >= 0.8) { setState(e, 'fight'); e.cool = rand(0.3, 0.6); } break;
      case 'dead': free = false; break;
    }
    if (want !== 0 && e.onGround) { // no se despeñan ni pisan pinchos
      const ax = e.x + sign(want) * (e.hw + 8), tx = Math.floor(ax / T), ty = Math.floor((e.y + 4) / T);
      if (!isSolid(tx, ty) || tileAt(tx, ty - 1) === SPIKE) want = 0;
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
    const c = e.cfg; let tgt, rate = 22; const sp = Math.abs(e.vx);
    switch (e.state) {
      case 'patrol': if (sp > 8) { e.runPh += (sp / 60) * TAU * dt; tgt = POSE.run(e.runPh, 0.12); } else tgt = POSE.idle(G.time + e.def.x); break;
      case 'alert': tgt = POSE.unsheathe(e.st / 0.46); rate = 36; break;
      case 'fight': case 'recover': if (sp > 10) e.runPh += (sp / 60) * TAU * dt; tgt = POSE.stance(G.time + e.def.x, e.runPh, sp > 10); break;
      case 'windup': tgt = POSE.strike(e.kind, 0.28 * ease(e.st / (c.windup * 0.8))); rate = 30; break;
      case 'strike': tgt = POSE.strike(e.kind, 0.28 + 0.72 * Math.min(1, e.st / 0.4)); rate = 70; break;
      case 'block': tgt = POSE.block(); rate = 40; break;
      case 'hurt': case 'stagger': tgt = POSE.hurt(); rate = 30; break;
      case 'dead': tgt = e.deadKind === 'prone' ? POSE.prone(Math.min(1, e.st / 0.3)) : POSE.die(Math.min(1, e.st / 0.8)); rate = 32; break;
    }
    lerpPose(e.pose, tgt, 1 - Math.exp(-rate * dt), e.pose);
    e.J = solveJoints(e.pose, e.skin.blade);
    trailStep(e, e.state === 'strike' && e.st < 0.2, dt);
  }

  // ---------------------------------------------------------------- Mundo
  const bodies = () => [pl, ...foes.filter((f) => !f.gone && f.state !== 'dead')];
  function updateWorld(dt) {
    const bs = bodies();
    for (const c of L.crumbles) {
      if (c.gone) continue;
      if (c.t < 0) {
        for (const b of bs) if (b.onGround && Math.abs(b.y - c.ty * T) < 1.5 && b.x + b.hw > c.tx * T + 2 && b.x - b.hw < (c.tx + 1) * T - 2) { c.t = 0; sfx.crumble(); debris((c.tx + 0.5) * T, c.ty * T + 40, 3); break; }
      } else {
        c.t += dt;
        if (!c.fall && c.t > 0.5) { c.fall = 1; c.vy = 0; c.off = 0; tiles[idx(c.tx, c.ty)] = EMPTY; debris((c.tx + 0.5) * T, c.ty * T + 20, 9); }
        if (c.fall) { c.vy += GRAV * dt; c.off += c.vy * dt; if (c.off > 900) c.gone = true; }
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
    const p = pl;
    if (p.state !== 'dead' && G.state === 'play') {
      L.checkpoints.forEach((c, i) => {
        if (!c.lit && Math.abs(p.x - c.x) < 36 && Math.abs(p.y - c.y) < 50) {
          c.lit = true; G.checkpoint = Math.max(G.checkpoint, i); p.hp = p.maxHp; updateHud(); sfx.checkpoint(); toast('HOGUERA ENCENDIDA');
          flashes.push({ x: c.x, y: c.y - 34, r: 260, life: 0.5, max: 0.5 });
          try { localStorage.setItem('almenara.cp', String(G.checkpoint)); } catch (_) {}
        }
      });
      for (const o of L.potions) if (!o.taken && Math.abs(p.x - o.x) < 22 && Math.abs(p.y - o.y) < 52) { o.taken = true; p.hp = Math.min(p.maxHp, p.hp + 2); updateHud(); sfx.potion(); sparks(o.x, o.y - 14, 8); }
      for (const h of L.hints) if (!h.done && p.x > h.x0 && p.x < h.x1 && p.y > h.y0 && p.y <= h.y1 + 2) { h.done = true; showHint(h.key); }
      const b = L.beacon;
      if (boss && boss.state === 'dead' && p.onGround && Math.abs(p.x - b.x) < 70 && Math.abs(p.y - b.y) < 10) startWin();
    }
  }

  function resetWorld() {
    const p = pl, c = G.checkpoint >= 0 ? L.checkpoints[G.checkpoint] : null;
    p.x = c ? c.x - 30 : L.start.x; p.y = c ? c.y : L.start.y; p.vx = p.vy = 0; p.hp = p.maxHp; p.dir = 1; p.drawn = false; p.swordOut = false; p.inv = 1; p.onGround = true; p.peakY = p.y; p.blocking = false;
    setState(p, 'move'); p.pose = POSE.idle(0); p.J = solveJoints(p.pose, p.skin.blade); capeInit(p);
    for (const e of foes) {
      if (e.state === 'dead') continue;
      e.x = e.def.x; e.y = e.def.y; e.vx = e.vy = 0; e.hp = e.cfg.hp; e.swordOut = false; e.lost = 0; setState(e, 'patrol'); capeInit(e);
    }
    for (const cr of L.crumbles) { cr.t = -1; cr.fall = 0; cr.gone = false; tiles[idx(cr.tx, cr.ty)] = CRUMBLE; }
    for (const g of L.gates) { g.open = 0; g.timer = 0; }
    parts.length = 0; snapCamera(); updateHud();
  }
  function startWin() {
    G.state = 'win'; G.winT = 0; setState(pl, 'win'); pl.dir = sign(L.beacon.x - pl.x); pl.swordOut = pl.drawn; sfx.beacon();
    $('hud').classList.remove('on'); $('boss').classList.remove('on'); $('touch').classList.remove('on'); hideHint();
    try { localStorage.removeItem('almenara.cp'); } catch (_) {}
  }

  // ---------------------------------------------------------------- Cámara
  function camTarget() {
    const p = pl;
    if (p.onGround || p.state === 'hang' || p.state === 'climb') cam.groundY = p.state === 'hang' || p.state === 'climb' ? p.y - 20 : p.y;
    else if (p.y > cam.groundY + 30) cam.groundY = p.y - 30;
    else if (p.y < cam.groundY - 170) cam.groundY = p.y + 170;
    let tx = p.x + cam.lookX - viewW / 2, ty = cam.groundY - 324;
    if (boss && boss.state !== 'dead' && boss.state !== 'patrol' && Math.abs(boss.x - p.x) < viewW * 0.8) tx = (p.x + boss.x) / 2 - viewW / 2;
    if (G.state === 'win') { tx = L.beacon.x - viewW * 0.62; ty = 0; }
    return [clamp(tx, 0, LW * T - viewW), clamp(ty, 0, LH * T - VIEW_H)];
  }
  function updateCamera(dt) {
    cam.lookX = lerp(cam.lookX, pl.dir * 70, 1 - Math.exp(-2 * dt));
    const [tx, ty] = camTarget();
    cam.x = lerp(cam.x, tx, 1 - Math.exp(-(G.state === 'win' ? 1.2 : 6) * dt)); cam.y = lerp(cam.y, ty, 1 - Math.exp(-(G.state === 'win' ? 1.2 : 4.5) * dt));
    cam.shake = Math.max(0, cam.shake - dt * 26);
  }
  function snapCamera() { cam.lookX = pl.dir * 70; cam.groundY = pl.y; const [tx, ty] = camTarget(); cam.x = tx; cam.y = ty; }

  // ---------------------------------------------------------------- Render
  const fires = []; // fuegos visibles este fotograma
  function collectFires(sx, sy, dt) {
    fires.length = 0;
    const vis = (x, y, r) => x + r > sx && x - r < sx + viewW && y + r > sy && y - r < sy + VIEW_H;
    const fl = (ph) => 0.86 + 0.09 * Math.sin(G.time * 11 + ph) + 0.05 * Math.sin(G.time * 23.7 + ph * 2.3) + (Math.random() - 0.5) * 0.04;
    for (const t of L.torches) if (vis(t.x, t.y, t.r)) { fires.push({ x: t.x, y: t.y - 6, r: t.r, poly: t.poly, i: fl(t.ph), w: 3, p: 1 }); }
    for (const c of L.checkpoints) if (c.lit && vis(c.x, c.ly, c.r)) fires.push({ x: c.x, y: c.ly, r: c.r, poly: c.poly, i: fl(c.x), w: 8, p: 1.5 });
    for (const b of L.bowls) if (vis(b.x, b.ly, b.r)) fires.push({ x: b.x, y: b.ly - 4, r: b.r, poly: b.poly, i: fl(b.x), w: 10, p: 1.7 });
    const bc = L.beacon;
    if (bc.lit > 0 && vis(bc.x, bc.ly, 620)) fires.push({ x: bc.x, y: bc.ly, r: 620 * (0.4 + 0.6 * bc.lit), poly: bc.poly, i: fl(1) * bc.lit * 1.25, w: 30 * bc.lit, p: 3.2 * bc.lit, big: true });
    for (const f of fires) if (f.x > sx - 40 && f.x < sx + viewW + 40 && f.y > sy - 60 && f.y < sy + VIEW_H + 60) {
      if (f.big) { flame(f.x, f.y + 26, f.w, f.p, dt); flame(f.x, f.y - 4, f.w * 0.6, f.p * 0.6, dt); } else flame(f.x, f.y, f.w, f.p, dt);
      if (audio.ready && Math.random() < dt * 5 && Math.abs(f.x - pl.x) < 260) sfx.crackle();
    }
  }

  function renderLight(sx, sy) {
    Lx.setTransform(1, 0, 0, 1, 0, 0); Lx.globalCompositeOperation = 'source-over'; Lx.globalAlpha = 1;
    Lx.fillStyle = css(AMB_IN); Lx.fillRect(0, 0, Lcv.width, Lcv.height);
    Lx.drawImage(SPR.staticLight, -sx * LM, -sy * LM);
    Lx.globalCompositeOperation = 'lighter';
    Lx.setTransform(LM, 0, 0, LM, -sx * LM, -sy * LM);
    for (const f of fires) { Lx.save(); Lx.clip(f.poly); Lx.globalAlpha = Math.min(1, f.i); Lx.drawImage(SPR.light, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); if (f.i > 1) { Lx.globalAlpha = f.i - 1; Lx.drawImage(SPR.light, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } Lx.restore(); }
    Lx.globalAlpha = 0.34; Lx.drawImage(SPR.cool, pl.x - 150, pl.y - 190, 300, 300);
    for (const o of L.potions) if (!o.taken) { Lx.globalAlpha = 0.5; Lx.drawImage(SPR.red, o.x - 46, o.y - 60, 92, 92); }
    for (const f of flashes) { Lx.globalAlpha = (f.life / f.max) * (f.glint ? 0.5 : 0.9); Lx.drawImage(SPR.light, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
    Lx.globalAlpha = 1;
  }

  function drawWorld(c, sx, sy) {
    const x0 = sx - 80, x1 = sx + viewW + 80, y0 = sy - 140, y1 = sy + VIEW_H + 140;
    const vis = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
    for (const b of L.banners) if (vis(b.x, b.y)) drawBanner(c, b, G.time);
    for (const t of L.torches) if (vis(t.x, t.y)) drawSconce(c, t.x, t.y);
    for (const g of L.gates) if (vis(g.tx * T, g.ty * T)) drawGate(c, g);
    for (const p of L.plates) if (vis(p.tx * T, p.ty * T)) drawPlate(c, p);
    for (const cr of L.crumbles) {
      if (cr.gone || !vis(cr.tx * T, cr.ty * T + (cr.off || 0))) continue;
      if (cr.fall) drawCrumble(c, cr.tx * T, cr.ty * T + cr.off, 0, cr.off * 0.0016 * (cr.tx & 1 ? 1 : -1));
      else drawCrumble(c, cr.tx * T, cr.ty * T, cr.t >= 0 ? Math.sin(cr.t * 90) * 1.6 : 0, 0);
    }
    for (const cp of L.checkpoints) if (vis(cp.x, cp.y)) drawBrazier(c, cp.x, cp.y, false);
    for (const b of L.bowls) if (vis(b.x, b.y)) drawBrazier(c, b.x, b.y, true);
    if (vis(L.beacon.x, L.beacon.y)) drawPyre(c, L.beacon);
    for (const o of L.potions) if (!o.taken && vis(o.x, o.y)) drawPotion(c, o.x, o.y, G.time);
    for (const e of foes) if (!e.gone && e.state === 'dead' && vis(e.x, e.y)) drawFigure(c, e, G.time);
    for (const e of foes) if (!e.gone && e.state !== 'dead' && vis(e.x, e.y)) drawFigure(c, e, G.time);
    if (!(pl.inv > 0 && pl.state !== 'hurt' && pl.state !== 'dead' && Math.floor(G.time * 16) % 2 === 0 && G.state === 'play')) drawFigure(c, pl, G.time);
    for (const p of parts) {
      const t = p.life / p.max;
      if (p.k === 'dust') { c.globalAlpha = t * 0.7; const s = p.size * (1.6 - t * 0.6); c.drawImage(SPR.dust, p.x - s / 2, p.y - s / 2, s, s); }
      else if (p.k === 'debris') { c.globalAlpha = Math.min(1, t * 3); c.fillStyle = '#8d877f'; c.save(); c.translate(p.x, p.y); c.rotate(p.rot + p.life * 6); c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8); c.restore(); }
      else if (p.k === 'drop') { c.globalAlpha = Math.min(1, t * 3); c.fillStyle = '#7a1512'; c.beginPath(); c.arc(p.x, p.y, 1.7, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
  }

  function drawGlow(c, sx, sy) {
    c.globalCompositeOperation = 'lighter';
    for (const s of L.shafts) { // haces de luna
      if (s.pts[2] < sx - 200 || s.pts[0] > sx + viewW + 200 || s.y1 < sy || s.y0 > sy + VIEW_H) continue;
      const g = c.createLinearGradient(0, s.y0, 0, s.y1);
      g.addColorStop(0, rgba(120, 150, 230, 0.17 * s.alpha)); g.addColorStop(1, 'rgba(120,150,230,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(s.pts[0], s.pts[1]); for (let i = 2; i < 8; i += 2) c.lineTo(s.pts[i], s.pts[i + 1]); c.closePath(); c.fill();
      const w = s.pts[2] - s.pts[0], len = s.y1 - s.y0;
      for (let i = 0; i < 7; i++) { // motas de polvo en la luz
        const u = (G.time * 0.035 + i * 0.143 + s.y0 * 0.001) % 1, yy = s.y0 + u * len, k = (yy - s.y0) / len;
        const xx = lerp(s.pts[0], s.pts[6], k) + (0.5 + 0.42 * Math.sin(G.time * 0.6 + i * 2.4)) * (w + k * len * 0.24);
        c.globalAlpha = Math.sin(u * Math.PI) * 0.4 * s.alpha; c.drawImage(SPR.white, xx - 2, yy - 2, 4, 4);
      }
      c.globalAlpha = 1;
    }
    for (const f of fires) { const r = (f.big ? 190 : 62 + f.w * 3) * f.i; c.globalAlpha = 0.8; c.drawImage(SPR.halo, f.x - r, f.y - r - 4, r * 2, r * 2); }
    for (const o of L.potions) if (!o.taken) { c.globalAlpha = 0.5 + 0.2 * Math.sin(G.time * 3); c.drawImage(SPR.red, o.x - 20, o.y - 34, 40, 40); }
    for (const p of parts) {
      const t = p.life / p.max;
      if (p.k === 'flame') { const s = p.size * (0.35 + 0.65 * t); c.globalAlpha = Math.min(1, t * 2.4) * 0.9; c.drawImage(t > 0.62 ? SPR.fl0 : t > 0.3 ? SPR.fl1 : SPR.fl2, p.x - s, p.y - s, s * 2, s * 2); }
      else if (p.k === 'ember') { c.globalAlpha = Math.min(1, t * 2); c.drawImage(SPR.fl1, p.x - 2.2, p.y - 2.2, 4.4, 4.4); }
      else if (p.k === 'spark') { c.globalAlpha = Math.min(1, t * 2.5); c.strokeStyle = '#ffe9b0'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke(); }
    }
    for (const f of flashes) {
      const t = f.life / f.max;
      if (f.glint) { c.globalAlpha = t; const s = 26 * (1.4 - t * 0.4); c.drawImage(SPR.white, f.x - s * 1.6, f.y - 2.5, s * 3.2, 5); c.drawImage(SPR.white, f.x - 2.5, f.y - s * 1.6, 5, s * 3.2); c.drawImage(SPR.white, f.x - s / 2, f.y - s / 2, s, s); }
      else { c.globalAlpha = t * 0.8; c.drawImage(SPR.white, f.x - 30, f.y - 30, 60, 60); }
    }
    for (const e of [pl, ...foes]) { // estela de la espada
      const tr = e.trail; if (!tr || tr.length < 2) continue;
      for (let i = 1; i < tr.length; i++) {
        const a = tr[i - 1], b = tr[i];
        c.globalAlpha = (b.life / 0.16) * 0.55; c.fillStyle = '#dfe9ff';
        c.beginPath(); c.moveTo(a.x1, a.y1); c.lineTo(a.x2, a.y2); c.lineTo(b.x2, b.y2); c.lineTo(b.x1, b.y1); c.closePath(); c.fill();
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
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
    drawSky(M, { x: sx, y: sy }, viewW, G.time, G.fires);
    M.setTransform(1, 0, 0, 1, 0, 0); M.drawImage(A, 0, 0);
    M.setTransform(S, 0, 0, S, -sx * S, -sy * S);
    drawGlow(M, sx, sy);
    M.setTransform(S, 0, 0, S, 0, 0);
    M.globalAlpha = 0.26; tileX(M, SPR.fog, -sx * 0.6 - G.time * 9, VIEW_H - 150, 1024, 230, viewW);
    M.globalAlpha = 0.16; tileX(M, SPR.fog, -sx * 0.9 + G.time * 5, VIEW_H - 100, 1400, 200, viewW);
    M.globalAlpha = 1;
    if (vignette) M.drawImage(vignette, 0, 0, viewW, VIEW_H);
    if (grainPat) {
      M.globalCompositeOperation = 'overlay'; M.globalAlpha = 0.09; M.fillStyle = grainPat;
      const ox = (Math.random() * 128) | 0, oy = (Math.random() * 128) | 0;
      M.setTransform(1, 0, 0, 1, -ox, -oy); M.fillRect(ox, oy, canvas.width, canvas.height);
      M.globalAlpha = 1; M.globalCompositeOperation = 'source-over';
    }
  }

  // ---------------------------------------------------------------- Interfaz
  const HINTS = {
    move: ['Mueve el <b>JOYSTICK</b> para avanzar.', '<b>← →</b> o <b>A D</b> para avanzar.'],
    jump: ['Salta con el botón <b>▲</b>.', '<b>ESPACIO</b> para saltar.'],
    climb: ['Salta contra el muro para agarrarte al borde. Sube el joystick o pulsa <b>▲</b> para trepar.', 'Salta contra el muro para agarrarte al borde. <b>↑</b> o <b>ESPACIO</b> para trepar, <b>↓</b> para soltarte.'],
    spikes: ['Los pinchos no perdonan. Coge carrerilla y salta.', 'Los pinchos no perdonan. Coge carrerilla y salta.'],
    crumble: ['Esas losas están sueltas. No te detengas.', 'Esas losas están sueltas. No te detengas.'],
    checkpoint: ['Cada hoguera guarda tu avance y cura tus heridas.', 'Cada hoguera guarda tu avance y cura tus heridas.'],
    sword: ['Desenvaina con <b>⚔</b> y vuelve a pulsar para golpear. Retrocede para cubrirte; <b>▲</b> te aparta de un salto.', '<b>X</b> desenvaina y golpea. Retrocede para cubrirte; <b>ESPACIO</b> te aparta de un salto.'],
    gate: ['El rastrillo está cerrado. Una losa del suelo lo levanta… durante unos segundos.', 'El rastrillo está cerrado. Una losa del suelo lo levanta… durante unos segundos.'],
    sheathe: ['Con el acero en la mano no puedes trepar. Baja el joystick para envainar.', 'Con el acero en la mano no puedes trepar. <b>↓</b> para envainar.'],
    plate: ['Busca la losa en lo alto y corre hacia el rastrillo.', 'Busca la losa en lo alto y corre hacia el rastrillo.'],
    bridge: ['El puente está roto. Salta de pilar en pilar sin pararte.', 'El puente está roto. Salta de pilar en pilar sin pararte.'],
  };
  let hintTimer = 0, toastTimer = 0;
  function showHint(key) { const el = $('hint'); el.innerHTML = HINTS[key][input.touch ? 0 : 1]; el.classList.add('on'); hintTimer = 6.5; }
  function hideHint() { $('hint').classList.remove('on'); hintTimer = 0; }
  function toast(txt) { const el = $('toast'); el.textContent = txt; el.classList.add('on'); toastTimer = 2.6; }
  const PIP = '<svg viewBox="0 0 22 26"><path class="fill" d="M11 1.5L19.5 4.5V12.7C19.5 18 15.9 22 11 24.5C6.1 22 2.5 18 2.5 12.7V4.5Z" fill="#b3261e" stroke="#d9b45a" stroke-width="1.5" stroke-linejoin="round"/><path d="M11 4.8v16.5" stroke="rgba(255,255,255,.28)" stroke-width="1.2"/></svg>';
  function updateHud() {
    const hp = $('hp');
    if (hp.children.length !== pl.maxHp) hp.innerHTML = PIP.repeat(pl.maxHp);
    [...hp.children].forEach((el, i) => el.classList.toggle('off', i >= pl.hp));
  }
  function touchUi() { $('touch').classList.toggle('on', input.touch && G.state === 'play'); $('keysHelp').innerHTML = input.touch ? 'Joystick para moverte · <b>⚔</b> espada · <b>▲</b> salto' : '<b>← →</b> moverse · <b>ESPACIO</b> saltar · <b>X</b> espada · <b>↓</b> envainar o soltarse · <b>M</b> sonido'; }
  input.onTouchMode = touchUi;

  function startGame(cont) {
    audio.init();
    if (cont) { for (let i = 0; i <= G.checkpoint; i++) L.checkpoints[i].lit = true; for (const h of L.hints) h.done = true; resetWorld(); }
    G.state = 'play'; $('title').classList.add('hidden'); $('hud').classList.add('on'); touchUi(); updateHud();
    input.jumpBuf = input.swordBuf = 0;
  }
  function newGame() {
    G.checkpoint = -1; G.deaths = 0; G.playTime = 0; G.fires = 0; G.winT = 0;
    for (const c of L.checkpoints) c.lit = false; for (const o of L.potions) o.taken = false; for (const h of L.hints) h.done = false;
    L.beacon.lit = 0; spawnFoes(); resetWorld(); pl.inv = 0;
    $('end').classList.add('hidden'); startGame(false);
  }
  $('btnStart').addEventListener('click', () => { try { localStorage.removeItem('almenara.cp'); } catch (_) {} G.checkpoint = -1; startGame(false); });
  $('btnContinue').addEventListener('click', () => startGame(true));
  $('btnAgain').addEventListener('click', newGame);
  $('btnMute').addEventListener('click', () => { audio.init(); $('muteWave').style.display = audio.toggleMute() ? 'none' : ''; });
  $('btnFull').addEventListener('click', () => { try { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else app.requestFullscreen().catch(() => {}); } catch (_) {} });
  input.onKey = (code) => {
    if (G.state === 'title' && (code === 'Enter' || code === 'Space')) $('btnStart').click();
    if (code === 'KeyM') $('btnMute').click();
  };
  try {
    const saved = parseInt(localStorage.getItem('almenara.cp'), 10);
    if (saved >= 0 && saved < L.checkpoints.length) { G.checkpoint = saved; $('btnContinue').hidden = false; }
  } catch (_) {}

  function resize() {
    const W = app.clientWidth || innerWidth, H = app.clientHeight || innerHeight;
    const portrait = H > W * 1.08;
    let cw = W, ch = H;
    if (portrait) ch = Math.round(Math.min(H * 0.56, W * 0.86));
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
    updatePlayer(dt);
    for (const e of foes) updateFoe(e, dt);
    updateWorld(dt);
    if (G.respawn > 0 && pl.state === 'dead') {
      G.respawn -= dt;
      if (G.respawn <= 0.5) $('fade').classList.add('on');
      if (G.respawn <= 0) { G.respawn = -1; resetWorld(); setTimeout(() => $('fade').classList.remove('on'), 120); }
    }
    if (G.state === 'win') {
      G.winT += dt; L.beacon.lit = Math.min(1, G.winT / 2.6);
      if (G.winT > 3.4) G.fires = Math.min(SKY.beacons.length, G.fires + dt * 0.85);
      if (G.winT > 8.5 && $('end').classList.contains('hidden')) {
        const s = Math.floor(G.playTime); $('stTime').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('stDeaths').textContent = G.deaths;
        $('end').classList.remove('hidden');
      }
    }
  }

  let last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (document.hidden) return;
    if (G.hitstop > 0) G.hitstop -= dt;
    else if (!window.__alm.manual) { acc += dt; let n = 0; while (acc >= STEP && n++ < 8) { step(STEP); acc -= STEP; } if (acc > STEP) acc = 0; }
    animatePlayer(dt);
    for (const e of foes) animateFoe(e, dt);
    const wind = isOut(Math.floor(pl.x / T), Math.floor((pl.y - 40) / T)) ? 1 : 0;
    capeUpdate(pl, dt, -pl.vx * 0.2 + wind * -90, G.time);
    for (const e of foes) if (e.cape && !e.gone && Math.abs(e.x - pl.x) < viewW) capeUpdate(e, dt, -e.vx * 0.2 - 70, G.time);
    updateParts(dt); updateCamera(dt);
    const fighting = foes.some((e) => e.state !== 'dead' && e.state !== 'patrol');
    G.tension = lerp(G.tension, fighting ? 1 : 0, 1 - Math.exp(-1.5 * dt));
    audio.setTension(G.tension); audio.setWind(wind);
    if (boss) { const on = G.state === 'play' && boss.state !== 'dead' && boss.state !== 'patrol'; $('boss').classList.toggle('on', on); if (on) $('bossFill').style.width = (100 * boss.hp) / boss.cfg.hp + '%'; }
    if (hintTimer > 0) { hintTimer -= dt; if (hintTimer <= 0) hideHint(); }
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').classList.remove('on'); }
    render(dt);
  }

  buildSprites(); buildSky(); bakeStaticLight();
  if (matchMedia('(pointer: coarse)').matches) input.touch = true;
  touchUi(); updateHud(); resize();
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.suspend(); else { audio.resume(); last = performance.now(); } });
  window.__alm = { G, pl, cam, L, get foes() { return foes; }, go(tx, row) { pl.drawn = pl.swordOut = false; pl.x = tx * T; pl.y = row * T; pl.vx = pl.vy = 0; pl.peakY = pl.y; setState(pl, 'move'); snapCamera(); }, step, render, start: startGame };
  requestAnimationFrame(frame);
})();
