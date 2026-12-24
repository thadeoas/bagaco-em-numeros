// Testa a área da Diretoria: senha errada, senha certa, "não pedir de novo", trancar e apagar.
// Uso: node ferramentas/testar-diretoria.mjs                    (com um cofre de mentira e uma senha de teste)
//      node ferramentas/testar-diretoria.mjs ARQUIVO_DA_SENHA [--fotos DIR]   (também abre o cofre de verdade; não mostra a senha)
import fs from 'node:fs';
import path from 'node:path';
import { abrir as abrirApp, base, ir, fechar as sair } from './navegador.mjs';
import { fechar as cifrar } from './cofre.mjs';

const erros = [], ok = (c, t) => { if (!c) erros.push(t); };
const args = process.argv.slice(2), iF = args.indexOf('--fotos'), fotos = iF >= 0 ? args[iF + 1] : null, arq = args[0] && !args[0].startsWith('--') ? args[0] : null;
if (fotos) fs.mkdirSync(fotos, { recursive: true });
const K = 'bagaco-diretoria-2027-v2';
const digita = async (p, s, guardar) => { await p.fill('#dirSenha', s); if (guardar) await p.check('#dirGuardar'); await p.click('#dirEntrar'); };
const recarrega = async p => { await p.reload(); await p.waitForFunction(() => window.BG && document.querySelector('#dirSenha, #dirFim'), null, { timeout: 30000 }); };

{
  const SENHA = 'bola rede campo gol trave apito', bin = await cifrar("window.BG.PAGES.diretoria = () => { document.querySelector('#app').innerHTML = '<h1 id=dentro>dentro</h1>'; };", SENHA);
  const p = await abrirApp({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, t => erros.push(t));
  await p.route('**/diretoria.bin', r => r.fulfill({ body: bin }));
  p.on('dialog', d => d.accept());
  await ir(p, '#/diretoria'); await p.waitForSelector('#dirSenha');
  await digita(p, 'bola rede campo gol trave errada'); await p.waitForFunction(() => /Senha errada/.test(document.querySelector('#dirMsg').textContent), null, { timeout: 30000 });
  ok(!(await p.locator('#dentro').count()), 'abriu com a senha errada');
  await digita(p, '  Bola-REDE campo  gól trave apito '); await p.waitForSelector('#dentro', { timeout: 30000 });
  await recarrega(p); ok(await p.locator('#dirSenha').count(), 'sem marcar a opção, devia pedir a senha de novo');
  await digita(p, SENHA, true); await p.waitForSelector('#dentro', { timeout: 30000 });
  await recarrega(p); ok(await p.locator('#dentro').count(), 'com a opção marcada, não devia pedir a senha');
  await p.evaluate(k => localStorage.setItem(k, '{"eu":"Teste"}'), K);
  await p.click('#dirTrancar'); await p.waitForSelector('#dirSenha');
  ok(await p.evaluate(k => localStorage.getItem(k), K), 'trancar apagou o que a pessoa fez');
  await recarrega(p); ok(await p.locator('#dirSenha').count(), 'depois de trancar, devia pedir a senha');
  // arquivo de outro aparelho: junta sem trocar o que já está aqui
  await digita(p, SENHA, true); await p.waitForSelector('#dirArq', { state: 'attached', timeout: 30000 });
  await p.setInputFiles('#dirArq', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ tipo: 'bagaco-diretoria', dados: { [K]: '{"eu":"Outro","notas":{"Outro":{"x":3}}}' } })) });
  await p.waitForFunction(k => /Outro/.test(localStorage.getItem(k)), K); await p.waitForSelector('#dentro');
  ok(await p.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); return d.eu === 'Teste' && d.notas.Outro.x === 3; }, K), 'trazer arquivo não juntou certo');
  // versão final de outra pessoa: entra, e a montagem deste aparelho fica guardada em Versões
  await p.evaluate(k => localStorage.setItem(k, '{"eu":"Teste","times":{"Master":{"t":[["a"],["b"]],"s":[]}}}'), K);
  await p.setInputFiles('#dirArq', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ tipo: 'bagaco-diretoria', dados: { [K]: '{"final":{"times":{"Master":{"t":[["b"],["a"]],"s":[]}}}}' } })) });
  await p.waitForFunction(k => /final/.test(localStorage.getItem(k)), K); await p.waitForSelector('#dirArq', { state: 'attached' });
  ok(await p.evaluate(k => { const v = JSON.parse(localStorage.getItem(k)).versoes?.Master?.[0]; return v?.n === 'Minha montagem' && v.t[0][0] === 'a'; }, K), 'a final do arquivo apagou a montagem deste aparelho');
  await p.click('#dirApagar'); await p.waitForSelector('#dirSenha');
  ok(!(await p.evaluate(k => localStorage.getItem(k), K)), 'apagar não limpou o aparelho');
  // senha trocada: a chave guardada deixa de servir e a tela pede a nova
  await digita(p, SENHA, true); await p.waitForSelector('#dentro', { timeout: 30000 });
  const novo = await cifrar('0', 'outra senha com seis palavras aqui'); await p.unroute('**/diretoria.bin'); await p.route('**/diretoria.bin', r => r.fulfill({ body: novo }));
  await recarrega(p); ok(await p.locator('#dirSenha').count(), 'com a senha trocada, a chave antiga não podia abrir');
  await p.context().close();
}

