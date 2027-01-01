// Os gatinhos, os personagens e as falas.
import './world.js';
import { G } from './state.js';
import { SKINS } from './chars.js';
// b: comportamento · se: quando aparece · roof: telhado mais perto
export const CATS = [
  { id: 'pacoca', n: 'Paçoca', at: [21, 9], b: 'dorme', c: { b: '#f0a860', p: 'tigrado', q: '#cf7a30', w: '#ffe9c9', sono: 1 }, q: 'Só mais cinco minutinhos...', d: 'Dorme na Praça dos Miados.' },
  { id: 'gravatinha', n: 'Gravatinha', at: [9, -39], b: 'foge', c: { b: '#33303f', w: '#fff', e: '#9bea7a', h: 'laco' }, q: 'Sou chique até correndo.', d: 'Corre pela Feirinha.' },
  { id: 'queijo', n: 'Pão de Queijo', at: [25, -47], b: 'passeia', c: { b: '#ffd98c', w: '#fff3d0' }, q: 'Quentinho e fofinho.', d: 'Fica farejando a Feirinha.' },
  { id: 'brigadeiro', n: 'Brigadeiro', at: [66, 10], b: 'caixa', c: { b: '#6b3f2b', w: '#a9714d', e: '#ffe25c' }, q: 'Ninguém me acha nessa caixa!', d: 'Escondido numa caixa no Galpão do Picolé.' },
  { id: 'acai', n: 'Açaí', at: [-25, 99], b: 'passeia', c: { b: '#5b3480', w: '#b79be0', e: '#fff' }, q: 'Com granola, por favor.', d: 'Mora perto do quiosque da praia.' },
  { id: 'farofa', n: 'Farofa', at: [84, 109], b: 'cava', c: { b: '#e8c27c', p: 'manchas', q: '#b98242', w: '#fff3dc' }, q: 'Areia? Que areia?', d: 'Cava buracos na areia da praia.' },
  { id: 'pipoca', n: 'Pipoca', at: [-58, 88], b: 'pula', c: { b: '#fffaf0', p: 'manchas', q: '#ffd75e' }, q: 'Ploc! Ploc! Ploc!', d: 'Não para de pular no calçadão.' },
  { id: 'golaco', n: 'Golaço', at: [-62, 109], b: 'corre', c: { b: '#7bcf6a', w: '#ffe25c', h: 'bone' }, q: 'É gooool de bigode!', d: 'Corre no campinho de areia.' },
  { id: 'batuque', n: 'Batuque', at: [2, -149], b: 'danca', c: { b: '#33303f', w: '#fff', h: 'panama' }, q: 'No compasso do miado.', d: 'Dança embaixo dos Arcos.' },
  { id: 'bossa', n: 'Bossa', at: [30, 117], b: 'para', se: { h: [16.2, 19.4] }, quando: 'no pôr do sol', c: { b: '#3a383e', e: '#ffd84f', h: 'oculos' }, q: 'Que tarde mais azul...', d: 'Vê o pôr do sol na praia.' },
  { id: 'parafina', n: 'Parafina', at: [72, 137], b: 'surfa', c: { b: '#fffaf2', p: 'manchas', q: '#ee9a4e', q2: '#e8893c', w: '#ffffff', e: '#6fb8d8' }, q: 'Altas ondas, amizade!', d: 'Surfa no mar, perto do píer.' },
  { id: 'sardinha', n: 'Capitão Sardinha', at: [-64, 174], b: 'passeia', c: { b: '#8fa6bd', p: 'tigrado', q: '#647d98', w: '#f2f6fa', e: '#f0c83e', h: 'pirata' }, q: 'O tesouro é meu. E a sardinha também!', d: 'Manda na Ilha do Tesouro. Dá para ir nadando!' },
  { id: 'buuu', n: 'Buuu', at: [-100, -174], b: 'passeia', se: { noite: 1 }, quando: 'à noite', c: { b: '#dffcff', ghost: 1, w: '#fff' }, q: 'Buuu! Assustei?', d: 'Fantasminha da Floresta. Só à noite.' },
  { id: 'trovao', n: 'Trovão', at: [36, -30], b: 'foge', se: { wx: ['temporal'] }, quando: 'no temporal', c: { b: '#3b3f63', p: 'tigrado', q: '#ffe600', e: '#ffe600', h: 'raio' }, q: 'CABRUM! Fui eu.', d: 'Aparece na Cidade quando cai temporal.' },
  { id: 'arcoiris', n: 'Arco-Íris', at: [-88, 104], b: 'danca', se: { wx: ['arco'] }, quando: 'depois da chuva', c: { b: '#fffaf0', p: 'arco' }, q: 'Depois da chuva, eu!', d: 'Surge na praia junto com o arco-íris.' },
  { id: 'lua', n: 'Lua', roof: [-69, 41], b: 'para', se: { noite: 1 }, quando: 'à noite', c: { b: '#2b2a55', p: 'estrelas', q: '#ffe98a', w: '#8f90d8', e: '#ffe98a', h: 'lua' }, q: 'Miaaaau para a lua.', d: 'Canta num telhado à noite.' },
  { id: 'astro', n: 'Astromiau', at: [15, 12], b: 'para', ev: 1, quando: 'com o disco voador', c: { b: '#a5f0d0', w: '#e8fff6', h: 'astro' }, q: 'Bip bip miau.', d: 'Só chega de disco voador!' },
  { id: 'sombra', n: 'Sombra', roof: [57, 41], b: 'foge', se: { noite: 1 }, quando: 'à noite', c: { b: '#2a2836', e: '#fff', h: 'ninja' }, q: 'Você não me viu.', d: 'Ninja dos telhados. Só à noite.' },
  { id: 'capi', n: 'Dona Capi', at: [-100, 14], b: 'capi', c: { b: '#b98456', p: 'tigrado', q: '#8a5a34', w: '#fff1dc', e: '#e0b23a', h: 'flor' }, q: 'Meu carro é uma capivara.', d: 'Passeia de capivara na Lagoa.' },
  { id: 'cipo', n: 'Cipó', at: [-105.6, -179.6], y: 4.2, b: 'para', c: { b: '#b0a872', p: 'tigrado', q: '#7d7848', w: '#ece6c4', e: '#cfd84a', h: 'flor' }, q: 'Oooô oooô... miau!', d: 'Mora na casa da árvore. O cogumelo ajuda a subir!' },
  { id: 'cume', n: 'Cume', at: [186, 87], b: 'para', c: { b: '#8f8a90', w: '#ffffff', q: '#6f6a72', p: 'orelhas', e: '#e8c23e', h: 'mochila' }, q: 'Olha essa vista!', d: 'No alto do Pão de Açúcar. Vá de bondinho!' },
  { id: 'abraco', n: 'Abraço', at: [-5, -224], b: 'passeia', c: { b: '#f2a860', p: 'tigrado', q: '#e08a3e', w: '#ffe6c8', e: '#e0a83a', h: 'laco' }, q: 'Cabe todo mundo no abraço.', d: 'Aos pés do Gatão. Vá de trenzinho!' },
  { id: 'rabiola', n: 'Rabiola', at: [150, -191], b: 'corre', c: { b: '#80767c', p: 'tigrado', q: '#5c545c', w: '#ffffff', e: '#e8c23e' }, q: 'Vento bom, vento forte!', d: 'Na quadra do Morro Colorido.' },
  { id: 'trilho', n: 'Trilho', at: [0, 0], b: 'bonde', c: { b: '#7b716e', p: 'tigrado', q: '#544c4c', w: '#a89c96', e: '#e8c23e' }, q: 'Próxima parada: carinho!', d: 'Viaja no bonde dos Arcos. Embarque com ele!' },
  { id: 'picole', n: 'Picolé', at: [66, 5], b: 'passeia', se: { h: [10, 16], wx: ['sol', 'arco', 'vento'] }, quando: 'no calor do meio-dia', c: { b: '#f4a548', p: 'tigrado', q: '#e08330', w: '#ffffff', e: '#e8a03a', h: 'picole' }, q: 'Geladinho por fora e por dentro.', d: 'Aparece no Galpão quando faz calor.' },
  { id: 'nuvem', n: 'Nuvem', at: [-106, -8], b: 'para', se: { wx: ['neblina'] }, quando: 'na neblina', c: { b: '#f7f8fc', w: '#ffffff', e: '#8cc4f0', ghost: 1 }, q: 'Fofa, fofa, fofa.', d: 'Só aparece na Lagoa em dia de neblina.' },
  { id: 'coxinha', n: 'Coxinha', roof: [-27, 41], b: 'para', c: { b: '#f2b25c', p: 'tigrado', q: '#d98d38', w: '#fff0d4', e: '#e0a83a', h: 'chef' }, q: 'O segredo é o catupimiau.', d: 'Cozinha num telhado da Cidade. Pule nos toldos!' },
  { id: 'batidao', n: 'Batidão', at: [112, -162], b: 'danca', c: { b: '#ff7bb0', p: 'manchas', q: '#33303f', w: '#fff', h: 'fone' }, q: 'Solta o som, DJ!', d: 'Faz festa no pé do Morro Colorido.' },
  { id: 'novelo', n: 'Novelo', at: [-184, 57], b: 'dorme', c: { b: '#fff', w: '#f6efe6', h: 'gorro', sono: 1 }, q: 'No meu tempo, o morro era maior.', d: 'Vovô que cochila na Pedra da Asa.' },
  { id: 'majestade', n: 'Majestade', at: [-14, -222], b: 'para', min: 20, quando: 'com 20 gatinhos no álbum', c: { b: '#ffe39a', w: '#fff', h: 'coroa', e: '#b8f2ff' }, q: 'Pode me abraçar. Eu permito.', d: 'Só recebe quem tem 20 gatinhos no álbum.' },
];
// os dez de Niterói
CATS.push(...[
  { id: 'brisa', n: 'Brisa', at: [749, 26], b: 'passeia', c: { b: '#cfe9f5', p: 'manchas', q: '#ffffff', e: '#49c6e5', h: 'oculos' }, q: 'Icaraí ao vento, bigode ao relento.', d: 'Passeia na Praia de Icaraí.' },
  { id: 'vanmiau', n: 'Van Miau', at: [759, -102], b: 'para', c: { b: '#f0a860', p: 'tigrado', q: '#cf7a30', w: '#fff', h: 'panama' }, q: 'Pintei um céu de bigodes.', d: 'Admira o MAC lá no mirante.' },
  { id: 'rabanada', n: 'Rabanada', at: [864, 20], b: 'dorme', c: { b: '#c9803f', p: 'tigrado', q: '#8a4f22', w: '#ffe9c9', h: 'chef', sono: 1 }, q: 'Com açúcar e canela, por favor.', d: 'Cochila na porta da Confeitaria da Mamãe Noel.' },
  { id: 'pisca', n: 'Pisca-Pisca', at: [849, 40], b: 'danca', c: { b: '#2f7f4a', p: 'estrelas', q: '#ffe25c', w: '#fff', h: 'noel' }, q: 'Acende, apaga, acende, apaga!', d: 'Dança no túnel de luzes do Campo.' },
  { id: 'panetone', n: 'Panetone', at: [856, 24], b: 'foge', c: { b: '#e8b56a', p: 'manchas', q: '#b0502e', w: '#fff6e2', h: 'laco' }, q: 'Sem uva-passa, tá?', d: 'Corre em volta da Casa do Papai Noel.' },
  { id: 'maestro', n: 'Maestro', at: [872, 41], b: 'danca', c: { b: '#33303f', w: '#fff', e: '#9bea7a', h: 'laco' }, q: 'Um, dois, três e... miau!', d: 'Rege a banda no coreto.' },
  { id: 'tulipa', n: 'Tulipa', at: [892, 26], b: 'passeia', c: { b: '#ffc2dc', w: '#fff', h: 'flor' }, q: 'Cheirinho de jardim aceso.', d: 'Passeia entre as tulipas luminosas.' },
  { id: 'almirante', n: 'Almirante', at: [500, 3], b: 'para', c: { b: '#f2efe6', p: 'manchas', q: '#2d5fc4', w: '#fff', h: 'laco' }, q: 'Toda ilha precisa de um capitão!', d: 'Toma conta do castelinho verde embaixo da ponte.' },
  { id: 'vagalume', n: 'Vaga-Lume', at: [-381, -184], b: 'danca', c: { b: '#4a4668', p: 'estrelas', q: '#d8ff8a', w: '#fff6c9' }, q: 'Pisquei. Você viu?', d: 'Brilha no salão no meio do Túnel da Floresta.' },
  { id: 'sininho', n: 'Sininho', at: [-306, -800], b: 'para', c: { b: '#ffd98a', w: '#fffaf0', h: 'flor' }, q: 'Blém, blém, miau!', d: 'Mora lá no alto, na Igrejinha da Pedra.' },
  { id: 'pirueta', n: 'Pirueta', at: [-705, -774], b: 'pula', c: { b: '#ff9d6b', p: 'tigrado', q: '#e8433f', w: '#fff' }, q: 'E agora, sem as patas!', d: 'Treina pulos dentro do Circo do Miau.' },
  { id: 'xaxado', n: 'Xaxado', at: [-176, -774], b: 'danca', c: { b: '#c98f58', p: 'manchas', q: '#7a4a2c', w: '#fff1da' }, q: 'Arrasta a patinha!', d: 'Dança forró na Feira da Sanfona.' },
  { id: 'marola', n: 'Marola', at: [696, 66], b: 'surfa', c: { b: '#8fd3ea', p: 'tigrado', q: '#3f8fd6', w: '#fff' }, q: 'Bigode salgado, vida boa!', d: 'Surfa na baía, em frente a Icaraí.' },
  { id: 'ventoleve', n: 'Vento Leve', at: [964, -132], b: 'para', c: { b: '#f4f6ff', p: 'orelhas', q: '#8f7bea', h: 'mochila' }, q: 'Daqui dá para ver o Rio todinho!', d: 'No alto do Parque da Cidade.' },
  { id: 'barqueta', n: 'Comandante Barca', at: [722, -42], b: 'para', c: { b: '#a8afbf', p: 'tigrado', q: '#6f7690', w: '#fff', h: 'bone' }, q: 'Embarque imediato, pessoal!', d: 'Espera a barca na estação de Niterói.' },
].map(c => ({ ...c, nit: 1 })));
// a turma da Zona Norte (zn) e da Zona Oeste (zo)
CATS.push(...[
  { id: 'domino', n: 'Dominó', at: [-414, -431], b: 'passeia', c: { b: '#ffffff', p: 'manchas', q: '#2b2a35', w: '#fff' }, q: 'Bati! Seis e seis!', d: 'Passeia pelo Jardim do Méier.' },
  { id: 'laje', n: 'Lajota', roof: [-453, -547], b: 'dorme', c: { b: '#e2935a', p: 'tigrado', q: '#b0602e', w: '#ffe9c9', sono: 1 }, q: 'Solzinho de laje é outra coisa.', d: 'Cochila num telhado de Cachambi. Pule nos toldos!' },
  { id: 'carretel', n: 'Carretel', at: [-628, -598], b: 'pula', c: { b: '#49c6e5', p: 'manchas', q: '#ffd447', q2: '#ff5d9d' }, q: 'Dá linha! Dá linha!', d: 'Pula atrás das pipas, no campo atrás do Parque Piedade.' },
  { id: 'vagao', n: 'Vagão', at: [-584, -503.6], b: 'para', c: { b: '#a8afbf', p: 'tigrado', q: '#6f7690', w: '#fff', h: 'bone' }, q: 'Próxima estação: cafuné!', d: 'Espera o trem na estação de Piedade.' },
  { id: 'passinho', n: 'Passinho', at: [-806, -536], b: 'danca', c: { b: '#33303f', w: '#fff', e: '#ffd447', h: 'panama' }, q: 'Dois pra lá, dois pra miau.', d: 'Dança no Baile do Viaduto, em Madureira.' },
  { id: 'pastel', n: 'Pastel de Queijo', at: [-756, -547], b: 'passeia', c: { b: '#ffd98c', w: '#fff3d0', h: 'chef' }, q: 'Crocante por fora, fofo por dentro.', d: 'Fareja as barracas do Mercadão de Madureira.' },
  { id: 'dommiau', n: 'Dom Miau Segundo', at: [-150, -563], b: 'para', c: { b: '#cf7a30', p: 'tigrado', q: '#8a4f22', w: '#fff', h: 'coroa' }, q: 'Diga ao povo que eu ronrono!', d: 'Mora no jardim do palácio, na Quinta da Boa Vista.' },
].map(c => ({ ...c, zn: 1 })), ...[
  { id: 'rasante', n: 'Rasante', at: [-338, 114], b: 'corre', c: { b: '#ff7a5c', w: '#fff', h: 'oculos' }, q: 'Pouso suave é para os fracos!', d: 'Corre em volta do alvo da asa-delta, em São Conrado.' },
  { id: 'horizonte', n: 'Horizonte', at: [-504, 157], b: 'para', c: { b: '#8fa4d8', p: 'estrelas', q: '#ffe98a', w: '#e3eaff' }, q: 'Lá longe o mar vira céu.', d: 'Olha o mar no mirante do Balanço do Infinito.' },
  { id: 'papinho', n: 'Papinho Amarelo', at: [-706, 19], b: 'para', c: { b: '#8ab04f', p: 'manchas', q: '#6b8f3a', w: '#ffd76a' }, q: 'Eu sou um jacaré. Nhac-miau!', d: 'Acha que é jacaré. Fica no píer da lagoa da Barra.' },
  { id: 'chinelo', n: 'Chinelo', at: [-645, 121], b: 'dorme', c: { b: '#f4f6ff', p: 'orelhas', q: '#49b5c9', h: 'oculos', sono: 1 }, q: 'Só saio da piscina para o lanche.', d: 'Cochila na beira da piscina de um condomínio da Barra.' },
  { id: 'mate', n: 'Mate Gelado', at: [-800, 179], b: 'cava', c: { b: '#8a5a3a', w: '#e8c27c', e: '#7bcf6a' }, q: 'Com limão, por favor!', d: 'Cava a areia da Praia da Barra.' },
  { id: 'tocha', n: 'Tocha', at: [-706, -52], b: 'passeia', c: { b: '#8fd0b4', w: '#e6fff4', h: 'coroa' }, q: 'Liberdade é escolher onde cochilar.', d: 'Passeia em volta da estátua do shopping da Barra.' },
  { id: 'turbina', n: 'Turbina', at: [-716, -117], b: 'foge', c: { b: '#e8433f', p: 'tigrado', q: '#ffffff', w: '#fff', h: 'bone' }, q: 'Vruuum! Digo, miau!', d: 'Corre pelo Kartódromo do Miau.' },
].map(c => ({ ...c, zo: 1 })), ...[
  { id: 'merengue', n: 'Merengue', at: [-4287, 67], b: 'dorme', c: { b: '#fff6e2', p: 'manchas', q: '#ffb3d2', w: '#fff', sono: 1 }, q: 'Cinco minutinhos... de açúcar...', d: 'Cochila num marshmallow, no meio do lago de chocolate da Vila dos Doces.' },
  { id: 'cintila', n: 'Cintila', at: [-4100, 90], b: 'danca', c: { b: '#d9c2ff', p: 'estrelas', q: '#ffe98a', w: '#fff', asa: 'fada' }, q: 'Eu brilho mais do que vaga-lume!', d: 'Dança lá no fundo do Bosque das Fadas.' },
  { id: 'bolha', n: 'Bolha de Sabão', at: [-4141, -95], b: 'pula', c: { b: '#8fe0e8', p: 'manchas', q: '#fff', w: '#e6fbff', h: 'laco' }, q: 'Ploc! Ploc! Ploc!', d: 'Pula na beira do Lago Cantor, do lado do castelo.' },
  { id: 'faisco', n: 'Faísco', at: [-4308, -93], b: 'para', c: { b: '#ff8a3c', p: 'tigrado', q: '#e8433f', w: '#ffe25c', asa: 'dragao' }, q: 'Sou um dragão. Miau de fogo!', d: 'Vigia os ovos no topo da Montanha do Dragão.' },
].map(c => ({ ...c, rn: 1 })));
export const rioN = () => G.save.cats.filter(id => catById[id] && !catById[id].nit && !catById[id].zn && !catById[id].zo && !catById[id].rn).length;
export const catById = Object.fromEntries(CATS.map(c => [c.id, c]));
export const STREET = ['Bolota', 'Fubá', 'Tico', 'Mingau de Milho', 'Pitanga', 'Jujuba', 'Caju', 'Fifi', 'Nino', 'Cocada', 'Tapioca', 'Pingo', 'Amora', 'Farelo', 'Rapadura', 'Dengo', 'Mel', 'Quindim', 'Biju', 'Goiaba'];
export const NPCS = [
  { id: 'jurema', n: 'Dona Jurema', at: [6, 6], ry: .6, q: ['gato', 'gato', 'pistas'], o: { s: SKINS[2], h: '#d9d6e0', hs: 'coque', c: '#8f7bea', dress: 1, p: '#fff', bolsa: 1 } },
  { id: 'nono', n: 'Seu Nonô', at: [25.6, 88], ry: 2.6, q: ['entrega', 'entrega', 'praia'], o: { s: SKINS[4], h: '#1b1822', hs: 'careca', c: '#fff6e2', p: '#2f8f5b', x: 'palha', stripe: 1, bigode: 1 } },
  { id: 'taina', n: 'Tainá', at: [38, 112], ry: 2.8, q: ['praia', 'conchas'], o: { s: SKINS[2], h: '#2a1b22', hs: 'longo', c: '#49c6e5', p: '#ff6f9f', short: 1, prancha: '#ffd447' } },
  { id: 'beto', n: 'Beto Pipa', at: [146, -190], ry: 2, q: ['pipa'], o: { s: SKINS[3], h: '#1b1822', hs: 'curto', c: '#e8433f', p: '#3f6fb5', short: 1, x: 'bone', xc: '#ffd447' } },
  { id: 'cuica', n: 'Mestra Cuíca', at: [-10, -148], ry: .4, q: ['danca'], o: { s: SKINS[4], h: '#1b1822', hs: 'black', c: '#ffb327', p: '#fff', dress: 1, x: 'flor' } },
  { id: 'kiko', n: 'Kiko', at: [-58, 116], ry: 2.6, q: ['penalti'], o: { s: SKINS[1], h: '#c98b3c', hs: 'curto', c: '#3fbf6f', p: '#fff', short: 1 } },
  { id: 'iris', n: 'Professora Íris', at: [-84.5, -68.5], ry: 1, q: ['foto'], o: { s: SKINS[3], h: '#4a2f22', hs: 'tranca', c: '#fff', p: '#b98242', slv: 1, x: 'flor', xc: '#ffd447' } },
  { id: 'gigi', n: 'Gigi Rodinha', at: [50, 84], ry: 2.9, q: ['corrida'], o: { s: SKINS[5], h: '#a34a2c', hs: 'rabo', c: '#b06bea', p: '#33303f', short: 1, x: 'oculos' } },
];
// donos das brincadeiras (j: 1)
NPCS.push(
  { id: 'zuca', j: 1, n: 'Zuca Bandeirada', at: [-702.6, -113.4], ry: -1.57, q: ['kart'], o: { s: SKINS[4], h: '#1b1822', hs: 'rabo', c: '#e8433f', p: '#fffdf6', slv: 1, x: 'bone', xc: '#ffd447', stripe: 1 } },
  { id: 'bia', j: 1, n: 'Bia Rolimã', at: [-221.6, 172.4], ry: .2, q: ['rolima'], o: { s: SKINS[4], h: '#1b1822', hs: 'black', c: '#ff5d9d', p: '#2d5fc4', short: 1, x: 'bone', xc: '#49c6e5' } },
  { id: 'soneca', j: 1, n: 'Palhaço Soneca', at: [-679, -763], ry: .4, q: ['canhao'], o: { s: SKINS[2], h: '#ff5d9d', hs: 'black', c: '#ffd447', p: '#7a55c7', nariz: 1, stripe: 1, slv: 1, x: 0 } },
  { id: 'dalva', j: 1, n: 'Capitã Dalva', at: [-181.6, 12.4], ry: 2.2, q: ['resgate'], o: { s: SKINS[4], h: '#1b1822', hs: 'coque', c: '#ff8a3c', p: '#2d3a5f', slv: 1, x: 'oculos', stripe: 1 } },
  { id: 'vivi', j: 1, n: 'Vivi Manchete', at: [14.8, 106.4], ry: -1.2, q: ['volei'], o: { s: SKINS[3], h: '#1b1822', hs: 'rabo', c: '#ff5d9d', p: '#2d7fc4', short: 1, x: 'testeira', xc: '#ffd447' } },
  { id: 'caju', j: 1, n: 'Caju', at: [54, 114], ry: 2.9, q: ['surfe'], o: { s: SKINS[2], h: '#e0a24a', hs: 'longo', c: '#ff7bb0', p: '#2d7fc4', short: 1, prancha: '#49c6e5' } },
  { id: 'leo', j: 1, n: 'Comandante Léo', at: [280.5, -229.8], ry: 3.14, q: ['argolas', 'presentes'], o: { s: SKINS[1], h: '#4a2f22', hs: 'curto', c: '#2d5fc4', p: '#33303f', slv: 1, x: 'oculos', bigode: 1 } },
  { id: 'mirela', j: 1, n: 'Guia Mirela', at: [-145, 57], ry: 1.57, q: ['trilha'], o: { s: SKINS[3], h: '#1b1822', hs: 'rabo', c: '#7bcf6a', p: '#b98242', short: 1, x: 'palha', bolsa: 1 } },
  { id: 'batatao', j: 1, n: 'Chef Batatão', at: [10.5, -32.5], ry: .3, q: ['batata'], o: { s: SKINS[5], h: '#a34a2c', hs: 'curto', c: '#ffd447', p: '#e8433f', belly: 1, bigode: 1, x: 'bone', xc: '#e8433f' } },
  { id: 'lena', j: 1, n: 'Lena Lembra', at: [-22, -3], ry: .2, q: ['memoria'], o: { s: SKINS[4], h: '#1b1822', hs: 'tranca', c: '#b06bea', dress: 1, p: '#fff', x: 'flor' } },
  { id: 'abra', j: 1, n: 'Mágico Abra', at: [24, -10], ry: -.785, q: ['caixas'], o: { s: SKINS[0], h: '#1b1822', hs: 'curto', c: '#6a4fc4', p: '#33303f', slv: 1, x: 'cartola', bigode: 1 } },
  { id: 'gelato', j: 1, n: 'Tio Gelato', at: [69.5, 6.5], ry: -.7, q: ['sorvete'], o: { s: SKINS[1], h: '#d9d6e0', hs: 'careca', c: '#ff9cc4', p: '#fff', stripe: 1, belly: 1, x: 'palha' } },
  { id: 'anzol', j: 1, n: 'Seu Anzol', at: [45.2, 146], ry: -1.57, q: ['pesca'], o: { s: SKINS[4], h: '#d9d6e0', hs: 'curto', c: '#2f8f5b', p: '#c98f58', x: 'palha', bigode: 1 } },
  { id: 'duda', j: 1, n: 'Duda Cesta', at: [153, -190], ry: 3.14, q: ['basquete'], o: { s: SKINS[3], h: '#1b1822', hs: 'black', c: '#ff8a3c', p: '#33303f', short: 1 } },
);
export const FALAS = {
  dia: ['Que dia lindo, né?', 'Viu um gato por aí?', 'Adorei seu estilo!', 'Bom diaaa!', 'Cuidado com o coco!', 'Hoje tem praia!', 'Olha o mate! Olha o biscoito!', 'Eita, que mochila engraçada!', 'Meu chapéu voou ontem.', 'Dizem que tem gato até no bonde!', 'Já foi no Pão de Açúcar?', 'Perdi meu chinelo...', 'Tem uma caixa mexendo ali!'],
  chuva: ['Corre que molha!', 'Eita, toró!', 'Meu cabelo!', 'Cadê meu guarda-chuva?', 'Depois vem arco-íris!', 'Bom para pular poça!'],
  noite: ['Boa noite!', 'Olha quantas estrelas!', 'Ouvi um miado no telhado...', 'Que lua linda!', 'Vi uma estrela cair!', 'Já jantou?'],
};
export const LUGAR = { 'Avenida Niemiau': 'Que ladeira! De um lado a montanha, do outro o mar.', 'Prainha da Encosta': 'Uma praia escondida embaixo do barranco!', 'Rocinha dos Miaus': 'Quanta casa colorida! E que vista!', 'Dois Irmiaus': 'Um irmão grandão e um irmãozinho. De pedra!', 'Avenida das Miauméricas': 'Que avenida reta e comprida! Aqui o carro embala.', 'Praia da Reserva': 'Só areia, mar e vento. Que paz!', 'Bosque da Barra': 'Quanta árvore! Dizem que de noite ele muda...', 'Recreio dos Miaus': 'Cheiro de mar e prancha para todo lado!', 'Pedra do Pontal': 'O finzinho do Rio! Dá para subir pela escadinha.', 'Lagoa de Marapendi': 'Uma lagoa bem no meio do caminho.', 'Serra da Pedra Branca': 'Atrás dessa serra acaba a página.', 'Ilha Fiscal': 'Um castelinho verde no meio do mar!', 'Túnel da Floresta': 'Miau... miau... tem eco aqui dentro!', 'Salão dos Vaga-lumes': 'Uau. Parece que as estrelas moram aqui embaixo.', 'Viaduto da Baía': 'Dá para ver a baía inteira daqui!', 'Avenida Miau Brasil': 'Que avenida comprida! Para onde será que vai?', 'Feira da Sanfona': 'Escuta a sanfona! Meu pé já está dançando.', 'Igrejinha da Pedra': 'Quantos degraus! Lá de cima deve dar para ver tudo.', 'Piscinão do Miau': 'Uma praia no meio da cidade!', 'Circo do Miau': 'Respeitável público... chegou o circo!', 'Kartódromo do Miau': 'Vrum, vrum! Escolha um kart com poder e corra contra a turma!', 'Praça do Portal': 'Gente, um mundo inteiro atrás da porta!', 'Árvore Sábia': 'Essa árvore... piscou para mim?', 'Vila dos Doces': 'As casas são de biscoito! Que cheirinho bom!', 'Bosque das Fadas': 'Shhh... tem risadinha atrás dos cogumelos.', 'Lago Cantor': 'Escuta! A água está cantarolando.', 'Montanha do Dragão': 'Fumacinha no topo... Tem dragão em casa!', 'Castelo da Rainha': 'Até o tapete é macio. Limpe as patinhas!', 'Méier': 'Rua cheia, loja aberta e cheiro de pão quentinho!', 'Cachambi': 'Olha para cima: hoje tem pipa no céu!', 'Piedade': 'Que parque gostoso! Já viu o balanço grandão?', 'Madureira': 'Aqui até o viaduto dança!', 'Parque Madureira': 'Cascata, skate e brinquedo. Por onde começar?', 'Quinta da Boa Vista': 'Um palácio com um jardim enorme!', 'Floresta da Tijuca': 'Shhh... escuta os passarinhos.', 'São Conrado': 'Tem gente descendo do céu na praia!', 'Pedra da Gávea': 'Repara bem: a pedra tem cara de gato!', 'Barra da Tijuca': 'Quanto prédio alto! E quanto espaço!', 'Praia da Barra': 'A praia mais comprida do gibi inteiro.', 'Lagoa dos Jacarés': 'Devagarinho... eles estão tomando sol.', 'Aeroporto Santos Miau': 'Atenção, passageiros: próximo voo, aventura!', 'Parque dos Arcos': 'Que parque enorme! Dá para correr até cansar.', 'Floresta de Algas': 'Uma floresta que dança debaixo d’água!', 'Galeão Miau Dourado': 'Um navio de verdade, cheio de ouro!', 'Monte dos Corais': 'Uma montanha colorida no meio do mar.', 'Fossa da Lua': 'Quem será que dorme lá embaixo?', 'Gruta da Pérola': 'Psiu... escuta o mar cantando.', 'Abismo Azul': 'Tão fundo que o sol não chega.', 'Lago dos Sapos': 'Pise nas folhas... mas não pare de pular!', 'Parque do Aterro': 'Cheirinho de mar e grama fofinha.', 'Centro': 'Quanto prédio! Dá até torcicolo.', 'Miaucanã': 'Chute a bola para o gol!', 'Porto dos Murais': 'Já viu a cidade lá do alto da roda-gigante?', 'Parquinho das Molas': 'Cada cama elástica pula mais alto que a outra!', 'Ponte Rio-Niterói': 'Treze quilômetros de vento na orelha!', 'Praia de Icaraí': 'Olha o Rio lá do outro lado da baía!', 'Campo de São Bento': 'Um parque inteirinho aceso para o Natal!', 'MAC': 'Um museu com cara de disco voador!', 'Parque da Cidade': 'Daqui de cima dá para voar!', 'Niterói': 'Terra firme do outro lado da poça!', 'Ilha dos Dinossauros': 'Ei... essa pegada é enorme!', 'Fossa do Gato': 'O mar aqui não tem fim...', 'Ilha do Tesouro': 'Terra à vista! Que ilhota misteriosa...', 'Pão de Açúcar': 'Uau! Dá para ver o gibi inteiro daqui!', 'Morro da Urca': 'Metade do caminho até o céu!', 'Gatão do Alto': 'O Gatão abre os braços para todo mundo.', 'Morro Colorido': 'Uma casinha de cada cor!', 'Lagoa das Capivaras': 'Psiu! As capivaras estão de boa.', 'Pedra da Asa': 'Coragem! Lá em cima dá para voar.', 'Floresta dos Micos': 'Quem mexeu naquela folha?', 'Praça dos Miados': 'Tudo começa e termina na praça.', 'Casa dos Gatinhos': 'Lar, doce miau.', 'Galpão do Picolé': 'Picolé de chocolate com suco de uva!', 'Feirinha': 'Pastel, fruta e gatinho escondido.', 'Praia das Ondas': 'Pé na areia, orelha no vento!', 'Arcos do Bonde': 'Lá vem o bonde amarelo!', 'Cidade': 'Enquanto isso, na cidade...', 'Mar': 'Tchibum! Boia ligada!' };

