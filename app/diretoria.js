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
const dec1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

// ---------- Atletas: quem jogou em 2026, com números dos últimos 4 semestres ----------
function atletas() {
  const ult = B.seasons.slice(0, 4), ativos = new Set();
  const st = {};
  for (const m of matches) {
    if (!m.fin || !ult.includes(m.season)) continue;
    for (const [side, list] of [['h', m.hl], ['a', m.al]]) for (const [p, , pos] of list) {
      const o = st[p] ||= { p, j: 0, pts: 0, g: 0, gk: 0, sems: new Set(), gkCat: {} };
      o.j++; o.sems.add(m.season); if (pos === 'g') { o.gk++; if (m.season.startsWith('2026')) o.gkCat[m.cat] = (o.gkCat[m.cat] || 0) + 1; }
      const r = B.resultFor(m, side); o.pts += r === 'V' ? 3 : r === 'E' ? 1 : 0;
      if (m.season.startsWith('2026')) ativos.add(p);
    }
    for (const [k, , p] of m.ev) if (p && st[p] && (k === 'G' || k === 'P')) st[p].g++;
  }
  const lista = [...ativos].map(p => {
    const o = st[p], sems = o.sems.size;
    const gkCat = Object.entries(o.gkCat).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    return { p, nome: pname(p), idade: idadeEm(p), j: o.j, porSem: o.j / sems, gpj: o.g / (o.j + 3), aprov: (o.pts + 4.5) / (3 * (o.j + 3)), goleiro: o.gk > o.j / 2, gkCat };
  });
  // nota automática 1 a 5: gols por jogo (40%), aproveitamento (35%) e participação (25%), em percentis dentro da faixa de idade
  for (const L of LIGAS) {
    const grupo = lista.filter(a => (a.goleiro && a.gkCat ? a.gkCat : catPorIdade(a.idade)) === L.cat);
    const pct = (k, a) => grupo.filter(x => x[k] < a[k]).length / Math.max(1, grupo.length - 1);
    for (const a of grupo) {
      const s = a.goleiro ? 0.6 * pct('aprov', a) + 0.4 * pct('porSem', a) : 0.4 * pct('gpj', a) + 0.35 * pct('aprov', a) + 0.25 * pct('porSem', a);
      a.notaAuto = Math.max(1, Math.min(5, Math.round(1 + s * 4)));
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
    return v('nota') * 10 + v('idade') / 4 + v('porSem') / 2;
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
  const aba = q.get('aba') || 'atletas';
  const st = carregar(); st.aj ||= {}; st.times ||= {};
  const base = atletas();
  const lista = base.map(a => {
    const goleiro = st.aj[a.p]?.gk ?? a.goleiro;
    // goleiro joga só na categoria em que já é goleiro (Sênior ou Master)
    const fixo = goleiro && a.gkCat;
    return { ...a, goleiro, fixo, cat: fixo ? a.gkCat : st.aj[a.p]?.cat || catPorIdade(a.idade), nota: st.aj[a.p]?.nota || a.notaAuto, fora: !!st.aj[a.p]?.fora };
  });
  const porP = Object.fromEntries(lista.map(a => [a.p, a]));
  const ajusta = (p, k, v) => { (st.aj[p] ||= {})[k] = v; salvar(st); };
  const head = `<div class="muted small"><a href="#/mais">Mais</a> ›</div><div class="hero"><div><h1>🧩 Distribuição 2027</h1>
    <div class="muted">Copa Bagaço – Gigantes da América · ferramenta de apoio à Diretoria</div></div>
    <div class="filters"><a class="btn ${aba === 'atletas' ? 'on' : ''}" href="#/diretoria">1. Atletas</a><a class="btn ${aba === 'times' ? 'on' : ''}" href="#/diretoria?aba=times">2. Times</a></div></div>`;

  if (aba === 'atletas') {
    const cont = LIGAS.map(L => { const g = lista.filter(a => !a.fora && a.cat === L.cat); return `<div class="kpi"><div class="num">${g.length}</div><div class="lbl">${esc(L.cat)} · ${g.filter(a => a.goleiro).length} goleiros</div></div>`; }).join('');
    $('#app').innerHTML = head + `<div class="card sec small">Lista com quem jogou em 2026. A <b>categoria</b> começa pela faixa de idade de referência e a <b>nota</b> (1 a 5) vem dos números dos últimos 4 semestres: gols por jogo, aproveitamento e jogos por semestre. Goleiros ficam presos à categoria em que já são goleiros (Sênior ou Master). Condição física e nível técnico o app não mede: ajuste a nota e a categoria de cada um. Os ajustes ficam salvos só neste aparelho.</div>
      <div class="kpis">${cont}</div>
      <div class="card sec"><input id="fbusca" class="busca2" placeholder="Filtrar atleta…"><div class="tbl-wrap"><table id="tat"><thead><tr><th>Atleta</th><th class="n">Idade</th><th class="n">Jogos/sem</th><th>Categoria</th><th>Nota</th><th>GOL</th><th>Fora</th></tr></thead><tbody>
      ${lista.map(a => `<tr data-n="${esc(a.nome.toLowerCase())}"><td><a href="#/jogador/${encodeURIComponent(a.p)}">${esc(a.nome)}</a></td><td class="n">${a.idade ?? '–'}</td><td class="n">${dec1(a.porSem)}</td>
        <td>${a.fixo ? `<span class="pill">${esc(a.cat)}</span> <span class="muted small">goleiro</span>` : `<select data-p="${esc(a.p)}" data-k="cat">${LIGAS.map(L => `<option ${L.cat === a.cat ? 'selected' : ''}>${L.cat}</option>`).join('')}</select>`}</td>
        <td><select data-p="${esc(a.p)}" data-k="nota">${[1, 2, 3, 4, 5].map(n => `<option ${n === a.nota ? 'selected' : ''}>${n}</option>`).join('')}</select>${a.nota !== a.notaAuto ? ' <span class="muted small">(auto ' + a.notaAuto + ')</span>' : ''}</td>
        <td><input type="checkbox" data-p="${esc(a.p)}" data-k="gk" ${a.goleiro ? 'checked' : ''}></td>
        <td><input type="checkbox" data-p="${esc(a.p)}" data-k="fora" ${a.fora ? 'checked' : ''}></td></tr>`).join('')}
      </tbody></table></div><div class="filters sec"><button class="btn" id="zerar">Desfazer meus ajustes</button></div></div>`;
    $('#app').querySelectorAll('[data-k]').forEach(el => el.onchange = () => {
      const v = el.type === 'checkbox' ? el.checked : el.dataset.k === 'nota' ? +el.value : el.value;
      ajusta(el.dataset.p, el.dataset.k, v); if (el.dataset.k !== 'nota') PAGES.diretoria(q);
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
        ${t.some(a => a.goleiro) ? '' : '<div class="pill" style="background:#fde2e2;border-color:#f5b5b5">⚠️ sem goleiro</div>'}<div class="muted small">${t.length} atletas · idade ${dec1(med(t, 'idade'))} · nota ${dec1(med(t, 'nota'))} · ${dec1(med(t, 'porSem'))} jogos/sem · ${t.filter(a => a.goleiro).length} GOL</div>
        ${t.sort((a, b) => b.goleiro - a.goleiro || b.nota - a.nota).map(a => `<div class="tl"><span>${a.goleiro ? '🧤 ' : ''}${esc(a.nome)} <span class="muted small">${a.idade ?? ''}a · ${a.nota}</span></span>
          <select data-mover="${esc(a.p)}" data-cat="${esc(L.cat)}">${L.times.map((n, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="s">Sem time</option></select></div>`).join('')}</div>`).join('')}</div>
      ${sobra.length ? `<div class="time sec"><div class="time__h"><b>🧤 Goleiros sem time (${sobra.length})</b></div><div class="muted small">Sobraram depois de um goleiro por time. A Diretoria decide se viram reserva ou mudam de time.</div>
        ${sobra.map(a => `<div class="tl"><span>🧤 ${esc(a.nome)} <span class="muted small">${a.idade ?? ''}a · ${a.nota}</span></span><select data-mover="${esc(a.p)}" data-cat="${esc(L.cat)}"><option value="s" selected>Sem time</option>${L.times.map((n, k) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
      ${!grupo.some(a => a.goleiro) ? '<div class="muted small sec">⚠️ Nenhum goleiro nesta categoria. Em 2026 só houve goleiros de Sênior e Master: a Diretoria precisa definir os goleiros da Super Master.</div>' : ''}</div>`;
  });
  $('#app').innerHTML = head + `<div class="card sec small">Sugestão automática: goleiros distribuídos primeiro e depois os demais, buscando times com nota, idade e participação parecidas. Use o seletor ao lado de cada nome para trocar de time. É ponto de partida para a Diretoria, não decisão.</div>
    ${blocos.join('')}<div class="filters sec"><button class="btn" id="copiar">📋 Copiar times para o WhatsApp</button></div>`;
  $('#app').querySelectorAll('[data-sortear]').forEach(b => b.onclick = () => { delete st.times[b.dataset.sortear]; salvar(st); PAGES.diretoria(q); });
  $('#app').querySelectorAll('[data-mover]').forEach(sel => sel.onchange = () => {
    const ids = st.times[sel.dataset.cat], p = sel.dataset.mover;
    for (const t of [...ids.t, ids.s]) { const i = t.indexOf(p); if (i >= 0) t.splice(i, 1); }
    (sel.value === 's' ? ids.s : ids.t[+sel.value]).push(p); salvar(st); PAGES.diretoria(q);
  });
  $('#copiar').onclick = async () => {
    const txt = LIGAS.map(L => `*${L.liga} – ${L.cat}*\n` + st.times[L.cat].t.map((t, i) => `\n*${L.times[i]}*\n` + t.map(p => `• ${porP[p].nome}${porP[p].goleiro ? ' (goleiro)' : ''}`).join('\n')).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(txt); $('#copiar').textContent = '✅ Copiado'; } catch { prompt('Copie o texto:', txt); }
  };
};
})();
