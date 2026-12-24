/* Avisos da liga: texto dos comunicados oficiais (artes enviadas no grupo). As artes não são publicadas aqui
   porque trazem o logo e o mascote oficiais. Para incluir um aviso novo, acrescente um item em AVISOS. */
(() => {
const B = window.BG;
const { $, esc, fmtDate, PAGES } = B;
const P = B.D.P || {};
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// liga um apelido ao cadastro só quando há um único jogador com esse nome
// "Greco - Jose Carlos" só liga se o complemento bater com o nome completo informado (evita ligar o Serginho errado)
const idx = {}; for (const [id, n] of Object.entries(P)) { const [ap, ...resto] = String(n).split(/\s+[-–]\s+/); (idx[norm(ap)] ||= []).push({ id, resto: norm(resto.join(' ')) }); }
const pl = (apelido, nome = '') => {
  const t = esc(apelido), nt = norm(nome).split(' ').filter(Boolean);
  // cada palavra do complemento precisa estar no nome completo (ou bater com uma inicial, como "R." de Ribeiro)
  const bate = x => nt.includes(x) || nt.some(y => y.length === 1 && y === x[0]);
  const l = (idx[norm(apelido)] || []).filter(c => !c.resto ? true : nome && !/goleiro/.test(c.resto) && c.resto.split(' ').filter(x => x.length > 1).every(bate));
  return l.length === 1 ? `<a href="#/jogador/${encodeURIComponent(l[0].id)}">${t}</a>` : t;
};

// ---------- Grande Final 2026-2º sem (finalistas definidos nas semis de 05/12) ----------
const SEM = '2026-2º sem';
const FINAIS = [
  { cat: 'Sênior', a: 'manchester-united-senior', b: 'manchester-city-senior', s3: ['aston-villa-senior', 'everton-senior'] },
  { cat: 'Master', a: 'tottenham-master', b: 'arsenal-master', s3: ['chelsea-master-2', 'burnley-master'] },
];
// depois do jogo, o aviso passa a mostrar os campeões
const resultadoFinais = () => {
  const l = FINAIS.map(f => (B.champions || []).find(r => r.season === SEM && r.cat === f.cat && r.champ && r.match)).filter(Boolean);
  return l.map(r => { const emCasa = r.match.home === r.champ, g = emCasa ? [r.match.hs, r.match.as] : [r.match.as, r.match.hs];
    return `${r.cat}: ${B.curto(B.cname(r.champ))} campeão, ${g[0]} × ${g[1]} no ${B.curto(B.cname(r.vice))}${r.match.pen ? ' (pênaltis)' : ''}.`; }).join(' ');
};
const finalCorpo = () => {
  const { badge, cname, matches, plink, matchRow } = B;
  const SU = B.D.SU || {};
  const ms = matches.filter(m => m.season === SEM && m.fin);
  const camp = t => { let v = 0, e = 0, d = 0, gp = 0, gc = 0; for (const m of ms) { if (m.home !== t && m.away !== t) continue; const h = m.home === t, a = h ? m.hs : m.as, b = h ? m.as : m.hs; gp += a; gc += b; a > b ? v++ : a === b ? e++ : d++; } return { v, e, d, gp, gc, j: v + e + d }; };
  const contar = (t, filtro) => { const c = {}; for (const m of ms) { if (m.home !== t && m.away !== t) continue; for (const [p, lado] of filtro(m)) if (p && (lado === 'h') === (m.home === t)) c[p] = (c[p] || 0) + 1; } return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 3); };
  const gols = t => contar(t, m => (m.ev || []).filter(e => e[0] === 'G' || e[0] === 'P').map(e => [e[2], e[1]]));
  const dest = t => contar(t, m => SU[m.id] && SU[m.id][2] ? [[SU[m.id][2], SU[m.id][1]]] : []);
  const lista = (l, un) => l.length ? l.map(([p, n]) => `${plink(p)} <span class="muted">${n} ${n > 1 ? un[1] : un[0]}</span>`).join('<br>') : '<span class="muted">–</span>';
  const lado = t => { const c = camp(t); return `<div class="fin-t"><div class="fin-esc">${badge(t)}</div><b>${esc(cname(t))}</b>
      <div class="muted small">${c.v}V ${c.e}E ${c.d}D · ${c.gp} gols pró, ${c.gc} contra</div>
      <div class="fin-l"><div class="muted small">Artilheiros no semestre</div>${lista(gols(t), ['gol', 'gols'])}</div>
      <div class="fin-l"><div class="muted small">Destaques nas súmulas</div>${lista(dest(t), ['vez', 'vezes'])}</div></div>`; };
  const bloco = f => {
    const conf = ms.filter(m => [m.home, m.away].includes(f.a) && [m.home, m.away].includes(f.b));
    const jf = matches.find(m => !m.fin && [m.home, m.away].includes(f.a) && [m.home, m.away].includes(f.b) && /fina/i.test(m.comp));
    return `<section class="fin-bloco"><div class="fin-cat">${f.cat}</div>${jf ? `<a class="btn" style="float:right" href="#/jogo/${encodeURIComponent(jf.id)}">⚽ Time em campo</a>` : ''}
      <div class="fin-par">${lado(f.a)}<div class="fin-x">×</div>${lado(f.b)}</div>
      <div class="muted small" style="margin:8px 0 4px">Confrontos no semestre</div>${conf.map(m => matchRow(m)).join('')}
      <div class="muted small" style="margin-top:8px">Disputa de 3º lugar: <b>${esc(cname(f.s3[0]))} × ${esc(cname(f.s3[1]))}</b></div></section>`;
  };
  return `<a href="img/final-2026.png" download="Grande Final Bagaco 2026.png"><img src="img/final-2026.png" alt="Arte da Grande Final" class="fin-arte"></a>
    <div class="fin-bts"><a class="btn" href="img/final-2026.png" download="Grande Final Bagaco 2026.png">⬇️ Baixar a arte</a>
    <button class="btn" id="fin-share">📤 Compartilhar</button></div>
    <dl class="av-dl"><dt>Data</dt><dd>Sábado, 12/12/2026: 10:30 final Master, 12:00 final Sênior, 13:30 3º lugar Master, 15:00 3º lugar Sênior</dd><dt>Local</dt><dd>CDC Centro da Coroa – Rua José Bernardo Pinto, 1324, Vila Guilherme</dd>
    <dt>Regra</dt><dd>Final e 3º lugar sem vantagem: empate vai para os pênaltis.</dd></dl>
    ${FINAIS.map(bloco).join('')}
    <p class="muted small">Como chegaram: na Sênior, Man. United 3 × 1 Aston Villa e Man. City 3 × 0 Everton; na Master, Tottenham 1 × 1 Chelsea (passou pelo empate, como melhor colocado do 3º turno) e Arsenal 2 × 1 Burnley. Veja também <a href="#/cartoes">Suspensos e pendurados</a>.</p>`;
};
document.addEventListener('click', async e => {
  if (e.target.id !== 'fin-share') return;
  try { const blob = await fetch('img/final-2026.png').then(r => r.blob()); const file = new File([blob], 'Grande Final Bagaco 2026.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: 'Grande Final da Turma do Bagaço – sábado, 12/12' });
    else window.open('img/final-2026.png', '_blank');
  } catch (err) { if (err.name !== 'AbortError') location.href = 'img/final-2026.png'; }   // cancelar não é erro
});

const AVISOS = [
  { id: 'final-2026', ic: '🏆', titulo: 'Grande Final – Campeonato Inglês 2026', data: '2026-12-12', tipo: 'Evento',
    get resumo() { return resultadoFinais() || 'Sênior: Man. United × Man. City. Master: Tottenham × Arsenal.'; },
    corpo: finalCorpo },
  { id: 'festa-2026', ic: '🎉', titulo: 'Festa da Turma do Bagaço', data: '2026-12-05', tipo: 'Evento',
    resumo: 'A maior confraternização da Turma do Bagaço, numa noite de azul e branco.',
    corpo: () => `<dl class="av-dl">
      <dt>Data</dt><dd>Sábado, 05/12/2026, das 21h às 2h</dd>
      <dt>Local</dt><dd>Clube Espéria – Av. Santos Dumont, 1313, Santana (estacionamento no local)</dd>
      <dt>Atração</dt><dd>Banda Follow</dd>
      <dt>Incluso</dt><dd>Buffet com comidas e bebidas</dd>
      <dt>Valor</dt><dd>R$ 200,00 por pessoa, parcelado no Bagaço</dd>
      <dt>Traje</dt><dd>Azul e branco</dd></dl>` },
  { id: 'eleicao-2027', ic: '🗳️', titulo: 'Eleição: Diretoria e Conselho do triênio 2027–2029', data: '2026-11-07', tipo: 'Resultado',
    resumo: 'Chapa "Bagaço Evolução 2027" aprovada com 75 votos sim, 2 não e 2 brancos.',
    corpo: () => {
      const tit = [['Edson Rivetti', 'Rivetti', 47], ['Leonardo Luidi Nannini', 'Leo Mineiro', 34], ['Paulo Ricardo Abud Silva', 'Paulinho Love', 29], ['David Staliano Broetto', 'Broetto', 28], ['Ivan Mendes de Brito', 'Ivan', 27], ['Sergio Ricardo T. Ogibowski', 'Serginho', 23], ['Claudionor D\'Amico Filho', 'Claudionor', 19]];
      const sup = [['Jorge Alberto Rodrigues', 'Fraga/Jorge', 17], ['Jose Carlos Greco', 'Greco', 17], ['Moacir Laurentino Passos Jr.', 'Moacir Barba', 16], ['Arthur Oswaldo S. Paranhos', 'Arthur', 15], ['Roberto Benedito de Oliveira', 'Robertinho', 15]];
      const outros = [['Cesar Eduardo Grecco Montagno', 'Cesar Montagno', 11], ['Clovis de Oliveira', 'Clovis', 9], ['Divo Baradel', 'Divo', 5], ['Edson Roberto Ekstein', 'Domecq', 12], ['Elenizio de Jesus', 'Neneu', 9], ['Humberto Guedes Nastari', 'Beto Nastari', 8], ['Joel Cerqueira Chang', 'Joel', 10], ['Lairton Gama das Neves', 'Lairton', 11], ['Olavo Oliveira Diniz', 'Olavo', 7], ['Ricardo Inocencio Pereira', 'Nonô', 14], ['Ricardo Vieira dos Santos', 'Ricardinho Lateral', 12]].sort((a, b) => b[2] - a[2]);
      const tab = l => `<table class="av-t">${l.map(([n, a, v]) => `<tr><td><b>${pl(a, n)}</b><div class="muted small">${esc(n)}</div></td><td class="n"><b>${v}</b> votos</td></tr>`).join('')}</table>`;
      return `<h3>Diretoria Executiva</h3><dl class="av-dl"><dt>Presidente</dt><dd>${pl('Thiago Rivetti')}</dd><dt>Vice-presidente</dt><dd>Nelson Martoni Filho (${pl('Martoni', 'Nelson Martoni Filho')})</dd><dt>Financeiro</dt><dd>Nilton Silva (${pl('Niltinho', 'Nilton Silva')})</dd><dt>Administrativo</dt><dd>Marcos Saqueto (${pl('Saqueto', 'Marcos Saqueto')})</dd></dl>
        <div class="muted small">Votação da chapa: 75 sim, 2 não, 2 brancos.</div>
        <h3>Conselho: 7 titulares eleitos</h3>${tab(tit)}<h3>Conselho: 5 suplentes</h3>${tab(sup)}
        <details><summary class="small">Demais candidatos ao Conselho</summary>${tab(outros)}</details>`;
    } },
  { id: 'diretoria-esportes', ic: '⚽', titulo: 'Diretoria de Esportes 2027–2029', data: '2026-12-04', tipo: 'Comunicado',
    resumo: 'Os 3 diretores de cada categoria. Informações sobre o campeonato e novos convidados: falar com eles.',
    corpo: () => `<div class="grid g3">${[['Sênior', '30 a 45 anos', [['Anderson M. Dias', 'Preto'], ['Felipe P. Benedeti', 'Felipe Ótica'], ['Rodrigo J. Soares', 'Zé Rodrigo']]],
      ['Master', '46 a 60 anos', [['Anderson R. Chaves', 'Boca'], ['Lino M. Pires', 'Lino'], ['Roberto J. da Silva', 'Januário']]],
      ['Super Master', 'acima de 60 anos', [['Nelson M. Filho', 'Martoni'], ['José R. Abdalla', 'Abdalla'], ['Edson Rivetti', 'Rivetti']]]].map(([c, f, l]) =>
      `<div><b>${c}</b> <span class="muted small">${f}</span>${l.map(([n, a]) => `<div class="tl"><span>${pl(a, n)}</span><span class="muted small">${esc(n)}</span></div>`).join('')}</div>`).join('')}</div>` },
  { id: 'inscricoes-2027', ate: '2027', ic: '📝', titulo: 'Inscrições abertas – Campeonato 2027', data: '2026-11-27', tipo: 'Comunicado',
    resumo: 'Quem quiser jogar em 2027 precisa avisar a Diretoria de Esportes.',
    corpo: () => `<p>As inscrições para a temporada de 2027 já começaram, nas categorias <b>Sênior, Master e Super Master</b>. Todo bagaceiro que quiser participar precisa informar a <b>Diretoria de Esportes</b> da sua categoria para garantir o nome na <b>lista de espera</b>.</p>${B.inscricaoAberta ? '<p><a class="btn on" href="#/inscricao">Fazer a inscrição</a></p>' : ''}` },
  { id: 'uniformes', ic: '👕', titulo: 'Ação social: venda dos uniformes', data: '2026-11-27', tipo: 'Ação social',
    resumo: 'Uniforme do seu time por R$ 20,00, e o valor vai para a ação social do Bagaço.',
    corpo: () => `<p>Uniformes de <b>Chelsea, Burnley, Arsenal, West Ham, Newcastle, Tottenham, Aston Villa, Everton, Fulham, Manchester United, Manchester City e Liverpool</b>, por <b>R$ 20,00</b>. O valor vai para a ação social do Bagaço.</p><p>Fale com o coordenador do seu time.</p>` },
  { id: 'patrocinio-2027', ic: '🤝', titulo: 'Seja patrocinador do campeonato 2027', data: '2026-12-03', tipo: 'Patrocínio',
    resumo: 'Divulgue sua empresa no campeonato. Fale com os diretores.',
    corpo: () => `<p>O patrocinador tem:</p><ul><li>banner no site</li><li>divulgação nas redes sociais</li><li>patrocínio na camisa</li><li>backdrop (lona) para as fotos</li><li>faixa no meio do campo</li><li>uma camisa de patrocinador</li><li>logo no Troféu Bagaço</li></ul><p>Fale com os diretores.</p>` },
];
const hoje = B.hoje;
// "ate": fica no topo até o primeiro jogo realizado daquele ano. Depois vêm os próximos eventos, os comunicados e, no fim, os eventos que já passaram
const passou = a => a.tipo === 'Evento' && a.data < hoje();
const noTopo = a => a.ate && !B.matches.some(m => m.fin && m.season.startsWith(a.ate));
const ordem = () => { const grupo = a => noTopo(a) ? 0 : passou(a) ? 3 : a.tipo === 'Evento' ? 1 : 2;
  return [...AVISOS].sort((a, b) => grupo(a) - grupo(b) || (grupo(a) === 1 ? a.data.localeCompare(b.data) : b.data.localeCompare(a.data))); };

PAGES.avisos = q => {
  const sel = q.get('a');
  const l = ordem();
  $('#app').innerHTML = `<div class="hero"><div><div class="muted small"><a href="#/mais">Mais</a> ›</div><h1>📣 Avisos da liga</h1><div class="muted">Comunicados oficiais da Turma do Bagaço, em texto.</div></div></div>
    ${l.map((a, i) => { const fut = a.tipo === 'Evento' && a.data >= hoje(); return `${passou(a) && !(i && passou(l[i - 1])) ? '<h3 class="sec">Já aconteceu</h3>' : ''}<details class="card sec aviso" id="av-${a.id}" ${sel === a.id || (!sel && fut) ? 'open' : ''}><summary><span class="aviso__ic">${a.ic}</span><span><b>${esc(a.titulo)}</b><span class="muted small"> · ${esc(a.tipo)}${passou(a) ? ' · ' + fmtDate(a.data) : fut ? ' · ' + (a.data === hoje() ? '<b>hoje</b>' : fmtDate(a.data)) : ''}</span><br><span class="small">${esc(a.resumo)}</span></span></summary><div class="aviso__c">${a.corpo()}</div></details>`; }).join('')}`;
  if (sel) document.getElementById('av-' + sel)?.scrollIntoView({ block: 'start' });
};
// no Início: chamada para o próximo evento (até 10 dias antes)
const home = PAGES.home;
PAGES.home = (...args) => {
  home(...args);
  const h = hoje(), lim = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
  const ev = AVISOS.filter(a => a.tipo === 'Evento' && a.data >= h && a.data <= lim).sort((a, b) => a.data.localeCompare(b.data))[0];
  const alvo = document.querySelector('#app .placar');
  if (ev && alvo) alvo.insertAdjacentHTML('beforebegin', `<a class="aviso-faixa" href="#/avisos?a=${ev.id}">${ev.ic} <b>${esc(ev.titulo)}</b> · ${ev.data === h ? 'hoje' : fmtDate(ev.data)} <span>ver detalhes ›</span></a>`);
};
B.AVISOS = AVISOS; B.avisosEmOrdem = ordem;
})();
