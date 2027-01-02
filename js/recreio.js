// O oeste que faltava no mapa: a Avenida das Miauméricas segue reto depois da Barra, com a praia da Reserva de um lado e o Bosque da Barra do outro, até o Recreio e a Pedra do Pontal.
import { lerp, seeded } from './ink.js';
import { H, CITY, PAV, MARAP, PONTAL, BOSQUE_B, CLAREIRA, BRUXA_P, FUNIS, MOEDAS, ARV, VIAS, trilhaD, chunk, boxS, cylS, palm, tree, lamp, umbrella, quiosque, objeto, placa, push, escadaria, caracol, despeja, copa } from './world.js';
import { rua, calcada, banco, quadra, PISO } from './cidade.js';
import { arco, casario, tabuleiro, posto, portico, ida, poste, semRua, nuvemDeArvores } from './oeste.js';
import { ROTAS, FOOD, AREIA, ORLAS, FROTA } from './life.js';
import { CONF } from './fx.js';
import { G } from './state.js';

const R = seeded(7070), pk = a => a[R() * a.length | 0], PI = Math.PI, Q = PI / 2, AV = -28, ORLA = 146, CS = ['#ff5d5d', '#ffb327', '#2fb3c9', '#ff7bb0', '#7a6bea', '#3fbf6f'];
const moeda = (x, z, y = Math.max(H(x, z), CITY)) => MOEDAS.push([x, y + .9, z]);
const placaV = (n, x, z, ry, w = 6, h = 3.2, y = Math.max(H(x, z), CITY)) => { const g = chunk(x, z), c = Math.cos(ry), s = Math.sin(ry); for (const e of [-1, 1]) { g.cyl(x + c * e * w * .4, y + h / 2, z - s * e * w * .4, .1, h, '#3b4457', { seg: 6 }); cylS(x + c * e * w * .4, z - s * e * w * .4, .14, y - 1, y + h); } placa(n, x + s * .12, y + h, z + c * .12, ry, w); };

