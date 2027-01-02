// As manobras do surfe: pontos, sequência, álbum de manobras e tudo o que aparece na tela enquanto se surfa.
import { clamp, pick } from './ink.js';
import { G, store } from './state.js';
import { pow } from './fx.js';
import { addFish } from './cats.js';
import { el, mk, $ } from './ui.js';
import { tamanho, querem } from './ondas.js';
const S = () => G.save, AZ = '#8fe3ff', AM = '#ffd447', RO = '#ff7bb0', VD = '#7cf0c0';
// [gritos, nome no álbum, pontos, cor]
export const TRUQUES = {
  cavada: [['CAVADA!', 'CURVONA!'], 'Cavada', 30, AZ], rasgada: [['RASGADA!', 'CHUÁ!'], 'Rasgada', 50, AZ], batida: [['BATIDA!', 'PÁ NO LÁBIO!'], 'Batida', 60, AZ], floater: [['FLOATER!'], 'Floater', 90, VD], aereo: [['AÉREO!', 'VOOU!'], 'Aéreo', 80, AM], giro1: [['360!'], '360', 150, AM], giro2: [['720!'], '720', 320, AM], giro3: [['1080!'], '1080', 600, RO], mortal: [['MORTAL!'], 'Mortal', 220, RO], mortal2: [['MORTAL DUPLO!'], 'Mortal duplo', 480, RO], parafuso: [['PARAFUSO!'], 'Parafuso', 420, RO], pega: [['PEGADA!'], 'Pegada na prancha', 70, VD], tubo: [['SAIU DO TUBO!'], 'Tubo', 140, AM], argola: [['NA ARGOLA!'], '', 120, AM],
  dedos: [['DEZ DEDOS!'], 'Dez dedos', 50, VD], ioga: [['MIAU-IOGA!'], 'Miau-ioga', 50, VD], costas: [['DE COSTAS!'], 'De costas', 60, VD], bananeira: [['BANANEIRA!'], 'Bananeira', 90, RO], danca: [['DANCINHA!'], 'Dancinha', 50, VD], soneca: [['SONEQUINHA!'], 'Sonequinha', 50, VD] };
