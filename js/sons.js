// Sons que mudam com o que acontece: motores que sobem de giro e trocam de marcha, chão, vento, água e o trânsito que passa.
// Nada aqui toca sozinho: cada voz se cala em um instante quando ninguém a chama.
import { SS, clamp, damp, lerp, rnd, pick } from './ink.js';
import { raiz, sfx } from './audio.js';
import { G } from './state.js';
import { VEH } from './chars.js';
import { caixa } from './gravados.js';
import { Leito } from './faixa.js';
import { cars } from './life.js';
import { CARROS, PNEU, pedal } from './carro.js';
const pl = G.pl, PI = Math.PI, SR = 22050; let ac = null, saida = null, ruido = null;
function pronto() { const r = raiz(); if (!r) return false; if (ac !== r.ac) { ac = r.ac; ruido = r.ruido; saida = ac.createGain(); saida.gain.value = .5; saida.connect(r.vei); vozes.clear(); } return ac.state === 'running'; }
// passeio ao acaso: um número que vagueia em volta de zero, sem nunca se repetir. É o que tira a cara de som gravado
class Vago { constructor(ritmo) { this.v = this.a = 0; this.t = 0; this.r = ritmo; } passo(dt) { if ((this.t -= dt) < 0) { this.t = rnd(.4, 1.6) / this.r; this.a = rnd(-1, 1); } return this.v = damp(this.v, this.a, this.r * 2.2, dt); } }
const lado = (x, z) => { const a = Math.atan2(x - G.camera.position.x, z - G.camera.position.z) - G.cam.yaw - PI; return clamp(-Math.sin(a) * .8, -.8, .8); };

