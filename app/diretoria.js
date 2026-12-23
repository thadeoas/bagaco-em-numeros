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
// Diretoria de Esportes do triênio 2027–2029 (comunicado oficial da liga), por categoria
const DIR_ESP = { 'Sênior': ['Preto', 'Felipe Ótica', 'Zé Rodrigo'], 'Master': ['Boca', 'Lino', 'Januário'], 'Super Master': ['Martoni', 'Abdalla', 'Rivetti'] };
// Coordenadores dos times do 2º semestre de 2026: também avaliam. Preencher o nome de cada um (vazio = não aparece).
const COORD_2026 = {   // tirado das súmulas do 2º semestre de 2026 (coordenador de cada time em cada jogo)
  'aston-villa-senior': 'Zé Rodrigo', 'everton-senior': 'Boca', 'fulham-senior': 'Deba', 'liverpool-senior-2': 'Lino', 'manchester-city-senior': 'Thadeo', 'manchester-united-senior': 'Alemão',
  'arsenal-master': 'Paulão Louzada', 'burnley-master': 'Fraga', 'chelsea-master-2': 'Marcel', 'newcastle-master': 'Maradona', 'tottenham-master': 'Beto Nastari', 'west-ham-master': 'Dennis Brocador',
};
// A nota do coordenador para atleta do próprio time (3+ jogos por ele no semestre) vale metade, para não puxar a favor dos seus
const PESO_PROPRIO = 0.5;
// Modo FIFA: formações (x, y em % do campo; o próprio gol embaixo)
const FS = (r, x, y) => ({ r, x, y });
const DEF4 = [FS('LAT', 13, 64), FS('ZAG', 36, 71), FS('ZAG', 64, 71), FS('LAT', 87, 64)];
const FORM = {
  '4-4-2': [FS('GOL', 50, 93), ...DEF4, FS('MEI', 13, 40), FS('VOL', 37, 47), FS('VOL', 63, 47), FS('MEI', 87, 40), FS('ATA', 35, 19), FS('ATA', 65, 19)],
  '4-3-3': [FS('GOL', 50, 93), ...DEF4, FS('VOL', 50, 50), FS('MEI', 27, 38), FS('MEI', 73, 38), FS('ATA', 15, 21), FS('ATA', 50, 15), FS('ATA', 85, 21)],
  '4-2-3-1': [FS('GOL', 50, 93), ...DEF4, FS('VOL', 35, 50), FS('VOL', 65, 50), FS('MEI', 15, 33), FS('MEI', 50, 32), FS('MEI', 85, 33), FS('ATA', 50, 14)],
  '3-5-2': [FS('GOL', 50, 93), FS('ZAG', 24, 70), FS('ZAG', 50, 72), FS('ZAG', 76, 70), FS('LAT', 12, 46), FS('VOL', 35, 52), FS('VOL', 65, 52), FS('LAT', 88, 46), FS('MEI', 50, 33), FS('ATA', 35, 17), FS('ATA', 65, 17)],
  '4-5-1': [FS('GOL', 50, 93), ...DEF4, FS('MEI', 13, 38), FS('VOL', 33, 49), FS('MEI', 50, 35), FS('VOL', 67, 49), FS('MEI', 87, 38), FS('ATA', 50, 15)],
};
let CAMPO_SEL = null, CAMPO_JUNTOS = null, MESA_SEL = null, MESA_TV = false; const MESA_REF = {};   // jogador tocado no modo FIFA e jogos juntos de cada dupla (só na memória)
const COORD_DE = Object.fromEntries(Object.entries(COORD_2026).filter(([, n]) => n).map(([c, n]) => [n.toLowerCase(), c]));
const ELENCO_ATUAL = (() => { const o = {}; for (const m of matches) if (m.fin && m.season === B.seasons[0]) for (const [c, list] of [[m.home, m.hl], [m.away, m.al]]) for (const [p] of list) o[p + '|' + c] = (o[p + '|' + c] || 0) + 1; return o; })();
const pesoAval = (quem, p) => { const c = COORD_DE[String(quem).toLowerCase()]; return c && (ELENCO_ATUAL[p + '|' + c] || 0) >= 3 ? PESO_PROPRIO : 1; };
const carregar = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; } };
// ---------- Diretoria compartilhada: cada ajuste vira uma "chave" guardada numa planilha Google (Apps Script) ----------
// Vale a última alteração de cada chave (atleta, avaliador, categoria...), então duas pessoas mexendo em coisas diferentes não se atropelam.
const NUVEM_K = 'bagaco-diretoria-nuvem';
const nuvem = (() => { try { return JSON.parse(localStorage.getItem(NUVEM_K)) || {}; } catch { return {}; } })();
nuvem.ts ||= {}; nuvem.base ||= {};
let ultimoPuxar = 0;   // só na memória: ao abrir o app de novo, sempre busca a planilha
const salvarNuvemCfg = () => { try { localStorage.setItem(NUVEM_K, JSON.stringify(nuvem)); } catch {} };
const GERAIS = ['draft', 'hist', 'campo', 'coord', 'cfg', 'incluir', 'novos', 'removidos', 'fix', 'regras', 'final'];
const chaves = st => {
  const o = {};
  for (const grupo of ['aj', 'times', 'versoes']) for (const [k, v] of Object.entries(st[grupo] || {})) o[grupo + '|' + k] = JSON.stringify(v);
  // cada nota é uma chave (avaliador + atleta): dois aparelhos do mesmo diretor não apagam as notas um do outro
  for (const [quem, n] of Object.entries(st.notas || {})) for (const [p, v] of Object.entries(n || {})) if (v != null) o['n|' + quem + '|' + p] = JSON.stringify(v);
  for (const [quem, n] of Object.entries(st.esp || {})) for (const [p, v] of Object.entries(n || {})) if (v) o['e|' + quem + '|' + p] = '1';
  for (const g of GERAIS) if (st[g] != null) o[g] = JSON.stringify(st[g]);
  return o;
};
const aplicar = (st, k, v) => {
  if (k.startsWith('e|')) { const [, quem, p] = k.split('|'); const n = (st.esp ||= {})[quem] ||= {}; if (v == null) delete n[p]; else n[p] = 1; return; }
  if (k.startsWith('n|')) { const [, quem, p] = k.split('|'); const n = (st.notas ||= {})[quem] ||= {}; if (v == null) delete n[p]; else n[p] = v; return; }
  // formato antigo (todas as notas de um avaliador numa chave só): junta, nunca apaga
  if (k.startsWith('notas|')) { if (v) Object.assign((st.notas ||= {})[k.slice(6)] ||= {}, v); return; }
  const [a, b] = k.split('|'); if (b != null) { st[a] ||= {}; if (v == null) delete st[a][b]; else st[a][b] = v; } else if (v == null) delete st[a]; else st[a] = v; };
let fila = nuvem.fila || {}, timer = null;
const guardarFila = () => { nuvem.fila = fila; salvarNuvemCfg(); };
const status = t => { nuvem.msg = t; salvarNuvemCfg(); const el = document.getElementById('nuvemStatus'); if (el) el.textContent = t; const n2 = document.getElementById('notaSalvo'); if (n2) n2.textContent = /^Salvo/.test(t) ? '✓ ' + t : /^Sem conex/.test(t) ? '⏳ Sem internet: a nota está guardada no aparelho e vai quando a conexão voltar' : ''; };
const enviar = async () => {
  timer = null; const ops = Object.values(fila); if (!ops.length || !nuvem.url) return; fila = {};
  try {
    const r = await fetch(nuvem.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pin: nuvem.pin, autor: carregar().eu || '', ops }) });
    const j = await r.json(); if (!j.ok) throw new Error(j.erro || 'recusado');
    guardarFila(); status('Salvo para todos às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  } catch (e) { for (const o of ops) fila[o.k] ||= o; guardarFila(); status('Sem conexão com a planilha: ' + e.message + '. Tenta de novo na próxima alteração.'); }
};
const salvar = st => {
  try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch {}
  if (!nuvem.url) return;
  const atual = chaves(st), agora = Date.now();
  for (const k of new Set([...Object.keys(atual), ...Object.keys(nuvem.base)])) {
    if (atual[k] === nuvem.base[k]) continue;
    if (k.startsWith('notas|')) { delete nuvem.base[k]; continue; }
    fila[k] = { k, v: atual[k] == null ? null : JSON.parse(atual[k]), ts: agora };
    nuvem.ts[k] = agora; if (atual[k] == null) delete nuvem.base[k]; else nuvem.base[k] = atual[k];
  }
  guardarFila(); clearTimeout(timer); timer = setTimeout(enviar, 1200);
  const n2 = document.getElementById('notaSalvo'); if (n2) n2.textContent = '⏳ enviando para a planilha…';
};
let puxando = false;
const puxar = async aoMudar => {
  if (!nuvem.url || puxando) return; puxando = true;
  try {
    const r = await fetch(nuvem.url + (nuvem.url.includes('?') ? '&' : '?') + 'pin=' + encodeURIComponent(nuvem.pin || ''));
    const j = await r.json(); if (!j.ok) throw new Error(j.erro || 'recusado');
    const st = carregar(); let mudou = false;
    for (const [k, { v, ts }] of Object.entries(j.dados || {})) {
      if ((nuvem.ts[k] || 0) >= ts) continue;
      aplicar(st, k, v); nuvem.ts[k] = ts; if (v == null) delete nuvem.base[k]; else nuvem.base[k] = JSON.stringify(v); mudou = true;
    }
    // primeira vez neste aparelho: o que só existe aqui sobe para a planilha
    if (!nuvem.primeira) { nuvem.primeira = 1; try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch {} salvar(st); }
    else if (mudou) { try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch {} }
    ultimoPuxar = Date.now(); status('Atualizado com a Diretoria às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    if (mudou && aoMudar) aoMudar();
  } catch (e) { status('Não consegui ler a planilha: ' + e.message); }
  puxando = false;
};
document.addEventListener('submit', e => {
  if (e.target.id !== 'fnuvem') return; e.preventDefault();
  const f = new FormData(e.target), url = (f.get('url') || '').trim(), pin = (f.get('pin') || '').trim();
  if (!/^https:\/\/script\.google\.com\/.+\/exec/.test(url)) { alert('O endereço deve ser o do app da planilha, começando com https://script.google.com e terminando em /exec.'); return; }
  Object.assign(nuvem, { url, pin, primeira: 0 }); ultimoPuxar = 0; salvarNuvemCfg();
  status('Conectando…'); puxar(() => PAGES.diretoria(new URLSearchParams(location.hash.split('?')[1] || '')));
});
document.addEventListener('click', e => {
  if (e.target.id === 'nuvemSync') { ultimoPuxar = 0; puxar(() => PAGES.diretoria(new URLSearchParams(location.hash.split('?')[1] || ''))); if (Object.keys(fila).length) enviar(); }
  if (e.target.id === 'nuvemOff' && confirm('Desligar a planilha neste aparelho? Os ajustes continuam salvos aqui e na planilha.')) { for (const k of Object.keys(nuvem)) delete nuvem[k]; nuvem.ts = {}; nuvem.base = {}; salvarNuvemCfg(); PAGES.diretoria(new URLSearchParams(location.hash.split('?')[1] || '')); }
});
window.addEventListener('online', () => { if (Object.keys(fila).length) enviar(); });
if (Object.keys(fila).length) setTimeout(enviar, 3000);   // ficou algo sem enviar da última vez
const idadeEm = (p, ref = '2027-02') => {
  const i = F[p] || {};
  if (i.n) { const [a, m] = i.n.split('-').map(Number), [ra, rm] = ref.split('-').map(Number); return ra - a - (rm < m ? 1 : 0); }
  return i.i || null;
};
const SUMULAS = B.D.SU || {};   // leituras das súmulas: jogo → [destaque escrito, lado, id do destaque, árbitro, assistentes]
const POSN = { g: 'Goleiro', d: 'Defesa', m: 'Meio', a: 'Ataque' };
// posições salvas para todos (app/posicoes.js, montado a partir do arquivo que a Diretoria exporta)
const POS_SALVAS = window.BAGACO_POS || {};
// atletas novos (ainda sem jogos no site), cadastrados pela Diretoria
const NOVOS_SALVOS = window.BAGACO_NOVOS || [];
const FORA_SALVOS = new Set(window.BAGACO_FORA || []);
// posição detalhada (Lateral, Zagueiro, Volante…) e se participa em 2027 (sim / nao / duvida), vindos da Diretoria
const POS_DET = window.BAGACO_POSDET || {}, POS_DET2 = window.BAGACO_POSDET2 || {}, PART = window.BAGACO_PART || {};
// posição específica -> grupo usado na nota e no equilíbrio dos times
const DETS = ['Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meia', 'Atacante'];
const DET2POS = { Goleiro: 'g', Zagueiro: 'd', Lateral: 'd', Volante: 'm', Meia: 'm', Atacante: 'a' };
const selDet = (p, k, atual, grupo, vazio) => `<select data-p="${esc(p)}" data-k="${k}">${atual ? '' : `<option value="" selected>${vazio}</option>`}${DETS.map(d => `<option ${d === atual ? 'selected' : ''}>${d}</option>`).join('')}${k === 'det2' && atual ? '<option value="">— nenhuma</option>' : ''}</select>`;
const posTxt = (a, curto) => { const f = x => curto ? x.slice(0, 3).toUpperCase() : x; const um = a.det || POSN[a.pos1], dois = a.det2 || (a.pos2 ? POSN[a.pos2] : ''); return f(um) + (dois ? '/' + f(dois) : ''); };
const PARTN = { sim: '✅ Sim', nao: '❌ Não', duvida: '❓ Dúvida' };
// peso de gols / aproveitamento / participação na nota, conforme a posição principal
const PESOS = { d: [0.1, 0.55, 0.35], m: [0.3, 0.4, 0.3], a: [0.45, 0.3, 0.25] };
// foto do atleta (do site oficial) ou as iniciais quando não houver
const ROSTO = window.BAGACO_ROSTO || {};
const foto = p => {
  // recorte só do rosto (scraper/rostos.py), todos do mesmo tamanho; senão a foto original
  const f = ROSTO[p] ? 'rostos/' + ROSTO[p] : F[p]?.f, ini = pname(p).split(/\s+[-–]\s+|\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  return f ? `<img class="av" src="${esc(f)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=\\'av av--i\\'>${esc(ini)}</span>'">` : `<span class="av av--i">${esc(ini)}</span>`;
};
// ordem de exibição do time: goleiro, defesa, meio, ataque
const ORDEM_DET = { Goleiro: 0, Zagueiro: 1, Lateral: 2, Volante: 3, Meia: 4, Atacante: 5 };
const ORDEM_POS = { g: 0, d: 1.5, m: 3.5, a: 5 };
const ordemPos = a => a.goleiro ? 0 : (a.det in ORDEM_DET ? ORDEM_DET[a.det] : ORDEM_POS[a.pos1] ?? 4);
const porPosicao = (x, y) => ordemPos(x) - ordemPos(y) || y.nota - x.nota || x.nome.localeCompare(y.nome);
const dec1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

// ---------- Atletas: quem jogou em 2026, com números dos últimos 4 semestres ----------
// de onde vem a nota sugerida, em palavras (para a Diretoria conferir)
// sempre do ponto de vista do time: "melhor" = ajuda a ganhar (para goleiro, sofrer menos gols é melhor)
const NIVEL = z => z == null ? 'sem dado' : z >= 0.75 ? 'bem melhor que a média' : z >= 0.25 ? 'melhor que a média' : z > -0.25 ? 'na média' : z > -0.75 ? 'pior que a média' : 'bem pior que a média';
const POSPL = { d: 'defensores', m: 'meio-campistas', a: 'atacantes' };
const porQue = (a, posConfirmada) => {
  if (a.novo || !a.zc) return 'Atleta novo, sem jogos registrados: vale a nota dos avaliadores.';
  const [zs, zg, zd] = a.zc, grp = POSPL[a.pos1] || 'meio-campistas';
  const partes = a.goleiro
    ? [`saldo do time com ele no gol: ${NIVEL(zs)}`, `gols sofridos por jogo: ${NIVEL(zg)} dos goleiros`, `destaques do jogo: ${NIVEL(zd)} dos goleiros`]
    : [`saldo ajustado: ${NIVEL(zs)} da categoria`, `gols por jogo: ${NIVEL(zg)} dos ${grp}`, `destaques do jogo: ${NIVEL(zd)} dos ${grp}`];
  const avisos = [];
  if ((a.nInfo ?? 0) < 15) avisos.push(`só ${a.nInfo || 0} jogos ${a.goleiro ? 'no gol ' : ''}nos últimos 4 semestres: a nota foi puxada para o meio`);
  if (!posConfirmada && !a.goleiro) avisos.push('posição tirada da súmula do site (acerta 7 em 10): confirme na aba Atletas');
  if (a.goleiro) avisos.push('em 3 de cada 10 jogos o site não lista o goleiro, então esses jogos ficam de fora');
  const rk = a.rk ? ` No conjunto fica em ${a.rk}º de ${a.rkN} ${a.goleiro ? 'goleiros' : 'jogadores de linha'} da faixa de idade dele.` : '';
  return partes.join('; ') + '.' + rk + (avisos.length ? ' ⚠️ ' + avisos.join('; ') + '.' : '');
};

function atletas(posAjuste = {}, opts = {}) {
  const ult = opts.semestres || B.seasons.slice(0, 4), ativos = new Set(opts.ativos || []);
  const st = {}, timeJogos = {};
  const pontos = (m, side) => { const r = B.resultFor(m, side); return r === 'V' ? 3 : r === 'E' ? 1 : 0; };
  for (const m of matches) {
    if (!m.fin || !ult.includes(m.season)) continue;
    for (const [side, club] of [['h', m.home], ['a', m.away]]) (timeJogos[club + '|' + m.season] ||= []).push({ m, side });
    for (const [side, list] of [['h', m.hl], ['a', m.al]]) for (const [p, , pos, , gsx] of list) {
      const o = st[p] ||= { p, j: 0, pts: 0, g: 0, gk: 0, gs: 0, gkj: 0, dest: 0, jSU: 0, sems: new Set(), gkCat: {}, pc: {}, jogos: [] };
      const su = SUMULAS[m.id]; if (su) { o.jSU++; if (su[2] === p) o.dest++; }   // destaque (melhor em campo) da súmula
      o.jogos.push({ m, side, club: side === 'h' ? m.home : m.away });
      if (pos === 'g') { o.gkj++; o.gs += gsx != null ? gsx : side === 'h' ? m.as : m.hs; }
      o.j++; o.sems.add(m.season); if (pos) o.pc[pos] = (o.pc[pos] || 0) + 1; if (pos === 'g') { o.gk++; if (m.season.startsWith('2026')) o.gkCat[m.cat] = (o.gkCat[m.cat] || 0) + 1; }
      const r = B.resultFor(m, side); o.pts += r === 'V' ? 3 : r === 'E' ? 1 : 0;
      // participantes: quem jogou no semestre atual (2026-2º sem) + quem a Diretoria reincluiu
      if (!opts.ativos && (m.season === B.seasons[0] || (opts.extra && opts.extra.has(p)))) ativos.add(p);
    }
    for (const [k, , p] of m.ev) if (p && st[p] && (k === 'G' || k === 'P')) st[p].g++;
  }
  const SALD = saldoAjustado(ult);   // saldo de gols ajustado pelo adversário, mesmos semestres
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
    const gsj = o.gkj ? (o.gs + 8 * 1.8) / (o.gkj + 8) : 9;   // goleiro: começa como se tivesse 8 jogos na média da liga (amostra pequena não vira nota extrema)
    const posAuto = o.gk > o.j / 2 ? 'g' : (Object.entries(o.pc).filter(([k]) => k !== 'g').sort((a, b) => b[1] - a[1])[0]?.[0] || 'm');
    const salvo = posAjuste[p] || POS_SALVAS[p] || [];
    const pos1 = salvo[0] || posAuto, pos2 = salvo[1] || '';
    return { p, nome: B.pcurto(p), idade: idadeEm(p), g: o.g, gs: o.gs, gkj: o.gkj, dest: o.dest, jSU: o.jSU, destpj: o.jSU ? (o.dest + 0.5) / (o.jSU + 15) : null, sal: SALD.w[p] ?? 0, sems, j: o.j, porSem: o.j / sems, gpj: o.g / (o.j + 3), aprov: (o.pts + 4.5) / (3 * (o.j + 3)), impacto, gsj, posAuto, pos1, pos2, goleiro: pos1 === 'g', gkCat };
  });
  // nota automática 1 a 5 (testada na aba Testes): média de saldo ajustado + gols por jogo + destaques das súmulas,
  // cada um padronizado dentro do grupo; goleiro usa gols sofridos no lugar de gols marcados. Presença e total de jogos não entram.
  const grupos = opts.grupoUnico ? [lista] : LIGAS.map(L => lista.filter(a => (a.goleiro && a.gkCat ? a.gkCat : catPorIdade(a.idade)) === L.cat));
  for (const grupo of grupos) {
    const pct = (k, a) => grupo.filter(x => x[k] < a[k]).length / Math.max(1, grupo.length - 1);
    for (const tipo of [false, true]) {
      const g = grupo.filter(a => a.goleiro === tipo); if (!g.length) continue;
      const zf = fn => { const v = g.map(fn).filter(x => x != null), mu = v.reduce((x, y) => x + y, 0) / (v.length || 1), sd = Math.sqrt(v.reduce((x, y) => x + (y - mu) ** 2, 0) / (v.length || 1)) || 1; return a => { const x = fn(a); return x == null ? null : (x - mu) / sd; }; };
      // gols por jogo comparados só com quem joga na mesma posição (lateral com lateral, atacante com atacante)
      const zGols = tipo ? zf(a => a.gkj ? -a.gsj : null) : (() => { const porPos = {}; for (const k of ['d', 'm', 'a']) porPos[k] = (() => { const gg = g.filter(x => x.pos1 === k && x.j); const v = gg.map(x => x.gpj), mu = v.reduce((x, y) => x + y, 0) / (v.length || 1), sd = Math.sqrt(v.reduce((x, y) => x + (y - mu) ** 2, 0) / (v.length || 1)) || 1; return a => a.j ? (a.gpj - mu) / sd : null; })(); return a => (porPos[a.pos1] || porPos.m)(a); })();
      // destaques também comparados dentro da mesma posição (atacante é destaque mais vezes que defensor)
      const zDest = tipo ? zf(a => a.destpj) : (() => { const porPos = {}; for (const k of ['d', 'm', 'a']) porPos[k] = (() => { const gg = g.filter(x => x.pos1 === k && x.destpj != null); const v = gg.map(x => x.destpj), mu = v.reduce((x, y) => x + y, 0) / (v.length || 1), sd = Math.sqrt(v.reduce((x, y) => x + (y - mu) ** 2, 0) / (v.length || 1)) || 1; return a => a.destpj == null ? null : (a.destpj - mu) / sd; })(); return a => (porPos[a.pos1] || porPos.m)(a); })();
      const zs = [zf(a => a.j ? a.sal : null), zGols, zDest];
      // quem tem poucos jogos fica mais perto do meio até provar o nível (com 8 jogos conta metade; com 40, ~83%)
      for (const a of g) { a.zc = zs.map(z => z(a)); const v = a.zc.filter(x => x != null), n = tipo ? a.gkj : a.j; a.nInfo = n; a.mq = v.length ? v.reduce((x, y) => x + y, 0) / v.length * n / (n + 8) : null; }
      const com = g.filter(a => a.mq != null);
      // grupo grande: nota pela colocação; grupo pequeno (goleiros): pelo tamanho da diferença para a média, senão 7 goleiros viram 40 a 99 à força
      for (const a of com) { a.rk = 1 + com.filter(x => x.mq > a.mq).length; a.rkN = com.length; }
      for (const a of g) a.score = a.mq == null ? 3 : com.length >= 15 ? 1 + 4 * com.filter(x => x.mq < a.mq).length / Math.max(1, com.length - 1) : Math.max(1, Math.min(5, 3 + 1.3 * a.mq));
    }
    for (const a of grupo) {
      // nota antiga (gols, aproveitamento e presença), guardada só para comparar na aba Testes
      const w = PESOS[a.pos1] || PESOS.m, apr = 0.5 * pct('aprov', a) + 0.5 * pct('impacto', a);
      const gkGrupo = grupo.filter(x => x.goleiro), menosGols = gkGrupo.filter(x => x.gsj > a.gsj).length / Math.max(1, gkGrupo.length - 1);
      a.scoreAntigo = 1 + 4 * (a.goleiro ? 0.5 * menosGols + 0.25 * apr + 0.25 * pct('porSem', a) : w[0] * pct('gpj', a) + w[1] * apr + w[2] * pct('porSem', a));
      a.notaAuto = Math.max(1, Math.min(5, Math.round(a.score)));
    }
  }
  return lista.sort((a, b) => a.nome.localeCompare(b.nome));
}
const catPorIdade = i => LIGAS.find(L => (i ?? 50) <= L.ate).cat;

