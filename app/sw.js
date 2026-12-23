// Guarda o app no aparelho para abrir rápido e funcionar sem internet.
// Sempre tenta a rede primeiro, assim os dados novos aparecem assim que publicados.
const CACHE = 'bagaco-v109';
// sem repetir arquivo na lista: addAll falha inteiro com um item repetido e o app fica sem o modo offline
const FILES = ['./', './index.html', './style.css', './app.js', './features.js', './data.js', './manual.js', './conteudo.js', './site.js', './posicoes.js', './diretoria.js', './simulador.js', './sumulas.js', './avisos.js', './extras.js', './impacto.js', './final-fifa.js', './perfil.js', './vestiario.js', './rostos.js', './img/logo.png', './manifest.json', './icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
