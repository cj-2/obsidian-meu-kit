# 004 — Accordions, drafts e desfazer o aceite

Pedido do dono sobre o painel de Revisões.

## Requisitos

- R1. As listagens de sugestões (grupos por situação) são accordions, dentro do accordion de cada publicação.
- R2. Só "A corrigir" começa aberto; as já resolvidas (aceitas, descartadas, resolvidas) começam fechadas.
- R3. O que o dono abrir ou fechar continua assim depois de cada redesenho.
- R4. Publicação com `draft: true` no front matter (Hugo) tem uma etiqueta `draft` ao lado do nome.
- R5. Filtro do painel: publicações e drafts, só publicações, só drafts. Combina com o filtro por tipo.
- R6. Ctrl+Z depois de aceitar volta o texto **e** o `revisoes.json` (`status`/`status_em` anteriores); refazer reaplica os dois.
- R7. Desfazer qualquer outra edição não mexe no JSON.
- R8. Vale para o aceite pelo hover, pela leitura e pelo painel, enquanto o editor tiver o histórico.
