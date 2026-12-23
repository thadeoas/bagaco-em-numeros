// Confere a leitura de uma súmula em foto: acha o jogo, liga os nomes ao cadastro e compara com os dados do site.
// Uso: node ferramentas/sumula.mjs leitura.json      (não grava nada no app)
//      node ferramentas/sumula.mjs --modelo          (mostra o formato do arquivo)
import fs from 'node:fs';
import { carregar, jogo } from './base.mjs';

const MODELO = {   // nomes inventados: exemplo com jogo real entregaria a resposta a quem está lendo a foto
  data: 'AAAA-MM-DD', hora: '10:30', categoria: 'Sênior, Master ou Super Master', casa: 'Time da Esquerda', fora: 'Time da Direita', placar: [1, 0], penaltis: null,
  atletas: { casa: [{ camisa: '99', nome: 'Fulano', presente: true, amarelo: 0, azul: 0, vermelho: 0, bolsa: false, duvida: 'presente: true = P, false = F, null = em branco ou ilegível' }], fora: [] },
  gols: [{ lado: 'casa', camisa: '99', nome: 'Fulano', minuto: null, contra: false }],
  destaque: { lado: 'casa', camisa: '99', nome: 'Fulano' }, arbitro: 'Beltrano', assistentes: ['Sicrano', null], responsavel: null, coordenadores: { casa: null, fora: null },
  observacoes: '', duvidas: ['só dúvidas que não são de um atleta'],
};
const arq = process.argv[2];
if (arq === '--modelo') { console.log(JSON.stringify(MODELO, null, 1)); process.exit(0); }
if (!arq) { console.error('Diga o arquivo da leitura. Formato: node ferramentas/sumula.mjs --modelo'); process.exit(2); }
const L = JSON.parse(fs.readFileSync(arq, 'utf8')), D = carregar();
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const camisa = s => String(s ?? '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');
const erros = [], conferir = [], duvidas = [];
const nomeClube = c => (D.C[c]?.[0] || c).split(/ [-–] /)[0].trim();
const mesmoTime = (c, escrito) => { const f = s => norm(s).replace(/^(man|m) (?=united|city|utd)/, 'manchester ').replace(/\butd\b/, 'united'), a = f(nomeClube(c)), b = f(escrito); return a === b || (b.length > 3 && (a.startsWith(b) || b.startsWith(a))); };

// ---- formato e coerência da própria folha ----
if (!/^\d{4}-\d\d-\d\d$/.test(L.data || '')) erros.push(`data fora do formato AAAA-MM-DD: ${L.data}`);
if (!Array.isArray(L.placar) || L.placar.length !== 2 || !L.placar.every(Number.isInteger)) erros.push('placar tem de ser dois números, mandante e visitante da folha');
for (const lado of ['casa', 'fora']) if (!Array.isArray(L.atletas?.[lado])) erros.push(`falta a lista de atletas: ${lado}`);
if (erros.length) { erros.forEach(e => console.log('ERRO  ', e)); process.exit(1); }
const presentes = lado => L.atletas[lado].filter(a => a.presente === true);
(['casa', 'fora']).forEach((lado, i) => {
  const g = (L.gols || []).filter(x => x.lado === lado).length;   // gol contra entra no lado do time beneficiado
  if (g !== L.placar[i]) conferir.push(`${L[lado]}: a folha marca ${L.placar[i]} gol(s) e a leitura tem ${g} autor(es)`);
  if (presentes(lado).length < 7) conferir.push(`${L[lado]}: só ${presentes(lado).length} presentes lidos (o mínimo para jogar é 7)`);
  const cs = L.atletas[lado].map(a => camisa(a.camisa)).filter(Boolean), rep = cs.filter((c, k) => cs.indexOf(c) !== k);
  if (rep.length) conferir.push(`${L[lado]}: camisa repetida ${[...new Set(rep)].join(', ')}`);
});
for (const g of L.gols || []) { const time = g.contra ? (g.lado === 'casa' ? 'fora' : 'casa') : g.lado, a = L.atletas[time].find(x => camisa(x.camisa) === camisa(g.camisa));
  if (a && !a.presente) conferir.push(`gol de ${g.nome}, que está como ausente na folha`); if (!a) conferir.push(`gol da camisa ${g.camisa} (${g.nome}), que não está na lista do time`); }

