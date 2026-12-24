/* Presença por link: o jogador abre o link do time, toca no nome e diz se vai; o coordenador vê a lista pronta.
   Sem login. As respostas ficam na planilha Google da presença (código em presenca/planilha.gs).
   #/presenca             minhas listas e criar a de um time
   #/presenca/<time>      página do jogador (link fixo do time: vale para todos os jogos)
   #/presenca/<time>?chave=...  painel do coordenador; a chave fica guardada no aparelho e sai do endereço
   #/presenca/exemplo     time de exemplo, só neste aparelho */
(() => {
const PLANILHA = '';   // endereço da planilha da presença, terminado em /exec. Vazio: só o exemplo funciona
const B = window.BG, { $, esc, pname, pcurto, cname, matches, seasons, PAGES } = B;
const K = 'bagaco-presenca', KEX = 'bagaco-presenca-exemplo', EX = 'exemplo';
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const meus = () => ler(K, {});                       // { time: { nome, chave?, eu? } }
const guardar = (id, d) => { const m = meus(); m[id] = { ...m[id], ...d }; return gravar(K, m); };
const enc = encodeURIComponent;
const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const OP = [['s', 'Vou', '✓'], ['n', 'Não vou', '✕'], ['t', 'Ainda não sei', '?']];
const COMPLETO = 11;
const alfa = (a, b) => a.n.localeCompare(b.n, 'pt-BR', { numeric: true });
const sab = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
const jogoTxt = g => [sab(g.data), g.hora && 'às ' + g.hora.replace(':', 'h').replace('h00', 'h')].filter(Boolean).join(' ');
const linkDe = (id, chave) => location.origin + location.pathname + '#/presenca/' + enc(id) + (chave ? '?chave=' + enc(chave) : '');

// ---------- time do app (semestre mais recente) para começar o elenco ----------
const ultima = seasons[0];
const timesDoApp = () => {
  const t = {};
  for (const m of matches) if (m.season === ultima) for (const c of [m.home, m.away]) t[c] ||= { c, cat: m.cat };
  return Object.values(t).sort((a, b) => b.cat.localeCompare(a.cat) || cname(a.c).localeCompare(cname(b.c)));
};
const elencoDoApp = (clube, cat) => {
  const ps = new Set();
  for (const m of matches) if (m.season === ultima && m.cat === cat) { if (m.home === clube) m.hl.forEach(x => ps.add(x[0])); if (m.away === clube) m.al.forEach(x => ps.add(x[0])); }
  return [...ps].filter(p => B.timeNoSemestre(p, ultima, cat) === clube)
    .map(p => ({ n: pcurto(p), p, ...(B.mainPos(p) === 'Goleiro' ? { g: 1 } : {}) })).sort(alfa);
};
const suspensos = () => { const s = {}; try { for (const c of B.cartoes(ultima)) for (const x of c.susp) s[x.p] = x.motivo; } catch {} return s; };

// ---------- planilha (ou o exemplo, que imita as mesmas regras no aparelho) ----------
const cod = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');
const proxSabado = () => { const d = new Date(B.hoje() + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + ((6 - d.getUTCDay() + 7) % 7 || 7)); return d.toISOString().slice(0, 10); };
function exemplo() {
  const salvo = ler(KEX, null); if (salvo) return salvo;
  const nomes = ['Goleiro 1', 'Goleiro 2', ...Array.from({ length: 14 }, (_, i) => 'Jogador ' + (i + 1))];
  const jogadores = nomes.map((n, i) => ({ i: 'ex' + String(i).padStart(2, '0'), n, ...(i < 2 ? { g: 1 } : {}) }));
  const respostas = {}; [0, 2, 3, 4, 5, 6, 7, 8, 10].forEach(i => respostas[jogadores[i].i] = 's'); [9, 12].forEach(i => respostas[jogadores[i].i] = 'n'); respostas[jogadores[11].i] = 't';
  return { ok: true, time: { id: EX, nome: 'Time de exemplo', jogadores, jogo: { id: 'ex', data: proxSabado(), hora: '10:30', adv: 'Adversário', local: '' }, aberta: true }, respostas };
}
function agirExemplo(c) {
  const e = exemplo(), t = e.time;
  if (c.acao === 'responder') e.respostas[c.jogador] = c.r;
  if (c.acao === 'jogo') { if (t.jogo?.data !== c.jogo.data) e.respostas = {}; t.jogo = { ...c.jogo, id: t.jogo?.data === c.jogo.data ? t.jogo.id : cod() }; t.aberta = true; }
  if (c.acao === 'abrir') t.aberta = c.aberta;
  if (c.acao === 'elenco') { t.nome = c.nome || t.nome; t.jogadores = c.jogadores.map(j => ({ ...j, i: j.i || cod() })); }
  gravar(KEX, e); return e;
}
async function pedir(id, corpo) {
  if (id === EX) return corpo ? agirExemplo(corpo) : exemplo();
  if (!PLANILHA) return { ok: false, erro: 'a presença ainda não foi ligada' };
  const ctl = new AbortController(), fim = setTimeout(() => ctl.abort(), 30000);
  try {
    const r = await fetch(corpo ? PLANILHA : PLANILHA + '?time=' + enc(id),
      corpo ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), signal: ctl.signal } : { signal: ctl.signal });
    return await r.json();
  } catch { return { ok: false, erro: 'sem conexão, tente de novo', rede: true }; } finally { clearTimeout(fim); }
}

