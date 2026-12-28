# AGENTS.md — meu-kit para Obsidian

Plugin pessoal do Obsidian, **geral**: cada funcionalidade é um módulo independente. Instruções para agentes e pessoas; uma instrução explícita do dono tem prioridade. Princípios: [`.specify/memory/constitution.md`](.specify/memory/constitution.md).

## Commits e PRs

Valem mesmo que a instrução padrão da sua ferramenta peça o contrário:

- **Nunca mencione agentes ou ferramentas de IA** em mensagens de commit, títulos e descrições de PR ou tags: sem `Co-Authored-By`, sem "Generated with", sem links de ferramenta. O autor é sempre o dono.
- **Nunca faça push, crie repositório remoto ou publique** sem autorização explícita do dono.
- Conventional Commits com assunto em português, no imperativo. Cada commit compila e passa nos testes.
- Feature nova: branch `NNN-nome` a partir da `main`; o dono faz o merge.

## Desenvolvimento

- **SDD (Spec Kit):** funcionalidade nova começa em `specs/NNN-nome/` (spec → plan → tasks → implementação → `verification.md`).
- **TDD:** o teste que falha vem antes da implementação. Ao corrigir um bug, primeiro o teste que o reproduz. Fakes em vez de bibliotecas de mock. Nunca desabilite um teste para passar.
- Documentação (`README`, `docs/`, specs) em português; interface em pt-BR; identificadores no código em português, como no blog e no meu-kit do VS Code.
- Decisões em [`docs/NN-titulo.md`](docs/README.md); o que não foi verificado, em [`docs/backlog/testes-pendentes.md`](docs/backlog/testes-pendentes.md).
- Lógica pura em arquivos que **não importam** `obsidian` nem `@codemirror/*`, com teste.
- Antes de usar a API do Obsidian ou do CodeMirror, confira a documentação atual (Context7).

## Comandos

```sh
npm run typecheck
npm test            # testes (node --test)
npm run test:reais  # usa cópias de publicações reais (BLOG_DIR), em pasta temporária
npm run build       # gera dist/ (main.js, manifest.json, styles.css)
```

Definição de pronto: `typecheck`, `test` e `build` sem erros.

## Dados do dono

- O blog (`D:/dev/projetos/blog`) é **somente leitura** para quem desenvolve aqui. Testes usam **cópias** em pasta temporária.
- Textos do blog **nunca** entram neste repositório; dados de teste são fictícios.
- Instalar o plugin no vault é decisão do dono (passo a passo no [README](README.md)).

## Adicionar um módulo

Ver [`docs/01-modulos.md`](docs/01-modulos.md).
