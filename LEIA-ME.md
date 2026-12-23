# Turma do Bagaço: dados raspados e app "Bagaço em Números"

Projeto de estatísticas não oficiais da Turma do Bagaço, montadas a partir dos dados públicos de turmadobagaco.com.br (scraping feito numa conversa fora deste projeto).

- **App/artefato:** "Bagaço em Números" (https://claude.ai/artifact/UvRBACD16wKHPjTGAZVDFq), privado. Páginas: Início, Jogadores, Jogos, Tabelas, Recordes, busca por jogador, campeões, clubes, goleiros, comparar jogadores e cartão para compartilhar.
- **Última atualização dos dados:** 28/11/2026 (jogos de 28/11 ainda sem placar no momento do scraping)
- **Versão atual (03/12/2026):** visual igual ao site oficial e instalável na tela inicial do celular.

## Identidade visual (copiada do site oficial em 03/12/2026)

- Azul principal `#173c80`, azul escuro `#0f254c`, dourado de destaque `#efbf39`, texto `#3d3d3d`
- Fontes: Montserrat (títulos) e Roboto (texto)
- Tema WordPress do site: The7, com plugin "Football Leagues by AnWPPro"
- A Presidência liberou o uso do logo oficial (mascote) no app.

## O que tem nos dados

- 938 jogos (927 realizados) de 03/10/2020 a 28/11/2026
- 465 jogadores, 92 clubes
- Categorias: Super Master (só até 2022), Master, Sênior
- **Não há jogos de 2023-2º sem.** Ainda não confirmado se é falha do scraping ou semestre sem campeonato.
- Páginas de jogo do site: `https://turmadobagaco.com.br/jogo/<slug-do-jogo>/` (o slug é o `jogo_id`)

## Conferência dos dados (03/12/2026)

- Sem jogos duplicados, sem jogador repetido em escalação, todos os IDs batem entre as tabelas.
- **44 jogos têm placar maior que os gols registrados.** Conferido por amostragem no site oficial: o próprio site não informa o autor desses gols (ex.: Man. United x Leicester Master 05/06/2021, 3x0 sem autores; Fulham x Man. United Sênior 01/08/2026, 6 gols e só 4 autores). Não é erro do scraping. O app agora avisa isso na página do jogo.
- 20 eventos sem jogador (14 amarelos, 6 gols), também vindos do site.
- ~50 jogos com escalação incompleta (0 a 9 jogadores listados).
- **Gol contra:** o lado do evento indica o time beneficiado (convenção do scraping). Um caso estava invertido (Parma x Milan Sênior 07/12/2024, gol contra do Januario) e foi corrigido no data.js do app; o eventos.csv deste projeto ainda tem a versão antiga.
- Clubes com o mesmo nome em semestres diferentes têm IDs diferentes (ex.: liverpool-senior e liverpool-senior-2), então o histórico de um "Liverpool" fica dividido.

## Arquivos (pasta dados/)

| Arquivo | Conteúdo |
|---|---|
| jogos.csv | Um jogo por linha: data, hora, temporada, categoria, competição, mandante, visitante, placar e se foi realizado |
| eventos.csv | Gols, gols de pênalti, gols contra, amarelos, segundo amarelo e vermelhos, com jogo, lado e jogador |
| escalacoes.csv | Quem jogou em cada partida: lado, número, posição (goleiro/defensor/meio/atacante). A coluna flag_original veio do scraping e o significado não está documentado |
| jogadores.csv | Lista de jogadores com totais |
| clubes.csv | ID, nome e categoria de cada clube |

## Código do app (pasta codigo/)

index.html, app.js, features.js e style.css. O artefato também tem data.js (dados), manifest.json, sw.js (funciona offline) e os ícones. Os dados ficam em `window.BAGACO`:
- `P`: { jogador_id: nome } · `C`: { clube_id: [nome, categoria] }
- `M`: `[id, data, hora, temporada, categoria, competição, mandante, visitante, gols_mandante, gols_visitante, realizado, escalação_mandante, escalação_visitante, eventos]`
  - escalação: `[jogador_id, número, posição g/d/m/a, flag]` · evento: `[tipo, lado h/a, jogador_id]` (G gol, P pênalti, O gol contra, Y amarelo, Y2 segundo amarelo, R vermelho)

## Plano

1. **Fase 1 (no ar):** app de visualização com atualização automática (scraper em `scraper/`, GitHub Actions). Falta entender 2023-2º sem.
2. **Fase 2 (futuro):** área do coordenador de cada time. Confirmação de presença hoje é pelo WhatsApp, cada coordenador do seu jeito. Ideia: link da partida mandado no grupo, jogador toca no nome pra confirmar (sem login), coordenador vê quem confirmou e quem está suspenso. Testar com um time antes de expandir.

## Pendências

- Falar com a organização da liga antes de divulgar o app.

## Estado em 04/12/2026 (para quem abrir uma sessão nova)

- **Repositório**: github.com/thadeoas/bagaco-em-numeros, publicado em https://thadeoas.github.io/bagaco-em-numeros/ (GitHub Pages). A cada mudança, trocar o nome do cache em `app/sw.js` (`bagaco-vNN`).
- **Arquivos do app**: `app.js`, `features.js`, `site.js`, `conteudo.js`, `diretoria.js` (Distribuição 2027), `simulador.js`, `sumulas.js` (destaques, árbitros, resumo da rodada), `avisos.js` (Avisos da liga), `manual.js` (correções e leituras das súmulas), `posicoes.js`.
- **Súmulas**: as leituras ficam em `app/manual.js`, em `D.SU` (jogo → [destaque escrito, lado h/a, id do jogador, árbitro, [assistentes]]). **Todas as súmulas em foto do site estão lidas** (489 jogos, de fev/2024 até 28/11/2026). Antes de fev/2024 o site não tem foto de súmula (só bandeiras e escudos), então não há o que ler. Daqui para frente, só as rodadas novas: ler a foto de cada jogo e acrescentar em `D.SU` (bloco do 2º sem 2026 ou um bloco novo). Sempre `git pull --rebase` antes de publicar.
- **Arbitragem escalada**: `D.ESC` em `manual.js` (preencher a cada rodada a partir da arte da liga).
- **Pendências de nomes**: "Maurinho" (árbitro) ainda sem saber se é Mauricinho ou Mauro; "Rodrigo" e "Rodrigão" separados.
- **Distribuição 2027**: notas, espinhas, regras, versões e versão final sincronizam pela planilha "Bagaço – Diretoria 2027" (Apps Script). Endereço e código da planilha **não** vão para o repositório.
- **Próximos passos combinados**: inscrições 2027 por link (alimenta o Montador), piloto automático semanal (testes + súmulas novas), divulgação do app (QR code), conversa com a nova Diretoria sobre tornar o app oficial, lista "Conferir" das leituras.

## Modo FIFA (aba 3. Times → ⚽ Campo), 04/12/2026

Campo com formação (4-4-2, 4-3-3, 4-2-3-1, 3-5-2, 4-5-1), 11 titulares como cartas (nota = média dos avaliadores ou sugestão pelos números), banco, carta do atleta ao tocar e troca pelo botão 🔄 Trocar de lugar. "Escalar automático" põe o melhor de cada posição. Posição em vermelho = improvisado. A escalação fica em `st.campo` (chave `campo`, sincroniza pela planilha). Pensado para reaproveitar na Fase 2 (coordenador escala o time do sábado).

Visual de videogame (classes `f27__*` e `c27*` no style.css): campo escuro em perspectiva, cartas em escudo por nível (bronze < 2,4 ≤ prata < 3,2 ≤ ouro < 4 ≤ especial azul), espinha com brilho. **Entrosamento** = jogos que cada dupla de posições vizinhas jogou junta nos últimos 4 semestres (8+ = verde). **Atributos 1–99** na carta aberta = percentil do atleta na categoria (ATQ gols/jogo, APR aproveitamento, IMP impacto, PRE presença, EXP jogos, NOT nota; goleiro tem DEF = gols sofridos). Tocar em outro jogador só abre a carta dele; trocar de lugar é pelo botão 🔄 (evita troca sem querer, como o Deba no gol).

## Aba Testes: qual nota acerta mais (04/12/2026)

Compara 3 candidatos nos jogos reais, cada semestre calculado só com os 4 anteriores: nota atual (`score`), **saldo ajustado** (`saldoAjustado()` em diretoria.js: plus-minus ajustado por regressão com λ=20, em gols de saldo por jogo) e a mistura. Resultado em 04/12 (3 últimos semestres, Sênior + Master, 198 jogos com vencedor): nota atual 54% / correlação 0,07 / 14 de 37 times no lugar; **saldo ajustado 58% / 0,22 / 21 de 37**; mistura 57% / 0,18 / 19 de 37. Nota sem presença (só gols/aproveitamento): 54% / 0,12 / 15 de 37, ou seja, a presença não ajuda a medir qualidade. **Desde 04/12 a nota sugerida do montador é a média padronizada de saldo ajustado + gols por jogo + destaques das súmulas** (goleiro: gols sofridos no lugar de gols), em percentil 1–5 dentro da categoria; presença e total de jogos não entram. **Gols por jogo são comparados só com quem joga na mesma posição** (correção de 04/12: antes um lateral era comparado com atacantes e ficava lá embaixo). **Destaques também são comparados dentro da mesma posição**, com destaques por jogo = (destaques + 0,5) / (jogos com súmula + 15), para não punir quem joga muito. A comparação é com o grupo da categoria 2027 (por idade), não só com a mesma posição: ex. Thadeo (lateral, Sênior) fica 57: saldo ajustado abaixo da média da Sênior, gols acima da média dos defensores, destaques abaixo da média dos defensores. Na aba Testes: nova 57% / 0,22 / 19 de 37; antiga 54% / 0,07 / 14 de 37; só saldo 58% / 0,22 / 21 de 37 (empate técnico com a nova; em 6 semestres testados fora do app a combinação foi melhor: 58% / 0,20 contra 56% / 0,13). No radar da carta, "Jogos" foi trocado por SAL (saldo ajustado) e a presença diz que não é nota.

## Fotos das cartas (04/12/2026)

`scraper/rostos.py` (robô "Recortar rostos" no GitHub Actions, roda depois de cada atualização de dados) baixa as fotos do site, acha o rosto com o OpenCV e salva `app/rostos/r<hash>.jpg` (160×160, rosto sempre do mesmo tamanho). `app/rostos.js` liga atleta → arquivo. Fotos em que o rosto não foi achado ficam listadas em `scraper/rostos_revisar.md`.

**07/12/2026:** o detector antigo (Haar) confundia o escudo da camisa verde de goleiro com rosto e recortava o corpo (Brisa, Carlinhos Lavino, Daphnis, Marcinho Fernandes, Nene, Neneu, Robertinho, Robson Cassemiro, Serginho Ogibowski, Alan Cabeça, Nunes - Goleiro). Trocado pelo YuNet (rede neural do OpenCV, modelo em `scraper/modelos/`), e o rosto é conferido de novo no recorte (tem de estar no centro; se não estiver, tenta o próximo candidato e, por fim, o app mostra a foto original). Na escolha entre candidatos a confiança pesa mais (o alambrado atrás do Miguel virava "rosto"). Para reprocessar todas as fotos, aumentar `VERSAO` em `rostos.py`.

## Mesa de montagem (Diretoria, 04/12/2026)

Contexto (Thadeo): hoje a Diretoria monta uma prévia dos times numa planilha Excel (mover jogador = copiar e colar célula), depois reúne os coordenadores para concordar. A reclamação é falta de equilíbrio na Sênior: alguns diretores montam time mais forte. A Diretoria usa no PC e na TV (reunião); os atletas, no celular. **Sem atrito**: o app não aponta o "time do diretor"; mostra equilíbrio de forma neutra e guarda o histórico.

Aba `mesa` (agora a primeira e padrão da Diretoria): os times da liga lado a lado + "Sem time"; no PC, arrastar e soltar **em cima de outro jogador troca os dois**, soltar no espaço livre do time só move; no celular, tocar no jogador e depois "Mover para cá" ou no ⇄ de quem vai trocar; quem é movido fica fixado (📌). Força de cada time (40–99) = média das notas dos avaliadores ou sugestão pelos números; régua com o ponto acima/abaixo da média da liga (faixa verde ±0,12 na escala 1–5). Faixa de estado: Equilibrado / Quase lá / Desequilibrado pela diferença entre o mais forte e o mais fraco. "Trocas que equilibram": até 3 trocas de mesma função, sem mexer em fixados, que mais aproximam os times da média. Histórico neutro de alterações (`st.hist`, sincroniza pela planilha). Modo reunião: tela cheia com letra grande. `garantirTimes(L)` é usado pela Mesa e pela aba Times.

**Draft** (Mesa → Draft): "Começar draft" deixa só os fixados (📌) nos times, põe o resto na lista e **sorteia a ordem dos times** (`st.draft[cat] = {ordem, base}`; dá para sortear de novo antes da 1ª escolha). **Um time por vez, em cobrinha** (1-2-3-4-5, 5-4-3-2-1...), mostrando de quem é a vez (e o coordenador, se definido na aba 2027); só o time da vez recebe, e só jogador da rodada atual; no draft, soltar em cima de alguém só adiciona (não troca). A vez é calculada pelo número de escolhas feitas, então o Desfazer devolve a vez. rodadas Espinhas (qualquer posição) → Goleiros → Zagueiros → Laterais → Volantes → Meias → Atacantes; em cada rodada a lista vem do mais forte para o mais fraco; ordem livre, com o time sugerido destacado: o que tem menos daquele grupo; empate, o que tem **menos jogadores no total**; empate, a **menor soma de força** (correção de 04/12: antes usava a média, que engana com times de tamanhos diferentes). Espinha conta pela posição dele nas rodadas seguintes. Durante o draft cada time mostra a **soma** da força dos escolhidos, a régua fica escondida e a comparação de equilíbrio só aparece quando todos tiverem time.

Falta (combinado): página "Times 2027" só de consulta para os atletas, depois de aprovado.

## Preparação da apresentação (23/12/2026)

- **Comparar**: escolhe os jogadores digitando o nome (`PAGES.comparar` em `perfil.js`); quem já usa o Meu perfil entra como primeiro jogador.
- **Distribuição 2027**: a primeira sugestão de times é igual em todos os aparelhos (`sorteFixa` em `diretoria.js`); "Sortear de novo" continua sorteando de verdade.
- **sw.js**: confere cada arquivo com o servidor (antes, até 10 minutos depois de publicar, o navegador podia misturar arquivo velho e novo) e, com sinal ruim, abre com o que está guardado depois de 6 segundos.

## Ideias guardadas para depois (04/12/2026)

Em ordem de impacto:
1. **Confirmação de presença por link (Fase 2)**: jogador confirma sem login; o coordenador escala o time do sábado usando o mesmo campo do modo FIFA.
2. **Suspensões na área do coordenador**: a lista de suspensos e pendurados já existe (Mais → Suspensos e pendurados e no Início); falta levar para a escalação do coordenador.
3. **"Meu perfil" fixo** (feito em 23/12/2026, `app/perfil.js`): o jogador escolhe quem é uma vez, e o Início abre com os números dele, o próximo jogo e a situação de cartões.
4. **Aviso de rodada nova**: notificação quando sair resultado ou escala.
5. **Craque da rodada por voto**: mesmo esquema de link sem login da presença.

Coordenadores 2026-2º sem como avaliadores: `COORD_2026` em `app/diretoria.js`, preenchido a partir das súmulas (campo coordenador de cada jogo); nota para o próprio time com peso ½, inclusive para diretores que coordenaram (Zé Rodrigo, Boca, Lino). Notas de 1 a 5 com meio ponto; cartas mostram 40–99.

## Tabelas com seletores (04/12/2026)

A página Tabelas mostra uma tabela por vez: temporada (seletor), categoria (Sênior/Master) e fase (Geral = campanha somada, cada turno, Mata-mata). Embaixo de cada turno, os jogos ficam recolhidos. O botão do resumo para WhatsApp saiu do Início (continua em Mais → Resumo da rodada). Árbitros aparecem com um ícone de apito (`B.apito` em site.js) no lugar do cartão amarelo.

**Tema:** claro por padrão para todos (antes seguia o celular). Em Mais → Aparência dá para escolher Claro, Escuro ou Igual ao celular (`localStorage['bagaco-tema']`, aplicado por um script no `<head>` do index.html via `data-theme`). Regras de modo escuro novas devem valer para `:root:not([data-theme="light"])` dentro do `@media (prefers-color-scheme: dark)` e também para `:root[data-theme="dark"]`. No modo escuro os escudos têm círculo claro atrás (o do Tottenham sumia).

## Redesenho (04/12/2026)

Pedido do Thadeo: tirar a "cara de IA". Piloto em 04/12: **Início novo foi rejeitado e desfeito** (não gostou; o placar novo tinha tirado os escudos dos times e no computador ficava um vazio entre os nomes). O Início voltou ao anterior, só com a correção da faixa da festa (o "ver detalhes" flutuava e espremia o placar). O perfil do jogador novo (rosto + faixa de números no azul noite, sem emojis) continua no ar, aguardando opinião. Tentativa descartada: número da camisa gigante vazado atrás do nome (parecia defeito). Lição: não tirar escudos; testar também no computador e no modo escuro antes de publicar.

## Auditoria dos números (04/12/2026)

- Recálculo independente em Python (fora do app, a partir dos dados brutos): jogos, gols, jogos no gol, gols sofridos, destaques, saldo ajustado e nota sugerida batem para os 213 de 213 atletas.
- Diferenças de gols do perfil × súmula: explicadas pelos 19 "gols de bolsa" (D.BG). O app está certo.
- Correções feitas na nota sugerida: quem tem poucos jogos é puxado para o meio (fator n/(n+8)); goleiro com poucos jogos no gol começa de 1,8 gol sofrido por jogo; nos grupos pequenos (goleiros, 6 a 7 por faixa) a nota vem do tamanho da diferença para a média, não da colocação (antes um goleiro com 2 jogos ficava acima de titulares). Teste: 59% de acerto, correlação 0,25.
- Mesa e Dar notas mostram "por que essa nota" (cada medida em palavras, colocação na faixa e avisos de poucos jogos, posição não confirmada e jogos sem goleiro).
- Pendências nos dados, para a Diretoria resolver: 193 de 676 jogos-time sem goleiro listado no site; posição da súmula confere com a da Diretoria só em 69% (111 atletas sem posição confirmada); nomes parecidos (Bolinha - Goleiro × Bolinha - Marcello Morelli; Nene × Neneu; Ricardinho - Lateral × Ricardinho - R7; Thadeo - Goleiro × Thadeo); Du Hiroyuki aparece nos dois times em Celta × Barcelona Sênior de 15/03/2025; 4 destaques de súmula de quem não está na escalação; Thadeo - Goleiro sem data de nascimento.

## Revisão antes da apresentação (22/12/2026)

- **Modo sem internet**: nunca guardava nada na primeira visita, porque `manual.js` estava repetido na lista do `sw.js` (`addAll` falha inteiro com item repetido). Nunca repetir arquivo em `FILES`.
- **Fim de semestre**: com as finais decididas e sem jogos marcados, o Início mostra os campeões e o link dos prêmios, e esconde suspensos e pendurados (continuam em Mais).
- **Menu Mais**: Vestiário e Preleção saíram do menu (`MOSTRAR_NO_MENU` em `vestiario.js`). "Distribuição dos times 2027" só aparece no aparelho que já abriu `#/diretoria` pelo link ou ligou a planilha (`B.ehDiretoria`). Não é senha.
- **Hoje**: usar sempre `B.hoje()` (horário de Brasília), nunca `toISOString()` direto.
- **Campeões do 1º sem 2026** (`D.CAMP` em `manual.js`): Fulham (Sênior) e Burnley (Master). O site não publicou as finais como jogo; os campeões estão nas artes da galeria `/galeria/2026-1o-semestre-campeonato-ingles/`. O app mostrava Newcastle na Master pela melhor campanha, e estava errado. Ao fim de cada semestre, conferir a galeria e a página Classificação.
- **3º lugar de 12/12/2026**: Master, Chelsea 3 × 0 Burnley (súmula em foto). Sênior: sem súmula nem colocação no site em 22/12.

## Meu perfil, Retrospectiva e letras (23/12/2026)

- **Meu perfil** (`#/eu`, `app/perfil.js`): a escolha fica em `localStorage` (`bagaco-eu`), só no aparelho. Com perfil escolhido, o Início abre com o cartão dele; sem perfil, aparece um convite de uma linha que some no × (`bagaco-eu-convite`). Suspenso ou pendurado só aparece enquanto o time dele tem jogo marcado.
- **Retrospectiva** (`#/retrospectiva/<jogador>?ano=2026`): imagem 1080 × 1350 feita em canvas. Só entram fotos guardadas no app (`rostos/`, `img/`): foto de outro site bloqueia a exportação da imagem. Artilharia do ano = gols por categoria no ano civil, somando os dois semestres.
- **Letras**: mínimo de 12px no app; nas cartas do modo FIFA, 10,5px no celular e 11px no computador. O Modo reunião tem tamanhos próprios, maiores a partir de 1800px de largura (TV).
- **Título por jogador** (falta o Thadeo confirmar): só conta para quem terminou o semestre no time campeão, ou seja, o time do último jogo dele naquele semestre e categoria. Jogo de bolsa não conta como time (marca `1` no fim da linha em `ESCALACOES`, `manual.js`). Para voltar à regra antiga (todos que jogaram pelo campeão), trocar `CRITERIO_TITULO` em `features.js` para `'qualquer'`.
- **Suspensos** (`cartoes` em `site.js`, 23/12/2026): refeito pelo art. 36 do Regulamento e art. 27 do Código. Conta por jogos do time do atleta, 5º amarelo mais vermelho = 2 jogos, o que sobra passa para o campeonato seguinte, e o expulso fica na lista "a confirmar" até voltar a uma escalação. As penas da Comissão não estão nos dados.
