// A história: O Espirro do Século. Seis capítulos; cada um traz um Bigode de Ouro e um dom novo para quem joga.
import { T, U, clamp, lerp, damp, angDiff, rnd, pick } from './ink.js';
import { H, PAV, SPOT, push, blocked, cylS, boxS, root, recorta } from './world.js';
import { G, store } from './state.js';
import { makePerson, makeCat, makeAirship, buildHero, BARAO, COATS } from './chars.js';
import { spawn, burst, pow, speak, confetti, SH, CONF } from './fx.js';
import { sky, updateSky } from './sky.js';
import { pl, mount, dismount, setFace, setPos } from './player.js';
import { addCat, addFish } from './cats.js';
import { offer, peds, vehs, poeVeiculo } from './life.js';
import { near, gy, part, kill, npcs, setTarget, setEvT, evStop, quitMission, spotNear, runner, bubble } from './play.js';
import { snd, say } from './audio.js';
import { sceneShot, heroPic, heroFace } from './snap.js';
import { open as folha, el, mk, ic } from './ui.js';
const V = (x, y, z) => new T.Vector3(x, y, z);

// ---------- quem é quem ----------
export const BAR = { id: 'barao', n: 'Barão Atchim', o: BARAO };
// Lencinho, o mordomo-caixa-de-lenço · mal: quando mostra quem é
export function caixaLenco(g, mal) {
  const c = mal ? '#5a4f8f' : '#8fd3ea', l = mal ? '#ff4d4d' : '#7df0ff'; g.box(0, .62, 0, 1, .74, .7, c); g.box(0, .34, 0, 1.03, .1, .73, '#fff'); g.box(0, .9, 0, 1.03, .1, .73, '#fff'); g.sph(0, 1, 0, .34, .05, .2, '#2b2a38', { seg: 12 });
  for (const [x, z, h, r] of [[-.12, 0, .44, .3], [.12, .05, .52, -.25], [0, -.07, .38, 0]]) g.cone(x, 1 + h / 2, z, .2, h, '#fffdf6', { seg: 6, rz: r });
  g.box(0, .63, .355, .74, .42, .04, '#2b2440'); for (const s of [-1, 1]) { g.sph(s * .17, .69, .385, .075, mal ? .05 : .1, .02, l, { seg: 9, fx: [13] }); if (mal) g.box(s * .17, .78, .39, .22, .045, .02, l, { rz: s * .45, fx: [13] }); g.cone(s * .1, .3, .38, .08, .18, '#e8433f', { rz: s * 1.57, seg: 5 }); g.sph(s * .26, .1, .04, .15, .1, .2, '#2b2a38', { seg: 8 }); g.sph(s * .56, .55, .05, .08, .16, .08, '#fff', { seg: 7 }); }
  g.tor(0, mal ? .5 : .57, .385, .08, .018, l, { rz: mal ? 0 : Math.PI, arc: Math.PI, seg: 8, fx: [13] });
}
export const LEN = { id: 'lencinho', n: 'Lencinho', get foto() { return G.fotoMovel('lencinho', { g: g => caixaLenco(g) }); } };
export const MAL = { id: 'lencinhomau', n: 'Lencinho', get foto() { return G.fotoMovel('lencinhomau', { g: g => caixaLenco(g, 1) }); } };
export const EU = {}, eu = () => ({ id: 'eu', n: G.save.name || 'Você', foto: heroFace(G.save.look) });
export const quem = id => npcs.find(n => n.id === id);
// Espirrobô: robô-faxineiro de nariz vermelho
export function espirrobo(g, c = '#b06bea', flor) {
  g.cyl(0, .16, 0, .42, .26, '#3b3457', { seg: 14 }); g.sph(0, .6, 0, .48, .5, .44, '#eef0fa', { seg: 14 }); g.tor(0, .42, 0, .46, .07, c, { rx: 1.57, seg: 18 }); g.sph(0, .72, .24, .33, .23, .22, '#2b2440', { seg: 12 });
  for (const s of [-1, 1]) { g.sph(s * .13, .77, .44, .055, .08, .02, flor ? '#8dffb0' : '#ffe25c', { seg: 7, fx: [13] }); g.bar([s * .42, .6, 0], [s * .62, .4, .16], .05, c); g.sph(s * .64, .38, .18, .09, .09, .09, c, { seg: 7 }); } g.sph(0, .62, .46, .1, .1, .1, '#ff5d5d', { seg: 8 });
  g.bar([0, 1.05, 0], [0, 1.32, 0], .03, '#3b3457'); if (flor) { for (let i = 0; i < 5; i++) g.sph(Math.sin(i * 1.257) * .11, 1.42 + Math.cos(i * 1.257) * .11, 0, .07, .07, .04, '#ff7bb0', { seg: 6 }); g.sph(0, 1.42, .03, .06, .06, .04, '#ffd447', { seg: 6 }); } else g.sph(0, 1.38, 0, .1, .1, .1, c, { seg: 8 });
}
export const robo = (c, s = 1, flor) => { const m = part(g => espirrobo(g, c, flor)); m.scale.setScalar(s); return m; };
// o Bigode de Ouro: um fio dourado enorme e brilhante
export const bigode = (s = 1) => { const m = part(g => { let p = [-.7, 0, 0]; for (let i = 1; i <= 6; i++) { const t = i / 6, q = [-.7 + t * 1.4, Math.sin(t * 3.14) * .22, 0]; g.bar(p, q, .07 - t * .035, '#ffcf4a', { seg: 7, fx: [13] }); p = q; } g.sph(-.7, 0, 0, .1, .1, .1, '#fff3b0', { seg: 7, fx: [13] }); }); m.scale.setScalar(s); return m; };
const brilha = (p, dt, n = 8) => { if (Math.random() < dt * n) spawn(SH.estrela, p.x + rnd(-.7, .7), p.y + rnd(-.3, .6), p.z + rnd(-.7, .7), { c: '#ffe25c', s: .22, vy: .8, g: 0, l: .7 }); };

// ---------- conversa em sequência ----------
export function cena(L, fim) { let i = 0; const vai = () => { if (i >= L.length) { fim && fim(); return; } const [q, t, b] = L[i++]; G.ui.dialog(q === EU ? eu() : q, t.replace('{n}', G.save.name || 'pinguinho de gente'), [[b || (i < L.length ? 'Próximo' : 'Bora!'), vai]]); }; vai(); }
export const conversa = f => prox => ({ start() { cena(typeof f === 'function' ? f() : f, prox); } });

// ---------- página de gibi: quadrinhos tirados do próprio mundo ----------
// Q: { h: hora, em: [x, y, z] de onde vem a luz, cam: [de, para, abertura], monta(add), t: legenda, b: balão, som: 1, cinza: 1 }
export function boneco(add, x, y, z, ry, pose, s = 1) { const h = buildHero(G.save.look), a = h.armL.rotation, b = h.armR.rotation; h.root.position.set(x, y, z); h.root.rotation.y = ry; h.root.scale.multiplyScalar(s); h.wingL.scale.setScalar(.01); h.wingR.scale.setScalar(.01); h.boia.visible = h.capa.visible = h.masc.visible = false; if (pose === 'viva') { a.z = -2.6; b.z = 2.6; } else if (pose === 'aponta') { a.z = -.8; b.x = -1.6; b.z = .1; } else if (pose === 'heroi') { a.z = -.9; b.x = -2.6; b.z = .4; } else { a.z = -.2; b.z = .2; } h.face.userData.set(pose === 'triste' ? 'uau' : pose ? 'feliz' : 'foco'); h.root.free = () => h.free(); return add(h.root); }
export function gibi(Q, fim, ult = 'Bora!') {
  const ren = G.renderer, h0 = sky.hour, fz = sky.frozen, cz = U.uGray.value, bg = G.scene.background, heroi = G.hero.root.visible, n = Q.length, land = innerWidth > innerHeight, col = land && n > 1 ? (n > 2 && n !== 4 ? 3 : 2) : 1, lin = Math.ceil(n / col), pw = (Math.min(land ? 900 : 560, innerWidth) - 24) / col, ph = (innerHeight - 110) / lin, W = 480, Hh = Math.round(clamp(W * ph / pw, 170, 760)), k = clamp(1.65 / (W / Hh), .62, 1.25), tmp = [], add = m => { G.scene.add(m); tmp.push(m); return m; };
  G.mode = 'intro'; G.input.x = G.input.y = 0; sky.frozen = true; G.scene.background = null; G.hero.root.visible = false;
  const pics = Q.map(q => { sky.hour = q.h; U.uGray.value = q.cinza ? .85 : 0; updateSky(0, V(...q.em), G.camera); recorta(q.em[0], q.em[2]); q.monta && q.monta(add); ren.shadowMap.needsUpdate = true; const p = sceneShot(q.cam[0], q.cam[1], W, Hh, (q.cam[2] || 50) * k); q.desfaz && q.desfaz(); tmp.forEach(kill); tmp.length = 0; return p; });
  sky.hour = h0; sky.frozen = fz; U.uGray.value = cz; G.scene.background = bg; G.hero.root.visible = heroi; recorta(G.camera.position.x, G.camera.position.z);
  const w = el('div', 'gibi hq'), g = el('div', 'quadros'), bt = mk('button', 'bt', '', () => vai()); g.style.gridTemplate = `repeat(${lin},minmax(0,1fr))/repeat(${col},minmax(0,1fr))`; w.append(g, bt); document.querySelector('#jogo').append(w); let i = -1;
  const vai = () => { i++; if (i >= n) { w.classList.add('sai'); setTimeout(() => w.remove(), 420); G.mode = 'jogo'; fim && fim(); return; } G.sfx.vira(); const q = Q[i], p = el('figure', 'quadro' + (q.som ? ' som' : '')); p.append(pics[i], el('figcaption', '', q.t)); if (q.b) p.append(el('b', '', q.b)); g.append(p); say(q.t + ' ' + (q.b || '')); bt.textContent = i < n - 1 ? 'Próximo' : ult; if (/TCHIM/.test(q.b || '')) G.sfx.atchim(); }; vai();
}
export const pagina = (Q, ult) => prox => ({ start() { gibi(Q(), prox, ult); } });

