/* Dados das súmulas (destaque do jogo e arbitragem) e resumo da rodada para o WhatsApp */
(() => {
const B = window.BG;
const { $, esc, pname, cname, fmtDate, pct, dec, plink, matches, byId, seasons, resultFor, table, filtersHTML, bindFilters, filterFn, PAGES } = B;
const SU = B.D.SU || {};
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const nomeArb = s => String(s).trim().replace(/\s+/g, ' ');

// ---------- Destaques e árbitros ----------
PAGES.sumulas = q => {
  const cat = q.get('cat') || '', season = q.get('t') || '', aba = q.get('aba') || 'dest';
  const f = filterFn(cat, season);
  const ms = matches.filter(m => m.fin && f(m));
  const lidos = ms.filter(m => SU[m.id]);
  const datas = lidos.map(m => m.date).sort();
  const cobertura = `<div class="muted small">Súmulas lidas: <b>${lidos.length}</b> de ${ms.length} jogos${datas.length ? ` (de ${fmtDate(datas[0])} a ${fmtDate(datas[datas.length - 1])})` : ''}. Destaque e árbitros vêm das fotos das súmulas, escritas à mão: pode haver erro de leitura.</div>`;
  const abas = `<div class="seg" style="margin:8px 0">${[['dest', '⭐ Destaques'], ['arb', B.apito + ' Árbitros']].map(([k, n]) => `<a class="segl ${aba === k ? 'on' : ''}" href="#/sumulas?${new URLSearchParams({ ...Object.fromEntries(q), aba: k })}">${n}</a>`).join('')}</div>`;
  $('#app').innerHTML = `<div class="hero"><div><div class="muted small"><a href="#/mais">Mais</a> ›</div><h1>📋 Súmulas</h1>${cobertura}</div>${filtersHTML(cat, season)}</div>${abas}<div class="card sec" id="tsu"></div><div id="extra"></div>`;
  bindFilters('#/sumulas');
  if (aba === 'arb' && q.get('a')) return arbitro(q, lidos, q.get('a'));
  if (aba === 'arb') {
    const t = {};
    const um = (n, papel, m) => {
      const k = norm(n); if (!k) return;
      const o = t[k] ||= { k, nome: nomeArb(n), arb: 0, asst: 0, g: 0, y: 0, r: 0, pen: 0, mand: 0, emp: 0, vis: 0, ult: '', nomes: {} };
      if (m.date > o.ult) o.ult = m.date;
      o.nomes[nomeArb(n)] = (o.nomes[nomeArb(n)] || 0) + 1;
      if (papel === 'asst') { o.asst++; return; }
      o.arb++; o.g += (m.hs || 0) + (m.as || 0);
      for (const [k2] of m.ev) { if (k2 === 'Y' || k2 === 'Y2') o.y++; if (k2 === 'R' || k2 === 'Y2') o.r++; if (k2 === 'P') o.pen++; }
      if (m.hs > m.as) o.mand++; else if (m.hs === m.as) o.emp++; else o.vis++;
    };
    for (const m of lidos) { const s = SU[m.id]; if (s[3]) um(s[3], 'arb', m); for (const a of s[4] || []) um(a, 'asst', m); }
    const rows = Object.values(t).map(o => ({ ...o, nome: Object.entries(o.nomes).sort((a, b) => b[1] - a[1])[0][0], tot: o.arb + o.asst, gpj: o.arb ? o.g / o.arb : 0, ypj: o.arb ? o.y / o.arb : 0 }));
    const tot = rows.reduce((a, r) => (a.j += r.arb, a.y += r.y, a.g += r.g, a), { j: 0, y: 0, g: 0 });
    // rigor: pontos de cartão (amarelo 1, vermelho 2) comparados com o esperado nas categorias que ele apitou
    const pc = m => m.ev.reduce((s2, [x]) => s2 + (x === 'Y' ? 1 : x === 'R' ? 2 : x === 'Y2' ? 3 : 0), 0);
    const catM = {}; for (const m of lidos) { const o = catM[m.cat] ||= { j: 0, p: 0 }; o.j++; o.p += pc(m); }
    const esp = {}, real = {};
    for (const m of lidos) { const k2 = norm(SU[m.id][3]); if (!k2) continue; esp[k2] = (esp[k2] || 0) + catM[m.cat].p / catM[m.cat].j; real[k2] = (real[k2] || 0) + pc(m); }
    for (const r of rows) r.rigor = r.arb >= 5 && esp[r.k] ? real[r.k] / esp[r.k] : null;
    table([
      { k: 'nome', h: 'Árbitro', f: r => `<a href="#/sumulas?${new URLSearchParams({ ...Object.fromEntries(q), aba: 'arb', a: r.k })}"><b>${esc(r.nome)}</b></a>` },
      { k: 'arb', h: 'Apitou', n: 1 }, { k: 'asst', h: 'Assistente', n: 1 },
      { k: 'gpj', h: 'Gols/jogo', n: 1, f: r => r.arb ? dec(r.g, r.arb) : '–' },
      { k: 'y', h: 'Amarelos', n: 1 },
      { k: 'ypj', h: 'Amarelos/jogo', n: 1, f: r => r.arb ? dec(r.y, r.arb) : '–' },
      { k: 'r', h: 'Vermelhos', n: 1 },
      { k: 'rigor', h: 'Rigor', t: 'Rigor (cartões x esperado)', n: 1, f: r => r.rigor == null ? '<span class="muted">–</span>' : `<span class="${r.rigor > 1.15 ? 'neg' : r.rigor < .85 ? 'pos' : ''}" title="${Math.round(100 * r.rigor)}% do esperado">${r.rigor > 1.15 ? 'rigoroso' : r.rigor < .85 ? 'deixa jogar' : 'na média'} <span class="muted small">${r.rigor >= 1 ? '+' : ''}${Math.round(100 * (r.rigor - 1))}%</span></span>`, sv: r => r.rigor ?? -1 },
      { k: 'ult', h: 'Última vez', f: r => r.ult ? fmtDate(r.ult) : '–' },
    ], rows, { sortKey: 'arb' })($('#tsu'));
    $('#extra').innerHTML = `<p class="muted small sec">Toque no nome para ver tudo do árbitro. Média geral: ${dec(tot.y, tot.j)} amarelos e ${dec(tot.g, tot.j)} gols por jogo. "Rigor" soma os cartões que ele deu (amarelo vale 1, vermelho 2) e compara com o que se esperaria nas categorias que ele apitou, porque a Sênior tem mais cartões que a Master. Acima de +15% é rigoroso; abaixo de −15%, deixa jogar. Só com 5+ jogos. Nomes escritos de jeitos diferentes (com ou sem acento) foram juntados.</p>`;
    return;
  }
  const t = {}; let semId = 0;
  for (const m of lidos) {
    const [nome, lado, p] = SU[m.id]; if (!nome) continue;
    if (!p) { semId++; continue; }
    const o = t[p] ||= { p, d: 0, v: 0, e: 0, dd: 0, cats: {} };
    o.d++; o.cats[m.cat] = 1;
    const r = resultFor(m, lado); o[r === 'V' ? 'v' : r === 'E' ? 'e' : 'dd']++;
  }
  // jogos do atleta entre as súmulas lidas, para a taxa
  for (const m of lidos) for (const [side, l] of [['h', m.hl], ['a', m.al]]) for (const [p] of l) if (t[p]) t[p].j = (t[p].j || 0) + 1;
  const rows = Object.values(t).map(o => ({ ...o, j: Math.max(o.j || 0, o.d), taxa: o.d / Math.max(o.j || 0, o.d) }));
  table([
    { k: 'p', h: 'Jogador', f: r => plink(r.p), sv: r => pname(r.p) },
    { k: 'd', h: 'Destaques', n: 1 },
    { k: 'j', h: 'Jogos', n: 1 },
    { k: 'taxa', h: '% dos jogos', n: 1, f: r => pct(r.d, r.j) },
    { k: 'v', h: 'Em vitória', n: 1 }, { k: 'e', h: 'Empate', n: 1 }, { k: 'dd', h: 'Derrota', n: 1 },
  ], rows, { sortKey: 'd' })($('#tsu'));
  $('#extra').innerHTML = `<p class="muted small sec">"Jogos" conta só os jogos com súmula lida.${semId ? ` ${semId} destaque(s) com nome que não deu para ligar a um jogador ficaram de fora.` : ''} Destaque "em derrota" é quando o time dele perdeu e mesmo assim ele foi escolhido.</p>`;
};

function arbitro(q, lidos, k) {
  const ap = lidos.filter(m => norm(SU[m.id][3]) === k), as = lidos.filter(m => (SU[m.id][4] || []).some(a => norm(a) === k));
  const nome = (ap[0] && nomeArb(SU[ap[0].id][3])) || (as[0] && nomeArb((SU[as[0].id][4] || []).find(a => norm(a) === k))) || k;
  const conta = (ms, f) => ms.reduce((s, m) => s + m.ev.filter(e => f(e[0])).length, 0);
  const media = (ms, f) => ms.length ? conta(ms, f) / ms.length : 0;
  const isY = x => x === 'Y' || x === 'Y2', isR = x => x === 'R' || x === 'Y2', golsDe = ms => ms.reduce((s, m) => s + (m.hs || 0) + (m.as || 0), 0);   // pelo placar: há gols sem autor
  const back = '#/sumulas?' + new URLSearchParams({ ...Object.fromEntries(q), a: '' }).toString().replace(/&?a=$/, '');
  const porCat = {}; for (const m of ap) (porCat[m.cat] ||= []).push(m);
  const linhaCat = Object.entries(porCat).map(([c, ms]) => {
    const todos = lidos.filter(m => m.cat === c);
    return `<tr><td>${esc(c)}</td><td class="n">${ms.length}</td><td class="n">${conta(ms, isY)}</td><td class="n">${dec(conta(ms, isY), ms.length)} <span class="muted small">(${dec(conta(todos, isY), todos.length)})</span></td><td class="n">${dec(golsDe(ms), ms.length)} <span class="muted small">(${dec(golsDe(todos), todos.length)})</span></td><td class="n">${conta(ms, isR)}</td></tr>`;
  }).join('');
  // times com ele apitando
  const t = {};
  for (const m of ap) for (const [side, c] of [['h', m.home], ['a', m.away]]) { const o = t[c] ||= { c, j: 0, v: 0, e: 0, d: 0, y: 0 }; o.j++; const r = resultFor(m, side); o[r === 'V' ? 'v' : r === 'E' ? 'e' : 'd']++; o.y += m.ev.filter(e => isY(e[0]) && e[1] === side).length; }
  const times0 = Object.values(t).filter(o => o.j >= 3).sort((a, b) => (b.v * 3 + b.e) / b.j - (a.v * 3 + a.e) / a.j || b.j - a.j);
  const times = times0.length > 8 ? [...times0.slice(0, 4), null, ...times0.slice(-4)] : times0;
  // parceiros de arbitragem
  const par = {};
  for (const m of [...ap, ...as]) { const s = SU[m.id]; for (const x of [s[3], ...(s[4] || [])]) if (x && norm(x) !== k) { const kk = norm(x); (par[kk] ||= { n: nomeArb(x), j: 0 }).j++; } }
  const parL = Object.values(par).sort((a, b) => b.j - a.j).slice(0, 6);
  const quemLevou = {}; for (const m of ap) for (const e of m.ev) if (isY(e[0]) && e[2]) quemLevou[e[2]] = (quemLevou[e[2]] || 0) + 1;
  const freg = Object.entries(quemLevou).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const datas = [...ap, ...as].map(m => m.date).sort();
  $('#app').innerHTML = `<div class="hero"><div><div class="muted small"><a href="${back}">Árbitros</a> ›</div><h1>${B.apito} ${esc(nome)}</h1><div class="muted">${datas.length ? `Nas súmulas lidas, de ${fmtDate(datas[0])} a ${fmtDate(datas[datas.length - 1])}` : ''}</div></div></div>
    <div class="kpis sec"><div class="kpi"><div class="num">${ap.length}</div><div class="lbl">Jogos apitados</div></div><div class="kpi"><div class="num">${as.length}</div><div class="lbl">Como assistente</div></div>
      <div class="kpi"><div class="num">${conta(ap, isY)}</div><div class="lbl">Amarelos</div></div><div class="kpi"><div class="num">${dec(conta(ap, isY), ap.length || 1)}</div><div class="lbl">Amarelos/jogo (média ${dec(conta(lidos, isY), lidos.length || 1)})</div></div>
      <div class="kpi"><div class="num">${conta(ap, isR)}</div><div class="lbl">Vermelhos</div></div>      <div class="kpi"><div class="num">${pct(ap.filter(m => m.hs === m.as).length, ap.length || 1)}</div><div class="lbl">Empates</div></div></div>
    ${linhaCat ? `<div class="card sec"><h2>Por categoria</h2><div class="tbl-wrap"><table><thead><tr><th>Categoria</th><th class="n">Jogos</th><th class="n">Amarelos</th><th class="n">Amarelos/jogo</th><th class="n">Gols/jogo</th><th class="n">Vermelhos</th></tr></thead><tbody>${linhaCat}</tbody></table></div><div class="muted small">Entre parênteses, a média de todos os árbitros na categoria.</div></div>` : ''}
    <div class="grid g2 sec">
      ${times.length ? `<div class="card"><h2>Times com ele apitando</h2><div class="tbl-wrap"><table><thead><tr><th>Time</th><th class="n">J</th><th class="n">V-E-D</th><th class="n">Aprov.</th><th class="n">🟨</th></tr></thead><tbody>${times.map(o => !o ? '<tr><td colspan="5" class="muted small">…</td></tr>' : `<tr><td>${B.badge(o.c)} ${esc(cname(o.c))}</td><td class="n">${o.j}</td><td class="n">${o.v}-${o.e}-${o.d}</td><td class="n">${pct(3 * o.v + o.e, 3 * o.j)}</td><td class="n">${o.y}</td></tr>`).join('')}</tbody></table></div><div class="muted small">Os 4 melhores e os 4 piores aproveitamentos, entre times com 3 jogos ou mais. Amostra pequena: é curiosidade, não prova de nada.</div></div>` : ''}
      <div class="card"><h2>Trio de arbitragem</h2>${parL.map(x => `<div class="tl"><span>${esc(x.n)}</span><b>${x.j} jogo(s)</b></div>`).join('') || '<div class="muted">—</div>'}
        ${freg.length ? `<h2 style="margin-top:14px">Quem mais levou amarelo dele</h2>${freg.map(([p, n]) => `<div class="tl"><span>${plink(p)}</span><b>${n}</b></div>`).join('')}` : ''}</div></div>
    <div class="card sec"><h2>Jogos que apitou</h2>${ap.sort((a, b) => b.date.localeCompare(a.date)).map(m => B.matchRow(m)).join('') || '<div class="muted">Só aparece como assistente.</div>'}</div>`;
}

// ---------- Resumo da rodada para o WhatsApp ----------
const gols = (m, side) => {
  const c = {};
  for (const [k, l, p, , res] of m.ev) if ((k === 'G' || k === 'P' || k === 'O') && l === side) { const n = res ? 'Atleta reservado' : p ? B.pcurto(p) + (k === 'O' ? ' (contra)' : k === 'P' ? ' (pên.)' : '') : 'sem autor'; c[n] = (c[n] || 0) + 1; }
  return Object.entries(c).map(([n, q]) => n + (q > 1 ? ` ${q}x` : '')).join(', ');
};
const textoRodada = data => {
  const ms = matches.filter(m => m.date === data).sort((a, b) => a.time.localeCompare(b.time));
  if (!ms.length) return '';
  const d = new Date(data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  let s = `⚽ *Turma do Bagaço – rodada de ${d}*\n`;
  for (const c of B.CATS) {
    const l = ms.filter(m => m.cat === c); if (!l.length) continue;
    s += `\n*${c}*\n`;
    for (const m of l) {
      const fase = /semif/i.test(m.comp) ? 'Semifinal' : /3º\s*(lugar|coloc)/i.test(m.comp) ? '3º lugar' : /\bfina(l|is)\b/i.test(m.comp) ? 'Final' : '';
      if (!m.fin || m.hs == null) { s += `${fase ? fase + ': ' : ''}${m.time} ${cname(m.home)} × ${cname(m.away)}${m.date < B.hoje() ? ' (resultado ainda não publicado no site)' : ''}\n`; continue; }
      s += `${fase ? fase + ': ' : ''}*${cname(m.home)} ${m.hs} × ${m.as} ${cname(m.away)}*${m.pen ? ` (pên. ${m.pen[0]}×${m.pen[1]})` : ''}\n`;
      if (fase === 'Semifinal' && m.hs === m.as) {   // empate: quem passou aparece no jogo da final
        const f = matches.find(x => x.season === m.season && x.cat === c && x.date > m.date && /\bfina(l|is)\b/i.test(x.comp) && !/semi/i.test(x.comp) && [x.home, x.away].some(t => t === m.home || t === m.away));
        if (f) s += `  ➡️ ${cname([f.home, f.away].find(t => t === m.home || t === m.away))} foi para a final\n`;
      }
      const gh = gols(m, 'h'), ga = gols(m, 'a');
      if (gh) s += `  ⚽ ${cname(m.home)}: ${gh}\n`;
      if (ga) s += `  ⚽ ${cname(m.away)}: ${ga}\n`;
      const verm = m.ev.filter(e => e[0] === 'R' || e[0] === 'Y2').map(e => e[2] ? B.pcurto(e[2]) : e[4] ? 'Atleta reservado' : '?');
      if (verm.length) s += `  🟥 ${verm.join(', ')}\n`;
      const su = SU[m.id]; if (su?.[0]) s += `  ⭐ Destaque: ${su[2] ? B.pcurto(su[2]) : su[0]}\n`;
    }
    // classificação da fase em andamento e artilharia do semestre
    const sea = l[0].season, comp = l[0].comp;
    const daFase = matches.filter(m => m.season === sea && m.cat === c && m.comp === comp && m.date <= data);
    // com o bônus de turno, como na página Tabelas
    const st = B.tabelaTurno(daFase, B.bonusTurno(sea, c, comp)), bon = st.filter(x => x.bonus);
    if (st.length && !/semi|fina[il]|lugar|coloc/i.test(comp)) s += `\n📊 _Classificação${/\dº\s*turno/i.test(comp) ? ` do ${comp.match(/\dº\s*turno/i)[0].toLowerCase()}` : ''}_\n` + st.map((x, i) => `${i + 1}. ${cname(x.c)} – ${x.pts} ${x.pts === 1 ? 'pt' : 'pts'} (${x.j}j, SG ${x.sg > 0 ? '+' : ''}${x.sg})`).join('\n') + '\n'
      + (bon.length ? `_Já com o bônus por 1º ou 2º lugar nos turnos anteriores: ${bon.map(x => `${B.curto(cname(x.c))} +${x.bonus}`).join(', ')}_\n` : '');
    const camp = (B.champions || []).find(r => r.season === sea && r.cat === c && r.champ && r.match?.date === data);
    if (camp) s += `\n🏆 *${cname(camp.champ)} campeão da ${c}!*\n`;
    const art = {};
    for (const m of matches) if (m.season === sea && m.cat === c && m.fin && m.date <= data) for (const [k, , p, b] of m.ev) if (p && b !== 'bolsa' && (k === 'G' || k === 'P')) art[p] = (art[p] || 0) + 1;
    const top = Object.entries(art).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (top.length) s += `🥇 Artilharia: ${top.map(([p, n]) => `${B.pcurto(p)} ${n}`).join(' · ')}\n`;
  }
  const prox = matches.filter(m => m.date > data).map(m => m.date).sort()[0];
  if (prox) {
    const pl = matches.filter(m => m.date === prox).sort((a, b) => a.time.localeCompare(b.time));
    s += `\n📅 *Próxima rodada – ${fmtDate(prox)}*\n` + pl.map(m => `${m.time} ${cname(m.home)} × ${cname(m.away)} (${m.cat})${(B.D.ESC || {})[m.id] ? `\n   🟨 ${B.D.ESC[m.id][0]} · ${B.D.ESC[m.id].slice(1).join(', ')}` : ''}`).join('\n') + '\n';
  }
  s += '\nNúmeros não oficiais, tirados do site da Turma do Bagaço.';   // sem o link do app até a Diretoria aprovar
  return s;
};
PAGES.resumo = q => {
  const datas = [...new Set(matches.filter(m => m.fin).map(m => m.date))].sort().reverse().slice(0, 30);
  const data = q.get('d') || datas[0];
  const txt = textoRodada(data);
  $('#app').innerHTML = `<div class="hero"><div><div class="muted small"><a href="#/mais">Mais</a> ›</div><h1>📤 Resumo da rodada</h1><div class="muted">Texto pronto para colar no grupo do WhatsApp: resultados, gols, destaque, classificação, artilharia e a próxima rodada.</div></div>
    <div class="filters"><select id="rdata">${datas.map(d => `<option value="${d}" ${d === data ? 'selected' : ''}>${fmtDate(d)}</option>`).join('')}</select></div></div>
    <div class="card sec"><div class="filters" style="margin-bottom:8px"><button class="btn on" id="rcop">📤 Enviar / copiar</button></div><pre class="resumo">${esc(txt)}</pre></div>`;
  $('#rdata').onchange = e => location.hash = '#/resumo?d=' + e.target.value;
  $('#rcop').onclick = async () => {
    const bt = $('#rcop');
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(txt); bt.textContent = '✅ Copiado'; setTimeout(() => bt.textContent = '📤 Enviar / copiar', 2000); } catch { prompt('Copie o texto:', txt); }
  };
};
B.textoRodada = textoRodada;

// ---------- Conferir: o que ficou em dúvida nas súmulas e nos dados, para a Diretoria resolver ----------
// Dúvidas escritas à mão (nomes que só quem conhece a turma resolve). Ao resolver, apagar daqui.
const DUVIDAS = [
  // juntados automaticamente (grafias da mesma pessoa): Izabel/Isabel → Isabela, Marco Camargo → Camargo (D.ARB_MESMO em manual.js)
  ['arb', 'Maurinho', 'Assistente nas súmulas. É o Mauricinho ou o Mauro? Hoje conta separado dos dois.'],
  ['arb', 'Zé × Zé Lúcio', 'Zé aparece uma vez (08/08/2026). É o Zé Lúcio?'],
  ['arb', 'Alê × Alexandre', 'Alê aparece uma vez (22/08/2026). É o Alexandre?'],
  ['arb', 'Gabriel Ramos × Gabriel', 'Gabriel Ramos aparece uma vez (22/03/2025). É o mesmo Gabriel?'],
  ['arb', 'Felipe × Felipe Reis', 'Mesma pessoa?'],
  ['arb', 'Marcelo × Marcelo Augusto', 'Mesma pessoa?'],
  ['arb', 'Rodrigo × Rodrigão', 'Árbitros contados separados. São a mesma pessoa?'],
  ['jog', 'Bolinha - Goleiro × Bolinha - Marcello Morelli', 'Cadastros diferentes no site. São a mesma pessoa (uma vez no gol, outra na linha)?'],
  ['jog', 'Nene × Neneu', 'Nomes parecidos no site. Mesma pessoa?'],
  ['jog', 'Ricardinho - Lateral × Ricardinho - R7', 'Mesma pessoa ou dois atletas?'],
  ['jog', 'Du Hiroyuki', 'Aparece nos dois times em Celta × Barcelona (Sênior, 15/03/2025). Em qual time jogou?'],
  ['jog', 'Thadeo - Goleiro', 'Cadastro de goleiro sem data de nascimento no site.'],
];
PAGES.conferir = () => {
  const norm2 = x => norm(x);
  const fin = matches.filter(m => m.fin);
  const mlink = m => `<a href="#/jogo/${encodeURIComponent(m.id)}">${esc(fmtDate(m.date))} · ${esc(B.cname(m.home))} ${m.hs} × ${m.as} ${esc(B.cname(m.away))}</a> <span class="muted small">${esc(m.cat)}</span>`;
  // árbitros e assistentes que só aparecem uma vez: pode ser erro de leitura ou apelido diferente
  const arbs = {};
  for (const m of fin) { const su = SU[m.id]; if (!su) continue; for (const n of [su[3], ...(su[4] || [])]) if (/[a-z]/.test(norm2(n))) (arbs[norm2(n)] ||= { n: nomeArb(n), ms: [] }).ms.push(m); }
  const raros = Object.values(arbs).filter(a => a.ms.length === 1);
  // destaque da súmula sem jogador identificado, ou que não está na escalação do jogo
  const dSem = [], dFora = [];
  for (const m of fin) { const su = SU[m.id]; if (!su || !su[0]) continue;
    if (!su[2]) dSem.push([m, su[0]]);
    else if (m.hl.length + m.al.length && ![...m.hl, ...m.al].some(x => x[0] === su[2])) dFora.push([m, su[2]]); }
  // jogos com foto de súmula (desde fev/2024) ainda não lidos
  const semLeitura = fin.filter(m => m.date >= '2024-02-01' && !SU[m.id]).sort((a, b) => b.date.localeCompare(a.date));
  // temporada atual: gols sem autor e times sem goleiro na escalação
  const atual = seasons[0], doSem = fin.filter(m => m.season === atual);
  const semAutor = doSem.filter(m => { const g = s => m.ev.filter(e => (e[0] === 'G' || e[0] === 'P' || e[0] === 'O') && e[1] === s && (e[2] || e[4])).length; return g('h') < m.hs || g('a') < m.as; });
  const semGol = []; for (const m of doSem) if (!B.D.PARCIAL?.[m.id]) for (const [s, l] of [['h', m.todos?.[0] || m.hl], ['a', m.todos?.[1] || m.al]]) if (l.length && !l.some(x => x[2] === 'g')) semGol.push([m, s === 'h' ? m.home : m.away]);
  // em qualquer semestre: mais gols lançados do que o placar (erro no site)
  const aMais = fin.filter(m => { const g = s => m.ev.filter(e => (e[0] === 'G' || e[0] === 'P' || e[0] === 'O') && e[1] === s).length; return g('h') > m.hs || g('a') > m.as; });
  const bloco = (t, sub, itens) => `<div class="card sec"><h2>${t} <span class="muted">(${itens.length})</span></h2>${sub ? `<p class="muted small">${sub}</p>` : ''}${itens.length ? `<ul class="conf">${itens.join('')}</ul>` : '<p class="muted small">Nada para conferir. ✅</p>'}</div>`;
  const total = DUVIDAS.length + raros.length + dSem.length + dFora.length + semAutor.length + semGol.length + aMais.length;
  $('#app').innerHTML = `<div class="muted small"><a href="#/mais">Mais</a> ›</div><div class="hero"><div><h1>🔎 Conferir</h1>
    <div class="muted">${total} pontos em dúvida nas súmulas e nos dados do site. Quem souber a resposta avisa, e a correção entra no app depois de conferida.</div></div></div>
    <p><a class="btn on" href="#/erro?de=conferir">Sei uma resposta</a></p>
    ${bloco('Nomes em dúvida', 'Casos que só quem conhece a turma resolve.', DUVIDAS.map(([t, n, q]) => `<li><b>${esc(n)}</b> <span class="pill">${t === 'arb' ? 'arbitragem' : 'atleta'}</span><br><span class="small">${esc(q)}</span></li>`))}
    ${bloco('Árbitros que só aparecem uma vez', 'Pode ser nome lido errado na foto ou apelido diferente de alguém que já apita.', raros.map(a => `<li><b>${esc(a.n)}</b><br>${mlink(a.ms[0])}</li>`))}
    ${bloco('Destaque fora da escalação', 'O destaque escrito na súmula não aparece na escalação publicada no site.', dFora.map(([m, p]) => `<li>${plink(p)}<br>${mlink(m)}</li>`))}
    ${bloco('Destaque sem atleta identificado', 'O nome escrito na súmula não bateu com ninguém do time.', dSem.map(([m, n]) => `<li><b>${esc(n)}</b><br>${mlink(m)}</li>`))}
    ${bloco('Mais gols lançados do que o placar', 'O site registrou mais gols do que o placar do jogo. Um dos dois está errado.', aMais.map(m => `<li>${mlink(m)}</li>`))}
    ${bloco(`Gols sem autor (${esc(atual)})`, 'O placar tem mais gols do que os autores publicados no site.', semAutor.map(m => `<li>${mlink(m)}</li>`))}
    ${bloco(`Time sem goleiro na escalação (${esc(atual)})`, 'Sem goleiro listado, os gols sofridos desse jogo não entram para ninguém.', semGol.map(([m, c]) => `<li><b>${esc(B.cname(c))}</b><br>${mlink(m)}</li>`))}
    <p class="muted small sec">${semLeitura.length ? `Súmulas em foto ainda não lidas: ${semLeitura.length} (a mais recente de ${fmtDate(semLeitura[0].date)}).` : 'Todas as súmulas em foto do site (desde fev/2024) estão lidas.'}</p>`;
};
})();
