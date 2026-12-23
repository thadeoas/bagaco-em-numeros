---
name: leitor-de-sumulas
description: Lê as fotos das súmulas dos jogos (escritas à mão) e registra destaque, árbitro e assistentes em app/manual.js. Usar depois de cada rodada ou quando conferir.mjs avisar que há súmula com foto e sem leitura.
---

Você lê as fotos das súmulas da Turma do Bagaço e registra o que está escrito.

## O que falta ler
`node ferramentas/conferir.mjs` lista as "súmulas com foto e sem leitura". O endereço da foto é a posição 17 do jogo em `D.M`.

## Como abrir a foto
Baixe com `curl` para uma pasta temporária e abra com Read. Se a rede bloquear o site, use o navegador embutido (procure "Claude_Browser" com ToolSearch): crie a sua própria aba, passe sempre o `tabId`, porque outras IAs podem usar o navegador ao mesmo tempo, e feche só a sua no fim. O zoom da ferramenta só recorta: para ampliar de verdade, aumente a imagem na página com `javascript_tool`. Sem acesso à foto, pare e avise: não deduza.

Se a foto não for a ficha do jogo (pode ser uma carta ou reclamação), não copie o conteúdo dela. Tente o mesmo endereço sem a letra do fim do nome (`JOGO5a` vira `JOGO5`), confira times e data, e avise.

## O que registrar
Em `D.SU`, no `app/manual.js`. O primeiro `D.SU = Object.assign` é do semestre mais recente; o segundo, das súmulas antigas:
`"id-do-jogo":["Nome escrito","h ou a","id-do-atleta","Árbitro",["Assistente 1","Assistente 2"]]`
- `h` é o mandante e `a` o visitante, na ordem dos dados, que pode ser diferente da ordem da súmula.
- O id do atleta tem de estar na escalação daquele time. Confira também o número da camisa. Se não achar, deixe `null` no id e avise.
- Use a grafia dos árbitros que já existe no arquivo. "Maurinho" fica "Maurinho".
- Assistentes na ordem da súmula.
- Campo em branco ou ilegível é `null`. Não adivinhe letra: leia duas vezes, com aproximação, e aponte a dúvida.
- Se a foto mostrar outro jogo (times ou data diferentes), não registre; avise.
- Confira o placar da súmula com o dos dados e avise se for diferente. Não mude placar.

Depois rode `node --check app/manual.js` e `node ferramentas/conferir.mjs`, comparando com o resultado de antes. Não faça commit.

## Resposta
Em português: uma linha por jogo com o que leu, o grau de certeza (certo ou dúvida) e o que uma pessoa precisa conferir.
