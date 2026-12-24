/* Imagens prontas para o WhatsApp (1080 × 1350, feitas no aparelho): a rodada, em #/resumo, e o semestre de um time,
   em #/time/<clube>?t=<semestre>. Só entram escudos e fotos guardados no app: imagem de outro site bloqueia o envio. */
(() => {
const B = window.BG, { $, esc, pcurto, cname, curto, fmtDate, pct, dec, matches, seasons, CATS, PAGES, resultFor } = B;
const enc = encodeURIComponent, W = 1080, H = 1350, M = 64, OURO = '#efbf39', CLARO = 'rgba(255,255,255,.8)';
const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const carregar = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const escudos = async ids => { const u = [...new Set(ids)]; return Object.fromEntries((await Promise.all(u.map(c => carregar(B.badge(c).match(/src="([^"]+)"/)?.[1])))).map((im, i) => [u[i], im])); };
const mont = (w, t) => `${w} ${t}px Montserrat, Arial, sans-serif`, rob = (w, t) => `${w} ${t}px Roboto, Arial, sans-serif`;
async function tela() {
  try { await Promise.all(['800 90px Montserrat', '700 40px Montserrat', '400 34px Roboto'].map(x => document.fonts.load(x))); } catch {}
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  // texto que diminui até caber e, no limite, termina em reticências; al: left, right ou center
  const texto = (t, px, py, larg, w, tam, cor, { f = mont, min = 26, al = 'left' } = {}) => {
    x.fillStyle = cor; x.textAlign = al; x.font = f(w, tam);
    while (x.measureText(t).width > larg && tam > min) x.font = f(w, tam -= 2);
    while (x.measureText(t).width > larg && t.length > 4) t = t.replace(/…$/, '').slice(0, -1).trimEnd() + '…';
    x.fillText(t, px, py); x.textAlign = 'left';
  };
  const caber = (img, px, py, l) => { if (!img) return; const k = Math.min(l / img.width, l / img.height); x.drawImage(img, px + (l - img.width * k) / 2, py + (l - img.height * k) / 2, img.width * k, img.height * k); };
  const escudo = (img, cx, cy, r) => { if (!img) return; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); caber(img, cx - r * .72, cy - r * .72, r * 1.44); };
  x.fillStyle = '#0f254c'; x.fillRect(0, 0, W, H);
  const logo = await carregar('img/logo.png');
  const faixa = h => { x.fillStyle = '#173c80'; x.fillRect(0, 0, W, h); x.fillStyle = OURO; x.fillRect(0, h, W, 8); };
  ['Bagaço em Números. Não oficial.', 'Com os jogos publicados em turmadobagaco.com.br'].forEach((t, i) => texto(t, M, H - 66 + i * 38, W - 2 * M, 400, 30, 'rgba(255,255,255,.75)', { f: rob }));
  return { c, x, texto, caber, escudo, logo, faixa };
}
// mostra a imagem e liga os botões; montar() devolve [canvas, descrição para leitor de tela]
function mostrar(caixa, nome, titulo, montar) {
  caixa.innerHTML = `<div class="retro"><div class="retro__img"><p class="muted">Montando a imagem…</p></div>
    <div class="retro__b"><button type="button" class="btn on" disabled>Compartilhar imagem</button><a class="btn" hidden download="${esc(nome)}.png">Baixar imagem</a></div><p class="muted small" aria-live="polite"></p></div>`;
  const alvo = caixa.querySelector('.retro__img'), bt = caixa.querySelector('button'), bx = caixa.querySelector('a'), nota = caixa.querySelector('p.small');
  montar().then(async ([c, alt]) => [await new Promise(ok => c.toBlob(ok, 'image/png')), alt]).then(([blob, alt]) => {
    if (!alvo.isConnected) return;   // já saiu da página
    const url = URL.createObjectURL(blob), img = new Image(); img.alt = alt; img.width = W; img.height = H; img.src = url; alvo.replaceChildren(img);
    bx.href = url; bx.hidden = false; const file = new File([blob], bx.download, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { bt.disabled = false; bt.onclick = () => navigator.share({ files: [file], title: titulo }).catch(() => {}); }
    else { bt.remove(); bx.classList.add('on'); nota.textContent = 'Neste aparelho, baixe a imagem e mande pelo WhatsApp.'; }
  }).catch(() => { if (alvo.isConnected) { alvo.innerHTML = '<p>Não deu para montar a imagem. Feche e abra o app e tente de novo.</p>'; bt.remove(); } });
}

// ---------- Rodada ----------
const faseDe = m => /semif/i.test(m.comp) ? 'Semifinal' : /3º\s*(lugar|coloc)/i.test(m.comp) ? '3º lugar' : /\bfina(l|is)\b/i.test(m.comp) ? 'Final' : m.comp.match(/\dº\s*turno/i)?.[0] || '';
const autores = (m, lado) => {
  const c = {}; for (const [k, l, p, , res] of m.ev) if (l === lado && 'GPO'.includes(k) && (p || res)) { const n = p ? pcurto(p) + (k === 'O' ? ' (contra)' : '') : 'Atleta reservado'; c[n] = (c[n] || 0) + 1; }
  return Object.entries(c).map(([n, q]) => n + (q > 1 ? ` ${q}` : '')).join(', ');
};
// muitos autores: quebra em duas linhas, sempre depois de uma vírgula
const duasLinhas = (x, t, larg) => {
  x.font = rob(400, 30); if (x.measureText(t).width <= larg) return [t];
  const ps = t.split(', '); let a = ps.shift(); while (ps.length > 1 && x.measureText(a + ', ' + ps[0] + ',').width <= larg) a += ', ' + ps.shift();
  return ps.length ? [a + ',', ps.join(', ')] : [a];
};
async function rodada(data) {
  const ms = matches.filter(m => m.date === data).sort((a, b) => a.time.localeCompare(b.time)), grupos = CATS.map(c => [c, ms.filter(m => m.cat === c)]).filter(g => g[1].length);
  const { c, x, texto, caber, escudo, logo, faixa } = await tela(), es = await escudos(ms.flatMap(m => [m.home, m.away]));
  const dia = new Date(data + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  faixa(210); texto('RESULTADOS DA RODADA', M, 92, 780, 700, 40, OURO); texto(dia, M, 166, 780, 800, 62, '#fff'); caber(logo, W - M - 130, 40, 130);
  const topo = 250, fim = H - 120, tit = 56, alt = Math.min(210, (fim - topo - grupos.length * tit) / ms.length), comGols = alt >= 116;
  let y = topo + Math.max(0, (fim - topo - grupos.length * tit - alt * ms.length) / 3);
  const meio = W / 2, alts = [];
  for (const [cat, l] of grupos) {
    texto(cat, M, y + 38, 500, 700, 36, OURO); x.fillStyle = 'rgba(239,191,57,.5)'; x.fillRect(M, y + 50, W - 2 * M, 2); y += tit;
    for (const m of l) {
      const cy = y + (comGols ? alt * (alt > 170 ? .42 : .31) : alt / 2), r = Math.min(40, alt * .22), passo = alt > 170 ? 32 : 27, cx = alt > 170 ? 39 : 31, t = Math.min(46, alt * .36), feito = m.fin && m.hs != null, venceu = feito && resultFor(m, 'h');
      const lado = (id, s, forte) => { const dir = s === 'h' ? -1 : 1, ex = meio + dir * (118 + r); escudo(es[id], ex, cy, r); texto(curto(cname(id)), ex + dir * (r + 18), cy + t * .34, 250, forte ? 800 : 600, t, forte || !feito || venceu === 'E' ? '#fff' : CLARO, { al: s === 'h' ? 'right' : 'left' }); };
      lado(m.home, 'h', venceu === 'V'); lado(m.away, 'a', venceu === 'D');
      x.fillStyle = '#173c80'; x.beginPath(); x.roundRect ? x.roundRect(meio - 98, cy - cx, 196, cx * 2, 14) : x.rect(meio - 98, cy - cx, 196, cx * 2); x.fill();
      texto(feito ? `${m.hs} × ${m.as}` : m.date < B.hoje() ? 'sem placar' : m.time, meio, cy + t * .42, 180, 800, feito ? t * (alt > 170 ? 1.15 : .95) : t * .8, feito ? OURO : '#fff', { al: 'center' });
      const fase = [faseDe(m), m.pen && `pênaltis ${m.pen[0]} × ${m.pen[1]}`].filter(Boolean).join(', ');
      if (comGols) {
        const by = cy + r + (alt > 170 ? 34 : 29); if (feito) for (const [s, dir, al] of [['h', -1, 'right'], ['a', 1, 'left']]) duasLinhas(x, autores(m, s), meio - 118 - M).forEach((t, i) => texto(t, meio + dir * 118, by + i * passo, meio - 118 - M, 400, alt > 170 ? 30 : 27, CLARO, { f: rob, min: 22, al }));
        if (fase) texto(fase, meio, by, 216, 400, 28, OURO, { f: rob, min: 20, al: 'center' });
      }
      alts.push(`${cat}${fase ? ', ' + fase : ''}: ${cname(m.home)} ${feito ? `${m.hs} a ${m.as}` : 'contra'} ${cname(m.away)}${feito ? '' : ', sem placar'}`); y += alt;
    }
  }
  return [c, `Resultados de ${dia}. ${alts.join('. ')}.`];
}
const resumo = PAGES.resumo;
PAGES.resumo = (q, ...a) => {
  resumo(q, ...a); const data = $('#rdata')?.value; if (!data) return;
  document.querySelector('#app .hero').insertAdjacentHTML('afterend', '<div class="card sec"><h2>Imagem da rodada</h2><div id="imgRodada"></div></div>');
  mostrar($('#imgRodada'), 'rodada-' + data, 'Rodada de ' + fmtDate(data), () => rodada(data));
};

// ---------- Semestre de um time (os elencos mudam a cada semestre, por isso não é por ano) ----------
function semestre(c, s) {
  const js = matches.filter(m => m.season === s && m.fin && m.hs != null && (m.home === c || m.away === c)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(m => ({ m, l: m.home === c ? 'h' : 'a', gp: m.home === c ? m.hs : m.as, gc: m.home === c ? m.as : m.hs, adv: m.home === c ? m.away : m.home }));
  if (!js.length) return null;
  const cat = js[0].m.cat, n = r => js.filter(j => resultFor(j.m, j.l) === r).length, v = n('V'), e = n('E'), d = n('D'), gp = js.reduce((t, j) => t + j.gp, 0), gc = js.reduce((t, j) => t + j.gc, 0);
  const doTime = p => B.timeNoSemestre(p, s, cat) === c, J = {}, G = {}, D = {};
  for (const { m, l } of js) {
    for (const [p] of l === 'h' ? m.hl : m.al) if (doTime(p)) J[p] = (J[p] || 0) + 1;
    for (const [k, la, p, tag] of m.ev) if (la === l && p && (k === 'G' || k === 'P') && tag !== 'bolsa') G[p] = (G[p] || 0) + 1;
    const su = B.D.SU?.[m.id]; if (su?.[2] && su[1] === l) D[su[2]] = (D[su[2]] || 0) + 1;
  }
  // empate no primeiro lugar: mostra até dois nomes
  const lider = o => { const mx = Math.max(0, ...Object.values(o)), l = Object.keys(o).filter(p => o[p] === mx).map(pcurto).sort((a, b) => a.localeCompare(b)); return mx ? [l.length > 2 ? `${l.length} jogadores` : l.join(' e '), mx] : null; };
  const linhas = [], art = lider(G), mais = lider(J), dest = lider(D), r = (B.champions || []).find(r => r.season === s && r.cat === cat);
  const of = r && B.officialTitle(r); if (of && r.champ === c) linhas.push(['Campeão', `da ${cat}`]); else if (of && r.vice === c) linhas.push(['Vice-campeão', `da ${cat}`]); else if (of && r.terceiro === c) linhas.push(['3º lugar', `na ${cat}`]);
  if (art) linhas.push([art[0].includes(' e ') || /^\d/.test(art[0]) ? 'Artilheiros' : 'Artilheiro', art[0], pl(art[1], 'gol', 'gols')]);
  if (mais) linhas.push(['Mais jogos', mais[0], pl(mais[1], 'jogo', 'jogos')]);
  if (dest && dest[1] > 1) linhas.push(['Mais destaques', dest[0], pl(dest[1], 'vez', 'vezes')]);
  const mv = js.filter(j => j.gp > j.gc).sort((a, b) => (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp)[0]; if (mv) linhas.push(['Maior vitória', `${mv.gp} × ${mv.gc} no ${curto(cname(mv.adv))}`, `em ${fmtDate(mv.m.date).slice(0, 5)}`]);
  let q = 0, mx = 0; for (const j of js) { q = j.gp < j.gc ? 0 : q + 1; mx = Math.max(mx, q); } if (mx >= 3) linhas.push(['Sem perder', `${mx} jogos seguidos`]);
  return { c, s, cat, linhas: linhas.slice(0, 6), nums: [[js.length, js.length === 1 ? 'jogo' : 'jogos'], [`${v}-${e}-${d}`, 'vit., emp. e der.'], [pct(3 * v + e, 3 * js.length), 'aproveitamento'], [gp, gp === 1 ? 'gol feito' : 'gols feitos'], [gc, gc === 1 ? 'gol sofrido' : 'gols sofridos'], [js.filter(j => !j.gc).length, 'sem sofrer gol']] };
}
const semExt = s => s.replace(/(\d{4})-(\dº) sem/, '$2 semestre de $1');
async function cartaoTime(r) {
  const { c, x, texto, caber, escudo, logo, faixa } = await tela(), es = await escudos([r.c]), tx = es[r.c] ? M + 250 : M;
  faixa(330); escudo(es[r.c], M + 105, 168, 105); caber(logo, W - M - 90, 34, 90);
  texto(semExt(r.s).toUpperCase(), tx, 92, W - M - 110 - tx, 700, 34, OURO); texto(cname(r.c), tx, 200, W - M - tx, 800, 88, '#fff', { min: 40 }); texto(r.cat, tx, 262, 500, 400, 42, '#fff', { f: rob });
  const col = (W - 2 * M) / 3; r.nums.forEach(([v, l], i) => { const px = M + (i % 3) * col, py = 450 + Math.floor(i / 3) * 160; texto(String(v), px, py, col - 30, 800, 78, '#fff', { min: 40 }); texto(l, px, py + 50, col - 20, 400, 36, CLARO, { f: rob }); });
  const y0 = 710, alt = Math.min(100, (H - 120 - y0) / r.linhas.length);
  r.linhas.forEach(([t, d, extra], i) => { const y = y0 + i * alt, b = y + alt / 2 + 14; x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(M, y, W - 2 * M, 2); texto(t, M, b, 300, 700, 34, OURO); texto(d, M + 320, b, extra ? 440 : 630, 400, 42, '#fff', { f: rob }); if (extra) texto(extra, W - M, b, 175, 400, 34, CLARO, { f: rob, al: 'right' }); });
  return [c, `${cname(r.c)} ${r.cat}, ${semExt(r.s)}: ${r.nums.map(([v, l]) => `${v} ${l}`).join(', ')}. ${r.linhas.map(l => `${l[0]}: ${l.slice(1).join(', ')}`).join('. ')}.`];
}
PAGES.time = (q, parts) => {
  const c = parts[1], ss = seasons.filter(s => semestre(c, s)), s = ss.includes(q.get('t')) ? q.get('t') : ss[0];
  if (!s) { $('#app').innerHTML = '<div class="empty">Esse time ainda não tem jogos.</div>'; return; }
  $('#app').innerHTML = `<nav class="migalha"><a href="#/clube/${enc(c)}?t=${enc(s)}">${esc(cname(c))}</a></nav><div class="hero"><div><h1>${esc(cname(c))} no semestre</h1><div class="muted">Cartão pronto para o grupo do time.</div></div>
    ${ss.length > 1 ? `<div class="filters"><select id="tiSem" aria-label="Semestre">${ss.map(k => `<option value="${esc(k)}" ${k === s ? 'selected' : ''}>${esc(B.semLabel(k))}</option>`).join('')}</select></div>` : ''}</div><div class="sec" id="imgTime"></div>`;
  const sel = $('#tiSem'); if (sel) sel.onchange = () => location.hash = `#/time/${enc(c)}?t=${enc(sel.value)}`;
  const r = semestre(c, s); mostrar($('#imgTime'), `${c}-${s.replace(/\D+/g, '-')}`.replace(/-$/, ''), `${cname(c)}, ${semExt(s)}`, () => cartaoTime(r));
};
const clube = PAGES.clube;
PAGES.clube = (q, parts, ...a) => {
  clube(q, parts, ...a); const c = parts[1], s = seasons.includes(q.get('t')) ? q.get('t') : seasons.find(s => matches.some(m => m.season === s && (m.home === c || m.away === c)));
  if (s && semestre(c, s)) document.querySelector('#app .kpis')?.insertAdjacentHTML('afterend', `<p class="sec"><a class="btn on" href="#/time/${enc(c)}?t=${enc(s)}">Cartão do time para o WhatsApp</a></p>`);
};
B.semestreDoTime = semestre;
})();
