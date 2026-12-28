import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planificar } from '../src/features/revisoes/texto';

const plano = (md: string) => planificar(md).texto.trim();

test('tira o que o guia manda tirar: front matter, marcação, shortcodes, imagens', () => {
  const md = [
    '---', 'title: Eu fui na loja', '---', '',
    '# Um **título**', '',
    '> Eu _fui_ na [loja](https://x.y/a_b) e ==voltei==.',
    '- item `um` do ~~dia~~',
    '1. outro',
    '{{< carrossel titulo="x" >}}',
    '![alt](./img/a.png "legenda")',
    '{{< /carrossel >}}',
    '```js', 'const a = 1;', '```',
    'Perfil: [@ana](https://x).',
  ].join('\n');
  assert.equal(plano(md), 'Um título Eu fui na loja e voltei. item um do dia outro const a = 1; Perfil: @ana.');
});

test('não confunde sublinhado no meio de palavra', () => {
  assert.equal(plano('o nome_do_arquivo aqui'), 'o nome_do_arquivo aqui');
});

test('o mapa aponta para a posição de cada letra no Markdown', () => {
  const md = '---\na: 1\n---\nNão **faz**\nmal';
  const p = planificar(md);
  assert.equal(p.texto, 'Não faz mal');
  assert.equal(p.mapa.length, p.texto.length);
  for (let i = 0; i < p.texto.length; i++) {
    if (p.texto[i] !== ' ') assert.equal(md[p.mapa[i]], p.texto[i]);
  }
});

test('não tira o que o guia não lista, para contar as repetições como a skill', () => {
  for (const cru of ['<!-- a -->', '<em>b</em>', '\\@c', '[[d]]']) assert.equal(plano(cru), cru);
});
