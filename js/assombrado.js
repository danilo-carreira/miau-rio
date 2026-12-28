// O bosque assombrado: quando anoitece, uma estradinha se abre no Bosque da Barra. Abóboras acesas, corujas, fantasminhas, três encruzilhadas e, no fim, a casa da Bruxa. De dia, só mato.
import { T, clamp, damp, rnd, pick, seeded } from './ink.js';
import { H, CITY, BRUXA_P as P, CLAREIRA, FORQ, trilhaD, boxS, cylS, placasSoltas } from './world.js';
import { G, store } from './state.js';
import { pl, setPos, setFace } from './player.js';
import { SH, spawn, burst, pow, speak } from './fx.js';
import { sky, isNight } from './sky.js';
import { offer } from './life.js';
import { part, near } from './play.js';
import { makeCat } from './chars.js';
import { passa } from './portas.js';
import { snd } from './audio.js';
import { ENTRADA } from './recreio.js';
const PI = Math.PI, LUZ = { fx: [13] }, R = seeded(1031), pk = a => a[R() * a.length | 0], N = P.length;
export const CASA_B = { x: CLAREIRA.x, z: CLAREIRA.z - 13 }, PORTA_B = { x: CLAREIRA.x, z: CLAREIRA.z - 8.6 };
export const susto = { on: 0, k: 0, erros: 0, S: null };
const dir = i => { const a = P[clamp(i - 1, 0, N - 1)], b = P[clamp(i + 1, 0, N - 1)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); }, lado = (i, l) => { const a = dir(i), p = P[clamp(i, 0, N - 1)]; return [p[0] + Math.cos(a) * l, p[1] - Math.sin(a) * l, a]; }; // l positivo: à esquerda de quem entra

