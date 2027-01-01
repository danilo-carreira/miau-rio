// Miaubus: o ponto fica na beira da rua, o ônibus de dois andares para, a criança sobe no terraço e desce no bairro que escolher.
import { Geo, inkMats, clamp, pick, rnd } from './ink.js';
import { CITY, PAV, H, chunk, caixaS, cylS, placa, ground, push, ABRIGOS } from './world.js';
import { G, store } from './state.js';
import { pl, setPos, board, dismount, setFace } from './player.js';
import { burst, pow, speak, SH, spawn } from './fx.js';
import { makePerson } from './chars.js';
import { offer, randomLook } from './life.js';
import { addFish } from './cats.js';
import { el, mk, open } from './ui.js';
const PI = Math.PI, near = (x, z) => Math.hypot(x - pl.p.x, z - pl.p.z);
// nome, x, z e o lado da rua (o ponto olha para ela), região
export const PONTOS = [
  ['Praça dos Miados', 57, 56, 0, 'Zona Sul'], ['Lagoa', -59.3, -16, PI, 'Zona Sul'], ['São Conrado', -334, 93.4, PI, 'Zona Sul'],
  ['Centro', 97, -316.1, 0, 'Centro'], ['Central do Trem', 52, -392, PI, 'Centro'], ['Porto dos Murais', 150, -438, PI, 'Centro'], ['Estádio Miaucanã', -4, -342, -PI / 2, 'Centro'], ['Aeroporto', 262, -285.9, PI, 'Centro'],
  ['Quinta da Boa Vista', -166, -485, PI, 'Zona Norte'], ['Méier', -406, -438, PI, 'Zona Norte'], ['Cachambi', -460, -562, PI, 'Zona Norte'], ['Piedade', -600, -484, PI, 'Zona Norte'], ['Madureira', -768, -437.8, PI, 'Zona Norte'], ['Parque Madureira', -775, -578, 0, 'Zona Norte'],
  ['Feira da Sanfona', -196, -749.9, 0, 'Avenida'], ['Piscinão do Miau', -505, -749.3, 0, 'Avenida'], ['Circo do Miau', -668, -750.5, 0, 'Avenida'],
  ['Barra Shopping', -706, -41.6, 0, 'Barra'], ['Lagoa dos Jacarés', -704, 81, 0, 'Barra'], ['Praia da Barra', -676, 136.4, 0, 'Barra'], ['Bosque da Barra', -1158, -35.6, 0, 'Recreio'], ['Praia da Reserva', -1262, 139.4, 0, 'Recreio'], ['Recreio', -1442, -20.4, PI, 'Recreio'], ['Pedra do Pontal', -1518, 139.4, 0, 'Recreio'],
  ['Praia de Icaraí', 795, 76, 0, 'Niterói'], ['Campo de São Bento', 833.55, 54, -PI / 2, 'Niterói'], ['Centro de Niterói', 892, -8.1, 0, 'Niterói'],
].map(([n, x, z, ry, reg], i) => ({ n, x, z, ry, reg, i, s: Math.sin(ry), c: Math.cos(ry) }));
const RUMO = p => p.ry - PI / 2, FORA = 3.1; // o ônibus encosta com a porta do lado da calçada
let bus, V = null, esperaT = 0;

