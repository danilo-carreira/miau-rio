// Liga tudo: carrega, mostra a capa, conta a historinha e roda o jogo.
import { T, U, Geo, inkMats, clamp, lerp, damp, rnd, pick } from './ink.js';
import { buildWorld, H, SPOT, PAV, CITY, ground, root, recorta, trava } from './world.js';
import { buildSky, updateSky, sky, setWx, isNight, light } from './sky.js';
import { G, load, store, cloud, wipe } from './state.js';
import { buildHero, makeCat, makePerson, makeAirship, BARAO, COATS } from './chars.js';
import { initFx, updateFx, clearDom, confetti, burst, SH, fxMesh, pow } from './fx.js';
import { updatePlayer, updateHero, updateCam, poseHero, setPos, dismount, alight, setFace } from './player.js';
import { updateCats, updateHome, live, addCat } from './cats.js';
import { buildPeds, placePeds, buildCars, buildZoo, buildFish, buildVehicles, buildRides, updateLife } from './life.js';
import { buildPlay, updatePlay, evStop, rollEvent, talk, npcs, EV } from './play.js';
import { updateHud, bindInput, buildMap, $, ic } from './ui.js';
import { buildGames, updateGames, stopDrive, GAMES, nivel } from './games.js';
import { sfx, snd, initAudio, ambient, initVoice, say, setMusic } from './audio.js';
import { sceneShot, catPic } from './snap.js';
import { CATS, rioN, totalG } from './content.js';
import { buildPonte, buildNiteroi, updateNiteroi, abreNiteroi } from './niteroi.js';
import { buildIlha, updateIlha, arrumaBaus } from './ilha.js';
import { buildMar, buildVida, updateMar } from './mar.js';
import { buildCasa, updateCasa, entraCasa, saiCasa, casa, placaCasa } from './casa.js';
import { updatePlatina } from './platina.js';
import './novas.js';
import { speak } from './fx.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const bar = p => { const b = $('#carga i'); if (b) b.style.width = p + '%'; }, tickFrame = () => new Promise(r => setTimeout(r, 0));
const pl = G.pl; let ren, scene, cam, q = 0, acc = 0, nf = 0, pr = 1; const cast = [];

