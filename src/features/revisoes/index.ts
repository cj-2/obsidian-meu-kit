import type { EditorView } from '@codemirror/view';
import { editorInfoField, MarkdownPreviewRenderer, MarkdownRenderChild, MarkdownView, Notice, type Plugin } from 'obsidian';
import type { Modulo } from '../../core/feature';
import { aplicar, type Arquivos } from './aplicar';
import { arquivosDaNota, arquivosDoEditor } from './arquivos';
import { extensaoDeRevisao } from './editor';
import { marcarElemento } from './leitura';
import { flutuar, montarPopover } from './popover';
import { caminhoDasRevisoes, hashesDe, lerRevisoes, marcar, type Marca } from './sugestoes';

export const revisoes: Modulo<Plugin> = {
  id: 'revisoes',
  nome: 'Revisão no texto',
  descricao: 'Marca os trechos do revisoes.json da publicação e oferece a correção ao passar o mouse.',
  ativar(plugin) {
    const { app } = plugin;
    let ligado = true;
    const avisados = new Set<string>();

    async function marcasDe(nota: string, texto: string): Promise<Marca[]> {
      const caminho = caminhoDasRevisoes(nota);
      if (!caminho || !(await app.vault.adapter.exists(caminho))) return [];
      try {
        return marcar(texto, lerRevisoes(await app.vault.adapter.read(caminho)), await hashesDe(texto));
      } catch (e) {
        const aviso = `meu-kit: ${caminho} inválido (${e instanceof Error ? e.message : e})`;
        if (!avisados.has(aviso)) new Notice(aviso);
        avisados.add(aviso);
        return [];
      }
    }

    async function escolher(arquivos: Arquivos, marca: Marca, opcao: string) {
      const r = await aplicar(arquivos, marca.sugestao, opcao);
      if (!r.ok) new Notice(`meu-kit: ${r.motivo}`);
      else if (r.aviso) new Notice(`meu-kit: ${r.aviso}`);
      atualizar();
    }

    const notaDe = (view: EditorView) => view.state.field(editorInfoField, false)?.file?.path;

    const editor = extensaoDeRevisao({
      marcas: async (texto, view) => (ligado ? marcasDe(notaDe(view) ?? '', texto) : []),
      dica: (view, marcas) =>
        montarPopover(view.dom.ownerDocument, marcas, (marca, opcao) => {
          const caminho = caminhoDasRevisoes(notaDe(view) ?? '');
          if (caminho) void escolher(arquivosDoEditor(app, view, caminho), marca, opcao);
        }),
    });
    const extensoes = [editor.extensao];
    plugin.registerEditorExtension(extensoes);

    const leitura = plugin.registerMarkdownPostProcessor(async (el, ctx) => {
      const nota = app.vault.getFileByPath(ctx.sourcePath);
      const caminho = caminhoDasRevisoes(ctx.sourcePath);
      if (!ligado || !nota || !caminho) return;
      const texto = await app.vault.cachedRead(nota);
      const marcas = await marcasDe(nota.path, texto);
      // chamado só depois das leituras: a informação da seção precisa ser a de agora
      const secao = ctx.getSectionInfo(el);
      if (!secao || secao.text !== texto) return;
      const fechar: (() => void)[] = [];
      for (const { marca, elementos } of marcarElemento(el, texto, secao, marcas)) {
        for (const alvo of elementos) {
          fechar.push(
            flutuar(alvo, () =>
              montarPopover(alvo.ownerDocument, [marca], (m, opcao) => {
                fechar.forEach((f) => f());
                void escolher(arquivosDaNota(app, nota, caminho), m, opcao);
              }),
            ),
          );
        }
      }
      if (!fechar.length) return;
      const filho = new MarkdownRenderChild(el);
      filho.onunload = () => fechar.forEach((f) => f());
      ctx.addChild(filho);
    });

    function atualizar() {
      app.workspace.iterateAllLeaves((leaf) => {
        if (!(leaf.view instanceof MarkdownView)) return;
        const cm = (leaf.view.editor as unknown as { cm?: EditorView }).cm;
        cm?.dispatch({ effects: editor.recarregar.of(null) });
        leaf.view.previewMode.rerender(true);
      });
    }

    // Os eventos ficam registrados no plugin; `ligado` os neutraliza quando o módulo é desligado.
    plugin.registerEvent(
      app.vault.on('modify', (f) => {
        if (ligado && f.path.endsWith('/revisoes.json')) atualizar();
      }),
    );
    plugin.addCommand({
      id: 'recarregar-revisoes',
      name: 'Recarregar revisões',
      checkCallback: (checando) => {
        if (checando) return ligado;
        atualizar();
        return true;
      },
    });
    atualizar();

    return () => {
      ligado = false;
      atualizar();
      extensoes.length = 0;
      app.workspace.updateOptions();
      MarkdownPreviewRenderer.unregisterPostProcessor(leitura);
    };
  },
};
