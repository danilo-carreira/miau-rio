// Os gatinhos: aparecer, brincar, fugir, ser abraçado, seguir e morar na casa.
import { T, clamp, rnd, pick, damp, angDiff } from './ink.js';
import { H, fora, ground, push, roofs, SPOT, PAV, waterAt, mar } from './world.js';
import { G, store } from './state.js';
import { CATS, catById, ACHEI, STREET } from './content.js';
import { makeCat, makeCapi, makeBox, COATS, heroi } from './chars.js';
import { spawn, burst, pow, speak, confetti, SH } from './fx.js';
import { sky, isNight } from './sky.js';
import { pl, setFace } from './player.js';
export const live = [];       // gatos no mundo
const home = [];
// o jeito do gatinho, com o chapéu e as asas que ganhou em casa
export const visual = id => { const c = catById[id].c, a = G.save.pet[id]; return a ? { ...c, h: a.h === 'nada' ? 0 : a.h || c.h, asa: a.w || 0 } : c; };
export function available(c) { if (c.ev) return !!G.astro; if (c.min && G.save.cats.length < c.min) return false; const s = c.se; if (!s) return true; if (s.noite && !isNight()) return false; if (s.h && (sky.hour < s.h[0] || sky.hour > s.h[1])) return false; if (s.wx && !s.wx.includes(sky.wx)) return false; return true; }
function spotOf(c) { if (c.roof) { if (!c._r) c._r = roofs.filter(r => !r.heli && r.y > 6 && r.y < 22).sort((a, b) => Math.hypot(a.x - c.roof[0], a.z - c.roof[1]) + a.y * .6 - Math.hypot(b.x - c.roof[0], b.z - c.roof[1]) - b.y * .6)[0]; return [c._r.x - c._r.w * .3, c._r.y, c._r.z + c._r.d * .3]; } if (c.id === 'trilho') return G.tram.pos(); const [x, z] = c.at; return [x, c.y ? H(x, z) + c.y : ground(x, z, 200, 0).y < 0 ? 0 : ground(x, z, H(x, z) + 2).y, z]; }
export const placeOf = c => { const s = spotOf(c); return new T.Vector3(s[0], s[1], s[2]); };
export function addCat(def, x, y, z, b, o = {}) { const m = makeCat(def.c, o.s || 1); const k = { m, def, x, y, z, hx: x, hy: y, hz: z, yaw: rnd(6), b, t: rnd(3), vy: 0, ph: 0, sp: 0, tired: 0, ...o }; m.position.set(x, y, z); G.world.add(m); live.push(k); return k; }
export function removeCat(k, puf) { const i = live.indexOf(k); if (i >= 0) live.splice(i, 1); if (k.capi) { k.capi.free(); k.capi = null; } if (k.box) { k.box.free(); k.box = null; } if (puf) burst(SH.fumaca, k.m.position, 6, { s: .3, up: 2 }); if (!k.keep) k.m.free(); }
let chk = 0, strayT = 6;
export function updateCats(dt) {
  chk -= dt; if (chk < 0) { chk = .6;
    for (const c of CATS) { if (G.save.cats.includes(c.id)) continue; const on = live.find(k => k.def === c), av = available(c) && G.mode === 'jogo'; if (!on && av) { const s = spotOf(c); if (Math.hypot(s[0] - pl.p.x, s[2] - pl.p.z) < 85) { const k = addCat(c, s[0], s[1], s[2], c.b, { album: 1 }); if (c.b === 'capi') { k.capi = makeCapi(1.1, 1); G.world.add(k.capi); } if (c.b === 'caixa') { k.box = makeBox(); G.world.add(k.box); } } } else if (on && (Math.hypot(on.x - pl.p.x, on.z - pl.p.z) > 105 || !av && Math.hypot(on.x - pl.p.x, on.z - pl.p.z) > 14)) removeCat(on, !av); }
    homeCats(); }
  strayT -= dt; if (strayT < 0 && G.mode === 'jogo') { strayT = rnd(14, 26); if (live.filter(k => k.stray).length < 3) { const a = rnd(6.28), r = rnd(18, 32), x = pl.p.x + Math.sin(a) * r, z = pl.p.z + Math.cos(a) * r, h = H(x, z); if (h > .4 && h < 14 && !fora(x, z)) { const g = ground(x, z, h + 1); if (g.y < h + 1 && !push({ x, z }, .5, g.y)) addCat({ n: pick(STREET), c: { ...pick(COATS), h: Math.random() < .2 ? pick(['laco', 'flor', 'gorro', 'oculos']) : 0 }, q: 'Miau!' }, x, g.y, z, pick(['passeia', 'foge', 'passeia', 'danca', 'dorme']), { stray: 1 }); } } }
  for (let i = live.length - 1; i >= 0; i--) step(live[i], dt); follow(dt);
}
function goTo(k, x, z, sp, dt) { const a = Math.atan2(x - k.x, z - k.z); k.yaw += angDiff(k.yaw, a) * Math.min(1, dt * 7); k.sp = damp(k.sp, sp, 6, dt); }
function step(k, dt) {
  const d = Math.hypot(k.x - pl.p.x, k.z - pl.p.z), dy = pl.p.y - k.y; k.t -= dt; const m = k.m; if (k.stray && d > 70) { removeCat(k); return; } m.visible = d < 95; let tilt = 0, lift = 0, spin = 0, sq = 1; k.sp = damp(k.sp, 0, 3, dt); let anim = 0;
  switch (k.b) {
    case 'dorme': sq = 1 + Math.sin(G.t * 2) * .03; lift = -.1; if (Math.random() < dt * .7 && d < 30) pow('Z', { x: k.x, y: k.y, z: k.z, clone: null }, { dy: 1, c: '#c9b2f2', s: 24, k: 'z' }); break;
    case 'passeia': if (k.t < 0) { k.t = rnd(1.4, 4); const a = rnd(6.28), r = rnd(1, 6); k.gx = k.hx + Math.sin(a) * r; k.gz = k.hz + Math.cos(a) * r; k.go = Math.random() < .7; } if (k.go && Math.hypot(k.gx - k.x, k.gz - k.z) > .4) goTo(k, k.gx, k.gz, 1.8, dt); break;
    case 'foge': case 'assusta': if (d < 8 && k.tired <= 0 && Math.abs(dy) < 4) { if (!k.run) { k.run = 1; k.en = rnd(2.6, 4); pow('FIUU!', m.position, { dy: 1, c: '#fff', s: 26 }); } } if (k.run) { k.en -= dt; let a = Math.atan2(k.x - pl.p.x, k.z - pl.p.z) + Math.sin(G.t * 2 + k.hx) * .7; const back = Math.hypot(k.x - k.hx, k.z - k.hz); if (back > (k.def.roof ? 3 : 16)) a = Math.atan2(k.hx - k.x, k.hz - k.z) + .8; goTo(k, k.x + Math.sin(a) * 5, k.z + Math.cos(a) * 5, d < 5 ? 7.1 : 5.4, dt); if (Math.random() < dt * 8) spawn(SH.fumaca, k.x, k.y + .1, k.z, { s: .12, g: -1, l: .3 }); if (k.en < 0 || d > 16) { k.run = 0; k.tired = 4.5; speak('Ufa... cansei!', () => m.position, { dy: 1.1, l: 2, who: k }); } } if (k.tired > 0) { k.tired -= dt; if (Math.random() < dt * 4) spawn(SH.gota, k.x, k.y + .9, k.z, { vy: 2, vx: rnd(-1, 1), s: .13, c: '#aee9ff', l: .5 }); } break;
    case 'pula': k.vy -= 20 * dt; lift = k.L = Math.max(0, (k.L || 0) + k.vy * dt); if (k.L <= 0) { k.vy = 8; if (d < 25) pow('PLOC!', m.position, { dy: .6, s: 24, c: '#ffd447' }); k.yaw += rnd(-1, 1); } goTo(k, k.hx + Math.sin(G.t * .5) * 9, k.hz + Math.cos(G.t * .9) * 2, 2.6, dt); break;
    case 'corre': goTo(k, k.hx + Math.sin(G.t * .7) * 8, k.hz + Math.cos(G.t * .7) * 4.5, d < 6 ? 6.6 : 5, dt); break;
    case 'danca': spin = Math.sin(G.t * 4) * .8; lift = Math.abs(Math.sin(G.t * 8)) * .16; tilt = Math.sin(G.t * 4) * .2; if (Math.random() < dt * 1.6 && d < 30) spawn(SH.nota, k.x + rnd(-.4, .4), k.y + 1, k.z, { vy: 1.4, g: -.4, c: pick(['#ff7bb0', '#ffd447', '#49c6e5']), s: .3, l: 1.2 }); break;
    case 'cava': tilt = 0; if (Math.random() < dt * 9 && d < 40) spawn(SH.fumaca, k.x - Math.sin(k.yaw) * .4, k.y + .1, k.z - Math.cos(k.yaw) * .4, { vx: -Math.sin(k.yaw) * 2, vz: -Math.cos(k.yaw) * 2, vy: 3, c: '#e8c27c', s: .16 }); anim = 1; if (k.t < 0) { k.t = 5; k.yaw = rnd(6); } break;
    case 'surfa': { const a = G.t * .45; k.x = k.hx + Math.sin(a) * 9; k.z = k.hz + Math.cos(a) * 4; k.y = .24 + Math.sin(G.t * 1.6) * .06 + mar(k.x, k.z); k.yaw = a + 1.57; tilt = Math.sin(G.t * 1.6) * .2; if (!k.board) { k.board = 1; const g = new T.Mesh(new T.SphereGeometry(1, 12, 8), k.m.mats.main); g.geometry.dispose(); const S = G.makeBoard(); S.position.y = -.05; m.add(S); } if (Math.random() < dt * 8 && d < 40) spawn(SH.gota, k.x, .2, k.z, { vy: 2, s: .15, c: '#d9f6ff' }); break; }
    case 'capi': { const a = G.t * .12, cx = SPOT.lagoa.x, cz = SPOT.lagoa.z; const s = Math.sin(a) * .9 + 1.2; k.x = cx + Math.sin(s) * 45; k.z = cz + Math.cos(s) * 37; const gy = H(k.x, k.z); k.yaw = Math.cos(a) > 0 ? s + 1.57 : s - 1.57; if (k.capi) { k.capi.position.set(k.x, gy, k.z); k.capi.rotation.y = k.yaw; k.capi.swing.value = Math.sin(G.t * 6) * .4; } k.y = gy + 1; break; }
    case 'bonde': { const p = G.tram.pos(); k.x = p[0]; k.y = p[1] + 1.05; k.z = p[2]; k.yaw = p[3]; break; }
    case 'caixa': if (k.box) { k.box.position.set(k.x, k.y, k.z); const w = Math.sin(G.t * 20) * (Math.sin(G.t * 1.7) > .4 ? .08 : 0); k.box.rotation.z = w; m.visible = false; if (d < 1.5) { burst(SH.fumaca, k.box.position, 10, { s: .4 }); k.box.free(); k.box = null; k.b = 'foge'; m.visible = true; G.sfx.puf(); pow('SURPRESA!', m.position); } } break;
    default: if (d < 12) k.yaw += angDiff(k.yaw, Math.atan2(pl.p.x - k.x, pl.p.z - k.z)) * Math.min(1, dt * 3);
  }
  if (k.sp > .05 && !['surfa', 'capi', 'bonde'].includes(k.b)) { const q = { x: k.x + Math.sin(k.yaw) * k.sp * dt, z: k.z + Math.cos(k.yaw) * k.sp * dt }; push(q, .3, k.y, .6); const g = ground(q.x, q.z, k.y + .3); const wt = waterAt(q.x, q.z); if (g.y > wt - .1 && Math.abs(g.y - k.y) < 1.4) { k.x = q.x; k.z = q.z; k.y = damp(k.y, g.y, 14, dt); } else { k.yaw += 2; k.go = false; } }
  k.ph += dt * (3 + k.sp * 2.6); k.am = damp(k.am || 0, k.sp > .2 ? clamp(k.sp / 4, .3, .9) : 0, 12, dt); m.swing.value = anim ? Math.sin(G.t * 18) * .7 : Math.sin(k.ph) * k.am; m.tail.value = Math.sin(G.t * 2.4 + k.hx) * .35; m.position.set(k.x, k.y + lift + Math.abs(Math.sin(k.ph)) * .062 * k.am, k.z); m.rotation.set(0, k.yaw + spin, tilt); m.scale.set(1, sq * (k.b === 'dorme' ? .78 : 1), 1); m.children[0].scale.setScalar(G.pow.cabeca > 0 ? 1.4 : 1);
  if (k.album && d < 42 && Math.random() < dt * 1.2) spawn(SH.estrela, k.x + rnd(-.6, .6), k.y + rnd(.3, 1.4), k.z + rnd(-.6, .6), { c: '#ffe25c', s: .2, g: -.6, l: .7, w: 2 });
  const reach = k.b === 'surfa' || k.b === 'capi' ? 1.7 : pl.st === 'carona' && k.b === 'bonde' ? 6 : pl.veh ? 1.8 : 1.25; if (k.b !== 'caixa' && d < reach && Math.abs(dy) < 1.8 && !G.freeze && G.mode === 'jogo') hug(k);
}
export function hug(k) {
  if (k.done) return; k.done = 1; G.did('gato'); G.sfx.pega(); setTimeout(() => G.sfx.miau(rnd(.9, 1.4)), 260); setFace('feliz', 2); pow(pick(ACHEI), k.m.position, { s: 46 }); burst(SH.coracao, k.m.position, 14, { c: ['#ff5d9d', '#ff9cc4', '#ffd1e6'], up: 6, s: .34 }); confetti(k.m.position, k.album ? 40 : 16); G.pose = 'abraco'; G.freeze = k.album ? 1.3 : .7; setTimeout(() => { if (G.pose === 'abraco') G.pose = null; }, G.freeze * 1000);
  if (k.capi) { const c = k.capi; k.capi = null; setTimeout(() => c.free(), 1500); }
  if (k.onHug) k.onHug(k); if (k.album) { G.save.cats.push(k.def.id); addFish(20); G.ui.sticker(k.def); G.checkStory(); } else if (k.stray) { G.save.friends++; addFish(5); G.ui.toast(`${k.def.n} virou seu amigo!`, 'pata'); } store();
  const i = live.indexOf(k); live.splice(i, 1); k.keep = 1; k.m.scale.set(1, 1, 1); if (k.m.children.length > 1) k.m.children.slice(1).forEach(c => k.m.remove(c)); G.follow.push(k); if (G.follow.length > 6) { const o = G.follow.shift(); burst(SH.fumaca, o.m.position, 6, {}); o.m.free(); }
}
export function addFish(n) { G.save.fish += n; G.save.xp += n; G.ui.fish(n); } // todo peixinho ganho também vale nível
function follow(dt) {
  G.follow.forEach((k, i) => { const t = G.trail[Math.min(G.trail.length - 1, 4 + i * 4)]; if (!t) return; const m = k.m, sd = (i % 2 ? 1 : -1) * .75, q = G.trail[Math.min(G.trail.length - 1, 5 + i * 4)], ta = Math.atan2(t[0] - q[0], t[2] - q[2]), dx = t[0] + Math.cos(ta) * sd - m.position.x, dz = t[2] - Math.sin(ta) * sd - m.position.z, d = Math.hypot(dx, dz); if (d > 25) m.position.set(t[0], t[1], t[2]); if (d > .15) { const s = Math.min(1, dt * 7); m.position.x += dx * s; m.position.z += dz * s; m.rotation.y += angDiff(m.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 9); } const gy = Math.max(ground(m.position.x, m.position.z, Math.max(t[1], m.position.y) + .4).y, waterAt(m.position.x, m.position.z) - .35); m.position.y = damp(m.position.y, Math.abs(t[1] - gy) > 2.5 ? t[1] : gy, 12, dt); const v = Math.min(9, d * 4); k.ph += dt * (3 + v * 2.4); k.am = damp(k.am || 0, d > .3 ? clamp(v / 4, .3, .85) : 0, 12, dt); m.swing.value = Math.sin(k.ph) * k.am; m.children[0].position.y = Math.abs(Math.sin(k.ph)) * .062 * k.am; m.tail.value = Math.sin(G.t * (k.def.id && G.save.pet[k.def.id] && G.save.pet[k.def.id].w ? 9 : 3) + i) * .4; m.visible = pl.st !== 'asa' && pl.st !== 'carona' && !G.drive; m.children[0].scale.setScalar(G.pow.cabeca > 0 ? 1.4 : 1); });
}
export function dropHome() { if (!G.follow.length) return; const n = G.follow.filter(k => !k.pas).length; G.follow.forEach(k => { burst(SH.coracao, k.m.position, 5, { c: '#ff7bb0' }); k.m.free(); }); G.follow.length = 0; if (!n) return; G.save.home += n; addFish(n * 5); G.sfx.vence(); G.ui.toast(`${n} ${n > 1 ? 'gatinhos chegaram' : 'gatinho chegou'} em casa!`, 'casa'); confetti(pl.p, 30); home.forEach(h => h.m.free()); home.length = 0; store(); }
function homeCats() { const near = Math.hypot(pl.p.x - SPOT.casa.x, pl.p.z - SPOT.casa.z) < 60; const w = Math.min(9, G.save.cats.length); if (near && home.length !== w) { home.forEach(h => h.m.free()); home.length = 0; G.save.cats.slice(-9).forEach((id, i) => { const c = catById[id]; if (!c) return; const m = makeCat(visual(id), .92); const x = SPOT.casa.x - 5 + (i % 5) * 2.5, z = SPOT.casa.z + 7 + Math.floor(i / 5) * 2; const y = i === 0 ? PAV + 3.1 : PAV; m.position.set(x, y, i === 0 ? SPOT.casa.z + 7.6 : z); m.rotation.y = rnd(-1, 1); G.world.add(m); home.push({ m, k: rnd(6) }); }); } else if (!near && home.length) { home.forEach(h => h.m.free()); home.length = 0; } }
export function updateHome(dt) { for (const h of home) { h.m.tail.value = Math.sin(G.t * 2 + h.k) * .5; h.m.rotation.z = Math.sin(G.t * 1.4 + h.k) * .04; h.m.scale.y = 1 + Math.sin(G.t * 2.6 + h.k) * .02; } }
// miado que chama os gatinhos
export function callCats() {
  if (G.pancada && G.pancada()) return; // no ar, a patinha vira pancada (depois do Roncador)
  if (G.superMiau && G.superMiau()) return; // na história, o Supermiado tem serviço a fazer
  G.miou = G.t; G.sfx.miau(1.25, .26); setFace('lingua', .8); speak(heroi().chama, () => pl.p, { dy: 1.95, l: 1.1, who: 'eu' }); let best = null, bd = 1e9; for (const k of live) { const d = Math.hypot(k.x - pl.p.x, k.z - pl.p.z) - (k.album ? 40 : 0); if (d < bd) { bd = d; best = k; } }
  setTimeout(() => {
    if (best && Math.hypot(best.x - pl.p.x, best.z - pl.p.z) < 85) { const d = Math.hypot(best.x - pl.p.x, best.z - pl.p.z); G.sfx.miau(1.5, clamp(.25 - d * .002, .06, .25)); if (d < 40) speak('Miau!', () => best.m.position, { dy: 1.2, l: 1.8, who: best }); paws(best.x, best.z); G.hint = { x: best.x, z: best.z, t: 9 }; }
    else { const c = nextCat(); if (c) { const p = placeOf(c); paws(p.x, p.z); G.hint = { x: p.x, z: p.z, t: 12 }; G.ui.caption(c.d); } else G.ui.toast('Agora só miados distantes... tente em outra hora ou outro clima!', 'pata'); }
  }, 700);
}
export function nextCat() { const o = CATS.filter(c => !G.save.cats.includes(c.id) && available(c)); o.sort((a, b) => placeOf(a).distanceTo(pl.p) - placeOf(b).distanceTo(pl.p)); return o[0]; }
function paws(x, z) { const a = Math.atan2(x - pl.p.x, z - pl.p.z); for (let i = 1; i < 10; i++) setTimeout(() => { const r = 1 + i * .95, px = pl.p.x + Math.sin(a) * r, pz = pl.p.z + Math.cos(a) * r; spawn(SH.pata, px, Math.max(ground(px, pz, pl.p.y + .5).y, 0) + .5, pz, { c: '#ffd447', s: .42, g: -.2, l: 1.6, r: 0 }); }, i * 80); }
