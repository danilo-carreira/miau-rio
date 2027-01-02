// Marcas de pneu: uma fita por roda, que vai ficando no chão e some aos poucos. Borracha no asfalto, sulco na terra, na grama e na areia.
import { T, U } from './ink.js';
import { G } from './state.js';
import { ground } from './world.js';
import { sobre } from './solo.js';
import { ESC } from './chars.js';
const N = 640, DURA = 18; let m = null, pos, dado, prox = 0, viva = -99; const ult = []; // ult: a ponta de cada fita
function monta() {
  const g = new T.BufferGeometry(), I = new Uint16Array(N * 6), lado = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const v = i * 4; I.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6); lado.set([-1, 1, -1, 1], v); }
  g.setIndex(new T.BufferAttribute(I, 1)); g.setAttribute('position', pos = new T.BufferAttribute(new Float32Array(N * 12), 3)); g.setAttribute('aM', dado = new T.BufferAttribute(new Float32Array(N * 12).fill(-999), 3)); g.setAttribute('aL', new T.BufferAttribute(lado, 1)); pos.setUsage(T.DynamicDrawUsage); dado.setUsage(T.DynamicDrawUsage);
  m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: U,
    vertexShader: 'attribute vec3 aM; attribute float aL; varying vec3 q; varying float k; varying float d; void main(){ q = aM; k = aL; vec4 p = modelViewMatrix*vec4(position, 1.); d = -p.z; gl_Position = projectionMatrix*p; }',
    fragmentShader: 'varying vec3 q; varying float k; varying float d; uniform float uTime; void main(){ float t = uTime - q.x, a = q.y*(1. - smoothstep(' + (DURA * .45).toFixed(1) + ',' + DURA.toFixed(1) + ', t))*(1. - smoothstep(55., 95., d))*(1. - smoothstep(.62, 1., abs(k))); if(a < .01 || t < 0.) discard; gl_FragColor = vec4(mix(vec3(.07, .06, .11), vec3(.34, .22, .11), q.z), a); }' }));
  m.frustumCulled = false; m.renderOrder = 1; m.matrixAutoUpdate = false; G.world.add(m);
}
// rodas: [x, z, raio, largura] de cada uma; forca(roda): 0 não marca, 1 marca forte
export function risca(rodas, forca, o, duro, mol) {
  if (m) m.visible = U.uTime.value - viva < DURA; const q = Math.sin(o.yaw), c = Math.cos(o.yaw), E = o.esc || ESC;
  for (let i = 0; i < Math.max(rodas.length, ult.length); i++) {
    const r = rodas[i], f = r ? forca(r) : 0; if (!f) { ult[i] = null; continue; } const x = o.x + (c * r[0] + q * r[1]) * E, z = o.z + (-q * r[0] + c * r[1]) * E, u = ult[i]; if (u && (x - u.x) ** 2 + (z - u.z) ** 2 < .075) continue;
    const g = ground(x, z, o.y + .5).y, y = Math.abs(g - o.y) > .9 ? o.y : g + sobre(x, z, g); let dx = u ? x - u.x : q, dz = u ? z - u.z : c; const n = Math.hypot(dx, dz) || 1, w = Math.max(.07, (r[3] || .2) * .5) * E * (duro ? .92 : 1.15); if (u && n > 3.5) { ult[i] = null; continue; } dx /= n; dz /= n; const P = { x, z, f: f * (duro ? .50 * (1 - .55 * mol) : .42), e: [x + dz * w, y + .022, z - dx * w], d: [x - dz * w, y + .022, z + dx * w] };
    if (u) { if (!m) monta(); const k = prox, t = U.uTime.value, s = duro ? 0 : 1; prox = (prox + 1) % N; pos.array.set([...u.e, ...u.d, ...P.e, ...P.d], k * 12); dado.array.set([t, u.f, s, t, u.f, s, t, P.f, s, t, P.f, s], k * 12); pos.needsUpdate = dado.needsUpdate = true; viva = t; m.visible = true; } ult[i] = P;
  }
}
