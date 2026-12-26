// Tinta de gibi: material com sombra chapada + retícula, contorno preto e montador de geometria.
const T = window.THREE;
T.ColorManagement.enabled = false;

export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const SS = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Uniformes compartilhados por todo o mundo
export const U = {
  uTime: { value: 0 }, uSun: { value: new T.Vector3(.4, .8, .3) },
  uLit: { value: new T.Color(1, 1, 1) }, uShade: { value: new T.Color(.6, .6, .8) },
  uNight: { value: 0 }, uFog: { value: new T.Color(.8, .9, 1) }, uFogR: { value: new T.Vector2(70, 210) },
  uGray: { value: 0 }, uWet: { value: 0 }, uWind: { value: 1 }, uPl: { value: new T.Vector3() },
  uDot: { value: 7 }, uPix: { value: .0016 }, uFlash: { value: 0 }, uLuz: { value: 11 },
};
// cada material leva a sua cópia: o estúdio das figurinhas não tem sombra e não pode mexer no mundo
const lights = () => T.UniformsUtils.clone(T.UniformsLib.lights);

export const GLSL_FIN = `
uniform vec3 uFog; uniform vec2 uFogR; uniform float uGray; uniform float uFlash;
vec3 fin(vec3 c, float d){
  c = mix(c, uFog, smoothstep(uFogR.x, uFogR.y, d));
  c += uFlash * .35;
  float l = dot(c, vec3(.3,.59,.11));
  return mix(c, vec3(smoothstep(.0,1.,l)), uGray);
}`;
const GLSL_LIMB = `
attribute vec4 aFx; uniform float uTime; uniform float uWind;
#ifdef LIMB
attribute vec4 aPiv; uniform float uSwing; uniform float uTail;
#endif
void limb(inout vec3 p, inout vec3 n){
#ifdef LIMB
  float a = aPiv.w;
  if(a > 5.){ float r = uTail*(a-10.), c = cos(r), s = sin(r); p -= aPiv.xyz;
    p = vec3(c*p.x-s*p.y, s*p.x+c*p.y, p.z); n = vec3(c*n.x-s*n.y, s*n.x+c*n.y, n.z); p += aPiv.xyz; }
  else if(abs(a) > .01){ float r = uSwing*a, c = cos(r), s = sin(r); p -= aPiv.xyz;
    p = vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z); n = vec3(n.x, c*n.y-s*n.z, s*n.y+c*n.z); p += aPiv.xyz; }
#endif
  if(aFx.x > 11.5 && aFx.x < 12.5){ float w = sin(uTime*1.7 + p.x*.35 + p.z*.27) * aFx.y * uWind; p.x += w; p.z += w*.5; }
}`;

const VS = `
#include <common>
#include <shadowmap_pars_vertex>
${GLSL_LIMB}
varying vec3 vN, vW, vC; varying vec4 vFx; varying float vD;
void main(){
  vec3 p = position, n = normal; limb(p, n);
  mat4 m = modelMatrix;
  vC = color;
  #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC *= instanceColor;
  #endif
  vec4 worldPosition = m * vec4(p, 1.);
  vN = normalize(mat3(m) * n);
  vec3 transformedNormal = normalize(mat3(viewMatrix) * vN);
  #include <shadowmap_vertex>
  vW = worldPosition.xyz; vFx = aFx;
  vec4 mv = viewMatrix * worldPosition; vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FS = `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 uSun, uLit, uShade, uPl; uniform float uNight, uWet, uDot, uTime, uLuz, uBri;
