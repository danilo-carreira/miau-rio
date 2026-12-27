// Lanterna do submarino. Funciona como luz de verdade na água: sai em cone, enfraquece com o quadrado da distância,
// perde primeiro o vermelho, faz sombra atrás das coisas e acende as sujeirinhas que flutuam no caminho.
import { T, U, SS, clamp, damp, angDiff, rnd } from './ink.js';
import { H, push } from './world.js';
import { G, store } from './state.js';
import { pl } from './player.js';
import { sky } from './sky.js';
const ANG = .46, L0 = 30, N = 340; let luz, feixe, po, bt, forca = 0, yaw = 0, pit = -.1, quadro = 0, alc = L0; const dir = new T.Vector3(0, 0, 1), pos = new T.Vector3(), q = { x: 0, z: 0 };
export function buildFarol(scene) {
  // a luz existe sempre (apagada): ligar e desligar não obriga a placa de vídeo a refazer os desenhos
  luz = new T.SpotLight(0xffffff, 0, 70, ANG * 1.08, .5, 2); luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.camera.near = 1.2; luz.shadow.camera.far = 60; luz.shadow.bias = -.004; luz.shadow.normalBias = .05; luz.shadow.radius = 2; luz.shadow.autoUpdate = false; scene.add(luz, luz.target);
  const g = new T.CylinderGeometry(.34, Math.tan(ANG) * L0, L0, 40, 14, true); g.translate(0, -L0 / 2, 0); g.rotateX(-Math.PI / 2); // da boca (origem) para +z
  feixe = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime, uK: { value: 0 }, uL: { value: L0 } },
    vertexShader: 'varying vec3 n, v; varying float t; varying vec3 w; void main(){ t = position.z; vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; n = normalize(normalMatrix*normal); vec4 m = viewMatrix*p; v = normalize(-m.xyz); gl_Position = projectionMatrix*m; }',
    fragmentShader: `varying vec3 n, v; varying float t; varying vec3 w; uniform float uTime, uK, uL;
    float h(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    void main(){ float borda = pow(abs(dot(n, v)), 1.35), cai = exp(-t*.055)/(1. + t*.02), fim = 1. - smoothstep(uL*.35, uL, t), n1 = .62 + .55*vn(w*.42 + vec3(0., uTime*.18, uTime*.1));
      vec3 c = mix(vec3(1.,.96,.80), vec3(.46,.80,.95), smoothstep(0., 24., t)); gl_FragColor = vec4(c*borda*cai*fim*n1*smoothstep(0.,1.2,t)*uK*.62, 1.); }` })); feixe.frustumCulled = false; feixe.visible = false; feixe.renderOrder = 5; scene.add(feixe);
  // neve marinha: pontinhos em volta, que só aparecem dentro do facho
  const P = new Float32Array(N * 3), S = new Float32Array(N); for (let i = 0; i < N; i++) { P[i * 3] = rnd(40); P[i * 3 + 1] = rnd(40); P[i * 3 + 2] = rnd(40); S[i] = rnd(.5, 1.5); } const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(P, 3)); b.setAttribute('aS', new T.BufferAttribute(S, 1));
  po = new T.Points(b, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime, uFar: U.uFar, uFarD: U.uFarD, uH: { value: 900 } }, vertexShader: `attribute float aS; uniform float uTime, uH; uniform vec4 uFar; uniform vec3 uFarD; varying float a;
    void main(){ vec3 p = position + vec3(sin(uTime*.3 + aS*9.)*.6, -uTime*.22*aS, cos(uTime*.24 + aS*7.)*.6); p = uFar.xyz + uFarD*14. + mod(p - uFar.xyz - uFarD*14. , 40.) - 20.; vec3 d = p - uFar.xyz; float l = length(d), c = dot(d/l, uFarD); vec4 m = viewMatrix*vec4(p,1.);
      a = smoothstep(.885, .94, c)*uFar.w*exp(-l*.07)/(1. + l*l*.006)*smoothstep(.8, 2.5, l)*smoothstep(1., 4., -m.z)*.22; gl_Position = projectionMatrix*m; gl_PointSize = clamp(uH*.05*aS/-m.z, 1., 9.); }`, fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); if(d > .5 || a < .004) discard; gl_FragColor = vec4(vec3(1.,.97,.86)*a*smoothstep(.5,.1,d), 1.); }' })); po.frustumCulled = false; po.visible = false; po.renderOrder = 6; scene.add(po);
  bt = document.querySelector('#bLuz'); bt.addEventListener('click', e => { e.stopPropagation(); G.sfx.clique(); G.save.luz = G.save.luz === 0 ? 1 : 0; store(); bt.classList.toggle('off', G.save.luz === 0); }); bt.classList.toggle('off', G.save.luz === 0);
}
export function updateFarol(dt) {
  const sub = pl.st === 'sub', me = pl.st === 'mergulho', p = pl.p, fundo = -p.y, escuro = Math.max(SS(6, 46, fundo), .85 * SS(18.6, 19.8, sky.hour) + .85 * (1 - SS(4.8, 6.2, sky.hour))); bt.classList.toggle('on', sub);
  const quer = !pl.fundo || G.naGruta || G.save.luz === 0 && sub ? 0 : sub ? .3 + .7 * escuro : me ? .42 * escuro : 0; forca = damp(forca, quer, quer > forca ? 5 : 9, dt); const on = forca > .012; feixe.visible = po.visible = on; U.uFar.value.w = on ? forca * 4.6 : 0; if (!on) { luz.shadow.autoUpdate = false; return; }
  // a lanterna vira um pouco antes do casco e mira para onde se sobe, desce ou olha
  yaw += angDiff(yaw, pl.yaw) * Math.min(1, dt * 7); const olha = clamp((.27 - G.cam.pitch) * .7, -.35, .3); pit = damp(pit, clamp(-(pl.tilt || 0) * 1.1 - .2 + olha, -.75, .55), 4, dt); const cp = Math.cos(pit); dir.set(Math.sin(yaw) * cp, Math.sin(pit), Math.cos(yaw) * cp); const f = sub ? 3.1 : 1.1; pos.set(p.x + Math.sin(yaw) * f, p.y + (sub ? -.1 : .35), p.z + Math.cos(yaw) * f);
  luz.position.copy(pos); luz.target.position.copy(pos).add(dir); luz.target.updateMatrixWorld(); luz.updateMatrixWorld(); luz.shadow.needsUpdate = G.nivelQ > 1 ? ++quadro % 2 === 0 : true; U.uFar.value.set(pos.x, pos.y, pos.z, U.uFar.value.w); U.uFarD.value.copy(dir);
  // o facho para onde bate: chão, pedra ou navio
  let l = L0; for (let d = 2; d < L0; d += 1.4) { const x = pos.x + dir.x * d, y = pos.y + dir.y * d, z = pos.z + dir.z * d; q.x = x; q.z = z; if (H(x, z) > y || push(q, .3, y, .5, 0)) { l = d + 1.5; break; } } alc = damp(alc, l, 9, dt); feixe.material.uniforms.uL.value = Math.min(L0, alc * 1.25); feixe.material.uniforms.uK.value = forca; feixe.position.copy(pos); feixe.lookAt(luz.target.position); po.material.uniforms.uH.value = innerHeight * Math.min(devicePixelRatio || 1, 2);
}
