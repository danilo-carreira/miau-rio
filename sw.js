// Deixa o jogo abrir sem internet. Com rede, vale sempre a versão nova; sem rede (ou com rede muito lenta), a última que abriu inteira.
const C = 'miau-rio'; let rede = true; // decidido a cada abertura, para nunca misturar arquivo novo com velho
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const guarda = async (c, u, r) => { if (r.ok) await c.put(u, r.clone()); return r; };
async function abre(url) { // a página do jogo
  const c = await caches.open(C), tem = await c.match(url, { ignoreSearch: true }), nova = fetch(url, { cache: 'no-cache' }).then(r => guarda(c, url, r));
  if (!tem) { rede = true; return nova; }
  const r = await Promise.race([nova.catch(() => null), new Promise(ok => setTimeout(ok, 4000, null))]); rede = !!(r && r.ok); return rede ? r : tem;
}
async function peca(q, daqui) { // desenhos, código, letras
  const c = await caches.open(C), tem = await c.match(q.url); if (tem && !(daqui && rede)) return tem;
  try { const r = await guarda(c, q.url, await fetch(q.url, daqui ? { cache: 'no-cache' } : {})); return r.ok || !tem ? r : tem; } catch (e) { if (tem) return tem; throw e; }
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), daqui = u.origin === location.origin;
  if (q.method !== 'GET' || !daqui && !/(^|\.)(jsdelivr\.net|unpkg\.com|googleapis\.com|gstatic\.com)$/.test(u.hostname)) return;
  e.respondWith(q.mode === 'navigate' ? abre(u.origin + u.pathname) : peca(q, daqui));
});
// na primeira visita a página já tinha baixado tudo antes deste arquivo existir: ela manda a lista do que usou
self.addEventListener('message', e => e.waitUntil((async () => { const c = await caches.open(C); await Promise.all(e.data.map(async u => { if (!await c.match(u)) await guarda(c, u, await fetch(u)); })); })()));
