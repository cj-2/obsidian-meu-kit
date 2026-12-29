import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aceitar, descartar, reabrir, type Arquivos, type Confirmar } from '../src/features/revisoes/acoes';
import { dataLocal } from '../src/features/revisoes/registro';
import { json, sugestao } from './apoio';

const s = sugestao({ trecho: 'na loja', sugestao: 'à loja' });
const nunca: Confirmar = async () => assert.fail('não era para perguntar');

function fake(texto: string, conteudo = json([s])) {
  const estado = { texto, json: conteudo };
  const ordem: string[] = [];
  const arquivos: Arquivos = {
    lerTexto: async () => estado.texto,
    trocar: async (esperado, e) => {
      if (estado.texto !== esperado) return false;
      ordem.push('texto');
      estado.texto = estado.texto.slice(0, e.de) + e.texto + estado.texto.slice(e.ate);
      return true;
    },
    lerJson: async () => estado.json,
    editarJson: async (fn) => {
      estado.json = fn(estado.json);
      ordem.push('json');
    },
  };
  const gravada = () => JSON.parse(estado.json).sugestoes[0];
  return { estado, arquivos, ordem, gravada };
}

test('aceitar troca o texto e só depois grava aceita com a data de hoje', async () => {
  const { estado, arquivos, ordem, gravada } = fake('fui na loja');
  assert.deepEqual(await aceitar(arquivos, s, nunca), { ok: true });
  assert.equal(estado.texto, 'fui à loja');
  assert.deepEqual([gravada().status, gravada().status_em], ['aceita', dataLocal(new Date())]);
  assert.deepEqual(ordem, ['texto', 'json']);
});

test('o aceite conta ao editor o que desfazer: o estado de antes e o que vai ser gravado', async () => {
  const { arquivos, gravada } = fake('fui na loja');
  const trocar = arquivos.trocar;
  let recebida: unknown;
  arquivos.trocar = (esperado, e, m) => {
    recebida = m;
    return trocar(esperado, e, m);
  };
  await aceitar(arquivos, s, nunca);
  assert.deepEqual(recebida, {
    sugestao: s,
    de: { status: 'aberta', status_em: null },
    para: { status: 'aceita', status_em: gravada().status_em },
  });
});

test('descartar grava sem tocar no texto; reabrir volta a aberta sem data', async () => {
  const { estado, arquivos, gravada } = fake('fui na loja');
  assert.equal((await descartar(arquivos, s)).ok, true);
  assert.equal(gravada().status, 'descartada');
  assert.equal((await reabrir(arquivos, s)).ok, true);
  assert.equal(estado.json, json([s]));
  assert.equal(estado.texto, 'fui na loja');
});

test('reabrir uma aceita avisa que ela não aparece sem o trecho', async () => {
  const aceita = json([{ ...s, status: 'aceita', status_em: '2026-01-01' }]);
  const { arquivos, estado } = fake('fui à loja', aceita);
  const r = await reabrir(arquivos, s);
  assert.match(r.ok ? r.aviso! : '', /não aparece/);
  assert.equal(estado.texto, 'fui à loja');
});

for (const [nome, texto, conteudo] of [
  ['trecho sumiu', 'fui ao mercado', json([s])],
  ['repetido sem ocorrencia', 'na loja na loja', json([s])],
  ['já não está aberta', 'na loja', json([{ ...s, status: 'aceita' }])],
  ['status desconhecido', 'na loja', json([{ ...s, status: 'talvez' }])],
  ['sugestão mudou', 'na loja', json([{ ...s, sugestao: 'outra' }])],
  ['JSON quebrado', 'na loja', '{'],
  ['versao 3', 'na loja', json([s]).replace('"versao": 2', '"versao": 3')],
] as const) {
  test(`não altera nada: ${nome}`, async () => {
    for (const acao of [() => aceitar(arquivos, s, nunca), () => descartar(arquivos, s)]) {
      assert.equal((await acao()).ok, false);
    }
    assert.deepEqual(estado, { texto, json: conteudo });
  });
  const { estado, arquivos } = fake(texto, conteudo);
}

test('troca duvidosa só acontece se o dono confirmar', async () => {
  const d = sugestao({ trecho: 'de mais', sugestao: 'demasiado' });
  const recusa = fake('de **mais**', json([d]));
  assert.equal((await aceitar(recusa.arquivos, d, async () => false)).ok, false);
  assert.deepEqual(recusa.estado, { texto: 'de **mais**', json: json([d]) });

  const aceite = fake('de **mais**', json([d]));
  let visto = '';
  assert.equal((await aceitar(aceite.arquivos, d, async (c) => Boolean((visto = c.depois)))).ok, true);
  assert.equal(aceite.estado.texto, visto);
  assert.equal(aceite.gravada().status, 'aceita');
});

test('não grava status se a troca no texto falhou', async () => {
  const { estado, arquivos } = fake('na loja');
  arquivos.trocar = async () => false;
  assert.equal((await aceitar(arquivos, s, nunca)).ok, false);
  assert.equal(estado.json, json([s]));
});

test('avisa quando o texto mudou mas o JSON não pôde ser gravado', async () => {
  const { estado, arquivos } = fake('na loja');
  arquivos.editarJson = async () => { throw new Error('disco'); };
  const r = await aceitar(arquivos, s, nunca);
  assert.equal(estado.texto, 'à loja');
  assert.match(r.ok ? r.aviso! : '', /disco/);
});
