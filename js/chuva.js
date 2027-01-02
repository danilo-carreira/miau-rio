// Som da chuva, feito de gravações de verdade (chuva_som.js). Trechos sorteados se emendam sem parar, então nunca se ouve a mesma volta.
// Chuva real quase não muda de volume: o que muda é o estalo das gotas, de onde elas vêm e o que tem em cima da cabeça.
import { clamp, damp, rnd } from './ink.js';
import { raiz } from './audio.js';
import { Faixa, abreSons } from './faixa.js';
import { G } from './state.js';
import { near, regionAt } from './world.js';
const pl = G.pl; let ac = null, som = null, pede = 0, falhas = 0, saida = null, abafo = null, L = null;
async function carrega() { pede = 1; try { som = await abreSons(ac, (await import('./chuva_som.js')).SOM); } catch (e) { falhas++; pede = 0; } }
// tem telhado, marquise ou toldo em cima? quanto mais fundo, menos chuva chega (túnel)
let cobre = 0, olha = 0, tunel = 0; function emCima() { const p = pl.p; let c = 0; for (const s of near(p.x, p.z)) { if (s.copa || s.y0 === undefined || s.y0 < p.y + 1.5 || s.y0 > p.y + 9) continue; const dx = p.x - s.x, dz = p.z - s.z; if (s.r ? dx * dx + dz * dz < s.r * s.r : Math.abs(dx * s.c - dz * s.s) < s.hw && Math.abs(dx * s.s + dz * s.c) < s.hd) { c = 1; break; } } return c; }
let raj = 0, rajA = 0, rajT = 0, mar = 0, marA = 0, marT = 0;
export function chuva(dt, forca, onde) { // forca: 0 a 1 · onde: '' rua, 'dentro' de casa ou loja, 'mar' embaixo d'água
  const r = raiz(); if (!r || r.ac.state !== 'running') return; if (ac !== r.ac) { ac = r.ac; som = null; pede = 0; L = null; } if (forca < .02 && !L) return; if (!som) { if (!pede && falhas < 3) carrega(); return; }
  if (!L) { saida = ac.createGain(); saida.gain.value = .68; saida.connect(r.fx); abafo = ac.createBiquadFilter(); abafo.type = 'lowpass'; abafo.Q.value = 0; abafo.frequency.value = 16000; abafo.connect(saida); L = { e: new Faixa(ac, som.rua, -.75, abafo), d: new Faixa(ac, som.rua, .75, abafo), meio: new Faixa(ac, som.meio, 0, abafo), perto: new Faixa(ac, som.perto, -.35, abafo), poca: new Faixa(ac, som.poca, .45, abafo), teto: new Faixa(ac, som.teto, -.1, saida), dentro: new Faixa(ac, som.dentro, 0, saida) }; }
  if ((olha -= dt) < 0) { olha = .35; cobre = onde ? 0 : pl.st === 'carona' && pl.ride && /onibus|barca|bond|tre[mn]|metro/.test(pl.ride.id) ? 1 : emCima(); tunel = !onde && /^Túnel|^Salão/.test(regionAt(pl.p.x, pl.p.z)) ? 1 : 0; }
  // pequenas mudanças de força, como o vento faz: um ou dois decibéis, nada de onda do mar
  if ((rajT -= dt) < 0) { rajT = rnd(.5, 2.4); rajA = rnd(-1, 1); } raj = damp(raj, rajA, 2.4, dt); if ((marT -= dt) < 0) { marT = rnd(7, 18); marA = rnd(-1, 1); } mar = damp(mar, marA, .35, dt); const f = clamp(forca, 0, 1), v = 10 ** ((raj * 1.3 + mar * 2.2) / 20), fecha = tunel ? .10 : 1;
  const rua = onde === 'dentro' ? .16 : onde === 'mar' ? .5 : (cobre ? .5 : 1) * fecha, base = f ** 1.5 * .06 * v * rua; L.e.toca(base); L.d.toca(base * (1 - .1 * raj)); L.meio.toca(base * .8 * (1 + .15 * mar)); const g = onde ? 0 : f ** .7 * .2 * (cobre ? .3 : 1) * fecha; L.perto.toca(g * (.72 - mar * .28)); L.poca.toca(g * (.5 + mar * .3)); // as gotas de perto: é nelas que se reconhece a chuva
  L.teto.toca(cobre && !tunel ? f ** .8 * .16 * v : 0, .25); L.dentro.toca(onde === 'dentro' ? f ** .9 * .15 * v : 0, .4);
  abafo.frequency.setTargetAtTime(onde === 'mar' ? 480 : onde === 'dentro' ? 1400 : cobre || tunel ? 5200 : 16000, ac.currentTime, .3);
}
