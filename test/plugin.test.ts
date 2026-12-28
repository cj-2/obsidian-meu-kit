// Fumaça do plugin montado (dist/main.js) num Obsidian de mentira.
import { esperar } from './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module from 'node:module';
import { resolve } from 'node:path';
import { EditorState, StateField } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { json, sugestao } from './apoio';

const nota = { path: 'posts/a/index.md', name: 'index.md' };
const arquivos: Record<string, string> = {
  'posts/a/index.md': 'fui na loja e na casa',
  'posts/a/revisoes.json': json([
    sugestao({ trecho: 'na loja', sugestao: 'à loja' }),
    sugestao({ id: 's2', trecho: 'na casa', sugestao: 'à casa' }),
  ]),
};
const status = (i: number) => JSON.parse(arquivos['posts/a/revisoes.json']).sugestoes[i].status;

const editores: unknown[] = [];
const leitores: any[] = [];
const vistas = new Map<string, (folha: unknown) => any>();
const comandos = new Map<string, any>();
const folhas: any[] = [];
const barraLateral: any = {
  view: null,
  async setViewState({ type }: { type: string }) {
    this.view = vistas.get(type)!(this);
    folhas.push(this);
    await this.view.onOpen();
  },
};
const editor = {
  getValue: () => arquivos[nota.path],
  offsetToPos: (n: number) => ({ line: 0, ch: n }),
  replaceRange: (novo: string, de: { ch: number }, ate: { ch: number }) => {
    arquivos[nota.path] = arquivos[nota.path].slice(0, de.ch) + novo + arquivos[nota.path].slice(ate.ch);
  },
};
let modo = 'source';
class MarkdownView {
  file = nota;
  editor = editor;
  previewMode = { rerender() {} };
  getMode = () => modo;
}
const folhaDaNota = {
  view: new MarkdownView(),
  getViewState: () => ({ type: 'markdown', state: { mode: modo } }),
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
      on: () => ({}),
      getActiveFile: () => nota,
      getLeavesOfType: (t: string) => (t === 'markdown' ? [folhaDaNota] : folhas),
      getRightLeaf: () => barraLateral,
      revealLeaf: async () => {},
      detachLeavesOfType: () => folhas.splice(0),
    },
    vault: {
      on: () => ({}),
      getFileByPath: (p: string) => (p === nota.path ? nota : null),
      getMarkdownFiles: () => [nota],
      cachedRead: async () => arquivos[nota.path],
      adapter: {
        exists: async (p: string) => p in arquivos,
        read: async (p: string) => arquivos[p],
        process: async (p: string, fn: (d: string) => string) => (arquivos[p] = fn(arquivos[p])),
      },
    },
  };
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
};

test('o plugin montado marca, decide pelo hover, pela leitura e pelo painel, e desliga', async () => {
  const carregar = (Module as any)._load;
  (Module as any)._load = function (nome: string, ...resto: unknown[]) {
    return nome === 'obsidian' ? obsidian : carregar.call(this, nome, ...resto);
  };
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

  // painel: aceitar e reabrir
  comandos.get('abrir-painel-de-revisoes').checkCallback(false);
  await esperar(100);
  const painel = () => barraLateral.view.contentEl as HTMLElement;
  const botao = (nome: string) => [...painel().querySelectorAll('button')].find((b) => b.textContent === nome)!;
  assert.match(painel().textContent!, /1 nesta nota, 1 no vault/);
  botao('Aceitar').click();
  await esperar(100);
  assert.equal(arquivos[nota.path], 'fui na loja e à casa');
  assert.equal(status(1), 'aceita');
  [...painel().querySelectorAll('button')].filter((b) => b.textContent === 'Reabrir').at(-1)!.click(); // a descartada
  await esperar(100);
  assert.equal(status(0), 'aberta');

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

  await plugin.alternarModulo('revisoes', false);
  assert.equal(leitores.length, 0);
  assert.equal(folhas.length, 0);
  await plugin.alternarModulo('revisoes', true);
});
