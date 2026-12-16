// Posprocesado «de cine»: la escena se dibuja en alto rango dinámico y después se le
// aplican resplandor de luces, desenfoque de velocidad, curva de tono de película,
// etalonaje cálido, viñeta y grano. Los valores del aspecto están en LOOK.
import * as THREE from '../vendor/three.min.js';

export const LOOK = {
  bloom: 0.75, thr: 0.78,          // resplandor: intensidad y brillo a partir del cual aparece
  blur: 0.45, taps: 10,            // desenfoque radial a máxima velocidad y lecturas que usa
  expo: 1.06, con: 1.12, sat: 0.92, lift: 0.022,
  lo: [0.9, 1.0, 1.1], hi: [1.1, 1.0, 0.86],   // tinte de sombras (frío) y de luces (cálido)
  vig: 0.5, grain: 0.035, ca: 0.001,
};

// Estilos gráficos en prueba (propuestas de la 0.18.1; ver via-rapida-app/propuestas/graficos-0.18.html). Son
// prototipos sobre el paso final: cada uno cambia valores de LOOK y activa su bloque del sombreador (STYLE).
// El 0 es el aspecto de siempre y no añade nada al sombreador. ?style=1|2|3 lo fuerza.
export const STYLES = [
  { name: 'ACTUAL' },
  { name: 'ARCADE', look: { bloom: 0.5, blur: 0.32, expo: 1.13, con: 1.1, sat: 1.3, lift: 0, lo: [1.0, 1.0, 1.04], hi: [1.03, 1.0, 0.97], vig: 0.12, grain: 0, ca: 0 } },
  { name: 'CÓMIC', look: { bloom: 0.35, blur: 0.2, expo: 1.12, con: 1.08, sat: 1.22, lift: 0, lo: [1.0, 1.0, 1.06], hi: [1.04, 1.0, 0.94], vig: 0.2, grain: 0, ca: 0 } },
  { name: 'NEÓN', look: { bloom: 1.05, thr: 0.76, blur: 0.5, expo: 0.96, con: 1.2, sat: 1.12, lift: 0.012, lo: [0.72, 0.8, 1.42], hi: [1.2, 0.95, 0.92], vig: 0.5, grain: 0.03, ca: 0.0022 } },
];

