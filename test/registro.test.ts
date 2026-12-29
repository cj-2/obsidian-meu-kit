import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataLocal, mudarStatus, reverter } from '../src/features/revisoes/registro';
import { json, sugestao } from './apoio';

const s = sugestao({ trecho: 'na loja', sugestao: 'à loja' });
const outra = sugestao({ id: 's2', trecho: 'x', sugestao: 'y' });
const inventado = { ...s, campo_do_futuro: { a: [1, 'é'] } };

test('muda só status e status_em; o resto sai idêntico, inclusive campo inventado', () => {
  const original = json([inventado, outra], { extra_no_topo: true });
  const novo = mudarStatus(original, s, ['aberta'], 'aceita', '2026-05-05');
  const esperado = original.replace('"status": "aberta"', '"status": "aceita"').replace('"status_em": null', '"status_em": "2026-05-05"');
  assert.equal(novo, esperado);
  assert.equal(mudarStatus(novo, s, ['aceita'], 'aberta', null), original);
});

test('mantém o CRLF do arquivo', () => {
  const crlf = json([s]).replace(/\n/g, '\r\n');
  const novo = mudarStatus(crlf, s, ['aberta'], 'descartada', '2026-05-05');
  assert.equal(novo.split('\r\n').length, crlf.split('\r\n').length);
  assert.doesNotMatch(novo.replace(/\r\n/g, ''), /[\r\n]/);
});

test('aplica a mudança no arquivo de agora, mantendo sugestão acrescentada depois', () => {
  const novo = mudarStatus(json([s, outra]), s, ['aberta'], 'aceita', '2026-05-05');
  assert.deepEqual(JSON.parse(novo).sugestoes[1], outra);
});

test('não grava se a versão, a sugestão ou o status não são os esperados', () => {
  const gravar = (texto: string) => () => mudarStatus(texto, s, ['aberta'], 'aceita', '2026-05-05');
  assert.throws(gravar(json([s]).replace('"versao": 2', '"versao": 3')));
  assert.throws(gravar(json([outra])));
  assert.throws(gravar(json([{ ...s, sugestao: 'ao mercado' }])));
  assert.throws(gravar(json([{ ...s, status: 'resolvida' }])));
  assert.throws(gravar('{'));
});

test('a data é a local, sem hora', () => {
  assert.equal(dataLocal(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('reverter leva de um estado ao outro, e não faz nada se o arquivo já está lá', () => {
  const aberta = { status: 'aberta', status_em: null };
  const aceita = { status: 'aceita', status_em: '2026-05-05' };
  const original = json([s, outra]);
  const comAceite = mudarStatus(original, s, ['aberta'], 'aceita', '2026-05-05');
  assert.equal(reverter(comAceite, s, aceita, aberta), original);
  assert.equal(reverter(original, s, aberta, aceita), comAceite);
  assert.equal(reverter(original, s, aceita, aberta), null);
  const resolvida = original.replace('"status": "aberta"', '"status": "resolvida"');
  assert.throws(() => reverter(resolvida, s, aceita, aberta), /resolvida/);
});
