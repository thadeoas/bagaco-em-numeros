/* A área da Diretoria (Distribuição 2027) e o Vestiário saíram do app público em 23/12/2026, porque mostravam
   nota de atleta e o endereço abre sem senha. Aqui fica só o aviso de quem ainda usa o link antigo,
   com o botão para salvar o que a pessoa já tinha feito neste aparelho. Nada é apagado. */
(() => {
const B = window.BG, { $, PAGES } = B;
const CHAVES = ['bagaco-diretoria-2027-v2', 'bagaco-diretoria-desfazer'];
const guardado = () => { const o = {}; try { for (const k of CHAVES) { const v = localStorage.getItem(k); if (v && v !== '{}' && v !== '[]') o[k] = v; } } catch {} return o; };
const aviso = titulo => {
  const tem = Object.keys(guardado()).length;
  $('#app').innerHTML = `<div class="hero"><div><h1>${titulo}</h1></div></div>
    <div class="card sec"><p>Esta área saiu do app público, porque o endereço abria sem senha.</p>
    ${tem ? `<p>O que você fez neste aparelho continua guardado. Salve o arquivo e mande para o Thadeo, só para ele: o arquivo tem as notas que você deu.</p>
    <div class="filters"><button class="btn on" id="dirSalvar">Salvar meu arquivo</button><a class="btn" href="#/">Ir para o Início</a></div>` : '<div class="filters"><a class="btn" href="#/">Ir para o Início</a></div>'}</div>`;
  if (tem) $('#dirSalvar').onclick = () => {
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify({ tipo: 'bagaco-diretoria', data: new Date().toISOString(), dados: guardado() })], { type: 'application/json' }));
    a.href = u; a.download = 'bagaco-diretoria-ajustes.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  };
};
PAGES.diretoria = () => aviso('Distribuição 2027');
PAGES.vestiario = PAGES.prelecao = () => aviso('Vestiário');
})();
