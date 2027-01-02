// O surfe: prancha com física de verdade (ganha velocidade descendo, gasta subindo, decola na crista), tubo, manobras e quatro tamanhos de onda.
import { T, U, SS, clamp, lerp, damp, rnd, pick, GLSL_FIN } from './ink.js';
import { H, mar } from './world.js';
import { G, store } from './state.js';
import { spawn, burst, pow, confetti, SH } from './fx.js';
import { pl, setPos, setFace, moveDir, dismount } from './player.js';
import { offer, vehs } from './life.js';
import { addFish } from './cats.js';
import { M, part, kill, gy, endMission } from './play.js';
import { makeDolphin, ESC } from './chars.js';
import { snd } from './audio.js';
import { conduz, stopDrive } from './games.js';
import { Onda, pico, naOnda, pausaOndas, tamanho, querem, CRISTA } from './ondas.js';
import { Placar, mostraMar, escondeMar, mostraVolta, resultado, espuma, recordes } from './manobras.js';
const PI = Math.PI, A = [0, 0], B = [0, 0], C0 = [0, 0], X_ = new T.Vector3(), Y_ = new T.Vector3(), Z_ = new T.Vector3(), tu = new T.Vector3(), tx = new T.Vector3(), M4 = new T.Matrix4(), EU = new T.Euler(0, 0, 0, 'YXZ'), c0 = new T.Vector3(), l0 = new T.Vector3();
const HO = 4.3; // a altura da onda em que tudo foi medido: as outras seguem a proporção

