import { StateEffect, StateField, type EditorState, type Extension, type Range } from '@codemirror/state';
import { Decoration, EditorView, WidgetType, type DecorationSet } from '@codemirror/view';
import { acharCarrosseis, type Carrossel } from './blocos';

export interface Fonte {
  /** Live preview (no modo fonte nada muda). */
  aoVivo(state: EditorState): boolean;
  /** Muda quando as imagens precisam ser achadas de novo. */
  chave(state: EditorState): string;
  desenhar(c: Carrossel, state: EditorState): HTMLElement;
}

class Widget extends WidgetType {
  constructor(private id: string, private montar: () => HTMLElement) {
    super();
  }

  eq(outro: Widget) {
    return outro.id === this.id;
  }

  toDOM(view: EditorView) {
    const caixa = view.dom.ownerDocument.createElement('div');
    caixa.className = 'meu-kit-carrossel-bloco';
    caixa.appendChild(this.montar());
    // clicar fora dos botões leva o cursor ao bloco, e o fonte aparece
    caixa.addEventListener('click', (e) => {
      if ((e.target as Element).closest('button')) return;
      view.dispatch({ selection: { anchor: view.posAtDOM(caixa) } });
      view.focus();
    });
    return caixa;
  }

  ignoreEvent() {
    return true;
  }
}

function semFechamento() {
  const el = document.createElement('div');
  el.className = 'meu-kit-carrossel-erro';
  el.textContent = 'Carrossel sem fechamento: falta {{< /carrossel >}}';
  return el;
}

/** O carrossel no live preview. Decorações de bloco precisam vir de um StateField. */
export function extensaoDoCarrossel(fonte: Fonte) {
  const recarregar = StateEffect.define<null>();

  function decorar(state: EditorState): DecorationSet {
    if (!fonte.aoVivo(state)) return Decoration.none;
    const decoracoes: Range<Decoration>[] = [];
    for (const c of acharCarrosseis(state.doc.toString())) {
      if (!c.fechado) {
        decoracoes.push(Decoration.widget({ widget: new Widget('sem-fechamento', semFechamento), block: true, side: 1 }).range(c.ate));
        continue;
      }
      if (!c.imagens.length) continue;
      const cursorDentro = state.selection.ranges.some((r) => r.from <= c.ate && r.to >= c.de);
      if (c.limpo && cursorDentro) continue;
      const widget = new Widget(JSON.stringify([fonte.chave(state), c.titulo, c.imagens]), () => fonte.desenhar(c, state));
      decoracoes.push(
        c.limpo
          ? Decoration.replace({ widget, block: true }).range(c.de, c.ate)
          : // há texto no bloco (pode ter sugestão de revisão): fica o fonte, e o carrossel vai abaixo
            Decoration.widget({ widget, block: true, side: 1 }).range(c.ate),
      );
    }
    return Decoration.set(decoracoes, true);
  }

  const campo = StateField.define<DecorationSet>({
    create: decorar,
    update(antes, tr) {
      const mudou =
        tr.docChanged ||
        tr.selection ||
        tr.effects.some((e) => e.is(recarregar)) ||
        fonte.aoVivo(tr.state) !== fonte.aoVivo(tr.startState) ||
        fonte.chave(tr.state) !== fonte.chave(tr.startState);
      return mudou ? decorar(tr.state) : antes;
    },
    provide: (f) => EditorView.decorations.from(f),
  });

  const extensao: Extension = [campo];
  return { extensao, recarregar };
}
