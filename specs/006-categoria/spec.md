# 006 — Categoria: erro ou melhoria

Novo campo `categoria` do `revisoes.json` (contrato em `docs/17-plugin-revisoes.md` do blog). Independe de `tipo`: o tipo diz o assunto, a categoria diz se é obrigatório.

## Requisitos

- R1. `categoria: "melhoria"` é melhoria; ausente, `"erro"` ou qualquer outro valor é erro.
- R2. O plugin só lê `categoria`; ao gravar, preserva o campo e muda apenas `status` e `status_em`.
- R3. Os contadores (vault, artigo, título de cada publicação) contam só erros abertos; as melhorias abertas aparecem à parte (`7 erros · 2 melhorias`). A barra de status e o topo do painel dizem que são as abertas (`Abertos aqui: … | no vault: …`), sem a forma `artigo/vault`, que parecia uma fração. O selo da aba, por falta de espaço, mostra só erros; as melhorias ficam no texto alternativo dele.
- R4. No painel, as abertas se dividem em "Erros" (aberto) e "Melhorias" (depois, recolhido).
- R5. Publicação só com melhorias abertas continua no painel.
- R6. Filtro por categoria (Todas, Erros, Melhorias), combinado com os de tipo e de publicação.
- R7. Melhoria no texto: sublinhado pontilhado e cor neutra; o destaque dos erros não muda. No hover e no painel, a etiqueta "melhoria".
- R8. Aceitar, Descartar, Reabrir e desfazer valem igual para as duas.