// ---------- motores ----------
// f: explosões por segundo [parado, no máximo] · w, d: força e atraso de cada cilindro · r: o timbre do escape [altura, duração, força] · nz: sopro · m: até onde vai cada marcha
const TIPO = {
  carro: { f: [25, 112], w: [1, .9, 1.06, .94], r: [[96, .030, .8], [215, .020, .8], [480, .011, .55], [980, .006, .26]], nz: .55, m: [.24, .45, .72, 1.5], vol: 1 },
  buggy: { f: [22, 98], w: [1, .70, 1.12, .64], d: [0, .07, 0, -.06], r: [[118, .028, .8], [270, .018, .85], [620, .009, .6], [1250, .005, .28]], nz: .85, m: [.26, .48, .76, 1.45], vol: .95, pipoca: 1 },
  moto: { f: [16, 118], w: [1, .86], d: [0, .2], r: [[142, .026, .8], [345, .016, .9], [770, .008, .6], [1600, .004, .3]], nz: .65, m: [.17, .32, .51, .76, 1.5], vol: .9, pipoca: 1 },
  kart: { f: [26, 150], w: [1, .93, 1.05, .9], r: [[236, .013, 1], [515, .009, .65], [1080, .005, .3]], nz: .32, vol: .72, pipoca: 1 },
  jetski: { f: [27, 138], w: [1, .84, .95], r: [[110, .026, .7], [255, .018, .9], [570, .010, .6], [1150, .005, .3]], nz: .7, vol: 1 },
  diesel: { f: [17, 58], w: [1, .93, .98, .88], r: [[66, .042, .8], [135, .026, .9], [310, .014, .7], [900, .006, .4]], nz: 1, m: [.24, .46, .72, 1.08], vol: .95 },
  aviao: { f: [21, 84], w: [1, .9, 1.04, .86, .97], r: [[88, .030, .8], [195, .020, .8], [430, .012, .55], [900, .006, .25]], nz: .6, vol: 1.3 },
  eletrico: { f: [30, 190], w: [1], r: [[210, .05, 1], [420, .03, .3]], nz: .03, vol: .4 },
};
const DE = { carro: 'carro', buggy: 'buggy', moto: 'moto', kart: 'kart', nariz: 'buggy', jetski: 'jetski', onibus: 'diesel', caminhao: 'diesel' }, guardado = {};
// um tom que some sozinho, calculado só com contas de somar e multiplicar (seno e exponencial em cada ponto travariam um celular simples)
const sino = (f, dura, g) => { const w = 2 * PI * f / SR, r = Math.exp(-1 / (dura * SR)); return [2 * Math.cos(w) * r, r * r, 0, Math.sin(w) * r * g]; };
// uma volta do motor, feita explosão por explosão, cada uma um pouquinho diferente da outra
function amostra(o, f, n) {
  const N = Math.round(SR * n / f), b = ac.createBuffer(1, N, SR), d = b.getChannelData(0), W = o.w.length; for (let i = 0; i < n; i++) { const k = i % W, t0 = Math.round((i + (o.d ? o.d[k] : 0) + rnd(-.03, .03)) / f * SR), a = o.w[k] * rnd(.80, 1.18), M = o.r.map(([h, q, g]) => sino(h * rnd(.985, 1.015), q, g)), L = Math.min(N, Math.round(SR * Math.max(...o.r.map(r => r[1])) * 4)); let s = 0; for (let j = 0; j < L; j++) { let v = 0; for (const m of M) { const y = m[2]; v += y; m[2] = m[3]; m[3] = m[0] * m[3] - m[1] * y; } s += (Math.random() * 2 - 1 - s) * .34; d[((t0 + j) % N + N) % N] += (v + s * o.nz * Math.exp(-j / (SR * .011))) * a; } }
  let e = 0; for (let i = 0; i < N; i++) e += d[i] * d[i]; e = .22 / Math.sqrt(e / N || 1); for (let i = 0; i < N; i++) d[i] *= e; return b;
}
class Motor { // o mesmo motor em dois giros, grave e agudo, que se misturam. Gravação de verdade quando ela chega; até lá, a feita na hora
  constructor() { this.fil = ac.createBiquadFilter(); this.fil.type = 'lowpass'; this.fil.Q.value = .6; this.g = ac.createGain(); this.g.gain.value = 0; this.fil.connect(this.g); this.pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); this.g.connect(this.pan); this.pan.connect(saida); this.k = ''; this.s = []; }
  usa(k) { const R = k === 'eletrico' ? null : caixa('motor'); if (this.k === k && this.R === R) return; this.k = k; this.R = R; this.s.forEach(s => { try { s.src.stop(); } catch (e) { } s.g.disconnect(); }); const o = TIPO[k], F = [lerp(o.f[0], o.f[1], .16), lerp(o.f[0], o.f[1], .72)], B = R ? [R[k + 1], R[k + 2]] : guardado[k] || (guardado[k] = [amostra(o, F[0], o.w.length * 6), amostra(o, F[1], o.w.length * 12)]); this.s = B.map((b, i) => { const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.loop = true; const v = R ? R.volta[k + (i + 1)] : b.duration; if (R) { src.loopStart = .06; src.loopEnd = .06 + v; } g.gain.value = 0; src.connect(g); g.connect(this.fil); src.start(0, (R ? .06 : 0) + Math.random() * v * .98); return { src, g, f: F[i] }; }); }
  // giro 0 a 1 · carga 0 a 1: quanto o pé aperta · vol · p: lado · dop: aproximação
  toca(k, giro, carga, vol, p = 0, dop = 1) { this.usa(k); const o = TIPO[k], t = ac.currentTime, f = lerp(o.f[0], o.f[1], giro) * dop, m = clamp((giro - .16) / .46, 0, 1); this.s.forEach((s, i) => { s.src.playbackRate.setTargetAtTime(f / s.f, t, .035); s.g.gain.setTargetAtTime(Math.sqrt(i ? m : 1 - m), t, .05); }); this.fil.frequency.setTargetAtTime((this.R ? 850 : 520) + 1000 * giro + (this.R ? 4200 : 3200) * carga * (.35 + .65 * giro), t, .05); const q = this.g.gain; q.cancelScheduledValues(t); q.setTargetAtTime(vol * o.vol * (this.R ? .42 + .30 * clamp(1 - giro * 3, 0, 1) : .30), t, .045); q.setTargetAtTime(0, t + .26, .09); if (this.pan.pan) this.pan.pan.setTargetAtTime(p, t, .08); }
}
class Sopro { // chiado com altura e força: chão, água e vento
  constructor(tipo = 'bandpass') { this.src = ac.createBufferSource(); this.src.buffer = ruido; this.src.loop = true; this.fil = ac.createBiquadFilter(); this.fil.type = tipo; this.g = ac.createGain(); this.g.gain.value = 0; this.src.connect(this.fil); this.fil.connect(this.g); this.g.connect(saida); this.src.start(0, Math.random() * 1.8); }
  toca(f, q, vol, r = .05) { const t = ac.currentTime; this.fil.frequency.setTargetAtTime(f, t, r); this.fil.Q.value = q; const g = this.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(vol, t, r); g.setTargetAtTime(0, t + .24, .08); }
}
const vozes = new Map(), voz = (n, F) => { let v = vozes.get(n); if (!v) vozes.set(n, v = F()); return v; }, motor = n => voz(n, () => new Motor()), sopro = (n, t) => voz(n, () => new Sopro(t));
// um estalo, pingo ou batida avulsa
function estalo(f, len, vol, { q = 1, tipo = 'bandpass', f1, t = 0, p = 0 } = {}) { const T = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + len); g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(.0004, T + len); s.connect(b); b.connect(g); liga(g, p); s.start(T, Math.random() * 1.8); s.stop(T + len + .02); }
function gota(f, f1, len, vol, p = 0, tipo = 'sine', t = 0) { const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, T); o.frequency.exponentialRampToValueAtTime(f1, T + len); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + .004); g.gain.exponentialRampToValueAtTime(.0004, T + len); o.connect(g); liga(g, p); o.start(T); o.stop(T + len + .02); }
function liga(g, p) { if (p && ac.createStereoPanner) { const s = ac.createStereoPanner(); s.pan.value = p; g.connect(s); s.connect(saida); } else g.connect(saida); }

