import type { EditorView } from '@codemirror/view';
import type { App, TFile } from 'obsidian';
import type { Arquivos } from './aplicar';
import type { Edicao } from './edicao';

const aplicada = (texto: string, e: Edicao) => texto.slice(0, e.de) + e.texto + texto.slice(e.ate);

function json(app: App, caminho: string): Pick<Arquivos, 'lerJson' | 'editarJson'> {
  return {
    lerJson: () => app.vault.adapter.read(caminho),
    editarJson: async (fn) => void (await app.vault.adapter.process(caminho, fn)),
  };
}

/** No editor, a troca passa pelo CodeMirror: entra no desfazer (Ctrl+Z) e o Obsidian salva. */
export function arquivosDoEditor(app: App, view: EditorView, caminhoJson: string): Arquivos {
  return {
    ...json(app, caminhoJson),
    lerTexto: async () => view.state.doc.toString(),
    editarTexto: async (esperado, e) => {
      if (view.state.doc.toString() !== esperado) return false;
      view.dispatch({ changes: { from: e.de, to: e.ate, insert: e.texto }, userEvent: 'input.meukit' });
      return true;
    },
  };
}

/** No modo de leitura não há editor: a troca é feita no arquivo, de uma vez só. */
export function arquivosDaNota(app: App, nota: TFile, caminhoJson: string): Arquivos {
  return {
    ...json(app, caminhoJson),
    lerTexto: () => app.vault.read(nota),
    editarTexto: async (esperado, e) => {
      let ok = false;
      await app.vault.process(nota, (atual) => {
        ok = atual === esperado;
        return ok ? aplicada(atual, e) : atual;
      });
      return ok;
    },
  };
}
