// O castelo voador de Niterói por fora: chão de verdade, pista de nuvem, porta que brilha e a nuvem-elevador para quem não tem avião.
import { T, Geo, inkMats, SS, clamp, lerp, rnd } from './ink.js';
import { H, cylS, boxS } from './world.js';
import { G, store } from './state.js';
import { pl, setPos, setFace, startGlider, endGlider } from './player.js';
import { SH, spawn, burst, pow, speak } from './fx.js';
import { offer } from './life.js';
import { part } from './play.js';
import { conduz, stopDrive } from './games.js';
import { entraReino } from './reino.js';
export const CAMPO = { x: 764, z: -178, y: 1.2 }, DECK = 62, K = { obj: null, cai: 0, real: false, v: 0, fica: 0 }; // K.obj: o desenho do castelo (quem cria é a história)
export const RAMPA_R = { x: 952, z: -139 }; // de onde se pula de asa-delta, no alto do morro do Roncador
export const surge = v => v >= 1 ? 1 : v <= 0 ? .001 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2; // cresce, passa um tiquinho do tamanho e assenta
G.pinosMais = put => put('lugar', 'coroa', 'Castelo invisível', RAMPA_R.x, RAMPA_R.z, (G.save.marcas.dif || []).includes('reino') ? 'Ele aparece para quem voa: pule de asa-delta aqui do alto ou passe perto de avião. A porta leva ao Reino de Nuvem.' : 'Dizem que há um castelo invisível no céu. Ele só aparece para quem voa: pule de asa-delta do alto do morro do Roncador!', { r: 1.2, c: '#c39bff' });
const near = (x, z) => Math.hypot(x - pl.p.x, z - pl.p.z), PISTA_Z = [13, 47], CHAO = { x: CAMPO.x + 35, z: CAMPO.z + 20 }, CAIS = { x: CAMPO.x + 8.6, z: CAMPO.z + 27 };
const S = []; let ligado = 1, elev = null, porta = null, viagem = 0, emCima = 0;

