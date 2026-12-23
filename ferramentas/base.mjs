// Carrega os dados do app (data.js + manual.js) fora do navegador, para as ferramentas de conferência.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const APP = path.join(RAIZ, 'app');
export const ler = f => fs.readFileSync(path.join(APP, f), 'utf8');

export function carregar({ manual = true } = {}) {
  const ctx = vm.createContext({ window: {}, console });
  for (const f of manual ? ['data.js', 'manual.js'] : ['data.js']) vm.runInContext(ler(f), ctx, { filename: f });
  return JSON.parse(JSON.stringify(ctx.window.BAGACO));
}

// Jogo: linha de D.M com nomes (formato descrito no LEIA-ME.md)
export const jogo = r => ({
  id: r[0], data: r[1], hora: r[2], sem: r[3], cat: r[4], comp: r[5], casa: r[6], fora: r[7],
  gc: r[8], gf: r[9], feito: !!r[10], escC: r[11] || [], escF: r[12] || [], ev: r[13] || [], pen: r[14] || null, sumula: r[17] || null,
});

// Recontagem própria dos números de cada atleta, sem usar o código do app.
// Sem filtro, soma a carreira. Ex. de filtro: recontar(D, m => m.sem === '2026-2º sem' && m.cat === 'Master')
export function recontar(D, filtro = () => true) {
  const T = {};
  const de = p => T[p] ||= { j: 0, v: 0, e: 0, d: 0, g: 0, gc: 0, y: 0, r: 0 };
  const jogos = D.M.map(jogo).filter(filtro);
  for (const m of jogos) {
    if (m.feito && m.gc != null) for (const [lista, a, b] of [[m.escC, m.gc, m.gf], [m.escF, m.gf, m.gc]])
      for (const [p] of lista) { const t = de(p); t.j++; t[a > b ? 'v' : a < b ? 'd' : 'e']++; }
    for (const [k, , p] of m.ev) if (p) {
      const t = de(p);
      if (k === 'G' || k === 'P') t.g++; else if (k === 'O') t.gc++; else if (k === 'Y') t.y++; else if (k === 'R' || k === 'Y2') t.r++;
    }
  }
  const ids = new Set(jogos.map(m => m.id));
  for (const [j, , p, n] of D.BG || []) if (ids.has(j)) de(p).g += n;   // gols de bolsa
  return T;
}

// Dia de hoje em Brasília. BAGACO_HOJE=AAAA-MM-DD troca a data, só para ensaios.
export const hojeBR = () => process.env.BAGACO_HOJE || new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
