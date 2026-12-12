'use strict';
/* LEGISLATURA Z · sonido sintetizado (WebAudio), sin archivos */

const Snd = (() => {
  let ac = null, master, sfxBus, musBus, noise, muted = false;
  let flame = null, mgLast = 0, song = null, timer = null, step = 0, nextT = 0, dist = null;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
    master = ac.createGain(); master.gain.value = muted ? 0 : .9;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    master.connect(comp); comp.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = .9; sfxBus.connect(master);
    musBus = ac.createGain(); musBus.gain.value = .32; musBus.connect(master);
    const len = ac.sampleRate * 2; noise = ac.createBuffer(1, len, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    dist = ac.createWaveShaper(); const cu = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cu[i] = Math.tanh(x * 3.2); }
    dist.curve = cu; dist.connect(musBus);
  }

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
    const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.g || .3, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let out = g;
    if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + dur); g.connect(f); out = f; }
    s.connect(g); out.connect(dest || sfxBus); s.start(t); s.stop(t + dur + .05);
  }

  const S = {
    shotgun(t) { nz(t, .42, { f: 2600, f2: 180, g: 1 }); nz(t, .09, { type: 'highpass', f: 2500, g: .5 }); osc(t, .22, { f: 150, f2: 38, g: .9 }); nz(t + .16, .1, { type: 'bandpass', f: 1400, q: 3, g: .12 }); },
    mg(t) { if (t - mgLast < .045) return; mgLast = t; nz(t, .07, { type: 'bandpass', f: 1500 + Math.random() * 500, q: .9, g: .55 }); osc(t, .06, { type: 'square', f: 110, f2: 60, g: .3 }); },
    rocket(t) { nz(t, .5, { type: 'bandpass', f: 500, f2: 2400, q: 1.2, g: .6 }); osc(t, .18, { f: 200, f2: 60, g: .5 }); },
    boom(t, big) { const d = big ? 1.5 : 1; nz(t, d, { f: 1400, f2: 60, g: 1.1 }); osc(t, d * .6, { f: 90, f2: 24, g: 1 }); nz(t, .12, { type: 'highpass', f: 1800, g: .5 }); },
    rail(t) { osc(t, .4, { type: 'sawtooth', f: 2400, f2: 90, g: .5, lp: 6000, lp2: 400 }); nz(t, .3, { type: 'highpass', f: 3000, g: .35 }); osc(t, .3, { f: 70, f2: 30, g: .8 }); osc(t, .5, { type: 'square', f: 55, f2: 880, g: .08 }); },
    emp(t) { osc(t, .7, { f: 120, f2: 26, g: 1 }); osc(t, .45, { type: 'sawtooth', f: 3200, f2: 140, g: .35, lp: 7000, lp2: 500 }); nz(t, .5, { type: 'bandpass', f: 3800, f2: 600, q: 2.5, g: .45 }); for (let i = 0; i < 5; i++) nz(t + .12 + i * .07, .04, { type: 'highpass', f: 4200, g: .3 }); },
    splat(t, big) { nz(t, .16, { f: 900, f2: 200, g: .7 }); nz(t + .04, .22, { f: 500, f2: 120, g: .6, rate: .4 }); osc(t, .18, { f: 170, f2: 50, g: .5 }); if (big) { nz(t, .5, { f: 700, f2: 90, g: .8, rate: .35 }); osc(t, .4, { f: 100, f2: 30, g: .7 }); } },
    hit(t) { nz(t, .06, { f: 1200, f2: 300, g: .28, rate: .5 }); },
    groan(t, p) { const f = (p || 1) * (62 + Math.random() * 30); const o = { type: 'sawtooth', f, f2: f * .72, g: .13, lp: 520 + Math.random() * 300, lp2: 260, a: .08 }; osc(t, .7, o); osc(t, .7, Object.assign({}, o, { f: f * 1.51, f2: f * 1.1 })); },
    roar(t) { for (let i = 0; i < 3; i++) osc(t, 1.3, { type: 'sawtooth', f: 48 + i * 23, f2: 30 + i * 9, g: .22, lp: 900, lp2: 200, a: .1 }); nz(t, 1.1, { f: 500, f2: 150, g: .35, rate: .3, a: .1 }); },
    hurt(t) { osc(t, .22, { type: 'square', f: 240, f2: 80, g: .4, lp: 1400 }); nz(t, .14, { f: 1800, g: .4 }); },
    die(t) { osc(t, .9, { type: 'sawtooth', f: 180, f2: 34, g: .45, lp: 1200, lp2: 150 }); nz(t, .7, { f: 900, f2: 80, g: .5 }); },
    pick(t) { osc(t, .09, { type: 'triangle', f: 660, g: .3 }); osc(t + .08, .16, { type: 'triangle', f: 990, g: .3 }); },
    ammo(t) { nz(t, .05, { type: 'highpass', f: 2600, g: .35 }); osc(t + .04, .06, { type: 'square', f: 300, g: .2 }); nz(t + .1, .06, { type: 'highpass', f: 2000, g: .35 }); },
    swap(t) { nz(t, .04, { type: 'highpass', f: 3000, g: .4 }); osc(t, .05, { type: 'triangle', f: 820, f2: 500, g: .25 }); nz(t + .07, .05, { type: 'bandpass', f: 1800, q: 4, g: .4 }); },
    jump(t) { nz(t, .12, { type: 'bandpass', f: 400, f2: 900, q: 1, g: .22 }); },
    land(t) { osc(t, .09, { f: 110, f2: 50, g: .4 }); nz(t, .07, { f: 500, g: .22 }); },
    throw(t) { nz(t, .2, { type: 'bandpass', f: 700, f2: 1600, q: 2, g: .2 }); },
    bla(t) { for (let i = 0; i < 3; i++) osc(t + i * .07, .08, { type: 'square', f: 330 + i * 60 + Math.random() * 40, f2: 250, g: .16, lp: 1700 }); },
    stomp(t) { osc(t, .5, { f: 80, f2: 22, g: 1 }); nz(t, .4, { f: 400, f2: 70, g: .7 }); },
    thunder(t) { nz(t, 2.2, { f: 600, f2: 50, g: .6, rate: .3, a: .02 }); osc(t, 1.2, { f: 60, f2: 22, g: .5 }); },
    empty(t) { osc(t, .04, { type: 'square', f: 900, g: .12 }); },
    ui(t) { osc(t, .07, { type: 'triangle', f: 520, f2: 760, g: .22 }); },
    clear(t) { [0, 4, 7, 12].forEach((n, i) => osc(t + i * .11, .28, { type: 'sawtooth', f: 196 * Math.pow(2, n / 12), g: .22, lp: 2200 })); }
  };

  function play(n, a) { if (!ac || muted) return; try { S[n](ac.currentTime, a); } catch (e) { /* sin audio */ } }

  function flameOn(on) {
    if (!ac) return;
    if (on && !flame && !muted) {
      const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = .55;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .5;
      const g = ac.createGain(); g.gain.setValueAtTime(.0001, ac.currentTime); g.gain.linearRampToValueAtTime(.6, ac.currentTime + .08);
      s.connect(f); f.connect(g); g.connect(sfxBus); s.start();
      flame = { s, g };
    } else if (!on && flame) {
      const fl = flame; flame = null;
      try { fl.g.gain.cancelScheduledValues(ac.currentTime); fl.g.gain.setTargetAtTime(.0001, ac.currentTime, .05); fl.s.stop(ac.currentTime + .3); } catch (e) { /* ya parado */ }
    }
  }

  /* Música: secuenciador de 16 pasos con bajo distorsionado y percusión */
  const SONGS = [
    { bpm: 118, root: 40, bass: [0, 0, 12, 0, 1, 0, 13, 1, 0, 0, 12, 0, 4, 3, 1, 0], lead: [12, 13, 16, 13, 12, 8, 7, 8] },      // Madrid · frigio
    { bpm: 110, root: 38, bass: [0, 12, 0, 7, 0, 12, 3, 7, 0, 12, 0, 7, 5, 3, 2, 0], lead: [15, 14, 12, 7, 10, 8, 7, 3] },      // París · menor
    { bpm: 132, root: 41, bass: [0, 0, 0, 12, 0, 0, 10, 0, 0, 0, 0, 12, 3, 3, 5, 5], lead: [12, 10, 7, 12, 15, 12, 10, 7] },    // Londres · punk
    { bpm: 124, root: 36, bass: [0, 0, 7, 0, 0, 7, 0, 10, 0, 0, 7, 0, 3, 5, 6, 7], lead: [7, 10, 12, 10, 7, 6, 5, 3] },         // Washington · marcha
    { bpm: 140, root: 39, bass: [0, 12, 0, 1, 0, 12, 5, 7, 0, 12, 0, 1, 8, 7, 5, 1], lead: [12, 13, 17, 19, 20, 19, 17, 13] }   // Tokio · escala in
  ];
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function tick() {
    if (!ac || !song) return;
    const spb = 60 / song.bpm / 4;
    while (nextT < ac.currentTime + .18) {
      const t = nextT, i = step % 16, bar = Math.floor(step / 16);
      if (i % 4 === 0 || (i === 10 && bar % 2)) { osc(t, .2, { f: 130, f2: 36, g: .9 }, musBus); }
      if (i === 4 || i === 12) { nz(t, .16, { type: 'bandpass', f: 1700, q: .7, g: .5 }, musBus); osc(t, .08, { type: 'triangle', f: 190, f2: 120, g: .3 }, musBus); }
      if (i % 2 === 0) nz(t, .03, { type: 'highpass', f: 7000, g: i % 4 === 2 ? .2 : .1 }, musBus);
      const b = song.bass[i];
      if (b !== null) osc(t, spb * .95, { type: 'sawtooth', f: hz(song.root + b - 12), g: .34, lp: 700, lp2: 180, a: .005 }, dist);
      if (bar % 4 >= 2 && i % 2 === 0) { const n = song.lead[(i / 2 + bar) % song.lead.length]; osc(t, spb * 1.8, { type: 'square', f: hz(song.root + 12 + n), g: .07, lp: 2400, lp2: 600 }, musBus); }
      step++; nextT += spb;
    }
  }
  function music(i, fast) {
    if (!ac) return;
    stopMusic();
    song = Object.assign({}, SONGS[i % SONGS.length]); if (fast) song.bpm *= 1.14;
    step = 0; nextT = ac.currentTime + .1;
    timer = setInterval(tick, 50);
  }
  function stopMusic() { if (timer) clearInterval(timer); timer = null; song = null; }
  function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .9; if (m) flameOn(false); }
  function suspend(on) { if (!ac) return; try { on ? ac.suspend() : ac.resume(); } catch (e) { /* sin audio */ } }

  return { init, play, flameOn, music, stopMusic, setMuted, suspend, get muted() { return muted; } };
})();
