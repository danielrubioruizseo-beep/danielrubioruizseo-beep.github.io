'use strict';
/* LEGISLATURA Z 3D · motor de render (WebGL2): mundo en rejilla con relieve y brillo, mapa de luces, reflejos en el suelo,
   cielo, calcomanías, sprites, armas en primera persona con malla propia y posproceso (resplandor, curva de tonos, grano) */

const TEXR = (navigator.deviceMemory && navigator.deviceMemory < 4) ? 256 : 512; // lado de las texturas del mundo
const SPRR = 384;   // lado de las capas de sprites
const LMR = 4;      // texels de luz por celda
const FLOOR_H = 1.3; // alto de una planta (una repetición vertical de textura)
/* brillo de cada material (0 mate … 1 espejo): manda en el reflejo del suelo y en el destello de las luces */
const GLOSS = { checker: .7, parquet: .42, slabs: .26, cobble: .2, asphalt: .3, carpet: 0, tatami: .04, grass: 0, earth: .03, concrete: .14, vault: .5, panel: .3, door: .25, column: .3, ashlar: .12, gov: .12, coffer: .2, neon: .4, shoji: .1, dark: .2 };

const R3 = (() => {
  let gl = null, cvs = null, PW = null, PS = null, PK = null, PV = null, PB = null, PG = null, PC = null;
  let texWorld = null, texSpr = null, texLmA = null, texLmL = null, texSky = null;
  let vaoW = null, bufW = null, nW = 0, vaoD = null, bufD = null, vaoS = null, bufS = null, vaoK = null, bufK = null, nK = 0, kHead = 0, vaoV = null, bufV = null;
  const KMAX = 900, SMAX = 2600;
  const sData = new Float32Array(SMAX * 60), dData = new Float32Array(48 * 120), kTmp = new Float32Array(60);
  const dl4 = new Float32Array(16), dc3 = new Float32Array(12), vp = new Float32Array(16), pv = new Float32Array(16), gls = new Float32Array(40);
  let M = null, lmA = null, lmL = null, lmW = 0, lmH = 0;
  let Q = 3, T = null, okPost = true; // calidad 0–3 y destinos de dibujo

  const HASH = `float hsh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+vec2(1.,1.)),f.x),f.y); }`;
  const VS_W = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aT; layout(location=2) in vec4 aN;
uniform mat4 uVP; uniform vec2 uLmS; uniform vec3 uRs;
out vec3 vT; out vec4 vN; out vec3 vP; out vec2 vL;
void main(){ vT=aT; vN=aN; vP=aP; vL=(aP.xz+aN.xz*.3)*uLmS; gl_Position=uVP*vec4(aP.x,aP.y*uRs.z,aP.z,1.); }`;
  /* uQ: relieve, reflejos, mojado, escala de salida · uRs: 1/ancho, 1/alto, espejo (−1 al dibujar el reflejo) */
  const FS_W = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uTex; uniform sampler2D uLmA; uniform sampler2D uLmL; uniform sampler2D uRefl;
uniform vec3 uCam; uniform vec3 uFog; uniform float uFogD; uniform vec3 uSun; uniform vec4 uDl[4]; uniform vec3 uDc[4];
uniform float uGl[40]; uniform vec4 uQ; uniform vec3 uRs;
in vec3 vT; in vec4 vN; in vec3 vP; in vec2 vL; out vec4 o;
${HASH}
const vec3 LW=vec3(.3,.59,.11);
void main(){
  vec3 N=vN.xyz;
  if(uRs.z<0.&&N.y>.5) discard;
  vec4 t=texture(uTex,vT);
  float em=1.-t.a, lum=dot(t.rgb,LW);
  vec3 Vd=uCam-vec3(vP.x,vP.y*uRs.z,vP.z); float dist=length(Vd); vec3 V=Vd/dist;
  vec3 Nb=N;
  if(uQ.x>0.){
    vec2 dx=dFdx(vT.xy), dy=dFdy(vT.xy);
    float h1=dot(texture(uTex,vec3(vT.xy+dx,vT.z)).rgb,LW), h2=dot(texture(uTex,vec3(vT.xy+dy,vT.z)).rgb,LW);
    vec3 sx=dFdx(vP), sy=dFdy(vP), r1=cross(sy,N), r2=cross(N,sx); float det=dot(sx,r1);
    vec3 g=sign(det)*((h1-lum)*r1+(h2-lum)*r2);
    Nb=normalize(abs(det)*N-g*uQ.x*(1.-em));
  }
  vec3 amb=texture(uLmA,vL).rgb*2., loc=texture(uLmL,vL).rgb*2.;
  float hf=1./(1.+max(0.,vP.y-1.)*.8);
  float face=.86+.16*dot(N,uSun)+.08*N.y;
  vec3 Ld=normalize(V*.75+vec3(uSun.x,.9,uSun.z)*.6);
  float rel=clamp(1.+(dot(Nb,Ld)-dot(N,Ld))*1.6,.4,1.8);
  vec3 L=(amb*face+loc*hf)*rel;
  float gs=uGl[int(vT.z+.5)];
  vec3 sp=loc*hf*pow(max(dot(Nb,normalize(Ld+V)),0.),18.)*gs*.6;
  for(int i=0;i<4;i++){ vec3 d=uDl[i].xyz-vP; float r=uDl[i].w; float a=max(0.,1.-dot(d,d)/(r*r)); a*=a; vec3 ld=normalize(d+vec3(0.,.0001,0.)); L+=uDc[i]*a*max(.3,dot(Nb,ld)); sp+=uDc[i]*a*pow(max(dot(Nb,normalize(ld+V)),0.),22.)*(gs+.08); }
  vec3 c=t.rgb*L+t.rgb*em*1.45+sp*(.35+lum);
  if(uQ.y>0.&&N.y>.5){
    float wet=vN.w*uQ.z, pud=wet>0.?smoothstep(.34,.66,vns(vP.xz*.8)+vns(vP.xz*2.7)*.3-lum*.25)*wet:0.;
    float k=max(gs,pud)*uQ.y, fr=mix(.14,1.,pow(1.-max(V.y,0.),3.));
    vec2 uv=gl_FragCoord.xy*uRs.xy+Nb.xz*.035*(1.-pud*.75);
    vec3 r=(texture(uRefl,uv).rgb+texture(uRefl,uv+vec2(0.,uRs.y*5.)).rgb+texture(uRefl,uv-vec2(0.,uRs.y*5.)).rgb)*.6667;
    c=c*(1.-pud*.28)*(1.-k*fr*.55)+r*k*fr;
  }
  float f=1.-exp(-dist*uFogD*(1.-em*.55));
  c=mix(c,uFog,f);
  o=vec4(c*uQ.w,1.);
}`;
  /* aC.a: opacidad + 2 si suma luz + 4 si está tumbado en el suelo (no sale en el reflejo) */
  const VS_S = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aT; layout(location=2) in vec4 aC;
uniform mat4 uVP; uniform vec3 uCam; uniform vec2 uYs;
out vec3 vT; out vec4 vC; out float vD;
void main(){ vT=aT; vC=aC; vec3 p=vec3(aP.x,aP.y*uYs.x,aP.z); vD=length(p-uCam); gl_Position=(uYs.x<0.&&aC.a>3.5)?vec4(2.,2.,2.,1.):uVP*vec4(p,1.); }`;
  const FS_S = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uSpr; uniform vec3 uFog; uniform float uFogD; uniform vec2 uYs;
in vec3 vT; in vec4 vC; in float vD; out vec4 o;
void main(){
  vec4 t=texture(uSpr,vT);
  float al=vC.a; if(al>3.5) al-=4.; bool add=al>1.5; if(add) al-=2.;
  float a=t.a*al; if(a<.004) discard;
  vec3 c=t.rgb*vC.rgb*al;
  float f=1.-exp(-vD*uFogD);
  o=add?vec4(c*(1.-f*.7)*uYs.y,0.):vec4(mix(c,uFog*a,f)*uYs.y,a);
}`;
  const VS_K = `#version 300 es
out vec2 vQ;
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.; vQ=p; gl_Position=vec4(p,1.,1.); }`;
  const FS_K = `#version 300 es
precision highp float;
uniform sampler2D uSky; uniform vec4 uV; uniform vec2 uYs;
in vec2 vQ; out vec4 o;
void main(){
  float x=vQ.x*uV.y, y=(vQ.y*uV.z+uV.w)*uYs.x;
  float az=uV.x+atan(x,1.), el=atan(y,sqrt(1.+x*x));
  o=vec4(textureLod(uSky,vec2(az/6.2831853,1.-(el+.12)/1.25),0.).rgb*uYs.y,1.);
}`;
  /* armas y brazos: malla con color por vértice; aC.a = brillo (0–1) o emisión (2) */
  const VS_V = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
uniform mat4 uP; uniform mat4 uM;
out vec3 vN; out vec3 vP; out vec3 vO; out vec4 vC;
void main(){ vec4 p=uM*vec4(aP,1.); vP=p.xyz; vN=mat3(uM)*aN; vO=aP; vC=aC; gl_Position=uP*p; }`;
  const FS_V = `#version 300 es
precision highp float;
uniform vec3 uAmb; uniform vec3 uKey; uniform vec4 uFl; uniform vec3 uFlC; uniform sampler2D uSky; uniform vec4 uE;
in vec3 vN; in vec3 vP; in vec3 vO; in vec4 vC; out vec4 o;
float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
void main(){
  vec3 N=normalize(vN), V=normalize(-vP), base=vC.rgb;
  if(vC.a>1.5){ o=vec4(base*(.6+uE.y)*uE.z,1.); return; }
  float gs=vC.a, nv=max(dot(N,V),0.);
  base*=.93+.14*h3(floor(vO*520.));
  vec3 Lk=normalize(vec3(-.72,.6,.3));
  float dk=dot(N,Lk), wr=dk*.5+.5, up=N.y*.5+.5;
  vec3 c=base*(uAmb*(.1+.34*up*up)+uKey*(max(dk,0.)*.62+wr*wr*.06));
  vec3 fd=uFl.xyz-vP; float fa=uFl.w/(1.+dot(fd,fd)*26.); vec3 fl=normalize(fd);
  c+=base*uFlC*fa*(max(dot(N,fl),0.)*.9+.1);
  float sh=mix(7.,110.,gs);
  vec3 spc=mix(vec3(1.),base*2.2,gs*.5);
  c+=uKey*spc*pow(max(dot(N,normalize(Lk+V)),0.),sh)*(.06+gs*1.5);
  c+=uFlC*spc*fa*pow(max(dot(N,normalize(fl+V)),0.),sh)*(.2+gs);
  vec3 R=reflect(-V,N);
  vec3 env=textureLod(uSky,vec2((uE.x+atan(R.x,-R.z))/6.2831853,1.-(asin(clamp(R.y,-1.,1.))+.12)/1.25),4.).rgb;
  float fr=pow(1.-nv,4.);
  c+=env*spc*gs*gs*(.3+.7*fr)+uAmb*base*fr*.5;
  o=vec4(c*uE.z,1.);
}`;
  /* posproceso: lo que brilla (a un cuarto), desenfoque separable y composición final */
  const FS_B = `#version 300 es
precision highp float;
uniform sampler2D uS; uniform vec2 uPx;
in vec2 vQ; out vec4 o;
void main(){
  vec2 uv=vQ*.5+.5; vec3 c=vec3(0.);
  for(int i=0;i<4;i++){ vec2 d=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*uPx; vec3 s=texture(uS,uv+d).rgb*2.; c+=s*smoothstep(.72,1.45,max(s.r,max(s.g,s.b))); }
  o=vec4(c*.125,1.);
}`;
  const FS_G = `#version 300 es
precision highp float;
uniform sampler2D uS; uniform vec2 uPx;
in vec2 vQ; out vec4 o;
void main(){
  vec2 uv=vQ*.5+.5;
  vec3 c=texture(uS,uv).rgb*.227+(texture(uS,uv+uPx*1.3846).rgb+texture(uS,uv-uPx*1.3846).rgb)*.3162+(texture(uS,uv+uPx*3.2308).rgb+texture(uS,uv-uPx*3.2308).rgb)*.0703;
  o=vec4(c,1.);
}`;
  /* uG: resplandor, semilla del grano, nitidez, viñeta · uSC: saturación, contraste */
  const FS_C = `#version 300 es
precision highp float;
uniform sampler2D uS; uniform sampler2D uB1; uniform sampler2D uB2; uniform vec4 uG; uniform vec3 uTint; uniform vec2 uSC; uniform vec2 uPx;
in vec2 vQ; out vec4 o;
void main(){
  vec2 uv=vQ*.5+.5; vec3 c=texture(uS,uv).rgb;
  if(uG.z>0.){ vec3 n=texture(uS,uv+vec2(uPx.x,0.)).rgb+texture(uS,uv-vec2(uPx.x,0.)).rgb+texture(uS,uv+vec2(0.,uPx.y)).rgb+texture(uS,uv-vec2(0.,uPx.y)).rgb; c=max(c+(c*4.-n)*uG.z,0.); }
  c*=2.;
  c+=(texture(uB1,uv).rgb*.6+texture(uB2,uv).rgb)*uG.x;
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSC.x); c=max((c-.5)*uSC.y+.5,0.)*uTint;
  c=min(c,.75)+.25*(1.-exp(-max(c-.75,0.)*4.));
  c*=1.-uG.w*smoothstep(.45,1.5,length(vQ*vec2(.92,1.)));
  c+=(fract(sin(dot(gl_FragCoord.xy+uG.y,vec2(12.9898,78.233)))*43758.5453)-.5)*.028;
  o=vec4(c,1.);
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
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance' });
    if (!gl) return false;
    PW = prog(VS_W, FS_W, ['uVP', 'uLmS', 'uTex', 'uLmA', 'uLmL', 'uRefl', 'uCam', 'uFog', 'uFogD', 'uSun', 'uDl', 'uDc', 'uGl', 'uQ', 'uRs']);
    PS = prog(VS_S, FS_S, ['uVP', 'uCam', 'uSpr', 'uFog', 'uFogD', 'uYs']);
    PK = prog(VS_K, FS_K, ['uSky', 'uV', 'uYs']);
    PV = prog(VS_V, FS_V, ['uP', 'uM', 'uAmb', 'uKey', 'uFl', 'uFlC', 'uSky', 'uE']);
    PB = prog(VS_K, FS_B, ['uS', 'uPx']); PG = prog(VS_K, FS_G, ['uS', 'uPx']); PC = prog(VS_K, FS_C, ['uS', 'uB1', 'uB2', 'uG', 'uTint', 'uSC', 'uPx']);
    bufW = gl.createBuffer(); vaoW = vao(bufW, [3, 3, 4]);
    bufD = gl.createBuffer(); vaoD = vao(bufD, [3, 3, 4]); gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.bufferData(gl.ARRAY_BUFFER, dData.byteLength, gl.DYNAMIC_DRAW);
    bufS = gl.createBuffer(); vaoS = vao(bufS, [3, 3, 4]); gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.bufferData(gl.ARRAY_BUFFER, sData.byteLength, gl.DYNAMIC_DRAW);
    bufK = gl.createBuffer(); vaoK = vao(bufK, [3, 3, 4]); gl.bindBuffer(gl.ARRAY_BUFFER, bufK); gl.bufferData(gl.ARRAY_BUFFER, KMAX * 240, gl.DYNAMIC_DRAW);
    bufV = gl.createBuffer(); vaoV = vao(bufV, [3, 3, 4]);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    T = null;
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
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /* ---------- malla estática ---------- */
  function buildWorld() {
    const w = M.w, h = M.h, V = []; let fo = 0; // fo = 1 en celdas a cielo abierto: ahí el suelo se moja
    const v = (x, y, z, tu, tv, l, nx, ny, nz) => { V.push(x, y, z, tu, tv, l, nx, ny, nz, fo); };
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
      const C = M.cell[i], rf = M.rep[C.f] || 1; fo = C.out ? 1 : 0;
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
      const { x0, z0, x1, z1, y0, y1, t } = b, top = b.top === undefined ? t : b.top; fo = 0;
      wall(x1, z0, x1, z1, y0, y1, t, t, [1, 0, 0], z0, z1); wall(x0, z1, x0, z0, y0, y1, t, t, [-1, 0, 0], -z1, -z0);
      wall(x0, z1, x1, z1, y0, y1, t, t, [0, 0, 1], x0, x1); wall(x1, z0, x0, z0, y0, y1, t, t, [0, 0, -1], -x1, -x0);
      if (y1 < 1.2) quad([x0, y1, z0, x0, z0], [x1, y1, z0, x1, z0], [x1, y1, z1, x1, z1], [x0, y1, z1, x0, z1], top, [0, 1, 0]);
    }
    const arr = new Float32Array(V); nW = arr.length / 10;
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

  function setMap(m) {
    M = m; buildWorld(); bake(); nK = 0; kHead = 0;
    gls.fill(0); m.names.forEach((k, i) => { const d = m.D.tex[k], g = d[1] && d[1].gloss; gls[i] = g !== undefined ? g : GLOSS[d[0]] === undefined ? .1 : GLOSS[d[0]]; });
  }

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

  /* ---------- destinos de dibujo ---------- */
  function resize(wCss, hCss, scale) {
    const W = Math.max(2, Math.round(wCss * scale)), H = Math.max(2, Math.round(hCss * scale));
    if (cvs.width !== W || cvs.height !== H) { cvs.width = W; cvs.height = H; }
  }
  function freeTargets() { if (!T) return; T.tex.forEach(x => gl.deleteTexture(x)); T.fb.forEach(x => gl.deleteFramebuffer(x)); T.rb.forEach(x => gl.deleteRenderbuffer(x)); T = null; }
  function targets(W, H) {
    if (T && T.W === W && T.H === H && T.Q === Q) return T;
    freeTargets(); if (Q < 1) return null;
    const t = { W, H, Q, tex: [], fb: [], rb: [] };
    const mkT = (w, h, f) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); t.tex.push(x); return x; };
    const mkR = (w, h, f, s) => { const x = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, x); if (s) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, f, w, h); t.rb.push(x); return x; };
    const mkF = (tex, rbc, rbd) => { const x = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, x); if (tex) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); if (rbc) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rbc); if (rbd) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rbd); t.fb.push(x); return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE ? x : null; };
    const D = gl.DEPTH_COMPONENT24;
    let fmt = gl.RGB10_A2; // diez bits por canal: la escena se guarda a media escala para que las luces puedan pasarse de blanco
    t.sceneT = mkT(W, H, fmt); t.scene = mkF(t.sceneT, null, mkR(W, H, D, 0));
    if (!t.scene) { fmt = gl.RGBA8; t.sceneT = mkT(W, H, fmt); t.scene = mkF(t.sceneT, null, mkR(W, H, D, 0)); }
    const ms = Q >= 3 ? Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0) : 0;
    t.ms = ms > 1 ? mkF(null, mkR(W, H, fmt, ms), mkR(W, H, D, ms)) : null;
    if (Q >= 2) { const k = Q >= 3 ? .5 : .34; t.rw = Math.max(2, Math.round(W * k)); t.rh = Math.max(2, Math.round(H * k)); t.reflT = mkT(t.rw, t.rh, fmt); t.refl = mkF(t.reflT, null, mkR(t.rw, t.rh, D, 0)); }
    t.w1 = Math.max(2, W >> 2); t.h1 = Math.max(2, H >> 2); t.w2 = Math.max(2, W >> 3); t.h2 = Math.max(2, H >> 3);
    t.b1aT = mkT(t.w1, t.h1, gl.RGBA8); t.b1a = mkF(t.b1aT); t.b1bT = mkT(t.w1, t.h1, gl.RGBA8); t.b1b = mkF(t.b1bT);
    t.b2aT = mkT(t.w2, t.h2, gl.RGBA8); t.b2a = mkF(t.b2aT); t.b2bT = mkT(t.w2, t.h2, gl.RGBA8); t.b2b = mkF(t.b2bT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    T = t;
    if (!t.scene || !t.b1a || !t.b1b || !t.b2a || !t.b2b || gl.getError() !== gl.NO_ERROR) { freeTargets(); okPost = false; return null; } // sin posproceso: se dibuja directo, como antes
    return t;
  }
  function setQuality(q) { Q = Math.max(0, Math.min(3, q | 0)); }

  /* ---------- fotograma ---------- */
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
    const v = (x, y, z, tu, tv, l, nx, nz) => { dData[o++] = x; dData[o++] = y; dData[o++] = z; dData[o++] = tu; dData[o++] = tv; dData[o++] = l; dData[o++] = nx; dData[o++] = 0; dData[o++] = nz; dData[o++] = 0; };
    for (const d of M.doors) {
      if (d.open > .97 || o + 120 > dData.length) continue;
      const y0 = d.open * d.h, y1 = d.h, va = 1, vb = 1 - (y1 - y0) / d.h;
      for (const s of [-1, 1]) {
        const off = .5 + s * .045;
        let ax, az, bx, bz, nx, nz;
        if (d.ax === 'x') { ax = d.x + off; bx = ax; az = d.z; bz = d.z + 1; nx = s; nz = 0; } else { ax = d.x; bx = d.x + 1; az = d.z + off; bz = az; nx = 0; nz = s; }
        v(ax, y0, az, 0, va, d.t, nx, nz); v(bx, y0, bz, 1, va, d.t, nx, nz); v(bx, y1, bz, 1, vb, d.t, nx, nz);
        v(ax, y0, az, 0, va, d.t, nx, nz); v(bx, y1, bz, 1, vb, d.t, nx, nz); v(ax, y1, az, 0, vb, d.t, nx, nz);
      }
    }
    return o / 10;
  }

  /* sprites: {x,y,z,w,h,f,r,g,b,a,kind,rot,mir,add}; kind 0 = cartel vertical (x,y,z = centro de la base), 1 = plano en el suelo */
  function spriteMesh(list, cam) {
    const rx = -Math.sin(cam.a), rz = Math.cos(cam.a);
    for (const s of list) { const dx = s.x - cam.x, dz = s.z - cam.z; s.d = dx * dx + dz * dz + (s.kind === 1 ? .02 : 0) - (s.add ? .05 : 0); }
    list.sort((a, b) => b.d - a.d);
    let o = 0; const n = Math.min(list.length, SMAX);
    const put = (x, y, z, tu, tv, s, a) => { sData[o++] = x; sData[o++] = y; sData[o++] = z; sData[o++] = tu; sData[o++] = tv; sData[o++] = s.f.l; sData[o++] = s.r; sData[o++] = s.g; sData[o++] = s.b; sData[o++] = a; };
    for (let i = list.length - n; i < list.length; i++) {
      const s = list[i], f = s.f, a = (s.add ? 2 : 0) + (s.kind === 1 ? 4 : 0) + clamp(s.a, 0, 1), u0 = s.mir ? f.u1 : f.u0, u1 = s.mir ? f.u0 : f.u1;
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
  const VCAM = { x: 0, z: 0, a: -Math.PI / 2 };

  /* una pasada de la escena; mir = −1 la dibuja boca abajo para el reflejo del suelo */
  function scene(cam, env, asp, ns, nd, mir, ex, t, W, H) {
    const th = Math.tan(cam.fov / 2), fine = mir > 0 && Q >= 2;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false);
    gl.useProgram(PK.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texSky); gl.uniform1i(PK.uSky, 0);
    gl.uniform4f(PK.uV, cam.a, asp * th, th, Math.tan(cam.p || 0)); gl.uniform2f(PK.uYs, mir, ex); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PW.p); gl.uniformMatrix4fv(PW.uVP, false, vp); gl.uniform2f(PW.uLmS, 1 / M.w, 1 / M.h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texWorld); gl.uniform1i(PW.uTex, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texLmA); gl.uniform1i(PW.uLmA, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texLmL); gl.uniform1i(PW.uLmL, 2);
    const refl = fine && t && t.refl;
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, refl ? t.reflT : texLmA); gl.uniform1i(PW.uRefl, 3);
    gl.uniform3f(PW.uCam, cam.x, cam.y, cam.z); gl.uniform3fv(PW.uFog, env.fog); gl.uniform1f(PW.uFogD, env.fogD);
    gl.uniform3f(PW.uSun, M.sun ? M.sun.dx : 0, 0, M.sun ? M.sun.dz : 0);
    gl.uniform4fv(PW.uDl, dl4); gl.uniform3fv(PW.uDc, dc3); gl.uniform1fv(PW.uGl, gls);
    gl.uniform4f(PW.uQ, fine ? .05 : 0, refl ? 1 : 0, env.wet || 0, ex); gl.uniform3f(PW.uRs, 1 / W, 1 / H, mir);
    gl.bindVertexArray(vaoW); gl.drawArrays(gl.TRIANGLES, 0, nW);
    if (nd) { gl.bindVertexArray(vaoD); gl.drawArrays(gl.TRIANGLES, 0, nd); }
    // calcomanías y sprites
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.useProgram(PS.p); gl.uniformMatrix4fv(PS.uVP, false, vp); gl.uniform3f(PS.uCam, cam.x, cam.y, cam.z); gl.uniform3fv(PS.uFog, env.fog); gl.uniform1f(PS.uFogD, env.fogD); gl.uniform2f(PS.uYs, mir, ex);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texSpr); gl.uniform1i(PS.uSpr, 0);
    if (nK && mir > 0) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.bindVertexArray(vaoK); gl.drawArrays(gl.TRIANGLES, 0, nK * 6); gl.disable(gl.POLYGON_OFFSET_FILL); }
    if (ns) { gl.bindVertexArray(vaoS); gl.drawArrays(gl.TRIANGLES, 0, ns); }
    gl.bindVertexArray(null); gl.depthMask(true);
  }

  /* arma y brazos: view = { parts:[{first,count,m}], amb, key, flash:[x,y,z,fuerza], flashC, glow, sprites, fov } en espacio de cámara */
  function drawView(view, asp, cam, ex) {
    const f = 1 / Math.tan((view.fov || .96) / 2), n = .02, fa = 6;
    pv.fill(0); pv[0] = f / asp; pv[5] = f; pv[10] = (fa + n) / (n - fa); pv[11] = -1; pv[14] = 2 * fa * n / (n - fa);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    gl.useProgram(PV.p); gl.uniformMatrix4fv(PV.uP, false, pv);
    gl.uniform3fv(PV.uAmb, view.amb); gl.uniform3fv(PV.uKey, view.key); gl.uniform4fv(PV.uFl, view.flash); gl.uniform3fv(PV.uFlC, view.flashC);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texSky); gl.uniform1i(PV.uSky, 0);
    gl.uniform4f(PV.uE, cam.a, view.glow || 0, ex, 0);
    gl.bindVertexArray(vaoV);
    for (const p of view.parts) { gl.uniformMatrix4fv(PV.uM, false, p.m); gl.drawArrays(gl.TRIANGLES, p.first, p.count); }
    if (view.sprites && view.sprites.length) {
      const ns = spriteMesh(view.sprites, VCAM);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sData, 0, ns * 10);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(PS.p); gl.uniformMatrix4fv(PS.uVP, false, pv); gl.uniform3f(PS.uCam, 0, 0, 0); gl.uniform1f(PS.uFogD, 0); gl.uniform2f(PS.uYs, 1, ex);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texSpr); gl.uniform1i(PS.uSpr, 0);
      gl.bindVertexArray(vaoS); gl.drawArrays(gl.TRIANGLES, 0, ns); gl.depthMask(true);
    }
    gl.bindVertexArray(null);
  }
  function loadView(arr) { gl.bindBuffer(gl.ARRAY_BUFFER, bufV); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); }

  function post(t, env) {
    const W = t.W, H = t.H, g = env.grade || {};
    if (t.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.scene); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
    const pass = (P, fb, w, h, tex, px, py) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(P.p); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(P.uS, 0); gl.uniform2f(P.uPx, px, py); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass(PB, t.b1a, t.w1, t.h1, t.sceneT, 1 / W, 1 / H);
    pass(PG, t.b1b, t.w1, t.h1, t.b1aT, 1 / t.w1, 0); pass(PG, t.b1a, t.w1, t.h1, t.b1bT, 0, 1 / t.h1);
    pass(PG, t.b2b, t.w2, t.h2, t.b1aT, 1 / t.w2, 0); pass(PG, t.b2a, t.w2, t.h2, t.b2bT, 0, 1 / t.h2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(PC.p);
    gl.bindTexture(gl.TEXTURE_2D, t.sceneT); gl.uniform1i(PC.uS, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t.b1aT); gl.uniform1i(PC.uB1, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t.b2aT); gl.uniform1i(PC.uB2, 2);
    gl.uniform4f(PC.uG, g.bloom === undefined ? 1 : g.bloom, (performance.now() % 1000) * .37, Q >= 2 ? .1 : 0, g.vig === undefined ? .5 : g.vig);
    const ti = g.tint || [1, 1, 1]; gl.uniform3f(PC.uTint, ti[0], ti[1], ti[2]); gl.uniform2f(PC.uSC, g.sat === undefined ? 1.05 : g.sat, g.con === undefined ? 1.04 : g.con); gl.uniform2f(PC.uPx, 1 / W, 1 / H);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
  }

  function frame(cam, env, sprites, lights, view) {
    const W = cvs.width, H = cvs.height, asp = W / H, t = okPost ? targets(W, H) : null, ex = t ? .5 : 1;
    matVP(cam, asp);
    for (let i = 0; i < 4; i++) { const l = lights[i]; dl4[i * 4] = l ? l.x : 0; dl4[i * 4 + 1] = l ? l.y : 0; dl4[i * 4 + 2] = l ? l.z : 0; dl4[i * 4 + 3] = l ? l.r : .001; dc3[i * 3] = l ? l.c[0] : 0; dc3[i * 3 + 1] = l ? l.c[1] : 0; dc3[i * 3 + 2] = l ? l.c[2] : 0; }
    const ns = spriteMesh(sprites, cam); if (ns) { gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sData, 0, ns * 10); }
    const nd = doorMesh(); if (nd) { gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dData, 0, nd * 10); }
    if (t && t.refl) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.refl); gl.viewport(0, 0, t.rw, t.rh); scene(cam, env, asp, ns, nd, -1, ex, t, t.rw, t.rh); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.ms || t.scene : null); gl.viewport(0, 0, W, H);
    scene(cam, env, asp, ns, nd, 1, ex, t, W, H);
    if (view) drawView(view, asp, cam, ex);
    if (t) post(t, env);
  }

  return { init, loadWorld, loadSprites, loadSky, loadView, setMap, lightAt, decalFloor, decalWall, resize, frame, setQuality, get quality() { return Q; }, get post() { return okPost; }, get gl() { return gl; }, get tris() { return nW / 3; } };
})();
