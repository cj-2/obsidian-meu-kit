# Implementation Plan: formato 2

**Spec**: [spec.md](spec.md) · **Research**: [research.md](research.md)

Mesma stack e estrutura da [001](../001-revisao-no-texto/plan.md). Muda em `src/features/revisoes/`:

| Arquivo | Mudança |
|---|---|
| `sugestoes.ts` | formato 2; marca só `aberta`; rótulos, ações e itens do painel |
| `edicao.ts` | sempre planeja; marca a troca que precisa de confirmação |
| `registro.ts` | grava só `status`/`status_em` |
| `aplicar.ts` → `acoes.ts` | aceitar, descartar, reabrir |
| `popover.ts` | botões novos e conteúdo da confirmação |
| `painel.ts`, `vista.ts` | painel lateral (DOM puro + `ItemView`) e janela de confirmação |
| `arquivos.ts` | troca sempre por `editor.replaceRange` |

Constitution Check: texto só muda com clique (II); TDD (III); segue o contrato do blog (IV); sem rede (V).