if (arq) {
  const senha = fs.readFileSync(arq, 'utf8').match(/^Senha:\s*(.+)$/mi)[1];
  for (const [nome, op] of [['celular', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['computador', { viewport: { width: 1366, height: 768 } }]]) {
    const p = await abrirApp(op, t => erros.push(`${nome}: ${t}`)); p.on('dialog', d => d.accept());
    const foto = async n => { if (fotos) await p.screenshot({ path: path.join(fotos, `${nome}-${n}.png`) }); };
    await ir(p, '#/diretoria'); await p.waitForSelector('#dirSenha'); await foto('senha');
    ok(!(await p.evaluate(() => window.BAGACO_PART)), 'dado particular antes da senha');
    await digita(p, senha, true); await p.waitForSelector('#dirFim', { timeout: 30000 }); await foto('mesa');
    for (const a of ['mesa', 'atletas', 'nota', 'categorias', 'times', 'times&modo=campo', 'ano', 'apres', 'teste', 'volta', 'mesa&cat=Master', 'mesa&cat=Super%20Master']) {
      const r = await ir(p, '#/diretoria?aba=' + a);
      ok(!r.vazio, `${nome}: aba ${a} vazia`); ok(!r.ruim, `${nome}: texto quebrado na aba ${a}: ${r.ruim}`); ok(r.sobra <= 1, `${nome}: aba ${a} passa ${r.sobra}px da tela`);
      ok(await p.locator('#dirFim').count() === 1, `${nome}: aba ${a} sem o botão de trancar`); if (/^(nota|times)$/.test(a)) await foto(a);
    }
    // versão final fechada: nem a Mesa nem Atletas mudam os times; reaberta, muda
    const times = () => p.evaluate(k => JSON.stringify(JSON.parse(localStorage.getItem(k)).times), K);
    const mover = async () => { await ir(p, '#/diretoria?aba=mesa&cat=Master'); if (!(await p.locator('[data-mpara]').count())) await p.locator('.mesa__col [data-mp]').first().click(); await p.locator('[data-mpara]').nth(1).click(); };
    await ir(p, '#/diretoria?aba=times'); await p.click('#fechar'); const antes = await times();
    await mover(); ok(await times() === antes, `${nome}: a Mesa mudou a versão final fechada`);
    await ir(p, '#/diretoria?aba=atletas&cat=Master'); await p.locator('[data-tirar]').first().click(); ok(await times() === antes, `${nome}: tirar atleta mudou a versão final fechada`);
    await ir(p, '#/diretoria?aba=times'); await p.click('#reabrir'); await mover(); ok(await times() !== antes, `${nome}: reaberta, a Mesa devia mudar os times`);
    await ir(p, '#/'); await ir(p, '#/diretoria'); await recarrega(p); ok(await p.locator('#dirFim').count(), `${nome}: pediu a senha de novo`);
    await p.locator('#dirFim').scrollIntoViewIfNeeded(); await foto('fim'); await p.context().close();
  }
}
await sair();
for (const t of new Set(erros)) console.log('ERRO  ', t);
console.log(erros.length ? 'REPROVADO' : `APROVADO: área da Diretoria${arq ? ', com o arquivo de verdade' : ''}.`); process.exitCode = erros.length ? 1 : 0;
