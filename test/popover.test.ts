import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarPopover } from '../src/features/revisoes/popover';
import { lerRevisoes, marcar } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const s = sugestao({
  trecho: 'na loja', sugestao: 'à loja', tipo: 'crase', motivo: 'ir a + a',
  conferencia: { veredito: 'ajustada', comentario: 'melhor assim', original: 'pra loja' },
});

test('mostra a explicação e um botão por opção', () => {
  const escolhas: string[] = [];
  const el = montarPopover(document, marcar('na loja', lerRevisoes(json([s])), []), (_, o) => escolhas.push(o));
  for (const t of ['crase', 'ir a + a', 'melhor assim', 'na loja']) assert.ok(el.textContent!.includes(t), t);
  const botoes = [...el.querySelectorAll('button')];
  assert.deepEqual(botoes.map((b) => b.textContent), ['à loja', 'pra loja']);
  botoes[0].click();
  botoes[1].click();
  assert.deepEqual(escolhas, ['à loja'], 'um clique só: os botões ficam desativados');
});

test('bloqueada: explica e não oferece botão', () => {
  const marcas = marcar('na loja na loja', lerRevisoes(json([s])), []);
  const el = montarPopover(document, marcas, () => {});
  assert.equal(el.querySelectorAll('button').length, 0);
  assert.match(el.textContent!, /2 vezes/);
});
