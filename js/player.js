// Movimento da heroína, câmera e animação.
import { T, U, clamp, lerp, damp, angDiff, rnd } from './ink.js';
import { H, waterAt, ground, push, blocked, borda, ladeira, PONTE, ponteY } from './world.js';
import { G } from './state.js';
import { spawn, burst, pow, SH } from './fx.js';
import { VEH, makeGlider, ESC } from './chars.js';
import { corpo, pof } from './fisica.js';
export function avisa(r) { if (!r || G.t - (pl.edgeT || -9) < 5) return; pl.edgeT = G.t; G.sfx.ops(); pow('EPA! FIM DA PÁGINA!', pl.p, { l: 1.8 }); }
const tmp = new T.Vector3(), GR = 25; let glider = null;
export const pl = G.pl;

// guia: passo automático ao cruzar uma porta · segue: depois dela, o dedo que já estava no controle continua valendo
export function moveDir() { if (G.guia) return G.guia; const { x, y } = G.input, c = Math.cos(G.cam.yaw), s = Math.sin(G.cam.yaw), S = G.segue; if (S) { const m = Math.min(1, Math.hypot(x, y)), d = angDiff(S.a, Math.atan2(x, y)); if (m < .15 || Math.abs(d) > .8) G.segue = null; else return [Math.sin(S.w - d) * m, Math.cos(S.w - d) * m, m]; } return [c * x - s * y, -s * x - c * y, Math.min(1, Math.hypot(x, y))]; }
export function setPos(x, y, z, yaw) { pl.p.set(x, y, z); pl.v.set(0, 0, 0); pl.chao = null; pl.desl = pl.esc = pl.cai = 0; if (yaw !== undefined) { pl.yaw = yaw; G.cam.yaw = yaw + Math.PI; } G.trail.length = 0; }
export function mount(v) { pl.veh = v; v.rider = 1; pl.st = 'veiculo'; pl.p.set(v.x, v.y, v.z); pl.yaw = v.yaw; pl.sp = 0; pl.v.set(0, 0, 0); G.hero.root.add(v.mesh); v.mesh.scale.setScalar(ESC / G.hero.root.scale.x); v.mesh.position.set(0, 0, 0); v.mesh.rotation.set(0, 0, 0); G.did('veic'); G.marca('veic', v.k); G.sfx.puf(); pow({ kart: 'MIAU-VRUM!', moto: 'VRUUUM!', carro: 'BORA!', buggy: 'UHUU!', trice: 'MUUUF!', miauzao: 'MIAAAU!', nariz: 'AAATCHIM!' }[v.k] || 'OBA!', pl.p); }
export function dismount(hop = 1) { const v = pl.veh; if (!v) return; pl.veh = null; v.rider = 0; G.world.add(v.mesh); v.mesh.scale.setScalar(ESC); v.x = pl.p.x; v.z = pl.p.z; v.y = pl.p.y; v.yaw = pl.yaw; if (!VEH[v.k].water && H(v.x, v.z) < waterAt(v.x, v.z) - .4 || VEH[v.k].water && H(v.x, v.z) > waterAt(v.x, v.z) - .3) { v.x = v.hx; v.z = v.hz; v.yaw = v.hy; } v.y = VEH[v.k].water ? waterAt(v.x, v.z) - .1 : ground(v.x, v.z, v.y + 1).y; v.mesh.position.set(v.x, v.y, v.z); v.mesh.rotation.set(0, v.yaw, 0); pl.st = 'livre'; if (hop) { pl.p.x += Math.cos(pl.yaw) * 1.1; pl.p.z -= Math.sin(pl.yaw) * 1.1; pl.v.y = 6; pl.on = false; pl.air = .3; } }
export function startGlider() { glider = glider || makeGlider(); G.hero.root.add(glider); glider.scale.setScalar(ESC / G.hero.root.scale.x); pl.st = 'asa'; pl.v.set(0, 5, 0); pl.sp = 15; pl.on = false; pl.p.y += 1.5; G.sfx.asa(); pow('VUUUSH!', pl.p, { s: 46 }); }
function endGlider() { if (glider) glider.removeFromParent(); pl.st = 'livre'; pl.v.set(0, 2, 0); }
export function board(c) { if (pl.veh) dismount(0); pl.st = 'carona'; pl.ride = c; c.on = 1; pl.v.set(0, 0, 0); G.sfx.apito(); G.did('passeio'); G.marca('carona', c.id); }
export function alight(jump) { const c = pl.ride; if (!c) return; c.on = 0; pl.ride = null; pl.st = 'livre'; pl.on = false; if (jump) { pl.v.set(0, 10, 0); pl.air = .2; pl.flap = 1; } else { const e = c.exit(); setPos(e[0], e[1], e[2]); } }
const jumpV = () => 10.2 * (G.pow.pulo > 0 ? 1.65 : 1);
export function bounce(v, s) { pl.v.y = v * (G.pow.pulo > 0 ? 1.2 : 1); pl.on = false; pl.air = .12; pl.flap = 1; pl.squash = 1; G.did('mola'); G.sfx.boing(); pow('BOING!', pl.p, { dy: .4 }); burst(SH.fumaca, pl.p, 5, { y: .1, up: 2, s: .25 }); }

