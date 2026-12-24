/* Notificação no celular quando sai resultado ou a escala da rodada (#/notificacoes).
   O aparelho se inscreve na planilha da presença (presenca/avisos.gs), que guarda só o endereço de entrega criado pelo
   navegador e os times escolhidos. Quem monta o texto é o sw.js, com o notificacoes.json publicado junto com o app. */
(() => {
const LIGADA = false;   // true só depois de instalar presenca/avisos.gs e executar ligarNotificacoes
const B = window.BG, { $, esc, cname, matches, fmtDate, PAGES } = B;
const K = 'bagaco-notif', ligada = () => LIGADA && !!B.planilha;
const ler = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } };   // { fim: endereço, times: [] }
const gravar = v => { try { v ? localStorage.setItem(K, JSON.stringify(v)) : localStorage.removeItem(K); } catch {} };
const suporta = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const naTela = () => location.hash.startsWith('#/notificacoes');
class Aviso extends Error {}
const prazo = (p, t, ms = 15000) => Promise.race([p, new Promise((_, f) => setTimeout(() => f(new Aviso(t)), ms))]);
const registro = () => prazo(navigator.serviceWorker.ready, 'O app ainda está terminando de abrir. Feche, abra de novo e tente outra vez.');

const times = () => B.presenca.timesDoApp();
// times em que o dono do perfil está no semestre (Sênior, Master ou os dois)
const meusTimes = () => { const p = B.eu?.(); return p ? times().filter(t => B.timeNoSemestre(p, B.seasons[0], t.cat) === t.c).map(t => t.c) : []; };

async function pedir(corpo) {
  const ctl = new AbortController(), fim = setTimeout(() => ctl.abort(), 30000);
  try {
    const r = await (await fetch(B.planilha + (corpo ? '' : '?notificacoes=1'), corpo ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), signal: ctl.signal } : { signal: ctl.signal })).json();
    if (!r.ok) throw new Aviso('Não deu certo: ' + r.erro + '.');
    return r;
  } catch (e) { throw e instanceof Aviso ? e : new Aviso('Sem conexão. Tente de novo.'); } finally { clearTimeout(fim); }
}
async function permissao() {
  const r = await Notification.requestPermission();
  if (r !== 'granted') throw new Aviso(r === 'denied' ? 'As notificações estão bloqueadas para este app. Libere nos ajustes do celular e tente de novo.' : 'Falta tocar em Permitir.');
}
// o que já está publicado conta como visto: a primeira notificação é a próxima novidade
async function guardarNoSW(ts) {
  const c = await caches.open(K), antes = await c.match('./notif').then(r => r?.json()).catch(() => null);
  let vistos = antes?.vistos || [];
  if (!antes) try { const n = await (await fetch('notificacoes.json')).json(), hoje = B.hoje(); vistos = n.avisos.filter(a => a.desde <= hoje).flatMap(a => [a.k, ...Object.values(a.t).map(x => x.k)]); } catch {}
  await c.put('./notif', new Response(JSON.stringify({ times: ts, vistos })));
}
async function ligar(ts) {
  await permissao();   // primeiro: o iPhone só mostra o pedido logo depois do toque
  const reg = await registro(), { chave } = await pedir();
  let s = await reg.pushManager.getSubscription();
  const igual = k => k && btoa(String.fromCharCode(...new Uint8Array(k))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === chave;
  if (s && !igual(s.options?.applicationServerKey)) { await s.unsubscribe(); s = null; }
  if (!s) try { s = await prazo(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) }), 'O celular demorou para responder. Tente de novo.', 30000); }
  catch (e) { throw e instanceof Aviso ? e : new Aviso('Este navegador não deixou ligar as notificações.'); }
  await guardarNoSW(ts);
  await pedir({ acao: 'avisar', endereco: s.endpoint, times: ts });
  const velho = ler()?.fim; if (velho && velho !== s.endpoint) pedir({ acao: 'desavisar', endereco: velho }).catch(() => {});
  gravar({ fim: s.endpoint, times: ts });
}
async function desligar() {
  const s = await (await registro()).pushManager.getSubscription(), fim = s?.endpoint || ler()?.fim;
  if (s) await s.unsubscribe();   // já para de chegar, mesmo sem conexão com a planilha
  gravar(null); await caches.delete(K);
  if (fim) await pedir({ acao: 'desavisar', endereco: fim }).catch(() => {});
}
async function exemplo() {
  await permissao();
  const d = matches.filter(m => m.fin).map(m => m.date).sort().at(-1), l = matches.filter(m => m.fin && m.date === d).sort((a, b) => a.time.localeCompare(b.time));
  await (await registro()).showNotification(`Resultados de ${fmtDate(d)}`, { body: l.map(m => `${B.curto(cname(m.home))} ${m.hs} x ${m.as} ${B.curto(cname(m.away))}`).join('\n'), icon: 'icon-192.png', badge: 'icon-192.png', lang: 'pt-BR', tag: 'exemplo', data: '#/jogos' });
}

