// Som todo sintetizado: música brasileira de bolso, miados, trovão, mar e chuva.
import { G } from './state.js';
import { clamp, rnd, pick } from './ink.js';
let ac, master, mus, fx, noiseBuf, seaG, rainG, step = 0, next = 0, mel = 4; export const snd = { mood: 'dia', on: false };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
export function initAudio() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch (e) { return; }
  master = ac.createGain(); master.gain.value = .85; const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); mus.gain.value = G.save.mus ? .34 : 0; mus.connect(master); fx = ac.createGain(); fx.gain.value = .8; fx.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(master); s.start(); return g; };
  seaG = loop('lowpass', 480, .4); rainG = loop('highpass', 2600, .3); snd.on = true; next = ac.currentTime + .1; setInterval(tick, 60);
}
export function setMusic(on) { G.save.mus = on ? 1 : 0; if (mus) mus.gain.linearRampToValueAtTime(on ? .34 : 0, ac.currentTime + .3); }
export function hush(on) { if (ac) master.gain.linearRampToValueAtTime(on ? .0 : .85, ac.currentTime + .2); }
function tone(f0, f1, t, len, type = 'sine', g = .2, out = fx, at = .008) { if (!ac) return; const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + at); v.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len + .03); }
function noise(t, len, f, q, g, type = 'bandpass', out = fx, f1) { if (!ac) return; const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + len); b.Q.value = q; const v = ac.createGain(); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(v); v.connect(out); s.start(t, Math.random()); s.stop(t + len + .03); }
const now = () => ac ? ac.currentTime : 0;
export const sfx = {
  miau(p = 1, g = .22) { if (!ac) return; const t = now(), L = rnd(.42, .62), o = ac.createOscillator(), b = ac.createBiquadFilter(), v = ac.createGain(); o.type = 'sawtooth'; const f = 430 * p; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.65, t + L * .3); o.frequency.linearRampToValueAtTime(f * .95, t + L); b.type = 'bandpass'; b.Q.value = 3.2; b.frequency.setValueAtTime(700 * p, t); b.frequency.linearRampToValueAtTime(2100 * p, t + L * .35); b.frequency.linearRampToValueAtTime(650 * p, t + L); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * 2.2, t + .07); v.gain.linearRampToValueAtTime(0, t + L); o.connect(b); b.connect(v); v.connect(fx); o.start(t); o.stop(t + L + .05); },
  pulo() { tone(300, 640, now(), .18, 'triangle', .2); }, asa() { noise(now(), .22, 900, 1, .22, 'bandpass', fx, 2200); }, boing() { const t = now(); tone(180, 760, t, .32, 'sine', .32); tone(240, 900, t + .05, .3, 'triangle', .12); },
  peixe() { const t = now(); tone(988, 988, t, .08, 'square', .05); tone(1319, 1319, t + .06, .2, 'square', .05); }, pega() { const t = now();[523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, t + i * .07, .26, 'triangle', .2)); }, vence() { const t = now();[523, 523, 659, 784, 1047, 784, 1047].forEach((f, i) => { tone(f, f, t + i * .11, .3, 'square', .07); tone(f / 2, f / 2, t + i * .11, .3, 'triangle', .16); }); },
  passo() { noise(now(), .05, 420, 1.2, .09, 'lowpass'); }, splash() { noise(now(), .45, 1400, .7, .3, 'bandpass', fx, 420); }, puf() { noise(now(), .2, 700, .8, .22, 'lowpass'); }, clique() { tone(700, 900, now(), .06, 'triangle', .14); }, vira() { noise(now(), .22, 2600, .8, .16, 'bandpass', fx, 700); }, foto() { const t = now(); noise(t, .05, 3500, 1, .3); noise(t + .09, .06, 2400, 1, .3); },
  bibi() { const t = now(); for (const k of [0, .17]) { tone(392, 392, t + k, .12, 'square', .07); tone(494, 494, t + k, .12, 'square', .07); } }, trovao() { const t = now(); noise(t, 2.2, 260, .5, .75, 'lowpass', fx, 60); noise(t + .15, 1.4, 160, .5, .5, 'lowpass', fx, 50); }, bolha() { tone(500, 1500, now(), .1, 'sine', .2); }, atchim() { const t = now(); tone(300, 520, t, .35, 'sawtooth', .07); noise(t + .4, .4, 1800, .6, .5, 'bandpass', fx, 500); }, ops() { tone(330, 190, now(), .28, 'triangle', .18); }, alien() { const t = now(); for (let i = 0; i < 6; i++) tone(500 + (i % 2) * 260, 420 + (i % 2) * 300, t + i * .1, .12, 'sine', .11); }, fogo() { const t = now(); tone(400, 1500, t, .45, 'sine', .05); noise(t + .45, .6, 900, .5, .35, 'lowpass', fx, 200); }, ronron() { for (let i = 0; i < 8; i++) noise(now() + i * .07, .05, 130, 2, .3, 'lowpass'); }, surdo() { tone(120, 62, now(), .28, 'sine', .4); }, apito() { const t = now(); tone(2100, 2160, t, .14, 'square', .05); tone(2100, 2160, t + .19, .3, 'square', .05); },
};
G.sfx = sfx;
export const tocar = n => { if (ac) { const f = 440 * 2 ** ((n - 69) / 12); tone(f, f, now(), .7, 'triangle', .26); tone(f * 2, f * 2, now(), .4, 'sine', .08); } };
const PROG = { casa: [[48, [64, 67, 71, 76]], [53, [65, 69, 72, 76]], [50, [62, 65, 69, 72]], [55, [62, 65, 71, 74]]], mar: [[50, [62, 69, 73, 78]], [55, [62, 66, 71, 78]], [47, [62, 66, 69, 74]], [52, [59, 64, 67, 74]]], dia: [[50, [65, 69, 72, 76]], [55, [65, 69, 71, 76]], [48, [64, 67, 71, 74]], [57, [61, 67, 70, 76]]], noite: [[53, [64, 67, 69, 72]], [52, [62, 67, 71, 74]], [50, [60, 65, 69, 72]], [55, [62, 65, 69, 71]]], festa: [[57, [64, 69, 72]], [50, [62, 65, 69]], [52, [62, 68, 71]], [57, [64, 69, 72]]], acao: [[52, [59, 64, 67]], [48, [60, 64, 67]], [50, [62, 66, 69]], [47, [59, 63, 66, 69]]] };
const SC = { dia: [72, 74, 76, 79, 81, 84, 86, 88], noite: [72, 74, 76, 79, 81, 84, 86, 88], festa: [69, 72, 74, 76, 79, 81, 84, 88], acao: [71, 74, 76, 79, 81, 83, 86, 88] };
const GT = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0], BPM = { dia: 118, noite: 92, festa: 132, acao: 140, casa: 88, mar: 76 };
let motif = [];
function tick() {
  if (!ac || ac.state !== 'running') return; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
  while (next < ac.currentTime + .18) {
    const m = snd.mood, s16 = 60 / BPM[m] / 4, i = step % 16, bar = Math.floor(step / 16) % 4, [b, ch] = PROG[m][bar], t = next;
    if (i % 8 === 0) tone(mtof(b - 12 + (i ? 7 : 0)), mtof(b - 12 + (i ? 7 : 0)), t, s16 * 5, 'triangle', .34, mus); if (i === 6 || i === 14) tone(mtof(b - 5), mtof(b - 5), t, s16 * 2, 'triangle', .22, mus);
    if (GT[i]) ch.forEach((n, k) => tone(mtof(n), mtof(n), t + k * .007, s16 * 2.6, 'triangle', .085, mus, .004));
    if (m !== 'noite') noise(t, .035, 7500, 1, i % 4 === 2 ? .11 : .05, 'highpass', mus); else if (i % 4 === 2) noise(t, .04, 6500, 1, .05, 'highpass', mus);
    if (m === 'festa' || m === 'acao') { if (i % 8 === 4) tone(110, 58, t, .3, 'sine', .55, mus); if (i % 8 === 0) tone(90, 52, t, .16, 'sine', .3, mus); if ([0, 3, 6, 8, 10, 13].includes(i)) noise(t, .04, 3100, 6, .3, 'bandpass', mus); } else if (i === 4 || i === 12) noise(t, .03, 2300, 5, .15, 'bandpass', mus);
    if (step % 64 === 0) { motif = []; for (let k = 0; k < 16; k++) motif.push(Math.random() < (m === 'noite' ? .28 : .42) ? pick([-2, -1, -1, 0, 1, 1, 2]) : null); }
    if (Math.floor(step / 64) % 2 === 0 || m === 'acao') { const q = motif[i]; if (q !== null && q !== undefined && !(bar === 3 && i > 9)) { mel = clamp(mel + q, 0, 7); const f = mtof((SC[m] || SC.noite)[mel]); tone(f, f, t, s16 * 3, 'sine', .13, mus, .02); tone(f * 2, f * 2, t, s16 * 1.6, 'sine', .025, mus, .02); } }
    step++; next += s16;
  }
}
let bird = 3;
export function ambient(dt, seaD, rain, night) { if (!ac) return; const t = ac.currentTime; seaG.gain.setTargetAtTime(clamp(1 - seaD / 75, 0, 1) * (.075 + .035 * Math.sin(G.t * .7)), t, .3); rainG.gain.setTargetAtTime(rain * .11, t, .4); bird -= dt; if (bird < 0) { bird = rnd(1.5, 6); if (night > .6) { for (let i = 0; i < 4; i++) tone(4300, 4300, t + i * .06, .035, 'sine', .018); } else if (rain < .2) { const f = rnd(2100, 3300); for (let i = 0; i < 3; i++) tone(f, f * rnd(1.1, 1.4), t + i * .12, .09, 'sine', .022); } } }
// leitura em voz alta (opcional)
let tts = null; export async function initVoice() { try { if (window.claude && window.claude.use) tts = await window.claude.use('tts'); } catch (e) { } }
export function say(txt) { if (!G.save.voz || !txt) return; if (tts) { tts.speak(txt, { language: 'pt-BR' }).catch(() => { }); return; } try { const s = window.speechSynthesis; if (!s) return; s.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; const v = s.getVoices().find(v => /pt[-_]BR/i.test(v.lang)); if (v) u.voice = v; u.pitch = 1.15; u.rate = 1.02; s.speak(u); } catch (e) { } }
