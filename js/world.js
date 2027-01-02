// O Rio do gibi: relevo, praia, cidade, morros, bondes e colisões.
import { MODA, LETREIROS } from './moda.js';
import { T, U, Geo, miudo, meia, corMiuda, inkMesh, VISTA, nivel, WORLD, clamp, lerp, SS, seeded, GLSL_FIN, sorte, rgb, viva } from './ink.js';
import { fecha, encomenda, medidas, assa, desmancha, larga, conta, nivelFolha } from './forno.js';
import { G } from './state.js';

export const CITY = 1.2, PAV = 1.36;
// o mapa vai de Rio (oeste) a Niterói (leste) e, ao sul, até a fossa
export const MAPA = { x0: -1640, x1: 1062, z0: -886, z1: 716 }, RECUO = { x: -1010, z: -480 }; // RECUO: a oeste de x, o mapa só vai até z; ali começa a serra da Pedra Branca
// DENTRO: a oeste daqui ficam a casa, as lojas e as grutas por dentro, longe do mapa. MARO: o mar da Zona Oeste vai só até aqui
export const DENTRO = -1700, COVAS = -2500, MARO = 372, LESTE = -262;
export const fora = (x, z, m = 10) => x < -3300 ? Math.hypot(x - REINO, z) > 236 - m : x < MAPA.x0 + m || x > MAPA.x1 - m || z < MAPA.z0 + m || z > MAPA.z1 - m || x < LESTE + m && z > MARO - m || x < RECUO.x + m && z < RECUO.z + m;
export const REINO = -4200, RAIO_R = 158; // o Reino de Nuvem, dentro do castelo voador: uma ilha redonda bem longe do mapa
export function borda(p) { if (p.x < -3300) { const x = p.x - REINO, d = Math.hypot(x, p.z); if (d < 204) return false; p.x = REINO + x / d * 204; p.z = p.z / d * 204; return true; } if (p.x < DENTRO) return false; let x = clamp(p.x, MAPA.x0, MAPA.x1), z = clamp(p.z, MAPA.z0, MAPA.z1); if (x < LESTE && z > MARO) { if (LESTE - x < z - MARO) x = LESTE; else z = MARO; } if (x < RECUO.x && z < RECUO.z) { if (RECUO.x - x < RECUO.z - z) x = RECUO.x; else z = RECUO.z; } const m = x !== p.x || z !== p.z; p.x = x; p.z = z; return m; } // true quando bateu no fim da página
export const PONTE = -56, ponteY = x => CITY + .12 + 22 * SS(214, 400, x) * (1 - SS(524, 728, x)), FISCAL = { x: 500, z: -14 }; // FISCAL: a ilhota do castelinho, embaixo da ponte
// pontes arqueadas dos bairros novos: { x0, x1, z0, z1, f(x, z) } · ruaY: a altura da rua, para os carros
export const ARCOS = [], ruaY = (x, z) => { if (x > 203 && x < 736 && Math.abs(z - PONTE) < 6) return ponteY(x); if (z < -506 && x > -100 && x < 96) return CITY + BRA.alto(braI(x, z)[0]); if (x > -330 && x < -140 && z > -20 && z < 216) { const [k, y] = alta(x, z); if (k > 0) return y; } if (x < -540) for (const a of ARCOS) if (x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1) return a.f(x, z); return CITY; };
export const ILHA = { x: -110, z: 330 }, VULCAO = { x: -134, z: 348 }, FOSSA = { x: 140, z: 368 }, CASA = { x: -2100, z: 0 };
export const ESPECIAIS = {}; // portas que não são de loja comum
export const MOEDAS = [], BLOCOS = [], LOJAS = [], ASFALTO = [], RETOS = [], FUNIS = []; // FUNIS: pedaços de asfalto que abrem uma estrada estreita numa avenida larga · RETOS: retângulos de asfalto, que ruas.js desenha com os cantos redondos
// caminhos que cortam o relevo: [pontos, meia largura]. O chão fica plano em volta deles.
export const AV = 80, AERO = { x: 268, z: -244 };
// Os Arcos, os morros e o Centro ficam 70 m ao norte: no vão entre eles e a cidade mora o Parque dos Arcos. antes(z): onde aquele chão ficava, para o relevo continuar igual
export const NORTE = 70; const antes = z => z < -140 ? z + NORTE : Math.max(z, -70);
const volta = (cx, cz, rx, rz, n) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.sin(i / n * 6.2832) * rx, cz + Math.cos(i / n * 6.2832) * rz]);
// a Avenida Miau Brasil: sai do Centro por um viaduto sobre a baía e segue até Madureira. Um ponto a cada 5 m; g0 e g1: onde ela é larga; v1: onde o viaduto encosta na terra
export const BRA = (() => { const c = new T.CatmullRomCurve3([[80, -488], [80, -514], [79, -545], [70, -585], [46, -624], [8, -660], [-38, -690], [-92, -714], [-150, -730], [-220, -738], [-300, -730], [-384, -722], [-460, -728], [-540, -742], [-620, -744], [-700, -732], [-768, -722], [-816, -706], [-841, -676], [-846, -640], [-846, -618]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'catmullrom', .5), n = Math.round(c.getLength() / 5), P = c.getSpacedPoints(n).map(p => [p.x, p.z]), em = f => P.findIndex(f), v0 = em(p => p[1] < -513), v1 = em(p => p[0] < -92), g0 = v1 + 1, g1 = em(p => p[0] < -774);
  return { P, v0, v1, g0, g1, meia: i => 5.8 + 1.6 * SS(v0 - 3, v0 + 5, i) * (1 - SS(g1 + 2, g1 + 9, i)) + 4.6 * SS(g0, g0 + 7, i) * (1 - SS(g1 - 5, g1 + 5, i)), alto: i => 8.4 * SS(v0, v0 + 14, i) * (1 - SS(v1 - 14, v1, i)) }; })();
export function braI(x, z) { let b = 1e9, k = 0; const P = BRA.P; for (let i = 1; i < P.length; i++) { const [a, e] = P[i - 1], c = P[i][0] - a, d = P[i][1] - e; if (Math.abs(a - x) > 90) continue; const t = clamp(((x - a) * c + (z - e) * d) / (c * c + d * d), 0, 1), r = Math.hypot(x - a - c * t, z - e - d * t); if (r < b) { b = r; k = i - 1 + t; } } return [k, b]; }
export const PENHA = { x: -300, z: -806 }, PISCINAO = { x: -545, z: -800, rx: 34, rz: 19 };
// ---------- o circuito do kartódromo: um oito com ponte, em 232 pontos ----------
// P: pontos · Y: altura da pista · A: para onde ela vai · C: curva (positiva vira à esquerda) · S: metros entre pontos · baixo/alto: onde ela cruza com ela mesma
export const KART = (() => {
  const c = new T.CatmullRomCurve3([[-706, -126], [-745, -124], [-782, -128], [-810, -144], [-826, -169], [-839, -197], [-854, -211], [-869, -203], [-872, -183], [-861, -164], [-862, -143], [-849, -127], [-831, -133], [-812, -151], [-790, -173], [-768, -196], [-744, -213], [-718, -216], [-701, -205], [-706, -189], [-727, -181], [-740, -167], [-730, -153], [-709, -154], [-691, -160], [-680, -148], [-686, -131]].map(([x, z]) => new T.Vector3(x, 0, z)), true, 'catmullrom', .5);
  let P = c.getSpacedPoints(232).slice(0, 232).map(p => [p.x, p.z]); const n = P.length, em = i => (i % n + n) % n; for (let k = 0; k < 16; k++) P = P.map((p, i) => [0, 1].map(j => (P[em(i - 1)][j] + 2 * p[j] + P[em(i + 1)][j]) / 4)); P = [...P.slice(9), ...P.slice(0, 9)]; // curva macia; o ponto 0 é a largada
  const Y = P.map((_, i) => 5.5 * SS(95.5, 106.5, i) * (1 - SS(114.5, 130, i))), A = P.map((_, i) => Math.atan2(P[em(i + 1)][0] - P[em(i - 1)][0], P[em(i + 1)][1] - P[em(i - 1)][1])), C = P.map((_, i) => { const d = A[em(i + 1)] - A[em(i - 1)]; return Math.atan2(Math.sin(d), Math.cos(d)) / Math.hypot(P[em(i + 1)][0] - P[em(i - 1)][0], P[em(i + 1)][1] - P[em(i - 1)][1]); }); let L = 0; for (let i = 0; i < n; i++) L += Math.hypot(P[em(i + 1)][0] - P[i][0], P[em(i + 1)][1] - P[i][1]);
  return { P, Y, A, C, n, em, hw: 6, S: L / n, L, baixo: 32, alto: 110, salto: 42 };
})();
// estradas que sobem e descem: pontos [x, altura, z] viram uma curva macia, um ponto a cada 3 metros. P: no chão, Y: altura de cada ponto
const ladeirada = L => { const c = new T.CatmullRomCurve3(L.map(p => new T.Vector3(...p)), false, 'centripetal'); c.arcLengthDivisions = 900; const n = Math.round(c.getLength() / 3), V = c.getSpacedPoints(n); let Y = V.map(p => Math.max(CITY, p.y)); for (let k = 0; k < 6; k++) Y = Y.map((y, i) => i && i < n ? (Y[i - 1] + 2 * y + Y[i + 1]) / 4 : y); return { P: V.map(p => [p.x, p.z]), Y, n }; };
// ---------- as montanhas de verdade: uma unidade do jogo para cada 5,6 metros de altitude ----------
// Pão de Açúcar 396 · Urca 220 · Corcovado 710 · Dois Irmãos 533 · Pedra da Gávea 844 · Pedra Bonita 696 · Pico da Tijuca 1021 · Pedra Branca 1025 · Parque da Cidade 270
export const ALT = m => m * .178;
export const CORC = { x: -10, z: -230, R: 66, h: 125.2, fl: .08 };
// o trilho do Gatão dá uma volta inteira no morro, subindo sempre igual. O raio de cada ponto é o do próprio morro naquela altura
export const TREM = (() => { const { x, z, R, h, fl } = CORC, L = [[-62, 1.4, -162]], N = 40, raio = y => { let a = fl, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; h * (1 - SS(fl, 1, m)) > y ? a = m : b = m; } return a * R; }; let S = Array.from({ length: N + 1 }, (_, i) => i / N), Q; for (let v = 0; v < 12; v++) { Q = S.map((s, i) => { const y = lerp(3, h - 2.6, s), a = -.68 - i / N * 6.19, r = Math.min(lerp(70, 40, Math.min(1, i / N * 6)), Math.max(10.8, raio(y))); return [x + Math.sin(a) * r, y + 1.4, z + Math.cos(a) * r]; }); const C = [0]; for (let i = 1; i <= N; i++) C.push(C[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][2] - Q[i - 1][2])); S = S.map((s, i) => (s + C[i] / C[N]) / 2); } /* a subida se reparte pelo comprimento: a ladeira é quase a mesma do começo ao fim */ return ladeirada([...L, ...Q]); })();
// a Avenida Niemiau dá a volta no morro, pendurada no barranco: sobe, desce, sobe de novo e chega em São Conrado
export const NIE = ladeirada([[-146, 1.2, 72], [-152, 1.2, 90], [-157, 4, 114], [-168, 10, 140], [-186, 16.5, 162], [-210, 21.5, 176], [-234, 20.5, 183], [-254, 15.5, 196], [-274, 11.5, 203], [-291, 14.5, 195], [-299, 19.5, 178], [-297, 19, 157], [-291, 12.5, 136], [-289, 6, 115], [-293, 1.8, 98], [-303, 1.2, 87.4], [-316, 1.2, 86]]);
// a Estrada da Gávea sobe a Rocinha pela Curva do S
export const EGA = ladeirada([[-195, 1.2, -8], [-226, 1.2, -8], [-246, 3.2, -2], [-262, 7, 10], [-270, 10.5, 27], [-261, 13.5, 43], [-247, 15.5, 55], [-247, 13.5, 70], [-261, 8.6, 79], [-279, 3.8, 85], [-295, 1.5, 91]]);
export const DOIS = [{ x: -214, z: 126, R: 60, h: 95 }, { x: -250, z: 151, R: 40, h: 60 }], LARGO = { x: -260, z: 111, r: 10.5, h: 20 }; // LARGO: a praça no alto da Rocinha
export const LAD = ladeirada([[-251, 12.4, 74.5], [-243.5, 14, 84], [-243, 17, 95], [-250, 20, 103.5], [-257, LARGO.h + CITY, 108]]); // a ladeirinha que liga a Estrada da Gávea ao largo
// cada quina de um caminho vira um arco. w: largura da rua; quanto mais larga, mais aberta a curva
export function suave(P, w = 8) {
  const n = P.length, fech = n > 3 && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < .1, O = [];
  for (let i = 0; i < (fech ? n - 1 : n); i++) {
    const p = P[i], a = i ? P[i - 1] : fech ? P[n - 2] : 0, b = i < n - 1 ? P[i + 1] : 0; if (!a || !b) { O.push(p); continue; }
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], g = Math.PI - Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1)); if (g < .04) { O.push(p); continue; }
    const t = Math.tan(g / 2), d = Math.min(la * .49, lb * .49, Math.max(w * 1.15 * t, (g > 1.2 ? w * 1.15 : 1.7 / (1 / Math.cos(g / 2) - 1)) * t)), r = d / t, bx = u[0] + v[0], bz = u[1] + v[1], bl = Math.hypot(bx, bz), h = r / Math.cos(g / 2), cx = p[0] + bx / bl * h, cz = p[1] + bz / bl * h, a0 = Math.atan2(p[1] + u[1] * d - cz, p[0] + u[0] * d - cx), a1 = Math.atan2(p[1] + v[1] * d - cz, p[0] + v[0] * d - cx), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), k = Math.max(2, Math.ceil(Math.abs(da) / .13)); for (let j = 0; j <= k; j++) O.push([cx + Math.cos(a0 + da * j / k) * r, cz + Math.sin(a0 + da * j / k) * r]);
  }
  if (fech) O.push(O[0]); return O;
}
export const VIAS = {
  kart: [[...KART.P.filter((_, i) => i % 2 === 0), KART.P[0]], 12],
  bra0: [BRA.P.slice(BRA.v1 - 1, BRA.g0 + 4), 9.6], bra1: [BRA.P.slice(BRA.g0 + 3, BRA.g1 - 2), 13.8], bra2: [BRA.P.slice(BRA.g1 - 3, BRA.g1 + 8), 10], bra3: [BRA.P.slice(BRA.g1 + 7), 6.4], braC: [[[-384, -608], [-384, -724]], 5.8], braP: [[[-300, -738], [-300, -756]], 3],
  tunel: [[[AV, -64], [AV, -308]], 7.4], floresta: [[[-90, -60], [-94.5, -140], [-99, -150], [-98, -174], [-90, -198], [-85, -230], [-90, -268], [-104, -308]], 6.2],
  lagoa: [volta(-142, -8, 53, 43, 32), 4], praia: [[[-136, 66], [-136, 32]], 4], barcas: [[[122, 15], [200, 15], [213, 21]], 4.4], aero: [[[172, -308], [188, -296], [206, -292], [250, -292]], 7],
  // Zona Norte e Zona Oeste
  zn1: [[[-104, -400], [-150, -400], [-196, -410], [-244, -412], [-292, -403], [-338, -400]], 8.4, 14], zn2: [[[-104, -492], [-338, -492]], 7.6, 12], trilho: [[[66, -508], [-886, -508]], 7], quinta: [[[-104, -492], [-104, -536], [-114, -556], [-134, -566]], 6.2],
  conrado: [[[-306, 86.8], [-316, 86], [-392, 86]], 7.2],
  joa: [[[-386, 86], [-404, 86], [-424, 98], [-446, 120], [-470, 129], [-496, 127], [-518, 114], [-534, 102], [-548, 100]], 7.4], joaN: [[[-548, 100], [-549, 60], [-552, 20], [-557, -8], [-570, -24], [-590, -28]], 7], joaS: [[[-548, 100], [-549, 126], [-550.5, 137], [-555, 144], [-564, 146]], 7],
  linha: [[[-662, -28], [-662, -110], [-654, -150], [-622, -188], [-584, -212], [-562, -232], [-556, -250], [-556, -340], [-553, -368], [-545, -400]], 9.4], trans: [[[-912, -28], [-912, -100], [-906, -160], [-884, -220], [-862, -280], [-850, -340], [-844, -400], [-844, -446]], 7.8, 15],
  ame2: [[[-986, -28], [-1560, -28]], 8], orla2: [[[-990, 146], [-1560, 146], [-1586, 128], [-1594, 98], [-1592, 40], [-1576, -8], [-1556, -28]], 7, 9], marap: [[[-1180, -28], [-1180, 22]], 6], marap2: [[[-1180, 80], [-1180, 146]], 6],
  zd1: [[[-526, -446], [-564, -446]], 5.7], zd2: [[[-526, -524], [-564, -524]], 5.7], zd3: [[[-664, -446], [-702, -446]], 5.7], zd4: [[[-664, -524], [-702, -524]], 5.7], zd5: [[[-526, -492], [-564, -492]], 5.7], zd6: [[[-664, -492], [-702, -492]], 5.7], zd7: [[[-526, -400], [-564, -400]], 5.7], // as ruas que ligam um bairro ao outro
  mac: [[[734, -56], [773, -56], [773.2, -38]], 6], parque: [[[913, -44], [913, -60], [944, -76]], 4.4],
};
const viaG = new Map(), VC = 16; // só confere os trechos que passam perto
for (const [P, w, e = 5] of Object.values(VIAS)) for (let i = 1; i < P.length; i++) { /* e: em quantos metros o barranco sobe */ const [a, b] = P[i - 1], [c, d] = P[i], m = w + e; for (let u = Math.floor((Math.min(a, c) - m) / VC); u <= Math.floor((Math.max(a, c) + m) / VC); u++) for (let v = Math.floor((Math.min(b, d) - m) / VC); v <= Math.floor((Math.max(b, d) + m) / VC); v++) { const k = u * 1000 + v; if (!viaG.has(k)) viaG.set(k, []); viaG.get(k).push([a, b, c - a, d - b, w, e]); } }
// as estradas de ladeira ficam à parte: além de dizer se tem rua, dizem a altura dela
const altaG = new Map(); for (const [E, w, e] of [[NIE, 8.6, 6], [EGA, 6.2, 5], [LAD, 3.6, 3.4]]) for (let i = 1; i <= E.n; i++) { const [a, b] = E.P[i - 1], [c, d] = E.P[i], m = w + e; for (let u = Math.floor((Math.min(a, c) - m) / VC); u <= Math.floor((Math.max(a, c) + m) / VC); u++) for (let v = Math.floor((Math.min(b, d) - m) / VC); v <= Math.floor((Math.max(b, d) + m) / VC); v++) { const k = u * 1000 + v; if (!altaG.has(k)) altaG.set(k, []); altaG.get(k).push([a, b, c - a, d - b, w, e, E.Y[i - 1], E.Y[i] - E.Y[i - 1]]); } }
export function alta(x, z) { let k = 0, y = CITY, p = 1e9; for (const [a, b, c, d, w, e, h, q] of altaG.get(Math.floor(x / VC) * 1000 + Math.floor(z / VC)) || []) { const t = clamp(((x - a) * c + (z - b) * d) / (c * c + d * d), 0, 1), r = Math.hypot(x - a - c * t, z - b - d * t); if (r < w + e && r - w < p) { p = r - w; k = SS(w + e, w + .5, r); y = h + q * t; } } return [k, y]; }
const viaP = (x, z) => { let k = 0; for (const [a, b, c, d, w, e] of viaG.get(Math.floor(x / VC) * 1000 + Math.floor(z / VC)) || []) { const t = clamp(((x - a) * c + (z - b) * d) / (c * c + d * d), 0, 1), r = Math.hypot(x - a - c * t, z - b - d * t); if (r < w + e) k = Math.max(k, SS(w + e, w + .5, r)); } return k; };
export const via = (x, z) => x > -330 && x < -140 && z > -30 && z < 222 ? Math.max(viaP(x, z), alta(x, z)[0]) : viaP(x, z);
const shore0 = x => x < -206 ? costa(x) : x < 100 ? 126 : lerp(126, 38, SS(100, 190, x)); // a praia antes da ponta de terra da Niemiau; shoreZ já conta com ela
const PONTA = []; export const shoreZ = x => { const s = shore0(x); if (x < -350 || x > -100) return s; if (!PONTA.length) for (let i = 0; i <= 125; i++) { let z = 262; while (z > 100 && H(-350 + i * 2, z) < 0) z -= 2; PONTA.push(z); } const u = (x + 350) / 2, i = Math.min(124, Math.floor(u)); return Math.max(s, lerp(PONTA[i], PONTA[i + 1], u - i)); };
// de que lado e a que distância da Niemiau: positivo para o mar, negativo para o morro. Devolve também a altura da pista ali
export const encosta = (x, z) => perto(NIE, x, z);
function perto({ P, Y, n }, x, z) { let b = 1e9, j = 1; for (let i = 0; i <= n; i += 4) { const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < b) { b = d; j = i; } } b = 1e9; let s = 1, y = CITY; for (let i = Math.max(1, j - 4); i <= Math.min(n, j + 5); i++) { const [a, c] = P[i - 1], u = P[i][0] - a, v = P[i][1] - c, t = clamp(((x - a) * u + (z - c) * v) / (u * u + v * v), 0, 1), r = Math.hypot(x - a - u * t, z - c - v * t); if (r < b) { b = r; s = u * (z - c) - v * (x - a) < 0 ? 1 : -1; y = lerp(Y[i - 1], Y[i], t); } } return [b * s, y]; }
const costa = x => lerp(lerp(lerp(126, 142, SS(-270, -310, x)), 134, SS(-400, -430, x)), 196, SS(-522, -572, x));
const hs = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) { const i = Math.floor(x), j = Math.floor(z); let f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hs(i, j), hs(i + 1, j), f), lerp(hs(i, j + 1), hs(i + 1, j + 1), f), g); }
const mound = (x, z, cx, cz, R, h, fl) => { const t = Math.hypot(x - cx, z - cz) / R; return t >= 1 ? 0 : h * (1 - SS(fl, 1, t)); };

