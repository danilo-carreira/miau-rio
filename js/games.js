// Brincadeiras: surfe, avião, trilha com asa-delta e minigames. Todas dão medalha, e o ouro dá uma roupa.
import { T, U, Geo, inkMats, clamp, lerp, damp, SS, rnd, pick, GLSL_FIN } from './ink.js';
import { H, ground, push, waterAt, SPOT, TRILHA, CITY, MAPA, fora, borda } from './world.js';
import { daPouso, pousoAuto, chegouPouso, VAGA_C } from './castelo.js';
import { G, store } from './state.js';
import { M, near, gy, part, kill, setTarget, endMission, quitMission, npcs, talk } from './play.js';
import { pl, avisa, setPos, setFace, dismount } from './player.js';
import { spawn, burst, pow, confetti, SH, CONF } from './fx.js';
import { offer, power } from './life.js';
import { addFish } from './cats.js';
import { snd } from './audio.js';
import { catPic, facePic, heroPic } from './snap.js';
import { open as folha, el, mk, ic, $ } from './ui.js';
import { COATS, LOOK, ESC } from './chars.js';
import { CATS, catById } from './content.js';
const sfx = G.sfx;
// k: brincadeira · h: quem comanda · i: ícone · g: prêmio de ouro
export const GAMES = [
  { k: 'surfe', h: 'caju', n: 'Surfe', d: 'Pegue estrelas e voe na onda', i: 'onda', g: ['casaco', 'onda'] },
  { k: 'argolas', h: 'leo', n: 'Avião: argolas', d: 'Passe pelas argolas do céu', i: 'aviao', g: ['orelha', 'piloto'] },
  { k: 'presentes', h: 'leo', n: 'Avião: presentes', d: 'Solte presentes nos alvos', i: 'presente', g: ['mochila', 'foguete'] },
  { k: 'trilha', h: 'mirela', n: 'Trilha e asa-delta', d: 'Suba a pedra, voe e pouse no alvo', i: 'montanha', g: ['mochila', 'borboleta'] },
  { k: 'batata', h: 'batatao', n: 'Batalha da Batata', d: 'Quem come mais batata frita?', i: 'batata', g: ['orelha', 'batata'] },
  { k: 'sorvete', h: 'gelato', n: 'Torre de Sorvete', d: 'Empilhe dez bolas', i: 'picole', g: ['orelha', 'sorvete'] },
  { k: 'pesca', h: 'anzol', n: 'Pesca Maluca', d: 'Fisgue peixes e fuja da bota', i: 'anzol', g: ['orelha', 'pescador'] },
  { k: 'memoria', h: 'lena', n: 'Memória Felina', d: 'Ache os pares de gatinhos', i: 'cartas', g: ['casaco', 'arcoiris'] },
  { k: 'caixas', h: 'abra', n: 'Caixa Mágica', d: 'Onde está o gatinho?', i: 'caixa', g: ['orelha', 'mago'] },
  { k: 'basquete', h: 'duda', n: 'Cesta!', d: 'Acerte a bola na cesta', i: 'bola', g: ['casaco', 'basquete'] },
  { k: 'penalti', h: 'kiko', n: 'Pênalti', d: 'Faça gol no gato goleiro', i: 'bola', g: ['casaco', 'craque'] },
  { k: 'danca', h: 'cuica', n: 'Roda de Samba', d: 'Dance no ritmo', i: 'nota', g: ['orelha', 'carnaval'] },
  { k: 'corrida', h: 'gigi', n: 'Corrida de Patinete', d: 'Voe pelas argolas da rua', i: 'roda', g: ['casaco', 'corredor'] },
  { k: 'perolas', h: 'marina', n: 'Caça às pérolas', d: 'Mergulhe e ache dez pérolas', i: 'mergulho', g: ['orelha', 'coral'] },
  { k: 'ovos', h: 'rex', n: 'Ovos fujões', d: 'Salve os ovos de dinossauro', i: 'ovo', g: ['casaco', 'jurassico'] },
  { k: 'jetski', h: 'guga', n: 'Jet-ski', d: 'Corra pelas argolas da baía', i: 'onda', g: ['casaco', 'neon'] },
  { k: 'frescobol', h: 'fresca', n: 'Frescobol', d: 'Vinte batidas sem cair', i: 'bola', g: ['casaco', 'praia'] },
  { k: 'natal', h: 'noel', n: 'Estrelas de Natal', d: 'Ajude o Papai Noel', i: 'estrela', g: ['orelha', 'noel'] },
  { k: 'lagoa', h: 'jaci', n: 'Faxina na Lagoa', d: 'Recolha o lixo montando no Jajá', i: 'onda', g: ['orelha', 'jacare'] },
  { k: 'pipas', h: 'tico', n: 'Festival de Pipas', d: 'Junte estrelas com a rabiola', i: 'estrela', g: ['casaco', 'pipa'] },
  { k: 'charme', h: 'zizi', n: 'Baile do Viaduto', d: 'Faça o passinho em grupo', i: 'nota', g: ['casaco', 'baile'] },
  { k: 'kart', h: 'zuca', n: 'Corrida de Kart', d: 'Escolha um kart com poder e corra', i: 'roda', g: ['casaco', 'piloto'] },
  { k: 'rolima', h: 'bia', n: 'Corrida de Rolimã', d: 'Desça a Avenida Niemiau no carrinho', i: 'roda', g: ['casaco', 'rolima'] },
  { k: 'canhao', h: 'soneca', n: 'Canhão do Circo', d: 'Voe do canhão até o alvo', i: 'estrela', g: ['orelha', 'circo'] },
  { k: 'doces', h: 'confeito', n: 'Chuva de Doces', d: 'Pegue os doces que caem do céu', i: 'doce', g: ['orelha', 'cupcake'], rn: 1 },
  { k: 'dragao', h: 'brasa', n: 'Voo do Dragão', d: 'Voe na Faísca pelas argolas', i: 'dragao', g: ['casaco', 'escama'], rn: 1 },
  { k: 'fadas', h: 'lumi', n: 'Esconde-esconde das Fadas', d: 'Ache as seis fadinhas', i: 'estrela', g: ['orelha', 'chifre'], rn: 1 },
  { k: 'nenufar', h: 'coaxo', n: 'Lago Cantor', d: 'Repita a música das flores', i: 'nota', g: ['casaco', 'magia'], rn: 1 },
  { k: 'arte', h: 'clara', n: 'Ateliê do MAC', d: 'Pinte um quadro para sua casa', i: 'pincel', g: ['casaco', 'artista'] },
];
G.jogo = k => GAMES.find(j => j.k === k) || { n: { sons: 'termine o Livro 2 da história', l2R: 'traga o batuque de volta na Rocinha', l2N: 'traga o apito do trem de volta na Zona Norte', l2C: 'desvende o Bonde Fantasma nos Arcos', l2O: 'traga o chuá de volta na Barra', l2F: 'ensine a canção na floresta', l2I: 'ache a buzina da barca em Niterói', murais: 'ache os 5 murais da Rocinha', baus: 'abra todos os baús', platina: 'platine o jogo', historia: 'termine a história', trufas: 'ache as 12 trufas do Roncador', bruxa: 'quebre os cinco selos da casa da Bruxa' }[k] || k };