// ---------- a prancha ----------
export class Prancha {
  constructor(o, x, j, V = 8) { Object.assign(this, { o, x, j, V, psi: 0, giro: 0, ar: 0, hy: 0, vy: 0, g: 0, f: 0, sn: 0, chao: 0, bal: 0, p: new T.Vector3(), uL: 0, flo: 0, pega: 0, ult: null }); this.mede(o.h); }
  mede(h) { const q = h / HO; this.kj = clamp(q ** .7, .36, 1.2); this.kv = clamp(q ** .33, .72, 1.1); this.vm = clamp(9.6 + 1.45 * h, 10.5, 17); } // onda pequena: sobe e desce com calma, voa baixo e corre menos
  passo(dt, dir, pula, pega) {
    const o = this.o; let ev = null; o.ponto(this.x, this.j - .3, A); o.ponto(this.x, this.j + .3, B); const dy = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dy, dz) || 1e-3, m = l / .6; this.sn = dy / l; this.bal = Math.max(0, this.bal - dt); this.uL -= dt;
    if (!this.ar) {
      const alvo = dir ? dir * 1.14 : clamp((8 - this.j) * .2, -.5, .45), a = this.psi; this.psi += (alvo - this.psi) * (1 - Math.exp(-(dir ? 5.4 : 3) * dt)); this.giro = damp(this.giro, (this.psi - a) / dt, 12, dt);
      this.V = clamp(this.V + (7.4 * this.sn * Math.cos(this.psi) - 7 * this.sn * Math.sin(this.psi) - .15 * this.V - .032 * this.V * this.V) * dt, 4.6, this.vm);        // a parede empurra, a gravidade puxa para baixo, a água segura
      this.j += this.V * Math.sin(this.psi) / m * this.kj * dt; this.x += this.V * Math.cos(this.psi) * dt; if (this.j < 3.1) { this.j = 3.1; this.psi = Math.max(this.psi, -.12); }
      const vs = this.V * Math.sin(this.psi); this.flo = this.j > 12.1 && Math.abs(this.psi) < .5 ? this.flo + dt : 0;
      if (this.j > CRISTA) { if (vs > 3.2 || pula) { this.sai(vs * .98 + (pula ? 3.4 : 2.2), 1); ev = 'voo'; } else { this.j = CRISTA - .1; this.psi = -.62; if (this.V > 6.2 && this.uL < 0) { ev = 'batida'; this.uL = 1.2; } } }
      else if (pula) { const alto = this.j > 9.5; this.sai(alto ? 7 + Math.max(0, vs) * .8 : 5.2 + this.V * .14, alto); ev = 'voo'; }
    } else {
      this.ar += dt; this.hy += this.vy * dt; this.vy -= 14.5 * dt; this.x += this.V * .94 * Math.cos(this.psi) * dt; if (this.alto) this.j = damp(this.j, 11.4, 1.6, dt); const falta = this.vy < 0 ? this.hy / Math.max(3, -this.vy) : 9, volta = 2 * PI; if (dir) this.sg = dir; if (pega) this.pega += dt;
      if (pula && this.ar > .08 && falta > .34) this.fa = Math.min((this.fa || 0) + volta, 2 * volta); if (this.fa > this.f) this.f = Math.min(this.fa, this.f + (falta < .3 ? 17 : 10.5) * dt); // pular de novo no ar: mortal
      const v = this.fa ? (dir ? 7 * this.sg : 0) : this.alto || dir ? (dir ? 8.4 : 6.2) * this.sg : 0; if (falta < .3) this.g = damp(this.g, Math.round(this.g / volta) * volta, 12, dt); else this.g += v * dt; this.giro = damp(this.giro, 0, 5, dt);
      if (this.hy <= 0) { this.hy = 0; const n = Math.abs(Math.round(this.g / volta)), mo = Math.round((this.fa || 0) / volta), t = this.ar; this.ar = 0; this.g = this.f = this.fa = 0; this.psi = -.5; this.bal = .3; this.V = Math.min(this.vm, this.V + .8 + (n + mo) * .7); this.ult = { n, mo, pega: this.pega > .22, t }; this.pega = 0; ev = 'pouso'; }
    }
    return ev;
  }
  sai(vy, alto) { this.ar = .001; this.hy = .01; this.vy = vy * this.kv; this.g = this.f = this.fa = this.pega = 0; this.alto = alto; this.sg = 1; this.flo = 0; this.j = Math.min(this.j, CRISTA - .1); }
  poe(dt) { // encaixa quem surfa na água: em pé em relação à parede, com o corpo entrando na curva
    const o = this.o; o.ponto(this.x, this.j, C0); o.ponto(this.x, this.j - .4, A); o.ponto(this.x, this.j + .4, B); tu.set(0, B[0] - A[0], B[1] - A[1]).normalize(); o.ponto(this.x - .5, this.j, A); o.ponto(this.x + .5, this.j, B); tx.set(1, clamp(B[0] - A[0], -.6, .6), clamp(B[1] - A[1], -.6, .6)).normalize(); Y_.crossVectors(tu, tx).normalize(); const n = Y_.clone(), k = this.ar ? SS(0, .35, this.ar) * .8 : 0;
    this.p.set(this.x, C0[0] + this.hy, C0[1]).addScaledVector(n, .07); Y_.multiplyScalar(.78 * (1 - k)); Y_.y += .42 + k; Y_.normalize(); Z_.copy(tx).multiplyScalar(Math.cos(this.psi)).addScaledVector(tu, Math.sin(this.psi) * (1 - k)); if (this.ar) Z_.y += clamp(this.vy * .055, -.45, .5); Z_.normalize(); X_.crossVectors(Y_, Z_).normalize(); Z_.crossVectors(X_, Y_); M4.makeBasis(X_, Y_, Z_); EU.setFromRotationMatrix(M4, 'YXZ');
    const p = pl.p; p.copy(this.p); pl.yaw = EU.y - this.g; pl.tilt = EU.x - this.f; if (this.f) { const c = .62 * ESC, s = Math.sin(this.f) * c; p.y += (1 - Math.cos(this.f)) * c; p.x += Math.sin(pl.yaw) * s; p.z += Math.cos(pl.yaw) * s; } // o mortal gira em volta da barriga, não dos pés
    pl.bank = EU.z - clamp(this.giro * .16, -.5, .5) + (this.bal ? Math.sin(this.bal * 40) * .12 * this.bal * 3 : 0); pl.on = !this.ar; pl.v.set(0, 0, 0); pl.agacha = damp(pl.agacha || 0, this.ar ? .55 : clamp(Math.abs(this.giro) * .22 + this.bal * 2 + (this.dentro ? .9 : 0), 0, 1), 9, dt); pl.gira = damp(pl.gira || 0, clamp(this.giro * .4, -1, 1), 8, dt);
  }
}
// ---------- o risco de espuma que fica na parede ----------
export class Rastro {
  constructor() { this.n = 34; this.q = []; const I = []; for (let i = 0; i < this.n - 1; i++) { const v = i * 2; I.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); } const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.n * 6), 3)); g.setAttribute('aT', new T.BufferAttribute(new Float32Array(this.n * 4), 2)); g.setIndex(I); this.m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: U, vertexShader: 'attribute vec2 aT; varying vec2 v; varying vec3 w; varying float d; void main(){ v=aT; w=position; vec4 m=viewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: `varying vec2 v; varying vec3 w; varying float d; uniform float uTime,uNight; uniform vec3 uLit,uShade; ${GLSL_FIN} float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ float b=abs(v.y), r=n(w.xy*2.6+w.z), lim=1.-v.x*.55-.25*r; if(b>lim) discard; float miolo=smoothstep(.55,.3,b+v.x*.5); float a=(1.-smoothstep(.55,1.,v.x))*mix(.95,.55,miolo); if(miolo>.5&&r<.45+v.x*.4) a*=.35; vec3 c=vec3(1.)*mix(uShade,uLit,.92)+vec3(.05,.4,.6)*uNight*.6; gl_FragColor=vec4(fin(c,d*.8),a); }` })); this.m.frustumCulled = false; this.m.renderOrder = 1; G.world.add(this.m); }
  passo(pr, dt) { const Q = this.q; if (!Q.length || Math.abs(Q[0].x - pr.x) > .42 || pr.ar && !Q[0].v) Q.unshift({ x: pr.x - .5, j: pr.j, t: 0, l: .2 + Math.min(.5, Math.abs(pr.giro) * .16), v: pr.ar ? 1 : 0 }); if (Q.length > this.n) Q.pop(); const P = this.g.attributes.position.array, D = this.g.attributes.aT.array; for (let i = 0; i < this.n; i++) { const q = Q[Math.min(i, Q.length - 1)] || { x: 0, j: 3, t: 1, l: 0, v: 1 }; if (i < Q.length) { q.t += dt / 2.1; q.j = Math.min(14, q.j + dt * .55); } const w = q.v ? 0 : q.l + q.t * 1.1; pr.o.ponto(q.x, q.j - w * .55, A); pr.o.ponto(q.x, q.j + w * .55, B); P.set([q.x, A[0] + .05, A[1] - .06, q.x, B[0] + .05, B[1] - .06], i * 6); const t = i < Q.length ? Math.min(1, q.t) : 1; D.set([t, -1, t, 1], i * 4); } this.g.attributes.position.needsUpdate = this.g.attributes.aT.needsUpdate = true; }
  fim() { G.world.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}
