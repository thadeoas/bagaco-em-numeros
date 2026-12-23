---
name: rodada
description: Fecha uma rodada do Bagaço em Números com o time de IAs, dos dados do site até o texto do WhatsApp. Usar depois dos jogos de sábado ou quando pedirem para atualizar a rodada.
---

# Fechar a rodada

1. `git fetch origin main` e trabalhe em cima da `main` atual, num ramo próprio.
2. **coletor**: há jogo novo ou placar diferente entre o site e o app? Se o robô "Atualizar dados" ainda não rodou, rode `python scraper/atualizar.py`, `python scraper/conteudo.py` e `python scraper/bolsa.py` (precisa de acesso ao site).
3. Se não houver nada novo e nenhuma súmula pendente, diga isso e pare.
4. **leitor-de-sumulas**: lê as fotos que faltam.
5. **conferente**: refaz as contas. Se reprovar, mande a diferença ao coletor ou ao programador e confira de novo.
6. Se algo em `app/` mudou, suba o número do cache em `app/sw.js` (olhe o da `main`, outra conversa pode ter subido). Em paralelo, **testador** (pode publicar?) e **redator** (resumo da rodada).
7. O conferente checa os números do texto do redator.
8. Abra o pull request em rascunho e entregue: o resumo pronto para copiar, o link e as dúvidas de leitura das súmulas.

Fazer merge na `main` publica o app, e isso espera o ok do Thadeo (veja na memória do projeto se ele já deu um ok que cobre a mudança). Nenhuma IA envia mensagem no WhatsApp.

## Antes de um semestre novo
`python3 ferramentas/ensaio.py` simula a temporada inteira numa cópia em `/tmp`, com times e placares inventados: tabela publicada, rodadas, jogo remarcado, semifinal, finais e troca de semestre. Rode quando a liga publicar a tabela ou quando mudar o robô. Nada dele vai para `app/`.
