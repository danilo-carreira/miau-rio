// A Varinha Voadora: prêmio da casa da Bruxa. Funciona quando a criança quiser, em qualquer lugar ao ar livre.
import { T, clamp, damp, angDiff, rnd, pick } from './ink.js';
import { H, ground, push, borda, waterAt, regionAt, CLAREIRA } from './world.js';
import { G, store } from './state.js';
import { pl, setPos, setFace, moveDir, avisa, dismount, alight, endGlider } from './player.js';
import { SH, spawn, burst, pow, speak, confetti } from './fx.js';
import { offer } from './life.js';
import { part, kill, near } from './play.js';
import { conduz, stopDrive } from './games.js';
import { addFish } from './cats.js';
import { varaGeo } from './bruxa.js';
const LUZ = { fx: [13] }, TETO = 132, COR = ['#ffe14a', '#ff8fd0', '#8fe3ff', '#c58bff']; let vara = null, bt = null, aneis = null, fora = 0;
export const temVara = () => !!(G.save.bruxa && G.save.bruxa.ok);
const chaoAqui = p => { const g = ground(p.x, p.z, p.y).y, w = waterAt(p.x, p.z); return g < w ? { y: w, agua: 1 } : { y: g, agua: 0 }; };
const naToca = () => pl.p.y < 11 && /^(Túnel|Salão dos Vaga)/.test(regionAt(pl.p.x, pl.p.z));
function porque() { // por que não dá para voar agora (texto para a criança), ou nada quando dá
  if (G.emCasa() || naToca()) return 'Aqui dentro a varinha não abre as asas. Saia ao ar livre!'; if (pl.fundo) return 'Debaixo da água ela só faz bolhinhas. Suba primeiro!'; if (G.mission && !G.mission.livre) return 'Termine a aventura de agora e voe depois!'; if (G.drive || G.passando) return 'Espere só um pouquinho!'; return '';
}
export function voaVara(solta) {
  if (!temVara() || G.mode !== 'jogo') return; const q = porque(); if (q) { G.ui.toast(q, 'estrela'); G.sfx.ops(); return; } if (pl.veh) dismount(0); if (pl.st === 'carona') alight(true); if (pl.st === 'asa') endGlider();
  if (!vara) vara = part(varaGeo); G.hero.root.add(vara); const e = 1 / G.hero.root.scale.x; vara.scale.setScalar(1.45 * e); vara.position.set(0, .62 * e, .28 * e); vara.rotation.set(-.08, 0, 0); pl.st = 'varinha'; G.pose = 'vara'; pl.bank = pl.tilt = 0; pl.on = false; pl.esc = pl.cai = 0; let vy = solta ? 0 : 7.5, t = 0, corre = 0, bate = 0, brisa = 0; const p = pl.p; if (!solta) p.y += .4; document.body.classList.add('nofundo', 'navara'); G.sfx.magia(); G.sfx.asa(); pow('ABRACADABRA!', p, { dy: 2.4, s: 46, c: '#ffe14a' }); burst(SH.estrela, p, 22, { c: COR, v: 5, up: 4 }); setFace('feliz', 2); G.conta('vara'); if (G.marca('dif', 'vara')) store();
  if (G.marca('dica', 'vara')) G.ui.caption('Segure a seta para cima para subir e a seta para baixo para descer. Encoste no chão para pousar!');
  conduz(dt => {
    const v = pl.v, I = G.input, [dx, dz, mag] = moveDir(), ch = chaoAqui(p), alt = p.y - ch.y; t += dt; corre = mag > .9 ? Math.min(1, corre + dt / 1.6) : Math.max(0, corre - dt * 2); const s = (11 + 9 * corre) * mag * (G.pow.turbo > 0 ? 1.35 : 1); v.x = damp(v.x, mag ? dx / mag * s : 0, 2.8, dt); v.z = damp(v.z, mag ? dz / mag * s : 0, 2.8, dt); const quer = (I.jump ? 1 : 0) - (I.down ? 1 : 0); if (t > .5) vy = damp(vy, quer * (quer > 0 ? 9 : 10), 4, dt); if (bate > 0) { bate -= dt; vy = Math.max(vy, 6); } p.x += v.x * dt; p.z += v.z * dt; p.y += vy * dt; I.jumpP = false;
    const batia = push(p, .55, p.y, 1.7, .3); if (batia && mag > .3) bate = .25; /* encostou num prédio: sobe sozinha */ avisa(borda(p)); if (p.y > TETO) { p.y = TETO; vy = Math.min(vy, 0); if (G.t - brisa > 9) { brisa = G.t; G.ui.toast('Aqui já é o teto do céu!', 'nuvem'); } } const c2 = chaoAqui(p), y = c2.y + (c2.agua ? .5 : .1); if (p.y < y) { p.y = y; vy = Math.max(vy, 0); }
    if (mag > .1) { const a = angDiff(pl.yaw, Math.atan2(dx, dz)); pl.yaw += a * Math.min(1, dt * 5); pl.bank = damp(pl.bank || 0, clamp(-a * .6, -.45, .45), 5, dt); } else pl.bank = damp(pl.bank || 0, 0, 4, dt); pl.tilt = damp(pl.tilt || 0, clamp(-vy * .045, -.4, .4) + corre * .1, 5, dt); if (mag < .1 && !quer) p.y += Math.sin(G.t * 2.4) * dt * .22; v.y = vy; pl.on = false;
    const m = Math.hypot(v.x, v.z); if (Math.random() < dt * (10 + m * 1.6)) { const k = pl.yaw; spawn(SH.estrela, p.x - Math.sin(k) * 1.6 + rnd(-.25, .25), p.y + .7 + rnd(-.2, .2), p.z - Math.cos(k) * 1.6 + rnd(-.25, .25), { vx: -v.x * .1, vz: -v.z * .1, vy: rnd(-.8, .4), g: .6, s: rnd(.14, .3), l: rnd(.6, 1.3), c: pick(COR) }); } if (c2.agua && alt < 3 && m > 5 && Math.random() < dt * 20) spawn(SH.gota, p.x + rnd(-.6, .6), c2.y + .1, p.z + rnd(-.6, .6), { vy: rnd(1.5, 4), g: 12, s: .2, l: .6, c: '#dff6ff' });
    if (t > .9 && I.down && !c2.agua && p.y - c2.y < .5) { pousa(1); return 0; } if (G.mission && !G.mission.livre || G.emCasa() || naToca()) { pousa(0); return 0; } offer(alt < 5 ? 'Pousar' : 'Guardar a varinha', 'desce', .9, () => pousa(alt < 5 ? 1 : 0)); return m;
  }, () => { vara.removeFromParent(); document.body.classList.remove('nofundo', 'navara'); I_(); });
}
const I_ = () => { G.input.down = false; G.input.jump = false; };
function pousa(suave) { const p = pl.p.clone(), y = pl.yaw, c = chaoAqui(p), vx = pl.v.x, vz = pl.v.z; stopDrive(); if (suave && !c.agua) { setPos(p.x, Math.max(c.y + .05, p.y), p.z); pl.v.y = 3; } else { setPos(p.x, p.y, p.z); pl.v.set(vx * .5, 3, vz * .5); } pl.yaw = y; pl.on = false; pl.flap = 1; pl.air = .2; burst(SH.estrela, p, 10, { c: COR }); G.sfx.puf(); if (!suave) G.ui.toast('Segure pular para planar com as asas!', 'asa'); }
G.voaVara = voaVara;