export function updatePlayer(dt) {
  const p = pl.p, v = pl.v, I = G.input; let [dx, dz, mag] = moveDir(); if (G.freeze > 0) { mag = 0; I.jumpP = false; } const gr = GR * (G.pow.lua > 0 ? .33 : 1); pl.glide = false; pl.squash = Math.max(0, pl.squash - dt * 3);
  if (G.drive) return finish(dt, G.drive(dt)); // surfe e avião dirigem sozinhos
  if (pl.st === 'carona') { const c = pl.ride; const s = c.seat(); p.set(s[0], s[1], s[2]); pl.yaw = s[3]; if (I.jumpP) alight(true); return finish(dt, 0); }
  if (pl.st === 'asa') {
    pl.yaw -= I.x * dt * 1.35; pl.bank = damp(pl.bank || 0, I.x * .5, 4, dt); const up = I.y; pl.sp = damp(pl.sp, 15 - up * 5, 1.2, dt); v.y = damp(v.y, -1.7 + up * (up > 0 ? 3.4 * pl.sp / 15 : 5), 1.6, dt); p.x += Math.sin(pl.yaw) * pl.sp * dt; p.z += Math.cos(pl.yaw) * pl.sp * dt; p.y += v.y * dt; avisa(borda(p)); G.cam.yaw = lerp(G.cam.yaw, G.cam.yaw + angDiff(G.cam.yaw, pl.yaw + Math.PI), 1 - Math.exp(-2.2 * dt));
    if (Math.random() < dt * 14) spawn(SH.fumaca, p.x + rnd(-3, 3), p.y + 2, p.z + rnd(-1, 1), { s: .14, g: 0, l: .6 }); const y = Math.max(ground(p.x, p.z, p.y).y, waterAt(p.x, p.z) - .3); if (p.y <= y + .1 || push(p, .5, p.y, 1.6, .2) || I.jumpP) { p.y = Math.max(p.y, y); endGlider(); G.sfx.puf(); } return finish(dt, pl.sp);
  }
  const wl = waterAt(p.x, p.z), depth = wl - H(p.x, p.z), V = pl.veh ? VEH[pl.veh.k] : null, boost = G.pow.turbo > 0 ? 1.45 : 1; let speed = 0;
  if (V) {
    const tgt = V.v * boost * mag; let want = mag > .1 ? Math.atan2(dx, dz) : pl.yaw; const d = angDiff(pl.yaw, want); const hard = Math.abs(d) > 2 && pl.sp > 5; pl.sp = damp(pl.sp, hard ? 2 : tgt, tgt > pl.sp ? 1.7 : 2.6, dt); const tr = clamp(d, -1, 1) * V.turn * clamp(pl.sp / 4 + .35, 0, 1); pl.yaw += tr * dt; pl.bank = damp(pl.bank || 0, -tr * .12 * (V.big ? .5 : 1), 6, dt); v.x = Math.sin(pl.yaw) * pl.sp; v.z = Math.cos(pl.yaw) * pl.sp; speed = pl.sp;
    if (V.water) { const nx = p.x + v.x * dt * 6, nz = p.z + v.z * dt * 6; if (H(nx, nz) > waterAt(nx, nz) - .35) { pl.sp *= .5; v.x = v.z = 0; } }
  } else if (pl.st === 'nado') { const s = 5.4 * boost * mag; v.x = damp(v.x, dx / (mag || 1) * s, 4, dt); v.z = damp(v.z, dz / (mag || 1) * s, 4, dt); if (mag > .1) pl.yaw += angDiff(pl.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 7); speed = Math.hypot(v.x, v.z); }
  else { let s = (mag < .45 ? 3 * mag / .45 : lerp(3, 7.8, (mag - .45) / .55)) * boost; pl.corre = G.dom(2) && mag > .92 ? Math.min(1, (pl.corre || 0) + dt / 1.1) : 0; s *= 1 + .44 * clamp(pl.corre * 2 - 1, 0, 1); if (I.jump && !pl.on && v.y < 0) s = Math.max(s, (G.dom(5) ? 12.5 : 9.6) * mag * boost); const k = pl.on ? 12 : 4; v.x = damp(v.x, mag ? dx / mag * s : 0, k, dt); v.z = damp(v.z, mag ? dz / mag * s : 0, k, dt); if (mag > .08) pl.yaw += angDiff(pl.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 11); speed = Math.hypot(v.x, v.z); }
  // ---------- montanha: encosta íngreme se escala, e escalar cansa ----------
  const pe = !V && pl.st === 'livre', chaoNu = pe && pl.on && !pl.chao && p.y > 2.4, [ax, az, S] = chaoNu ? ladeira(p.x, p.z) : [0, 0, 0]; let sobe_ = 0; pl.fol ??= 1;
  if (chaoNu && S > (pl.esc || pl.cai ? .84 : .98)) {
    const ux = ax / S, uz = az / S, forte = G.save.ronc && G.save.ronc.ok; if (!pl.esc && !pl.cai) { pl.esc = 1; pl.ex = v.x * .4; pl.ez = v.z * .4; if (G.marca('dica', 'escalar')) G.ui.caption('Que íngreme! Escalar gasta fôlego. Descanse nas pedras planas!'); }
    if (pl.fol <= 0 && !pl.cai) { pl.cai = 1; pl.caiT = 0; pl.esc = 0; pl.csp = 1; G.sfx.ops(); pow('ESCORREGUEI!', p, { dy: 1.7, s: 44, c: '#ff9d2e' }); setFace('uau', 1.2); }
    if (pl.cai && (pl.caiT += dt) > 1.7) { pl.cai = 0; pl.esc = 1; pl.fol = .42; pl.ex = pl.ez = 0; pow('SEGUREI!', p, { dy: 1.7, s: 36 }); G.sfx.puf(); }
    if (pl.cai) { pl.csp = damp(pl.csp, 8.5, 1.8, dt); const l = dx * uz - dz * ux; v.x = -ux * pl.csp + uz * l * 3.4; v.z = -uz * pl.csp - ux * l * 3.4; pl.yaw += angDiff(pl.yaw, Math.atan2(-ux, -uz)) * Math.min(1, dt * 12); I.jumpP = false; if (Math.random() < dt * 26) spawn(SH.fumaca, p.x + rnd(-.3, .3), p.y + .1, p.z + rnd(-.3, .3), { s: .2, g: -1, l: .5 }); }
    else { const m = mag > .08 ? mag : 0, u = m ? (dx * ux + dz * uz) / m : 0, sp = m * (u > .1 ? 2.9 : u < -.3 ? 3.8 : 2.6) / Math.sqrt(1 + (S * u) ** 2); pl.ex = damp(pl.ex, m ? dx / m * sp : 0, 10, dt); pl.ez = damp(pl.ez, m ? dz / m * sp : 0, 10, dt); if (S > 3.3 && u > 0) pl.ex = pl.ez = 0; v.x = pl.ex; v.z = pl.ez;
      pl.fol -= (m ? u > 0 ? lerp(.07, .108, u) * (S > 1.7 ? 1.15 : 1) * m : .045 * m : .01) * (U.uWet.value > .5 ? 1.35 : 1) * (forte ? .4 : 1) * dt; pl.yaw += angDiff(pl.yaw, Math.atan2(ux, uz)) * Math.min(1, dt * 9); speed = 0; pl.passo = (pl.passo || 0) + Math.hypot(v.x, v.z) * dt; if (pl.passo > .55) { pl.passo = 0; G.sfx.passo(); spawn(SH.fumaca, p.x + rnd(-.3, .3), p.y + rnd(.1, .8), p.z + rnd(-.3, .3), { s: .13, g: 3, l: .5 }); }
      if (I.jumpP) { if (pl.fol < .16) { I.jumpP = false; G.sfx.ops(); } else { pl.fol -= forte ? .08 : .17; const h = m ? 1 : 0; sobe_ = 1; v.x += (m ? dx / m : ux) * 2.6 * h; v.z += (m ? dz / m : uz) * 2.6 * h; } } }
  } else if (pe && pl.on) { if (pl.cai) { pl.cai = 0; pl.fol = Math.max(pl.fol, .3); G.sfx.puf(); if (pl.chao && pl.chao.apoio) pow('UFA!', p, { dy: 1.6, s: 36 }); } pl.esc = 0; pl.fol = Math.min(1, pl.fol + dt * (pl.chao && pl.chao.apoio ? .75 : .5)); }
  else if (!pe) { pl.esc = pl.cai = 0; pl.fol = Math.min(1, pl.fol + dt * .5); }
  // escadaria: ritmo firme, passo que bate no degrau e uma ajudinha para não cair pela beirada
  const es = pe && pl.on && pl.chao && pl.chao.escada; pl.degrau = es ? 1 : 0; if (es && mag > .2) { const [sx, sz, cx, cz] = es, m = (v.x * sx + v.z * sz) / (Math.hypot(v.x, v.z) || 1); if (Math.abs(m) > .72) { const l = (cx - p.x) * sz - (cz - p.z) * sx; v.x += sz * l * dt * 26; v.z -= sx * l * dt * 26; } if (m > .3) { v.x *= .985; v.z *= .985; } }
  // escorregador: a rampa leva a criança até lá embaixo
  const cs = pl.on && pl.chao; if (cs && cs.desce && !V && pl.st === 'livre' && p.y > cs.fim) {
    const [sx, sz] = cs.desce, t = clamp((cs.eixo[0] - p.x) * sz - (cs.eixo[1] - p.z) * sx, -.7, .7); if (!(pl.desl > 0)) { G.sfx.boing(); pow('UHUUU!', p, { dy: 1.4, s: 44, c: '#5fd3ee' }); setFace('feliz', 2); } pl.desl = Math.min(1, (pl.desl || 0) + dt * 3); speed = damp(Math.max(0, v.x * sx + v.z * sz), 9.5, 2.6, dt); v.x = sx * speed + sz * t * 5; v.z = sz * speed - sx * t * 5; pl.yaw += angDiff(pl.yaw, Math.atan2(sx, sz)) * Math.min(1, dt * 14); if (Math.random() < dt * 20) spawn(SH.estrela, p.x, p.y + .2, p.z, { c: '#fff', s: .16, g: 1, l: .4 });
  } else pl.desl = Math.max(0, (pl.desl || 0) - dt * 3.5);
  // pulo, bater asas e planar
  if (I.jumpP) { if (pl.st === 'nado') { v.y = 9; p.y += .3; pl.st = 'livre'; pl.on = false; pl.flap = 1; splash(p); } else if (pl.on || pl.air < .12) { if (!(V && V.water)) { v.y = jumpV() * (V ? .85 : sobe_ ? .82 : 1); pl.on = false; pl.air = .2; pl.squash = .6; G.sfx.pulo(); burst(SH.fumaca, p, 3, { y: .05, up: 1.5, s: .2 }); } } else if (pl.flap > 0 && !V) { pl.flap--; v.y = jumpV() * .82; G.sfx.asa(); pl.wing = 1; burst(SH.estrela, p, 6, { c: ['#ffd1e6', '#d7c2ff', '#c2e6ff'], up: 1, s: .2, g: 3 }); } }
  if (!pl.on && pl.st !== 'nado') { v.y -= gr * dt; const cai = G.dom(5) ? -1.6 : -2.3; if (I.jump && v.y < cai && !V) { v.y = damp(v.y, cai, 12, dt); pl.glide = true; } v.y = Math.max(v.y, -30); }
  // andar com ladeira
  const h0 = H(p.x, p.z); let mx = v.x * dt, mz = v.z * dt; const L = Math.hypot(mx, mz);
  if (L > 1e-5) { const h1 = H(p.x + mx / L * .5, p.z + mz / L * .5), sl = (h1 - h0) / .5; if (pl.on && !ground(p.x, p.z, p.y).s) { if (pl.esc || pl.cai) { /* a escalada já fez a conta */ } else if (sl > (V && pl.veh.k !== 'miauzao' ? 1.02 : 2.1)) { mx = mz = 0; pl.sp *= .6; } else if (sl > 0) { const f = 1 / (1 + sl * .42); mx *= f; mz *= f; } } p.x += mx; p.z += mz; }
  if (!V) push(p, .38, p.y, 1.4); else { const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw); let f = 0; for (const [d, r] of corpo(pl.veh.k)) { const q = { x: p.x + s * d, z: p.z + c * d }, a = q.x, b = q.z; if (push(q, r, p.y, 1.4)) { p.x += q.x - a; p.z += q.z - b; f = Math.max(f, -((q.x - a) * s + (q.z - b) * c) * Math.sign(pl.sp) / (L || 1)); } } if (f > .75 && pl.sp > 6) { pof(p.x + s, p.y, p.z + c, pl.sp); pl.sp *= -.3; } else if (f > 0) pl.sp *= 1 - .5 * Math.min(1, f); }
  avisa(borda(p));
  // chão, água, molas; na ponte o guarda-corpo segura de lado
  const g = ground(p.x, p.z, p.y, pl.on ? .65 : .25), gy = g.y; pl.chao = g.s; if (p.x > 203 && p.x < 482 && (g.s && g.s.f && pl.on || V && Math.abs(p.z - PONTE) < 6.6 && p.y > ponteY(p.x) - .4)) p.z = clamp(p.z, PONTE - 4.9, PONTE + 4.9); if (!V && pl.st !== 'nado' && wl > gy && p.y < wl - .55) { pl.st = 'nado'; v.y = 0; splash(p); }
  if (V && V.water) { p.y = damp(p.y, wl - .12 + Math.sin(G.t * 1.8) * .05, 8, dt); pl.on = true; v.y = 0; }
  else if (V && depth > .8 && p.y < wl + .1) { dismount(0); pl.st = 'nado'; splash(p); }
  else if (pl.st === 'nado') { if (depth < .55 || gy > wl - .5) { pl.st = 'livre'; pl.on = true; p.y = gy; } else p.y = damp(p.y, wl - .44 + Math.sin(G.t * 2.4) * .05, 9, dt); if (speed > 1 && Math.random() < dt * 9) spawn(SH.gota, p.x, wl + .1, p.z, { vy: 2, vx: rnd(-1, 1), vz: rnd(-1, 1), c: '#d9f6ff', s: .16 }); }
  else if (pl.on) { if (gy > p.y - .75) { if (g.s && g.s.bounce && v.y <= 0) { p.y = gy; bounce(g.s.bounce, g.s); } else { p.y = Math.abs(gy - p.y) < .1 ? gy : damp(p.y, gy, 22, dt); if (gy > p.y) p.y = Math.max(p.y, gy - .25); } } else { pl.on = false; pl.air = 0; v.y = V ? 1 : 0; } }
  else { p.y += v.y * dt; if (p.y <= gy && v.y <= 0) { const imp = -v.y; p.y = gy; if (g.s && g.s.bounce) bounce(g.s.bounce, g.s); else { pl.on = true; v.y = 0; pl.flap = 1; pl.squash = Math.min(1, imp / 14); if (imp > 7) { burst(SH.fumaca, p, 6, { y: .05, up: 1.6, s: .24 }); G.sfx.puf(); if (imp > 18) pow('POF!', p, { dy: .5 }); } } } }
  pl.air = pl.on ? 0 : pl.air + dt; finish(dt, speed);
}
export function splash(p) { G.sfx.splash(); pow('TCHIBUM!', p, { c: '#5fd3ee', dy: .8 }); burst(SH.gota, p, 14, { c: ['#d9f6ff', '#8fe0ff', '#fff'], up: 8, v: 3, s: .24, g: 14 }); }
function finish(dt, speed) {
  if (pl.on) pl.flap = G.dom(5) ? 3 : G.dom(3) ? 2 : 1; // dons da história: mais batidas de asa no ar
  if (pl.corre > .9 && speed > 9 && pl.st === 'livre' && Math.random() < dt * 26) spawn(SH.pata, pl.p.x + rnd(-.3, .3), pl.p.y + rnd(.1, .9), pl.p.z + rnd(-.3, .3), { c: '#ffcf4a', s: .26, g: -.4, l: .5 });
  G.input.jumpP = false; pl.speed = speed; U.uPl.value.set(pl.p.x, pl.p.y + .7, pl.p.z); const t = G.trail; if (!t.length || Math.hypot(t[0][0] - pl.p.x, t[0][2] - pl.p.z) > .35) { t.unshift([pl.p.x, pl.p.y, pl.p.z, pl.on]); if (t.length > 60) t.pop(); }
  if (pl.on && speed > 2 && pl.st === 'livre') { pl.step += speed * dt; if (pl.step > 1.7) { pl.step = 0; G.sfx.passo(); if (speed > 6) spawn(SH.fumaca, pl.p.x, pl.p.y + .1, pl.p.z, { s: .13, gr: .12, g: -1, l: .35 }); } } if (pl.veh && speed > 6 && Math.random() < dt * 16) { const q = rnd(-.7, .7); spawn(SH.fumaca, pl.p.x - Math.sin(pl.yaw) + Math.cos(pl.yaw) * q, pl.p.y + .15, pl.p.z - Math.cos(pl.yaw) - Math.sin(pl.yaw) * q, { s: .09, gr: .16, g: -1, l: .35 }); }
  for (const k in G.pow) G.pow[k] = Math.max(0, G.pow[k] - dt); if (G.pow.turbo > 0 && speed > 5 && Math.random() < dt * 20) spawn(SH.estrela, pl.p.x, pl.p.y + rnd(.2, 1), pl.p.z, { c: '#ffd447', s: .2, g: 0, l: .4 });
}

