// Vôlei de praia, dupla contra dupla, na quadra da Praia das Ondas. A criança corre até o círculo e recebe sozinha; a parceira levanta; aí é pular e bater.
// Medidas da quadra: x cresce para o nosso lado (a rede fica no zero), z vai da calçada para o mar.
import { clamp, damp, lerp, angDiff, rnd, pick } from './ink.js';
import { H, QUADRAS } from './world.js';
import { G } from './state.js';
import { makePerson, makeCat, COATS, SKINS } from './chars.js';
import { M, part, kill, endMission } from './play.js';
import { pl, setPos, setFace, dismount } from './player.js';
import { spawn, burst, pow, speak, confetti, SH, CONF } from './fx.js';
import { addFish } from './cats.js';
import { peds } from './life.js';
import { snd } from './audio.js';
import { el, $ } from './ui.js';

const [QX, QZ] = QUADRAS[1], GRAV = 9.8, REDE = 2.62, FIM = 7, sfx = G.sfx, chao = (x, z) => H(QX + x, QZ + z);
const cab = (h, hs) => ({ h, hs }), roupa = (i, c, p, o) => ({ s: SKINS[i], c, p, short: 1, ...o });
// forte: [de quantas em quantas vem uma cortada rápida, tempo dela]
// v: quanto correm · def: quanto defendem uma cortada · erra: quanto mandam na rede · T: tempo da bola até o nosso lado
export const DUPLAS = [
  { id: 'siris', n: 'Siris', nome: 'os Siris da Areia', v: 3.5, def: .78, erra: .16, T: 1.6, forte: [.14, 1.15], o: [roupa(1, '#ff6a4a', '#33303f', cab('#5a3a2a', 'curto')), roupa(4, '#ff6a4a', '#33303f', { ...cab('#1b1822', 'rabo'), stripe: 1 })] },
  { id: 'cocos', n: 'Cocos', nome: 'a Dupla do Coco', v: 4.3, def: .90, erra: .11, T: 1.35, forte: [.28, .95], o: [roupa(5, '#3fae5a', '#8a5a3a', { ...cab('#1b1822', 'black') }), roupa(2, '#3fae5a', '#8a5a3a', { ...cab('#a34a2c', 'tranca'), x: 'bone', xc: '#fffdf6' })] },
  { id: 'ondas', n: 'Campeãs', nome: 'as Campeãs da Onda', v: 5.1, def: 1, erra: .07, T: 1.15, forte: [.40, .80], o: [roupa(3, '#ffd447', '#2d5fc4', { ...cab('#e0a24a', 'longo'), x: 'testeira', xc: '#2d5fc4' }), roupa(0, '#ffd447', '#2d5fc4', { ...cab('#4a2f22', 'coque') })] },
];
const proxima = () => { const v = G.save.marcas.volei || []; return DUPLAS.find(d => !v.includes(d.id)) || pick(DUPLAS); };

// quem joga: o mesmo boneco em três poses (correndo, manchete e braços para o alto)
function atleta(o, x, z, v) {
  const P = [o, { ...o, br: [1.05, 1.05] }, { ...o, br: [2.8, 2.8] }].map(q => { const m = makePerson(q); G.world.add(m); m.visible = false; return m; });
  return { P, x, z, gx: x, gz: z, v, y: 0, vy: 0, pose: 0, pt: 0, ph: rnd(6), am: 0, yaw: x > 0 ? -1.57 : 1.57, viva: 0 };
}
function anda(a, dt, olha) {
  const dx = a.gx - a.x, dz = a.gz - a.z, d = Math.hypot(dx, dz), s = d > .08 ? Math.min(a.v, d * 7) : 0; if (d > .001) { a.x += dx / d * s * dt; a.z += dz / d * s * dt; }
  a.y += a.vy * dt; a.vy -= 25 * dt; if (a.y <= 0) { a.y = 0; a.vy = 0; } a.pt -= dt; if (a.pt < 0) a.pose = 0; a.viva = Math.max(0, a.viva - dt); if (a.viva && !a.y) a.vy = 5.2;
  const y = s > 1.6 && d > 1.2 ? Math.atan2(dx, dz) : Math.atan2(olha.x - a.x, olha.z - a.z); a.yaw += angDiff(a.yaw, y) * Math.min(1, dt * 10); a.ph += dt * s * 3; a.am = damp(a.am, a.y ? .5 : s > .4 ? clamp(s / 4, .4, .95) : 0, 11, dt);
  const i = a.viva ? 2 : a.pose, w = Math.sin(a.ph) * a.am; a.P.forEach((m, k) => { m.visible = k === i; if (k !== i) return; m.swing.value = w; m.position.set(QX + a.x, chao(a.x, a.z) + a.y + Math.abs(w) * .1, QZ + a.z); m.rotation.y = a.yaw; });
}
const gesto = (a, i, t = .38) => { a.pose = i; a.pt = t; };

