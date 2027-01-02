// Ondas que quebram: a mesma forma vale para o desenho (na placa de vídeo) e para a física (aqui), por isso a prancha encosta na água de verdade.
import { T, U, SS, clamp, lerp, rnd, pick, GLSL_FIN } from './ink.js';
import { H, OND, GLSL_MAR, shoreZ, root } from './world.js';
import { G } from './state.js';
import { spawn, burst, pow, SH } from './fx.js';
import { pl, setFace } from './player.js';
import { sky } from './sky.js';
// ---------- o perfil da onda, em quatro momentos ----------
// cada par é [para trás (+) ou para a areia (-), altura], em medidas da própria onda. Do raso na frente, sobe a parede, passa pela crista e desce por trás
const LISA = [[-3.6, 0], [-2.9, .01], [-2.4, .02], [-2, .05], [-1.65, .1], [-1.35, .17], [-1.08, .26], [-.84, .37], [-.63, .49], [-.45, .61], [-.3, .72], [-.18, .81], [-.08, .88], [0, .93], [.07, .965], [.14, .985], [.2, .995], [.26, 1], [.34, .995], [.45, .98], [.62, .93], [.86, .82], [1.2, .64], [1.7, .4], [2.4, .15], [3.4, 0]];
const TUBO = [[-3.6, 0], [-2.7, -.01], [-2.1, -.02], [-1.65, -.02], [-1.25, .01], [-.92, .07], [-.62, .16], [-.36, .28], [-.16, .43], [-.03, .59], [.02, .74], [-.03, .89], [-.16, 1], [-.36, 1.06], [-.6, 1.04], [-.82, .95], [-.98, .82], [-1.03, .79], [-.88, 1], [-.6, 1.13], [-.28, 1.17], [.1, 1.1], [.5, .88], [1.05, .55], [1.9, .2], [3.2, 0]];
const FECHA = [[-3.6, 0], [-2.7, -.01], [-2.1, -.02], [-1.65, -.02], [-1.25, .01], [-.92, .07], [-.62, .16], [-.36, .28], [-.16, .43], [-.05, .59], [-.02, .74], [-.09, .88], [-.24, .97], [-.46, 1], [-.8, .92], [-1.12, .68], [-1.36, .34], [-1.5, .02], [-1.42, .42], [-1.14, .85], [-.7, 1.08], [-.12, 1.06], [.4, .84], [1, .52], [1.8, .2], [3.2, 0]];
const MASSA = [[-3.6, 0], [-3, 0], [-2.6, 0], [-2.3, 0], [-2.1, .02], [-2, .13], [-1.92, .27], [-1.78, .4], [-1.58, .51], [-1.32, .59], [-1.05, .63], [-.8, .64], [-.55, .63], [-.3, .61], [-.05, .57], [.2, .53], [.45, .48], [.7, .43], [.95, .38], [1.2, .33], [1.45, .28], [1.7, .23], [2, .17], [2.4, .1], [2.9, .04], [3.4, 0]];
export const NP = 26, KS = [LISA, TUBO, FECHA, MASSA], RET = -8, CRISTA = 13.2;
const s2 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const VERT = `uniform vec4 uKa[26],uKb[26]; uniform vec4 uO,uE,uP; uniform vec2 uX; uniform float uTime; attribute vec2 aP; varying float vJ,vF,vD,vH; varying vec3 vW,vN;
  float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float env(float x){ return mix(uP.x,1.,smoothstep(uE.x,uE.y,x))*mix(1.,uP.y,smoothstep(uE.z,uE.w,x)); }
  float fase(float x){ float q=(x-uO.x)/uP.z; return 3.-smoothstep(1.5,9.,q)-smoothstep(-3.,1.5,q)-smoothstep(-8.,-3.,q); }
  vec3 pt(float x, float j){ int i=int(clamp(j,0.,25.)); float f=fase(x), h=uO.z*env(x); vec4 a=uKa[i], b=uKb[i]; vec2 p=mix(mix(a.xy,a.zw,clamp(f,0.,1.)),b.xy,clamp(f-1.,0.,1.)); float m=clamp(f-2.,0.,1.); p=mix(p,b.zw,m); h*=mix(1.,uP.w,m);
    float c=smoothstep(4.,7.,j)*(1.-smoothstep(19.,24.,j)); float bo=(ns(vec2(x*.95,j*.42-uTime*1.9))-.38+.5*(ns(vec2(x*2.1,j*.8-uTime*2.6))-.5))*m*c; p.y+=bo*.5; p.x-=bo*.42; p.y+=(1.-m)*smoothstep(3.,8.,j)*.018*sin(x*1.3+j*.5-uTime*3.); return vec3(x,uO.w+h*p.y,uO.y+h*p.x); }
  float malha(float a){ float c=clamp((uO.x-uX.x)/(uX.y-uX.x),0.,1.), l=a<c?c:1.-c, r=abs(a-c)/max(l,.001); return mix(uX.x,uX.y,c+sign(a-c)*l*mix(r,r*r,.62)); }   // mais pontos perto de onde a onda quebra
  void main(){ float x=malha(aP.x), j=aP.y; vec3 p=pt(x,j); vec3 dj=pt(x,min(j+1.,25.))-pt(x,max(j-1.,0.)), dx=pt(x+.45,j)-pt(x-.45,j); vN=normalize(cross(dj,dx)); vJ=j; vF=fase(x); vH=uO.z*env(x); vW=p; vec4 m=viewMatrix*vec4(p,1.); vD=-m.z; gl_Position=projectionMatrix*m; }`;
