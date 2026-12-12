// Dirección por inclinación del móvil (sensor de orientación), con teclado como
// alternativa en ordenador. Freno y turbo son botones.
import { clamp } from './util.js';

const SENS = [27, 20, 14];   // grados de inclinación para giro completo: baja, media, alta

export class Input {
  constructor() {
    this.steer = 0; this.brake = false; this.turbo = false;
    this.tilt = 0;            // grados, + = borde derecho más bajo
    this.tiltSeen = false; this.offset = 0; this.sens = 1; this.invert = false;
    this.keys = {}; this.kSteer = 0; this.filtered = 0;
    this.hist = [];           // lecturas recientes [ms, grados] para calibrar con la mediana
    this._onOrient = (e) => {
      if (e.beta == null || e.gamma == null) return;
      const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
      // Componente de la gravedad a lo ancho de la pantalla, tal como está girada (el juego es
      // apaisado): no depende de si el móvil está tumbado o levantado.
      const o = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : (window.orientation || 0), a = o * Math.PI / 180;
      this.tilt = Math.asin(clamp(Math.cos(b) * Math.sin(g) * Math.cos(a) + Math.sin(b) * Math.sin(a), -1, 1)) * 180 / Math.PI;
      this.tiltSeen = true;
      const now = performance.now(), hi = this.hist;
      hi.push([now, this.tilt]);
      while (hi.length > 400 || (hi.length && now - hi[0][0] > 3200)) hi.shift();
    };
    addEventListener('keydown', (e) => { this.keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; this.brake = this.turbo = false; });
  }

  // Debe llamarse desde un gesto del usuario (iOS pide permiso).
  async enableTilt() {
    if (typeof DeviceOrientationEvent === 'undefined') return 'unsupported';
    let res = 'granted';
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') res = 'denied';
      }
    } catch (e) { res = 'denied'; }
    // Se escucha siempre: si el sensor llega a dar datos, el giro funciona.
    removeEventListener('deviceorientation', this._onOrient);
    addEventListener('deviceorientation', this._onOrient);
    return res;
  }

  // Toma como «recto» la mediana de la postura reciente (no una lectura suelta, que
  // puede pillar el móvil moviéndose y dejar el giro descompensado hacia un lado).
  calibrate(ms = 400) {
    const now = performance.now(), a = this.hist.filter((e) => now - e[0] <= ms).map((e) => e[1]).sort((x, y) => x - y);
    this.offset = clamp(a.length ? a[a.length >> 1] : this.tilt, -20, 20);
  }

  bindButton(el, name) {
    const set = (v) => { this[name] = v; el.classList.toggle('down', v); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} set(true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => set(false));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  update(dt) {
    const k = this.keys;
    const kd = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
    this.kSteer += clamp(kd - this.kSteer, -dt * (kd ? 3.2 : 6), dt * (kd ? 3.2 : 6));
    let v = 0;
    if (this.tiltSeen) {
      let a = (this.tilt - this.offset) * (this.invert ? -1 : 1);
      const dz = 1.0;
      a = Math.abs(a) < dz ? 0 : a - Math.sign(a) * dz;
      const n = clamp(a / (SENS[this.sens] - dz), -1, 1);
      v = Math.sign(n) * Math.pow(Math.abs(n), 1.08);
    }
    this.filtered += (v - this.filtered) * Math.min(1, dt * 22);
    this.steer = clamp(this.filtered + this.kSteer, -1, 1);
    this.kBrake = !!(k.ArrowDown || k.KeyS);
    this.kTurbo = !!(k.Space || k.ArrowUp || k.KeyW);
  }
  get braking() { return this.brake || this.kBrake; }
  get boosting() { return this.turbo || this.kTurbo; }
}
