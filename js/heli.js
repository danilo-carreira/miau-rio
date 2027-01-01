// Helicóptero: voa parado no ar, sobe e desce reto, anda para qualquer lado inclinando o corpo. Helipontos no alto dos prédios, na Lagoa e no aeroporto, e o resgate dos gatinhos.
import { T, clamp, damp, angDiff, rnd, pick } from './ink.js';
import { H, CITY, PAV, MOEDAS, ground, push, borda, waterAt, ladeira, chunk, boxS, caixaS, cylS, placa, near as perto_, roofs, solids } from './world.js';
import { G, store } from './state.js';
import { pl, setPos, setFace, avisa, dismount, endGlider } from './player.js';
import { SH, spawn, burst, pow, speak, confetti } from './fx.js';
import { offer } from './life.js';
import { M, part, kill, near, setTarget, endMission } from './play.js';
import { conduz, stopDrive, topo } from './games.js';
import { addFish } from './cats.js';
import { snd } from './audio.js';
import { makeCat, COATS, ESC } from './chars.js';
import { extras } from './fisica.js';
import { portas } from './portas.js';
const PI = Math.PI, R = 4.6, PE = .95 * ESC, TETO = 212, sfx = G.sfx; // PE: do chão até o banco, com os esquis encostados
// k: nome curto · teto: fica no alto de um prédio · heli: cor do helicóptero que mora ali
export const PADS = [
  { k: 'lagoa', n: 'Heliponto da Lagoa', x: -171, z: 7, heli: ['#ff7fb0', '#ffd447', '#fffaf0'] },
  { k: 'aero', n: 'Heliponto do Aeroporto', x: 326, z: -224, heli: ['#49b6ee', '#fffaf0', '#ff8a3c'] },
  { k: 'centro', n: 'Heliponto do Centro', x: 149, z: -377, teto: 1, heli: ['#7bcf6a', '#ffb347', '#fffaf0'] },
  { k: 'orla', n: 'Heliponto da Orla', x: -62, z: 49, teto: 1 },
  { k: 'barra', n: 'Heliponto da Barra', x: -641.5, z: 109, teto: 1 },
  { k: 'madureira', n: 'Heliponto de Madureira', x: -783, z: -477, teto: 1 },
  { k: 'niteroi', n: 'Heliponto de Niterói', x: 800, z: 69, teto: 1 },
];
const HEL = []; let eu = null; export const helis = HEL;