// a = 1: roxo, do Barão · a = 0: rosa, depois que o espirro passou
export function desenhaCastelo(a) {
  const g = new Geo(), c = a ? '#6a49b0' : '#fff0f8', d = a ? '#4b3787' : '#d9a0cc', n1 = a ? '#d9c9ff' : '#ffe0f0', n2 = a ? '#c4b0f2' : '#ffd0e6'; g.cyl(0, -1, 0, 13, 2, a ? '#8f7bea' : '#ffb8d8', { seg: 30 }); g.cone(0, -8, 0, 12, 13, d, { rx: Math.PI, seg: 14 });
  for (let i = 0; i < 16; i++) { const t = i / 16 * 6.28, r = 12.9 + (i % 3) * .7; if (Math.cos(t) > .82) continue; g.sph(Math.sin(t) * r, -2 - (i % 2) * 1.4, Math.cos(t) * r, 3.4, 2, 3.4, i % 3 ? n1 : '#ffffff', { seg: 9 }); } for (let i = 0; i < 9; i++) { const t = i * .7; g.sph(Math.sin(t) * 7, -6 - (i % 3), Math.cos(t) * 7, 3.4, 2.8, 3.4, n2, { seg: 8 }); }
  const torre = (x, z, r, h, t) => { g.cyl(x, h / 2, z, r, h, c, { seg: 14, top: .88 }); g.tor(x, h, z, r * .95, .3, '#ffd447', { rx: 1.57, seg: 16 }); g.cone(x, h + r * 1.1, z, r * 1.2, r * 2.4, t, { seg: 14 }); for (let k = 0; k < 3; k++) g.sph(x + Math.sin(k * 1.2 - 1.2) * r * .93, h * .6, z + Math.cos(k * 1.2 - 1.2) * r * .93, .5, .8, .2, '#ffe25c', { seg: 8, ry: k * 1.2 - 1.2, fx: [13] }); };
  torre(0, -7, 3.6, 12, '#ff5d9d'); torre(-7.5, -4, 2.2, 7.5, '#49c6e5'); torre(7.5, -4, 2.2, 8.5, '#49c6e5'); if (a) { g.sph(0, 8, -3.2, 1.2, 1.4, 1.5, '#fbb9a0', { seg: 12 }); for (const s of [-1, 1]) { g.sph(s * .8, 7.3, -3, .7, .6, .8, '#fbb9a0', { seg: 9 }); g.sph(s * 1.5, 10, -3.8, .55, .7, .2, '#ff5d5d', { seg: 8, fx: [13] }); g.bar([s * .4, 6.8, -2.6], [s * 2.6, 6.6, -3.2], .24, '#8a5bd0', { seg: 7 }); } } else for (const s of [-1, 1]) { g.sph(s * .7, 8.6, -3.7, .9, .9, .3, '#ff5d9d', { seg: 12 }); g.cone(0, 7.6, -3.72, 1.5, 1.8, '#ff5d9d', { rx: Math.PI, seg: 12, rz2: .3 }); }
  // porta: arco dourado e um redemoinho de luz
  g.box(0, .25, -2.6, 5, .5, 2.4, '#fff6e2'); for (const s of [-1, 1]) { g.cyl(s * 1.75, 2.2, -3.1, .34, 4.4, '#ffd447', { seg: 9 }); g.cyl(s * 10.5, 1.2, 4, .25, 2.4, '#ffd447', { seg: 6 }); g.sph(s * 10.5, 2.7, 4, .6, .6, .6, '#c9f0ff', { seg: 9, fx: [13] }); } let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI, q = [-Math.cos(t) * 1.75, 4.4 + Math.sin(t) * 1.3, -3.1]; if (p) g.bar(p, q, .32, '#ffd447', { seg: 7 }); p = q; } g.sph(0, 2.7, -3.25, 1.6, 2.7, .16, '#a77bff', { seg: 20, fx: [13] }); g.sph(0, 2.7, -3.17, 1.15, 2, .16, '#ff8fd0', { seg: 18, fx: [13] }); g.sph(0, 2.7, -3.09, .7, 1.3, .16, '#ffe25c', { seg: 16, fx: [13] }); g.sph(0, 2.7, -3.02, .32, .66, .16, '#ffffff', { seg: 12, fx: [13] });
  // pista de nuvem, com faixas e luzinhas
  const [z0, z1] = PISTA_Z; for (let i = 0; i < 8; i++) for (const s of [-1, 0, 1]) g.sph(s * 4.1, -2.1 - (i % 2) * .4, z0 + 1 + i * 4.6, 3.3, 1.7, 3.5, s ? n1 : n2, { seg: 9 }); g.box(0, -.32, (z0 - 2 + z1) / 2, 12, .64, z1 - z0 + 2, '#ffffff'); for (const s of [-1, 1]) { g.box(s * 5.4, .01, (z0 + z1) / 2, .4, .04, z1 - z0, '#ff8fc0', { sl: 1 }); for (let i = 0; i < 8; i++) { g.cyl(s * 6.1, .2, z0 + 1.5 + i * 4.5, .12, .5, '#ffd447', { seg: 6 }); g.sph(s * 6.1, .55, z0 + 1.5 + i * 4.5, .24, .24, .24, i % 2 ? '#ffe25c' : '#8fe3ff', { seg: 8, fx: [13] }); } } for (let i = 0; i < 6; i++) g.box(0, .01, z0 + 5 + i * 5, .5, .04, 2.6, '#c9b2f2', { sl: 1 });
  // cabide com a asa-delta na ponta da pista, e o cais da nuvem-elevador
  g.at(-4.6, 0, z1 - 4, 0); g.cyl(0, 1, 0, .1, 2, '#8a5a3a', { seg: 6 }); g.quad(0, 2.1, 0, 3, 1.7, '#ff6b4a', { fx: [7, 1, 3] }); g.off(); g.box(7, -.3, 27, 3, .6, 3.4, '#fff6e2'); for (const s of [-1, 1]) g.sph(7.6, .5, 27 + s * 1.9, .3, .3, .3, '#ff8fc0', { seg: 8, fx: [13] });
  return g;
}
export const malha = a => { const m = desenhaCastelo(a).mesh(inkMats({ width: 1.6, uni: { uFogR: { value: new T.Vector2(330, 1100) } } })); m.castShadow = false; return m; };

