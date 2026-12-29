import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { history, redo, undo } from '@codemirror/commands';
import { EditorState, Transaction } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { aplicar, extensaoDeDesfazer } from '../src/features/revisoes/desfazer';
import type { Mudanca } from '../src/features/revisoes/registro';
import { sugestao } from './apoio';

const mudanca: Mudanca = {
  sugestao: sugestao({ trecho: 'na loja', sugestao: 'à loja' }),
  de: { status: 'aberta', status_em: null },
  para: { status: 'aceita', status_em: '2026-02-03' },
};

function montar(doc = 'fui na loja') {
  const avisos: string[] = [];
  const d = extensaoDeDesfazer<string>((alvo, m) => avisos.push(`${alvo}: ${m.de.status}>${m.para.status}`));
  const view = new EditorView({ state: EditorState.create({ doc, extensions: [history(), d] }), parent: document.body });
  const aceitar = () => aplicar(view, { de: 4, ate: 6, texto: 'à' }, 'nota', mudanca);
  const digitar = (texto: string) => view.dispatch({ changes: { from: view.state.doc.length, insert: texto }, userEvent: 'input.type' });
  return { view, avisos, aceitar, digitar, texto: () => view.state.doc.toString() };
}

test('desfazer o aceite volta o texto e avisa; refazer reaplica', () => {
  const { view, avisos, aceitar, texto } = montar();
  aceitar();
  assert.equal(texto(), 'fui à loja');
  assert.deepEqual(avisos, [], 'o aceite em si não é um desfazer');
  undo(view);
  assert.equal(texto(), 'fui na loja');
  redo(view);
  assert.equal(texto(), 'fui à loja');
  undo(view);
  assert.deepEqual(avisos, ['nota: aceita>aberta', 'nota: aberta>aceita', 'nota: aceita>aberta']);
});

test('desfazer outra edição não avisa, mesmo digitando logo depois do aceite', () => {
  const { view, avisos, aceitar, digitar, texto } = montar();
  digitar(' hoje');
  aceitar();
  digitar(' cedo');
  undo(view);
  assert.equal(texto(), 'fui à loja hoje');
  assert.deepEqual(avisos, []);
  undo(view);
  assert.equal(texto(), 'fui na loja hoje');
  assert.equal(avisos.length, 1);
  undo(view);
  assert.equal(texto(), 'fui na loja');
  assert.equal(avisos.length, 1);
});

test('se o texto do aceite foi substituído por fora, desfazer não avisa', () => {
  const { view, avisos, aceitar } = montar();
  aceitar();
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: 'outro texto' }, annotations: Transaction.addToHistory.of(false) });
  undo(view);
  assert.deepEqual(avisos, []);
});
