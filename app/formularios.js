/* Formulários do app. As respostas vão para a mesma planilha Google da presença (presenca/planilha.gs).
   #/erro              avisar um erro; sem a planilha ligada, o texto sai pronto para o WhatsApp
   #/inscricao         inscrição 2027, fechada até a Diretoria aprovar (ABERTA aqui e INSCRICAO_ABERTA na planilha)
   #/inscricao/exemplo o formulário para ver, sem enviar nada */
(() => {
const ABERTA = false;   // pede dados pessoais: só abrir com o ok da Diretoria
const B = window.BG, { $, esc, pname, cname, fmtDate, byId, PAGES } = B, { ligada, pedir } = B.presenca;
B.inscricaoAberta = ABERTA && ligada;
const migalha = '<div class="muted small"><a href="#/mais">Mais</a> ›</div>';
const topo = (t, sub) => `${migalha}<div class="hero"><div><h1>${t}</h1><div class="muted">${sub}</div></div></div>`;
const pronto = (t, sub, volta) => { $('#app').innerHTML = `<div class="pr">${migalha}<div class="card sec" role="status"><h2>${t}</h2><p>${sub}</p><p><a class="btn" href="${esc(volta)}">Voltar</a></p></div></div>`; window.scrollTo(0, 0); };
// envia uma vez só: o botão trava até a resposta e o que foi escrito não se perde se der erro
const aoEnviar = (f, corpo, fim) => f.onsubmit = async ev => {
  ev.preventDefault(); const b = f.querySelector('button.on'), m = f.querySelector('.pr__m');
  if (f.site.value) return fim();   // campo escondido: só robô preenche
  b.disabled = true; m.className = 'pr__m'; m.textContent = 'Enviando…';
  const r = await corpo(); b.disabled = false;
  if (!r.ok) { m.className = 'pr__m pr__m--e'; m.textContent = `Não foi enviado: ${r.erro}.`; return; }
  if (f.isConnected) fim();
};
const ISCA = '<input name="site" class="isca" tabindex="-1" autocomplete="off" aria-hidden="true">';

// ---------- Avisar um erro ----------
// o link do rodapé leva junto a tela em que a pessoa está
let daqui = {};
$('#avisarErro').addEventListener('click', e => { if (!location.hash.startsWith('#/erro')) daqui = { rota: location.hash, nome: document.title.split(' | ')[0] }; if (!location.hash.startsWith('#/erro')) e.currentTarget.href = '#/erro?de=' + encodeURIComponent(location.hash.replace(/^#\/?/, '')); });
const NOMES = { '': 'Início', jogos: 'Jogos', tabelas: 'Tabelas', jogadores: 'Jogadores', campeoes: 'Campeões', recordes: 'Recordes', goleiros: 'Goleiros', cartoes: 'Suspensos e pendurados', premios: 'Prêmios', historia: 'História do Bagaço', conferir: 'Conferir', avisos: 'Avisos da liga', sumulas: 'Súmulas', eu: 'Meu perfil', noticias: 'Notícias', regras: 'Regras', comparar: 'Comparar', retrospectiva: 'Retrospectiva' };
function telaDe(hash) {
  const [nome = '', id] = hash.replace(/^#\//, '').split('?')[0].split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  if (nome === 'jogo' && byId[id]) { const m = byId[id]; return `Jogo ${cname(m.home)} ${m.fin ? `${m.hs} × ${m.as}` : '×'} ${cname(m.away)}, ${m.cat}, ${fmtDate(m.date)}`; }
  if (nome === 'jogador' && B.D.P[id]) return 'Jogador ' + pname(id);
  if (nome === 'clube' && B.D.C[id]) return `Time ${cname(id)}, ${B.D.C[id][1]}`;
  return NOMES[nome] || (daqui.rota === hash && daqui.nome) || 'Outra tela';
}
PAGES.erro = q => {
  const de = '#/' + (q.get('de') || ''), tela = telaDe(de);
  $('#app').innerHTML = `<div class="pr">${topo('Avisar um erro', 'Placar, gol, cartão, nome ou foto: conte o que está errado e como é o certo.')}
    <form class="card sec pr__fo" id="fErro">
      <div><span class="muted small">Sobre a tela</span><br><b>${esc(tela)}</b></div>
      <label>O que está errado?<textarea name="texto" rows="5" required minlength="5" maxlength="600" placeholder="Ex.: o segundo gol foi do Fulano, não do Beltrano"></textarea></label>
      <label>Seu nome ou apelido (se quiser)<input name="quem" maxlength="40" autocomplete="nickname"></label>${ISCA}
      <button class="btn on">${ligada ? 'Enviar' : 'Mandar pelo WhatsApp'}</button><p class="pr__m" role="status"></p>
      <p class="muted small">${ligada ? 'O aviso vai para quem cuida do app.' : 'O WhatsApp abre com o texto pronto. Escolha o Thadeo na lista de contatos e envie.'} A correção entra depois de conferida com a súmula ou com a Diretoria.</p>
    </form></div>`;
  const f = $('#fErro'), dados = () => ({ texto: f.texto.value.trim(), quem: f.quem.value.trim() });
  // só espaços não vale: o minlength do navegador conta espaço
  f.texto.oninput = () => f.texto.setCustomValidity(f.texto.value.trim().length < 5 ? 'Conte o que está errado.' : '');
  if (ligada) return aoEnviar(f, () => pedir('', { acao: 'erro', tela, rota: de, ...dados() }), () => pronto('Aviso enviado', 'Obrigado! A correção entra depois de conferida.', de));
  f.onsubmit = ev => {
    ev.preventDefault(); const d = dados(), t = `*Erro no Bagaço em Números*\n${tela}\n\n${d.texto}${d.quem ? `\n\n${d.quem}` : ''}\n\n${location.origin + location.pathname + de}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
  };
};

// ---------- Inscrição 2027 ----------
const opcoes = l => '<option value="">Escolha</option>' + l.map(x => `<option>${x}</option>`).join('');
PAGES.inscricao = (q, partes) => {
  const ex = partes[1] === 'exemplo';
  if (!ex && !B.inscricaoAberta) {
    $('#app').innerHTML = `<div class="pr">${topo('Inscrição 2027', 'A inscrição pelo app ainda não abriu.')}<div class="card sec"><p>Para jogar em 2027, fale com a Diretoria de Esportes da sua categoria.</p><p><a class="btn on" href="#/avisos?a=diretoria-esportes">Ver os diretores</a></p></div></div>`; return;
  }
  const ano = +B.hoje().slice(0, 4);
  $('#app').innerHTML = `<div class="pr">${topo('Inscrição 2027', 'Quem se inscreve entra na lista de espera, por ordem de chegada.')}
    ${ex ? '<div class="card sec"><b>Exemplo.</b> Nada do que for escrito aqui é enviado ou guardado.</div>' : ''}
    <form class="card sec pr__fo" id="fInsc">
      <label>Nome completo<input name="nome" required maxlength="80" autocomplete="name"></label>
      <label>Apelido no Bagaço (se tiver)<input name="apelido" maxlength="40"></label>
      <label>Celular com DDD<input name="celular" type="tel" inputmode="tel" required maxlength="20" autocomplete="tel-national" placeholder="11 90000-0000"></label>
      <label>Ano de nascimento<input name="nascimento" type="number" inputmode="numeric" required min="${ano - 95}" max="${ano - 18}" placeholder="1975"></label>
      <label>Categoria<select name="categoria" required>${opcoes(['Sênior', 'Master', 'Super Master'])}</select></label>
      <p class="muted small">Sênior: 30 a 45 anos. Master: 46 a 60. Super Master: acima de 60.</p>
      <label>Posição<select name="posicao" required>${opcoes(['Goleiro', 'Defesa', 'Meio', 'Ataque'])}</select></label>
      <label>Você e o Bagaço<select name="vinculo" required>${opcoes(['Jogo ou joguei em 2026', 'Já fui do Bagaço e quero voltar', 'Nunca joguei no Bagaço'])}</select></label>
      <label>Quem indicou (se alguém indicou)<input name="indicado" maxlength="60"></label>
      <label>Observação (se quiser)<textarea name="obs" rows="2" maxlength="300"></textarea></label>${ISCA}
      <label class="pr__ok"><input type="checkbox" name="autorizo" required><span>Autorizo a Turma do Bagaço a usar estes dados para montar a lista de espera e falar comigo sobre o campeonato de 2027.</span></label>
      <button class="btn on">${ex ? 'Enviar (exemplo)' : 'Enviar inscrição'}</button><p class="pr__m" role="status"></p>
      <p class="muted small">Só a Diretoria e quem cuida do app veem os dados, e nada disso aparece no app. Para corrigir ou apagar, fale com a Diretoria de Esportes. Estar na lista não garante vaga: a entrada nos times é decidida pela Diretoria de Esportes com os coordenadores.</p>
    </form></div>`;
  const f = $('#fInsc');
  aoEnviar(f, async () => {
    const d = Object.fromEntries(new FormData(f)); delete d.site; d.autorizo = f.autorizo.checked;
    if (d.nome.trim().split(/\s+/).length < 2) return { ok: false, erro: 'escreva o nome completo' };
    if (!/^(55)?[1-9]\d{9,10}$/.test(d.celular.replace(/\D/g, ''))) return { ok: false, erro: 'confira o celular, com DDD' };
    return ex ? { ok: true } : pedir('', { acao: 'inscrever', ...d });
  }, () => pronto(ex ? 'Fim do exemplo' : 'Inscrição recebida', ex ? 'Nada foi enviado. Na inscrição de verdade, os dados entram na planilha da Diretoria com a data, a hora e a ordem de chegada.' : 'Seu nome está na lista de espera. A Diretoria de Esportes entra em contato.', '#/'));
};
})();
