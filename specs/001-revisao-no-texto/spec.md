# Feature Specification: Revisão no texto dentro do Obsidian

**Feature Branch**: `001-revisao-no-texto` · **Created**: 2026-12-28 · **Status**: Implementada (falta conferir dentro do Obsidian)

**Input**: "Hoje dentro do projeto blog em cada publicação tem jsons de revisão, quero que leia esses jsons e marque os textos e ao passar o mouse por cima ter as opções de correção."

## User Scenarios & Testing

### US1 - Ver os trechos marcados (P1)

Ao abrir o `index.md` de uma publicação que tem `revisoes.json`, os trechos das sugestões abertas aparecem marcados no editor (fonte e live preview).

1. **Given** uma sugestão cujo trecho está no texto, **Then** o trecho é marcado, mesmo com negrito ou quebra de linha no meio.
2. **Given** um trecho que sumiu (aceita ou modificada), **Then** nada é marcado.
3. **Given** uma nota sem `revisoes.json`, **Then** nada muda.

### US2 - Corrigir pelo hover (P1)

1. **Given** uma marca, **When** passo o mouse, **Then** vejo tipo, motivo, segunda leitura e as opções.
2. **When** escolho uma opção, **Then** só a parte diferente do texto muda, a marcação Markdown é preservada e o `revisoes.json` registra a situação como o `revisoes.py reavaliar` registraria.
3. **Given** ambiguidade (trecho repetido sem garantia, marcação dentro da parte a trocar, texto ou JSON diferentes do que foi mostrado), **Then** nada é alterado e o motivo aparece.
4. **Given** uma sugestão com `conferencia.original`, **Then** ela é uma segunda opção de correção.

### US3 - Modo de leitura (P2)

As mesmas marcas e o mesmo hover no modo de leitura, quando der para saber com segurança qual ocorrência é.

## Requirements

- **FR-001**: a situação (aberta, aceita, modificada) MUST vir do texto, como no blog.
- **FR-002**: o plugin MUST NOT inventar estado; recusar não existe no formato, então não há botão de recusa.
- **FR-003**: ao registrar, MUST mudar só `situacao`, `avaliada_em` e remover `conclusao` quando não for `modificada`, na sugestão corrigida.
- **FR-004**: JSON inválido MUST NOT ser sobrescrito.
- **FR-005**: a funcionalidade MUST poder ser desligada nas configurações.

## Success Criteria

- **SC-001**: aplicar sugestões em cópias de publicações reais produz a situação que o `revisoes.py` do blog calcula para o mesmo texto.
- **SC-002**: nenhum caso ambíguo altera o texto.

## Fora de escopo

Criar sugestões (skill `/revisar`), avaliar `modificadas` (`conclusao`), painel com todas as publicações, recusar sugestões.
