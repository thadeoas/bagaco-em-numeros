// Abre o app num navegador de verdade e procura defeitos.
// Uso: node ferramentas/testar.mjs             (rápido: páginas principais + amostra)
//      node ferramentas/testar.mjs --completo  (todas as páginas de atleta, jogo e clube)
//      node ferramentas/testar.mjs --fotos DIR (também salva imagens: celular, computador, TV e Diretoria)
//      node ferramentas/testar.mjs --fotos DIR --rotas '#/vestiario,#/diretoria' (imagens de página inteira só dessas rotas, sem os testes)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { APP, carregar, recontar } from './base.mjs';

const args = process.argv.slice(2), completo = args.includes('--completo');
const iF = args.indexOf('--fotos'), fotos = iF >= 0 ? path.resolve(args[iF + 1] || 'fotos') : null;
const iR = args.indexOf('--rotas'), rotas = iR >= 0 ? (args[iR + 1] || '').split(',').filter(Boolean) : null;
if (rotas && !fotos) { console.error('--rotas precisa de --fotos DIR'); process.exit(2); }
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch {
  try { pw = require(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright')); }
  catch { console.error('Falta o Playwright: npm i -g playwright && npx playwright install chromium'); process.exit(2); }
}

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  const f = path.join(APP, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(APP + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const base = `http://localhost:${srv.address().port}/`;

const erros = [];
const erro = t => { if (!erros.includes(t)) erros.push(t); };
const D = carregar();
const browser = await pw.chromium.launch();

async function abrir(opcoes) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', ...opcoes });
  await ctx.route(u => new URL(u).hostname !== 'localhost', r => r.abort());   // só o app, sem depender da internet
  const p = await ctx.newPage(); p.rota = '#/';
  p.on('pageerror', e => erro(`erro de JavaScript em ${p.rota}: ${e.message}`));
  p.on('response', r => { if (r.status() >= 400) erro(`arquivo não encontrado: ${r.url().replace(base, '')}`); });
  await p.goto(base); await p.waitForFunction(() => window.BG && document.querySelector('#app')?.children.length);
  return p;
}
const ir = async (p, rota) => {
  p.rota = rota;
  return p.evaluate(async h => {
    if (location.hash !== h) { const troca = new Promise(ok => addEventListener('hashchange', ok, { once: true })); location.hash = h; await troca; }
    await new Promise(ok => setTimeout(ok));
    const app = document.querySelector('#app'), t = app.innerText;
    const ruim = t.match(/.{0,25}(\bundefined\b|\bNaN\b|\[object Object\]|\$\{).{0,25}/);
    return { vazio: t.trim().length < 15, ruim: ruim?.[0].replace(/\s+/g, ' '), sobra: document.documentElement.scrollWidth - innerWidth };
  }, rota);
};
const olhar = async (p, rota, tela) => {
  try {
    const r = await ir(p, rota);
    if (r.vazio) erro(`página vazia: ${rota}`);
    if (r.ruim) erro(`texto quebrado em ${rota}: "${r.ruim}"`);
    if (r.sobra > 1) erro(`a página passa ${r.sobra}px da largura da tela (${tela}): ${rota}`);
  } catch (e) { erro(`não abriu ${rota}: ${e.message.split('\n')[0]}`); }
};

async function fotografar() {
  fs.mkdirSync(fotos, { recursive: true });
  // atleta de exemplo: o que mais jogou e tem a foto guardada no próprio app
  const T = recontar(D), rostos = fs.readFileSync(path.join(APP, 'rostos.js'), 'utf8');
  const exemplo = Object.keys(T).filter(p => rostos.includes(`"${p}"`)).sort((a, b) => T[b].j - T[a].j)[0] || Object.keys(T)[0];
  const principais = ['#/', '#/jogos', '#/tabelas', '#/campeoes', '#/jogadores', '#/mais', '#/jogador/' + encodeURIComponent(exemplo), '#/jogo/' + encodeURIComponent(D.M.filter(m => m[10]).at(-1)[0])];
  const cel = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true }, comp = { viewport: { width: 1366, height: 768 } }, tv = { viewport: { width: 1920, height: 1080 } };
  let n = 0;
  for (const [nome, op, tema, lista] of [['celular', cel, 'claro', principais], ['celular-escuro', cel, 'escuro', principais], ['computador', comp, 'claro', [...principais, '#/diretoria']],
    ['computador-escuro', comp, 'escuro', principais], ['tv', tv, 'claro', ['#/', '#/tabelas', '#/diretoria']]]) {
    const p = await abrir(op); await p.evaluate(t => localStorage.setItem('bagaco-tema', t), tema); await p.reload(); await p.waitForFunction(() => window.BG);
    for (const r of rotas || lista) {
      await ir(p, r); await p.waitForTimeout(150);
      const nomeRota = r.replace(/^#\//, '').split('?')[0].split('/')[0] || 'inicio';
      await p.screenshot({ path: path.join(fotos, `${nome}-${nomeRota}.png`), fullPage: !!rotas }); n++;
    }
    await p.context().close();
  }
  return n;
}
if (rotas) {
  const n = await fotografar(); await browser.close(); srv.close();
  console.log(`${n} imagens em ${fotos}. Só fotos: os testes não rodaram.`);
  for (const t of erros) console.log('ERRO  ', t);
  process.exit(erros.length ? 1 : 0);
}

const PRINCIPAIS = ['#/', '#/jogos', '#/tabelas', '#/tabelas?fase=mm', '#/jogadores', '#/goleiros', '#/recordes', '#/campeoes', '#/comparar', '#/premios', '#/noticias', '#/avisos', '#/resumo',
  '#/sumulas', '#/simulador', '#/conferir', '#/documentos', '#/regras', '#/cartoes', '#/mais', '#/presenca', '#/presenca/exemplo', '#/historia', '#/historia?v=campeoes', '#/historia?v=rivalidades', '#/historia?v=recordes', '#/vestiario', '#/prelecao', '#/diretoria'];
const passo = l => completo ? l : l.filter((_, i) => i % Math.ceil(l.length / 40) === 0);
const mob = await abrir({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const ativos = await mob.evaluate(() => BG.allPlayers());
const detalhe = [...passo(ativos).map(p => '#/jogador/' + encodeURIComponent(p)),
  ...(completo ? D.M : [...passo(D.M), ...D.M.slice(-10)]).map(m => '#/jogo/' + encodeURIComponent(m[0])), ...passo(Object.keys(D.C)).map(c => '#/clube/' + encodeURIComponent(c))];
for (const r of [...PRINCIPAIS, ...detalhe]) await olhar(mob, r, 'celular');

// telas estreitas (celular pequeno)
const fino = await abrir({ viewport: { width: 360, height: 740 }, isMobile: true });
for (const r of PRINCIPAIS) await olhar(fino, r, 'celular pequeno');

// números do app x recontagem própria, para todos os atletas
const doApp = await mob.evaluate(() => Object.fromEntries(BG.allPlayers().map(p => { const { j, v, e, d, g, gc, y, r } = BG.aggregate(p); return [p, { j, v, e, d, g, gc, y, r }]; })));
const meus = recontar(D); let iguais = 0;
for (const p of new Set([...Object.keys(meus), ...Object.keys(doApp)])) {
  const a = doApp[p], b = meus[p], dif = Object.keys(b || a).filter(k => a?.[k] !== b?.[k]);
  if (dif.length) erro(`números diferentes de ${D.P[p] || p}: ${dif.map(k => `${k} app ${a?.[k]} × conferência ${b?.[k]}`).join(', ')}`); else iguais++;
}

const pc = await abrir({ viewport: { width: 1366, height: 768 } });
for (const r of PRINCIPAIS) await olhar(pc, r, 'computador');
if (!(await pc.locator('[data-nav]').count())) erro('menu sem itens');
const alvo = D.P[ativos[0]]; await pc.fill('#q', alvo);
if (!(await pc.locator('#qres a').count())) erro(`a busca não achou "${alvo}"`);

if (fotos) await fotografar();

// sem internet: primeira visita, desliga o servidor e abre de novo
const off = await browser.newContext(); const po = await off.newPage(); await po.goto(base);
await po.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
await po.waitForTimeout(800); srv.closeAllConnections(); await new Promise(ok => srv.close(ok));
try { await po.reload({ timeout: 10000 }); await po.waitForFunction(() => window.BG && document.querySelector('#app')?.children.length, null, { timeout: 8000 }); }
catch { erro('o app não abre sem internet depois da primeira visita'); }
await browser.close();

console.log(`${PRINCIPAIS.length * 3 + detalhe.length} páginas abertas (${completo ? 'todas' : 'amostra'}); ${iguais} atletas com números iguais aos da conferência${fotos ? `; imagens em ${fotos}` : ''}.`);
for (const t of erros) console.log('ERRO  ', t);
console.log(erros.length ? `\nREPROVADO: ${erros.length} erro(s).` : '\nAPROVADO: nenhum erro.');
process.exitCode = erros.length ? 1 : 0;
