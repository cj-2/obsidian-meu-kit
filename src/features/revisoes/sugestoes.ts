import { normalizar, planificar, type Plano } from './texto';

/** Formato do revisoes.json do blog; campos desconhecidos são preservados na gravação. */
export interface Sugestao {
  id: string;
  trecho: string;
  sugestao: string;
  tipo?: string;
  motivo?: string;
  ocorrencia?: number;
  criada_em?: string;
  situacao?: string;
  avaliada_em?: string;
  conferencia?: { veredito?: string; comentario?: string; original?: string };
  conclusao?: unknown;
}

export interface Revisoes {
  sugestoes: Sugestao[];
  rodadas: { hash?: string; ids?: string[] }[];
}

export type Situacao = 'aberta' | 'aceita' | 'modificada';

export interface Marca {
  sugestao: Sugestao;
  /** Posição no texto plano. */
  inicio: number;
  /** Intervalo no Markdown (pode conter marcação no meio). */
  de: number;
  ate: number;
  /** Se presente, o trecho é marcado mas não pode ser corrigido pelo plugin. */
  bloqueio?: string;
}

export function lerRevisoes(json: string): Revisoes {
  const dados = JSON.parse(json);
  if (!Array.isArray(dados?.sugestoes)) throw new Error("o revisoes.json precisa da lista 'sugestoes'");
  const ids = new Set<string>();
  for (const s of dados.sugestoes) {
    if (![s?.id, s?.trecho, s?.sugestao].every((v) => typeof v === 'string' && v.trim())) {
      throw new Error(`sugestão sem 'id', 'trecho' ou 'sugestao': ${JSON.stringify(s)}`);
    }
    if (ids.has(s.id)) throw new Error(`id repetido no revisoes.json: ${s.id}`);
    ids.add(s.id);
  }
  return { sugestoes: dados.sugestoes, rodadas: Array.isArray(dados.rodadas) ? dados.rodadas : [] };
}

/** Mesma regra do revisoes.py (`situacao_de`) e da tela do blog. */
export function situacaoDe(s: Sugestao, plano: Plano): Situacao {
  if (plano.texto.includes(normalizar(s.trecho))) return 'aberta';
  return plano.texto.includes(normalizar(s.sugestao)) ? 'aceita' : 'modificada';
}

/** As opções de correção: a sugestão e, se a segunda leitura a ajustou, a original. */
export function opcoesDe(s: Sugestao): string[] {
  const opcoes = [s.sugestao, s.conferencia?.original ?? ''].map(normalizar);
  return [...new Set(opcoes)].filter((o) => o && o !== normalizar(s.trecho));
}

/** Posições de cada repetição (sem sobreposição), como o localizarTrecho do blog. */
export function ocorrencias(texto: string, trecho: string): number[] {
  const posicoes: number[] = [];
  if (!trecho) return posicoes;
  for (let i = texto.indexOf(trecho); i !== -1; i = texto.indexOf(trecho, i + trecho.length)) posicoes.push(i);
  return posicoes;
}

/** O texto em volta de `inicio` já é a sugestão? (ex.: trecho "fim", sugestão "fim.", texto "fim.") */
function jaAplicada(texto: string, inicio: number, trecho: string, sugestao: string): boolean {
  for (let k = sugestao.indexOf(trecho); k !== -1; k = sugestao.indexOf(trecho, k + 1)) {
    if (inicio >= k && texto.startsWith(sugestao, inicio - k)) return true;
  }
  return false;
}

const LETRA = /[\p{L}\p{N}]/u;
const meioDePalavra = (texto: string, i: number) => LETRA.test(texto[i - 1] ?? '') && LETRA.test(texto[i] ?? '');

/** As sugestões abertas que dá para apontar no texto. `hashes`: os do texto atual (`hashesDe`). */
export function marcar(markdown: string, revisoes: Revisoes, hashes: string[]): Marca[] {
  const plano = planificar(markdown);
  const marcas: Marca[] = [];
  for (const s of revisoes.sugestoes) {
    const trecho = normalizar(s.trecho);
    const achadas = ocorrencias(plano.texto, trecho);
    const inicio = achadas[(s.ocorrencia ?? 1) - 1];
    if (inicio === undefined || jaAplicada(plano.texto, inicio, trecho, normalizar(s.sugestao))) continue;
    const fim = inicio + trecho.length;
    let bloqueio: string | undefined;
    if (s.ocorrencia === undefined && achadas.length > 1) {
      bloqueio = `O trecho aparece ${achadas.length} vezes e a sugestão não diz qual. Corrija à mão.`;
    } else if (s.ocorrencia !== undefined && !revisoes.rodadas.some((r) => r.ids?.includes(s.id) && hashes.includes(r.hash ?? ''))) {
      bloqueio = 'Trecho repetido e o texto mudou desde a revisão: não dá para garantir qual é. Corrija à mão.';
    } else if (meioDePalavra(plano.texto, inicio) || meioDePalavra(plano.texto, fim)) {
      bloqueio = 'O trecho só aparece no meio de uma palavra. Corrija à mão.';
    }
    marcas.push({ sugestao: s, inicio, de: plano.mapa[inicio], ate: plano.mapa[fim - 1] + 1, bloqueio });
  }
  return marcas;
}

/** O hash do revisoes.py (sha256 do arquivo, 12 caracteres), para o texto com LF e com CRLF. */
export async function hashesDe(markdown: string): Promise<string[]> {
  const lf = markdown.replace(/\r\n/g, '\n');
  return Promise.all(
    [lf, lf.replace(/\n/g, '\r\n')].map(async (t) => {
      const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
      return Array.from(bytes.slice(0, 6), (b) => b.toString(16).padStart(2, '0')).join('');
    }),
  );
}

/** O revisoes.json da publicação, ou null se a nota não é o index.md de uma. */
export function caminhoDasRevisoes(nota: string): string | null {
  return /(^|\/)index\.md$/.test(nota) ? nota.replace(/index\.md$/, 'revisoes.json') : null;
}
