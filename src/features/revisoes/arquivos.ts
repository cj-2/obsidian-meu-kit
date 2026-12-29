import type { EditorView } from '@codemirror/view';
import { MarkdownView, type App, type TFile, type WorkspaceLeaf } from 'obsidian';
import type { Arquivos } from './acoes';
import { aplicar } from './desfazer';

const comLF = (texto: string) => texto.replace(/\r\n/g, '\n');

function folhaDa(app: App, nota: TFile): (WorkspaceLeaf & { view: MarkdownView }) | undefined {
  const folhas = app.workspace
    .getLeavesOfType('markdown')
    .filter((f): f is WorkspaceLeaf & { view: MarkdownView } => f.view instanceof MarkdownView && f.view.file?.path === nota.path);
  // com a nota em mais de uma aba, a usada por último: é nela que o Ctrl+Z vai ser apertado
  const emEdicao = folhas.filter((f) => f.view.getMode() === 'source');
  const recente = app.workspace.getMostRecentLeaf();
  return emEdicao.find((f) => f === recente) ?? emEdicao[0] ?? folhas[0];
}

/** O texto como está agora: o do editor, se a nota estiver aberta. */
export async function textoDaNota(app: App, nota: TFile): Promise<string> {
  return comLF(folhaDa(app, nota)?.view.editor.getValue() ?? (await app.vault.cachedRead(nota)));
}

/** Mostra a nota em modo de edição e devolve o editor dela. */
async function editorDa(app: App, nota: TFile) {
  let folha = folhaDa(app, nota);
  if (!folha) {
    // uma aba adiada ainda não tem a MarkdownView: carregar antes de abrir outra
    const adiada = app.workspace.getLeavesOfType('markdown').find((f) => f.getViewState().state?.file === nota.path);
    if (adiada) await adiada.loadIfDeferred();
    else await app.workspace.getLeaf(false).openFile(nota, { state: { mode: 'source' } });
    folha = folhaDa(app, nota);
  }
  if (!folha) return;
  await app.workspace.revealLeaf(folha);
  if (folha.view.getMode() === 'preview') {
    const estado = folha.getViewState();
    await folha.setViewState({ ...estado, state: { ...estado.state, mode: 'source' } });
  }
  return folha.view.editor;
}

/** Abre a nota com o intervalo (posições no Markdown) selecionado e no meio da tela. */
export async function irAoTrecho(app: App, nota: TFile, de: number, ate: number) {
  const editor = await editorDa(app, nota);
  if (!editor) return;
  const [from, to] = [editor.offsetToPos(de), editor.offsetToPos(ate)];
  editor.setSelection(from, to);
  editor.scrollIntoView({ from, to }, true);
  editor.focus();
}

// as gravações saem na ordem em que foram pedidas (aceitar, desfazer, refazer em seguida)
let fila: Promise<unknown> = Promise.resolve();
function naFila<T>(fazer: () => Promise<T>): Promise<T> {
  const feito = fila.then(fazer);
  fila = feito.catch(() => {});
  return feito;
}

export function arquivosDaNota(app: App, nota: TFile, caminhoJson: string): Arquivos {
  return {
    lerTexto: () => textoDaNota(app, nota),
    // sempre pelo editor, para a troca entrar no desfazer (Ctrl+Z)
    trocar: async (esperado, e, mudanca) => {
      const editor = await editorDa(app, nota);
      if (!editor || comLF(editor.getValue()) !== esperado) return false;
      const cm = (editor as unknown as { cm?: EditorView }).cm;
      // sem o CodeMirror à mão a troca é feita, mas o desfazer não alcança o revisoes.json
      if (cm) aplicar(cm, e, nota, mudanca);
      else editor.replaceRange(e.texto, editor.offsetToPos(e.de), editor.offsetToPos(e.ate));
      // vindo do painel, o foco estaria na barra lateral e o Ctrl+Z não chegaria ao texto
      editor.focus();
      return true;
    },
    lerJson: () => naFila(() => app.vault.adapter.read(caminhoJson)),
    editarJson: (fn) => naFila(async () => void (await app.vault.adapter.process(caminhoJson, fn))),
  };
}
