// Balanços de verdade: sente, pegue embalo na hora certa e, se quiser, pule lá do alto.
import { T, Geo, WORLD, THIN, clamp, damp, rnd, pick, seeded } from './ink.js';
import { chunk, cylS, caixaS, root } from './world.js';
import { G, store } from './state.js';
import { SH, spawn, burst, pow, speak, confetti } from './fx.js';
import { pl, setPos, setFace, dismount } from './player.js';
import { makePerson } from './chars.js';
import { randomLook, offer } from './life.js';
import { conduz, stopDrive } from './games.js';
import { addFish } from './cats.js';

// B: um conjunto { x, y, z, ry, h: altura do travessão, L: corda, A: assentos { s: lado, a: ângulo, w: velocidade, quem } }
export const B = []; const LS = .8, TETO = 1.42, MM = new T.Matrix4(), QQ = new T.Quaternion(), EU = new T.Euler(), VV = new T.Vector3(), UM = new T.Vector3(1, 1, 1);
export function balanco(x, z, y, ry = 0, o = {}) {
  const h = o.h || 3.5, n = o.n || 2, c = o.c || '#e8433f', w = n * 1.1 + .2, g = chunk(x, z), k = h / 3.4, r = .1 * k; g.at(x, y, z, ry);
  for (const s of [-1, 1]) { for (const q of [-1, 1]) { g.bar([s * w, 0, q * 1.2 * k], [s * w, h, 0], r, c, { seg: 7 }); caixaS(x, z, ry, s * w, q * 1.05 * k, .28, .34, y - 1, y + 1.5, { vaza: 1 }); } g.bar([s * w, h * .34, -.8 * k], [s * w, h * .34, .8 * k], r * .7, c, { seg: 5 }); g.sph(s * w, h + .1, 0, r * 1.9, r * 1.9, r * 1.9, '#ffd447', { seg: 8 }); }
  g.bar([-w, h, 0], [w, h, 0], r, c, { seg: 7 }); g.quad(0, .03, 0, n * 2, h * 1.5, o.chao || '#d9b98a', { fx: [5], sl: 1 }); if (o.extra) o.extra(g, h, w); g.off();
  const b = { x, y, z, ry, h, L: h - .72, A: [], o }; for (let i = 0; i < n; i++) b.A.push({ s: (i - (n - 1) / 2) * 2.2, a: 0, w: 0, quem: null, v: rnd(9) }); B.push(b); return b;
}
let inst, linha; const todos = [];
export function buildBalancos() {
  const g = new Geo(); for (const s of [-.36, .36]) g.bar([s, 0, 0], [s, -1, 0], .022, '#4a5168', { seg: 5 }); g.box(0, -1, 0, .92, .1, .44, '#ffd447'); g.box(0, -.965, 0, .8, .04, .34, '#fff0b8');
  for (const b of B) for (const a of b.A) todos.push([b, a]); const q = g.build(); inst = new T.InstancedMesh(q, WORLD.main, todos.length); linha = new T.InstancedMesh(q, THIN.line, todos.length); linha.instanceMatrix = inst.instanceMatrix; inst.frustumCulled = linha.frustumCulled = false; inst.castShadow = true; root.add(inst, linha);
  const r = seeded(31); for (const b of B) if (b.A.length > 1 && r() < .8) b.kid = 1; // quase sempre tem criança num deles
}
const lugar = (b, a, L = b.L) => { const c = Math.cos(b.ry), s = Math.sin(b.ry), f = Math.sin(a.a) * L; return [b.x + a.s * c + f * s, b.y + b.h - Math.cos(a.a) * L, b.z - a.s * s + f * c]; };
const eu = { b: null, a: null, t: 0, pico: 0, ceu: 0, alto: 0, voo: null };
function senta(b, a) {
  if (pl.veh) dismount(0); Object.assign(eu, { b, a, t: 0, pico: 0, ceu: 0, forca: 0, lado: 1 }); a.quem = 'eu'; a.a = .12; a.w = 0; G.pose = 'piloto'; pl.st = 'brinquedo'; pl.yaw = b.ry; G.sfx.puf(); G.did('passeio'); if (G.marca('dif', 'balanco')) store();
  G.cam.yaw = b.ry + Math.PI + .75; G.cam.pitch = .16; const C = G.cam, alvo = new T.Vector3(b.x, b.y + b.h * .5, b.z), lk = alvo.clone();
  C.over = (dt, cam) => { const D = b.L * (innerHeight > innerWidth ? 2.5 : 1.75) + 3.4, k = Math.cos(C.pitch), p = pl.p; lk.x = damp(lk.x, alvo.x + (p.x - alvo.x) * .45, 5, dt); lk.y = damp(lk.y, alvo.y + (p.y - alvo.y) * .3, 5, dt); lk.z = damp(lk.z, alvo.z + (p.z - alvo.z) * .45, 5, dt); cam.position.set(lk.x + Math.sin(C.yaw) * k * D, Math.max(b.y + .5, lk.y + Math.sin(C.pitch) * D + .4), lk.z + Math.cos(C.yaw) * k * D); cam.lookAt(lk); if (Math.abs(cam.fov - 60) > .1) { cam.fov = 60; cam.updateProjectionMatrix(); } };
  if (G.marca('dica', 'balanco')) G.ui.caption('Toque em Embalar quando o balanço estiver lá atrás. A seta azul pula!');
  conduz(dt => dirige(dt), () => { a.quem = null; G.cam.over = null; eu.b = null; const s = Math.sin(b.ry), c = Math.cos(b.ry), [x, , z] = lugar(b, { s: a.s, a: 0 }); if (!eu.pula) setPos(x + s * 1.9, b.y + .1, z + c * 1.9, b.ry); });
}
function dirige(dt) {
  const { b, a } = eu, I = G.input, gg = 13 / b.L; eu.t += dt; eu.forca = Math.max(0, eu.forca - dt); if (G.freeze > 0) return 0;
  // o embalo vale mais no ponto certo: lá atrás, na hora de começar a descer
  const A = Math.sqrt(a.a * a.a + a.w * a.w / gg), certo = a.w > -.28 && (A < .2 || a.a < -.3 * A); eu.certo = certo; let f = 0; if (Math.abs(I.y) > .3) f = Math.sign(I.y) * (a.w * I.y >= -.05 ? 1.15 : .25);
  a.w += (-gg * Math.sin(a.a) + f) * dt; a.w *= Math.exp(-.055 * dt); a.a += a.w * dt; if (Math.abs(a.a) > TETO) { a.a = Math.sign(a.a) * TETO; a.w *= -.12; }
  const lado = Math.sign(a.w); if (lado !== eu.lado && Math.abs(a.a) > .2) { eu.lado = lado; eu.pico = Math.abs(a.a); G.sfx.nota(Math.min(3, Math.floor(eu.pico * 2.8))); if (eu.pico > 1.28) ceu(b); else if (eu.pico > .85 && Math.random() < .4) { setFace('feliz', .8); speak(pick(['Uhuuu!', 'Mais alto!', 'Tô voando!', 'Iupiii!']), () => pl.p, { dy: 1.9, l: 1.2, who: 'eu' }); } }
  const [x, y, z] = lugar(b, a); pl.p.set(x, y - .3, z); pl.yaw = b.ry; pl.tilt = -a.a * .92; pl.bank = 0; if (Math.abs(a.w) * b.L > 5.5 && Math.random() < dt * 16) spawn(SH.fumaca, x, y, z, { s: .13, g: 0, l: .5, c: '#fff' });
  offer(certo ? 'AGORA!' : 'Embalar', certo ? 'estrela' : 'pata', .3, () => { if (eu.forca > 0) return; eu.forca = certo ? .9 : .5; const M = Math.min(TETO, A + (certo ? .17 : .03)); a.w = (certo || a.w > 0 ? 1 : -1) * Math.sqrt(Math.max(0, M * M - a.a * a.a) * gg); G.sfx.asa(); if (certo) { burst(SH.estrela, pl.p, 6, { c: ['#ffe25c', '#ff9cd4', '#9fe3ff'], up: 2, s: .22 }); addFish(1); pow(pick(['ISSO!', 'BOA!', 'VAI!']), pl.p, { dy: 2, s: 30 }); } });
  if (I.jumpP) { salta(b, a); return 0; } return 3;
}
function ceu(b) {
  if (eu.ceu++ > 0) return; pow('TOCOU O CÉU!', pl.p, { dy: 2.4, s: 60 }); confetti(pl.p, 60); G.sfx.vence(); setFace('uau', 1.4); addFish(8); if (G.marca('dif', b.o.gigante ? 'infinito' : 'ceu')) store();
}
function salta(b, a) { // sai com a velocidade do balanço; a distância conta do lugar parado até o pé no chão
  const v = a.w * b.L, s = Math.sin(b.ry), c = Math.cos(b.ry), f = v * Math.cos(a.a) * 1.35, u = v * Math.sin(a.a) * 1.1; const p = pl.p.clone(); eu.pula = 1; stopDrive(); eu.pula = 0; setPos(p.x, p.y + .3, p.z, f < -1 ? b.ry + Math.PI : b.ry); pl.v.set(f * s, Math.max(4.5, 4.2 + u), f * c); pl.on = false; pl.air = .2; pl.flap = 1; eu.voo = { b, t: 0, x: f * s, z: f * c }; G.sfx.asa(); if (Math.abs(f) > 4) speak('Láááá vou eu!', () => pl.p, { dy: 1.9, l: 1.1, who: 'eu' });
}
function pousa(dt) {
  const V = eu.voo, I = G.input; V.t += dt; if (V.t < .25 || !pl.on && pl.st === 'livre' && V.t < 9) { const k = Math.exp(-.22 * V.t), l = Math.hypot(I.x, I.y) > .3 ? .35 : 0; pl.v.x += (V.x * k - pl.v.x) * (1 - l); pl.v.z += (V.z * k - pl.v.z) * (1 - l); return; } eu.voo = null; if (V.t >= 9 || pl.st === 'asa') return; const d = Math.hypot(pl.p.x - V.b.x, pl.p.z - V.b.z); if (d < 2.5) return; const m = Math.round(d * 10) / 10, antes = G.save.salto || 0; pow(`${String(m).replace('.', ',')} METROS!`, pl.p, { dy: 2.2, s: 50 }); burst(SH.fumaca, pl.p, 10, { up: 2, s: .35 }); G.sfx.pega(); addFish(Math.min(12, Math.round(d / 1.5)));
  if (m > antes) { G.save.salto = m; if (antes) { G.ui.toast(`Recorde de pulo: ${String(m).replace('.', ',')} metros!`, 'trofeu'); confetti(pl.p, 30); } store(); } if (m >= 8 && G.marca('dif', 'salto')) store();
}
const FALA = ['Me empurra?', 'Aposto que vou mais alto!', 'Olha, sem as mãos! Brincadeira, segura firme!', 'Daqui eu vejo o mar!', 'Mais um pouquinho e eu viro passarinho!'];
let falaT = 6; const longe = b => Math.hypot(b.x - pl.p.x, b.z - pl.p.z);
export function updateBalancos(dt) {
  if (!inst) return; falaT -= dt; let n = 0; if (eu.voo) pousa(dt); if (eu.b && !G.drive) { eu.a.quem = null; eu.b = null; }
  for (const b of B) {
    const d = longe(b); if (d > 95) { if (b.cri && d > 130) { b.cri.m.visible = false; } continue; }
    if (b.kid && !b.cri && d < 80) { const m = makePerson({ ...randomLook(), senta: 1, short: true, belly: false, bigode: false, bolsa: false, x: 0, hs: pick(['curto', 'rabo', 'tranca', 'black']) }, .72); root.add(m); b.cri = { m, a: b.A[0], f: rnd(.55, .95) }; b.A[0].quem = b.cri; b.A[0].a = .6; m.rotation.order = 'YXZ'; }
    b.A.forEach(a => {
      if (a.quem !== 'eu') { const gg = 13 / b.L, V = a.quem; if (V) { const alvo = V.f; a.w += (-gg * Math.sin(a.a) + (Math.abs(a.a) < alvo ? Math.sign(a.w || 1) * .5 : 0)) * dt; a.w *= Math.exp(-.12 * dt); } else { a.w += (-gg * Math.sin(a.a) + Math.sin(G.t * .7 + a.v) * .05) * dt; a.w *= Math.exp(-.5 * dt); // vazio: balança com o vento e com quem encosta
          const [x, y, z] = lugar(b, a), dx = pl.p.x - x, dz = pl.p.z - z; if (dx * dx + dz * dz < .75 && Math.abs(pl.p.y - b.y) < 1.4 && pl.speed > .8 && G.mode === 'jogo') { const s = Math.sin(b.ry), c = Math.cos(b.ry), fr = Math.sin(pl.yaw) * s + Math.cos(pl.yaw) * c; a.w += (Math.sign(fr || 1) * Math.min(3, pl.speed * .5) - a.w) * Math.min(1, dt * 9); } } a.a = clamp(a.a + a.w * dt, -1.3, 1.3); }
      const [x, , z] = lugar(b, a, 0); EU.set(-a.a, b.ry, 0, 'YXZ'); QQ.setFromEuler(EU); VV.set(x, b.y + b.h, z); UM.set(1, b.L, 1); MM.compose(VV, QQ, UM); inst.setMatrixAt(n++, MM);
      if (a.quem && a.quem !== 'eu') { const m = a.quem.m, q = lugar(b, a); m.visible = true; m.position.set(q[0], q[1] - .42, q[2]); m.rotation.set(-a.a * .9, b.ry, 0, 'YXZ'); m.swing.value = 0; if (falaT < 0 && d < 9 && G.mode === 'jogo') { falaT = rnd(9, 15); speak(pick(FALA), () => m.position, { dy: 1.8, who: { m } }); } }
    });
    if (G.mode !== 'jogo' || G.drive || G.mission && G.mission.busy || pl.st !== 'livre' && pl.st !== 'veiculo' || d > 6 || Math.abs(pl.p.y - b.y) > 1.6) continue;
    let m = null, md = 2.3; for (const a of b.A) if (!a.quem) { const [x, , z] = lugar(b, { s: a.s, a: 0 }), l = Math.hypot(x - pl.p.x, z - pl.p.z); if (l < md) { md = l; m = a; } } if (m) offer('Balançar', 'pata', 1.4, () => senta(b, m));
  }
  inst.count = linha.count = n; inst.instanceMatrix.needsUpdate = true;
}
G.balanca = () => eu; // para o robô de teste
