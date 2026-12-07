// dados brutos + correções do manual.js (sem a lógica do app.js)
global.window = {}; global.document = { addEventListener() {} };
require(process.argv[2] + '/data.js'); require(process.argv[2] + '/manual.js');
const D = window.BAGACO;
require('fs').writeFileSync('raw.json', JSON.stringify({ M: D.M, P: D.P, C: D.C, BG: D.BG || [], SU: D.SU || {}, F: D.F || {} }));
console.log('jogos', D.M.length, 'jogadores', Object.keys(D.P).length);