export const ALBUM = Object.keys(TRUQUES).filter(k => TRUQUES[k][1]); const POSES = ['dedos', 'ioga', 'danca', 'costas', 'bananeira', 'soneca'];
export const recordes = () => S().surfR || (S().surfR = [0, 0, 0, 0]);
export class Placar {
  constructor(pr) { Object.assign(this, { pr, pts: 0, mult: 1, t: 0, ult: '', n: 0, melhor: 1, ip: Math.floor(Math.random() * 6), atual: '', cont: {}, tipos: new Set() }); }
  soma(v) { this.pts += Math.round(v * this.mult); }
  // repetir a mesma manobra vale metade; variar aumenta o multiplicador
  fez(id, extra = 0, grito) {
    const q = TRUQUES[id], igual = this.ult === id; if (id !== 'argola') { this.n++; this.tipos.add(id); } if (!igual && this.t > 0) this.mult = Math.min(5, this.mult + 1);  this.melhor = Math.max(this.melhor, this.mult); this.ult = id; this.t = 3.4; this.cont[id] = (this.cont[id] || 0) + 1; const v = Math.round((q[2] + extra) * (igual ? .5 : 1) / (1 + .18 * (this.cont[id] - 1)) / 5) * 5 * this.mult; /* a mesma manobra vai cansando o público */ this.pts += v;
    pow(`${grito || pick(q[0])} +${v}`, this.pr.p, { dy: 1.9, s: clamp(32 + v * .035, 34, 56), c: q[3] }); if (v >= 300) G.sfx.pega(); else if (v >= 120) G.sfx.peixe(); this.pisca = 1; if (q[1] && G.marca('manobra', id)) { addFish(5); G.ui.toast(`Nova: ${q[1]}! ${S().marcas.manobra.length} de ${ALBUM.length}`, 'onda'); } return v;
  }
  pouso(u) { const id = u.n && u.mo ? 'parafuso' : u.mo ? u.mo > 1 ? 'mortal2' : 'mortal' : u.n ? 'giro' + Math.min(3, u.n) : u.t > .7 ? 'aereo' : ''; if (!id) return 0; if (u.pega) { G.marca('manobra', 'pega'); this.tipos.add('pega'); } this.fez(id, (u.pega ? 70 : 0) + (id === 'parafuso' ? (u.n + u.mo - 2) * 130 : 0), u.pega ? `${pick(TRUQUES[id][0]).replace('!', '')} + PEGADA!` : ''); return 1; }
  novaPose() { return this.atual = POSES[this.ip++ % 6]; }
  pose(t) { this.fez(this.atual, Math.round(Math.min(2.4, t) * 45)); }
  tubo(t) { this.fez('tubo', Math.round(t * 90)); }
  segura() { this.t = Math.max(this.t, 2); }
  cai() { this.mult = 1; this.t = 0; this.ult = ''; }
  passo(dt, para) { if (this.t > 0 && !para && (this.t -= dt) <= 0) { this.mult = 1; this.ult = ''; } }
  dicas(E) { const s = E.s, d = (a, id, t) => { if (s > a && G.marca('dica', id)) G.ui.caption(t); }; d(5, 'surfA', 'Para baixo ganha velocidade, para cima sobe. Suba rápido e voe no alto da onda!'); d(62, 'surfB', 'No ar, toque em pular de novo para dar um mortal!'); d(104, 'surfC', 'Segure a patinha em cima da onda para fazer uma pose. Variar as manobras vale mais!'); }
}
// ---------- na tela ----------
let D = null, modo = '', ult = 0; const caixa = () => { if (!D || !D.isConnected) { D = el('div'); D.id = 'surf'; $('#hud').append(D); } return D; };
export function escondeMar() { document.body.classList.remove('surfando', 'remando'); modo = ''; if (D) { D.remove(); D = null; } }
export function mostraMar(TAM) { // remando: quatro tamanhos para escolher
  const d = caixa(), R = recordes(); modo = 'mar'; d.className = 'mar'; d.innerHTML = ''; document.body.classList.remove('surfando'); document.body.classList.add('remando'); d.append(el('p', '', 'Que onda você quer?')); const L = el('div', 'tam'); d.append(L);
  TAM.forEach((q, i) => { const preso = i === 3 && !(S().marcas.dif || []).includes('gigante'), b = mk('button', (preso ? 'preso ' : '') + (Math.abs(querem() - q.h) < .01 ? 'sel' : ''), '', () => { if (preso) { G.ui.caption('Surfe um Ondão primeiro. Depois a Gigante vem!'); return; } const ja = b.classList.contains('sel'); [...L.children].forEach(x => x.classList.remove('sel')); if (ja) { tamanho(null); return; } b.classList.add('sel'); tamanho(q.h); G.ui.caption(`${q.n} chegando! Fique no fundo, virado para qualquer lado.`); });
    b.innerHTML = `<svg viewBox="0 0 48 30"><path d="M2 28C${10 + i} 28 ${13 + i} ${24 - i * 5.4} ${25 + i} ${22 - i * 5.6}c9-1 13 5 11 10-2 4-8 3-8-1 0-3 3-4 5-3-2-4-9-3-9 3 0 4 3 5 7 5h12z"/></svg>`; b.append(el('b', '', q.n), el('small', '', preso ? 'trancada' : R[i] ? `${R[i].toLocaleString('pt-BR')} pts` : q.m)); b.setAttribute('aria-label', q.n); L.append(b); });
}
export function mostraVolta(E, tam) { // em cima da onda: pontos, multiplicador e quanto falta
  const p = E.pla; if (modo !== 'volta') { const d = caixa(); modo = 'volta'; d.className = 'volta' + (tam < 0 ? ' caju' : ''); d.innerHTML = '<b class="p">0</b><i class="m"></i><span class="b"><u></u></span>'; document.body.classList.remove('remando'); document.body.classList.add('surfando'); } if (G.t - ult < .07 && G.t >= ult) return; ult = G.t; const [a, b, c] = D.children, x = p.pts.toLocaleString('pt-BR'); if (a.textContent !== x) a.textContent = x; if (p.pisca) { p.pisca = 0; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on'); } const m = p.mult > 1 ? '×' + p.mult : ''; if (b.textContent !== m) { b.textContent = m; b.className = 'm' + (m ? ' on n' + p.mult : ''); } b.style.setProperty('--t', clamp(p.t / 3.4, 0, 1)); c.firstChild.style.width = clamp(E.feito * 100, 0, 100) + '%';
}
const META = [[500, 2200, 5500], [900, 3500, 8000], [1200, 4500, 9500], [1500, 5500, 11000]];
export function resultado(E, tam, inteira) {
  const p = E.pla, R = recordes(), novo = p.pts > R[tam], n = META[tam].filter(m => p.pts >= m).length, pe = Math.min(60, 4 + Math.round(p.pts / 260) + n * 6); R[tam] = Math.max(R[tam], p.pts); const lib = tam === 2 && (inteira || n) && G.marca('dif', 'gigante'); if (n > 2) G.marca('ondaOuro', tam); addFish(pe); store(); modo = 'fim'; const d = caixa(); d.className = 'fim'; d.innerHTML = '';
  d.append(el('i', '', ['Marolinha', 'Onda média', 'Ondão', 'Onda gigante'][tam]), el('span', 'es', '★★★'.slice(0, n) + '☆☆☆'.slice(n)), el('b', '', p.pts.toLocaleString('pt-BR') + ' pontos'), el('small', '', `${p.tipos.size} ${p.tipos.size === 1 ? 'tipo' : 'tipos'} de manobra · sequência ×${p.melhor} · +${pe} peixinhos`)); if (novo && inteira) d.append(el('em', '', 'Recorde seu!')); if (n) G.sfx.vence(); if (lib) setTimeout(() => G.ui.toast('Onda Gigante liberada!', 'onda'), 1200);
}
export function espuma() { const e = el('div', 'espuma'); $('#jogo').append(e); setTimeout(() => e.remove(), 700); }
