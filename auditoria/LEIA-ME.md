# Auditoria dos números

Recalcula tudo em Python a partir dos dados brutos (data.js + manual.js), sem usar o código do app,
e compara com o que o app mostra e com o site oficial.

1. `node dump_raw.js ../app` → raw.json (dados brutos com as correções do manual.js)
2. Servir o app (`cd ../app && python3 -m http.server 8765`) e rodar `python3 dump_app.py` → app.json (números calculados pelo app, lidos no navegador)
3. Atualizar `oficial_artilharia.txt` e `oficial_3turno.txt` com o site (artilharia-2026 e tabela da página inicial)
4. `python3 auditar.py` → relatório na tela e em achados.json

Resultado em 07/12/2026: 0 diferenças entre app e recálculo (468 jogadores, carreira e cada semestre × categoria);
3º turno igual ao oficial depois de incluir o bônus de turno (vale para todos os semestres: com bônus, 9 de 10 semifinais batem com a tabela, sem bônus só 6); artilharia difere só pelos gols de bolsa (o site não conta na artilharia).