// ---------- motor dos capítulos ----------
export const CAP = [], RANK = ['Patinha Curiosa', 'Miado Valente', 'Bigode de Vento', 'Pata de Mola', 'Coração de Ímã', 'Asa de Luz', 'Lenda do Gatão'];
export const naHistoria = i => !!(G.mission && G.mission.historia && (i === undefined || G.mission.cap === i));
const dono = C => C.dono ? quem(C.dono) : null;
// cada etapa é prox => ({ start, upd, clean, text, max, n, area, livre, la: [x, z, raio, texto] }) · la: onde a etapa acontece
export function comeca(i, k0 = 0, replay) {
  const C = CAP[i]; if (G.mission) return; evStop(); let k = k0 - 1, E = null, foi = 0, tD = 0; const vai = () => { foi = 1; tD = 0; E.start && E.start(); };
  const prox = () => { if (G.mission !== m) return; if (E && E.clean && foi) E.clean(); setTarget(null); setEvT(null); G.cam.over = null; G.freeze = 0; G.miauAlvo = null; k++; foi = 0; if (!replay) { G.save.et = k; store(); } if (k >= C.et.length) { E = null; fecha(); return; } E = C.et[k](prox); if (!E.la) vai(); };
  const fecha = () => { m.clean(); G.mission = null; snd.mood = 'dia'; if (replay) { addFish(20); G.did('miss'); G.ui.toast('Capítulo completo de novo! +20', 'livro'); C.depois && C.depois(); } else evolui(i); };
  const m = { historia: 1, cap: i, busy: 1, npc: { id: 'historia', cd: 0 }, t: C.n, get etapa() { return E; }, get text() { return !E ? '' : foi ? E.text || '' : E.la[3]; }, get max() { return E && foi ? E.max : 0; }, get n() { return E ? E.n : 0; }, get area() { return E && foi ? E.area : null; }, get livre() { return !E || !E.area || !foi; },
    upd(dt) { if (!E) return; if (!foi) { const [x, z, r] = E.la; setTarget(x, gy(x, z), z); if (near(x, z) < r && pl.st !== 'aviao' && pl.st !== 'asa' && pl.st !== 'mergulho' && pl.st !== 'sub') { setTarget(null); vai(); } return; } if (E.dica && tD >= 0 && !document.querySelector('#faixa.on') && (tD += dt) > .4) { tD = -1; G.ui.caption(E.dica); } E.upd && E.upd(dt); },
    clean() { if (E && E.clean && foi) E.clean(); E = null; C.fecha && C.fecha(); G.domJa = 0; G.miauAlvo = null; G.cam.over = null; G.freeze = 0; setEvT(null); } };
  G.mission = m; C.abre && C.abre(); G.ui.banner(C.n, `Capítulo ${i + 1}`); prox();
}
function evolui(i) {
  const C = CAP[i], s = G.save; s.hist = Math.max(s.hist, i + 1); s.et = 0; s.miss++; G.did('miss'); addFish(C.peixes); store(); if (C.roupa) for (const id of C.roupa) if (!s.own.includes(id)) s.own.push(id); G.dress(); mundo(); G.sfx.vence(); confetti(pl.p, 90); G.pose = 'viva'; setFace('feliz', 3); setTimeout(() => { if (G.pose === 'viva') G.pose = null; }, 1900);
  setTimeout(() => { let f; const im = el('img', 'eu'); im.alt = ''; im.src = heroPic(s.look); const d = el('div', 'dom'); d.innerHTML = ic(C.dom[0]); const q = el('div'); q.append(el('b', '', C.dom[1]), el('span', '', C.dom[2])); d.append(q); const bg = el('div', 'bigodes'); for (let j = 0; j < 6; j++) bg.append(el('i', j <= i ? 'on' : '')); f = folha('premio evolui', [el('p', 'sub', `Capítulo ${i + 1} completo · +${C.peixes} peixinhos`), el('h2', '', 'Evolução!'), im, bg, el('p', 'rank', RANK[i + 1]), d, mk('button', 'bt', 'Uau!', () => { f(); if (C.depois) C.depois(); else avisa(); })], { close: false }); say(`Evolução! ${C.dom[1]}. ${C.dom[2]}`); }, 1500);
}
const falta = () => { const C = CAP[G.save.hist]; return C ? Math.max(0, C.min - G.save.cats.length) : 0; };
function avisa() { const C = CAP[G.save.hist]; if (!C) return; const f = falta(); G.ui.caption(f ? `Continua... Ache mais ${f} ${f > 1 ? 'gatinhos' : 'gatinho'} para abrir o capítulo ${G.save.hist + 1}!` : `Continua... ${C.quem} espera você ${C.onde}!`); }

// ---------- Supermiado: a onda dourada do primeiro dom ----------
let onda = null, ondaT = 9, ondaR = 7;
G.superMiau = () => { if (!G.dom(1)) return false; ondaR = G.dom(4) ? 10 : 7.5; ondaT = 0; onda.position.set(pl.p.x, pl.p.y + .15, pl.p.z); G.sfx.miau(.75, .34); setFace('lingua', .8); G.cam.shake = Math.max(G.cam.shake, .25); if (!G.miauAlvo) return false; pow('MIAAAU!', pl.p, { dy: 1.8, c: '#ffd447' }); G.miauAlvo(ondaR); return true; };
function updOnda(dt) { ondaT += dt * 2.4; onda.visible = ondaT < 1; if (!onda.visible) return; const k = 1 - (1 - ondaT) ** 2; onda.children.forEach((q, i) => { q.scale.setScalar(Math.max(.01, ondaR * k * (1 - i * .16))); q.position.y = i * .75; }); onda.userData.m.opacity = .85 * (1 - ondaT); }

