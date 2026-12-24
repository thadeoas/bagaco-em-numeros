// Testa as notificações de ponta a ponta, sem mandar nada para ninguém: o código da planilha (presenca/avisos.gs) com
// serviços do Google de mentira, a assinatura conferida pelo Node, e o app com o sw.js de verdade recebendo o toque.
// Uso: node ferramentas/testar-notificacoes.mjs [--fotos DIR]
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { APP, RAIZ } from './base.mjs';
import { browser as comum, desligarSite } from './navegador.mjs';

const iF = process.argv.indexOf('--fotos'), fotos = iF >= 0 ? path.resolve(process.argv[iF + 1] || 'fotos') : null;
if (fotos) fs.mkdirSync(fotos, { recursive: true });
const browser = await comum.browserType().launch({ channel: 'chromium' });   // o Chromium enxuto dos outros testes recusa notificação
let n = 0; const erros = [];
const ok = (c, t) => { n++; if (!c) { erros.push(t); console.log('ERRO  ', t); } };

// ---------- textos gerados com os dados reais, em datas passadas ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'notif-'));
const gerar = (hoje, mexer) => {
  for (const f of ['data.js', 'manual.js']) fs.copyFileSync(path.join(APP, f), path.join(tmp, f));
  if (mexer) fs.appendFileSync(path.join(tmp, 'manual.js'), `\n;(D => { ${mexer} })(window.BAGACO);`);
  execFileSync('node', [path.join(RAIZ, 'ferramentas/notificacoes.mjs'), tmp], { env: { ...process.env, BAGACO_HOJE: hoje } });
  return JSON.parse(fs.readFileSync(path.join(tmp, 'notificacoes.json'), 'utf8'));
};
// rodada de 05/12/2026 antes de acontecer: tira o placar e, se pedido, a arbitragem
const antes = arb => `for (const m of D.M) if (m[1] >= '2026-12-05') { m[8] = m[9] = null; m[10] = 0; } ${arb ? '' : 'D.ESC = {};'}`;
const R = gerar('2026-12-06'), EA = gerar('2026-12-02', antes(true)), ES = gerar('2026-12-02', antes(false));
const r5 = R.avisos.find(a => a.k === 'r:2026-12-05:4'), cityEverton = r5?.t['manchester-city-senior'];
ok(r5 && r5.corpo.split('\n').length === 4, 'resultados de 05/12 deviam ter 4 jogos'); ok(cityEverton?.titulo === 'Man. City 3 x 0 Everton', 'título do jogo errado: ' + cityEverton?.titulo);
ok(!R.avisos.some(a => a.k.startsWith('r:2026-11-21')), 'resultado velho entrou');
const ea = EA.avisos.find(a => a.k.startsWith('e:2026-12-05:')), es = ES.avisos.find(a => a.k.startsWith('e:2026-12-05:'));
ok(ea?.desde === '2026-12-02' && ea.titulo.startsWith('Jogos e árbitros'), 'com arbitragem devia sair logo'); ok(es?.desde === '2026-12-04' && !JSON.stringify(es).includes('Árbitro'), 'sem arbitragem devia sair na véspera');
ok(!JSON.stringify([R, EA, ES]).match(/undefined|null|NaN/), 'texto quebrado no notificacoes.json');

// ---------- Google de mentira ----------
const abas = {}, props = {}, gatilhos = []; let agora = '2026-12-05 12:00:00', json = EA, chamadas = [], codigo = () => 201;
const folha = () => { const L = []; let max = 1000; return { L, getMaxRows: () => max, insertRowsAfter: (_, k) => { max += k; }, setFrozenRows() {}, getLastRow: () => L.length, deleteRow: i => L.splice(i - 1, 1),
  getDataRange: () => ({ getValues: () => L.map(l => l.slice()) }), getRange: (r, c, h, w) => ({ setNumberFormat() { return this; }, setValues(v) { if (v[0].length !== w || r > max) throw Error('intervalo errado'); L[r - 1] = v[0].slice(); return this; } }) }; };
