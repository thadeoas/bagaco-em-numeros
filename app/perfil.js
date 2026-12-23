/* Meu perfil (o associado escolhe quem é e o Início abre com os números dele) e
   Retrospectiva do ano (cartão de cada jogador para mandar no WhatsApp).
   A escolha fica só no aparelho (localStorage); nada é enviado. */
(() => {
const B = window.BG, { $, esc, pname, pcurto, cname, fmtDate, pct, dec, matches, PI, PAGES, aggregate, resultFor, seasons, CATS } = B;
const EU_K = 'bagaco-eu', CONVITE_K = 'bagaco-eu-convite';
const ler = k => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };
const NAO_GUARDOU = 'Este aparelho não deixou guardar a escolha. Veja se o navegador está em modo anônimo ou bloqueando dados de sites.';
const eu = () => { const p = ler(EU_K); return p && Object.hasOwn(PI, p) ? p : null; };
B.eu = eu;

const enc = encodeURIComponent;
const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f'´`’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// busca: cada palavra digitada tem de aparecer no nome, em qualquer ordem, sem acento nem hífen
B.achaNome = (nome, busca) => { const n = norm(nome), ps = norm(busca).split(' ').filter(Boolean); return ps.length > 0 && ps.every(p => n.includes(p)); };
const clubeDe = a => a.side === 'h' ? a.m.home : a.m.away, advDe = a => a.side === 'h' ? a.m.away : a.m.home;
const ordem = (a, b) => (a.m.date + a.m.time).localeCompare(b.m.date + b.m.time);
const jogosDe = (p, f) => (PI[p]?.apps || []).filter(a => f(a.m) && resultFor(a.m, a.side)).sort(ordem);
const ehGoleiro = p => B.mainPos(p) === 'Goleiro';
// gols sofridos só dos jogos em que ele foi o goleiro computado (j pode ser menor que o total de jogos, ou zero)
const goleiro = (p, f) => B.keeperStats(f).find(r => r.p === p) || { j: 0, gs: '–', cs: '–' };
const sofridos = (g, j) => (g.gs === 1 ? 'gol sofrido' : 'gols sofridos') + (g.j === j || !g.j ? '' : `\nem ${pl(g.j, 'jogo', 'jogos')} no gol`);
// time dele na época de um jogo: uma bolsa isolada não muda o time
const timeEm = (p, a) => B.timeNoSemestre(p, a.m.season, a.m.cat);
// só fotos guardadas no app: servem sem internet e podem entrar na imagem do cartão
const fotoDe = p => { const r = (window.BAGACO_ROSTO || {})[p], f = B.D.F?.[p]?.f; return r ? 'rostos/' + r : f && !/^https?:/.test(f) ? f : null; };
const iniciais = p => pcurto(p).split(/[^\p{L}\d]+/u).filter(Boolean).map(x => x[0]).slice(0, 2).join('').toUpperCase();
const foto = (p, c) => fotoDe(p) ? `<img class="${c}" src="${esc(fotoDe(p))}" alt="">` : `<span class="${c} eu__ini" aria-hidden="true">${esc(iniciais(p))}</span>`;
const curto = c => B.curto(cname(c));
const semCurto = s => s.replace(/^\d{4}-/, '').replace('sem', 'semestre');

// ---------- Meu perfil: escolher quem sou ----------
const opcoes = B.allPlayers().map(p => ({ p, k: norm(pname(p)), ult: jogosDe(p, () => true).at(-1) })).filter(o => o.ult);
const recentes = opcoes.slice().sort((a, b) => b.ult.m.season.localeCompare(a.ult.m.season) || a.k.localeCompare(b.k));
// lista com busca; "ir" recebe o jogador tocado; "menos" fica fora da lista
function escolher(box, ir, menos) {
  box.innerHTML = `<input class="eu__q" type="search" placeholder="Digite o nome ou o apelido" autocomplete="off" aria-label="Procurar jogador"><div class="eu__l"></div>`;
  const inp = box.querySelector('input'), l = box.querySelector('.eu__l');
  const pinta = () => {
    const v = norm(inp.value), r = v ? recentes.filter(o => o.p !== menos && B.achaNome(o.k, v)) : [];
    l.innerHTML = r.slice(0, 20).map(o => `<button type="button" class="eu__o" data-p="${esc(o.p)}">${foto(o.p, 'eu__m')}<span><b>${esc(pname(o.p))}</b><small>${esc(cname(timeEm(o.p, o.ult)))}, ${esc(o.ult.m.cat)}, ${esc(o.ult.m.season)}</small></span></button>`).join('')
      || (v ? '<p class="muted small">Ninguém com esse nome. Tente o apelido que aparece na súmula.</p>' : '');
  };
  inp.oninput = pinta;
  l.onclick = e => { const b = e.target.closest('[data-p]'); if (b) ir(b.dataset.p); };
}
B.escolher = escolher;
PAGES.eu = () => {
  const p = eu();
  $('#app').innerHTML = `<div class="hero"><div><h1>Meu perfil</h1><div class="muted">Escolha quem é você e o Início passa a abrir com os seus números. A escolha fica só neste aparelho.</div></div></div>
    ${p ? `<div class="card sec eu__atual">${foto(p, 'eu__m')}<span>Você está como <a href="#/jogador/${enc(p)}"><b>${esc(pname(p))}</b></a></span><button class="btn" id="euSair">Não sou eu</button></div>` : ''}
    <div class="card sec"><h2>${p ? 'Trocar' : 'Quem é você?'}</h2><div id="euBusca"></div><p class="small" id="euAviso" role="alert"></p></div>`;
  escolher($('#euBusca'), q => { if (gravar(EU_K, q)) location.hash = '#/'; else $('#euAviso').textContent = NAO_GUARDOU; });
  if (p) $('#euSair').onclick = () => { gravar(EU_K, null); PAGES.eu(); };
};

// ---------- Comparar: escolher digitando o nome, em vez de uma lista com centenas ----------
const comparar = PAGES.comparar;
PAGES.comparar = q => {
  const val = k => { const p = q.get(k); return p && Object.hasOwn(PI, p) ? p : ''; };
  const a = q.has('a') ? val('a') : eu() || '', b = val('b');
  comparar(new URLSearchParams({ a, b }));
  const caixa = $('#ca')?.closest('.filters'); if (!caixa) return;
  const ir = (x, y) => { location.hash = `#/comparar?a=${enc(x)}&b=${enc(y)}`; };
  const lado = (p, k) => `<div class="card cmp__p">${p ? `${foto(p, 'eu__m')}<a href="#/jogador/${enc(p)}"><b>${esc(pname(p))}</b></a><button class="btn" data-tira="${k}" aria-label="Trocar ${esc(pname(p))}">Trocar</button>` : `<div class="cmp__q" data-lado="${k}"></div>`}</div>`;
  caixa.outerHTML = `<div class="cmp__2 sec">${lado(a, 'a')}${lado(b, 'b')}</div>`;
  if (!a || !b) $('#app .empty').textContent = a || b ? 'Falta escolher um jogador.' : 'Escolha dois jogadores.';
  $('#app').querySelectorAll('[data-lado]').forEach(x => escolher(x, p => x.dataset.lado === 'a' ? ir(p, b) : ir(a, p), x.dataset.lado === 'a' ? b : a));
  $('#app').querySelectorAll('[data-tira]').forEach(x => x.onclick = () => x.dataset.tira === 'a' ? ir('', b) : ir(a, ''));
};

// ---------- Meu perfil: cartão no Início ----------
function cartaoInicio(p) {
  const sem = seasons[0], noSem = m => m.season === sem, js = jogosDe(p, noSem), s = aggregate(p, noSem);
  const todos = jogosDe(p, () => true), ult = todos.at(-1), ano = ult.m.date.slice(0, 4);   // em janeiro a retrospectiva ainda é a do ano que passou
  const num = (v, l) => `<div><b class="num">${v}</b><span>${l}</span></div>`;
  const g = ehGoleiro(p) ? goleiro(p, noSem) : null;
  // times dele no semestre, um por categoria
  const times = {}; for (const a of js) times[a.m.cat] = timeEm(p, a);
  // antes do primeiro jogo dele no semestre: o elenco publicado no site
  for (const [c, l] of Object.entries(B.D.EL || {})) { const k = B.D.C[c]?.[1]; if (k && !times[k] && l.includes(p) && matches.some(m => m.season === sem && (m.home === c || m.away === c))) times[k] = c; }
  const meus = Object.values(times);
  const prox = matches.filter(m => !m.fin && m.date >= B.hoje() && (meus.includes(m.home) || meus.includes(m.away))).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  // cartões só importam enquanto o time dele tem jogo pela frente
  const cart = prox ? B.cartoes(sem).flatMap(c => [
    ...c.susp.filter(x => x.p === p && (x.jul || times[c.cat])).map(x => `${x.cumprida ? 'Expulso' : 'Suspenso'} na ${c.cat} (${x.motivo})${B.situacaoSusp(x) ? ': ' + B.situacaoSusp(x) : ''}`), ...c.pend.filter(x => x.p === p).map(() => `Pendurado na ${c.cat}, com 4 amarelos`)]) : [];
  const campeao = (B.titles[p] || []).filter(r => r.season === sem);
  const jogo = (m, t) => `<a class="eu__jogo" href="#/jogo/${enc(m.id)}"><span>${t}</span><b>${B.badge(m.home)} ${esc(curto(m.home))} ${m.fin ? `${m.hs} × ${m.as}` : '×'} ${esc(curto(m.away))} ${B.badge(m.away)}</b><span>${fmtDate(m.date)}${m.fin ? '' : ', ' + esc(m.time)}</span></a>`;
  return `<section class="card eu" aria-label="Meu perfil">
    <div class="eu__topo">${foto(p, 'eu__f')}<div><h2><a href="#/jogador/${enc(p)}">${esc(pcurto(p))}</a></h2>
      <div class="muted small">${meus.length ? Object.entries(times).map(([c, t]) => `${esc(cname(t))} ${esc(c)}`).join(' e ') + ', ' + esc(semCurto(sem)) : `Último jogo em ${fmtDate(ult.m.date)}, pelo ${esc(cname(timeEm(p, ult)))}`}</div>
      ${campeao.length ? `<div class="eu__camp">Campeão ${campeao.map(r => 'da ' + esc(r.cat)).join(' e ')}</div>` : ''}</div>
      <a class="eu__troca" href="#/eu">Trocar</a></div>
    ${js.length ? `<div class="eu__n">${num(s.j, s.j === 1 ? 'jogo' : 'jogos')}${g ? (g.j ? num(g.gs, sofridos(g, s.j)) : num(0, 'jogos contados no gol')) : num(s.g, s.g === 1 ? 'gol' : 'gols')}${num(pct(s.pts, 3 * s.j), 'aproveitamento')}${num(`${s.y}/${s.r}`, 'amarelos / vermelhos')}</div>` : ''}
    ${todos.length > js.length ? `<div class="muted small" style="margin-bottom:8px">Desde ${todos[0].m.date.slice(0, 4)}: ${pl(todos.length, 'jogo', 'jogos')}${g ? '' : ` e ${pl(aggregate(p).g, 'gol', 'gols')}`}</div>` : ''}
    ${cart.map(c => `<div class="eu__cart">${esc(c)}</div>`).join('')}
    ${prox ? jogo(prox, 'Próximo jogo') : js.length ? jogo(ult.m, 'Último jogo') : ''}
    <div class="eu__b"><a class="btn" href="#/jogador/${enc(p)}">Minha ficha</a>${ano >= sem.slice(0, 4) - 1 ? `<a class="btn" href="#/retrospectiva/${enc(p)}">Minha retrospectiva ${ano}</a>` : ''}</div>
  </section>`;
}
const origHome = PAGES.home;
PAGES.home = (...a) => {
  origHome(...a);
  const p = eu(), app = $('#app');
  if (p) { app.insertAdjacentHTML('afterbegin', cartaoInicio(p)); return; }
  if (ler(CONVITE_K)) return;
  const ref = app.querySelector('.placar') || app.firstElementChild;
  ref?.insertAdjacentHTML('afterend', `<div class="eu-conv"><a href="#/eu"><b>Você joga no Bagaço?</b> Escolha quem é você e veja os seus números aqui.</a><button type="button" aria-label="Não mostrar mais">×</button></div>`);
  const x = app.querySelector('.eu-conv button'); if (x) x.onclick = () => { gravar(CONVITE_K, '1'); x.parentElement.remove(); };
};
const origMais = PAGES.mais;
PAGES.mais = (...a) => {
  origMais(...a);
  const p = eu(), ano = anosDoApp()[0];
  document.querySelector('#app .hero')?.insertAdjacentHTML('afterend', `<div class="menu sec">
    <a class="menu__i" href="#/eu"><i>👤</i><span>Meu perfil<small>${p ? esc(pname(p)) : 'Escolha quem é você'}</small></span><b>›</b></a>
    <a class="menu__i" href="#/retrospectiva${p ? '/' + enc(p) : ''}"><i>🗓️</i><span>Retrospectiva ${ano}<small>Cartão de cada jogador para o WhatsApp</small></span><b>›</b></a></div>`);
};
const origJogador = PAGES.jogador;
PAGES.jogador = (q, parts) => {
  origJogador(q, parts);
  const p = parts[1], bts = document.querySelector('.pf__kpis + .filters'); if (!bts || !Object.hasOwn(PI, p)) return;
  const anos = anosDe(p);
  bts.querySelector('#btnShare')?.insertAdjacentHTML('afterend', `${anos[0] === anosDoApp()[0] ? `<a class="btn" href="#/retrospectiva/${enc(p)}">Retrospectiva ${anos[0]}</a>` : ''}
    <button class="btn ${eu() === p ? 'on' : ''}" id="btnEu" aria-pressed="${eu() === p}">${eu() === p ? '✓ Este sou eu' : 'Este sou eu'}</button>`);
  const b = $('#btnEu'); if (b) b.onclick = () => { const s = eu() !== p; if (!gravar(EU_K, s ? p : null)) { if (!$('#euAviso')) bts.insertAdjacentHTML('afterend', `<p class="small" id="euAviso" role="alert">${NAO_GUARDOU}</p>`); return; } b.classList.toggle('on', s); b.setAttribute('aria-pressed', s); b.textContent = s ? '✓ Este sou eu' : 'Este sou eu'; };
};

// ---------- Retrospectiva do ano ----------
const anosDoApp = () => [...new Set(matches.filter(m => m.fin).map(m => m.date.slice(0, 4)))].sort().reverse();
const anosDe = p => [...new Set(jogosDe(p, () => true).map(a => a.m.date.slice(0, 4)))].sort().reverse();
function retro(p, ano) {
  const f = m => m.date.startsWith(ano), js = jogosDe(p, f), s = aggregate(p, f), g = ehGoleiro(p) ? goleiro(p, f) : null;
  const clubes = [...new Map(js.map(a => [clubeDe(a), a.m])).entries()].map(([c, m]) => ({ c, cat: m.cat }));
  const linhas = [];   // [destaque, texto, complemento (data, semestre, jogos)]
  for (const r of (B.titles[p] || []).filter(r => r.season.startsWith(ano))) linhas.push(['Campeão', `${cname(r.champ)} ${r.cat}`, semCurto(r.season)]);
  // posição na artilharia do ano, na categoria em que foi melhor (gol de bolsa não conta, como na artilharia oficial)
  const rk = g ? [] : CATS.map(cat => { const fc = m => f(m) && m.cat === cat, de = q => aggregate(q, fc).g - B.golsBolsa(q, fc), n = de(p); return n && { cat, n, pos: 1 + B.allPlayers().filter(q => de(q) > n).length }; }).filter(r => r && r.pos <= 10).sort((a, b) => a.pos - b.pos);
  if (rk[0]) linhas.push([`${rk[0].pos}º na artilharia`, `${pl(rk[0].n, 'gol', 'gols')} na ${rk[0].cat} no ano`]);
  const dest = Object.entries(B.D.SU || {}).filter(([id, x]) => x[2] === p && B.byId[id] && f(B.byId[id])).length;
  if (dest) linhas.push(['Destaque do jogo', `escolhido ${pl(dest, 'vez', 'vezes')} na súmula`]);
  const gols = {}; for (const e of PI[p].ev) if (f(e.m) && (e.k === 'G' || e.k === 'P')) gols[e.m.id] = (gols[e.m.id] || 0) + 1;
  const mg = js.filter(a => gols[a.m.id] >= 2).sort((a, b) => gols[b.m.id] - gols[a.m.id] || ordem(b, a))[0];
  if (mg) linhas.push(['Melhor jogo', `${gols[mg.m.id]} gols contra o ${curto(advDe(mg))}`, `em ${fmtDate(mg.m.date).slice(0, 5)}`]);
  const par = {}; for (const a of js) for (const [q] of a.side === 'h' ? a.m.hl : a.m.al) if (q !== p) par[q] = (par[q] || 0) + 1;
  const pp = Object.entries(par).sort((a, b) => b[1] - a[1] || pname(a[0]).localeCompare(pname(b[0])))[0];
  let seq = 0, mx = 0; for (const a of js) { seq = resultFor(a.m, a.side) === 'D' ? 0 : seq + 1; mx = Math.max(mx, seq); }
  if (mx >= 3) linhas.push(['Sem perder', `${mx} jogos seguidos`]);
  if (pp && pp[1] >= 3) linhas.push(['Maior parceiro', pcurto(pp[0]), `${pp[1]} jogos`]);
  const mv = js.filter(a => resultFor(a.m, a.side) === 'V').sort((a, b) => Math.abs(b.m.hs - b.m.as) - Math.abs(a.m.hs - a.m.as) || ordem(b, a))[0];
  if (mv) linhas.push(['Maior vitória', `${Math.max(mv.m.hs, mv.m.as)} × ${Math.min(mv.m.hs, mv.m.as)} no ${curto(advDe(mv))}`, `em ${fmtDate(mv.m.date).slice(0, 5)}`]);
  // quem jogou pouco tem poucos destaques: completa com o último jogo
  const uj = js.at(-1);
  if (linhas.length < 5) linhas.push([js.length === 1 ? 'O jogo' : 'Último jogo', `${curto(uj.m.home)} ${uj.m.hs} × ${uj.m.as} ${curto(uj.m.away)}`, `em ${fmtDate(uj.m.date).slice(0, 5)}`]);
  const nums = [[s.j, s.j === 1 ? 'jogo' : 'jogos'], ...(g ? [[g.gs, sofridos(g, s.j)], g.j ? [g.cs, 'sem sofrer gol'] : [0, 'jogos contados no gol']] : [[s.g, s.g === 1 ? 'gol' : 'gols'], s.g > 2 ? [dec(s.g, s.j), 'gols por jogo'] : [js.filter(a => !(a.side === 'h' ? a.m.as : a.m.hs)).length, 'time sem sofrer gol']]),
    [pct(s.pts, 3 * s.j), 'aproveitamento'], [`${s.v}-${s.e}-${s.d}`, 'vitórias, empates\ne derrotas'], [`${s.y}/${s.r}`, 'amarelos / vermelhos']];
  return { p, ano, clubes, nums, linhas: linhas.slice(0, 5) };
}
const carregar = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const escudoSrc = c => B.badge(c).match(/src="([^"]+)"/)?.[1];
async function desenhar(r) {
  try { await Promise.all(['800 90px Montserrat', '700 40px Montserrat', '400 34px Roboto'].map(x => document.fonts.load(x))); } catch {}
  const [rosto, logo, ...esc_] = await Promise.all([fotoDe(r.p), 'img/logo.png', ...r.clubes.map(c => escudoSrc(c.c))].map(carregar));
  const W = 1080, H = 1350, M = 72, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), mont = (w, t) => `${w} ${t}px Montserrat, Arial, sans-serif`, rob = (w, t) => `${w} ${t}px Roboto, Arial, sans-serif`;
  // texto que diminui até caber na largura
  const texto = (t, px, py, larg, w, tam, cor, f = mont, min = 26) => { x.fillStyle = cor; do x.font = f(w, tam); while (x.measureText(t).width > larg && (tam -= 2) >= min); while (x.measureText(t).width > larg && t.length > 4) t = t.replace(/…$/, '').slice(0, -1).trimEnd() + '…'; x.fillText(t, px, py); };
  const caber = (img, px, py, l) => { const k = Math.min(l / img.width, l / img.height); x.drawImage(img, px + (l - img.width * k) / 2, py + (l - img.height * k) / 2, img.width * k, img.height * k); };
  x.fillStyle = '#0f254c'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#173c80'; x.fillRect(0, 0, W, 412);
  x.fillStyle = '#efbf39'; x.fillRect(0, 412, W, 8);
  // topo: título, nome e foto
  texto(`RETROSPECTIVA ${r.ano}`, M, 118, 640, 700, 42, '#efbf39');
  if (logo) caber(logo, W - M - 90, 48, 90);
  const cx = M + 105, cy = 280, R = 105;
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.closePath(); x.fillStyle = '#0f254c'; x.fill(); x.clip();
  if (rosto) { const k = Math.max(2 * R / rosto.width, 2 * R / rosto.height); x.drawImage(rosto, cx - rosto.width * k / 2, cy - rosto.height * k / 2, rosto.width * k, rosto.height * k); }
  else { x.textAlign = 'center'; texto(iniciais(r.p), cx, cy + 28, 180, 800, 80, '#fff'); x.textAlign = 'left'; }
  x.restore(); x.strokeStyle = '#efbf39'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
  const tx = cx + R + 40, tl = W - M - tx;
  texto(pcurto(r.p), tx, 272, tl, 800, 84, '#fff', mont, 40);
  let ex = tx; r.clubes.slice(0, 5).forEach((k, i) => { if (esc_[i]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + 34, 336, 34, 0, 7); x.fill(); caber(esc_[i], ex + 9, 311, 50); ex += 82; } });
  if (r.clubes.length === 1) texto(`${cname(r.clubes[0].c)} ${r.clubes[0].cat}`, ex + 6, 348, W - M - ex - 6, 400, 36, '#fff', rob);
  // números do ano: 3 por linha; o rótulo quebra em duas linhas quando não cabe (no celular a imagem aparece a um terço do tamanho)
  const col = (W - 2 * M) / 3;
  const quebra = l => { x.font = rob(400, 40); if (l.includes('\n')) return l.split('\n'); const ps = l.split(' '); let a = ps.shift(); while (ps.length && x.measureText(a + ' ' + ps[0]).width <= col - 16) a += ' ' + ps.shift(); return ps.length ? [a, ps.join(' ')] : [a]; };
  r.nums.forEach(([v, l], i) => { const px = M + (i % 3) * col, py = 520 + Math.floor(i / 3) * 177; texto(String(v), px, py, col - 44, 800, 80, '#fff', mont, 44); quebra(l).forEach((t, k) => texto(t, px, py + 48 + k * 40, col - 16, 400, 40, 'rgba(255,255,255,.8)', rob, 30)); });
  // destaques
  const y0 = 812, dis = 1232 - y0, alt = Math.min(96, dis / Math.max(1, r.linhas.length));
  r.linhas.forEach(([t, d, extra], i) => { const py = y0 + i * alt; x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(M, py, W - 2 * M, 2); const m = py + alt / 2; texto(t, M, m + (extra ? -4 : 13), 335, 700, 34, '#efbf39'); if (extra) texto(extra, M, m + 31, 335, 400, 32, 'rgba(255,255,255,.8)', rob); texto(d, M + 350, m + 15, W - 2 * M - 350, 400, 42, '#fff', rob); });
  ['Bagaço em Números. Não oficial.', 'Com os jogos publicados em turmadobagaco.com.br'].forEach((t, i) => texto(t, M, H - 76 + i * 42, W - 2 * M, 400, 33, 'rgba(255,255,255,.75)', rob, 32));
  return c;
}
B.retro = retro; B.desenharRetro = desenhar;