export const SPOT = {
  praca: { x: 15, z: -1 }, casa: { x: -27, z: -10 }, loja: { x: -18, z: 9 }, galpao: { x: 57, z: -8 }, feira: { x: 15, z: -43 },
  corcovado: { x: -10, z: -230 }, urca: { x: 150, z: 50 }, pao: { x: 186, z: 92 }, morro: { x: 150, z: -195 }, pedra: { x: -188, z: 62 },
  lagoa: { x: -142, z: -8 }, floresta: { x: -140, z: -205 }, ilha: { x: -60, z: 178 }, praia: { x: 0, z: 108 }, arcos: { x: 20, z: -156 },
  pond: { x: -150, z: -210 }, pier: { x: 44, z: 140 }, pista: AERO, campo: { x: -62, z: 109 }, estacao: { x: -62, z: -162 },
};
const TRILHA0 = [[40, 1.6], [35, 2], [30, 2.45], [25, 2.1], [20, 1.6], [15, 2.1], [9, 2.6]].map(([r, a]) => [-188 + Math.sin(a) * r, 62 + Math.cos(a) * r]); // caminho antigo: ainda decide onde há árvore, para o resto da cidade não mudar de lugar
export const QUADRAS = [[-110, 110], [6, 111], [-852, 181], [-706, 180]], naQuadra = (x, z, m = 0) => QUADRAS.some(q => Math.abs(x - q[0]) < 6.6 + m && Math.abs(z - q[1]) < 4.4 + m); // quadras de vôlei: ninguém põe guarda-sol lá dentro
export const TRILHA = []; // os sete carimbos da trilha, preenchidos em pedra()
export const REGIONS = [['MAC', 744, -120, 32], ['Campo de São Bento', 871, 40, 38], ['Parque da Cidade', 957, -140, 60], ['Ilha dos Dinossauros', -110, 330, 62], ['Ilha do Tesouro', -60, 178, 34], ['Pão de Açúcar', 186, 92, 34], ['Ilha Fiscal', 500, -14, 30], ['Morro da Urca', 150, 50, 32], ['Gatão do Alto', -10, -230, 48], ['Morro Colorido', 150, -195, 60], ['Lagoa das Capivaras', -142, -8, 48], ['Pedra da Asa', -188, 62, 42], ['Floresta dos Micos', -140, -210, 68], ['Praça dos Miados', 15, -1, 20], ['Casa dos Gatinhos', -27, -1, 20], ['Galpão do Picolé', 57, -1, 20], ['Feirinha', 15, -43, 18]];
export const FUNDOS = ['Floresta de Algas', 'Galeão Miau Dourado', 'Monte dos Corais', 'Fossa da Lua', 'Abismo Azul', 'Gruta da Pérola'];
export const NOVOS = [...FUNDOS, 'Praça do Portal', 'Árvore Sábia', 'Vila dos Doces', 'Bosque das Fadas', 'Lago Cantor', 'Montanha do Dragão', 'Castelo da Rainha', 'Túnel da Floresta', 'Salão dos Vaga-lumes', 'Viaduto da Baía', 'Avenida Miau Brasil', 'Feira da Sanfona', 'Igrejinha da Pedra', 'Piscinão do Miau', 'Circo do Miau', 'Kartódromo do Miau', 'Méier', 'Cachambi', 'Piedade', 'Madureira', 'Parque Madureira', 'Quinta da Boa Vista', 'Floresta da Tijuca', 'São Conrado', 'Pedra da Gávea', 'Barra da Tijuca', 'Praia da Barra', 'Lagoa dos Jacarés', 'Parque dos Arcos', 'Lago dos Sapos', 'Parque do Aterro', 'Aeroporto Santos Miau', 'Centro', 'Miaucanã', 'Porto dos Murais', 'Parquinho das Molas', 'Avenida das Miauméricas', 'Praia da Reserva', 'Lagoa de Marapendi', 'Recreio dos Miaus', 'Pedra do Pontal', 'Bosque da Barra', 'Serra da Pedra Branca', 'Casa da Bruxa', 'Rocinha dos Miaus', 'Dois Irmiaus', 'Prainha da Encosta', 'Avenida Niemiau'];
function oesteAt(x, z) { if (x > -895 && x < -670 && z > -232 && z < -104) return 'Kartódromo do Miau';
  if (tunD(x, z) < 16 && z < -30 && z > -350) return Math.hypot(x - TUN.sala.x, z - TUN.sala.z) < 21 ? 'Salão dos Vaga-lumes' : 'Túnel da Floresta';
  if (z < -505 && x > -94 && x < 96 && braI(x, z)[1] < 9) return 'Viaduto da Baía'; if (z < -515 && x > -62) return 'Mar'; if (z < -668) return Math.hypot(x - PENHA.x, z - PENHA.z) < 40 ? 'Igrejinha da Pedra' : Math.hypot((x - PISCINAO.x) / 48, (z - PISCINAO.z) / 32) < 1 ? 'Piscinão do Miau' : Math.hypot(x + 168, z + 784) < 32 ? 'Feira da Sanfona' : Math.hypot(x + 700, z + 780) < 34 ? 'Circo do Miau' : 'Avenida Miau Brasil'; if (x > -206) return z < -536 && x < -100 ? 'Quinta da Boa Vista' : 0; if (z < -372 && x > -1010) return x > -318 ? 'Caminho da Zona Norte' : x > -545 ? z < -514 ? 'Cachambi' : 'Méier' : x > -684 ? 'Piedade' : x > -842 && x < -708 && z < -574 ? 'Parque Madureira' : 'Madureira';
  if (x < -1010) return Math.hypot(x - PONTAL.x, z - PONTAL.z) < 34 ? 'Pedra do Pontal' : z > shoreZ(x) ? 'Mar' : z < -48 && x > -1345 ? 'Bosque da Barra' : x < -1384 ? z < -200 ? 'Serra da Pedra Branca' : 'Recreio dos Miaus' : Math.hypot((x - MARAP.x) / MARAP.rx, (z - MARAP.z) / MARAP.rz) < 1 ? 'Lagoa de Marapendi' : z > 84 ? 'Praia da Reserva' : 'Avenida das Miauméricas'; if (z > shoreZ(x)) return 'Mar'; if (Math.hypot(x + 470, z - 60) < 74) return 'Pedra da Gávea'; if (x > -414 && x < -286 && z > 30) return 'São Conrado'; if (x > -520 && z < 40 && z > -372) return 'Floresta da Tijuca'; if (x > -545) return 'Avenida Niemiau'; if (Math.hypot((x + 770) / 140, (z - 44) / 36) < 1) return 'Lagoa dos Jacarés'; if (z > 134) return 'Praia da Barra'; if (z > -120) return 'Barra da Tijuca'; return x > -720 ? 'Linha Amarela' : 'Pantanal da Barra';
}
export function regionAt(x, z, f = 0) { if (!f && x > -345 && x < -100 && z > -4 && z < 250) { const [s] = encosta(x, z); if (s < -7 && Math.hypot(x + 188, z - 62) > 42) { if (((x + 262) / 40) ** 2 + ((z - 66) / 70) ** 2 < 1 && H(x, z) < 42) return 'Rocinha dos Miaus'; if (Math.hypot(x - DOIS[0].x, z - DOIS[0].z) < 62 || Math.hypot(x - DOIS[1].x, z - DOIS[1].z) < 42) return 'Dois Irmiaus'; } if (s < 9 && s > -9 && z > 84) return 'Avenida Niemiau'; if (s >= 9 && z > 128 && x > -326 && x < -128) return z > shoreZ(x) ? 'Mar' : 'Prainha da Encosta'; } if (f) { if (Math.hypot(x - ALGAS.x, z - ALGAS.z) < 50) return 'Floresta de Algas'; if (Math.hypot(x - GALEAO.x, z - GALEAO.z) < 44) return 'Galeão Miau Dourado'; if (Math.hypot(x - MONTE.x, z - MONTE.z) < 78) return 'Monte dos Corais'; if (Math.hypot((x - LUA.x) / 115, (z - LUA.z) / 66) < .9) return 'Fossa da Lua'; if (z > 470) return 'Abismo Azul'; if (x > 160 && x < 215 && z > 100) return 'Mar'; } if (x < -3300) return reinoAt(x - REINO, z); if (x < COVAS) return z > 200 ? 'Gruta da Pérola' : z < -400 ? 'Casa da Bruxa' : z < -185 ? 'Dentro do Vulcão' : 'Caverna do Ronco'; if (x < DENTRO) return z > 30 ? 'Loja' : 'Minha casa'; if (x < -206 || z < -506) { const o = oesteAt(x, z); if (o) return o; } if (x > 200 && x < 444 && z > -308 && z < -204) return 'Aeroporto Santos Miau'; if (z > -140 && z < -70 && x < 206) return x < -124 ? 'Lago dos Sapos' : 'Parque dos Arcos'; if (x > 118 && x < 206 && z >= -70 && z < 17) return 'Parque do Aterro'; if (z < -296 && x < 214) return x > 177 ? 'Porto dos Murais' : Math.abs(x + 58) < 46 && z < -400 ? 'Miaucanã' : x > -112 ? 'Centro' : 'Floresta dos Micos'; if (Math.abs(x - 976) < 21 && Math.abs(z - 61) < 21) return 'Parquinho das Molas'; if (Math.abs(z - PONTE) < 9 && x > 206 && x < 732) return 'Ponte Rio-Niterói'; if (x > 714 && x < 769 && z > -30 && z < 130) return 'Praia de Icaraí'; for (const r of REGIONS) if (Math.hypot(x - r[1], z - r[2]) < r[3]) return r[0]; if (z > 330 && Math.hypot(x - 140, z - 368) < 60) return 'Fossa do Gato'; if (z > shoreZ(x) && x < 205 || x > 205 && x < 722 || z > 206) return 'Mar'; if (x > 722) return 'Niterói'; if (z > 82 && x < 130) return 'Praia das Ondas'; if (Math.abs(z + 156) < 16 && x > -90 && x < 110) return 'Arcos do Bonde'; if (z < -142 && x < -70) return 'Floresta dos Micos'; return 'Cidade'; }

const fundo = (x, z) => 62 * SS(206, 325, z) + 42 * (1 - SS(0, 1, Math.hypot(x - 140, z - 368) / 55)) + (z > 400 ? abismo(x, z) : 0);
// mar profundo: a planície cai para o Abismo Azul, com a Fossa da Lua e o Monte dos Corais, que sobe quase até a tona
export const GALEAO = { x: 60, z: 515 }, MONTE = { x: -90, z: 600 }, LUA = { x: 430, z: 640 }, ALGAS = { x: 330, z: 170 }, CHAMINE = { x: 256, z: 636 }, GRUTA = { x: 186, z: 121.5 };
const abismo = (x, z) => { const k = SS(430, 560, z), calmo = SS(26, 60, Math.hypot(x - GALEAO.x, z - GALEAO.z)); return 58 * k + 72 * (1 - SS(.12, 1, Math.hypot((x - LUA.x) / 115, (z - LUA.z) / 66))) - mound(x, z, MONTE.x, MONTE.z, 90, 103, .1) + k * calmo * 9 * (noise(x * .028, z * .028) - .5 + .4 * (noise(x * .09, z * .09) - .5)); };
function niteroi(x, z) {
  const d = x - 724; let h = d < 0 ? Math.max(-9, d * .11) : z > -28 && z < 132 ? Math.min(CITY, d / 30 * CITY) : Math.min(CITY, d * .35); h = lerp(h, -9, SS(126, 150, z));
  const m = SS(-80, -112, z) * SS(797, 827, x); if (m > 0) h += m * (2 + 9 * noise((x - 252) * .035, z * .035) + 2 * noise((x - 252) * .11, z * .11));
  h = Math.max(h + mound(x, z, 957, -140, 66, 41, .1), -9 + mound(x, z, 744, -120, 36, 26, .56));
  if (x > 746 && x < 797 && z < -48 && z > -116) { const a = clamp(((782 - x) * 24 + (-62 - z) * 44) / 2512, 0, 1), d = Math.hypot(x - 782 + 24 * a, z + 62 + 44 * a); if (d < 11) h = Math.max(h, lerp(h, lerp(1.2, 17, a), SS(11, 5, d))); } // ladeira do MAC
  const v = via(x, z); if (v) h = lerp(h, CITY, v);
  return lerp(h, -9, SS(-208, -236, z)) - fundo(x, z);
}
// o Túnel da Floresta: uma curva comprida por dentro da serra, da Lagoa ao Méier. P: o caminho, um ponto a cada 4 m; sala: o salão no meio
export const TUN = (() => { const c = new T.CatmullRomCurve3([[-212, -8], [-229, -18], [-248, -37], [-272, -66], [-302, -98], [-338, -128], [-366, -164], [-373, -204], [-354, -244], [-326, -278], [-314, -314], [-324, -348], [-335, -374], [-338, -400]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'catmullrom', .5), n = Math.round(c.getLength() / 4), P = c.getSpacedPoints(n).map(p => [p.x, p.z]), perto = (x, z) => P.reduce((b, p, i) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(P[b][0] - x, P[b][1] - z) ? i : b, 0), s = P[perto(-371, -188)]; return { P, i0: perto(-248, -37), i1: perto(-322, -345), sala: { x: s[0], z: s[1], r: 20 } }; })();
const tunG = new Map(); TUN.P.forEach((p, i) => { if (i) for (let u = Math.floor((p[0] - 20) / VC); u <= Math.floor((p[0] + 20) / VC); u++) for (let v = Math.floor((p[1] - 20) / VC); v <= Math.floor((p[1] + 20) / VC); v++) { const k = u * 1000 + v; if (!tunG.has(k)) tunG.set(k, []); tunG.get(k).push(i); } });
export function tunD(x, z) { if (x < -402 || x > -200 || z > 12 || z < -416) return 99; let d = 99; for (const i of tunG.get(Math.floor(x / VC) * 1000 + Math.floor(z / VC)) || []) { const [a, b] = TUN.P[i - 1], [c, e] = TUN.P[i], t = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1), r = Math.hypot(x - a - (c - a) * t, z - b - (e - b) * t); if (r < d) d = r; } return d; }
export const tunK = (x, z) => x < -402 || x > -196 || z > 14 || z < -418 ? 0 : Math.max(SS(14, 9.6, tunD(x, z)), SS(28, 22, Math.hypot(x - TUN.sala.x, z - TUN.sala.z)));
export const serra = (x, z) => oeste(x, z, 1); // a altura do morro sem o corte do túnel
// ao norte dos bairros: a planície da avenida, o morro da igrejinha, o Piscinão e a serra lá no fundo
function norte_(x, z, h) {
  const p = SS(-664, -690, z) * SS(-968, -930, x), terra = SS(-60, -84, x); h = lerp(h, lerp(-9, CITY, terra), p); h += SS(-836, -884, z) * terra * (22 + 50 * noise(x * .019 + 2, z * .02)) * p + SS(-820, -850, z) * terra * p * 8 * noise(x * .06, z * .06);
  const m = mound(x, z, PENHA.x, PENHA.z, 47, 31, .26); if (m) h = Math.max(h, CITY + m); const r = Math.hypot((x - PISCINAO.x) / PISCINAO.rx, (z - PISCINAO.z) / PISCINAO.rz); if (r < 1.5) h = lerp(lerp(h, CITY, SS(1.5, 1.32, r)), -2.2, SS(1.12, .74, r));
  const v = via(x, z); return v ? lerp(h, CITY, v) : h;
}
// a encosta da Niemiau: pista no alto, barranco em degraus de pedra, prainha embaixo; do lado de dentro, o Morro Dois Irmiaus e a Rocinha
function costao(x, z, h) {
  const [s, y] = encosta(x, z); if (s > 0) { if (s < 130) { const W = 4 + (y - CITY) * .58, b = s - 8.6, d = b - W, pe = Math.min(1.5, y), t = clamp(b / W, 0, 1); h = Math.max(h, b < 0 ? y : d < 0 ? lerp(y, pe, clamp(t - .085 * Math.sin(t * 12.6 + 7 * noise(x * .07, z * .07)) * SS(0, .22, t) * SS(1, .8, t), 0, 1)) : pe - d * .1 - .012 * Math.max(0, d - 20) ** 2); } } else if (z > 60) h = Math.max(h, CITY + (y - CITY) * SS(-64, -24, s) * SS(86, 104, z)); /* do lado do morro o chão acompanha a pista: nada de fosso */
  if (s < 6) { const k = SS(5, -9, s); let m = 0; for (const D of DOIS) { const a = noise(x * .06 + D.R, z * .06) - .5; m = Math.max(m, mound(x + 7 * a, z - 7 * a, D.x, D.z, D.R, D.h, .07)); } if (m > 6) m += Math.min(1, (m - 6) / 14) * 5 * (noise(x * .11, z * .11) - .5); m = lerp(m, DOIS[0].h, SS(11, 6.5, Math.hypot(x - DOIS[0].x, z - DOIS[0].z))); /* o topo é plano, para o mirante */ m = Math.max(m, (1 - tunK(x, z)) * SS(-303, -294, x) * Math.max(mound(x, z, -256, 47, 44, 17, .25), mound(x, z, LARGO.x, LARGO.z, 36, LARGO.h, .32))); if (m > 0) h = Math.max(h, CITY + m * k);
    // na Rocinha o morro sobe manso a partir das ruas, para caber casa
    if (z < 140 && x < -226 && s > -46) h = lerp(h, Math.min(h, y + .2 + Math.max(0, -s - 9.2) * .95), SS(138, 122, z) * SS(-46, -32, s) * SS(-226, -240, x)); if (z < 116 && x > -322 && x < -216) { const [r, q] = perto(EGA, x, z), a = Math.abs(r), v = .2 + Math.max(0, a - 6.6) * .72; h = lerp(h, clamp(h, q - v, q + v), SS(48, 30, a) * (1 - tunK(x, z))); } }
  const [k, q] = alta(x, z); return k ? lerp(h, q, k) : h;
}
export function H(x, z) {
  if (x < DENTRO) return x < -3300 ? reinoH(x - REINO, z) : x < COVAS ? z > 200 ? -30 : -14 : CITY; let h = x > 582 ? niteroi(x, z) : x < -206 ? oeste(x, z) : rio(x, z); if (z < -664 && x < 0) h = norte_(x, z, h); if (x > -352 && x < -98 && z > -20 && z < 300) h = costao(x, z, h); if (x > -116 && x < -48 && z > -178 && z < -138 && h > CITY) h = lerp(CITY, h, SS(4.6, 15, Math.hypot(x - clamp(x, -97, -62), z + 157.6))); /* o ponto do bonde fica num corte do morro */ // além de COVAS ficam as grutas, com abismo
  return x > 200 && x < 444 && z < -200 && z > -312 ? lerp(h, Math.max(h, CITY), Math.max(SS(243, 254, x) * SS(443, 439, x) * SS(-310, -299, z) * (x > 352 ? SS(-211, -215, z) : SS(-203, -214, z)), x < 256 ? SS(12, 7.6, Math.abs(z + 292)) : 0)) : h; // ilha do aeroporto e a estrada até ela
}
// ---------- Zona Norte e Zona Oeste: a serra no meio, os bairros ao norte e a Barra ao sul, como no mapa de verdade ----------
export const LAGOA = { x: -770, z: 44, rx: 128, rz: 26 }, CANAL = -577, GAVEA = { x: -470, z: 56 }, MIRA = { x: -498, z: 160 }, TJ = { x: -556, z0: -254, z1: -336 }; // LAGOA: a dos jacarés; TJ: túnel do Jacaré
export const RIACHO = 545, SERRINHA = -683;
// Reserva e Recreio: a praia comprida, a Lagoa de Marapendi entre as duas avenidas, as dunas e a Pedra do Pontal, ligada à areia por um braço de praia
export const MARAP = { x: -1195, z: 50, rx: 168, rz: 22 }, PONTAL = { x: -1500, z: 224 }, BOSQUE_B = { x0: -1336, x1: -1040, z0: -424, z1: -52 };
function longeOeste(x, z, h) {
  const rl = Math.hypot((x - MARAP.x) / MARAP.rx, (z - MARAP.z) / (MARAP.rz * (1 + .3 * (noise(x * .02, 5) - .5)))); if (rl < 1.04) h = lerp(h, -2.6, SS(1.04, .74, rl));
  if (z > 154 && z < 182 && x > -1390 && x < -1016) h += SS(154, 160, z) * SS(182, 170, z) * SS(-1016, -1040, x) * SS(-1390, -1366, x) * 2.6 * Math.max(0, noise(x * .07, z * .05) - .42);
  if (x > BOSQUE_B.x0 && x < BOSQUE_B.x1 && z > BOSQUE_B.z0 && z < BOSQUE_B.z1) h += 1.5 * SS(BOSQUE_B.z1 - 6, BOSQUE_B.z1 - 40, z) * SS(BOSQUE_B.x1, BOSQUE_B.x1 - 30, x) * SS(BOSQUE_B.x0, BOSQUE_B.x0 + 30, x) * noise(x * .04, z * .04) * (1 - trilhaB(x, z));
  const pt = mound(x, z, PONTAL.x, PONTAL.z, 30, 27, .3); if (pt) h = Math.max(h, -5 + pt); if (z > 168 && z < PONTAL.z) h = Math.max(h, lerp(1.1, .75, SS(180, 206, z)) - SS(4, 17, Math.abs(x - PONTAL.x + 4 * Math.sin(z * .09))) * 6); return h;
}
// a estradinha da Bruxa: some de dia; o chão em volta dela é sempre plano. Clareiras: [ponto da trilha, raio]
export const BRUXA_P = (() => { const c = new T.CatmullRomCurve3([[-1186, -34], [-1187, -58], [-1178, -88], [-1156, -114], [-1150, -142], [-1170, -166], [-1202, -180], [-1228, -200], [-1236, -230], [-1216, -256], [-1184, -270], [-1154, -286], [-1146, -314], [-1166, -340], [-1190, -356], [-1196, -376]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'catmullrom', .5), n = Math.round(c.getLength() / 3); return c.getSpacedPoints(n).map(p => [p.x, p.z]); })();
export const CLAREIRA = { x: -1196, z: -388, r: 27 };
// três encruzilhadas: em cada uma, dois caminhos de mentira que dão voltas. p: o meio, a: para onde segue a trilha certa, f: fim e direção dos falsos
export const FORQ = [[36, -1.35, 1.25], [72, -1.3, 1.3], [104, -1.25, 1.35]].map(([i, e, d]) => { const p = BRUXA_P[i], q = BRUXA_P[i + 4], a = Math.atan2(q[0] - p[0], q[1] - p[1]); return { i, p, a, f: [e, d].map(k => ({ a: a + k, x: p[0] + Math.sin(a + k) * 17, z: p[1] + Math.cos(a + k) * 17 })) }; });
export function trilhaD(x, z) { let d = Math.max(0, Math.hypot(x - CLAREIRA.x, z - CLAREIRA.z) - CLAREIRA.r + 4); for (let i = 1; i < BRUXA_P.length; i++) { const [a, b] = BRUXA_P[i - 1]; if (Math.abs(a - x) > 40 || Math.abs(b - z) > 40) continue; const c = BRUXA_P[i][0] - a, e = BRUXA_P[i][1] - b, t = clamp(((x - a) * c + (z - b) * e) / (c * c + e * e), 0, 1); d = Math.min(d, Math.hypot(x - a - c * t, z - b - e * t)); } for (const { p, f } of FORQ) if (Math.abs(p[0] - x) < 40 && Math.abs(p[1] - z) < 40) { d = Math.min(d, Math.max(0, Math.hypot(x - p[0], z - p[1]) - 3)); for (const q of f) { const c = q.x - p[0], e = q.z - p[1], t = clamp(((x - p[0]) * c + (z - p[1]) * e) / (c * c + e * e), 0, 1); d = Math.min(d, Math.hypot(x - p[0] - c * t, z - p[1] - e * t)); } } return d; }
const trilhaB = (x, z) => SS(13, 6, trilhaD(x, z));
function oeste(x, z, cru) {
  const ds = z - (shore0(x) - 30); let h = ds > 0 ? (ds < 30 ? CITY * (1 - ds / 30) : Math.max(-5, -(ds - 30) * .1)) : CITY;
  const ox = 34 * (noise(z * .021, 4) - .5), oz = 16 * noise(x * .02, 8), zl = lerp(66, 24, SS(-280, -304, x) * SS(-416, -396, x)) - oz, T_ = SS(-216, -262, x) * SS(-512 + ox, -466 + ox, x) * SS(zl, zl - 44, z) * SS(-374 + oz, -326 + oz, z); // Floresta da Tijuca
  if (T_ > 0) h += T_ * (10 + 30 * noise(x * .022 + 3, z * .022) + 8 * noise(x * .07, z * .07)); if (x > -500 && z < 60 && z > -290) h += T_ * (mound(x, z, -346, -156, 92, 141, .06) + mound(x, z, -408, -52, 66, 107, .08) + mound(x, z, -270, -214, 58, 70, .08)); // Pico da Tijuca, Pedra Bonita e o morro do meio
  const S_ = SS(-462, -520, x) * SS(-1000, -950, x) * SS(-226 - oz, -256 - oz, z) * SS(-374 + oz, -338 + oz, z); if (S_ > 0) h += S_ * (30 + 50 * noise(x * .025 + 9, z * .03) + 7 * noise(x * .08, z * .08)); // Serra dos Pretos Forros
  { const d = Math.abs(x - TJ.x); if (d < 46 && z < -236 && z > -356) h = lerp(h, CITY + 14 * SS(-343, -329, z) * SS(-247, -261, z) * SS(7.8, 12.6, d), SS(46, 26, d)); }
  if (z < -366) h += SS(-366, -392, z) * SS(-318, -262, x) * (3 + 15 * noise(x * .03 + 9, (z + 70) * .03)); if (x < -930 && z < 150) h += Math.max(SS(-950 + ox, -1004 + ox, x) * SS(-396 + oz, -446 + oz, z), SS(-1602 + ox * .5, -1652 + ox * .5, x) * SS(150, 100, z)) * (20 + 52 * noise(x * .03, z * .03)); // morros a caminho de Méier, a serra da Pedra Branca atrás do bosque e os do fim do Recreio
  if (x < -960 && z < -418) h += SS(-418, -492, z) * SS(-960, -1030, x) * (mound(x, z, -1240, -500, 190, 110, .05) + mound(x, z, -1480, -505, 130, 70, .1)); // o Pico da Pedra Branca, o mais alto da cidade
  if (x < -1010) h = longeOeste(x, z, h);
  if (z < -404 && x < -520 && x > -704) { // divisas: o riacho entre Méier e Piedade, a serrinha entre Piedade e Madureira
    const k = SS(-408, -418, z) * SS(-646, -634, z); h = lerp(h, -1.9, SS(9.5, 4.6, Math.abs(x + RIACHO)) * k); h += k * SS(14.5, 4.5, Math.abs(x - SERRINHA)) * (6.5 + 5 * noise(z * .05, 3)); }
  if (z < -628 && x < -320) h += SS(-628, -656, z) * SS(-320, -350, x) * (10 + 18 * noise(x * .024, 6)); // o morro atrás dos bairros
  const pg = mound(x, z, GAVEA.x, GAVEA.z, 64, 150, .34); if (pg) h = Math.max(h, h * .3 + pg); const mi = mound(x, z, MIRA.x, MIRA.z, 31, 17, .42); if (mi) h = Math.max(h, -5 + mi + 4);
  if (x < -560 && z > -20 && z < 100) { const rl = Math.hypot((x - LAGOA.x) / LAGOA.rx, (z - LAGOA.z) / LAGOA.rz); if (rl < 1.03) h = lerp(h, -2.8, SS(1.03, .78, rl)); } if (x < -560 && x > -664) { h = lerp(h, -3.4, SS(12, 6.5, Math.abs(z - LAGOA.z)) * SS(-662, -640, x) * SS(-564, -576, x)); }
  if (x > -596 && x < -558 && z > 28) h = lerp(h, Math.min(h, -4), SS(17, 9.5, Math.abs(x - CANAL)) * SS(32, 44, z));
  h = lerp(rio(x, z), h - (z > 206 ? 34 * SS(210, 330, z) : 0), SS(-206, -252, x)); const v = via(x, z); if (v) h = lerp(h, CITY, v); const k = cru ? 0 : tunK(x, z); return k ? lerp(h, CITY, k) : h;
}
// ---------- o Reino de Nuvem (coordenadas a partir do meio da ilha) ----------
export const TRILHAS_R = [[[0, 148], [0, 104], [5, 68], [0, 36]], [[0, -20], [-5, -52], [0, -84]], [[-22, 16], [-48, 34], [-72, 52]], [[22, 16], [48, 34], [72, 52]], [[24, -4], [48, -26], [60, -40]], [[-24, -4], [-48, -32], [-62, -56]], [[-108, 40], [-116, 6], [-104, -26], [-78, -44]], [[108, 40], [120, 8], [112, -20]]];
export const LUG_R = [['Praça do Portal', 0, 122, 30], ['Árvore Sábia', 0, 8, 32], ['Castelo da Rainha', 0, -120, 46], ['Vila dos Doces', -96, 58, 60], ['Bosque das Fadas', 96, 58, 58], ['Lago Cantor', 100, -64, 60], ['Montanha do Dragão', -100, -86, 60]];
const pertoTrilha = (x, z) => { let m = 1e9; for (const P of TRILHAS_R) for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], c = P[i][0] - a, d = P[i][1] - b, t = clamp(((x - a) * c + (z - b) * d) / (c * c + d * d), 0, 1); m = Math.min(m, Math.hypot(x - a - c * t, z - b - d * t)); } return m; };
export function reinoAt(x, z) { let b = 'Reino de Nuvem', m = 1.25; for (const [n, a, c, r] of LUG_R) { const d = Math.hypot(x - a, z - c) / r; if (d < m) { m = d; b = n; } } return b; }
export function reinoH(x, z) {
  const r = Math.hypot(x, z); if (r > 214) return -60; const a = Math.atan2(x, z), R = RAIO_R + 6 * Math.sin(a * 5) + 4 * Math.sin(a * 11 + 1) + 34 * Math.exp(-(((a - 2.08) / .42) ** 2)); /* a beirada cresce em volta do lago */ let h = mound(x, z, -100, -86, 54, 23, .27) + mound(x, z, -140, 18, 26, 12, .16) + mound(x, z, -136, 88, 20, 6, .1) + mound(x, z, 142, 34, 22, 8, .1) + mound(x, z, 126, 100, 22, 6, .2) + mound(x, z, 48, -128, 16, 5, .1) + mound(x, z, -44, 104, 16, 4, .1);
  if (h > 0 && h < 26) h *= SS(4, 9, pertoTrilha(x, z)); h += CITY; const l = Math.hypot((x - 100) / 48, (z + 64) / 38); if (l < 1.04) h = lerp(h, -3.2, SS(1.04, .7, l)); const c = Math.hypot((x + 96) / 21, (z - 62) / 16); if (c < 1.02) h = lerp(h, -1, SS(1.02, .74, c)); return r > R - 5 ? lerp(h, -60, SS(R - 5, R + 9, r)) : h;
}
const CHAO_R = [['#bfe6a8', 0, 0, 0], ['#d9c6f7', 0, 122, 26], ['#a9dd8f', 0, 8, 30], ['#cbb9f2', 0, -120, 48], ['#ffc3dd', -96, 58, 56], ['#4fae93', 96, 58, 54], ['#9adbd8', 100, -64, 62], ['#b9a2dc', -100, -86, 56]];
// cada lugar tem a sua cor de chão, e uma vai virando a outra
function corReino(x, z, h, slope, c, a) { let s = .35, r = 0, g = 0, b = 0; a.set(CHAO_R[0][0]); r = a.r * s; g = a.g * s; b = a.b * s; for (let i = 1; i < CHAO_R.length; i++) { const [k, X, Z, R] = CHAO_R[i], d = Math.hypot(x - X, z - Z) + 9 * (noise(x * .07 + i, z * .07) - .5), w = SS(R * 1.28, R * .72, d) * 3; if (w <= 0) continue; a.set(k); r += a.r * w; g += a.g * w; b += a.b * w; s += w; } c.setRGB(r / s, g / s, b / s); if (h < .8 && h > -4 && (x > 0 ? Math.hypot((x - 100) / 48, (z + 64) / 38) < 1.12 : Math.hypot(x, z) < 150)) c.lerp(a.set(x < 0 ? '#7a4a2c' : '#f7e7b8'), .8); else if (h < CITY - 1.2) c.lerp(a.set('#ffffff'), SS(0, -7, h)); else if (slope > 1.05 && h > 4) c.lerp(a.set('#8f7ab8'), .75); if (Math.hypot(x + 140, z - 18) < 26 && h > 2) c.lerp(a.set('#fff3e0'), SS(4, 9, h)); }
export function chaoReino() { for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) terrainChunk(REINO + i * CH, j * CH, 20, CH / 20); }
function rio(x, z) {
  const q = antes(z), ds = z - (shore0(x) - 30);
  let h = ds > 0 ? (ds < 30 ? CITY * (1 - ds / 30) : Math.max(-5, -(ds - 30) * .1)) : CITY;
  const norte = SS(-206, -232, q), mf = SS(-72, -104, q) * SS(-62, -92, x) * (1 - norte);
  if (mf > 0) h += mf * (3 + 9 * noise(x * .035, q * .035) + 2 * noise(x * .11, q * .11));
  h += SS(-165, -205, q) * (1 - norte) * 8 * noise(x * .04 + 5, q * .04) + norte * SS(-112, -140, x) * (3 + 15 * noise(x * .03 + 9, q * .03));
  if (q < -118 && q > -204 && x > 40 && x < 120) { const d = Math.abs(x - AV); h += SS(-118, -132, q) * SS(-204, -190, q) * SS(6.4, 11, d) * SS(38, 20, d) * 14; } // o morro por onde passa o túnel
  h = lerp(h, -9, Math.max(SS(204, 232, x), z < -512 ? SS(-515, -532, z) * SS(-80, -58, x) : 0)) - fundo(x, z); // ao norte do Centro fica a baía
  if (z > 220 && x < 10) { const r = Math.hypot(x - ILHA.x, z - ILHA.z); if (r < 105) { h = Math.max(h, -66 + mound(x, z, ILHA.x, ILHA.z, 105, 70, .42)); if (r < 46) h += (1 - SS(30, 46, r)) * 3 * noise(x * .07, z * .07) + mound(x, z, VULCAO.x, VULCAO.z, 25, 25, .14) - mound(x, z, VULCAO.x, VULCAO.z, 6, 8, .3); } }
  h += mound(x, z, 150, -195, 62, 32, .16) + mound(x, z, CORC.x, CORC.z, CORC.R, CORC.h, CORC.fl) + mound(x, z, 150, 50, 31, 38, .28);
  if (Math.abs(x - CORC.x) < 74 && Math.abs(z - CORC.z) < 74) { const [d, y] = perto(TREM, x, z), k = SS(7, 2.3, Math.abs(d)); if (k) h = lerp(h, y, k); } // o degrau por onde o trenzinho passa
  const pa = mound(x, z, -188, 62, 46, 50, .12), it = mound(x, z, -60, 178, 27, 9, .2); if (pa) h = Math.max(h, -5 + pa); if (it) h = Math.max(h, -5 + it);
  const tp = Math.hypot(x - 186, z - 92) / (25 + 5 * SS(100, 78, z)); if (tp < 1) h = Math.max(h, -5 + 75.5 * Math.pow(1 - Math.pow(tp, 2.6), .75));
  const rl = Math.hypot((x + 142) / 40, (z + 8) / 32); if (rl < 1.02) h = lerp(h, -2.4, SS(1.02, .78, rl));
  const rp = Math.hypot(x + 150, z + 210); if (rp < 24) { h = lerp(h, 4.6, SS(24, 15, rp)); h = lerp(h, 2.2, SS(12, 7, rp)); }
  if (x < -126 && z < -84 && z > -126) { const rs = Math.hypot((x + 152) / 21, (z + 105) / 18); if (rs < 1.02) { h = lerp(h, -1.5, SS(1.02, .74, rs)); h = lerp(h, .95, SS(5.4, 3, Math.hypot(x + 152, z + 105))); } } // Lago dos Sapos
  if (x > 440 && x < 560 && z < 60) { const r = Math.hypot(x - FISCAL.x, z - FISCAL.z); if (r < 44) h = Math.max(h, lerp(CITY, -9, SS(21, 42, r))); }
  if (z < -530 && x < -100) h = lerp(h, CITY, SS(50, 33, Math.hypot((x + 150) * 1.15, z + 577))); // gramado da Quinta
  const v = z < -58 || x < -84 || x > 118 ? via(x, z) : 0; return v ? lerp(h, CITY, v) : h;
}
// ondulação do mar aberto. OND.f é preenchido por ondas.js e soma as ondas da praia do surfe
export const OND = { f: null }, marola = (x, z) => { if (x < -3300) return 0; const d = -H(x, z); if (d < 1.8) return 0; const q = U.uPico.value, p = U.uPl.value, t = U.uTime.value, a = U.uMar.value * SS(1.8, 4.5, d) * (1 - SS(70, 150, Math.hypot(x - p.x, z - p.z))) * (1 - SS(q.x - 14, q.x, x) * (1 - SS(q.y, q.y + 14, x)) * (1 - SS(q.z, q.z + 14, z)) * q.w); return a * (.45 * Math.sin(x * .13 + t * .9) + .35 * Math.sin(z * .17 - t * 1.1 + x * .05) + .28 * Math.sin(x * .16 + z * .19 + t * 1.5)); };
export const mar = (x, z) => marola(x, z) + (OND.f ? OND.f(x, z) : 0);
export function waterAt(x, z) { if (x < -3300) { const a = x - REINO; return Math.hypot((a - 100) / 48, (z + 64) / 38) < 1.06 ? 0 : Math.hypot((a + 96) / 21, (z - 62) / 16) < 1.04 ? .86 : -90; } if (x < COVAS) return z > 200 ? 0 : -60; if (Math.hypot(x + 150, z + 210) < 13) return 3.7; return 0; }

