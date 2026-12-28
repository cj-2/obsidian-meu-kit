import type { Sugestao } from '../src/features/revisoes/sugestoes';

export const sugestao = (s: Partial<Sugestao> & { trecho: string; sugestao: string }): Sugestao => ({ id: 's1', ...s });

export const json = (sugestoes: Sugestao[], extra: object = {}) =>
  JSON.stringify({ versao: 1, sugestoes, ...extra }, null, 2) + '\n';
