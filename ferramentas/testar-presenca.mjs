// Testa a presença por link de ponta a ponta: o código real da planilha (presenca/planilha.gs), com uma planilha
// de mentira na memória, e o app aberto em vários celulares ao mesmo tempo.
// Uso: node ferramentas/testar-presenca.mjs [--fotos DIR]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { APP, RAIZ } from './base.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright')); }
const iF = process.argv.indexOf('--fotos'), fotos = iF >= 0 ? path.resolve(process.argv[iF + 1] || 'fotos') : null;
if (fotos) fs.mkdirSync(fotos, { recursive: true });
let n = 0; const erros = [];
const ok = (c, t) => { n++; if (!c) { erros.push(t); console.log('ERRO  ', t); } };

// ---------- planilha de mentira ----------
const abas = {};
const folha = () => {
  const L = []; let max = 1000;
  return {
    L, getMaxRows: () => max, insertRowsAfter: (_, k) => { max += k; }, setFrozenRows() {}, getLastRow: () => L.length,
    getDataRange: () => ({ getValues: () => L.map(l => l.slice()) }),
    getRange: (r, c, h, w) => ({
      setNumberFormat() { return this; },
      setValues(v) {
        if (v.length !== h || v[0].length !== w || r + h - 1 > max) throw Error('intervalo errado');
        for (const x of v[0]) if (typeof x !== 'string' || /^[=+]/.test(x)) throw Error('valor não é texto simples: ' + x);
        L[r - 1] = v[0].slice(); return this;
      },
    }),
  };
};
const CODIGO = 'teste-1234';
const google = {
  SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: k => abas[k] || null, insertSheet: k => abas[k] = folha() }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ setMimeType: () => t }) },
  Utilities: { getUuid: () => crypto.randomUUID(), sleep() {}, formatDate: d => d.toISOString().slice(0, 19).replace('T', ' ') },
};
const ctx = vm.createContext(google), aberto = vm.createContext({ ...google });   // aberto: a mesma planilha com a inscrição liberada
const gs = fs.readFileSync(path.join(RAIZ, 'presenca/planilha.gs'), 'utf8').replace("const CODIGO = 'TROQUE-ESTE-CODIGO'", `const CODIGO = '${CODIGO}'`);
vm.runInContext(gs, ctx);
const post = c => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(c) } }));
const get = t => JSON.parse(ctx.doGet({ parameter: { time: t } }));

// ---------- servidor ----------
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
let cair = false;
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/exec') {
    if (cair) return q.socket.destroy();
    let b = ''; q.on('data', d => b += d); q.on('end', () => {
      r.writeHead(200, { 'content-type': 'application/json' });
      r.end(q.method === 'POST' ? ctx.doPost({ postData: { contents: b } }) : ctx.doGet({ parameter: Object.fromEntries(u.searchParams) }));
    }); return;
  }
  const f = path.join(APP, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(APP + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' });
  if (path.basename(f) === 'presenca.js') return r.end(fs.readFileSync(f, 'utf8').replace(/const PLANILHA = '[^']*'/, "const PLANILHA = '/exec'"));
  fs.createReadStream(f).pipe(r);
});
await new Promise(k => srv.listen(0, '127.0.0.1', k));
const base = `http://localhost:${srv.address().port}/`;
const browser = await pw.chromium.launch();
const celular = async (rota, extra = {}) => {
  const c = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', ...extra });
  await c.route(u => new URL(u).hostname !== 'localhost', r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => ok(false, 'erro de JavaScript: ' + e.message));
  await p.goto(base + rota); return p;
};
const foto = async (p, nome) => {
  ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, `${nome} passa da largura da tela`);
  if (fotos) await p.screenshot({ path: path.join(fotos, nome + '.png'), fullPage: true });
};
const data = d => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);