function liga(on) { if (ligado === on) return; ligado = on; for (const s of S) { s.y0 = on ? s.a : -99; s.y1 = on ? s.b : -98; } }
export function buildCastelo() {
  const { x, z } = CAMPO, cil = (a, b, r, y0, y1, o) => S.push(cylS(x + a, z + b, r, DECK + y0, DECK + y1, { ceu: 1, ...o })), cxa = (a, b, w, d, y0, y1, o) => S.push(boxS(x + a, z + b, w, d, DECK + y0, DECK + y1, { ceu: 1, ...o }));
  cil(0, 0, 13, -2.4, 0); cil(0, 0, 8.6, -13, -1); cxa(0, (PISTA_Z[0] - 2 + PISTA_Z[1]) / 2, 12, PISTA_Z[1] - PISTA_Z[0] + 2, -1.6, 0); cxa(7, 27, 3, 3.4, -1, 0); cxa(0, -2.6, 5, 2.4, -.5, .5); cil(0, -7, 3.7, 0, 12.2); cil(0, -7, 3, 12, 17); for (const s of [-1, 1]) { cil(s * 7.5, -4, 2.3, 0, s < 0 ? 7.6 : 8.6); cil(s * 7.5, -4, 1.9, s < 0 ? 7.5 : 8.5, s < 0 ? 11 : 12); cil(s * 1.75, -3.1, .36, 0, 5); cil(s * 10.5, 4, .28, 0, 2.6); }
  for (const s of S) { s.a = s.y0; s.b = s.y1; } liga(0);
  elev = part(g => { for (let i = 0; i < 7; i++) g.sph(Math.sin(i * .9) * 1.15, -.1 + (i % 2) * .1, Math.cos(i * .9) * 1.15, .95, .6, .95, i % 2 ? '#fffafd' : '#ffe0f0', { seg: 9 }); g.sph(0, 0, 0, 1.5, .5, 1.5, '#fffafd', { seg: 12 }); for (const s of [-1, 1]) { g.sph(s * .38, .16, 1.9, .1, .15, .06, '#17121f', { seg: 7 }); g.sph(s * .75, -.02, 1.8, .2, .13, .06, '#ff9cc4', { seg: 7 }); } g.sph(0, .02, 1.98, .12, .06, .05, '#17121f', { seg: 7 }); }); elev.position.set(CHAO.x, H(CHAO.x, CHAO.z) + .7, CHAO.z); G.world.add(elev);
  porta = part(g => { for (const s of [-1, 1]) g.cyl(s * 1.75, 2.2, 0, .34, 4.4, '#ffd447', { seg: 9 }); let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI, q = [-Math.cos(t) * 1.75, 4.4 + Math.sin(t) * 1.3, 0]; if (p) g.bar(p, q, .32, '#ffd447', { seg: 7 }); p = q; } g.sph(0, 2.7, -.1, 1.6, 2.7, .16, '#a77bff', { seg: 20, fx: [13] }); g.sph(0, 2.7, 0, 1.1, 2, .16, '#ff8fd0', { seg: 18, fx: [13] }); g.sph(0, 2.7, .1, .6, 1.2, .16, '#ffe25c', { seg: 14, fx: [13] }); }); porta.position.set(CHAO.x, H(CHAO.x, CHAO.z), CHAO.z); porta.visible = false; G.world.add(porta);
}
const chaoPorta = () => G.save.hist === 5; // entre o tombo do castelo e o fim da história, só a porta sobrou, em pé no gramado
const voltaCima = () => { emCima = 1; setPos(CAMPO.x, DECK + .05, CAMPO.z + 2.4, 0); pl.on = true; G.cam.yaw = Math.PI; G.cam.pitch = .3; }, voltaChao = () => { const x = CHAO.x, z = CHAO.z + 3.4; setPos(x, H(x, z) + .1, z, 0); pl.on = true; G.cam.yaw = Math.PI; };
export const entraCastelo = f => entraReino(chaoPorta() ? voltaChao : voltaCima, f);

