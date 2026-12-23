// Monta e confere a tabela de jogos dos turnos (todos contra todos) aos sábados.
// Uso: node ferramentas/tabela.mjs config.json saida.csv     monta, confere e grava
//      node ferramentas/tabela.mjs config.json saida.csv 50  testa 50 sementes e fica com a mais equilibrada
//      node ferramentas/tabela.mjs --conferir tabela.csv [config.json]   confere uma tabela pronta, com as folgas e horários do config
// CSV: data;hora;fase;categoria;mandante;visitante. Em fase, "1º" e "2º" são turnos de todos contra todos; outro texto
// ("3º turno", "Semifinal", "Final") só tem conferidos dia, horário e time repetido.
//      node ferramentas/tabela.mjs --modelo                  mostra o formato do config
import fs from 'node:fs';
const MODELO = { inicio: '2027-01-30', semJogo: ['2027-02-06', '2027-03-27'], fim: null, horarios: ['10:30', '12:00', '13:30', '15:00', '16:30'], turnos: 2,
  categorias: { 'Sênior': ['Time A', 'Time B', 'Time C', 'Time D', 'Time E', 'Time F'], Master: ['Time G', 'Time H', 'Time I', 'Time J', 'Time K', 'Time L'] }, semente: 1 };
const [a1, a2, a3] = process.argv.slice(2);
const COLUNAS = ['data', 'hora', 'fase', 'categoria', 'mandante', 'visitante'];
const fmt = d => d.split('-').reverse().join('/');
const mais = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