async function boot(hot) {
  G.touchy = matchMedia('(pointer:coarse)').matches; load(); G.reduce = matchMedia('(prefers-reduced-motion:reduce)').matches; bar(38); await tickFrame();
  const cv = $('#tela'); ren = G.renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); ren.outputColorSpace = T.LinearSRGBColorSpace; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.info.autoReset = true;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); store(); setTimeout(() => location.reload(), 600); });
  scene = G.scene = new T.Scene(); cam = G.camera = new T.PerspectiveCamera(60, 1, .2, 1300); G.world = root; buildWorld([buildPonte, buildNiteroi, buildIlha, buildMar, buildCasa]); scene.add(root); fundoBg = new T.Color(); bar(60); await tickFrame(); buildSky(scene); initFx(scene); bar(68); await tickFrame();
  G.hero = buildHero(G.save.look); scene.add(G.hero.root); buildRides(); buildVehicles(); buildCars(); bar(78); await tickFrame(); buildPeds(); buildZoo(); buildFish(); buildPlay(); buildGames(); buildVida(); buildMap(); aplica(); bar(90); await tickFrame(); try { catPic(CATS[0]); } catch (e) { }
  G.makeBoard = () => { const g = new Geo(); g.sph(0, 0, 0, .34, .05, 1, '#ff5d9d', { seg: 12 }); g.box(0, .03, 0, .06, .05, 1.7, '#fff'); return g.mesh(); };
  G.dress = () => { const o = G.hero, v = pl.veh; if (v) o.root.remove(v.mesh); o.free(); G.hero = buildHero(G.save.look); scene.add(G.hero.root); if (v) { G.hero.root.add(v.mesh); } setFace('feliz', 1.5); burst(SH.estrela, pl.p, 14, { c: ['#ffd447', '#ff7bb0', '#49c6e5'] }); };
  G.home = () => { G.emCasa() && foraDeCasa(); stopDrive(); if (pl.veh) dismount(0); if (pl.ride) alight(true); pl.st = 'livre'; setPos(15, PAV + .1, 11, Math.PI); G.cam.pitch = .27; pl.on = true; };
  sky.onThunder = () => { setTimeout(() => sfx.trovao(), rnd(200, 900)); if (G.mode === 'jogo') { const f = cam.getWorldDirection(new T.Vector3()); pow('CABRUM!', new T.Vector3(cam.position.x + f.x * 30, cam.position.y + 11, cam.position.z + f.z * 30), { dy: 0, s: 54, c: '#ffe600' }); setFace('uau', .8); } };
  sky.onChange = k => { if (G.mode === 'jogo' && G.save.tut > 2 && !G.ev) { const t = { chuva: 'Ploc, ploc... lá vem chuva!', temporal: 'Eita, temporal! Quem gosta de trovão?', arco: 'Olha o arco-íris! O que tem no fim dele?', neblina: 'Que neblina! Parece algodão-doce.', vento: 'Que ventania! Segura as orelhas!' }[k]; if (t) G.ui.caption(t); } };
  resize(); addEventListener('resize', resize); bindInput(); capaScene(); ren.compile(scene, cam); bar(100); await tickFrame(); G.ui.refresh(); $('#capa').classList.add('pronta'); form(); requestAnimationFrame(loop); initVoice(); cloud(() => { aplica(); G.ui.refresh(); if (G.mode === 'capa') { G.dress(); form(); } });
  if (hot && hot.play) { start(true); if (hot.p) { setPos(...hot.p); sky.hour = hot.h; sky.wx = hot.w; } }
  try { window.claude && window.claude.hot && window.claude.hot.snapshot(() => ({ play: G.mode === 'jogo' || G.mode === 'menu', p: [pl.p.x, pl.p.y + .5, pl.p.z, pl.yaw], h: sky.hour, w: sky.wx })); } catch (e) { }
  window.__pronto = 1;
}
let fundoBg, recT = 0, recX = 0, recZ = 0, avisoT = 0;
// Niterói abre quando os 30 do Rio estão no álbum
function aplica() { if (rioN() >= 30) G.save.nit = 1; abreNiteroi(!!G.save.nit); arrumaBaus(); placaCasa(); }
G.libera = () => { G.save.nit = 1; aplica(); G.ui.refresh(); store(); setTimeout(() => { G.ui.banner('A ponte abriu!', 'Niterói liberada', 'Siga até a Ponte Rio-Niterói!'); G.hint = { x: 200, z: -56, t: 120 }; }, 9000); };
G.trancada = () => { const n = 30 - rioN(); G.sfx.ops(); G.ui.caption(`Niterói ainda está trancada! ${n === 1 ? 'Falta 1 gatinho' : `Faltam ${n} gatinhos`} para abrir a ponte.`); setFace('uau', 1); };
G.emCasa = () => !!casa.on; G.entraCasa = entraCasa; G.saiCasa = saiCasa;
const foraDeCasa = () => { casa.on = 0; sky.casa = 0; document.body.classList.remove('emcasa'); G.cam.over = null; };
G.buzina = () => { const k = pl.veh.k; if (k === 'trice') { sfx.miau(.45, .3); pow('MUUUF!', pl.p, { dy: 2.6 }); } else { sfx.bibi(); pow(k === 'bike' || k === 'patinete' ? 'TRIM TRIM!' : 'BIBI!', pl.p, { dy: 2, c: '#ffd447' }); } burst(SH.nota, pl.p, 4, { c: '#ffd447', g: -1, y: 1.6 }); };
function porteira(dt) { avisoT -= dt; if (trava.nit && avisoT < 0 && Math.abs(pl.p.x - 206) < 7 && Math.abs(pl.p.z + 56) < 10) { avisoT = 14; G.trancada(); speak('Só passa com 30 gatinhos!', () => new T.Vector3(210, 3.4, -58), { dy: 1, l: 4, who: 'cancela' }); } }
function resize() { const w = innerWidth, h = innerHeight; pr = [Math.min(devicePixelRatio || 1, 1.8), Math.min(devicePixelRatio || 1, 1.35), 1, .8][q]; ren.setPixelRatio(pr); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); U.uDot.value = clamp(4.1 * pr, 3.2, 8); U.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / h * 1.5; fxMesh.material.uniforms.uH.value = h * pr * .9; }
// 30 quadros por segundo (modo economia) só tira um degrau de qualidade
function quality(dt) { acc += dt; nf++; if (nf < 70) return; const ms = acc / nf * 1000; acc = nf = 0; if (document.hidden || G.t < 3) return; if (ms > (q ? 38 : 27) && q < 3) { q++; if (q === 2) { light.shadow.map && light.shadow.map.dispose(); light.shadow.map = null; light.shadow.mapSize.set(512, 512); } if (q === 3) { light.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } resize(); } }

