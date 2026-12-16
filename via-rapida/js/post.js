// Posprocesado «de cine»: la escena se dibuja en alto rango dinámico y después se le
// aplican resplandor de luces, destello anamórfico, desenfoque de velocidad, curva de tono
// de película, etalonaje, viñeta y grano. Los valores del aspecto están en LOOK.
//
// Desde la 0.19.0 el aspecto se adapta a la escena (setScene): de día la imagen va limpia y con
// color (poco grano, poca viñeta, casi sin aberración) y de noche recupera el carácter de película;
// el tinte cálido de las luces sólo se aplica donde la luz es cálida (atardecer, farolas), es neutro
// a pleno día y frío sobre nieve y hielo. El rasgo propio es el destello horizontal de cada luz.
import * as THREE from '../vendor/three.min.js';

export const LOOK = {
  bloom: 0.75, thr: 0.78,          // resplandor: intensidad y brillo a partir del cual aparece
  blur: 0.4, taps: 10,             // desenfoque radial a máxima velocidad y lecturas que usa
  expo: 1.06, con: 1.12,
  // lo que cambia con la luz de la escena: [a pleno día, de noche]
  sat: [1.06, 0.94], lift: [0.008, 0.022], vig: [0.24, 0.5], grain: [0.012, 0.035], ca: [0.00025, 0.001],
  streak: [1.5, 1.8],              // destello anamórfico (el resplandor estirado en horizontal)
  // tinte de sombras y de luces según la luz: neutra (día despejado, nublado), cálida (atardecer, farolas) o fría (nieve, hielo)
  lo: { neutral: [0.96, 1.0, 1.05], warm: [0.9, 1.0, 1.1] },
  hi: { neutral: [1.02, 1.0, 0.975], warm: [1.1, 1.0, 0.86], cool: [0.98, 1.0, 1.05] },
};

