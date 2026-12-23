// Testa o ferramentas/ocultar.mjs numa cópia temporária do app, com atletas de verdade. Nada fica oculto no repositório.
// Uso: node ferramentas/testar-ocultar.mjs [id id id]   (sem ids: o artilheiro, um goleiro e um com nome parecido com o de outro)
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync, spawnSync } from 'node:child_process';
import { APP, RAIZ, carregar } from './base.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch {
  try { pw = require(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright')); }
  catch { console.error('Falta o Playwright: npm i -g playwright && npx playwright install chromium'); process.exit(2); }
}
const erros = [], erro = t => { if (!erros.includes(t)) erros.push(t); };
const D = carregar();
const ids = process.argv.length > 2 ? process.argv.slice(2) : ['edu-eduardo-siqueira', 'robson-goleiro', 'junior-ivaldo'];
for (const id of ids) if (!D.P[id]) { console.error(`atleta de teste não existe mais: ${id}`); process.exit(2); }
const fora = new Set(ids); for (const id of ids) if (D.MESMA?.[id]) fora.add(D.MESMA[id]);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ocultar-'));
const copiar = nome => { const d = path.join(TMP, nome); fs.cpSync(APP, d, { recursive: true }); return d; };
const rodar = (pasta, lista) => spawnSync('node', [path.join(RAIZ, 'ferramentas/ocultar.mjs'), pasta], { encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', OCULTAR_ATLETAS: lista } });
const foto = d => fs.readdirSync(d, { recursive: true }).map(String).sort().filter(f => fs.statSync(path.join(d, f)).isFile()).map(f => f + ':' + fs.readFileSync(path.join(d, f)).toString('base64')).join('\n');
const browser = await pw.chromium.launch(); let srv;
try {
  // ---- 1. Fora do navegador ----
  const a = copiar('antes'), intacto = foto(a);
  if (rodar(a, '').status !== 0 || rodar(a, ' , \n').status !== 0 || foto(a) !== intacto) erro('lista vazia não deixou o app como estava');
  const r404 = rodar(a, ids[0] + ',id-que-nao-existe');
  if (r404.status === 0 || foto(a) !== intacto) erro('id que não existe não parou a publicação');
  const noRepo = rodar(APP, ids[0]); if (noRepo.status === 0) erro('aceitou mexer na pasta do repositório');
  const d = copiar('depois'), ok = rodar(d, ids.join(', '));
  if (ok.status !== 0) erro('ocultar.mjs falhou: ' + ok.stderr.trim());
  const registro = [r404, noRepo, ok].map(r => r.stdout + r.stderr).join('\n').toLowerCase();
  for (const id of fora) if (registro.includes(id) || registro.includes(D.P[id].toLowerCase())) erro('o registro mostrou o nome ou o id');
  for (const id of fora) if (fs.existsSync(path.join(d, 'rostos', String(JSON.parse(fs.readFileSync(path.join(APP, 'rostos.js'), 'utf8').replace(/^[^{]*|;\s*$/g, ''))[id])))) erro('a foto continua na pasta');

  // ---- 2. No navegador, antes e depois ----
  const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
  srv = http.createServer((q, r) => {
    const f = path.join(TMP, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!f.startsWith(TMP + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(pronto => srv.listen(0, '127.0.0.1', pronto));
  const base = `http://localhost:${srv.address().port}/`;
  const abrir = async (pasta, tela) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: tela });
    await ctx.route(u => new URL(u).hostname !== 'localhost', r => r.abort());
    const p = await ctx.newPage(); p.rota = '#/';
    p.on('pageerror', e => erro(`erro de JavaScript em ${p.rota} (${pasta}): ${e.message}`));
    p.on('response', r => { if (r.status() >= 400) erro(`arquivo não encontrado: ${r.url().replace(base, '')}`); });
    await p.goto(base + pasta + '/'); await p.waitForFunction(() => window.BG && document.querySelector('#app')?.children.length);
    return p;
  };
  const ver = async (p, rota) => { p.rota = rota; return p.evaluate(async h => {
    if (location.hash !== h) { const t = new Promise(ok => addEventListener('hashchange', ok, { once: true })); location.hash = h; await t; }
    await new Promise(ok => setTimeout(ok));
    const app = document.querySelector('#app'); return { t: app.innerText, h: decodeURIComponent(app.innerHTML.replace(/%(?![0-9a-f]{2})/gi, '')), larg: document.documentElement.scrollWidth - innerWidth };
  }, rota); };
  const antes = await abrir('antes', { width: 390, height: 844 }), depois = await abrir('depois', { width: 390, height: 844 }), pc = await abrir('depois', { width: 1366, height: 768 });

  // nomes procurados: o cadastro inteiro e o complemento depois do hífen, sem ligar para acento
  const sem = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const nomes = [...fora].flatMap(id => [D.P[id], D.P[id].split(' - ')[1] || '']).map(sem).filter(n => /\S\s+\S/.test(n));
  const larga = [];
  const limpa = (r, rota) => {
    if (r.t.trim().length < 15) erro(`página vazia: ${rota}`);
    const ruim = r.t.match(/\bundefined\b|\bNaN\b|\[object Object\]|reservado-\d/); if (ruim) erro(`texto quebrado em ${rota}: ${ruim[0]}`);
    if (r.larg > 1) larga.push([rota, r.larg]);
    for (const id of fora) if (new RegExp(`jogador/${id}(?![\\w-])|[?&]\\w=${id}(?![\\w-])`).test(r.h)) erro(`link do atleta oculto em ${rota}`);
    for (const n of nomes) if (sem(r.h).includes(n)) erro(`nome do atleta oculto em ${rota}`);
  };
  const sems = [...new Set(D.M.map(m => m[3]))], cats = ['Sênior', 'Master', 'Super Master'], enc = encodeURIComponent;
  // aqui ele não pode aparecer nem como "Atleta reservado"
  const LISTAS = ['#/', '#/historico', '#/jogadores', '#/goleiros?min=1', '#/recordes', '#/campeoes', '#/comparar', '#/cartoes', '#/historia', '#/historia?v=campeoes', '#/historia?v=rivalidades', '#/historia?v=recordes', '#/sumulas', '#/sumulas?aba=arb', '#/eu', '#/presenca', '#/presenca/exemplo',
    ...sems.flatMap(s => cats.flatMap(c => [`#/premios?t=${enc(s)}&cat=${enc(c)}`, `#/jogadores?t=${enc(s)}&cat=${enc(c)}`])), ...Object.keys(D.C).map(c => '#/clube/' + enc(c))];
  const OUTRAS = ['#/jogos', '#/tabelas', '#/mais', '#/noticias', '#/avisos', '#/resumo', '#/simulador', '#/conferir', '#/documentos', '#/regras', '#/diretoria', ...['quem-faz-parte', 'nossa-historia', 'destaques', 'galeria-de-fotos'].map(p => '#/pagina/' + p)];
  for (const r of LISTAS) { const x = await ver(depois, r); limpa(x, r); if (/atleta reservado/i.test(x.t)) erro(`"Atleta reservado" numa lista: ${r}`); }
  for (const r of OUTRAS) limpa(await ver(depois, r), r);
  for (const r of [...LISTAS.slice(0, 17), ...OUTRAS]) limpa(await ver(pc, r), r + ' (computador)');

  // jogos deles: placar e quantidade de gols, cartões e escalados iguais aos de antes
  const dele = m => [...m[11] || [], ...m[12] || []].some(x => fora.has(x[0])) || (m[13] || []).some(e => fora.has(e[2])) || (D.BG || []).some(b => b[0] === m[0] && fora.has(b[2]));
  const jogos = D.M.filter(dele).map(m => m[0]);
  for (const j of jogos) {
    const rota = '#/jogo/' + enc(j), x = await ver(antes, rota), y = await ver(depois, rota); limpa(y, rota);
    const conta = z => ['class="evt"', '<tr>', 'class="big"', 'sem autor', 'class="note"'].map(k => z.h.split(k).length).join();
    if (conta(x) !== conta(y)) erro(`gols, cartões ou escalação mudaram em ${rota}`);
    if (!/Atleta reservado/.test(y.t)) erro(`"Atleta reservado" não aparece em ${rota}`);
  }

  // página própria, Meu perfil, comparar, retrospectiva, busca e link antigo guardado
  for (const id of [...fora, 'reservado-1']) for (const r of ['#/jogador/', '#/retrospectiva/', '#/comparar?a=', '#/historia?v=rivalidades&j=']) {
    const x = await ver(depois, r + id); if (sem(x.t).includes(sem(D.P[id] || 'atleta reservado'))) erro(`nome em ${r}`);
    if (r === '#/jogador/' && !/não encontrado/i.test(x.t)) erro('a página própria ainda abre');
  }
  for (const id of fora) { await depois.fill('#q', D.P[id]); if (await depois.locator(`#qres a[href="#/jogador/${encodeURIComponent(id)}"]`).count() || (await depois.locator('#qres a').allInnerTexts()).some(t => t.startsWith(D.P[id] + ' ') && !/ - /.test(t) && !Object.entries(D.P).some(([o, n]) => !fora.has(o) && t.startsWith(n)))) erro('a busca ainda acha o atleta'); }
  await depois.fill('#q', 'reservado'); if (await depois.locator('#qres a').count()) erro('a busca acha "reservado"');
  await depois.fill('#q', '');
  await depois.evaluate(id => localStorage.setItem('bagaco-eu', id), ids[0]); await depois.reload(); await depois.waitForFunction(() => window.BG);
  limpa(await ver(depois, '#/'), '#/ com o perfil dele guardado'); limpa(await ver(depois, '#/eu'), '#/eu com o perfil dele guardado');

  // números dos outros atletas, dos goleiros e das tabelas: iguais aos de antes
  const nums = p => p.evaluate(() => Object.fromEntries(BG.allPlayers().map(p => { const { j, v, e, d, g, gc, y, r } = BG.aggregate(p); return [p, [j, v, e, d, g, gc, y, r, (BG.titles[p] || []).length].join()]; })));
  const nA = await nums(antes), nD = await nums(depois); let iguais = 0;
  for (const id of Object.keys(nA)) if (!fora.has(id)) { if (nA[id] === nD[id]) iguais++; else erro(`números de outro atleta mudaram: ${id}`); }
  if (Object.keys(nD).length !== iguais) erro('sobrou atleta oculto nas contas');
  const linhas = async p => { await ver(p, '#/goleiros?min=1'); return p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#tgk tbody tr')].map(l => [l.querySelector('a').getAttribute('href'), [...l.cells].slice(2).map(c => c.innerText).join()]))); };
  const gA = await linhas(antes), gD = await linhas(depois);
  for (const [h, v] of Object.entries(gA)) if (!fora.has(h.split('/').pop()) && gD[h] !== v) erro(`números de outro goleiro mudaram: ${h}`);
  for (const s of sems) for (const c of cats) { const r = `#/tabelas?t=${enc(s)}&cat=${enc(c)}`; if ((await ver(antes, r)).t !== (await ver(depois, r)).t) erro(`a tabela mudou: ${r}`); }

  // largura: só conta como defeito o que a ocultação piorou
  for (const [r, l] of larga) if (!/ /.test(r) && (await ver(antes, r)).larg < l) erro(`a página passou a sair da largura da tela: ${r}`);

  console.log(`${fora.size} cadastros ocultos na cópia; ${LISTAS.length + OUTRAS.length} páginas e ${jogos.length} jogos abertos; ${iguais} outros atletas e ${Object.keys(gD).length} goleiros com os mesmos números.`);
} finally { await browser.close(); srv?.closeAllConnections(); srv?.close(); fs.rmSync(TMP, { recursive: true, force: true }); }
for (const t of erros) console.log('ERRO  ', t);
console.log(erros.length ? `\nREPROVADO: ${erros.length} erro(s).` : '\nAPROVADO: nenhum erro.');
process.exitCode = erros.length ? 1 : 0;
