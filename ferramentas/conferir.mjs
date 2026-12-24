// Confere os dados e os arquivos do app, sem abrir o navegador.
// Uso: node ferramentas/conferir.mjs          (termina com código 1 se houver ERRO)
// ERRO = precisa corrigir antes de publicar. AVISO = conhecido ou a conferir por uma pessoa.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { APP, RAIZ, ler, carregar, jogo, hojeBR } from './base.mjs';

const erros = [], avisos = [];
const erro = t => erros.push(t), aviso = t => avisos.push(t);
const lista = (l, n = 6) => l.slice(0, n).join(', ') + (l.length > n ? ` e mais ${l.length - n}` : '');

const bruto = carregar({ manual: false }), D = carregar();
const jogos = D.M.map(jogo), porId = Object.fromEntries(jogos.map(m => [m.id, m]));
const previstos = D.PREVISTOS || {};

// ---- Dados ----
// Páginas em que o próprio site oficial se contradiz (conferidas no site em 22/12/2026). Não corrigir por dedução.
const NO_SITE = { 'leicester-super-master-chelsea-super-master-2020-11-28': 'placar 0x1, mas a página lista um gol de cada lado',
  'liverpool-senior-leicester-senior-2021-05-15': 'placar 1x1, mas a página lista dois gols do Leicester' };
const vistos = new Set();
for (const m of jogos) {
  if (vistos.has(m.id)) erro(`jogo repetido: ${m.id}`); vistos.add(m.id);
  if (!/^\d{4}-\d\d-\d\d$/.test(m.data)) erro(`data inválida em ${m.id}: ${m.data}`);
  // o nome do campeonato manda: final em julho ainda é do 1º semestre
  if (m.sem !== `${m.data.slice(0, 4)}-${m.comp.match(/([12])º\s*Semestre/i)?.[1] || (+m.data.slice(5, 7) <= 6 ? 1 : 2)}º sem`) erro(`semestre não bate com a data em ${m.id}`);
  for (const c of [m.casa, m.fora]) if (!D.C[c]) erro(`clube sem cadastro em ${m.id}: ${c}`);
  if (m.casa === m.fora) erro(`time contra ele mesmo em ${m.id}`);
  if (m.feito && !(Number.isInteger(m.gc) && Number.isInteger(m.gf))) erro(`jogo realizado sem placar: ${m.id}`);
  if (m.feito && m.data > D.updated) erro(`jogo realizado depois da última atualização: ${m.id}`);
  const h = m.escC.map(x => x[0]), a = m.escF.map(x => x[0]);
  for (const [t, l] of [['mandante', h], ['visitante', a]]) if (new Set(l).size !== l.length) erro(`atleta repetido na escalação do ${t} em ${m.id}`);
  const dois = h.filter(p => a.includes(p)); if (dois.length) aviso(`atleta nos dois times em ${m.id}: ${lista(dois)}`);
  for (const p of [...h, ...a, ...m.ev.map(e => e[2]).filter(Boolean)]) if (!D.P[p]) erro(`atleta sem cadastro em ${m.id}: ${p}`);
  const g = { h: 0, a: 0 };
  for (const [k, l] of m.ev) { if (!['G', 'P', 'O', 'Y', 'Y2', 'R'].includes(k) || !'ha'.includes(l)) erro(`evento inválido em ${m.id}: ${k}/${l}`); if (['G', 'P', 'O'].includes(k)) g[l]++; }
  for (const [j, l, , n] of D.BG || []) if (j === m.id) g[l] += n;
  if (m.feito && (g.h > m.gc || g.a > m.gf)) NO_SITE[m.id] ? aviso(`divergência do próprio site em ${m.id}: ${NO_SITE[m.id]}`) : erro(`mais gols registrados que o placar em ${m.id}`);
  // regra dos dados: o lado do gol contra é o time BENEFICIADO, então o autor joga no outro time
  for (const [k, l, p] of m.ev) if (k === 'O' && p && (l === 'h' ? h : a).includes(p) && !(l === 'h' ? a : h).includes(p)) erro(`gol contra com o lado invertido em ${m.id}: ${p}`);
}
const semAutor = jogos.filter(m => m.feito && m.ev.filter(e => ['G', 'P', 'O'].includes(e[0]) && e[2]).length + (D.BG || []).filter(b => b[0] === m.id).reduce((s, b) => s + b[3], 0) < m.gc + m.gf).length;
aviso(`${semAutor} jogos com gol sem autor no site oficial (normal; não inventar autor)`);

const hoje = hojeBR();
const atrasados = jogos.filter(m => !m.feito && m.data < hoje);
if (atrasados.length) aviso(`jogos que já passaram e estão sem placar: ${lista(atrasados.map(m => m.id))}`);

