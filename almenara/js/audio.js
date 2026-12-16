'use strict';
// Sonido sintetizado con Web Audio: efectos, ambiente y una música modal muy sobria.

const audio = (() => {
  let ctx = null, master, bus, delay, noiseBuf, muted = false;
  let windGain, windFilter, musicGain, tension = 0, musicTimer = 0, nextNote = 0, step = 0, root = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5;
    master.connect(comp); comp.connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(master);
    // Eco suave para dar sala a la música y a los metales.
    delay = ctx.createDelay(1); delay.delayTime.value = 0.31;
    const fb = ctx.createGain(); fb.gain.value = 0.34;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(master);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Viento continuo.
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 320; windFilter.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0.02;
    src.connect(windFilter); windFilter.connect(windGain); windGain.connect(master); src.start();

    musicGain = ctx.createGain(); musicGain.gain.value = 0.5; musicGain.connect(master);
    const send = ctx.createGain(); send.gain.value = 0.5; musicGain.connect(send); send.connect(delay);
    nextNote = ctx.currentTime + 0.5;
    musicTimer = setInterval(schedule, 120);
  }

  function noise(dur, o = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + (o.at || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = o.rate || 1;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    const g = ctx.createGain(); const pk = o.gain || 0.2, a = o.attack || 0.004;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.wet ? delay : bus); if (o.wet) g.connect(bus);
    src.start(t, Math.random() * 1.5, dur + 0.05);
  }
  function tone(freq, dur, o = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + (o.at || 0);
    const osc = ctx.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    const g = ctx.createGain(); const pk = o.gain || 0.2, a = o.attack || 0.004;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.dest || bus); if (o.wet) g.connect(delay);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  // Música: dórico de re, laúd punteado sobre un pedal grave.
  const SCALE = [0, 2, 3, 5, 7, 9, 10];
  const ROOTS = [0, 0, -2, 0, 3, 5, 0, -2];
  const hz = (semi) => 146.83 * Math.pow(2, semi / 12);
  let mel = 4;
  function pluck(semi, t, gain) {
    const f = hz(semi);
    for (const [mul, gk, type] of [[1, 1, 'triangle'], [2, 0.35, 'sine'], [3, 0.12, 'sine']]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * mul;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * gk, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5 / mul);
      o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 1.6);
    }
  }
  function drone(semi, t, dur) {
    for (const det of [-4, 5]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(semi - 12); o.detune.value = det;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(f); f.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.1);
    }
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    const beat = 0.46 - tension * 0.1;
    while (nextNote < ctx.currentTime + 0.35) {
      const t = nextNote;
      if (step % 8 === 0) { root = ROOTS[(step / 8) % ROOTS.length]; drone(root, t, beat * 8.4); drone(root + 7, t, beat * 8.4); }
      const strong = step % 4 === 0;
      if (strong || Math.random() < 0.42 + tension * 0.3) {
        mel = clamp(mel + [-2, -1, -1, 1, 1, 2, 0][(Math.random() * 7) | 0], 0, 11);
        const semi = root + SCALE[mel % 7] + 12 * Math.floor(mel / 7) + 12;
        pluck(semi, t, strong ? 0.085 : 0.055);
      }
      if (step % 8 === 0) pluck(root, t, 0.07);
      if (tension > 0.3 && step % 2 === 0) { // tambor de combate
        tone(74, 0.22, { at: t - ctx.currentTime, f2: 40, gain: 0.3 * tension, dest: musicGain });
        if (step % 4 === 2) noise(0.08, { at: t - ctx.currentTime, type: 'lowpass', f: 500, gain: 0.1 * tension });
      }
      step++; nextNote += beat;
    }
  }

  const r = (a, b) => a + Math.random() * (b - a);
  const sfx = {
    step() { noise(0.07, { type: 'lowpass', f: r(380, 620), gain: 0.1 }); },
    jump() { noise(0.13, { type: 'bandpass', f: 350, f2: 900, gain: 0.07 }); },
    land(s = 1) { noise(0.16, { type: 'lowpass', f: 300, gain: 0.22 * s }); tone(82, 0.14, { f2: 42, gain: 0.25 * s }); },
    grab() { noise(0.07, { type: 'lowpass', f: 700, gain: 0.16 }); },
    climb() { noise(0.3, { type: 'bandpass', f: 500, f2: 250, gain: 0.07, attack: 0.08 }); },
    draw() { noise(0.28, { type: 'bandpass', f: 2200, f2: 6200, q: 4, gain: 0.13, attack: 0.05 }); tone(3300, 0.5, { type: 'triangle', gain: 0.03, at: 0.2, wet: true }); },
    sheathe() { noise(0.2, { type: 'bandpass', f: 4200, f2: 1500, q: 3, gain: 0.1 }); tone(160, 0.06, { gain: 0.1, at: 0.18 }); },
    swing() { noise(0.17, { type: 'bandpass', f: 700, f2: 2800, q: 1.6, gain: 0.17, attack: 0.03 }); },
    clash() {
      for (const f of [1870, 2930, 4180, 5630]) tone(f * r(0.97, 1.03), r(0.25, 0.5), { type: 'triangle', gain: 0.06, wet: true });
      noise(0.05, { type: 'highpass', f: 3500, gain: 0.22 });
    },
    parry() { sfx.clash(); tone(6200, 0.6, { type: 'sine', gain: 0.05, wet: true }); },
    hit() { noise(0.12, { type: 'lowpass', f: 1100, gain: 0.32 }); tone(150, 0.12, { f2: 55, gain: 0.28, type: 'square' }); },
    hurt() { noise(0.16, { type: 'lowpass', f: 800, gain: 0.34 }); tone(110, 0.2, { f2: 48, gain: 0.3 }); },
    die() { tone(196, 1.3, { f2: 61, gain: 0.2, type: 'triangle', wet: true }); noise(0.5, { type: 'lowpass', f: 400, gain: 0.25 }); },
    spikes() { noise(0.1, { type: 'highpass', f: 2500, gain: 0.25 }); tone(2400, 0.3, { type: 'triangle', gain: 0.07, wet: true }); sfx.hit(); },
    plate() { tone(95, 0.18, { f2: 60, gain: 0.3 }); noise(0.1, { type: 'lowpass', f: 600, gain: 0.2 }); },
    gate() { for (let i = 0; i < 9; i++) { noise(0.06, { at: i * 0.09, type: 'bandpass', f: r(1400, 2600), q: 5, gain: 0.09 }); tone(r(70, 90), 0.08, { at: i * 0.09, gain: 0.1 }); } },
    gateShut() { sfx.land(1.4); noise(0.12, { type: 'bandpass', f: 1800, q: 4, gain: 0.14, wet: true }); },
    crumble() { noise(0.5, { type: 'lowpass', f: 900, f2: 200, gain: 0.3, attack: 0.02 }); },
    potion() { [0, 4, 7, 12].forEach((s, i) => tone(hz(s + 24), 0.5, { at: i * 0.07, type: 'sine', gain: 0.09, wet: true })); },
    checkpoint() { noise(0.7, { type: 'lowpass', f: 300, f2: 1800, gain: 0.2, attack: 0.25 }); [0, 7, 12].forEach((s, i) => tone(hz(s + 12), 1.2, { at: 0.1 + i * 0.12, type: 'triangle', gain: 0.07, wet: true })); },
    alert() { tone(hz(13), 0.25, { type: 'sawtooth', gain: 0.04, wet: true }); tone(hz(6), 0.4, { type: 'sawtooth', gain: 0.04, wet: true, at: 0.02 }); },
    crackle() { noise(r(0.012, 0.04), { type: 'highpass', f: r(1500, 4000), gain: r(0.015, 0.05) }); },
    beacon() {
      noise(2.6, { type: 'lowpass', f: 200, f2: 2600, gain: 0.4, attack: 1.2 });
      [0, 7, 12, 15, 19, 24].forEach((s, i) => tone(hz(s), 3, { at: 0.5 + i * 0.28, type: 'triangle', gain: 0.09, wet: true }));
    },
  };

  return {
    init, sfx,
    get ready() { return !!ctx; },
    setTension(v) { tension = v; },
    setWind(v) { if (ctx) { windGain.gain.setTargetAtTime(0.012 + v * 0.07, ctx.currentTime, 0.6); windFilter.frequency.setTargetAtTime(260 + v * 260 + Math.sin(ctx.currentTime * 0.7) * 90, ctx.currentTime, 0.5); } },
    toggleMute() { muted = !muted; if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.05); return muted; },
    get muted() { return muted; },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
  };
})();
