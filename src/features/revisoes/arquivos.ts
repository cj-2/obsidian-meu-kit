import { MarkdownView, type App, type TFile, type WorkspaceLeaf } from 'obsidian';
import type { Arquivos } from './acoes';

const comLF = (texto: string) => texto.replace(/\r\n/g, '\n');

function folhaDa(app: App, nota: TFile): (WorkspaceLeaf & { view: MarkdownView }) | undefined {
  const folhas = app.workspace
    .getLeavesOfType('markdown')
    .filter((f): f is WorkspaceLeaf & { view: MarkdownView } => f.view instanceof MarkdownView && f.view.file?.path === nota.path);
  return folhas.find((f) => f.view.getMode() === 'source') ?? folhas[0];
}

/** O texto como está agora: o do editor, se a nota estiver aberta. */
export async function textoDaNota(app: App, nota: TFile): Promise<string> {
  return comLF(folhaDa(app, nota)?.view.editor.getValue() ?? (await app.vault.cachedRead(nota)));
}

/** O editor da nota, passando-a para o modo de edição se for preciso. */
async function editorDa(app: App, nota: TFile) {
  let folha = folhaDa(app, nota);
  if (!folha) {
    await app.workspace.getLeaf(false).openFile(nota, { state: { mode: 'source' } });
    folha = folhaDa(app, nota);
  } else if (folha.view.getMode() === 'preview') {
    const estado = folha.getViewState();
    await folha.setViewState({ ...estado, state: { ...estado.state, mode: 'source' } });
  }
  return folha?.view.editor;
}

export function arquivosDaNota(app: App, nota: TFile, caminhoJson: string): Arquivos {
  return {
    lerTexto: () => textoDaNota(app, nota),
    // sempre pelo editor, para a troca entrar no desfazer (Ctrl+Z)
    trocar: async (esperado, e) => {
      const editor = await editorDa(app, nota);
      if (!editor || comLF(editor.getValue()) !== esperado) return false;
      editor.replaceRange(e.texto, editor.offsetToPos(e.de), editor.offsetToPos(e.ate));
      return true;
    },
    lerJson: () => app.vault.adapter.read(caminhoJson),
    editarJson: async (fn) => void (await app.vault.adapter.process(caminhoJson, fn)),
  };
}
