/* Como instalar o app no celular (#/instalar). No Android e no computador o navegador pode oferecer a instalação
   com um toque (beforeinstallprompt); no iPhone só existe o caminho pelo botão Compartilhar. */
(() => {
const B = window.BG, { $, PAGES } = B;
let convite = null;
// aberto pelo ícone, e não no navegador
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const naTela = () => location.hash.startsWith('#/instalar');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; if (naTela()) PAGES.instalar(); });
addEventListener('appinstalled', () => { convite = null; if (naTela()) PAGES.instalar(true); });

const passos = (titulo, l, aberto) => `<details class="card sec passos" ${aberto ? 'open' : ''}><summary>${titulo}</summary><ol>${l.map(t => `<li>${t}</li>`).join('')}</ol></details>`;
PAGES.instalar = pronto => {
  const ok = pronto === true || instalado(), ios = iphone(), android = /Android/.test(navigator.userAgent);
  $('#app').innerHTML = `<div class="muted small"><a href="#/mais">Mais</a> ›</div>
    <div class="hero"><div><h1>Instalar no celular</h1><div class="muted">O app fica com um ícone na tela, abre mais rápido e funciona com sinal ruim. É grátis e não precisa de loja.</div></div></div>
    ${ok ? '<div class="card sec"><b>Pronto, o app já está instalado neste aparelho.</b></div>' : convite ? '<div class="card sec"><button type="button" class="btn on" id="instalar">Instalar agora</button></div>' : ''}
    ${passos('iPhone', [
      'Abra este endereço no <b>Safari</b>. Se abriu pelo WhatsApp, copie o link e cole no Safari.',
      'Toque no botão <b>Compartilhar</b> (quadrado com uma seta para cima). Se ele não aparecer, toque antes nos <b>três pontinhos</b>.',
      'Role a lista e toque em <b>Adicionar à Tela de Início</b>.',
      'Toque em <b>Adicionar</b>.'], ios || !android)}
    ${passos('Android', [
      'Abra este endereço no <b>Chrome</b>.',
      'Toque nos <b>três pontinhos</b>, no canto de cima.',
      'Toque em <b>Adicionar à tela inicial</b> ou <b>Instalar app</b>.',
      'Confirme em <b>Instalar</b>.'], !ios)}
    <div class="card sec"><div class="small">Endereço do app</div><div class="inst__end">${location.origin + location.pathname}</div><button type="button" class="btn" id="copiarEnd">Copiar endereço</button> <span class="muted small" id="copiou" aria-live="polite"></span></div>`;
  const b = $('#instalar'); if (b) b.onclick = async () => { const c = convite; convite = null; b.disabled = true; try { c.prompt(); await c.userChoice; } catch (e) {} if (naTela()) PAGES.instalar(); };
  $('#copiarEnd').onclick = async () => { let t = 'Copiado.'; try { await navigator.clipboard.writeText(location.origin + location.pathname); } catch (e) { t = 'Não deu para copiar. Segure o dedo sobre o endereço.'; } $('#copiou').textContent = t; };
};
B.instalado = instalado;
})();
