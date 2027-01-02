// Liga tudo: carrega, mostra a capa, conta a historinha e roda o jogo.
import { updateMato } from './mato.js';
import { T, U, Geo, clamp, rnd, SS, VISTA, nivel as malha } from './ink.js';
import { buildWorld, PAV, CITY, root, recorta, mostraFila } from './world.js';
import { buildSky, updateSky, sky, setWx, isNight, light } from './sky.js';
import { G, load, store, cloud, wipe } from './state.js';
import { buildHero, makeCat, makePerson, makeAirship, BARAO, COATS, ESC, heroi } from './chars.js';
import { initFx, updateFx, confetti, burst, SH, fxMesh, pow } from './fx.js';
import { updatePlayer, updateHero, updateCam, poseHero, setPos, dismount, alight, setFace } from './player.js';
import { updateCats, updateHome, live } from './cats.js';
import { buildPeds, placePeds, peds, cars, vehs, zoo, buildCars, buildZoo, buildFish, buildVehicles, buildRides, updateLife } from './life.js';
import { buildPlay, updatePlay, rollEvent, talk, npcs, EV } from './play.js';
import { updateHud, bindInput, buildMap, $ } from './ui.js';
import { buildGames, updateGames, stopDrive, GAMES, nivel } from './games.js';
import { sfx, snd, initAudio, ambient, initVoice, say } from './audio.js';
import { sceneShot, catPic } from './snap.js';
import { CATS } from './content.js';
import { buildNiteroi, updateNiteroi } from './niteroi.js';
import { buildAvenida, updateAvenida } from './avenida.js';
import { buildTunel, updateTunel } from './tunel.js';
import { buildRuas } from './ruas.js';
import { buildGavea, updateGavea } from './gavea.js';
import { buildRecreio, updateRecreio } from './recreio.js';
import { buildAssombrado, updateAssombrado, PORTA_B } from './assombrado.js';
import { casaB, updateBruxa, fechaBruxa, saiBruxa } from './bruxa.js';
import { vulcao, updateVulcao, fechaVulcao, saiVulcao, testeV, sorteia, escorre } from './vulcao.js';
import { updateDinos, PORTA_V, lanca, testeDinos } from './dinos.js';
import { updateVarinha } from './varinha.js';
import { buildKm, updateKm } from './km.js';
import { updateSons } from './sons.js';
import { chuva } from './chuva.js';
import { agua } from './agua.js';
import { aquece } from './gravados.js';
import { olhaTeto } from './teto.js';
import './musica.js';
import { buildHelipontos, buildHelis, updateHeli } from './heli.js';
import { updateKart } from './kart.js';
import { buildPonte, updatePonte, updateRadio } from './ponte.js';
import { buildIlha, updateIlha, arrumaBaus } from './ilha.js';
import { buildMar, buildVida, updateMar } from './mar.js';
import { buildCasa, updateCasa, entraCasa, saiCasa, fechaCasa, casa, placaCasa } from './casa.js';
import { buildCidade, updateCidade } from './cidade.js';
import { buildAeroporto, updateAeroporto } from './aeroporto.js';
import { updateLojas, saiLoja, fechaLoja, abreLojas, loja } from './lojas.js';
import { updatePlatina } from './platina.js';
import { updateFisica } from './fisica.js';
import { updatePortas, portas } from './portas.js';
import { buildMoradores, updateMoradores, fixos, MORADORES } from './moradores.js';
import { buildHistoria, updateHistoria, comeca, CAP } from './historia.js';
import './historia2.js';
import './novas.js';
import './volei.js';
import './clima.js';
import { buildParque, updateParque } from './parque.js';
import { buildMar2, updateMar2 } from './mar2.js';
import { updateGruta, fechaGruta, entraGruta } from './gruta.js';
import { buildOeste } from './oeste.js';
import { buildNiemiau, updateNiemiau } from './niemiau.js';
import { buildLivro2, updateLivro2, comeca2, L2 } from './livro2.js';
import { updateOndas } from './ondas.js';
import { updateSurfe } from './surfe.js';
import { preparaFilme, comecaFilme, updateFilme, acabaFilme } from './abertura.js';
import { buildPalco, updatePalco } from './livro2cap.js';
import { buildTrem, updateTrem } from './trem.js';
import { buildJacare, updateJacare } from './jacare.js';
import { buildJogos3, buildPipas, updateJogos3 } from './jogos3.js';
import { buildOnibus, updateOnibus } from './onibus.js';
import { buildFarol, updateFarol } from './farol.js';
import { buildCastelo, updateCastelo } from './castelo.js';
import { updateReino, fechaReino, saiReino, entraReino } from './reino.js';
import { updateReino2 } from './reino2.js';
import { updateMapa, caminho } from './mapa.js';
import { buildBalancos, updateBalancos } from './balanco.js';
import { buildPraia, updatePraia } from './praia.js';
import { buildObjetos, indexaFolhas, updateObjetos } from './objetos.js';
import { iniciaTela, nitidez, comSombra, pula, mede, tela, muda } from './tela.js';
import { retoma, updateRetoma } from './retoma.js';
import { cova, updateCaverna, fechaCova, saiCova, entraCova } from './caverna.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const bar = p => { const b = $('#carga i'); if (b) b.style.width = p + '%'; }, tickFrame = () => new Promise(r => setTimeout(r, 0));
// conta de posição só para quem aparece e mexeu desde a última vez (ou trocou de pai)
{ const P = T.Object3D.prototype, f = P.updateMatrixWorld, g = P.updateMatrix;
  P.updateMatrix = function () { const p = this.position, q = this.quaternion, s = this.scale, c = this.nc_; if (!c) this.nc_ = [p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z, this.parent]; else if (c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q.x && c[4] === q.y && c[5] === q.z && c[6] === q.w && c[7] === s.x && c[8] === s.y && c[9] === s.z && c[10] === this.parent) return; else { c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q.x; c[4] = q.y; c[5] = q.z; c[6] = q.w; c[7] = s.x; c[8] = s.y; c[9] = s.z; c[10] = this.parent; } g.call(this); };
   P.updateMatrixWorld = function (forca) { if (this.visible || forca) f.call(this, forca); }; }
