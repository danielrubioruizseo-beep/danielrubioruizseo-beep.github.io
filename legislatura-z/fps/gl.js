'use strict';
/* LEGISLATURA Z 3D · motor de render (WebGL2): mundo en rejilla, mapa de luces, cielo, calcomanías y sprites */

const TEXR = (navigator.deviceMemory && navigator.deviceMemory < 4) ? 256 : 512; // lado de las texturas del mundo
const SPRR = 384;   // lado de las capas de sprites
const LMR = 4;      // texels de luz por celda
const FLOOR_H = 1.3; // alto de una planta (una repetición vertical de textura)

const R3 = (() => {
  let gl = null, cvs = null, PW = null, PS = null, PK = null;
  let texWorld = null, texSpr = null, texLmA = null, texLmL = null, texSky = null;
  let vaoW = null, bufW = null, nW = 0, vaoD = null, bufD = null, vaoS = null, bufS = null, vaoK = null, bufK = null, nK = 0, kHead = 0;
  const KMAX = 900, SMAX = 2600;
  const sData = new Float32Array(SMAX * 60), dData = new Float32Array(48 * 108), kTmp = new Float32Array(60);
  const dl4 = new Float32Array(16), dc3 = new Float32Array(12), vp = new Float32Array(16);
  let M = null, lmA = null, lmL = null, lmW = 0, lmH = 0;

  const VS_W = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aT; layout(location=2) in vec3 aN;
uniform mat4 uVP; uniform vec2 uLmS;
out vec3 vT; out vec3 vN; out vec3 vP; out vec2 vL;
void main(){ vT=aT; vN=aN; vP=aP; vL=(aP.xz+aN.xz*.3)*uLmS; gl_Position=uVP*vec4(aP,1.); }`;
  const FS_W = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uTex; uniform sampler2D uLmA; uniform sampler2D uLmL;
uniform vec3 uCam; uniform vec3 uFog; uniform float uFogD; uniform vec3 uSun; uniform vec4 uDl[4]; uniform vec3 uDc[4];
in vec3 vT; in vec3 vN; in vec3 vP; in vec2 vL; out vec4 o;
void main(){
  vec4 t=texture(uTex,vT);
  vec3 amb=texture(uLmA,vL).rgb*2., loc=texture(uLmL,vL).rgb*2.;
  float hf=1./(1.+max(0.,vP.y-1.)*.8);
  float face=.86+.16*dot(vN,uSun)+.08*vN.y;
  vec3 L=amb*face+loc*hf;
  for(int i=0;i<4;i++){ vec3 d=uDl[i].xyz-vP; float r=uDl[i].w; float a=max(0.,1.-dot(d,d)/(r*r)); a*=a; L+=uDc[i]*a*max(.35,dot(vN,normalize(d+vec3(0.,.0001,0.)))); }
  float em=1.-t.a;
  vec3 c=t.rgb*L+t.rgb*em*1.45;
  float dist=length(vP-uCam);
  float f=1.-exp(-dist*uFogD*(1.-em*.55));
  c=mix(c,uFog,f);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
  o=vec4(c,1.);
}`;
  const VS_S = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aT; layout(location=2) in vec4 aC;
uniform mat4 uVP; uniform vec3 uCam;
out vec3 vT; out vec4 vC; out float vD;
void main(){ vT=aT; vC=aC; vD=length(aP-uCam); gl_Position=uVP*vec4(aP,1.); }`;
  const FS_S = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uSpr; uniform vec3 uFog; uniform float uFogD;
in vec3 vT; in vec4 vC; in float vD; out vec4 o;
void main(){
  vec4 t=texture(uSpr,vT);
  bool add=vC.a>1.5; float al=add?vC.a-2.:vC.a;
  float a=t.a*al; if(a<.004) discard;
  vec3 c=t.rgb*vC.rgb*al;
  float f=1.-exp(-vD*uFogD);
  o=add?vec4(c*(1.-f*.7),0.):vec4(mix(c,uFog*a,f),a);
}`;
  const VS_K = `#version 300 es
out vec2 vQ;
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.; vQ=p; gl_Position=vec4(p,1.,1.); }`;
  const FS_K = `#version 300 es
precision highp float;
uniform sampler2D uSky; uniform vec4 uV;
in vec2 vQ; out vec4 o;
void main(){
  float x=vQ.x*uV.y, y=vQ.y*uV.z+uV.w;
  float az=uV.x+atan(x,1.), el=atan(y,sqrt(1.+x*x));
  o=vec4(texture(uSky,vec2(az/6.2831853,1.-(el+.12)/1.25)).rgb,1.);
}`;

  function prog(vs, fs, names) {
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('programa: ' + gl.getProgramInfoLog(p));
    const o = { p }; for (const n of names) o[n] = gl.getUniformLocation(p, n); return o;
  }
  function vao(buf, sizes) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const stride = sizes.reduce((a, b) => a + b, 0) * 4; let off = 0;
    sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, stride, off); off += s * 4; });
    gl.bindVertexArray(null); return v;
  }

  function init(canvas) {
    cvs = canvas;
    gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    PW = prog(VS_W, FS_W, ['uVP', 'uLmS', 'uTex', 'uLmA', 'uLmL', 'uCam', 'uFog', 'uFogD', 'uSun', 'uDl', 'uDc']);
    PS = prog(VS_S, FS_S, ['uVP', 'uCam', 'uSpr', 'uFog', 'uFogD']);
    PK = prog(VS_K, FS_K, ['uSky', 'uV']);
    bufW = gl.createBuffer(); vaoW = vao(bufW, [3, 3, 3]);
    bufD = gl.createBuffer(); vaoD = vao(bufD, [3, 3, 3]); gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.bufferData(gl.ARRAY_BUFFER, dData.byteLength, gl.DYNAMIC_DRAW);
    bufS = gl.createBuffer(); vaoS = vao(bufS, [3, 3, 4]); gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.bufferData(gl.ARRAY_BUFFER, sData.byteLength, gl.DYNAMIC_DRAW);
    bufK = gl.createBuffer(); vaoK = vao(bufK, [3, 3, 4]); gl.bindBuffer(gl.ARRAY_BUFFER, bufK); gl.bufferData(gl.ARRAY_BUFFER, KMAX * 240, gl.DYNAMIC_DRAW);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    return true;
  }

  function texArray(n, size, wrap) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(size)) + 1, gl.RGBA8, size, size, Math.max(1, n));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, wrap);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }
  /* texturas del mundo: lista de Uint8Array RGBA (alfa = 1 − emisión) */
  function loadWorld(list) {
    if (texWorld) gl.deleteTexture(texWorld);
    texWorld = texArray(list.length, TEXR, gl.REPEAT);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    list.forEach((d, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TEXR, TEXR, 1, gl.RGBA, gl.UNSIGNED_BYTE, d));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }
  /* capas de sprites: lista de lienzos SPRR×SPRR */
  function loadSprites(list) {
    if (texSpr) gl.deleteTexture(texSpr);
    texSpr = texArray(list.length, SPRR, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    list.forEach((c, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, SPRR, SPRR, 1, gl.RGBA, gl.UNSIGNED_BYTE, c));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  function loadSky(c) {
    if (texSky) gl.deleteTexture(texSky);
    texSky = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texSky);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /* ---------- malla estática ---------- */
  function buildWorld() {
    const w = M.w, h = M.h, V = [];
    const v = (x, y, z, tu, tv, l, nx, ny, nz) => { V.push(x, y, z, tu, tv, l, nx, ny, nz); };
    const quad = (a, b, c, d, l, n) => { // a,b,c,d = [x,y,z,u,v]
      v(a[0], a[1], a[2], a[3], a[4], l, n[0], n[1], n[2]); v(b[0], b[1], b[2], b[3], b[4], l, n[0], n[1], n[2]); v(c[0], c[1], c[2], c[3], c[4], l, n[0], n[1], n[2]);
      v(a[0], a[1], a[2], a[3], a[4], l, n[0], n[1], n[2]); v(c[0], c[1], c[2], c[3], c[4], l, n[0], n[1], n[2]); v(d[0], d[1], d[2], d[3], d[4], l, n[0], n[1], n[2]);
    };
    // pared vertical entre (xa,za) y (xb,zb), de y0 a y1, partida por plantas; u0 = coordenada a lo largo del muro
    const wall = (xa, za, xb, zb, y0, y1, t, up, n, ua, ub) => {
      for (let k = Math.floor(y0 / FLOOR_H + 1e-4); k * FLOOR_H < y1 - 1e-4; k++) {
        const a = Math.max(y0, k * FLOOR_H), b = Math.min(y1, (k + 1) * FLOOR_H), l = k === 0 || up < 0 ? t : up;
        const va = 1 - (a - k * FLOOR_H) / FLOOR_H, vb = 1 - (b - k * FLOOR_H) / FLOOR_H;
        quad([xa, a, za, ua, va], [xb, a, zb, ub, va], [xb, b, zb, ub, vb], [xa, b, za, ua, vb], l, n);
      }
    };
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
      const i = z * w + x; if (M.solid[i]) continue;
      const C = M.cell[i], rf = M.rep[C.f] || 1;
      quad([x, 0, z, x / rf, z / rf], [x + 1, 0, z, (x + 1) / rf, z / rf], [x + 1, 0, z + 1, (x + 1) / rf, (z + 1) / rf], [x, 0, z + 1, x / rf, (z + 1) / rf], C.f, [0, 1, 0]);
      if (C.c >= 0) { const rc = M.rep[C.c] || 1; quad([x, C.h, z, x / rc, z / rc], [x + 1, C.h, z, (x + 1) / rc, z / rc], [x + 1, C.h, z + 1, (x + 1) / rc, (z + 1) / rc], [x, C.h, z + 1, x / rc, (z + 1) / rc], C.c, [0, -1, 0]); }
      for (const [dx, dz] of DIRS) {
        const nx = x + dx, nz = z + dz, out = nx < 0 || nz < 0 || nx >= w || nz >= h, j = nz * w + nx;
        // extremos de la arista compartida, vistos desde dentro de la celda
        let xa, za, xb, zb, ua, ub;
        if (dx === 1) { xa = x + 1; za = z; xb = x + 1; zb = z + 1; ua = z; ub = z + 1; }
        else if (dx === -1) { xa = x; za = z + 1; xb = x; zb = z; ua = -z - 1; ub = -z; }
        else if (dz === 1) { xa = x + 1; za = z + 1; xb = x; zb = z + 1; ua = -x - 1; ub = -x; }
        else { xa = x; za = z; xb = x + 1; zb = z; ua = x; ub = x + 1; }
        const n = [-dx, 0, -dz];
        if (out || M.solid[j]) {
          const S = out ? M.facade : M.wt[j];
          const own = !S.force && C.wall >= 0, t = own ? C.wall : S.t, up = own ? C.up : S.up;
          wall(xa, za, xb, zb, 0, C.out ? S.h : C.h, t, up, n, ua, ub);
        } else {
          const B = M.cell[j]; let F = M.facade;
          if (C.out && B.name === '#door') for (const [ex, ez] of DIRS) { const k = (nz + ez) * w + nx + ex; if (M.solid[k]) { F = M.wt[k]; break; } } // dintel con la fachada contigua
          const ha = C.out ? F.h : C.h, hb = B.out ? M.facade.h : B.h;
          if (ha > hb + 1e-3) { const t = C.out ? F.t : (C.wall >= 0 ? C.wall : F.t), up = C.out ? F.up : C.up; wall(xa, za, xb, zb, hb, ha, t, up, n, ua, ub); }
        }
      }
    }
    // pilares y cajas: prismas dentro de celdas abiertas
    for (const b of M.boxes) {
      const { x0, z0, x1, z1, y0, y1, t } = b, top = b.top === undefined ? t : b.top;
      wall(x1, z0, x1, z1, y0, y1, t, t, [1, 0, 0], z0, z1); wall(x0, z1, x0, z0, y0, y1, t, t, [-1, 0, 0], -z1, -z0);
      wall(x0, z1, x1, z1, y0, y1, t, t, [0, 0, 1], x0, x1); wall(x1, z0, x0, z0, y0, y1, t, t, [0, 0, -1], -x1, -x0);
      if (y1 < 1.2) quad([x0, y1, z0, x0, z0], [x1, y1, z0, x1, z0], [x1, y1, z1, x1, z1], [x0, y1, z1, x0, z1], top, [0, 1, 0]);
    }
    const arr = new Float32Array(V); nW = arr.length / 9;
    gl.bindBuffer(gl.ARRAY_BUFFER, bufW); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
  }

  /* ---------- mapa de luces ---------- */
  function bake() {
    const w = M.w, h = M.h, W = lmW = w * LMR, H = lmH = h * LMR, A = lmA = new Float32Array(W * H * 3), L = lmL = new Float32Array(W * H * 3);
    const blockAt = (cx, cz) => cx < 0 || cz < 0 || cx >= w || cz >= h || M.solid[cz * w + cx] || M.door[cz * w + cx];
    const los = (x0, z0, x1, z1) => { // sin celdas que tapen entre los dos puntos (los extremos no cuentan)
      const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz), n = Math.ceil(d * 5), c0 = Math.floor(x0) + Math.floor(z0) * w, c1 = Math.floor(x1) + Math.floor(z1) * w;
      for (let k = 1; k < n; k++) { const x = x0 + dx * k / n, z = z0 + dz * k / n, cx = Math.floor(x), cz = Math.floor(z), ci = cx + cz * w; if (ci !== c0 && ci !== c1 && blockAt(cx, cz)) return false; }
      return true;
    };
    const openT = new Uint8Array(W * H);
    for (let tz = 0; tz < H; tz++) for (let tx = 0; tx < W; tx++) {
      const cx = tx >> 2, cz = tz >> 2, ci = cz * w + cx; if (M.solid[ci]) continue;
      const C = M.cell[ci], px = (tx + .5) / LMR, pz = (tz + .5) / LMR, o = (tz * W + tx) * 3; openT[tz * W + tx] = 1;
      // oclusión ambiental: cercanía a muros
      let near = 1;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue; const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h || M.solid[nz * w + nx]) { const ex = Math.max(nx - px, 0, px - nx - 1), ez = Math.max(nz - pz, 0, pz - nz - 1); near = Math.min(near, Math.hypot(ex, ez) / .55); }
      }
      const ao = .58 + .42 * Math.min(1, near);
      A[o] = C.amb[0] * ao; A[o + 1] = C.amb[1] * ao; A[o + 2] = C.amb[2] * ao;
      if (C.out && M.sun) { // sol o luna con sombras de los edificios
        let lit = 0;
        for (const j of [-.08, .08]) {
          const sx = M.sun.dx + j * M.sun.dz, sz = M.sun.dz - j * M.sun.dx; let ok = 1;
          for (let d = .3; d < 9; d += .3) { const qx = Math.floor(px + sx * d), qz = Math.floor(pz + sz * d); if (qx < 0 || qz < 0 || qx >= w || qz >= h) { if (M.facade.h > d * M.sun.tan) ok = 0; break; } const qi = qz * w + qx; if (M.solid[qi] && M.wt[qi].h > d * M.sun.tan) { ok = 0; break; } }
          lit += ok * .5;
        }
        L[o] += M.sun.c[0] * lit; L[o + 1] += M.sun.c[1] * lit; L[o + 2] += M.sun.c[2] * lit;
      }
    }
    for (const l of M.lights) {
      const r = l.r, x0 = Math.max(0, Math.floor((l.x - r) * LMR)), x1 = Math.min(W - 1, Math.ceil((l.x + r) * LMR)), z0 = Math.max(0, Math.floor((l.z - r) * LMR)), z1 = Math.min(H - 1, Math.ceil((l.z + r) * LMR));
      for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) {
        if (!openT[tz * W + tx]) continue;
        const px = (tx + .5) / LMR, pz = (tz + .5) / LMR, d = Math.hypot(px - l.x, pz - l.z); if (d > r) continue;
        let vis = 0; for (const [ox, oz] of [[0, 0], [.13, .09], [-.1, .13]]) if (los(px, pz, l.x + ox, l.z + oz)) vis += 1 / 3;
        if (!vis) continue;
        const d3 = Math.hypot(d, l.y), k = 1 - d / r, att = l.i * k * k / (1 + d3 * d3 * .3) * (.4 + .6 * l.y / d3) * vis, o = (tz * W + tx) * 3;
        L[o] += l.c[0] * att; L[o + 1] += l.c[1] * att; L[o + 2] += l.c[2] * att;
      }
    }
    // suavizado y relleno de los texels de muro con sus vecinos
    const pass = (S, fill) => {
      const T = new Float32Array(S);
      for (let tz = 0; tz < H; tz++) for (let tx = 0; tx < W; tx++) {
        const me = openT[tz * W + tx]; if (fill ? me : !me) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = tx + dx, z = tz + dz; if (x < 0 || z < 0 || x >= W || z >= H || !openT[z * W + x]) continue; const o = (z * W + x) * 3, wt = dx || dz ? 1 : 2; r += S[o] * wt; g += S[o + 1] * wt; b += S[o + 2] * wt; n += wt; }
        if (n) { const o = (tz * W + tx) * 3, k = fill ? .7 : 1; T[o] = r / n * k; T[o + 1] = g / n * k; T[o + 2] = b / n * k; }
      }
      S.set(T);
    };
    pass(L, false); pass(L, true); pass(A, true);
    const up = (S, old) => {
      const d = new Uint8Array(W * H * 4);
      for (let i = 0, n = W * H; i < n; i++) { d[i * 4] = Math.min(255, S[i * 3] * 127.5); d[i * 4 + 1] = Math.min(255, S[i * 3 + 1] * 127.5); d[i * 4 + 2] = Math.min(255, S[i * 3 + 2] * 127.5); d[i * 4 + 3] = 255; }
      if (old) gl.deleteTexture(old);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    texLmA = up(A, texLmA); texLmL = up(L, texLmL);
  }
  /* luz en un punto del suelo (para sprites): devuelve [r,g,b] */
  const _l = [0, 0, 0];
  function lightAt(x, z) {
    const tx = clamp(Math.floor(x * LMR), 0, lmW - 1), tz = clamp(Math.floor(z * LMR), 0, lmH - 1), o = (tz * lmW + tx) * 3;
    _l[0] = lmA[o] + lmL[o]; _l[1] = lmA[o + 1] + lmL[o + 1]; _l[2] = lmA[o + 2] + lmL[o + 2]; return _l;
  }

  function setMap(m) { M = m; buildWorld(); bake(); nK = 0; kHead = 0; }

  /* ---------- calcomanías (sangre en suelo y paredes) ---------- */
  function decal(P, f, col, a) { // P: 4 esquinas [x,y,z]
    const uv = [[f.u0, f.v1], [f.u1, f.v1], [f.u1, f.v0], [f.u0, f.v0]], idx = [0, 1, 2, 0, 2, 3];
    for (let k = 0; k < 6; k++) { const q = idx[k], o = k * 10; kTmp[o] = P[q][0]; kTmp[o + 1] = P[q][1]; kTmp[o + 2] = P[q][2]; kTmp[o + 3] = uv[q][0]; kTmp[o + 4] = uv[q][1]; kTmp[o + 5] = f.l; kTmp[o + 6] = col[0]; kTmp[o + 7] = col[1]; kTmp[o + 8] = col[2]; kTmp[o + 9] = a; }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufK); gl.bufferSubData(gl.ARRAY_BUFFER, kHead * 240, kTmp);
    kHead = (kHead + 1) % KMAX; nK = Math.min(KMAX, nK + 1);
  }
  function decalFloor(x, z, s, rot, f, a = 1) {
    const c = Math.cos(rot) * s, sn = Math.sin(rot) * s, l = lightAt(x, z), col = [Math.min(1.6, l[0]), Math.min(1.6, l[1]), Math.min(1.6, l[2])], y = .004 + (kHead % 7) * .0006;
    decal([[x - c + sn, y, z - sn - c], [x + c + sn, y, z + sn - c], [x + c - sn, y, z + sn + c], [x - c - sn, y, z - sn + c]], f, col, a);
  }
  function decalWall(x, y, z, nx, nz, s, f, a = 1) { // (x,z) sobre el muro, normal (nx,nz) hacia fuera
    const tx = -nz * s, tz = nx * s, ox = x + nx * (.006 + (kHead % 5) * .001), oz = z + nz * (.006 + (kHead % 5) * .001), l = lightAt(x + nx * .3, z + nz * .3), col = [Math.min(1.6, l[0]), Math.min(1.6, l[1]), Math.min(1.6, l[2])];
    const y0 = Math.max(.01, y - s), y1 = y + s;
    decal([[ox - tx, y0, oz - tz], [ox + tx, y0, oz + tz], [ox + tx, y1, oz + tz], [ox - tx, y1, oz - tz]], f, col, a);
  }

  /* ---------- fotograma ---------- */
  function resize(wCss, hCss, scale) {
    const W = Math.max(2, Math.round(wCss * scale)), H = Math.max(2, Math.round(hCss * scale));
    if (cvs.width !== W || cvs.height !== H) { cvs.width = W; cvs.height = H; }
  }
  function matVP(cam, asp) {
    const ca = Math.cos(cam.a), sa = Math.sin(cam.a), cp = Math.cos(cam.p || 0), sp = Math.sin(cam.p || 0);
    const fx = ca * cp, fy = sp, fz = sa * cp, rx = -sa, rz = ca, ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy; // u = r × f
    const t = 1 / Math.tan(cam.fov / 2), n = .04, f = 70, A = (f + n) / (n - f), B = 2 * f * n / (n - f);
    const ex = -(rx * cam.x + rz * cam.z), ey = -(ux * cam.x + uy * cam.y + uz * cam.z), ez = fx * cam.x + fy * cam.y + fz * cam.z; // vista: x=r, y=u, z=−f
    // P·V en columnas
    vp[0] = t / asp * rx; vp[1] = t * ux; vp[2] = A * -fx; vp[3] = fx;
    vp[4] = 0; vp[5] = t * uy; vp[6] = A * -fy; vp[7] = fy;
    vp[8] = t / asp * rz; vp[9] = t * uz; vp[10] = A * -fz; vp[11] = fz;
    vp[12] = t / asp * ex; vp[13] = t * ey; vp[14] = A * ez + B; vp[15] = -ez;
    return vp;
  }

  function doorMesh() {
    let o = 0;
    const v = (x, y, z, tu, tv, l, nx, nz) => { dData[o++] = x; dData[o++] = y; dData[o++] = z; dData[o++] = tu; dData[o++] = tv; dData[o++] = l; dData[o++] = nx; dData[o++] = 0; dData[o++] = nz; };
    for (const d of M.doors) {
      if (d.open > .97 || o + 108 > dData.length) continue;
      const y0 = d.open * d.h, y1 = d.h, va = 1, vb = 1 - (y1 - y0) / d.h;
      for (const s of [-1, 1]) {
        const off = .5 + s * .045;
        let ax, az, bx, bz, nx, nz;
        if (d.ax === 'x') { ax = d.x + off; bx = ax; az = d.z; bz = d.z + 1; nx = s; nz = 0; } else { ax = d.x; bx = d.x + 1; az = d.z + off; bz = az; nx = 0; nz = s; }
        v(ax, y0, az, 0, va, d.t, nx, nz); v(bx, y0, bz, 1, va, d.t, nx, nz); v(bx, y1, bz, 1, vb, d.t, nx, nz);
        v(ax, y0, az, 0, va, d.t, nx, nz); v(bx, y1, bz, 1, vb, d.t, nx, nz); v(ax, y1, az, 0, vb, d.t, nx, nz);
      }
    }
    return o / 9;
  }

  /* sprites: {x,y,z,w,h,f,r,g,b,a,kind,rot,mir,add}; kind 0 = cartel vertical (x,y,z = centro de la base), 1 = plano en el suelo */
  function spriteMesh(list, cam) {
    const rx = -Math.sin(cam.a), rz = Math.cos(cam.a);
    for (const s of list) { const dx = s.x - cam.x, dz = s.z - cam.z; s.d = dx * dx + dz * dz + (s.kind === 1 ? .02 : 0) - (s.add ? .05 : 0); }
    list.sort((a, b) => b.d - a.d);
    let o = 0; const n = Math.min(list.length, SMAX);
    const put = (x, y, z, tu, tv, s, a) => { sData[o++] = x; sData[o++] = y; sData[o++] = z; sData[o++] = tu; sData[o++] = tv; sData[o++] = s.f.l; sData[o++] = s.r; sData[o++] = s.g; sData[o++] = s.b; sData[o++] = a; };
    for (let i = list.length - n; i < list.length; i++) {
      const s = list[i], f = s.f, a = (s.add ? 2 : 0) + clamp(s.a, 0, 1), u0 = s.mir ? f.u1 : f.u0, u1 = s.mir ? f.u0 : f.u1;
      if (s.kind === 1) {
        const c = Math.cos(s.rot || 0), sn = Math.sin(s.rot || 0), hw = s.w / 2, hh = s.h / 2;
        const X = (a2, b2) => s.x + a2 * c - b2 * sn, Z = (a2, b2) => s.z + a2 * sn + b2 * c;
        put(X(-hw, -hh), s.y, Z(-hw, -hh), u0, f.v1, s, a); put(X(hw, -hh), s.y, Z(hw, -hh), u1, f.v1, s, a); put(X(hw, hh), s.y, Z(hw, hh), u1, f.v0, s, a);
        put(X(-hw, -hh), s.y, Z(-hw, -hh), u0, f.v1, s, a); put(X(hw, hh), s.y, Z(hw, hh), u1, f.v0, s, a); put(X(-hw, hh), s.y, Z(-hw, hh), u0, f.v0, s, a);
      } else if (s.rot) {
        const c = Math.cos(s.rot), sn = Math.sin(s.rot), hw = s.w / 2, hh = s.h / 2, cy = s.y + hh;
        const P = (a2, b2) => [s.x + rx * (a2 * c - b2 * sn), cy + a2 * sn + b2 * c, s.z + rz * (a2 * c - b2 * sn)];
        const p0 = P(-hw, -hh), p1 = P(hw, -hh), p2 = P(hw, hh), p3 = P(-hw, hh);
        put(p0[0], p0[1], p0[2], u0, f.v1, s, a); put(p1[0], p1[1], p1[2], u1, f.v1, s, a); put(p2[0], p2[1], p2[2], u1, f.v0, s, a);
        put(p0[0], p0[1], p0[2], u0, f.v1, s, a); put(p2[0], p2[1], p2[2], u1, f.v0, s, a); put(p3[0], p3[1], p3[2], u0, f.v0, s, a);
      } else {
        const hw = s.w / 2, xl = s.x - rx * hw, zl = s.z - rz * hw, xr = s.x + rx * hw, zr = s.z + rz * hw, y1 = s.y + s.h;
        put(xl, s.y, zl, u0, f.v1, s, a); put(xr, s.y, zr, u1, f.v1, s, a); put(xr, y1, zr, u1, f.v0, s, a);
        put(xl, s.y, zl, u0, f.v1, s, a); put(xr, y1, zr, u1, f.v0, s, a); put(xl, y1, zl, u0, f.v0, s, a);
      }
    }
    return o / 10;
  }

  function frame(cam, env, sprites, lights) {
    const W = cvs.width, H = cvs.height, asp = W / H;
    gl.viewport(0, 0, W, H);
    const th = Math.tan(cam.fov / 2);
    // cielo
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false);
    gl.useProgram(PK.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texSky); gl.uniform1i(PK.uSky, 0);
    gl.uniform4f(PK.uV, cam.a, asp * th, th, Math.tan(cam.p || 0)); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // mundo
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    matVP(cam, asp);
    gl.useProgram(PW.p); gl.uniformMatrix4fv(PW.uVP, false, vp); gl.uniform2f(PW.uLmS, 1 / M.w, 1 / M.h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texWorld); gl.uniform1i(PW.uTex, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texLmA); gl.uniform1i(PW.uLmA, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texLmL); gl.uniform1i(PW.uLmL, 2);
    gl.uniform3f(PW.uCam, cam.x, cam.y, cam.z); gl.uniform3fv(PW.uFog, env.fog); gl.uniform1f(PW.uFogD, env.fogD);
    gl.uniform3f(PW.uSun, M.sun ? M.sun.dx : 0, 0, M.sun ? M.sun.dz : 0);
    for (let i = 0; i < 4; i++) { const l = lights[i]; dl4[i * 4] = l ? l.x : 0; dl4[i * 4 + 1] = l ? l.y : 0; dl4[i * 4 + 2] = l ? l.z : 0; dl4[i * 4 + 3] = l ? l.r : .001; dc3[i * 3] = l ? l.c[0] : 0; dc3[i * 3 + 1] = l ? l.c[1] : 0; dc3[i * 3 + 2] = l ? l.c[2] : 0; }
    gl.uniform4fv(PW.uDl, dl4); gl.uniform3fv(PW.uDc, dc3);
    gl.bindVertexArray(vaoW); gl.drawArrays(gl.TRIANGLES, 0, nW);
    const nd = doorMesh();
    if (nd) { gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dData, 0, nd * 9); gl.bindVertexArray(vaoD); gl.drawArrays(gl.TRIANGLES, 0, nd); }
    // calcomanías y sprites
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.useProgram(PS.p); gl.uniformMatrix4fv(PS.uVP, false, vp); gl.uniform3f(PS.uCam, cam.x, cam.y, cam.z); gl.uniform3fv(PS.uFog, env.fog); gl.uniform1f(PS.uFogD, env.fogD);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texSpr); gl.uniform1i(PS.uSpr, 0);
    if (nK) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.bindVertexArray(vaoK); gl.drawArrays(gl.TRIANGLES, 0, nK * 6); gl.disable(gl.POLYGON_OFFSET_FILL); }
    const ns = spriteMesh(sprites, cam);
    if (ns) { gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sData, 0, ns * 10); gl.bindVertexArray(vaoS); gl.drawArrays(gl.TRIANGLES, 0, ns); }
    gl.bindVertexArray(null); gl.depthMask(true);
  }

  return { init, loadWorld, loadSprites, loadSky, setMap, lightAt, decalFloor, decalWall, resize, frame, get gl() { return gl; }, get tris() { return nW / 3; } };
})();
