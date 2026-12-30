// A cascata do styles.css contra o tema base que o CodeMirror injeta (o do Obsidian não o cobre).
import './dom';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EditorView, hoverTooltip } from '@codemirror/view';

const comHover = () => new EditorView({ parent: document.body, extensions: [hoverTooltip(() => null)] });

const estilo = document.head.appendChild(document.createElement('style'));
// as variáveis de um tema escuro, definidas onde o Obsidian as define
estilo.textContent = `body { --background-primary: rgb(30, 30, 30); --text-normal: rgb(220, 221, 222); }\n${readFileSync('styles.css', 'utf8')}`;
const FUNDO = 'rgb(30, 30, 30)';

/** O tooltip de hover como o CodeMirror o monta: um invólucro com a nossa caixa dentro. */
function tooltip(pai: HTMLElement) {
  const fora = pai.appendChild(document.createElement('div'));
  fora.className = 'cm-tooltip cm-tooltip-hover';
  const dentro = fora.appendChild(document.createElement('div'));
  dentro.className = 'meu-kit-popover cm-tooltip-section';
  return [fora, dentro];
}

test('o hover usa as cores do tema, e não o fundo claro padrão do CodeMirror', () => {
  const view = comHover();
  // dentro do editor e anexado em outro lugar do documento
  for (const pai of [view.dom, document.body]) {
    const [fora, dentro] = tooltip(pai);
    assert.equal(getComputedStyle(fora).backgroundColor, FUNDO);
    assert.equal(getComputedStyle(fora).color, 'rgb(220, 221, 222)');
    assert.equal(getComputedStyle(dentro).backgroundColor, FUNDO);
    fora.remove();
  }
  view.destroy();
});

test('tooltips que não são nossos ficam como estão', () => {
  const view = comHover();
  const alheio = view.dom.appendChild(document.createElement('div'));
  alheio.className = 'cm-tooltip';
  assert.notEqual(getComputedStyle(alheio).backgroundColor, FUNDO);
  view.destroy();
});
