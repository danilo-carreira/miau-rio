// Trem do Miau: da Central, ao lado do Centro, até Madureira, parando nos bairros. Com cancela nas ruas que cruzam o trilho.
import { T, Geo, WORLD, THIN, inkMats, clamp, damp, rnd, pick } from './ink.js';
import { CITY, chunk, boxS, cylS, placa, root, MOEDAS } from './world.js';
import { G, store } from './state.js';
import { pl, setPos, dismount } from './player.js';
import { SH, spawn, burst, pow } from './fx.js';
import { offer, PARE } from './life.js';
import { conduz, stopDrive } from './games.js';
import { addFish } from './cats.js';
import { say } from './audio.js';
export const ZT = -508, PARADAS = [['Central', 30, 'CENTRAL DO MIAU'], ['Quinta da Boa Vista', -140, 'QUINTA DA BOA VISTA'], ['Méier', -430, 'MÉIER'], ['Piedade', -590, 'PIEDADE'], ['Madureira', -740, 'MADUREIRA']];
const X0 = 62, X1 = -884, CRUZ = [-104, -384, -476, -614, -706, -844], L = 13.4, N = 3, PISO = CITY + 1.12, ZP = -503.4;
let comp, bracos, bracosL; const S = { x: 30, v: 0, dir: -1, i: 0, wait: 6, on: 0, fecha: CRUZ.map(() => 0), sinoT: 0 };
function vagao(g, z0, ponta) { // comprido em z; as janelas usam o desenho de vidro
  const A = '#fff6e2', B = '#e8433f', C = '#2d7fc4'; if (!ponta.length) { // o vagão do meio é aberto, com bancos, para ver a paisagem
    g.box(0, .52, z0, 2.4, .4, L - 2, '#3b3442'); g.box(0, .98, z0, 3.2, .2, L - .7, '#c98f58'); g.box(0, 3.5, z0, 3.2, .24, L - .6, C); for (const s of [-1, 1]) { g.box(s * 1.56, 1.36, z0, .12, .62, L - .7, B); g.box(s * 1.56, 1.7, z0, .16, .08, L - .7, '#ffd447'); for (let i = 0; i < 6; i++) g.cyl(s * 1.54, 2.55, z0 - 6 + i * 2.4, .06, 1.8, '#fffaf0', { seg: 5 }); for (const z of [-4.2, -3.1, 3.1, 4.2]) g.cyl(s * .85, .36, z0 + z, .36, .2, '#5b606e', { rz: Math.PI / 2, seg: 12 }); } for (let i = 0; i < 5; i++) { g.box(-.72, 1.5, z0 - 4.8 + i * 2.4, 1.2, .1, .8, '#ffd447'); g.box(.72, 1.5, z0 - 4.8 + i * 2.4, 1.2, .1, .8, '#ffd447'); g.box(0, 1.25, z0 - 4.8 + i * 2.4, 2.6, .5, .1, '#e8a63a'); } return; }
  g.box(0, 2, z0, 3.2, 2.7, L - .7, A); g.box(0, 1.15, z0, 3.26, .5, L - .68, B); g.box(0, 3.05, z0, 3.26, .3, L - .68, C); g.box(0, 3.5, z0, 2.7, .36, L - 1.2, '#d9dee8'); g.box(0, .52, z0, 2.4, .4, L - 2, '#3b3442');
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const z = z0 - 4.9 + i * 1.96; if (i === 1 || i === 4) { g.box(s * 1.62, 1.95, z, .08, 2.1, 1.3, C); g.box(s * 1.66, 2.3, z, .06, .9, .96, '#bfe9f5', { fx: [4] }); } else g.box(s * 1.62, 2.3, z, .07, .95, 1.4, '#bfe9f5', { fx: [4] }); } for (const z of [-4.2, -3.1, 3.1, 4.2]) g.cyl(s * .85, .36, z0 + z, .36, .2, '#5b606e', { rz: Math.PI / 2, seg: 12 }); }
  for (const p of ponta) { const z = z0 + p * (L / 2 - .3); g.box(0, 2.35, z, 2.7, 1.1, .1, '#33506f'); g.box(0, 1.15, z, 3, .6, .16, B); for (const s of [-1, 1]) { g.sph(s * 1, 1.25, z + p * .08, .26, .26, .1, '#fff6c9', { seg: 10, fx: [4] }); g.cone(s * .95, 3.95, z - p * .7, .4, .8, B, { seg: 5 }); g.sph(s * .5, 2.35, z + p * .06, .2, .3, .05, '#fff', { seg: 10 }); g.sph(s * .5, 2.32, z + p * .1, .09, .18, .04, '#17121f', { seg: 8 }); } g.sph(0, 1.9, z + p * .08, .14, .1, .08, '#ff9cc4', { seg: 8 }); }
}
export function buildTrem() {
  for (let x = X1 + 17; x < X0 + 4; x += 34) { const g = chunk(x, ZT), a = 34.05; g.quad(x, CITY + .022, ZT, a, 5.4, '#a89c92', { fx: [6] }); for (const s of [-1, 1]) g.box(x, CITY + .13, ZT + s * .85, a, .14, .12, '#7d879f'); for (let i = 0; i < 17; i++) { const q = x - 16 + i * 2; if (CRUZ.some(c => Math.abs(c - q) < 5.4)) continue; g.box(q, CITY + .06, ZT, .46, .07, 2.7, '#8a5a3a'); } }
  for (const x of [X0 + 3, X1 - 1]) { const g = chunk(x, ZT); g.bot(x, CITY, ZT, .8, 1.5, 3.4, '#e8433f', { fx: [7, 1, 2] }); boxS(x, ZT, 1, 3.6, 0, CITY + 1.6); }
  PARADAS.forEach(([, x, n], i) => { // plataforma coberta, com rampa nas duas pontas
    for (let k = -1; k <= 1; k++) { const g = chunk(x + k * 13, ZP); g.bot(x + k * 13, CITY - .2, ZP, 13.04, PISO - CITY + .2, 4, '#d9d2c4', { fx: [10] }); g.box(x + k * 13, PISO + .02, ZP - 1.75, 13.04, .05, .34, '#ffd447'); g.box(x + k * 13, PISO + 3.7, ZP + .2, 12.4, .2, 4.4, i % 2 ? '#2d7fc4' : '#e8433f'); for (const s of [-4, 4]) { g.cyl(x + k * 13 + s, PISO + 1.8, ZP + 1.2, .13, 3.7, '#fffaf0', { seg: 7 }); cylS(x + k * 13 + s, ZP + 1.2, .16, PISO, PISO + 3.6); } g.at(x + k * 13, PISO, ZP + 1.5, Math.PI); g.box(0, .48, 0, 2.6, .12, .6, '#d98b4a'); g.box(0, .95, -.3, 2.6, .5, .1, '#d98b4a'); g.off(); boxS(x + k * 13, ZP + 1.5, 2.6, .7, PISO, PISO + .54); }
    boxS(x, ZP, 39, 4, 0, PISO); boxS(x, ZP + .2, 38, 4.4, PISO + 3.6, PISO + 3.85, { roof: 1 }); for (const s of [-1, 1]) { const g = chunk(x + s * 21, ZP); for (let q = 0; q < 5; q++) g.bot(x + s * (19.8 + q * .8), CITY - .2, ZP, .82, (PISO - CITY) * (1 - q / 5) + .2, 4, q % 2 ? '#e6dfd0' : '#d9d2c4'); boxS(x + s * 21.5, ZP, 4, 4, 0, PISO, { tp: a => CITY + (PISO - CITY) * clamp(1 - (Math.abs(a - x) - 19.5) / 4, 0, 1) }); } placa(n, x, PISO + 3.1, ZP - 1.9, Math.PI, 8); placa(n, x, PISO + 4.6, ZP + 2.5, 0, 9); for (let q = -3; q <= 3; q++) MOEDAS.push([x + q * 4.6, PISO + .9, ZP]); });
  const g = new Geo(); vagao(g, L, [1]); vagao(g, 0, []); vagao(g, -L, [-1]); for (const s of [-.5, .5]) g.box(0, 1, s * L, 1.6, 1.4, .8, '#3b3442'); comp = g.mesh(inkMats({ width: 1.2 })); comp.rotation.y = Math.PI / 2; root.add(comp);
  // cancelas
  for (const x of CRUZ) for (const s of [-1, 1]) { const px = x + s * 6, pz = ZT + s * 4.6, k = chunk(px, pz); k.cyl(px, CITY + 1.3, pz, .13, 2.6, '#fffaf0', { seg: 7 }); k.bot(px, CITY, pz, .6, 1.1, .6, '#ffd447'); k.box(px, CITY + 2.7, pz, 1.1, .24, .12, '#2b2a38', { rz: .78 }); k.box(px, CITY + 2.7, pz, 1.1, .24, .12, '#fffaf0', { rz: -.78 }); cylS(px, pz, .4, 0, CITY + 2.4); }
  const b = new Geo(); b.box(4.6, 0, 0, 9.4, .16, .1, '#ffffff', { fx: [7, 1, 9] }); b.sph(0, 0, 0, .24, .24, .2, '#e8433f', { seg: 9 }); b.box(-.7, 0, 0, .8, .34, .2, '#e8433f'); const q = b.build(); bracos = new T.InstancedMesh(q, WORLD.main, CRUZ.length * 2); bracosL = new T.InstancedMesh(q, THIN.line, CRUZ.length * 2); bracosL.instanceMatrix = bracos.instanceMatrix; bracos.frustumCulled = bracosL.frustumCulled = false; root.add(bracos, bracosL); poeBracos();
}
const M = new T.Matrix4(), QT = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), U1 = new T.Vector3(1, 1, 1);
function poeBracos() { let n = 0; CRUZ.forEach((x, i) => { for (const s of [-1, 1]) { E.set(0, s > 0 ? Math.PI : 0, (1 - S.fecha[i]) * 1.35, 'YXZ'); P.set(x + s * 6, CITY + 1.05, ZT + s * 4.6); M.compose(P, QT.setFromEuler(E), U1); bracos.setMatrixAt(n++, M); } }); bracos.instanceMatrix.needsUpdate = true; }
const parado = () => S.v < .05 && S.wait > 0, meio = L * N / 2;
function embarca() {
  if (pl.veh) dismount(0); S.on = 1; S.wait = Math.min(S.wait, 2.4); pl.st = 'brinquedo'; G.pose = 'piloto'; G.did('passeio'); G.sfx.apito(); if (G.marca('dif', 'trem')) { addFish(5); store(); } const C = G.cam; C.yaw = .5; C.pitch = .2; const lk = new T.Vector3(S.x, CITY + 3, ZT);
  C.over = (dt, c) => { const D = innerHeight > innerWidth ? 19 : 15, k = Math.cos(C.pitch); lk.x = S.x; lk.y = CITY + 2.6; lk.z = ZT; c.position.set(lk.x + Math.sin(C.yaw) * k * D, Math.max(CITY + 1.2, lk.y + Math.sin(C.pitch) * D), lk.z + Math.cos(C.yaw) * k * D); c.lookAt(lk); if (Math.abs(c.fov - 62) > .1) { c.fov = 62; c.updateProjectionMatrix(); } };
  G.ui.caption(`Próxima estação: ${PARADAS[prox()][0]}!`); say(`Próxima estação: ${PARADAS[prox()][0]}`);
  conduz(() => { pl.p.set(S.x, PISO + .22, ZT + .75); pl.yaw = 0; pl.tilt = pl.bank = 0; if (parado()) offer('Descer aqui', 'pe', .3, desce); if (G.input.jumpP && parado()) desce(); return 0; }, () => { S.on = 0; G.cam.over = null; const k = PARADAS.reduce((a, q) => Math.abs(q[1] - S.x) < Math.abs(a[1] - S.x) ? q : a); setPos(clamp(S.x, k[1] - 16, k[1] + 16), PISO + .05, ZP, 0); G.cam.yaw = 0; });
}
const prox = () => { const n = S.i + (S.dir < 0 ? 1 : -1); return n < 0 ? 1 : n >= PARADAS.length ? PARADAS.length - 2 : n; };
function desce() { const n = PARADAS[S.i][0]; stopDrive(); G.sfx.sino(); G.ui.toast(`Estação ${n}!`, 'mapa'); if (G.marca('trem', n)) { addFish(3); store(); } }
export function updateTrem(dt) {
  if (!comp) return; const p = pl.p;
  if (S.wait > 0) { S.wait -= dt; S.v = 0; if (S.wait <= 0) { const n = prox(); S.dir = n > S.i ? -1 : 1; S.alvo = n; if (Math.abs(p.x - S.x) < 60 && Math.abs(p.z - ZT) < 50) G.sfx.apito(); if (S.on) { G.ui.caption(`Próxima estação: ${PARADAS[n][0]}!`); say(`Próxima estação: ${PARADAS[n][0]}`); } } }
  else { const x1 = PARADAS[S.alvo][1], d = Math.abs(x1 - S.x), lim = Math.min(19, Math.sqrt(2 * 3.4 * d) + .3); S.v += clamp(lim - S.v, -9 * dt, 3.2 * dt); if (d <= S.v * dt + .05) { S.x = x1; S.v = 0; S.i = S.alvo; S.wait = S.on ? 8 : 9; if (S.on) { G.sfx.sino(); G.ui.caption(`Estação ${PARADAS[S.i][0]}. Quer descer aqui?`); } } else S.x += Math.sign(x1 - S.x) * S.v * dt; }
  comp.position.set(S.x, CITY + .06 + (S.v > 2 ? Math.abs(Math.sin(G.t * 11)) * .03 : 0), ZT); comp.visible = Math.hypot(S.x - p.x, ZT - p.z) < 330;
  // cancelas descem quando o trem vem chegando
  PARE.length = 0; let mudou = 0; CRUZ.forEach((x, i) => { const vem = S.v > .5 && (S.x - x) * S.dir < 0 && Math.abs(S.x - x) < 62 + meio || Math.abs(S.x - x) < meio + 7 && S.v > .3; const a = damp(S.fecha[i], vem ? 1 : 0, vem ? 2.6 : 1.8, dt); if (Math.abs(a - S.fecha[i]) > .0005) mudou = 1; S.fecha[i] = a; if (a > .3) { PARE.push([x + 2.7, ZT + 5], [x - 2.7, ZT - 5], [x - 2.7, ZT + 5], [x + 2.7, ZT - 5]); S.sinoT -= dt; if (S.sinoT < 0 && Math.hypot(p.x - x, p.z - ZT) < 40) { S.sinoT = .55; G.sfx.nota(2); } } }); if (mudou) poeBracos();
  // o trem empurra de leve quem está no caminho
  if (!S.on && !G.drive && p.y < CITY + 3.6 && Math.abs(p.z - ZT) < 2.3 && Math.abs(p.x - S.x) < meio + .6 && (pl.st === 'livre' || pl.st === 'veiculo')) { const l = p.z > ZT ? 1 : -1, forte = S.v > 1.5; p.z = ZT + l * 2.35; if (forte) { pl.v.set(S.dir * 5, 7, l * 11); pl.sp = 0; pl.on = false; pl.air = .3; pl.flap = 1; if (!(S.bum > G.t)) { S.bum = G.t + 1.5; pow('FOOOM!', p, { dy: 2, s: 54, c: '#ffd447' }); G.sfx.bibi('trem'); G.cam.shake = .5; burst(SH.estrela, p, 10, { c: '#ffe25c' }); } } }
  if (S.v > 6 && Math.random() < dt * 7 && Math.abs(p.x - S.x) < 90) spawn(pick([SH.folha, SH.fumaca]), S.x - S.dir * meio + rnd(-1, 1), CITY + .4, ZT + rnd(-2, 2), { vx: S.dir * 3, vy: rnd(1, 3), vz: rnd(-3, 3), g: 3, s: .22, l: 1.1, c: '#fff' });
  if (G.mode === 'jogo' && !G.drive && pl.st === 'livre' && !(G.mission && G.mission.busy) && Math.abs(p.z - ZP) < 3.2 && p.y > PISO - .4 && p.y < PISO + 2) { const k = PARADAS.findIndex(q => Math.abs(q[1] - p.x) < 20); if (k >= 0) { if (parado() && S.i === k && S.wait > .6) offer('Embarcar no trem', 'bonde', .5, embarca); else offer('Chamar o trem', 'bonde', 2, () => chama(k)); } }
}
function chama(k) { const de = k ? 1 : -1; G.sfx.apito(); S.i = k ? k - 1 : 1; S.alvo = k; S.dir = -de; S.x = PARADAS[k][1] + de * 95; S.wait = 0; S.v = 14; G.ui.toast('Lá vem o trem!', 'bonde'); }
G.trem = S;
