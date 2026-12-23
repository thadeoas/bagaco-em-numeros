/* Simulador "e se…": marque os resultados dos jogos que faltam e veja a classificação do turno,
   quem já garantiu vaga, quem está fora e a chance de cada time (todas as combinações). */
(() => {
const B = window.BG;
const { $, esc, cname, fmtDate, matches, seasons, PAGES } = B;
const turno = c => (c.match(/(\d)º\s*Turno/i) || [])[1];
const nomeCurto = c => c.replace(/^Campeonato [^–-]+ \d{4} – /, '').replace(/ – \d.*Semestre$/, '');
const escolha = {};   // id do jogo -> 'h' | 'e' | 'a'

function tabela(jogos, bonus, res, abertos = new Set()) {
  const t = {};
  const add = c => t[c] ||= { c, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: bonus[c] || 0, bonus: bonus[c] || 0 };
  for (const m of jogos) {
    add(m.home); add(m.away);
    let hs = m.hs, as = m.as;
    if (abertos.has(m.id)) { const r = res[m.id]; if (!r) continue; [hs, as] = r === 'h' ? [1, 0] : r === 'a' ? [0, 1] : [0, 0]; }
    else if (!m.fin || hs == null) continue;   // jogos já disputados entram com o placar real
    for (const [c, g, s] of [[m.home, hs, as], [m.away, as, hs]]) {
      const o = t[c]; o.j++; o.gp += g; o.gc += s;
      if (g > s) { o.v++; o.pts += 3; } else if (g === s) { o.e++; o.pts++; } else o.d++;
    }
  }
  return Object.values(t).map(o => ({ ...o, sg: o.gp - o.gc }))
    .sort((a, b) => b.pts - a.pts || b.v - a.v || b.sg - a.sg || b.gp - a.gp);
}

PAGES.simulador = q => {
  const atual = seasons[0];
  const season = q.get('t') || atual, cat = q.get('cat') || 'Sênior';
  const comps = [...new Set(matches.filter(m => m.season === season && m.cat === cat && turno(m.comp)).map(m => m.comp))].sort((a, b) => turno(a) - turno(b));
  const pend = matches.filter(m => m.season === season && m.cat === cat && turno(m.comp) && !m.fin);
  const comp = q.get('c') || (pend[0]?.comp) || comps[comps.length - 1];
  const jogosT = comp ? matches.filter(m => m.comp === comp).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)) : [];
  const datas = [...new Set(jogosT.map(m => m.date))];
  // "a partir de": trata como não jogados os jogos desta data em diante (para simular um turno que já acabou)
  const desde = q.get('desde') || (jogosT.some(m => !m.fin) ? jogosT.find(m => !m.fin).date : datas[datas.length - 1]);
  const abertos = jogosT.filter(m => !m.fin || m.date >= desde), fechados = jogosT.filter(m => !abertos.includes(m));
  // bônus e vagas: ver bonusTurno e semTerceiro em features.js. Sem 3º turno, o 2º é que classifica os 4 da semifinal
  const tn = +turno(comp || ''), bonus = B.bonusTurno ? B.bonusTurno(season, cat, comp) : {};
  const sem3 = B.semTerceiro(season, cat), decide = tn === 3 || (tn === 2 && sem3);
  const vagas = decide ? 4 : 2, oQue = decide ? 'semifinal' : `bônus de 1 ponto no ${sem3 ? '2º' : '3º'} turno`;
  const ab = new Set(abertos.map(m => m.id)), res = {};
  for (const m of abertos) if (escolha[m.id]) res[m.id] = escolha[m.id];
  const atualT = tabela(jogosT, bonus, res, ab);
  // todas as combinações dos jogos sem resultado marcado (ou 5 mil sorteios se forem muitas, para não travar o celular)
  const livres = abertos.filter(m => !escolha[m.id]), times = atualT.map(x => x.c);
  const conta = Object.fromEntries(times.map(c => [c, { top: 0, min: 99, max: 0, sim: 0, nao: 0 }]));
  const total = 3 ** livres.length, exato = total <= 6561, n = exato ? total : 5000;
  const op = ['h', 'e', 'a'], mexe = new Set(abertos.flatMap(m => [m.home, m.away]));   // times com placar simulado
  for (let k = 0; k < n; k++) {
    const r = { ...res };
    let x = k; for (const m of livres) { r[m.id] = exato ? op[x % 3] : op[Math.floor(Math.random() * 3)]; x = Math.floor(x / 3); }
    const t = tabela(jogosT, bonus, r, ab);
    t.forEach((o, i) => {
      const c = conta[o.c]; let melhor = i + 1, pior = i + 1; if (i < vagas) c.top++;
      // empate em pontos e vitórias: o placar de verdade pode trocar a ordem (aqui toda vitória é 1 × 0)
      t.forEach((x, j) => { if (j !== i && x.pts === o.pts && x.v === o.v && (mexe.has(x.c) || mexe.has(o.c) || (x.sg === o.sg && x.gp === o.gp))) j < i ? melhor-- : pior++; });
      if (pior <= vagas) c.sim++; if (melhor > vagas) c.nao++;
      c.min = Math.min(c.min, melhor); c.max = Math.max(c.max, pior);
    });
  }
  const pct = c => Math.round(100 * conta[c].top / n);
  // "garantido" e "sem chance" só quando nem o saldo muda isso, em todas as combinações; sorteio não prova certeza
  const status = c => { const { top, sim, nao } = conta[c], p = top / n;
    if (exato && sim === n) return livres.length ? '✅ garantido' : '✅ classificado';
    if (exato && nao === n) return livres.length ? '❌ sem chance' : '—';
    return !livres.length ? 'decide no saldo' : p === 1 ? 'quase certo' : p === 0 ? 'quase sem chance' : `${pct(c)}%`; };
  const sel = (nome, rot, val, opts) => `<select data-q="${nome}" aria-label="${rot}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const botao = (m, v, t) => `<button class="sim__b ${escolha[m.id] === v ? 'on' : ''}" data-m="${esc(m.id)}" data-v="${v}">${t}</button>`;
  $('#app').innerHTML = `<div class="hero"><div><h1>Simulador: e se…?</h1><div class="muted">${jogosT.some(m => !m.fin) ? 'Marque o resultado dos jogos que faltam' : 'O turno já terminou: troque os resultados dos últimos jogos'} e veja quem ${decide ? 'iria à' : 'ficaria com o'} ${esc(oQue)}.</div></div></div>
    <div class="filters">${sel('t', 'Semestre', season, seasons.slice(0, 6).map(s => [s, s]))}${sel('cat', 'Categoria', cat, B.CATS.map(c => [c, c]))}${sel('c', 'Turno', comp || '', comps.map(c => [c, nomeCurto(c)]))}
      ${sel('desde', 'Mudar jogos desde', desde, datas.map(d => [d, 'Mudar jogos desde ' + fmtDate(d)]))}</div>
    ${!comp ? '<div class="empty">Sem turnos nesta categoria e semestre.</div>' : `
    <div class="grid g2 sec">
      <div class="card"><h2>Jogos para simular <span class="muted small">(${abertos.length})</span></h2>
        ${abertos.length ? abertos.map(m => `<div class="sim__j"><div class="muted small">${fmtDate(m.date)} ${esc(m.time)}${m.fin ? ` · foi ${m.hs} × ${m.as}` : ''}</div>
          <div class="sim__l">${botao(m, 'h', esc(B.curto(cname(m.home))))}${botao(m, 'e', 'Empate')}${botao(m, 'a', esc(B.curto(cname(m.away))))}</div></div>`).join('') : '<div class="muted">Este turno não tem mais jogos. Escolha uma data em "Mudar jogos desde".</div>'}
        ${Object.keys(res).length ? '<button class="btn" id="simLimpa" style="margin-top:10px">Limpar resultados marcados</button>' : ''}
        <p class="muted small">Toque no time que vence ou em Empate; toque de novo para desmarcar. Nos jogos que você não marcar, o app testa ${exato ? 'todos os resultados' : 'resultados sorteados'}.</p></div>
      <div class="card"><h2>Classificação simulada</h2><div class="tbl-wrap"><table><thead><tr><th>#</th><th>Time</th><th class="n">Pts</th><th class="n sim__x">J</th><th class="n sim__x">V</th><th class="n">SG</th><th class="n">${decide ? 'Semi' : 'Top 2'}</th><th class="n">Pode ficar</th></tr></thead><tbody>
        ${atualT.map((o, i) => `<tr class="${i === vagas - 1 ? 'sim__corte' : ''}"><td class="rk">${i + 1}</td><td class="sim__t">${B.badge(o.c)} ${esc(B.curto(cname(o.c)))}${o.bonus ? ' <span class="muted small" title="bônus de turnos anteriores">+' + o.bonus + '</span>' : ''}</td><td class="n"><b>${o.pts}</b></td><td class="n sim__x">${o.j}</td><td class="n sim__x">${o.v}</td><td class="n">${o.sg}</td><td class="n">${status(o.c)}</td><td class="n">${conta[o.c].min === conta[o.c].max ? conta[o.c].min + 'º' : conta[o.c].min + 'º a ' + conta[o.c].max + 'º'}</td></tr>`).join('')}
        </tbody></table></div>
        <p class="muted small">${livres.length ? (exato ? `Testadas todas as ${total.toLocaleString('pt-BR')} combinações dos ${livres.length} jogos sem marcação, cada resultado igualmente provável.` : `${livres.length} jogos sem marcação: ${n.toLocaleString('pt-BR')} sorteios, por isso as chances são aproximadas.`) : 'Todos os resultados estão definidos.'} Desempate: pontos, vitórias, saldo e gols (na simulação as vitórias contam como 1 × 0, então saldo e gols podem mudar o desempate de verdade). ${Object.keys(bonus).length ? 'O +N é o bônus de quem ficou em 1º ou 2º nos turnos anteriores.' : ''} ${decide ? 'Os 4 primeiros vão à semifinal (1º e 2º jogam pelo empate).' : ''}</p></div>
    </div>`}`;
  $('#app').querySelectorAll('[data-q]').forEach(s => s.onchange = () => { const p = new URLSearchParams(q); p.set(s.dataset.q, s.value); if (s.dataset.q !== 'desde') p.delete('desde'); if (s.dataset.q === 't' || s.dataset.q === 'cat') p.delete('c'); location.hash = '#/simulador?' + p; });
  $('#app').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const id = b.dataset.m; escolha[id] = escolha[id] === b.dataset.v ? undefined : b.dataset.v; if (!escolha[id]) delete escolha[id]; PAGES.simulador(q); });
  $('#simLimpa')?.addEventListener('click', () => { for (const k of Object.keys(res)) delete escolha[k]; PAGES.simulador(q); });
};
})();
