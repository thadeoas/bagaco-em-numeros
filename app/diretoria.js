/* Ferramenta da Diretoria: sugestão de times equilibrados para 2027 (Copa Bagaço – Gigantes da América) */
(() => {
const B = window.BG;
const { $, esc, pname, matches, PAGES } = B;
const F = B.D.F || {};
const LIGAS = [
  { cat: 'Sênior', liga: '🇦🇷 Liga Argentina', faixa: '30 a 45 anos', ate: 45, times: ['Boca Juniors', 'River Plate', 'Racing', 'Independiente', 'Rosário Central'] },
  { cat: 'Master', liga: '🇨🇴 Liga Colombiana', faixa: '46 a 60 anos', ate: 60, times: ['Atlético Nacional', 'Millonarios', 'América de Cali', 'Santa Fe', 'Once Caldas'] },
  { cat: 'Super Master', liga: '🇵🇾 Liga Paraguaia', faixa: 'acima de 60 anos', ate: 999, times: ['Olimpia', 'Cerro Porteño', 'Libertad', 'Guaraní', 'Nacional'] },
];
const CHAVE = 'bagaco-diretoria-2027-v2';
const carregar = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; } };
const salvar = st => { try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch {} };
const idadeEm = (p, ref = '2027-02') => {
  const i = F[p] || {};
  if (i.n) { const [a, m] = i.n.split('-').map(Number), [ra, rm] = ref.split('-').map(Number); return ra - a - (rm < m ? 1 : 0); }
  return i.i || null;
};
const POSN = { g: 'Goleiro', d: 'Defesa', m: 'Meio', a: 'Ataque' };
// posições salvas para todos (app/posicoes.js, montado a partir do arquivo que a Diretoria exporta)
const POS_SALVAS = window.BAGACO_POS || {};
// atletas novos (ainda sem jogos no site), cadastrados pela Diretoria
const NOVOS_SALVOS = window.BAGACO_NOVOS || [];
// posição detalhada (Lateral, Zagueiro, Volante…) e se participa em 2027 (sim / nao / duvida), vindos da Diretoria
const POS_DET = window.BAGACO_POSDET || {}, PART = window.BAGACO_PART || {};
const PARTN = { sim: '✅ Sim', nao: '❌ Não', duvida: '❓ Dúvida' };
// peso de gols / aproveitamento / participação na nota, conforme a posição principal
const PESOS = { d: [0.1, 0.55, 0.35], m: [0.3, 0.4, 0.3], a: [0.45, 0.3, 0.25] };
// foto do atleta (do site oficial) ou as iniciais quando não houver
const foto = p => {
  const f = F[p]?.f, ini = pname(p).split(/\s+[-–]\s+|\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  return f ? `<img class="av" src="${esc(f)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=\\'av av--i\\'>${esc(ini)}</span>'">` : `<span class="av av--i">${esc(ini)}</span>`;
};
const dec1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

// ---------- Atletas: quem jogou em 2026, com números dos últimos 4 semestres ----------
function atletas(posAjuste = {}, opts = {}) {
  const ult = opts.semestres || B.seasons.slice(0, 4), ativos = new Set(opts.ativos || []);
  const st = {}, timeJogos = {};
  const pontos = (m, side) => { const r = B.resultFor(m, side); return r === 'V' ? 3 : r === 'E' ? 1 : 0; };
  for (const m of matches) {
    if (!m.fin || !ult.includes(m.season)) continue;
    for (const [side, club] of [['h', m.home], ['a', m.away]]) (timeJogos[club + '|' + m.season] ||= []).push({ m, side });
    for (const [side, list] of [['h', m.hl], ['a', m.al]]) for (const [p, , pos] of list) {
      const o = st[p] ||= { p, j: 0, pts: 0, g: 0, gk: 0, gs: 0, gkj: 0, sems: new Set(), gkCat: {}, pc: {}, jogos: [] };
      o.jogos.push({ m, side, club: side === 'h' ? m.home : m.away });
      if (pos === 'g') { o.gkj++; o.gs += side === 'h' ? m.as : m.hs; }
      o.j++; o.sems.add(m.season); if (pos) o.pc[pos] = (o.pc[pos] || 0) + 1; if (pos === 'g') { o.gk++; if (m.season.startsWith('2026')) o.gkCat[m.cat] = (o.gkCat[m.cat] || 0) + 1; }
      const r = B.resultFor(m, side); o.pts += r === 'V' ? 3 : r === 'E' ? 1 : 0;
      if (!opts.ativos && m.season.startsWith('2026')) ativos.add(p);
    }
    for (const [k, , p] of m.ev) if (p && st[p] && (k === 'G' || k === 'P')) st[p].g++;
  }
  const lista = [...ativos].map(p => {
    const o = st[p] || { j: 0, pts: 0, g: 0, gk: 0, gs: 0, gkj: 0, sems: new Set(['x']), gkCat: {}, pc: {}, jogos: [] }, sems = o.sems.size;
    const gkCat = Object.entries(o.gkCat).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    // impacto: aproveitamento do time com ele em campo menos o aproveitamento do mesmo time sem ele
    let dif = 0, peso = 0;
    const porTime = {};
    for (const x of o.jogos) (porTime[x.club + '|' + x.m.season] ||= new Set()).add(x.m.id);
    for (const [k, comEle] of Object.entries(porTime)) {
      const todos = timeJogos[k] || [], com = todos.filter(x => comEle.has(x.m.id)), sem = todos.filter(x => !comEle.has(x.m.id));
      if (com.length < 2 || sem.length < 2) continue;
      const ap = l => l.reduce((s, x) => s + pontos(x.m, x.side), 0) / (3 * l.length);
      const n = Math.min(com.length, sem.length);
      dif += (ap(com) - ap(sem)) * n; peso += n;
    }
    const impacto = peso ? dif / (peso + 4) : 0;
    const gsj = o.gkj ? (o.gs + 2 * 1.8) / (o.gkj + 2) : 9;
    const posAuto = o.gk > o.j / 2 ? 'g' : (Object.entries(o.pc).filter(([k]) => k !== 'g').sort((a, b) => b[1] - a[1])[0]?.[0] || 'm');
    const salvo = posAjuste[p] || POS_SALVAS[p] || [];
    const pos1 = salvo[0] || posAuto, pos2 = salvo[1] || '';
    return { p, nome: pname(p), idade: idadeEm(p), j: o.j, porSem: o.j / sems, gpj: o.g / (o.j + 3), aprov: (o.pts + 4.5) / (3 * (o.j + 3)), impacto, gsj, posAuto, pos1, pos2, goleiro: pos1 === 'g', gkCat };
  });
  // nota automática 1 a 5: gols por jogo (40%), aproveitamento (35%) e participação (25%), em percentis dentro da faixa de idade
  const grupos = opts.grupoUnico ? [lista] : LIGAS.map(L => lista.filter(a => (a.goleiro && a.gkCat ? a.gkCat : catPorIdade(a.idade)) === L.cat));
  for (const grupo of grupos) {
    const pct = (k, a) => grupo.filter(x => x[k] < a[k]).length / Math.max(1, grupo.length - 1);
    for (const a of grupo) {
      const w = PESOS[a.pos1] || PESOS.m;
      // aproveitamento conta metade pelo do time e metade pelo impacto (time com ele x sem ele)
      const apr = 0.5 * pct('aprov', a) + 0.5 * pct('impacto', a);
      const gkGrupo = grupo.filter(x => x.goleiro), menosGols = gkGrupo.filter(x => x.gsj > a.gsj).length / Math.max(1, gkGrupo.length - 1);
      const s = a.goleiro ? 0.5 * menosGols + 0.25 * apr + 0.25 * pct('porSem', a) : w[0] * pct('gpj', a) + w[1] * apr + w[2] * pct('porSem', a);
      a.score = 1 + s * 4;
      a.notaAuto = Math.max(1, Math.min(5, Math.round(a.score)));
    }
  }
  return lista.sort((a, b) => a.nome.localeCompare(b.nome));
}
const catPorIdade = i => LIGAS.find(L => (i ?? 50) <= L.ate).cat;

// ---------- Sorteio equilibrado ----------
function montar(grupo, nTimes) {
  const times = Array.from({ length: nTimes }, () => []);
  // um goleiro por time (os melhores pela nota); os que sobrarem ficam para a Diretoria decidir
  const gks = grupo.filter(a => a.goleiro).sort((a, b) => b.nota - a.nota);
  gks.slice(0, nTimes).forEach((a, i) => times[i].push(a));
  const sobra = gks.slice(nTimes);
  // linha: o time com goleiro mais fraco escolhe primeiro, depois "cobrinha"
  const linha = grupo.filter(a => !a.goleiro).sort((a, b) => b.nota - a.nota || a.idade - b.idade);
  const ordemGk = times.map((t, i) => i).sort((x, y) => (times[x][0]?.nota || 0) - (times[y][0]?.nota || 0));
  linha.forEach((a, i) => { const r = Math.floor(i / nTimes), k = i % nTimes; times[ordemGk[r % 2 ? nTimes - 1 - k : k]].push(a); });
  // troca jogadores de linha entre times enquanto melhora o equilíbrio (nota, idade, participação)
  const media = (t, k) => t.reduce((s, a) => s + a[k], 0) / (t.length || 1);
  const custo = () => {
    const v = k => { const ms = times.map(t => media(t, k)), mu = ms.reduce((s, x) => s + x, 0) / ms.length; return ms.reduce((s, x) => s + (x - mu) ** 2, 0); };
    // posições equilibradas: cada time com quantidade parecida de defensores, meias e atacantes
    const vp = ['d', 'm', 'a'].reduce((s, k) => { const ns = times.map(t => t.filter(a => a.pos1 === k).length), mu = ns.reduce((x, y) => x + y, 0) / ns.length; return s + ns.reduce((x, n) => x + (n - mu) ** 2, 0); }, 0);
    return v('nota') * 10 + v('idade') / 4 + v('porSem') / 2 + vp * 2;
  };
  let melhor = custo();
  for (let it = 0; it < 4000; it++) {
    const i = Math.floor(Math.random() * nTimes), j = Math.floor(Math.random() * nTimes); if (i === j) continue;
    const ti = times[i].filter(a => !a.goleiro), tj = times[j].filter(a => !a.goleiro); if (!ti.length || !tj.length) continue;
    const a = ti[Math.floor(Math.random() * ti.length)], b = tj[Math.floor(Math.random() * tj.length)];
    const ia = times[i].indexOf(a), ib = times[j].indexOf(b);
    times[i][ia] = b; times[j][ib] = a;
    const c = custo(); if (c < melhor) melhor = c; else { times[i][ia] = a; times[j][ib] = b; }
  }
  return { times, sobra };
}

// ---------- Página ----------
PAGES.diretoria = q => {
  const aba = q.get('aba') || 'atletas', fcat = q.get('cat') || '';
  const filtro = destino => `<div class="seg" style="margin-top:10px">${['', ...LIGAS.map(L => L.cat)].map(c => `<a class="segl ${c === fcat ? 'on' : ''}" href="#/diretoria?${destino ? 'aba=' + destino + '&' : ''}cat=${encodeURIComponent(c)}">${c || 'Todas'}</a>`).join('')}</div>`;
  const st = carregar(); st.aj ||= {}; st.times ||= {};
  const posAj = Object.fromEntries(Object.entries(st.aj).filter(([, v]) => v.pos1 || v.pos2).map(([p, v]) => [p, [v.pos1, v.pos2]]));
  st.novos ||= [];
  const novos = [...NOVOS_SALVOS.filter(n => !st.novos.some(x => x.id === n.id) && !(st.removidos || []).includes(n.id)), ...st.novos].map(n => ({
    p: 'novo:' + n.id, novo: true, nome: n.nome, idade: n.idade ? +n.idade : null, j: 0, porSem: 0, gpj: 0, aprov: 0, impacto: 0, gsj: 9,
    posAuto: n.pos1, pos1: posAj['novo:' + n.id]?.[0] || n.pos1, pos2: posAj['novo:' + n.id]?.[1] ?? (n.pos2 || ''), gkCat: null, notaAuto: 3, catInicial: n.cat,
  })).map(a => ({ ...a, goleiro: a.pos1 === 'g' }));
  const base = [...atletas(posAj), ...novos].sort((a, b) => a.nome.localeCompare(b.nome));
  const lista = base.map(a => {
    const goleiro = a.goleiro;
    // goleiro joga só na categoria em que já é goleiro (Sênior ou Master)
    const fixo = goleiro && a.gkCat;
    const part = st.aj[a.p]?.part || PART[a.p] || (a.novo ? 'sim' : '');
    // quem a Diretoria marcou que NÃO participa fica fora do sorteio (dá para mudar na lista)
    const fora = st.aj[a.p]?.fora ?? (part === 'nao');
    return { ...a, goleiro, fixo, part, det: POS_DET[a.p] && a.pos1 === (POS_SALVAS[a.p] || [])[0] ? POS_DET[a.p] : '', cat: fixo ? a.gkCat : st.aj[a.p]?.cat || a.catInicial || catPorIdade(a.idade), nota: st.aj[a.p]?.nota || a.notaAuto, fora };
  });
  const porP = Object.fromEntries(lista.map(a => [a.p, a]));
  const ajusta = (p, k, v) => { (st.aj[p] ||= {})[k] = v; salvar(st); };
  const head = `<div class="muted small"><a href="#/mais">Mais</a> ›</div><div class="hero"><div><h1>🧩 Distribuição 2027</h1>
    <div class="muted">Copa Bagaço – Gigantes da América · ferramenta de apoio à Diretoria</div></div>
    <div class="filters"><a class="btn ${aba === 'atletas' ? 'on' : ''}" href="#/diretoria${fcat ? '?cat=' + encodeURIComponent(fcat) : ''}">1. Atletas</a><a class="btn ${aba === 'times' ? 'on' : ''}" href="#/diretoria?aba=times${fcat ? '&cat=' + encodeURIComponent(fcat) : ''}">2. Times</a><a class="btn ${aba === 'teste' ? 'on' : ''}" href="#/diretoria?aba=teste">🧪 Teste: Sênior atual</a></div></div>`;

  if (aba === 'teste') {
    // aplica a nota nos times reais da Sênior do semestre atual, usando só os semestres ANTERIORES
    // (assim a nota não "sabe" o resultado deste semestre) e compara com a campanha de verdade
    const atual = B.seasons[0];
    const ms = matches.filter(m => m.season === atual && m.cat === 'Sênior' && m.fin);
    const elenco = {};
    for (const m of ms) for (const [side, list] of [['h', m.hl], ['a', m.al]]) { const c = side === 'h' ? m.home : m.away; for (const [pid] of list) { const e = (elenco[c] ||= {})[pid] ||= { p: pid, j: 0 }; e.j++; } }
    const ids = new Set(Object.values(elenco).flatMap(e => Object.keys(e)));
    const ant = B.seasons.slice(1, 5);
    const notas = Object.fromEntries(atletas(posAj, { semestres: ant, ativos: ids, grupoUnico: true }).map(a => [a.p, a]));
    const camp = B.standings(ms);
    const linhas = camp.map((c, pos) => {
      const el = Object.values(elenco[c.c] || {}).filter(e => e.j >= 3);   // quem jogou pelo menos 3 jogos pelo time
      const comNota = el.filter(e => notas[e.p]?.j);
      // média ponderada pelos jogos: quem jogou mais pesa mais no time
      const media = comNota.reduce((s, e) => s + notas[e.p].score * e.j, 0) / (comNota.reduce((s, e) => s + e.j, 0) || 1);
      const idade = el.reduce((s, e) => s + (idadeEm(e.p, atual.slice(0, 4) + '-08') || 0), 0) / (el.length || 1);
      return { c: c.c, pos: pos + 1, pts: c.pts, j: c.j, sg: c.sg, media, idade, n: el.length, novos: el.length - comNota.length, el, comNota };
    });
    const ordemNota = [...linhas].sort((a, b) => b.media - a.media).map(x => x.c);
    const acertos = linhas.filter(l => Math.abs(ordemNota.indexOf(l.c) + 1 - l.pos) <= 1).length;
    $('#app').innerHTML = head + `<div class="card sec small">Teste da nota nos times de verdade da <b>Sênior ${esc(atual)}</b>. A nota de cada atleta foi calculada só com os 4 semestres <b>anteriores</b> (${ant.map(esc).join(', ')}), sem saber nada deste semestre. Depois, comparamos a nota média de cada elenco (ponderada pelos jogos de cada um) com a campanha real. Se a nota for boa, quem tinha elenco mais forte deveria estar mais em cima.</div>
      <div class="card sec"><h2>Nota do elenco × campanha real</h2><div class="tbl-wrap"><table><thead><tr><th>Pos.</th><th>Time</th><th class="n">Pts</th><th class="n">SG</th><th class="n">Nota média</th><th class="n">Ordem pela nota</th><th class="n">Idade</th><th class="n">Atletas</th></tr></thead><tbody>
      ${linhas.map(l => `<tr><td class="rk">${l.pos}º</td><td>${B.badge(l.c)} <a href="#/clube/${encodeURIComponent(l.c)}?t=${encodeURIComponent(atual)}">${esc(B.cname(l.c))}</a></td><td class="n">${l.pts}</td><td class="n">${l.sg}</td><td class="n"><b>${dec1(l.media)}</b></td><td class="n">${ordemNota.indexOf(l.c) + 1}º</td><td class="n">${dec1(l.idade)}</td><td class="n">${l.n}${l.novos ? ` <span class="muted small">(${l.novos} sem histórico)</span>` : ''}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="muted small" style="margin-top:8px">${acertos} de ${linhas.length} times ficaram na mesma posição ou a uma posição de distância do que a nota previa. A campanha soma os 3 turnos, sem bônus. Conta como elenco quem jogou pelo menos 3 jogos pelo time.</p></div>
      ${linhas.map(l => `<div class="card sec"><h3>${B.badge(l.c)} ${esc(B.cname(l.c))} <span class="muted small" style="text-transform:none">· ${l.pos}º · nota média ${dec1(l.media)}</span></h3>
        ${l.el.sort((a, b) => (notas[b.p]?.score || 0) - (notas[a.p]?.score || 0)).map(e => { const a = notas[e.p]; return `<div class="tl"><span class="quem">${foto(e.p)}<span>${a?.goleiro ? '🧤 ' : ''}<a href="#/jogador/${encodeURIComponent(e.p)}">${esc(pname(e.p))}</a> <span class="muted small">${e.j} jogos · ${a?.j ? POSN[a.pos1] : 'sem histórico'}</span></span></span><b>${a?.j ? dec1(a.score) : '–'}</b></div>`; }).join('')}</div>`).join('')}`;
    return;
  }

  if (aba === 'atletas') {
    const cont = LIGAS.map(L => { const g = lista.filter(a => !a.fora && a.cat === L.cat); return `<div class="kpi"><div class="num">${g.length}</div><div class="lbl">${esc(L.cat)} · ${g.filter(a => a.goleiro).length} goleiros</div></div>`; }).join('');
    $('#app').innerHTML = head + `<div class="card sec small">Lista com quem jogou em 2026. A <b>categoria</b> começa pela faixa de idade de referência e a <b>nota</b> (1 a 5) vem dos últimos 4 semestres: gols por jogo (com peso pela posição: defesa 10%, meio 30%, ataque 45%), aproveitamento (metade o do time, metade o impacto: o time com ele em campo comparado com o mesmo time sem ele) e jogos por semestre. Goleiro: 50% gols sofridos por jogo, 25% aproveitamento, 25% participação. A <b>posição</b> vem da escalação mais frequente no site: corrija e adicione a 2ª posição quando precisar (ela muda o peso dos gols na nota e ajuda a equilibrar os times por posição). Goleiros ficam presos à categoria em que já são goleiros (Sênior ou Master). Condição física e nível técnico o app não mede: ajuste a nota e a categoria de cada um. Os ajustes ficam salvos só neste aparelho.</div>
      <div class="kpis">${cont}</div>
      <div class="filters"><button class="btn on" id="bnovo">➕ Cadastrar novo atleta</button></div>
      <form id="fnovo" class="card sec novo" hidden>
        <h3>Novo atleta</h3>
        <label>Nome<input name="nome" required maxlength="60" placeholder="Como é conhecido na turma"></label>
        <label>Idade<input name="idade" type="number" min="18" max="99" placeholder="anos"></label>
        <label>Posição<select name="pos1">${Object.entries(POSN).map(([k, n]) => `<option value="${k}" ${k === 'm' ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>2ª posição<select name="pos2"><option value="">—</option>${Object.entries(POSN).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
        <label>Categoria<select name="cat"><option value="">Pela idade</option>${LIGAS.map(L => `<option>${L.cat}</option>`).join('')}</select></label>
        <div class="filters"><button class="btn on" type="submit">Salvar</button><button class="btn" type="button" id="cnovo">Cancelar</button></div>
        <div class="muted small">Atleta novo entra com nota 3 (sem histórico); ajuste a nota na lista.</div>
      </form>${filtro('')}
      <div class="seg" style="margin-left:6px">${[['', 'Todos'], ['sim', '✅'], ['duvida', '❓'], ['nao', '❌']].map(([k, n]) => `<a class="segl ${(q.get('part') || '') === k ? 'on' : ''}" href="#/diretoria?${fcat ? 'cat=' + encodeURIComponent(fcat) + '&' : ''}part=${k}">${n}</a>`).join('')}</div>
      <div class="card sec"><input id="fbusca" class="busca2" placeholder="Filtrar atleta…"><div class="tbl-wrap"><table id="tat"><thead><tr><th>Atleta</th><th class="n">Idade</th><th class="n">Jogos/sem</th><th>2027</th><th>Posição</th><th>2ª posição</th><th>Categoria</th><th>Nota</th><th>Fora</th></tr></thead><tbody>
      ${lista.filter(a => (!fcat || a.cat === fcat) && (!q.get('part') || a.part === q.get('part'))).map(a => `<tr data-n="${esc(a.nome.toLowerCase())}"><td class="quem">${a.novo ? `<span class="av av--i">${esc(a.nome.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase())}</span>${esc(a.nome)} <span class="pill">novo</span> <button class="btn mini" data-del="${esc(a.p.slice(5))}" title="Remover">✕</button>` : `${foto(a.p)}<a href="#/jogador/${encodeURIComponent(a.p)}">${esc(a.nome)}</a>`}</td><td class="n">${a.idade ?? '–'}</td><td class="n">${a.novo ? '–' : dec1(a.porSem)}</td>
        <td><select data-p="${esc(a.p)}" data-k="part"><option value="">—</option>${Object.entries(PARTN).map(([k, n]) => `<option value="${k}" ${k === a.part ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
        <td><select data-p="${esc(a.p)}" data-k="pos1">${Object.entries(POSN).map(([k, n]) => `<option value="${k}" ${k === a.pos1 ? 'selected' : ''}>${n}</option>`).join('')}</select>${a.det ? ` <span class="muted small">${esc(a.det)}</span>` : a.pos1 !== a.posAuto ? ` <span class="muted small">(site: ${POSN[a.posAuto]})</span>` : ''}</td>
        <td><select data-p="${esc(a.p)}" data-k="pos2"><option value="">—</option>${Object.entries(POSN).filter(([k]) => k !== a.pos1).map(([k, n]) => `<option value="${k}" ${k === a.pos2 ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
        <td>${a.fixo ? `<span class="pill">${esc(a.cat)}</span> <span class="muted small">goleiro</span>` : `<select data-p="${esc(a.p)}" data-k="cat">${LIGAS.map(L => `<option ${L.cat === a.cat ? 'selected' : ''}>${L.cat}</option>`).join('')}</select>`}</td>
        <td><select data-p="${esc(a.p)}" data-k="nota">${[1, 2, 3, 4, 5].map(n => `<option ${n === a.nota ? 'selected' : ''}>${n}</option>`).join('')}</select>${a.nota !== a.notaAuto ? ' <span class="muted small">(auto ' + a.notaAuto + ')</span>' : ''}</td>
        <td><input type="checkbox" data-p="${esc(a.p)}" data-k="fora" ${a.fora ? 'checked' : ''}></td></tr>`).join('')}
      </tbody></table></div><div class="filters sec"><button class="btn on" id="exportar">💾 Salvar posições e novos atletas para todos</button><button class="btn" id="zerar">Desfazer meus ajustes</button></div>
      <div class="muted small">"Salvar para todos" baixa um arquivo com as posições e os atletas novos. Mande esse arquivo para o Claude: ele grava no app e as posições passam a valer em qualquer aparelho.</div></div>`;
    $('#exportar').onclick = () => {
      const out = {};
      for (const a of lista) if (!a.novo && (a.pos1 !== a.posAuto || a.pos2 || POS_SALVAS[a.p])) out[a.p] = a.pos2 ? [a.pos1, a.pos2] : [a.pos1];
      const nv = lista.filter(a => a.novo).map(a => ({ id: a.p.slice(5), nome: a.nome, idade: a.idade, pos1: a.pos1, pos2: a.pos2, cat: a.cat }));
      const blob = new Blob([JSON.stringify({ tipo: 'posicoes-bagaco', data: new Date().toISOString().slice(0, 10), posicoes: out, novos: nv }, null, 1)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), aEl = document.createElement('a');
      aEl.href = url; aEl.download = 'posicoes-bagaco.json'; document.body.appendChild(aEl); aEl.click(); aEl.remove();
      $('#exportar').textContent = `✅ Arquivo gerado (${Object.keys(out).length} posições, ${nv.length} novos)`;
    };
    $('#app').querySelectorAll('[data-k]').forEach(el => el.onchange = () => {
      const v = el.type === 'checkbox' ? el.checked : el.dataset.k === 'nota' ? +el.value : el.value;
      if (el.dataset.k === 'pos1' || el.dataset.k === 'pos2') { const o = st.aj[el.dataset.p] ||= {}; const a = porP[el.dataset.p]; o.pos1 ||= a.pos1; o.pos2 ??= a.pos2; }
      if (el.dataset.k === 'part') { const o = st.aj[el.dataset.p] ||= {}; o.fora = v === 'nao'; }
      ajusta(el.dataset.p, el.dataset.k, v); if (el.dataset.k !== 'nota') PAGES.diretoria(q);
    });
    $('#bnovo').onclick = () => { $('#fnovo').hidden = false; $('#fnovo').nome.focus(); };
    $('#cnovo').onclick = () => { $('#fnovo').hidden = true; };
    $('#fnovo').onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target), nome = (f.get('nome') || '').trim();
      if (!nome) return;
      st.novos.push({ id: Date.now().toString(36), nome, idade: f.get('idade') || null, pos1: f.get('pos1'), pos2: f.get('pos2') === f.get('pos1') ? '' : f.get('pos2'), cat: f.get('cat') || null });
      salvar(st); PAGES.diretoria(q);
    };
    $('#app').querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      if (!confirm('Remover este atleta novo?')) return;
      const id = b.dataset.del; st.novos = st.novos.filter(n => n.id !== id);
      if (NOVOS_SALVOS.some(n => n.id === id)) (st.removidos ||= []).push(id);
      delete st.aj['novo:' + id]; salvar(st); PAGES.diretoria(q);
    });
    $('#fbusca').oninput = e => { const v = e.target.value.toLowerCase(); $('#tat').querySelectorAll('tbody tr').forEach(tr => tr.hidden = v && !tr.dataset.n.includes(v)); };
    $('#zerar').onclick = () => { if (confirm('Apagar todos os ajustes de categoria, nota, goleiro e fora?')) { st.aj = {}; st.times = {}; salvar(st); PAGES.diretoria(q); } };
    return;
  }

  // aba Times
  const blocos = LIGAS.map(L => {
    const grupo = lista.filter(a => !a.fora && a.cat === L.cat);
    let ids = st.times[L.cat];
    const todos = ids && Array.isArray(ids.t) ? [...ids.t.flat(), ...ids.s] : [];
    const valido = ids && Array.isArray(ids.t) && todos.length === grupo.length && todos.every(p => porP[p] && !porP[p].fora && porP[p].cat === L.cat);
    if (!valido) { const r = montar(grupo, L.times.length); ids = { t: r.times.map(t => t.map(a => a.p)), s: r.sobra.map(a => a.p) }; st.times[L.cat] = ids; salvar(st); }
    const times = ids.t.map(t => t.map(p => porP[p]));
    const sobra = ids.s.map(p => porP[p]);
    const med = (t, k) => t.reduce((s, a) => s + (a[k] || 0), 0) / (t.length || 1);
    return `<div class="card sec"><h2>${L.liga} · ${esc(L.cat)}</h2><div class="muted small">Referência: ${L.faixa} · ${grupo.length} atletas · ${grupo.filter(a => a.goleiro).length} goleiros</div>
      <div class="filters" style="margin:8px 0"><button class="btn" data-sortear="${esc(L.cat)}">🔀 Sortear de novo</button></div>
      <div class="grid g3">${times.map((t, i) => `<div class="time"><div class="time__h">${B.badge(L.times[i])}<b>${esc(L.times[i])}</b></div>
        ${t.some(a => a.goleiro) ? '' : '<div class="pill" style="background:#fde2e2;border-color:#f5b5b5">⚠️ sem goleiro</div>'}<div class="muted small">${t.length} atletas${t.some(a => a.part === 'duvida') ? ` (${t.filter(a => a.part === 'duvida').length} ❓)` : ''} · idade ${dec1(med(t, 'idade'))} · nota ${dec1(med(t, 'nota'))} · ${dec1(med(t, 'porSem'))} jogos/sem · ${t.filter(a => a.goleiro).length} GOL · ${['d', 'm', 'a'].map(k => t.filter(a => a.pos1 === k).length + ' ' + POSN[k].slice(0, 3).toUpperCase()).join(' · ')}</div>
        ${t.sort((a, b) => b.goleiro - a.goleiro || b.nota - a.nota).map(a => `<div class="tl"><span class="quem">${foto(a.p)}<span>${a.goleiro ? '🧤 ' : ''}${esc(a.nome)}<br><span class="muted small">${a.part === 'duvida' ? '❓ ' : ''}${a.idade ?? ''}a · ${a.goleiro ? '' : a.det ? esc(a.det.slice(0, 3).toUpperCase()) : esc(POSN[a.pos1].slice(0, 3).toUpperCase()) + (a.pos2 ? '/' + esc(POSN[a.pos2].slice(0, 3).toUpperCase()) : '') + ' · '}${a.nota}</span></span></span>
          <select data-mover="${esc(a.p)}" data-cat="${esc(L.cat)}">${L.times.map((n, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="s">Sem time</option></select></div>`).join('')}</div>`).join('')}</div>
      ${sobra.length ? `<div class="time sec"><div class="time__h"><b>🧤 Goleiros sem time (${sobra.length})</b></div><div class="muted small">Sobraram depois de um goleiro por time. A Diretoria decide se viram reserva ou mudam de time.</div>
        ${sobra.map(a => `<div class="tl"><span class="quem">${foto(a.p)}<span>🧤 ${esc(a.nome)}<br><span class="muted small">${a.idade ?? ''}a · ${a.nota}</span></span></span><select data-mover="${esc(a.p)}" data-cat="${esc(L.cat)}"><option value="s" selected>Sem time</option>${L.times.map((n, k) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
      ${!grupo.some(a => a.goleiro) ? '<div class="muted small sec">⚠️ Nenhum goleiro nesta categoria. Em 2026 só houve goleiros de Sênior e Master: a Diretoria precisa definir os goleiros da Super Master.</div>' : ''}</div>`;
  });
  $('#app').innerHTML = head + `<div class="card sec small">❓ = participação em dúvida; quem a Diretoria marcou como "Não" fica fora. Sugestão automática: goleiros distribuídos primeiro e depois os demais, buscando times com nota, idade e participação parecidas. Use o seletor ao lado de cada nome para trocar de time. É ponto de partida para a Diretoria, não decisão.</div>
    ${filtro('times')}${blocos.filter((b, i) => !fcat || LIGAS[i].cat === fcat).join('')}<div class="filters sec"><button class="btn" id="copiar">📋 Copiar times para o WhatsApp</button></div>`;
  $('#app').querySelectorAll('[data-sortear]').forEach(b => b.onclick = () => { delete st.times[b.dataset.sortear]; salvar(st); PAGES.diretoria(q); });
  $('#app').querySelectorAll('[data-mover]').forEach(sel => sel.onchange = () => {
    const ids = st.times[sel.dataset.cat], p = sel.dataset.mover;
    for (const t of [...ids.t, ids.s]) { const i = t.indexOf(p); if (i >= 0) t.splice(i, 1); }
    (sel.value === 's' ? ids.s : ids.t[+sel.value]).push(p); salvar(st); PAGES.diretoria(q);
  });
  $('#copiar').onclick = async () => {
    const txt = LIGAS.map(L => `*${L.liga} – ${L.cat}*\n` + st.times[L.cat].t.map((t, i) => `\n*${L.times[i]}*\n` + t.map(p => `• ${porP[p].nome}${porP[p].goleiro ? ' (goleiro)' : ''}${porP[p].novo ? ' (novo)' : ''}`).join('\n')).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(txt); $('#copiar').textContent = '✅ Copiado'; } catch { prompt('Copie o texto:', txt); }
  };
};
})();
