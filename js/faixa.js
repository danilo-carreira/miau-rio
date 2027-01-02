// Gravações: abrir, tocar sem volta marcada (trechos sorteados que se emendam) e soltar uma vez só.
import { rnd } from './ink.js';
export async function abreSons(ac, SOM) { const o = {}; for (const k in SOM) { const s = atob(SOM[k]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); o[k] = await ac.decodeAudioData(u.buffer); } return o; }
export const lado = (ac, p) => { const n = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (n.pan) n.pan.value = p; return n; };
export class Faixa { // um trecho sai enquanto o outro entra, cada um de um ponto diferente da gravação
  constructor(ac, b, pan, sai, tom = [.92, 1.08]) { this.ac = ac; this.b = b; this.tom = tom; this.g = ac.createGain(); this.g.gain.value = 0; this.p = lado(ac, pan); this.g.connect(this.p); this.p.connect(sai); this.prox = 0; }
  toca(vol, r = .5) { const t = this.ac.currentTime; this.g.gain.setTargetAtTime(vol, t, r); if (vol < .002) { this.prox = Math.min(this.prox, t + .2); return; } while (this.prox < t + .7) this.emenda(Math.max(this.prox, t + .03)); }
  emenda(t) { const { ac, b, tom } = this, X = .55, d = rnd(1.9, 3.3), de = .08 + Math.random() * (b.duration - (d + X) * tom[1] - .2), s = ac.createBufferSource(), g = ac.createGain(), N = 24, sobe = new Float32Array(N), cai = new Float32Array(N); for (let i = 0; i < N; i++) { const a = i / (N - 1) * Math.PI / 2; sobe[i] = Math.sin(a); cai[i] = Math.cos(a); } s.buffer = b; s.playbackRate.value = rnd(...tom); g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(sobe, t, X); g.gain.setValueCurveAtTime(cai, t + d, X); s.connect(g); g.connect(this.g); s.start(t, Math.max(0, de)); s.stop(t + d + X + .02); this.prox = t + d; }
}