const pl = G.pl; let ren, scene, cam; const cast = [];

async function boot(hot) {
  G.touchy = matchMedia('(pointer:coarse)').matches; load(); G.reduce = matchMedia('(prefers-reduced-motion:reduce)').matches; bar(38); await tickFrame();
  const cv = $('#tela'); ren = G.renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); ren.outputColorSpace = T.LinearSRGBColorSpace; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.info.autoReset = true;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); store(); try { sessionStorage.miauVolta = G.mode === 'jogo' || G.mode === 'menu' ? 2 : 1; } catch (x) { } setTimeout(() => location.reload(), 600); });
  scene = G.scene = new T.Scene(); cam = G.camera = new T.PerspectiveCamera(60, 1, .2, 1300); G.world = root; buildWorld([buildPonte, buildNiteroi, buildIlha, buildMar, buildCasa, buildCidade, buildAeroporto, buildParque, buildMar2, buildOeste, buildNiemiau, buildPalco, buildRecreio, buildAssombrado, buildTunel, buildTrem, buildJogos3, buildAvenida, buildOnibus, buildObjetos, buildPraia, buildGavea, buildKm, buildHelipontos, buildRuas]); indexaFolhas(); abreLojas(); scene.add(root); fundoBg = new T.Color(); bar(60); await tickFrame(); buildSky(scene); buildFarol(scene); initFx(scene); bar(68); await tickFrame();
  G.hero = buildHero(G.save.look); scene.add(G.hero.root); buildRides(); buildVehicles(); buildCars(); bar(78); await tickFrame(); buildPeds(); buildZoo(); buildFish(); buildPlay(); buildGames(); buildVida(); buildBalancos(); buildJacare(); buildPipas(); buildMoradores(); buildHistoria(); buildLivro2(); buildCastelo(); buildHelis(); buildMap(); aplica(); bar(90); await tickFrame(); try { catPic(CATS[0]); } catch (e) { }
  G.makeBoard = () => { const g = new Geo(); g.sph(0, 0, 0, .34, .05, 1, '#ff5d9d', { seg: 12 }); g.box(0, .03, 0, .06, .05, 1.7, '#fff'); return g.mesh(); };
  G.dress = () => { // veste de novo e leva junto o que estava preso em quem joga (veículo, encomenda, raquete)
    const o = G.hero, n = G.hero = buildHero(G.save.look); for (const k of ['root', 'head', 'armR']) for (const c of [...o[k].children]) if (!o.partes.has(c)) { n[k].add(c); if (k === 'root') c.scale.multiplyScalar(o.root.scale.x / n.root.scale.x); }
    o.free(); scene.add(n.root); setFace('feliz', 1.5); burst(SH.estrela, pl.p, 14, { c: ['#ffd447', '#ff7bb0', '#49c6e5'] }); };
  G.home = () => { fechaCasa(); fechaLoja(); fechaCova(); fechaBruxa(); fechaVulcao(); fechaGruta(); stopDrive(); fechaReino(); if (pl.veh) dismount(0); if (pl.ride) alight(true); pl.st = 'livre'; setPos(15, PAV + .1, 11, Math.PI); G.cam.pitch = .27; pl.on = true; };
  sky.calmo = G.reduce; sky.onThunder = forte => { if (sky.fundo) return; setTimeout(() => sfx.raio(forte), forte ? rnd(200, 900) : rnd(1200, 2600)); if (forte && G.mode === 'jogo' && !G.emCasa()) { const f = cam.getWorldDirection(new T.Vector3()); pow('CABRUM!', new T.Vector3(cam.position.x + f.x * 30, cam.position.y + 11, cam.position.z + f.z * 30), { dy: 0, s: 54, c: '#ffe600' }); setFace('uau', .8); } };
  sky.falta = () => CATS.filter(c => c.se && c.se.wx && !c.se.wx.includes('sol') && !G.save.cats.includes(c.id) && !(c.min && G.save.cats.length < c.min)).flatMap(c => c.se.wx); sky.onChange = k => { if ((k === 'chuva' || k === 'temporal') && !G.ev && Math.random() < .75) G.evT = Math.min(G.evT, rnd(14, 24));  if (G.mode === 'jogo' && G.save.tut > 2 && !G.ev) { const t = { chuva: 'Ploc, ploc... lá vem chuva!', temporal: 'Eita, temporal! Quem gosta de trovão?', arco: 'Olha o arco-íris! O que tem no fim dele?', neblina: 'Que neblina! Parece algodão-doce.', vento: 'Que ventania! Segura as orelhas!' }[k]; if (t) G.ui.caption(t); } };
  const A = window.__abre, filme = !(A.volta || hot && hot.play); /* a abertura passa toda vez que o jogo é aberto */ iniciaTela(ren, resize); addEventListener('resize', resize); bindInput(); capaScene(); if (filme) preparaFilme(); ren.compile(scene, cam); bar(100); await tickFrame(); G.ui.refresh(); $('#capa').classList.add('pronta'); form(); requestAnimationFrame(loop); initVoice(); cloud(() => { aplica(); G.ui.refresh(); if (G.mode === 'capa') { G.dress(); form(); } else if (G.mode === 'filme') trocou = 1; });
  if (hot && hot.play) { start(true); if (hot.p) { setPos(...hot.p); sky.hour = hot.h; sky.wx = hot.w; } }
  try { window.claude && window.claude.hot && window.claude.hot.snapshot(() => ({ play: G.mode === 'jogo' || G.mode === 'menu', p: [pl.p.x, pl.p.y + .5, pl.p.z, pl.yaw], h: sky.hour, w: sky.wx })); } catch (e) { }
  if (!(hot && hot.play) && A.volta > 1 && G.save.onde && G.save.tut && G.save.casa.estilo) { start(true); await new Promise(r => setTimeout(r, 750)); } // a página caiu no meio da brincadeira: volta direto, sem capa
  A.pronto = 1; window.__pronto = 1; if (!filme) { hot && hot.play || await A.fim; A.sai(); return; } await A.fim; if (G.mode !== 'capa') { A.sai(); return; } $('#capa').hidden = true; cast.forEach(m => m.visible = false); comecaFilme(() => { cast.forEach(m => m.visible = true); sky.hour = 15.4; sky.frozen = true; G.mode = 'capa'; $('#capa').hidden = false; if (trocou) { G.dress(); form(); } }); await new Promise(r => setTimeout(r, 120)); A.sai();
}
let trocou = 0, fundoBg, recT = 0, recX = 0, recZ = 0, recF = false;
function aplica() { arrumaBaus(); placaCasa(); G.arrumaHistoria(); G.arrumaTrufas(); } // o que depende do progresso salvo
G.emCasa = () => !!(casa.on || loja.on || cova.on || casaB.on || vulcao.on || G.noReino); G.portaFora = () => vulcao.on ? [PORTA_V.x, PORTA_V.z] : casaB.on ? [PORTA_B.x, PORTA_B.z] : cova.on ? [940, -78] : null; G.entraCasa = () => entraCasa(); G.saiCasa = () => G.noReino ? saiReino() : vulcao.on ? saiVulcao() : cova.on ? saiCova() : casaB.on ? saiBruxa() : loja.on ? saiLoja() : saiCasa();
G.buzina = () => { const k = pl.veh.k; if (k === 'trice') { sfx.miau(.45, .3); pow('MUUUF!', pl.p, { dy: 2.6 }); } else if (k === 'rex') { sfx.miau(.3, .5); sfx.trovao(.4); pow('RAAAWR!', pl.p, { dy: 3.6, s: 66 }); G.cam.shake = .5; } else if (k === 'miauzao') { sfx.miau(.42, .4, 1); sfx.ronron(); pow('MIAAAAAU!', pl.p, { dy: 3, s: 60 }); G.cam.shake = .4; } else if (k === 'jacare') { sfx.sapo(.7); pow('NHAC!', pl.p, { dy: 2.2, c: '#b7e06a' }); } else if (k === 'nariz') { sfx.atchim(); pow('ATCHIM!', pl.p, { dy: 2.2, c: '#c9b2f2' }); } else { sfx.bibi(k); pow(k === 'bike' || k === 'patinete' ? 'TRIM TRIM!' : 'BIBI!', pl.p, { dy: 2, c: '#ffd447' }); } burst(SH.nota, pl.p, 4, { c: '#ffd447', g: -1, y: 1.6 }); };
function resize() { const w = innerWidth, h = innerHeight; const pr = nitidez(); ren.setPixelRatio(pr); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); U.uDot.value = clamp(4.1 * pr, 3.2, 8); U.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / h * 1.5; fxMesh.material.uniforms.uH.value = h * pr * .9; }

