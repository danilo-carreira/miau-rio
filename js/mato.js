// Capim e florzinhas em volta de quem joga: só onde o chão é grama, sempre nos mesmos lugares
import { T, Geo, WORLD, rgb, sorte, clamp } from './ink.js';
import { root, H, mata, BOSQUE_B } from './world.js';
import { chaoDe } from './ruas.js';
import { alturaPintada } from './solo.js';
import { pl } from './player.js';
const C = 1.05, RAIO = 25, MAX = 620, TIPOS = [['V_capim1', .05], ['V_capim2', .03], ['V_flor1', .02], ['V_flor2', .02], ['V_flor3', .02], ['V_planta', .03], ['V_pedra1', 0], ['V_pedra2', 0]], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), COR = ['#74cc50', '#8ad65c', '#62bc48'].map(rgb), BRANCO = [1, 1, 1], FOLHA_L = [1.55, 1.75, 1.05], PEDRA = ['#b9b2aa', '#a79f9a', '#c8bfae'].map(rgb);
const DOIS = WORLD.main.clone(); DOIS.uniforms = WORLD.main.uniforms; DOIS.side = T.DoubleSide; let ms = null, ux = 1e9, uz = 1e9;
function cria() { ms = TIPOS.map(([f, v]) => { const g = new Geo(); const fl = f[2] === 'f' || f === 'V_planta', pe = f.startsWith('V_pedra'); g.f(f, 0, 0, 0, 1, '#ffffff', pe ? {} : { fx: fl ? [16, 1, 1, v, 0] : [12, v], sl: 1 }); const m = new T.InstancedMesh(g.build(), fl ? WORLD.folha : DOIS, MAX); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; root.add(m); return m; }); }
export function updateMato() {
  if (!ms) cria(); const X = pl.p.x, Z = pl.p.z; if (Math.abs(X - ux) + Math.abs(Z - uz) < 1.2) return; ux = X; uz = Z; for (const m of ms) m.count = 0; if (X < -3300) return;
  const n = Math.ceil(RAIO / C), ci = Math.round(X / C), cj = Math.round(Z / C);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = ci + i, b = cj + j, r = sorte(a, b), x = (a + sorte(a + 7, b) * .9) * C, z = (b + sorte(a, b + 7) * .9) * C, d = Math.hypot(x - X, z - Z); if (d > RAIO) continue; const ilha = .5 + .5 * Math.sin(x * .31 + 1.3 * Math.sin(z * .23)) * Math.cos(z * .27 + Math.sin(x * .19)); const fo = X < BOSQUE_B.x1 + 30 && x > BOSQUE_B.x0 && x < BOSQUE_B.x1 && z > BOSQUE_B.z0 && z < BOSQUE_B.z1 ? 1 : mata(x, z), pl_ = fo > .35 && sorte(a + 31, b) < .085 * fo, pd = !pl_ && sorte(a, b + 31) < .006 + .014 * fo; if (!pl_ && !pd && r > .10 + .80 * ilha * ilha) continue; // em tufos juntos, com clareiras
    if (H(x, z) < .5 || chaoDe(x, z) !== 'grama') continue; const q = sorte(a + 3, b + 5), k = pl_ ? 5 : pd ? 6 + (q < .5 ? 1 : 0) : q < .075 ? 2 + Math.floor(sorte(Math.floor(x / 9), Math.floor(z / 9)) * 3) : q < .45 ? 0 : 1, m = ms[k]; if (m.count >= MAX) continue; const y = Math.max(H(x, z), alturaPintada(x, z)), s = (k > 5 ? .45 + r * 1.3 + q * .5 : k > 4 ? .75 + q * .7 : k > 1 ? .8 + r : .95 + q * .6) * clamp((RAIO - d) / 7, 0, 1); P.set(x, y - .02, z); E.set(0, r * 90, 0); S.set(s, s, s); M.compose(P, Q.setFromEuler(E), S); m.setMatrixAt(m.count, M); const c = k === 5 ? FOLHA_L : k > 5 ? PEDRA[Math.floor(r * 997) % 3] : k > 1 ? BRANCO : COR[Math.floor(r * 997) % 3]; m.instanceColor.setXYZ(m.count, c[0], c[1], c[2]); m.count++; }
  for (const m of ms) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
}