function conferir(J, H, C, quieto) {
  const log = quieto ? () => {} : console.log, erros = [], T = {}, dias = [...new Set(J.map(j => j.data))].sort(), vagas = new Set(), pares = {};
  for (const j of J) {
    if (C?.semJogo?.includes(j.data)) erros.push(`jogo marcado em dia de folga: ${fmt(j.data)}`);
    if (C?.fim && j.data > C.fim) erros.push(`${fmt(j.data)} passa do limite ${fmt(C.fim)}`);
    if (C && !C.horarios.includes(j.hora)) erros.push(`horário fora da lista: ${fmt(j.data)} ${j.hora}`);
    if (new Date(j.data + 'T12:00:00Z').getUTCDay() !== 6) erros.push(`${fmt(j.data)} não é sábado`);
    const v = j.data + j.hora; if (vagas.has(v)) erros.push(`dois jogos em ${fmt(j.data)} ${j.hora}`); vagas.add(v);
    if (j.casa === j.fora) erros.push(`${j.casa} contra ele mesmo em ${fmt(j.data)}`);
    for (const t of [j.casa, j.fora]) { const o = T[`${t} (${j.cat})`] ||= { cat: j.cat, dias: [], horas: {}, casa: 0, n: 0 }; if (o.dias.includes(j.data)) erros.push(`${t} (${j.cat}) joga duas vezes em ${fmt(j.data)}`); o.dias.push(j.data); o.n++; o.horas[j.hora] = (o.horas[j.hora] || 0) + 1; }
    T[`${j.casa} (${j.cat})`].casa++;
    if (!Number.isInteger(j.turno)) continue;
    const k = [j.cat, j.turno, ...[j.casa, j.fora].sort()].join('|'); pares[k] = (pares[k] || 0) + 1;
  }
  const R = J.filter(j => Number.isInteger(j.turno)), porCat = {}; for (const j of R) for (const t of [j.casa, j.fora]) (porCat[j.cat] ||= new Set()).add(t);
  for (const t of new Set(R.map(j => j.turno))) for (const [cat, s] of Object.entries(porCat)) { if (!R.some(j => j.cat === cat && j.turno === t)) { erros.push(`${cat} sem jogos no ${t}º turno`); continue; } const l = [...s].sort();
    l.forEach((x, i) => l.slice(i + 1).forEach(y => { const n = pares[[cat, t, x, y].join('|')] || 0; if (n !== 1) erros.push(`${cat}, ${t}º turno: ${x} x ${y} aparece ${n} vez(es)`); })); }
  for (const cat of Object.keys(porCat)) { const ts = [...new Set(R.map(j => j.turno))].sort((x, y) => x - y); ts.slice(1).forEach((t, i) => { const ult = R.filter(j => j.cat === cat && j.turno === ts[i]).map(j => j.data).sort().at(-1), pri = R.filter(j => j.cat === cat && j.turno === t).map(j => j.data).sort()[0]; if (ult && pri && pri <= ult) erros.push(`${cat}: o ${t}º turno começa antes de acabar o anterior`); }); }
  log(`${J.length} jogos em ${dias.length} sábados, de ${fmt(dias[0])} a ${fmt(dias.at(-1))}.`);
  log(`\nTime | jogos | mandante | ${H.join(' | ')} | maior espera | sábados seguidos`);
  let nota = 0;   // quanto menor, mais equilibrada: horários desiguais, espera longa e sequência longa
  for (const [t, o] of Object.entries(T)) {
    o.dias.sort(); const esp = o.dias.slice(1).map((d, i) => (new Date(d) - new Date(o.dias[i])) / 6048e5), mx = Math.max(0, ...esp); let seq = 1, ms = 1; for (const e of esp) { seq = e === 1 ? seq + 1 : 1; ms = Math.max(ms, seq); }
    const hs = H.map(h => o.horas[h] || 0); nota += (Math.max(...hs) - Math.min(...hs)) + Math.max(0, mx - 2) * 2 + Math.max(0, ms - 4) * 2 + Math.abs(2 * o.casa - o.n);
    log(`${t} | ${o.n} | ${o.casa} | ${hs.join(' | ')} | ${mx} semana(s) | ${ms}`);
  }
  erros.forEach(e => log('ERRO  ', e)); log(`\nDesequilíbrio: ${nota} (menor é melhor; serve para comparar opções).`);
  log(erros.length ? `REPROVADA: ${erros.length} erro(s).` : 'APROVADA: ninguém joga duas vezes no dia, e nos turnos todos se enfrentam uma vez, sem misturar um turno com o outro.');
  return { ok: !erros.length, nota };
}
const lerCsv = f => { const [cab, ...ls] = fs.readFileSync(f, 'utf8').replace(/^\ufeff/, '').trim().split(/\r?\n/), sep = cab.includes(';') ? ';' : ','; if (cab.toLowerCase() !== COLUNAS.join(sep)) { console.error(`A primeira linha tem de ser: ${COLUNAS.join(';')}`); process.exit(2); }
  return ls.map((l, i) => { const v = l.split(sep).map(x => x.trim()); if (v.length !== 6) { console.error(`Linha ${i + 2} com ${v.length} colunas em vez de 6`); process.exit(2); } const [data, hora, fase, cat, casa, fora] = v; return { data: /\//.test(data) ? data.split('/').reverse().join('-') : data, hora, cat, turno: /^\dº?$/.test(fase) ? parseInt(fase) : fase, casa, fora }; }); };
const lerConfig = f => { const C = JSON.parse(fs.readFileSync(f, 'utf8')), ruim = []; const dia = (n, d) => { if (!/^\d{4}-\d\d-\d\d$/.test(d) || isNaN(new Date(d))) ruim.push(`${n}: use AAAA-MM-DD, veio "${d}"`); else if (n !== 'fim' && new Date(d + 'T12:00:00Z').getUTCDay() !== 6) ruim.push(`${n}: ${fmt(d)} não é sábado`); };
  dia('inicio', C.inicio); (C.semJogo || []).forEach(d => dia('semJogo', d)); if (C.fim) dia('fim', C.fim);
  for (const [c, l] of Object.entries(C.categorias)) { if (new Set(l).size !== l.length || l.length < 3) ruim.push(`${c}: precisa de 3 times ou mais, sem repetir`); if (l.some(t => /[;\n]/.test(t))) ruim.push(`${c}: nome de time não pode ter ponto e vírgula`); }
  if (ruim.length) { ruim.forEach(x => console.error(x)); process.exit(2); } return C; };
if (!a1) { console.error('Uso: node ferramentas/tabela.mjs config.json saida.csv  (ou --conferir tabela.csv, ou --modelo)'); process.exit(2); }
if (a1 === '--modelo') { console.log(JSON.stringify(MODELO, null, 1)); process.exit(0); }
if (a1 === '--conferir') { const J = lerCsv(a2), C = a3 ? lerConfig(a3) : null; process.exit(conferir(J, C?.horarios || [...new Set(J.map(j => j.hora))].sort(), C).ok ? 0 : 1); }

const C = lerConfig(a1), H = C.horarios, cats = Object.keys(C.categorias), V = H.length;
let sem = (C.semente || 1) >>> 0; const rnd = () => { sem = (sem + 0x6D2B79F5) >>> 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pares = cats.flatMap(cat => { const l = C.categorias[cat]; return l.flatMap((x, i) => l.slice(i + 1).map((y, k) => (i + k) % 2 ? { cat, casa: y, fora: x } : { cat, casa: x, fora: y })); });
const nome = (j, t) => j.cat + '|' + t;
// dias de um turno: troca jogos de dia até ninguém jogar duas vezes e as categorias ficarem bem divididas
function dividir(nd, antes) {
  const vag = []; for (let d = 0; d < nd; d++) for (let v = 0; v < V; v++) vag.push(null);
  const ordem = pares.map(p => [rnd(), p]).sort((x, y) => x[0] - y[0]).map(x => x[1]); ordem.forEach((p, i) => { vag[Math.floor(i / V) * V + i % V] = p; });
  const media = Object.fromEntries(cats.map(c => [c, pares.filter(p => p.cat === c).length / nd]));
  const custoDia = d => { const l = vag.slice(d * V, d * V + V).filter(Boolean), s = {}; let k = 0; for (const j of l) for (const t of [j.casa, j.fora]) { const n = nome(j, t); if (s[n]) k += 100; s[n] = 1; }
    for (const c of cats) { const n = l.filter(j => j.cat === c).length; k += Math.max(0, Math.abs(n - media[c]) - 0.999) * 12; } return k; };
  const espera = () => { let k = 0; const u = { ...antes }; const cont = {}; for (let d = 0; d < nd; d++) for (const j of vag.slice(d * V, d * V + V)) if (j) for (const t of [j.casa, j.fora]) { const n = nome(j, t), g = d - (u[n] ?? d - 1); if (g > 2) k += (g - 2) ** 2 * 3; u[n] = d; cont[n] = 1; } for (const n in cont) { const g = nd - u[n]; if (g > 2) k += g - 2; } return k; };
  let c = Array.from({ length: nd }, (_, d) => custoDia(d)).reduce((x, y) => x + y, 0) + espera(), melhor = c, guarda = [...vag];
  const N = 40000; for (let i = 0; i < N && melhor > 0; i++) { const x = Math.floor(rnd() * vag.length), y = Math.floor(rnd() * vag.length), dx = Math.floor(x / V), dy = Math.floor(y / V); if (dx === dy || (!vag[x] && !vag[y])) continue;
    [vag[x], vag[y]] = [vag[y], vag[x]]; const n = Array.from({ length: nd }, (_, d) => custoDia(d)).reduce((p, q) => p + q, 0) + espera(); const temp = 8 * (1 - i / N) + 0.01;
    if (n <= c || rnd() < Math.exp((c - n) / temp)) { c = n; if (c < melhor) { melhor = c; guarda = [...vag]; } } else [vag[x], vag[y]] = [vag[y], vag[x]]; }
  return { custo: melhor, dias: Array.from({ length: nd }, (_, d) => guarda.slice(d * V, d * V + V).filter(Boolean)) };
}
const datas = []; for (let d = C.inicio; datas.length < 60; d = mais(d, 7)) if (!(C.semJogo || []).includes(d)) datas.push(d);
const maxDia = cats.reduce((s, c) => s + Math.floor(C.categorias[c].length / 2), 0);
function montar(semente) {
  sem = semente >>> 0;
  const J = [], horas = {}; let base = 0, antes = {};
  for (let t = 1; t <= C.turnos; t++) {
    let nd = Math.max(Math.ceil(pares.length / Math.min(V, maxDia)), ...cats.map(c => C.categorias[c].length - 1)), r;
    for (;; nd++) { r = null; for (let k = 0; k < 4; k++) { const x = dividir(nd, antes); if (!r || x.custo < r.custo) r = x; if (!r.custo) break; } if (r.custo < 100 || nd > 40) break; }
    r.dias.forEach((l, d) => { // horário: quem jogou menos naquele horário tem preferência
      const livres = H.slice(0, l.length), perms = (a) => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
      let best = null; const cand = l.length <= 7 ? perms(l) : Array.from({ length: 5000 }, () => l.map(x => [rnd(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]));
      for (const p of cand) { let k = 0; p.forEach((j, i) => { for (const x of [j.casa, j.fora]) k += (2 * (horas[nome(j, x) + livres[i]] || 0) + 1); if (i && p[i - 1].cat === j.cat) k += 1.5; }); k += rnd() * 0.01; if (!best || k < best[0]) best = [k, p]; }
      best[1].forEach((j, i) => { const inv = t % 2 === 0; for (const x of [j.casa, j.fora]) { horas[nome(j, x) + livres[i]] = (horas[nome(j, x) + livres[i]] || 0) + 1; antes[nome(j, x)] = d - r.dias.length; } J.push({ data: datas[base + d], hora: livres[i], cat: j.cat, turno: t, casa: inv ? j.fora : j.casa, fora: inv ? j.casa : j.fora }); });
    });
    base += r.dias.length;
  }
  return J;
}
const inicio = Date.now(), n = Math.max(1, +a3 || 1); let melhor = null, feitas = 0;
for (; feitas < n && (!melhor || Date.now() - inicio < 40000); feitas++) { const semente = (C.semente || 1) + feitas, J = montar(semente), r = conferir(J, H, C, true); if (!melhor || (r.ok && !melhor.r.ok) || (r.ok === melhor.r.ok && r.nota < melhor.r.nota)) melhor = { J, r, semente }; }
const { J } = melhor, { ok } = conferir(J, H, C);
console.log(`Semente ${melhor.semente}, a melhor de ${feitas}${feitas < n ? ` (parei em 40 segundos; pediu ${n})` : ''}.`);
if (a2 && ok) { fs.writeFileSync(a2, '\ufeff' + COLUNAS.join(';') + '\n' + J.map(j => [fmt(j.data), j.hora, j.turno + 'º', j.cat, j.casa, j.fora].join(';')).join('\n') + '\n'); console.log(`Gravada em ${a2}`); }
else if (a2) console.log('Não gravei: a tabela foi reprovada.');
process.exitCode = ok ? 0 : 1;
