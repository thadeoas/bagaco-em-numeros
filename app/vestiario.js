/* Vestiário do Thadeo: análise das finais para os times dele.
   Página pessoal e escondida: não tem link em nenhum menu, só abre por #/vestiario.
   Para tirar do app de vez: apagar este arquivo e a linha <script src="vestiario.js"> do index.html. */
(() => {
const B = window.BG;
const { $, esc, cname, fmtDate, dec, pct, plink, matches, PAGES, badge, resultFor } = B;
const SU = B.D.SU || {};
const POSDET = window.BAGACO_POSDET || {};
const SEM = '2026-2º sem';
// Link no menu Mais: desligado em 22/12/2026, antes da apresentação (a página continua abrindo por #/vestiario).
const MOSTRAR_NO_MENU = false;
const FINAIS = [
  { id: 'senior', titulo: 'Final Sênior', meu: 'thadeo', papel: 'lateral', lado: 'direita', goleiro: 'jefferson-goleiro', nosso: 'manchester-city-senior', adv: 'manchester-united-senior' },   // goleiro e lado confirmados pelo Thadeo em 07/12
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
  // elenco = quem está no time agora (últimos 5 jogos): o Bolívia, que passou do City para o United em outubro, conta no United
  const casa = {}; for (const m of fin) if (m.season === SEM) for (const [cl, l] of [[m.home, m.hl], [m.away, m.al]]) for (const [p] of l) { const o = casa[p] ||= {}; o[cl] = (o[cl] || 0) + 1; }
  for (const p of Object.keys(P)) if ((B.impacto.TIME_ATUAL[p] || c) !== c) delete P[p];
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
    if (ata.length) out.push(['🏃', `Você joga na lateral ${f.lado ? esc(f.lado) : ''}: quem cair pela ponta esquerda deles vai ser seu. Os atacantes e meias mais perigosos do ${esc(an)} são ${ata.map(p => `<b>${esc(pn(p.p))}</b> (${esc(p.det)}, ${p.g} gols)`).join(', ')}. Na dúvida, segure a subida e feche por dentro: final se perde em contra-ataque.`]);
    if (eu) out.push(['🙋', `Você no semestre: ${eu.j} jogos, ${eu.g} gol${eu.g === 1 ? '' : 's'}, e o City com saldo de ${eu.pm > 0 ? '+' : ''}${eu.pm} com você em campo${eu.nSem ? ` (sem você: ${eu.sem * eu.nSem > 0 ? '+' : ''}${Math.round(eu.sem * eu.nSem)} em ${eu.nSem} jogo${eu.nSem === 1 ? '' : 's'})` : ''}.`]);
  } else {
    const fin2 = A.P.filter(p => p.g).sort((a, b) => b.g - a.g).slice(0, 5);
    out.push(['🧤', `Quem chuta a gol no ${esc(an)}: ${fin2.map(p => `${esc(pn(p.p))} ${p.g}`).join(', ')}. Saiba onde cada um está quando a bola chega na área.`]);
    if (eu) out.push(['🙋', `Você no gol do Tottenham: ${eu.j} jogos${eu.gkj ? `, ${eu.gs} gols sofridos (${dec(eu.gs, eu.gkj)} por jogo)` : ''}.`]);
    out.push(['⚽', `Empate na final vai para os pênaltis. Veja abaixo quem do ${esc(an)} já converteu pênalti em jogo e decida antes para que lado cair contra cada um.`]);
  }
  return out;
}

// ---------- análises extras ----------
const fase = m => (m.comp.match(/(\dº Turno|Semifinais|Finais|3º Lugar)/i) || [])[1] || '';
function porFase(R) {
  const o = {};
  for (const m of R.ms) { const k = fase(m); const x = o[k] ||= { k, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 }; const a = gp(m, R.c), b = gc(m, R.c); x.j++; x.gp += a; x.gc += b; a > b ? x.v++ : a === b ? x.e++ : x.d++; }
  return Object.values(o);
}
const ultimos = (R, n) => R.ms.slice(-n);
// quem jogou os últimos jogos: base mais provável da final
function provavel(R, n = 3) {
  const ul = ultimos(R, n), cnt = {};
  for (const m of ul) for (const [p] of lista(m, R.c)) cnt[p] = (cnt[p] || 0) + 1;
  return R.P.map(p => ({ ...p, rec: cnt[p.p] || 0 })).filter(p => p.rec).sort((a, b) => b.rec - a.rec || b.j - a.j);
}
// artilharia recente
function golsRecentes(R, n = 5) { const c = {}; for (const m of ultimos(R, n)) for (const [k, s, p] of m.ev) if ((k === 'G' || k === 'P') && s === lado(m, R.c) && p) c[p] = (c[p] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]); }
// duplas do nosso time: jogos juntos e saldo por jogo
function duplas(R, minJ = 4) {
  const d = {};
  for (const m of R.ms) { const l = lista(m, R.c).map(x => x[0]), sg = gp(m, R.c) - gc(m, R.c), r = gp(m, R.c) > gc(m, R.c);
    for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const key = [l[i], l[k]].sort().join('|'); const o = d[key] ||= { a: l[i], b: l[k], j: 0, sg: 0, v: 0 }; o.j++; o.sg += sg; if (r) o.v++; } }
  return Object.values(d).filter(o => o.j >= minJ).sort((a, b) => b.sg / b.j - a.sg / a.j || b.j - a.j);
}
// você contra esse adversário (qualquer semestre em que enfrentou um time com esse nome nesta temporada)
function vocêContra(f, N, A) {
  const meus = N.ms.filter(m => (m.home === f.adv || m.away === f.adv) && lista(m, f.nosso).some(x => x[0] === f.meu));
  if (!meus.length) return '<p class="muted small">Você ainda não enfrentou esse time neste semestre.</p>';
  return meus.map(m => {
    const eu = lista(m, f.nosso).find(x => x[0] === f.meu), gks = lista(m, f.nosso).filter(x => x[2] === 'g');
    const sofri = f.papel === 'goleiro' ? (eu[4] != null ? eu[4] : gks.length === 1 ? gc(m, f.nosso) : null) : null;
    const quem = m.ev.filter(e => (e[0] === 'G' || e[0] === 'P') && e[1] === lado(m, f.adv) && e[2]).map(e => pn(e[2]));
    return `<div class="vs-j">${B.matchRow(m)}<div class="muted small">${f.papel === 'goleiro' ? (sofri == null ? 'gols sofridos sem confirmação' : `você sofreu ${sofri}`) : `resultado: ${resultFor(m, lado(m, f.nosso))}`}${quem.length ? ` · gols deles: ${esc(quem.join(', '))}` : ''}</div></div>`;
  }).join('');
}
function arbitragem(jogo) {
  const e = jogo && (B.D.ESC || {})[jogo.id];
  if (!e) return '<p class="muted small">A liga ainda não divulgou quem apita. Assim que sair a arte da arbitragem, me manda que eu coloco aqui com os números do árbitro (cartões e pênaltis por jogo).</p>';
  const nome = e[0], k = s => String(s || '').trim().toLowerCase();
  const ms = fin.filter(m => SU[m.id] && k(SU[m.id][3]) === k(nome));
  const y = ms.reduce((t, m) => t + m.ev.filter(x => x[0] === 'Y').length, 0), r = ms.reduce((t, m) => t + m.ev.filter(x => x[0] === 'R' || x[0] === 'Y2').length, 0), pen = ms.reduce((t, m) => t + m.ev.filter(x => x[0] === 'P').length, 0);
  return `<p><b>${esc(nome)}</b> apita; assistentes ${esc(e.slice(1).join(' e '))}.</p>${ms.length ? `<p class="small">Em ${ms.length} jogos lidos nas súmulas: ${dec(y, ms.length)} amarelos, ${dec(r, ms.length)} vermelhos e ${dec(pen, ms.length)} pênaltis convertidos por jogo.</p>` : ''}`;
}
function comparativo(N, A) {
  const l = (R) => { const ap = (3 * R.v + R.e) / (3 * R.j), f = porFase(R), t3 = f.find(x => /3º Turno/i.test(x.k)), ult = R.ult.map(m => resultFor(m, lado(m, R.c))), pu = ult.reduce((t, r) => t + (r === 'V' ? 3 : r === 'E' ? 1 : 0), 0);
    const cart = R.P.reduce((t, p) => t + p.y + 3 * p.r, 0);
    return [pct(3 * R.v + R.e, 3 * R.j), dec(R.gp, R.j), dec(R.gc, R.j), `${R.semSofrer}`, `${R.semMarcar}`, t3 ? `${t3.v}V ${t3.e}E ${t3.d}D` : '–', `${pu} de 15`, dec(cart, R.j)]; };
  const n = l(N), a = l(A), rot = ['Aproveitamento', 'Gols marcados por jogo', 'Gols sofridos por jogo', 'Jogos sem sofrer gol', 'Jogos sem marcar', '3º turno', 'Pontos nos últimos 5', 'Cartões por jogo (vermelho = 3)'];
  const melhor = [1, 1, -1, 1, -1, 0, 1, -1];
  const num = v => parseFloat(String(v).replace(',', '.'));
  return `<table class="vs-t vs-cmp"><thead><tr><th></th><th>${badge(N.c)}</th><th>${badge(A.c)}</th></tr></thead><tbody>${rot.map((r, i) => { const x = num(n[i]), y = num(a[i]), bn = melhor[i] && !isNaN(x) && x !== y && (melhor[i] > 0 ? x > y : x < y), ba = melhor[i] && !isNaN(x) && x !== y && !bn;
    return `<tr><td>${r}</td><td class="num ${bn ? 'vs-bom' : ''}">${n[i]}</td><td class="num ${ba ? 'vs-bom' : ''}">${a[i]}</td></tr>`; }).join('')}</tbody></table>`;
}
function plano(f, N, A, h2h) {
  // as 5 ideias mais fortes, em ordem, para ler no vestiário
  const out = [], an = nm(A.c);
  const prov = provavel(A), art = A.P.filter(p => p.g).sort((a, b) => b.g - a.g), rec = golsRecentes(A);
  const quente = rec[0] && rec[0][1] >= 2 ? rec[0] : null;
  if (quente) out.push(`Marcação forte no <b>${esc(pn(quente[0]))}</b>: ${quente[1]} gols nos últimos 5 jogos do ${esc(an)}.`);
  else if (art[0]) out.push(`O artilheiro deles é o <b>${esc(pn(art[0].p))}</b> (${art[0].g} gols), mas os gols estão espalhados: marcação por zona, todo mundo atento.`);
  const chave = A.P.filter(p => p.j >= 5 && p.nSem >= 2).sort((a, b) => (b.com - (b.sem ?? 0)) - (a.com - (a.sem ?? 0)))[0];
  if (chave) out.push(`Tire o jogo do <b>${esc(pn(chave.p))}</b>: com ele o ${esc(an)} tem saldo ${chave.com > 0 ? '+' : ''}${dec(chave.pm, chave.j)} por jogo; sem ele, ${dec((chave.sem ?? 0) * chave.nSem, chave.nSem)}.`);
  const gca = A.gc / A.j, gcn = N.gc / N.j;
  if (gca >= 1.6) out.push(`A defesa do ${esc(an)} sofre ${dec(A.gc, A.j)} por jogo: finalize sempre que puder, de fora da área também.`);
  else if (gca <= 1.2) out.push(`A defesa do ${esc(an)} é firme (${dec(A.gc, A.j)} por jogo): a chance vai ser pouca; bola parada pode decidir.`);
  if (gcn >= 2) out.push(`O ponto fraco é atrás: vocês sofrem ${dec(N.gc, N.j)} por jogo. Final se ganha não tomando gol: linhas juntas e nada de contra-ataque.`);
  else if (gcn <= 1.2) out.push(`A defesa de vocês é a força (${dec(N.gc, N.j)} por jogo). Jogo travado favorece vocês; não precisa se expor.`);
  if (h2h.length) { const ul = h2h[h2h.length - 1], r = resultFor(ul, lado(ul, N.c)); out.push(`Último jogo contra eles: ${r === 'V' ? 'vitória' : r === 'E' ? 'empate' : 'derrota'} por ${gp(ul, N.c)} × ${gc(ul, N.c)} em ${fmtDate(ul.date)}. ${r === 'D' ? 'Eles vão chegar confiantes; revejam o que deu errado.' : 'Eles vão querer revanche: começo de jogo ligado.'}`); }
  out.push(f.papel === 'goleiro' ? 'Empate vai para os pênaltis: combine com o time a ordem dos batedores antes do jogo e estude os batedores deles (abaixo).' : 'Empate vai para os pênaltis: saiba antes se você bate e de que lado.');
  return out.slice(0, 6);
}

