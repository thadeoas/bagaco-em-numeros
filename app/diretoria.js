/* Área da Diretoria (montagem dos times de 2027), com senha.
   O código com as notas não está neste repositório em forma legível: vai cifrado em diretoria.bin
   (AES-GCM, chave tirada da senha por PBKDF2) e só é aberto no aparelho de quem digita a senha certa.
   A senha não é conferida aqui: sem ela o arquivo não abre. Para gerar o arquivo: ferramentas/cofre.mjs. */
(() => {
const B = window.BG, { $, PAGES } = B;
const VOLTAS = 1000000, INI = 32;   // iguais às de ferramentas/cofre.mjs: 4 bytes "BGC1", 16 de sal, 12 de iv e o resto cifrado
const K = 'bagaco-diretoria-2027-v2', LIMPAR = ['bagaco-diretoria-nuvem', 'bagaco-diretoria-desfazer', 'bagaco-diretoria-menu', K];
// maiúscula, acento, hífen e espaço a mais não atrapalham
const limpa = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).join(' ');
const naTela = () => location.hash.startsWith('#/diretoria');
const consulta = () => new URLSearchParams(location.hash.split('?')[1] || '');

// a chave fica guardada no aparelho só se a pessoa marcar; o navegador não deixa ler o conteúdo dela
const banco = (modo, fn) => new Promise((ok, ruim) => {
  const r = indexedDB.open('bagaco-diretoria', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('chave');
  r.onerror = () => ruim(r.error);
  r.onsuccess = () => { const t = r.result.transaction('chave', modo), p = fn(t.objectStore('chave')); t.oncomplete = () => { r.result.close(); ok(p.result); }; t.onerror = t.onabort = () => { r.result.close(); ruim(t.error); }; };
});
const lerChave = () => banco('readonly', s => s.get('k')).catch(() => null);
const guardarChave = k => banco('readwrite', s => s.put(k, 'k')).catch(() => {});
const apagarChave = () => banco('readwrite', s => s.delete('k')).catch(() => {});

let cofre = null;
const baixar = async () => {
  if (cofre) return cofre;
  const r = await fetch('diretoria.bin'); if (!r.ok) throw new Error('rede');
  const b = new Uint8Array(await r.arrayBuffer());
  if (String.fromCharCode(...b.slice(0, 4)) !== 'BGC1') throw new Error('rede');
  return cofre = b;
};
const chaveDe = async (senha, sal) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: VOLTAS },
  await crypto.subtle.importKey('raw', new TextEncoder().encode(limpa(senha)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
const decifrar = async (b, chave) => new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(20, INI) }, chave, b.slice(INI)));

// trancar vale para as outras abas abertas do app
const TRANCA = 'bagaco-diretoria-trancar';
const fecharAbas = () => { try { localStorage.setItem(TRANCA, String(Date.now())); localStorage.removeItem(TRANCA); } catch (e) {} };

function ligar(codigo) {
  window.addEventListener('storage', e => { if (e.key === TRANCA && e.newValue) location.reload(); });
  (0, eval)(codigo);   // troca PAGES.diretoria pela ferramenta de verdade
  const dentro = PAGES.diretoria;
  PAGES.diretoria = q => {
    dentro(q);
    if ($('#dirFim')) return;
    $('#app').insertAdjacentHTML('beforeend', `<div class="card sec small" id="dirFim"><b>Este aparelho</b>
      <p class="muted">Trancar pede a senha de novo e mantém o que você fez aqui, mas as notas continuam guardadas neste aparelho, sem proteção. Em aparelho emprestado, use "Trancar e apagar".</p>
      <div class="filters"><button type="button" class="btn" id="dirTrancar">🔒 Trancar</button><button type="button" class="btn" id="dirApagar">Trancar e apagar deste aparelho</button><button type="button" class="btn" id="dirSalvar">Salvar meu arquivo</button><label class="btn" for="dirArq">Trazer arquivo</label><input type="file" id="dirArq" accept=".json" class="so-leitor"></div>
      <p class="muted">O arquivo tem as notas que você deu. Mande só para quem é da Diretoria.</p></div>`);
    $('#dirTrancar').onclick = async () => { await apagarChave(); fecharAbas(); location.reload(); };
    $('#dirApagar').onclick = async () => {
      if (!confirm('Apagar deste aparelho as notas e os times? O que não foi salvo em arquivo ou na planilha se perde.')) return;
      await apagarChave(); try { LIMPAR.forEach(k => localStorage.removeItem(k)); } catch (e) {} fecharAbas(); location.reload();
    };
    $('#dirSalvar').onclick = () => {
      const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify({ tipo: 'bagaco-diretoria', data: new Date().toISOString(), dados: { [K]: localStorage.getItem(K) || '{}' } })], { type: 'application/json' }));
      a.href = u; a.download = 'bagaco-diretoria-ajustes.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
    };
    $('#dirArq').onchange = async e => {
      try {
        const d = JSON.parse(await e.target.files[0].text()); if (d.tipo !== 'bagaco-diretoria') throw 0;
        const novo = JSON.parse(d.dados[K] || '{}'), meu = JSON.parse(localStorage.getItem(K) || '{}');
        // versão final de outra pessoa passa a valer: pergunta antes, e a montagem deste aparelho fica em Versões
        let guardar = null;
        if (obj(novo.final) && !meu.final && obj(meu.times) && Object.keys(meu.times).length) {
          if (confirm('Este arquivo tem uma versão final fechada. Usar os times dela?\n\nOs seus times ficam guardados em Versões, em 3. Times, com o nome "Minha montagem".')) guardar = JSON.parse(JSON.stringify(meu.times));
          else delete novo.final;
        }
        const tudo = juntar(meu, novo), quando = new Date().toISOString();
        if (guardar) for (const [cat, x] of Object.entries(guardar)) if (Array.isArray(x?.t)) ((tudo.versoes ||= {})[cat] ||= []).push({ n: 'Minha montagem', quando, autor: tudo.eu || '', t: x.t, s: x.s || [], fix: {} });
        localStorage.setItem(K, JSON.stringify(tudo)); location.reload();
      } catch (x) { alert('Esse arquivo não é o dos ajustes da Diretoria.'); }
    };
  };
}
// junta o arquivo ao que já existe, sem apagar nem trocar o que está neste aparelho
const obj = v => v && typeof v === 'object' && !Array.isArray(v);
const juntar = (a, b) => { for (const [k, v] of Object.entries(b)) { if (k === '__proto__') continue; if (obj(v) && obj(a[k])) juntar(a[k], v); else if (a[k] == null || a[k] === '' || (Array.isArray(a[k]) && !a[k].length)) a[k] = v; } return a; };