// ---------- helipontos ----------
function plataforma(p) {
  const { x, z } = p; let base = Math.max(H(x, z), CITY), y = base + .45, w = 0, d = 0; const g = chunk(x, z);
  if (p.teto) { let t = null; for (const s of perto_(x, z)) if (!s.r && !s.bounce && Math.abs((x - s.x) * s.c - (z - s.z) * s.s) < s.hw && Math.abs((x - s.x) * s.s + (z - s.z) * s.c) < s.hd && s.hw > 3.5 && (!t || s.y1 > t.y1)) t = s; base = t.y1; w = t.hw * 2; d = t.hd * 2; y = base + 1.3; for (const s of solids) if (s.y0 >= base - .6 && s.y1 > y - .4 && s.y0 < base + 7 && Math.hypot(s.x - x, s.z - z) < R + 1) y = s.y1 + .45; /* passa por cima da caixa-d'água e do que mais tiver no telhado */ for (const r of roofs) if (r.x === x && r.z === z) r.heli = 1; if (p.k === 'barra') y += 1.4; /* a torre tem uma casinha de máquinas em dois andares */ }
  p.y = y; p.base = base;
  g.cyl(x, y - .25, z, R, .5, '#55607e', { seg: 24, fica: 1 }); g.cyl(x, y - .34, z, R + .14, .3, '#ffd447', { seg: 24 }); g.cyl(x, y + .01, z, 3.75, .04, '#fffaf0', { seg: 28, sl: 1 }); g.cyl(x, y + .03, z, 3.38, .04, '#55607e', { seg: 28, sl: 1 }); for (const s of [-1, 1]) g.box(x + s * 1.15, y + .06, z, .62, .03, 3.3, '#fffaf0', { sl: 1 }); g.box(x, y + .06, z, 1.9, .03, .62, '#fffaf0', { sl: 1 });
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + .2; g.cyl(x + Math.sin(a) * (R - .36), y + .06, z + Math.cos(a) * (R - .36), .15, .14, '#3b4457', { seg: 8 }); g.sph(x + Math.sin(a) * (R - .36), y + .16, z + Math.cos(a) * (R - .36), .13, .12, .13, i % 2 ? '#ff6b6b' : '#7dffb0', { seg: 8, fx: [4] }); }
  cylS(x, z, R, p.teto ? y - .6 : p.k === 'lagoa' ? y - .6 : 0, y); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .5; MOEDAS.push([x + Math.sin(a) * 3, y + .95, z + Math.cos(a) * 3]); }
  if (p.teto) { const e = p.k === 'barra' ? .92 : .86; for (let i = 0; i < 6; i++) { const a = i * PI / 3, X = x + clamp(Math.sin(a) * R * e, -w / 2 + .3, w / 2 - .3), Z = z + clamp(Math.cos(a) * R * e, -d / 2 + .3, d / 2 - .3); g.cyl(X, (base + y) / 2 - .2, Z, .16, y - base - .3, '#8a94b8', { seg: 8 }); } sobeDesce(p, g, w, d); }
  else if (p.k === 'lagoa') { for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7; g.cyl(x + Math.sin(a) * (R - .6), y - 2.2, z + Math.cos(a) * (R - .6), .2, 4, '#8a5a3a', { seg: 8 }); } for (let i = 0; i < 9; i++) g.box(x - R + .35 - i * .78, y - .1 - i * .012, z + 1, .7, .16, 2.4, i % 2 ? '#c98f58' : '#b67c48'); boxS(x - R - 2.8, z + 1, 7.1, 2.4, y - .7, y - .04); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.cyl(x - R - .2 - i * 2, y + .1, z + 1 + s * 1.3, .1, 2.4, '#8a5a3a', { seg: 7 }); g.sph(x - R - .2 - i * 2, y + 1.34, z + 1 + s * 1.3, .14, .12, .14, '#fff4dc', { seg: 8 }); } placa('HELIPONTO', x - R - 6.9, y + 2.5, z + 3.1, -PI / 2 + .5, 2.9); g.cyl(x - R - 6.85, y + 1.1, z + 3.1, .09, 3, '#8a5a3a', { seg: 6 }); biruta(g, x + .6, y, z + R + .05, 2.6); }
  else { placa('HELIPONTO', x - 6.2, y + 2.3, z - 1, 0, 3.2); g.cyl(x - 6.2, y + 1, z - 1.05, .09, 2.8, '#8a94b8', { seg: 6 }); cylS(x - 6.2, z - 1.05, .2, 0, y + 2.4); biruta(g, x + 5.4, CITY, z - 3.6, 3.6); }
}
const biruta = (g, x, y, z, h) => { g.cyl(x, y + h / 2 - .6, z, .07, h + 1.2, '#fffaf0', { seg: 6 }); g.cone(x + .8, y + h - .15, z, .34, 1.5, '#ff6b4a', { rz: -PI / 2, fx: [7, 1, 3], seg: 8 }); cylS(x, z, .16, y - .6, y + h); };
// elevador: uma cabine no telhado, ligada por uma passarela, e outra na calçada
function cabine(g, x, y, z, ry, c) {
  g.at(x, y, z, ry); g.bot(0, 0, 0, 1.6, 2.5, 1.5, '#dfe6f2'); g.box(0, 2.56, 0, 1.8, .18, 1.7, c); g.box(0, 1.1, .76, 1.16, 2.1, .06, '#5b6478'); for (const s of [-1, 1]) g.box(s * .28, 1.1, .8, .5, 2, .05, '#8fd3ea'); g.sph(0, 2.34, .78, .1, .1, .05, '#ffe27a', { seg: 8, fx: [4] }); for (const s of [-1, 1]) g.cone(s * .55, 2.86, 0, .2, .44, c, { seg: 4, ry: PI / 4 }); g.off(); boxS(x, z, 1.6, 1.5, y - .3, y + 2.65, { ry });
}
function sobeDesce(p, g, w, d) {
  const { x, z, y, base } = p; let c = null, bd = -1; for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = x + a * (w / 2 - .7), Z = z + b * (d / 2 - .7), q = { x: X, z: Z }, n = push(q, .5, base + .1, y - base + 1.5), l = Math.hypot(X - x, Z - z) - n * 9; if (l > bd || bd < 0) { bd = l; c = [X, Z]; } }
  const a = Math.atan2(x - c[0], z - c[1]), l = Math.max(Math.hypot(x - c[0], z - c[1]), R + 1.5), ex = x - Math.sin(a) * l, ez = z - Math.cos(a) * l, cor = p.heli ? p.heli[0] : '#ff9cc4'; if (y - base > .2) { g.bot(ex, base - .1, ez, 1.5, y - base, 1.4, '#c3cbe0', { ry: a }); boxS(ex, ez, 1.5, 1.4, base - .2, y - .1, { ry: a }); } cabine(g, ex, y - .1, ez, a, cor);
  const m = (l + R) / 2 - .45, k = l - R + .5; g.at(x - Math.sin(a) * m, y, z - Math.cos(a) * m, a); g.box(0, -.12, .25, 1.5, .2, k, '#8a94b8'); g.off(); caixaS(x, z, a, 0, -m + .25, 1.5, k, y - .3, y); p.porta = [x - Math.sin(a) * (l - 1.3), z - Math.cos(a) * (l - 1.3), a];
  // a cabine da rua: um cantinho livre na calçada, longe das portas das lojas
  let bom = null, nota = 1e9; for (let i = 0; i < 4; i++) for (let j = -6; j <= 6; j++) { const f = i * PI / 2, s = Math.sin(f), q = Math.cos(f), larg = i % 2 ? d : w, prof = (i % 2 ? w : d) / 2 + .78, t = j / 6 * (larg / 2 - .9), X = x + s * prof + q * t, Z = z + q * prof - s * t, fx = X + s * 1.5, fz = Z + q * 1.5, o = { x: X + s * .05, z: Z + q * .05 }; if (Math.abs(ground(X, Z, PAV + .6).y - PAV) > .12 || ground(fx, fz, PAV + .6).y < PAV - .1 || push({ x: fx, z: fz }, .6, PAV + .1, 2)) continue; let n = Math.abs(t) * -.05; for (const s2 of perto_(X, Z)) if (s2.y1 > PAV + .5 && s2.y0 < PAV + 2.6 && Math.hypot(s2.x - o.x, s2.z - o.z) < 9 && !(Math.abs(s2.x - x) < w / 2 && Math.abs(s2.z - z) < d / 2) && Math.hypot(s2.x - X, s2.z - Z) < (s2.r || Math.min(s2.hw, s2.hd)) + 1.3) n += 3; for (const P of portas) { const D = Math.hypot(P.x - X, P.z - Z); if (D < 3) n += 6 - D; } if (n < nota) { nota = n; bom = [X, Z, f]; } }
  if (bom) { const [X, Z, f] = bom; p.rua = bom; cabine(chunk(X, Z), X, PAV, Z, f, cor); placa('HELIPONTO', X + Math.sin(f) * .9, PAV + 3.1, Z + Math.cos(f) * .9, f, 2.4); }
}
export function buildHelipontos() { PADS.forEach(plataforma); }
const padEm = (x, z, y, m = R - .3) => PADS.find(p => Math.abs(p.y - y) < 1.2 && Math.hypot(p.x - x, p.z - z) < m);