// ---------- previsão (modelo de Poisson com força de ataque e defesa no semestre) ----------
function previsao(N, A) {
  const cat = B.D.C[N.c]?.[1], ms = fin.filter(m => m.season === SEM && m.cat === cat);
  const media = ms.reduce((t, m) => t + m.hs + m.as, 0) / (2 * ms.length || 1);
  const lamN = (N.gp / N.j) * (A.gc / A.j) / media, lamA = (A.gp / A.j) * (N.gc / N.j) / media;
  const po = (l, k) => Math.exp(-l) * l ** k / [1, 1, 2, 6, 24, 120, 720, 5040][k];
  let v = 0, e = 0, d = 0; const pl = [];
  for (let i = 0; i <= 7; i++) for (let k = 0; k <= 7; k++) { const pr = po(lamN, i) * po(lamA, k); if (i > k) v += pr; else if (i === k) e += pr; else d += pr; pl.push([i, k, pr]); }
  pl.sort((a, b) => b[2] - a[2]);
  return { lamN, lamA, v, e, d, top: pl.slice(0, 4) };
}
// ---------- como eles perdem: o que muda nas derrotas ----------
function comoPerdem(A) {
  const der = A.ms.filter(m => gp(m, A.c) < gc(m, A.c)), vit = A.ms.filter(m => gp(m, A.c) > gc(m, A.c));
  if (!der.length) return '<p class="muted small">Não perderam neste semestre.</p>';
  const media = (l, f) => l.length ? l.reduce((t, m) => t + f(m), 0) / l.length : 0;
  const falt = A.P.filter(p => p.j >= 6).map(p => ({ p, nas: der.filter(m => !p.ms.has(m.id)).length })).filter(x => x.nas >= Math.max(2, Math.ceil(der.length / 2))).sort((a, b) => b.nas - a.nas).slice(0, 3);
  const quem = {}; for (const m of der) for (const [k, s, p] of m.ev) if ((k === 'G' || k === 'P') && s !== lado(m, A.c) && p) quem[p] = (quem[p] || 0) + 1;
  return `<p class="small">${der.length} derrota${der.length > 1 ? 's' : ''}: nelas o ${esc(nm(A.c))} marcou ${dec(media(der, m => gp(m, A.c)), 1)} e sofreu ${dec(media(der, m => gc(m, A.c)), 1)} por jogo (nas vitórias: ${dec(media(vit, m => gp(m, A.c)), 1)} × ${dec(media(vit, m => gc(m, A.c)), 1)}).</p>
    ${falt.length ? `<p class="small">Ausências frequentes nas derrotas: ${falt.map(x => `<b>${esc(pn(x.p.p))}</b> (fora em ${x.nas} de ${der.length})`).join(', ')}.</p>` : ''}
    ${der.map(m => B.matchRow(m)).join('')}`;
}
// ---------- goleiro deles ----------
function goleiroDeles(A) {
  const gks = A.P.filter(p => p.gkj).sort((a, b) => b.gkj - a.gkj);
  if (!gks.length) return '<p class="muted small">Sem goleiro identificado nas escalações.</p>';
  return gks.map(g => `<div class="pr__l">${plink(g.p)} <span class="muted small">${g.gkj} jogo${g.gkj === 1 ? '' : 's'} no gol</span> <b>${dec(g.gs, g.gkj)} sofridos/jogo</b></div>`).join('') + `<p class="muted small">Goleiro de bolsa só entra quando o site ou a súmula informa${A.c === 'arsenal-master' ? '. Na semifinal do Arsenal jogou o Cidão (bolsa); o Tico não foi' : ''}.</p>`;
}
// ---------- suspensos ----------
function suspensos(N, A) {
  const c = (B.cartoes ? B.cartoes(SEM) : []).flatMap(x => x.susp.map(s => ({ ...s, cat: x.cat })));
  const nos = new Set([...N.P, ...A.P].map(p => p.p));
  const rel = c.filter(s => nos.has(s.p) || s.club === N.c || s.club === A.c);
  return rel.length ? rel.map(s => `<div class="pr__l">🟥 ${plink(s.p)} <span class="muted small">${esc(nm(s.club))} · ${esc(s.motivo)}${B.situacaoSusp(s) ? ' · ' + esc(B.situacaoSusp(s)) : ''}</span></div>`).join('') : '<p class="small">✅ Ninguém dos dois elencos está suspenso para a final, pelas contas do app (cartões publicados no site).</p>';
}
// ---------- quem do seu time faz gol neles ----------
function nossosCarrascos(N, A) {
  const c = {}; for (const m of N.ms) if (m.home === A.c || m.away === A.c) for (const [k, s, p] of m.ev) if ((k === 'G' || k === 'P') && s === lado(m, N.c) && p) c[p] = (c[p] || 0) + 1;
  const l = Object.entries(c).sort((a, b) => b[1] - a[1]);
  return l.length ? l.map(([p, n]) => `${plink(p)} <b>${n}</b>`).join(' · ') : '<span class="muted small">Ninguém marcou contra eles neste semestre.</span>';
}
// ---------- mensagem pronta para o grupo do time ----------
function mensagem(f, N, A, h2h, pv) {
  const an = nm(A.c), nn = nm(N.c), jogo = matches.find(m => !m.fin && [m.home, m.away].includes(f.nosso) && [m.home, m.away].includes(f.adv));
  const art = A.P.filter(p => p.g).sort((a, b) => b.g - a.g).slice(0, 3).map(p => `${pn(p.p)} (${p.g})`).join(', ');
  const v = h2h.filter(m => gp(m, N.c) > gc(m, N.c)).length, d = h2h.filter(m => gp(m, N.c) < gc(m, N.c)).length;
  return `*${f.titulo.toUpperCase()} – ${nn} × ${an}*${jogo ? `\n📅 ${fmtDate(jogo.date)} às ${jogo.time} – Centro da Coroa` : ''}\n\n` +
    `📊 Contra eles no semestre: ${v}V ${h2h.length - v - d}E ${d}D\n` +
    `⚽ Quem faz gol do lado deles: ${art}\n` +
    `🛡️ Eles sofrem ${dec(A.gc, A.j)} gols por jogo; nós, ${dec(N.gc, N.j)}\n` +
    `🎯 Chave do jogo: ${N.gc / N.j >= 2 ? 'não tomar gol: linhas juntas, nada de contra-ataque' : 'paciência e aproveitar as chances'}\n` +
    `⚽ Empate vai pros pênaltis: definir os batedores antes do jogo\n\nChegar cedo, aquecer bem e jogar junto. Vamos buscar essa taça! 🏆`;
}