// ---------- capa ----------
function capaScene() { sky.hour = 15.4; sky.frozen = true; const x = 66, z = 88.5; setPos(x, CITY + .05, z, -Math.PI / 2 + .12); pl.on = true; const add = (c, dx, dz, r, s) => { const m = makeCat(c, s); m.position.set(x + dx, CITY + .05, z + dz); m.rotation.y = r; scene.add(m); cast.push(m); }; add(CATS[0].c.sono ? { ...CATS[0].c, sono: 0 } : CATS[0].c, -.75, -.95, -1.2, 1.05); add(CATS[11].c, -.55, .95, -1.9, 1); add(CATS[14].c, .5, 1.6, -1.9, .9); add(CATS[1].c, .4, -1.7, -1.3, .9);
  G.cam.over = (dt, c) => { const pt = innerHeight > innerWidth, t = G.t * .25, d = pt ? 5.1 : 4.6; c.position.set(x - d, CITY + 1.0 + Math.sin(t) * .1, z + Math.sin(t) * .5 + (pt ? .1 : -.4)); c.lookAt(x, CITY + (pt ? 1.1 : c.aspect > 1.9 && innerHeight < 521 ? 1.05 : .82), z + (pt ? 0 : innerHeight < 521 ? .55 : -1.05)); if (c.fov !== (pt ? 54 : 42)) { c.fov = pt ? 54 : 42; c.updateProjectionMatrix(); } }; }
function form() { const s = G.save, i = $('#nome'); i.value = s.name || ''; $('#bComeca').textContent = s.cats.length || s.tut ? 'Continuar!' : 'Começar!'; $('#progresso').textContent = s.cats.length ? `${s.cats.length} de ${totalG()} gatinhos no álbum` : 'São 30 gatinhos perdidos pelo Rio'; $('#bNovo').hidden = !(s.cats.length || s.tut); const v = $('#bVoz'), vt = () => { v.setAttribute('aria-pressed', !!G.save.voz); v.lastElementChild.textContent = G.save.voz ? 'Leitura em voz alta ligada' : 'Ler os balões em voz alta'; }; vt(); v.onclick = () => { initAudio(); G.save.voz = G.save.voz ? 0 : 1; vt(); say('Oi! Vou ler os balões para você.'); };
  let sure = 0; $('#bNovo').onclick = e => { if (!sure) { sure = 1; e.currentTarget.textContent = 'Apagar tudo? Toque de novo'; setTimeout(() => { sure = 0; $('#bNovo').textContent = 'Começar do zero'; }, 3500); return; } wipe(); trava.nit = true; aplica(); G.dress(); form(); G.ui.refresh(); };
  $('#capaForm').onsubmit = e => { e.preventDefault(); initAudio(); sfx.vira(); i.blur(); const nm = i.value.trim().slice(0, 14); if (nm.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase() === 'niteroi') G.save.nit = 1; else G.save.name = nm; aplica(); store(); if (G.save.tut) start(true); else intro(); }; }
