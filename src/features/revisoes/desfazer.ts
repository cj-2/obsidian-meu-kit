import { invertedEffects, isolateHistory } from '@codemirror/commands';
import { StateEffect, type Extension, type Transaction } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import type { Edicao } from './edicao';
import type { Mudanca } from './registro';

interface Aceite {
  alvo: unknown;
  mudanca: Mudanca;
  /** O que a troca tirou do texto e o que pôs no lugar. */
  antes: string;
  depois: string;
}

// O aceite entra no histórico do editor junto com a troca: só o desfazer dela mexe no revisoes.json.
const aceite = StateEffect.define<Aceite>();

const inverter = ({ alvo, mudanca, antes, depois }: Aceite): Aceite => ({
  alvo,
  mudanca: { ...mudanca, de: mudanca.para, para: mudanca.de },
  antes: depois,
  depois: antes,
});

/** Troca o texto como um passo próprio do desfazer (sem juntar com a digitação). */
export function aplicar(view: EditorView, { de, ate, texto }: Edicao, alvo: unknown, mudanca: Mudanca) {
  view.dispatch({
    changes: { from: de, to: ate, insert: texto },
    effects: aceite.of({ alvo, mudanca, antes: view.state.sliceDoc(de, ate), depois: texto }),
    annotations: isolateHistory.of('full'),
    userEvent: 'input.meukit',
  });
}

/** A transação trocou mesmo o que o efeito diz? Se o texto foi substituído por fora, não. */
function trocou(tr: Transaction, { antes, depois }: Aceite) {
  let achou = false;
  tr.changes.iterChanges((de, ate, _de, _ate, inserido) => {
    achou ||= tr.startState.sliceDoc(de, ate) === antes && inserido.toString() === depois;
  });
  return achou;
}

/** Chama `aoMudar` quando um desfazer ou refazer passa por um aceite, com o estado a gravar em `para`. */
export function extensaoDeDesfazer<A>(aoMudar: (alvo: A, mudanca: Mudanca) => void): Extension {
  return [
    invertedEffects.of((tr) => tr.effects.filter((e) => e.is(aceite)).map((e) => aceite.of(inverter(e.value)))),
    EditorView.updateListener.of((u) => {
      for (const tr of u.transactions) {
        if (!(tr.isUserEvent('undo') || tr.isUserEvent('redo'))) continue;
        for (const e of tr.effects) {
          if (e.is(aceite) && trocou(tr, e.value)) aoMudar(e.value.alvo as A, e.value.mudanca);
        }
      }
    }),
  ];
}
