// Ruas com acabamento: asfalto que emenda redondo de uma rua na outra, meio-fio, linhas que acompanham a curva. E o tipo de chão embaixo de quem dirige.
import { clamp } from './ink.js';
import { H, CITY, PAV, PONTE, ASFALTO, RETOS, chunk, ground, push, areia } from './world.js';
import { RUAS } from './cidade.js';
import { G } from './state.js';
const CEL = 16, ASF = '#6b6e80', FIO = '#e4ded4', FIO2 = '#c2bcb3', LINHA = '#f7f4ea', E = [], gE = new Map(), gF = new Map(), CALC = [[-19, 88, 258, 13], [761, 50, 12, 156]];
const cel = (g, x0, x1, z0, z1, v) => { for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++) for (let j = Math.floor(z0 / CEL); j <= Math.floor(z1 / CEL); j++) { const k = i * 4096 + j; let a = g.get(k); if (!a) g.set(k, a = []); a.push(v); } }, em = (g, x, z) => g.get(Math.floor(x / CEL) * 4096 + Math.floor(z / CEL)) || [];
const junto = (q, x, z, m) => { if (q.d) return Math.abs(x - q.x) <= q.w / 2 + m && Math.abs(z - q.z) <= q.d / 2 + m; const c = q.b[0] - q.a[0], d = q.b[1] - q.a[1], t = clamp(((x - q.a[0]) * c + (z - q.a[1]) * d) / (c * c + d * d || 1), 0, 1); return Math.hypot(x - q.a[0] - c * t, z - q.a[1] - d * t) <= q.w / 2 + m; };
const rua_ = (x, z, menos, m = 0) => { for (const q of em(gE, x, z)) if (q.e !== menos && junto(q, x, z, m)) return true; return false; }, gota = (x, z) => { for (const f of em(gF, x, z)) if (Math.hypot(x - f.c[0], z - f.c[1]) > f.r && lados(f, x, z)) return true; return false; };
const lado = (a, b, x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]), lados = (f, x, z) => { const p = lado(f.X, f.A, x, z), q = lado(f.A, f.B, x, z), r = lado(f.B, f.X, x, z); return p >= 0 && q >= 0 && r >= 0 || p <= 0 && q <= 0 && r <= 0; };
const calc = (x, z) => CALC.some(c => Math.abs(x - c[0]) < c[2] / 2 && Math.abs(z - c[1]) < c[3] / 2) || ground(x, z, PAV + .2).y > CITY + .08;
const coberto = (x, z, menos) => rua_(x, z, menos) || gota(x, z) || calc(x, z), plano = (x, z) => Math.abs(H(x, z) - CITY) < .3;