// ---------- capa ----------
function capaScene() { sky.hour = 15.4; sky.frozen = true; const x = 66, z = 88.5; setPos(x, CITY + .05, z, -Math.PI / 2 + .12); pl.on = true; const add = (c, dx, dz, r, s) => { const m = makeCat(c, s); m.position.set(x + dx * .86, CITY + .05, z + dz * .86); m.rotation.y = r; scene.add(m); cast.push(m); }; add(CATS[0].c.sono ? { ...CATS[0].c, sono: 0 } : CATS[0].c, -.75, -.95, -1.2, 1.05); add(CATS[11].c, -.55, .95, -1.9, 1); add(CATS[14].c, .5, 1.6, -1.9, .9); add(CATS[1].c, .4, -1.7, -1.3, .9);
  G.cam.over = (dt, c) => { const pt = innerHeight > innerWidth, t = G.t * .25, sobe = pt ? clamp($('#capaForm').offsetHeight / innerHeight - .39, 0, .25) : 0, d = (pt ? 6 + sobe * 9 : 4.6) * ESC; c.position.set(x - d, CITY + .85 + Math.sin(t) * .1, z + Math.sin(t) * .5 + (pt ? .1 : -.35)); c.lookAt(x, CITY + ESC * (pt ? .55 - sobe * 3.1 : c.aspect > 1.9 && innerHeight < 521 ? 1.05 : .82), z + ESC * (pt ? 0 : innerHeight < 521 ? .55 : -1.05)); if (c.fov !== (pt ? 54 : 42)) { c.fov = pt ? 54 : 42; c.updateProjectionMatrix(); } }; }
