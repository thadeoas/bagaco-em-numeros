/**
 * Bagaço em Números – presença por link, avisos de erro e inscrição.
 * Guarda os times, o próximo jogo de cada um e quem confirmou. O jogador responde sem login.
 * Guarda também, em abas próprias, os avisos de erro mandados pelo app e as inscrições (só com INSCRICAO_ABERTA).
 * Avisos e inscrições só entram: nenhum pedido do app consegue ler essas duas abas.
 *
 * Como instalar (uma vez só):
 * 1. Crie uma planilha Google vazia (ex.: "Bagaço – Presença").
 * 2. Menu Extensões > Apps Script. Apague o que tiver, cole este arquivo inteiro e salve.
 * 3. Troque o CODIGO abaixo por um código seu, com 8 letras ou números ou mais, e salve de novo.
 *    Só quem tem esse código cria a lista de um time. Mande para os coordenadores em particular.
 * 4. Clique em Implantar > Nova implantação > tipo "App da Web".
 *    Executar como: Eu. Quem pode acessar: Qualquer pessoa. Clique em Implantar e autorize.
 *    Se for usar as notificações, crie antes outro arquivo de script e cole presenca/avisos.gs (o passo de ligar está no topo dele).
 * 5. Copie o endereço que termina em /exec. Ele vai na linha PLANILHA do arquivo app/presenca.js.
 *
 * O endereço é público de propósito: os celulares dos jogadores precisam dele. Ele não abre a planilha.
 * Quem tem o link de um time vê a lista e responde. Só quem tem a chave do coordenador muda jogo e elenco.
 */
const CODIGO = 'TROQUE-ESTE-CODIGO';
// As inscrições pedem dados pessoais (nome, celular, ano de nascimento). Só trocar para true depois do ok da Diretoria,
// e então Implantar > Gerenciar implantações > editar > Nova versão. A planilha não deve ser compartilhada por link.
const INSCRICAO_ABERTA = false;
const LIMITE_DIA = { erros: 100, inscricoes: 150 };   // contra abuso: o endereço é público
const ABAS = {
  times: ['time', 'chave', 'dados', 'quando'],
  respostas: ['time', 'jogo', 'data', 'jogador', 'nome', 'resposta', 'quem marcou', 'quando'],
  erros: ['quando', 'tela', 'endereço', 'o que está errado', 'quem avisou', 'situação'],
  inscricoes: ['ordem', 'quando', 'nome', 'apelido', 'celular', 'nascimento (ano)', 'categoria', 'posição', 'vínculo', 'indicado por', 'observação', 'autorizou o uso dos dados', 'situação'],
};
const TEXTO = { s: 'vai', n: 'não vai', t: 'não sabe' };

