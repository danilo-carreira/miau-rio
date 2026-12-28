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
#ifdef DOBRA
uniform float uDob, uDobY;
#endif
void limb(inout vec3 p, inout vec3 n){
#ifdef DOBRA
  { float w = smoothstep(uDobY + .055, uDobY - .055, p.y)*uDob, c = cos(w), s = sin(w); vec2 e = vec2(p.y - uDobY, p.z); p.y = uDobY + c*e.x - s*e.y; p.z = s*e.x + c*e.y; n = vec3(n.x, c*n.y - s*n.z, s*n.y + c*n.z); }   // joelho e cotovelo de quem brinca
#endif
#ifdef LIMB
  p.y *= 1. + .007*sin(uTime*2.2 + modelMatrix[3].x*.4);   // respira
  float a = aPiv.w;
  if(a > 1.5 && a < 4.){ float q = fract(uTime*(.21 + aFx.y*.06) + aFx.y); p = mix(aPiv.xyz, p, step(.970, q)); }   // pálpebra: só aparece na piscada
  else
  if(a > 5.){ float r = uTail*(a-10.), c = cos(r), s = sin(r); p -= aPiv.xyz;
    p = vec3(c*p.x-s*p.y, s*p.x+c*p.y, p.z); n = vec3(c*n.x-s*n.y, s*n.x+c*n.y, n.z); p += aPiv.xyz; }
  else if(abs(a) > .01){ float r = uSwing*a, c, s;
    if(aFx.x < .5 && aFx.z > 0.){ float q = aPiv.y - aFx.z, w = smoothstep(q + aFx.z*.22, q - aFx.z*.22, p.y), d = aFx.w > 0. ? max(0., r)*1.25*aFx.w : -(.16*step(.02, abs(uSwing)) + max(0., -r)*.75)*-aFx.w;   // joelho dobra para trás, cotovelo para a frente
      d *= w; c = cos(d); s = sin(d); vec3 e = vec3(p.x, p.y - q, p.z - aPiv.z); p.y = q + c*e.y - s*e.z; p.z = aPiv.z + s*e.y + c*e.z; n = vec3(n.x, c*n.y - s*n.z, s*n.y + c*n.z); }
    c = cos(r); s = sin(r); p -= aPiv.xyz;
    p = vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z); n = vec3(n.x, c*n.y-s*n.z, s*n.y+c*n.z); p += aPiv.xyz; }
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
void main(){
  vec3 p = position, n = normal; limb(p, n);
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
#if NUM_SPOT_LIGHT_SHADOWS > 0
uniform vec4 uFar; uniform vec3 uFarD;
#endif
float sombraSol(){
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow d = directionalLightShadows[0]; return receiveShadow ? getShadow(directionalShadowMap[0], d.shadowMapSize, d.shadowBias, d.shadowRadius, vDirectionalShadowCoord[0]) : 1.;
  #else
    return 1.;
  #endif
}
uniform vec3 uSun, uLit, uShade, uPl; uniform float uNight, uWet, uDot, uTime, uLuz, uBri, uNuv, uFino;
varying vec3 vN, vW, vC; varying vec4 vFx; varying float vD;
#ifdef GHOST
uniform float uAlpha;
#endif
${GLSL_FIN}
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vno(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 N = normalize(vN), c = vC; float glow = 0., flat_ = 0., liso = 0.; float ty = floor(vFx.x+.5);
  vec3 ink = vec3(.10,.08,.13);
  float near_ = 1. - smoothstep(35., 95., vD);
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
    if(uWet > .15){ float m = vno(p*.21+7.), po = smoothstep(.60, .62, m)*smoothstep(.15,.5,uWet); if(po > 0.){ vec2 q = p*.9, i2 = floor(q); float t = fract(uTime*.9 + h21(i2)), a = abs(length(fract(q)-.5) - t*.42); c = mix(c, mix(uFog, vec3(1.), .12)*.86, po*.62); c += .22*po*smoothstep(.035,.012,a)*(1.-t)*near_; c = mix(c, vec3(1.), .30*step(abs(m-.625), .006)*near_); } }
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
  #ifndef SUAVE
  if(flat_ < .5 && N.y < .4 && vW.y > .4) c *= 1. - .15*smoothstep(2.9, 1.2, vW.y);   // escurece de leve no pé da parede
  #endif
  if(vW.y < -.6 && flat_ > .5){ // luz que dança no fundo do mar
    vec2 q = vW.xz*.55; float t = uTime*.7, w1 = abs(sin(q.x+sin(q.y*1.3+t)+t*.6)), w2 = abs(sin(q.y*1.1+sin(q.x*1.2-t)-t*.5)); c *= 1. + .34*pow(1.-min(w1,w2),6.)*(1.-smoothstep(4.,26.,-vW.y))*near_; }
  float sh = sombraSol(), ndl = dot(N, uSun);
  float l = min(smoothstep(-.02,.07,ndl), sh); if(uNuv > .01) l *= 1. - uNuv*smoothstep(.60, .66, vno(vW.xz*.017 + vec2(uTime*.016, uTime*.007)));   // sombra de nuvem passeando
  float pl = smoothstep(uLuz,1.,distance(vW, uPl)) * uNight;
  vec3 lit = uLit, shd = uShade; shd = mix(shd, max(shd, vec3(.80,.70,.62)), pl*.75); lit = mix(lit, max(lit, vec3(.96,.86,.74)), pl*.75);
  #ifdef SUAVE
    shd = min(mix(shd, vec3(dot(shd, vec3(.33))), .42)*vec3(1.36, 1.23, 1.18), lit*.94);          // pele na sombra não fica cinza-azulada
  #endif
  if(flat_ > .5) c *= 1. - uWet*.24;
  vec3 a = c*lit, b = c*shd;
  // retícula: bolinhas de sombra na meia-luz
  vec2 gp = mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot; float dd = length(fract(gp)-.5);
  float rad = flat_ + liso > .5 ? 0. : .46*(1.-smoothstep(.06,.55,ndl));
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
  float dk = (1.-l)*smoothstep(.30,.16,dd); o *= 1. - fk*dk*(1.-liso);
  o += lit*smoothstep(.62,.95,borda)*solo*(.05+.13*l)*near_;                       // fio de luz na beirada
  o += lit*uBri*smoothstep(.955,.975,dot(N, normalize(uSun + V)))*l*solo;          // brilho de desenho animado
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
const INK = { value: new T.Color(.09, .07, .13) };

export function inkMats({ limb = false, ghost = false, width = 1, suave = false, dobra = false, uni = {} } = {}) {
  const defines = {}; if (dobra) defines.DOBRA = 1; if (suave) defines.SUAVE = 1; if (limb) defines.LIMB = 1; if (ghost) defines.GHOST = 1;
  const own = { uSwing: { value: 0 }, uTail: { value: 0 }, uAlpha: { value: ghost ? .62 : 1 }, uBri: { value: 0 }, ...uni };
  const main = new T.ShaderMaterial({ uniforms: { ...lights(), ...U, ...own }, vertexShader: VS, fragmentShader: FS, defines, vertexColors: true, lights: true, transparent: ghost });
  const line = new T.ShaderMaterial({ uniforms: { ...U, ...own, uInk: INK, uW: { value: width } }, vertexShader: VO, fragmentShader: FO, defines, side: T.BackSide, transparent: ghost });
  return { main, line, uni: own };
}
export const WORLD = inkMats();
export const THIN = inkMats({ width: .6 });

// ---------- primitivas ----------
// vértice econômico: normal em inteiro pequeno e cor em um byte por canal ocupam um terço da memória da placa de vídeo. fino: gente e objetos, com mais precisão
export function miudo(a, fino) { const n = a.length / 3, M = fino ? 32767 : 127, q = fino ? new Int16Array(n * 4) : new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, a[i * 3 + k])) * M); return new T.BufferAttribute(q, 4, true); }
export function corMiuda(a) { const n = a.length / 3, q = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(Math.max(0, Math.min(1, a[i * 3 + k])) * 255); q[i * 4 + 3] = 255; } return new T.BufferAttribute(q, 4, true); }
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
// formas esculpidas (js/formas.js): nome -> primitiva; '-nome' é a mesma forma no espelho
let FM = null; const fcache = new Map(); export const comFormas = f => { FM = f; };
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export function forma(nome) {
  let q = fcache.get(nome); if (q) return q; const esp = nome[0] === '-', f = FM[esp ? nome.slice(1) : nome]; if (!f) throw new Error('forma ' + nome); const n = f.n, P16 = new Uint16Array(b64(f.p)), N8 = new Int8Array(b64(f.k)), p = new Float32Array(n * 3), no = new Float32Array(n * 3), B = f.b, i = new Uint16Array(b64(f.i)).slice(), t = f.t ? Float32Array.from(new Uint8Array(b64(f.t)), v => v / 255) : null, uv = new Float32Array(n * 2);
  for (let j = 0; j < n; j++) { for (let k = 0; k < 3; k++) { p[j * 3 + k] = P16[j * 3 + k] / 65535 * B[3 + k] + B[k]; no[j * 3 + k] = N8[j * 3 + k] / 127; } if (esp) { p[j * 3] *= -1; no[j * 3] *= -1; } } if (!f.u) for (let j = 0; j < n; j++) uv[j * 2] = p[j * 3 + 1]; if (f.u) { const U_ = new Uint16Array(b64(f.u)); for (let j = 0; j < n * 2; j++) uv[j] = U_[j] / 65535; }
  if (esp) for (let j = 0; j < i.length; j += 3) { const a = i[j + 1]; i[j + 1] = i[j + 2]; i[j + 2] = a; } q = { p, n: no, s: no, uv, i, t }; fcache.set(nome, q); return q;
}
// a mesma forma com a junta dobrada (joelho de quem senta, cotovelo de quem segura algo): dobra em x abaixo de yk
export function dobrada(nome, yk, a) {
  const key = nome + '|' + yk + '|' + a.toFixed(2); let q = fcache.get(key); if (q) return q; const f = forma(nome), p = f.p.slice(), n = f.n.slice(); for (let j = 0; j < p.length; j += 3) { const w = SS(yk + .06, yk - .06, p[j + 1]), c = Math.cos(a * w), s = Math.sin(a * w), y = p[j + 1] - yk, z = p[j + 2]; p[j + 1] = yk + c * y - s * z; p[j + 2] = s * y + c * z; const m = n[j + 1], o = n[j + 2]; n[j + 1] = c * m - s * o; n[j + 2] = s * m + c * o; } q = { ...f, p, n, s: n }; fcache.set(key, q); return q;
}
const rgbCache = new Map();
export function rgb(h) { if (Array.isArray(h)) return h; let c = rgbCache.get(h); if (!c) { const k = new T.Color(h); rgbCache.set(h, c = [k.r, k.g, k.b]); } return c; }

