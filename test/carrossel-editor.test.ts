import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { extensaoDoCarrossel } from '../src/features/carrossel/editor';

const bloco = (titulo: string) => `{{< carrossel titulo="${titulo}" >}}\n![a](a.png)\n{{< /carrossel >}}`;

function montar(doc: string, deInicio = true) {
  const alternar = StateEffect.define<boolean>();
  const aoVivo = StateField.define<boolean>({
    create: () => deInicio,
    update: (v, tr) => tr.effects.reduce((a, e) => (e.is(alternar) ? e.value : a), v),
  });
  let versao = 0;
  const ext = extensaoDoCarrossel({
    aoVivo: (s) => s.field(aoVivo),
    chave: () => `n${versao}`,
    desenhar: (c) => Object.assign(document.createElement('div'), { className: 'falso', textContent: c.titulo }),
  });
  const view = new EditorView({ state: EditorState.create({ doc, extensions: [aoVivo, ext.extensao] }), parent: document.body });
  return {
    view,
    titulos: () => [...view.dom.querySelectorAll('.falso')].map((e) => e.textContent),
    fonte: () => view.contentDOM.textContent!,
    modo: (v: boolean) => view.dispatch({ effects: alternar.of(v) }),
    recarregar: () => {
      versao++;
      view.dispatch({ effects: ext.recarregar.of(null) });
    },
  };
}

const doc = `inicio\n\n${bloco('um')}\n\nmeio\n\n${bloco('dois')}\n\nfim`;

test('no live preview troca cada bloco por um carrossel; o documento não muda', () => {
  const { view, titulos, fonte } = montar(doc);
  assert.deepEqual(titulos(), ['um', 'dois']);
  assert.doesNotMatch(fonte(), /\{\{</);
  assert.equal(view.state.doc.toString(), doc);
  view.destroy();
});

test('com o cursor no bloco o fonte volta, só o daquele bloco', () => {
  const { view, titulos, fonte } = montar(doc);
  view.dispatch({ selection: { anchor: doc.indexOf('![a]') } });
  assert.deepEqual(titulos(), ['dois']);
  assert.match(fonte(), /titulo="um"/);
  view.dispatch({ selection: { anchor: 0 } });
  assert.deepEqual(titulos(), ['um', 'dois']);
  view.destroy();
});

test('clicar no carrossel leva o cursor para dentro; os botões não', () => {
  const { view, titulos, fonte } = montar(doc);
  const alvo = view.dom.querySelector('.falso')!;
  const botao = alvo.appendChild(document.createElement('button'));
  botao.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  assert.equal(titulos().length, 2);
  alvo.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  assert.match(fonte(), /titulo="um"/);
  view.destroy();
});

test('no modo fonte não faz nada, e acompanha a troca de modo', () => {
  const { view, titulos, modo } = montar(doc, false);
  assert.deepEqual(titulos(), []);
  modo(true);
  assert.equal(titulos().length, 2);
  modo(false);
  assert.equal(titulos().length, 0);
  view.destroy();
});

test('com texto dentro o fonte fica, e o carrossel vem abaixo', () => {
  const { view, titulos, fonte } = montar('x\n\n{{< carrossel titulo="t" >}}\n![a](a.png)\nfui na loja\n{{< /carrossel >}}\n\ny');
  assert.deepEqual(titulos(), ['t']);
  assert.match(fonte(), /fui na loja/);
  view.destroy();
});

test('sem fechamento avisa e não esconde; sem imagens não faz nada', () => {
  const aberto = montar('x\n\n{{< carrossel titulo="t" >}}\n![a](a.png)');
  assert.match(aberto.view.dom.textContent!, /sem fechamento/);
  assert.match(aberto.fonte(), /titulo="t"/);
  assert.deepEqual(aberto.titulos(), []);
  const vazio = montar('x\n\n{{< carrossel >}}\n{{< /carrossel >}}');
  assert.deepEqual(vazio.titulos(), []);
  assert.match(vazio.fonte(), /carrossel/);
});

test('recarregar redesenha (imagem criada ou apagada)', () => {
  const { view, recarregar } = montar(doc);
  const antes = view.dom.querySelector('.falso');
  view.dispatch({ changes: { from: 0, insert: 'z' } });
  assert.equal(view.dom.querySelector('.falso'), antes, 'digitar fora não recria o carrossel');
  recarregar();
  assert.notEqual(view.dom.querySelector('.falso'), antes);
  view.destroy();
});
