/* Vestiário do Thadeo: análise das finais para os times dele.
   Página pessoal e escondida: não tem link em nenhum menu, só abre por #/vestiario.
   Para tirar do app de vez: apagar este arquivo e a linha <script src="vestiario.js"> do index.html. */
(() => {
const B = window.BG;
const { $, esc, cname, fmtDate, dec, pct, plink, matches, PAGES, badge, resultFor } = B;
const SU = B.D.SU || {};
const POSDET = window.BAGACO_POSDET || {};
const SEM = '2026-2º sem';
// Link no menu Mais. Antes de apresentar para a Diretoria: trocar para false (a página continua abrindo por #/vestiario).
const MOSTRAR_NO_MENU = true;
const FINAIS = [
  { id: 'senior', titulo: 'Final Sênior', meu: 'thadeo', papel: 'lateral', nosso: 'manchester-city-senior', adv: 'manchester-united-senior' },
  { id: 'master', titulo: 'Final Master', meu: 'tadeo-goleiro', papel: 'goleiro', nosso: 'tottenham-master', adv: 'arsenal-master' },
];
const nm = c => B.curto(cname(c));
const pn = p => B.pcurto(p);
const fin = matches.filter(m => m.fin && m.hs != null);
const doTime = (c, se = SEM) => fin.filter(m => m.season === se && (m.home === c || m.away === c)).sort((a, b) => a.date.localeCompare(b.date));
const lado = (m, c) => m.home === c ? 'h' : 'a';
const gp = (m, c) => lado(m, c) === 'h' ? m.hs : m.as, gc = (m, c) => lado(m, c) === 'h' ? m.as : m.hs;
const lista = (m, c) => lado(m, c) === 'h' ? m.hl : m.al;

// números de um time no semestre: jogadores, gols, presença, saldo com e sem cada um
function raioX(c) {
  const ms = doTime(c), P = {};
  let v = 0, e = 0, d = 0, gpT = 0, gcT = 0, semMarcar = 0, semSofrer = 0;
  for (const m of ms) {
    const a = gp(m, c), b = gc(m, c); gpT += a; gcT += b; a > b ? v++ : a === b ? e++ : d++; if (!a) semMarcar++; if (!b) semSofrer++;
    const sd = lado(m, c), l = lista(m, c), gks = l.filter(x => x[2] === 'g');
    for (const [p, , pos] of l) { const o = P[p] ||= { p, j: 0, g: 0, pen: 0, y: 0, r: 0, pm: 0, pos: {}, ms: new Set(), dest: 0, gkj: 0, gs: 0 }; o.j++; o.pm += a - b; o.pos[pos] = (o.pos[pos] || 0) + 1; o.ms.add(m.id); if (pos === 'g' && gks.length === 1) { o.gkj++; o.gs += b; } }
    for (const [k, s, p] of m.ev) if (s === sd && p && P[p]) { if (k === 'G' || k === 'P') P[p].g++; if (k === 'P') P[p].pen++; if (k === 'Y') P[p].y++; if (k === 'R' || k === 'Y2') P[p].r++; }
    const su = SU[m.id]; if (su && su[1] === sd && su[2] && P[su[2]]) P[su[2]].dest++;
  }
  const j = ms.length, sg = gpT - gcT;
  for (const o of Object.values(P)) {
    const top = Object.entries(o.pos).sort((x, y) => y[1] - x[1])[0]?.[0];
    o.det = POSDET[o.p] || { g: 'Goleiro', d: 'Defensor', m: 'Meio-campo', a: 'Atacante' }[top] || '';
    // saldo do time com e sem ele (por jogo)
    const sem = ms.filter(m => !o.ms.has(m.id)), sgSem = sem.reduce((t, m) => t + gp(m, c) - gc(m, c), 0);
    o.com = o.pm / o.j; o.sem = sem.length ? sgSem / sem.length : null; o.nSem = sem.length;
    o.vCom = ms.filter(m => o.ms.has(m.id) && gp(m, c) > gc(m, c)).length; o.vSem = sem.filter(m => gp(m, c) > gc(m, c)).length;
  }
  const gols = Object.values(P).reduce((t, o) => t + o.g, 0);
  return { c, ms, j, v, e, d, gp: gpT, gc: gcT, sg, semMarcar, semSofrer, P: Object.values(P), gols, ult: ms.slice(-5) };
}
// pênaltis convertidos em toda a história (jogo normal) por quem está no elenco
const penHist = ps => { const c = {}; for (const m of fin) for (const [k, , p] of m.ev) if (k === 'P' && ps.has(p)) c[p] = (c[p] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]); };

function dicas(f, N, A, h2h) {
  const out = [], an = nm(A.c), nn = nm(N.c);
  const art = A.P.filter(p => p.g).sort((a, b) => b.g - a.g);
  if (art[0] && A.gols) {
    const sh = art[0].g / A.gp;
    out.push(['🎯', `<b>${esc(pn(art[0].p))}</b> fez ${art[0].g} dos ${A.gp} gols do ${esc(an)} (${pct(art[0].g, A.gp)}).${sh >= 0.3 ? ' É o homem a parar: marcação de perto e sem espaço para finalizar.' : ' Os gols estão espalhados: atenção à marcação de todo o time, não só de um jogador.'}`]);
    const k = art[0]; if (k.nSem >= 2) out.push(['📉', `Sem o ${esc(pn(k.p))} em campo, o ${esc(an)} teve saldo de ${dec(k.sem * k.nSem, k.nSem)} por jogo (${k.nSem} jogos); com ele, ${dec(k.pm, k.j)}. ${k.com > (k.sem ?? 0) ? 'Ele faz diferença para eles.' : 'O time deles não depende tanto dele.'}`]);
  }
  const chave = A.P.filter(p => p.j >= 5 && p.nSem >= 2).sort((a, b) => (b.com - (b.sem ?? 0)) - (a.com - (a.sem ?? 0)))[0];
  if (chave && (!art[0] || chave.p !== art[0].p)) out.push(['🧩', `O jogador que mais muda o ${esc(an)}: <b>${esc(pn(chave.p))}</b> (${esc(chave.det)}). Com ele, saldo de ${dec(chave.pm, chave.j)} por jogo; sem ele, ${dec((chave.sem ?? 0) * chave.nSem, chave.nSem)}.`]);
  const gpa = A.gp / A.j, gca = A.gc / A.j;
  out.push(['📊', `O ${esc(an)} marca ${dec(A.gp, A.j)} e sofre ${dec(A.gc, A.j)} gols por jogo. ${gca >= 1.6 ? 'Defesa vazada: vale arriscar e chutar mais.' : gca <= 1.1 ? 'Defesa firme: jogo de paciência, a chance vai ser pouca e tem que ser aproveitada.' : 'Defesa na média.'} ${gpa >= 2 ? 'Ataque forte: o primeiro cuidado é não dar espaço.' : gpa <= 1.3 ? 'Ataque fraco: se vocês não errarem atrás, eles têm dificuldade de marcar.' : ''}`]);
  if (A.semMarcar) out.push(['🔒', `O ${esc(an)} passou em branco em ${A.semMarcar} de ${A.j} jogos no semestre.`]);
  if (h2h.length) {
    const v = h2h.filter(m => gp(m, N.c) > gc(m, N.c)).length, d = h2h.filter(m => gp(m, N.c) < gc(m, N.c)).length;
    out.push(['⚔️', `Contra eles neste semestre: ${v} vitória${v === 1 ? '' : 's'}, ${h2h.length - v - d} empate${h2h.length - v - d === 1 ? '' : 's'} e ${d} derrota${d === 1 ? '' : 's'}; gols ${h2h.reduce((t, m) => t + gp(m, N.c), 0)} × ${h2h.reduce((t, m) => t + gc(m, N.c), 0)}.`]);
    const algoz = {}; for (const m of h2h) for (const [k, s, p] of m.ev) if ((k === 'G' || k === 'P') && s === lado(m, A.c) && p) algoz[p] = (algoz[p] || 0) + 1;
    const al = Object.entries(algoz).sort((a, b) => b[1] - a[1]); if (al.length) out.push(['😤', `Quem já marcou em vocês neste semestre: ${al.map(([p, n]) => `<b>${esc(pn(p))}</b> ${n}`).join(', ')}.`]);
  }
  const forma = A.ult.map(m => resultFor(m, lado(m, A.c))).join('');
  out.push(['📈', `Últimos ${A.ult.length} jogos do ${esc(an)}: ${forma.split('').join(' ')}. Vocês: ${N.ult.map(m => resultFor(m, lado(m, N.c))).join(' ')}.`]);
  const nervosos = A.P.filter(p => p.y + 2 * p.r >= 2).sort((a, b) => (b.y + 2 * b.r) - (a.y + 2 * a.r)).slice(0, 4);
  if (nervosos.length) out.push(['🟨', `Mais cartões no ${esc(an)}: ${nervosos.map(p => `${esc(pn(p.p))} (${p.y}🟨${p.r ? ' ' + p.r + '🟥' : ''})`).join(', ')}. Jogo pegado tende a irritar esses.`]);
  // dicas do papel do Thadeo
  const eu = N.P.find(p => p.p === f.meu);
  if (f.papel === 'lateral') {
    const ata = A.P.filter(p => /atacante|meia|ponta/i.test(p.det) && p.j >= 4).sort((a, b) => b.g - a.g).slice(0, 3);
    if (ata.length) out.push(['🏃', `Do seu lado (lateral), os mais perigosos deles são ${ata.map(p => `<b>${esc(pn(p.p))}</b> (${esc(p.det)}, ${p.g} gols)`).join(', ')}. Na dúvida, segure a subida e feche por dentro: final se perde em contra-ataque.`]);
    if (eu) out.push(['🙋', `Você no semestre: ${eu.j} jogos, ${eu.g} gol${eu.g === 1 ? '' : 's'}, e o City com saldo de ${eu.pm > 0 ? '+' : ''}${eu.pm} com você em campo${eu.nSem ? ` (sem você: ${eu.sem * eu.nSem > 0 ? '+' : ''}${Math.round(eu.sem * eu.nSem)} em ${eu.nSem} jogo${eu.nSem === 1 ? '' : 's'})` : ''}.`]);
  } else {
    const fin2 = A.P.filter(p => p.g).sort((a, b) => b.g - a.g).slice(0, 5);
    out.push(['🧤', `Quem chuta a gol no ${esc(an)}: ${fin2.map(p => `${esc(pn(p.p))} ${p.g}`).join(', ')}. Saiba onde cada um está quando a bola chega na área.`]);
    if (eu) out.push(['🙋', `Você no gol do Tottenham: ${eu.j} jogos${eu.gkj ? `, ${eu.gs} gols sofridos (${dec(eu.gs, eu.gkj)} por jogo)` : ''}.`]);
    out.push(['⚽', `Empate na final vai para os pênaltis. Veja abaixo quem do ${esc(an)} já converteu pênalti em jogo e decida antes para que lado cair contra cada um.`]);
  }
  return out;
}

function painel(f) {
  const N = raioX(f.nosso), A = raioX(f.adv);
  const h2h = N.ms.filter(m => m.home === f.adv || m.away === f.adv);
  const jogo = matches.find(m => !m.fin && [m.home, m.away].includes(f.nosso) && [m.home, m.away].includes(f.adv));
  const pTab = (R, n = 11) => R.P.slice().sort((a, b) => b.j - a.j || b.g - a.g).slice(0, n);
  const linhaJ = p => `<tr><td>${plink(p.p)}<div class="muted small">${esc(p.det)}</div></td><td class="num">${p.j}</td><td class="num">${p.g}</td><td class="num">${p.pm > 0 ? '+' : ''}${p.pm}</td><td class="num">${p.y ? p.y + '🟨' : ''}${p.r ? ' ' + p.r + '🟥' : ''}</td></tr>`;
  const tab = R => `<table class="vs-t"><thead><tr><th>Jogador</th><th>J</th><th>G</th><th title="saldo do time com ele em campo">Saldo</th><th></th></tr></thead><tbody>${pTab(R).map(linhaJ).join('')}</tbody></table>`;
  const pens = (R) => { const l = penHist(new Set(R.P.map(p => p.p))); return l.length ? l.map(([p, n]) => `${plink(p)} <span class="muted small">${n} pênalti${n > 1 ? 's' : ''} convertido${n > 1 ? 's' : ''} em jogo</span>`).join('<br>') : '<span class="muted small">Nenhum pênalti convertido em jogo registrado no site.</span>'; };
  const resumo = R => `<div class="vs-k"><div>${badge(R.c)} <b>${esc(nm(R.c))}</b></div><div class="muted small">${R.v}V ${R.e}E ${R.d}D · ${R.gp} × ${R.gc} · ${dec(R.gp, R.j)} marcados e ${dec(R.gc, R.j)} sofridos por jogo</div></div>`;
  return `<section class="vs-sec" id="vs-${f.id}">
    <div class="card sec"><h2>${esc(f.titulo)} · você de ${esc(f.papel)}</h2>
      <div class="vs-par">${resumo(N)}<div class="fin-x">×</div>${resumo(A)}</div>
      ${jogo ? `<p class="small">${esc(fmtDate(jogo.date))} às ${esc(jogo.time)} · <a href="#/jogo/${encodeURIComponent(jogo.id)}">página do jogo</a></p>` : ''}</div>
    <div class="card sec"><h2>Dicas pelos números</h2><ul class="vs-d">${dicas(f, N, A, h2h).map(([i, t]) => `<li><span>${i}</span><div>${t}</div></li>`).join('')}</ul></div>
    <div class="grid g2 sec">
      <div class="card"><h2>Provável time do ${esc(nm(A.c))}</h2><p class="muted small">Quem mais jogou no semestre. Saldo = gols pró menos contra do time com ele em campo.</p>${tab(A)}</div>
      <div class="card"><h2>Seu time: ${esc(nm(N.c))}</h2><p class="muted small">Mesma conta. Quem tem saldo alto está ajudando o time a vencer.</p>${tab(N)}</div>
    </div>
    <div class="card sec"><h2>Jogos contra eles neste semestre</h2>${h2h.length ? h2h.map(m => B.matchRow(m)).join('') : '<p class="muted">Ainda não se enfrentaram.</p>'}</div>
    <div class="grid g2 sec">
      <div class="card"><h2>Pênaltis: ${esc(nm(A.c))}</h2>${pens(A)}</div>
      <div class="card"><h2>Pênaltis: ${esc(nm(N.c))}</h2>${pens(N)}</div>
    </div>
  </section>`;
}

const origMais = PAGES.mais;
PAGES.mais = (...a) => {
  origMais(...a);
  if (!MOSTRAR_NO_MENU) return;
  document.querySelector('#app .hero')?.insertAdjacentHTML('afterend', `<div class="menu sec"><a class="menu__i" href="#/vestiario"><i>🔒</i><span>Vestiário do Thadeo<small>Análise das suas duas finais</small></span><b>›</b></a></div>`);
};
PAGES.vestiario = q => {
  const sel = FINAIS.find(f => f.id === q.get('f')) || FINAIS[0];
  $('#app').innerHTML = `<div class="hero"><div><h1>🔒 Vestiário do Thadeo</h1><div class="muted">Página pessoal com a análise das suas duas finais.</div></div>
    <div class="seg">${FINAIS.map(f => `<button class="${f === sel ? 'on' : ''}" data-f="${f.id}">${esc(f.titulo)}</button>`).join('')}</div></div>
    ${painel(sel)}
    <p class="muted small sec">Tudo calculado com os jogos publicados no site (gols sem autor e escalações incompletas ficam de fora). Números ajudam, mas quem conhece o adversário é quem jogou contra ele: use como ponto de partida.</p>`;
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => location.hash = '#/vestiario?f=' + b.dataset.f);
};
})();
