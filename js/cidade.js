// A cidade que cresceu: avenidas, túnel, metrô, o Centro com estádio, porto e roda-gigante, e o lado novo de Niterói.
import { T, Geo, WORLD, THIN, damp, lerp, seeded } from './ink.js';
import { manto, via, H, CITY, PAV, AV, VIAS, ASFALTO, BLOCOS, MOEDAS, SEMA, chunk, boxS, cylS, caixaS, escorregador, tree, lamp, umbrella, building, roofs, placa, root } from './world.js';
import { G, store } from './state.js';
import { pow, confetti, CONF } from './fx.js';
import { pl, setPos } from './player.js';
import { offer } from './life.js';
import { balanco } from './balanco.js';
import { conduz, stopDrive } from './games.js';
import { addFish } from './cats.js';
import { open as folha, el, mk } from './ui.js';
const R = seeded(909), pk = a => a[Math.floor(R() * a.length)], ASF = '#6b6e80', FX = { sl: 1, fx: [6] };
const PAL = ['#f3c9a0', '#cfe0ea', '#f1a896', '#efe6d2', '#b9d6c2', '#f2cf7d', '#cdbbe6', '#a4c9e4', '#f7dcc0', '#e79fb8'];
const moeda = (x, z) => MOEDAS.push([x, Math.max(H(x, z), CITY) + .9, z]);

// ---------- ruas ----------
export function rua(P, w, faixa = 1) { // pontos ligados por asfalto, com a faixa amarela no meio
  ASFALTO.push([P, w]);
  for (let i = 1; i < P.length; i++) {
    const [a, b] = P[i - 1], [c, d] = P[i], L = Math.hypot(c - a, d - b), n = Math.ceil(L / 30), ry = Math.atan2(c - a, d - b); chunk(a, b).cyl(a, CITY + .012, b, w / 2, .03, ASF, { ...FX, seg: 18 });
    for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a + (c - a) * t, z = b + (d - b) * t; chunk(x, z).box(x, CITY + .012, z, w, .03, L / n + .1, ASF, { ...FX, ry }); }
    if (faixa) for (let s = 3; s < L - 1; s += 6) { const x = a + (c - a) * s / L, z = b + (d - b) * s / L; chunk(x, z).box(x, CITY + .035, z, .22, .02, 2.4, '#ffe27a', { sl: 1, ry }); }
  }
}
export function asfalto(x, z, w, d, y = .02) { ASFALTO.push([x, z, w, d]); chunk(x, z).quad(x, CITY + y, z, w, d, ASF, { fx: [6] }); }
// poste na calçada e braço por cima da pista: as luzes olham para quem vem. e: 0 para a rua norte-sul, 1 para a leste-oeste
function semaforo(x, z, ry, e, L) {
  const g = chunk(x, z), luzes = (a, b, c, k) => { g.box(a, b, c, .56 * k, 1.5 * k, .3 * k, '#2b2a38'); g.box(a, b, c - .13 * k, .84 * k, 1.78 * k, .06, '#ffd447'); g.box(a, b, c - .19 * k, .7 * k, 1.64 * k, .08, '#3a3950'); ['#ff3b3b', '#ffc928', '#35e06a'].forEach((q, i) => { const h = b + (.46 - i * .46) * k; g.cyl(a, h, c + .17 * k, .175 * k, .08 * k, q, { rx: Math.PI / 2, seg: 10, sl: 1, fx: [17, i, e] }); g.box(a, h + .19 * k, c + .27 * k, .4 * k, .05, .26 * k, '#2b2a38', { rx: .16 }); }); };
  g.at(x, PAV, z, ry); g.cyl(0, .2, 0, .2, .4, '#2b2a38', { seg: 6 }); g.cyl(0, 2.6, 0, .11, 5.2, '#4a546b', { seg: 6 }); g.bar([0, 5, 0], [-L - .3, 5.3, 0], .085, '#4a546b', { seg: 5 }); g.bar([0, 4.1, 0], [-1.3, 5.12, 0], .05, '#4a546b', { seg: 4 }); g.sph(0, 5.25, 0, .16, .16, .16, '#ffd447', { seg: 6 }); g.cyl(-L, 5.1, 0, .05, .5, '#4a546b', { seg: 5 }); luzes(-L, 4.15, .05, 1); luzes(0, 2.5, .24, .72); g.off(); cylS(x, z, .2, PAV, PAV + 4.6);
}
// cruzamento com faixas e quatro semáforos; SEMA conta para os carros onde parar
export function cruzamento(x, z, h, L) { const k = h + (h > 7 ? .2 : -.4); faixas(x, z, h, h); semaforo(x - k, z + k, Math.PI, 0, L); semaforo(x + k, z - k, 0, 0, L); semaforo(x + k + 1.5, z + k, -Math.PI / 2, 1, L); semaforo(x - k - 1.5, z - k, Math.PI / 2, 1, L); SEMA.push([x, z, h + 1.4]); }
export function parada(x, z, ry) { const g = chunk(x, z), y = PAV; g.at(x, y, z, ry); g.box(0, 2.6, 0, 4, .16, 1.6, '#2d7fc4'); g.box(0, 1.4, -.7, 3.8, 2, .1, '#bfe9f5', { fx: [4] }); for (const s of [-1.8, 1.8]) g.cyl(s, 1.3, .5, .06, 2.6, '#fff', { seg: 6 }); g.box(0, .5, -.35, 3, .12, .5, '#d98b4a'); g.cyl(2.6, 1.5, .5, .06, 3, '#fff', { seg: 6 }); g.sph(2.6, 3.1, .5, .42, .42, .08, '#ffd447', { seg: 14 }); g.box(2.6, 3.1, .58, .42, .24, .06, '#2d7fc4'); g.off(); boxS(x, z, 4, 1.4, y + 2.4, y + 2.7, { ry, bounce: 15 }); caixaS(x, z, ry, 0, -.7, 3.8, .16, y, y + 2.4, { vaza: 1 }); caixaS(x, z, ry, 0, -.35, 3, .5, y, y + .56); }
export const faixas = (x, z, hx, hz) => { for (let k = -4; k <= 4; k++) { for (const s of [-1, 1]) { chunk(x, z).quad(x + k * 1.35, CITY + .05, z + s * hz, .7, 2.4, '#f7f4ea'); chunk(x, z).quad(x + s * hx, CITY + .05, z + k * 1.35, 2.4, .7, '#f7f4ea'); } } };
export function calcada(cx, cz, c = '#ddd8d2') { BLOCOS.push([cx, cz]); chunk(cx, cz).bot(cx, .6, cz, 32, PAV - .6, 32, c, { fx: [10] }); boxS(cx, cz, 32, 32, 0, PAV); for (const [a, b] of [[-15, -15], [15, 15]]) lamp(cx + a, cz + b, PAV); }
export function quadra(cx, cz, lo, hi) {
  calcada(cx, cz); const h = (a, b) => Math.round((a + R() * (b - a)) / 3.1) * 3.1, B = (x, z, w, d, hh, f) => roofs.push(building(cx + x, cz + z, w, d, hh, pk(PAL), f)), t = Math.floor(R() * 4), S = 0, N = Math.PI, O = -Math.PI / 2, L = Math.PI / 2;
  if (t === 0) { B(-7.5, 7.5, 13, 13, h(lo, hi), S); B(8, 8, 11, 12, h(lo * .7, hi * .7), L); B(0, -8.5, 27, 10, h(lo * .5, hi * .6), N); } else if (t === 1) { B(-8.5, 0, 11, 26, h(lo * .7, hi * .8), O); B(7, 7.5, 14, 12, h(lo, hi), S); B(7, -8.5, 14, 10, h(lo * .5, hi * .5), N); }
  else if (t === 2) { B(0, 0, 18, 18, h(hi * .8, hi * 1.15), S); } else { B(-8, -8, 12, 12, h(lo, hi), N); B(8, -8, 12, 12, h(lo * .6, hi * .8), L); B(-8, 8, 12, 12, h(lo * .5, hi * .7), O); B(8, 8, 12, 12, h(lo, hi), S); }
  for (let k = 0; k < 3; k++) tree(cx + pk([-15.2, 15.2]), cz - 11 + R() * 22, .72);
}
export function banco(x, z, ry, y = PAV) { const g = chunk(x, z); g.at(x, y, z, ry); g.box(0, .5, 0, 2.2, .12, .6, '#d98b4a'); g.box(0, 1, -.3, 2.2, .5, .1, '#d98b4a'); for (const s of [-.8, .8]) g.box(s, .25, 0, .12, .5, .5, '#3b4457'); g.off(); boxS(x, z, 2.2, .7, y, y + .55, { ry }); }

