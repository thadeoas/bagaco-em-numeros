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
  { c: 'manchester-city-senior', goleiro: 'jefferson-goleiro', direita: 'thadeo' },
  { c: 'manchester-united-senior' },
  { c: 'tottenham-master', goleiro: 'tadeo-goleiro' },
  { c: 'arsenal-master' },
];
const ehFinal = m => /\bfina(l|is)\b/i.test(m.comp || '') && !/semi|3º\s*lugar/i.test(m.comp || '') && FINALISTAS.some(f => f.c === m.home);
const S = (r, x, y) => ({ r, x, y });
const F442 = [S('GOL', 50, 93), S('LAT', 13, 64), S('ZAG', 36, 71), S('ZAG', 64, 71), S('LAT', 87, 64), S('MEI', 13, 40), S('VOL', 37, 47), S('VOL', 63, 47), S('MEI', 87, 40), S('ATA', 35, 19), S('ATA', 65, 19)];
const PJ = (x, y) => { const sc = 0.7 + 0.3 * y / 100; return [50 + (x - 50) * sc, 7 + 0.87 * y]; };
const idade = p => { const n = F[p]?.n; if (!n) return null; const [a, mm] = n.split('-').map(Number); return 2026 - a - (12 < mm ? 1 : 0); };
const foto = p => { const f = ROSTO[p] ? 'rostos/' + ROSTO[p] : F[p]?.f, ini = B.pcurto(p).slice(0, 2).toUpperCase(); return f ? `<img class="av" src="${esc(f)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=\\'av av--i\\'>${esc(ini)}</span>'">` : `<span class="av av--i">${esc(ini)}</span>`; };
const nivel = v => v >= 4 ? 'esp' : v >= 3.2 ? 'ouro' : v >= 2.4 ? 'prata' : 'bronze';
const ov100 = v => Math.round(40 + (v - 1) * 14.75);