const FRAG = `varying float vJ,vF,vD,vH; varying vec3 vW,vN; uniform vec4 uO; uniform float uZs,uNasce; ${GLSL_FIN}
  ${GLSL_MAR}
  float bolha(vec2 p){ vec2 i=floor(p),f=p-i; float d=1.; for(int a=-1;a<2;a++) for(int b=-1;b<2;b++){ vec2 g=vec2(float(a),float(b)); vec2 o=vec2(hh(i+g),hh(i+g+7.3)); d=min(d,length(g+.5+.38*sin(uTime*1.3+6.28*o)-f)); } return d; }   // espuma em bolotas
  void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW); float alt=max(vW.y-uO.w,0.), t=alt/max(uO.z,.3), k=(vW.z-uZs)*.1; vec3 c0=mar(vec3(vW.x,0.,vW.z),k,vD);
    float on=.10*(vn(vec2(vW.x*.33,vJ*.8-uTime*1.1))-.5)+.05*(vn(vec2(vW.x*1.3,vJ*1.6-uTime*2.))-.5), g=t+on;            // faixas de luz: a parte fina da onda deixa o sol passar
    vec3 c=mix(vec3(.10,.46,.74),vec3(.13,.58,.80),smoothstep(.17,.20,g)); c=mix(c,vec3(.20,.72,.84),smoothstep(.40,.43,g)); c=mix(c,vec3(.36,.88,.86),smoothstep(.64,.67,g)); c=mix(c,vec3(.62,.97,.90),smoothstep(.86,.89,g));
    float teto=smoothstep(11.5,13.5,vJ)*(1.-smoothstep(16.6,17.2,vJ))*smoothstep(.5,1.,vF); c=mix(c,vec3(.07,.50,.68),teto*.75);
    float cara=smoothstep(2.6,4.6,vJ)*(1.-smoothstep(16.,17.,vJ)), a1=abs(vn(vec2(vW.x*.85+vJ*.10,vJ*.34-uTime*1.5))-.5), a2=abs(vn(vec2(vW.x*2.3-vJ*.12,vJ*.5-uTime*2.6)+7.)-.5);   // a água sobe pela parede
    c=mix(c,vec3(1.),cara*(smoothstep(.045,.02,a1)*.75+smoothstep(.035,.015,a2)*.4)*smoothstep(.1,.3,vH));
    float m=smoothstep(2.02,2.55,vF), r1=vn(vec2(vW.x*1.7,uTime*1.6)), r2=vn(vec2(vW.x*.8+3.,vJ*.7-uTime*1.2));
    float labio=smoothstep(.35,1.,vF)*step(15.6-2.2*r1*smoothstep(.6,1.6,vF),vJ)*step(vJ,19.2+2.6*r2); float cr=(1.-smoothstep(.2,.8,vF))*smoothstep(1.1,1.9,vH)*step(16.4-.9*r1,vJ)*step(vJ,18.4+r2);
    float raiz=smoothstep(1.1,2.,vF)*step(abs(vJ-3.4-1.6*r2),.9+.8*r1);                                                       // respingo onde o lábio bate na água
    float massa=m*step(3.4+1.6*r1,vJ)*(1.-step(22.6+1.8*r2,vJ)); float es=max(max(labio,cr*.9),max(raiz*.95,massa));
    float lc=abs(vn(vec2(vW.x*1.25,vJ*.75-uTime*.9))-vn(vec2(vW.x*1.6,vJ*.95+uTime*.5)+5.)), rend=smoothstep(.13,.07,lc); es=max(es,rend*.9*max(smoothstep(19.,21.,vJ)*smoothstep(.8,1.8,vF)*(1.-smoothstep(24.4,25.,vJ)),smoothstep(1.6,2.2,vF)*cara*(1.-m)));
    float bol=vn(vec2(vW.x*1.5,vJ*.62-uTime*1.7)+2.); vec3 w=vec3(1.); if(es>.02&&vD<90.){ float d=bolha(vec2(vW.x*.92,vJ*.40-uTime*1.1))-.16*N.y+.10*(bol-.5); w=mix(w,vec3(.78,.92,.99),smoothstep(.42,.45,d)); w=mix(w,vec3(.55,.80,.95),smoothstep(.60,.63,d)*(.45+.55*m)); d=bolha(vec2(vW.x*2.1+4.,vJ*.85-uTime*1.8)); w=mix(w,vec3(1.),smoothstep(.24,.20,d)*.8); }
    c=mix(c,w,es);
    float l=smoothstep(-.12,.06,dot(N,normalize(uSun))-.06); vec3 L=mix(uShade,uLit,mix(.46,.90,l)); c*=L*(1.-.14*uWet);
    float rim=(1.-smoothstep(.05,.15,abs(dot(N,V))))*smoothstep(9.5,12.,vJ)*(1.-smoothstep(30.,60.,vD)); c=mix(c,vec3(.07,.10,.25),rim*.75*smoothstep(.35,.8,alt)*(1.-m*.35));     // traço de nanquim na silhueta
    c+=vec3(.05,.50,.72)*uNight*es*(.35+.5*bol);                                                                                // à noite a espuma brilha azul
    c=mix(c0,c,max(smoothstep(.05,.30,alt+on*.6),es*smoothstep(.02,.08,alt))); c=mix(c0,c,uNasce);
    gl_FragColor=vec4(fin(c,vD*.8),1.); }`;
