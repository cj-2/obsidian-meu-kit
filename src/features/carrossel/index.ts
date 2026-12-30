import type { EditorState } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { editorInfoField, editorLivePreviewField, MarkdownPreviewRenderer, MarkdownView, type Plugin } from 'obsidian';
import type { Modulo } from '../../core/feature';
import { acharCarrosseis, caminhoNoVault, naSecao } from './blocos';
import { extensaoDoCarrossel } from './editor';
import { montarCarrossel, type Resolver } from './vista';

const IMAGEM = /\.(png|jpe?g|gif|webp|avif|svg|bmp)$/i;

export const carrossel: Modulo<Plugin> = {
  id: 'carrossel',
  nome: 'Carrossel de imagens',
  descricao: 'Mostra o shortcode carrossel do blog como um carrossel, no live preview e no modo de leitura.',
  ativar(plugin) {
    const { app } = plugin;
    let ligado = true;
    let versao = 0;

    const resolver =
      (nota: string): Resolver =>
      (caminho) => {
        if (/^(https?|data):/i.test(caminho)) return caminho;
        const arquivo = app.vault.getFileByPath(caminhoNoVault(nota, caminho)) ?? app.metadataCache.getFirstLinkpathDest(caminho, nota);
        return arquivo ? app.vault.getResourcePath(arquivo) : null;
      };

    const notaDe = (state: EditorState) => state.field(editorInfoField, false)?.file?.path ?? '';
    const editor = extensaoDoCarrossel({
      aoVivo: (state) => ligado && state.field(editorLivePreviewField, false) === true,
      chave: (state) => `${versao} ${notaDe(state)}`,
      desenhar: (c, state) => montarCarrossel(document, c, resolver(notaDe(state))),
    });
    const extensoes = [editor.extensao];
    plugin.registerEditorExtension(extensoes);

    // depois da revisão (ordem 0), para não entrar na conta do texto dela
    const leitura = plugin.registerMarkdownPostProcessor((el, ctx) => {
      if (!ligado) return;
      const secao = ctx.getSectionInfo(el);
      if (!secao) return;
      const lista = acharCarrosseis(secao.text);
      const { abrem, esconder } = naSecao(secao.text, lista, secao);
      // o conteúdo original só é escondido (o styles.css), nunca removido
      if (esconder) el.classList.add('meu-kit-carrossel-fonte');
      for (const c of abrem) el.appendChild(montarCarrossel(el.ownerDocument, c, resolver(ctx.sourcePath)));
      if (lista.some((c) => !c.fechado && c.linhaDe >= secao.lineStart && c.linhaDe <= secao.lineEnd)) {
        const aviso = el.appendChild(el.ownerDocument.createElement('div'));
        aviso.className = 'meu-kit-carrossel meu-kit-carrossel-erro';
        aviso.textContent = 'Carrossel sem fechamento: falta {{< /carrossel >}}';
      }
    }, 100);

    function atualizar() {
      versao++;
      app.workspace.iterateAllLeaves((folha) => {
        if (!(folha.view instanceof MarkdownView)) return;
        const cm = (folha.view.editor as unknown as { cm?: EditorView }).cm;
        cm?.dispatch({ effects: editor.recarregar.of(null) });
        folha.view.previewMode.rerender(true);
      });
    }

    // uma imagem que aparece ou some muda o que é desenhado
    const imagemMudou = (caminho: string) => {
      if (ligado && IMAGEM.test(caminho)) atualizar();
    };
    app.workspace.onLayoutReady(() => {
      if (!ligado) return;
      // na carga o 'create' dispara para cada arquivo, por isso só se registra aqui
      plugin.registerEvent(app.vault.on('create', (f) => imagemMudou(f.path)));
      plugin.registerEvent(app.vault.on('delete', (f) => imagemMudou(f.path)));
      plugin.registerEvent(
        app.vault.on('rename', (f, antes) => {
          imagemMudou(IMAGEM.test(antes) ? antes : f.path);
        }),
      );
    });
    atualizar();

    return () => {
      ligado = false;
      extensoes.length = 0;
      app.workspace.updateOptions();
      MarkdownPreviewRenderer.unregisterPostProcessor(leitura);
      atualizar();
    };
  },
};
