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
  uTime: { value: 0 }, uPisca: { value: 1 }, uSun: { value: new T.Vector3(.4, .8, .3) },
  uLit: { value: new T.Color(1, 1, 1) }, uShade: { value: new T.Color(.6, .6, .8) },
  uNight: { value: 0 }, uFog: { value: new T.Color(.8, .9, 1) }, uFogR: { value: new T.Vector2(70, 210) },
  uGray: { value: 0 }, uFolha: { value: null }, uTeto: { value: null }, uTetoP: { value: new T.Vector4(0, 0, 26, -9999) }, uWet: { value: 0 }, uWind: { value: 1 }, uPl: { value: new T.Vector3() },
  uNuv: { value: 0 }, uFino: { value: 1 }, uDot: { value: 7 }, uPix: { value: .0016 }, uFlash: { value: 0 }, uMar: { value: .2 }, uPico: { value: new T.Vector4(0, 0, 0, 0) }, uLuz: { value: 11 }, uTq: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }, uTk: { value: [0, 0, 0] }, uFar: { value: new T.Vector4(0, 0, 0, 0) }, uFarD: { value: new T.Vector3(0, 0, 1) }, // uFar: onde está a lanterna e a força dela · uTq/uTk: onde alguém encostou na folhagem e com que força
};
// cada material leva a sua cópia: o estúdio das figurinhas não tem sombra e não pode mexer no mundo
const lights = () => T.UniformsUtils.clone(T.UniformsLib.lights);

export const GLSL_FIN = `
uniform vec3 uFog; uniform vec2 uFogR; uniform float uGray; uniform float uFlash;
vec3 fin(vec3 c, float d){
  c = mix(c, uFog, smoothstep(uFogR.x, uFogR.y, d));
  c = clamp(c + uFlash * .35, 0., 1.);
  float l = dot(c, vec3(.3,.59,.11));
  vec3 g = clamp(mix(vec3(l), c, 1.10), 0., 1.); g = mix(g, g*g*(3.-2.*g), .15);   // cor de gibi novo: um pouco mais viva e contrastada
  return mix(g, vec3(smoothstep(.0,1.,l)), uGray);
}`;
const GLSL_LIMB = `
attribute vec4 aFx; uniform float uTime; uniform float uWind; uniform vec4 uTq[3]; uniform float uTk[3];
#ifdef LIMB
attribute vec4 aPiv; uniform float uSwing; uniform float uTail;
#endif
#ifdef RODA
attribute vec4 aPiv; uniform float uSwing, uTail, uBal, uVira; uniform vec2 uInc;   // uVira: as rodas da frente viram; uInc: a carroceria empina e pende; aPiv: o eixo da roda e 1/raio
#endif
#ifdef DOBRA
uniform float uDob, uDobY;
#endif
#ifdef MOLA
uniform vec3 uMola; uniform vec2 uMolaY; uniform float uMolaV;
#endif
void limb(inout vec3 p, inout vec3 n){
#ifdef MOLA
  { float w = clamp((p.y - uMolaY.x)/(uMolaY.y - uMolaY.x), 0., 1.3); w *= w*.55 + .45; vec3 o = uMola*w; float g = dot(uMola.xz, uMola.xz)*w*w*.75; p += o; p.y += uMolaY.y < uMolaY.x ? g : -g; p.x += sin(uTime*10. + p.y*12. + p.z*5.)*uMolaV*w; p.z += cos(uTime*8.7 + p.y*10.)*uMolaV*w*.6; }   // a raiz fica presa, a ponta segue a mola
#endif
#ifdef DOBRA
  { float w = smoothstep(uDobY + .055, uDobY - .055, p.y)*uDob, c = cos(w), s = sin(w); vec2 e = vec2(p.y - uDobY, p.z); p.y = uDobY + c*e.x - s*e.y; p.z = s*e.x + c*e.y; n = vec3(n.x, c*n.y - s*n.z, s*n.y + c*n.z); }   // joelho e cotovelo de quem brinca
#endif
#ifdef RODA
  if(aPiv.w > .01){ float r = uSwing*aPiv.w, c = cos(r), s = sin(r), R = 1./aPiv.w, y0 = aPiv.y - R*(1. - .055*uTail), h = R*.45;
    p -= aPiv.xyz; p = vec3(p.x, c*p.y - s*p.z, s*p.y + c*p.z) + aPiv.xyz; n = vec3(n.x, c*n.y - s*n.z, s*n.y + c*n.z);
    float k = clamp((y0 + h - p.y)/h, 0., 1.)*min(uTail, 1.6); p.x += (p.x - aPiv.x)*.30*k*k; p.z += (p.z - aPiv.z)*.07*k; p.y = max(p.y, y0);
    if(aPiv.z > .05 && uVira != 0.){ float cv = cos(uVira), sv = sin(uVira); vec2 e = p.xz - aPiv.xz; p.xz = aPiv.xz + vec2(cv*e.x + sv*e.y, cv*e.y - sv*e.x); n.xz = vec2(cv*n.x + sv*n.z, cv*n.z - sv*n.x); } }   // o peso achata o pneu embaixo e ele engorda para os lados
  else p.y += uBal + p.z*uInc.x + p.x*uInc.y;   // só a carroceria balança; a roda não sai do chão
#endif
#ifdef LIMB
  p.y *= 1. + .007*sin(uTime*2.2 + modelMatrix[3].x*.4);   // respira
  float a = aPiv.w;
  if(a > 1.5 && a < 4.){ float q = fract(uTime*(.21 + aFx.y*.06) + aFx.y); p = mix(aPiv.xyz, p, step(.970, q)); }   // pálpebra: só aparece na piscada
  else
  if(a > 5.){ float r = uTail*(a-10.); if(aFx.x > 20.5 && aFx.x < 21.5){ float u = length(p - aPiv.xyz)/max(aPiv.y, .05); r *= .30 + u*.85; r += .10*u*sin(uTime*2.7 - u*3.2); }   // rabo de gato: a ponta vem depois
    float c = cos(r), s = sin(r); p -= aPiv.xyz;
    p = vec3(c*p.x-s*p.y, s*p.x+c*p.y, p.z); n = vec3(c*n.x-s*n.y, s*n.x+c*n.y, n.z); p += aPiv.xyz; }
  else if(abs(a) > .01){ float r = uSwing*a, c, s;
    if(aFx.x < .5 && aFx.z > 0.){ float q = aPiv.y - aFx.z, w = smoothstep(q + aFx.z*.22, q - aFx.z*.22, p.y), d = aFx.w > 0. ? max(0., r)*1.25*aFx.w : -(.16*step(.02, abs(uSwing)) + max(0., -r)*.75)*-aFx.w;   // joelho dobra para trás, cotovelo para a frente
      d *= w; c = cos(d); s = sin(d); vec3 e = vec3(p.x, p.y - q, p.z - aPiv.z); p.y = q + c*e.y - s*e.z; p.z = aPiv.z + s*e.y + c*e.z; n = vec3(n.x, c*n.y - s*n.z, s*n.y + c*n.z); }
    if(aFx.x > 20.5 && aFx.x < 21.5){ float q = aPiv.y*.50, w = smoothstep(.150, .085, aFx.z), d = (max(0., r)*1.35 - max(0., -r)*.35)*w; c = cos(d); s = sin(d); vec3 e = vec3(p.x, p.y - q, p.z - aPiv.z); p.y = q + c*e.y - s*e.z; p.z = aPiv.z + s*e.y + c*e.z; n = vec3(n.x, c*n.y - s*n.z, s*n.y + c*n.z); }   // patinha dobra quando fica para trás
    c = cos(r); s = sin(r); p -= aPiv.xyz;
    p = vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z); n = vec3(n.x, c*n.y-s*n.z, s*n.y+c*n.z); p += aPiv.xyz; }
#endif
  #ifdef FOLHA
  { float w = sin(uTime*1.7 + p.x*.35 + p.z*.27)*aFx.w*uWind; p.x += w + sin(uTime*3.1 + p.x*2.3 + p.y*1.7)*aFx.w*.45*uWind; p.z += w*.5;
    for(int i = 0; i < 3; i++) if(uTk[i] > .01){ vec3 d = p - uTq[i].xyz; float f = uTk[i]*(1. - smoothstep(uTq[i].w*.4, uTq[i].w, length(d))); if(f > 0.){ p += f*.15*vec3(sin(uTime*31. + p.y*4. + p.x*2.), .5*sin(uTime*37. + p.x*5.), cos(uTime*27. + p.z*4.)); if(i == 0) p.xz += normalize(d.xz + 1e-4)*f*.2; } } }
  #endif
  if(aFx.x > 11.5 && aFx.x < 12.5){ float w = sin(uTime*1.7 + p.x*.35 + p.z*.27) * aFx.y * uWind; p.x += w; p.z += w*.5;
    for(int i = 0; i < 3; i++) if(uTk[i] > .01){ vec3 d = p - uTq[i].xyz; float f = uTk[i]*(1. - smoothstep(uTq[i].w*.4, uTq[i].w, length(d)));   // alguém encostou: treme e se abre
      if(f > 0.){ p += f*.15*vec3(sin(uTime*31. + p.y*4. + p.x*2.), .5*sin(uTime*37. + p.x*5.), cos(uTime*27. + p.z*4.)); if(i == 0) p.xz += normalize(d.xz + 1e-4)*f*.2; } } }
}`;

const VS = `
#include <common>
#include <shadowmap_pars_vertex>
${GLSL_LIMB}
varying vec3 vN, vW, vC; varying vec4 vFx; varying float vD;
#ifdef FOLHA
uniform vec3 uSun;
#endif
#ifdef SUAVE
attribute vec4 aC2, aC3; varying vec4 vC2, vC3; varying float vSem;
#endif
void main(){
  vec3 p = position, n = normal; limb(p, n);
  #ifdef SUAVE
    vC2 = aC2; vC3 = aC3; vSem = fract(modelMatrix[3].x*.037 + modelMatrix[3].z*.053);
  #endif
  mat4 m = modelMatrix;
  vC = color.rgb;
  #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC *= instanceColor;
  #endif
  vec4 worldPosition = m * vec4(p, 1.);
  vN = normalize(mat3(m) * n);
  vec3 transformedNormal = normalize(mat3(viewMatrix) * vN);
  #ifdef FOLHA
    worldPosition.xyz += uSun*3.2;   // a copa não faz sombra picada nela mesma; a dos prédios continua valendo
  #endif
  #include <shadowmap_vertex>
  #ifdef FOLHA
    worldPosition.xyz -= uSun*3.2;
  #endif
  vW = worldPosition.xyz; vFx = aFx;
  vec4 mv = viewMatrix * worldPosition; vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

// altura do que cobre cada ponto enquanto chove (o mapa é feito em teto.js)
export const GLSL_TETO = `uniform highp sampler2D uTeto; uniform vec4 uTetoP; // xy: centro, z: meia largura, w: de que altura foi olhado
  float teto(vec2 q){ if(uTetoP.w < -900.) return -9999.; vec2 u = (q - uTetoP.xy)/(2.*uTetoP.z); u = vec2(u.x, -u.y) + .5; if(min(u.x,u.y) < 0. || max(u.x,u.y) > 1.) return -9999.; return uTetoP.w - 190.*dot(texture2D(uTeto, u), vec4(1./16777216., 1./65536., 1./256., 1.)*(255./256.)); }`;
const FS = `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#if NUM_SPOT_LIGHT_SHADOWS > 0
uniform vec4 uFar; uniform vec3 uFarD;
#endif
uniform float uFino;
float sombraSol(){
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(!receiveShadow) return 1.; DirectionalLightShadow d = directionalLightShadows[0]; vec4 q = vDirectionalShadowCoord[0]; vec3 s = q.xyz/q.w; s.z += d.shadowBias; if(s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1.) return 1.;
    vec2 t = d.shadowRadius/d.shadowMapSize; float v = texture2DCompare(directionalShadowMap[0], s.xy + vec2(-t.x,-t.y), s.z) + texture2DCompare(directionalShadowMap[0], s.xy + vec2(t.x,-t.y), s.z) + texture2DCompare(directionalShadowMap[0], s.xy + vec2(-t.x,t.y), s.z) + texture2DCompare(directionalShadowMap[0], s.xy + t, s.z);
    if(v < .5 || v > 3.5 || uFino < .5) return v*.25; return getShadow(directionalShadowMap[0], d.shadowMapSize, d.shadowBias, d.shadowRadius, q);   // as quatro pontas concordam: nem precisa olhar o meio
  #else
    return 1.;
  #endif
}
${GLSL_TETO}
uniform vec3 uSun, uLit, uShade, uPl; uniform float uNight, uWet, uDot, uTime, uLuz, uBri, uNuv;
varying vec3 vN, vW, vC; varying vec4 vFx; varying float vD;
#ifdef GHOST
uniform float uAlpha;
#endif
${GLSL_FIN}
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vno(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
#ifndef SUAVE
vec3 lasca(vec2 p){   // pedaços com quina: x o tom de cada um, y a distância até a quina, z o lado que pega luz
  vec2 i = floor(p), f = fract(p), m = vec2(0.), id = vec2(0.); float a = 9., b = 9.;
  for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)), r = g + .12 + .76*vec2(h21(i + g), h21(i + g + 17.3)) - f; float d = max(abs(r.x + r.y*.28)*1.05, abs(r.y - r.x*.22)*.92); if(d < a){ b = a; a = d; m = r; id = i + g; } else if(d < b) b = d; }
  return vec3(h21(id + 3.7), b - a, clamp(.5 + .62*(-m.y*.8 + m.x*.45), 0., 1.)); }