function form() {
  const s = G.save, i = $('#nome'), de = s.look.h || 'menina', lido = () => i.value.trim().slice(0, 14); i.value = s.name || ''; $('#herois').replaceChildren(G.ui.herois(() => { s.nomes[de] = lido(); store(); form(); })); i.oninput = () => { $('#herois .on span').textContent = lido() || heroi().n; }; // o nome fica com quem estava escolhido quando foi escrito
   $('#bComeca').textContent = s.cats.length || s.tut ? 'Continuar!' : 'Começar!'; $('#progresso').textContent = s.cats.length ? `${s.cats.length} de ${CATS.length} gatinhos no álbum` + (s.onde ? `. Você parou ${/^(no|na|em|dentro|numa) /.test(s.onde.r) ? s.onde.r : 'em: ' + s.onde.r}` : '') : `${CATS.length} gatinhos perdidos em duas cidades`; $('#bNovo').hidden = !(s.cats.length || s.tut); const v = $('#bVoz'), vt = () => { v.setAttribute('aria-pressed', !!G.save.voz); v.lastElementChild.textContent = G.save.voz ? 'Leitura em voz alta ligada' : 'Ler os balões em voz alta'; }; vt(); v.onclick = () => { initAudio(); G.save.voz = G.save.voz ? 0 : 1; vt(); say('Oi! Vou ler os balões para você.'); };
  let sure = 0; $('#bNovo').onclick = e => { if (!sure) { sure = 1; e.currentTarget.textContent = 'Apagar tudo? Toque de novo'; setTimeout(() => { sure = 0; $('#bNovo').textContent = 'Começar do zero'; }, 3500); return; } wipe(); aplica(); G.dress(); form(); G.ui.refresh(); };
  $('#capaForm').onsubmit = e => { e.preventDefault(); acabaFilme(); initAudio(); sfx.vira(); i.blur(); G.save.name = i.value.trim().slice(0, 14); aplica(); store(); const vai = () => G.save.tut ? start(true) : intro(); if (G.save.casa.estilo) vai(); else { $('#capa').hidden = true; G.ui.estilo(vai); } }; }
