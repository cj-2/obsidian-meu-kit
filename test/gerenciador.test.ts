import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Gerenciador } from '../src/core/gerenciador';

function fake() {
  const log: string[] = [];
  const modulo = (id: string) => ({
    id,
    nome: id,
    descricao: '',
    ativar: () => {
      log.push(`+${id}`);
      return () => log.push(`-${id}`);
    },
  });
  return { log, g: new Gerenciador([modulo('a'), modulo('b')], null) };
}

test('liga por padrão e respeita o que está desligado', () => {
  const { log, g } = fake();
  g.sincronizar({ b: false });
  assert.deepEqual(log, ['+a']);
});

test('desliga e religa sem ativar duas vezes', () => {
  const { log, g } = fake();
  g.sincronizar({});
  g.sincronizar({});
  g.sincronizar({ a: false });
  g.sincronizar({ a: true });
  g.desligarTudo();
  assert.deepEqual(log, ['+a', '+b', '-a', '+a', '-b', '-a']);
});

test('um módulo que falha ao ligar não impede os outros', () => {
  const log: string[] = [];
  const g = new Gerenciador(
    [
      { id: 'x', nome: 'x', descricao: '', ativar: () => { throw new Error('quebrou'); } },
      { id: 'y', nome: 'y', descricao: '', ativar: () => { log.push('y'); return () => {}; } },
    ],
    null,
  );
  const erros = g.sincronizar({});
  assert.deepEqual(log, ['y']);
  assert.equal(erros.length, 1);
});
