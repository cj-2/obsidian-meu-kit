# Não verificado

- **Nada foi testado dentro do Obsidian** por quem desenvolveu. O plugin montado rodou com um Obsidian de mentira (CodeMirror real, DOM do jsdom). Roteiro: [quickstart](../../specs/002-revisoes-formato-v2/quickstart.md).
- Só conferível lá: aparência, posição do popover, hover no live preview, `getSectionInfo` no modo de leitura, painel lateral (foco, filtro, atualização), janela de confirmação, passagem da leitura para a edição, Ctrl+Z, ligar e desligar o módulo, celular.
- Confirmação e trecho repetido: nenhuma publicação atual tem o caso; só dados fictícios.
- Versão 0.3.0 ([roteiro](../../specs/003-contador-e-painel/quickstart.md)): o selo na aba (`tabHeaderEl` não é documentado), a criação da aba na carga, abas adiadas, ir ao trecho (seleção e rolagem), os eventos do vault para `.json` e o desempenho com o vault real.
- Versão 0.5.0 ([roteiro](../../specs/004-accordion-drafts-desfazer/quickstart.md)): desfazer e refazer com o histórico do Obsidian (teclas, menu, tabela no live preview, mesma nota em duas abas, arquivo alterado por fora), foco depois de aceitar pelo painel, e a aparência dos accordions e da etiqueta.
- Versão 0.6.0, carrossel ([roteiro](../../specs/005-carrossel/quickstart.md)): aparência nos dois temas, rolagem e arrasto, navegação do cursor em volta do bloco no live preview, como o Obsidian divide o bloco em seções na leitura, `getResourcePath` com as imagens reais e exportação para PDF.
- Versão 0.7.0, categoria: a aparência do sublinhado pontilhado, da etiqueta "melhoria", dos três filtros lado a lado e do texto mais longo na barra de status.
- Versão 0.6.1: hover e setas conferidos no Edge com o CSS do Obsidian e o tema Atom, não dentro do Obsidian (snippets, outros temas, janela destacada).
