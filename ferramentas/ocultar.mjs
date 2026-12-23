// Tira do app os atletas que pediram para sair. Mexe só na cópia que vai ao ar, nunca no repositório.
// Uso (no publicar.yml): OCULTAR_ATLETAS="id1, id2" node ferramentas/ocultar.mjs PASTA_DO_APP
// Lista vazia: não faz nada. Id que não existe ou nome que sobrou: termina com erro e a publicação para.
// Os registros do GitHub Actions são públicos: aqui só se escrevem quantidades e nomes de arquivos, nunca nome nem id de atleta.
//
// Como fica nos dados: o atleta sai do cadastro, das escalações (M[11], M[12]) e da autoria dos eventos, e por isso some
// sozinho de toda lista, busca e recorde. Para a página do jogo, a escalação completa vai em M[19] e o evento leva
// "reservado-N" na 5ª posição. Placar, gols e cartões do time não mudam.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { APP } from './base.mjs';

const NOME = 'Atleta reservado';
class Falha extends Error {}
const falhar = t => { throw new Falha(t); };
const TEXTO = /\.(js|mjs|json|html?|css|md|txt|svg|xml|webmanifest)$/i;

// ---------- Procura de nomes, com ou sem acento, maiúscula, hífen ou travessão ----------
const LETRAS = { a: 'aáàâãä', c: 'cç', e: 'eéèêë', i: 'iíìîï', n: 'nñ', o: 'oóòôõö', u: 'uúùûü' };
const sem = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const palavras = s => sem(s).match(/[a-z0-9]+/g) || [];
const SEP = '[\\s\\-–—_(]{1,3}';
const padrao = ps => ps.map(p => [...p].map(c => LETRAS[c] ? `[${LETRAS[c]}]` : c).join('')).join(SEP);
const reDe = formas => formas.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${formas.map(padrao).join('|')})(?![\\p{L}\\p{N}])`, 'giu') : null;
const contem = (a, b) => a.length > b.length && a.some((_, i) => b.every((p, k) => a[i + k] === p));

// formas com duas palavras ou mais, seguras em qualquer texto: nome inteiro, parte do nome, o id por extenso, apelido + sobrenome
function formasLongas(id, nome) {
  const partes = nome.split(/\s+[-–—]\s+/).map(palavras), fim = partes.length > 1 && partes.at(-1).length > 1 ? [partes[0][0], partes.at(-1).at(-1)] : [];
  const l = [palavras(nome), ...partes, palavras(id), fim].filter(f => f.length > 1 && f.join('').length > 5);
  return [...new Map(l.map(f => [f.join(' '), f])).values()];
}

function ocultar(pasta, pedido) {
  // aceita também o endereço da página do atleta colado inteiro
  const ids = [...new Set(pedido.split(/[\s,;]+/).filter(Boolean).map(x => { const f = x.split('/').pop().split('?')[0]; try { return decodeURIComponent(f); } catch { return f; } }))];
  if (!ids.length) { console.log('Nenhum atleta para ocultar: o app segue como está.'); return; }
  const arq = f => path.join(pasta, f), existe = f => fs.existsSync(arq(f)), ler = f => fs.readFileSync(arq(f), 'utf8');
  if (!existe('data.js')) falhar('a pasta informada não é a do app (falta o data.js)');

  // os dados já com as correções do manual.js: assim os comentários e o código dele, que citam nomes, não vão ao ar
  const ctx = vm.createContext({ window: {}, console: { log() {}, warn() {}, error() {} } });
  const DADOS = ['data.js', 'manual.js', 'posicoes.js', 'rostos.js', 'conteudo.js'].filter(existe);
  for (const f of DADOS) vm.runInContext(ler(f), ctx);
  const W = JSON.parse(JSON.stringify(ctx.window)), D = W.BAGACO;
  const ruins = ids.map((id, i) => Object.hasOwn(D.P, id) ? 0 : i + 1).filter(Boolean);
  if (ruins.length) falhar(`${ruins.length} de ${ids.length} ids de OCULTAR_ATLETAS não existem no app (posição na lista: ${ruins.join(', ')}). Confira o fim do endereço da página do atleta`);
  // a mesma pessoa com dois cadastros (linha e goleiro) sai inteira
  const pedidos = ids.length;
  for (const id of ids) { const o = D.MESMA?.[id]; if (o && Object.hasOwn(D.P, o) && !ids.includes(o)) ids.push(o); }
  const novo = new Map(ids.map((id, i) => [id, `reservado-${i + 1}`])), nomeDe = Object.fromEntries(ids.map(id => [id, D.P[id]]));

  // ---- Textos ----
  const outros = Object.entries(D.P).filter(([id]) => !novo.has(id)).flatMap(([id, n]) => [palavras(n), palavras(id)]);
  const iguais = new Set(outros.map(o => o.join(' ')));   // outro atleta com o mesmo nome: não dá para saber de quem é o texto
  const longas = ids.flatMap(id => formasLongas(id, nomeDe[id])).filter(f => !iguais.has(f.join(' ')));
  // nome maior de outro atleta que contém o nome de quem sai ("Alex Junior Silva" × "Alex Junior") fica como está
  const maiores = outros.filter(o => longas.some(f => contem(o, f)));
  const porTam = l => l.sort((a, b) => b.join(' ').length - a.join(' ').length);
  const reLongas = reDe(porTam([...maiores, ...longas])), reMaiores = reDe(porTam(maiores.slice()));
  const ehMaior = x => { if (!reMaiores) return false; reMaiores.lastIndex = 0; const m = reMaiores.exec(x); return !!m && m[0].length === x.length; };
  const acha = t => reLongas ? [...t.matchAll(reLongas)].some(m => !ehMaior(m[0])) : false;
  const RESTO = new RegExp(`${NOME}\\s+(?:dos|das|de|da|do)\\s+\\p{Lu}\\p{Ll}+`, 'gu');   // "Fulano de Tal dos Santos"
  const trocar = t => reLongas ? t.replace(reLongas, x => ehMaior(x) ? x : NOME).replace(RESTO, NOME) : t;
  const trocarHTML = h => trocar(h.replace(/<(?:img|iframe)\b[^>]*>/gi, x => acha(decodificar(x)) ? '' : x).replace(/\s(?:href|title|alt)="[^"]*"/gi, x => acha(decodificar(x)) ? '' : x));
  const decodificar = x => { try { return decodeURIComponent(x); } catch { return x; } };

  // apelido que só ele usa (nem outro atleta, nem árbitro, nem clube): nos comentários vale em qualquer jogo, porque
  // quem entrou de bolsa costuma ser citado ali sem estar na escalação
  const apelido = id => palavras(nomeDe[id].split(/\s+[-–—]\s+/)[0]);
  const deOutros = new Set([...outros.flat(), ...Object.values(D.C).flatMap(c => palavras(c[0])), ...[...Object.values(D.SU || {}).map(s => [s[3], ...(s[4] || [])]), ...Object.values(D.ESC || {})].flat().flatMap(palavras)]);
  const unicos = ids.map(apelido).filter(a => a.join('').length > 3 && !a.some(x => deOutros.has(x)));

  // ---- Jogos ----
  const BG = D.BG || [], SU = D.SU || {};
  let jogos = 0;
  for (const m of D.M) {
    if (m.length > 19) falhar('os jogos ganharam um campo novo no data.js: rever a posição da escalação completa');
    const doJogo = new Set(), usa = p => { if (novo.has(p)) doJogo.add(p); return novo.has(p); };
    const esc = [m[11] || [], m[12] || []], tem = esc.map(l => l.filter(x => usa(x[0])).length);
    if (tem[0] + tem[1]) m[19] = esc.map(l => l.map(x => novo.has(x[0]) ? [novo.get(x[0]), '', x[2], x[3]] : x.slice()));
    [11, 12].forEach((k, i) => {
      if (!tem[i]) return;
      const fica = esc[i].filter(x => !novo.has(x[0])), gol = fica.filter(x => x[2] === 'g');
      // dois goleiros no jogo e um saiu: o outro não pode levar todos os gols sofridos como se tivesse jogado sozinho
      if (gol.length === 1 && gol[0][4] == null && esc[i].some(x => novo.has(x[0]) && x[2] === 'g')) gol[0][2] = '';
      m[k] = fica;
    });
    m[13] = (m[13] || []).map(e => usa(e[2]) ? [e[0], e[1], null, e[3] ?? null, novo.get(e[2])] : e);
    for (const [j, l, p, n] of BG) if (j === m[0] && usa(p)) for (let i = 0; i < n; i++) m[13].push(['G', l, null, 'bolsa', novo.get(p)]);
    if (m[15]) m[15] = m[15].map(c => usa(c) || (c && acha(String(c))) ? null : c);
    const su = SU[m[0]];
    if (su && usa(su[2])) SU[m[0]] = [null, null, null, su[3], su[4]];
    // comentários: nos jogos dele, troca também o apelido sozinho, menos se outro atleta do jogo usa a mesma palavra
    const gente = new Set([...m[11], ...m[12]].map(x => x[0]).concat(m[13].map(e => e[2]), m[15] || []).filter(Boolean));
    const usadas = new Set([...gente].flatMap(p => palavras(D.P[p] || p)));
    const curtas = [...doJogo].flatMap(p => [apelido(p), apelido(p).slice(0, 1)]).filter(f => f.length && f.join('').length > 1 && !f.some(x => usadas.has(x))).concat(unicos);
    const re = reDe(porTam(curtas)), solto = t => trocar(re ? t.replace(re, x => ehMaior(x) ? x : NOME) : t);
    // "Fulano disse:" é quem escreveu, não o atleta: fica, a não ser que seja o nome inteiro
    for (const c of m[16] || []) { const [, autor, resto] = c.t.match(/^((?:.{0,60}?\sdisse:)?)([\s\S]*)$/); c.a = trocar(c.a); c.t = trocar(trocar(autor) + solto(resto)); }
    for (const b of BG) if (b[0] === m[0] && !novo.has(b[2]) && typeof b[4] === 'string') b[4] = solto(b[4]);
    if (su?.[0] && !su[2] && curtas.some(f => f.join(' ') === palavras(su[0].replace(/\(.*?\)/g, '')).join(' '))) SU[m[0]] = [null, null, null, su[3], su[4]];
    if (doJogo.size) jogos++;
  }
  // destaque escrito com o nome dele e sem atleta ligado, em qualquer jogo
  const inteiros = new Set(ids.map(id => palavras(nomeDe[id]).join(' ')).filter(n => !iguais.has(n)));
  for (const [j, su] of Object.entries(SU)) if (su[0] && !su[2] && inteiros.has(palavras(su[0].replace(/\(.*?\)/g, '')).join(' '))) SU[j] = [null, null, null, su[3], su[4]];
  if (D.BG) D.BG = BG.filter(b => !novo.has(b[2]));

  // ---- Cadastro, nascimento, foto e posição ----
  const fotos = new Set(), usos = {};
  for (const x of Object.values(D.F || {})) if (x.f) usos[x.f] = (usos[x.f] || 0) + 1;
  const pessoais = new Set(ids.map(id => D.F?.[id]?.f).filter(f => f && usos[f] <= 2));   // usada por mais de 2 é imagem padrão do site (mesma regra do site.js)
  for (const id of ids) {
    const f = D.F?.[id]?.f, r = W.BAGACO_ROSTO?.[id];
    if (f && !/^https?:/.test(f)) fotos.add(f);
    if (r) fotos.add('rostos/' + r);
    for (const o of [D.P, D.F, W.BAGACO_ROSTO, W.BAGACO_POSDET]) if (o) delete o[id];
  }
  // outro cadastro com a mesma foto, ou com o nome dele no endereço da foto: o endereço sai (o recorte em rostos/ não tem nome e só sai se for a mesma foto)
  for (const [id, x] of Object.entries(D.F || {})) if (x.f && (acha(decodificar(x.f)) || pessoais.has(x.f))) { if (pessoais.has(x.f) && W.BAGACO_ROSTO) delete W.BAGACO_ROSTO[id]; delete x.f; }
  for (const [a, b] of Object.entries(D.MESMA || {})) if (novo.has(a) || novo.has(b)) delete D.MESMA[a];
  const emUso = new Set([...Object.values(D.F || {}).map(x => x.f), ...Object.values(W.BAGACO_ROSTO || {}).map(r => 'rostos/' + r)]);
  const apagar = [...fotos].filter(f => !emUso.has(f) && existe(f));
  for (const f of apagar) fs.rmSync(arq(f));

  // o que mais houver nos dados com o id (campo novo) ou com o nome por extenso; clubes e endereços de jogo ficam de fora
  const limpar = v => typeof v === 'string' ? (novo.get(v) || trocar(v)) : Array.isArray(v) ? v.map(limpar)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [novo.get(k) || k, limpar(x)])) : v;
  for (const k of Object.keys(D)) if (!['P', 'C', 'M', 'F'].includes(k)) D[k] = limpar(D[k]);
  for (const k of Object.keys(W)) if (!['BAGACO', 'BAGACO_SITE', 'BAGACO_ROSTO', 'BAGACO_POSDET'].includes(k)) W[k] = limpar(W[k]);

  // ---- Conteúdo do site: a notícia sobre ele sai; nas outras, some o nome e a foto com o nome no arquivo ----
  const S = W.BAGACO_SITE; let noticias = 0;
  if (S) {
    const antes = S.noticias.length;
    S.noticias = S.noticias.filter(n => !acha([n.id, n.titulo, decodificar(n.link || '')].join(' | '))); noticias = antes - S.noticias.length;
    for (const n of S.noticias) { n.html = trocarHTML(n.html || ''); n.resumo = trocar(n.resumo || ''); if (n.img && acha(decodificar(n.img))) n.img = null; }
    for (const p of S.paginas) p.html = trocarHTML(p.html || '');
    S.documentos = S.documentos.filter(d => !acha(decodificar(d.nome + ' | ' + d.url)));
  }

  // ---- Gravar ----
  const js = (nome, v) => `window.${nome}=${JSON.stringify(v)};`;
  const GRAVAR = { 'data.js': 'BAGACO', 'posicoes.js': 'BAGACO_POSDET', 'rostos.js': 'BAGACO_ROSTO', 'conteudo.js': 'BAGACO_SITE' };
  for (const [f, v] of Object.entries(GRAVAR)) if (existe(f)) fs.writeFileSync(arq(f), js(v, W[v]) + '\n');
  const extras = Object.keys(W).filter(k => !Object.values(GRAVAR).includes(k));
  if (existe('manual.js')) fs.writeFileSync(arq('manual.js'), '/* As correções já estão aplicadas no data.js desta publicação. */\n' + extras.map(k => js(k, W[k]) + '\n').join(''));
  // nome novo para o cache do celular: a cópia antiga, com o nome e a foto, é apagada no próximo acesso
  if (existe('sw.js')) fs.writeFileSync(arq('sw.js'), ler('sw.js').replace(/(const CACHE = '[^']+)'/, `$1-r${ids.length}'`));

  // ---- Código do app (listas escritas à mão): id inteiro entre aspas e nome por extenso ----
  const clubes = new Set(Object.values(D.C).map(c => palavras(c[0].split(/ [-–] /)[0]).join('-')));   // "roma" no código é o clube
  const literal = id => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const reId = ids.map(id => [id, new RegExp(`(['"\`])${literal(id)}\\1`, 'g'), new RegExp(`([{,]\\s*)${literal(id)}(\\s*:)`, 'g')]);
  const arquivos = fs.readdirSync(pasta, { recursive: true }).map(String).filter(f => fs.statSync(arq(f)).isFile());
  const codigo = arquivos.filter(f => TEXTO.test(f) && !DADOS.includes(f));
  for (const f of codigo) {
    const t = ler(f); let n = trocar(t);
    if (!f.endsWith('.css')) for (const [id, re, chave] of reId) if (!clubes.has(id)) n = n.replace(re, `$1${novo.get(id)}$1`).replace(chave, `$1'${novo.get(id)}'$2`);
    if (f === 'historia.js') n = n.replaceAll(new RegExp(`: '${NOME}[^']*'`, 'g'), ": ''");   // homenageado do semestre: vazio não aparece na tela
    if (n !== t) fs.writeFileSync(arq(f), n);
  }

  // ---- Conferência: nada pode sobrar ----
  const sobrou = new Set();
  for (const f of arquivos.filter(existe)) {
    if (acha(decodificar(f))) sobrou.add(f.replace(/[^/\\]+$/, '(arquivo com o nome)'));
    if (!TEXTO.test(f)) continue;
    const t = ler(f), dado = DADOS.includes(f);
    if (acha(t) || acha(decodificar(t.replace(/%(?![0-9a-f]{2})/gi, '')))) sobrou.add(f);
    for (const [id, re, chave] of reId) {
      re.lastIndex = chave.lastIndex = 0;
      if (!dado && clubes.has(id)) continue;
      if (re.test(t) || (!f.endsWith('.css') && chave.test(t)) || new RegExp(`jogador(?:es)?/${literal(id)}(?![\\w-])`).test(t)) sobrou.add(f);
    }
    for (const id of ids) if (dado && !iguais.has(palavras(nomeDe[id]).join(' ')) && t.includes(JSON.stringify(nomeDe[id]))) { if (!deOutro(D, nomeDe[id], f)) sobrou.add(f); }
  }
  if (sobrou.size) falhar(`ainda há nome ou id de atleta oculto em: ${[...sobrou].join(', ')}`);

  const reAp = reDe(ids.map(apelido).filter(a => a.length)), restam = D.M.flatMap(m => m[16] || []).filter(c => { reAp.lastIndex = 0; return reAp.test(c.t.replace(/^.{0,60}?\sdisse:/, '')); }).length;
  console.log(`${pedidos} ${pedidos === 1 ? 'atleta pedido' : 'atletas pedidos'}, ${ids.length} ${ids.length === 1 ? 'cadastro oculto' : 'cadastros ocultos'}, ${jogos} jogos, ${apagar.length} fotos apagadas, ${noticias} notícias retiradas. Conferência: não sobrou id nem nome completo.`);
  if (restam) console.log(`${restam} comentários de jogos ainda têm um apelido igual, que pode ser de outra pessoa. Vale abrir o app e conferir.`);
}
// nome de uma palavra só pode ser também o de um árbitro ou o apelido de outro destaque, escrito igual nas súmulas e nas escalas
const deOutro = (D, nome, f) => {
  if (f !== 'data.js') return false;
  const s = JSON.stringify(nome), conta = v => JSON.stringify(v ?? null).split(s).length - 1;
  const arb = Object.values(D.SU || {}).map(x => [x[2] ? x[0] : null, x[3], x[4]]);
  return conta(D) === conta(arb) + conta(D.ESC) + conta(D.ARB_MESMO);
};

try {
  const pasta = process.argv[2] && path.resolve(process.argv[2]);
  if (!pasta) falhar('falta a pasta do app: node ferramentas/ocultar.mjs PASTA_DO_APP');
  if (pasta === APP && !process.env.GITHUB_ACTIONS && (process.env.OCULTAR_ATLETAS || '').trim()) falhar('esta é a pasta do repositório. Use uma cópia, para o nome nunca entrar num commit');
  ocultar(pasta, process.env.OCULTAR_ATLETAS || '');
} catch (e) {
  // mensagem de erro inesperado pode trazer pedaço dos dados: só o tipo e a linha
  console.error('ERRO  ' + (e instanceof Falha ? e.message : `falha inesperada (${e.name}${(e.stack?.match(/ocultar\.mjs:\d+/) || []).map(x => ', ' + x).join('')})`) + '. Nada foi publicado.');
  process.exit(1);
}
