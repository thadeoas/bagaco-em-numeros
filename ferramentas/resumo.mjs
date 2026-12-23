// Escreve o texto da rodada para o WhatsApp, o mesmo da página #/resumo.
// Uso: node ferramentas/resumo.mjs              (última rodada com resultado)
//      node ferramentas/resumo.mjs AAAA-MM-DD
import { abrir, ir, fechar } from './navegador.mjs';

const dia = process.argv[2];
if (dia && !/^\d{4}-\d\d-\d\d$/.test(dia)) { console.error('Use a data assim: 2026-12-12'); process.exit(2); }
const p = await abrir();
await ir(p, '#/resumo');
const texto = await p.evaluate(d => window.BG.textoRodada(d || document.querySelector('#rdata').value), dia);
await fechar();
console.log(texto || `Nenhum jogo em ${dia}.`);
process.exitCode = texto ? 0 : 1;
