// Fumaça do plugin montado (dist/main.js) num Obsidian de mentira.
import { esperar } from './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module from 'node:module';
import { resolve } from 'node:path';
import { EditorState, StateField } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { history, redo, undo } from '@codemirror/commands';
import { json, sugestao } from './apoio';

const nota = { path: 'posts/a/index.md', name: 'index.md' };
const outra = { path: 'posts/b/index.md', name: 'index.md' };
const notas = [nota, outra];
const arquivos: Record<string, string> = {
  'posts/a/index.md': 'fui na loja e na casa',
  'posts/a/revisoes.json': json([
    sugestao({ trecho: 'na loja', sugestao: 'à loja' }),
    sugestao({ id: 's2', trecho: 'na casa', sugestao: 'à casa' }),
  ]),
  'posts/b/index.md': 'um texto\ncom o mato alto',
  'posts/b/revisoes.json': json([sugestao({ id: 'b1', trecho: 'o mato', sugestao: 'o matagal' })]),
};
const datas: Record<string, number> = {};
let ativa = nota;
const eventos = new Map<string, (...a: any[]) => void>();
const intervalos: (() => unknown)[] = [];
const prontos: (() => unknown)[] = [];
const aoFicarPronto = () => Promise.all(prontos.splice(0).map((fn) => fn()));
// como no Obsidian, vários módulos ouvem o mesmo evento
const ouvir = (nome: string, fn: (...a: any[]) => void) => {
  const antes = eventos.get(nome);
  eventos.set(nome, antes ? (...a) => (antes(...a), fn(...a)) : fn);
};
const status = (i: number) => JSON.parse(arquivos['posts/a/revisoes.json']).sugestoes[i].status;

const editores: unknown[] = [];
const leitores: any[] = [];
const vistas = new Map<string, (folha: unknown) => any>();
const comandos = new Map<string, any>();
const folhas: any[] = [];
const barraLateral: any = {
  view: null,
  tabHeaderEl: document.createElement('div'),
  async setViewState({ type }: { type: string }) {
    this.view = vistas.get(type)!(this);
    folhas.push(this);
    await this.view.onOpen();
  },
};
const selecoes: unknown[] = [];
let aberta = nota; // a nota que está na única aba de edição
let cm: EditorView | undefined; // o CodeMirror da aba, quando o teste precisa de um de verdade
let focos = 0;
const editor = {
  get cm() { return cm; },
  getValue: () => arquivos[aberta.path],
  offsetToPos: (n: number) => ({ line: 0, ch: n }),
  replaceRange: (novo: string, de: { ch: number }, ate: { ch: number }) => {
    arquivos[aberta.path] = arquivos[aberta.path].slice(0, de.ch) + novo + arquivos[aberta.path].slice(ate.ch);
  },
  setSelection: (de: { ch: number }, ate: { ch: number }) => selecoes.push([aberta.path, arquivos[aberta.path].slice(de.ch, ate.ch)]),
  scrollIntoView: () => {},
  focus: () => void focos++,
};
let modo = 'source';
let releituras = 0;
class MarkdownView {
  get file() { return aberta; }
  editor = editor;
  previewMode = { rerender: () => void releituras++ };
  getMode = () => modo;
}
const folhaDaNota = {
  view: new MarkdownView(),
  getViewState: () => ({ type: 'markdown', state: { mode: modo, file: aberta.path } }),
  loadIfDeferred: async () => {},
  setViewState: async (v: { state: { mode: string } }) => void (modo = v.state.mode),
};
class Modal {
  contentEl = document.body.appendChild(document.createElement('div'));
  constructor(public app: unknown) {}
  open() { (this as any).onOpen(); }
  close() { (this as any).onClose(); this.contentEl.remove(); }
}
const editorInfoField = StateField.define({ create: () => ({ file: nota, editor }), update: (v) => v });