const resp = (c, t = '') => ({ getResponseCode: () => c, getContentText: () => t });
const ctx = vm.createContext({
  console: { log() {}, warn() {} },
  SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: k => abas[k] || null, insertSheet: k => abas[k] = folha() }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ setMimeType: () => t }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { if (v.length > 9000) throw Error('propriedade grande demais'); props[k] = v; }, setProperties: o => Object.assign(props, o) }) },
  ScriptApp: { getProjectTriggers: () => gatilhos.slice(), deleteTrigger: t => gatilhos.splice(gatilhos.indexOf(t), 1), newTrigger: f => ({ timeBased: () => ({ everyHours: () => ({ create: () => gatilhos.push({ getHandlerFunction: () => f }) }) }) }) },
  UrlFetchApp: { fetch: () => json ? resp(200, JSON.stringify(json)) : resp(404), fetchAll: l => { chamadas.push(...l); return l.map(x => resp(codigo(x.url))); } },
  // o Apps Script devolve bytes com sinal (-128 a 127)
  Utilities: { getUuid: () => crypto.randomUUID(), sleep() {}, formatDate: () => agora, DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
    computeDigest: (_, t) => [...new Int8Array(crypto.createHash('sha256').update(t, 'utf8').digest())], base64EncodeWebSafe: b => Buffer.from(typeof b === 'string' ? b : Int8Array.from(b)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_') },
});
vm.runInContext(fs.readFileSync(path.join(RAIZ, 'presenca/planilha.gs'), 'utf8') + '\n' + fs.readFileSync(path.join(RAIZ, 'presenca/avisos.gs'), 'utf8'), ctx);
const post = c => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(c) } }));
const enviar = (q, j) => { agora = q; json = j; chamadas = []; ctx.enviarNotificacoes(); return chamadas.map(c => c.url.split('/').pop()).sort().join(); };
const fim = s => 'https://fcm.googleapis.com/fcm/send/aparelho-' + s;

// ---------- planilha ----------
ok(!JSON.parse(ctx.doGet({ parameter: { notificacoes: '1' } })).ok, 'antes de ligar devia avisar');
agora = '2026-12-02 12:00:00'; json = { clubes: [], avisos: [] }; ctx.ligarNotificacoes(); ctx.ligarNotificacoes();
ok(gatilhos.length === 1, 'ligar duas vezes criou gatilho repetido');
const chave = JSON.parse(ctx.doGet({ parameter: { notificacoes: '1' } })).chave, pub = Buffer.from(chave, 'base64url');
ok(pub.length === 65 && pub[0] === 4, 'chave pública fora do formato'); ok(!ctx.doGet({ parameter: { notificacoes: '1' } }).includes(props.NOTIF_PRIV), 'a chave secreta vazou');
for (const ruim of ['https://exemplo.com/fcm.googleapis.com/abcdefghijk', 'http://fcm.googleapis.com/fcm/send/abcdefghijk', 'https://fcm.googleapis.com.exemplo.com/abcdefghijk', 'https://push.apple.com.exemplo.com/abcdefghijk', '=1+1', null]) ok(!post({ acao: 'avisar', endereco: ruim }).ok, 'aceitou endereço estranho: ' + ruim);
for (const bom of ['https://web.push.apple.com/QGuQyavXutnMH-abc_123', 'https://updates.push.services.mozilla.com/wpush/v2/gAAAA-_abc', 'https://wns2-by3p.notify.windows.com/w/?token=BQYA%2fabc']) { ok(post({ acao: 'avisar', endereco: bom }).ok, 'recusou ' + bom); ok(post({ acao: 'desavisar', endereco: bom }).ok, 'não removeu'); }
ok(abas.aparelhos.L.length === 1, 'sobrou aparelho na lista');
post({ acao: 'avisar', endereco: fim('todos'), times: [] }); post({ acao: 'avisar', endereco: fim('city'), times: ['manchester-city-senior'] });
post({ acao: 'avisar', endereco: fim('fulham'), times: ['fulham-senior'] }); post({ acao: 'avisar', endereco: fim('velho'), times: ['time-de-2025'] });
post({ acao: 'avisar', endereco: fim('todos'), times: [] }); ok(abas.aparelhos.L.length === 5, 'aparelho repetido na lista');

