# Gameparty

Plataforma para criar jogos 2D, com o Claude ou programando, e jogar os dos outros.

- `index.html`, `estilo.css`, `app.js`: catálogo, página do jogo, estúdio e publicação
- `motor.js`: motor que roda junto com cada jogo em um iframe isolado, e a lista de comandos
- `jogos.js`, `capas/`: modelo inicial e os jogos da casa
- `codemirror/`: editor de código (CodeMirror 5.65.16, licença MIT)

Publicado no claude.ai, usa as capacidades `db`, `user` e `sample` da página: catálogo
compartilhado, recordes e pedidos ao Claude na conta de quem está usando. Aberto em outro lugar
(por exemplo, GitHub Pages), funciona sem elas: os jogos ficam no navegador e passam de uma
pessoa para outra com "Copiar código do jogo".
