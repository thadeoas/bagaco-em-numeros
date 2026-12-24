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
- **Não há jogos de 2023-2º sem no site.** O campeonato aconteceu (82º, Copa do Mundo, homenagem ao Zé Ricardo): há fotos de agosto de 2023 na galeria, mas nenhuma página de jogo.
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
- **Arquivos do app**: `app.js`, `features.js`, `site.js`, `conteudo.js`, `diretoria.js` (tela da senha da Diretoria) e `diretoria.bin` (a ferramenta, cifrada), `simulador.js`, `sumulas.js` (destaques, árbitros, resumo da rodada), `avisos.js` (Avisos da liga), `manual.js` (correções e leituras das súmulas), `posicoes.js`.
- **Súmulas**: as leituras ficam em `app/manual.js`, em `D.SU` (jogo → [destaque escrito, lado h/a, id do jogador, árbitro, [assistentes]]). **Todas as súmulas em foto do site estão lidas** (489 jogos, de fev/2024 até 28/11/2026). Antes de fev/2024 o site não tem foto de súmula (só bandeiras e escudos), então não há o que ler. Daqui para frente, só as rodadas novas: ler a foto de cada jogo e acrescentar em `D.SU` (bloco do 2º sem 2026 ou um bloco novo). Sempre `git pull --rebase` antes de publicar.
- **Arbitragem escalada**: `D.ESC` em `manual.js` (preencher a cada rodada a partir da arte da liga).
- **Pendências de nomes**: "Maurinho" (árbitro) ainda sem saber se é Mauricinho ou Mauro; "Rodrigo" e "Rodrigão" separados.
- **Próximos passos combinados**: inscrições 2027 por link (alimenta o Montador), piloto automático semanal (testes + súmulas novas), divulgação do app (QR code), conversa com a nova Diretoria sobre tornar o app oficial, lista "Conferir" das leituras.

## Fotos das cartas (04/12/2026)

`scraper/rostos.py` (robô "Recortar rostos" no GitHub Actions, roda depois de cada atualização de dados) baixa as fotos do site, acha o rosto com o OpenCV e salva `app/rostos/r<hash>.jpg` (160×160, rosto sempre do mesmo tamanho). `app/rostos.js` liga atleta → arquivo. Fotos em que o rosto não foi achado ficam listadas em `scraper/rostos_revisar.md`.

**07/12/2026:** o detector antigo (Haar) confundia o escudo da camisa verde de goleiro com rosto e recortava o corpo (Brisa, Carlinhos Lavino, Daphnis, Marcinho Fernandes, Nene, Neneu, Robertinho, Robson Cassemiro, Serginho Ogibowski, Alan Cabeça, Nunes - Goleiro). Trocado pelo YuNet (rede neural do OpenCV, modelo em `scraper/modelos/`), e o rosto é conferido de novo no recorte (tem de estar no centro; se não estiver, tenta o próximo candidato e, por fim, o app mostra a foto original). Na escolha entre candidatos a confiança pesa mais (o alambrado atrás do Miguel virava "rosto"). Para reprocessar todas as fotos, aumentar `VERSAO` em `rostos.py`.

## Preparação da apresentação (23/12/2026)

- **Comparar**: escolhe os jogadores digitando o nome (`PAGES.comparar` em `perfil.js`); quem já usa o Meu perfil entra como primeiro jogador.
- **sw.js**: confere cada arquivo com o servidor (antes, até 10 minutos depois de publicar, o navegador podia misturar arquivo velho e novo) e, com sinal ruim, abre com o que está guardado depois de 6 segundos.

## Notas de atletas fora do app público (23/12/2026)

- Decisão do Thadeo: nenhuma nota de atleta no app publicado até existir uma senha. O endereço `#/diretoria` abria para qualquer pessoa.
- Saíram: Distribuição 2027 (`diretoria.js` agora só mostra um aviso), Vestiário, Preleção, `impacto.js`, a resposta de quem joga em 2027 e as notas do "Modo FIFA", que virou "Time em campo".
- O código legível da ferramenta fica fora deste repositório, na pasta particular do projeto (`diretoria/`). Não trazer de volta sem cifrar: o repositório é público e o `conferir.mjs` reprova. Desde 24/12/2026 a Distribuição 2027 está no app com senha (seção seguinte). Vestiário e Preleção seguem fora.

## Área da Diretoria com senha (24/12/2026)