#endif
#ifdef SUAVE
varying vec4 vC2, vC3; varying float vSem; uniform float uPisca;
const vec3 TR = vec3(.20,.085,.070);                                                     // traço marrom do rosto
float dentro(float d, float e){ return 1. - smoothstep(-e, e, d); }
float elp(vec2 p, vec2 c, vec2 r){ return (length((p-c)/r)-1.)*min(r.x,r.y); }
float trc(vec2 p, vec2 a, vec2 b, float w){ vec2 d = b-a; float t = clamp(dot(p-a,d)/dot(d,d),0.,1.); return length(p-a-d*t) - w*(1.-t*.88); }   // pincelada que afina
float abre(){ float t = fract(uTime*.21 + vSem); return mix(1., smoothstep(.0,.014,abs(t-.5)), uPisca); }
// m: a partir do centro do olho, x para fora do rosto; s: lado; g: gato (aro na cor do olho e pupila enorme)
vec3 olho(vec3 c, vec2 m, float s, vec2 r, vec3 iris, float ab, bool g, bool cil, float e){
  float cx = m.x/r.x;
  if(ab < .3){ float y = m.y + r.y*.30 - cx*cx*r.y*.46; c = mix(c, TR, dentro(max(abs(y)*.80 - r.y*(.12 - .05*cx*cx), abs(m.x) - r.x*.98), e)); if(cil) c = mix(c, TR, dentro(min(trc(m, vec2(r.x*.86,.02*r.y), vec2(r.x*1.28,-.16*r.y), r.x*.085), trc(m, vec2(r.x*.62,-.14*r.y), vec2(r.x*.92,-.42*r.y), r.x*.08)), e)); return c; }
  vec2 R = vec2(r.x, r.y*ab), v = m/R, X = vec2(s*m.x, m.y); float d = elp(m, vec2(0.), R), al = smoothstep(-.25, .80, v.y);
  c = mix(c, TR, dentro(d - r.x*(g ? .10 + .07*al : mix(.028, .15, al)), e));
  if(cil) for(int i = 0; i < 3; i++){ float a = .22 + .36*float(i); vec2 k = vec2(cos(a), sin(a)); c = mix(c, TR, dentro(trc(m, k*R*1.06, k*R*1.06 + vec2(.36 - .07*float(i), .16 + .05*float(i))*r.x, r.x*.095), e)); }
  vec3 o; float py = v.y;
  if(g){ o = mix(min(iris*1.10 + .10, vec3(1.)), iris*.80, smoothstep(-.55, .95, py)); vec2 pc = vec2(-r.x*.05, .0); float dp = elp(m, pc, R*vec2(.80,.82)); o = mix(o, mix(vec3(.36,.20,.13), vec3(.075,.040,.045), smoothstep(-.95, -.05, py)), dentro(dp, e)); }
  else { o = mix(vec3(1.,.995,.985), vec3(.80,.76,.86), smoothstep(.30, 1., py)); vec2 pc = vec2(-r.x*.06, -r.y*.02); float di = elp(m, pc, R*vec2(.74,.80));
    vec3 ir = mix(iris*1.75 + vec3(.10,.05,.02), iris*.62, smoothstep(-.80, .55, py)); ir = mix(ir, iris*.38, smoothstep(-r.x*.17, 0., di)); o = mix(o, ir, dentro(di, e)); o = mix(o, vec3(.075,.040,.045), dentro(elp(m, pc, R*vec2(.44,.48)), e)); }
  o = mix(o, vec3(1.), dentro(elp(X, vec2(-.25,.34)*R, R*.285), e)); o = mix(o, g ? mix(vec3(.62,.86,.92), vec3(1.), .25) : vec3(1.), .92*dentro(elp(X, vec2(.30,-.34)*R, R*.125), e)); o = mix(o, vec3(1.), .38*dentro(elp(X, vec2(.30,.30)*R, R*.085), e));
  return mix(c, o, dentro(d, e));
}
vec3 caraGato(vec3 c, vec3 p){
  float e = length(fwidth(p))*.50 + 1e-4, id = floor(vC2.a*255.+.5), so = floor(vC3.a*255.+.5), s = p.x < 0. ? -1. : 1.; vec3 Q = vC2.rgb, E = vC3.rgb, T = mix(TR, c*.30, .35);
  vec2 q = vec2(abs(atan(p.x, p.z))*.30, p.y), z = vec2(abs(p.x), atan(p.y, p.z)), m = vec2(abs(p.x), p.y); float n = vno(p.xy*34. + p.z*21.) - .5;
  // orelha: miolo rosa com tufinho claro
  vec2 ax = normalize(vec2(.078,.232)), oe = m - vec2(.184,.156); float u = dot(oe, ax)/.2448, w = dot(oe, vec2(ax.y,-ax.x)); bool orelha = p.y > .150 && u > .12;
  if((id == 3. || id == 6.) && p.y > .13) c = mix(c, Q, smoothstep(.02, .30, u + n*.14)*step(.05, m.x));
  if(id == 1. && !orelha){ float t = z.y + n*.20, d = min(min(z.x - .021*smoothstep(.52,.90,t) + .004, abs(z.x - .062 - .012*(t-1.)) - .0190*smoothstep(.66,1.05,t) + .004), abs(z.x - .124 - .016*(t-1.)) - .0180*smoothstep(.84,1.2,t) + .004);
    d = max(d, (t - 2.7)*.2); d = min(d, min(trc(q, vec2(.50,.010), vec2(.300,-.012), .022), trc(q, vec2(.50,-.078), vec2(.318,-.066), .020))); c = mix(c, Q, .90*dentro(d + n*.005, e + .0020)); }
  if(id == 2.){ vec3 k = (p - vec3(.165,.115,.045))/vec3(.150,.165,.21); float d = (length(k) - 1.)*.15 + n*.010; if(p.x > .06 && orelha) d = -1.; c = mix(c, Q, dentro(d, e + .003)); }
  if(id == 3.) c = mix(c, Q, .92*smoothstep(1.12, .45, length((q - vec2(0.,-.045))/vec2(.215,.165)) + n*.12));
  if(id == 5.){ vec2 k = p.xy - vec2(0.,.150); float a = atan(k.x, k.y); c = mix(c, Q, dentro(length(k) - .026*(1. + .42*cos(a*5.)), e)); }
  if(orelha && p.z > .004 - .045*u){ float iw = .080*pow(max(1. - u, 0.), .72); vec3 r = mix(vec3(1.,.80,.76), vec3(.96,.56,.58), smoothstep(.15,.85,u)); r = mix(r, c, .12); c = mix(c, r, dentro(abs(w) - iw, .005 + e)*smoothstep(.17,.23,u)); float tf = .36 + .17*abs(fract(w*19. + .25) - .5)*2. - abs(w + .010)*2.9; c = mix(c, mix(vC, vec3(1.,.97,.92), .72), dentro((u - tf)*.25, .004 + e)*smoothstep(.13,.26,u + abs(w)*.6)*smoothstep(.074,.060,abs(w))); }
  if(p.z < .02 || orelha) return c;
  c = mix(c, vec3(1.,.42,.40), .40*smoothstep(1., .15, length((q - vec2(.205,-.066))/vec2(.062,.042))));   // bochecha corada
  vec2 o0 = vec2(.1285,.012); bool dorme = so == 1.; float ab = dorme ? 0. : abre(); c = olho(c, q - o0, s, vec2(.0725,.0800), E, ab, true, false, e);
  { vec2 k = q - vec2(.122,.132); float a = k.x/.034; c = mix(c, T, .82*dentro(max(abs(k.y + k.x*.18 + .012*a*a) - .0052*(1. - .6*a*a), abs(k.x) - .034), e)); }   // sobrancelha
  // focinho: nariz, boquinha em w e sorriso
  vec2 x = vec2(q.x, p.y); float yn = x.y + .052, nz = (length(vec2(x.x/(.0315*(1. - .30*smoothstep(.006,-.018,yn))), (yn + x.x*x.x*3.)/.0175)) - 1.)*.0175; float yb = -.0905;
  if(!dorme){ float w = .0560, b = max(elp(x, vec2(0., yb - .008), vec2(w, .0720)), x.y - (yb - .006 - .030*sin(min(x.x/.072, 1.)*3.14159)));                       // boca aberta: some por baixo do w
    c = mix(c, T, dentro(b - .0056, e)); vec3 bc = mix(vec3(.58,.17,.18), vec3(.34,.08,.10), smoothstep(yb - .065, yb - .012, x.y)); bc = mix(bc, vec3(1.,.58,.58), dentro(elp(x, vec2(0., yb - .078), vec2(.038,.036)), e)); bc = mix(bc, vec3(1.), dentro(trc(x, vec2(.0325, yb - .028), vec2(.0290, yb - .052), .0078), e)); c = mix(c, bc, dentro(b, e)); }
  { vec2 k = x - vec2(.0355, yb); float a = max(abs(length(k*vec2(1.,1.18)) - .0360) - .0050, k.y - .004); a = min(a, max(x.x - .0044, max(x.y + .062, yb - x.y))); c = mix(c, T, dentro(a, e)); }
  c = mix(c, T, dentro(nz - .0042, e)); c = mix(c, mix(vec3(.95,.45,.47), vec3(1.,.66,.64), smoothstep(-.010,.012,yn)), dentro(nz, e)); c = mix(c, vec3(1.,.90,.88), .8*dentro(elp(vec2(p.x, yn), vec2(-.010,.0070), vec2(.0080,.0034)), e));
  for(int i = 0; i < 3; i++){ vec2 b = vec2(.098 + .017*float(i), -.098 + .017*mod(float(i),2.)); c = mix(c, T, .40*dentro(length(x - b) - .0030, e)); }
  return c;
}
vec3 peloGato(vec3 c, vec3 p){
  float id = floor(vC2.a*255.+.5), pt = floor(vC3.a*255.+.5), e = length(fwidth(p))*.5 + .003, n = vno(p.xy*22. + p.z*19.) - .5; vec3 Q = vC2.rgb;   // pt: 1 corpo, 2 pata, 3 rabo
  if(id == 1.){ float k = pt == 1. ? p.z*8.4 + .15*sin(p.y*16.) : p.y*(pt == 2. ? 13. : 9.5) + (pt == 2. ? p.z*3. : 0.), f = abs(fract(k + n*.14) - .5), L = pt == 1. ? .30*smoothstep(.20,.40,p.y) : pt == 2. ? .22*smoothstep(.085,.13,p.y)*smoothstep(-.10,.03,(p.x < 0. ? -p.x : p.x) - .055) : .24*smoothstep(.36,.42,p.y); c = mix(c, Q, .90*smoothstep(L + .035, L - .035, f)*step(.02, L)); }
  if(id == 2. && pt == 1.){ float k = vno(p.xz*vec2(6.4,5.2) + p.y*3.1 + 4.7) + n*.10; c = mix(c, Q, smoothstep(.545,.565,k)*smoothstep(.17,.23,p.y)); }
  if(id == 2. && pt == 3.) c = mix(c, Q, smoothstep(.62,.66,p.y + n*.05));
  if(id == 3.) c = mix(c, Q, pt == 1. ? .30*smoothstep(-.10,-.26,p.z) : pt == 2. ? smoothstep(.20,.09,p.y + n*.05) : 1.);
  if(id == 6. && pt == 3.) c = mix(c, Q, smoothstep(.50,.60,p.y + n*.08));
  if(id == 4.){ float k = pt == 3. ? p.y*7. : (p.z + .32)*9.5; vec3 h = .62 + .42*cos(6.283*(clamp(floor(k),0.,5.)/6.6 + vec3(0.,.67,.33))); if(pt != 2.) c = mix(c, h, .92*smoothstep(.15,.20,p.y)); }
  if(id == 5.){ vec2 g = vec2(atan(p.x, p.y - .30)*4.2, p.z*9.) , f = fract(g) - .5; float a = atan(f.x, f.y), h = h21(floor(g) + 3.); if(h > .45 && pt == 1.) c = mix(c, Q, 1. - smoothstep(-.02,.03, length(f) - .19*(1. + .42*cos(a*5.)))); if(pt == 3.) c = mix(c, Q, smoothstep(.66,.72,p.y)); }
  if(pt == 2. && p.y < .062){ float x = abs(abs(abs(p.x) - .098) - .0190); c = mix(c, mix(TR, c*.4, .3), .85*dentro(max(x - .0030, max(.012 - p.y, (p.y - .050) + x*2.)), length(fwidth(p))*.4)*smoothstep(-.02,.02, p.z > 0. ? p.z - .19 : p.z + .13)); }   // dedinhos
  return c;
}
vec3 caraGente(vec3 c, vec3 p){
  float e = length(fwidth(p))*.50 + 1e-4, F = floor(vC3.a*255.+.5), s = p.x < 0. ? -1. : 1., lum = dot(c, vec3(.33)); if(p.z < .02) return c; bool cil = mod(F,2.) > .5, ri = mod(floor(F/2.),2.) > .5, cego = mod(floor(F/4.),2.) > .5; vec3 H = vC2.rgb, T = mix(TR, c*.25, .25);
  vec2 q = vec2(abs(atan(p.x, p.z))*.33, p.y), x = vec2(q.x*s, p.y); float an = floor(vC2.a*255.+.5)/255.;
  { vec2 k = q - vec2(.212,-.074); c = mix(c, lum < .42 ? c*vec3(1.32,.86,.80) : vec3(1.,.47,.44), (lum < .42 ? .62 : .46)*smoothstep(1., .10, length(k/vec2(.074,.050)))); vec2 h = vec2(k.x*s, k.y); h.x -= h.y*.45; c = mix(c, mix(c*.72, vec3(.86,.26,.28), .5), .55*dentro(max(abs(abs(abs(h.x) - .011) - .011) - .0026, abs(h.y) - .014), e)); }
  c = mix(c, c*vec3(.86,.62,.56), .60*dentro(max(abs(length(x - vec2(0.,-.040)) - .0205) - .0032, x.y + .046), e)); c = mix(c, mix(c, vec3(1.), .55), dentro(elp(x, vec2(-.006,-.026), vec2(.0095,.0065)), e));   // narizinho
  if(!cego){ c = olho(c, q - vec2(.1330,.022), s, vec2(.0605,.0700), vC3.rgb, abre(), false, cil, e); }
  { vec2 k = q - vec2(.134,.134 + .012*an); k.y += k.x*(.10 + .30*(an - .5)); float a = k.x/.062, y = k.y - .020*(1. - a*a); c = mix(c, H, dentro(max(abs(y) - (cil ? .0065 : .0105)*(1. - .45*a*a), abs(a) - 1.)*.8, e)*(cego ? 0. : 1.)); }   // sobrancelha
  float m = q.x;
  if(ri){ float tp = -.1130 + 2.0*m*m, bt = -.1970 + 12.2*m*m, d = max(x.y - tp, (bt - x.y)*.70); c = mix(c, T, dentro(d - .0062, e)); vec3 b = mix(vec3(.62,.17,.19), vec3(.38,.09,.12), smoothstep(-.19,-.12,x.y)); b = mix(b, vec3(1.,.55,.56), dentro(elp(x, vec2(0.,-.198), vec2(.047,.034)), e)); b = mix(b, vec3(1.,.995,.97), dentro(max(tp - .0205 - x.y, m - .066), e)); c = mix(c, b, dentro(d, e)); }
  else { float y = x.y + .150 - 5.2*m*m; c = mix(c, T, dentro(max(abs(y)*.86 - .0060*(1. - .5*m/.07), m - .070), e)); }
  return c;
}
#endif
#ifdef FOLHA
uniform sampler2D uFolha;
#endif
void main(){
  #ifdef FOLHA
    vec4 fo = texture2D(uFolha, vFx.yz); if(fo.a < mix(.5, .20, smoothstep(10., 70., vD))) discard;
  #endif
  vec3 N = normalize(vN), c = vC; float glow = 0., flat_ = 0., liso = 0.; float ty = floor(vFx.x+.5);
  #ifdef FOLHA
    c *= fo.rgb; liso = 1.;
  #endif
  vec3 ink = vec3(.10,.08,.13);
  float near_ = 1. - smoothstep(35., 95., vD);
  #ifndef SUAVE
  if(ty == 5. && N.y < .90 && vFx.y < .5){                  // morro: a mata e a pedra se encontram num recorte de verdade, e a pedra é lascada, com risco de água
    float t = clamp((c.g - c.r + .08)/.38, 0., 1.), ng = vno(vW.xz*.45 + vW.y*.35)*.6 + vno(vW.zx*1.7 - vW.y*1.1)*.4, t2 = smoothstep(.42, .54, t + (ng - .5)*.75*smoothstep(.90, .80, N.y));
    if(t > .01 && t < .99) c += (t2 - t)*vec3(-.23, .15, -.17);
    float pe = (1. - t2)*smoothstep(.86, .70, N.y);
    if(pe > .01){ vec2 w = abs(N.xz); float a = smoothstep(.40, .60, w.x/(w.x + w.y + 1e-4)), k = 1. - smoothstep(70., 190., vD), y = vW.y + .9*(vno(vW.xz*.22) - .5);
      vec3 r = c; r = mix(r, vec3(dot(r, vec3(.34)))*vec3(1.05, 1., .97), .42); r *= .92 + .22*vno(vec2(vW.x + vW.z, y*.7)*.06 + 4.);
      float hh = a > .5 ? vW.z : vW.x + 7.3, la = a > .5 ? 1. - (1. - a)*2. : 1. - a*2., tr = vno(vec2(hh*.09, y*.07) + 3.); vec2 qq = vec2(hh*.24 + .8*(vno(vec2(hh*.3, y*.10)) - .5), y*.085 + .35*(vno(vec2(hh*.21, 7.)) - .5)); vec3 p = uFino > .5 ? lasca(qq) : vec3(.5); float q1 = smoothstep(.36, .60, tr)*(.35 + .65*la);
      r *= 1. + k*la*(.15*(p.x - .5) + .20*(p.z - .5)); r *= 1. - k*q1*.40*smoothstep(.050, .010, p.y); r *= 1. + k*q1*.18*smoothstep(.15, .05, p.y)*smoothstep(.55, .85, p.z);
      if(uFino > .5 && vD < 46.){ float k2 = 1. - smoothstep(20., 46., vD); vec3 p2 = lasca(vec2(hh*.62 + .5*vno(vec2(hh, y)*.7), y*.30)); float m2 = smoothstep(.50, .68, vno(vec2(hh*.20, y*.13) + 21.))*la; r *= 1. + k2*la*(.07*(p2.x - .5) + .08*(p2.z - .5)) - k2*m2*.22*smoothstep(.055, .012, p2.y); r *= 1. + k2*.10*(vno(vec2(hh*3.1, y*2.3)) - .5); }
      float ri = vno(vec2(hh*.42, y*.030 + 2.)), rj = vno(vec2(hh*1.25 + 9., y*.05)); r *= 1. - .26*smoothstep(.52, .74, ri)*smoothstep(.80, .45, N.y) - .12*smoothstep(.60, .78, rj);
      c = mix(c, r, pe); }
    else if(t2 > .5 && N.y < .86) c *= 1. - .16*smoothstep(.48, .60, vno(vW.xz*.50 + vW.y*.6)) + .07*smoothstep(.55, .7, vno(vW.zx*1.3 + vW.y)*near_);   // encosta verde com manchas de mato
  }
  #endif
  if((ty == 2. || ty == 5. || ty == 6. || ty == 10.) && N.y < .4){ c *= ty == 10. ? .86 : 1.; ty = 0.; }   // desenho de chão não sobe pela lateral
  if(ty == 1. || ty == 8.){                       // fachada: janelas com reflexo, cortina, floreira e, às vezes, um gato
    vec2 id = floor(vFx.yz), f = fract(vFx.yz), lo = ty == 1. ? vec2(.24,.26) : vec2(.12,.30), hi = 1. - lo*vec2(1.,.75);
    vec2 q = max(lo - f, f - hi); float d = max(q.x, q.y), w = fwidth(vFx.y)*1.2 + .008, sd = floor(vFx.w + .5), est = mod(sd, 4.);
    float s1 = h21(id + sd*.137), s2 = h21(id*1.7 + sd*.231 + 4.1), on = step(.42, s1) * smoothstep(.25,.6,uNight), dt_ = 1. - smoothstep(22., 60., vD);
    vec3 moldura = est < 2. ? vec3(1.,.98,.93) : mix(vC, vec3(1.), .62);
    if(d < 0.){ vec2 u = (f - lo)/(hi - lo); float e = w*1.6;
      vec3 v = mix(vec3(.27,.56,.77), vec3(.66,.90,.97), u.y*u.y*.6 + u.y*.4);
      float g = fract(u.x*.75 + u.y*.5 + s1); v += .15*(smoothstep(.34-e,.34+e,g) - smoothstep(.56-e,.56+e,g) + smoothstep(.63-e,.63+e,g) - smoothstep(.69-e,.69+e,g));
      v = mix(v, (s1 > .75 ? vec3(1.,.72,.42) : vec3(1.,.90,.52))*(.84 + .2*u.y), on);
      if(s2 < .30){ float k = abs(u.x-.5) + .05*u.y; vec3 t = .74 + .26*cos(6.283*(s1*3. + vec3(0.,.33,.67))); v = mix(v, t*(.92 + .08*sin(u.x*52.)*dt_)*mix(1., .92, on), smoothstep(.31-e,.31+e,k)); }
      else if(s2 < .48){ float k = .34 + s1*.4; v = mix(v, vec3(.98,.95,.87)*(1. - .16*step(fract(u.y*11.), .22)*dt_)*mix(1., .95, on), smoothstep(k-e, k+e, u.y)); }
      else if(s2 > .93 && dt_ > 0.){ vec2 p = (u - vec2(.32,0.))*vec2(1.35,1.7), m = vec2(abs(p.x)-.105, p.y-.66);   // gato na janela
        float k = min(min(length((p - vec2(0.,.17))*vec2(1.25,.9)) - .24, length(p - vec2(0.,.50)) - .175), max(abs(m.x)*1.7 + m.y - .13, -m.y-.06));
        vec3 pl_ = s1 < .33 ? vec3(1.,.66,.28) : s1 < .66 ? vec3(.36,.34,.42) : vec3(1.,.97,.92); v = mix(v, ink, step(k,.028)*dt_); v = mix(v, pl_, step(k,0.)*dt_); v = mix(v, s1 < .33 || s1 > .66 ? ink : vec3(1.,.86,.3), step(length(vec2(abs(p.x)-.07, p.y-.52)), .026)*dt_); }
      v *= 1. - .20*(1. - smoothstep(.0,.13,1.-u.y)); c = mix(v, moldura*.96, step(abs(f.x-.5), .017)); glow = max(on, .30); liso = 1.; }
    else if(d < .042) c = moldura;
    else { float r = d - .042; float k = 1. - .5*smoothstep(0., .5, vD*.011);
      if(est < 1.) c *= 1. + .05*step(.5, fract(vFx.z*.5));
      else if(est < 2.) c *= 1. - .09*step(fract(f.y*5.), .07)*dt_;
      else if(est < 3.){ float b = min(f.x, 1.-f.x); c = mix(c, mix(c, vec3(1.), .30), step(b, .055)); c *= 1. - .16*step(abs(b-.062), .008)*dt_; }
      else c *= 1. - .08*step(abs(f.x-.5), (hi.x-lo.x)*.5+.042);
      if(dt_*uFino > 0.) c *= 1. + .045*(step(.55, vno(vFx.yz*vec2(1.3,1.7) + sd)) - .5)*dt_;
      if(ty == 8. && f.y < .10) c = mix(c, moldura, .8); else { c = mix(c, mix(c, vec3(1.), .45), step(f.y, .042)); c *= 1. - .20*step(abs(f.y-.050), .008)*dt_; }
      float sx = max(lo.x - f.x, f.x - hi.x), sy = lo.y - f.y;                                                 // peitoril e a sombra dele
      if(sx < .078){ c *= 1. - .16*step(.11, sy)*step(sy, .16); if(sy > .042 && sy < .11) c = moldura; }
      c = mix(c, ink, step(r, .007 + w*.55)*(.30 + .55*near_)); if(sx < .086 && sy > .036 && sy < .12) c = mix(c, ink, step(min(min(abs(sy-.042), abs(sy-.112)), .086-sx), .004 + w*.35)*near_*.8); }
    if(ty == 1. && s2 > .60 && s2 < .72){ float sx = max(lo.x - f.x, f.x - hi.x), y = f.y - lo.y, t = .05 + .022*sin(f.x*64. + s1*20.) + .012*sin(f.x*131.);    // floreira
      if(sx < .05 && y < t && y > -.13){ if(y > -.055){ float h = h21(floor(f*vec2(24.,28.)) + id); c = mix(vec3(.24,.62,.32), vec3(.38,.76,.36), step(.5,h)); if(h > .70) c = s1 < .5 ? vec3(1.,.42,.62) : vec3(1.,.82,.25); } else c = vec3(.90,.48,.28)*(1. - .2*step(y,-.11)); if(t - y < .012 || y < -.122) c = mix(c, ink, near_*.8); glow = 0.; liso = 0.; } }
  } else if(ty == 19.){                           // 0 grade de ferro, 1 cobogó, 2 azulejo, 3 telha
    vec2 q = vFx.yz, f = fract(q) - .5; float m = floor(vFx.w + .5), e = fwidth(q.x) + .004, k = 1. - smoothstep(.25, .9, e);
    if(m < .5){ float b = max(1. - smoothstep(.10, .10 + e, abs(f.x)), max(step(.92, q.y), step(q.y, .08))); c = mix(c*.60, vec3(.19,.19,.26), mix(.34, b, k)); }
    else if(m < 1.5){ vec2 a = max(abs(f) - .17, 0.); float d = length(a) - .17; c = mix(c, c*mix(.34, .55, f.y + .5), (1. - smoothstep(0., e, d))*max(k, .55)); c *= 1. - .16*k*step(.46, max(abs(f.x), abs(f.y))); }
    else if(m < 2.5){ vec2 g = abs(f) - .5; float r1 = length(g), r = length(f), a = atan(f.y, f.x), p = max(smoothstep(.055, .055 - e, abs(r1 - .36)), smoothstep(.02, .02 - e, r - .17 - .075*cos(a*4.))); p = max(p, smoothstep(.10, .10 - e, r1)); vec3 w = vec3(.97,.98,1.)*(.95 + .05*h21(floor(q))); c = mix(w, c, mix(.36, p, k)); c *= 1. - .12*k*step(.485, max(abs(f.x), abs(f.y))); }
    else { float s = sin((f.x + .5)*3.1416), t = h21(floor(q)); c *= mix(.94, .70 + .40*s + .10*(t - .5), k); c *= 1. - .30*k*smoothstep(.40, .5, f.y); }
  } else if(ty == 15.){                           // vitrine: prateleiras com coisinhas atrás do vidro
    vec2 id = floor(vFx.yz), f = fract(vFx.yz); float e = fwidth(vFx.y) + .004, sd = floor(vFx.w + .5)*.37, a = step(.5, f.y), y = fract(f.y*2.), s = h21(id + sd + a*5.3), t = h21(id*2.3 + sd + a*3.1);
    vec3 k = .64 + .36*cos(6.283*(s + vec3(0.,.33,.67))); vec2 p = vec2((f.x-.5)*1.15, (y-.09)*.85); c = mix(vec3(.98,.86,.64), vec3(1.,.95,.80), y);
    float m = t < .3 ? length(p - vec2(0.,.21)) - .20 : t < .6 ? max(abs(p.x) - .22, abs(p.y-.18) - .18) : t < .85 ? min(max(abs(p.x) - .13, abs(p.y-.17) - .17), max(abs(p.x) - .055, abs(p.y-.40) - .10)) : min(length(p - vec2(-.16,.14)) - .13, length(p - vec2(.17,.17)) - .16);
    c = mix(c, ink, 1. - smoothstep(.022, .022+e, m)); c = mix(c, k*(1. + .18*step(p.x+p.y*.4, 0.)), 1. - smoothstep(0., e, m)); if(y < .09) c = vec3(.76,.50,.32)*(1. - .35*step(.075, y));
    c = mix(vec3(.84,.79,.68), c, near_); float g = fract(vFx.y*.42 + f.y*.34 + sd); c += .14*(step(.30,g) - step(.46,g) + step(.51,g) - step(.55,g)); c *= 1. - .22*smoothstep(.10,.0,1.-f.y); glow = .42 + .45*smoothstep(.2,.55,uNight); liso = 1.;
  } else if(ty == 2.){                            // calçadão de ondas
    vec2 q = vW.x > 652. ? vW.zx : vW.xz; float w = sin(q.x*.55)*1.05, s = fract((q.y + w)/2.9);
    float e = fwidth((q.y + w)/2.9)+.004;
    float k = smoothstep(.0,e,s) * (1.-smoothstep(.5,.5+e,s));
    c = mix(vec3(.96,.95,.91), vec3(.20,.19,.24), k); flat_ = 1.;
    c *= 1. - .07*step(.82, h21(floor(vW.xz*3.)))*near_;
  } else if(ty == 3.){                            // tijolinho
    vec2 u = vFx.yz*vec2(1.6,3.2); u.x += .5*mod(floor(u.y),2.); vec2 f = fract(u);
    float m = step(f.x,.07)+step(f.y,.12); c = mix(c*(.88+.24*h21(floor(u))), c*.72, min(m,1.)*near_);
  } else if(ty == 4.){ glow = smoothstep(.2,.55,uNight); }          // lâmpada
  else if(ty == 14.){                             // microlâmpadas de Natal
    vec2 id = floor(vFx.yz); float s = h21(id+floor(vFx.w*8.+.5)/8.), ac = smoothstep(.1,.5,uNight), tw = .5+.5*sin(uTime*(2.+s*3.)+s*40.);
    vec3 k = vFx.w < 1. ? vec3(1.,.92,.62) : vFx.w < 2. ? .6+.4*cos(6.283*(s+vec3(0.,.33,.67))) : vFx.w < 3. ? vec3(.42,1.,.48) : vec3(.55,.85,1.);
    float on = step(length(fract(vFx.yz)-.5), .33)*near_; c = mix(c, k, max(on, (1.-near_)*.45*ac)); glow = max(on*(.3+.7*ac)*(.55+.45*tw), (1.-near_)*.5*ac); }
  else if(ty == 17.){ float t = fract(uTime/18. + vFx.z*.5), on = vFx.y < .5 ? step(.5, t) : vFx.y < 1.5 ? step(.41, t)*step(t, .5) : step(t, .41); c *= mix(.20, 1.1, on); glow = on; liso = 1.; }   // semáforo: verde, amarelo, vermelho
  else if(ty == 18.){ float t = abs(fract(vFx.y*.125) - .5)*2.; glow = .84; c *= .90 + .16*smoothstep(.25, .85, t); if(N.y > .6) c *= 1. + .16*(vno(vW.xz*7.) - .5)*near_; }   // dentro do túnel, aceso, com a luz em manchas
  else if(ty == 13.) glow = .85;                                   // sempre aceso
  else if(ty == 5.){                              // chão: grama, areia, pedra
    flat_ = 1.; float n1 = vno(vW.xz*.16), n2 = vno(vW.xz*.55+9.);
    c *= .93 + .10*smoothstep(.505, .535, n1*.65+n2*.35);
    vec2 g = vW.xz*1.15, id = floor(g), f = fract(g)-.5; float r = h21(id);
    if(r > .80 && near_ > 0.){ f += (vec2(h21(id+3.),h21(id+7.))-.5)*.5;
      float tuft = vFx.y > .5 ? smoothstep(.055,.03,length(f)) : smoothstep(.03,.012,abs(abs(f.x)*1.6-(f.y+.12)))*step(-.12,f.y)*step(f.y,.10);
      c = mix(c, c*.62, tuft*near_);
      if(r > .955 && c.g > c.r*1.12 && c.g > c.b*1.12){ float a = atan(f.y, f.x), l = length(f), k = .075 + .028*cos(a*5.); c = mix(c, r > .985 ? vec3(1.,.62,.80) : r > .97 ? vec3(1.,.90,.42) : vec3(1.), smoothstep(k+.02, k, l)*near_); c = mix(c, vec3(1.,.72,.2), smoothstep(.034,.022,l)*near_); } }
    if(vFx.y < .5 && uFino > 0. && vC.g > vC.r*1.12 && vC.g > vC.b*1.12){ float k = 1. - smoothstep(9., 30., vD); if(k > 0.){ vec2 p = vW.xz; float t = vno(p*1.1)*4., b1 = vno(vec2(p.x*8.5 + t, p.y*2.8)), b2 = vno(vec2(p.x*3.1 - p.y*7.3, p.y*2.2 + p.x*1.1 + t)); c *= 1. + .13*k*(smoothstep(.58,.80,b1) - smoothstep(.40,.18,b2)); } }   // capim penteado
    if(vFx.y > .5){                               // areia: ondinhas do vento, conchas, faixa molhada e a onda que sobe e desce
      vec2 p = vW.xz; float k = 1. - smoothstep(10., 32., vD), seca = smoothstep(.13, .26, vW.y);
      if(k > 0. && uFino > 0.){
        float u = p.y*1.9 + p.x*.45 + 3.4*vno(p*.22) + .9*vno(p*.95+5.), w = fwidth(u), s = abs(fract(u)-.5)*2., m = smoothstep(.40,.60, vno(p*.10+2.))*k*(1.-smoothstep(.22,.5,w))*mix(.35, 1., seca);
        c *= 1. - .075*smoothstep(.60-w, .84+w, s)*m + .04*smoothstep(.34, .06, s)*m;
        c *= 1. + .09*(vno(mat2(.8,.6,-.6,.8)*p*19.) - .5)*(1. - smoothstep(4., 12., vD));
        vec2 g2 = p*.62, i2 = floor(g2), f2 = (fract(g2) - .3 - .4*vec2(h21(i2+11.), h21(i2+17.)))*1.62; float q = h21(i2+23.);
        if(q > .74 && vW.y > .05 && vW.y < 1.16){ float a = q*91., ca = cos(a), sa = sin(a); vec2 z = mat2(ca,-sa,sa,ca)*f2; float d, kk = k*k, e = .006 + dot(fwidth(p), vec2(.5)); vec3 cc;
          if(q > .955){ float an = atan(z.y, z.x); d = length(z) - .115 - .062*cos(an*5.); cc = mix(vec3(1.,.55,.36), vec3(1.,.76,.52), step(.5, fract(length(z)*17.))); }
          else if(q > .86){ d = max(length(z) - .115, -z.y - .045); d = min(d, max(abs(z.x) - .035, abs(z.y+.055) - .03)); float r = atan(z.x, z.y + .085); cc = mix(q > .91 ? vec3(1.,.76,.80) : vec3(1.,.93,.82), vec3(.93,.58,.60), .45*step(.62, fract(r*3.4 + .5))); }
          else if(q > .80){ d = length(vec2(z.x, z.y*(1.6 + 1.6*z.x*4.))) - .09; cc = mix(vec3(.98,.88,.74), vec3(.80,.58,.44), step(.55, fract(z.x*17.))); }
          else { d = length(z*vec2(1.,1.35)) - .05; cc = vec3(.72,.68,.70); }
          c *= 1. - .22*smoothstep(.05, .0, length(max(vec2(0.), abs(z - vec2(.018,-.018)))) - .11)*step(.80, q)*kk*.6;
          c = mix(c, ink, smoothstep(.016+e, .016, d)*kk*.85); c = mix(c, cc, smoothstep(e, 0., d)*kk); } }
      if(vW.y > -.6 && vW.y < .34){ float bo = .055 + .05*vno(p*.33) ; c = mix(c, c*vec3(.74,.71,.70), 1. - seca);
        vec3 V2 = normalize(cameraPosition - vW); c = mix(c, uFog, (1.-seca)*(.10 + .45*pow(1.-clamp(V2.y,0.,1.), 4.)));   // areia molhada espelha o céu
        float ag = bo + .075*sin(uTime*.7 + p.x*.03 + 1.1), dd2 = vW.y - ag, ew = fwidth(vW.y) + .002; float fil = smoothstep(ew, -ew, dd2);
        c = mix(c, mix(vec3(.72,.93,.90), vec3(1.), smoothstep(.030, .006, -dd2)*(.55 + .45*step(.42, vno(p*3.4 + uTime*.3)))), fil*mix(.30, .88, smoothstep(.030, .006, -dd2)));
        float mar = bo + .078; c = mix(c, vec3(1.,.99,.95), smoothstep(.0052 + ew*.5, .001, abs(vW.y - mar - .012*vno(p*1.3)))*.42*k); }
    }
  } else if(ty == 6.){                            // asfalto: salpicado, com rachadura, bueiro e poça
    flat_ = 1.; vec2 p = vW.xz; float n2 = (1. - smoothstep(12., 34., vD))*uFino, r = h21(floor(p*8.)); if(n2 > 0.) c *= 1. + (.13*step(.90, r) - .11*step(r, .10))*smoothstep(.36, .22, length(fract(p*8.) - .3 - .4*vec2(fract(r*37.), fract(r*91.))))*n2; c *= 1. + .05*(smoothstep(.45,.55, vno(p*.11)) - .5);
    float gt = n2 > .01 ? smoothstep(.62, .68, vno(p*.09+3.))*n2 : 0.; if(gt > 0.){ float k = vno(p*.42) + .16*vno(p*2.6) + .05*vno(p*9.); c *= 1. - .26*smoothstep(.011, .004, abs(k-.62))*gt; }
    vec2 g = p/19., id = floor(g), o = (fract(g) - .2 - .6*vec2(h21(id+1.), h21(id+2.)))*19.; float l = length(o);
    if(l < .62 && h21(id+5.) > .55){ c = mix(c, vec3(.42,.43,.50), near_); c *= 1. - .30*step(.26, abs(fract(o.x*4.)-.5))*step(.26, abs(fract(o.y*4.)-.5))*step(l,.46)*n2; if(l > .54 || abs(l-.47) < .02) c = mix(c, ink, .75*near_); }
    if(uWet > .15){ float m = vno(p*.21+7.), po = smoothstep(.60, .62, m)*smoothstep(.15,.5,uWet); if(po > 0.){ vec2 q = p*.9, i2 = floor(q); float t = fract(uTime*.9 + h21(i2)), a = abs(length(fract(q)-.5) - t*.42); c = mix(c, mix(uFog, vec3(1.), .12)*.86, po*.62); if(vW.y + .9 > teto(vW.xz)) c += .22*po*smoothstep(.035,.012,a)*(1.-t)*near_; c = mix(c, vec3(1.), .30*step(abs(m-.625), .006)*near_); } }
  }
  else if(ty == 7.){ float s = fract(vFx.y), e = fwidth(vFx.y)*.7+.001; c = mix(c, vec3(.98,.96,.92), smoothstep(.5-e,.5+e,s)*(1.-smoothstep(1.-e,1.,s))); }                        // listras
  else if(ty == 9.){                              // paetês
    vec2 g = vFx.yz*vec2(8.,8.); g.x += .5*mod(floor(g.y),2.); vec2 id = floor(g); float s = h21(id+floor(vFx.w*8.+.5)/8.);
    float tw = .5+.5*sin(uTime*2.5+s*40.+vW.x*3.);
    vec3 rb = .55+.45*cos(6.283*(s+vec3(0.,.33,.67)));
    c = mix(vC, rb, step(.45,s)*.8); c = mix(c, vec3(1.), step(.97,tw)*.8);
    c *= smoothstep(.62,.45,length(fract(g)-.5))*.35+.65;
  } else if(ty == 10.){                           // pedra portuguesa
    flat_ = 1.; vec2 g = vW.xz*.9; vec2 f = abs(fract(g)-.5);
    float k = 1.-smoothstep(.20,.24+fwidth(g.x)*.7,f.x+f.y), pt = 1.-smoothstep(18.,46.,vD); c = mix(c, c*.82, k*pt);
    c *= 1. - .045*step(.8,h21(floor(vW.xz*4.)))*pt;
  } else if(ty == 11.){                           // azulejos coloridos
    vec2 id = floor(vFx.yz); vec2 f = fract(vFx.yz); float s = h21(id+floor(vFx.w*8.+.5)/8.);
    c = .62+.38*cos(6.283*(s+vec3(0.,.33,.67))); c = mix(c, vec3(1.), step(.7,h21(id*1.7)));
    if(min(f.x,f.y) < .07) c = mix(c, ink, .7*near_);
  }
  else if(ty == 12. && c.g > c.r*1.1 && c.g > c.b*1.1){ c *= .94 + .05*N.y; if(near_*uFino > 0.){ vec3 p = vW*1.55; float n = vno(p.xz + p.y*.8)*.6 + vno(p.zy*1.9 + p.x)*.4; c *= 1. + .20*(smoothstep(.47,.53,n) - .3)*near_; } }   // folhagem em tufos
  #ifdef SUAVE                                     // gente e bichos: rosto, pelo e cabelo pintados na própria forma
  if(ty > 19.5){ vec3 p = vFx.yzw;
    if(ty == 20.)c = caraGato(c, p);
    else if(ty == 21.) c = peloGato(c, p);
    else if(ty == 22.) c = caraGente(c, p);
    else if(ty == 23.){                            // cabelo: fios e a faixa de brilho
      float a = atan(p.x, p.z), r = length(p), el = p.y/max(r, .01), f = vno(vec2(a*17., p.y*3.2)), g = vno(vec2(a*41. + 7., p.y*4.)); vec3 k = c; float pt = 1. - smoothstep(9., 26., vD);
      float fo = 1. - .55*smoothstep(.45,.70,dot(vC, vec3(.33))); c *= 1. + pt*fo*(.20*smoothstep(.52,.80,f) - .17*smoothstep(.44,.18,f) - .10*smoothstep(.40,.15,g)); float h = el - .660 + .17*(vno(vec2(a*6.5, 2.)) - .5) + .12*(vno(vec2(a*23., 5.)) - .5);
      c = mix(c, mix(min(k*1.65 + .055, vec3(1.,.95,.74)), vec3(1.,.86,.72), .10), smoothstep(.115,.060,abs(h))*smoothstep(.26,.44,vno(vec2(a*8.5, 9.)))*.72*fo); }
    else if(ty == 24.){ float t = p.x*2.6 + p.y*3.4; c = mix(c, .80 + .24*cos(6.283*(t + vec3(.0,.36,.62))), .42); glow = .30; }   // furta-cor
    else if(ty == 26.){ float k = abs(fract(p.y*8.6 + .30) - .5), e2 = fwidth(p.y)*8.6 + .004; c = mix(c, vC2.rgb, smoothstep(.25 + e2, .25 - e2, k)*step(.045, p.y)*step(p.y, .40)); }   // camiseta listrada na segunda cor
    else if(ty == 27.){ float a = vno(p.xy*7. + p.z*5.), b = vno(p.zy*9. + 4.); c = mix(c, vec3(.97,.70,.88), smoothstep(.35,.75,a)*.75); c = mix(c, vec3(.66,.80,.97), smoothstep(.50,.80,b)*.70); c *= 1. - .07*smoothstep(.55,.80,vno(vec2(atan(p.x,p.z)*9., p.y*6.))); }   // moletom manchado de rosa, lilás e azul
    else if(ty == 29.){ if(p.z > -.1){ float fl = floor(vC2.a*255.+.5), e = length(fwidth(p.xy))*.6 + 1e-4; c = olho(vC, p.xy, 1., vec2(.84,.86), vC2.rgb, abre(), fl > .5, false, e); } }   // olho pintado na bolinha
    else if(ty == 30.){ float K = vC2.a*255., a = atan(p.x, p.z), f = vno(vec2(a*K, p.y*K*.22 + 3.)), g = vno(vec2(a*K*2.1 + 5., p.y*K*.4)), pt = 1. - smoothstep(16., 44., vD); c = mix(c, vC2.rgb, pt*.34*smoothstep(.56,.80,f)); c *= 1. + pt*(.13*smoothstep(.46,.20,f) + .07*(smoothstep(.55,.8,g) - smoothstep(.42,.2,g))); }   // pelo em mechas
    else if(ty == 31.){ float fl = floor(vC2.a*255.+.5); vec2 g = fl < 1.5 ? vec2(atan(p.x, p.z)*3.4, (p.y - p.z*.6)*6.2) : vec2(atan(p.x, p.y + .1)*3.6, p.z*3.8); g.x += .5*mod(floor(g.y), 2.); vec2 f = fract(g); float r = length(vec2(f.x - .5, f.y*.92)), pt = 1. - smoothstep(14., 40., vD); c = mix(c, vC2.rgb, pt*(fl < 1.5 ? .55 : .30)*smoothstep(.40,.47,r)*smoothstep(.60,.52,r)); c *= 1. - .10*pt*smoothstep(.50,.62,r); }   // escamas
    else if(ty == 32.){ if(vC.r > .60 && p.y < 1.45){ vec2 g = vec2(p.x*7.5, p.y*6.5); g.x += .5*mod(floor(g.y), 2.); vec2 f = fract(g); float r = length(vec2(f.x - .5, 1. - f.y)), pt = 1. - smoothstep(14., 34., vD); c *= 1. - .20*pt*smoothstep(.36,.44,r)*smoothstep(.62,.50,r); } else { float f = vno(vec2(atan(p.x,p.z)*8., p.y*5.)); c *= 1. + .12*smoothstep(.55,.8,f) - .10*smoothstep(.42,.2,f); } }   // penas do peito
    else if(ty == 33.) c *= 1. - .15*smoothstep(.16,.03,abs(fract((p.z + max(p.y - .1, 0.)*1.4)*3.2) - .5))*(1. - smoothstep(14., 34., vD));   // placas da barriga
    else if(ty == 28.){ float t = fract(atan(p.x - .035, p.z + .37)*.159 + p.y*.45 + .02*sin(p.y*30.)); vec3 k = t < .25 ? vec3(1.,.72,.86) : t < .5 ? vec3(1.,.93,.66) : t < .75 ? vec3(.68,.92,.84) : vec3(.76,.74,.98); c = k*(1. - .10*smoothstep(.42,.5,abs(fract(t*4.) - .5))); }   // rabinho de unicórnio
    else if(ty == 25.) c *= 1. - .17*smoothstep(.30,.06,abs(fract(atan(p.x, p.z)*5.8) - .5))*(1. - smoothstep(7., 16., vD));   // punho de tricô
  }
  #endif
  #ifndef SUAVE
  if(flat_ < .5 && N.y < .4 && vW.y > .4) c *= 1. - .15*smoothstep(2.9, 1.2, vW.y);   // escurece de leve no pé da parede
  #endif
  if(vW.y < -.6 && flat_ > .5){ // luz que dança no fundo do mar
    vec2 q = vW.xz*.55; float t = uTime*.7, w1 = abs(sin(q.x+sin(q.y*1.3+t)+t*.6)), w2 = abs(sin(q.y*1.1+sin(q.x*1.2-t)-t*.5)); c *= 1. + .34*pow(1.-min(w1,w2),6.)*(1.-smoothstep(4.,26.,-vW.y))*near_; }
  float sh = sombraSol(), ndl = dot(N, uSun);
  #ifdef SUAVE
    float l = min(smoothstep(-.16,.26,ndl), sh);
  #else
    float l = min(smoothstep(-.02,.07,ndl), sh);
  #endif
  #ifdef FOLHA
    l = min(smoothstep(-.30,.34,ndl), sh);
  #endif
  if(uNuv > .01) l *= 1. - uNuv*smoothstep(.60, .66, vno(vW.xz*.017 + vec2(uTime*.016, uTime*.007)));   // sombra de nuvem passeando
  float pl = smoothstep(uLuz,1.,distance(vW, uPl)) * uNight;
  vec3 lit = uLit, shd = uShade; shd = mix(shd, max(shd, vec3(.80,.70,.62)), pl*.75); lit = mix(lit, max(lit, vec3(.96,.86,.74)), pl*.75);
  #ifdef SUAVE
    shd = min(mix(shd, vec3(dot(shd, vec3(.33))), .50)*vec3(1.44, 1.24, 1.16), lit*.95);          // pele na sombra não fica cinza-azulada
  #endif
  if(flat_ > .5) c *= 1. - uWet*.24;
  vec3 a = c*lit, b = c*shd;
  // retícula: bolinhas de sombra na meia-luz
  vec2 gp = mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot; float dd = length(fract(gp)-.5);
  float rad = flat_ + liso > .5 ? 0. : .46*(1.-smoothstep(.06,.55,ndl));
  float dots = smoothstep(rad+.08, rad-.08, dd)*step(.02,rad), curva = 1.;
  #ifndef SUAVE
    // numa parede reta a luz é igual na face toda: as bolinhas saíam todas do mesmo tamanho, encostadas, e viravam um xadrez. Ali entra a mesma sombra, lisa; as bolinhas ficam no que é redondo, onde crescem aos poucos
    curva = smoothstep(.015, .06, length(fwidth(vN))/max(length(fwidth(vW)), 1e-5)); dots = mix(min(3.1416*rad*rad, 1.), dots, curva);
  #endif
  vec3 V = normalize(cameraPosition - vW); float solo = 1. - flat_, borda = 1. - max(dot(N, V), 0.);
  #ifdef SUAVE
    float fd = .13, fk = .02;                      // gente e bichos: retícula discreta, volume em degradê
    a *= mix(1., .93 + .10*smoothstep(.1,.95,ndl), solo);
  #else
    float fd = .58, fk = .08;
    a *= mix(1., .94 + .08*smoothstep(.1,.95,ndl), solo);
  #endif
  b *= mix(1., .93 + .09*N.y, solo);               // o céu clareia o que olha para cima
  vec3 o = mix(b, mix(a, b, dots*fd), l);
  float dk = (1.-l)*smoothstep(.30,.16,dd); o *= 1. - fk*dk*(1.-liso)*mix(.35, 1., curva);
  o += lit*smoothstep(.62,.95,borda)*solo*(.05+.13*l)*near_;                       // fio de luz na beirada
  vec3 cb = lit;
  #ifdef SUAVE
    cb = mix(min(c*1.9 + .03, lit), lit, ty == 23. ? 0. : smoothstep(.10,.34,dot(c, vec3(.33))));   // no cabelo e no que é escuro o brilho puxa a cor, não fica cinza
  #endif
  o += cb*uBri*smoothstep(.955,.975,dot(N, normalize(uSun + V)))*l*solo;          // brilho de desenho animado
  float claro = 0.;
  #if defined(USE_SHADOWMAP) && NUM_SPOT_LIGHT_SHADOWS > 0
  if(uFar.w > .01){                                // lanterna: cone, quadrado da distância, água comendo o vermelho e sombra
    vec3 L = uFar.xyz - vW; float d = length(L); L /= d; float ca = dot(-L, uFarD), cone = smoothstep(.880, .935, ca);
    if(cone > 0. && d < 60.){ SpotLightShadow s = spotLightShadows[0]; float sb = receiveShadow ? getShadow(spotShadowMap[0], s.shadowMapSize, s.shadowBias, s.shadowRadius, vSpotLightCoord[0]) : 1., nl = max(dot(N, L), 0.);
      vec3 agua = exp(-vec3(.052, .017, .013)*(d + vD*.5)); float f = uFar.w*(cone*.55 + smoothstep(.945, .998, ca)*.75)/(1. + d*d*.0045), dif = mix(nl, smoothstep(.02, .30, nl)*.55 + .45*nl, .6);
      vec3 lz = vec3(1.04, .98, .84)*agua*f*sb; lz *= 1.5/(1. + lz*.62); claro = clamp(lz.g*dif, 0., 1.); o += c*lz*dif*(1. - .35*glow)*(1. - .5*clamp(dot(o, vec3(.33)), 0., 1.)); o += lz*(.10 + uBri)*pow(max(dot(N, normalize(L + V)), 0.), 38.)*.55*solo; } }
  #endif
  o = mix(o, c*1.05, glow);
  o = fin(o, vD*(1. - .55*claro));                 // o que a luz alcança aparece através da água escura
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
const INK = { value: new T.Color(.09, .07, .13) }, INKC = { value: new T.Color(.215, .105, .085) }; // cenário: quase preto; gente e bichos: marrom

export function inkMats({ limb = false, ghost = false, width = 1, suave = false, dobra = false, mola = false, roda = false, folha = false, uni = {} } = {}) {
  const defines = {}; if (folha) defines.FOLHA = 1; if (roda) defines.RODA = 1; if (mola) defines.MOLA = 1; if (dobra) defines.DOBRA = 1; if (suave) defines.SUAVE = 1; if (limb) defines.LIMB = 1; if (ghost) defines.GHOST = 1;
  const own = { uSwing: { value: 0 }, uTail: { value: roda ? 1 : 0 }, uBal: { value: 0 }, uVira: { value: 0 }, uInc: { value: new T.Vector2() }, uAlpha: { value: ghost ? .62 : 1 }, uBri: { value: 0 }, ...uni };
  const main = new T.ShaderMaterial({ uniforms: { ...lights(), ...U, ...own }, vertexShader: VS, fragmentShader: FS, defines, vertexColors: true, lights: true, transparent: ghost, side: folha ? T.DoubleSide : T.FrontSide });
  const line = new T.ShaderMaterial({ uniforms: { ...U, ...own, uInk: suave ? INKC : INK, uW: { value: width } }, vertexShader: VO, fragmentShader: FO, defines, side: T.BackSide, transparent: ghost });
  return { main, line, uni: own };
}
export const WORLD = inkMats(); WORLD.folha = inkMats({ folha: true }).main; WORLD.sombraFolha = new T.ShaderMaterial({ uniforms: { uFolha: U.uFolha }, side: T.DoubleSide, vertexShader: 'attribute vec4 aFx; varying vec2 vU; varying vec2 vZ; void main(){ vU = aFx.yz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); vZ = gl_Position.zw; }', fragmentShader: '#include <packing>\nuniform sampler2D uFolha; varying vec2 vU; varying vec2 vZ; void main(){ if(texture2D(uFolha, vU).a < .4) discard; gl_FragColor = packDepthToRGBA(.5*vZ.x/vZ.y + .5); }' });
{ const t = U.uFolha.value = new T.TextureLoader().load('img/folhas.webp'); t.anisotropy = 4; }
export const GENTE = inkMats({ suave: true });
// malha repetida (instância) com o mesmo material de uma malha comum faz o motor refazer contas a cada troca. Aqui ela ganha uma cópia que divide os mesmos números
{ const I = T.InstancedMesh, V = new WeakMap(), copia = (m, cor) => { if (!m || !m.isShaderMaterial || !m.uniforms.uPix) return m; let q = V.get(m); if (!q) V.set(m, q = []); if (!q[cor]) { const c = m.clone(); c.uniforms = m.uniforms; q[cor] = c; } return q[cor]; };
  T.InstancedMesh = class extends I { get material() { return copia(this.mat_, this.instanceColor ? 1 : 0); } set material(m) { this.mat_ = m; } }; }
export const THIN = inkMats({ width: .6 });

// ---------- primitivas ----------
// vértice econômico: normal em inteiro pequeno e cor em um byte por canal ocupam um terço da memória da placa de vídeo. fino: gente e objetos, com mais precisão
export function miudo(a, fino) { const n = a.length / 3, M = fino ? 32767 : 127, q = fino ? new Int16Array(n * 4) : new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, a[i * 3 + k])) * M); return new T.BufferAttribute(q, 4, true); }
// números da pintura em meia precisão: metade da memória
export function meia(a) { const q = new Uint16Array(a.length), h = T.DataUtils.toHalfFloat; let u = NaN, w = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v !== 0) { if (v !== u) w = h(u = v); q[i] = w; } } return new T.Float16BufferAttribute(q, 4); }
export function corMiuda(a) { const n = a.length / 3, q = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(Math.max(0, Math.min(1, a[i * 3 + k])) * 255); q[i * 4 + 3] = 255; } return new T.BufferAttribute(q, 4, true); }
const cache = new Map();
export function prim(key, make) {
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
// formas esculpidas (js/formas.js): nome -> primitiva; '-nome' é a mesma forma no espelho
export const sorte = (x, z) => { const a = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return a - Math.floor(a); };
// verde de folha: puxa para o amarelo e clareia, porque o miolo e o lado da sombra escurecem
export const viva = c => { const k = rgb(c); return [Math.min(1, k[0] * 1.05 + .10), Math.min(1, k[1] * 1.08 + .05), Math.min(1, k[2] * .80)]; };
let FM = null; const fcache = new Map(); export const comFormas = f => { FM = f; };
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export function forma(nome) {
  let q = fcache.get(nome); if (q) return q; const esp = nome[0] === '-', f = FM[esp ? nome.slice(1) : nome]; if (!f) throw new Error('forma ' + nome); const n = f.n, P16 = new Uint16Array(b64(f.p)), N8 = new Int8Array(b64(f.k)), p = new Float32Array(n * 3), no = new Float32Array(n * 3), B = f.b, i = new Uint16Array(b64(f.i)).slice(), t = f.t ? Float32Array.from(new Uint8Array(b64(f.t)), v => v / 255) : null, uv = new Float32Array(n * 2);
  for (let j = 0; j < n; j++) { for (let k = 0; k < 3; k++) { p[j * 3 + k] = P16[j * 3 + k] / 65535 * B[3 + k] + B[k]; no[j * 3 + k] = N8[j * 3 + k] / 127; } if (esp) { p[j * 3] *= -1; no[j * 3] *= -1; } } if (!f.u) for (let j = 0; j < n; j++) uv[j * 2] = p[j * 3 + 1]; if (f.u) { const U_ = new Uint16Array(b64(f.u)); for (let j = 0; j < n * 2; j++) uv[j] = U_[j] / 65535; }
  if (esp) for (let j = 0; j < i.length; j += 3) { const a = i[j + 1]; i[j + 1] = i[j + 2]; i[j + 2] = a; } q = { p, n: no, s: no, uv, i, t }; if (f.f) q.folha = f.f; if (f.e) q.s = Float32Array.from(new Int8Array(b64(f.e)), v => v / 127); fcache.set(nome, q); return q;
}
// a mesma forma com a junta dobrada (joelho de quem senta, cotovelo de quem segura algo): dobra em x abaixo de yk
export function dobrada(nome, yk, a) {
  const key = nome + '|' + yk + '|' + a.toFixed(2); let q = fcache.get(key); if (q) return q; const f = forma(nome), p = f.p.slice(), n = f.n.slice(); for (let j = 0; j < p.length; j += 3) { const w = SS(yk + .06, yk - .06, p[j + 1]), c = Math.cos(a * w), s = Math.sin(a * w), y = p[j + 1] - yk, z = p[j + 2]; p[j + 1] = yk + c * y - s * z; p[j + 2] = s * y + c * z; const m = n[j + 1], o = n[j + 2]; n[j + 1] = c * m - s * o; n[j + 2] = s * m + c * o; } q = { ...f, p, n, s: n }; fcache.set(key, q); return q;
}
// malha leve: de longe, a mesma forma desenhada com menos triângulos, usando os mesmos pontos. n: quantas casas cada lado da caixa tem
export function leve(q, n) {
  const k = 'L' + n; if (q[k]) return q[k]; const N = q.p.length / 3, [hx, hy, hz] = meio(q), M = new Map(), de = new Int32Array(N), cel = (v, c, h) => h < 1e-5 ? 0 : Math.min(n - 1, Math.floor((v - c + h) / (2 * h) * n)), c = q.c;
  for (let i = 0; i < N; i++) { const x = q.p[i * 3], y = q.p[i * 3 + 1], z = q.p[i * 3 + 2], u = q.n[i * 3 + 1], id = ((cel(x, c[0], hx) * 32 + cel(y, c[1], hy)) * 32 + cel(z, c[2], hz)) * 3 + (u > .98 ? 1 : u < -.98 ? 2 : 0), d = ((x - c[0]) / (hx || 1)) ** 2 + ((y - c[1]) / (hy || 1)) ** 2 + ((z - c[2]) / (hz || 1)) ** 2; let m = M.get(id); if (!m) M.set(id, m = { i, d, l: [] }); m.l.push(i); if (d > m.d) { m.d = d; m.i = i; } }
  for (const m of M.values()) for (const i of m.l) de[i] = m.i; const o = [], ja = new Set(); for (let i = 0; i < q.i.length; i += 3) { const a = de[q.i[i]], b = de[q.i[i + 1]], e = de[q.i[i + 2]]; if (a === b || b === e || a === e) continue; const s = Math.min(a, b, e), t = Math.max(a, b, e), h = (s * N + (a + b + e - s - t)) * N + t; if (ja.has(h)) continue; ja.add(h); o.push(a, b, e); }
  return q[k] = o;
}
// metade do tamanho da forma em cada eixo, e o centro
export function meio(q) { if (q.h) return q.h; const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < q.p.length; i++) { const k = i % 3, v = q.p[i]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } q.c = a.map((v, k) => (v + b[k]) / 2); return q.h = a.map((v, k) => (b[k] - v) / 2); }
// de que tamanho para baixo uma peça some nas malhas 1, 2 e 3: no mundo e em gente e bicho. Peça comprida (poste, tronco) fica; o.fica: nunca some
const SOME = { mundo: [.11, .26, .46], solto: [.014, .04] };
export function malhas(P, I, J, mundo, so) { // so: um nível só · P: peças [i0, i1, j0, j1, ponto 0, forma, maior, médio]
  const faz = C => { const pega = (L, a, b, linha) => { const o = []; let p = 0; for (const t of P) { const x = t[a], y = t[b]; for (; p < x; p++) o.push(L[p]); p = y; if (x === y && linha || t[7] < C && t[6] < C * 3.4) continue; const q = t[5], n = q.i.length < 40 ? 0 : t[7] < C * 3 ? 3 : t[7] < C * 6 ? 4 : t[7] < C * 11 ? 6 : 9, l = n ? leve(q, n) : q.i, v = t[4]; for (let i = 0; i < l.length; i++) o.push(l[i] + v); } for (; p < L.length; p++) o.push(L[p]); return o; }; const i = pega(I, 0, 1); return [i, J ? pega(J, 2, 3, 1) : i]; }, N = mundo ? SOME.mundo : SOME.solto; return so === undefined ? N.map(faz) : faz(N[so]);
}
// troca a malha de um objeto (0: inteira, 1 e 2: cada vez mais leves) no corpo e no contorno
// o que a qualidade da imagem muda. d: a que distância o cenário passa para cada malha mais leve; risco: malha usada no contorno; tinta: até onde vai o contorno do cenário; gente: o mesmo para gente e bicho; somb: malha usada na sombra; risco: malha usada no contorno
export const VISTA = { d: [112, 240, 400], tinta: 1e9, gente: 1.5, somb: 0, risco: 0, longe: 0 };
function antesSombra() { const L = this.geometry.userData.niveis, n = Math.max(Math.min(VISTA.somb, L.length - 1), this.userData.niv || 0); this.geometry.index = L[n][0]; }
function depoisSombra() { this.geometry.index = this.geometry.userData.niveis[this.userData.niv || 0][0]; }
export function nivel(m, n) { const ch = n * 9 + VISTA.risco; if (m.userData.nch === ch) return; const L = m.geometry.userData.niveis; if (!L) return; m.userData.nch = ch; n = m.userData.niv = Math.min(n, L.length - 1); m.geometry.index = L[n][0]; const l = m.userData.line; if (l) l.geometry.index = L[Math.min(L.length - 1, Math.max(n, VISTA.risco))][1]; }