// ---------- quem dirige ----------
const E = { id: '', mar: 0, troca: 0, giro: 0, carga: 0, v: 0, y: 0, sub: 0, ac: 0, ar: 0, dip: 0, d: 0, pop: 0, alto: 0 }, vg = new Vago(3.2), vr = new Vago(7), vv = new Vago(1.1), vs = new Vago(11);
// marchas: sobe de giro até o fim de cada uma, dá um respiro na troca e recomeça mais embaixo
function cambio(E, o, k, gas, dt) { if (!o.m) return clamp(k, 0, 1.06); const M = o.m; E.troca = Math.max(0, E.troca - dt); if (E.mar < M.length - 1 && k > M[E.mar] * .97) { E.mar++; E.troca = .17; } else if (E.mar > 0 && k < M[E.mar - 1] * .74) { E.mar--; E.troca = .09; } const r = k / M[E.mar]; return E.mar ? .12 + r * .86 : Math.max(r, gas * .26); }
const LISO = { asfalto: [760, .5, .030, .10], piso: [560, .6, .036, .22], terra: [420, .5, .060, .62], pedra: [640, .6, .060, .75], grama: [330, .45, .050, .45], areia: [1150, .5, .040, .34] }; // altura, largura, força, irregularidade
function chao(piso, v, dt, k = 1) { // o barulho das rodas muda com a velocidade e com o que tem embaixo
  const [f, q, g, ir] = LISO[piso] || LISO.asfalto, x = clamp(v / 24, 0, 1.3); if (v < .6) return; sopro('chao').toca(f * (.7 + .7 * x), q, g * k * Math.pow(x, 1.25) * Math.max(.1, 1 + ir * vs.passo(dt) + ir * .7 * vr.v), .035); if ((piso === 'terra' || piso === 'pedra') && Math.random() < dt * v * 1.5) estalo(rnd(900, 3200), rnd(.012, .035), rnd(.006, .030) * k, { q: 2.5, p: rnd(-.4, .4) });
}
// pneu de verdade arrastando: duas cópias da mesma gravação, uma de cada lado, um pouco desafinadas entre si
class Pneu { constructor(R) { this.f = ac.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = .4; this.g = ac.createGain(); this.g.gain.value = 0; this.f.connect(this.g); this.g.connect(saida); const V = R.volta.canta; this.s = [-.35, .35].map(p => { const b = ac.createBufferSource(); b.buffer = R.canta; b.loop = true; b.loopStart = .06; b.loopEnd = .06 + V; liga2(b, p, this.f); b.start(0, .06 + Math.random() * V * .98); return b; }); }
  toca(tom, brilho, vol) { const t = ac.currentTime, g = this.g.gain; this.s.forEach((b, i) => b.playbackRate.setTargetAtTime(tom * (i ? 1.035 : .975), t, .05)); this.f.frequency.setTargetAtTime(brilho, t, .05); g.cancelScheduledValues(t); g.setTargetAtTime(vol, t, .03); g.setTargetAtTime(0, t + .2, .06); } }