// ---------- metrô ----------
export const METRO = [['Praça dos Miados', 27, -13, .785], ['Praia', -6, 84.6, Math.PI], ['Lagoa', -101.6, 9, Math.PI / 2], ['Centro', 112, -322, -.785], ['Miaucanã', -12.5, -416, Math.PI / 2], ['Aeroporto', 258.5, -281.4, Math.PI], ['Barcas', 187, 23.8, Math.PI], ['Arcos', 27.6, -101, Math.PI]];
const boca = ([, x, z, ry], r = 3.4) => [x + Math.sin(ry) * r, z + Math.cos(ry) * r];
export function metro(m) { const [, x, z, ry] = m, y = Math.max(H(x, z), BLOCOS.some(b => Math.abs(b[0] - x) < 16 && Math.abs(b[1] - z) < 16) || m[0] === 'Aeroporto' ? PAV : 0), g = chunk(x, z); m[4] = y; g.at(x, y, z, ry); g.box(0, .03, 0, 3, .06, 4, '#2b2440'); for (let i = 0; i < 5; i++) g.box(0, .3 - i * .05, 1.5 - i * .75, 2.5, .1, .7, i % 2 ? '#8f8aa8' : '#a9a4c0'); for (const s of [-1, 1]) g.bot(s * 1.6, 0, 0, .3, 1.15, 4.2, '#f3ead6'); g.bot(0, 0, -2, 3.5, 2.7, .3, '#f3ead6'); g.box(0, 1.3, -1.82, 2.4, 2, .1, '#2b2440'); g.box(0, 2.8, -.2, 3.9, .2, 4.4, '#7a55c7', { rx: .1 }); for (const s of [-1, 1]) caixaS(x, z, ry, s * 1.6, 0, .3, 4.2, y, y + 1.15, { vaza: 1 }); caixaS(x, z, ry, 0, -2, 3.5, .3, y, y + 2.7); caixaS(x, z, ry, 0, -.2, 3.9, 4.4, y + 2.6, y + 2.95); for (const s of [-1.6, 1.6]) g.cyl(s, 1.6, 1.8, .07, 2.7, '#fff', { seg: 6 }); g.cyl(2.5, 1.9, 1.9, .1, 3.8, '#3b4457', { seg: 6 }); g.sph(2.5, 4.1, 1.9, .75, .75, .2, '#7a55c7', { seg: 16, fx: [4] }); for (const [a, b] of [[[-.38, -.3], [-.3, .32]], [[-.3, .32], [0, -.1]], [[0, -.1], [.3, .32]], [[.3, .32], [.38, -.3]]]) for (const s of [-1, 1]) g.bar([2.5 + a[0] * s, 4.1 + a[1], 1.9 + s * .22], [2.5 + b[0] * s, 4.1 + b[1], 1.9 + s * .22], .07, '#fff', { seg: 5 }); g.off(); boxS(x, z, 3.5, 4.2, y - 1, y + 1.15, { ry }); boxS(x, z, 3.9, 4.4, y + 2.6, y + 2.95, { ry }); placa('METRÔ DO MIAU', x + Math.sin(ry) * 2.05, y + 3.3, z + Math.cos(ry) * 2.05, ry, 3.6); }
function viaja(de) {
  const L = el('div', 'linha'); let f; METRO.forEach(m => { const aqui = m === de, b = mk('button', aqui ? 'on' : '', '<s></s>', () => { if (aqui) return; f(); G.sfx.apito(); G.ui.pageTurn(() => { const [x, z] = boca(m); setPos(x, m[4] + .1, z, m[3]); pl.on = true; G.ui.banner(m[0], 'Próxima estação', 'Cuidado com o vão entre o trem e a calçada!'); }); G.did('passeio'); G.marca('carona', 'metro'); store(); }); b.append(el('span', '', m[0]), el('em', '', aqui ? 'Você está aqui' : 'Ir')); L.append(b); });
  f = folha('desejo metro', [el('h2', '', 'Metrô do Miau'), el('p', 'dica', 'Para onde vamos?'), L]);
}

