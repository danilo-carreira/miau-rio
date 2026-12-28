// O botão "Instalar o jogo" da capa. Cada navegador tem um caminho: o Chrome abre a janela dele; os outros (e o Chrome antes de liberar) mostram o passo a passo.
const $ = q => document.querySelector(q), bot = $('#bApp'), txt = bot.querySelector('b'), sub = bot.querySelector('small'), UA = navigator.userAgent;
const tem = v => { try { if (v !== undefined) localStorage.miauApp = v; return +localStorage.miauApp || 0; } catch (e) { return 0; } };
const emApp = matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches || navigator.standalone;
const iphone = /iP(hone|ad|od)/.test(UA), dentro = /; wv\)|FBAN|FBAV|Instagram|Line\//.test(UA), samsung = /SamsungBrowser/.test(UA), android = /Android/.test(UA);
let feito = 0, aberta = null; // feito: 1 já instalado · 2 instalando agora

function rotulo() { txt.textContent = feito === 1 ? 'Já está instalado!' : feito ? 'Instalando...' : 'Instalar o jogo'; sub.textContent = feito === 1 ? 'Abra pelo ícone no celular' : feito ? 'O ícone já aparece no celular' : 'Vira app e abre sem internet'; }
const no = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; };
const fecha = () => { if (aberta) aberta.remove(); aberta = null; };
function tela(titulo, corpo, botoes) {
  fecha(); const v = no('div'), d = no('div'), im = no('img'); v.id = 'como'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', titulo); im.src = 'img/app-192.png'; im.alt = ''; d.append(im, no('h2', titulo));
  for (const c of corpo) if (Array.isArray(c)) { const o = no('ol'); for (const p of c) { const li = no('li'), s = no('span'); p.split('*').forEach((t, i) => s.append(i % 2 ? no('b', t) : t)); li.append(s); o.append(li); } d.append(o); } else d.append(no('p', c));
  for (const [t, f, c] of [...botoes, ['Fechar', fecha]]) { const b = no(typeof f === 'string' ? 'a' : 'button', t, 'bt' + (c ? ' ok' : '')); if (typeof f === 'string') b.href = f; else { b.type = 'button'; b.onclick = f; } d.append(b); }
  v.onclick = e => { if (e.target === v) fecha(); }; v.append(d); $('#jogo').append(v); aberta = v;
}
const chrome = () => ['Abrir no Chrome', `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`, 1];
function ensina() {
  if (feito === 1) return tela('Já está instalado!', ['Procure este ícone na tela ou na lista de apps do celular.', 'Não achou? Desinstale o Miau, Rio! nas configurações do celular e volte aqui.'], []);
  if (iphone) return tela('Instalar no iPhone', [['Toque em *Compartilhar* (o quadrado com a seta)', 'Toque em *Adicionar à Tela de Início*', 'Toque em *Adicionar*']], []);
  if (dentro) return tela('Abra no navegador', ['Este link abriu dentro de outro app, e aqui não dá para instalar.'], [chrome()]);
  if (samsung) return tela('Instalar o jogo', [['Toque no menu *≡*, no canto da tela', 'Toque em *Adicionar página a*', 'Escolha *Tela inicial*'], 'Pelo Chrome também funciona:'], [chrome()]);
  tela('Instalar o jogo', [['Toque nos três pontinhos *⋮*, no alto da tela', 'Toque em *Adicionar à tela inicial*', 'Toque em *Instalar*'], 'Se no menu aparecer "Abrir Miau, Rio!", o jogo já está instalado.'], []);
}
async function instala() {
  const p = window.__pede; if (!p || feito) return ensina();
  window.__pede = null; fecha(); try { p.prompt(); if ((await p.userChoice).outcome !== 'accepted') return; feito = 2; } catch (e) { return ensina(); } rotulo();
}
bot.onclick = instala;
// o navegador liberou: o botão passa a abrir a janela dele, e quem estava lendo o passo a passo ganha o atalho
addEventListener('podeInstalar', () => { feito = 0; tem(0); bot.hidden = false; rotulo(); if (aberta) tela('Pronto, dá para instalar!', ['Toque no botão azul e confirme.'], [['Instalar agora', instala, 1]]); });
addEventListener('appinstalled', () => { tem(1); feito = 1; rotulo(); });
if (emApp) tem(1); else if (top === self) {
  if (window.__pede || matchMedia('(pointer:coarse)').matches) bot.hidden = false;
  if (navigator.getInstalledRelatedApps && android) navigator.getInstalledRelatedApps().then(L => { if (L.length && !window.__pede) { feito = 1; tem(1); rotulo(); } }).catch(() => { }); else if (tem() && !window.__pede) { feito = 1; rotulo(); }
}