function liga2(b, p, out) { if (ac.createStereoPanner) { const s = ac.createStereoPanner(); s.pan.value = p; b.connect(s); s.connect(out); } else b.connect(out); }
const avulso = (b, vol, tom, corta = 9000) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = tom; f.type = 'lowpass'; f.frequency.value = corta; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(saida); s.start(); };
// freio e pneu: a pastilha roça baixinho em qualquer freada; o pneu só canta se arrastar, e quanto mais depressa, mais alto e mais agudo. No chão solto ele raspa, no molhado chia
const F0 = { trv: 0, v: 0, pico: 0, pio: 0 };
function freada(dt) {
  const P = PNEU, R = caixa('freio'); if (G.t - P.t > .2) return; const v = P.v, x = clamp(v / 28, 0, 1.2), sec = 1 - P.mol; vv.passo(dt); const a = P.trava * (.16 + .84 * Math.pow(x, 1.15)) * SS(.4, 3, v), b = P.lado * (.22 + .5 * x), c = P.pat * .26, q = Math.max(a, b, c);
  if (q > .02) { const t = clamp(1 + .34 * vr.passo(dt) + .20 * vs.passo(dt), .4, 1.5), tom = (a >= b && a >= c ? .80 + .30 * x : b >= c ? .92 + .20 * P.lado + .08 * x : 1.06) + .035 * vv.v + .02 * vr.v;
    if (P.duro) { const k = q * t * (1 - .74 * P.mol); if (R) voz('pneu', () => new Pneu(R)).toca(tom, 1500 + 5600 * clamp(q, 0, 1) * (.35 + .65 * sec), 1.08 * k); else sopro('canta').toca(1050 * tom, 5, .09 * k); sopro('borracha').toca(300 + 9 * v, .7, .070 * q * t); if (P.mol > .1) sopro('chiado', 'highpass').toca(2300 + 900 * x, .4, .050 * P.mol * q * t); }
    else { sopro('cascalho').toca(420 + 700 * x + 160 * vr.v, .5, .30 * q * clamp(1 + .6 * vr.v + .5 * vs.v, .2, 2)); if (Math.random() < dt * 55 * q) estalo(rnd(700, 2600), rnd(.012, .04), rnd(.01, .05) * q, { q: 2, p: rnd(-.5, .5) }); } }
  if (P.fr > .05 && v > .5) sopro('pastilha').toca(1700 + 1300 * x + 120 * vr.v, 2, .046 * P.fr * SS(.4, 5, v) * (1 - .6 * P.trava) * (1 + .4 * vr.v)); F0.pico = P.fr > .3 ? Math.max(F0.pico, v) : 0;
  if (R && P.duro && P.trava > .5 && F0.trv <= .5 && v > 10) avulso(R.pio3, .16 * x * sec, rnd(.92, 1.08)); // a mordida
  if (R && P.duro && P.fr > .5 && P.trava < .3 && v < 2.6 && F0.v >= 2.6 && F0.pico > 5 && G.t > F0.pio && Math.random() < .55) { F0.pio = G.t + 3; avulso(pick([R.pio1, R.pio2]), .045, rnd(1.15, 1.4), 4200); } // o nhec do freio antes de parar
  if (P.parou) { const k = clamp(P.parou / 40, .2, 1); estalo(95, .16, .10 * k, { tipo: 'lowpass' }); estalo(300, .07, .03 * k, { t: .05 }); P.parou = 0; } F0.trv = P.trava; F0.v = v; // o tranco da suspensão
}
const vento = (v, dt, k = 1) => { const x = clamp((v - 9) / 20, 0, 1.4); if (x <= 0) return; const R = caixa('natureza'), m = k * x * x * clamp(.72 + .55 * vv.passo(dt) + .25 * vg.v, .15, 1.5); if (R) voz('ar', () => new Leito(ac, R.vento1, saida, [.95, 1.25])).toca(500 + 1500 * x + 300 * vv.v, .09 * m, .12) /* o vento fica por baixo do motor */; else sopro('vento').toca(330 + 420 * x + 120 * vv.v, .5, .050 * m, .12); };
const agua = (v, dt, k = 1) => { const x = clamp(v / 19, 0, 1.3); if (v <= .5) return; const m = clamp(.66 + .75 * vr.passo(dt) + .45 * vs.v, .06, 1.9) * Math.pow(x, 1.1) * k; if (!sfx.corre(900 + 5200 * x * x + 900 * vr.v, .13 * m)) sopro('agua').toca(430 + 900 * x + 260 * vr.v, .42, .070 * m, .04); };
const cada = (passo, v, dt) => { E.d += v * dt; if (E.d < passo) return false; E.d = Math.min(E.d - passo, passo); return true; };

