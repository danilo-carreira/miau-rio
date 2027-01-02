// O chão de verdade: enquanto o mundo é desenhado, cada pedaço pintado no chão entra num quadriculado de 1 metro com o tipo dele. É daqui que os veículos sabem se estão no asfalto, no piso, na terra, na grama ou na areia.
const L = 64, tiles = new Map(), COD = ['', 'asfalto', 'piso', 'terra', 'grama', 'areia', 'pedra'];
// o tipo sai do próprio desenho: textura de asfalto, de pedra, de capim, ou a cor quando a peça é lisa
function tipo(f, r, g, b) {
  if (f === 6 || f === 18) return f === 6 && r > b + .04 ? 6 : 1; /* brita do trilho é pedra, não asfalto */ if (f === 5) return g > r ? 4 : 5; const verde = g > r * 1.12 && g > b * 1.2; if (f === 10) { if (verde) return 4; const h = (g - b) / (r - b || 1); return r - b > .27 && h > .42 && h < .84 ? 3 : 2; } // terra batida: castanho amarelado
  if (f === 12) return 0; if (verde) return 4; const h = (g - b) / (r - b || 1); return r > .7 && r - b > .27 && h > .5 && h < .84 && g < .9 ? 3 : 2;
}
export function le(q, H) { // lê um rascunho de malha: só triângulo deitado, largo e rente ao chão
  const { P, N, C, F, I } = q; for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3; if (N[a + 1] < .9) continue; const b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2], A = Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax)); if (A < .5) continue;
    const l = Math.sqrt(Math.max((bx - ax) ** 2 + (bz - az) ** 2, (cx - ax) ** 2 + (cz - az) ** 2, (cx - bx) ** 2 + (cz - bz) ** 2)); if (A / l < .55) continue; /* risco de tinta e meio-fio não contam */ const y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, h = H((ax + bx + cx) / 3, (az + bz + cz) / 3); if (y < h - .3 || y > h + .5) continue; if (F[I[t] * 4] === 0 && (A < 4 || N[a + 1] < .985)) continue; /* tapetinho, vaso e rampa colorida não são chão */ const k = tipo(F[I[t] * 4], C[a], C[a + 1], C[a + 2]); if (!k) continue;
    const s = (bx - ax) * (cz - az) - (bz - az) * (cx - ax) < 0 ? -1 : 1, x0 = Math.ceil(Math.min(ax, bx, cx) - .5), x1 = Math.floor(Math.max(ax, bx, cx) - .5), z0 = Math.ceil(Math.min(az, bz, cz) - .5), z1 = Math.floor(Math.max(az, bz, cz) - .5);
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const x = i + .5, z = j + .5; if (((bx - ax) * (z - az) - (bz - az) * (x - ax)) * s < -.001 || ((cx - bx) * (z - bz) - (cz - bz) * (x - bx)) * s < -.001 || ((ax - cx) * (z - cz) - (az - cz) * (x - cx)) * s < -.001) continue; const T = Math.floor(i / L) * 1000 + Math.floor(j / L); let m = tiles.get(T); if (!m) tiles.set(T, m = { k: new Uint8Array(L * L), y: new Float32Array(L * L).fill(-99) }); const n = (j & L - 1) * L + (i & L - 1); if (y >= m.y[n]) { m.y[n] = y; m.k[n] = k; } } }
}
// as receitas do cenário só são lidas quando alguém chega perto: aqui fica a lista de espera de cada quadrado
const espera = new Map(); export function aguarda(r) { const a = r.caixa.min, b = r.caixa.max; for (let i = Math.floor(a.x / L); i <= Math.floor(b.x / L); i++) for (let j = Math.floor(a.z / L); j <= Math.floor(b.z / L); j++) { const T = i * 1000 + j; let q = espera.get(T); if (!q) espera.set(T, q = []); q.push(r); } }
const lugar = (i, j) => { const T = Math.floor(i / L) * 1000 + Math.floor(j / L), q = espera.get(T); if (q) { espera.delete(T); for (const r of q) if (r.chao) r.chao(); } return tiles.get(T); };
export const pintado = (x, z) => { const i = Math.floor(x), j = Math.floor(z), m = lugar(i, j); return m ? COD[m.k[(j & L - 1) * L + (i & L - 1)]] : ''; };
// quanto a tinta do chão (asfalto, calçada) fica acima do relevo: quem pisa sobe esse tiquinho, para não afundar nela
export const sobre = (x, z, y) => { const a = alturaPintada(x, z); return a > y - .005 && a < y + .09 ? a - y : 0; };
export const alturaPintada = (x, z) => { const i = Math.floor(x), j = Math.floor(z), m = lugar(i, j); return m ? m.y[(j & L - 1) * L + (i & L - 1)] : -99; };
