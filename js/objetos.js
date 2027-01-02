// Coisas que reagem: cadeira, bola e balde que se empurram, guarda-sol que balança, árvore que farfalha e solta fruta.
import { T, VISTA, Geo, U, WORLD, FOLHAS, clamp, damp, rnd, pick, seeded } from './ink.js';
import { naQuadra, H, CITY, waterAt, mar, ground, push, OBJ, ARV, SPOT, objeto, root } from './world.js';
import { G } from './state.js';
import { pl, setFace } from './player.js';
import { corpo, pof } from './fisica.js';
import { SH, spawn, burst, pow, confetti } from './fx.js';
import { addFish } from './cats.js';
const R = seeded(515), near = (x, z) => Math.hypot(x - pl.p.x, z - pl.p.z), COR = ['#ff5d5d', '#ffb327', '#2fb3c9', '#ff7bb0', '#7a6bea', '#3fbf6f'];

// r: tamanho no chão · mola: preso no chão, balança e volta · rola: bola · atr: quanto o chão segura
const TIPO = {
  sol: { r: .16, mola: 1, g(g) { g.cyl(0, 1.2, 0, .06, 2.5, '#e8d2ac', { seg: 5 }); g.cone(0, 2.75, 0, 1.7, .75, '#fff', { seg: 20, fx: [7, 5] }); g.sph(0, 3.14, 0, .1, .1, .1, '#fff', { seg: 5 }); } },
  prancha: { r: .34, mola: 1, g(g) { g.sph(0, 1.15, 0, .36, 1.35, .07, '#fff', { seg: 14 }); g.box(0, 1.15, .06, .1, 2.2, .04, '#fffaf0', { sl: 1 }); g.sph(0, 1.75, .07, .2, .2, .03, '#ffe27a', { seg: 9, sl: 1 }); } },
  cadeira: { r: .62, atr: 4.2, g(g) { g.box(0, .32, 0, .8, .1, 1.5, '#fff', { fx: [7, 4] }); g.box(0, .7, -.8, .8, .8, .1, '#fff', { rx: -.5, fx: [7, 4] }); for (const s of [-1, 1]) { g.bar([s * .34, 0, .6], [s * .34, .34, .6], .035, '#fff6e2', { seg: 4 }); g.bar([s * .34, 0, -.62], [s * .34, .34, -.62], .035, '#fff6e2', { seg: 4 }); } } },
  banco: { r: .4, atr: 4.6, g(g) { g.box(0, .5, 0, .6, .07, .6, '#fff'); g.box(0, .95, -.3, .6, .55, .07, '#fff', { rx: -.15 }); g.bar([-.25, 0, -.25], [.25, .5, .25], .03, '#30343f'); g.bar([.25, 0, -.25], [-.25, .5, .25], .03, '#30343f'); } },
  bola: { r: .42, rola: 1, atr: .5, g(g) { g.sph(0, 0, 0, .42, .42, .42, '#fff', { seg: 16, fx: [7, 3] }); } },
  balde: { r: .3, atr: 2.6, g(g) { g.cyl(0, .2, 0, .2, .4, '#fff', { top: 1.3, seg: 12 }); g.tor(0, .42, 0, .25, .025, '#fffaf0', { seg: 14 }); g.bar([.34, 0, .1], [.44, .5, .2], .03, '#ffd447', { seg: 4 }); g.box(.33, .06, .09, .14, .16, .05, '#ffd447'); } },
  isopor: { r: .46, atr: 4.4, g(g) { g.box(0, .26, 0, .82, .5, .54, '#fffdf6'); g.box(0, .55, 0, .88, .1, .6, '#fff'); g.tor(0, .62, 0, .16, .03, '#3b4457', { seg: 10, arc: Math.PI }); } },
  boia: { r: .5, atr: 2.2, g(g) { g.tor(0, .16, 0, .36, .44, '#fff', { rx: Math.PI / 2, seg: 18 }); for (let i = 0; i < 4; i++) { const a = i * 1.571; g.sph(Math.sin(a) * .36, .17, Math.cos(a) * .36, .13, .17, .13, '#fffaf0', { seg: 8 }); } } },
  cone: { r: .28, atr: 3, g(g) { g.box(0, .04, 0, .5, .08, .5, '#ff7a2e'); g.cone(0, .42, 0, .2, .74, '#ff7a2e', { seg: 12 }); g.cyl(0, .4, 0, .125, .14, '#fff', { top: .72, seg: 12 }); } },
  castelo: { r: .62, areia: 1, g(g) { for (const [a, b, h, r] of [[0, 0, .8, .3], [-.42, -.32, .5, .2], [.42, -.32, .5, .2], [-.42, .32, .5, .2], [.42, .32, .5, .2]]) { g.cyl(a, h / 2, b, r, h, '#f0cd84', { seg: 9 }); g.cone(a, h + .14, b, r * 1.15, .3, '#e6bd6c', { seg: 9 }); } g.bar([0, 1, 0], [0, 1.45, 0], .02, '#555', { seg: 3 }); g.box(.14, 1.36, 0, .26, .16, .03, '#ff5d5d'); } },
};
const L = {}, M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), V1 = new T.Vector3(), V2 = new T.Vector3(), CC = new T.Color(); let perto = [], listaT = 0;
export function buildObjetos() {
  // praia do Rio e Icaraí: brinquedos espalhados longe do que já está lá
  const livre = (x, z, r) => !OBJ.some(o => Math.hypot(o.x - x, o.z - z) < r) && !push({ x, z }, .9, H(x, z), 1.4), poe = (k, n, x0, x1, z0, z1) => { for (let i = 0, t = 0; i < n && t < 60; t++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (!livre(x, z, 1.5) || naQuadra(x, z, 1) || Math.abs(x + 62) < 15 && z > 100 && x < 100) continue; objeto(k, x, z, H(x, z), R() * 6, COR[R() * 6 | 0]); i++; } };
  for (const [k, n] of [['bola', 7], ['balde', 8], ['isopor', 7], ['boia', 7], ['castelo', 7], ['prancha', 7]]) { poe(k, n, -130, 98, 99, k === 'castelo' ? 119 : 116); poe(k, Math.ceil(n / 2), 736, 753, -14, 120); }
  { const { x, z } = SPOT.campo; objeto('bola', x, z, H(x, z), 0, '#ffffff', { gol: 1 }); } for (const [x, z] of [[262, -290], [266, -290], [270, -290], [322, -290], [326, -290]]) objeto('cone', x, z, CITY, 0, '#ffffff');
  for (const o of OBJ) { if (o.k === 'castelo') o.c = '#ffffff'; Object.assign(o, { X: o.x, Z: o.z, Y: o.y, RY: o.ry, vx: 0, vy: 0, vz: 0, w: 0, ax: 0, az: 0, wx: 0, wz: 0, ty: 1, cd: 0, on: 1, t: TIPO[o.k] }); if (o.t.rola) o.q = new T.Quaternion().setFromAxisAngle(V1.set(0, 1, 0), o.ry); (L[o.k] = L[o.k] || []).push(o); }
  for (const k in L) { const g = new Geo(); TIPO[k].g(g); const b = g.build(), n = L[k].length, m = new T.InstancedMesh(b, WORLD.main, n), l = new T.InstancedMesh(b, WORLD.line, n); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); l.instanceMatrix = m.instanceMatrix; m.frustumCulled = l.frustumCulled = false; m.castShadow = m.receiveShadow = true; root.add(m, l); L[k].m = m; L[k].l = l; }
}
// só vai para a placa de vídeo o que está perto da câmera
function desenha() {
  const c = G.camera.position, R_ = 130 * Math.min(1, .35 + VISTA.gente * .6); for (const k in L) { const A = L[k], m = A.m; let n = 0; for (const o of A) { if (Math.abs(o.x - c.x) > R_ || Math.abs(o.z - c.z) > R_ || Math.hypot(o.x - c.x, o.z - c.z) > R_) continue; const s = o.s || 1; Q.setFromAxisAngle(V1.set(0, 1, 0), o.ry); if (o.q) Q.copy(o.q); else if (o.ax || o.az) { const a = Math.hypot(o.ax, o.az); Q2.setFromAxisAngle(V1.set(o.az / a, 0, -o.ax / a), a); Q.premultiply(Q2); } M.compose(V1.set(o.x, o.y + (o.t.rola ? .42 : 0), o.z), Q, V2.set(s, s * o.ty, s)); m.setMatrixAt(n, M); CC.set(o.c); m.instanceColor.setXYZ(n, CC.r, CC.g, CC.b); n++; } m.count = A.l.count = n; m.visible = A.l.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}
let tocT = 0; const toca = f => { if (G.t - tocT < .22) return; tocT = G.t; G.sfx.toc(clamp(f / 7, .25, 1)); };
function impulso(o, nx, nz, f) { // alguma coisa bateu: sai deslizando, rodando ou balançando
  if (o.t.mola) { o.wx += nx * Math.min(f, 9) * .5; o.wz += nz * Math.min(f, 9) * .5; return; }
  if (o.t.areia) { if (o.ty > .8) { o.ty = .22; o.volta = 9; pow('PLOFT!', o, { dy: .9, s: 34, c: '#ffe0a0' }); G.sfx.puf(); burst(SH.fumaca, o, 10, { c: '#f0cd84', up: 3, s: .24 }); setFace('uau', .8); } return; }
  const k = o.t.rola ? 1.35 : .95; o.vx += nx * f * k; o.vz += nz * f * k; if (f > (o.t.rola ? 3 : 4.5)) o.vy = Math.min(7, f * (o.t.rola ? .62 : .42)); o.w += rnd(-1, 1) * f * .7; o.wx += nx * f * .35; o.wz += nz * f * .35; const v = Math.hypot(o.vx, o.vz); if (v > 17) { o.vx *= 17 / v; o.vz *= 17 / v; } o.mexeu = 1; if (f > 5.5 && o.cd < G.t) { o.cd = G.t + 1.6; pow(o.t.rola ? pick(['PÁ!', 'CHUTÃO!', 'TUM!']) : pick(['TOC!', 'OPA!', 'PLOC!']), o, { dy: 1.2, s: 34 }); }
}
function anda(o, dt) {
  if (o.t.areia) { if (o.volta > 0 && (o.volta -= dt) <= 0 && near(o.x, o.z) < 1.4) o.volta = 1; if (!(o.volta > 0)) o.ty = damp(o.ty, 1, 3, dt); return; }
  // tombar e voltar, feito joão-bobo
  const K = o.t.mola ? 60 : 85, D = o.t.mola ? 2.6 : 6; o.wx -= (o.ax * K + o.wx * D) * dt; o.wz -= (o.az * K + o.wz * D) * dt; o.ax = clamp(o.ax + o.wx * dt, -.7, .7); o.az = clamp(o.az + o.wz * dt, -.7, .7); if (Math.abs(o.ax) + Math.abs(o.az) + Math.abs(o.wx) + Math.abs(o.wz) < .004) o.ax = o.az = o.wx = o.wz = 0; if (o.t.mola) return;
  const v = Math.hypot(o.vx, o.vz), agua = waterAt(o.x, o.z) + (o.mexeu || o.y < .4 ? mar(o.x, o.z) : 0), g = ground(o.x, o.z, o.y, .45), boia = agua > g.y + .1, ch = boia ? agua - .06 + Math.sin(G.t * 1.7 + o.X) * .04 : g.y; if (v < .03 && !o.vy && Math.abs(o.y - ch) < .03) { o.vx = o.vz = o.w = 0; if (boia) o.y = ch; return; }
  const x = o.x + o.vx * dt, z = o.z + o.vz * dt, q = { x, z }; if (push(q, o.t.r, o.y, .8, .3)) { let nx = q.x - x, nz = q.z - z; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const d = o.vx * nx + o.vz * nz; if (d < 0) { const e = o.t.rola ? 1.62 : 1.2; o.vx -= nx * d * e; o.vz -= nz * d * e; if (d < -2.5) toca(-d); } } o.x = q.x; o.z = q.z;
  if (o.y > ch + .02 || o.vy > 0) { o.vy -= 22 * dt; o.y += o.vy * dt; if (o.y <= ch) { o.y = ch; if (o.vy < -2.4 && !boia) { o.vy *= o.t.rola ? -.62 : -.3; if (near(o.x, o.z) < 20) toca(3); } else o.vy = 0; } } else o.y = Math.abs(ch - o.y) < .5 ? ch : o.y + (ch - o.y) * Math.min(1, dt * 12);
  if (!o.vy) { const f = Math.exp(-(boia ? 1.4 : o.t.atr) * dt); o.vx *= f; o.vz *= f; if (o.t.rola && !g.s && !boia) { const e = .4; o.vx -= (H(o.x + e, o.z) - H(o.x - e, o.z)) / e * 3.4 * dt; o.vz -= (H(o.x, o.z + e) - H(o.x, o.z - e)) / e * 3.4 * dt; } }
  o.w *= Math.exp(-3 * dt); o.ry += o.w * dt; if (o.q && v > .02) { Q2.setFromAxisAngle(V1.set(o.vz / v, 0, -o.vx / v), v * dt / .42); o.q.premultiply(Q2); }
  if (o.gol && o.y < H(o.x, o.z) + 2.4 && Math.abs(o.z - SPOT.campo.z) < 2.5 && Math.abs(Math.abs(o.x - SPOT.campo.x) - 13.5) < .7 && !(o.foi > G.t)) { o.foi = G.t + 3; o.some = G.t + 1.6; pow('GOOOL!', o, { dy: 2.4, s: 72 }); G.sfx.pega(); addFish(3); confetti(o, 30); setFace('feliz', 1.6); }
}
const volta = o => { Object.assign(o, { x: o.X, y: o.Y, z: o.Z, ry: o.RY, vx: 0, vy: 0, vz: 0, w: 0, ax: 0, az: 0, wx: 0, wz: 0, mexeu: 0 }); };

// ---------- árvores e moitas ----------
const CEL = 8, gA = new Map(), gF = new Map(), ch = (x, z) => Math.floor(x / CEL) * 1000 + Math.floor(z / CEL), poeG = (g, x, z, r, q) => { for (let a = Math.floor((x - r) / CEL); a <= Math.floor((x + r) / CEL); a++) for (let b = Math.floor((z - r) / CEL); b <= Math.floor((z + r) / CEL); b++) { const k = a * 1000 + b; let l = g.get(k); if (!l) g.set(k, l = []); l.push(q); } };
let vaga = 1, frutas = [], tumT = 0, folT = 0; const forca = [0, 0, 0];
export function indexaFolhas() { for (const a of ARV) poeG(gA, a.x, a.z, 1.6, a); for (const f of FOLHAS) poeG(gF, f[0], f[2], Math.hypot(f[3], f[5]) + .9, f); FOLHAS.length = 0; }
// o corpo está dentro desta planta? Vale a forma dela, e a folha tem que passar da canela e ficar abaixo da cabeça: capim baixo e copa lá no alto não contam
export function naFolha(f, x, y, z, m) { const dx = x - f[0], dz = z - f[2], c = Math.cos(f[6]), s = Math.sin(f[6]), a = Math.max(0, Math.abs(dx * c - dz * s) - m) / f[3], b = Math.max(0, Math.abs(dx * s + dz * c) - m) / f[5]; let h = f[4]; if (f[7]) { if (a > 1 || b > 1) return false; } else { const q = a * a + b * b; if (q > .9) return false; h *= Math.sqrt(1 - q); } return f[1] + h > y + .4 && f[1] - h < y + 1.35; }
export const folhasPerto = (x, z) => gF.get(ch(x, z)) || [];
const FRUTA = { palma: ['#8a5a34', 'COCO!'], copa: [['#ff9d2e', 'MANGA!'], ['#e5383b', 'MAÇÃ!'], ['#b06bea', 'JABUTICABA!'], ['#ffd447', 'CAJU!']] };
const meshF = {}; function fruta(a) {
  const [c, n] = a.k === 'palma' ? FRUTA.palma : a.fr || (a.fr = pick(FRUTA.copa)), g = new Geo(); g.sph(0, 0, 0, .24, .24, .24, c, { seg: 10 }); if (a.k !== 'palma') { g.cyl(0, .26, 0, .02, .14, '#6b4530', { seg: 4 }); g.sph(.1, .3, 0, .1, .03, .06, '#4fb45f', { seg: 6 }); } else for (let i = 0; i < 3; i++) g.sph(Math.sin(i * 2.1) * .07, .19, Math.cos(i * 2.1) * .07 + .03, .035, .03, .035, '#3a2418', { seg: 5 }); const m = meshF[c] ? meshF[c].clone() : (meshF[c] = g.mesh()); const an = Math.atan2(pl.p.x - a.x, pl.p.z - a.z) + rnd(-.5, .5), d = a.t + .7; m.position.set(a.x + Math.sin(an) * d, a.y + a.h - .4, a.z + Math.cos(an) * d); root.add(m); frutas.push({ m, n, vy: 0, vx: Math.sin(an) * 1.6, vz: Math.cos(an) * 1.6, t: 0 });
}
function sacode(a, f) {
  if (a.cd > G.t) return; a.cd = G.t + .5; const i = vaga; vaga = vaga === 1 ? 2 : 1; U.uTq.value[i].set(a.x, a.y + a.h, a.z, a.R * 1.5); forca[i] = clamp(f / 5, .45, 1.5); G.sfx.folhas(clamp(f / 6, .4, 1.2)); const n = Math.round(4 + f * 1.4); for (let k = 0; k < n; k++) spawn(SH.folha, a.x + rnd(-a.R, a.R) * .8, a.y + a.h + rnd(-.6, .3), a.z + rnd(-a.R, a.R) * .8, { vx: rnd(-1.5, 1.5), vy: rnd(-.5, 1.4), vz: rnd(-1.5, 1.5), g: 2.2, fl: 1, l: rnd(1.4, 2.4), s: rnd(.16, .28), c: pick(['#4fb45f', '#7cc653', '#3f9e53']) });
  if (!(a.vez > G.t) && f > 2.4 && frutas.length < 6) { const r = Math.random(); if (r < .42) { a.vez = G.t + 100; fruta(a); } else if (r < .54) { a.vez = G.t + 40; pow('PIU PIU!', { x: a.x, y: a.y + a.h, z: a.z }, { dy: 1.4, s: 34, c: '#fff' }); for (let k = 0; k < 5; k++) spawn(SH.nota, a.x, a.y + a.h, a.z, { vx: rnd(-2, 2), vy: rnd(3, 5), vz: rnd(-2, 2), g: .5, s: .26, l: 1.3, c: pick(COR) }); } }
}
function frutasCaem(dt) {
  for (let i = frutas.length - 1; i >= 0; i--) { const q = frutas[i], p = q.m.position; q.t += dt; q.vy -= 18 * dt; p.y += q.vy * dt; p.x += q.vx * dt; p.z += q.vz * dt; q.m.rotation.x += q.vz * dt * 3; q.m.rotation.z -= q.vx * dt * 3; const y = ground(p.x, p.z, p.y, .3).y + .24; if (p.y < y) { p.y = y; if (q.vy < -2) { q.vy *= -.45; toca(3); } else q.vy = 0; q.vx *= Math.exp(-dt * 2.4); q.vz *= Math.exp(-dt * 2.4); }
    const d = Math.hypot(p.x - pl.p.x, p.y - pl.p.y - .8, p.z - pl.p.z); if (!q.toc && q.vy < -5 && d < .8 && p.y > pl.p.y + .9) { q.toc = 1; q.vy = 5; pow('TÓIM!', pl.p, { dy: 2, s: 44 }); G.sfx.boing(); setFace('uau', 1); burst(SH.estrela, { x: p.x, y: p.y, z: p.z }, 6, { c: '#ffd447', y: 0 }); }
    else if (q.t > .5 && d < 1.25) { pow(q.n, p, { dy: .9, s: 38 }); G.sfx.peixe(); addFish(2); burst(SH.coracao, p, 4, { c: '#ff7bb0', y: 0 }); q.t = 99; } if (q.t > 26) { q.m.removeFromParent(); frutas.splice(i, 1); } }
}
function verde(dt, V, vel) {
  const p = pl.p, sp = V ? Math.abs(pl.sp) : Math.hypot(pl.v.x, pl.v.z), s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), vx = V ? s * pl.sp : vel[0], vz = V ? c * pl.sp : vel[1];
  for (const a of gA.get(ch(p.x, p.z)) || []) { const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || .01; if (d > a.t + (V ? 1.7 : .62) || p.y > a.y + a.h || p.y < a.y - 1.4) continue; const f = (vx * dx + vz * dz) / d; if (f < 1.3 || a.cd > G.t) continue; sacode(a, f); if (!V && f > 4) { pl.v.x *= .3; pl.v.z *= .3; G.cam.shake = Math.max(G.cam.shake, .22); if (G.t - tumT > 1.1) { tumT = G.t; pow('TUM!', { x: a.x, y: p.y, z: a.z }, { dy: 1.3, s: 34 }); G.sfx.toc(1); } } }
  let k = 0, moita = 0; for (const f of gF.get(ch(p.x, p.z)) || []) { if (!naFolha(f, p.x, p.y, p.z, V ? .7 : .1)) continue; k = 1; if (f[1] - H(f[0], f[2]) < 1.2) moita = 1; } if (sp < .6 && Math.abs(pl.v.y) < 2) k = 0;
  forca[0] = damp(forca[0], k * clamp(sp / 6, .35, 1.1), k ? 14 : 4, dt); if (forca[0] > .02) U.uTq.value[0].set(p.x, p.y + .8, p.z, V ? 3 : 2.1);
  if (k) { folT -= dt * (.5 + sp / 6); if (folT < 0) { folT = .24; G.sfx.folhas(clamp(sp / 9, .25, .7)); spawn(SH.folha, p.x + rnd(-.5, .5), p.y + rnd(.5, 1.3), p.z + rnd(-.5, .5), { vx: rnd(-1.4, 1.4), vy: rnd(1, 2.6), vz: rnd(-1.4, 1.4), g: 4, fl: 1, s: .2, l: 1, c: pick(['#4fb45f', '#7cc653']) }); } if (moita && !V) { const q = Math.exp(-dt * 5); pl.v.x *= q; pl.v.z *= q; } }
}
// a Força do Roncador e outras pancadas fazem tudo em volta pular
G.treme = (x, z, r) => { for (const a of ARV) if (Math.hypot(a.x - x, a.z - z) < r) { a.cd = 0; sacode(a, 6); } for (const o of OBJ) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || .1; if (d < r) { impulso(o, dx / d, dz / d, 7 * (1 - d / r) + 2); if (!o.t.mola && !o.t.areia) o.vy = 6; } } };

