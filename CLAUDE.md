# Bagaço em Números

App de estatísticas não oficiais da Turma do Bagaço (futebol amador), feito a partir dos dados públicos de https://turmadobagaco.com.br. Responder sempre em português.

Leia o LEIA-ME.md antes de começar: ele tem o formato dos dados, a conferência feita em 03/12/2026 e o plano.

## Estrutura

- `app/`: site estático, sem build. `index.html`, `app.js` (páginas principais), `features.js` (tabelas, campeões, clubes, goleiros, recordes, cartão), `style.css`, `data.js` (todos os dados em `window.BAGACO`), `manifest.json` + `sw.js` + ícones (instalável no celular).
- Para testar: `cd app && python3 -m http.server 8000` e abrir http://localhost:8000

## Identidade visual (igual ao site oficial)

Azul `#173c80`, azul escuro `#0f254c`, dourado `#efbf39`. Fontes Montserrat (títulos) e Roboto (texto). A Presidência liberou o uso do logo oficial.

## Próximos passos

Ver o LEIA-ME.md (seções "Estado em 04/12/2026" e "Ideias guardadas para depois"). O scraper e a atualização automática (GitHub Actions) já existem em `scraper/`.

## Regras dos dados

- Gol contra: o lado do evento é o time BENEFICIADO.
- Gols sem autor no site oficial são normais (44 jogos). Não inventar autor; o app mostra um aviso.
- Clubes com o mesmo nome em semestres diferentes têm IDs diferentes (ex.: liverpool-senior e liverpool-senior-2).
