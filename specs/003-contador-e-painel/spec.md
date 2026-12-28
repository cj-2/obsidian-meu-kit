# 003 — Contador de erros e painel de todos os artigos

Pedido do dono: um contador de erros na barra lateral direita e um painel para ver os erros nos artigos.

**Erro** = sugestão `aberta` do formato 2 cujo trecho está no texto (as demais continuam escondidas, como na 002).

## Requisitos

- R1. Um contador fica visível na barra lateral direita sem precisar abrir o painel.
- R2. O contador mostra o total do vault e, quando a nota aberta é um artigo com revisão, também o dela (`artigo/vault`).
- R3. Contador e painel se atualizam ao aceitar, descartar e reabrir, quando um `revisoes.json` muda (inclusive por fora do Obsidian) e quando o texto muda.
- R4. O painel da 0.2.0 é ampliado: cobre todos os artigos do vault, agrupado por artigo, com a contagem de cada um.
- R5. O artigo aberto vem primeiro, expandido, com todos os status (como na 0.2.0). Os outros mostram só os erros, e só aparecem se tiverem algum.
- R6. Clicar num erro abre o artigo no modo de edição, com o trecho selecionado e centralizado.
- R7. Um `revisoes.json` inválido aparece no painel com o motivo e não derruba os outros.
- R8. O filtro por tipo vale para todos os artigos.
- R9. (pedido depois da 0.3.0) O contador aparece também na barra de status, e clicar nele abre o painel.