- **Onde**: Mais → Área da Diretoria (`#/diretoria`). `app/diretoria.js` só tem a tela da senha; a ferramenta vai cifrada em `app/diretoria.bin` (AES-GCM, chave tirada da senha por PBKDF2 com 1 milhão de voltas). Sem a senha o arquivo não abre, nem para quem baixa o repositório.
- **Mudou a ferramenta**: editar em `diretoria/arquivos/` na pasta particular, rodar `node ferramentas/cofre.mjs /mnt/project-files/diretoria/arquivos /mnt/project-files/diretoria/senha-da-diretoria.txt`, subir o cache do `sw.js` e publicar. Rodada nova não exige nada: os números vêm do `data.js`.
- **Senha**: 7 palavras sorteadas, guardadas só na pasta particular. O arquivo cifrado é público e aceita tentativas sem limite, então nunca usar senha inventada por pessoa. Nunca escrever a senha no repositório, em PR ou em conversa.
- **Trocar a senha**: trocar as palavras no arquivo da senha, rodar o `cofre.mjs` e publicar. Quem tinha a antiga deixa de entrar no app, mas ela ainda abre o `diretoria.bin` antigo, que fica no histórico do GitHub.
- **O que a senha não cobre**: as notas dadas por cada diretor ficam no aparelho dele (e na planilha, se for ligada), não no `diretoria.bin`. As versões de antes de 23/12/2026, sem senha, seguem no histórico do repositório. `OCULTAR_ATLETAS` não mexe no `diretoria.bin`.
- **Versão final fechada**: vale em todas as abas (Mesa, Draft, Atletas e Times). Só "Reabrir para mudanças" libera os times. Trancar fecha também as outras abas do navegador.
- Teste: `node ferramentas/testar-diretoria.mjs [ARQUIVO_DA_SENHA]`.

## Atleta que pede para sair do app (23/12/2026)

- **Como usar**: no GitHub, Settings → Secrets and variables → Actions → New repository secret, nome `OCULTAR_ATLETAS`, valor com os ids separados por vírgula ou espaço (o id é o fim do endereço da página do atleta, `#/jogador/<id>`). Depois, em Actions, rodar "Publicar app". O segredo guardado não pode ser lido de volta: anotar a lista fora do repositório, porque para mudar é preciso escrever a lista inteira de novo. Para voltar atrás, tirar o id e publicar.
- **Como funciona**: `ferramentas/ocultar.mjs` roda só na publicação e troca os dados na cópia que vai ao ar. O repositório não muda, o robô atualiza à vontade e o atleta não volta. Quem tem cadastro de linha e de goleiro (`D.MESMA`) sai dos dois. Se um id não existe ou se sobra o nome em algum arquivo, a publicação para e o app fica como estava.
- **O que fica**: placar, gols, cartões e tabelas não mudam. No jogo aparece "Atleta reservado", sem link; nas listas, na busca e nos recordes ele não aparece.
- **LIMITE: não é sigilo.** Isso tira do app. O nome continua nos dados deste repositório público e no histórico dele, continua no site oficial, e quem comparar o app com o repositório descobre quem foi.
- **O que conferir com os olhos**: as fotos (súmula, artes de destaques, álbuns) vêm do site e podem mostrar o nome. Texto com o nome civil que o cadastro não tem, apelido solto ou só o primeiro nome (Avisos, Quem faz parte, notícias, comentários) também pode ficar.
- Teste: `node ferramentas/testar-ocultar.mjs` (aceita ids para testar outros atletas).

## Presença por link (23/12/2026)

- `app/presenca.js`: `#/presenca` (minhas listas e criar), `#/presenca/<time>` (jogador, sem login), o mesmo com `?chave=` (coordenador; a chave sai do endereço e fica no aparelho) e `#/presenca/exemplo` (só no aparelho, para demonstrar).
- **Link fixo por time**: vale para todos os jogos. Data nova começa lista nova; mesma data só corrige os dados. Cada jogo fica guardado na planilha.
- **Para ligar**: instalar `presenca/planilha.gs` em uma planilha Google (passo a passo no topo do arquivo) e pôr o endereço `/exec` em `PLANILHA`, em `app/presenca.js`. Enquanto estiver vazio, só o exemplo funciona e o item não aparece no menu Mais. O endereço pode ser público; o código dos coordenadores **não** vai para o repositório.
- **Sem login**: quem tem o link do time pode responder por qualquer nome. A planilha diz se a resposta veio pelo link ou pelo coordenador.
- Teste: `node ferramentas/testar-presenca.mjs` roda o código da planilha com vários celulares ao mesmo tempo.