// ---------- primeiro voo: a Bruxa solta um caminho de anéis por cima do bosque ----------
G.estreiaVara = repete => {
  const x = CLAREIRA.x, z = CLAREIRA.z + 6; setPos(x, H(x, z) + 1.4, z, 0); G.cam.yaw = Math.PI; G.cam.pitch = .3; G.cam.look.copy(pl.p); pl.st = 'livre'; setTimeout(() => { if (G.mode !== 'jogo' || G.drive || G.emCasa()) return; voaVara(1); if (repete && G.marca('dica', 'aneisB') === false && Math.random() < .5) return; soltaAneis(); }, 350);
};
function soltaAneis() { limpaAneis(); const L = []; let x = CLAREIRA.x, z = CLAREIRA.z + 24, y = H(x, z) + 9, a = .1; for (let i = 0; i < 9; i++) { const m = part(g => { g.tor(0, 0, 0, 3.4, .22, COR[i % 4], { seg: 26, ...LUZ }); for (let k = 0; k < 8; k++) { const q = k * .785; g.sph(Math.cos(q) * 3.4, Math.sin(q) * 3.4, 0, .34, .34, .34, '#fff6c9', { seg: 7, ...LUZ }); } }); m.position.set(x, y, z); m.rotation.y = a; m.castShadow = false; G.world.add(m); L.push(m); a = .1 + Math.sin(i * .9) * .7; x += Math.sin(a) * 27; z += Math.cos(a) * 27; y = H(x, z) + 13 + Math.sin(i * .8) * 6 + i * .8; } aneis = { L, i: 0, t: 0 }; G.ui.toast('Voe por dentro dos anéis!', 'estrela'); }
function limpaAneis() { if (aneis) aneis.L.forEach(kill); aneis = null; }

