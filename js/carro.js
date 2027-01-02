// Carro de verdade: volante, acelerador, freio e ré. Aqui moram a física de quem dirige e os controles na tela.
import { U, SS, clamp, damp, rnd } from './ink.js';
import { G } from './state.js';
import { spawn, SH } from './fx.js';
const pl = G.pl, $ = s => document.querySelector(s), I = G.input;
// ac: arranque; eixo: distância entre as rodas; vira: quanto a roda vira; ad: quanto o pneu segura na curva; re: velocidade da ré
export const CARROS = {
  carro: { ac: 19, eixo: 2.5, vira: .62, ad: 37, re: 8 }, nariz: { ac: 20, eixo: 2.4, vira: .62, ad: 38, re: 8 }, buggy: { ac: 18, eixo: 2.2, vira: .66, ad: 36, re: 7.5 },
  kart: { ac: 21, eixo: 1.9, vira: .64, ad: 43, re: 7 }, moto: { ac: 23, eixo: 2, vira: .62, ad: 40, re: 3.5, moto: 1 },
};
export const dirigindo = () => pl.veh && pl.st === 'veiculo' && !G.drive ? CARROS[pl.veh.k] : null;
I.gas = I.freio = 0;
const gas = () => I.gas || I.y > .5 ? 1 : 0, freio = () => I.freio || I.y < -.5 ? 1 : 0; // I.y só vem das setas do teclado
export const pedal = () => pl.sp < -.2 ? freio() : gas();
let quer = 0; // tempo com o freio apertado e o carro parado: daí entra a ré
export const senta = () => { Object.assign(pl, { lat: 0, vol: 0, pe: 0, arf: 0, arfV: 0, rol: 0, rolV: 0, chega: 2.2, canta: 0 }); quer = 0; };