const borrifo = (pr, dt) => { // água que voa para fora da curva: quanto mais forte a curva, maior o leque
  const p = pr.p, f = Math.abs(pr.giro) * pr.V; if (pr.ar) return; if (Math.random() < dt * (12 + f * 2.2)) { const s = Math.sign(pr.giro || 1); spawn(f > 16 && Math.random() < .3 ? SH.fumaca : SH.gota, p.x - .7, p.y + .1, p.z + rnd(-.2, .2), { vx: rnd(1, 4) - pr.V * .2, vy: rnd(2, 4) + f * .08, vz: -s * rnd(.5, 1.5) - f * .06 * s, c: pick(['#fff', '#d9f6ff', '#a5ecff']), s: rnd(.13, .22) + Math.min(.16, f * .005), g: 13, l: .5 }); }
};
const dedo = () => { const I = G.input, d = Math.abs(I.x) > Math.abs(I.y) ? I.x : I.y; return Math.abs(d) < .16 ? 0 : clamp(d * 1.15, -1, 1); }; // para cima ou para a direita: sobe a parede
const camera = (pr, q) => (dt, c) => { const pt = innerHeight > innerWidth, p = pr.p, t = q.tb || 0, ay = pr.ar ? pr.hy : 0, k = clamp(pr.o.h0 / HO, .34, 1.25), r = lerp(.74, 1.08, clamp(k, 0, 1)) + Math.max(0, k - 1) * .6; c0.set(p.x - lerp((pt ? 7.4 : 6.6) * r, pt ? 4.6 : 4, t), lerp((p.y - ay) * .52 + 2.9 * lerp(.62, 1, k) + ay * .5, Math.min(p.y + .85, pr.o.h * .62), t), lerp(p.z * .58 + (pr.o.z - 2.6 * k) * .42 - 3.7 * r, Math.max(p.z - .9, pr.o.z - pr.o.h * .72), t)); if (t > .5) c0.z = Math.min(c0.z, pr.o.z - pr.o.h * .38);
  if (c.position.distanceTo(c0) > 26) { c.position.copy(c0); l0.set(p.x + 5.2, p.y, p.z); } else c.position.lerp(c0, 1 - Math.exp(-(6 + t * 3) * dt)); l0.x = p.x + lerp(5.2 * r, 6, t); l0.y = damp(l0.y, lerp((p.y - ay) * .62 + .75 + ay * .72, p.y + .55, t), 7, dt); l0.z = damp(l0.z, lerp(p.z * .74 + pr.o.z * .26 + .3, p.z + .1, t), 7, dt); c.lookAt(l0); c.rotateZ(-pr.psi * .07 * (1 - t)); if (G.cam.shake > 0) { G.cam.shake = Math.max(0, G.cam.shake - dt * 1.6); c.position.y += Math.sin(G.t * 60) * G.cam.shake * .16; } const f = (pt ? 64 : 48) + clamp(pr.V - 8, 0, 8) * 1.3 + t * 8; if (Math.abs(c.fov - f) > .1) { c.fov = damp(c.fov, f, 5, dt); c.updateProjectionMatrix(); } };
const tabua = () => { const t = G.makeBoard(); t.scale.setScalar(1.3); G.hero.root.add(t); return t; }, limpa = () => { pl.agacha = pl.gira = 0; pl.estilo = null; G.input.estilo = false; };

