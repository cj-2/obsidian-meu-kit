import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planejar } from '../src/features/revisoes/edicao';
import { lerRevisoes, marcar } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

function plano(md: string, trecho: string, correcao: string) {
  const [marca] = marcar(md, lerRevisoes(json([sugestao({ trecho, sugestao: correcao })])));
  const p = planejar(md, marca);
  return { ...p, resultado: md.slice(0, p.edicao.de) + p.edicao.texto + md.slice(p.edicao.ate) };
}

test('troca só o que difere, preserva o Markdown em volta e não pede confirmação', () => {
  for (const [md, trecho, correcao, esperado] of [
    ['Eu **não** precisa disso.', 'não precisa', 'não preciso', 'Eu **não** preciso disso.'],
    ['ver [a loja](x) e _fim_', 'a loja e fim', 'à loja e fim', 'ver [à loja](x) e _fim_'],
    ['ele **vigiava** tudo', 'vigiava', 'vigiavam', 'ele **vigiavam** tudo'],
    ['o **carro** azul', 'o carro', 'o, carro', 'o, **carro** azul'],
    ['fiz em no dia\na dia', 'fiz em no dia a dia', 'fiz no dia a dia', 'fiz no dia\na dia'],
  ]) {
    const p = plano(md, trecho, correcao);
    assert.equal(p.resultado, esperado);
    assert.equal(p.confirmar, undefined, md);
  }
});

test('marcação ou quebra de linha na parte trocada: pede confirmação com antes e depois', () => {
  const p = plano('um\nde **mais** hoje\nfim', 'de mais', 'demasiado');
  assert.equal(p.confirmar!.antes, 'de **mais** hoje');
  assert.equal(p.confirmar!.depois, p.resultado.split('\n')[1]);
  assert.match(p.confirmar!.motivo, /marcação/);
  assert.ok(plano('de\nmais', 'de mais', 'demais').confirmar);
});

test('resultado que não seria lido como a sugestão pede confirmação', () => {
  assert.ok(plano('um dois três', 'um dois três', 'um *dois* três').confirmar);
});

test('dúvida da marca vira confirmação mesmo com troca simples', () => {
  const p = plano('na casa', 'a casa', 'à casa');
  assert.match(p.confirmar!.motivo, /meio de uma palavra/);
  assert.equal(p.confirmar!.depois, 'nà casa');
});

test('a troca confirmada não corta link nem negrito ao meio', () => {
  assert.equal(plano('de **mais** hoje', 'de mais', 'demasiado').resultado, 'demasiado hoje');
  assert.equal(plano('ver [a loja](x) agora', 'ver a loja', 'veja a lojinha').resultado, 'veja a lojinha agora');
});