function ruas() {
  rua(VIAS.ame2[0], 13); rua(VIAS.orla2[0], 11); rua([[-1402, AV], [-1402, ORLA]], 9); rua([[-1482, AV], [-1482, ORLA]], 9); rua([[-1402, 56], [-1592, 56]], 8); rua(VIAS.marap[0], 9.6); rua(VIAS.marap2[0], 9.6);
  FUNIS.push([[[-988, -40.5], [-1006, -40.5], [-1026, -34.5]], [[-988, -15.5], [-1006, -15.5], [-1026, -21.5]], '#6b6e80'], [[[-990, 137.5], [-1004, 137.5], [-1020, 140.5]], [[-990, 154.5], [-1004, 154.5], [-1020, 151.5]], '#6b6e80']);
  tabuleiro(-1180, 51, 58.4, 9.2, 3, 0, '#7bcf6a'); for (const [k, w] of [['ame2', 13], ['orla2', 11]]) poste(k, w, 34);
  arco('RECREIO DOS MIAUS', -1388, AV, Q, 17, '#ff8a5c'); portico('LAGOA DE MARAPENDI', -1180, -12, 0, 11.4, CITY, '#2f8f5b');
  for (let x = -1030; x > -1384; x -= 16) moeda(x, AV + 3 * Math.sin(x)); for (let x = -1030; x > -1550; x -= 18) moeda(x, 160);
}
// ---------- Reserva: areia, restinga e quase nenhuma casa ----------
function mandacaru(x, z, s) { const g = chunk(x, z), y = H(x, z) - .1, c = '#4fa05a'; g.cyl(x, y + 1.1 * s, z, .24 * s, 2.2 * s, c, { seg: 8 }); g.sph(x, y + 2.2 * s, z, .24 * s, .2 * s, .24 * s, c, { seg: 8 }); for (const e of [-1, 1]) if (R() < .8) { const h = (.8 + R() * .5) * s; g.bar([x, y + h, z], [x + e * .6 * s, y + h + .1, z], .15 * s, c, { seg: 7 }); g.cyl(x + e * .62 * s, y + h + .5 * s, z, .15 * s, .85 * s, c, { seg: 7 }); g.sph(x + e * .62 * s, y + h + .94 * s, z, .1, .09, .1, '#ff7bb0', { seg: 6 }); } cylS(x, z, .3 * s, y - .5, y + 2.2 * s); }
const moita = (x, z, s, c = pk(['#5fae4c', '#7cc653', '#4a9f4e', '#8fb86a'])) => { const g = chunk(x, z), y = H(x, z); g.sph(x, y + .3 * s, z, .9 * s, .6 * s, .8 * s, c, { seg: 8, fx: [12, .015] }); g.sph(x + .6 * s, y + .22 * s, z + .3 * s, .6 * s, .42 * s, .55 * s, c, { seg: 7, fx: [12, .015] }); };
function reserva() {
  const lago = (x, z, m) => Math.hypot((x - MARAP.x) / (MARAP.rx + m), (z - MARAP.z) / (MARAP.rz + m)) < 1.12;
  for (let i = 0, t = 0; i < 120 && t < 900; t++) { const x = lerp(-1024, -1380, R()), z = lerp(84, 166, R()); if (!semRua(x, z, 1.6) || lago(x, z, 6)) continue; i++; R() < .16 ? mandacaru(x, z, .9 + R() * .6) : moita(x, z, .7 + R() * .9); if (R() < .1) for (let k = 0; k < 4; k++) chunk(x, z).sph(x + Math.sin(k * 1.6) * .9, H(x, z) + .5, z + Math.cos(k * 1.6) * .9, .14, .12, .14, pk(['#ff7bb0', '#ffd447', '#fff']), { seg: 6 }); }
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.2832, k = 1.05 + R() * .07, x = MARAP.x + Math.sin(a) * MARAP.rx * k, z = MARAP.z + Math.cos(a) * MARAP.rz * k; if (Math.abs(x + 1180) < 9) continue; const g = chunk(x, z), y = Math.max(H(x, z), -.2); for (let q = 0; q < 4; q++) { const e = .75 + R() * .5; if (q % 2) g.f('V_taboa', x + q * .24 - .3, y - .1, z + .2, e, q % 4 === 1 ? '#8cc95c' : '#74b454', { ry: q * 1.3, fx: [12, .05], sl: 1 }); else { g.bar([x + q * .24 - .3, y, z], [x + q * .27 - .3, y + 1.5 * e + .3, z], .025, '#5a9a4a', { seg: 4 }); g.cyl(x + q * .27 - .3, y + 1.5 * e + .42, z, .075, .42, '#8a5a3a', { seg: 6 }); } } }
  nuvemDeArvores(26, -1376, -1024, -14, 26, (a, b) => semRua(a, b, 2.6) && !lago(a, b, 4), .95); for (let i = 0; i < 9; i++) { const x = -1040 - i * 38; if (Math.abs(x + 1180) < 10) continue; banco(x, 22, 0, Math.max(CITY, H(x, 22))); }
  // orla: calçadão estreito, ciclovia, quiosques bem longe um do outro
  for (let i = 0; i < 9; i++) { const x = -1020 - i * 64 - 32; if (x > -1580) chunk(x, 156).quad(x, CITY + .05, 156, 64, 5, '#e98f6a', { fx: [10] }); } ORLAS.push({ k: 'orla5', x0: -1550, x1: -1400, z0: 154, z1: 158 });
  for (const x of [-1080, -1250, -1430, -1545]) { const g = chunk(x, 162), y = Math.max(CITY, H(x, 163)); quiosque(x, 163); g.cyl(x, y + 1, 163, 1.9, 2, '#ffd9a8', { seg: 12 }); g.cyl(x, y + 2.1, 163, 2.2, .16, '#a8683c', { seg: 12 }); g.cone(x, y + 3.7, 163, 3.2, 1.6, '#ff8a5c', { seg: 10, fx: [7, 6] }); cylS(x, 163, 2, 0, y + 2.2); cylS(x, 163, 2.8, y + 2.9, y + 4.2, { bounce: 18 }); for (let i = 0; i < 3; i++) g.cyl(x + Math.sin(i * 2.1) * 1.8, y + 2.4, 163 + Math.cos(i * 2.1) * 1.8, .08, 2, '#a8683c', { seg: 5 }); FOOD.push({ x, z: 166, k: x === -1430 ? 'turbo' : 'pulo', l: x === -1430 ? 'Açaí' : 'Água de coco' }); }
  for (const x of [-1130, -1330, -1480]) posto(x, 176); placaV('PRAIA DA RESERVA', -1046, 137, PI + .5, 7); placaV('PRAIA DA RESERVA', -1370, 137, PI - .5, 7);
  for (let i = 0; i < 34; i++) { const x = i < 8 ? -1030 - R() * 340 : -1400 - R() * 175, z = 174 + R() * 13; if ([-1130, -1330, -1480].some(a => Math.abs(a - x) < 8) || Math.abs(x - PONTAL.x) < 13) continue; umbrella(x, z, CS[i % 6]); objeto('cadeira', x + 1.6, z + .7, H(x + 1.6, z + .7), R() * 6, CS[(i + 2) % 6]); } for (let i = 0; i < 22; i++) { const x = -1030 - i * 25; if (Math.abs(x - PONTAL.x) > 9) palm(x, 167.4 + (i % 2), 6.2 + R() * 1.8); } for (const [k, n] of [['bola', 4], ['balde', 4], ['boia', 3], ['castelo', 5], ['prancha', 7]]) for (let i = 0; i < n; i++) { const x = -1405 - R() * 165, z = 172 + R() * 16; if (!push({ x, z }, 1, H(x, z), 1.4)) objeto(k, x, z, H(x, z), R() * 6, pk(CS)); } AREIA.praia5 = [-1580, -1400, 171, 187];
}
// ---------- Recreio: casas baixas, surfe e vento ----------
export const VENTOS = []; // os cata-ventos que giram: { m, v }
function catavento(x, z, h, c, d) {
  const g = chunk(x, z); g.cyl(x, PAV + h / 2, z, .16, h, '#fffaf0', { seg: 8 }); g.cyl(x, PAV + .2, z, .5, .4, '#8f8aa8', { seg: 12 }); cylS(x, z, .3, 0, PAV + h); VENTOS.push({ x, z, y: PAV + h, c, d, s: h * .24, v: 1.4 + R() });
}
function praca(cx, cz) {
  calcada(cx, cz, '#f0d9b8'); const g = chunk(cx, cz), y = PAV; g.cyl(cx, y + .03, cz, 11, .06, '#7ecb66', { seg: 34, fx: [5], sl: 1 }); g.cyl(cx, y + .05, cz, 5, .06, '#f7e3bd', { seg: 26, fx: [10], sl: 1 }); catavento(cx, cz, 10, '#ff5d9d', '#ffd447'); for (let i = 0; i < 5; i++) { const a = i * 1.2566; catavento(cx + Math.sin(a) * 9, cz + Math.cos(a) * 9, 4.6 + (i % 2) * 1.6, CONF[i], CONF[(i + 2) % 6]); banco(cx + Math.sin(a + .63) * 7.4, cz + Math.cos(a + .63) * 7.4, a + .63 + PI); } portico('PRAÇA DOS CATA-VENTOS', cx, cz + 14, 0, 9, y, '#7a55c7'); for (const [a, b] of [[-12, -12], [12, -12], [-12.5, 11]]) tree(cx + a, cz + b, .95); for (let i = 0; i < 8; i++) moeda(cx + Math.sin(i * .785) * 6, cz + Math.cos(i * .785) * 6, y);
}
function escola(cx, cz) { // a escola de surfe é uma prancha gigante com telhado
  calcada(cx, cz, '#e9dcc4'); const g = chunk(cx, cz), y = PAV; g.bot(cx, y, cz - 4, 16, 4, 9, '#49c6e5'); g.bot(cx, y + 4, cz - 4, 17.4, .4, 10.4, '#fffaf0'); g.box(cx, y + 5.6, cz - 4, 18, .24, 12, '#ff8a5c', { rx: -.12, fx: [7, 9] }); boxS(cx, cz - 4, 16, 9, 0, y + 4.4); boxS(cx, cz - 4, 17.6, 11, y + 4.9, y + 6, { bounce: 15 }); g.box(cx, y + 1.3, cz + .55, 2.2, 2.6, .1, '#2b2440'); g.box(cx - 5, y + 2, cz + .55, 3.4, 1.7, .08, '#8fd3ea'); g.box(cx + 5, y + 2, cz + .55, 3.4, 1.7, .08, '#8fd3ea'); placa('ESCOLA DE SURFE', cx, y + 3.6, cz + .62, 0, 7);
  g.sph(cx + 10.6, y + 4.4, cz + 7, 1.15, 4.4, .24, '#ff5d9d', { seg: 20 }); g.sph(cx + 10.6, y + 4.4, cz + 7.1, .3, 4.1, .2, '#fffaf0', { seg: 14 }); cylS(cx + 10.6, cz + 7, .9, 0, y + 8); for (let i = 0; i < 6; i++) { const x = cx - 10 + i * 1.7; g.sph(x, y + 1.35, cz + 9.6, .34, 1.35, .09, CONF[i], { seg: 13, rx: -.16 }); } g.bar([cx - 11, y + 1.2, cz + 9.4], [cx - .6, y + 1.2, cz + 9.4], .06, '#8a5a3a', { seg: 5 }); boxS(cx - 5.8, cz + 9.5, 10.6, .5, 0, y + 2, { vaza: 1 }); palm(cx - 13, cz + 5, 6.4, y); palm(cx + 13, cz - 12, 7, y);
}
function recreio() {
  PISO.c = '#efe3d0'; const X = [[-1424.5, 0], [-1459.5, 0], [-1505, 1], [-1541, 1]];
  X.forEach(([x], i) => { if (i !== 1) casario(x, -3); else quadra(x, -3, 6.2, 9); casario(x, 33); if (i === 0) escola(x, 118); else if (i === 1) praca(x, 118); else quadra(x, 118, 6.2, 12.4); casario(x, 81); }); PISO.c = '#ddd8d2';
  // do lado do mato: chácaras e um campinho de terra
  casario(-1424, -56); casario(-1508, -56); { const x = -1464, z = -58, g = chunk(x, z); g.quad(x, CITY + .04, z, 34, 24, '#d9a86a', { fx: [10] }); for (const [a, b, w, d] of [[0, 0, .2, 24], [-16.9, 0, .2, 24], [16.9, 0, .2, 24], [0, -11.9, 34, .2], [0, 11.9, 34, .2]]) g.quad(x + a, CITY + .055, z + b, w, d, '#fff6e2'); for (const s of [-1, 1]) { for (const e of [-1, 1]) { g.cyl(x + s * 16.8, CITY + 1.2, z + e * 2.4, .09, 2.4, '#fff', { seg: 7 }); cylS(x + s * 16.8, z + e * 2.4, .14, 0, CITY + 2.4); } g.bar([x + s * 16.8, CITY + 2.4, z - 2.4], [x + s * 16.8, CITY + 2.4, z + 2.4], .09, '#fff', { seg: 7 }); } objeto('bola', x, z, CITY, 0, '#fff'); AREIA.campinho = [x - 15, x + 15, z - 10, z + 10, 'q']; }
  nuvemDeArvores(70, -1600, -1352, -440, -84, (a, b) => semRua(a, b, 3) && !push({ x: a, z: b }, 2.2, H(a, b), 3), 1.15); nuvemDeArvores(14, -1630, -1604, -20, 120, () => 1, 1.1);
  placaV('RECREIO DOS MIAUS', -1412, 158.5, PI, 7); FROTA.push(['buggy', -1448, 158, 1.57], ['bike', -1412, 157, 1.57], ['moto', -1390, -14, 1.57], ['patinete', -1520, 157, 1.57], ['jetski', -1440, 214, 0], ['carro', -1300, -14, 1.57], ['cisne', -1150, 50, 1.57]);
}
function pontal() { // a pedra no fim da praia, com escadinha e mirante
  const { x, z } = PONTAL, P = [[x, z - 33], [x, z - 28], ...caracol(x, z, 25.5, PI, 1, 8)]; escadaria(P, 2.4); const y = H(x, z), g = chunk(x, z); g.cyl(x, y + .08, z, 6.4, .24, '#e9dcc4', { seg: 26, fx: [10] }); cylS(x, z, 6.4, y - 2, y + .2); banco(x, z + 3.6, PI, y + .2); banco(x + 3.6, z, -Q, y + .2); lamp(x - 4, z + 2, y + .2); for (let i = 0; i < 6; i++) moeda(x + Math.sin(i * 1.05) * 4, z + Math.cos(i * 1.05) * 4, y + .2); placaV('PEDRA DO PONTAL', x + 8, 166, PI, 6);
}
// ---------- Bosque da Barra: mata fechada, com um corredor onde ninguém plantou nada ----------
export const ENTRADA = { x: BRUXA_P[0][0], z: AV - 9 };
function arvoreDaMata(x, z, s, c) { const g = chunk(x, z), y = H(x, z), t = R(); g.f('V_troncoL', x, y, z, [1.12 * s, s * 1.32, 1.12 * s], pk(['#7f5d48', '#8c6850', '#735140']), { ry: t * 30, fica: 1 }); { const e = (t < .72 ? 1.18 : .92) * s; copa(g, 0, x, y - .2 * s, z, [e, s * (t < .72 ? 1.36 : 1.55), e], c, t * 50, 0, 1); } cylS(x, z, .42 * s, y - 1, y + 3 * s); cylS(x, z, 1.6 * s, y + 3 * s, y + 6 * s, { copa: 1 }); ARV.push({ x, z, y, h: 4.2 * s, R: 1.9 * s, t: .42 * s, k: 'copa' }); }
function bosque() {
  const { x0, x1, z0, z1 } = BOSQUE_B, V = ['#2f7d45', '#3a8f4a', '#27693c', '#4a9f4e', '#357f52'], cel = new Map(), livre = (x, z, m) => { const i = Math.floor(x / 5), j = Math.floor(z / 5); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of cel.get((i + a) * 9999 + j + b) || []) if (Math.hypot(q[0] - x, q[1] - z) < m) return false; return true; }, poe = (x, z) => { const k = Math.floor(x / 5) * 9999 + Math.floor(z / 5); (cel.get(k) || cel.set(k, []).get(k)).push([x, z]); };
  for (let t = 0, n = 0; t < 22000 && n < 1650; t++) { const x = lerp(x0, x1, R()), z = lerp(z0, z1 - 2, R()), d = trilhaD(x, z); if (d < 5.6 || z > AV - 15 && Math.abs(x - ENTRADA.x) > 30 && R() < .5) continue; const perto = d < 34; if (!perto && R() < .6) continue; if (!livre(x, z, d < 16 ? 2.7 : perto ? 3.3 : 4.6)) continue; poe(x, z); n++; arvoreDaMata(x, z, (perto ? .95 : 1) + R() * .55, pk(V)); }
  for (let i = 0; i < 260; i++) { const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()), d = trilhaD(x, z); if (d < 4.6 || d > 34) continue; moita(x, z, .8 + R() * 1.1, pk(['#3a8f4a', '#4a9f4e', '#2f7d45'])); }
  for (let i = 0; i < 60; i++) { const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()), d = trilhaD(x, z), g = chunk(x, z), y = H(x, z); if (d < 4.4 || d > 24) continue; g.cyl(x, y + .16, z, .07, .32, '#fff6e2', { seg: 6 }); g.half(x, y + .3, z, .26, .2, .26, pk(['#ff5d5d', '#e8743a', '#b06bea']), { seg: 9 }); }
  // de dia, a entrada é só um banquinho, uma placa e mato fechado
  const { x, z } = ENTRADA; placaV('BOSQUE DA BARRA', x + 15, z - 1.5, 0, 7); placaV('BOSQUE DA BARRA', -1062, AV - 10, 0, 7); banco(x + 8.6, z - .4, 0, CITY); lamp(x + 11, z, CITY); { const y = H(CLAREIRA.x, CLAREIRA.z), g = chunk(CLAREIRA.x, CLAREIRA.z); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, px = CLAREIRA.x + Math.sin(a) * 9, pz = CLAREIRA.z + Math.cos(a) * 9; g.cyl(px, y + .2, pz, .1, .4, '#fff6e2', { seg: 6 }); g.half(px, y + .36, pz, .36, .28, .36, i % 2 ? '#ff5d5d' : '#b06bea', { seg: 10 }); } } // roda de cogumelos na clareira
}
function rotasR() {
  ROTAS.push(['onibus', '#ff8a3c', ida([[-1002, AV], [-1540, AV]], 3), 9.4], ['taxi', '#ffd23a', ida([[-1002, AV], [-1540, AV]], 3), 9.8], ['carro', '#7bcf6a', ida([[-1002, AV], [-1540, AV]], 3), 9.6], ['fusca', '#ff9cc4', ida([[-1006, ORLA], [-1552, ORLA]], 2.7), 9.2], ['carro', '#49c6e5', ida([[-1006, ORLA], [-1552, ORLA]], 2.7), 9.4]);
}
export function buildRecreio() { for (const f of [ruas, reserva, recreio, pontal, bosque, rotasR]) { if (f !== rotasR) despeja(); f(); } }
// as pás são bonecos soltos: giram com o vento
let pas = null; const mk = v => { const m = G.fazPeca(g => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.at(0, 0, 0, 0); g.box(Math.sin(a) * v.s * .62, Math.cos(a) * v.s * .62, .02 * (i % 2), v.s * .42, v.s * 1.1, .06, i % 2 ? v.c : v.d, { rz: -a + .3 }); } g.sph(0, 0, .1, v.s * .2, v.s * .2, .14, '#fffaf0', { seg: 10 }); }); m.position.set(v.x, v.y - .2, v.z + .3); return m; };
export function updateRecreio(dt, vento) { const p = G.pl.p, on = p.x < -1300 && p.x > -1700 && !G.emCasa(); if (on && !pas) { pas = VENTOS.map(mk); pas.forEach(m => G.world.add(m)); } if (!pas) return; pas.forEach((m, i) => { m.visible = on; if (on) m.rotation.z += dt * VENTOS[i].v * vento; }); }