// ---------- recompensa em tudo ----------
export function nivel(xp) { let n = 1, c = 60; while (xp >= c) { xp -= c; n++; c += 40; } return { n, p: xp / c }; }
const FEZ = { // texto do desafio, meta, peixinhos, nome da primeira vez
  gato: ['Abrace 3 gatinhos', 3, 20, 'abraço em gatinho'], mola: ['Quique 6 vezes em toldos e guarda-sóis', 6, 15, 'pulo na mola'], caixa: ['Abra 3 caixas que mexem', 3, 18, 'caixa-surpresa'], comida: ['Prove 2 lanches', 2, 12, 'lanchinho'], foto: ['Tire 2 fotos', 2, 12, 'foto'], carinho: ['Faça carinho em 2 capivaras', 2, 18, 'carinho em capivara'], veic: ['Dirija 2 veículos', 2, 12, 'direção'], passeio: ['Ande de bonde, trenzinho ou bondinho', 1, 18, 'passeio'], jogo: ['Jogue 2 brincadeiras', 2, 25, 'brincadeira'], peixe: ['Junte 25 peixinhos dourados', 25, 15, ''], miss: ['Termine 1 aventura', 1, 20, 'aventura'],
};
function desafios() { const s = G.save; while (s.des.length < 3) { const o = Object.keys(FEZ).filter(k => !s.des.some(d => d.k === k) && k !== s.desU); s.des.push({ k: pick(o), n: 0 }); } }
G.did = (k, q = 1) => {
  G.conta(k, q); const s = G.save, f = FEZ[k]; if (!f) return; if (!s.fez[k]) { s.fez[k] = 1; if (f[3]) { addFish(10); G.ui.toast(`Primeira vez: ${f[3]}! +10`, 'estrela'); } }
  const d = s.des.find(d => d.k === k); if (!d) return; d.n += q; if (d.n < f[1]) return;
  s.des.splice(s.des.indexOf(d), 1); s.desU = k; desafios(); addFish(f[2]); sfx.pega(); G.ui.toast(`Desafio feito! +${f[2]} peixinhos`, 'trofeu'); store();
};
G.ganha = (n, t) => { addFish(n); G.ui.toast(`${t} +${n}`, 'peixe'); };
G.novoLugar = r => { addFish(15); sfx.pega(); G.ui.toast(`Lugar novo: ${r}! +15`, 'mapa'); store(); };
const gifts = []; let gT = 0;
G.prize = (k, md) => { const j = G.jogo(k); if (md !== 'ouro' || !j || G.save.own.includes(j.g[1])) return; G.save.own.push(j.g[1]); gifts.push({ j }); gT = G.t + 4.6; };
G.brinde = (s, id, n) => { if (G.save.own.includes(id)) return; G.save.own.push(id); gifts.push({ j: { n, g: [s, id] } }); gT = G.t + 4; store(); };
const vestir = (s, id) => { G.save.look[s] = id; store(); G.dress(); };
function abrePresente(g) {
  sfx.vence(); confetti(pl.p, 50);
  if (g.j) { const [s, id] = g.j.g, im = el('img', 'eu'); im.alt = LOOK[s][id].n; im.src = heroPic({ ...G.save.look, [s]: id }); let f; const r = el('div', 'botoes'); r.append(mk('button', 'bt', 'Vestir agora', () => { f(); vestir(s, id); }), mk('button', 'bt leve', 'Guardar', () => f())); f = folha('premio', [el('h2', '', 'Prêmio de ouro!'), im, el('p', 'dica', `${LOOK[s][id].n} · ${g.j.n}`), r], { close: false }); return; }
  const o = []; for (const s in LOOK) for (const id in LOOK[s]) if (LOOK[s][id].p && !G.save.own.includes(id)) o.push([s, id]); o.sort((a, b) => LOOK[a[0]][a[1]].p - LOOK[b[0]][b[1]].p);
  const c = o.slice(0, 4).sort(() => Math.random() - .5).slice(0, 2).map(([s, id]) => [LOOK[s][id].n, 'Vestir agora!', '', () => { G.save.own.push(id); vestir(s, id); }, heroPic({ ...G.save.look, [s]: id })]);
  if (c.length < 2) c.push(['Superpoderes', 'Turbo, pulo e ímã juntos', 'estrela', () => ['turbo', 'pulo', 'ima'].forEach(power)]);
  G.ui.wish([...c, ['Peixinhos', 'Ganhar mais 60', 'peixe', () => addFish(60)]], `Nível ${g.lv}! Escolha um presente`);
}
G.ui.nivel = () => { const v = nivel(G.save.xp), p = $('#peixes'); p.style.setProperty('--nv', Math.round(v.p * 100) + '%'); p.querySelector('em').textContent = 'Nv ' + v.n; };

// ---------- mural das brincadeiras ----------
const MED = { ouro: 'Ouro', prata: 'Prata', bronze: 'Bronze' };
export function ir(j) { if (G.mission) { G.ui.toast('Termine a aventura de agora primeiro!', 'balao'); return; } if (j.rn) { G.irReino(() => { const n = npcs.find(q => q.id === j.h), x = n.x + Math.sin(n.ry) * 2, z = n.z + Math.cos(n.ry) * 2; if (pl.veh) dismount(0); setPos(x, gy(x, z, n.y + .5), z, n.ry + Math.PI); setTimeout(() => { if (G.mode === 'jogo' && !G.mission && G.noReino) talk(n, j.k); }, 900); }); return; } G.ui.pageTurn(() => { G.home(); const n = npcs.find(q => q.id === j.h), x = n.x + Math.sin(n.ry) * 1.9, z = n.z + Math.cos(n.ry) * 1.9; setPos(x, gy(x, z, n.y + .5), z, n.ry + Math.PI); setTimeout(() => { if (G.mode === 'jogo' && !G.mission) talk(n, j.k); }, 650); }); }
G.ui.games = () => {
  desafios(); const s = G.save, v = nivel(s.xp), L = el('div', 'desafios'), g = el('div', 'mural'); let f;
  s.des.forEach(d => { const q = FEZ[d.k], r = el('div'); r.style.setProperty('--p', Math.min(100, d.n / q[1] * 100) + '%'); r.append(el('span', '', q[0]), el('b', '', `${Math.min(d.n, q[1])}/${q[1]}`)); const e = el('em'); e.innerHTML = ic('peixe'); e.append('+' + q[2]); r.append(e); L.append(r); });
  GAMES.forEach(j => { const md = s.medals[j.k], tem = s.own.includes(j.g[1]), b = mk('button', 'jg ' + (md || ''), ic(j.i), () => { f(); ir(j); }); const d = el('span'); d.append(el('b', '', j.n), el('i', '', tem ? 'Prêmio conquistado!' : 'Ouro dá: ' + LOOK[j.g[0]][j.g[1]].n)); b.append(d, el('u', '', md ? MED[md] : 'Ir!')); g.append(b); });
  const n = GAMES.filter(j => s.medals[j.k] === 'ouro').length, rol = el('div', 'rola'); rol.append(mk('button', 'bt plat', ic('trofeu') + '<span>Platinar o jogo</span>', () => { f(); G.ui.lista(); }), el('h3', '', 'Desafios'), L, el('h3', '', 'Escolha e jogue'), g);
  f = folha('grande', [el('h2', '', 'Brincadeiras'), el('p', 'sub', `Nível ${v.n} · ${n} de ${GAMES.length} medalhas de ouro`), rol]);
};

// ---------- direção própria (surfe e avião) ----------
let solta = null; // devolve a heroína ao normal
export const conduz = (f, fim) => { G.drive = f; solta = fim; };
export function stopDrive() { if (!G.drive) return; G.drive = null; pl.st = 'livre'; pl.bank = pl.tilt = 0; pl.v.set(0, 0, 0); G.pose = null; if (solta) solta(); solta = null; }
const hoop = (c, r = 3.6) => part(g => { g.tor(0, 0, 0, r, .32, c, { seg: 24 }); for (let i = 0; i < 6; i++) g.sph(Math.sin(i * 1.047) * r, Math.cos(i * 1.047) * r, 0, .5, .5, .5, '#fff', { seg: 7 }); });
const medalha = (r, a = .8, b = .5) => r >= a ? 'ouro' : r >= b ? 'prata' : 'bronze';

