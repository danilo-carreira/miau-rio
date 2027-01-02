// Onde a criança parou: fica guardado junto com o progresso, e o jogo volta nesse ponto depois de fechar, recarregar ou trocar de aplicativo.
import { G, store } from './state.js';
import { sky } from './sky.js';
import { ground, push, regionAt } from './world.js';
import { pl, setPos, mount, startGlider } from './player.js';
import { vehs } from './life.js';
import { npcs, M } from './play.js';
import { ir, voar } from './games.js';
import { mergulha, pilota } from './mar.js';
import { voaVara } from './varinha.js';
import { voltaHeli } from './heli.js';
import { portas } from './portas.js';
import { casa, entraCasa } from './casa.js';
import { loja } from './lojas.js';
import { cova, entraCova, levaCova } from './caverna.js';
import { casaB, entraBruxa } from './bruxa.js';
import { vulcao, entraVulcao, levaVulcao } from './vulcao.js';
import { entraGruta } from './gruta.js';
import { entraCastelo } from './castelo.js';
import { comeca } from './historia.js';
import { comeca2 } from './livro2.js';

const NOME = { reino: 'no Reino de Nuvem', casa: 'em casa', loja: 'numa loja', bruxa: 'na casa da Bruxa', vulcao: 'dentro do vulcão', cova: 'na caverna do Roncador', gruta: 'na Gruta da Pérola' };
const dentro = () => G.noReino ? 'reino' : casa.on ? 'casa' : loja.on ? 'loja' : casaB.on ? 'bruxa' : vulcao.on ? 'vulcao' : cova.on ? 'cova' : G.naGruta ? 'gruta' : '';
const PE = ['livre', 'nado', 'veiculo'], aqui = () => [pl.p.x, pl.p.y, pl.p.z, pl.yaw].map(v => Math.round(v * 100) / 100);
// firme: último lugar lá fora com os pés no chão. Quem parou num brinquedo ou numa montaria de voo volta para ele
let firme = null, t = 0, vale = 0;
export function updateRetoma(dt) { vale ||= performance.now(); if ((t -= dt) > 0) return; t = .4; if (!dentro() && PE.includes(pl.st) && (pl.on || pl.st === 'nado')) firme = aqui(); }

// store() chama isto antes de gravar. Nos primeiros segundos vale ainda o ponto antigo
G.anota = () => {
  if (!vale || performance.now() - vale < 4000 || G.mode !== 'jogo' && G.mode !== 'menu') return; const m = G.mission, e = dentro(), s = firme || [15, 1.5, 11, Math.PI], livre = !m || !!m.livre;
  G.save.onde = { p: aqui(), s, e, st: pl.st === 'aviao' && G.bicho ? 'bicho' : pl.st, v: livre && pl.veh ? pl.veh.k : '', livre, h: Math.round(sky.hour * 100) / 100, w: sky.wx, m: !m || m.replay ? null : m.historia ? [m.cap] : [m.npc.id, m.k], r: NOME[e] || regionAt(pl.p.x, pl.p.z) };
};

function poe([x, y, z, yaw]) { const q = { x, z }; push(q, .4, y + .1); setPos(q.x, Math.max(y, ground(q.x, q.z, y + 1).y) + .05, q.z, yaw); pl.on = true; G.cam.look.copy(pl.p); }
// quem voava ou nadava continua voando ou nadando
const solto = (p, liga) => { setPos(...p); liga(); pl.p.set(p[0], p[1], p[2]); pl.yaw = p[3]; G.cam.yaw = p[3] + Math.PI; G.cam.look.copy(pl.p); };
const VOLTA = { heli: p => solto(p, () => voltaHeli(p)), aviao: p => { solto(p, () => voar(null, 1)); pl.sp = 18; }, sub: p => solto(p, pilota), mergulho: p => solto(p, mergulha), varinha: p => solto(p, () => voaVara(1)), asa: p => solto(p, startGlider) };
const ENTRA = {
  casa: o => { entraCasa(); setTimeout(() => { if (casa.on) setPos(...o.p); }, 560); }, // a folha do gibi leva meio segundo para virar
  loja: () => { const d = portas.map(d => [Math.hypot(d.x - pl.p.x, d.z - pl.p.z), d]).sort((a, b) => a[0] - b[0])[0]; if (d && d[0] < 5) d[1].entra(d[1]); },
  bruxa: entraBruxa, gruta: entraGruta, cova: () => { entraCova(); levaCova(); }, vulcao: () => { entraVulcao(); levaVulcao(); }, reino: o => entraCastelo(() => { if (PE.includes(o.st)) setPos(...o.p); }),
};
export function retoma() {
  const o = G.save.onde; if (!o || !o.p || ![...o.p, ...o.s].every(Number.isFinite)) return false;
  if ((o.n = (o.n || 0) + 1) > 3) { G.save.onde = null; store(); return false; } store(); // três voltas seguidas sem ficar nem 4 segundos: algo prende ali, melhor recomeçar em casa
  const m = o.m, jogo = m && m.length > 1; sky.hour = o.h; sky.wx = /chuva|temporal/.test(o.w) ? 'nuvens' : o.w; /* quem volta não pega a mesma chuva de novo */ firme = o.s;
  if (jogo && M[m[1]]) { const n = npcs.find(q => q.id === m[0]); if (n) { poe(o.s); ir({ h: n.id, k: m[1], rn: n.rn }); return true; } } // brincadeira: volta para quem comanda, com o convite aberto
  if (o.e) { poe(o.s); ENTRA[o.e] && ENTRA[o.e](o); return true; }
  if (VOLTA[o.st] && o.livre) VOLTA[o.st](o.p); else poe(PE.includes(o.st) ? o.p : o.s);
  const v = o.v && vehs.filter(q => q.k === o.v && !q.rider && !q.tmp && !q.rn)[0]; if (v) { v.x = pl.p.x; v.y = pl.p.y; v.z = pl.p.z; v.yaw = pl.yaw; mount(v); }
  if (m) setTimeout(() => { if (G.mission || G.mode !== 'jogo') return; const c = m[0]; if (typeof c === 'number') { if (c === G.save.hist) comeca(c, G.save.et); } else comeca2(c.slice(1), G.save.sons.et[c.slice(1)] || 0); }, 700);
  return true;
}
