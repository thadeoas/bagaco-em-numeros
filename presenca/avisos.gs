/**
 * Bagaço em Números – notificação no celular quando sai resultado ou a escala da rodada.
 * Fica no mesmo projeto do Apps Script da presença (presenca/planilha.gs) e usa a mesma planilha.
 *
 * Para ligar (uma vez só): no editor do Apps Script, escolha a função ligarNotificacoes, clique em Executar e autorize.
 * Para parar tudo: executar desligarNotificacoes.
 *
 * De hora em hora, das 8h às 21h, enviarNotificacoes lê o notificacoes.json publicado com o app. Se há novidade, acorda
 * os aparelhos inscritos. O toque vai vazio: quem monta o texto é o app no celular, lendo o mesmo arquivo público.
 * Na aba "aparelhos" ficam só o endereço de entrega que o navegador criou e os times escolhidos, sem nome nem telefone.
 * A chave que assina os envios nasce aqui dentro (Propriedades do script) e nunca sai.
 */
const APP_NOTIF = 'https://thadeoas.github.io/bagaco-em-numeros/';
ABAS.aparelhos = ['endereço', 'times', 'quando'];
const MAX_APARELHOS = 3000, NOVOS_POR_DIA = 400;   // o endereço é público: ninguém enche a lista de uma vez
// só os serviços de notificação dos navegadores: o script nunca chama outro endereço
const ENTREGA = /^https:\/\/(fcm\.googleapis\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)\/[\w\-.~:\/?=&%+]{10,900}$/;

function ligarNotificacoes() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('NOTIF_PRIV')) {
    const d = numero_(sha_([1, 2, 3, 4].map(() => Utilities.getUuid()).join())) % (EC.n - 1n) + 1n;
    p.setProperties({ NOTIF_PRIV: d.toString(16), NOTIF_PUB: b64_([4].concat(bytes_(vezes_(d, EC.G)[0]), bytes_(vezes_(d, EC.G)[1]))) });
  }
  aba_('aparelhos');
  // o que já estava publicado não vira notificação
  const n = novidades_(); if (n) p.setProperty('NOTIF_ENVIADOS', JSON.stringify(chaves_(n)));
  desligarNotificacoes();
  ScriptApp.newTrigger('enviarNotificacoes').timeBased().everyHours(1).create();
  console.log('Notificações ligadas.');
}
function desligarNotificacoes() {
  for (const t of ScriptApp.getProjectTriggers()) if (t.getHandlerFunction() === 'enviarNotificacoes') ScriptApp.deleteTrigger(t);
}

// ---------- pedidos do app ----------
function chaveNotif_() {
  const chave = PropertiesService.getScriptProperties().getProperty('NOTIF_PUB') || '';
  return chave ? { ok: true, chave } : { ok: false, erro: 'as notificações ainda não foram ligadas' };
}
function agirNotif_(c) {
  const fim = String(c.endereco || ''); if (!ENTREGA.test(fim)) return { ok: false, erro: 'este navegador não é aceito' };
  const sh = aba_('aparelhos'), l = sh.getDataRange().getValues(), i = l.findIndex((x, k) => k && x[0] === fim);
  if (c.acao === 'desavisar') { if (i > 0) sh.deleteRow(i + 1); return { ok: true }; }
  if (i < 0 && l.length > MAX_APARELHOS) return { ok: false, erro: 'a lista de aparelhos está cheia' };
  if (i < 0 && l.filter(x => String(x[2]).slice(0, 10) === agora_().slice(0, 10)).length >= NOVOS_POR_DIA) return { ok: false, erro: 'muitos aparelhos novos hoje, tente amanhã' };
  const times = (Array.isArray(c.times) ? c.times : []).filter(t => /^[\p{L}\p{N}-]{1,80}$/u.test(t)).slice(0, 6);
  gravar_(sh, i > 0 ? i + 1 : l.length + 1, [fim, times.join(' '), agora_()]);
  return { ok: true };
}