// ---------- peças de Halloween, todas de cara simpática ----------
export function abobora(g, x, y, z, ry, s = 1, cara = 'ri', luz = 1) {
  const o = luz ? LUZ : {}, c = luz ? '#ffd24a' : '#3a1f12', p = (a, b, d) => [x + (Math.cos(ry) * a + Math.sin(ry) * d) * s, y + b * s, z + (-Math.sin(ry) * a + Math.cos(ry) * d) * s];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + ry; g.sph(x + Math.sin(a) * .24 * s, y + .46 * s, z + Math.cos(a) * .24 * s, .36 * s, .46 * s, .36 * s, i % 2 ? '#f08a24' : '#e87516', { seg: 9 }); } g.cyl(...p(.02, 1, 0), .08 * s, .3 * s, '#5a7a34', { seg: 6, rz: .2 });
  for (const e of [-1, 1]) g.cone(...p(e * .2, .6, .55), .12 * s, .2 * s, c, { ry, seg: 3, rz2: .04, ...o }); g.cone(...p(0, .47, .61), .05 * s, .09 * s, c, { ry, seg: 3, rz2: .03, ...o });
  if (cara === 'triste') g.tor(...p(0, .2, .56), .17 * s, .035 * s, c, { ry, arc: PI, seg: 10, ...o }); else { g.tor(...p(0, .4, .56), .2 * s, .042 * s, c, { ry, rz: PI, arc: PI, seg: 10, ...o }); for (const e of [-.09, .07]) g.box(...p(e, .25, .6), .05 * s, .07 * s, .03 * s, '#f08a24', { ry }); }
}
export function seca(g, x, y, z, s, cara) { // árvore pelada de galho torto
  const c = '#4a3650', c2 = '#5d4664'; let q = [x, y - .2, z]; const a0 = R() * 6; for (let i = 1; i <= 4; i++) { const t = i / 4, n = [x + Math.sin(a0) * .5 * s * Math.sin(t * 3), y + 4.4 * s * t, z + Math.cos(a0) * .5 * s * Math.sin(t * 3)]; g.bar(q, n, (.42 - .08 * i) * s, i % 2 ? c : c2, { seg: 7 }); q = n; }
  for (let i = 0; i < 6; i++) { const a = a0 + i * 1.9, h = (2 + i * .42) * s, l = (1.7 - i * .16) * s, m = [x + Math.sin(a) * l * .6, y + h + .35 * s, z + Math.cos(a) * l * .6], f = [x + Math.sin(a + .4) * l, y + h + 1.05 * s, z + Math.cos(a + .4) * l]; g.bar([x, y + h, z], m, .13 * s, c, { seg: 5 }); g.bar(m, f, .08 * s, c2, { seg: 4 }); g.bar(m, [m[0] + Math.sin(a - .9) * .5 * s, m[1] + .6 * s, m[2] + Math.cos(a - .9) * .5 * s], .05 * s, c2, { seg: 4 }); }
  if (cara !== undefined) { const k = Math.cos(cara), n = Math.sin(cara), p = (a, b, d) => [x + (k * a + n * d) * s, y + b * s, z + (-n * a + k * d) * s]; for (const e of [-1, 1]) { g.sph(...p(e * .17, 1.75, .34), .1 * s, .13 * s, .06 * s, '#b8ff7a', { seg: 8, ry: cara, ...LUZ }); g.sph(...p(e * .15, 1.73, .39), .04 * s, .06 * s, .03 * s, '#2b1a38', { seg: 6, ry: cara }); } g.sph(...p(0, 1.32, .36), .14 * s, .2 * s, .07 * s, '#2b1a38', { seg: 9, ry: cara }); }
}
function coruja(g, x, y, z, ry, aberta) { const k = Math.cos(ry), n = Math.sin(ry), p = (a, b, d) => [x + k * a + n * d, y + b, z - n * a + k * d]; g.cyl(x, y + .9, z, .1, 1.8, '#5d4664', { seg: 6 }); g.box(x, y + 1.8, z, .8, .12, .24, '#5d4664', { ry }); g.sph(...p(0, 2.25, 0), .3, .4, .28, '#8a5f3c', { seg: 11 }); g.sph(...p(0, 2.18, .16), .2, .27, .14, '#d9b48a', { seg: 9 }); for (const e of [-1, 1]) { g.cone(...p(e * .17, 2.66, 0), .08, .2, '#8a5f3c', { seg: 4 }); if (aberta) { g.sph(...p(e * .13, 2.42, .23), .13, .13, .06, '#ffe14a', { seg: 11, ry, ...LUZ }); g.sph(...p(e * .13, 2.42, .29), .055, .07, .03, '#17121f', { seg: 7, ry }); } else g.tor(...p(e * .13, 2.42, .26), .09, .02, '#3a2418', { ry, rz: PI, arc: PI, seg: 8 }); } g.cone(...p(0, 2.33, .3), .045, .1, '#ff9d2e', { rx: PI / 2, seg: 4 }); }
function lanterna(g, x, y, z, acesa) { g.bar([x, y - .1, z], [x + .15, y + 2.2, z], .07, '#3b2b48', { seg: 6 }); g.bar([x + .15, y + 2.2, z], [x + .6, y + 2.3, z], .05, '#3b2b48', { seg: 5 }); g.box(x + .6, y + 1.9, z, .3, .4, .3, acesa ? '#8dff9a' : '#3a3346', acesa ? LUZ : {}); g.cone(x + .6, y + 2.2, z, .26, .2, '#2b1f36', { seg: 4, ry: .785 }); g.box(x + .6, y + 1.67, z, .36, .06, .36, '#2b1f36'); }
const teia = (g, a, b, h) => { const c = '#e6dcf4', o = { seg: 3, sl: 1 }, m = [(a[0] + b[0]) / 2, h, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, u = [(b[0] - a[0]) / 2 / L, (b[1] - a[1]) / 2 / L], q = (r, t) => [m[0] + u[0] * Math.cos(t) * r * L, m[1] + Math.sin(t) * r * 1.1, m[2] + u[1] * Math.cos(t) * r * L]; for (let i = 0; i < 8; i++) { g.bar(m, q(1, i * .785), .012, c, o); for (const r of [.3, .55, .8]) g.bar(q(r, i * .785), q(r, (i + 1) * .785), .01, c, o); } g.sph(m[0], m[1] - .5, m[2], .13, .11, .13, '#2b1a38', { seg: 7 }); g.bar(m, [m[0], m[1] - .45, m[2]], .01, c, o); };
const fantasma = g => { g.half(0, .75, 0, .42, .5, .4, '#fdfaff', { seg: 13, ...LUZ }); g.cyl(0, .5, 0, .42, .55, '#fdfaff', { seg: 13, top: .98, ...LUZ }); for (let i = 0; i < 7; i++) g.sph(Math.sin(i * .9) * .31, .22, Math.cos(i * .9) * .31, .14, .16, .14, '#fdfaff', { seg: 6, ...LUZ }); for (const s of [-1, 1]) { g.sph(s * .14, .88, .37, .06, .09, .03, '#2b1a38', { seg: 8 }); g.sph(s * .23, .74, .35, .06, .035, .02, '#ffb3d2', { seg: 6 }); g.sph(s * .45, .68, .12, .13, .09, .1, '#fdfaff', { seg: 7, ...LUZ }); } g.sph(0, .7, .39, .055, .07, .03, '#5a3a6a', { seg: 7 }); };
const morcego = g => { g.sph(0, 0, 0, .16, .17, .15, '#3a2a55', { seg: 8 }); for (const s of [-1, 1]) { g.cone(s * .09, .19, 0, .06, .16, '#3a2a55', { seg: 4 }); g.sph(s * .06, .03, .13, .035, .04, .02, '#ffe14a', { seg: 5, ...LUZ }); g.cone(s * .32, .02, 0, .16, .5, '#4d3a75', { seg: 3, rz: -s * PI / 2, rz2: .03 }); g.cone(s * .5, -.04, 0, .1, .36, '#4d3a75', { seg: 3, rz: -s * PI / 2, rz2: .03 }); } };

// ---------- a casa por fora ----------
function casaFora(g) {
  const { x, z } = CASA_B, y = H(x, z), F = z + 4.2; g.bot(x, y - .3, z, 10.4, .8, 8.6, '#54466a'); g.at(x, y + .5, z, 0);
  const tab = (w, h, d, yy, dx, rz, c, c2) => { for (let i = 0; i < 5; i++) g.box(dx + Math.sin(-rz) * (h * (i + .5) / 5), yy + h * (i + .5) / 5, 0, w, h / 5 + .02, d, i % 2 ? c : c2, { rz }); }; tab(9, 4.2, 7.6, 0, 0, .02, '#6b4a78', '#75528a'); tab(7.6, 3.2, 6.8, 4.5, .25, -.05, '#7d5a92', '#6f4d82'); g.box(0, 4.3, 0, 10, .3, 8.6, '#3f2e52');
  // telhado de chapéu de bruxa, dobrado na ponta
  g.cone(.3, 9.2, 0, 6.6, 3.6, '#3a2a55', { seg: 10 }); g.cone(.5, 11.4, 0, 3.4, 3.8, '#443263', { seg: 10, rz: -.08 }); g.cone(1.1, 14, 0, 1.7, 3.4, '#3a2a55', { seg: 9, rz: -.34 }); g.cone(2.2, 15.7, 0, .8, 2.4, '#443263', { seg: 8, rz: -.95 }); g.tor(.3, 7.9, 0, 5.2, .28, '#ff8a2e', { rx: PI / 2, seg: 26 }); g.sph(3.3, 16.2, 0, .32, .32, .32, '#ffd447', { seg: 9, ...LUZ });
  g.box(-3.6, 9.6, -1, 1.2, 4.6, 1.2, '#5a4a6e', { rz: .1 }); g.box(-3.85, 12, -1, 1.6, .4, 1.6, '#3f2e52', { rz: .1 }); g.sph(-3.9, 12.3, -1, .5, .16, .5, '#8dff9a', { seg: 9, ...LUZ });
  // janelas acesas e a porta torta, aberta
  for (const [a, b, r] of [[-2.9, 2.1, .78], [2.9, 2.1, .78], [-1.7, 6.2, .7], [2.1, 6.2, .7]]) { const f = b > 4 ? 3.42 : 3.82; g.cyl(a, b, f, r, .1, '#ffb52e', { rx: PI / 2, seg: 16, ...LUZ }); g.tor(a, b, f + .04, r, .13, '#3a2a55', { seg: 16 }); g.box(a, b, f + .07, r * 2, .1, .06, '#3a2a55'); g.box(a, b, f + .07, .1, r * 2, .06, '#3a2a55'); } g.sph(-1.7, 6.05, 3.5, .22, .26, .04, '#2b1a38', { seg: 8 }); for (const s of [-1, 1]) g.cone(-1.7 + s * .13, 6.36, 3.5, .08, .2, '#2b1a38', { seg: 4 });
  g.box(0, 1.5, 3.84, 2.3, 3, .1, '#1c1026'); g.box(0, 1.35, 3.9, 1.7, 2.7, .04, '#ff9d2e', LUZ); g.box(0, 1.2, 3.93, 1, 2.2, .03, '#ffd98a', LUZ); for (const s of [-1, 1]) g.box(s * 1.2, 1.55, 3.95, .28, 3.2, .36, '#3f2e52', { rz: s * .04 }); g.box(0, 3.2, 3.95, 2.9, .3, .4, '#3f2e52', { rz: .06 }); g.box(1.75, 1.4, 4.4, .14, 2.7, 1.3, '#8a5a3a', { ry: -.5 }); g.sph(1.6, 1.4, 4.85, .09, .09, .09, '#ffd447', { seg: 7 }); g.box(0, .06, 5, 2.6, .12, 1.6, '#54466a');
  // vassoura encostada, caldeirão e varal de meias
  g.bar([-1.9, 0, 4.4], [-2.2, 2.7, 4], .05, '#b9804c', { seg: 6 }); g.cone(-1.86, .4, 4.42, .28, .9, '#e2b34a', { seg: 8 }); g.half(-5.9, 1.05, 4.6, 1, -1, 1, '#2b2a38', { seg: 14 }); g.tor(-5.9, 1.05, 4.6, 1, .12, '#3b3a4c', { rx: PI / 2, seg: 18 }); g.cyl(-5.9, 1, 4.6, .9, .06, '#8dff9a', { seg: 16, ...LUZ }); for (let i = 0; i < 4; i++) g.bar([-5.9 + Math.sin(i * 1.6) * .8, 0, 4.6 + Math.cos(i * 1.6) * .8], [-5.9 - Math.sin(i * 1.6) * .5, .3, 4.6 - Math.cos(i * 1.6) * .5], .1, '#6f4a33', { seg: 6 });
  for (const s of [5.6, 9.6]) g.cyl(s, 1.3, 3, .08, 3, '#3b2b48', { seg: 5 }); g.bar([5.6, 2.6, 3], [9.6, 2.6, 3], .02, '#e6dcf4', { seg: 3 }); for (let i = 0; i < 4; i++) { g.cyl(6.3 + i * .85, 2.1, 3, .1, .9, i % 2 ? '#fdfaff' : '#8dff9a', { seg: 7, fx: [7, 5] }); g.sph(6.3 + i * .85, 1.68, 3.1, .11, .09, .2, '#ff8a2e', { seg: 7 }); } g.off();
  placaSolta('CASA DA BRUXA', x, y + 4.15, F + .3, 0, 4.4);
}
const PL = []; const placaSolta = (...a) => PL.push(a);

// ---------- física: ligada só quando a estradinha existe; de dia, o mato fecha a entrada ----------
const NOITE = [], DIA = []; let dia = null; const liga = (L, on) => { for (const s of L) { s.y0 = on ? s.a : -99; s.y1 = on ? s.b : -98; } };
export function buildAssombrado() {
  const nov = s => { s.a = s.y0; s.b = s.y1; NOITE.push(s); return s; }, { x, z } = CASA_B, y = H(x, z);
  nov(boxS(x, z, 9.6, 7.6, y - 1, y + 9)); nov(cylS(x, z, 5.4, y + 7, y + 13)); nov(cylS(x - 5.9, z + 4.6, 1.05, y - 1, y + 1.2)); for (const s of [5.6, 9.6]) nov(cylS(x + s, z + 3, .14, y - 1, y + 2.8));
  for (const i of [3, 5]) for (const s of [-1, 1]) { const [a, b] = lado(i, s * 4.3); if (i === 3) nov(cylS(a, b, .5, 0, CITY + 4)); }
  for (const i of [2, 4, 6]) for (let k = -3; k <= 3; k++) { const [a, b] = lado(i, k * 1.7 + (i % 4 ? .8 : 0)), s = cylS(a, b, 1.15, -1, H(a, b) + 1.7); s.a = s.y0; s.b = s.y1; DIA.push(s); } liga(NOITE, 0);
}
function mato() { return part(g => { for (const s of DIA) { const y = H(s.x, s.z), c = pk(['#2f7d45', '#3a8f4a', '#27693c']); g.sph(s.x, y + .7, s.z, 1.35, 1.2, 1.3, c, { seg: 9, fx: [12, .015] }); g.sph(s.x + .7, y + .4, s.z + .5, .8, .7, .8, pk(['#357f52', '#4a9f4e']), { seg: 7, fx: [12, .015] }); if (R() < .4) g.sph(s.x, y + 1.5, s.z + .9, .16, .16, .1, '#ff7bb0', { seg: 6 }); } }); }

// ---------- monta a noite inteira (uma vez só, na primeira vez que alguém passa) ----------
let S = null;
function monta() {
  if (S) return; S = susto.S = { g: new T.Group(), gh: [], bat: [], olho: [], t: 0, ped: [] }; const add = m => { S.g.add(m); return m; };
  for (let k = 0; k < N - 1; k += 27) add(part(g => { // chão, cogumelos acesos, abóboras e árvores secas
    for (let i = k; i < Math.min(N - 1, k + 27); i++) {
      const v = j => { const a = dir(j), p = P[j], w = 2.1 + .35 * Math.sin(j * 1.7); return [[p[0] + Math.cos(a) * w, H(...p) + .06, p[1] - Math.sin(a) * w], [p[0] - Math.cos(a) * w, H(...p) + .06, p[1] + Math.sin(a) * w]]; }, [A, B] = v(i), [D, C] = v(i + 1); g.laje([A, B, C, D], i % 2 ? '#7b6788' : '#735f80', { fx: [10] }); if (i < 2) continue; const naF = FORQ.some(f => Math.abs(f.i - i) < 4);
      for (const s of [-1, 1]) { const [a, b] = lado(i, s * (2.6 + R() * .5)), y = H(a, b); if (R() < .5) { const c = pk(['#7be0ff', '#c58bff', '#8dff9a']); for (let q = 0; q < 2; q++) { const u = a + q * .3, h = .2 + R() * .26; g.cyl(u, y + h / 2, b, .045, h, '#fff6e2', { seg: 5 }); g.half(u, y + h, b, .16, .13, .16, c, { seg: 8, ...LUZ }); } } if (naF) continue;
        if (i % 7 === (s > 0 ? 3 : 6)) { const [u, w] = lado(i, s * 3), r = dir(i) + PI - s * .5; abobora(g, u, H(u, w), w, r, .8 + R() * .5, pk(['ri', 'ri', 'triste'])); } if (i % 5 === (s > 0 ? 1 : 4)) { const [u, w] = lado(i, s * (4.6 + R())); seca(g, u, H(u, w), w, .9 + R() * .5, R() < .55 ? Math.atan2(P[i][0] - u, P[i][1] - w) : undefined); } }
    } }));
  add(part(g => { // o portal: dois troncos que se abraçam, com uma abóbora de cada lado
    const [a, b, r] = lado(3, 4.2), [c, d] = lado(3, -4.2), y = CITY, m = P[3]; for (const [x, z, s] of [[a, b, 1], [c, d, -1]]) { let q = [x, y - .2, z]; for (let i = 1; i <= 7; i++) { const t = i / 7, l = s * (4.2 - 4 * t * t), n = [m[0] + Math.cos(r) * l, y + 5.4 * Math.sin(t * 1.57), m[1] - Math.sin(r) * l]; g.bar(q, n, .5 - .035 * i, i % 2 ? '#4a3650' : '#5d4664', { seg: 8 }); if (i > 2) g.bar(n, [n[0] + rnd(-.6, .6), n[1] + 1.1, n[2] + rnd(-.6, .6)], .07, '#4a3650', { seg: 4 }); q = n; } }
    for (const s of [-1, 1]) { const [x, z] = lado(1, s * 3.3); abobora(g, x, y, z, 0, 1.5, 'ri'); } abobora(g, m[0], y + 3.6, m[1] + .5, 0, .9, 'ri'); teia(g, [a, b], [m[0], m[1]], y + 3.4); teia(g, [m[0], m[1]], [c, d], y + 3.7);
    for (const i of [22, 58, 92, 128]) { const [x, z] = lado(i, 3.6), [u, w] = lado(i + 1, 6.4), h = H(x, z); teia(g, [x, z], [u, w], h + 1.9); g.bar([x, h, z], [x, h + 3.2, z], .13, '#4a3650', { seg: 6 }); g.bar([u, h, w], [u, h + 3.2, w], .13, '#4a3650', { seg: 6 }); }
  }));
  add(part(casaFora)); add(part(g => { const { x, z } = CLAREIRA; for (let i = 0; i < 17; i++) { const a = -1.3 + i / 16 * 5.75 - .3, r = 19 + R() * 3, u = x + Math.sin(a) * r, w = z + Math.cos(a) * r; if (Math.abs(u - x) < 4 && w > z) continue; i % 3 ? abobora(g, u, H(u, w), w, a + PI, .8 + R() * .7, i % 2 ? 'ri' : 'triste') : seca(g, u, H(u, w), w, 1.2, a + PI); } for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const w = z + 9 - i * 2.2, u = x + s * 2.4; g.cyl(u, H(u, w) + .4, w, .09, .8, '#3b2b48', { seg: 5 }); g.sph(u, H(u, w) + .92, w, .16, .18, .16, i % 2 ? '#8dff9a' : '#ff9d2e', { seg: 8, ...LUZ }); } }));
  // encruzilhadas: cada saída tem uma pista; a certa é sempre diferente das outras
  FORQ.forEach((f, n) => add(part(g => {
    const y = H(...f.p); g.cyl(f.p[0], y + .05, f.p[1], 5, .1, '#7b6788', { seg: 20, fx: [10], sl: 1 }); for (const [k, s] of [[f.a, 1], ...f.f.map(q => [q.a, 0])]) { const e = s ? 0 : 1, sx = Math.sin(k), cz = Math.cos(k); if (e) for (let i = 1; i < 6; i++) { const d = 3 + i * 2.5, x = f.p[0] + sx * d, z = f.p[1] + cz * d; g.quad(x, H(x, z) + .065, z, 3.9, 2.52, i % 2 ? '#7b6788' : '#735f80', { ry: k, fx: [10] }); }
      const u = f.p[0] + sx * 6.2 + cz * 2.7, w = f.p[1] + cz * 6.2 - sx * 2.7, h = H(u, w), olha = k + PI; if (n === 0) coruja(g, u, h, w, olha, s); else if (n === 1) lanterna(g, u, h, w, e); else abobora(g, u, h, w, olha, 1.35, s ? 'triste' : 'ri'); if (n === 1) lanterna(g, f.p[0] + sx * 7 - cz * 2.8, h, f.p[1] + cz * 7 + sx * 2.8, e); }
    const [u, w] = lado(f.i - 3, 3), h = H(u, w); g.cyl(u, h + .55, w, .5, 1.1, '#5d4664', { seg: 9 }); g.box(u, h + 1.5, w, 1.6, .9, .14, '#8a6a52', { ry: f.a + PI, rx: -.2 }); for (const q of [-.2, .05]) g.box(u + Math.sin(f.a + PI) * .1, h + 1.5 + q, w + Math.cos(f.a + PI) * .1, 1.2, .07, .06, '#fff6e2', { ry: f.a + PI, rx: -.2 }); S.ped[n] = [u, w];
  })));
  { const m = new T.MeshBasicMaterial({ color: '#8a78c4', transparent: true, opacity: .34, depthWrite: false, side: T.DoubleSide }), q = new T.SphereGeometry(1, 12, 8); S.nev = []; for (const f of FORQ) for (const e of f.f) for (let i = 0; i < 4; i++) { const o = new T.Mesh(q, m); o.scale.set(2.6 - i * .2, 2, 2.6 - i * .2); o.position.set(e.x + rnd(-1.6, 1.6), H(e.x, e.z) + .7 + i * .8, e.z + rnd(-1.6, 1.6)); add(o); S.nev.push(o); } }
  { const q = new T.SphereGeometry(1, 16, 8); S.rente = []; for (let i = 0; i < 12; i++) { const o = new T.Mesh(q, new T.MeshBasicMaterial({ color: i % 2 ? '#a08fd8' : '#7f6cc0', transparent: true, opacity: .15, depthWrite: false })); o.scale.set(rnd(4, 7), .42, rnd(2.6, 4)); add(o); S.rente.push(o); } }
  // placas atrevidas ao longo do caminho
  for (const [t, i, s] of [['VOLTE!', 13, 1], ['EU AVISEI...', 50, -1], ['ÚLTIMO AVISO', 88, 1], ['QUE TEIMOSIA!', 124, -1]]) { const [x, z] = lado(i, s * 3.5), y = H(x, z), r = dir(i) + PI - s * .35; placaSolta(t, x, y + 1.7, z, r, 2.8); add(part(g => { g.bar([x, y - .2, z], [x, y + 1.5, z], .1, '#5d4664', { seg: 6 }); })); } add(placasSoltas(PL));
  // olhos no escuro, fantasminhas e morcegos
  for (let k = 0; k < 3; k++) S.olho.push(add(part(g => { for (let i = 8 + k * 4; i < N - 6; i += 12) { const s = (i >> 2) % 2 ? 1 : -1, [x, z] = lado(i, s * (6.5 + R() * 2)), y = H(x, z) + .7 + R() * 1.6, a = Math.atan2(P[i][0] - x, P[i][1] - z), c = pk(['#ffe14a', '#8dff9a', '#ff9d2e']); for (const e of [-1, 1]) { g.sph(x + Math.cos(a) * e * .17, y, z - Math.sin(a) * e * .17, .11, .13, .05, c, { ry: a, seg: 8, ...LUZ }); g.sph(x + Math.cos(a) * e * .16 + Math.sin(a) * .05, y, z - Math.sin(a) * e * .16 + Math.cos(a) * .05, .035, .09, .03, '#17121f', { ry: a, seg: 5 }); } } })));
  for (const i of [18, 45, 64, 86, 118, 140]) { const m = add(part(fantasma)); m.castShadow = false; m.scale.setScalar(1.15); S.gh.push({ m, i, f: rnd(6), s: 0, cd: 0 }); } for (let i = 0; i < 9; i++) { const m = add(part(morcego)); m.castShadow = false; S.bat.push({ m, r: rnd(4, 9), h: rnd(3.4, 6.5), v: rnd(.9, 1.7) * (i % 2 ? 1 : -1), f: rnd(6) }); }
  S.g.visible = false; G.world.add(S.g);
}
const FALA_F = ['Siga a coruja que está de olho aberto.', 'Quem tem medo de luz sabe o caminho.', 'Todo mundo ri de quem erra. Siga quem não ri.'];
let breu = null; // o gato preto da Bruxa: aparece para quem se perde
function chamaBreu(f) { if (!breu) { breu = makeCat({ b: '#2b2636', w: '#3a3448', p: 'liso', e: '#ffe14a', h: 'laco' }, 1.15); S.g.add(breu); } const [x, z] = P[f.i + 3]; breu.position.set(x, H(x, z), z); breu.rotation.y = f.a + PI; breu.visible = true; speak('Miau! É por aqui!', () => breu.position, { dy: 1.6, l: 4, who: breu }); G.sfx.miau(.9); G.hint = { x: P[f.i + 7][0], z: P[f.i + 7][1], t: 14 }; }