// ---- jogo nos dados do site ----
const cands = D.M.map(jogo).filter(m => m.data === L.data && (!L.categoria || norm(m.cat) === norm(L.categoria)));
let m = cands.find(x => mesmoTime(x.casa, L.casa) && mesmoTime(x.fora, L.fora)), troca = false;
if (!m) { m = cands.find(x => mesmoTime(x.casa, L.fora) && mesmoTime(x.fora, L.casa)); troca = !!m; }
const previsto = !!(m && D.PREVISTOS?.[m.id]);
console.log(m ? `Jogo: ${m.id}${troca ? ' (mandante e visitante trocados em relação à folha)' : ''}${previsto ? ' (montado pelo app; o site ainda não publicou a página)' : ''}` : 'Jogo: ainda não está nos dados do site.');
if (!m) for (const x of cands.filter(x => [L.casa, L.fora].some(t => mesmoTime(x.casa, t) || mesmoTime(x.fora, t)))) conferir.push(`nessa data há ${nomeClube(x.casa)} x ${nomeClube(x.fora)}: confira os nomes dos times`);

// ---- nomes: escalação do jogo, depois elenco do time no semestre, depois cadastro inteiro ----
const sem = `${L.data.slice(0, 4)}-${+L.data.slice(5, 7) <= 6 ? 1 : 2}º sem`;
const clube = Object.fromEntries(['casa', 'fora'].map(lado => { const h = (lado === 'casa') !== troca;
  return [lado, m ? (h ? m.casa : m.fora) : [...new Set(D.M.map(jogo).filter(x => x.sem === sem && (!L.categoria || x.cat === L.categoria)).flatMap(x => [x.casa, x.fora]))].find(c => mesmoTime(c, L[lado])) || null]; }));
