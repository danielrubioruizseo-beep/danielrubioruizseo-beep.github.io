// Posprocesado: la escena se dibuja en alto rango dinámico y después se le aplican
// resplandor, desenfoque de velocidad, curva de tono y etalonaje de color. Cada
// «look» es un juego de valores; se elige con ?look=1|2|3 (sin él no se usa).
import * as THREE from '../vendor/three.min.js';

export const LOOKS = {
  1: { id: 'natural', name: 'Natural', shadows: true, bloom: 0.3, thr: 1.0, blur: 0.2, taps: 6, expo: 1.0, con: 1.05, sat: 1.04, lift: 0, lo: [1, 1, 1], hi: [1, 1, 1], vig: 0.2, grain: 0.012, ca: 0, sharp: 0.25 },
  2: { id: 'cine', name: 'Cine', shadows: true, bloom: 0.75, thr: 0.78, blur: 0.45, taps: 10, expo: 1.06, con: 1.12, sat: 0.9, lift: 0.025, lo: [0.9, 1.0, 1.1], hi: [1.1, 1.0, 0.86], vig: 0.5, grain: 0.035, ca: 0.0014, sharp: 0 },
  3: { id: 'vivo', name: 'Deportivo', shadows: true, bloom: 0.5, thr: 0.9, blur: 0.38, taps: 8, expo: 1.08, con: 1.2, sat: 1.32, lift: 0, lo: [0.97, 1.0, 1.05], hi: [1.03, 1.0, 0.98], vig: 0.28, grain: 0, ca: 0, sharp: 0.6 },
};

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// paso 1: reduce a 1/4 y se queda con lo que brilla por encima del umbral
const PRE_FS = `
  varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel; uniform float uThr;
  void main() {
    vec3 c = (texture2D(tMap, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, -1.0)).rgb
            + texture2D(tMap, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, 1.0)).rgb) * 0.25;
    float l = max(c.r, max(c.g, c.b));
    gl_FragColor = vec4(min(c * max(l - uThr, 0.0) / max(l, 1e-4), vec3(6.0)), 1.0);
  }`;
// paso 2: desenfoque gaussiano separable (5 lecturas bilineales = 9 píxeles)
const BLUR_FS = `
  varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uDir;
  void main() {
    vec3 c = texture2D(tMap, vUv).rgb * 0.227027;
    c += (texture2D(tMap, vUv + uDir * 1.384615).rgb + texture2D(tMap, vUv - uDir * 1.384615).rgb) * 0.316216;
    c += (texture2D(tMap, vUv + uDir * 3.230769).rgb + texture2D(tMap, vUv - uDir * 3.230769).rgb) * 0.070270;
    gl_FragColor = vec4(c, 1.0);
  }`;
// paso final: desenfoque radial de velocidad, resplandor, curva ACES, etalonaje, viñeta y grano
const OUT_FS = `
  varying vec2 vUv; uniform sampler2D tMap, tB0, tB1;
  uniform vec2 uTexel, uCar; uniform vec3 uLo, uHi;
  uniform float uAspect, uBlur, uBloom, uExpo, uCon, uSat, uLift, uVig, uGrain, uCA, uSharp, uTime;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 fit(vec3 v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
  vec3 aces(vec3 c) {
    c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c * uExpo / 0.6);
    return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * fit(c), 0.0, 1.0);
  }
  void main() {
    vec2 d = vUv - vec2(0.5, 0.54), da = d * vec2(uAspect, 1.0), dc = (vUv - uCar) * vec2(uAspect, 1.0);
    float n = hash(gl_FragCoord.xy + uTime * 61.0);
    // el desenfoque crece hacia los bordes y respeta el coche
    float amt = uBlur * smoothstep(0.02, 0.55, dot(da, da)) * smoothstep(0.012, 0.07, dot(dc, dc));
    vec3 c = vec3(0.0);
    for (int i = 0; i < TAPS; i++) c += texture2D(tMap, vUv - d * amt * 0.13 * (float(i) + n) / float(TAPS)).rgb;
    c /= float(TAPS);
    #ifdef CA
      c.r = mix(c.r, texture2D(tMap, vUv - d * uCA).r, 0.85); c.b = mix(c.b, texture2D(tMap, vUv + d * uCA).b, 0.85);
    #endif
    #ifdef SHARP
      vec3 nb = (texture2D(tMap, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tMap, vUv - vec2(uTexel.x, 0.0)).rgb
               + texture2D(tMap, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tMap, vUv - vec2(0.0, uTexel.y)).rgb) * 0.25;
      c = max(c + (c - nb) * uSharp * (1.0 - amt / max(uBlur, 1e-3)), 0.0);
    #endif
    c += (texture2D(tB0, vUv).rgb * 0.55 + texture2D(tB1, vUv).rgb * 0.45) * uBloom;
    c = aces(c);
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, uSat);
    c = (c - 0.5) * uCon + 0.5;
    c *= mix(uLo, uHi, smoothstep(0.1, 0.9, l));
    c = c * (1.0 - uLift) + uLift;
    c *= 1.0 - uVig * smoothstep(0.18, 1.25, dot(da, da) * 1.7);
    c += (n - 0.5) * uGrain;
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }`;