// ---------- a cada quadro ----------
let checa = 0, D = 999, ult = 0, uiva = 9, espera = 0, minha = 0;
const EU_FALO = ['Só estou... passeando. À noite. Num bosque.', 'Não foi medo. Foi frio na barriga.', 'Fantasma, você viu um gatinho por aí?'];
export function updateAssombrado(dt) {
  if (!dia) { dia = mato(); G.world.add(dia); } const p = pl.p, perto = p.x < -940 && p.x > -1500 && p.z < 130 && !G.emCasa(), noite = isNight(); if ((checa -= dt) < 0) { checa = .15; D = perto ? Math.min(trilhaD(p.x, p.z), Math.hypot(p.x - ENTRADA.x, p.z - ENTRADA.z)) : 999; }
  const dentro = D < 34 && p.z < -47, on = !G.noReino && (perto && (noite || dentro && susto.on) || G.naBruxa) ? 1 : 0; dia.visible = perto && !on;
  if (on !== susto.on) { susto.on = on; if (on) monta(); if (S) S.g.visible = !!on; liga(NOITE, on); liga(DIA, on ? 0 : 1); if (D < 80) { G.sfx.range(1); burst(SH.fumaca, { x: ENTRADA.x, y: CITY + 1, z: ENTRADA.z - 4 }, 16, { v: 5, s: .8, up: 3, c: '#b9a5e6' }); } susto.erros = 0; if (breu) breu.visible = false; }
  sky.prende = on && dentro || G.naBruxa || G.noiteL2 ? 1 : 0; susto.k = damp(susto.k, on && !G.naBruxa ? clamp((105 - D) / 62, 0, 1) : 0, G.naBruxa ? 9 : 1.6, dt); sky.susto = susto.k < .004 ? 0 : susto.k;
  // a música começa já na avenida, quando a estradinha aparece ao lado
  if (on && D < 78 && G.mode === 'jogo' && !G.naBruxa) { if (snd.mood === 'dia' || snd.mood === 'noite') { snd.mood = 'medo'; minha = 1; } } else if (minha && !G.naBruxa) { minha = 0; if (snd.mood === 'medo') snd.mood = 'noite'; }
  if (!perto || G.mode !== 'jogo') return;
  // de dia: o banquinho para esperar a noite
  if (!noite && !on && near(ENTRADA.x + 8.6, ENTRADA.z) < 5 && pl.st === 'livre' && !pl.veh && !G.mission && !G.ev && !G.drive) { offer('Esperar a noite', 'lua', .6, () => G.ui.pageTurn(() => { sky.hour = 19.7; sky.night = 1; pow('ZZZ...', pl.p, { dy: 2.2, c: '#c9b2f2' }); G.sfx.coruja(); })); if (G.marca('dica', 'bosqueDia')) G.ui.caption('Dizem que aqui, só de noite, aparece uma estradinha... Sente e espere escurecer!'); }
  if (!on || !S) return; const t = G.t; S.t += dt; G.evT = Math.max(G.evT, 25);
  if (D < 60 && !G.mission && G.marca('dica', 'bosqueNoite')) { G.ui.caption('Ué... essa estradinha não estava aqui de dia! Aonde será que ela vai?'); G.hint = S.seta = { x: ENTRADA.x, z: ENTRADA.z - 4, t: 25 }; store(); } if (dentro && S.seta && G.hint === S.seta) G.hint = S.seta = null;
  if (dentro && G.marca('dif', 'bosque')) { setFace('uau', 1.6); setTimeout(() => speak(pick(EU_FALO), () => pl.p, { dy: 2.1, who: 'eu' }), 1500); store(); }
  if ((uiva -= dt) < 0 && D < 70) { uiva = rnd(9, 17); Math.random() < .55 ? G.sfx.coruja(rnd(.5, 1)) : G.sfx.uivo(rnd(.3, .6)); }
  S.olho.forEach((m, i) => { m.visible = Math.sin(t * .7 + i * 2.1) > -.35 && Math.sin(t * 5.3 + i * 4) > -.95; }); S.nev.forEach((m, i) => { m.position.y += Math.sin(t * .8 + i) * dt * .12; m.rotation.y = t * .2 + i; });
  for (const b of S.bat) { const c = P[clamp(S.ib || 0, 0, N - 1)], a = t * b.v + b.f; b.m.position.set(c[0] + Math.sin(a) * b.r, H(...c) + b.h + Math.sin(t * 2.1 + b.f) * .7, c[1] + Math.cos(a) * b.r); b.m.rotation.y = a + (b.v > 0 ? 1.57 : -1.57); b.m.scale.set(.55 + .75 * Math.abs(Math.sin(t * 9 + b.f)), 1.2, 1.2); }
  { let b = 0, m = 1e9; for (let i = 0; i < N; i += 3) { const d = (P[i][0] - p.x) ** 2 + (P[i][1] - p.z) ** 2; if (d < m) { m = d; b = i; } } S.ib = b; }
  for (const q of S.gh) { // fantasminhas: boiam no caminho, dizem BU e somem de vergonha
    q.cd -= dt; const c = P[q.i], a = dir(q.i), l = Math.sin(t * .5 + q.f) * 4.4; q.s = damp(q.s, q.cd > 0 ? 0 : 1, 4, dt); q.m.visible = q.s > .03; q.m.scale.setScalar(1.15 * q.s + .001); q.m.position.set(c[0] + Math.cos(a) * l, H(...c) + .35 + Math.sin(t * 1.7 + q.f) * .22, c[1] - Math.sin(a) * l); q.m.rotation.y = Math.atan2(p.x - q.m.position.x, p.z - q.m.position.z);
    if (q.cd <= 0 && q.s > .8 && pl.st === 'livre' && near(q.m.position.x, q.m.position.z) < 1.9) { q.cd = 9; pow('BU!', q.m.position, { dy: 2, s: 70, c: '#fdfaff' }); G.sfx.risada(.8); setFace('uau', 1.2); burst(SH.estrela, q.m.position, 12, { c: ['#fdfaff', '#c9b2f2'] }); pl.v.y = 5; pl.on = false; pl.air = .2; if (G.marca('dif', 'fantasma')) { G.ganha(10, 'Levou um susto de mentirinha!'); store(); } else if (Math.random() < .5) speak(pick(['Hihihi! Peguei você!', 'Desculpa! É o meu trabalho.', 'Assustou? Diz que sim!']), () => q.m.position, { dy: 2.4 }); } }
  S.rente.forEach((m, i) => { const j = clamp((S.ib || 0) + (i - 4) * 3, 0, N - 1), a = t * .11 + i * 2.3, x = P[j][0] + Math.sin(a) * 5, z = P[j][1] + Math.cos(a * 1.3) * 5; m.position.set(x, H(x, z) + .28 + .1 * Math.sin(t * .6 + i), z); m.rotation.y = a; }); // neblina rente ao chão
  if (Math.random() < dt * 5) spawn(SH.estrela, p.x + rnd(-9, 9), p.y + rnd(.5, 3), p.z + rnd(-9, 9), { vy: .3, g: 0, s: .11, l: 2, c: pick(['#8dff9a', '#ffe14a']) });
  if (near(CASA_B.x, CASA_B.z) < 60 && Math.random() < dt * 6) spawn(SH.fumaca, CASA_B.x - 3.9 + rnd(-.3, .3), H(CASA_B.x, CASA_B.z) + 13, CASA_B.z - 1, { vy: 1.6, vx: .5, g: -.2, s: .6, l: 2.6, c: '#8dff9a' });
  if (pl.st !== 'livre' || G.passando || G.drive) return;
  FORQ.forEach((f, n) => { if (near(...f.p) > 26) return; const [u, w] = S.ped[n]; if (near(u, w) < 3.2) { offer('Ler a plaquinha', 'livro', .5, () => { const v = new T.Vector3(u, H(u, w) + 1.2, w); speak(FALA_F[n], () => v, { dy: 1.4, l: 7, who: 'placaF' }); G.ui.caption(FALA_F[n]); }); if (G.marca('dica', 'encruza')) G.ui.caption('Uma encruzilhada! Leia a plaquinha antes de escolher.'); }
    for (const q of f.f) if (near(q.x, q.z) < 3.4 && G.t - ult > 1.5) { ult = G.t; susto.erros++; const b = P[f.i - 5], a = dir(f.i - 5); G.sfx.risada(1); passa([Math.sin(q.a), Math.cos(q.a)], () => { setPos(b[0], H(...b) + .05, b[1], a); pl.on = true; G.cam.yaw = a + PI; G.cam.look.copy(pl.p); setTimeout(() => { if (!susto.on) return; pow('UÉ?!', pl.p, { dy: 2.2, s: 54 }); setFace('uau', 1.4); if (susto.erros > 1) chamaBreu(f); else G.ui.caption('Voltei para o mesmo lugar! Esse caminho dá voltas. Leia a plaquinha.'); }, 350); return [Math.sin(a), Math.cos(a)]; }); return; } });
  // a porta da casa
  if ((espera -= dt) < 0 && Math.abs(p.x - PORTA_B.x) < 1.3 && p.z < PORTA_B.z + .5 && p.z > PORTA_B.z - 1.6) { if (G.mission) { espera = 6; G.ui.toast('Termine a aventura antes de entrar!', 'balao'); } else if (pl.veh) { espera = 6; G.ui.toast('Aqui só dá para entrar a pé!', 'pata'); } else { espera = 2.5; G.entraBruxa(); } }
  if (near(PORTA_B.x, PORTA_B.z) < 24 && G.marca('dica', 'casaBruxa')) G.ui.caption('Uma casa torta com cheiro de sopa... A porta está aberta!');
}
