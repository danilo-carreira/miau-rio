// Carro de verdade: volante, acelerador, freio e ré. Aqui moram a física de quem dirige e os controles na tela.
import { U, SS, clamp, damp, lerp, rnd, pick } from './ink.js';
import { G } from './state.js';
import { spawn, SH } from './fx.js';
import { ESC } from './chars.js';
import { risca } from './marcas.js';
const pl = G.pl, $ = s => document.querySelector(s), I = G.input;
// ac: arranque; eixo: distância entre as rodas; vira: quanto a roda vira; ad: quanto o pneu segura na curva; re: velocidade da ré
export const CARROS = {
  carro: { ac: 19, eixo: 2.5, vira: .62, ad: 37, re: 8 }, nariz: { ac: 20, eixo: 2.4, vira: .62, ad: 38, re: 8 }, buggy: { ac: 18, eixo: 2.2, vira: .66, ad: 36, re: 7.5, mato: .16 },
  kart: { ac: 21, eixo: 1.9, vira: .64, ad: 43, re: 7 }, moto: { ac: 23, eixo: 2, vira: .62, ad: 40, re: 3.5, moto: 1 },
};
export const dirigindo = () => pl.veh && pl.st === 'veiculo' && !G.drive ? CARROS[pl.veh.k] : null;
I.gas = I.freio = 0;
const gas = () => I.gas || I.y > .5 ? 1 : 0, freio = () => I.freio || I.y < -.5 ? 1 : 0; // I.y só vem das setas do teclado
export const pedal = () => pl.sp < -.2 ? freio() : gas();
let quer = 0; // tempo com o freio apertado e o carro parado: daí entra a ré
export const senta = () => { Object.assign(pl, { lat: 0, vol: 0, pe: 0, fr: 0, trv: 0, pat: 0, mu: 1, treme: 0, arf: 0, arfV: 0, rol: 0, rolV: 0, chega: 2.2, sor: Math.random() < .5 ? -1 : 1 }); quer = 0; };
// quanto cada chão segura o pneu; molhado segura menos
const ADER = { asfalto: 1, piso: .96, pedra: .86, terra: .72, grama: .62, areia: .56 }, DURO = { asfalto: 1, piso: 1, pedra: 1 };
// o que o som e a tela precisam saber dos pneus: fr: pé no freio; trava: rodas paradas, arrastando; lado: escorregando de lado; pat: patinando na arrancada; parou: força do tranco ao parar
export const PNEU = { t: -9, v: 0, fr: 0, trava: 0, lado: 0, pat: 0, duro: 1, mol: 0, parou: 0 };