ok(enviar('2026-12-03 07:10:00', EA) === '', 'enviou antes das 8h'); ok(enviar('2026-12-03 23:10:00', EA) === '', 'enviou à noite');
ok(enviar('2026-12-03 09:10:00', EA) === 'aparelho-city,aparelho-todos,aparelho-velho', 'escala para as pessoas erradas (o Fulham não joga em 05/12)');
const h = chamadas[0].headers.Authorization.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=(.+)$/), corpo = JSON.parse(Buffer.from(h[2], 'base64url'));
const chaveNode = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }, format: 'jwk' });
ok(crypto.verify('sha256', Buffer.from(h[1] + '.' + h[2]), { key: chaveNode, dsaEncoding: 'ieee-p1363' }, Buffer.from(h[3], 'base64url')) && h[4] === chave, 'assinatura não confere');
ok(corpo.aud === 'https://fcm.googleapis.com' && corpo.exp > Date.now() / 1000 && corpo.exp < Date.now() / 1000 + 86400, 'validade ou destino da assinatura errados');
let assin = 0; for (let i = 0; i < 25; i++) { const [a, b, c] = ctx.jwt_('https://a' + i, vm.runInContext(`BigInt('0x${props.NOTIF_PRIV}')`, ctx)).split('.'); assin += crypto.verify('sha256', Buffer.from(a + '.' + b), { key: chaveNode, dsaEncoding: 'ieee-p1363' }, Buffer.from(c, 'base64url')); } ok(assin === 25, `só ${assin} de 25 assinaturas conferem`);
ok(enviar('2026-12-03 10:10:00', EA) === '', 'repetiu o mesmo aviso'); ok(enviar('2026-12-03 11:10:00', null) === '', 'arquivo fora do ar');
ok(enviar('2026-12-04 09:10:00', ES) === '', 'a escala da véspera repetiu a que já tinha saído com os árbitros');
const parcial = structuredClone(R), p5 = parcial.avisos.find(a => a.k === 'r:2026-12-05:4'); parcial.avisos = [p5]; p5.k = 'r:2026-12-05:3'; delete p5.t['manchester-city-senior'];
ok(enviar('2026-12-06 08:10:00', parcial) === 'aparelho-todos,aparelho-velho', 'resultado parcial para as pessoas erradas');
codigo = u => u.endsWith('velho') ? 410 : 201;
const completo = structuredClone(R); completo.avisos = completo.avisos.filter(a => a.k === r5.k);
ok(enviar('2026-12-06 12:10:00', completo) === 'aparelho-city,aparelho-todos,aparelho-velho', 'resultado que faltava'); ok(!JSON.stringify(abas.aparelhos.L).includes('velho'), 'aparelho que não existe mais continuou na lista');
ok(enviar('2026-12-20 12:10:00', gerar('2026-12-06')) === '', 'enviou aviso vencido');

