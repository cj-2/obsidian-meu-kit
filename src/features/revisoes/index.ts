import type { EditorView } from '@codemirror/view';
import { editorInfoField, MarkdownPreviewRenderer, MarkdownRenderChild, MarkdownView, Notice, type Plugin, type TFile } from 'obsidian';
import type { Modulo } from '../../core/feature';
import { aceitar, descartar, reabrir } from './acoes';
import { arquivosDaNota, irAoTrecho, textoDaNota } from './arquivos';
import { contagem, eRascunho, mostrarContador, mostrarNaBarra, tituloDe, type Artigo } from './contador';
import { extensaoDeDesfazer } from './desfazer';
import { extensaoDeRevisao } from './editor';
import { marcarElemento } from './leitura';
import { montarPainel, type DadosDoPainel, type Filtros } from './painel';
import { flutuar, montarPopover } from './popover';
import { reverter, type Mudanca } from './registro';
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
    let filtros: Filtros = { tipo: '', estado: '', categoria: '' };
    let pedido = 0;
    let espera: ReturnType<typeof setTimeout> | undefined;
    let ultimo: DadosDoPainel | undefined;
    let assinatura: string | undefined;
    const expandidos = new Map<string, boolean>();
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

    async function levantar(): Promise<DadosDoPainel> {
      const artigos: Artigo[] = [];
      for (const f of app.vault.getMarkdownFiles()) {
        const cabecalho = app.metadataCache.getFileCache(f)?.frontmatter;
        const comum = { caminho: f.path, titulo: tituloDe(f.path, cabecalho?.title), draft: eRascunho(cabecalho?.draft) };
        try {
          const r = await revisoesDe(f.path);
          if (r) artigos.push({ ...comum, itens: itensDoPainel(await textoDaNota(app, f), r) });
        } catch (e) {
          artigos.push({ ...comum, itens: [], aviso: (e as Error).message });
        }
      }
      return { artigos, ativo: app.workspace.getActiveFile()?.path ?? null };
    }

    // O Obsidian não documenta um selo para abas: tabHeaderEl é o elemento da aba na barra.
    function contar(dados: DadosDoPainel) {
      mostrarNaBarra(barra, contagem(dados.artigos, dados.ativo));
      for (const folha of app.workspace.getLeavesOfType(TIPO_DO_PAINEL)) {
        const aba = (folha as unknown as { tabHeaderEl?: HTMLElement }).tabHeaderEl;
        if (aba) mostrarContador(aba, contagem(dados.artigos, dados.ativo));
      }
    }

    function mostrar(vista: VistaDoPainel, dados: DadosDoPainel) {
      const painel = montarPainel(vista.contentEl.ownerDocument, dados, filtros, expandidos, {
        agir: (artigo, s, acao) => {
          const nota = app.vault.getFileByPath(artigo);
          if (nota) void agir(nota, s, acao);
        },
        ir: (artigo, s) => void ir(artigo, s),
        filtrar: (novos) => {
          filtros = novos;
          void redesenhar();
        },
        alternar: (chave, aberto) => void expandidos.set(chave, aberto),
      });
      const rolagem = vista.contentEl.scrollTop;
      vista.contentEl.textContent = '';
      vista.contentEl.appendChild(painel);
      vista.contentEl.scrollTop = rolagem;
    }

    /** Ctrl+Z (ou refazer) passou por um aceite: o revisoes.json acompanha o texto. */
    async function desfazer(nota: TFile, { sugestao, de, para }: Mudanca) {
      const caminho = caminhoDasRevisoes(nota.path);
      if (!caminho || !ligado) return;
      try {
        await arquivosDaNota(app, nota, caminho).editarJson((json) => reverter(json, sugestao, de, para) ?? json);
      } catch (e) {
        new Notice(`meu-kit: o texto mudou, mas o revisoes.json não: ${(e as Error).message}`);
      }
      atualizar();
    }

    /** Refaz os contadores e os painéis. */
    async function redesenhar(nova?: VistaDoPainel) {
      const este = ++pedido;
      const dados = await levantar();
      if (!ligado || este !== pedido) return;
      ultimo = dados;
      const vistas = new Set(nova ? [nova] : []);
      for (const folha of app.workspace.getLeavesOfType(TIPO_DO_PAINEL)) {
        if (folha.view instanceof VistaDoPainel) vistas.add(folha.view);
      }
      vistas.forEach((v) => mostrar(v, dados));
      contar(dados);
    }

    function redesenharJa() {
      void redesenhar();
    }

    function redesenharDepois() {
      clearTimeout(espera);
      espera = setTimeout(redesenharJa, 400);
    }

    async function ir(artigo: string, s: Sugestao) {
      const nota = app.vault.getFileByPath(artigo);
      if (!nota) return;
      // a posição é achada de novo: o texto pode ter mudado desde o desenho do painel
      const marca = (await marcasDe(artigo, await textoDaNota(app, nota))).find((m) => m.sugestao.id === s.id);
      if (marca) await irAoTrecho(app, nota, marca.de, marca.ate);
      else new Notice('meu-kit: o trecho não está mais no texto.');
      redesenharJa();
    }

    /** Data e tamanho de cada revisoes.json. */
    async function assinar() {
      const partes: string[] = [];
      for (const f of app.vault.getMarkdownFiles()) {
        const caminho = caminhoDasRevisoes(f.path);
        const dados = caminho && (await app.vault.adapter.stat(caminho));
        if (dados) partes.push(`${caminho} ${dados.mtime} ${dados.size}`);
      }
      return partes.join('\n');
    }

    /** Pega o que mudou sem evento do vault. */
    async function conferirArquivos() {
      if (!ligado) return;
      const agora = await assinar();
      if (assinatura !== undefined && assinatura !== agora) atualizar();
      else assinatura = agora;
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
      redesenharJa();
    }

    registrarPainel(plugin).desenhar = redesenhar;

    // na barra de status (só no desktop): não depende de o painel estar aberto
    const barra = plugin.addStatusBarItem();
    barra.classList.add('meu-kit-barra', 'mod-clickable');
    barra.hidden = true;
    barra.addEventListener('click', () => void abrirPainel());

    const editor = extensaoDeRevisao({
      marcas: async (texto, view) => (ligado ? marcasDe(view.state.field(editorInfoField, false)?.file?.path ?? '', texto) : []),
      dica: (view, marcas) =>
        montarPopover(view.dom.ownerDocument, marcas, (marca, acao) => {
          const nota = view.state.field(editorInfoField, false)?.file;
          if (nota) void agir(nota, marca.sugestao, acao);
        }),
    });
    const extensoes = [editor.extensao, extensaoDeDesfazer<TFile>((nota, mudanca) => void desfazer(nota, mudanca))];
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
      // o que se vai ler agora deixa de ser novidade para a conferência periódica
      void assinar().then((a) => (assinatura = a));
      app.workspace.iterateAllLeaves((folha) => {
        if (!(folha.view instanceof MarkdownView)) return;
        const cm = (folha.view.editor as unknown as { cm?: EditorView }).cm;
        cm?.dispatch({ effects: editor.recarregar.of(null) });
        folha.view.previewMode.rerender(true);
      });
      redesenharJa();
    }

    // Os eventos ficam registrados no plugin; `ligado` os neutraliza quando o módulo é desligado.
    function arquivoMudou(caminho: string) {
      if (!ligado) return;
      if (caminho.endsWith('/revisoes.json')) atualizar();
      else if (caminho.endsWith('.md')) redesenharDepois();
    }
    plugin.registerEvent(app.vault.on('modify', (f) => arquivoMudou(f.path)));
    plugin.registerEvent(app.vault.on('delete', (f) => arquivoMudou(f.path)));
    plugin.registerEvent(
      app.vault.on('rename', (f, antes) => {
        arquivoMudou(antes);
        arquivoMudou(f.path);
      }),
    );
    // o front matter (título, draft) é lido depois da gravação do arquivo
    plugin.registerEvent(app.metadataCache.on('changed', () => {
      if (ligado) redesenharDepois();
    }));
    // ao mover abas o Obsidian pode refazer o cabeçalho: o contador é reescrito sem reler nada
    plugin.registerEvent(
      app.workspace.on('layout-change', () => {
        if (ligado && ultimo) contar(ultimo);
      }),
    );
    const conferencia = window.setInterval(() => conferirArquivos(), 3000);
    plugin.registerInterval(conferencia);
    app.workspace.onLayoutReady(async () => {
      if (!ligado) return;
      // na carga o 'create' dispara para cada arquivo, por isso só se registra aqui
      plugin.registerEvent(app.vault.on('create', (f) => arquivoMudou(f.path)));
      // a aba nasce sem focar nem abrir a barra: é onde o contador fica
      await app.workspace.ensureSideLeaf(TIPO_DO_PAINEL, 'right', { active: false, reveal: false });
      await redesenhar();
    });
    plugin.registerEvent(
      app.workspace.on('active-leaf-change', (folha) => {
        // redesenhar ao focar o próprio painel engoliria o clique
        if (ligado && folha && !(folha.view instanceof VistaDoPainel)) redesenharJa();
      }),
    );
    plugin.registerEvent(
      app.workspace.on('editor-change', () => {
        if (ligado) redesenharDepois();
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
      window.clearInterval(conferencia);
      barra.remove();
      atualizar();
      app.workspace.detachLeavesOfType(TIPO_DO_PAINEL);
      extensoes.length = 0;
      app.workspace.updateOptions();
      MarkdownPreviewRenderer.unregisterPostProcessor(leitura);
    };
  },
};
