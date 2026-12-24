// Guarda o app no aparelho para abrir rápido e funcionar sem internet.
// Sempre tenta a rede primeiro, assim os dados novos aparecem assim que publicados.
const CACHE = 'bagaco-v122';
const ESPERA = 6000;   // sinal ruim no campo: depois disso, abre com o que está guardado no aparelho
let fraco = 0;         // hora em que a rede demorou demais: por 30 s os outros arquivos quase não esperam
// sem repetir arquivo na lista: addAll falha inteiro com um item repetido e o app fica sem o modo offline
const FILES = ['./', './index.html', './style.css', './app.js', './features.js', './data.js', './manual.js', './conteudo.js', './site.js', './posicoes.js', './diretoria.js', './simulador.js', './sumulas.js', './avisos.js', './instalar.js', './extras.js', './final-fifa.js', './perfil.js', './presenca.js', './formularios.js', './historia.js', './historia.css', './rostos.js', './img/logo-topo.webp', './fontes/montserrat.woff2', './fontes/roboto.woff2', './manifest.json', './icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // 'no-cache' confere com o servidor se o arquivo mudou; sem isso o navegador usa a cópia dele por até 10 minutos
  // e mistura arquivos velhos e novos logo depois de uma publicação
  let chegou = false;
  const rede = fetch(e.request, { cache: 'no-cache' }).then(async r => {
    if (!r.ok) { chegou = true; return r; }
    // só conta como chegada depois do arquivo inteiro: com sinal ruim o começo vem logo e o resto demora
    const corpo = await r.arrayBuffer();
    chegou = true;
    const ini = { status: r.status, statusText: r.statusText, headers: new Headers(r.headers) };
    // e a aba aberta também não pode reaproveitar a cópia da memória sem passar por aqui
    ini.headers.set('cache-control', 'no-cache');
    e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, new Response(corpo.slice(0), ini))).catch(() => {}));
    return new Response(corpo, ini);
  });
  e.waitUntil(rede.catch(() => {}));   // mesmo abrindo com o guardado, termina de baixar para a próxima vez
  const guardado = () => caches.match(e.request, { ignoreSearch: true });
  const demora = new Promise(ok => setTimeout(ok, Date.now() - fraco < 30000 ? 300 : ESPERA)).then(guardado).then(r => { if (r && !chegou) fraco = Date.now(); return r || rede; });
  e.respondWith(Promise.race([rede, demora]).catch(async () => (await guardado()) || Response.error()));
});