const topo = '<div class="muted small"><a href="#/mais">Mais</a> ›</div><div class="hero"><div><h1>Área da Diretoria</h1><div class="muted">Montagem dos times de 2027</div></div></div>';
function pedirSenha() {
  $('#app').innerHTML = `${topo}<form class="card sec dir-senha" id="dirForm">
    <p>Só para a Diretoria. Digite a senha que você recebeu.</p>
    <input type="text" name="username" value="diretoria" autocomplete="username" hidden>
    <label for="dirSenha">Senha</label>
    <input type="password" id="dirSenha" name="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" required>
    <label class="dir-op"><input type="checkbox" id="dirVer"> Mostrar a senha</label>
    <label class="dir-op"><input type="checkbox" id="dirGuardar"> Não pedir de novo neste aparelho</label>
    <button class="btn on" id="dirEntrar">Entrar</button>
    <p id="dirMsg" role="alert"></p></form>`;
  $('#dirVer').onchange = e => { $('#dirSenha').type = e.target.checked ? 'text' : 'password'; };
  $('#dirSenha').oninput = () => { $('#dirMsg').textContent = ''; };
  $('#dirForm').onsubmit = async e => {
    e.preventDefault();
    const senha = $('#dirSenha').value, guardar = $('#dirGuardar').checked, bt = $('#dirEntrar'), diz = t => { const m = $('#dirMsg'); if (m) m.textContent = t; };
    if (!limpa(senha)) { diz('Digite a senha.'); return; }
    if (!window.crypto?.subtle) { diz('Este navegador não consegue abrir a área. Atualize o navegador ou use outro.'); return; }
    bt.disabled = true; bt.textContent = 'Abrindo…'; diz('');
    try {
      const b = await baixar(), chave = await chaveDe(senha, b.slice(4, 20));
      let codigo; try { codigo = await decifrar(b, chave); } catch (x) { throw new Error('senha'); }
      if (guardar) await guardarChave(chave);
      ligar(codigo); if (naTela()) PAGES.diretoria(consulta());
    } catch (x) {
      bt.disabled = false; bt.textContent = 'Entrar';
      diz(x.message === 'senha' ? 'Senha errada. Confira as palavras e a ordem delas.' : x.message === 'rede' || x instanceof TypeError ? 'Não deu para abrir agora. Confira a internet e tente de novo.' : 'Algo deu errado ao abrir. Feche o app e tente de novo.');
    }
  };
}
PAGES.diretoria = async () => {
  $('#app').innerHTML = `${topo}<div class="card sec">Abrindo…</div>`;
  const chave = window.crypto?.subtle && window.indexedDB ? await lerChave() : null;
  if (chave) {
    let codigo = null, semRede = false;
    try { const b = await baixar(); try { codigo = await decifrar(b, chave); } catch (x) { await apagarChave(); } } catch (x) { semRede = true; }   // não abre mais: a senha foi trocada
    if (codigo) { if (PAGES.diretoria === fechada) ligar(codigo); if (naTela()) PAGES.diretoria(consulta()); return; }
    if (semRede && naTela()) { $('#app').innerHTML = `${topo}<div class="card sec">Não deu para abrir agora. Confira a internet e tente de novo.</div>`; return; }
  }
  if (naTela() && PAGES.diretoria === fechada) pedirSenha();
};
const fechada = PAGES.diretoria;

// o Vestiário e a Preleção seguem fora do app
PAGES.vestiario = PAGES.prelecao = () => { $('#app').innerHTML = '<div class="hero"><div><h1>Vestiário</h1></div></div><div class="card sec"><p>Esta área não está disponível no app.</p><div class="filters"><a class="btn" href="#/">Ir para o Início</a></div></div>'; };
})();
