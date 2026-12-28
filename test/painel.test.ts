import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarPainel, type DadosDoPainel } from '../src/features/revisoes/painel';
import { itensDoPainel, lerRevisoes, type Sugestao } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const itens = (texto: string, s: Sugestao[]) => itensDoPainel(texto, lerRevisoes(json(s)));

const dados: DadosDoPainel = {
  ativo: 'b/index.md',
  artigos: [
    {
      caminho: 'a/index.md',
      titulo: 'Outro artigo',
      itens: itens('o mato', [
        sugestao({ id: 'a1', trecho: 'o mato', sugestao: 'o matagal', tipo: 'estilo' }),
        sugestao({ id: 'a2', trecho: 'velho', sugestao: 'novo', status: 'aceita' }),
      ]),
    },
    {
      caminho: 'b/index.md',
      titulo: 'Artigo aberto',
      itens: itens('a casa e o carro', [
        sugestao({ id: 's1', trecho: 'a casa', sugestao: 'à casa', tipo: 'crase' }),
        sugestao({ id: 's2', trecho: 'sumiu', sugestao: 'x', tipo: 'ortografia', status: 'aceita' }),
        sugestao({ id: 's3', trecho: 'o carro', sugestao: 'o carrão', status: 'resolvida', reavaliacao: { nota: 'ver s12' } }),
        sugestao({ id: 's4', trecho: 'y', sugestao: 'z', status: 'talvez' }),
      ]),
    },
    { caminho: 'c/index.md', titulo: 'Sem erros', itens: itens('nada', [sugestao({ trecho: 'x', sugestao: 'y', status: 'aceita' })]) },
    { caminho: 'd/index.md', titulo: 'Quebrado', itens: [], aviso: 'd/revisoes.json: inválido' },
  ],
};

function painel(filtro = '', d = dados, expandidos = new Map<string, boolean>()) {
  const feito: string[] = [];
  const el = montarPainel(document, d, filtro, expandidos, {
    agir: (artigo, s, a) => feito.push(`${artigo}:${s.id}:${a}`),
    ir: (artigo, s) => feito.push(`ir:${artigo}:${s.id}`),
    filtrar: (t) => feito.push(`filtro:${t}`),
    alternar: (artigo, aberto) => feito.push(`alternar:${artigo}:${aberto}`),
  });
  const grupos = () => [...el.querySelectorAll('details')];
  return { el, feito, grupos, resumos: () => grupos().map((g) => g.querySelector('summary')!.textContent) };
}

test('agrupa por artigo, o aberto primeiro, com a contagem de cada um', () => {
  const { el, grupos, resumos } = painel();
  assert.match(el.textContent!, /A corrigir: 2 no vault · 1 neste artigo/);
  assert.deepEqual(resumos(), ['Artigo aberto (1)', 'Outro artigo (1)', 'Quebrado']);
  assert.deepEqual(grupos().map((g) => g.open), [true, false, false]);
  assert.match(grupos()[2].textContent!, /inválido/);
});

test('o artigo aberto mostra todos os status; os outros, só os erros', () => {
  const { grupos } = painel();
  assert.deepEqual([...grupos()[0].querySelectorAll('h4')].map((h) => h.textContent), ['A corrigir (1)', 'Sugestão aceita (1)', 'Resolvida (1)', 'talvez (1)']);
  assert.match(grupos()[0].textContent!, /ver s12/);
  assert.equal(grupos()[1].querySelectorAll('.meu-kit-sugestao').length, 1);
  assert.equal(grupos()[1].querySelectorAll('h4').length, 0);
});

test('os botões dizem de qual artigo são', () => {
  const { el, feito } = painel();
  const botoes = [...el.querySelectorAll('button')];
  assert.deepEqual(botoes.map((b) => b.textContent), ['Aceitar', 'Descartar', 'Reabrir', 'Aceitar', 'Descartar']);
  botoes[2].click();
  botoes[3].click();
  assert.deepEqual(feito, ['b/index.md:s2:reabrir', 'a/index.md:a1:aceitar']);
});

test('clicar ou dar Enter num erro vai ao trecho; o que não é erro não é link', () => {
  const { el, feito } = painel();
  const links = [...el.querySelectorAll<HTMLElement>('.meu-kit-ir')];
  assert.equal(links.length, 2);
  assert.equal(links[0].getAttribute('role'), 'link');
  assert.equal(links[0].tabIndex, 0);
  links[0].click();
  links[1].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter' }));
  assert.deepEqual(feito, ['ir:b/index.md:s1', 'ir:a/index.md:a1']);
});

test('lembra o que foi aberto ou fechado', () => {
  const { grupos, feito } = painel('', dados, new Map([['b/index.md', false], ['a/index.md', true]]));
  assert.deepEqual(grupos().map((g) => g.open), [false, true, false]);
  grupos()[1].querySelector('summary')!.click();
  assert.deepEqual(feito, ['alternar:a/index.md:false']);
});

test('filtra por tipo em todos os artigos', () => {
  const { el, feito, resumos } = painel('estilo');
  assert.deepEqual(resumos(), ['Artigo aberto (0)', 'Outro artigo (1)', 'Quebrado']);
  assert.equal(el.querySelectorAll('.meu-kit-sugestao').length, 1);
  const seletor = el.querySelector('select')!;
  assert.deepEqual([...seletor.options].map((o) => o.value), ['', 'crase', 'estilo', 'ortografia']);
  seletor.value = 'crase';
  seletor.dispatchEvent(new window.Event('change'));
  assert.deepEqual(feito, ['filtro:crase']);
});

test('fora de um artigo diz que a nota não tem revisão e lista os demais', () => {
  const { el, resumos } = painel('', { ...dados, ativo: 'rascunho.md' });
  assert.match(el.textContent!, /A corrigir: 2 no vault/);
  assert.doesNotMatch(el.textContent!, /neste artigo/);
  assert.match(el.textContent!, /não tem revisão/);
  assert.deepEqual(resumos(), ['Outro artigo (1)', 'Artigo aberto (1)', 'Quebrado']);
});

test('sem nada a corrigir, diz isso', () => {
  const { el } = painel('', { ativo: null, artigos: [] });
  assert.match(el.textContent!, /Nenhum artigo com erros/);
});
