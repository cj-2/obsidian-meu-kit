import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarPainel } from '../src/features/revisoes/painel';
import { itensDoPainel, lerRevisoes } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const itens = itensDoPainel(
  'a casa e o carro',
  lerRevisoes(
    json([
      sugestao({ id: 's1', trecho: 'a casa', sugestao: 'à casa', tipo: 'crase' }),
      sugestao({ id: 's2', trecho: 'sumiu', sugestao: 'x', tipo: 'ortografia', status: 'aceita' }),
      sugestao({ id: 's3', trecho: 'o carro', sugestao: 'o carrão', status: 'resolvida', reavaliacao: { nota: 'ver s12' } }),
      sugestao({ id: 's4', trecho: 'y', sugestao: 'z', status: 'talvez' }),
    ]),
  ),
);

function painel(filtro = '') {
  const feito: string[] = [];
  const el = montarPainel(document, { itens, noVault: 7 }, filtro, {
    agir: (s, a) => feito.push(`${s.id}:${a}`),
    filtrar: (t) => feito.push(`filtro:${t}`),
  });
  return { el, feito };
}

test('agrupa por status, conta a corrigir e mostra a nota da reavaliação', () => {
  const { el } = painel();
  assert.deepEqual([...el.querySelectorAll('h4')].map((h) => h.textContent), ['A corrigir (1)', 'Sugestão aceita (1)', 'Resolvida (1)', 'talvez (1)']);
  assert.match(el.textContent!, /A corrigir: 1 nesta nota, 7 no vault/);
  assert.match(el.textContent!, /ver s12/);
});

test('cada status tem os seus botões', () => {
  const { el, feito } = painel();
  const botoes = [...el.querySelectorAll('button')];
  assert.deepEqual(botoes.map((b) => b.textContent), ['Aceitar', 'Descartar', 'Reabrir']);
  botoes[2].click();
  assert.deepEqual(feito, ['s2:reabrir']);
});

test('filtra por tipo', () => {
  const { el, feito } = painel('crase');
  assert.equal(el.querySelectorAll('.meu-kit-sugestao').length, 1);
  const seletor = el.querySelector('select')!;
  assert.deepEqual([...seletor.options].map((o) => o.value), ['', 'crase', 'ortografia']);
  seletor.value = 'ortografia';
  seletor.dispatchEvent(new window.Event('change'));
  assert.deepEqual(feito, ['filtro:ortografia']);
});

test('nota sem revisão ou com arquivo inválido diz o que houve', () => {
  const vazio = montarPainel(document, { itens: [], noVault: 0, aviso: 'Esta nota não tem revisão.' }, '', { agir() {}, filtrar() {} });
  assert.match(vazio.textContent!, /não tem revisão/);
});
