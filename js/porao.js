// As fases do porão das abóboras e quem sabe resolvê-las. Cada fase tem 8 x 8 casas: # caixote, o abóbora, x círculo.
export const FASES = [
  [['#.....#.', '........', '##.o...#', '..#x..o.', '....##..', '......#.', '.x......', '........'], ['#.#.....', '#..o....', '.......#', '.#..o.#.', '#.....x#', '.....#..', '.x......', '........'], ['......#.', '.#..o...', '.....#..', '.#..o.#.', '..#.x...', '##...#..', '......x.', '........']],
  [['.##....#', '#..#....', '.o...o#.', '........', '#....#x.', '..x#.o..', '......x.', '........'], ['.......#', '.x.o#.o.', '..#....#', '#.......', '..#..#..', '..#.ox#.', '...x....', '........'], ['.......#', '..#..o..', '.x..##..', '....o.o.', '##..x...', '.##....#', '.....x..', '........']],
];
const N = 8, D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// procura o menor número de empurrões a partir de onde está; null: não tem mais jeito
export function resolve(par, cx, alvos, eu, lim = 60000) {
  const W = new Uint8Array(N * N); for (const p of par) W[p] = 1; const viz = (i, dx, dy) => { const x = i % N + dx, y = (i / N | 0) + dy; return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
  const alcanca = (B, e) => { const v = new Uint8Array(N * N), q = [e]; v[e] = 1; let m = e; while (q.length) { const i = q.pop(); if (i < m) m = i; for (const [a, b] of D) { const j = viz(i, a, b); if (j >= 0 && !W[j] && !v[j] && !B.includes(j)) { v[j] = 1; q.push(j); } } } return [v, m]; };
  const A = new Set(alvos), ini = cx.slice().sort((a, b) => a - b), F = [[ini, eu, null, null]], V = new Set([ini.join() + '|' + alcanca(ini, eu)[1]]);
  for (let h = 0; h < F.length && F.length < lim; h++) {
    const cur = F[h], [B, e] = cur; if (B.every(b => A.has(b))) { const P = []; for (let c = cur; c[2]; c = c[2]) P.push(c[3]); return { n: P.length, P: P.reverse() }; } const [v] = alcanca(B, e);
    for (const b of B) for (const [x, y] of D) { const de = viz(b, -x, -y), pa = viz(b, x, y); if (de < 0 || !v[de] || pa < 0 || W[pa] || B.includes(pa)) continue; const t = (p, q) => { const j = viz(pa, p, q); return j < 0 || W[j]; }; if (!A.has(pa) && (t(1, 0) || t(-1, 0)) && (t(0, 1) || t(0, -1))) continue; const C = B.map(q => q === b ? pa : q).sort((p, q) => p - q), k = C.join() + '|' + alcanca(C, b)[1]; if (V.has(k)) continue; V.add(k); F.push([C, b, cur, [b, pa]]); }
  } return null;
}