## História do Bagaço (23/12/2026)

- `app/historia.js` e `app/historia.css`, em `#/historia` (Mais → História do Bagaço): linha do tempo, campeões por semestre (`?v=campeoes`), rivais (`?v=rivalidades&j=<jogador>`) e evolução dos recordes (`?v=recordes`). Fotos em `app/img/historia/`, cópias reduzidas da galeria do site.
- **Campeões de 2024**, achados nas artes da biblioteca do site (`wp-json/wp/v2/media`) e postos em `D.CAMP`: Napoli e Juventus (1º sem), Milan e Genoa (2º sem). Passaram a contar como título de jogador.
- **De 2020 a 2023 o site não publicou os campeões.** O regulamento de 2023 previa semifinais e finais, então a melhor campanha não é o campeão. No 1º sem 2022 os finalistas vieram dos títulos dos vídeos (`D.FINALISTAS`, em `manual.js`); o YouTube pede login à nuvem, então falta alguém assistir e dizer quem ganhou. Outra pista: álbuns do Flickr das finais de dez/2021 (link na tela). Se alguém informar, acrescentar em `D.CAMP`.
- Número do campeonato, homenageado e observação de cada semestre ficam em `NUMERO`, `HOMENAGEM` e `NOTA`. Só entra o que o site escreveu. Atualizar a cada semestre.

## Ideias guardadas para depois (04/12/2026)

Em ordem de impacto:
1. **Escalar o time do sábado** a partir de quem confirmou na presença por link (a presença foi feita em 23/12/2026, ver a seção dela).
2. **Suspensões na área do coordenador**: a lista de suspensos e pendurados já existe (Mais → Suspensos e pendurados e no Início); falta levar para a escalação do coordenador.
3. **"Meu perfil" fixo** (feito em 23/12/2026, `app/perfil.js`): o jogador escolhe quem é uma vez, e o Início abre com os números dele, o próximo jogo e a situação de cartões.
4. **Aviso de rodada nova** (feito em 24/12/2026, falta ligar; ver "Notificações").
5. **Craque da rodada por voto**: mesmo esquema de link sem login da presença.

## Tabelas com seletores (04/12/2026)

A página Tabelas mostra uma tabela por vez: temporada (seletor), categoria (Sênior/Master) e fase (Geral = campanha somada, cada turno, Mata-mata). Embaixo de cada turno, os jogos ficam recolhidos. O botão do resumo para WhatsApp saiu do Início (continua em Mais → Resumo da rodada). Árbitros aparecem com um ícone de apito (`B.apito` em site.js) no lugar do cartão amarelo.

**Tema:** claro por padrão para todos (antes seguia o celular). Em Mais → Aparência dá para escolher Claro, Escuro ou Igual ao celular (`localStorage['bagaco-tema']`, aplicado por um script no `<head>` do index.html via `data-theme`). Regras de modo escuro novas devem valer para `:root:not([data-theme="light"])` dentro do `@media (prefers-color-scheme: dark)` e também para `:root[data-theme="dark"]`. No modo escuro os escudos têm círculo claro atrás (o do Tottenham sumia).

## Redesenho (04/12/2026)

Pedido do Thadeo: tirar a "cara de IA". Piloto em 04/12: **Início novo foi rejeitado e desfeito** (não gostou; o placar novo tinha tirado os escudos dos times e no computador ficava um vazio entre os nomes). O Início voltou ao anterior, só com a correção da faixa da festa (o "ver detalhes" flutuava e espremia o placar). O perfil do jogador novo (rosto + faixa de números no azul noite, sem emojis) continua no ar, aguardando opinião. Tentativa descartada: número da camisa gigante vazado atrás do nome (parecia defeito). Lição: não tirar escudos; testar também no computador e no modo escuro antes de publicar.

## Auditoria dos números (04/12/2026)

- Recálculo independente em Python (fora do app, a partir dos dados brutos): jogos, gols, jogos no gol, gols sofridos, destaques, saldo ajustado e nota sugerida batem para os 213 de 213 atletas.
- Diferenças de gols do perfil × súmula: explicadas pelos 19 "gols de bolsa" (D.BG). O app está certo.
- Pendências nos dados, para a Diretoria resolver: 193 de 676 jogos-time sem goleiro listado no site; posição da súmula confere com a da Diretoria só em 69% (111 atletas sem posição confirmada); nomes parecidos (Bolinha - Goleiro × Bolinha - Marcello Morelli; Nene × Neneu; Ricardinho - Lateral × Ricardinho - R7; Thadeo - Goleiro × Thadeo); Du Hiroyuki aparece nos dois times em Celta × Barcelona Sênior de 15/03/2025; 4 destaques de súmula de quem não está na escalação; Thadeo - Goleiro sem data de nascimento.