function abrigo(p) {
  const { x, z, ry, s, c } = p, y = PAV, g = chunk(x, z); if (Math.min(ground(x, z, 2.4).y, ground(x + s * .6, z + c * .6, 2.4).y) < PAV - .03) { const a = x - s * .5, b = z - c * .5; g.bot(a, .7, b, 9.6, PAV - .7, 3.4, '#ddd8d2', { ry, fx: [10] }); caixaS(x, z, ry, 0, -.5, 9.6, 3.4, 0, PAV); }
  g.at(x, y, z, ry); g.box(0, 2.72, -.35, 5.4, .16, 2, '#2d7fc4'); g.box(0, 2.84, -.35, 5.1, .1, 1.7, '#49a5e8'); for (const e of [-1, 1]) { g.cone(e * 1.9, 3.2, -.35, .36, .7, '#2d7fc4', { seg: 4, ry: PI / 4 }); g.cone(e * 1.9, 3.12, -.2, .2, .46, '#ffb3d2', { seg: 4, ry: PI / 4 }); g.cyl(e * 2.45, 1.35, -1.2, .07, 2.7, '#fffaf0', { seg: 7 }); g.cyl(e * 2.45, 1.35, .45, .07, 2.7, '#fffaf0', { seg: 7 }); }
  g.box(0, 1.5, -1.22, 4.8, 1.9, .07, '#bfe9f5', { fx: [4] }); g.box(1.35, 1.55, -1.17, 1.5, 1.3, .05, '#fffaf0'); for (let i = 0; i < 5; i++) { g.sph(.85 + i * .25, 1.35 + Math.sin(i * 1.7) * .3, -1.12, .07, .07, .03, ['#ff5d9d', '#ffd447', '#49c6e5', '#7bcf6a', '#8f7bea'][i], { seg: 7, fx: [13] }); if (i) g.bar([.6 + i * .25, 1.35 + Math.sin(i * 1.7 - 1.7) * .3, -1.13], [.85 + i * .25, 1.35 + Math.sin(i * 1.7) * .3, -1.13], .02, '#3b4457', { seg: 3 }); }
  g.box(-.9, .5, -.75, 2.7, .12, .55, '#d98b4a'); g.box(-.9, .86, -1.02, 2.7, .4, .08, '#d98b4a'); for (const e of [-1, 1]) g.box(-.9 + e * 1.1, .24, -.75, .1, .48, .45, '#3b4457'); g.cyl(3.4, 1.6, .5, .07, 3.2, '#fffaf0', { seg: 7 }); g.cyl(3.4, 3.3, .5, .55, .12, '#ffd447', { rx: PI / 2, seg: 20 }); g.box(3.4, 3.34, .58, .62, .4, .06, '#2d7fc4'); for (const e of [-1, 1]) { g.sph(3.4 + e * .17, 3.1, .6, .08, .08, .04, '#17121f', { seg: 7 }); g.cone(3.4 + e * .2, 3.62, .58, .09, .18, '#2d7fc4', { seg: 4 }); } g.off();
  placa('ÔNIBUS', x + s * .72, y + 2.86, z + c * .72, ry, 3); caixaS(x, z, ry, 0, -1.22, 4.9, .16, y, y + 2.6, { vaza: 1 }); caixaS(x, z, ry, -.9, -.78, 2.7, .6, y, y + .56, { apoio: 0 }); caixaS(x, z, ry, 0, -.35, 5.4, 2, y + 2.6, y + 2.9, { bounce: 15 }); cylS(x + Math.cos(ry) * 3.4 + s * .5, z - Math.sin(ry) * 3.4 + c * .5, .12, y, y + 3.4, { vaza: 1 });
  // vaga pintada no asfalto, bem na frente
  const a = x + s * (FORA + .1), b = z + c * (FORA + .1), q = chunk(a, b); q.at(a, CITY, b, ry); for (const e of [-1, 1]) { q.quad(0, .055, e * 1.45, 9.4, .16, '#ffd447'); q.quad(e * 4.7, .055, 0, .16, 3, '#ffd447'); } for (let i = 0; i < 5; i++) q.quad(-3.2 + i * 1.6, .053, 0, .5, 1.4, '#ffd447'); q.off(); ABRIGOS.push({ x, z, v: [[-1.4, 0], [0, .2], [1.4, 0]] });
}
export function buildOnibus() { PONTOS.forEach(abrigo); }
function fazBus() {
  const g = new Geo(), m = inkMats({ width: 1.3 }), c = '#ff5d6e', d = '#fffaf0'; g.box(0, 1.35, 0, 2.5, 1.9, 7.6, c); g.box(0, .62, 0, 2.54, .24, 7.64, '#3b3457'); g.box(0, 1.62, 0, 2.56, .92, 6.4, '#bfe9f5', { win: [1, 1.06, .92, 2] }); g.box(0, 2.36, 0, 2.62, .16, 7.7, d); // andar de baixo
  g.box(0, 1.6, 3.82, 2.2, 1.1, .06, '#bfe9f5'); for (const s of [-1, 1]) { g.sph(s * .85, .86, 3.84, .2, .2, .08, '#fff6c9', { seg: 9, fx: [4] }); g.box(s * .95, .86, -3.84, .34, .24, .06, '#e8433f'); g.sph(s * .5, 1.62, 3.86, .22, .3, .05, '#17121f', { seg: 10 }); g.sph(s * .46, 1.74, 3.9, .07, .09, .03, '#fff', { seg: 6 }); for (const k of [-1, 0, 1]) g.bar([s * .5, 1.12 + k * .04, 3.88], [s * 1.2, 1.12 + k * .14, 3.8], .022, d, { seg: 3 }); g.cone(s * .8, 3.62, 3.3, .34, .8, c, { seg: 5 }); g.cone(s * .8, 3.56, 3.42, .2, .5, '#ffb3d2', { seg: 5 }); g.box(s * 1.24, 2.86, 0, .1, .9, 7.5, c); g.box(s * 1.24, 3.34, 0, .16, .1, 7.6, '#ffd447'); for (const z of [2.4, -2.4]) { g.cyl(s * 1.14, .46, z, .48, .3, '#2b2a38', { rz: PI / 2, seg: 16 }); g.cyl(s * 1.31, .46, z, .24, .05, '#d9dee8', { rz: PI / 2, seg: 12 }); } }
  g.cone(0, 1.2, 3.9, .1, .14, '#ffb3d2', { rx: PI, seg: 5 }); g.box(0, 2.86, 3.72, 2.5, .9, .1, c); g.box(0, 2.86, -3.72, 2.5, .9, .1, c); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const z = 2.1 - i * 1.45; g.box(s * .62, 2.78, z, .95, .12, .6, '#49c6e5'); g.box(s * .62, 3.1, z - .3, .95, .62, .1, '#49c6e5'); g.box(s * .62, 2.58, z, .8, .3, .4, '#3b4457'); } g.box(-1.29, 1.42, 2.1, .06, 1.6, 1.05, '#fffaf0'); g.box(-1.32, 1.5, 2.1, .04, 1.3, .78, '#8fd3ea'); return g.mesh(m); // a porta fica do lado direito de quem dirige
}
// ---------- viagem ----------
const LIVRE = (p, k) => { const a = RUMO(p), s = Math.sin(a), c = Math.cos(a), x0 = p.x + p.s * FORA, z0 = p.z + p.c * FORA; let d = 0; for (; d < 40; d += 2) { const x = x0 + s * (d + 5) * k, z = z0 + c * (d + 5) * k, h = H(x, z); if (h < .9 || h > 1.6 || ground(x, z, 2.2).y > 1.3 || push({ x, z }, 1.2, CITY, 3)) break; } return Math.max(4, d); };
const poe = (p, d) => { const a = RUMO(p); bus.position.set(p.x + p.s * FORA + Math.sin(a) * d, CITY + .03 + Math.abs(Math.sin(G.t * 11)) * .025, p.z + p.c * FORA + Math.cos(a) * d); bus.rotation.y = a; };
const carro = { id: 'onibus', on: 0, seat: () => { const a = bus.rotation.y, s = Math.sin(a), c = Math.cos(a), q = .62, z = 2.1; return [bus.position.x + s * z + c * q, bus.position.y + 2.86, bus.position.z + c * z - s * q, a]; }, exit: () => { const p = V ? V.p : PONTOS[0]; return [p.x + p.s * .3, PAV + .05, p.z + p.c * .3]; } };
function chama(p, q) { if (pl.veh) dismount(0); if (!bus) { bus = fazBus(); G.world.add(bus); G.altos.push({ m: bus, w: 1.35, l: 4, h: 3.4 }); } bus.visible = true; V = { p, q, st: 'chega', t: 0, a: LIVRE(p, -1), b: LIVRE(p, 1) }; poe(p, -V.a); G.sfx.bibi(); setFace('feliz', 2); }
export function escolhe(p) {
  const w = el('div', 'linha'); let f, r = ''; for (const q of PONTOS) { if (q.reg !== r) { r = q.reg; w.append(el('h3', '', r)); } const aqui = q === p, foi = (G.save.marcas.ponto || []).includes(q.i), b = mk('button', aqui ? 'on' : '', '<s></s>', () => { if (aqui) return; f(); chama(p, q); }); b.append(el('span', '', q.n + (aqui ? ' · você está aqui' : foi ? '' : ' · novo!'))); w.append(b); }
  f = open('grande metro', [el('h2', '', 'Miaubus'), el('p', 'sub', 'Criança não paga! Para onde vamos?'), w]);
}
const FILA = ['Lá vem ele!', 'Será que passa hoje?', 'Este ônibus tem terraço!', 'Quero sentar na janelinha!', 'Já li este mapa três vezes.', 'Se correr, ele espera!']; const gente = [];
export function updateOnibus(dt) {
  const livre = G.mode === 'jogo' && !G.emCasa(); if (!V) { let b = null, bd = 4.6; for (const p of PONTOS) { const d = near(p.x, p.z); if (d < bd) { bd = d; b = p; } if (d < 60 && !p.g) { p.g = makePerson({ ...randomLook(), bolsa: true }, .96); const k = p.i % 2 ? 1.6 : -2; p.g.position.set(p.x + p.c * k + p.s * .35, PAV, p.z - p.s * k + p.c * .35); p.g.rotation.y = p.ry; G.world.add(p.g); gente.push(p); } }
    for (const p of gente) { const d = near(p.x, p.z); p.g.visible = d < 60; if (p.g.visible) { p.g.swing.value = Math.sin(G.t * 1.4 + p.i) * .08; p.g.rotation.y = p.ry + Math.sin(G.t * .5 + p.i) * .5; } } esperaT -= dt; if (b && livre && esperaT < 0) { esperaT = rnd(9, 15); if (b.g) speak(pick(FILA), () => b.g.position, { dy: 2.5, who: b.g }); }
    if (b && livre && pl.st === 'livre' && !G.drive && !G.mission && Math.abs(pl.p.y - PAV) < 1.4) offer('Pegar o ônibus', 'bonde', .7, () => escolhe(b)); return; }
  V.t += dt; const v = V, p = v.p; if (v.st === 'chega') { const k = clamp(v.t / 2.6, 0, 1); poe(p, -v.a * (1 - k) * (1 - k)); if (k >= 1) { v.st = 'porta'; v.t = 0; G.sfx.puf(); pow('PSSSH!', { x: p.x, y: PAV + .4, z: p.z }, { dy: 1.6, s: 38, c: '#fff' }); } if (near(p.x, p.z) > 16) { v.st = 'some'; v.t = 0; } }
  else if (v.st === 'porta') { poe(p, 0); if (v.t > .55) { if (G.mission || G.drive || pl.st !== 'livre' || near(p.x, p.z) > 14) { v.st = 'some'; v.t = 0; return; } board(carro); G.cam.yaw = RUMO(p) + PI + .5; G.cam.pitch = .3; v.st = 'vai'; v.t = 0; pow('OBA!', pl.p, { dy: 1.6 }); } }
  else if (v.st === 'vai') { const k = v.t / 2.7; poe(p, Math.min(1, k * k) * v.b); if (Math.random() < dt * 14) spawn(SH.fumaca, bus.position.x - Math.sin(bus.rotation.y) * 4, CITY + .4, bus.position.z - Math.cos(bus.rotation.y) * 4, { s: .2, g: -1, l: .7 }); if (pl.st !== 'carona') { v.st = 'some'; v.t = 9; return; } if (k >= 1 && !v.vira) { v.vira = 1; G.ui.pageTurn(() => { if (V !== v) return; if (pl.st !== 'carona') { fim(); return; } const q = v.q; Object.assign(v, { p: q, st: 'chega2', t: 0, a: LIVRE(q, -1), b: LIVRE(q, 1) }); poe(q, -v.a); const s = carro.seat(); pl.p.set(s[0], s[1], s[2]); G.cam.yaw = RUMO(q) + PI + .5; G.cam.look.set(s[0], s[1] + 1, s[2]); }); } }
  else if (v.st === 'chega2') { const k = clamp(v.t / 2.8, 0, 1); poe(p, -v.a * (1 - k) * (1 - k)); if (pl.st !== 'carona') { v.st = 'some'; v.t = 0; return; } if (k >= 1 && v.t > 3.1) { carro.on = 0; pl.ride = null; pl.st = 'livre'; const e = carro.exit(); setPos(e[0], e[1], e[2], p.ry + PI); pl.on = true; G.cam.yaw = p.ry; G.sfx.puf(); pow('PSSSH!', pl.p, { dy: 1.6, s: 36, c: '#fff' }); G.ui.banner(p.n, 'Miaubus', p.reg === 'Barra' ? 'Chegamos à Barra!' : `Chegamos! Região: ${p.reg}.`); if (G.marca('ponto', p.i)) { addFish(4); const n = G.save.marcas.ponto.length; G.ui.toast(`Ponto novo: ${n} de ${PONTOS.length}. +4`, 'bonde'); burst(SH.estrela, pl.p, 12, { c: '#ffd447' }); } G.marca('dif', 'onibus'); store(); v.st = 'some'; v.t = 0; } }
  else if (v.st === 'some') { const k = v.t / 3; if (v.t < 9) poe(p, Math.min(1, k * k) * v.b); if (k >= 1) fim(); }
}
function fim() { V = null; if (bus) bus.visible = false; if (pl.ride === carro) { pl.ride = null; pl.st = 'livre'; } }
G.busEmUso = () => !!V;
