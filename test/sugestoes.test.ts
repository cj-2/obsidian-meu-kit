import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planificar } from '../src/features/revisoes/texto';
import { caminhoDasRevisoes, hashesDe, lerRevisoes, marcar, situacaoDe } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const marcas = (md: string, s: ReturnType<typeof sugestao>[], hashes: string[] = [], rodadas: object[] = []) =>
  marcar(md, lerRevisoes(json(s, { rodadas })), hashes);

test('recusa JSON sem a lista ou sem os campos obrigatórios', () => {
  assert.throws(() => lerRevisoes('{'));
  assert.throws(() => lerRevisoes('{"sugestoes": 1}'));
  assert.throws(() => lerRevisoes('{"sugestoes": [{"id": "s1", "trecho": "a"}]}'));
  assert.throws(() => lerRevisoes(json([sugestao({ trecho: 'a', sugestao: 'b' }), sugestao({ trecho: 'c', sugestao: 'd' })])));
});

test('situação vem do texto e ignora o status gravado', () => {
  const s = { ...sugestao({ trecho: 'fui na loja', sugestao: 'fui à loja' }), status: 'descartada', situacao: 'aceita' };
  assert.equal(situacaoDe(s, planificar('eu fui  na\nloja')), 'aberta');
  assert.equal(situacaoDe(s, planificar('eu fui à loja')), 'aceita');
  assert.equal(situacaoDe(s, planificar('eu fui ao mercado')), 'modificada');
});

test('marca o trecho aberto, inclusive atravessando marcação', () => {
  const md = 'Eu **não** precisa disso.';
  const [m] = marcas(md, [sugestao({ trecho: 'não precisa', sugestao: 'não preciso' })]);
  assert.equal(md.slice(m.de, m.ate), 'não** precisa');
  assert.equal(m.bloqueio, undefined);
});

test('não marca o que foi aceito ou modificado', () => {
  assert.deepEqual(marcas('tudo certo', [sugestao({ trecho: 'errado', sugestao: 'certo' })]), []);
});

test('não marca quando a sugestão que contém o trecho já foi aplicada', () => {
  assert.deepEqual(marcas('chegou o fim.', [sugestao({ trecho: 'o fim', sugestao: 'o fim.' })]), []);
  assert.equal(marcas('chegou o fim', [sugestao({ trecho: 'o fim', sugestao: 'o fim.' })]).length, 1);
});

test('trecho repetido sem ocorrencia fica bloqueado', () => {
  const [m] = marcas('a casa e a casa', [sugestao({ trecho: 'a casa', sugestao: 'à casa' })]);
  assert.match(m.bloqueio!, /2 vezes/);
});

test('ocorrencia só vale se o texto for o mesmo da revisão', async () => {
  const md = 'a casa e a casa';
  const [atual] = await hashesDe(md);
  const s = [sugestao({ trecho: 'a casa', sugestao: 'à casa', ocorrencia: 2 })];
  const [ok] = marcas(md, s, [atual], [{ hash: atual, ids: ['s1'] }]);
  assert.equal(ok.de, 9);
  assert.equal(ok.bloqueio, undefined);
  const [mudou] = marcas(md, s, [atual], [{ hash: 'outro', ids: ['s1'] }]);
  assert.match(mudou.bloqueio!, /mudou desde a revisão/);
  const [semRodada] = marcas(md, s, [atual]);
  assert.ok(semRodada.bloqueio);
});

test('o hash é o do revisoes.py e aceita arquivo com CRLF', async () => {
  const hashes = await hashesDe('a\nb\n');
  // sha256("a\nb\n") e sha256("a\r\nb\r\n"), 12 primeiros caracteres
  const { createHash } = await import('node:crypto');
  const h = (t: string) => createHash('sha256').update(t).digest('hex').slice(0, 12);
  assert.deepEqual(hashes, [h('a\nb\n'), h('a\r\nb\r\n')]);
});

test('não corrige trecho que só sobrou no meio de uma palavra', () => {
  const [m] = marcas('fui na escola', [sugestao({ trecho: 'a escola', sugestao: 'à escola' })]);
  assert.match(m.bloqueio!, /meio de uma palavra/);
});

test('só o index.md de uma publicação tem revisões', () => {
  assert.equal(caminhoDasRevisoes('posts/0001-x/index.md'), 'posts/0001-x/revisoes.json');
  assert.equal(caminhoDasRevisoes('posts/0001-x/nota.md'), null);
  assert.equal(caminhoDasRevisoes('index.md'), 'revisoes.json');
});