const vel = [0, 0]; // a velocidade antes de bater: o empurrão da árvore já freou a criança
export function updateObjetos(dt) {
  const p = pl.p, V = pl.veh, solto = !G.drive && !G.emCasa() && (pl.st === 'livre' || pl.st === 'veiculo'); listaT -= dt; if (listaT < 0) { listaT = .4; perto = OBJ.filter(o => near(o.x, o.z) < 26 || o.mexeu); for (const o of perto) if (o.mexeu && near(o.x, o.z) > 55 && near(o.X, o.Z) > 55) volta(o); }
  if (solto && G.mode === 'jogo') { const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), C = V ? corpo(V.k) : [[0, .4]], vx = V ? s * pl.sp : pl.v.x, vz = V ? c * pl.sp : pl.v.z;
    for (const o of perto) { if (Math.abs(o.x - p.x) > 4 || Math.abs(o.z - p.z) > 4 || p.y > o.y + (o.t.mola ? 1.9 : 1.1) || p.y < o.y - 1.5) continue; for (const [d0, r] of C) { const dx = o.x - p.x - s * d0, dz = o.z - p.z - c * d0, d = Math.hypot(dx, dz) || .01, pen = r + o.t.r + (o.t.mola ? .14 : 0) - d; if (pen <= 0) continue; const nx = dx / d, nz = dz / d, f = (vx - o.vx) * nx + (vz - o.vz) * nz; if (!o.t.mola && !o.t.areia) { const q = { x: o.x + nx * pen, z: o.z + nz * pen }; push(q, o.t.r, o.y, .8, .3); o.x = q.x; o.z = q.z; const g = r + o.t.r - Math.hypot(o.x - p.x - s * d0, o.z - p.z - c * d0); if (g > .05) { p.x -= nx * g; p.z -= nz * g; } o.mexeu = 1; } if (f > .5 && !(o.bt > G.t)) { o.bt = G.t + (o.t.mola ? .3 : .1); impulso(o, nx, nz, f); toca(f); if (o.t.mola && V && f > 6) pof(o.x, p.y, o.z, f); if (!V && !o.t.rola && !o.t.areia) { pl.v.x *= .82; pl.v.z *= .82; } } } }
    verde(dt, V, vel); vel[0] = pl.v.x; vel[1] = pl.v.z; }
  else forca[0] = 0; for (const o of perto) { anda(o, dt); if (o.some && o.some < G.t) { o.some = 0; volta(o); } }
  // coisa bate em coisa
  for (const a of perto) if (a.mexeu && Math.hypot(a.vx, a.vz) > .8) for (const b of perto) { if (a === b || b.t.areia && a.t.rola) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, pen = a.t.r + b.t.r - d; if (pen <= 0 || Math.abs(a.y - b.y) > 1) continue; const nx = dx / d, nz = dz / d, f = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (f > .4) { impulso(b, nx, nz, f * .7); a.vx -= nx * f * (b.t.mola ? 1.5 : .8); a.vz -= nz * f * (b.t.mola ? 1.5 : .8); toca(f); } a.x -= nx * pen; a.z -= nz * pen; }
  for (const i of [1, 2]) forca[i] = Math.max(0, forca[i] - dt * 1.25); for (let i = 0; i < 3; i++) U.uTk.value[i] = forca[i]; frutasCaem(dt); desenha();
}
