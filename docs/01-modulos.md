# 01 — Um módulo por funcionalidade

**Data:** 2026-12-28
**Status:** aceita

## Contexto

O plugin é geral; a revisão no texto é só a primeira função.

## Decisão

`src/features/<nome>/index.ts` exporta um `Modulo` (`src/core/feature.ts`): `id`, `nome`, `descricao` e `ativar(plugin)`, que devolve a função que desfaz. O `Gerenciador` liga e desliga conforme as configurações; a falha de um não derruba os outros.

Para adicionar: crie a pasta, ponha o módulo em `src/features/index.ts`, escreva os testes antes e deixe a lógica pura em arquivos sem `obsidian`. A aba de configurações se monta sozinha.

## Por quê

Mesmo padrão do meu-kit do VS Code.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Um plugin por função | Mais instalação e build para um uso pessoal |

## Consequências

- O Obsidian não desfaz comandos e eventos um a um: o módulo desligado deve neutralizá-los.

## Como verificar

`test/gerenciador.test.ts`.
