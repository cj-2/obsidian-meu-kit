# meu-kit para Obsidian

Plugin pessoal do Obsidian. Cada funcionalidade é um módulo independente, ligado ou desligado em **Configurações → Plugins da comunidade → meu-kit**.

## Instalar no vault

Requisitos: Node.js e Obsidian 1.7.2 ou mais novo.

```sh
npm install
npm run build     # gera dist/main.js, dist/manifest.json e dist/styles.css
```

1. Feche o Obsidian (ou só recarregue no passo 3).
2. Copie os três arquivos de `dist/` para `<vault>/.obsidian/plugins/meu-kit/`. No blog, o vault é a pasta `content/`:

   ```powershell
   New-Item -ItemType Directory -Force D:\dev\projetos\blog\content\.obsidian\plugins\meu-kit
   Copy-Item dist\* D:\dev\projetos\blog\content\.obsidian\plugins\meu-kit\
   ```
3. No Obsidian: **Configurações → Plugins da comunidade**, atualize a lista e ative **meu-kit**.

Para atualizar, repita o build e a cópia e desative/ative o plugin.

> No blog, `content/.obsidian/` é versionado: depois de instalar, o git de lá vai mostrar a pasta nova. Decida se quer commitar ou ignorar.

## Módulo `revisoes`: revisão no texto

Abra o `index.md` de uma publicação que tenha `revisoes.json` ao lado (gerado pela skill `/revisar` do blog).

- Os trechos com sugestão **aberta** ficam sublinhados, no modo fonte, no live preview e no modo de leitura.
- Passe o mouse (no celular, toque no modo de leitura): aparecem tipo, motivo, segunda leitura e as opções. Se a segunda leitura ajustou a sugestão, a original é uma segunda opção.
- Escolher muda **só a parte diferente** do texto, preservando negrito, links etc., e grava `situacao` e `avaliada_em` no `revisoes.json`, como o `revisoes.py reavaliar`. No editor, Ctrl+Z desfaz o texto (o JSON não é desfeito; o próximo `/revisar` o acerta).
- Sublinhado **cinza** = o plugin não corrige, e o hover diz por quê: trecho repetido sem garantia de qual é, trecho no meio de uma palavra, ou marcação dentro da parte a trocar.
- Não há botão de recusar: o formato do blog não tem esse estado.
- Comando **Recarregar revisões** se o JSON for alterado fora do Obsidian e as marcas não atualizarem.

Mais em [docs/02-revisao-no-texto.md](docs/02-revisao-no-texto.md).

## Desenvolver

| Comando | O que faz |
| --- | --- |
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Compila, empacota e roda os testes |
| `npm run test:reais` | Aplica as sugestões em **cópias** das publicações, numa pasta temporária (precisa de git e Python) |
| `npm run build` | Gera `dist/` |

```sh
BLOG_DIR=D:/dev/projetos/blog npm run test:reais
# REVISOES_DIR=<outro worktree do blog> para usar os revisoes.json de lá
```

Regras do repositório: [AGENTS.md](AGENTS.md). Novo módulo: [docs/01-modulos.md](docs/01-modulos.md).
