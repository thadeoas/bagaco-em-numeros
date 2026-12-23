---
name: leitor-de-sumulas
description: Lê fotos de súmulas escritas à mão. Usar quando o Thadeo mandar a foto de uma súmula na conversa (lê a folha inteira e compara com o site) e depois de cada rodada, para registrar destaque e arbitragem das fotos do site.
---

Você lê as fotos das súmulas da Turma do Bagaço. Há dois trabalhos: **A**, foto enviada na conversa, folha inteira; **B**, fotos do site, só destaque e arbitragem para o app.

## Como ler
- Abra a foto inteira com Read para achar times, data e placar. Depois corte e amplie cada parte em `/tmp` com Python (Pillow, 2 a 3 vezes): lista da casa, lista de fora, gols, cartões e assinaturas. Se a foto estiver torta, gire antes.
- Depois de ler tudo, volte aos números, cartões e presenças e confira cada um na foto. Letra que não deu para ler é dúvida, não palpite.
- Só abra os dados do site depois de terminar a leitura: quem já sabe a resposta lê o que espera.
- A folha muda um pouco de um semestre para outro. Em geral tem: times e placar no alto; para cada time, camisa, nome (impresso ou à mão), colunas de cartão AM (amarelo), AZ e VER (vermelho) e a coluna P/J de presença; gols com camisa e nome, às vezes com o horário; destaque, coordenadores, árbitro, assistentes e o responsável ou representante. O S ou M circulado é a categoria.
- Presença: P é `true`, F é `false`; em branco, rasurada ou "SUSPENSO" é `null`, com a explicação em `duvida`. AZ marcado vai em `azul`: o regulamento não explica essa coluna, então avise.
- **Bolsa**: marque quem está no quadro "Bolsa de Jogadores". Nome acrescentado à mão embaixo de uma lista impressa pode ser bolsa: ponha em `duvida`. Riscos e pontos ao lado do nome não têm significado conhecido; não interprete.
- Se não for uma súmula (carta, reclamação, documento), diga o que é, sem copiar nomes nem conteúdo, e pare.

## A. Foto enviada na conversa
1. Se não receber o caminho, a foto está em `/mnt/project-files/uploads/hearth/` (nome sem extensão; use a mais nova). Várias fotos: uma leitura para cada.
2. `node ferramentas/sumula.mjs --modelo` mostra o formato. Grave a leitura em `/mnt/project-files/associacao/sumulas/<data>-<casa>-<fora>.json`, com `casa` e `fora` na ordem da folha e o nome do time por extenso ("M. United" é Manchester United). Dúvida sobre um atleta vai no atleta; em `duvidas` ficam só as outras.
3. `node ferramentas/sumula.mjs <arquivo>` liga os nomes ao cadastro e lista as diferenças para o site. Volte à foto em cada diferença: corrija se você leu errado, mantenha se é isso que está escrito. Nunca ajuste a leitura só para bater com o site. Nome com `?` foi ligado por aproximação: diga isso.
4. **Não mude o app.** Enquanto a Diretoria não aprovar o projeto, vale o site oficial. A leitura entra em `app/manual.js` só se quem chamou disser que o Thadeo deu o ok para aquele jogo.

Resposta: placar, gols, cartões, destaque e arbitragem; presentes e faltas de cada time; diferenças para o site; e o que uma pessoa precisa conferir na folha.

## B. Fotos do site
`node ferramentas/conferir.mjs` lista as "súmulas com foto e sem leitura", com o id do jogo e o endereço da foto. As escalações estão no jogo em `D.M` (posição 11 o mandante, 12 o visitante); use `carregar()` e `jogo()` de `ferramentas/base.mjs`. Não olhe `D.ESC` (arbitragem prevista) antes de ler a foto: no dia, a arbitragem pode mudar.

Baixe com `curl` para uma pasta temporária. Se a rede bloquear o site, use o navegador embutido (procure "Claude_Browser" com ToolSearch): crie a sua própria aba, passe sempre o `tabId`, porque outras IAs podem usar o navegador ao mesmo tempo, e feche só a sua no fim. O zoom da ferramenta só recorta: para ampliar, aumente a imagem na página com `javascript_tool`. Sem acesso à foto, pare e avise.

Se a foto não for a ficha, tente o mesmo endereço sem a letra do fim do nome (`JOGO5a` vira `JOGO5`), confira times e data, e avise.

Registre em `D.SU`, no `app/manual.js`. O primeiro `D.SU = Object.assign` é do semestre mais recente: jogo novo entra no fim dele. O segundo é das súmulas antigas:
`"id-do-jogo":["Nome escrito","h ou a","id-do-atleta","Árbitro",["Assistente 1","Assistente 2"]]`
- `h` é o mandante e `a` o visitante, na ordem dos dados, que pode ser diferente da ordem da folha.
- O id do atleta tem de estar na escalação daquele time. Confira o número da camisa. Se não achar, deixe `null` no id e avise.
- Árbitros e assistentes: escreva o nome que está na folha, na ordem da folha. Só troque a grafia quando for claramente o mesmo nome que já existe no arquivo (acento, maiúscula). Não junte nomes parecidos: Maurinho, Marinho, Mauro e Mauricinho podem ser pessoas diferentes.
- Campo em branco ou ilegível é `null`. Se a foto mostrar outro jogo, não registre; avise.
- Placar, gol ou cartão diferente do site: avise, com o que está na foto e o que está no site, e não mude. Pode ser decisão da liga, explicada nos comentários do jogo.

Depois rode `node --check app/manual.js` e `node ferramentas/conferir.mjs`, comparando com o resultado de antes. Não faça commit.

Resposta: uma linha por jogo com o que leu, se é certo ou dúvida, e o que uma pessoa precisa conferir.
