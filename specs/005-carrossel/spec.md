# 005 — Carrossel de imagens

Módulo `carrossel`, ligável nas configurações: mostra o shortcode `{{< carrossel >}}` do blog no Obsidian.

## Requisitos

- R1. No modo de leitura e no live preview, o bloco vira um carrossel: título, faixa rolável, setas, bolinhas, "Imagem i de n" e a legenda (o texto entre aspas). Com uma imagem, sem setas nem bolinhas.
- R2. Segue o tema claro/escuro do Obsidian.
- R3. No live preview, com o cursor no bloco (ou ao clicar no carrossel) o fonte volta, editável. O arquivo nunca é alterado pelo módulo.
- R4. No modo fonte, nada muda.
- R5. Imagem ausente ou quebrada: o slide diz qual. Bloco sem fechamento: aviso, fonte intacto. Vários carrosséis por nota. Blocos dentro de cercas de código são ignorados.
- R6. Convive com a revisão: nenhum texto que possa receber sugestão é escondido. Bloco com texto além das imagens continua visível, com o carrossel abaixo.
