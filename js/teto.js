// Onde a chuva não chega. Quando chove, a cena é olhada de cima e fica guardada a altura do que estiver mais alto em cada ponto: morro do túnel, guarda-sol, toldo, copa, ônibus.
// A gota que estaria abaixo dessa altura não aparece. Serve para tudo o que existe no jogo, sem precisar marcar lugar nenhum.
import { T, U } from './ink.js';
import { G } from './state.js';
const R = 26, ALTO = 130, FUNDO = 190 /* o mesmo número está em GLSL_TETO, no ink.js */; let rt = null, olho = null, tinta = null, t = 0, cor = null; const f_ = new T.Vector3();
export function olhaTeto(ren, scene, cam, dt, chove) {
  const P = U.uTetoP.value; if (!chove) { P.w = -9999; t = 0; return; }
  cam.getWorldDirection(f_); const o_ = cam.position, c = { x: o_.x + f_.x * 10, y: o_.y, z: o_.z + f_.z * 10 }, leve = G.nivelQ > 2, longe = P.w < -900 || Math.abs(c.x - P.x) + Math.abs(c.z - P.y) > 6 || Math.abs(c.y + ALTO - P.w) > 40; t -= dt; if (t > 0 && !longe) return; t = leve ? .55 : .3;
  if (!rt) { rt = new T.WebGLRenderTarget(192, 192, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); olho = new T.OrthographicCamera(-R, R, R, -R, 0, FUNDO); olho.rotation.x = -Math.PI / 2; olho.layers.set(5); tinta = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide, blending: T.NoBlending }); cor = new T.Color(); U.uTeto.value = rt.texture; }
  olho.position.set(c.x, c.y + ALTO, c.z); const L = []; scene.traverseVisible(o => { if (!o.isMesh) return; if (o.castShadow) { o.layers.enable(5); L.push(o); } else o.layers.disable(5); });
  const s = ren.shadowMap, a = s.autoUpdate, n = s.needsUpdate, f = scene.background, al = ren.getClearAlpha(), alvo = ren.getRenderTarget(), m = scene.matrixWorldAutoUpdate; ren.getClearColor(cor); s.autoUpdate = s.needsUpdate = false; scene.background = null; scene.overrideMaterial = tinta; scene.matrixWorldAutoUpdate = false;
  for (const o of L) if (o.geometry.userData.niveis) o.onBeforeShadow(); ren.setRenderTarget(rt); ren.setClearColor(0xffffff, 1); ren.clear(); ren.render(scene, olho); ren.setRenderTarget(alvo); ren.setClearColor(cor, al); for (const o of L) if (o.geometry.userData.niveis) o.onAfterShadow();
  s.autoUpdate = a; s.needsUpdate = n; scene.background = f; scene.overrideMaterial = null; scene.matrixWorldAutoUpdate = m; P.set(c.x, c.z, R, c.y + ALTO);
}