// ---------- envio ----------
function novidades_() {
  const r = UrlFetchApp.fetch(APP_NOTIF + 'notificacoes.json?h=' + Date.now(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const n = JSON.parse(r.getContentText()), hoje = agora_().slice(0, 10);
  n.avisos = n.avisos.filter(a => a.desde <= hoje && hoje <= a.ate);
  return n;
}
function chaves_(n) { return n.avisos.flatMap(a => [a.k].concat(Object.keys(a.t).map(c => a.t[c].k))); }

function enviarNotificacoes() {
  const h = +agora_().slice(11, 13); if (h < 8 || h > 21) return;
  const n = novidades_(); if (!n) return;
  const p = PropertiesService.getScriptProperties(), antes = JSON.parse(p.getProperty('NOTIF_ENVIADOS') || '[]');
  const novas = new Set(chaves_(n).filter(k => !antes.includes(k))); if (!novas.size) return;
  // marca antes de enviar: se algo falhar no meio, ninguém recebe duas vezes
  p.setProperty('NOTIF_ENVIADOS', JSON.stringify(antes.concat([...novas]).slice(-150)));
  const alvos = [...new Set(aba_('aparelhos').getDataRange().getValues().slice(1).filter(([fim, t]) => {
    // time que não existe mais (o semestre virou) volta a receber de todos
    const times = String(t).split(' ').filter(c => n.clubes.includes(c));
    return ENTREGA.test(fim) && n.avisos.some(a => times.length ? times.some(c => a.t[c] && novas.has(a.t[c].k)) : novas.has(a.k));
  }).map(l => l[0]))];
  const r = tocar_(alvos);
  console.log(`${alvos.length} aparelhos, ${r.ok} entregues, ${r.mortos.length} que não existem mais, ${r.falhas} falhas.`);
}

function tocar_(alvos) {
  const p = PropertiesService.getScriptProperties(), d = BigInt('0x' + p.getProperty('NOTIF_PRIV')), pub = p.getProperty('NOTIF_PUB'), passe = {};
  const r = { ok: 0, falhas: 0, mortos: [] };
  for (let i = 0; i < alvos.length; i += 50) {
    const lote = alvos.slice(i, i + 50);
    let volta;
    try {
      volta = UrlFetchApp.fetchAll(lote.map(url => {
        const org = url.match(/^https:\/\/[^\/]+/)[0];
        passe[org] = passe[org] || jwt_(org, d);
        return { url, method: 'post', payload: '', muteHttpExceptions: true, headers: { Authorization: `vapid t=${passe[org]}, k=${pub}`, TTL: '43200', Urgency: 'normal' } };
      }));
    } catch (e) { r.falhas += lote.length; console.warn(e.message); continue; }
    volta.forEach((x, k) => { const c = x.getResponseCode(); if (c < 300) r.ok++; else if (c === 404 || c === 410) r.mortos.push(lote[k]); else { r.falhas++; console.warn('código ' + c); } });
  }
  if (r.mortos.length) {
    const lock = LockService.getScriptLock();
    if (lock.tryLock(20000)) try {
      const sh = aba_('aparelhos'), l = sh.getDataRange().getValues();
      for (let i = l.length - 1; i > 0; i--) if (r.mortos.includes(l[i][0])) sh.deleteRow(i + 1);
    } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
  }
  return r;
}

// ---------- assinatura ES256 (o Apps Script não traz pronta; padrão VAPID, RFC 8292) ----------
const EC = {
  p: 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn,
  n: 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n,
  G: [0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n, 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n],
};
function mod_(a, m) { const r = a % m; return r < 0n ? r + m : r; }
function inv_(a, m) { let [x, y, u, v] = [mod_(a, m), m, 1n, 0n]; while (x > 1n) { const q = y / x;[x, y, u, v] = [y - q * x, x, v - q * u, u]; } return mod_(u, m); }
function soma_(P, Q) {
  if (!P) return Q; if (!Q) return P;
  if (P[0] === Q[0] && P[1] !== Q[1]) return null;
  const m = P[0] === Q[0] ? 3n * (P[0] * P[0] - 1n) * inv_(2n * P[1], EC.p) : (Q[1] - P[1]) * inv_(Q[0] - P[0], EC.p);
  const x = mod_(m * m - P[0] - Q[0], EC.p); return [x, mod_(m * (P[0] - x) - P[1], EC.p)];
}
function vezes_(k, P) { let r = null; for (; k > 0n; k >>= 1n) { if (k & 1n) r = soma_(r, P); P = soma_(P, P); } return r; }
function numero_(b) { return b.reduce((s, x) => (s << 8n) | BigInt(x & 255), 0n); }
function bytes_(x) { return x.toString(16).padStart(64, '0').match(/../g).map(h => parseInt(h, 16)); }
function b64_(b) { return Utilities.base64EncodeWebSafe(b.map(x => x > 127 ? x - 256 : x)).replace(/=+$/, ''); }
function sha_(t) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8); }
function jwt_(aud, d) {
  const t = [{ typ: 'JWT', alg: 'ES256' }, { aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: APP_NOTIF }].map(o => Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, '')).join('.');
  const z = numero_(sha_(t));
  for (let i = 0; ; i++) {
    // número sorteado por assinatura: sai da chave e do texto, nunca se repete para textos diferentes
    const k = numero_(sha_([d.toString(16), t, Utilities.getUuid(), i].join('|'))) % (EC.n - 1n) + 1n;
    const r = mod_(vezes_(k, EC.G)[0], EC.n), s = mod_(inv_(k, EC.n) * (z + r * d), EC.n);
    if (r && s) return t + '.' + b64_(bytes_(r).concat(bytes_(s)));
  }
}
