import type { EditorView } from '@codemirror/view';
import { editorInfoField, MarkdownPreviewRenderer, MarkdownRenderChild, MarkdownView, Notice, type Plugin, type TFile } from 'obsidian';
import type { Modulo } from '../../core/feature';
import { aceitar, descartar, reabrir } from './acoes';
import { arquivosDaNota, textoDaNota } from './arquivos';
import { extensaoDeRevisao } from './editor';
import { marcarElemento } from './leitura';
import { montarPainel, type DadosDoPainel } from './painel';
import { flutuar, montarPopover } from './popover';
import { caminhoDasRevisoes, itensDoPainel, lerRevisoes, marcar, type Acao, type Marca, type Sugestao } from './sugestoes';
import { perguntar, TIPO_DO_PAINEL, VistaDoPainel } from './vista';

// O Obsidian não deixa registrar a mesma view duas vezes: registra uma vez e troca quem desenha.
const desenhistas = new WeakMap<Plugin, { desenhar: (vista: VistaDoPainel) => Promise<void> }>();

function registrarPainel(plugin: Plugin) {
  let registro = desenhistas.get(plugin);
  if (!registro) {
    const novo = { desenhar: async (_: VistaDoPainel) => {} };
    plugin.registerView(TIPO_DO_PAINEL, (folha) => new VistaDoPainel(folha, (vista) => novo.desenhar(vista)));
    desenhistas.set(plugin, (registro = novo));
  }
  return registro;
}