try {
  // coordenador cria a lista a partir do elenco do app
  const co = await celular('#/presenca'); await co.click('summary');
  const op = await co.$$eval('select[name=base] option', l => l.map(o => o.value));
  await co.selectOption('select[name=base]', op[1]); await co.fill('[name=codigo]', 'errado'); await co.click('#prCriar button');
  await co.waitForSelector('.pr__m--e'); ok((await co.textContent('.pr__m')).includes('código errado'), 'código errado não avisou');
  await foto(co, '1-criar');
  await co.fill('[name=codigo]', CODIGO); await co.click('#prCriar button'); await co.waitForSelector('[data-f=jogo]');
  const id = new URL(co.url()).hash.split('/')[2].split('?')[0]; ok(!co.url().includes('chave'), 'a chave ficou no endereço');
  const t0 = get(id).time; ok(t0.jogadores.length >= 11, 'elenco do app veio com ' + t0.jogadores.length); ok(!JSON.stringify(get(id)).includes('chave'), 'a chave vazou para o jogador');

  // antes de marcar jogo
  const j1 = await celular('#/presenca/' + id); await j1.waitForSelector('.pr__j'); ok((await j1.textContent('#app')).includes('Nenhum jogo marcado'), 'sem jogo não avisa');
  await co.fill('[name=data]', data(5)); await co.fill('[name=hora]', '10:30'); await co.fill('[name=adv]', '=Racing <b>'); await co.click('[data-f=jogo] button');
  await co.waitForSelector('.pr__k'); ok(get(id).time.jogo.adv === 'Racing b', 'adversário não foi limpo: ' + get(id).time.jogo.adv);
  await foto(co, '2-coordenador-vazio');

  // oito jogadores respondem ao mesmo tempo, um celular cada
  await j1.reload(); await j1.waitForSelector('[data-eu]'); await foto(j1, '3-jogador-quem-e');
  const quem = t0.jogadores.slice(0, 8), cel = [j1]; for (let i = 1; i < 8; i++) cel.push(await celular('#/presenca/' + id));
  await Promise.all(cel.map(async (p, i) => { await p.click(`[data-eu="${quem[i].i}"]`); await p.click(`.pr__b--${i < 6 ? 's' : i < 7 ? 'n' : 't'}`); await p.waitForSelector('.pr__b.on'); }));
  const r = get(id).respostas; ok(quem.every((j, i) => r[j.i] === (i < 6 ? 's' : i < 7 ? 'n' : 't')), 'respostas simultâneas perdidas');
  await foto(j1, '4-jogador-respondeu');
  await j1.click('.pr__b--n'); await j1.waitForFunction(() => document.querySelector('.pr__b--n.on')); ok(get(id).respostas[quem[0].i] === 'n', 'não trocou a resposta');
  ok(abas.respostas.L.length === 9, 'trocar resposta duplicou linha'); await j1.reload(); await j1.waitForSelector('.pr__b--n.on');

  // painel, texto do WhatsApp e marcação por fora
  await co.reload(); await co.waitForSelector('.pr__k'); ok((await co.textContent('.pr__k')).replace(/\s/g, '').startsWith('5vão1nãosabem2nãovão'), 'contagem errada: ' + await co.textContent('.pr__k'));
  const outro = t0.jogadores[9]; await co.click(`[data-j="${outro.i}"][data-r=s]`); await co.waitForSelector(`[data-j="${outro.i}"][data-r=s].on`); ok(get(id).respostas[outro.i] === 's', 'coordenador não marcou');
  const zap = decodeURIComponent((await co.getAttribute('a[href*="wa.me"] >> nth=1', 'href')).split('text=')[1]);
  ok(zap.includes('Vão (6)') && zap.includes(outro.n) && !zap.includes('chave'), 'texto do WhatsApp errado:\n' + zap); await foto(co, '5-coordenador');

  // sem internet: avisa e não finge que guardou
  cair = true; await j1.click('.pr__b--s'); await j1.waitForSelector('.pr__m--e'); ok(await j1.$('.pr__b--n.on'), 'mostrou resposta que não foi guardada'); cair = false;

  // fechar a lista
  await co.click('[data-a=abrir]'); await co.waitForFunction(() => /Abrir a lista/.test(document.querySelector('.pr__f').textContent));
  await j1.click('.pr__b--s'); await j1.waitForFunction(() => /foi fechada/.test(document.querySelector('#app').textContent)); ok(get(id).respostas[quem[0].i] === 'n', 'lista fechada aceitou resposta');
  await co.click('[data-a=abrir]'); await co.waitForFunction(() => /Fechar/.test(document.querySelector('.pr__f').textContent));

  // elenco: colar lista do zap, marcar goleiro e tirar com confirmação
  const antes = get(id).time.jogadores.length; await co.click('[data-d=elenco] summary'); await co.fill('textarea', '1. Zé Teste ✅\n2- Goleiro Novo 🧤\n\n03) ' + quem[1].n); await co.click('[data-f=mais] button');
  await co.waitForFunction(k => document.querySelector('[data-d=elenco] summary').textContent.includes(`(${k})`), antes + 2);
  const el = get(id).time.jogadores; ok(el.some(j => j.n === 'Zé Teste') && el.some(j => j.g && j.n === 'Novo'), 'lista colada lida errado: ' + el.slice(-2).map(j => j.n)); ok(el[1].i === t0.jogadores[1].i, 'mudou o id de quem já estava');
  const ze = el.find(j => j.n === 'Zé Teste').i; await co.click(`[data-x="${ze}"]`); ok(get(id).time.jogadores.length === antes + 2, 'tirou sem confirmar'); await co.click(`[data-x="${ze}"]`);
  await co.waitForFunction(k => document.querySelector('[data-d=elenco] summary').textContent.includes(`(${k})`), antes + 1); await foto(co, '6-elenco');

  // mesma data corrige sem apagar; data nova começa lista nova e recusa resposta de tela antiga
  const ch = abas.times.L[1][1], g1 = get(id).time.jogo;
  post({ acao: 'jogo', time: id, chave: ch, jogo: { ...g1, hora: '11:00' } }); ok(Object.keys(get(id).respostas).length === 9, 'corrigir horário apagou respostas');
  post({ acao: 'jogo', time: id, chave: ch, jogo: { data: data(12) } }); ok(!Object.keys(get(id).respostas).length, 'data nova manteve respostas'); ok(abas.respostas.L.length === 10, 'histórico perdido');
  await cel[1].click('.pr__b--n'); await cel[1].waitForSelector('.pr__m--e'); ok(!Object.keys(get(id).respostas).length, 'aceitou resposta do jogo antigo');

  // quem não é coordenador não muda nada
  for (const c of [{ acao: 'jogo', jogo: { data: data(1) } }, { acao: 'elenco', jogadores: [] }, { acao: 'abrir', aberta: false }]) ok(!post({ ...c, time: id }).ok && !post({ ...c, time: id, chave: 'x' }).ok, c.acao + ' aceito sem a chave');
  ok(!get('nada').ok && !get(undefined).ok, 'time que não existe'); ok(!post({ acao: 'responder', time: id, jogo: get(id).time.jogo.id, jogador: '__proto__', r: 's' }).ok, 'jogador inventado');

  // link do coordenador em outro aparelho, no escuro
  const a = await celular(`#/presenca/${id}?chave=${ch}`); await a.waitForSelector('.pr__k'); ok(!a.url().includes('chave'), 'chave continua no endereço');
  await a.evaluate(() => localStorage.setItem('bagaco-tema', 'escuro')); await a.reload(); await a.waitForSelector('.pr__k'); await foto(a, '7-coordenador-escuro');

  // avisar um erro: sabe de que jogo a pessoa veio, guarda uma linha e não deixa ninguém ler a aba
  const er = await celular('#/jogos'); const jg = await er.getAttribute('a.match-row', 'href'); await er.click('a.match-row'); await er.waitForFunction(() => location.hash.startsWith('#/jogo/')); await er.click('#avisarErro'); await er.waitForSelector('#fErro');
  ok((await er.textContent('#fErro')).includes('Jogo '), 'o aviso não disse de que jogo é'); await er.fill('[name=texto]', '=HYPERLINK("x") o gol foi do <b>Zé</b>'); cair = true; await er.click('#fErro button'); await er.waitForSelector('.pr__m--e'); cair = false;
  ok(!abas.erros && (await er.inputValue('[name=texto]')).includes('Zé'), 'erro sem conexão perdeu o texto'); await foto(er, '10-avisar-erro'); await er.click('#fErro button'); await er.waitForFunction(() => /Aviso enviado/.test(document.querySelector('#app').textContent));
  ok(abas.erros.L.length === 2 && abas.erros.L[1][2] === jg && abas.erros.L[1][3].startsWith('HYPERLINK') && !/[<>]/.test(abas.erros.L[1][3]), 'aviso guardado errado: ' + abas.erros.L[1]);
  ok(!post({ acao: 'erro', texto: 'oi' }).ok, 'aceitou aviso vazio'); for (let i = 0; i < 120; i++) post({ acao: 'erro', texto: 'aviso repetido' }); ok(abas.erros.L.length === 101, 'limite por dia não funcionou: ' + abas.erros.L.length);

  // inscrição: fechada na planilha e no app; aberta, confere cada campo e mantém a ordem de chegada
  const boa = { acao: 'inscrever', nome: 'Fulano de Teste', celular: '(11) 90000-0000', nascimento: '1975', categoria: 'Master', posicao: 'Meio', vinculo: 'Nunca joguei no Bagaço', autorizo: true };
  ok(!post(boa).ok && !abas.inscricoes, 'inscrição fechada aceitou dados'); const fe = await celular('#/inscricao'); ok((await fe.textContent('#app')).includes('ainda não abriu') && !await fe.$('#fInsc'), 'o app mostrou a inscrição antes da hora');
  ok(!(await fe.goto(base + '#/avisos').then(() => fe.content())).includes('Fazer a inscrição'), 'aviso leva à inscrição fechada');
  vm.runInContext(gs.replace('const INSCRICAO_ABERTA = false', 'const INSCRICAO_ABERTA = true'), aberto); const pa = c => JSON.parse(aberto.doPost({ postData: { contents: JSON.stringify(c) } }));
  for (const [k, v] of [['nome', 'Fulano'], ['celular', '1234'], ['nascimento', '2020'], ['nascimento', 'x'], ['categoria', 'Outra'], ['posicao', ''], ['vinculo', undefined], ['autorizo', 'sim']]) ok(!pa({ ...boa, [k]: v }).ok, `inscrição aceitou ${k} = ${v}`);
  const r1 = pa(boa), r2 = pa({ ...boa, celular: '+55 11 90000-0000' }), r3 = pa({ ...boa, celular: '11900000001' }), li = abas.inscricoes.L.slice(1);
  ok(r1.ok && JSON.stringify(r1) === JSON.stringify(r2) && r3.ok, 'a resposta mostra que o número já estava na lista'); ok(li.map(l => l[0] + l.at(-1)).join() === '1nova,2repetida,3nova', 'ordem ou repetida errada: ' + li.map(l => l[0] + l.at(-1)));
  ok(!JSON.stringify([aberto.doGet({ parameter: { time: 'inscricoes' } }), aberto.doGet({ parameter: {} })]).includes('Fulano'), 'a inscrição pode ser lida pelo endereço público');
  const ix = await celular('#/inscricao/exemplo'); await foto(ix, '11-inscricao'); const linhas = abas.inscricoes.L.length;
  for (const [k, v] of Object.entries(boa)) if (['nome', 'celular', 'nascimento'].includes(k)) await ix.fill(`[name=${k}]`, v); else if (['categoria', 'posicao', 'vinculo'].includes(k)) await ix.selectOption(`[name=${k}]`, v);
  await ix.check('[name=autorizo]'); await ix.click('#fInsc button'); await ix.waitForFunction(() => /Fim do exemplo/.test(document.querySelector('#app').textContent)); ok(abas.inscricoes.L.length === linhas, 'o exemplo gravou dados');

  // exemplo, sem planilha
  const ex = await celular('#/presenca/exemplo'); await ex.waitForSelector('.pr__k'); await foto(ex, '8-exemplo'); await ex.click('[data-a=ver]'); await ex.click('[data-eu]'); await ex.click('.pr__b--s'); await ex.waitForSelector('.pr__b--s.on');
  const pc = await celular('#/presenca/exemplo', { viewport: { width: 1366, height: 768 }, isMobile: false }); await pc.waitForSelector('.pr__k'); await foto(pc, '9-exemplo-computador');
} catch (e) { ok(false, e.stack.split('\n').slice(0, 3).join(' ')); }
await browser.close(); srv.closeAllConnections(); srv.close();
console.log(`${n} conferências da presença. ` + (erros.length ? `REPROVADO: ${erros.length} erro(s).` : 'APROVADO.'));
process.exitCode = erros.length ? 1 : 0;
