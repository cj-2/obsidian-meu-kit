# Verificação da spec 001

## Passou (2026-12-28, Windows 11, Node 24)

- `npm run typecheck`, `npm test` (42 testes) e `npm run build`.
- `npm run test:reais` (`BLOG_DIR` = blog, `REVISOES_DIR` = worktree `cj-2/revisao-no-texto`), em cópias temporárias: 85 sugestões, 83 abertas na versão do texto escolhida do histórico, **83 aplicadas, 0 recusadas**; as situações batem com as do `revisoes.py reavaliar` executado sobre a mesma cópia. As 83 trocas foram lidas uma a uma e estão no lugar certo.

## Não verificado

Ver [testes-pendentes](../../docs/backlog/testes-pendentes.md): o plugin não foi aberto no Obsidian.

## Decisões para o dono

1. **Gravar no JSON.** O blog diz que a tela não grava; o plugin grava `situacao`/`avaliada_em`. Manter?
2. **Recusar.** Não há estado no formato. Criar um (exige mudar o blog) ou seguir sem?
3. **Trecho repetido** depois de editar o texto fica só para correção à mão. Afrouxar?
4. **Versionar ou ignorar** `content/.obsidian/plugins/meu-kit/` no blog.
5. **Merge** da branch `001-revisao-no-texto` na `main`.