function indexa() {
  const poe = (x, z, w, d, o) => { const e = { x, z, w, d, ...o }; E.push(e); cel(gE, x - w / 2, x + w / 2, z - d / 2, z + d / 2, { e, x, z, w, d }); return e; }, linha = (P, w, o) => { const e = { P, w, ...o }; E.push(e); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = w / 2 + .5; cel(gE, Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m, Math.min(a[1], b[1]) - m, Math.max(a[1], b[1]) + m, { e, a, b, w }); } return e; };
  for (const [x, z, w, d, y, c] of RETOS) poe(x, z, w, d, { y, c, ret: 1 });
  for (const a of ASFALTO) if (a.length === 4) { if (a[1] === 97 && a[0] === -347 || a[1] === 160.6) { CALC.push(a); continue; } if (!E.some(e => e.ret && e.x === a[0] && e.z === a[1] && e.w === a[2] && e.d === a[3])) poe(...a, { mudo: 1 }); } else linha(a[0], a[1], { r: RUAS.find(r => r.P === a[0]) });
  poe(470, PONTE, 540, 10.4, { mudo: 1 }); // o tabuleiro da ponte: a rua encosta nele sem quina
}
// contorno de cada pedaço: retângulo com as pontas livres arredondadas, ou os dois lados da estrada
function contorno(e) {
  if (e.d) {
    const O = [], K = [[-1, -1], [1, -1], [1, 1], [-1, 1]], hw = e.w / 2, hd = e.d / 2; K.forEach(([sx, sz], i) => { const x = e.x + sx * hw, z = e.z + sz * hd, livre = e.ret && [[.7, .7], [.7, -.7], [-.7, .7]].every(([a, b]) => { const p = x + sx * a, q = z + sz * b; return !rua_(p, q, e) && !calc(p, q) && plano(p, q); }) && ![3, 6, 9, 12, 15].some(k => k < e.w && rua_(x - sx * k, z + sz * .5, e) || k < e.d && rua_(x + sx * .5, z - sz * k, e)), r = livre ? Math.min(6, hw * .9, hd * .9) : 0; if (!r) { O.push([x, z]); return; } const a0 = [Math.PI, -Math.PI / 2, 0, Math.PI / 2][i], cx = x - sx * r, cz = z - sz * r; for (let k = 0; k <= 7; k++) { const a = a0 + k / 7 * Math.PI / 2; O.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } });
    e.O = O; const L = []; for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > .02) L.push({ a, b, n: [(b[1] - a[1]) / l, (a[0] - b[0]) / l], e }); } return L;
  }
  const P = e.P, n = P.length, h = e.w / 2, f = Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < .1, N = P.map((p, i) => { const a = P[i ? i - 1 : f ? n - 2 : 0], b = P[i < n - 1 ? i + 1 : f ? 1 : n - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }), L = [];
  for (const s of [-1, 1]) for (let i = 1; i < n; i++) { const a = [P[i - 1][0] + N[i - 1][0] * h * s, P[i - 1][1] + N[i - 1][1] * h * s], b = [P[i][0] + N[i][0] * h * s, P[i][1] + N[i][1] * h * s], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .02) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; if (!f && i === 1) { a[0] -= u[0] * 1.5; a[1] -= u[1] * 1.5; } if (!f && i === n - 1) { b[0] += u[0] * 1.5; b[1] += u[1] * 1.5; } const m = [u[1] * s, -u[0] * s], d = (a[0] + m[0] - P[i - 1][0]) ** 2 + (a[1] + m[1] - P[i - 1][1]) ** 2 > (a[0] - m[0] - P[i - 1][0]) ** 2 + (a[1] - m[1] - P[i - 1][1]) ** 2 ? 1 : -1; const j = N[i - 1], k = N[i]; L.push({ a, b, n: [m[0] * d, m[1] * d], na: [j[0] * s, j[1] * s], nb: [k[0] * s, k[1] * s], e }); }
  return L;
}
const FI = [];
// onde duas ruas se encontram, a quina de grama vira uma curva de asfalto
function esquinas(L) {
  const g = new Map(); for (const s of L) cel(g, Math.min(s.a[0], s.b[0]), Math.max(s.a[0], s.b[0]), Math.min(s.a[1], s.b[1]), Math.max(s.a[1], s.b[1]), s); const feito = new Set(); let id = 0; for (const s of L) s.i = id++;
  for (const A of g.values()) for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
    const s = A[i], t = A[j]; if (s.e === t.e) continue; const k = s.i < t.i ? s.i * 1e5 + t.i : t.i * 1e5 + s.i; if (feito.has(k)) continue; feito.add(k);
    const r = [s.b[0] - s.a[0], s.b[1] - s.a[1]], q = [t.b[0] - t.a[0], t.b[1] - t.a[1]], D = r[0] * q[1] - r[1] * q[0], lr = Math.hypot(...r), lq = Math.hypot(...q); if (Math.abs(D) < lr * lq * .2) continue; const wx = t.a[0] - s.a[0], wz = t.a[1] - s.a[1], u = (wx * q[1] - wz * q[0]) / D, v = (wx * r[1] - wz * r[0]) / D, eu = .12 / lr, ev = .12 / lq; if (u < -eu || u > 1 + eu || v < -ev || v > 1 + ev) continue;
    const X = [s.a[0] + r[0] * u, s.a[1] + r[1] * u]; let a = [r[0] / lr, r[1] / lr], b = [q[0] / lq, q[1] / lq]; if (a[0] * t.n[0] + a[1] * t.n[1] < 0) a = [-a[0], -a[1]]; if (b[0] * s.n[0] + b[1] * s.n[1] < 0) b = [-b[0], -b[1]]; const f = Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1)); if (f > 2.75 || f < .45) continue;
    const m = [a[0] + b[0], a[1] + b[1]], ml = Math.hypot(...m), M = d => [X[0] + m[0] / ml * d, X[1] + m[1] / ml * d]; if (coberto(...M(.5)) || !plano(...M(.6))) continue;
    for (const R of [7.5, 5.5, 4, 2.6, 1.6]) {
      const d = R / Math.tan(f / 2); if (d > 15) continue; const at = (w, k, n, o) => [X[0] + w[0] * k + n[0] * o, X[1] + w[1] * k + n[1] * o], ok = (w, n) => [.4, .75, 1].every(k => !coberto(...at(w, d * k, n, .3)) && rua_(...at(w, d * k, n, -.3))); if (!ok(a, s.n) || !ok(b, t.n)) continue;
      const h = R / Math.sin(f / 2), c = M(h); let livre = 1; for (let k = .15; k < 1; k += .17) { const p = M((h - R) * k); if (!plano(...p) || push({ x: p[0], z: p[1] }, .25, CITY + .3, 1.6, .2)) livre = 0; } for (const [w, n] of [[a, s.n], [b, t.n]]) for (const k of [.3, .6]) { const p = at(w, d * k, n, .5); if (push({ x: p[0], z: p[1] }, .2, CITY + .3, 1.6, .2)) livre = 0; } if (!livre) continue;
      const F = { X, A: at(a, d, a, 0), B: at(b, d, b, 0), c, r: R }; FI.push(F); const xs = [X[0], F.A[0], F.B[0]], zs = [X[1], F.A[1], F.B[1]]; cel(gF, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), F); break;
    }
  }
}
const pinta = (g, p, c, n, o) => { const [a, b, d] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], k = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; g.laje(k > 0 ? p : [p[0], p[3], p[2], p[1]], c, { ...o, n }); };
const CIMA = [0, 1, 0], y0 = CITY + .02, y1 = CITY + .11;
function fio(a, b, n, na = n, nb = n) { // um pedaço de meio-fio, com a frente virada para a pista
  const g = chunk((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), w = .27, p = (q, k, y) => { const m = q === a ? na : nb; return [q[0] + m[0] * k, y, q[1] + m[1] * k]; }; pinta(g, [p(a, 0, y1), p(b, 0, y1), p(b, w, y1), p(a, w, y1)], FIO, CIMA); pinta(g, [p(a, 0, y0), p(b, 0, y0), p(b, 0, y1), p(a, 0, y1)], FIO2, [-n[0], 0, -n[1]]); pinta(g, [p(a, w, y0 - .1), p(b, w, y0 - .1), p(b, w, y1), p(a, w, y1)], FIO2, [n[0], 0, n[1]]);
}
const risca = (a, b, n, k, w, c, m = n, y = CITY + .036) => pinta(chunk((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), [[a[0] + n[0] * k, y, a[1] + n[1] * k], [b[0] + m[0] * k, y, b[1] + m[1] * k], [b[0] + m[0] * (k + w), y, b[1] + m[1] * (k + w)], [a[0] + n[0] * (k + w), y, a[1] + n[1] * (k + w)]], c, CIMA);
function trechos(s, f) { // acha as partes livres de um lado da rua e chama f em cada uma
  const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), at = d => [s.a[0] + (s.b[0] - s.a[0]) * d / l, s.a[1] + (s.b[1] - s.a[1]) * d / l], ok = d => { const p = at(d), x = p[0] + s.n[0] * .34, z = p[1] + s.n[1] * .34; return !coberto(x, z, 0) && plano(x, z); }, n = Math.max(1, Math.ceil(l / 1.2)), borda = (a, b, va) => { for (let k = 0; k < 6; k++) { const m = (a + b) / 2; ok(m) === va ? a = m : b = m; } return (a + b) / 2; };
  let ini = ok(.01) ? 0 : -1, ant = ini === 0; for (let i = 1; i <= n; i++) { const d = i === n ? l - .01 : l * i / n, v = ok(d); if (v !== ant) { const m = borda(l * (i - 1) / n, d, ant); if (v) ini = m; else { if (m - ini > .12) f(at(ini), at(m), ini < .001 && s.na || s.n, s.n); ini = -1; } ant = v; } } if (ini >= 0 && l - ini > .06) f(at(ini), at(l), ini < .001 && s.na || s.n, s.nb || s.n);
}
export function buildRuas() {
  indexa(); const L = E.map(e => e.P && (e.P.length < 2) ? [] : contorno(e)), todas = L.flat(); esquinas(todas);
  for (const e of E) if (e.ret) { const O = e.O, g = chunk(e.x, e.z), y = CITY + (e.y || .02), n = O.length; for (let i = 0; i < n; i += 2) { const a = O[i], b = O[(i + 1) % n], c = O[(i + 2) % n]; pinta(g, [[e.x, y, e.z], [a[0], y, a[1]], [b[0], y, b[1]], i + 1 < n ? [c[0], y, c[1]] : [b[0], y, b[1]]], e.c || ASF, CIMA, { fx: [6] }); } }
  for (const f of FI) { const g = chunk(f.X[0], f.X[1]), y = CITY + .029, a0 = Math.atan2(f.A[1] - f.c[1], f.A[0] - f.c[0]), da = Math.atan2(Math.sin(Math.atan2(f.B[1] - f.c[1], f.B[0] - f.c[0]) - a0), Math.cos(Math.atan2(f.B[1] - f.c[1], f.B[0] - f.c[0]) - a0)), k = Math.max(3, Math.ceil(Math.abs(da) * f.r / 1.1)), p = i => [f.c[0] + Math.cos(a0 + da * i / k) * f.r, f.c[1] + Math.sin(a0 + da * i / k) * f.r]; for (let i = 0; i < k; i++) { const a = p(i), b = p(i + 1), m = [f.c[0] - (a[0] + b[0]) / 2, f.c[1] - (a[1] + b[1]) / 2], l = Math.hypot(...m); pinta(g, [[f.X[0], y, f.X[1]], [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y, b[1]]], ASF, CIMA, { fx: [6] }); const u = q => [(f.c[0] - q[0]) / f.r, (f.c[1] - q[1]) / f.r]; fio(a, b, [m[0] / l, m[1] / l], u(a), u(b)); } }
  E.forEach((e, i) => { if (e.mudo || !e.ret && !(e.r && e.r.borda)) return; for (const s of L[i]) trechos(s, (a, b, p, q) => { fio(a, b, s.n, p, q); if (e.r && e.r.faixa) risca(a, b, [-p[0], -p[1]], .42, .14, LINHA, [-q[0], -q[1]]); }); });
  for (const r of RUAS) if (r.faixa) { const e = E.find(q => q.P === r.P); let s = 0; for (let i = 1; i < r.P.length; i++) { const a = r.P[i - 1], b = r.P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]]; let d = 0; while (d < l) { const w = (s + d - 3) % 6, on = s + d >= 3 && w < 2.4, ate = Math.min(l, d + (s + d < 3 ? 3 - s - d : on ? 2.4 - w : 6 - w) + 1e-4), m = (d + ate) / 2; if (on && !rua_(a[0] + u[0] * m, a[1] + u[1] * m, e)) risca([a[0] + u[0] * d, a[1] + u[1] * d], [a[0] + u[0] * ate, a[1] + u[1] * ate], n, -.11, .22, '#ffe27a'); d = ate; } s += l; } }
}
// ---------- em que chão estamos? 'pista' (asfalto, calçada, ponte), 'grama' ou 'areia' ----------
export function chaoDe(x, z, s) { if (s) return 'pista'; if (x < -1100) return 'pista'; if (rua_(x, z, 0, .4) || gota(x, z) || CALC.some(c => Math.abs(x - c[0]) < c[2] / 2 && Math.abs(z - c[1]) < c[3] / 2)) return 'pista'; return areia(x, z) ? 'areia' : 'grama'; }
G.chaoDe = chaoDe;
export const naRua = (x, z, m = 0) => rua_(x, z, 0, m) || gota(x, z);