// ---------- historinha: quatro quadrinhos tirados do próprio mundo ----------
function intro() {
  $('#capa').hidden = true; G.mode = 'intro'; const nome = G.save.name || heroi().conta; cast.forEach(m => m.visible = false); G.hero.root.visible = false; const tmp = []; const add = m => { scene.add(m); tmp.push(m); return m; }, clean = () => { tmp.forEach(m => m.free ? m.free() : m.removeFromParent()); tmp.length = 0; }; const pics = [], land = innerWidth > innerHeight, pw = land ? Math.min(900, innerWidth) / 2 - 16 : innerWidth - 24, ph = land ? (innerHeight - 96) / 2 : (innerHeight - 120) / 4, W = 480, Hh = Math.round(clamp(W * ph / pw, 170, 420)), k = clamp(1.65 / (W / Hh), .62, 1.1);
  const set = (h, f = 0) => { sky.hour = h; sky.frozen = true; };
  const at = (x, y, z) => { updateSky(0, new T.Vector3(x, y, z), cam); ren.shadowMap.needsUpdate = true; }; at(0, 1, 70); pics.push(sceneShot([-22, 19, 128], [46, 13, 40], W, Hh, 52 * k));
  for (let i = 0; i < 6; i++) { const m = add(makeCat(COATS[i])); m.position.set(-31 + i * 1.7, PAV, -1 + (i % 2) * .9); m.rotation.y = rnd(-.6, .6); } const s = add(makeAirship()); s.position.set(-20, 4.6, 0); s.scale.setScalar(.62); s.rotation.y = -1; const b = add(makePerson(BARAO, 1.25)); b.position.set(-24.4, PAV, 7.2); b.rotation.y = -.25; b.swing.value = .9; at(-26, 1, 3); pics.push(sceneShot([-26, 2.9, 11.5], [-25.6, 4.3, -4], W, Hh, 60 * k)); clean();
  for (let i = 0; i < 17; i++) { const m = add(makeCat(CATS[i % 15].c, 2.3)); m.position.set(-2 + (i % 6 - 2.5) * 2.7 + rnd(-.6, .6), 8.2 + Math.floor(i / 6) * 2.3 + rnd(-.5, .5), 74 + rnd(-3, 3)); m.rotation.set(rnd(6), rnd(6), rnd(6)); m.swing.value = 1.1; } at(-2, 1, 74); pics.push(sceneShot([-2, 4.5, 86], [-2, 11.4, 70], W, Hh, 62 * k)); clean();
  G.hero.root.visible = true; pl.squash = 0; const hp = pl.p.clone(), hy = pl.yaw; setPos(15, PAV, 9, 0); setFace('foco', 9); for (let i = 0; i < 40; i++) { G.pose = null; poseHero(G.hero, .05, { st: 'livre', on: true, speed: 0 }); } G.hero.armL.rotation.set(0, 0, -.9); G.hero.armR.rotation.set(-2.6, 0, .4); G.hero.root.position.copy(pl.p); G.hero.root.rotation.set(0, .15, 0); at(15, 1, 9); pics.push(sceneShot([15 + .7 * ESC, PAV + 1.05 * ESC, 9 + 2.7 * ESC], [15 + .25 * ESC, PAV + 1.12 * ESC, 9], W, Hh, 52 * k)); setPos(hp.x, hp.y, hp.z, hy);
  const T_ = [['Era uma vez um Rio cheio de gatinhos.', 'Que vida boa!'], ['Até que veio o Barão Atchim...', 'AAA... TCHIM!!!'], [`${CATS.length} gatinhos voaram, até para Niterói!`, 'MIAAAU!'], [`Mas ${nome} ouve cada miado.`, 'Deixa comigo!']];
  const w = el('div', 'gibi'), g = el('div', 'quadros'); w.append(g); $('#jogo').append(w); let i = -1; const bt = el('button', 'bt'); bt.type = 'button'; const nx = () => { i++; if (i > 3) { w.classList.add('sai'); setTimeout(() => w.remove(), 420); start(false); return; } sfx.vira(); const p = el('figure', 'quadro q' + i); p.append(pics[i], el('figcaption', '', T_[i][0]), el('b', '', T_[i][1])); g.append(p); say(T_[i][0] + ' ' + T_[i][1]); bt.textContent = i < 3 ? 'Próximo' : 'Bora!'; if (i === 1) sfx.atchim(); if (i === 2) [0, 150, 330].forEach(d => setTimeout(() => sfx.miau(rnd(.8, 1.6)), d)); }; bt.onclick = nx; w.append(bt); nx();
}
// celular sem memória fecha a página que ficou por trás de outro aplicativo. Se isso acontecer no meio da brincadeira, ela volta direto de onde parou; abrindo ou recarregando de propósito, a abertura passa
let saiu = 0; function marcaVolta() { try { if (G.mode === 'jogo' || G.mode === 'menu') sessionStorage.miauJogo = Date.now(); } catch (x) { } }
document.addEventListener('visibilitychange', () => { if (!saiu) marcaVolta(); }); addEventListener('pagehide', () => { saiu = 1; try { delete sessionStorage.miauJogo; } catch (x) { } }); addEventListener('pageshow', () => { saiu = 0; });
function start(cont) {
  $('#capa').hidden = true; cast.forEach(m => m.free()); cast.length = 0; G.cam.over = null; G.hero.root.visible = true; G.pose = null; sky.frozen = false; sky.hour = cont ? rnd(8, 15) : 8.8; sky.wx = 'sol'; if (cont) setWx('sol', 80); sky.left = 80; G.home(); G.cam.look.copy(pl.p); G.cam.dist = 6; placePeds(); G.mode = 'jogo'; document.body.classList.add('jogando'); G.ui.refresh(); setFace('feliz', 1.5); G.evT = rnd(110, 180); marcaVolta(); if (cont) { const v = retoma(); G.ui.caption(`${G.save.name ? G.save.name + ' v' : 'V'}oltou! ${v ? 'Continue de onde parou.' : 'Toque na casinha para ver seus gatinhos!'}`); } }
