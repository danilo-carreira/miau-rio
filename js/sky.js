// Céu, relógio e clima.
import { T, U, VISTA, lerp, clamp, SS, rnd, seeded, GLSL_FIN, GLSL_TETO } from './ink.js';
const C = h => new T.Color(h);
//        hora  luz        sombra     céu alto   meio       horizonte
const K = [[0, '#7f8fe0', '#3e4590', '#10153f', '#1f2867', '#36438f'], [4.6, '#7f8fe0', '#3e4590', '#141a4a', '#28306e', '#3f4b94'], [5.5, '#d6b0c8', '#5f5ba4', '#33448f', '#a878b4', '#ff9f8c'], [6.3, '#ffcfa8', '#7a75b4', '#4a78cc', '#f0aebc', '#ffc08c'], [7.6, '#fff2d8', '#8f97cc', '#3b9bea', '#86cbf5', '#d4efff'], [12, '#ffffff', '#98a5d6', '#1f86e8', '#5cb8f7', '#c4ecff'], [16, '#fff4d6', '#949bcc', '#2f90e6', '#78c4f3', '#d2ecfd'], [17.6, '#ffcf8a', '#8a72b4', '#4676d2', '#f3b0a4', '#ffc670'], [18.6, '#ff9c80', '#6a559c', '#433c92', '#c9619c', '#ff8660'], [19.4, '#a48ed8', '#4d4790', '#232660', '#5a4796', '#a4629e'], [20.2, '#8792e0', '#42478f', '#161b4e', '#2a2f74', '#454896'], [24, '#7f8fe0', '#3e4590', '#10153f', '#1f2867', '#36438f']].map(k => [k[0], ...k.slice(1).map(C)]);
// cl: nuvens fofas · ci: riscos finos lá no alto · ch: nuvens carregadas · dk: escuro
export const WX = {
  sol: { n: 'Sol', cl: .16, ci: 0, ch: 0, rain: 0, fog: 0, wind: .8, dk: 0 }, nuvens: { n: 'Nublado', cl: 1, ci: 0, ch: .16, rain: 0, fog: .1, wind: 1.2, dk: .22 }, vento: { n: 'Ventania', cl: .5, ci: 1, ch: 0, rain: 0, fog: 0, wind: 4, dk: .08 },
  chuva: { n: 'Chuva', cl: .4, ci: 0, ch: .8, rain: .6, fog: .25, wind: 1.6, dk: .45 }, temporal: { n: 'Temporal', cl: .2, ci: 0, ch: 1, rain: 1, fog: .35, wind: 3.2, dk: .72 }, neblina: { n: 'Neblina', cl: .5, ci: 0, ch: 0, rain: 0, fog: 1, wind: .4, dk: .15 }, arco: { n: 'Arco-íris', cl: .3, ci: 0, ch: .1, rain: .06, fog: 0, wind: .8, dk: 0 },
};
// o mesmo tempo nunca tem o mesmo céu: cada vez que muda, sorteia um destes
const CEUS = {
  sol: [{ n: 'Céu limpo', cl: 0 }, { n: 'Céu limpo', cl: 0, ci: 1 }, { n: 'Sol', cl: .12 }, { n: 'Sol', cl: .24, ci: .5 }, { n: 'Sol com nuvens', cl: .42 }, { n: 'Sol entre nuvens', cl: .68 }],
  nuvens: [{ cl: .85, dk: .12, ch: 0 }, { cl: 1, dk: .24, ch: .2 }, { cl: 1, dk: .34, ch: .42 }], vento: [{ cl: .25 }, { cl: .5 }, { cl: .8, ci: .4 }], chuva: [{ n: 'Garoa', ch: .55, rain: .34, dk: .3 }, {}, { ch: .95, rain: .75, dk: .55 }], arco: [{}, { cl: .5, ch: .2 }],
};
// chance do que vem depois de cada tempo: chuva é visita rara
const NEXT = { sol: { sol: 52, nuvens: 30, vento: 18 }, nuvens: { sol: 62, vento: 18, neblina: 12, chuva: 6, temporal: 2 }, vento: { sol: 70, nuvens: 30 }, chuva: { arco: 64, nuvens: 36 }, temporal: { arco: 100 }, neblina: { sol: 62, nuvens: 38 }, arco: { sol: 82, nuvens: 18 } }; // dá uma chuva por hora de jogo, mais ou menos
// gatinho que só aparece num tempo raro não fica para sempre esperando: depois de muitas trocas, esse tempo vem
let espera = 0;
function proximo(wx) { const f = sky.falta ? sky.falta() : []; if (f.length && ++espera > 24 && !f.includes(wx)) { const k = f[Math.floor(Math.random() * f.length)]; if (k !== 'arco' || !isNight()) { espera = 0; return k; } } const o = Object.entries(NEXT[wx]); let r = Math.random() * o.reduce((a, b) => a + b[1], 0); for (const [k, w] of o) if ((r -= w) <= 0) return k; return 'sol'; }
export const sky = { hour: 8.6, wx: 'sol', left: 75, cur: { ...WX.sol }, alvo: { ...WX.sol, cl: .3 }, nome: 'Sol', night: 0, day: 1, speed: 24 / 420, frozen: false, onThunder: null, onChange: null, fundo: 0, casa: 0, magico: 0, susto: 0, prende: 0 };
const tA = C('#fff'), tB = C('#fff'), gr = C('#8b95ad'), gd = C('#3c4266');
let dome, nuv, raio, rain, sun, thunder = 6, deriva = 0, pronto = 0, brilho = 0, cad = -1, cadT = 9;
export let light;

