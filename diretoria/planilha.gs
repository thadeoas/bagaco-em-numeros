/**
 * Bagaço em Números – planilha compartilhada da Diretoria.
 * Guarda os ajustes do Montador 2027 (posições, notas, quem está fora, times...) para todos verem igual.
 *
 * Como instalar (uma vez só):
 * 1. Crie uma planilha Google vazia (ex.: "Bagaço – Diretoria 2027").
 * 2. Menu Extensões > Apps Script. Apague o que tiver e cole este arquivo inteiro. Salve.
 * 3. Troque o CODIGO abaixo por um código só da Diretoria (ex.: 6 números) e salve de novo.
 * 4. Clique em Implantar > Nova implantação > tipo "App da Web".
 *    Executar como: Eu. Quem pode acessar: Qualquer pessoa. Clique em Implantar e autorize.
 * 5. Copie o endereço que termina em /exec e cole no app (Diretoria > Compartilhar com a Diretoria),
 *    junto com o código. Mande o endereço e o código só para quem é da Diretoria.
 */
const CODIGO = 'TROQUE-ESTE-CODIGO';
const ABA = 'dados';

function aba_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(ABA);
  if (!sh) { sh = ss.insertSheet(ABA); sh.appendRow(['chave', 'valor', 'ts', 'autor', 'quando']); sh.setFrozenRows(1); }
  return sh;
}
function resposta_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e) {
  if ((e.parameter.pin || '') !== CODIGO) return resposta_({ ok: false, erro: 'código da Diretoria errado' });
  const linhas = aba_().getDataRange().getValues().slice(1), dados = {};
  for (const [k, v, ts] of linhas) if (k) dados[k] = { v: v === '' ? null : JSON.parse(v), ts: Number(ts) };
  return resposta_({ ok: true, dados });
}

function doPost(e) {
  const corpo = JSON.parse(e.postData.contents || '{}');
  if ((corpo.pin || '') !== CODIGO) return resposta_({ ok: false, erro: 'código da Diretoria errado' });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = aba_(), linhas = sh.getDataRange().getValues(), onde = {};
    linhas.forEach((l, i) => { if (i && l[0]) onde[l[0]] = i + 1; });
    for (const op of corpo.ops || []) {
      const valor = op.v == null ? '' : JSON.stringify(op.v);
      if (valor.length > 49000) continue; // limite de uma célula
      const linha = [op.k, valor, op.ts, corpo.autor || '', new Date()];
      if (onde[op.k]) {
        if (Number(sh.getRange(onde[op.k], 3).getValue()) >= op.ts) continue; // já tem uma versão mais nova
        sh.getRange(onde[op.k], 1, 1, 5).setValues([linha]);
      } else { sh.appendRow(linha); onde[op.k] = sh.getLastRow(); }
    }
  } finally { lock.releaseLock(); }
  return resposta_({ ok: true });
}