const partes = id => { const n = D.P[id] || id; return [norm(n), ...n.split(/\s+[-–]\s+/).map(norm), ...[...n.matchAll(/\((.*?)\)/g)].map(x => norm(x[1]))]; };
const elenco = c => { const o = {}; for (const x of D.M.map(jogo)) if (x.sem === sem && x.data <= L.data) for (const [cl, l] of [[x.casa, x.escC], [x.fora, x.escF]]) if (cl === c) for (const [p, no] of l) (o[p] ||= new Set()).add(camisa(no)); return o; };
// nota: 3 igual, 2 todas as palavras, 1 parecido (letra trocada ou começo igual), 0 nada
const liso = s => s.replace(/(.)\1/g, '$1').replace(/y/g, 'i').replace(/ph/g, 'f');
const dist = (a, b) => { let l = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (a[i - 1] !== b[j - 1])); l = n; } return l[b.length]; };
const perto = (a, b) => { a = liso(a); b = liso(b); const n = Math.min(a.length, b.length); return a === b || (n > 3 && (a.startsWith(b) || b.startsWith(a))) || (n > 2 && dist(a, b) <= (n > 5 ? 2 : 1)); };
const semGol = s => s.replace(/\bgoleiro\b/, '').trim();
function nota(id, nome) {
  const b = semGol(norm(nome)), ps = partes(id).map(semGol).filter(Boolean); if (!b) return 0;
  if (ps.some(s => s.replace(/ /g, '') === b.replace(/ /g, ''))) return 3;
  const pal = b.split(' ').filter(w => w.length > 2); if (pal.length && ps.some(s => pal.every(w => s.split(' ').includes(w)))) return 2;
  return ps.some(s => perto(s.replace(/ /g, ''), b.replace(/ /g, '')) || s.split(' ').some(x => x.length > 2 && pal.some(w => perto(x, w)))) ? 1 : 0;
}
// Ordem: escalação do jogo no site, elenco do time no semestre, cadastro inteiro. A camisa vale mais que um nome só parecido.
function achar(nome, no, c, esc) {
  const el = c ? elenco(c) : {}, cam = camisa(no);
  const busca = (ids, temCamisa) => { const l = ids.map(id => ({ id, n: nota(id, nome), c: !!cam && temCamisa(id) })).filter(x => x.n || x.c).map(x => ({ ...x, v: x.n * 2 + (x.c ? 3 : 0) })).sort((a, b) => b.v - a.v);
    return l[0] && l[0].v !== l[1]?.v ? l[0] : null; };
  const a = busca(esc.map(x => x[0]), id => esc.some(x => x[0] === id && camisa(x[1]) === cam)) ; if (a && (a.n >= 2 || a.c)) return { id: a.id, certo: a.n > 0, como: a.n ? '' : 'só pela camisa no site' };
  const b = busca(Object.keys(el), id => el[id].has(cam)); if (b && (b.n >= 2 || (b.n && b.c))) return { id: b.id, certo: true, como: '' };
  const dica = Object.keys(el).filter(id => cam && el[id].has(cam)).map(p => D.P[p]).join(' ou ');
  const d = Object.keys(D.P).map(id => [id, nota(id, nome)]).filter(x => x[1] >= 2).sort((x, y) => y[1] - x[1]);
  return { id: d.length && d[0][1] !== d[1]?.[1] ? d[0][0] : null, certo: false, como: 'nome fora do elenco do time', dica };
}
const ligados = {};
for (const lado of ['casa', 'fora']) {
  const h = (lado === 'casa') !== troca, noJogo = m ? (h ? m.escC : m.escF) : [];
  ligados[lado] = L.atletas[lado].map(a => ({ ...a, ...achar(a.nome, a.camisa, clube[lado], noJogo) }));
  console.log(`\n${L[lado]}: ${presentes(lado).length} presentes de ${L.atletas[lado].length} na folha`);
  for (const a of ligados[lado]) {
    const cartoes = [a.amarelo ? `${a.amarelo} amarelo` : '', a.azul ? 'AZ' : '', a.vermelho ? 'vermelho' : '', a.bolsa ? 'bolsa' : ''].filter(Boolean).join(', ');
    console.log(`  ${a.presente === true ? 'P' : a.presente === false ? 'F' : '?'} ${String(a.camisa || '').padStart(2)} ${a.nome} -> ${a.id ? `${D.P[a.id]} [${a.id}]${a.certo ? '' : ` ? ${a.como}`}` : 'NÃO ACHEI'}${cartoes ? ` (${cartoes})` : ''}`);
    const dica = a.dica ? `; a camisa ${a.camisa} do time foi de ${a.dica}` : '';
    if (a.presente && !a.id) conferir.push(`${L[lado]}: não achei "${a.nome}" no cadastro${dica}`);
    else if (a.presente && !a.certo) conferir.push(`${L[lado]}: "${a.nome}" (${a.camisa}) parece ${D.P[a.id]}, ${a.como}${dica}`);
    if (a.presente !== true && a.presente !== false) conferir.push(`${L[lado]}: ${a.nome} (${a.camisa}) está com a presença em branco ou ilegível`);
    if (a.duvida) duvidas.push(`${L[lado]}, ${a.nome}: ${a.duvida}`);
  }
}
// ---- comparação com o site ----
if (m?.feito && !previsto) {
  const site = troca ? [m.gf, m.gc] : [m.gc, m.gf];
  if (site.join() !== L.placar.join()) conferir.push(`PLACAR diferente: folha ${L.placar.join(' x ')}, site ${site.join(' x ')} (pode ser decisão da liga; veja os comentários do jogo)`);
  for (const lado of ['casa', 'fora']) {
    const h = (lado === 'casa') !== troca, linhas = h ? m.escC : m.escF, esc = linhas.map(x => x[0]), foto = ligados[lado].filter(a => a.presente && a.id).map(a => a.id);
    if (!esc.length) { conferir.push(`${L[lado]}: o site não tem a escalação deste jogo`); continue; }
    const so = (x, y) => x.filter(p => !y.includes(p)).map(p => D.P[p]);
    if (so(foto, esc).length) conferir.push(`${L[lado]}: presente na folha e fora do site: ${so(foto, esc).join(', ')}`);
    for (const a of ligados[lado]) { const x = linhas.find(y => y[0] === a.id); if (x && camisa(x[1]) && camisa(a.camisa) && camisa(x[1]) !== camisa(a.camisa)) conferir.push(`${L[lado]}: ${D.P[a.id]} com a camisa ${a.camisa} na folha e ${x[1]} no site`); }
    if (so(esc, foto).length) conferir.push(`${L[lado]}: no site e não como presente na folha: ${so(esc, foto).join(', ')}`);
  }
  const conta = l => { const c = {}; for (const k of l) c[k] = (c[k] || 0) + 1; return c; };
  const ladoSite = l => (l === 'h') !== troca ? 'casa' : 'fora';
  const doId = (lado, no, nome) => { const a = ligados[lado].find(x => camisa(x.camisa) && camisa(x.camisa) === camisa(no)) || ligados[lado].find(x => norm(x.nome) === norm(nome)); return a?.id || null; };
  const gF = conta((L.gols || []).map(g => { const t = g.contra ? (g.lado === 'casa' ? 'fora' : 'casa') : g.lado; return `${g.contra ? 'gol contra' : 'gol'} de ${D.P[doId(t, g.camisa, g.nome)] || g.nome}`; }));
  const gS = conta(m.ev.filter(e => 'GPO'.includes(e[0]) && e[2]).map(e => `${e[0] === 'O' ? 'gol contra' : 'gol'} de ${D.P[e[2]]}`));
  const cF = conta(['casa', 'fora'].flatMap(l => ligados[l].flatMap(a => [...Array(a.amarelo || 0).fill(`amarelo de ${D.P[a.id] || a.nome}`), ...(a.vermelho ? [`vermelho de ${D.P[a.id] || a.nome}`] : [])])));
  const cS = conta(m.ev.filter(e => ['Y', 'Y2', 'R'].includes(e[0]) && e[2]).map(e => `${e[0] === 'Y' ? 'amarelo' : 'vermelho'} de ${D.P[e[2]]}`));
  for (const [f, s] of [[gF, gS], [cF, cS]]) for (const k of new Set([...Object.keys(f), ...Object.keys(s)])) if ((f[k] || 0) !== (s[k] || 0)) conferir.push(`${k}: ${f[k] || 0} na folha, ${s[k] || 0} no site`);
  const su = D.SU?.[m.id];
  if (su) {
    const dq = L.destaque?.nome ? doId(L.destaque.lado, L.destaque.camisa, L.destaque.nome) : null;
    if (su[0] && !L.destaque?.nome) conferir.push(`destaque: em branco na leitura, app ${su[0]}`); else if (L.destaque?.nome && dq !== su[2]) conferir.push(`destaque: folha ${L.destaque.nome}, app ${su[0] || 'em branco'}`);
    if (norm(su[3]) !== norm(L.arbitro)) conferir.push(`árbitro: folha ${L.arbitro || 'em branco'}, app ${su[3] || 'em branco'}`);
    const as = l => (l || []).filter(Boolean).map(norm).sort().join('|'), txt = l => (l || []).filter(Boolean).join(' e ') || 'em branco';
    if (as(su[4]) !== as(L.assistentes)) conferir.push(`assistentes: folha ${txt(L.assistentes)}, app ${txt(su[4])}`);
  }
} else console.log('\nSem resultado publicado no site para comparar: a leitura vale como rascunho até o site publicar.');
for (const d of L.duvidas || []) duvidas.push(d);
const lista = (t, l) => l.length && console.log(`\n${t} (${new Set(l).size}):\n` + [...new Set(l)].map(c => '- ' + c).join('\n'));
lista('CONFERIR', conferir); lista('DÚVIDAS DE LEITURA', duvidas);
if (!conferir.length) console.log(m?.feito && !previsto ? '\nTudo bate com o site.' : '\nA folha está coerente.');
