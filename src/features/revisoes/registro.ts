import { lerRevisoes, type Sugestao } from './sugestoes';

export interface Estado {
  status: string;
  status_em: string | null;
}

/** Uma gravação de status que dá para desfazer. */
export interface Mudanca {
  sugestao: Sugestao;
  de: Estado;
  para: Estado;
}

/** A data local do dono, AAAA-MM-DD. */
export function dataLocal(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

/** A sugestão `mostrada` como está no arquivo agora; erro se mudou ou se o status não é um dos `de`. */
export function conferir(json: string, mostrada: Sugestao, de: string[]): Sugestao {
  const atual = lerRevisoes(json).sugestoes.find((s) => s.id === mostrada.id);
  if (!atual || atual.trecho !== mostrada.trecho || atual.sugestao !== mostrada.sugestao || atual.ocorrencia !== mostrada.ocorrencia) {
    throw new Error(`A sugestão ${mostrada.id} mudou ou não está mais no revisoes.json.`);
  }
  if (!de.includes(atual.status ?? '')) throw new Error(`A sugestão ${mostrada.id} agora está como "${atual.status}".`);
  return atual;
}

/** Devolve o revisoes.json com o novo status; só `status` e `status_em` mudam. */
export function mudarStatus(json: string, mostrada: Sugestao, de: string[], para: string, data: string | null): string {
  conferir(json, mostrada, de);
  const dados = JSON.parse(json);
  const alvo: Sugestao = dados.sugestoes.find((s: Sugestao) => s.id === mostrada.id);
  alvo.status = para;
  alvo.status_em = data;
  const texto = JSON.stringify(dados, null, 2) + '\n';
  return json.includes('\r\n') ? texto.replace(/\n/g, '\r\n') : texto;
}

/** Leva o revisoes.json de `de` para `para`; null se já está em `para`. Erro se está em um terceiro estado. */
export function reverter(json: string, mostrada: Sugestao, de: Estado, para: Estado): string | null {
  const atual = conferir(json, mostrada, [de.status, para.status]);
  return atual.status === para.status ? null : mudarStatus(json, mostrada, [de.status], para.status, para.status_em);
}