function veiculo(dt) {
  const k = pl.veh.k, V = VEH[k], I = G.input, gas = CARROS[k] ? pedal() : Math.min(1, Math.hypot(I.x, I.y)), v = Math.abs(pl.sp || 0), id = 'v' + k, noAr = V.water ? !!pl.voa : !pl.on; if (E.id !== id) Object.assign(E, { id, mar: 0, troca: 0, giro: 0, carga: 0, v, vs: v, bal: 0, y: pl.p.y, sub: 0, ar: 0, dip: 0, d: 0 });
  const a = (v - E.v) / Math.max(dt, .004); E.ac = damp(E.ac, a, 8, dt); E.v = v; E.sub = damp(E.sub, clamp((pl.p.y - E.y) / Math.max(dt, .004) / Math.max(v, 3), -.6, .6), 5, dt); E.bal = damp(E.bal || 0, clamp((pl.p.y - E.y) / Math.max(dt, .004) * .06, -.25, .25), 9, dt); E.y = pl.p.y; if (noAr) E.ar += dt; else { if (E.ar > .16) { E.dip = Math.min(.42, .16 + E.ar * .3); if (V.water) { estalo(520, .34, clamp(E.ar * .20, .05, .15), { q: .5, tipo: 'lowpass', f1: 180 }); estalo(1900, .5, clamp(E.ar * .09, .02, .07), { q: .4, f1: 700, t: .04 }); } else estalo(170, .13, clamp(E.ar * .22, .05, .16), { tipo: 'lowpass' }); } E.ar = 0; } E.dip = Math.max(0, E.dip - dt);
  const o = TIPO[DE[k]]; vg.passo(dt); if (o) {
    const turbo = G.pow.turbo > 0 ? .10 : 0; E.vs = v > (E.vs || 0) ? Math.min(v, (E.vs || 0) + Math.max(.42 * (v - E.vs), V.v * .09) * dt) : damp(E.vs, v, 3.2, dt); /* o ouvido acompanha a subida marcha por marcha */ const rep = clamp((v - E.vs) / V.v * 3, 0, 1); let g = cambio(E, o, E.vs / V.v, gas, dt), c = E.troca > 0 ? .06 : gas * clamp(.36 + rep * .6 + .10 * vv.v + Math.min(.16, Math.abs(pl.giro || 0) * .12), .15, 1) + clamp(E.sub * 1.7, -.3, .55) * (gas > .1 ? 1 : .3); if (E.mar > 2 || !o.m) g += vv.passo(dt) * .035 - Math.min(.06, Math.abs(pl.giro || 0) * .05); if (k === 'jetski') g = .16 * gas + v / V.v * (.66 + .06 * vv.v) - clamp(E.bal, -.1, .1); if (pl.re > 0) { g = .35; c = .5; } else if (CARROS[k] && pl.sp < -.3) { g = .14 + .03 * v; c = .22 + .3 * gas; }
    if (noAr) { g = Math.min(1.34, g + .26 + .26 * gas); c = Math.max(c, .55 * gas); } /* sem chão ou sem água, o motor dispara */ if (E.dip > 0) { g *= 1 - E.dip * .9; c *= .6; }
    E.giro = damp(E.giro, clamp(g + turbo, 0, 1.34), noAr ? 12 : E.troca > 0 ? 15 : 7, dt); const antes = E.carga; E.carga = damp(E.carga, clamp(c, 0, 1), c < E.carga ? 12 : 8, dt); E.alto = Math.max(E.carga, E.alto - dt * 1.6);
    const par = Math.max(0, 1 - E.giro), f = E.giro + vg.v * (.007 + .016 * par) + vs.passo(dt) * .006 * (1 + 2 * par); motor('eu').toca(DE[k], clamp(f, 0, 1.36), E.carga, (.26 + .22 * E.giro + .56 * E.carga) * (1 + .14 * vg.v + .08 * vs.v));
    if (o.pipoca && antes > .18 && E.carga < .14 && E.alto > .5 && E.giro > .42 && G.t > E.pop) { E.pop = G.t + 1.2; for (let i = 0, n = 1 + Math.floor(rnd(0, 3)); i < n; i++) estalo(rnd(240, 420), .05, rnd(.05, .12), { q: .8, t: .05 + i * rnd(.07, .15) }); } // tirou o pé: o escape estala
  }
  if (V.water) { if (!noAr) { agua(v, dt, (k === 'cisne' ? .7 : .8) * clamp(1 - E.bal * 5, .25, 1.9)); /* subindo na onda o casco quase solta; descendo, ele corta a água */ if (v > 6 && Math.random() < dt * v * (.10 + Math.max(0, -E.bal) * 1.6)) estalo(rnd(260, 520), rnd(.07, .16), rnd(.02, .075) * clamp(v / 15, .3, 1.2), { tipo: 'lowpass', q: .8, p: rnd(-.3, .3) }); /* marolinha batendo no casco */ } if (k === 'cisne' && v > .6 && cada(1.5, v, dt)) estalo(620, .34, .034, { q: .5, f1: 300, p: pl.pedal = -(pl.pedal || .25) }); }
  else if (o) { if (CARROS[k]) freada(dt); if (!noAr) chao(pl.piso, v, dt, k === 'moto' || k === 'kart' ? .8 : 1); }
  else if (!noAr) bichoOuPedal(k, v, gas, dt);
  vento(v, dt, V.pose === 'pe' || k === 'moto' || k === 'bike' ? 1.1 : .8);
}
const PASSO = { trice: [1.5, 82, .15], rex: [2.3, 64, .2], miauzao: [1.9, 96, .07], unicornio: [1.05, 0, .05] }; let bate = 0;
function bichoOuPedal(k, v, gas, dt) {
  if (k === 'bike') { chao(pl.piso, v, dt, .55); if (v > 1.2) { if (gas > .12) sopro('corrente').toca(2300 + 60 * v, 3, .008 * (.55 + .45 * Math.sin(G.t * (3 + v * .55))) * clamp(v / 9, .2, 1), .03); else if (cada(.34 + v * .012, v, dt)) estalo(rnd(3600, 4400), .012, .030, { q: 5 }); } return; } // pedalando, a corrente canta; solta, a catraca faz tic tic tic
  if (k === 'patinete') { chao(pl.piso, v, dt, 1.15); if (v > 2 && (pl.piso === 'piso' || pl.piso === 'asfalto') && cada(rnd(2.2, 3.2), v, dt)) { estalo(1250, .022, .05, { q: 1.6 }); estalo(1050, .022, .04, { q: 1.6, t: .9 / v }); } return; } // as rodinhas batem nas emendas
  const P = PASSO[k]; if (!P) { chao(pl.piso, v, dt, .6); return; } if (v < .8 || !cada(P[0] * rnd(.94, 1.06), v, dt)) return; const q = clamp(v / 12, .4, 1.1);
  if (k === 'unicornio') { for (let i = 0; i < 3; i++) { const f = [620, 760, 560][i] * rnd(.94, 1.06); gota(f, f * .6, .05, P[2] * q, 0, 'triangle', i * .085); estalo(1500, .02, .016 * q, { t: i * .085 }); } E.d -= P[0] * 2; } // pocotó, pocotó
  else { bate ^= 1; const f = P[1] * (bate ? 1 : 1.12) * rnd(.95, 1.05); gota(f, f * .55, .14, P[2] * q, bate ? .15 : -.15); estalo(k === 'miauzao' ? 500 : 240, .09, .05 * q, { tipo: 'lowpass' }); }
}
function carona(dt) { // passageiro: a velocidade sai de quanto o lugar andou
  const id = 'c' + pl.ride.id, p = pl.p; if (E.id !== id) Object.assign(E, { id, mar: 0, troca: 0, giro: 0, carga: 0, v: 0, d: 0, px: p.x, pz: p.z }); const q = Math.hypot(p.x - E.px, p.z - E.pz) / Math.max(dt, .004); E.px = p.x; E.pz = p.z; if (q > 60) return; const ant = E.v; E.v = damp(E.v, q, 6, dt); const v = E.v, a = (E.v - ant) / Math.max(dt, .004); E.ac = damp(E.ac, a, 4, dt); vg.passo(dt); const n = pl.ride.id;
  if (/onibus|mototaxi/.test(n)) { const k = n === 'onibus' ? 'diesel' : 'moto', o = TIPO[k], g = cambio(E, o, v / (k === 'moto' ? 15 : 17), .6, dt); E.giro = damp(E.giro, g, 6, dt); E.carga = damp(E.carga, E.troca > 0 ? .08 : clamp(.34 + E.ac * .12, .08, .9), 6, dt); motor('eu').toca(k, clamp(E.giro + vg.v * .02, 0, 1), E.carga, .32 + .2 * E.giro + .36 * E.carga); chao('asfalto', v, dt, .9); }
  else if (n === 'barca') { E.giro = damp(E.giro, .18 + v * .03, 1.6, dt); motor('eu').toca('diesel', clamp(E.giro + vg.v * .012, 0, 1), .25, .42 + .05 * vv.passo(dt)); agua(v, dt, .8); }
  else if (/bondinho/.test(n)) { motor('eu').toca('eletrico', clamp(v / 40, 0, .5), .12, .22); vento(v + 7, dt, .7); }
  else if (/bonde|tre[mn]|metro/.test(n)) { motor('eu').toca('eletrico', clamp(v / 20, 0, 1), .25, .24 + clamp(E.ac * .05, 0, .2)); const R = caixa('motor'), q_ = clamp(v / 12, 0, 1) * (1 + .4 * vg.v); if (R) voz('trilho', () => new Leito(ac, R.trem1, saida, [.86, 1.06])).toca(700 + 260 * v, .25 * q_, .1); else sopro('chao').toca(150 + v * 9, .7, .075 * q_, .06); if (v > 1 && cada(6.4, v, dt)) for (const t of [0, 1.5 / v]) { estalo(780, .035, .10, { q: 1.4, t }); estalo(260, .06, .08, { tipo: 'lowpass', t }); } } // tac-tac das emendas do trilho
}
function voo(dt) { // avião de verdade: subir pesa no motor, mergulhar deixa ele solto
  const s = pl.sp || 0, c = clamp(pl.v.y / 10, -1, 1); if (G.bicho) { vento(s + 4, dt, .8); return; } if (E.id !== 'aviao') Object.assign(E, { id: 'aviao', giro: .1, carga: .3 }); vg.passo(dt); E.giro = damp(E.giro, clamp(.20 + s * .024 - c * .12, 0, 1), 2.4, dt); E.carga = damp(E.carga, clamp(.45 + c * .45, .1, 1), 4, dt); motor('eu').toca('aviao', clamp(E.giro + vg.v * .012, 0, 1), E.carga, .42 + .32 * E.carga + .05 * vs.passo(dt)); vento(s + 2 - c * 6, dt, .9);
}