export function dirige(dt, V, C, solo, boost) {
  const pare = G.freeze > 0, g = pare ? 0 : gas(), f = pare ? 1 : freio(), x = pare ? 0 : clamp(I.x, -1, 1), fino = Math.sign(x) * Math.pow(Math.abs(x), 1.3); let s = pl.sp, l = pl.lat || 0; const antes = s;
  pl.vol = damp(pl.vol || 0, fino, Math.abs(fino) < Math.abs(pl.vol || 0) ? 13 : 9, dt); pl.pe = damp(pl.pe || 0, g, g ? 7 : 16, dt); pl.re = 0; const a = Math.abs(pl.vol), firme = pl.on ? Math.min(1, .25 + solo * .75) * (1 - .22 * U.uWet.value) : 0;
  pl.emb = !g || f || solo < .97 || pl.trava > .1 ? Math.max(0, (pl.emb || 0) - dt * 1.6) : Math.min(1, (pl.emb || 0) + dt / 5.5 * (a < .25 ? 1 : 0)); // reta comprida: o carro vai embalando
  const topo = V.v * (1 + .3 * pl.emb) * boost * solo * (1 - .26 * a * SS(9, 20, s)); // curva fechada come velocidade
  if (pl.on) {
    if (f && s > .3) { s = Math.max(0, s - (13 + 17 * firme) * dt); quer = 0; }
    else if (f) { quer += dt; if (quer > .14 && !pare) s = Math.max(-C.re * Math.min(1, solo + .1), s - 10 * dt); else if (s < 0) s = Math.min(0, s + 24 * dt); }
    else if (g && s < -.05) s = Math.min(0, s + 30 * dt); // a sobra da curva deixa um negativo de nada: sem essa folga o carro parado nunca saía
    else if (g && s < topo) s += C.ac * boost * pl.pe * firme * (1 - s / topo) * dt + .8 * dt;
    else { const k = (g ? 0 : 2.4) + .24 * Math.abs(s - (g ? topo : 0)) * (solo < .7 ? 3.2 : g ? 3 : 1); s = s > 0 ? Math.max(0, s - k * dt) : Math.min(0, s + k * 2 * dt); } // solto, o motor segura; no mato, o chão segura
    if (!f) quer = 0;
  }
  // volante: devagar vira fechado, depressa o pneu é que manda
  const v = Math.abs(s), w0 = v / C.eixo * Math.tan(C.vira), w = pl.on ? w0 / Math.sqrt(1 + (w0 * v / (C.ad * (.45 + .55 * firme))) ** 2) : pl.giroAr || 0; if (pl.on) pl.giroAr = w * .35;
  pl.giro = damp(pl.giro || 0, pl.trava > .25 && g && !f ? -pl.vol * 1.1 : -pl.vol * w * Math.sign(s || 1), 13, dt); /* de cara na parede, com o volante virado, o carro vai saindo de lado */ const d = pl.giro * dt; pl.yaw += d;
  { const c = Math.cos(d), n = Math.sin(d), s1 = s * c - l * n; if (Math.abs(s) < .05 && Math.abs(l) < .05) l = 0; l = (l * c + s * n) * (pl.on ? Math.exp(-(f && v > 8 ? .72 : 1) * (2.2 + 7 * firme) * dt) : 1); s = s1; } // a traseira escorrega um tiquinho e o pneu puxa de volta
  const q = Math.sin(pl.yaw), c = Math.cos(pl.yaw); pl.v.x = q * s - c * l; pl.v.z = c * s + q * l; pl.sp = s; pl.lat = l;
  // a carroceria: abaixa a frente na freada, levanta na arrancada e pende para fora na curva. Mola com peso
  const ac = pl.on ? clamp((s - antes) / Math.max(dt, .004), -32, 24) : 0, h = Math.min(dt, .033), tR = C.moto ? 0 : clamp(pl.giro * s, -26, 26) * .0022; pl.arfV += ((ac * .0013 - pl.arf) * 120 - pl.arfV * 11) * h; pl.arf += pl.arfV * h; pl.rolV += ((tR - pl.rol) * 95 - pl.rolV * 10) * h; pl.rol += pl.rolV * h;
  pl.bank = damp(pl.bank || 0, C.moto ? clamp(-pl.giro * s * .021, -.55, .55) : 0, 7, dt); const r = pl.veh.mesh.userData.roda; if (r) { r.uInc.value.set(pl.arf, pl.rol); r.uVira.value = -pl.vol * C.vira * .8; }
  // pneu cantando: fumacinha atrás
  const canta = pl.on && v > 8 ? clamp((Math.abs(l) - 2.6) / 2.4, 0, 1) + (f && s > 9 ? .7 : 0) : 0; pl.canta = damp(pl.canta || 0, Math.min(1, canta), 9, dt); if (pl.canta > .25 && solo > .8 && Math.random() < dt * 34 * pl.canta) { const k = Math.random() < .5 ? -.75 : .75; spawn(SH.fumaca, pl.p.x - q * 1.2 + c * k, pl.p.y + .12, pl.p.z - c * 1.2 - q * k, { vx: rnd(-.5, .5), vz: rnd(-.5, .5), vy: rnd(.4, 1), s: .2, gr: .5, g: -.6, l: .55, c: '#f4f1ff' }); }
  if (pl.trava > 1 && g && G.marca('dica', 're')) G.ui.caption('Bateu de frente? Segure o FREIO que o carro anda para trás!');
}
// encostou de lado ou de frente: o que empurrava para a parede some
export const raspa = f => { pl.lat = (pl.lat || 0) * (1 - Math.min(1, f)); };