// ---------- animação ----------
let blink = 2, faceT = 0, faceF = 'normal', idle = 0, ph = 0;
export function setFace(f, t = 1.2) { faceF = f; faceT = t; }
export function poseHero(HH, dt, o) { // o: st, speed, on, vy, glide, pose, dance
  const L = HH.legL.rotation, Rr = HH.legR.rotation, A = HH.armL.rotation, B = HH.armR.rotation, k = 1 - Math.exp(-14 * dt), s = o.speed || 0; ph += dt * (4 + s * 1.35); const S = Math.sin(ph), t = G.t; let l = 0, r = 0, ax = 0, bx = 0, az = -.16, bz = .16, lean = 0, by = 0, bodyX = 0, spin = 0, headX = 0, wing = 0;
  if (o.pose === 'danca') { const q = Math.sin(t * 8), w = Math.sin(t * 4); l = q * .5; r = -q * .5; az = -1.9 - w * .7; bz = 1.9 - w * .7; by = Math.abs(q) * .1; spin = w * .5; }
  else if (o.pose === 'abraco') { ax = bx = -1.35; az = .35; bz = -.35; by = Math.abs(Math.sin(t * 7)) * .12; headX = .1; }
  else if (o.pose === 'viva') { az = -2.7 + Math.sin(t * 12) * .2; bz = 2.7 - Math.sin(t * 12) * .2; by = Math.abs(Math.sin(t * 9)) * .25; }
  else if (o.pose === 'surfe') { az = -1.35 + Math.sin(t * 3) * .2; bz = 1.35 + Math.sin(t * 3 + 1) * .2; l = -.45; r = .45; spin = 1.15; lean = .22; by = -.03; }
  else if (o.pose === 'mergulho') { const q = Math.sin(t * 3.4) * .5 + .5, m = clamp(s / 5, .25, 1); bodyX = 1.32; by = .1; l = Math.sin(t * 9) * .4 * m; r = -l; ax = bx = -2.7 + q * 1.5 * m; az = -.25 - q * .9; bz = .25 + q * .9; headX = -1; }
  else if (o.pose === 'escala') { const m = Math.min(1, Math.hypot(pl.v.x, pl.v.z) * .7), q = Math.sin((pl.p.x + pl.p.z + pl.p.y) * 3.1); ax = -2.5 + q * .55 * m; bx = -2.5 - q * .55 * m; az = -.2; bz = .2; l = -.75 - q * .5 * m; r = -.75 + q * .5 * m; bodyX = .42; by = .06; headX = -.5; }
  else if (o.pose === 'escorrega') { l = r = -1.4; az = -2.5 + Math.sin(t * 13) * .15; bz = 2.5 - Math.sin(t * 13) * .15; by = -.3; lean = -.2; }
  else if (o.pose === 'piloto') { l = r = -1.45; ax = bx = -1.1; by = -.12; }
  else if (o.pose === 'foto') { ax = bx = -1.5; az = .3; bz = -.3; }
  else if (o.st === 'nado') { bodyX = 1.05; by = .15; l = Math.sin(t * 11) * .45; r = -l; ax = -2.4 + Math.sin(t * 5) * .5; bx = -2.4 - Math.sin(t * 5) * .5; headX = -.8; }
  else if (o.st === 'asa') { bodyX = 1.25; ax = bx = -2.6; l = r = Math.sin(t * 2) * .08; by = .7; headX = -.9; }
  else if (o.st === 'carona' || o.st === 'veiculo' && o.sit) { l = r = -1.45; ax = bx = o.st === 'carona' ? -.2 : -1.15; by = o.sitY || 0; if (o.st === 'carona') { az = -.3; bz = .3; if (Math.sin(t * .8) > .3) { bz = 2.6 + Math.sin(t * 9) * .3; } } if (o.bike) { l = -1 + S * .45; r = -1 - S * .45; lean = .18; } }
  else if (o.st === 'veiculo') { ax = bx = -1.1; by = o.sitY || 0; l = -.12; r = .16; lean = .08; }
  else if (!o.on) { if (o.glide) { az = -1.45 + Math.sin(t * 5) * .1; bz = 1.45 - Math.sin(t * 5) * .1; l = .35 + Math.sin(t * 5) * .15; r = .35 - Math.sin(t * 5) * .15; lean = .32; wing = 1; } else if (o.vy > 0) { ax = -2.5; bx = -.6; l = -.8; r = .5; } else { az = -2 + Math.sin(t * 14) * .2; bz = 2 - Math.sin(t * 14) * .2; l = -.3; r = .3; } }
  else if (s > .4) { const a = clamp(s / 7, .3, 1.15), jo = o.degrau ? .55 : 0; l = S * a - jo * Math.max(0, -S) * 1.1; r = -S * a - jo * Math.max(0, S) * 1.1; ax = -S * a * .95; bx = S * a * .95; az = -.12; bz = .12; by = Math.abs(Math.cos(ph)) * (o.degrau ? .13 : .07) * a; lean = s * .017; if (G.pow.turbo > 0) { ax = bx = 1.2; } }
  else { idle += dt; by = Math.sin(t * 2.2) * .008; az = -.2 - Math.sin(t * 2.2) * .03; bz = -az; const q = idle % 9;
    if (idle > 3 && q < 3.4 && HH.mic) { bx = -2.25; bz = -.5; spin = Math.sin(t * 5) * .16; by = Math.abs(Math.sin(t * 5)) * .05; headX = -.12; if (o.eu && Math.random() < dt * 2.2) spawn(SH.nota, pl.p.x + rnd(-.3, .3), pl.p.y + 1.3, pl.p.z + rnd(-.3, .3), { vy: 1.2, g: -.4, c: ['#ff7bb0', '#ffd447', '#49c6e5'][Math.floor(rnd(3))], s: .28, l: 1.2 }); }
    else if (idle > 3 && q < 3 && HH.copo) { ax = -2.2; az = .5; headX = -.16; }
    else if (idle > 6 && q < 1.6 && !HH.coisa) bz = 2.7 + Math.sin(t * 13) * .25; } if (s > .4 || !o.on) idle = 0;
  if (pl.wing > 0) { pl.wing -= dt * 2; wing = 1; }
  L.x = lerp(L.x, l, k); Rr.x = lerp(Rr.x, r, k); A.x = lerp(A.x, ax, k); B.x = lerp(B.x, bx, k); A.z = lerp(A.z, az, k); B.z = lerp(B.z, bz, k); HH.body.position.y = lerp(HH.body.position.y, by, k); HH.body.rotation.x = lerp(HH.body.rotation.x, bodyX, k); HH.torso.rotation.x = lerp(HH.torso.rotation.x, lean, k); HH.body.rotation.y = lerp(HH.body.rotation.y, spin, k); HH.head.rotation.x = lerp(HH.head.rotation.x, headX, k); HH.head.rotation.z = Math.sin(t * 1.3) * .03; HH.head.rotation.y = lerp(HH.head.rotation.y, o.look || 0, k * .5);
  const w = lerp(HH.wingL.scale.x, wing ? (G.dom(5) ? 1.75 : 1.15) : .01, k); HH.wingL.scale.setScalar(w); HH.wingR.scale.setScalar(w); const fl = Math.sin(t * 16) * .55; HH.wingL.rotation.z = fl; HH.wingR.rotation.z = -fl; HH.boia.visible = o.st === 'nado'; HH.boia.rotation.x = -HH.body.rotation.x; const q = pl.squash * .22; HH.body.scale.set(1 + q, 1 - q, 1 + q); const hs = lerp(HH.head.scale.x, G.pow.cabeca > 0 ? 1.75 : 1, .1); HH.head.scale.setScalar(hs);
  blink -= dt; faceT -= dt; let f = faceT > 0 ? faceF : o.glide || o.st === 'asa' ? 'feliz' : !o.on && o.vy < -9 ? 'uau' : o.pose ? 'feliz' : G.pow.turbo > 0 ? 'foco' : 'normal'; if (blink < .12 && f === 'normal') f = 'pisca'; if (blink < 0) blink = rnd(1.6, 4.5); HH.face.userData.set(f);
}
export function updateHero(dt) {
  if (glider && glider.parent && pl.st !== 'asa') glider.removeFromParent();
  const HH = G.hero, V = pl.veh ? VEH[pl.veh.k] : null; HH.root.position.copy(pl.p); HH.root.rotation.set(0, pl.yaw, 0);
  HH.masc.visible = pl.st === 'mergulho'; HH.capa.visible = !!(V && V.capacete); if (pl.veh && (pl.veh.k === 'trice' || pl.veh.k === 'miauzao')) { const q = Math.min(1, pl.speed / 6); pl.veh.mesh.position.y = Math.abs(Math.sin(G.t * 9)) * .14 * q; pl.veh.mesh.rotation.x = Math.sin(G.t * 9) * .05 * q; }
  let look = 0; if (G.lookAt) look = clamp(angDiff(pl.yaw, Math.atan2(G.lookAt.x - pl.p.x, G.lookAt.z - pl.p.z)), -.9, .9);
  if (HH.coisa) HH.coisa.visible = pl.st === 'livre' && !G.drive && G.pose !== 'abraco' && !(G.mission && G.mission.busy); poseHero(HH, dt, { eu: 1, st: pl.st, speed: pl.speed || 0, on: pl.on, vy: pl.v.y, glide: pl.glide, pose: G.pose || ((pl.desl > .15 || pl.cai) && pl.on ? 'escorrega' : pl.esc && pl.on ? 'escala' : null), degrau: pl.degrau, sit: V && V.pose === 'senta', bike: pl.veh && pl.veh.k === 'bike', sitY: V ? (V.pose === 'pe' ? V.h : V.h - (pl.veh.k === 'bike' ? -.02 : .1)) : 0, look });
  if (V) { HH.root.rotation.z = pl.bank || 0; const e = .7, a = ground(pl.p.x + Math.sin(pl.yaw) * e, pl.p.z + Math.cos(pl.yaw) * e, pl.p.y + .4).y, b = ground(pl.p.x - Math.sin(pl.yaw) * e, pl.p.z - Math.cos(pl.yaw) * e, pl.p.y + .4).y; if (!V.water) HH.root.rotation.x = pl.tilt = damp(pl.tilt || 0, pl.on ? clamp(-Math.atan2(a - b, e * 2), -.7, .7) : 0, 8, dt); else HH.root.rotation.x = Math.sin(G.t * 1.5) * .03; HH.root.rotation.order = 'YXZ'; } else if (G.drive) { HH.root.rotation.order = 'YXZ'; HH.root.rotation.z = pl.bank || 0; HH.root.rotation.x = pl.tilt || 0; } else if (pl.st === 'asa') { HH.root.rotation.order = 'YXZ'; HH.root.rotation.z = pl.bank || 0; HH.root.rotation.x = clamp(-pl.v.y * .05, -.2, .4); }
}
// ---------- câmera ----------
export function updateCam(dt) {
  const C = G.cam, cam = G.camera, p = pl.p; if (C.over) { C.over(dt, cam); return; }
  C.touch -= dt; if (C.touch < 0 && pl.speed > 1.5 && pl.st !== 'asa' && (!G.drive || pl.fundo)) { const d = angDiff(C.yaw, pl.yaw + Math.PI); C.yaw += d * Math.min(1, dt * (pl.veh ? 1.9 : .95) * clamp(Math.abs(Math.sin(d)) + (pl.veh ? .3 : 0), 0, 1)); C.pitch = damp(C.pitch, pl.glide ? .42 : pl.veh ? .24 : .27, .7, dt); }
  const Z = C.zona; if (Z && C.touch < 0) { C.pitch = damp(C.pitch, Z[0], 1.8, dt); C.yaw += angDiff(C.yaw, 0) * Math.min(1, dt * 1.6); } // sala com câmera própria (espelhos da caverna)
  const port = innerHeight > innerWidth; const want = (Z ? port ? Z[1] : Z[2] : port ? 7.9 : 6.7) + (pl.veh ? 1.6 : 0) + (pl.st === 'asa' ? 5 : pl.st === 'aviao' ? 7 : pl.st === 'sub' ? 4.5 : 0) + (pl.st === 'carona' ? 4.5 : 0) + clamp((pl.speed || 0) * .1, 0, 1.5); const ty = 1 + (pl.st === 'carona' ? 1 : 0), sobe = port && !pl.fundo ? .95 : .4;
  tmp.set(p.x, p.y + ty, p.z); C.look.x = damp(C.look.x, tmp.x, 16, dt); C.look.z = damp(C.look.z, tmp.z, 16, dt); C.look.y = damp(C.look.y, tmp.y, pl.on ? 9 : 7, dt); if (C.look.distanceTo(tmp) > 14) C.look.copy(tmp);
  const cp = Math.cos(C.pitch), sx = Math.sin(C.yaw) * cp, sy = Math.sin(C.pitch), sz = Math.cos(C.yaw) * cp; let D = want; for (let i = 1; i <= 9; i++) { const d = want * i / 9; if (blocked(C.look.x + sx * d, C.look.y + sy * d, C.look.z + sz * d)) { D = Math.max(2.3, d - want / 9 * .9); break; } }
  C.dist = D < C.dist ? damp(C.dist, D, 22, dt) : damp(C.dist, D, 2.4, dt); C.shake = Math.max(0, C.shake - dt * 2.2); const q = G.reduce ? 0 : C.shake * .22; const up = Math.max(0, 4 - C.dist) * .38; cam.position.set(C.look.x + sx * C.dist + rnd(-q, q), Math.max(C.look.y + sy * C.dist + up + rnd(-q, q), H(C.look.x + sx * C.dist, C.look.z + sz * C.dist) + .35, pl.fundo ? -200 : .25), C.look.z + sz * C.dist); if (pl.fundo && p.y < -.8) cam.position.y = Math.min(cam.position.y, -.35); cam.lookAt(C.look.x, C.look.y + sobe, C.look.z);
  const fov = (port ? 66 : 54) + (G.pow.turbo > 0 ? 7 : 0) + (pl.speed > 14 ? 5 : 0); if (Math.abs(cam.fov - fov) > .1) { cam.fov = damp(cam.fov, fov, 4, dt); cam.updateProjectionMatrix(); }
}