// ---------- colisões ----------
const CELL = 8, grid = new Map();
export function areia(x, z, h = H(x, z)) { // é areia de praia? (o mesmo critério da cor do chão)
  if (x < -3300 || h < -.5 || h > 3.1) return false; if (Math.hypot(x - ILHA.x, z - ILHA.z) < 70) return h < 2.6; const ds = z - (shoreZ(x) - 32);
  if (x > -350 && x < -98 && z > 78 && encosta(x, z)[0] > 9.5) return h < 1.75; if (x < -206) return !(x < -560 && z < (x < -1010 ? 120 : 96)) && ds > (x < -560 ? 6 : 0) && h < 1.7; if (x > 582) return x < 756 && z > -30 && z < 132; return ds > 0 && h < 1.7 || Math.hypot(x + 60, z - 178) < 30;
}
export const solids = [];
export function solid(s) {
  s.c = Math.cos(s.ry || 0); s.s = Math.sin(s.ry || 0); s.R = s.r || Math.hypot(s.hw, s.hd); solids.push(s);
  for (let i = Math.floor((s.x - s.R) / CELL); i <= Math.floor((s.x + s.R) / CELL); i++) for (let j = Math.floor((s.z - s.R) / CELL); j <= Math.floor((s.z + s.R) / CELL); j++) { const k = i * 1000 + j; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(s); }
  return s;
}
export const boxS = (x, z, w, d, y0, y1, o = {}) => solid({ x, z, hw: w / 2, hd: d / 2, y0, y1, ...o });
export const cylS = (x, z, r, y0, y1, o = {}) => solid({ x, z, r, y0, y1, ...o });
// caixa girada, em coordenadas da peça: o meio dela fica em (lx, lz)
export const caixaS = (x, z, ry, lx, lz, w, d, y0, y1, o = {}) => boxS(x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry), w, d, y0, y1, { ry, ...o });
export const near = (x, z) => grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) || [];
function inside(s, x, z, m = 0) { const dx = x - s.x, dz = z - s.z; if (s.r) return dx * dx + dz * dz < (s.r + m) * (s.r + m); return Math.abs(dx * s.c - dz * s.s) < s.hw + m && Math.abs(dx * s.s + dz * s.c) < s.hd + m; }
const hit = { y: 0, s: null };
export function ground(x, z, y, step = .65) { hit.y = H(x, z); hit.s = null; for (const s of near(x, z)) { const t = s.f ? s.f(x, z) : s.tp ? s.tp(x, z) : s.y1; if (!s.copa && t <= y + step && t > hit.y && inside(s, x, z, .12)) { hit.y = t; hit.s = s; } } return hit; }
export function push(p, r, y, h = 1.4, step = .65) {
  let n = 0;
  for (const s of near(p.x, p.z)) {
    if (s.f || s.copa || s.apoio || s.y1 <= y + step || s.y0 >= y + h || !inside(s, p.x, p.z, r)) continue; if (s.tp) { const t = s.tp(p.x, p.z); if (t <= y + step || t - .45 >= y + h) continue; } n++; // tp: tampo inclinado
    const dx = p.x - s.x, dz = p.z - s.z;
    if (s.r) { const d = Math.hypot(dx, dz) || .01, k = (s.r + r) / d; p.x = s.x + dx * k; p.z = s.z + dz * k; }
    else { let a = dx * s.c - dz * s.s, b = dx * s.s + dz * s.c; const qa = s.hw + r - Math.abs(a), qb = s.hd + r - Math.abs(b); if (qa < qb) a += Math.sign(a || 1) * qa; else b += Math.sign(b || 1) * qb; p.x = s.x + a * s.c + b * s.s; p.z = s.z - a * s.s + b * s.c; }
  } return n;
}
export function blocked(x, y, z) { if (H(x, z) > y - .2) return true; for (const s of near(x, z)) if (!s.vaza && s.y1 + (s.bounce ? .5 : 0) > y && s.y0 - (s.bounce ? .55 : 0) < y && inside(s, x, z, s.bounce ? .5 : .15) && (!s.casca || s.tp(x, z) > y)) return true; return false; } // vaza: grade e vidro não atrapalham a câmera

// ---------- montagem ----------
const chunks = new Map(), CH = 70;
export function chunk(x, z) { const k = Math.floor(x / CH) + '_' + Math.floor(z / CH); let g = chunks.get(k); if (!g) { chunks.set(k, g = new Geo()); g.mundo = 1; } return g; }
export const OBJ = [], ARV = []; // o que se empurra e as árvores que balançam (objetos.js)
export const objeto = (k, x, z, y, ry, c, o = {}) => OBJ.push({ k, x, z, y, ry, c, ...o });
export const ABRIGOS = []; // onde dá para se esconder da chuva: { x, z, v: vagas }
export const lamps = [], doors = [], trash = [];
export const root = new T.Group();
export const signs = []; // {x,y,z,ry,w,t}
export const placa = (n, x, y, z, ry, w) => { const t = SIGNS.indexOf(n); signs.push({ x, y, z, ry, w, t: t < 0 ? 1000 + SIGNS2.indexOf(n) : t }); }; // SIGNS2: a segunda folha de placas
const R = seeded(77);
const pk = a => a[Math.floor(R() * a.length)];
const PAL = ['#f6b99a', '#fbe3a5', '#a9dcd2', '#f59f9f', '#c9b6ea', '#fdf3df', '#9fcdf0', '#f7c873', '#e8a0c4', '#bfe09c', '#ffd9c2', '#86c9c0'];
const AWN = ['#e8433f', '#2f8f5b', '#f0a31c', '#2d7fc4', '#d94f93', '#7a55c7'];
const SHOPS = ['PADARIA DO MIAU', 'BANCA DE GIBIS', 'PASTEL DA VOVÓ', 'SUCO & CIA', 'PET FELIZ', 'BOLO DE POTE', 'AÇAÍ DA ONDA', 'RÁDIO PATINHA', 'CINE GATÃO', 'LIVROS E LÃS', 'FLORICULTURA', 'BRINQUEDOS'];

// copa de folhas: miolo escuro por dentro, folhas por fora. fl: 0 folha, 1 florada
export const copa = (g, n, x, y, z, m, cor, ry, fl = 0, mi = n) => { const c = fl ? rgb(cor) : viva(cor); g.f('V_miolo' + mi, x, y, z, m, c.map((v, i) => v * (fl ? [.84, .74, .78][i] : .74)), { ry, fx: [16, 1, 1, .035, 0], fica: 1, sl: 1 }); return g.f((mi === n ? 'V_copa' : 'V_leve') + mi, x, y, z, m, c, { ry, fx: [16, 1, 1, .035, fl * .5], fica: 1, sl: 1 }); };
export function palm(x, z, h = 7, y = H(x, z)) {
  const g = chunk(x, z), lx = (R() - .5) * 1.6, lz = (R() - .5) * 1.6, N = 7;
  let p = [x, y - .2, z]; for (let i = 1; i <= N; i++) { const t = i / N, q = [x + lx * t * t, y + h * t, z + lz * t * t], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz), r = .25 - .10 * t + (i === 1 ? .07 : 0); g.f('V_anel', p[0], p[1], p[2], [r, l * 1.02, r], i % 2 ? '#b58a66' : '#a87c59', { ry: Math.atan2(dx, dz), rx: Math.acos(clamp(dy / l, -1, 1)), fica: 1 }); p = q; }
  const a0 = R() * 6; for (let i = 0; i < 8; i++) R(); const k = 1 + Math.floor(sorte(x, z) * 3), e = 1.14 + sorte(z, x) * .16; g.f('V_palma' + (k % 3 + 1), p[0], p[1] - .12, p[2], [e * .82, e * .80, e * .82], '#c4d4c4', { ry: a0 + 2.1, rx: .10, fx: [16, 1, 1, .05, 0], fica: 1, sl: 1 }); g.f('V_palma' + k, p[0], p[1] - .05, p[2], [e, e, e], ['#ffffff', '#eaf4e4', '#f8ffec'][k - 1], { ry: a0, fx: [16, 1, 1, .06, 0], fica: 1, sl: 1 });
  for (let i = 0; i < 4; i++) g.sph(p[0] + Math.sin(i * 1.6 + a0) * .25, p[1] - .22 - (i % 2) * .08, p[2] + Math.cos(i * 1.6 + a0) * .25, .16, .19, .16, i % 2 ? '#8fb04a' : '#8a5a30', { seg: 7 });
  cylS(x + lx * .1, z + lz * .1, .3, y - 1, y + h * .8); ARV.push({ x: x + lx * .1, z: z + lz * .1, y, h, R: 2.4, t: .3, k: 'palma' });
}
export function tree(x, z, s = 1, c = pk(['#3fae5d', '#2f9a55', '#5cbd52', '#7cc653']), fora_ = 0, fruta = 0) {
  const g = fora_ ? new Geo() : chunk(x, z), y = H(x, z), q = sorte(x, z), ry = q * 40, fl = !fora_ && !fruta && sorte(z, x) < .16 ? 1 : 0, k = fruta ? 1 : fl ? [5, 3, 1, 4][Math.floor(q * 4)] : 1 + Math.floor(sorte(x + 9, z) * 5), e = k > 1 ? .90 : 1.04, m = [s * e * (.95 + q * .12), s * (.94 + sorte(x + 3, z) * .14), s * e * (.95 + q * .12)];
  g.f('V_tronco' + k, x, y, z, m, ['#96705a', '#876552', '#a17c62'][Math.floor(q * 9) % 3], { ry, fica: 1 }); if (fora_) g.f('V_miolo' + k, x, y, z, m, viva(c), { ry, fx: [0, 0] }); else copa(g, k, x, y, z, m, fl ? ['#ffd63a', '#ff9fd2', '#b596f2', '#ff7343'][Math.floor(q * 4)] : c, ry, fl);
  if (R() < .22) for (let i = 0; i < 6; i++) g.sph(x + Math.sin(i) * 1.5 * s, y + (2.9 + Math.cos(i * 2.3) * .5) * s, z + Math.cos(i) * 1.5 * s, .12, .13, .12, pk(['#ffb327', '#ff6f91', '#f6e04a']), { seg: 5 });
  if (fora_) return; cylS(x, z, .35 * s, y - 1, y + 2 * s); cylS(x, z, 1.5 * s, y + 1.9 * s, y + 4.3 * s, { copa: 1 }); ARV.push({ x, z, y, h: 3 * s, R: 1.7 * s, t: .35 * s, k: 'copa' }); // copa: só a câmera desvia
}
// árvore de mato: mais leve, para as serras
export function arvoreta(x, z, s, c) { const g = chunk(x, z), y = H(x, z); g.f('V_troncoL', x, y, z, [s, s * .92, s], '#8f684f', { ry: sorte(z, x) * 30, fica: 1 }); { const q = sorte(x, z), k = rgb(c), e = s * (.95 + q * .2); copa(g, 0, x, y, z, [e, s * (.95 + sorte(z, x) * .2), e], c, q * 40, k[1] > k[0] * 1.1 && k[1] > k[2] * 1.1 ? 0 : 1, 1); } cylS(x, z, .35 * s, y - 1, y + 2 * s); cylS(x, z, 1.5 * s, y + 1.9 * s, y + 4.3 * s, { copa: 1 }); ARV.push({ x, z, y, h: 3 * s, R: 1.7 * s, t: .35 * s, k: 'copa' }); }
export function lamp(x, z, y = H(x, z)) { const g = chunk(x, z); g.cyl(x, y + 2.2, z, .1, 4.4, '#3b4457', { seg: 6 }); g.sph(x, y + 4.6, z, .34, .34, .34, '#fff1c4', { seg: 11, fx: [4] }); g.cone(x, y + 4.98, z, .42, .26, '#3b4457', { seg: 8 }); lamps.push([x, y, z]); cylS(x, z, .18, y, y + 4); }
export function umbrella(x, z, c, y = H(x, z), r = 1.7) { ABRIGOS.push({ x, z, v: [[-.75, 0], [.15, -.85], [.1, .85]] }); objeto('sol', x, z, y, 0, c, { s: r / 1.7 }); cylS(x, z, .14, y - .5, y + 2.2, { vaza: 1 }); cylS(x, z, r * .95, y + 2.35, y + 2.8, { bounce: 15.5 }); }
// pés de madeira que sempre chegam ao chão: retos quando é baixo, escora na diagonal quando o morro despenca. L: [lado, frente]
export function pes(x, z, ry, y, L, r = .13, m = 2.6) {
  const g = chunk(x, z), C = Math.cos(ry), S = Math.sin(ry), W = (a, b) => [x + a * C + b * S, z - a * S + b * C]; for (const [a, b] of L) { let f = 1, [u, v] = W(a, b), h = H(u, v); const t = [u, y, v]; if (h > y - .1) continue; while (f > .05 && y - h > m) { f -= .05; [u, v] = W(a, b * f); h = H(u, v); } g.bar(t, [u, Math.min(y - .2, h - .3), v], r, '#8a5a3a', { seg: 6 }); }
}
export const quiosque = (x, z) => ABRIGOS.push({ x, z, v: [.4, 1.2, 2, 4.3, 5.1, 5.9].map(a => [Math.sin(a) * 2.5, Math.cos(a) * 2.5]) });
export const chair = (g, x, z, y, ry, c = '#e2a04c') => objeto('banco', x, z, y, ry, c);

