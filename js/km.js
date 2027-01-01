// Distâncias da cidade. O mapa segue o Rio de verdade em miniatura: cada 50 passos do jogo valem 1 quilômetro.
import { H, CITY, chunk, placa, cylS, near, lamps } from './world.js';
import { RUAS } from './cidade.js';
import { G, store } from './state.js';
import { pl } from './player.js';
import { regionAt } from './world.js';
import { confetti, pow } from './fx.js';
const virg = v => String(v).replace('.', ',');
export const dist = d => d < 12 ? 'Aqui perto' : d < 50 ? `${Math.round(d / 5) * 100} m` : `${virg(d < 500 ? (d / 50).toFixed(1) : Math.round(d / 50))} km`; G.dist = dist;
// placas verdes à direita de quem vai: [nomes, perto de x, z, direção]
const L = [[['BARRA 15 KM', 'RECREIO 30 KM'], -158, 118, [-.3, 1]], [['BARRA 8 KM'], -452, 116, [-1, .8]], [['ZONA SUL 11 KM'], -376, 88, [1, 0]], [['ZONA SUL 15 KM'], -553, 88, [.3, 1]], [['MADUREIRA 13 KM', 'MÉIER 6 KM'], -150, -404, [-1, 0]], [['MÉIER 9 KM'], -218, -14, [-1, -.6]], [['ZONA SUL 9 KM'], -341, -374, [0, 1]], [['BARRA 8 KM'], -548, -388, [0, 1]], [['MÉIER 9 KM'], -656, -44, [.4, -1]], [['MADUREIRA 11 KM'], -908, -48, [0, -1]], [['BARRA 8 KM'], -848, -408, [0, 1]], [['ZONA SUL 6 KM'], 80, -296, [0, 1]], [['RECREIO 9 KM'], -1006, 142, [-1, 0]], [['BARRA 13 KM', 'ZONA SUL 31 KM'], -1386, 142, [1, 0]], [['RECREIO 8 KM'], -1050, -28, [-1, 0]], [['BARRA 13 KM', 'ZONA SUL 31 KM'], -1366, -28, [1, 0]], [['BARRA 8 KM'], -1136, -28, [1, 0]]];
function naBeira(x, z, [dx, dz]) { // ponto da rua mais perto, um passo para fora do asfalto, à direita de quem vai
  let m = 1e9, r = null; for (const { P, w } of RUAS) for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = (c - a) ** 2 + (d - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)), u = a + (c - a) * t, v = b + (d - b) * t, q = Math.hypot(x - u, z - v); if (q < m) { const e = Math.sqrt(l), s = (c - a) * dx + (d - b) * dz < 0 ? -1 : 1; m = q; r = { x: u, z: v, dx: (c - a) / e * s, dz: (d - b) / e * s, w }; } }
  const o = r.w / 2 + 3.9; let bom = null, pb = 1e9; for (let k = 0; k <= 22; k++) { const s = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 4, q = { x: r.x + r.dx * s - r.dz * o, z: r.z + r.dz * s + r.dx * o, ry: Math.atan2(-r.dx, -r.dz) }, p = aperto(q, r.dz, -r.dx, s ? r : null) + Math.abs(s) * .03; if (p < pb) { pb = p; bom = q; } } return bom;
}
// quanto a placa fica atrapalhada ali: morro na frente, poste, árvore ou parede em cima dela, ou fora da beirada da rua
function aperto(q, a, b, r) {
  let p = 0; const y = Math.max(H(q.x, q.z), CITY); for (let i = -4; i <= 4; i++) { const x = q.x + a * i * .9, z = q.z + b * i * .9; p += Math.max(0, H(x, z) - y - .8) * 3; for (const s of near(x, z)) if ((s.y1 ?? 9) > y + 1.5 && (s.y0 ?? 0) < y + 5 && Math.hypot(x - s.x, z - s.z) < (s.r || Math.max(s.hw, s.hd)) + 1.5) p += 1; for (const l of lamps) if (Math.hypot(l[0] - x, l[2] - z) < 2.6) p += 1; }
  if (r) { let m = 1e9; for (const { P, w } of RUAS) for (let i = 1; i < P.length; i++) { const [c, d] = P[i - 1], [e, f] = P[i], l = (e - c) ** 2 + (f - d) ** 2 || 1, t = Math.max(0, Math.min(1, ((q.x - c) * (e - c) + (q.z - d) * (f - d)) / l)); m = Math.min(m, Math.hypot(q.x - c - (e - c) * t, q.z - d - (f - d) * t) - w / 2); } p += m < 2.4 ? 9 : m > 6 ? 4 : 0; } return p; // a rua faz curva: o lugar novo precisa continuar rente a ela
}
export const KMS = [];
export function buildKm() {
  for (const [N, x, z, d] of L) { const q = naBeira(x, z, d), y = Math.max(H(q.x, q.z), CITY), g = chunk(q.x, q.z), h = 3.1 + N.length * .95, c = Math.cos(q.ry), s = Math.sin(q.ry), w = 6.6; for (const e of [-1, 1]) { g.cyl(q.x + c * e * 2.5, y + h / 2, q.z - s * e * 2.5, .1, h, '#8d96a8', { seg: 7 }); cylS(q.x + c * e * 2.5, q.z - s * e * 2.5, .16, y - 1, y + h, { vaza: 1 }); } N.forEach((n, i) => placa(n, q.x + s * .14, y + h - .45 - i * .95, q.z + c * .14, q.ry, w)); KMS.push(q); }
}
// a grande viagem: sair da Pedra do Pontal e chegar em Niterói sem teleporte
let v = null, t = 0;
export function updateKm(dt) {
  const p = pl.p; if (v) { const d = Math.hypot(p.x - v.x, p.z - v.z); v.x = p.x; v.z = p.z; if (d > 30 || G.emCasa() || G.mode === 'jogo' && pl.st === 'carona' && pl.ride && pl.ride.id === 'onibus') { v = null; return; } v.d += d; } if ((t -= dt) > 0 || G.mode !== 'jogo') return; t = 1; if (G.emCasa() || p.x > -1430 && !v) return; const r = regionAt(p.x, p.z);
  if (!v && r === 'Pedra do Pontal') { v = { x: p.x, z: p.z, d: 0 }; if (!(G.save.marcas.dif || []).includes('viagem') && G.marca('dica', 'viagem')) G.ui.caption('Aqui o mapa acaba! Será que dá para ir até Niterói sem pegar atalho?'); }
  else if (v && p.x > 725 && /Niterói|Icaraí|MAC/.test(r)) { const km = Math.round(v.d / 50); v = null; if (G.marca('dif', 'viagem')) { confetti(p, 60); G.sfx.vence(); pow('QUE VIAGEM!', p, { dy: 3, s: 58, c: '#ffd447' }); G.ganha(60, `Do Pontal a Niterói: ${km} km!`); store(); } }
}