class Plugin {
  dados: unknown = null;
  app = {
    workspace: {
      updateOptions() {},
      iterateAllLeaves: (fn: (f: unknown) => void) => fn(folhaDaNota),
      on: (nome: string, fn: () => void) => void ouvir(nome, fn),
      onLayoutReady: (fn: () => unknown) => void prontos.push(fn),
      ensureSideLeaf: async (type: string) => {
        if (!folhas.length) await barraLateral.setViewState({ type });
        return barraLateral;
      },
      getLeaf: () => ({
        openFile: async (f: typeof nota, o: { state: { mode: string } }) => {
          aberta = ativa = f;
          modo = o.state.mode;
        },
      }),
      getActiveFile: () => ativa,
      getMostRecentLeaf: () => folhaDaNota,
      getLeavesOfType: (t: string) => (t === 'markdown' ? [folhaDaNota] : folhas),
      getRightLeaf: () => barraLateral,
      revealLeaf: async () => {},
      detachLeavesOfType: () => folhas.splice(0),
    },
    vault: {
      on: (nome: string, fn: () => void) => void ouvir(`vault:${nome}`, fn),
      getFileByPath: (p: string) => notas.find((n) => n.path === p) ?? (p.endsWith('.png') && p in arquivos ? { path: p } : null),
      getResourcePath: (f: { path: string }) => `app://${f.path}`,
      getMarkdownFiles: () => notas,
      cachedRead: async (f: typeof nota) => arquivos[f.path],
      adapter: {
        stat: async (p: string) => (p in arquivos ? { mtime: datas[p] ?? 0, size: arquivos[p].length } : null),
        exists: async (p: string) => p in arquivos,
        read: async (p: string) => arquivos[p],
        process: async (p: string, fn: (d: string) => string) => (arquivos[p] = fn(arquivos[p])),
      },
    },
    metadataCache: {
      on: () => ({}),
      getFirstLinkpathDest: () => null,
      getFileCache: (f: typeof nota) => (f === outra ? { frontmatter: { title: 'O outro', draft: true } } : null),
    },
  };
  registerInterval(id: number) { return id; }
  addStatusBarItem() { return document.body.appendChild(document.createElement('div')); }
  async loadData() { return this.dados; }
  async saveData(d: unknown) { this.dados = d; }
  addSettingTab() {}
  addCommand(c: { id: string }) { comandos.set(c.id, c); }
  registerEvent() {}
  registerView(tipo: string, fabrica: (f: unknown) => unknown) {
    assert.ok(!vistas.has(tipo), 'o Obsidian não deixa registrar a mesma view duas vezes');
    vistas.set(tipo, fabrica);
  }
  registerEditorExtension(e: unknown) { editores.push(e); }
  registerMarkdownPostProcessor(p: unknown) { leitores.push(p); return p; }
}

const obsidian = {
  Plugin,
  MarkdownView,
  PluginSettingTab: class {},
  Setting: class {},
  Notice: class {},
  Modal,
  ItemView: class {
    contentEl = document.body.appendChild(document.createElement('div'));
    constructor(public leaf: unknown) {}
  },
  MarkdownRenderChild: class { constructor(public containerEl: unknown) {} },
  MarkdownPreviewRenderer: { unregisterPostProcessor: (p: unknown) => leitores.splice(leitores.indexOf(p), 1) },
  editorInfoField,
  editorLivePreviewField: StateField.define({ create: () => true, update: (v) => v }),
};

