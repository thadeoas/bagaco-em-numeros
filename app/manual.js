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
  // Destaque do jogo e arbitragem lidos das fotos das súmulas (escritos à mão: pode haver erro de leitura)
  // jogo: [nome escrito, lado do time (h/a), jogador, árbitro, [assistentes]]
  D.SU = Object.assign(D.SU || {}, {"tottenham-master-arsenal-master-2026-07-25":["Decinho","h","decinho","Douglas",["Wendel","Tatá"]],
    "fulham-sênior-liverpool-sênior-2026-07-25":["Du Teodoro","a","du-teodoro","Tatá",["Wendel","Douglas"]],
    "chelsea-master-newcastle-master-2026-07-25":["Saqueto","a","saqueto","Tatá",["Wendel","Douglas"]],
    "aston-villa-sênior-manchester-united-sênior-2026-07-25":["Nelson M.","h","nelson-miori","Tots",["Flávio","Jucivan"]],
    "west-ham-master-burnley-master-2026-07-25":["Grau","h","grau","Tots",["Jucivan","Flávio"]],
    "liverpool-sênior-everton-sênior-2026-08-01":["Du Teodoro","h","du-teodoro","Tots",["Wendel","Rafael"]],
    "tottenham-master-chelsea-master-2026-08-01":["Ivair","a","ivair-aparecido","Rafael",["Tots","Wendel"]],
    "aston-villa-sênior-manchester-city-sênior-2026-08-01":["Edu","h","edu-eduardo-siqueira","Tots",["Wendel","Rafael"]],
    "arsenal-master-newcastle-master-2026-08-01":["Palmital","a","palmital","Tatá",["Alexandre","Flávio"]],
    "fulham-sênior-manchester-united-sênior-2026-08-01":["Peixe","a","peixe-fabbio-luis","Tatá",["Flávio","Alexandre"]],
    "burnley-master-newcastle-master-2026-08-08":["Fraga","h","fraga-jorge-alberto","Douglas",["Faustino","Alexandre"]],
    "aston-villa-sênior-everton-sênior-2026-08-08":["Marquinhos","h","marquinhos-urban","Faustino",["Zé","Douglas"]],
    "west-ham-master-tottenham-master-2026-08-08":["Salah","a","salah","Faustino",["Alexandre","Douglas"]],
    "fulham-sênior-manchester-city-sênior-2026-08-08":["Rodrigo Gaspar","a","rodrigo-gaspar","Tots",["Rodrigo","Marcelo Augusto"]],
    "chelsea-master-arsenal-master-2026-08-08":["Luis Pity","a","luis-pity","Tots",["Marcelo Augusto","Rodrigo"]],
    "manchester-city-sênior-manchester-united-sênior-2026-08-15":["Fabiano","a","fabiano-schwarz","Damaceno",["David","Rafael"]],
    "arsenal-master-west-ham-master-2026-08-15":["Cidão","a","cidao-goleiro","David",["Rafael","Damaceno"]],
    "everton-sênior-fulham-sênior-2026-08-15":["Edson Moura","h","edson-moura","Damaceno",["Jucivan","Rafael"]],
    "tottenham-master-burnley-master-2026-08-15":["Junior","h","junior-ivaldo","Tots",["Alexandre","Jucivan"]],
    "liverpool-sênior-aston-villa-sênior-2026-08-15":["MBZ Marcelo","a","mbz-marcelo","Tots",["Jucivan","Alexandre"]],
    "chelsea-master-west-ham-master-2026-08-22":["Fernando (9)","a","fernando-sobreira","Alexandre",["Wendel","Damaceno"]],
    "manchester-city-sênior-liverpool-sênior-2026-08-22":["Fernando Lima","a","fernandinho-lima","Damaceno",["Alexandre","Wendel"]],
    "arsenal-master-burnley-master-2026-08-22":["Nono","a","nono","Renan",["Alê","Wendel"]],
    "manchester-united-sênior-everton-sênior-2026-08-22":["Mario Silva","a","mario-silva","Renan",["Augusto","Douglas"]],
    "tottenham-master-newcastle-master-2026-08-22":["Mauri","a","mauri-ressurreicao","Douglas",["Augusto","Renan"]],
    "fulham-sênior-aston-villa-sênior-2026-08-29":["Diogo Leite","h","diego-leite","Rafael",["Camargo","Marinho"]],
    "burnley-master-chelsea-master-2026-08-29":["Olavo","h","olavo-diniz","Camargo",["Marinho","Rafael"]],
    "liverpool-sênior-manchester-united-sênior-2026-08-29":["Fabio (goleiro)","a","fabio-careca","Rafael",["Camargo","Marinho"]],
    "newcastle-master-west-ham-master-2026-08-29":["Bene","h","bene-rofino","Damaceno",["Gustavo","Augusto"]],
    "everton-sênior-manchester-city-sênior-2026-08-29":["Coelho","h","coelho","Gustavo",["Augusto","Damaceno"]],
    "tottenham-master-arsenal-master-2026-09-12":["Humberto","h","humberto","Douglas",["Wendel","Damaceno"]],
    "fulham-sênior-liverpool-sênior-2026-09-12":["Andy","h","andy","Damaceno",["Douglas","Wendel"]],
    "chelsea-master-newcastle-master-2026-09-12":["Robson (goleiro)","h","robson-goleiro","Damaceno",["Douglas","Wendel"]],
    "aston-villa-sênior-manchester-united-sênior-2026-09-12":["André Oliv.","h","andre-oliveira","Tots",["Marinho","Alexandre"]],
    "west-ham-master-burnley-master-2026-09-12":["Azenha","h","edilson-azenha","Tots",["Alexandre","Marinho"]],
    "liverpool-sênior-everton-sênior-2026-09-19":["Breno (goleiro)","h","brennoier-goleiro","Rafael",["Camargo","Marinho"]],
    "tottenham-master-chelsea-master-2026-09-19":["Tadelzinho (07)","h","tadeuzinho","Camargo",["Rafael","Marinho"]],
    "aston-villa-sênior-manchester-city-sênior-2026-09-19":["Normando","h","normando","Rafael",["Camargo","Marinho"]],
    "fulham-sênior-manchester-united-sênior-2026-09-19":[null,null,null,"Tots",["Marcelo","Douglas"]],
    "burnley-master-newcastle-master-2026-09-26":["Helinho","a","helio-da-silva-reis","David",["Douglas","Wendel"]],
    "aston-villa-sênior-everton-sênior-2026-09-26":["Sander","a","sander","Douglas",["Wendel","David"]],
    "west-ham-master-tottenham-master-2026-09-26":["Reinaldo","a","reinaldo-santos","Douglas",["David","Wendel"]],
    "fulham-sênior-manchester-city-sênior-2026-09-26":["Januario","h","januario","Gustavo",["Alexandre","Rafael"]],
    "chelsea-master-arsenal-master-2026-09-26":["Osni","h","osni-fernando","Rafael",["Gustavo","Alexandre"]],
    "manchester-city-sênior-manchester-united-sênior-2026-10-03":["Matheusinho","h","matheusinho","Damaceno",["Camargo","Marinho"]],
    "arsenal-master-west-ham-master-2026-10-03":["Neneu","h","neneu","Camargo",["Damaceno","Marinho"]],
    "everton-sênior-fulham-sênior-2026-10-03":["Alex Jr","a","alex-junior","Tots",["Marcelo","Augusto"]],
    "tottenham-master-burnley-master-2026-10-03":["Serginho O.","a","serginho-ogibowski","Marcelo",["Tots","Augusto"]],
    "liverpool-sênior-aston-villa-sênior-2026-10-03":["Brenno","h","brennoier-goleiro","Tots",["Marcelo","Augusto"]],
    "chelsea-master-west-ham-master-2026-10-17":["Gian","a","gian","Rafael",["Marinho","Damaceno"]],
    "manchester-city-sênior-liverpool-sênior-2026-10-17":["Pazetti","a","pazetti","Damaceno",["Rafael","Marinho"]],
    "arsenal-master-burnley-master-2026-10-17":["Rodolfo","h","rodolfo","Rafael",["Marinho","Damaceno"]],
    "manchester-united-sênior-everton-sênior-2026-10-17":["Juliano","h","juliano","Tots",["Douglas","Marcelo"]],
    "tottenham-master-newcastle-master-2026-10-17":["Mauri","a","mauri-ressurreicao","Douglas",["Marcelo","Tots"]],
    "fulham-sênior-aston-villa-sênior-2026-10-24":["Latorre","a","doug-latorre","Tatá",["Renan","Wendel"]],
    "burnley-master-chelsea-master-2026-10-24":["Carlão","h","carlao-emerenciano","Renan",["Wendel","Tatá"]],
    "liverpool-sênior-manchester-united-sênior-2026-10-24":["Anderson","a","anderson-ramos-nego","Tots",["Wendel","Renan"]],
    "newcastle-master-west-ham-master-2026-10-24":["Pelezinho","h","pelezinho","Gustavo",["Augusto","Alexandre"]],
    "everton-sênior-manchester-city-sênior-2026-10-24":["Bolinha","a","bolinha-marcello-morelli","Gustavo",["Alexandre","Augusto"]],
    "aston-villa-sênior-fulham-sênior-2026-11-07":["Charles","a","charles","Damaceno",["Marinho","Douglas"]],
    "tottenham-master-chelsea-master-2026-11-07":["Tadeo","h","tadeo-goleiro","Douglas",["Damaceno","Marinho"]],
    "manchester-united-sênior-everton-sênior-2026-11-07":["Greco","a","alexandre-greco","Tots",["Marcelo","Camargo"]],
    "burnley-master-arsenal-master-2026-11-07":["Cotonete","h","flavio-cotonete","Marcelo",["Tots","Camargo"]],
    "newcastle-master-west-ham-master-2026-11-14":["Grau","a","grau","Camargo",["Rafael","Wendel"]],
    "liverpool-sênior-fulham-sênior-2026-11-14":["Tom","a","tom","Rafael",["Wendel","Camargo"]],
    "tottenham-master-arsenal-master-2026-11-14":["C. Lavino","a","carlinhos-lavino","Douglas",["Tots","Alexandre"]],
    "aston-villa-sênior-manchester-city-sênior-2026-11-14":[null,null,null,"Tots",["Alexandre","Douglas"]],
    "everton-sênior-aston-villa-sênior-2026-11-21":["Leo Camargo","h","leo-camargo","Gustavo",["Marinho","Marcelo"]],
    "burnley-master-west-ham-master-2026-11-21":["Paulo Love","h","paulinho-love","Marcelo",["Gustavo","Marinho"]],
    "manchester-united-sênior-fulham-sênior-2026-11-21":["Jorginho","h","jorginho","Gustavo",["Marinho","Marcelo"]],
    "newcastle-master-chelsea-master-2026-11-21":["Robson II","a","robson-goleiro","Tots",["Felipe","Augusto"]],
    "liverpool-sênior-manchester-city-sênior-2026-11-21":["Lucas Caqui","a","caqui-lucas","Tots",["Augusto","Felipe"]],
    "arsenal-master-newcastle-master-2026-11-28":["Tico (goleiro)","h","tico-goleiro","Douglas",["Damaceno","Wendel"]],
    "manchester-united-sênior-manchester-city-sênior-2026-11-28":["Teco","a","teco","Damaceno",["Douglas","Wendel"]],
    "tottenham-master-west-ham-master-2026-11-28":["Teru","h","teru","Damaceno",["Douglas","Wendel"]],
    "liverpool-sênior-everton-sênior-2026-11-28":["Siza","a","siza","Tots",["Rafael","Alexandre"]],
    "burnley-master-chelsea-master-2026-11-28":["Greco","h","greco-jose-carlos","Tots",["Alexandre","Rafael"]]});
  Object.assign(D.P, JOGADORES);
  D.P['tadeo-goleiro'] = 'Thadeo - Goleiro';
  // mesma pessoa com dois cadastros: as estatísticas ficam separadas, só os perfis apontam um para o outro
  D.MESMA = { 'tadeo-goleiro': 'thadeo', thadeo: 'tadeo-goleiro' };
  D.F ||= {};
  D.F['tadeo-goleiro'] = { ...(D.F['tadeo-goleiro'] || {}), f: 'img/jogadores/tadeo-goleiro.jpg' };  // foto enviada pela Diretoria
  const idx = Object.fromEntries(D.M.map((m, i) => [m[0], i]));
  for (const [id, lado, linha] of ESCALACOES) {
    const m = D.M[idx[id]]; if (!m) continue;
    const l = m[lado === 'h' ? 11 : 12], ja = l.find(x => x[0] === linha[0]);
    if (ja) Object.assign(ja, linha); else l.push(linha);
  }
})();
