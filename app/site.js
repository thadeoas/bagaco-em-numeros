/* Conteúdo do site oficial (notícias, homenageados, institucional, documentos) e a página inicial da semana */
(() => {
const B = window.BG;
const { $, esc, pname, cname, fmtDate, dec, plink, matches, seasons, aggregate, allPlayers, table, matchRow, PAGES } = B;
const SITE = window.BAGACO_SITE || { noticias: [], paginas: [], documentos: [] };
const hoje = new Date().toISOString().slice(0, 10);
const clink = s => `<a href="#/clube/${encodeURIComponent(s)}">${esc(cname(s))}</a>`;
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
    ${Object.entries(porCat).map(([c, l]) => `<div class="muted small sub">${esc(c)}</div>${l.sort((a, b) => a.time.localeCompare(b.time)).map(m => matchRow(m).replace(`<span class="dt muted small">${fmtDate(m.date)} · ${esc(m.cat)}</span>`, `<span class="dt muted small">${esc(m.time)}</span>`)).join('')}`).join('')}</div>`;
};

// ---------- Início: a semana ----------
const historico = PAGES.home;
PAGES.historico = historico;
PAGES.home = () => {
  const atual = seasons[0];
  const futuros = matches.filter(m => !m.fin && m.date >= hoje).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const proxData = futuros[0]?.date;
  const prox = futuros.filter(m => m.date === proxData);
  const jogados = matches.filter(m => m.fin);
  const ultData = jogados.reduce((d, m) => m.date > d ? m.date : d, '');
  const ult = jogados.filter(m => m.date === ultData);
  const camp = (B.champions || []).filter(r => r.season === atual && r.st?.length);
  const art = allPlayers().map(p => aggregate(p, m => m.season === atual)).filter(s => s.g).sort((a, b) => b.g - a.g || a.j - b.j).slice(0, 8);
  const news = SITE.noticias.slice(0, 3);
  $('#app').innerHTML = `
    <div class="hero"><div><h1>${esc(atual.replace('-', ' · '))}</h1><div class="muted">Temporada atual · <a href="#/historico">ver todos os tempos →</a></div></div></div>
    <div class="grid g2 sec">${rodada(prox, '📅 Próxima rodada')}${rodada(ult, '✅ Última rodada')}</div>
    <div class="grid g2 sec">
      ${camp.map(r => `<div class="card"><h2>🏆 ${esc(r.cat)}</h2><div class="muted small" style="margin-bottom:6px">Campanha no semestre</div><div id="st-${r.cat.replace(/\W/g, '')}"></div></div>`).join('')}
    </div>
    <div class="grid g2 sec">
      <div class="card"><h2>⚽ Artilharia do semestre</h2><table>${art.map((s, i) => `<tr><td class="rk">${i + 1}</td><td>${plink(s.p)}<div class="muted small">${s.j} jogos</div></td><td class="n num" style="font-size:20px;font-weight:700">${s.g}</td></tr>`).join('') || '<tr><td class="muted">Sem gols ainda.</td></tr>'}</table></div>
      <div class="card"><h2>📰 Notícias</h2>${news.map(newsCard).join('') || '<div class="muted small">Sem notícias.</div>'}${SITE.noticias.length > 3 ? '<div style="margin-top:10px"><a class="btn" href="#/noticias">Ver todas</a></div>' : ''}</div>
    </div>`;
  for (const r of camp) table([
    { k: 'c', h: 'Clube', f: r => clink(r.c), sort: false }, { k: 'pts', h: 'Pts', n: 1 }, { k: 'j', h: 'J', n: 1 },
    { k: 'v', h: 'V', n: 1 }, { k: 'e', h: 'E', n: 1 }, { k: 'd', h: 'D', n: 1 }, { k: 'sg', h: 'SG', n: 1 },
  ], r.st, { sortKey: null })($(`#st-${r.cat.replace(/\W/g, '')}`));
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
  $('#app').innerHTML = `<div class="muted small"><a href="#/mais">Mais</a> ›</div>
    <article class="card sec rich"><h1 class="art-t">${p.icone} ${esc(p.titulo)}</h1>${p.html || '<p class="muted">Sem conteúdo.</p>'}
    <p class="muted small"><a href="${esc(p.link)}" target="_blank" rel="noopener">Ver no site oficial ↗</a></p></article>`;
};
const docIcon = n => /regul/i.test(n) ? '📘' : /disciplin/i.test(n) ? '⚖️' : /julg|puni/i.test(n) ? '🔨' : /estatut/i.test(n) ? '📜' : '📄';
PAGES.documentos = () => {
  $('#app').innerHTML = `<div class="muted small"><a href="#/mais">Mais</a> ›</div><div class="hero"><div><h1>📂 Documentos</h1><div class="muted">Regulamento, disciplina e estatuto (PDFs do site oficial)</div></div></div>
    <div class="menu sec">${SITE.documentos.map(d => `<a class="menu__i" href="${esc(d.url)}" target="_blank" rel="noopener"><i>${docIcon(d.nome)}</i><span>${esc(d.nome)}</span><b>↗</b></a>`).join('') || '<div class="empty">Nenhum documento.</div>'}</div>`;
};

// ---------- Mais ----------
PAGES.mais = () => {
  const item = (href, ic, t, sub = '') => `<a class="menu__i" href="${href}"><i>${ic}</i><span>${t}${sub ? `<small>${sub}</small>` : ''}</span><b>›</b></a>`;
  const nh = SITE.noticias.filter(ehHomenagem).length;
  $('#app').innerHTML = `<div class="hero"><div><h1>Turma do Bagaço</h1><div class="muted">Fundada em 1983</div></div></div>
    <h3 class="sec">Fique por dentro</h3><div class="menu">
      ${item('#/noticias', '📰', 'Notícias', SITE.noticias[0] ? 'Última: ' + esc(SITE.noticias[0].titulo) : '')}
      ${item('#/noticias?f=homenageados', '🎖️', 'Homenageados', nh ? nh + (nh === 1 ? ' homenagem' : ' homenagens') : '')}
      ${SITE.paginas.filter(p => ['destaques', 'eventos', 'galeria-de-fotos', 'bagaco-tv'].includes(p.id)).map(p => item('#/pagina/' + p.id, p.icone, esc(p.titulo))).join('')}
    </div>
    <h3 class="sec">Campeonato</h3><div class="menu">
      ${item('#/documentos', '📘', 'Regulamento e disciplina', 'Regulamento, julgamentos, código e estatuto')}
      ${item('#/recordes', '📈', 'Recordes e curiosidades')}${item('#/campeoes', '🏆', 'Campeões')}${item('#/goleiros', '🧤', 'Goleiros')}${item('#/comparar', '⚖️', 'Comparar jogadores')}
    </div>
    <h3 class="sec">Institucional</h3><div class="menu">
      ${SITE.paginas.filter(p => ['quem-faz-parte', 'nossa-historia', 'fundacao', 'comissao-de-disciplina', 'ouvidoria'].includes(p.id)).map(p => item('#/pagina/' + p.id, p.icone, esc(p.titulo), p.id === 'quem-faz-parte' ? 'Presidência, diretoria e conselhos' : '')).join('')}
    </div>
    <p class="muted small sec">Conteúdo institucional copiado do site oficial ${SITE.atualizado ? 'em ' + fmtDate(SITE.atualizado) : ''}. Estatísticas calculadas a partir dos jogos publicados.</p>`;
};
})();