const geos = {}; const malha = n => { if (geos[n]) return geos[n]; const P = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j < NP; j++) P.push(i / n, j); for (let i = 0; i < n; i++) for (let j = 0; j < NP - 1; j++) { const v = i * NP + j; I.push(v, v + 1, v + NP, v + NP, v + 1, v + NP + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(P.length / 2 * 3), 3)); g.setAttribute('aP', new T.Float32BufferAttribute(P, 2)); g.setIndex(I); return geos[n] = g; };
const KA = [], KB = []; for (let i = 0; i < NP; i++) { KA.push(new T.Vector4(...LISA[i], ...TUBO[i])); KB.push(new T.Vector4(...FECHA[i], ...MASSA[i])); }

export class Onda {
  constructor(o = {}) { // xc: onde ela está quebrando · z: linha da crista · h: altura · e: onde nasce e onde acaba de lado · esc: tamanho do trecho que fecha
    Object.assign(this, { xc: 0, z: 0, h: 4, y: 0, e: [-1e4, -9999, 9999, 1e4], pe: 0, pd: 0, esc: 1, dec: 1, zs: 126, x0: 0, x1: 90, nasce: 1, vz: 0 }, o); const n = o.n || 60;
    this.u = { uKa: { value: KA }, uKb: { value: KB }, uO: { value: new T.Vector4() }, uE: { value: new T.Vector4() }, uP: { value: new T.Vector4() }, uX: { value: new T.Vector2() }, uZs: { value: 0 }, uNasce: { value: 1 } }; this.m = new T.Mesh(malha(n), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, ...this.u }, vertexShader: VERT, fragmentShader: FRAG })); this.m.frustumCulled = false; root.add(this.m); this.poe();
  }
  poe() { const u = this.u; u.uO.value.set(this.xc, this.z, this.h, this.y); u.uE.value.set(...this.e); u.uP.value.set(this.pe, this.pd, this.esc, this.dec); u.uX.value.set(this.x0, this.x1); u.uZs.value = this.zs; u.uNasce.value = this.nasce; }
  env(x) { const e = this.e; return lerp(this.pe, 1, s2(e[0], e[1], x)) * lerp(1, this.pd, s2(e[2], e[3], x)); }
  fase(x) { const q = (x - this.xc) / this.esc; return 3 - s2(1.5, 9, q) - s2(-3, 1.5, q) - s2(-8, -3, q); } // 0 lisa · 1 tubo · 2 fechando · 3 só espuma
  alt(x) { return this.h * this.env(x) * lerp(1, this.dec, clamp(this.fase(x) - 2, 0, 1)); }
  ponto(x, j, o = [0, 0]) { j = clamp(j, 0, NP - 1.001); const i = Math.floor(j), t = j - i, f = this.fase(x), k = Math.min(2, Math.floor(f)), g = f - k, A = KS[k], B = KS[k + 1], h = this.alt(x); const Z = q => lerp(A[q][0], B[q][0], g), Y = q => lerp(A[q][1], B[q][1], g); o[0] = this.y + h * lerp(Y(i), Y(i + 1), t); o[1] = this.z + h * lerp(Z(i), Z(i + 1), t); return o; } // [altura, z]
  acha(x, z) { const h = this.alt(x); if (h < .08) return null; const r = (z - this.z) / h; if (r < -3.6 || r > 3.4) return null; const f = this.fase(x), k = Math.min(2, Math.floor(f)), g = f - k, A = KS[k], B = KS[k + 1]; let a = lerp(A[0][0], B[0][0], g); for (let i = 1; i < NP; i++) { const b = lerp(A[i][0], B[i][0], g); if (r >= a && r <= b) { const t = (r - a) / (b - a || 1); return { j: i - 1 + t, y: this.y + h * lerp(lerp(A[i - 1][1], B[i - 1][1], g), lerp(A[i][1], B[i][1], g), t), f, h, o: this }; } a = b; } return null; }
  fim() { root.remove(this.m); this.m.material.dispose(); }
}