// quanto o chão sobe por metro, e para que lado
export function ladeira(x, z) { const e = .45, a = (H(x + e, z) - H(x - e, z)) / (2 * e), b = (H(x, z + e) - H(x, z - e)) / (2 * e); return [a, b, Math.hypot(a, b)]; }
// escadaria: degraus de verdade ao longo de um caminho de pontos [x, z]. quem sobe por ela não cansa
export const CAMINHOS = [];
export const ESCADARIAS = []; // o caminho de cada escadaria, de baixo para cima
export function escadaria(P, w, o = {}) {
  ESCADARIAS.push(P);
  const D = [], ps = o.passo || .5; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / ps)), r = Math.atan2(c - a, d - b); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(a, c, t), z = lerp(b, d, t), s = Math.sin(r), q = Math.cos(r); D.push({ x, z, r, y: Math.max(H(x, z), ...[-.42, .42].map(f => H(x + q * w * f, z - s * w * f))) + .14, t: (i + t) / (P.length - 1), quina: k === n - 1 && i < P.length - 2 && Math.abs(Math.atan2(Math.sin(Math.atan2(P[i + 2][0] - c, P[i + 2][1] - d) - r), Math.cos(Math.atan2(P[i + 2][0] - c, P[i + 2][1] - d) - r))) > .4, c, d }); } }
  const Q = D.filter(q => q.quina); if (o.sobe) { D.forEach(q => { const [a, b] = o.sobe; q.y = Math.max(q.y, lerp(a, b, q.t)); }); for (let i = 0; i < 6; i++) D[i].y = Math.min(D[i].y, H(D[i].x, D[i].z) + .16 + i * .3); } /* sobe por igual, mesmo onde o chão é irregular */
  if (!o.sobe) for (const L of [D, D.slice().reverse()]) for (let i = 0; i < Math.min(9, D.length >> 1); i++) L[i].y = Math.min(L[i].y, H(L[i].x, L[i].z) + .16 + i * .16); if (o.topo) D[D.length - 1].y = o.topo; // começa rente ao chão
  const desce = () => { for (let i = D.length - 2; i >= 0; i--) D[i].y = Math.max(D[i].y, D[i + 1].y - .4); }; desce(); D.forEach((q, i) => { if (q.quina) for (let j = i - 1; j >= 0 && Math.hypot(D[j].x - q.c, D[j].z - q.d) < w * .56 + .35; j--) D[j].y = Math.max(D[j].y, q.y); }); /* a curva é um patamar: chega nela já na mesma altura */
  desce(); for (let i = 1; i < D.length; i++) D[i].y = Math.max(D[i].y, D[i - 1].y - .4); // nenhum degrau alto demais
  D.forEach((q, i) => { const { x, z, r, y } = q, g = chunk(x, z), s = Math.sin(r), c = Math.cos(r); CAMINHOS.push([x, z]); g.at(x, y, z, r); const pe = o.sobe ? Math.max(1, y - Math.min(...[-.5, .5].map(f => H(x + c * w * f, z - s * w * f))) + .4) : 1; if (o.azulejo) g.box(0, -pe / 2, 0, w, pe, ps + .12, '#fff', { win: [11, .45, .5, i] }); else { g.box(0, -.09, 0, w, .18, ps + .06, i % 2 ? '#c98f58' : '#b9804c'); const b = Math.min(H(x + c * w * .5, z - s * w * .5), H(x - c * w * .5, z + s * w * .5)) - .4 - y; g.box(0, (b - .16) / 2, 0, w - .24, -.16 - b, ps, i % 2 ? '#a58a72' : '#9b8069', { sl: 1 }); } g.off(); boxS(x, z, w, ps + .16, y - Math.max(2.6, pe), y, { ry: r, escada: [s, c, x, z] }); if (q.quina) { g.cyl(x + s * .3, y - .55, z + c * .3, w * .56, 1.1, o.azulejo ? '#fff6e2' : '#b9804c', { seg: 14 }); cylS(x + s * .3, z + c * .3, w * .56, y - 1.4, y + .01, { escada: [0, 0, x, z] }); }
    if (o.azulejo || Q.some(k => Math.hypot(k.c - x, k.d - z) < w * .72)) return; // corrimão dos dois lados, menos nas curvas fechadas
    for (const e of [-1, 1]) { if (i > 1 && i < D.length - 2) caixaS(x, z, r, e * (w / 2 + .02), 0, .16, ps + .3, y - .5, y + .95, { vaza: 1 }); if (i % 6 !== 3) continue; const X = x + c * e * w * .5, Z = z - s * e * w * .5; g.cyl(X, y + .4, Z, .06, 1.1, '#8a5a3a', { seg: 5 }); const m = D[i + 6]; if (m && !D.slice(i, i + 7).some(q => q.quina)) g.bar([X, y + .85, Z], [m.x + Math.cos(m.r) * e * w * .5, m.y + .85, m.z - Math.sin(m.r) * e * w * .5], .04, '#ffd447', { seg: 4 }); } });
  return D;
}
// caminho em caracol que sobe um morro sem ficar íngreme demais
export function caracol(cx, cz, r, a, lado, fim) { const P = [], al = r => H(cx + Math.sin(a) * r, cz + Math.cos(a) * r); while (r > fim && P.length < 110) { P.push([cx + Math.sin(a) * r, cz + Math.cos(a) * r]); const s = Math.max(.05, (al(r - .8) - al(r + .8)) / 1.6), dr = Math.min(1.9, 1.24 / s); a += lado * Math.sqrt(Math.max(0, 4 - dr * dr)) / r; r -= dr; } return P; }
// subida: um caminho que dá a volta no morro subindo sempre o mesmo tanto (g) a cada passo de 2 metros, procurando por onde o chão deixa. a: para onde começa; lado: -1 ou 1, para onde gira
export function subida(cx, cz, x0, z0, a, lado, fim, g = 1.04, max = 230, alvo = 1e9) {
  const P = [[x0, z0]], alto = (x, z, a) => Math.max(H(x, z), H(x + Math.cos(a) * 1.15, z - Math.sin(a) * 1.15), H(x - Math.cos(a) * 1.15, z + Math.sin(a) * 1.15)); let h = H(x0, z0); while (P.length < max) { const [x, z] = P[P.length - 1], r = Math.hypot(x - cx, z - cz); if (r < fim || h > alvo) break; const tg = Math.atan2(x - cx, z - cz) + lado * Math.PI / 2; let b = 1e9, m = null; for (let k = -4; k <= 4; k++) { const q = a + k * .06, X = x + Math.sin(q) * 2, Z = z + Math.cos(q) * 2, y = alto(X, Z, q), fora = Math.abs(Math.atan2(Math.sin(q - tg), Math.cos(q - tg))), c = Math.abs(y - h - g) + Math.abs(k) * .08 + Math.max(0, y - h - 1.42) * 4 + Math.max(0, fora - 1.25) * 3 + Math.hypot(X - cx, Z - cz) * .22; if (c < b) { b = c; m = [X, Z, q, y]; } } P.push([m[0], m[1]]); a = m[2]; h = clamp(m[3], h - .3, h + 1.5); }
  let L = P; for (let j = 0; j < 3; j++) L = L.map((p, i) => i && i < L.length - 1 ? [0, 1].map(k => (L[i - 1][k] + 2 * p[k] + L[i + 1][k]) / 4) : p); return L;
}
// pedras planas nas encostas: quem escala descansa nelas
export const DESCANSO = [];
function pedrasDeDescanso() {
  const r = seeded(303); for (const [cx, cz, R0, cor] of [[SPOT.corcovado.x, SPOT.corcovado.z, 64, '#c9b59c'], [SPOT.pedra.x, SPOT.pedra.z, 40, '#cbb8a2'], [SPOT.urca.x, SPOT.urca.z, 31, '#b9a78f'], [SPOT.pao.x, SPOT.pao.z, 20, '#b9a78f'], [957, -140, 66, '#c9b59c'], [ILHA.x, ILHA.z, 60, '#8a6d5e'], [DOIS[0].x, DOIS[0].z, 56, '#cbb8a2'], [DOIS[1].x, DOIS[1].z, 38, '#cbb8a2']])
    for (let R = R0 * .88, k = 0; R > R0 * .16; R -= R0 > 60 || R0 === 56 ? 5 : 6.4, k++) { const n = Math.max(3, Math.round(R * 6.283 / 9.5)); for (let i = 0; i < n; i++) { const a = (i + (k % 2) * .5 + (r() - .5) * .5) / n * 6.283, x = cx + Math.sin(a) * (R + (r() - .5) * 2), z = cz + Math.cos(a) * (R + (r() - .5) * 2), y = H(x, z), [dx, dz, s] = ladeira(x, z), t = r(); if (y < 3 || s < .98 || s > 3.3) continue; if (CAMINHOS.some(c => Math.hypot(c[0] - x, c[1] - z) < 3) || TRAIN.some(c => Math.hypot(c[0] - x, c[2] - z) < 4.5) || near(x, z).some(q => !q.copa && inside(q, x, z, 1.6))) continue;
      const g = chunk(x, z), v = Math.atan2(dx, dz); g.at(x, y, z, v); g.sph(0, -.12, -.1, 1.45, .5, 1.25, cor, { seg: 9 }); g.sph(-.5, -.75, -.5, .8, .7, .7, cor, { seg: 7 }); g.cyl(0, .3, 0, 1.18, .14, '#efe3cf', { seg: 11 }); if (t < .5) g.sph(.75, .5, .35, .3, .2, .26, '#5cbd52', { seg: 6, fx: [12, .02] }); g.off(); cylS(x, z, 1.25, y - .6, y + .37, { apoio: 1 }); DESCANSO.push([x, y + .37, z]); if (t > .72) MOEDAS.push([x, y + 1.15, z]); } }
}
// escorregador: torre com escada e rampa. o topo fica em (x, z); a rampa desce para +z (girado por ry); lado: a escada sai de lado
export function escorregador(x, z, y, ry, h, o = {}) {
  const g = chunk(x, z), q = o.q || 1.2, L = h * 1.75, C = Math.cos(ry), S = Math.sin(ry), alt = t => h + (.3 - h) * lerp(t, SS(0, 1, t), .55), W = (a, b) => [x + a * C + b * S, z - a * S + b * C], B = (a, b, w, d, y0, y1, k) => caixaS(x, z, ry, a, b, w, d, y0, y1, k);
  const P = Array.from({ length: 13 }, (_, i) => { const t = i / 11, [a, b] = W(0, q - .06 + t * L); return [a, y + (i > 11 ? .3 : alt(t)), b]; }), rt = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], [c1, c2] = o.c || ['#49c6e5', '#ffd447'];
  g.fita(P, rt(-.62, .62, -.14, 0), c1); for (const s of [-1, 1]) g.fita(P, rt(s * .7 - .09, s * .7 + .09, -.16, .3), c2);
  const pe = (a, b) => Math.min(0, H(...W(a, b)) - y - .2), pt = Math.min(...[-1, 1].flatMap(a => [pe(a * q, q), pe(a * q, -q)])); g.at(x, y, z, ry); g.bot(0, pt, 0, q * 2, h - pt, q * 2, o.t || '#ffb347'); for (const t of [.45, .8]) for (const s of [-.6, .6]) { const k = pe(s, q + t * L); g.bot(s, k, q + t * L, .16, alt(t) - .1 - k, .16, c2); }
  B(0, 0, q * 2, q * 2, 0, y + h); B(0, q + L / 2 + .25, 1.6, L + .5, y - 1, y + h, { tp: (a, b) => y + alt(clamp(((a - x) * S + (b - z) * C - q) / L, 0, 1)), desce: [S, C], fim: y + .75, eixo: [x, z] });
  const n = Math.ceil(h / .56) - 1; for (let i = 0; i < n; i++) { const d = q + .25 + i * .5, k = h * (1 - (i + 1) / (n + 1)), [a, b, w, e] = o.lado ? [o.lado * d, 0, .52, 1.6] : [0, -d, 1.6, .52]; g.bot(a, 0, b, w, k, e, i % 2 ? c2 : '#ff7a5c'); B(a, b, w, e, y - 1, y + k); }
  for (const s of [-1, 1]) for (const eixo of [0, 1]) { if (eixo ? s > 0 || !o.lado : s === o.lado) continue; const [a, b, w, d] = eixo ? [0, s * (q - .08), q * 2, .12] : [s * (q - .08), 0, .12, q * 2]; for (const k of [.45, .95]) g.box(a, h + k, b, w, .1, d, c2); B(a, b, w, d, y + h, y + h + 1.05, { vaza: 1 }); }
  if (o.extra) o.extra(g, h, q); g.off();
}

// ---------- porta aberta: um vão de verdade na parede, com uma salinha acesa ----------
// tudo em coordenadas da fachada (frente = +z). L: largura, D: fundo, H: altura do térreo; lx: meio da porta; w, h: vão; p: fundo do vão
export const mistura = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
export function parede(g, L, D, H, lx, w, h, p, c, win, c2) { // o térreo em volta do vão
  const a = lx - w / 2, b = lx + w / 2, q = (x0, x1, y0, y1, z0, z1, sl) => g.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c2 ? mistura(c2, c, y1 / H) : c, { win, sl, c2: c2 && mistura(c2, c, y0 / H) }); q(-L / 2, a, 0, H, -D, 0); q(b, L / 2, 0, H, -D, 0); q(a, b, 0, H, -D, -p); q(a - .06, b + .06, h, H, -p, .05, 1); // o pedaço de cima fica à frente e esconde as emendas
}
const LZ = { fx: [13], sl: 1 };
export function salinha(g, lx, w, h, p, o = {}) {
  const [cp, cf, cb] = o.c || ['#ffe7b4', '#dfa566', '#c97f42']; const q = Math.PI / 2; g.face(lx, .045, -p / 2, w, p, cf, { ...LZ, rx: -q }); g.face(lx, h / 2, -p + .05, w, h, cp, LZ); for (const s of [-1, 1]) g.face(lx + s * (w / 2 - .02), h / 2, -p / 2, p, h, mistura(cp, cf, .35), { ...LZ, ry: -s * q }); g.face(lx, h - .02, -p / 2, w, p, mistura(cp, cf, .5), { ...LZ, rx: q });
  if (o.arte) o.arte(); else { g.box(lx, .42, -p + .32, w * .84, .84, .5, cb, { fx: [13] }); g.box(lx, 1.42, -p + .2, w * .84, .06, .32, cb, LZ); for (let i = 0; i < 4; i++) { const x = lx + (i - 1.5) * w * .2, k = AWN[(i + (o.n || 0)) % 6]; g.face(x, 1.45 + .1 * (1 + i % 2), -p + .3, w * (i % 2 ? .13 : .1), .2 * (1 + i % 2), k, LZ); g.face(x, .94, -p + .4, w * .12, .2, AWN[(i * 2 + 1 + (o.n || 0)) % 6], LZ); } }
  g.face(lx, h - .2, -p + .1, .5, .14, '#fffdf0', LZ); if (o.nu) return;
  g.box(lx, h + .06, .1, w + .34, .14, .34, '#fff'); for (const s of [-1, 1]) { // batente e as duas folhas abertas para fora
    g.box(lx + s * (w / 2 + .07), h / 2, .1, .13, h, .32, '#fff'); const m = w / 4, x = lx + s * (w / 2 + .14 + m * .93), z = .24 + m * .37, k = -s * .38; g.box(x, h / 2, z, w / 2, h - .06, .08, o.f || '#e8433f', { ry: k }); g.box(x, h * .63, z, w / 2 - .22, h * .42, .11, '#bfe9f5', { ry: k, fx: [4] }); }
  g.box(lx, .03, .72, w * .8, .05, .78, o.t || '#6fbf5c');
}
export function tapete(g, x, y, z, w, d) { // o capacho da saída, com o sol entrando e a seta
  g.box(x, y + .035, z, w, .05, d, '#8fcf5e'); g.quad(x, y + .066, z + d * .12, w * .8, d * .66, '#fff3c0', LZ); g.cone(x, y + .08, z + d * .2, .36, .5, '#e8743a', { rx: Math.PI / 2, seg: 3, rz2: .02, sl: 1 });
}
export function vao(cx, cz, f, y, L, D, T, lx, w, h, p) { // colisão: dá para entrar no vão, o resto é parede
  const s = Math.sin(f), k = Math.cos(f), B = (x0, x1, z0, z1, a, b, o) => { const x = (x0 + x1) / 2, z = (z0 + z1) / 2, v = Math.abs(s) > .5; boxS(cx + x * k + z * s, cz - x * s + z * k, v ? z1 - z0 : x1 - x0, v ? x1 - x0 : z1 - z0, a, b, o); };
  B(-L / 2, lx - w / 2, -D, 0, 0, y + h + .2); B(lx + w / 2, L / 2, -D, 0, 0, y + h + .2); B(lx - w / 2, lx + w / 2, -D, -p, 0, y + h + .2); B(-L / 2, L / 2, -D, 0, y + h + .1, y + T, { roof: 1 }); return { x: cx + lx * k, z: cz - lx * s, ry: f, y, l: w / 2 };
}

// calçada do quarteirão, com as quatro esquinas arredondadas
const forma32 = () => { const s = new T.Shape(), a = 16, r = 3; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.absarc(a - r, -a + r, r, -Math.PI / 2, 0); s.lineTo(a, a - r); s.absarc(a - r, a - r, r, 0, Math.PI / 2); s.lineTo(-a + r, a); s.absarc(-a + r, a - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -a + r); s.absarc(-a + r, -a + r, r, Math.PI, Math.PI * 1.5); const b = new T.ExtrudeGeometry(s, { depth: PAV - .6, bevelEnabled: false, curveSegments: 5 }); b.rotateX(-Math.PI / 2); return b; };
export const bloco = (g, cx, cz, c) => g.geom('bloco32', forma32, cx, .6, cz, 1, c, { fx: [10] });
// ---------- a cara de cada região: varanda e cobogó na Zona Sul, sobrado e brise no Centro, grade, azulejo e laje na Zona Norte, varandão em Niterói ----------
const grade = (L, m = 0) => ({ fx: [19, Math.round(L / .17), 1, m], sl: 1 }), azul = (L, A, c = 2) => ({ fx: [19, Math.max(1, Math.round(L / .5)), Math.max(1, Math.round(A / .5)), c], sl: 1 });
export const telha = (L, A) => ({ fx: [19, Math.round(L / .42), Math.round(A / .6), 3] });
const regiao = (x, z) => x > 650 ? 'nit' : x < -560 && z > -200 ? 'barra' : x < -206 || z < -520 ? 'norte' : z < -290 ? 'centro' : 'sul';
const CREME = ['#fbf2e0', '#f4e4cc', '#eadfd0', '#f8e3d4', '#e6eeec', '#f3ead9'], SOBRADO = ['#f2c14e', '#e98f6b', '#8fc1d9', '#e7a3ad', '#a9cf9a', '#f0d9a8', '#c9b3dc'], VERDE_J = ['#2f7f62', '#2d6a9f', '#8a4a34', '#3f8f86'], ACENTO = ['#3fa7a0', '#e9825a', '#4b8fd0', '#e6b23a', '#d97a9b'];
const arCond = (g, x, a) => { g.box(x, a, .26, .82, .52, .5, '#eef0f3'); g.box(x - .1, a, .52, .44, .36, .03, '#9aa1b3', { fx: [19, 5, 1, 0], sl: 1 }); };
function varanda(g, x, L, n, guarda, cg, o = {}) { // uma coluna de varandas, do primeiro andar ao último
  const p = o.p || 1.15; for (let i = 1; i < n; i++) { const b = 3.1 * i; g.box(x, b + .05, p / 2, L, .16, p, '#fffaf0'); if (guarda === 'ferro') g.box(x, b + .6, p - .03, L - .06, .94, .05, cg, grade(L)); else g.box(x, b + .58, p - .03, L - .06, .90, .07, i % 2 && o.cg2 ? o.cg2 : cg, { sl: 1 }); g.box(x, b + 1.08, p - .03, L + .04, .07, .12, '#fffaf0'); if (o.verde && (i * 7 + n) % 3 === 0) g.sph(x + L * .32 * (i % 2 ? 1 : -1), b + 1.1, p - .12, .42, .30, .26, '#4fa955', { seg: 7, fx: [12, .01] }); }
  for (const s of [-1, 1]) g.bot(x + s * (L / 2 + .02), 3.1, p / 2, .14, 3.1 * (n - 1) + .2, p + .04, o.lado || '#fffaf0');
}
function janelao(g, x, b, cj, arco, sacada) { // janela alta de sobrado: moldura, folhas de madeira abertas e sacadinha de ferro
  g.box(x, b + 1.42, .04, 1.34, 2.22, .14, '#fffaf0'); g.box(x, b + 1.36, .09, 1.0, 2.0, .12, '#8fc8e4', { win: [1, 1, 2, 7], sl: 1 }); g.box(x, b + 1.36, .165, .07, 2.0, .03, '#fffaf0', { sl: 1 }); g.box(x, b + 1.72, .165, 1.0, .07, .03, '#fffaf0', { sl: 1 });
  if (arco) g.cyl(x, b + 2.44, .06, .62, .14, '#fffaf0', { rx: Math.PI / 2, seg: 14 }); else g.box(x, b + 2.62, .12, 1.56, .18, .34, '#fffaf0'); for (const s of [-1, 1]) { g.box(x + s * .86, b + 1.36, .10, .38, 2.0, .09, cj); g.box(x + s * .86, b + 1.36, .155, .24, 1.8, .02, mistura(cj, '#ffffff', .16), { sl: 1 }); }
  if (sacada) { g.box(x, b + .22, .36, 1.7, .14, .72, '#fffaf0'); g.box(x, b + .72, .70, 1.66, .86, .05, '#d9cdb8', grade(1.66)); for (const s of [-1, 1]) g.box(x + s * .83, b + .72, .38, .05, .86, .66, '#d9cdb8', grade(.66)); }
}
function rosto(g, st, fw, n, c, q, v, lado) { // enfeita uma fachada; z = 0 é a parede
  const col = Math.max(1, Math.round(fw / 2.6)), P = fw / col, cor = ACENTO[Math.floor(v * 5)];
  if (st === 'sul' || st === 'barra' || st === 'nit') { const t = st === 'nit' ? (q < .6 ? 0 : 1) : Math.floor(q * 4);
    if (t === 0) { varanda(g, 0, fw * .66, n, 'vidro', st === 'nit' ? cor : '#b9dfd6', { cg2: st === 'nit' ? 0 : '#a5d3cc', verde: 1, p: 1.25 }); g.bot(0, 3.1, .02, .5, 3.1 * (n - 1), .1, cor, { sl: 1 }); }
    else if (t === 1) { for (const s of [-1, 1]) varanda(g, s * fw * .29, fw * .28, n, 'ferro', c, { lado: cor }); for (let i = 1; i < n; i++) if ((i + Math.floor(v * 9)) % 2) arCond(g, 0, 3.1 * i + .46); }
    else if (t === 2) { const r = Math.min(1.7, fw * .14); for (const s of [-1, 1]) { g.cyl(s * (fw / 2 - r), 3.1 + 3.1 * (n - 1) / 2, .02, r, 3.1 * (n - 1), '#fffaf0', { seg: 14 }); for (let i = 1; i <= n; i++) { g.cyl(s * (fw / 2 - r), 3.1 * i + (i === n ? -.1 : .1), .02, r + .09, .2, cor, { seg: 14, sl: 1 }); if (i < n) { g.cyl(s * (fw / 2 - r), 3.1 * i + 1.6, .02, r + .05, 1.45, '#8fcbe6', { seg: 14, sl: 1 }); for (const a of [-.9, -.3, .3, .9]) g.box(s * (fw / 2 - r) + Math.sin(a) * (r + .06), 3.1 * i + 1.6, .02 + Math.cos(a) * (r + .06), .09, 1.45, .09, '#fffaf0', { ry: a, sl: 1 }); } } } for (let i = 1; i <= n; i++) { g.box(0, 3.1 * i + .12, .06, fw - 2 * r, .16, .2, '#fffaf0'); g.box(0, 3.1 * i - .22, .05, fw - 2 * r, .1, .16, cor, { sl: 1 }); } }
    else { g.bot(0, 3.1, .05, 1.9, 3.1 * (n - 1), .22, '#fffaf0', azul(1.9, 3.1 * (n - 1), 1)); for (let i = 1; i < n; i++) for (let k = 0; k < col; k++) { const x = (k + .5) * P - fw / 2; if (Math.abs(x) < 1.7) continue; if ((i * 3 + k * 5 + Math.floor(v * 11)) % 4 === 0) arCond(g, x, 3.1 * i + .40); else g.box(x, 3.1 * i + 2.62, .34, P * .74, .07, .7, cor, { rx: .5, fx: [7, 5] }); } }
  } else if (st === 'centro') {
    if (n <= 4) { const cj = VERDE_J[Math.floor(v * 4)], arco = q < .5; for (let i = 1; i < n; i++) for (let k = 0; k < col; k++) janelao(g, (k + .5) * P - fw / 2, 3.1 * i, cj, arco && i === n - 1, i === 1 || k === (col >> 1)); for (let i = 1; i <= n; i++) g.box(0, 3.1 * i + (i === n ? -.14 : 0), i === n ? .22 : .10, fw + .1, i === n ? .34 : .2, i === n ? .56 : .3, '#fffaf0'); for (const s of [-1, 1]) g.bot(s * (fw / 2 - .18), 0, .06, .4, 3.1 * n, .2, '#fffaf0');
      const T = 3.1 * n + .5; g.bot(0, T, -.08, fw, .8, .24, c); g.box(0, T + .86, -.06, fw + .1, .14, .36, '#fffaf0'); { const e = Math.min(1.5, fw * .13); g.cyl(0, T + .9, -.10, e + .16, .22, '#fffaf0', { rx: Math.PI / 2, seg: 20 }); g.cyl(0, T + .9, -.06, e, .24, c, { rx: Math.PI / 2, seg: 20 }); g.box(0, T + .42, .05, e * 2 + .5, .7, .06, c, { sl: 1 }); g.sph(0, T + 1.05 + e, -.1, .2, .3, .2, '#fffaf0', { seg: 8 }); } for (const s of [-1, 1]) { g.sph(s * (fw / 2 - .3), T + 1.25, -.06, .22, .32, .22, '#fffaf0', { seg: 8 }); } }
    else if (q < .5) { for (let k = 0; k <= col * 2; k++) g.bot(k * P / 2 - fw / 2, 3.1, .30, .12, 3.1 * (n - 1), .62, '#fffaf0'); for (let i = 1; i <= n; i++) g.box(0, 3.1 * i, .32, fw + .12, .14, .68, '#fffaf0'); }
    else { for (let k = 0; k <= col; k++) g.bot(k * P - fw / 2, 3.1, .08, .34, 3.1 * (n - 1), .28, '#fffaf0'); for (let i = 1; i < n; i += 3) { g.box(0, 3.1 * i, .24, fw + .3, .3, .6, '#fffaf0'); g.box(0, 3.1 * i + .56, .42, fw, .8, .05, c, grade(fw)); } const T = 3.1 * n + .5; g.bot(0, T, -.3, fw * .5, 1.5, .5, c); g.box(0, T + 1.55, -.3, fw * .5 + .3, .2, .8, '#fffaf0'); g.cyl(0, T + .8, .0, .6, .1, '#fffaf0', { rx: Math.PI / 2, seg: 16 }); } }
  else { const ca = ['#2f5fb0', '#2f8f7a', '#b5533f'][Math.floor(v * 3)]; g.box(0, 3.1 * (n - .5) + .2, .04, fw - .2, 0, .06, c); for (let i = 1; i < n; i++) { g.box(0, 3.1 * i + .42, .045, fw - .1, .78, .08, ca, azul(fw, .78)); for (let k = 0; k < col; k++) { const x = (k + .5) * P - fw / 2; if (n > 2 && k === (col >> 1) && i === n - 1) { g.box(x, 3.1 * i + .08, .5, P * 1.1, .14, 1, '#fffaf0'); g.box(x, 3.1 * i + .58, .97, P * 1.08, .9, .05, c, grade(P * 1.08)); for (const s of [-1, 1]) g.box(x + s * P * .54, 3.1 * i + .58, .5, .05, .9, .95, c, grade(.95)); for (let u = 0; u < 3; u++) g.box(x - P * .3 + u * P * .3, 3.1 * i + .74, 1.02, .5, .62, .03, ['#ff5d5d', '#ffd447', '#49c6e5', '#fffaf0'][(u + k + n) % 4], { fx: [12, .02], sl: 1 }); } else { for (const s of [-.42, 0, .42]) g.box(x + s, 3.1 * i + 1.62, .14, .05, 1.5, .05, '#4a4f5e', { sl: 1 }); for (const a of [1.0, 1.62, 2.24]) g.box(x, 3.1 * i + a, .14, 1.3, .05, .05, '#4a4f5e', { sl: 1 }); if ((i * 5 + k * 3 + n) % 4 === 0) arCond(g, x, 3.1 * i + .46); } } } const T = 3.1 * n + .5; g.bot(0, T, -.05, fw + .1, .9, .22, c); g.box(0, T + .94, -.05, fw + .3, .12, .4, '#fffaf0'); }
}
export function building(cx, cz, w, d, h, c, face) {
  const g = chunk(cx, cz), y = PAV, sd = Math.floor(R() * 90); R(); const st = regiao(cx, cz), q0 = sorte(cx, cz), q1 = sorte(cz + 5, cx), n = Math.round(h / 3.1), sobrado = st === 'centro' && n <= 4; if (sobrado) c = SOBRADO[Math.floor(q1 * 7)]; else if ((st === 'sul' || st === 'nit') && q1 < .5) c = CREME[Math.floor(q0 * 6)];
  const win = [1, 2.6, 3.1, sd]; g.bot(cx, y + 3.1, cz, w, h - 3.1, d, c, { win }); { const a = Math.abs(Math.sin(face)) > .5, L = a ? d : w, k = (a ? w : d) / 2; for (const s of [1, -1]) { const f = face + (s < 0 ? Math.PI : 0); if (sobrado) { /* a parede lisa esconde as janelas comuns */ g.at(cx + Math.sin(f) * k, y, cz + Math.cos(f) * k, f); g.bot(0, 3.1, .01, L, h - 3.1, .05, c, { sl: 1 }); } else g.at(cx + Math.sin(f) * k, y, cz + Math.cos(f) * k, f); rosto(g, st, L, n, c, q0, q1, s); g.off(); const pr = 1.2; if (n > 1 && (st === 'nit' || st === 'sul' && q0 < .5)) boxS(cx + Math.sin(f) * (k + pr / 2), cz + Math.cos(f) * (k + pr / 2), a ? pr : L * .66, a ? L * .66 : pr, y + 3.1, y + h); } }
  g.bot(cx, y + h, cz, w + .5, .5, d + .5, '#fbf4e6');
  // térreo com loja e toldo
  const fx = Math.sin(face), fz = Math.cos(face), fw = Math.abs(fx) > .5 ? d : w, off = (Math.abs(fx) > .5 ? w : d) / 2, px = fw * .26, a = px - .95, b = px + .95;
  const porta = vao(cx + fx * off, cz + fz * off, face, y, fw, off * 2, h + .5, px, 1.9, 2.55, 2.1);
  g.at(cx + fx * off, y, cz + fz * off, face); parede(g, fw, off * 2, 3.1, px, 1.9, 2.55, 2.1, c, win);
  const cf = pk(['#fff3da', '#ffe1cc', '#dff0ea', '#e6def5']); g.box((a - fw / 2) / 2, 1.55, 0, a + fw / 2 + .03, 3.1, .3, cf); g.box((b + fw / 2) / 2, 1.55, 0, fw / 2 - b + .03, 3.1, .3, cf); g.box(px, 2.83, 0, 1.9, .55, .3, cf); g.box(-fw * .22, 1.35, .13, fw * .42 + .22, 1.92, .1, '#fffaf0'); g.box(-fw * .22, 1.35, .15, fw * .42, 1.7, .12, '#fff', { win: [15, 1.15, 1.7, LOJAS.length] }); salinha(g, px, 1.9, 2.55, 2.1, { f: pk(AWN), n: LOJAS.length });
  const zs = st === 'nit' || st === 'barra' && q0 < .5 || st === 'sul' && q0 < .5 ? 1.36 : st === 'centro' ? 1 : .28; /* o letreiro fica na frente da primeira varanda */ const ac = pk(AWN); g.box(0, 3.05, .95, fw * .92, .12, 2, ac, { rx: .32, fx: [7, 7] }); g.off();
  boxS(cx + fx * (off + .95), cz + fz * (off + .95), Math.abs(fx) > .5 ? 2 : fw * .92, Math.abs(fx) > .5 ? fw * .92 : 2, y + 2.7, y + 3.1, { bounce: 17 });
  const s = { x: cx + fx * (off + zs), y: y + 3.95, z: cz + fz * (off + zs), ry: face, w: Math.min(fw * .8, 6), t: Math.floor(R() * SHOPS.length) }; signs.push(s);
  { const lx = fw * .26, k = off + 1.1; LOJAS.push({ x: cx + fx * k + lx * fz, z: cz + fz * k - lx * fx, ry: face, s, porta, h, fw }); }
  // telhado
  const ty = y + h + .5, k = R();
  if (k < .35) { g.cyl(cx - w * .2, ty + 1.5, cz + d * .1, 1.1, 1.8, '#4d8fd1', { seg: 10 }); g.cyl(cx - w * .2, ty + .3, cz + d * .1, .9, .6, '#6b6f80', { seg: 8 }); cylS(cx - w * .2, cz + d * .1, 1.1, ty, ty + 2.4); }
  else if (k < .6) { for (let i = 0; i < 3; i++) g.sph(cx - w * .28 + i * w * .28, ty + .5, cz - d * .25, .8, .7, .8, '#54b45c', { seg: 7, fx: [12, .02] }); }
  else if (st !== 'norte' && n > 4) { const a = cx - w * .28, b = cz - d * .22, L = w * .36, K = d * .44; g.bot(a, ty, b, L, 2.7, K, '#fffaf0', { win: [1, 2, 2.7, sd + 3] }); g.bot(a, ty + 2.7, b, L + .6, .18, K + .6, c); boxS(a, b, L, K, ty, ty + 2.85); } // cobertura
  if (st === 'norte' && k >= .35) { const a = cx - w * .3, b = cz - d * .26; g.bot(a, ty, b, 1.9, .5, 1.9, '#c9744f', azul(1.9, .5, 3)); g.cyl(a, ty + 1.1, b, .82, 1.2, '#2d7fc4', { seg: 12, top: 1.12 }); g.cyl(a, ty + 1.76, b, .96, .16, '#3f94db', { seg: 12 }); cylS(a, b, 1, ty, ty + 1.85); }
  if (R() < .55 || h > 13) { const qx = cx + w * .2, qz = cz + d * .22; g.tor(qx, ty + .45, qz, 1.25, .12, '#ef4b7b', { rx: Math.PI / 2, seg: 14 }); g.cyl(qx, ty + .42, qz, 1.2, .08, '#333a52', { seg: 14 }); for (let i = 0; i < 4; i++) g.cyl(qx + Math.sin(i * 1.57 + .8) * 1.1, ty + .2, qz + Math.cos(i * 1.57 + .8) * 1.1, .06, .45, '#eee', { seg: 4 }); cylS(qx, qz, 1.25, ty, ty + .5, { bounce: 23 }); }
  if (R() < .3) { g.bar([cx + w * .3, ty, cz - d * .3], [cx + w * .3, ty + 3, cz - d * .3], .05, '#555'); g.box(cx + w * .3, ty + 2.7, cz - d * .3, 1.2, .06, .06, '#555'); }
  return { x: cx, z: cz, y: ty, w, d };
}
export const roofs = [];
export const SEMA = []; // cruzamentos com semáforo: [x, z, até onde fica a faixa]

