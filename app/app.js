/* Bagaço em Números — app de página única, sem dependências */
(() => {
const D = window.BAGACO;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pname = s => D.P[s] || s;
const cname = s => (D.C[s]?.[0] || s || '?').split(/ [-–] /)[0].trim();
const fmtDate = iso => iso ? iso.split('-').reverse().join('/') : '';
const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '–';
// dia de hoje em Brasília (toISOString é UTC: depois das 21h já viraria o dia seguinte)
const hoje = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
const dec = (a, b) => b ? (a / b).toFixed(2).replace('.', ',') : '–';
// nome curto nas listas: só o apelido ("Nino - Wesley" -> "Nino"), a não ser que o apelido se repita
// (dois "Bolinha", "Thadeo" e "Thadeo - Goleiro"...); aí fica o nome completo. O perfil mostra sempre o completo.
const apelido = n => String(n || '').split(/\s+[-–]\s+/)[0].trim();
const APELIDOS = {}; for (const n of Object.values(D.P)) { const k = apelido(n).toLowerCase(); APELIDOS[k] = (APELIDOS[k] || 0) + 1; }
const pcurto = s => { const n = pname(s), a = apelido(n); return a && APELIDOS[a.toLowerCase()] === 1 ? a : n; };
// atleta que pediu para sair do app (ferramentas/ocultar.mjs, só na cópia publicada): aparece sem nome e sem link
const plink = s => { if (/^reservado-\d+$/.test(s)) return '<span class="muted">Atleta reservado</span>'; const n = pname(s), c = pcurto(s); return `<a href="#/jogador/${encodeURIComponent(s)}"${c !== n ? ` title="${esc(n)}"` : ''}>${esc(c)}</a>`; };
const CATS = ['Sênior', 'Master', 'Super Master'];
// Siglas e cores para clubes sem escudo disponível.
const CORES = { chelsea: '#034694', 'man. united': '#da291c', 'manchester united': '#da291c', liverpool: '#c8102e', 'man. city': '#6cabdd', 'manchester city': '#6cabdd',
  arsenal: '#ef0107', tottenham: '#132257', everton: '#003399', 'aston villa': '#670e36', fulham: '#222', newcastle: '#241f20', 'west ham': '#7a263a', burnley: '#6c1d45',
  wolverhampton: '#fdb913', leicester: '#003090', internacional: '#e5050f', 'atletico mineiro': '#222', bragantino: '#d8d8d8', fluminense: '#7a0f30', goiás: '#00703c',
  fortaleza: '#11519b', argentina: '#75aadb', brasil: '#f7d117', frança: '#002395', portugal: '#c8102e', alemanha: '#222', juventus: '#222', lazio: '#87d8f7',
  'parma calcio': '#f9d71c', 'inter de milão': '#0068a8', roma: '#8e1f2f', sampdoria: '#1b5497', napoli: '#12a0d7', palermo: '#e8a1c4', fiorentina: '#592c82',
  genoa: '#a3142c', atalanta: '#1e71b8', milan: '#d4111e', sassuolo: '#00a752', valladolid: '#5e2a84', valencia: '#ee3524', espanyol: '#1a64b0', mallorca: '#c8102e',
  sevilla: '#d71a28', leganes: '#0b4ea2', betis: '#00954c', 'rayo vallecano': '#e53027', villarreal: '#ffe667', 'atletico de madrid': '#cb3524', 'real madrid': '#febe10',
  'celta de vigo': '#8ac3ee', barcelona: '#a50044',
  // 2027 – Gigantes da América
  'boca juniors': '#103f79', 'river plate': '#e30613', racing: '#6cace4', independiente: '#e2001a', 'rosário central': '#0a3a8c', 'rosario central': '#0a3a8c',
  'atlético nacional': '#00843d', 'atletico nacional': '#00843d', millonarios: '#0033a0', 'américa de cali': '#d50032', 'america de cali': '#d50032', 'santa fe': '#c8102e', 'once caldas': '#eee',
  olimpia: '#222', 'cerro porteño': '#c8102e', 'cerro porteno': '#c8102e', libertad: '#333', guaraní: '#f2c500', guarani: '#f2c500', nacional: '#0d47a1' };
const SIGLAS = { 'man. united': 'MUN', 'manchester united': 'MUN', 'man. city': 'MCI', 'manchester city': 'MCI', 'aston villa': 'AVL', 'west ham': 'WHU',
  'atletico mineiro': 'CAM', 'inter de milão': 'INT', 'parma calcio': 'PAR', 'rayo vallecano': 'RAY', 'atletico de madrid': 'ATM', 'real madrid': 'RMA', 'celta de vigo': 'CEL', wolverhampton: 'WOL',
  'boca juniors': 'BOC', 'river plate': 'RIV', independiente: 'IND', 'rosário central': 'ROS', 'rosario central': 'ROS', 'atlético nacional': 'ATN', 'atletico nacional': 'ATN',
  millonarios: 'MIL', 'américa de cali': 'AME', 'america de cali': 'AME', 'santa fe': 'SFE', 'once caldas': 'ONC', 'cerro porteño': 'CER', 'cerro porteno': 'CER', guaraní: 'GUA', guarani: 'GUA' };
const ESCUDOS = new Set([
  'alemanha', 'argentina', 'arsenal', 'aston-villa', 'atalanta', 'atletico-de-madrid',
  'atletico-mineiro', 'barcelona', 'betis', 'bragantino', 'brasil', 'burnley',
  'celta-de-vigo', 'chelsea', 'espanyol', 'everton', 'fiorentina', 'fluminense',
  'fortaleza', 'franca', 'fulham', 'genoa', 'goias', 'inter-de-milao',
  'internacional', 'juventus', 'lazio', 'leganes', 'leicester', 'liverpool',
  'mallorca', 'manchester-city', 'manchester-united', 'milan', 'napoli', 'newcastle',
  'palermo', 'parma-calcio', 'portugal', 'rayo-vallecano', 'real-madrid', 'roma',
  'sampdoria', 'sassuolo', 'sevilla', 'tottenham', 'valencia', 'valladolid',
  'villarreal', 'west-ham', 'wolverhampton',
  // 2027 – Gigantes da América
  'boca-juniors', 'river-plate', 'racing', 'independiente', 'rosario-central',
  'atletico-nacional', 'millonarios', 'america-de-cali', 'santa-fe', 'once-caldas',
  'olimpia', 'cerro-porteno', 'libertad', 'guarani', 'nacional',
]);
const ESCUDO_ALIASES = { 'man-united': 'manchester-united', 'man-city': 'manchester-city' };
const badge = s => {
  const n = (D.C[s]?.[0] || s || '').split(/ [-–] /)[0].trim(), k = n.toLowerCase();
  const cor = CORES[k] || `hsl(${[...k].reduce((h, ch) => h * 31 + ch.charCodeAt(0) >>> 0, 7) % 360} 55% 40%)`;
  const sig = SIGLAS[k] || n.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
  const claro = /^#(f|e|d)/i.test(cor);
  const fallback = `<span class="badge" style="background:${cor};color:${claro ? '#111' : '#fff'}">${esc(sig)}</span>`;
  const slug = k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const escudo = ESCUDO_ALIASES[slug] || slug;
  if (!ESCUDOS.has(escudo)) return fallback;
  return `<span class="club-crest"><img src="escudos/${escudo}.png" alt="" width="24" height="24">${fallback}</span>`;
};

// Falhas de imagem mantêm a identificação por sigla e cor.
document.addEventListener('error', event => {
  if (event.target.matches?.('.club-crest img')) event.target.parentElement.classList.add('club-crest-missing');
}, true);

// ---------- Modelo ----------
// M: [slug, date, time, season, cat, comp, home, away, hs, as, finished, hLineup, aLineup, events]
const matches = D.M.map(r => ({
  id: r[0], date: r[1], time: r[2], season: r[3], cat: r[4], comp: r[5], home: r[6], away: r[7],
  hs: r[8], as: r[9], fin: !!r[10], hl: r[11], al: r[12], ev: r[13], pen: r[14] || null, coord: r[15] || null, com: r[16] || [], sumula: r[17] || null, local: r[18] || null, todos: r[19] || null,   // todos: escalações completas, com os reservados
}));
const byId = Object.fromEntries(matches.map(m => [m.id, m]));
// gols de jogadores de bolsa, lidos dos comentários dos jogos (scraper/bolsa.py)
for (const [j, l, p, n] of D.BG || []) if (byId[j]) for (let i = 0; i < n; i++) byId[j].ev.push(['G', l, p, 'bolsa']);
const seasons = [...new Set(matches.map(m => m.season))].filter(Boolean).sort().reverse();
// nome do campeonato de cada semestre (cada ano tem um tema; 1º e 2º semestre são campeonatos separados)
// ex.: "2026-2º sem" -> "Inglês 2026 · 2º sem"
const TEMA = {};
for (const se of seasons) {
  const c = matches.find(m => m.season === se && m.comp)?.comp || '';
  let n = c.split(/\s+[–-]\s+/)[0].replace(/^Campeonato\s+/i, '').replace(/Premiere/i, 'Premier').trim();
  const ano = se.slice(0, 4); if (n && !n.includes(ano)) n += ' ' + ano;
  TEMA[se] = n ? `${n} · ${se.slice(5)}` : se;
}
const semLabel = se => TEMA[se] || se;
const resultFor = (m, side) => !m.fin || m.hs == null ? null : m.hs === m.as ? 'E' : ((side === 'h') === (m.hs > m.as) ? 'V' : 'D');

// índice: jogador -> participações
const PI = {};
const blank = () => ({ apps: [], ev: [] });
for (const m of matches) {
  for (const [side, list] of [['h', m.hl], ['a', m.al]]) for (const [p, no, pos] of list) {
    (PI[p] ||= blank()).apps.push({ m, side, no, pos });
  }
  for (const [k, side, p] of m.ev) if (p) (PI[p] ||= blank()).ev.push({ m, k, side });
}

function aggregate(p, filt = () => true) {
  const x = PI[p] || blank();
  const s = { p, j: 0, v: 0, e: 0, d: 0, g: 0, pen: 0, gc: 0, y: 0, r: 0, clubs: new Set(), seasons: new Set() };
  for (const a of x.apps) {
    if (!filt(a.m)) continue;
    const res = resultFor(a.m, a.side);
    if (!res) continue;
    s.j++; s[res === 'V' ? 'v' : res === 'E' ? 'e' : 'd']++;
    s.clubs.add(a.side === 'h' ? a.m.home : a.m.away); s.seasons.add(a.m.season);
  }
  for (const e of x.ev) {
    if (!filt(e.m)) continue;
    if (e.k === 'G' || e.k === 'P') s.g++;
    if (e.k === 'P') s.pen++;
    if (e.k === 'O') s.gc++;
    if (e.k === 'Y') s.y++;
    if (e.k === 'R' || e.k === 'Y2') s.r++;
    s.seasons.add(e.m.season);
  }
  s.pts = 3 * s.v + s.e;
  s.aprov = s.j ? s.pts / (3 * s.j) : 0;
  s.gpj = s.j ? s.g / s.j : 0;
  return s;
}
const filterFn = (cat, season) => m => (!cat || m.cat === cat) && (!season || m.season === season);
const allPlayers = () => Object.keys(PI);

function mainCat(p) {
  const c = {}; for (const a of PI[p]?.apps || []) c[a.m.cat] = (c[a.m.cat] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}
function mainPos(p) {
  const c = {}; for (const a of PI[p]?.apps || []) if (a.pos) c[a.pos] = (c[a.pos] || 0) + 1;
  const k = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0];
  return { g: 'Goleiro', d: 'Defesa', m: 'Meio-campo', a: 'Ataque' }[k] || '';
}

// ---------- Componentes ----------
function table(cols, rows, { sortKey, rank = true, id = 't' + Math.random().toString(36).slice(2) } = {}) {
  const state = { key: sortKey, dir: -1 };
  const render = () => {
    const rs = [...rows];
    if (state.key) {
      const c = cols.find(c => c.k === state.key);
      const v = c.sv || (r => r[c.k]);
      rs.sort((a, b) => { const x = v(a), y = v(b); return (x > y ? 1 : x < y ? -1 : 0) * state.dir; });
    }
    const nome = c => (c.t || String(c.h).replace(/<[^>]+>/g, '').trim() || ({ y: 'Amarelos', r: 'Vermelhos', yr: 'Cartões' })[c.k] || c.k);
    const ord = cols.filter(c => c.sort !== false);
    const barra = rows.length > 6 && ord.length > 1 ? `<div class="tbl-sort"><label>Ordenar por <select>${state.key ? '' : '<option value="">—</option>'}${ord.map(c => `<option value="${c.k}" ${state.key === c.k ? 'selected' : ''}>${esc(nome(c))}</option>`).join('')}</select></label>${state.key ? `<button type="button" class="tbl-dir">${state.dir < 0 ? '↓ maior primeiro' : '↑ menor primeiro'}</button>` : ''}</div>` : '';
    return `${barra}<div class="tbl-wrap"><table id="${id}"><thead><tr>${rank ? '<th>#</th>' : ''}${cols.map(c =>
      `<th class="${c.n ? 'n ' : ''}${c.sort !== false ? 's ' : ''}${state.key === c.k ? 'sorted' + (state.dir > 0 ? ' asc' : '') : ''}" data-k="${c.k}" title="Ordenar por ${esc(nome(c))}">${c.h}</th>`).join('')}</tr></thead><tbody>${
      rs.map((r, i) => `<tr>${rank ? `<td class="rk">${i + 1}</td>` : ''}${cols.map(c => `<td class="${c.n ? 'n' : ''} ${c.cls || ''}">${c.f ? c.f(r) : esc(r[c.k])}</td>`).join('')}</tr>`).join('')
    }</tbody></table></div>`;
  };
  const mount = host => {
    host.innerHTML = render();
    host.querySelectorAll('th.s').forEach(th => th.onclick = () => {
      const k = th.dataset.k; state.dir = state.key === k ? -state.dir : -1; state.key = k; mount(host);
    });
    const sel = host.querySelector('.tbl-sort select'); if (sel) sel.onchange = () => { state.key = sel.value || null; state.dir = -1; mount(host); };
    const dirB = host.querySelector('.tbl-dir'); if (dirB) dirB.onclick = () => { state.dir = -state.dir; mount(host); };
  };
  return mount;
}

function barChart(items, { a, b, la, lb }) {
  // barras finas com ponta arredondada (4px) presa na base, 2px entre o par, grade discreta
  const W = 640, H = 210, pad = { l: 28, r: 8, t: 20, b: 36 };
  const max = Math.max(1, ...items.map(i => Math.max(i[a], b ? i[b] : 0)));
  const passo = max <= 5 ? 1 : max <= 12 ? 2 : max <= 30 ? 5 : 10, topo = Math.ceil(max / passo) * passo;
  const bw = (W - pad.l - pad.r) / Math.max(items.length, 1);
  const y = v => pad.t + (H - pad.t - pad.b) * (1 - v / topo);
  const barra = (x, w, v, cor, dica) => { if (!v) return ''; const y0 = H - pad.b, y1 = y(v), r = Math.min(4, w / 2, y0 - y1);
    return `<path d="M${x},${y0} V${y1 + r} Q${x},${y1} ${x + r},${y1} H${x + w - r} Q${x + w},${y1} ${x + w},${y1 + r} V${y0} Z" fill="${cor}"><title>${dica}</title></path>`; };
  let g = '';
  for (let v = 0; v <= topo; v += passo) g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  items.forEach((it, i) => {
    const x = pad.l + i * bw, w = Math.min(14, bw * (b ? 0.3 : 0.5)), gap = 2;
    const x1 = x + bw / 2 - (b ? w + gap / 2 : w / 2);
    g += barra(x1, w, it[a], 'var(--bar)', `${it.label}: ${it[a]} ${la}`);
    if (b) g += barra(x1 + w + gap, w, it[b], 'var(--bar2)', `${it.label}: ${it[b]} ${lb}`);
    if (it[a]) g += `<text class="v" x="${x1 + w / 2}" y="${y(it[a]) - 5}" text-anchor="middle">${it[a]}</text>`;
    const [yr, sem] = it.label.split('-');
    g += `<text x="${x + bw / 2}" y="${H - pad.b + 15}" text-anchor="middle">${yr}</text><text x="${x + bw / 2}" y="${H - pad.b + 28}" text-anchor="middle">${sem.replace(' sem', '')}</text>`;
  });
  return `<div class="legend"><span><i style="background:var(--bar)"></i>${la}</span>${b ? `<span><i style="background:var(--bar2)"></i>${lb}</span>` : ''}</div>
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${la}${b ? ' e ' + lb : ''} por semestre">${g}</svg>`;
}

const filtersHTML = (cat, season, extra = '') => `<div class="filters">
  <select id="fcat" aria-label="Categoria"><option value="">Todas as categorias</option>${CATS.map(c => `<option ${c === cat ? 'selected' : ''}>${c}</option>`).join('')}</select>
  <select id="fsea" aria-label="Temporada"><option value="">Todas as temporadas</option>${seasons.map(s => `<option value="${esc(s)}" ${s === season ? 'selected' : ''}>${esc(semLabel(s))}</option>`).join('')}</select>${extra}</div>`;
// 'todas': nas páginas que abrem no semestre atual, "Todas as temporadas" precisa ir no endereço
const bindFilters = (base, todas = '') => {
  const go = () => { const p = new URLSearchParams(); if ($('#fcat').value) p.set('cat', $('#fcat').value); const t = $('#fsea').value || todas; if (t) p.set('t', t); if ($('#ftime')?.value) p.set('time', $('#ftime').value); location.hash = base + (p.toString() ? '?' + p : ''); };
  $('#fcat').onchange = go; $('#fsea').onchange = go; if ($('#ftime')) $('#ftime').onchange = go;
};

const curto = n => n.replace(/^Manchester /, 'Man. ').replace(/^Atletico de Madrid$/, 'Atl. Madrid').replace(/^Atletico Mineiro$/, 'Atl. Mineiro').replace(/^Wolverhampton$/, 'Wolves').replace(/^Inter de Milão$/, 'Inter').replace(/^Celta de Vigo$/, 'Celta').replace(/^Rayo Vallecano$/, 'Rayo').replace(/^Parma Calcio$/, 'Parma');
const CATCURTA = { 'Sênior': 'Sênior', 'Master': 'Master', 'Super Master': 'S. Master' };
const matchRow = (m, o = {}) => `<a class="match-row" href="#/jogo/${encodeURIComponent(m.id)}">
  <span class="dt"><b>${o.soHora ? esc(m.time) : fmtDate(m.date).slice(0, 5)}</b><small>${esc(CATCURTA[m.cat] || m.cat)}</small></span>
  <span class="h"><span class="nm" title="${esc(cname(m.home))}">${esc(curto(cname(m.home)))}</span>${badge(m.home)}</span><span class="sc ${m.fin ? '' : 'sc--vs'}">${m.fin ? `${m.hs}<i>×</i>${m.as}` : '×'}${!m.fin && m.date < hoje() ? '<small>sem<br>placar</small>' : ''}${m.pen ? `<small>pên. ${m.pen[0]}-${m.pen[1]}</small>` : ''}</span><span class="a">${badge(m.away)}<span class="nm" title="${esc(cname(m.away))}">${esc(curto(cname(m.away)))}</span></span></a>`;
const diaExtenso = d => { const t = new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };

// ---------- Páginas ----------
function pageHome(q) {
  const cat = q.get('cat') || '', season = q.get('t') || '';
  const f = filterFn(cat, season);
  const ms = matches.filter(m => f(m) && m.fin);
  const stats = allPlayers().map(p => aggregate(p, f)).filter(s => s.j || s.g || s.y || s.r);
  const goals = ms.reduce((t, m) => t + (m.hs || 0) + (m.as || 0), 0);
  const top = (key, n = 10, filt = () => true) => stats.filter(filt).sort((a, b) => b[key] - a[key] || b.j - a.j).slice(0, n);
  const minJ = season ? 5 : 20;
  const list = (rows, val, sub) => `<table>${rows.map((s, i) => `<tr><td class="rk">${i + 1}</td><td>${plink(s.p)}${sub ? `<div class="muted small">${sub(s)}</div>` : ''}</td><td class="n num" style="font-size:20px;font-weight:700">${val(s)}</td></tr>`).join('')}</table>`;
  $('#app').innerHTML = `
    <div class="hero"><div><h1>${season ? esc(season) : 'Todos os tempos'}</h1>
      <div class="muted">${esc(cat) || 'Todas as categorias'} · ${ms.length} jogos</div></div>${filtersHTML(cat, season)}</div>
    <div class="kpis">
      <div class="kpi"><div class="num">${ms.length}</div><div class="lbl">Jogos</div></div>
      <div class="kpi"><div class="num">${goals}</div><div class="lbl">Gols</div></div>
      <div class="kpi"><div class="num">${dec(goals, ms.length)}</div><div class="lbl">Gols por jogo</div></div>
      <div class="kpi"><div class="num">${stats.filter(s => s.j).length}</div><div class="lbl">Jogadores</div></div>
      <div class="kpi"><div class="num">${stats.reduce((t, s) => t + s.y, 0)}</div><div class="lbl">Amarelos</div></div>
      <div class="kpi"><div class="num">${stats.reduce((t, s) => t + s.r, 0)}</div><div class="lbl">Vermelhos</div></div>
    </div>
    <div class="grid g3">
      <div class="card"><h2>⚽ Artilheiros</h2>${list(top('g'), s => s.g, s => `${s.j} jogos · ${dec(s.g, s.j)} por jogo`)}</div>
      <div class="card"><h2>🏃 Mais jogos</h2>${list(top('j'), s => s.j, s => `${s.v}V ${s.e}E ${s.d}D`)}</div>
      <div class="card"><h2>🏆 Aproveitamento</h2>${list(top('aprov', 10, s => s.j >= minJ), s => pct(s.pts, 3 * s.j), s => `${s.j} jogos (mín. ${minJ})`)}</div>
      <div class="card"><h2>🎯 Gols por jogo</h2>${list(top('gpj', 10, s => s.j >= minJ), s => dec(s.g, s.j), s => `${s.g} gols em ${s.j} jogos`)}</div>
      <div class="card"><h2><span class="cardY"></span> Mais amarelos</h2>${list(top('y'), s => s.y, s => `${s.r} vermelho(s)`)}</div>
      </div>
    <div class="card sec"><h2>📅 Últimos jogos</h2>${ms.slice(-8).reverse().map(m => matchRow(m)).join('')}</div>`;
  bindFilters('#/');
}

function pagePlayers(q) {
  const cat = q.get('cat') || '', season = q.get('t') || '';
  const f = filterFn(cat, season);
  const rows = allPlayers().map(p => aggregate(p, f)).filter(s => s.j || s.g).map(s => ({ ...s, name: pname(s.p) }));
  $('#app').innerHTML = `<div class="hero"><div><h1>Jogadores</h1><div class="muted">${rows.length} jogadores · toque no nome para ver a ficha · toque no título da coluna para ordenar</div></div>${filtersHTML(cat, season)}</div>
    <div class="card sec" id="ptbl"></div>`;
  bindFilters('#/jogadores');
  table([
    { k: 'name', h: 'Jogador', f: r => plink(r.p), sv: r => r.name.toLowerCase() },
    { k: 'j', h: 'J', n: 1 }, { k: 'g', h: 'Gols', n: 1 },
    { k: 'gpj', h: 'G/J', n: 1, f: r => dec(r.g, r.j) },
    { k: 'v', h: 'V', n: 1 }, { k: 'e', h: 'E', n: 1 }, { k: 'd', h: 'D', n: 1 },
    { k: 'aprov', h: 'Aprov.', n: 1, f: r => pct(r.pts, 3 * r.j) },
    { k: 'y', h: '<span class="cardY"></span>', n: 1 }, { k: 'r', h: '<span class="cardR"></span>', n: 1 },
  ], rows, { sortKey: 'g' })($('#ptbl'));
}

function pagePlayer(p) {
  const x = Object.hasOwn(PI, p) ? PI[p] : null;
  if (!x) { $('#app').innerHTML = '<div class="empty">Jogador não encontrado.</div>'; return; }
  const s = aggregate(p);
  const bySeason = seasons.slice().reverse().map(se => ({ label: se, ...aggregate(p, m => m.season === se) })).filter(r => r.j || r.g);
  // por categoria
  const cats = CATS.map(c => ({ c, ...aggregate(p, m => m.cat === c) })).filter(r => r.j || r.g);
  // clubes
  const clubs = {};
  for (const a of x.apps) { if (!a.m.fin) continue; const c = a.side === 'h' ? a.m.home : a.m.away; const k = c + '|' + a.m.season; clubs[k] ||= { c, se: a.m.season, j: 0, g: 0 }; clubs[k].j++; }
  for (const e of x.ev) if (e.k === 'G' || e.k === 'P') { const c = e.side === 'h' ? e.m.home : e.m.away; const k = c + '|' + e.m.season; if (clubs[k]) clubs[k].g++; }
  // parceiros
  const mates = {};
  for (const a of x.apps) {
    const res = resultFor(a.m, a.side); if (!res) continue;
    for (const [q] of (a.side === 'h' ? a.m.hl : a.m.al)) if (q !== p) { (mates[q] ||= { p: q, j: 0, v: 0, e: 0 }).j++; if (res === 'V') mates[q].v++; if (res === 'E') mates[q].e++; }
  }
  const mateRows = Object.values(mates).sort((a, b) => b.j - a.j).slice(0, 10);
  // log de jogos
  const goalsIn = {}; for (const e of x.ev) { const o = goalsIn[e.m.id] ||= { g: 0, y: 0, r: 0, gc: 0 }; if (e.k === 'G' || e.k === 'P') o.g++; if (e.k === 'Y') o.y++; if (e.k === 'R' || e.k === 'Y2') o.r++; if (e.k === 'O') o.gc++; }
  const log = x.apps.filter(a => a.m.fin).sort((a, b) => (b.m.date + b.m.time).localeCompare(a.m.date + a.m.time));
  // goleiro: gols sofridos no lugar de gols (mesmo critério da página Goleiros: valor da súmula ou um único goleiro na escalação)
  const isGK = mainPos(p) === 'Goleiro', sofreu = {};
  if (isGK) for (const a of log) {
    const gks = (a.side === 'h' ? a.m.hl : a.m.al).filter(y => y[2] === 'g'), eu = gks.find(y => y[0] === p);
    if (!eu) continue;
    if (gks.some(y => y[4] != null)) { if (eu[4] != null) sofreu[a.m.id] = eu[4]; } else if (gks.length === 1) sofreu[a.m.id] = a.side === 'h' ? a.m.as : a.m.hs;
  }
  const gsDe = ok => { const o = { gs: 0, jg: 0, cs: 0 }; for (const a of log) { const v = sofreu[a.m.id]; if (v == null || !ok(a)) continue; o.gs += v; o.jg++; if (!v) o.cs++; } return o; };
  const G = gsDe(() => true);
  if (isGK) { for (const r of bySeason) Object.assign(r, gsDe(a => a.m.season === r.label)); for (const r of cats) Object.assign(r, gsDe(a => a.m.cat === r.c)); for (const r of Object.values(clubs)) Object.assign(r, gsDe(a => (a.side === 'h' ? a.m.home : a.m.away) === r.c && a.m.season === r.se)); }
  const gsTxt = v => v == null ? '–' : v;
  const form = log.slice(0, 10).map(a => resultFor(a.m, a.side)).reverse();
  const best = Object.entries(goalsIn).filter(([, o]) => o.g >= 3).map(([id, o]) => ({ m: byId[id], g: o.g })).sort((a, b) => b.g - a.g || b.m.date.localeCompare(a.m.date));
  // artilharia: posição no ranking geral
  const rank = allPlayers().map(q => aggregate(q)).filter(r => r.g > s.g).length + 1;
  // curiosidades da carreira (cruzando jogos, gols e adversários)
  const crono = [...log].reverse(), clubeDe = a => a.side === 'h' ? a.m.home : a.m.away, advDe = a => a.side === 'h' ? a.m.away : a.m.home;
  const seq = ok => { let m = 0, c = 0, fim = null; for (const a of crono) { if (ok(a)) { c++; if (c > m) { m = c; fim = a.m; } } else c = 0; } return { n: m, fim }; };
  const seqGol = isGK ? seq(a => sofreu[a.m.id] === 0) : seq(a => (goalsIn[a.m.id]?.g || 0) > 0), seqInv = seq(a => resultFor(a.m, a.side) !== 'D');
  const contra = {}; for (const a of crono) { const n = cname(advDe(a)), o = contra[n] ||= { n, j: 0, g: 0, v: 0, d: 0 }; o.j++; o.g += goalsIn[a.m.id]?.g || 0; const r = resultFor(a.m, a.side); if (r === 'V') o.v++; if (r === 'D') o.d++; }
  const lc = Object.values(contra), vitima = lc.filter(o => o.g).sort((a, b) => b.g - a.g || a.j - b.j)[0], carrasco = lc.filter(o => o.d >= 2).sort((a, b) => b.d / b.j - a.d / a.j || b.d - a.d)[0];
  const goleada = crono.filter(a => resultFor(a.m, a.side) === 'V').map(a => ({ a, dif: Math.abs(a.m.hs - a.m.as) })).sort((x, y) => y.dif - x.dif || (y.a.m.side === 'h' ? 0 : 0))[0];
  const menosVaz = bySeason.filter(r => r.jg >= 4).sort((a, b) => a.gs / a.jg - b.gs / b.jg || b.jg - a.jg)[0];
  const melhorSem = bySeason.filter(r => r.g).sort((a, b) => b.g - a.g || a.j - b.j)[0];
  const atual = log[0] ? BG.timeNoSemestre(p, log[0].m.season, log[0].m.cat) : null;   // de features.js: jogo de bolsa não muda o time
  const curios = [
    !isGK && melhorSem && ['📈', 'Melhor semestre', `${melhorSem.g} gols em ${melhorSem.j} jogos (${esc(melhorSem.label)})`],
    isGK && menosVaz && ['🧤', 'Semestre menos vazado', `${menosVaz.gs} gols sofridos em ${menosVaz.jg} jogos (${esc(menosVaz.label)})`],
    !isGK && seqGol.n >= 2 && ['🔥', 'Maior sequência marcando', `${seqGol.n} jogos seguidos com gol`],
    isGK && seqGol.n >= 2 && ['🧱', 'Maior sequência sem sofrer gol', `${seqGol.n} jogos seguidos`],
    seqInv.n >= 3 && ['🛡️', 'Maior sequência sem perder', `${seqInv.n} jogos`],
    !isGK && vitima && ['🎯', 'Adversário favorito', `${vitima.g} gols contra o ${esc(vitima.n)} em ${vitima.j} jogos`],
    carrasco && ['😤', 'Carrasco', `perdeu ${carrasco.d} de ${carrasco.j} jogos contra o ${esc(carrasco.n)}`],
    goleada && ['💥', 'Maior vitória', `<a href="#/jogo/${encodeURIComponent(goleada.a.m.id)}">${esc(cname(goleada.a.m.home))} ${goleada.a.m.hs} × ${goleada.a.m.as} ${esc(cname(goleada.a.m.away))}</a> <span class="muted small">${fmtDate(goleada.a.m.date)}</span>`],
  ].filter(Boolean);

  // número de camisa que ele mais usou (das escalações)
  const nums = {}; for (const a of x.apps) { const e = (a.side === 'h' ? a.m.hl : a.m.al).find(y => y[0] === p); if (e && e[1] != null && e[1] !== '') nums[e[1]] = (nums[e[1]] || 0) + 1; }
  const camisa = Object.entries(nums).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  // posição: a detalhada da lista da Diretoria (lateral, volante...); sem ela, a das escalações
  const posDet = (window.BAGACO_POSDET || {})[p] || '', posTxt = posDet && !isGK && !/goleiro/i.test(posDet) ? posDet : mainPos(p);
  const desc = [posTxt && mainCat(p) ? `${posTxt} na ${mainCat(p)}` : posTxt || mainCat(p), `${s.seasons.size} ${s.seasons.size === 1 ? 'temporada' : 'temporadas'}`, s.g ? `${rank === 1 ? '' : rank + 'º '}maior artilheiro da história` : ''].filter(Boolean).join(', ');
  $('#app').innerHTML = `
    <nav class="migalha"><a href="#/jogadores">Jogadores</a></nav>
    <div class="hero ficha pf">
      <span class="pf__foto"></span>
      <div class="ficha__id">
        <h1>${esc(pname(p))}</h1>
        <div class="pf__desc">${desc}</div>
        ${atual ? `<div class="ficha__clube">${badge(atual)} ${esc(cname(atual))}, ${esc(log[0].m.season)}${camisa ? `, camisa ${esc(camisa)}` : ''}</div>` : ''}
      </div>
      <div class="pf__forma"><span>Últimos ${form.length} jogos</span><div class="form">${form.map(r => `<span class="res ${r}" title="${r === 'V' ? 'vitória' : r === 'E' ? 'empate' : 'derrota'}">${r}</span>`).join('')}</div></div>
    </div>
    <div class="kpis pf__kpis">
      <div class="kpi"><div class="num">${s.j}</div><div class="lbl">jogos</div></div>
      ${isGK ? `<div class="kpi"><div class="num">${G.gs}</div><div class="lbl">gols sofridos</div></div>
      <div class="kpi"><div class="num">${dec(G.gs, G.jg)}</div><div class="lbl">gols sofridos por jogo</div></div>
      <div class="kpi"><div class="num">${G.cs}</div><div class="lbl">jogos sem sofrer gol</div></div>` : `<div class="kpi"><div class="num">${s.g}</div><div class="lbl">gols</div></div>
      <div class="kpi"><div class="num">${dec(s.g, s.j)}</div><div class="lbl">gols por jogo</div></div>`}
      <div class="kpi"><div class="num">${pct(s.pts, 3 * s.j)}</div><div class="lbl">aproveitamento</div></div>
      <div class="kpi"><div class="num num--ved ved${Math.min(10, `${s.v}-${s.e}-${s.d}`.length)}">${s.v}-${s.e}-${s.d}</div><div class="lbl">vitórias, empates, derrotas</div></div>
      <div class="kpi"><div class="num">${s.y}<span class="pf__barra">/</span>${s.r}</div><div class="lbl">amarelos / vermelhos</div></div>
    </div>
    ${isGK && (G.jg < s.j || s.g) ? `<p class="muted small sec">${G.jg < s.j ? `Gols sofridos contados em ${G.jg} de ${s.j} jogos: só entram os jogos em que ele era o único goleiro na escalação (ou com o valor da súmula).` : ''}${s.g ? ` Também marcou ${s.g} ${s.g > 1 ? 'gols' : 'gol'}.` : ''}</p>` : ''}
    ${curios.length ? `<div class="card sec curios"><h2>Curiosidades</h2><div class="curios__g">${curios.map(([i, t, v]) => `<div class="curio"><div><div class="curio__t">${t}</div><div class="curio__v">${v}</div></div></div>`).join('')}</div></div>` : ''}
    <div class="grid g2 sec">
      <div class="card"><h2>${isGK ? 'Gols sofridos e jogos' : 'Gols e jogos'} por semestre</h2>${barChart(bySeason.slice(-10), isGK ? { a: 'gs', b: 'jg', la: 'Gols sofridos', lb: 'Jogos contados' } : { a: 'g', b: 'j', la: 'Gols', lb: 'Jogos' })}${bySeason.length > 10 ? '<div class="muted small">Últimos 10 semestres.</div>' : ''}</div>
      <div class="card"><h2>Temporada a temporada</h2><div id="tsea"></div></div>
    </div>
    <div class="grid g2 sec">
      <div class="card"><h2>Clubes que defendeu</h2><div id="tclub"></div></div>
      <div class="card"><h2>Parceiros de time</h2><div class="muted small" style="margin-bottom:6px">Com quem mais jogou junto, e o aproveitamento da dupla</div><div id="tmate"></div></div>
    </div>
    <div class="grid g2 sec">
      ${cats.length > 1 || best.length || s.gc || s.pen ? `<div class="card">${cats.length > 1 ? '<h2>Por categoria</h2>' : ''}<div id="tcat" ${cats.length > 1 ? '' : 'hidden'}></div>
        ${best.length ? `<h3 style="margin-top:18px">Hat-tricks (${best.length})</h3>${best.slice(0, 6).map(b => `<div class="evt"><b class="num" style="font-size:18px;width:26px">${b.g}</b>${matchRow(b.m).replace('class="match-row"', 'class="match-row" style="flex:1;border:0"')}</div>`).join('')}` : ''}
        ${s.gc ? `<p class="muted small">Gols contra: ${s.gc}</p>` : ''}${s.pen ? `<p class="muted small">Gols de pênalti: ${s.pen}</p>` : ''}
      </div>` : ''}
    </div>
    <div class="card sec"><h2>Todos os jogos (${log.length})</h2><div id="tlog"></div></div>`;

  const gCol = isGK ? { k: 'gs', h: 'Sofridos', n: 1, f: r => r.jg ? r.gs : '–', sv: r => r.jg ? r.gs : -1 } : { k: 'g', h: 'Gols', n: 1 };
  table([
    { k: 'label', h: 'Temporada', f: r => esc(semLabel(r.label)), sv: r => r.label }, { k: 'j', h: 'J', n: 1 }, gCol,
    { k: 'v', h: 'V', n: 1 }, { k: 'e', h: 'E', n: 1 }, { k: 'd', h: 'D', n: 1 },
    { k: 'aprov', h: 'Aprov.', n: 1, f: r => pct(r.pts, 3 * r.j) }, { k: 'y', h: '<span class="cardY"></span>', n: 1 },
  ], bySeason.slice().reverse(), { rank: false })($('#tsea'));
  table([
    { k: 'c', h: 'Clube', f: r => esc(cname(r.c)) }, { k: 'se', h: 'Temporada', f: r => esc(semLabel(r.se)), sv: r => r.se }, { k: 'j', h: 'J', n: 1 }, gCol,
  ], Object.values(clubs).sort((a, b) => b.se.localeCompare(a.se)), { rank: false })($('#tclub'));
  table([
    { k: 'p', h: 'Jogador', f: r => plink(r.p), sv: r => pname(r.p) }, { k: 'j', h: 'Juntos', n: 1 },
    { k: 'ap', h: 'Aprov.', n: 1, f: r => pct(3 * r.v + r.e, 3 * r.j), sv: r => (3 * r.v + r.e) / r.j },
  ], mateRows)($('#tmate'));
  table([
    { k: 'c', h: 'Categoria' }, { k: 'j', h: 'J', n: 1 }, gCol, { k: 'aprov', h: 'Aprov.', n: 1, f: r => pct(r.pts, 3 * r.j) },
  ], cats, { rank: false })($('#tcat') || document.createElement('div'));
  table([
    { k: 'd', h: 'Data', f: r => fmtDate(r.m.date), sv: r => r.m.date },
    { k: 'r', h: '', f: r => `<span class="res ${resultFor(r.m, r.side)}">${resultFor(r.m, r.side)}</span>`, sort: false },
    { k: 'jg', h: 'Jogo', f: r => `<a href="#/jogo/${encodeURIComponent(r.m.id)}">${esc(cname(r.m.home))} ${r.m.hs} × ${r.m.as} ${esc(cname(r.m.away))}</a>`, sort: false },
    isGK ? { k: 'gs', h: 'Sofridos', n: 1, f: r => gsTxt(sofreu[r.m.id]), sv: r => sofreu[r.m.id] ?? -1 } : { k: 'g', h: 'Gols', n: 1, f: r => goalsIn[r.m.id]?.g || '', sv: r => goalsIn[r.m.id]?.g || 0 },
    { k: 'c', h: 'Cartões', f: r => '<span class="cardY"></span> '.repeat(goalsIn[r.m.id]?.y || 0) + '<span class="cardR"></span> '.repeat(goalsIn[r.m.id]?.r || 0), sort: false },
  ], log, { rank: false })($('#tlog'));
}

function pageMatches(q) {
  const cat = q.get('cat') || '', season = q.get('t') === 'todas' ? '' : seasons.includes(q.get('t')) ? q.get('t') : seasons[0];
  // time pelo nome: em "Todas as temporadas" junta os semestres, que têm ids diferentes
  const noFiltro = matches.filter(filterFn(cat, season)), nomes = [...new Set(noFiltro.flatMap(m => [curto(cname(m.home)), curto(cname(m.away))]))].sort((a, b) => a.localeCompare(b));
  const time = nomes.includes(q.get('time')) ? q.get('time') : '', fora = !time && q.get('time');   // trocou de semestre e o time não jogou: mostra todos e avisa
  const ms = noFiltro.filter(m => !time || curto(cname(m.home)) === time || curto(cname(m.away)) === time).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  // os totais do app (Início, História) contam só jogo com placar: aqui o que falta aparece separado, para os números baterem
  const nFeitos = ms.filter(m => m.fin).length, nSem = ms.filter(m => !m.fin && m.date < hoje()).length, nVem = ms.length - nFeitos - nSem;
  const conta = [nFeitos || !ms.length ? `${nFeitos} ${nFeitos === 1 ? 'jogo' : 'jogos'}${nSem + nVem ? ' com placar' : ''}` : '', nSem ? `${nSem} sem placar no site` : '', nVem ? `${nVem} a jogar` : ''].filter(Boolean).join(', ');
  const selTime = `<select id="ftime" aria-label="Time"><option value="">Todos os times</option>${nomes.map(n => `<option ${n === time ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  $('#app').innerHTML = `<div class="hero"><div><h1>Jogos</h1><div class="muted">${conta}${time ? ' · ' + esc(time) : ''}</div></div>${filtersHTML(cat, season, selTime)}</div>
    ${fora ? `<p class="muted sec" role="status">${esc(fora)} não tem jogos neste filtro. Mostrando todos os times.</p>` : ''}
    ${(() => { const dias = []; for (const m of ms) { const d = dias[dias.length - 1]; if (d && d.date === m.date) d.ms.push(m); else dias.push({ date: m.date, ms: [m] }); }
      return dias.map(d => `<section class="dia"><h2 class="dia__t">${esc(diaExtenso(d.date))}</h2><div class="card">${d.ms.sort((a, b) => a.time.localeCompare(b.time)).map(m => matchRow(m, { soHora: 1 })).join('')}</div></section>`).join('') || '<div class="empty">Nenhum jogo nesse filtro. Troque a categoria ou o semestre.</div>'; })()}`;
  bindFilters('#/jogos', 'todas');
}

// Goleiro de bolsa que o site só citou no comentário ("CIDÃO GOLEIRO JOGOU PARA O ARSENAL"), quando a escalação está sem goleiro.
// Só para mostrar na página do jogo: não entra na conta de jogos do atleta.
const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const GRAFIAS = [[/VILLAREAL/g, 'VILLARREAL'], [/SEVILHA/g, 'SEVILLA'], [/GENOVA/g, 'GENOA'], [/TOTTENHAN/g, 'TOTTENHAM'], [/WESTHAM/g, 'WEST HAM'], [/WOLVER?HAPTON/g, 'WOLVERHAMPTON'], [/BURLEY/g, 'BURNLEY']];
function goleiroBolsa(m, side) {
  const lista = side === 'h' ? m.todos?.[0] || m.hl : m.todos?.[1] || m.al;
  if (!lista.length || lista.some(x => x[2] === 'g') || !m.com?.length) return null;
  const alvo = semAcento(cname(side === 'h' ? m.home : m.away).split(/ [-–] /)[0]), outro = semAcento(cname(side === 'h' ? m.away : m.home).split(/ [-–] /)[0]);
  const apelidos = t => [t, ...t.split(' ').filter(w => w.length > 3 && !outro.split(' ').includes(w))];
  let txt = semAcento(m.com.map(c => c.t).join(' . '));
  for (const [errado, certo] of GRAFIAS) txt = txt.replace(errado, certo);
  const quem = nome => {
    const ids = Object.keys(D.P).filter(p => semAcento(D.P[p]).replace(/\s*[-–]\s*GOLEIRO$/, ' GOLEIRO') === nome + ' GOLEIRO');
    return { nome: nome.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase()), id: ids.length === 1 ? ids[0] : null };
  };
  const meio = '((?:(?!GOLEIRO|\\bPARA\\b|\\bPEL[OA]\\b|[./]).)*?)\\b(?:PARA|PEL[OA])\\s+(?:[OA]\\s+)?([A-Z ]+)';
  const doTime = time => apelidos(alvo).some(t => time === t || time.startsWith(t + ' '));
  // "GOLEIRO ARANHA JOGOU PARA O UNITED"
  for (const [, nome, , time] of txt.matchAll(new RegExp('\\bGOLEIRO\\s+([A-Z]+)\\s+(?=JOG)' + meio, 'g'))) if (doTime(time)) return quem(nome);
  // "CIDAO GOLEIRO E FULANO JOGARAM PARA O ARSENAL"
  // sem lookbehind: iPhone com iOS anterior ao 16.4 não entende e a página do jogo não abriria
  const re = new RegExp("\\b([A-Z][A-Z' ]*?)\\s*[-–]?\\s*\\(?GOLEIRO\\b\\)?" + meio, 'g');
  for (let r; (r = re.exec(txt));) {
    if (txt.slice(0, r.index).endsWith('GOLEIRO, ')) { re.lastIndex = r.index + 1; continue; }
    const antes = r[1], time = r[3];
    const nome = antes.split(/\bE\b|\bBOLSA\b|\bJOG[A-Z]+\b|\bDISSE\b|\bAMARELO\b/).pop().trim();
    if (doTime(time) && nome && nome.split(' ').length <= 3 && !/\b(PARA|PEL[OA]|[OA]S?|DE|FORAM)\b/.test(nome)) return quem(nome);
  }
  return null;
}

function pageMatch(id) {
  const m = Object.hasOwn(byId, id) ? byId[id] : null;
  if (!m) { $('#app').innerHTML = '<div class="empty">Jogo não encontrado.</div>'; return; }
  const evs = side => m.ev.filter(e => e[1] === side);
  const evIcon = k => ({ G: '⚽', P: '⚽ <span class="muted small">(pên.)</span>', O: '⚽ <span class="muted small">(contra)</span>', Y: '<span class="cardY"></span>', R: '<span class="cardR"></span>', Y2: '<span class="cardY"></span><span class="cardR"></span>' })[k];
  const evList = side => evs(side).map(([k, , p, b, res]) => `<div class="evt">${evIcon(k)} ${p || res ? plink(p || res) : '<span class="muted">sem autor</span>'}${b ? ' <span class="pill">bolsa</span>' : ''}</div>`).join('') || '<div class="muted small">—</div>';
  const goalsOf = side => m.ev.filter(e => e[1] === side && (e[0] === 'G' || e[0] === 'P' || e[0] === 'O')).length;
  const missing = m.fin ? Math.max(0, m.hs - goalsOf('h')) + Math.max(0, m.as - goalsOf('a')) : 0;
  const parcial = (D.PARCIAL || {})[m.id];   // só quem tem gol, cartão ou destaque na súmula
  const lineup = l => parcial ? `<div class="muted small">A escalação deste jogo não foi publicada.${l.length ? ` Pela súmula, jogaram: ${l.map(([p]) => plink(p)).join(', ')}.` : ''}</div>` : l.length ? `<table>${l.map(([p, no, pos]) => `<tr><td class="rk">${esc(no)}</td><td>${plink(p)}</td><td class="muted small">${esc({ g: 'GOL', d: 'DEF', m: 'MEI', a: 'ATA' }[pos] || '')}</td></tr>`).join('')}</table>` : '<div class="muted small">Escalação não registrada.</div>';
  const gkBolsa = side => { const g = goleiroBolsa(m, side); return g ? `<div class="evt">🧤 ${g.id ? plink(g.id) : esc(g.nome)} <span class="pill">goleiro de bolsa</span></div><div class="muted small">Pelo comentário do site. Não entra na conta de jogos do atleta.</div>` : ''; };
  $('#app').innerHTML = `
    <div class="muted small"><a href="#/jogos?t=${encodeURIComponent(m.season)}">Jogos</a> › ${esc(m.comp)}</div>
    ${(D.PREVISTOS || {})[m.id] ? '' : ''}
    <div class="card sec"><div class="muted small" style="text-align:center">${fmtDate(m.date)} · ${esc(m.time)} · ${esc(m.cat)}${m.local ? ' · ' + esc(m.local) : ''}</div>
      <div class="score"><div class="team">${badge(m.home)}<br>${esc(cname(m.home))}</div><h1 class="sr">${esc(cname(m.home))} × ${esc(cname(m.away))}</h1><div class="big">${m.fin ? `${m.hs} × ${m.as}` : 'vs'}${m.pen ? `<div class="muted small">pênaltis ${m.pen[0]} × ${m.pen[1]}</div>` : ''}</div><div class="team">${badge(m.away)}<br>${esc(cname(m.away))}</div></div>
      ${(() => { const esc0 = !m.fin && (D.ESC || {})[m.id]; const su = (D.SU || {})[m.id] || (esc0 ? [null, null, null, esc0[0], esc0.slice(1)] : null); if (!su) return ''; const [nome, lado, pid, arb, as] = su;
        return `<div class="sumario">${nome ? `<div><span>⭐ Destaque do jogo</span><b>${pid ? plink(pid) : esc(nome)}</b>${lado ? ` <span class="muted small">${esc(cname(lado === 'h' ? m.home : m.away))}</span>` : ''}</div>` : ''}<div><span>${esc0 ? 'Arbitragem escalada' : 'Árbitro'}</span><b>${esc(arb)}</b>${as?.length ? ` <span class="muted small">assistentes ${as.map(esc).join(' e ')}</span>` : ''}</div></div>`; })()}
      ${missing ? `<div class="note">ℹ️ ${missing === 1 ? '1 gol deste jogo está' : missing + ' gols deste jogo estão'} sem autor no site oficial, por isso não entram na artilharia.</div>` : ''}</div>
    ${m.fin ? '' : (() => {
      const camp = c => { const js = matches.filter(x => x.fin && x.season === m.season && (x.home === c || x.away === c)).sort((a, b) => a.date.localeCompare(b.date));
        const r = js.map(x => resultFor(x, x.home === c ? 'h' : 'a')); const v = r.filter(z => z === 'V').length, e = r.filter(z => z === 'E').length;
        return `<div class="camp"><div class="camp__t">${badge(c)} ${esc(cname(c))}</div><div class="camp__n"><b>${3 * v + e}</b> pts em ${js.length} jogos · ${v}V ${e}E ${js.length - v - e}D</div><div class="form">${r.slice(-5).map(z => `<span class="res ${z}">${z}</span>`).join('')}</div></div>`; };
      const nh = cname(m.home), na = cname(m.away);
      const h2h = matches.filter(x => x.fin && x !== m && x.cat === m.cat && x.season === m.season && ((cname(x.home) === nh && cname(x.away) === na) || (cname(x.home) === na && cname(x.away) === nh))).sort((a, b) => b.date.localeCompare(a.date));
      return `<div class="card sec"><h2>Como chegam</h2><div class="grid g2">${camp(m.home)}${camp(m.away)}</div></div>
        <div class="card sec"><h2>Confronto direto</h2>${h2h.length ? `<div class="muted small">Neste semestre (${esc(semLabel(m.season))}): ${(() => { const v = h2h.filter(x => (cname(x.home) === nh ? x.hs > x.as : x.as > x.hs)).length, d = h2h.filter(x => (cname(x.home) === nh ? x.hs < x.as : x.as < x.hs)).length; return `${esc(nh)} ${v} vitória${v === 1 ? '' : 's'}, ${h2h.length - v - d} empate${h2h.length - v - d === 1 ? '' : 's'}, ${esc(na)} ${d} vitória${d === 1 ? '' : 's'}`; })()}. Os times são remontados a cada semestre.</div>${h2h.slice(0, 8).map(x => matchRow(x)).join('')}` : `<div class="muted">Primeiro encontro entre ${esc(nh)} e ${esc(na)} neste semestre.</div>`}</div>
        <div class="muted small sec">${m.date < hoje() ? 'O site oficial não publicou o resultado deste jogo.' : 'Escalação, gols e cartões aparecem aqui depois que o resultado for lançado no site oficial.'}</div>`;
    })()}
    ${m.sumula ? `<details class="card sec sumula"><summary><b>Súmula do jogo</b> <span class="muted small">foto do site oficial: bolsa, presenças, árbitro e destaque do jogo</span></summary><a href="${esc(m.sumula)}" target="_blank" rel="noopener"><img src="${esc(m.sumula)}" alt="Súmula de ${esc(cname(m.home))} × ${esc(cname(m.away))}" loading="lazy"></a><div class="muted small">Toque na imagem para abrir em tamanho real.</div></details>` : ''}
    ${m.fin ? `<div class="grid g2 sec">
      <div class="card"><h3>${esc(cname(m.home))}</h3>${evList('h')}<h3 style="margin-top:16px">Escalação</h3>${lineup(m.todos?.[0] || m.hl)}${gkBolsa('h')}</div>
      <div class="card"><h3>${esc(cname(m.away))}</h3>${evList('a')}<h3 style="margin-top:16px">Escalação</h3>${lineup(m.todos?.[1] || m.al)}${gkBolsa('a')}</div>
    </div>` : ''}`;
}

function pageCompare(q) {
  const a = q.get('a') || '', b = q.get('b') || '';
  const opts = sel => allPlayers().sort((x, y) => pname(x).localeCompare(pname(y))).map(p => `<option value="${esc(p)}" ${p === sel ? 'selected' : ''}>${esc(pname(p))}</option>`).join('');
  let body = '<div class="empty">Escolha dois jogadores.</div>';
  if (a && b && PI[a] && PI[b]) {
    const A = aggregate(a), B = aggregate(b);
    const rows = [
      ['Jogos', A.j, B.j], ['Gols', A.g, B.g], ['Gols por jogo', A.gpj, B.gpj, v => dec(v, 1)],
      ['Vitórias', A.v, B.v], ['Empates', A.e, B.e, null, 0], ['Derrotas', A.d, B.d, null, -1],
      ['Aproveitamento', A.aprov, B.aprov, v => Math.round(v * 100) + '%'],
      ['Temporadas', A.seasons.size, B.seasons.size], ['Amarelos', A.y, B.y, null, -1], ['Vermelhos', A.r, B.r, null, -1],
    ];
    // jogos juntos / contra
    let tog = 0, vs = 0, aw = 0, bw = 0, tv = 0;
    for (const x of PI[a].apps) {
      const m = x.m; const other = (PI[b].apps.find(y => y.m === m)); if (!other || !m.fin) continue;
      if (other.side === x.side) { tog++; if (resultFor(m, x.side) === 'V') tv++; }
      else { vs++; const r = resultFor(m, x.side); if (r === 'V') aw++; if (r === 'D') bw++; }
    }
    body = `<div class="card sec"><table class="cmp">${rows.map(([l, x, y, f, dir = 1]) => {
      const fx = f ? f(x) : x, fy = f ? f(y) : y;
      const bx = dir && (dir > 0 ? x > y : x < y), by = dir && (dir > 0 ? y > x : y < x);
      return `<tr><td class="${bx ? 'best' : ''}">${fx}</td><td>${l}</td><td class="${by ? 'best' : ''}">${fy}</td></tr>`;
    }).join('')}</table></div>
    <div class="grid g2 sec">
      <div class="card"><h3>🤝 Juntos no mesmo time</h3><div class="num" style="font-size:34px">${tog} jogos</div><div class="muted">${tv} vitórias (${pct(tv, tog)})</div></div>
      <div class="card"><h3>⚔️ Frente a frente</h3><div class="num" style="font-size:34px">${vs} jogos</div><div class="muted">${esc(pname(a))} venceu ${aw} · ${esc(pname(b))} venceu ${bw} · ${vs - aw - bw} empates</div></div>
    </div>`;
  }
  $('#app').innerHTML = `<div class="hero"><div><h1>Comparar</h1></div></div>
    <div class="filters sec"><select id="ca"><option value="">Jogador A…</option>${opts(a)}</select><select id="cb"><option value="">Jogador B…</option>${opts(b)}</select></div>${body}`;
  const go = () => location.hash = `#/comparar?a=${encodeURIComponent($('#ca').value)}&b=${encodeURIComponent($('#cb').value)}`;
  $('#ca').onchange = go; $('#cb').onchange = go;
}

// ---------- Busca ----------
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f'´`’]/g, '').toLowerCase();
const index = allPlayers().map(p => ({ p, k: norm(pname(p)) }));
// times: um por nome e categoria, abrindo no semestre mais recente (nomes iguais têm ids diferentes a cada campeonato)
const times = (() => {
  const u = {};
  for (const m of matches) for (const c of [m.home, m.away]) { const n = curto(cname(c)), k = n + '|' + m.cat; if (!u[k] || m.date > u[k].d) u[k] = { c, n, cat: m.cat, d: m.date, s: m.season }; }
  return Object.values(u).map(t => ({ ...t, k: norm(`${t.n} ${cname(t.c)} ${t.cat}`) })).sort((a, b) => b.d.localeCompare(a.d) || a.n.localeCompare(b.n));
})();
let sel = 0;
$('#q').addEventListener('input', () => {
  const v = norm($('#q').value.trim());
  const box = $('#qres');
  if (!/[a-z0-9]/.test(v)) { box.hidden = true; return; }
  const ps = v.split(/[\s-]+/).filter(Boolean);   // palavras em qualquer ordem
  // time só quando a palavra começa um nome de time; "senior" sozinho não lista todos
  const tms = times.filter(t => norm(t.n + ' ' + cname(t.c)).split(' ').some(x => x.startsWith(ps[0])) && ps.every(p => t.k.includes(p))).slice(0, 5);
  const hits = index.filter(i => ps.every(p => i.k.includes(p))).slice(0, 12 - tms.length);
  sel = 0;
  box.innerHTML = [...tms.map(t => [`#/clube/${encodeURIComponent(t.c)}`, `${badge(t.c)} ${esc(t.n)}`, `Time, ${esc(t.cat)}, ${esc(t.s)}`]),
    ...hits.map(h => [`#/jogador/${encodeURIComponent(h.p)}`, esc(pname(h.p)), esc(mainCat(h.p))])]
    .map(([href, t, sub], i) => `<a href="${href}" class="${i === 0 ? 'sel' : ''}">${t} <span class="muted small">${sub}</span></a>`).join('') || '<div class="muted small" style="padding:10px 14px">Nada encontrado</div>';
  box.hidden = false;
});
$('#q').addEventListener('keydown', e => {
  const links = [...$('#qres').querySelectorAll('a')];
  if (!links.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length; links.forEach((l, i) => l.classList.toggle('sel', i === sel)); }
  if (e.key === 'Enter' && links[sel]) links[sel].click();
  if (e.key === 'Escape') $('#qres').hidden = true;
});
// tocar num resultado fecha a lista mesmo quando a pessoa já está na página dele
document.addEventListener('click', e => { if (e.target.closest('#qres a')) { $('#q').value = ''; $('#q').blur(); $('#qres').hidden = true; } else if (!e.target.closest('.search')) $('#qres').hidden = true; });

// ---------- Rotas ----------
function route() {
  const [path, qs] = location.hash.slice(1).split('?');
  const q = new URLSearchParams(qs || '');
  const dec = s => { try { return decodeURIComponent(s); } catch { return s; } };
  const parts = (path || '/').split('/').filter(Boolean).map(dec);
  const name = parts[0] || 'home';
  const navOf = { time: 'tabelas', erro: 'mais', inscricao: 'mais', instalar: 'mais', notificacoes: 'mais', historia: 'mais', presenca: 'mais', prelecao: 'mais', vestiario: 'mais', premios: 'mais', conferir: 'mais', avisos: 'mais', resumo: 'mais', sumulas: 'mais', simulador: 'tabelas', jogador: 'jogadores', eu: 'mais', retrospectiva: 'mais', jogo: 'jogos', comparar: 'mais', goleiros: 'mais', clube: 'tabelas', campeoes: 'mais', recordes: 'mais', noticias: 'mais', noticia: 'mais', pagina: 'mais', documentos: 'mais', historico: 'home', regras: 'mais', cartoes: 'mais', diretoria: 'mais' };
  document.querySelectorAll('[data-nav]').forEach(a => { const on = a.dataset.nav === (navOf[name] || name); a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $('#qres').hidden = true; $('#q').value = '';
  (Object.hasOwn(PAGES, name) ? PAGES[name] : PAGES.home)(q, parts);
  // só volta ao topo quando muda de página; trocar aba, filtro ou time na mesma página mantém a posição
  // cada tela com o seu nome: ajuda no histórico, nos favoritos e em quem usa leitor de tela
  const h1 = $('#app h1')?.cloneNode(true); h1?.querySelectorAll('.club-crest, .badge, svg').forEach(e => e.remove());
  const nomeTela = name === 'home' ? '' : (h1?.textContent || '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}|×+]/gu, '').replace(/\s+/g, ' ').trim();
  document.title = (nomeTela ? nomeTela + ' | ' : '') + 'Bagaço em Números';
  if (path !== ultimaRota) window.scrollTo(0, 0);
  ultimaRota = path;
}
let ultimaRota = null;
const PAGES = { home: q => pageHome(q), jogadores: q => pagePlayers(q), jogador: (q, p) => pagePlayer(p[1]), jogos: q => pageMatches(q), jogo: (q, p) => pageMatch(p[1]), comparar: q => pageCompare(q) };
// API interna para os módulos extras (features.js)
window.BG = { hoje, badge, D, $, esc, pname, pcurto, curto, semLabel, cname, fmtDate, pct, dec, plink, CATS, matches, byId, seasons, resultFor, PI, aggregate, filterFn, allPlayers, mainCat, mainPos, table, barChart, filtersHTML, bindFilters, matchRow, PAGES };
window.addEventListener('hashchange', route);
$('#upd').textContent = fmtDate(D.updated);
window.addEventListener('DOMContentLoaded', route);
if (document.readyState !== 'loading') setTimeout(route);

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
