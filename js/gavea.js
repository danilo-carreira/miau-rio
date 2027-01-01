// Pedra da Gávea: a trilha começa numa placa em São Conrado, dá a volta na pedra e chega ao topo, com mirante, luneta e rampa de asa-delta.
import { seeded, rnd } from './ink.js';
import { H, CITY, GAVEA, MOEDAS, pes, chunk, boxS, cylS, caixaS, subida, escadaria, arvoreta, lamp, placa } from './world.js';
import { banco } from './cidade.js';
import { G, store } from './state.js';
import { pl, startGlider } from './player.js';
import { SH, burst, confetti, pow } from './fx.js';
import { offer } from './life.js';
const { x: X, z: Z } = GAVEA, PI = Math.PI, near = (x, z) => Math.hypot(x - pl.p.x, z - pl.p.z), VOO = 1.095, RAMPA = { x: X + Math.sin(VOO) * 19.4, z: Z + Math.cos(VOO) * 19.4 }; // VOO: a direção do alvo na areia
export let PE = { x: -412, z: 80 }, TOPO = null; let P = [];
export function buildGavea() {
  P = subida(X, Z, X + Math.sin(1.3) * 64, Z + Math.cos(1.3) * 64, 1.3 + PI / 2 + .35, 1, 21.5, 1.13, 230, H(X, Z) - 2.2); { const [a, b] = P[0], [c, d] = P[1], l = Math.hypot(a - c, b - d); P.unshift([a + (a - c) / l * 3, b + (b - d) / l * 3]); } /* começa no plano, com degraus baixinhos */ escadaria(P, 2.8); const R = seeded(82); PE = { x: P[0][0], z: P[0][1] }; TOPO = { x: X, z: Z, y: H(X, Z) };
  { // portal de madeira no pé da trilha
    const [a, b] = P[0], [c, d] = P[1], r = Math.atan2(c - a, d - b), px = a - Math.sin(r) * 1.4, pz = b - Math.cos(r) * 1.4, y = H(px, pz), g = chunk(px, pz); g.at(px, y, pz, r); for (const s of [-1, 1]) { g.cyl(s * 2.3, 2, 0, .2, 4.4, '#8a5a3a', { seg: 8 }); g.sph(s * 2.3, 4.3, 0, .34, .34, .34, '#ffd447', { seg: 9 }); g.sph(s * 2.9, .3, .2, .7, .6, .6, '#8f8a96', { seg: 7 }); } g.box(0, 4, 0, 5.4, .34, .34, '#8a5a3a'); g.off(); for (const s of [-1, 1]) cylS(px + Math.cos(r) * s * 2.3, pz - Math.sin(r) * s * 2.3, .24, y - 1, y + 4); for (const e of [0, PI]) placa('TRILHA DA GÁVEA', px + Math.sin(r + e) * .25, y + 3.3, pz + Math.cos(r + e) * .25, r + e, 4.6); lamp(px + Math.cos(r) * 4, pz - Math.sin(r) * 4, H(px + Math.cos(r) * 4, pz - Math.sin(r) * 4)); }
  // setas pintadas no chão desde a rua, e placa virada para quem dirige
  for (let i = 0; i < 4; i++) { const t = i / 4, a = -401 + (PE.x + 401) * t, b = 81.6 + (PE.z - 81.6) * t; if (Math.abs(H(a, b) - CITY) > .4) continue; const g = chunk(a, b); g.at(a, CITY + .05, b, Math.atan2(PE.x + 401, PE.z - 81.6)); g.quad(0, 0, 0, .5, 1.1, '#ffd447'); g.quad(-.35, .001, .5, .9, .24, '#ffd447'); g.quad(.35, .001, .5, .9, .24, '#ffd447'); g.off(); }
  P.forEach(([a, b], i) => { if (i % 5 === 2 && i > 2 && i < P.length - 3) MOEDAS.push([a, H(a, b) + 1.5, b]); });
  // o topo
  const y = TOPO.y, g = chunk(X, Z); g.cyl(X, y + .03, Z, 7.4, .12, '#e9dcc4', { seg: 34, fx: [10], sl: 1 }); g.tor(X, y + .1, Z, 6.2, .12, '#49b5c9', { rx: PI / 2, seg: 34 });
  g.cyl(X, y + 3.4, Z, .11, 6.8, '#fffaf0', { seg: 7 }); g.sph(X, y + 6.9, Z, .24, .24, .24, '#ffd447', { seg: 9 }); g.quad(X, y, Z, .01, .01, '#fff'); g.box(X + 1.3, y + 5.9, Z, 2.5, 1.5, .06, '#5fd35a', { fx: [12, .08] }); g.sph(X + 1.3, y + 5.8, Z + .05, .42, .34, .05, '#ffd447', { seg: 12, fx: [12, .08] }); for (const s of [-1, 1]) g.cone(X + 1.3 + s * .26, y + 6.2, Z + .05, .15, .32, '#ffd447', { seg: 4, fx: [12, .08] }); cylS(X, Z, .2, y - 1, y + 6);
  for (const [a, r] of [[2.5, 5.2], [4.2, 5.4], [5.6, 5.2]]) banco(X + Math.sin(a) * r, Z + Math.cos(a) * r, a + PI, y + .06);
  { const a = .1, px = X + Math.sin(a) * 13, pz = Z + Math.cos(a) * 13, h = H(px, pz); g.cyl(px, h + .7, pz, .12, 1.4, '#5b606e', { seg: 7 }); g.cyl(px, h + 1.6, pz + .1, .2, 1.3, '#2d7fc4', { rx: 1.35, seg: 12 }); g.cyl(px, h + 1.72, pz + .74, .26, .16, '#ffd447', { rx: 1.35, seg: 12 }); cylS(px, pz, .3, h - .5, h + 1.8); }
  for (let i = 0; i < 9; i++) { const a = 2.6 + i * .42 + R() * .2, r = 13 + R() * 6; if (Math.hypot(Math.sin(a) * r + 17, Math.cos(a) * r + 9) < 6) continue; arvoreta(X + Math.sin(a) * r, Z + Math.cos(a) * r, .8 + R() * .3, ['#3fae5d', '#5cbd52', '#2f9a55'][i % 3]); } for (let i = 0; i < 8; i++) MOEDAS.push([X + Math.sin(i * .785) * 9.4, y + .95, Z + Math.cos(i * .785) * 9.4]);
  { // rampa de asa-delta, virada para o alvo de São Conrado
    const { x, z } = RAMPA, h = H(x, z), q = chunk(x, z), s = Math.sin(VOO), k = Math.cos(VOO); q.at(x, h, z, VOO); for (let i = 0; i < 7; i++) q.box(0, .16 + i * .012, -2.4 + i * .85, 3.6, .14, .8, i % 2 ? '#c98f58' : '#b67c48'); for (const e of [-1, 1]) q.bar([e * 1.5, .06, -2.6], [e * 1.5, .06, 2.7], .1, '#8a5a3a', { seg: 6 }); q.bar([-1.5, 0, 2.3], [1.5, 0, 2.3], .11, '#8a5a3a', { seg: 6 }); q.quad(0, 2.7, -1.8, 5.4, 2.4, '#ff6b4a', { fx: [7, 1, 3] }); q.cone(2.9, 3.2, -1.8, .3, 1.5, '#ffd447', { rz: -PI / 2, seg: 8, fx: [12, .06] }); q.off(); pes(x, z, VOO, h + .05, [[-1.5, 2.4], [1.5, 2.4]]); pes(x, z, VOO, h + 2.7, [[-2.4, -1.8], [2.4, -1.8]], .08, 9); caixaS(x, z, VOO, 0, .15, 3.6, 5.8, h - .6, h + .28); placa('ASA-DELTA', x - s * 3.4 + k * 2.6, h + 2.6, z - k * 3.4 - s * 2.6, VOO + PI, 2.8); q.cyl(x - s * 3.4 + k * 2.6, h + 1.3, z - k * 3.4 - s * 2.6, .08, 2.6, '#8a5a3a', { seg: 6 }); }
}
let t = 0, ing = 0;
export function updateGavea(dt) {
  if (!TOPO || G.mode !== 'jogo' || G.mission || G.drive) return; const p = pl.p, d = near(X, Z); if (d > 110) return; const foi = (G.save.marcas.dif || []).includes('gavea');
  if (pl.st === 'livre' && near(RAMPA.x, RAMPA.z) < 3.6 && p.y > TOPO.y - 4) offer('Voar de asa-delta', 'asa', .5, () => { pl.yaw = VOO; G.cam.yaw = VOO + PI; startGlider(); });
  if (d < 12 && p.y > TOPO.y - 2 && pl.on && G.marca('dif', 'gavea')) { store(); G.sfx.vence(); confetti(p, 80); burst(SH.estrela, p, 20, { c: '#ffd447' }); pow('CHEGUEI AO TOPO!', p, { dy: 2.8, s: 56, c: '#6fd66b' }); G.ganha(40, 'Topo da Pedra da Gávea!'); G.hint = null; setTimeout(() => G.mode === 'jogo' && G.ui.caption('Que vista! Suba na rampa e desça voando de asa-delta até o alvo na areia.'), 1800); }
  if (foi || pl.st === 'asa' || pl.st === 'aviao' || pl.st === 'heli' || p.y > TOPO.y - 6) return;
  if ((t -= dt) < 0 && d < 88 && !G.rota) { t = 4; if (G.marca('dica', 'gavea')) { G.ui.caption('Dá para subir a Pedra da Gávea! A trilha começa na placa, em São Conrado. Siga a seta.'); G.hint = { x: PE.x, z: PE.z, t: 60 }; } }
  // quem tenta subir pela parede ganha a dica do caminho certo
  ing = pl.esc || pl.cai ? ing + dt : 0; if (ing > 1.6) { ing = -14; G.ui.caption('Aqui a pedra é lisa demais! Suba pela trilha: siga a seta até a placa.'); G.hint = { x: PE.x, z: PE.z, t: 60 }; }
}
void rnd;
