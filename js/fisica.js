// Física de desenho animado: gente desvia, nada atravessa nada e batida só faz POF!
import { clamp, rnd, pick } from './ink.js';
import { push, H, waterAt, ground } from './world.js';
import { G } from './state.js';
import { SH, burst, pow } from './fx.js';
import { VEH } from './chars.js';
import { pl, setFace } from './player.js';
import { npcs } from './play.js';
import { peds, cars, vehs, zoo } from './life.js';
import { fixos } from './moradores.js';
const near = (x, z) => Math.hypot(x - pl.p.x, z - pl.p.z);
// corpo de cada veículo: círculos na frente e atrás [distância do centro, raio]
const GRANDE = [[.74, .8], [-.74, .8]], FINO = [[.42, .4], [-.42, .4]], PE = [[0, .4]];
export const corpo = k => VEH[k].big ? GRANDE : FINO;
const circ = (x, z, yaw, C) => C.map(([d, r]) => ({ x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d, r }));

// ---------- quem está por perto neste quadro ----------
export const extras = []; // corpos parados de outros módulos (helicópteros)
const corpos = [], av = [-1.5, 0, 1.5].map(d => ({ d, x: 0, z: 0, y: 0, r: .72, m: { visible: false } })); // av: o corpo do aviãozinho estacionado
function junta(solto) {
  { const a = G.aviao; for (const q of av) { q.m.visible = !!a; if (a) { q.x = a.x + Math.sin(a.yaw) * q.d; q.z = a.z + Math.cos(a.yaw) * q.d; q.y = a.y; } } }
  corpos.length = 0; for (const p of peds) if (p.k && p.m.visible) corpos.push({ x: p.x, z: p.z, r: .38, q: p });
  for (const L of [npcs, fixos, av, extras]) for (const n of L) if (n.m.visible && near(n.x, n.z) < 70) corpos.push({ x: n.x, z: n.z, r: n.r || .45, q: n });
  for (const v of vehs) if (!v.rider && near(v.x, v.z) < 70) for (const c of circ(v.x, v.z, v.yaw, corpo(v.k))) corpos.push({ ...c, q: v });
  if (solto) corpos.push({ x: pl.p.x, z: pl.p.z, r: pl.veh ? 1.1 : .45, q: pl });
}
// quanto virar para não trombar com quem está na frente
export function desvia(p, a) {
  let t = 0; const s = Math.sin(a), c = Math.cos(a);
  for (const o of corpos) { if (o.q === p) continue; const dx = o.x - p.x, dz = o.z - p.z, f = dx * s + dz * c, folga = o.r + .65; if (f < 0 || f > 3 + folga) continue; const l = dx * c - dz * s; if (Math.abs(l) < folga) t -= (l < -.05 ? -1 : 1) * (1 - Math.abs(l) / folga * .5) * (1 - Math.max(0, f - folga) / 3) * 1.25; }
  return clamp(t, -1.5, 1.5);
}

// ---------- batida: estrelas e tremidinha, nada quebra ----------
let pofT = -9;
export function pof(x, y, z, f) { if (G.t - pofT < .55) return; pofT = G.t; pow('POF!', { x, y, z }, { dy: .9, s: 34 + Math.min(18, f), c: '#ffd447' }); burst(SH.estrela, { x, y: y + .6, z }, 9, { c: ['#ffd447', '#fff', '#ff9d2e'], up: 4, s: .3 }); G.cam.shake = Math.max(G.cam.shake, clamp(f * .035, .2, .7)); G.sfx.pof(); setFace('uau', .7); }
// tira quem joga de dentro de alguma coisa; n é a direção para fora, vx/vz a velocidade da coisa
function empurra(nx, nz, pen, dt, vx = 0, vz = 0) {
  const v = pl.veh, k = v ? pen : Math.min(pen, dt * 14); pl.p.x += nx * k; pl.p.z += nz * k; push(pl.p, v ? .8 : .38, pl.p.y, 1.4);
  const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), sp = v ? pl.sp : 0, f = -((v ? s * sp : pl.v.x) - vx) * nx - ((v ? c * sp : pl.v.z) - vz) * nz;
  if (v && f > .5) { const frente = Math.abs(s * nx + c * nz); if (f > 4 && frente > .5) { pl.sp = -Math.sign(pl.sp || 1) * Math.min(6, f * .4); pof(pl.p.x - nx, pl.p.y, pl.p.z - nz, f); } else pl.sp *= 1 - .6 * frente; } return f;
}
// círculo contra caixa virada: devolve a saída mais curta
function caixa(o, x, z, yaw, hw, hl) {
  const s = Math.sin(yaw), c = Math.cos(yaw), dx = o.x - x, dz = o.z - z, u = dx * s + dz * c, w = dx * c - dz * s, au = Math.abs(u), aw = Math.abs(w); if (au > hl + o.r || aw > hw + o.r) return null;
  let nu, nw, pen; if (au > hl && aw > hw) { nu = (au - hl) * Math.sign(u); nw = (aw - hw) * Math.sign(w); const d = Math.hypot(nu, nw); if (d >= o.r) return null; pen = o.r - d; nu /= d; nw /= d; } else if (hw - aw < hl - au) { nu = 0; nw = Math.sign(w || 1); pen = hw + o.r - aw; } else { nw = 0; nu = Math.sign(u || 1); pen = hl + o.r - au; }
  return { nx: s * nu + c * nw, nz: c * nu - s * nw, pen, u, w };
}

