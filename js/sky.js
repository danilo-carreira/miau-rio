// Céu, relógio e clima.
import { T, U, Geo, lerp, clamp, SS, rnd, inkMats, GLSL_FIN } from './ink.js';
const C = h => new T.Color(h);
//        hora  luz        sombra     céu alto   horizonte
const K = [[0, '#7f8fe0', '#3e4590', '#141a4a', '#33408c'], [4.6, '#7f8fe0', '#3e4590', '#171d50', '#3b478f'], [6, '#ffc9a8', '#7a6fae', '#5a6fc4', '#ffb48c'], [7.6, '#fff2d8', '#8f97cc', '#4aa8ee', '#c9ecff'], [12, '#ffffff', '#98a5d6', '#2f9df0', '#bfe9ff'], [16, '#fff4d6', '#949bcc', '#3a9deb', '#cdeaff'], [17.7, '#ffcf8a', '#8a72b4', '#4d72cf', '#ffc36e'], [18.7, '#ff9c80', '#6a559c', '#4a3f94', '#ff7f6b'], [19.8, '#8c93e2', '#42478f', '#1b1f56', '#48469a'], [24, '#7f8fe0', '#3e4590', '#141a4a', '#33408c']].map(k => [k[0], ...k.slice(1).map(C)]);
export const WX = {
  sol: { n: 'Sol', cl: .15, rain: 0, fog: 0, wind: .8, dk: 0 }, nuvens: { n: 'Nublado', cl: .75, rain: 0, fog: .1, wind: 1.2, dk: .25 }, vento: { n: 'Ventania', cl: .5, rain: 0, fog: 0, wind: 4, dk: .1 },
  chuva: { n: 'Chuva', cl: 1, rain: .6, fog: .25, wind: 1.6, dk: .45 }, temporal: { n: 'Temporal', cl: 1, rain: 1, fog: .35, wind: 3.2, dk: .7 }, neblina: { n: 'Neblina', cl: .6, rain: 0, fog: 1, wind: .4, dk: .15 }, arco: { n: 'Arco-íris', cl: .25, rain: .06, fog: 0, wind: .8, dk: 0 },
};
const NEXT = { sol: ['sol', 'nuvens', 'nuvens', 'vento', 'chuva'], nuvens: ['chuva', 'sol', 'temporal', 'neblina', 'vento'], vento: ['sol', 'nuvens', 'temporal'], chuva: ['arco', 'arco', 'temporal', 'nuvens'], temporal: ['chuva', 'arco'], neblina: ['sol', 'nuvens'], arco: ['sol', 'sol', 'vento'] };
export const sky = { hour: 8.6, wx: 'sol', left: 75, cur: { ...WX.sol }, night: 0, day: 1, speed: 24 / 420, frozen: false, onThunder: null, onChange: null, fundo: 0, casa: 0 };
const tA = C('#fff'), tB = C('#fff'), gr = C('#8b95ad'), gd = C('#3c4266');
let dome, clouds, rain, sun, bow, cmat, thunder = 6;
export let light;