// ---------- marcas da história no mundo ----------
let marco, fios = [];
export function buildHistoria() {
  const m = new T.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, depthWrite: false, side: T.DoubleSide }); onda = new T.Group(); onda.userData.m = m; for (let i = 0; i < 3; i++) { const q = new T.Mesh(new T.RingGeometry(.86, 1, 48), m); q.rotation.x = -Math.PI / 2; onda.add(q); } onda.visible = false; G.world.add(onda);
  marco = part(g => { for (let i = 0; i < 5; i++) g.cone(Math.sin(i * 1.257) * .3, Math.cos(i * 1.257) * .3, 0, .2, .42, '#ff5d9d', { rz: -i * 1.257, seg: 5, rz2: .12, fx: [13] }); g.sph(0, 0, 0, .27, .27, .16, '#ff5d9d', { seg: 10, fx: [13] }); g.sph(0, 0, .14, .12, .12, .06, '#fff', { seg: 8, fx: [13] }); }); marco.scale.setScalar(1.5); marco.visible = false; G.world.add(marco);
  // os seis fios: na fonte da praça e no rosto do Gatão do Alto
  const F = SPOT.praca, A = SPOT.corcovado, b = H(A.x, A.z) + 3.2; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, k = [0, 1, -1][i >> 1], f = part(g => { g.bar([F.x + s * .16, PAV + 3.44 + k * .05, F.z + .44], [F.x + s * 1.05, PAV + 3.5 + k * .24, F.z + .36], .035, '#ffcf4a', { seg: 6, fx: [13] }); g.at(A.x, b, A.z); g.box(s * 2.05, 7.8 + k * .35, 1.55, 2.3, .17, .17, '#ffcf4a', { rz: s * k * .2, ry: s * .4, fx: [13] }); g.off(); }); f.visible = false; root.add(f); fios.push(f); }
  CAP.forEach(C => C.monta && C.monta()); mundo();
}
// arruma o mundo conforme o capítulo (também no começo, ao recarregar e ao recomeçar do zero)
export function mundo() { fios.forEach((f, i) => { f.visible = i < G.save.hist; }); CAP.forEach((C, i) => C.mundo && C.mundo(G.save.hist > i)); }
G.arrumaHistoria = mundo;
export function updateHistoria(dt) {
  updOnda(dt); CAP.forEach(C => C.vive && C.vive(dt)); const s = G.save, C = CAP[s.hist], n = C && dono(C), f = falta(), pronto = !!C && !f && s.tut > 2; G.histTxt = !C || s.tut < 3 || G.emCasa() ? '' : f ? `Capítulo ${s.hist + 1}: ache mais ${f} ${f > 1 ? 'gatinhos' : 'gatinho'}` : `Capítulo ${s.hist + 1}: fale com ${C.quem}`; G.histP = pronto && !G.mission ? n : null; marco.visible = !!G.histP && near(n.x, n.z) < 120;
  if (marco.visible) { marco.position.set(n.x, n.y + 3.5 + Math.sin(G.t * 3) * .16, n.z); marco.rotation.y = G.t * 1.8; brilha(marco.position, dt, 5); }
  if (pronto && s.histAv !== s.hist && !G.mission && !G.ev && G.mode === 'jogo' && !G.emCasa() && !G.drive) { s.histAv = s.hist; store(); G.sfx.pega(); G.ui.banner(C.n, `Capítulo ${s.hist + 1}`, `${C.quem} chama você ${C.onde}!`); G.hint = { x: n.x, z: n.z, t: 60 }; }
  if (pronto && G.mode === 'jogo' && !G.mission && pl.st === 'livre' && near(n.x, n.z) < 3.6 && Math.abs(pl.p.y - n.y) < 4) offer(`Capítulo ${s.hist + 1}`, 'livro', .05, () => { const L = s.et > 0 && s.et < C.et.length ? [['Continuar', () => comeca(s.hist, s.et)], ['Do começo', () => comeca(s.hist)]] : [['Bora!', () => comeca(s.hist)], ['Agora não', null]]; G.ui.dialog(n, s.et > 0 ? 'Você voltou! Vamos continuar de onde paramos?' : C.chama, L); });
}

// ---------- tela "Minha história" ----------
G.ui.historia = () => {
  const s = G.save, L = el('div', 'caps'); let f; CAP.forEach((C, i) => {
    const ok = i < s.hist, agora = i === s.hist, r = el('div', 'capit' + (ok ? ' ok' : agora ? ' atual' : '')), t = el('div'), fl = falta(); r.append(el('strong', '', i + 1)); t.append(el('b', '', ok || agora ? C.n : 'Capítulo secreto')); t.append(el('span', '', ok ? `${C.dom[1]}: ${C.dom[2]}` : agora ? (fl ? `Ache mais ${fl} ${fl > 1 ? 'gatinhos' : 'gatinho'} para abrir.` : `${C.quem} espera você ${C.onde}.`) : `Abre depois do capítulo ${i}.`)); r.append(t);
    if (ok) r.append(mk('button', 'mais', 'De novo', () => { f(); if (G.mission) quitMission(); vaiAte(C, () => comeca(i, 0, 1)); })); else if (agora && !fl) r.append(mk('button', 'mais', 'Ir', () => { f(); if (G.mission) quitMission(); vaiAte(C); })); L.append(r); });
  G.livro2UI && G.livro2UI(L, () => f()); const bg = el('div', 'bigodes'); for (let j = 0; j < 6; j++) bg.append(el('i', j < s.hist ? 'on' : '')); f = folha('grande historia', [el('h2', '', 'Minha história'), el('p', 'rank', RANK[s.hist]), bg, el('p', 'dica', s.hist > 5 ? 'Você salvou a cidade! Os capítulos podem ser jogados de novo.' : 'Junte os seis Bigodes de Ouro do Gatão. Cada um traz um dom!'), L]);
};
// ---------- tela "Meus poderes": o que cada um faz e como usar ----------
G.ui.poderes = () => {
  const s = G.save, L = el('div', 'caps'), poe = (i, n, t, tem) => { const r = el('div', 'dom' + (tem ? '' : ' falta')), q = el('div'); r.innerHTML = ic(tem ? i : 'cadeado'); q.append(el('b', '', tem ? n : 'Poder secreto'), el('span', '', t)); r.append(q); L.append(r); }; let f;
  poe('asa', 'Mochila de asas', 'No ar, toque em pular de novo. Segure para planar.', 1);
  poe('focinho', 'Força do Roncador', s.ronc.ok ? 'Toque em pular e, no ar, toque na patinha amarela: PANCADA! Ela faz tudo pular e desenterra trufas. Escalar montanha também cansa menos.' : 'Alguém ronca dentro de um morro de Niterói. Vá até o fundo da caverna!', s.ronc.ok); if (s.ronc.ok) L.append(mk('button', 'bt leve', 'Treinar a pancada', () => { f(); G.treinaPancada(); }));
  poe('mergulho', 'Cauda de Sereia', s.gruta.ok ? 'Nade muito mais rápido e desça até 70 metros sem submarino.' : 'Uma gruta brilha no fundo do mar, perto do Pão de Açúcar.', s.gruta.ok);
  poe('estrela', 'Varinha Voadora', s.bruxa.ok ? 'Toque no botão da estrela, em cima do controle, para voar por aí quando quiser. A seta para cima sobe, a seta para baixo desce. No céu há estrelas para pegar!' : 'À noite, uma estradinha aparece no Bosque da Barra. No fim dela mora uma Bruxa...', s.bruxa.ok);
  CAP.forEach((C, i) => poe(C.dom[0], C.dom[1], i < s.hist ? C.dom[2] : `Termine o capítulo ${i + 1} da história.`, i < s.hist));
  const rl = el('div', 'rola'); rl.append(L); f = folha('grande historia', [el('h2', '', 'Meus poderes'), el('p', 'dica', 'Como usar cada um'), rl]);
};
function vaiAte(C, fim) { G.ui.pageTurn(() => { G.home(); const n = dono(C), x = n.x + Math.sin(n.ry) * 2, z = n.z + Math.cos(n.ry) * 2, q = { x, z }; push(q, .4, n.y + .1); setPos(q.x, gy(q.x, q.z, n.y + .5), q.z, n.ry + Math.PI); if (fim) setTimeout(() => { if (G.mode === 'jogo' && !G.mission) fim(); }, 700); }); }

