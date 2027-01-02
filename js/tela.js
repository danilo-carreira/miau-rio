// Qualidade da imagem conforme o aparelho: começa num palpite (modelo da placa, memória), mede os quadros por segundo enquanto se joga e guarda o que deu certo.
// O jogo continua igual: mudam nitidez, a que distância as coisas ficam leves e de quanto em quanto tempo a sombra é refeita.
import { U, VISTA, clamp } from './ink.js';
import { light } from './sky.js';
import { G } from './state.js';
const pl = G.pl;

// pr: nitidez; sm: nitidez da sombra; sc: até quantos metros em volta tem sombra; sp: refaz a sombra a cada tantos quadros; d, tinta, gente, somb, risco, longe: ver VISTA (ink.js)
const N = [
  { pr: 2, sm: 2048, sc: 38, sp: 1, d: [112, 240, 400], tinta: 1e9, gente: 1.5, somb: 0, risco: 0, longe: 170 },
  { pr: 1.5, sm: 1024, sc: 38, sp: 2, d: [80, 170, 290], tinta: 330, gente: 1.1, somb: 1, risco: 0, longe: 0 },
  { pr: 1.3, sm: 1024, sc: 34, sp: 2, d: [52, 120, 200], tinta: 190, gente: .8, somb: 1, risco: 0, longe: 0 },
  { pr: 1.1, sm: 1024, sc: 27, sp: 3, d: [26, 90, 160], tinta: 110, gente: .55, somb: 2, risco: 1, longe: 0 },
  { pr: .9, sm: 512, sc: 20, sp: 4, d: [8, 45, 95], tinta: 60, gente: .35, somb: 2, risco: 1, longe: 0 },
];
export const tela = { q: 0, fps: 0, placa: '', trava: 0 };
const CH = 'miau-tela'; let ax = 0, az = 0, bx = 0, by = 0, bz = 0, ren, aplica, salvo = {}, quadro = 0, t = 0, nf = 0, espera = 3, ruins = 0, bom = 0, piso = 0, antes = null, fixo = 0, so30 = 0, solta = 0, tranco = 0, curto = 0; // curto: no automático, este aparelho não aguentou o horizonte longe
const guarda = () => { try { localStorage.setItem(CH, JSON.stringify(fixo === 2 ? { q: tela.q, fixo: 1, curto } : { q: tela.q, curto })); } catch (e) { } }; // fixo 2: quem joga escolheu no menu

// palpite para a primeira vez: placas de vídeo de celulares simples já começam leves
export function palpite() {
  const p = tela.placa, mem = navigator.deviceMemory || 8; let q = 0;
  if (/Mali-(4\d\d|T\d|G31|G51)|Adreno\D*[345]\d\d|Rogue|GE8\d/i.test(p)) q = 3; else if (/Mali-G(37|52|57)(?!\d)|Adreno\D*6[01]\d|PowerVR/i.test(p)) q = 2; else if (/Mali-G(68|7[126])(?!\d)|Adreno\D*6[2-4]\d/i.test(p)) q = 1;
  return Math.max(q, mem <= 2 ? 3 : mem <= 3 ? 2 : 0);
}
export function iniciaTela(r, f) {
  ren = r; aplica = f; try { const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); tela.placa = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch (e) { }
  try { salvo = JSON.parse(localStorage.getItem(CH)) || {}; } catch (e) { } fixo = salvo.fixo ? 2 : 0; curto = salvo.curto ? 1 : 0; const sabe = Number.isInteger(salvo.q), q = sabe ? clamp(salvo.q, 0, N.length - 1) : palpite(); piso = sabe ? Math.max(0, q - 1) : 0; muda(q, 1); // a cada vez que abre, pode tentar subir um degrau só
}
// escolha no menu: -1 volta para a automática, que recomeça do palpite e mede de novo
export const NIVEIS = [['Automática', 'O jogo escolhe pelo celular'], ['Máxima', 'A mais bonita'], ['Alta', 'Bonita e mais ligeira'], ['Média', 'Equilibrada'], ['Leve', 'Para quando trava um pouco'], ['Bem leve', 'Para quando trava muito']];
export const escolhida = () => fixo === 2 ? tela.q : -1;
export function escolhe(q) { curto = 0; fixo = q < 0 ? 0 : 2; antes = null; piso = so30 = solta = tela.trava = 0; muda(q < 0 ? palpite() : q); }
export const nitidez = () => Math.min(devicePixelRatio || 1, N[tela.q].pr);
export function muda(q, calado) {
  tela.q = G.nivelQ = q; const o = N[q]; Object.assign(VISTA, o); if (curto && fixo !== 2) VISTA.longe = 0; U.uFino.value = q > 1 ? 0 : 1;
  const s = light && light.shadow; if (s && s.mapSize.x !== o.sm) { if (s.map) { s.map.dispose(); s.map = null; } s.mapSize.setScalar(o.sm); } if (s && s.camera.right !== o.sc) { const c = s.camera; c.left = c.bottom = -o.sc; c.right = c.top = o.sc; c.updateProjectionMatrix(); } if (s) { const t = 2 * o.sc / o.sm; s.bias = -t * 1.3 / 165; s.normalBias = .028 + t * .75; } /* folga do tamanho do ponto da sombra: menos que isso faz listra, mais que isso descola a sombra do pé */
  espera = 1.5; t = nf = ruins = bom = 0; if (!calado) guarda(); aplica && aplica();
}
// com a personagem parada, a sombra só é refeita de vez em quando; andando, a cada quadro, senão ela ficaria para trás dos pés
export const comSombra = desenha => { const p = light.target.position, s = light.shadow, quer = s.autoUpdate, parado = s.map && p.x === ax && p.z === az && Math.hypot(pl.p.x - bx, pl.p.y - by, pl.p.z - bz) < .012; ax = p.x; az = p.z; bx = pl.p.x; by = pl.p.y; bz = pl.p.z; s.autoUpdate = !s.map || quer && (!parado || ++quadro % N[tela.q].sp === 0); desenha(); s.autoUpdate = quer; };
// pula quadros para ficar em 30 certinhos quando o aparelho não aguenta 60: fica bem mais liso do que oscilar
export const pula = ms => tela.trava && ms < 30;