// ---------- conhecer os adversários: fichas, mata-mata, ex-companheiros, idade, horário ----------
const F = B.D.F || {}, ROSTO = window.BAGACO_ROSTO || {};
const idade = p => { const n = F[p]?.n; if (!n) return null; const [a, mm] = n.split('-').map(Number); return 2026 - a - (12 < mm ? 1 : 0); };
const foto = p => { const src = ROSTO[p] ? 'rostos/' + ROSTO[p] : F[p]?.f; return src ? `<img class="vs-foto" src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : `<span class="vs-foto vs-foto--x">${esc(pn(p).slice(0, 1))}</span>`; };
const KO = c => /semif|fina[il]|lugar/i.test(c || '');
// carreira inteira de um jogador (todas as temporadas)
const carreira = {};
for (const m of fin) for (const [side, l, c] of [['h', m.hl, m.home], ['a', m.al, m.away]]) {
  for (const [p] of l) { const o = carreira[p] ||= { j: 0, g: 0, ko: 0, gko: 0, sems: new Set(), times: [] }; o.j++; o.sems.add(m.season); if (KO(m.comp)) o.ko++; if (!o.times.some(t => t.c === c && t.se === m.season)) o.times.push({ c, se: m.season }); }
  for (const [k, s, p] of m.ev) if ((k === 'G' || k === 'P') && s === side && p && carreira[p]) { carreira[p].g++; if (KO(m.comp)) carreira[p].gko++; }
}
function fichas(N, A, f) {
  const h2h = N.ms.filter(m => m.home === A.c || m.away === A.c);
  const golsEmNos = p => h2h.reduce((t, m) => t + m.ev.filter(e => (e[0] === 'G' || e[0] === 'P') && e[1] === lado(m, A.c) && e[2] === p).length, 0);
  const dest = p => A.ms.filter(m => SU[m.id] && SU[m.id][2] === p).length;
  const perigosos = A.P.filter(p => p.j >= 3).map(p => ({ ...p, peso: p.g * 2 + golsEmNos(p.p) * 3 + dest(p.p) + (p.com - (p.sem ?? p.com)) })).sort((a, b) => b.peso - a.peso).slice(0, 6);
  return perigosos.map(p => { const c = carreira[p.p] || {}, id = idade(p.p);
    return `<div class="vs-ficha">${foto(p.p)}<div><b>${plink(p.p)}</b> <span class="muted small">${esc(p.det)}${id ? ` · ${id} anos` : ''}</span>
      <div class="small">Semestre: ${p.j} jogos, ${p.g} gol${p.g === 1 ? '' : 's'}${golsEmNos(p.p) ? `, <b>${golsEmNos(p.p)} contra vocês</b>` : ''}${dest(p.p) ? `, destaque ${dest(p.p)}×` : ''}${p.y || p.r ? `, ${p.y}🟨${p.r ? ' ' + p.r + '🟥' : ''}` : ''}</div>
      <div class="muted small">Carreira: ${c.j || 0} jogos e ${c.g || 0} gols em ${c.sems ? c.sems.size : 0} semestres · mata-mata: ${c.gko || 0} gol${c.gko === 1 ? '' : 's'} em ${c.ko || 0} jogo${c.ko === 1 ? '' : 's'}${((B.titles || {})[p.p] || []).length ? ` · 🏆 ${(B.titles || {})[p.p].length}` : ''}</div></div></div>`; }).join('');
}
function mataMata(R) {
  const l = R.P.map(p => ({ p: p.p, ...(carreira[p.p] || {}) })).filter(x => x.ko).sort((a, b) => b.gko - a.gko || b.ko - a.ko).slice(0, 6);
  return l.length ? l.map(x => `<div class="pr__l">${plink(x.p)} <span class="muted small">${x.ko} jogo${x.ko === 1 ? '' : 's'} de mata-mata</span> <b>${x.gko} gol${x.gko === 1 ? '' : 's'}</b></div>`).join('') : '<p class="muted small">Ninguém do elenco tem jogo de mata-mata registrado.</p>';
}
// quem do seu time já jogou junto com os perigosos deles: dá para perguntar como eles jogam
function exCompanheiros(N, A) {
  const meus = new Set(N.P.map(p => p.p)), out = [];
  for (const a of A.P.filter(p => p.j >= 5).sort((x, y) => y.g - x.g).slice(0, 8)) {
    const tA = (carreira[a.p]?.times || []).filter(t => t.se !== SEM);
    const juntos = [];
    for (const t of tA) for (const m of fin) if (m.season === t.se && (m.home === t.c || m.away === t.c)) { for (const [p] of lista(m, t.c)) if (meus.has(p) && p !== a.p && !juntos.includes(p)) juntos.push(p); }
    if (juntos.length) out.push(`<div class="pr__l"><b>${esc(pn(a.p))}</b> <span class="muted small">já jogou com</span> ${juntos.slice(0, 4).map(p => esc(pn(p))).join(', ')}${juntos.length > 4 ? ` e mais ${juntos.length - 4}` : ''}</div>`);
  }
  return out.length ? out.join('') + '<p class="muted small">Pergunte a eles: onde o cara gosta de receber, qual perna, se volta para marcar, se perde a cabeça.</p>' : '<p class="muted small">Ninguém do seu time jogou com os principais deles em outros semestres.</p>';
}
function idades(N, A) {
  const med = R => { const l = R.P.filter(p => p.j >= 3).map(p => idade(p.p)).filter(x => x != null); return l.length ? { m: l.reduce((a, b) => a + b, 0) / l.length, n: l.length, max: Math.max(...l), min: Math.min(...l) } : null; };
  const n = med(N), a = med(A); if (!n || !a) return '<p class="muted small">Faltam datas de nascimento no site.</p>';
  const dif = n.m - a.m;
  return `<p class="small">Idade média de quem joga: <b>${esc(nm(N.c))} ${n.m.toFixed(1).replace('.', ',')}</b> × <b>${esc(nm(A.c))} ${a.m.toFixed(1).replace('.', ',')}</b> anos (de ${n.min} a ${n.max} × de ${a.min} a ${a.max}).</p>
    <p class="small">${Math.abs(dif) < 1.5 ? 'Times da mesma faixa de idade: o fôlego não deve decidir.' : dif < 0 ? `Vocês são ${(-dif).toFixed(1).replace('.', ',')} anos mais novos em média: acelerem o jogo no fim, quando o cansaço pesa mais para eles.` : `Eles são ${dif.toFixed(1).replace('.', ',')} anos mais novos em média: guardem energia e não aceitem correria no fim; tirem o ritmo com posse de bola.`}</p>`;
}
function porHorario(R, hora) {
  const ms = R.ms.filter(m => m.time === hora); if (!ms.length) return `nunca jogou às ${hora}`;
  const v = ms.filter(m => gp(m, R.c) > gc(m, R.c)).length, e = ms.filter(m => gp(m, R.c) === gc(m, R.c)).length;
  return `${v}V ${e}E ${ms.length - v - e}D às ${hora} (${ms.length} jogo${ms.length > 1 ? 's' : ''})`;
}
function eles(A) {
  const coords = {}; for (const m of A.ms) { const c = m.coord?.[lado(m, A.c) === 'h' ? 0 : 1]; if (c) coords[c] = (coords[c] || 0) + 1; }
  const co = Object.entries(coords).sort((a, b) => b[1] - a[1])[0];
  const ds = {}; for (const m of A.ms) { const su = SU[m.id]; if (su && su[1] === lado(m, A.c) && su[2]) ds[su[2]] = (ds[su[2]] || 0) + 1; }
  const dl = Object.entries(ds).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return `${co ? `<p class="small">Coordenador: <b>${plink(co[0])}</b> (${co[1]} jogos). É quem decide substituição e batedores.</p>` : ''}
    <p class="small">Destaques deles nas súmulas: ${dl.length ? dl.map(([p, n]) => `${esc(pn(p))} ${n}×`).join(', ') : '—'}.</p>`;
}

// ======================= ANÁLISE PROFUNDA =======================
const { IMP, SEMS } = B.impacto;
const imp = p => IMP[p]?.v ?? 0, impN = p => IMP[p]?.n ?? 0;
const sinal = v => (v > 0 ? '+' : '') + v.toFixed(2).replace('.', ',');
const linhaDe = det => /goleiro/i.test(det) ? 'G' : /zagueiro|lateral|defensor/i.test(det) ? 'D' : /volante|meia|meio/i.test(det) ? 'M' : /atacante/i.test(det) ? 'A' : 'M';

// ---------- escalação sugerida pelos números ----------
function montarEscalacao(f, N) {
  const ul = provavel(N, 4).map(p => p.p), base = N.P.filter(p => ul.includes(p.p) || p.j >= Math.ceil(N.j * 0.5));
  const gol = (f.goleiro && N.P.find(p => p.p === f.goleiro)) || base.filter(p => linhaDe(p.det) === 'G').sort((a, b) => (b.p === f.meu && f.papel === 'goleiro') - (a.p === f.meu && f.papel === 'goleiro') || b.j - a.j)[0];
  const linha = base.filter(p => linhaDe(p.det) !== 'G').sort((a, b) => imp(b.p) - imp(a.p));
  const vagas = { D: 4, M: 4, A: 2 }, tit = { D: [], M: [], A: [] }, usados = new Set(), poe = (l, p) => { tit[l].push(p); usados.add(p.p); };
  // defesa: 2 zagueiros e 2 laterais quando a posição é conhecida
  const sub = { Z: p => /zagueiro/i.test(p.det), L: p => /lateral/i.test(p.det) };
  for (const k of ['Z', 'L']) for (const p of linha.filter(sub[k]).slice(0, 2)) poe('D', p);
  for (const p of linha) { const l = linhaDe(p.det); if (!usados.has(p.p) && tit[l].length < vagas[l]) poe(l, p); }
  for (const l of ['D', 'M', 'A']) for (const p of linha) { if (tit[l].length >= vagas[l]) break; if (!usados.has(p.p)) poe(l, p); }
  tit.D.sort((a, b) => (/lateral/i.test(b.det) - /lateral/i.test(a.det)));   // laterais nas pontas
  if (tit.D.length === 4 && /lateral/i.test(tit.D[1].det)) tit.D = [tit.D[0], tit.D[2], tit.D[3], tit.D[1]];
  // o Thadeo na lateral do lado dele (a linha vai da esquerda para a direita na tela)
  if (f.lado) { const i = tit.D.findIndex(p => p.p === f.meu); if (i >= 0) { const [eu] = tit.D.splice(i, 1); f.lado === 'direita' ? tit.D.push(eu) : tit.D.unshift(eu); } }
  const banco = linha.filter(p => !usados.has(p.p));
  return { tit, gol, banco };
}
function escalacao(f, N) {
  const { tit, gol, banco } = montarEscalacao(f, N);
  const chip = p => `<div class="vs-esc__p ${p.p === f.meu ? 'eu' : ''}"><b>${esc(pn(p.p))}</b><small>${esc(p.det)} · ${sinal(imp(p.p))}</small></div>`;
  return `<div class="vs-esc"><div class="vs-esc__r">${tit.A.map(chip).join('')}</div><div class="vs-esc__r">${tit.M.map(chip).join('')}</div><div class="vs-esc__r">${tit.D.map(chip).join('')}</div><div class="vs-esc__r">${gol ? chip(gol) : ''}</div></div>
    <p class="small"><b>Entram no 2º tempo:</b> ${banco.slice(0, 6).map(p => `${esc(pn(p.p))} (${sinal(imp(p.p))})`).join(', ') || '—'}.</p>
    <p class="muted small">4-4-2 só com quem jogou os últimos 4 jogos ou metade do semestre. O número é o impacto individual: gols de saldo por jogo que o jogador acrescenta ao time, descontando companheiros e adversários (últimos 4 semestres). É sugestão de números para conversar com o coordenador; posição e entrosamento valem mais na hora.</p>`;
}
const { IMP2 } = B.impacto;
const ataque = p => IMP2[p]?.a ?? 0, defesa = p => IMP2[p]?.d ?? 0;
// trocas por placar: entre titulares e banco da escalação sugerida
function trocas(f, N) {
  const { tit, banco } = montarEscalacao(f, N), titulares = [...tit.D, ...tit.M, ...tit.A].filter(p => p.p !== f.meu);
  const melhor = (l, k) => l.slice().sort((a, b) => k(b.p) - k(a.p)), pior = (l, k) => l.slice().sort((a, b) => k(a.p) - k(b.p));
  const par = (entra, sai, k) => { const out = [], usados = new Set(); for (const e of entra) { const s = sai.find(x => !usados.has(x.p) && linhaDe(x.det) === linhaDe(e.det)) || sai.find(x => !usados.has(x.p)); if (!s || k(e.p) <= k(s.p)) continue; usados.add(s.p); out.push([e, s]); if (out.length === 3) break; } return out; };
  const fmt = (l, k, rot) => l.length ? l.map(([e, s]) => `<li>Entra <b>${esc(pn(e.p))}</b> <span class="muted small">(${rot} ${sinal(k(e.p))})</span>, sai <b>${esc(pn(s.p))}</b> <span class="muted small">(${sinal(k(s.p))})</span></li>`).join('') : '<li class="muted">O banco não tem ninguém melhor nesse quesito do que quem está em campo.</li>';
  return {
    perdendo: fmt(par(melhor(banco, ataque), pior(titulares, ataque), ataque), ataque, 'ataque'),
    ganhando: fmt(par(melhor(banco, defesa), pior(titulares, defesa), defesa), defesa, 'defesa'),
    empatando: fmt(par(melhor(banco, imp), pior(titulares, imp), imp), imp, 'impacto'),
  };
}
function impactoSeparado(f, N) {
  const l = N.P.filter(p => p.j >= 3 && linhaDe(p.det) !== 'G' && IMP2[p.p]).sort((a, b) => (ataque(b.p) + defesa(b.p)) - (ataque(a.p) + defesa(a.p)));
  const cor = v => v > 0.08 ? 'vs-bom' : v < -0.08 ? 'vs-mau' : '';
  return `<table class="vs-t"><thead><tr><th>Jogador</th><th title="gols a mais que o time marca com ele">Ataque</th><th title="gols a menos que o time sofre com ele">Defesa</th></tr></thead><tbody>${l.map(p => `<tr><td>${esc(pn(p.p))} <span class="muted small">${esc(p.det)}</span></td><td class="num ${cor(ataque(p.p))}">${sinal(ataque(p.p))}</td><td class="num ${cor(defesa(p.p))}">${sinal(defesa(p.p))}</td></tr>`).join('')}</tbody></table>
    <p class="muted small">Ataque: quantos gols por jogo o time marca a mais com ele em campo. Defesa: quantos gols por jogo o time deixa de sofrer. Precisando do gol, olhe a coluna Ataque; segurando resultado, a Defesa.</p>`;
}
// duelos: você contra cada jogador perigoso deles, em todos os jogos em que estiveram em campo ao mesmo tempo (qualquer semestre)
function duelos(f, A) {
  const alvo = A.P.filter(p => p.g || linhaDe(p.det) === 'A').map(p => p.p), out = [];
  for (const q of alvo) {
    let j = 0, g = 0, sof = 0, gk = 0;
    for (const m of fin) {
      const euH = m.hl.find(x => x[0] === f.meu), euA = m.al.find(x => x[0] === f.meu); if (!euH && !euA) continue;
      const ladoEu = euH ? 'h' : 'a', ele = (ladoEu === 'h' ? m.al : m.hl).find(x => x[0] === q); if (!ele) continue;
      j++; g += m.ev.filter(e => (e[0] === 'G' || e[0] === 'P') && e[2] === q && e[1] !== ladoEu).length;
      sof += ladoEu === 'h' ? m.as : m.hs; if (m.season === SEM) gk++;
    }
    if (j) out.push({ q, j, g, sof, gk });
  }
  out.sort((a, b) => b.g / b.j - a.g / a.j || b.j - a.j);
  if (!out.length) return '<p class="muted small">Você nunca esteve em campo junto com os atacantes deles.</p>';
  return `<table class="vs-t"><thead><tr><th>Contra</th><th>Jogos</th><th>Gols dele</th><th title="gols que o seu time sofreu nesses jogos">Seu time sofreu</th></tr></thead><tbody>${out.map(x => `<tr><td>${esc(pn(x.q))}</td><td class="num">${x.j}</td><td class="num ${x.g / x.j >= 0.5 ? 'vs-mau' : x.g === 0 && x.j >= 2 ? 'vs-bom' : ''}">${x.g}</td><td class="num">${dec(x.sof, x.j)}/jogo</td></tr>`).join('')}</tbody></table>
    <p class="muted small">Todos os jogos (qualquer semestre) em que você e ele estiveram em campo em lados opostos. ${f.papel === 'goleiro' ? 'Conta também jogos em que você não estava no gol.' : 'Não dá para saber se ele jogou do seu lado: o site não registra.'}</p>`;
}

// ---------- elo fraco e força deles, pelo impacto individual ----------
function eloFraco(A) {
  const reg = A.P.filter(p => p.j >= Math.ceil(A.j * 0.4) && linhaDe(p.det) !== 'G' && impN(p.p) >= 8);
  const por = l => reg.filter(p => linhaDe(p.det) === l).sort((a, b) => imp(a.p) - imp(b.p));
  const lin = { D: 'defesa', M: 'meio', A: 'ataque' };
  const fracos = ['D', 'M'].map(l => por(l)[0]).filter(Boolean), fortes = reg.slice().sort((a, b) => imp(b.p) - imp(a.p)).slice(0, 3);
  return `<p class="small"><b>Onde atacar:</b> ${fracos.map(p => `${esc(pn(p.p))} (${esc(lin[linhaDe(p.det)])}, ${sinal(imp(p.p))})`).join(' e ') || '—'}. São os titulares deles com pior impacto: quando a bola passa por eles, o time sofre.</p>
    <p class="small"><b>Quem carrega o time:</b> ${fortes.map(p => `${esc(pn(p.p))} (${esc(p.det)}, ${sinal(imp(p.p))})`).join(', ')}. Tirar a bola desses é tirar o time deles do jogo.</p>
    <table class="vs-t"><thead><tr><th>Titulares deles</th><th>Impacto</th></tr></thead><tbody>${reg.sort((a, b) => imp(b.p) - imp(a.p)).map(p => `<tr><td>${plink(p.p)} <span class="muted small">${esc(p.det)}</span></td><td class="num ${imp(p.p) > 0.1 ? 'vs-bom' : imp(p.p) < -0.1 ? 'vs-mau' : ''}">${sinal(imp(p.p))}</td></tr>`).join('')}</tbody></table>`;
}
// ---------- adversários em comum ----------
function emComum(N, A) {
  const nome = c => nm(c);
  const rivais = [...new Set([...N.ms, ...A.ms].flatMap(m => [m.home, m.away]))].filter(c => c !== N.c && c !== A.c);
  const res = (R, c) => { const l = R.ms.filter(m => m.home === c || m.away === c); if (!l.length) return null; const v = l.filter(m => gp(m, R.c) > gc(m, R.c)).length, e = l.filter(m => gp(m, R.c) === gc(m, R.c)).length; return { v, e, d: l.length - v - e, gp: l.reduce((t, m) => t + gp(m, R.c), 0), gc: l.reduce((t, m) => t + gc(m, R.c), 0), pts: 3 * v + e, j: l.length }; };
  const linhas = rivais.map(c => ({ c, n: res(N, c), a: res(A, c) })).filter(x => x.n && x.a);
  const tn = linhas.reduce((t, x) => t + x.n.pts, 0), ta = linhas.reduce((t, x) => t + x.a.pts, 0), tj = linhas.reduce((t, x) => t + x.n.j, 0), tja = linhas.reduce((t, x) => t + x.a.j, 0);
  const fmt = r => `${r.v}V ${r.e}E ${r.d}D · ${r.gp}×${r.gc}`;
  return `<table class="vs-t"><thead><tr><th>Contra</th><th>${esc(nm(N.c))}</th><th>${esc(nm(A.c))}</th></tr></thead><tbody>${linhas.map(x => `<tr><td>${badge(x.c)} ${esc(nome(x.c))}</td><td class="num ${x.n.pts / x.n.j > x.a.pts / x.a.j ? 'vs-bom' : ''}">${fmt(x.n)}</td><td class="num ${x.a.pts / x.a.j > x.n.pts / x.n.j ? 'vs-bom' : ''}">${fmt(x.a)}</td></tr>`).join('')}</tbody></table>
    <p class="small">Contra os mesmos adversários: ${esc(nm(N.c))} fez ${pct(tn, 3 * tj)} dos pontos; ${esc(nm(A.c))}, ${pct(ta, 3 * tja)}. ${Math.abs(tn / tj - ta / tja) < 0.2 ? 'Equilíbrio.' : tn / tj > ta / tja ? 'Vocês foram melhores contra os mesmos rivais.' : 'Eles foram melhores contra os mesmos rivais.'}</p>`;
}
// ---------- tendência: saldo acumulado jogo a jogo ----------
function tendencia(N, A) {
  const serie = R => { let t = 0; return R.ms.map(m => (t += gp(m, R.c) - gc(m, R.c))); };
  const sn = serie(N), sa = serie(A), all = [...sn, ...sa, 0], mn = Math.min(...all), mx = Math.max(...all), W = 320, H = 110, n = Math.max(sn.length, sa.length);
  const xy = (s, i) => `${(i / Math.max(1, n - 1)) * W},${H - ((s - mn) / (mx - mn || 1)) * H}`;
  const pl = (s, cor) => `<polyline fill="none" stroke="${cor}" stroke-width="3" points="${s.map((v, i) => xy(v, i)).join(' ')}"/>`;
  const ult = (R, k) => { const l = R.ms.slice(-k); return l.reduce((t, m) => t + gp(m, R.c) - gc(m, R.c), 0); };
  return `<svg viewBox="-6 -6 ${W + 12} ${H + 12}" class="vs-tend"><line x1="0" x2="${W}" y1="${H - ((0 - mn) / (mx - mn || 1)) * H}" y2="${H - ((0 - mn) / (mx - mn || 1)) * H}" stroke="#bbb" stroke-dasharray="4 4"/>${pl(sa, '#b3261e')}${pl(sn, '#173c80')}</svg>
    <div class="muted small"><span style="color:#173c80">■</span> ${esc(nm(N.c))} · <span style="color:#b3261e">■</span> ${esc(nm(A.c))} · saldo de gols somado jogo a jogo</div>
    <p class="small">Últimos 5 jogos: ${esc(nm(N.c))} saldo ${ult(N, 5) > 0 ? '+' : ''}${ult(N, 5)}; ${esc(nm(A.c))} ${ult(A, 5) > 0 ? '+' : ''}${ult(A, 5)}. ${ult(N, 5) - ult(A, 5) >= 3 ? 'Vocês chegam em fase muito melhor.' : ult(A, 5) - ult(N, 5) >= 3 ? 'Eles chegam em fase melhor.' : 'Fases parecidas.'}</p>`;
}
// ---------- ranking na liga e jogos apertados ----------
function ranking(N, A) {
  const cat = B.D.C[N.c]?.[1], times = [...new Set(fin.filter(m => m.season === SEM && m.cat === cat).flatMap(m => [m.home, m.away]))].map(raioX);
  const pos = (R, k, asc) => 1 + times.filter(t => asc ? t[k] / t.j < R[k] / R.j : t[k] / t.j > R[k] / R.j).length;
  const ap = R => { const l = R.ms.filter(m => Math.abs(gp(m, R.c) - gc(m, R.c)) <= 1); const v = l.filter(m => gp(m, R.c) > gc(m, R.c)).length, e = l.filter(m => gp(m, R.c) === gc(m, R.c)).length; return `${v}V ${e}E ${l.length - v - e}D em ${l.length} jogos decididos por 1 gol ou empatados`; };
  const gol = R => { const l = R.ms.filter(m => gp(m, R.c) + gc(m, R.c) >= 4).length; return `${l} de ${R.j} jogos com 4+ gols`; };
  return `<table class="vs-t"><thead><tr><th>Entre os ${times.length} da ${esc(cat)}</th><th>${esc(nm(N.c))}</th><th>${esc(nm(A.c))}</th></tr></thead><tbody>
    <tr><td>Ataque (gols por jogo)</td><td class="num">${pos(N, 'gp')}º</td><td class="num">${pos(A, 'gp')}º</td></tr>
    <tr><td>Defesa (sofridos por jogo)</td><td class="num">${pos(N, 'gc', true)}º</td><td class="num">${pos(A, 'gc', true)}º</td></tr></tbody></table>
    <p class="small"><b>Jogo apertado:</b> ${esc(nm(N.c))} ${ap(N)}; ${esc(nm(A.c))} ${ap(A)}.</p>
    <p class="small"><b>Jogo aberto:</b> ${esc(nm(N.c))} ${gol(N)}; ${esc(nm(A.c))} ${gol(A)}. ${(N.gp + N.gc) / N.j + (A.gp + A.gc) / A.j > 7 ? 'A tendência é de jogo com muitos gols: não se desesperem se tomarem o primeiro.' : 'A tendência é de jogo de poucos gols: o primeiro gol pesa muito.'}</p>`;
}
// ---------- quem está em forma no seu time (últimos 5 jogos) ----------
function emForma(N) {
  const ul = N.ms.slice(-5), o = {};
  for (const m of ul) { const sg = gp(m, N.c) - gc(m, N.c); for (const [p] of lista(m, N.c)) { const x = o[p] ||= { p, j: 0, sg: 0, g: 0 }; x.j++; x.sg += sg; }
    for (const [k, s, p] of m.ev) if ((k === 'G' || k === 'P') && s === lado(m, N.c) && o[p]) o[p].g++; }
  const l = Object.values(o).filter(x => x.j >= 3).sort((a, b) => b.sg / b.j - a.sg / a.j || b.g - a.g);
  return `<table class="vs-t"><thead><tr><th>Últimos 5 jogos</th><th>J</th><th>G</th><th>Saldo</th></tr></thead><tbody>${l.map(x => `<tr><td>${esc(pn(x.p))}</td><td class="num">${x.j}</td><td class="num">${x.g}</td><td class="num">${x.sg > 0 ? '+' : ''}${x.sg}</td></tr>`).join('')}</tbody></table>`;
}
// ---------- guia de pênaltis ----------
const guiaPenaltis = papel => `<ul class="vs-ck">${(papel === 'goleiro' ? [
  'Espere o máximo antes de cair. Estudos com pênaltis profissionais mostram que o goleiro quase sempre pula antes da batida, e o batedor experiente bate no lado contrário.',
  'Batedor destro que bate de chapa tende a mandar no canto esquerdo do goleiro (o natural dele); canhoto, no direito. Na dúvida, esse é o lado mais provável.',
  'Batedor que corre reto e rápido costuma bater forte e no alto; quem corre devagar e de lado costuma colocar no canto.',
  'Ficar parado no meio defende a bola "cavada" e a chutada no meio, que são comuns quando o batedor está nervoso.',
  'Demore para se posicionar e olhe nos olhos do batedor: quanto mais tempo ele pensa, maior a chance de erro.',
  'Anote (ou combine com alguém do banco) o canto de cada batedor durante a disputa: batedor costuma repetir.',
] : [
  'Escolha o canto antes de pegar a bola e não mude: indecisão é o maior motivo de erro.',
  'Bola rasteira e no canto é a mais segura. No alto rende mais, mas erra mais.',
  'Corrida curta e firme. Olhe para a bola na hora da batida, não para o goleiro.',
  'Os batedores que mais confiam vão primeiro: em disputa curta, errar as duas primeiras pesa demais.',
  'Quem não está bem no dia não deve bater, mesmo que seja o bom batedor do time.',
]).map(t => `<li>${t}</li>`).join('')}</ul><p class="muted small">Dicas gerais de futebol, não são números da turma.</p>`;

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
    ${f.id === 'senior' ? '<div class="card sec"><p class="small">👥 Para o time: a <a href="#/prelecao">Preleção do City</a> tem só o que serve para todo mundo (sem notas individuais de jogador do City). É ela que vai no grupo.</p></div>' : ''}
    <div class="card sec vs-plano"><h2>🧠 Plano de jogo</h2><ol>${plano(f, N, A, h2h).map(t => `<li>${t}</li>`).join('')}</ol></div>
    ${(() => { const pv = previsao(N, A); return `<div class="card sec"><h2>🔮 O que os números esperam</h2>
      <div class="vs-prob"><div style="flex:${pv.v.toFixed(3)}" class="v">${Math.round(100 * pv.v)}%</div><div style="flex:${pv.e.toFixed(3)}" class="e">${Math.round(100 * pv.e)}%</div><div style="flex:${pv.d.toFixed(3)}" class="d">${Math.round(100 * pv.d)}%</div></div>
      <div class="muted small vs-prob__l"><span>vitória ${esc(nm(N.c))}</span><span>empate (pênaltis)</span><span>vitória ${esc(nm(A.c))}</span></div>
      <p class="small">Gols esperados: ${esc(nm(N.c))} ${dec(pv.lamN, 1)} × ${dec(pv.lamA, 1)} ${esc(nm(A.c))}. Placares mais prováveis: ${pv.top.map(([a, b, p]) => `<b>${a}×${b}</b> (${Math.round(100 * p)}%)`).join(', ')}.</p>
      <p class="muted small">Modelo simples (ataque de um contra a defesa do outro, no semestre). Serve para saber se vocês chegam como favoritos ou azarões, não para apostar.</p></div>`; })()}
    <div class="card sec"><h2>Lado a lado</h2><p class="muted small">Semestre inteiro. Em verde, quem leva vantagem em cada número.</p>${comparativo(N, A)}</div>
    <div class="card sec"><h2>Dicas pelos números</h2><ul class="vs-d">${dicas(f, N, A, h2h).map(([i, t]) => `<li><span>${i}</span><div>${t}</div></li>`).join('')}</ul></div>
    <div class="grid g2 sec">
      <div class="card"><h2>Base recente do ${esc(nm(A.c))}</h2><p class="muted small">Quem jogou os últimos 3 jogos (inclusive a semifinal): é o time mais provável da final.</p>
        <table class="vs-t"><thead><tr><th>Jogador</th><th title="jogos entre os últimos 3">Últ. 3</th><th>G</th><th>Saldo</th></tr></thead><tbody>${provavel(A).slice(0, 14).map(p => `<tr><td>${plink(p.p)}<div class="muted small">${esc(p.det)}</div></td><td class="num">${p.rec}/3</td><td class="num">${p.g}</td><td class="num">${p.pm > 0 ? '+' : ''}${p.pm}</td></tr>`).join('')}</tbody></table>
        <p class="small" style="margin-top:8px"><b>Gols nos últimos 5 jogos:</b> ${golsRecentes(A).map(([p, n]) => `${esc(pn(p))} ${n}`).join(', ') || '—'}</p></div>
      <div class="card"><h2>Duplas que funcionam no ${esc(nm(N.c))}</h2><p class="muted small">Pares que jogaram juntos 4+ vezes, pelo saldo do time com os dois em campo. Bom argumento para quem começa jogando.</p>
        <table class="vs-t"><tbody>${duplas(N).slice(0, 8).map(d => `<tr><td>${esc(pn(d.a))} + ${esc(pn(d.b))}</td><td class="num">${d.j} j</td><td class="num">${d.sg > 0 ? '+' : ''}${d.sg}</td><td class="num">${d.v}V</td></tr>`).join('')}</tbody></table>
        <p class="muted small" style="margin-top:6px">Piores duplas: ${duplas(N).slice(-3).reverse().map(d => `${esc(pn(d.a))} + ${esc(pn(d.b))} (${d.sg > 0 ? '+' : ''}${d.sg} em ${d.j})`).join('; ')}.</p></div>
    </div>
    <div class="grid g2 sec">
      <div class="card"><h2>Você contra o ${esc(nm(A.c))}</h2>${vocêContra(f, N, A)}</div>
      <div class="card"><h2>Arbitragem da final</h2>${arbitragem(jogo)}</div>
    </div>
    <div class="grid g2 sec">
      <div class="card"><h2>Como o ${esc(nm(A.c))} perde</h2>${comoPerdem(A)}</div>
      <div class="card"><h2>Goleiro deles</h2>${goleiroDeles(A)}<h3 style="margin-top:14px">Quem do ${esc(nm(N.c))} já marcou neles</h3><p class="small">${nossosCarrascos(N, A)}</p>
        <h3 style="margin-top:14px">Suspensos</h3>${suspensos(N, A)}</div>
    </div>
    <div class="card sec"><h2>📋 Escalação sugerida pelos números: ${esc(nm(N.c))}</h2>${escalacao(f, N)}
      <button class="btn" data-intervalo="${f.id}">⏱️ Abrir modo intervalo</button></div>
    <div class="grid g2 sec">
      <div class="card"><h2>⚔️ Quem busca o gol, quem segura</h2>${impactoSeparado(f, N)}</div>
      <div class="card"><h2>🥊 Seus duelos contra o ${esc(nm(A.c))}</h2>${duelos(f, A)}</div>
    </div>
    <div class="grid g2 sec">
      <div class="card"><h2>🎯 Onde o ${esc(nm(A.c))} é fraco</h2>${eloFraco(A)}</div>
      <div class="card"><h2>📈 Tendência no semestre</h2>${tendencia(N, A)}<h3 style="margin-top:14px">Quem está em forma no ${esc(nm(N.c))}</h3>${emForma(N)}</div>
    </div>
    <div class="grid g2 sec">
      <div class="card"><h2>🤝 Contra os mesmos adversários</h2>${emComum(N, A)}</div>
      <div class="card"><h2>🏅 Lugar na liga e tipo de jogo</h2>${ranking(N, A)}</div>
    </div>
    <div class="card sec"><h2>🕵️ Os mais perigosos do ${esc(nm(A.c))}</h2><p class="muted small">Pesa gols no semestre, gols contra vocês, destaques e o quanto o time muda com ele em campo.</p>${fichas(N, A, f)}</div>
    <div class="grid g2 sec">
      <div class="card"><h2>Quem cresce em mata-mata: ${esc(nm(A.c))}</h2>${mataMata(A)}</div>
      <div class="card"><h2>Quem cresce em mata-mata: ${esc(nm(N.c))}</h2>${mataMata(N)}${(() => { const c = carreira[f.meu]; return c ? `<p class="small" style="margin-top:8px">Você: ${c.ko} jogo${c.ko === 1 ? '' : 's'} de mata-mata${f.papel === 'lateral' ? `, ${c.gko} gol${c.gko === 1 ? '' : 's'}` : ''}${((B.titles || {})[f.meu] || []).length ? ` · 🏆 ${(B.titles || {})[f.meu].length}` : ''}.</p>` : ''; })()}</div>
    </div>
    <div class="grid g2 sec">
      <div class="card"><h2>Quem do seu time conhece eles</h2>${exCompanheiros(N, A)}</div>
      <div class="card"><h2>Idade, horário e comando</h2>${idades(N, A)}
        ${jogo ? `<p class="small">Horário da final (${esc(jogo.time)}): ${esc(nm(N.c))} ${porHorario(N, jogo.time)}; ${esc(nm(A.c))} ${porHorario(A, jogo.time)}.</p>` : ''}${eles(A)}</div>
    </div>
    <div class="card sec"><h2>📲 Mensagem para o grupo do time</h2><p class="muted small">Pronta para colar no WhatsApp do ${esc(nm(N.c))}. Só tem números que valem para o time todo.</p>
      <pre class="vs-msg" id="vsMsg">${esc(mensagem(f, N, A, h2h))}</pre><button class="btn" id="vsCopiar">📋 Copiar / enviar</button></div>
    <div class="grid g2 sec">
      <div class="card"><h2>Campanha por fase: ${esc(nm(A.c))}</h2>${porFase(A).map(x => `<div class="pr__l">${esc(x.k)} <b>${x.v}V ${x.e}E ${x.d}D · ${x.gp}×${x.gc}</b></div>`).join('')}</div>
      <div class="card"><h2>Campanha por fase: ${esc(nm(N.c))}</h2>${porFase(N).map(x => `<div class="pr__l">${esc(x.k)} <b>${x.v}V ${x.e}E ${x.d}D · ${x.gp}×${x.gc}</b></div>`).join('')}</div>
    </div>
    <div class="grid g2 sec">
      <div class="card"><h2>Semestre inteiro: ${esc(nm(A.c))}</h2><p class="muted small">Quem mais jogou. Saldo = gols pró menos contra do time com ele em campo.</p>${tab(A)}</div>
      <div class="card"><h2>Semestre inteiro: ${esc(nm(N.c))}</h2><p class="muted small">Mesma conta. Quem tem saldo alto está ajudando o time a vencer.</p>${tab(N)}</div>
    </div>
    <div class="card sec"><h2>Jogos contra eles neste semestre</h2>${h2h.length ? h2h.map(m => B.matchRow(m)).join('') : '<p class="muted">Ainda não se enfrentaram.</p>'}</div>
    <div class="grid g2 sec">
      <div class="card"><h2>Pênaltis: ${esc(nm(A.c))}</h2>${pens(A)}</div>
      <div class="card"><h2>Pênaltis: ${esc(nm(N.c))}</h2>${pens(N)}</div>
    </div>
    <div class="card sec"><h2>🥅 Guia de pênaltis (${f.papel === 'goleiro' ? 'para você no gol' : 'para quem vai bater'})</h2>${guiaPenaltis(f.papel)}</div>
    <div class="card sec"><h2>✅ Checklist do dia (${esc(f.papel)})</h2><ul class="vs-ck">${(f.papel === 'goleiro' ? [
      'Chegue cedo para aquecer com chutes de verdade, não só bola na mão.',
      'Combine com os zagueiros quem marca cada atacante deles nas bolas paradas (veja a base recente acima).',
      'Na saída de bola, jogue simples: final não é dia de arriscar passe curto pressionado.',
      'Fale o jogo inteiro: goleiro que comanda a defesa evita gol de desatenção.',
      'Pênaltis: decida antes, para cada batedor conhecido, se espera ou escolhe canto; nos desconhecidos, espere o máximo.',
      'Depois de sofrer gol, reorganize a linha na hora: é quando o time mais toma o segundo.',
    ] : [
      'Na saída do adversário, feche a linha de passe para o ponta do seu lado.',
      'Só suba quando o meia do seu lado puder cobrir; em final, contra-ataque decide.',
      'Cruzamento: prefira a bola na segunda trave ou o passe para trás, não chuveirinho.',
      'Cartão: chegue firme sem carrinho por trás; um amarelo cedo tira sua agressividade o jogo todo.',
      'Pênaltis: diga ao coordenador antes do jogo se você bate e em qual ordem.',
      'Hidrate no intervalo e guarde fôlego para os últimos 10 minutos, quando os jogos de final costumam se decidir.',
    ]).map(t => `<li>${t}</li>`).join('')}</ul></div>
  </section>`;
}