// ---------- historinha: quatro quadrinhos tirados do próprio mundo ----------
function intro() {
  $('#capa').hidden = true; G.mode = 'intro'; const nome = G.save.name || 'uma heroína de orelhinhas'; cast.forEach(m => m.visible = false); G.hero.root.visible = false; const tmp = []; const add = m => { scene.add(m); tmp.push(m); return m; }, clean = () => { tmp.forEach(m => m.free ? m.free() : m.removeFromParent()); tmp.length = 0; }; const pics = [], land = innerWidth > innerHeight, pw = land ? Math.min(900, innerWidth) / 2 - 16 : innerWidth - 24, ph = land ? (innerHeight - 96) / 2 : (innerHeight - 120) / 4, W = 480, Hh = Math.round(clamp(W * ph / pw, 170, 420)), k = clamp(1.65 / (W / Hh), .62, 1.1);
  const set = (h, f = 0) => { sky.hour = h; sky.frozen = true; };
  const at = (x, y, z) => { updateSky(0, new T.Vector3(x, y, z), cam); ren.shadowMap.needsUpdate = true; }; at(0, 1, 70); pics.push(sceneShot([-22, 19, 128], [46, 13, 40], W, Hh, 52 * k));
  for (let i = 0; i < 6; i++) { const m = add(makeCat(COATS[i])); m.position.set(-31 + i * 1.7, PAV, -1 + (i % 2) * .9); m.rotation.y = rnd(-.6, .6); } const s = add(makeAirship()); s.position.set(-20, 4.6, 0); s.scale.setScalar(.62); s.rotation.y = -1; const b = add(makePerson(BARAO, 1.25)); b.position.set(-24.4, PAV, 7.2); b.rotation.y = -.25; b.swing.value = .9; at(-26, 1, 3); pics.push(sceneShot([-26, 2.9, 11.5], [-25.6, 4.3, -4], W, Hh, 60 * k)); clean();
  for (let i = 0; i < 17; i++) { const m = add(makeCat(CATS[i % 15].c, 2.3)); m.position.set(-2 + (i % 6 - 2.5) * 2.7 + rnd(-.6, .6), 8.2 + Math.floor(i / 6) * 2.3 + rnd(-.5, .5), 74 + rnd(-3, 3)); m.rotation.set(rnd(6), rnd(6), rnd(6)); m.swing.value = 1.1; } at(-2, 1, 74); pics.push(sceneShot([-2, 4.5, 86], [-2, 11.4, 70], W, Hh, 62 * k)); clean();
  G.hero.root.visible = true; pl.squash = 0; const hp = pl.p.clone(), hy = pl.yaw; setPos(15, PAV, 9, 0); setFace('foco', 9); for (let i = 0; i < 40; i++) { G.pose = null; poseHero(G.hero, .05, { st: 'livre', on: true, speed: 0 }); } G.hero.armL.rotation.set(0, 0, -.9); G.hero.armR.rotation.set(-2.6, 0, .4); G.hero.root.position.copy(pl.p); G.hero.root.rotation.set(0, .15, 0); at(15, 1, 9); pics.push(sceneShot([15.7, PAV + 1.05, 11.7], [15.25, PAV + 1.12, 9], W, Hh, 52 * k)); setPos(hp.x, hp.y, hp.z, hy);
  const T_ = [['Era uma vez um Rio cheio de gatinhos.', 'Que vida boa!'], ['Até que veio o Barão Atchim...', 'AAA... TCHIM!!!'], ['30 gatinhos voaram pela cidade!', 'MIAAAU!'], [`Mas ${nome} ouve cada miado.`, 'Deixa comigo!']];
  const w = el('div', 'gibi'), g = el('div', 'quadros'); w.append(g); $('#jogo').append(w); let i = -1; const bt = el('button', 'bt'); bt.type = 'button'; const nx = () => { i++; if (i > 3) { w.classList.add('sai'); setTimeout(() => w.remove(), 420); start(false); return; } sfx.vira(); const p = el('figure', 'quadro q' + i); p.append(pics[i], el('figcaption', '', T_[i][0]), el('b', '', T_[i][1])); g.append(p); say(T_[i][0] + ' ' + T_[i][1]); bt.textContent = i < 3 ? 'Próximo' : 'Bora!'; if (i === 1) sfx.atchim(); if (i === 2) [0, 150, 330].forEach(d => setTimeout(() => sfx.miau(rnd(.8, 1.6)), d)); }; bt.onclick = nx; w.append(bt); nx();
}
function start(cont) {
  $('#capa').hidden = true; cast.forEach(m => m.free()); cast.length = 0; G.cam.over = null; G.hero.root.visible = true; G.pose = null; sky.frozen = false; sky.hour = cont ? rnd(8, 15) : 8.8; sky.wx = 'sol'; sky.left = 80; G.home(); G.cam.look.copy(pl.p); G.cam.dist = 6; placePeds(); G.mode = 'jogo'; document.body.classList.add('jogando'); G.ui.refresh(); setFace('feliz', 1.5); G.evT = cont ? 26 : 34; if (cont) G.ui.caption(`${G.save.name ? G.save.name + ' v' : 'V'}oltou! Toque na casinha para ver seus gatinhos!`); }