// ---------- avenida da praia: duas pistas com canteiro no meio, aberto nas faixas e nas esquinas ----------
export const CEN = 72, FAIXAS = [-69, -27, 15, 57, 99], CANTEIROS = [[-131, -95], [-85, -73.4], [-64.6, -53], [-43, -31.4], [-22.6, -11], [-1, 10.6], [19.4, 31], [41, 52.6], [61.4, 73], [83, 94.6]], CANT_NIT = [[-32, -8.4], [4.4, 33.6], [46.4, 75.6], [88.4, 116]];
function avenida() {
  const y = CITY + .05, branco = '#f7f4ea'; for (let x = -146; x < 112; x += 6) { const g = chunk(x, CEN); for (const s of [-1, 1]) g.quad(x + 1.5, y, CEN + s * 4.7, 2.6, .18, branco); } // duas faixas de cada lado
  for (let x = -148; x < 114; x += 12) { const g = chunk(x + 6, CEN), w = Math.min(12, 114 - x); for (const s of [-1, 1]) g.quad(x + w / 2, y, CEN + s * 7.7, w, .14, branco); }
  CANTEIROS.forEach(([a, b], n) => canteiro((a + b) / 2, CEN, b - a, 2.4, 0, n));
}
export function canteiro(cx, cz, L, W, ry, n) { // meio-fio, grama, moitas floridas, postes e a linha amarela em volta (ry: 0 ao longo de x, 90 graus ao longo de z)
  const g = chunk(cx, cz), y = CITY + .05, T = CITY + .24, r = W / 2, gr = r - .27, v = Math.abs(ry) > .1; g.at(cx, 0, cz, ry); g.bot(0, CITY - .3, 0, L - W, .54, W, '#d9d4cc'); g.bot(0, T - .02, 0, L - W, .07, gr * 2, '#74c662', { fx: [5], sl: 1 }); for (const e of [-1, 1]) { g.cyl(e * (L / 2 - r), CITY - .03, 0, r, .54, '#d9d4cc', { seg: 18 }); g.cyl(e * (L / 2 - r), T + .015, 0, gr, .07, '#74c662', { seg: 18, fx: [5], sl: 1 }); g.face(0, y, e * (r + .22), L - W * .6, .12, '#ffe27a', { rx: -Math.PI / 2 }); }
  const N = Math.max(2, Math.round(L / 5.5)); for (let i = 0; i < N; i++) { const x = lerp(-1, 1, i / (N - 1)) * (L / 2 - 1.7), k = i + n, z = k % 2 ? .25 : -.25; g.sph(x, T + .24, z, .62, .36, .5, k % 2 ? '#3f9e53' : '#4fb45f', { seg: 8, fx: [12, .015] }); for (let q = 0; q < 3; q++) { const u = q * 2.1 + k; if (q < 2) g.f('V_flor' + (k % 3 + 1), x + (q ? .95 : -.85), T, z + Math.cos(u) * .2, 1.25, '#ffffff', { ry: u * 2, fx: [16, 1, 1, .012, 0], sl: 1 }); } }
  g.off(); boxS(cx, cz, v ? W : L, v ? L : W, 0, T + .04); for (const e of L > 14 ? [-L / 6, L / 6] : [n % 2 ? 2.6 : -2.6]) v ? lamp(cx, cz + e, T) : lamp(cx + e, cz, T);
}
export function buildWorld(mais = []) {
  // relevo por pedaços
  const n = 20, s = CH / n;
  for (let ci = -24; ci < 16; ci++) for (let cj = -13; cj < 11; cj++) {
    if (ci < -4 && cj > 5 || cj < -10 && ci > 3 || ci < -15 && (cj < -7 || cj > 4)) continue; const mar = cj > 5 || cj < -8 && ci > 0 || ci < -4 && cj > 3; if (mar) { terrainChunk(ci * CH, cj * CH, 12, CH / 12); continue; } terrainChunk(ci * CH, cj * CH, n, s, 1); }

  // ruas e quarteirões
  RETOS.push([17.6, -2, 224.8, 134, .02, '#6b6e80'], [-8, 72, 244, 16, .02, '#62657a']); FUNIS.push([[[-130, 64], [-147.5, 64], [-160.4, 82.1]], [[-130, 80], [-142.6, 80], [-152.4, 88.4]], '#62657a']);
  chunk(0, 88).quad(-19, CITY + .05, 88, 258, 13, '#fff', { fx: [2] });
  avenida();
  const cols = [-69, -27, 15, 57, 99], rows = [-43, -1, 41];
  for (let x = -94; x < 122; x += 5) for (const z of [-64, -22, 20]) { if (cols.some(c => Math.abs(c - x) < 15)) chunk(x, z).quad(x, CITY + .05, z, 2, .2, '#f7f4ea'); }
  for (let z = -62; z < 62; z += 5) for (const x of [-90, -48, -6, 36, 78, 120]) if (rows.some(c => Math.abs(c - z) < 15)) chunk(x, z).quad(x, CITY + .05, z, .2, 2, '#f7f4ea');
  for (const x of [-48, -6, 36, 78]) for (const z of [-22, 20]) for (let k = -3; k <= 3; k++) { chunk(x, z).quad(x + k * 1.3, CITY + .05, z - 6.2, .7, 2.4, '#f7f4ea'); chunk(x, z).quad(x + k * 1.3, CITY + .05, z + 6.2, .7, 2.4, '#f7f4ea'); chunk(x, z).quad(x - 6.2, CITY + .05, z + k * 1.3, 2.4, .7, '#f7f4ea'); chunk(x, z).quad(x + 6.2, CITY + .05, z + k * 1.3, 2.4, .7, '#f7f4ea'); }
  for (const x of FAIXAS) for (let k = -3; k <= 3; k++) chunk(x, 72).quad(x + k * 1.2, CITY + .055, 72, .65, 15, '#f7f4ea');

  cols.forEach((cx, i) => rows.forEach((cz, j) => {
    BLOCOS.push([cx, cz]);
    const g = chunk(cx, cz), sp = (cx === 15 && cz !== 41) || (cz === -1 && (cx === -27 || cx === 57));
    bloco(g, cx, cz, cx === 15 && cz === -1 ? '#f0d9b8' : '#ddd8d2'); boxS(cx, cz, 32, 32, 0, PAV);
    for (const [a, b] of [[-14.8, -12.4], [14.8, -12.4], [14.8, 12.4], [-14.8, 12.4]]) lamp(cx + a, cz + b, PAV);
    if (sp) return;
    const sea = j === 2, t = Math.floor(R() * 3), B = (x, z, w, d, h, f) => roofs.push(building(cx + x, cz + z, w, d, h, pk(PAL), f));
    const hh = (a, b) => Math.round((a + R() * (b - a)) / 3.1) * 3.1, S = 0, N = Math.PI, L = -Math.PI / 2, Q = Math.PI / 2;
    if (t === 0) { B(-8, 8, 12, 11, hh(sea ? 15 : 6, sea ? 28 : 13), S); B(7.5, 8, 12, 11, hh(9, 19), S); B(-7.5, -8, 13, 11, hh(6, 10), N); B(8, -8, 11, 11, hh(12, 25), N); }
    else if (t === 1) { B(-8.5, 0, 11, 26, hh(9, 17), L); B(7, 8, 13, 10, hh(sea ? 18 : 7, sea ? 31 : 12), S); B(8, -8, 12, 11, hh(6, 13), Q); }
    else { B(0, 8, 27, 10, hh(6, 13), S); B(-8, -8, 11, 11, hh(9, 22), N); B(8, -8, 12, 11, hh(6, 10), N); }
    for (let k = 0; k < 4; k++) { const a = R() < .5; tree(cx + (a ? -13 + R() * 26 : pk([-15.2, 15.2])), cz + (a ? pk([-15.2, 15.2]) : -13 + R() * 26), .72); }
  }));
  praca(); casa(); galpao(); feira(); praia(); arcos(); corcovado(); urca(); morro(); lagoa(); floresta(); pedra(); ilha(); extras();

  mais.forEach(f => f()); pedrasDeDescanso(); nomeiaLojas();
  despeja();
  signMesh(); glowMesh(); halos(); water(); pageEdge();
  return root;
}

// perto de cada centro, as doze primeiras portas são doze lojas diferentes (a padaria é sempre a mais perto)
function nomeiaLojas() { const o = [0, 1, 6, 11, 8, 2, 4, 3, 10, 5, 9, 7]; for (const [x, z, f] of [[15, -1, l => l.x < 582 && l.x > -206 && l.z > -270], [808, 40, l => l.x > 582], [103, -331, l => l.x < 582 && l.x > -206 && l.z < -270], [-430, -446, l => l.x < -206 && l.z < -300], [-712, -60, l => l.x < -206 && l.z > -300]]) LOJAS.filter(f).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).forEach((l, i) => { l.s.t = o[i % 12]; }); for (const [id, n] of LETREIROS) { const q = MODA[id], l = LOJAS.reduce((a, b) => Math.hypot(b.x - q.x, b.z - q.z) < Math.hypot(a.x - q.x, a.z - q.z) ? b : a); l.moda = id; l.s.t = 1000 + SIGNS2.indexOf(n); q.x = l.x; q.z = l.z; } }
const pedacos = [];
// guarda a receita do que já está pronto e solta o rascunho; quem voltar ao mesmo pedaço ganha outro
export function despeja() { for (const [k, g] of chunks) { const m = fecha(g, H); parado(m); root.add(m); pedacos.push(m); chunks.delete(k); } }
// o cenário não anda: a conta de posição dele não precisa ser refeita a cada quadro
function parado(m) { m.matrixWorldAutoUpdate = false; m.matrixAutoUpdate = false; }
function alivia(g) { if (!g.boundingSphere) g.computeBoundingSphere(); g.computeBoundingBox(); for (const a of Object.values(g.attributes)) a.onUpload(larga); if (g.index) g.index.onUpload(larga); if (g.userData.linha) g.userData.linha.onUpload(larga); for (const L of g.userData.niveis || []) for (const a of L) a.onUpload(larga); }
const fila = [], LIMITE = [2.6e6, 1.9e6, 1.4e6, 1e6, .8e6]; let rx = 1e9, rz = 1e9, pressa = 0, antes_ = [], relevos = null;
const arruma = m => { const u = m.userData, D = u.D; const n = D > VISTA.d[2] ? 3 : D > VISTA.d[1] ? 2 : D > VISTA.d[0] ? 1 : 0; nivel(m, n); nivelFolha(m, D > 300 ? 3 : Math.max(n, D > 150 ? 2 : D > 70 ? 1 : 0)); if (u.line) u.line.visible = D < VISTA.tinta; };
// pedaço novo é montado e entra na placa de vídeo aos poucos, uns milésimos por quadro, do mais perto para o mais longe, para não dar tranco
export function mostraFila() {
  const ate = performance.now() + (pressa > 0 ? 11 : 4); pressa--; for (let i = 0; i < 2 && fila.length; i++) { const m = fila[0]; if (m.userData.rec && !m.userData.assado && !assa(m, ate)) return; fila.shift(); arruma(m); m.userData.foi = 1; m.visible = true; }
  for (const L of [antes_, relevos || []]) while (!fila.length && L.length && performance.now() < ate) { const m = L[0]; if (!m.userData.assado && !assa(m, ate)) return; L.shift(); } // sem nada na fila, o relevo do resto do mapa vai ficando pronto, do mais perto para o mais longe
}
// já vai montando o lugar para onde a câmera vai pular daqui a pouco
export function adianta(x, z, r = 230) { antes_ = pedacos.filter(m => m.userData.rec && !m.userData.assado && longeDe(m, x, z) < r).sort((a, b) => longeDe(a, x, z) - longeDe(b, x, z)); }
export const filaDbg = () => ({ n: fila.length, d: fila.length ? fila[0].userData.D : 999 });
const longeDe = (m, x, z) => { const b = m.geometry.boundingSphere; return Math.hypot(b.center.x - x, b.center.z - z) - b.radius; };
// passou do limite de memória? o que está mais longe volta a ser receita
function enxuga(x, z) { const L = LIMITE[G.nivelQ || 0] + VISTA.longe * 7000; if (conta.pontos < L) return; for (const m of pedacos.filter(m => m.userData.assado && !m.userData.rec.terra && !m.visible && !antes_.includes(m)).sort((a, b) => longeDe(b, x, z) - longeDe(a, x, z))) { if (conta.pontos < L * .85) break; desmancha(m); } }
export function recorta(x, z, fundo_, y = 0, ja = 0) { const perto_ = Math.abs(x - rx) + Math.abs(z - rz) < 90; if (!perto_) pressa = 70; rx = x; rz = z; fila.length = 0; // ja: até que distância tem que estar pronto agora
  for (const q of mares) { const d = Math.hypot(Math.max(0, Math.hypot(q.x - x, q.z - z) - 68), y), g = d > 160 && q.g ? q.g : q.f; q.m.geometry.index = g; } const la_ = SS(26, 92, y) * 100, lg = VISTA.longe; // debaixo d'água a vista é curta; de cima, o fundo do mar não aparece
  for (const m of pedacos) { const b = m.geometry.boundingSphere; const d = Math.hypot(b.center.x - x, b.center.z - z) - b.radius, alto = m.geometry.boundingBox.max.y; m.visible = x < -3300 ? b.center.x < -3300 && d < 340 : fundo_ ? d < 120 : alto > -.7 && d < (b.center.x < -206 && x > -206 ? (alto > 56 ? 460 : 230 + la_) + lg : (alto > 42 ? 460 : 300 + la_) + lg); if (!m.visible) continue; const c = m.geometry.boundingBox, D = Math.hypot(Math.max(c.min.x - x, 0, x - c.max.x), Math.max(0, y - alto), Math.max(c.min.z - z, 0, z - c.max.z)), u = m.userData; u.D = D; if (!u.foi) { if (D > (ja || (u.rec && u.rec.terra ? 130 : 95)) && (perto_ || u.rec && !u.assado)) { m.visible = false; fila.push(m); continue; } if (u.rec && !u.assado) assa(m, 1e99); u.foi = 1; } arruma(m); } const vez = m => m.userData.D - (m.userData.rec && m.userData.rec.terra ? 150 : 0); fila.sort((a, b) => vez(a) - vez(b)); if (!relevos) relevos = pedacos.filter(m => m.userData.rec && m.userData.rec.terra); if (relevos.length) relevos = relevos.filter(m => !m.userData.assado).sort((a, b) => longeDe(a, x, z) - longeDe(b, x, z)); enxuga(x, z); }