// ---------- contas e textos ----------
const grupos = e => {
  const g = { s: [], n: [], t: [], '': [] };
  for (const j of e.time.jogadores.slice().sort(alfa)) g[e.respostas[j.i] || ''].push(j);
  return g;
};
const cab = e => `⚽ *${e.time.nome}${e.time.jogo.adv ? ' x ' + e.time.jogo.adv : ''}*\n${jogoTxt(e.time.jogo)}${e.time.jogo.local ? '\n📍 ' + e.time.jogo.local : ''}`;
function textoLista(e) {
  const g = grupos(e), num = l => l.map((j, i) => `${i + 1}. ${j.n}${j.g ? ' 🧤' : ''}`).join('\n');
  return [cab(e), `✅ *Vão (${g.s.length})*\n${num(g.s) || 'ninguém ainda'}`, g.t.length && `❓ *Ainda não sabem (${g.t.length})*\n${num(g.t)}`,
    g.n.length && `❌ *Não vão (${g.n.length})*\n${num(g.n)}`, g[''].length && `⏳ *Falta responder (${g[''].length})*\n${num(g[''])}`,
    e.time.aberta && 'Responda aqui: ' + linkDe(e.time.id)].filter(Boolean).join('\n\n');
}
const textoConvite = e => `${cab(e)}\n\nVai jogar? Toque no link, escolha seu nome e responda:\n${linkDe(e.time.id)}`;
const textoCobrar = e => { const g = grupos(e), l = [...g[''], ...g.t]; return `${cab(e)}\n\nFalta a resposta de: ${l.map(j => j.n).join(', ')}.\n\nÉ só tocar aqui: ${linkDe(e.time.id)}`; };
const zap = t => 'https://wa.me/?text=' + enc(t);

// ---------- tela ----------
let vez = 0, relogio = null;
const naTela = () => location.hash.startsWith('#/presenca/');
const topo = (t, sub) => `<div class="hero"><div><h1>${t}</h1>${sub ? `<div class="muted">${sub}</div>` : ''}</div></div>`;
const nomes = (l, extra = () => '') => l.map(j => `<li>${esc(j.n)}${j.g ? ' <span title="Goleiro">🧤</span>' : ''}${extra(j)}</li>`).join('');