// ---------- o helicóptero: bolha aberta com cara de gato e rabo listrado ----------
function modelo([a, b, c]) {
  const m = part(g => {
    g.sph(0, -.16, .42, .86, .60, 1.34, a, { seg: 20 }); g.sph(0, .13, .22, .66, .36, .84, '#4a3550', { seg: 16 }); g.sph(0, -.30, 1.02, .66, .42, .84, c, { seg: 16 }); // barriga, banco e focinho
    for (const s of [-1, 1]) { g.sph(s * .34, .12, 1.52, .15, .20, .10, '#17121f', { seg: 10 }); g.sph(s * .30, .19, 1.61, .05, .06, .03, '#fff', { seg: 6 }); g.cone(s * .50, .56, 1.02, .24, .46, a, { seg: 5, rz: -s * .3 }); g.cone(s * .49, .54, 1.07, .13, .28, '#ffd9e8', { seg: 5, rz: -s * .3 }); for (const k of [-1, 1]) g.bar([s * .36, -.16 + k * .05, 1.70], [s * .92, -.12 + k * .13, 1.52], .018, '#4a2d3c', { seg: 4 }); }
    g.sph(0, -.06, 1.80, .09, .07, .07, '#ff5f93', { seg: 8 }); g.sph(0, .42, -.56, .46, .44, .14, c, { seg: 12 }); // nariz e encosto
    for (const s of [-1, 1]) { g.bar([s * .66, .16, .98], [s * .34, 1.94, .28], .045, '#fffaf0', { seg: 6 }); g.bar([s * .62, .10, -.62], [s * .34, 1.94, -.34], .045, '#fffaf0', { seg: 6 }); } g.sph(0, 1.98, -.04, .60, .13, .74, b, { seg: 16 }); g.cyl(0, 2.20, -.04, .09, .44, '#5b6478', { seg: 8 }); g.sph(0, .10, -.98, .52, .44, .60, b, { seg: 14 }); g.cyl(0, .02, -1.52, .14, .22, '#5b6478', { rx: PI / 2, seg: 10 }); // teto, mastro e motor
    const rabo = k => [0, .18 + .52 * k * k, -1.3 - 2.1 * k]; for (let i = 0; i < 8; i++) g.bar(rabo(i / 8), rabo((i + 1) / 8), .19 - i * .012, i % 2 ? b : a, { seg: 9 }); g.sph(0, .76, -3.46, .17, .17, .17, c, { seg: 10 }); g.box(0, 1.10, -3.50, .08, .72, .46, b, { rx: -.3 }); g.box(0, .66, -3.06, 1.16, .07, .34, b);
    for (const s of [-1, 1]) { g.bar([s * .74, -.90, -.86], [s * .74, -.90, 1.06], .06, '#5b6478', { seg: 7 }); g.bar([s * .74, -.90, 1.06], [s * .74, -.72, 1.38], .06, '#5b6478', { seg: 7 }); for (const z of [-.44, .70]) g.bar([s * .46, -.44, z], [s * .74, -.90, z], .045, '#5b6478', { seg: 6 }); }
  });
  const r = part(g => { g.box(0, 0, 0, 6.2, .05, .26, '#4a4358'); for (const s of [-1, 1]) g.box(s * 2.86, .004, 0, .5, .055, .27, '#ffd447'); g.cyl(0, .04, 0, .17, .14, '#fffaf0', { seg: 10 }); }); r.position.set(0, 2.44, -.04);
  const q = part(g => { g.box(0, 0, 0, .04, 1.1, .10, '#4a4358'); g.sph(0, 0, 0, .07, .07, .07, '#fffaf0', { seg: 6 }); }); q.position.set(.17, .78, -3.46);
  const disco = new T.Mesh(new T.CircleGeometry(3.1, 30), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); disco.rotation.x = PI / 2; disco.position.y = 2.46; disco.renderOrder = 4; m.add(r, q, disco); return { m, r, q, disco };
}
const gira = (h, dt) => { h.a = (h.a || 0) + dt * h.g * 21; h.r.rotation.y = h.a; h.q.rotation.x = h.a * 1.7; h.disco.material.opacity = .17 * clamp(h.g * 1.6 - .6, 0, 1); h.disco.visible = h.g > .4; };
function pousaEm(h) { h.on = 0; G.world.add(h.m); h.m.scale.setScalar(ESC); h.m.position.set(h.x, h.y, h.z); h.m.rotation.set(0, h.yaw, 0); h.corpo.x = h.x; h.corpo.z = h.z; h.corpo.y = h.y; }
const paraCasa = h => { const p = h.casa; h.x = p.x; h.z = p.z; h.y = p.y + PE; h.yaw = h.rumo; h.g = 0; h.vem = null; pousaEm(h); };
export function buildHelis() {
  for (const p of PADS) if (p.heli) { const h = { casa: p, rumo: p.k === 'lagoa' ? PI / 2 + .35 : p.k === 'aero' ? .5 : -2.4, g: 0, on: 0, longe: 0, corpo: { x: 0, y: 0, z: 0, r: 1.15, m: { visible: true } }, ...modelo(p.heli) }; HEL.push(h); extras.push(h.corpo); paraCasa(h); }
  const antes = G.pinosMais; G.pinosMais = put => { antes && antes(put); const V = G.save.marcas.helip || []; for (const p of PADS) put('transp', 'helice', p.n, p.x, p.z, p.teto ? `No alto do prédio. Suba de elevador${V.includes(p.k) ? '.' : ' ou pouse lá em cima!'}` : 'Tem um helicóptero esperando você!', { c: V.includes(p.k) ? '#2f9e6b' : '#ff5d9d' }); for (const h of HEL) if (!h.on && Math.hypot(h.x - h.casa.x, h.z - h.casa.z) > 8) put('transp', 'helice', 'Helicóptero', h.x, h.z, 'Ficou parado aqui, esperando você.', { c: '#ff8a3c' }); };
}