// barranco colado na estrada pede malha mais fina: senão o desenho corta por cima do chão e o pé afunda
function talude(x0, z0, n, s) { let c = x0 > -360 && x0 < -130 && z0 > 60 && z0 < 220 ? 9 : 0; /* o barranco da Niemiau é sempre fino */ for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * s, z = z0 + (j + .5) * s; if (via(x, z) < .02 && !tunK(x, z) && !(Math.abs(x - CORC.x) < 74 && Math.abs(z - CORC.z) < 74 && Math.abs(perto(TREM, x, z)[0]) < 8)) continue; const m = (H(x - s / 2, z - s / 2) + H(x + s / 2, z - s / 2) + H(x - s / 2, z + s / 2) + H(x + s / 2, z + s / 2)) / 4; if (Math.abs(m - H(x, z)) > .7) c++; } return c > 5 ? 2 : 1; }
// quanto de mata tem aqui: o verde escuro vira verde claro aos poucos, sem risca no chão
export function mata(X, Z) { const e = 26 * (noise(X * .045, Z * .045) - .5), x = X + e, z = Z + e; return SS(-394, -362, z) * Math.max(SS(-56, -78, x) * SS(-60, -84, antes(z)) * SS(-232, -208, x), SS(-178, -204, x) * Math.max(SS(-534, -506, x), SS(-212, -240, z)), SS(-1030, -1056, x) * SS(-1346, -1320, x) * SS(-44, -66, z)); }
// chão da encosta: areia no pé do barranco, pedra onde é íngreme, mato no resto
function corCosta(x, z, h, slope, c, a) {
  const [s] = encosta(x, z), d = Math.min(...DOIS.map(D => Math.hypot(x - D.x, z - D.z) - D.R)); if (s > 9.5 && z > 78 && h < 1.75 && h > -6) { c.set('#f8dda0'); if (h < 0) c.lerp(a.set('#7cc9c4'), clamp(-h * .3, 0, .8)); return 1; } if (h < 1.6 || s < 0 && d > 4 && slope < 1.4) return 0;
  if (slope > 1.02) c.set(slope > 1.9 ? '#a08b7a' : '#b7a28c').lerp(a.set('#8b7768'), .5 * noise(x * .13, z * .13)); else c.set('#7fcb62').lerp(a.set('#4fa656'), clamp(noise(x * .06, z * .06) * 1.2, 0, 1)); return 1;
}
// o Corcovado tem um paredão de pedra virado para a Lagoa; o resto é mata, com riscos de rocha
const pareCorc = (x, z, h) => { const a = Math.atan2(x - CORC.x, z - CORC.z), d = Math.abs(Math.atan2(Math.sin(a + .75), Math.cos(a + .75))); return noise(a * 5 + 20, h * .035) > lerp(.1, .74, SS(.45, 1.15, d)); };
// altura do desenho do chão (os triângulos que se veem), que numa pedra íngreme fica um pouco longe da conta exata de H
const relevo = new Map();
export function chaoVisto(x, z) {
  const c = relevo.get(Math.floor(x / CH) + '_' + Math.floor(z / CH)); if (!c) return H(x, z); const a = clamp((x - c.x) / c.s, 0, c.n - .001), b = clamp((z - c.z) / c.s, 0, c.n - .001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * (c.n + 1) + i, h10 = c.h[k + 1], h01 = c.h[k + c.n + 1];
  if (u + v <= 1) { const h = c.h[k]; return h + u * (h10 - h) + v * (h01 - h); } const h = c.h[k + c.n + 2]; return h + (1 - u) * (h01 - h) + (1 - v) * (h10 - h);
}
// o relevo também espera alguém chegar perto. Aqui só se sente a altura em alguns pontos, para saber de que longe ele aparece
function terrainChunk(x0, z0, n, s, talvez) {
  let y0 = 1e9, y1 = -1e9; for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) { const h = H(x0 + i * n * s / 5, z0 + j * n * s / 5); y0 = Math.min(y0, h); y1 = Math.max(y1, h); } const r = medidas({ n: 0, terra: 1 }, [x0, y0 - 2, z0, x0 + n * s, y1 + (y1 - y0 > 8 ? 6 : .6), z0 + n * s]);
  const m = encomenda(r, () => { if (!talvez) return relevoDe(x0, z0, n, s); const f = talude(x0, z0, n, s); return relevoDe(x0, z0, n * f, s / f, f > 1); }); parado(m); root.add(m); pedacos.push(m);
}
function relevoDe(x0, z0, n, s, fina) {
  const P = [], N = [], C = [], F = [], I = []; const c = new T.Color(), a = new T.Color();
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = x0 + i * s, z = z0 + j * s, q = antes(z), h = fina && (j % n === 0 && i % 2) ? (H(x - s, z) + H(x + s, z)) / 2 : fina && (i % n === 0 && j % 2) ? (H(x, z - s) + H(x, z + s)) / 2 : H(x, z), sob = x > -330 && x < -140 && z > -20 && z < 216 && alta(x, z)[0] > .999 ? .1 : 0 /* o chão fica um palmo abaixo do asfalto das ladeiras */, hx = H(x + 1, z) - h, hz = H(x, z + 1) - h, l = Math.hypot(hx, 1, hz), slope = Math.hypot(hx, hz);
    P.push(x, h - sob, z); N.push(-hx / l, 1 / l, -hz / l);
    const ds = z - (shoreZ(x) - 32), rl = Math.hypot((x + 142) / 40, (z + 8) / 32), isl = Math.hypot(x + 60, z - 178) < 30;
    let sand = 0; const ri = Math.hypot(x - ILHA.x, z - ILHA.z), rv = Math.hypot(x - VULCAO.x, z - VULCAO.z);
    if (x < -3300) corReino(x - REINO, z, h, slope, c, a);
    else if (h < -6) { c.set('#e6d3a2').lerp(a.set('#8d97b4'), SS(-12, -34, h)).lerp(a.set('#575c80'), SS(-34, -70, h)); if (slope > 1.1) c.multiplyScalar(.82); sand = 1; }
    else if (ri < 70) { if (rv < 25 && h > 7) c.set(slope > .9 ? '#7a5d50' : '#8f7060'); else if (h < 2.6) { c.set('#f6dfa4'); sand = 1; } else c.set('#64b653'); }
    else if (x > -350 && x < -98 && z > 60 && z < 300 && corCosta(x, z, h, slope, c, a)) sand = h < 1.75 ? 1 : 0;
    else if (x < -206) { const la = x < -560 && z < 96 && z > -8 || x < -1010 && z < 100; if (ds > (x < -560 ? 6 : 0) && h < 1.7 || h < .9) { c.set(la ? h < 0 ? '#8fae8a' : '#a8bf6a' : '#f8dda0'); sand = 1; if (h < 0 && !la) c.lerp(a.set('#7cc9c4'), clamp(-h * .3, 0, .8)); } else if (slope > 1.25 && (Math.hypot(x - GAVEA.x, z - GAVEA.z) < 66 || h > 34 && slope > 1.5 + 1.5 * noise(x * .05 + h * .02, z * .05))) c.set(slope > 2.2 ? '#a3907f' : '#b9a48e'); /* só a Pedra da Gávea é toda de pedra; nos outros a mata sobe até onde consegue */ else if (Math.hypot(x - MIRA.x, z - MIRA.z) < 32) c.set(slope > .7 ? '#b9a48e' : '#7fcb62'); else { c.set('#7fcb62').lerp(a.set('#58b05a'), mata(x, z)); if (x < -1016 && z > 78 && x > -1392) c.lerp(a.set('#ecd9a0'), SS(80, 150, z) * SS(-1016, -1050, x) * SS(-1392, -1366, x) * clamp(.35 + 1.3 * (noise(x * .06, z * .06) - .3), 0, 1)); } }
    else if (x > 582) { if (x < 756 && z > -30 && z < 132 || h < 0) { c.set('#f6e2b4'); sand = 1; } else if (slope > 1.3) c.set('#b3a08c'); else c.set(Math.hypot(x - 957, z + 140) < 66 ? '#54ab58' : '#7fcb62'); }
    else if (x > 198 && h < .9 && z < 30 && (q > -206 || x > 212 && z > -312)) { c.set('#eed9a6'); sand = 1; }
    else if ((ds > 0 && h < 1.7) || (isl && h < 3.1) || (rl < 1.08 && h < .9)) { c.set('#f8dda0'); sand = 1; if (h < 0) c.lerp(a.set('#7cc9c4'), clamp(-h * .3, 0, .8)); }
    else if (x < -126 && z < -84 && z > -126 && h < .9) { c.set(h < 0 ? '#8fae8a' : '#a8bf6a'); sand = 1; }
    else if (slope > 1.25 && (Math.hypot(x - 186, z - 92) < 27 || Math.hypot(x + 10, z + 230) < 62 && h > 22 && pareCorc(x, z, h) || Math.hypot(x + 188, z - 62) < 46)) c.set(slope > 2 ? '#a3907f' : '#b9a48e');
    else { c.set('#7fcb62').lerp(a.set('#58b05a'), mata(x, z)); if (Math.hypot(x - 150, z + 195) < 60) c.set('#b7cf74'); if (x > 60 && x < 100 && q < -118 && q > -204 && h > 1.6) c.set('#58ad58'); if (Math.hypot(x + 10, z + 230) < 64) c.set('#58ad58'); if (Math.hypot(x - 186, z - 92) < 26) c.set('#7fb36c'); }
    C.push(c.r, c.g, c.b); F.push(5, sand, 0, 0);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = j * (n + 1) + i; I.push(v, v + n + 1, v + 1, v + 1, v + n + 1, v + n + 2); } { const h = new Float32Array((n + 1) * (n + 1)); for (let i = 0; i < h.length; i++) h[i] = P[i * 3 + 1]; relevo.set(Math.round(x0 / CH) + '_' + Math.round(z0 / CH), { x: x0, z: z0, n, s, h }); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', miudo(N, 1)); g.setAttribute('color', corMiuda(C)); g.setAttribute('aFx', meia(F)); g.setIndex(I);
  return g;
}

// manto: pele lisa por cima de uma construção, com o mesmo desenho para os olhos e para os pés. f(x, z): altura
export function manto(x0, x1, z0, z1, f, nx, nz, c) {
  const P = [], N = [], C = [], F = [], I = [], k = new T.Color(c); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz), h = f(x, z), a = f(x + .5, z) - h, b = f(x, z + .5) - h, l = Math.hypot(a * 2, 1, b * 2); P.push(x, h, z); N.push(-a * 2 / l, 1 / l, -b * 2 / l); C.push(k.r, k.g, k.b); F.push(5, 0, 0, 0); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = j * (nx + 1) + i; I.push(v, v + nx + 1, v + 1, v + 1, v + nx + 1, v + nx + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', miudo(N, 1)); g.setAttribute('color', corMiuda(C)); g.setAttribute('aFx', meia(F)); g.setIndex(I); alivia(g); const m = inkMesh(g, WORLD, { line: false }); root.add(m); pedacos.push(m);
  let y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 3) { y0 = Math.min(y0, P[i]); y1 = Math.max(y1, P[i]); } return [y0, y1];
}

