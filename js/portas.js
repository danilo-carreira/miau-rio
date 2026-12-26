// Portas abertas: quem atravessa o vão já está do outro lado. A câmera acompanha o passo e a luz da porta cobre a troca.
import { clamp } from './ink.js';
import { G } from './state.js';
import { pl, setPos } from './player.js';
// x, z: meio do vão na fachada · ry: para onde a porta olha · y: chão · l: meia largura · entra(porta)
export const portas = [];
const V = { x: 0, y: 0, z: 0 }; let P = null, trava = null, avisoT = 0, luz = null, opa = 0;
function clarao(k) { if (k === opa) return; opa = k; if (!luz) { luz = document.createElement('div'); luz.className = 'claridade'; document.querySelector('#tela').after(luz); } luz.style.opacity = k; }
// n: direção de quem anda · troca(): muda o cenário e devolve a nova direção · olho: porta de que a câmera se aproxima
export function passa(n, troca, olho) {
  if (P) return; P = { t: 0, f: 0, troca }; G.passando = 1; G.guia = [n[0] * .7, n[1] * .7, .7]; G.sfx.sino();
  if (olho) { const s = Math.sin(olho.ry), c = Math.cos(olho.ry), a = G.camera.position; Object.assign(V, G.cam.look); G.cam.over = (dt, cam) => { const k = 1 - Math.exp(-9 * dt); a.x += (olho.x + s * 2.6 - a.x) * k; a.y += (olho.y + 1.9 - a.y) * k; a.z += (olho.z + c * 2.6 - a.z) * k; V.x += (olho.x - s * 2 - V.x) * k; V.y += (olho.y + 1.3 - V.y) * k; V.z += (olho.z - c * 2 - V.z) * k; cam.lookAt(V.x, V.y, V.z); }; }
}
// reaparece no vão, andando para a rua, com a câmera na calçada
export function naRua(d) { const s = Math.sin(d.ry), c = Math.cos(d.ry); trava = d; G.cam.over = null; setPos(d.x - s * .3, d.y + .05, d.z - c * .3, d.ry); pl.on = true; G.cam.yaw = d.ry; G.cam.pitch = .3; G.cam.dist = 6; G.cam.touch = 1.2; G.cam.look.set(pl.p.x, pl.p.y + 1, pl.p.z); return [s, c]; }
export function updatePortas(dt) {
  avisoT -= dt;
  if (P) {
    P.t += dt; if (!P.f) { clarao(clamp((P.t - .05) / .17, 0, 1)); if (P.t < .24) return; P.f = 1; P.t = 0; const n = P.troca(); G.guia = [n[0] * .7, n[1] * .7, .7]; P.n = n; }
    else { clarao(1 - clamp(P.t / .28, 0, 1)); if (P.t > .36) { const I = G.input; G.segue = Math.hypot(I.x, I.y) > .2 ? { a: Math.atan2(I.x, I.y), w: Math.atan2(P.n[0], P.n[1]) } : null; G.guia = P = null; G.passando = 0; } } return;
  }
  if (G.mode !== 'jogo' || G.drive || G.emCasa()) return; const p = pl.p; let perto = null;
  for (const d of portas) {
    const dx = p.x - d.x, dz = p.z - d.z; if (dx > 5 || dx < -5 || dz > 5 || dz < -5) { if (trava === d) trava = null; continue; } if (Math.abs(p.y - d.y) > 1.5) continue;
    const s = Math.sin(d.ry), c = Math.cos(d.ry), f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (trava === d) { if (f > .9 || l > d.l + 1) trava = null; continue; } if (f > 0 && l < d.l + 1) perto = d;
    if (pl.st !== 'livre' || f > -.45 || f < -3 || l > d.l) continue; if (G.mission) { if (avisoT < 0) { avisoT = 5; G.sfx.ops(); G.ui.toast('Termine a aventura antes de entrar!', 'balao'); } continue; } d.entra(d); return;
  }
  if (perto && !G.mission && pl.st === 'livre' && G.marca('dica', 'porta')) G.ui.caption('A porta está aberta. É só entrar!');
}