// ---------- túnel no meio do morro ----------
function tunel() {
  const x = AV, z0 = -195, z1 = -267, zm = (z0 + z1) / 2, D = z0 - z1, y = CITY;
  for (let z = z1; z < z0; z += 12) { const g = chunk(x, z + 6); for (const s of [-1, 1]) { g.bot(x + s * 6.5, y - .4, z + 6, .8, 7, 12, '#f1e4cb'); g.box(x + s * 6.06, y + 1.1, z + 6, .08, 1.3, 12, '#e88a5a'); g.box(x + s * 4.1, y + 6.16, z + 6, .5, .12, 5, '#fff1c4', { fx: [13] }); } g.box(x, y + 6.6, z + 6, 13.8, .6, 12, '#d8ccb4'); g.quad(x, y + .024, z + 6, 12.8, 12, ASF, { fx: [6] }); }
  for (const s of [-1, 1]) boxS(x + s * 6.6, zm, 1, D, 0, y + 6.4); boxS(x, zm, 13.4, D, y + 6.2, y + 13.4);
  // a grama por cima emenda no morro dos dois lados: ninguém cai no vão entre o teto e a encosta
  const teto = (a, b) => { const d = Math.abs(a - x), k = Math.max(0, Math.min(1, (d - 7.4) / 6.2)), t = Math.max(0, Math.min(1, (b - z1) / D)), e = Math.sign(a - x) * 13.8; return lerp(y + 12.15 + 1.5 * Math.sin(t * Math.PI), H(x + e, b) + .04, k * k * (3 - 2 * k)); };
  const [m0, m1] = manto(x - 13.6, x + 13.6, z1 + .4, z0 - .4, teto, 18, 26, '#58ad58'); boxS(x, zm, 27.2, D - .8, Math.min(m0, y + 6.4), m1, { tp: teto });
  for (let i = 0; i < 9; i++) { const a = x - 5 + (i % 3) * 5, b = z1 + 10 + i * 6.4; chunk(a, b).sph(a, teto(a, b) - .2, b, 2 + R(), 1.7, 2 + R(), pk(['#3fae5d', '#2f9a55', '#5cbd52']), { seg: 9, fx: [12, .02] }); }
  for (const [z, s] of [[z0, 1], [z1, -1]]) { // a boca do túnel é a boca do gato
    const g = chunk(x, z), c = '#f0a35a', d = '#fff0d6'; g.at(x, y, z, s > 0 ? 0 : Math.PI); for (const q of [-1, 1]) { g.bot(q * 9.9, -1, 0, 7.4, 13, 2.2, c); g.cone(q * 9.4, 14.6, 0, 3.6, 5.6, c, { seg: 5, rz: -q * .2 }); g.cone(q * 9.3, 14.2, 1.1, 2, 3.6, '#ffc9a8', { seg: 5, rz: -q * .2 }); g.sph(q * 4.7, 9.4, 1.2, 1.35, 1.6, .4, '#fffdf2', { seg: 16, fx: [4] }); g.sph(q * 4.5, 9.3, 1.55, .62, 1.15, .2, '#2c2233', { seg: 12 }); for (let k = -1; k <= 1; k++) g.box(q * 9.8, 6 + k * 1.1, 1.2, 5, .16, .12, '#4a2d3c', { rz: q * k * .16 }); g.box(q * 6.15, 3.1, .3, .5, 6.6, 2.4, d); }
    g.box(0, 9.3, 0, 12.6, 5.8, 2.2, c); g.box(0, 6.5, .3, 12.8, .6, 2.4, d); g.sph(0, 7.7, 1.2, .8, .5, .4, '#e8436d', { seg: 12 }); g.off(); for (const q of [-1, 1]) boxS(x + q * 9.9, z, 7.4, 2.2, 0, y + 12); boxS(x, z, 12.6, 2.2, y + 6.2, y + 12.2); placa('TÚNEL DO GATÃO', x, y + 11.7, z + s * 1.2, s > 0 ? 0 : Math.PI, 8.6);
  }
}

// ---------- praça do relógio ----------
function relogio(cx, cz) {
  calcada(cx, cz, '#f0d9b8'); const g = chunk(cx, cz), y = PAV, c = '#f6ecd6', d = '#e07a5f'; g.bot(cx, y, cz, 7, 1, 7, '#e3d2b2'); g.bot(cx, y + 1, cz, 5, 17, 5, c, { win: [1, 1.7, 3.4, 6] }); g.bot(cx, y + 18, cz, 6, .7, 6, d); g.bot(cx, y + 18.7, cz, 5.2, 5, 5.2, c); g.bot(cx, y + 23.7, cz, 6, .6, 6, d); g.cone(cx, y + 26.6, cz, 4.2, 5, d, { seg: 4, ry: .785 }); g.sph(cx, y + 29.6, cz, .6, .55, .6, '#ffcf4a'); for (const s of [-1, 1]) g.cone(cx + s * .34, y + 30.2, cz, .2, .45, '#ffcf4a', { seg: 4 });
  for (let i = 0; i < 4; i++) { const a = i * 1.5708; g.at(cx, y + 21.2, cz, a); g.cyl(0, 0, 2.65, 2.1, .2, '#fffdf2', { rx: Math.PI / 2, seg: 26, fx: [4] }); g.tor(0, 0, 2.72, 2.1, .16, '#ffcf4a', { seg: 26 }); g.box(.35, .5, 2.85, .16, 1.3, .08, '#17121f', { rz: -.6 }); g.box(-.5, .1, 2.85, .13, 1.5, .08, '#17121f', { rz: 1.4 }); for (let k = 0; k < 12; k += 3) g.sph(Math.sin(k * .5236) * 1.7, Math.cos(k * .5236) * 1.7, 2.8, .13, .13, .06, '#17121f', { seg: 6 }); g.off(); }
  boxS(cx, cz, 7, 7, 0, y + 1); boxS(cx, cz, 5, 5, y, y + 24.3); for (let i = 0; i < 4; i++) { const a = i * 1.5708; banco(cx + Math.sin(a) * 9, cz + Math.cos(a) * 9, a + Math.PI); } for (const [a, b] of [[-12, -12], [12, -12], [-12, 12]]) tree(cx + a, cz + b, 1.05); placa('CENTRO', cx, y + 15, cz + 2.55, 0, 4.4); placa('CENTRO', cx, y + 15, cz - 2.55, Math.PI, 4.4);
}