const mix2 = (p, k) => p[0] + (p[1] - p[0]) * k;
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
  varying vec2 vUv; uniform sampler2D tMap, tB0, tB1, tSt, tLens;
  uniform vec2 uTexel, uCar; uniform vec3 uLo, uHi;
  uniform float uLens, uLensB, uLensLum;
  uniform float uAspect, uBlur, uBloom, uStreak, uExpo, uCon, uSat, uLift, uVig, uGrain, uCA, uTime;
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
    // agua sobre la lente: cada gota refracta (invierte y encoge) la imagen que tiene detrás; rg = desvío, b = borde oscuro y brillo
    vec2 uv = vUv; float lsh = 0.0;
    if (uLens > 0.5) {
      vec4 L = texture2D(tLens, vUv);
      uv = clamp(vUv + (L.rg - uLensB), 0.002, 0.998); lsh = L.b - uLensB; amt *= 1.0 - min(L.a * 1.5, 1.0);
    }
    vec3 c = vec3(0.0);
    for (int i = 0; i < TAPS; i++) c += texture2D(tMap, uv - d * amt * 0.13 * (float(i) + n) / float(TAPS)).rgb;
    c /= float(TAPS);
    // aberración cromática: se suma sólo el desplazamiento del rojo y del azul, así no deshace el desenfoque de velocidad
    // (antes sustituía esos dos canales por la imagen nítida y, a alta velocidad, todo borde quedaba con franjas de color)
    vec3 s0 = texture2D(tMap, uv).rgb;
    c.r += (texture2D(tMap, uv - d * uCA).r - s0.r) * 0.85; c.b += (texture2D(tMap, uv + d * uCA).b - s0.b) * 0.85;
    c = c * (1.0 + min(lsh, 0.0)) + max(lsh, 0.0) * uLensLum;
    vec3 bw = texture2D(tB1, uv).rgb;
    c += (texture2D(tB0, uv).rgb * 0.55 + bw * 0.45) * uBloom;
    // destello anamórfico: cada luz deja una raya horizontal de su color. Se le resta el resplandor ancho para que sólo
    // quede en las luces puntuales (faros, pilotos, farolas, el sol) y no vele el cielo ni la nieve
    vec3 st = max(texture2D(tSt, uv).rgb - bw * 0.7, 0.0);
    c += st / (1.0 + max(st.r, max(st.g, st.b)) * 5.0) * uStreak;      // las luces muy fuertes no dejan una barra blanca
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
  constructor(renderer, look = LOOK) {
    this.renderer = renderer; this.look = look;
    const hdr = renderer.capabilities.isWebGL2 !== false && (renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'));
    const type = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const rt = (samples = 0, depthBuffer = false) => new THREE.WebGLRenderTarget(4, 4, { type, samples, depthBuffer, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.main = rt(4, true); this.a0 = rt(); this.b0 = rt(); this.a1 = rt(); this.b1 = rt(); this.s0 = rt(); this.s1 = rt();
    const mat = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
    this.pre = mat(PRE_FS, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: hdr ? look.thr : Math.min(look.thr, 0.8) } });
    this.blur = mat(BLUR_FS, { tMap: { value: null }, uDir: { value: new THREE.Vector2() } });
    const def = { TAPS: look.taps };
    this.out = mat(OUT_FS, {
      tMap: { value: this.main.texture }, tB0: { value: this.b0.texture }, tB1: { value: this.b1.texture }, tSt: { value: this.s0.texture },
      uTexel: { value: new THREE.Vector2() }, uCar: { value: new THREE.Vector2(0.5, 0.3) }, uLo: { value: new THREE.Vector3(...look.lo.neutral) }, uHi: { value: new THREE.Vector3(...look.hi.neutral) },
      uAspect: { value: 2 }, uBlur: { value: 0 }, uBloom: { value: look.bloom }, uStreak: { value: 0 }, uExpo: { value: 1 }, uCon: { value: look.con }, uSat: { value: look.sat[0] }, uLift: { value: look.lift[0] },
      uVig: { value: look.vig[0] }, uGrain: { value: look.grain[0] }, uCA: { value: look.ca[0] }, uTime: { value: 0 },
      tLens: { value: null }, uLens: { value: 0 }, uLensB: { value: 0 }, uLensLum: { value: 1 },
    }, def);
    this.hdr = hdr; this.streak = look.streak[0]; this.bloomK = 1;      // bloomK: el clima (niebla, lluvia de noche) agranda el halo de las luces
    this.over = null;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pre); this.quad.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.v = new THREE.Vector3();
  }

  dispose() {
    for (const t of [this.main, this.a0, this.b0, this.a1, this.b1, this.s0, this.s1]) t.dispose();
    for (const m of [this.pre, this.blur, this.out]) m.dispose();
    this.quad.geometry.dispose();
  }

  resize() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()), w = s.x, h = s.y;
    this.main.setSize(w, h);
    const w4 = Math.max(2, w >> 2), h4 = Math.max(2, h >> 2), w8 = Math.max(2, w >> 3), h8 = Math.max(2, h >> 3);
    this.a0.setSize(w4, h4); this.b0.setSize(w4, h4); this.a1.setSize(w8, h8); this.b1.setSize(w8, h8); this.s0.setSize(w8, h8); this.s1.setSize(w8, h8);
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

  // La luz de la escena, cada fotograma. day: 1 a pleno día … 0 de noche o en túnel · warm: 0 luz neutra … 1 cálida
  // (atardecer, farolas) · cool: 0 … 1 nieve o hielo (las luces pasan a un blanco algo frío: la nieve no debe verse color arena)
  setScene(day, warm, cool) {
    const L = this.look, u = this.out.uniforms, n = 1 - day;
    u.uSat.value = mix2(L.sat, n); u.uLift.value = mix2(L.lift, n); u.uVig.value = mix2(L.vig, n); u.uGrain.value = mix2(L.grain, n); u.uCA.value = mix2(L.ca, n);
    this.streak = mix2(L.streak, n);
    const lo = u.uLo.value, hi = u.uHi.value, hn = L.hi.neutral, hw = L.hi.warm, hc = L.hi.cool, ln = L.lo.neutral, lw = L.lo.warm, w = warm * (1 - cool);
    for (let i = 0; i < 3; i++) {
      lo.setComponent(i, ln[i] + (lw[i] - ln[i]) * w);
      hi.setComponent(i, (hn[i] + (hw[i] - hn[i]) * w) * (1 - cool) + hc[i] * cool);
    }
  }
  // speed: 0…1 sensación de velocidad; focus: posición del coche (en coordenadas de la escena) que no se desenfoca
  render(scene, camera, speed, focus, time) {
    const r = this.renderer, u = this.out.uniforms, [w4, h4, w8, h8] = this.size;
    r.setRenderTarget(this.main); r.render(scene, camera);
    this._pass(this.pre, this.main.texture, this.a0);
    this._pass(this.blur, this.a0.texture, this.b0, 1 / w4, 0); this._pass(this.blur, this.b0.texture, this.a0, 0, 1 / h4);
    this._pass(this.blur, this.a0.texture, this.b1, 1 / w8, 0); this._pass(this.blur, this.b1.texture, this.a1, 0, 1 / h8);
    this._pass(this.blur, this.a1.texture, this.b1, 1.6 / w8, 0); this._pass(this.blur, this.b1.texture, this.a1, 0, 1.6 / h8);
    // destello anamórfico: el resplandor fino, estirado sólo en horizontal (cinco pasadas cada vez más largas, a 1/8 de
    // resolución; cada una dobla más o menos la anterior para que la raya salga continua y no a trozos)
    this._pass(this.blur, this.a0.texture, this.s0, 0.6 / w8, 0); this._pass(this.blur, this.s0.texture, this.s1, 1.4 / w8, 0);
    this._pass(this.blur, this.s1.texture, this.s0, 3.2 / w8, 0); this._pass(this.blur, this.s0.texture, this.s1, 7 / w8, 0);
    this._pass(this.blur, this.s1.texture, this.s0, 12 / w8, 0);
    u.tMap.value = this.main.texture; u.tB0.value = this.a0.texture; u.tB1.value = this.a1.texture;
    u.uBlur.value = this.look.blur * speed; u.uBloom.value = this.look.bloom * this.bloomK; u.uStreak.value = this.streak; u.tSt.value = this.s0.texture; u.uExpo.value = r.toneMappingExposure * this.look.expo; u.uTime.value = time % 10;
    if (focus) { const v = this.v.copy(focus).project(camera); u.uCar.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.56); }
    this.quad.material = this.out; r.setRenderTarget(null); r.render(this.quad, this.cam);
    if (this.over && this.over.visible) { const ac = r.autoClear; r.autoClear = false; r.render(this.over, this.cam); r.autoClear = ac; }
  }
}