const rgbCache = new Map();
export function rgb(h) { if (Array.isArray(h)) return h; let c = rgbCache.get(h); if (!c) { const k = new T.Color(h); rgbCache.set(h, c = [k.r, k.g, k.b]); } return c; }

const E = new T.Euler(), M4 = new T.Matrix4();
export const FOLHAS = []; // moitas, cercas vivas e copas do mundo, com o tamanho de verdade, para farfalhar quando alguém entra nelas: [x, y, z, meia largura, meia altura, meia profundidade, giro, é caixa]
// o que se repete nas receitas fica uma vez só, e a receita guarda o número: formas, cores e jeitos (sem contorno, tipo de pintura, janela, degradê)
const reta = q => { if (q.reta === undefined) { let t = 0; const h = meio(q); if (q.p.length !== 72) for (let j = 1; j < q.p.length; j += 3) if (Math.abs(q.n[j]) > .99 && Math.abs(Math.abs(q.p[j] - q.c[1]) - h[1]) < 1e-4) t++; q.reta = q.p.length === 72 || t > 6; } return q.reta; }; // tem face plana?
export const FORMAS = [], CORES = [], JEITOS = [{}]; const NF = new Map(), NC = new Map(), NJ = new Map([['', 0]]);
const numero = (L, M, k, v) => { let i = M.get(k); if (i === undefined) { i = L.length; M.set(k, i); L.push(v); } return i; }, corN = c => { const i = NC.get(c); return i !== undefined ? i : Array.isArray(c) ? numero(CORES, NC, c.join(), c.slice()) : numero(CORES, NC, c, rgb(c)); };
const jeito = (o, w) => { const k = (o.sl ? 's' : '') + (o.fica ? 'f' : '') + '|' + (o.fx || '') + '|' + (w || '') + '|' + (o.c2 || ''); return numero(JEITOS, NJ, k, { sl: o.sl ? 1 : 0, fica: o.fica ? 1 : 0, fx: o.fx ? [...o.fx] : null, win: w ? [...w] : null, c2: o.c2 ? [...rgb(o.c2)] : null }); };
export class Geo {
  constructor(limb = false) { this.P = []; this.N = []; this.S = []; this.C = []; this.F = []; this.V = limb ? [] : null; this.I = []; this.J = []; this.K = null; this.R = []; this.base = null; this.q = 1; this.rodas = []; this.X = []; this.Q = []; } // X, Q: a receita do pedaço de cenário (forno.js) · rodas: [x, z, altura do eixo, largura] · q: capricho nas curvas
  at(x, y, z, ry = 0, s = 1) { this.base = { x, y, z, c: Math.cos(ry), s: Math.sin(ry), k: s }; return this; }
  off() { this.base = null; return this; }
  // fx[0] >= 20: pintura pela posição na própria forma, a partir de [fx1, fx2, fx3]; k2, k3: [cor, número] dessa pintura; tinta(x, y, z): cor de cada ponto
  // o: {rx,ry,rz, sl:sem contorno, fx:[t,a,b,c], win:[tipo,larg,alt,seed], c2, piv:[x,y,z,amp]}
  add(q, x, y, z, sx, sy, sz, color, o = {}) {
    if (o.fx && o.fx[0] >= 20) this.gente = 1;   // pintura de gente e bicho pede o material deles
    const v0 = this.P.length / 3, n = q.p.length / 3; E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); const e = M4.makeRotationFromEuler(E).elements;
    const c1 = rgb(color), c2 = o.c2 ? rgb(o.c2) : null, fx = o.fx, b = this.base, pv = o.piv, win = o.win; if (this.mundo && fx && (fx[0] === 12 || q.folha === 3)) { const h = meio(q), k = b ? b.k : 1, a = h[0] * sx * k, l = h[1] * sy * k, c = h[2] * sz * k, g = (o.ry || 0) + (b ? Math.atan2(b.s, b.c) : 0); if (q.t && !b) { const u = q.c[0] * sx, v = q.c[2] * sz, e = Math.cos(o.ry || 0), i = Math.sin(o.ry || 0); FOLHAS.push([x + u * e + v * i, y + q.c[1] * sy, z - u * i + v * e, a * 1.12, l * 1.1, c * 1.12, g, 0]); } else if (Math.min(a, c) > .22 && l > .2) FOLHAS.push(b ? [b.x + (x * b.c + z * b.s) * k, b.y + y * k, b.z + (-x * b.s + z * b.c) * k, a, l, c, g, q === P.box() ? 1 : 0] : [x, y, z, a, l, c, g, q === P.box() ? 1 : 0]); } // bandeira e faixa são finas e ficam de fora
    if (this.mundo && !(o.k2 || o.tinta || o.fx && o.fx[0] >= 20)) return this.guarda(q, x, y, z, sx, sy, sz, color, o);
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
      if (o.tinta) { const k = o.tinta(px, py, pz), t = q.t ? .35 + .65 * q.t[i] : 1; this.C.push(k[0] * t, k[1] * t, k[2] * t); } else if (c2) { const t = q.p[j + 1] + .5; this.C.push(lerp(c2[0], c1[0], t), lerp(c2[1], c1[1], t), lerp(c2[2], c1[2], t)); } else if (q.t) { const t = q.t[i], u = 1 - (1 - t) * .82; this.C.push(c1[0] * t, c1[1] * (t * .4 + u * .6), c1[2] * u); } else this.C.push(c1[0], c1[1], c1[2]);
      if (win) { const side = Math.abs(q.n[j]) > .5, top = Math.abs(q.n[j + 1]) > .5; if (top) this.F.push(0, 0, 0, 0); else this.F.push(win[0], q.uv[i * 2] * Math.max(1, Math.round((side ? sz : sx) / win[1])), q.uv[i * 2 + 1] * Math.max(1, Math.round(sy / win[2])), win[3]); }
      else if (fx) { if (fx[0] === 29) this.F.push(29, q.p[j], q.p[j + 1], q.p[j + 2]); else if (fx[0] >= 20) this.F.push(fx[0], px - (fx[1] || 0), py - (fx[2] || 0), pz - (fx[3] || 0)); else if (fx[0] === 9 || fx[0] === 7 || fx[0] === 14 || fx[0] === 16 || fx[0] === 19) this.F.push(fx[0], q.uv[i * 2] * fx[1] + (fx[4] || 0), q.uv[i * 2 + 1] * (fx[2] || 1), fx[3] || 0); else this.F.push(fx[0], fx[1] || 0, fx[2] || 0, fx[3] || 0); }
      else this.F.push(0, 0, 0, 0);
      if (this.V) { if (P3) this.V.push(P3[0], P3[1], P3[2], P3[3]); else this.V.push(0, 0, 0, 0); }
    }
    if (o.k2) { const K = this.K || (this.K = []), a = rgb(o.k2[0]), b = rgb(o.k3 ? o.k3[0] : '#000'), v = [...a.map(x => x * 255), o.k2[1], ...b.map(x => x * 255), o.k3 ? o.k3[1] : 0].map(Math.round); while (K.length < v0 * 8) K.push(0); for (let i = 0; i < n; i++) K.push(...v); }
    const i0 = this.I.length, j0 = this.J.length, h = meio(q), kb = b ? b.k : 1, d = [h[0] * Math.abs(sx) * kb, h[1] * Math.abs(sy) * kb, h[2] * Math.abs(sz) * kb].sort((a, b) => b - a);
    for (const i of q.i) { this.I.push(i + v0); if (!o.sl) this.J.push(i + v0); } this.R.push([i0, this.I.length, j0, this.J.length, v0, q, o.fica ? 99 : d[0], d[1]]); return this; // J: só o que leva contorno
  }
  // cenário: anota a peça em vez de montar
  guarda(q, x, y, z, sx, sy, sz, color, o) {
    let ry = o.ry || 0, w = o.win; const b = this.base; if (b) { const X = b.x + (x * b.c + z * b.s) * b.k, k = b.k; z = b.z + (-x * b.s + z * b.c) * k; x = X; y = b.y + y * k; sx *= k; sy *= k; sz *= k; ry += Math.atan2(b.s, b.c); if (w && k !== 1) w = [w[0], w[1] * k, w[2] * k, w[3]]; }
    // duas peças na mesma altura ficam piscando, uma por cima da outra. Por isso cada caixa ou tampa cresce uns milímetros: a menor (o detalhe) mais que a maior (a base), e entre iguais decide a ordem
    if (reta(q)) { const h = meio(q), a = h[0] * Math.abs(sx), b_ = h[1] * Math.abs(sy), c = h[2] * Math.abs(sz), l2 = v => Math.log2(v * 2 + 1), e = .0105 * (1 - clamp((l2(a) + l2(b_) + l2(c)) / 15, 0, 1)) + this.Q.length / 3 * .618 % 1 * .0026; if (a > e) sx *= 1 + e / a; if (b_ > e) sy *= 1 + e / b_; if (c > e) sz *= 1 + e / c; }
    this.X.push(x, y, z, sx, sy, sz, o.rx || 0, ry, o.rz || 0); this.Q.push(numero(FORMAS, NF, q, q), corN(color), o.sl || o.fx || w || o.c2 || o.fica ? jeito(o, w) : 0); return this;
  }
  box(x, y, z, w, h, d, c, o) { return this.add(P.box(), x, y, z, w, h, d, c, o); }          // centro
  bot(x, y, z, w, h, d, c, o) { return this.add(P.box(), x, y + h / 2, z, w, h, d, c, o); }  // apoiado
  sg(n) { return n < 6 ? n : Math.round(n * this.q); } // até 5 lados é de propósito (orelha, bico)
  sph(x, y, z, rx, ry, rz, c, o = {}) { if (this.mundo && o.fx && o.fx[0] === 12 && !o.sl && rx > .38 && rx < 1.5 && ry < rx * 1.25) { const k = rgb(c); if (k[1] > k[0] * 1.1 && k[1] > k[2] * 1.1) return this.moita(x, y - ry * .8, z, rx, ry * 1.7, rz, k, (o.ry || 0) + sorte(x, z) * 6.28); } return this.add(P.sph(this.sg(o.seg || 12)), x, y, z, rx, ry, rz, c, o); }
  cyl(x, y, z, r, h, c, o = {}) { return this.add(P.cyl(o.top === undefined ? 1 : o.top, this.sg(o.seg || 10)), x, y, z, r, h, o.rz2 || r, c, o); }
  cone(x, y, z, r, h, c, o = {}) { return this.add(P.cone(this.sg(o.seg || 10)), x, y, z, r, h, o.rz2 || r, c, o); }
  tor(x, y, z, r, t, c, o = {}) { return this.add(P.tor(Math.round(t / r * 100) / 100, this.sg(o.seg || 16), o.arc || Math.PI * 2), x, y, z, r, r, r, c, o); }
  half(x, y, z, rx, ry, rz, c, o = {}) { return this.add(P.half(this.sg(o.seg || 12)), x, y, z, rx, ry, rz, c, o); }
  moita(x, y, z, rx, h, rz, k, ry) { const g = rx > .7, n = g ? 'V_moita1' : 'V_moita2', a = h / (g ? .95 : .70), b = rx / (g ? .95 : .62), d = rz / (g ? .9 : .58), c = viva(k); this.f(n + 'm', x, y, z, [b, a, d], c.map(v => v * .74), { ry, fx: [16, 1, 1, .02, 0], sl: 1, fica: 1 }); return this.f(n, x, y, z, [b, a, d], c, { ry, fx: [16, 1, 1, .02, 0], sl: 1, fica: 1 }); }
  folha(x, y, z, rx, ry, rz, c, o) { return this.add(P.folha(), x, y, z, rx, ry, rz, c, o); }
  face(x, y, z, w, h, c, o) { return this.add(prim('face', () => new T.PlaneGeometry(1, 1)), x, y, z, w, h, 1, c, { sl: 1, ...o }); } // um lado só, virado para +z
  f(nome, x, y, z, s, c, o) { const k = typeof s === 'number' ? [s, s, s] : s; return this.add(typeof nome === 'string' ? forma(nome) : nome, x, y, z, k[0], k[1], k[2], c, o); } // forma esculpida
  geom(key, make, x, y, z, s, c, o = {}) { return this.add(prim(key, make), x, y, z, s, s, s, c, o); }
  // barra entre dois pontos
  bar(a, b, r, c, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); const ry = Math.atan2(dx, dz), rx = Math.acos(clamp(dy / L, -1, 1));
    return this.add(P.cyl(1, o.seg || 6), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, L, r, c, { ...o, rx, ry });
  }
  quad(x, y, z, w, d, c, o) { // retângulo no chão
    const v = this.P.length / 3, k = rgb(c), f = (o && o.fx) || [0, 0, 0, 0];
    [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].forEach(([a, b]) => { const X = x + a, Z = z + b, e = this.base; if (e) this.P.push(e.x + (X * e.c + Z * e.s) * e.k, e.y + y * e.k, e.z + (-X * e.s + Z * e.c) * e.k); else this.P.push(X, y, Z); this.N.push(0, 1, 0); this.S.push(0, 1, 0); this.C.push(...k); this.F.push(f[0], f[1] || 0, f[2] || 0, f[3] || 0); if (this.V) this.V.push(0, 0, 0, 0); });
    this.I.push(v, v + 2, v + 1, v, v + 3, v + 2); return this;
  }
  // laje: quatro cantos quaisquer, virada para cima
  laje(p, c, o = {}) { const v = this.P.length / 3, k = rgb(c), f = o.fx || [0, 0, 0, 0]; for (const q of p) { this.P.push(...q); this.N.push(...(o.n || [0, 1, 0])); this.S.push(0, 0, 0); this.C.push(...k); this.F.push(f[0], f[1] || 0, f[2] || 0, f[3] || 0); if (this.V) this.V.push(0, 0, 0, 0); } this.I.push(v, v + 1, v + 2, v, v + 2, v + 3); return this; }
  // fita contínua ao longo de um caminho: perfil é o corte [lado, altura] em sentido anti-horário
  fita(pts, perfil, c, o = {}) {
    const n = pts.length, m = perfil.length, k = rgb(c), f = o.fx || [0, 0, 0, 0], lado = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; });
    const nor = perfil.map((p, j) => { const q = perfil[(j + 1) % m], x = q[1] - p[1], y = p[0] - q[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }), qu = perfil.map((_, j) => { const a = nor[j], b = nor[(j + m - 1) % m], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    const poe = (i, j, a, q) => { const p = pts[i], s = lado[i], w = (j2 => perfil[j2 % m])(j), Q = qu[j % m]; this.P.push(p[0] + s[0] * w[0], p[1] + w[1], p[2] + s[1] * w[0]); if (a) this.N.push(...a); else this.N.push(s[0] * nor[q][0], nor[q][1], s[1] * nor[q][0]); if (o.sl) this.S.push(0, 0, 0); else this.S.push(s[0] * Q[0], Q[1], s[1] * Q[0]); this.C.push(...k); this.F.push(f[0], f[1] || 0, f[2] || 0, f[3] || 0); if (this.V) this.V.push(0, 0, 0, 0); };
    const tri = (...t) => { this.I.push(...t); if (!o.sl) this.J.push(...t); };
    for (let j = 0; j < m; j++) for (let i = 0; i < n - 1; i++) { const v = this.P.length / 3; poe(i, j, 0, j); poe(i, j + 1, 0, j); poe(i + 1, j + 1, 0, j); poe(i + 1, j, 0, j); tri(v, v + 2, v + 1, v, v + 3, v + 2); }
    if (!o.oca) for (const e of [0, n - 1]) { const s = lado[e], a = e ? [s[1], 0, -s[0]] : [-s[1], 0, s[0]], v = this.P.length / 3; for (let j = 0; j < m; j++) poe(e, j, a); for (let j = 1; j < m - 1; j++) e ? tri(v, v + j + 1, v + j) : tri(v, v + j, v + j + 1); }
    return this;
  }
  build() {
    const g = new T.BufferGeometry(); const f = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k));
    f('position', this.P, 3); const b = !this.mundo; g.setAttribute('normal', miudo(this.N, b)); g.setAttribute('aSn', miudo(this.S, b)); g.setAttribute('color', corMiuda(this.C)); g.setAttribute('aFx', meia(this.F)); if (this.V) f('aPiv', this.V, 4); if (this.K) { const n = this.P.length / 3, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4), K = this.K; for (let i = 0; i < n * 4; i++) { const j = (i >> 2) * 8 + (i & 3); a[i] = K[j] || 0; b[i] = K[j + 4] || 0; } g.setAttribute('aC2', new T.BufferAttribute(a, 4, true)); g.setAttribute('aC3', new T.BufferAttribute(b, 4, true)); }
    const A = this.P.length / 3 > 65535 ? Uint32Array : Uint16Array; g.setIndex(new T.BufferAttribute(new A(this.I), 1)); g.computeBoundingSphere(); const sep = this.J.length < this.I.length * .97; if (sep) g.userData.linha = new T.BufferAttribute(new A(this.J), 1);
    if (this.I.length > 1800) { const at = a => new T.BufferAttribute(new A(a), 1), L = malhas(this.R, this.I, sep ? this.J : null, this.mundo); if (L[L.length - 1][0].length < this.I.length * .8) g.userData.niveis = [[g.index, g.userData.linha || g.index], ...L.map(([i, j]) => { const a = at(i); return [a, sep ? at(j) : a]; })]; } return g;
  }
  mesh(mats = this.gente ? GENTE : WORLD, { line = true, cast = true, receive = true } = {}) { return inkMesh(this.build(), mats, { line, cast, receive }); }
}
export function inkMesh(g, mats = WORLD, { line = true, cast = true, receive = true } = {}) {
  const m = new T.Mesh(g, mats.main); m.castShadow = cast; m.receiveShadow = receive; if (g.userData.niveis) { m.onBeforeShadow = antesSombra; m.onAfterShadow = depoisSombra; }
  if (line) {
    let l = g; const J = g.userData.linha; if (J) { l = new T.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(J); l.boundingSphere = g.boundingSphere; g.addEventListener('dispose', () => l.dispose()); } // o contorno pula o que é liso
    const o = new T.Mesh(l, mats.line); o.matrixAutoUpdate = false; m.add(o); m.userData.line = o; }
  return m;
}
export const P_HALF = () => P.half(14);
// ---------- rodas: giram sozinhas, na conta certa do que o veículo andou ----------
export const MURCHA = .055, aro = (x, y, z) => ({ piv: [x, y, z, (1 - MURCHA) / y] }), raioDa = y => y / (1 - MURCHA); // o pneu, já amassado, encosta no zero
const RP = new T.Vector3(), RF = new T.Vector3(), RE = new T.Vector3();
const IGUAIS = new Map(); // veículos do mesmo tipo e cor dividem a mesma forma: cada um só leva o seu índice, porque um pode estar perto e o outro longe
const irma = a => { const g = new T.BufferGeometry(); for (const k in a.attributes) g.setAttribute(k, a.attributes[k]); g.setIndex(a.userData.cheio); g.boundingSphere = a.boundingSphere; Object.assign(g.userData, a.userData); g.dispose = () => { }; return g; };
export function comRodas(chave, desenha, o) { // desenha(g): a forma, com g.rodas preenchido; o: o material
  let f = IGUAIS.get(chave); if (!f) { const g = new Geo(true); desenha(g); if (!g.rodas.length) g.V = null; const a = g.build(); a.userData.cheio = a.index; IGUAIS.set(chave, f = { a, rodas: g.rodas }); } const n = f.rodas.length, M = inkMats({ ...o, roda: n > 0 }), m = inkMesh(irma(f.a), M); { const l = m.userData.line; if (l.geometry !== m.geometry) l.geometry.dispose = () => { }; } if (!n) return m; const pe = sombrinha(f.rodas); m.add(pe); const u = M.uni; m.userData.roda = u; m.userData.rodas = f.rodas; let q = -1, ox = 0, oz = 0;
  const gira = function () { const t = U.uTime.value; if (q !== t) { m.matrixWorld.decompose(RP, IQ, RE); RF.set(0, 0, 1).applyQuaternion(IQ); const x = RP.x - ox, z = RP.z - oz; ox = RP.x; oz = RP.z; pe.visible = u.uTail.value > .45; if (q >= 0 && x * x + z * z < 9) u.uSwing.value = (u.uSwing.value + (x * RF.x + z * RF.z) / RE.x * (1 - (m.userData.preso || 0))) % 4000; q = t; } this.material.uniformsNeedUpdate = true; };
  m.onBeforeRender = gira; if (m.userData.line) m.userData.line.onBeforeRender = gira; return m;
}
const IQ = new T.Quaternion();
// o escurinho onde cada pneu encosta no chão: a sombra do sol não alcança ali, e na sombra dos prédios não haveria nada
let matPe = null; function sombrinha(L) {
  const P = [], Q = [], I = []; L.forEach(([x, z, r, w], i) => { const a = w * .5 + .07 + r * .10, b = r * .78; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + u * a, .012, z + v * b); Q.push(u, v); } I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); g.setIndex(I);
  matPe = matPe || new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'varying vec2 v; varying float d; void main(){ v = uv; vec4 m = modelViewMatrix*vec4(position, 1.); d = -m.z; gl_Position = projectionMatrix*m; }', fragmentShader: 'varying vec2 v; varying float d; void main(){ float r = length(v), a = .58*pow(clamp(1. - r, 0., 1.), .8)*(1. - smoothstep(26., 42., d)); if(a < .01) discard; gl_FragColor = vec4(.10, .10, .22, a); }' });
  const m = new T.Mesh(g, matPe); m.renderOrder = 1; return m;
}
export { T };
