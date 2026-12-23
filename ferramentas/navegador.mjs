// Abre o app num navegador de verdade, sem internet. Usado por testar.mjs, por resumo.mjs e pelos testes avulsos das IAs:
//   import { base, browser, abrir, ir, fechar } from '/caminho/ferramentas/navegador.mjs';
//   const p = await abrir({ viewport: { width: 390, height: 844 } }); await ir(p, '#/tabelas'); ... await fechar();
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { APP, hojeBR } from './base.mjs';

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
export const base = `http://localhost:${srv.address().port}/`;
export const browser = await pw.chromium.launch();

// p.rota guarda a página atual; aoErro(texto) recebe erro de JavaScript e arquivo que falta
export async function abrir(opcoes = {}, aoErro = t => console.error('ERRO ', t)) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', ...opcoes });
  await ctx.route(u => new URL(u).hostname !== 'localhost', r => r.abort());   // só o app, sem depender da internet
  const p = await ctx.newPage(); p.rota = '#/'; if (process.env.BAGACO_HOJE) await p.clock.setFixedTime(new Date(hojeBR() + 'T15:00:00Z'));
  p.on('pageerror', e => aoErro(`erro de JavaScript em ${p.rota}: ${e.message}`));
  p.on('response', r => { if (r.status() >= 400) aoErro(`arquivo não encontrado: ${r.url().replace(base, '')}`); });
  await p.goto(base); await p.waitForFunction(() => window.BG && document.querySelector('#app')?.children.length);
  return p;
}
export const ir = async (p, rota) => {
  p.rota = rota;
  return p.evaluate(async h => {
    if (location.hash !== h) { const troca = new Promise(ok => addEventListener('hashchange', ok, { once: true })); location.hash = h; await troca; }
    await new Promise(ok => setTimeout(ok));
    const app = document.querySelector('#app'), t = app.innerText;
    const ruim = t.match(/.{0,25}(\bundefined\b|\bNaN\b|\[object Object\]|\$\{).{0,25}/);
    return { vazio: t.trim().length < 15, ruim: ruim?.[0].replace(/\s+/g, ' '), sobra: document.documentElement.scrollWidth - innerWidth };
  }, rota);
};
export const desligarSite = () => { srv.closeAllConnections(); return new Promise(ok => srv.close(ok)); };
export const fechar = async () => { await browser.close(); await desligarSite(); };
