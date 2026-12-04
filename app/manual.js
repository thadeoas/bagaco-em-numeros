/* Correções manuais feitas a partir das súmulas (fotos no site oficial).
   Ficam fora do data.js para não serem apagadas quando o robô atualiza os dados.
   Escalação: [jogador, camisa, posição, titular, gols sofridos atribuídos ao goleiro (opcional)].
   Quando algum goleiro do jogo tem gols sofridos informados, só esses goleiros contam aquele jogo. */
(function () {
  const D = window.BAGACO; if (!D) return;
  const JOGADORES = { 'tadeo-goleiro': 'Tadeo - Goleiro' };
  const ESCALACOES = [
    // Tadeo (Tadeu/Thadeo) no Tottenham Master, 2º semestre de 2026, conferido nas súmulas
    ['tottenham-master-arsenal-master-2026-07-25', 'h', ['tadeo-goleiro', '01', 'g', 1, 0]],
    ['tottenham-master-newcastle-master-2026-08-22', 'h', ['tadeo-goleiro', '01', 'g', 1, 2]],
    ['tottenham-master-arsenal-master-2026-09-12', 'h', ['tadeo-goleiro', '01', 'g', 1, 1]],
    ['tottenham-master-chelsea-master-2026-09-19', 'h', ['tadeo-goleiro', '01', 'g', 1, 0]],
    ['west-ham-master-tottenham-master-2026-09-26', 'a', ['tadeo-goleiro', '01', 'g', 1, 1]],
    ['tottenham-master-newcastle-master-2026-10-17', 'h', ['tadeo-goleiro', '01', 'g', 1, 2]],
    ['tottenham-master-chelsea-master-2026-11-07', 'h', ['tadeo-goleiro', '01', 'g', 1, 0]],
    ['tottenham-master-arsenal-master-2026-11-14', 'h', ['tadeo-goleiro', '01', 'g', 1, 2]],
    // Chelsea 2 x 1 Arsenal (26/09): Tadeo e Cacu dividiram o gol, cada um meio tempo; o gol sofrido foi com o Cacu
    ['chelsea-master-arsenal-master-2026-09-26', 'h', ['tadeo-goleiro', '01', 'g', 0, 0]],
    ['chelsea-master-arsenal-master-2026-09-26', 'h', ['cacu-goleiro', '01', 'g', 1, 1]],
  ];
  Object.assign(D.P, JOGADORES);
  D.F ||= {};
  D.F['tadeo-goleiro'] = { ...(D.F['tadeo-goleiro'] || {}), f: 'img/jogadores/tadeo-goleiro.jpg' };  // foto enviada pela Diretoria
  const idx = Object.fromEntries(D.M.map((m, i) => [m[0], i]));
  for (const [id, lado, linha] of ESCALACOES) {
    const m = D.M[idx[id]]; if (!m) continue;
    const l = m[lado === 'h' ? 11 : 12], ja = l.find(x => x[0] === linha[0]);
    if (ja) Object.assign(ja, linha); else l.push(linha);
  }
})();
