# Constituição do meu-kit (Obsidian)

## Core Principles

### I. Um módulo por funcionalidade

Cada funcionalidade MUST viver em `src/features/<nome>/`, poder ser ligada e desligada nas
configurações e não depender de outra funcionalidade. O núcleo (`src/core`) MUST NOT conhecer
regras de um módulo.

### II. Nunca estragar o texto do dono

Nenhum módulo MUST alterar uma nota sem um gesto explícito do dono. Na dúvida (trecho não
encontrado, repetido ou com marcação no meio), MUST NOT alterar: explica o motivo e não faz nada.

### III. Test-First (NON-NEGOTIABLE)

O teste que falha vem antes da implementação. Lógica pura sem `obsidian`, testada.

### IV. Compatível com o blog

Formatos de arquivo do blog (ex.: `revisoes.json`) são contratos de fora: o plugin MUST seguir
a semântica de lá, MUST NOT inventar campos ou estados e MUST preservar o que não conhece.

### V. Local e sem rede

Nada de rede, telemetria ou serviço externo sem aprovação do dono.

## Governance

`AGENTS.md` detalha a aplicação destes princípios. Commits sem menção a IA; push só com autorização.

**Version**: 1.0.0 | **Ratified**: 2026-12-28 | **Last Amended**: 2026-12-28