export function buildSky(scene) {
  sun = light = new T.DirectionalLight(0xffffff, 1); light.castShadow = true; light.shadow.mapSize.set(2048, 2048); const c = light.shadow.camera; c.left = c.bottom = -38; c.right = c.top = 38; c.near = 5; c.far = 170; light.shadow.bias = -.0003; light.shadow.normalBias = .056; scene.add(light, light.target);
  dome = new T.Mesh(new T.SphereGeometry(900, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...U, uTop: { value: C('#39f') }, uMid: { value: C('#8cf') }, uHor: { value: C('#cef') }, uSunP: { value: new T.Vector3() }, uMoonP: { value: new T.Vector3() }, uBow: { value: 0 }, uCl: { value: 0 }, uCh: { value: 0 }, uFase: { value: 0 }, uCadA: { value: new T.Vector3() }, uCadB: { value: new T.Vector3() }, uCadT: { value: -1 }, uRaio: { value: new T.Vector4(0, 1, 0, 0) }, uRidge: { value: C('#7aa') } },
    vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: `varying vec3 v; uniform vec3 uTop,uMid,uHor,uSunP,uMoonP,uRidge,uCadA,uCadB; uniform vec4 uRaio; uniform float uBow,uCl,uCh,uFase,uCadT,uNight,uTime,uDot; ${GLSL_FIN}
    float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
    float pf(float x){ return sqrt(max(0.,1.-4.*x*x)); }
    float puf(float x){ x=fract(x)-.5; return sqrt(max(0.,1.-4.*x*x)); }
    void main(){ vec3 d=normalize(v); float y=clamp(d.y,0.,1.); vec2 gp=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/(uDot*1.5); float dd=length(fract(gp)-.5);
      float t=sqrt(y); vec3 c=mix(uHor,uMid,smoothstep(.06,.46,t)); c=mix(c,uTop,smoothstep(.38,.92,t));
      float f1=smoothstep(.40,.46,t+.05*(dd-.25)); c=mix(c,mix(uMid,uTop,.5),.10*f1);                                        // degrau suave de gibi
      float band=smoothstep(.55,.12,t); c=mix(c,mix(uHor,vec3(1.),.35),step(dd,.42*band)*.35*(1.-uNight*.8));
      float s=distance(d,uSunP), an=atan(d.y-uSunP.y, dot(d-uSunP,normalize(cross(uSunP,vec3(0.,1.,0.))))), vis=(1.-min(1.,uCl*.35+uCh))*smoothstep(-.12,.0,uSunP.y), raso=1.-smoothstep(.1,.5,uSunP.y);
      c+=vec3(1.,.72,.36)*(exp(-s*mix(4.2,2.3,raso))*mix(.24,.40,raso)+exp(-s*13.)*.16)*vis*(1.-uNight*.5);                                          // claridade em volta do sol
      c+=vec3(1.,.93,.72)*smoothstep(.42,.58,abs(fract(an*9./6.2832+uTime*.006)-.5)*2.)*exp(-s*3.4)*.13*vis*(1.-uNight);                 // leque de raios
      float ray=.128+.018*step(.5,fract(an*12./6.283+uTime*.05)); if(s<ray) c=mix(c,vec3(1.,.86,.36),vis*.9); if(s<.085) c=mix(c,vec3(1.,.95,.62),vis); if(abs(s-.087)<.003) c=mix(c,vec3(.75,.42,.12),vis*.8);
      float mv=uNight*(1.-min(1.,uCl*.3+uCh)), m=distance(d,uMoonP);
      if(uNight>.25){
        float vl=dot(d,normalize(vec3(.62,.38,-.68))), fx_=exp(-vl*vl*16.); vec2 q=vec2(atan(d.x,d.z)*5.,d.y*7.); float nb=vn(q*1.3)*.6+vn(q*3.1+4.)*.4; c+=vec3(.42,.40,.72)*fx_*smoothstep(.35,.85,nb)*.36*mv*smoothstep(.04,.3,d.y);   // Via Láctea
        vec2 g=vec2(atan(d.x,d.z)*20.,d.y*34.), id=floor(g), f=fract(g)-.5; float r=h2(id); if(r>.80&&d.y>.05){ float tw=.6+.4*sin(uTime*2.+r*90.), tm=r>.965?.30:r>.9?.20:.12; float st=min(abs(f.x),abs(f.y))*4.+length(f); c=mix(c,r>.93?vec3(1.,.86,.72):vec3(1.,.97,.86),step(st,tm*tw)*mv); }
        g=vec2(atan(d.x,d.z)*52.,d.y*70.); id=floor(g); f=fract(g)-.5; r=h2(id+7.); if(r>.90-.14*fx_&&d.y>.05) c=mix(c,vec3(.86,.88,1.),step(length(f),.13)*mv*.55);
        c+=vec3(.55,.60,1.)*exp(-m*7.)*.20*mv;
        if(uCadT>0.){ vec3 a=mix(uCadA,uCadB,max(0.,uCadT-.34)), b=mix(uCadA,uCadB,min(1.,uCadT)); vec3 ab=b-a; float k=clamp(dot(d-a,ab)/max(1e-5,dot(ab,ab)),0.,1.); float ds=distance(d,a+ab*k); c=mix(c,vec3(1.,.98,.85),smoothstep(.0052*k+.0012,.0,ds)*mv*(1.-smoothstep(1.,1.3,uCadT))*step(.002,k)); }
      }
      if(m<.085){ vec3 lado=normalize(cross(uMoonP,vec3(0.,1.,0.))); float cr=step(distance(d,uMoonP+vec3(.028,.02,.01)),.018)+step(distance(d,uMoonP+vec3(-.03,-.012,.02)),.013)+step(distance(d,uMoonP+vec3(.0,-.045,.0)),.010); vec3 lu=mix(vec3(1.,.97,.82),vec3(.86,.83,.74),min(cr,1.)); float esc=uFase>.96?0.:step(distance(d,uMoonP+lado*(uFase*.175)),.088); c=mix(c,mix(lu,mix(c,vec3(.30,.33,.62),.6),esc),mv); } if(abs(m-.087)<.003) c=mix(c,vec3(.1,.1,.25),mv);
      if(uBow>.01){ float q=distance(d,normalize(vec3(-.35,-.18,-1.))); float b=(q-.62)/.13; if(b>0.&&b<1.){ float i=floor(b*7.)/7.; vec3 rc=clamp(abs(fract((1.-i)*.83+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); c=mix(c,mix(rc,vec3(1.),.18),uBow*.8); } }
      { float a=(atan(d.x,d.z)+3.1416)/6.2832+uTime*.00018, cheio=mix(.22,1.,min(1.,uCl*2.6+uCh)), e=(.35+.65*smoothstep(-.35,.6,sin(a*12.566+.8)+.5*sin(a*31.416)))*cheio, h=.018*cheio+e*(.052*puf(a*13.)+.040*puf(a*29.+.3)+.020*puf(a*61.+.6)), k=(1.-uNight*.86)*(1.-uCh*.45);                 // nuvens fofas empilhadas lá no fundo
        float h2_=.004+e*(.040*puf(a*17.+.45)+.026*puf(a*43.+.1)); if(d.y>-.01&&d.y<h){ vec3 n=mix(uHor,vec3(1.),.66*k); n=mix(n,mix(uHor,uTop,.17),step(d.y,h2_)*.6); c=mix(c,n,.88*(1.-uCh*.45)); if(d.y>h-.0035) c=mix(c,mix(uTop,uHor,.35),.45*k); } }
      if(uCh>.3){ float a=atan(d.x,d.z), p=vn(vec2(a*5.+uTime*.02,2.)), l=step(.52,fract(a*46.+d.y*20.+uTime*.35)); c*=1.-.20*smoothstep(.40,.62,p)*(.45+.55*l)*smoothstep(.36,.05,d.y)*(uCh-.3); }                          // cortinas de chuva ao longe
      c+=vec3(.80,.80,1.)*exp(-distance(d,uRaio.xyz)*4.2)*uRaio.w*.34;
      float az=atan(d.x,-d.z); float rd=.045+.035*sin(az*3.+1.)+.03*sin(az*7.+.4)+.018*sin(az*13.); rd*=smoothstep(1.95,1.25,abs(az)); if(d.y<rd) c=mix(uRidge,uHor,.25+.3*step(d.y,rd-.006));
      if(d.y>-.004&&d.y<.05){ float as=atan(d.x,d.z), il=max(max(.021*pf((as+.62)/.20),.014*pf((as+.47)/.13)),max(.026*pf((as-.52)/.17),max(.013*pf((as-.66)/.16),.008*pf((as-.02)/.05))));      // ilhas lá no mar aberto
        il+=.0022*sin(as*160.)*step(.002,il)+.0015*sin(as*71.); if(il>.002&&d.y<il){ c=mix(mix(vec3(.24,.44,.36),uRidge,.45+.4*uNight),uHor,.44+.16*step(d.y,il-.0045)); }
        for(int i=0;i<4;i++){ float fi=float(i), v=fi<2.?.0016:.0034, x=mod(fi*1.13+.4+uTime*v*(fi==1.||fi==3.?-1.:1.),2.6)-1.3, q=(as-x)*(fi==1.||fi==3.?-1.:1.); vec3 k=vec3(-1.);
          if(fi<2.){ if(abs(q)<.040-.25*max(0.,.006-d.y)&&d.y<.0062) k=mix(vec3(.80,.27,.24),vec3(.20,.24,.36),step(.0022,d.y)); else if(q>-.030&&q<.022&&d.y>.0062&&d.y<.0062+.0036*(1.+floor(2.*h2(vec2(floor(q*170.),fi))))) k=.62+.36*cos(6.283*(h2(vec2(floor(q*170.),floor(d.y*278.)))+vec3(0.,.33,.67))); else if(q<-.030&&q>-.038&&d.y<.0165&&d.y>=.0062) k=vec3(.97,.96,.92); }
          else { float h=.021-d.y; if(d.y<.0028&&abs(q)<.0085) k=vec3(.97,.95,.90); else if(d.y>.0040&&h>0.&&((q>.0006&&q<h*.42)||(q<-.0006&&q>-h*.24))) k=fi==2.?vec3(1.):vec3(1.,.56,.42); }
          if(k.x>=0.) c=mix(mix(k,uRidge,uNight*.8),uHor,.30); } } if(d.y<0.) c=mix(c,uHor,.6);
      gl_FragColor=vec4(fin(c,0.),1.); }` }));
  dome.frustumCulled = false; dome.renderOrder = 50; /* depois do cenário: só pinta onde o céu aparece de verdade */ scene.add(dome); fazNuvens(scene); fazRaio(scene);
  // chuva
  { const n = 900, P = [], S = []; for (let i = 0; i < n; i++) { const a = Math.random(), b = Math.random(), c = Math.random(), k = i / n; for (let j = 0; j < 4; j++) { P.push(a, b, c); S.push(j & 1, j >> 1, k); } } const I = []; for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(S, 3)); g.setIndex(I);
    rain = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...U, uAmt: { value: 0 } }, vertexShader: GLSL_TETO + '\nattribute vec3 aS; uniform float uTime,uAmt,uWind; varying float a; void main(){ vec3 b=vec3(34.,22.,34.); vec3 p=position*b; float sp=26.+aS.z*8.; p.y-=uTime*sp; p.x+=uTime*uWind*2.; vec3 c=cameraPosition-vec3(viewMatrix[0][2],0.,viewMatrix[2][2])*10.; p=mod(p-c+b*.5,b)-b*.5+c; vec4 m=viewMatrix*vec4(p,1.); vec4 q=viewMatrix*vec4(p+vec3(uWind*.05,-.95,0.),1.); vec2 d=normalize((q.xy-m.xy)+1e-5); m=mix(m,q,aS.y); m.xy+=vec2(-d.y,d.x)*(aS.x-.5)*.045; a=step(aS.z,uAmt); gl_Position=projectionMatrix*m; if(a<.5||m.z>-2.4||p.y-.55<teto(p.xz)) gl_Position=vec4(2.,2.,2.,1.); }', fragmentShader: 'varying float a; uniform float uNight; void main(){ gl_FragColor=vec4(mix(vec3(.93,.98,1.),vec3(.65,.75,1.),uNight),.62*a); }' })); rain.frustumCulled = false; rain.renderOrder = 6; scene.add(rain); }
}

