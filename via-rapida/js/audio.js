// Sonido sintetizado con Web Audio: motor, viento, rodadura, turbo, chirrido,
// bandas sonoras, roces y avisos. Sin ficheros de audio.
export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.ev = false; }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = (this.ctx = new C());
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(comp); comp.connect(ctx.destination);

    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true; noise.start();

    const g = (v = 0) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const f = (type, freq, q = 1) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; return n; };
    const osc = (type, freq) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.start(); return o; };

    // motor
    this.o1 = osc('sawtooth', 60); this.o2 = osc('square', 30); this.o3 = osc('sawtooth', 120);
    this.g1 = g(0.5); this.g2 = g(0.32); this.g3 = g(0.14);
    this.engF = f('lowpass', 800, 0.8); this.engG = g(0);
    this.o1.connect(this.g1).connect(this.engF); this.o2.connect(this.g2).connect(this.engF); this.o3.connect(this.g3).connect(this.engF);
    this.engF.connect(this.engG).connect(this.master);
    // eco de túnel
    const dl = ctx.createDelay(0.3), fb = g(0.45); dl.delayTime.value = 0.085;
    this.echoG = g(0); this.engG.connect(dl); dl.connect(fb).connect(dl); dl.connect(this.echoG).connect(this.master);
    // lluvia
    this.rainG = g(0); noise.connect(f('highpass', 5200)).connect(this.rainG).connect(this.master);
    // viento y rodadura
    this.windF = f('bandpass', 600, 0.5); this.windG = g(0); noise.connect(this.windF).connect(this.windG).connect(this.master);
    this.roadG = g(0); noise.connect(f('lowpass', 170)).connect(this.roadG).connect(this.master);
    // chirrido de neumáticos
    this.sqG = g(0); noise.connect(f('bandpass', 1850, 10)).connect(this.sqG).connect(this.master);
    // turbo
    this.tG = g(0); noise.connect(f('highpass', 2600)).connect(this.tG).connect(this.master);
    this.tw = osc('sine', 1200); this.twG = g(0); this.tw.connect(this.twG).connect(this.master);
    // banda sonora del arcén y roce con el quitamiedos
    this.rumG = g(0); osc('square', 62).connect(f('lowpass', 260)).connect(this.rumG).connect(this.master);
    this.scG = g(0); noise.connect(f('bandpass', 3100, 1.4)).connect(this.scG).connect(this.master);
  }

  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05); }
  setEngine(ev) {
    this.ev = ev; if (!this.ctx) return;
    this.o1.type = ev ? 'sine' : 'sawtooth'; this.o2.type = ev ? 'triangle' : 'square'; this.o3.type = ev ? 'sine' : 'sawtooth';
  }
  suspend() { if (this.ctx) this.ctx.suspend(); }
  resume() { if (this.ctx) this.ctx.resume(); }

  // st: { on, rpm, throttle, speed, turbo, squeal, rumble, scrape, rain, tunnel } (todo entre 0 y 1)
  update(st) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, set = (p, v, k = 0.04) => p.setTargetAtTime(v, t, k);
    if (this.ev) {
      const f0 = 180 + st.speed * 1500;
      set(this.o1.frequency, f0); set(this.o2.frequency, f0 * 2.01); set(this.o3.frequency, f0 * 3.02);
      set(this.engF.frequency, 1200 + st.speed * 5000);
      set(this.engG.gain, st.on ? 0.05 + 0.09 * st.throttle : 0);
    } else {
      const f0 = 42 + st.rpm * 330;
      set(this.o1.frequency, f0); set(this.o2.frequency, f0 * 0.5); set(this.o3.frequency, f0 * 2.02);
      set(this.engF.frequency, 350 + st.rpm * 2700 * (0.45 + 0.55 * st.throttle));
      set(this.engG.gain, st.on ? 0.1 + 0.2 * st.throttle + 0.06 * st.rpm : 0);
    }
    set(this.windG.gain, st.speed * st.speed * 0.22); set(this.windF.frequency, 400 + st.speed * 900);
    set(this.roadG.gain, st.speed * (0.5 + 0.4 * st.tunnel));
    set(this.echoG.gain, st.tunnel * 0.7, 0.12); set(this.rainG.gain, st.rain * (1 - st.tunnel) * (0.05 + 0.05 * st.speed), 0.2);
    set(this.sqG.gain, st.squeal * 0.16, 0.08);
    set(this.tG.gain, st.turbo * 0.12); set(this.twG.gain, st.turbo * 0.035); set(this.tw.frequency, 1300 + st.turbo * 900 + st.rpm * 600);
    set(this.rumG.gain, st.rumble * 0.3, 0.02);
    set(this.scG.gain, st.scrape * 0.22, 0.03);
  }

  _burst(dur, f0, f1, vol, type = 'lowpass') {
    const ctx = this.ctx, t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const gn = ctx.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(fl).connect(gn).connect(this.master); src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  _tone(freq, dur, vol, type = 'sine', when = 0, f1) {
    const ctx = this.ctx, t = ctx.currentTime + when, o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  crash(k) { if (!this.ctx) return; this._burst(0.4, 1800, 180, 0.35 + 0.45 * k); this._tone(95, 0.3, 0.5 * k + 0.2, 'sine', 0, 38); }
  blowoff() { if (this.ctx) this._burst(0.35, 3200, 700, 0.22, 'bandpass'); }
  coin() { if (!this.ctx) return; this._tone(1320, 0.07, 0.1, 'square'); this._tone(1760, 0.12, 0.1, 'square', 0.06); }
  beep(hi) { if (this.ctx) this._tone(hi ? 1040 : 520, hi ? 0.5 : 0.18, 0.22, 'square'); }
  chime() { if (!this.ctx) return; [660, 880, 1320].forEach((fq, i) => this._tone(fq, 0.25, 0.16, 'triangle', i * 0.09)); }
  buy() { if (!this.ctx) return; [523, 659, 784, 1047].forEach((fq, i) => this._tone(fq, 0.2, 0.14, 'triangle', i * 0.07)); }
}
