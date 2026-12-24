// Escreve notificacoes.json: os textos das notificações de resultado e de escala, a partir dos dados que vão ao ar.
// Uso (no publicar.yml, depois do ocultar.mjs): node ferramentas/notificacoes.mjs PASTA_DO_APP
// Sem pasta, só mostra na tela. BAGACO_HOJE=AAAA-MM-DD troca a data, para testes.
//
// Cada aviso: k (chave: o que já foi enviado não volta), desde/ate (dias em que vale), titulo, corpo, url, tag
// (o mais novo troca o anterior na tela) e t { time: o mesmo, só do jogo dele }.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { APP, jogo, hojeBR } from './base.mjs';

const pasta = process.argv[2] && path.resolve(process.argv[2]);
const ctx = vm.createContext({ window: {}, console });
for (const f of ['data.js', 'manual.js']) vm.runInContext(fs.readFileSync(path.join(pasta || APP, f), 'utf8'), ctx, { filename: f });
const D = JSON.parse(JSON.stringify(ctx.window.BAGACO));

const mais = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dia = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const semana = d => new Date(d + 'T12:00:00Z').toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' }).replace('-feira', '');
const hora = h => h ? h.replace(':', 'h').replace('h00', 'h').replace(/^0/, '') : '';
const nome = c => D.C[c][0].split(/\s+[-–]\s+/)[0].replace(/^Manchester /, 'Man. ');
const hoje = hojeBR();
const jogos = D.M.map(jogo).filter(m => !m.id.startsWith('previsto-') && D.C[m.casa] && D.C[m.fora]);
const porHora = (a, b) => (a.hora || '99').localeCompare(b.hora || '99') || a.id.localeCompare(b.id);
const dias = f => [...new Set(jogos.filter(f).map(m => m.data))].sort();
const link = m => '#/jogo/' + encodeURIComponent(m.id);
const placar = m => `${nome(m.casa)} ${m.gc} x ${m.gf} ${nome(m.fora)}` + (m.pen ? ` (${m.pen[0]} x ${m.pen[1]} nos pênaltis)` : '');
const avisos = [];

// ---- Resultados da última semana ----
const temPlacar = m => m.feito && Number.isInteger(m.gc) && Number.isInteger(m.gf);
for (const d of dias(m => temPlacar(m) && m.data <= hoje && m.data >= mais(hoje, -8))) {
  const l = jogos.filter(m => m.data === d && temPlacar(m)).sort(porHora), t = {}, tag = 'r-' + d;
  for (const m of l) for (const c of [m.casa, m.fora]) t[c] = { k: `r:${d}:${c}`, titulo: placar(m), corpo: `${m.cat}, ${dia(d)}. Toque para ver gols e cartões.`, url: link(m), tag: tag + '-' + m.id };
  avisos.push({ k: `r:${d}:${l.length}`, desde: d, ate: mais(d, 8), titulo: `Resultados de ${semana(d)}, ${dia(d)}`, corpo: l.map(placar).join('\n'), url: '#/jogos', tag, t });
}

// ---- Escala: jogos e horários das próximas rodadas. Com a arbitragem escalada sai logo; sem ela, na véspera ----
for (const d of dias(m => !m.feito && m.data >= hoje && m.data <= mais(hoje, 14))) {
  const l = jogos.filter(m => m.data === d && !m.feito).sort(porHora), t = {}, tag = 'e-' + d;
  const arb = l.some(m => D.ESC?.[m.id]), quando = `${semana(d)}, ${dia(d)}`;
  // a chave leva o horário: se o jogo mudar de hora depois do aviso, sai outro. Conta também o jogo do dia que já acabou
  const horas = f => jogos.filter(m => m.data === d && f(m)).sort((a, b) => a.id.localeCompare(b.id)).map(m => (m.hora || '').replace(':', '')).join('-');
  for (const m of l) for (const c of [m.casa, m.fora]) t[c] = { k: `e:${d}:${c}:${horas(x => x.casa === c || x.fora === c)}`, titulo: `${nome(m.casa)} x ${nome(m.fora)}`, corpo: `${m.cat}, ${quando}${m.hora ? ' às ' + hora(m.hora) : ''}.${D.ESC?.[m.id] ? ' Árbitro: ' + D.ESC[m.id][0] + '.' : ''}`, url: link(m), tag: tag + '-' + m.id };
  avisos.push({ k: `e:${d}:${horas(() => true)}`, desde: arb ? hoje : mais(d, -1), ate: d, titulo: `${arb ? 'Jogos e árbitros' : 'Jogos'} de ${quando}`, corpo: l.map(m => [hora(m.hora), `${nome(m.casa)} x ${nome(m.fora)}`].filter(Boolean).join(' ')).join('\n'), url: '#/jogos', tag, t });
}

const sem = jogos.map(m => m.sem).sort().at(-1);
const saida = { gerado: hoje, clubes: [...new Set(jogos.filter(m => m.sem === sem).flatMap(m => [m.casa, m.fora]))].sort(), avisos };
if (pasta) { fs.writeFileSync(path.join(pasta, 'notificacoes.json'), JSON.stringify(saida) + '\n'); console.log(`${avisos.length} avisos em notificacoes.json.`); }
else console.log(JSON.stringify(saida, null, 1));