// ---------- as praias que têm surfe ----------
export const PICOS = [{ n: 'Miaucabana', x0: -52, x1: 37, id: 'copa' }, { n: 'Recreio', x0: -1478, x1: -1380, id: 'recreio' }];
let P = null, vivas = [], prox = 1, sw = null, serie = 0, quer = 0; export const pico = () => P, ondas = () => vivas, querem = () => quer;
// quem está na prancha escolhe o tamanho: a próxima onda que ainda não quebrou já vem assim. Sem escolha (0), o mar manda de tudo um pouco
export function tamanho(h) { quer = h || 0; if (!quer || !P) return; for (const o of vivas) if (!o.quebra) o.pede = 0; const o = vivas.filter(o => !o.quebra && o.z > P.zs + 56).sort((a, b) => a.z - b.z)[0]; if (o) { o.H = quer; o.pede = 1; } else nasce(); prox = 9; }
OND.f = (x, z) => { if (!P || x < P.x0 - 2 || x > P.x1 + 2) return 0; let y = 0; for (const o of vivas) { const q = o.acha(x, z); if (q && q.y > y) y = q.y; } return y; };
export const naOnda = (x, z) => { let m = null; if (P) for (const o of vivas) { const q = o.acha(x, z); if (q && (!m || q.y > m.y)) m = q; } return m; };
function lencol() { // a água que sobe na areia quando a espuma chega, e volta deixando o chão molhado
  const n = 44, m = 9, L = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) L.push(i / n, j / m); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v = i * (m + 1) + j; I.push(v, v + 1, v + m + 1, v + m + 1, v + 1, v + m + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(L.length / 2 * 3), 3)); g.setAttribute('aP', new T.Float32BufferAttribute(L, 2)); g.setIndex(I); sw = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { ...U, uS: { value: [0, 0, 0].map(() => new T.Vector4(0, 0, -9, 0)) }, uQ: { value: new T.Vector4() }, uZs: { value: 0 } },
    vertexShader: 'attribute vec2 aP; uniform float uZs; varying vec3 w; varying float d; void main(){ w=position; vec4 m=viewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: `varying vec3 w; varying float d; uniform vec4 uS[3],uQ; uniform float uZs; ${GLSL_FIN}
    ${GLSL_MAR}
    void main(){ float lado=smoothstep(uQ.x,uQ.x+16.,w.x)*(1.-smoothstep(uQ.y-16.,uQ.y,w.x)), agua=0., esp=0., mol=0.; float rec=uZs-w.z; for(int i=0;i<3;i++){ float t=uTime-uS[i].z; if(t<0.||t>13.) continue; float A=uS[i].w*lado*(.82+.36*vn(vec2(w.x*.16+uS[i].z,1.))+.10*sin(w.x*.9+uS[i].z)); float sobe=t<1.7?sin(t/1.7*1.5708):max(0.,1.-(t-1.7)/4.2); float f=A*sobe; float max_=A*(t<1.7?sobe:1.); if(rec<f){ agua=1.; float b=f-rec; float r=abs(vn(w.xz*1.7+vec2(0.,uTime*.35))-vn(w.xz*2.1-vec2(0.,uTime*.3)+4.)); esp=max(esp,max(smoothstep(.55,.35,b+.35*vn(w.xz*3.)),smoothstep(.11,.05,r)*(1.-smoothstep(1.,4.5,b))*(1.-smoothstep(3.,5.5,t)))); } if(rec<max_) mol=max(mol,1.-smoothstep(5.,12.,t)); }
      if(agua<.5&&mol<.02) discard; vec3 c=mix(vec3(.62,.93,.88),vec3(1.),esp); c*=mix(uShade,uLit,.88); c+=vec3(.05,.45,.65)*uNight*esp*.5; float a=agua>.5?mix(.62,.97,esp):0.; vec3 s=vec3(.38,.29,.18)*mix(uShade,uLit,.8); if(agua<.5){ c=s; a=mol*.30; } gl_FragColor=vec4(fin(c,d*.8),a); }` })); sw.frustumCulled = false; sw.visible = false; root.add(sw);
}
function abrePico(p) {
  P = p; vivas.forEach(o => o.fim()); vivas = []; prox = .1; U.uPico.value.set(0, 0, 0, 0); if (!p) { sw && (sw.visible = false); return; }
  p.zs ??= shoreZ((p.x0 + p.x1) / 2); U.uPico.value.set(p.x0 - 4, p.x1 + 4, p.zs + 82, 1); if (!sw) lencol(); const q = sw.geometry.attributes, A = q.position.array; for (let i = 0; i < q.aP.count; i++) { const x = lerp(p.x0, p.x1, q.aP.array[i * 2]), z = p.zs + 2.5 - q.aP.array[i * 2 + 1] * 12; A[i * 3] = x; A[i * 3 + 1] = Math.max(.015, H(x, z) + .035); A[i * 3 + 2] = z; } q.position.needsUpdate = true; const u = sw.material.uniforms; u.uQ.value.set(p.x0, p.x1, 0, 0); u.uZs.value = p.zs; u.uS.value.forEach(s => s.z = -99); sw.visible = true;
  for (const z of pl.st === 'surfe' ? [14] : [46, 14]) nasce(p.zs + z); /* quem volta de uma onda acha a água calma em volta */ if (pl.st === 'surfe') prox = 1.2;
}
function nasce(z = P.zs + 68) { const f = 1 + .25 * U.uWet.value, r = Math.random(), w = P.x1 - P.x0; serie++; const h = quer || (r < .34 ? rnd(1.05, 1.4) : r < .78 ? rnd(2, 2.5) : rnd(3.2, 3.8)) * f; vivas.push(new Onda({ n: 72, x0: P.x0, x1: P.x1, e: [P.x0, P.x0 + 15, P.x1 - 20, P.x1 - 1], esc: .62, zs: P.zs, z, zn: z, H: h, pede: quer ? 1 : 0, h: .1, xc: P.x0 - 9, quebra: 0, vp: w / 9.4, dir: 1 })); }
G.reabrePico = () => abrePico(P); G.fechaPico = () => abrePico(null); const VAI = { on: 0 }; export const pausaOndas = k => { VAI.on = k; vivas.forEach(o => o.m.visible = !k); if (sw) sw.visible = !k && !!P; };
export function anda(o, dt) { // vem do fundo, cresce quando sente o raso, quebra de um lado para o outro e chega na areia só com espuma
  const d = o.z - o.zs, c = lerp(3.5, 6.2, SS(8, 52, d)); o.vz = -c; o.z -= c * dt; const cres = SS(68, 40, d), fim = SS(24, 1, d); o.h = o.H * lerp(.06, 1, cres) * lerp(1, .8, SS(16, 6, d)); o.dec = lerp(1, .34, fim); o.nasce = SS(66, 58, d); if (d < lerp(28, 50, clamp((o.H - 1) / 2.8, 0, 1))) { /* onda maior sente o fundo antes e quebra mais longe da areia */ if (!o.quebra) { o.quebra = 1; const l = Math.hypot(clamp(pl.p.x, o.x0, o.x1) - pl.p.x, o.z - pl.p.z, Math.max(0, pl.p.y - 3) * 1.7); if (l < 85) G.sfx.onda((pl.st === 'surfe' ? 1 : .7) * clamp(1 - l / 90, .05, 1), 0, o.H); } o.xc += o.vp * dt * (d < 16 ? 1.8 : 1); } o.poe();
}
export function updateOndas(dt) {
  const p = pl.p, c = G.camera.position; U.uMar.value += ((.17 + .15 * U.uWet.value + .05 * (sky.cur.wind || 0)) - U.uMar.value) * Math.min(1, dt); if (VAI.on) return;
  let m = null; for (const q of PICOS) { const x = clamp(c.x, q.x0, q.x1), d = Math.hypot(c.x - x, c.z - (q.zs || (q.zs = shoreZ((q.x0 + q.x1) / 2))) - 20); if (d < (P === q ? 215 : 195) && c.y < 90) m = q; } if (m !== P) abrePico(m); if (!P) return;
  prox -= dt; if (prox < 0) { prox = serie % 3 === 2 ? rnd(11, 13) : rnd(7.6, 9.4); nasce(); }
  for (let i = vivas.length - 1; i >= 0; i--) {
    const o = vivas[i]; anda(o, dt); if (o.z < o.zs + 5 && !o.bateu) { o.bateu = 1; const u = sw.material.uniforms.uS.value; u.unshift(u.pop()); u[0].set(0, 0, U.uTime.value + .15, 3.3 + o.H * .9); } if (o.z < o.zs - 1) { o.fim(); vivas.splice(i, 1); continue; }
    const L = Math.hypot(c.x - clamp(c.x, o.x0, o.x1), c.z - o.z); if (L < 75 && o.quebra) for (let k = 0; k < 2; k++) if (Math.random() < dt * 26) { // borrifo na ponta que quebra e espuma pulando na frente
        const q = k ? rnd(-16, -3) : rnd(-3, 2), x = o.xc + q; if (x < o.x0 + 6 || x > o.x1 - 8) continue; const a = o.ponto(x, k ? rnd(5, 11) : 17); spawn(k ? SH.fumaca : SH.gota, x, a[0] + .1, a[1], { vx: rnd(-1, 1), vy: rnd(1.5, 5), vz: k ? -rnd(2, 5) : rnd(1, 4), c: k ? '#ffffff' : pick(['#fff', '#d9f6ff']), s: k ? rnd(.25, .6) : .2, g: 9, l: .75 }); }
  }
  empurra(dt);
}
let ultima = null;
function empurra(dt) { // quem está na água sente a onda: a lisa levanta, a espuma carrega para a areia
  const p = pl.p, V = pl.veh, st = pl.st; pl.caldo = Math.max(0, (pl.caldo || 0) - dt); if (G.drive || G.freeze > 0 || !(V ? pl.voa === 0 || pl.voa === undefined : st === 'nado' || st === 'livre')) return; if (p.y > 4 || V && !(V.k === 'jetski' || V.k === 'cisne' || V.k === 'jacare')) return; const q = naOnda(p.x, p.z); if (!q || q.h < .25 || p.y > q.y + .8) return;
  const m = q.f > 2.1 && q.j > 4 && q.j < 20, k = clamp(q.h / 1.3, .2, 1); if (m) { const v = -q.o.vz * (V ? .5 : .92) * k; if (H(p.x, p.z - v * dt) < .3) p.z -= v * dt; if (Math.random() < dt * 30) spawn(SH.fumaca, p.x + rnd(-.8, .8), q.y + rnd(0, .4), p.z + rnd(-.5, .5), { vy: rnd(1, 4), vz: -3, s: rnd(.2, .45), g: 8, l: .6 }); if (!V && st === 'nado' && q.h > .85 && ultima !== q.o) { ultima = q.o; pl.caldo = 1.1; G.sfx.splash(); pow('CALDO!', p, { dy: 1.6, s: 50, c: '#5fd3ee' }); setFace('uau', 1.2); burst(SH.gota, p, 18, { c: ['#fff', '#d9f6ff'], up: 8, v: 5, s: .26, g: 14 }); if (G.marca('dica', 'caldo')) G.ui.caption('A espuma leva para a areia. Mergulhe por baixo da onda, ou pegue a prancha e surfe!'); } }
  else if (q.j > 3 && q.j < 15 && q.f < 2.1) p.z -= 1.1 * k * dt;
}
