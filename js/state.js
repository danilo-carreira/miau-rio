// Estado do jogo e progresso salvo.
import { T } from './ink.js';
const KEY = 'miau-rio-1';
export const blank = () => ({ v: 1, name: '', nomes: {}, cats: [], fish: 0, look: { h: 'menina', orelha: 'paete', casaco: 'gatinha', mochila: 'rosa' }, visual: 2, own: ['paete', 'creme', 'unicornio', 'gatinha', 'rosa'], guarda: {}, friends: 0, home: 0, miss: 0, ev: 0, barao: 0, tut: 0, fim: 0, voz: 0, mus: 1, vei: 2, efe: 2, medals: {}, xp: 0, lv: 1, fez: {}, des: [], vis: [], pet: {}, casa: { tem: [], ac: [], parede: 'rosa', piso: 'madeira' }, disco: '', marcas: {}, cont: {}, arte: 0, plat: [], hist: 0, et: 0, histAv: -1, ronc: { et: 0, ok: 0, trufas: [] }, gruta: { et: 0, ok: 0 }, reino: { cor: [0, 0, 0, 0, 0], ok: 0, amigo: 0 }, bruxa: { sel: [0, 0, 0, 0, 0], r: [0, 0, 0, 0, 0], ok: 0, foi: 0 }, vulc: { et: 0, ped: [], ok: 0, amb: [], dentro: 0, sala: 0 }, sons: { ok: [], et: {}, lig: [] }, onde: null, t: 0 });
export const G = {
  t: 0, dt: 0, mode: 'capa', freeze: 0, save: blank(),
  pl: { p: new T.Vector3(15, 1.4, 10), v: new T.Vector3(), yaw: Math.PI, on: true, st: 'livre', air: 0, flap: 1, sp: 0, veh: null, ride: null, inv: 0, squash: 0, step: 0 },
  cam: { yaw: 0, pitch: .3, dist: 6.4, touch: 0, shake: 0, look: new T.Vector3(), over: null },
  input: { x: 0, y: 0, jump: false, jumpP: false, down: false, act: false, miau: false },
  pow: { turbo: 0, pulo: 0, ima: 0, lua: 0, cabeca: 0 }, mission: null, ev: null, evT: 38, offers: [], ents: [], trail: [], follow: [], played: 0,
  ui: {}, sfx: {}, did() { }, drive: null, altos: [], low: 0, reduce: false,
};
// marca: coleção de coisas únicas (true na primeira vez) · conta: contadores
G.marca = (g, id) => { const m = G.save.marcas, a = m[g] || (m[g] = []); if (a.includes(id)) return false; a.push(id); return true; };
// dons da história: valem depois do capítulo; domJa é o dom emprestado durante ele
G.dom = n => G.save.hist >= n || G.domJa >= n;
G.conta = (k, q = 1) => { G.save.cont[k] = (G.save.cont[k] || 0) + q; };
// progresso antigo ganha os campos novos (o Aeromiau virou Aeroporto Santos Miau)
// o nome único de antes fica com a menina; os meninos começam sem nome
// quem ainda usa a roupa com que o jogo começava ganha o visual novo; quem escolheu outra roupa fica com a dela
const VISUAL = { menina: ['creme unicornio', 'gatinha', 'rosa'], cantor: ['listras som', 'laranja', 'azul'], explorador: ['regata sapo', 'verde', 'nada'] };
const renova = s => { if (s.visual === 2) return s; const f = l => { const v = l && VISUAL[l.h || 'menina']; return v && l.casaco + ' ' + l.mochila === v[0] ? { ...l, casaco: v[1], mochila: v[2] } : l; }; const g = {}; for (const k in s.guarda || {}) g[k] = f(s.guarda[k]); return { ...s, look: f(s.look), guarda: g, visual: 2, own: [...new Set([...(s.own || []), 'gatinha', 'rosa', 'laranja', 'azul', 'verde', 'nada'])] }; };
const traz = s => renova({ ...blank(), visual: 1, ...s, ...(s.nomes ? {} : { nomes: { menina: s.name }, name: s.look && s.look.h && s.look.h !== 'menina' ? '' : s.name }), look: { ...blank().look, ...s.look }, gruta: { ...blank().gruta, ...s.gruta }, reino: { ...blank().reino, ...s.reino }, ronc: { ...blank().ronc, ...s.ronc }, bruxa: { ...blank().bruxa, ...s.bruxa }, vulc: { ...blank().vulc, ...s.vulc }, sons: { ...blank().sons, ...s.sons }, vis: (s.vis || []).map(v => v === 'Aeromiau' ? 'Aeroporto Santos Miau' : v) });
let db = null, uid = null, pend = 0;
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) G.save = traz(s); } catch (e) { } }
export function store() { G.anota && G.anota(); G.save.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) { } if (db && uid && !pend) { pend = setTimeout(async () => { pend = 0; try { await db.doc('data/users/' + uid + '/save').set({ json: JSON.stringify(G.save) }); } catch (e) { } }, 4000); } }
// guarda também na conta de quem joga, quando a página está publicada e a pessoa entrou
export async function cloud(onNewer) {
  try { const c = window.claude; if (!c || !c.use) return; const [d, u] = await Promise.all([c.use('db'), c.use('user')]); if (!d || !u) return; const id = await u.id(); if (!id) return;
    const snap = await d.doc('data/users/' + id + '/save').get(); db = d; uid = id; if (!snap.exists) { if (G.save.t) store(); return; }
    const s = JSON.parse(snap.data().json); if (s && s.v === 1 && (s.cats.length > G.save.cats.length || (s.cats.length === G.save.cats.length && s.t > G.save.t))) { G.save = traz(s); try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) { } onNewer && onNewer(); } else if (G.save.t) store();
  } catch (e) { }
}
export function wipe() { const { voz, mus, vei, efe, look, name, nomes } = G.save; nomes[look.h || 'menina'] = name; G.save = { ...blank(), nomes, name: nomes.menina || '', voz, mus, vei, efe }; store(); }
