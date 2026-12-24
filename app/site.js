/* Conteúdo do site oficial (notícias, homenageados, institucional, documentos) e a página inicial da semana */
(() => {
const B = window.BG;
const { $, esc, pname, cname, fmtDate, dec, plink, matches, seasons, aggregate, allPlayers, table, matchRow, PAGES } = B;
const SITE = window.BAGACO_SITE || { noticias: [], paginas: [], documentos: [] };
const hoje = B.hoje;   // função: o app pode ficar aberto de um dia para o outro
const clink = s => `<a href="#/clube/${encodeURIComponent(s)}">${esc(B.curto(cname(s)))}</a>`;
const ehHomenagem = n => /homenage/i.test(n.titulo + ' ' + (n.cats || []).join(' '));

// ---------- Componentes ----------
const newsCard = n => `<a class="news" href="#/noticia/${encodeURIComponent(n.id)}">
  ${n.img ? `<img src="${esc(n.img)}" alt="" loading="lazy">` : '<div class="news__ph">📰</div>'}
  <div><div class="muted small">${fmtDate(n.data)}</div><div class="news__t">${esc(n.titulo)}</div></div></a>`;

const rodada = (ms, titulo) => {
  if (!ms.length) return '';
  const porCat = {};
  for (const m of ms) (porCat[m.cat] ||= []).push(m);
  return `<div class="card"><h2>${titulo} <span class="muted small" style="text-transform:none;letter-spacing:0">· ${fmtDate(ms[0].date)}</span></h2>
    ${Object.entries(porCat).map(([c, l]) => `<div class="muted small sub">${esc(c)}</div>${l.sort((a, b) => a.time.localeCompare(b.time)).map(m => matchRow(m, { soHora: 1 })).join('')}`).join('')}</div>`;
};

// ---------- Cartões: suspensos e pendurados (Regulamento 2º sem 2026, art. 36; Código de Disciplina, art. 27) ----------
// 5 amarelos = 1 jogo do time dele; vermelho (direto ou 2º amarelo) = 1 jogo do time dele, sem poder jogar em nenhuma
// categoria, e julgamento da Comissão; os dois no mesmo jogo = 2 jogos. Amarelos zeram antes da semifinal e são contados
// por categoria. O que não foi cumprido no fim do campeonato passa para o seguinte.
// O app não conhece as penas da Comissão: depois da automática, o expulso continua na lista, "a confirmar", até voltar a uma escalação.
// Suposição: depois do 5º amarelo a contagem recomeça.
// No campeonato novo os times são outros: a dívida acompanha o atleta para o time em que ele está agora (escalação ou elenco
// publicado no site, D.EL). Quem não está em nenhum time cumpre quando voltar. Olha até 4 campeonatos para trás (Código, art. 27, § 2º).
const semestreAcabou = s => { const c = (B.champions || []).filter(r => r.season === s); return c.length > 0 && c.every(r => r.champ && r.match) && !matches.some(m => m.season === s && !m.fin && m.date >= hoje()); };
function cartoes(season) {
  const cron = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
  const i0 = seasons.indexOf(season), anterior = seasons[i0 + 1], olhar = seasons.slice(i0, i0 + 5), acabou = semestreAcabou(season);
  const jogos = matches.filter(m => olhar.includes(m.season) && m.fin).sort(cron);
  const elenco = season === seasons[0] ? B.D.EL || {} : {}, memo = {};
  // time do atleta num campeonato: na mesma categoria, se houver; senão, em outra
  const timeEm = (p, cat, s) => memo[p + cat + s] ??= [cat, ...B.CATS.filter(c => c !== cat)].map(c => B.timeNoSemestre(p, s, c)
    || (s === season && Object.keys(elenco).find(k => B.D.C[k]?.[1] === c && elenco[k].includes(p)))).find(Boolean) || '';
  const clubeDe = (x, s) => x.season === s ? x.club : timeEm(x.p, x.cat, s);
  const semi = {}; for (const m of matches) if (/semif/i.test(m.comp)) { const k = m.season + m.cat; if (!semi[k] || m.date < semi[k]) semi[k] = m.date; }
  const amar = {}, zerou = {}; let abertas = [];
  for (const m of jogos) {
    const k = m.season + m.cat, am = amar[k] ||= {}, emCampo = new Set([...m.hl, ...m.al].map(x => x[0]));
    if (semi[k] && m.date >= semi[k] && !zerou[k]) { for (const p in am) am[p] = 0; zerou[k] = true; }
    abertas = abertas.filter(x => {
      if (cron(x.m, m) >= 0) return true;
      if (emCampo.has(x.p) && (x.jul || x.cat === m.cat)) return false;   // voltou a jogar
      const c = clubeDe(x, m.season); if (c && (m.home === c || m.away === c) && (x.season !== m.season || m.cat === x.cat)) { x.faltam--; x.fora++; }
      return x.faltam > 0 || x.jul;
    });
    const deste = {};
    for (const [t, side, p] of m.ev) {
      if (!p || !['Y', 'R', 'Y2'].includes(t)) continue;
      const nova = (motivo, jul) => {
        const x = deste[p] ||= { p, cat: m.cat, season: m.season, m, club: B.timeNoSemestre(p, m.season, m.cat) || (side === 'h' ? m.home : m.away), motivos: [], faltam: 0, fora: 0, jul: false };
        x.motivos.push(motivo); x.faltam++; x.jul ||= jul;
      };
      if (t === 'Y') { am[p] = (am[p] || 0) + 1; if (am[p] >= 5) { am[p] -= 5; nova('5º amarelo', false); } }
      else if (!deste[p]?.jul) nova(t === 'R' ? 'cartão vermelho' : 'expulso (2º amarelo)', true);
    }
    abertas.push(...Object.values(deste));
  }
  const cats = [...new Set(matches.filter(m => m.season === season).map(m => m.cat))];
  const semElenco = !matches.some(m => m.season === season && (elenco[m.home]?.length || elenco[m.away]?.length));
  return cats.map(cat => {
    const prox = matches.filter(m => m.season === season && m.cat === cat && !m.fin && m.date >= hoje()).sort(cron);
    const zeraNaProxima = !!prox[0] && /semif/i.test(prox[0].comp);
    // dívida antiga: entra sempre a do campeonato anterior; as mais velhas, só de quem está inscrito agora.
    // Enquanto o site não publica os elencos não dá para saber quem está inscrito: entram todas as que faltam cumprir.
    const susp = abertas.map(x => ({ ...x, de: x.club, club: clubeDe(x, season) || x.club, semTime: !clubeDe(x, season) }))
      .map(x => ({ ...x, cat: x.semTime ? x.cat : B.D.C[x.club]?.[1] || x.cat }))
      .filter(x => x.cat === cat && (x.season === season || (x.faltam > 0 && x.season === anterior) || (!acabou && (x.season === anterior || !x.semTime || (semElenco && x.faltam > 0))))).map(x => ({ ...x, motivo: x.motivos.join(' e '), prox: x.semTime ? null : prox.find(m => m.home === x.club || m.away === x.club) || null,
      // jogo do time que já passou e não tem resultado no site: não dá para saber se cumpriu nele
      semResultado: matches.find(m => m.season === x.season && !m.fin && m.date < hoje() && cron(x.m, m) < 0 && (m.home === x.de || m.away === x.de)) || null,
      cumprida: x.faltam <= 0, passa: x.faltam > 0 && acabou, volta: x.faltam > 0 && x.semTime && x.season !== season }));
    const pend = zeraNaProxima || acabou ? [] : Object.entries(amar[season + cat] || {}).filter(([, n]) => n === 4).map(([p]) => ({ p }));
    return { cat, susp, pend, zeraNaProxima, prox: prox[0] };
  });
}
// situação em texto, igual em todas as telas
const situacao = x => x.cumprida ? `já ficou fora de ${x.fora} ${x.fora === 1 ? 'jogo' : 'jogos'}; falta a Comissão dizer se há mais`
  : [x.faltam > 1 ? `${x.faltam} jogos de suspensão` : '', x.volta ? 'não jogou mais desde então; cumpre quando voltar' : x.passa && !x.semResultado ? 'cumpre no próximo campeonato' : x.prox ? `fora em ${fmtDate(x.prox.date).slice(0, 5)}` : '', x.semResultado ? `pode ter cumprido em ${fmtDate(x.semResultado.date).slice(0, 5)}, jogo sem resultado no site` : '', x.jul ? 'aguarda julgamento' : ''].filter(Boolean).join(', ');
B.cartoes = cartoes; B.situacaoSusp = situacao; B.semestreAcabou = semestreAcabou;
const cartoesHTML = lista => lista.map(c => `<div class="muted small sub">${esc(c.cat)}</div>
  ${c.susp.length ? c.susp.map(x => `<div class="susp"><span class="${x.jul ? 'cardR' : 'cardY'}"></span><div>${plink(x.p)} <span class="muted small">${esc(cname(x.club))}</span><div class="muted small">${esc(x.motivo)} em ${fmtDate(x.m.date)}${situacao(x) ? ': ' + situacao(x) : ''}</div></div></div>`).join('') : '<div class="muted small">Ninguém suspenso.</div>'}
  ${c.zeraNaProxima ? '<div class="muted small">Amarelos zerados para a semifinal.</div>' : c.pend.length ? `<div class="muted small" style="margin-top:4px">Pendurados (com 4 amarelos: mais um e fica fora): ${c.pend.map(x => plink(x.p)).join(', ')}</div>` : ''}`).join('')
  + (lista.some(c => c.susp.length) ? '<p class="muted small" style="margin:12px 0 0">Quem levou vermelho não joga em nenhuma das duas categorias e aguarda a Comissão de Disciplina. Suspensão não cumprida passa para o campeonato seguinte.</p>' : '');

// ---------- Placar de sábado: a rodada no estilo do placar de estádio ----------
const dataExtenso = d => { const t = new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
// ícone de apito (não existe emoji de apito)
B.apito = '<svg class="apito" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 7.2a5.9 5.9 0 1 0 5.2 8.7l6.4-2.2a1 1 0 0 0 .7-.9V9.2a1 1 0 0 0-1-1h-7.4A5.9 5.9 0 0 0 9 7.2Zm0 3.1a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6Z"/><rect x="6.4" y="3.2" width="2.6" height="4.6" rx="1.1" fill="currentColor"/></svg>';
const placar = (ms, futuro) => {
  if (!ms.length) return '';
  const porCat = {}; for (const m of ms) (porCat[m.cat] ||= []).push(m);
  return `<section class="placar" aria-label="${futuro ? 'Próxima rodada' : 'Última rodada'}">
    <div class="placar__topo"><span>${futuro ? 'Próxima rodada' : 'Última rodada'}</span><b>${esc(dataExtenso(ms[0].date))}</b></div>
    ${B.CATS.filter(c => porCat[c]).map(c => `<div class="placar__cat">${esc(c)}</div>${porCat[c].sort((a, b) => a.time.localeCompare(b.time)).map(m => `
      <a class="placar__jogo" href="#/jogo/${encodeURIComponent(m.id)}">
        <span class="placar__hora">${m.fin ? 'FIM' : esc(m.time)}</span>
        <span class="placar__t placar__t--h">${esc(B.curto(cname(m.home)))} ${B.badge(m.home)}</span>
        <span class="placar__x">${m.fin ? `${m.hs}<i>×</i>${m.as}` : '<i>×</i>'}</span>
        <span class="placar__t">${B.badge(m.away)} ${esc(B.curto(cname(m.away)))}</span>${!m.fin && (B.D.ESC || {})[m.id] ? `<span class="placar__arb">${B.apito} ${esc(B.D.ESC[m.id][0])} · ${esc(B.D.ESC[m.id].slice(1).join(', '))}</span>` : ''}</a>`).join('')}`).join('')}
  </section>`;
};

// ---------- Início: a semana ----------
const historico = PAGES.home;
PAGES.historico = historico;
PAGES.home = () => {
  const atual = seasons[0];
  const futuros = matches.filter(m => !m.fin && m.date >= hoje()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const proxData = futuros[0]?.date;
  const prox = futuros.filter(m => m.date === proxData);
  const jogados = matches.filter(m => m.fin);
  const ultData = jogados.reduce((d, m) => m.date > d ? m.date : d, '');
  const ult = jogados.filter(m => m.date === ultData);
  const camp = (B.champions || []).filter(r => r.season === atual && r.st?.length);
  // semestre encerrado: todas as finais decididas e nenhum jogo marcado
  const encerrado = semestreAcabou(atual);
  // rodada dos últimos 7 dias que o site ainda não atualizou, e semana sem jogo marcado
  const semana = new Date(Date.parse(hoje()) - 7 * 864e5).toISOString().slice(0, 10);
  const espera = matches.filter(m => !m.fin && m.date < hoje() && m.date >= semana).map(m => m.date).sort().at(-1);
  const recado = encerrado ? '' : espera ? `Rodada de ${esc(fmtDate(espera).slice(0, 5))}: aguardando resultados no site da liga.` : prox.length ? '' : 'Nenhum jogo marcado no momento. A próxima rodada aparece aqui quando a liga publicar.';
  const artCat = B.artCat || 'Sênior';
  // como na artilharia oficial (e nos Prêmios), gol de bolsa por outro time não conta
  const artilharia = cat => { const f = m => m.season === atual && m.cat === cat; return allPlayers().map(p => { const s = aggregate(p, f); s.g -= B.golsBolsa(p, f); return s; }).filter(s => s.g).sort((a, b) => b.g - a.g || a.j - b.j).slice(0, 10); };
  const artHTML = cat => `<table>${artilharia(cat).map((s, i) => `<tr><td class="rk">${i + 1}</td><td>${plink(s.p)}<div class="muted small">${s.j} jogos</div></td><td class="n num" style="font-size:20px;font-weight:700">${s.g}</td></tr>`).join('') || '<tr><td class="muted">Sem gols ainda.</td></tr>'}</table>`;
  const cats = B.CATS.filter(c => matches.some(m => m.season === atual && m.cat === c));
  const news = SITE.noticias.slice(0, 3);
  $('#app').innerHTML = `
    ${placar(prox.length ? prox : ult, !!prox.length)}
    ${recado ? `<p class="muted small sec">${recado}</p>` : ''}
    <div class="hero sec"><div><h1>${esc(B.semLabel(atual).replace(/ · (\dº) sem$/, ''))}</h1><div class="muted">${esc(atual.replace(/(\d{4})-(\dº) sem/, '$2 semestre de $1'))}, ${encerrado ? 'campeonato encerrado. <a href="#/premios">Ver prêmios e seleção do semestre</a> ·' : 'temporada atual.'} <a href="#/historico">Ver estatísticas de todos os tempos</a></div></div></div>
    ${encerrado ? `<div class="grid g2 sec">${camp.map(B.champCard).join('')}</div>` : ''}
    ${camp.length ? '' : `<h2 class="sec">Últimos campeões</h2><div class="grid g2">${(B.champions || []).filter(r => r.season === seasons[1] && r.champ).map(B.champCard).join('')}</div>`}
    ${prox.length ? `<div class="sec">${rodada(ult, 'Última rodada')}</div>` : ''}
    <div class="grid g2 sec">
      ${camp.map(r => `<div class="card"><h2>🏆 ${esc(r.cat)}</h2><div class="muted small" style="margin-bottom:6px">Campanha no semestre</div><div id="st-${r.cat.replace(/\W/g, '')}"></div></div>`).join('')}
    </div>
    <div class="grid g2 sec">
      <div class="card"><h2>⚽ Artilharia do semestre</h2><div class="seg">${cats.map(c => `<button class="${c === artCat ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div><div id="art">${artHTML(artCat)}</div></div>
      <div class="card"><h2>📰 Notícias</h2>${news.map(newsCard).join('') || '<div class="muted small">Sem notícias.</div>'}${SITE.noticias.length > 3 ? '<div style="margin-top:10px"><a class="btn" href="#/noticias">Ver todas</a></div>' : ''}</div>
    </div>`;
  document.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
    B.artCat = b.dataset.cat; $('#art').innerHTML = artHTML(b.dataset.cat);
    document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b));
  });
  const susp = cartoes(atual);
  if (!encerrado && susp.some(c => c.susp.length || c.pend.length)) [...document.querySelectorAll('#app .grid')].at(camp.length ? 0 : -1).insertAdjacentHTML('afterend', `<div class="card sec"><h2>🟥 Suspensos e pendurados</h2>${cartoesHTML(susp)}<div style="margin-top:8px"><a class="btn" href="#/regras">Como é calculado</a></div></div>`);
  for (const r of camp) table([
    { k: 'c', h: 'Clube', f: r => clink(r.c), sort: false }, { k: 'pts', h: 'Pts', n: 1 }, { k: 'j', h: 'J', n: 1 },
    { k: 'v', h: 'V', n: 1 }, { k: 'e', h: 'E', n: 1 }, { k: 'd', h: 'D', n: 1 }, { k: 'sg', h: 'SG', n: 1 },
  ], r.st, { sortKey: null })($(`#st-${r.cat.replace(/\W/g, '')}`));
  document.querySelectorAll('#app [id^="st-"]').forEach(x => x.insertAdjacentHTML('afterend', B.legenda('Pts', 'J', 'V', 'E', 'D', 'SG')));
};

// ---------- Notícias ----------
PAGES.noticias = q => {
  const so = q.get('f') === 'homenageados';
  const lista = SITE.noticias.filter(n => !so || ehHomenagem(n));
  $('#app').innerHTML = `<div class="hero"><div><div class="muted small"><a href="#/mais">Mais</a> ›</div><h1>${so ? '🎖️ Homenageados' : '📰 Notícias'}</h1>
    <div class="muted">Do site oficial da Turma do Bagaço</div></div>
    <div class="filters"><a class="btn ${so ? '' : 'on'}" href="#/noticias">Todas</a><a class="btn ${so ? 'on' : ''}" href="#/noticias?f=homenageados">Homenageados</a></div></div>
    <div class="card sec">${lista.map(newsCard).join('') || '<div class="empty">Nada por aqui ainda.</div>'}</div>`;
};
PAGES.noticia = (q, parts) => {
  const n = SITE.noticias.find(x => x.id === parts[1]);
  if (!n) { $('#app').innerHTML = '<div class="empty">Notícia não encontrada.</div>'; return; }
  $('#app').innerHTML = `<div class="muted small"><a href="#/noticias">Notícias</a> ›</div>
    <article class="card sec rich"><div class="muted small">${fmtDate(n.data)}${n.cats?.length ? ' · ' + n.cats.map(esc).join(', ') : ''}</div><h1 class="art-t">${esc(n.titulo)}</h1>
    ${n.img && !n.html.includes(n.img.split('/').pop().replace(/\.\w+$/, '')) ? `<img src="${esc(n.img)}" alt="">` : ''}${n.html}
    <p class="muted small"><a href="${esc(n.link)}" target="_blank" rel="noopener">Ver no site oficial ↗</a></p></article>`;
};

// ---------- Páginas institucionais ----------
PAGES.pagina = (q, parts) => {
  const p = SITE.paginas.find(x => x.id === parts[1]);
  if (!p) { $('#app').innerHTML = '<div class="empty">Página não encontrada.</div>'; return; }
  // as duas páginas institucionais de história são abertas pela História do Bagaço
  const hist = ['nossa-historia', 'fundacao'].includes(p.id);
  $('#app').innerHTML = `<div class="muted small"><a href="#/${hist ? 'historia' : 'mais'}">${hist ? 'História do Bagaço' : 'Mais'}</a> ›</div>
    <article class="card sec rich"><h1 class="art-t">${p.icone} ${esc(p.titulo)}</h1>${p.html || '<p class="muted">Sem conteúdo.</p>'}
    <p class="muted small"><a href="${esc(p.link)}" target="_blank" rel="noopener">Ver no site oficial ↗</a></p></article>`;
};
const docIcon = n => /regul/i.test(n) ? '📘' : /disciplin/i.test(n) ? '⚖️' : /julg|puni/i.test(n) ? '🔨' : /estatut/i.test(n) ? '📜' : '📄';
PAGES.cartoes = () => {
  $('#app').innerHTML = `<div class="muted small"><a href="#/mais">Mais</a> ›</div><div class="hero"><div><h1>🟥 Suspensos e pendurados</h1><div class="muted">${esc(seasons[0])} · <a href="#/regras">como é calculado</a></div></div></div>
    <div class="card sec">${cartoesHTML(cartoes(seasons[0]))}</div>`;
};
PAGES.documentos = () => {
  $('#app').innerHTML = `<div class="muted small"><a href="#/mais">Mais</a> ›</div><div class="hero"><div><h1>📂 Documentos</h1><div class="muted">Regulamento, disciplina e estatuto (PDFs do site oficial)</div></div></div>
    <div class="menu sec">${SITE.documentos.map(d => `<a class="menu__i" href="${esc(d.url)}" target="_blank" rel="noopener"><i>${docIcon(d.nome)}</i><span>${esc(d.nome)}</span><b>↗</b></a>`).join('') || '<div class="empty">Nenhum documento.</div>'}</div>`;
};

// ---------- Regras (resumo do regulamento) ----------
PAGES.regras = () => {
  const reg = SITE.documentos.find(d => /regul/i.test(d.nome));
  $('#app').innerHTML = `<div class="muted small"><a href="#/mais">Mais</a> ›</div>
  <article class="card sec rich"><h1 class="art-t">📘 Regras do campeonato</h1>
  <p class="muted">Resumo do Regulamento do 2º semestre de 2026, usado pelo app nos cálculos. Em caso de dúvida, vale o documento oficial.</p>
  <h2>Pontos e classificação</h2><p>Vitória 3, empate 1, derrota 0. No fim do 1º e do 2º turno os pontos zeram e o 1º e o 2º colocados de cada um levam 1 ponto de bônus, que só vale no 3º turno e acumula (o bônus não conta no desempate). Desempate: vitórias, saldo, gols marcados, confronto direto (pontos e saldo), menos vermelhos, menos amarelos, sorteio.</p>
  <h2>Formato</h2><p>1º e 2º turnos todos contra todos. No 3º turno, duas chaves de três times. Semifinais: 1º × 4º e 2º × 3º do 3º turno, e <strong>o 1º e o 2º jogam pelo empate</strong>. Final e disputa de 3º lugar sem vantagem: empate vai para os pênaltis.</p>
  <h2>Cartões</h2><p><strong>5 amarelos</strong> acumulados = suspensão na rodada seguinte. Os amarelos <strong>zeram antes da semifinal</strong> (quem levou o 5º amarelo na última rodada do turno cumpre na semi). <strong>Vermelho</strong> = suspensão automática na rodada seguinte, <strong>nas duas categorias</strong>, mais o que a Comissão de Disciplina decidir. 5º amarelo e vermelho no mesmo jogo são <strong>2 jogos</strong>. Vermelhos nunca zeram, e a suspensão não cumprida passa para o campeonato seguinte. O controle de cartões é separado por categoria.</p>
  <h2>W.O.</h2><p>Tolerância de 15 minutos. Quem não comparece perde por 0 × 1 e ainda perde 3 pontos no turno; o gol do 1 × 0 vai para o goleiro do time presente.</p>
  <h2>Como o app calcula</h2><p>Suspensos e pendurados usam os cartões publicados nas súmulas do site. O app não sabe as penas extras da Comissão de Disciplina: quem foi expulso continua na lista, com a pena a confirmar, até voltar a jogar ou, se já cumpriu a automática, até o fim do campeonato. O que não foi cumprido passa para o campeonato seguinte, e o nome fica na lista até ele voltar a jogar ou por mais dois campeonatos. O app supõe que, depois do 5º amarelo, a contagem recomeça. A tabela do 3º turno já inclui o bônus. Quando não há 3º turno, o bônus entra no 2º, que define os quatro semifinalistas. A aba Geral soma só os resultados, sem bônus, por isso pode diferir da oficial.</p>
  ${reg ? `<p><a href="${esc(reg.url)}" target="_blank" rel="noopener">Abrir o regulamento completo (PDF) ↗</a></p>` : ''}</article>`;
};

// ---------- Mais ----------
const tema = () => { try { return localStorage.getItem('bagaco-tema') || 'claro'; } catch (e) { return 'claro'; } };
let tudoAberto = false;   // quem abre um item de "Ver tudo" e volta encontra a lista como deixou
PAGES.mais = () => {
  const item = (href, ic, t, sub = '') => `<a class="menu__i" href="${href}"><i>${ic}</i><span>${t}${sub ? `<small>${sub}</small>` : ''}</span><b>›</b></a>`;
  const nh = SITE.noticias.filter(ehHomenagem).length;
  const pags = ids => SITE.paginas.filter(p => ids.includes(p.id)).map(p => item('#/pagina/' + p.id, p.icone, esc(p.titulo), p.id === 'quem-faz-parte' ? 'Presidência, diretoria e conselhos' : '')).join('');
  $('#app').innerHTML = `<div class="hero"><div><h1>Turma do Bagaço</h1><div class="muted">Fundada em 1983</div></div></div>
    <h3 class="sec">Campeonato</h3><div class="menu">
      ${item('#/avisos', '📣', 'Avisos da liga', B.AVISOS ? esc(B.avisosEmOrdem()[0].titulo) : '')}
      ${item('#/cartoes', '🟥', 'Suspensos e pendurados')}
      ${item('#/premios', '🏅', 'Prêmios e seleção do semestre', 'Artilheiro, goleiro, destaques e a seleção pelos números')}
      ${item('#/campeoes', '🏆', 'Campeões')}
      ${item('#/resumo', '📤', 'Resumo da rodada', 'Texto pronto para o WhatsApp')}
      ${item('#/regras', '📘', 'Regras do campeonato', 'Resumo do regulamento')}
    </div>
    <h3 class="sec">Números</h3><div class="menu">
      ${item('#/recordes', '📈', 'Recordes e curiosidades')}${item('#/goleiros', '🧤', 'Goleiros')}${item('#/comparar', '⚖️', 'Comparar jogadores')}
    </div>
    <h3 class="sec">Turma</h3><div class="menu">
      ${item('#/historia', '📜', 'História do Bagaço', 'Fundação, linha do tempo, rivais e recordes')}
      ${item('#/noticias', '📰', 'Notícias', SITE.noticias[0] ? 'Última: ' + esc(SITE.noticias[0].titulo) : '')}
      ${pags(['galeria-de-fotos', 'quem-faz-parte'])}
      ${item('#/diretoria', '🔒', 'Área da Diretoria', 'Montagem dos times de 2027, com senha')}
    </div>
    ${B.instalado?.() ? '' : `<div class="menu sec">${item('#/instalar', '📲', 'Instalar no celular', 'Passo a passo para iPhone e Android')}</div>`}
    <details class="menu sec menu--resto" ${tudoAberto ? 'open' : ''}><summary class="menu__i"><i>➕</i><span>Ver tudo<small>Súmulas, simulador, documentos, ouvidoria e mais</small></span><b>›</b></summary>
      ${item('#/sumulas', '📋', 'Súmulas: destaques e árbitros', 'Quem mais foi destaque e quem apita')}
      ${item('#/simulador', '🔮', 'Simulador: e se…?', 'Quem classifica conforme os resultados que faltam')}
      ${item('#/documentos', '📂', 'Documentos oficiais', 'Regulamento e estatuto em PDF')}
      ${item('#/noticias?f=homenageados', '🎖️', 'Homenageados', nh ? nh + (nh === 1 ? ' homenagem' : ' homenagens') : '')}
      ${pags(['destaques', 'eventos', 'bagaco-tv', 'comissao-de-disciplina', 'ouvidoria'])}
      ${item('#/conferir', '🔎', 'Conferir', 'Dúvidas nos dados')}
    </details>
    <h3 class="sec">Aparência</h3><div class="card"><div class="small">Cores do app neste aparelho</div>
      <div class="tema-op">${[['claro', 'Claro'], ['escuro', 'Escuro'], ['auto', 'Igual ao celular']].map(([k, n]) => `<button class="btn ${tema() === k ? 'on' : ''}" data-tema="${k}">${n}</button>`).join('')}</div></div>
    <p class="muted small sec">Conteúdo institucional copiado do site oficial ${SITE.atualizado ? 'em ' + fmtDate(SITE.atualizado) : ''}. Estatísticas calculadas a partir dos jogos publicados.</p>`;
  $('.menu--resto').ontoggle = e => { tudoAberto = e.target.open; };
  document.querySelectorAll('[data-tema]').forEach(b => b.onclick = () => {
    try { localStorage.setItem('bagaco-tema', b.dataset.tema); } catch (e) {}
    const r = document.documentElement; if (b.dataset.tema === 'claro') r.setAttribute('data-theme', 'light'); else if (b.dataset.tema === 'escuro') r.setAttribute('data-theme', 'dark'); else r.removeAttribute('data-theme');
    PAGES.mais();
  });
};
})();

// ---------- Ficha do jogador: foto, idade, títulos e coordenação ----------
(() => {
  const B = window.BG, { $, esc, cname, matches, PAGES } = B;
  const F = B.D.F || {};
  // fotos usadas por vários jogadores são imagens padrão do site, não a foto da pessoa
  const usos = {}; for (const v of Object.values(F)) if (v.f) usos[v.f] = (usos[v.f] || 0) + 1;
  for (const v of Object.values(F)) if (v.f && usos[v.f] > 2) delete v.f;
  const idade = i => {
    if (!i) return null;
    if (i.i) return i.i;
    if (!i.n) return null;
    const [a, m] = i.n.split('-').map(Number), d = new Date();
    return d.getFullYear() - a - ((d.getMonth() + 1) < m ? 1 : 0);
  };
  const coordDe = p => {
    const vezes = {};
    for (const m of matches) if (m.coord) m.coord.forEach((c, i) => { if (c === p) { const club = i ? m.away : m.home; vezes[m.season + '|' + club] = { season: m.season, club, cat: m.cat }; } });
    return Object.values(vezes).sort((a, b) => b.season.localeCompare(a.season));
  };
  const orig = PAGES.jogador;
  PAGES.jogador = (q, parts) => {
    orig(q, parts);
    const p = parts[1]; if (!B.PI[p]) return;
    const info = F[p] || {}, anos = idade(info), tl = (B.titles || {})[p] || [], co = coordDe(p);
    const h1 = document.querySelector('.hero h1');
    const rosto = (window.BAGACO_ROSTO || {})[p], fsrc = rosto ? 'rostos/' + rosto : info.f, slot = document.querySelector('.pf__foto');
    if (fsrc && slot) slot.innerHTML = `<img class="foto${rosto ? ' foto--rosto' : ''}" src="${esc(fsrc)}" alt="" onerror="this.remove()">`; else if (h1 && info.f) h1.insertAdjacentHTML('beforebegin', `<img class="foto" src="${esc(info.f)}" alt="" onerror="this.remove()">`);
    const sub = document.querySelector('.pf__desc') || h1?.nextElementSibling;
    if (sub && anos) sub.insertAdjacentHTML('afterbegin', `${anos} anos, `);
    const kp = document.querySelector('.kpis');
    kp?.insertAdjacentHTML('beforeend', `<div class="kpi"><div class="num">${tl.length}</div><div class="lbl">${tl.length === 1 ? 'título' : 'títulos'}</div></div><div class="kpi kpi--coord"><div class="num">${co.length}</div><div class="lbl">${co.length === 1 ? 'vez' : 'vezes'} coordenador</div></div>`);
    // destaque do jogo (súmulas) e ligação entre o cadastro de linha e o de goleiro da mesma pessoa
    const SU = B.D.SU || {}, dest = Object.entries(SU).filter(([, x]) => x[2] === p).map(([id]) => B.byId[id]).filter(Boolean);
    kp?.insertAdjacentHTML('beforeend', `<div class="kpi"><div class="num">${dest.length}</div><div class="lbl">${dest.length === 1 ? 'vez' : 'vezes'} destaque do jogo</div></div>`);
    const kc = kp?.querySelector('.kpi--coord'); if (kc) kp.appendChild(kc);   // coordenador sempre por último
    const ancora = kp?.nextElementSibling?.classList.contains('filters') ? kp.nextElementSibling : kp;   // depois dos botões de compartilhar/comparar
    if (dest.length) ancora?.insertAdjacentHTML('afterend', `<div class="card sec"><h2>Destaque do jogo (${dest.length})</h2>${dest.sort((a, b) => b.date.localeCompare(a.date)).map(m => B.matchRow(m)).join('')}<div class="muted small">Lido das fotos das súmulas, publicadas no site desde fevereiro de 2024.</div></div>`);
    const outro = (B.D.MESMA || {})[p];
    if (outro && sub) sub.insertAdjacentHTML('beforeend', ` · também tem estatísticas separadas como <a href="#/jogador/${encodeURIComponent(outro)}">${esc(B.pname(outro))}</a>`);
    if (co.length) ancora?.insertAdjacentHTML('afterend', `<div class="card sec"><h2>Coordenador</h2>${co.map(c => `<div class="evt">${B.badge(c.club)} <a href="#/clube/${encodeURIComponent(c.club)}?t=${encodeURIComponent(c.season)}">${esc(cname(c.club))}</a> <span class="muted small">${esc(c.cat)} · ${esc(c.season)}${(B.champions || []).some(r => r.season === c.season && r.champ === c.club && B.officialTitle(r)) ? ' · 🏆 campeão' : ''}</span></div>`).join('')}</div>`);
  };
})();

// ---------- Comentários do jogo (bolsa, gols e observações registrados pela liga) ----------
(() => {
  const B = window.BG, { esc, PAGES } = B;
  const nomes = Object.entries(B.D.P).filter(([, n]) => n.length >= 5).sort((a, b) => b[1].length - a[1].length);
  const linkar = t => {
    let h = esc(t);
    for (const [id, n] of nomes) {
      const re = new RegExp(`(^|[^\\wÀ-ú])(${esc(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^\\wÀ-ú])`, 'gi');
      if (re.test(h)) h = h.replace(re, `$1<a href="#/jogador/${encodeURIComponent(id)}">$2</a>`);
    }
    return h;
  };
  const orig = PAGES.jogo;
  PAGES.jogo = (q, parts) => {
    orig(q, parts);
    const m = B.byId[parts[1]]; if (!m || !m.com?.length) return;
    document.querySelector('#app').insertAdjacentHTML('beforeend', `<div class="card sec"><h2>💬 Comentários do jogo</h2>
      <div class="muted small" style="margin-bottom:6px">Registrados no site oficial (por exemplo, jogadores de bolsa e seus gols)</div>
      ${m.com.map(c => { const mt = c.t.match(/^(.*?)\s+disse:\s*(\d{2}\/\d{2}\/\d{4})?\s*(?:em\s*\d{1,2}:\d{2})?\s*([\s\S]*)$/i); const autor = mt ? mt[1] : c.a.replace(/\s*disse:?$/i, ''); const quando = mt?.[2] || ''; const txt = mt ? mt[3] : c.t; return `<div class="coment"><b>${esc(autor)}</b> <span class="muted small">${esc(quando)}</span><p>${linkar(txt)}</p></div>`; }).join('')}</div>`);
  };
})();
