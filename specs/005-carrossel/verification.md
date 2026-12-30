# Verificação da spec 005

## Passou (2026-12-29, Windows 11)

- `npm run typecheck`, `npm test` (93 testes) e `npm run build`; `dist/manifest.json` na 0.6.0.
- Blocos, vista e live preview com CodeMirror real (R1, R3–R5); convivência com a revisão (R6).
- Fumaça do `dist/main.js` num Obsidian de mentira: leitura, live preview, imagem criada depois, documento intacto, desligar.
- Os blocos das publicações atuais do blog (só leitura): todos fechados, sem texto extra e com as imagens presentes.

## Não verificado

Nada dentro do Obsidian, nem a aparência (R2): ver o [roteiro](quickstart.md).

## 0.6.1 (correções após o teste do dono)

- **Hover branco no tema escuro.** Causa: o invólucro do tooltip é do CodeMirror, e o tema base dele pinta `.cm-tooltip` de `#f5f5f5` quando o editor não se declara escuro (o do Obsidian não se declara, e o `app.css` 1.16.2 não cobre o hover). O texto, com as cores do tema, sumia no fundo claro. Correção: o `styles.css` pinta o invólucro que contém o nosso popover, e o popover.
- **Setas fora do centro.** Eram os caracteres `‹ ›`, que dependem da fonte. Agora são SVG, como no blog.
- `typecheck`, `test` (96 testes) e `build` passaram. `test/estilos.test.ts` reproduz o fundo claro sem a correção.
- Renderizado no Edge, fora do Obsidian, com o `app.css` 1.16.2 e o tema Atom: hover em claro e escuro, desvio das setas 0 px, painel, popover da leitura e confirmação.