## Revisão antes da apresentação (22/12/2026)

- **Modo sem internet**: nunca guardava nada na primeira visita, porque `manual.js` estava repetido na lista do `sw.js` (`addAll` falha inteiro com item repetido). Nunca repetir arquivo em `FILES`.
- **Fim de semestre**: com as finais decididas e sem jogos marcados, o Início mostra os campeões e o link dos prêmios, e esconde suspensos e pendurados (continuam em Mais).
- **Hoje**: usar sempre `B.hoje()` (horário de Brasília), nunca `toISOString()` direto.
- **Campeões do 1º sem 2026** (`D.CAMP` em `manual.js`): Fulham (Sênior) e Burnley (Master). O site não publicou as finais como jogo; os campeões estão nas artes da galeria `/galeria/2026-1o-semestre-campeonato-ingles/`. O app mostrava Newcastle na Master pela melhor campanha, e estava errado. Ao fim de cada semestre, conferir a galeria e a página Classificação.
- **3º lugar de 12/12/2026**: Master, Chelsea 3 × 0 Burnley (súmula em foto). Sênior: sem página, súmula nem colocação no site em 23/12; ao aparecer, o jogo `previsto-…` some sozinho.

## Ensaio da virada para 2027 (23/12/2026)

`python3 ferramentas/ensaio.py` copia o projeto para `/tmp/ensaio-bagaco`, sobe um site de mentira e roda os robôs e os testes de verdade em 7 datas de 2027, da tabela publicada ao 2º semestre. Times, elencos e placares são inventados e não entram em `app/`. O que mudou por causa dele:

- **Robô de dados**: acompanha jogo remarcado, cancelado e placar corrigido semanas depois; uma releitura que falha não mexe no jogo guardado; página que não existe (404) não trava. O semestre vem do nome do campeonato, então uma final em julho continua no 1º semestre.
- **Página sem data no site** (3º lugar da Master de 12/12/2026): a data fica em `SEM_DATA`, em `scraper/atualizar.py`. Outra igual aparece como ERRO, com o endereço. Procurar a data no site antes de acrescentar.
- **`D.EL`** (em `data.js`): elenco de cada time do semestre mais recente, lido das páginas dos clubes. Usado antes da 1ª rodada na página do clube e no Meu perfil, e para achar o time novo de quem deve suspensão.
- **Suspensos**: a dívida de um campeonato segue o atleta até o time em que ele estiver no seguinte.
- **Antes da 1ª rodada**: o Início mostra os últimos campeões, Tabelas avisa quando começa e Prêmios abre no último semestre com jogos.
- **Final com semifinal empatada sem pênaltis no site**: o campeão é reconhecido pelo jogo da final.
- **A cada semestre, à mão**: os avisos em `app/avisos.js` (final, inscrições) e `PREV` em `manual.js` são de 2026.

## Meu perfil, Retrospectiva e letras (23/12/2026)

- **Meu perfil** (`#/eu`, `app/perfil.js`): a escolha fica em `localStorage` (`bagaco-eu`), só no aparelho. Com perfil escolhido, o Início abre com o cartão dele; sem perfil, aparece um convite de uma linha que some no × (`bagaco-eu-convite`). Suspenso ou pendurado só aparece enquanto o time dele tem jogo marcado.
- **Retrospectiva** (`#/retrospectiva/<jogador>?ano=2026`): imagem 1080 × 1350 feita em canvas. Só entram fotos guardadas no app (`rostos/`, `img/`): foto de outro site bloqueia a exportação da imagem. Artilharia do ano = gols por categoria no ano civil, somando os dois semestres.
- **Letras**: mínimo de 12px no app; nas cartas do modo FIFA, 10,5px no celular e 11px no computador. O Modo reunião tem tamanhos próprios, maiores a partir de 1800px de largura (TV).
- **Título por jogador** (confirmado pelo Thadeo em 23/12/2026): só conta para quem terminou o semestre no time campeão, ou seja, o time do último jogo dele naquele semestre e categoria. Jogo de bolsa não conta como time (marca `1` no fim da linha em `ESCALACOES`, `manual.js`). Para voltar à regra antiga (todos que jogaram pelo campeão), trocar `CRITERIO_TITULO` em `features.js` para `'qualquer'`.
- **Suspensos** (`cartoes` em `site.js`, 23/12/2026): refeito pelo art. 36 do Regulamento e art. 27 do Código. Conta por jogos do time do atleta, 5º amarelo mais vermelho = 2 jogos, o que sobra passa para o campeonato seguinte, e o expulso fica na lista "a confirmar" até voltar a uma escalação. As penas da Comissão não estão nos dados. No Início e em Suspensos aparece também a dívida do campeonato anterior de quem não voltou a jogar.

