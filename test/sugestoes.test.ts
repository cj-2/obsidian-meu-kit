import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acoesDe, caminhoDasRevisoes, itensDoPainel, lerRevisoes, marcar, rotuloDoStatus, selo } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const marcas = (md: string, ...s: ReturnType<typeof sugestao>[]) => marcar(md, lerRevisoes(json(s)));
const casa = { trecho: 'a casa', sugestao: 'à casa' };

test('recusa outra versão, JSON quebrado, sem a lista ou com sugestão incompleta', () => {
  assert.throws(() => lerRevisoes('{'));
  assert.throws(() => lerRevisoes('{"versao": 2}'));
  assert.throws(() => lerRevisoes('{"versao": 3, "sugestoes": []}'), /versao/);
  assert.throws(() => lerRevisoes('{"versao": 1, "sugestoes": []}'), /versao/);
  assert.throws(() => lerRevisoes('{"versao": 2, "sugestoes": [{"id": "s1", "trecho": "a"}]}'));
  assert.throws(() => lerRevisoes(json([sugestao(casa), sugestao(casa)])), /repetido/);
});

test('marca só as abertas com trecho no texto', () => {
  assert.equal(marcas('a casa', sugestao(casa)).length, 1);
  assert.deepEqual(marcas('outra coisa', sugestao(casa)), []);
  for (const status of ['aceita', 'descartada', 'resolvida', 'descartada_pela_revisao', 'novidade']) {
    assert.deepEqual(marcas('a casa', sugestao({ ...casa, status })), [], status);
  }
});

test('maiúsculas e acentos contam; marcação e quebra de linha não', () => {
  assert.deepEqual(marcas('A casa', sugestao(casa)), []);
  const md = '## Eu **não**\nprecisa';
  const [m] = marcas(md, sugestao({ trecho: 'não precisa', sugestao: 'não preciso' }));
  assert.equal(md.slice(m.de, m.ate), 'não**\nprecisa');
});

test('ocorrencia escolhe a repetição; maior que o número de repetições é "não achou"', () => {
  const [m] = marcas('a casa e a casa', sugestao({ ...casa, ocorrencia: 2 }));
  assert.equal(m.de, 9);
  assert.equal(m.bloqueio, undefined);
  assert.deepEqual(marcas('a casa', sugestao({ ...casa, ocorrencia: 2 })), []);
});

test('repetido sem ocorrencia: marca o primeiro e bloqueia', () => {
  const [m] = marcas('a casa e a casa', sugestao(casa));
  assert.equal(m.de, 0);
  assert.match(m.bloqueio!, /2 vezes/);
});

test('pede confirmação quando o trecho está no meio de uma palavra ou a sugestão já parece aplicada', () => {
  assert.match(marcas('na casa', sugestao(casa))[0].duvida!, /meio de uma palavra/);
  assert.match(marcas('o fim.', sugestao({ trecho: 'o fim', sugestao: 'o fim.' }))[0].duvida!, /já parece/);
  assert.equal(marcas('o fim', sugestao({ trecho: 'o fim', sugestao: 'o fim.' }))[0].duvida, undefined);
});

test('duas sugestões sobre o mesmo trecho são marcadas', () => {
  assert.equal(marcas('a casa', sugestao(casa), sugestao({ id: 's2', trecho: 'a casa', sugestao: 'há casa' })).length, 2);
});

test('painel: aberta sumida não aparece; as outras aparecem', () => {
  const r = lerRevisoes(
    json([
      sugestao(casa),
      sugestao({ id: 's2', trecho: 'sumiu', sugestao: 'x' }),
      sugestao({ id: 's3', trecho: 'sumiu', sugestao: 'y', status: 'aceita' }),
      sugestao({ id: 's4', trecho: 'sumiu', sugestao: 'z', status: 'resolvida' }),
    ]),
  );
  const itens = itensDoPainel('a casa', r);
  assert.deepEqual(itens.map((i) => i.sugestao.id), ['s1', 's3', 's4']);
  assert.ok(itens[0].marca);
  assert.equal(itens[1].marca, undefined);
});

test('botões, nomes e selos', () => {
  assert.deepEqual(acoesDe('aberta'), ['aceitar', 'descartar']);
  for (const s of ['aceita', 'descartada', 'descartada_pela_revisao']) assert.deepEqual(acoesDe(s), ['reabrir'], s);
  assert.deepEqual(acoesDe('resolvida'), []);
  assert.deepEqual(acoesDe('novidade'), []);
  assert.equal(rotuloDoStatus('aberta'), 'A corrigir');
  assert.equal(rotuloDoStatus('descartada_pela_revisao'), 'Descartada pela revisão');
  assert.equal(rotuloDoStatus('novidade'), 'novidade');
  const com = (decisao: string) => selo(sugestao({ ...casa, validacao: { decisao } }));
  assert.equal(com('alterada'), 'ajustada na 2ª leitura');
  assert.equal(com('nova'), 'achada na 2ª leitura');
  assert.equal(com('mantida'), '');
});

test('só o index.md de uma publicação tem revisões', () => {
  assert.equal(caminhoDasRevisoes('posts/0001-x/index.md'), 'posts/0001-x/revisoes.json');
  assert.equal(caminhoDasRevisoes('posts/0001-x/nota.md'), null);
  assert.equal(caminhoDasRevisoes('index.md'), 'revisoes.json');
});
