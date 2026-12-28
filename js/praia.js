// Praia viva: pegadas, siris, cangas, rede de vôlei, ducha, pedras e restinga em todas as praias.
import { T, Geo, U, inkMats, inkMesh, damp, rnd, pick, seeded } from './ink.js';
import { naQuadra, QUADRAS, H, areia, chunk, push, boxS, cylS, OBJ, root } from './world.js';
import { G } from './state.js';
import { pl, setFace } from './player.js';
import { peds } from './life.js';
import { SH, spawn, burst, pow } from './fx.js';
import { addFish } from './cats.js';
const R = seeded(909), COR = ['#ff5d5d', '#ffb327', '#2fb3c9', '#ff7bb0', '#7a6bea', '#3fbf6f'], near = (x, z) => Math.hypot(x - pl.p.x, z - pl.p.z);
// [x0, x1, z0, z1, onde fica a calçada (-1: z menor, 1: x maior), quantos de cada]
const PRAIAS = [[-132, 96, 98, 119, 9], [-394, -304, 105, 131, 5], [-978, -606, 169, 189, 13], [736, 753, -14, 120, 6]];
const livre = (x, z, r) => areia(x, z) && !naQuadra(x, z, r) && !push({ x, z }, r, H(x, z), 1.6) && !OBJ.some(o => Math.abs(o.x - x) < r + 1 && Math.abs(o.z - z) < r + 1) && !(Math.abs(x + 62) < 16 && z > 98 && z < 126) && Math.abs(x - 44) > 5 && Math.hypot(x + 346, z - 120) > 8.6;
export function buildPraia() {
  const feito = [], poe = (P, r, f, m = 0) => { for (let t = 0; t < 40; t++) { const x = P[0] + R() * (P[1] - P[0]), z = P[2] + R() * (P[3] - P[2]), h = H(x, z); if (m && (h > .5 || h < .2) || !m && h < .34) continue; if (!livre(x, z, r) || feito.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r)) continue; feito.push([x, z, r]); f(chunk(x, z), x, h, z, R() * 6.28); return; } };
  for (const P of PRAIAS) { const n = P[4], up = P[0] > 330;
    for (let i = 0; i < n; i++) poe(P, 1.3, (g, x, y, z, a) => { const c = COR[R() * 6 | 0], d = COR[R() * 6 | 0]; g.at(x, y, z, a); g.box(0, .03, 0, 1.3, .07, 2.1, c, { fx: [7, 3 + (R() * 3 | 0)] }); for (const s of [-1, 1]) g.box(0, .035, s * 1.1, 1.3, .06, .12, '#fffaf0'); for (const s of [-1, 1]) g.sph(.95 + s * .09, .05, .5 + s * .05, .07, .04, .15, d, { seg: 8, ry: .3 * s }); if (R() < .5) { g.box(-.3, .1, -.6, .34, .07, .26, '#fffdf6', { ry: .4 }); g.box(-.3, .145, -.6, .34, .02, .26, d, { ry: .4 }); } else { g.sph(-.4, .2, -.75, .22, .17, .14, d, { seg: 10 }); g.tor(-.4, .34, -.75, .1, .02, d, { seg: 10 }); } if (R() < .6) { g.cyl(.4, .13, .8, .05, .2, '#ffd447', { seg: 8 }); g.cyl(.4, .25, .8, .03, .05, '#ff7a2e', { seg: 6 }); } g.off(); });
    // montinhos de coco com canudo
    for (let i = 0; i < Math.ceil(n / 3); i++) poe(P, .8, (g, x, y, z) => { for (const [a, b, c] of [[0, 0, .24], [.46, .1, .23], [.2, .44, .24], [.22, .18, .6]]) { g.sph(x + a, y + c, z + b, .25, .25, .25, '#5dbb4f', { seg: 10 }); g.cyl(x + a, y + c + .2, z + b, .1, .08, '#f3ead2', { seg: 8 }); } g.bar([x + .22, y + .8, z + .18], [x + .34, y + 1.12, z + .18], .02, '#ff5d5d', { seg: 4 }); cylS(x + .2, z + .18, .5, y - .5, y + .8); });
    // pedras com mexilhão, na beira
    for (let i = 0; i < Math.ceil(n / 3); i++) poe(P, 1.8, (g, x, y, z) => { for (let k = 0; k < 5; k++) { const a = k * 1.4, d = k ? .7 + R() * .6 : 0, r = k ? .3 + R() * .35 : .75, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; g.sph(X, y + r * .22, Z, r, r * .72, r * .9, k % 2 ? '#8c8794' : '#a29ba2', { seg: 8 }); if (k < 3) for (let q = 0; q < 3; q++) g.sph(X + Math.sin(q * 2 + a) * r * .8, y + r * .35, Z + Math.cos(q * 2 + a) * r * .74, .07, .06, .09, '#4a4668', { seg: 5 }); cylS(X, Z, r * .85, y - 1, y + r * .85); } g.sph(x + .2, y + .7, z + .1, .16, .05, .16, '#ff8a5c', { seg: 5 }); }, 1);
    // restinga: tapete verde com flor roxa na parte alta
    for (let i = 0; i < n; i++) { const x = up ? P[1] - R() * 1.5 : P[0] + (i + R()) / n * (P[1] - P[0]), z = up ? P[2] + (i + R()) / n * (P[3] - P[2]) : P[2] + R() * 1.2; if (!livre(x, z, 1.2) || feito.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.4)) continue; const g = chunk(x, z), y = H(x, z); feito.push([x, z, 1.4]); for (let k = 0; k < 9; k++) { const a = k * 2.4, d = Math.sqrt(k) * .5, X = x + Math.sin(a) * d * 1.3, Z = z + Math.cos(a) * d * .8, s = .42 - k * .02; g.sph(X, H(X, Z) + .02, Z, s, s * .42, s, k % 2 ? '#4fae5a' : '#3d9950', { seg: 8, fx: [12, .03] }); if (k % 3 === 1) { g.cone(X, y + .27, Z, .11, .1, '#c06be0', { rx: Math.PI, seg: 7 }); g.sph(X, y + .31, Z, .035, .035, .035, '#ffe27a', { seg: 5 }); } } }
  }
  // redes de vôlei e duchas
  for (const [X, z] of QUADRAS) { const g = chunk(X, z), y = H(X, z), W = 7.6;
    for (const s of [-1, 1]) { const Z = z + s * W / 2, h = H(X, Z); g.cyl(X, h + 1.25, Z, .08, 2.9, '#ffd447', { seg: 8 }); g.sph(X, h + 2.72, Z, .11, .11, .11, '#ff7a2e', { seg: 7 }); g.cyl(X, h + .5, Z, .15, 1, '#2f7fd0', { seg: 8 }); cylS(X, Z, .16, h - 1, h + 2.7); }
    g.box(X, y + 2.42, z, .05, .13, W, '#fffaf0'); g.box(X, y + 1.5, z, .04, .07, W, '#fffaf0'); for (let i = 1; i < 18; i++) g.box(X, y + 1.96, z - W / 2 + i * W / 18, .02, .86, .02, '#f2efe4', { sl: 1 }); for (let i = 1; i < 4; i++) g.box(X, y + 1.5 + i * .23, z, .02, .02, W, '#f2efe4', { sl: 1 });
    boxS(X, z, .2, W, y + 1.4, y + 2.5, { vaza: 1 }); for (const [a, b, w, d] of [[-6, 0, .09, W], [6, 0, .09, W], [0, -W / 2, 12, .09], [0, W / 2, 12, .09]]) for (let k = 0; k < 6; k++) { const q = (k + .5) / 6 - .5, X2 = X + a + (w > 1 ? q * w : 0), Z2 = z + b + (d > 1 ? q * d : 0); g.box(X2, H(X2, Z2) + .02, Z2, w > 1 ? w / 6 : w, .04, d > 1 ? d / 6 : d, '#2f7fd0', { sl: 1 }); } }
  for (const [x, z, f] of [[-74, 97.4, 0], [36, 97.4, 0], [-372, 104.6, 0], [-680, 168.6, 0], [-860, 168.6, 0], [752.6, 36, -1.57]]) { if (push({ x, z }, .9, H(x, z), 1.6)) continue; const g = chunk(x, z), y = H(x, z); g.at(x, y, z, f); g.box(0, .06, .5, 1.8, .12, 1.9, '#c98f58', { fx: [7, 4] }); g.cyl(0, 1.4, -.2, .09, 2.8, '#49b5c9', { seg: 8 }); g.bar([0, 2.7, -.2], [0, 2.78, .5], .06, '#49b5c9'); g.cone(0, 2.66, .55, .2, .18, '#dfe9f2', { seg: 12 }); g.sph(0, 1.2, -.08, .09, .09, .09, '#ff5d5d', { seg: 7 }); g.off(); cylS(x + Math.sin(f) * -.2, z + Math.cos(f) * -.2, .16, y - 1, y + 2.8); DUCHA.push({ x: x + Math.sin(f) * .55, z: z + Math.cos(f) * .55, y }); }
}
const DUCHA = [];

