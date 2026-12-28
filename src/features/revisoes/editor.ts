import { StateEffect, type Extension } from '@codemirror/state';
import { Decoration, EditorView, hoverTooltip, ViewPlugin, type DecorationSet, type Tooltip, type ViewUpdate } from '@codemirror/view';
import type { Marca } from './sugestoes';

export interface Fonte {
  marcas(texto: string, view: EditorView): Promise<Marca[]>;
  dica(view: EditorView, marcas: Marca[]): HTMLElement;
}

/** Marcas e dica ao passar o mouse, no modo fonte e no live preview. */
export function extensaoDeRevisao(fonte: Fonte) {
  const recarregar = StateEffect.define<null>();
  const prontas = StateEffect.define<Marca[]>();

  const plugin = ViewPlugin.fromClass(
    class {
      marcas: Marca[] = [];
      decoracoes: DecorationSet = Decoration.none;
      private espera: ReturnType<typeof setTimeout> | undefined;
      private vivo = true;

      constructor(private view: EditorView) {
        this.agendar(0);
      }

      update(u: ViewUpdate) {
        for (const e of u.transactions.flatMap((t) => [...t.effects])) {
          if (e.is(prontas)) this.pintar(e.value);
          if (e.is(recarregar)) this.agendar(0);
        }
        if (u.docChanged) {
          // as posições antigas não valem mais: some a dica até recalcular
          this.marcas = [];
          this.decoracoes = this.decoracoes.map(u.changes);
          this.agendar(200);
        }
      }

      destroy() {
        this.vivo = false;
        clearTimeout(this.espera);
      }

      private pintar(marcas: Marca[]) {
        this.marcas = marcas;
        this.decoracoes = Decoration.set(
          marcas.map((m) =>
            Decoration.mark({ class: m.bloqueio ? 'meu-kit-revisao meu-kit-revisao-bloqueada' : 'meu-kit-revisao' }).range(m.de, m.ate),
          ),
          true,
        );
      }

      private agendar(ms: number) {
        clearTimeout(this.espera);
        this.espera = setTimeout(async () => {
          const doc = this.view.state.doc;
          const marcas = await fonte.marcas(doc.toString(), this.view);
          if (this.vivo && this.view.state.doc === doc) this.view.dispatch({ effects: prontas.of(marcas) });
        }, ms);
      }
    },
    { decorations: (v) => v.decoracoes },
  );

  function dicaEm(view: EditorView, pos: number): Tooltip | null {
    const marcas = view.plugin(plugin)?.marcas.filter((m) => pos >= m.de && pos <= m.ate) ?? [];
    if (!marcas.length) return null;
    return {
      pos: Math.min(...marcas.map((m) => m.de)),
      end: Math.max(...marcas.map((m) => m.ate)),
      above: false,
      create: () => ({ dom: fonte.dica(view, marcas) }),
    };
  }

  const extensao: Extension = [plugin, hoverTooltip((view, pos) => dicaEm(view, pos), { hoverTime: 200 })];
  return { extensao, dicaEm, recarregar };
}