// ---------- o que aparece no caminho ----------
const X0 = -24, CUR = 304, TUBOS = [[101, 135], [208, 250]];
const estrelaG = g => { for (let q = 0; q < 5; q++) g.cone(Math.sin(q * 1.257) * .34, Math.cos(q * 1.257) * .34, 0, .25, .5, '#ffd447', { rz: -q * 1.257, seg: 5, rz2: .15, fx: [13] }); g.sph(0, 0, 0, .3, .3, .18, '#ffe27a', { seg: 9, fx: [13] }); }, boiaG = g => { g.sph(0, .2, 0, .55, .5, .55, '#ff5d5d', { seg: 10, fx: [7, 4] }); g.cyl(0, .95, 0, .06, .8, '#fff', { seg: 5 }); g.cone(.2, 1.2, 0, .2, .5, '#ffd447', { rz: -1.57, seg: 4 }); }, aroG = (g, c = '#ff7bb0') => { g.tor(0, 0, 0, 1.75, .24, c, { seg: 26, fx: [13] }); for (let i = 0; i < 6; i++) g.sph(Math.sin(i * 1.047) * 1.75, Math.cos(i * 1.047) * 1.75, 0, .34, .34, .34, '#fff', { seg: 7 }); };
function percurso() { // [quanto andou, altura na parede, o que é]
  const L = [], e = (s, j) => L.push({ s, j, k: 'estrela' }), sobe = (a, c) => { for (let i = 0; i < 4; i++) e(a + i * 2.6, 5.6 + i * 2.2); L.push({ s: a + 15, j: 0, k: 'argola', c }); };
  for (let s = 14; s < 60; s += 4.6) e(s, 8.4 + 3 * Math.sin((s - 14) * .125)); sobe(64); for (const [a, b] of TUBOS) for (let s = a + 6; s < b - 2; s += 4) e(s, 7 + .7 * Math.sin(s * .3)); for (let i = 0; i < 4; i++) { L.push({ s: 145 + i * 8.6, j: i % 2 ? 10.2 : 5.4, k: 'boia' }); e(145 + i * 8.6, i % 2 ? 5.6 : 10); } sobe(180, '#49e0c9'); for (let s = 258; s < 276; s += 4.4) e(s, 8 - 2.6 * Math.sin((s - 258) * .18)); sobe(280, '#ffd447'); return L.sort((a, b) => a.s - b.s);
}
// caminho sorteado do surfe livre. Cada onda é diferente: peixinho em zigue-zague, rampa com argola, tubo, boia e trecho livre para inventar
function sorteado(h, cur) {
  const L = [], tubos = [], e = (s, j) => L.push({ s, j, k: 'estrela' }), P = ['zig', 'rampa', 'livre', 'rampa', ...(h > 3 ? ['tubo', 'tubo'] : ['zig', 'livre']), ...(h > 2.8 ? ['boias'] : [])]; let s = 13, ant = '', c = 0; const cor = ['#ff7bb0', '#49e0c9', '#ffd447', '#b58be8'];
  while (s < cur - 52) { let q = pick(P); if (q === ant) q = pick(P.filter(x => x !== ant)); ant = q;
    if (q === 'zig') { const f = rnd(6.28), n = 6; for (let i = 0; i < n; i++) e(s + i * 4.4, 8.3 + 3 * Math.sin(f + i * .75)); s += n * 4.4 + 7; } else if (q === 'rampa') { for (let i = 0; i < 4; i++) e(s + i * 2.6, 5.6 + i * 2.2); L.push({ s: s + 15, j: 0, k: 'argola', c: cor[c++ % 4] }); s += 29; }
    else if (q === 'tubo') { const n = rnd(20, 30) + h * 2; tubos.push([s + 9, s + 9 + n]); for (let i = s + 15; i < s + 7 + n; i += 4) e(i, 7 + .7 * Math.sin(i * .3)); s += n + 24; } else if (q === 'boias') { for (let i = 0; i < 3; i++) { L.push({ s: s + i * 8.6, j: i % 2 ? 10.2 : 5.4, k: 'boia' }); e(s + i * 8.6, i % 2 ? 5.6 : 10); } s += 32; } else s += 17; }
  for (let i = 0; i < 4; i++) e(cur - 32 + i * 2.6, 5.6 + i * 2.2); L.push({ s: cur - 17, j: 0, k: 'argola', c: '#ffd447', g: 1 }); return [L.sort((a, b) => a.s - b.s), tubos]; // a última rampa é sempre a despedida
}