// ---------- parquinho de pular ----------
function parquinho(cx, cz) {
  calcada(cx, cz, '#e9dcc4'); const g = chunk(cx, cz), y = PAV; g.quad(cx, y + .02, cz, 28, 28, '#7ecb66', { fx: [5] });
  [[-8, -7, 2.6, 15, '#ff5d9d'], [-2, -9.4, 2.1, 18, '#ffd447'], [4, -7.6, 2.4, 21, '#49c6e5'], [9.6, -3, 2, 24, '#b06bea']].forEach(([a, b, r, v, c]) => { g.tor(cx + a, y + .62, cz + b, r, .24, c, { rx: Math.PI / 2, seg: 24 }); g.cyl(cx + a, y + .6, cz + b, r - .1, .08, '#3a3142', { seg: 22 }); for (let i = 0; i < 5; i++) g.cyl(cx + a + Math.sin(i * 1.257) * r, y + .3, cz + b + Math.cos(i * 1.257) * r, .09, .6, '#8a94b8', { seg: 5 }); cylS(cx + a, cz + b, r, y - 1, y + .7, { bounce: v }); });
  escorregador(cx - 6, cz + 5, y, Math.PI / 2, 3.4, { q: 1.5, extra(g, h, q) { // a casinha de gato fica em cima da torre; o rosto olha para a entrada
    const K = '#ffb347', D = '#e8923a'; for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(a * (q - .12), h + 1.35, b * (q - .12), .1, 2.7, '#fffaf0', { seg: 7 }); g.box(0, h + 2.75, 0, q * 2 + .3, .2, q * 2 + .3, '#ff7a5c');
    const m = (a, b, c, ...r) => [-c, b, a, ...r], Y = h + 4; g.sph(0, Y, 0, 1.6, 1.35, 1.75, K, { seg: 20 }); for (const s of [-1, 1]) { g.cone(...m(s * 1.02, Y + 1.35, 0), .62, 1.25, K, { seg: 5, rx: s * .3 }); g.cone(...m(s * 1, Y + 1.3, .2), .36, .8, '#ffb3c8', { seg: 5, rx: s * .3 }); g.sph(...m(s * .62, Y + .18, 1.42), .13, .36, .27, '#17121f', { seg: 12 }); g.sph(...m(s * .54, Y + .32, 1.55), .05, .12, .1, '#fff', { seg: 8 }); g.sph(...m(s * .3, Y - .42, 1.44), .26, .27, .36, '#fff6e2', { seg: 12 }); for (const k of [-1, 0, 1]) g.bar(m(s * .62, Y - .38 + k * .1, 1.52), m(s * 1.75, Y - .3 + k * .32, 1.3), .035, '#17121f', { seg: 4 }); g.box(...m(s * 1.42, Y + .1, .55), .9, .13, .3, D, { rx: s * .15 }); }
    g.sph(...m(0, Y - .2, 1.68), .12, .12, .17, '#e8436d', { seg: 9 }); for (const k of [-1, 0, 1]) g.box(...m(k * .36, Y + 1.02 - Math.abs(k) * .08, .95), .5, .3, .13, D, { rz: .7 });
  } }); cylS(cx - 6, cz + 5, 1.5, y + 6.1, y + 8.7);
  balanco(cx + 7, cz + 8, y, 0, { chao: '#e2c08c' });
  for (const [a, b] of [[-13, 13], [13, 13], [-13, -13], [13, -13]]) tree(cx + a, cz + b, .9); banco(cx, cz + 12.6, Math.PI); placa('PARQUINHO DAS MOLAS', cx, y + 3.4, cz + 15.6, 0, 6); for (const s of [-2.8, 2.8]) g.cyl(cx + s, y + 1.7, cz + 15.6, .1, 3.4, '#8a5a3a', { seg: 6 }); for (let i = 0; i < 6; i++) moeda(cx - 10 + i * 4, cz);
}