// ---------- na tela ----------
let V_, P_, G_, F_, dedo = null, modo = '', visto = ''; const dedos = new Map();
const solta = () => { dedo = null; dedos.clear(); I.gas = I.freio = 0; V_ && V_.classList.remove('on'); G_ && (G_.classList.remove('ap'), F_.classList.remove('ap')); };
export const soltaVolante = () => { solta(); I.x = I.y = 0; };
// o dedo vale de dois jeitos: arrastar para o lado, ou girar pela beirada como num volante
export const pegaVolante = e => { if (!modo || dedo) return false; const r = V_.getBoundingClientRect(), R = 64; dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, a: 0, lado: clamp((e.clientX - r.left) / R, -1, 1), miolo: Math.hypot(e.clientX - r.left, e.clientY - r.top) < 30, t: performance.now(), m: 0 }; V_.classList.add('on'); return true; };
export function moveVolante(e) { if (!dedo || e.pointerId !== dedo.id) return false; const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y; dedo.x = e.clientX; dedo.y = e.clientY; dedo.m += Math.abs(dx) + Math.abs(dy); dedo.a = clamp(dedo.a + (dx + dy * dedo.lado * .8) / 60, -1, 1); dedo.fy = clamp((dedo.fy || 0) + dy, 0, 70); I.x = Math.abs(dedo.a) < .05 ? 0 : dedo.a; I.y = modo === 'pista' && dedo.fy > 48 && Math.abs(dedo.a) < .7 ? -1 : 0; return true; }
export function largaVolante(e) { if (!dedo || e.pointerId !== dedo.id) return false; const t = dedo; dedo = null; V_.classList.remove('on'); I.x = I.y = 0; if (t.miolo && t.m < 12 && performance.now() - t.t < 350 && G.mode === 'jogo') modo === 'carro' ? G.buzina() : G.sfx.bibi(); return true; }
export function ligaVolante() {
  V_ = $('#volante'); P_ = $('#pedais'); G_ = $('#pGas'); F_ = $('#pFreio'); const conta = () => { let g = 0, f = 0; for (const k of dedos.values()) k === 'g' ? g = 1 : f = 1; I.gas = g; I.freio = f; G_.classList.toggle('ap', !!g); F_.classList.toggle('ap', !!f); };
  const qual = e => { const a = G_.getBoundingClientRect(), b = F_.getBoundingClientRect(); return e.clientX > (a.left + b.right) / 2 ? 'g' : 'f'; }; // o dedo pode escorregar de um pedal para o outro
  P_.addEventListener('pointerdown', e => { e.preventDefault(); G.acordaSom && G.acordaSom(); try { P_.setPointerCapture(e.pointerId); } catch (x) { } dedos.set(e.pointerId, qual(e)); conta(); });
  P_.addEventListener('pointermove', e => { if (dedos.has(e.pointerId)) { dedos.set(e.pointerId, qual(e)); conta(); } }); const sai = e => { dedos.delete(e.pointerId); conta(); }; P_.addEventListener('pointerup', sai); P_.addEventListener('pointercancel', sai); P_.addEventListener('contextmenu', e => e.preventDefault());
}
export function desenhaVolante() {
  const C = dirigindo(), m = C ? 'carro' : document.body.classList.contains('corrida') ? 'pista' : ''; if (m !== modo) { soltaVolante(); modo = m; document.body.classList.toggle('dirige', m === 'carro'); document.body.classList.toggle('volante', !!m); if (m === 'carro' && G.marca('dica', 'volante')) setTimeout(() => { if (modo === 'carro') G.ui.caption(G.touchy ? 'Vire o volante com um dedo e segure ACELERAR com o outro. Para andar de ré, pare e segure o FREIO!' : 'Setas para os lados viram o volante. Para cima acelera, para baixo freia e dá ré!'); }, 900); } if (!m) return;
  if (m === 'carro' && G.mode !== 'jogo' && dedos.size) solta(); const moto = C && C.moto ? 1 : 0; V_.classList.toggle('guidao', !!moto); const ang = m === 'carro' ? (pl.vol || 0) : I.x; V_.style.setProperty('--a', (clamp(ang, -1, 1) * (moto ? 32 : 118)).toFixed(1) + 'deg');
  if (m === 'carro') { const k = pl.sp < -.3 || I.freio && pl.sp < .5 ? 're' : pl.sp > .5 ? 'freio' : 'pe'; if (k !== visto) { visto = k; F_.className = k === 're' ? 're' : ''; F_.classList.toggle('ap', !!I.freio); F_.lastElementChild.textContent = k === 're' ? 'Ré' : k === 'freio' ? 'Freio' : 'Freio e ré'; } }
}