// ---------- tutorial curtinho ----------
let moved = 0, glided = 0;
function tutorial(dt) { const s = G.save; if (s.tut > 2) return; if (s.tut === 0) { moved += (pl.speed || 0) * dt; if (moved > 5) { s.tut = 1; store(); sfx.peixe(); } } else if (s.tut === 1) { if (s.cats.includes('pacoca')) { G.hint = null; s.tut = 2; store(); } else G.hint = { x: 21, z: 9, t: 5 }; } else { if (pl.glide) glided += dt; if (glided > .7) { s.tut = 3; store(); sfx.vence(); confetti(pl.p, 30); setTimeout(() => G.ui.caption('Muito bem! A patinha faz você miar e chama gatinhos. Toque no troféu para ver as brincadeiras!'), 600); G.evT = rnd(110, 180); } } }
// ---------- laço principal ----------
let last = 0, st = 0, hushT = 0;
function loop(now) {
  requestAnimationFrame(loop); if (pula(now - last)) return; const raw = Math.min(.25, (now - last) / 1000 || .016); last = now; if (document.hidden) return; frame(G.mode === 'filme' ? raw : Math.min(raw, .066)); mede(raw);
}
function frame(dt) {
  G.t += dt; G.dt = dt; U.uTime.value = G.t % 3600; const M = G.mode;
  if (M === 'jogo') {
    G.offers.length = 0; G.freeze = Math.max(0, G.freeze - dt); const sub = dt > .034 ? 2 : 1; for (let i = 0; i < sub; i++) updatePlayer(dt / sub); updateOndas(dt); updateSurfe(); updateCats(dt); updateMato(); updateLife(dt); updateMoradores(dt); updateNiemiau(dt); updateHistoria(dt); updateLivro2(dt); updatePalco(dt); updateFisica(dt); updatePlay(dt); updateGames(dt); updateMar(dt); updateIlha(dt); updateNiteroi(dt); updatePonte(dt); updateRadio(dt); updateTunel(dt); updateAvenida(dt); updateCidade(dt); updateAeroporto(dt); updateLojas(dt); updateCasa(dt); updateCaverna(dt); updateObjetos(dt); updatePraia(dt); updateParque(dt); updateMar2(dt); updateGruta(dt); updateBalancos(dt); updateTrem(dt); updateJacare(dt); updateJogos3(dt); updateKart(dt); updateGavea(dt); updateRecreio(dt, sky.cur.wind); updateAssombrado(dt); updateBruxa(dt); updateVulcao(dt); updateDinos(dt); updateVarinha(dt); updateHeli(dt); updateKm(dt); updateOnibus(dt); updateCastelo(dt); updateReino(dt); updateReino2(dt); updateMapa(dt); updatePortas(dt); updatePlatina(dt); updateHome(dt); tutorial(dt); updateRetoma(dt); G.played += dt; if (G.played > 1500 && !G.mission && !G.ev) { G.played = 0; G.ui.pause('Que tal beber água e esticar as pernas? O Rio espera por você.'); } st += dt; if (st > 12) { st = 0; store(); }
  } else if (M === 'capa') { cast.forEach((m, i) => { m.tail.value = Math.sin(G.t * 2 + i) * .5; m.rotation.z = Math.sin(G.t * 1.6 + i) * .05; }); }
  if (M === 'capa' || M === 'jogo') updateHero(dt); else if (M === 'menu') updateHero(dt * .6); else if (M === 'filme') updateFilme(dt);
  if (M === 'menu' && G.mostra) G.mostra(dt, cam); else if (M === 'menu' && G.showcase) { const a = pl.yaw + Math.sin(G.t * .7) * .7, pt = innerHeight > innerWidth; const off = pt ? -.85 : 0; cam.position.set(pl.p.x + Math.sin(a) * 3, pl.p.y + 1.1, pl.p.z + Math.cos(a) * 3); cam.lookAt(pl.p.x, pl.p.y + .7 + off, pl.p.z); if (!pt) { cam.translateX(.92); } } else if (M !== 'intro' && M !== 'filme') updateCam(dt);
  sky.fundo = cam.position.y < -.15 && M !== 'intro' && !G.noReino ? -cam.position.y : 0; mostraFila(); recT -= dt; if (recT < 0 || recF !== sky.fundo > 0 || Math.abs(recX - cam.position.x) + Math.abs(recZ - cam.position.z) > 50) { recT = .5; recorta(recX = cam.position.x, recZ = cam.position.z, recF = sky.fundo > 0, cam.position.y); for (const o of root.children) if (o.pronto && o.faz && Math.abs(o.position.x - recX) + Math.abs(o.position.z - recZ) > 260) o.dorme(); for (const o of root.children) if (o.mats && o.mesh && o.visible) { const d = Math.hypot(o.position.x - recX, o.position.z - recZ), l = o.mesh.userData.line; const g_ = VISTA.gente; malha(o.mesh, d > 30 * g_ ? 2 : d > 14 * g_ ? 1 : 0); if (l) l.visible = d < Math.min(52, 46 * g_); if (o.somb === undefined) o.somb = o.mesh.castShadow; o.mesh.castShadow = o.somb && d < Math.min(36, 40 * g_); } }
  if (M !== 'intro') { updateSky(M === 'menu' ? 0 : dt, pl.p, cam); updateFarol(M === 'menu' ? 0 : dt); scene.background = sky.fundo || sky.casa ? fundoBg.copy(U.uFog.value) : null; updateFx(M === 'menu' ? 0 : dt); }
  if (M === 'jogo') { updateHud(dt); if (snd.mood === 'dia' || snd.mood === 'noite') snd.mood = isNight() ? 'noite' : 'dia'; { const r = sky.cur.rain * (G.noReino ? 0 : G.emCasa() ? .5 : sky.fundo ? .6 * (1 - SS(.3, 4.5, Math.max(sky.fundo, -pl.p.y))) : 1); chuva(dt, r, G.emCasa() ? 'dentro' : sky.fundo ? 'mar' : ''); } aquece(sky.cur.rain); agua(dt, G.emCasa() || G.noReino); updateSons(dt); ambient(dt, Math.max(0, 112 - pl.p.z), sky.cur.rain * (G.noReino ? 0 : G.emCasa() ? .22 : sky.fundo ? .6 * (1 - SS(.3, 4.5, Math.max(sky.fundo, -pl.p.y))) : 1), sky.fundo || G.emCasa() ? -1 : sky.night); }
  if (M !== 'intro') { olhaTeto(ren, scene, cam, dt, sky.chove); comSombra(() => ren.render(scene, cam)); }
}
window.__G = G; window.__dbg = { tela, muda, vulcao, testeV, testeDinos, sorteia, escorre, lanca, PORTA_V, comeca2, L2, entraReino, caminho, entraGruta, entraCova, cova, comeca, CAP, GAMES, nivel,  frame, sky, setWx, rollEvent, talk, fixos, MORADORES, portas, npcs, live, peds, cars, vehs, zoo, setPos, EV, U, ren: () => ren };
export default () => { const h = window.claude && window.claude.hot; if (h && h.ready) h.ready(d => boot(d)); else return boot(h ? h.data : null); };