// ---------- peças que se repetem ----------
// direção livre à frente da câmera, para o dirigível descer sem entrar em prédio
export function dirLivre(d) { const a0 = G.cam.yaw + Math.PI; for (let i = 0; i < 16; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .4; let ok = 1; for (let k = 2; k <= d && ok; k += 1.2) for (const y of [2, 5]) if (blocked(pl.p.x + Math.sin(a) * k, pl.p.y + y, pl.p.z + Math.cos(a) * k)) ok = 0; if (ok) return a; } return a0; }
export function tripulado() { const s = makeAirship(), man = makePerson(BARAO, 1.1), len = part(g => caixaLenco(g)); man.position.set(-.45, 1.55, .9); man.rotation.y = Math.PI / 2; len.position.set(.35, 1.62, -.7); len.rotation.y = Math.PI / 2; s.add(man, len); s.userData.man = man; return s; }
// o Barão desce de dirigível, conversa e vai embora
export const visita = (falas, o = {}) => prox => {
  let ship, a, t = 0, st = 0, y0; return { start() {
    if (pl.veh) dismount(0); G.freeze = 99; snd.mood = 'vilao'; if (o.em && near(...o.em) > 9) { setPos(o.em[0], gy(...o.em), o.em[1], 0); burst(SH.fumaca, pl.p, 10); } a = dirLivre(13); y0 = pl.p.y; ship = tripulado(); ship.rotation.y = a + Math.PI / 2; G.world.add(ship); pl.yaw = a; const s = Math.sin(a), c = Math.cos(a); G.cam.yaw = a + Math.PI; let L = 1; while (L > .3 && blocked(pl.p.x - s * 6.5 * L + c * 1.4, y0 + 2.6, pl.p.z - c * 6.5 * L - s * 1.4)) L -= .1; G.cam.over = (dt, q) => { const pt = innerHeight > innerWidth, k = (pt ? 6.5 : 5) * L; q.position.set(pl.p.x - s * k + c * 1.4, y0 + 2.6, pl.p.z - c * k - s * 1.4); q.lookAt(pl.p.x + s * 7, y0 + (pt ? 3 : 4.4), pl.p.z + c * 7); }; },
    upd(dt) {
      t += dt; G.freeze = 99; const k = st < 2 ? 1 - Math.min(1, t / 1.9) : 0, y = st < 2 ? 2.9 + k * k * 30 : 2.9 + t * t * 9; ship.position.set(pl.p.x + Math.sin(a) * 10, y0 + y, pl.p.z + Math.cos(a) * 10); ship.rotation.z = Math.sin(G.t * 1.6) * .03; ship.userData.man.swing.value = Math.sin(G.t * 9) * .5;
      if (st === 0 && t > 2) { st = 1; G.sfx.atchim(); pow('ATCHIM!', ship.position, { dy: 3, s: 52, c: '#c9b2f2' }); cena(falas, () => { st = 2; t = 0; o.vai && o.vai(ship); }); } else if (st === 2 && t > 1.6) prox(); }, clean() { kill(ship); } };
};
// solta um gatinho de uma bolha
export function estoura(m, k, p) { G.sfx.bolha(); G.sfx.miau(1.5, .14); pow('PLOC!', p, { dy: .3 }); burst(SH.gota, p, 9, { c: '#d9f6ff', y: 0 }); burst(SH.coracao, p, 6, { c: '#ff7bb0', y: 0 }); if (k) kill(k); kill(m); }
const NOMES = ['Bolinha', 'Tufão', 'Pudim', 'Faísca', 'Canjica', 'Paçoquinha', 'Mimoso', 'Zé Bigode'];
export const solta = s => { s.y0 = s.y1 = -99; }; // tira do caminho uma parede provisória

// ---------- capítulo 1: o Bigode de Ouro ----------
const pegadas = prox => {
  const P = [[-6, 6], [-6, -20], [10, -29], [24, -57]], fala = ['Pegadas de sabão. Que cheirinho de limpeza!', 'Uma rodinha passou por aqui...', 'Tem bolha até na Feirinha!']; let i = 0, m;
  return { text: 'Siga as pegadas de sabão', max: 4, get n() { return i; }, start() { m = part(g => { let a = [6, 9]; for (const b of P) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let k = .8; k < d; k += 1.5) { const x = lerp(a[0], b[0], k / d), z = lerp(a[1], b[1], k / d), s = Math.round(k / 1.5) % 2 ? .3 : -.3, X = x + Math.cos(r) * s, Z = z - Math.sin(r) * s, y = gy(X, Z) + .05; g.sph(X, y, Z, .26, .05, .34, '#c9f0ff', { seg: 8, ry: r, fx: [13] }); g.sph(X + .2, y + .06, Z + .2, .09, .09, .09, '#ffffff', { seg: 6, sl: 1, fx: [13] }); } a = b; } }); G.world.add(m); },
    upd(dt) { const p = P[i]; setTarget(p[0], gy(...p), p[1]); if (Math.random() < dt * 5) spawn(SH.gota, p[0] + rnd(-1, 1), gy(...p) + .4, p[1] + rnd(-1, 1), { vy: 1.4, g: -.3, c: '#d9f6ff', s: .25, l: 1.4 }); if (near(...p) > 2.8) return; if (++i < 4) { G.sfx.bolha(); pow('PISTA!', pl.p, { s: 38 }); speak(fala[i - 1], () => pl.p, { dy: 2, who: 'eu' }); setFace('foco', 1.4); } else prox(); }, clean() { kill(m); } };
};
const fujao = prox => {
  let m, b, f, h = 0; return { text: 'Encoste três vezes no Espirrobô!', dica: 'O Espirrobô levou o Bigode! Corra e encoste nele três vezes.', max: 3, get n() { return h; }, start() { const s = spotNear(8, 13); m = new T.Group(); m.add(robo('#b06bea', 1.25)); b = bigode(.9); b.position.y = 2.1; m.add(b); G.world.add(m); snd.mood = 'acao'; pow('ARRÁ!', { x: s.x, y: s.y, z: s.z }, { s: 56 }); G.sfx.boing(); f = runner(m, s.x, s.z, 6.7, 3, () => 1); G.cam.yaw = Math.atan2(pl.p.x - s.x, pl.p.z - s.z); }, upd(dt) { b.rotation.y += dt * 4; brilha(m.position, dt); const r = f(dt), v = m.position; if (near(v.x, v.z) < 1.75 && !this.cd) { this.cd = 1.1; h = Math.min(3, h + 1); } this.cd = Math.max(0, (this.cd || 0) - dt); if (r) { h = 3; pow('PEGUEI!', v, { s: 58 }); confetti(v, 40); G.sfx.pega(); prox(); } }, clean() { kill(m); } };
};
const treinoMiau = prox => {
  const L = []; let n = 0; return { text: 'Solte o Supermiado perto das bolhas!', max: 6, get n() { return n; }, start() {
    G.domJa = 1; snd.mood = 'acao'; G.ui.caption('O Bigode de Ouro brilhou! Você ganhou o Supermiado!'); burst(SH.estrela, pl.p, 30, { c: '#ffd447', up: 9 }); G.sfx.pega(); for (let i = 0; i < 6; i++) { const s = spotNear(5, 17), m = new T.Group(), k = makeCat(COATS[i % COATS.length], .8); k.position.y = -.35; m.add(k, bubble(.95)); m.position.set(s.x, s.y + 9, s.z); G.world.add(m); L.push({ m, k, s, h: rnd(3.3, 4.4), p: rnd(6) }); }
    G.miauAlvo = R => { for (let i = L.length - 1; i >= 0; i--) { const o = L[i], p = o.m.position; if (near(p.x, p.z) > R) continue; estoura(o.m, o.k, p); L.splice(i, 1); addCat({ n: NOMES[n], c: COATS[n % COATS.length], q: '' }, p.x, o.s.y, p.z, 'passeia', { stray: 1 }); n++; addFish(2); } if (!L.length) setTimeout(() => G.miauAlvo && prox(), 900); }; },
    upd(dt) { let b = null, bd = 1e9; for (const o of L) { const p = o.m.position; p.y = damp(p.y, o.s.y + o.h + Math.sin(G.t * 1.5 + o.p) * .4, 1.2, dt); o.m.rotation.y += dt; o.k.swing.value = Math.sin(G.t * 8) * .5; const d = near(p.x, p.z); if (d < bd) { bd = d; b = p; } } if (b) setTarget(b.x, b.y - 3, b.z); }, clean() { L.forEach(o => { kill(o.k); kill(o.m); }); } };
};
const yG = () => H(SPOT.corcovado.x, SPOT.corcovado.z);
const lenda = () => { const y = yG(); return [
  { h: 17, em: [-10, y, -230], cam: [[-15, y + 10.5, -209], [-10, y + 10.6, -230], 46], monta(add) { fiosDeOuro(add, y); }, t: 'O Gatão do Alto tinha seis Bigodes de Ouro.', b: 'Eles faziam a cidade inteira ronronar.' },
  { h: 18, em: [15, 1, 20], cam: [[15, 3, 27], [15, 4.6, 14], 54], monta(add) { const s = add(tripulado()); s.position.set(19.4, 4.6, 14); s.scale.setScalar(.6); s.rotation.y = 1.2; const b = add(makePerson({ ...BARAO, br: [1.3, 1.3] }, 1.5)); b.position.set(12.4, PAV, 19.5); b.rotation.y = .5; b.rotation.x = .16; for (let i = 0; i < 6; i++) { const w = add(bigode(1.1)); w.position.set(14.6 + (i % 3) * 1.5, 3.2 + Math.floor(i / 3) * 1.9 + (i % 2) * .5, 18.5); w.rotation.z = .5 - i * .4; } }, t: 'O espirro do Barão soprou todos eles para longe!', b: 'AAA... TCHIM!', som: 1 },
  { h: 9, em: [15, 1, 9], cam: [[15.7, PAV + 1, 11.5], [15.1, PAV + 1.05, 9], 46], monta(add) { boneco(add, 15, PAV, 9, .1, 'heroi'); const b = add(bigode(.6)); b.position.set(15.4, PAV + 2.05, 9.1); }, t: 'Cada Bigode guarda um dom de gato. Quem juntar os seis salva a cidade!', b: 'Deixa comigo!' }]; };