// ---------- estádio ----------
const EST = { x: -58, z: -446 }; let bola;
function estadio() {
  const { x, z } = EST, y = PAV, n = 32; for (const a of [-19.5, 19.5]) for (const b of [-19.5, 19.5]) chunk(x + a, z + b).bot(x + a, .6, z + b, 39, PAV - .6, 39, '#ddd8d2', { fx: [10] }); boxS(x, z, 78, 78, 0, PAV); BLOCOS.push([x - 23, z + 23, 1], [x + 23, z - 23, 1]); // 1: arquibancada no caminho, sem pedestres
  for (let i = 0; i < 6; i++) chunk(x, z).quad(x - 15 + i * 6, y + .03, z, 6, 24, i % 2 ? '#66bf5a' : '#58ae50', { fx: [5] }); { const g = chunk(x, z), L = (a, b, w, d) => g.quad(x + a, y + .05, z + b, w, d, '#fff'); L(0, 0, .22, 24); for (const s of [-1, 1]) { L(0, s * 11.9, 36, .22); L(s * 17.9, 0, .22, 24); L(s * 14, 0, .2, 10); L(s * 16, 5, 4, .2); L(s * 16, -5, 4, .2); } g.tor(x, y + .05, z, 3.4, .1, '#fff', { rx: Math.PI / 2, seg: 28 }); }
  for (const s of [-1, 1]) { const g = chunk(x, z), a = x + s * 18.2; for (const q of [-2.8, 2.8]) g.cyl(a, y + 1.3, z + q, .11, 2.6, '#fff', { seg: 7 }); g.bar([a, y + 2.6, z - 2.8], [a, y + 2.6, z + 2.8], .11, '#fff'); for (let i = 0; i <= 7; i++) g.bar([a, y + 2.6, z - 2.8 + i * .8], [a + s * 1.6, y, z - 2.8 + i * .8], .025, '#fff', { seg: 4 }); for (let i = 1; i < 4; i++) g.bar([a + s * .4 * i, y + 2.6 - i * .65, z - 2.8], [a + s * .4 * i, y + 2.6 - i * .65, z + 2.8], .025, '#fff', { seg: 4 }); boxS(a + s * 1.5, z, .4, 5.6, y, y + 1.8); }
  const cs = ['#ffd447', '#2d7fc4', '#ff7a5c', '#43b86a']; for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * 6.2832, porta = i % 8 === 0 || i % 8 === 7; for (let k = 0; k < 4; k++) { if (porta && k < 3) continue; const rx = 24 + k * 3.1, rz = 18.5 + k * 3.1, px = x + Math.sin(a) * rx, pz = z + Math.cos(a) * rz, L = Math.hypot(Math.cos(a) * rx, Math.sin(a) * rz) * 6.2832 / n + .5, ry = Math.atan2(Math.sin(a) * rz, Math.cos(a) * rx), h = 1.3 * (k + 1), g = chunk(px, pz), alto = porta ? 4.2 : 0; g.bot(px, y + alto, pz, L, h - alto, 3.2, cs[(Math.floor(i / 8) + k) % 4], { ry }); g.box(px + Math.sin(ry) * -.4, y + h + .16, pz + Math.cos(ry) * -.4, L * .96, .32, .7, '#fff', { ry }); boxS(px, pz, L, 3.2, y + alto - (alto ? 0 : 1), y + h, { ry });
      if (!porta && R() < .7) { const t = (R() - .5) * L * .6, fx = px + Math.cos(ry) * t, fz = pz - Math.sin(ry) * t, c = pk(['#f0a860', '#fffaf0', '#8fa4d8', '#33303f', '#ff9cc4', '#a8afbf']); g.sph(fx, y + h + .62, fz, .42, .38, .38, c, { seg: 8 }); for (const s of [-1, 1]) g.cone(fx + Math.cos(ry) * s * .24, y + h + 1.02, fz - Math.sin(ry) * s * .24, .13, .28, c, { seg: 4 }); g.sph(fx, y + h + .2, fz, .34, .36, .3, pk(CONF), { seg: 7 }); } }
    { const rx = 36, rz = 30.4, px = x + Math.sin(a) * rx, pz = z + Math.cos(a) * rz, L = Math.hypot(Math.cos(a) * rx, Math.sin(a) * rz) * 6.2832 / n + .3, ry = Math.atan2(Math.sin(a) * rz, Math.cos(a) * rx), g = chunk(px, pz); g.bot(px, y + (porta ? 4.4 : 0), pz, L, porta ? 5 : 9.4, .7, i % 2 ? '#f6f1e6' : '#e6eef6', { ry }); boxS(px, pz, L, .7, porta ? y + 4.4 : 0, y + 9.4, { ry }); const q = .87; g.box(x + Math.sin(a) * rx * q, y + 10.2, z + Math.cos(a) * rz * q, L * .98, .3, 9, '#fffaf0', { ry, rx: .1 }); if (i % 2) g.cyl(px + Math.sin(ry) * .6, y + 5, pz + Math.cos(ry) * .6, .3, 10, '#2d7fc4', { seg: 7 }); }
  }
  for (const [a, b] of [[-29, -24], [29, -24], [29, 24], [-29, 24]]) { const g = chunk(x + a, z + b), h = 17; g.cyl(x + a, y + h / 2, z + b, .35, h, '#8a94b8', { seg: 7, top: .6 }); g.box(x + a * .97, y + h, z + b * .97, 4, 2, .5, '#3b4457', { ry: Math.atan2(-a, -b) }); for (let i = 0; i < 6; i++) { const r = Math.atan2(-a, -b), u = (i % 3 - 1) * 1.2, v = i < 3 ? .5 : -.5; g.sph(x + a * .97 + Math.cos(r) * u + Math.sin(r) * .3, y + h + v, z + b * .97 - Math.sin(r) * u + Math.cos(r) * .3, .4, .4, .2, '#fff6c9', { seg: 8, fx: [4] }); } }
  for (const [a, b, r] of [[36.6, 0, Math.PI / 2], [-36.6, 0, -Math.PI / 2], [0, 31, 0], [0, -31, Math.PI]]) placa('MIAUCANÃ', x + a, y + 7.4, z + b, r, 8);
  const g = new Geo(); g.sph(0, 0, 0, .34, .34, .34, '#fff', { seg: 14 }); for (let i = 0; i < 8; i++) { const k = i * 2.4, v = 1 - i / 3.5; g.sph(Math.sin(k) * Math.sqrt(Math.max(0, 1 - v * v)) * .28, v * .28, Math.cos(k) * Math.sqrt(Math.max(0, 1 - v * v)) * .28, .1, .1, .1, '#2b2a38', { seg: 6 }); } bola = { m: g.mesh(), x, z, vx: 0, vz: 0, y: 0, vy: 0, t: 0 }; root.add(bola.m);
}
function chuta(dt) { // empurra a bola; dentro do gol vale peixinho
  const b = bola, p = pl.p, d = Math.hypot(p.x - EST.x, p.z - EST.z); b.m.visible = d < 90; if (d > 60) return; const dx = b.x - p.x, dz = b.z - p.z, r = Math.hypot(dx, dz) || .1;
  if (r < (pl.veh ? 1.5 : .85) && Math.abs(p.y - PAV - b.y) < 1.2 && G.mode === 'jogo') { const f = 5 + (pl.speed || 0) * 1.35; b.vx = dx / r * f; b.vz = dz / r * f; b.vy = 1.5 + (pl.speed || 0) * .35; G.sfx.surdo(); }
  b.x += b.vx * dt; b.z += b.vz * dt; b.vx = damp(b.vx, 0, .8, dt); b.vz = damp(b.vz, 0, .8, dt); b.y += b.vy * dt; b.vy -= 16 * dt; if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) > 1.5 ? -b.vy * .55 : 0; } const ax = b.x - EST.x, az = b.z - EST.z; b.t -= dt;
  if (Math.abs(ax) > 18.4 && Math.abs(az) < 2.8 && b.y < 2.5 && b.t < 0) { b.t = 2.4; pow('GOOOL!', b.m.position, { dy: 2, s: 66 }); confetti(b.m.position, 60); G.sfx.vence(); addFish(5); G.conta('gols'); b.vx *= .1; b.vz *= .1; setTimeout(() => { b.x = EST.x; b.z = EST.z; b.vx = b.vz = b.vy = 0; b.y = 3; }, 1700); }
  if (Math.abs(ax) > 20) { b.x = EST.x + Math.sign(ax) * 20; b.vx *= -.6; } if (Math.abs(az) > 14.5) { b.z = EST.z + Math.sign(az) * 14.5; b.vz *= -.7; } b.m.position.set(b.x, PAV + .34 + b.y, b.z); b.m.rotation.x += b.vz * dt * 2.6; b.m.rotation.z -= b.vx * dt * 2.6;
}

