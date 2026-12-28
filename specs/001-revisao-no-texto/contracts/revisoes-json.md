# Contrato: `posts/<pasta>/revisoes.json` (dono: o blog)

> Substituído: o formato é o 2, descrito em `docs/17-plugin-revisoes.md` do blog (ver a spec 002).

```json
{
  "versao": 1,
  "sugestoes": [{
    "id": "s1", "trecho": "...", "sugestao": "...", "tipo": "crase", "motivo": "...",
    "ocorrencia": 2,
    "criada_em": "2026-12-26T10:00:00-03:00",
    "situacao": "aberta", "avaliada_em": "2026-12-26T10:00:00-03:00",
    "conferencia": { "veredito": "confirmada|ajustada|duvidosa|nova", "comentario": "...", "original": "..." },
    "conclusao": { "resultado": "resolvida|pendente", "comentario": "...", "hash": "12 hex" }
  }],
  "rodadas": [{ "em": "...", "hash": "12 hex do index.md", "resumo": "...", "segunda_leitura": true, "ids": ["s1"] }]
}
```

Só `id`, `trecho`, `sugestao` são obrigatórios. `situacao`: `aberta` (trecho no texto), `aceita` (trecho sumiu e a sugestão apareceu), `modificada` (nenhum dos dois). `status`/`atualizada_em` antigos são ignorados e preservados.

Gravação pelo plugin: JSON com 2 espaços, UTF-8, quebra de linha final, fim de linha original, ordem das chaves mantida.