export function dirige(dt, V, C, solo, boost) {
  const pare = G.freeze > 0, g = pare ? 0 : gas(), f = pare ? 1 : freio(), x = pare ? 0 : clamp(I.x, -1, 1), fino = Math.sign(x) * Math.pow(Math.abs(x), 1.3), duro = DURO[pl.piso] ? 1 : 0, mol = U.uWet.value; let s = pl.sp, l = pl.lat || 0; const antes = s, v0 = Math.hypot(s, l);
  pl.vol = damp(pl.vol || 0, fino, Math.abs(fino) < Math.abs(pl.vol || 0) ? 13 : 9, dt); pl.pe = damp(pl.pe || 0, g, g ? 7 : 16, dt); pl.re = 0; const a = Math.abs(pl.vol), firme = pl.on ? Math.min(1, .25 + solo * .75) * (1 - .22 * mol) : 0;
  const mu = pl.mu = damp(pl.mu || 1, ((ADER[pl.piso] || .9) + (!duro && C.mato || 0)) * (1 - (duro ? .26 : .10) * mol), 7, dt), A = C.ad * 1.12 * mu; // A: tudo que os pneus aguentam, somando frear e virar
  pl.emb = !g || f || solo < .97 || pl.trava > .1 ? Math.max(0, (pl.emb || 0) - dt * 1.6) : Math.min(1, (pl.emb || 0) + dt / 5.5 * (a < .25 ? 1 : 0)); // reta comprida: o carro vai embalando
  const topo = V.v * (1 + .3 * pl.emb) * boost * solo * (1 - .26 * a * SS(9, 20, s)); // curva fechada come velocidade
  const n = Math.max(1, Math.ceil(dt / .017)), h = dt / n; let Ax = 0; // passinhos curtos: o carro se comporta igual em celular rápido e lento
  for (let k = 0; k < n; k++) {
    let v = Math.hypot(s, l); Ax = 0; pl.fr = clamp((pl.fr || 0) + (f ? h / .15 : -h / .07), 0, 1); const Fb = pl.fr * C.ad * 1.09, lim = A * .70, arrasta = f && pl.on && (s > .3 || pl.trv > .1 && v > .8);
    // pé fundo com o carro rápido: a roda trava e o pneu arrasta. Travada, ela segura menos, não vira o carro, e só solta quando ele quase para ou o pé sai do freio
    const t = arrasta ? clamp((Fb - lim) / (A * .12), 0, 1) * (pl.trv > .5 ? SS(.6, 2.2, v) : SS(7, 13, v)) : 0; pl.trv = clamp(pl.trv + clamp(t - pl.trv, -h / .10, h / .05), 0, 1);
    if (pl.on) {
      if (arrasta) { Ax = lerp(Math.min(Fb, lim), A * .52 + (pl.piso === 'areia' ? 6 : duro ? 0 : 2.5), pl.trv); s = Math.max(0, s - Ax * lerp(1, s / Math.max(v, .5), pl.trv) * h); quer = 0; }
      else if (f) { quer += h; if (quer > .14 && !pare) { s = Math.max(-C.re * Math.min(1, solo + .1), s - 10 * h); pl.fr = Math.min(pl.fr, .2); } else if (s < 0) s = Math.min(0, s + 24 * h); }
      else if (g && s < -.05) s = Math.min(0, s + 30 * h); // a sobra da curva deixa um negativo de nada: sem essa folga o carro parado nunca saía
      else if (g && s < topo) { Ax = C.ac * boost * pl.pe * firme * (1 - s / topo); s += (Ax + .8) * h; Ax = Math.min(Ax, A * .6); }
      else { const q = (g ? 0 : 2.4) + .24 * Math.abs(s - (g ? topo : 0)) * (solo < .7 ? 3.2 : g ? 3 : 1); s = s > 0 ? Math.max(0, s - q * h) : Math.min(0, s + q * 2 * h); } // solto, o motor segura; no mato, o chão segura
      if (!f) quer = 0;
      // de lado, o pneu só segura com o que sobrou da freada ou da arrancada
      const Ay = A * Math.sqrt(Math.max(.08, 1 - (Ax / A) ** 2)), sg = lerp(clamp(l * (2.4 + 7 * mu), -Ay, Ay), Ax * l / Math.max(v, .5), pl.trv * .92) * h; l = Math.abs(sg) >= Math.abs(l) ? 0 : l - sg; if (f && quer === 0 && Math.hypot(s, l) < .5) s = l = 0; if (Math.abs(s) < .05 && Math.abs(l) < .05) l = 0;
    }
    // volante: devagar vira fechado, depressa o pneu é que manda
    v = Math.abs(s); const w0 = v / C.eixo * Math.tan(C.vira), w = pl.on ? w0 / Math.sqrt(1 + (w0 * v / (C.ad * mu)) ** 2) : pl.giroAr || 0; if (pl.on) pl.giroAr = w * .35;
    const be = Math.atan2(l, Math.max(v, .5)), vt = Math.hypot(s, l); let gi = pl.trava > .25 && g && !f ? -pl.vol * 1.1 : -pl.vol * w * Math.sign(s || 1); // de cara na parede, com o volante virado, o carro vai saindo de lado
    if (pl.on) { gi -= clamp(be, -.9, .9) * 2.2 * SS(.2, .5, Math.abs(be)) * SS(3, 10, vt) * (1 - pl.trv); // soltou o freio: o carro se endireita sozinho
      if (pl.trv > .01) { let r = -pl.vol * 1.75 * SS(4, 12, vt) + pl.sor * .10 * SS(12, 24, vt); if (r * be > 0) r *= 1 - SS(.85, 1.4, Math.abs(be)); gi = lerp(gi, r, pl.trv); } } // freou virando: a traseira sai e o carro atravessa, mas não roda como pião
    pl.giro = damp(pl.giro || 0, gi, lerp(13, 5, pl.trv), h); const d = pl.giro * h; pl.yaw += d; const c = Math.cos(d), m = Math.sin(d), s1 = s * c - l * m; l = l * c + s * m; s = s1;
  }
  const q = Math.sin(pl.yaw), c = Math.cos(pl.yaw), v = Math.hypot(s, l); pl.v.x = q * s - c * l; pl.v.z = c * s + q * l; pl.sp = s; pl.lat = l; if (v < .05) pl.sor = Math.random() < .5 ? -1 : 1;
  // a carroceria: abaixa a frente na freada, levanta na arrancada e pende para fora na curva. Mola com peso
  const ac = pl.on ? clamp((s - antes) / Math.max(dt, .004), -32, 24) : 0, h1 = Math.min(dt, .033), tR = C.moto ? 0 : clamp(pl.giro * s * (1 - pl.trv) + l * 3 * pl.trv, -26, 26) * .0022; pl.arfV += ((ac * .0013 - pl.arf) * 120 - pl.arfV * 11) * h1; pl.arf += pl.arfV * h1; pl.rolV += ((tR - pl.rol) * 95 - pl.rolV * 10) * h1; pl.rol += pl.rolV * h1;
  pl.bank = damp(pl.bank || 0, C.moto ? clamp(-pl.giro * s * .021 - l * .03, -.55, .55) : 0, 7, dt); pl.pat = damp(pl.pat || 0, g && !f && pl.on && s > -.1 && s < 6.5 ? pl.pe * (1 - s / 6.5) * (duro ? .55 : 1) * (1 + .4 * mol) : 0, 14, dt);
  const M = pl.veh.mesh.userData, r = M.roda; if (r) { r.uInc.value.set(pl.arf, pl.rol); r.uVira.value = -pl.vol * C.vira * .8; M.preso = pl.trv > .3 ? pl.trv : 0; if (pl.pat > .05) r.uSwing.value += pl.pat * 13 * dt; } pl.treme = pl.trv * Math.sin(G.t * 74) * .010;
  pneus(dt, { x: pl.p.x, y: pl.p.y, z: pl.p.z, yaw: pl.yaw, rodas: M.rodas || [], v, fr: pl.on ? pl.fr : 0, trava: pl.on ? pl.trv : 0, lado: pl.on ? clamp((Math.abs(l) - 2.7) / 4.5, 0, 1) : 0, pat: pl.pat, piso: pl.piso }); if (v0 > .8 && v < .1 && f) PNEU.parou = v0 / Math.max(dt, .016); if (pl.trv > .5 && v > 14) G.cam.shake = Math.max(G.cam.shake || 0, .09);
  if (pl.trava > 1 && g && G.marca('dica', 're')) G.ui.caption('Bateu de frente? Segure o FREIO que o carro anda para trás!');
}
// fumaça, terra, água e marca no chão, do tamanho do escorregão. Vale para quem passeia e para a corrida de kart
const COR = { terra: ['#d9a86a', '#c98f58'], areia: ['#f0d79a', '#e6c884'], grama: ['#8a6a42', '#5fbf4d', '#8ad468'] };
export function pneus(dt, o) {
  const duro = DURO[o.piso] ? 1 : 0, mol = U.uWet.value, k = Math.max(o.trava * SS(1, 5, o.v), o.lado, o.pat * .6), q = Math.sin(o.yaw), c = Math.cos(o.yaw); Object.assign(PNEU, { t: G.t, v: o.v, fr: o.fr, trava: o.trava, lado: o.lado, pat: o.pat, duro, mol });
  const R = o.rodas, tras = R.filter(r => r[1] < .05); risca(R, r => o.trava > .35 && o.v > 1.2 ? 1 : r[1] < .05 ? o.lado > .12 ? .35 + .65 * o.lado : o.pat > .3 && o.v > .6 ? .5 : 0 : o.lado > .5 ? .5 : 0, o, duro, mol); if (k < .16) return;
  const L = o.trava > .35 ? R : tras; if (!L.length || Math.random() > dt * (10 + 30 * k * SS(2, 16, o.v)) * (o.pat > .3 && o.v < 6 ? 1.6 : 1)) return; const w = L[Math.floor(Math.random() * L.length)], E = o.esc || ESC, X = o.x + (c * w[0] + q * w[1]) * E, Z = o.z + (-q * w[0] + c * w[1]) * E, y = o.y + .12;
  if (!duro) spawn(o.piso === 'grama' && Math.random() < .5 ? SH.folha : SH.fumaca, X, y, Z, { vx: rnd(-2, 2), vz: rnd(-2, 2), vy: rnd(1.6, 4.4), g: 8, fl: o.piso === 'grama' ? 1 : 0, s: rnd(.18, .34), l: .8, c: pick(COR[o.piso] || COR.terra) });
  else if (mol > .35) spawn(SH.gota, X, y, Z, { vx: rnd(-3, 3), vz: rnd(-3, 3), vy: rnd(1.5, 4), g: 13, s: rnd(.12, .22), l: .5, c: pick(['#d9f6ff', '#ffffff']) });
  else spawn(SH.fumaca, X, y, Z, { vx: rnd(-.6, .6), vz: rnd(-.6, .6), vy: rnd(.4, 1.1), s: .13 + .10 * k, gr: .30 + .26 * k, g: -.6, l: .42 + .30 * k, c: pick(['#f4f1ff', '#e2deee']) });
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