// ---------- trânsito: os dois carros mais perto, com aproximação e lado ----------
const PASSA = [{}, {}]; let outros = null; sfx.rivais = L => { outros = { L, t: G.t }; };
function transito(dt) {
  const p = pl.p, L = outros && G.t - outros.t < .3 ? outros.L.map(r => ({ r, p: r.g.position, v: r.v, k: 'kart', max: 30 })) : cars.map(c => ({ r: c, p: c.m.position, v: c.v, k: DE[c.k] || 'carro', max: 13 })), perto = L.filter(c => c.r.m ? c.r.m.visible !== false : 1).map(c => [Math.hypot(c.p.x - p.x, (c.p.y - p.y) * 1.5, c.p.z - p.z), c]).filter(c => c[0] < 44).sort((a, b) => a[0] - b[0]).slice(0, 2);
  for (const s of PASSA) if (s.r && !perto.some(c => c[1].r === s.r)) s.r = null;
  for (const [d, c] of perto) { let s = PASSA.find(s => s.r === c.r); if (!s) { s = PASSA.find(s => !s.r); if (!s) continue; Object.assign(s, { r: c.r, d, mar: 0, troca: 0, giro: 0, carga: .3, v: c.v, vag: s.vag || new Vago(2.5), dop: 1 }); } const o = TIPO[c.k], a = (c.v - s.v) / Math.max(dt, .004); s.v = c.v; const g = cambio(s, o, c.v / c.max, .3, dt); s.giro = damp(s.giro, g, 5, dt); s.carga = damp(s.carga, clamp(.28 + a * .09, .05, .8), 5, dt); s.dop = damp(s.dop, clamp(1 + (s.d - d) / Math.max(dt, .004) / 130, .90, 1.10), 8, dt); s.d = d; const longe = 1 / (1 + (d / 7.5) ** 2); motor('t' + PASSA.indexOf(s)).toca(c.k, clamp(s.giro + s.vag.passo(dt) * .016, 0, 1), s.carga * (.45 + .55 * longe), (.34 + .22 * s.giro + .3 * s.carga) * longe * 1.15, lado(c.p.x, c.p.z), s.dop); }
  const q = perto[0]; if (q && q[0] < 16 && q[1].v > 3) sopro('passa').toca(620 + q[1].v * 22, .5, .030 * clamp(q[1].v / 12, 0, 1.6) / (1 + (q[0] / 4.5) ** 2), .07); // pneu no asfalto quando passa rente
}

