import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { marcarElemento } from '../src/features/revisoes/leitura';
import { lerRevisoes, marcar } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const md = '---\na: 1\n---\nfui na loja\n\nvoltei **na** loja';
const elemento = (html: string) => {
  const el = document.createElement('div');
  el.innerHTML = html;
  return el;
};
const marcas = (s: object, texto = md) => marcar(texto, lerRevisoes(json([sugestao({ trecho: 'x', sugestao: 'y', ...s })])));
const ultimo = { lineStart: 5, lineEnd: 5 };

test('marca o trecho no parágrafo certo, atravessando negrito', () => {
  const m = marcas({ trecho: 'voltei na loja', sugestao: 'voltei à loja' });
  const el = elemento('<p>voltei <strong>na</strong> loja</p>');
  const [r] = marcarElemento(el, md, ultimo, m);
  assert.equal(r.marca, m[0]);
  assert.equal(r.elementos.map((e) => e.textContent).join(''), 'voltei na loja');
  assert.equal(el.textContent, 'voltei na loja');
});

test('ignora sugestão de outro parágrafo', () => {
  const el = elemento('<p>voltei na loja</p>');
  assert.deepEqual(marcarElemento(el, md, ultimo, marcas({ trecho: 'fui na', sugestao: 'fui à' })), []);
  assert.equal(el.querySelector('mark'), null);
});

test('não marca se o HTML não tem as mesmas repetições do Markdown', () => {
  const texto = 'na loja';
  const el = elemento('<p>na loja e na loja</p>');
  assert.deepEqual(marcarElemento(el, texto, { lineStart: 0, lineEnd: 0 }, marcas({ trecho: 'na loja', sugestao: 'à loja' }, texto)), []);
});

test('o que o carrossel põe na seção não conta como repetição do trecho', () => {
  const md = 'fui na loja';
  const el = document.createElement('div');
  el.innerHTML = '<p>fui na loja</p><div class="meu-kit-carrossel"><p>na loja</p></div>';
  const marcas = marcar(md, lerRevisoes(json([sugestao({ trecho: 'na loja', sugestao: 'à loja' })])));
  assert.equal(marcarElemento(el, md, { lineStart: 0, lineEnd: 0 }, marcas).length, 1);
});