PAGES.retrospectiva = (q, parts) => {
  const p = parts[1], app = $('#app');
  if (!p || !Object.hasOwn(PI, p) || !anosDe(p).length) {
    app.innerHTML = `<div class="hero"><div><h1>Retrospectiva ${anosDoApp()[0]}</h1><div class="muted">O ano de cada jogador em um cartão pronto para o WhatsApp.</div></div></div>
      <div class="card sec"><h2>De quem?</h2><div id="reBusca"></div></div>`;
    escolher($('#reBusca'), id => { location.hash = '#/retrospectiva/' + enc(id); });
    return;
  }
  const anos = anosDe(p), ano = anos.includes(q.get('ano')) ? q.get('ano') : anos[0], r = retro(p, ano);
  app.innerHTML = `<nav class="migalha"><a href="#/jogador/${enc(p)}">${esc(pcurto(p))}</a></nav>
    <div class="hero"><div><h1>Retrospectiva ${ano}</h1></div>${anos.length > 1 ? `<div class="filters"><select id="reAno" aria-label="Ano">${anos.map(a => `<option ${a === ano ? 'selected' : ''}>${a}</option>`).join('')}</select></div>` : ''}</div>
    <div class="retro sec"><div class="retro__img" id="reImg"><p class="muted">Montando o cartão…</p></div>
      <div class="retro__b"><button class="btn on" id="reMandar" disabled>Compartilhar</button><a class="btn" id="reBaixar" hidden download="retrospectiva-${esc(ano)}-${esc(p)}.png">Baixar imagem</a><a class="btn" href="#/retrospectiva">Outro jogador</a></div>
      <p class="muted small" id="reNota" aria-live="polite"></p></div>`;
  const sel = $('#reAno'); if (sel) sel.onchange = () => location.hash = `#/retrospectiva/${enc(p)}?ano=${sel.value}`;
  const caixa = $('#reImg');
  desenhar(r).then(c => new Promise(ok => c.toBlob(ok, 'image/png'))).then(blob => {
    if (!caixa.isConnected) return;   // já saiu da página
    const url = URL.createObjectURL(blob), img = new Image();
    img.alt = `Retrospectiva ${ano} de ${pname(p)}: ${r.nums.map(([v, l]) => `${v} ${l}`).join(', ')}. ${r.linhas.map(([t, d, e]) => `${t}: ${d}${e ? ', ' + e : ''}`).join('. ')}.`;
    img.width = 1080; img.height = 1350; img.src = url; caixa.replaceChildren(img);
    const bx = $('#reBaixar'); bx.href = url; bx.hidden = false;
    const file = new File([blob], bx.download, { type: 'image/png' }), bt = $('#reMandar');
    if (navigator.canShare?.({ files: [file] })) { bt.disabled = false; bt.onclick = () => navigator.share({ files: [file], title: `Retrospectiva ${ano}: ${pcurto(p)}` }).catch(() => {}); }
    else { bt.remove(); bx.classList.add('on'); $('#reNota').textContent = 'Neste aparelho, baixe a imagem e mande pelo WhatsApp.'; }
  }).catch(() => { if (caixa.isConnected) caixa.innerHTML = '<p>Não deu para montar o cartão. Feche e abra o app e tente de novo.</p>'; });
};
})();