// ---------- tutorial curtinho ----------
let moved = 0, glided = 0;
function tutorial(dt) { const s = G.save; if (s.tut > 2) return; if (s.tut === 0) { moved += (pl.speed || 0) * dt; if (moved > 5) { s.tut = 1; store(); sfx.peixe(); } } else if (s.tut === 1) { if (s.cats.includes('pacoca')) { G.hint = null; s.tut = 2; store(); } else G.hint = { x: 21, z: 9, t: 5 }; } else { if (pl.glide) glided += dt; if (glided > .7) { s.tut = 3; store(); sfx.vence(); confetti(pl.p, 30); setTimeout(() => G.ui.caption('Muito bem! A patinha faz você miar e chama gatinhos. Toque no troféu para ver as brincadeiras!'), 600); G.evT = 24; } } }
// ---------- laço principal ----------
let last = 0, st = 0, hushT = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = Math.min(.25, (now - last) / 1000 || .016); last = now; if (document.hidden) return; frame(Math.min(raw, .05)); quality(raw);
}
function frame(dt) {
  G.t += dt; G.dt = dt; U.uTime.value = G.t % 3600; const M = G.mode;
  if (M === 'jogo') {
    G.offers.length = 0; G.freeze = Math.max(0, G.freeze - dt); const sub = dt > .034 ? 2 : 1; for (let i = 0; i < sub; i++) updatePlayer(dt / sub); updateCats(dt); updateLife(dt); updatePlay(dt); updateGames(dt); updateMar(dt); updateIlha(dt); updateNiteroi(dt); updateCasa(dt); updatePlatina(dt); updateHome(dt); tutorial(dt); porteira(dt); G.played += dt; if (G.played > 1500 && !G.mission && !G.ev) { G.played = 0; G.ui.pause('Que tal beber água e esticar as pernas? O Rio espera por você.'); } st += dt; if (st > 12) { st = 0; store(); }
  } else if (M === 'capa') { cast.forEach((m, i) => { m.tail.value = Math.sin(G.t * 2 + i) * .5; m.rotation.z = Math.sin(G.t * 1.6 + i) * .05; }); }
  if (M === 'capa' || M === 'jogo') updateHero(dt); else if (M === 'menu') updateHero(dt * .6);
  if (M === 'menu' && G.mostra) G.mostra(dt, cam); else if (M === 'menu' && G.showcase) { const a = pl.yaw + Math.sin(G.t * .7) * .7, pt = innerHeight > innerWidth; const off = pt ? -1.0 : 0; cam.position.set(pl.p.x + Math.sin(a) * 3.6, pl.p.y + 1.3, pl.p.z + Math.cos(a) * 3.6); cam.lookAt(pl.p.x, pl.p.y + .85 + off, pl.p.z); if (!pt) { cam.translateX(1.1); } } else if (M !== 'intro') updateCam(dt);
  sky.fundo = cam.position.y < -.15 && M !== 'intro' ? -cam.position.y : 0; recT -= dt; if (recT < 0 || Math.abs(recX - cam.position.x) + Math.abs(recZ - cam.position.z) > 50) { recT = .5; recorta(recX = cam.position.x, recZ = cam.position.z); }
  if (M !== 'intro') { updateSky(M === 'menu' ? 0 : dt, pl.p, cam); scene.background = sky.fundo || sky.casa ? fundoBg.copy(U.uFog.value) : null; updateFx(M === 'menu' ? 0 : dt); }
  if (M === 'jogo') { updateHud(dt); if (snd.mood === 'dia' || snd.mood === 'noite') snd.mood = isNight() ? 'noite' : 'dia'; ambient(dt, Math.max(0, 112 - pl.p.z), sky.cur.rain, sky.night); }
  if (M !== 'intro') ren.render(scene, cam);
}
window.__G = G; window.__dbg = { GAMES, nivel,  frame, sky, setWx, rollEvent, talk, npcs, live, setPos, EV, U, ren: () => ren };
export default () => { const h = window.claude && window.claude.hot; if (h && h.ready) h.ready(d => boot(d)); else boot(h ? h.data : null); };
