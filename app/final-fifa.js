/* Modo FIFA da final: os 4 finalistas em campo, com cartas (bronze, prata, ouro, especial).
   Aparece na página de cada final e na página da Grande Final. Visual reaproveitado do modo FIFA da Diretoria (classes f27__ e c27). */
(() => {
const B = window.BG;
const { esc, cname, dec, matches, PAGES, badge } = B;
const { IMP, IMP2, SEM } = B.impacto;
const POSDET = window.BAGACO_POSDET || {}, F = B.D.F || {}, ROSTO = window.BAGACO_ROSTO || {}, SU = B.D.SU || {};
const fin = matches.filter(m => m.fin && m.hs != null);
const FINALISTAS = [
  // goleiro e lado do Thadeo confirmados por ele em 07/12/2026
  { c: 'manchester-city-senior', goleiro: 'jefferson-goleiro', direita: 'thadeo', fora: ['ph-goleiro'], form: '4-1-3-2' },   // formação do coordenador   // PH saiu do time (Thadeo, 07/12)
  { c: 'manchester-united-senior' },
  { c: 'tottenham-master', goleiro: 'tadeo-goleiro' },
  { c: 'arsenal-master' },
];
// notas do coordenador (Thadeo, City, 07/12/2026), na escala 40–99 da carta. Valem só aqui no modo FIFA da final.
const NOTAS_COORD = {
  'jefferson-goleiro': 99, 'ricardo-salles': 78, 'thadeo': 80, 'jeeh': 79, 'rodrigo-gaspar': 80,
  'bolinha-marcello-morelli': 89, 'caqui-lucas': 90, 'teco': 66, 'gaucho-mauricio-dorr': 70, 'bruno-henrique': 89,
};
// posições corrigidas pelo coordenador (valem só aqui; a lista da Diretoria em posicoes.js fica como está)
const POS_COORD = { 'guto-jose-augusto': 'Zagueiro' };   // Thadeo, 07/12/2026 (a Diretoria tem como Volante)
const ehFinal = m => /\bfina(l|is)\b/i.test(m.comp || '') && !/semi|3º\s*lugar/i.test(m.comp || '') && FINALISTAS.some(f => f.c === m.home);
const S = (r, x, y) => ({ r, x, y });
const DEF4 = [S('LAT', 13, 64), S('ZAG', 36, 71), S('ZAG', 64, 71), S('LAT', 87, 64)];
const FORMS = {
  '4-4-2': [S('GOL', 50, 93), ...DEF4, S('MEI', 13, 40), S('VOL', 37, 47), S('VOL', 63, 47), S('MEI', 87, 40), S('ATA', 35, 19), S('ATA', 65, 19)],
  '4-1-3-2': [S('GOL', 50, 93), ...DEF4, S('VOL', 50, 52), S('MEI', 17, 37), S('MEI', 50, 35), S('MEI', 83, 37), S('ATA', 35, 17), S('ATA', 65, 17)],
  '4-3-3': [S('GOL', 50, 93), ...DEF4, S('VOL', 50, 50), S('MEI', 27, 38), S('MEI', 73, 38), S('ATA', 15, 21), S('ATA', 50, 15), S('ATA', 85, 21)],
  '4-2-3-1': [S('GOL', 50, 93), ...DEF4, S('VOL', 35, 50), S('VOL', 65, 50), S('MEI', 15, 33), S('MEI', 50, 32), S('MEI', 85, 33), S('ATA', 50, 14)],
  '3-5-2': [S('GOL', 50, 93), S('ZAG', 24, 70), S('ZAG', 50, 72), S('ZAG', 76, 70), S('LAT', 12, 46), S('VOL', 35, 52), S('VOL', 65, 52), S('LAT', 88, 46), S('MEI', 50, 33), S('ATA', 35, 17), S('ATA', 65, 17)],
  '4-5-1': [S('GOL', 50, 93), ...DEF4, S('MEI', 13, 38), S('VOL', 33, 49), S('MEI', 50, 35), S('VOL', 67, 49), S('MEI', 87, 38), S('ATA', 50, 15)],
};
const chaveF = c => 'bagaco-ffin-form-' + c;
const formacao = cfg => { try { const f = localStorage.getItem(chaveF(cfg.c)); if (FORMS[f]) return f; } catch {} return cfg.form || '4-4-2'; };
const PJ = (x, y) => { const sc = 0.7 + 0.3 * y / 100; return [50 + (x - 50) * sc, 7 + 0.87 * y]; };
const idade = p => { const n = F[p]?.n; if (!n) return null; const [a, mm] = n.split('-').map(Number); return 2026 - a - (12 < mm ? 1 : 0); };
const foto = p => { const f = ROSTO[p] ? 'rostos/' + ROSTO[p] : F[p]?.f, ini = B.pcurto(p).slice(0, 2).toUpperCase(); return f ? `<img class="av" src="${esc(f)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=\\'av av--i\\'>${esc(ini)}</span>'">` : `<span class="av av--i">${esc(ini)}</span>`; };
const nivel = v => v >= 4 ? 'esp' : v >= 3.2 ? 'ouro' : v >= 2.4 ? 'prata' : 'bronze';
const ov100 = v => Math.round(40 + (v - 1) * 14.75);

// números do semestre de cada jogador, contando cada um só no time em que mais jogou (bolsa fica de fora)
function elenco(c) {
  const fora = new Set(FINALISTAS.find(f => f.c === c)?.fora || []);
  const ms = fin.filter(m => m.season === SEM && (m.home === c || m.away === c)).sort((a, b) => a.date.localeCompare(b.date));
  const casa = {}; for (const m of fin) if (m.season === SEM) for (const [cl, l] of [[m.home, m.hl], [m.away, m.al]]) for (const [p] of l) { const o = casa[p] ||= {}; o[cl] = (o[cl] || 0) + 1; }
  const P = {};
  for (const m of ms) {
    const sd = m.home === c ? 'h' : 'a', l = sd === 'h' ? m.hl : m.al, sof = sd === 'h' ? m.as : m.hs, gks = l.filter(x => x[2] === 'g'), expl = gks.some(x => x[4] != null);
    for (const [p, , pos, , gs] of l) {
      const o = P[p] ||= { p, j: 0, g: 0, dest: 0, pos: {}, gkj: 0, gs: 0, ult: 0 }; o.j++; o.pos[pos] = (o.pos[pos] || 0) + 1;
      if (pos === 'g' && (expl ? gs != null : gks.length === 1)) { o.gkj++; o.gs += expl ? gs : sof; }
      if (ms.indexOf(m) >= ms.length - 4) o.ult++;
    }
    for (const [k, s, p] of m.ev) if ((k === 'G' || k === 'P') && s === sd && P[p]) P[p].g++;
    const su = SU[m.id]; if (su && su[1] === sd && P[su[2]]) P[su[2]].dest++;
  }
  return Object.values(P).filter(o => !fora.has(o.p) && (B.impacto.TIME_ATUAL[o.p] || c) === c).map(o => {
    const top = Object.entries(o.pos).sort((a, b) => b[1] - a[1])[0]?.[0];
    o.det = POS_COORD[o.p] || POSDET[o.p] || { g: 'Goleiro', d: 'Zagueiro', m: 'Meia', a: 'Atacante' }[top] || 'Meia';
    o.gol = /goleiro/i.test(o.det) || (top === 'g' && o.pos.g > o.j / 2);
    return o;
  });
}
// nota de 1 a 5 pela posição na liga (percentil): linha pelo impacto individual; goleiro pelos gols sofridos por jogo
const TODOS = (() => { const l = []; for (const c of new Set(fin.filter(m => m.season === SEM).flatMap(m => [m.home, m.away]))) l.push(...elenco(c)); return l; })();
const pct = (v, arr) => arr.length ? arr.filter(x => x < v).length / arr.length : 0.5;
const linhaV = TODOS.filter(o => !o.gol && o.j >= 3 && IMP[o.p]).map(o => IMP[o.p].v);
const golV = TODOS.filter(o => o.gkj >= 3).map(o => -o.gs / o.gkj);
const notaNumeros = o => o.gol ? (o.gkj >= 2 ? 1 + 4 * pct(-o.gs / o.gkj, golV) : 2.5) : IMP[o.p] && o.j >= 2 ? 1 + 4 * pct(IMP[o.p].v, linhaV) : 2;
const nota = o => NOTAS_COORD[o.p] != null ? 1 + (NOTAS_COORD[o.p] - 40) / 14.75 : notaNumeros(o);
const atributos = o => {
  const p99 = (v, arr) => Math.max(1, Math.min(99, Math.round(99 * pct(v, arr))));
  if (o.gol) return [['DEF', o.gkj ? p99(-o.gs / o.gkj, golV) : 50], ['JOG', p99(o.j, TODOS.map(x => x.j))]];
  const at = TODOS.filter(x => !x.gol && IMP2[x.p]), gpj = TODOS.filter(x => !x.gol && x.j >= 3).map(x => x.g / x.j);
  return [['ATQ', p99(IMP2[o.p]?.a ?? 0, at.map(x => IMP2[x.p].a))], ['DEF', p99(IMP2[o.p]?.d ?? 0, at.map(x => IMP2[x.p].d))], ['GOL', p99(o.g / o.j, gpj)], ['JOG', p99(o.j, TODOS.map(x => x.j))]];
};
// escalação: quem jogou os últimos 4 jogos ou metade do semestre, o melhor de cada função
function escalar(cfg) {
  const slots = FORMS[formacao(cfg)], el = elenco(cfg.c), jT = Math.max(...el.map(o => o.j), 1), base = el.filter(o => o.ult || o.j >= Math.ceil(jT * 0.5));
  const gol = el.find(o => o.p === cfg.goleiro) || base.filter(o => o.gol).sort((a, b) => b.j - a.j)[0];
  const xi = Array(slots.length).fill(null), usados = new Set(gol ? [gol.p] : []), ORD = ['GOL', 'ZAG', 'LAT', 'VOL', 'ATA', 'MEI'];
  for (const i of slots.map((s, i) => i).sort((x, y) => ORD.indexOf(slots[x].r) - ORD.indexOf(slots[y].r))) {
    if (slots[i].r === 'GOL') { xi[i] = gol || null; continue; }
    const c = base.filter(o => !o.gol && !usados.has(o.p)).map(o => [o, encaixe(o, slots[i].r) * 10 + nota(o)]).sort((a, b) => b[1] - a[1])[0];
    if (c) { xi[i] = c[0]; usados.add(c[0].p); }
  }
  // o Thadeo na lateral direita
  if (cfg.direita) { const i = xi.findIndex(o => o && o.p === cfg.direita), k = slots.findIndex((s, n) => s.r === 'LAT' && s.x > 50); if (i >= 0 && k >= 0 && i !== k && slots[i].r === 'LAT') [xi[i], xi[k]] = [xi[k], xi[i]]; }
  return { xi, banco: el.filter(o => !usados.has(o.p)).sort((a, b) => b.j - a.j) };
}
const carta = (o, papel, attrs = '', fora = false, extra = '') => !o ? `<span class="c27 c27--vazio"><span class="c27__pp">${papel}</span></span>`
  : `<button type="button" class="c27 c27--${nivel(nota(o))} ${extra || ''}" ${attrs} title="${esc(B.pname(o.p))}"><span class="c27__ov">${ov100(nota(o))}${NOTAS_COORD[o.p] != null ? '<i class="c27__coord" title="nota do coordenador">✍</i>' : ''}</span><span class="c27__pp ${fora ? 'c27__pp--fora' : ''}">${papel || (o.gol ? 'GOL' : o.det.slice(0, 3).toUpperCase())}</span><span class="c27__foto">${foto(o.p)}</span><span class="c27__nm">${esc(B.pcurto(o.p))}</span></button>`;
// entrosamento: jogos que cada dupla jogou junta no mesmo time (últimos 4 semestres), igual ao modo FIFA da Diretoria
const JUNTOS = (() => { const o = {}, ult = B.seasons.slice(0, 4);
  for (const m of fin) if (ult.includes(m.season)) for (const l of [m.hl, m.al]) { const ps = l.map(x => x[0]).sort();
    for (let a = 0; a < ps.length; a++) for (let b = a + 1; b < ps.length; b++) { const k = ps[a] + '|' + ps[b]; o[k] = (o[k] || 0) + 1; } }
  return o; })();
const jj = (x, y) => JUNTOS[x < y ? x + '|' + y : y + '|' + x] || 0;
const elo = n => Math.min(1, n / 8);   // 8+ jogos juntos = entrosamento cheio
// cada posição liga com as 2–3 mais próximas
const ligacoes = SL => { const lig = new Set(); SL.forEach((s, i) => SL.map((o, k) => [k, Math.hypot(s.x - o.x, (s.y - o.y) * 1.25)]).filter(([k, d]) => k !== i && d < 38).sort((x, y) => x[1] - y[1]).slice(0, 3).forEach(([k]) => lig.add(Math.min(i, k) + '-' + Math.max(i, k)))); return [...lig]; };
// quanto o jogador serve na função do campo
const PAPEL = { GOL: /goleiro/i, LAT: /lateral/i, ZAG: /zagueiro|defensor/i, VOL: /volante/i, MEI: /meia/i, ATA: /atacante/i };
const VIZ = { LAT: /zagueiro|defensor/i, ZAG: /lateral/i, VOL: /meia/i, MEI: /volante|atacante/i, ATA: /meia/i };
const encaixe = (o, r) => !o ? 0 : r === 'GOL' ? (o.gol ? 1 : 0) : o.gol ? 0 : PAPEL[r].test(o.det) ? 1 : VIZ[r] && VIZ[r].test(o.det) ? 0.6 : 0.2;
let SEL = null, TROCA = null;
// escalação mexida pelo usuário fica no próprio celular (uma por time)
const chaveXI = c => 'bagaco-ffin-' + c;
const lerXI = (c, f) => { try { const v = JSON.parse(localStorage.getItem(chaveXI(c)) || 'null'); return v && v.f === f && Array.isArray(v.xi) && v.xi.length === 11 ? v.xi : null; } catch { return null; } };
const gravarXI = (c, xi, f) => { try { xi ? localStorage.setItem(chaveXI(c), JSON.stringify({ f, xi })) : localStorage.removeItem(chaveXI(c)); } catch {} };
function escalacaoAtual(cfg) {
  const el = elenco(cfg.c), porP = Object.fromEntries(el.map(o => [o.p, o])), sug = escalar(cfg), salvo = lerXI(cfg.c, formacao(cfg));
  const xi = salvo ? salvo.map(p => porP[p] || null) : sug.xi;
  const noXI = new Set(xi.filter(Boolean).map(o => o.p));
  const banco = el.filter(o => !noXI.has(o.p)).sort((a, b) => b.j - a.j);
  return { xi, banco, mexido: !!salvo, porP };
}
// troca: dois do campo trocam de lugar; um do banco entra no lugar de quem está em campo
function trocar(cfg, a, b) {
  const { xi } = escalacaoAtual(cfg), ids = xi.map(o => o ? o.p : null), ia = ids.indexOf(a), ib = ids.indexOf(b);
  if (ia >= 0 && ib >= 0) [ids[ia], ids[ib]] = [ids[ib], ids[ia]];
  else if (ia >= 0) ids[ia] = b; else if (ib >= 0) ids[ib] = a; else return;
  gravarXI(cfg.c, ids, formacao(cfg));
}
function campo(cfg) {
  const fm = formacao(cfg), SL = FORMS[fm], LIG = ligacoes(SL);
  const { xi, banco, mexido } = escalacaoAtual(cfg), ovXI = xi.filter(Boolean).reduce((t, o) => t + nota(o), 0) / xi.filter(Boolean).length;
  const todos = [...xi, ...banco].filter(Boolean), sel = todos.find(o => o.p === SEL);
  let soma = 0, n = 0;
  const linhas = LIG.map(k => { const [i, j] = k.split('-').map(Number), a = xi[i], b = xi[j], [x1, y1] = PJ(SL[i].x, SL[i].y), [x2, y2] = PJ(SL[j].x, SL[j].y);
    if (!a || !b) return ''; const q = jj(a.p, b.p), e = elo(q); soma += e; n++;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="f27__l f27__l--${e >= 1 ? 'forte' : e >= 0.375 ? 'media' : 'fraca'}"><title>${esc(B.pcurto(a.p))} e ${esc(B.pcurto(b.p))}: ${q} jogo(s) juntos</title></line>`; }).join('');
  const entros = n ? Math.round(100 * soma / n) : 0;
  const naPos = xi.filter((o, i) => o && encaixe(o, SL[i].r) >= 0.6).length, impro = xi.filter(Boolean).length - naPos;
  const parceiros = sel ? todos.filter(o => o.p !== sel.p).map(o => [o, jj(sel.p, o.p)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 4) : [];
  const ficha = sel ? `<div class="f27__ficha"><div class="c27 c27--${nivel(nota(sel))} c27--grande"><span class="c27__ov">${ov100(nota(sel))}</span><span class="c27__pp">${sel.gol ? 'GOL' : sel.det.slice(0, 3).toUpperCase()}</span><span class="c27__foto">${foto(sel.p)}</span><span class="c27__nm">${esc(B.pcurto(sel.p))}</span><span class="c27__at">${atributos(sel).map(([k, v]) => `<span><b>${v}</b> ${k}</span>`).join('')}</span></div>
      <div class="f27__fd"><b class="f27__fnm">${esc(B.pname(sel.p))}</b><div class="f27__fsub">${esc(sel.det)}${idade(sel.p) ? ` · ${idade(sel.p)} anos` : ''}</div>
      ${NOTAS_COORD[sel.p] != null ? `<div class="f27__fsub">✍️ Nota do coordenador: <b>${NOTAS_COORD[sel.p]}</b> · pelos números: ${ov100(notaNumeros(sel))}</div>` : ''}
      <div class="f27__num">${sel.gol ? `${sel.gkj} jogos no gol · ${sel.gkj ? dec(sel.gs, sel.gkj) : '–'} gols sofridos por jogo` : `${sel.j} jogos · ${sel.g} gol${sel.g === 1 ? '' : 's'}${sel.dest ? ` · destaque ${sel.dest}×` : ''}`} no semestre</div>
      ${parceiros.length ? `<div class="f27__fsub" style="margin-top:6px">Mais jogou junto: ${parceiros.map(([o, q]) => `${esc(B.pcurto(o.p))} (${q})`).join(', ')}</div>` : ''}
      <div class="f27__acoes"><button type="button" class="f27__bt ${TROCA === sel.p ? 'on' : ''}" data-fftroca="${esc(sel.p)}">${TROCA === sel.p ? '✋ Agora toque em quem vai trocar' : '🔄 Trocar de lugar'}</button>
      <a href="#/jogador/${encodeURIComponent(sel.p)}">Ver perfil completo ›</a></div></div></div>`
    : '<div class="f27__dica">✋ Arraste uma carta e solte em cima de outra para trocar (no campo ou com o banco). Toque para abrir a carta.</div>';
  return `<div class="f27__top"><span class="f27__bt0">FORMAÇÃO</span>${Object.keys(FORMS).map(f => `<button type="button" class="f27__bt ${f === fm ? 'on' : ''}" data-ffform="${f}">${f}</button>`).join('')}</div>
    <div class="f27__hud">
      <div class="f27__hb"><span>OVERALL</span><b>${ov100(ovXI)}</b></div>
      <div class="f27__hb f27__hb--larga"><span>ENTROSAMENTO <small>jogos juntos nos últimos 4 semestres</small></span><b>${entros}</b><span class="f27__barra"><i style="width:${entros}%"></i></span></div>
      <div class="f27__hb"><span>NA POSIÇÃO</span><b>${naPos}/11</b><em>${impro ? '⚠️ ' + impro + ' improvisado' + (impro > 1 ? 's' : '') : 'sem improviso'}</em></div>
      <div class="f27__hb"><span>ELENCO</span><b>${elenco(cfg.c).length}</b><em>no semestre</em></div></div>
    <div class="f27__campo">${gram}<svg class="f27__svg f27__svg--l" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${linhas}</svg><div class="f27__form">${fm}</div>${SL.map((s, i) => { const [x, y] = PJ(s.x, s.y); return `<div class="f27__pos" style="left:${x}%;top:${y}%;--s:${(0.82 + 0.2 * s.y / 100).toFixed(2)}">${carta(xi[i], s.r, xi[i] ? `data-ffc="${esc(xi[i].p)}"` : '', encaixe(xi[i], s.r) < 0.6, xi[i] && (xi[i].p === TROCA ? 'c27--sel c27--troca' : xi[i].p === SEL ? 'c27--sel' : ''))}</div>`; }).join('')}</div>
    <div class="f27__leg"><span><i class="forte"></i>8+ jogos juntos</span><span><i class="media"></i>3 a 7</span><span><i class="fraca"></i>0 a 2</span></div>
    ${mexido ? '<div class="f27__dica f27__mexido">✏️ Escalação mexida por você (fica salva neste celular). <button type="button" class="f27__bt" data-ffreset="1">↺ Voltar à sugestão dos números</button></div>' : ''}
    <div class="f27__banco"><div class="f27__bt2">BANCO</div><div class="f27__bl">${banco.map(o => carta(o, '', `data-ffc="${esc(o.p)}"`, false, o.p === TROCA ? 'c27--sel c27--troca' : o.p === SEL ? 'c27--sel' : '')).join('') || '<span class="f27__nada">—</span>'}</div></div>${ficha}`;
}
const gram = (() => { const pts = l => l.map(([x, y]) => PJ(x, y).map(v => v.toFixed(2)).join(',')).join(' '); let g = '';
  for (let k = 0; k < 10; k++) g += `<polygon points="${pts([[3, 3 + 9.4 * k], [97, 3 + 9.4 * k], [97, 3 + 9.4 * (k + 1)], [3, 3 + 9.4 * (k + 1)]])}" fill="${k % 2 ? '#16302a' : '#1a3830'}"/>`;
  const L = l => `<polyline points="${pts(l)}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`;
  g += L([[3, 3], [97, 3], [97, 97], [3, 97], [3, 3]]) + L([[3, 50], [97, 50]]) + L([[22, 3], [22, 19], [78, 19], [78, 3]]) + L([[22, 97], [22, 81], [78, 81], [78, 97]]);
  return `<svg class="f27__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${g}</svg>`; })();

// arrastar uma carta e soltar em cima de outra troca os dois (campo↔campo, banco↔campo)
function ligarArrasto(raiz, aoTrocar) {
  raiz.querySelectorAll('[data-ffc]').forEach(card => {
    card.style.touchAction = 'none';
    card.addEventListener('pointerdown', ev => {
      if (ev.button > 0) return;
      const x0 = ev.clientX, y0 = ev.clientY, origem = card.dataset.ffc; let fant = null, alvo = null;
      const mover = e => {
        if (!fant && Math.hypot(e.clientX - x0, e.clientY - y0) < 8) return;   // ainda é um toque
        if (!fant) { const r = card.getBoundingClientRect(); fant = card.cloneNode(true); fant.classList.add('c27--fant'); Object.assign(fant.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 1000, pointerEvents: 'none', opacity: '.9' }); document.body.appendChild(fant); card.style.opacity = '.35'; fant._dx = x0 - r.left; fant._dy = y0 - r.top; }
        fant.style.left = (e.clientX - fant._dx) + 'px'; fant.style.top = (e.clientY - fant._dy) + 'px';
        // perto da borda da tela, rola a página (para levar uma carta do banco até o ataque no celular)
        const borda = 70, h = window.innerHeight; clearInterval(raiz._rola);
        if (e.clientY < borda || e.clientY > h - borda) { const v = e.clientY < borda ? -12 : 12; raiz._rola = setInterval(() => window.scrollBy(0, v), 16); }
        const sob = [...raiz.querySelectorAll('[data-ffc]')].find(x => { if (x === card) return false; const r = x.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
        if (alvo && alvo !== sob) alvo.classList.remove('c27--alvo');
        alvo = sob && sob !== card && raiz.contains(sob) ? sob : null; alvo?.classList.add('c27--alvo');
        e.preventDefault();
      };
      const soltar = () => {
        document.removeEventListener('pointermove', mover); document.removeEventListener('pointerup', soltar); document.removeEventListener('pointercancel', soltar);
        clearInterval(raiz._rola);
        if (!fant) return;   // foi só um toque: o clique normal abre a carta
        fant.remove(); card.style.opacity = ''; card._arrastou = true; setTimeout(() => card._arrastou = false, 50);
        if (alvo) { alvo.classList.remove('c27--alvo'); aoTrocar(origem, alvo.dataset.ffc); }
      };
      document.addEventListener('pointermove', mover, { passive: false }); document.addEventListener('pointerup', soltar); document.addEventListener('pointercancel', soltar);
    });
  });
}
// bloco com os dois times da final, para pôr na página do jogo
function blocoFinal(m) {
  const cfgs = [m.home, m.away].map(c => FINALISTAS.find(f => f.c === c) || { c });
  const el = document.createElement('div'); el.className = 'card sec ffin';
  let atual = 0;
  const desenha = () => {
    el.innerHTML = `<h2>⚽ Modo FIFA</h2><div class="seg">${cfgs.map((f, i) => `<button class="${i === atual ? 'on' : ''}" data-fft="${i}">${badge(f.c)} ${esc(B.curto(cname(f.c)))}</button>`).join('')}</div>
      <div class="f27__estadio" style="margin-top:10px">${campo(cfgs[atual])}</div>
      <p class="muted small">✍ = nota dada pelo coordenador (vale só neste modo FIFA). Linhas = entrosamento entre posições vizinhas (jogos juntos no mesmo time nos últimos 4 semestres). Posição em vermelho = improvisado. Time provável pelos números: quem jogou os últimos 4 jogos ou metade do semestre, o melhor de cada função. Nota de 40 a 99 = posição na liga neste semestre pelo impacto individual (goleiro: gols sofridos por jogo). Bronze, prata, ouro e azul, como no modo FIFA da Diretoria.</p>`;
    el.querySelectorAll('[data-fft]').forEach(b => b.onclick = () => { atual = +b.dataset.fft; SEL = null; TROCA = null; desenha(); });
    el.querySelectorAll('[data-ffc]').forEach(b => b.onclick = () => {
      if (b._arrastou) return;
      const p = b.dataset.ffc;
      if (TROCA && TROCA !== p) { trocar(cfgs[atual], TROCA, p); TROCA = null; SEL = p; desenha(); return; }
      TROCA = null; SEL = SEL === p ? null : p; desenha(); el.querySelector('.f27__ficha')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    ligarArrasto(el, (a, b) => { trocar(cfgs[atual], a, b); TROCA = null; SEL = null; desenha(); });
    el.querySelectorAll('[data-fftroca]').forEach(b => b.onclick = () => { TROCA = TROCA === b.dataset.fftroca ? null : b.dataset.fftroca; desenha(); });
    el.querySelectorAll('[data-ffreset]').forEach(b => b.onclick = () => { gravarXI(cfgs[atual].c, null); TROCA = null; SEL = null; desenha(); });
    el.querySelectorAll('[data-ffform]').forEach(b => b.onclick = () => { try { localStorage.setItem(chaveF(cfgs[atual].c), b.dataset.ffform); } catch {} TROCA = null; SEL = null; desenha(); });
  };
  desenha(); return el;
}
// na página do jogo: logo depois do placar
const origJogo = PAGES.jogo;
PAGES.jogo = (q, parts) => {
  origJogo(q, parts);
  const m = B.byId[parts[1]]; if (!m || !ehFinal(m) || m.season !== SEM) return;
  SEL = null;
  const ref = document.querySelector('#app .filters.sec') || document.querySelector('#app .score') || document.querySelector('#app .hero');
  ref?.after(blocoFinal(m));
};
B.blocoFinalFifa = blocoFinal;
B.finaisFifa = () => matches.filter(m => m.season === SEM && ehFinal(m));
})();