// ---------- porto e roda-gigante ----------
const RODA = { x: 191, z: -332, y: 18, r: 14.6, n: 10 }; let roda, cab, cabL; const MM = new T.Matrix4();
function porto() {
  for (let i = 0; i < 5; i++) { const z = -320 - i * 40; chunk(190, z).quad(190.5, CITY + .03, z, 26, 40, '#e6dccb', { fx: [10] }); for (let k = 0; k < 4; k++) { const b = z - 15 + k * 10, g = chunk(203, b); g.bot(203.6, 0, b, 1, CITY + .45, 10, k % 2 ? '#c9bda8' : '#d8ccb8'); g.cyl(202.2, CITY + .4, b, .3, .8, '#3b4457', { seg: 8 }); } boxS(203.6, z, 1, 40, 0, CITY + .45); lamp(181, z + 8, CITY); lamp(200.6, z - 10, CITY); if (i) moeda(196, z + 6); }
  for (const z of [-362, -376]) { umbrella(188, z, pk(['#ff5d5d', '#2fb3c9', '#ffb327']), CITY); banco(194, z, -Math.PI / 2, CITY); }
  [[-396, '#ff8a6a', '#ffd447'], [-424, '#49b5c9', '#ff9cc4'], [-452, '#8f7bea', '#7be0b0'], [-480, '#ffc04a', '#5aa9ee']].forEach(([z, c, d], i) => { // armazéns com murais de gato
    const g = chunk(192, z), x = 192, y = CITY; g.bot(x, y, z, 13, 7.6, 23, c); g.cyl(x, y + 7.6, z, 6.7, 23.4, '#f3ead6', { rx: Math.PI / 2, seg: 20, rz2: 2.6 }); boxS(x, z, 13, 23, 0, y + 10.2, { roof: 1, tp: a => y + 7.6 + 2.6 * Math.sqrt(Math.max(0, 1 - ((a - x) / 6.7) ** 2)) }); const m = x - 6.55; g.sph(m, y + 3.4, z, .16, 2.9, 3.4, d, { seg: 20 }); for (const s of [-1, 1]) { g.cone(m, y + 6.2, z + s * 2.2, .95, 2, d, { seg: 4, rz2: .12, rx: s * .22 }); g.sph(m - .1, y + 3.9, z + s * 1.25, .12, .72, .56, '#fffdf2', { seg: 14 }); g.sph(m - .2, y + 3.85, z + s * 1.2, .08, .5, .26, '#17121f', { seg: 10 }); for (let k = -1; k <= 1; k++) g.box(m - .12, y + 2.7 + k * .42, z + s * 3.7, .08, .13, 2.4, '#fff', { rx: s * k * -.15 }); g.sph(m - .02, y + 1.4 + (i % 2) * 4, z + s * 8, .1, 1.3, 1.3, pk(CONF), { seg: 5 }); g.sph(m - .02, y + 5.6 - (i % 2) * 4, z + s * 8.6, .1, 1, 1.5, pk(CONF), { seg: 12 }); } g.sph(m - .16, y + 3, z, .1, .24, .34, '#ff5f93', { seg: 9 }); g.tor(m - .14, y + 2.5, z, .5, .09, '#17121f', { ry: Math.PI / 2, rx: 0, rz: Math.PI, arc: Math.PI, seg: 10 }); });
  placa('PORTO DOS MURAIS', 178.4, CITY + 4.2, -354, -Math.PI / 2, 7); for (const s of [-3.4, 3.4]) chunk(178, -354).cyl(178.5, CITY + 2, -354 + s, .12, 4, '#3b4457', { seg: 6 });
  { // navio de passeio
    const x = 224, z = -422, g = chunk(x, z), w = '#fdfdff'; g.box(x, 2.2, z, 11, 6.4, 52, w); g.box(x, -.4, z, 11.1, 1.6, 52.2, '#2d5fc4'); g.cone(x, 2.2, z + 31, 5.5, 11, w, { rx: Math.PI / 2, seg: 4, rz2: 3.2, ry: 0 }); [[0, 7, 9.6, 42], [-1, 9.8, 8.4, 34], [-2, 12.6, 7, 24]].forEach(([dz, h, a, b]) => { g.box(x, h, z + dz, a, 2.7, b, w); for (const s of [-1, 1]) g.box(x + s * (a / 2 + .03), h + .1, z + dz, .1, 1.1, b * .94, '#8fd3ea', { win: [1, 1.8, 1.1, 4] }); }); g.cyl(x, 16.4, z - 6, 1.7, 5, '#ff6b4a', { seg: 12 }); g.cyl(x, 18.2, z - 6, 1.75, .9, '#fff', { seg: 12 }); for (const s of [-1, 1]) g.cone(x + s * 1, 19.6, z - 6, .6, 1.2, '#ff6b4a', { seg: 4 }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.sph(x + s * 5.55, 3.6, z - 20 + i * 5, .12, .55, .55, '#ffd447', { seg: 9, fx: [4] }); boxS(x, z, 11, 52, -9, 5.5); boxS(x, z, 9.6, 42, 5, 8.4); boxS(x, z - 1, 8.4, 34, 8, 11.2); boxS(x, z - 2, 7, 24, 11, 14);
  }
  { // roda-gigante
    const { x, z, y, r, n } = RODA, g = chunk(x, z); g.bot(x, CITY, z, 9, .5, 12, '#d8ccb8'); boxS(x, z, 9, 12, 0, CITY + .5); for (const s of [-1, 1]) { for (const q of [-1, 1]) g.bar([x + s * 3.2, CITY, z + q * 6], [x + s * 2.4, y, z], .34, '#fff', { seg: 8 }); } g.bar([x - 2.8, y, z], [x + 2.8, y, z], .5, '#ffcf4a', { seg: 10 }); placa('RODA MIAU', x - 4.7, CITY + 3.6, z, -Math.PI / 2, 5); for (const s of [-2, 2]) g.cyl(x - 4.6, CITY + 2, z + s, .09, 3.6, '#3b4457', { seg: 6 });
    const w = new Geo(); for (const s of [-1.5, 1.5]) { w.tor(s, 0, 0, r, .2, '#ff5d9d', { ry: Math.PI / 2, seg: 44, fx: [14, 260, 4, 1.5] }); w.tor(s, 0, 0, r * .55, .14, '#fff', { ry: Math.PI / 2, seg: 30 }); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; w.bar([s, 0, 0], [s, Math.cos(a) * r, Math.sin(a) * r], .11, i % 2 ? '#49c6e5' : '#ffd447', { seg: 5 }); } } for (let i = 0; i < n; i++) { const a = i / n * 6.2832; w.bar([-1.5, Math.cos(a) * r, Math.sin(a) * r], [1.5, Math.cos(a) * r, Math.sin(a) * r], .12, '#fff', { seg: 5 }); w.sph(-1.8, Math.cos(a) * r, Math.sin(a) * r, .3, .5, .5, '#fff6c9', { seg: 8, fx: [4] }); } w.sph(-2, 0, 0, .5, 1.7, 1.7, '#ffb347', { seg: 14 }); for (const s of [-1, 1]) { w.cone(-2, 1.9, s * .95, .5, 1.2, '#ffb347', { seg: 4, rx: s * .3 }); w.sph(-2.5, .3, s * .6, .1, .36, .24, '#17121f', { seg: 8 }); } w.sph(-2.5, -.2, 0, .1, .16, .22, '#e8436d', { seg: 7 }); roda = w.mesh(); roda.position.set(x, y, z); root.add(roda);
    const c = new Geo(); c.box(0, -2.3, 0, 2.2, .3, 2.2, '#ff8a3c'); c.box(0, -1.75, 0, 2.3, .8, 2.3, '#ffd447'); for (const a of [-1, 1]) for (const b of [-1, 1]) c.cyl(a, -.8, b, .06, 1.6, '#fff', { seg: 5 }); c.cone(0, .3, 0, 1.8, .9, '#ff5d9d', { seg: 8 }); for (const s of [-1, 1]) c.cone(0, .75, s * .8, .3, .7, '#ff5d9d', { seg: 4 }); const b = c.build(); cab = new T.InstancedMesh(b, WORLD.main, n); cabL = new T.InstancedMesh(b, THIN.line, n); cabL.instanceMatrix = cab.instanceMatrix; cab.frustumCulled = cabL.frustumCulled = false; root.add(cab, cabL);
  }
}
let giro = 0; const cabine = i => { const a = giro + i / RODA.n * 6.2832; return [RODA.x, RODA.y + Math.cos(a) * RODA.r, RODA.z + Math.sin(a) * RODA.r]; };
function sobeRoda() {
  if (pl.veh) return; let i = 0, m = 1e9; for (let k = 0; k < RODA.n; k++) { const c = cabine(k)[1]; if (c < m) { m = c; i = k; } } let t = 0; G.pose = 'piloto'; pl.yaw = -Math.PI / 2; G.cam.yaw = Math.PI / 2; G.cam.pitch = .16; G.sfx.apito(); // vista de dentro da cabine; arrastar o dedo olha em volta
  G.cam.over = (dt, c) => { const C = G.cam, q = Math.cos(C.pitch), P = pl.p; c.position.set(P.x - 1.9, P.y + 1.5, P.z); c.lookAt(c.position.x - Math.sin(C.yaw) * q, c.position.y - Math.sin(C.pitch), c.position.z - Math.cos(C.yaw) * q); }; G.did('passeio'); G.marca('carona', 'roda'); store(); const desce = () => { G.cam.over = null; setPos(RODA.x - 6.4, CITY + .1, RODA.z + 3.6, -Math.PI / 2); };
  conduz(dt => { t += dt; const c = cabine(i); pl.p.set(c[0], c[1] - 2.1, c[2]); pl.yaw = -Math.PI / 2; if (G.input.jumpP) { const p = pl.p.clone(); stopDrive(); setPos(p.x - 1.8, p.y + 1, p.z); pl.v.set(-3, 8, 0); pl.on = false; pl.flap = 1; pl.air = .2; return 0; } if (t > 42 && c[1] < RODA.y - RODA.r + .35) { stopDrive(); G.ui.toast('Que vista! Deu para ver a cidade inteira.', 'mapa'); } return 0; }, desce);
}