// ---------- kart de corrida, filme e helicóptero ----------
let kt = 0, kv = 0; sfx.motor = (v, turbo, gas) => { if (!pronto()) return; if (v <= 0 && gas === undefined) return; const t = G.t, dt = clamp(t - kt, .004, .1); kt = t; const a = (v - kv) / dt; kv = v; if (E.id !== 'pista') Object.assign(E, { id: 'pista', giro: 0, carga: 0 }); vg.passo(dt); E.giro = damp(E.giro, clamp(v * .78 + (gas || 0) * .55 + (turbo ? .2 : 0), 0, 1.1), 8, dt); E.carga = damp(E.carga, clamp(.40 + a * .5 + (turbo ? .5 : 0) + (gas || 0) * .5, .08, 1), 7, dt); motor('eu').toca('kart', clamp(E.giro + vg.v * .012 + vs.passo(dt) * .008, 0, 1.12), E.carga, .34 + .22 * E.giro + .34 * E.carga); if (v > .05) { chao('asfalto', v * 30, dt, .7); freada(dt); vento(v * 30, dt, .6); } };
// cada pá corta o ar com uma força diferente; puxando para cima a batida fica mais seca e mais forte
let pas = null; sfx.helice = (g, k = 1, carga = .4) => { if (!pronto()) return; const t = ac.currentTime; const R = caixa('motor'); if (!pas || pas.ac !== ac || pas.R !== R) { if (pas && pas.ac === ac) { try { pas.src.stop(); } catch (e) { } pas.o.disconnect(); } const n = 22, N = Math.round(SR * n / 11), b = ac.createBuffer(1, N, SR), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const t0 = Math.round((i + rnd(-.04, .04)) / 11 * SR), a = rnd(.62, 1.2) * (i % 2 ? .86 : 1); let s = 0, u = 0; for (let j = 0; j < SR * .085; j++) { const w = Math.random() * 2 - 1, e = Math.min(1, j / 90) * Math.exp(-j / (SR * .020)); s += (w - s) * .10; u += (w - u) * .45; d[((t0 + j) % N + N) % N] += (s * 2.4 + Math.sin(j / SR * 2 * PI * 74) * .5 + (u - s) * .34) * e * a; } } let e = 0; for (const x of d) e += x * x; e = .22 / Math.sqrt(e / N); for (let i = 0; i < N; i++) d[i] *= e; const src = ac.createBufferSource(), f = ac.createBiquadFilter(), o = ac.createGain(); src.buffer = R ? R.helice : b; src.loop = true; if (R) { src.loopStart = .06; src.loopEnd = .06 + R.volta.helice; } f.type = 'lowpass'; o.gain.value = 0; src.connect(f); f.connect(o); o.connect(saida); src.start(0, R ? .1 : 0); pas = { ac, src, f, o, R }; }
  const r = .25 + .78 * g + .05 * carga + vv.v * .012; pas.src.playbackRate.setTargetAtTime(r, t, .06); pas.f.frequency.setTargetAtTime((R ? 700 : 260) + 900 * carga + 300 * g, t, .07); const q = pas.o.gain; q.cancelScheduledValues(t); q.setTargetAtTime(.31 * Math.min(1, g * 1.15) * k * (.50 + .55 * carga) * (1 + .12 * vg.v), t, .06); q.setTargetAtTime(0, t + .28, .1); motor('turbina').toca('aviao', clamp(.10 + .42 * g + .10 * carga, 0, 1), .15 + .3 * carga, .16 * k * g); };

