# 05 — Desfazer o aceite

**Data:** 2026-12-29
**Status:** aceita (spec `004-accordion-drafts-desfazer`)

## Contexto

Ctrl+Z voltava o texto, mas o `revisoes.json` continuava `aceita`.

## Decisão

O aceite é despachado no CodeMirror como um passo isolado, com um efeito que o histórico inverte (`invertedEffects`). Quando um `undo` ou `redo` passa por ele, o JSON volta ao estado anterior ou é reaplicado.

O JSON só muda se o desfazer trocar exatamente o que o aceite trocou, e se a sugestão ainda estiver num dos dois estados. Se algo mais a mudou (por exemplo, a `/revisar` marcou `resolvida`), o plugin avisa e não grava.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Interceptar Ctrl+Z | Não sabe o que está sendo desfeito; perde o menu e outros atalhos |
| Comparar o texto a cada mudança | Confunde desfazer com digitar o trecho de volta |

## Consequências

- Vale enquanto o editor tiver o histórico: fechar a aba ou abrir outra nota nela encerra.
- Depende de `editor.cm` e de `@codemirror/commands` do Obsidian. Sem `editor.cm`, a troca é feita sem ligação com o JSON.
- Com a mesma nota em duas abas, só a aba onde o aceite entrou conhece o efeito.

## Como verificar

`npm test`; no Obsidian, o [roteiro](../specs/004-accordion-drafts-desfazer/quickstart.md).