// ---------- Saldo ajustado (plus-minus ajustado): valor de cada atleta em gols de saldo por jogo ----------
// Para cada jogo: saldo = (média dos valores do mandante − média do visitante) × 11. Acha os valores que melhor explicam
// todos os jogos, puxando para zero quem jogou pouco (λ). Considera adversários e companheiros ao mesmo tempo.
const SALDO_CACHE = {};
function saldoAjustado(sems, lam = 20) {
  const ck = sems.join('|') + '|' + lam; if (SALDO_CACHE[ck]) return SALDO_CACHE[ck];
  const ms = matches.filter(m => m.fin && sems.includes(m.season) && m.hl.length >= 7 && m.al.length >= 7);
  const ids = [...new Set(ms.flatMap(m => [...m.hl, ...m.al].map(x => x[0])).filter(Boolean))], ix = Object.fromEntries(ids.map((p, i) => [p, i]));
  const J = ms.map(m => [m.hl.map(x => ix[x[0]]).filter(x => x != null), m.al.map(x => ix[x[0]]).filter(x => x != null), m.hs - m.as]);
  const w = new Float64Array(ids.length), g = new Float64Array(ids.length);
  for (let it = 0; it < 300; it++) {
    g.fill(0);
    for (const [h, a, d] of J) { let sh = 0, sa = 0; for (const i of h) sh += w[i]; for (const i of a) sa += w[i];
      const e = (sh / h.length - sa / a.length) * 11 - d, kh = e * 11 / h.length, ka = e * 11 / a.length;
      for (const i of h) g[i] += kh; for (const i of a) g[i] -= ka; }
    for (let i = 0; i < w.length; i++) w[i] -= 0.002 * (g[i] + lam * w[i]);
  }
  return SALDO_CACHE[ck] = { w: Object.fromEntries(ids.map((p, i) => [p, w[i]])), n: ms.length };
}