// ---------- modo intervalo: tela cheia, letra grande, trocas por placar ----------
function abrirIntervalo(f) {
  const N = raioX(f.nosso), A = raioX(f.adv), t = trocas(f, N), pl = plano(f, N, A, N.ms.filter(m => m.home === f.adv || m.away === f.adv)).slice(0, 3);
  const div = document.createElement('div'); div.className = 'vs-int';
  div.innerHTML = `<button class="vs-int__x" aria-label="Fechar">✕</button><h1>${esc(f.titulo)} · intervalo</h1>
    <div class="vs-int__seg"><button data-c="perdendo" class="on">Perdendo</button><button data-c="empatando">Empatando</button><button data-c="ganhando">Ganhando</button></div>
    <div class="vs-int__c"></div><h2>Lembretes</h2><ol>${pl.map(x => `<li>${x}</li>`).join('')}</ol>`;
  const dica = { perdendo: 'Precisa do gol: mais gente na frente, finalizar mais, sem medo de se expor nos últimos 15 minutos.', empatando: 'Empate leva aos pênaltis: decida agora se vale arriscar ou se segura e confia nos batedores.', ganhando: 'Segure: linhas juntas, bola longe da área, faltas táticas no meio-campo (sem cartão bobo).' };
  const show = c => { div.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === c)); div.querySelector('.vs-int__c').innerHTML = `<p class="vs-int__d">${dica[c]}</p><h2>Trocas sugeridas</h2><ul>${t[c]}</ul>`; };
  div.querySelectorAll('[data-c]').forEach(b => b.onclick = () => show(b.dataset.c)); show('perdendo');
  div.querySelector('.vs-int__x').onclick = () => div.remove(); document.body.appendChild(div);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-intervalo]'); if (b) abrirIntervalo(FINAIS.find(f => f.id === b.dataset.intervalo)); });