PAGES.presenca = (q, parts) => {
  clearInterval(relogio); const minha = ++vez, id = parts[1];
  if (!id) return inicio();
  const daUrl = q.get('chave');   // se o aparelho não guarda, a chave vale enquanto a tela está aberta e fica no endereço
  if (daUrl && guardar(id, { chave: daUrl })) { history.replaceState(null, '', '#/presenca/' + enc(id)); }
  const v = { id, e: null, msg: '', ocupado: false, verJogador: false, trocar: false, abertos: new Set(), digitando: false };
  const vale = () => minha === vez && naTela();
  const chave = () => id === EX ? 'exemplo' : meus()[id]?.chave || daUrl;
  const eu = () => {
    const t = v.e.time.jogadores, s = meus()[id]?.eu || v.eu; if (s) return t.find(j => j.i === s);
    const p = B.eu?.(); return p && !chave() ? t.find(j => j.p === p) : null;
  };
  const receber = r => {
    if (!vale()) return false;
    if (r.time) { v.e = r; if (id !== EX) guardar(id, { nome: r.time.nome }); }
    v.msg = r.ok ? '' : 'Não deu certo: ' + r.erro + '.'; v.falha = !r.ok;
    return r.ok;
  };
  const enviar = async (corpo, ok) => {
    if (v.ocupado) return; v.ocupado = true; v.msg = 'Enviando…'; v.falha = false; pintar();
    const certo = receber(await pedir(id, { time: id, chave: id === EX ? undefined : chave(), ...corpo }));
    v.ocupado = false; if (!vale()) return;
    if (certo && ok) ok(); pintar(); if (!certo) $('.pr__m')?.scrollIntoView({ block: 'center' });
  };
  const responder = (j, r) => enviar({ acao: 'responder', jogo: v.e.time.jogo.id, jogador: j, r }, () => { v.msg = 'Resposta guardada.'; });
  const atualizar = async () => {
    if (!vale()) return clearInterval(relogio);
    if (document.hidden || v.ocupado || v.digitando) return;
    const r = await pedir(id); if (!vale() || v.ocupado || v.digitando || !r.ok) return;
    if (JSON.stringify(r) !== JSON.stringify(v.e)) { v.e = r; pintar(); }
  };

  const lista = () => {
    const g = grupos(v.e), b = (k, t) => g[k].length ? `<h3>${t} <span class="muted">${g[k].length}</span></h3><ol class="pr__l">${nomes(g[k])}</ol>` : '';
    return `<div class="card sec pr__r">${b('s', 'Vão') || '<p class="muted">Ninguém confirmou ainda.</p>'}${b('t', 'Ainda não sabem')}${b('n', 'Não vão')}${b('', 'Falta responder')}</div>`;
  };
  const cartaz = () => { const { nome, jogo: g } = v.e.time; return `<section class="pr__j"><b>${esc(nome)}${g?.adv ? ` <i>x</i> ${esc(g.adv)}` : ''}</b>${g ? `<span>${esc(jogoTxt(g))}</span>${g.local ? `<span>${esc(g.local)}</span>` : ''}` : '<span>Nenhum jogo marcado ainda</span>'}</section>`; };
  const aviso = () => `<p class="pr__m ${v.falha ? 'pr__m--e' : ''}" role="status">${esc(v.msg)}</p>`;

  function telaJogador() {
    const t = v.e.time, j = v.trocar ? null : eu(), r = j && v.e.respostas[j.i], passou = t.jogo && t.jogo.data < B.hoje();
    let h = cartaz();
    if (!t.jogo) h += '<div class="card sec"><p>Quando o coordenador marcar o próximo jogo, ele aparece aqui. Pode guardar este link.</p></div>';
    else if (passou) h += '<div class="card sec"><p>Este jogo já passou. O próximo aparece neste mesmo link.</p></div>';
    else if (!t.aberta) h += '<div class="card sec"><p>A lista deste jogo foi fechada. Para mudar a resposta, fale com o coordenador.</p></div>';
    else if (j) h += `<div class="card sec"><h2>${esc(j.n)}, você vai?</h2><div class="pr__op">${OP.map(([k, n, ic]) => `<button type="button" class="pr__b pr__b--${k} ${r === k ? 'on' : ''}" data-r="${k}" aria-pressed="${r === k}" ${v.ocupado ? 'disabled' : ''}><i aria-hidden="true">${ic}</i>${n}</button>`).join('')}</div>${aviso()}<button type="button" class="pr__t" data-a="trocar">Não é você? Trocar o nome</button></div>`;
    else h += `<div class="card sec"><h2>Quem é você?</h2><p class="muted small">Toque no seu nome. O aparelho lembra na próxima vez.</p><div class="pr__n">${t.jogadores.slice().sort(alfa).map(x => `<button type="button" class="btn" data-eu="${esc(x.i)}">${esc(x.n)}</button>`).join('')}</div>${t.jogadores.length ? '<p class="muted small">Seu nome não está aqui? Peça para o coordenador colocar.</p>' : '<p>O coordenador ainda não colocou os nomes.</p>'}${aviso()}</div>`;
    return h + (t.jogo && t.jogadores.length ? lista() : '');
  }

  function telaCoord() {
    const t = v.e.time, g = grupos(v.e), sus = suspensos(), n = g.s.length, gol = g.s.some(j => j.g), novo = !t.jogo || t.jogo.data < B.hoje();
    let h = cartaz();
    if (t.jogo) {
      h += `<div class="card sec"><div class="pr__k"><div><b>${n}</b>vão</div><div><b>${g.t.length}</b>não sabem</div><div><b>${g.n.length}</b>não vão</div><div><b>${g[''].length}</b>sem resposta</div></div>
        <p class="pr__s">${n >= COMPLETO ? `Time completo, com ${pl(n - COMPLETO, 'reserva', 'reservas')}.` : `${n ? 'Faltam' : 'Ninguém confirmou. Faltam'} ${COMPLETO - n} para ter ${COMPLETO}.`.replace(/Faltam 1 /, 'Falta 1 ')} ${gol ? 'Goleiro confirmado.' : '<strong>Nenhum goleiro confirmado.</strong>'}</p>
        ${novo ? '' : `<div class="pr__z"><a class="btn on" target="_blank" rel="noopener" href="${esc(zap(textoConvite(v.e)))}">Mandar o link no grupo</a><a class="btn" target="_blank" rel="noopener" href="${esc(zap(textoLista(v.e)))}">Mandar a lista no grupo</a>${g[''].length + g.t.length && t.aberta ? `<a class="btn" target="_blank" rel="noopener" href="${esc(zap(textoCobrar(v.e)))}">Cobrar quem falta</a>` : ''}<button type="button" class="btn" data-a="copiar">Copiar a lista</button></div>`}
        ${aviso()}</div>
        <div class="card sec"><h2>Respostas</h2><p class="muted small">Quem avisou por fora? Marque por ele aqui. Tocar de novo na mesma opção apaga a resposta.</p>
        ${t.jogadores.slice().sort(alfa).map(j => `<div class="pr__i"><span>${esc(j.n)}${j.g ? ' 🧤' : ''}${j.p && sus[j.p] ? `<small>Conferir suspensão: ${esc(sus[j.p])}</small>` : ''}</span><span class="pr__3">${OP.map(([k, nm, ic]) => `<button type="button" class="pr__b--${k} ${v.e.respostas[j.i] === k ? 'on' : ''}" data-j="${esc(j.i)}" data-r="${k}" aria-label="${esc(j.n)}: ${nm}" aria-pressed="${v.e.respostas[j.i] === k}" ${v.ocupado ? 'disabled' : ''}>${ic}</button>`).join('')}</span></div>`).join('')}
        <button type="button" class="btn pr__f" data-a="abrir">${t.aberta ? 'Fechar a lista' : 'Abrir a lista de novo'}</button></div>`;
    } else h += aviso();
    const f = novo ? { data: proxSabado(), hora: t.jogo?.hora || '', adv: '', local: t.jogo?.local || '' } : t.jogo;
    h += `<details class="card sec" ${novo || v.abertos.has('jogo') ? 'open' : ''} data-d="jogo"><summary>${novo ? 'Marcar o próximo jogo' : 'Mudar o jogo ou marcar o próximo'}</summary><form class="pr__fo" data-f="jogo">
        <label>Data<input type="date" name="data" required value="${esc(f.data)}"></label><label>Horário<input type="time" name="hora" value="${esc(f.hora)}"></label>
        <label>Adversário<input name="adv" maxlength="40" value="${esc(f.adv)}"></label><label>Local, se precisar<input name="local" maxlength="60" value="${esc(f.local)}"></label>
        <p class="muted small">Com outra data, começa uma lista nova, sem respostas. Com a mesma data, as respostas continuam.</p><button class="btn on">Salvar o jogo</button></form></details>
      <details class="card sec" ${!t.jogadores.length || v.abertos.has('elenco') ? 'open' : ''} data-d="elenco"><summary>Jogadores do time (${t.jogadores.length})</summary>
        ${t.jogadores.slice().sort(alfa).map(j => `<div class="pr__i"><span>${esc(j.n)}</span><span><button type="button" class="btn ${j.g ? 'on' : ''}" data-g="${esc(j.i)}" aria-pressed="${!!j.g}">Goleiro</button> <button type="button" class="btn tirar" data-x="${esc(j.i)}">Tirar</button></span></div>`).join('')}
        <form class="pr__fo" data-f="mais"><label>Colocar jogadores, um por linha<textarea name="nomes" rows="4" placeholder="Pode colar a lista do WhatsApp"></textarea></label><button class="btn on">Colocar</button></form></details>
      <div class="card sec"><h2>Links</h2><p class="small">O link do grupo é sempre o mesmo, jogo após jogo.</p><div class="pr__z"><button type="button" class="btn" data-a="cplink">Copiar o link do grupo</button><button type="button" class="btn" data-a="ver">Ver como o jogador vê</button>${id === EX ? '<button type="button" class="btn" data-a="zerar">Começar o exemplo de novo</button>' : '<button type="button" class="btn" data-a="cpcoord">Copiar o link do coordenador</button>'}</div>
        <p class="muted small">${id === EX ? 'Isto é um exemplo. Tudo o que você mexer fica só neste aparelho, e o link do grupo não junta respostas de outras pessoas.' : 'O link do coordenador dá poder de mudar a lista. Guarde com você e mande só para o assistente.'}</p></div>`;
    return h;
  }

  function pintar() {
    if (!vale()) return;
    if (!v.e) { $('#app').innerHTML = topo('Presença') + `<div class="card sec"><p role="status">${esc(v.msg || 'Abrindo a lista…')}</p>${v.msg ? '<button type="button" class="btn on" data-a="tentar">Tentar de novo</button>' : ''}</div>`; ligar(); return; }
    const c = chave() && !v.verJogador;
    $('#app').innerHTML = `<div class="pr">${v.verJogador ? '<button type="button" class="btn sec" data-a="ver">Voltar ao painel do coordenador</button>' : ''}${c ? telaCoord() : telaJogador()}</div>`;
    ligar();
  }
  const copiar = async (t, ok) => { try { await navigator.clipboard.writeText(t); v.msg = ok; v.falha = false; } catch { v.msg = 'Este aparelho não deixou copiar. Use o botão de mandar no grupo.'; v.falha = true; } pintar(); $('.pr__m')?.scrollIntoView({ block: 'nearest' }); };
  const elenco = l => enviar({ acao: 'elenco', nome: v.e.time.nome, jogadores: l }, () => { v.msg = 'Elenco guardado.'; });
  function ligar() {
    const app = $('#app');
    app.querySelectorAll('details[data-d]').forEach(d => d.ontoggle = () => v.abertos[d.open ? 'add' : 'delete'](d.dataset.d));
    v.digitando = false;
    app.querySelectorAll('form[data-f]').forEach(f => { f.oninput = () => { v.digitando = true; }; f.onsubmit = ev => {
      ev.preventDefault(); const d = Object.fromEntries(new FormData(f));
      if (f.dataset.f === 'jogo') return enviar({ acao: 'jogo', jogo: d }, () => { v.abertos.delete('jogo'); v.msg = 'Jogo guardado. Agora mande o link no grupo.'; window.scrollTo(0, 0); });
      const ja = new Set(v.e.time.jogadores.map(j => j.n.toLowerCase()));
      const novos = nomesColados(d.nomes).filter(j => !ja.has(j.n.toLowerCase()) && ja.add(j.n.toLowerCase()));
      if (novos.length) elenco([...v.e.time.jogadores, ...novos]);
    }; });
    app.onclick = ev => {
      const b = ev.target.closest('button'); if (!b || !app.contains(b) || !naTela()) return; const d = b.dataset, t = v.e?.time;
      if (d.eu) { v.eu = d.eu; v.trocar = false; v.falha = false; v.msg = guardar(id, { eu: d.eu }) ? '' : 'Este aparelho não guarda a escolha. Na próxima vez, toque no seu nome de novo.'; pintar(); }
      else if (d.j) responder(d.j, v.e.respostas[d.j] === d.r ? '' : d.r);
      else if (d.r) responder(eu().i, d.r);
      else if (d.g) elenco(t.jogadores.map(j => { if (j.i !== d.g) return j; const { g, ...r } = j; return g ? r : { ...r, g: 1 }; }));
      else if (d.x) { if (b.dataset.certeza) elenco(t.jogadores.filter(j => j.i !== d.x)); else { b.dataset.certeza = 1; b.textContent = 'Tirar mesmo?'; } }
      else if (d.a === 'trocar') { v.trocar = true; v.msg = ''; pintar(); }
      else if (d.a === 'abrir') enviar({ acao: 'abrir', aberta: !t.aberta }, () => { v.msg = v.e.time.aberta ? 'Lista aberta.' : 'Lista fechada. Só o coordenador muda agora.'; });
      else if (d.a === 'ver') { v.verJogador = !v.verJogador; v.msg = ''; pintar(); window.scrollTo(0, 0); }
      else if (d.a === 'copiar') copiar(textoLista(v.e), 'Lista copiada. É só colar no WhatsApp.');
      else if (d.a === 'cplink') copiar(linkDe(id), 'Link do grupo copiado.');
      else if (d.a === 'cpcoord') copiar(linkDe(id, chave()), 'Link do coordenador copiado. Não mande no grupo.');
      else if (d.a === 'zerar') { localStorage.removeItem(KEX); v.e = exemplo(); v.msg = ''; pintar(); }
      else if (d.a === 'tentar') abrir();
    };
  }
  async function abrir() { v.msg = ''; pintar(); receber(await pedir(id)); pintar(); }
  abrir(); relogio = setInterval(atualizar, 45000);
};

