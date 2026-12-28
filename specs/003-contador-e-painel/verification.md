# Verificação da spec 003

## Passou (2026-12-28, Windows 11)

- `npm run typecheck`, `npm test` (60 testes) e `npm run build`; `dist/manifest.json` na 0.3.0.
- Fumaça do `dist/main.js` num Obsidian de mentira (R1–R6): a aba nasce na barra com `1/2`; o contador muda ao descartar, aceitar, reabrir, por evento do vault e pela conferência periódica; clicar num erro de outro artigo abre a nota em edição com o trecho selecionado; aceitar um erro de artigo fechado abre e troca só nele.
- Testes do painel (R4, R5, R7, R8) e do contador (R2).
- `npm run test:reais` com o blog atual, em cópias: 77 sugestões, 43 abertas marcadas, 43 aceitas; texto antigo, 77 de 77.

## 0.4.0 (R9)

`typecheck`, `test` (61 testes) e `build` passaram; a fumaça cobre o item da barra de status, inclusive sem a aba lateral, o clique e a remoção ao desligar.

## Não verificado

Nada dentro do Obsidian: ver o [roteiro](quickstart.md) e os [testes pendentes](../../docs/backlog/testes-pendentes.md).