// ---------- Sorteio equilibrado ----------
// posição usada no equilíbrio: a específica quando existe (Zagueiro, Lateral, Volante, Meia, Atacante); senão o grupo
const chavePos = (det, pos) => det && det !== 'Goleiro' ? det : ({ d: 'Defesa', m: 'Meio', a: 'Ataque' })[pos] || '';
const PESOS_EQ = { nota: { n: 10, p: 1 }, ambos: { n: 10, p: 6 }, posicao: { n: 4, p: 15 } };
// a primeira sugestão é igual em todos os aparelhos (senão cada diretor abre times diferentes);
// só o botão "Sortear de novo" usa sorte de verdade
let SORTE_LIVRE = false;
const sorteFixa = () => { let x = 2027; return () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function montar(grupo, nTimes, modo = 'ambos', fixos = {}, regras = []) {
  const sorte = SORTE_LIVRE ? Math.random : sorteFixa();
  const W = PESOS_EQ[modo] || PESOS_EQ.ambos;
  const times = Array.from({ length: nTimes }, () => []);
  // atletas fixados pela Diretoria entram primeiro no time escolhido e não são trocados
  const fixo = new Set();
  for (const a of grupo) { const t = fixos[a.p]; if (t != null && t < nTimes) { times[t].push(a); fixo.add(a.p); } }
  grupo = grupo.filter(a => !fixo.has(a.p));
  // um goleiro por time (os melhores pela nota) nos times que ainda não têm; os que sobrarem ficam para a Diretoria decidir
  const gks = grupo.filter(a => a.goleiro).sort((a, b) => b.nota - a.nota), sobra = [];
  for (const g of gks) { const t = times.find(t => !t.some(a => a.goleiro)); if (t) t.push(g); else sobra.push(g); }
  // linha: distribui POSIÇÃO POR POSIÇÃO (todos os zagueiros, depois os laterais...), cada atleta indo
  // para o time que tem menos gente daquela posição e, no empate, a menor soma de notas
  const linha = grupo.filter(a => !a.goleiro);
  const porChave = {}; for (const a of linha) (porChave[chavePos(a.det, a.pos1)] ||= []).push(a);
  const soma = t => t.reduce((s, a) => s + a.nota, 0);
  for (const k of Object.keys(porChave).sort((x, y) => porChave[y].length - porChave[x].length))
    for (const a of porChave[k].sort((x, y) => y.nota - x.nota)) {
      const alvo = [...times].sort((x, y) => (a.espinha ? x.filter(b => b.espinha).length - y.filter(b => b.espinha).length : 0) || x.filter(b => chavePos(b.det, b.pos1) === k).length - y.filter(b => chavePos(b.det, b.pos1) === k).length || x.length - y.length || soma(x) - soma(y))[0];
      alvo.push(a);
    }
  // troca jogadores de linha entre times enquanto melhora o equilíbrio
  const chaves = [...new Set(linha.map(a => chavePos(a.det, a.pos1)))];
  const noG = new Set([...times.flat(), ...sobra].map(a => a.p)); const regrasOk = regras.filter(r => noG.has(r.a) && noG.has(r.b));
  const media = (t, k) => t.reduce((s, a) => s + a[k], 0) / (t.length || 1);
  const variancia = ns => { const mu = ns.reduce((x, y) => x + y, 0) / ns.length; return ns.reduce((x, n) => x + (n - mu) ** 2, 0); };
  const custo = () => {
    const v = k => variancia(times.map(t => media(t, k)));
    // posições: titular conta 1, 2ª posição conta meio (quem joga em duas cobre as duas)
    const cobre = (t, k) => t.reduce((s, a) => s + (chavePos(a.det, a.pos1) === k ? 1 : chavePos(a.det2, a.pos2) === k ? .5 : 0), 0);
    const vp = chaves.reduce((s, k) => s + variancia(times.map(t => cobre(t, k))), 0);
    const vg = ['d', 'm', 'a'].reduce((s, k) => s + variancia(times.map(t => t.filter(a => a.pos1 === k).length)), 0);
    const ve = variancia(times.map(t => t.filter(a => a.espinha).length));
    // regras da Diretoria: juntos no mesmo time / nunca no mesmo time
    const tDe = {}; times.forEach((t, i) => t.forEach(a => tDe[a.p] = i));
    const vr = regrasOk.reduce((s, r) => s + ((tDe[r.a] === tDe[r.b]) === (r.t === 'junto') ? 0 : 1), 0);   // espinhas (jogadores-chave) espalhadas entre os times
    return vr * 200 + ve * 40 + v('nota') * W.n + (vp + vg) * W.p + v('idade') / 4 + v('porSem') / 2 + variancia(times.map(t => t.length)) * 20;
  };
  let melhor = custo();
  for (let it = 0; it < 6000; it++) {
    const i = Math.floor(sorte() * nTimes), j = Math.floor(sorte() * nTimes); if (i === j) continue;
    const ti = times[i].filter(a => !a.goleiro && !fixo.has(a.p)), tj = times[j].filter(a => !a.goleiro && !fixo.has(a.p)); if (!ti.length || !tj.length) continue;
    const a = ti[Math.floor(sorte() * ti.length)], b = tj[Math.floor(sorte() * tj.length)];
    const ia = times[i].indexOf(a), ib = times[j].indexOf(b);
    times[i][ia] = b; times[j][ib] = a;
    const c = custo(); if (c < melhor) melhor = c; else { times[i][ia] = a; times[j][ib] = b; }
  }
  return { times, sobra };
}

// ---------- Nota rápida, desfazer e WhatsApp ----------
const NOTA_PULADOS = new Set(), NOTA_HIST = [];
let NOTA_TECLA = null;
document.addEventListener('keydown', e => {
  if (!NOTA_TECLA || !location.hash.includes('aba=nota') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (/^[1-5]$/.test(e.key)) { e.preventDefault(); NOTA_TECLA(+e.key); } else if (/^e$/i.test(e.key)) { e.preventDefault(); NOTA_TECLA('e'); }
});
const copiarOuCompartilhar = async (txt, bt) => {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(txt); const t = bt.textContent; bt.textContent = '✅ Copiado'; setTimeout(() => bt.textContent = t, 2000); } catch { prompt('Copie o texto:', txt); }
};
const DESF_K = 'bagaco-diretoria-desfazer';
const desfLer = () => { try { return JSON.parse(localStorage.getItem(DESF_K)) || []; } catch { return []; } };
const desfGuardar = (st, rotulo) => { const h = desfLer(); h.push({ rotulo, quando: Date.now(), times: st.times, fix: st.fix || {}, aj: st.aj, regras: st.regras || [] }); try { localStorage.setItem(DESF_K, JSON.stringify(h.slice(-15))); } catch {} };

// ---------- Página ----------
// O item do menu Mais só aparece no aparelho que já abriu a Diretoria pelo link ou ligou a planilha.
// Não é senha: quem tiver o endereço #/diretoria entra.
const DIR_K = 'bagaco-diretoria-menu';
B.ehDiretoria = () => { try { return !!(nuvem.url || localStorage.getItem(DIR_K)); } catch { return !!nuvem.url; } };
PAGES.diretoria = q => {
  try { localStorage.setItem(DIR_K, '1'); } catch {}
  const aba = q.get('aba') || 'mesa', fcat = q.get('cat') || '';
  const filtro = destino => `<div class="seg" style="margin-top:10px">${['', ...LIGAS.map(L => L.cat)].map(c => `<a class="segl ${c === fcat ? 'on' : ''}" href="#/diretoria?${destino ? 'aba=' + destino + '&' : ''}cat=${encodeURIComponent(c)}">${c || 'Todas'}</a>`).join('')}</div>`;
  if (nuvem.url && Date.now() - ultimoPuxar > 15000) puxar(() => { if (location.hash.startsWith('#/diretoria')) PAGES.diretoria(q); });
  const st = carregar(); st.aj ||= {}; st.times ||= {}; st.notas ||= {}; st.cfg ||= {};
  // notas antigas (de antes das avaliações por pessoa) passam a ser deste avaliador
  for (const [p, v] of Object.entries(st.aj)) if (v.nota) { ((st.notas[st.eu || 'Eu']) ||= {})[p] = v.nota; delete v.nota; }
  const eu = st.eu || '';
  const nNotas = k => Object.values(st.notas[k] || {}).filter(v => v > 0).length;
  // diretor rigoroso x generoso: com 3+ avaliadores (15+ notas cada), cada nota pode ser posta na escala comum
  const escala = (() => {
    const stats = {}, todas = [];
    for (const [k, n] of Object.entries(st.notas)) { const v = Object.values(n || {}).filter(x => x > 0); if (v.length >= 15) { const mu = v.reduce((a, b) => a + b, 0) / v.length; stats[k] = { mu, sd: Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / v.length) || 1, n: v.length }; todas.push(...v); } }
    const ok = Object.keys(stats).length >= 3, mu = todas.reduce((a, b) => a + b, 0) / (todas.length || 1), sd = Math.sqrt(todas.reduce((a, b) => a + (b - mu) ** 2, 0) / (todas.length || 1)) || 1;
    return { ok, stats, mu, sd, ativo: ok && st.cfg.normaliza !== false };
  })();
  const ajNota = (k, v) => { const e = escala.stats[k]; return escala.ativo && e ? Math.max(1, Math.min(5, escala.mu + (v - e.mu) / e.sd * escala.sd)) : v; };
  const avaliacoes = p => Object.entries(st.notas).map(([quem, n]) => [quem, n[p]]).filter(([, v]) => v).map(([k, v]) => [k, ajNota(k, v), pesoAval(k, p)]);
  const posAj = Object.fromEntries(Object.entries(st.aj).filter(([, v]) => v.pos1 || v.pos2).map(([p, v]) => [p, [v.pos1, v.pos2]]));
  st.novos ||= [];
  const novos = [...NOVOS_SALVOS.filter(n => !st.novos.some(x => x.id === n.id) && !(st.removidos || []).includes(n.id)), ...st.novos].map(n => ({
    p: 'novo:' + n.id, novo: true, nome: n.nome, idade: n.idade ? +n.idade : null, j: 0, porSem: 0, gpj: 0, aprov: 0, impacto: 0, gsj: 9,
    posAuto: n.pos1, pos1: posAj['novo:' + n.id]?.[0] || n.pos1, pos2: posAj['novo:' + n.id]?.[1] ?? (n.pos2 || ''), gkCat: null, notaAuto: 3, catInicial: n.cat, det1: n.det1 || '', det2: n.det2 || '',
  })).map(a => ({ ...a, goleiro: a.pos1 === 'g' }));
  st.incluir ||= [];
  const base = [...atletas(posAj, { extra: new Set(st.incluir) }), ...novos].sort((a, b) => a.nome.localeCompare(b.nome));
  const lista = base.map(a => {
    const goleiro = a.goleiro;
    // goleiro joga só na categoria em que já é goleiro (Sênior ou Master)
    const fixo = goleiro && a.gkCat;
    const part = st.aj[a.p]?.part || PART[a.p] || (a.novo ? 'sim' : '');
    // quem a Diretoria marcou que NÃO participa fica fora do sorteio (dá para mudar na lista)
    const fora = st.aj[a.p]?.fora ?? (part === 'nao' || FORA_SALVOS.has(a.p));
    return { ...a, goleiro, fixo, part, det: st.aj[a.p]?.det1 || a.det1 || (POS_DET[a.p] && a.pos1 === (POS_SALVAS[a.p] || [])[0] ? POS_DET[a.p] : (a.pos1 === 'g' ? 'Goleiro' : a.pos1 === 'a' ? 'Atacante' : '')), det2: st.aj[a.p]?.det2 ?? a.det2 ?? (POS_DET2[a.p] && DET2POS[POS_DET2[a.p]] === a.pos2 ? POS_DET2[a.p] : (a.pos2 === 'a' ? 'Atacante' : a.pos2 === 'g' ? 'Goleiro' : '')), cat: st.aj[a.p]?.catGk || (fixo ? a.gkCat : st.aj[a.p]?.cat || a.catInicial || catPorIdade(a.idade)), ...(() => { const av = avaliacoes(a.p); return { nAval: av.length, nota: av.length ? av.reduce((s, [, v, w]) => s + v * w, 0) / av.reduce((s, [, , w]) => s + w, 0) : a.notaAuto }; })(), fora };
  });
  // espinha (jogador-chave): vale quando pelo menos metade dos diretores que avaliaram o atleta marcou
  st.esp ||= {};
  for (const a of lista) {
    const marc = Object.keys(st.esp).filter(k => st.esp[k]?.[a.p]), quem = new Set([...marc, ...avaliacoes(a.p).map(x => x[0])]);
    a.nEsp = marc.length; a.espinha = marc.length > 0 && 2 * marc.length >= quem.size;
  }
  const ESP = a => a.espinha ? '<span class="esp" title="Espinha: jogador-chave">🦴</span>' : '';
  const porP = Object.fromEntries(lista.map(a => [a.p, a]));
  const ajusta = (p, k, v) => { (st.aj[p] ||= {})[k] = v; salvar(st); };
  const head0 = `<div class="muted small"><a href="#/mais">Mais</a> ›</div><div class="hero"><div><h1>🧩 Distribuição 2027</h1>
    <div class="muted">Copa Bagaço – Gigantes da América · ferramenta de apoio à Diretoria</div></div>
    <div class="filters"><a class="btn ${aba === 'mesa' ? 'on' : ''}" href="#/diretoria?aba=mesa${fcat ? '&cat=' + encodeURIComponent(fcat) : ''}">Mesa de montagem</a><a class="btn ${aba === 'atletas' ? 'on' : ''}" href="#/diretoria?aba=atletas${fcat ? '&cat=' + encodeURIComponent(fcat) : ''}">1. Atletas</a><a class="btn ${aba === 'nota' ? 'on' : ''}" href="#/diretoria?aba=nota">⭐ Dar notas</a><a class="btn ${aba === 'categorias' ? 'on' : ''}" href="#/diretoria?aba=categorias">2. Categorias</a><a class="btn ${aba === 'times' ? 'on' : ''}" href="#/diretoria?aba=times${fcat ? '&cat=' + encodeURIComponent(fcat) : ''}">3. Times</a><a class="btn ${aba === 'volta' ? 'on' : ''}" href="#/diretoria?aba=volta">4. Chamar de volta</a><a class="btn ${aba === 'ano' ? 'on' : ''}" href="#/diretoria?aba=ano">🏆 2027</a><a class="btn ${aba === 'apres' ? 'on' : ''}" href="#/diretoria?aba=apres">📊 Apresentação</a><a class="btn ${aba === 'teste' ? 'on' : ''}" href="#/diretoria?aba=teste">🧪 Teste</a></div></div>`;
  const nuvemCard = `<details class="card sec nuvem" ${nuvem.url || aba === 'nota' ? '' : 'open'}><summary><b>${nuvem.url ? '☁️ Compartilhado com a Diretoria' : '☁️ Compartilhar com a Diretoria'}</b> <span class="muted small" id="nuvemStatus">${esc(nuvem.url ? nuvem.msg || 'conectado' : 'hoje os ajustes ficam só neste aparelho')}</span></summary>
    <p class="small">Com a planilha da Diretoria ligada, posições, notas de cada avaliador, quem está fora, categorias, times e coordenadores ficam iguais em todos os aparelhos. Cada um continua dando a própria nota; o app faz a média.</p>
    <form id="fnuvem" class="filters"><input name="url" placeholder="Endereço da planilha (termina em /exec)" value="${esc(nuvem.url || '')}" style="flex:1;min-width:220px"><input name="pin" placeholder="Código da Diretoria" value="${esc(nuvem.pin || '')}" style="width:160px"><button class="btn on">${nuvem.url ? 'Salvar' : 'Ligar'}</button>${nuvem.url ? '<button class="btn" type="button" id="nuvemSync">Atualizar agora</button><button class="btn" type="button" id="nuvemOff">Desligar neste aparelho</button>' : ''}</form></details>`;
  const head = head0 + nuvemCard;

  // elencos de uma liga: mantém a montagem salva (tira quem saiu, põe quem chegou no time com menos gente) ou sorteia a primeira
  const garantirTimes = L => {
    const grupo = lista.filter(a => !a.fora && a.cat === L.cat);
    let ids = st.times[L.cat];
    const noGrupo = new Set(grupo.map(a => a.p));
    if (ids && Array.isArray(ids.t) && ids.t.length === L.times.length) {
      const antes = JSON.stringify(ids);
      ids.t = ids.t.map(t => t.filter(p => noGrupo.has(p))); ids.s = (ids.s || []).filter(p => noGrupo.has(p));
      const tem = new Set([...ids.t.flat(), ...ids.s]);
      for (const a of grupo) if (!tem.has(a.p)) { if (a.goleiro && ids.t.every(t => t.some(p => porP[p].goleiro))) ids.s.push(a.p); else (a.goleiro ? ids.t.filter(t => !t.some(p => porP[p].goleiro)) : ids.t).reduce((m, t) => t.length < m.length ? t : m).push(a.p); }
      if (JSON.stringify(ids) !== antes) salvar(st);
    }
    if (!(ids && Array.isArray(ids.t) && ids.t.length === L.times.length)) { const r = montar(grupo, L.times.length, st.cfg.equilibrio, st.fix || {}, st.regras || []); ids = { t: r.times.map(t => t.map(a => a.p)), s: r.sobra.map(a => a.p) }; st.times[L.cat] = ids; salvar(st); }
    return ids;
  };

  // ---------- Mesa de montagem: os times lado a lado, mover arrastando ou tocando, equilíbrio sempre à vista ----------
  if (aba === 'mesa') {
    const L = LIGAS.find(x => x.cat === fcat) || LIGAS[0];
    const ids = garantirTimes(L);
    const forca = a => a.nAval ? a.nota : (a.score ?? a.notaAuto);
    const o99 = v => Math.round(40 + (v - 1) * 14.75);
    const medF = l => l.length ? l.reduce((x, a) => x + forca(a), 0) / l.length : 0;
    const times = ids.t.map(t => t.map(p => porP[p]).filter(Boolean)), sobra = ids.s.map(p => porP[p]).filter(Boolean);
    const medias = times.map(medF), mLiga = medias.reduce((x, y) => x + y, 0) / medias.length;
    const dif = Math.max(...medias) - Math.min(...medias);
    const FAIXA = 0.12;   // até 0,12 de diferença da média da liga (≈2 pontos na escala 40–99) = equilibrado
    // referência neutra: o sorteio do app sem nada fixado
    const grupo = lista.filter(a => !a.fora && a.cat === L.cat);
    const ref = MESA_REF[L.cat + grupo.length] ||= (() => { const r = montar(grupo, L.times.length, st.cfg.equilibrio, {}, st.regras || []); const m = r.times.map(medF); return Math.max(...m) - Math.min(...m); })();
    const estado = dif <= 2 * FAIXA ? ['ok', 'Equilibrado'] : dif <= 4 * FAIXA ? ['meio', 'Quase lá'] : ['ruim', 'Desequilibrado'];
    if (q.get('modo') === 'draft' && sobra.length) estado.splice(0, 2, 'meio', 'Draft em andamento');
    // sugestões de troca: mesma função em campo, sem mexer em quem está fixado, que mais aproximam os times da média
    const varM = ms => ms.reduce((x, m) => x + (m - mLiga) ** 2, 0);
    const funcao = a => a.goleiro ? 'g' : a.pos1;
    const fix = st.fix || {}, sugest = [];
    for (let x = 0; x < times.length; x++) for (let y = x + 1; y < times.length; y++) for (const a of times[x]) for (const b of times[y]) {
      if (funcao(a) !== funcao(b) || fix[a.p] != null || fix[b.p] != null) continue;
      const d = forca(b) - forca(a); if (Math.abs(d) < 0.05) continue;
      const nm = medias.slice(); nm[x] += d / times[x].length; nm[y] -= d / times[y].length;
      const ganho = varM(medias) - varM(nm); if (ganho > 0.0005) sugest.push({ a, b, x, y, ganho, nm });
    }
    sugest.sort((u, v) => v.ganho - u.ganho);
    const usados = new Set(), top = sugest.filter(s2 => { if (usados.has(s2.a.p) || usados.has(s2.b.p)) return false; usados.add(s2.a.p); usados.add(s2.b.p); return true; }).slice(0, 3);
    const contaPos = t => { const c = {}; for (const a of t) { const k = a.goleiro ? 'GOL' : ({ Zagueiro: 'ZAG', Lateral: 'LAT', Volante: 'VOL', Meia: 'MEI', Atacante: 'ATA' })[a.det] || POSN[a.pos1].slice(0, 3).toUpperCase(); c[k] = (c[k] || 0) + 1; } return c; };
    const sel = MESA_SEL && porP[MESA_SEL] ? MESA_SEL : null;
    // ---- draft: rodadas por grupo (espinhas de qualquer posição primeiro), ordem livre, com sugestão de time ----
    const draft = q.get('modo') === 'draft';
    const RODADAS = [['ESP', 'Espinhas'], ['GOL', 'Goleiros'], ['ZAG', 'Zagueiros'], ['LAT', 'Laterais'], ['VOL', 'Volantes'], ['MEI', 'Meias'], ['ATA', 'Atacantes']];
    const posGrupo = a => a.goleiro ? 'GOL' : ({ Zagueiro: 'ZAG', Lateral: 'LAT', Volante: 'VOL', Meia: 'MEI', Atacante: 'ATA' })[a.det] || ({ d: 'ZAG', m: 'MEI', a: 'ATA' })[a.pos1] || 'MEI';
    const grupoDe = a => a.espinha ? 'ESP' : posGrupo(a);
    const restam = k => sobra.filter(a => grupoDe(a) === k);
    const rodAuto = (RODADAS.find(([k]) => restam(k).length) || [null])[0];
    const rod = (st.draft || {})[L.cat] ? rodAuto : (RODADAS.some(([k]) => k === q.get('r')) && restam(q.get('r')).length ? q.get('r') : rodAuto);
    const daRodada = rod ? restam(rod).sort((x, y) => forca(y) - forca(x)) : [];
    // time sugerido: o que tem menos jogadores desse grupo; empate, o mais fraco até agora
    // espinha conta como espinha na rodada das espinhas e pela posição dele nas outras rodadas
    const soma = t => t.reduce((x, a) => x + o99(forca(a)), 0);
    const sugerido = k => { if (!k) return -1; const n = times.map(t => t.filter(a => k === 'ESP' ? a.espinha : posGrupo(a) === k).length);
      return times.map((t, i) => i).sort((x, y) => n[x] - n[y] || times[x].length - times[y].length || soma(times[x]) - soma(times[y]))[0]; };
    // vez de cada time: ordem sorteada no começo, em cobrinha (1-2-3-4-5, 5-4-3-2-1, ...)
    const dr = (st.draft || {})[L.cat];
    const escolhas = dr ? Math.max(0, ids.t.reduce((x, t) => x + t.length, 0) - dr.base) : 0;
    const nT = L.times.length, volta = Math.floor(escolhas / nT), posV = escolhas % nT;
    const vez = dr && Array.isArray(dr.ordem) && dr.ordem.length === nT ? (volta % 2 ? dr.ordem[nT - 1 - posV] : dr.ordem[posV]) : -1;
    const proximos = dr && vez >= 0 ? Array.from({ length: Math.min(nT, sobra.length) }, (_, k) => { const n2 = escolhas + k, v2 = Math.floor(n2 / nT), p2 = n2 % nT; return v2 % 2 ? dr.ordem[nT - 1 - p2] : dr.ordem[p2]; }) : [];
    const coordDe = i => (st.coord || {})[L.cat + '|' + L.times[i]];
    const sug = draft ? (vez >= 0 ? vez : sugerido(rod)) : -1;
    const emDraft = draft && sobra.length > 0;
    const linha = (a, ti) => `<div class="mesa__j ${sel === a.p ? 'on' : ''} ${fix[a.p] === ti ? 'fixo' : ''}" draggable="true" data-mp="${esc(a.p)}" tabindex="0" role="button" aria-label="${esc(a.nome)}, ${o99(forca(a))}">
        <span class="mesa__pos">${a.goleiro ? 'GOL' : esc(posTxt(a, 1).split('/')[0])}</span><span class="mesa__nm">${esc(a.nome.split(/\s+[-–]\s+/)[0])}${a.espinha ? ' <span title="espinha">🦴</span>' : ''}${a.part === 'duvida' ? ' <span title="participação em dúvida">❓</span>' : ''}${fix[a.p] === ti ? ' <span title="fixado neste time">📌</span>' : ''}</span><b class="mesa__ov">${o99(forca(a))}</b>${sel && sel !== a.p && ti >= 0 && !(ids.t[ti] || []).includes(sel) ? `<button class="mesa__trocar" data-mtrocar="${esc(a.p)}" title="Trocar ${esc(porP[sel].nome)} com ${esc(a.nome)}" aria-label="Trocar com ${esc(a.nome)}">⇄</button>` : ''}</div>`;
    const col = (t, i) => { const m = medias[i], dv = m - mLiga, c = contaPos(t), cls = Math.abs(dv) <= FAIXA ? 'ok' : Math.abs(dv) <= 2 * FAIXA ? 'meio' : 'ruim';
      const pct = Math.max(-1, Math.min(1, dv / (4 * FAIXA)));
      return `<section class="mesa__col ${i === sug ? 'mesa__col--sug' : ''}" data-mdrop="${i}" aria-label="${esc(L.times[i])}">${i === sug ? `<div class="mesa__sugt">${vez >= 0 ? 'Vez de escolher' + (coordDe(i) ? ': ' + esc((porP[coordDe(i)]?.nome || pname(coordDe(i))).split(/\s+[-–]\s+/)[0]) : '') : 'Sugestão: próximo vem para cá'}</div>` : ''}
        <header class="mesa__ch">${B.badge(L.times[i])}<b>${esc(L.times[i])}</b>${emDraft ? `<span class="mesa__f" title="Soma da força dos escolhidos até agora">${soma(t)}</span>` : `<span class="mesa__f mesa__f--${cls}">${o99(m)}</span>`}</header>
        <div class="mesa__regua" ${emDraft ? 'hidden' : ''} title="Força comparada à média da liga"><i class="mesa__meio"></i><i class="mesa__ponto mesa__ponto--${cls}" style="left:${50 + pct * 46}%"></i></div>
        <div class="mesa__meta">${t.length} atletas · ${dec1(med(t.filter(a => a.idade), 'idade'))} anos${t.some(a => a.goleiro) ? '' : ' · <b class="neg">sem goleiro</b>'}${t.some(a => a.espinha) ? ` · ${t.filter(a => a.espinha).length} 🦴` : ''}</div>
        <div class="mesa__pc">${['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA'].map(k => `<span class="${c[k] ? '' : 'zero'}">${k} ${c[k] || 0}</span>`).join('')}</div>
        <div class="mesa__lista">${t.sort(porPosicao).map(a => linha(a, i)).join('')}</div>
        ${sel && !t.some(a => a.p === sel) ? `<button class="mesa__aqui" data-mpara="${i}">Mover ${esc(porP[sel].nome.split(/\s+[-–]\s+/)[0])} para cá</button>` : ''}</section>`; };
    const med = (t, k) => t.reduce((x, a) => x + (a[k] || 0), 0) / (t.length || 1);
    const hist = (st.hist || []).filter(h => h.c === L.cat).slice(-12).reverse();
    const ult = desfLer().slice(-1)[0];
    $('#app').innerHTML = head0 + `<div class="mesa ${MESA_TV ? 'mesa--tv' : ''}">
      <div class="mesa__topo"><div class="seg">${LIGAS.map(x => `<a class="segl ${x === L ? 'on' : ''}" href="#/diretoria?aba=mesa&cat=${encodeURIComponent(x.cat)}">${esc(x.cat)}</a>`).join('')}</div>
        <div class="seg">${[['', 'Ajustar times'], ['draft', 'Draft']].map(([k, n]) => `<a class="segl ${(k === 'draft') === draft ? 'on' : ''}" href="#/diretoria?aba=mesa&cat=${encodeURIComponent(L.cat)}${k ? '&modo=' + k : ''}">${n}</a>`).join('')}</div>
        <div class="mesa__bts">${ult ? `<button class="btn" id="mDesf">↩️ Desfazer</button>` : ''}<button class="btn" id="mTv">${MESA_TV ? 'Sair do modo reunião' : '📺 Modo reunião'}</button></div></div>
      ${draft ? `<section class="draft">
        <div class="draft__topo"><b>${sobra.length ? `Faltam ${sobra.length} atletas` : 'Draft concluído: todos os atletas têm time'}</b>
          <button class="btn" id="dComecar">${times.some(t => t.length) ? 'Recomeçar draft' : 'Começar draft'}</button></div>
        <div class="draft__rods">${RODADAS.map(([k, n]) => dr ? `<span class="tab__f ${k === rod ? 'on' : ''} ${restam(k).length ? '' : 'feita'}">${n} <span>${restam(k).length || '✓'}</span></span>` : `<a class="tab__f ${k === rod ? 'on' : ''} ${restam(k).length ? '' : 'feita'}" href="#/diretoria?aba=mesa&cat=${encodeURIComponent(L.cat)}&modo=draft&r=${k}">${n} <span>${restam(k).length || '✓'}</span></a>`).join('')}</div>
        ${rod ? `<div class="draft__lista">${daRodada.map(a => `<div class="draft__j ${sel === a.p ? 'on' : ''}" draggable="true" data-mp="${esc(a.p)}" tabindex="0" role="button">${foto(a.p)}<span><b>${esc(a.nome.split(/\s+[-–]\s+/)[0])}</b><small>${a.goleiro ? 'Goleiro' : esc(posTxt(a))}${a.idade ? ', ' + a.idade + ' anos' : ''}${a.part === 'duvida' ? ', dúvida' : ''}</small></span><b class="draft__ov">${o99(forca(a))}</b></div>`).join('') || '<div class="mesa__vazio">Ninguém nesta rodada.</div>'}</div>` : ''}
        ${vez >= 0 && sobra.length ? `<div class="draft__vez">Vez do <b>${esc(L.times[vez])}</b>${coordDe(vez) ? ` (${esc(porP[coordDe(vez)]?.nome || pname(coordDe(vez)))})` : ''} escolher ${({ ESP: 'uma espinha', GOL: 'um goleiro', ZAG: 'um zagueiro', LAT: 'um lateral', VOL: 'um volante', MEI: 'um meia', ATA: 'um atacante' })[rod] || 'um jogador'}. <span class="muted">Depois: ${proximos.slice(1, 5).map(i => esc(L.times[i])).join(', ')}${escolhas === 0 ? ` · <button class="lnk" id="dOrdem">sortear a ordem de novo</button>` : ''}</span></div>` : ''}
        ${vez < 0 && sug >= 0 && daRodada.length ? `<div class="draft__dica">Sugestão: o próximo vai para o <b>${esc(L.times[sug])}</b> (tem menos ${esc((RODADAS.find(r => r[0] === rod) || ['', ''])[1].toLowerCase())}; no empate, menos jogadores e menor soma de força). A escolha é livre.</div>` : ''}
      </section>` : ''}
      <div class="mesa__eq mesa__eq--${estado[0]}"><div><b>${estado[1]}</b>${emDraft ? `<span>Cada time mostra a soma da força dos escolhidos (${times.map(t => t.length).join(', ')} jogadores). A comparação de equilíbrio aparece quando todos tiverem time.</span></div></div>` : `<span>Diferença entre o time mais forte e o mais fraco: <b>${o99(1 + dif) - 40}</b> ${o99(1 + dif) - 40 === 1 ? 'ponto' : 'pontos'}. ${!(q.get('modo') === 'draft') && o99(1 + ref) - 40 < o99(1 + dif) - 40 ? `Dá para chegar a ${o99(1 + ref) - 40}: veja as trocas sugeridas abaixo.` : ''}</span></div>
        <div class="mesa__leg">Força média de cada time (40 a 99) a partir das notas dos avaliadores; quem ainda não tem nota usa a sugestão pelos números. O ponto na régua mostra o time acima ou abaixo da média da liga.</div></div>`}
      ${sel ? `<div class="mesa__selbar">Escolhido: <b>${esc(porP[sel].nome)}</b> (${o99(forca(porP[sel]))}${porP[sel].nAval ? `, média de ${porP[sel].nAval} avaliador(es)` : ', sugestão pelos números'}).<div class="mesa__porque">${porP[sel].nAval ? '' : 'Por que: '}${porP[sel].nAval ? '' : esc(porQue(porP[sel], !!(POS_SALVAS[sel] || st.aj[sel]?.pos1)))}</div> Toque em "Mover para cá" no time de destino, no ⇄ de quem vai trocar com ele${ids.s.includes(sel) ? '' : ' ou'} ${ids.s.includes(sel) ? '' : `<button class="lnk" data-mpara="s">tirar do time</button>`} · <a href="#/jogador/${encodeURIComponent(sel)}">ver números</a> · <button class="lnk" id="mSolta">cancelar</button></div>` : '<div class="mesa__dica">No computador, arraste o jogador: solte em cima de outro jogador para trocar os dois, ou no espaço livre do time para só mover. No celular, toque no jogador e depois em "Mover para cá" ou no ⇄ de quem vai trocar com ele.</div>'}
      <div class="mesa__grade ${draft ? 'mesa__grade--draft' : ''}">${times.map(col).join('')}
        <section class="mesa__col mesa__col--sobra" data-mdrop="s" ${draft ? 'hidden' : ''}><header class="mesa__ch"><b>Sem time</b><span class="mesa__f">${sobra.length}</span></header>
          <div class="mesa__lista">${sobra.sort(porPosicao).map(a => linha(a, -1)).join('') || '<div class="mesa__vazio">Todos os atletas da liga estão em algum time.</div>'}</div>
          ${sel && !ids.s.includes(sel) ? `<button class="mesa__aqui" data-mpara="s">Tirar do time</button>` : ''}</section></div>
      ${top.length && !draft ? `<section class="mesa__sug"><h2>Trocas que equilibram</h2>${top.map((u, k) => `<div class="mesa__sl"><span><b>${esc(u.a.nome.split(/\s+[-–]\s+/)[0])}</b> (${esc(L.times[u.x])}, ${o99(forca(u.a))}) ⇄ <b>${esc(u.b.nome.split(/\s+[-–]\s+/)[0])}</b> (${esc(L.times[u.y])}, ${o99(forca(u.b))})<br><span class="muted small">${esc(L.times[u.x])} ${o99(medias[u.x])} → ${o99(u.nm[u.x])} · ${esc(L.times[u.y])} ${o99(medias[u.y])} → ${o99(u.nm[u.y])}</span></span><button class="btn" data-mtroca="${k}">Fazer troca</button></div>`).join('')}</section>` : ''}
      <details class="mesa__hist"><summary>Alterações nesta liga (${(st.hist || []).filter(h => h.c === L.cat).length})</summary>${hist.map(h => `<div class="small"><span class="muted">${new Date(h.q).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span> ${esc(h.t)}${h.a ? ` <span class="muted">(${esc(h.a)})</span>` : ''}</div>`).join('') || '<div class="muted small">Nenhuma alteração ainda.</div>'}</details>
      </div>`;
    // mover um atleta (para um time ou para "sem time"); quem a Diretoria muda de time fica fixado
    const registra = t => { (st.hist ||= []).push({ q: Date.now(), a: eu || '', c: L.cat, t }); st.hist = st.hist.slice(-80); };
    const onde = p => ids.t.findIndex(t => t.includes(p));
    const nomeT = i => i < 0 ? 'sem time' : L.times[i];
    const mover = (p, dest) => {
      const de = onde(p), para = dest === 's' ? -1 : +dest; if (de === para) return;
      if (emDraft && vez >= 0 && de < 0) {
        if (para !== vez) { alert(`Agora é a vez do ${L.times[vez]}.`); return; }
        if (grupoDe(porP[p]) !== rod) { alert('Nesta rodada a escolha é de ' + (RODADAS.find(r => r[0] === rod) || ['', ''])[1].toLowerCase() + '.'); return; }
      }
      desfGuardar(st, 'mover ' + porP[p].nome);
      for (const t of [...ids.t, ids.s]) { const k = t.indexOf(p); if (k >= 0) t.splice(k, 1); }
      (para < 0 ? ids.s : ids.t[para]).push(p);
      st.fix ||= {}; if (para >= 0) st.fix[p] = para; else delete st.fix[p];
      registra(`${porP[p].nome.split(/\s+[-–]\s+/)[0]}: ${nomeT(de)} → ${nomeT(para)}`);
      MESA_SEL = null; salvar(st); PAGES.diretoria(q);
    };
    // trocar dois atletas de lugar (time ↔ time, ou time ↔ lista sem time)
    const trocar = (p1, p2) => {
      const i1 = onde(p1), i2 = onde(p2); if (p1 === p2 || i1 === i2) return mover(p1, i2 < 0 ? 's' : i2);
      if (emDraft && (i1 < 0 || i2 < 0)) return mover(i1 < 0 ? p1 : p2, i1 < 0 ? i2 : i1);   // no draft, quem vem da lista só entra no time
      desfGuardar(st, 'trocar ' + porP[p1].nome + ' e ' + porP[p2].nome);
      const l1 = i1 < 0 ? ids.s : ids.t[i1], l2 = i2 < 0 ? ids.s : ids.t[i2];
      l1.splice(l1.indexOf(p1), 1, p2); l2.splice(l2.indexOf(p2), 1, p1);
      st.fix ||= {}; for (const [p, i] of [[p1, i2], [p2, i1]]) { if (i >= 0) st.fix[p] = i; else delete st.fix[p]; }
      const nm = p => porP[p].nome.split(/\s+[-–]\s+/)[0];
      registra(`Troca: ${nm(p1)} (${nomeT(i1)} → ${nomeT(i2)}) e ${nm(p2)} (${nomeT(i2)} → ${nomeT(i1)})`);
      MESA_SEL = null; salvar(st); PAGES.diretoria(q);
    };
    const app = $('#app');
    app.querySelectorAll('[data-mtrocar]').forEach(b => b.onclick = e => { e.stopPropagation(); if (MESA_SEL) trocar(MESA_SEL, b.dataset.mtrocar); });
    // soltar em cima de um jogador = troca; soltar no espaço livre do time = só move
    app.querySelectorAll('.mesa__col [data-mp]').forEach(el => {
      el.ondragover = e => { e.preventDefault(); e.stopPropagation(); el.classList.add('alvo-troca'); el.closest('.mesa__col')?.classList.remove('alvo'); };
      el.ondragleave = () => el.classList.remove('alvo-troca');
      el.ondrop = e => { e.preventDefault(); e.stopPropagation(); el.classList.remove('alvo-troca'); const p = e.dataTransfer.getData('text/plain'); if (porP[p] && p !== el.dataset.mp) trocar(p, el.dataset.mp); };
    });
    app.querySelectorAll('[data-mp]').forEach(el => {
      el.onclick = () => { MESA_SEL = MESA_SEL === el.dataset.mp ? null : el.dataset.mp; PAGES.diretoria(q); };
      el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.onclick(); } };
      el.ondragstart = e => { e.dataTransfer.setData('text/plain', el.dataset.mp); e.dataTransfer.effectAllowed = 'move'; el.classList.add('arrastando'); };
      el.ondragend = () => el.classList.remove('arrastando');
    });
    app.querySelectorAll('[data-mdrop]').forEach(c => {
      c.ondragover = e => { e.preventDefault(); c.classList.add('alvo'); };
      c.ondragleave = () => c.classList.remove('alvo');
      c.ondrop = e => { e.preventDefault(); c.classList.remove('alvo'); const p = e.dataTransfer.getData('text/plain'); if (porP[p]) mover(p, c.dataset.mdrop); };
    });
    app.querySelectorAll('[data-mpara]').forEach(b => b.onclick = e => { e.stopPropagation(); if (MESA_SEL) mover(MESA_SEL, b.dataset.mpara); });
    app.querySelectorAll('[data-mtroca]').forEach(b => b.onclick = () => {
      const u = top[+b.dataset.mtroca]; desfGuardar(st, 'troca ' + u.a.nome + ' e ' + u.b.nome);
      ids.t[u.x].splice(ids.t[u.x].indexOf(u.a.p), 1, u.b.p); ids.t[u.y].splice(ids.t[u.y].indexOf(u.b.p), 1, u.a.p);
      registra(`Troca: ${u.a.nome.split(/\s+[-–]\s+/)[0]} (${L.times[u.x]} → ${L.times[u.y]}) e ${u.b.nome.split(/\s+[-–]\s+/)[0]} (${L.times[u.y]} → ${L.times[u.x]})`);
      salvar(st); PAGES.diretoria(q);
    });
    if ($('#mSolta')) $('#mSolta').onclick = () => { MESA_SEL = null; PAGES.diretoria(q); };
    if ($('#dOrdem')) $('#dOrdem').onclick = () => { const o = L.times.map((_, i) => i).sort(() => Math.random() - .5); st.draft[L.cat].ordem = o; registra('Nova ordem do draft: ' + o.map(i => L.times[i]).join(', ')); salvar(st); PAGES.diretoria(q); };
    if ($('#dComecar')) $('#dComecar').onclick = () => {
      const nFix = ids.t.reduce((x, t, i) => x + t.filter(p => fix[p] === i).length, 0);
      if (!confirm(`${times.some(t => t.length) ? 'Recomeçar' : 'Começar'} o draft da ${L.cat}? Os ${nFix} atletas fixados (📌) continuam nos times; os outros voltam para a lista. Dá para desfazer.`)) return;
      desfGuardar(st, 'começar draft ' + L.cat);
      for (let i = 0; i < ids.t.length; i++) { const sai = ids.t[i].filter(p => fix[p] !== i); ids.t[i] = ids.t[i].filter(p => fix[p] === i); ids.s.push(...sai); }
      const ordem = L.times.map((_, i) => i).sort(() => Math.random() - .5);
      (st.draft ||= {})[L.cat] = { ordem, base: ids.t.reduce((x, t) => x + t.length, 0) };
      registra('Draft começado. Ordem: ' + ordem.map(i => L.times[i]).join(', ')); MESA_SEL = null; salvar(st);
      const h = '#/diretoria?aba=mesa&cat=' + encodeURIComponent(L.cat) + '&modo=draft';
      if (location.hash === h) PAGES.diretoria(q); else location.hash = h;   // já na aba Draft o endereço não muda e a tela não se redesenha sozinha
    };
    $('#mTv').onclick = () => { MESA_TV = !MESA_TV; try { if (MESA_TV) document.documentElement.requestFullscreen?.(); else if (document.fullscreenElement) document.exitFullscreen(); } catch {} PAGES.diretoria(q); };
    if ($('#mDesf')) $('#mDesf').onclick = () => { const h = desfLer(), x = h.pop(); if (!x) return; st.times = x.times; st.fix = x.fix; st.aj = x.aj; if (x.regras) st.regras = x.regras; registra('Desfeito: ' + x.rotulo); try { localStorage.setItem(DESF_K, JSON.stringify(h)); } catch {} salvar(st); PAGES.diretoria(q); };
    return;
  }

  if (aba === 'teste') {
    // Testa candidatos de nota nos jogos e times REAIS do semestre atual, usando só os 4 semestres ANTERIORES
    // (assim nenhum candidato "sabe" o resultado deste semestre)
    const atual = B.seasons[0];
    const tcat = q.get('tcat') || 'Sênior';
    const avaliar = (atual, tcat) => {
      const ant = B.seasons.slice(B.seasons.indexOf(atual) + 1, B.seasons.indexOf(atual) + 5);
      const ms = matches.filter(m => m.season === atual && m.cat === tcat && m.fin);
      const elenco = {};
      for (const m of ms) for (const [side, list] of [['h', m.hl], ['a', m.al]]) { const c = side === 'h' ? m.home : m.away; for (const [pid] of list) { const e = (elenco[c] ||= {})[pid] ||= { p: pid, j: 0 }; e.j++; } }
      const ids = new Set(Object.values(elenco).flatMap(e => Object.keys(e)));
      const notas = Object.fromEntries(atletas(posAj, { semestres: ant, ativos: ids, grupoUnico: true }).map(a => [a.p, a]));
      const saldo = saldoAjustado(ant);
      // mistura: média das duas notas na mesma escala (desvios da média)
      const zs = (vals) => { const v = Object.values(vals), mu = v.reduce((a, b) => a + b, 0) / (v.length || 1), sd = Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / (v.length || 1)) || 1; return Object.fromEntries(Object.entries(vals).map(([k, x]) => [k, (x - mu) / sd])); };
      const vNota = Object.fromEntries([...ids].filter(p => notas[p]?.j).map(p => [p, notas[p].score]));
      const vAnt = Object.fromEntries([...ids].filter(p => notas[p]?.j).map(p => [p, notas[p].scoreAntigo]));
      const vSaldo = Object.fromEntries([...ids].filter(p => saldo.w[p] != null).map(p => [p, saldo.w[p]]));
      const vMix = vNota;
      const CAND = [['nota', '⭐ Nota sugerida (nova)', vNota, 'saldo ajustado + gols por jogo + destaques das súmulas (goleiro: gols sofridos no lugar de gols)'], ['antiga', '🕰️ Nota antiga', vAnt, 'gols por jogo, aproveitamento e presença (usada até 04/12/2026)'], ['saldo', '⚖️ Só o saldo ajustado', vSaldo, 'saldo de gols com o atleta em campo, corrigido pela força dos adversários e dos companheiros']];
    const medLista = (l, v) => { const k = l.filter(x => v[x[0]] != null); return k.length >= 5 ? k.reduce((s, x) => s + v[x[0]], 0) / k.length : null; };
      const corr = (xs, ys) => { const n = xs.length; if (n < 3) return 0; const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n; let a = 0, b = 0, c = 0; for (let k = 0; k < n; k++) { a += (xs[k] - mx) * (ys[k] - my); b += (xs[k] - mx) ** 2; c += (ys[k] - my) ** 2; } return a / Math.sqrt(b * c || 1); };
      const camp = B.standings(ms);
      const res = CAND.map(([k, nome, v, desc]) => {
        // jogo a jogo: o time com a escalação mais forte (por esse candidato) ganhou?
        let ok = 0, dec = 0; const P = [], R = [];
        for (const m of ms) { const h = medLista(m.hl, v), a = medLista(m.al, v); if (h == null || a == null) continue; P.push(h - a); R.push(m.hs - m.as); if (m.hs !== m.as) { dec++; if (Math.sign(h - a) === Math.sign(m.hs - m.as)) ok++; } }
        // campanha: força do elenco (ponderada pelos jogos) × posição final
        const forca = camp.map(c => { const el = Object.values(elenco[c.c] || {}).filter(e => e.j >= 3 && v[e.p] != null); return el.reduce((s, e) => s + v[e.p] * e.j, 0) / (el.reduce((s, e) => s + e.j, 0) || 1); });
        const ordem = forca.map((x, i2) => [x, i2]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
        const perto = camp.filter((c, i2) => Math.abs(ordem.indexOf(i2) - i2) <= 1).length;
        return { k, nome, desc, v, ok, dec, pct: dec ? ok / dec : 0, r: corr(P, R), forca, ordem, perto, nJogos: P.length, camp: camp.length };
      });
      return { ant, ms, elenco, notas, saldo, vMix, CAND, camp, res };
    };
    // placar somado: 3 últimos semestres × Sênior e Master (mais jogos = conclusão mais segura)
    const tot = {};
    for (const sem of B.seasons.slice(0, 3)) for (const c of ['Sênior', 'Master']) { if (!matches.some(m => m.season === sem && m.cat === c && m.fin)) continue;
      for (const r of avaliar(sem, c).res) { const o = tot[r.k] ||= { nome: r.nome, ok: 0, dec: 0, rs: [], perto: 0, nt: 0, sem: [] }; o.ok += r.ok; o.dec += r.dec; o.rs.push(r.r); o.perto += r.perto; o.nt += r.camp; o.sem.push(`${c} ${sem}: ${Math.round(100 * r.pct)}%`); } }
    const totL = Object.entries(tot).map(([k, o]) => ({ k, ...o, pct: o.ok / (o.dec || 1), r: o.rs.reduce((x, y) => x + y, 0) / (o.rs.length || 1) }));
    const melhorTot = [...totL].sort((x, y) => (y.pct + y.r / 2) - (x.pct + x.r / 2))[0];
    const { ant, ms, elenco, notas, saldo, vMix, CAND, camp, res } = avaliar(atual, tcat);
    const melhor = [...res].sort((x, y) => (y.pct + y.r / 2) - (x.pct + x.r / 2))[0];
    const pctTxt = x => Math.round(100 * x) + '%';
    const linhas = camp.map((c, pos) => ({ c: c.c, pos: pos + 1, pts: c.pts, sg: c.sg, el: Object.values(elenco[c.c] || {}).filter(e => e.j >= 3) }));
    const fmtS = x => x == null ? '–' : (x >= 0 ? '+' : '') + x.toFixed(2).replace('.', ',');
    $('#app').innerHTML = head + `<div class="card sec small">Qual jeito de dar nota acerta mais? Cada candidato foi calculado só com os 4 semestres <b>anteriores</b> (${ant.map(esc).join(', ')}) e testado nos jogos de verdade da <b>${esc(tcat)} ${esc(atual)}</b>, que nenhum deles conhecia.
      <div class="seg" style="margin-top:8px">${['Sênior', 'Master'].map(c => `<a class="segl ${c === tcat ? 'on' : ''}" href="#/diretoria?aba=teste&tcat=${encodeURIComponent(c)}">${c}</a>`).join('')}</div></div>
      <div class="card sec"><h2>Resultado geral: 3 últimos semestres, Sênior e Master</h2><div class="tbl-wrap"><table><thead><tr><th>Candidato</th><th class="n">Acerta o vencedor</th><th class="n">Correlação média</th><th class="n">Times no lugar certo (±1)</th></tr></thead><tbody>
        ${totL.map(r => `<tr${r === melhorTot ? ' style="background:rgba(239,191,57,.15)"' : ''}><td><b>${r.nome}</b>${r === melhorTot ? ' 🏆' : ''}<div class="muted small">${r.sem.join(' · ')}</div></td><td class="n"><b>${pctTxt(r.pct)}</b> <span class="muted small">${r.ok}/${r.dec}</span></td><td class="n">${r.r.toFixed(2).replace('.', ',')}</td><td class="n">${r.perto} de ${r.nt}</td></tr>`).join('')}
      </tbody></table></div><p class="muted small" style="margin-top:8px">Cada semestre testado com os 4 semestres anteriores a ele. Chutar acerta 50% dos vencedores.</p></div>
      <div class="card sec"><h2>Placar dos candidatos: ${esc(tcat)} ${esc(atual)}</h2><div class="tbl-wrap"><table><thead><tr><th>Candidato</th><th class="n">Acerta o vencedor</th><th class="n">Correlação com o saldo do jogo</th><th class="n">Times no lugar certo (±1)</th></tr></thead><tbody>
        ${res.map(r => `<tr${r === melhor ? ' style="background:rgba(239,191,57,.15)"' : ''}><td><b>${r.nome}</b>${r === melhor ? ' 🏆' : ''}<div class="muted small">${r.desc}</div></td><td class="n"><b>${pctTxt(r.pct)}</b> <span class="muted small">${r.ok}/${r.dec}</span></td><td class="n">${r.r.toFixed(2).replace('.', ',')}</td><td class="n">${r.perto} de ${camp.length}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="muted small" style="margin-top:8px"><b>Acerta o vencedor:</b> em cada jogo com vencedor (${res[0].dec}), o candidato olha a escalação real dos dois lados e aposta no time com a média mais alta. Chutar dá 50%. <b>Correlação:</b> de -1 a 1; quanto mais perto de 1, mais a diferença de força acompanha o saldo de gols do jogo. Jogos com menos de 5 atletas com histórico de um lado ficam fora.</p>
      <p class="small"><b>Leitura:</b> ${melhor.k === 'nota' ? 'neste semestre, a nota sugerida nova foi a que mais acertou.' : melhor.k === 'saldo' ? 'neste semestre, só o saldo ajustado acertou mais que a nota nova.' : 'neste semestre, a nota antiga acertou mais; vale olhar o resultado geral antes de concluir.'} São poucos jogos por semestre (${res[0].nJogos}), então diferenças de 2 ou 3 pontos percentuais podem ser sorte. Vale olhar a Master também.</p></div>
      <div class="card sec"><h2>Classificação real × prevista</h2><p class="small" style="margin:0 0 8px">Cada método montou a "tabela prevista" antes do campeonato, pela força do elenco de cada time. <b>Posição real</b> é onde o time terminou; as outras colunas são onde cada método achava que ele ia terminar. Verde = acertou ou errou por uma posição.</p><div class="tbl-wrap"><table><thead><tr><th>Posição real</th><th>Time</th><th class="n">Pts</th><th class="n">SG</th>${res.map(r => `<th class="n">Previsto pela<br>${r.nome.split(' ').slice(1).join(' ').toLowerCase()}</th>`).join('')}</tr></thead><tbody>
        ${linhas.map((l, i2) => `<tr><td class="rk">${l.pos}º</td><td>${B.badge(l.c)} <a href="#/clube/${encodeURIComponent(l.c)}?t=${encodeURIComponent(atual)}">${esc(B.cname(l.c))}</a></td><td class="n">${l.pts}</td><td class="n">${l.sg}</td>${res.map(r => { const o = r.ordem.indexOf(i2) + 1; return `<td class="n"${Math.abs(o - l.pos) <= 1 ? ' style="color:#1e8e4e;font-weight:700"' : ''}>${o}º</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div><p class="muted small" style="margin-top:8px">Força do elenco = média de quem jogou 3+ jogos pelo time, com mais peso para quem jogou mais.</p></div>
      <div class="card sec"><h2>⚖️ Saldo ajustado: como funciona</h2><p class="small">Para cada jogo dos 4 semestres anteriores (${saldo.n} jogos, todas as categorias), o app procura o "valor" de cada atleta que melhor explica o saldo de gols, sabendo quem estava dos dois lados. Assim, golear o lanterna vale menos que golear o líder, e quem só ganha porque caiu num time forte não leva o mérito sozinho. O número é em <b>gols por jogo</b>: +0,30 = com ele no lugar de um atleta médio, o time faz uns 0,3 gol a mais de saldo por jogo. Quem jogou pouco fica perto de zero de propósito (falta prova).</p>
        <p class="muted small">Limite dos dados: a súmula diz quem jogou, não quantos minutos. Quem entrou no fim leva o placar inteiro.</p></div>
      ${linhas.map(l => `<div class="card sec"><h3>${B.badge(l.c)} ${esc(B.cname(l.c))} <span class="muted small" style="text-transform:none">· ${l.pos}º</span></h3>
        <div class="tl muted small"><span>Atleta</span><span>nota · saldo aj.</span></div>
        ${l.el.sort((a, b) => (vMix[b.p] ?? -9) - (vMix[a.p] ?? -9)).map(e => { const a = notas[e.p]; return `<div class="tl"><span class="quem">${foto(e.p)}<span>${a?.goleiro ? '🧤 ' : ''}<a href="#/jogador/${encodeURIComponent(e.p)}">${esc(pname(e.p))}</a> <span class="muted small">${e.j} jogos${a?.j ? '' : ' · sem histórico'}</span></span></span><span><b>${a?.j ? dec1(a.score) : '–'}</b> · <b style="color:${(saldo.w[e.p] ?? 0) >= 0 ? '#1e8e4e' : '#c0392b'}">${fmtS(saldo.w[e.p])}</b></span></div>`; }).join('')}</div>`).join('')}`;
    return;
  }

  // ---------- Painel de números ----------
  const tam = c => +(st.cfg[c] || 14);
  const resumo = () => LIGAS.map(L => {
    const g = lista.filter(a => !a.fora && a.cat === L.cat), gk = g.filter(a => a.goleiro).length, alvo = L.times.length * tam(L.cat);
    return { L, n: g.length, gk, duv: g.filter(a => a.part === 'duvida').length, alvo, dif: g.length - alvo, gkDif: gk - L.times.length };
  });
  const painel = () => {
    const r = resumo(), tot = r.reduce((s, x) => s + x.n, 0), alvo = r.reduce((s, x) => s + x.alvo, 0);
    const ativos = lista.filter(a => !a.fora), semAval = ativos.filter(a => !a.nAval).length;
    const nAv = Object.keys(st.notas).filter(k => nNotas(k)).length;
    return `<div class="painel sec">${r.map(x => `<div class="pnl"><div class="pnl__t">${esc(x.L.cat)}</div><div class="num">${x.n}<span class="muted small"> / ${x.alvo}</span></div>
      <div class="small ${x.dif < 0 ? 'neg' : x.dif > 0 ? 'pos' : ''}">${x.dif < 0 ? `faltam ${-x.dif}` : x.dif > 0 ? `sobram ${x.dif}` : 'completo'}</div>
      <div class="small ${x.gkDif < 0 ? 'neg' : ''}">🧤 ${x.gk}/${x.L.times.length}${x.gkDif < 0 ? ` · faltam ${-x.gkDif}` : x.gkDif > 0 ? ` · ${x.gkDif} reserva` : ''}</div>${x.duv ? `<div class="small muted">❓ ${x.duv} em dúvida</div>` : ''}</div>`).join('')}
      <div class="pnl"><div class="pnl__t">Total</div><div class="num">${tot}<span class="muted small"> / ${alvo}</span></div><div class="small ${tot < alvo ? 'neg' : ''}">${tot < alvo ? `faltam ${alvo - tot}` : tot > alvo ? `sobram ${tot - alvo}` : 'completo'}</div>
      <div class="small muted">${nAv} avaliador(es) · ${semAval} sem nota</div></div></div>`;
  };

  if (aba === 'nota') {
    // Nota rápida: um atleta por vez, nota de 1 a 5 com um toque
    const ordemCat = c => LIGAS.findIndex(L => L.cat === c);
    const fila0 = lista.filter(a => !a.fora && (!fcat || a.cat === fcat)).sort((a, b) => ordemCat(a.cat) - ordemCat(b.cat) || a.nome.localeCompare(b.nome));
    const minhas = st.notas[eu] || {};
    const feitos = fila0.filter(a => minhas[a.p] != null).length, total = fila0.length;
    const faltam = fila0.filter(a => minhas[a.p] == null);
    const quemJa = Object.keys(st.notas).map(k => [k, Object.values(st.notas[k] || {}).filter(v => v != null).length]).filter(x => x[1]).sort((x, y) => y[1] - x[1]);
    const escolhido = q.get('p') && porP[q.get('p')];
    const a = escolhido || faltam.find(x => !NOTA_PULADOS.has(x.p));
    const proxQ = () => { const q2 = new URLSearchParams(q); q2.delete('p'); return q2; };
    const pct = total ? Math.round(100 * feitos / total) : 0;
    const convite = `Diretoria: preciso das suas notas de 1 a 5 para montar os times de 2027.\n\n1. Abra ${location.origin + location.pathname}#/diretoria?aba=nota\n2. Toque em "☁️ Compartilhar com a Diretoria" e use o endereço e o código que mandei em particular (assim sua nota vai para a planilha)\n3. Toque no seu nome (Diretoria de Esportes) e dê nota aos atletas da sua categoria. Leva uns 10 minutos.`;
    const buscaHTML = `<form class="nota-busca" id="fBusca"><input name="b" list="dlAt" placeholder="🔎 Ir para um atleta (para marcar espinha ou corrigir nota)" autocomplete="off"><datalist id="dlAt">${fila0.map(x => `<option value="${esc(x.nome)}">`).join('')}</datalist></form>`;
    let corpo;
    if (!eu) {
      corpo = `<form class="card sec nota-q" id="fEu"><h2>Quem está avaliando?</h2><p class="muted small">Cada diretor dá a própria nota; o app faz a média de todos. Seu nome fica só para separar as avaliações.</p>
        <p class="small"><b>Diretoria de Esportes 2027–2029:</b> toque no seu nome e já cai na sua categoria.</p>${LIGAS.map(L => `<div class="small muted" style="margin-top:6px">${esc(L.cat)}</div><div class="filters">${DIR_ESP[L.cat].map(n => `<button type="button" class="btn" data-dir="${esc(n)}|${esc(L.cat)}">${esc(n)}${quemJa.find(x => x[0] === n) ? ` <span class="muted small">${quemJa.find(x => x[0] === n)[1]}</span>` : ''}</button>`).join('')}</div>`).join('')}${Object.values(COORD_2026).some(Boolean) ? `<p class="small" style="margin-top:12px"><b>Coordenadores do 2º semestre de 2026:</b> toque no seu nome. A nota de cada coordenador para os atletas do próprio time vale metade (vale também para quem é da Diretoria e coordenou um time).</p>${LIGAS.filter(L => Object.entries(COORD_2026).some(([c, n]) => n && B.D.C[c]?.[1] === L.cat)).map(L => `<div class="small muted" style="margin-top:6px">${esc(L.cat)}</div><div class="filters">${Object.entries(COORD_2026).filter(([c, n]) => n && B.D.C[c]?.[1] === L.cat).map(([c, n]) => `<button type="button" class="btn" data-dir="${esc(n)}|${esc(L.cat)}">${esc(n)} <span class="muted small">${esc(B.cname(c))}${quemJa.find(x => x[0] === n) ? ' · ' + quemJa.find(x => x[0] === n)[1] : ''}</span></button>`).join('')}</div>`).join('')}` : ''}<p class="small" style="margin-top:10px">Outra pessoa:</p>
        ${quemJa.length ? `<p class="small"><b>Já avaliou antes?</b> Toque no seu nome para continuar de onde parou:</p><div class="filters">${quemJa.map(([k, n]) => `<button type="button" class="btn" data-sou="${esc(k)}">${esc(k)} <span class="muted small">${n}</span></button>`).join('')}</div><p class="small">Primeira vez:</p>` : ''}
        <input name="nome" placeholder="Seu nome" required autocomplete="name"> <button class="btn on">Começar</button></form>`;
    } else if (!a) {
      corpo = `<div class="card sec nota-q">${buscaHTML}<h2>${faltam.length ? `Você pulou ${faltam.length} atleta(s)` : '✅ Pronto!'}</h2>
        <p>${faltam.length ? 'Quer avaliar os que pulou agora?' : `Você deu nota para todos os ${total} atletas${fcat ? ' da ' + esc(fcat) : ''}.`}</p>
        <div class="filters">${faltam.length ? '<button class="btn on" id="revPul">Avaliar os pulados</button>' : ''}<a class="btn" href="#/diretoria?aba=times">Ver os times</a></div>
        <p class="muted small">Os times já montados não mudam sozinhos: na aba Times, toque em 🔀 Sortear de novo para usar as notas novas (os 📌 fixados ficam).</p></div>`;
    } else {
      const outros = avaliacoes(a.p).filter(([q2]) => q2 !== eu).length;
      const stat = (v, r) => `<div><b>${v}</b><span>${r}</span></div>`;
      const nums = a.novo ? stat('novo', 'sem jogos no site') : a.goleiro
        ? stat(a.gkj || 0, 'jogos no gol') + stat(a.gkj ? dec1(a.gs / a.gkj) : '–', 'gols sofridos/jogo') + stat(Math.round(100 * a.aprov) + '%', 'aproveitamento') + stat(dec1(a.porSem), 'jogos por semestre')
        : stat(a.j, 'jogos') + stat(a.g ?? 0, 'gols') + stat(Math.round(100 * a.aprov) + '%', 'aproveitamento') + stat(dec1(a.porSem), 'jogos por semestre');
      corpo = `<div class="card sec nota-q">
        ${buscaHTML}
        ${escolhido ? `<div class="small" style="margin:-2px 0 6px">Atleta escolhido${minhas[a.p] != null ? ` · sua nota atual: <b>${minhas[a.p] || 'não conheço'}</b>` : ''} · <a href="#/diretoria?${proxQ()}">voltar à fila</a></div>` : ''}
        <div class="nota-prog"><i style="width:${pct}%"></i></div>
        <div class="muted small">${feitos} de ${total} avaliados${fcat ? ' na ' + esc(fcat) : ''} · faltam ${faltam.length}</div>
        <div class="nota-at">${foto(a.p)}<div><h2>${a.goleiro ? '🧤 ' : ''}${esc(a.nome)}</h2><div class="muted">${esc(a.cat)} · ${a.idade ?? '?'} anos · ${esc(a.goleiro ? 'Goleiro' : posTxt(a))}${a.part === 'duvida' ? ' · ❓ participação em dúvida' : ''}</div>
          <div class="nota-lk">${a.novo ? '' : `<a class="small" href="#/jogador/${encodeURIComponent(a.p)}">ver ficha</a>`}<button class="nota-esp ${(st.esp[eu] || {})[a.p] ? 'on' : ''}" id="notaEsp" aria-pressed="${!!(st.esp[eu] || {})[a.p]}" title="Espinha: jogador-chave (poucos por liga)">🦴 espinha</button></div></div></div>
        <div class="nota-nums">${nums}</div>
        <div class="nota-porque small"><b>Sugestão pelos números: ${a.notaAuto}.</b> ${esc(porQue(a, !!(POS_SALVAS[a.p] || st.aj[a.p]?.pos1)))}</div>
        <div class="muted small">Números dos últimos 4 semestres. Compare com os atletas da <b>${esc(a.cat)}</b>: 3 é um jogador na média da categoria. ${outros ? `${outros} diretor(es) já avaliaram.` : ''}</div>
        <div class="nota-bts">${[[1, 'fraco'], [2, 'abaixo'], [3, 'na média'], [4, 'bom'], [5, 'destaque']].map(([n, r]) => `<button class="nota-b ${(st.notas[eu] || {})[a.p] === n ? 'on' : ''}" data-nota="${n}"><b>${n}</b><span>${r}</span></button>`).join('')}
          ${[1.5, 2.5, 3.5, 4.5].map(n => `<button class="nota-b nota-b--meio ${(st.notas[eu] || {})[a.p] === n ? 'on' : ''}" data-nota="${n}" aria-label="nota ${String(n).replace('.', ',')}">${String(n).replace('.', ',')}</button>`).join('')}</div>
        <div class="filters" style="justify-content:space-between"><button class="btn" id="notaVolta" ${NOTA_HIST.length ? '' : 'disabled'}>↩️ Voltar</button><button class="btn" data-nota="0" title="Não entra na média deste atleta">Não conheço</button><button class="btn" id="notaPula">Pular ›</button></div>
        <div class="small nota-salvo" id="notaSalvo" role="status"></div><div class="muted small" style="text-align:center">No computador dá para usar as teclas 1 a 5 e E para espinha.${quemJa.length > 1 || (quemJa[0] && quemJa[0][0] !== eu) ? '<br>Andamento: ' + quemJa.map(([k, n]) => `${esc(k)} ${n}`).join(' · ') : ''}<br><a href="#" id="trocaEu">Não é ${esc(eu)}? Trocar</a></div></div>`;
    }
    $('#app').innerHTML = head + filtro('nota') + corpo + `<details class="card sec small"><summary><b>Chamar os outros diretores</b> <span class="muted">mensagem pronta para o WhatsApp</span></summary>
      <p>Sem a planilha ligada, as notas ficam só no aparelho de quem avaliou. Mande o endereço e o código da planilha em particular, não no grupo.</p>
      <pre class="nota-conv">${esc(convite)}</pre><button class="btn" id="copConv">📋 Copiar convite</button></details>`;
    $('#app').querySelectorAll('[data-dir]').forEach(b => b.onclick = () => { const [n, c] = b.dataset.dir.split('|'); st.eu = n; salvar(st); location.hash = '#/diretoria?aba=nota&cat=' + encodeURIComponent(c); });
    $('#app').querySelectorAll('[data-sou]').forEach(b => b.onclick = () => { st.eu = b.dataset.sou; salvar(st); PAGES.diretoria(q); });
    if ($('#trocaEu')) $('#trocaEu').onclick = e => { e.preventDefault(); st.eu = ''; NOTA_HIST.length = 0; NOTA_PULADOS.clear(); salvar(st); PAGES.diretoria(q); };
    if ($('#fEu')) $('#fEu').onsubmit = e => { e.preventDefault(); const nm = new FormData(e.target).get('nome').trim().replace(/\|/g, '/'); st.eu = Object.keys(st.notas).find(k => k.toLowerCase() === nm.toLowerCase()) || nm; salvar(st); PAGES.diretoria(q); };
    if ($('#fBusca')) { const ir = () => { const v = $('#fBusca').b.value.trim().toLowerCase(), x = fila0.find(y => y.nome.toLowerCase() === v) || fila0.find(y => y.nome.toLowerCase().includes(v)); if (x) location.hash = '#/diretoria?' + new URLSearchParams({ ...Object.fromEntries(proxQ()), p: x.p }); };
      $('#fBusca').onsubmit = e => { e.preventDefault(); ir(); }; $('#fBusca').b.onchange = ir; }
    if ($('#revPul')) $('#revPul').onclick = () => { NOTA_PULADOS.clear(); PAGES.diretoria(q); };
    $('#copConv').onclick = () => copiarOuCompartilhar(convite, $('#copConv'));
    if (a && eu) {
      if (NOTA_HIST.length) $('.nota-q').scrollIntoView({ block: 'start' });
      const dar = n => { const m = st.notas[eu] ||= {}; NOTA_HIST.push([a.p, m[a.p]]); m[a.p] = n; salvar(st); if (escolhido) { history.replaceState(null, '', '#/diretoria?' + proxQ()); PAGES.diretoria(proxQ()); } else PAGES.diretoria(q); };
      $('#app').querySelectorAll('[data-nota]').forEach(b => b.onclick = () => dar(+b.dataset.nota));
      $('#notaPula').onclick = () => { NOTA_PULADOS.add(a.p); NOTA_HIST.push([a.p, 'pulou']); PAGES.diretoria(q); };
      const espT = () => { const m = st.esp[eu] ||= {}; if (m[a.p]) delete m[a.p]; else m[a.p] = 1; salvar(st); const on = !!m[a.p], b = $('#notaEsp'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
      $('#notaEsp').onclick = espT;
      NOTA_TECLA = n => n === 'e' ? espT() : dar(n);
    } else NOTA_TECLA = null;
    if ($('#notaVolta')) $('#notaVolta').onclick = () => { const x = NOTA_HIST.pop(); if (!x) return; const [p, v] = x; if (v === 'pulou') NOTA_PULADOS.delete(p); else { const m = st.notas[eu] ||= {}; if (v != null) m[p] = v; else delete m[p]; salvar(st); } PAGES.diretoria(q); };
    return;
  }

  if (aba === 'apres') {
    // ---------- Apresentação para a Diretoria: números, pendências e times de cada liga, pronta para PDF ----------
    const r = resumo(), ativos = lista.filter(a => !a.fora);
    const nAv = Object.keys(st.notas).filter(k => nNotas(k)).length;
    const grupoDe = L => lista.filter(a => !a.fora && a.cat === L.cat);
    const timesDe = L => {
      let ids = st.times[L.cat];
      if (!ids || !Array.isArray(ids.t)) { const m = montar(grupoDe(L), L.times.length, st.cfg.equilibrio, st.fix || {}, st.regras || []); ids = st.times[L.cat] = { t: m.times.map(t => t.map(a => a.p)), s: m.sobra.map(a => a.p) }; salvar(st); }
      return ids.t.map(t => t.map(p => porP[p]).filter(a => a && !a.fora));
    };
    const cont = (t, f) => t.filter(f).length, grp = a => a.goleiro ? 'g' : DET2POS[a.det] || a.pos1;
    const pend = [];
    for (const x of r) {
      if (x.dif < 0) pend.push(['⚠️', `${x.L.cat}: ${x.dif === -1 ? 'falta 1 atleta' : `faltam ${-x.dif} atletas`} para ${x.L.times.length} times de ${tam(x.L.cat)}`, `ver sugeridos em <a href="#/diretoria?aba=volta&vcat=${encodeURIComponent(x.L.cat)}">Chamar de volta</a> ou mudar alguém de categoria`]);
      if (x.dif > 0) pend.push(['↕️', `${x.L.cat}: ${x.dif === 1 ? 'sobra 1 atleta' : `sobram ${x.dif} atletas`}`, `ver <a href="#/diretoria?aba=categorias">movimentações sugeridas</a> ou times maiores`]);
      if (x.gkDif < 0) pend.push(['🧤', `${x.L.cat}: ${-x.gkDif} time(s) sem goleiro`, 'chamar goleiro de volta, trazer da bolsa ou definir rodízio']);
      if (x.duv) pend.push(['❓', `${x.L.cat}: ${x.duv} atleta(s) em dúvida`, 'confirmar se jogam em 2027']);
      const sz = timesDe(x.L).filter(t => !t.some(a => a.det === 'Zagueiro' || a.det2 === 'Zagueiro')).length;
      if (sz) pend.push(['🛡️', `${x.L.cat}: ${sz} time(s) sem zagueiro de ofício`, 'marcar Zagueiro como 2ª posição em quem também joga lá']);
    }
    const semPos = ativos.filter(a => !a.goleiro && !a.det).length;
    if (semPos) pend.push(['📍', `${semPos} atletas sem posição exata`, `completar na aba <a href="#/diretoria?pos=x">Atletas</a> (filtro "Sem posição exata")`]);
    const semNota = ativos.filter(a => !a.nAval).length;
    if (semNota) pend.push(['⭐', `${semNota} de ${ativos.length} atletas ainda sem nota de avaliador`, nAv ? `${nAv} avaliador(es) já começaram` : 'hoje vale só a sugestão pelos números: cada diretor dá sua nota de 1 a 5']);
    const semCoord = LIGAS.reduce((s, L) => s + L.times.filter(n => !(st.coord || {})[L.cat + '|' + n]).length, 0);
    if (semCoord) pend.push(['📋', `${semCoord} de 15 times sem coordenador`, 'escolher na aba <a href="#/diretoria?aba=ano">2027</a>']);
    const bloco = x => {
      const ts = timesDe(x.L), med = (t, k) => t.reduce((s, a) => s + (a[k] || 0), 0) / (t.length || 1);
      const notas = ts.map(t => med(t, 'nota')), mx = Math.max(5, ...notas);
      const spread = Math.max(...notas) - Math.min(...notas);
      return `<section class="card sec apres__liga"><h2>${x.L.liga} · ${esc(x.L.cat)}</h2><div class="muted small">Diretoria de Esportes: ${DIR_ESP[x.L.cat].map(esc).join(', ')}</div>
        <div class="apres__nums"><div><b>${x.n}</b><span>atletas</span></div><div><b>${x.L.times.length} × ${tam(x.L.cat)}</b><span>times × atletas</span></div><div class="${x.dif < 0 ? 'neg' : x.dif > 0 ? 'pos' : ''}"><b>${x.dif < 0 ? 'faltam ' + -x.dif : x.dif > 0 ? 'sobram ' + x.dif : 'completo'}</b><span>para fechar</span></div><div class="${x.gkDif < 0 ? 'neg' : ''}"><b>${x.gk}/${x.L.times.length}</b><span>goleiros</span></div><div><b>${esc(x.L.faixa)}</b><span>idade de referência</span></div></div>
        <div class="tbl-wrap"><table class="apres__t"><thead><tr><th>Time</th><th class="n">Atletas</th><th class="n">Idade</th><th class="n">GOL</th><th class="n">DEF</th><th class="n">MEI</th><th class="n">ATA</th><th class="n">🦴</th><th>Nota média</th><th>Coordenador</th></tr></thead><tbody>
        ${ts.map((t, i) => { const n = x.L.times[i], co = (st.coord || {})[x.L.cat + '|' + n]; return `<tr><td>${B.badge(n)} <b>${esc(n)}</b></td><td class="n">${t.length}</td><td class="n">${dec1(med(t, 'idade'))}</td><td class="n">${cont(t, a => grp(a) === 'g')}</td><td class="n">${cont(t, a => grp(a) === 'd')}</td><td class="n">${cont(t, a => grp(a) === 'm')}</td><td class="n">${cont(t, a => grp(a) === 'a')}</td><td class="n">${cont(t, a => a.espinha)}</td>
          <td><div class="apres__bar"><i style="width:${(100 * notas[i] / mx).toFixed(1)}%"></i><b>${dec1(notas[i])}</b></div></td><td>${co ? esc(porP[co]?.nome || pname(co)) : '<span class="muted">a definir</span>'}</td></tr>`; }).join('')}
        </tbody></table></div>
        <p class="muted small">Diferença entre o time de maior e o de menor nota média: <b>${dec1(spread)}</b> ponto${spread < 0.25 ? ' (times equilibrados)' : spread < 0.5 ? ' (diferença pequena)' : ' (vale revisar as trocas)'}.</p></section>`;
    };
    $('#app').innerHTML = head + `<div class="apres">
      <section class="card sec apres__capa"><h2>Copa Bagaço – Gigantes da América 2027</h2>
        ${st.final ? `<p class="final" style="padding:6px 10px;border-radius:8px">🔒 <b>Versão final aprovada</b>${st.final.autor ? ' por ' + esc(st.final.autor) : ''} em ${new Date(st.final.quando).toLocaleDateString('pt-BR')}.</p>` : ''}<p>Proposta de montagem dos ${LIGAS.reduce((s, L) => s + L.times.length, 0)} times, a partir de quem jogou no 2º semestre de 2026, das posições informadas pela Diretoria e das notas dos avaliadores.</p>
        <ol class="apres__como"><li><b>Quem joga:</b> quem jogou no 2º semestre de 2026, mais quem a Diretoria chamou de volta, menos quem disse que não vai jogar.</li>
          <li><b>Categoria:</b> pela idade de referência; a Diretoria pode mudar qualquer um (goleiro fica na categoria em que já é goleiro).</li>
          <li><b>Nota (1 a 5):</b> média das notas dos avaliadores; sem avaliação, vale a sugestão pelos números (saldo ajustado, gols por jogo e destaques do jogo, comparados dentro da mesma posição).</li>
          <li><b>Sorteio:</b> um goleiro por time, as 🦴 espinhas (jogadores-chave marcados pelos diretores) espalhadas por igual, depois posição por posição, e trocas até as notas médias, idades e posições ficarem parecidas. Quem a Diretoria fixa 📌 não sai do time.</li></ol>
        <div class="filters"><button class="btn on" onclick="window.print()">🖨️ Salvar em PDF / imprimir</button><span class="muted small">Gerado em ${new Date().toLocaleDateString('pt-BR')} · ${ativos.length} atletas · ${nAv} avaliador(es)</span></div></section>
      <section class="card sec"><h2>O que a Diretoria precisa decidir</h2>${pend.length ? `<div class="apres__pend">${pend.map(([i, t, d]) => `<div><span>${i}</span><div><b>${t}</b><div class="muted small">${d}</div></div></div>`).join('')}</div>` : '<p>Nenhuma pendência: montagem pronta.</p>'}</section>
      ${r.map(bloco).join('')}</div>`;
    return;
  }
  if (aba === 'ano') {
    // estrutura da Copa Bagaço 2027: ligas, times, elencos montados, coordenador, tabela zerada e 1º turno
    st.coord ||= {};
    const rodadas = n => {                      // todos contra todos (método do círculo); com nº ímpar, um time folga por rodada
      const t = [...Array(n).keys()]; if (n % 2) t.push(-1);
      const r = [];
      for (let k = 0; k < t.length - 1; k++) {
        const jogos = [];
        for (let i = 0; i < t.length / 2; i++) { const a = t[i], b = t[t.length - 1 - i]; if (a >= 0 && b >= 0) jogos.push(k % 2 ? [b, a] : [a, b]); }
        r.push({ jogos, folga: t.includes(-1) ? t[t.length - 1 - t.indexOf(-1)] : null });
        t.splice(1, 0, t.pop());
      }
      return r;
    };
    const bloco = L => {
      const ids = st.times[L.cat], montado = ids && Array.isArray(ids.t);
      const elenco = i => montado ? (ids.t[i] || []).map(p => porP[p]).filter(Boolean).sort(porPosicao) : [];
      const chave = n => L.cat + '|' + n;
      const rr = rodadas(L.times.length);
      return `<div class="card sec"><h2>${L.liga} · ${esc(L.cat)}</h2><div class="muted small">Referência: ${esc(L.faixa)} · ${L.times.length} times${montado ? '' : ' · elencos ainda não montados (aba 3. Times)'}</div>
        <div class="grid g3 sec">${L.times.map((n, i) => { const el = elenco(i), co = st.coord[chave(n)] || '';
          return `<div class="time"><div class="time__h ano__h">${B.badge(n)}<b>${esc(n)}</b></div>
            <label class="muted small">Coordenador <select data-coord="${esc(chave(n))}"><option value="">a definir</option>${el.map(a => `<option value="${esc(a.p)}" ${a.p === co ? 'selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label>
            <div class="muted small" style="margin:6px 0">${el.length ? `${el.length} atletas · idade média ${dec1(el.reduce((s, a) => s + (a.idade || 0), 0) / el.length)} · nota ${dec1(el.reduce((s, a) => s + a.nota, 0) / el.length)}` : 'Elenco a definir'}</div>
            ${el.map(a => `<div class="ano__at">${a.goleiro ? '🧤 ' : ''}${esc(a.nome)} <span class="muted small">${a.goleiro ? 'Goleiro' : esc(posTxt(a))}${a.p === co ? ' · coordenador' : ''}</span></div>`).join('')}</div>`; }).join('')}</div>
        <h3 class="sec">Classificação</h3><div class="tbl-wrap"><table><thead><tr><th>#</th><th>Time</th><th class="n">Pts</th><th class="n">J</th><th class="n">V</th><th class="n">E</th><th class="n">D</th><th class="n">GP</th><th class="n">GC</th><th class="n">SG</th></tr></thead><tbody>
        ${L.times.map((n, i) => `<tr><td class="rk">${i + 1}</td><td>${B.badge(n)} ${esc(n)}</td>${'<td class="n">0</td>'.repeat(8)}</tr>`).join('')}</tbody></table></div>
        <h3 class="sec">1º turno: todos contra todos</h3>
        <div class="grid g2">${rr.map((r, k) => `<div class="ano__rod"><b>${k + 1}ª rodada</b> <span class="muted small">data a definir</span>
          ${r.jogos.map(([a, b]) => `<div class="match-row ano__jogo"><span class="dt"><b>--:--</b></span><span class="h"><span class="nm">${esc(L.times[a])}</span>${B.badge(L.times[a])}</span><span class="sc sc--vs">×</span><span class="a">${B.badge(L.times[b])}<span class="nm">${esc(L.times[b])}</span></span></div>`).join('')}
          ${r.folga != null ? `<div class="muted small">Folga: ${esc(L.times[r.folga])}</div>` : ''}</div>`).join('')}</div>
        <p class="muted small">Modelo provisório: um turno com ${rr.length} rodadas de ${rr[0].jogos.length} jogos e um time de folga em cada. O número de turnos, a fase final, as datas e os horários entram quando o regulamento de 2027 sair.</p></div>`;
    };
    const total = LIGAS.reduce((s, L) => s + L.times.length, 0);
    $('#app').innerHTML = head + `<div class="card sec small">Estrutura da <b>Copa Bagaço – Gigantes da América 2027</b>: ${LIGAS.length} ligas e ${total} times. Os elencos vêm da montagem da aba <b>3. Times</b> e mudam junto com ela. O coordenador de cada time é escolhido aqui, entre os atletas do elenco, e fica salvo neste aparelho como o resto da Diretoria.</div>
      ${filtro('ano')}${LIGAS.filter(L => !fcat || L.cat === fcat).map(bloco).join('')}`;
    $('#app').querySelectorAll('[data-coord]').forEach(el => el.onchange = () => { if (el.value) st.coord[el.dataset.coord] = el.value; else delete st.coord[el.dataset.coord]; salvar(st); PAGES.diretoria(q); });
    return;
  }
  if (aba === 'volta') {
    // quem já jogou e não está no semestre atual, agrupado pelo último ano em que jogou
    const atual = B.seasons[0], ult = {};
    for (const m of matches) {
      if (!m.fin) continue;
      for (const [side, l] of [['h', m.hl], ['a', m.al]]) for (const [x, , pos] of l) {
        const o = ult[x] ||= { p: x, j: 0, g: 0, last: '', club: '', cat: '', gk: 0 };
        o.j++; if (pos === 'g') o.gk++;
        if (m.season >= o.last) { o.last = m.season; o.club = side === 'h' ? m.home : m.away; o.cat = m.cat; }
      }
      for (const [k, , x] of m.ev) if (x && ult[x] && (k === 'G' || k === 'P')) ult[x].g++;
    }
    const fora = Object.values(ult).filter(o => o.last !== atual && !porP[o.p]);
    // ---- turnover: quanto do elenco de cada categoria muda de um semestre para o outro ----
    const sems = [...B.seasons].reverse();                       // do mais antigo ao atual
    const elencoSem = {};                                        // sem -> cat -> Set(jogadores)
    for (const m of matches) if (m.fin) for (const l of [m.hl, m.al]) for (const [x] of l) ((elencoSem[m.season] ||= {})[m.cat] ||= new Set()).add(x);
    const todosSem = s => new Set(Object.values(elencoSem[s] || {}).flatMap(z => [...z]));
    const pares = [];
    for (let i = 1; i < sems.length; i++) {
      const a0 = todosSem(sems[i - 1]), a1 = todosSem(sems[i]); if (!a0.size || !a1.size) continue;
      const sairam = [...a0].filter(x => !a1.has(x)).length, entraram = [...a1].filter(x => !a0.has(x)).length;
      const porCat = Object.fromEntries(LIGAS.map(L => { const c0 = elencoSem[sems[i - 1]]?.[L.cat], c1 = elencoSem[sems[i]]?.[L.cat]; return [L.cat, c0?.size && c1 ? [...c0].filter(x => !a1.has(x)).length / c0.size : null]; }));
      pares.push({ de: sems[i - 1], para: sems[i], n0: a0.size, n1: a1.size, sairam, entraram, saida: sairam / a0.size, entrada: entraram / a1.size, porCat });
    }
    const recentes = pares.slice(-6), media = k => recentes.reduce((t, x) => t + x[k], 0) / (recentes.length || 1);
    const mediaCat = c => { const v = recentes.map(x => x.porCat[c]).filter(x => x != null); return v.length ? v.reduce((t, x) => t + x, 0) / v.length : media('saida'); };
    const pctf = v => Math.round(v * 100) + '%';
    // ---- vagas por categoria e sugestão de quem chamar ----
    const tam2 = c => +(st.cfg[c] || 14);
    const vagas = Object.fromEntries(LIGAS.map(L => {
      const ativos = lista.filter(a => !a.fora && a.cat === L.cat);
      const alvo = L.times.length * tam2(L.cat), duvida = ativos.filter(a => a.part === 'duvida').length;
      const perda = Math.round(duvida * mediaCat(L.cat));  // parte dos "dúvida" tende a não vir, no ritmo do turnover
      return [L.cat, { alvo, tem: ativos.length, gk: ativos.filter(a => a.goleiro).length, falta: Math.max(0, alvo - ativos.length + perda), perda }];
    }));
    const anoNum = s => +s.slice(0, 4) + (s.includes('2º') ? .5 : 0), agora = anoNum(atual);
    for (const o of fora) {
      o.idade = idadeEm(o.p); o.goleiro = o.gk > o.j / 2;
      o.cat27 = o.goleiro && LIGAS.some(L => L.cat === o.cat) && o.cat !== 'Super Master' ? o.cat : catPorIdade(o.idade);
      o.nSem = new Set(matches.filter(m => m.fin && [...m.hl, ...m.al].some(([x]) => x === o.p)).map(m => m.season)).size;
      const anos = agora - anoNum(o.last);                       // há quanto tempo parou
      const rec = Math.max(0, 1 - (anos - .5) / 4), freq = Math.min(1, o.j / o.nSem / 12), gol = Math.min(1, o.g / o.j / .5);
      o.sug = Math.round((.5 * rec + .4 * freq + .1 * (o.goleiro ? freq : gol)) * 100);
    }
    const vcat = q.get('vcat') || '', vgk = q.get('vgk') === '1';
    const filtrados = fora.filter(o => (!vcat || o.cat27 === vcat) && (!vgk || o.goleiro));
    const sugeridos = LIGAS.filter(L => !vcat || L.cat === vcat).map(L => {
      const v = vagas[L.cat], semGk = Math.max(0, L.times.length - v.gk);
      const cand = fora.filter(o => o.cat27 === L.cat && !st.incluir.includes(o.p)).sort((a, b) => b.sug - a.sug);
      const gks = cand.filter(o => o.goleiro).slice(0, semGk), linha = cand.filter(o => !o.goleiro && (!vgk)).slice(0, Math.max(0, v.falta - gks.length));
      return { L, v, semGk, lista: [...gks, ...linha] };
    });
    const grupos = {};
    for (const o of filtrados) (grupos[o.last.startsWith('2026') ? '2026 · só no 1º semestre' : o.last.slice(0, 4)] ||= []).push(o);
    const chaves = Object.keys(grupos).sort().reverse();
    const linha = o => { const inc = st.incluir.includes(o.p); return `<div class="tl"><span class="quem">${foto(o.p)}<span><a href="#/jogador/${encodeURIComponent(o.p)}">${esc(pname(o.p))}</a>${o.goleiro ? ' 🧤' : ''} <span class="pill">${esc(o.cat27)}</span><br>
      <span class="muted small">${o.idade ?? '?'} anos · último: ${esc(B.cname(o.club))} ${esc(o.cat)} ${esc(o.last)} · ${o.j} jogos em ${o.nSem} sem. · ${o.g} gols · chance ${o.sug}</span></span></span>
      <button class="btn ${inc ? 'on' : ''}" data-inc="${esc(o.p)}">${inc ? '✓ Incluído' : 'Incluir'}</button></div>`; };
    const lk = o => '#/diretoria?' + new URLSearchParams({ aba: 'volta', ...(vcat ? { vcat } : {}), ...(vgk ? { vgk: '1' } : {}), ...o });
    $('#app').innerHTML = head + `
      <div class="card sec"><h2>Turnover: quanto o elenco muda</h2>
        <div class="kpis" style="box-shadow:none;margin:8px 0"><div class="kpi"><div class="num">${pctf(media('saida'))}</div><div class="lbl">dos atletas não voltam no semestre seguinte</div></div><div class="kpi"><div class="num">${pctf(media('entrada'))}</div><div class="lbl">do elenco de cada semestre é gente que não jogou no anterior</div></div>
        ${LIGAS.map(L => `<div class="kpi"><div class="num">${pctf(mediaCat(L.cat))}</div><div class="lbl">saem da ${esc(L.cat)}</div></div>`).join('')}</div>
        <details><summary class="muted small">Ver semestre a semestre (média dos últimos ${recentes.length})</summary><div class="tbl-wrap"><table><thead><tr><th>De → para</th><th class="n">Atletas</th><th class="n">Saíram</th><th class="n">Entraram</th></tr></thead><tbody>
        ${[...pares].reverse().map(x => `<tr><td>${esc(x.de)} → ${esc(x.para)}</td><td class="n">${x.n0} → ${x.n1}</td><td class="n">${x.sairam} (${pctf(x.saida)})</td><td class="n">${x.entraram} (${pctf(x.entrada)})</td></tr>`).join('')}</tbody></table></div>
        <p class="muted small">Conta quem entrou em campo (escalação registrada no site). 2023-2º semestre não tem jogos registrados, então a passagem 2023-1º → 2024-1º cobre um ano.</p></details></div>
      <div class="seg sec">${[['', 'Todas'], ...LIGAS.map(L => [L.cat, L.cat])].map(([k, n]) => `<a class="segl ${vcat === k ? 'on' : ''}" href="${lk({ vcat: k })}">${esc(n)}</a>`).join('')}</div>
      <div class="seg" style="margin-left:6px"><a class="segl ${vgk ? '' : 'on'}" href="${lk({ vgk: '' })}">Todos</a><a class="segl ${vgk ? 'on' : ''}" href="${lk({ vgk: '1' })}">🧤 Só goleiros</a></div>
      <div class="card sec"><h2>Sugeridos para chamar de volta</h2>
        <p class="muted small">Para cada categoria: vagas = times × atletas por time, menos quem já está confirmado, mais a parte dos "dúvida" que tende a não vir (pelo turnover da categoria). Times sem goleiro puxam primeiro um goleiro. A ordem segue a "chance": parou há pouco tempo (50%), jogava bastante por semestre (40%) e gols por jogo (10%). É só sugestão: quem decide e chama é a Diretoria.</p>
        ${sugeridos.map(({ L, v, semGk, lista: l }) => `<h3 style="margin-top:14px">${esc(L.cat)} <span class="muted small">· ${v.tem} de ${v.alvo}${v.perda ? `, ~${v.perda} dúvida(s) podem não vir` : ''} · ${v.falta ? `faltam ${v.falta}` : 'completo'}${semGk ? ` · ${semGk} time(s) sem goleiro` : ''}</span></h3>
          ${l.length ? l.map(linha).join('') : `<div class="muted small">${v.falta || semGk ? 'Sem candidatos nessa faixa de idade.' : 'Nenhuma vaga sobrando.'}</div>`}`).join('')}</div>
      ${st.incluir.length ? `<div class="card sec"><b>✓ ${st.incluir.length} incluído(s) para 2027</b></div>` : ''}
      <h2 class="sec">Todos que pararam${vcat ? ' · ' + esc(vcat) : ''} <span class="muted small">(${filtrados.length})</span></h2>
      <div class="filters">${chaves.map(k => `<a class="btn" href="#" onclick="const d=document.getElementById('g-${k.replace(/\W/g, '')}');d.open=true;d.scrollIntoView();return false">${esc(k.split(' ')[0])} <span class="muted small">(${grupos[k].length})</span></a>`).join('')}</div>
      ${chaves.map((k, i) => `<details class="card sec" id="g-${k.replace(/\W/g, '')}" ${i === 0 ? 'open' : ''}><summary><b>${esc(k)}</b> <span class="muted small">· ${grupos[k].length} atletas</span></summary>
        ${grupos[k].sort((a, b) => b.sug - a.sug).map(linha).join('')}</details>`).join('')}`;
    $('#app').querySelectorAll('[data-inc]').forEach(b => b.onclick = () => {
      const x = b.dataset.inc, i = st.incluir.indexOf(x); if (i >= 0) st.incluir.splice(i, 1); else st.incluir.push(x);
      salvar(st); PAGES.diretoria(q);
    });
    return;
  }

  if (aba === 'categorias') {
    // sugestões de mudança de categoria: move quem está mais perto da idade-limite, até cada categoria chegar ao tamanho-alvo
    const sim = lista.filter(a => !a.fora).map(a => ({ ...a }));
    const cont = c => sim.filter(a => a.cat === c).length, alvoDe = c => LIGAS.find(L => L.cat === c).times.length * tam(c);
    const moves = [];
    // em cascata: a falta numa categoria é coberta pela vizinha; se a vizinha ficar curta, ela puxa da próxima
    const mover = (de, para, maisVelho) => {
      const c = sim.filter(a => a.cat === de && !a.fixo && !a.goleiro).sort((x, y) => maisVelho ? (y.idade || 0) - (x.idade || 0) : (x.idade || 99) - (y.idade || 99))[0];
      if (!c) return false; moves.push({ p: c.p, de, para }); c.cat = para; return true;
    };
    const cats = LIGAS.map(L => L.cat), d = i => cont(cats[i]) - alvoDe(cats[i]);
    for (let guard = 0; guard < 400; guard++) {
      let feito = false;
      for (let i = 0; i < cats.length && !feito; i++) {
        if (d(i) >= 0) continue;
        const acima = cats.slice(i + 1).reduce((s, c, k) => s + d(i + 1 + k), 0), abaixo = cats.slice(0, i).reduce((s, c, k) => s + d(k), 0);
        if (i + 1 < cats.length && acima > 0) feito = mover(cats[i + 1], cats[i], false);       // o mais novo da categoria de cima desce
        else if (i > 0 && abaixo > 0) feito = mover(cats[i - 1], cats[i], true);                 // o mais velho da categoria de baixo sobe
      }
      if (!feito) break;
    }
    const final = {}; for (const m of moves) final[m.p] = { p: m.p, de: final[m.p]?.de || m.de, para: m.para };
    const lst = Object.values(final).filter(m => m.de !== m.para);
    const gkFalta = resumo().filter(x => x.gkDif < 0);
    $('#app').innerHTML = head + painel() + `
      <div class="card sec"><h2>Tamanho dos times</h2><div class="muted small" style="margin-bottom:8px">Quantos atletas cada time deve ter (5 times por categoria). O painel acima mostra quantos faltam ou sobram.</div>
      <div class="filters">${LIGAS.map(L => `<label class="small">${esc(L.cat)} <input class="numin" type="number" min="8" max="30" value="${tam(L.cat)}" data-tam="${esc(L.cat)}"> por time</label>`).join('')}</div></div>
      <div class="card sec"><h2>Movimentações sugeridas (${lst.length})</h2>
      <div class="muted small" style="margin-bottom:8px">Para completar as categorias, o app sugere mover quem está mais perto da idade-limite: o mais velho sobe de categoria, o mais novo desce. Goleiros não entram (ficam na categoria em que são goleiros). Quem mudar por qualidade ou condição física, troque direto na aba Atletas.</div>
      ${lst.length ? lst.map(m => { const a = porP[m.p]; return `<div class="tl"><span class="quem">${foto(m.p)}<span>${esc(a.nome)}<br><span class="muted small">${a.idade ?? '?'} anos · ${esc(m.de)} → <b>${esc(m.para)}</b>${a.part === 'duvida' ? ' · ❓' : ''}</span></span></span><button class="btn" data-mv="${esc(m.p)}" data-para="${esc(m.para)}">Aplicar</button></div>`; }).join('') + `<div class="filters sec"><button class="btn on" id="mvall">Aplicar todas</button></div>` : '<div class="muted">Nada a mover: as categorias já batem com o tamanho escolhido, ou não dá para completar só movendo atletas.</div>'}
      </div>
      ${gkFalta.length ? `<div class="card sec"><h2>🧤 Goleiros</h2>${gkFalta.map(x => `<div class="evt">⚠️ <b>${esc(x.L.cat)}</b>: ${x.gk} goleiro(s) para ${x.L.times.length} times. Faltam ${-x.gkDif}.</div>`).join('')}
        <div class="muted small">Opções: marcar como goleiro alguém da categoria (aba Atletas, Posição = Goleiro) ou cadastrar um atleta novo como goleiro.</div></div>` : ''}`;
    $('#app').querySelectorAll('[data-tam]').forEach(i => i.onchange = () => { st.cfg[i.dataset.tam] = Math.max(8, Math.min(30, +i.value || 14)); salvar(st); PAGES.diretoria(q); });
    const aplicar = (p, para) => { (st.aj[p] ||= {}).cat = para; };
    $('#app').querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { aplicar(b.dataset.mv, b.dataset.para); salvar(st); PAGES.diretoria(q); });
    $('#mvall') && ($('#mvall').onclick = () => { lst.forEach(m => aplicar(m.p, m.para)); salvar(st); PAGES.diretoria(q); });
    return;
  }

  if (aba === 'atletas') {
    const cont = LIGAS.map(L => { const g = lista.filter(a => !a.fora && a.cat === L.cat); return `<div class="kpi"><div class="num">${g.length}</div><div class="lbl">${esc(L.cat)} · ${g.filter(a => a.goleiro).length} goleiros</div></div>`; }).join('');
    $('#app').innerHTML = head + `<details class="card sec small"><summary><b>Como esta lista funciona</b> <span class="muted">quem entra, categoria, nota e posição</span></summary><p>Lista com quem jogou no <b>2º semestre de 2026</b>. Quem parou antes aparece na aba <b>Chamar de volta</b>, onde dá para incluir. A <b>categoria</b> começa pela faixa de idade de referência e a <b>nota sugerida</b> (1 a 5) vem dos últimos 4 semestres e junta três medidas, testadas na aba Teste: o <b>saldo ajustado</b> (saldo de gols do time com ele em campo, corrigido pela força dos companheiros e dos adversários), os <b>gols por jogo</b> e os <b>destaques do jogo</b> das súmulas, esses dois comparados só com quem joga na mesma posição. Goleiro: gols sofridos no lugar dos gols. Presença e número de jogos não contam como qualidade; quem tem poucos jogos fica mais perto do meio. A nota dos avaliadores vale por cima da sugestão. A <b>posição</b> vem da escalação mais frequente no site: corrija e adicione a 2ª posição quando precisar (a posição decide com quem os gols e destaques dele são comparados e ajuda a equilibrar os times por posição). Goleiros ficam presos à categoria em que já são goleiros (Sênior ou Master). A nota pelos números ("sug.") é só uma sugestão e não mede quem joga bem: o ideal é cada avaliador dar a sua nota de 1 a 5, e o app usa a média. Os ajustes ficam salvos neste aparelho; para juntar avaliações, cada um exporta as suas notas e alguém importa todas.</p></details>
      ${painel()}
      <div class="card sec avalia"><b>Quem está avaliando?</b> <input id="eu" value="${esc(eu)}" placeholder="seu nome" maxlength="30">
        <span class="muted small">Cada membro da Diretoria (ou coordenador) dá a sua nota; o app usa a <b>média</b> de todas as avaliações. ${Object.keys(st.notas).filter(k => nNotas(k)).map(k => `<span class="pill">${esc(k)}: ${nNotas(k)}</span>`).join(' ')}</span>
        <div class="filters" style="margin-top:6px"><button class="btn" id="expNotas">📤 Exportar minhas notas</button><label class="btn">📥 Importar notas de outro avaliador<input type="file" id="impNotas" accept=".json" multiple hidden></label></div></div>
      ${st.incluir.length ? `<div class="muted small sec">${st.incluir.length} atleta(s) reincluído(s) pela aba <a href="#/diretoria?aba=volta">Chamar de volta</a>.</div>` : ''}
      <div class="filters"><button class="btn on" id="bnovo">➕ Cadastrar novo atleta</button></div>
      <form id="fnovo" class="card sec novo" hidden>
        <h3>Novo atleta</h3>
        <label>Nome<input name="nome" required maxlength="60" placeholder="Como é conhecido na turma"></label>
        <label>Idade<input name="idade" type="number" min="18" max="99" placeholder="anos"></label>
        <label>Posição<select name="det1">${DETS.map(d => `<option ${d === 'Meia' ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
        <label>2ª posição<select name="det2"><option value="">—</option>${DETS.map(d => `<option>${d}</option>`).join('')}</select></label>
        <label>Categoria<select name="cat"><option value="">Pela idade</option>${LIGAS.map(L => `<option>${L.cat}</option>`).join('')}</select></label>
        <div class="filters"><button class="btn on" type="submit">Salvar</button><button class="btn" type="button" id="cnovo">Cancelar</button></div>
        <div class="muted small">Atleta novo entra com nota 3 (sem histórico); ajuste a nota na lista.</div>
      </form>${filtro('')}
      <div class="seg" style="margin-left:6px">${[['', 'Todas'], ...Object.entries(POSN), ['x', '❔ Sem posição exata']].map(([k, n]) => `<a class="segl ${(q.get('pos') || '') === k ? 'on' : ''}" href="#/diretoria?${new URLSearchParams({ ...(fcat ? { cat: fcat } : {}), ...(q.get('part') ? { part: q.get('part') } : {}), pos: k })}">${n}</a>`).join('')}</div>
      <div class="seg" style="margin-left:6px">${[['', 'Todos'], ['sim', '✅'], ['duvida', '❓'], ['nao', '❌']].map(([k, n]) => `<a class="segl ${(q.get('part') || '') === k ? 'on' : ''}" href="#/diretoria?${new URLSearchParams({ ...(fcat ? { cat: fcat } : {}), ...(q.get('pos') ? { pos: q.get('pos') } : {}), part: k })}">${n}</a>`).join('')}</div>
      <div class="card sec"><input id="fbusca" class="busca2" placeholder="Filtrar atleta…"><div class="tbl-wrap"><table id="tat"><thead><tr><th>Atleta</th><th class="n">Idade</th><th class="n">Jogos/sem</th><th>2027</th><th>Posição</th><th>2ª posição</th><th>Categoria</th><th>Minha nota</th><th>Média</th></tr></thead><tbody>
      ${lista.filter(a => (q.get('part') === 'nao' || !a.fora) && (!fcat || a.cat === fcat) && (!q.get('part') || a.part === q.get('part')) && (!q.get('pos') || (q.get('pos') === 'x' ? !a.det : a.pos1 === q.get('pos') || a.pos2 === q.get('pos')))).map(a => `<tr data-n="${esc(a.nome.toLowerCase())}"><td class="quem">${a.novo ? `<span class="av av--i">${esc(a.nome.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase())}</span>${esc(a.nome)} <span class="pill">novo</span> <button class="btn mini" data-del="${esc(a.p.slice(5))}" title="Remover">✕</button>` : `${foto(a.p)}<a href="#/jogador/${encodeURIComponent(a.p)}">${esc(a.nome)}</a>`} ${a.fora ? '' : `<button class="btn mini tirar" data-tirar="${esc(a.p)}" title="Tirar ${esc(a.nome)} de 2027">✕ Tirar</button>`}</td><td class="n">${a.idade ?? '–'}</td><td class="n">${a.novo ? '–' : dec1(a.porSem)}</td>
        <td><select data-p="${esc(a.p)}" data-k="part"><option value="">—</option>${Object.entries(PARTN).map(([k, n]) => `<option value="${k}" ${k === a.part ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
        <td>${selDet(a.p, 'det1', a.det, a.pos1, POSN[a.pos1] + ' – qual?')}${!a.novo && a.pos1 !== a.posAuto ? ` <span class="muted small">(site: ${POSN[a.posAuto]})</span>` : ''}</td>
        <td>${selDet(a.p, 'det2', a.det2, a.pos2, a.pos2 ? POSN[a.pos2] + ' – qual?' : '—')}</td>
        <td>${a.fixo ? `<span class="pill">${esc(a.cat)}</span>` : `<select data-p="${esc(a.p)}" data-k="cat">${LIGAS.map(L => `<option ${L.cat === a.cat ? 'selected' : ''}>${L.cat}</option>`).join('')}</select>`}</td>
        <td><select data-p="${esc(a.p)}" data-k="nota" ${eu ? '' : 'disabled title="Informe seu nome acima"'}><option value="">—</option>${[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map(n => `<option value="${n}" ${n === st.notas[eu]?.[a.p] ? 'selected' : ''}>${String(n).replace('.', ',')}</option>`).join('')}</select></td>
        <td class="n">${a.nAval ? `<b>${dec1(a.nota)}</b> <span class="muted small" title="${esc(avaliacoes(a.p).map(([k, v, w]) => k + ': ' + dec1(v) + (w < 1 ? ' (peso ½, próprio time)' : '')).join(', '))}">(${a.nAval})</span>` : `<span class="muted small" title="sugestão pelos números de jogo">sug. ${a.notaAuto}</span>`}</td></tr>`).join('')}
      </tbody></table></div>
      ${(() => { const f = lista.filter(a => a.fora && (!fcat || a.cat === fcat)); return f.length ? `<details class="sec forabox"><summary><b>❌ Fora de 2027 (${f.length})</b> <span class="muted small">quem não vai jogar não entra na montagem</span></summary>${f.map(a => `<div class="tl"><span class="quem">${foto(a.p)}<span>${esc(a.nome)}<br><span class="muted small">${a.goleiro ? 'Goleiro' : POSN[a.pos1]} · ${esc(a.cat)}${FORA_SALVOS.has(a.p) && st.aj[a.p]?.fora === undefined ? ' · confirmado pela Diretoria' : ''}</span></span></span><button class="btn mini" data-volta="${esc(a.p)}">↩ Trazer de volta</button></div>`).join('')}</details>` : ''; })()}
      <div class="filters sec"><button class="btn on" id="exportar">💾 Salvar ajustes para todos</button><button class="btn" id="zerar">Desfazer meus ajustes</button></div>
      <div class="muted small">"Salvar para todos" baixa um arquivo com as posições, os atletas novos e quem está fora de 2027. Mande esse arquivo para o Claude: ele grava no app e as posições passam a valer em qualquer aparelho.</div></div>`;
    $('#exportar').onclick = () => {
      const out = {};
      for (const a of lista) if (!a.novo && (a.pos1 !== a.posAuto || a.pos2 || POS_SALVAS[a.p])) out[a.p] = a.pos2 ? [a.pos1, a.pos2] : [a.pos1];
      const foraT = lista.filter(a => a.fora && !a.novo).map(a => a.p);
      const detalhe = Object.fromEntries(lista.filter(a => !a.novo && (a.det || a.det2)).map(a => [a.p, [a.det || '', a.det2 || '']]));
      const nv = lista.filter(a => a.novo).map(a => ({ id: a.p.slice(5), nome: a.nome, idade: a.idade, pos1: a.pos1, pos2: a.pos2, det1: a.det, det2: a.det2, cat: a.cat }));
      const blob = new Blob([JSON.stringify({ tipo: 'posicoes-bagaco', data: new Date().toISOString().slice(0, 10), posicoes: out, detalhe, novos: nv, fora: foraT }, null, 1)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), aEl = document.createElement('a');
      aEl.href = url; aEl.download = 'posicoes-bagaco.json'; document.body.appendChild(aEl); aEl.click(); aEl.remove();
      $('#exportar').textContent = `✅ Arquivo gerado (${Object.keys(out).length} posições, ${nv.length} novos)`;
    };
    $('#app').querySelectorAll('[data-k]').forEach(el => el.onchange = () => {
      const v = el.type === 'checkbox' ? el.checked : el.dataset.k === 'nota' ? +el.value : el.value;
      if (el.dataset.k === 'nota') { const n = st.notas[eu] ||= {}; if (v) n[el.dataset.p] = v; else delete n[el.dataset.p]; salvar(st); PAGES.diretoria(q); return; }
      if (el.dataset.k === 'det1' || el.dataset.k === 'det2') {
        const o = st.aj[el.dataset.p] ||= {}, a = porP[el.dataset.p];
        o.pos1 ||= a.pos1; o.pos2 ??= a.pos2;
        if (el.dataset.k === 'det1') { o.det1 = v; o.pos1 = DET2POS[v]; if (o.det2 === v) { o.det2 = ''; o.pos2 = ''; } }
        else { o.det2 = v; o.pos2 = v ? DET2POS[v] : ''; }
        salvar(st); PAGES.diretoria(q); return;
      }
      if (el.dataset.k === 'pos1' || el.dataset.k === 'pos2') { const o = st.aj[el.dataset.p] ||= {}; const a = porP[el.dataset.p]; o.pos1 ||= a.pos1; o.pos2 ??= a.pos2; }
      if (el.dataset.k === 'part') { const o = st.aj[el.dataset.p] ||= {}; o.fora = v === 'nao'; }
      ajusta(el.dataset.p, el.dataset.k, v); if (el.dataset.k !== 'nota') PAGES.diretoria(q);
    });
    $('#app').querySelectorAll('[data-tirar]').forEach(b => b.onclick = () => { ajusta(b.dataset.tirar, 'fora', true); PAGES.diretoria(q); });
    $('#app').querySelectorAll('[data-volta]').forEach(b => b.onclick = () => { const o = st.aj[b.dataset.volta] ||= {}; o.fora = false; if (o.part === 'nao') delete o.part; salvar(st); PAGES.diretoria(q); });
    $('#eu').onchange = e => { st.eu = e.target.value.trim(); salvar(st); PAGES.diretoria(q); };
    $('#expNotas').onclick = () => {
      if (!eu) return alert('Informe seu nome antes.');
      const blob = new Blob([JSON.stringify({ tipo: 'notas-bagaco-2027', avaliador: eu, data: new Date().toISOString(), notas: st.notas[eu] || {} })], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `notas-${eu.toLowerCase().replace(/\W+/g, '-')}.json`; document.body.appendChild(a); a.click(); a.remove();
    };
    $('#impNotas').onchange = async e => {
      const ok = [];
      for (const f of e.target.files) {
        try { const d = JSON.parse(await f.text()); if (d.tipo !== 'notas-bagaco-2027' || !d.avaliador) throw 0; st.notas[d.avaliador] = d.notas; ok.push(d.avaliador); }
        catch { alert('Arquivo inválido: ' + f.name); }
      }
      salvar(st); if (ok.length) alert('Notas importadas: ' + ok.join(', ')); PAGES.diretoria(q);
    };
    $('#bnovo').onclick = () => { $('#fnovo').hidden = false; $('#fnovo').nome.focus(); };
    $('#cnovo').onclick = () => { $('#fnovo').hidden = true; };
    $('#fnovo').onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target), nome = (f.get('nome') || '').trim();
      if (!nome) return;
      st.novos.push({ id: Date.now().toString(36), nome, idade: f.get('idade') || null, det1: f.get('det1'), det2: f.get('det2') === f.get('det1') ? '' : f.get('det2'), pos1: DET2POS[f.get('det1')], pos2: f.get('det2') && f.get('det2') !== f.get('det1') ? DET2POS[f.get('det2')] : '', cat: f.get('cat') || null });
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
  const modo = q.get('modo') || 'lista';
  const resumoPos = t => { const c = {}; for (const a of t) { const k = a.goleiro ? 'GOL' : (a.det || POSN[a.pos1]).slice(0, 3).toUpperCase(); c[k] = (c[k] || 0) + 1; } return ['GOL', 'ZAG', 'LAT', 'DEF', 'VOL', 'MEI', 'ATA'].filter(k => c[k]).map(k => c[k] + ' ' + k).join(', '); };
  const eq = st.cfg.equilibrio || 'ambos';
  const cmp = q.get('cmp') || '';
  const versoesHTML = (L, ids) => {
    const vs = (st.versoes || {})[L.cat] || []; if (!vs.length) return '';
    const onde = t => { const o = {}; t.forEach((x, i) => x.forEach(p => o[p] = i)); return o; };
    let diff = '';
    const [cc, ci] = cmp.split('|');
    if (cc === L.cat && vs[+ci]) {
      const v = vs[+ci], a0 = onde(v.t), a1 = onde(ids.t), med = t => t.reduce((s, p) => s + (porP[p]?.nota || 0), 0) / (t.filter(p => porP[p]).length || 1);
      const mud = [...new Set([...Object.keys(a0), ...Object.keys(a1)])].filter(p => porP[p] && a0[p] !== a1[p]).sort((x, y) => porP[x].nome.localeCompare(porP[y].nome));
      const nm = i => i == null ? 'sem time' : L.times[i];
      diff = `<div class="vdiff"><b>"${esc(v.n)}" comparada com a montagem atual</b><div class="small">${mud.length ? mud.length + ' atleta(s) em outro time:' : 'Nenhum atleta mudou de time.'}</div>
        ${mud.map(p => `<div class="small">${esc(porP[p].nome)}: ${esc(nm(a0[p]))} → <b>${esc(nm(a1[p]))}</b></div>`).join('')}
        <div class="small muted" style="margin-top:4px">Nota média por time (versão → atual): ${L.times.map((n, i) => `${esc(n)} ${dec1(med(v.t[i] || []))} → ${dec1(med(ids.t[i]))}`).join(' · ')}</div></div>`;
    }
    const lk = extra => '#/diretoria?' + new URLSearchParams({ ...Object.fromEntries(q), aba: 'times', ...extra });
    return `<div class="versoes"><span class="muted small">Versões salvas:</span> ${vs.map((v, i) => `<span class="vchip"><b>${esc(v.n)}</b><span class="muted small">${new Date(v.quando).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}${v.autor ? ' · ' + esc(v.autor) : ''}</span>
      <a href="${lk({ cmp: cmp === L.cat + '|' + i ? '' : L.cat + '|' + i })}">${cmp === L.cat + '|' + i ? 'fechar' : 'comparar'}</a><button class="lnk" data-abrirv="${esc(L.cat)}|${i}">abrir</button><button class="lnk" data-apagav="${esc(L.cat)}|${i}" title="Apagar">🗑</button></span>`).join('')}</div>${diff}`;
  };
  st.regras ||= [];
  const normHTML = () => {
    const av = Object.entries(escala.stats);
    if (!escala.ok) return `<div class="muted" style="margin-top:6px">⚖️ <b>Diretor rigoroso x generoso:</b> com 3 ou mais diretores com pelo menos 15 notas cada, o app pode pôr todos na mesma escala (hoje: ${av.length} diretor(es) com 15+ notas).</div>`;
    return `<label style="display:block;margin-top:8px"><input type="checkbox" id="normaliza" ${escala.ativo ? 'checked' : ''}> ⚖️ <b>Corrigir diretor rigoroso ou generoso</b></label><div class="muted">Média de cada diretor: ${av.map(([k, e]) => `${esc(k)} ${dec1(e.mu)}`).join(' · ')} (todos: ${dec1(escala.mu)}). Ligado, um 4 de quem costuma dar nota baixa vale mais que um 4 de quem dá nota alta. Mudar sorteia de novo.</div>`;
  };
  // versão final aprovada: trava os times
  const fin = st.final;
  const finalHTML = fin ? `<div class="card sec final">🔒 <b>Versão final aprovada</b>${fin.autor ? ' por ' + esc(fin.autor) : ''} em ${new Date(fin.quando).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}. Os times estão travados. <button class="btn" id="reabrir">Reabrir para mudanças</button></div>`
    : `<div class="filters sec"><button class="btn" id="fechar">🔒 Fechar versão final</button><span class="muted small">trava os times de todas as ligas, com data e quem aprovou</span></div>`;
  // candidatos a goleiro quando a liga tem menos goleiros que times
  const candGk = (L, grupo) => {
    const falta = L.times.length - grupo.filter(a => a.goleiro).length; if (falta <= 0) return '';
    const c = grupo.filter(a => !a.goleiro && a.gkj > 0).sort((x, y) => y.gkj - x.gkj).slice(0, 8);
    const ix = LIGAS.indexOf(L), vizinhos = lista.filter(a => !a.fora && a.goleiro && ix > 0 && a.cat === LIGAS[ix - 1].cat && (a.idade || 0) > LIGAS[ix - 1].ate).sort((x, y) => (y.idade || 0) - (x.idade || 0)).slice(0, 5);
    return `<div class="gkc sec"><b>🧤 Faltam ${falta} goleiro(s) na ${esc(L.cat)}</b>
      ${c.length ? `<div class="small">Atletas da ${esc(L.cat)} que já jogaram no gol nos últimos 4 semestres:</div>${c.map(a => `<div class="tl"><span class="quem">${foto(a.p)}<span>${esc(a.nome)}<br><span class="muted small">${a.gkj} jogo(s) no gol · ${a.gkj ? dec1(a.gs / a.gkj) + ' gols sofridos/jogo · ' : ''}${a.idade ?? '?'} anos</span></span></span><button class="btn" data-virargk="${esc(a.p)}">Virar goleiro</button></div>`).join('')}` : `<div class="small">Ninguém da ${esc(L.cat)} jogou no gol nos últimos 4 semestres.</div>`}
      ${vizinhos.length ? `<div class="small" style="margin-top:6px">Goleiros da ${esc(LIGAS[ix - 1].cat)} que já têm idade de ${esc(L.cat)} (para a Diretoria conversar):</div>${vizinhos.map(a => `<div class="tl"><span class="quem">${foto(a.p)}<span>🧤 ${esc(a.nome)}<br><span class="muted small">${a.idade} anos · ${a.gkj} jogo(s) no gol · ${a.gkj ? dec1(a.gs / a.gkj) : '–'} gols sofridos/jogo</span></span></span><button class="btn" data-levargk="${esc(a.p)}|${esc(L.cat)}">Levar para a ${esc(L.cat)}</button></div>`).join('')}` : ''}</div>`;
  };
  const regrasHTML = () => {
    const tDe = {}; for (const L of LIGAS) (st.times[L.cat]?.t || []).forEach((t, i) => t.forEach(p => tDe[p] = L.cat + i));
    const ops = lista.filter(a => !a.fora && (!fcat || a.cat === fcat)).map(a => `<option value="${esc(a.p)}">${esc(a.nome)} · ${esc(a.cat)}</option>`).join('');
    const linhas = st.regras.map((r, i) => {
      const A = porP[r.a], Bb = porP[r.b]; if (!A || !Bb) return '';
      const ok = A.cat !== Bb.cat ? null : tDe[r.a] != null && tDe[r.b] != null && ((tDe[r.a] === tDe[r.b]) === (r.t === 'junto'));
      return `<div class="regra">${ok === null ? '⚪' : ok ? '✅' : '⚠️'} <b>${esc(A.nome)}</b> ${r.t === 'junto' ? 'joga junto com' : 'nunca no mesmo time que'} <b>${esc(Bb.nome)}</b>${ok === null ? ' <span class="muted small">(ligas diferentes)</span>' : ok ? '' : ' <span class="small neg">não cumprida: sorteie de novo</span>'} <button class="lnk" data-regdel="${i}" title="Apagar regra">🗑</button></div>`;
    }).join('');
    return `<details class="card sec small" ${st.regras.length ? 'open' : ''}><summary><b>👥 Juntar ou separar atletas</b> <span class="muted">${st.regras.length ? st.regras.length + ' regra(s)' : 'pai e filho juntos, dupla que não pode jogar junta…'}</span></summary>
      ${linhas}<form id="freg" class="regra-f"><select name="a" required><option value="">Atleta…</option>${ops}</select><select name="t"><option value="junto">joga junto com</option><option value="separado">nunca no mesmo time que</option></select><select name="b" required><option value="">Atleta…</option>${ops}</select><button class="btn">Adicionar</button></form>
      <div class="muted">O sorteio passa a respeitar as regras. Ao adicionar, a liga é sorteada de novo (os 📌 fixados continuam e dá para desfazer).</div></details>`;
  };
  const ult = desfLer().slice(-1)[0];
  const barraDesf = ult ? `<div class="filters sec"><button class="btn" id="desfazer">↩️ Desfazer: ${esc(ult.rotulo)}</button><span class="muted small">às ${new Date(ult.quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · guarda as últimas 15 mudanças neste aparelho</span></div>` : '';
  // ---------- Modo FIFA: campo com formação, titulares, banco e ficha do atleta ----------
  st.campo ||= {};
  const overall = a => a.nAval ? a.nota : a.score || a.notaAuto;
  const ov100 = v => Math.round(40 + (v - 1) * 14.75);   // nota 1–5 mostrada de 40 a 99, como no videogame
  const PAPEL_DET = { ZAG: 'Zagueiro', LAT: 'Lateral', VOL: 'Volante', MEI: 'Meia', ATA: 'Atacante' };
  const encaixe = (a, papel) => {   // quanto o atleta serve na função do campo (1 = posição dele)
    if (papel === 'GOL') return a.goleiro ? 1 : a.gkj > 0 ? 0.3 : 0;
    const det = PAPEL_DET[papel], grp = DET2POS[det];
    if (a.goleiro) return a.det2 === det ? 0.8 : a.pos2 === grp ? 0.4 : 0;
    if (a.det === det) return 1; if (a.det2 === det) return 0.8;
    if (!a.det && a.pos1 === grp) return 0.85; if (a.pos1 === grp) return 0.6;
    if (a.pos2 === grp) return 0.5; return 0.1;
  };
  const escalarAuto = (t, f) => {
    const slots = FORM[f], xi = Array(slots.length).fill(null), usados = new Set(), ORD = ['GOL', 'ZAG', 'LAT', 'VOL', 'ATA', 'MEI'];
    const nGk = t.filter(a => a.goleiro).length;
    const ordem = slots.map((s, i) => i).sort((x, y) => ORD.indexOf(slots[x].r) - ORD.indexOf(slots[y].r));
    for (const i of ordem) {
      const r = slots[i].r;
      const c = t.filter(a => !usados.has(a.p) && (r === 'GOL' || !a.goleiro || (nGk > 1 && encaixe(a, r) >= 0.4))).map(a => [a, encaixe(a, r) * 10 + overall(a) - (a.part === 'duvida' ? 1 : 0)]).sort((x, y) => y[1] - x[1])[0];
      if (c && (r !== 'GOL' || encaixe(c[0], 'GOL') > 0)) { xi[i] = c[0].p; usados.add(c[0].p); }
    }
    return xi;
  };
  // entrosamento: quantos jogos cada dupla jogou junta (mesmo time, últimos 4 semestres)
  const juntos = (() => { if (CAMPO_JUNTOS) return CAMPO_JUNTOS; const o = {}, ult = B.seasons.slice(0, 4);
    for (const m of matches) if (m.fin && ult.includes(m.season)) for (const l of [m.hl, m.al]) { const ps = l.map(x => x[0]).filter(Boolean).sort();
      for (let a = 0; a < ps.length; a++) for (let b = a + 1; b < ps.length; b++) { const k = ps[a] + '|' + ps[b]; o[k] = (o[k] || 0) + 1; } }
    return CAMPO_JUNTOS = o; })();
  const jj = (x, y) => juntos[x < y ? x + '|' + y : y + '|' + x] || 0;
  const elo = n => Math.min(1, n / 8);   // 8+ jogos juntos = entrosamento cheio
  // perspectiva do campo (x, y em %: y = 0 é o fundo)
  const PJ = (x, y) => { const t = y / 100, sc = 0.7 + 0.3 * t; return [50 + (x - 50) * sc, 7 + 0.87 * y]; };
  const pts = l => l.map(([x, y]) => PJ(x, y).map(v => v.toFixed(2)).join(',')).join(' ');
  const elipse = (cx, cy, rx, ry, a0 = 0, a1 = 360) => { const o = []; for (let k = 0; k <= 32; k++) { const a = (a0 + (a1 - a0) * k / 32) * Math.PI / 180; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return o; };
  const gramadoSVG = (() => {
    let g = '';
    for (let k = 0; k < 10; k++) g += `<polygon points="${pts([[3, 3 + 9.4 * k], [97, 3 + 9.4 * k], [97, 3 + 9.4 * (k + 1)], [3, 3 + 9.4 * (k + 1)]])}" fill="${k % 2 ? '#16302a' : '#1a3830'}"/>`;
    const L = (l, fe) => `<polyline points="${pts(l)}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2" vector-effect="non-scaling-stroke"${fe ? ' stroke-linejoin="round"' : ''}/>`;
    g += L([[3, 3], [97, 3], [97, 97], [3, 97], [3, 3]], 1) + L([[3, 50], [97, 50]]) + L(elipse(50, 50, 12, 9)) +
      L([[22, 3], [22, 19], [78, 19], [78, 3]]) + L([[37, 3], [37, 8.5], [63, 8.5], [63, 3]]) + L(elipse(50, 19, 8, 6, 0, 180)) +
      L([[22, 97], [22, 81], [78, 81], [78, 97]]) + L([[37, 97], [37, 91.5], [63, 91.5], [63, 97]]) + L(elipse(50, 81, 8, 6, 180, 360));
    const [cx, cy] = PJ(50, 50); g += `<circle cx="${cx}" cy="${cy}" r=".5" fill="rgba(255,255,255,.3)"/>`;
    return `<svg class="f27__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="f27luz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05080f" stop-opacity=".7"/><stop offset=".45" stop-color="#05080f" stop-opacity=".1"/><stop offset="1" stop-color="#9fe0c0" stop-opacity=".06"/></linearGradient></defs>${g}<polygon points="${pts([[3, 3], [97, 3], [97, 97], [3, 97]])}" fill="url(#f27luz)"/></svg>`;
  })();
  const nivel = v => v >= 4 ? 'esp' : v >= 3.2 ? 'ouro' : v >= 2.4 ? 'prata' : 'bronze';
  const estrelas = v => { const n = Math.round(v * 2) / 2; return '★'.repeat(Math.floor(n)) + (n % 1 ? '½' : '') + '<i>' + '★'.repeat(5 - Math.ceil(n)) + '</i>'; };
  // atributos 1-99 (percentil dentro da categoria), como no videogame
  const SAL = saldoAjustado(B.seasons.slice(0, 4));   // saldo ajustado com os 4 últimos semestres
  const atributos = a => {
    const g = lista.filter(x => !x.fora && x.cat === a.cat && (a.goleiro ? x.goleiro : !x.goleiro));
    const pc = (fn) => { const v = fn(a); return Math.round(1 + 98 * g.filter(x => fn(x) < v).length / Math.max(1, g.length - 1)); };
    return a.goleiro
      ? [['DEF', pc(x => -x.gsj), 'gols sofridos'], ['APR', pc(x => x.aprov), 'aproveitamento'], ['IMP', pc(x => x.impacto), 'impacto'], ['PRE', pc(x => x.porSem), 'presença (não é nota)'], ['SAL', pc(x => SAL.w[x.p] ?? 0), 'saldo ajustado'], ['NOT', pc(overall), 'nota']]
      : [['ATQ', pc(x => x.gpj), 'gols por jogo'], ['APR', pc(x => x.aprov), 'aproveitamento'], ['IMP', pc(x => x.impacto), 'impacto'], ['PRE', pc(x => x.porSem), 'presença (não é nota)'], ['SAL', pc(x => SAL.w[x.p] ?? 0), 'saldo ajustado'], ['NOT', pc(overall), 'nota']];
  };
  const radar = at => {
    const ang = k => (-90 + 60 * k) * Math.PI / 180, P = (k, r) => [50 + r * Math.cos(ang(k)), 50 + r * Math.sin(ang(k))].map(v => v.toFixed(1)).join(',');
    const grade = [0.25, 0.5, 0.75, 1].map(f => `<polygon points="${at.map((x, k) => P(k, 38 * f)).join(' ')}" fill="none" stroke="currentColor" stroke-opacity=".15"/>`).join('');
    return `<svg class="f27__radar" viewBox="0 0 100 100">${grade}${at.map((x, k) => `<line x1="50" y1="50" x2="${P(k, 38).split(',')[0]}" y2="${P(k, 38).split(',')[1]}" stroke="currentColor" stroke-opacity=".12"/>`).join('')}
      <polygon points="${at.map((x, k) => P(k, 38 * x[1] / 99)).join(' ')}" fill="rgba(239,191,57,.45)" stroke="#efbf39" stroke-width="1.5"/>
      ${at.map((x, k) => { const [lx, ly] = P(k, 47).split(','); return `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle">${x[0]}</text>`; }).join('')}</svg>`;
  };
  const corAt = v => v >= 70 ? 'alto' : v >= 40 ? 'medio' : 'baixo';
  const campoFifa = (L, times) => {
    const qk = 't' + L.cat.replace(/\W/g, ''), ti = Math.min(+(q.get(qk) || 0), L.times.length - 1), t = times[ti] || [];
    const ck = L.cat + '|' + L.times[ti];
    let cf = st.campo[ck];
    const naTime = new Set(t.map(a => a.p));
    if (!cf || !FORM[cf.f]) { cf = { f: '4-4-2', xi: escalarAuto(t, '4-4-2') }; st.campo[ck] = cf; }
    cf.xi = FORM[cf.f].map((s, i) => naTime.has(cf.xi[i]) ? cf.xi[i] : null);
    const noXI = new Set(cf.xi.filter(Boolean)), banco = t.filter(a => !noXI.has(a.p)).sort(porPosicao);
    const selAqui = CAMPO_SEL && CAMPO_SEL.ck === ck ? CAMPO_SEL : null;
    const slots = FORM[cf.f];
    const carta = (a, papel, attrs, extra = '') => {
      if (!a) return `<button type="button" class="c27 c27--vazio ${extra}" ${attrs}><span class="c27__plus">+</span><span class="c27__pp">${papel}</span></button>`;
      const fit = papel ? encaixe(a, papel) : 1, ov = overall(a);
      return `<button type="button" class="c27 c27--${nivel(ov)} ${a.espinha ? 'c27--brilho' : ''} ${extra}" ${attrs} title="${esc(a.nome)}">
        <span class="c27__ov">${ov100(ov)}</span><span class="c27__pp ${fit < 0.6 ? 'c27__pp--fora' : ''}">${papel || (a.goleiro ? 'GOL' : posTxt(a, true).split('/')[0])}</span>${a.espinha ? '<span class="c27__esp">🦴</span>' : ''}
        <span class="c27__foto">${foto(a.p)}</span><span class="c27__nm">${esc(a.nome.split(/\s+[-–]\s+/)[0])}${a.part === 'duvida' ? ' ❓' : ''}</span></button>`;
    };
    // ligações de entrosamento: cada posição com as 2–3 mais próximas
    const lig = new Set();
    slots.forEach((s, i) => slots.map((o, k) => [k, Math.hypot(s.x - o.x, (s.y - o.y) * 1.25)]).filter(([k, d]) => k !== i && d < 38).sort((x, y) => x[1] - y[1]).slice(0, 3).forEach(([k]) => lig.add(Math.min(i, k) + '-' + Math.max(i, k))));
    let somaElo = 0, nElo = 0;
    const linhas = [...lig].map(k => { const [i, k2] = k.split('-').map(Number), a = cf.xi[i], b = cf.xi[k2];
      const [x1, y1] = PJ(slots[i].x, slots[i].y), [x2, y2] = PJ(slots[k2].x, slots[k2].y);
      if (!a || !b) return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="f27__l f27__l--vazia"/>`;
      const n = jj(a, b), e = elo(n); somaElo += e; nElo++;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="f27__l f27__l--${e >= 1 ? 'forte' : e >= 0.375 ? 'media' : 'fraca'}"><title>${esc(porP[a].nome)} e ${esc(porP[b].nome)}: ${n} jogo(s) juntos</title></line>`; }).join('');
    const entros = nElo ? Math.round(100 * somaElo / nElo) : 0;
    const campo = slots.map((s, i) => { const [x, y] = PJ(s.x, s.y); return `<div class="f27__pos" style="left:${x}%;top:${y}%;--s:${(0.82 + 0.2 * s.y / 100).toFixed(2)}">${carta(porP[cf.xi[i]], s.r, `data-fxi="${esc(ck)}|${i}"`, selAqui && selAqui.tipo === 'xi' && selAqui.i === i ? 'c27--sel' + (selAqui.troca ? ' c27--troca' : '') : '')}</div>`; }).join('');
    const bancoHTML = banco.map(a => carta(a, '', `data-fbanco="${esc(ck)}|${esc(a.p)}"`, selAqui && selAqui.tipo === 'banco' && selAqui.p === a.p ? 'c27--sel' : '')).join('') || '<span class="f27__nada">Ninguém no banco.</span>';
    const med = (l, fn) => l.length ? l.reduce((s, a) => s + fn(a), 0) / l.length : 0;
    const xiA = cf.xi.map(p => porP[p]).filter(Boolean), ovXI = med(xiA, overall);
    const notasLiga = times.map(tt => med(tt, overall)), nEl = med(t, overall), rank = 1 + notasLiga.filter(v => v > nEl + 1e-9).length;
    const naPos = cf.xi.filter((p, i) => p && encaixe(porP[p], slots[i].r) >= 0.6).length;
    const hud = `<div class="f27__hud">
      <div class="f27__hb"><span>OVERALL</span><b>${ov100(ovXI)}</b><em class="f27__est">${estrelas(ovXI)}</em></div>
      <div class="f27__hb f27__hb--larga"><span>ENTROSAMENTO <small>jogos juntos nos últimos 4 semestres</small></span><b>${entros}</b><span class="f27__barra"><i style="width:${entros}%"></i></span></div>
      <div class="f27__hb"><span>NA POSIÇÃO</span><b>${naPos}/${slots.length}</b><em>${naPos < xiA.length ? '⚠️ ' + (xiA.length - naPos) + ' improvisado(s)' : 'sem improviso'}</em></div>
      <div class="f27__hb"><span>ELENCO</span><b>${ov100(nEl)}</b><em>${rank}º de ${times.length} · ${dec1(med(t.filter(a => a.idade), a => a.idade))} anos</em></div></div>`;
    const sa = selAqui && porP[selAqui.tipo === 'xi' ? cf.xi[selAqui.i] : selAqui.p];
    let fichaHTML = '<div class="f27__dica">👆 Toque num jogador para abrir a carta dele. Para mudar alguém de lugar, abra a carta e use 🔄 Trocar de lugar.</div>';
    if (sa) {
      const av = avaliacoes(sa.p), fixo = (st.fix || {})[sa.p] === ti, at = atributos(sa), ov = overall(sa);
      const parc = t.filter(x => x.p !== sa.p).map(x => [x, jj(sa.p, x.p)]).filter(x => x[1]).sort((x, y) => y[1] - x[1]).slice(0, 4);
      fichaHTML = `<div class="f27__ficha">
        <div class="c27 c27--${nivel(ov)} c27--grande ${sa.espinha ? 'c27--brilho' : ''}"><span class="c27__ov">${ov100(ov)}</span><span class="c27__pp">${sa.goleiro ? 'GOL' : posTxt(sa, true).split('/')[0]}</span>${sa.espinha ? '<span class="c27__esp">🦴</span>' : ''}<span class="c27__foto">${foto(sa.p)}</span><span class="c27__nm">${esc(sa.nome.split(/\s+[-–]\s+/)[0])}</span>
          <span class="c27__at">${at.map(([k, v]) => `<span><b>${v}</b> ${k}</span>`).join('')}</span></div>
        <div class="f27__fd"><b class="f27__fnm">${esc(sa.nome)}</b> ${ESP(sa)}<div class="f27__fsub">${esc(sa.goleiro ? 'Goleiro' : posTxt(sa))} · ${sa.idade ?? '?'} anos${sa.part === 'duvida' ? ' · ❓ dúvida' : ''} · <span class="f27__est">${estrelas(ov)}</span></div>
          ${radar(at)}
          <div class="f27__ats">${at.map(([k, v, n]) => `<div class="f27__atl"><span>${n}</span><span class="f27__atb"><i class="${corAt(v)}" style="width:${v}%"></i></span><b class="${corAt(v)}">${v}</b></div>`).join('')}</div>
          <div class="f27__num">${sa.goleiro ? `${sa.gkj} jogos no gol · ${sa.gkj ? dec1(sa.gs / sa.gkj) : '–'} gols sofridos/jogo` : `${sa.j} jogos · ${sa.g ?? 0} gols`} · ${Math.round(100 * sa.aprov)}% aproveitamento · impacto ${(sa.impacto >= 0 ? '+' : '') + Math.round(100 * sa.impacto)}</div>
          <div class="f27__num">${av.length ? 'Notas: ' + av.map(([k, v, w]) => `${esc(k)} ${dec1(v)}${w < 1 ? ' (peso ½)' : ''}`).join(' · ') : `Sem nota de avaliador: vale a sugestão pelos números (${sa.notaAuto}).`}</div>
          ${parc.length ? `<div class="f27__num">🤝 Já jogou com: ${parc.map(([x, n]) => `${esc(x.nome.split(/\s+[-–]\s+/)[0])} (${n})`).join(', ')}</div>` : '<div class="f27__num">🤝 Não jogou com ninguém deste elenco nos últimos 4 semestres.</div>'}
          <div class="f27__nota">Atributos de 1 a 99: posição do atleta entre os ${sa.goleiro ? 'goleiros' : 'jogadores de linha'} da ${esc(sa.cat)}, nos últimos 4 semestres. Presença mostra quanto ele joga, não se é bom. Saldo ajustado (${(SAL.w[sa.p] ?? 0) >= 0 ? '+' : ''}${(SAL.w[sa.p] ?? 0).toFixed(2).replace('.', ',')} gol/jogo) é o que mais acertou na aba Testes.</div>
          ${selAqui.troca ? '<div class="f27__troca">🔄 Agora toque no jogador (ou lugar vazio) que vai trocar com ele.</div>' : ''}
          <div class="filters"><button type="button" class="btn ${selAqui.troca ? 'on' : ''}" data-ftroca="1">🔄 ${selAqui.troca ? 'Cancelar troca' : 'Trocar de lugar'}</button><a class="btn" href="#/jogador/${encodeURIComponent(sa.p)}">📊 Perfil completo</a>
            ${selAqui.tipo === 'xi' ? `<button type="button" class="btn" data-fpbanco="${esc(ck)}">⬇️ Pôr no banco</button>` : ''}
            <button type="button" class="btn ${fixo ? 'on' : ''}" data-fix="${esc(sa.p)}" data-t="${ti}">📌 ${fixo ? 'Fixado' : 'Fixar no time'}</button>
            <label class="small">Mandar para <select data-mover="${esc(sa.p)}" data-cat="${esc(L.cat)}">${L.times.map((n, k) => `<option value="${k}" ${k === ti ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="s">Sem time</option><option value="x">❌ Fora de 2027</option></select></label>
            <button type="button" class="lnk" data-ffechar="1">fechar</button></div></div></div>`;
    }
    return `<div class="card sec f27"><h2>${L.liga} · ${esc(L.cat)}</h2>
      <div class="seg" style="margin:6px 0 10px">${L.times.map((n, k) => `<a class="segl ${k === ti ? 'on' : ''}" href="#/diretoria?${new URLSearchParams({ ...Object.fromEntries(q), [qk]: k })}">${esc(n)} <span class="muted">${times[k].length}</span></a>`).join('')}</div>
      <div class="f27__estadio">
        <div class="f27__top"><div class="f27__time">${B.badge(L.times[ti])}<b>${esc(L.times[ti])}</b></div>
          <label>Formação <select data-fform="${esc(ck)}">${Object.keys(FORM).map(k => `<option ${k === cf.f ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
          <button type="button" class="f27__bt" data-fauto="${esc(ck)}" title="Escala de novo pelos melhores de cada posição">✨ Automático</button></div>
        ${hud}
        <div class="f27__campo"><span class="f27__form">${cf.f}</span>${gramadoSVG}<svg class="f27__svg f27__svg--l" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${linhas}</svg>${campo}</div>
        <div class="f27__leg"><span><i class="forte"></i>8+ jogos juntos</span><span><i class="media"></i>3 a 7</span><span><i class="fraca"></i>0 a 2</span></div>
        <div class="f27__banco"><div class="f27__bt2">RESERVAS (${banco.length})</div><div class="f27__bl">${bancoHTML}</div></div>
        ${fichaHTML}</div></div>`;
  };
  const blocos = LIGAS.map(L => {
    const grupo = lista.filter(a => !a.fora && a.cat === L.cat);
    const ids = garantirTimes(L);
    const times = ids.t.map(t => t.map(p => porP[p]));
    const sobra = ids.s.map(p => porP[p]);
    const med = (t, k) => t.reduce((s, a) => s + (a[k] || 0), 0) / (t.length || 1);
    if (modo === 'campo') return campoFifa(L, times);
    return `<div class="card sec"><h2>${L.liga} · ${esc(L.cat)}</h2><div class="muted small">Referência: ${L.faixa} · ${grupo.length} atletas · ${grupo.filter(a => a.goleiro).length} goleiros</div>
      <div class="filters" style="margin:8px 0"><button class="btn" data-sortear="${esc(L.cat)}">🔀 Sortear de novo</button><button class="btn" data-salvav="${esc(L.cat)}">💾 Salvar versão</button><button class="btn" data-wpp="${esc(L.cat)}">📤 WhatsApp</button><span class="muted small">os 📌 fixados continuam no time</span></div>
      ${versoesHTML(L, ids)}
      <div class="muted small">Resumo por posição: ${times.map((t, i) => `<b>${esc(L.times[i])}</b> ${resumoPos(t)}`).join(' · ')}</div>
      <div class="grid g3">${times.map((t, i) => `<div class="time"><div class="time__h">${B.badge(L.times[i])}<b>${esc(L.times[i])}</b></div>
        ${t.some(a => a.goleiro) ? '' : '<div class="pill pill--alerta">⚠️ sem goleiro</div>'}<div class="muted small">${t.length} atletas${t.some(a => a.espinha) ? ` · 🦴 ${t.filter(a => a.espinha).length}` : ''}${t.some(a => a.part === 'duvida') ? ` (${t.filter(a => a.part === 'duvida').length} ❓)` : ''} · idade ${dec1(med(t, 'idade'))} · nota ${dec1(med(t, 'nota'))} · ${dec1(med(t, 'porSem'))} jogos/sem · ${t.filter(a => a.goleiro).length} GOL · ${['d', 'm', 'a'].map(k => t.filter(a => a.pos1 === k).length + ' ' + POSN[k].slice(0, 3).toUpperCase()).join(' · ')}</div>
        ${t.sort(porPosicao).map(a => `<div class="tl ${(st.fix || {})[a.p] === i ? 'tl--fixo' : ''}"><span class="quem">${foto(a.p)}<span>${a.goleiro ? '🧤 ' : ''}${esc(a.nome)} ${ESP(a)}<button class="pin ${(st.fix || {})[a.p] === i ? 'on' : ''}" data-fix="${esc(a.p)}" data-t="${i}" title="${(st.fix || {})[a.p] === i ? 'Fixado neste time: o sorteio não mexe. Toque para soltar.' : 'Fixar neste time (o sorteio passa a respeitar)'}">📌</button><br><span class="muted small">${a.part === 'duvida' ? '❓ ' : ''}${a.idade ?? ''}a · ${a.goleiro ? '' : esc(posTxt(a, 1)) + ' · '}${a.nAval ? '★ ' + dec1(a.nota) : 'sug. ' + a.notaAuto}</span></span></span>
          <select data-mover="${esc(a.p)}" data-cat="${esc(L.cat)}">${L.times.map((n, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="s">Sem time</option><option value="x">❌ Fora de 2027</option></select></div>`).join('')}</div>`).join('')}</div>
      ${sobra.length ? `<div class="time sec"><div class="time__h"><b>🧤 Goleiros sem time (${sobra.length})</b></div><div class="muted small">Sobraram depois de um goleiro por time. A Diretoria decide se viram reserva ou mudam de time.</div>
        ${sobra.map(a => `<div class="tl"><span class="quem">${foto(a.p)}<span>🧤 ${esc(a.nome)}<br><span class="muted small">${a.idade ?? ''}a · ${a.nAval ? '★ ' + dec1(a.nota) : 'sug. ' + a.notaAuto}</span></span></span><select data-mover="${esc(a.p)}" data-cat="${esc(L.cat)}"><option value="s" selected>Sem time</option>${L.times.map((n, k) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
      ${candGk(L, grupo)}</div>`;
  });
  $('#app').innerHTML = head + painel() + `<div class="card sec small">❓ = participação em dúvida; quem a Diretoria marcou como "Não" fica fora. Sugestão automática: goleiros distribuídos primeiro e depois os demais, buscando times com nota, idade e participação parecidas. Use o seletor ao lado de cada nome para trocar de time. É ponto de partida para a Diretoria, não decisão.</div>
    ${finalHTML}${filtro('times')}${fin ? '' : barraDesf + regrasHTML()}<div class="card sec small"><b>Ao sortear, equilibrar por:</b> <div class="seg" style="margin:6px 0 4px">${[['nota', 'Só nota'], ['ambos', 'Nota e posição'], ['posicao', 'Posição primeiro']].map(([k, n]) => `<a class="segl ${eq === k ? 'on' : ''}" href="#" data-eq="${k}">${n}</a>`).join('')}</div><div class="muted">Os atletas são distribuídos posição por posição (zagueiros, laterais, volantes, meias, atacantes), para cada time ter um elenco completo, e depois o app troca jogadores entre times até as notas ficarem parecidas. Quem tem 2ª posição conta meio ponto nela. As 🦴 espinhas (jogadores-chave) ficam espalhadas por igual entre os times. Trocar a opção sorteia de novo.</div>${normHTML()}</div><div class="seg" style="margin:10px 0 0 6px">${[['lista', '☰ Lista'], ['campo', '⚽ Campo']].map(([k, n]) => `<a class="segl ${modo === k ? 'on' : ''}" href="#/diretoria?${new URLSearchParams({ ...Object.fromEntries(q), aba: 'times', modo: k })}">${n}</a>`).join('')}</div>${blocos.filter((b, i) => !fcat || LIGAS[i].cat === fcat).join('')}<div class="filters sec"><button class="btn" id="copiar">📋 Copiar times para o WhatsApp</button></div>`;
  if ($('#normaliza')) $('#normaliza').onchange = e => { desfGuardar(st, 'escala dos diretores'); st.cfg.normaliza = e.target.checked; st.times = {}; salvar(st); PAGES.diretoria(q); };
  if ($('#fechar')) $('#fechar').onclick = () => {
    const quem = eu || prompt('Seu nome (fica registrado como quem aprovou):') || ''; if (!confirm('Fechar a versão final? Os times ficam travados até alguém reabrir.')) return;
    st.final = { quando: new Date().toISOString(), autor: quem, times: st.times }; salvar(st); PAGES.diretoria(q);
  };
  if ($('#reabrir')) $('#reabrir').onclick = () => { if (!confirm('Reabrir os times para mudanças? A versão final aprovada fica salva em Versões.')) return;
    for (const L of LIGAS) if (st.final.times?.[L.cat]) ((st.versoes ||= {})[L.cat] ||= []).push({ n: 'Final ' + new Date(st.final.quando).toLocaleDateString('pt-BR'), quando: st.final.quando, autor: st.final.autor, t: st.final.times[L.cat].t, s: st.final.times[L.cat].s, fix: {} });
    delete st.final; salvar(st); PAGES.diretoria(q); };
  if (fin) { $('#app').querySelectorAll('[data-mover],[data-fix]').forEach(el => el.disabled = true); $('#app').querySelectorAll('[data-sortear],[data-eq],[data-salvav],[data-abrirv],[data-apagav],#normaliza,[data-virargk],[data-levargk]').forEach(el => el.closest('label') ? el.disabled = true : el.remove()); }
  $('#app').querySelectorAll('[data-eq]').forEach(b => b.onclick = ev => { ev.preventDefault(); if (!confirm('Sortear todos os times de novo com esse equilíbrio? Dá para desfazer.')) return; desfGuardar(st, 'trocar o equilíbrio'); st.cfg.equilibrio = b.dataset.eq; st.times = {}; salvar(st); PAGES.diretoria(q); });
  $('#app').querySelectorAll('[data-fix]').forEach(b => b.onclick = () => { desfGuardar(st, (st.fix?.[b.dataset.fix] === +b.dataset.t ? 'soltar ' : 'fixar ') + porP[b.dataset.fix].nome); st.fix ||= {}; const p = b.dataset.fix, t = +b.dataset.t; if (st.fix[p] === t) delete st.fix[p]; else st.fix[p] = t; salvar(st); PAGES.diretoria(q); });
  $('#app').querySelectorAll('[data-sortear]').forEach(b => b.onclick = () => { desfGuardar(st, 'sortear ' + b.dataset.sortear); delete st.times[b.dataset.sortear]; salvar(st); SORTE_LIVRE = true; try { PAGES.diretoria(q); } finally { SORTE_LIVRE = false; } });
  $('#app').querySelectorAll('[data-mover]').forEach(sel => sel.onchange = () => {
    const ids = st.times[sel.dataset.cat], p = sel.dataset.mover;
    if (sel.value === 'x' && !confirm(`Tirar ${porP[p].nome} de 2027? Dá para desfazer.`)) { PAGES.diretoria(q); return; }
    desfGuardar(st, (sel.value === 'x' ? 'tirar ' : 'mover ') + porP[p].nome);
    st.fix ||= {}; if (/^\d+$/.test(sel.value)) st.fix[p] = +sel.value; else delete st.fix[p];   // quem a Diretoria muda de time fica fixado
    if (sel.value === 'x') { ajusta(p, 'fora', true); PAGES.diretoria(q); return; }
    for (const t of [...ids.t, ids.s]) { const i = t.indexOf(p); if (i >= 0) t.splice(i, 1); }
    (sel.value === 's' ? ids.s : ids.t[+sel.value]).push(p); salvar(st); PAGES.diretoria(q);
  });
  // modo FIFA: tocar, trocar, formação
  const tocar = (ck, alvo) => {
    const cf = st.campo[ck]; if (!cf) return;
    const s0 = CAMPO_SEL && CAMPO_SEL.ck === ck ? CAMPO_SEL : null;
    const mesmo = s0 && s0.tipo === alvo.tipo && (alvo.tipo === 'xi' ? s0.i === alvo.i : s0.p === alvo.p);
    if (mesmo) { CAMPO_SEL = null; return PAGES.diretoria(q); }
    const vazio = alvo.tipo === 'xi' && !cf.xi[alvo.i];
    // sem "trocar" ligado: tocar em outro jogador só abre a carta dele; lugar vazio recebe o selecionado
    if (!s0 || (!s0.troca && !vazio)) { if (vazio) return; CAMPO_SEL = { ck, ...alvo }; return PAGES.diretoria(q); }
    const pSel = s0.tipo === 'xi' ? cf.xi[s0.i] : s0.p, pAlvo = alvo.tipo === 'xi' ? cf.xi[alvo.i] : alvo.p;
    const gk = p => porP[p]?.goleiro;
    if (pSel && pAlvo && gk(pSel) !== gk(pAlvo) && (s0.tipo === 'xi' || alvo.tipo === 'xi') && (FORM[cf.f][s0.tipo === 'xi' ? s0.i : alvo.i].r === 'GOL' || (alvo.tipo === 'xi' && FORM[cf.f][alvo.i].r === 'GOL'))
      && !confirm(`Trocar ${porP[pSel].nome} com ${porP[pAlvo].nome}? Um jogador de linha vai para o gol.`)) { CAMPO_SEL = null; return PAGES.diretoria(q); }
    if (s0.tipo === 'xi' && alvo.tipo === 'xi') [cf.xi[s0.i], cf.xi[alvo.i]] = [cf.xi[alvo.i], cf.xi[s0.i]];
    else if (s0.tipo === 'xi') cf.xi[s0.i] = alvo.p;
    else if (alvo.tipo === 'xi') cf.xi[alvo.i] = s0.p;
    else { CAMPO_SEL = { ck, ...alvo }; return PAGES.diretoria(q); }
    CAMPO_SEL = null; salvar(st); PAGES.diretoria(q);
  };
  $('#app').querySelectorAll('[data-ftroca]').forEach(b => b.onclick = () => { if (CAMPO_SEL) CAMPO_SEL.troca = !CAMPO_SEL.troca; PAGES.diretoria(q); });
  const timeDe = ck => { const k = ck.indexOf('|'), cat = ck.slice(0, k), L = LIGAS.find(x => x.cat === cat), i = L.times.indexOf(ck.slice(k + 1)); return (st.times[cat]?.t[i] || []).map(p => porP[p]).filter(Boolean); };
  $('#app').querySelectorAll('[data-fxi]').forEach(b => b.onclick = () => { const v = b.dataset.fxi, k = v.lastIndexOf('|'); tocar(v.slice(0, k), { tipo: 'xi', i: +v.slice(k + 1) }); });
  $('#app').querySelectorAll('[data-fbanco]').forEach(b => b.onclick = () => { const v = b.dataset.fbanco, k = v.lastIndexOf('|'); tocar(v.slice(0, k), { tipo: 'banco', p: v.slice(k + 1) }); });
  $('#app').querySelectorAll('[data-fpbanco]').forEach(b => b.onclick = () => { const cf = st.campo[b.dataset.fpbanco]; if (cf && CAMPO_SEL?.tipo === 'xi') cf.xi[CAMPO_SEL.i] = null; CAMPO_SEL = null; salvar(st); PAGES.diretoria(q); });
  $('#app').querySelectorAll('[data-ffechar]').forEach(b => b.onclick = () => { CAMPO_SEL = null; PAGES.diretoria(q); });
  $('#app').querySelectorAll('[data-fform]').forEach(sel => sel.onchange = () => { const ck = sel.dataset.fform; st.campo[ck] = { f: sel.value, xi: escalarAuto(timeDe(ck), sel.value) }; CAMPO_SEL = null; salvar(st); PAGES.diretoria(q); });
  $('#app').querySelectorAll('[data-fauto]').forEach(b => b.onclick = () => { const ck = b.dataset.fauto; st.campo[ck].xi = escalarAuto(timeDe(ck), st.campo[ck].f); CAMPO_SEL = null; salvar(st); PAGES.diretoria(q); });
  const wpp = Ls => `*Copa Bagaço 2027 – proposta de times* (${new Date().toLocaleDateString('pt-BR')})\n\n` + Ls.map(L => `*${L.liga} – ${L.cat}*\n` + st.times[L.cat].t.map((t, i) => { const co = (st.coord || {})[L.cat + '|' + L.times[i]]; return `\n*${L.times[i]}* (${t.length})${co ? '\nCoordenador: ' + (porP[co]?.nome || pname(co)) : ''}\n` + t.map(p => porP[p]).filter(Boolean).sort(porPosicao).map(a => `• ${a.goleiro ? '🧤 ' + a.nome.replace(/\s+[-–]\s+Goleiro$/i, '') : a.nome + ' – ' + posTxt(a)}${a.novo ? ' (novo)' : ''}`).join('\n'); }).join('\n')).join('\n\n') + '\n\n_Proposta para discussão da Diretoria._';
  $('#copiar').onclick = () => copiarOuCompartilhar(wpp(LIGAS.filter(L => !fcat || L.cat === fcat)), $('#copiar'));
  $('#app').querySelectorAll('[data-wpp]').forEach(b => b.onclick = () => copiarOuCompartilhar(wpp(LIGAS.filter(L => L.cat === b.dataset.wpp)), b));
  if ($('#desfazer')) $('#desfazer').onclick = () => { const h = desfLer(), x = h.pop(); if (!x) return; st.times = x.times; st.fix = x.fix; st.aj = x.aj; if (x.regras) st.regras = x.regras; try { localStorage.setItem(DESF_K, JSON.stringify(h)); } catch {} salvar(st); PAGES.diretoria(q); };
  $('#app').querySelectorAll('[data-levargk]').forEach(b => b.onclick = () => {
    const [p, cat] = b.dataset.levargk.split('|'), a = porP[p], de = a.cat;
    const gkDe = lista.filter(x => !x.fora && x.goleiro && x.cat === de).length, nDe = LIGAS.find(L => L.cat === de).times.length;
    if (!confirm(`Levar ${a.nome} (goleiro, ${a.idade} anos) da ${de} para a ${cat}?${gkDe - 1 < nDe ? `\n\nAtenção: a ${de} fica com ${gkDe - 1} goleiro(s) para ${nDe} times.` : ''}\nDá para desfazer.`)) return;
    desfGuardar(st, `levar ${a.nome} para a ${cat}`);
    (st.aj[p] ||= {}).catGk = cat; delete st.fix?.[p]; delete st.times[de]; delete st.times[cat]; salvar(st); PAGES.diretoria(q);
  });
  $('#app').querySelectorAll('[data-virargk]').forEach(b => b.onclick = () => {
    const p = b.dataset.virargk, a = porP[p]; if (!confirm(`${a.nome} passa a ser goleiro (a posição de linha vira a 2ª). Dá para desfazer.`)) return;
    desfGuardar(st, a.nome + ' virar goleiro');
    const o = st.aj[p] ||= {}; o.det2 = a.det || ''; o.pos2 = a.pos1; o.det1 = 'Goleiro'; o.pos1 = 'g';
    delete st.times[a.cat]; salvar(st); PAGES.diretoria(q);
  });
  if ($('#freg')) $('#freg').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target), a = f.get('a'), b = f.get('b'), t = f.get('t');
    if (a === b) { alert('Escolha dois atletas diferentes.'); return; }
    if (porP[a].cat !== porP[b].cat) { alert(`${porP[a].nome} está na ${porP[a].cat} e ${porP[b].nome} na ${porP[b].cat}: a regra só vale para atletas da mesma liga.`); return; }
    if (t === 'junto' && st.fix?.[a] != null && st.fix?.[b] != null && st.fix[a] !== st.fix[b]) { alert('Os dois estão fixados 📌 em times diferentes. Solte um deles antes.'); return; }
    desfGuardar(st, 'regra ' + porP[a].nome + ' / ' + porP[b].nome);
    st.regras = st.regras.filter(r => !((r.a === a && r.b === b) || (r.a === b && r.b === a))); st.regras.push({ a, b, t });
    delete st.times[porP[a].cat]; salvar(st); PAGES.diretoria(q);
  };
  $('#app').querySelectorAll('[data-regdel]').forEach(b => b.onclick = () => { st.regras.splice(+b.dataset.regdel, 1); salvar(st); PAGES.diretoria(q); });
  $('#app').querySelectorAll('[data-salvav]').forEach(b => b.onclick = () => {
    const cat = b.dataset.salvav, vs = (st.versoes ||= {})[cat] ||= [];
    const n = prompt('Nome desta versão:', 'Versão ' + String.fromCharCode(65 + vs.length)); if (!n) return;
    const noCat = new Set([...st.times[cat].t.flat(), ...st.times[cat].s]);
    vs.push({ n: n.trim(), quando: new Date().toISOString(), autor: eu, t: st.times[cat].t, s: st.times[cat].s, fix: Object.fromEntries(Object.entries(st.fix || {}).filter(([p]) => noCat.has(p))) });
    salvar(st); PAGES.diretoria(q);
  });
  $('#app').querySelectorAll('[data-abrirv]').forEach(b => b.onclick = () => {
    const [cat, i] = b.dataset.abrirv.split('|'), v = st.versoes[cat][+i];
    if (!confirm(`Voltar os times da ${cat} para "${v.n}"? Dá para desfazer.`)) return;
    desfGuardar(st, `abrir "${v.n}"`);
    const noCat = new Set([...st.times[cat].t.flat(), ...st.times[cat].s, ...v.t.flat(), ...v.s]);
    st.fix = Object.fromEntries(Object.entries(st.fix || {}).filter(([p]) => !noCat.has(p))); Object.assign(st.fix, v.fix || {});
    st.times[cat] = JSON.parse(JSON.stringify({ t: v.t, s: v.s })); salvar(st); PAGES.diretoria(q);
  });
  $('#app').querySelectorAll('[data-apagav]').forEach(b => b.onclick = () => { const [cat, i] = b.dataset.apagav.split('|'); if (!confirm(`Apagar a versão "${st.versoes[cat][+i].n}"?`)) return; st.versoes[cat].splice(+i, 1); salvar(st); PAGES.diretoria(q); });
};
})();
