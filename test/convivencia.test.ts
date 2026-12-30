// Carrossel e revisão juntos no mesmo editor.
import { esperar } from './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { extensaoDoCarrossel } from '../src/features/carrossel/editor';
import { extensaoDeRevisao } from '../src/features/revisoes/editor';
import { planejar } from '../src/features/revisoes/edicao';
import { itensDoPainel, lerRevisoes, marcar } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

test('sugestão em texto dentro do carrossel continua marcada, no painel e aceitável', async () => {
  const doc = 'x\n\n{{< carrossel titulo="t" >}}\n![a](a.png)\n\nfui na loja\n{{< /carrossel >}}\n\ny';
  const revisoes = lerRevisoes(json([sugestao({ trecho: 'na loja', sugestao: 'à loja' })]));
  const revisao = extensaoDeRevisao({ marcas: async (t) => marcar(t, revisoes), dica: () => document.createElement('div') });
  const carrossel = extensaoDoCarrossel({ aoVivo: () => true, chave: () => '', desenhar: () => document.createElement('div') });
  const view = new EditorView({ state: EditorState.create({ doc, extensions: [revisao.extensao, carrossel.extensao] }), parent: document.body });
  await esperar();
  assert.equal(view.dom.querySelector('.meu-kit-revisao')!.textContent, 'na loja');
  const [item] = itensDoPainel(doc, revisoes);
  const { edicao } = planejar(doc, item.marca!);
  view.dispatch({ changes: { from: edicao.de, to: edicao.ate, insert: edicao.texto } });
  assert.equal(view.state.doc.toString(), doc.replace('na loja', 'à loja'));
  view.destroy();
});
