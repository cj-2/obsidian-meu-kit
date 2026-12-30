// Spec 006: o mesmo arquivo com um erro, uma melhoria e uma sugestão sem categoria.
import './dom';
import { esperar } from './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { aceitar, descartar, reabrir, type Arquivos } from '../src/features/revisoes/acoes';
import { contagem, mostrarContador, mostrarNaBarra, porExtenso, type Artigo } from '../src/features/revisoes/contador';
import { extensaoDeRevisao } from '../src/features/revisoes/editor';
import { marcarElemento } from '../src/features/revisoes/leitura';
import { montarPainel, type Filtros } from '../src/features/revisoes/painel';
import { montarPopover } from '../src/features/revisoes/popover';
import { categoriaDe, itensDoPainel, lerRevisoes, marcar } from '../src/features/revisoes/sugestoes';
import { json, sugestao } from './apoio';

const texto = 'fui na loja, muito muito cedo, e voltei de a pé';
const arquivo = json([
  sugestao({ id: 's1', trecho: 'na loja', sugestao: 'à loja', tipo: 'crase', categoria: 'erro' }),
  sugestao({ id: 's2', trecho: 'muito muito cedo', sugestao: 'cedíssimo', tipo: 'clareza', categoria: 'melhoria' }),
  sugestao({ id: 's3', trecho: 'de a pé', sugestao: 'a pé', tipo: 'clareza' }),
]);
const revisoes = lerRevisoes(arquivo);
const [erro, melhoria, semCategoria] = revisoes.sugestoes;

const artigo = (caminho: string, t = texto, r = revisoes): Artigo => ({ caminho, titulo: caminho, itens: itensDoPainel(t, r) });
const soMelhoria = artigo('b/index.md', texto, { sugestoes: [melhoria] });
const artigos = [artigo('a/index.md'), soMelhoria];

test('só "melhoria" é melhoria; sem o campo ou com outro valor é erro', () => {
  assert.deepEqual(revisoes.sugestoes.map(categoriaDe), ['erro', 'melhoria', 'erro']);
  assert.equal(categoriaDe({ ...erro, categoria: 'sugestão' }), 'erro');
});

test('conta erros e melhorias à parte, no vault e no artigo', () => {
  assert.deepEqual(contagem(artigos, 'a/index.md'), { noVault: { erros: 2, melhorias: 2 }, noArtigo: { erros: 2, melhorias: 1 } });
  assert.equal(porExtenso({ erros: 7, melhorias: 2 }), '7 erros · 2 melhorias');
  assert.equal(porExtenso({ erros: 1, melhorias: 1 }), '1 erro · 1 melhoria');
  assert.equal(porExtenso({ erros: 0, melhorias: 0 }), '0 erros');
});

test('o selo da aba conta só erros; a barra de status mostra as melhorias à parte', () => {
  const aba = document.createElement('div');
  const barra = document.createElement('div');
  const c = contagem(artigos, 'a/index.md');
  mostrarContador(aba, c);
  mostrarNaBarra(barra, c);
  assert.equal(aba.dataset.meuKitContador, '2/2');
  assert.equal(aba.getAttribute('aria-label'), 'Revisões: no vault, 2 erros · 2 melhorias; neste artigo, 2 erros · 1 melhoria');
  assert.equal(barra.textContent, 'Abertos aqui: 2 erros · 1 melhoria | no vault: 2 · 2');

  const semErros = contagem([soMelhoria], null);
  mostrarContador(aba, semErros);
  mostrarNaBarra(barra, semErros);
  assert.equal(aba.dataset.meuKitContador, undefined);
  assert.equal(barra.textContent, 'Abertos no vault: 0 erros · 1 melhoria');
  assert.equal(barra.hidden, false);
});

function painel(filtros: Partial<Filtros> = {}, lista = artigos, expandidos = new Map<string, boolean>()) {
  const pedidos: Filtros[] = [];
  const el = montarPainel(document, { artigos: lista, ativo: 'a/index.md' }, { tipo: '', estado: '', categoria: '', ...filtros }, expandidos, {
    agir: () => {},
    ir: () => {},
    filtrar: (f) => pedidos.push(f),
    alternar: () => {},
  });
  const artigosNaTela = [...el.querySelectorAll('details.meu-kit-artigo')];
  const resumos = artigosNaTela.map((a) => a.querySelector('summary')!.textContent);
  const grupos = (i: number) =>
    [...artigosNaTela[i].querySelectorAll<HTMLDetailsElement>('details.meu-kit-grupo')].map((g) => [g.querySelector('summary')!.textContent, g.open]);
  return { el, pedidos, resumos, grupos };
}