// ---------- surfe ----------
const WZ = 171, X0 = -24, CUR = 200, wy = u => u <= 0 ? 0 : 4.3 * Math.pow(u, 1.8), wz = u => WZ + u * 6;
function onda() { // parede de água que acompanha a prancha, com espuma na crista
  const g = new T.Group(), P = [], K = [], I = [], pf = []; for (let i = 0; i <= 14; i++) { const u = -.9 + i / 14 * 1.95; pf.push([wz(u) - WZ, wy(u)]); } pf.push([5.4, 5.2], [6.8, 5.1], [9, 3.4], [12, 1.3], [16, -.3]); const n = 34, m = pf.length;
  for (let i = 0; i <= n; i++) { const x = -26 + i / n * 88, a = SS(62, 30, x); pf.forEach(([z, y], j) => { P.push(x, y * a + .03, z); K.push(j / (m - 1), a); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const v = i * m + j; I.push(v, v + 1, v + m, v + m, v + 1, v + m + 1); }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('aK', new T.Float32BufferAttribute(K, 2)); b.setIndex(I);
  g.add(new T.Mesh(b, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U, vertexShader: 'attribute vec2 aK; varying vec2 k; varying vec3 w; varying float d; void main(){ k=aK; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 m=viewMatrix*p; d=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: `varying vec2 k; varying vec3 w; varying float d; uniform float uTime; uniform vec3 uLit,uShade; ${GLSL_FIN}
    void main(){ float h=clamp(w.y/5.,0.,1.); vec3 c=mix(vec3(.20,.66,.82),vec3(.36,.86,.84),step(.32,h)); c=mix(c,vec3(.62,.95,.88),step(.68,h));
      float s=fract(h*3.2-uTime*.55+sin(w.x*.45)*.16); c=mix(c,vec3(1.),step(.9,s)*step(.35,fract(w.x*.21+floor(h*3.2-uTime*.55)*.37))*.8); float e=.93+.05*sin(w.x*1.7+uTime*3.); if(h>e||k.x>.74) c=mix(c,vec3(1.),.88);
      gl_FragColor=vec4(fin(c*mix(uShade,uLit,.85),d*.8),1.); }` })));
  const esp = part(q => { for (let i = 0; i < 44; i++) { const x = -25 + i * 1.75, a = SS(62, 30, x), r = rnd(.5, .95) * (a * .7 + .3); q.sph(x, 5.1 * a + .1, 5.4 * lerp(.4, 1, a) + rnd(-.3, .3), r, r * .72, r, '#fff', { seg: 7 }); } }); g.add(esp); g.userData.esp = esp; return g;
}
M.surfe = n => {
  let w, L = [], tab, s = 0, u = .3, uv = 0, air = 0, av = 0, giro = 0, sp = 6, est = 0, voos = 0, comb = 0, tom = 0, done = 0; const N = [0, 0];
  return { t: 'Surfe radical', busy: 1, say: 'Bora surfar? Mova para subir e descer na onda. Pegue as estrelas e pule para dar um giro nas argolas!', get text() { return `Estrelas ${est} · Manobras ${voos}`; }, start() {
    if (pl.veh) dismount(0); w = onda(); G.world.add(w); tab = G.makeBoard(); tab.scale.setScalar(1.25); tab.rotation.y = 0; G.hero.root.add(tab); snd.mood = 'acao'; pl.st = 'surfe'; G.pose = 'surfe';
    for (let x = 20, i = 1; x < CUR - 12; x += 5.5, i++) { const k = i % 6 === 0 ? 'boia' : i % 5 === 0 ? 'argola' : 'estrela', v = k === 'argola' ? .9 : .45 + .38 * Math.sin(x * .075 + 1); if (k !== 'boia') N[k === 'argola' ? 1 : 0]++; const m = k === 'argola' ? hoop('#ff7bb0', 1.5) : part(g => { if (k === 'boia') { g.sph(0, .2, 0, .55, .5, .55, '#ff5d5d', { seg: 10, fx: [7, 4] }); g.cyl(0, .95, 0, .06, .8, '#fff', { seg: 5 }); g.cone(.2, 1.2, 0, .2, .5, '#ffd447', { rz: -1.57, seg: 4 }); } else { for (let q = 0; q < 5; q++) g.cone(Math.sin(q * 1.257) * .34, Math.cos(q * 1.257) * .34, 0, .25, .5, '#ffd447', { rz: -q * 1.257, seg: 5, rz2: .15, fx: [13] }); g.sph(0, 0, 0, .3, .3, .18, '#ffe27a', { seg: 9, fx: [13] }); } }); m.position.set(X0 + x, wy(v) + (k === 'argola' ? 2.9 : k === 'boia' ? 0 : .75), wz(v)); if (k === 'argola') m.rotation.y = Math.PI / 2; else if (k === 'estrela') m.rotation.y = -Math.PI / 2; G.world.add(m); L.push({ m, x: X0 + x, u: v, k }); }
    const c0 = new T.Vector3(); G.cam.over = (dt, c) => { const pt = innerHeight > innerWidth, p = pl.p; c0.set(p.x - (pt ? 8.6 : 7), p.y * .55 + 3.5, WZ - 2.6 + u * 2.4); if (c.position.distanceTo(c0) > 30) c.position.copy(c0); else c.position.lerp(c0, 1 - Math.exp(-7 * dt)); c.lookAt(p.x + 7, p.y * .55 + 1, WZ + 1.2 + u * 2.2); const f = pt ? 66 : 50; if (Math.abs(c.fov - f) > .1) { c.fov = f; c.updateProjectionMatrix(); } };
    solta = () => { kill(w); kill(tab); L.forEach(o => kill(o.m)); G.cam.over = null; snd.mood = 'dia'; const x = n.x - .6, z = n.z - 1.9; setPos(x, gy(x, z), z, 0); };
    G.drive = dt => {
      const I = G.input; tom = Math.max(0, tom - dt); sp = damp(sp, tom ? 3.5 : 6.4 + s / CUR * 2.6 + Math.min(comb, 8) * .16, 2, dt); s += sp * dt; uv = damp(uv, tom ? 0 : (Math.abs(I.x) > Math.abs(I.y) ? I.x : I.y) * 1.25, 6, dt); u = clamp(u + uv * dt, -.2, 1);
      if (I.jumpP && air <= 0 && !tom) { av = 7.4 + u * 1.6; air = .01; giro = 0; sfx.asa(); burst(SH.gota, pl.p, 10, { c: ['#fff', '#d9f6ff'], up: 6, s: .3 }); }
      if (air > 0) { av -= 13 * dt; air += av * dt; giro = Math.min(1, giro + dt * 1.05); if (air <= 0) { air = 0; voos++; addFish(2); sfx.splash(); pow(pick(['360!', 'RADICAL!', 'AÉREO!', 'MANDOU!']), pl.p, { dy: 1.4 }); burst(SH.gota, pl.p, 14, { c: ['#fff', '#8fe0ff'], up: 7, v: 4, s: .3 }); } }
      pl.p.set(X0 + s, wy(u) + .1 + air + Math.sin(G.t * 5) * .04, wz(u)); pl.yaw = Math.PI / 2 - uv * .45 + (air > 0 ? giro * Math.PI * 2 : 0); pl.bank = tom ? Math.sin(G.t * 26) * .3 : uv * .3 - Math.max(0, u) * .25; pl.tilt = air > 0 ? -.25 : 0; w.position.set(pl.p.x, 0, WZ); w.userData.esp.position.y = Math.sin(G.t * 4) * .12;
      if (Math.random() < dt * 34) spawn(SH.gota, pl.p.x - .8, pl.p.y + .1, pl.p.z + rnd(-.3, .3), { vx: rnd(-4, -1), vy: rnd(1, 4), vz: rnd(-1.5, 1.5), c: pick(['#fff', '#d9f6ff']), s: .2, g: 10, l: .5 });
      for (let i = L.length - 1; i >= 0; i--) { const o = L[i], dx = o.x - pl.p.x; o.m.visible = dx < 62; if (o.k === 'estrela') o.m.rotation.x = Math.sin(G.t * 3 + o.x) * .3; if (dx < -4) { if (o.k === 'estrela') comb = 0; kill(o.m); L.splice(i, 1); continue; } if (Math.abs(dx) > 1.1) continue; const du = Math.abs(o.u - u);
        if (o.k === 'estrela' && du < .21 && air < 1.5) { est++; comb++; addFish(1); sfx.peixe(); burst(SH.estrela, o.m.position, 6, { c: '#ffe25c', y: 0 }); if (comb % 5 === 0) pow(`${comb} SEGUIDAS!`, pl.p, { dy: 2 }); kill(o.m); L.splice(i, 1); }
        else if (o.k === 'argola' && air > .8 && du < .4) { done++; addFish(5); sfx.pega(); confetti(o.m.position, 20); pow('NA ARGOLA!', o.m.position, { dy: 1 }); kill(o.m); L.splice(i, 1); }
        else if (o.k === 'boia' && du < .15 && air < .8 && !tom) { tom = .9; comb = 0; sfx.boing(); setFace('uau', 1); pow('TÓIM!', pl.p, { dy: 1.4 }); G.cam.shake = .5; } }
      if (s >= CUR - 6) { const r = (est + done * 2) / (N[0] + N[1] * 2); endMission(`${est} estrelas, ${done} argolas e ${voos} manobras! ${r > .7 ? 'Que reinado no mar!' : 'Que onda!'}`, 15 + est + done * 3, medalha(r, .68, .38)); }
      return sp;
    };
  }, upd() { }, clean: stopDrive };
};

// ---------- avião ----------
const PISTA = SPOT.pista; let aviao, helice;
export function buildGames() {
  const g = new Geo(), v = '#ff5d5d', m = inkMats({ width: 1.2 }); g.sph(0, 0, 0, .58, .52, 1.75, v, { seg: 14 }); g.sph(0, .28, -.15, .4, .3, .6, '#5b2a42', { seg: 10 }); g.sph(0, 0, 1.45, .5, .47, .5, '#ffd447', { seg: 12 }); for (const y of [-.12, 1.35]) g.box(0, y, .35, 5.2, .1, 1, y > 0 ? '#ffd447' : v); for (const s of [-1, 1]) { g.cyl(s * 1.9, .62, .35, .05, 1.45, '#fff', { seg: 5 }); g.cyl(s * .5, .62, .55, .04, 1.45, '#fff', { seg: 5 }); g.cyl(s * .55, -.62, .5, .25, .14, '#2b2a38', { rz: 1.57 }); g.bar([s * .2, -.3, .5], [s * .5, -.6, .5], .04, '#fff'); g.cone(s * .3, .55, 1.35, .13, .28, '#ffd447', { seg: 5, rz: -s * .2 }); g.sph(s * .2, .14, 1.88, .09, .12, .05, '#17121f', { seg: 7 }); } g.sph(0, -.02, 1.95, .07, .05, .05, '#e8436d', { seg: 6 }); g.box(0, .1, -1.6, 1.9, .08, .55, '#ffd447'); g.box(0, .45, -1.65, .08, .75, .6, '#ffd447');
  aviao = g.mesh(m); helice = part(q => { q.box(0, 0, 0, 1.9, .16, .05, '#8a5a3a'); q.sph(0, 0, .04, .12, .12, .12, '#fff', { seg: 7 }); }); helice.position.set(0, 0, 2.02); aviao.add(helice); estaciona();
}
const VAGA = { x: PISTA.x + 6, y: CITY + .95, z: PISTA.z + 13, yaw: Math.PI / 2 };
function estaciona(p = VAGA) { G.aviao = p; G.world.add(aviao); aviao.scale.setScalar(ESC); aviao.position.set(p.x, p.y, p.z); aviao.rotation.set(0, p.yaw, 0); }
// dá para pousar aqui? precisa de um pedaço reto e seco pela frente
function pistaLivre() { const p = pl.p, s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), y = topo(p.x, p.z); if (p.y - y > 16) return false; for (let d = 0; d <= 26; d += 5) { const x = p.x + s * d, z = p.z + c * d, q = { x, z }; if (Math.abs(topo(x, z) - y) > .75 || waterAt(x, z) > H(x, z) + .1 || push(q, 1.9, y, 3)) return false; } return true; }
G.chamaAviao = () => estaciona(); let fum = '#ffffff'; const topo = (x, z) => { let lim = 400, y = 0; for (let i = 0; i < 6; i++) { const q = ground(x, z, lim); y = q.y; if (!q.s || q.s.y0 < pl.p.y + 1.5) break; lim = q.s.y0 - .7; } return Math.max(y, waterAt(x, z)); }; // o que está bem acima de quem voa (castelo, nuvem, arco-íris) não conta: passa-se por baixo
export function voar(b, livre) { // b: outra montaria com asas (pterodáctilo) · livre: sai de onde o avião está parado
  if (pl.veh) dismount(0); const m = b ? b.m : aviao; const o = b || livre && G.aviao; if (o) setPos(o.x, o.y, o.z, o.yaw); else setPos(PISTA.x, CITY + 1, PISTA.z, Math.PI / 2); if (!b) G.aviao = null; let pouso = 0, olha = 0, da = false, auto = null; G.hero.root.add(m); m.scale.setScalar((b ? 1 : ESC) / G.hero.root.scale.x); m.position.set(0, b ? b.dy : -.05, .15); m.rotation.set(0, 0, 0); G.marca('dif', 'aviao'); pl.st = 'aviao'; G.pose = 'piloto'; pl.sp = 2; pl.bank = pl.tilt = 0; let t = 0; G.cam.pitch = .24; sfx.apito(); solta = b ? b.volta : () => estaciona();
  G.drive = dt => {
    const I = G.input, p = pl.p; t += dt;
    if (auto) { helice.rotation.z += dt * 22; G.cam.yaw += Math.atan2(Math.sin(pl.yaw + Math.PI - G.cam.yaw), Math.cos(pl.yaw + Math.PI - G.cam.yaw)) * (1 - Math.exp(-2 * dt)); if (auto(dt)) { solta = () => estaciona(VAGA_C); stopDrive(); chegouPouso(); } return pl.sp; }
    if (pouso) { // desce, freia e desliga
      pouso += dt; pl.sp = Math.max(0, pl.sp - 8.5 * dt); pl.yaw -= I.x * dt * .5; pl.bank = damp(pl.bank, 0, 4, dt); pl.tilt = damp(pl.tilt, pouso < 1 ? .1 : 0, 4, dt); p.x += Math.sin(pl.yaw) * pl.sp * dt; p.z += Math.cos(pl.yaw) * pl.sp * dt; const q = { x: p.x, z: p.z }; if (push(q, 1.7, topo(p.x, p.z), 2)) { p.x = q.x; p.z = q.z; pl.sp *= .8; } const y = topo(p.x, p.z) + .95; if (p.y - y > .06) { p.y = damp(p.y, y, 2.6, dt); if (p.y - y <= .06) { sfx.puf(); burst(SH.fumaca, p, 10, { y: -.7, s: .5 }); } } else p.y = damp(p.y, y, 12, dt); helice.rotation.z += dt * (4 + pl.sp * 1.3);
      if (pl.sp < .6 && Math.abs(p.y - y) < .2) { const v = { x: p.x, y, z: p.z, yaw: pl.yaw }; solta = () => estaciona(v); stopDrive(); let l = 1; for (const s of [1, -1]) { const q = { x: v.x + Math.cos(v.yaw) * 3 * s, z: v.z - Math.sin(v.yaw) * 3 * s }; if (!push(q, .4, y - .9)) { l = s; break; } } const x = v.x + Math.cos(v.yaw) * 3 * l, z = v.z - Math.sin(v.yaw) * 3 * l; setPos(x, gy(x, z), z, v.yaw); pow('POUSO PERFEITO!', p, { dy: 2 }); confetti(p, 26); if (G.marca('dif', 'pouso')) G.ganha(15, 'Primeiro pouso!'); store(); } return pl.sp;
    }
    if (livre) { olha -= dt; if (olha < 0) { olha = .15; da = t > 3 && pistaLivre(); } if (!b && t > 3 && daPouso()) offer('Pousar no castelo', 'nuvem', .4, () => { auto = pousoAuto(); G.ui.toast('Pista de nuvem à vista! Pouso automático.', 'nuvem'); }); else if (da) offer('Pousar', 'aviao', .5, () => { pouso = .01; G.ui.toast('Descendo... segure firme!', 'aviao'); }); }
    pl.sp = damp(pl.sp, 21 + (G.pow.turbo > 0 ? 7 : 0), .8, dt); const li = SS(8, 16, pl.sp); let gira = I.x; if (fora(p.x, p.z, 14)) { const a = Math.atan2(clamp(p.x, MAPA.x0 + 70, MAPA.x1 - 70) - p.x, clamp(p.z, MAPA.z0 + 70, MAPA.z1 - 70) - p.z), d = Math.atan2(Math.sin(a - pl.yaw), Math.cos(a - pl.yaw)); if (Math.abs(d) > .5) gira = -Math.sign(d) * 1.6; }
    pl.yaw -= gira * dt * 1.2 * li; pl.bank = damp(pl.bank, gira * .7, 4, dt); pl.v.y = damp(pl.v.y, (I.y * 10 + (t < 3.2 ? 4 : 0)) * li, 2.4, dt); p.x += Math.sin(pl.yaw) * pl.sp * dt; p.z += Math.cos(pl.yaw) * pl.sp * dt; p.y = Math.min(88, p.y + pl.v.y * dt); avisa(borda(p));
    const chao = Math.max(topo(p.x, p.z), topo(p.x + Math.sin(pl.yaw) * 9, p.z + Math.cos(pl.yaw) * 9)) + .95; if (p.y < chao) { p.y = damp(p.y, chao, 9, dt); pl.v.y = Math.max(pl.v.y, 0); }
    pl.tilt = damp(pl.tilt, -pl.v.y * .05, 5, dt); helice.rotation.z += dt * 28; G.cam.yaw += Math.atan2(Math.sin(pl.yaw + Math.PI - G.cam.yaw), Math.cos(pl.yaw + Math.PI - G.cam.yaw)) * (1 - Math.exp(-2.6 * dt));
    if (Math.random() < dt * 30) spawn(SH.fumaca, p.x - Math.sin(pl.yaw) * 2.4, p.y, p.z - Math.cos(pl.yaw) * 2.4, { s: .3, gr: .35, g: -.2, c: fum, l: 1.5 }); return pl.sp;
  };
}
const volta = () => { stopDrive(); const x = PISTA.x + 11, z = PISTA.z + 12.6; setPos(x, gy(x, z), z, Math.PI / 2); };
const ROTA = [[350, 14, -244], [398, 27, -218], [390, 34, -152], [336, 36, -84], [268, 34, -4], [218, 34, 84], [152, 30, 124], [76, 20, 122], [0, 15, 118], [-68, 20, 120], [-122, 28, 74], [-142, 18, -4], [-104, 28, -82], [-24, 27, -112], [70, 32, -108], [176, 40, -112]];
M.argolas = n => {
  let a, b, i = 0, ok = 0; const poe = () => { const q = ROTA[i], w = ROTA[i + 1], o = ROTA[i - 1] || [PISTA.x, 2, PISTA.z]; a.position.set(...q); a.rotation.y = Math.atan2(q[0] - o[0], q[2] - o[2]); b.visible = !!w; if (w) { b.position.set(...w); b.rotation.y = Math.atan2(w[0] - q[0], w[2] - q[2]); } setTarget(q[0], q[1] - 3, q[2]); };
  return { t: 'Argolas do céu', busy: 1, say: 'O avião está pronto! Para cima sobe, para baixo desce. Passe pelas dezesseis argolas em volta do Rio!', text: 'Voe pelas argolas', max: ROTA.length, get n() { return ok; }, start() { a = hoop('#ffd447', 5.2); b = hoop('#ffffff', 5.2); G.world.add(a, b); fum = '#fff'; voar(); snd.mood = 'acao'; poe(); }, upd(dt) {
    a.rotation.z += dt; const q = a.position, d = q.distanceTo(pl.p), pas = (pl.p.x - q.x) * Math.sin(a.rotation.y) + (pl.p.z - q.z) * Math.cos(a.rotation.y); const foi = d < 6.6; if (!foi && !(pas > 9)) return; if (foi) { ok++; fum = CONF[i % 6]; sfx.pega(); burst(SH.estrela, pl.p, 16, { c: fum, v: 8, s: .6 }); pow(pick(['ISSO!', 'VRUUUM!', 'UHUUU!', 'LINDO!']), pl.p, { dy: 2 }); addFish(2); } else sfx.ops();
    if (++i < ROTA.length) poe(); else endMission(`${ok} de ${ROTA.length} argolas! ${ok > 10 ? 'Piloto nota mil!' : 'Belo voo!'}`, 15 + ok * 2, medalha(ok / ROTA.length, .84, .55)); }, clean() { kill(a); kill(b); volta(); } };
};
const ALVOS = [['a Praça dos Miados', 15, 12], ['o Galpão do Picolé', 57, 8], ['o campinho da praia', -62, 109], ['a Lagoa', -100, -26], ['a Feirinha', 15, -43]];
M.presentes = n => {
  let alvo, i = 0, sol = 0, cai = [], cd = 0; const poe = () => { const q = ALVOS[i], y = gy(q[1], q[2]); alvo.position.set(q[1], y + .12, q[2]); setTarget(q[1], y, q[2], '#ff5d9d'); };
  return { t: 'Chuva de presentes', busy: 1, say: 'Tem cinco encomendas para entregar pelo ar! Voe até o alvo e aperte o botão de soltar.', max: ALVOS.length, get n() { return i; }, get text() { return i < ALVOS.length ? `Solte o presente em cima d${ALVOS[i][0]}`.replace('da a', 'da') : 'Tudo entregue!'; }, start() {
    alvo = part(g => { [[9, '#ff5d5d'], [6.4, '#ffffff'], [3.8, '#ff5d5d'], [1.6, '#ffd447']].forEach(([r, c], k) => g.cyl(0, k * .05, 0, r, .08, c, { seg: 28 })); }); G.world.add(alvo); fum = '#ffd1e6'; voar(); snd.mood = 'acao'; poe(); }, upd(dt) {
    cd -= dt; if (i < ALVOS.length && cd <= 0) offer('Soltar presente', 'presente', 0, () => { cd = 1.1; sol++; const c = pick(CONF), m = part(g => { g.bot(0, 0, 0, 1.1, .95, 1.1, c); g.bot(0, 0, 0, .24, .97, 1.13, '#fff'); g.bot(0, 0, 0, 1.13, .97, .24, '#fff'); g.half(0, 3, 0, 1.6, 1.1, 1.6, '#fff', { fx: [7, 6], seg: 12 }); for (const s of [-1, 1]) g.bar([s * .4, 1, 0], [s * 1.3, 3, 0], .03, '#555'); }); m.position.copy(pl.p); G.world.add(m); const q = ALVOS[i], perto = near(q[1], q[2]) < 34; sfx.asa(); cai.push({ m, vx: Math.sin(pl.yaw) * 7, vz: Math.cos(pl.yaw) * 7, q: perto ? q : null }); });
    for (let j = cai.length - 1; j >= 0; j--) { const o = cai[j], p = o.m.position; p.y -= 11 * dt; if (o.q) { p.x = damp(p.x, o.q[1], 1.9, dt); p.z = damp(p.z, o.q[2], 1.9, dt); } else { p.x += o.vx * dt; p.z += o.vz * dt; } o.m.rotation.y += dt * 2; if (p.y > Math.max(H(p.x, p.z), waterAt(p.x, p.z)) + .1) continue; const bom = o.q && o.q === ALVOS[i] && Math.hypot(p.x - o.q[1], p.z - o.q[2]) < 12; if (bom) { i++; sfx.pega(); confetti(p, 50); pow('NA MOSCA!', p, { dy: 3, s: 54 }); addFish(4); if (i < ALVOS.length) poe(); else setTarget(null); } else { sfx.ops(); pow('FORA!', p, { dy: 2 }); } kill(o.m); cai.splice(j, 1); }
    if (i >= ALVOS.length && !cai.length) endMission(`Tudo entregue com ${sol} presentes! ${sol === 5 ? 'Mira perfeita!' : 'Missão cumprida!'}`, 45 - Math.min(20, (sol - 5) * 4), sol <= 6 ? 'ouro' : sol <= 9 ? 'prata' : 'bronze'); }, clean() { kill(alvo); cai.forEach(o => kill(o.m)); volta(); } };
};

// ---------- trilha e asa-delta ----------
const CARIMBO = ['Carimbo do lagarto!', 'Carimbo da borboleta!', 'Carimbo do mico!', 'Carimbo do tucano!', 'Carimbo da orquídea!', 'Carimbo do gavião!', 'Carimbo do topo!'], POUSO = [18, 120];
M.trilha = n => {
  let i = 0, st = 0, ok = 0, pt, a, alvo, r = 0, coco = [], ct = 3; const N = 7, anel = k => [-166 + k * 24, 43.5 - k * 4.3, 76 + k * 5 + Math.sin(k * 1.5) * 7];
  const poe = () => { const q = TRILHA[i], y = gy(q[0], q[1]); pt.position.set(q[0], y, q[1]); setTarget(q[0], y, q[1]); };
  return { t: 'Trilha da Pedra', busy: 1, say: 'Vamos subir a Pedra da Asa? Pegue sete carimbos na trilha, cuidado com os cocos rolando, e depois voe até o alvo na praia!', get max() { return st < 2 ? TRILHA.length : N; }, get n() { return st < 2 ? i : ok; }, get text() { return st === 0 ? 'Suba e pegue os carimbos' : st === 1 ? 'Corra até a rampa e voe de asa-delta!' : r < N ? 'Passe pelas argolas' : 'Pouse no alvo da praia!'; }, start() {
    if (pl.veh) dismount(0); pt = part(g => { g.cyl(0, 1.4, 0, .1, 2.8, '#fff', { seg: 6 }); g.box(.6, 2.3, 0, 1.2, .8, .06, '#ff5d9d'); g.cyl(0, .15, 0, .5, .3, '#ffd447', { seg: 12 }); }); G.world.add(pt); poe(); }, upd(dt) {
    if (st === 0) {
      ct -= dt; if (ct < 0 && i && i < TRILHA.length) { ct = rnd(2.6, 4); const q = TRILHA[i], b = TRILHA[i - 1], m = part(g => { g.sph(0, 0, 0, .55, .55, .55, '#7a4a28', { seg: 9 }); for (const [x, y] of [[-.15, .15], [.15, .15], [0, -.08]]) g.sph(x, y, .5, .08, .08, .06, '#2b1c14', { seg: 6 }); }); G.world.add(m); coco.push({ m, k: 0, q, b }); }
      for (let j = coco.length - 1; j >= 0; j--) { const c = coco[j]; c.k += dt / 2.6; const x = lerp(c.q[0], c.b[0], c.k), z = lerp(c.q[1], c.b[1], c.k); c.m.position.set(x, H(x, z) + .6 + Math.abs(Math.sin(c.k * 14)) * .5, z); c.m.rotation.x += dt * 8; if (near(x, z) < 1.1 && Math.abs(pl.p.y - H(x, z)) < 1.1) { pl.v.y = 8; pl.on = false; pl.flap = 1; sfx.boing(); setFace('uau', 1); pow('COCO!', pl.p); c.k = 2; } if (c.k > 1) { burst(SH.fumaca, c.m.position, 5, { c: '#c98f58' }); kill(c.m); coco.splice(j, 1); } }
      const q = TRILHA[i]; if (near(q[0], q[1]) < 2.3) { pow(CARIMBO[i], pl.p, { s: 32, l: 1.5 }); sfx.pega(); addFish(3); burst(SH.estrela, pl.p, 10, { c: '#ffd447' }); if (++i < TRILHA.length) poe(); else { st = 1; kill(pt); setTarget(-187, H(-187, 66) + .5, 66); G.ui.caption('Você chegou ao topo! Agora é a vez da asa-delta.'); coco.forEach(c => kill(c.m)); coco = []; } } }
    else if (st === 1) { if (pl.st !== 'asa') return; st = 2; a = hoop('#ffd447', 4.6); alvo = part(g => { [[10, '#ff5d5d'], [7, '#ffffff'], [4, '#ff5d5d'], [1.6, '#ffd447']].forEach(([s, c], k) => g.cyl(0, k * .05, 0, s, .08, c, { seg: 28 })); }); alvo.position.set(POUSO[0], H(...POUSO) + .16, POUSO[1]); G.world.add(a, alvo); snd.mood = 'acao'; }
    else { if (r < N) { const q = anel(r), w = anel(r - 1); a.position.set(...q); a.rotation.y = Math.atan2(q[0] - w[0], q[2] - w[2]); a.rotation.z += dt; setTarget(q[0], q[1] - 3, q[2]); const foi = a.position.distanceTo(pl.p) < 5.8; if (foi || pl.p.x > q[0] + 6) { r++; if (foi) { ok++; addFish(2); sfx.pega(); burst(SH.estrela, pl.p, 14, { c: '#ffd447', s: .5 }); pow('UHUUU!', pl.p, { dy: 2 }); } else sfx.ops(); if (r === N) a.visible = false; } } else setTarget(POUSO[0], .3, POUSO[1]);
      if (pl.st !== 'asa') { const d = near(...POUSO), bom = d < 11; if (bom) confetti(pl.p, 60); endMission(d < 4.5 ? `No meio do alvo, com ${ok} argolas! Pouso perfeito!` : bom ? `Pousou no alvo, com ${ok} argolas!` : `${ok} argolas e um pouso maluco! Valeu a aventura!`, 25 + ok * 3 + (bom ? 12 : 0), bom && ok >= 5 ? 'ouro' : bom || ok >= 4 ? 'prata' : 'bronze'); } } }, clean() { kill(pt); kill(a); kill(alvo); coco.forEach(c => kill(c.m)); } };
};

// ---------- basquete ----------
M.basquete = n => {
  const cx = 150, cz = -195; let bola, y, tiro = 0, pts = 0, st = 'mira', t = 0, m = 0, bom = 0, med; const zona = () => .3 - tiro * .025;
  return { t: 'Cesta!', busy: 1, say: 'Seis arremessos! Toque quando o marcador estiver no verde.', max: 6, get n() { return tiro; }, get text() { return `Toque no verde · ${pts} ${pts === 1 ? 'cesta' : 'cestas'}`; }, start() {
    if (pl.veh) dismount(0); y = H(cx, cz) + .08; G.freeze = 999; setPos(cx + 1.2, y, cz, Math.PI / 2); bola = part(g => { g.sph(0, 0, 0, .27, .27, .27, '#ff8a3c', { seg: 14 }); g.tor(0, 0, 0, .272, .012, '#2b2a38', { seg: 16 }); g.tor(0, 0, 0, .272, .012, '#2b2a38', { rx: 1.57, seg: 16 }); }); G.world.add(bola); document.body.classList.add('emritmo');
    med = el('div', 'medidor'); med.innerHTML = '<div><s></s><i></i></div>'; const b = mk('button', 'bt', 'Arremessar!'); med.append(b); $('#jogo').append(med); const joga = () => { if (st !== 'mira' || G.mode !== 'jogo') return; const v = Math.abs(m - .5); st = 'voa'; t = 0; bom = v < zona() / 2 ? 2 : v < zona() / 2 + .06 ? 1 : 0; if (bom === 1) bom = Math.random() < .5 ? 2 : 0; G.sfx.pulo(); pl.squash = .7; }; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); joga(); }); G.onTap = joga;
    G.cam.over = (dt, c) => { const pt = innerHeight > innerWidth; c.position.set(cx - (pt ? 6 : 3.6), y + 3.2, cz + 2.4); c.lookAt(cx + 5.4, y + (pt ? 1.3 : 1.7), cz); const f = pt ? 56 : 46; if (Math.abs(c.fov - f) > .1) { c.fov = f; c.updateProjectionMatrix(); } }; }, upd(dt) {
    t += dt; const [z, i] = [med.querySelector('s'), med.querySelector('i')]; if (st === 'mira') { m = .5 + .5 * Math.sin(t * (2.3 + tiro * .32)); bola.position.set(pl.p.x + .35, y + .95 + Math.abs(Math.sin(G.t * 6)) * .15, cz + .1); z.style.width = zona() * 100 + '%'; i.style.left = m * 100 + '%'; }
    else if (st === 'voa') { const k = Math.min(1, t / .85), ax = cx + 6.5, ex = bom ? ax : ax + rnd(.3, .5); bola.position.set(lerp(pl.p.x + .35, ex, k), lerp(y + 1, y + (bom ? 3 : 3.25), k) + Math.sin(k * Math.PI) * 2.1, lerp(cz + .1, cz + (bom ? 0 : .35), k)); bola.rotation.z -= dt * 9; if (k >= 1) { st = 'cai'; t = 0; tiro++; if (bom) { pts++; addFish(2); sfx.pega(); confetti(bola.position, 34); pow(pick(['CESTAAA!', 'CHUÁ!', 'NA REDE!']), bola.position, { dy: .8, s: 54 }); G.pose = 'viva'; } else { sfx.boing(); pow('QUASE!', bola.position, { dy: .8 }); setFace('uau', 1); } } }
    else { bola.position.y = Math.max(y + .3, bola.position.y - dt * 5); if (!bom) bola.position.x -= dt * 2; if (t > 1.1) { G.pose = null; if (tiro >= 6) endMission(pts > 4 ? `${pts} cestas! Você é de outro planeta!` : `${pts} cestas! Mandou bem!`, 12 + pts * 5, medalha(pts / 6, .8, .5)); else { st = 'mira'; t = rnd(3); } } } }, clean() { kill(bola); med.remove(); document.body.classList.remove('emritmo'); G.freeze = 0; G.cam.over = null; G.onTap = null; } };
};

// ---------- minigames de mesa ----------
export const roda = (e, f) => { let a = performance.now(); const l = n => { if (!e.isConnected) return; f(Math.min(.05, (n - a) / 1000)); a = n; requestAnimationFrame(l); }; requestAnimationFrame(l); };
export function mesa(k, say, monta) { const j = G.jogo(k); return () => { let fecha, fim = null; return { t: j.n, busy: 1, say, text: j.d, start() { snd.mood = 'festa'; const c = el('div', 'mesa ' + k); const acaba = (...r) => { if (fim) return; fim = r; setTimeout(fecha, 900); }; const info = el('p', 'dica'); fecha = folha('jogatina', [el('h2', '', j.n), info, c], { onClose: () => fim ? endMission(...fim) : quitMission() }); monta(c, acaba, t => { info.textContent = t; }); }, upd() { }, clean() { } }; }; }
const eu = () => G.save.name || 'Você', TINTA = 'stroke="#17121f" stroke-width="4" stroke-linejoin="round"';
const BAT = `<svg viewBox="0 0 120 120">${[-24, 4, 30].map((r, i) => `<rect x="${44 + i * 5}" y="14" width="19" height="88" rx="5" transform="rotate(${r} 60 60)" fill="${i % 2 ? '#ffd447' : '#ffe27a'}" ${TINTA}/>`).join('')}</svg>`;
const PIM = `<svg viewBox="0 0 120 120"><path d="M42 30c26-6 40 10 36 34-3 18-20 36-46 38 16-12 18-22 12-36-5-12-10-26-2-36z" fill="#e8433f" ${TINTA}/><path d="M44 32c0-12 6-18 14-20" fill="none" stroke="#2f8f5b" stroke-width="9" stroke-linecap="round"/><circle cx="54" cy="50" r="5" fill="#17121f" stroke="none"/><circle cx="68" cy="52" r="5" fill="#17121f" stroke="none"/><path d="M46 40l12 5M78 43l-11 4" stroke="#17121f" stroke-width="4"/></svg>`;
M.batata = mesa('batata', 'Quem come mais batata frita em 20 segundos? Toque rápido, mas se vier pimenta, espere!', (c, acaba, info) => {
  const T0 = [[eu(), heroPic(G.save.look, 'feliz'), heroPic(G.save.look, 'uau')], ['Kiko', facePic(npcs.find(q => q.id === 'kiko'))], ['Pão de Queijo', catPic(catById.queijo)]], n = [0, 0, 0], r = [0, rnd(1.9, 2.5), rnd(1.5, 2.2)], pl3 = el('div', 'trio'), E = T0.map(([a, b]) => { const d = el('div'), i = el('img'); i.src = b; i.alt = ''; d.append(i, el('span', '', a), el('b', '', '0')); pl3.append(d); return d; }); const p = el('button', 'prato'); p.type = 'button'; const tempo = el('div', 'tempo'); tempo.append(el('i')); c.append(pl3, p, tempo);
  let it = 'b', left = 20, trava = 0, pim = 0, go = 0, seg = 0; const novo = () => { it = seg > 2 && Math.random() < .2 ? 'p' : 'b'; seg = it === 'p' ? 0 : seg + 1; pim = .95; p.innerHTML = it === 'p' ? PIM : BAT; p.classList.toggle('arde', it === 'p'); p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }; novo(); info('Prepare-se...'); G.ui.count(); setTimeout(() => { go = 1; info('Coma, coma, coma!'); }, 2300);
  p.addEventListener('pointerdown', e => { e.preventDefault(); if (!go || trava > 0) return; const im = E[0].querySelector('img'); if (it === 'p') { trava = 1.5; sfx.ops(); info('Ardeu! Bebe um leitinho...'); im.src = T0[0][2]; p.classList.add('triste'); return; } n[0]++; sfx.surdo(); im.src = T0[0][n[0] % 2 ? 2 : 1]; novo(); });
  roda(c, dt => { if (!go) return; left -= dt; tempo.firstChild.style.width = Math.max(0, left / 20 * 100) + '%'; if (trava > 0) { trava -= dt; if (trava <= 0) { p.classList.remove('triste'); info('Volta para a batata!'); novo(); } } else if (it === 'p') { pim -= dt; if (pim < 0) novo(); } for (const i of [1, 2]) n[i] += r[i] * dt * (.6 + .8 * Math.abs(Math.sin(left * (.7 + i * .3)))); const mx = Math.max(20, ...n); E.forEach((d, i) => { d.lastChild.textContent = Math.floor(n[i]); d.style.setProperty('--h', n[i] / mx * 100 + '%'); }); if (left <= 0) { go = 0; const pos = 1 + (n[1] > n[0]) + (n[2] > n[0]); info(pos === 1 ? 'Primeiro lugar na batata!' : pos === 2 ? 'Segundo lugar!' : 'Terceiro lugar!'); sfx.vence(); acaba(`${n[0]} batatas! ${pos === 1 ? 'Ninguém te segura!' : 'Foi por pouco! Bora de novo?'}`, 10 + Math.min(40, Math.round(n[0] / 2)), ['ouro', 'prata', 'bronze'][pos - 1]); } });
});
M.memoria = mesa('memoria', 'Ache os seis pares de gatinhos! Você lembra onde cada um está?', (c, acaba, info) => {
  const tem = G.save.cats.map(i => catById[i]).filter(Boolean).sort(() => Math.random() - .5), rua = COATS.map((q, i) => ({ id: 'rua' + i, c: q })).sort(() => Math.random() - .5), six = [...tem, ...rua].slice(0, 6), D = [...six, ...six].sort(() => Math.random() - .5); let a = null, ok = 0, jg = 0, lock = 0; const placar = () => `${ok} de 6 pares em ${jg} ${jg === 1 ? 'tentativa' : 'tentativas'}`; info('Vire duas cartas');
  D.forEach(d => { const b = el('button', 'carta2'); b.type = 'button'; const i = el('img'); i.alt = ''; i.src = catPic(d); b.append(i); b.onclick = () => { if (lock || b.classList.contains('vira2')) return; b.classList.add('vira2'); sfx.vira(); if (!a) { a = { b, d }; return; } jg++; if (a.d === d) { [a.b, b].forEach(q => q.classList.add('par')); a = null; ok++; sfx.pega(); sfx.miau(rnd(.9, 1.5), .15); info(placar()); if (ok === 6) acaba(`Seis pares em ${jg} tentativas! Que memória!`, 40 - Math.min(22, jg), jg <= 11 ? 'ouro' : jg <= 16 ? 'prata' : 'bronze'); } else { lock = 1; const o = a.b; a = null; setTimeout(() => { o.classList.remove('vira2'); b.classList.remove('vira2'); lock = 0; }, 800); info(placar()); } }; c.append(b); });
});
const CX = `<svg viewBox="0 0 100 84"><path d="M8 24h84v56H8z" fill="#d9a566" ${TINTA}/><path d="M8 24L2 8h42l6 16 6-16h42l-6 16z" fill="#e6b87c" ${TINTA}/><circle cx="50" cy="56" r="7" fill="#b97f42" stroke="none"/><circle cx="38" cy="45" r="4" fill="#b97f42" stroke="none"/><circle cx="50" cy="41" r="4" fill="#b97f42" stroke="none"/><circle cx="62" cy="45" r="4" fill="#b97f42" stroke="none"/></svg>`;
M.caixas = mesa('caixas', 'Abracadabra! O gatinho vai entrar numa caixa. Não tire o olho dela!', (c, acaba, info) => {
  const pos = [0, 1, 2], g = el('img', 'bicho'); g.alt = 'Gatinho'; g.src = catPic(pick(CATS.filter(q => !q.c.ghost && G.save.cats.includes(q.id)).concat(catById.pacoca))); const B = pos.map(i => { const b = el('button', 'cx'); b.type = 'button'; b.innerHTML = CX; c.append(b); return b; }); c.prepend(g); let r = 0, ok = 0, onde = 0, pode = 0; const P = i => 16.7 + i * 33.3 + '%', poe = () => B.forEach((b, i) => b.style.left = P(pos[i])); const wait = t => new Promise(q => setTimeout(q, t));
  const rodada = async () => { if (!c.isConnected) return; r++; onde = Math.floor(rnd(3)); g.style.left = P(pos[onde]); B.forEach(b => b.className = 'cx sobe2'); info(`Rodada ${r} de 4: olha onde ele está!`); sfx.miau(1.2, .18); await wait(1100); B.forEach(b => b.className = 'cx'); await wait(420); g.style.opacity = 0; const v = 520 - r * 80, N = 3 + r * 2; for (let k = 0; k < N && c.isConnected; k++) { const a = Math.floor(rnd(3)), b = (a + 1 + Math.floor(rnd(2))) % 3; [pos[a], pos[b]] = [pos[b], pos[a]]; B.forEach(q => q.style.transitionDuration = v + 'ms'); poe(); sfx.clique(); await wait(v + 40); } if (!c.isConnected) return; pode = 1; info('Em qual caixa ele está?'); };
  B.forEach((b, i) => b.onclick = async () => { if (!pode) return; pode = 0; g.style.left = P(pos[onde]); g.style.opacity = 1; b.classList.add('sobe2'); if (i === onde) { ok++; sfx.pega(); sfx.miau(1.4, .2); info('Achou! Miau!'); } else { sfx.ops(); info('Ops! Ele estava em outra.'); await wait(500); B[onde].classList.add('sobe2'); } await wait(1200); if (r < 4) rodada(); else acaba(`Achou ${ok} de 4 vezes! ${ok === 4 ? 'Olhos de gato!' : 'Mágica pura!'}`, 12 + ok * 7, medalha(ok / 4, 1, .5)); }); poe(); rodada();
});
M.sorvete = mesa('sorvete', 'Vamos fazer o sorvete mais alto do Rio? Toque para soltar a bola bem em cima da outra!', (c, acaba, info) => {
  c.innerHTML = '<div class="torre"><div class="casq"></div></div><em class="solta"></em>'; const to = c.firstChild, sb = c.lastChild, W = c.clientWidth || 300, cor = ['#ff9cc4', '#8a5a3a', '#fff6e2', '#9fe3cb', '#ffd447', '#b06bea', '#5fd3ee']; let x = 0, t = 0, n = 0, vid = 3, ult = 0, cai = null, topo2 = 0; const tx = () => `${n} de 10 bolas · ${vid} ${vid === 1 ? 'chance' : 'chances'}`; info(tx()); const muda = () => { sb.style.background = cor[n % 7]; }; muda(); const base = 74, hh = 34, alt = c.clientHeight || 330, cabe = Math.max(0, Math.floor((alt - 206) / hh));
  const solta2 = e => { e.preventDefault(); if (cai || vid <= 0 || n >= 10) return; cai = { x, y: 26, v: 0 }; sfx.asa(); }; c.addEventListener('pointerdown', solta2);
  roda(c, dt => { t += dt; topo2 = lerp(topo2, Math.max(0, n - cabe) * hh, 1 - Math.exp(-6 * dt)); to.style.transform = `translateY(${topo2}px) rotate(${Math.sin(t * 1.6) * Math.min(n, 9) * .28}deg)`; if (!cai) { x = Math.sin(t * (1.7 + n * .13)) * W * .34; sb.style.transform = `translate(${x}px,26px)`; return; } cai.v += 1500 * dt; cai.y += cai.v * dt; const chao = alt - base - n * hh - 42 + topo2; sb.style.transform = `translate(${cai.x}px,${Math.min(cai.y, alt)}px)`; if (cai.y >= chao && !cai.err) { const d = cai.x - ult; if (Math.abs(d) < 40) { const b = el('u'); b.style.cssText = `left:calc(50% + ${cai.x}px);bottom:${base + n * hh}px;background:${cor[n % 7]};z-index:${n + 1}`; to.append(b); ult = cai.x; n++; cai = null; sfx.boing(); if (Math.abs(d) < 9) { sfx.pega(); info('Perfeito! ' + tx()); } else info(tx()); muda(); if (n >= 10) { vid = 0; acaba('Dez bolas! O sorvete mais alto do Rio!', 45, 'ouro'); } } else cai.err = 1; } else if (cai.y > alt + 40) { cai = null; vid--; sfx.splash(); info('Ploft! ' + tx()); if (vid <= 0) acaba(`${n} bolas de sorvete! ${n > 5 ? 'Que torre!' : 'Na próxima vai mais alto!'}`, 8 + n * 3, medalha(n / 10, 1, .6)); } });
});
M.pesca = mesa('pesca', 'Segure o dedo para descer o anzol e solte para subir. Cuidado com a bota velha!', (c, acaba, info) => {
  const cv = el('canvas'); c.append(cv); const W = c.clientWidth || 320, A = c.clientHeight || 340, q = Math.min(2, devicePixelRatio || 1); cv.width = W * q; cv.height = A * q; const x = cv.getContext('2d'); x.scale(q, q); x.lineJoin = x.lineCap = 'round'; const K = { sardinha: ['#8fc3ee', 1, 1, 60], laranja: ['#ff9d4a', 2, 1.15, 85], dourado: ['#ffd447', 5, 1.25, 150], baiacu: ['#b7e06a', 3, 1.3, 40], bota: ['#8a5a3a', 0, 1.2, 45] }; let F = [], y = 90, baixo = 0, pega = null, left = 35, pts = 0, sp = 0, txt = [], fim = 0; const top = 74, gato = new Image(); gato.src = catPic(catById.sardinha);
  c.addEventListener('pointerdown', e => { e.preventDefault(); baixo = 1; }); const sobe = () => { baixo = 0; }; for (const k of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(k, sobe);
  const peixe = (f, X, Y, rt = 0) => { const [cor, , s] = K[f.k]; x.save(); x.translate(X, Y); x.rotate(rt); x.scale(s * f.d, s); x.fillStyle = cor; x.strokeStyle = '#17121f'; x.lineWidth = 3; if (f.k === 'bota') { x.beginPath(); x.moveTo(-10, -18); x.lineTo(6, -18); x.lineTo(6, 2); x.lineTo(20, 6); x.lineTo(20, 15); x.lineTo(-10, 15); x.closePath(); x.fill(); x.stroke(); } else { x.beginPath(); x.moveTo(-14, 0); x.lineTo(-26, -10); x.lineTo(-26, 10); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.ellipse(0, 0, 18, f.k === 'baiacu' ? 15 : 10, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(9, -3, 4.500, 0, 7); x.fill(); x.fillStyle = '#17121f'; x.beginPath(); x.arc(10, -3, 2.300, 0, 7); x.fill(); } x.restore(); };
  roda(c, dt => { if (!fim) left -= dt; sp -= dt; if (sp < 0) { sp = rnd(.45, .95); const r = Math.random(), k = r < .4 ? 'sardinha' : r < .66 ? 'laranja' : r < .78 ? 'baiacu' : r < .9 ? 'bota' : 'dourado', d = Math.random() < .5 ? 1 : -1; F.push({ k, d, x: d > 0 ? -34 : W + 34, y: rnd(top + 55, A - 24) }); } const hx = W / 2; if (pega) y -= 330 * dt; else y += (baixo ? 230 : -260) * dt; y = clamp(y, top + 6, A - 14);
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; f.x += f.d * K[f.k][3] * dt; if (f.x < -50 || f.x > W + 50) { F.splice(i, 1); continue; } if (!pega && !fim && Math.hypot(f.x - hx, f.y - y) < 21) { pega = f; F.splice(i, 1); sfx.peixe(); } }
    if (pega && y <= top + 8) { const v = K[pega.k][1]; pts += v; txt.push({ t: v ? `+${v}` : 'BOTA VELHA!', l: 1 }); v ? sfx.pega() : sfx.ops(); pega = null; }
    x.fillStyle = '#bfe9ff'; x.fillRect(0, 0, W, top); x.fillStyle = '#49b5ee'; x.fillRect(0, top, W, A); x.fillStyle = '#2f86d8'; x.fillRect(0, A * .62, W, A); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= W; i += 8) x.lineTo(i, top + Math.sin(i * .06 + performance.now() * .003) * 4); x.stroke(); x.fillStyle = '#ff6b4a'; x.strokeStyle = '#17121f'; x.lineWidth = 4; x.beginPath(); x.moveTo(hx - 92, top - 20); x.lineTo(hx - 8, top - 20); x.lineTo(hx - 22, top + 8); x.lineTo(hx - 78, top + 8); x.closePath(); x.fill(); x.stroke(); if (gato.complete) x.drawImage(gato, hx - 84, 2, 62, 62); x.beginPath(); x.moveTo(hx - 34, top - 26); x.lineTo(hx, 14); x.stroke(); x.lineWidth = 2; x.beginPath(); x.moveTo(hx, 14); x.lineTo(hx, y); x.stroke(); x.lineWidth = 4; x.beginPath(); x.arc(hx - 5, y, 6, 0, 2.8); x.stroke();
    F.forEach(f => peixe(f, f.x, f.y)); if (pega) peixe(pega, hx, y + 14, -1.57 * pega.d); x.textAlign = 'center'; x.font = '34px Bangers, sans-serif'; txt = txt.filter(o => (o.l -= dt) > 0); txt.forEach(o => { x.lineWidth = 7; x.strokeText(o.t, hx, 60 + o.l * 30 + 20); x.fillStyle = '#ffd447'; x.fillText(o.t, hx, 60 + o.l * 30 + 20); }); info(`${pts} pontos · ${Math.max(0, Math.ceil(left))} segundos`); if (left <= 0 && !fim && !pega) { fim = 1; sfx.vence(); acaba(`${pts} pontos de pescaria! ${pts > 15 ? 'Rede cheia!' : 'O mar agradece!'}`, 12 + Math.min(33, pts * 2), pts >= 16 ? 'ouro' : pts >= 9 ? 'prata' : 'bronze'); } });
});

// ---------- por quadro ----------
export function updateGames(dt) {
  const s = G.save, v = nivel(s.xp); if (v.n > s.lv) { s.lv++; gifts.push({ lv: s.lv }); gT = Math.max(gT, G.t + 2.4); store(); }
  if (!s.des.length) desafios(); if (gifts.length && G.t > gT && !G.mission && !G.freeze && !G.drive && pl.st !== 'asa' && s.tut > 2) abrePresente(gifts.shift());
  if (pl.st === 'aviao' && !G.mission) offer('Pular!', 'asa', 1, () => { const y = pl.p.y, { x, z } = pl.p; stopDrive(); G.ui.toast('O aviãozinho voltou sozinho para o aeroporto.', 'aviao'); pl.p.set(x, y + 1, z); pl.v.y = 6; pl.on = false; pl.flap = 1; pow('GERÔNIMOOO!', pl.p); });
  else if (!G.drive && !G.mission && pl.st === 'livre' && G.aviao && G.aviao !== VAGA && near(VAGA.x, VAGA.z) < 6 && near(G.aviao.x, G.aviao.z) > 12) offer('Chamar o aviãozinho', 'aviao', .9, () => { estaciona(); pow('VRUUUM!', aviao.position, { dy: 1.5 }); sfx.puf(); });
  else if (!G.drive && !G.mission && pl.st === 'livre' && G.aviao && near(G.aviao.x, G.aviao.z) < 4.6 && Math.abs(pl.p.y - G.aviao.y) < 3) offer('Pilotar o aviãozinho', 'aviao', .5, () => { fum = pick(CONF); voar(null, 1); if (G.marca('dica', 'voo')) G.ui.caption('Arraste para cima para subir e para os lados para virar. Perto do chão aparece o botão Pousar!'); });
}