// números do semestre de cada jogador, contando cada um só no time em que mais jogou (bolsa fica de fora)
function elenco(c) {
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
  return Object.values(P).filter(o => (B.impacto.TIME_ATUAL[o.p] || c) === c).map(o => {
    const top = Object.entries(o.pos).sort((a, b) => b[1] - a[1])[0]?.[0];
    o.det = POSDET[o.p] || { g: 'Goleiro', d: 'Zagueiro', m: 'Meia', a: 'Atacante' }[top] || 'Meia';
    o.gol = /goleiro/i.test(o.det) || (top === 'g' && o.pos.g > o.j / 2);
    return o;
  });
}
// nota de 1 a 5 pela posição na liga (percentil): linha pelo impacto individual; goleiro pelos gols sofridos por jogo
const TODOS = (() => { const l = []; for (const c of new Set(fin.filter(m => m.season === SEM).flatMap(m => [m.home, m.away]))) l.push(...elenco(c)); return l; })();
const pct = (v, arr) => arr.length ? arr.filter(x => x < v).length / arr.length : 0.5;
const linhaV = TODOS.filter(o => !o.gol && o.j >= 3 && IMP[o.p]).map(o => IMP[o.p].v);
const golV = TODOS.filter(o => o.gkj >= 3).map(o => -o.gs / o.gkj);
const nota = o => o.gol ? (o.gkj >= 2 ? 1 + 4 * pct(-o.gs / o.gkj, golV) : 2.5) : IMP[o.p] && o.j >= 2 ? 1 + 4 * pct(IMP[o.p].v, linhaV) : 2;
const atributos = o => {
  const p99 = (v, arr) => Math.max(1, Math.min(99, Math.round(99 * pct(v, arr))));
  if (o.gol) return [['DEF', o.gkj ? p99(-o.gs / o.gkj, golV) : 50], ['JOG', p99(o.j, TODOS.map(x => x.j))]];
  const at = TODOS.filter(x => !x.gol && IMP2[x.p]), gpj = TODOS.filter(x => !x.gol && x.j >= 3).map(x => x.g / x.j);
  return [['ATQ', p99(IMP2[o.p]?.a ?? 0, at.map(x => IMP2[x.p].a))], ['DEF', p99(IMP2[o.p]?.d ?? 0, at.map(x => IMP2[x.p].d))], ['GOL', p99(o.g / o.j, gpj)], ['JOG', p99(o.j, TODOS.map(x => x.j))]];
};
// escalação: quem jogou os últimos 4 jogos ou metade do semestre, o melhor de cada função
function escalar(cfg) {
  const el = elenco(cfg.c), jT = Math.max(...el.map(o => o.j), 1), base = el.filter(o => o.ult || o.j >= Math.ceil(jT * 0.5));
  const gol = el.find(o => o.p === cfg.goleiro) || base.filter(o => o.gol).sort((a, b) => b.j - a.j)[0];
  const linha = base.filter(o => !o.gol && o !== gol).sort((a, b) => nota(b) - nota(a)), usados = new Set(), pega = (f, n) => { const r = []; for (const o of linha) { if (r.length >= n) break; if (!usados.has(o.p) && f(o)) { usados.add(o.p); r.push(o); } } return r; };
  const lat = pega(o => /lateral/i.test(o.det), 2), zag = pega(o => /zagueiro|defensor/i.test(o.det), 2);
  lat.push(...pega(o => /zagueiro|lateral|defensor/i.test(o.det), 2 - lat.length)); zag.push(...pega(o => /zagueiro|lateral|defensor/i.test(o.det), 2 - zag.length));
  const vol = pega(o => /volante/i.test(o.det), 2), mei = pega(o => /meia/i.test(o.det), 2), ata = pega(o => /atacante/i.test(o.det), 2);
  for (const [arr, n] of [[vol, 2], [mei, 2], [ata, 2], [lat, 2], [zag, 2]]) arr.push(...pega(() => true, n - arr.length));
  // lateral do Thadeo na direita
  if (cfg.direita && lat[0]?.p === cfg.direita) lat.reverse();
  return { xi: [gol, lat[0], zag[0], zag[1], lat[1], mei[0], vol[0], vol[1], mei[1], ata[0], ata[1]], banco: el.filter(o => !usados.has(o.p) && o !== gol).sort((a, b) => b.j - a.j).slice(0, 9) };
}
const carta = (o, papel, attrs = '') => !o ? `<span class="c27 c27--vazio"><span class="c27__pp">${papel}</span></span>`
  : `<button type="button" class="c27 c27--${nivel(nota(o))}" ${attrs} title="${esc(B.pname(o.p))}"><span class="c27__ov">${ov100(nota(o))}</span><span class="c27__pp">${papel || (o.gol ? 'GOL' : o.det.slice(0, 3).toUpperCase())}</span><span class="c27__foto">${foto(o.p)}</span><span class="c27__nm">${esc(B.pcurto(o.p))}</span></button>`;