// ---------- pegadas ----------
const NP = 160; let peg, pk_ = 0; const M = new T.Matrix4(), UP = new T.Vector3(0, 1, 0), Q = new T.Quaternion(), P0 = new T.Vector3(), S0 = new T.Vector3(1, 1, 1);
function fazPegadas() {
  const b = new T.PlaneGeometry(1, 1); b.rotateX(-Math.PI / 2); const a = new T.InstancedBufferAttribute(new Float32Array(NP * 4).fill(-99), 4); a.setUsage(T.DynamicDrawUsage); b.setAttribute('aP', a);
  peg = new T.InstancedMesh(b, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: U,
    vertexShader: 'attribute vec4 aP; varying vec2 v; varying vec4 q; varying float d; void main(){ v=uv-.5; q=aP; vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying vec2 v; varying vec4 q; varying float d; uniform float uTime; void main(){ float t=uTime-q.y, a=(1.-smoothstep(q.z*.55,q.z,t))*(1.-smoothstep(20.,34.,d)); if(a<=.01||t<0.) discard; float e; if(q.x<.5){ vec2 s=v*vec2(q.w,1.); e=min(length((s-vec2(.03,-.14))*vec2(1.35,1.))-.27, length((s-vec2(-.01,.30))*vec2(1.2,1.))-.155); } else if(q.x<1.5){ e=max(abs(v.x)-.34, .16-abs(fract(v.y*3.+abs(v.x)*1.6)-.5)); e=max(e, abs(v.y)-.5); } else { e=length((v-vec2(0.,.14))*vec2(1.,1.2))-.17; for(int i=0;i<4;i++){ float k=(float(i)-1.5)*.21; e=min(e, length(v-vec2(k,-.16-.09*cos(k*4.)))-.082); } } float f=smoothstep(.02,-.02,e), l=smoothstep(.06,.02,e)*(1.-f); gl_FragColor=vec4(mix(vec3(.42,.27,.13),vec3(1.,.95,.78),l/(l+f+.001)),(f*.40+l*.22)*a); }' }), NP);
  peg.frustumCulled = false; peg.renderOrder = 1; for (let i = 0; i < NP; i++) peg.setMatrixAt(i, M.makeScale(0, 0, 0)); root.add(peg);
}
function marca(x, z, ry, k, w, l, vida, lado = 1) { const y = H(x, z); if (!areia(x, z, y)) return; const i = pk_; pk_ = (pk_ + 1) % NP; const e = .3; // deita a marca na inclinação da areia
  V1.set(-(H(x + e, z) - H(x - e, z)) / (2 * e), 1, -(H(x, z + e) - H(x, z - e)) / (2 * e)).normalize(); Q.setFromUnitVectors(UP, V1); Q2.setFromAxisAngle(UP, ry); Q.multiply(Q2); peg.setMatrixAt(i, M.compose(P0.set(x, y + .018, z), Q, S0.set(w, 1, l))); peg.instanceMatrix.needsUpdate = true; const a = peg.geometry.attributes.aP; a.setXYZW(i, k, U.uTime.value, y < .16 ? Math.min(vida, 2.4) : vida, lado); a.needsUpdate = true; }
