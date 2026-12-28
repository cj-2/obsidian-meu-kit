# Research (2026-12-28, blog na `main`, commit 1f8fb79)

- `docs/17-plugin-revisoes.md` é igual ao do worktree `cj-2/revisao-no-texto`. Os `revisoes.json` já estão em `versao: 2`, com CRLF no disco (autocrlf): preservar o fim de linha.
- `revisoes.py` segue o mesmo contrato. A tela de revisão do blog foi removida.
- A projeção do texto segue só as regras da seção 4: o que a 001 tirava a mais (comentários HTML, tags, escapes, wikilinks) sai, para contar repetições como a skill.
- Aceitar exige o editor; no modo de leitura o plugin passa a nota para o modo de edição antes de trocar.
- O Obsidian não lista `.json`: a contagem do vault parte dos `index.md` e confere o `revisoes.json` ao lado.
- `registerView` não pode ser repetido: o painel é registrado uma vez por plugin e fechado quando o módulo desliga.