PAGES.notificacoes = () => {
  const eu = ler(), ativa = !!eu && suporta() && Notification.permission === 'granted';
  const todos = times(), validos = (eu ? eu.times : meusTimes()).filter(c => todos.some(t => t.c === c)), virou = ativa && eu.times.length > 0 && !validos.length;
  const cats = [...new Set(todos.map(t => t.cat))];
  const semSuporte = iphone() && !B.instalado?.()
    ? '<div class="card sec"><h2>No iPhone, instale o app antes</h2><p>A Apple só libera notificações para o app que está na tela de início. Instale, abra pelo ícone e volte aqui.</p><a class="btn on" href="#/instalar">Ver como instalar</a></div>'
    : `<div class="card sec"><p>${iphone() ? 'As notificações precisam do iOS 16.4 ou mais novo. Atualize o iPhone e tente de novo.' : 'Este navegador não recebe notificações. No Android, abra o app pelo Chrome.'}</p></div>`;
  $('#app').innerHTML = `<div class="muted small"><a href="#/mais">Mais</a> ›</div>
    <div class="hero"><div><h1>Notificações</h1><div class="muted">Receba no celular os resultados da rodada e a escala dos próximos jogos.</div></div></div>
    ${!suporta() ? semSuporte : `${ligada() ? `<form class="card sec nt" id="nt">
      <h2>${ativa ? 'Ligadas neste aparelho' : 'De quais jogos?'}</h2>
      ${virou ? '<p>O semestre mudou e os times também. Por enquanto você recebe de todos os jogos. Escolha o seu time novo.</p>' : ''}
      <label class="nt__o"><input type="radio" name="q" value="todos" ${validos.length ? '' : 'checked'}> Todos os jogos</label>
      <label class="nt__o"><input type="radio" name="q" value="meus" ${validos.length ? 'checked' : ''}> Só dos times que eu escolher</label>
      <div id="ntT" ${validos.length ? '' : 'hidden'}>${cats.map(cat => `<fieldset><legend>${esc(cat)}</legend>${todos.filter(t => t.cat === cat).map(t => `<label class="nt__o"><input type="checkbox" name="t" value="${esc(t.c)}" ${validos.includes(t.c) ? 'checked' : ''}> ${esc(cname(t.c))}</label>`).join('')}</fieldset>`).join('')}</div>
      <div class="nt__b"><button class="btn on">${ativa ? 'Salvar escolha' : 'Ligar notificações'}</button>${ativa ? '<button type="button" class="btn" id="ntOff">Desligar</button>' : ''}</div>
      </form>` : '<div class="card sec"><p>As notificações ainda não foram ligadas. Por enquanto, dá para ver um exemplo.</p></div>'}
      <p id="ntM" class="nt__m" role="status"></p>
      <div class="card sec"><p>O exemplo aparece só neste aparelho.</p><button type="button" class="btn" id="ntEx">Ver um exemplo</button></div>`}
    <p class="muted small">Chegam entre 8h e 22h, depois que os dados são publicados no app. Não pedimos nome nem telefone, e você desliga quando quiser.</p>`;
  const diz = t => { const m = $('#ntM'); if (m && naTela()) m.textContent = t; };
  const fazer = async (f, certo) => {
    const bs = [...document.querySelectorAll('#app button')]; bs.forEach(b => b.disabled = true); diz('Só um instante…');
    let t = certo; try { await f(); } catch (e) { t = e instanceof Aviso ? e.message : 'Não deu certo. Tente de novo.'; }
    bs.forEach(b => b.disabled = false); if (naTela()) { if (t === certo) PAGES.notificacoes(); diz(t); }
  };
  if ($('#ntEx')) $('#ntEx').onclick = () => fazer(exemplo, 'Pronto. Olhe as notificações do celular.');
  if ($('#ntOff')) $('#ntOff').onclick = () => fazer(desligar, 'Notificações desligadas neste aparelho.');
  const f = $('#nt'); if (!f) return;
  f.onchange = () => { $('#ntT').hidden = f.q.value !== 'meus'; };
  f.onsubmit = e => {
    e.preventDefault();
    const ts = f.q.value === 'meus' ? [...f.querySelectorAll('[name=t]:checked')].map(x => x.value) : [];
    if (f.q.value === 'meus' && !ts.length) return diz('Escolha pelo menos um time.');
    if (ts.length > 6) return diz('Escolha até 6 times.');
    fazer(() => ligar(ts), ativa ? 'Escolha salva.' : 'Notificações ligadas. Você recebe a próxima novidade.');
  };
};

// link no Mais, só depois de ligada
const origMais = PAGES.mais;
PAGES.mais = (...a) => {
  origMais(...a); if (!ligada()) return;
  document.querySelector('#app .hero')?.insertAdjacentHTML('afterend', `<div class="menu sec"><a class="menu__i" href="#/notificacoes"><i>🔔</i><span>Notificações<small>${ler() ? 'Ligadas neste aparelho' : 'Resultado e escala no celular'}</small></span><b>›</b></a></div>`);
};

if (suporta()) {
  // toque na notificação com o app já aberto
  navigator.serviceWorker.addEventListener('message', e => { const u = e.data?.abrir; if (u && u.startsWith(location.origin + location.pathname)) location.hash = new URL(u).hash; });
  // o navegador às vezes troca o endereço de entrega sozinho: ao abrir o app, manda o novo
  const eu = ler();
  if (eu && ligada() && Notification.permission === 'granted') navigator.serviceWorker.ready.then(r => r.pushManager.getSubscription()).then(s => { if (!s || s.endpoint !== eu.fim) return ligar(eu.times); }).catch(() => {});
}
})();