// ---------- voo ----------
const plano = (x, z) => { const y = topo(x, z); if (waterAt(x, z) > H(x, z) + .1 && y < waterAt(x, z) + .1) return false; for (let i = 0; i < 6; i++) { const a = i * PI / 3; if (Math.abs(topo(x + Math.sin(a) * 1.15, z + Math.cos(a) * 1.15) - y) > .5) return false; } return !push({ x, z }, 1.5, y + .1, 3, .3); };
export function voaHeli(h, o = {}) { // ar: já começa no ar (volta de onde parou) · jogo: numa brincadeira, sem os botões de passeio
  if (!h || h.vem || G.drive) return; if (pl.veh) dismount(0); if (pl.st === 'asa') endGlider(); eu = h; h.on = 1; h.baixo = 0; h.corpo.m.visible = false; const p = pl.p, v = pl.v, e = ESC / G.hero.root.scale.x, [ox, oy, oz, oyaw] = o.ar || [h.x, h.y, h.z, h.yaw]; setPos(ox, oy, oz, oyaw); G.cam.pitch = .3; G.hero.root.add(h.m); h.m.scale.setScalar(e); h.m.position.set(0, 0, 0); h.m.rotation.set(0, 0, 0);
  pl.st = 'heli'; G.pose = 'piloto'; pl.bank = pl.tilt = 0; pl.on = false; pl.esc = pl.cai = 0; document.body.classList.add('nofundo'); if (!o.ar) { sfx.apito(); pow('FLAP FLAP FLAP!', p, { dy: 2.8, s: 46, c: '#bfe9f5' }); setFace('feliz', 2); } if (G.marca('dif', 'heli')) store(); if (G.marca('dica', 'heli') && !o.ar) G.ui.caption('Seta para cima sobe, seta para baixo desce. O controle vai para a frente, para trás e vira. Solte tudo e o helicóptero fica paradinho no ar!');
  let t = 0, vy = 0, leme = 0, tx = 0, tz = 0, chao = o.ar ? 0 : 1, parado = 0, decola = 0, auto = null, batT = 0, aviso = 0, quero = 0, caiu = 0; if (o.ar) h.g = 1; h.v = 0;
  const toca = (y, imp) => { chao = 1; parado = 0; p.y = y; vy = 0; auto = null; sfx.puf(); burst(SH.fumaca, { x: p.x, y: y - PE + .1, z: p.z }, 12, { v: 4, up: 1, s: .34 }); const q = padEm(p.x, p.z, y - PE); if (q) marcou(q, Math.hypot(q.x - p.x, q.z - p.z), o.jogo); else if (imp > 3.2) pow('TUMP!', p, { dy: 2.4, s: 36 }); };
  const diz = s => { if (G.t - aviso > 5) { aviso = G.t; G.ui.toast(s, 'helice'); } };
  conduz(dt => {
    const I = G.input, mag = Math.min(1, Math.hypot(I.x, I.y)), sn = Math.sin(pl.yaw), cs = Math.cos(pl.yaw), quer = (I.jump ? 1 : 0) - (I.down ? 1 : 0); I.jumpP = false; t += dt; batT -= dt; h.g = Math.min(1, h.g + dt / 1.3); gira(h, dt); const pronto = h.g > .9;
    if (G.mission && !o.jogo && !G.mission.livre || G.emCasa() && !G.noReino) { salta(); return 0; }
    let c = topo(p.x, p.z), agua = waterAt(p.x, p.z) > H(p.x, p.z) + .05 && c < waterAt(p.x, p.z) + .06, y0 = c + (agua ? 1.9 : PE), alt = p.y - y0;
    if (chao) { vy = 0; tx = tz = 0; v.x = damp(v.x, 0, 9, dt); v.z = damp(v.z, 0, 9, dt); p.y = y0; parado += dt; quero = mag > .5 ? quero + dt : 0; if (pronto && (quer > 0 || quero > .5)) { chao = 0; vy = 1.4; decola = quer > 0 ? .3 : 1.3; quero = 0; } }
    else {
      if (auto) { // pouso guiado: vai para cima do ponto, para e desce
        if (auto.t > .5 && (mag > .35 || quer > 0)) auto = null; else { auto.t += dt; const a = auto.x - p.x, b = auto.z - p.z, d = Math.hypot(a, b), s = Math.min(7, d * 1.3); v.x = damp(v.x, d > .05 ? a / d * s : 0, 3.2, dt); v.z = damp(v.z, d > .05 ? b / d * s : 0, 3.2, dt); tx = damp(tx, clamp(v.x * .03, -.2, .2), 3, dt); tz = damp(tz, clamp(v.z * .03, -.2, .2), 3, dt); vy = damp(vy, d < .7 ? -3.4 : p.y < auto.y + 3 ? 3 : p.y > auto.y + 7 ? -4 : 0, 2.4, dt); }
      }
      if (!auto) { decola = Math.max(0, decola - dt); vy = damp(vy, quer > 0 ? 7.6 : quer < 0 ? -6.6 : decola > 0 ? 3.6 : 0, quer ? 2.1 : 1.7, dt); /* para a frente e para trás inclina o nariz; para os lados, o corpo tomba, o nariz vira e ele desliza um pouco. Solto, inclina ao contrário e freia */ const fr = I.y * (I.y > 0 ? .40 : .27), la = I.x * .17, ix = mag > .08 ? sn * fr - cs * la : clamp(-v.x * .036, -.30, .30), iz = mag > .08 ? cs * fr + sn * la : clamp(-v.z * .036, -.30, .30); tx = damp(tx, ix, 3.3, dt); tz = damp(tz, iz, 3.3, dt); const F = 26 * (G.pow.turbo > 0 ? 1.3 : 1); v.x += (tx * F - v.x * .52) * dt; v.z += (tz * F - v.z * .52) * dt; { const l = -v.x * cs + v.z * sn, k = l * (1 - Math.exp(-.9 * dt)); v.x += cs * k; v.z -= sn * k; } /* de lado o ar segura mais: a curva sai redonda */ if (mag < .08 && Math.hypot(v.x, v.z) < .7) { v.x = damp(v.x, 0, 3, dt); v.z = damp(v.z, 0, 3, dt); } }
      if (alt < 3.4 && vy < 0) vy = Math.max(vy, -(1 + Math.max(0, alt) * 1.45)); // o vento da hélice faz uma almofada perto do chão
      p.x += v.x * dt; p.z += v.z * dt; p.y += vy * dt; if (p.y > TETO) { p.y = TETO; vy = Math.min(0, vy); if (I.jump) diz('Aqui já é o teto do céu!'); }
      const a = p.x, b = p.z; if (push(p, 1.5, p.y - PE, 3, .35)) { let nx = p.x - a, nz = p.z - b; const n = Math.hypot(nx, nz); if (n > .002) { nx /= n; nz /= n; if (n > 1.2) { p.x = a + nx * .25; p.z = b + nz * .25; } const q = v.x * nx + v.z * nz; if (q < 0) { v.x -= nx * q * 1.4; v.z -= nz * q * 1.4; if (q < -5 && batT < 0) { batT = .7; sfx.boing(); pow(pick(['TÓIM!', 'BOING!', 'OPA!']), p, { dy: 2.4, s: 40 }); setFace('uau', .8); G.cam.shake = .3; } } } }
      avisa(borda(p)); c = topo(p.x, p.z); agua = waterAt(p.x, p.z) > H(p.x, p.z) + .05 && c < waterAt(p.x, p.z) + .06; y0 = c + (agua ? 1.9 : PE); alt = p.y - y0;
      if (alt <= 0) { const sobe = -alt; if (agua) { p.y = damp(p.y, y0, 10, dt); vy = Math.max(vy, 0); if (I.down) diz('Na água não dá para pousar. Procure um lugar plano!'); }
        else { const g = ground(p.x, p.z, p.y).s, [ax, az, S] = g ? [0, 0, 0] : ladeira(p.x, p.z); if (S > .5) { /* barranco: escorrega para baixo e volta a subir */ p.y = sobe > .6 ? damp(p.y, y0, 12, dt) : y0; vy = Math.max(vy, 1.6); v.x -= ax / S * 9 * dt * 2; v.z -= az / S * 9 * dt * 2; if (I.down) diz('Aqui é muito inclinado. Procure um lugar plano!'); } else if (sobe > .7) { p.y = damp(p.y, y0, 10, dt); vy = Math.max(0, vy); } else if (quer > 0 || decola > 0) { p.y = y0; vy = Math.max(vy, .6); } else if (Math.hypot(v.x, v.z) > 7) { p.y = y0; vy = 2.2; v.x *= .6; v.z *= .6; sfx.boing(); } else toca(y0, -vy); } }
    }
    const s = Math.hypot(v.x, v.z); leme = damp(leme, chao || auto ? 0 : I.x, 4, dt); pl.yaw -= leme * 1.35 * dt; if (G.cam.touch < 0) { G.cam.yaw += angDiff(G.cam.yaw, pl.yaw + PI) * (1 - Math.exp(-2.6 * dt)); G.cam.pitch = damp(G.cam.pitch, h.baixo ? .74 : auto ? .62 : alt > 9 ? .36 : .30, h.baixo || auto ? 1.6 : .8, dt); }
    pl.tilt = damp(pl.tilt, (tx * sn + tz * cs) * 1.05 + Math.sin(t * 1.3) * (chao ? 0 : .012), 9, dt); pl.bank = damp(pl.bank, -(tx * cs - tz * sn) * 1.05 + leme * .30 + Math.sin(t * 1.7) * (chao ? 0 : .016), 9, dt); if (!chao && s < 1.5 && !quer) p.y += Math.cos(t * 1.6) * dt * .10; v.y = vy; h.v = s; h.x = p.x; h.y = p.y; h.z = p.z; h.yaw = pl.yaw; h.chao = chao; h.alt = alt;
    sfx.helice(h.g, chao ? .7 : 1 + .15 * clamp(s / 20, 0, 1)); if (alt < 5 && h.g > .8 && Math.random() < dt * (agua ? 34 : 20)) { const a = rnd(6.28), q = rnd(1.4, 3); spawn(agua ? SH.gota : SH.fumaca, p.x + Math.sin(a) * q, c + .12, p.z + Math.cos(a) * q, { vx: Math.sin(a) * 6, vz: Math.cos(a) * 6, vy: agua ? rnd(1, 3) : .6, g: agua ? 9 : 0, s: agua ? .2 : .24, gr: .3, l: .7, c: agua ? '#dff6ff' : '#f4ead6' }); }
    if (o.jogo) return s;
    if (chao && parado > .3) { if (!mag) offer('Descer', 'pe', .5, desce); } else if (!chao) { const q = PADS.filter(q => p.y > q.y + PE + .4 && Math.hypot(q.x - p.x, q.z - p.z) < 15).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!auto && q) offer('Pousar no heliponto', 'helice', .4, () => { auto = { x: q.x, z: q.z, y: q.y + PE, t: 0 }; }); else if (!auto && alt < 9 && alt > .3) { if ((caiu -= dt) < 0) { caiu = .2; h.plano = !agua && plano(p.x, p.z); } if (h.plano) offer('Pousar', 'desce', .5, () => { auto = { x: p.x, z: p.z, y: p.y - alt, t: 0 }; }); } else if (!auto && alt > 12) offer('Pular!', 'asa', 9, pula); }
    return s;
  }, () => { document.body.classList.remove('nofundo'); G.input.down = G.input.jump = false; eu = null; h.corpo.m.visible = true; if (h.chao && !o.jogo) pousaEm(h); else paraCasa(h); });
}
// sai da cabine do lado que estiver livre
function desce() {
  const h = eu, { x, y, z, yaw } = h, c = y - PE; stopDrive(); let b = null; for (let i = 0; i < 12 && !b; i++) { const a = yaw + PI / 2 + [0, PI, .6, -.6, PI + .6, PI - .6, 1.2, -1.2, PI + 1.2, PI - 1.2, 1.57, -1.57][i], X = x + Math.sin(a) * 2, Z = z + Math.cos(a) * 2; if (Math.abs(ground(X, Z, c + 1).y - c) < .6 && waterAt(X, Z) < c + .3 && !push({ x: X, z: Z }, .4, c + .1, 1.4)) b = [X, Z, a]; } const [X, Z, a] = b || [x + 2, z, yaw]; setPos(X, ground(X, Z, c + 1.5).y + .05, Z, a); pl.on = true; G.cam.yaw = a + PI * .8; sfx.puf(); store();
}
function pula() { const q = pl.p.clone(), y = pl.yaw, vx = pl.v.x, vz = pl.v.z; eu.chao = 0; stopDrive(); setPos(q.x, q.y + 1.6, q.z, y); pl.v.set(vx * .4, 5, vz * .4); pl.on = false; pl.flap = 1; pow('GERÔNIMOOO!', pl.p); G.ui.toast('O helicóptero voltou sozinho para o heliponto.', 'helice'); }
const salta = () => { eu.chao = 0; stopDrive(); };
function marcou(q, d, jogo) {
  const V = G.save.marcas, nova = G.marca('helip', q.k), n = V.helip.length; if (d < 1.1) { pow('POUSO PERFEITO!', pl.p, { dy: 2.8, s: 50, c: '#ffd447' }); sfx.pega(); confetti(pl.p, 24); G.conta('pousoH'); if (!nova && !jogo) addFish(3); } else if (!nova) pow(d < 2.2 ? 'BOM POUSO!' : 'POUSOU!', pl.p, { dy: 2.6, s: 40 });
  if (nova) { confetti(pl.p, 50); sfx.vence(); G.ganha(20, `${q.n}! ${n} de ${PADS.length}`); if (n === PADS.length) setTimeout(() => { G.ui.banner('Ás dos helipontos!', 'Parabéns!', 'Você pousou em todos os helipontos da cidade!'); sfx.vence(); for (let i = 0; i < 5; i++) setTimeout(() => confetti(pl.p, 40), i * 300); addFish(60); store(); }, 2600); } store();
}
// chamado de um heliponto vazio: ele vem do céu e pousa sozinho
function chama(q) { const h = HEL.filter(h => !h.on && !h.vem).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; if (!h) return; h.vem = { q, t: 0 }; h.g = 1; h.yaw = h.rumo; h.corpo.m.visible = false; sfx.apito(); G.ui.toast('Lá vem ele! Dê um espacinho.', 'helice'); }
const tudoCerto = () => G.mode === 'jogo' && pl.st === 'livre' && !G.drive && !G.mission && !G.emCasa();

