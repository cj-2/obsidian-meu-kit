# Feature Specification: Revisões no formato novo (versão 2)

**Feature Branch**: `002-revisoes-formato-v2` (a partir de `001`, ainda sem merge) · **Created**: 2026-12-28

**Input**: "atualizei o projeto do blog a workbranch principal, e no arquivo docs/17-plugin-revisoes.md tem o novo formato das sugestões, quero que atualiza o plugin de acordo a esse arquivo."

**Contrato**: `docs/17-plugin-revisoes.md` do blog. Ele manda no formato e no comportamento e substitui o que a [spec 001](../001-revisao-no-texto/spec.md) dizia sobre gravação, situação e recusa. Não é copiado para cá.

## User Scenarios & Testing

### US1 - Decidir cada sugestão (P1)

1. Sugestão `aberta` com trecho no texto: marcada; o hover mostra motivo, 2ª leitura e os botões **Aceitar** e **Descartar**.
2. **Aceitar** troca o trecho no editor (Ctrl+Z desfaz) e só então grava `status: aceita` e `status_em`.
3. **Descartar** grava `descartada` sem mexer no texto.
4. Trecho sumido: a sugestão não aparece em lugar nenhum e nada é gravado.
5. A troca destruiria marcação (ou há outra dúvida): mostrar antes e depois e pedir confirmação.

### US2 - Painel (P1)

Painel lateral com as sugestões da nota agrupadas por `status`, filtro por `tipo`, contagem "a corrigir" da nota e do vault, e **Reabrir** para `aceita`, `descartada` e `descartada_pela_revisao`.

## Requirements

- **FR-001**: `versao` diferente de 2, JSON inválido ou sem `sugestoes`: não gravar, avisar.
- **FR-002**: gravar só `status` e `status_em`, relendo o arquivo na hora, preservando o resto e o formato.
- **FR-003**: nunca gravar `resolvida` nem `descartada_pela_revisao`; `status` desconhecido aparece sem ações.
- **FR-004**: procurar o trecho com as regras da seção 4 do guia, iguais às da skill.
- **FR-005**: trecho repetido sem `ocorrencia`: marcar o primeiro e não gravar nada.
- **FR-006**: o texto só muda no clique em Aceitar.

## Success Criteria

- **SC-001**: nas cópias das publicações, o plugin acha os mesmos trechos que o `revisoes.py`.
- **SC-002**: depois de aceitar, o diff do JSON tem só `status` e `status_em`.
