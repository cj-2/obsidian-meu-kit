import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aplicar, type Arquivos } from '../src/features/revisoes/aplicar';
import { json, sugestao } from './apoio';

const s = sugestao({ trecho: 'na loja', sugestao: 'à loja', conferencia: { veredito: 'ajustada', original: 'pra loja' } });

function fake(texto: string, jsonInicial = json([s])) {
  const estado = { texto, json: jsonInicial };
  const arquivos: Arquivos = {
    lerTexto: async () => estado.texto,
    editarTexto: async (esperado, e) => {
      if (estado.texto !== esperado) return false;
      estado.texto = estado.texto.slice(0, e.de) + e.texto + estado.texto.slice(e.ate);
      return true;
    },
    lerJson: async () => estado.json,
    editarJson: async (fn) => { estado.json = fn(estado.json); },
  };
  return { estado, arquivos };
}

test('aplica a sugestão no texto e registra no JSON', async () => {
  const { estado, arquivos } = fake('fui na loja');
  assert.deepEqual(await aplicar(arquivos, s, 'à loja'), { ok: true });
  assert.equal(estado.texto, 'fui à loja');
  assert.equal(JSON.parse(estado.json).sugestoes[0].situacao, 'aceita');
});

test('a sugestão original da segunda leitura também é opção (fica "modificada", como no blog)', async () => {
  const { estado, arquivos } = fake('fui na loja');
  assert.equal((await aplicar(arquivos, s, 'pra loja')).ok, true);
  assert.equal(estado.texto, 'fui pra loja');
  assert.equal(JSON.parse(estado.json).sugestoes[0].situacao, 'modificada');
});

for (const [nome, texto, conteudo, opcao] of [
  ['trecho sumiu', 'fui ao mercado', json([s]), 'à loja'],
  ['trecho repetido', 'na loja na loja', json([s]), 'à loja'],
  ['opção que não é da sugestão', 'na loja', json([s]), 'qualquer'],
  ['JSON mudou', 'na loja', json([{ ...s, sugestao: 'outra' }]), 'à loja'],
  ['JSON quebrado', 'na loja', '{', 'à loja'],
] as const) {
  test(`não altera nada: ${nome}`, async () => {
    const { estado, arquivos } = fake(texto, conteudo);
    const r = await aplicar(arquivos, s, opcao);
    assert.equal(r.ok, false);
    assert.deepEqual(estado, { texto, json: conteudo });
  });
}

test('não registra se o texto mudou entre a leitura e a escrita', async () => {
  const { estado, arquivos } = fake('na loja');
  arquivos.editarTexto = async () => false;
  assert.equal((await aplicar(arquivos, s, 'à loja')).ok, false);
  assert.equal(estado.json, json([s]));
});

test('avisa quando o texto mudou mas o JSON não pôde ser gravado', async () => {
  const { estado, arquivos } = fake('na loja');
  arquivos.editarJson = async () => { throw new Error('disco'); };
  const r = await aplicar(arquivos, s, 'à loja');
  assert.equal(estado.texto, 'à loja');
  assert.equal(r.ok, true);
  assert.match(r.ok ? r.aviso! : '', /disco/);
});
