// Gera app/diretoria.bin: a ferramenta da Diretoria (tem nota de atleta) cifrada com a senha.
// Uso: node ferramentas/cofre.mjs PASTA_PARTICULAR ARQUIVO_DA_SENHA
//   PASTA_PARTICULAR  onde estão posicoes.js e diretoria.js completos (nunca dentro deste repositório)
//   ARQUIVO_DA_SENHA  a senha está na linha que começa com "Senha:"
// Este repositório é público e o arquivo cifrado pode ser atacado sem limite de tentativas: a senha tem de ser sorteada e longa.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { APP, RAIZ } from './base.mjs';

const { subtle } = webcrypto, VOLTAS = 1000000, MARCA = Buffer.from('BGC1');   // iguais às de app/diretoria.js
export const limpa = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).join(' ');
const chaveDe = async (senha, sal) => subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: VOLTAS },
  await subtle.importKey('raw', Buffer.from(limpa(senha)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export const abrir = async (bin, senha) => Buffer.from(await subtle.decrypt({ name: 'AES-GCM', iv: bin.subarray(20, 32) }, await chaveDe(senha, bin.subarray(4, 20)), bin.subarray(32))).toString('utf8');
// com a mesma senha o sal continua o mesmo, para não pedir a senha de novo a quem marcou "não pedir neste aparelho"
export async function fechar(texto, senha, antigo) {
  let sal = webcrypto.getRandomValues(new Uint8Array(16));
  if (antigo) try { await abrir(antigo, senha); sal = antigo.subarray(4, 20); } catch {}
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  return Buffer.concat([MARCA, sal, iv, Buffer.from(await subtle.encrypt({ name: 'AES-GCM', iv }, await chaveDe(senha, sal), Buffer.from(texto)))]);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [pasta, arqSenha] = process.argv.slice(2);
  if (!pasta || !arqSenha) { console.error('Uso: node ferramentas/cofre.mjs PASTA_PARTICULAR ARQUIVO_DA_SENHA'); process.exit(2); }
  for (const p of [pasta, arqSenha]) if (!path.relative(RAIZ, path.resolve(p)).startsWith('..')) { console.error('A pasta particular e a senha não podem ficar dentro do repositório.'); process.exit(1); }
  const senha = fs.readFileSync(arqSenha, 'utf8').match(/^Senha:\s*(.+)$/mi)?.[1] || '';
  if (limpa(senha).split(' ').length < 6) { console.error('A senha precisa ter pelo menos 6 palavras sorteadas.'); process.exit(1); }
  // a posição de cada atleta já é pública em app/posicoes.js: aqui só vai o que é particular
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(pasta, 'posicoes.js'), 'utf8'), ctx);
  const { BAGACO_POSDET, ...part } = ctx.window;
  const texto = `Object.assign(window, ${JSON.stringify(part)});\n${fs.readFileSync(path.join(pasta, 'diretoria.js'), 'utf8')}`;
  new vm.Script(texto);
  const saida = path.join(APP, 'diretoria.bin');
  const bin = await fechar(texto, senha, fs.existsSync(saida) ? fs.readFileSync(saida) : null);
  if (await abrir(bin, senha) !== texto) throw new Error('o arquivo cifrado não abriu de volta');
  fs.writeFileSync(saida, bin); console.log(`app/diretoria.bin: ${(bin.length / 1024).toFixed(0)} KB. Trocar o nome do cache em app/sw.js antes de publicar.`);
}