// ---------- PRELEÇÃO: versão para o time (só o City, que o Thadeo coordena) ----------
// Só números do adversário e do time como um todo: nenhuma nota individual de jogador do City.
PAGES.prelecao = () => {
  const f = FINAIS[0], N = raioX(f.nosso), A = raioX(f.adv), h2h = N.ms.filter(m => m.home === f.adv || m.away === f.adv);
  const jogo = matches.find(m => !m.fin && [m.home, m.away].includes(f.nosso) && [m.home, m.away].includes(f.adv));
  const rec = golsRecentes(A), art = A.P.filter(p => p.g).sort((a, b) => b.g - a.g);
  const v = h2h.filter(m => gp(m, N.c) > gc(m, N.c)).length, d = h2h.filter(m => gp(m, N.c) < gc(m, N.c)).length;
  const ult5 = R => R.ult.map(m => resultFor(m, lado(m, R.c)));
  const ap = R => { const l = R.ms.filter(m => Math.abs(gp(m, R.c) - gc(m, R.c)) <= 1); return [l.filter(m => gp(m, R.c) > gc(m, R.c)).length, l.filter(m => gp(m, R.c) === gc(m, R.c)).length, l.filter(m => gp(m, R.c) < gc(m, R.c)).length]; };
  const [av, ae, ad] = ap(A);
  const setor = [
    ['🧤', 'Goleiro', ['Falar o jogo inteiro: você vê o campo todo.', 'Saída de bola simples; nada de passe curto pressionado.', `Pênaltis: ${penHist(new Set(A.P.map(p => p.p))).slice(0, 2).map(([p, n]) => `${pn(p)} já converteu ${n}`).join('; ') || 'nenhum batedor deles tem pênalti registrado'}.`]],
    ['🛡️', 'Defesa', [`${pn(art[0]?.p || '')} e ${pn(art[1]?.p || '')} fazem a maioria dos gols deles: marcação colada, sem deixar virar.`, 'Linha junta e sem pressa: o United só ganha jogo apertado quando a gente se abre.', 'Laterais sobem um de cada vez; o outro fecha por dentro.']],
    ['⚙️', 'Meio-campo', ['Bola no chão e posse: quem tem a bola não leva gol.', `O ${nm(A.c)} sofre ${dec(A.gc, A.j)} gols por jogo: chute de fora quando tiver espaço.`, 'Falta tática no meio para cortar contra-ataque, mas sem cartão bobo.']],
    ['⚽', 'Ataque', [`O goleiro deles (${pn(goleiroTitular(A))}) sofre ${dec(A.P.find(p => p.p === goleiroTitular(A))?.gs || A.gc, A.P.find(p => p.p === goleiroTitular(A))?.gkj || A.j)} gols por jogo: finalizar sempre.`, 'Pressionar a saída de bola deles nos primeiros 10 minutos.', 'Rebote é gol: sempre alguém chegando na área.']],
  ];
  $('#app').innerHTML = `<div class="hero"><div><h1>🏆 Preleção · ${esc(f.titulo)}</h1><div class="muted">${esc(nm(N.c))} × ${esc(nm(A.c))}${jogo ? ` · ${esc(fmtDate(jogo.date))} às ${esc(jogo.time)} · Centro da Coroa` : ''}</div></div></div>
    <div class="card sec vs-plano"><h2>O que a gente sabe deles</h2><ol>
      <li>Contra eles neste semestre: <b>${v}V ${h2h.length - v - d}E ${d}D</b>. O último foi <b>${gp(h2h[h2h.length - 1], N.c)} × ${gc(h2h[h2h.length - 1], N.c)}</b> para ${gp(h2h[h2h.length - 1], N.c) > gc(h2h[h2h.length - 1], N.c) ? 'nós' : 'eles'}.</li>
      <li>Em jogo apertado o ${esc(nm(A.c))} quase não perde (${av}V ${ae}E ${ad}D em jogos decididos por 1 gol ou empate). <b>Jogo truncado é o jogo deles.</b></li>
      <li>Quando perdem, desabam: sofreram em média ${dec(comoPerdemN(A).gc, comoPerdemN(A).n)} gols nas derrotas. <b>Se a gente fizer o primeiro, eles abrem.</b></li>
      <li>Quem faz gol do lado deles: ${art.slice(0, 4).map(p => `<b>${esc(pn(p.p))}</b> ${p.g}`).join(', ')}.${rec[0] ? ` Nos últimos 5 jogos, o mais quente é <b>${esc(pn(rec[0][0]))}</b> (${rec[0][1]}).` : ''}</li>
      <li>A gente chega melhor: últimos 5 jogos <b>${ult5(N).join(' ')}</b> contra <b>${ult5(A).join(' ')}</b> deles.</li>
    </ol></div>
    <div class="card sec"><h2>🕵️ Os perigosos do ${esc(nm(A.c))}</h2>${fichas(N, A, f)}</div>
    <div class="grid g2 sec">${setor.map(([i, t, l]) => `<div class="card"><h2>${i} ${t}</h2><ul class="vs-ck">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
    <div class="card sec"><h2>🥅 Pênaltis</h2><p class="small">Empate leva aos pênaltis. Os batedores são definidos antes do jogo pelo coordenador.</p>${guiaPenaltis('batedor')}</div>
    <div class="card sec"><h2>✅ No dia</h2><ul class="vs-ck"><li>Chegar 30 minutos antes para aquecer junto.</li><li>Quem não puder ir, avise o coordenador até sexta.</li><li>Hidratar no intervalo; os últimos 10 minutos decidem final.</li><li>Jogar junto e com a cabeça no lugar: cartão bobo em final custa caro.</li></ul></div>
    <div class="sec"><button class="btn" id="prShare">📤 Mandar no grupo do City</button></div>`;
  $('#prShare').onclick = async () => { const url = location.origin + location.pathname + '#/prelecao', t = `Preleção da final: ${nm(N.c)} × ${nm(A.c)}. Leiam antes de sábado! 🏆\n${url}`;
    try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(t); $('#prShare').textContent = '✅ Link copiado'; } catch { prompt('Copie:', t); } };
};
const goleiroTitular = R => (R.P.filter(p => p.gkj).sort((a, b) => b.gkj - a.gkj)[0] || {}).p || '';
const comoPerdemN = A => { const der = A.ms.filter(m => gp(m, A.c) < gc(m, A.c)); return { n: der.length || 1, gc: der.reduce((t, m) => t + gc(m, A.c), 0) }; };

const origMais = PAGES.mais;
PAGES.mais = (...a) => {
  origMais(...a);
  if (!MOSTRAR_NO_MENU) return;
  document.querySelector('#app .hero')?.insertAdjacentHTML('afterend', `<div class="menu sec"><a class="menu__i" href="#/vestiario"><i>🔒</i><span>Vestiário do Thadeo<small>Coordenador: análise completa das duas finais</small></span><b>›</b></a><a class="menu__i" href="#/prelecao"><i>🏆</i><span>Preleção do City<small>Versão para o time, para mandar no grupo</small></span><b>›</b></a></div>`);
};
PAGES.vestiario = q => {
  const sel = FINAIS.find(f => f.id === q.get('f')) || FINAIS[0];
  $('#app').innerHTML = `<div class="hero"><div><h1>🔒 Vestiário do Thadeo</h1><div class="muted">Página pessoal com a análise das suas duas finais.</div></div>
    <div class="seg">${FINAIS.map(f => `<button class="${f === sel ? 'on' : ''}" data-f="${f.id}">${esc(f.titulo)}</button>`).join('')}</div></div>
    ${painel(sel)}
    <p class="muted small sec">Tudo calculado com os jogos publicados no site (gols sem autor e escalações incompletas ficam de fora). Números ajudam, mas quem conhece o adversário é quem jogou contra ele: use como ponto de partida.</p>`;
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => location.hash = '#/vestiario?f=' + b.dataset.f);
  const bt = $('#vsCopiar'); if (bt) bt.onclick = async () => { const t = $('#vsMsg').textContent;
    try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(t); bt.textContent = '✅ Copiado'; } catch { prompt('Copie o texto:', t); } };
};
})();