export function mede(dt) {
  if (document.hidden || G.mode !== 'jogo' && G.mode !== 'filme') { t = nf = tranco = 0; return; } if (dt < .24) tranco = 0; else if (++tranco < 4) { t = nf = 0; return; } // um tranco sozinho não conta; quatro seguidos, sim if (espera > 0) { espera -= dt; return; }
  t += dt; nf++; if (t < 1.2 || nf < 12 && t < 2.4) return; const ms = t / nf * 1000; t = nf = 0; tela.fps = Math.round(1000 / ms); if (fixo === 2 && ms > 48 && tela.q < N.length - 1 && ++ruins === 4) G.ui.toast('Está travando? Abra o menu, toque em Imagem e escolha Automática.', 'olho'); if (fixo) return; const q = tela.q, lim = q > 2 || so30 ? 37 : 24;
  if (tela.trava ? ms > 38 : ms > lim) {
    bom = 0; if (++ruins < 2) return; if (VISTA.longe && ms < 45) { curto = 1; VISTA.longe = ruins = 0; guarda(); return; } // primeiro encurta só o horizonte
    if (q === N.length - 1) { tela.trava = 0; solta = 1; ruins = 0; return; }
    if (antes && ms > antes.ms * .93 && q > 1) { const v = ms < 36 ? antes.q0 : Math.max(antes.q0, 2); antes = null; if (ms < 36) so30 = 1; else fixo = 1; piso = v; muda(v); return; } // baixar a imagem não adiantou: é a economia de bateria segurando em 30 quadros, ou o processador. Então fica bonito
    antes = antes ? { ...antes, ms: Math.min(antes.ms, ms) } : { ms, q0: q }; piso = Math.max(piso, q + 1); tela.trava = 0; muda(Math.min(N.length - 1, q + (ms > 110 ? 4 : ms > 50 ? 2 : 1))); return;
  }
  ruins = 0; if (q > 2 && !tela.trava && !solta && ms > 20.5) { tela.trava = 1; guarda(); return; }
  if (ms < 18.5 && q > piso) { bom += 1.2; if (bom > 14) { antes = null; muda(q - 1); } } else bom = 0; // sobrou fôlego: sobe um degrau, e nunca volta ao que já travou
}
// uma linha no menu de pausa, para um adulto conferir o que o jogo escolheu
export const comoEsta = () => { const m = tela.placa.match(/(Mali-[\w ]*\w|Adreno[^,]*\d|PowerVR[^,]*\w|Xclipse[^,]*\w|Apple[^,)]*\w)/); return `Imagem ${NIVEIS[tela.q + 1][0].toLowerCase()}${fixo === 2 ? '' : ', no automático'}${tela.fps ? ` · ${tela.fps} quadros por segundo` : ''}${m ? ' · ' + m[1].replace(/\(TM\) ?/, '') : ''}`; };
