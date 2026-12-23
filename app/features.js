/* Módulos extras: tabelas, campeões, clubes, goleiros, recordes, cartão para compartilhar */
(() => {
const B = window.BG;
const { $, esc, pname, cname, fmtDate, pct, dec, plink, CATS, matches, seasons, resultFor, PI, aggregate, filterFn, allPlayers, table, filtersHTML, bindFilters, matchRow, PAGES } = B;

const isKO = c => /semif|fina[il]|coloc|lugar/i.test(c || '');
const clink = (s, t, showBadge = true) => `<a href="#/clube/${encodeURIComponent(s)}${t ? '?t=' + encodeURIComponent(t) : ''}">${showBadge ? B.badge(s) + ' ' : ''}${esc(B.curto(cname(s)))}</a>`;
const fin = matches.filter(m => m.fin && m.hs != null);

// ---------- Classificação ----------
// No 2º semestre de 2020 a liga dava 3 pontos por vitória, 2 por empate e 1 por derrota (tabelas oficiais do site).
const pontosDe = season => season === '2020-2º sem' ? [3, 2, 1] : [3, 1, 0];
function standings(ms) {
  const t = {}, [pv, pe, pd] = pontosDe(ms[0]?.season);
  for (const m of ms) {
    if (!m.fin || m.hs == null) continue;
    for (const [c, g, s] of [[m.home, m.hs, m.as], [m.away, m.as, m.hs]]) {
      const o = t[c] ||= { c, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 };
      o.j++; o.gp += g; o.gc += s;
      if (g > s) { o.v++; o.pts += pv; } else if (g === s) { o.e++; o.pts += pe; } else { o.d++; o.pts += pd; }
    }
  }
  return Object.values(t).map(o => ({ ...o, sg: o.gp - o.gc }))
    .sort((a, b) => b.pts - a.pts || b.v - a.v || b.sg - a.sg || b.gp - a.gp);
}
// Bônus de turno (Regulamento do 2º sem 2026, art. 34, par. 1º): o 1º e o 2º do 1º e do 2º turno levam 1 ponto cada para o
// 3º turno, e acumula (1º no 1º turno e 2º no 2º = começa o 3º com 2 pontos). No 2º turno os pontos começam do zero, como no site.
// Sem 3º turno (Master com 7 times: 2024-2, 2025-1 e 2026-1), o 2º é o turno decisivo: o bônus entra nele e os 4 primeiros vão à
// semifinal. É o que bate com as semifinais publicadas: 2025-1 só dá Espanyol em 4º com o bônus, e 2024-2 só dá Sampdoria em 1º.
// Semestres antigos tiveram outras contas: nesses vale o bônus da tabela oficial, gravado em D.BONUS (manual.js).
const turnoN = c => +(((c || '').match(/(\d)º\s*Turno/i) || [])[1] || 0);
function tabelaTurno(ms, bonus = {}) {
  const st = standings(ms).map(o => ({ ...o, bonus: bonus[o.c] || 0, pts: o.pts + (bonus[o.c] || 0) }));
  for (const c of Object.keys(bonus)) if (!st.some(o => o.c === c)) st.push({ c, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, sg: 0, pts: bonus[c], bonus: bonus[c] });
  // confronto direto: primeiro os pontos (vitórias menos derrotas), depois o saldo de gols
  const h2h = (a, b) => { let x = 0, s = 0; for (const m of ms) if (m.fin && m.hs != null && [m.home, m.away].includes(a.c) && [m.home, m.away].includes(b.c)) { const ga = m.home === a.c ? m.hs : m.as, gb = m.home === a.c ? m.as : m.hs; x += Math.sign(gb - ga); s += gb - ga; } return x || s; };
  return st.sort((a, b) => b.pts - a.pts || b.v - a.v || b.sg - a.sg || b.gp - a.gp || h2h(a, b));
}
// semestre e categoria sem 3º turno: já teve semifinal sem ele ou tem 7 times (com 7, os dois turnos ocupam o calendário)
const semTerceiro = (season, cat) => { const ms = matches.filter(m => m.season === season && m.cat === cat);
  return !ms.some(m => turnoN(m.comp) === 3) && (ms.some(m => /semif/i.test(m.comp)) || new Set(ms.filter(m => turnoN(m.comp)).flatMap(m => [m.home, m.away])).size >= 7); };
function bonusTurno(season, cat, comp) {
  const oficial = (B.D.BONUS || {})[comp];   // valor da tabela do site, quando foi lido (manual.js)
  if (oficial) return { ...oficial };
  const bonus = {}, n = turnoN(comp);
  if (n < (semTerceiro(season, cat) ? 2 : 3)) return bonus;
  const comps = [...new Set(matches.filter(m => m.season === season && m.cat === cat && turnoN(m.comp)).map(m => m.comp))].sort((a, b) => turnoN(a) - turnoN(b));
  for (const c of comps) { if (turnoN(c) >= n) break;
    tabelaTurno(matches.filter(m => m.comp === c), bonusTurno(season, cat, c)).slice(0, 2).forEach(o => bonus[o.c] = (bonus[o.c] || 0) + 1); }
  return bonus;
}
B.bonusTurno = bonusTurno; B.tabelaTurno = tabelaTurno; B.semTerceiro = semTerceiro;
// gols de bolsa (por time que não é o dele): contam na ficha, não na artilharia do semestre
B.golsBolsa = (p, f) => (B.D.BG || []).reduce((t, [j, , q, n]) => q === p && B.byId[j] && f(B.byId[j]) ? t + n : t, 0);
// legenda das siglas, embaixo das tabelas
const SIGLA = { Pts: 'pontos', J: 'jogos', V: 'vitórias', E: 'empates', D: 'derrotas', GP: 'gols feitos', GC: 'gols sofridos', SG: 'saldo de gols', '%': 'aproveitamento', 'Aprov.': 'aproveitamento', 'G/J': 'gols por jogo' };
B.legenda = (...l) => `<p class="muted small" style="margin:10px 0 0">${l.map(k => `${k}:&nbsp;${SIGLA[k].replace(/ /g, "&nbsp;")}`).join(' · ')}</p>`;
const campaign = (season, cat) => tabelaTurno(fin.filter(m => m.season === season && m.cat === cat && !isKO(m.comp)));
const rankOf = (st, c) => st.findIndex(x => x.c === c);

// ---------- Campeões ----------
// Regra observada nos dados: mata-mata empatado -> avança o time de melhor campanha.
const officialTitle = r => ['final', 'final-penaltis', 'oficial'].includes(r.type);
const champions = [];
for (const season of seasons.slice().reverse()) for (const cat of CATS) {
  const ms = matches.filter(m => m.season === season && m.cat === cat);
  if (!ms.length) continue;
  const st = campaign(season, cat);
  const isFinal = c => /\bfina(l|is)\b/i.test(c) && !/semi/i.test(c);
  const semis = ms.filter(m => /semif/i.test(m.comp) && m.fin && m.hs != null);
  const ms3 = fin.filter(m => m.season === season && m.cat === cat && /3º\s*turno|terceiro turno/i.test(m.comp));
  const t3 = ms3.length ? tabelaTurno(ms3, bonusTurno(season, cat, ms3[0].comp)) : [];
  const ref = t3.length ? t3 : st;
  const byPen = m => m.pen ? (m.pen[0] > m.pen[1] ? m.home : m.pen[1] > m.pen[0] ? m.away : null) : null;
  const winnerOf = m => m.hs > m.as ? m.home : m.as > m.hs ? m.away : (byPen(m) || (rankOf(ref, m.home) <= rankOf(ref, m.away) ? m.home : m.away));
  const semiWinners = new Set(semis.map(winnerOf));
  // a competição "Finais" às vezes inclui a disputa de 3º lugar: a final é o jogo entre os vencedores das semis
  const finals = ms.filter(m => isFinal(m.comp) && m.fin && m.hs != null);
  // semifinal empatada sem os pênaltis no site: a final é o único jogo de "Finais" sem ninguém que perdeu a semifinal no placar
  const perdeu = new Set(semis.filter(m => m.hs !== m.as || byPen(m)).map(m => winnerOf(m) === m.home ? m.away : m.home));
  const semDerrotado = perdeu.size || ms.some(m => /3º\s*(lugar|coloc)/i.test(m.comp)) ? finals.filter(m => !perdeu.has(m.home) && !perdeu.has(m.away)) : [];
  const final = finals.find(m => semiWinners.size === 2 && semiWinners.has(m.home) && semiWinners.has(m.away)) || (semiWinners.size ? semDerrotado.length === 1 && semDerrotado[0] : finals[0]) || null;
  const lastDate = ms.reduce((d, m) => m.date > d ? m.date : d, '');
  // só o semestre mais recente pode estar "em andamento"; jogos antigos sem placar são ignorados
  const ongoing = season === seasons[0] && !final;
  let row = { season, cat, st, leader: st[0]?.c };
  if (final) {
    const draw = final.hs === final.as, pw = byPen(final);
    if (draw && !pw) row = { ...row, type: 'finalistas', finalists: [final.home, final.away], match: final };
    else { const w = draw ? pw : winnerOf(final), l = w === final.home ? final.away : final.home;
      row = { ...row, type: draw ? 'final-penaltis' : 'final', champ: w, vice: l, match: final }; }
  } else if (ongoing) {
    row = { ...row, type: 'andamento' };
  } else if (semis.length === 2) {
    row = { ...row, type: 'finalistas', finalists: semis.map(winnerOf) };
  } else {
    row = { ...row, type: 'campanha', champ: st[0]?.c, vice: st[1]?.c };
  }
  const oficial = (B.D.CAMP || {})[season + '|' + cat];
  if (oficial && !officialTitle(row)) row = { season, cat, st, leader: row.leader, type: 'oficial', ...oficial };
  const finalistas = (B.D.FINALISTAS || {})[season + '|' + cat];
  if (finalistas && row.type === 'campanha') row = { season, cat, st, leader: row.leader, type: 'finalistas', finalists: finalistas };
  row.lastDate = lastDate;
  champions.push(row);
}
// time do atleta no semestre e categoria: o do último jogo dele que não foi de bolsa (marca no manual.js); se todos foram, o do último
const doTime = (p, season, cat) => (PI[p]?.apps || []).filter(a => a.m.season === season && a.m.cat === cat && resultFor(a.m, a.side)).sort((a, b) => (a.m.date + a.m.time).localeCompare(b.m.date + b.m.time));
const ehBolsa = (p, a) => !!(a.side === 'h' ? a.m.hl : a.m.al).find(x => x[0] === p)?.[5];
B.timeNoSemestre = (p, season, cat) => { const js = doTime(p, season, cat), a = js.filter(x => !ehBolsa(p, x)).at(-1) || js.at(-1); return a ? (a.side === 'h' ? a.m.home : a.m.away) : null; };
// títulos por jogador (só finais decididas)
// 'fim' = só quem terminou o semestre no time campeão; 'qualquer' = todos que jogaram por ele no semestre (regra até 23/12/2026)
const CRITERIO_TITULO = 'fim';
const titles = {};
for (const r of champions) if (officialTitle(r)) {
  const seen = new Set();
  for (const m of fin.filter(m => m.season === r.season && m.cat === r.cat)) {
    for (const [side, list] of [['h', m.hl], ['a', m.al]]) {
      if ((side === 'h' ? m.home : m.away) !== r.champ) continue;
      for (const [p] of list) if (!seen.has(p) && (CRITERIO_TITULO !== 'fim' || B.timeNoSemestre(p, r.season, r.cat) === r.champ)) { seen.add(p); (titles[p] ||= []).push(r); }
    }
  }
}
B.officialTitle = officialTitle; B.champCard = r => champCard(r); B.champions = champions; B.titles = titles; B.standings = standings;

const howLabel = r => ({
  final: `Venceu a final ${r.match ? `(${r.match.home === r.champ ? `${r.match.hs} × ${r.match.as}` : `${r.match.as} × ${r.match.hs}`})` : ''}`,
  'final-penaltis': `Final ${r.match?.pen ? `${r.match.hs} × ${r.match.as}, pênaltis ${(r.match.home === r.champ ? r.match.pen : [...r.match.pen].reverse()).join(' × ')}` : 'nos pênaltis'}`,
  finalistas: r.match ? `Final ${r.match.hs} × ${r.match.as} · pênaltis não registrados no site` : 'Final não registrada no site',
  campanha: 'Melhor campanha (sem final registrada)',
  andamento: 'Em andamento',
  oficial: 'Campeão anunciado pela liga (placar da final não publicado)',
})[r.type];

function champCard(r) {
  if (r.type === 'andamento') {
    return `<div class="card"><div class="muted small">${esc(r.cat)} · ${esc(r.season)}</div><h3 style="margin:4px 0">⏳ Em andamento</h3>
      <div class="muted small">Líder: ${r.leader ? clink(r.leader, r.season) : '–'}</div></div>`;
  }
  if (r.type === 'finalistas') {
    return `<div class="card"><div class="muted small">${esc(r.cat)} · ${esc(r.season)}</div><h3 style="margin:4px 0">🥇 ${r.finalists.map(c => clink(c, r.season)).join(' × ')}</h3>
      <div class="muted small">Finalistas · ${howLabel(r)}</div></div>`;
  }
  return `<div class="card champ ${officialTitle(r) ? 'gold' : ''}"><div class="muted small">${esc(r.cat)} · ${esc(r.season)}</div>
    <h3 style="margin:4px 0">${officialTitle(r) ? '🏆' : '⭐'} ${clink(r.champ, r.season)}</h3>
    <div class="muted small">${howLabel(r)}${r.vice ? ` · Vice: ${clink(r.vice, r.season)}` : ''}${r.terceiro ? ` · 3º: ${clink(r.terceiro, r.season)}` : ''}</div></div>`;
}

// ---------- Página: Tabelas ----------
PAGES.tabelas = q => {
  // uma tabela por vez: temporada, categoria e fase escolhidas nos seletores
  const season = seasons.includes(q.get('t')) ? q.get('t') : seasons[0];
  const doSem = matches.filter(m => m.season === season);
  const catsSem = CATS.filter(c => doSem.some(m => m.cat === c));
  const cat = catsSem.includes(q.get('cat')) ? q.get('cat') : catsSem[0];
  const ms = doSem.filter(m => m.cat === cat);
  const comps = [...new Set(ms.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(m => m.comp))];
  const curto = c => { const p = c.split(/\s+[–-]\s+/).slice(1).filter(x => !CATS.some(k => k.toLowerCase() === x.toLowerCase()) && !/semestre/i.test(x)); const t = (p.join(' – ') || c).trim(); return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase().replace(/(\d)º/g, '$1º'); };
  const turnos = comps.filter(c => !isKO(c)), mata = comps.filter(isKO);
  const fases = [['geral', 'Geral'], ...turnos.map((c, i) => ['t' + i, curto(c)]), ...(mata.length ? [['mm', 'Mata-mata']] : [])];
  const fase = fases.some(f => f[0] === q.get('fase')) ? q.get('fase') : 'geral';
  const r = champions.find(x => x.season === season && x.cat === cat);
  const link = extra => '#/tabelas?' + new URLSearchParams({ t: season, cat, fase, ...extra });
  const jogou = ms.some(m => m.fin), primeiro = ms.map(m => m.date).sort()[0];
  const zero = lista => jogou ? lista : [...new Set(ms.flatMap(m => [m.home, m.away]))].sort((a, b) => cname(a).localeCompare(cname(b))).map(c => ({ c, pts: 0, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, sg: 0 }));
  const situacao = !r ? '' : !jogou ? `O campeonato ainda não começou. Primeiro jogo em ${fmtDate(primeiro)}.` : r.type === 'andamento' ? `Em andamento. Líder: ${r.leader ? clink(r.leader, season) : '–'}`
    : r.type === 'finalistas' ? `Finalistas: ${r.finalists.map(c => clink(c, season)).join(' e ')}`
    : `${officialTitle(r) ? 'Campeão' : 'Melhor campanha'}: ${clink(r.champ, season)}${r.vice ? `. Vice: ${clink(r.vice, season)}` : ''}`;
  $('#app').innerHTML = `<div class="tab__topo"><h1>Tabelas</h1>
      <label class="tab__sel">Temporada <select id="tabT" aria-label="Temporada">${seasons.map(t => `<option value="${esc(t)}" ${t === season ? 'selected' : ''}>${esc(B.semLabel(t))}</option>`).join('')}</select></label></div>
    <div class="seg tab__seg" role="tablist" aria-label="Categoria">${catsSem.map(c => `<a class="segl ${c === cat ? 'on' : ''}" href="${link({ cat: c, fase: 'geral' })}">${esc(c)}</a>`).join('')}</div>
    <div class="tab__fases" role="tablist" aria-label="Fase">${fases.map(([k, n]) => `<a class="tab__f ${k === fase ? 'on' : ''}" href="${link({ fase: k })}">${esc(n)}</a>`).join('')}</div>
    ${situacao ? `<p class="tab__sit">${situacao}</p>` : ''}
    <div class="card sec" id="tabC"></div>
    <p class="tab__links"><a href="#/simulador?cat=${encodeURIComponent(cat)}">${B.semestreAcabou?.(seasons[0]) ? 'Simulador: e se o resultado fosse outro?' : 'Simulador: quem classifica conforme os resultados que faltam'}</a> · <a href="#/campeoes">Todos os campeões</a></p>`;
  $('#tabT').onchange = e => { location.hash = '#/tabelas?' + new URLSearchParams({ t: e.target.value, cat }); };
  const cols = [
    { k: 'c', h: 'Clube', f: r => clink(r.c, season), sort: false }, { k: 'pts', h: 'Pts', n: 1 }, { k: 'j', h: 'J', n: 1 },
    { k: 'v', h: 'V', n: 1 }, { k: 'e', h: 'E', n: 1 }, { k: 'd', h: 'D', n: 1 },
    { k: 'gp', h: 'GP', n: 1 }, { k: 'gc', h: 'GC', n: 1 }, { k: 'sg', h: 'SG', n: 1 }, { k: 'ap', h: '%', n: 1, f: r => pct(3 * r.v + r.e, 3 * r.j), sort: false },
  ];
  const alvo = $('#tabC'), siglas = B.legenda('Pts', 'J', 'V', 'E', 'D', 'GP', 'GC', 'SG', '%');
  document.querySelector('.tab__f.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  alvo.innerHTML = '<div></div>'; const quadro = alvo.firstElementChild;   // a tabela se redesenha ao ordenar: as notas e os jogos ficam fora dela
  if (fase === 'geral') {
    table(cols, zero(campaign(season, cat)), { sortKey: null })(quadro);
    alvo.insertAdjacentHTML('beforeend', siglas + '<p class="muted small" style="margin:10px 0 0">Soma de todos os turnos, sem mata-mata. Sem os pontos de bônus de turno do regulamento, então pode diferir um pouco da tabela oficial.' + (season === '2020-2º sem' ? ' Neste semestre a liga dava 3 pontos por vitória, 2 por empate e 1 por derrota.' : '') + '</p>');
  } else if (fase === 'mm') {
    alvo.innerHTML = mata.map(c => `<h3 class="tab__h3">${esc(curto(c))}</h3>${ms.filter(m => m.comp === c).map(matchRow).join('')}`).join('');
  } else {
    const c = turnos[+fase.slice(1)];
    const bon = bonusTurno(season, cat, c);
    table(cols.map(x => x.k === 'c' ? { ...x, f: r => clink(r.c, season) + (r.bonus ? ` <span class="muted small" title="bônus por 1º/2º lugar em turno anterior">+${r.bonus}</span>` : '') } : x), tabelaTurno(ms.filter(m => m.comp === c), bon), { sortKey: null })(quadro);
    alvo.insertAdjacentHTML('beforeend', siglas);
    if (Object.keys(bon).length) alvo.insertAdjacentHTML('beforeend', '<p class="muted small" style="margin:10px 0 0">+N = pontos de bônus por 1º ou 2º lugar em turnos anteriores. Os pontos já incluem o bônus.</p>');
    const jogos = ms.filter(m => m.comp === c).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    alvo.insertAdjacentHTML('beforeend', `<details class="tab__jogos"><summary>Jogos do ${esc(curto(c).toLowerCase())} (${jogos.length})</summary>${jogos.map(matchRow).join('')}</details>`);
  }
};

// ---------- Página: Campeões ----------
PAGES.campeoes = () => {
  const rows = champions.filter(r => r.type !== 'andamento').reverse();   // mais recente primeiro
  const tt = Object.entries(titles).map(([p, l]) => ({ p, n: l.length, list: l })).sort((a, b) => b.n - a.n || pname(a.p).localeCompare(pname(b.p)));
  $('#app').innerHTML = `<div class="hero"><div><h1>Campeões</h1>
    <div class="muted">🏆 = campeão · ⭐ = melhor campanha: o site não informa quem ganhou a final, então o campeão pode ter sido outro</div></div></div>
    <div class="card sec"><div id="tch"></div><div class="camp-l">${rows.map(r => `<div class="camp-i"><div class="muted small">${esc(r.season)} · ${esc(r.cat)}</div>
      ${r.type === 'finalistas' ? `<div class="camp-t">${r.finalists.map(c => clink(c, r.season)).join(' × ')}</div>` : `<div class="camp-t">${officialTitle(r) ? '🏆' : '⭐'} ${clink(r.champ, r.season)}</div>`}
      <div class="muted small">${r.type === 'finalistas' ? 'Finalistas. ' : r.vice ? `Vice: ${esc(B.curto(cname(r.vice)))}. ` : ''}${howLabel(r)}</div></div>`).join('')}</div></div>
    <div class="card sec"><h2>🏆 Jogadores com mais títulos</h2><div class="muted small" style="margin-bottom:8px">Contando só campeões confirmados no site (2024 em diante) e ${CRITERIO_TITULO === 'fim' ? 'jogadores que terminaram o semestre no time campeão. Quem trocou de time no meio conta pelo último, e jogo de bolsa não vale' : 'jogadores que entraram em campo pelo campeão no semestre'}</div><div id="ttit"></div></div>`;
  table([
    { k: 'season', h: 'Semestre' }, { k: 'cat', h: 'Categoria' },
    { k: 'champ', h: 'Campeão', f: r => r.type === 'finalistas' ? r.finalists.map(c => clink(c, r.season)).join(' × ') + ' <span class="muted small">(finalistas)</span>' : `${officialTitle(r) ? '🏆' : '⭐'} ${clink(r.champ, r.season)}`, sort: false },
    { k: 'vice', h: 'Vice', f: r => r.vice ? clink(r.vice, r.season) : '–', sort: false },
    { k: 'how', h: 'Como', f: r => `<span class="muted small">${howLabel(r)}</span>`, sort: false, cls: 'wrapcell' },
  ], rows, { rank: false })($('#tch'));
  table([
    { k: 'p', h: 'Jogador', f: r => plink(r.p), sort: false }, { k: 'n', h: 'Títulos', n: 1 },
    { k: 'l', h: 'Quando', f: r => r.list.map(x => `${esc(x.season)} (${esc(cname(x.champ))})`).join(', '), sort: false, cls: 'wrapcell' },
  ], tt)($('#ttit'));
};

// ---------- Página: Clube ----------
PAGES.clube = (q, parts) => {
  const c = parts[1];
  const todos = matches.filter(m => m.home === c || m.away === c).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  if (!todos.length) { $('#app').innerHTML = '<div class="empty">Clube não encontrado.</div>'; return; }
  // cada semestre é um campeonato: elenco e números são sempre de um semestre só
  const seasonsC = [...new Set(todos.map(m => m.season))];
  const sel = seasonsC.includes(q.get('t')) ? q.get('t') : seasonsC[0];
  const ms = todos.filter(m => m.season === sel);
  const st = standings(ms).find(x => x.c === c) || {};
  const ch = champions.filter(r => r.season === sel && (r.champ === c || r.vice === c || r.finalists?.includes(c)));
  const sq = {};
  for (const m of ms.filter(m => m.fin)) {
    const side = m.home === c ? 'h' : 'a';
    for (const [p, , pos] of side === 'h' ? m.hl : m.al) { const o = sq[p] ||= { p, j: 0, g: 0, y: 0, r: 0 }; o.j++; o.gk ||= pos === 'g'; }
    for (const [k, s, p] of m.ev) if (s === side && p && k !== 'O') { const o = sq[p] ||= { p, j: 0, g: 0, y: 0, r: 0 }; if (k === 'G' || k === 'P') o.g++; if (k === 'Y') o.y++; if (k === 'R' || k === 'Y2') o.r++; }
  }
  // antes da 1ª rodada: elenco publicado no site
  if (sel === seasons[0] && !ms.some(m => m.fin)) for (const p of B.D.EL?.[c] || []) if (PI[p]) sq[p] ||= { p, j: 0, g: 0, y: 0, r: 0 };
  const cat = ms[0].cat;
  $('#app').innerHTML = `<div class="hero"><div><div class="muted small"><a href="#/tabelas?t=${encodeURIComponent(sel)}">Tabelas</a> ›</div>
    <h1>${B.badge ? B.badge(c) : ''} ${esc(cname(c))}</h1><div class="muted">${esc(cat)} · ${esc(B.semLabel(sel))}</div></div>
    ${seasonsC.length > 1 ? `<div class="filters">${seasonsC.map(t => `<a class="btn ${t === sel ? 'on' : ''}" href="#/clube/${encodeURIComponent(c)}?t=${encodeURIComponent(t)}">${esc(B.semLabel(t))}</a>`).join('')}</div>` : ''}</div>
    ${ch.length ? `<div class="grid g3 sec">${ch.map(r => `<div class="card ${officialTitle(r) && r.champ === c ? 'champ gold' : ''}"><div class="muted small">${esc(r.season)}</div><h3 style="margin:4px 0">${r.champ === c ? (officialTitle(r) ? '🏆 Campeão' : '⭐ Melhor campanha') : r.vice === c ? '🥈 Vice' : '🥇 Finalista'}</h3><div class="muted small">${howLabel(r)}</div></div>`).join('')}</div>` : ''}
    <div class="kpis">
      <div class="kpi"><div class="num">${st.j || 0}</div><div class="lbl">Jogos</div></div>
      <div class="kpi"><div class="num">${st.v || 0}-${st.e || 0}-${st.d || 0}</div><div class="lbl">V-E-D</div></div>
      <div class="kpi"><div class="num">${pct(3 * st.v + st.e, 3 * st.j)}</div><div class="lbl">Aproveitamento</div></div>
      <div class="kpi"><div class="num">${st.gp || 0}</div><div class="lbl">Gols marcados</div></div>
      <div class="kpi"><div class="num">${st.gc || 0}</div><div class="lbl">Gols sofridos</div></div>
    </div>
    <div class="grid g2"><div class="card"><h2>Elenco · ${esc(sel)}</h2><div id="tsq"></div></div>
    <div class="card"><h2>Jogos · ${esc(sel)}</h2>${[...ms.filter(m => !m.fin && m.date >= B.hoje()).reverse(), ...ms.filter(m => m.fin || m.date < B.hoje())].map(matchRow).join('')}</div></div>`;
  table([
    { k: 'p', h: 'Jogador', f: r => plink(r.p) + (r.gk ? ' <span class="pill">GOL</span>' : ''), sv: r => pname(r.p) },
    { k: 'j', h: 'J', n: 1 }, { k: 'g', h: 'Gols', n: 1 },
    { k: 'y', h: '<span class="cardY"></span>', n: 1 }, { k: 'r', h: '<span class="cardR"></span>', n: 1 },
  ], Object.values(sq), { sortKey: 'g' })($('#tsq'));
  $('#tsq').insertAdjacentHTML('afterend', B.legenda('J'));
};

// ---------- Página: Goleiros ----------
function keeperStats(f) {
  const t = {};
  for (const m of fin) {
    if (!f(m)) continue;
    for (const [side, list] of [['h', m.hl], ['a', m.al]]) {
      const gks = list.filter(x => x[2] === 'g');
      // gols sofridos informados na correção manual (súmula) valem; senão, só jogos com um único goleiro
      const expl = gks.filter(x => x[4] != null);
      const conta = expl.length ? expl.map(x => [x[0], x[4]]) : gks.length === 1 ? [[gks[0][0], side === 'h' ? m.as : m.hs]] : [];
      const res = resultFor(m, side);
      for (const [p, conc] of conta) {
        const o = t[p] ||= { p, j: 0, gs: 0, cs: 0, v: 0, e: 0, d: 0 };
        o.j++; o.gs += conc; if (!conc) o.cs++;
        o[res === 'V' ? 'v' : res === 'E' ? 'e' : 'd']++;
      }
    }
  }
  return Object.values(t).map(o => ({ ...o, media: o.gs / o.j, ap: (3 * o.v + o.e) / (3 * o.j) }));
}
PAGES.goleiros = q => {
  const cat = q.get('cat') || '', season = q.get('t') || '';
  const minJ = +(q.get('min') || (season ? 3 : 5));
  const rows = keeperStats(filterFn(cat, season)).filter(r => r.j >= minJ);
  $('#app').innerHTML = `<div class="hero"><div><div class="muted small"><a href="#/jogadores">Jogadores</a> ›</div><h1>🧤 Goleiros</h1>
    <div class="muted"><label>Mínimo de <select id="gkmin">${[1, 3, 5, 10, 15, 30].map(n => `<option ${n === minJ ? 'selected' : ''}>${n}</option>`).join('')}</select> jogos</label> · conta só os jogos com exatamente um goleiro na escalação (cerca de 3 em cada 4 jogos têm essa informação)</div></div>${filtersHTML(cat, season)}</div>
    <div class="card sec" id="tgk"></div>`;
  bindFilters('#/goleiros');
  $('#gkmin').onchange = e => { const q2 = new URLSearchParams(q); q2.set('min', e.target.value); location.hash = '#/goleiros?' + q2; };
  const t = table([
    { k: 'p', h: 'Goleiro', f: r => plink(r.p), sv: r => pname(r.p) }, { k: 'j', h: 'J', n: 1 },
    { k: 'gs', h: 'Sofridos', n: 1 }, { k: 'media', h: 'Média', n: 1, f: r => dec(r.gs, r.j) },
    { k: 'cs', h: 'Sem sofrer', n: 1 }, { k: 'csp', h: '% sem levar gol', n: 1, f: r => pct(r.cs, r.j), sv: r => r.cs / r.j },
    { k: 'ap', h: 'Aprov.', n: 1, f: r => pct(3 * r.v + r.e, 3 * r.j) },
  ], rows, { sortKey: 'media' });
  t($('#tgk'));
  $('#tgk').insertAdjacentHTML('afterend', B.legenda('J', 'Aprov.'));
  // menor média primeiro
  const th = $('#tgk th[data-k="media"]'); if (th) th.click();
};

// ---------- Página: Recordes ----------
function streaks() {
  const out = { win: [], unb: [], score: [] };
  for (const p of allPlayers()) {
    const apps = (PI[p].apps || []).filter(a => a.m.fin && a.m.hs != null).sort((a, b) => (a.m.date + a.m.time).localeCompare(b.m.date + b.m.time));
    const goalsIn = new Set(PI[p].ev.filter(e => e.k === 'G' || e.k === 'P').map(e => e.m.id));
    const best = { win: [0], unb: [0], score: [0] }, cur = { win: [0], unb: [0], score: [0] };
    for (const a of apps) {
      const r = resultFor(a.m, a.side);
      const step = (k, ok) => { if (ok) { if (!cur[k][0]) cur[k][1] = a.m.date; cur[k][0]++; cur[k][2] = a.m.date; if (cur[k][0] > best[k][0]) best[k] = [...cur[k]]; } else cur[k] = [0]; };
      step('win', r === 'V'); step('unb', r !== 'D'); step('score', goalsIn.has(a.m.id));
    }
    for (const k in out) if (best[k][0] >= 2) out[k].push({ p, n: best[k][0], from: best[k][1], to: best[k][2] });
  }
  for (const k in out) out[k].sort((a, b) => b.n - a.n).splice(10);
  return out;
}
let htmlRecordes = '';
PAGES.recordes = () => {
  if (htmlRecordes) { $('#app').innerHTML = htmlRecordes; return; }   // os dados não mudam com o app aberto: calcula uma vez só
  const byDiff = fin.slice().sort((a, b) => Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as) || (b.hs + b.as) - (a.hs + a.as)).slice(0, 10);
  const byGoals = fin.slice().sort((a, b) => (b.hs + b.as) - (a.hs + a.as) || b.date.localeCompare(a.date)).slice(0, 10);
  const pm = {};
  for (const m of fin) for (const [k, , p] of m.ev) if (p && (k === 'G' || k === 'P')) { const key = p + '|' + m.id; (pm[key] ||= { p, m, g: 0 }).g++; }
  const bestGame = Object.values(pm).sort((a, b) => b.g - a.g || b.m.date.localeCompare(a.m.date)).slice(0, 10);
  const ps = [];
  for (const p of allPlayers()) for (const se of seasons) { const s = aggregate(p, m => m.season === se); if (s.g) ps.push({ p, se, g: s.g, j: s.j }); }
  const bestSeason = ps.sort((a, b) => b.g - a.g || a.j - b.j).slice(0, 10);
  const longevity = allPlayers().map(p => aggregate(p)).sort((a, b) => b.seasons.size - a.seasons.size || b.j - a.j).slice(0, 10);
  const clubCamp = [];
  for (const r of champions) for (const x of r.st) if (x.j >= 8) clubCamp.push({ ...x, season: r.season, cat: r.cat });
  const bestCamp = clubCamp.sort((a, b) => (3 * b.v + b.e) / b.j - (3 * a.v + a.e) / a.j || b.sg - a.sg).slice(0, 10);
  const S = streaks();
  const L = (rows, left, right) => `<table>${rows.map((r, i) => `<tr><td class="rk">${i + 1}</td><td class="wrapcell">${left(r)}</td><td class="n num" style="font-size:20px;font-weight:700">${right(r)}</td></tr>`).join('')}</table>`;
  const mlink = m => `<a href="#/jogo/${encodeURIComponent(m.id)}">${esc(B.curto(cname(m.home)))} ${m.hs} × ${m.as} ${esc(B.curto(cname(m.away)))}</a><div class="muted small">${fmtDate(m.date)} · ${esc(m.cat)}</div>`;
  const per = r => `<div class="muted small">${fmtDate(r.from)} a ${fmtDate(r.to)}</div>`;
  $('#app').innerHTML = htmlRecordes = `<div class="hero"><div><h1>Recordes e curiosidades</h1><div class="muted">Desde ${fmtDate(matches[0].date)}</div></div>
    <div class="filters"><a class="btn" href="#/goleiros">🧤 Goleiros</a><a class="btn" href="#/campeoes">🏆 Campeões</a></div></div>
    <div class="grid g3 sec">
      <div class="card"><h2>💥 Maiores goleadas</h2>${L(byDiff, mlink, m => '+' + Math.abs(m.hs - m.as))}</div>
      <div class="card"><h2>🥅 Jogos com mais gols</h2>${L(byGoals, mlink, m => m.hs + m.as)}</div>
      <div class="card"><h2>🎩 Mais gols num jogo</h2>${L(bestGame, r => `${plink(r.p)}<div class="muted small">${esc(B.curto(cname(r.m.home)))} ${r.m.hs} × ${r.m.as} ${esc(B.curto(cname(r.m.away)))} · ${fmtDate(r.m.date)}</div>`, r => r.g)}</div>
      <div class="card"><h2>⚽ Artilheiro de um semestre</h2>${L(bestSeason, r => `${plink(r.p)}<div class="muted small">${esc(r.se)} · ${r.j} jogos</div>`, r => r.g)}</div>
      <div class="card"><h2>🔥 Mais vitórias seguidas</h2>${L(S.win, r => plink(r.p) + per(r), r => r.n)}</div>
      <div class="card"><h2>🛡️ Mais jogos invicto</h2>${L(S.unb, r => plink(r.p) + per(r), r => r.n)}</div>
      <div class="card"><h2>🎯 Mais jogos seguidos marcando</h2>${L(S.score, r => plink(r.p) + per(r), r => r.n)}</div>
      <div class="card"><h2>🏅 Melhores campanhas de clube</h2>${L(bestCamp, r => `${clink(r.c, r.season)}<div class="muted small">${esc(r.season)} · ${esc(r.cat)} · ${r.v}V ${r.e}E ${r.d}D</div>`, r => pct(3 * r.v + r.e, 3 * r.j))}</div>
      <div class="card"><h2>🗓️ Mais temporadas</h2>${L(longevity, s => `${plink(s.p)}<div class="muted small">${s.j} jogos</div>`, s => s.seasons.size)}</div>
    </div>
    ${curiosidades(L, mlink, per)}`;
};

// ---------- Curiosidades cruzando os dados: goleiros, idades, duplas, coordenadores, destaques ----------
function curiosidades(L, mlink, per) {
  const F = B.D.F || {}, SU = B.D.SU || {};
  const ord = fin.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  // goleiros: mesmo critério da página de goleiros (um goleiro na escalação, ou gols atribuídos pela súmula)
  const gkJ = {};
  for (const m of ord) for (const [side, list] of [['h', m.hl], ['a', m.al]]) {
    const gks = list.filter(x => x[2] === 'g'), expl = gks.filter(x => x[4] != null);
    const conta = expl.length ? expl.map(x => [x[0], x[4]]) : gks.length === 1 ? [[gks[0][0], side === 'h' ? m.as : m.hs]] : [];
    for (const [p, c] of conta) (gkJ[p] ||= []).push({ m, c, r: resultFor(m, side) });
  }
  const gk = Object.entries(gkJ).map(([p, l]) => {
    let seq = 0, best = { n: 0 }, ini = null;
    for (const x of l) { if (!x.c) { if (!seq) ini = x.m.date; seq++; if (seq > best.n) best = { n: seq, from: ini, to: x.m.date }; } else seq = 0; }
    const gs = l.reduce((t, x) => t + x.c, 0);
    return { p, j: l.length, cs: l.filter(x => !x.c).length, gs, media: gs / l.length, seq: best, v: l.filter(x => x.r === 'V').length };
  });
  const top = (arr, f, n = 8) => arr.slice().sort(f).slice(0, n);
  const gkCs = top(gk, (a, b) => b.cs - a.cs || b.j - a.j);
  const gkMedia = top(gk.filter(x => x.j >= 15), (a, b) => a.media - b.media);
  const gkSeq = top(gk.filter(x => x.seq.n >= 2), (a, b) => b.seq.n - a.seq.n);
  const gkJogos = top(gk, (a, b) => b.j - a.j);
  // idade de quem marcou (mês/ano de nascimento do site)
  const idade = (p, d) => { const n = F[p]?.n; if (!n) return null; const [a, mm] = n.split('-').map(Number), [y, m] = d.split('-').map(Number); return y - a - (m < mm ? 1 : 0); };
  const golsIdade = [];
  for (const m of ord) for (const [k, , p] of m.ev) if (p && (k === 'G' || k === 'P')) { const i = idade(p, m.date); if (i != null && i > 15 && i < 95) golsIdade.push({ p, m, i }); }
  const unico = arr => { const vist = new Set(); return arr.filter(x => !vist.has(x.p) && vist.add(x.p)); };
  const velhos = unico(golsIdade.slice().sort((a, b) => b.i - a.i || b.m.date.localeCompare(a.m.date))).slice(0, 8);
  const novos = unico(golsIdade.slice().sort((a, b) => a.i - b.i || a.m.date.localeCompare(b.m.date))).slice(0, 8);
  // duplas: mais jogos juntos no mesmo time e melhor aproveitamento (mínimo 25 jogos)
  const du = {};
  for (const m of ord) for (const [side, list] of [['h', m.hl], ['a', m.al]]) {
    const r = resultFor(m, side), ids = list.map(x => x[0]).sort();
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const o = du[ids[i] + '|' + ids[j]] ||= { a: ids[i], b: ids[j], j: 0, pts: 0 }; o.j++; o.pts += r === 'V' ? 3 : r === 'E' ? 1 : 0; }
  }
  const duplas = Object.values(du), duJ = top(duplas, (a, b) => b.j - a.j), duAp = top(duplas.filter(x => x.j >= 25), (a, b) => b.pts / b.j - a.pts / a.j || b.j - a.j);
  // quem defendeu mais clubes diferentes (pelo nome do clube)
  const clubes = allPlayers().map(p => ({ p, n: new Set(PI[p].apps.map(a => cname(a.side === 'h' ? a.m.home : a.m.away))).size, j: PI[p].apps.length }));
  const rodados = top(clubes, (a, b) => b.n - a.n || b.j - a.j);
  // cartões
  const cart = allPlayers().map(p => aggregate(p)).map(s => ({ p: s.p, c: s.y + 2 * s.r, y: s.y, r: s.r, j: s.j }));
  const brabos = top(cart.filter(x => x.c), (a, b) => b.c - a.c || a.j - b.j);
  // coordenadores: aproveitamento dos times que coordenaram (mínimo 2 semestres)
  const co = {};
  for (const m of ord) if (m.coord) m.coord.forEach((p, i) => { if (!p || String(p).startsWith('nome:')) return; const side = i ? 'a' : 'h', r = resultFor(m, side), o = co[p] ||= { p, j: 0, pts: 0, sem: new Set() }; o.j++; o.pts += r === 'V' ? 3 : r === 'E' ? 1 : 0; o.sem.add(m.season); });
  const coords = top(Object.values(co).filter(x => x.sem.size >= 2), (a, b) => b.pts / b.j - a.pts / a.j);
  // destaques do jogo (súmulas)
  const de = {}; for (const [, x] of Object.entries(SU)) if (x[2]) de[x[2]] = (de[x[2]] || 0) + 1;
  const destaques = top(Object.entries(de).map(([p, n]) => ({ p, n })), (a, b) => b.n - a.n);
  const gkl = r => `${plink(r.p)}<div class="muted small">${r.j} jogos · ${dec(r.gs, r.j)} gol sofrido por jogo</div>`;
  return `<h2 class="sec">🧤 Goleiros</h2><div class="grid g3">
      <div class="card"><h2>Mais jogos sem sofrer gol</h2>${L(gkCs, gkl, r => r.cs)}</div>
      <div class="card"><h2>Menos gols sofridos por jogo</h2><div class="muted small">mínimo de 15 jogos</div>${L(gkMedia, r => `${plink(r.p)}<div class="muted small">${r.gs} gols em ${r.j} jogos</div>`, r => dec(r.gs, r.j))}</div>
      <div class="card"><h2>Mais jogos seguidos sem sofrer gol</h2>${L(gkSeq, r => plink(r.p) + per(r.seq), r => r.seq.n)}</div>
      <div class="card"><h2>Goleiros com mais jogos</h2>${L(gkJogos, r => `${plink(r.p)}<div class="muted small">${r.v} vitórias</div>`, r => r.j)}</div>
    </div>
    <h2 class="sec">🔎 Cruzando os dados</h2><div class="grid g3">
      <div class="card"><h2>👴 Gol mais veterano</h2>${L(velhos, r => `${plink(r.p)}<div class="muted small">${esc(B.curto(cname(r.m.home)))} ${r.m.hs} × ${r.m.as} ${esc(B.curto(cname(r.m.away)))} · ${fmtDate(r.m.date)}</div>`, r => r.i + ' anos')}</div>
      <div class="card"><h2>🧒 Gol mais jovem</h2>${L(novos, r => `${plink(r.p)}<div class="muted small">${esc(B.curto(cname(r.m.home)))} ${r.m.hs} × ${r.m.as} ${esc(B.curto(cname(r.m.away)))} · ${fmtDate(r.m.date)}</div>`, r => r.i + ' anos')}</div>
      <div class="card"><h2>🤝 Duplas que mais jogaram juntas</h2>${L(duJ, r => `${plink(r.a)} e ${plink(r.b)}<div class="muted small">aproveitamento ${pct(r.pts, 3 * r.j)}</div>`, r => r.j)}</div>
      <div class="card"><h2>🏆 Duplas que mais ganham</h2><div class="muted small">mínimo de 25 jogos juntos</div>${L(duAp, r => `${plink(r.a)} e ${plink(r.b)}<div class="muted small">${r.j} jogos juntos</div>`, r => pct(r.pts, 3 * r.j))}</div>
      <div class="card"><h2>🔁 Mais clubes defendidos</h2>${L(rodados, r => `${plink(r.p)}<div class="muted small">${r.j} jogos</div>`, r => r.n)}</div>
      <div class="card"><h2>🟨 Mais cartões</h2><div class="muted small">vermelho conta 2</div>${L(brabos, r => `${plink(r.p)}<div class="muted small">${r.y} amarelos · ${r.r} vermelhos em ${r.j} jogos</div>`, r => r.c)}</div>
      <div class="card"><h2>📋 Coordenadores que mais ganham</h2><div class="muted small">mínimo de 2 semestres coordenando</div>${L(coords, r => `${plink(r.p)}<div class="muted small">${r.sem.size} semestres · ${r.j} jogos</div>`, r => pct(r.pts, 3 * r.j))}</div>
      ${destaques.length ? `<div class="card"><h2>⭐ Mais vezes destaque do jogo</h2><div class="muted small">súmulas lidas até agora</div>${L(destaques, r => plink(r.p), r => r.n)}</div>` : ''}
    </div>`;
}

// ---------- Cartão do jogador (imagem para compartilhar) ----------
function drawCard(p) {
  const s = aggregate(p);
  const tt = titles[p]?.length || 0;
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#173c80'); g.addColorStop(1, '#0f254c');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 4;
  x.beginPath(); x.arc(W / 2, H / 2, 260, 0, 7); x.stroke(); x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke();
  x.strokeRect(40, 40, W - 80, H - 80);
  const font = (w, sz) => `${w} ${sz}px Montserrat, "Arial Narrow", Arial, sans-serif`;
  x.fillStyle = '#efbf39'; x.font = font(700, 44); x.fillText('BAGAÇO EM NÚMEROS', 90, 130);
  x.fillStyle = '#fff'; x.font = font(800, 104);
  let name = pname(p); while (x.measureText(name).width > W - 180 && name.length > 4) name = name.slice(0, -2) + '…';
  x.fillText(name, 90, 260);
  x.fillStyle = 'rgba(255,255,255,.75)'; x.font = font(600, 40);
  x.fillText([B.mainPos(p), B.mainCat(p), s.seasons.size + ' temporadas'].filter(Boolean).join('  ·  '), 90, 320);
  // goleiro: gols sofridos só dos jogos em que ele foi o goleiro computado
  const gk = B.mainPos(p) === 'Goleiro' ? keeperStats(() => true).find(r => r.p === p) || { gs: '–', j: 0 } : null;
  const tiles = [['JOGOS', s.j], ...(gk ? [[gk.j === s.j ? 'GOLS SOFRIDOS' : gk.j ? `SOFRIDOS EM ${gk.j} ${gk.j === 1 ? 'JOGO' : 'JOGOS'}` : 'SOFRIDOS', gk.gs], ['SOFRIDOS/JOGO', gk.j ? dec(gk.gs, gk.j) : '–']] : [['GOLS', s.g], ['GOLS/JOGO', dec(s.g, s.j)]]), ['APROVEIT.', pct(s.pts, 3 * s.j)], ['V-E-D', `${s.v}-${s.e}-${s.d}`], [tt ? 'TÍTULOS' : 'CARTÕES', tt ? '🏆 ' + tt : `${s.y}/${s.r}`]];
  tiles.forEach(([l, v], i) => {
    const cx = 90 + (i % 2) * 460, cy = 400 + Math.floor(i / 2) * 250;
    x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath();
    if (x.roundRect) x.roundRect(cx, cy, 420, 210, 24); else x.rect(cx, cy, 420, 210);
    x.fill();
    x.fillStyle = '#fff'; let tv = 110; do x.font = font(800, tv); while (x.measureText(String(v)).width > 352 && --tv > 50); x.fillText(String(v), cx + 34, cy + 130);
    x.fillStyle = '#efbf39'; let tl = 34; do x.font = font(700, tl); while (x.measureText(l).width > 360 && --tl > 24); x.fillText(l, cx + 36, cy + 180);
  });
  x.fillStyle = 'rgba(255,255,255,.6)'; x.font = font(600, 30);
  x.fillText('Estatísticas não oficiais · dados de turmadobagaco.com.br', 90, H - 90);
  return c;
}
async function shareCard(p) {
  try { await document.fonts.load('800 100px Montserrat'); } catch {}
  const c = drawCard(p);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], `bagaco-${p}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: pname(p) }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const box = $('#cardPreview');
  box.innerHTML = `<img src="${url}" alt="Cartão de ${esc(pname(p))}" style="width:100%;max-width:420px;border-radius:12px;display:block;margin:12px auto">
    <div style="text-align:center"><a class="btn" href="${url}" download="bagaco-${esc(p)}.png">⬇️ Baixar imagem</a><p class="muted small">Ou segure o dedo na imagem para salvar ou mandar.</p></div>`;
  box.hidden = false;
}
B.drawCard = drawCard; B.keeperStats = keeperStats;

// ---------- Extensões das páginas existentes ----------
const origPlayer = PAGES.jogador;
PAGES.jogador = (q, parts) => {
  origPlayer(q, parts);
  const p = parts[1];
  if (!PI[p]) return;
  const tl = titles[p] || [];
  const hero = $('.hero');
  const actions = document.createElement('div');
  actions.className = 'filters sec';
  actions.style.width = '100%';
  actions.innerHTML = `<button class="btn" id="btnShare">Compartilhar cartão</button>
    <a class="btn" href="#/comparar?a=${encodeURIComponent(p)}">Comparar com outro jogador</a>
    ${tl.length ? `<span class="pf__titulos">Campeão: ${tl.map(r => `${esc(cname(r.champ))} (${esc(r.season)})`).join(', ')}</span>` : ''}`;
  (document.querySelector('.pf__kpis') || hero).after(actions);
  const prev = document.createElement('div'); prev.id = 'cardPreview'; prev.hidden = true; actions.after(prev);
  $('#btnShare').onclick = () => shareCard(p);
};
const origMatch = PAGES.jogo;
PAGES.jogo = (q, parts) => {
  origMatch(q, parts);
  const m = B.byId[parts[1]]; if (!m) return;
  const teams = document.querySelectorAll('.score .team');
  if (teams[0]) teams[0].innerHTML = B.badge(m.home) + '<br>' + clink(m.home, m.season, false);
  if (teams[1]) teams[1].innerHTML = B.badge(m.away) + '<br>' + clink(m.away, m.season, false);
};
const origPlayers = PAGES.jogadores;
PAGES.jogadores = q => {
  origPlayers(q);
  const f = document.querySelector('.hero .filters');
  f?.insertAdjacentHTML('beforeend', '<a class="btn" href="#/goleiros">🧤 Goleiros</a><a class="btn" href="#/comparar">⚖️ Comparar</a>');
  $('#ptbl')?.insertAdjacentHTML('afterend', B.legenda('J', 'G/J', 'V', 'E', 'D', 'Aprov.'));
};
const origHome = PAGES.home;
PAGES.home = q => {
  origHome(q);
  const recent = champions.filter(r => r.type !== 'andamento').slice(-2).reverse();
  const live = champions.filter(r => r.type === 'andamento');
  const html = `<div class="grid g3" style="margin-bottom:16px">${[...live, ...recent].slice(0, 3).map(champCard).join('')}</div>`;
  document.querySelector('.kpis')?.insertAdjacentHTML('afterend', html);
};
})();
