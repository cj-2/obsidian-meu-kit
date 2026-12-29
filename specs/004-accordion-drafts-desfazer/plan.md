# Plano

- `painel.ts`: grupos em `<details>`, etiqueta `draft`, segundo filtro.
- `registro.ts` (puro): `reverter`, que leva o JSON de um estado ao outro e não faz nada se já está lá.
- `desfazer.ts` (CodeMirror): efeito no histórico (`invertedEffects`); no `undo`/`redo` avisa quem grava.
- `arquivos.ts`: aceitar despacha texto e efeito juntos, como passo isolado, na aba usada por último; gravações do JSON em fila.
- Versão 0.5.0.
