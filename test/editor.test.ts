import { esperar } from './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { extensaoDeRevisao } from '../src/features/revisoes/editor';
import { lerRevisoes, marcar } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const s = sugestao({ trecho: 'na loja', sugestao: 'à loja' });

function montar(doc: string) {
  const ext = extensaoDeRevisao({
    marcas: async (texto) => marcar(texto, lerRevisoes(json([s])), []),
    dica: (_, marcas) => Object.assign(document.createElement('div'), { textContent: marcas.map((m) => m.sugestao.id).join() }),
  });
  const view = new EditorView({ state: EditorState.create({ doc, extensions: [ext.extensao] }), parent: document.body });
  return { ext, view, marcado: () => view.dom.querySelector('.meu-kit-revisao')?.textContent };
}

test('marca o trecho e tira a marca quando o texto é corrigido', async () => {
  const { view, marcado } = montar('fui **na** loja');
  await esperar(400);
  assert.equal(marcado()?.includes('na'), true);
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: 'fui à loja' } });
  await esperar(400);
  assert.equal(marcado(), undefined);
  view.destroy();
});

test('a dica aparece só sobre o trecho marcado', async () => {
  const { ext, view } = montar('fui na loja hoje');
  await esperar(400);
  assert.equal(ext.dicaEm(view, 1), null);
  const dica = ext.dicaEm(view, 6)!;
  assert.equal(dica.pos, 4);
  assert.equal(dica.create(view).dom.textContent, 's1');
  view.destroy();
});
