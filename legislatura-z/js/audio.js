'use strict';
/* LEGISLATURA Z · sonido sintetizado (WebAudio), sin archivos:
   efectos por capas con reverberación, ambiente de cada ciudad y una música distinta por capital */

const Snd = (() => {
  let ac = null, master, sfxBus, musBus, ambBus, dist, noise, muted = false;
  let flame = null, mgLast = 0, mgAlt = 0, song = null, timer = null, step = 0, nextT = 0;
  let amb = null, ambTimer = null, layers = {};

  /* grafo de mezcla: efectos y música → reverberación corta → compresor */
  function graph(ctx) {
    const G = {};
    G.master = ctx.createGain(); G.master.gain.value = .9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18;
    G.master.connect(comp); comp.connect(ctx.destination);
    G.sfx = ctx.createGain(); G.sfx.gain.value = .85; G.sfx.connect(G.master);
    G.mus = ctx.createGain(); G.mus.gain.value = .5; G.mus.connect(G.master);
    G.amb = ctx.createGain(); G.amb.gain.value = .55; G.amb.connect(G.master);
    // reverberación: respuesta de impulso generada (calle entre fachadas)
    const sr = ctx.sampleRate, n = Math.floor(sr * 1.5), ir = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .4 * t); d[i] = lp * Math.pow(1 - t, 2.6) * (i < sr * .012 ? i / (sr * .012) : 1); } }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = .5; conv.connect(wet); wet.connect(G.master);
    const sSend = ctx.createGain(); sSend.gain.value = .3; G.sfx.connect(sSend); sSend.connect(conv);
    const mSend = ctx.createGain(); mSend.gain.value = .14; G.mus.connect(mSend); mSend.connect(conv);
    // distorsión para bajos y guitarras
    G.dist = ctx.createWaveShaper(); const cu = new Float32Array(512);
    for (let i = 0; i < 512; i++) { const x = i / 256 - 1; cu[i] = Math.tanh(x * 3.4); }
    G.dist.curve = cu; const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 3600; const dg = ctx.createGain(); dg.gain.value = .5;
    G.dist.connect(dlp); dlp.connect(dg); dg.connect(G.mus);
    const len = sr * 2; G.noise = ctx.createBuffer(1, len, sr);
    const d = G.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return G;
  }
  function use(ctx, G) { ac = ctx; master = G.master; sfxBus = G.sfx; musBus = G.mus; ambBus = G.amb; dist = G.dist; noise = G.noise; }

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    use(ctx, graph(ctx)); master.gain.value = muted ? 0 : .9;
  }

  /* ---------- voces básicas ---------- */
  function nz(t, dur, o = {}, dest) {
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = o.rate || (.7 + Math.random() * .6);
    const f = ac.createBiquadFilter(); f.type = o.type || 'lowpass'; f.Q.value = o.q || .8;
    f.frequency.setValueAtTime(o.f || 1000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.g || .5, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfxBus); s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  function osc(t, dur, o = {}, dest) {
    const s = ac.createOscillator(); s.type = o.type || 'sine';
    s.frequency.setValueAtTime(o.f || 440, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    if (o.det) s.detune.value = o.det;
    const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.g || .3, t + (o.a || .003));
    if (o.hold) { g.gain.setValueAtTime(o.g || .3, t + dur * o.hold); g.gain.exponentialRampToValueAtTime(.0001, t + dur); } else g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let out = g;
    if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q || .7; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + dur); g.connect(f); out = f; }
    s.connect(g); out.connect(dest || sfxBus); s.start(t); s.stop(t + dur + .05);
  }
  /* FM de dos operadores: campanas, koto, metales brillantes */
  function fm(t, dur, o = {}, dest) {
    const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.frequency.setValueAtTime(o.f, t); m.frequency.setValueAtTime(o.f * (o.ratio || 2), t);
    mg.gain.setValueAtTime(o.f * (o.idx || 2), t); mg.gain.exponentialRampToValueAtTime(Math.max(1, o.f * (o.idx2 || .1)), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.g || .2, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(dest || sfxBus);
    c.start(t); m.start(t); c.stop(t + dur + .05); m.stop(t + dur + .05);
  }
  /* voz con formantes (gruñidos): sierra por dos pasabanda */
  function vox(t, dur, f0, f1, o = {}) {
    const s = ac.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.g || .3, t + (o.a || .06)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    for (const [fq, q, gg] of o.fm || [[520, 5, 1], [1050, 7, .5]]) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(fq, t); if (o.slide) b.frequency.exponentialRampToValueAtTime(fq * o.slide, t + dur); b.Q.value = q; const bg = ac.createGain(); bg.gain.value = gg; s.connect(b); b.connect(bg); bg.connect(g); }
    g.connect(sfxBus); s.start(t); s.stop(t + dur + .05);
  }

  /* ---------- efectos ---------- */
  const S = {
    shotgun(t) {
      osc(t, .26, { f: 170, f2: 34, g: 1 });                                                   // pegada
      nz(t, .05, { type: 'highpass', f: 3200, g: .7 });                                        // chasquido
      nz(t, .5, { f: 3200, f2: 160, g: .95 });                                                 // cuerpo
      nz(t + .02, .9, { f: 700, f2: 90, g: .3, rate: .4 });                                    // cola
      nz(t + .3, .035, { type: 'bandpass', f: 1900, q: 3, g: .2 }); nz(t + .39, .05, { type: 'bandpass', f: 1300, q: 3, g: .26 }); // corredera
    },
    mg(t) {
      if (t - mgLast < .045) return; mgLast = t; mgAlt ^= 1;
      nz(t, .06, { type: 'bandpass', f: (mgAlt ? 1350 : 1750) + Math.random() * 300, q: .9, g: .55 });
      nz(t, .02, { type: 'highpass', f: 4500, g: .3 });
      nz(t, .09, { type: 'bandpass', f: 700, q: 1.2, g: .45, rate: .5 });
      osc(t, .07, { type: 'square', f: mgAlt ? 118 : 104, f2: 52, g: .3, lp: 1400 }); osc(t, .08, { f: 82, f2: 40, g: .22 });
    },
    rocket(t) { nz(t, .09, { f: 2200, f2: 300, g: .7 }); osc(t, .2, { f: 210, f2: 55, g: .6 }); nz(t + .03, .75, { type: 'bandpass', f: 380, f2: 2600, q: 1.4, g: .55 }); nz(t + .05, .6, { type: 'highpass', f: 5200, g: .12 }); },
    boom(t, big) {
      const d = big ? 1.7 : 1.15;
      osc(t, d * .7, { f: 96, f2: 22, g: 1.1 }); osc(t, .12, { type: 'square', f: 220, f2: 40, g: .5, lp: 1200 });
      nz(t, .08, { type: 'highpass', f: 2200, g: .7 }); nz(t, d, { f: 1700, f2: 55, g: 1.1 }); nz(t + .05, d * 1.3, { f: 420, f2: 60, g: .45, rate: .35 });
      for (let i = 0; i < 6; i++) nz(t + .12 + Math.random() * .55, .05, { type: 'bandpass', f: 900 + Math.random() * 2600, q: 4, g: .16 });   // cascotes
    },
    rail(t) {
      osc(t, .5, { type: 'sawtooth', f: 2600, f2: 80, g: .5, lp: 7000, lp2: 380 }); osc(t, .34, { f: 78, f2: 28, g: .9 });
      nz(t, .03, { type: 'highpass', f: 5000, g: .7 }); nz(t, .34, { type: 'highpass', f: 2800, g: .35 }); nz(t + .02, .8, { f: 900, f2: 100, g: .3, rate: .4 });
      fm(t, .5, { f: 1400, ratio: 1.41, idx: 4, idx2: .2, g: .12 });
    },
    emp(t) {
      osc(t, .8, { f: 130, f2: 24, g: .8 }); osc(t, .5, { type: 'sawtooth', f: 3200, f2: 120, g: .5, lp: 7000, lp2: 450 }); nz(t, .3, { type: 'bandpass', f: 900, q: .8, g: .5 });
      nz(t, .55, { type: 'bandpass', f: 3800, f2: 500, q: 2.5, g: .45 }); fm(t, .7, { f: 300, ratio: 2.76, idx: 6, idx2: .3, g: .18 });
      for (let i = 0; i < 6; i++) nz(t + .12 + i * .07, .035, { type: 'highpass', f: 4200, g: .3 });
    },
    splat(t, big) {
      nz(t, .14, { type: 'bandpass', f: 1100, f2: 240, q: 1.6, g: .8 });                       // chapoteo
      nz(t + .03, .26, { f: 620, f2: 110, g: .65, rate: .38 }); osc(t, .2, { f: 180, f2: 46, g: .55 });
      nz(t + .01, .02, { type: 'bandpass', f: 2600, q: 5, g: .3 }); nz(t + .05, .025, { type: 'bandpass', f: 1900, q: 5, g: .24 });   // crujido
      if (big) { nz(t, .6, { f: 800, f2: 80, g: .85, rate: .32 }); osc(t, .5, { f: 105, f2: 28, g: .8 }); for (let i = 0; i < 4; i++) nz(t + .1 + i * .07, .05, { type: 'bandpass', f: 500 + Math.random() * 500, q: 2, g: .22, rate: .4 }); }
    },
    hit(t) { nz(t, .07, { type: 'bandpass', f: 1100, f2: 320, q: 1.2, g: .5 }); osc(t, .05, { f: 150, f2: 70, g: .12 }); },
    groan(t, p) {
      const f = (p || 1) * (66 + Math.random() * 34), d = .6 + Math.random() * .5, v = Math.random();
      vox(t, d, f, f * (.68 + Math.random() * .2), { g: .6, fm: v < .34 ? [[620, 5, 1], [1150, 7, .5]] : v < .67 ? [[420, 5, 1], [820, 6, .6]] : [[300, 6, 1], [2100, 9, .3]], slide: .75 + Math.random() * .4 });
      nz(t, d, { type: 'bandpass', f: 700, q: 2, g: .03, a: .1, rate: .3 });
    },
    roar(t) { vox(t, 1.5, 70, 38, { g: .7, a: .12, fm: [[380, 3, 1], [900, 4, .7], [1700, 6, .3]], slide: .7 }); for (let i = 0; i < 2; i++) osc(t, 1.4, { type: 'sawtooth', f: 46 + i * 23, f2: 28 + i * 9, g: .2, lp: 800, lp2: 180, a: .1 }); nz(t, 1.3, { f: 600, f2: 140, g: .32, rate: .3, a: .1 }); },
    hurt(t) { vox(t, .26, 210, 110, { g: 1.1, a: .01, fm: [[700, 4, 1], [1300, 6, .5]] }); nz(t, .12, { type: 'bandpass', f: 1500, q: .8, g: .5 }); osc(t, .12, { f: 120, f2: 50, g: .3 }); },
    die(t) { vox(t, 1, 190, 48, { g: 1.2, a: .02, fm: [[600, 4, 1], [1100, 6, .5]], slide: .5 }); nz(t, .8, { f: 1400, f2: 120, g: .45 }); osc(t, .9, { f: 110, f2: 26, g: .35 }); },
    pick(t) { fm(t, .22, { f: 660, ratio: 2, idx: 1.5, g: .22 }); fm(t + .08, .34, { f: 990, ratio: 2, idx: 1.5, g: .22 }); },
    weapon(t) { [0, 4, 7, 12, 16].forEach((n, i) => fm(t + i * .06, .4, { f: 330 * Math.pow(2, n / 12), ratio: 2, idx: 2, g: .2 })); nz(t, .05, { type: 'highpass', f: 3000, g: .3 }); nz(t + .1, .06, { type: 'bandpass', f: 1500, q: 4, g: .35 }); },
    ammo(t) { nz(t, .05, { type: 'highpass', f: 2600, g: .35 }); osc(t + .04, .06, { type: 'square', f: 300, g: .2, lp: 1500 }); nz(t + .1, .06, { type: 'highpass', f: 2000, g: .35 }); fm(t + .1, .12, { f: 1800, ratio: 3.5, idx: 2, g: .06 }); },
    swap(t) { nz(t, .04, { type: 'highpass', f: 3000, g: .4 }); osc(t, .05, { type: 'triangle', f: 820, f2: 500, g: .22 }); nz(t + .07, .05, { type: 'bandpass', f: 1800, q: 4, g: .42 }); osc(t + .07, .05, { f: 140, f2: 80, g: .25 }); },
    jump(t) { nz(t, .13, { type: 'bandpass', f: 500, f2: 1400, q: 1, g: .4 }); osc(t, .08, { type: 'triangle', f: 240, f2: 420, g: .12 }); },
    land(t) { osc(t, .1, { f: 115, f2: 46, g: .35 }); nz(t, .08, { type: 'bandpass', f: 600, q: .8, g: .45 }); },
    step(t, wet) { nz(t, wet ? .09 : .05, { type: 'bandpass', f: wet ? 2200 : 900, f2: wet ? 800 : 400, q: wet ? .8 : 1.6, g: wet ? .2 : .26 }); nz(t, .02, { type: 'bandpass', f: 320, q: 2, g: .12 }); },
    throw(t) { nz(t, .22, { type: 'bandpass', f: 700, f2: 1900, q: 2, g: .6 }); },
    bla(t) { for (let i = 0; i < 3; i++) vox(t + i * .075, .09, 150 + i * 30 + Math.random() * 30, 120, { g: .7, a: .01, fm: [[500 + i * 250, 5, 1], [1400, 6, .5]] }); },
    stomp(t) { osc(t, .55, { f: 84, f2: 20, g: 1 }); nz(t, .45, { f: 420, f2: 60, g: .7 }); nz(t + .05, .8, { f: 250, f2: 60, g: .3, rate: .3 }); },
    thunder(t) { nz(t, .12, { type: 'highpass', f: 1500, g: .3 }); nz(t + .05, 2.6, { f: 700, f2: 45, g: .6, rate: .28, a: .03 }); osc(t + .05, 1.4, { f: 62, f2: 22, g: .5 }); },
    empty(t) { osc(t, .04, { type: 'square', f: 900, g: .1, lp: 2500 }); nz(t, .02, { type: 'highpass', f: 4000, g: .15 }); },
    zap(t) { // descarga: zumbido de red con chasquidos
      osc(t, .5, { type: 'sawtooth', f: 100, g: .34, lp: 2400, hold: .7 }); osc(t, .5, { type: 'square', f: 50, g: .2, lp: 900, hold: .7 });
      for (let i = 0; i < 9; i++) nz(t + i * .055 + Math.random() * .02, .03, { type: 'highpass', f: 3600 + Math.random() * 2000, g: .34 });
      nz(t, .5, { type: 'bandpass', f: 2600, q: 3, g: .14 });
    },
    beep(t) { for (let i = 0; i < 4; i++) osc(t + i * .12, .06, { type: 'square', f: 1560 + i * 140, g: .16, lp: 5000 }); },
    glass(t) { // ventana que se abre de golpe: portazo y cristales
      osc(t, .09, { f: 180, f2: 70, g: .5 }); nz(t, .06, { type: 'bandpass', f: 900, q: 1, g: .5 });
      for (let i = 0; i < 7; i++) fm(t + .03 + Math.random() * .22, .09 + Math.random() * .1, { f: 2300 + Math.random() * 3200, ratio: 2.7, idx: 2, idx2: .1, g: .07 });
      nz(t + .02, .3, { type: 'highpass', f: 5200, g: .22 });
    },
    door(t) { // persiana o portón reventado
      osc(t, .3, { f: 120, f2: 34, g: .9 }); nz(t, .22, { f: 1400, f2: 180, g: .8 });
      for (let i = 0; i < 6; i++) nz(t + .03 + i * .035, .04, { type: 'bandpass', f: 1500 + Math.random() * 1400, q: 5, g: .3 });
      fm(t, .5, { f: 190, ratio: 3.3, idx: 5, idx2: .2, g: .16 });
    },
    lid(t) { fm(t, .7, { f: 420, ratio: 2.41, idx: 3, idx2: .2, g: .26 }); fm(t + .34, .5, { f: 560, ratio: 2.41, idx: 2, idx2: .2, g: .14 }); osc(t, .12, { f: 150, f2: 60, g: .5 }); nz(t, .1, { type: 'bandpass', f: 700, q: 1, g: .4 }); },
    boing(t) { osc(t, .34, { type: 'triangle', f: 150, f2: 520, g: .5 }); osc(t, .3, { f: 75, f2: 260, g: .4 }); nz(t, .08, { type: 'bandpass', f: 500, q: 1, g: .3 }); },
    cannon(t) { osc(t, .9, { f: 96, f2: 22, g: 1 }); nz(t, .7, { f: 900, f2: 70, g: 1 }); nz(t + .04, 1.5, { f: 320, f2: 50, g: .5, rate: .3 }); osc(t, .12, { type: 'square', f: 180, f2: 60, g: .5, lp: 900 }); },
    bugle(t) { [0, 5, 9, 5, 9].forEach((n, i) => osc(t + i * .13, i === 4 ? .5 : .12, { type: 'sawtooth', f: 392 * Math.pow(2, n / 12), g: .2, lp: 2400, lp2: 1200, hold: .7 })); },
    tick(t, fast) { osc(t, .05, { type: 'square', f: fast ? 2100 : 1500, g: .2, lp: 6000 }); },
    defuse(t) { osc(t, .08, { type: 'square', f: 900, g: .18, lp: 4000 }); fm(t + .09, .5, { f: 1320, ratio: 2, idx: 1.2, g: .25 }); },
    taiko(t, one) { for (let i = 0; i < (one ? 1 : 3); i++) { const u = t + i * .34; osc(u, .5, { f: 120, f2: 48, g: 1 }); nz(u, .12, { type: 'bandpass', f: 500, q: 1, g: .5 }); nz(u, .5, { f: 220, f2: 60, g: .35, rate: .35 }); } },
    bonk(t) { osc(t, .14, { f: 230, f2: 70, g: .8 }); nz(t, .08, { type: 'bandpass', f: 1300, f2: 400, q: 1.2, g: .6 }); nz(t + .01, .03, { type: 'bandpass', f: 2400, q: 5, g: .3 }); },
    clank(t) { nz(t, .05, { type: 'bandpass', f: 3200, f2: 1500, q: 3, g: .45 }); fm(t, .12, { f: 900 + Math.random() * 500, ratio: 2.76, idx: 3, idx2: .2, g: .16 }); },
    crash(t) { nz(t, .5, { f: 2600, f2: 200, g: .9 }); for (let i = 0; i < 4; i++) fm(t + i * .05, .3, { f: 300 + Math.random() * 900, ratio: 2.4, idx: 4, idx2: .3, g: .2 }); osc(t, .3, { f: 120, f2: 40, g: .6 }); },
    skid(t) { nz(t, .45, { type: 'bandpass', f: 2400, f2: 1500, q: 6, g: .35, a: .03 }); },
    slash(t, heavy) { nz(t, heavy ? .2 : .13, { type: 'bandpass', f: heavy ? 900 : 1500, f2: heavy ? 4200 : 5200, q: 1.3, g: heavy ? .6 : .45 }); },
    clang(t) { for (const f of [1900, 2850, 4300]) fm(t, .5, { f, ratio: 1.41, idx: 2.5, idx2: .1, g: .14 }); nz(t, .04, { type: 'highpass', f: 5000, g: .5 }); },
    parry(t) { for (const f of [2400, 3600]) fm(t, .7, { f, ratio: 1.5, idx: 2, idx2: .1, g: .16 }); nz(t, .03, { type: 'highpass', f: 6000, g: .5 }); osc(t + .02, .5, { f: 1200, f2: 2400, g: .06 }); },
    dash(t) { nz(t, .2, { type: 'bandpass', f: 600, f2: 3000, q: .9, g: .5, a: .01 }); },
    flak(t) { osc(t, .18, { f: 170, f2: 48, g: .9 }); nz(t, .14, { f: 1800, f2: 300, g: .7 }); nz(t + .03, .3, { f: 500, f2: 90, g: .3, rate: .4 }); },
    airburst(t) { nz(t, .25, { f: 3000, f2: 300, g: .55 }); osc(t, .2, { f: 220, f2: 70, g: .4 }); },
    bell(t) { for (const [f, g2] of [[196, .3], [392, .2], [587, .12], [784, .08]]) fm(t, 2.6, { f, ratio: 2.4, idx: 2.2, idx2: .1, g: g2 }); },
    whoosh(t) { nz(t, .5, { type: 'bandpass', f: 300, f2: 1600, q: .8, g: .4, a: .15 }); },
    caw(t) { for (let i = 0; i < 2; i++) vox(t + i * .16, .12, 520, 380, { g: .5, a: .01, fm: [[1500, 5, 1], [2600, 6, .6]] }); },
    ui(t) { fm(t, .1, { f: 520, ratio: 2, idx: 1, g: .2 }); osc(t, .07, { type: 'triangle', f: 520, f2: 760, g: .12 }); },
    clear(t) { [0, 4, 7, 12, 16, 19].forEach((n, i) => { osc(t + i * .11, .5, { type: 'sawtooth', f: 196 * Math.pow(2, n / 12), g: .16, lp: 2600, lp2: 900 }); fm(t + i * .11, .5, { f: 392 * Math.pow(2, n / 12), ratio: 2, idx: 1.5, g: .1 }); }); }
  };

  function play(n, a) { if (!ac || muted) return; try { S[n](ac.currentTime, a); } catch (e) { /* sin audio */ } }

  function loop(dest, o) { // ruido continuo filtrado
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = o.rate || 1;
    const f = ac.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.value = o.f; f.Q.value = o.q || .7;
    const g = ac.createGain(); g.gain.value = o.g; s.connect(f); f.connect(g); g.connect(dest); s.start(ac.currentTime, Math.random());
    return { s, f, g };
  }
  function flameOn(on) {
    if (!ac) return;
    if (on && !flame && !muted) {
      const out = ac.createGain(); out.gain.setValueAtTime(.0001, ac.currentTime); out.gain.linearRampToValueAtTime(1, ac.currentTime + .08); out.connect(sfxBus);
      const a = loop(out, { rate: .55, type: 'bandpass', f: 520, q: .5, g: .55 }), b = loop(out, { rate: 1.2, type: 'highpass', f: 3800, g: .1 }), c = loop(out, { rate: .3, f: 140, g: .5 });
      const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 13; lg.gain.value = 130; l.connect(lg); lg.connect(a.f.frequency); l.start();
      flame = { out, src: [a.s, b.s, c.s, l] };
    } else if (!on && flame) {
      const fl = flame; flame = null;
      try { fl.out.gain.cancelScheduledValues(ac.currentTime); fl.out.gain.setTargetAtTime(.0001, ac.currentTime, .05); for (const s of fl.src) s.stop(ac.currentTime + .3); } catch (e) { /* ya parado */ }
    }
  }

  /* motor de la moto: dos dientes de sierra y ruido grave; el tono sigue a la velocidad */
  let eng = null;
  function engine(on, rate) {
    if (!ac) return;
    if (on && !eng && !muted) {
      const out = ac.createGain(); out.gain.setValueAtTime(.0001, ac.currentTime); out.gain.linearRampToValueAtTime(.16, ac.currentTime + .4);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 2; lp.connect(out); out.connect(sfxBus);
      const a = ac.createOscillator(), b = ac.createOscillator(); a.type = 'sawtooth'; b.type = 'square'; a.frequency.value = 62; b.frequency.value = 31;
      const bg = ac.createGain(); bg.gain.value = .6; a.connect(lp); b.connect(bg); bg.connect(lp);
      const am = ac.createOscillator(), ag = ac.createGain(); am.frequency.value = 23; ag.gain.value = .05; am.connect(ag); ag.connect(out.gain);
      const n = loop(out, { rate: .5, f: 260, g: .5 });
      a.start(); b.start(); am.start(); eng = { out, lp, a, b, am, src: [a, b, am, n.s] };
    } else if (!on && eng) {
      const e = eng; eng = null;
      try { e.out.gain.cancelScheduledValues(ac.currentTime); e.out.gain.setTargetAtTime(.0001, ac.currentTime, .12); for (const x of e.src) x.stop(ac.currentTime + .6); } catch (er) { /* ya parado */ }
    }
    if (on && eng && rate) { const t = ac.currentTime; eng.a.frequency.setTargetAtTime(62 * rate, t, .08); eng.b.frequency.setTargetAtTime(31 * rate, t, .08); eng.am.frequency.setTargetAtTime(23 * rate, t, .1); eng.lp.frequency.setTargetAtTime(600 + 500 * rate, t, .1); }
  }

  /* ---------- ambiente de cada ciudad ---------- */
  const AMB = {
    madrid: { beds: [{ f: 190, g: .12, rate: .4 }, { type: 'bandpass', f: 900, q: .6, g: .012 }],
      ev(t) { const r = Math.random(); if (r < .75) { const n = 2 + Math.floor(Math.random() * 4), f = 4200 + Math.random() * 1800; for (let i = 0; i < n; i++) osc(t + i * .07, .06, { f: f * (1 + i * .03), f2: f * 1.25, g: .016 }, ambBus); return .5 + Math.random() * 2.2; } fm(t, 2.6, { f: 392, ratio: 3.5, idx: 2.4, idx2: .2, g: .04 }, ambBus); return 3; } },   // vencejos y campana
    paris: { beds: [{ type: 'bandpass', f: 520, q: .8, g: .05, rate: .5, lfo: [.22, .035] }, { f: 160, g: .1, rate: .4 }],
      ev(t) { if (Math.random() < .2) { osc(t, 1.6, { type: 'sawtooth', f: 110, g: .03, lp: 500, a: .2, hold: .7 }, ambBus); return 14; } nz(t, .5, { type: 'bandpass', f: 700, f2: 300, q: 1.5, g: .03, a: .15, rate: .5 }, ambBus); return 1.5 + Math.random() * 3; } },   // agua contra el muelle y sirena de barco
    londres: { beds: [{ type: 'highpass', f: 3000, g: .016 }, { type: 'bandpass', f: 1100, q: .5, g: .04 }, { f: 170, g: .12, rate: .4 }],
      ev(t) { if (Math.random() < .3) { nz(t, 3, { f: 420, f2: 50, g: .11, rate: .28, a: .3 }, ambBus); return 9 + Math.random() * 8; } nz(t, .05, { type: 'bandpass', f: 2400 + Math.random() * 2000, q: 6, g: .03 }, ambBus); return .3 + Math.random(); } },   // lluvia, goteras y truenos lejanos
    washington: { beds: [{ type: 'bandpass', f: 420, q: 1.1, g: .09, rate: .45, lfo: [.13, .06] }, { f: 150, g: .11, rate: .4 }],
      ev(t) { for (let i = 0; i < 3; i++) { osc(t + i * 1.5, 1.5, { f: 640, f2: 1150, g: .016, a: .3, hold: .8 }, ambBus); } return 16 + Math.random() * 14; } },   // viento y sirenas a lo lejos
    tokio: { beds: [{ type: 'bandpass', f: 4200, q: 3, g: .012 }, { f: 210, g: .1, rate: .4 }], hum: 100,
      ev(t) { if (Math.random() < .5) { for (let i = 0; i < 4; i++) { osc(t + i * .5, .16, { f: 1320, g: .02 }, ambBus); osc(t + i * .5 + .2, .2, { f: 990, g: .02 }, ambBus); } return 9 + Math.random() * 6; } [0, 4, 7, 12, 7].forEach((n, i) => fm(t + i * .09, .2, { f: 1047 * Math.pow(2, n / 12), ratio: 2, idx: 1.2, g: .012 }, ambBus)); return 4 + Math.random() * 6; } }   // neón, semáforo sonoro y musiquilla de máquinas
  };
  function ambience(id) {
    stopAmb(); if (!ac || !AMB[id]) return;
    const A = AMB[id], out = ac.createGain(); out.gain.setValueAtTime(.0001, ac.currentTime); out.gain.linearRampToValueAtTime(1, ac.currentTime + 1.5); out.connect(ambBus);
    const src = [];
    for (const b of A.beds) { const l = loop(out, b); src.push(l.s); if (b.lfo) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = b.lfo[0]; og.gain.value = b.lfo[1]; o.connect(og); og.connect(l.g.gain); o.start(); src.push(o); } }
    if (A.hum) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = A.hum; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = ac.createGain(); g.gain.value = .014; o.connect(f); f.connect(g); g.connect(out); o.start(); src.push(o); }
    // capas que sube el juego: tren y helicóptero
    layers = {};
    const tr = ac.createGain(); tr.gain.value = 0; tr.connect(out);
    const t1 = loop(tr, { f: 240, g: .9, rate: .35 }), t2 = loop(tr, { type: 'bandpass', f: 1500, q: 1.2, g: .16 });
    const cl = ac.createOscillator(), cg = ac.createGain(); cl.type = 'square'; cl.frequency.value = 5.2; cg.gain.value = .12; cl.connect(cg); cg.connect(t2.g.gain); cl.start();
    const he = ac.createGain(); he.gain.value = 0; he.connect(out);
    const h1 = loop(he, { f: 190, g: .5, rate: .4 }), ch = ac.createOscillator(), chg = ac.createGain(); ch.type = 'sawtooth'; ch.frequency.value = 11.5; chg.gain.value = .5; ch.connect(chg); chg.connect(h1.g.gain); ch.start();
    const h2 = loop(he, { type: 'bandpass', f: 1100, q: 1.5, g: .05 });
    src.push(t1.s, t2.s, cl, h1.s, ch, h2.s);
    layers = { train: { g: tr.gain, max: .5 }, heli: { g: he.gain, max: .45 } };
    amb = { out, src, next: ac.currentTime + 2, ev: A.ev };
    ambTimer = setInterval(() => { if (!amb || muted || ac.state !== 'running') return; if (ac.currentTime >= amb.next) { try { amb.next = ac.currentTime + amb.ev(ac.currentTime + .05); } catch (e) { amb.next = ac.currentTime + 5; } } }, 300);
  }
  function stopAmb() {
    if (ambTimer) clearInterval(ambTimer); ambTimer = null; layers = {};
    if (amb) { const a = amb; amb = null; try { a.out.gain.cancelScheduledValues(ac.currentTime); a.out.gain.setTargetAtTime(.0001, ac.currentTime, .15); for (const s of a.src) s.stop(ac.currentTime + .8); } catch (e) { /* ya parado */ } }
  }
  function layer(name, v) { const l = layers[name]; if (!l || !ac) return; const tg = clampv(v) * l.max; if (Math.abs(tg - (l.last || 0)) < .01) return; l.last = tg; l.g.setTargetAtTime(tg, ac.currentTime, .25); }
  const clampv = v => v < 0 ? 0 : v > 1 ? 1 : v;

  /* ---------- música: un estilo por ciudad ---------- */
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const I = {
    kick(t, g = 1) { osc(t, .2, { f: 150, f2: 42, g: .6 * g }, musBus); osc(t, .06, { type: 'triangle', f: 320, f2: 110, g: .3 * g }, musBus); nz(t, .025, { type: 'bandpass', f: 2600, q: 1, g: .3 * g }, musBus); },
    snare(t, g = 1) { nz(t, .17, { type: 'bandpass', f: 1900, q: .7, g: .7 * g }, musBus); nz(t, .1, { type: 'highpass', f: 5000, g: .2 * g }, musBus); osc(t, .09, { type: 'triangle', f: 200, f2: 130, g: .3 * g }, musBus); },
    hat(t, g = 1, open) { nz(t, open ? .16 : .035, { type: 'highpass', f: 6500, g: .24 * g }, musBus); },
    clap(t, g = 1) { for (const d of [0, .012, .026]) nz(t + d, .05, { type: 'bandpass', f: 1500, q: 1.6, g: .5 * g }, musBus); nz(t + .03, .12, { type: 'bandpass', f: 1300, q: 1, g: .24 * g }, musBus); },
    bass(t, d, n, g = 1) { osc(t, d, { type: 'sawtooth', f: hz(n), g: .3 * g, lp: 1800, lp2: 420, a: .005 }, dist); osc(t, d, { type: 'square', f: hz(n + 12), g: .05 * g, lp: 1200 }, musBus); osc(t, d, { f: hz(n), g: .1 * g }, musBus); },
    guitar(t, n, g = 1, d = .5) { osc(t, d, { type: 'sawtooth', f: hz(n), g: .26 * g, lp: 4200, lp2: 700, q: 2 }, musBus); osc(t, d * .8, { type: 'triangle', f: hz(n), g: .2 * g, det: 5 }, musBus); nz(t, .012, { type: 'highpass', f: 2500, g: .1 * g }, musBus); },
    accordion(t, d, n, g = 1) { for (const det of [-9, 8]) osc(t, d, { type: 'sawtooth', f: hz(n), det, g: .12 * g, lp: 2800, a: .03, hold: .75 }, musBus); osc(t, d, { type: 'square', f: hz(n + 12), g: .045 * g, lp: 3400, a: .03, hold: .75 }, musBus); },
    brass(t, d, n, g = 1) { for (const det of [-6, 6]) osc(t, d, { type: 'sawtooth', f: hz(n), det, g: .17 * g, lp: 3000, lp2: 900, q: 1.5, a: .025, hold: .6 }, musBus); },
    power(t, d, n, g = 1) { for (const k of [0, 7, 12]) osc(t, d, { type: 'sawtooth', f: hz(n + k), g: .1 * g, lp: 2600, a: .004, hold: .7 }, dist); },
    koto(t, n, g = 1, d = .55) { fm(t, d, { f: hz(n), ratio: 3, idx: 3.2, idx2: .15, g: .26 * g }, musBus); },
    arp(t, d, n, g = 1) { osc(t, d, { type: 'square', f: hz(n), g: .11 * g, lp: 3000, lp2: 600, q: 3 }, musBus); }
  };
  const SONGS = [
    { // Madrid · rumba flamenca sobre la cadencia andaluza
      bpm: 112, bar: 16, chords: [[45, 57, 60, 64], [43, 55, 59, 62], [41, 53, 57, 60], [40, 52, 56, 59]], lead: [76, 77, 76, 74, 72, 74, 76, 72, 71, 72, 74, 71, 69, 71, 68, 64],
      play(i, bar, t, s, S) {
        const c = S.chords[bar % 4];
        if (i === 0 || i === 8 || (i === 11 && bar % 2)) I.kick(t, .8);
        if ([3, 6, 10, 14].includes(i)) I.clap(t, i === 6 || i === 14 ? 1 : .7); if (i === 11 || i === 15) I.clap(t, .45);
        if (i % 2 === 0) I.hat(t, .5);
        if ([0, 6, 8, 14].includes(i)) I.bass(t, s * 1.8, c[0] - (i === 6 || i === 14 ? 0 : 12) + (i === 14 ? 7 : 0), .8);
        if ([0, 3, 6, 8, 10, 12, 14].includes(i)) { const up = i === 3 || i === 10; for (let k = 1; k < 4; k++) I.guitar(t + (up ? 3 - k : k - 1) * .014, c[k], i % 8 === 0 ? 1 : .7, i % 8 === 0 ? .6 : .3); }   // rasgueo
        if (bar % 4 >= 2 && i % 2 === 0) I.guitar(t, S.lead[(i / 2 + (bar % 2) * 8) % 16], 1.25, .34);
      } },
    { // París · vals musette (3/4)
      bpm: 156, bar: 12, chords: [[38, 62, 65, 69], [43, 62, 67, 70], [45, 61, 64, 67], [38, 62, 65, 69], [46, 62, 65, 70], [43, 62, 67, 70], [45, 61, 64, 69], [38, 62, 65, 69]],
      lead: [81, 0, 77, 74, 0, 77, 82, 0, 79, 74, 0, 79, 79, 0, 76, 73, 0, 76, 77, 0, 74, 69, 0, 0, 82, 0, 77, 74, 0, 77, 79, 0, 82, 86, 0, 82, 81, 0, 79, 76, 0, 73, 74, 0, 0, 74, 0, 0],
      play(i, bar, t, s, S) {
        const c = S.chords[bar % 8];
        if (i === 0) { I.bass(t, s * 3.6, c[0], .9); I.kick(t, .45); }
        if (i === 4 || i === 8) { for (let k = 1; k < 4; k++) I.accordion(t, s * 1.6, c[k], .62); I.hat(t, .55); }
        if (i === 10 && bar % 2) I.hat(t, .35);
        if (i % 2 === 0) { const n = S.lead[((bar % 8) * 6 + i / 2) % 48]; if (n) I.accordion(t, s * (S.lead[((bar % 8) * 6 + i / 2 + 1) % 48] ? 1.9 : 3.8), n, 1.15); }
      } },
    { // Londres · punk a toda pastilla
      bpm: 172, bar: 16, roots: [40, 40, 43, 45, 40, 40, 47, 45],
      play(i, bar, t, s, S) {
        const r = S.roots[bar % 8];
        if (i === 0 || i === 8 || i === 10) I.kick(t, 1); if (i === 4 || i === 12) I.snare(t, 1);
        if (bar % 4 === 3 && i >= 12) I.snare(t, .6);
        if (i % 2 === 0) I.hat(t, .8, i % 4 === 2);
        if (i % 2 === 0) { I.power(t, s * 1.7, r, i % 4 === 0 ? 1 : .8); I.bass(t, s * 1.6, r - 12, .55); }
        if (bar % 8 >= 4 && i % 4 === 0) I.arp(t, s * 3, r + 24 + [0, 3, 7, 10][(i / 4 + bar) % 4], 1.2);
      } },
    { // Washington · marcha militar con metales
      bpm: 116, bar: 16, chords: [[36, 60, 63, 67], [36, 60, 63, 67], [44, 60, 63, 68], [43, 59, 62, 67]], lead: [67, 0, 67, 67, 72, 0, 70, 0, 67, 0, 63, 0, 60, 0, 0, 0, 67, 0, 67, 67, 71, 0, 74, 0, 71, 0, 69, 0, 67, 0, 0, 0],
      play(i, bar, t, s, S) {
        const c = S.chords[bar % 4];
        if (i % 8 === 0) I.kick(t, 1); if (i % 8 === 4) I.kick(t, .5);
        const roll = [1, 0, .4, .4, 1, 0, .4, .4, 1, .4, .4, .4, 1, .5, .7, .9][i]; if (roll) I.snare(t, roll * .55);                       // redoble
        if (bar % 4 === 3 && i >= 8) { I.snare(t + s * .5, .3); }
        if (i % 4 === 0) I.bass(t, s * 1.9, c[0] + (i % 8 === 4 ? 7 : 0), .85);
        if (i === 4 || i === 12) for (let k = 1; k < 4; k++) I.brass(t, s * 1.4, c[k] - 12, .55);
        const n = S.lead[(bar % 2) * 16 + i]; if (n && bar % 4 !== 1) I.brass(t, s * (i % 4 === 0 ? 1.9 : .9), n, 1.1);
      } },
    { // Tokio · electrónica con koto y escala japonesa
      bpm: 138, bar: 16, roots: [38, 38, 34, 36], scale: [62, 63, 67, 69, 72, 74, 75, 79], lead: [5, 4, 3, 4, 5, 7, 5, 0, 3, 2, 1, 2, 3, 5, 3, 0, 5, 4, 3, 1, 0, 1, 3, 4, 5, 7, 6, 5, 4, 3, 1, 0],
      play(i, bar, t, s, S) {
        const r = S.roots[bar % 4];
        if (i % 4 === 0) I.kick(t, 1); if (i === 4 || i === 12) I.clap(t, .8); if (i % 4 === 2) I.hat(t, 1, true); else I.hat(t, .45);
        I.bass(t, s * .9, r + [0, 0, 12, 0, 0, 12, 0, 7][i % 8], i % 4 === 0 ? .3 : .6);                                                 // bajo en semicorcheas, hundido en el bombo
        I.arp(t, s * .9, r + 24 + [0, 7, 12, 19, 12, 7][(i + bar * 2) % 6], .7);
        if (bar % 8 >= 2 && i % 2 === 0) I.koto(t, S.scale[S.lead[((bar % 4) * 8 + i / 2) % 32]] + 12, 1.1, s * 3);
        if (bar % 8 === 7 && i === 12) for (let k = 0; k < 6; k++) I.koto(t + k * s * .5, S.scale[7 - k] + 12, .9, .3);                    // glissando
      } }
  ];
  function sched(until) {
    const spb = 60 / song.bpm / 4;
    while (nextT < until) { const i = step % song.bar; song.play(i, Math.floor(step / song.bar), nextT, spb, song); step++; nextT += spb; }
  }
  function tick() { if (!ac || !song || muted) return; if (nextT < ac.currentTime - .5) nextT = ac.currentTime + .05; try { sched(ac.currentTime + .2); } catch (e) { /* sin audio */ } }
  function music(i, fast) {
    if (!ac) return;
    stopMusic();
    song = Object.assign({}, SONGS[i % SONGS.length]); if (fast) song.bpm *= 1.12;
    step = 0; nextT = ac.currentTime + .1;
    timer = setInterval(tick, 50);
  }
  function stopMusic() { if (timer) clearInterval(timer); timer = null; song = null; }
  function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .9; if (m) { flameOn(false); engine(false); } }
  function suspend(on) { if (!ac) return; try { on ? ac.suspend() : ac.resume(); } catch (e) { /* sin audio */ } }

  /* render fuera de línea para medir niveles en pruebas (no se usa en el juego) */
  async function render(what, arg, secs) {
    const live = ac ? { ac, master, sfxBus, musBus, ambBus, dist, noise } : null;
    const ctx = new OfflineAudioContext(2, Math.floor(44100 * secs), 44100); use(ctx, graph(ctx));
    try {
      if (what === 'sfx') S[arg](.05, false);
      else if (what === 'music') { song = Object.assign({}, SONGS[arg]); step = 0; nextT = .05; sched(secs); song = null; }
      else if (what === 'amb') { const A = AMB[arg]; for (const b of A.beds) loop(ambBus, b); let t = .5; while (t < secs - 3) t += A.ev(t); }
    } finally { if (live) { ac = live.ac; master = live.master; sfxBus = live.sfxBus; musBus = live.musBus; ambBus = live.ambBus; dist = live.dist; noise = live.noise; } else ac = null; }
    const buf = await ctx.startRendering(); return [buf.getChannelData(0), buf.getChannelData(1)];
  }

  return { init, play, flameOn, engine, layer, ambience, stopAmb, music, stopMusic, setMuted, suspend, render, names: () => Object.keys(S), get muted() { return muted; } };
})();
