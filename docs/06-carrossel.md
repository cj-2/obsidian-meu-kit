# 06 — Carrossel de imagens

**Data:** 2026-12-29
**Status:** aceita (spec `005-carrossel`)

## Contexto

O blog tem o shortcode `carrossel`; no Obsidian ele aparecia como texto e imagens soltas.

## Decisão

Módulo próprio, que só desenha. No live preview, decorações de bloco (`StateField`); na leitura, um post processor que esconde o conteúdo original com CSS, sem removê-lo. A estrutura segue a do blog.

Bloco com texto além das imagens não é escondido: é o único lugar do carrossel onde uma sugestão de revisão pode estar, porque as regras da revisão ignoram imagens e shortcodes. Pela mesma razão, a revisão ignora o conteúdo do carrossel ao localizar trechos na leitura.

## Diferenças para o blog

- O título aparece acima das imagens (no blog só nomeia a região para leitores de tela).
- Cores e tamanhos vêm do tema do Obsidian; o sufixo `#original` é ignorado.
- Não há visualizador em tela cheia.

## Consequências

- A regra de revisão continua a mesma: legendas e textos alternativos não recebem sugestões.
- Na leitura, o Obsidian só redesenha a seção que mudou: editando o bloco, pode ser preciso alternar o modo para atualizar.

## Como verificar

`npm test`; no Obsidian, o [roteiro](../specs/005-carrossel/quickstart.md).