const V1 = new T.Vector3(), Q2 = new T.Quaternion(); let and = 0, pe = 1, ux = 0, uz = 0;

// ---------- siris ----------
const SIRI = []; let sT = 1;
function mesaSiri() {
  const g = new Geo(), c = '#ff7a4a', d = '#ffb08a'; g.sph(0, .17, 0, .27, .13, .19, c, { seg: 14 }); g.sph(0, .13, .05, .22, .09, .16, d, { seg: 12 }); for (const s of [-1, 1]) { g.bar([s * .09, .26, .12], [s * .11, .40, .15], .022, c, { seg: 5 }); g.sph(s * .11, .43, .16, .065, .07, .06, '#ffffff', { seg: 9 }); g.sph(s * .115, .435, .205, .032, .04, .025, '#1d1722', { seg: 7 }); g.bar([s * .22, .18, .12], [s * .38, .22, .26], .035, c, { seg: 6 }); g.sph(s * .42, .27, .34, .10, .085, .13, c, { seg: 10 }); g.cone(s * .38, .30, .47, .035, .15, '#fff1e0', { rx: 1.4, seg: 6 }); g.cone(s * .47, .30, .46, .035, .14, '#fff1e0', { rx: 1.4, rz: s * -.3, seg: 6 }); for (let i = 0; i < 3; i++) { const z = .04 - i * .1, p = [s * .22, .15, z, (i % 2 ? .6 : -.6) * s]; g.bar([s * .22, .15, z], [s * .40, .22, z * 1.4 - .02], .022, c, { seg: 5, piv: p }); g.bar([s * .40, .22, z * 1.4 - .02], [s * .50, .01, z * 1.7 - .03], .017, c, { seg: 5, piv: p }); } } g.sph(0, .155, .20, .05, .015, .02, '#8a2f24', { seg: 6 });
  const b = g.build(); for (let i = 0; i < 6; i++) { const mt = inkMats({ limb: true }), m = inkMesh(b, mt); m.visible = false; root.add(m); SIRI.push({ m, mt, st: 0, x: 0, z: 0, ry: 0, t: 0, e: 0, v: 0, lado: 1, cor: 0 }); }
}
function siris(dt, naAreia) {
  sT -= dt; if (naAreia && sT < 0) { sT = rnd(1.2, 3); const s = SIRI.find(q => !q.st); if (s) for (let t = 0; t < 6; t++) { const a = rnd(0, 6.28), d = rnd(8, 15), x = pl.p.x + Math.sin(a) * d, z = pl.p.z + Math.cos(a) * d, h = H(x, z); if (h < .12 || h > 1.1 || naQuadra(x, z, 1) || !areia(x, z, h) || push({ x, z }, .5, h, .5)) continue; Object.assign(s, { st: 1, x, z, ry: rnd(0, 6.28), t: rnd(6, 14), e: 0, v: 0, lado: Math.random() < .5 ? 1 : -1, para: 0 }); break; } }
  for (const s of SIRI) { if (!s.st) continue; const d = near(s.x, s.z); s.t -= dt; if (d > 30) { s.st = 0; s.m.visible = false; continue; }
    if (s.st === 1) { s.e = damp(s.e, 1, 5, dt); s.para -= dt; const anda = Math.sin(s.t * .9) > -.1; s.v = damp(s.v, anda ? 1.1 : 0, 5, dt); if (s.para < 0) { s.para = rnd(1, 2.6); s.lado *= -1; s.ry += rnd(-.5, .5); }
      if (d < 4.4) { s.st = 2; s.t = rnd(1.1, 1.8); const a = Math.atan2(s.x - pl.p.x, s.z - pl.p.z); s.ry = a + Math.PI / 2; s.lado = -1; pow(pick(['CLEC!', 'FUI!', 'CLEC CLEC!']), { x: s.x, y: H(s.x, s.z), z: s.z }, { dy: .8, s: 26, c: '#ffb08a' }); } else if (s.t < 0) s.st = 3; }
    else if (s.st === 2) { s.v = damp(s.v, 6.4, 9, dt); if (d < .8 && !(s.cd > G.t)) { s.cd = G.t + 6; pow('CÓCEGAS!', { x: s.x, y: H(s.x, s.z), z: s.z }, { dy: 1.1, s: 40, c: '#ff8a5c' }); G.sfx.pega(); addFish(1); setFace('feliz', 1.2); pl.v.y = 5; pl.on = false; } if (Math.random() < dt * 18) spawn(SH.fumaca, s.x, H(s.x, s.z) + .08, s.z, { c: '#f0cd84', s: .1, gr: .1, g: -.4, l: .4 }); if (s.t < 0) s.st = 3; }
    else { s.v = damp(s.v, 0, 9, dt); if (s.e > .9 && d < 24) burst(SH.fumaca, { x: s.x, y: H(s.x, s.z) - .4, z: s.z }, 5, { c: '#f0cd84', up: 2, v: 1.4, s: .14 }); s.e = Math.max(0, s.e - dt * 3.2); if (s.e <= 0) { s.st = 0; s.m.visible = false; continue; } }
    const q = { x: s.x + Math.cos(s.ry) * s.lado * s.v * dt, z: s.z - Math.sin(s.ry) * s.lado * s.v * dt }; push(q, .25, H(q.x, q.z), .5); if (areia(q.x, q.z) && H(q.x, q.z) > .04) { s.x = q.x; s.z = q.z; } else { s.lado *= -1; if (s.st === 2) s.st = 3; }
    s.m.visible = d < 28; s.m.position.set(s.x, H(s.x, s.z) - .42 * (1 - s.e), s.z); s.m.rotation.y = s.ry; s.m.scale.setScalar(1.25); s.mt.uni.uSwing.value = Math.sin(G.t * (6 + s.v * 5)) * Math.min(1, .15 + s.v); }
}
let duT = 0;
export function updatePraia(dt) {
  if (!peg) { fazPegadas(); mesaSiri(); } const p = pl.p, pisa = pl.on && !pl.chao && !G.emCasa() && !G.noReino && areia(p.x, p.z), fora = G.emCasa() || G.noReino || p.x < -1700;
  if (!fora) siris(dt, pisa); if (!pisa) { ux = p.x; uz = p.z; } else { const dx = p.x - ux, dz = p.z - uz, d = Math.hypot(dx, dz); if (d > 6) { ux = p.x; uz = p.z; } else if (d > (pl.veh ? .46 : pl.speed > 5 ? .82 : .5)) { const a = Math.atan2(dx, dz), c = Math.cos(a), s = Math.sin(a); ux = p.x; uz = p.z;
    if (pl.veh) for (const k of /moto|bike|patin/.test(pl.veh.k) ? [0] : [-.62, .62]) marca(p.x + c * k, p.z - s * k, a, 1, .34, .5, 15); else { pe = -pe; marca(p.x + c * .14 * pe, p.z - s * .14 * pe, a, 0, .24, .38, 13, pe); const f = G.follow.length && G.trail[7]; if (f && !(and++ % 2)) marca(f[0] + rnd(-.3, .3), f[2] + rnd(-.3, .3), a, 2, .2, .2, 8); } } }
  if (!fora) for (const q of peds) { if (Math.abs(q.x - p.x) > 20 || Math.abs(q.z - p.z) > 20) continue; if (q.px === undefined || Math.hypot(q.x - q.px, q.z - q.pz) > 4) { q.px = q.x; q.pz = q.z; continue; } const dx = q.x - q.px, dz = q.z - q.pz; if (dx * dx + dz * dz < .4) continue; q.px = q.x; q.pz = q.z; q.pe = -(q.pe || 1); if (!areia(q.x, q.z)) continue; const a = Math.atan2(dx, dz); marca(q.x + Math.cos(a) * .13 * q.pe, q.z - Math.sin(a) * .13 * q.pe, a, 0, .25, .40, 9, q.pe); }
  // ducha: passou embaixo, molha
  duT -= dt; for (const d of DUCHA) { const n = near(d.x, d.z); if (n > 14) continue; if (n < 1.1 && pl.st === 'livre') { if (Math.random() < dt * 40) spawn(SH.gota, d.x + rnd(-.25, .25), d.y + 2.6, d.z + rnd(-.25, .25), { c: '#bfefff', s: .13, g: 14, l: .6 }); if (duT < 0) { duT = 9; G.sfx.splash(); pow('REFRESCOU!', p, { dy: 1.6, s: 38, c: '#5fd3ee' }); setFace('feliz', 1.6); } } }
}