export const ACHEI = ['MIAAAU!', 'ACHOU!', 'PEGUEI!', 'ABRAÇO!', 'FOFURA!', 'RONRON!'];
// quem comanda as aventuras novas
NPCS.push(
  { id: 'marina', j: 1, n: 'Capitã Marina', at: [42.8, 150], ry: 1.57, q: ['perolas'], o: { s: SKINS[3], h: '#2a1b22', hs: 'tranca', c: '#2d5fc4', p: '#fff', stripe: 1, x: 'bone', xc: '#fff' } },
  { id: 'rex', j: 1, n: 'Doutora Rex', at: [-104, 292], ry: 3.5, q: ['ovos'], o: { s: SKINS[4], h: '#1b1822', hs: 'coque', c: '#d9b070', p: '#8a5a3a', short: 1, x: 'palha', bolsa: 1 } },
  { id: 'guga', j: 1, n: 'Guga Jet', at: [730, 62], ry: -1.57, q: ['jetski'], o: { s: SKINS[2], h: '#e0a24a', hs: 'curto', c: '#ff5d9d', p: '#2b2a38', short: 1, x: 'oculos' } },
  { id: 'fresca', j: 1, n: 'Vó Raquete', at: [748, 76], ry: -1.57, q: ['frescobol'], o: { s: SKINS[1], h: '#d9d6e0', hs: 'rabo', c: '#ffd447', p: '#ff7bb0', short: 1, x: 'bone', xc: '#fff' } },
  { id: 'noel', j: 1, n: 'Papai Noel', at: [853.4, 25], ry: 0, q: ['natal'], o: { s: SKINS[0], h: '#fff', hs: 'careca', c: '#d9363a', p: '#d9363a', slv: 1, belly: 1, x: 'noel' } },
  { id: 'clara', j: 1, n: 'Curadora Clara', at: [758, -97], ry: .5, q: ['arte'], o: { s: SKINS[4], h: '#1b1822', hs: 'black', c: '#fff', p: '#33303f', dress: 1, x: 'flor', xc: '#c77bef' } },
  { id: 'zefa', n: 'Dona Zefa', at: [95, -322], ry: -.5, q: ['gato', 'entrega', 'pistas'], o: { s: SKINS[4], h: '#d9d6e0', hs: 'black', c: '#ff7a5c', p: '#33303f', dress: 1, x: 'flor', bolsa: 1 } },
  { id: 'ferraz', n: 'Seu Ferraz', at: [898, 45], ry: -1.2, q: ['gato', 'entrega', 'pistas'], o: { s: SKINS[3], h: '#d9d6e0', hs: 'curto', c: '#2f8f5b', p: '#c98f58', x: 'palha', bigode: 1 } },
);
export const PONTOS_N = [[759, -10], [760, 100], [744, 40], [807, -4], [829, 20], [852, 84], [892, 86], [913, 40], [829, 60], [852, -4], [912, -4], [782, 60], [848, 40], [888, 12], [762, 60]];
const PONTOS_C = [[80, -308], [34, -354], [-12, -308], [126, -400], [96, -342], [172, -370], [190, -355], [57, -400], [-104, -370], [80, -400], [34, -446], [126, -446], [-20, -400], [150, -354], [172, -470]];
const PONTOS_ZN = [[-384, -423], [-430, -446], [-476, -469], [-407, -452], [-499, -446], [-430, -524], [-476, -547], [-430, -578], [-614, -446], [-591, -451], [-640, -530], [-706, -469], [-752, -452], [-775, -446], [-752, -528], [-846, -547], [-775, -581], [-150, -560], [-338, -446], [-556, -446]], PONTOS_ZO = [[-612, 120], [-662, 104], [-712, 130], [-762, 100], [-812, 120], [-862, 104], [-650, 162], [-720, 161], [-800, 162], [-880, 161], [-700, 4], [-800, 5], [-637, -46], [-712, -48], [-787, -46], [-862, -66], [-762, -84], [-700, -104]], PONTOS_SC = [[-343, 60], [-322, 76], [-364, 76], [-380, 97], [-320, 98], [-350, 112], [-300, 104], [-396, 110], [-342, 78]];
export const pontos = () => G.pl.p.x < -206 ? G.pl.p.z < -240 ? PONTOS_ZN : G.pl.p.x < -520 ? PONTOS_ZO : PONTOS_SC : G.pl.p.x > 582 ? PONTOS_N : G.pl.p.z < -282 ? PONTOS_C : PONTOS;
export const PONTOS = [[-105, 84], [-28, 106], [60, 110], [15, 14], [-69, -20], [57, 20], [99, 20], [-90, 30], [110, -70], [60, -146], [-30, -146], [-98, -40], [30, -20], [-48, 40], [78, 60], [-6, -60], [126, -4], [-100, 30], [86, 112], [-120, 108]];
// gente dos bairros novos
NPCS.push(
  { id: 'jaci', j: 1, n: 'Bióloga Jaci', at: [-710.6, .6], ry: .4, q: ['lagoa'], o: { s: SKINS[3], h: '#1b1822', hs: 'tranca', c: '#7bcf6a', p: '#b98242', short: 1, x: 'palha', bolsa: 1 } },
  { id: 'tico', j: 1, n: 'Tico Rabiola', at: [-610.4, -596], ry: .3, q: ['pipas'], o: { s: SKINS[4], h: '#1b1822', hs: 'curto', c: '#49c6e5', p: '#ff7a5c', short: 1, x: 'bone', xc: '#ffd447' } },
  { id: 'zizi', j: 1, n: 'DJ Zizi', at: [-804.4, -550.4], ry: -.8, q: ['charme'], o: { s: SKINS[5], h: '#1b1822', hs: 'black', c: '#ff5d9d', p: '#33303f', x: 'oculos', slv: 1 } },
  { id: 'ozires', n: 'Seu Ozires', at: [-393.4, -432], ry: .6, q: ['gato', 'entrega', 'pistas'], o: { s: SKINS[4], h: '#d9d6e0', hs: 'careca', c: '#2d7fc4', p: '#fff', bigode: 1, x: 'palha' } },
  { id: 'neide', n: 'Dona Neide', at: [-744, -532.6], ry: .2, q: ['gato', 'entrega', 'pistas'], o: { s: SKINS[5], h: '#1b1822', hs: 'coque', c: '#ffb327', p: '#fff', dress: 1, x: 'flor', bolsa: 1 } },
  { id: 'belinha', n: 'Bela Onda', at: [-684, 158.6], ry: 2.9, q: ['gato', 'entrega', 'pistas'], o: { s: SKINS[2], h: '#e0a24a', hs: 'longo', c: '#ff7bb0', p: '#49c6e5', short: 1, prancha: '#ffd447' } },
);
// quem comanda as brincadeiras do Reino de Nuvem (rn)
NPCS.push(
  { id: 'confeito', j: 1, rn: 1, n: 'Chef Confeito', at: [-4259.6, 45.4], ry: -.5, q: ['doces'], o: { s: SKINS[4], h: '#ff9cc4', hs: 'curto', c: '#fff6fb', p: '#c9753a', belly: 1, bigode: 1, slv: 1, x: 'chef' } },
  { id: 'brasa', j: 1, rn: 1, n: 'Guardiã Brasa', at: [-4302.6, -79.4], ry: .75, q: ['dragao'], o: { s: SKINS[3], h: '#ff8a3c', hs: 'tranca', c: '#5fb85c', p: '#8a5a3a', slv: 1, x: 'capa', xc: '#e8433f' } },
  { id: 'lumi', j: 1, rn: 1, n: 'Fada Lumi', at: [-4111, 50.4], ry: -1, q: ['fadas'], o: { s: SKINS[5], h: '#ffd447', hs: 'longo', c: '#a77bff', dress: 1, p: '#fff', x: 'flor', xc: '#ff5d9d' } },
  { id: 'coaxo', j: 1, rn: 1, n: 'Maestro Coaxo', at: [-4096.4, -25], ry: -1.1, q: ['nenufar'], o: { s: '#8fd07a', h: '#4f9a3f', hs: 'careca', c: '#33303f', p: '#33303f', slv: 1, belly: 1, x: 'cartola' } },
);