export function updateHeli(dt) {
  const p = pl.p, livre = tudoCerto(); let b = null, bd = 4.3;
  for (const h of HEL) {
    if (h.on) continue; const d = near(h.x, h.z); h.m.visible = d < 430; if (h.vem) { const V = h.vem; V.t += dt; const k = clamp(V.t / 3.4, 0, 1), s = 1 - k; h.x = V.q.x; h.z = V.q.z; h.y = V.q.y + PE + 30 * s * s; h.m.position.set(h.x + Math.sin(V.t * 1.6) * s * 3, h.y, h.z + s * s * 16); h.m.rotation.set(-s * .18, h.yaw, Math.sin(V.t * 2) * .05 * s); gira(h, dt); sfx.helice(1, clamp(1 - d / 60, 0, 1) * .8); if (k >= 1) { h.vem = null; h.corpo.m.visible = true; pousaEm(h); sfx.puf(); burst(SH.fumaca, { x: h.x, y: h.y - PE + .1, z: h.z }, 14, { v: 5, up: 1, s: .34 }); } }
    else { if (h.g > 0) { h.g = Math.max(0, h.g - dt / 3.4); gira(h, dt); if (d < 30) sfx.helice(h.g, .5 * h.g); } const fora = Math.hypot(h.x - h.casa.x, h.z - h.casa.z) > 8; h.longe = fora && d > 160 ? h.longe + dt : 0; if (h.longe > 40) { h.longe = 0; paraCasa(h); } }
    if (Math.abs(p.y - h.y) < 2.6 && (pl.st === 'livre' || pl.veh)) { const r = pl.veh ? 2.1 : 1.15; if (d < r) { const a = (p.x - h.x) / (d || 1), c = (p.z - h.z) / (d || 1); p.x = h.x + (d ? a : 1) * r; p.z = h.z + c * r; } if (!h.vem && d < bd) { bd = d; b = h; } } // o corpo dele segura quem encosta
  }
  if (!livre) return; if (b) { offer('Pilotar o helicóptero', 'helice', .45, () => voaHeli(b)); return; }
  for (const q of PADS) { const d = near(q.x, q.z); if (d > 40) continue; if (d < 32 && !q.teto && !(G.save.marcas.dif || []).includes('heli') && G.marca('dica', 'heli0')) { G.ui.caption(`${q.n}! Chegue perto do helicóptero para pilotar.`); G.hint = { x: q.x, z: q.z, t: 30 }; }
    if (Math.abs(p.y - q.y) < 1.2) { if (q.porta && Math.hypot(p.x - q.porta[0], p.z - q.porta[1]) < 1.15) offer('Descer de elevador', 'desce', .3, () => anda(q, 0)); else if (d < R + .4 && !HEL.some(h => h.vem && h.vem.q === q || !h.on && Math.hypot(h.x - q.x, h.z - q.z) < 8)) offer('Chamar o helicóptero', 'helice', 1.1, () => chama(q)); }
    if (q.rua && Math.abs(p.y - PAV) < 1.2 && Math.hypot(p.x - q.rua[0] - Math.sin(q.rua[2]) * 1.5, p.z - q.rua[1] - Math.cos(q.rua[2]) * 1.5) < 1.5) offer('Subir ao heliponto', 'helice', .6, () => anda(q, 1)); }
}
function anda(q, sobe) { sfx.sino(); G.ui.pageTurn(() => { if (!tudoCerto()) return; if (sobe) { const [x, z, a] = q.porta; setPos(x + Math.sin(a) * .5, q.y + .05, z + Math.cos(a) * .5, a); if (G.marca('dica', 'helitopo')) G.ui.caption('Que vista! Chame o helicóptero, ou pule e plane com as asas.'); } else { const [x, z, a] = q.rua || [q.x + 9, q.z, PI / 2]; setPos(x + Math.sin(a) * 1.7, PAV + .05, z + Math.cos(a) * 1.7, a); } pl.on = true; G.cam.look.copy(pl.p); }); }
export const voltaHeli = p => { const h = HEL.slice().sort((a, b) => Math.hypot(a.x - p[0], a.z - p[2]) - Math.hypot(b.x - p[0], b.z - p[2]))[0]; voaHeli(h, { ar: p }); };