export function fiosDeOuro(add, y) { add(part(g => { g.at(SPOT.corcovado.x, y + 3.2, SPOT.corcovado.z); for (const s of [-1, 1]) for (const k of [-1, 0, 1]) g.box(s * 2.05, 7.8 + k * .35, 1.55, 2.3, .17, .17, '#ffcf4a', { rz: s * k * .2, ry: s * .4, fx: [13] }); })); }
CAP.push({ n: 'O Bigode de Ouro', min: 1, dono: 'jurema', quem: 'Dona Jurema', onde: 'na Praça dos Miados', peixes: 40, chama: 'Que bom que você veio! Tenho um segredo muito, muito antigo para contar.', dom: ['pata', 'Supermiado', 'Aperte a patinha: seu miado vira uma onda dourada!'], et: [
  pagina(lenda, 'E agora?'),
  prox => conversa([[quem('jurema'), 'Hoje cedo caiu um Bigode de Ouro aqui na praça. Mas alguém passou, limpou tudo e sumiu com ele!'], [quem('jurema'), 'Só sobraram pegadas... de sabão! Vai atrás delas?', 'Deixa comigo!']])(prox),
  pegadas, fujao,
  visita([[BAR, 'AAA... TCHIM! Quem é esse pinguinho de gente mexendo no meu robô?'], [LEN, 'Seu lenço, senhor Barão. O chão também já foi limpo. Por enquanto.'], [EU, 'Esse Bigode é do Gatão! Devolve os gatinhos!', 'Devolve!'], [BAR, 'Nunca! Gato me faz espirrar. Vou juntar os Bigodes e construir a máquina do maior espirro do século!'], [BAR, 'Um espirro só... e nenhum gato na cidade! Lencinho, solte as bolhas!', 'Essa não!']], { em: [15, 12] }),
  treinoMiau,
  prox => conversa([[quem('jurema'), 'Que miado! O primeiro Bigode voltou para o rosto do Gatão. Olhe a fonte da praça: ele brilha ali também!'], [quem('jurema'), 'Faltam cinco. E tome cuidado com aquele Lencinho... ele limpa demais para o meu gosto.', 'Pode deixar!']])(prox)] });

