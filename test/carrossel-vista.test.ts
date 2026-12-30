import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarCarrossel } from '../src/features/carrossel/vista';
import { acharCarrosseis } from '../src/features/carrossel/blocos';

const montar = (imagens: string) => {
  const [c] = acharCarrosseis(`{{< carrossel titulo="Fotos" >}}\n${imagens}\n{{< /carrossel >}}`);
  return montarCarrossel(document, c, (caminho) => (caminho.includes('sumiu') ? null : `app://${caminho}`));
};
const botao = (el: Element, classe: string) => el.querySelector<HTMLButtonElement>(`.${classe}`)!;

test('título, imagens com alt, legendas e região acessível', () => {
  const el = montar('![praia](a.png "Ao amanhecer")\n![rua](b.png)');
  assert.equal(el.getAttribute('aria-label'), 'Fotos');
  assert.equal(el.getAttribute('aria-roledescription'), 'carrossel');
  assert.equal(el.querySelector('.meu-kit-carrossel-titulo')!.textContent, 'Fotos');
  assert.deepEqual([...el.querySelectorAll('img')].map((i) => [i.getAttribute('src'), i.alt]), [['app://a.png', 'praia'], ['app://b.png', 'rua']]);
  assert.deepEqual([...el.querySelectorAll('.meu-kit-carrossel-legenda')].map((p) => p.textContent), ['Ao amanhecer']);
});

test('setas e bolinhas andam e param nas pontas', () => {
  const el = montar('![1](a.png)\n![2](b.png)\n![3](c.png)');
  const atual = () => [...el.querySelectorAll('.meu-kit-carrossel-bolinha')].findIndex((b) => b.getAttribute('aria-current') === 'true');
  const aviso = () => el.querySelector('.meu-kit-carrossel-aviso')!.textContent;
  assert.deepEqual([atual(), aviso(), botao(el, 'meu-kit-carrossel-anterior').disabled], [0, 'Imagem 1 de 3', true]);
  botao(el, 'meu-kit-carrossel-proxima').click();
  assert.equal(atual(), 1);
  el.querySelectorAll<HTMLButtonElement>('.meu-kit-carrossel-bolinha')[2].click();
  assert.deepEqual([atual(), aviso(), botao(el, 'meu-kit-carrossel-proxima').disabled], [2, 'Imagem 3 de 3', true]);
  botao(el, 'meu-kit-carrossel-anterior').click();
  assert.equal(atual(), 1);
});

test('as setas são desenhadas em SVG, não em letra da fonte', () => {
  const el = montar('![1](a.png)\n![2](b.png)');
  for (const classe of ['meu-kit-carrossel-anterior', 'meu-kit-carrossel-proxima']) {
    const b = botao(el, classe);
    assert.equal(b.textContent, '');
    assert.equal(b.querySelector('svg')!.getAttribute('aria-hidden'), 'true');
    assert.ok(b.getAttribute('aria-label'));
  }
});

test('uma imagem só: sem setas nem bolinhas', () => {
  assert.equal(montar('![1](a.png)').querySelectorAll('button').length, 0);
});

test('imagem ausente ou quebrada diz qual', () => {
  const el = montar('![x](sumiu.png)\n![y](quebrada.png)');
  el.querySelector('img')!.dispatchEvent(new window.Event('error'));
  assert.deepEqual([...el.querySelectorAll('.meu-kit-carrossel-ausente')].map((a) => a.textContent), [
    'Imagem não encontrada: sumiu.png',
    'Imagem não encontrada: quebrada.png',
  ]);
});

test('texto além das imagens não vai para dentro do carrossel', () => {
  assert.doesNotMatch(montar('![1](a.png)\nfui na loja').textContent!, /fui na loja/);
});