export function updateSons(dt) {
  if (!pronto()) return; if (pl.st === 'veiculo' && pl.veh) veiculo(dt); else if (pl.st === 'carona' && pl.ride) carona(dt); else if (pl.st === 'aviao') voo(dt); else if (pl.st === 'asa') { vg.passo(dt); vento(pl.sp + 3 - pl.v.y * .8, dt, 2.2); } else if (pl.st === 'heli') vento(Math.hypot(pl.v.x, pl.v.z), dt, .5); else if (pl.st === 'varinha') vento(Math.hypot(pl.v.x, pl.v.z) + 2, dt, 1.4); else if (pl.st === 'surfe') agua(pl.speed || 0, dt, .9); else if (pl.st === 'sub') { const s = Math.hypot(pl.v.x, pl.v.z, pl.v.y); vg.passo(dt); motor('eu').toca('eletrico', clamp((pl.sp || s) / 34 + vg.v * .01, 0, .6), .10, .20); if (Math.random() < dt * (.6 + (pl.sp || s) * .22)) { const f = rnd(260, 620); gota(f, f * rnd(1.6, 2.4), rnd(.05, .11), rnd(.006, .020), rnd(-.5, .5)); } } else if (!G.drive) E.id = '';
  if (!G.emCasa() && !pl.fundo) transito(dt);
}