// ---------- uma volta inteira em cima da onda: serve para a aventura do Caju e para o surfe livre ----------
export function surfada({ h, x0, z, zs, cur, tmax = 1e3, L, tubos, livre, acaba }) {
  const esc = 1.55 * clamp(h / HO, .4, 1.3) ** .8, kd = lerp(.72, 1, clamp(h / HO, 0, 1)), w = new Onda({ n: 92, h, z, zs, xc: x0 - (livre ? 16 : 12), esc, pd: .42, dec: .85, vz: 0 }); w.h0 = h; const pr = new Prancha(w, x0, 7.5, 8.2), ra = new Rastro(), pla = new Placar(pr), S = { tb: 0 };
  let est = 0, comb = 0, aros = 0, tb_ = 0, tT = 0, tom = 0, t = 0, chiado = 0, N = 0, NA = 0, gol = [], pose = 0, fim = 0, ant = 0, baixo = 0; const zi = z;
  L.forEach(o => { if (o.k === 'estrela') N++; if (o.k === 'argola') NA++; o.x = x0 + o.s; o.m = part(o.k === 'estrela' ? estrelaG : o.k === 'boia' ? boiaG : g => aroG(g, o.c)); o.m.visible = false; if (o.k !== 'boia') o.m.rotation.y = o.k === 'argola' ? PI / 2 : -PI / 2; if (h < 2) o.m.scale.setScalar(.8); G.world.add(o.m); }); l0.set(x0, 2, z);
  const cai = (txt, tmp) => { tom = tmp; comb = 0; tT = 0; pla.cai(); pow(txt, pr.p, { dy: 1.4, s: 58, c: '#5fd3ee' }); G.sfx.splash(1); setFace('uau', 1.4); G.cam.shake = .6; burst(SH.gota, pr.p, 24, { c: ['#fff', '#d9f6ff'], up: 9, v: 5, s: .28, g: 14 }); };
  const agua_ = (k, n) => { burst(SH.gota, pr.p, n, { c: ['#fff', '#8fe0ff', '#d9f6ff'], up: 5 + 3 * k, v: 4 + 2 * k, s: .27, g: 13 }); G.sfx.splash(k * .7); };
  const E = { pr, L, w, pla, tom: () => tom, get est() { return est; }, get aros() { return aros; }, get tubos() { return tb_; }, N, NA, get s() { return pr.x - x0; }, get feito() { return Math.max((pr.x - x0) / cur, t / tmax); }, cur, get dentro() { return tT > .1 && S.tb > .5; }, cam: camera(pr, S),
    passo(dt) {
      const I = G.input, s = pr.x - x0; t += dt; G.pose = 'surfe'; tom = Math.max(0, tom - dt); let ev = null, d = dedo(); const pula = I.jumpP, estP = I.estP; I.jumpP = I.estP = false;
      // a onda anda junto: às vezes corre mais que a prancha e fecha por cima, é o tubo
      const tu_ = !fim && tubos.find(q => s > q[0] - 9 && s < q[1]), dentro = tu_ && s > tu_[0]; const alvo = tu_ && !pr.ar ? -1.2 * esc / 1.55 : pr.ar || pr.j > 10.5 ? 20 : livre ? lerp(13, 18, clamp((pr.V - 5.5) / 4, 0, 1)) : lerp(8.5, 15, clamp((pr.V - 6) / 5, 0, 1)); /* no surfe livre a espuma vem longe da câmera */ w.xc += clamp(pr.V + (pr.x - w.xc - alvo) * (tu_ ? 1.5 : .9), 2, 19) * dt; w.z = zi - 6 * clamp(s / CUR, 0, 1); w.x0 = pr.x - 34; w.x1 = pr.x + 78; w.e = [-1e4, -9999, w.xc + 24, w.xc + 74]; const nasce = lerp(.35, 1, SS(0, 1.1, t)), morre = fim ? lerp(1, .12, SS(0, 2.1, fim)) : 1; w.h = h * (1 + .05 * Math.sin(t * .7)) * nasce * morre; w.poe();
      const q = (pr.x - w.xc) / esc, coberto = q > -4.5 && q < 1.4 && !fim; pr.dentro = coberto; const perto = SS(.62, 1, w.fase(pr.x - 7.4)); /* o lábio chegou perto da câmera: ela entra no tubo junto */ S.tb = damp(S.tb, h < 1.8 ? 0 : coberto && !pr.ar && !tom ? 1 : pr.ar ? 0 : perto, 4.2, dt);
      if (tom) { w.ponto(pr.x, 6, C0); pl.p.set(pr.x, C0[0] + .2 + Math.sin(tom * 4) * .5, C0[1]); pr.p.copy(pl.p); pr.x += 5 * dt; pl.tilt = -tom * 5.5; pl.bank = Math.sin(G.t * 11) * .4; pl.estilo = null; if (Math.random() < dt * 50) spawn(SH.fumaca, pl.p.x + rnd(-1, 1), pl.p.y + rnd(0, 1.2), pl.p.z + rnd(-1, 1), { vy: rnd(1, 5), s: rnd(.25, .5), g: 8, l: .6 }); if (tom <= dt) { pr.j = 7; pr.V = 9; pr.psi = 0; pr.ar = pr.hy = pr.f = 0; tom = 0; w.xc = Math.min(w.xc, pr.x - 12 * kd); burst(SH.gota, pl.p, 16, { up: 7, s: .25 }); pow('DE VOLTA!', pl.p, { dy: 1.8, s: 40 }); } }
      else {
        if (coberto && pr.j > 9.6 && d > 0) d = 0; const puxa = coberto && dentro ? Math.sin(t * 1.9) * (livre ? .2 : tu_ === tubos[0] ? .24 : .4) : 0; /* dentro do tubo a água balança */
        // a patinha: no ar segura a prancha, na onda faz pose enquanto estiver apertada
        if (pr.ar) { pl.estilo = I.estilo ? 'pega' : null; pose = 0; } else if (pose > 0 && (!I.estilo && pose > .55 || pose > 2.4 || coberto)) { pla.pose(pose, pr); pose = 0; pl.estilo = null; } else if (pose > 0) pose += dt; else if (estP && !coberto && !fim) { pl.estilo = pla.novaPose(); pose = dt; G.sfx.miau(rnd(1.1, 1.4), .12); setFace('feliz', 1.6); } else pl.estilo = null;
        ev = pr.passo(dt, coberto ? clamp(d * .75 + puxa, -1, 1) || .001 : pose ? d * .45 : d, pula && !(S.tb > .4) && !fim, I.estilo); if (coberto) pr.V = damp(pr.V, 9.2 * kd, 2, dt);
        if (ev === 'voo') { G.sfx.asa(); agua_(.55, 12); } else if (ev === 'batida') { pla.fez('batida'); agua_(.7, 18); G.cam.shake = .22; } else if (ev === 'pouso') { const u = pr.ult; agua_(.5 + Math.min(.6, u.t * .5), 14 + u.t * 12); if (pla.pouso(u)) { setFace('feliz', 1); G.cam.shake = .3; if (u.n + u.mo > 1) confetti(pr.p, 16); } }
        else if (!pr.ar && !coberto) { // curvas fortes: no pé da onda é cavada, lá em cima é rasgada
          if (pr.psi < -.45) { if (ant > 0 && pr.j > 9 && pr.V > 7) { pla.fez('rasgada'); agua_(.5, 14); } ant = -1; if (pr.j < 5.4) baixo = 1; } else if (pr.psi > .5) { if (ant < 0 && baixo && pr.V > 7.5) { pla.fez('cavada'); agua_(.3, 8); pr.V = Math.min(pr.vm, pr.V + .9); } ant = 1; baixo = 0; } if (pr.flo > .55) { pla.fez('floater'); pr.flo = -2; agua_(.4, 10); } }
        pr.poe(dt); ra.passo(pr, dt); borrifo(pr, dt); if (pr.V > 11.5 && Math.random() < dt * 22) spawn(SH.estrela, pr.p.x - 1, pr.p.y + rnd(.2, 1.2), pr.p.z + rnd(-.4, .4), { vx: -3, s: .16, g: 0, l: .4, c: pick(['#ffffff', '#fff2a8', '#8fe0ff']) });
        if (coberto && !pr.ar && dentro) { tT += dt; pla.segura(); if (Math.random() < dt * 20) spawn(SH.gota, pr.x + rnd(-3, 5), pr.p.y + rnd(1, 2.6), pr.p.z + rnd(-1.6, .6), { vx: rnd(3, 7), vy: rnd(-1, 1), s: .15, g: 6, l: .6, c: '#d9f6ff' }); if (pr.j < 3.9 || pr.j > 12) cai('CALDO!', 1.35); }
        else if (tT > 1 && !coberto) { tb_++; pla.tubo(tT); tT = 0; pr.V = Math.min(pr.vm, 14); G.sfx.vence(); setFace('feliz', 2); burst(SH.fumaca, pr.p, 26, { c: '#ffffff', up: 4, v: 9, s: .5, g: 4 }); confetti(pr.p, 24); } else if (!coberto) tT = 0;
      }
      pla.passo(dt, !!pr.ar || coberto); chiado -= dt; if (chiado < 0) { chiado = rnd(1.5, 2.4); G.sfx.onda((coberto ? .95 : clamp(1.05 - q * .09, .28, .7)) * lerp(.6, 1, kd), 1, h); }
      if (Math.random() < dt * 46) { const x = w.xc + rnd(-7, 3), a = w.ponto(x, rnd(16, 19)); spawn(Math.random() < .4 ? SH.fumaca : SH.gota, x, a[0], a[1], { vx: rnd(0, 4), vy: rnd(1, 5) * kd, vz: rnd(-3, 3), c: '#ffffff', s: rnd(.2, .55) * kd, g: 9, l: .8 }); } if (Math.random() < dt * 26) { const x = w.xc - rnd(5, 24), a = w.ponto(x, rnd(5, 12)); spawn(SH.fumaca, x, a[0] + .2, a[1], { vx: rnd(0, 3), vy: rnd(2, 6) * kd, vz: -rnd(1, 4), s: rnd(.4, .9) * kd, g: 11, l: .8 }); }
      // golfinhos que vêm surfar junto nas ondas grandes
      const g0 = cur * .46, g1 = cur * .88; if (h > 2.8 && s > g0 && s < g1 && !gol.length) { for (let i = 0; i < 3; i++) { const m = makeDolphin(); G.world.add(m); gol.push({ m, f: i * 1.9 }); } pow('GOLFINHOS!', pr.p, { dy: 2.4, s: 46 }); } gol.forEach((g, i) => { const k = (t * .95 + g.f) % 3.2 / 3.2, x = pr.x + 8 + i * 3.4, a = w.ponto(x, 5 + i * .8), h = Math.sin(k * PI * 2); g.m.position.set(x, a[0] + h * 1.9 - .5, a[1] - .4 - i * .7); g.m.rotation.set(-Math.cos(k * PI * 2) * .8, PI / 2, 0, 'YXZ'); if (Math.abs(h) < .1) burst(SH.gota, g.m.position, 3, { c: '#d9f6ff', up: 4 }); }); if (s >= g1 && gol.length) { gol.forEach(g => kill(g.m)); gol = []; }
      for (let i = L.length - 1; i >= 0; i--) { const o = L[i], dx = o.x - pr.x; if (dx > 60) { if (o.m.visible) o.m.visible = false; continue; } o.m.visible = true; if (dx < -5) { if (o.k === 'estrela') comb = 0; kill(o.m); L.splice(i, 1); continue; }
        if (o.k === 'argola') { w.ponto(o.x, 14.5, A); o.m.position.set(o.x, A[0] + 2.5 * lerp(.62, 1, pr.kv), A[1] - .4); o.m.rotation.z += dt; } else { w.ponto(o.x, o.j - .4, A); w.ponto(o.x, o.j + .4, B); const dy = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dy, dz) || 1, k = o.k === 'boia' ? .1 : .72; o.m.position.set(o.x, (A[0] + B[0]) / 2 + dz / l * k, (A[1] + B[1]) / 2 - dy / l * k); if (o.k === 'boia') { o.m.rotation.x = -Math.atan2(dy, dz) * .55; o.m.rotation.z = Math.sin(G.t * 3 + o.x) * .15; } else o.m.rotation.x = Math.sin(G.t * 3 + o.x) * .3; }
        if (Math.abs(dx) > 1.3 || tom) continue; const D = o.m.position.distanceTo(c0.set(pl.p.x, pl.p.y + (o.k === 'boia' ? .1 : .55), pl.p.z)) - Math.abs(dx) * .6;
        if (o.k === 'estrela' && D < 1.55) { est++; comb++; pla.soma(10); addFish(1); G.sfx.peixe(); burst(SH.estrela, o.m.position, 6, { c: '#ffe25c', y: 0 }); if (comb % 5 === 0) pow(`${comb} SEGUIDAS!`, pl.p, { dy: 2 }); kill(o.m); L.splice(i, 1); }
        else if (o.k === 'argola' && D < 2.5 && pr.ar) { aros++; pla.fez('argola'); addFish(5); G.sfx.pega(); confetti(o.m.position, 20); kill(o.m); L.splice(i, 1); }
        else if (o.k === 'boia' && D < 1.05 && !pr.ar) { o.x = -1e4; cai('TÓIM!', .9); G.sfx.boing(); } }
      if (s >= cur || t > tmax && !pr.ar && !tom || fim) { if (!fim) { if (acaba(E) === 1) return pr.V; w.xc = Math.min(w.xc, pr.x - 9); } fim += dt; } // a onda vai acabando embaixo da prancha
      return pr.V;
    },
    fim() { w.fim(); ra.fim(); L.forEach(o => kill(o.m)); gol.forEach(g => kill(g.m)); limpa(); } };
  return E;
}
// o mar de verdade sai de cena enquanto a volta acontece
const paraMar = () => { pausaOndas(1); U.uPico.value.set(-1e4, 1e4, 400, 1); }, voltaMar = () => { pausaOndas(0); U.uPico.value.set(0, 0, 0, 0); G.reabrePico && G.reabrePico(); };