// ---------- app no celular ----------
json = null; const sempre = o => { const x = structuredClone(o); for (const a of x.avisos) { a.desde = '2026-01-01'; a.ate = '2099-01-01'; } return x; };
let noAr = { ...sempre(R), avisos: [] };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/exec') { let b = ''; q.on('data', d => b += d); q.on('end', () => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(q.method === 'POST' ? ctx.doPost({ postData: { contents: b } }) : ctx.doGet({ parameter: Object.fromEntries(u.searchParams) })); }); return; }
  if (u.pathname === '/notificacoes.json') { if (!noAr) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(noAr)); }
  const f = path.join(APP, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(APP + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' });
  if (f.endsWith('presenca.js')) return r.end(fs.readFileSync(f, 'utf8').replace(/const PLANILHA = '[^']*'/, "const PLANILHA = '/exec'"));
  if (f.endsWith('notificacoes.js')) return r.end(fs.readFileSync(f, 'utf8').replace(/const LIGADA = \w+/, 'const LIGADA = true'));
  fs.createReadStream(f).pipe(r);
});
await new Promise(k => srv.listen(0, '127.0.0.1', k));
const base = `http://localhost:${srv.address().port}/`;
const foto = async (p, nome) => { ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, `${nome} passa da largura da tela`); if (fotos) await p.screenshot({ path: path.join(fotos, nome + '.png'), fullPage: true }); };
try {
  const c = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, permissions: ['notifications'] });
  await c.route(u => new URL(u).hostname !== 'localhost', r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', e => ok(false, 'erro de JavaScript: ' + e.message));
  // o navegador de teste não fala com o serviço de notificações: só a inscrição é imitada
  await p.addInitScript(f => {
    Object.defineProperty(Notification, 'permission', { get: () => 'granted' }); Notification.requestPermission = async () => 'granted';
    const g = v => v === undefined ? localStorage.getItem('teste-fim') : v ? localStorage.setItem('teste-fim', v) : localStorage.removeItem('teste-fim');
    const s = k => ({ endpoint: g(), options: { applicationServerKey: k || window.__k }, unsubscribe: async () => g(null) });
    PushManager.prototype.getSubscription = async () => g() ? s() : null;
    PushManager.prototype.subscribe = async o => { window.__k = o.applicationServerKey.buffer; g(f); return s(window.__k); };
  }, fim('celular'));
  await p.goto(base + '#/notificacoes'); await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
  await foto(p, '1-escolher');
  await p.check('[value=meus]'); await p.click('#nt .btn.on'); ok((await p.textContent('#ntM')).includes('pelo menos um time'), 'aceitou sem escolher time');
  await p.check('[value="manchester-city-senior"]'); await p.check('[value="arsenal-master"]'); await foto(p, '2-times'); await p.click('#nt .btn.on');
  await p.waitForFunction(() => /Você recebe a próxima/.test(document.querySelector('#ntM').textContent)); await foto(p, '3-ligadas');
  const linha = abas.aparelhos.L.find(l => l[0] === fim('celular')); ok(linha?.[1] === 'manchester-city-senior arsenal-master', 'escolha não chegou na planilha: ' + linha);
  await p.reload(); await p.waitForSelector('#ntOff'); ok(await p.isChecked('[value="arsenal-master"]'), 'não lembrou a escolha');
  await p.evaluate(() => location.hash = '#/mais'); await p.waitForSelector('a[href="#/notificacoes"]'); await foto(p, '4-mais'); await p.evaluate(() => location.hash = '#/notificacoes'); await p.waitForSelector('#nt');

  // o toque vazio, como o serviço entrega
  const cdp = await c.newCDPSession(p); let reg; cdp.on('ServiceWorker.workerRegistrationUpdated', e => { reg = e.registrations[0]?.registrationId ?? reg; }); await cdp.send('ServiceWorker.enable');
  while (reg === undefined) await p.waitForTimeout(50);
  const toque = async () => { await p.evaluate(async () => { for (const x of await (await navigator.serviceWorker.ready).getNotifications()) x.close(); }); await cdp.send('ServiceWorker.deliverPushMessage', { origin: base.slice(0, -1), registrationId: reg, data: '' });
    let l = []; for (let i = 0; i < 60 && !l.length; i++) { await p.waitForTimeout(50); l = await p.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map(x => [x.title, x.body, x.data])); } await p.waitForTimeout(200);
    return p.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map(x => [x.title, x.body, x.data])); };
  noAr = sempre(completo); let l = await toque();
  ok(l.map(x => x[0]).sort().join() === 'Burnley 1 x 2 Arsenal,Man. City 3 x 0 Everton', 'texto errado na notificação: ' + JSON.stringify(l)); ok(l.every(x => x[2].startsWith('#/jogo/')), 'não leva à página do jogo');
  l = await toque(); ok(l.length === 1 && l[0][0].startsWith('Novidade'), 'repetiu o que já tinha mostrado: ' + JSON.stringify(l));
  noAr = null; l = await toque(); ok(l.length === 1 && l[0][0].startsWith('Novidade'), 'sem o arquivo devia mostrar o texto geral');
  noAr = sempre({ ...EA, avisos: [ea] }); await p.check('[value=todos]'); await p.click('#nt .btn.on'); await p.waitForFunction(() => /Escolha salva/.test(document.querySelector('#ntM').textContent));
  l = await toque(); ok(l.length === 1 && l[0][0].startsWith('Jogos e árbitros') && l[0][1].includes('10h30 Aston Villa x Man. United'), 'escala errada: ' + JSON.stringify(l));

  await p.click('#ntEx'); await p.waitForFunction(() => /Olhe as notificações/.test(document.querySelector('#ntM').textContent));
  l = await p.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications({ tag: 'exemplo' })).map(x => [x.title, x.body])); ok(l.length === 1 && / x /.test(l[0][1]) && !/undefined|null/.test(l[0][1]), 'exemplo errado: ' + JSON.stringify(l));
  await p.click('#ntOff'); await p.waitForFunction(() => /desligadas/.test(document.querySelector('#ntM').textContent)); ok(!abas.aparelhos.L.some(l => l[0] === fim('celular')), 'desligou e continuou na planilha');

  const ip = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', serviceWorkers: 'block' }), pi = await ip.newPage();
  await pi.addInitScript(() => { delete window.PushManager; }); await pi.goto(base + '#/notificacoes'); await pi.waitForSelector('a[href="#/instalar"]'); await foto(pi, '5-iphone');
} catch (e) { ok(false, e.stack.split('\n').slice(0, 3).join(' ')); }
await browser.close(); await comum.close(); srv.closeAllConnections(); srv.close(); await desligarSite(); fs.rmSync(tmp, { recursive: true });
console.log(`${n} conferências das notificações. ` + (erros.length ? `REPROVADO: ${erros.length} erro(s).` : 'APROVADO.'));
process.exitCode = erros.length ? 1 : 0;