const SNOW_HI = [0.98, 1.0, 1.05];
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
  varying vec2 vUv; uniform sampler2D tMap, tB0, tB1, tLens;
  uniform vec2 uTexel, uCar; uniform vec3 uLo, uHi;
  uniform float uLens, uLensB, uLensLum;
  uniform float uAspect, uBlur, uBloom, uExpo, uCon, uSat, uLift, uVig, uGrain, uCA, uTime;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 fit(vec3 v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
  vec3 aces(vec3 c) {
    c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c * uExpo / 0.6);
    return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * fit(c), 0.0, 1.0);
  }
  #if STYLE == 2
    float lumT(vec2 p) { float l = dot(texture2D(tMap, p).rgb, vec3(0.299, 0.587, 0.114)) * uExpo; return l / (1.0 + l); }
  #endif
  void main() {
    vec2 d = vUv - vec2(0.5, 0.54), da = d * vec2(uAspect, 1.0), dc = (vUv - uCar) * vec2(uAspect, 1.0);
    float n = hash(gl_FragCoord.xy + uTime * 61.0);
    // el desenfoque crece hacia los bordes y respeta el coche
    float amt = uBlur * smoothstep(0.02, 0.55, dot(da, da)) * smoothstep(0.012, 0.07, dot(dc, dc));
    // agua sobre la lente: cada gota refracta (invierte y encoge) la imagen que tiene detrás; rg = desvío, b = borde oscuro y brillo
    vec2 uv = vUv; float lsh = 0.0;
    if (uLens > 0.5) {
      vec4 L = texture2D(tLens, vUv);
      uv = clamp(vUv + (L.rg - uLensB), 0.002, 0.998); lsh = L.b - uLensB; amt *= 1.0 - min(L.a * 1.5, 1.0);
    }
    vec3 c = vec3(0.0);
    for (int i = 0; i < TAPS; i++) c += texture2D(tMap, uv - d * amt * 0.13 * (float(i) + n) / float(TAPS)).rgb;
    c /= float(TAPS);
    #ifdef CA
      c.r = mix(c.r, texture2D(tMap, uv - d * uCA).r, 0.85); c.b = mix(c.b, texture2D(tMap, uv + d * uCA).b, 0.85);
    #endif
    c = c * (1.0 + min(lsh, 0.0)) + max(lsh, 0.0) * uLensLum;
    #if STYLE == 1
      // arcade: imagen más nítida (máscara de enfoque con los cuatro vecinos)
      vec3 nb = (texture2D(tMap, uv + vec2(uTexel.x, 0.0)).rgb + texture2D(tMap, uv - vec2(uTexel.x, 0.0)).rgb + texture2D(tMap, uv + vec2(0.0, uTexel.y)).rgb + texture2D(tMap, uv - vec2(0.0, uTexel.y)).rgb) * 0.25;
      c = max(c + (c - nb) * 0.7 * (1.0 - min(amt * 6.0, 1.0)), 0.0);
    #endif
    #if STYLE == 2
      // cómic: el color se aplana con sus vecinos (fuera el grano de las texturas) y los bordes se entintan
      vec2 e = uTexel * 1.5;
      c = c * 0.4 + (texture2D(tMap, uv + e).rgb + texture2D(tMap, uv - e).rgb + texture2D(tMap, uv + vec2(e.x, -e.y)).rgb + texture2D(tMap, uv + vec2(-e.x, e.y)).rgb) * 0.15;
      float l00 = lumT(uv - e), l20 = lumT(uv + vec2(e.x, -e.y)), l02 = lumT(uv + vec2(-e.x, e.y)), l22 = lumT(uv + e);
      float l10 = lumT(uv - vec2(0.0, e.y)), l12 = lumT(uv + vec2(0.0, e.y)), l01 = lumT(uv - vec2(e.x, 0.0)), l21 = lumT(uv + vec2(e.x, 0.0));
      float ink = smoothstep(0.19, 0.37, length(vec2(l20 + 2.0 * l21 + l22 - l00 - 2.0 * l01 - l02, l02 + 2.0 * l12 + l22 - l00 - 2.0 * l10 - l20)));
    #endif
    vec3 bl = texture2D(tB0, uv).rgb * 0.55 + texture2D(tB1, uv).rgb * 0.45;
    #if STYLE == 3
      // neón: el resplandor se estira en horizontal, como en una lente anamórfica
      bl = bl * 0.6 + (texture2D(tB1, uv + vec2(0.05, 0.0)).rgb + texture2D(tB1, uv - vec2(0.05, 0.0)).rgb) * 0.26 + (texture2D(tB1, uv + vec2(0.11, 0.0)).rgb + texture2D(tB1, uv - vec2(0.11, 0.0)).rgb) * 0.12;
      bl = bl / (1.0 + 0.35 * max(bl.r, max(bl.g, bl.b)));      // en escenas muy claras (nieve) el halo no debe quemar la imagen
    #endif
    c += bl * uBloom;
    c = aces(c);
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, uSat);
    c = (c - 0.5) * uCon + 0.5;
    c *= mix(uLo, uHi, smoothstep(0.1, 0.9, l));
    #if STYLE == 2
      // tres tonos por color (sombra, medio, luz) con el corte suavizado, y la tinta encima
      float v = max(c.r, max(c.g, c.b)), q = v * 3.0, f = fract(q);
      c *= ((floor(q) + smoothstep(0.38, 0.62, f)) / 3.0 * 0.86 + 0.14) / max(v, 0.001);
      c = mix(c, vec3(0.05, 0.05, 0.09), ink * 0.92);
    #endif
    #if STYLE == 3
      // neón: los medios tonos tiran a magenta
      c += vec3(0.05, -0.015, 0.07) * (1.0 - abs(l * 2.0 - 1.0));
    #endif
    c = c * (1.0 - uLift) + uLift;
    c *= 1.0 - uVig * smoothstep(0.18, 1.25, dot(da, da) * 1.7);
    c += (n - 0.5) * uGrain;
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }`;

export class Post {
  constructor(renderer, look = LOOK, style = 0) {
    if (STYLES[style] && STYLES[style].look) look = { ...look, ...STYLES[style].look };
    this.renderer = renderer; this.look = look;
    const hdr = renderer.capabilities.isWebGL2 !== false && (renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'));
    const type = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const rt = (samples = 0, depthBuffer = false) => new THREE.WebGLRenderTarget(4, 4, { type, samples, depthBuffer, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.main = rt(4, true); this.a0 = rt(); this.b0 = rt(); this.a1 = rt(); this.b1 = rt();
    const mat = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
    this.pre = mat(PRE_FS, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: hdr ? look.thr : Math.min(look.thr, 0.8) } });
    this.blur = mat(BLUR_FS, { tMap: { value: null }, uDir: { value: new THREE.Vector2() } });
    const def = { TAPS: look.taps, STYLE: STYLES[style] ? style : 0 }; if (look.ca) def.CA = 1;
    this.out = mat(OUT_FS, {
      tMap: { value: this.main.texture }, tB0: { value: this.b0.texture }, tB1: { value: this.b1.texture },
      uTexel: { value: new THREE.Vector2() }, uCar: { value: new THREE.Vector2(0.5, 0.3) }, uLo: { value: new THREE.Vector3(...look.lo) }, uHi: { value: new THREE.Vector3(...look.hi) },
      uAspect: { value: 2 }, uBlur: { value: 0 }, uBloom: { value: look.bloom }, uExpo: { value: 1 }, uCon: { value: look.con }, uSat: { value: look.sat }, uLift: { value: look.lift },
      uVig: { value: look.vig }, uGrain: { value: look.grain }, uCA: { value: look.ca }, uTime: { value: 0 },
      tLens: { value: null }, uLens: { value: 0 }, uLensB: { value: 0 }, uLensLum: { value: 1 },
    }, def);
    this.hdr = hdr; this.bloomK = 1;      // bloomK: el clima (niebla, lluvia de noche) agranda el halo de las luces
    this.over = null;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pre); this.quad.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.v = new THREE.Vector3();
  }

  dispose() {
    for (const t of [this.main, this.a0, this.b0, this.a1, this.b1]) t.dispose();
    for (const m of [this.pre, this.blur, this.out]) m.dispose();
    this.quad.geometry.dispose();
  }

  resize() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()), w = s.x, h = s.y;
    this.main.setSize(w, h);
    const w4 = Math.max(2, w >> 2), h4 = Math.max(2, h >> 2), w8 = Math.max(2, w >> 3), h8 = Math.max(2, h >> 3);
    this.a0.setSize(w4, h4); this.b0.setSize(w4, h4); this.a1.setSize(w8, h8); this.b1.setSize(w8, h8);
    this.pre.uniforms.uTexel.value.set(1 / w, 1 / h); this.out.uniforms.uTexel.value.set(1 / w, 1 / h);
    this.out.uniforms.uAspect.value = w / h; this.size = [w4, h4, w8, h8];
  }

  // Mapa de agua sobre la lente (lo pinta weather.js) o null si no hay; bias: valor que significa «sin desvío»; lum: luz ambiente para los brillos
  setLens(tex, bias = 0, lum = 1) { const u = this.out.uniforms; u.tLens.value = tex; u.uLens.value = tex ? 1 : 0; u.uLensB.value = bias; u.uLensLum.value = lum; }

  // Capa que se dibuja tal cual encima de la imagen final (lo que hay pegado a la lente y tapa: barro, nieve, escarcha; la prepara
  // weather.js) o null. No pasa por el desenfoque de velocidad ni por el resplandor; solo se dibuja si está visible.
  setOverlay(obj) { this.over = obj || null; }

  _pass(mat, src, dst, dx = 0, dy = 0) {
    mat.uniforms.tMap.value = src; if (mat === this.blur) mat.uniforms.uDir.value.set(dx, dy);
    this.quad.material = mat; this.renderer.setRenderTarget(dst); this.renderer.render(this.quad, this.cam);
  }

  // speed: 0…1 sensación de velocidad; focus: posición del coche (en coordenadas de la escena) que no se desenfoca
  // Nieve: las luces dejan de tirar a cálido (la nieve se veía color arena) y pasan a un blanco algo frío. k: 0..1
  setCool(k) {
    const h = this.look.hi, c = SNOW_HI, v = this.out.uniforms.uHi.value;
    v.set(h[0] + (c[0] - h[0]) * k, h[1] + (c[1] - h[1]) * k, h[2] + (c[2] - h[2]) * k);
  }
  render(scene, camera, speed, focus, time) {
    const r = this.renderer, u = this.out.uniforms, [w4, h4, w8, h8] = this.size;
    r.setRenderTarget(this.main); r.render(scene, camera);
    this._pass(this.pre, this.main.texture, this.a0);
    this._pass(this.blur, this.a0.texture, this.b0, 1 / w4, 0); this._pass(this.blur, this.b0.texture, this.a0, 0, 1 / h4);
    this._pass(this.blur, this.a0.texture, this.b1, 1 / w8, 0); this._pass(this.blur, this.b1.texture, this.a1, 0, 1 / h8);
    this._pass(this.blur, this.a1.texture, this.b1, 1.6 / w8, 0); this._pass(this.blur, this.b1.texture, this.a1, 0, 1.6 / h8);
    u.tMap.value = this.main.texture; u.tB0.value = this.a0.texture; u.tB1.value = this.a1.texture;
    u.uBlur.value = this.look.blur * speed; u.uBloom.value = this.look.bloom * this.bloomK; u.uExpo.value = r.toneMappingExposure * this.look.expo; u.uTime.value = time % 10;
    if (focus) { const v = this.v.copy(focus).project(camera); u.uCar.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.56); }
    this.quad.material = this.out; r.setRenderTarget(null); r.render(this.quad, this.cam);
    if (this.over && this.over.visible) { const ac = r.autoClear; r.autoClear = false; r.render(this.over, this.cam); r.autoClear = ac; }
  }
}
