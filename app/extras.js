/* Extras: experiência do elenco no jogo, adicionar à agenda, prêmios e seleção do semestre */
(() => {
const B = window.BG;
const { $, esc, pname, cname, fmtDate, dec, plink, matches, seasons, resultFor, PAGES, badge } = B;
const SU = B.D.SU || {};
const POSDET = window.BAGACO_POSDET || {};
const fin = matches.filter(m => m.fin && m.hs != null);
const isFinal = c => /\bfina(l|is)\b/i.test(c || '') && !/semi/i.test(c || '');
const ENDERECOS = { 'Centro da Coroa': 'CDC Centro da Coroa, Rua José Bernardo Pinto, 1324, Vila Guilherme, São Paulo' };
const hoje = B.hoje;

// ---------- 1. Experiência do elenco (títulos e finais que os jogadores já têm) ----------
// cada semestre é um campeonato com times remontados: quem carrega a história são os jogadores
const finaisPorJogador = {};   // p -> [{ season, cat, venceu }]
for (const r of B.champions || []) {
  const m = r.match; if (!m || !isFinal(m.comp)) continue;
  for (const [side, list] of [['h', m.hl], ['a', m.al]]) {
    const clube = side === 'h' ? m.home : m.away;
    for (const [p] of list) (finaisPorJogador[p] ||= []).push({ season: r.season, venceu: r.champ === clube && (r.type === 'final' || r.type === 'final-penaltis') });
  }
}
// elenco = quem jogou pelo clube no semestre, contando cada jogador só no time em que mais jogou (bolsa não entra no outro)
const elenco = (c, season) => { const n = {}; for (const m of fin) if (m.season === season) for (const [cl, l] of [[m.home, m.hl], [m.away, m.al]]) for (const [p] of l) { const o = n[p] ||= {}; o[cl] = (o[cl] || 0) + 1; }
  const atual = season === B.seasons[0] ? B.TIME_ATUAL : null;   // semestre atual: time dos últimos jogos (quem mudou de time conta no novo)
  return Object.entries(n).filter(([p, o]) => (atual ? atual[p] : Object.entries(o).sort((a, b) => b[1] - a[1])[0][0]) === c).map(([p]) => p); };
function experiencia(m) {
  const lado = c => {
    const ps = elenco(c, m.season).map(p => {
      const tl = ((B.titles || {})[p] || []).filter(r => r.season < m.season && r.match).length;   // só títulos com a final publicada, como a contagem de finais
      const fn = (finaisPorJogador[p] || []).filter(f => f.season < m.season).length;
      return { p, tl, fn };
    });
    const tot = ps.reduce((o, x) => (o.tl += x.tl, o.fn += x.fn, o.com += x.fn ? 1 : 0, o), { tl: 0, fn: 0, com: 0 });
    const top = ps.filter(x => x.tl || x.fn).sort((a, b) => b.tl - a.tl || b.fn - a.fn).slice(0, 4);
    return `<div><div class="exp__t">${badge(c)} <b>${esc(B.curto(cname(c)))}</b></div>
      <div class="exp__n"><b>${tot.tl}</b> ${tot.tl === 1 ? 'título' : 'títulos'} · <b>${tot.fn}</b> ${tot.fn === 1 ? 'final' : 'finais'}</div>
      <div class="muted small">${tot.com} de ${ps.length} jogadores já jogaram uma final</div>
      ${top.length ? `<div class="exp__l">${top.map(x => `${plink(x.p)} <span class="muted small">${x.tl ? `🏆 ${x.tl}` : ''}${x.tl && x.fn > x.tl ? ' · ' : ''}${x.fn > x.tl ? `${x.fn} ${x.fn === 1 ? 'final' : 'finais'}` : ''}</span>`).join('<br>')}</div>` : '<div class="muted small">Ninguém do elenco jogou uma final antes.</div>'}</div>`;
  };
  return `<div class="card sec"><h2>Experiência em finais</h2><p class="muted small">Títulos e finais que os jogadores de cada elenco já tinham antes deste semestre (finais com jogo publicado no site, desde 2025).</p>
    <div class="exp">${lado(m.home)}${lado(m.away)}</div></div>`;
}

// ---------- 5. Adicionar à agenda (.ics) ----------
function ics(m) {
  const [h, mi] = (m.time || '10:30').split(':').map(Number), d = m.date.replace(/-/g, '');
  const p2 = n => String(n).padStart(2, '0'), fim = h * 60 + mi + 90;
  const local = ENDERECOS[m.local || 'Centro da Coroa'] || m.local || '';
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bagaco em Numeros//PT', 'BEGIN:VEVENT',
    `UID:${m.id.replace(/[^a-z0-9-]/gi, '')}@bagaco`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;TZID=America/Sao_Paulo:${d}T${p2(h)}${p2(mi)}00`, `DTEND;TZID=America/Sao_Paulo:${d}T${p2(Math.floor(fim / 60))}${p2(fim % 60)}00`,
    `SUMMARY:${cname(m.home)} x ${cname(m.away)} (${m.cat})`, `LOCATION:${local.replace(/,/g, '\\,')}`,
    `DESCRIPTION:${m.comp.replace(/,/g, '\\,')}`, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Jogo da Turma do Bagaço', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return new Blob([txt], { type: 'text/calendar' });
}
const origJogo = PAGES.jogo;
PAGES.jogo = (q, parts) => {
  origJogo(q, parts);
  const m = B.byId[parts[1]]; if (!m) return;
  const score = document.querySelector('#app .score') || document.querySelector('#app .hero') || document.querySelector('#app .card');
  if (!m.fin && m.date >= hoje() && score) {
    score.insertAdjacentHTML('afterend', `<div class="filters sec"><button class="btn" id="btAgenda">📅 Adicionar à agenda</button></div>`);
    $('#btAgenda').onclick = () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(ics(m)); a.download = `${B.curto(cname(m.home))} x ${B.curto(cname(m.away))}.ics`.replace(/[^\w .x-]/g, ''); a.click();
    };
  }
  // experiência em finais: em jogos de mata-mata
  if (/semif|fina[il]|lugar/i.test(m.comp)) {
    const alvo = [...document.querySelectorAll('#app .card h2')].find(h => /Como chegam/.test(h.textContent))?.closest('.card') || document.querySelector('#app .card:last-child');
    (alvo?.closest('.grid') || alvo)?.insertAdjacentHTML('afterend', experiencia(m));   // depois da grade inteira, não dentro de uma coluna
  }
};

// ---------- 3 e 4. Prêmios e seleção do semestre ----------
const z = arr => { const n = arr.length || 1, mu = arr.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(arr.reduce((a, b) => a + (b - mu) ** 2, 0) / n) || 1; return v => (v - mu) / sd; };
const grupoDe = det => /goleiro/i.test(det) ? 'gol' : /zagueiro/i.test(det) ? 'zag' : /lateral/i.test(det) ? 'lat' : /volante|meia/i.test(det) ? 'meio' : /atacante/i.test(det) ? 'ata' : null;
function numeros(season, cat) {
  const ms = fin.filter(m => m.season === season && m.cat === cat);
  const P = {}, T = {}, novo = (p, c) => P[p] ||= { p, c, j: 0, g: 0, gb: 0, pm: 0, dest: 0, pos: {}, gkj: 0, gs: 0, cs: 0 };
  for (const m of ms) for (const [side, list, c] of [['h', m.hl, m.home], ['a', m.al, m.away]]) {
    (T[c] ||= { c, j: 0, y: 0, r: 0, sg: 0 }).j++;
    const gp = side === 'h' ? m.hs : m.as, gc = side === 'h' ? m.as : m.hs; T[c].sg += gp - gc;
    const gks = list.filter(x => x[2] === 'g'), expl = gks.some(x => x[4] != null);
    for (const [p, , pos, , gs] of list) {
      const o = novo(p, c);
      o.j++; o.c = c; o.pm += gp - gc; o.pos[pos] = (o.pos[pos] || 0) + 1;
      if (pos === 'g' && (expl ? gs != null : gks.length === 1)) { const v = expl ? gs : gc; o.gkj++; o.gs += v; if (!v) o.cs++; }
    }
    for (const [k, l, p, tag] of m.ev) if (l === side) {
      if ((k === 'G' || k === 'P') && p && P[p]) { P[p].g++; if (tag === 'bolsa') P[p].gb++; }
      if (k === 'Y') T[c].y++; if (k === 'R' || k === 'Y2') T[c].r++;
    }
  }
  for (const m of ms) { const su = SU[m.id]; if (su && su[2]) novo(su[2], su[1] === 'h' ? m.home : m.away).dest++; }   // também quem faltou na escalação do site
  for (const o of Object.values(P)) {
    o.c = B.timeNoSemestre(o.p, season, cat) || o.c;   // jogo de bolsa não muda o time dele
    const top = Object.entries(o.pos).sort((a, b) => b[1] - a[1])[0]?.[0];
    o.grupo = grupoDe(POSDET[o.p] || '') || { g: 'gol', d: 'zag', m: 'meio', a: 'ata' }[top] || 'meio';
    if (o.grupo !== 'gol' && top === 'g' && o.pos.g > o.j / 2) o.grupo = 'gol';
  }
  return { ms, P: Object.values(P), T: Object.values(T) };
}
function selecao(P, jogosTime, T) {
  const sgT = Object.fromEntries(T.map(t => [t.c, t.sg / t.j]));
  const min = p => p.j >= Math.max(4, Math.ceil(0.5 * (jogosTime[p.c] || 0)));
  const linha = P.filter(p => p.grupo !== 'gol' && min(p));
  const zpm = z(linha.map(p => p.pm / p.j));
  const porG = {}; for (const p of linha) (porG[p.grupo === 'lat' || p.grupo === 'zag' ? 'def' : p.grupo] ||= []).push(p);
  // saldo relativo: quanto o time vai melhor com ele em campo do que a média do próprio time (não premia só quem está no melhor time)
  const zrel = z(linha.map(p => p.pm / p.j - (sgT[p.c] || 0)));
  for (const l of Object.values(porG)) { const zg = z(l.map(p => p.g / p.j)), zd = z(l.map(p => (p.dest + 0.5) / (p.j + 8))); for (const p of l) p.score = 0.3 * zpm(p.pm / p.j) + 0.25 * zrel(p.pm / p.j - (sgT[p.c] || 0)) + 0.3 * zg(p.g / p.j) + 0.15 * zd((p.dest + 0.5) / (p.j + 8)); }
  // escolha geral: do maior para o menor score, cada um entra na vaga da sua posição se houver vaga e o clube ainda tiver menos de 3
  const VAGAS = { zag: 2, lat: 2, meio: 3, ata: 3 }, esc = { zag: [], lat: [], meio: [], ata: [] }, porClube = {}, usados = new Set();
  const ord = linha.slice().sort((a, b) => b.score - a.score);
  const poe = (p, g) => { esc[g].push(p); usados.add(p.p); porClube[p.c] = (porClube[p.c] || 0) + 1; };
  for (const p of ord) { const g = p.grupo; if (esc[g] && esc[g].length < VAGAS[g] && (porClube[p.c] || 0) < 3) poe(p, g); }
  // vagas que sobraram: zagueiro/lateral aceitam quem é da defesa; o resto, qualquer um (ainda respeitando os 3 por clube, se der)
  for (const g of Object.keys(VAGAS)) for (const cap of [3, 99]) while (esc[g].length < VAGAS[g]) {
    const p = ord.find(x => !usados.has(x.p) && (porClube[x.c] || 0) < cap && (g === 'zag' || g === 'lat' ? ['zag', 'lat'].includes(x.grupo) : true)); if (!p) break; poe(p, g);
  }
  const gols = P.filter(p => p.gkj >= 4).sort((a, b) => a.gs / a.gkj - b.gs / b.gkj || b.gkj - a.gkj);
  return { gol: gols.slice(0, 1), def: [esc.lat[0], ...esc.zag, esc.lat[1]].filter(Boolean), meio: esc.meio, ata: esc.ata };
}
const chip = (p, info) => p ? `<a class="sel__p" href="#/jogador/${encodeURIComponent(p.p)}">${badge(p.c)}<b>${esc(B.pcurto(p.p))}</b><small>${info(p)}</small></a>` : '';
PAGES.premios = q => {
  const season = seasons.includes(q.get('t')) ? q.get('t') : seasons.find(s => fin.some(m => m.season === s));   // antes da 1ª rodada, o último com jogos
  const cats = ['Sênior', 'Master', 'Super Master'].filter(c => fin.some(m => m.season === season && m.cat === c));
  const cat = cats.includes(q.get('cat')) ? q.get('cat') : cats[0];
  const { ms, P, T } = numeros(season, cat);
  const jogosTime = Object.fromEntries(T.map(t => [t.c, t.j]));
  const encerrado = season !== seasons[0] || (B.champions || []).some(r => r.season === season && r.cat === cat && r.match && isFinal(r.match.comp));
  const top = (arr, f, info, n = 3) => arr.slice().sort(f).slice(0, n).map((p, i) => `<div class="pm__l">${['🥇', '🥈', '🥉'][i]} ${plink(p.p)} <span class="muted small">${esc(B.curto(cname(p.c)))}</span> <b>${info(p)}</b></div>`).join('') || '<div class="muted small">—</div>';
  const minGk = Math.max(4, Math.ceil(0.4 * Math.max(0, ...T.map(t => t.j))));
  const disc = T.map(t => ({ ...t, pts: (t.y + 3 * t.r) / t.j })).sort((a, b) => a.pts - b.pts);
  const s = selecao(P, jogosTime, T);
  const card = (ic, t, corpo, sub = '') => `<div class="card pm"><h3>${ic} ${t}</h3>${sub ? `<div class="muted small">${sub}</div>` : ''}${corpo}</div>`;
  $('#app').innerHTML = `<div class="muted small"><a href="#/mais">Mais</a> ›</div>
    <div class="hero"><div><h1>🏅 Prêmios do semestre</h1><div class="muted">${esc(B.semLabel(season))} · ${encerrado ? 'campeonato encerrado' : 'parcial, até a última rodada publicada'}</div></div>
      <div class="filters"><select id="prT">${seasons.map(t => `<option value="${esc(t)}" ${t === season ? 'selected' : ''}>${esc(B.semLabel(t))}</option>`).join('')}</select>
      <div class="seg">${cats.map(c => `<button class="${c === cat ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div></div></div>
    <div class="grid g3 sec">
      ${card('⚽', 'Artilheiro', top(P.filter(p => p.g - p.gb), (a, b) => (b.g - b.gb) - (a.g - a.gb) || a.j - b.j, p => `${p.g - p.gb} gols`), 'como na artilharia oficial: gols de bolsa por outro time não contam')}
      ${card('🧤', 'Goleiro menos vazado', top(P.filter(p => p.gkj >= minGk), (a, b) => a.gs / a.gkj - b.gs / b.gkj || b.gkj - a.gkj, p => `${dec(p.gs, p.gkj)} por jogo`), `mínimo de ${minGk} jogos no gol`)}
      ${card('⭐', 'Mais vezes destaque', top(P.filter(p => p.dest), (a, b) => b.dest - a.dest || a.j - b.j, p => `${p.dest}×`), 'nas súmulas lidas')}
      ${card('🏃', 'Mais jogos', top(P.filter(p => p.j), (a, b) => b.j - a.j || b.g - a.g, p => `${p.j} jogos`))}
      ${card('🕊️', 'Time mais disciplinado', disc.slice(0, 3).map((t, i) => `<div class="pm__l">${['🥇', '🥈', '🥉'][i]} ${badge(t.c)} ${esc(B.curto(cname(t.c)))} <b>${t.y} 🟨 ${t.r} 🟥</b></div>`).join(''), 'menos cartões por jogo (vermelho vale 3)')}
      ${card('🛡️', 'Mais jogos sem sofrer gol', top(P.filter(p => p.cs), (a, b) => b.cs - a.cs || a.gs / a.gkj - b.gs / b.gkj, p => `${p.cs} jogos`))}
    </div>
    <div class="card sec"><h2>Seleção do semestre · 4-3-3</h2>
      <div class="sel">
        <div class="sel__r">${s.ata.map(p => chip(p, p => `${p.g} gols · saldo ${p.pm > 0 ? '+' : ''}${p.pm}`)).join('')}</div>
        <div class="sel__r">${s.meio.map(p => chip(p, p => `${p.g} gols · saldo ${p.pm > 0 ? '+' : ''}${p.pm}`)).join('')}</div>
        <div class="sel__r">${s.def.map(p => chip(p, p => `saldo ${p.pm > 0 ? '+' : ''}${p.pm} em ${p.j} jogos`)).join('')}</div>
        <div class="sel__r">${s.gol.map(p => chip(p, p => `${dec(p.gs, p.gkj)} sofridos/jogo`)).join('')}</div>
      </div>
      <p class="muted small">Escolhida pelos números, só com quem jogou pelo menos metade dos jogos do time: saldo de gols do time com ele em campo (também comparado com a média do próprio time), gols por jogo e destaques nas súmulas, comparados com quem joga na mesma linha. No máximo 3 por clube. Goleiro: menos gols sofridos por jogo. Posições pela lista da Diretoria ou pelas escalações.</p></div>`;
  const ir = (t, c) => location.hash = `#/premios?t=${encodeURIComponent(t)}&cat=${encodeURIComponent(c)}`;
  $('#prT').onchange = e => ir(e.target.value, cat);
  document.querySelectorAll('.seg [data-cat]').forEach(b => b.onclick = () => ir(season, b.dataset.cat));
};
// link no Mais
const origMais = PAGES.mais;
PAGES.mais = (...a) => {
  origMais(...a);
  const ref = document.querySelector('#app a.menu__i[href="#/cartoes"]');
  ref?.insertAdjacentHTML('beforebegin', `<a class="menu__i" href="#/premios"><i>🏅</i><span>Prêmios e seleção do semestre<small>Artilheiro, goleiro, destaques e a seleção pelos números</small></span><b>›</b></a>`);
};
})();