test('painel: "Erros" antes e aberto, "Melhorias" depois e recolhido; publicação só com melhorias aparece', () => {
  const { el, resumos, grupos } = painel();
  assert.deepEqual(resumos, ['a/index.md (2 erros · 1 melhoria)', 'b/index.md (0 erros · 1 melhoria)']);
  assert.deepEqual(grupos(0), [['Erros (2)', true], ['Melhorias (1)', false]]);
  assert.deepEqual(grupos(1), [['Melhorias (1)', false]]);
  assert.match(el.textContent!, /Abertos no vault: 2 erros · 2 melhorias/);
  assert.match(el.textContent!, /Abertos neste artigo: 2 erros · 1 melhoria/);
});

test('filtro por categoria combina com o filtro por tipo', () => {
  assert.deepEqual(painel({ categoria: 'erro' }).resumos, ['a/index.md (2 erros)']);
  assert.deepEqual(painel({ categoria: 'melhoria' }).grupos(0), [['Melhorias (1)', false]]);
  const combinado = painel({ categoria: 'erro', tipo: 'clareza' });
  assert.deepEqual(combinado.grupos(0), [['Erros (1)', true]]);
  assert.equal(combinado.el.querySelector('del')!.textContent, 'de a pé');

  const { el, pedidos } = painel({ tipo: 'clareza' });
  const seletor = [...el.querySelectorAll('select')].find((s) => s.options[0].textContent === 'Todas as categorias')!;
  assert.deepEqual([...seletor.options].map((o) => [o.value, o.textContent]), [['', 'Todas as categorias'], ['erro', 'Erros'], ['melhoria', 'Melhorias']]);
  seletor.value = 'melhoria';
  seletor.dispatchEvent(new window.Event('change'));
  assert.deepEqual(pedidos, [{ tipo: 'clareza', estado: '', categoria: 'melhoria' }]);
});

test('só a melhoria é marcada como melhoria, no editor e na leitura', async () => {
  const esperado = [['na loja', false], ['muito muito cedo', true], ['de a pé', false]];
  const lidas = (el: Element) => [...el.querySelectorAll('.meu-kit-revisao')].map((m) => [m.textContent, m.classList.contains('meu-kit-revisao-melhoria')]);

  const ext = extensaoDeRevisao({ marcas: async (t) => marcar(t, revisoes), dica: () => document.createElement('div') });
  const view = new EditorView({ state: EditorState.create({ doc: texto, extensions: [ext.extensao] }), parent: document.body });
  await esperar(400);
  assert.deepEqual(lidas(view.dom), esperado);
  view.destroy();

  const el = document.createElement('div');
  el.innerHTML = `<p>${texto}</p>`;
  marcarElemento(el, texto, { lineStart: 0, lineEnd: 0 }, marcar(texto, revisoes));
  assert.deepEqual(lidas(el), esperado);
});

test('o sublinhado da melhoria é pontilhado; o do erro continua ondulado', () => {
  const css = readFileSync('styles.css', 'utf8');
  assert.match(css, /\.meu-kit-revisao \{[^}]*underline wavy var\(--color-orange\)/);
  assert.match(css, /\.meu-kit-revisao-melhoria \{[^}]*underline dotted var\(--text-muted\)/);
});

test('o hover identifica a melhoria', () => {
  const el = montarPopover(document, marcar(texto, revisoes), () => {});
  const etiquetas = [...el.querySelectorAll('.meu-kit-sugestao')].map((s) => s.querySelector('.meu-kit-categoria')?.textContent);
  assert.deepEqual(etiquetas, [undefined, 'melhoria', undefined]);
});

test('aceitar, descartar e reabrir valem igual e preservam a categoria', async () => {
  for (const s of [erro, melhoria, semCategoria]) {
    let nota = texto;
    let gravado = arquivo;
    const arquivos: Arquivos = {
      lerTexto: async () => nota,
      trocar: async (_, e) => ((nota = nota.slice(0, e.de) + e.texto + nota.slice(e.ate)), true),
      lerJson: async () => gravado,
      editarJson: async (fn) => void (gravado = fn(gravado)),
    };
    const semStatus = (j: string) => j.replace(/"status(_em)?": .*/g, '');
    assert.equal((await descartar(arquivos, s)).ok, true);
    assert.equal(semStatus(gravado), semStatus(arquivo));
    assert.equal((await reabrir(arquivos, s)).ok, true);
    assert.equal(gravado, arquivo);
    assert.equal((await aceitar(arquivos, s, async () => true)).ok, true);
    assert.equal(semStatus(gravado), semStatus(arquivo));
    assert.notEqual(nota, texto);
  }
});