// ---- Leituras das súmulas ----
const semLeitura = jogos.filter(m => m.feito && m.sumula && m.data >= '2024-02-01' && !D.SU?.[m.id]);   // antes disso o site não tem foto de súmula
if (semLeitura.length) aviso(`súmulas com foto e sem leitura em D.SU: ${semLeitura.length}` + semLeitura.map(m => `\n         ${m.id}  ${m.sumula}`).join(''));
for (const [id, su] of Object.entries(D.SU || {})) {
  const m = porId[id];
  if (!m) { erro(`leitura de súmula de jogo que não existe: ${id}`); continue; }
  if (su.length !== 5 || !Array.isArray(su[4])) { erro(`leitura de súmula fora do formato: ${id}`); continue; }
  if (su[2] && !D.P[su[2]]) erro(`destaque sem cadastro em ${id}: ${su[2]}`);
  else if (su[2] && m.escC.length + m.escF.length && !(su[1] === 'h' ? m.escC : m.escF).some(x => x[0] === su[2])) aviso(`destaque fora da escalação em ${id}: ${su[0]}`);
}
for (const id of Object.keys(D.ESC || {})) if (!porId[id]) aviso(`arbitragem escalada para jogo que não está nos dados: ${id}`);
if (Object.keys(previstos).length) aviso(`jogos previstos pelo app e ainda não publicados no site: ${lista(Object.keys(previstos))}`);

// ---- Privacidade: o repositório é público ----
for (const [p, f] of Object.entries(bruto.F || {})) if (f.n && !/^\d{4}-\d\d$/.test(f.n)) erro(`nascimento com dia em data.js (guardar só ano e mês): ${p}`);
const arquivos = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: RAIZ, encoding: 'utf8' }).split('\n').filter(f => /\.(js|mjs|py|html|json|md|yml|css)$/.test(f));
const SEGREDOS = [[/script\.google\.com\/macros\/s\/[\w-]{20,}/, 'endereço da planilha da Diretoria'], [/docs\.google\.com\/spreadsheets\/d\/[\w-]{20,}/, 'endereço de planilha'],
  [/\b(ghp|gho|github_pat)_\w{20,}/, 'chave do GitHub'], [/\bsk-ant-[\w-]{20,}/, 'chave da Anthropic'], [/\bAIza[\w-]{30,}/, 'chave do Google'], [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'chave privada']];
for (const f of arquivos) { const c = path.join(RAIZ, f); if (!fs.existsSync(c)) continue; const t = fs.readFileSync(c, 'utf8'); for (const [re, nome] of SEGREDOS) if (re.test(t)) erro(`${nome} dentro de ${f}`); }

// nota de atleta não pode voltar ao app público (decisão do Thadeo, 23/12/2026); a ferramenta da Diretoria fica fora do repositório
for (const f of arquivos.filter(f => f.startsWith('app/') && fs.existsSync(path.join(RAIZ, f)))) if (/NOTAS_COORD|saldoAjustado|notaAuto|notaNumeros|B\.impacto|BAGACO_PART/.test(fs.readFileSync(path.join(RAIZ, f), 'utf8'))) erro(`nota de atleta dentro de ${f}: não publicar`);

// a versão da Diretoria só pode estar aqui cifrada (ferramentas/cofre.mjs), em qualquer pasta, e a senha nunca
const cofre = fs.readFileSync(path.join(APP, 'diretoria.bin'));
if (cofre.subarray(0, 4).toString() !== 'BGC1' || cofre.length < 1000 || /BAGACO|function|const /.test(cofre.toString('latin1'))) erro('app/diretoria.bin não está cifrado: não publicar');
for (const f of arquivos) { const c = path.join(RAIZ, f); if (fs.existsSync(c) && !f.startsWith('ferramentas/') && !f.startsWith('app/') && /function saldoAjustado|NOTAS_COORD\s*=|BAGACO_PART\s*=/.test(fs.readFileSync(c, 'utf8'))) erro(`código com nota de atleta em ${f}: não publicar`); }
for (const f of execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: RAIZ, encoding: 'utf8' }).split('\n')) if (/senha-da-diretoria/i.test(f)) erro(`arquivo da senha dentro do repositório: ${f}`);

// ---- Arquivos do app ----
const html = ler('index.html'), sw = ler('sw.js');
const usados = [...html.matchAll(/<script src="([^"]+)"|<link rel="stylesheet" href="([^"]+)"/g)].map(x => x[1] || x[2]).filter(u => !/^https?:/.test(u)).map(u => u.split('?')[0]);
const guardados = [...sw.match(/const FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(x => x[1].replace(/^\.\//, ''));
const rep = guardados.filter((f, i) => guardados.indexOf(f) !== i);
if (rep.length) erro(`arquivo repetido no sw.js: ${lista(rep)} (o app deixa de abrir sem internet)`);
for (const f of usados) { if (!fs.existsSync(path.join(APP, f))) erro(`index.html usa um arquivo que não existe: ${f}`); if (!guardados.includes(f)) erro(`${f} está no index.html e falta no sw.js`); }
for (const f of guardados) if (f && !fs.existsSync(path.join(APP, f))) erro(`sw.js guarda um arquivo que não existe: ${f}`);
JSON.parse(ler('manifest.json'));

console.log(`Dados até ${D.updated}: ${bruto.M.length} jogos, ${Object.keys(D.P).length} atletas, ${Object.keys(D.C).length} clubes, ${Object.keys(D.SU || {}).length} súmulas lidas.`);
for (const t of avisos) console.log('AVISO ', t);
for (const t of erros) console.log('ERRO  ', t);
console.log(erros.length ? `\nREPROVADO: ${erros.length} erro(s).` : '\nAPROVADO: nenhum erro.');
process.exitCode = erros.length ? 1 : 0;
