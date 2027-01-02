// Som de água, com gravações de verdade (agua_som.js): mar, onda quebrando, tchibum, braçada, água correndo no casco e bolhas.
// Enquanto as gravações não chegam, valem os sons feitos na hora, de audio.js.
import { clamp, damp, rnd, pick } from './ink.js';
import { raiz, sfx } from './audio.js';
import { Faixa, Leito, abreSons, lado } from './faixa.js';
import { G } from './state.js';
import { H, mar, regionAt } from './world.js';
import { naOnda, ondas } from './ondas.js';
const pl = G.pl; let ac = null, som = null, pede = 0, falhas = 0, sai = null, longe = null, L = null, ant = '';
async function carrega() { pede = 1; try { som = await abreSons(ac, (await import('./agua_som.js')).SOM); } catch (e) { falhas++; pede = 0; } }
function pronto() {
  const r = raiz(); if (!r || r.ac.state !== 'running') return false; if (ac !== r.ac) { ac = r.ac; som = L = null; pede = 0; } if (!som) { if (!pede && falhas < 3) carrega(); return false; }
  if (!L) { sai = ac.createGain(); sai.gain.value = .62; sai.connect(r.fx); longe = ac.createBiquadFilter(); longe.type = 'lowpass'; longe.Q.value = 0; longe.frequency.value = 9000; longe.connect(sai); L = { a: new Faixa(ac, som.fundo, -.6, longe, [.8, .95]), b: new Faixa(ac, som.fundo, .6, longe, [.8, .95]), marola: new Faixa(ac, som.marola, .1, sai, [.85, 1]), bolhas: new Faixa(ac, som.bolhas, 0, sai, [.7, .9]) }; }
  return true;
}
// toca uma gravação uma vez: n (nome ou lista), volume, velocidade, lado, atraso, corta o agudo acima de
function solta(n, vol, tom = 1, p = 0, t = 0, corta = 0, out = sai) { if (Array.isArray(n)) { let k = pick(n); if (k === ant) k = pick(n); n = ant = k; } const T = ac.currentTime + .005 + t, s = ac.createBufferSource(), g = ac.createGain(), q = lado(ac, clamp(p, -1, 1)); s.buffer = som[n]; s.playbackRate.value = tom; g.gain.value = vol; let f = s; if (corta) { f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corta; f.Q.value = 0; s.connect(f); } f.connect(g); g.connect(q); q.connect(out); s.start(T); }
const GR = ['g1', 'g2', 'g3'], ME = ['m1', 'm2', 'm3', 'm4'], PE = ['p1', 'p2', 'p3', 'p4', 'p5'], velhoSplash = sfx.splash, velhaOnda = sfx.onda;
// k: tamanho do tombo. Até .35 é respingo, até .75 um tchibum de criança, acima disso uma bomba: pancada grave, água que sobe e cai de volta
sfx.splash = (k = .55, p = 0) => {
  if (!pronto()) { velhoSplash(); return; } const v = .5 + .5 * clamp(k, 0, 1.3);
  if (k < .35) { solta(PE, .30 * v, rnd(.9, 1.15), p); return; }
  if (k < .75) { solta(ME, .46 * v, rnd(.82, .98), p); solta(PE, .16, rnd(.8, 1), p + rnd(-.3, .3), rnd(.16, .3)); return; }
  solta(GR, .62 * v, rnd(.68, .8), p); solta('g1', .55 * v, .42, p, 0, 420); solta(ME, .24, rnd(.72, .85), -.35, rnd(.14, .2)); solta(PE, .15, rnd(.75, .95), .4, rnd(.34, .46)); solta(PE, .10, rnd(.9, 1.1), -.2, rnd(.62, .85)); // o que subiu cai em pingos
};
sfx.respingo = (k = .5, p = 0) => { if (pronto()) solta(PE, .22 * k, rnd(.85, 1.2), p); };
// onda que quebra. k: perto (1) ou longe (0); g: tamanho dela em metros
sfx.onda = (k = 1, jogo, g = 2) => { if (!pronto()) { velhaOnda(k, jogo); return; } const t = clamp(1.06 - g * .09, .62, 1.05), f = 900 + 9000 * k * k, v = k * clamp(.30 + g * .09, .3, .75); if (g > 1.6) solta(['q1', 'q2'], v, t * rnd(.94, 1.04), rnd(-.35, .35), 0, f); solta(['q3', 'q4', 'q2'], v * .7, t * rnd(.9, 1.06), rnd(-.6, .6), g > 1.6 ? rnd(.25, .6) : 0, f); };
// água correndo: no casco, na prancha, na mão. Fecha sozinho quando param de chamar
let corre = null, dono = null; sfx.corre = (f, vol) => { if (!pronto()) return false; if (!corre || dono !== L) { const casco = ac.createGain(); casco.gain.value = .62; casco.connect(raiz().vei); /* água no casco é som de veículo */ corre = new Leito(ac, som.corre, casco, [.9, 1.15]); dono = L; } corre.toca(f, vol); return true; };
// onde fica a beira do mar? É ali que a onda quebra e a marola bate: no meio do mar, na ponte ou voando quase não se ouve. Procura em volta, de vez em quando (lagoa e lago não têm onda)
const salgada = (x, z) => H(x, z) < -.5 && Math.hypot((x + 142) / 40, (z + 8) / 32) > 1.05 && Math.hypot(x + 150, z + 210) > 24; let beira = 999, noMar = 0, lad = 0, olha = 0; function procura() {
  const p = pl.p; noMar = 0; if (/^Lago|^Reino|^Castelo/.test(regionAt(p.x, p.z))) { beira = 999; return; } noMar = salgada(p.x, p.z) ? 1 : 0; let m = 999, a0 = 0; for (const r of [3, 6, 9, 13, 18, 28, 40, 54, 70, 90]) { for (let i = 0; i < 12; i++) { const a = i * .5236; if (salgada(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r) !== !!noMar) { m = r; a0 = a; break; } } if (m < 999) break; } beira = m; lad = Math.sin(a0 - G.cam.yaw - Math.PI) * -1;
}
let prox = 2, kd = 0, passo = 0, pd = 1, bra = 0;
export function agua(dt, casa) { // casa: dentro de casa ou noutro mundo, sem mar
  const p = pl.p, fundo = pl.fundo || p.y < -2; if ((olha -= dt) < 0) { olha = .7; if (casa) { beira = 999; noMar = 0; } else procura(); } const alto = Math.max(0, p.y - 2.5), longeDela = Math.hypot(beira, alto * 1.7), k0 = casa || fundo ? 0 : Math.max(clamp(1 - longeDela / 100, 0, 1), noMar * .30 * clamp(1 - alto / 12, 0, 1), pl.st === 'surfe' ? .7 : 0); kd = damp(kd, k0, 1.4, dt); if (!(kd >= 0)) kd = 0;
  if (kd < .01 && !fundo && !som) return; if (!pronto()) return; sfx.marReal = 1;
  const surfa = pl.st === 'surfe' && ondas().length, perto = kd ** 1.6; longe.frequency.setTargetAtTime(700 + 8200 * perto, ac.currentTime, .4); const r = (surfa ? .13 : .075) * perto; L.a.toca(r); L.b.toca(r); L.marola.toca(longeDela < 16 && !fundo ? .085 * clamp(1 - longeDela / 17, 0, 1) : 0); L.bolhas.toca(fundo ? .085 : 0);
  // uma onda aqui, outra ali: nunca no mesmo tempo nem do mesmo tamanho
  if ((prox -= dt) < 0) { const real = ondas().length > 0; prox = real ? rnd(6, 13) : rnd(2.8, 7); if (kd > .06 && longeDela < 95) { const g = rnd(.45, 1); solta(g > .72 ? ['q1', 'q2'] : ['q3', 'q4', 'q2'], .55 * perto * g * (real ? .5 : 1), rnd(.78, 1.05), clamp(lad * .5 + rnd(-.45, .45), -.9, .9), 0, 600 + 9000 * perto, longe); } }
  // braçadas, e os pés na água rasa
  const v = pl.speed || 0; if (pl.st === 'nado' || pl.st === 'surfe' && G.pose === 'rema') { if (v > .8 && (bra -= dt * (.6 + v * .12)) < 0) { bra = .62; pd = -pd; solta(PE, rnd(.09, .15), rnd(.72, .95), pd * .3); } }
  else if (pl.st === 'livre' && pl.on && v > .8) { const q = naOnda(p.x, p.z), a = Math.max(H(p.x, p.z) < .02 ? mar(p.x, p.z) : -9, q ? q.y : -9) - p.y; if (a > .03 && a < .9 && (passo -= dt * v) < 0) { passo = 1.5; pd = -pd; solta(PE, clamp(.06 + a * .22, .06, .2) * clamp(v / 5, .5, 1.2), rnd(1, 1.3), pd * .2); } }
}