// ---------- a aventura do Caju: a onda grande ----------
M.surfe = n => {
  let E, tab, fim = 0;
  return { robo: () => [E.pr, E.L, E.w, E.tom()], t: 'Surfe radical', busy: 1, say: 'Bora surfar uma onda gigante? Desça para ganhar velocidade e suba rápido para voar. E quando a onda fechar, vem o tubo!', get text() { return !E ? '' : E.dentro ? 'TUBO! Fique no meio' : `${E.est}\u00a0estrela${E.est === 1 ? '' : 's'} e ${E.pla.n}\u00a0manobra${E.pla.n === 1 ? '' : 's'}`; }, start() {
    if (pl.veh) dismount(0); paraMar(); tab = tabua(); snd.mood = 'acao'; pl.st = 'surfe'; G.pose = 'surfe';
    E = surfada({ h: HO, x0: X0, z: 183, zs: 126, cur: CUR, L: percurso(), tubos: TUBOS, acaba: E => { if (fim) return 1; fim = 1; const r = (E.est + E.aros * 3 + E.tubos * 4 + Math.min(E.pla.n, 8)) / (E.N + E.NA * 3 + TUBOS.length * 4 + 8); endMission(`${E.est} estrelas, ${E.aros} argolas, ${E.tubos} tubos e ${E.pla.n} manobras! ${r > .7 ? 'Que reinado no mar!' : 'Que onda!'}`, 15 + E.est + E.aros * 3 + E.tubos * 4, r >= .66 ? 'ouro' : r >= .36 ? 'prata' : 'bronze'); return 1; } });
    mostraVolta(E, -1); conduz(dt => { const v = E.passo(dt); mostraVolta(E, -1); return v; }, () => { G.cam.over = null; escondeMar(); E.fim(); kill(tab); voltaMar(); snd.mood = 'dia'; const x = n.x - .6, z = n.z - 1.9; setPos(x, gy(x, z), z, 0); }); G.cam.over = E.cam;
  }, upd() { }, clean: stopDrive };
};

