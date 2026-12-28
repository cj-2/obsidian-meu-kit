# 02 — Revisão no texto

**Data:** 2026-12-28
**Status:** substituída por `03-revisao-formato-2.md`

## Contexto

O blog guarda sugestões em `revisoes.json` (formato em [contracts](../specs/001-revisao-no-texto/contracts/revisoes-json.md)). A tela dele só mostra; a situação vem do texto, e só o `revisoes.py` grava.

## Decisão

- Situação calculada pelo texto, com a regra do `situacao_de`.
- Ao corrigir pelo plugin, gravar `situacao`/`avaliada_em` (e tirar `conclusao`) só na sugestão corrigida. **Diverge** do blog num ponto: lá a tela não grava; aqui o dono pediu o registro.
- Sem recusa: o formato não tem o estado.
- Não corrigir quando: repetido sem `ocorrencia`; com `ocorrencia` e o hash do texto diferente do da rodada; trecho no meio de palavra; parte a trocar atravessando marcação ou quebra de linha; resultado que não seria lido como a opção; JSON ou texto diferentes do que foi mostrado.

## Por quê

Errar para o lado de não mexer: corrigir à mão custa pouco, corrigir o lugar errado passa despercebido.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Procurar no Markdown cru | Não acha trecho com negrito ou link |
| Trocar o trecho inteiro pela sugestão | Apaga a marcação Markdown |
| Usar a primeira ocorrência, como a tela do blog | Pode corrigir o lugar errado |

## Consequências

- A projeção Markdown → texto é aproximada (como a do `revisoes.py`).
- Depois de qualquer edição, sugestões de trecho repetido passam a ser corrigidas à mão até um novo `/revisar`.
- Se o trecho continua dentro da própria sugestão (ex.: acrescentar um ponto), a situação gravada é `aberta`, como o blog calcula, mas o plugin não marca nem aplica de novo.

## Como verificar

`npm test` e `npm run test:reais`.