function sobe(paraCima) {
  if (viagem) return; viagem = 1; let t = 0; const a = paraCima ? [CHAO.x, H(CHAO.x, CHAO.z) + .7, CHAO.z] : [CAIS.x + 1.4, DECK - .3, CAIS.z], b = paraCima ? [CAIS.x + 1.4, DECK - .3, CAIS.z] : [CHAO.x, H(CHAO.x, CHAO.z) + .7, CHAO.z]; let chegou = 0; G.sfx.boing(); speak(paraCima ? 'Segure na fofura! Lá vamos nós!' : 'Descendo... sem pressa!', () => elev.position, { dy: 2.6, who: elev, l: 2.4 });
  conduz(dt => {
    t += dt; const T_ = 7.5, k = SS(0, 1, clamp(t / T_, 0, 1)), y = SS(0, 1, clamp(paraCima ? t / T_ * 1.12 : (t - .6) / T_ * 1.08, 0, 1)); elev.position.set(lerp(a[0], b[0], k) + Math.sin(t * 1.7) * .3 * Math.sin(k * 3.14), lerp(a[1], b[1], paraCima ? y : k), lerp(a[2], b[2], paraCima ? k * k : y)); elev.rotation.y = Math.sin(t * .8) * .3; pl.p.set(elev.position.x, elev.position.y + .42, elev.position.z); pl.yaw = paraCima ? -1.57 : .4; pl.tilt = 0; pl.bank = Math.sin(t * 2) * .05;
    G.cam.yaw += ((paraCima ? 1.1 : 3.4) - G.cam.yaw) * Math.min(1, dt); G.cam.pitch += (.18 - G.cam.pitch) * Math.min(1, dt); if (Math.random() < dt * 14) spawn(SH.fumaca, elev.position.x + rnd(-1.4, 1.4), elev.position.y - .5, elev.position.z + rnd(-1.4, 1.4), { vy: -1, g: 0, s: .4, l: 1.2, c: '#fff' }); if (t >= T_ + .2) { chegou = 1; stopDrive(); } return 0;
  }, () => { viagem = 0; if (!chegou) { elev.position.set(CHAO.x, H(CHAO.x, CHAO.z) + .7, CHAO.z); emCima = 0; return; } emCima = paraCima ? 1 : 0; if (paraCima) { setPos(CAIS.x - 2.6, DECK + .05, CAIS.z, -1.57); G.ui.caption('O castelo do Barão! A porta está brilhando...'); G.marca('dif', 'castelo'); store(); } else voltaChao(); pl.on = true; });
}
// ---------- invisível: só aparece para quem voa por perto ----------
let brilho = 0;
function aparece(dt, D) {
  const p = pl.p, luta = G.mission && G.mission.historia && G.mission.cap === 4, voa = pl.st === 'asa' || pl.st === 'aviao' || pl.st === 'heli' || p.y > 24 && !pl.on && (G.drive || pl.glide || pl.veh), em = p.y > DECK - 14 && D < 75; if (luta) { K.v = 1; K.fica = 5; return; } if (G.noReino) return; if (chaoPorta()) { K.v = K.fica = 0; return; }
  if (viagem || em || voa && D < 240) { if (K.fica <= 0 && !em) { G.sfx.sino(); setFace('uau', 1.6); pow('PLIM!', { x: CAMPO.x, y: DECK + 6, z: CAMPO.z }, { s: 90, dy: 8, c: '#ff8fd0' }); brilho = 1.6; if (G.mode === 'jogo' && !G.mission) { G.ui.caption(pl.st === 'asa' || pl.st === 'aviao' && !G.bicho ? 'Um castelo invisível! Ele só aparece para quem voa. Toque em “Pousar no castelo”!' : 'Um castelo invisível! Ele só aparece para quem voa.'); G.hint = { x: CAMPO.x, y: DECK, z: CAMPO.z + 20, t: 30 }; } } K.fica = 5; } else K.fica -= dt;
  if (em && !viagem) K.v = 1; /* quem já está em cima nunca cai pelo chão invisível */ const ia = K.v; K.v = clamp(K.v + dt * (K.fica > 0 ? .75 : -1.1), 0, 1); if (ia > .3 && K.v <= .3 && K.fica <= 0 && D < 260) { burst(SH.fumaca, { x: CAMPO.x, y: DECK, z: CAMPO.z }, 26, { v: 14, up: 6, s: 2.4, c: '#ffe0f0' }); if (G.hint && G.hint.y === DECK) G.hint = null; }
  brilho -= dt; if (brilho > 0 && D < 260) for (let i = 0; i < 3; i++) { const a = rnd(6.28), r = rnd(6, 26); spawn(SH.estrela, CAMPO.x + Math.sin(a) * r, DECK + rnd(-8, 18), CAMPO.z + 12 + Math.cos(a) * r, { vy: rnd(-1, 3), g: 0, s: rnd(.8, 1.8), l: 1.4, c: ['#ffe25c', '#ff8fd0', '#c39bff', '#8fe3ff'][i] }); }
}
export function updateCastelo(dt) {
  const o = K.obj, D = near(CAMPO.x, CAMPO.z); aparece(dt, D); K.real = !!(o && o.visible && K.v > .95 && D < 200 && !K.cai && !G.noReino); liga(K.real && !(G.mission && G.mission.historia && G.mission.cap === 4) ? 1 : 0); if (!elev || G.noReino) return; const perto = D < 260, p = pl.p; elev.visible = perto && o && (o.visible || viagem) && !chaoPorta(); porta.visible = perto && chaoPorta(); if (!perto) return;
  if (!viagem) { const alto = ligado && p.y > DECK - 12, q = alto ? [CAIS.x + 1.4, DECK - .3, CAIS.z] : [CHAO.x, H(CHAO.x, CHAO.z) + .7, CHAO.z]; if (alto !== !!emCima) { emCima = alto ? 1 : 0; elev.position.set(...q); } elev.position.y = q[1] + Math.sin(G.t * 1.8) * .12; elev.rotation.y += (Math.atan2(p.x - elev.position.x, p.z - elev.position.z) - elev.rotation.y) * Math.min(1, dt * 2); }
  if (G.mode === 'jogo' && !G.mission && !G.drive && pl.st === 'asa' && ligado && near(CAMPO.x, CAMPO.z + 20) < 190 && p.y > 24) offer('Pousar no castelo', 'coroa', .05, pousaDeAsa);
  if (G.mode !== 'jogo' || G.mission || G.passando || pl.st !== 'livre' || pl.veh) return;
  if (near(RAMPA_R.x, RAMPA_R.z) < 9 && p.y > 35 && !(G.save.marcas.dif || []).includes('castelo') && G.marca('dica', 'rampaCastelo')) G.ui.caption('Tem um brilho estranho no céu, ali na frente... Pule de asa-delta para descobrir o que é!');
  if (chaoPorta()) { if (near(CHAO.x, CHAO.z) < 1.5) entraCastelo(); else if (near(CHAO.x, CHAO.z) < 26 && G.marca('dica', 'porta')) G.ui.caption('O castelo caiu, mas a porta ficou em pé! Tem luz saindo dela...'); return; }
  if (!ligado) return; if (p.y < DECK - 12) { if (near(CHAO.x, CHAO.z) < 3.6) offer('Subir ao castelo', 'nuvem', .1, () => sobe(1)); return; }
  if (Math.hypot(p.x - CAMPO.x, p.z - CAMPO.z + 2.4) < 1.5 && Math.abs(p.y - DECK) < 2) return entraCastelo(); if (near(CAIS.x + 1.4, CAIS.z) < 3.4) offer('Descer de nuvem', 'nuvem', .1, () => sobe(0)); else if (Math.hypot(p.x - CAMPO.x + 4.6, p.z - CAMPO.z - PISTA_Z[1] + 4) < 3) offer('Voar de asa-delta', 'asa', .1, () => { pl.yaw = .5; G.cam.yaw = .5 + Math.PI; setPos(CAMPO.x, DECK + .4, CAMPO.z + PISTA_Z[1] - 1, .5); startGlider(); });
}
// ---------- o avião pousa sozinho na pista de nuvem ----------
export const daPouso = () => ligado && Math.hypot(pl.p.x - CAMPO.x, pl.p.z - CAMPO.z - 20) < 78 && pl.p.y > 26;
// ---------- a asa-delta também pousa ----------
function pousaDeAsa() {
  const f = pousoAuto(.4); let ok = 0; G.ui.toast('Pista de nuvem à vista! Pouso automático.', 'nuvem'); G.hint = null; conduz(dt => { G.cam.yaw += Math.atan2(Math.sin(pl.yaw + Math.PI - G.cam.yaw), Math.cos(pl.yaw + Math.PI - G.cam.yaw)) * Math.min(1, dt * 2.4); if (Math.random() < dt * 20) spawn(SH.estrela, pl.p.x + rnd(-3, 3), pl.p.y + 2, pl.p.z, { c: '#ffe25c', s: .3, g: 0, l: .8 }); const fim = f(dt), v = pl.sp; if (fim) { ok = 1; stopDrive(); } return v; },
    () => { endGlider(); pl.tilt = pl.bank = 0; if (ok) chegouPouso('asa'); });
}
export function pousoAuto(h = .95) {
  const p = pl.p, z1 = CAMPO.z + PISTA_Z[1], a = p.clone(), v = new T.Vector3(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)).multiplyScalar(38).add(a), b = new T.Vector3(CAMPO.x, DECK + 1.6, z1 + 3), c = new T.Vector3(CAMPO.x, DECK + 13, z1 + 58), C = new T.CubicBezierCurve3(a, new T.Vector3(v.x, Math.max(a.y, DECK + 10), v.z), c, b), L = Math.max(60, C.getLength()), q = new T.Vector3(); let u = 0, sp = 21, st = 0;
  return dt => { // devolve true quando parou
    if (!st) { u += dt * sp / L; C.getPoint(Math.min(1, u), q); const dx = q.x - p.x, dz = q.z - p.z, y = q.y - p.y; if (dx * dx + dz * dz > 1e-5) { const w = Math.atan2(dx, dz), e = Math.atan2(Math.sin(w - pl.yaw), Math.cos(w - pl.yaw)); pl.bank += (clamp(-e / Math.max(dt, .001) * .35, -.8, .8) - pl.bank) * Math.min(1, dt * 4); pl.yaw += e * Math.min(1, dt * 9); pl.tilt += (clamp(-Math.atan2(y, Math.hypot(dx, dz)), -.5, .5) - pl.tilt) * Math.min(1, dt * 5); } p.copy(q); if (u >= 1) { st = 1; G.sfx.puf(); burst(SH.fumaca, p, 14, { y: -.7, s: .6, c: '#fff' }); } }
    else { sp = Math.max(0, sp - dt * 13); p.z -= sp * dt; p.x += (CAMPO.x - p.x) * Math.min(1, dt * 3); p.y += (DECK + h - p.y) * Math.min(1, dt * 8); pl.yaw += Math.atan2(Math.sin(Math.PI - pl.yaw), Math.cos(Math.PI - pl.yaw)) * Math.min(1, dt * 6); pl.bank += -pl.bank * Math.min(1, dt * 6); pl.tilt += -pl.tilt * Math.min(1, dt * 6); if (sp <= 0) return true; } pl.sp = sp; return false; };
}
export const VAGA_C = { x: CAMPO.x + 2.9, y: DECK + .95, z: CAMPO.z + 21, yaw: 0 };
export function chegouPouso(de) { setPos(CAMPO.x - .6, DECK + .05, CAMPO.z + 17.4, Math.PI); pl.on = true; G.cam.yaw = 0; pow('POUSO NAS NUVENS!', pl.p, { dy: 2.4 }); G.marca('dif', 'castelo'); if (G.marca('dif', de ? 'asacast' : 'pousocast')) { G.ganha(20, de ? 'Pousou de asa-delta no castelo!' : 'Pousou no castelo voador!'); G.ui.caption('A porta do castelo está brilhando. O que será que tem lá dentro?'); } store(); }