const E = new T.Euler(), M4 = new T.Matrix4();
export const FOLHAS = []; // moitas e copas do mundo: [x, y, z, raio], para farfalhar quando alguém passa
export class Geo {
  constructor(limb = false) { this.P = []; this.N = []; this.S = []; this.C = []; this.F = []; this.V = limb ? [] : null; this.I = []; this.J = []; this.base = null; this.q = 1; } // q: capricho nas curvas
  at(x, y, z, ry = 0, s = 1) { this.base = { x, y, z, c: Math.cos(ry), s: Math.sin(ry), k: s }; return this; }
  off() { this.base = null; return this; }
  // o: {rx,ry,rz, sl:sem contorno, fx:[t,a,b,c], win:[tipo,larg,alt,seed], c2, piv:[x,y,z,amp]}
  add(q, x, y, z, sx, sy, sz, color, o = {}) {
    const v0 = this.P.length / 3, n = q.p.length / 3; E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); const e = M4.makeRotationFromEuler(E).elements;
    const c1 = rgb(color), c2 = o.c2 ? rgb(o.c2) : null, fx = o.fx, b = this.base, pv = o.piv, win = o.win; if (this.mundo && fx && fx[0] === 12 && sy > .3 && sx > .35) FOLHAS.push(b ? [b.x + (x * b.c + z * b.s) * b.k, b.y + y * b.k, b.z + (-x * b.s + z * b.c) * b.k, Math.max(sx, sz) * b.k] : [x, y, z, Math.max(sx, sz)]);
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
      if (c2) { const t = q.p[j + 1] + .5; this.C.push(lerp(c2[0], c1[0], t), lerp(c2[1], c1[1], t), lerp(c2[2], c1[2], t)); } else if (q.t) { const t = q.t[i], u = 1 - (1 - t) * .82; this.C.push(c1[0] * t, c1[1] * (t * .4 + u * .6), c1[2] * u); } else this.C.push(c1[0], c1[1], c1[2]);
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
    f('position', this.P, 3); const b = !this.mundo; g.setAttribute('normal', miudo(this.N, b)); g.setAttribute('aSn', miudo(this.S, b)); g.setAttribute('color', corMiuda(this.C)); f('aFx', this.F, 4); if (this.V) f('aPiv', this.V, 4);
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