varying vec3 vN, vW, vC; varying vec4 vFx; varying float vD;
#ifdef GHOST
uniform float uAlpha;
#endif
${GLSL_FIN}
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vno(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 N = normalize(vN), c = vC; float glow = 0., flat_ = 0.; float ty = floor(vFx.x+.5);
  vec3 ink = vec3(.10,.08,.13);
  float near_ = 1. - smoothstep(35., 95., vD);
  if((ty == 2. || ty == 5. || ty == 6. || ty == 10.) && N.y < .4){ c *= ty == 10. ? .86 : 1.; ty = 0.; }   // desenho de chão não sobe pela lateral
  if(ty == 1. || ty == 8.){                       // janelas
    vec2 id = floor(vFx.yz), f = fract(vFx.yz);
    vec2 a = ty == 1. ? vec2(.24,.26) : vec2(.12,.30);
    vec2 q = max(a - f, f - (1. - a*vec2(1.,.75))); float d = max(q.x, q.y);
    float w = fwidth(vFx.y)*1.2 + .02;
    float seed = h21(id + vFx.w*17.);
    vec3 glass = mix(vec3(.45,.72,.86), vec3(.30,.52,.72), step(.5, fract(f.x*1.3+f.y*.9+seed)));
    float on = step(.42, seed) * smoothstep(.25,.6,uNight);
    if(d < 0.){ c = mix(glass, seed > .75 ? vec3(1.,.72,.42) : vec3(1.,.9,.5), on); glow = on;
      if(abs(f.x-.5) < .03) c = mix(c, ink, near_); }
    else if(d < .035 + w*.4) c = mix(c, ink, .35 + .55*near_);
    else if(ty == 8. && f.y < .12) c *= .82;
  } else if(ty == 2.){                            // calçadão de ondas
    vec2 q = vW.x > 400. ? vW.zx : vW.xz; float w = sin(q.x*.55)*1.05, s = fract((q.y + w)/2.9);
    float e = fwidth((q.y + w)/2.9)+.004;
    float k = smoothstep(.0,e,s) * (1.-smoothstep(.5,.5+e,s));
    c = mix(vec3(.96,.95,.91), vec3(.20,.19,.24), k); flat_ = 1.;
    c *= 1. - .07*step(.82, h21(floor(vW.xz*3.)))*near_;
  } else if(ty == 3.){                            // tijolinho
    vec2 u = vFx.yz*vec2(1.6,3.2); u.x += .5*mod(floor(u.y),2.); vec2 f = fract(u);
    float m = step(f.x,.07)+step(f.y,.12); c = mix(c*(.88+.24*h21(floor(u))), c*.72, min(m,1.)*near_);
  } else if(ty == 4.){ glow = smoothstep(.2,.55,uNight); }          // lâmpada
  else if(ty == 14.){                             // microlâmpadas de Natal
    vec2 id = floor(vFx.yz); float s = h21(id+vFx.w), ac = smoothstep(.1,.5,uNight), tw = .5+.5*sin(uTime*(2.+s*3.)+s*40.);
    vec3 k = vFx.w < 1. ? vec3(1.,.92,.62) : vFx.w < 2. ? .6+.4*cos(6.283*(s+vec3(0.,.33,.67))) : vFx.w < 3. ? vec3(.42,1.,.48) : vec3(.55,.85,1.);
    float on = step(length(fract(vFx.yz)-.5), .33)*near_; c = mix(c, k, max(on, (1.-near_)*.45*ac)); glow = max(on*(.3+.7*ac)*(.55+.45*tw), (1.-near_)*.5*ac); }
  else if(ty == 13.) glow = .85;                                   // sempre aceso
  else if(ty == 5.){                              // chão: grama, areia, pedra
    flat_ = 1.; float n1 = vno(vW.xz*.16), n2 = vno(vW.xz*.55+9.);
    c *= .93 + .10*smoothstep(.505, .535, n1*.65+n2*.35);
    vec2 g = vW.xz*1.15, id = floor(g), f = fract(g)-.5; float r = h21(id);
    if(r > .80 && near_ > 0.){ f += (vec2(h21(id+3.),h21(id+7.))-.5)*.5;
      float tuft = vFx.y > .5 ? smoothstep(.055,.03,length(f)) : smoothstep(.03,.012,abs(abs(f.x)*1.6-(f.y+.12)))*step(-.12,f.y)*step(f.y,.10);
      c = mix(c, c*.62, tuft*near_); }
  } else if(ty == 6.){ flat_ = 1.; c *= .97+.06*step(.86,h21(floor(vW.xz*2.3)))*near_; }   // asfalto
  else if(ty == 7.){ float s = fract(vFx.y), e = fwidth(vFx.y)*.7+.001; c = mix(c, vec3(.98,.96,.92), smoothstep(.5-e,.5+e,s)*(1.-smoothstep(1.-e,1.,s))); }                        // listras
  else if(ty == 9.){                              // paetês
    vec2 g = vFx.yz*vec2(8.,8.); g.x += .5*mod(floor(g.y),2.); vec2 id = floor(g); float s = h21(id+vFx.w);
    float tw = .5+.5*sin(uTime*2.5+s*40.+vW.x*3.);
    vec3 rb = .55+.45*cos(6.283*(s+vec3(0.,.33,.67)));
    c = mix(vC, rb, step(.45,s)*.8); c = mix(c, vec3(1.), step(.97,tw)*.8);
    c *= smoothstep(.62,.45,length(fract(g)-.5))*.35+.65;
  } else if(ty == 10.){                           // pedra portuguesa
    flat_ = 1.; vec2 g = vW.xz*.9; vec2 f = abs(fract(g)-.5);
    float k = 1.-smoothstep(.20,.24+fwidth(g.x)*.7,f.x+f.y), pt = 1.-smoothstep(18.,46.,vD); c = mix(c, c*.82, k*pt);
    c *= 1. - .045*step(.8,h21(floor(vW.xz*4.)))*pt;
  } else if(ty == 11.){                           // azulejos coloridos
    vec2 id = floor(vFx.yz); vec2 f = fract(vFx.yz); float s = h21(id+vFx.w);
    c = .62+.38*cos(6.283*(s+vec3(0.,.33,.67))); c = mix(c, vec3(1.), step(.7,h21(id*1.7)));
    if(min(f.x,f.y) < .07) c = mix(c, ink, .7*near_);
  }
  if(vW.y < -.6 && flat_ > .5){ // luz que dança no fundo do mar
    vec2 q = vW.xz*.55; float t = uTime*.7, w1 = abs(sin(q.x+sin(q.y*1.3+t)+t*.6)), w2 = abs(sin(q.y*1.1+sin(q.x*1.2-t)-t*.5)); c *= 1. + .34*pow(1.-min(w1,w2),6.)*(1.-smoothstep(4.,26.,-vW.y))*near_; }
  float sh = getShadowMask(), ndl = dot(N, uSun);
  float l = min(smoothstep(-.02,.07,ndl), sh);
  float pl = smoothstep(uLuz,1.,distance(vW, uPl)) * uNight;
  vec3 lit = uLit, shd = uShade; shd = mix(shd, max(shd, vec3(.80,.70,.62)), pl*.75); lit = mix(lit, max(lit, vec3(.96,.86,.74)), pl*.75);
  #ifdef SUAVE
    shd = mix(shd, vec3(dot(shd, vec3(.33))), .42)*1.1;          // pele na sombra não fica cinza-azulada
  #endif
  if(flat_ > .5) c *= 1. - uWet*.24;
  vec3 a = c*lit, b = c*shd;
  // retícula: bolinhas de sombra na meia-luz
  vec2 gp = mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot; float dd = length(fract(gp)-.5);
  float rad = flat_ > .5 ? 0. : .46*(1.-smoothstep(.06,.55,ndl));
  float dots = smoothstep(rad+.08, rad-.08, dd)*step(.02,rad);
  vec3 V = normalize(cameraPosition - vW); float solo = 1. - flat_, borda = 1. - max(dot(N, V), 0.);
  #ifdef SUAVE
    float fd = .30, fk = .04;                      // gente e bichos: retícula discreta, volume em degradê
    a *= mix(1., .90 + .13*smoothstep(.1,.95,ndl), solo);
  #else
    float fd = .58, fk = .08;
    a *= mix(1., .94 + .08*smoothstep(.1,.95,ndl), solo);
  #endif
  b *= mix(1., .93 + .09*N.y, solo);               // o céu clareia o que olha para cima
  vec3 o = mix(b, mix(a, b, dots*fd), l);
  float dk = (1.-l)*smoothstep(.30,.16,dd); o *= 1. - fk*dk;
  o += lit*smoothstep(.62,.95,borda)*solo*(.05+.13*l)*near_;                       // fio de luz na beirada
  o += lit*uBri*smoothstep(.955,.975,dot(N, normalize(uSun + V)))*l*solo;          // brilho de desenho animado
  o = mix(o, c*1.05, glow);
  o = fin(o, vD);
  #ifdef GHOST
    gl_FragColor = vec4(o, uAlpha);
  #else
    gl_FragColor = vec4(o, 1.);
  #endif
}`;

const VO = `
${GLSL_LIMB}
attribute vec3 aSn; uniform float uPix; uniform float uW; varying float vD;
void main(){
  vec3 p = position, n = aSn; limb(p, n);
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix;
  #endif
  vec4 w = m * vec4(p, 1.); vec3 wn = normalize(mat3(m)*n);
  float d = -(viewMatrix * w).z;
  w.xyz += wn * min(max(d,1.5)*uPix, .10) * uW;
  vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv;
}`;
const FO = `
uniform vec3 uInk; varying float vD; ${GLSL_FIN}
#ifdef GHOST
uniform float uAlpha;
#endif
void main(){ vec3 c = fin(uInk, vD*1.15);
  #ifdef GHOST
  gl_FragColor = vec4(c, uAlpha);
  #else
  gl_FragColor = vec4(c, 1.);
  #endif
}`;
const INK = { value: new T.Color(.09, .07, .13) };

export function inkMats({ limb = false, ghost = false, width = 1, suave = false, uni = {} } = {}) {
  const defines = {}; if (suave) defines.SUAVE = 1; if (limb) defines.LIMB = 1; if (ghost) defines.GHOST = 1;
  const own = { uSwing: { value: 0 }, uTail: { value: 0 }, uAlpha: { value: ghost ? .62 : 1 }, uBri: { value: 0 }, ...uni };
  const main = new T.ShaderMaterial({ uniforms: { ...lights(), ...U, ...own }, vertexShader: VS, fragmentShader: FS, defines, vertexColors: true, lights: true, transparent: ghost });
  const line = new T.ShaderMaterial({ uniforms: { ...U, ...own, uInk: INK, uW: { value: width } }, vertexShader: VO, fragmentShader: FO, defines, side: T.BackSide, transparent: ghost });
  return { main, line, uni: own };
}
export const WORLD = inkMats();
export const THIN = inkMats({ width: .6 });

// ---------- primitivas ----------
const cache = new Map();
function prim(key, make) {
  let q = cache.get(key); if (q) return q;
  let g = make(); const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv ? g.attributes.uv.array : new Float32Array(p.length / 3 * 2);
  const idx = g.index ? Array.from(g.index.array) : Array.from({ length: p.length / 3 }, (_, i) => i);
  const map = new Map(), s = new Float32Array(p.length), ks = [];
  for (let i = 0; i < p.length; i += 3) { const k = Math.round(p[i] * 500) + ',' + Math.round(p[i + 1] * 500) + ',' + Math.round(p[i + 2] * 500); ks.push(k); let a = map.get(k); if (!a) map.set(k, a = { x: 0, y: 0, z: 0, seen: new Set() }); const nk = Math.round(n[i] * 40) + ',' + Math.round(n[i + 1] * 40) + ',' + Math.round(n[i + 2] * 40); if (!a.seen.has(nk)) { a.seen.add(nk); a.x += n[i]; a.y += n[i + 1]; a.z += n[i + 2]; } }
  ks.forEach((k, i) => { const a = map.get(k), l = Math.hypot(a.x, a.y, a.z) || 1; s[i * 3] = a.x / l; s[i * 3 + 1] = a.y / l; s[i * 3 + 2] = a.z / l; });
  q = { p: Float32Array.from(p), n: Float32Array.from(n), s, uv: Float32Array.from(uv), i: idx }; cache.set(key, q); return q;
}
const P = {
  box: () => prim('b', () => new T.BoxGeometry(1, 1, 1)),
  sph: s => prim('s' + s, () => new T.SphereGeometry(1, s, Math.max(4, Math.round(s * .7)))),
  cyl: (k, s) => prim('c' + k + '_' + s, () => new T.CylinderGeometry(k, 1, 1, s)),
  cone: s => prim('k' + s, () => new T.ConeGeometry(1, 1, s)),
  tor: (t, s, a) => prim('t' + t + '_' + s + '_' + a, () => new T.TorusGeometry(1, t, 6, s, a)),
  half: s => prim('h' + s, () => new T.SphereGeometry(1, s, Math.max(3, s >> 1), 0, Math.PI * 2, 0, Math.PI / 2)),
};
// folha: losango arredondado com nervura, bem mais leve que uma esfera achatada
P.folha = () => prim('folha', () => { const n = 8, o = [], v = [], uv = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283; o.push([Math.sin(a) * (1 - .25 * Math.abs(Math.cos(a))), 0, Math.cos(a)]); } for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; v.push(0, s, 0, ...(s > 0 ? a : b), ...(s > 0 ? b : a)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; });
const rgbCache = new Map();
export function rgb(h) { if (Array.isArray(h)) return h; let c = rgbCache.get(h); if (!c) { const k = new T.Color(h); rgbCache.set(h, c = [k.r, k.g, k.b]); } return c; }

const E = new T.Euler(), M4 = new T.Matrix4();
export class Geo {
  constructor(limb = false) { this.P = []; this.N = []; this.S = []; this.C = []; this.F = []; this.V = limb ? [] : null; this.I = []; this.J = []; this.base = null; this.q = 1; } // q: capricho nas curvas
  at(x, y, z, ry = 0, s = 1) { this.base = { x, y, z, c: Math.cos(ry), s: Math.sin(ry), k: s }; return this; }
  off() { this.base = null; return this; }
  // o: {rx,ry,rz, sl:sem contorno, fx:[t,a,b,c], win:[tipo,larg,alt,seed], c2, piv:[x,y,z,amp]}
  add(q, x, y, z, sx, sy, sz, color, o = {}) {
    const v0 = this.P.length / 3, n = q.p.length / 3; E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); const e = M4.makeRotationFromEuler(E).elements;
    const c1 = rgb(color), c2 = o.c2 ? rgb(o.c2) : null, fx = o.fx, b = this.base, pv = o.piv, win = o.win;
    let P3 = pv; if (pv && b) P3 = [b.x + (pv[0] * b.c + pv[2] * b.s) * b.k, b.y + pv[1] * b.k, b.z + (-pv[0] * b.s + pv[2] * b.c) * b.k, pv[3]];
    for (let i = 0; i < n; i++) {
      const j = i * 3; let px = q.p[j] * sx, py = q.p[j + 1] * sy, pz = q.p[j + 2] * sz;
      let nx = q.n[j] / sx, ny = q.n[j + 1] / sy, nz = q.n[j + 2] / sz; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const ux = q.s[j], uy = q.s[j + 1], uz = q.s[j + 2];
      let X = e[0] * px + e[4] * py + e[8] * pz + x, Y = e[1] * px + e[5] * py + e[9] * pz + y, Z = e[2] * px + e[6] * py + e[10] * pz + z;
      let NX = e[0] * nx + e[4] * ny + e[8] * nz, NY = e[1] * nx + e[5] * ny + e[9] * nz, NZ = e[2] * nx + e[6] * ny + e[10] * nz;
      let SX = e[0] * ux + e[4] * uy + e[8] * uz, SY = e[1] * ux + e[5] * uy + e[9] * uz, SZ = e[2] * ux + e[6] * uy + e[10] * uz;
      if (b) { let t = X * b.c + Z * b.s; Z = (-X * b.s + Z * b.c) * b.k + b.z; X = t * b.k + b.x; Y = Y * b.k + b.y; t = NX * b.c + NZ * b.s; NZ = -NX * b.s + NZ * b.c; NX = t; t = SX * b.c + SZ * b.s; SZ = -SX * b.s + SZ * b.c; SX = t; }
      this.P.push(X, Y, Z); this.N.push(NX, NY, NZ); if (o.sl) this.S.push(0, 0, 0); else this.S.push(SX, SY, SZ);
      if (c2) { const t = q.p[j + 1] + .5; this.C.push(lerp(c2[0], c1[0], t), lerp(c2[1], c1[1], t), lerp(c2[2], c1[2], t)); } else this.C.push(c1[0], c1[1], c1[2]);
      if (win) { const side = Math.abs(q.n[j]) > .5, top = Math.abs(q.n[j + 1]) > .5; if (top) this.F.push(0, 0, 0, 0); else this.F.push(win[0], q.uv[i * 2] * Math.max(1, Math.round((side ? sz : sx) / win[1])), q.uv[i * 2 + 1] * Math.max(1, Math.round(sy / win[2])), win[3]); }
      else if (fx) { if (fx[0] === 9 || fx[0] === 7 || fx[0] === 14) this.F.push(fx[0], q.uv[i * 2] * fx[1], q.uv[i * 2 + 1] * (fx[2] || 1), fx[3] || 0); else this.F.push(fx[0], fx[1] || 0, fx[2] || 0, fx[3] || 0); }
      else this.F.push(0, 0, 0, 0);
      if (this.V) { if (P3) this.V.push(P3[0], P3[1], P3[2], P3[3]); else this.V.push(0, 0, 0, 0); }
    }
    for (const i of q.i) { this.I.push(i + v0); if (!o.sl) this.J.push(i + v0); } return this; // J: só o que leva contorno
  }
  box(x, y, z, w, h, d, c, o) { return this.add(P.box(), x, y, z, w, h, d, c, o); }          // centro
  bot(x, y, z, w, h, d, c, o) { return this.add(P.box(), x, y + h / 2, z, w, h, d, c, o); }  // apoiado
  sg(n) { return n < 6 ? n : Math.round(n * this.q); } // até 5 lados é de propósito (orelha, bico)
  sph(x, y, z, rx, ry, rz, c, o = {}) { return this.add(P.sph(this.sg(o.seg || 12)), x, y, z, rx, ry, rz, c, o); }
  cyl(x, y, z, r, h, c, o = {}) { return this.add(P.cyl(o.top === undefined ? 1 : o.top, this.sg(o.seg || 10)), x, y, z, r, h, o.rz2 || r, c, o); }
  cone(x, y, z, r, h, c, o = {}) { return this.add(P.cone(this.sg(o.seg || 10)), x, y, z, r, h, o.rz2 || r, c, o); }
  tor(x, y, z, r, t, c, o = {}) { return this.add(P.tor(Math.round(t / r * 100) / 100, this.sg(o.seg || 16), o.arc || Math.PI * 2), x, y, z, r, r, r, c, o); }
  half(x, y, z, rx, ry, rz, c, o = {}) { return this.add(P.half(this.sg(o.seg || 12)), x, y, z, rx, ry, rz, c, o); }
  folha(x, y, z, rx, ry, rz, c, o) { return this.add(P.folha(), x, y, z, rx, ry, rz, c, o); }
  face(x, y, z, w, h, c, o) { return this.add(prim('face', () => new T.PlaneGeometry(1, 1)), x, y, z, w, h, 1, c, { sl: 1, ...o }); } // um lado só, virado para +z
  geom(key, make, x, y, z, s, c, o = {}) { return this.add(prim(key, make), x, y, z, s, s, s, c, o); }
  // barra entre dois pontos
  bar(a, b, r, c, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); const ry = Math.atan2(dx, dz), rx = Math.acos(clamp(dy / L, -1, 1));
    return this.add(P.cyl(1, o.seg || 6), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, L, r, c, { ...o, rx, ry });
  }
  quad(x, y, z, w, d, c, o) { // retângulo no chão
    const v = this.P.length / 3, k = rgb(c), f = (o && o.fx) || [0, 0, 0, 0];
    [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].forEach(([a, b]) => { this.P.push(x + a, y, z + b); this.N.push(0, 1, 0); this.S.push(0, 1, 0); this.C.push(...k); this.F.push(f[0], f[1] || 0, f[2] || 0, f[3] || 0); if (this.V) this.V.push(0, 0, 0, 0); });
    this.I.push(v, v + 2, v + 1, v, v + 3, v + 2); return this;
  }
  build() {
    const g = new T.BufferGeometry(); const f = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k));
    f('position', this.P, 3); f('normal', this.N, 3); f('aSn', this.S, 3); f('color', this.C, 3); f('aFx', this.F, 4); if (this.V) f('aPiv', this.V, 4);
    const A = this.P.length / 3 > 65535 ? Uint32Array : Uint16Array; g.setIndex(new T.BufferAttribute(new A(this.I), 1)); g.computeBoundingSphere(); if (this.J.length < this.I.length * .97) g.userData.linha = new T.BufferAttribute(new A(this.J), 1); return g;
  }
  mesh(mats = WORLD, { line = true, cast = true, receive = true } = {}) { return inkMesh(this.build(), mats, { line, cast, receive }); }
}
export function inkMesh(g, mats = WORLD, { line = true, cast = true, receive = true } = {}) {
  const m = new T.Mesh(g, mats.main); m.castShadow = cast; m.receiveShadow = receive;
  if (line) {
    let l = g; const J = g.userData.linha; if (J) { l = new T.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(J); l.boundingSphere = g.boundingSphere; g.addEventListener('dispose', () => l.dispose()); } // o contorno pula o que é liso
    const o = new T.Mesh(l, mats.line); o.matrixAutoUpdate = false; m.add(o); m.userData.line = o; }
  return m;
}
export const P_HALF = () => P.half(14);
export { T };