// ---------- capítulo 2: o Narizmóvel ----------
export function narizGeo(g) {
  g.box(0, .55, -.1, 1.7, .5, 3.4, '#7a4fc4'); g.sph(0, .72, 1.1, .82, .34, .8, '#7a4fc4', { seg: 12 }); g.sph(0, .72, -1.5, .8, .3, .6, '#7a4fc4', { seg: 12 }); g.box(0, .8, -.3, 1.25, .2, 1.3, '#ffd447'); g.box(0, 1.08, -.95, 1.25, .6, .2, '#ffd447'); g.box(0, 1.12, .5, 1.4, .5, .06, '#bfe9f5', { rx: -.4 }); g.tor(0, 1.02, .28, .16, .03, '#2b2a38', { rx: -.6, seg: 12 });
  g.sph(0, .82, 1.95, .44, .46, .5, '#fbb9a0', { seg: 14 }); for (const s of [-1, 1]) { g.sph(s * .26, .66, 2.05, .24, .2, .26, '#fbb9a0', { seg: 10 }); g.sph(s * .2, .56, 2.26, .09, .07, .05, '#5b2a42', { seg: 7 }); g.sph(s * .52, 1.05, 1.5, .16, .2, .1, '#fff6c9', { seg: 8, fx: [4] }); for (const z of [1.05, -1.25]) { g.cyl(s * .86, .36, z, .37, .26, '#2b2a38', { rz: 1.57, seg: 16 }); g.cyl(s * .88, .36, z, .17, .28, '#ffd447', { rz: 1.57, seg: 10 }); } g.bar([s * .1, .58, 2.12], [s * .75, .5, 1.95], .07, '#8a5bd0', { seg: 6 }); }
  g.cyl(-.6, 1.35, -1.55, .12, .8, '#cfd6e6', { seg: 8 }); g.cyl(-.6, 1.8, -1.55, .3, .06, '#2b2440', { seg: 12 }); g.cyl(-.6, 2, -1.55, .2, .36, '#2b2440', { seg: 12 });
}
const perseguicao = prox => {
  const W = [[0, 100], [-40, 102], [-80, 100], [-122, 104], [-118, 113], [-75, 115.5], [-30, 113], [10, 113], [60, 112], [92, 108], [80, 101], [40, 102]], QUEIXA = ['Ei! Eu acabei de lavar!', 'Meu para-choque de nariz!', 'Mais rápido, Lencinho!', 'Ai, minha cartola!'], L = []; let car, man, v, i = 0, x = 26, z = 102, y = 1, yaw = -Math.PI / 2, sp = 0, h = 0, inv = 0, cd = 3, esc = 0, lon = 0;
  return { get text() { return pl.veh ? 'Encoste no Narizmóvel!' : 'Suba num veículo e vá atrás!'; }, max: 4, get n() { return h; }, la: [48, 96, 26, 'Volte para a praia da Gigi'], start() {
    car = part(narizGeo); man = makePerson({ ...BARAO, senta: 1 }, 1); man.position.set(0, .42, -.45); car.add(man); G.world.add(car); if (pl.veh) dismount(0); v = poeVeiculo('buggy', 40, 101, yaw); mount(v); G.cam.yaw = pl.yaw + Math.PI; G.cam.pitch = .25; G.ui.count(); G.freeze = 2.4; snd.mood = 'acao'; },
    upd(dt) {
      const d = near(x, z); inv -= dt; cd -= dt; if (G.freeze <= 0) {
        const p = W[i]; if (Math.hypot(p[0] - x, p[1] - z) < 5) i = (i + 1) % W.length; yaw += clamp(angDiff(yaw, Math.atan2(p[0] - x, p[1] - z)), -1, 1) * dt * 3.2; sp = damp(sp, inv > 0 ? 28 : d < 9 ? 19.5 : d < 20 ? 17.5 : d < 40 ? 12 : 4, 2, dt); const q = { x: x + Math.sin(yaw) * sp * dt, z: z + Math.cos(yaw) * sp * dt }; push(q, 1, y + .1, 1.5); x = q.x; z = q.z; }
      y = damp(y, gy(x, z), 10, dt); car.position.set(x, y + Math.abs(Math.sin(G.t * 11)) * .05, z); car.rotation.set(0, yaw + (inv > 1.6 ? Math.sin(G.t * 26) * .5 : 0), 0); setTarget(x, y, z); if (sp > 8 && Math.random() < dt * 22) spawn(SH.gota, x - Math.sin(yaw) * 2, y + .5, z - Math.cos(yaw) * 2, { vy: 2, vx: rnd(-1, 1), vz: rnd(-1, 1), g: 1, c: ['#d9f6ff', '#fff'][Math.floor(rnd(2))], s: .4, l: 1.1 });
      for (const q of peds) if (q.k && !(q.pulo > 0) && Math.hypot(q.x - x, q.z - z) < 3.2) { q.pulo = .5; q.lx = Math.cos(yaw) * 6; q.lz = -Math.sin(yaw) * 6; }
      if (cd < 0 && d < 34 && inv < 1) { cd = rnd(1.3, 2); const t = Math.random() < .3, m = part(g => { if (t) { g.cyl(0, .05, 0, 1, .06, '#ffd447', { seg: 18, fx: [13] }); g.cone(0, .12, .25, .5, .7, '#ff7a5c', { rx: 1.57, seg: 3, fx: [13] }); } else { g.sph(0, .03, 0, 1.7, .07, 1.5, '#bfe9f5', { seg: 16, fx: [13] }); for (let k = 0; k < 6; k++) g.sph(Math.sin(k * 2.3) * 1.1, .14, Math.cos(k * 1.9) * .9, .2, .18, .2, '#ffffff', { seg: 7 }); } }), X = x - Math.sin(yaw) * 2.6, Z = z - Math.cos(yaw) * 2.6; m.position.set(X, gy(X, Z) + .03, Z); m.rotation.y = yaw; G.world.add(m); L.push({ m, t, x: X, z: Z, l: 11 }); }
      for (let k = L.length - 1; k >= 0; k--) { const o = L[k]; o.l -= dt; if (near(o.x, o.z) < 1.9 && Math.abs(pl.p.y - o.m.position.y) < 1.4) { if (o.t) { G.pow.turbo = Math.max(G.pow.turbo, 2.4); G.sfx.pega(); pow('VRUUUM!', pl.p, { dy: 1.6 }); } else if (esc <= 0) { esc = .75; G.sfx.ops(); pow('ESCORREGA!', pl.p, { dy: 1.6, c: '#bfe9f5' }); setFace('uau', .9); } o.l = 0; } if (o.l <= 0) { kill(o.m); L.splice(k, 1); } }
      if (esc > 0) { esc -= dt; pl.yaw += dt * 8.4; pl.sp *= Math.exp(-dt * 1.6); }
      if (d < (pl.veh ? 4.3 : 2.6) && inv <= 0 && Math.abs(pl.p.y - y) < 2.4 && G.freeze <= 0) { h++; inv = 2.6; pl.sp *= .55; pow('POF!', { x, y, z }, { dy: 1.6, s: 60 }); G.sfx.pof(); G.sfx.atchim(); G.cam.shake = .6; addFish(4); burst(SH.estrela, { x, y, z }, 16, { c: '#ffd447' }); if (h < 4) speak(QUEIXA[h - 1], () => car.position, { dy: 2.8, who: car }); else { confetti({ x, y, z }, 50); pow('CAPOTOU... DE FININHO!', { x, y, z }, { dy: 2.5 }); prox(); return; } }
      lon = !pl.veh && Math.hypot(v.x - pl.p.x, v.z - pl.p.z) > 9; if (lon && pl.st === 'livre') offer('Chamar o buggy', 'roda', .3, () => { v.x = pl.p.x + 2; v.z = pl.p.z; v.y = gy(v.x, v.z); v.mesh.position.set(v.x, v.y, v.z); mount(v); G.cam.yaw = pl.yaw + Math.PI; }); },
    clean() { kill(man); kill(car); L.forEach(o => kill(o.m)); if (pl.veh === v) dismount(0); const k = vehs.indexOf(v); if (k >= 0) vehs.splice(k, 1); kill(v && v.m); } };
};
const arrancada = prox => {
  let s, b, x, z, y = 9, dir, d0; return { text: 'Corra sem parar e pegue o Bigode!', dica: 'Corra sem parar! O Turbo acende sozinho. O Bigode está preso na corda!', la: [-15, 104, 140, 'Volte para a praia da Gigi'], start() {
    G.domJa = 2; if (pl.veh) dismount(0); snd.mood = 'acao'; G.ui.caption('O Bigode piscou para você: agora você tem o Turbo!'); burst(SH.estrela, pl.p, 30, { c: '#ffd447', up: 9 }); G.sfx.pega(); dir = pl.p.x > -15 ? -1 : 1; x = pl.p.x + dir * 15; z = clamp(pl.p.z, 98, 104); s = tripulado(); s.rotation.y = dir * Math.PI / 2; s.add(part(g => g.bar([0, .6, 0], [0, -4.4, 0], .05, '#c98f58', { seg: 5 }))); b = bigode(1.2); b.position.y = -4.6; s.add(b); G.world.add(s); G.cam.yaw = Math.atan2(-dir, 0); d0 = 0; },
    upd(dt) { d0 += dt; const d = near(x, z); x += dir * (d0 < 1 ? 3 : d > 45 ? 3 : 9.3) * dt; if (x < -124) dir = 1; else if (x > 94) dir = -1; z = damp(z, 101, .6, dt); s.rotation.y += angDiff(s.rotation.y, dir * Math.PI / 2) * Math.min(1, dt * 2); y = damp(y, 5.8, 1.4, dt); s.position.set(x, gy(x, z) + y + Math.sin(G.t * 1.6) * .15, z); b.rotation.y += dt * 4; brilha({ x, y: s.position.y - 4.6, z }, dt, 14); setTarget(x, gy(x, z), z); if (d < 1.9 && y < 6.6) { confetti(pl.p, 50); G.sfx.pega(); pow('PEGUEI!', pl.p, { s: 60 }); prox(); } }, clean() { kill(s); } };
};
let narizV = null;
CAP.push({ n: 'O Narizmóvel', min: 4, dono: 'gigi', quem: 'Gigi Rodinha', onde: 'na orla da praia', peixes: 50, chama: 'Você viu aquilo? Um carro com um NARIZ gigante passou voando por mim! E tinha um Bigode de Ouro pendurado!', dom: ['picole', 'Bigode Turbo', 'Corra sem parar e deixe um rastro de patinhas douradas!'], et: [
  pagina(() => [{ h: 10.5, em: [30, 1, 100], cam: [[22.5, 2.6, 104.5], [29.5, 1.7, 100], 48], monta(add) { const c = add(part(narizGeo)); c.position.set(30, H(30, 100), 100); c.rotation.y = -1.1; const m = add(makePerson({ ...BARAO, senta: 1 }, 1)); m.position.set(30, H(30, 100) + .42, 100); m.rotation.y = -1.1; const b = add(bigode(1)); b.position.set(30.8, 3.6, 100.6); }, t: 'O Barão tem um carro novo. E ele espirra!', b: 'VRUUUM... TCHIM!', som: 1 }], 'Atrás dele!'),
  prox => conversa([[quem('gigi'), 'Ele está dando voltas na areia, só para se exibir! Pega o meu buggy e encosta nele quatro vezes.'], [quem('gigi'), 'Fuja das poças de sabão e passe por cima dos botões amarelos. Eles dão um empurrãozinho!', 'Acelera!']])(prox),
  perseguicao,
  visita([[LEN, 'O senhor dirige muito bem, senhor Barão. Para uma lesma.'], [BAR, 'Silêncio, Lencinho! Cof... sabe, quando eu era pequeno, eu corria assim com o meu... com o meu... ATCHIM!'], [EU, 'Com o seu o quê?', 'Com quem?'], [BAR, 'Com NINGUÉM! Para o dirigível! E o Bigode vai na corda!', 'Volta aqui!']]),
  arrancada,
  prox => conversa([[quem('gigi'), 'Você passou por mim feito um cometa! E olha só: ele largou o Narizmóvel na areia. Agora é seu!'], [quem('gigi'), 'O Barão ia falar de alguém e engasgou, né? Aí tem coisa...', 'Também acho!']])(prox)],
  mundo(ok) { if (ok && !narizV) narizV = poeVeiculo('nariz', 58, 88, -1.4); else if (!ok && narizV) { if (pl.veh === narizV) dismount(0); vehs.splice(vehs.indexOf(narizV), 1); kill(narizV.m); narizV = null; } } });

