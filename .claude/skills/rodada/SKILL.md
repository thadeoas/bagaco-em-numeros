---
name: rodada
description: Fecha uma rodada do Bagaço em Números com o time de IAs, dos dados do site até o texto do WhatsApp. Usar depois dos jogos de sábado ou quando pedirem para atualizar a rodada.
---

# Fechar a rodada

1. `git fetch origin main` e trabalhe em cima da `main` atual, num ramo próprio.
2. **coletor**: há jogo novo ou placar diferente entre o site e o app? Se o robô "Atualizar dados" ainda não rodou, rode `python scraper/atualizar.py`, `python scraper/conteudo.py` e `python scraper/bolsa.py` (precisa de acesso ao site).
3. Se não houver nada novo e nenhuma súmula pendente, diga isso e pare.
4. **leitor-de-sumulas**: lê as fotos que faltam. Suba o cache em `app/sw.js`.
5. **conferente**: refaz as contas. Se reprovar, mande a diferença ao coletor ou ao programador e confira de novo.
6. Em paralelo, **testador** (pode publicar?) e **redator** (resumo da rodada).
7. O conferente checa os números do texto do redator.
8. Abra o pull request em rascunho e entregue: o resumo pronto para copiar, o link e as dúvidas de leitura das súmulas.

Fazer merge na `main` publica o app, e isso espera o ok do Thadeo. Nenhuma IA envia mensagem no WhatsApp.
