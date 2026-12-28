# 03 — Revisão no texto, formato 2

**Data:** 2026-12-28
**Status:** aceita (spec `002-revisoes-formato-v2`); substitui `02-revisao-no-texto.md`

## Contexto

O blog trocou o `revisoes.json` para a versão 2: a situação passou a ser **gravada** (`status`), o plugin é quem decide `aceita`/`descartada`, e a tela do site foi removida. O contrato é o `docs/17-plugin-revisoes.md` de lá.

## Decisão

Seguir o guia: gravar só `status`/`status_em`, relendo o arquivo; Aceitar pelo editor e só depois gravar; esconder aberta com trecho sumido; painel com Reabrir.

Onde o plugin vai além do guia, sempre para o lado de não estragar o texto:

- Troca só a **parte diferente** do trecho: o resultado é o da sugestão, e a marcação em volta fica intacta.
- Pede confirmação também quando o trecho está **no meio de uma palavra**, quando a sugestão **já parece aplicada** e quando há quebra de linha na parte trocada.
- Na troca confirmada, o intervalo é alargado para não deixar link ou negrito pela metade (a marcação dentro dele se perde, como o "depois" mostra).
- Trecho repetido sem `ocorrencia`: bloqueia também o Descartar ("não grave nada").
- Nenhum uso de `revisado_hash`.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Trocar o intervalo inteiro sempre | Apaga marcação sem necessidade |
| Recusar os casos duvidosos | O guia manda pedir confirmação |
| Aceitar direto no arquivo no modo de leitura | O guia exige o editor, pelo desfazer |

## Consequências

- Com três ou mais repetições, `ocorrencia` pode apontar outra depois de o texto ser editado; o guia manda usá-la e o plugin usa.
- O "a corrigir" do plugin (só trechos achados) pode ser menor que o `a_corrigir` do `revisoes.py` (todas as abertas).

## Como verificar

`npm test` e `npm run test:reais`.