// ---------- capítulo 3: a fábrica no estádio ----------
export const EST = { x: -58, z: -446 }; const EY = PAV + .05, ENTRA = [-58, -430.5];
const furtivo = prox => {
  const CX = [[-9, 5.5, 5, 1.5], [9, 5.5, 5, 1.5], [0, .5, 1.6, 6], [-11, -3, 1.5, 5], [11, -3, 1.5, 5], [0, -7, 6, 1.5]], AL = [[-16.5, -7], [16.5, -7], [0, -12.6]], RO = [[[-14, 9.4], [14, 9.4], 3.2], [[-5.6, 2.8], [-5.6, -10], 2.6], [[5.6, -10], [5.6, 2.8], 2.6], [[-15, 1], [-15, -4], 1.8], [[15, -4], [15, 1], 1.8]], S = [], L = [], R = []; let g0, n = 0, pego = 0, de, bo;
  return { text: 'Desligue as alavancas. Fuja da luz!', dica: 'Desligue as três alavancas, mas não passe na luz dos robôs!', max: 3, get n() { return n; }, area: [EST.x, EST.z, 50], la: [ENTRA[0], ENTRA[1] + 22, 9, 'Vá até o estádio Miaucanã'], start() {
    if (pl.veh) dismount(0); snd.mood = 'vilao'; setPos(ENTRA[0], EY, ENTRA[1], Math.PI); G.cam.pitch = .62; g0 = part(g => { for (const [a, b, w, d] of CX) { const x = EST.x + a, z = EST.z + b; g.bot(x, EY, z, w, 1.9, d, '#c98f58'); g.box(x, EY + 1.9, z, w + .1, .14, d + .1, '#8a5a3a'); g.box(x, EY + .95, z, w + .06, .16, d + .06, '#b06bea'); } }); G.world.add(g0); for (const [a, b, w, d] of CX) S.push(boxS(EST.x + a, EST.z + b, w, d, EY - .5, EY + 2));
    for (const [a, b] of AL) { const m = part(g => { g.bot(0, 0, 0, 1.1, 1.1, .7, '#5a4f8f'); g.sph(0, .7, .36, .2, .2, .06, '#ff4d4d', { seg: 9, fx: [13] }); g.bar([0, 1.1, 0], [.35, 1.8, 0], .07, '#cfd6e6'); g.sph(.35, 1.85, 0, .16, .16, .16, '#ff5d5d', { seg: 8 }); }); m.position.set(EST.x + a, EY, EST.z + b); G.world.add(m); L.push({ m, x: EST.x + a, z: EST.z + b, on: 1 }); }
    for (const [a, b, sp] of RO) { const m = robo('#ff7a5c', 1.35), ge = new T.CircleGeometry(7, 14, -.42, .84); ge.rotateX(-Math.PI / 2); ge.rotateY(-Math.PI / 2 + Math.PI); const c = new T.Mesh(ge, new T.MeshBasicMaterial({ color: '#ffe25c', transparent: true, opacity: .42, depthWrite: false })); G.world.add(m, c); R.push({ m, c, a, b, sp, k: 0, dir: 1, x: EST.x + a[0], z: EST.z + a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), gira: 0, tonto: 0, v: 0 }); }
    G.miauAlvo = Q => { for (const r of R) if (Math.hypot(r.x - pl.p.x, r.z - pl.p.z) < Q) { r.tonto = 5; pow('ZONZO!', r, { dy: 2, s: 30, c: '#c9b2f2' }); G.sfx.alien(); } }; G.ui.caption('Dica: o Supermiado deixa os Espirrobôs zonzos!'); },
    upd(dt) {
      if (pego > 0) { pego -= dt; const k = 1 - clamp(pego / 1.5, 0, 1); G.freeze = .2; pl.v.set(0, 0, 0); pl.on = false; pl.p.set(lerp(de.x, ENTRA[0], k), lerp(de.y, EY, k) + Math.sin(k * Math.PI) * 5, lerp(de.z, ENTRA[1], k)); bo.position.set(pl.p.x, pl.p.y + .8, pl.p.z); if (pego <= 0) { kill(bo); bo = null; pl.on = true; pl.p.y = EY; G.sfx.bolha(); pow('PLOC!', pl.p); R.forEach(r => { r.v = 0; }); } }
      for (const r of R) {
        r.tonto -= dt; const A = r.dir > 0 ? r.b : r.a, gx = EST.x + A[0], gz = EST.z + A[1]; r.y = EY; if (r.tonto > 0) { r.yaw += dt * 5; if (Math.random() < dt * 6) spawn(SH.estrela, r.x + rnd(-.5, .5), EY + 2, r.z + rnd(-.5, .5), { c: '#ffd447', s: .25, g: 1, l: .6 }); } else { const al = Math.atan2(gx - r.x, gz - r.z), d = angDiff(r.yaw, al); r.yaw += clamp(d, -dt * 2.6, dt * 2.6); if (Math.abs(d) < .15) { r.x += Math.sin(r.yaw) * r.sp * dt; r.z += Math.cos(r.yaw) * r.sp * dt; } if (Math.hypot(gx - r.x, gz - r.z) < .3) r.dir *= -1; }
        r.m.position.set(r.x, EY, r.z); r.m.rotation.y = r.yaw; r.c.visible = r.tonto <= 0; r.c.position.set(r.x, EY + .07, r.z); r.c.rotation.y = r.yaw; const dx = pl.p.x - r.x, dz = pl.p.z - r.z, d = Math.hypot(dx, dz); let ve = pego <= 0 && r.tonto <= 0 && d < 7 && Math.abs(angDiff(r.yaw, Math.atan2(dx, dz))) < .44 && pl.p.y < EY + 2.6; if (ve) for (let k = 1; k < 8; k++) if (blocked(r.x + dx * k / 8, EY + 1, r.z + dz * k / 8)) ve = false;
        r.v = ve ? r.v + dt * 2.4 : Math.max(0, r.v - dt * 2); r.c.material.color.set(r.v > .05 ? '#ff5d5d' : '#ffe25c'); if (ve && r.v < dt * 3) { pow('?', r, { dy: 2.2, s: 44, c: '#fff' }); G.sfx.ops(); }
        if (r.v >= 1) { r.v = 0; pego = 1.5; de = pl.p.clone(); bo = bubble(1.2); G.world.add(bo); G.sfx.atchim(); pow('TE PEGUEI!', r, { dy: 2.2, s: 50 }); setFace('uau', 1.6); } }
      let b = null, bd = 1e9; for (const o of L) if (o.on) { const d = near(o.x, o.z); if (d < bd) { bd = d; b = o; } if (d < 2.2) offer('Desligar', 'cadeado', .01, () => { o.on = 0; n++; o.m.rotation.z = .12; kill(o.m); o.m = part(g => { g.bot(0, 0, 0, 1.1, 1.1, .7, '#5a4f8f'); g.sph(0, .7, .36, .2, .2, .06, '#6fff9a', { seg: 9, fx: [13] }); g.bar([0, 1.1, 0], [-.35, 1.8, 0], .07, '#cfd6e6'); g.sph(-.35, 1.85, 0, .16, .16, .16, '#43b86a', { seg: 8 }); }); o.m.position.set(o.x, EY, o.z); G.world.add(o.m); G.sfx.pega(); pow('CLIQUE!', pl.p, { dy: 1.8 }); burst(SH.estrela, pl.p, 14, { c: '#8dffb0' }); addFish(5); if (n > 2) setTimeout(() => G.miauAlvo && prox(), 700); }); } if (b) setTarget(b.x, EY, b.z); },
    clean() { kill(g0); L.forEach(o => kill(o.m)); R.forEach(r => { kill(r.m); r.c.geometry.dispose(); r.c.removeFromParent(); }); S.forEach(solta); kill(bo); } };
};
const chefe = prox => {
  let m, li, st = 'mira', t = 0, h = 0, x = EST.x, z = EST.z - 6, yaw = 0, toc = 0; const AX = 19.5, AZ = 14;
  return { text: 'Desvie! Faça ele bater na parede', dica: 'Ele só corre em linha reta! Saia da frente e deixe ele bater na parede.', max: 3, get n() { return h; }, area: [EST.x, EST.z, 50], la: [ENTRA[0], ENTRA[1] + 6, 26, 'Volte para o Miaucanã'], start() {
    if (pl.veh) dismount(0); snd.mood = 'acao'; if (Math.hypot((pl.p.x - EST.x) / AX, (pl.p.z - EST.z) / AZ) > 1.05) setPos(ENTRA[0], EY, ENTRA[1] - 3, Math.PI); m = part(g => { espirrobo(g, '#e8433f'); g.cone(-.3, 1.1, 0, .12, .4, '#ffcf4a', { rz: .4, seg: 6 }); g.cone(.3, 1.1, 0, .12, .4, '#ffcf4a', { rz: -.4, seg: 6 }); }); m.scale.setScalar(3.4); G.world.add(m); li = part(g => { for (let i = 0; i < 6; i++) g.box(0, .05, 2 + i * 2.1, 2.2, .04, .9, '#ff5d5d', { sl: 1, fx: [13] }); }); G.world.add(li); G.ui.banner('Espirrobô Chefe!', 'Cuidado!'); G.cam.shake = 1; G.sfx.trovao(); G.miauAlvo = () => { G.ui.toast('Ele é grande demais para ficar zonzo!', 'pata'); }; },
    upd(dt) {
      t += dt; toc -= dt; const a = Math.atan2(pl.p.x - x, pl.p.z - z); let trem = 0; if (st === 'mira') { yaw += angDiff(yaw, a) * Math.min(1, dt * (t < 1.1 ? 5 : 0)); trem = Math.sin(G.t * 40) * .06; if (t > 1.65 - h * .2) { st = 'corre'; t = 0; G.sfx.apito(); pow('VRUUUM!', { x, y: EY, z }, { dy: 3 }); } }
      else if (st === 'corre') { const v = 19 + h * 2; x += Math.sin(yaw) * v * dt; z += Math.cos(yaw) * v * dt; if (Math.random() < dt * 30) spawn(SH.fumaca, x, EY + .3, z, { s: .5, g: -1, l: .6 }); if (Math.hypot((x - EST.x) / AX, (z - EST.z) / AZ) > 1 && t > .25) { const k = 1 / Math.hypot((x - EST.x) / AX, (z - EST.z) / AZ); x = EST.x + (x - EST.x) * k; z = EST.z + (z - EST.z) * k; st = 'bateu'; t = 0; h++; G.cam.shake = 1.1; G.sfx.pof(); G.sfx.trovao(); pow('CRASH!', { x, y: EY, z }, { dy: 3.4, s: 74 }); burst(SH.estrela, { x, y: EY + 2, z }, 26, { c: '#ffd447', v: 7, up: 9, s: .5 }); addFish(5); } }
      else if (h > 2) { if (t > .9) { for (let i = 0; i < 5; i++) confetti({ x: x + rnd(-2, 2), y: EY + rnd(0, 3), z: z + rnd(-2, 2) }, 26); pow('CABUM DE CONFETE!', { x, y: EY, z }, { dy: 3 }); G.sfx.fogo(); prox(); return; } } else if (t > 2.2) { st = 'mira'; t = 0; }
      li.visible = st === 'mira'; li.position.set(x, EY + .02, z); li.rotation.y = yaw; m.position.set(x + trem, EY, z); m.rotation.set(st === 'corre' ? .16 : 0, yaw, st === 'bateu' ? Math.sin(G.t * 9) * .14 : 0); setTarget(x, EY, z); if (st === 'bateu' && Math.random() < dt * 9) spawn(SH.estrela, x + rnd(-1.4, 1.4), EY + 4.6, z + rnd(-1.4, 1.4), { c: '#ffd447', g: 1, s: .4, l: .7 });
      const d = near(x, z); if (d < 2.3 && pl.p.y < EY + 4 && toc <= 0) { const q = d || 1; if (st === 'corre') { toc = 1.2; pl.v.set((pl.p.x - x) / q * 13, 12, (pl.p.z - z) / q * 13); pl.on = false; pl.air = .3; pl.flap = 1; pow('PÓIN!', pl.p, { s: 56 }); G.sfx.boing(); setFace('uau', 1); G.cam.shake = .6; } else { pl.p.x = x + (pl.p.x - x) / q * 2.3; pl.p.z = z + (pl.p.z - z) / q * 2.3; } } }, clean() { kill(m); kill(li); } };
};
const escalada = prox => {
  const N = 5, L = [], S = []; let b, y0 = EY, i0 = 0, erra = 0, no = true, usou = 0; return { text: 'Pule, bata as asas e suba!', dica: 'Pule e bata as asas DUAS vezes no ar para subir até o Bigode!', area: [EST.x, EST.z, 50], la: [ENTRA[0], ENTRA[1] + 6, 26, 'Volte para o Miaucanã'], start() {
    G.domJa = 3; snd.mood = 'acao'; G.ui.caption('Você ganhou as Patas de Mola! Agora dá para bater as asas mais uma vez no ar.'); burst(SH.estrela, pl.p, 30, { c: '#ffd447', up: 9 }); G.sfx.pega(); for (let i = 0; i < N; i++) { const a = i * 1.25, x = EST.x + Math.sin(a) * 5.4, z = EST.z + Math.cos(a) * 5.4, y = y0 + 2.8 * (i + 1), m = part(g => { g.cyl(0, -.2, 0, 2.7, .4, CONF[i], { seg: 24 }); g.sph(0, -.75, 0, 2.1, .7, 2.1, '#e9f8ff', { seg: 14 }); for (let k = 0; k < 7; k++) g.sph(Math.sin(k * .9) * 1.9, -.7, Math.cos(k * .9) * 1.9, .6, .5, .6, '#ffffff', { seg: 8 }); }); m.position.set(x, y, z); G.world.add(m); L.push(m); S.push(cylS(x, z, 2.7, y - .4, y)); } b = bigode(1.6); G.world.add(b); },
    upd(dt) { const p = L[N - 1].position; b.position.set(p.x, p.y + 1.5 + Math.sin(G.t * 2) * .15, p.z); b.rotation.y += dt * 3; brilha(b.position, dt, 14); let i = 0; while (i < N - 1 && pl.p.y > L[i].position.y - .3) i++; const q = L[i].position; setTarget(q.x, q.y, q.z);
      // caiu duas vezes? um ventinho amigo empurra para cima
      if (pl.on && !no) { if (i <= i0) erra++; i0 = i; usou = 0; } no = pl.on; if (erra > 1 && !usou && !pl.on && pl.v.y < 0 && pl.p.y < q.y + .4 && Math.hypot(q.x - pl.p.x, q.z - pl.p.z) < 5.5) { usou = 1; pl.v.y = 10; burst(SH.fumaca, pl.p, 14, { up: 3 }); pow('UPA!', pl.p, { s: 46, c: '#9fe3f5' }); G.sfx.boing(); }
      if (b.position.distanceTo(pl.p) < 2.3) { G.sfx.pega(); confetti(pl.p, 60); pow('PEGUEI!', pl.p, { s: 60 }); prox(); } }, clean() { L.forEach(kill); S.forEach(solta); kill(b); } };
};
let amigos = [];
CAP.push({ n: 'A Fábrica de Espirrobôs', min: 8, dono: 'zefa', quem: 'Dona Zefa', onde: 'no Centro', peixes: 60, chama: 'Psiu! Não estranhou nada? O estádio está fechado, cheirando a sabão, e de lá sai um barulho: plim, plim, plim...', dom: ['pulo', 'Patas de Mola', 'Agora você bate as asas duas vezes no ar!'], et: [
  prox => conversa([[quem('zefa'), 'Meu neto espiou pela fresta: o Barão transformou o Miaucanã numa fábrica de Espirrobôs!'], [quem('zefa'), 'Tem três alavancas lá dentro. Se você desligar todas, a fábrica para. Mas cuidado com a luz dos robôs!', 'Vou de fininho!']])(prox),
  furtivo, chefe,
  prox => conversa([[BAR, 'Alô? Alô? Aqui é o telão! Você quebrou minha fábrica! Eu só queria parar de espirrar...'], [LEN, 'Senhor Barão, gato solta pelo. Pelo é sujeira. E sujeira... se elimina.'], [BAR, 'Credo, Lencinho. Fala mais baixinho. Às vezes você me assusta.'], [EU, 'Olha! O Bigode foi parar lá no alto!', 'Vou subir!']])(prox),
  escalada,
  prox => conversa([[quem('zefa'), 'O estádio é nosso de novo! E uns Espirrobôs pediram para mudar de lado. Agora eles plantam flores na pracinha do Centro.'], [quem('zefa'), 'Metade dos Bigodes já voltou. Você cresceu, hein?', 'Cresci mesmo!']])(prox)],
  mundo(ok) { if (ok && !amigos.length) for (let i = 0; i < 3; i++) { const m = robo(CONF[i + 2], 1.15, 1), x = 98 + i * 5, z = -340.5; m.position.set(x, gy(x, z), z); G.world.add(m); amigos.push(m); } else if (!ok) { amigos.forEach(kill); amigos = []; } },
  vive(dt) { if (!amigos.length || near(103, -340) > 60) return; amigos.forEach((m, i) => { m.rotation.y = Math.sin(G.t * 1.4 + i * 2) * 1.1; m.position.y = gy(m.position.x, m.position.z) + Math.abs(Math.sin(G.t * 4 + i)) * .16; }); if (Math.random() < dt * .25 && G.mode === 'jogo' && near(103, -340) < 20) { const m = pick(amigos); speak(pick(['BIP! Adubar é legal.', 'Eu era mau. Agora sou jardineiro.', 'Atchim! Opa, foi o pólen.']), () => m.position, { dy: 2, who: m }); } } });
