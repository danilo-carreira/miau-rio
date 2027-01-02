// Sons gravados de verdade: bichos, passos, buzina, trovão, rugido, fogos e motores. Autores em CREDITOS.txt.
// Cada caixa só é baixada quando o primeiro som dela é pedido. Até chegar (ou sem internet), vale o som feito na hora, de audio.js e sons.js.
import { clamp, damp, rnd, pick } from './ink.js';
import { raiz, sfx } from './audio.js';
import { Faixa, abreSons, lado } from './faixa.js';
import { G } from './state.js';
import { regionAt } from './world.js';
import { sky } from './sky.js';
const pl = G.pl, TRAZ = { perto: () => import('./perto_som.js'), natureza: () => import('./natureza_som.js'), susto: () => import('./susto_som.js'), festa: () => import('./festa_som.js'), motor: () => import('./motor_som.js'), freio: () => import('./freio_som.js') }, C = {}; let ac = null, sai = null, rua = null;
// devolve as gravações da caixa, ou nada enquanto ela não chega
export function caixa(n) {
  const r = raiz(); if (!r || r.ac.state !== 'running') return null; if (ac !== r.ac) { ac = r.ac; sai = r.fx; rua = r.vei; for (const k in C) delete C[k]; } const c = C[n] || (C[n] = { s: null, pede: 0, falhas: 0 });
  if (!c.s && !c.pede && c.falhas < 3) { c.pede = 1; TRAZ[n]().then(async M => { const s = await abreSons(ac, M.SOM); s.volta = M.VOLTA; c.s = s; }).catch(() => { c.falhas++; setTimeout(() => { c.pede = 0; }, 4000); }); } return c.s;
}
const ult = {}; // não repete a mesma gravação duas vezes seguidas
function solta(s, L, vol, tom = 1, p = 0, t = 0, corta = 0, out = sai) { let n = L; if (Array.isArray(L)) { do n = pick(L); while (L.length > 1 && n === ult[L[0]]); ult[L[0]] = n; } const b = ac.createBufferSource(), g = ac.createGain(), q = lado(ac, clamp(p, -1, 1)); b.buffer = s[n]; b.playbackRate.value = tom; g.gain.value = vol; let f = b; if (corta) { f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corta; f.Q.value = 0; b.connect(f); } f.connect(g); g.connect(q); q.connect(out); b.start(ac.currentTime + .004 + t); }
const serie = (n, k) => Array.from({ length: k }, (_, i) => n + (i + 1)), MIA = serie('mia', 9), RUG = serie('rug', 3);
// troca o som feito na hora pela gravação: f devolve falso enquanto ela não chegou
const troca = (n, f) => { const velho = sfx[n]; sfx[n] = (...a) => { if (!f(...a)) velho(...a); }; };
// p: 1 é um gato comum, 2 um bichinho de nada, abaixo de .6 um bicho enorme
troca('miau', (p = 1, g = .22, gato) => {
  if (p < .6 && !gato) { const s = caixa('susto'); if (!s) return false; if (p >= .45) solta(s, 'muu', g * 2.1, clamp(.55 + p * .7, .8, 1.1)); else solta(s, RUG, g * 2.1, clamp(.45 + p, .68, .95) * rnd(.95, 1.05)); return true; }
  const s = caixa('perto'); if (!s) return false; if (p > 1.75) solta(s, ['fof1', 'fof2', 'fof3'], g * 2.6, clamp(p * .62, .9, 1.4) * rnd(.96, 1.05)); else solta(s, p < .6 ? 'mia1' : MIA, g * 2.9, p < .6 ? .5 : clamp(.84 + (p - .9) * .36, .74, 1.2) * rnd(.97, 1.03)); return true;
});
// cada chão tem o seu passo, bem baixinho; na grama é só a pisada, sem folha
const PISA = { asfalto: ['asf', .075], piso: ['asf', .070], pedra: ['asf', .070], madeira: ['mad', .080], areia: ['are', .085], terra: ['are', .065], grama: ['gra', .062] };
troca('passo', (v = 4) => { const s = caixa('perto'); if (!s) return false; const r = G.emCasa() && !G.noReino ? /casa|Loja|Casa/.test(regionAt(pl.p.x, pl.p.z)) ? 'madeira' : 'pedra' : G.noReino ? 'grama' : G.chaoDe ? G.chaoDe(pl.p.x, pl.p.z, pl.chao, pl.p.y) : 'piso', [n, g] = PISA[r] || PISA.piso; solta(s, serie(n, 3), g * clamp(.55 + v * .08, .6, 1.25) * rnd(.75, 1.15), rnd(.92, 1.1) * (r === 'terra' ? 1.15 : 1), rnd(-.12, .12)); return true; });
troca('toc', (k = 1) => { const s = caixa('perto'); if (!s) return false; solta(s, ['toc1', 'toc2'], .24 * k, rnd(.9, 1.12)); return true; });
troca('pof', () => { const s = caixa('perto'); if (!s) return false; solta(s, ['pof1', 'pof2'], .26, rnd(.9, 1.08)); return true; });
troca('vira', () => { const s = caixa('perto'); if (!s) return false; solta(s, ['pag1', 'pag2'], .28, rnd(.9, 1.1)); return true; });
// o espirro do Barão: cada um é de um jeito
troca('atchim', () => { const s = caixa('perto'); if (!s) return false; solta(s, serie('esp', 5), .40, rnd(.82, 1.02)); return true; });
// bi-bi: o carro pequeno tem a buzina fina, o grande tem a grossa
const BUZ = { moto: 1.26, kart: 1.2, buggy: 1.1, jetski: 1.16, onibus: .76, caminhao: .74, trem: .55, carro: 1 }; let b0 = 0;
troca('bibi', k => { const s = caixa('perto'); if (!s) return false; if (k === 'bike' || k === 'patinete') { for (const t of [0, .17]) solta(s, 'trim', .22, 1.12, 0, t, 0, rua); return true; } const n = (b0 ^= 1) ? 'bib1' : 'bib2', r = (BUZ[k] || rnd(.92, 1.1)), d = (n === 'bib1' ? .36 : .46) / r; solta(s, n, .28, r, 0, 0, 0, rua); solta(s, n, .28, r, 0, d * .92, 0, rua); return true; });
troca('ronco', (k = 1) => { const s = caixa('susto'); if (!s) return false; solta(s, ['ron1', 'ron2'], .27 * k, rnd(.62, .74)); return true; });
troca('range', (k = 1) => { const s = caixa('susto'); if (!s) return false; solta(s, ['ran1', 'ran2'], .18 * k, rnd(.86, 1.05)); return true; });
troca('risada', (k = 1) => { const s = caixa('susto'); if (!s) return false; solta(s, ['ris1', 'ris2'], .25 * k, rnd(.96, 1.1)); return true; });
troca('uivo', (k = 1) => { const s = caixa('susto'); if (!s) return false; solta(s, 'uivo', .34 * k, rnd(.42, .54), rnd(-.6, .6), 0, 2600); return true; });
troca('fogo', () => { const s = caixa('festa'); if (!s) return false; solta(s, ['fog1', 'fog2', 'fog3'], .27, rnd(.86, 1.1), rnd(-.35, .35), .06); return true; });
// trovão do céu: perto é um estouro que rola; longe, só o ronco grave. (sfx.trovao continua sendo o estrondo de porta e pedra)
sfx.raio = (forte, k = 1) => { const s = caixa('susto'); if (!s) { sfx.trovao((forte ? 1 : .35) * k); return; } const p = rnd(-.5, .5); if (forte) solta(s, ['tro1', 'tro2', 'tro3'], .30 * k, rnd(.84, 1.02), p); else solta(s, ['lon1', 'lon2'], .20 * k, rnd(.8, 1), p); };
sfx.arroto = (k = 1) => { sfx.trovao(.5 * k); const s = caixa('susto'); if (s) solta(s, ['arr1', 'arr2'], .42 * k, rnd(.48, .58)); };
// cachorro: late uma ou duas vezes, mais baixo quanto mais longe
sfx.latido = (d = 5, p = 0) => { const s = caixa('natureza'); if (s) solta(s, ['cao1', 'cao2', 'cao3'], .20 / (1 + (d / 9) ** 2), rnd(.94, 1.08), p, 0, d > 20 ? 1800 : 0); };
// ronronar: o motorzinho do gato, puxando e soltando o ar
let rr = null, rrAc = null, rrT = 0; sfx.ronron = () => {
  const r = raiz(); if (!r || r.ac.currentTime < rrT) return; const A = r.ac; rrT = A.currentTime + 1.5; if (rrAc !== A) { rrAc = A; const SR = 16000, N = SR * 2, d = (rr = A.createBuffer(1, N, SR)).getChannelData(0); let t = 0; while (t < N) { const f = t / N, ar = Math.sin(Math.PI * (f * 2 % 1)) ** .6 * (f < .5 ? 1 : .72), a = ar * rnd(.7, 1.15); let u = 0, w = 0; for (let j = 0; j < 520 && t + j < N; j++) { const x = Math.random() * 2 - 1; u += (x - u) * .34; w += (u - w) * .07; d[Math.floor(t) + j] += (u - w) * a * Math.exp(-j / 95); } t += SR / (f < .5 ? 25.5 : 23) * rnd(.94, 1.06); } }
  const s = A.createBufferSource(), g = A.createGain(); s.buffer = rr; s.playbackRate.value = rnd(.94, 1.08); g.gain.value = .30; s.connect(g); g.connect(r.fx); s.start();
};
// ---------- a natureza em volta: passarinho de dia, grilo de noite, sapo na lagoa, galo cedinho. Sempre ao longe, nunca sem parar ----------
const VERDE = /Floresta|Parque|Bosque|Lago|Pedra|Pontal|Pantanal|Serra|Arcos|Irmiaus|Recreio|Ilha|Rocinha/, PAS = serie('pas', 6), LAGOAS = [[-142, -8, 42], [-150, -210, 26]];
let pia = 4, late = 40, galo = -1, N = null, ng = 0, ns = 0, mira = 0, alvo = 1, olha = 0, verde = 0, lago = 0;
sfx.natureza = (dt, chuva, noite) => {
  const p = pl.p, s = !G.noReino && caixa('natureza'); if (G.noReino) { if (N) { N.g1.toca(0, .4); N.g2.toca(0, .4); N.sapo.toca(0, .4); } return true; } if (!s) return false; if (noite < 0) { if (N) { N.g1.toca(0, .3); N.g2.toca(0, .3); N.sapo.toca(0, .3); } return true; }
  if (!N || N.ac !== ac) N = { ac, g1: new Faixa(ac, s.grilo1, -.45, sai, [.94, 1.02]), g2: new Faixa(ac, s.grilo2, .5, sai, [.92, 1.04]), sapo: new Faixa(ac, s.sapo, .1, sai, [.9, 1.05]) };
  if ((olha -= dt) < 0) { olha = 1.2; verde = VERDE.test(regionAt(p.x, p.z)) ? 1 : 0; lago = 0; for (const [x, z, r] of LAGOAS) lago = Math.max(lago, clamp(1 - (Math.hypot(p.x - x, p.z - z) - r) / 34, 0, 1)); } const alto = clamp(1 - Math.max(0, p.y - 12) / 70, .12, 1), seco = clamp(1 - chuva * 2.5, 0, 1);
  // de noite os grilos vêm e vão: às vezes um, às vezes dois, às vezes silêncio
  if ((mira -= dt) < 0) { mira = rnd(5, 12); alvo = Math.random() < .28 ? 0 : rnd(.35, 1); } const g = noite > .55 ? alvo * (verde ? 1 : .55) * alto * seco : 0; ng = damp(ng, g, .5, dt); N.g1.toca(.050 * ng, .5); N.g2.toca(.030 * Math.max(0, ng - .45) * 1.8, .5); ns = damp(ns, lago * (noite > .5 ? 1 : chuva > .05 && chuva < .5 ? .5 : 0) * clamp(alvo + .25, .2, 1), .5, dt); N.sapo.toca(.10 * ns, .5);
  // de dia os passarinhos conversam, um de cada lado
  if ((pia -= dt) < 0) { pia = verde ? rnd(2.5, 8) : rnd(5, 15); if (noite < .45 && chuva < .2 && p.y < 95) { const l = rnd(-.85, .85), v = rnd(.05, .15) * (verde ? 1 : .7); solta(s, PAS, v, rnd(.92, 1.08), l, 0, v < .08 ? 5000 : 0); if (Math.random() < .3) solta(s, PAS, v * .6, rnd(.95, 1.1), -l, rnd(.7, 1.6), 5000); } }
  if (sky.hour > 5 && sky.hour < 6.8 && galo !== sky.day && Math.random() < dt * .12) { galo = sky.day; solta(s, ['galo1', 'galo2'], .075, rnd(.94, 1.04), rnd(-.7, .7), 0, 3200); }
  if ((late -= dt) < 0) { late = rnd(70, 170); if (!verde && chuva < .2 && p.y < 30) sfx.latido(rnd(26, 40), rnd(-.8, .8)); } return true;
};
export const aquece = chuva => { caixa('perto'); if (chuva > .02) caixa('susto'); };
