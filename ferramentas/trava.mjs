// Compara o que o robô acabou de ler com a versão anterior e barra perda de dados: o site fora do ar ou com o
// formato mudado pode devolver páginas "boas" e vazias, que o conferir.mjs sozinho não estranha.
// Uso: node ferramentas/trava.mjs                (antes = último commit)
//      node ferramentas/trava.mjs --antes DIR    (antes = pasta app/ de outra cópia)
// Termina com código 1 se algo parecer errado. Mudança grande e verdadeira: rodar "Atualizar dados" à mão marcando "aceitar".
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { RAIZ, ler, jogo } from './base.mjs';

const i = process.argv.indexOf('--antes'), pasta = i > 0 ? process.argv[i + 1] : null;
const antigo = f => pasta ? fs.readFileSync(path.join(pasta, f), 'utf8') : execFileSync('git', ['show', `HEAD:app/${f}`], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 1 << 28 });
const abrir = fonte => { const c = vm.createContext({ window: {} }); for (const f of ['data.js', 'conteudo.js']) vm.runInContext(fonte(f), c, { filename: f }); return JSON.parse(JSON.stringify(c.window)); };
const A = abrir(antigo), N = abrir(ler), erros = [];
const barra = (l, max, texto) => { if (l.length > max) erros.push(`${l.length} ${texto}: ${l.slice(0, 5).join(', ')}${l.length > 5 ? '…' : ''}`); };

// ---- Jogos ----
const novos = Object.fromEntries(N.BAGACO.M.map(r => [r[0], jogo(r)]));
const feitos = A.BAGACO.M.map(jogo).filter(m => m.feito), pares = feitos.map(m => [m, novos[m.id]]).filter(([, n]) => n);
const autores = m => m.ev.filter(e => 'GPO'.includes(e[0]) && e[2]).length;
// o site pode corrigir a data de um jogo e trocar o endereço dele: mesmo placar e mesmos times por perto não é perda
const chegou = N.BAGACO.M.map(jogo).filter(n => n.feito && !A.BAGACO.M.some(r => r[0] === n.id));
const mudou = m => chegou.some(n => ['cat', 'casa', 'fora', 'gc', 'gf'].every(k => n[k] === m[k]) && Math.abs(new Date(n.data) - new Date(m.data)) <= 45 * 864e5);
barra(feitos.filter(m => !novos[m.id] && !mudou(m)).map(m => m.id), 0, 'jogos já realizados sumiram');
barra(pares.filter(([, n]) => !n.feito).map(([m]) => m.id), 0, 'jogos perderam o placar');
barra(pares.filter(([m, n]) => n.feito && (m.gc !== n.gc || m.gf !== n.gf)).map(([m]) => m.id), 5, 'placares antigos mudaram de uma vez');   // correção do site vem de um em um
barra(pares.filter(([m, n]) => (m.escC.length > 4 && !n.escC.length) || (m.escF.length > 4 && !n.escF.length)).map(([m]) => m.id), 1, 'jogos perderam a escalação');
barra(pares.filter(([m, n]) => m.gc === n.gc && m.gf === n.gf && autores(m) - autores(n) > 1).map(([m]) => m.id), 1, 'jogos perderam os autores dos gols');
if (N.BAGACO.updated < A.BAGACO.updated) erros.push(`a data dos dados voltou de ${A.BAGACO.updated} para ${N.BAGACO.updated}`);

// ---- Cadastros ----
for (const [k, nome] of [['P', 'atletas'], ['C', 'clubes'], ['F', 'fichas de atleta']]) {
  const a = Object.keys(A.BAGACO[k] || {}), some = a.filter(x => !(x in (N.BAGACO[k] || {})));
  barra(some, 5, `${nome} sumiram do cadastro`);
}

// ---- Notícias, páginas e documentos do site ----
const SA = A.BAGACO_SITE, SN = N.BAGACO_SITE;
for (const k of ['noticias', 'paginas', 'documentos']) if ((SN?.[k]?.length || 0) < SA[k].length / 2) erros.push(`${k} do site caíram de ${SA[k].length} para ${SN?.[k]?.length || 0}`);
barra(SA.paginas.filter(p => (p.html || '').length > 500).filter(p => (SN?.paginas?.find(x => x.id === p.id)?.html || '').length < p.html.length * .2).map(p => p.id), 0, 'páginas do site vieram quase vazias');

for (const t of erros) console.log('ERRO  ', t);
console.log(erros.length ? `\nBARRADO: ${erros.length} mudança(s) suspeita(s). Os dados novos não devem ir ao ar.` : `LIBERADO: ${N.BAGACO.M.length - A.BAGACO.M.length} jogo(s) a mais, nenhuma perda.`);
process.exitCode = erros.length ? 1 : 0;