## Contas corrigidas (23/12/2026)

- **Bônus de turno** (art. 34, par. 1º): o 1º e o 2º de cada turno levam 1 ponto para o **3º** turno; no 2º turno os pontos começam do zero. Em 2024-1, 2024-2 e 2025-1 a liga usava outra conta, com bônus já no 2º turno: vale o `D.BONUS`. Sem 3º turno (Master com 7 times: 2024-2, 2025-1 e 2026-1), o bônus entra no 2º turno e os 4 primeiros vão à semifinal. O regulamento de 2026 não escreve esse caso: foi deduzido das semifinais publicadas (2025-1: Espanyol só é 4º com o bônus; 2024-2: Sampdoria só é 1º com ele).
- **Semifinais de 27/06/2026**: o site as pôs como "3º Turno"; a competição é corrigida por id em `manual.js`.
- **Desempate**: a aba Geral também usa o confronto direto (pontos, depois saldo). Faltam os cartões, que ainda não decidiram nenhum caso.
- **Gol de bolsa** (`B.golsBolsa`): conta na ficha e não conta na artilharia do semestre (Início, Prêmios, Resumo, História e posição na Retrospectiva).
- **Prêmios**: o time ao lado do nome é o do semestre (`B.timeNoSemestre`), não o do último jogo, que pode ter sido de bolsa.
- **A acertar antes da 1ª rodada de 2027**: expulso que não volta a jogar some da lista depois da 1ª rodada do time novo (achado em teste com datas simuladas).

## Conferência completa com o site e as súmulas (23/12/2026)
- As 945 páginas de jogo do site foram relidas e batem com o app em placar, data, gols, cartões, escalações e pênaltis. A exceção é Chelsea 3 x 0 Burnley Master (3º lugar, 12/12/2026), que o site publicou sem data nem hora.
- As 67 tabelas de classificação do site batem com o app, agora também nos pontos. Dois casos ficam diferentes por causa do site: na 1ª fase da Sênior de 2023 ele conta um Alemanha 2 x 0 França a mais, e o 3º turno Master do 1º semestre de 2026 está incompleto.
- **Bônus de turno:** o valor oficial de cada tabela está em `D.BONUS` (`manual.js`). Turno que não está ali segue o art. 34: 1º e 2º do 1º e do 2º turno levam 1 ponto cada, só para o 3º turno. O 2º turno começa do zero.
- **2º semestre de 2020:** a liga dava 3 pontos por vitória, 2 por empate e 1 por derrota (`pontosDe` em `features.js`).
- **Gols de bolsa:** 4 que o robô não reconhecia estão em `manual.js`. A artilharia do Início não conta gol de bolsa, igual à oficial.
- **Goleiro de bolsa citado só no comentário** aparece na página do jogo, sem entrar na conta de jogos do atleta (`goleiroBolsa` em `app.js`).
- As diferenças entre a foto da súmula e o site não mudam o app sem o ok do Thadeo. Em 23/12/2026 ele liberou os casos claros: estão em `CARTOES_SUMULA` e `ESCALACOES` (`manual.js`), que o robô não apaga. Por isso esses cartões não batem com a página do site, de propósito. As dúvidas ficam fora do repositório.

## Busca, menu e instalação (24/12/2026)