export function buildSky(scene) {
  sun = light = new T.DirectionalLight(0xffffff, 1); light.castShadow = true; light.shadow.mapSize.set(2048, 2048); const c = light.shadow.camera; c.left = c.bottom = -38; c.right = c.top = 38; c.near = 5; c.far = 170; light.shadow.bias = -.0015; light.shadow.normalBias = .06; scene.add(light, light.target);
  dome = new T.Mesh(new T.SphereGeometry(900, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, uTop: { value: C('#39f') }, uHor: { value: C('#cef') }, uSunP: { value: new T.Vector3() }, uMoonP: { value: new T.Vector3() }, uBow: { value: 0 }, uCl: { value: 0 }, uRidge: { value: C('#7aa') } },
    vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position.z=gl_Position.w*.9999; }',
    fragmentShader: `varying vec3 v; uniform vec3 uTop,uHor,uSunP,uMoonP,uRidge; uniform float uBow,uCl,uNight,uTime,uDot; ${GLSL_FIN}
    float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float puf(float x){ x=fract(x)-.5; return sqrt(max(0.,1.-4.*x*x)); }
    void main(){ vec3 d=normalize(v); float y=clamp(d.y,0.,1.); float t=pow(y,.55); vec2 gp=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/(uDot*1.5); float dd=length(fract(gp)-.5);
      vec3 c=mix(uHor,uTop,smoothstep(.0,.85,t)); float band=smoothstep(.55,.12,t); c=mix(c,mix(uHor,vec3(1.),.35),step(dd,.42*band)*.35*(1.-uNight*.8));
      float s=distance(d,uSunP); float an=atan(d.y-uSunP.y, dot(d-uSunP,normalize(cross(uSunP,vec3(0.,1.,0.))))); float ray=.128+.018*step(.5,fract(an*12./6.283+uTime*.05)); float vis=(1.-uCl*.75)*smoothstep(-.12,.0,uSunP.y);
      c+=vec3(1.,.72,.36)*(exp(-s*4.2)*.30+exp(-s*13.)*.16)*vis*(1.-uNight*.5);   // claridade em volta do sol
      if(s<ray*1.0) c=mix(c,vec3(1.,.86,.36),vis*.9); if(s<.085) c=mix(c,vec3(1.,.95,.62),vis); if(abs(s-.087)<.003) c=mix(c,vec3(.75,.42,.12),vis*.8);
      float m=distance(d,uMoonP); float mv=uNight*(1.-uCl*.6); if(m<.085){ float cr=step(distance(d,uMoonP+vec3(.028,.02,.01)),.018)+step(distance(d,uMoonP+vec3(-.03,-.012,.02)),.013); c=mix(c,mix(vec3(1.,.97,.82),vec3(.86,.83,.74),min(cr,1.)),mv); } if(abs(m-.087)<.003) c=mix(c,vec3(.1,.1,.25),mv);
      vec2 g=vec2(atan(d.x,d.z)*20.,d.y*34.), id=floor(g), f=fract(g)-.5; float r=h2(id); if(r>.86&&d.y>.05){ float tw=.6+.4*sin(uTime*2.+r*90.); float st=min(abs(f.x),abs(f.y))*4.+length(f); c=mix(c,vec3(1.,.97,.8),step(st,.20*tw)*mv); }
      if(uBow>.01){ float q=distance(d,normalize(vec3(-.35,-.18,-1.))); float b=(q-.62)/.13; if(b>0.&&b<1.){ float i=floor(b*7.)/7.; vec3 rc=clamp(abs(fract((1.-i)*.83+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); c=mix(c,mix(rc,vec3(1.),.18),uBow*.8); } }
      { float a=(atan(d.x,d.z)+3.1416)/6.2832+uTime*.00018, e=.35+.65*smoothstep(-.35,.6,sin(a*12.566+.8)+.5*sin(a*31.416)), h=.018+e*(.052*puf(a*13.)+.040*puf(a*29.+.3)+.020*puf(a*61.+.6)), k=1.-uNight*.86;                 // nuvens fofas empilhadas lá no fundo
        float h2_=.004+e*(.040*puf(a*17.+.45)+.026*puf(a*43.+.1)); if(d.y>-.01&&d.y<h){ vec3 n=mix(uHor,vec3(1.),.66*k); n=mix(n,mix(uHor,uTop,.17),step(d.y,h2_)*.6); c=mix(c,n,.88*(1.-uCl*.45)); if(d.y>h-.0035) c=mix(c,mix(uTop,uHor,.35),.45*k); } }
      float az=atan(d.x,-d.z); float rd=.045+.035*sin(az*3.+1.)+.03*sin(az*7.+.4)+.018*sin(az*13.); rd*=smoothstep(1.95,1.25,abs(az)); if(d.y<rd) c=mix(uRidge,uHor,.25+.3*step(d.y,rd-.006)); if(d.y<0.) c=mix(c,uHor,.6);
      gl_FragColor=vec4(fin(c,0.),1.); }` }));
  dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  clouds = new T.Group(); cmat = inkMats({ width: 1.6 }); cmat.main = new T.ShaderMaterial({ uniforms: { ...U, uC: { value: C('#fff') }, uS: { value: C('#cde') } }, vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n=normalize(mat3(modelMatrix)*normal); p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 n; varying vec3 p; uniform vec3 uC,uS,uSun; uniform float uDot; ${GLSL_FIN} void main(){ float k=n.y*.8+dot(n,uSun)*.3; vec2 q=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot; float dd=length(fract(q)-.5); float l=smoothstep(.0,.05,k-.02+.0*dd); vec3 c=mix(uS,uC,l); if(k<.32&&k>0.) c=mix(c,uS,step(dd,.42*(1.-k/.32))); gl_FragColor=vec4(fin(c,0.),1.); }` });
  cmat.line = new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...U, uC: cmat.main.uniforms.uS }, vertexShader: 'attribute vec3 aSn; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position+aSn*.55,1.); }', fragmentShader: `uniform vec3 uC; ${GLSL_FIN} void main(){ gl_FragColor=vec4(fin(uC*.55,0.),1.); }` });
  for (let i = 0; i < 14; i++) { const g = new Geo(), k = rnd(.7, 1.6); for (let j = 0; j < 6; j++) g.sph((j - 2.5) * 6 * k + rnd(-2, 2), Math.sin(j / 5 * 3.14) * 4 * k + rnd(-1, 1), rnd(-3, 3), rnd(5, 7) * k, rnd(3.6, 5) * k, rnd(4, 6) * k, '#fff', { seg: 10 }); const m = g.mesh(cmat, { cast: false, receive: false }); const a = i / 14 * 6.283; m.position.set(Math.sin(a) * rnd(150, 250), rnd(72, 120), Math.cos(a) * rnd(150, 250)); m.lookAt(0, m.position.y, 0); m.userData.k = i / 14; clouds.add(m); }
  scene.add(clouds);
  // chuva
  { const n = 900, P = [], S = []; for (let i = 0; i < n; i++) { const a = Math.random(), b = Math.random(), c = Math.random(), k = i / n; for (let j = 0; j < 4; j++) { P.push(a, b, c); S.push(j & 1, j >> 1, k); } } const I = []; for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(S, 3)); g.setIndex(I);
    rain = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...U, uAmt: { value: 0 } }, vertexShader: 'attribute vec3 aS; uniform float uTime,uAmt,uWind; varying float a; void main(){ vec3 b=vec3(34.,22.,34.); vec3 p=position*b; float sp=26.+position.y*8.; p.y-=uTime*sp; p.x+=uTime*uWind*2.; vec3 c=cameraPosition; p=mod(p-c+b*.5,b)-b*.5+c; vec4 m=viewMatrix*vec4(p,1.); vec4 q=viewMatrix*vec4(p+vec3(uWind*.05,-.95,0.),1.); vec2 d=normalize((q.xy-m.xy)+1e-5); m=mix(m,q,aS.y); m.xy+=vec2(-d.y,d.x)*(aS.x-.5)*.045; a=step(aS.z,uAmt); gl_Position=projectionMatrix*m; if(a<.5) gl_Position=vec4(2.,2.,2.,1.); }', fragmentShader: 'varying float a; uniform float uNight; void main(){ gl_FragColor=vec4(mix(vec3(.93,.98,1.),vec3(.65,.75,1.),uNight),.62*a); }' })); rain.frustumCulled = false; rain.renderOrder = 6; scene.add(rain); }
}
export function setWx(k, t) { sky.wx = k; sky.left = t || rnd(55, 100); if (sky.onChange) sky.onChange(k); }
export const isNight = () => sky.hour > 19.2 || sky.hour < 5;
export function updateSky(dt, pl, cam) {
  if (!sky.frozen) { sky.hour += dt * sky.speed * (isNight() ? 1.35 : 1); if (sky.hour >= 24) { sky.hour -= 24; sky.day++; } sky.left -= dt; if (sky.left <= 0) { const o = NEXT[sky.wx]; let n = o[Math.floor(Math.random() * o.length)]; if (n === 'arco' && isNight()) n = 'sol'; setWx(n); } }
  const h = sky.hour; let i = 0; while (K[i + 1][0] < h) i++; const a = K[i], b = K[i + 1], t = (h - a[0]) / (b[0] - a[0]);
  const w = WX[sky.wx], q = sky.cur; for (const k of ['cl', 'rain', 'fog', 'wind', 'dk']) q[k] += clamp(w[k] - q[k], -dt * .22, dt * .22) * (k === 'wind' ? 3 : 1);
  sky.night = SS(18.4, 19.8, h) + 1 - SS(4.8, 6.3, h); U.uNight.value = clamp(sky.night + q.dk * .35, 0, 1);
  const n = clamp(sky.night, 0, 1), g = tA.copy(gr).lerp(gd, n);
  U.uLit.value.copy(a[1]).lerp(b[1], t).lerp(g, q.dk * .55); U.uShade.value.copy(a[2]).lerp(b[2], t).lerp(g, q.dk * .3);
  const u = dome.material.uniforms; u.uTop.value.copy(a[3]).lerp(b[3], t).lerp(tB.copy(g).multiplyScalar(.8), q.dk * .9); u.uHor.value.copy(a[4]).lerp(b[4], t).lerp(tB.copy(g).multiplyScalar(1.12), q.dk * .85 + q.fog * .25);
  U.uFog.value.copy(u.uHor.value); U.uFogR.value.set(lerp(85, 14, q.fog * .8), lerp(250, 78, q.fog * .8)); u.uRidge.value.copy(u.uHor.value).lerp(tB.set(n > .5 ? '#20285e' : '#5b9aa0'), .5);
  const sa = (h - 6) / 12 * Math.PI, el = Math.sin(sa); u.uSunP.value.set(-Math.cos(sa) * -.75, el * .8, .55).normalize(); const ma = ((h + 6) % 24) / 12 * Math.PI - .0; u.uMoonP.value.set(Math.cos(ma) * -.6, Math.max(.25, Math.sin(ma) * .7), -.75).normalize();
  sky.lua = u.uMoonP.value; const src = h > 5.6 && h < 18.8 ? u.uSunP.value : u.uMoonP.value; U.uSun.value.set(src.x, Math.max(src.y, .38), src.z).normalize();
  u.uBow.value = lerp(u.uBow.value, sky.wx === 'arco' && n < .3 ? 1 : 0, 1 - Math.exp(-dt)); u.uCl.value = q.cl; U.uWind.value = q.wind; U.uWet.value = clamp(U.uWet.value + (q.rain > .2 ? dt * .12 : -dt * .04), 0, 1);
  cmat.main.uniforms.uC.value.set('#ffffff').lerp(g, q.dk * .75).multiply(tB.copy(U.uLit.value).lerp(C1, .35)); cmat.main.uniforms.uS.value.copy(u.uHor.value).lerp(u.uTop.value, .35).lerp(cmat.main.uniforms.uC.value, .3);
  clouds.rotation.y += dt * .004 * q.wind; for (const c of clouds.children) { const v = c.userData.k < q.cl * .9 + .12; const s = lerp(c.scale.x, v ? 1 : .001, 1 - Math.exp(-dt * .8)); c.scale.setScalar(s); c.visible = s > .02; } clouds.position.set(cam.position.x * .6, 0, cam.position.z * .6);
  rain.material.uniforms.uAmt.value = q.rain; rain.visible = q.rain > .01;
  U.uNuv.value = sky.casa || sky.fundo > 0 ? 0 : U.uFino.value * .5 * (1 - n) * SS(.0, .3, q.cl + .12) * (1 - SS(.6, .9, q.cl)); U.uFogR.value.y *= 1.25; dome.visible = clouds.visible = !(sky.fundo > 0 || sky.casa);
  if (sky.casa) { rain.visible = false; U.uNight.value = 0; U.uWet.value = 0; U.uLit.value.set('#fffaf0'); U.uShade.value.set('#b3a4d6'); U.uSun.value.set(-.45, .78, .55).normalize(); U.uFog.value.set('#9fdcf0'); U.uFogR.value.set(200, 400); }
  else if (sky.fundo > 0) { // debaixo d'água: azul que escurece com a profundidade
    const f = sky.fundo, p = SS(0, 24, f), e = SS(18, 64, f), k = lerp(1, .5, n * (1 - e)); rain.visible = false; U.uFog.value.copy(M0).lerp(M1, p).lerp(M2, e).multiplyScalar(k); U.uFogR.value.set(lerp(3, 2, e), lerp(70, 62, e)); U.uLit.value.lerp(tB.set('#a8f0ff'), .55).multiplyScalar(lerp(1, .5, e)); U.uShade.value.lerp(tB.set('#2f7fc0'), .6).multiplyScalar(lerp(1, .42, e)); U.uNight.value = Math.max(U.uNight.value, SS(10, 34, f)); U.uWet.value = 0; }
  U.uFlash.value = Math.max(0, U.uFlash.value - dt * 3); if (sky.wx === 'temporal' && q.rain > .7 && !sky.casa && !sky.fundo) { thunder -= dt; if (thunder < 0) { thunder = rnd(7, 15); U.uFlash.value = 1; if (sky.onThunder) sky.onThunder(); } }
  // sombra acompanha a heroína, travada em passos para não tremer
  const st = 76 / sun.shadow.mapSize.x * 4, px = Math.round(pl.x / st) * st, pz = Math.round(pl.z / st) * st; sun.target.position.set(px, pl.y, pz); sun.position.copy(U.uSun.value).multiplyScalar(80).add(sun.target.position);
  dome.position.copy(cam.position);
}
const C1 = C('#fff'), M0 = C('#4fcfe6'), M1 = C('#1c78bf'), M2 = C('#112a68');