// ---------- resgate nas alturas ----------
let ONDE_ = null;
const lugares = () => { if (ONDE_) return ONDE_; const L = PADS[0], T_ = [[-142, .9, -10, 'boia']], q = roofs.filter(r => !r.heli && r.y > 13 && r.y < 31 && Math.hypot(r.x - L.x, r.z - L.z) < 290 && r.w > 8 && r.d > 8).sort((a, b) => Math.hypot(a.x - L.x, a.z - L.z) - Math.hypot(b.x - L.x, b.z - L.z)); for (const r of q) if (T_.length < 5 && T_.every(o => Math.hypot(o[0] - r.x, o[2] - r.z) > 46)) T_.push([r.x, r.y, r.z, 'teto']); return ONDE_ = T_; };
M.resgate = n => {
  const L = lugares(), q = PADS[0]; let i = 0, t = 0, fio = 0, prog = 0, st = 0, cesta, gato, boia, sobe = 0, cam = 0; const bons = [];
  const poe = () => { const [x, y, z, k] = L[i]; gato = makeCat(COATS[(i * 3 + 1) % COATS.length]); gato.position.set(x, y, z); G.world.add(gato); if (k === 'boia') { boia = part(g => { g.tor(0, 0, 0, .8, .28, '#ff6b4a', { rx: PI / 2, seg: 18, fx: [7, 4] }); g.cyl(0, .02, 0, .62, .16, '#fffaf0', { seg: 14 }); }); boia.position.set(x, y - .1, z); G.world.add(boia); } prog = 0; setTarget(x, y, z, '#ff5d9d'); };
  return { t: 'Resgate nas alturas', busy: 1, say: 'Cinco gatinhos ficaram presos em lugares altos! Voe até cada um, pare bem em cima e a cesta desce sozinha. Depois pouse aqui na Lagoa!', max: L.length, get n() { return bons.length; }, get text() { if (i >= L.length) return 'Todos a bordo! Pouse no heliponto da Lagoa'; if (st === 2) return 'Subindo o gatinho!'; const d = near(L[i][0], L[i][2]), a = pl.p.y - L[i][1]; return d > 9 ? 'Voe até o gatinho' : a > 13 ? 'Desça um pouco mais' : a < 2.4 ? 'Suba um pouquinho' : prog > 0 ? 'Isso! Segure firme...' : d > 3.6 ? 'Chegue bem em cima dele' : 'Fique paradinho no ar'; }, start() {
    const h = HEL[0]; paraCasa(h); cesta = part(g => { g.cyl(0, 0, 0, .46, .5, '#c98f58', { seg: 12, top: 1.18, fx: [7, 9] }); g.tor(0, .25, 0, .54, .06, '#8a5a3a', { rx: PI / 2, seg: 14 }); for (const s of [-1, 1]) { g.bar([s * .5, .25, 0], [0, 1, 0], .025, '#5b6478', { seg: 4 }); g.bar([0, .25, s * .5], [0, 1, 0], .025, '#5b6478', { seg: 4 }); } }); cesta.fio = part(g => g.cyl(0, .5, 0, .03, 1, '#5b6478', { seg: 5 })); G.world.add(cesta, cesta.fio); cesta.visible = cesta.fio.visible = false; voaHeli(h, { jogo: 1 }); snd.mood = 'acao'; poe(); }, upd(dt) {
    const h = HEL[0], p = pl.p; if (!h.on) return; t += dt; if (gato) { const y = L[i] ? L[i][1] : 0; gato.swing && (gato.swing.value = Math.sin(G.t * 6) * .5); if (st !== 2 && L[i]) { const d = near(L[i][0], L[i][2]); gato.rotation.y = Math.atan2(p.x - gato.position.x, p.z - gato.position.z); gato.position.y = y + Math.abs(Math.sin(G.t * 4)) * .16; if (boia && i === 0) { boia.position.y = y - .12 + Math.sin(G.t * 1.8) * .05; gato.position.y = boia.position.y + .12; } if (d < 30 && G.t > cam) { cam = G.t + 5; const quem = gato; speak(pick(['Miau! Aqui!', 'Socorro, miau!', 'Tô com medinho!']), () => quem.position, { dy: 1.3, t: 2 }); sfx.miau(1.2, .2); } } }
    if (i >= L.length) { h.baixo = near(q.x, q.z) < 14; if (h.chao) { const d = near(q.x, q.z); if (d < R && Math.abs(p.y - q.y - PE) < .6) endMission(`${L.length} gatinhos salvos em ${Math.round(t)} segundos! ${t < 130 ? 'Resgate campeão!' : 'Que piloto!'}`, 40, t < 130 ? 'ouro' : t < 210 ? 'prata' : 'bronze'); } return; }
    const [x, y, z] = L[i], d = near(x, z), a = p.y - y; h.baixo = d < 15 || st === 2; /* a câmera olha para baixo, para ver o gatinho */ const calmo = Math.hypot(pl.v.x, pl.v.z) < 5.5; if (st !== 2) { const quer = d < 6 && a > 2 && a < 13 ? a - 1.5 : 0; fio = damp(fio, quer, quer ? 3.4 : 5, dt); if (d < 3.6 && calmo && quer && Math.abs(fio - quer) < .9) { prog += dt / 1.5; if (prog >= 1) { st = 2; sobe = 0; sfx.pega(); pow('PEGUEI!', gato.position, { dy: 1.2, s: 44 }); } } else prog = Math.max(0, prog - dt * .6); }
    else { sobe += dt; fio = damp(fio, .2, 3.2, dt); gato.position.set(p.x, p.y - fio - 1.15, p.z); if (sobe > 1.3) { kill(gato); gato = null; bons.push(i); addFish(3); confetti(p, 18); sfx.ronron && sfx.ronron(); st = 0; fio = 0; if (i === 0 && boia) { kill(boia); boia = null; } if (++i < L.length) poe(); else { setTarget(q.x, q.y, q.z, '#7dffb0'); sfx.vence(); } } }
    cesta.visible = cesta.fio.visible = fio > .15; cesta.position.set(p.x, p.y - fio - 1.3, p.z); cesta.rotation.z = Math.sin(G.t * 3) * .07; cesta.fio.position.set(p.x, p.y - fio - .4, p.z); cesta.fio.scale.set(1, fio + .1, 1); }, clean() { kill(gato); kill(boia); kill(cesta && cesta.fio); kill(cesta); if (eu) eu.chao = 0; stopDrive(); setPos(q.x - R - 7.6, H(q.x - R - 7.6, q.z + 1) + .1, q.z + 1, PI / 2); G.cam.pitch = .28; } };
};
