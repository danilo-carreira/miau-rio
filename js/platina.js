// Lista de conquistas: tudo que dá para completar, com recompensa em cada item e a platina no final.
import { G, store } from './state.js';
import { CATS, rioN } from './content.js';
import { GAMES, nivel } from './games.js';
import { VEH } from './chars.js';
import { REGIONS, NOVOS } from './world.js';
import { GIBIS, PROD, TIPOS } from './lojas.js';
import { MOVEIS, amigos } from './casa.js';
import { BICHOS } from './mar.js';
import { BAUS } from './ilha.js';
import { MORADORES } from './moradores.js';
import { addFish } from './cats.js';
import { confetti } from './fx.js';
import { pl } from './player.js';
import { open as folha, el, mk, ic } from './ui.js';
const s = () => G.save, m = k => (s().marcas[k] || []).length, dif = k => (s().marcas.dif || []).includes(k) ? 1 : 0, ct = k => s().cont[k] || 0, med = q => GAMES.filter(j => q ? s().medals[j.k] === q : s().medals[j.k]).length, casa = () => s().casa.tem.filter(k => k in MOVEIS).length;
export const LUGARES = [...REGIONS.map(r => r[0]), ...NOVOS, 'Praia das Ondas', 'Arcos do Bonde', 'Mar', 'Fossa do Gato', 'Ponte Rio-Niterói', 'Praia de Icaraí', 'Niterói'];
const nit = () => CATS.filter(c => c.nit && s().cats.includes(c.id)).length, lug = () => LUGARES.filter(l => s().vis.includes(l)).length, VT = Object.keys(VEH).length + 1;
// [grupo, texto, meta, quanto já tem, peixinhos]
const LISTA = [
  ['Gatinhos', 'Abrace o primeiro gatinho', 1, () => s().cats.length, 10], ['Gatinhos', 'Encontre 10 gatinhos', 10, rioN, 20], ['Gatinhos', 'Encontre 20 gatinhos', 20, rioN, 30], ['Gatinhos', 'Encontre os 30 gatinhos do Rio', 30, rioN, 80], ['Gatinhos', 'Encontre os 10 gatinhos de Niterói', 10, nit, 60], ['Gatinhos', 'Faça 25 amigos de rua', 25, () => s().friends, 25],
  ['Casa', 'Visite sua casa', 1, () => dif('casa'), 10], ['Casa', 'Cuide dos gatinhos 30 vezes', 30, () => ct('cuidar'), 25], ['Casa', 'Tenha um melhor amigo (5 corações)', 1, amigos, 25], ['Casa', 'Tenha 10 melhores amigos', 10, amigos, 80], ['Casa', 'Coloque asas num gatinho', 1, () => dif('asagato'), 20], ['Casa', 'Leve um gatinho para passear', 1, () => dif('passear'), 10], ['Casa', 'Tenha 6 móveis novos', 6, casa, 30], ['Casa', 'Tenha todos os móveis', Object.values(MOVEIS).filter(o => o.p !== 0).length, casa, 100], ['Casa', 'Dê uma festa com o globo', 1, () => dif('festa'), 15],
  ['Mar', 'Dê o primeiro mergulho', 1, () => dif('mergulho'), 10], ['Mar', 'Pilote o submarino', 1, () => dif('sub'), 15], ['Mar', 'Conheça 10 bichos do mar', 10, () => m('mar'), 30], ['Mar', `Conheça os ${BICHOS.length} bichos do mar`, BICHOS.length, () => m('mar'), 80], ['Mar', 'Descubra o segredo da fossa', 1, () => dif('atlantida'), 40],
  ['Ilha dos dinos', 'Pise na Ilha dos Dinossauros', 1, () => s().vis.includes('Ilha dos Dinossauros') ? 1 : 0, 20], ['Ilha dos dinos', 'Faça um dinossauro rugir', 1, () => dif('dino'), 10], ['Ilha dos dinos', 'Monte no tricerátopo', 1, () => (s().marcas.veic || []).includes('trice') ? 1 : 0, 20], ['Ilha dos dinos', 'Voe no pterodáctilo', 1, () => dif('ptero'), 20], ['Ilha dos dinos', `Abra os ${BAUS.length} baús do tesouro`, BAUS.length, () => m('tes'), 80],
  ['Brincadeiras', 'Ganhe medalha em 6 brincadeiras', 6, () => med(), 20], ['Brincadeiras', 'Jogue todas as brincadeiras', GAMES.length, () => med(), 50], ['Brincadeiras', 'Ganhe 6 medalhas de ouro', 6, () => med('ouro'), 40], ['Brincadeiras', 'Ganhe ouro em tudo', GAMES.length, () => med('ouro'), 120],
  ['Aventuras', 'Complete 5 aventuras', 5, () => s().miss, 20], ['Aventuras', 'Complete 30 aventuras', 30, () => s().miss, 50], ['Aventuras', 'Vença o Barão Atchim 3 vezes', 3, () => s().barao, 50], ['Aventuras', 'Viva 20 surpresas', 20, () => s().ev, 30], ['Aventuras', 'Abra 15 caixas que mexem', 15, () => ct('caixa'), 25],
  ['Passeios', 'Visite 10 lugares', 10, lug, 20], ['Passeios', 'Visite todos os lugares', LUGARES.length, lug, 70], ['Passeios', 'Dirija todos os veículos', VT, () => m('veic'), 50], ['Passeios', 'Ande de bonde, trem, bondinhos e barca', 5, () => (s().marcas.carona || []).filter(k => k !== 'metro' && k !== 'roda').length, 30], ['Passeios', 'Chegue a Niterói', 1, () => s().vis.includes('Niterói') || s().vis.includes('Praia de Icaraí') ? 1 : 0, 40], ['Passeios', 'Dê uma volta no carrossel de Natal', 1, () => dif('carrossel'), 15],
  ['Cidade', 'Entre em 5 lojas diferentes', 5, () => m('loja'), 20], ['Cidade', 'Conheça os 12 tipos de loja', 12, () => TIPOS.filter(t => (s().marcas.loja || []).includes(t.n)).length, 50], ['Cidade', 'Prove 8 sabores', 8, () => m('sabor'), 20], ['Cidade', 'Prove todos os sabores', Object.values(PROD).filter(p => p.f).length, () => m('sabor'), 80], ['Cidade', `Leia os ${GIBIS.length} gibis da banca`, GIBIS.length, () => m('gibi'), 30], ['Cidade', 'Assista ao filme do Cine Gatão', 1, () => dif('cine'), 15], ['Cidade', 'Ande de metrô', 1, () => (s().marcas.carona || []).includes('metro') ? 1 : 0, 10], ['Cidade', 'Dê uma volta na roda-gigante', 1, () => (s().marcas.carona || []).includes('roda') ? 1 : 0, 15], ['Cidade', 'Faça 5 gols no Miaucanã', 5, () => ct('gols'), 25],
  ['Turma', 'Faça amizade com 5 moradores', 5, () => m('morador'), 20], ['Turma', 'Faça amizade com 15 moradores', 15, () => m('morador'), 50], ['Turma', `Conheça os ${MORADORES.length} moradores`, MORADORES.length, () => m('morador'), 120], ['Passeios', 'Pouse o aviãozinho', 1, () => dif('pouso'), 20],
  ['Estilo', 'Tenha 10 roupas', 10, () => s().own.length, 20], ['Estilo', 'Tenha 25 roupas', 25, () => s().own.length, 60], ['Estilo', 'Pinte um quadro no MAC', 1, () => s().arte ? 1 : 0, 25], ['Estilo', 'Tire 15 fotos', 15, () => ct('foto'), 20], ['Estilo', 'Chegue ao nível 10', 10, () => nivel(s().xp).n, 30], ['Estilo', 'Chegue ao nível 20', 20, () => nivel(s().xp).n, 80],
];
export const feitos = () => LISTA.filter(c => c[3]() >= c[2]).length;
let t = 4; const fila = [];
export function updatePlatina(dt) {
  t -= dt; if (t > 0) return; t = 2.5; const P = s().plat; for (const c of LISTA) if (!P.includes(c[1]) && c[3]() >= c[2]) { P.push(c[1]); fila.push(c); store(); } if (!fila.length || G.mission && G.mission.busy) return; const c = fila.shift(); addFish(c[4]); G.sfx.pega(); G.ui.toast(`Conquista: ${c[1]}! +${c[4]}`, 'trofeu');
  if (P.length >= LISTA.length && !P.includes('PLATINA')) { P.push('PLATINA'); store(); setTimeout(() => { G.sfx.vence(); for (let i = 0; i < 12; i++) setTimeout(() => confetti(pl.p, 40), i * 350); G.brinde('orelha', 'platina', 'Jogo platinado'); G.ui.banner('PLATINOU!', '100% do gibi', 'Você fez absolutamente tudo. Lenda!'); }, 1500); }
}
G.ui.lista = () => {
  const n = feitos(), pc = Math.floor(n / LISTA.length * 100), L = el('div', 'rola'); let g = ''; for (const c of LISTA) { if (c[0] !== g) { g = c[0]; const h = el('h3', '', g), q = LISTA.filter(k => k[0] === g); h.append(el('small', '', ` ${q.filter(k => k[3]() >= k[2]).length}/${q.length}`)); L.append(h); } const v = Math.min(c[2], c[3]()), ok = v >= c[2], d = el('div', 'conq' + (ok ? ' ok' : '')); d.style.setProperty('--p', v / c[2] * 100 + '%'); const k = el('s'); if (ok) k.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 13l5 6L20 5" fill="none" stroke-width="5"/></svg>'; d.append(k, el('span', '', c[1])); if (ok) d.append(el('em', '', 'Feito!')); else { const e = el('em'); e.innerHTML = ic('peixe'); e.append('+' + c[4]); d.append(el('b', '', c[2] > 1 ? `${v}/${c[2]}` : ''), e); } L.append(d); }
  const b = el('div', 'platb'); b.style.setProperty('--p', pc + '%'); b.append(el('b', '', pc + '%'), el('span', '', pc === 100 ? 'Jogo platinado!' : `${n} de ${LISTA.length} conquistas`)); folha('grande', [el('h2', '', 'Platinar o gibi'), b, L]);
};
G.ui.diario = () => { // diário do mar
  const V = s().marcas.mar || [], g = el('div', 'album'), info = el('p', 'dica', V.length ? 'Toque num bicho para lembrar o segredo dele.' : 'Mergulhe e chegue perto dos bichos para eles entrarem aqui.'); BICHOS.forEach((e, i) => { const on = V.includes(e.id), b = mk('button', 'fig' + (on ? ' tem' : ''), '', () => { g.querySelectorAll('.sel').forEach(q => q.classList.remove('sel')); b.classList.add('sel'); const tx = on ? `${e.n}: ${e.f}` : ['Mora perto da praia.', 'Mora mais fundo: só de submarino.', 'Mora na fossa escura, lá embaixo de tudo.'][(e.k || e.s)[0][1] > -15 ? 0 : (e.k || e.s)[0][1] > -45 ? 1 : 2]; info.textContent = tx; G.falar(tx); }); const im = el('img'); im.alt = on ? e.n : 'Bicho misterioso'; b.append(im, el('span', '', on ? e.n : '?')); g.append(b); setTimeout(() => { if (b.isConnected) try { im.src = G.fotoBicho(e); } catch (x) { } }, 20 + i * 24); }); folha('grande', [el('h2', '', 'Diário do mar'), el('p', 'sub', `${V.length} de ${BICHOS.length} bichos`), info, g]);
};