// ---------- estrelas do céu: ficam no alto dos lugares famosos e só aparecem para quem voa de varinha ----------
const CEU = [[15, 34, -1], [-142, 30, -8], [20, 42, -110], [-10, 74, -230], [186, 66, 92], [-188, 62, 40], [268, 40, -262], [-58, 44, -446], [160, 40, -470], [-150, 40, -577], [-430, 46, -586], [-775, 40, -593], [-412, 90, 60], [-770, 34, 44], [-712, 40, -52], [-1196, 44, -388], [-1500, 46, 224], [-1190, 32, 50], [500, 52, -45], [892, 36, -30], [940, 62, -98], [-300, 60, -806], [-700, 38, -758], [-330, 88, -160]], est = []; for (const c of CEU) c[1] = Math.max(c[1], H(c[0], c[2]) + 13); /* nunca dentro da montanha */
export const NCEU = CEU.length;
export function updateVarinha(dt) {
  if (!bt) { bt = document.querySelector('#bVara'); bt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (G.mode !== 'jogo') return; pl.st === 'varinha' ? pousa(pl.p.y - chaoAqui(pl.p).y < 5 ? 1 : 0) : voaVara(); }); } const M = G.mode === 'jogo', on = M && temVara() && !G.emCasa() && !pl.fundo && !(G.drive && pl.st !== 'varinha'); if (bt.classList.contains('on') !== on) bt.classList.toggle('on', on); bt.classList.toggle('voa', pl.st === 'varinha');
  if (!M) return; const p = pl.p; if (pl.st === 'varinha') { fora = 0; } else fora += dt;
  if (aneis) { aneis.t += dt; const L = aneis.L, i = aneis.i, m = L[i]; L.forEach((q, k) => { q.visible = k >= i && k < i + 4; q.scale.setScalar(k === i ? 1 + .06 * Math.sin(G.t * 6) : .86); }); if (m && Math.hypot(m.position.x - p.x, m.position.y - p.y - 1, m.position.z - p.z) < 4.6) { burst(SH.estrela, m.position, 20, { c: COR, v: 7 }); G.sfx.nota(Math.min(5, i)); addFish(3); aneis.i++; if (aneis.i >= L.length) { G.sfx.vence(); confetti(p, 50); pow('VOO MÁGICO!', p, { dy: 3, s: 60, c: '#ffe14a' }); if (G.marca('dif', 'aneisVara')) G.ganha(40, 'Você já voa de varinha!'); limpaAneis(); store(); } } else if (fora > 12 || aneis.t > 150 || m && near(m.position.x, m.position.z) > 260 || G.emCasa()) limpaAneis(); }
  if (temVara()) { const V = G.save.marcas.ceu || [], voa = pl.st === 'varinha'; CEU.forEach(([x, y, z], i) => { const d = near(x, z), quer = voa && d < 230 && !V.includes(i); if (quer && !est[i]) { const m = est[i] = part(g => { for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.cone(Math.sin(a) * .9, Math.cos(a) * .9, 0, .62, 1.5, '#ffe14a', { seg: 4, rz: -a, rz2: .3, ...LUZ }); } g.sph(0, 0, 0, .85, .85, .4, '#fff6a8', { seg: 13, ...LUZ }); for (const s of [-1, 1]) g.sph(s * .26, .08, .38, .09, .15, .05, '#2b1a38', { seg: 7, ry: 0 }); }); m.position.set(x, y, z); m.castShadow = false; G.world.add(m); } const m = est[i]; if (!m) return; if (!quer) { kill(m); est[i] = null; return; } m.rotation.y = Math.atan2(p.x - x, p.z - z); m.rotation.z = Math.sin(G.t * 1.6 + i) * .2; m.position.y = y + Math.sin(G.t * 1.2 + i) * .8; const k = 1 + clamp((d - 30) / 90, 0, 1.6); m.scale.setScalar(k); if (Math.hypot(d, p.y + 1 - m.position.y) < 4.4) { G.marca('ceu', i); kill(m); est[i] = null; burst(SH.estrela, p, 34, { c: COR, v: 8 }); G.sfx.magia(); pow('ESTRELA DO CÉU!', p, { dy: 2.6, s: 50, c: '#ffe14a' }); setFace('feliz', 1.8); const n = (G.save.marcas.ceu || []).length; G.ganha(20, `Estrela do céu: ${n} de ${NCEU}!`); if (n === 1) speak('Peguei uma estrela de verdade!', () => pl.p, { dy: 2.1, who: 'eu' }); store(); } }); }
}