- **Busca**: acha jogadores e times (um por nome e categoria, abrindo no semestre mais recente).
- **Jogos por time** (`#/jogos?time=Arsenal`): filtra pelo nome curto do time. Em "Todas as temporadas" soma os semestres. No endereço isso é `t=todas`; sem `t`, abre o semestre atual.
- **Mais**: os itens mais usados ficam à vista e o resto em "Ver tudo". Item novo entra direto em `PAGES.mais`, em `site.js`. Nossa História e Fundação abrem pela História do Bagaço.
- **Instalar no celular** (`#/instalar`, `app/instalar.js`): some do menu quando o app já está instalado.
- **Avisos**: evento que passou desce sozinho para "Já aconteceu". `ate: '2027'` prende o aviso no topo até o primeiro jogo realizado do ano.
- **Prévia do link no WhatsApp**: `app/img/capa.jpg` (1200 × 630), com números arredondados para não envelhecer a cada rodada. O WhatsApp guarda a prévia antiga por um tempo.

## Trava, avisos de erro e inscrição (24/12/2026)

- **Trava dos dados**: o robô só salva se passarem `conferir.mjs` e `trava.mjs` (compara com a versão anterior: jogo que some, placar perdido, muitas mudanças de uma vez, páginas vazias). Se barrar, o app fica com os dados anteriores, a próxima execução tenta de novo e o GitHub abre a issue "Atualização dos dados parada", que fecha sozinha quando normaliza. Mudança grande e verdadeira: Actions → Atualizar dados → Run workflow, marcando "Aceitar mudança grande". A publicação também para se o `conferir.mjs` reprovar.
- **Avisar um erro** (`#/erro`, `app/formularios.js`, link no rodapé e em Conferir): já diz de que tela a pessoa veio. Com a planilha ligada, vai para a aba `erros`; sem ela, abre o WhatsApp com o texto pronto.
- **Inscrição 2027** (`#/inscricao`): FECHADA, porque pede dados pessoais e a Diretoria ainda não aprovou. Exemplo em `#/inscricao/exemplo`. Para abrir: planilha ligada, `INSCRICAO_ABERTA = true` na planilha (e publicar nova versão dela) e `ABERTA = true` em `formularios.js`. O botão aparece sozinho no aviso de inscrições. As abas `erros` e `inscricoes` não podem ser lidas pelo endereço público.
- O art. 50 do Regulamento diz que a Lista de Espera tem formulário próprio: confirmar com a Diretoria se este serve.

## Notificações (24/12/2026)

- **O que chega**: os resultados da rodada e a escala (jogos, horários e, se já saiu, a arbitragem de `D.ESC`). Com a arbitragem preenchida a escala sai logo; sem ela, na véspera. A pessoa escolhe todos os jogos ou só os times dela (`#/notificacoes`).
- **Caminho**: `ferramentas/notificacoes.mjs` roda no `publicar.yml`, depois da conferência e do `ocultar.mjs`, e escreve `notificacoes.json` só na cópia que vai ao ar. De hora em hora, das 8h às 21h, `presenca/avisos.gs` (no mesmo Apps Script da presença) lê esse arquivo e acorda os aparelhos inscritos. O toque vai sem texto; o `sw.js` lê o mesmo arquivo e monta a notificação.
- **Onde ficam os aparelhos**: na aba "aparelhos" da planilha, só com o endereço de entrega e os times. A chave de assinatura nasce no Apps Script (Propriedades do script) e nunca vem para o repositório.
- **Para ligar**: instalar a planilha com `presenca/avisos.gs` junto, executar `ligarNotificacoes` uma vez no editor e autorizar, pôr o endereço em `PLANILHA` (`app/presenca.js`) e trocar `LIGADA` para `true` em `app/notificacoes.js`. Enquanto estiver `false`, só o exemplo funciona e o item não aparece no Mais. Para parar os envios: `desligarNotificacoes`.
- **Correções**: placar corrigido depois não gera outra notificação. Resultado que faltava na rodada gera. Jogo que muda de horário depois do aviso gera outro (o horário faz parte da chave).
- **iPhone**: só com o app instalado na tela de início e iOS 16.4 ou mais novo.
- **Virada do semestre**: quem escolheu um time que acabou volta a receber de todos os jogos, e a tela pede o time novo.
- Teste: `node ferramentas/testar-notificacoes.mjs`. A entrega em aparelho de verdade só dá para conferir depois de ligar.

## Imagens para o WhatsApp (24/12/2026)

- `app/imagens.js`: imagem da rodada em `#/resumo` e cartão do time em `#/time/<clube>?t=<semestre>` (botão na página do clube). O cartão é por semestre, porque os elencos mudam. Gol de bolsa não conta no artilheiro do time. Rodada com até 6 jogos cabe com os autores; acima disso os nomes saem sozinhos.
- Cada tela põe o próprio nome no título da página (função `route`, a partir do `h1`).
