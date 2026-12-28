import type { Sugestao } from '../src/features/revisoes/sugestoes';

export const sugestao = (s: Partial<Sugestao> & { trecho: string; sugestao: string }): Sugestao => ({
  id: 's1',
  motivo: '',
  tipo: '',
  validacao: { decisao: 'mantida', nota: '', em: '2026-01-01' },
  status: 'aberta',
  status_em: null,
  ...s,
});

/** Um revisoes.json escrito como o revisoes.py escreve. */
export const json = (sugestoes: Sugestao[], extra: object = {}) =>
  JSON.stringify({ versao: 2, revisado_hash: 'abc', sugestoes, ...extra }, null, 2) + '\n';