function praca() {
  const { x, z } = SPOT.praca, g = chunk(x, z), y = PAV;
  g.cyl(x, y + .3, z, 4.2, .6, '#fff6e2', { seg: 36 }); g.cyl(x, y + .56, z, 3.7, .12, '#59c4e6', { seg: 36 }); g.cyl(x, y + 1.3, z, .5, 2, '#fff6e2', { top: .6, seg: 16 }); g.cyl(x, y + 2.2, z, 1.5, .3, '#fff6e2', { seg: 26 });
  // gatinho de pedra da fonte
  g.sph(x, y + 2.8, z, .5, .55, .5, '#f6c6a5'); g.sph(x, y + 3.5, z + .1, .42, .38, .4, '#f6c6a5'); g.cone(x - .22, y + 3.9, z + .1, .15, .3, '#f6c6a5', { seg: 4 }); g.cone(x + .22, y + 3.9, z + .1, .15, .3, '#f6c6a5', { seg: 4 });
  cylS(x, z, 4.2, 0, y + .62); cylS(x, z, 1.4, 0, y + 2.3);
  for (let i = 0; i < 8; i++) { const a = i * .785 + .39, bx = x + Math.sin(a) * 9, bz = z + Math.cos(a) * 9; if (i % 2) { g.at(bx, y, bz, a + Math.PI); g.box(0, .5, 0, 2.2, .12, .6, '#d98b4a'); g.box(0, 1, -.3, 2.2, .5, .1, '#d98b4a'); g.box(-.8, .25, 0, .12, .5, .5, '#3b4457'); g.box(.8, .25, 0, .12, .5, .5, '#3b4457'); g.off(); boxS(bx, bz, 2.2, .7, y, y + .55, { ry: a + Math.PI }); } else { g.cyl(bx, y + .3, bz, 1.3, .6, '#f28f79', { seg: 22 }); for (let k = 0; k < 7; k++) g.sph(bx + Math.sin(k) * .7, y + .8, bz + Math.cos(k) * .7, .3, .3, .3, k % 2 ? '#ff6f9f' : '#ffd447', { seg: 6 }); g.sph(bx, y + .75, bz, 1, .4, 1, '#56b65a', { seg: 8 }); cylS(bx, bz, 1.3, y, y + .7); } }
  for (const [a, b] of [[-12, -12], [12, 12], [-12, 12]]) tree(x + a, z + b, 1.15);
}
function casa() {
  const { x, z } = SPOT.casa, g = chunk(x, z), y = PAV; // a fachada com cara de gato fica em casa.js, porque muda com o estilo
  doors.push({ x, z: z + 6 });
  ESPECIAIS.casa = vao(x, z + 4.5, 0, y, 14, 9, 6.9, 0, 3.4, 2.9, 2.7);
  // quintal dos gatinhos
  for (let i = -7; i <= 7; i++) if (Math.abs(i) > 1) { g.box(x + i, y + .55, z + 11, .22, 1.1, .1, '#fffaf0'); } for (const s of [-1, 1]) boxS(x + s * 4.55, z + 11, 5.2, .2, y, y + 1.1, { vaza: 1 }); g.box(x - 4.5, y + .7, z + 11, 5.6, .1, .06, '#fffaf0'); g.box(x + 4.5, y + .7, z + 11, 5.6, .1, .06, '#fffaf0');
  g.cyl(x - 5, y + 1.5, z + 7.6, .35, 3, '#d9b98a'); g.cyl(x - 5, y + 3, z + 7.6, 1.1, .2, '#8f6ad0'); g.cyl(x - 5, y + 1.4, z + 7.6, .8, .18, '#f0a31c'); cylS(x - 5, z + 7.6, 1.1, y + 2.8, y + 3.1); cylS(x - 5, z + 7.6, .8, y, y + 1.5);
  // lojinha
  const l = SPOT.loja; g.at(l.x, y, l.z - 2, Math.PI); parede(g, 9, 6, 4.2, 2.2, 1.9, 2.6, 2.1, '#8fd8cf', undefined, '#6ec4bc'); salinha(g, 2.2, 1.9, 2.6, 2.1, { f: '#d94f93', c: ['#ffd9ea', '#e0a0c0', '#b06bea'], n: 4 }); g.off(); g.bot(l.x, y + 4.2, l.z + 1, 9.6, .4, 6.6, '#fff6e2'); g.box(l.x, y + 3.1, l.z - 2.9, 8.4, .12, 2, '#e8433f', { rx: -.32, fx: [7, 7] }); g.box(l.x + 2, y + 1.5, l.z - 2.05, 3.8, 2, .14, '#ffe9a8', { fx: [4] });
  ESPECIAIS.lili = vao(l.x, l.z - 2, Math.PI, y, 9, 6, 4.6, 2.2, 1.9, 2.6, 2.1); boxS(l.x, l.z - 2.9, 8.4, 2, y + 2.7, y + 3.1, { bounce: 17 });
  signs.push({ x: l.x, y: y + 4.15, z: l.z - 2.2, ry: Math.PI, w: 6, t: 12 }, { x, y: y + 6.05, z: z + 4.62, ry: 0, w: 7, t: 13 });
  tree(-39, 11, 1); tree(-39, -13, 1.1); tree(-15, -13, 1);
}
function galpao() {
  const { x, z } = SPOT.galpao, g = chunk(x, z), y = PAV;  // galpão de tijolinho com guarda-sóis verdes
  g.at(x, y, z + 4.5); parede(g, 27, 11, 7.2, 0, 5.2, 3.9, 2.8, '#e2a070', [3, 1, 1, 0]); salinha(g, 0, 5.2, 3.9, 2.8, { nu: 1, c: ['#d9f3ff', '#9fd4ea', '#49a9d9'], arte: () => { g.box(0, .55, -2.3, 4.2, 1.1, .8, '#ffffff', { fx: [13] }); g.box(0, 1.12, -2.3, 4.3, .08, .86, '#49c6e5', LZ); for (let i = 0; i < 5; i++) { const a = -1.6 + i * .8, k = AWN[i]; g.box(a, 2.3, -2.66, .44, .8, .12, k, LZ); g.sph(a, 2.7, -2.66, .22, .2, .07, k, { seg: 10, ...LZ }); g.box(a, 1.75, -2.66, .1, .4, .08, '#f3d9a4', LZ); } } }); g.off(); ESPECIAIS.galpao = vao(x, z + 4.5, 0, y, 27, 11, 7.6, 0, 5.2, 3.9, 2.8);
  for (let i = 0; i < 4; i++) { g.box(x - 10 + i * 6.7, y + 7.9, z - 1, 5.6, 1.6, 11.2, '#9a5b41', { rz: .24 }); }
  for (const s of [-1, 1]) g.box(x + s * 2.9, y + 2.2, z + 4.6, .6, 4.4, .34, '#a8502e'); g.box(x, y + 4.2, z + 4.6, 6.4, .6, .34, '#a8502e'); g.box(x, y + .03, z + 5.6, 4.2, .05, 1.4, '#49c6e5'); for (let i = 0; i < 3; i++) g.sph(x - 1.8 + i * 1.8, y + 3.6, z + 4.95, .3, .18, .3, '#ffd873', { fx: [4] });
  for (const s of [-9, 9]) { g.box(x + s, y + 3.6, z + 4.56, 4.4, 2.6, .16, '#8fc7dd', { win: [1, 1.1, 1.3, 5] }); }
  signs.push({ x, y: y + 5.6, z: z + 4.8, ry: 0, w: 8, t: 14 });
  for (const [a, b] of [[-9, 12], [-1, 14], [8, 12], [-5, 20], [5, 20]]) { umbrella(x + a, z + b, '#2ca45f', y, 2.3); g.cyl(x + a, y + .85, z + b, .9, .08, '#5b606e', { seg: 12 }); cylS(x + a, z + b, .8, y, y + .9); chair(g, x + a - 1.4, z + b, y, Math.PI / 2); chair(g, x + a + 1.4, z + b, y, -Math.PI / 2); }
  for (let i = 0; i < 6; i++) { g.box(x - 13.5, y + .9, z + 8 + i * 2.4, .1, .1, 2.4, '#e23a3a'); g.cyl(x - 13.5, y + .45, z + 7 + i * 2.4, .06, .9, '#e23a3a', { seg: 5 }); }
  // carrinho de picolé
  g.at(x + 12, y, z + 9, -.5); g.box(0, .9, 0, 1.8, 1, 1.1, '#5cc6e8'); g.box(0, 1.45, 0, 1.9, .12, 1.2, '#fff'); g.cyl(-.6, .35, .55, .35, .12, '#333', { rx: Math.PI / 2 }); g.cyl(.6, .35, .55, .35, .12, '#333', { rx: Math.PI / 2 }); g.cyl(0, 2.2, 0, .05, 1.6, '#eee'); g.cone(0, 3.1, 0, 1.4, .6, '#ff7bb0', { fx: [7, 5] }); g.off(); cylS(x + 12, z + 9, 1.1, y, y + 1.5);
}
function feira() {
  const { x, z } = SPOT.feira, g = chunk(x, z), y = PAV;
  const cs = ['#e8433f', '#f0a31c', '#2f8f5b', '#2d7fc4', '#d94f93', '#7a55c7']; const fr = [['#ff9d2e', '#ffc04a'], ['#e5383b', '#ff6b6b'], ['#7bc043', '#b7e06a'], ['#8e4ec6', '#c58af0'], ['#ffd93d', '#fff08a'], ['#ff7a5c', '#ffb199']];
  for (let i = 0; i < 6; i++) { const a = x - 9 + (i % 3) * 9, b = z + (i < 3 ? -6 : 6); g.bot(a, y, b, 4.4, 1, 2, '#c98f58'); g.box(a, y + 2.9, b, 5.2, .14, 3.4, cs[i], { fx: [7, 6], rx: i < 3 ? .14 : -.14 }); for (const [p, q] of [[-2.2, -1.2], [2.2, -1.2], [2.2, 1.2], [-2.2, 1.2]]) g.cyl(a + p, y + 1.45, b + q, .06, 2.9, '#f7f0e0', { seg: 5 }); for (let k = 0; k < 12; k++) g.sph(a - 1.8 + (k % 6) * .72, y + 1.2, b - .5 + Math.floor(k / 6) * .9, .3, .3, .3, fr[i][k % 2], { seg: 6 }); boxS(a, b, 4.4, 2, y, y + 1.1); boxS(a, b, 5.2, 3.2, y + 2.6, y + 3, { bounce: 17 }); }
  for (let i = 0; i < 10; i++) { const a = x - 13 + i * 2.9; g.bar([a, y + 5 - Math.sin(i / 10 * 3.14) * .9, z], [a + 2.9, y + 5 - Math.sin((i + 1) / 10 * 3.14) * .9, z], .03, '#fff'); g.cone(a + 1.4, y + 4.4 - Math.sin((i + .5) / 10 * 3.14) * .9, z, .34, .6, cs[i % 6], { rx: Math.PI, seg: 3 }); }
  g.cyl(x - 13, y + 2.5, z, .1, 5, '#ddd'); g.cyl(x + 16, y + 2.5, z, .1, 5, '#ddd');
  tree(x - 13, z - 13, .9); tree(x + 13, z - 13, .9);
}
function praia() {
  for (let x = -136; x <= 104; x += 16) { palm(x, 93.2, 6.5 + R() * 2, CITY); lamp(x + 8, 81.8, CITY); }
  for (const [a, b] of CANTEIROS) for (let i = 0, n = b - a > 20 ? 3 : 1; i < n; i++) palm(lerp(a, b, (i + .5) / n), CEN, 5.6, CITY + .2);
  const cs = ['#ff5d5d', '#ffb327', '#2fb3c9', '#ff7bb0', '#7a6bea', '#3fbf6f'];
  for (let i = 0; i < 34; i++) { const x = -134 + i * 7.1 + R() * 3, z = 100 + R() * 15; if (Math.abs(x + 62) < 17 || Math.abs(x - 44) < 5 ) continue; if (naQuadra(x, z, 2.2)) { R(); continue; } umbrella(x, z, cs[i % 6]); objeto('cadeira', x + 1.7, z + .8, H(x + 1.7, z + .8), R() * 6, cs[(i + 2) % 6]); }
  for (const x of [-105, -28, 22, 82]) { const g = chunk(x, 90), y = CITY; quiosque(x, 91); g.cyl(x, y + 1, 91, 1.9, 2, '#ffd28a', { seg: 12 }); g.cyl(x, y + 1.15, 91, 2.2, .16, '#a8683c', { seg: 12 }); g.cone(x, y + 3.6, 91, 3.2, 1.7, '#c99a4e', { seg: 10 }); g.cone(x, y + 4.4, 91, 2.1, 1.2, '#ddb163', { seg: 10 }); for (let i = 0; i < 5; i++) g.sph(x - 1 + i * .5, y + 1.42, 92.6, .22, .24, .22, '#4caf50', { seg: 6 }); cylS(x, 91, 2, 0, y + 1.3); cylS(x, 91, 2.8, y + 2.8, y + 4.2, { bounce: 18 }); for (let i = 0; i < 3; i++) g.cyl(x + Math.sin(i * 2.1) * 1.8, y + 2, 91 + Math.cos(i * 2.1) * 1.8, .08, 2.4, '#a8683c', { seg: 5 }); }
  // campinho
  { const { x, z } = SPOT.campo; for (const s of [-1, 1]) { const g = chunk(x + s * 13, z), y = H(x, z), gx = x + s * 13; g.cyl(gx, y + 1.3, z - 2.6, .1, 2.6, '#fff'); g.cyl(gx, y + 1.3, z + 2.6, .1, 2.6, '#fff'); g.bar([gx, y + 2.6, z - 2.6], [gx, y + 2.6, z + 2.6], .1, '#fff'); for (let i = 0; i < 6; i++) { g.bar([gx, y + 2.6, z - 2.6 + i * 1.04], [gx + s * 1.3, y, z - 2.6 + i * 1.04], .025, '#fff'); } for (let i = 1; i < 4; i++) g.bar([gx + s * 1.3 * (1 - i / 4), y + 2.6 * i / 4, z - 2.6], [gx + s * 1.3 * (1 - i / 4), y + 2.6 * i / 4, z + 2.6], .025, '#fff'); boxS(gx + s * 1.1, z, .5, 5.2, y, y + 1.4); } }
  // posto e castelo de areia
  { const g = chunk(-5, 104), y = H(-5, 104); g.bot(-5, y, 104, 3.4, 3, 3, '#fff6e2'); g.bot(-5, y + 3, 104, 4.2, .3, 3.8, '#ff6b4a'); g.bot(-5, y + 3.3, 104, 2.4, 1.8, 2, '#fff6e2', { win: [1, 1.2, 1.8, 3] }); g.bot(-5, y + 5.1, 104, 3.2, .3, 2.8, '#ff6b4a'); boxS(-5, 104, 3.4, 3, y, y + 3.3); boxS(-5, 104, 2.4, 2, y, y + 5.4); }
  { const x = 66, z = 118, g = chunk(x, z), y = H(x, z); for (const [a, b, h] of [[0, 0, 1.6], [-1, -.8, 1], [1, -.8, 1], [-1, .8, 1], [1, .8, 1]]) { g.cyl(x + a, y + h / 2, z + b, .5, h, '#f0cd84', { seg: 8 }); g.cone(x + a, y + h + .3, z + b, .55, .6, '#e6bd6c', { seg: 8 }); } g.bar([x, y + 2.1, z], [x, y + 2.9, z], .03, '#555'); g.box(x + .3, y + 2.7, z, .6, .35, .04, '#ff5d5d'); cylS(x, z, 1.5, y - 1, y + .8); }
  // píer com trampolim
  { const g = chunk(44, 134); for (let i = 0; i < 26; i++) g.box(44, 1.35, 114 + i * 1.8, 4, .22, 1.6, i % 2 ? '#c98f58' : '#b67c48'); for (let i = 0; i < 6; i++) for (const s of [-1.8, 1.8]) g.cyl(44 + s, 0, 116 + i * 8.6, .2, 4, '#8a5a3a', { seg: 6 }); boxS(44, 136.5, 4, 47, 0, 1.46); g.box(44, 1.9, 161.5, 1.6, .2, 5, '#ffd447'); boxS(44, 161.5, 1.6, 5, 1.2, 2.0, { bounce: 17 }); }
  // barquinhos
  for (const [x, z, c] of [[63, 149, '#ff6b4a'], [92, 140, '#3f8fd6'], [-110, 146, '#ffd447'], [130, 120, '#ef6fa6']]) { const g = chunk(x, z); g.at(x, 0, z, x); g.sph(0, .2, 0, 1.3, .8, 3, c, { seg: 10 }); g.box(0, .75, 0, 1.7, .12, 3.6, '#fff6e2'); g.cyl(0, 2.6, 0, .08, 4, '#a8683c', { seg: 5 }); g.geom('vela', () => new T.ConeGeometry(1, 1, 3), .05, 2.9, .9, 1, '#fff', {}); g.off(); cylS(x, z, 1.6, -1, .85); }
}
const CURVA = Array.from({ length: 11 }, (_, i) => { const t = i / 10, u = 1 - t, p = (a, b, c) => u * u * a + 2 * u * t * b + t * t * c; return [p(74, 83.9, 97), p(13.3, 13.3, 13.9), p(-156, -156, -164.4)]; });
export const TRAM = [[-92, CITY, -156], [-74, CITY + .3, -156], [-46, 13.3, -156], ...CURVA, [104.5, 14.2, -169.2], [112, 14.8, -174], [116, 17, -178]];
function arcos() {
  const mk = () => { const s = new T.Shape(); s.moveTo(-4, 0); s.lineTo(4, 0); s.lineTo(4, 12); s.lineTo(-4, 12); const hole = (w, y0, y1) => { const h = new T.Path(); h.moveTo(-w, y0); h.lineTo(-w, y1); h.absarc(0, y1, w, Math.PI, 0, true); h.lineTo(w, y0); h.lineTo(-w, y0); return h; }; s.holes.push(hole(2.8, .02, 2.6), hole(2.4, 6.6, 8.2)); return new T.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 6 }); };
  for (let x = -42; x < 78; x += 8) { chunk(x, -156).geom('arco', mk, x, CITY - .1, -157.5, 1, '#fffaf0'); boxS(x - 4, -156, 2.4, 3, 0, 12); }
  chunk(73, -156).bot(73.3, CITY - .1, -156, 1.3, 12, 3, '#fffaf0'); boxS(73, -156, 1.9, 3, 0, 12); // a avenida passa pelo vão grande
  for (let x = -42; x <= 70; x += 8) { const g = chunk(x, -156); g.box(x, 12.9, -156, 8.1, .5, 4, '#f2e4cc'); g.box(x, 13.25, -157.9, 8.1, .5, .2, '#e8d5b5'); g.box(x, 13.25, -154.1, 8.1, .5, .2, '#e8d5b5'); g.box(x, 13.2, -156.6, 8.1, .08, .12, '#666'); g.box(x, 13.2, -155.4, 8.1, .08, .12, '#666'); }
  boxS(14, -156, 120, 4, 11.4, 13.15);
  // rampa
  for (let i = 0; i < 14; i++) { const t = (i + .5) / 14, x = lerp(-74, -46, t), y = lerp(CITY + .2, 13.1, t); const g = chunk(x, -156); g.bot(x, 0, -156, 2.05, y, 3.6, '#fff3df'); boxS(x, -156, 2.05, 3.6, 0, y); }
  // trecho até o morro
  { const P = TRAM.slice(3).map(([a, b, c]) => [a, b - .15, c]), n = P.length, g = chunk(90, -164), rt = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]]; P.push([117.2, 17.7, -179.2]);
    g.fita(P, rt(-2, 2, -.5, 0), '#f2e4cc'); for (const s of [-1, 1]) { g.fita(P, rt(s * 1.9 - .1, s * 1.9 + .1, -.1, .6), '#e8d5b5'); g.fita(P, rt(s * .6 - .06, s * .6 + .06, 0, .09), '#666'); }
    for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], r = Math.atan2(b[0] - a[0], b[2] - a[2]), L = Math.hypot(b[0] - a[0], b[2] - a[2]), mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, sn = Math.sin(r), cs = Math.cos(r); boxS(mx, mz, 4, L + .3, Math.min(a[1], b[1]) - .6, Math.max(a[1], b[1]), { ry: r, tp: (x, z) => lerp(a[1], b[1], clamp(((x - a[0]) * sn + (z - a[2]) * cs) / L, 0, 1)) }); for (const s of [-1, 1]) caixaS(mx, mz, r, s * 1.9, 0, .2, L, a[1], Math.max(a[1], b[1]) + .75, { vaza: 1 });
      if (i === 7 || i > 9 && i < n - 1) { const y = H(a[0], a[2]); if (a[1] - y > 1.5) { g.bot(a[0], y - 1, a[2], 1.6, a[1] - y + .6, 1.6, '#fffaf0', { ry: r }); g.box(a[0], a[1] - .8, a[2], 3, .7, 1.9, '#f2e4cc', { ry: r }); boxS(a[0], a[2], 1.6, 1.6, y - 1, a[1] - .4, { ry: r }); } } } }
  { const g = chunk(-86, -160); g.box(-86, CITY + .15, -159.5, 9, .3, 2.6, '#f0a31c'); g.box(-86, 4.6, -159.5, 9.4, .2, 3.4, '#e8433f', { fx: [7, 8] }); for (const s of [-4, 4]) g.cyl(-86 + s, 2.8, -160.3, .1, 3.4, '#fff'); boxS(-86, -159.5, 9, 2.6, 0, CITY + .3); boxS(-86, -159.5, 9.4, 3.4, 4.4, 4.75, { bounce: 17 }); for (const s of [-4, 4]) cylS(-86 + s, -160.3, .16, 0, 4.4); signs.push({ x: -86, y: 5.3, z: -158.2, ry: 0, w: 5, t: 15 }); }
}
export let TRAIN = [];
function corcovado() {
  const { x, z } = SPOT.corcovado, y = H(x, z), g = chunk(x, z);
  g.cyl(x, y + .4, z, 7.5, 1.4, '#f3e8d4', { seg: 20 }); cylS(x, z, 7.5, 0, y + 1.1); g.cyl(x, y + 2, z, 2.6, 2.4, '#fff6e6', { seg: 10, top: .85 }); cylS(x, z, 2.4, y, y + 3.1);
  { const N = 26, da = 6.2832 / N, A0 = .75, yp = y + 1.1, P = a => [x + Math.sin(a) * 7.15, z + Math.cos(a) * 7.15]; // grade de verdade, com um portão e a escadinha
    for (let i = 0; i < N; i++) { const a = A0 + (i + .5) * da, b = a + da, [px, pz] = P(a), [qx, qz] = P(b), gate = i === 0 || i === N - 1; g.cyl(px, yp + .55, pz, gate ? .11 : .07, 1.1, '#d6c5a4', { seg: 6 }); if (gate) g.sph(px, yp + 1.22, pz, .17, .17, .17, '#ffc83d', { seg: 9 }); if (i === N - 1) continue; for (const [h, r] of [[1.05, .085], [.58, .05]]) g.bar([px, yp + h, pz], [qx, yp + h, qz], r, '#d6c5a4', { seg: 6 }); boxS((px + qx) / 2, (pz + qz) / 2, Math.hypot(qx - px, qz - pz) + .1, .2, yp - .2, yp + 1.15, { ry: a + da / 2, vaza: 1 }); }
    g.at(x, 0, z, A0); for (let i = 0; i < 6; i++) { g.bot(0, y - 2, 7.7 + i * .5, 2, 2.76 - i * .35, .52, i % 2 ? '#f3e8d4' : '#eadfc8'); caixaS(x, z, A0, 0, 7.7 + i * .5, 2, .52, y - 3, y + .76 - i * .35); } g.off(); }
  // Gatão: gato gigante de braços abertos, olhando a cidade (+z)
  const c = '#fdf7ea', d = '#eadfc8', b = y + 3.2; g.at(x, b, z);
  g.sph(0, 3.3, 0, 2.3, 3.6, 1.9, c, { seg: 16 }); g.sph(0, 3, .6, 1.6, 2.6, 1.5, '#fff', { seg: 12 }); g.sph(-1.3, .5, .9, 1, .8, 1.5, c); g.sph(1.3, .5, .9, 1, .8, 1.5, c);
  g.sph(0, 8.2, .2, 2.2, 1.9, 1.9, c, { seg: 16 }); for (const s of [-1, 1]) { g.cone(s * 1.35, 10.2, .1, .8, 1.7, c, { seg: 5, rz: -s * .25 }); g.cone(s * 1.35, 10.1, .45, .45, 1.1, '#f6b7c4', { seg: 5, rz: -s * .25 }); g.bar([s * 1.4, 5.6, 0], [s * 7, 6.1, .2], .75, c, { seg: 9 }); g.sph(s * 7.2, 6.1, .2, 1, .95, .95, c); g.sph(s * .85, 8.5, 1.9, .34, .5, .2, '#3a3142'); g.sph(s * .75, 8.68, 2.05, .12, .14, .08, '#fff'); for (let k = -1; k <= 1; k += 1) g.box(s * 1.9, 7.8 + k * .35, 1.5, 1.7, .08, .08, d, { rz: s * k * .2, ry: s * .4 }); }
  g.sph(0, 7.9, 2.15, .3, .2, .2, '#ef8fa0'); g.tor(0, 7.6, 2.0, .35, .05, '#3a3142', { rz: Math.PI, arc: Math.PI, seg: 8 }); g.tor(0, 6.5, .3, 1.5, .16, '#e8433f', { rx: Math.PI / 2 }); g.sph(0, 6.1, 1.8, .4, .4, .4, '#ffc83d'); g.off();
  cylS(x, z, 2.1, b, b + 7); cylS(x, z, 2, b + 6, b + 10); boxS(x, z, 15, 1.4, b + 5, b + 6.9);
  // trenzinho
  const a = [SPOT.estacao.x, SPOT.estacao.z], e = [x - 6, z + 9], NT = TREM.n; TREM.P.forEach(([px, pz], i) => TRAIN.push([px, TREM.Y[i] + .25, pz])); for (let i = 0; i < NT; i++) { const p = TREM.P[i], q = TREM.P[i + 1]; chunk(...p).fita([[p[0], TREM.Y[i], p[1]], [q[0], TREM.Y[i + 1], q[1]]], [[-1.7, -2.6], [1.7, -2.6], [1.35, .06], [-1.35, .06]], '#b7a58e'); }
  const LT = TRAIN.map((p, i) => { const q = TRAIN[Math.min(NT, i + 1)], o = TRAIN[Math.max(0, i - 1)], dx = q[0] - o[0], dz = q[2] - o[2], l = Math.hypot(dx, dz); return [dz / l, -dx / l]; }); // para que lado fica o ombro do trilho
  for (let i = 0; i < NT; i++) { const p = TRAIN[i], q = TRAIN[i + 1], u = LT[i], v = LT[i + 1], h = chunk(p[0], p[2]); for (const s of [-.62, .62]) h.bar([p[0] + u[0] * s, p[1], p[2] + u[1] * s], [q[0] + v[0] * s, q[1], q[2] + v[1] * s], .07, '#6a5a55', { seg: 4 }); for (let k = 0; k < 2; k++) { const t = k / 2, X_ = lerp(p[0], q[0], t), Y_ = lerp(p[1], q[1], t) - .08, Z_ = lerp(p[2], q[2], t), a_ = lerp(u[0], v[0], t), b_ = lerp(u[1], v[1], t); h.bar([X_ - a_, Y_, Z_ - b_], [X_ + a_, Y_, Z_ + b_], .09, '#a8683c', { seg: 4 }); } }
  { const [sx, sz] = a, h = chunk(sx, sz), sy = H(sx, sz); h.box(sx - 5, sy + .2, sz + 2, 7, .4, 4, '#f0a31c'); h.box(sx - 5, sy + 4, sz + 2, 7.6, .25, 4.8, '#2f8f5b', { fx: [7, 8] }); for (const s of [-3, 3]) for (const q of [-1.7, 1.7]) h.cyl(sx - 5 + s, sy + 2, sz + 2 + q, .1, 3.8, '#fff'); signs.push({ x: sx - 5, y: sy + 4.7, z: sz + 4.4, ry: 0, w: 5.4, t: 16 }); boxS(sx - 5, sz + 2, 7, 4, 0, sy + .4); boxS(sx - 5, sz + 2, 7.6, 4.8, sy + 3.8, sy + 4.15, { bounce: 17 }); }
  for (let i = 0; i < 46; i++) { const an = R() * 6.28, r = 18 + R() * 42, tx = x + Math.sin(an) * r, tz = z + Math.cos(an) * r; if (tz > -170 || tz < -274) continue; const dl = Math.abs((e[1] - a[1]) * tx - (e[0] - a[0]) * tz + e[0] * a[1] - e[1] * a[0]) / Math.hypot(e[1] - a[1], e[0] - a[0]); if (dl > 4) { let k = r; const P_ = () => [x + Math.sin(an) * k, z + Math.cos(an) * k]; while (k < 66 && Math.abs(perto(TREM, ...P_())[0]) < 4.4) k += 1.2; tree(...P_(), .9 + R() * .5); } } /* árvore no caminho do trem vai um pouco para fora */
}
export const CABLE = [], CMID = [], BONDINHO = { x: 137.6, z: -5 }; // BONDINHO: a estação de baixo, na pracinha do Aterro; o cabo passa por cima da avenida
function urca() {
  const st = (x, z, y, c) => { const g = chunk(x, z); g.bot(x, y - .6, z, 6, 1, 6, '#e8dcc4'); g.box(x, y + 4.4, z, 6.4, .3, 6.4, c); for (const a of [-2.6, 2.6]) for (const b of [-2.6, 2.6]) g.cyl(x + a, y + 2.2, z + b, .16, 4.4, '#fff', { seg: 6 }); boxS(x, z, 6, 6, 0, y + .4); boxS(x, z, 6.4, 6.4, y + 4.2, y + 4.6); CABLE.push([x, y + .5, z]); };
  const { x: bx, z: bz } = BONDINHO; st(bx, bz, CITY + .5, '#ffc83d'); st(150, 50, H(150, 50) + .3, '#ff7a5c'); st(186, 92, H(186, 92) + .3, '#5cc6e8');
  signs.push({ x: bx, y: 6.8, z: bz + 3.3, ry: 0, w: 5, t: 17 }, { x: bx - 3.3, y: 6.8, z: bz, ry: -Math.PI / 2, w: 5, t: 17 }); for (const [a, b, w, d] of [[bx, bz + 3.5, 3.4, 1], [bx - 3.5, bz, 1, 3.4]]) { chunk(a, b).bot(a, CITY - .1, b, w, .58, d, '#f3e8d4'); boxS(a, b, w, d, 0, CITY + .48); }
  // o cabo passa por uma torre no meio para não encostar no morro
  [.8, .86].forEach((t, i) => { const a = CABLE[i], b = CABLE[i + 1], m = [lerp(a[0], b[0], t), b[1] + .6, lerp(a[2], b[2], t)], gy = H(m[0], m[2]), livre = (p, q) => { for (let k = .04; k < .97; k += .03) { const X_ = lerp(p[0], q[0], k), Z_ = lerp(p[2], q[2], k); if (Math.hypot(X_ - b[0], Z_ - b[2]) > 4 && Math.hypot(X_ - a[0], Z_ - a[2]) > 4 && lerp(p[1], q[1], k) - .4 < H(X_, Z_) + 1.6) return 0; } return 1; }; while (m[1] < b[1] + 12 && !(livre(a, m) && livre(m, b))) m[1] += .5; const y = m[1]; CMID.push(m); for (const [u, v] of [[a, m], [m, b]]) chunk(u[0], u[2]).bar([u[0], u[1] + 3.4, u[2]], [v[0], v[1] + 3.4, v[2]], .07, '#2e3140', { seg: 4 }); const g = chunk(m[0], m[2]), nx = (b[2] - a[2]), nz = -(b[0] - a[0]), l = Math.hypot(nx, nz); for (const s of [-1, 1]) g.bar([m[0] + nx / l * s * 3, gy - 1, m[2] + nz / l * s * 3], [m[0] + nx / l * s * 1.9, y + 4, m[2] + nz / l * s * 1.9], .22, '#e8433f', { seg: 6 }); g.bar([m[0] + nx / l * 2.1, y + 3.9, m[2] + nz / l * 2.1], [m[0] - nx / l * 2.1, y + 3.9, m[2] - nz / l * 2.1], .2, '#e8433f', { seg: 6 }); });
  for (let i = 0; i < 12; i++) { const a = R() * 6.28, r = 12 + R() * 14; tree(150 + Math.sin(a) * r, 50 + Math.cos(a) * r, .9); }
}
function morro() {
  const { x, z } = SPOT.morro; const cs = ['#ff7a5c', '#ffb327', '#4cc3c9', '#ff7bb0', '#8f7bea', '#7bcf6a', '#ffe06a', '#5aa9ee', '#f59fd0', '#ff9d5c'];
  const ok = []; for (let ring = 0; ring < 5; ring++) { const r = 19 + ring * 8, m = Math.floor(r * 6.28 / 8.2); for (let i = 0; i < m; i++) { const a = i / m * 6.283 + ring * .4, hx = x + Math.sin(a) * r + (R() - .5) * 2, hz = z + Math.cos(a) * r + (R() - .5) * 2; if (hx > 202 || hz < -272 || R() < .18) continue; let da = Math.atan2(Math.sin(a - 3.5), Math.cos(a - 3.5)); if (Math.abs(da) < 3.6 / r * 1.1) continue; if (Math.abs(Math.atan2(Math.sin(a + 1.12), Math.cos(a + 1.12))) < .2 && ring > 1) continue; if (hx < 113 && hz < -182) continue; ok.push([hx, hz, a]); } }
  for (const [hx, hz, a] of ok) { const g = chunk(hx, hz), y = H(hx, hz), w = 4.4 + R() * 1.6, d = 4 + R() * 1.4, h = pk([3.1, 3.1, 6.2, 6.2]), c = pk(cs); g.at(hx, y - 2, hz, a); g.bot(0, 0, 0, w, h + 2, d, c); g.box(-.9, 3.6, d / 2, 1, 1.1, .12, '#bfe9f5', { fx: [4] }); g.box(1.1, 3.1, d / 2, .95, 2, .12, pk(cs)); if (h > 4) { g.box(-1, 6.7, d / 2, 1, 1.1, .12, '#bfe9f5', { fx: [4] }); g.box(1, 6.7, d / 2, 1, 1.1, .12, '#bfe9f5', { fx: [4] }); } g.bot(0, h + 2, 0, w + .5, .25, d + .5, '#d9825b'); if (R() < .5) { g.cyl(w * .25, h + 2.9, -d * .2, .6, 1.2, '#4d8fd1', { seg: 8 }); caixaS(hx, hz, a, w * .25, -d * .2, 1.1, 1.1, y + h, y + h + 1.5); } g.off(); boxS(hx, hz, w, d, y - 3, y + h + .25, { ry: a, roof: 1 }); if (R() < .3) roofs.push({ x: hx, z: hz, y: y + h + .25, w, d }); }
  // escadaria de azulejos, da base ao alto
  { const A = 3.5, p = r => [x + Math.sin(A) * r, z + Math.cos(A) * r]; escadaria([p(56.4), p(10.4)], 4, { azulejo: 1, passo: .46 }); }
  // quadra no alto
  const y = H(x, z), g = chunk(x, z); g.quad(x, y + .06, z, 14, 9, '#5aa9ee'); g.quad(x, y + .08, z, .2, 9, '#fff'); for (const s of [-1, 1]) { g.cyl(x + s * 7.4, y + 1.6, z, .12, 3.2, '#fff'); g.box(x + s * 7, y + 3.3, z, .12, 1.2, 1.8, '#fff6e2'); g.tor(x + s * 6.5, y + 2.9, z, .42, .05, '#ff6b4a', { rx: Math.PI / 2, seg: 10 }); }
  lamp(x - 6, z + 6, y); lamp(x + 6, z - 6, y); lamp(x + 30, z + 10); lamp(x - 20, z + 25); lamp(x - 30, z - 6);
}
function lagoa() {
  const cx = -142, cz = -8; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; const x = cx + Math.sin(a) * 45, z = cz + Math.cos(a) * 37; if (z > 25 && x < -165) continue; if (i % 2) palm(x, z, 5.5); else if (x > -200) tree(x, z, 1); if (i % 5 === 0) lamp(cx + Math.sin(a + .1) * 43, cz + Math.cos(a + .1) * 35.5); }
  { const g = chunk(-104, -8); for (let i = 0; i < 7; i++) g.box(-103 - i * 1.8, 1.2, -8, 1.6, .2, 3.4, i % 2 ? '#c98f58' : '#b67c48'); for (const s of [-1.5, 1.5]) for (let i = 0; i < 3; i++) g.cyl(-104 - i * 5, .2, -8 + s, .16, 3, '#8a5a3a', { seg: 6 }); boxS(-108.4, -8, 12.6, 3.4, 0, 1.3); }
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, x = cx + Math.sin(a) * 33, z = cz + Math.cos(a) * 26, g = chunk(x, z); for (let k = 0; k < 3; k++) g.cyl(x + R() * 1.6, .05, z + R() * 1.6, .7, .08, '#4caf6a', { seg: 9 }); if (R() < .6) g.sph(x, .3, z, .3, .25, .3, '#ff9fc6', { seg: 6 }); }
}
export const WFALL = { x: -159, z: -219 };
function floresta() {
  let c = 0; for (let i = 0; i < 260 && c < 120; i++) { const x = -204 + R() * 132, z = -274 + R() * 128; if (Math.hypot(x + 150, z + 210) < 19 || Math.hypot(x + 10, z + 230) < 66 || (x > -96 && z > -166) || Math.hypot(x + 108, z + 182) < 9 || via(x, z) > 0) continue; c++; if (R() < .16) palm(x, z, 7); else tree(x, z, 1.1 + R() * 1, undefined); }
  for (let i = 0; i < 60; i++) { const x = -200 + R() * 128, z = -270 + R() * 122; if (Math.hypot(x + 150, z + 210) < 13 || via(x, z) > .2) continue; const g = chunk(x, z), y = H(x, z); if (R() < .6) g.sph(x, y + .2, z, .9, .6, .9, '#3d9e53', { seg: 7, fx: [12, .02] }); else { g.cyl(x, y + .2, z, .12, .6, '#fff3dc', { seg: 6 }); g.half(x, y + .45, z, .45, .4, .45, pk(['#ff5d5d', '#ff9d2e', '#b06bea'])); } }
  // cachoeira
  { const g = chunk(-160, -220), x = -161, z = -221; for (const [a, b, r, h] of [[0, 0, 6, 15], [-5, 4, 5, 12], [5, -4, 5, 13], [-6, -5, 6, 10], [9, -7, 4, 8], [-9, 7, 4, 7]]) { g.cyl(x + a, 3 + h / 2, z + b, r, h, '#a3907f', { seg: 7, top: .72, ry: a }); g.half(x + a, 3 + h - .1, z + b, r * .76, 1.2, r * .76, '#5fb75a', { seg: 7 }); cylS(x + a, z + b, r * .86, 0, 3 + h + .6); } }
  // casa na árvore
  { const x = -108, z = -182, g = chunk(x, z), y = H(x, z); g.cyl(x, y + 3.5, z, 1.1, 8, '#8a5a3a', { seg: 9, top: .8 }); g.box(x, y + 4, z, 6.4, .3, 6.4, '#c98f58'); g.bot(x, y + 4.2, z, 4, 2.6, 4, '#e2a36b'); g.cone(x, y + 7.9, z, 3.8, 2.4, '#d6524a', { seg: 4, ry: .785 }); g.box(x, y + 5.3, z + 2.02, 1.1, 2, .1, '#5b3423'); copa(g, 1, x - 2.6, y + 9 - 3.15 * 1.3, z, [1.3, 1.3, 1.3], '#3fae5d', 1); copa(g, 1, x + 2.4, y + 9.4 - 3.15 * 1.4, z - 1, [1.4, 1.4, 1.4], '#5cbd52', 3); boxS(x, z, 6.4, 6.4, y + 3.7, y + 4.15); boxS(x, z, 4, 4, y + 4.1, y + 6.8); cylS(x, z, 1.1, y - 1, y + 4); g.cyl(x + 5, y + .4, z + 3, 1.2, .8, '#ff5d5d', { seg: 10 }); g.half(x + 5, y + .6, z + 3, 1.8, .9, 1.8, '#ff5d5d'); cylS(x + 5, z + 3, 1.7, y - 1, y + 1.4, { bounce: 17 }); }
}
function pedra() {
  const { x, z } = SPOT.pedra, y = H(x, z), g = chunk(x, z); g.box(x + 1, y + .35, z + 2, 5, .3, 9, '#c98f58', { rx: .08 }); g.box(x + 1, y + .5, z + 5.6, 5, .1, 1, '#ffd447'); boxS(x + 1, z + 2, 5, 9, 0, y + .5); pes(x + 1, z, 0, y + .3, [[-2.3, -2.2], [2.3, -2.2], [-2.3, 2], [2.3, 2], [-2.3, 6.1], [2.3, 6.1]], .16); { const h = H(x - 3, z) - y; g.cyl(x - 3, y + 2 + h / 2, z, .08, 4 - h + .4, '#eee'); } g.cone(x - 2.2, y + 3.7, z, .4, 1.7, '#ff6b4a', { rz: -Math.PI / 2, fx: [7, 1, 3], seg: 8 });
  const passo = []; TRILHA0.forEach((q, i) => { const p = TRILHA0[i - 1]; if (p) for (let k = 0; k < 9; k++) passo.push([lerp(p[0], q[0], k / 9), lerp(p[1], q[1], k / 9), Math.atan2(q[0] - p[0], q[1] - p[1])]); });
  { const P = subida(x, z, x + Math.sin(1.72) * 40, z + Math.cos(1.72) * 40, 1.72 + Math.PI / 2 + .35, 1, 12, .95); escadaria(P, 2.6); for (let i = 0; i < 7; i++) TRILHA.push(P[Math.round(i / 6 * (P.length - 1))]); }
  for (let i = 0; i < 9; i++) { const tx = x + Math.sin(i * 1.3) * (18 + R() * 12), tz = z - Math.abs(Math.cos(i * 1.3)) * (18 + R() * 10); if (passo.some(p => Math.hypot(p[0] - tx, p[1] - tz) < 3.6)) continue; tree(tx, tz, .9, undefined, CAMINHOS.some(p => Math.hypot(p[0] - tx, p[1] - tz) < 3.2)); }
  { const [bx, bz] = TRILHA[0], g0 = chunk(bx, bz), by = H(bx, bz); for (const s of [-1, 1]) g0.cyl(bx, by + 1.8, bz + s * 1.9, .14, 3.8, '#8a5a3a', { seg: 6 }); g0.box(bx, by + 3.7, bz, .3, .3, 4.6, '#8a5a3a'); signs.push({ x: bx + .2, y: by + 3.1, z: bz, ry: Math.PI / 2, w: 3.4, t: 20 }); } signs.push({ x: x + 5, y: y + 2.2, z: z - 3, ry: Math.PI * .8, w: 3.6, t: 18 }); g.cyl(x + 5, y + .9, z - 3.1, .09, 2, '#a8683c');
}
function ilha() {
  const { x, z } = SPOT.ilha; palm(x - 6, z + 3, 7); palm(x + 7, z - 4, 6); palm(x + 2, z + 8, 7.5); const g = chunk(x, z), y = H(x, z);
  g.box(x + 2, y + .5, z, 1.8, .9, 1.2, '#b06a35'); g.cyl(x + 2, y + .98, z, .6, 1.8, '#c98f58', { rz: Math.PI / 2, seg: 10 }); g.box(x + 2, y + .8, z + .64, .3, .4, .1, '#ffc83d'); boxS(x + 2, z, 1.8, 1.2, 0, y + 1.4);
  for (const s of [-1, 1]) g.box(x - 3, y + .05, z - 1, 2.6, .12, .5, '#e23a3a', { ry: s * .785 });
}
function extras() {
  // gramado entre a cidade e a lagoa, coqueiros, arbustos
  for (let i = 0; i < 26; i++) { const x = -99 + R() * 5, z = -60 + R() * 118; if (Math.abs(z + 8) < 5 || via(x, z) > 0 || Math.abs(z + 22) < 7 || Math.abs(z - 20) < 7) continue; if (R() < .6) tree(x, z, .85); }
  for (let i = 0; i < 22; i++) { const x = -70 + R() * 150, z = -144 - R() * 4; if (x > -24 && x < 12 || x > 70) continue; tree(x, z, .8); }
  for (let i = 0; i < 16; i++) { const x = 60 + R() * 50, z = -210 - R() * 55; if (Math.abs(x - AV) < 17) continue; tree(x, z, 1.1); }
}