function aba_(nome) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.getRange(1, 1, sh.getMaxRows(), ABAS[nome].length).setNumberFormat('@');   // tudo como texto: a planilha não troca "2027-02-06" por data
    gravar_(sh, 1, ABAS[nome]); sh.setFrozenRows(1);
  }
  return sh;
}
function gravar_(sh, linha, valores) {
  if (linha > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  sh.getRange(linha, 1, 1, valores.length).setNumberFormat('@').setValues([valores]);
}
function resposta_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function agora_() { return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd HH:mm:ss'); }
function sorteio_(n) { return Utilities.getUuid().replace(/-/g, '').slice(0, n); }
// texto curto e sem começar com sinal de fórmula
function limpo_(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[\s=+\-@']+/, '').slice(0, max).trim(); }

function achar_(id) {
  if (!id) return null;
  const sh = aba_('times'), l = sh.getDataRange().getValues();
  for (let i = 1; i < l.length; i++) if (l[i][0] === id) return { sh, linha: i + 1, id, chave: l[i][1], d: JSON.parse(l[i][2]) };
  return null;
}
function salvar_(t) { gravar_(t.sh, t.linha, [t.id, t.chave, JSON.stringify(t.d), agora_()]); }
function estado_(t) {
  const r = {};
  if (t.d.jogo) for (const l of aba_('respostas').getDataRange().getValues().slice(1))
    if (l[0] === t.id && l[1] === t.d.jogo.id) r[l[3]] = Object.keys(TEXTO).find(k => TEXTO[k] === l[5]) || '';
  return { ok: true, time: { id: t.id, nome: t.d.nome, jogadores: t.d.jogadores, jogo: t.d.jogo, aberta: t.d.aberta }, respostas: r };
}
function elenco_(lista) {
  const ids = {}, saida = [];
  for (const j of (Array.isArray(lista) ? lista : []).slice(0, 40)) {
    const n = limpo_(j && j.n, 40); if (!n) continue;
    let i = /^[a-z0-9]{4,12}$/.test(j.i || '') && !ids[j.i] ? j.i : sorteio_(6);
    ids[i] = 1;
    const o = { i, n }; if (j.g) o.g = 1; if (/^[\p{L}\p{N}-]{1,80}$/u.test(j.p || '')) o.p = j.p;
    saida.push(o);
  }
  return saida;
}

function doGet(e) {
  if (e.parameter.notificacoes) return resposta_(chaveNotif_());   // presenca/avisos.gs
  const t = achar_(e.parameter.time);
  return resposta_(t ? estado_(t) : { ok: false, erro: 'time não encontrado' });
}

function doPost(e) {
  let c; try { c = JSON.parse(e.postData.contents); } catch (x) { return resposta_({ ok: false, erro: 'pedido inválido' }); }
  // a espera contra quem tenta adivinhar o código fica fora da fila: não segura a resposta dos jogadores
  if (c && c.acao === 'criar' && CODIGO !== 'TROQUE-ESTE-CODIGO' && String(c.codigo || '').trim() !== CODIGO) { Utilities.sleep(1500); return resposta_({ ok: false, erro: 'código errado' }); }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return resposta_({ ok: false, erro: 'muita gente respondendo agora, tente de novo' });
  try { return resposta_(agir_(c)); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}

// linha nova no fim da aba, até o limite do dia
function anotar_(nome, coluna, fazer) {
  const sh = aba_(nome), l = sh.getDataRange().getValues().slice(1), dia = agora_().slice(0, 10);
  if (l.filter(x => String(x[coluna]).slice(0, 10) === dia).length >= LIMITE_DIA[nome]) return { ok: false, erro: 'muitos envios hoje, tente amanhã' };
  gravar_(sh, sh.getLastRow() + 1, fazer(l));
  return { ok: true };
}
function erro_(c) {
  const texto = limpo_(c.texto, 600);
  if (texto.length < 5) return { ok: false, erro: 'conte o que está errado' };
  return anotar_('erros', 0, () => [agora_(), limpo_(c.tela, 120), limpo_(c.rota, 200), texto, limpo_(c.quem, 40), 'novo']);
}
const OPCOES = {
  categoria: ['Sênior', 'Master', 'Super Master'], posicao: ['Goleiro', 'Defesa', 'Meio', 'Ataque'],
  vinculo: ['Jogo ou joguei em 2026', 'Já fui do Bagaço e quero voltar', 'Nunca joguei no Bagaço'],
};
function inscrever_(c) {
  if (!INSCRICAO_ABERTA) return { ok: false, erro: 'as inscrições pelo app não estão abertas' };
  const nome = limpo_(c.nome, 80), cel = String(c.celular || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''), ano = Number(c.nascimento), hoje = Number(agora_().slice(0, 4));
  if (nome.split(' ').length < 2) return { ok: false, erro: 'escreva o nome completo' };
  if (!/^[1-9]\d{9,10}$/.test(cel)) return { ok: false, erro: 'confira o celular, com DDD' };
  if (!(ano >= hoje - 95 && ano <= hoje - 18)) return { ok: false, erro: 'confira o ano de nascimento' };
  for (const k in OPCOES) if (OPCOES[k].indexOf(c[k]) < 0) return { ok: false, erro: 'falta escolher uma opção' };
  if (c.autorizo !== true) return { ok: false, erro: 'falta autorizar o uso dos dados' };
  // mandou duas vezes: entra marcado, sem apagar a primeira (vale a ordem dela) e sem contar a quem envia que o número já existe
  return anotar_('inscricoes', 1, l => [String(l.length + 1), agora_(), nome, limpo_(c.apelido, 40), cel, String(ano), c.categoria, c.posicao, c.vinculo, limpo_(c.indicado, 60), limpo_(c.obs, 300), 'sim', l.some(x => x[4] === cel) ? 'repetida' : 'nova']);
}

function agir_(c) {
  if (c.acao === 'avisar' || c.acao === 'desavisar') return agirNotif_(c);   // presenca/avisos.gs
  if (c.acao === 'erro') return erro_(c);
  if (c.acao === 'inscrever') return inscrever_(c);
  if (c.acao === 'criar') {
    if (CODIGO === 'TROQUE-ESTE-CODIGO') return { ok: false, erro: 'falta trocar o CODIGO na planilha' };
    if (String(c.codigo || '').trim() !== CODIGO) return { ok: false, erro: 'código errado' };
    const nome = limpo_(c.nome, 40), jogadores = elenco_(c.jogadores);
    if (!nome) return { ok: false, erro: 'falta o nome do time' };
    const sh = aba_('times'), t = { sh, linha: sh.getLastRow() + 1, id: sorteio_(10), chave: sorteio_(24), d: { nome, jogadores, jogo: null, aberta: false } };
    salvar_(t);
    return Object.assign(estado_(t), { chave: t.chave });
  }
  const t = achar_(c.time); if (!t) return { ok: false, erro: 'time não encontrado' };
  const coord = !!c.chave && c.chave === t.chave;
  if (c.acao === 'responder') {
    const j = t.d.jogadores.find(x => x.i === c.jogador), g = t.d.jogo;
    if (!g || g.id !== c.jogo) return Object.assign(estado_(t), { ok: false, erro: 'o jogo mudou, confira a data e responda de novo' });
    if (!j) return Object.assign(estado_(t), { ok: false, erro: 'esse nome saiu da lista' });
    if (!t.d.aberta && !coord) return Object.assign(estado_(t), { ok: false, erro: 'a lista já foi fechada, fale com o coordenador' });
    if (c.r !== '' && !TEXTO[c.r]) return { ok: false, erro: 'resposta inválida' };
    const sh = aba_('respostas'), l = sh.getDataRange().getValues();
    let linha = l.findIndex((x, i) => i && x[0] === t.id && x[1] === g.id && x[3] === j.i) + 1;
    if (!linha) linha = sh.getLastRow() + 1;
    gravar_(sh, linha, [t.id, g.id, g.data, j.i, j.n, TEXTO[c.r] || '', coord ? 'coordenador' : 'pelo link', agora_()]);
    return estado_(t);
  }
  if (!coord) return { ok: false, erro: 'só o coordenador pode mudar isso' };
  if (c.acao === 'jogo') {
    const x = c.jogo || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(x.data || '')) return { ok: false, erro: 'falta a data do jogo' };
    // mesma data: só corrige os dados e mantém as respostas; data nova: lista nova
    const id = t.d.jogo && t.d.jogo.data === x.data ? t.d.jogo.id : x.data + '-' + sorteio_(4);
    t.d.jogo = { id, data: x.data, hora: /^\d{2}:\d{2}$/.test(x.hora || '') ? x.hora : '', adv: limpo_(x.adv, 40), local: limpo_(x.local, 60) };
    t.d.aberta = true;
  } else if (c.acao === 'abrir') t.d.aberta = !!c.aberta && !!t.d.jogo;
  else if (c.acao === 'elenco') {
    const nome = limpo_(c.nome, 40); if (nome) t.d.nome = nome;
    t.d.jogadores = elenco_(c.jogadores);
  } else return { ok: false, erro: 'pedido inválido' };
  salvar_(t);
  return estado_(t);
}
