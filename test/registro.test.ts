import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isoLocal, registrar } from '../src/features/revisoes/registro';
import { planificar } from '../src/features/revisoes/texto';
import { json, sugestao } from './apoio';

const s = sugestao({ trecho: 'na loja', sugestao: 'à loja', criada_em: '2026-01-01T00:00:00-03:00' });
const antigo = { ...s, situacao: 'modificada', conclusao: { resultado: 'pendente' }, extra: 1 };
const outra = sugestao({ id: 's2', trecho: 'x', sugestao: 'y' });

test('grava situação e data como o reavaliar, sem tocar no resto', () => {
  const novo = registrar(json([antigo, outra], { rodadas: [{ hash: 'h' }] }), s, planificar('vou à loja'), 'AGORA');
  const esperado = { ...s, situacao: 'aceita', extra: 1, avaliada_em: 'AGORA' };
  const dados = JSON.parse(novo);
  assert.deepEqual(dados.sugestoes[0], esperado);
  assert.deepEqual(dados.sugestoes[1], outra);
  assert.deepEqual(dados.rodadas, [{ hash: 'h' }]);
  assert.ok(novo.endsWith('}\n'));
});

test('mantém o formato do arquivo (mesma serialização do revisoes.py)', () => {
  const original = json([{ ...s, situacao: 'aberta', avaliada_em: 'ANTES' }]);
  const novo = registrar(original, s, planificar('à loja'), 'AGORA');
  assert.equal(novo, original.replace('"aberta"', '"aceita"').replace('ANTES', 'AGORA'));
  const crlf = registrar(original.replace(/\n/g, '\r\n'), s, planificar('à loja'), 'AGORA');
  assert.equal(crlf, novo.replace(/\n/g, '\r\n'));
});

test('não grava se a sugestão mudou ou sumiu', () => {
  assert.throws(() => registrar(json([outra]), s, planificar(''), 'A'));
  assert.throws(() => registrar(json([{ ...s, sugestao: 'ao mercado' }]), s, planificar(''), 'A'));
});

test('data local com fuso, sem milissegundos', () => {
  assert.match(isoLocal(new Date()), /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/);
  assert.equal(new Date(isoLocal(new Date('2026-05-05T10:00:00Z'))).toISOString(), '2026-05-05T10:00:00.000Z');
});
