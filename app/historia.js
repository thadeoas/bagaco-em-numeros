/* História do Bagaço: linha do tempo, campeões por semestre, rivalidades e a evolução dos recordes.
   Textos e fotos antigas: site oficial (Nossa História, Fundação, galerias e regulamentos), conferidos em 23/12/2026.
   Regra: o que o site não publicou aparece como "não publicado", nunca deduzido. */
(() => {
const B = window.BG, { $, esc, pname, cname, fmtDate, pct, dec, plink, matches, seasons, CATS, PI, PAGES, resultFor } = B;
const enc = encodeURIComponent, SITE = 'https://turmadobagaco.com.br/';
const fin = matches.filter(m => m.fin && m.hs != null).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
const curto = c => B.curto(cname(c)), pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const mil = n => n.toLocaleString('pt-BR');
const fora = (url, t) => `<a href="${esc(url)}" target="_blank" rel="noopener">${t} ↗</a>`;
const clube = (c, s) => `<a class="hi-cl" href="#/clube/${enc(c)}?t=${enc(s)}">${B.badge(c)} <span>${esc(curto(c))}</span></a>`;
const semExt = s => s.replace(/(\d{4})-(\dº) sem/, '$2 semestre de $1');
const ehGol = k => k === 'G' || k === 'P';
const memo = f => { let v; return () => v ??= f(); };
const juntar = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l.at(-1) : l[0] || '';

// ---------- Linha do tempo ----------
const FOTOS = SITE + 'galeria/fotos-historicas/';
const TEMPO = [
  ['Antes', [
    ['Anos 70 e 80', 'Tudo começa no Colégio Arquidiocesano', 'Enquanto os filhos disputavam os campeonatos do colégio, os pais jogavam futebol por ordem de chegada. O Irmão Leão juntou pais, professores e alunos e nasceu um campeonato de pais e mestres, com rodadas transmitidas pela TV Cultura.', '1982', 'Foto com a marca “nov 82”, da galeria histórica do site'],
    ['Por volta de 1982', '“Estamos num bagaço danado”', 'Os filhos foram para a faculdade e o reitor proibiu os pais de continuar no campeonato. Um deles brincou: “estamos num bagaço danado, nem em colégio de padre podemos jogar!”. O nome pegou.'],
  ]],
  ['A fundação', [
    ['25 de janeiro de 1983', 'Nasce a Turma do Bagaço', 'Moacyr do Carmo e Silva, Oswaldo Vilas Boas, Sérgio Luiz Vairo, Hugo Giovanette e Pedro Dias Leite lideraram o movimento, com cerca de trinta pais. O lema veio do Irmão Leão: “É preciso crescer juntos em família”.', '1983', 'Time da Portuguesa, Arquidiocesano, 1983', '<a href="#/pagina/fundacao">Ver os fundadores</a>'],
    ['Julho de 1986', 'Registro em cartório', 'A ata de fundação e o estatuto são registrados. A associação tinha 50 associados.'],
  ]],
  ['Os primeiros campos', [
    ['Década de 1980', 'O campo do Detran', 'O primeiro campo foi o do Centro Acadêmico XI de Agosto, ao lado do Detran, no Ibirapuera. Depois veio um campo perto do Ceagesp, e a turma voltou ao Detran.', 'detran', 'No campo do Detran, sem data no site'],
    ['1988', 'Parque São Jorge', 'Registro da turma em 1988, guardado na galeria histórica.', '1988', 'Parque São Jorge, 1988'],
    ['1996', 'Osasco e Cotia', 'O circo alugou o campo do Detran, e o Bagaço foi para a fábrica Ferbate, em Osasco. Depois passou por Cotia e pelo campo do Delta, de novo em Osasco.', '1996', 'Ferbate, 17 de agosto de 1996'],
  ]],
  ['Vinte anos no mesmo campo', [
    ['1998 a 2018', 'Hospital de Aeronáutica', 'A casa mais duradoura: o campo em frente ao Sambódromo, em Santana, do começo de 1998 ao começo de 2018.'],
    ['2008', 'Álbum de figurinhas dos 25 anos', 'Os bagaceiros viraram figurinha, com times Master, Sênior e Veteranos, árbitros, colaboradores e filhos.', '2008', 'Capa do álbum de 2008', fora(SITE + 'galeria/album-de-figurinhas-turma-do-bagaco-25-anos-2008/', 'Folhear o álbum no site')],
  ]],
  ['De campo em campo', [
    ['2018', 'Centro de treinamento da Portuguesa', 'Sem a renovação com a Aeronáutica, o campeonato terminou no Parque do Tietê.'],
    ['2019', 'CDC Goodyear, na Vila Maria', 'No 2º semestre foi disputado o 75º campeonato, a Copa Sul-Americana. A classificação dele é a mais antiga publicada no site.', '', '', fora(SITE + 'classificacao_tabela/', 'Ver a classificação de 2019')],
    ['2020 e 2021', 'Arena Ibrachina, na Mooca', () => `Em ${fmtDate(fin[0].date)} acontece o jogo mais antigo com súmula no site. É dali que saem todos os números deste app.`, '2020', 'Na Arena Ibrachina, em 2020'],
    ['2022', 'AFRESP, em Guarulhos', 'Um ano no clube dos agentes fiscais, com a Copa do Brasil. No 1º semestre aparecem os últimos jogos da categoria Super Master no site.'],
    ['2023', 'Benfica, no Parque Novo Mundo', 'O 81º campeonato foi a Copa do Mundo. O 2º semestre também foi jogado e homenageou o Zé Ricardo, mas o site não publicou os jogos.', '2023', 'Abertura do 2º semestre de 2023'],
  ]],
  ['A casa atual', [
    ['7 de outubro de 2023', 'Centro da Coroa, na Vila Guilherme', 'O Bagaço chega ao campo onde joga até hoje.'],
    ['2024', 'Copa Itália e Campeonato Italiano', 'O 83º e o 84º campeonatos. É o primeiro ano com campeões anunciados em arte no site.', '2024', 'Abertura da Copa Itália, em 3 de fevereiro de 2024'],
    ['2025', 'Campeonato Espanhol', 'O 85º e o 86º campeonatos. As duas finais do 1º semestre foram decididas nos pênaltis.'],
    ['2026', 'Campeonato Inglês', 'O 87º e o 88º campeonatos, no ano em que o Bagaço completou 43 anos.', '2026', 'Arsenal levanta a taça da Master em 12 de dezembro de 2026', '<a href="#/historia?v=campeoes">Ver todos os campeões</a>'],
  ]],
];
const TAM = {'1982':[900,698],'1983':[900,463],'1988':[842,598],'1996':[900,605],'2008':[517,700],'2020':[900,506],'2023':[900,675],'2024':[900,675],'2026':[525,700],'detran':[900,583]};   // largura e altura das fotos em img/historia
const linha = () => {
  const gols = fin.reduce((t, m) => t + m.hs + m.as, 0), gente = Object.values(PI).filter(x => x.apps.some(a => resultFor(a.m, a.side))).length;
  return `<div class="kpis sec hi-kpis">
      ${[[new Date().getFullYear() - 1983, 'anos desde 1983'], [mil(fin.length), 'jogos registrados'], [mil(gols), 'gols'], [mil(gente), 'jogadores em campo']].map(([n, t]) => `<div class="kpi"><div class="num">${n}</div><div class="lbl">${t}</div></div>`).join('')}</div>
    <p class="muted small">Jogos, gols e jogadores contam desde ${fmtDate(fin[0].date)}, quando o site passou a guardar as súmulas.</p>
    ${TEMPO.map(([era, itens]) => `<section class="hi-era"><h2>${era}</h2>${itens.map(([q, t, x, f, leg, link]) => `<article class="hi-it${f ? ' hi-it--foto' : ''}">
      <div class="hi-tx"><div class="hi-q">${q}</div><h3>${t}</h3><p>${typeof x === 'function' ? x() : x}</p>${link ? `<p class="small">${link}</p>` : ''}</div>
      ${f ? `<figure><img src="img/historia/${f}.jpg" alt="${esc(leg)}" width="${TAM[f][0]}" height="${TAM[f][1]}" loading="lazy"><figcaption>${leg}</figcaption></figure>` : ''}</article>`).join('')}</section>`).join('')}
    <p class="muted small sec">Resumo da página <a href="#/pagina/nossa-historia">Nossa História</a> e das galerias do site oficial. ${fora(FOTOS, 'Mais fotos históricas')}</p>`;
};

// ---------- Campeões por semestre ----------
const NUMERO = { '2019-2º sem': 75, '2023-1º sem': 81, '2023-2º sem': 82, '2024-1º sem': 83, '2024-2º sem': 84, '2025-1º sem': 85, '2025-2º sem': 86, '2026-1º sem': 87, '2026-2º sem': 88 };   // só os que o site escreveu
const HOMENAGEM = { '2023-2º sem': 'José Ricardo Maltempi, o Zé Ricardo', '2024-1º sem': 'Edson Rivetti', '2024-2º sem': 'Heitor Kasuto Morisawa', '2025-1º sem': 'Silvio Yunes', '2025-2º sem': 'João Riquetto', '2026-1º sem': 'Dilson de Castilho', '2026-2º sem': 'Robson Cassemiro dos Santos' };
const NOTA = {
  '2021-2º sem': `O site guarda só as fotos das finais. ${fora('https://www.flickr.com/photos/turmadobagaco2-fotos2021/', 'Ver as fotos')}`,
  '2022-1º sem': `Finalistas pelos títulos dos vídeos das finais, sem o resultado: ${fora('https://youtu.be/zg1cYJkDeDc', 'Sênior')}, ${fora('https://youtu.be/S-Ebgbfr4BU', 'Master')} e ${fora('https://youtu.be/V5p_FQG6enA', 'Super Master')}.`,
  '2023-1º sem': 'O regulamento previa semifinais e finais, mas o site só tem os jogos dos turnos.',
};
// gols do semestre como na artilharia da liga: gol de bolsa por outro time não conta
const artilheiros = (s, cat) => {
  const g = {}; for (const m of fin) if (m.season === s && m.cat === cat) for (const [k, , p, tag] of m.ev) if (p && ehGol(k) && tag !== 'bolsa') g[p] = (g[p] || 0) + 1;
  const n = Math.max(0, ...Object.values(g)); return { n, l: Object.keys(g).filter(p => g[p] === n).sort((a, b) => pname(a).localeCompare(pname(b))) };
};
const placarFinal = r => {
  const m = r.match; if (!m) return 'placar da final não publicado';
  const casa = m.home === r.champ, a = casa ? m.hs : m.as, b = casa ? m.as : m.hs, p = m.pen && (casa ? m.pen : [...m.pen].reverse());
  return `<a href="#/jogo/${enc(m.id)}">${a} × ${b} na final${p ? `, ${p.join(' × ')} nos pênaltis` : ''}</a>`;
};
const blocoCat = r => {
  const of = B.officialTitle(r), a = artilheiros(r.season, r.cat);
  const art = a.n ? `<div class="hi-art"><span>${a.l.length > 1 ? 'Artilheiros' : 'Artilheiro'}</span> ${a.l.length > 3 ? `${a.l.length} jogadores empatados` : juntar(a.l.map(plink))}, ${pl(a.n, 'gol', 'gols')}</div>` : '';
  const corpo = r.type === 'andamento' ? `<div class="hi-sem">Em andamento</div>`
    : of ? `<div class="hi-camp">${clube(r.champ, r.season)}</div><div class="small">Vice: ${esc(curto(r.vice))}${r.terceiro ? `. 3º lugar: ${esc(curto(r.terceiro))}` : ''}</div><div class="muted small">${placarFinal(r)}</div>`
    : `<div class="hi-sem">Campeão não publicado no site</div>${r.type === 'finalistas' ? `<div class="small">Finalistas: ${r.finalists.map(c => esc(curto(c))).join(' e ')}</div>` : r.champ ? `<div class="small">Melhor campanha nos jogos publicados: ${esc(curto(r.champ))}</div>` : ''}`;
  return `<div class="hi-cat${of ? ' hi-cat--ok' : ''}"><div class="hi-q">${esc(r.cat)}</div>${corpo}${art}</div>`;
};
const campeoes = () => {
  const lista = [...new Set([...seasons, '2023-2º sem'])].sort().reverse(), ok = B.champions.filter(B.officialTitle);
  return `<p class="hi-intro">${pl(ok.length, 'título confirmado', 'títulos confirmados')} no site oficial, de 2024 para cá. Antes disso o site não publicou quem ganhou as finais, e por isso o campeão aparece em branco. Tem a taça, a foto ou a lembrança? Conte para a Diretoria.</p>
    ${lista.map(s => { const rs = CATS.map(c => B.champions.find(r => r.season === s && r.cat === c)).filter(Boolean), tema = B.semLabel(s).split(' · ')[0];
      return `<section class="card sec hi-s"><header><h2>${esc(semExt(s))}</h2><div class="muted small">${[NUMERO[s] ? NUMERO[s] + 'º campeonato' : '', rs.length ? esc(tema) : 'Copa do Mundo', HOMENAGEM[s] ? 'homenageado: ' + HOMENAGEM[s] : ''].filter(Boolean).join(', ')}</div></header>
        ${rs.length ? `<div class="hi-cats">${rs.map(blocoCat).join('')}</div>` : '<p class="hi-sem">O campeonato aconteceu, mas os jogos não estão no site.</p>'}
        ${NOTA[s] ? `<p class="muted small">${NOTA[s]}</p>` : ''}</section>`; }).join('')}
    <p class="muted small sec">Artilheiros contados nos jogos publicados, sem gols de bolsa. O número do campeonato só aparece onde o site informa. <a href="#/campeoes">Jogadores com mais títulos</a></p>`;
};

// ---------- Rivalidades ----------
// clássicos: mesmo par de nomes e mesma categoria, somando os semestres (os elencos mudam a cada semestre)
const classicos = memo(() => {
  const o = {};
  for (const m of fin) {
    const [a, b] = [m.home, m.away].sort((x, y) => curto(x).localeCompare(curto(y))), k = [curto(a), curto(b), m.cat].join('|');
    const r = o[k] ||= { a, b, cat: m.cat, va: 0, e: 0, vb: 0, ga: 0, gb: 0, ms: [] }, casa = m.home === a, ga = casa ? m.hs : m.as, gb = casa ? m.as : m.hs;
    r.ga += ga; r.gb += gb; r[ga > gb ? 'va' : ga < gb ? 'vb' : 'e']++; r.ms.push(m);
  }
  return Object.values(o).sort((x, y) => y.ms.length - x.ms.length || Math.abs(x.va - x.vb) - Math.abs(y.va - y.vb) || y.ga + y.gb - x.ga - x.gb);
});
// quem está nos dois times da mesma súmula (erro do site) fica fora daquele jogo
const lados = m => { const h = new Set(m.hl.map(x => x[0])), a = new Set(m.al.map(x => x[0])); return [[...h].filter(p => !a.has(p)), [...a].filter(p => !h.has(p))]; };
const duelos = memo(() => {
  const o = {};
  for (const m of fin) { const [h, a] = lados(m), r = Math.sign(m.hs - m.as);
    for (const x of h) for (const y of a) { const ord = x < y, k = ord ? x + '|' + y : y + '|' + x, d = o[k] ||= { a: ord ? x : y, b: ord ? y : x, j: 0, va: 0, e: 0, vb: 0 }; d.j++; d[!r ? 'e' : (r > 0) === ord ? 'va' : 'vb']++; } }
  return Object.values(o).sort((x, y) => y.j - x.j || Math.abs(x.va - x.vb) - Math.abs(y.va - y.vb));
});
// goleiro só quando a súmula lista um único goleiro naquele time (mesma regra da página Goleiros)
const golsNoGoleiro = memo(() => {
  const o = {};
  for (const m of fin) for (const [lado, adv] of [['h', m.al], ['a', m.hl]]) {
    const gk = adv.filter(x => x[2] === 'g'); if (gk.length !== 1) continue;
    for (const [k, l, p] of m.ev) if (l === lado && p && ehGol(k) && p !== gk[0][0]) { const r = o[p + '|' + gk[0][0]] ||= { p, g: gk[0][0], n: 0, ms: new Set() }; r.n++; r.ms.add(m.id); }
  }
  return Object.values(o).sort((a, b) => b.n - a.n || a.ms.size - b.ms.size);
});
const barra = (a, e, b) => `<div class="hi-bar" aria-hidden="true">${[[a, 'a'], [e, 'e'], [b, 'b']].map(([n, c]) => n ? `<i class="hi-bar__${c}" style="flex:${n}"></i>` : '').join('')}</div>`;
const meusRivais = p => {
  const l = duelos().filter(d => d.a === p || d.b === p).map(d => d.a === p ? { q: d.b, j: d.j, v: d.va, e: d.e, d: d.vb } : { q: d.a, j: d.j, v: d.vb, e: d.e, d: d.va });
  const min = l.some(x => x.j >= 5) ? 5 : 3, bons = l.filter(x => x.j >= min), saldo = x => x.v - x.d;
  const fre = bons.filter(x => saldo(x) > 0).sort((a, b) => saldo(b) - saldo(a) || a.j - b.j)[0], car = bons.filter(x => saldo(x) < 0).sort((a, b) => saldo(a) - saldo(b) || a.j - b.j)[0];
  const quadro = (t, x) => x ? `<div class="hi-qd"><div class="hi-q">${t}</div><b>${plink(x.q)}</b><div class="muted small">${pl(x.v, 'vitória', 'vitórias')}, ${pl(x.e, 'empate', 'empates')} e ${pl(x.d, 'derrota', 'derrotas')} em ${x.j} jogos</div></div>` : '';
  return `<div class="hi-qds">${quadro('Contra quem mais leva vantagem', fre)}${quadro('Contra quem mais sofre', car)}</div>
    ${l.length ? `<table class="hi-tb"><thead><tr><th>Adversário mais enfrentado</th><th class="n">J</th><th class="n">V</th><th class="n">E</th><th class="n">D</th></tr></thead><tbody>${l.slice(0, 10).map(x => `<tr><td>${plink(x.q)}</td><td class="n">${x.j}</td><td class="n">${x.v}</td><td class="n">${x.e}</td><td class="n">${x.d}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Sem adversários registrados.</p>'}`;
};
const rivalidades = q => {
  const pedido = q.get('j'), p = pedido && Object.hasOwn(PI, pedido) ? pedido : B.eu?.() || '';
  return `<div class="card sec"><h2>${p ? `Rivais de ${esc(B.pcurto(p))}` : 'Quem são os seus rivais?'}</h2>
      ${p ? `<p class="muted small">Vitórias, empates e derrotas de ${esc(B.pcurto(p))} quando os dois estavam em campo, em times diferentes.</p>${meusRivais(p)}<details class="hi-troca"><summary>Ver outro jogador</summary><div id="hiBusca"></div></details>` : '<p class="muted small">Escolha um jogador para ver quem ele mais enfrentou.</p><div id="hiBusca"></div>'}</div>
    <div class="card sec"><h2>Clássicos do Bagaço</h2><p class="muted small">Confrontos que mais se repetiram. Os elencos mudam a cada semestre: aqui a rivalidade é da camisa.</p>
      ${classicos().slice(0, 10).map(r => `<details class="hi-cla"><summary><span class="hi-cla__t">${B.badge(r.a)} ${esc(curto(r.a))}</span><span class="hi-cla__n"><b>${r.va}</b><small>${pl(r.e, 'empate', 'empates')}</small><b>${r.vb}</b></span><span class="hi-cla__t hi-cla__t--b">${esc(curto(r.b))} ${B.badge(r.b)}</span>
        ${barra(r.va, r.e, r.vb)}<span class="hi-cla__p">${esc(r.cat)}, ${r.ms.length} jogos, ${r.ga} × ${r.gb} em gols</span></summary>${r.ms.slice().reverse().map(m => `<div class="hi-ano">${esc(semExt(m.season))}</div>${B.matchRow(m)}`).join('')}</details>`).join('')}</div>
    <div class="grid g2 sec">
      <div class="card"><h2>Quem mais se enfrentou</h2><p class="muted small">Jogadores que mais vezes estiveram em lados opostos.</p>${duelos().slice(0, 10).map(d => `<div class="hi-du"><div>${plink(d.a)} <b class="num">${d.va}</b></div><span>${d.j} jogos<br>${pl(d.e, 'empate', 'empates')}</span><div><b class="num">${d.vb}</b> ${plink(d.b)}</div></div>`).join('')}</div>
      <div class="card"><h2>Artilheiro contra goleiro</h2><p class="muted small">Quem mais marcou no mesmo goleiro. Só conta quando a súmula lista um único goleiro no time.</p><table class="hi-tb"><tbody>${golsNoGoleiro().slice(0, 10).map(r => `<tr><td>${plink(r.p)}<div class="muted small">no goleiro ${plink(r.g)}, em ${pl(r.ms.size, 'jogo', 'jogos')} com gol</div></td><td class="n num hi-g">${r.n}</td></tr>`).join('')}</tbody></table></div>
    </div>`;
};

// ---------- Evolução dos recordes ----------
const evolucao = memo(() => {
  const g = {}, j = {}, porSem = [], marcos = { g50: [], j100: [] }, noJogo = [], goleada = [], totais = [];
  let mg = 0, md = 0, mt = 0;
  const lider = o => { const n = Math.max(0, ...Object.values(o)); return { n, l: Object.keys(o).filter(p => o[p] === n) }; };
  fin.forEach((m, i) => {
    const doJogo = {};
    for (const p of new Set([...m.hl, ...m.al].map(x => x[0]))) { j[p] = (j[p] || 0) + 1; if (j[p] === 100) marcos.j100.push({ p, m }); }
    for (const [k, , p] of m.ev) if (p && ehGol(k)) { g[p] = (g[p] || 0) + 1; doJogo[p] = (doJogo[p] || 0) + 1; if (g[p] === 50) marcos.g50.push({ p, m }); }
    const n = Math.max(0, ...Object.values(doJogo)); if (n > mg) { mg = n; noJogo.push({ n, m, p: Object.keys(doJogo).filter(p => doJogo[p] === n) }); }
    const dif = Math.abs(m.hs - m.as), tot = m.hs + m.as;
    if (dif > md) { md = dif; goleada.push({ n: dif, m }); } if (tot > mt) { mt = tot; totais.push({ n: tot, m }); }
    if (fin[i + 1]?.season !== m.season) porSem.push({ s: m.season, g: lider(g), j: lider(j) });
  });
  return { porSem, marcos, noJogo, goleada, totais };
});
const jl = m => `<a href="#/jogo/${enc(m.id)}">${esc(curto(m.home))} ${m.hs} × ${m.as} ${esc(curto(m.away))}</a>`;
const escada = (l, f) => `<ol class="hi-esc">${l.slice().reverse().map((x, i) => `<li${i ? '' : ' class="on"'}><b class="num">${x.n}</b><div>${f(x)}<div class="muted small">${fmtDate(x.m.date)}, ${esc(x.m.cat)}${i ? '' : ', recorde atual'}</div></div></li>`).join('')}</ol>`;
const recordes = () => {
  const E = evolucao(), dono = o => `${juntar(o.l.slice(0, 2).map(plink))}${o.l.length > 2 ? ` e mais ${o.l.length - 2}` : ''} <b>${o.n}</b>`;
  const ol = (l, i) => `<ol class="hi-marco" start="${i}">${l.map(x => `<li>${plink(x.p)}<span class="muted small">${fmtDate(x.m.date)}</span></li>`).join('')}</ol>`;
  const clubeDos = (l, t, sub) => `<div class="card"><h2>${t}</h2><p class="muted small">${sub}</p>${l.length ? `${ol(l.slice(0, 10), 1)}${l.length > 10 ? `<details class="hi-troca"><summary>Ver os outros ${l.length - 10}</summary>${ol(l.slice(10), 11)}</details>` : ''}` : '<p class="muted">Ninguém ainda.</p>'}</div>`;
  return `<p class="hi-intro">Como cada recorde foi caindo desde ${fmtDate(fin[0].date)}. Quem só empata não toma o recorde de quem chegou primeiro. As listas completas estão em <a href="#/recordes">Recordes e curiosidades</a>.</p>
    <div class="grid g3 sec">
      <div class="card"><h2>Mais gols num jogo</h2>${escada(E.noJogo, x => `${juntar(x.p.map(plink))}<div class="small">${jl(x.m)}</div>`)}</div>
      <div class="card"><h2>Maior goleada</h2>${escada(E.goleada, x => jl(x.m))}</div>
      <div class="card"><h2>Jogo com mais gols</h2>${escada(E.totais, x => jl(x.m))}</div>
    </div>
    <div class="card sec"><h2>Os donos do recorde</h2><p class="muted small">Quem era o maior artilheiro e quem tinha mais jogos ao fim de cada semestre, somando tudo até ali.</p>
      <table class="hi-tb hi-don"><thead><tr><th>Fim do</th><th>Maior artilheiro</th><th>Mais jogos</th></tr></thead><tbody>${E.porSem.slice().reverse().map(x => `<tr><td>${x.s.slice(5, 7)} sem<br>${x.s.slice(0, 4)}</td><td>${dono(x.g)}</td><td>${dono(x.j)}</td></tr>`).join('')}</tbody></table></div>
    <div class="grid g2 sec">${clubeDos(E.marcos.g50, `Clube dos 50 gols: ${E.marcos.g50.length}`, 'Na ordem em que chegaram, com a data do gol 50.')}${clubeDos(E.marcos.j100, `Clube dos 100 jogos: ${E.marcos.j100.length}`, 'Na ordem em que chegaram, com a data do jogo 100.')}</div>
    <p class="muted small sec">Gols sem autor na súmula não entram na conta de ninguém, e jogos fora do site, como os do 2º semestre de 2023, ficam de fora.</p>`;
};

// ---------- Página ----------
const ABAS = [['linha', 'Linha do tempo', linha], ['campeoes', 'Campeões', campeoes], ['rivalidades', 'Rivais', rivalidades], ['recordes', 'Recordes', recordes]];
PAGES.historia = q => {
  const aba = ABAS.find(a => a[0] === q.get('v')) || ABAS[0];
  $('#app').innerHTML = `<nav class="migalha"><a href="#/mais">Mais</a></nav><div class="hero"><div><h1>História do Bagaço</h1><div class="muted">Desde 25 de janeiro de 1983</div></div></div>
    <nav class="tab__fases hi-abas" aria-label="Partes da história">${ABAS.map(([k, t]) => `<a class="tab__f ${k === aba[0] ? 'on' : ''}" ${k === aba[0] ? 'aria-current="page"' : ''} href="#/historia${k === 'linha' ? '' : '?v=' + k}">${t}</a>`).join('')}</nav>
    <div class="hi">${aba[2](q)}</div>`;
  const b = $('#hiBusca'); if (b) B.escolher(b, p => { location.hash = `#/historia?v=rivalidades&j=${enc(p)}`; });
  $('.hi-abas .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};
const origMais = PAGES.mais;
PAGES.mais = (...a) => { origMais(...a);
  document.querySelector('#app a.menu__i[href="#/campeoes"]')?.insertAdjacentHTML('beforebegin', '<a class="menu__i" href="#/historia"><i>📜</i><span>História do Bagaço<small>Linha do tempo, campeões, rivalidades e recordes</small></span><b>›</b></a>'); };
})();