// ---------- letreiros, luzes, água, borda da página ----------
export const SIGNS = [...SHOPS,  'LOJA DA LILI', 'CASA DOS GATINHOS', 'GALPÃO DO PICOLÉ', 'BONDE', 'TREM DO GATÃO', 'BONDINHO', 'ASA-DELTA', 'AEROPORTO SANTOS MIAU', 'TRILHA', 'PONTE RIO-NITERÓI', 'MAC NITERÓI', 'CAMPO DE SÃO BENTO', 'CASA DO PAPAI NOEL', 'CONFEITARIA NOEL', 'BARCAS', 'BARCA PARA NITERÓI', 'BARCA PARA O RIO', 'ICARAÍ', 'PARAPENTE', 'ILHA DOS DINOS', 'FEIRA DE ARTE', 'TÚNEL DO GATÃO', 'MIAUCANÃ', 'METRÔ DO MIAU', 'RODA MIAU', 'EMBARQUE', 'MIAU AIR', 'PORTO DOS MURAIS', 'PARQUINHO DAS MOLAS', 'CENTRO', 'HOJE TEM CINE GATÃO!', 'PÃO QUENTINHO É NA PADARIA DO MIAU', 'CAVERNA DO RONCO', 'TRILHA DO MIRANTE', 'PARQUE DOS ARCOS', 'PARQUE DO ATERRO', 'LABIRINTO DO MIAU', 'LAGO DOS SAPOS', 'PISTA RADICAL', 'CAMINHO NAS ÁRVORES', 'TÚNEL DO JACARÉ', 'MÉIER', 'CACHAMBI', 'PIEDADE', 'MADUREIRA', 'BARRA DA TIJUCA', 'SÃO CONRADO', 'NORTE MIAU SHOPPING', 'BARRA MIAU SHOPPING', 'MERCADÃO DE MADUREIRA', 'PARQUE MADUREIRA', 'JARDIM DO MÉIER', 'PARQUE PIEDADE', 'QUINTA DA BOA VISTA', 'LAGOA DOS JACARÉS', 'BAILE DO VIADUTO', 'CENTRAL DO MIAU', 'POUSO DA ASA-DELTA', 'BALANÇO DO INFINITO', 'LINHA AMARELA', 'PEDÁGIO DO SORRISO', 'FESTIVAL DE PIPAS', 'KARTÓDROMO DO MIAU', 'ESTRADA DO JOÁ', 'ZONA NORTE', 'AVENIDA NIEMIAU', 'ÔNIBUS', 'RUA DA ESTAÇÃO', 'RUA DOS TRILHOS', 'RUA DO COMÉRCIO', 'SUBMARINO', 'REINO DE NUVEM', 'ÁRVORE SÁBIA', 'VILA DOS DOCES', 'BOSQUE DAS FADAS', 'LAGO CANTOR', 'MONTANHA DO DRAGÃO', 'CASTELO DA RAINHA', 'SALA DO TESOURO', 'SINO DO CÉU', 'NITERÓI 10 KM', 'NITERÓI 6 KM', 'NITERÓI 2 KM', 'RIO 10 KM', 'RIO 6 KM', 'RIO 2 KM', 'MIRANTE DA BAÍA', 'ILHA FISCAL', 'TÚNEL DA FLORESTA', 'MÉIER 8 KM', 'MÉIER 4 KM', 'LAGOA 8 KM', 'LAGOA 4 KM', 'SALÃO DOS VAGA-LUMES', 'AVENIDA MIAU BRASIL', 'MADUREIRA 18 KM', 'MADUREIRA 12 KM', 'MADUREIRA 6 KM', 'CENTRO 18 KM', 'CENTRO 12 KM', 'CENTRO 6 KM', 'FEIRA DA SANFONA', 'IGREJINHA DA PEDRA', 'PISCINÃO DO MIAU', 'CIRCO DO MIAU', 'BISCOITO DO MIAU', 'LAVA-RÁPIDO BOLHA', 'POSTO DO LEITE', 'MERCADÃO DAS FRUTAS', 'MIAU PNEUS', 'BIGODE TURBO', 'AÇAÍ DO TUCA', 'PÓDIO'];
// a primeira folha está cheia (128): placa nova entra aqui
export const SIGNS2 = [...LETREIROS.map(q => q[1]), 'HELIPONTO', 'ATELIÊ DA LAJE', 'COSTURA DAS NUVENS', 'MIRANTE DA NIEMIAU', 'PRAINHA DA ENCOSTA', 'AÇAÍ', 'LARGO DA BATUCADA', 'ROCINHA DOS MIAUS', 'TRILHA DOIS IRMIAUS', 'BARRA 15 KM', 'RECREIO 30 KM', 'ZONA SUL 11 KM', 'ZONA SUL 15 KM', 'ZONA SUL 31 KM', 'TRILHA DA GÁVEA', 'RECREIO DOS MIAUS', 'BOSQUE DA BARRA', 'PRAIA DA RESERVA', 'PEDRA DO PONTAL', 'ESCOLA DE SURFE', 'PRAÇA DOS CATA-VENTOS', 'LAGOA DE MARAPENDI', 'AVENIDA DAS MIAUMÉRICAS', 'CASA DA BRUXA', 'COZINHA', 'QUADROS', 'RELÂMPAGO', 'PORÃO', 'RELÓGIO', 'SAÍDA', 'VOLTE!', 'EU AVISEI...', 'ÚLTIMO AVISO', 'QUE TEIMOSIA!', 'BARRA 12 KM', 'RECREIO 27 KM', 'BARRA 8 KM', 'ZONA SUL 8 KM', 'ZONA SUL 12 KM', 'MADUREIRA 13 KM', 'MÉIER 6 KM', 'MÉIER 9 KM', 'ZONA SUL 9 KM', 'MADUREIRA 11 KM', 'ZONA SUL 6 KM', 'RECREIO 9 KM', 'BARRA 13 KM', 'ZONA SUL 28 KM', 'RECREIO 8 KM', 'GRANDE RÉVEILLON'];
export const placasSoltas = L => malhaPlacas(L.map(([n, x, y, z, ry, w]) => { const t = SIGNS.indexOf(n); return { x, y, z, ry, w, t: t < 0 ? 1000 + SIGNS2.indexOf(n) : t }; })); // placas que aparecem e somem
export function nomeCasa(n, de = 'DA') { SIGNS[13] = n ? `CASA ${de} ` + n.toUpperCase() : 'CASA DOS GATINHOS'; redesenha && redesenha(); }
let redesenha = null, malhaPlacas = null; export const placasDesde = n => malhaPlacas(signs.slice(n)), nPlacas = () => signs.length;
function signMesh() {
  const [a, ra] = folhaDePlacas(SIGNS, 0), [b] = folhaDePlacas(SIGNS2, 1000); redesenha = ra; malhaPlacas = L => { const g = new T.Group(), p = L.filter(s => s.t < 1000), q = L.filter(s => s.t >= 1000); if (p.length) g.add(a(p)); if (q.length) g.add(b(q)); return g; }; root.add(malhaPlacas(signs));
}
function folhaDePlacas(NOMES, base) {
  const N = Math.ceil(NOMES.length / 2), c = document.createElement('canvas'); c.width = 1024; c.height = 64 * N; const x = c.getContext('2d'); const cs = ['#e8433f', '#2d7fc4', '#f0a31c', '#2f8f5b', '#d94f93', '#7a55c7'];
  const tex = new T.CanvasTexture(c); const draw = () => { NOMES.forEach((s, k) => { const i = k % N; x.setTransform(1, 0, 0, 1, k < N ? 0 : 512, 0); x.fillStyle = '#17121f'; x.fillRect(0, i * 64, 512, 64); const via_ = /\d K?M$/.test(s); x.fillStyle = via_ ? '#1d7a4c' : cs[k % 6]; x.fillRect(5, i * 64 + 5, 502, 54); if (via_) { x.strokeStyle = '#fff8e6'; x.lineWidth = 3; x.strokeRect(11, i * 64 + 11, 490, 42); } x.font = '46px Bangers, "Comic Neue", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = '#17121f'; x.strokeText(s, 256, i * 64 + 35, 470); x.fillStyle = '#fff8e6'; x.fillText(s, 256, i * 64 + 35, 470); }); tex.needsUpdate = true; }; draw(); if (document.fonts) document.fonts.ready.then(draw);
  tex.generateMipmaps = true; tex.anisotropy = 4;
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, map: { value: tex } }, vertexShader: 'varying vec2 v; varying float d; void main(){ v=uv; vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: `varying vec2 v; varying float d; uniform sampler2D map; uniform float uNight; ${GLSL_FIN} void main(){ vec3 c=texture2D(map,vec2(gl_FrontFacing?v.x:floor(v.x*1.9999)+.5-v.x,v.y)).rgb; gl_FragColor=vec4(fin(c*(1.-.15*uNight),d),1.); }` });
  return [L => {
  const P = [], V = [], I = []; for (const s of L) { const v = P.length / 3, h = s.w / 8, c1 = Math.cos(s.ry), s1 = Math.sin(s.ry); for (const [a, b, u, w] of [[-.5, -.5, 0, 1], [.5, -.5, 1, 1], [.5, .5, 1, 0], [-.5, .5, 0, 0]]) { P.push(s.x + a * s.w * c1 + .12 * s1, s.y + b * h, s.z - a * s.w * s1 + .12 * c1); V.push((u + (s.t - base < N ? 0 : 1)) / 2, 1 - ((s.t - base) % N + w) / N); } I.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(I);
  return new T.Mesh(g, mat); }, draw];
}
// clarão suave em volta das lâmpadas, sempre virado para a câmera
function halos() {
  const P = [], V = [], I = []; for (const [x, y, z] of lamps) { const v = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y + 4.6, z); V.push(a, b); } I.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(I);
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 v; varying float d; uniform float uNight; void main(){ v=uv; vec4 m=modelViewMatrix*vec4(position,1.); m.xy+=uv*1.7; m.z+=.4; d=-m.z; gl_Position=projectionMatrix*m; if(uNight<.05) gl_Position=vec4(2.,2.,2.,1.); }', fragmentShader: 'varying vec2 v; varying float d; uniform float uNight; uniform vec2 uFogR; void main(){ float r=length(v); if(r>1.) discard; float a=pow(1.-r,2.2)*.55*uNight*(1.-smoothstep(uFogR.x,uFogR.y,d)); gl_FragColor=vec4(vec3(1.,.8,.46)*a,1.); }' })); m.renderOrder = 3; root.add(m);
}
function glowMesh() {
  const P = [], V = [], I = []; const add = (x, y, z, r) => { const v = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * r, y, z + b * r); V.push(a, b); } I.push(v, v + 2, v + 1, v, v + 3, v + 2); };
  for (const [x, y, z] of lamps) add(x, y + .09, z, 4.2);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(I);
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 v; varying float d; void main(){ v=uv; vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; gl_Position.z-=.0006*gl_Position.w; }', fragmentShader: 'varying vec2 v; varying float d; uniform float uNight; uniform float uDot; uniform vec2 uFogR; void main(){ float r=length(v); vec2 p=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot; float dd=length(fract(p)-.5); float a=smoothstep(.62,.55,r)*.30+step(dd,.52*(1.-smoothstep(.5,1.,r)))*step(.55,r)*.30; gl_FragColor=vec4(vec3(1.,.82,.48)*a*uNight*(1.-smoothstep(uFogR.x,uFogR.y,d)),1.); }' })); m.renderOrder = 2; root.add(m);
}
export let sea; const mares = []; // o mar em ladrilhos: só desenha os que aparecem, e o mar fundo de longe é liso
export const GLSL_MAR = `uniform float uTime,uNight,uWet,uNuv; uniform vec3 uLit,uShade,uSun;
  float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
  vec3 mar(vec3 vW, float vK, float vD){ float t=uTime, k=vK + .16*sin(vW.x*.5+t*.9)*sin(vW.z*.35-t*.6), near_=1.-smoothstep(40.,130.,vD);
    // do raso para o fundo: areia molhada, turquesa, azul
    vec3 c = mix(vec3(.66,.93,.84), vec3(.25,.80,.82), smoothstep(.15,.95,k)); c = mix(c, vec3(.10,.60,.79), smoothstep(.9,2.6,k)); c = mix(c, vec3(.05,.42,.70), smoothstep(2.4,7.,k)); c = mix(c, vec3(.92,.90,.72), .55*smoothstep(.42,.05,k));
    vec2 p = vW.xz; float g1 = vn(p*.085 + vec2(t*.05, -t*.03)), g2 = vn(p*.031 - vec2(t*.02, t*.015)); c *= .93 + .10*smoothstep(.44,.56,g1) + .07*smoothstep(.45,.6,g2);   // manchas largas, de vento e corrente
    vec3 V = normalize(cameraPosition - vW); float fr = pow(1. - clamp(V.y, 0., 1.), 4.); c = mix(c, uFog*1.02, fr*.60);      // longe, a água espelha o céu
    // luz dançando no fundo do raso
    if(near_ > 0. && k < 3.2){ vec2 q = p*.62 + .35*vec2(sin(p.y*.9 + t*.8), cos(p.x*.8 - t*.7)); float a = abs(vn(q*1.5 + t*.25) - vn(q*1.5 + 11. - t*.22)), re = smoothstep(.085,.015,a); c += vec3(.55,.60,.42)*re*.34*near_*smoothstep(.12,.5,k)*smoothstep(3.2,1.1,k)*(1.-uNight*.8)*(1.-uWet*.7); }
    // cristas: traços finos e soltos, que nascem e somem
    vec2 h = normalize(vec2(.35,1.)); float u = dot(p,h), v = dot(p,vec2(-h.y,h.x)), onda = u*.34 + .9*vn(vec2(v*.10, u*.05 + t*.06)) - t*.10, id = floor(onda), fz = fract(onda), mk = vn(vec2(v*.16 + id*7.3, id*3.1 + t*.07)); float cr = smoothstep(.060,.018,abs(fz-.5 + .05*sin(v*.7 + id*2.)))*smoothstep(.60,.70,mk);
    c = mix(c, vec3(.93,1.,.99), cr*(.14 + .42*near_)*smoothstep(.7,1.6,k)); c *= 1. - .07*smoothstep(.20,.02,abs(fz-.60))*smoothstep(.50,.66,mk)*near_;
    // espuma da beira: avança e volta, rendada
    float sw = .32+.26*sin(t*.7+vW.x*.03 + 1.6*vn(p*.05)); float foam = smoothstep(sw,sw-.05,k); float lc = abs(vn(p*1.5 + vec2(t*.22, -t*.16)) - vn(p*1.9 - vec2(t*.13, t*.2) + 5.)), renda = max(smoothstep(.17,.08,lc), smoothstep(sw-.20, sw-.10, k)); c = mix(c, vec3(.78,.96,.93), foam*.55); c = mix(c, vec3(1.), foam*mix(.72, renda, near_)*.95);
    float f2 = smoothstep(.06,.02,abs(k-sw-.24 - .06*vn(p*.8))); c = mix(c, vec3(1.), f2*.45*step(.38, vn(p*.55 + t*.1)));
    c *= mix(uShade, uLit, .88); c *= 1.-.18*uWet;
    // caminho de sol: escamas que piscam na direção da luz
    { vec2 sd = normalize(uSun.xz + 1e-4); float cam = smoothstep(.80, .995, dot(normalize(-V.xz + 1e-4), sd)), baixo = smoothstep(.95,.25,uSun.y); vec2 q = vec2(dot(p, vec2(-sd.y, sd.x)), dot(p, sd)); float far = smoothstep(18.,110.,vD); q *= mix(vec2(1.25,2.6), vec2(.34,.95), far); float e = vn(q + vec2(t*.55, -t*.9))*.6 + vn(q*2.1 - vec2(t*.7, t*.4))*.4; c += uLit*smoothstep(.66,.72, e + .13*cam*(.55+.45*baixo))*cam*(.38+.34*baixo)*(1.-uWet*.85)*mix(1.,.55,uNight);
      vec2 g = p*.8, i2 = floor(g), q2 = abs(fract(g)-.5); float r = hh(i2), tt = max(0., sin(t*(1.2+r*1.6) + r*60.)), es = min(q2.x,q2.y)*7. + length(q2)*1.5; c += step(es, .40*tt)*step(.86 - .20*cam, r)*near_*mix(.70, .35, uNight)*(1.-uWet*.7); }
    float aro = smoothstep(sw+.02, sw, k)*(1.-smoothstep(sw-.05, sw-.09, k)); c = mix(c, vec3(.80,.95,.97), aro*.5);
    return c; }`;
function water() {
  const n = 216, nz = 158, s = 6, P = [], D = [], I = []; const o = -222, oz = -522; const add = (x, y, z, d) => { P.push(x, y, z); D.push(d); return P.length / 3 - 1; };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= n; i++) { const x = o + i * s, z = oz + j * s; add(x, 0, z, -H(x, z)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) { const v = j * (n + 1) + i; if (Math.max(D[v], D[v + 1], D[v + n + 1], D[v + n + 2]) < -1.5) continue; I.push(v, v + n + 1, v + 1, v + 1, v + n + 1, v + n + 2); }
  const far = (x0, z0, x1, z1) => { const a = add(x0, -.02, z0, 5), b = add(x1, -.02, z0, 5), c = add(x1, -.02, z1, 5), d = add(x0, -.02, z1, 5); I.push(a, d, b, b, d, c); }; far(-222, 426, 1500, 1100); far(1074, 130, 1500, 426); far(1074, -522, 1500, -212); far(-60, -1100, 1500, -900); far(222, -900, 1500, -522); far(-1900, 260, -222, 1100); far(-1900, 206, -1674, 260);
  const grade = (x0, z0, a, b, q = 6) => { const v0 = P.length / 3; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) add(x0 + i * q, 0, z0 + j * q, -H(x0 + i * q, z0 + j * q)); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const v = v0 + j * (a + 1) + i, f = Math.max(D[v], D[v + 1], D[v + a + 1], D[v + a + 2]); if (f < -1.5 || x0 < -3300 && Math.hypot((x0 + i * q - REINO - 97) / 48, (z0 + j * q + 67) / 38) > 1.14 || x0 < -3300 && f > 5) continue; I.push(v, v + a + 1, v + 1, v + 1, v + a + 1, v + a + 2); } }; grade(-1674, 8, 242, 42); grade(-90, -900, 52, 63); grade(-590, -830, 16, 11); grade(-560, -652, 5, 41); grade(REINO + 46, -108, 18, 15); // Barra e a baía ao norte
  { const a = P.length / 3; for (let i = 0; i < 18; i++) { const t = i / 18 * 6.283; add(-150 + Math.sin(t) * 13, 3.7, -210 + Math.cos(t) * 13, .1); } const c = add(-150, 3.7, -210, 1.6); for (let i = 0; i < 18; i++) I.push(c, a + i, a + (i + 1) % 18); }
  const pos = new T.Float32BufferAttribute(P, 3), fun = new T.Float32BufferAttribute(D, 1), L = 96, cel = new Map(), tam = Math.max; for (let i = 0; i < I.length; i += 3) { const v = I.slice(i, i + 3), x = (P[v[0] * 3] + P[v[1] * 3] + P[v[2] * 3]) / 3, z = (P[v[0] * 3 + 2] + P[v[1] * 3 + 2] + P[v[2] * 3 + 2]) / 3, gr = tam(...v.map(k => Math.abs(P[k * 3] - x))) > 20, y = P[v[0] * 3 + 1], k = gr ? 'g' + (i - i % 6) : Math.floor(x / L) + ',' + Math.floor(z / L) + ',' + y; let c = cel.get(k); if (!c) cel.set(k, c = []); c.push(...v); }
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U, vertexShader: 'attribute float aD; varying float vK,vS; varying vec3 vW; varying float vD; uniform vec3 uPl; uniform vec4 uPico; uniform float uMar,uTime; void main(){ vK=aD; vW=position; float a=position.y<-.01||position.x<-3300.?0.:uMar*smoothstep(1.8,4.5,aD)*(1.-smoothstep(70.,150.,distance(position.xz,uPl.xz)))*(1.-smoothstep(uPico.x-14.,uPico.x,position.x)*(1.-smoothstep(uPico.y,uPico.y+14.,position.x))*(1.-smoothstep(uPico.z,uPico.z+14.,position.z))*uPico.w); vS=.45*sin(position.x*.13+uTime*.9)+.35*sin(position.z*.17-uTime*1.1+position.x*.05)+.28*sin(position.x*.16+position.z*.19+uTime*1.5); vS*=a; vec4 m=modelViewMatrix*vec4(position+vec3(0.,vS,0.),1.); vD=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: `varying float vK,vS; varying vec3 vW; varying float vD; ${GLSL_FIN}
${GLSL_MAR}
  void main(){ vec3 c = mar(vW, vK, vD); c *= 1. + vS*.16;
    gl_FragColor = vec4(fin(c,vD*.8),1.); }` });
  sea = new T.Group(); for (const [k, V] of cel) {
    const g = new T.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('aD', fun); g.setIndex(V); const f = g.index, a = [1e9, 1e9], b = [-1e9, -1e9]; let raso = 1e9; for (const v of V) { a[0] = Math.min(a[0], P[v * 3]); b[0] = tam(b[0], P[v * 3]); a[1] = Math.min(a[1], P[v * 3 + 2]); b[1] = tam(b[1], P[v * 3 + 2]); raso = Math.min(raso, D[v]); }
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; g.boundingSphere = new T.Sphere(new T.Vector3(x, 0, z), Math.hypot(b[0] - x, b[1] - z) + 6); let gs = null;
    if (k[0] !== 'g' && V.length === 1536 && raso > 7) { const no = new Map(); for (const v of V) no.set(P[v * 3] + ',' + P[v * 3 + 2], v); const G4 = [], p = (i, j) => no.get(a[0] + i * 24 + ',' + (a[1] + j * 24)); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) G4.push(p(i, j), p(i, j + 1), p(i + 1, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)); if (G4.every(v => v !== undefined)) gs = new T.BufferAttribute(new Uint32Array(G4), 1); }
    const m = new T.Mesh(g, mat); parado(m); sea.add(m); mares.push({ m, x, z, f, g: gs }); }
  root.add(sea);
  // véu da cachoeira
  const f = new T.Mesh(new T.PlaneGeometry(5, 15), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U, vertexShader: 'varying vec2 v; varying float vD; void main(){ v=uv; vec4 m=modelViewMatrix*vec4(position,1.); vD=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: `varying vec2 v; varying float vD; uniform float uTime; uniform vec3 uLit; ${GLSL_FIN} void main(){ float s=fract(v.x*7.+sin(v.y*3.)*.1); float w=step(.5,fract(v.y*2.5+uTime*1.4+floor(v.x*7.)*.37)); vec3 c=mix(vec3(.55,.85,.95),vec3(1.),w*.75); if(s<.08) c*=.75; if(v.y<.09+.03*sin(uTime*9.+v.x*30.)) c=vec3(1.); gl_FragColor=vec4(fin(c*uLit,vD),1.); }` })); f.position.set(-155.6, 11, -215.6); f.rotation.y = .785; f.rotation.x = 0; root.add(f);
}
export const edge = [];
function pageEdge() {
  const mk = (t1, t2, px, pz, ry, w) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'), tex = new T.CanvasTexture(c); tex.wrapS = T.RepeatWrapping; const dr = () => { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 1024, 256); x.font = '92px Bangers, "Comic Neue", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#17121f'; x.fillText(t1, 512, 130, 980); x.font = '700 38px "Comic Neue", sans-serif'; x.fillText(t2, 512, 190); tex.needsUpdate = true; }; dr(); if (document.fonts) document.fonts.ready.then(dr);
    const m = new T.Mesh(new T.PlaneGeometry(w, 190), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...U, map: { value: tex }, uR: { value: w / 24 } }, vertexShader: 'varying vec3 w; varying vec2 v; void main(){ v=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying vec3 w; varying vec2 v; uniform vec3 uPl; uniform float uR; uniform sampler2D map; void main(){ float k=1.-smoothstep(9.,30.,distance(w,uPl)); if(k<=0.) discard; vec2 q=fract(w.xy*1.3+w.zz*vec2(1.3,0.)); if(length(q-.5)>k*.85) discard; vec3 c=vec3(1.,.99,.965); float yy=(w.y-uPl.y)/6.+.25; if(yy>0.&&yy<1.) c=texture2D(map,vec2(v.x*uR,yy)).rgb; gl_FragColor=vec4(c,1.); }' })); m.position.set(px, 0, pz); m.rotation.y = ry; m.renderOrder = 5; root.add(m); return m; };
  const f = ['FIM DA PÁGINA!', 'vire e continue a aventura'], { x0, x1, z0, z1 } = MAPA; mk(...f, (x0 + LESTE) / 2, MARO + 3, Math.PI, LESTE - x0 + 20); mk(...f, LESTE - 3, (MARO + z1) / 2, Math.PI / 2, z1 - MARO + 20); mk(...f, (x0 + RECUO.x) / 2, RECUO.z - 3, 0, RECUO.x - x0 + 20); mk(...f, RECUO.x - 3, (z0 + RECUO.z) / 2, Math.PI / 2, RECUO.z - z0 + 20); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0 + 20, D = z1 - z0 + 20;
  mk(...f, cx, z0 - 3, 0, W); mk(...f, cx, z1 + 3, Math.PI, W); mk(...f, x0 - 3, cz, Math.PI / 2, D); mk(...f, x1 + 3, cz, -Math.PI / 2, D);
}