// aceita a lista colada do WhatsApp: tira numeração, marcadores e emojis; "goleiro" ou 🧤 marca o goleiro
function nomesColados(txt) {
  return String(txt || '').split(/\n/).map(l => {
    const g = /🧤|\bgoleiro\b|\(gol\)/i.test(l);
    const n = l.replace(/\(?\bgoleiro\b\)?|\(gol\)/ig, '').replace(/[^\p{L}\p{N}\s.'’()-]/gu, ' ').replace(/^\s*\d{1,2}\s*[.)ºª-]?\s*/, '').replace(/^[\s.()-]+|[\s.(-]+$/g, '').replace(/\s+/g, ' ').trim();
    return n && /\p{L}/u.test(n) ? { n: n.slice(0, 40), ...(g ? { g: 1 } : {}) } : null;
  }).filter(Boolean).slice(0, 40);
}

function inicio() {
  const app = $('#app'), m = Object.entries(meus()).filter(([, t]) => t.nome), ts = timesDoApp();
  app.onclick = null;
  app.innerHTML = '<div class="pr">' + topo('Presença', 'O jogador confirma pelo link e o coordenador vê a lista pronta.') + `
    ${m.length ? `<div class="menu sec">${m.map(([id, t]) => `<a class="menu__i" href="#/presenca/${enc(id)}"><i>${t.chave ? '📋' : '⚽'}</i><span>${esc(t.nome)}<small>${t.chave ? 'Você coordena esta lista' : 'Responder se vou jogar'}</small></span><b>›</b></a>`).join('')}</div>` : ''}
    <div class="menu sec"><a class="menu__i" href="#/presenca/${EX}"><i>👀</i><span>Ver um exemplo<small>Mexa à vontade, nada é enviado</small></span><b>›</b></a></div>
    ${PLANILHA ? `<details class="card sec"><summary>Sou coordenador: criar a lista do meu time</summary><form class="pr__fo" id="prCriar">
      <label>Começar com o elenco de<select name="base"><option value="">Nenhum, vou colocar os nomes</option>${ts.map((t, i) => `<option value="${i}">${esc(cname(t.c))} ${esc(t.cat)}, ${esc(ultima)}</option>`).join('')}</select></label>
      <label>Nome do time<input name="nome" required maxlength="40"></label><label>Código dos coordenadores<input name="codigo" required autocomplete="off"></label>
      <p class="muted small">Peça o código à Diretoria. Depois dá para mudar os nomes.</p><button class="btn on">Criar a lista</button><p class="pr__m" role="status"></p></form></details>`
    : '<div class="card sec"><p>As listas de verdade ainda não foram ligadas. Por enquanto, veja o exemplo.</p></div>'}
    <div class="card sec"><h2>Privacidade</h2><p class="small">Quem tem o link do time vê os nomes e as respostas. Não pedimos telefone, e-mail nem senha.</p></div></div>`;
  const f = $('#prCriar'); if (!f) return;
  f.base.onchange = () => { const t = ts[f.base.value]; if (t) f.nome.value = `${cname(t.c)} ${t.cat}`; };
  f.onsubmit = async ev => {
    ev.preventDefault(); const b = f.querySelector('button'), msg = f.querySelector('.pr__m'), t = ts[f.base.value];
    b.disabled = true; msg.className = 'pr__m'; msg.textContent = 'Criando…';
    const r = await pedir('', { acao: 'criar', codigo: f.codigo.value.trim(), nome: f.nome.value, jogadores: t ? elencoDoApp(t.c, t.cat) : [] });
    b.disabled = false;
    if (!r.ok) { msg.className = 'pr__m pr__m--e'; msg.textContent = 'Não deu certo: ' + r.erro + '.'; return; }
    if (guardar(r.time.id, { nome: r.time.nome, chave: r.chave })) location.hash = '#/presenca/' + r.time.id;
    else location.hash = `#/presenca/${r.time.id}?chave=${r.chave}`;
  };
}

// link no Mais (só depois de ligada a planilha)
const origMais = PAGES.mais;
PAGES.mais = (...a) => {
  origMais(...a); if (!PLANILHA) return;
  document.querySelector('#app .hero')?.insertAdjacentHTML('afterend', '<div class="menu sec"><a class="menu__i" href="#/presenca"><i>✋</i><span>Presença<small>Confirmar se vou jogar e ver a lista do time</small></span><b>›</b></a></div>');
};
B.planilha = PLANILHA;
B.presenca = { ligada: !!PLANILHA, pedir, nomesColados, textoLista, elencoDoApp, timesDoApp };
})();
