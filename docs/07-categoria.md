# 07 — Erro ou melhoria

**Data:** 2026-12-30
**Status:** aceita (spec `006-categoria`)

## Contexto

O `revisoes.json` ganhou o campo `categoria` (`erro` ou `melhoria`). Só o erro é obrigatório.

## Decisão

- Só `"melhoria"` é melhoria; o resto é erro. Na dúvida, a sugestão continua contando.
- Contadores por extenso mostram os dois números (`7 erros · 2 melhorias`); o selo da aba mostra só erros.
- No painel, "Melhorias" começa recolhido, inclusive com o filtro em "Melhorias".
- Aceitas, descartadas e resolvidas continuam agrupadas por situação, com a etiqueta "melhoria".

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Melhorias também no selo da aba | Não cabe, e o selo é o número do que falta corrigir |
| Abrir "Melhorias" ao filtrar por elas | O pedido foi recolhido por padrão |

## Consequências

- Com só melhorias, o selo da aba some; a barra de status e o painel continuam mostrando.

## Como verificar

`npm test` (`test/categoria.test.ts`).