const FALA = ['OPA!', 'EPA!', 'UFA!', 'EITA!']; let falaT = 0;
export function updateFisica(dt) {
  falaT -= dt; const p = pl.p, solto = !G.drive && !G.emCasa() && (pl.st === 'livre' || pl.st === 'veiculo'), V = pl.veh; junta(solto);
  // gente com gente
  for (let i = 0; i < peds.length; i++) { const a = peds[i]; if (!a.k) continue; for (let j = i + 1; j < peds.length; j++) { const b = peds[j]; if (!b.k) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > .72 || d < .001) continue; const k = Math.min(.72 - d, dt * 3) / d * .5; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } }
  for (const v of vehs) if (v.vx || v.vz) rola(v, dt);
  if (!solto) return;
  const eu = () => circ(p.x, p.z, pl.yaw, V ? corpo(V.k) : PE), vel = V ? pl.sp : 0, s = Math.sin(pl.yaw), c = Math.cos(pl.yaw);
  // gente na rua: sai da frente do veículo com um pulinho e abre caminho para quem anda
  for (const q of peds) { if (!q.k || near(q.x, q.z) > 14 || Math.abs(q.y - p.y) > 1.8) continue; const dx = q.x - p.x, dz = q.z - p.z, u = dx * s + dz * c, w = dx * c - dz * s;
    if (vel > 2.5 && u > 0 && u < vel * .75 + 1.6 && Math.abs(w) < 1.5 && !(q.pulo > 0)) { const l = Math.sign(w || rnd(-1, 1)); q.pulo = .5; q.lx = c * l * 5; q.lz = -s * l * 5; if (falaT < 0) { falaT = .8; pow(pick(FALA), { x: q.x, y: q.y, z: q.z }, { dy: q.h, s: 28, c: '#fff' }); } }
    for (const o of eu()) { const ex = q.x - o.x, ez = q.z - o.z, d = Math.hypot(ex, ez) || .01, pen = o.r + .36 - d; if (pen <= 0) continue; const nx = ex / d, nz = ez / d, r = { x: q.x + nx * pen, z: q.z + nz * pen }; push(r, .35, q.y, 1.6, .4); if (V || pl.speed > 1) { q.x = r.x; q.z = r.z; } const g2 = o.r + .36 - Math.hypot(q.x - o.x, q.z - o.z); if (g2 > .01) { empurra(-nx, -nz, g2, dt); if (V) pl.sp *= .5; } } }
  // quem dá missão, os moradores e as rodinhas não saem do lugar
  for (const L of [npcs, fixos, av, extras]) for (const n of L) { if (!n.m.visible || near(n.x, n.z) > 5 || Math.abs(n.y - p.y) > 1.8) continue; for (const o of eu()) { const ex = o.x - n.x, ez = o.z - n.z, d = Math.hypot(ex, ez) || .01, pen = o.r + (n.r || .4) - d; if (pen > 0) { if (V && pl.sp > 4) { pl.sp = -1.5; if (falaT < 0) { falaT = .8; pow('OPA!', { x: n.x, y: n.y, z: n.z }, { dy: 2.2, s: 30, c: '#fff' }); } } empurra(ex / d, ez / d, pen, dt); } } }
  // veículos parados: rolam um pouquinho quando levam uma batida
  for (const v of vehs) { if (v === V || v.rider || near(v.x, v.z) > 6 || Math.abs(v.y - p.y) > .9) continue; for (const o of eu()) for (const e of circ(v.x, v.z, v.yaw, corpo(v.k))) { const ex = o.x - e.x, ez = o.z - e.z, d = Math.hypot(ex, ez) || .01, pen = o.r + e.r - d; if (pen <= 0) continue; const nx = ex / d, nz = ez / d; if (V) { v.vx = (v.vx || 0) - nx * Math.max(1, Math.abs(vel) * .35); v.vz = (v.vz || 0) - nz * Math.max(1, Math.abs(vel) * .35); const h = Math.hypot(v.vx, v.vz); if (h > 9) { v.vx *= 9 / h; v.vz *= 9 / h; } } empurra(nx, nz, pen, dt); } }
  // bichinhos
  for (const a of zoo) { if (a.k !== 'dog' && a.k !== 'capivara' || near(a.x, a.z) > 9) continue; const R = a.k === 'dog' ? .3 : .55, u = (a.x - p.x) * s + (a.z - p.z) * c, w = (a.x - p.x) * c - (a.z - p.z) * s; let ax = 0, az = 0; if (vel > 2.5 && u > 0 && u < vel * .5 + 1.4 && Math.abs(w) < 1.4) { const l = Math.sign(w || 1); ax = c * l * dt * 6; az = -s * l * dt * 6; } for (const o of eu()) { const ex = a.x - o.x, ez = a.z - o.z, d = Math.hypot(ex, ez) || .01, pen = o.r + R - d; if (pen > 0) { ax += ex / d * pen; az += ez / d * pen; } } if (ax || az) { const q = { x: a.x + ax, z: a.z + az }; push(q, .4, H(q.x, q.z), 1); if (H(q.x, q.z) > waterAt(q.x, q.z) + .1) { a.x = q.x; a.z = q.z; } } }
  // trânsito
  for (const k of cars) { const m = k.m, bus = k.k === 'onibus', y = m.position.y; if (near(m.position.x, m.position.z) > 8 || p.y < y - 1.5 || p.y > y + 3.6) continue; const cam = k.k === 'caminhao', top = cam ? 3.5 : bus ? 2.9 : 1.8, hw = cam ? 1.25 : bus ? 1.15 : .88, hl = cam ? 4.15 : bus ? 3.35 : 1.8;
    for (const o of eu()) { const h = caixa(o, m.position.x, m.position.z, m.rotation.y, hw, hl); if (!h) continue;
      if (p.y - y > top * .6) { if (pl.v.y <= 0) { p.y = y + top; pl.v.y = 13; pl.on = false; pl.flap = 1; pow('PÓIN!', p); G.sfx.boing(); } break; }
      if (V && !k.fila && pl.sp > k.v && Math.cos(m.rotation.y - pl.yaw) > .7 && (m.position.x - p.x) * s + (m.position.z - p.z) * c > .8) { if (!(k.foge > 0)) { pow('OPA!', { x: m.position.x, y: y + 1, z: m.position.z }, { s: 34, dy: 1.4, c: '#ffd447' }); G.sfx.bibi(); } k.foge = 1.8; k.v = Math.max(k.v, Math.min(20, pl.sp + 2)); k.bate = 0; } // encostou por trás: o carro da frente acelera e abre caminho
      const cv = [Math.sin(m.rotation.y) * k.v, Math.cos(m.rotation.y) * k.v], f = empurra(h.nx, h.nz, h.pen, dt, cv[0], cv[1]); if (f > 4 && V && !(k.foge > 0)) { k.bate = 1; k.v *= .2; k.honk = Math.min(k.honk, .5); } else if (k.v > 1 && Math.abs(h.nx * Math.sin(m.rotation.y) + h.nz * Math.cos(m.rotation.y)) > .5) k.v *= .5; } }
  // bonde: espera quem está no trilho
  { const b = G.tram, m = b.m; if (!b.on && near(m.position.x, m.position.z) < 9 && Math.abs(p.y - m.position.y) < 2.4) { const yaw = m.rotation.y, o = { x: p.x, z: p.z, r: V ? 1 : .4 }, h = caixa(o, m.position.x, m.position.z, yaw, 1.1, 3.3); if (h) empurra(h.nx, h.nz, h.pen, dt); if (caixa(o, m.position.x + Math.sin(yaw) * b.dir * 3, m.position.z + Math.cos(yaw) * b.dir * 3, yaw, 1.2, 3.3)) b.wait = Math.max(b.wait, .3); } }
}
function rola(v, dt) { // veículo empurrado desliza e para
  const W = VEH[v.k].water, q = { x: v.x + v.vx * dt, z: v.z + v.vz * dt }; push(q, .8, v.y, 1.2); const seco = H(q.x, q.z) > waterAt(q.x, q.z) - .3; if (W ? !seco : seco) { v.x = q.x; v.z = q.z; } else v.vx = v.vz = 0; if (!W) v.y = ground(v.x, v.z, v.y + .4).y; const f = Math.exp(-3 * dt); v.vx *= f; v.vz *= f; if (Math.hypot(v.vx, v.vz) < .15) v.vx = v.vz = 0; v.mesh.position.set(v.x, v.y, v.z);
}
export function tiraDaRua(v, x, z, yaw, dt) { // o trânsito empurra de levinho o que ficou parado na pista
  const w = (v.x - x) * Math.cos(yaw) - (v.z - z) * Math.sin(yaw), l = Math.sign(w || 1); v.vx = Math.cos(yaw) * l * 2.4; v.vz = -Math.sin(yaw) * l * 2.4;
}
