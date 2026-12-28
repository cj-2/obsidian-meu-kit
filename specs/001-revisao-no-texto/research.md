# Research

Fontes (somente leitura, em 2026-12-28): blog, branch `cj-2/revisao-no-texto` (com alterações não commitadas só de visual): `docs/16-revisoes.md`, `.claude/skills/revisar/{SKILL.md,revisoes.py}`, `themes/lume/assets/js/{revisao.js,logica.js}`.

- **R1 — situação**: não é gravada pela tela; vem do texto. `reavaliar` grava `situacao`/`avaliada_em`, usados na contagem da lista de posts. Decisão: ao corrigir, gravar esses campos com a mesma regra.
- **R2 — recusa**: não existe estado (o antigo `status` é ignorado). Decisão: sem botão de recusar.
- **R3 — onde procurar**: a tela procura no texto renderizado; o script, no Markdown sem marcação. O editor mostra Markdown. Decisão: projetar o Markdown em texto plano guardando a posição de cada caractere.
- **R4 — repetidos**: `ocorrencia` só vale para o texto revisado. O `rodadas[].hash` (sha256 do `index.md`, 12 hex) diz se é o mesmo. Decisão: trecho com `ocorrencia` só é corrigido se o hash bater; sem `ocorrencia`, só se aparecer uma vez.
- **R5 — Obsidian** (Context7, `/obsidianmd/obsidian-developer-docs` e `/obsidianmd/obsidian-api`): `registerEditorExtension` (array mutável + `workspace.updateOptions()`), `ViewPlugin` com decorações, `registerMarkdownPostProcessor` com `ctx.getSectionInfo` (pode ser `null`), `vault.process` (atômico). Tipos conferidos pelo `typecheck` contra o pacote `obsidian` instalado.
- **R6 — vault**: a raiz é `content/`; o vault usa modo fonte por padrão (`livePreview: false`), então a extensão de editor precisa valer nos dois modos.
