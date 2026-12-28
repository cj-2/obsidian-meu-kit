import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planejar } from '../src/features/revisoes/edicao';
import { lerRevisoes, marcar } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

function aplicar(md: string, trecho: string, opcao: string): string | null {
  const [m] = marcar(md, lerRevisoes(json([sugestao({ trecho, sugestao: opcao })])), []);
  const r = planejar(md, m, opcao);
  return r.ok ? md.slice(0, r.edicao.de) + r.edicao.texto + md.slice(r.edicao.ate) : null;
}

test('troca só o que difere e preserva o Markdown em volta', () => {
  assert.equal(aplicar('Eu **não** precisa disso.', 'não precisa', 'não preciso'), 'Eu **não** preciso disso.');
  assert.equal(aplicar('ver [a loja](x) e _fim_', 'a loja e fim', 'à loja e fim'), 'ver [à loja](x) e _fim_');
  assert.equal(aplicar('que me vigiava sempre', 'que me vigiava', 'que me vigiavam'), 'que me vigiavam sempre');
});

test('insere no lado certo da marcação', () => {
  assert.equal(aplicar('ele **vigiava** tudo', 'vigiava', 'vigiavam'), 'ele **vigiavam** tudo');
  assert.equal(aplicar('o **carro** azul', 'o carro', 'o, carro'), 'o, **carro** azul');
});

test('remove palavra sobrando e mantém quebra de linha fora da mudança', () => {
  assert.equal(aplicar('fiz em no dia\na dia', 'fiz em no dia a dia', 'fiz no dia a dia'), 'fiz no dia\na dia');
});

test('não aplica quando a parte a trocar tem marcação ou quebra de linha no meio', () => {
  assert.equal(aplicar('de **mais**', 'de mais', 'demasiado'), null);
  assert.equal(aplicar('de\nmais', 'de mais', 'demais'), null);
});

test('não aplica se o resultado não seria lido como a sugestão', () => {
  assert.equal(aplicar('um dois três', 'um dois três', 'um *dois* três'), null);
});
