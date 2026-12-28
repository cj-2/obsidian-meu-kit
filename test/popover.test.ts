import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarConfirmacao, montarPopover } from '../src/features/revisoes/popover';
import { lerRevisoes, marcar } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const s = sugestao({
  trecho: 'na loja', sugestao: 'à loja', tipo: 'crase', motivo: 'ir a + a',
  validacao: { decisao: 'alterada', nota: 'melhor assim' },
});
const marcas = (md: string) => marcar(md, lerRevisoes(json([s])));

test('mostra a explicação, o selo da 2ª leitura e os botões Aceitar e Descartar', () => {
  const escolhas: string[] = [];
  const el = montarPopover(document, marcas('na loja'), (_, a) => escolhas.push(a));
  for (const t of ['crase', 'na loja', 'à loja', 'ir a + a', 'ajustada na 2ª leitura', 'melhor assim']) {
    assert.ok(el.textContent!.includes(t), t);
  }
  const botoes = [...el.querySelectorAll('button')];
  assert.deepEqual(botoes.map((b) => b.textContent), ['Aceitar', 'Descartar']);
  botoes[1].click();
  botoes[0].click();
  assert.deepEqual(escolhas, ['descartar'], 'um clique só');
});

test('o hover diz que a sugestão é do meu-kit, uma vez só', () => {
  const el = montarPopover(document, [...marcas('na loja'), ...marcas('na loja')], () => {});
  assert.deepEqual([...el.querySelectorAll('.meu-kit-origem')].map((o) => o.textContent), ['meu-kit · Revisões']);
  assert.equal(el.firstElementChild!.className, 'meu-kit-origem');
});

test('bloqueada: explica e não oferece botão', () => {
  const el = montarPopover(document, marcas('na loja na loja'), () => {});
  assert.equal(el.querySelectorAll('button').length, 0);
  assert.match(el.textContent!, /2 vezes/);
});

test('confirmação mostra motivo, antes e depois', () => {
  const respostas: boolean[] = [];
  const el = montarConfirmacao(document, { motivo: 'por quê', antes: 'de **mais**', depois: 'demais' }, (r) => respostas.push(r));
  for (const t of ['por quê', 'de **mais**', 'demais']) assert.ok(el.textContent!.includes(t));
  const [trocar, cancelar] = el.querySelectorAll('button');
  cancelar.click();
  trocar.click();
  assert.deepEqual(respostas, [false, true]);
});
