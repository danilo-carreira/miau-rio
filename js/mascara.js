// Máscara de mergulho: moldura curva que acompanha o rosto, borracha macia, bolsinha do nariz, vidro transparente com brilho, tira em volta do cabelo e respirador de lado.
import { T, lerp, prim } from './ink.js';

const N = 72, RW = .36, ZC = .012, CY = .238, pot = (v, e) => Math.sign(v) * Math.abs(v) ** e;
// contorno do vidro: um retângulo bem redondo, com a voltinha do nariz embaixo. u anda em volta do rosto, v sobe
const borda = (t, k = 1) => { const u = .238 * pot(Math.cos(t), .60); let v = .122 * pot(Math.sin(t), .66); if (v < 0) v += .056 * Math.exp(-((u / .058) ** 2)); return [u * k, v * k]; };
const curva = (u, v, dz = 0) => { const a = u / RW; return [(RW + dz) * Math.sin(a), CY + v, ZC + (RW + dz) * Math.cos(a)]; };
const V = p => new T.Vector3(...p), liga = (g, p, i) => { g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(i); g.computeVertexNormals(); return g; };
const anel = k => new T.CatmullRomCurve3(Array.from({ length: N }, (_, i) => V(curva(...borda(i / N * Math.PI * 2, k)))), true);
const aro = (nome, k, r) => prim('masc_' + nome, () => new T.TubeGeometry(anel(k), N, r, 8, true));
// a borracha vai da moldura até encostar no rosto
const borracha = () => prim('masc_borracha', () => { const p = [], ix = [], M = 4; for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const [u, v] = borda(i / N * Math.PI * 2), [x, y, z] = curva(u, v), k = j / M, f = lerp(.074, .118, Math.abs(u) / .238); p.push(x * (1 + .05 * k), CY + (y - CY) * (1 + .06 * k), z - f * k); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; ix.push(a, a + N, b, b, a + N, b + N); } const T_ = p.length / 3; for (let i = 0; i < T_; i++) p.push(p[i * 3] * .975, CY + (p[i * 3 + 1] - CY) * .975, p[i * 3 + 2]); ix.slice().forEach((_, i, L) => { if (i % 3 === 0) ix.push(L[i] + T_, L[i + 2] + T_, L[i + 1] + T_); }); return liga(new T.BufferGeometry(), p, ix); }); // o lado de dentro também é desenhado: ele aparece pelo vidro
// tira: fica por cima do cabelo de cada um. raios medidos a 37, 60, 75, 90, 120, 150 e 180 graus
const AN = [37, 60, 75, 90, 120, 150, 180], CABELO = { menina: [.372, .404, .430, .448, .470, .482, .486], cantor: [.372, .388, .436, .470, .498, .504, .504], explorador: [.372, .458, .480, .500, .524, .540, .545], cantor2: [.372, .384, .392, .404, .412, .416, .416] };
const tira = h => prim('masc_tira_' + h, () => { const L = CABELO[h] || CABELO.menina, raio = g => { let i = 0; while (i < 5 && AN[i + 1] < g) i++; const k = (g - AN[i]) / (AN[i + 1] - AN[i]); return lerp(L[i], L[i + 1], k * k * (3 - 2 * k)); }, p = [], ix = [], M = 60; for (let i = 0; i <= M; i++) { const g = 37 + i / M * 286, q = g > 180 ? 360 - g : g, a = g * Math.PI / 180, r = raio(q), y = lerp(CY + .004, .292, Math.min(1, Math.max(0, (q - 50) / 100))), m = lerp(.034, .025, Math.min(1, (q - 37) / 30)); for (const [d, s] of [[.016, -1], [.022, 0], [.016, 1], [-.02, 1], [-.02, -1]]) p.push(Math.sin(a) * (r + d), y + s * m, Math.cos(a) * (r + d)); } for (let i = 0; i < M; i++) for (let k = 0; k < 5; k++) { const a = i * 5 + k, b = i * 5 + (k + 1) % 5; ix.push(a, a + 5, b, b, a + 5, b + 5); } return liga(new T.BufferGeometry(), p, ix); });
const CANO = [[.150, .040, .325], [.235, -.012, .335], [.335, .018, .290], [.412, .125, .205], [.452, .270, .130], [.462, .450, .062], [.448, .630, .004], [.425, .765, -.040]];
const cano = () => prim('masc_cano', () => new T.TubeGeometry(new T.CatmullRomCurve3(CANO.map(V)), 44, .027, 9, false));