test('o plugin montado marca, decide pelo hover, pela leitura e pelo painel, e desliga', async () => {
  const carregar = (Module as any)._load;
  (Module as any)._load = function (nome: string, ...resto: unknown[]) {
    return nome === 'obsidian' ? obsidian : carregar.call(this, nome, ...resto);
  };
  window.setInterval = ((fn: () => unknown) => intervalos.push(fn)) as never;
  window.clearInterval = ((id: number) => void (intervalos[id - 1] = () => {})) as never;
  const Principal = require(resolve('dist/main.js')).default;
  const plugin = new Principal();
  await plugin.onload();

  const view = new EditorView({
    state: EditorState.create({ doc: arquivos[nota.path], extensions: [editorInfoField, editores[0] as never] }),
    parent: document.body,
  });
  await esperar(400);
  assert.equal(view.dom.querySelectorAll('.meu-kit-revisao').length, 2);
  view.destroy();

  // modo de leitura: descartar
  const el = document.createElement('div');
  el.innerHTML = '<p>fui na loja e na casa</p>';
  document.body.append(el);
  await leitores[0](el, { sourcePath: nota.path, addChild() {}, getSectionInfo: () => ({ text: arquivos[nota.path], lineStart: 0, lineEnd: 0 }) });
  el.querySelector('mark')!.dispatchEvent(new window.MouseEvent('mouseenter'));
  document.querySelectorAll<HTMLButtonElement>('.meu-kit-popover button')[1].click();
  await esperar(100);
  assert.equal(status(0), 'descartada');
  assert.equal(arquivos[nota.path], 'fui na loja e na casa');

  // barra lateral: a aba nasce sozinha, sem focar, já com o contador (artigo/vault)
  assert.equal(folhas.length, 0);
  await aoFicarPronto();
  await esperar(100);
  assert.equal(folhas.length, 1);
  const contador = () => barraLateral.tabHeaderEl.dataset.meuKitContador;
  assert.equal(contador(), '1/2');
  // o mesmo número na barra de status, embaixo
  const barra = () => document.querySelector<HTMLElement>('.meu-kit-barra')!;
  assert.equal(barra().textContent, 'Abertos aqui: 1 erro | no vault: 2');

  // o JSON muda por fora, sem evento do vault: a conferência periódica percebe
  const original = arquivos['posts/b/revisoes.json'];
  await intervalos[0]();
  arquivos['posts/b/revisoes.json'] = json([]);
  datas['posts/b/revisoes.json'] = 1;
  await intervalos[0]();
  await esperar(100);
  assert.equal(contador(), '1/1');
  arquivos['posts/b/revisoes.json'] = original;
  eventos.get('vault:modify')!({ path: 'posts/b/revisoes.json' });
  await esperar(100);
  assert.equal(contador(), '1/2');

  // sem a aba na barra lateral, o de baixo continua contando; clicar nele abre o painel
  folhas.splice(0);
  eventos.get('vault:modify')!({ path: 'posts/b/revisoes.json' });
  await esperar(100);
  assert.equal(barra().textContent, 'Abertos aqui: 1 erro | no vault: 2');
  barra().click();
  await esperar(100);
  assert.equal(folhas.length, 1);

  // painel: aceitar e reabrir
  comandos.get('abrir-painel-de-revisoes').checkCallback(false);
  await esperar(100);
  const painel = () => barraLateral.view.contentEl as HTMLElement;
  const botao = (nome: string) => [...painel().querySelectorAll('button')].find((b) => b.textContent === nome)!;
  assert.match(painel().textContent!, /Abertos no vault: 2 errosAbertos neste artigo: 1 erro/);
  assert.match(painel().textContent!, /O outro \(1 erro\)/);
  assert.equal(painel().querySelector('.meu-kit-draft')!.textContent, 'draft');
  botao('Aceitar').click();
  await esperar(100);
  assert.equal(arquivos[nota.path], 'fui na loja e à casa');
  assert.equal(status(1), 'aceita');
  assert.equal(contador(), '0/1');
  // o que o próprio plugin gravou não conta como mudança de fora (redesenharia a leitura de novo)
  const antes = releituras;
  await intervalos[0]();
  assert.equal(releituras, antes);
  [...painel().querySelectorAll('button')].filter((b) => b.textContent === 'Reabrir').at(-1)!.click(); // a descartada
  await esperar(100);
  assert.equal(status(0), 'aberta');
  assert.equal(contador(), '1/2');

  // clicar num erro de outro artigo abre o artigo no trecho
  modo = 'preview';
  [...painel().querySelectorAll('details')].find((d) => d.textContent!.startsWith('O outro'))!.querySelector<HTMLElement>('.meu-kit-ir')!.click();
  await esperar(100);
  assert.equal(aberta, outra);
  assert.equal(modo, 'source');
  assert.deepEqual(selecoes.at(-1), ['posts/b/index.md', 'o mato']);
  eventos.get('active-leaf-change')!(folhaDaNota);
  await esperar(100);
  assert.equal(contador(), '1/2');
  assert.match(painel().querySelector('details summary')!.textContent!, /O outro/);
  // aceitar, pelo painel, um erro de um artigo que não está aberto: abre o artigo e troca o texto
  aberta = ativa = nota;
  eventos.get('active-leaf-change')!(folhaDaNota);
  await esperar(100);
  [...painel().querySelectorAll('details')].find((d) => d.textContent!.startsWith('O outro'))!.querySelector('button')!.click();
  await esperar(100);
  assert.equal(arquivos['posts/b/index.md'], 'um texto\ncom o matagal alto');
  assert.equal(arquivos['posts/a/index.md'], 'fui na loja e à casa');
  assert.equal(contador(), '0/1'); // o outro virou o aberto
  aberta = ativa = nota;
  delete arquivos['posts/b/revisoes.json'];

  // em modo de leitura, aceitar passa a nota para a edição; troca duvidosa pergunta antes
  arquivos[nota.path] = 'um de **mais** aqui';
  arquivos['posts/a/revisoes.json'] = json([sugestao({ id: 's3', trecho: 'de mais', sugestao: 'demasiado' })]);
  comandos.get('recarregar-revisoes').checkCallback(false);
  await esperar(100);
  const responder = async (botaoDaJanela: string) => {
    botao('Aceitar').click();
    await esperar(100);
    [...document.querySelectorAll<HTMLButtonElement>('.meu-kit-confirmacao button')].find((b) => b.textContent === botaoDaJanela)!.click();
    await esperar(100);
  };
  modo = 'preview';
  await responder('Cancelar');
  assert.equal(arquivos[nota.path], 'um de **mais** aqui');
  assert.equal(status(0), 'aberta');
  await responder('Trocar mesmo assim');
  assert.equal(modo, 'source');
  assert.equal(arquivos[nota.path], 'um demasiado aqui');
  assert.equal(status(0), 'aceita');

  // aceitar com o editor de verdade: Ctrl+Z desfaz o texto e o registro; refazer reaplica os dois
  aberta = ativa = nota;
  modo = 'source';
  arquivos[nota.path] = 'fui na loja';
  arquivos['posts/a/revisoes.json'] = json([sugestao({ trecho: 'na loja', sugestao: 'à loja' })]);
  const antesDeAceitar = arquivos['posts/a/revisoes.json'];
  cm = new EditorView({
    state: EditorState.create({
      doc: arquivos[nota.path],
      extensions: [history(), editorInfoField, editores[0] as never, EditorView.updateListener.of((u) => void (arquivos[nota.path] = u.state.doc.toString()))],
    }),
    parent: document.body,
  });
  comandos.get('recarregar-revisoes').checkCallback(false);
  await esperar(100);
  const focosAntes = focos;
  botao('Aceitar').click();
  await esperar(100);
  assert.equal(arquivos[nota.path], 'fui à loja');
  assert.equal(status(0), 'aceita');
  assert.ok(focos > focosAntes, 'o foco vai para o editor, senão o Ctrl+Z cai no painel');
  const comAceite = arquivos['posts/a/revisoes.json'];
  undo(cm);
  await esperar(100);
  assert.equal(arquivos[nota.path], 'fui na loja');
  assert.equal(arquivos['posts/a/revisoes.json'], antesDeAceitar);
  redo(cm);
  await esperar(100);
  assert.equal(arquivos[nota.path], 'fui à loja');
  assert.equal(arquivos['posts/a/revisoes.json'], comAceite);
  undo(cm); // ida e volta sem esperar: as gravações saem na ordem
  redo(cm);
  await esperar(100);
  assert.equal(arquivos['posts/a/revisoes.json'], comAceite);
  cm.dispatch({ changes: { from: 0, insert: 'eu ' }, userEvent: 'input.type' });
  undo(cm); // desfaz só a digitação
  await esperar(100);
  assert.equal(arquivos['posts/a/revisoes.json'], comAceite);
  cm.destroy();
  cm = undefined;

  // carrossel, ligado junto: na leitura e no live preview, com as imagens da pasta da nota
  const comCarrossel = 'oi\n\n{{< carrossel titulo="Fotos" >}}\n![a](./img/a.png "legenda")\n![b](./img/b.png)\n{{< /carrossel >}}';
  arquivos['posts/a/img/a.png'] = 'png';
  const secaoDoCarrossel = document.createElement('div');
  secaoDoCarrossel.innerHTML = '<p>{{&lt; carrossel &gt;}}</p>';
  await leitores[1](secaoDoCarrossel, { sourcePath: nota.path, getSectionInfo: () => ({ text: comCarrossel, lineStart: 2, lineEnd: 5 }) });
  assert.ok(secaoDoCarrossel.classList.contains('meu-kit-carrossel-fonte'));
  assert.equal(secaoDoCarrossel.querySelector('img')!.getAttribute('src'), 'app://posts/a/img/a.png');
  assert.match(secaoDoCarrossel.textContent!, /Imagem não encontrada: \.\/img\/b\.png/);
  cm = new EditorView({
    state: EditorState.create({ doc: comCarrossel, extensions: [editorInfoField, obsidian.editorLivePreviewField, editores[1] as never] }),
    parent: document.body,
  });
  assert.equal(cm.dom.querySelectorAll('.meu-kit-carrossel img').length, 1);
  arquivos['posts/a/img/b.png'] = 'png';
  eventos.get('vault:create')!({ path: 'posts/a/img/b.png' });
  assert.equal(cm.dom.querySelectorAll('.meu-kit-carrossel img').length, 2);
  assert.equal(cm.state.doc.toString(), comCarrossel);
  cm.destroy();
  cm = undefined;

  await plugin.alternarModulo('revisoes', false);
  assert.equal(leitores.length, 1);
  assert.equal(folhas.length, 0);
  await plugin.alternarModulo('carrossel', false);
  assert.equal(leitores.length, 0);
  assert.equal((editores[1] as unknown[]).length, 0);
  assert.equal(barra(), null);
  await plugin.alternarModulo('revisoes', true);
  await plugin.alternarModulo('revisoes', false);
});