let SEL = null;
function campo(cfg) {
  const { xi, banco } = escalar(cfg), ovXI = xi.filter(Boolean).reduce((t, o) => t + nota(o), 0) / xi.filter(Boolean).length;
  const todos = [...xi, ...banco].filter(Boolean), sel = todos.find(o => o.p === SEL);
  const ficha = sel ? `<div class="f27__ficha"><div class="c27 c27--${nivel(nota(sel))} c27--grande"><span class="c27__ov">${ov100(nota(sel))}</span><span class="c27__pp">${sel.gol ? 'GOL' : sel.det.slice(0, 3).toUpperCase()}</span><span class="c27__foto">${foto(sel.p)}</span><span class="c27__nm">${esc(B.pcurto(sel.p))}</span><span class="c27__at">${atributos(sel).map(([k, v]) => `<span><b>${v}</b> ${k}</span>`).join('')}</span></div>
      <div class="f27__fd"><b class="f27__fnm">${esc(B.pname(sel.p))}</b><div class="f27__fsub">${esc(sel.det)}${idade(sel.p) ? ` · ${idade(sel.p)} anos` : ''}</div>
      <div class="f27__num">${sel.gol ? `${sel.gkj} jogos no gol · ${sel.gkj ? dec(sel.gs, sel.gkj) : '–'} gols sofridos por jogo` : `${sel.j} jogos · ${sel.g} gol${sel.g === 1 ? '' : 's'}${sel.dest ? ` · destaque ${sel.dest}×` : ''}`} no semestre</div>
      <a href="#/jogador/${encodeURIComponent(sel.p)}">Ver perfil completo ›</a></div></div>`
    : '<div class="f27__dica">👆 Toque num jogador para abrir a carta.</div>';
  return `<div class="f27__hud" style="grid-template-columns:1fr 1fr 1fr"><div class="f27__hb"><span>OVERALL</span><b>${ov100(ovXI)}</b></div><div class="f27__hb"><span>FORMAÇÃO</span><b>4-4-2</b></div><div class="f27__hb"><span>ELENCO NO SEMESTRE</span><b>${elenco(cfg.c).length}</b></div></div>
    <div class="f27__campo">${gram}<div class="f27__form">4-4-2</div>${F442.map((s, i) => { const [x, y] = PJ(s.x, s.y); return `<div class="f27__pos" style="left:${x}%;top:${y}%;--s:${(0.82 + 0.2 * s.y / 100).toFixed(2)}">${carta(xi[i], s.r, xi[i] ? `data-ffc="${esc(xi[i].p)}"` : '')}</div>`; }).join('')}</div>
    <div class="f27__banco"><span class="f27__bt0">BANCO</span>${banco.map(o => carta(o, '', `data-ffc="${esc(o.p)}"`)).join('') || '<span class="f27__nada">—</span>'}</div>${ficha}`;
}
const gram = (() => { const pts = l => l.map(([x, y]) => PJ(x, y).map(v => v.toFixed(2)).join(',')).join(' '); let g = '';
  for (let k = 0; k < 10; k++) g += `<polygon points="${pts([[3, 3 + 9.4 * k], [97, 3 + 9.4 * k], [97, 3 + 9.4 * (k + 1)], [3, 3 + 9.4 * (k + 1)]])}" fill="${k % 2 ? '#16302a' : '#1a3830'}"/>`;
  const L = l => `<polyline points="${pts(l)}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`;
  g += L([[3, 3], [97, 3], [97, 97], [3, 97], [3, 3]]) + L([[3, 50], [97, 50]]) + L([[22, 3], [22, 19], [78, 19], [78, 3]]) + L([[22, 97], [22, 81], [78, 81], [78, 97]]);
  return `<svg class="f27__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${g}</svg>`; })();

// bloco com os dois times da final, para pôr na página do jogo
function blocoFinal(m) {
  const cfgs = [m.home, m.away].map(c => FINALISTAS.find(f => f.c === c) || { c });
  const el = document.createElement('div'); el.className = 'card sec ffin';
  let atual = 0;
  const desenha = () => {
    el.innerHTML = `<h2>⚽ Modo FIFA</h2><div class="seg">${cfgs.map((f, i) => `<button class="${i === atual ? 'on' : ''}" data-fft="${i}">${badge(f.c)} ${esc(B.curto(cname(f.c)))}</button>`).join('')}</div>
      <div class="f27__estadio" style="margin-top:10px">${campo(cfgs[atual])}</div>
      <p class="muted small">Time provável pelos números: quem jogou os últimos 4 jogos ou metade do semestre, o melhor de cada função. Nota de 40 a 99 = posição na liga neste semestre pelo impacto individual (goleiro: gols sofridos por jogo). Bronze, prata, ouro e azul, como no modo FIFA da Diretoria.</p>`;
    el.querySelectorAll('[data-fft]').forEach(b => b.onclick = () => { atual = +b.dataset.fft; SEL = null; desenha(); });
    el.querySelectorAll('[data-ffc]').forEach(b => b.onclick = () => { SEL = SEL === b.dataset.ffc ? null : b.dataset.ffc; desenha(); el.querySelector('.f27__ficha')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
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