const COR = { menina: ['#ff5d9d', '#ffd3e6'], cantor: ['#2f8fe6', '#cfe8ff'], explorador: ['#22b08a', '#cdf5e4'] };
export function mascaraGeo(g, h, chapeu) { // de chapéu fechado, o cabelo do Menino 2 fica baixinho e a tira encosta mais
  const [c, m] = COR[h] || COR.menina, um = (q, cor, o) => g.add(q, 0, 0, 0, 1, 1, 1, cor, o);
  um(borracha(), m); um(aro('fora', 1, .0225), c); um(aro('dentro', .905, .0085), '#fffdf6', { sl: 1 }); g.sph(0, .160, .338, .047, .050, .052, m, { seg: 14 }); const baixo = chapeu && h === 'cantor'; um(tira(baixo ? 'cantor2' : h), c); if (baixo) g.bar([.375, .266, .115], [.452, .270, .137], .019, c, { seg: 7 });
  for (const s of [-1, 1]) { const a = s * .70; g.box(Math.sin(a) * .392, CY + .003, Math.cos(a) * .392, .058, .082, .034, '#ffd447', { ry: a }); g.box(Math.sin(a) * .410, CY + .003, Math.cos(a) * .410, .030, .046, .014, '#fffdf6', { ry: a, sl: 1 }); }
  um(cano(), '#ffd447'); g.bar([.466, .500, .044], [.460, .560, .026], .031, '#fffdf6', { seg: 10 }); g.bar([.446, .650, -.002], [.422, .782, -.046], .034, c, { seg: 10 }); g.sph(.4215, .785, -.047, .036, .018, .036, c, { seg: 10 }); g.bar([.434, .262, .150], [.470, .280, .124], .036, c, { seg: 9 });
  g.sph(.150, .040, .325, .036, .030, .034, '#3a3346', { seg: 10 }); g.sph(.122, .046, .322, .022, .036, .026, '#3a3346', { seg: 9 });
}
let vidro = null;
export function vidroMasc() { // o vidro deixa ver os olhos; dois riscos de luz contam que é vidro
  if (!vidro) {
    const L = 512, A = 280, k = document.createElement('canvas'); k.width = L; k.height = A; const x = k.getContext('2d'); let q = x.createLinearGradient(0, 0, 0, A); q.addColorStop(0, 'rgba(120,222,255,.34)'); q.addColorStop(.5, 'rgba(140,230,255,.07)'); q.addColorStop(1, 'rgba(110,212,255,.20)'); x.fillStyle = q; x.fillRect(0, 0, L, A);
    const risco = (a, l, al) => { x.fillStyle = `rgba(255,255,255,${al})`; x.beginPath(); x.moveTo(a + 62, 0); x.lineTo(a + 62 + l, 0); x.lineTo(a - 62 + l, A); x.lineTo(a - 62, A); x.fill(); }; risco(66, 26, .58); risco(106, 9, .50); risco(448, 16, .36);
    const t = new T.CanvasTexture(k); t.anisotropy = 4; const p = [], uv = [], ix = [], M = 6; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const [u, v] = borda(i / N * Math.PI * 2, j / M * .93); p.push(...curva(u, v, .012 * (1 - (j / M) ** 2) - .003)); uv.push(u / .476 + .5, v / .25 + .5); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; ix.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    const g = liga(new T.BufferGeometry(), p, ix); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); vidro = [g, new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide })];
  }
  const m = new T.Mesh(...vidro); m.renderOrder = 3; return m;
}