export class Post {
  constructor(renderer, look) {
    this.renderer = renderer; this.look = look;
    const hdr = renderer.capabilities.isWebGL2 !== false && (renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'));
    const type = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const rt = (samples = 0, depthBuffer = false) => new THREE.WebGLRenderTarget(4, 4, { type, samples, depthBuffer, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.main = rt(4, true); this.a0 = rt(); this.b0 = rt(); this.a1 = rt(); this.b1 = rt();
    const mat = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
    this.pre = mat(PRE_FS, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: hdr ? look.thr : Math.min(look.thr, 0.8) } });
    this.blur = mat(BLUR_FS, { tMap: { value: null }, uDir: { value: new THREE.Vector2() } });
    const def = { TAPS: look.taps }; if (look.ca) def.CA = 1; if (look.sharp) def.SHARP = 1;
    this.out = mat(OUT_FS, {
      tMap: { value: this.main.texture }, tB0: { value: this.b0.texture }, tB1: { value: this.b1.texture },
      uTexel: { value: new THREE.Vector2() }, uCar: { value: new THREE.Vector2(0.5, 0.3) }, uLo: { value: new THREE.Vector3(...look.lo) }, uHi: { value: new THREE.Vector3(...look.hi) },
      uAspect: { value: 2 }, uBlur: { value: 0 }, uBloom: { value: look.bloom }, uExpo: { value: 1 }, uCon: { value: look.con }, uSat: { value: look.sat }, uLift: { value: look.lift },
      uVig: { value: look.vig }, uGrain: { value: look.grain }, uCA: { value: look.ca }, uSharp: { value: look.sharp }, uTime: { value: 0 },
    }, def);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pre); this.quad.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.v = new THREE.Vector3();
  }

  resize() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()), w = s.x, h = s.y;
    this.main.setSize(w, h);
    const w4 = Math.max(2, w >> 2), h4 = Math.max(2, h >> 2), w8 = Math.max(2, w >> 3), h8 = Math.max(2, h >> 3);
    this.a0.setSize(w4, h4); this.b0.setSize(w4, h4); this.a1.setSize(w8, h8); this.b1.setSize(w8, h8);
    this.pre.uniforms.uTexel.value.set(1 / w, 1 / h); this.out.uniforms.uTexel.value.set(1 / w, 1 / h);
    this.out.uniforms.uAspect.value = w / h; this.size = [w4, h4, w8, h8];
  }

  _pass(mat, src, dst, dx = 0, dy = 0) {
    mat.uniforms.tMap.value = src; if (mat === this.blur) mat.uniforms.uDir.value.set(dx, dy);
    this.quad.material = mat; this.renderer.setRenderTarget(dst); this.renderer.render(this.quad, this.cam);
  }

  // speed: 0…1 sensación de velocidad; focus: posición del coche (en coordenadas de la escena) que no se desenfoca
  render(scene, camera, speed, focus, time) {
    const r = this.renderer, u = this.out.uniforms, [w4, h4, w8, h8] = this.size;
    r.setRenderTarget(this.main); r.render(scene, camera);
    this._pass(this.pre, this.main.texture, this.a0);
    this._pass(this.blur, this.a0.texture, this.b0, 1 / w4, 0); this._pass(this.blur, this.b0.texture, this.a0, 0, 1 / h4);
    this._pass(this.blur, this.a0.texture, this.b1, 1 / w8, 0); this._pass(this.blur, this.b1.texture, this.a1, 0, 1 / h8);
    this._pass(this.blur, this.a1.texture, this.b1, 1.6 / w8, 0); this._pass(this.blur, this.b1.texture, this.a1, 0, 1.6 / h8);
    u.tMap.value = this.main.texture; u.tB0.value = this.a0.texture; u.tB1.value = this.a1.texture;
    u.uBlur.value = this.look.blur * speed; u.uExpo.value = r.toneMappingExposure * this.look.expo; u.uTime.value = time % 10;
    if (focus) { const v = this.v.copy(focus).project(camera); u.uCar.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.56); }
    this.quad.material = this.out; r.setRenderTarget(null); r.render(this.quad, this.cam);
  }
}
