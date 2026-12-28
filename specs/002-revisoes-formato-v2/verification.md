# Verificação da spec 002

## Passou (2026-12-28, Windows 11, Node 24)

- `npm run typecheck`, `npm test` (53 testes) e `npm run build`.
- `npm run test:reais` com `BLOG_DIR` = blog na `main` (1f8fb79), em cópias temporárias:
  - como está hoje: 77 sugestões, 43 abertas marcadas, **43 aceitas**;
  - texto antigo do histórico com tudo reaberto: **77 de 77 aceitas**;
  - os trechos achados são os mesmos do `revisoes.py anteriores`; o diff do JSON tem só `status`/`status_em`; descartar e reabrir devolve o arquivo idêntico; `reavaliar` concorda com a contagem.

## Guia x blog

- O guia da `main` é igual ao do worktree; os arquivos estão no formato 2; o `revisoes.py` segue o contrato.
- `revisoes.py reavaliar` conta em `a_corrigir` todas as abertas (hoje 45); o guia manda contar só as achadas (43). As duas de diferença (0005 s2, 0006 s4) foram editadas e a próxima `/revisar` as fecha.
- `docs/16-revisoes.md` ainda diz que o plugin está por fazer.
- A regra de imagem do `revisoes.py` é mais simples que a do plugin (parênteses no título); sem efeito nas publicações atuais.

## Não verificado

Ver [testes-pendentes](../../docs/backlog/testes-pendentes.md).

## Decisões para o dono

1. **Atualizar o plugin no vault:** o instalado é o 0.1.0, que grava campos do formato antigo em arquivos do formato 2.
2. **Confirmações a mais** (meio de palavra, já aplicada): manter?
3. **Ocorrência que desloca** com três ou mais repetições: aceitar o risco, como no guia?
4. **Reabrir uma aceita** não desfaz o texto e a sugestão some do painel; mudar no guia?
5. **Versionar ou ignorar** `content/.obsidian/plugins/meu-kit/`.
6. **Merge** das branches `001` e `002` na `main` (a `002` contém a `001`).
