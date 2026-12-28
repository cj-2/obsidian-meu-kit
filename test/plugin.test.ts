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
  'posts/a/index.md': 'fui na loja',
  'posts/a/revisoes.json': json([sugestao({ trecho: 'na loja', sugestao: 'à loja' })]),
};
const editores: unknown[] = [];
const leitores: any[] = [];
let abaDeConfiguracao: any;
const editorInfoField = StateField.define({ create: () => ({ file: nota }), update: (v) => v });

class Plugin {
  dados: unknown = null;
  app = {
    workspace: { updateOptions() {}, iterateAllLeaves() {}, on: () => ({}) },
    vault: {
      on: () => ({}),
      getFileByPath: (p: string) => (p === nota.path ? nota : null),
      read: async () => arquivos[nota.path],
      cachedRead: async () => arquivos[nota.path],
      process: async (_: unknown, fn: (d: string) => string) => (arquivos[nota.path] = fn(arquivos[nota.path])),
      adapter: {
        exists: async (p: string) => p in arquivos,
        read: async (p: string) => arquivos[p],
        process: async (p: string, fn: (d: string) => string) => (arquivos[p] = fn(arquivos[p])),
      },
    },
  };
  async loadData() { return this.dados; }
  async saveData(d: unknown) { this.dados = d; }
  addSettingTab(aba: unknown) { abaDeConfiguracao = aba; }
  addCommand() {}
  registerEvent() {}
  registerEditorExtension(e: unknown) { editores.push(e); }
  registerMarkdownPostProcessor(p: unknown) { leitores.push(p); return p; }
}

const obsidian = {
  Plugin,
  PluginSettingTab: class {},
  Setting: class {},
  Notice: class {},
  MarkdownView: class {},
  MarkdownRenderChild: class { constructor(public containerEl: unknown) {} },
  MarkdownPreviewRenderer: { unregisterPostProcessor: (p: unknown) => leitores.splice(leitores.indexOf(p), 1) },
  editorInfoField,
};

test('o plugin montado marca no editor e na leitura, corrige e desliga o módulo', async () => {
  const carregar = (Module as any)._load;
  (Module as any)._load = function (nome: string, ...resto: unknown[]) {
    return nome === 'obsidian' ? obsidian : carregar.call(this, nome, ...resto);
  };
  // o bundle precisa da mesma cópia do CodeMirror que o teste
  const Principal = require(resolve('dist/main.js')).default;
  const plugin = new Principal();
  await plugin.onload();
  assert.equal(leitores.length, 1);

  const view = new EditorView({
    state: EditorState.create({ doc: arquivos[nota.path], extensions: [editorInfoField, editores[0] as never] }),
    parent: document.body,
  });
  await esperar(400);
  assert.equal(view.dom.querySelector('.meu-kit-revisao')?.textContent, 'na loja');
  view.destroy();

  const el = document.createElement('div');
  el.innerHTML = '<p>fui na loja</p>';
  document.body.append(el);
  await leitores[0](el, { sourcePath: nota.path, addChild() {}, getSectionInfo: () => ({ text: arquivos[nota.path], lineStart: 0, lineEnd: 0 }) });
  el.querySelector('mark')!.dispatchEvent(new window.MouseEvent('mouseenter'));
  document.querySelector<HTMLButtonElement>('.meu-kit-popover button')!.click();
  await esperar(100);
  assert.equal(arquivos[nota.path], 'fui à loja');
  assert.equal(JSON.parse(arquivos['posts/a/revisoes.json']).sugestoes[0].situacao, 'aceita');

  await plugin.alternarModulo('revisoes', false);
  assert.equal(leitores.length, 0);
  assert.ok(abaDeConfiguracao);
});