M.volei = n => {
  const D = proxima(), quem = () => G.save.name || 'Você', B = { x: 0, y: 2, z: 0, a: null, b: null, t: 0, T: 1, vy: 0, on: 0, tipo: '', eu: 0, r: 0 };
  let nos = 0, eles = 0, st = 'espera', t = 0, saca = 1, trocas = 0, bola, anel, estrela, placar, juiz, V, E, plateia = [], rec = null, tenta = 0, dica = '', jaPulou = 0, fim = 0, msg = 0;
  const dono = () => { const p = pl.p; return { x: p.x - QX, z: p.z - QZ, y: p.y - chao(p.x - QX, p.z - QZ) }; };
  const botao = s => { const b = $('#bPulo'); if (s) b.dataset.t = s; else delete b.dataset.t; };
  const mostra = () => { const q = placar.querySelectorAll('i'); q[0].textContent = nos; q[1].textContent = eles; };
  const grita = (s, o = {}) => pow(s, { x: QX + B.x, y: chao(B.x, B.z) + B.y, z: QZ + B.z }, { dy: .7, s: 40, ...o });
  // manda a bola em arco até o destino em T segundos; do outro lado da rede, alonga o voo até passar por cima
  function manda(b, T, tipo, o = {}) { const a = { x: B.x, y: B.y, z: B.z }, cruza = a.x * b.x < 0; let vy; for (let i = 0; i < 24; i++) { vy = (b.y - a.y) / T + .5 * GRAV * T; if (!cruza || o.rede) break; const k = a.x / (a.x - b.x) * T; if (a.y + vy * k - .5 * GRAV * k * k > REDE + .12) break; T += .06; } Object.assign(B, { a, b, t: 0, T, vy, on: 1, tipo, ...o }); if (cruza) trocas++; B.azar = Math.random() < .3; tenta = 0; jaPulou = 0; }
  const quique = () => { burst(SH.fumaca, { x: QX + B.x, y: chao(B.x, B.z) + .1, z: QZ + B.z }, 12, { c: '#f0cd84', up: 3, v: 3, s: .26 }); sfx.puf(); };
  function ponto(meu, s) {
    if (st === 'ponto' || fim) return; st = 'ponto'; t = 0; B.eu = 0; saca = meu; rec = null; botao(''); meu ? nos++ : eles++; mostra(); placar.classList.remove('bum'); void placar.offsetWidth; placar.classList.add('bum'); sfx.apito(); grita(s, { s: 54, c: meu ? '#ffe25c' : '#ffd0c4' });
    if (meu) { confetti({ x: QX + 3, y: chao(3, 0) + 1, z: QZ }, 26); setFace('feliz', 1.8); G.pose = 'viva'; V.viva = 1.1; addFish(1); setTimeout(() => sfx.pega(), 180); } else { E.forEach(a => a.viva = 1.1); setFace('uau', 1.2); } plateia.forEach(m => m.pula = 1.1);
    if (nos >= FIM || eles >= FIM) fim = 1; else if (nos === FIM - 1 || eles === FIM - 1) speak('Último ponto!', () => juiz.position, { dy: 1.1, who: juiz });
  }
  // escolhe onde cai a bola que vem para cá: quase sempre perto de quem joga, para dar tempo de correr
  function mira(F) { const p = dono(), lado = V.casa > 0 ? -1 : 1, minha = Math.random() < .68; let x = rnd(2.1, 5.2), z = (minha ? lado : -lado) * rnd(.5, 3); const lim = [3.2, 4.4, 5.6][DUPLAS.indexOf(D)]; if (F) z = -Math.sign(p.z || 1) * rnd(.2, 1.6), x = p.x > 3.6 ? rnd(1.8, 2.8) : rnd(4.4, 5.4); else if (minha) { const d = Math.hypot(x - p.x, z - p.z); if (d > lim) { x = p.x + (x - p.x) * lim / d; z = p.z + (z - p.z) * lim / d; } } return { x: clamp(x, 1.7, 5.4), y: .55, z: clamp(z, -3.2, 3.2), minha: minha || !!F }; }
  function saque() {
    st = 'saque'; t = 0; trocas = 0; B.on = 0; G.pose = null; if (V.casa > 0) V.casa = -1.9; V.gx = 2.6; V.gz = -1.7; E[0].gx = -3.7; E[0].gz = 1.9; E[1].gx = -3.7; E[1].gz = -1.9;
    if (saca) { setPos(QX + 6.5, chao(6.5, 1.5) + .05, QZ + 1.5, -1.57); pl.v.set(0, 0, 0); botao('Sacar'); dica = 'Toque em SACAR!'; } else { const a = E[rec = (nos + eles) % 2]; a.gx = -6.5; dica = 'Lá vem o saque! Corra até o círculo'; botao(''); }
  }
  function recebe(a) { // manchete: a bola sobe para quem levanta
    sfx.surdo(); addFish(0); const eu = a === 'eu'; if (eu) { pl.gesto = { k: 'manchete', t: .36, d: .36 }; grita(pick(['RECEBEU!', 'MANCHETE!', 'BOA!']), { s: 32 }); setFace('foco', .8); manda({ x: 1.8, y: 1.75, z: clamp(dono().z * .4, -2, 2) }, 1.2, 'passe'); V.gx = B.b.x + .1; V.gz = B.b.z; dica = 'A Vivi vai levantar...'; } else { gesto(V, 1); grita('MINHA!', { s: 30 }); levanta(); }
  }
  function levanta() { const p = dono(); manda({ x: 1.25, y: .95, z: clamp(p.z + rnd(-1.3, 1.3), -2.7, 2.7) }, 1.8, 'levanta', { eu: 1 }); sfx.clique(); dica = 'Corra até a estrela, pule e bata!'; botao('Bater'); V.gx = 3.4; V.gz = V.casa = B.b.z > 0 ? -1.9 : 1.9; }
  function corta(q) { // q: de 0 a 1, quanto mais alto o pulo na hora da batida, mais forte
    const ix = G.input.x, dir = Math.abs(ix) > .3 ? -Math.sign(ix) : B.z > 0 ? -1 : 1, z = dir * rnd(1.7, 3.3); pl.gesto = { k: 'corta', t: .34, d: .34 }; sfx.surdo(); setTimeout(() => sfx.puf(), 30); grita(q > .72 ? 'CORTADA!' : pick(['PÁ!', 'TOMA!']), { s: q > .72 ? 66 : 42, c: '#ffe25c' }); if (q > .72) G.cam.shake = .35; burst(SH.estrela, { x: QX + B.x, y: chao(B.x, B.z) + B.y, z: QZ + B.z }, 9, { c: ['#ffe25c', '#fff'], y: 0 }); botao(''); setFace('feliz', 1); ataque({ x: -rnd(3, 5.3), y: .2, z }, lerp(.95, .56, q), 'corta', q);
  }
  function larga() { pl.gesto = { k: 'manchete', t: .36, d: .36 }; sfx.surdo(); grita(pick(['PASSOU!', 'DE LEVE!']), { s: 30 }); botao(''); ataque({ x: -rnd(2.6, 4.8), y: .55, z: rnd(-2.6, 2.6) }, 1.55, 'larga', 0); }
  function ataque(b, T, tipo, q) { // a bola vai para lá: já decide se alguém alcança
    manda(b, T, tipo, { eu: 0 }); const o = E.map(a => ({ a, d: Math.hypot(b.x - a.x, b.z - a.z) })).sort((k, l) => k.d - l.d)[0], chega = o.d - 1 < D.v * B.T, sorte = tipo === 'corta' ? D.def * (1.08 - .62 * q) - trocas * .03 : .97 - trocas * .02; rec = { a: o.a, pega: chega && Math.random() < sorte }; o.a.gx = b.x; o.a.gz = b.z; dica = 'Volte para o meio da quadra!'; B.b.y = rec.pega ? .55 : .2; V.gx = 3.6;
  }
  function deles() { // passe, levantada e ataque da outra dupla
    const a = rec.a, b = E.find(k => k !== a); if (B.tipo === 'corta' || B.tipo === 'larga' || B.tipo === 'saque') { gesto(a, 1); sfx.surdo(); manda({ x: -1.9, y: 1.8, z: clamp(a.z * .4, -1.8, 1.8) }, 1.15, 'passeE'); b.gx = -1.9; b.gz = B.b.z; }
    else if (B.tipo === 'passeE') { gesto(b, 2); sfx.clique(); manda({ x: -1.15, y: 2.75, z: clamp(b.z + pick([-1, 1]) * rnd(.9, 1.8), -2.7, 2.7) }, 1.35, 'levantaE'); a.gx = -1.35; a.gz = B.b.z; b.gx = -4; b.gz = -B.b.z || 1.5; }
    else { gesto(a, 2, .5); sfx.surdo(); if (Math.random() < D.erra + Math.max(0, trocas - 7) * .09) { if (Math.random() < .55) manda({ x: -.12, y: 1.9, z: B.z }, .16, 'rede', { rede: 1 }); else manda({ x: rnd(7.4, 8.6), y: .2, z: rnd(-3, 3) }, 1.3, 'fora'); } else { const F = Math.random() < D.forte[0], m = mira(F); manda(m, F ? D.forte[1] : D.T + rnd(-.08, .12), 'vem'); if (F) { grita('CORTADA!', { s: 54, c: '#ffb08a' }); G.cam.shake = .25; } dica = m.minha ? 'Corra até o círculo!' : 'Essa é da Vivi!'; if (!m.minha) { V.gx = m.x; V.gz = m.z; } } }
  }
  const pode = p => Math.hypot(B.x - p.x, B.z - p.z);
  return {
    t: 'Vôlei de praia', busy: 1, say: `Vamos jogar? Eu e você contra ${D.nome}! Corra até o círculo para receber, eu levanto, e aí você pula e bate. Ganha quem fizer ${FIM} pontos!`, max: FIM, get n() { return nos; }, get text() { return dica; }, B, get est() { return { st, nos, eles, D: D.id, tipo: B.tipo, eu: B.eu, trocas }; }, start() {
      if (pl.veh) dismount(0); document.body.classList.add('emvolei'); snd.mood = 'festa'; const g = part(k => { k.sph(0, 0, 0, .23, .23, .23, '#fffdf6', { seg: 16 }); k.tor(0, 0, 0, .215, .035, '#ffd447', { seg: 18 }); k.tor(0, 0, 0, .215, .035, '#2d7fc4', { seg: 18, rx: Math.PI / 2 }); k.tor(0, 0, 0, .215, .035, '#ff7a5c', { seg: 18, ry: Math.PI / 2 }); }); bola = g; G.world.add(bola);
      anel = part(k => { k.tor(0, .05, 0, .95, .07, '#ffd447', { rx: Math.PI / 2, seg: 26, fx: [13] }); k.tor(0, .05, 0, .5, .045, '#fff6c9', { rx: Math.PI / 2, seg: 20, fx: [13] }); }); estrela = part(k => { for (let q = 0; q < 5; q++) k.cone(Math.sin(q * 1.257) * .5, .07, Math.cos(q * 1.257) * .5, .3, .7, '#ff5d9d', { ry: q * 1.257, rx: Math.PI / 2, seg: 4, rz2: .05, fx: [13] }); k.cyl(0, .07, 0, .42, .06, '#ffe25c', { seg: 12, fx: [13] }); }); G.world.add(anel, estrela); anel.visible = estrela.visible = false;
      V = atleta({ ...n.o, x: n.o.x }, 2.6, -1.7, 6); V.casa = -1.9; E = D.o.map((o, i) => atleta(o, -3.7, i ? -1.9 : 1.9, D.v));
      juiz = makeCat(COATS[1], 1); const cad = part(k => { for (const s of [-1, 1]) for (const f of [-1, 1]) k.bar([s * .45, 0, f * .4], [s * .28, 1.7, f * .26], .05, '#8a5a3a', { seg: 5 }); k.box(0, 1.74, 0, .8, .1, .74, '#c98f58'); for (let i = 1; i < 4; i++) k.box(0, i * .42, -.42 + i * .035, .8 - i * .07, .06, .08, '#c98f58'); k.box(0, 2.1, -.34, .8, .6, .07, '#2d7fc4'); }); cad.position.set(QX, chao(0, -5), QZ - 5); juiz.position.set(QX, chao(0, -5) + 1.8, QZ - 5); G.world.add(cad, juiz); juiz.cad = cad;
      for (let i = 0; i < 6; i++) { const m = makePerson({ s: SKINS[i % 6], h: ['#1b1822', '#5a3a2a', '#d9d6e0', '#a34a2c'][i % 4], hs: ['black', 'rabo', 'curto', 'longo', 'coque', 'tranca'][i], c: CONF[i % CONF.length], p: '#5a6fb0', short: 1, br: i % 2 ? [2.7, 2.7] : [2.5, .3] }), x = [-6.4, -4.6, -2.6, 2.8, 4.8, 6.8][i], z = -5.7 - (i % 2) * .5; m.position.set(QX + x, chao(x, z), QZ + z); m.y0 = chao(x, z); m.pula = 0; G.world.add(m); plateia.push(m); }
      placar = el('div', 'placarv'); placar.append(el('b', '', `${quem()} + Vivi`), el('i', '', '0'), el('span', '', '×'), el('i', '', '0'), el('b', '', D.n)); $('#jogo').append(placar);
      G.cam.over = (dt, c) => { const pt = innerHeight > innerWidth, p = dono(), k = pt ? 17.5 : 14.2; c.position.set(QX + k, chao(4, 0) + (pt ? 9.6 : 6.6), damp(c.position.z, QZ + clamp(p.z, -3, 3) * .3, 4, dt)); c.lookAt(QX + (pt ? .9 : 1), chao(0, 0) + (pt ? .5 : .7), QZ + clamp(p.z, -3, 3) * .16); const f = pt ? 50 : 44; if (Math.abs(c.fov - f) > .1) { c.fov = f; c.updateProjectionMatrix(); } };
      saca = 1; saque(); G.ui.count && G.ui.count(); st = 'conta'; t = 0;
    }, upd(dt) {
      t += dt; const p = dono(), noAr = !pl.on; G.cam.yaw = 1.57; G.cam.touch = 9; pl.flap = 0; G.input.jump = false; n.m.visible = n.b.visible = false; for (const q of peds) if (Math.abs(q.x - QX) < 9.5 && Math.abs(q.z - QZ) < 7.5) { q.m.visible = false; if (q.cao) q.cao.visible = false; }
      if (st === 'conta') { pl.p.x = QX + 6.5; pl.p.z = QZ + 1.5; pl.v.x = pl.v.z = 0; if (t > 2.4) { st = 'saque'; t = 0; } }
      // ninguém sai da quadra nem passa por baixo da rede
      pl.p.x = clamp(pl.p.x, QX + .6, QX + 8); pl.p.z = clamp(pl.p.z, QZ - 4.9, QZ + 5.1);
      if (st === 'saque' || st === 'conta') { if (saca) { pl.p.x = QX + 6.5; pl.p.z = QZ + 1.5; pl.yaw = -1.57; pl.v.x = pl.v.z = 0; if (!pl.gesto) { B.x = 6.12; B.y = p.y + 1.12; B.z = 1.28; } if (st === 'saque') { if (t > 9 && !tenta) { pl.v.y = 9; pl.on = false; } if ((noAr || t > 9) && !tenta) { tenta = 1; t = 0; pl.gesto = { k: 'corta', t: .62, d: .62 }; sfx.asa(); } if (tenta) { B.x = 6.05; B.z = 1.45; B.y = 1.4 + Math.sin(Math.min(1, t / .34) * 1.57) * 2.1; if (t > .34) { sfx.surdo(); grita('SAQUE!', { s: 44 }); botao(''); ataque({ x: -rnd(2.8, 5.2), y: .55, z: Math.abs(G.input.x) > .3 ? -Math.sign(G.input.x) * rnd(1.4, 3) : rnd(-2.8, 2.8) }, 1.5, 'saque', 0); st = 'jogo'; } } } }
        else { const a = E[(nos + eles) % 2], h = Math.min(1, Math.max(0, t - 1) / .4); B.x = a.x + .3; B.z = a.z; B.y = 1.15 + h * 1.35; if (t > 1) gesto(a, 2, .3); if (t > 1.4) { sfx.surdo(); const m = mira(); rec = null; manda(m, 1.95, 'vem', { eu: 0 }); dica = m.minha ? 'Corra até o círculo!' : 'Essa é da Vivi!'; if (!m.minha) { V.gx = m.x; V.gz = m.z; } st = 'jogo'; a.gx = -3.7; } } }
      else if (st === 'jogo') {
        B.t += dt; const k = B.t / B.T; B.x = lerp(B.a.x, B.b.x, k); B.z = lerp(B.a.z, B.b.z, k); B.y = B.a.y + B.vy * B.t - .5 * GRAV * B.t * B.t; const d = pode(p), perto = B.t > B.T - .1, caiu = B.y < .24 && B.t > .1;
        if (B.tipo === 'vem' || B.tipo === 'fora') { if (perto && B.tipo === 'vem' && d < 1.45 && p.y < 1.3 && B.y < 1.5) recebe('eu'); else if (perto && B.tipo === 'vem' && pode(V) < 1 && !(B.T < 1.3 && B.azar)) recebe('vivi'); else if (caiu) { quique(); B.tipo === 'fora' ? ponto(1, 'FORA!') : ponto(0, 'CAIU!'); } }
        else if (B.tipo === 'passe') { if (k >= 1) { gesto(V, 2); levanta(); } }
        else if (B.tipo === 'levanta') { const alc = B.y - (p.y + 1.65); if (noAr) jaPulou = 1; if (noAr && d < 1.6 && B.t > .45 && Math.abs(alc) < .95 && (pl.v.y < 3.2 || alc < -.5)) corta(clamp(p.y / 1.85, .1, 1)); else if (k >= .97 && d < 1.45 && p.y < 1) larga(); else if (k >= .97 && pode(V) < 1.3) { gesto(V, 1); grita('SALVEI!', { s: 34 }); sfx.surdo(); botao(''); ataque({ x: -rnd(2.6, 4.6), y: .55, z: rnd(-2.6, 2.6) }, 1.6, 'larga', 0); } else if (caiu) { quique(); botao(''); ponto(0, jaPulou ? 'PASSOU!' : 'CAIU!'); } else if (k > .55 && d > 2) { V.gx = B.b.x + .4; V.gz = B.b.z; } }
        else if (B.tipo === 'rede') { if (k >= 1) { B.a = { x: B.x, y: B.y, z: B.z }; Object.assign(B, { b: { x: -.5, y: .2, z: B.z }, t: 0, T: .55, vy: (.2 - B.y) / .55 + .5 * GRAV * .55, tipo: 'redeC' }); sfx.puf(); } }
        else if (B.tipo === 'redeC') { if (caiu || k >= 1) { quique(); ponto(1, 'NA REDE!'); } }
        else if (B.tipo === 'levantaE') { if (B.T - B.t < .36 && !rec.a.y && !rec.pulo) { rec.a.vy = 8.4; rec.a.y = .02; rec.pulo = 1; } if (k >= 1) deles(); }
        else if (B.tipo === 'passeE') { if (k >= 1) deles(); }
        else if (rec.pega ? k >= 1 : caiu) { if (rec.pega) deles(); else { quique(); ponto(1, B.tipo === 'saque' ? 'PONTO DE SAQUE!' : 'PONTO!'); } }
      } else if (st === 'ponto') { B.y = Math.max(.24, B.y - dt * 3); if (t > .9 && G.pose === 'viva') G.pose = null; if (t > 1.8) { if (fim) { const g = nos >= FIM; if (g) G.marca('volei', D.id); return endMission(g ? `${nos} × ${eles}! Vocês venceram ${D.nome}!` : `${nos} × ${eles}. Que jogão! Na revanche a gente pega!`, g ? 34 : 14 + nos, g ? eles <= 4 ? 'ouro' : 'prata' : 'bronze'); } saque(); } }
      // onde a bola vai cair, para correr até lá
      const vem = st === 'jogo' && (B.tipo === 'vem' && B.b.minha || B.tipo === 'levanta'), A = B.tipo === 'levanta' ? estrela : anel; anel.visible = estrela.visible = false; if (vem) { A.visible = true; const s = B.tipo === 'vem' ? 1 + (1 - B.t / B.T) * 1.1 : 1.15 + Math.sin(G.t * 12) * .14; A.position.set(QX + B.b.x, chao(B.b.x, B.b.z) + .03, QZ + B.b.z); A.scale.setScalar(s); if (A === estrela) A.rotation.y = G.t * 2; }
      if (st === 'jogo' && !vem && B.x < 0 && V.gx === 3.6) V.gz = V.casa = p.z > 0 ? -1.9 : 1.9;
      const o = { x: B.x, z: B.z }; anda(V, dt, o); E.forEach(a => anda(a, dt, o)); bola.position.set(QX + B.x, chao(B.x, B.z) + B.y, QZ + B.z); bola.rotation.x += dt * 5; bola.rotation.z += dt * 7; if (st === 'jogo' && B.tipo === 'corta') spawn(SH.estrela, bola.position.x, bola.position.y, bola.position.z, { s: .18, g: 0, l: .3, c: '#fff3b0' });
      juiz.rotation.y = damp(juiz.rotation.y, clamp(B.x * .22, -1.1, 1.1), 6, dt); juiz.tail.value = Math.sin(G.t * 3) * .4; for (const m of plateia) { m.pula = Math.max(0, m.pula - dt); m.position.y = m.y0 + (m.pula ? Math.abs(Math.sin(G.t * 10 + m.position.x)) * .3 : 0); m.swing.value = m.pula ? Math.sin(G.t * 10) * .2 : 0; }
      if (pl.on && st === 'jogo' && (pl.speed || 0) < .5) pl.yaw += angDiff(pl.yaw, Math.atan2(B.x - p.x, B.z - p.z)) * Math.min(1, dt * 8);
    }, clean() {
      document.body.classList.remove('emvolei'); botao(''); placar && placar.remove(); [bola, anel, estrela, juiz && juiz.cad, juiz, ...plateia, ...(V ? V.P : []), ...(E ? E.flatMap(a => a.P) : [])].forEach(kill); plateia = []; G.cam.over = null; G.pose = null; pl.gesto = null; n.m.visible = true;
    } };
};
