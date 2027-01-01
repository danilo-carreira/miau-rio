// Som da chuva, feito de gravações de verdade (chuva_som.js). Trechos sorteados se emendam sem parar, então nunca se ouve a mesma volta.
// Chuva real quase não muda de volume: o que muda é o estalo das gotas, de onde elas vêm e o que tem em cima da cabeça.
import { clamp, damp, rnd } from './ink.js';
import { raiz } from './audio.js';
import { G } from './state.js';
import { near, regionAt } from './world.js';
const pl = G.pl; let ac = null, som = null, pede = 0, falhas = 0, saida = null, abafo = null, L = null;
async function carrega() { pede = 1; try { const { SOM } = await import('./chuva_som.js'), o = {}; for (const k in SOM) { const s = atob(SOM[k]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); o[k] = await ac.decodeAudioData(u.buffer); } som = o; } catch (e) { falhas++; pede = 0; } }
// uma faixa: um trecho sai enquanto o outro entra, cada um de um ponto diferente da gravação
class Faixa {
  constructor(nome, pan, abafa) { this.n = nome; this.g = ac.createGain(); this.g.gain.value = 0; this.p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (this.p.pan) this.p.pan.value = pan; this.g.connect(this.p); this.p.connect(abafa ? abafo : saida); this.prox = 0; }
  toca(vol, r = .5) { const t = ac.currentTime; this.g.gain.setTargetAtTime(vol, t, r); if (vol < .002) { this.prox = Math.min(this.prox, t + .2); return; } while (this.prox < t + .7) this.emenda(Math.max(this.prox, t + .03)); }
  emenda(t) { const b = som[this.n], X = .55, d = rnd(1.9, 3.3), de = .08 + Math.random() * (b.duration - (d + X) * 1.08 - .2), s = ac.createBufferSource(), g = ac.createGain(), N = 24, sobe = new Float32Array(N), cai = new Float32Array(N); for (let i = 0; i < N; i++) { const a = i / (N - 1) * Math.PI / 2; sobe[i] = Math.sin(a); cai[i] = Math.cos(a); } s.buffer = b; s.playbackRate.value = rnd(.92, 1.08); g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(sobe, t, X); g.gain.setValueCurveAtTime(cai, t + d, X); s.connect(g); g.connect(this.g); s.start(t, Math.max(0, de)); s.stop(t + d + X + .02); this.prox = t + d; }
}
// tem telhado, marquise ou toldo em cima? quanto mais fundo, menos chuva chega (túnel)
let cobre = 0, olha = 0, tunel = 0; function emCima() { const p = pl.p; let c = 0; for (const s of near(p.x, p.z)) { if (s.copa || s.y0 === undefined || s.y0 < p.y + 1.5 || s.y0 > p.y + 9) continue; const dx = p.x - s.x, dz = p.z - s.z; if (s.r ? dx * dx + dz * dz < s.r * s.r : Math.abs(dx * s.c - dz * s.s) < s.hw && Math.abs(dx * s.s + dz * s.c) < s.hd) { c = 1; break; } } return c; }
let raj = 0, rajA = 0, rajT = 0, mar = 0, marA = 0, marT = 0;
export function chuva(dt, forca, onde) { // forca: 0 a 1 · onde: '' rua, 'dentro' de casa ou loja, 'mar' embaixo d'água
  const r = raiz(); if (!r || r.ac.state !== 'running') return; if (ac !== r.ac) { ac = r.ac; som = null; pede = 0; L = null; } if (forca < .02 && !L) return; if (!som) { if (!pede && falhas < 3) carrega(); return; }
  if (!L) { saida = ac.createGain(); saida.gain.value = .68; saida.connect(r.fx); abafo = ac.createBiquadFilter(); abafo.type = 'lowpass'; abafo.Q.value = 0; abafo.frequency.value = 16000; abafo.connect(saida); L = { e: new Faixa('rua', -.75, 1), d: new Faixa('rua', .75, 1), meio: new Faixa('meio', 0, 1), perto: new Faixa('perto', -.35, 1), poca: new Faixa('poca', .45, 1), teto: new Faixa('teto', -.1, 0), dentro: new Faixa('dentro', 0, 0) }; }
  if ((olha -= dt) < 0) { olha = .35; cobre = onde ? 0 : pl.st === 'carona' && pl.ride && /onibus|barca|bond|tre[mn]|metro/.test(pl.ride.id) ? 1 : emCima(); tunel = !onde && /^Túnel|^Salão/.test(regionAt(pl.p.x, pl.p.z)) ? 1 : 0; }
  // pequenas mudanças de força, como o vento faz: um ou dois decibéis, nada de onda do mar
  if ((rajT -= dt) < 0) { rajT = rnd(.5, 2.4); rajA = rnd(-1, 1); } raj = damp(raj, rajA, 2.4, dt); if ((marT -= dt) < 0) { marT = rnd(7, 18); marA = rnd(-1, 1); } mar = damp(mar, marA, .35, dt); const f = clamp(forca, 0, 1), v = 10 ** ((raj * 1.3 + mar * 2.2) / 20), fecha = tunel ? .10 : 1;
  const rua = onde === 'dentro' ? .16 : onde === 'mar' ? .5 : (cobre ? .5 : 1) * fecha, base = f ** 1.5 * .06 * v * rua; L.e.toca(base); L.d.toca(base * (1 - .1 * raj)); L.meio.toca(base * .8 * (1 + .15 * mar)); const g = onde ? 0 : f ** .7 * .2 * (cobre ? .3 : 1) * fecha; L.perto.toca(g * (.72 - mar * .28)); L.poca.toca(g * (.5 + mar * .3)); // as gotas de perto: é nelas que se reconhece a chuva
  L.teto.toca(cobre && !tunel ? f ** .8 * .16 * v : 0, .25); L.dentro.toca(onde === 'dentro' ? f ** .9 * .15 * v : 0, .4);
  abafo.frequency.setTargetAtTime(onde === 'mar' ? 480 : onde === 'dentro' ? 1400 : cobre || tunel ? 5200 : 16000, ac.currentTime, .3);
}
