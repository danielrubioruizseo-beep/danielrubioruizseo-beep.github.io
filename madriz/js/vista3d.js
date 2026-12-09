'use strict';
/* Vista 3D con cámara trasera: WebGL1 puro, sin dependencias, estética low-poly.
   Mundo 2D (x, y) -> 3D (x, altura, z = y). Lee todos los tamaños del mapa en tiempo de ejecución. */
(function () {
  var V = M.V3 = { ok: false, on: false };
  var glc = null, ovc = null, og = null, gl = null, W = 0, H = 0, dpr = 1, odpr = 1, lost = false;
  var pC = null, pT = null, pS = null, bufDynC = null, bufDynT = null, bufSky = null;
  var chunks = {}, texSpr = {}, frameN = 0, time = 0;
  (M.onMap = M.onMap || []).push(function () { if (gl) for (var k in chunks) freeChunk(k); chunks = {}; });
  var FOGC = [0.80, 0.87, 0.92], SKYT = [0.33, 0.60, 0.90], DRAW = 1180, LUZ = [1, 1, 1], nfL = 0;
  var DIA = [[0.80, 0.87, 0.92], [0.33, 0.60, 0.90], [1, 1, 1]], TARDE = [[0.95, 0.66, 0.50], [0.36, 0.34, 0.62], [1, 0.80, 0.66]], NOCHE = [[0.13, 0.13, 0.27], [0.03, 0.04, 0.12], [0.44, 0.48, 0.78]];
  function hora(nf) {   // de día a noche pasando por un atardecer naranja
    var a = nf < 0.5 ? DIA : TARDE, b = nf < 0.5 ? TARDE : NOCHE, t = nf < 0.5 ? nf * 2 : nf * 2 - 1, d = [FOGC, SKYT, LUZ], i, k;
    for (i = 0; i < 3; i++) for (k = 0; k < 3; k++) d[i][k] = a[i][k] + (b[i][k] - a[i][k]) * t; nfL = nf;
  }
  var cam = { x: 0, y: 60, z: 0, yaw: 0, dist: 110, init: false, fx: 1, fz: 0, rx: 0, rz: 1, tx: 0, tz: 0 };
  var VP = new Float32Array(16), PM = new Float32Array(16), VM = new Float32Array(16);
  var FC = 10, FT = 6;                       // floats por vértice (color / textura)
  var dynC = new Float32Array(FC * 54000), nC = 0, dynA = new Float32Array(FC * 12000), nA = 0, dynT = new Float32Array(FT * 6);

  /* ---------- utilidades ---------- */
  var colCache = {};
  function hex(s) {
    var c = colCache[s]; if (c) return c;
    c = [0.6, 0.6, 0.6];
    if (typeof s === 'string') {
      if (s.charAt(0) === '#') {
        var h = s.slice(1); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        var n = parseInt(h.slice(0, 6), 16); if (!isNaN(n)) c = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
      } else { var m = s.match(/[\d.]+/g); if (m && m.length >= 3) c = [m[0] / 255, m[1] / 255, m[2] / 255]; }
    }
    return (colCache[s] = c);
  }
  function persp(o, fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2); for (var i = 0; i < 16; i++) o[i] = 0;
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
  }
  function lookAt(o, ex, ey, ez, cx, cy, cz) {
    var zx = ex - cx, zy = ey - cy, zz = ez - cz, l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    var xx = zz, xy = 0, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;       // up(0,1,0) x z
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez); o[13] = -(yx * ex + yy * ey + yz * ez); o[14] = -(zx * ex + zy * ey + zz * ez); o[15] = 1;
  }
  function mul(o, a, b) {
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  var PRJ = { x: 0, y: 0, w: 0, ok: false };
  function project(x, y, z) {
    var cx = VP[0] * x + VP[4] * y + VP[8] * z + VP[12], cy = VP[1] * x + VP[5] * y + VP[9] * z + VP[13], cw = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
    PRJ.w = cw; PRJ.ok = cw > 0.5;
    if (PRJ.ok) { PRJ.x = (cx / cw * 0.5 + 0.5) * W; PRJ.y = (1 - (cy / cw * 0.5 + 0.5)) * H; }
    return PRJ;
  }
  function shadeN(nx, nz) { return 0.76 + 0.18 * (0.8 * nz - 0.5 * nx); }   // sol de tarde, desde el suroeste

  /* ---------- shaders ---------- */
  var VS_C = 'attribute vec3 a_pos;attribute vec4 a_col;attribute vec2 a_uv;attribute float a_flag;uniform mat4 u_vp;uniform vec3 u_eye;uniform vec2 u_fog;' +
    'varying vec4 v_col;varying vec2 v_uv;varying float v_flag;varying float v_fog;' +
    'void main(){gl_Position=u_vp*vec4(a_pos,1.0);v_col=a_col;v_uv=a_uv;v_flag=a_flag;v_fog=clamp((distance(a_pos,u_eye)-u_fog.x)/(u_fog.y-u_fog.x),0.0,1.0);}';
  var FS_C = 'precision mediump float;varying vec4 v_col;varying vec2 v_uv;varying float v_flag;varying float v_fog;uniform vec3 u_fogc;uniform vec3 u_luz;uniform float u_nf;' +
    'void main(){vec3 col=v_col.rgb;float a=v_col.a;float em=0.0;' +
    'if(v_flag>2.5){vec2 q=v_uv-0.5;float r=dot(q,q);if(r>0.25)discard;a*=1.0-smoothstep(0.08,0.25,r);}' +
    'else if(v_flag>0.5){vec2 c=vec2(v_uv.x/13.0,(v_uv.y-17.0)/16.0);vec2 f=fract(c);' +
    'float win=step(0.22,f.x)*step(f.x,0.78)*step(0.24,f.y)*step(f.y,0.8)*step(17.0,v_uv.y);' +
    'float rnd=fract(sin(dot(floor(c),vec2(12.9898,78.233)))*43758.5453);' +
    'float on=step(mix(0.88,0.5,u_nf),rnd);' +
    'vec3 wc=v_flag<1.5?mix(vec3(0.17,0.21,0.28),vec3(0.96,0.84,0.52),on*mix(0.55,1.0,u_nf)):mix(vec3(0.34,0.50,0.63)*(0.78+0.4*rnd),vec3(0.75,0.9,1.0),on*u_nf*0.8);' +
    'col=mix(col,wc,win*0.9);em=win*on*u_nf;' +
    'if(v_uv.y<15.0)col*=0.66+0.14*step(0.5,fract(v_uv.x/24.0));}' +
    'if(v_flag>2.5)em=1.0;' +
    'gl_FragColor=vec4(mix(col*mix(u_luz,vec3(1.0),em),u_fogc,v_fog),a);}';
  var VS_T = 'attribute vec3 a_pos;attribute vec2 a_uv;attribute float a_shade;uniform mat4 u_vp;uniform vec3 u_eye;uniform vec2 u_fog;' +
    'varying vec2 v_uv;varying float v_sh;varying float v_fog;' +
    'void main(){gl_Position=u_vp*vec4(a_pos,1.0);v_uv=a_uv;v_sh=a_shade;v_fog=clamp((distance(a_pos,u_eye)-u_fog.x)/(u_fog.y-u_fog.x),0.0,1.0);}';
  var FS_T = 'precision mediump float;varying vec2 v_uv;varying float v_sh;varying float v_fog;uniform sampler2D u_tex;uniform vec3 u_fogc;uniform vec3 u_luz;' +
    'void main(){vec4 c=texture2D(u_tex,v_uv);if(c.a<0.5)discard;gl_FragColor=vec4(mix(c.rgb*v_sh*u_luz,u_fogc,v_fog),1.0);}';
  var VS_S = 'attribute vec2 a_pos;varying float v_y;void main(){gl_Position=vec4(a_pos,0.999,1.0);v_y=a_pos.y;}';
  var FS_S = 'precision mediump float;varying float v_y;uniform float u_h;uniform vec3 u_top;uniform vec3 u_fogc;' +
    'void main(){float t=smoothstep(u_h,u_h+0.9,v_y);gl_FragColor=vec4(mix(u_fogc,u_top,t),1.0);}';
  function prog(vs, fs, attrs, unis) {
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var o = { p: p, u: {} }; unis.forEach(function (u) { o.u[u] = gl.getUniformLocation(p, u); }); return o;
  }
  function setup() {
    pC = prog(VS_C, FS_C, ['a_pos', 'a_col', 'a_uv', 'a_flag'], ['u_vp', 'u_eye', 'u_fog', 'u_fogc', 'u_luz', 'u_nf']);
    pT = prog(VS_T, FS_T, ['a_pos', 'a_uv', 'a_shade'], ['u_vp', 'u_eye', 'u_fog', 'u_fogc', 'u_luz', 'u_tex']);
    pS = prog(VS_S, FS_S, ['a_pos'], ['u_h', 'u_top', 'u_fogc']);
    bufDynC = gl.createBuffer(); bufDynT = gl.createBuffer(); bufSky = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufSky); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    nAttr = 0;
    gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    chunks = {}; texSpr = {};
  }
  var nAttr = 0;
  function attrs(n) { for (var i = 0; i < 4; i++) { if (i < n && i >= nAttr) gl.enableVertexAttribArray(i); else if (i >= n && i < nAttr) gl.disableVertexAttribArray(i); } nAttr = n; }
  function ptrC() { gl.vertexAttribPointer(0, 3, gl.FLOAT, false, FC * 4, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, FC * 4, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, FC * 4, 28); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, FC * 4, 36); }
  function ptrT() { gl.vertexAttribPointer(0, 3, gl.FLOAT, false, FT * 4, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, FT * 4, 12); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, FT * 4, 20); }

  /* ---------- geometría (arrays JS para mallas fijas, Float32Array para lo dinámico) ---------- */
  // cuadrilátero de color: a,b,c,d en orden; uv a(u0,v0) b(u1,v0) c(u1,v1) d(u0,v1)
  function cq(o, n, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, r, g, b, al, fl, u0, v0, u1, v1) {
    var i = n * FC;
    o[i] = ax; o[i + 1] = ay; o[i + 2] = az; o[i + 3] = r; o[i + 4] = g; o[i + 5] = b; o[i + 6] = al; o[i + 7] = u0; o[i + 8] = v0; o[i + 9] = fl; i += FC;
    o[i] = bx; o[i + 1] = by; o[i + 2] = bz; o[i + 3] = r; o[i + 4] = g; o[i + 5] = b; o[i + 6] = al; o[i + 7] = u1; o[i + 8] = v0; o[i + 9] = fl; i += FC;
    o[i] = cx; o[i + 1] = cy; o[i + 2] = cz; o[i + 3] = r; o[i + 4] = g; o[i + 5] = b; o[i + 6] = al; o[i + 7] = u1; o[i + 8] = v1; o[i + 9] = fl; i += FC;
    o[i] = ax; o[i + 1] = ay; o[i + 2] = az; o[i + 3] = r; o[i + 4] = g; o[i + 5] = b; o[i + 6] = al; o[i + 7] = u0; o[i + 8] = v0; o[i + 9] = fl; i += FC;
    o[i] = cx; o[i + 1] = cy; o[i + 2] = cz; o[i + 3] = r; o[i + 4] = g; o[i + 5] = b; o[i + 6] = al; o[i + 7] = u1; o[i + 8] = v1; o[i + 9] = fl; i += FC;
    o[i] = dx; o[i + 1] = dy; o[i + 2] = dz; o[i + 3] = r; o[i + 4] = g; o[i + 5] = b; o[i + 6] = al; o[i + 7] = u0; o[i + 8] = v1; o[i + 9] = fl;
    return n + 6;
  }
  function setAl(o, n, al) { o[(n - 5) * FC + 6] = al; o[(n - 2) * FC + 6] = al; o[(n - 4) * FC + 6] = al; o[(n - 1) * FC + 6] = al; } // c y d (arriba) con otra opacidad
  function tq(o, n, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0, v0, u1, v1, u2, v2, u3, v3, sh) {
    var i = n * FT;
    o[i] = ax; o[i + 1] = ay; o[i + 2] = az; o[i + 3] = u0; o[i + 4] = v0; o[i + 5] = sh; i += FT;
    o[i] = bx; o[i + 1] = by; o[i + 2] = bz; o[i + 3] = u1; o[i + 4] = v1; o[i + 5] = sh; i += FT;
    o[i] = cx; o[i + 1] = cy; o[i + 2] = cz; o[i + 3] = u2; o[i + 4] = v2; o[i + 5] = sh; i += FT;
    o[i] = ax; o[i + 1] = ay; o[i + 2] = az; o[i + 3] = u0; o[i + 4] = v0; o[i + 5] = sh; i += FT;
    o[i] = cx; o[i + 1] = cy; o[i + 2] = cz; o[i + 3] = u2; o[i + 4] = v2; o[i + 5] = sh; i += FT;
    o[i] = dx; o[i + 1] = dy; o[i + 2] = dz; o[i + 3] = u3; o[i + 4] = v3; o[i + 5] = sh;
    return n + 6;
  }
  // Prisma orientado y ahusado. Local: x adelante, z a la derecha. Base [x0,x1]x[-w0,w0] a altura y0; techo [x0t,x1t]x[-w1,w1] a y1.
  function slab(o, n, px, pz, ca, sa, x0, x1, w0, y0, x0t, x1t, w1, y1, c, k, al) {
    var r = c[0] * k, g = c[1] * k, b = c[2] * k, a = al === undefined ? 1 : al;
    var ax = px + ca * x0 + sa * w0, az = pz + sa * x0 - ca * w0, bx = px + ca * x1 + sa * w0, bz = pz + sa * x1 - ca * w0;       // izquierda (z=-w0)
    var cx = px + ca * x1 - sa * w0, cz = pz + sa * x1 + ca * w0, dx = px + ca * x0 - sa * w0, dz = pz + sa * x0 + ca * w0;       // derecha
    var ex = px + ca * x0t + sa * w1, ez = pz + sa * x0t - ca * w1, fx = px + ca * x1t + sa * w1, fz = pz + sa * x1t - ca * w1;
    var gx = px + ca * x1t - sa * w1, gz = pz + sa * x1t + ca * w1, hx = px + ca * x0t - sa * w1, hz = pz + sa * x0t + ca * w1;
    var s;
    n = cq(o, n, ex, y1, ez, fx, y1, fz, gx, y1, gz, hx, y1, hz, r, g, b, a, 0, 0, 0, 0, 0);                                         // techo
    s = shadeN(ca, sa); n = cq(o, n, bx, y0, bz, cx, y0, cz, gx, y1, gz, fx, y1, fz, r * s, g * s, b * s, a, 0, 0, 0, 0, 0);          // frente
    s = shadeN(-ca, -sa); n = cq(o, n, dx, y0, dz, ax, y0, az, ex, y1, ez, hx, y1, hz, r * s, g * s, b * s, a, 0, 0, 0, 0, 0);        // atrás
    s = shadeN(sa, -ca); n = cq(o, n, ax, y0, az, bx, y0, bz, fx, y1, fz, ex, y1, ez, r * s, g * s, b * s, a, 0, 0, 0, 0, 0);         // izquierda
    s = shadeN(-sa, ca); n = cq(o, n, cx, y0, cz, dx, y0, dz, hx, y1, hz, gx, y1, gz, r * s, g * s, b * s, a, 0, 0, 0, 0, 0);         // derecha
    return n;
  }
  function box(o, n, px, pz, ca, sa, x0, x1, w, y0, y1, c, k, al) { return slab(o, n, px, pz, ca, sa, x0, x1, w, y0, x0, x1, w, y1, c, k, al); }

  /* ---------- mallas fijas por trozo ---------- */
  var FAC = [
    ['#ecdcb8', '#e6c9a8', '#e3b86a', '#f0e6cf', '#d9a98c', '#e8d5a8'],
    ['#e9e2d0', '#d9d3c4', '#efe6d2', '#e2cfb4', '#cfc8ba'],
    ['#9fb4c4', '#b9c2c9', '#8fa8bd', '#d9dcdf', '#a9b7c2'],
    ['#b06a4c', '#c9a27a', '#bb7654', '#a8a39a', '#c48a66'],
    ['#ecdcb8', '#e9e2d0', '#e6c9a8', '#d9d3c4', '#d9a98c']
  ];
  var TREEC = [['#5f9a48', '#74b157'], ['#3f7d44', '#4f9150'], ['#6aa03a', '#86b84a']];
  function addTree(o, x, z, r, k, sc) {
    var c = TREEC[k] || TREEC[0], lo = hex(c[0]), hi = hex(c[1]), tr = hex('#6a4c36'), rr = r * 0.82 * sc, h0 = Math.max(9, r * 0.7) * sc, hm = h0 + rr * 0.7, ht = h0 + rr * 2.0, i;
    o.n = box(o.a, o.n, x, z, 1, 0, -1.7, 1.7, 1.7, 0, h0 + 2, tr, 1);
    for (i = 0; i < 6; i++) {
      var a0 = i / 6 * 6.2832, a1 = (i + 1) / 6 * 6.2832, x0 = x + Math.cos(a0) * rr, z0 = z + Math.sin(a0) * rr, x1 = x + Math.cos(a1) * rr, z1 = z + Math.sin(a1) * rr;
      var s = shadeN(Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2));
      o.n = cq(o.a, o.n, x0, hm, z0, x1, hm, z1, x, ht, z, x, ht, z, hi[0] * s, hi[1] * s, hi[2] * s, 1, 0, 0, 0, 0, 0);
      o.n = cq(o.a, o.n, x0, hm, z0, x1, hm, z1, x, h0, z, x, h0, z, lo[0] * s * 0.82, lo[1] * s * 0.82, lo[2] * s * 0.82, 1, 0, 0, 0, 0, 0);
    }
  }
  function buildMesh(cx, cy) {
    var map = M.map, T = M.T, CH = map.CH, TL = M.TILE, x0 = cx * CH, z0 = cy * CH, x1 = x0 + CH, z1 = z0 + CH, sec = map.secAt(cx, cy), kT = T / 32;
    var tv = [], tn = 0, C = { a: [], n: 0 }, i, j;
    tn = tq(tv, tn, x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1, 0, 0, 1, 0, 1, 1, 0, 1, 1);
    function roof(ax, az, bx, bz, h) { tn = tq(tv, tn, ax, h, az, bx, h, az, bx, h, bz, ax, h, bz, (ax - x0) / CH, (az - z0) / CH, (bx - x0) / CH, (az - z0) / CH, (bx - x0) / CH, (bz - z0) / CH, (ax - x0) / CH, (bz - z0) / CH, 1); }
    function wall(ax, az, bx, bz, h, c, nx, nz, fl, u0) {
      var s = shadeN(nx, nz), L = Math.hypot(bx - ax, bz - az);
      C.n = cq(C.a, C.n, ax, 0, az, bx, 0, bz, bx, h, bz, ax, h, az, c[0] * s, c[1] * s, c[2] * s, 1, fl, u0, 0, u0 + L, h);
    }
    if (sec) {
      var bs = sec.builds || [];
      for (i = 0; i < bs.length; i++) {
        var b = bs[i], fx0 = b.x * T, fz0 = b.y * T, fx1 = (b.x + b.w) * T, fz1 = (b.y + b.h) * T;
        var ax = Math.max(fx0, x0), az = Math.max(fz0, z0), bx = Math.min(fx1, x1), bz = Math.min(fz1, z1);
        if (bx <= ax || bz <= az) continue;
        var h = map.bHeight ? map.bHeight(b) : 70, pal = FAC[b.st] || FAC[0], c = hex(pal[(b.seed >>> 3) % pal.length]), fl = b.st === 2 ? 2 : 1;
        roof(ax, az, bx, bz, h);
        if (az === fz0) wall(ax, az, bx, az, h, c, 0, -1, fl, ax - fx0);
        if (bz === fz1) wall(ax, bz, bx, bz, h, c, 0, 1, fl, ax - fx0);
        if (ax === fx0) wall(ax, az, ax, bz, h, c, -1, 0, fl, az - fz0);
        if (bx === fx1) wall(bx, az, bx, bz, h, c, 1, 0, fl, az - fz0);
      }
      var ts = sec.trees || []; for (i = 0; i < ts.length; i++) addTree(C, ts[i].x, ts[i].y, ts[i].r, ts[i].k, kT > 1 ? 1 + (kT - 1) * 0.5 : 1);
      var ls = sec.lamps || [], lc = hex('#2f333b'), lh = hex('#ffe9a8');
      for (i = 0; i < ls.length; i++) { C.n = box(C.a, C.n, ls[i].x, ls[i].y, 1, 0, -0.9, 0.9, 0.9, 0, 30, lc, 1); C.n = box(C.a, C.n, ls[i].x, ls[i].y, 1, 0, -2.6, 2.6, 2.6, 30, 32.5, lh, 1.15); }
    }
    // casillas de monumento (L) sin cartel propio: se levantan como bloque bajo con el tejado del suelo
    var big = [], sx, sy;
    for (sy = cy - 1; sy <= cy + 1; sy++) for (sx = cx - 1; sx <= cx + 1; sx++) {
      var s2 = map.secAt(sx, sy); if (!s2 || !s2.sprites) continue;
      for (i = 0; i < s2.sprites.length; i++) { var sp = s2.sprites[i], im = M.art.sprite(sp.key); if (im && im.w >= 100) big.push({ x: sp.x, y: sp.y, hw: im.w * (sp.sc || 1) / 2 }); }
    }
    var tx0 = Math.round(x0 / T), ty0 = Math.round(z0 / T), nt = Math.round(CH / T), hL = T * 1.45, stone = hex('#cfc8ba');
    for (j = 0; j < nt; j++) for (i = 0; i < nt; i++) {
      var tx = tx0 + i, ty = ty0 + j; if (map.tAt(tx, ty) !== TL.L) continue;
      var px = (tx + 0.5) * T, pz = (ty + 0.5) * T, cov = false;
      for (var q = 0; q < big.length; q++) if (Math.abs(px - big[q].x) <= big[q].hw + T * 0.5 && pz <= big[q].y + T * 0.6 && pz >= big[q].y - T * 12) { cov = true; break; }
      if (cov) continue;
      var lx0 = tx * T, lz0 = ty * T, lx1 = lx0 + T, lz1 = lz0 + T;
      roof(lx0, lz0, lx1, lz1, hL);
      if (map.tAt(tx, ty - 1) !== TL.L) wall(lx0, lz0, lx1, lz0, hL, stone, 0, -1, 1, lx0);
      if (map.tAt(tx, ty + 1) !== TL.L) wall(lx0, lz1, lx1, lz1, hL, stone, 0, 1, 1, lx0);
      if (map.tAt(tx - 1, ty) !== TL.L) wall(lx0, lz0, lx0, lz1, hL, stone, -1, 0, 1, lz0);
      if (map.tAt(tx + 1, ty) !== TL.L) wall(lx1, lz0, lx1, lz1, hL, stone, 1, 0, 1, lz0);
    }
    var ch = { tn: tn, cn: C.n, used: frameN, tex: null, vt: gl.createBuffer(), vc: null };
    gl.bindBuffer(gl.ARRAY_BUFFER, ch.vt); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tv), gl.STATIC_DRAW);
    if (C.n) { ch.vc = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ch.vc); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(C.a), gl.STATIC_DRAW); }
    // textura del suelo (cenital) reutilizando el dibujo 2D
    var size = 512, cvs = null;
    try { cvs = M.R.buildChunkCanvas(cx, cy, size / CH); } catch (e) { cvs = null; }
    ch.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ch.tex);
    if (cvs && cvs.width === size && cvs.height === size) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cvs); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else if (cvs) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cvs); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([75, 79, 88])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (cvs) cvs.width = cvs.height = 0;
    return ch;
  }
  function freeChunk(k) { var c = chunks[k]; if (!c) return; gl.deleteBuffer(c.vt); if (c.vc) gl.deleteBuffer(c.vc); if (c.tex) gl.deleteTexture(c.tex); delete chunks[k]; }
  function sprTex(key) {
    var t = texSpr[key]; if (t !== undefined) return t;
    var im = M.art.sprite(key); if (!im) return (texSpr[key] = null);
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im.c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return (texSpr[key] = { tex: tex, im: im });
  }

  /* ---------- objetos dinámicos ---------- */
  var GLASS = hex('#27313d'), HUEVO = hex('#f3ead0'), TYRE = hex('#17171b'), LAMPF = hex('#fff3b8'), LAMPR = hex('#d3382b'), SKINC = hex('#e0ac69');
  var FORMAS = { tanque: 1, compacto: 1, berlina: 1, deportivo: 1, descapotable: 1, todoterreno: 1, furgo: 1, camion: 1, bus: 1, moto: 1, pickup: 1, limusina: 1 };
  function addVeh(v, G) {
    var vt = v.vt || {}, L = vt.L || 40, Wd = vt.W || 20, Hh = vt.alto || 16, f = vt.forma, hw = Wd / 2, y = (v.z || 0), ca = Math.cos(v.a), sa = Math.sin(v.a), x = v.x, z = v.y;
    if (!FORMAS[f]) f = FORMAS[v.type] ? v.type : 'berlina';
    var dark = (v.wreck || (v.hp !== undefined && v.hp < 35)) ? 0.42 : 1;
    var gls = v.mancha && !v.wreck ? HUEVO : GLASS;   // huevazo: el cristal se ve blanco
    var c = hex(v.col || (v.type === 'taxi' ? '#f4f3ee' : v.type === 'poli' ? '#f2f4f7' : v.type === 'bus' ? '#1e73c8' : '#8a8f98'));
    var o = dynC, k = dark, wr = (f === 'todoterreno' || f === 'bus' || f === 'camion' || f === 'pickup') ? 5.6 : 4.3, hb, i;
    if (nC > 53000 - 420) return;
    // sombra en el suelo
    if (nA < 11900) { var sh = 0.34 * Math.max(0.25, 1 - y / 90); nA = cq(dynA, nA, x + ca * (-L / 2 - 2) + sa * (hw + 2), 0.5, z + sa * (-L / 2 - 2) - ca * (hw + 2), x + ca * (L / 2 + 2) + sa * (hw + 2), 0.5, z + sa * (L / 2 + 2) - ca * (hw + 2), x + ca * (L / 2 + 2) - sa * (hw + 2), 0.5, z + sa * (L / 2 + 2) + ca * (hw + 2), x + ca * (-L / 2 - 2) - sa * (hw + 2), 0.5, z + sa * (-L / 2 - 2) + ca * (hw + 2), 0.04, 0.04, 0.1, sh, 0, 0, 0, 0, 0); }
    if (f === 'moto') {
      nC = box(o, nC, x, z, ca, sa, -L * 0.5, -L * 0.2, 1.6, y, y + 8, TYRE, 1); nC = box(o, nC, x, z, ca, sa, L * 0.2, L * 0.5, 1.6, y, y + 8, TYRE, 1);
      nC = slab(o, nC, x, z, ca, sa, -L * 0.36, L * 0.34, 2.4, y + 4, -L * 0.3, L * 0.22, 2, y + 11.5, c, k);
      nC = box(o, nC, x, z, ca, sa, L * 0.2, L * 0.27, hw, y + 12.5, y + 14, hex('#555b66'), k);
      if (v.driver) { nC = slab(o, nC, x, z, ca, sa, -L * 0.2, L * 0.06, 3.4, y + 11, -L * 0.12, L * 0.1, 3, y + 21, hex(v.rider || '#30343c'), k); nC = box(o, nC, x, z, ca, sa, -L * 0.1, L * 0.13, 2.6, y + 21, y + 26.5, hex(v.helmet || '#e8e8e8'), k); }
      return;
    }
    if (f === 'tanque') {
      var tc = hex(v.col || '#6f8f3d');
      nC = box(o, nC, x - sa * (hw - 3.2), z + ca * (hw - 3.2), ca, sa, -L / 2, L / 2, 3.6, y, y + 9, TYRE, 1); nC = box(o, nC, x + sa * (hw - 3.2), z - ca * (hw - 3.2), ca, sa, -L / 2, L / 2, 3.6, y, y + 9, TYRE, 1);
      nC = box(o, nC, x, z, ca, sa, -L / 2 + 1, L / 2 - 1, hw - 3.4, y + 4, y + 13, tc, k);
      nC = box(o, nC, x, z, ca, sa, -L * 0.22, L * 0.14, hw * 0.52, y + 13, y + 20, tc, k * 1.12);
      nC = box(o, nC, x, z, ca, sa, L * 0.14, L * 0.6, 1.9, y + 15, y + 18.6, tc, k * 0.68);
      return;
    }
    var wx = [L * 0.31, -L * 0.31]; if (f === 'bus') wx = [L * 0.36, -L * 0.22, -L * 0.37]; if (f === 'camion' || f === 'limusina') wx = [L * 0.36, -L * 0.3];
    for (i = 0; i < wx.length; i++) { nC = box(o, nC, x - sa * (hw - 1.2), z + ca * (hw - 1.2), ca, sa, wx[i] - wr, wx[i] + wr, 1.9, y, y + wr * 2, TYRE, 1); nC = box(o, nC, x + sa * (hw - 1.2), z - ca * (hw - 1.2), ca, sa, wx[i] - wr, wx[i] + wr, 1.9, y, y + wr * 2, TYRE, 1); }
    var g0 = y + 3.2;
    function cabin(a0, a1, t0, t1, wb, wt, yb, yt) { nC = slab(o, nC, x, z, ca, sa, L * a0, L * a1, hw - wb, yb, L * t0, L * t1, hw - wt, yt - 1.4, gls, k); nC = box(o, nC, x, z, ca, sa, L * t0, L * t1, hw - wt, yt - 1.4, yt, c, k * 1.04); }
    if (f === 'bus') {
      nC = box(o, nC, x, z, ca, sa, -L / 2, L / 2, hw, g0, y + Hh * 0.42, c, k); nC = box(o, nC, x, z, ca, sa, -L / 2 + 0.6, L / 2 - 0.3, hw - 0.5, y + Hh * 0.42, y + Hh * 0.8, gls, k);
      nC = box(o, nC, x, z, ca, sa, -L / 2, L / 2, hw, y + Hh * 0.8, y + Hh, hex('#e9eef2'), k); hb = y + Hh * 0.42;
    } else if (f === 'camion') {
      nC = box(o, nC, x, z, ca, sa, -L / 2, L * 0.17, hw, y + 5, y + Hh, hex('#d9dcdf'), k);
      nC = box(o, nC, x, z, ca, sa, L * 0.2, L / 2, hw - 0.6, g0, y + Hh * 0.46, c, k); cabin(0.2, 0.5, 0.2, 0.46, 1, 1.6, y + Hh * 0.46, y + Hh * 0.82); hb = y + Hh * 0.46;
    } else if (f === 'furgo') {
      nC = box(o, nC, x, z, ca, sa, -L / 2, L * 0.24, hw, g0, y + Hh, c, k); nC = box(o, nC, x, z, ca, sa, L * 0.24, L / 2, hw, g0, y + Hh * 0.52, c, k);
      nC = slab(o, nC, x, z, ca, sa, L * 0.24, L * 0.43, hw - 1, y + Hh * 0.52, L * 0.24, L * 0.27, hw - 1.4, y + Hh * 0.96, gls, k); hb = y + Hh * 0.52;
    } else if (f === 'todoterreno') {
      nC = box(o, nC, x, z, ca, sa, -L / 2, L / 2, hw, y + 5, y + Hh * 0.58, c, k); cabin(-0.47, 0.2, -0.45, 0.11, 0.9, 1.7, y + Hh * 0.58, y + Hh);
      nC = box(o, nC, x, z, ca, sa, -L / 2 - 2.6, -L / 2, 4.2, y + 7, y + 16, TYRE, 1); hb = y + Hh * 0.58;
    } else if (f === 'pickup') {
      nC = box(o, nC, x, z, ca, sa, -L / 2, L / 2, hw, y + 4.5, y + Hh * 0.52, c, k); cabin(-0.1, 0.24, -0.08, 0.15, 0.9, 1.8, y + Hh * 0.52, y + Hh);
      nC = box(o, nC, x, z, ca, sa, -L / 2 + 1.5, -L * 0.11, hw - 1.6, y + Hh * 0.52, y + Hh * 0.53, c, k * 0.5); hb = y + Hh * 0.52;
    } else if (f === 'descapotable') {
      hb = y + Hh * 0.66; nC = box(o, nC, x, z, ca, sa, -L / 2, L / 2, hw, g0, hb, c, k);
      nC = box(o, nC, x, z, ca, sa, -L * 0.24, L * 0.12, hw - 2.2, hb, hb + 0.3, hex('#3a2a22'), k);
      nC = slab(o, nC, x, z, ca, sa, L * 0.12, L * 0.2, hw - 1.4, hb, L * 0.07, L * 0.09, hw - 1.9, y + Hh * 1.05, gls, k);
      nC = box(o, nC, x, z, ca, sa, -L * 0.22, -L * 0.17, hw - 2.4, hb, hb + 4, hex('#5a3d2c'), k);
      if (v.driver || v === G.player.veh) { var hx = x + sa * hw * 0.42, hz = z - ca * hw * 0.42; nC = box(o, nC, hx, hz, ca, sa, -L * 0.1, -L * 0.02, 2.3, hb, hb + 4, hex(v.rider || '#e23b3b'), k); nC = box(o, nC, hx, hz, ca, sa, -L * 0.09, -L * 0.02, 1.9, hb + 4, hb + 8.2, SKINC, k); nC = box(o, nC, hx, hz, ca, sa, -L * 0.095, -L * 0.03, 2, hb + 8.2, hb + 9.3, hex('#2b1d14'), k); }
    } else if (f === 'deportivo') {
      hb = y + Hh * 0.62; nC = slab(o, nC, x, z, ca, sa, -L / 2, L / 2, hw, g0, -L / 2, L * 0.47, hw - 0.6, hb, c, k); cabin(-0.26, 0.14, -0.17, 0.02, 1.2, 3, hb, y + Hh);
      nC = box(o, nC, x, z, ca, sa, -L / 2, -L / 2 + 3, hw - 0.5, hb + 2, hb + 3, c, k * 0.6);
    } else if (f === 'limusina') { hb = y + Hh * 0.56; nC = box(o, nC, x, z, ca, sa, -L / 2, L / 2, hw, g0, hb, c, k); cabin(-0.4, 0.26, -0.37, 0.2, 1, 2.2, hb, y + Hh); }
    else if (f === 'compacto') { hb = y + Hh * 0.56; nC = box(o, nC, x, z, ca, sa, -L / 2, L / 2, hw, g0, hb, c, k); cabin(-0.44, 0.2, -0.38, 0.07, 1, 2.2, hb, y + Hh); }
    else { hb = y + Hh * 0.56; nC = box(o, nC, x, z, ca, sa, -L / 2, L / 2, hw, g0, hb, c, k); cabin(-0.3, 0.17, -0.22, 0.06, 1, 2.3, hb, y + Hh); }
    // faros y pilotos
    var ly0 = g0 + (hb - g0) * 0.45, ly1 = g0 + (hb - g0) * 0.8;
    nC = box(o, nC, x - sa * (hw - 3), z + ca * (hw - 3), ca, sa, L / 2 - 0.5, L / 2 + 0.25, 2.2, ly0, ly1, LAMPF, k); nC = box(o, nC, x + sa * (hw - 3), z - ca * (hw - 3), ca, sa, L / 2 - 0.5, L / 2 + 0.25, 2.2, ly0, ly1, LAMPF, k);
    nC = box(o, nC, x - sa * (hw - 3), z + ca * (hw - 3), ca, sa, -L / 2 - 0.25, -L / 2 + 0.5, 2.2, ly0, ly1, LAMPR, k); nC = box(o, nC, x + sa * (hw - 3), z - ca * (hw - 3), ca, sa, -L / 2 - 0.25, -L / 2 + 0.5, 2.2, ly0, ly1, LAMPR, k);
    if (v.type === 'taxi') { nC = box(o, nC, x, z, ca, sa, L * 0.03, L * 0.15, hw + 0.2, g0, hb, hex('#cf2f2a'), k); nC = box(o, nC, x, z, ca, sa, -L * 0.1, -L * 0.03, 3.2, y + Hh, y + Hh + 2.4, hex('#2fbf5b'), 1); }
    if (v.type === 'poli') {
      nC = box(o, nC, x, z, ca, sa, -L / 2 + 2, L / 2 - 2, hw + 0.2, g0 + (hb - g0) * 0.35, g0 + (hb - g0) * 0.7, hex('#1c4fa3'), k);
      var on = v.siren && ((time * 6) | 0) % 2, c1 = v.siren ? (on ? '#ff3b30' : '#3b82ff') : '#b9706c', c2 = v.siren ? (on ? '#3b82ff' : '#ff3b30') : '#6c86b9';
      nC = box(o, nC, x + sa * 3, z - ca * 3, ca, sa, -L * 0.12, -L * 0.03, 3, y + Hh, y + Hh + 2.8, hex(c1), v.siren ? 1.4 : 1); nC = box(o, nC, x - sa * 3, z + ca * 3, ca, sa, -L * 0.12, -L * 0.03, 3, y + Hh, y + Hh + 2.8, hex(c2), v.siren ? 1.4 : 1);
      if (v.siren && nA < 11900) nA = glow(x, y + Hh + 3, z, 15, hex(on ? '#ff3b30' : '#3b82ff'), 0.3);
    }
  }
  function glow(x, y, z, r, c, al) { // disco que mira a la cámara
    var rx = cam.rx * r, rz = cam.rz * r;
    return cq(dynA, nA, x - rx, y - r, z - rz, x + rx, y - r, z + rz, x + rx, y + r, z + rz, x - rx, y + r, z - rz, c[0], c[1], c[2], al, 3, 0, 0, 1, 1);
  }
  function addPed(x, z, a, look, jump, sc) {
    if (nC > 53000 - 130) return;
    var ca = Math.cos(a), sa = Math.sin(a), y = jump > 0 ? Math.sin(jump * Math.PI) * 9 : 0, s = sc, lk = look || {};
    nC = box(dynC, nC, x, z, ca, sa, -1.5 * s, 1.5 * s, 2.7 * s, y, y + 6.2 * s, hex('#2a2d35'), 1);
    nC = slab(dynC, nC, x, z, ca, sa, -1.9 * s, 1.9 * s, 3.5 * s, y + 6.2 * s, -1.7 * s, 1.7 * s, 3.1 * s, y + 13.6 * s, hex(lk.cloth || '#d0473a'), 1);
    nC = box(dynC, nC, x, z, ca, sa, -1.8 * s, 1.8 * s, 1.9 * s, y + 13.6 * s, y + 17.4 * s, hex(lk.skin || '#e0ac69'), 1);
    nC = box(dynC, nC, x, z, ca, sa, -1.95 * s, 1.5 * s, 2.05 * s, y + 17.4 * s, y + 18.7 * s, hex(lk.hat === 'gorra' ? '#d0352c' : lk.hat === 'parpusa' ? '#e9e6de' : (lk.hair || '#2b1d14')), 1);
  }
  var PROPC = { binY: ['#f2c230', 13], binB: ['#2f76c9', 13], binG: ['#3f9b55', 13], binK: ['#6c7078', 13], cone: ['#e8641f', 8], scooter: ['#3ecf8e', 5], chair: ['#c9ccd1', 8], table: ['#8a5a36', 9], bench: ['#8a5a36', 6], mailbox: ['#f0c419', 14], box: ['#b98a55', 9], stall: ['#e9e6de', 4] };
  var STALLC = ['#d0473a', '#2e6fb7', '#3f9b55', '#e0a020'];
  function addProp(o) {
    if (nC > 53000 - 130) return;
    var d = (M.PROP && M.PROP[o.k]) || { w: 12, h: 12 }, pc = PROPC[o.k] || ['#9a9a9a', 9], a = o.a || 0, ca = Math.cos(a), sa = Math.sin(a), hl = d.w / 2, hwd = d.h / 2, c = hex(pc[0]);
    if (o.k === 'table') { nC = box(dynC, nC, o.x, o.y, ca, sa, -1, 1, 1, 0, 21, hex('#7a2a22'), 1); nC = box(dynC, nC, o.x, o.y, ca, sa, -5, 5, 5, 8, 9.2, c, 1); nC = slab(dynC, nC, o.x, o.y, ca, sa, -13, 13, 13, 20, -1, 1, 1, 25, hex('#d0473a'), 1); }
    else if (o.k === 'stall') { var sc = hex(STALLC[o.c || 0]); nC = box(dynC, nC, o.x, o.y, ca, sa, -hl + 2, hl - 2, hwd - 2, 0, 10, hex('#8d6336'), 1); nC = slab(dynC, nC, o.x, o.y, ca, sa, -hl, hl, hwd, 22, -hl + 4, hl - 4, hwd - 5, 27, sc, 1); nC = box(dynC, nC, o.x - ca * (hl - 1) - sa * 0, o.y - sa * (hl - 1), ca, sa, -0.7, 0.7, 0.7, 0, 22, hex('#555'), 1); nC = box(dynC, nC, o.x + ca * (hl - 1), o.y + sa * (hl - 1), ca, sa, -0.7, 0.7, 0.7, 0, 22, hex('#555'), 1); }
    else if (o.k === 'cone') nC = slab(dynC, nC, o.x, o.y, ca, sa, -4, 4, 4, 0, -0.8, 0.8, 0.8, 9, c, 1);
    else if (o.k === 'scooter') { nC = box(dynC, nC, o.x, o.y, ca, sa, -hl, hl, 1.4, 1, 3.5, hex('#22252b'), 1); nC = box(dynC, nC, o.x, o.y, ca, sa, hl - 2.5, hl - 1, 1, 3, 15, c, 1); }
    else nC = box(dynC, nC, o.x, o.y, ca, sa, -hl, hl, hwd, 0, pc[1], c, 1);
  }
  function addHeli(h) {
    if (nC > 53000 - 200) return;
    var y = h.z === undefined ? 150 : h.z, ca = Math.cos(h.a || 0), sa = Math.sin(h.a || 0), c = hex('#f2f4f7'), b = hex('#1c4fa3'), rot = h.rot || time * 18;
    nC = slab(dynC, nC, h.x, h.y, ca, sa, -16, 18, 8, y, -13, 10, 6, y + 13, c, 1); nC = box(dynC, nC, h.x, h.y, ca, sa, -16, 19, 8.3, y + 3, y + 6, b, 1);
    nC = slab(dynC, nC, h.x, h.y, ca, sa, 4, 18, 6.5, y + 6, 4, 10, 5.5, y + 13.2, GLASS, 1);
    nC = box(dynC, nC, h.x, h.y, ca, sa, -44, -16, 1.8, y + 6, y + 9.5, c, 1); nC = box(dynC, nC, h.x, h.y, ca, sa, -46, -41, 0.9, y + 6, y + 18, b, 1);
    nC = box(dynC, nC, h.x, h.y, Math.cos(rot), Math.sin(rot), -34, 34, 1.6, y + 15, y + 15.6, hex('#30343c'), 1); nC = box(dynC, nC, h.x, h.y, Math.cos(rot + 1.5708), Math.sin(rot + 1.5708), -34, 34, 1.6, y + 15, y + 15.6, hex('#30343c'), 1);
    if (nA < 11900) nA = cq(dynA, nA, h.x - 22, 0.5, h.y - 14, h.x + 22, 0.5, h.y - 14, h.x + 22, 0.5, h.y + 14, h.x - 22, 0.5, h.y + 14, 0.04, 0.04, 0.1, 0.22, 3, 0, 0, 1, 1);
  }

  /* ---------- cámara ---------- */
  function updCam(G, dt) {
    var p = G.player, v = p.veh, T = M.T, TL = M.TILE, tx = v ? v.x : p.x, tz = v ? v.y : p.y, a = v ? v.a : p.a, sp = v ? Math.abs(v.speed || 0) : 0;
    if (!cam.init) { cam.yaw = a; cam.init = true; cam.dist = 105; }
    if (!(v && v.speed < -15)) cam.yaw += M.angDiff(cam.yaw, a) * (1 - Math.exp(-(v ? 4.2 : 3) * dt));
    var want = (v ? 92 + (v.vt ? v.vt.L * 0.35 : 14) : 62) + Math.min(46, sp * 0.14), fx = Math.cos(cam.yaw), fz = Math.sin(cam.yaw), free = want, i;
    for (i = 2; i <= 9; i++) { // acerca la cámara si hay edificio entre ella y el coche
      var d = want * i / 9, k = M.map.tAt(Math.floor((tx - fx * d) / T), Math.floor((tz - fz * d) / T));
      if (k === TL.B || k === TL.L) { free = Math.max(26, want * (i - 1) / 9 - 6); break; }
    }
    cam.dist += (free - cam.dist) * (1 - Math.exp(-(free < cam.dist ? 14 : 2.5) * dt));
    var asp = W / H, near = 1 - M.clamp((cam.dist - 26) / 70, 0, 1), hgt = (asp < 1 ? (v ? 72 : 56) : (v ? 46 : 38)) + sp * 0.04 + near * 14 + (v && v.z ? v.z * 0.5 : 0);
    cam.x = tx - fx * cam.dist; cam.z = tz - fz * cam.dist; cam.y = hgt; cam.fx = fx; cam.fz = fz; cam.rx = -fz; cam.rz = fx; cam.tx = tx; cam.tz = tz;
    var fovy = M.clamp(2 * Math.atan(Math.tan(0.5) / asp), 0.98, 1.5), ahead = 105 + sp * 0.15, ly = 6;
    persp(PM, fovy, asp, 5, DRAW * 1.35);
    lookAt(VM, cam.x, cam.y, cam.z, tx + fx * ahead, ly, tz + fz * ahead);
    mul(VP, PM, VM);
    var pitch = Math.atan2(cam.y - ly, cam.dist + ahead);
    cam.hor = Math.tan(pitch) / Math.tan(fovy / 2);
  }

  /* ---------- superposición 2D ---------- */
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function overlay(G) {
    var g = og, p = G.player, i;
    g.setTransform(odpr, 0, 0, odpr, 0, 0); g.clearRect(0, 0, W, H);
    g.textAlign = 'center';
    for (i = 0; i < G.markers.length; i++) {
      var mk = G.markers[i], q = project(mk.x, 46, mk.y), dm = Math.round(Math.hypot(mk.x - p.x, mk.y - p.y) / 40) * 10, top = G.safeTop || 96, bot = G.safeBot || 120, m = G.safeX || 46;
      var ons = q.ok && q.x > m && q.x < W - m && q.y > top && q.y < H - bot;
      if (ons) {
        if (!mk.arrow && Math.hypot(mk.x - cam.tx, mk.y - cam.tz) > 460) continue;
        g.fillStyle = mk.col; g.beginPath(); g.arc(q.x, q.y - 22, 15, 0, 7); g.fill(); g.beginPath(); g.moveTo(q.x - 8, q.y - 12); g.lineTo(q.x, q.y + 2); g.lineTo(q.x + 8, q.y - 12); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(q.x, q.y - 22, 11.5, 0, 7); g.fill();
        g.font = '15px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#1b1f3b'; g.fillText(mk.icon, q.x, q.y - 21); g.textBaseline = 'alphabetic';
        if (mk.arrow && dm > 30) { g.font = '800 11px system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(20,20,40,.8)'; g.strokeText(dm + ' m', q.x, q.y - 42); g.fillStyle = '#fff'; g.fillText(dm + ' m', q.x, q.y - 42); }
      } else if (mk.arrow) {
        var dx = mk.x - cam.tx, dz = mk.y - cam.tz, sx = dx * cam.rx + dz * cam.rz, sf = dx * cam.fx + dz * cam.fz, vx = sx, vy = -sf, l = Math.hypot(vx, vy) || 1; vx /= l; vy /= l;
        if (q.ok) { vx = q.x - W / 2; vy = q.y - H / 2; l = Math.hypot(vx, vy) || 1; vx /= l; vy /= l; }
        var kx = (W / 2 - m) / Math.abs(vx || 1e-6), ky = (vy < 0 ? (H / 2 - top) : (H / 2 - bot)) / Math.abs(vy || 1e-6), kk = Math.min(kx, ky), ex = W / 2 + vx * kk, ey = H / 2 + vy * kk, an = Math.atan2(vy, vx);
        g.save(); g.translate(ex, ey); g.fillStyle = mk.col; g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill();
        g.rotate(an); g.beginPath(); g.moveTo(17, -9); g.lineTo(31, 0); g.lineTo(17, 9); g.fill(); g.rotate(-an);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill();
        g.font = '17px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#1b1f3b'; g.fillText(mk.icon, 0, 1);
        g.font = '800 11px system-ui, sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(20,20,40,.8)'; g.strokeText(dm + ' m', 0, 30); g.fillStyle = '#fff'; g.fillText(dm + ' m', 0, 30);
        g.restore(); g.textBaseline = 'alphabetic';
      }
    }
    for (i = 0; i < G.bubbles.length; i++) {
      var b = G.bubbles[i], qb = project(b.x, 36, b.y); if (!qb.ok || qb.w > 700 || qb.x < -80 || qb.x > W + 80 || qb.y < 0 || qb.y > H) continue;
      g.font = '700 12px system-ui, -apple-system, "Segoe UI", sans-serif'; var w = g.measureText(b.t).width + 14, h = 22, bx = M.clamp(qb.x - w / 2, 4, W - w - 4), by = qb.y - h - 8;
      g.globalAlpha = Math.min(1, b.life * 3); g.fillStyle = 'rgba(20,20,40,.25)'; rr(g, bx + 1.5, by + 2, w, h, 8); g.fill();
      g.fillStyle = '#fffdf6'; rr(g, bx, by, w, h, 8); g.fill(); g.beginPath(); g.moveTo(qb.x - 5, by + h - 0.5); g.lineTo(qb.x, by + h + 7); g.lineTo(qb.x + 5, by + h - 0.5); g.fill();
      g.fillStyle = '#1b1f3b'; g.textBaseline = 'middle'; g.fillText(b.t, bx + w / 2, by + h / 2 + 0.5); g.textBaseline = 'alphabetic'; g.globalAlpha = 1;
    }
    for (i = 0; i < G.floats.length; i++) {
      var fl = G.floats[i], qf = project(fl.x, 30 + (1.3 - fl.life) * 22, fl.y); if (!qf.ok || qf.w > 800) continue;
      g.font = '800 ' + (fl.big ? 17 : 13) + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; g.globalAlpha = Math.min(1, fl.life * 2);
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(20,20,40,.85)'; g.strokeText(fl.t, qf.x, qf.y); g.fillStyle = fl.col || '#ffd60a'; g.fillText(fl.t, qf.x, qf.y); g.globalAlpha = 1;
    }
    var st = M.input && M.input.stick;
    if (st && st.active && st.touch && !G.pulg) {
      g.globalAlpha = 0.28; g.fillStyle = '#fff'; g.beginPath(); g.arc(st.ox, st.oy, 52, 0, 7); g.fill();
      g.globalAlpha = 0.5; g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(st.ox, st.oy, 52, 0, 7); g.stroke();
      g.globalAlpha = 0.85; g.fillStyle = '#ffd60a'; g.beginPath(); g.arc(st.ox + st.dx * 52, st.oy + st.dy * 52, 21, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    if (G.fade > 0) { g.fillStyle = 'rgba(15,16,32,' + G.fade + ')'; g.fillRect(0, 0, W, H); }
  }

  /* ---------- API ---------- */
  V.init = function () {
    if (glc) return V.ok;
    var host = document.getElementById('game'), cv = document.getElementById('cv'); if (!host || !cv) return false;
    function mk() { var c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none'; c.hidden = true; c.setAttribute('aria-hidden', 'true'); return c; }
    glc = mk(); ovc = mk(); host.insertBefore(glc, cv.nextSibling); host.insertBefore(ovc, glc.nextSibling);
    try {
      gl = glc.getContext('webgl', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance' }) || glc.getContext('experimental-webgl', { antialias: false, alpha: false, depth: true });
      if (gl) { setup(); V.ok = true; }
    } catch (e) { V.ok = false; gl = null; if (window.console) console.warn('Vista 3D no disponible: ' + e.message); }
    og = ovc.getContext('2d');
    glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; });
    glc.addEventListener('webglcontextrestored', function () { try { setup(); lost = false; } catch (e) { V.ok = false; } });
    V.resize();
    return V.ok;
  };
  V.resize = function () {
    if (!glc) return;
    var host = document.getElementById('game'); W = host.clientWidth || window.innerWidth; H = host.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5); odpr = Math.min(window.devicePixelRatio || 1, 2);
    glc.width = Math.max(2, Math.round(W * dpr)); glc.height = Math.max(2, Math.round(H * dpr)); ovc.width = Math.round(W * odpr); ovc.height = Math.round(H * odpr);
  };
  V.setOn = function (b) {
    if (!glc) V.init();
    b = !!b && V.ok; V.on = b; if (!glc) return;
    glc.hidden = !b; ovc.hidden = !b;
    if (b) { cam.init = false; V.resize(); } else if (og) og.clearRect(0, 0, ovc.width, ovc.height);
  };
  V.frame = function (G, dt) {
    if (!V.ok || !V.on || lost || !G || !G.player) return;
    dt = dt > 0 ? Math.min(dt, 0.1) : 0.016; frameN++; time = G.time || (time + dt);
    var host = document.getElementById('game'); if ((host.clientWidth || W) !== W || (host.clientHeight || H) !== H) V.resize();
    var map = M.map, CH = map.CH, i, k, c, p = G.player;
    updCam(G, dt); hora(M.R.noche(G));
    gl.viewport(0, 0, glc.width, glc.height); gl.clear(gl.DEPTH_BUFFER_BIT);
    // cielo
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false);
    gl.useProgram(pS.p); attrs(1); gl.bindBuffer(gl.ARRAY_BUFFER, bufSky); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.uniform1f(pS.u.u_h, cam.hor); gl.uniform3fv(pS.u.u_top, SKYT); gl.uniform3fv(pS.u.u_fogc, FOGC); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    // trozos visibles (delante de la cámara y dentro de la distancia de dibujado)
    var lx = cam.tx + cam.fx * DRAW * 0.45, lz = cam.tz + cam.fz * DRAW * 0.45, rad = DRAW * 0.8 + CH;
    var cx0 = Math.max(map.SX0, Math.floor((lx - rad) / CH)), cx1 = Math.min(map.SX1 - 1, Math.floor((lx + rad) / CH)), cy0 = Math.max(map.SY0, Math.floor((lz - rad) / CH)), cy1 = Math.min(map.SY1 - 1, Math.floor((lz + rad) / CH));
    var vis = [], miss = null, md = 1e9, cx, cy;
    for (cy = cy0; cy <= cy1; cy++) for (cx = cx0; cx <= cx1; cx++) {
      var mx = (cx + 0.5) * CH - cam.x, mz = (cy + 0.5) * CH - cam.z, fwd = mx * cam.fx + mz * cam.fz, dd = Math.hypot(mx, mz);
      if (fwd < -CH * 0.9 || dd > DRAW + CH * 0.75) continue;
      if (Math.abs(mx * cam.rx + mz * cam.rz) > fwd * 1.25 + CH * 1.3) continue;
      k = cx + ',' + cy; c = chunks[k];
      if (c) { c.used = frameN; vis.push(c); c.cx = cx; c.cy = cy; } else if (dd < md) { md = dd; miss = [cx, cy]; }
    }
    if (miss) { c = chunks[miss[0] + ',' + miss[1]] = buildMesh(miss[0], miss[1]); c.cx = miss[0]; c.cy = miss[1]; vis.push(c); }
    var keys = Object.keys(chunks);
    if (keys.length > 42) { keys.sort(function (a, b) { return chunks[a].used - chunks[b].used; }); for (i = 0; i < keys.length - 36; i++) if (chunks[keys[i]].used !== frameN) freeChunk(keys[i]); }
    var fog = [DRAW * 0.42, DRAW];
    // suelo y tejados
    gl.useProgram(pT.p); attrs(3); gl.uniformMatrix4fv(pT.u.u_vp, false, VP); gl.uniform3f(pT.u.u_eye, cam.x, cam.y, cam.z); gl.uniform2fv(pT.u.u_fog, fog); gl.uniform3fv(pT.u.u_fogc, FOGC); gl.uniform3fv(pT.u.u_luz, LUZ); gl.uniform1i(pT.u.u_tex, 0);
    gl.activeTexture(gl.TEXTURE0);
    for (i = 0; i < vis.length; i++) { c = vis[i]; gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.bindBuffer(gl.ARRAY_BUFFER, c.vt); ptrT(); gl.drawArrays(gl.TRIANGLES, 0, c.tn); }
    // fachadas, árboles y farolas
    gl.useProgram(pC.p); attrs(4); gl.uniformMatrix4fv(pC.u.u_vp, false, VP); gl.uniform3f(pC.u.u_eye, cam.x, cam.y, cam.z); gl.uniform2fv(pC.u.u_fog, fog); gl.uniform3fv(pC.u.u_fogc, FOGC); gl.uniform3fv(pC.u.u_luz, LUZ); gl.uniform1f(pC.u.u_nf, nfL);
    for (i = 0; i < vis.length; i++) { c = vis[i]; if (!c.vc) continue; gl.bindBuffer(gl.ARRAY_BUFFER, c.vc); ptrC(); gl.drawArrays(gl.TRIANGLES, 0, c.cn); }
    // dinámicos
    nC = 0; nA = 0;
    var R2 = DRAW * 0.92, kS = 1 + (M.T / 32 - 1) * 0.4;
    function near(x, z, r) { var ax = x - cam.x, az = z - cam.z; return ax * cam.fx + az * cam.fz > -60 && ax * ax + az * az < r * r; }
    // suelo de reserva bajo los trozos aún sin construir
    var gc = hex('#4b4f58'), gx = cam.tx, gz = cam.tz, gs = DRAW * 1.6;
    nC = cq(dynC, nC, gx - gs, -0.6, gz - gs, gx + gs, -0.6, gz - gs, gx + gs, -0.6, gz + gs, gx - gs, -0.6, gz + gs, gc[0], gc[1], gc[2], 1, 0, 0, 0, 0, 0);
    for (i = 0; i < G.vehicles.length; i++) { var v = G.vehicles[i]; if (near(v.x, v.y, R2)) addVeh(v, G); }
    for (i = 0; i < G.peds.length; i++) { var pd = G.peds[i]; if (near(pd.x, pd.y, 650)) addPed(pd.x, pd.y, pd.a, pd.look, pd.jump, kS); }
    if (!p.veh && !p.hidden) addPed(p.x, p.y, p.a, p.look, 0, kS * 1.1);
    for (i = 0; i < G.props.length; i++) { var o = G.props[i]; if (near(o.x, o.y, 600)) addProp(o); }
    var pgc = hex('#7d838e');
    for (i = 0; i < G.pigeons.length; i++) { var pg = G.pigeons[i]; if (!near(pg.x, pg.y, 380) || nC > 52000) continue; var py = pg.fly > 0 ? pg.fly * 46 : 0; nC = box(dynC, nC, pg.x, pg.y, Math.cos(pg.a), Math.sin(pg.a), -2.6, 2.6, pg.fly > 0 ? 4.5 + Math.sin(time * 30 + i) * 2 : 1.6, py, py + 2.6, pgc, 1); }
    var sl = G.slicks || []; for (i = 0; i < sl.length; i++) if (near(sl[i].x, sl[i].y, R2) && nC < 52000) nC = box(dynC, nC, sl[i].x, sl[i].y, Math.cos(sl[i].rot), Math.sin(sl[i].rot), -sl[i].r, sl[i].r, sl[i].r * 0.72, 0.3, 0.9, hex('#c9b03a'), 1.1);
    var sh = G.shots || [];
    for (i = 0; i < sh.length; i++) { var s = sh[i], roc = s.k === 'cohete', sca = Math.cos(s.a || 0), ssa = Math.sin(s.a || 0); if (!near(s.x, s.y, R2) || nC > 52000) continue; if (s.k === 'huevo' || s.k === 'bola') { var sr = 3.4; nC = box(dynC, nC, s.x, s.y, sca, ssa, -sr, sr, sr * 0.8, 11 - sr * 0.5, 11 + sr * 1.3, hex(s.k === 'huevo' ? '#fdf6e3' : '#2b2f22'), 1.25); continue; } nC = box(dynC, nC, s.x, s.y, sca, ssa, roc ? -7 : -4, roc ? 7 : 4, roc ? 2 : 0.8, roc ? 10 : 9, roc ? 14 : 10.6, hex(roc ? '#f2f4f7' : '#ffe14d'), 1.3); if (roc) { nC = box(dynC, nC, s.x, s.y, sca, ssa, 7, 10, 1.4, 10.6, 13.4, hex('#d0352c'), 1.2); if (nA < 11900) nA = glow(s.x - sca * 12, 12, s.y - ssa * 12, 7, hex('#ffb347'), 0.8); } }
    var hl = G.helis || []; for (i = 0; i < hl.length; i++) if (near(hl[i].x, hl[i].y, DRAW * 1.2)) addHeli(hl[i]);
    // translúcidos pegados al suelo: ruta GPS y aros de marcador
    if (G.gps && G.gps.length > 1) {
      var gcol = hex('#d6287a');
      for (i = 1; i < G.gps.length && nA < 11800; i++) {
        var a0 = G.gps[i - 1], a1 = G.gps[i], ddx = a1.x - a0.x, ddz = a1.y - a0.y, ll = Math.hypot(ddx, ddz); if (ll < 1) continue;
        if (!near((a0.x + a1.x) / 2, (a0.y + a1.y) / 2, R2 + ll / 2)) continue;
        var nx = -ddz / ll * 5.5, nz = ddx / ll * 5.5, e0x = a0.x - ddx / ll * 5.5, e0z = a0.y - ddz / ll * 5.5, e1x = a1.x + ddx / ll * 5.5, e1z = a1.y + ddz / ll * 5.5;
        nA = cq(dynA, nA, e0x - nx, 0.7, e0z - nz, e1x - nx, 0.7, e1z - nz, e1x + nx, 0.7, e1z + nz, e0x + nx, 0.7, e0z + nz, gcol[0], gcol[1], gcol[2], 0.78, 0, 0, 0, 0, 0);
      }
    }
    for (i = 0; i < G.markers.length; i++) {
      var mk = G.markers[i]; if (!near(mk.x, mk.y, DRAW) || nA > 11500) continue;
      var mc = hex(mk.col), mr = mk.r || 34, seg = 12, j;
      for (j = 0; j < seg; j++) { var b0 = j / seg * 6.2832, b1 = (j + 1) / seg * 6.2832, c0 = Math.cos(b0), s0 = Math.sin(b0), c1 = Math.cos(b1), s1 = Math.sin(b1); nA = cq(dynA, nA, mk.x + c0 * mr * 0.82, 0.8, mk.y + s0 * mr * 0.82, mk.x + c1 * mr * 0.82, 0.8, mk.y + s1 * mr * 0.82, mk.x + c1 * mr, 0.8, mk.y + s1 * mr, mk.x + c0 * mr, 0.8, mk.y + s0 * mr, mc[0], mc[1], mc[2], 0.85, 0, 0, 0, 0, 0); }
    }
    var nGround1 = nA;
    // columnas de luz, humo y chispas
    for (i = 0; i < G.markers.length; i++) {
      mk = G.markers[i]; if (!near(mk.x, mk.y, DRAW) || nA > 11500) continue;
      mc = hex(mk.col); mr = (mk.r || 34) * 0.4; var pul = 0.34 + 0.1 * Math.sin(time * 4 + i);
      for (j = 0; j < 8; j++) { b0 = j / 8 * 6.2832; b1 = (j + 1) / 8 * 6.2832; nA = cq(dynA, nA, mk.x + Math.cos(b0) * mr, 0.9, mk.y + Math.sin(b0) * mr, mk.x + Math.cos(b1) * mr, 0.9, mk.y + Math.sin(b1) * mr, mk.x + Math.cos(b1) * mr * 0.8, 170, mk.y + Math.sin(b1) * mr * 0.8, mk.x + Math.cos(b0) * mr * 0.8, 170, mk.y + Math.sin(b0) * mr * 0.8, mc[0], mc[1], mc[2], pul, 0, 0, 0, 0, 0); setAl(dynA, nA, 0); }
    }
    var pts = G.parts || [];
    for (i = 0; i < pts.length && nA < 11900; i++) { var pt = pts[i]; if (!near(pt.x, pt.y, R2)) continue; var al = M.clamp((pt.life === undefined ? 1 : pt.life) / (pt.max || 1), 0, 1) * 0.85; nA = glow(pt.x, (pt.z === undefined ? 10 : pt.z) + (pt.r || 6), pt.y, pt.r || 6, hex(pt.col || '#555'), al); }
    // sube y pinta lo opaco
    gl.bindBuffer(gl.ARRAY_BUFFER, bufDynC); gl.bufferData(gl.ARRAY_BUFFER, dynC.subarray(0, nC * FC), gl.DYNAMIC_DRAW); ptrC(); gl.drawArrays(gl.TRIANGLES, 0, nC);
    // monumentos: carteles verticales que miran a la cámara
    gl.useProgram(pT.p); attrs(3);
    var seen = [];
    for (i = 0; i < vis.length; i++) { var sec = map.secAt(vis[i].cx, vis[i].cy); if (sec && sec.sprites) for (k = 0; k < sec.sprites.length; k++) seen.push(sec.sprites[k]); }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufDynT); ptrT();
    for (i = 0; i < seen.length; i++) {
      var sp = seen[i], st = sprTex(sp.key); if (!st || !near(sp.x, sp.y, DRAW * 1.1)) continue;
      var im = st.im, sc = sp.sc || 1, wl = im.ax * sc, wr2 = (im.w - im.ax) * sc, hh = im.h * sc;
      tq(dynT, 0, sp.x - cam.rx * wl, hh, sp.y - cam.rz * wl, sp.x + cam.rx * wr2, hh, sp.y + cam.rz * wr2, sp.x + cam.rx * wr2, 0, sp.y + cam.rz * wr2, sp.x - cam.rx * wl, 0, sp.y - cam.rz * wl, 0, 0, 1, 0, 1, 1, 0, 1, 1);
      gl.bindTexture(gl.TEXTURE_2D, st.tex); gl.bufferData(gl.ARRAY_BUFFER, dynT, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    // translúcidos
    if (nA) {
      gl.useProgram(pC.p); attrs(4); gl.enable(gl.BLEND); gl.depthMask(false);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufDynC); gl.bufferData(gl.ARRAY_BUFFER, dynA.subarray(0, nA * FC), gl.DYNAMIC_DRAW); ptrC();
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
      if (nGround1 > 0) gl.drawArrays(gl.TRIANGLES, 0, nGround1);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      if (nA > nGround1) gl.drawArrays(gl.TRIANGLES, nGround1, nA - nGround1);
      gl.disable(gl.BLEND); gl.depthMask(true);
    }
    overlay(G);
  };
})();
