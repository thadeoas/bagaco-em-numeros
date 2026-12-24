// Guarda o app no aparelho para abrir rápido e funcionar sem internet.
// Sempre tenta a rede primeiro, assim os dados novos aparecem assim que publicados.
const CACHE = 'bagaco-v126';
const ESPERA = 6000;   // sinal ruim no campo: depois disso, abre com o que está guardado no aparelho
let fraco = 0;         // hora em que a rede demorou demais: por 30 s os outros arquivos quase não esperam
// sem repetir arquivo na lista: addAll falha inteiro com um item repetido e o app fica sem o modo offline
const FILES = ['./', './index.html', './style.css', './app.js', './features.js', './data.js', './manual.js', './conteudo.js', './site.js', './posicoes.js', './diretoria.js', './simulador.js', './sumulas.js', './avisos.js', './instalar.js', './extras.js', './final-fifa.js', './perfil.js', './presenca.js', './notificacoes.js', './formularios.js', './imagens.js', './historia.js', './historia.css', './rostos.js', './img/logo-topo.webp', './fontes/montserrat.woff2', './fontes/roboto.woff2', './manifest.json', './icon-192.png'];
// só troca de versão com tudo baixado: se a rede cair no meio, a versão guardada continua valendo e o navegador tenta de novo depois
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  // quem já abriu a Área da Diretoria continua abrindo sem internet
  const cofre = await caches.match('./diretoria.bin');
  if (cofre) await c.add(new Request('./diretoria.bin', { cache: 'reload' })).catch(() => c.put('./diretoria.bin', cofre));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'bagaco-notif').map(k => caches.delete(k))))); self.clients.claim(); });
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

// ---------- Notificações (app/notificacoes.js inscreve o aparelho; presenca/avisos.gs manda o toque, sem texto) ----------
// O texto sai do notificacoes.json publicado com o app. No cache "bagaco-notif" ficam os times escolhidos e o que já apareceu.
const notif = {
  ler: async () => { try { return await (await (await caches.open('bagaco-notif')).match('./notif')).json(); } catch { return { times: [], vistos: [] }; } },
  gravar: async o => (await caches.open('bagaco-notif')).put('./notif', new Response(JSON.stringify(o))),
};
async function mostrarNovidades() {
  const op = { icon: './icon-192.png', badge: './icon-192.png', lang: 'pt-BR' };
  let mostrou = 0;
  try {
    const n = await (await fetch('./notificacoes.json?h=' + Date.now(), { cache: 'no-store' })).json(), eu = await notif.ler();
    const hoje = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    const avisos = n.avisos.filter(a => a.desde <= hoje && hoje <= a.ate), times = eu.times.filter(t => n.clubes.includes(t));
    const novas = avisos.flatMap(a => times.length ? times.map(t => a.t[t]).filter(Boolean) : [a]).filter(x => !eu.vistos.includes(x.k));
    for (const x of new Map(novas.map(x => [x.tag, x])).values()) { await self.registration.showNotification(x.titulo, { ...op, body: x.corpo, tag: x.tag, renotify: true, data: x.url }); mostrou++; }
    await notif.gravar({ ...eu, vistos: [...new Set([...eu.vistos, ...avisos.flatMap(a => [a.k, ...Object.values(a.t).map(x => x.k)])])].slice(-200) });
  } catch {}
  // o celular exige mostrar algo a cada toque; sem internet ou sem o arquivo novo, vai o texto geral
  if (!mostrou) await self.registration.showNotification('Novidade no Bagaço em Números', { ...op, body: 'Toque para ver os jogos.', tag: 'geral', data: '#/jogos' });
}
self.addEventListener('push', e => e.waitUntil(mostrarNovidades()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data || '#/', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => {
    const c = l.find(x => x.url.startsWith(self.registration.scope));
    if (!c) return self.clients.openWindow(url);
    await c.focus().catch(() => {}); c.postMessage({ abrir: url });
  }));
});
