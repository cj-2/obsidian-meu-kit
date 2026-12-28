# 04 — Contador de erros e painel de todos os artigos

**Data:** 2026-12-28
**Status:** aceita (spec `003-contador-e-painel`)

## Contexto

O dono quer ver na barra lateral direita quantos erros há, e um painel para vê-los nos artigos. Já existia o painel da nota aberta.

## Decisão

- O painel existente passa a cobrir todos os artigos; não há um segundo painel.
- O contador fica na **aba** do painel: é o que continua visível quando outra aba da barra está em uso. Mostra `artigo/vault`.
- O número também vai para a **barra de status** (`addStatusBarItem`, API oficial), pedido pelo dono depois; clicar abre o painel.
- A aba é criada na carga (`ensureSideLeaf`, sem focar nem abrir a barra).
- Além dos eventos do vault, a data e o tamanho dos `revisoes.json` são conferidos a cada 3 s.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Só a barra de status | O pedido era a barra lateral, e ela não existe no celular |
| Contador só no topo do painel | Some quando o painel não é a aba visível |
| Só eventos do vault | A documentação não garante evento para `.json` alterado por fora |

## Consequências

- `tabHeaderEl` **não é API documentada**. Se mudar, o selo deixa de aparecer; o total continua no topo do painel.
- Se você fechar a aba, ela volta na próxima carga (ou pelo comando).
- Com a barra lateral direita recolhida, o contador não aparece.
- Cada atualização relê todos os artigos com revisão: folgado para um blog, a rever se forem centenas.

## Como verificar

`npm test`; no Obsidian, o [roteiro](../specs/003-contador-e-painel/quickstart.md).
