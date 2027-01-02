// O cenário guardado em receitas. Cada pedaço do mapa nasce como uma lista curta ("caixa aqui, desse tamanho, dessa cor") e só vira desenho quando alguém chega perto.
// Quem fica longe por muito tempo devolve a memória e volta a ser receita. Num celular simples isso é a diferença entre abrir e fechar sozinho.
import { T, VISTA, WORLD, Geo, FORMAS, CORES, JEITOS, meio, malhas, miudo, meia, corMiuda, leve } from './ink.js';
import { le, aguarda } from './solo.js';
const E = new T.Euler(), M4 = new T.Matrix4(), N9 = 9, hf = T.DataUtils.toHalfFloat; export const conta = { pontos: 0 };
const caixaDe = (r, i, o) => { // o espaço que uma peça ocupa: [x0, y0, z0, x1, y1, z1]
  const X = r.X, k = i * N9, q = FORMAS[r.Q[i * 3]], h = meio(q), c = q.c, sx = X[k + 3], sy = X[k + 4], sz = X[k + 5], e = M4.makeRotationFromEuler(E.set(X[k + 6], X[k + 7], X[k + 8], 'YXZ')).elements, a = h[0] * Math.abs(sx), b = h[1] * Math.abs(sy), d = h[2] * Math.abs(sz), cx = c[0] * sx, cy = c[1] * sy, cz = c[2] * sz;
  for (let j = 0; j < 3; j++) { const m = e[j] * cx + e[4 + j] * cy + e[8 + j] * cz + X[k + j], v = Math.abs(e[j]) * a + Math.abs(e[4 + j]) * b + Math.abs(e[8 + j]) * d; o[j] = m - v; o[j + 3] = m + v; } return o;
};
// fecha o rascunho de um pedaço: passa a limpo em números curtos, mede o tamanho e lê o que for chão
export function fecha(g, H) {
  const n = g.Q.length / 3, r = { n, X: Float32Array.from(g.X), Q: Uint16Array.from(g.Q), cru: null }, B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], o = [0, 0, 0, 0, 0, 0]; le(g, H);
  for (let i = 0; i < n; i++) { caixaDe(r, i, o); for (let j = 0; j < 3; j++) { if (o[j] < B[j]) B[j] = o[j]; if (o[j + 3] > B[j + 3]) B[j + 3] = o[j + 3]; } }
  const P = g.P; if (P.length) { for (let i = 0; i < P.length; i++) { const j = i % 3; if (P[i] < B[j]) B[j] = P[i]; if (P[i] > B[j + 3]) B[j + 3] = P[i]; } r.cru = { P: Float32Array.from(P), N: miudo(g.N).array, S: miudo(g.S).array, C: corMiuda(g.C).array, F: meia(g.F).array, I: Uint32Array.from(g.I), J: Uint32Array.from(g.J), R: g.R }; }
  medidas(r, B); if (n) { r.chao = () => { r.chao = null; leChao(r, H); }; aguarda(r); }
  const m = new T.Mesh(vazia(r), WORLD.main); m.castShadow = m.receiveShadow = true; m.userData.rec = r; return m;
}
export function medidas(r, B) { r.caixa = new T.Box3(new T.Vector3(B[0], B[1], B[2]), new T.Vector3(B[3], B[4], B[5])); r.bola = r.caixa.getBoundingSphere(new T.Sphere()); return r; }
// das peças de uma receita, as que podem ser chão entram no quadriculado de solo.js
function leChao(r, H) {
  const chao = new Geo(), o = [0, 0, 0, 0, 0, 0], X = r.X; for (let i = 0; i < r.n; i++) { caixaDe(r, i, o); const a = o[3] - o[0], b = o[5] - o[2]; if (a * b < .4 || Math.min(a, b) < .3) continue; const h = H((o[0] + o[3]) / 2, (o[2] + o[5]) / 2), fol = 3 + Math.max(a, b) * .8; if (o[1] > h + fol || o[4] < h - fol) continue; const k = i * N9, q = FORMAS[r.Q[i * 3]]; if (q.p.length === 72 && !X[k + 6] && !X[k + 8] && Math.abs(o[4] - h) > fol) continue; /* caixa alta: o telhado não é chão */
    chao.add(q, X[k], X[k + 1], X[k + 2], X[k + 3], X[k + 4], X[k + 5], CORES[r.Q[i * 3 + 1]], { ...JEITOS[r.Q[i * 3 + 2]], rx: X[k + 6], ry: X[k + 7], rz: X[k + 8] }); }
  le(chao, H);
}
// um pedaço que outra pessoa sabe montar: o relevo, por exemplo. faz(m) põe a forma nele
export function encomenda(r, faz) { r.faz = faz; const m = new T.Mesh(vazia(r), WORLD.main); m.receiveShadow = true; m.userData.rec = r; return m; }
export function vazia(r) { const g = new T.BufferGeometry(); g.boundingBox = r.caixa; g.boundingSphere = r.bola; return g; }
// assa um pedaço aos pouquinhos: devolve verdadeiro quando ficou pronto
export function assa(m, ate) {
  const r = m.userData.rec; if (r.faz) { const g = r.faz(); g.boundingBox = r.caixa; g.boundingSphere = r.bola; solta(g); m.geometry = g; m.userData.assado = 1; return true; } let f = m.userData.forno; if (!f) { let nv = 0, ni = 0, nj = 0; const c = r.cru; if (c) { nv = c.P.length / 3; ni = c.I.length; nj = c.J.length; } for (let i = 0; i < r.n; i++) { const q = FORMAS[r.Q[i * 3]], l = q.folha ? 0 : q.i.length; nv += q.p.length / 3; ni += l; if (!JEITOS[r.Q[i * 3 + 2]].sl) nj += l; } const A = nv > 65535 ? Uint32Array : Uint16Array;
    f = m.userData.forno = { nv, A, P: new Float32Array(nv * 3), N: new Int8Array(nv * 4), S: new Int8Array(nv * 4), C: new Uint8Array(nv * 4).fill(255), F: new Uint16Array(nv * 4), I: new A(ni), J: new A(nj), R: [], K: [], i: 0, v: 0, a: 0, b: 0, L: [] }; if (c) { f.P.set(c.P); f.N.set(c.N); f.S.set(c.S); f.C.set(c.C); f.F.set(c.F); f.I.set(c.I); f.J.set(c.J); f.R.push(...c.R); f.v = c.P.length / 3; f.a = c.I.length; f.b = c.J.length; } }
  while (f.i < r.n) { peca(r, f, f.i++); if (!(f.i & 7) && performance.now() > ate) return false; }
  const sep = f.J.length < f.I.length * .97; if (f.I.length > 1800) while (f.L.length < 3) { if (performance.now() > ate) return false; const [a, b] = malhas(f.R, f.I, sep ? f.J : null, 1, f.L.length); f.L.push([new f.A(a), sep ? new f.A(b) : null]); }
  const g = vazia(r), at = (a, k, n) => new T.BufferAttribute(a, k, n), U1 = a => at(a, 1); g.setAttribute('position', at(f.P, 3)); g.setAttribute('normal', at(f.N, 4, true)); g.setAttribute('aSn', at(f.S, 4, true)); g.setAttribute('color', at(f.C, 4, true)); g.setAttribute('aFx', new T.Float16BufferAttribute(f.F, 4)); g.setIndex(U1(f.I)); const J = sep ? U1(f.J) : g.index;
  if (f.L.length && f.L[2][0].length < f.I.length * .8) { g.userData.niveis = [[g.index, J], ...f.L.map(([i, j]) => { const a = U1(i); return [a, j ? U1(j) : a]; })]; m.onBeforeShadow = antes; m.onAfterShadow = depois; }
  let l = g; if (sep) { l = new T.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(J); l.boundingSphere = r.bola; } const o = new T.Mesh(l, WORLD.line); o.matrixAutoUpdate = false; m.add(o); m.userData.line = o; if (f.K.length) folhagem(m, g, f); m.geometry = g; solta(g); if (sep) solta(l);
  m.userData.nch = undefined; m.userData.niv = 0; if (r.chao) r.chao(); m.userData.forno = null; m.userData.assado = f.nv; conta.pontos += f.nv; return true;
}
// depois de subir para a placa de vídeo, a cópia na memória comum pode ir embora
export function larga() { this.array = null; }
const solta = g => { for (const a of Object.values(g.attributes)) a.onUpload(larga); g.index.onUpload(larga); for (const L of g.userData.niveis || []) for (const a of L) a.onUpload(larga); };
function antes() { const g = this.geometry, L = g.userData.niveis, n = Math.max(Math.min(VISTA.somb, L.length - 1), this.userData.niv || 0); g.index = L[n][0]; }
function depois() { this.geometry.index = this.geometry.userData.niveis[this.userData.niv || 0][0]; }
// volta a ser receita
export function desmancha(m) { const u = m.userData, g = m.geometry, l = u.line; if (!u.assado) return; conta.pontos -= u.assado; (g.userData.niveis || []).forEach((L, i) => L.forEach((a, j) => g.setAttribute('_' + i + j, a))); /* assim as malhas leves também saem da placa */ if (l) { m.remove(l); if (l.geometry !== g) l.geometry.dispose(); } if (u.fol) { m.remove(u.fol); u.fol.userData.K.forEach((a, i) => u.fol.geometry.setAttribute('_' + i, a)); u.fol.geometry.dispose(); u.fol = null; } g.dispose(); m.geometry = vazia(u.rec); u.line = null; u.assado = 0; u.foi = 0; u.nch = undefined; m.visible = false; }
// as folhas recortadas vão numa malha à parte. De longe sobram menos folhas, até ficar só o miolo da copa
function folhagem(m, g, f) {
  const K = [0, 1, 2, 3].map(n => { const o = []; for (const [q, v] of f.K) { const L = q.folha === 3 ? q.i : q.folha === 2 ? n < 1 ? q.i : leve(q, n < 2 ? 12 : 8) : q.i, e = q.folha > 1 || n < 1 ? L.length : n > 2 ? 0 : Math.floor(L.length / (n * 2) / 6) * 6; for (let j = 0; j < e; j++) o.push(L[j] + v); } return new T.BufferAttribute(new f.A(o), 1); });
  const l = new T.BufferGeometry(); for (const k in g.attributes) if (k !== 'aSn') l.setAttribute(k, g.attributes[k]); l.setIndex(K[0]); l.boundingSphere = g.boundingSphere; l.boundingBox = g.boundingBox; const o = new T.Mesh(l, WORLD.folha); o.customDepthMaterial = WORLD.sombraFolha; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.userData.K = K; m.add(o); m.userData.fol = o; for (const a of K) a.onUpload(larga);
}
export function nivelFolha(m, n) { const o = m.userData.fol; if (!o) return; const a = o.userData.K[n]; o.visible = a.count > 0; if (o.visible) o.geometry.index = a; }
const R8 = v => Math.round(v * 127), F4 = [0, 0, 0, 0];
function peca(r, f, i) {
  const X = r.X, k = i * N9, q = FORMAS[r.Q[i * 3]], c1 = CORES[r.Q[i * 3 + 1]], o = JEITOS[r.Q[i * 3 + 2]], x = X[k], y = X[k + 1], z = X[k + 2], sx = X[k + 3], sy = X[k + 4], sz = X[k + 5], rx = X[k + 6], ry = X[k + 7], rz = X[k + 8], gira = rx || ry || rz, n = q.p.length / 3, v0 = f.v, { P, N, S, C, F } = f, qp = q.p, qn = q.n, qs = q.s, qt = q.t, { sl, fx, win, c2 } = o;
  let a = 1, b = 0, c = 0, d = 0, e = 1, g = 0, h = 0, l = 0, w = 1; if (gira) { const m = M4.makeRotationFromEuler(E.set(rx, ry, rz, 'YXZ')).elements; a = m[0]; b = m[1]; c = m[2]; d = m[4]; e = m[5]; g = m[6]; h = m[8]; l = m[9]; w = m[10]; }
  const t = fx ? fx[0] : 0, porPonto = win || t === 9 || t === 7 || t === 14 || t === 16 || t === 19, r1 = Math.round(Math.min(1, Math.max(0, c1[0])) * 255), g1 = Math.round(Math.min(1, Math.max(0, c1[1])) * 255), b1 = Math.round(Math.min(1, Math.max(0, c1[2])) * 255); let f0 = 0, f1 = 0, f2 = 0, f3 = 0; if (fx && !porPonto) { f0 = hf(fx[0]); f1 = hf(fx[1] || 0); f2 = hf(fx[2] || 0); f3 = hf(fx[3] || 0); }
  const nx_ = win ? [Math.max(1, Math.round(sz / win[1])), Math.max(1, Math.round(sx / win[1])), Math.max(1, Math.round(sy / win[2]))] : null;
  for (let j = 0; j < n; j++) {
    const u = j * 3, p3 = (v0 + j) * 3, p4 = (v0 + j) * 4, px = qp[u] * sx, py = qp[u + 1] * sy, pz = qp[u + 2] * sz; let nx = qn[u] / sx, ny = qn[u + 1] / sy, nz = qn[u + 2] / sz; const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl; const ux = qs[u], uy = qs[u + 1], uz = qs[u + 2];
    if (gira) { P[p3] = a * px + d * py + h * pz + x; P[p3 + 1] = b * px + e * py + l * pz + y; P[p3 + 2] = c * px + g * py + w * pz + z; N[p4] = R8(a * nx + d * ny + h * nz); N[p4 + 1] = R8(b * nx + e * ny + l * nz); N[p4 + 2] = R8(c * nx + g * ny + w * nz); if (!sl) { S[p4] = R8(a * ux + d * uy + h * uz); S[p4 + 1] = R8(b * ux + e * uy + l * uz); S[p4 + 2] = R8(c * ux + g * uy + w * uz); } }
    else { P[p3] = px + x; P[p3 + 1] = py + y; P[p3 + 2] = pz + z; N[p4] = R8(nx); N[p4 + 1] = R8(ny); N[p4 + 2] = R8(nz); if (!sl) { S[p4] = R8(ux); S[p4 + 1] = R8(uy); S[p4 + 2] = R8(uz); } }
    if (c2) { const s = qp[u + 1] + .5; for (let m = 0; m < 3; m++) C[p4 + m] = Math.round(Math.min(1, Math.max(0, c2[m] + (c1[m] - c2[m]) * s)) * 255); } else if (qt) { const s = qt[j], v = 1 - (1 - s) * .82; C[p4] = Math.round(Math.min(1, Math.max(0, c1[0] * s)) * 255); C[p4 + 1] = Math.round(Math.min(1, Math.max(0, c1[1] * (s * .4 + v * .6))) * 255); C[p4 + 2] = Math.round(Math.min(1, Math.max(0, c1[2] * v)) * 255); } else { C[p4] = r1; C[p4 + 1] = g1; C[p4 + 2] = b1; }
    if (porPonto) { if (win) { const lado = Math.abs(qn[u]) > .5; if (Math.abs(qn[u + 1]) > .5) { F4[0] = F4[1] = F4[2] = F4[3] = 0; } else { F4[0] = win[0]; F4[1] = q.uv[j * 2] * nx_[lado ? 0 : 1]; F4[2] = q.uv[j * 2 + 1] * nx_[2]; F4[3] = win[3]; } } else { F4[0] = t; F4[1] = q.uv[j * 2] * fx[1] + (fx[4] || 0); F4[2] = q.uv[j * 2 + 1] * (fx[2] || 1); F4[3] = fx[3] || 0; } for (let m = 0; m < 4; m++) F[p4 + m] = hf(F4[m]); } else if (fx) { F[p4] = f0; F[p4 + 1] = f1; F[p4 + 2] = f2; F[p4 + 3] = f3; }
  }
  const i0 = f.a, j0 = f.b, L = q.i, ni = L.length, H = meio(q); if (q.folha) { f.K.push([q, v0]); f.v += n; return; } for (let j = 0; j < ni; j++) f.I[i0 + j] = L[j] + v0; f.a += ni; if (!sl) { for (let j = 0; j < ni; j++) f.J[j0 + j] = L[j] + v0; f.b += ni; } f.v += n;
  const A = H[0] * Math.abs(sx), B = H[1] * Math.abs(sy), D = H[2] * Math.abs(sz), mx = Math.max(A, B, D); f.R.push([i0, f.a, j0, f.b, v0, q, o.fica ? 99 : mx, A + B + D - mx - Math.min(A, B, D)]);
}
