# Verificação da spec 004

## Passou (2026-12-29, Windows 11)

- `npm run typecheck`, `npm test` (72 testes) e `npm run build`; `dist/manifest.json` na 0.5.0.
- Painel (R1–R5): accordions, padrão fechado, escolha lembrada, etiqueta `draft`, filtro.
- Desfazer (R6, R7), com o CodeMirror e o `@codemirror/commands` reais: desfazer e refazer, digitação antes e depois do aceite, texto substituído por fora.
- Fumaça do `dist/main.js` num Obsidian de mentira (R6, R8): aceitar pelo painel, desfazer, refazer, ida e volta rápida; o JSON volta byte a byte.
- `npm run test:reais` com o blog atual, em cópias.

## Não verificado

Nada dentro do Obsidian: ver o [roteiro](quickstart.md). O hover e a leitura usam o mesmo caminho do painel, mas o desfazer só foi exercitado pelo painel.

## Interpretação

"Resolvidas fechadas" foi lido como tudo que já não está "A corrigir" (aceitas, descartadas, resolvidas).
