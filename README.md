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

Abra o `index.md` de uma publicação que tenha `revisoes.json` ao lado (formato 2, gerado pela skill `/revisar`; contrato em `docs/17-plugin-revisoes.md` do blog).

- Os trechos das sugestões **abertas** ficam sublinhados (fonte, live preview e leitura). Se o trecho sumiu do texto, a sugestão não aparece: a próxima `/revisar` a fecha.
- Cada sugestão é um **erro** (a corrigir) ou uma **melhoria** (opcional), pelo campo `categoria`; sem ele, é erro. A melhoria ganha um sublinhado **pontilhado e cinza** e a etiqueta "melhoria"; os botões são os mesmos.
- Passe o mouse (no celular, toque no modo de leitura): o cabeçalho **meu-kit · Revisões** (para não confundir com outros corretores), tipo, motivo, nota da 2ª leitura e os botões.
  - **Aceitar** troca o trecho no editor e grava `aceita` com a data. **Ctrl+Z** desfaz os dois; refazer (Ctrl+Y ou Ctrl+Shift+Z) reaplica os dois. No modo de leitura, a nota passa para o modo de edição.
  - **Descartar** grava `descartada`, sem mexer no texto.
- Se a troca cortaria marcação ou quebra de linha, se o trecho está no meio de uma palavra ou se a sugestão já parece aplicada, uma janela mostra o **antes e o depois** e pede confirmação.
- Sublinhado **cinza** (trecho repetido sem `ocorrencia`): nada é gravado.
- **Contador** na aba do painel, na barra lateral direita: `artigo aberto/vault` (ex.: `11/43`), ou só o total fora de um artigo; some quando não há erros. "Erro" é sugestão aberta, de categoria erro, cujo trecho está no texto. As melhorias não entram no selo (aparecem na dica ao passar o mouse sobre a aba). A aba é criada quando o Obsidian abre, sem tomar o foco.
  - O mesmo número aparece na **barra de status**, embaixo à direita (`Abertos aqui: 9 erros · 1 melhoria | no vault: 75 · 12`; no vault, erros e depois melhorias); clicar nele abre o painel. No celular o Obsidian não tem essa barra.
- **Painel** (clique na aba ou use o comando **Abrir painel de revisões**): um grupo por artigo, com a contagem (`7 erros · 2 melhorias`). As abertas se dividem em **Erros** e **Melhorias**. O artigo aberto vem primeiro, com todas as situações e **Reabrir**; os outros mostram só as abertas, mesmo que sejam só melhorias. Há filtro por tipo, por **categoria** e por **publicações ou drafts**, combináveis.
  - Publicações e situações são accordions: começam abertos o artigo aberto e "Erros"; melhorias, aceitas, descartadas e resolvidas começam fechadas. O que você abrir ou fechar fica assim até reiniciar o Obsidian.
  - Publicação com `draft: true` no front matter ganha a etiqueta **draft**.
  - **Clicar num erro** (no trecho riscado → sugestão) abre o artigo no modo de edição com o trecho selecionado.
  - Aceitar um erro de outro artigo também abre o artigo, para a troca entrar no desfazer.
  - Reabrir uma aceita não desfaz o texto, e sem o trecho ela não aparece.
- O desfazer só alcança o JSON enquanto a aba de edição guarda o histórico. Depois de fechar a aba ou abrir outra nota nela, ou em modo de leitura, não há o que desfazer: use **Reabrir** (que não mexe no texto). Ctrl+Z de qualquer outra edição não toca no JSON; **Descartar** e **Reabrir** não entram no desfazer.
- Arquivo inválido ou com `versao` diferente de 2: o plugin avisa e não grava.
- Comando **Recarregar revisões** se o arquivo mudar fora do Obsidian e as marcas não atualizarem.

Mais em [docs/03-revisao-formato-2.md](docs/03-revisao-formato-2.md) e [docs/04-contador-e-painel.md](docs/04-contador-e-painel.md), [docs/05-desfazer-o-aceite.md](docs/05-desfazer-o-aceite.md).

## Módulo `carrossel`: carrossel de imagens

Mostra o shortcode do blog como um carrossel: título, setas, bolinhas, arrastar para o lado e a legenda (o texto entre aspas de cada imagem).

```markdown
{{< carrossel titulo="Fotos da viagem" >}}
![Praia](./img/praia.jpg "Ao amanhecer")
![Rua](./img/rua.jpg)
{{< /carrossel >}}
```

- Funciona no **live preview** e no **modo de leitura**. No **modo fonte** nada muda: se o live preview estiver desligado (Configurações → Editor), use a leitura.
- No live preview, clique no carrossel (fora dos botões) ou leve o cursor ao bloco para editar o fonte. O módulo nunca altera o arquivo.
- Se o bloco tiver **texto** além das imagens, o fonte continua visível e o carrossel aparece abaixo, para não esconder sugestões de revisão.
- Imagem que não existe aparece como aviso com o caminho; bloco sem `{{< /carrossel >}}` também avisa.

Mais em [docs/06-carrossel.md](docs/06-carrossel.md).

## Desenvolver

| Comando | O que faz |
| --- | --- |
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Compila, empacota e roda os testes |
| `npm run test:reais` | Aplica as sugestões em **cópias** das publicações, numa pasta temporária (precisa de git e Python) |
| `npm run build` | Gera `dist/` |

```sh
BLOG_DIR=D:/dev/projetos/blog npm run test:reais
```

Regras do repositório: [AGENTS.md](AGENTS.md). Novo módulo: [docs/01-modulos.md](docs/01-modulos.md).