export const revisoes: Modulo<Plugin> = {
  id: 'revisoes',
  nome: 'Revisão no texto',
  descricao: 'Marca os trechos do revisoes.json da publicação e permite aceitar ou descartar cada sugestão.',
  ativar(plugin) {
    const { app } = plugin;
    let ligado = true;
    let filtro = '';
    let pedido = 0;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const avisados = new Set<string>();

    const erroDe = (caminho: string, e: unknown) => `${caminho}: ${e instanceof Error ? e.message : e}. Nada será gravado nele.`;

    /** O revisoes.json da nota, null se ela não tem revisão; erro se o arquivo não dá para usar. */
    async function revisoesDe(nota: string) {
      const caminho = caminhoDasRevisoes(nota);
      if (!caminho || !(await app.vault.adapter.exists(caminho))) return null;
      try {
        return lerRevisoes(await app.vault.adapter.read(caminho));
      } catch (e) {
        throw new Error(erroDe(caminho, e));
      }
    }

    async function marcasDe(nota: string, texto: string): Promise<Marca[]> {
      try {
        const r = await revisoesDe(nota);
        return r ? marcar(texto, r) : [];
      } catch (e) {
        const aviso = `meu-kit: ${(e as Error).message}`;
        if (!avisados.has(aviso)) new Notice(aviso);
        avisados.add(aviso);
        return [];
      }
    }

    async function agir(nota: TFile, s: Sugestao, acao: Acao) {
      const caminho = caminhoDasRevisoes(nota.path);
      if (!caminho) return;
      const arquivos = arquivosDaNota(app, nota, caminho);
      const r = await (acao === 'aceitar'
        ? aceitar(arquivos, s, (c) => perguntar(app, c))
        : acao === 'descartar'
          ? descartar(arquivos, s)
          : reabrir(arquivos, s));
      if (!r.ok) new Notice(`meu-kit: ${r.motivo}`);
      else if (r.aviso) new Notice(`meu-kit: ${r.aviso}`);
      atualizar();
    }

    async function dadosDoPainel(nota: TFile | null): Promise<DadosDoPainel> {
      const dados: DadosDoPainel = { itens: [], noVault: 0 };
      for (const f of app.vault.getMarkdownFiles()) {
        try {
          const r = await revisoesDe(f.path);
          if (!r) continue;
          const itens = itensDoPainel(await textoDaNota(app, f), r);
          dados.noVault += itens.filter((i) => i.sugestao.status === 'aberta').length;
          if (f.path === nota?.path) dados.itens = itens;
        } catch (e) {
          if (f.path === nota?.path) dados.aviso = (e as Error).message;
        }
      }
      const caminho = nota && caminhoDasRevisoes(nota.path);
      if (!dados.aviso && !(caminho && (await app.vault.adapter.exists(caminho)))) dados.aviso = 'Esta nota não tem revisão.';
      return dados;
    }

    async function desenhar(vista: VistaDoPainel) {
      const este = ++pedido;
      const nota = app.workspace.getActiveFile();
      const dados = await dadosDoPainel(nota);
      if (!ligado || este !== pedido) return;
      const painel = montarPainel(vista.contentEl.ownerDocument, dados, filtro, {
        agir: (s, acao) => {
          if (nota) void agir(nota, s, acao);
        },
        filtrar: (tipo) => {
          filtro = tipo;
          void desenhar(vista);
        },
      });
      vista.contentEl.textContent = '';
      vista.contentEl.appendChild(painel);
    }

    function redesenharPaineis() {
      for (const folha of app.workspace.getLeavesOfType(TIPO_DO_PAINEL)) {
        if (folha.view instanceof VistaDoPainel) void desenhar(folha.view);
      }
    }

    async function abrirPainel() {
      let folha = app.workspace.getLeavesOfType(TIPO_DO_PAINEL)[0];
      if (!folha) {
        const nova = app.workspace.getRightLeaf(false);
        if (!nova) return;
        await nova.setViewState({ type: TIPO_DO_PAINEL, active: true });
        folha = nova;
      }
      await app.workspace.revealLeaf(folha);
      redesenharPaineis();
    }

    registrarPainel(plugin).desenhar = desenhar;

    const editor = extensaoDeRevisao({
      marcas: async (texto, view) => (ligado ? marcasDe(view.state.field(editorInfoField, false)?.file?.path ?? '', texto) : []),
      dica: (view, marcas) =>
        montarPopover(view.dom.ownerDocument, marcas, (marca, acao) => {
          const nota = view.state.field(editorInfoField, false)?.file;
          if (nota) void agir(nota, marca.sugestao, acao);
        }),
    });
    const extensoes = [editor.extensao];
    plugin.registerEditorExtension(extensoes);

    const leitura = plugin.registerMarkdownPostProcessor(async (el, ctx) => {
      const nota = app.vault.getFileByPath(ctx.sourcePath);
      if (!ligado || !nota || !caminhoDasRevisoes(ctx.sourcePath)) return;
      // a seção é pedida já: depois das leituras o elemento pode ter mudado de lugar
      const secao = ctx.getSectionInfo(el);
      if (!secao) return;
      const marcas = await marcasDe(nota.path, secao.text);
      const fechar: (() => void)[] = [];
      for (const { marca, elementos } of marcarElemento(el, secao.text, secao, marcas)) {
        for (const alvo of elementos) {
          fechar.push(
            flutuar(alvo, () =>
              montarPopover(alvo.ownerDocument, [marca], (m, acao) => {
                fechar.forEach((f) => f());
                void agir(nota, m.sugestao, acao);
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
      app.workspace.iterateAllLeaves((folha) => {
        if (!(folha.view instanceof MarkdownView)) return;
        const cm = (folha.view.editor as unknown as { cm?: EditorView }).cm;
        cm?.dispatch({ effects: editor.recarregar.of(null) });
        folha.view.previewMode.rerender(true);
      });
      redesenharPaineis();
    }

    // Os eventos ficam registrados no plugin; `ligado` os neutraliza quando o módulo é desligado.
    plugin.registerEvent(
      app.vault.on('modify', (f) => {
        if (ligado && f.path.endsWith('/revisoes.json')) atualizar();
      }),
    );
    plugin.registerEvent(
      app.workspace.on('active-leaf-change', (folha) => {
        // redesenhar ao focar o próprio painel engoliria o clique
        if (ligado && folha && !(folha.view instanceof VistaDoPainel)) redesenharPaineis();
      }),
    );
    plugin.registerEvent(
      app.workspace.on('editor-change', () => {
        if (!ligado) return;
        clearTimeout(espera);
        espera = setTimeout(redesenharPaineis, 400);
      }),
    );
    plugin.addCommand({
      id: 'abrir-painel-de-revisoes',
      name: 'Abrir painel de revisões',
      checkCallback: (checando) => {
        if (ligado && !checando) void abrirPainel();
        return ligado;
      },
    });
    plugin.addCommand({
      id: 'recarregar-revisoes',
      name: 'Recarregar revisões',
      checkCallback: (checando) => {
        if (ligado && !checando) atualizar();
        return ligado;
      },
    });
    atualizar();

    return () => {
      ligado = false;
      clearTimeout(espera);
      atualizar();
      app.workspace.detachLeavesOfType(TIPO_DO_PAINEL);
      extensoes.length = 0;
      app.workspace.updateOptions();
      MarkdownPreviewRenderer.unregisterPostProcessor(leitura);
    };
  },
};