// ---------- nuvens desenhadas ----------
// um painel com 16 nuvens feito na hora: em cada ponto guarda para onde a bolota está virada (cor), o risco entre bolotas e a distância até a borda.
// com isso o contorno fica liso em qualquer tamanho e a luz do sol pinta cada nuvem do lado certo.
function painel() {
  const W = 640, Hh = 320, cw = 160, ch = 80, D = new Uint8Array(W * Hh * 4), R = seeded(11), r = (a, b) => a + (b - a) * R();
  for (let c = 0; c < 16; c++) {
    const B = [], tipo = c < 7 ? 0 : c < 10 ? 1 : c < 13 ? 2 : 3, X0 = (c % 4) * cw, Y0 = (c >> 2) * ch, F = []; let base = 0;
    const fila = (n, L, y, a, b, z, cai = 0, j = .05) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0; B.push([t * L + r(-j, j), y * (1 - Math.abs(t) * cai) + r(-j, j), r(a, b) * (1 - Math.abs(t) * cai * .75), z + r(-.05, .05)]); } }; // z: quem está na frente
    if (tipo === 0) { const g = r(.84, 1.1), x0 = r(-.5, .5); fila(6 + c % 3, 1.3 * g, .12, .24, .32, .5, .28); fila(4 + c % 2, .92 * g, .36, .3, .4, .25, .2); const k = B.length; fila(2 + c % 2, .46 * g, r(.58, .7), .3, .4, 0, .12); if (c % 3) B.push([r(-.15, .15), r(.82, .98), r(.24, .32), -.25]); for (let q = k; q < B.length; q++) B[q][0] += x0; }
    else if (tipo === 1) { fila(8, 1.42, .16, .27, .36, .6, .3); fila(6, 1.05, .44, .32, .4, .35, .25); fila(5, .74, .76, .3, .37, .1, .2); fila(3, .4, 1.04, .27, .33, -.1, .2); B.push([r(-.15, .15), 1.26, .24, -.3]); }
    else if (tipo === 2) { base = -.24; fila(9, 1.5, .02, .22, .28, .7, .2, .06); fila(8, 1.32, .26, .3, .38, .4, .25); fila(6, 1.02, .54, .32, .4, .15, .25); fila(4, .6, .84, .28, .36, -.1, .2); }
    else { const f0 = r(0, 6); for (let i = 0; i < 8; i++) F.push([r(-.8, .8), .1 + i * .16 + r(-.04, .04), r(.7, 1.15), r(.022, .055), f0 + i * .25]); }
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const x = (i + .5) / cw * 4 - 2, y = (j + .5) / ch * 2 - .35; let d = 9, nx = 0, ny = 0, sw = 0, h1 = -9, h2 = -9, pd = 9, px = 0, py = 1;
      if (tipo < 3) { // como quem desenha: cada bolota na frente cobre a de trás, e o risco é a borda dela
        let zz = -9, ox = 0, oy = 0, bd = 9; for (const [a, b, q, z] of B) { const dx = x - a, dy = y - b, l = Math.sqrt(dx * dx + dy * dy); if (l - q < d) d = l - q; if (l < q) { const w = Math.exp(5 * (z * .4 + Math.sqrt(q * q - l * l))); nx += dx / q * w; ny += dy / q * w; sw += w; if (z > zz) { zz = z; ox = dx / q; oy = dy / q; } } else if (l - q < pd) { pd = l - q; px = dx / l; py = dy / l; } }
        if (sw) { nx = nx / sw * .62 + ox * .38; ny = ny / sw * .62 + oy * .38; } else { nx = px; ny = py; } if (sw) for (const [a, b, q, z] of B) if (z >= zz) { const dx = x - a, dy = y - b, l = Math.sqrt(dx * dx + dy * dy), e = Math.abs(q - l) + .3 * SS(.3, -.2, dy / q); if (e < bd) bd = e; } h1 = Math.min(bd, .3); h2 = 0; const bs = base + .025 * Math.sin(x * 5 + c) - y; if (bs > d) d = bs; else if (bs > -.16) ny = lerp(ny, -1, SS(-.16, 0, bs) * .8); }
      else { for (const [a, b, L, e, f] of F) { const u = (x - a) / L, k = Math.abs(y - b - .1 * Math.sin(x * 1.7 + f)) - e * Math.max(0, 1 - u * u) + Math.max(0, Math.abs(u) - 1) * L; if (k < d) d = k; } ny = .6; h1 = 1; h2 = 0; }
      const o = ((Y0 + j) * W + X0 + i) * 4; D[o] = (nx * .5 + .5) * 255; D[o + 1] = (ny * .5 + .5) * 255; D[o + 2] = clamp((h1 - h2) / .3, 0, 1) * 255; D[o + 3] = clamp(.5 - d / .5, 0, 1) * 255;
    }
  }
  const t = new T.DataTexture(D, W, Hh, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const LADO = 7;
function fazNuvens(scene) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  // cada nuvem mora num plano lá no alto que o vento empurra: perto do horizonte ela fica pequena e lenta, em cima da cabeça passa grande
  const R = seeded(29), P = [], Q = [], poe = (n, tipo, tam, alt, vel, cel) => { const m = Math.ceil(Math.sqrt(n)), L = []; for (let i = 0; i < n; i++) L.push([((i % m + .5 + (R() - .5) * .8) / m * 2 - 1) * LADO, ((Math.floor(i / m) + .5 + (R() - .5) * .8) / Math.ceil(n / m) * 2 - 1) * LADO, i]); L.sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1])); const ord = L.map((_, i) => i).sort((a, b) => Math.sin(a * 78.2 + n) - Math.sin(b * 78.2 + n)); L.forEach((l, i) => { P.push(l[0], l[1], tam * (.7 + R() * .7), cel(R)); Q.push((ord[i] + .3) / n, vel * (.85 + R() * .3), tipo + (R() < .5 ? .25 : 0), alt); }); };
  poe(9, 2, 1.5, 1.5, .5, r => 13 + Math.floor(r() * 3)); poe(64, 0, .44, 1, 1, r => Math.floor(r() * 10)); poe(42, 1, .98, .86, 1.25, r => r() < .3 ? 7 + Math.floor(r() * 3) : 10 + Math.floor(r() * 3));
  g.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('aQ', new T.InstancedBufferAttribute(new Float32Array(Q), 4)); g.instanceCount = P.length / 4;
  const c = () => ({ value: C('#fff') }); nuv = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uT: { value: painel() }, uDer: { value: new T.Vector2() }, uQ: { value: new T.Vector3() }, uC: c(), uS: c(), uCc: c(), uSc: c(), uHz: c(), uSunP: dome.material.uniforms.uSunP, uRaio: dome.material.uniforms.uRaio, uLuzP: { value: new T.Vector3(0, 1, 0) } },
    vertexShader: `attribute vec4 aP,aQ; uniform vec2 uDer; uniform vec3 uQ,uLuzP; varying vec2 vU; varying vec4 vK; varying vec3 vL,vD; varying float vY;
    void main(){ vec2 p=mod(aP.xy+uDer*aQ.y+${LADO}.,${LADO * 2}.)-${LADO}.; float tipo=floor(aQ.z+.01), vira=fract(aQ.z)>.1?-1.:1., qt=tipo<.5?uQ.x:tipo<1.5?uQ.y:uQ.z;
      float s=smoothstep(aQ.x-.02,aQ.x+.10,qt*1.08-.04); vec3 c=vec3(p.x,aQ.w,p.y); float l=length(c); vec3 d=c/l; float b=max(abs(p.x),abs(p.y)); s*=1.-smoothstep(${LADO * .84},${LADO}.,b); s*=1.-smoothstep(.80,.93,d.y);
      vec3 dir=normalize(vec3(-d.z,0.,d.x)), up=cross(dir,d); float tam=aP.z/pow(l,.82)*mix(.55,1.,s);
      vec2 q=vec2(position.x*2.,position.y*2.-.35); vec3 w=d+(dir*q.x+up*q.y)*tam; float ce=aP.w; vU=(vec2(mod(ce,4.),floor(ce/4.))+vec2(position.x*.5*vira+.5,position.y)*vec2(.985,.985)+vec2(.0075))*vec2(.25,.25);
      vK=vec4(s,tipo,vira,smoothstep(.42,.06,d.y)); vL=vec3(dot(uLuzP,dir),dot(uLuzP,up),-dot(uLuzP,d)); vD=w; vY=position.y;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*w*60.,1.); gl_Position.z=gl_Position.w*.999995; if(s<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vK; varying vec3 vL,vD; varying float vY; uniform sampler2D uT; uniform vec3 uC,uS,uCc,uSc,uHz,uSunP; uniform vec4 uRaio; uniform float uDot,uNight; ${GLSL_FIN}
    void main(){ vec4 t=texture2D(uT,vU); float ch=step(.5,vK.y)*step(vK.y,1.5), ri=step(1.5,vK.y), w=fwidth(t.a)+.0015, sd=t.a-.5, a=smoothstep(-w-ri*.05,w+ri*.05,sd); if(a<.01) discard;
      vec2 n2=t.rg*2.-1.; n2.x*=vK.z; vec3 n=vec3(n2,sqrt(max(0.,1.-dot(n2,n2)))); float k=dot(n,vL)*.62+n.y*.42+(1.-n.z)*max(0.,-vL.z)*.35;
      vec3 A=mix(uC,uCc,ch), S=mix(uS,uSc,ch); vec2 gp=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot; float dd=length(fract(gp)-.5);
      vec3 c=mix(S,A,smoothstep(.02,.07,k)); float r1=smoothstep(.34,.07,k)*step(.05,k); c=mix(c,S,step(dd,.44*r1)); c=mix(c,mix(S,A,-.28),smoothstep(-.20,-.26,k)*.75); c=mix(c,A+vec3(.10)*(1.-ch),smoothstep(.62,.66,k)*(1.-uNight*.7));
      c=mix(c,S*mix(.92,.74,ch),smoothstep(.34,.12,vY)*.7*(1.-ri));                                                                 // barriga da nuvem
      float wb=max(fwidth(t.b),.036), il=(1.-smoothstep(wb,wb*2.1,t.b))*smoothstep(.0,.10,sd); vec3 ink=S*.62; c=mix(c,ink,il*.42*(1.-ri));
      c=mix(c,ink,(1.-smoothstep(w*2.2,w*3.6,sd))*.85*(1.-ri)*(1.-vK.w*.55));
      vec3 vd=normalize(vD); float so=distance(vd,uSunP); c+=vec3(1.,.72,.38)*exp(-so*3.4)*.34*(1.-ch)*(1.-uNight)*step(0.,uSunP.y+.1);
      c=mix(c,uHz,vK.w*.46*(1.-ch*.35)); c+=vec3(.78,.80,1.)*uRaio.w*(exp(-distance(vd,uRaio.xyz)*4.6)*.42+.05); if(ri>.5) c=mix(uC,uHz,.15);
      gl_FragColor=vec4(fin(c,0.),a*vK.x*mix(1.,.66,ri)); }` }));
  nuv.frustumCulled = false; nuv.renderOrder = -5; scene.add(nuv);
}
// ---------- raio de gibi: desenhado de novo a cada trovoada ----------
function fazRaio(scene) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * 160), 3)); g.setAttribute('aB', new T.BufferAttribute(new Float32Array(2 * 160), 2)); g.setDrawRange(0, 0);
  raio = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uK: { value: new T.Vector2() } }, vertexShader: 'attribute vec2 aB; varying vec2 b; void main(){ b=aB; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*60.,1.); gl_Position.z=gl_Position.w*.99999; }', fragmentShader: 'varying vec2 b; uniform vec2 uK; void main(){ if(b.y>uK.x) discard; vec3 c=b.x<.5?vec3(.16,.14,.36):b.x<1.5?vec3(1.,.87,.32):vec3(1.,1.,.92); gl_FragColor=vec4(c,uK.y*(b.x<.5?.85:1.)); }' })); raio.frustumCulled = false; raio.renderOrder = -4; raio.visible = false; raio.userData.t = 9; scene.add(raio);
}
function solta(cam, forte) {
  const f = cam.getWorldDirection(new T.Vector3()), a0 = Math.atan2(f.x, f.z) + (Math.random() < .85 ? rnd(-.8, .8) * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) : rnd(-3, 3)), g = raio.geometry, p = g.attributes.position, b = g.attributes.aB; let n = 0;
  const pt = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], k = forte ? 1 : .6, traco = (a, e, fim, passos, larg) => { const L = [[a, e]]; for (let i = 1; i <= passos; i++) { a += (i % 2 ? 1 : -1) * rnd(.03, .075) * k + rnd(-.012, .012); e = lerp(L[0][1], fim, i / passos) + (i % 2 && i < passos ? .018 : 0); L.push([a, e]); }
    for (const [cor, ex] of [[0, .0085], [1, .0025], [2, -.0035]]) for (let i = 0; i < passos; i++) { const q = j => Math.max(.0008, (larg * (1 - j / passos * .82) + ex) * (.5 + .5 * k)), [A, E] = L[i], [B, F] = L[i + 1]; for (const [s, u] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { const w = q(i + u) * s; p.setXYZ(n, ...pt((u ? B : A) + w, (u ? F : E) + w * .35)); b.setXY(n++, cor, (i + u) / passos * (fim < .06 ? 1 : .8)); } } return L; };
  const L = traco(a0, rnd(.44, .56), .015, 5, .011), m = L[2]; if (forte) traco(m[0], m[1], m[1] - .14, 3, .006); p.needsUpdate = b.needsUpdate = true; g.setDrawRange(0, n); raio.userData = { t: 0, forte }; dome.material.uniforms.uRaio.value.set(...pt(L[1][0], .3), 0); brilho = forte ? 1 : .55;
}
export const nomeCeu = () => sky.nome;
function sorteia(k) { const L = CEUS[k] || [{}]; let c = L[Math.floor(Math.random() * L.length)]; if (L.length > 1 && c === sky.ult) c = L[(L.indexOf(c) + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length]; sky.ult = c; sky.de = k; sky.alvo = { ...WX[k], ...c }; sky.nome = c.n || WX[k].n; }
export function setWx(k, t) { sky.wx = k; sky.left = t || (k === 'chuva' || k === 'temporal' ? rnd(45, 70) : rnd(60, 110)); sorteia(k); if (sky.onChange) sky.onChange(k); }
export const isNight = () => sky.hour > 19.2 || sky.hour < 5;
export function updateSky(dt, pl, cam) {
  if (!sky.frozen) { sky.hour += dt * sky.speed * (isNight() ? sky.prende ? 0 : 1.35 : 1); /* no bosque da Bruxa a noite espera */ if (sky.hour >= 24) { sky.hour -= 24; sky.day++; } sky.left -= dt; if (sky.left <= 0) { let n = proximo(sky.wx); if (n === 'arco' && isNight()) n = 'sol'; setWx(n); } }
  const h = sky.hour; let i = 0; while (K[i + 1][0] < h) i++; const a = K[i], b = K[i + 1], t = (h - a[0]) / (b[0] - a[0]);
  if (sky.de && sky.de !== sky.wx || !sky.de && sky.wx !== 'sol') sorteia(sky.wx); const w = sky.alvo, q = sky.cur; if (!pronto && dt > 0) { pronto = 1; Object.assign(q, w); }
  // primeiro chegam as nuvens carregadas, depois a chuva; quando ela para, o céu abre aos poucos
  const VEL = { cl: .075, ci: .08, ch: .11, rain: .22, fog: .2, wind: .66, dk: .09 }; for (const k in VEL) { const a = k === 'rain' && w.rain > .2 && q.ch < .42 ? 0 : w[k]; q[k] += clamp(a - q[k], -dt * VEL[k], dt * VEL[k]); }
  sky.night = SS(18.4, 19.8, h) + 1 - SS(4.8, 6.3, h); U.uNight.value = clamp(sky.night + q.dk * .35, 0, 1);
  const n = clamp(sky.night, 0, 1), g = tA.copy(gr).lerp(gd, n);
  U.uLit.value.copy(a[1]).lerp(b[1], t).lerp(g, q.dk * .55); U.uShade.value.copy(a[2]).lerp(b[2], t).lerp(g, q.dk * .3);
  const u = dome.material.uniforms; u.uTop.value.copy(a[3]).lerp(b[3], t).lerp(tB.copy(g).multiplyScalar(.8), Math.min(1, q.dk * 1.3)); u.uMid.value.copy(a[4]).lerp(b[4], t).lerp(tB.copy(g).multiplyScalar(.95), Math.min(1, q.dk * 1.25)); u.uHor.value.copy(a[5]).lerp(b[5], t).lerp(tB.copy(g).multiplyScalar(1.12), q.dk * .85 + q.fog * .25);
  U.uFog.value.copy(u.uHor.value); { const la_ = cam && cam.position ? SS(26, 92, cam.position.y) * (1 - q.fog) : 0; const lg = VISTA.longe * (1 - q.fog); U.uFogR.value.set(lerp(85, 14, q.fog * .8) + la_ * 70 + lg * .3, lerp(250, 78, q.fog * .8) + la_ * 95 + lg * .8); } /* do alto da montanha a vista vai mais longe */ u.uRidge.value.copy(u.uHor.value).lerp(tB.set(n > .5 ? '#20285e' : '#5b9aa0'), .5);
  const sa = (h - 6) / 12 * Math.PI, el = Math.sin(sa); u.uSunP.value.set(-Math.cos(sa) * -.75, el * .8, .55).normalize(); const ma = ((h + 6) % 24) / 12 * Math.PI - .0; u.uMoonP.value.set(Math.cos(ma) * -.6, Math.max(.25, Math.sin(ma) * .7), -.75).normalize();
  sky.lua = u.uMoonP.value; const src = h > 5.6 && h < 18.8 ? u.uSunP.value : u.uMoonP.value; U.uSun.value.set(src.x, Math.max(src.y, .38), src.z).normalize();
  u.uBow.value = lerp(u.uBow.value, sky.wx === 'arco' && n < .3 ? 1 : 0, 1 - Math.exp(-dt)); u.uCl.value = q.cl; U.uWind.value = q.wind; U.uWet.value = clamp(U.uWet.value + (q.rain > .2 ? dt * .12 : -dt * .04), 0, 1);
  { const m = nuv.material.uniforms, luz = tB.copy(U.uLit.value).lerp(C1, .30), cl = clamp(q.dk, 0, 1); m.uC.value.set('#ffffff').lerp(g, cl * .55).multiply(luz); m.uS.value.copy(u.uHor.value).lerp(u.uTop.value, .42).lerp(m.uC.value, .34);
    m.uCc.value.set('#a7b0c8').lerp(tC.set('#5b6284'), n * .8 + cl * .25).multiply(tB.copy(U.uLit.value).lerp(C1, .30)); m.uSc.value.set('#6a7393').lerp(tC.set('#2b3160'), n * .85 + cl * .3).lerp(u.uHor.value, .10); m.uHz.value.copy(u.uHor.value); m.uLuzP.value.copy(src);
    deriva += dt * .012 * q.wind; m.uDer.value.set(deriva * .93, deriva * .36); m.uQ.value.set(q.cl, q.ch, q.ci); u.uCh.value = q.ch; }
  // cada noite tem a sua lua, e de vez em quando passa uma estrela cadente
  { const dia = sky.day + (h > 12 ? 0 : -1), f = [1, .8, .52, .28, .52, .8][((dia - 1) % 6 + 6) % 6]; u.uFase.value = f; if (cad >= 0) { cad += dt * 1.5; if (cad > 1.35) { cad = -1; cadT = rnd(8, 22); } } else if (n > .8 && q.ch < .3 && dt > 0 && (cadT -= dt) < 0) { cad = 0; const f3 = cam.getWorldDirection(new T.Vector3()), A = Math.atan2(f3.x, f3.z) + rnd(-.4, .4), e = rnd(.42, .62), z = Math.random() < .5 ? 1 : -1, P = (a, b) => [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; u.uCadA.value.set(...P(A - z * .28, e)); u.uCadB.value.set(...P(A + z * .28, e - rnd(.14, .24))); } u.uCadT.value = cad; }
  rain.material.uniforms.uAmt.value = q.rain; rain.visible = q.rain > .01;
  U.uNuv.value = sky.casa || sky.fundo > 0 ? 0 : U.uFino.value * .5 * (1 - n) * SS(.06, .34, q.cl) * (1 - SS(.7, 1, q.cl)) * (1 - q.ch); U.uFogR.value.y *= 1.25; dome.visible = nuv.visible = !(sky.fundo > 0 || sky.casa);
  if (sky.magico) { // o céu do Reino de Nuvem é sempre fim de tarde de sonho
    rain.visible = false; U.uNight.value = .22; U.uWet.value = 0; U.uGray.value = 0; U.uLit.value.set('#fff3f8'); U.uShade.value.set('#b49be0'); U.uSun.value.set(-.42, .74, .52).normalize(); U.uFog.value.set('#f7cfee'); U.uFogR.value.set(120, 380); U.uNuv.value = 0; u.uTop.value.set('#6658d6'); u.uMid.value.set('#b98df0'); u.uHor.value.set('#ffd3ea'); u.uRidge.value.set('#ffe6f4'); u.uBow.value = lerp(u.uBow.value, sky.magico > 1 ? 1 : 0, 1 - Math.exp(-dt)); u.uCl.value = .55; u.uCh.value = 0; const m = nuv.material.uniforms; m.uC.value.set('#fff4fb'); m.uS.value.set('#d9b0ec'); m.uCc.value.set('#ffe0f2'); m.uSc.value.set('#c9a0e6'); m.uHz.value.set('#ffd3ea'); m.uQ.value.set(.5, .12, .35); }
  else if (sky.casa === 2) { rain.visible = false; U.uNight.value = 1; U.uWet.value = 0; U.uLit.value.set('#c9c0ff'); U.uShade.value.set('#6f63c4'); U.uSun.value.set(-.3, .85, .45).normalize(); U.uFog.value.set('#1d1740'); U.uFogR.value.set(18, 70); }
  else if (sky.casa === 4) { rain.visible = false; U.uNight.value = 1; U.uWet.value = 0; U.uLit.value.set('#ffd9b8'); U.uShade.value.set('#a5566a'); U.uSun.value.set(-.3, .85, .45).normalize(); U.uFog.value.set('#3a1420'); U.uFogR.value.set(20, 74); }   // dentro do vulcão
  else if (sky.casa === 3) { rain.visible = false; U.uNight.value = 1; U.uWet.value = 0; U.uLit.value.set('#ffe3c2'); U.uShade.value.set('#8a6fc0'); U.uSun.value.set(-.35, .86, .38).normalize(); U.uFog.value.set('#241338'); U.uFogR.value.set(30, 96); } // casa da Bruxa: luz de vela
  else if (sky.casa) { rain.visible = false; U.uNight.value = 0; U.uWet.value = 0; U.uLit.value.set('#fffaf0'); U.uShade.value.set('#b3a4d6'); U.uSun.value.set(-.45, .78, .55).normalize(); U.uFog.value.set('#9fdcf0'); U.uFogR.value.set(200, 400); }
  else if (sky.fundo > 0) { // debaixo d'água: azul que escurece com a profundidade
    const f = sky.fundo, p = SS(0, 24, f), e = SS(18, 64, f), k = lerp(1, .5, n * (1 - e)); rain.visible = false; U.uFog.value.copy(M0).lerp(M1, p).lerp(M2, e).multiplyScalar(k); U.uFogR.value.set(lerp(3, 2, e), lerp(70, 62, e)); U.uLit.value.lerp(tB.set('#a8f0ff'), .55).multiplyScalar(lerp(1, .52, e)); U.uShade.value.lerp(tB.set('#2f7fc0'), .6).multiplyScalar(lerp(1, .46, e)); if (sky.gruta) { U.uNight.value = 1; U.uSun.value.set(-.3, .8, -.52).normalize(); U.uLit.value.set('#e2f8ff'); U.uShade.value.set('#74a8e0'); U.uFog.value.set('#1d5f9c'); U.uFogR.value.set(16, 74); } else if (f > 84) { const z = SS(84, 150, f); U.uFog.value.lerp(tB.set('#120f38'), z * .75); U.uShade.value.lerp(tB.set('#3a3478'), z * .4); } U.uNight.value = Math.max(U.uNight.value, SS(10, 34, f)); U.uWet.value = 0; }
  if (sky.susto > 0 && !sky.casa && !sky.fundo && !sky.magico) { // bosque assombrado: céu roxo com um laranja lá no fundo, neblina e lua cheia
    const k = sky.susto, L = (v, c, f = 1) => v.lerp(tB.set(c), k * f); L(u.uTop.value, '#170a30'); L(u.uMid.value, '#4a2470'); L(u.uHor.value, '#d9672e', .8); L(u.uRidge.value, '#2a1540'); L(U.uFog.value, '#3b2058'); U.uFogR.value.set(lerp(U.uFogR.value.x, 13, k), lerp(U.uFogR.value.y, 74, k)); L(U.uLit.value, '#b79cff', .75); L(U.uShade.value, '#4b3288', .8); U.uNight.value = lerp(U.uNight.value, 1, k); u.uFase.value = lerp(u.uFase.value, 1, k); const m = nuv.material.uniforms; L(m.uC.value, '#6a4a92'); L(m.uS.value, '#3a2560'); L(m.uHz.value, '#d9672e', .7); }
  sky.chove = rain.visible; U.uFlash.value = Math.max(0, U.uFlash.value - dt * 3); const fora_ = !sky.casa && !sky.fundo && !sky.magico, R_ = raio.userData;
  if ((sky.wx === 'temporal' || sky.wx === 'chuva' && w.rain > .4) && q.rain > .3 && fora_ && !sky.frozen) { thunder -= dt; if (thunder < 0) { const forte = sky.wx === 'temporal'; thunder = forte ? rnd(5, 11) : rnd(13, 26); solta(cam, forte); if (!sky.calmo) U.uFlash.value = forte ? .5 : .2; if (sky.onThunder) sky.onThunder(forte); } }
  if (R_.t < .75) { R_.t += dt; const k = R_.t; raio.visible = fora_; raio.material.uniforms.uK.value.set(k / .09, k < .30 ? 1 : k < .36 ? .45 : k < .5 ? .95 : Math.max(0, 1 - (k - .5) / .25)); u.uRaio.value.w = brilho * (1 - SS(.25, .75, k)); } else { raio.visible = false; u.uRaio.value.w = 0; }
  // sombra acompanha a heroína, travada em passos para não tremer
  const st = 2 * sun.shadow.camera.right / sun.shadow.mapSize.x * 4, px = Math.round(pl.x / st) * st, pz = Math.round(pl.z / st) * st; sun.target.position.set(px, pl.y, pz); sun.position.copy(U.uSun.value).multiplyScalar(80).add(sun.target.position);
  sun.shadow.autoUpdate = !(sky.fundo > 22) || !!sky.gruta; // lá no escuro o sol não faz sombra
  dome.position.copy(cam.position);
}
const C1 = C('#fff'), tC = C('#fff'), M0 = C('#4fcfe6'), M1 = C('#1c78bf'), M2 = C('#0c1f54');
