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
  const abas = `<div class="seg" style="margin:8px 0">${[['dest', '⭐ Destaques'], ['arb', '🟨 Árbitros']].map(([k, n]) => `<a class="segl ${aba === k ? 'on' : ''}" href="#/sumulas?${new URLSearchParams({ ...Object.fromEntries(q), aba: k })}">${n}</a>`).join('')}</div>`;
  $('#app').innerHTML = `<div class="hero"><div><div class="muted small"><a href="#/mais">Mais</a> ›</div><h1>📋 Súmulas</h1>${cobertura}</div>${filtersHTML(cat, season)}</div>${abas}<div class="card sec" id="tsu"></div><div id="extra"></div>`;
  bindFilters('#/sumulas');
  if (aba === 'arb') {
    const t = {};
    const um = (n, papel, m) => {
      const k = norm(n); if (!k) return;
      const o = t[k] ||= { nome: nomeArb(n), arb: 0, asst: 0, g: 0, y: 0, r: 0, mand: 0, emp: 0, vis: 0, nomes: {} };
      o.nomes[nomeArb(n)] = (o.nomes[nomeArb(n)] || 0) + 1;
      if (papel === 'asst') { o.asst++; return; }
      o.arb++; o.g += (m.hs || 0) + (m.as || 0);
      for (const [k2] of m.ev) { if (k2 === 'Y' || k2 === 'Y2') o.y++; if (k2 === 'R' || k2 === 'Y2') o.r++; }
      if (m.hs > m.as) o.mand++; else if (m.hs === m.as) o.emp++; else o.vis++;
    };
    for (const m of lidos) { const s = SU[m.id]; if (s[3]) um(s[3], 'arb', m); for (const a of s[4] || []) um(a, 'asst', m); }
    const rows = Object.values(t).map(o => ({ ...o, nome: Object.entries(o.nomes).sort((a, b) => b[1] - a[1])[0][0], tot: o.arb + o.asst, gpj: o.arb ? o.g / o.arb : 0, ypj: o.arb ? o.y / o.arb : 0 }));
    table([
      { k: 'nome', h: 'Árbitro', f: r => `<b>${esc(r.nome)}</b>` },
      { k: 'arb', h: 'Apitou', n: 1 }, { k: 'asst', h: 'Assistente', n: 1 },
      { k: 'gpj', h: 'Gols/jogo', n: 1, f: r => r.arb ? dec(r.g, r.arb) : '–' },
      { k: 'ypj', h: 'Amarelos/jogo', n: 1, f: r => r.arb ? dec(r.y, r.arb) : '–' },
      { k: 'r', h: 'Vermelhos', n: 1 },
      { k: 'mand', h: 'Vit. mandante', n: 1, f: r => r.arb ? pct(r.mand, r.arb) : '–', sv: r => r.arb ? r.mand / r.arb : -1 },
    ], rows, { sortKey: 'arb' })($('#tsu'));
    $('#extra').innerHTML = `<p class="muted small sec">Nomes escritos de jeitos diferentes (com ou sem acento) foram juntados. "Vit. mandante" é o time da esquerda na súmula.</p>`;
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

// ---------- Resumo da rodada para o WhatsApp ----------
const gols = (m, side) => {
  const c = {};
  for (const [k, l, p, x] of m.ev) if ((k === 'G' || k === 'P' || k === 'O') && l === side) { const n = p ? pname(p).replace(/\s+[-–]\s+Goleiro$/i, '') + (k === 'O' ? ' (contra)' : k === 'P' ? ' (pên.)' : '') : 'sem autor'; c[n] = (c[n] || 0) + 1; }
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
      if (!m.fin || m.hs == null) { s += `${m.time} ${cname(m.home)} × ${cname(m.away)}\n`; continue; }
      s += `*${cname(m.home)} ${m.hs} × ${m.as} ${cname(m.away)}*${m.pen ? ` (pên. ${m.pen[0]}×${m.pen[1]})` : ''}\n`;
      const gh = gols(m, 'h'), ga = gols(m, 'a');
      if (gh) s += `  ⚽ ${cname(m.home)}: ${gh}\n`;
      if (ga) s += `  ⚽ ${cname(m.away)}: ${ga}\n`;
      const verm = m.ev.filter(e => e[0] === 'R' || e[0] === 'Y2').map(e => e[2] ? pname(e[2]) : '?');
      if (verm.length) s += `  🟥 ${verm.join(', ')}\n`;
      const su = SU[m.id]; if (su?.[0]) s += `  ⭐ Destaque: ${su[2] ? pname(su[2]) : su[0]}\n`;
    }
    // classificação da fase em andamento e artilharia do semestre
    const sea = l[0].season, comp = l[0].comp;
    const daFase = matches.filter(m => m.season === sea && m.cat === c && m.comp === comp && m.date <= data);
    const st = B.standings ? B.standings(daFase) : [];
    if (st.length && !/semi|final/i.test(comp)) s += `\n📊 _${comp}_\n` + st.map((x, i) => `${i + 1}. ${cname(x.c)} – ${x.pts} pts (${x.j}j, SG ${x.sg > 0 ? '+' : ''}${x.sg})`).join('\n') + '\n';
    const art = {};
    for (const m of matches) if (m.season === sea && m.cat === c && m.fin && m.date <= data) for (const [k, , p] of m.ev) if (p && (k === 'G' || k === 'P')) art[p] = (art[p] || 0) + 1;
    const top = Object.entries(art).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (top.length) s += `🥇 Artilharia: ${top.map(([p, n]) => `${pname(p)} ${n}`).join(' · ')}\n`;
  }
  const prox = matches.filter(m => m.date > data).map(m => m.date).sort()[0];
  if (prox) {
    const pl = matches.filter(m => m.date === prox).sort((a, b) => a.time.localeCompare(b.time));
    s += `\n📅 *Próxima rodada – ${fmtDate(prox)}*\n` + pl.map(m => `${m.time} ${cname(m.home)} × ${cname(m.away)} (${m.cat})`).join('\n') + '\n';
  }
  s += `\nMais números: ${location.origin + location.pathname}`;
  return s;
};
PAGES.resumo = q => {
  const hoje = new Date().toISOString().slice(0, 10);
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
})();
