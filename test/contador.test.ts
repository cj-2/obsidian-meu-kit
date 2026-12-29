import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abertas, contagem, eRascunho, mostrarContador, mostrarNaBarra, tituloDe } from '../src/features/revisoes/contador';
import type { Artigo } from '../src/features/revisoes/contador';
import { itensDoPainel, lerRevisoes } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const artigo = (caminho: string, texto: string, ...s: Parameters<typeof sugestao>[0][]): Artigo => ({
  caminho,
  titulo: caminho,
  itens: itensDoPainel(texto, lerRevisoes(json(s.map((x, i) => sugestao({ ...x, id: `s${i}` }))))),
});

const artigos = [
  artigo('a/index.md', 'um dois', { trecho: 'um', sugestao: '1' }, { trecho: 'dois', sugestao: '2' }, { trecho: 'sumiu', sugestao: 'x' }),
  artigo('b/index.md', 'tres', { trecho: 'tres', sugestao: '3' }, { trecho: 'tres', sugestao: 'III', status: 'descartada' }),
  artigo('c/index.md', 'quatro', { trecho: 'quatro', sugestao: '4', status: 'aceita' }),
];

test('conta só as abertas que estão no texto, no vault e no artigo aberto', () => {
  assert.equal(abertas(artigos[0]), 2);
  assert.deepEqual(contagem(artigos, 'b/index.md'), { noVault: 3, noArtigo: 1 });
  assert.deepEqual(contagem(artigos, 'c/index.md'), { noVault: 3, noArtigo: 0 });
  assert.deepEqual(contagem(artigos, 'rascunho.md'), { noVault: 3, noArtigo: null });
  assert.deepEqual(contagem(artigos, null), { noVault: 3, noArtigo: null });
});

test('o contador mostra artigo/vault, só o vault fora de um artigo, e some no zero', () => {
  const el = document.createElement('div');
  mostrarContador(el, { noVault: 43, noArtigo: 11 });
  assert.equal(el.dataset.meuKitContador, '11/43');
  assert.equal(el.getAttribute('aria-label'), 'Revisões: 43 a corrigir no vault, 11 neste artigo');
  mostrarContador(el, { noVault: 43, noArtigo: null });
  assert.equal(el.dataset.meuKitContador, '43');
  assert.equal(el.getAttribute('aria-label'), 'Revisões: 43 a corrigir no vault');
  mostrarContador(el, { noVault: 0, noArtigo: 0 });
  assert.equal(el.dataset.meuKitContador, undefined);
  assert.equal(el.getAttribute('aria-label'), 'Revisões');
});

test('na barra de status o contador vem por extenso e se esconde no zero', () => {
  const el = document.createElement('div');
  mostrarNaBarra(el, { noVault: 43, noArtigo: 11 });
  assert.equal(el.textContent, '11/43 a corrigir');
  assert.equal(el.hidden, false);
  assert.equal(el.getAttribute('aria-label'), 'Revisões: 43 a corrigir no vault, 11 neste artigo');
  mostrarNaBarra(el, { noVault: 43, noArtigo: null });
  assert.equal(el.textContent, '43 a corrigir');
  mostrarNaBarra(el, { noVault: 0, noArtigo: null });
  assert.equal(el.hidden, true);
});

test('o título vem do frontmatter; sem ele, da pasta da publicação', () => {
  assert.equal(tituloDe('posts/0001-a/index.md', 'Título'), 'Título');
  assert.equal(tituloDe('posts/0001-a/index.md', undefined), '0001-a');
  assert.equal(tituloDe('index.md', '  '), 'index.md');
});

test('rascunho é o draft: true do Hugo', () => {
  assert.equal(eRascunho(true), true);
  assert.equal(eRascunho('true'), true);
  assert.equal(eRascunho(false), false);
  assert.equal(eRascunho(undefined), false);
});