// ---------- surfe livre: rema, escolhe a onda e vai. No fim da volta, já está no fundo de novo ----------
export const TAM = [{ n: 'Marolinha', m: '1 metro', h: 1.25, cur: 150, t: 24 }, { n: 'Média', m: '2 metros', h: 2.35, cur: 215, t: 31 }, { n: 'Ondão', m: '4 metros', h: 3.9, cur: 285, t: 38 }, { n: 'Gigante', m: '6 metros', h: 5.9, cur: 330, t: 42 }];
export function pegaPrancha() {
  if (pl.veh) dismount(0); let e = 'rema', E = null, tam = 0, dica = 0, vt = .6, aviso = 0, despede = 0; const tab = tabua(), p = pl.p, v = pl.v, P0 = pico(); tamanho(null); pl.st = 'surfe'; G.pose = 'rema'; pl.bank = pl.tilt = 0; tab.position.y = -.02; if (H(p.x, p.z) > -.75) { for (let i = 0; i < 50 && H(p.x, p.z) > -.75; i++) p.z += .5; pl.yaw = 0; G.cam.yaw = PI; } p.y = mar(p.x, p.z); burst(SH.gota, p, 16, { c: ['#fff', '#d9f6ff'], up: 7, s: .26 }); G.sfx.splash(.5); G.ui.caption('Escolha uma onda e espere aqui no fundo. Ela leva você!'); mostraMar(TAM);
  const comeca = o => { tam = TAM.reduce((a, q, i) => Math.abs(q.h - o.H) < Math.abs(TAM[a].h - o.H) ? i : a, 0); const T_ = TAM[tam], P = pico(), x0 = clamp(p.x, P.x0 + 30, P.x0 + 62); e = 'surfa'; aviso = 0; espuma(); paraMar(); const [L, tubos] = sorteado(T_.h, T_.cur); E = surfada({ h: T_.h, x0, z: P.zs + 57, zs: P.zs, cur: T_.cur, tmax: T_.t, L, tubos, livre: 1, acaba: () => { fecha(1); } }); tab.position.y = 0; G.cam.over = E.cam; G.sfx.onda(.9, 1, T_.h); pow(tam > 2 ? 'ONDA GIGANTE!' : 'PEGOU A ONDA!', p, { dy: 2, s: 50 }); setFace('feliz', 2); snd.mood = tam > 1 ? 'acao' : 'dia'; mostraVolta(E, tam); };
  const volta = () => { if (!E) return; E.fim(); E = null; G.cam.over = null; voltaMar(); const P = pico() || P0; e = 'rema'; G.pose = 'rema'; pl.bank = pl.tilt = 0; tab.position.y = -.02; vt = 3.6; if (snd.mood === 'acao') snd.mood = 'dia'; p.set(clamp(p.x, P.x0 + 26, P.x0 + 44), 0, P.zs + 45); p.y = mar(p.x, p.z); v.set(0, 0, 0); pl.yaw = 0; G.cam.yaw = PI; G.cam.look.copy(p); G.camera.position.set(p.x, 4, p.z + 8); mostraMar(TAM); };
  const fecha = inteira => { if (e !== 'surfa') return; e = 'fim'; if (E.s > 25) { const P = pico() || P0; resultado(E, tam, inteira); G.did('onda'); G.marca('onda', tam); if (P) G.marca('pico', P.id); store(); } G.sfx.onda(.6, 1, TAM[tam].h); despede = inteira ? 3 : .01; };
  conduz(dt => {
    const I = G.input, P = pico(); vt -= dt; if (e !== 'rema') { if (!E) return 0; if (e === 'surfa') { offer('Sair da onda', 'desce', .9, () => fecha(0)); if (!aviso && E.feito > .84) { aviso = 1; G.ui.caption('A onda está acabando! Capriche na última manobra.'); } E.pla.dicas(E); } const q = E.passo(dt); if (e === 'fim') { pl.estilo = E.pr.ar ? null : 'viva'; if (despede > 0 && (despede -= dt) <= 0) G.ui.pageTurn(volta); } else mostraVolta(E, tam); return q; }
    // remando: a prancha boia, sobe e desce com a água
    G.pose = 'rema'; I.estP = false; const [dx, dz, mag] = moveDir(), q = naOnda(p.x, p.z), s = 4.9 * mag * (G.pow.turbo > 0 ? 1.4 : 1); v.x = damp(v.x, mag ? dx / mag * s : 0, 3, dt); v.z = damp(v.z, mag ? dz / mag * s : 0, 3, dt); p.x += v.x * dt; p.z += v.z * dt; if (mag > .1) pl.yaw += Math.atan2(Math.sin(Math.atan2(dx, dz) - pl.yaw), Math.cos(Math.atan2(dx, dz) - pl.yaw)) * Math.min(1, dt * 3.4);
    if (q && q.f > 2.1 && q.j > 4 && q.h > .35) { p.z += q.o.vz * .95 * dt; if (Math.random() < dt * 30) spawn(SH.fumaca, p.x + rnd(-1, 1), q.y + .1, p.z + rnd(-1, .4), { vy: rnd(1, 4), vz: -2, s: rnd(.25, .5), g: 8, l: .6 }); if (!dica && q.h > .8) { dica = 1; pow('UHUUU!', p, { dy: 1.4, s: 42 }); setFace('feliz', 1.4); } } else dica = 0;
    const y = mar(p.x, p.z), a = Math.sin(pl.yaw), c = Math.cos(pl.yaw); p.y = damp(p.y, y + .04, 14, dt); pl.tilt = damp(pl.tilt, clamp(-Math.atan2(mar(p.x + a, p.z + c) - mar(p.x - a, p.z - c), 2), -.9, .9), 8, dt); pl.bank = damp(pl.bank, clamp(-Math.atan2(mar(p.x - c, p.z + a) - mar(p.x + c, p.z - a), 2), -.7, .7), 7, dt); if (mag > .3 && Math.random() < dt * 8) spawn(SH.gota, p.x + rnd(-.5, .5), y + .1, p.z + rnd(-.5, .5), { vy: 2, s: .15, c: '#d9f6ff' });
    if (q && vt < 0 && q.h > q.o.H * .5 && q.h > .6 && q.f < 1.7 && q.j > 3.2 && q.j < 12.5 && q.o.z > q.o.zs + 12 && (!querem() || q.o.pede)) { comeca(q.o); return 8; }
    if (H(p.x, p.z) > -.42 || !P || p.x < P.x0 - 16 || p.x > P.x1 + 16 || p.z > P.zs + 78 || G.mission && !G.mission.livre) { const seco = H(p.x, p.z) > -.55; stopDrive(); pl.st = seco ? 'livre' : 'nado'; if (seco) { p.y = gy(p.x, p.z); pl.on = true; } return 0; }
    offer('Guardar a prancha', 'desce', .9, () => { stopDrive(); pl.st = 'nado'; }); return mag * 4;
  }, () => { const on = !!E; if (E) { E.fim(); E = null; voltaMar(); const P = pico() || P0; if (snd.mood === 'acao') snd.mood = 'dia'; if (on && P) { p.set(P.x0 + 40, -.44, P.zs + 30); G.cam.look.copy(p); G.camera.position.set(p.x, 4, p.z + 8); } } e = 'nada'; tamanho(null); escondeMar(); kill(tab); G.cam.over = null; limpa(); pl.on = false; });
}
export function updateSurfe() { const P = pico(), p = pl.p; if (!P || G.mode !== 'jogo' || G.drive || G.mission && !G.mission.livre || G.freeze > 0) return; if ((pl.st === 'nado' || pl.st === 'livre' && p.y < 1.6) && p.x > P.x0 && p.x < P.x1 && p.z > P.zs - 9 && p.z < P.zs + 74 && !pl.veh && pl.caldo <= 0 && !vehs.some(v => !v.rider && Math.hypot(v.x - p.x, v.z - p.z) < 2.9)) offer('Pegar a prancha', 'onda', pl.st === 'nado' ? 1.2 : 2.6, pegaPrancha); } // com um jet-ski ou pedalinho do lado, o botão é dele
export { recordes };
