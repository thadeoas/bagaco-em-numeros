/* Impacto individual (saldo ajustado) e a versão separada em ataque e defesa.
   Usado pelo Vestiário e pelo modo FIFA da final. */
(() => {
const B = window.BG, { matches } = B;
const fin = matches.filter(m => m.fin && m.hs != null);
const SEM = B.seasons[0];
// Impacto individual: saldo ajustado (o mesmo método da aba Testes, que é a medida que mais acerta vencedor).
// Cada jogo diz "o time A fez X gols a mais que o B"; a regressão divide esse saldo entre os jogadores em campo,
// descontando a força dos companheiros e dos adversários. Usa este semestre e os 3 anteriores (o jogador leva o nível dele de um time para o outro).
const SEMS = [...new Set(matches.map(m => m.season))].sort().reverse().slice(0, 4);
const IMP = (() => {
  const ms = fin.filter(m => SEMS.includes(m.season) && m.hl.length >= 7 && m.al.length >= 7);
  const ids = [...new Set(ms.flatMap(m => [...m.hl, ...m.al].map(x => x[0])))], ix = Object.fromEntries(ids.map((p, i) => [p, i]));
  const J = ms.map(m => [m.hl.map(x => ix[x[0]]), m.al.map(x => ix[x[0]]), m.hs - m.as, m.season === SEM ? 1.5 : 1]);
  const w = new Float64Array(ids.length), g = new Float64Array(ids.length), n = new Float64Array(ids.length);
  for (const [h, a] of J) { for (const i of h) n[i]++; for (const i of a) n[i]++; }
  for (let it = 0; it < 300; it++) { g.fill(0);
    for (const [h, a, d, pe] of J) { let sh = 0, sa = 0; for (const i of h) sh += w[i]; for (const i of a) sa += w[i];
      const e = ((sh / h.length - sa / a.length) * 11 - d) * pe, kh = e * 11 / h.length, ka = e * 11 / a.length;
      for (const i of h) g[i] += kh; for (const i of a) g[i] -= ka; }
    for (let i = 0; i < w.length; i++) w[i] -= 0.002 * (g[i] + 20 * w[i]); }
  const o = {}; ids.forEach((p, i) => o[p] = { v: w[i], n: n[i] }); return o;   // gols de saldo por jogo que ele acrescenta ao time (o modelo prevê saldo = média dos w de um time − do outro, × 11)
})();
// ---------- impacto separado: ataque (gols a mais que o time marca) e defesa (gols a menos que o time sofre) ----------
// Mesma ideia do saldo ajustado, mas cada jogo vira duas observações: gols do mandante e gols do visitante.
// Gols de um lado = média + ataque de quem está nesse lado − defesa de quem está do outro.
const IMP2 = (() => {
  const ms = fin.filter(m => SEMS.includes(m.season) && m.hl.length >= 7 && m.al.length >= 7);
  const ids = [...new Set(ms.flatMap(m => [...m.hl, ...m.al].map(x => x[0])))], ix = Object.fromEntries(ids.map((p, i) => [p, i]));
  const mu = ms.reduce((t, m) => t + m.hs + m.as, 0) / (2 * ms.length || 1);
  const obs = []; for (const m of ms) { const h = m.hl.map(x => ix[x[0]]), a = m.al.map(x => ix[x[0]]), pe = m.season === SEM ? 1.5 : 1; obs.push([h, a, m.hs, pe], [a, h, m.as, pe]); }
  const at = new Float64Array(ids.length), df = new Float64Array(ids.length), ga = new Float64Array(ids.length), gd = new Float64Array(ids.length);
  for (let it = 0; it < 300; it++) { ga.fill(0); gd.fill(0);
    for (const [of, de, g, pe] of obs) { let sa = 0, sd = 0; for (const i of of) sa += at[i]; for (const i of de) sd += df[i];
      const e = (mu + (sa / of.length - sd / de.length) * 11 - g) * pe, ko = e * 11 / of.length, kd = e * 11 / de.length;
      for (const i of of) ga[i] += ko; for (const i of de) gd[i] -= kd; }
    for (let i = 0; i < ids.length; i++) { at[i] -= 0.002 * (ga[i] + 20 * at[i]); df[i] -= 0.002 * (gd[i] + 20 * df[i]); } }
  const o = {}; ids.forEach((p, i) => o[p] = { a: at[i], d: df[i] }); return o;
})();
// time atual de cada jogador no semestre: o que mais aparece nos últimos 5 jogos dele
// (quem mudou de time no meio do semestre fica no novo; uma bolsa isolada não muda o time)
const TIME_ATUAL = (() => { const ult = {}; for (const m of fin.filter(x => x.season === SEM).sort((a, b) => a.date.localeCompare(b.date))) for (const [cl, l] of [[m.home, m.hl], [m.away, m.al]]) for (const [p] of l) (ult[p] ||= []).push(cl);
  const r = {}; for (const [p, l] of Object.entries(ult)) { const c = {}; for (const cl of l.slice(-5)) c[cl] = (c[cl] || 0) + 1; r[p] = Object.entries(c).sort((a, b) => b[1] - a[1] || l.lastIndexOf(b[0]) - l.lastIndexOf(a[0]))[0][0]; } return r; })();
B.impacto = { IMP, IMP2, SEMS, SEM, TIME_ATUAL };
})();
