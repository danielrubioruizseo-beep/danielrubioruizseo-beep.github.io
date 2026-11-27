'use strict';
/* Sonido sintetizado con WebAudio (sin archivos) */
(function () {
  var Au = M.audio = { on: true }, ac = null, master, eng, eng2, eng2Gain, lfo, lfoGain, engGain, engFilt, sirenOsc, sirenGain, noiseBuf, curType = null;
  Au.start = function () {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      ac = new AC(); master = ac.createGain(); master.gain.value = Au.on ? 0.55 : 0; master.connect(ac.destination);
      eng = ac.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 50;
      engFilt = ac.createBiquadFilter(); engFilt.type = 'lowpass'; engFilt.frequency.value = 320;
      engGain = ac.createGain(); engGain.gain.value = 0; eng.connect(engFilt); engFilt.connect(engGain); engGain.connect(master); eng.start();
      eng2 = ac.createOscillator(); eng2.type = 'sawtooth'; eng2Gain = ac.createGain(); eng2Gain.gain.value = 0; eng2.connect(eng2Gain); eng2Gain.connect(engFilt); eng2.start();
      lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 10; lfoGain = ac.createGain(); lfoGain.gain.value = 0; lfo.connect(lfoGain); lfoGain.connect(engGain.gain); lfo.start();
      sirenOsc = ac.createOscillator(); sirenOsc.type = 'square'; sirenGain = ac.createGain(); sirenGain.gain.value = 0;
      var sf = ac.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 1400; sirenOsc.connect(sf); sf.connect(sirenGain); sirenGain.connect(master); sirenOsc.start();
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  };
  Au.setOn = function (on) { Au.on = on; if (master) master.gain.value = on ? 0.55 : 0; };
  Au.suspend = function (s) { if (!ac) return; if (s) ac.suspend(); else ac.resume(); };
  function tone(type, f0, f1, dur, vol, delay) {
    if (!ac || !Au.on) return; var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, type) {
    if (!ac || !Au.on) return; var t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; f.type = type || 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur);
  }
  var lastBump = 0;
  Au.bump = function (v, light) { if (!ac) return; var n = ac.currentTime; if (n - lastBump < 0.07) return; lastBump = n; noise(0.22, 0.25 + v * 0.5, light ? 1400 : 500); if (!light) tone('sine', 90, 40, 0.18, 0.3 * v); };
  Au.honk = function (v, veh) { // cada tipo pita distinto
    var f = veh ? veh.vt.forma : '', ty = veh ? veh.type : '';
    if (f === 'bus' || f === 'camion') { tone('sawtooth', 185, 0, 0.5, 0.11 * v); tone('sawtooth', 233, 0, 0.5, 0.1 * v); }
    else if (f === 'moto') tone('square', ty === 'motaza' ? 520 : 760, 0, 0.18, 0.08 * v);
    else if (ty === 'clasico') { tone('triangle', 620, 0, 0.12, 0.12 * v); tone('triangle', 460, 0, 0.16, 0.12 * v, 0.14); }
    else if (ty === 'limusina') { tone('sine', 330, 0, 0.5, 0.1 * v); tone('sine', 415, 0, 0.5, 0.08 * v); tone('sine', 494, 0, 0.5, 0.07 * v); }
    else if (f === 'deportivo' || f === 'descapotable') { tone('square', 440, 0, 0.22, 0.08 * v); tone('square', 554, 0, 0.22, 0.08 * v); }
    else if (f === 'todoterreno' || f === 'pickup' || f === 'furgo') { tone('square', 311, 0, 0.3, 0.09 * v); tone('square', 392, 0, 0.3, 0.08 * v); }
    else { tone('square', 392, 0, 0.26, 0.09 * v); tone('square', 494, 0, 0.26, 0.08 * v); }
  };
  Au.shot = function (rocket) { if (rocket) { noise(0.5, 0.3, 1800, 'bandpass'); tone('sawtooth', 300, 90, 0.4, 0.08); } else { noise(0.07, 0.28, 2600, 'highpass'); tone('square', 900, 200, 0.06, 0.06); } };
  Au.boom = function (v) { noise(0.9, 0.7 * v, 420); tone('sine', 120, 28, 0.7, 0.6 * v); };
  Au.splash = function () { noise(0.6, 0.5, 1200, 'bandpass'); };
  Au.metro = function () { tone('sine', 660, 0, 0.3, 0.2); tone('sine', 520, 0, 0.45, 0.2, 0.28); noise(1.6, 0.25, 260); };
  Au.door = function () { noise(0.09, 0.3, 900); tone('sine', 140, 70, 0.08, 0.2); };
  Au.pick = function () { tone('triangle', 660, 990, 0.12, 0.22); tone('triangle', 990, 1320, 0.14, 0.2, 0.09); };
  Au.tick = function () { tone('square', 880, 0, 0.05, 0.08); };
  Au.flutter = function () { noise(0.3, 0.12, 3000); };
  Au.jingle = function (ok) {
    var n = ok ? [659, 698, 831, 988, 1319] : [494, 440, 370, 311], i;
    for (i = 0; i < n.length; i++) tone(ok ? 'triangle' : 'sawtooth', n[i], 0, ok ? 0.22 : 0.3, ok ? 0.22 : 0.1, i * (ok ? 0.11 : 0.16));
    if (ok) tone('triangle', 1319, 0, 0.5, 0.2, 0.6);
  };
  Au.update = function (G) {
    if (!ac) return;
    var v = G.player.veh, t = ac.currentTime;
    if (v && Au.on && !v.wreck) {
      var sp = Math.abs(v.speed), sn = v.vt.son || { w: 'sawtooth', f: 52, k: 0.33, q: 300 }, f = sn.f + sp * sn.k;
      if (curType !== v.type) { curType = v.type; eng.type = sn.w; eng2.type = sn.w === 'square' ? 'sawtooth' : sn.w; }
      eng.frequency.setTargetAtTime(f, t, 0.06); eng2.frequency.setTargetAtTime(f * (sn.det || 1), t, 0.06); eng2Gain.gain.setTargetAtTime(sn.det ? 0.6 : 0, t, 0.1);
      engGain.gain.setTargetAtTime(0.045 + Math.min(0.06, sp / 5000), t, 0.1); engFilt.frequency.setTargetAtTime(sn.q + sp * 1.6, t, 0.1);
      lfo.frequency.setTargetAtTime((sn.rat || 10) + sp * 0.04, t, 0.1); lfoGain.gain.setTargetAtTime(sn.rat ? 0.028 : 0, t, 0.1);
    } else { engGain.gain.setTargetAtTime(0, t, 0.08); lfoGain.gain.setTargetAtTime(0, t, 0.05); }
    if (G.wanted > 0 && G.seen && Au.on) { sirenGain.gain.setTargetAtTime(0.035, t, 0.2); sirenOsc.frequency.setTargetAtTime(((G.time * 1.6) | 0) % 2 ? 660 : 880, t, 0.02); }
    else sirenGain.gain.setTargetAtTime(0, t, 0.25);
  };
})();
