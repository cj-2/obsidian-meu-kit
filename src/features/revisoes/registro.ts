import { situacaoDe, type Sugestao } from './sugestoes';
import type { Plano } from './texto';

/** ISO 8601 com o fuso local e sem milissegundos, como o revisoes.py grava. */
export function isoLocal(data: Date): string {
  const min = -data.getTimezoneOffset();
  const dois = (n: number) => String(Math.trunc(n)).padStart(2, '0');
  const local = new Date(data.getTime() + min * 60_000).toISOString().slice(0, 19);
  return `${local}${min < 0 ? '-' : '+'}${dois(Math.abs(min) / 60)}:${dois(Math.abs(min) % 60)}`;
}

/** Devolve o revisoes.json com a avaliação da sugestão `s`, como o `reavaliar` faria. */
export function registrar(json: string, s: Sugestao, plano: Plano, momento: string): string {
  const dados = JSON.parse(json);
  const alvo: Sugestao | undefined = dados?.sugestoes?.find((x: Sugestao) => x.id === s.id);
  if (!alvo || alvo.trecho !== s.trecho || alvo.sugestao !== s.sugestao) {
    throw new Error(`a sugestão ${s.id} mudou ou não está mais no revisoes.json`);
  }
  alvo.situacao = situacaoDe(alvo, plano);
  alvo.avaliada_em = momento;
  if (alvo.situacao !== 'modificada') delete alvo.conclusao;
  const texto = JSON.stringify(dados, null, 2) + '\n';
  return json.includes('\r\n') ? texto.replace(/\n/g, '\r\n') : texto;
}