// ---------- montagem ----------
export function buildCidade() {
  // ruas novas do Rio
  rua(VIAS.tunel[0], 11.6); rua(VIAS.floresta[0], 8); rua(VIAS.lagoa[0], 8); rua(VIAS.praia[0], 8); rua(VIAS.barcas[0], 8); for (const z of [-22, 20]) rua([[-99, z], [-93, z]], 10, 0); tunel();
  // Centro
  asfalto(34, -400, 290, 198); const X = [-104, -58, -12, 34, 80, 126, 172], Z = [-308, -354, -400, -446, -492]; for (const x of X) for (const z of Z) { if (x === -58 && z === -446) continue; if (x > -104 && x < 172 && z < -308 && z > -492 && !(x === -58 || z === -446 && x < -12)) cruzamento(x, z, 8.2, 4.7); }
  for (const z of Z) for (let x = -100; x < 170; x += 6) { if (X.some(a => Math.abs(a - x) < 10) || z === -446 && x < -20) continue; chunk(x, z).quad(x, CITY + .05, z, 2.4, .22, '#ffe27a'); } for (const x of X) for (let z = -488; z < -310; z += 6) { if (Z.some(a => Math.abs(a - z) < 10) || x === -58 && z < -406) continue; chunk(x, z).quad(x, CITY + .05, z, .22, 2.4, '#ffe27a'); }
  for (const [cx, cz] of [[-81, -331], [-35, -331], [11, -331], [57, -331], [149, -331], [-81, -377], [-35, -377], [57, -377], [103, -377], [149, -377], [11, -423], [57, -423], [103, -423], [149, -423], [11, -469], [57, -469], [103, -469], [149, -469]]) quadra(cx, cz, 14, cx > 40 ? 40 : 30);
  relogio(103, -331); parquinho(11, -377); estadio(); porto(); METRO.forEach(metro); parada(97.4, -315.4, Math.PI); parada(-30, -346.6, 0); parada(64, -392.8, 0); parada(142, -461.6, 0); parada(-60, -25.4, 0); parada(59.9, 56.4, 0);
  for (let i = 0; i < 40; i++) { const x = -200 + R() * 84, z = -494 + R() * 190; const s = 1 + R() * .7; tree(x, z, s, undefined, Math.min(Math.abs(z + 492), Math.abs(z + 508)) < 9 || Math.hypot(x + 124, z + 556) < 16 || via(x, z) > .15); } for (let i = 0; i < 16; i++) { const a = R() * 6.28, x = -10 + Math.sin(a) * 52, z = -238 + Math.cos(a) * 46; if (z > -276) continue; tree(x, z, 1.1); }
  for (let i = 0; i < 9; i++) { moeda(AV + (i % 2 ? 3 : -3), -146 - i * 17); moeda(-95 + i * 30, -308); moeda(34, -320 - i * 18); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; moeda(103 + Math.sin(a) * 7, -331 + Math.cos(a) * 7); moeda(-142 + Math.sin(a) * 53, -8 + Math.cos(a) * 43); moeda(-58 + Math.sin(a) * 10, -446 + Math.cos(a) * 8); }
  // Niterói para o leste e a ligação com a ponte
  rua(VIAS.mac[0], 10); rua(VIAS.parque[0], 8.6); ASFALTO.push([748, 40, 88, 172]); chunk(748, 40).quad(748, CITY + .02, 40, 88, 172, ASF, { fx: [6] }); for (const x of [724, 766]) for (const z of [-23, 19, 61, 103]) x === 724 && z === 61 ? parquinho(x, z) : quadra(x, z, 9, 22);
  for (const x of [703, 745]) for (const z of [-2, 40, 82]) cruzamento(x, z, 6.4, 3.4); for (let z = -38; z < 122; z += 6) for (const x of [703, 745, 787]) { if ([-44, -2, 40, 82, 124].some(a => Math.abs(a - z) < 7)) continue; chunk(x, z).quad(x, CITY + .05, z, .22, 2.4, '#ffe27a'); } parada(760, 47, 0); parada(598, 89.6, 0);
  for (const [n, x, z, y, r] of [['HOJE TEM CINE GATÃO!', 80, -298, 9, 0], ['PÃO QUENTINHO É NA PADARIA DO MIAU', 71, -72, 7.4, 0]]) { const g = chunk(x, z); placa(n, x, y, z, r, 13); for (const s of [-5.6, 5.6]) g.cyl(x + s, y / 2 + .4, z + Math.cos(r) * -.1, .16, y, '#3b4457', { seg: 6 }); g.box(x, y, z - Math.cos(r) * .04, 13.4, 2.1, .1, '#fff'); }
}
export function updateCidade(dt) {
  const p = pl.p, dr = Math.hypot(p.x - RODA.x, p.z - RODA.z); giro += dt * .15; const cm = G.camera.position, v = Math.hypot(cm.x - RODA.x, cm.z - RODA.z) < 260; roda.visible = cab.visible = cabL.visible = v; if (v) { roda.rotation.x = giro; for (let i = 0; i < RODA.n; i++) { const c = cabine(i); MM.makeTranslation(c[0], c[1], c[2]); cab.setMatrixAt(i, MM); } cab.instanceMatrix.needsUpdate = true; }
  chuta(dt); if (G.mode !== 'jogo' || pl.st !== 'livre' || G.drive) return;
  if (dr < 8) offer('Subir na roda-gigante', 'estrela', 1, sobeRoda); for (const m of METRO) { const [x, z] = boca(m); if (Math.hypot(p.x - x, p.z - z) < 2.9 && Math.abs(p.y - m[4]) < 2) offer('Metrô', 'bonde', 1.2, () => viaja(m)); }
}
