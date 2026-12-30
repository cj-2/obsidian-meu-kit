import { normalizar, planificar } from './texto';

/** Formato 2 do revisoes.json (docs/17 do blog). Campos desconhecidos são preservados na gravação. */
export interface Sugestao {
  id: string;
  trecho: string;
  sugestao: string;
  motivo?: string;
  tipo?: string;
  /** Só lida: quem grava é a skill. Ver `categoriaDe`. */
  categoria?: string;
  ocorrencia?: number;
  validacao?: { decisao?: string; nota?: string; em?: string };
  status?: string;
  status_em?: string | null;
  reavaliacao?: { nota?: string; em?: string };
}

export interface Revisoes {
  sugestoes: Sugestao[];
}

export const VERSAO = 2;

export type Categoria = 'erro' | 'melhoria';

/** Melhoria é opcional; sem o campo, ou com outro valor, é erro. */
export const categoriaDe = (s: Sugestao): Categoria => (s.categoria === 'melhoria' ? 'melhoria' : 'erro');

export type Acao = 'aceitar' | 'descartar' | 'reabrir';

/** Na ordem em que aparecem no painel. */
export const ROTULOS: Record<string, string> = {
  aberta: 'A corrigir',
  aceita: 'Sugestão aceita',
  descartada: 'Descartada',
  resolvida: 'Resolvida',
  descartada_pela_revisao: 'Descartada pela revisão',
};

export const rotuloDoStatus = (status = '') => ROTULOS[status] ?? status;

export function acoesDe(status?: string): Acao[] {
  if (status === 'aberta') return ['aceitar', 'descartar'];
  return ['aceita', 'descartada', 'descartada_pela_revisao'].includes(status ?? '') ? ['reabrir'] : [];
}

export function selo(s: Sugestao): string {
  if (s.validacao?.decisao === 'alterada') return 'ajustada na 2ª leitura';
  return s.validacao?.decisao === 'nova' ? 'achada na 2ª leitura' : '';
}

export interface Marca {
  sugestao: Sugestao;
  /** Posição no texto plano. */
  inicio: number;
  /** Intervalo no Markdown (pode conter marcação no meio). */
  de: number;
  ate: number;
  /** Se presente, o trecho é marcado mas nada pode ser gravado. */
  bloqueio?: string;
  /** Se presente, aceitar só com confirmação. */
  duvida?: string;
}

export function lerRevisoes(json: string): Revisoes {
  const dados = JSON.parse(json);
  if (dados?.versao !== VERSAO) throw new Error(`esperava "versao": ${VERSAO}, veio ${JSON.stringify(dados?.versao)}`);
  if (!Array.isArray(dados.sugestoes)) throw new Error("o revisoes.json precisa da lista 'sugestoes'");
  const ids = new Set<string>();
  for (const s of dados.sugestoes) {
    if (![s?.id, s?.trecho, s?.sugestao].every((v) => typeof v === 'string' && v.trim())) {
      throw new Error(`sugestão sem 'id', 'trecho' ou 'sugestao': ${JSON.stringify(s)}`);
    }
    if (ids.has(s.id)) throw new Error(`id repetido no revisoes.json: ${s.id}`);
    ids.add(s.id);
  }
  return { sugestoes: dados.sugestoes };
}

/** Posições de cada repetição, sem sobreposição. */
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

/** As sugestões abertas cujo trecho está no texto. As outras não são marcadas. */
export function marcar(markdown: string, revisoes: Revisoes): Marca[] {
  const plano = planificar(markdown);
  const marcas: Marca[] = [];
  for (const s of revisoes.sugestoes) {
    if (s.status !== 'aberta') continue;
    const trecho = normalizar(s.trecho);
    const achadas = ocorrencias(plano.texto, trecho);
    const inicio = achadas[(s.ocorrencia ?? 1) - 1];
    if (inicio === undefined) continue;
    const fim = inicio + trecho.length;
    const marca: Marca = { sugestao: s, inicio, de: plano.mapa[inicio], ate: plano.mapa[fim - 1] + 1 };
    if (s.ocorrencia === undefined && achadas.length > 1) {
      marca.bloqueio = `O trecho aparece ${achadas.length} vezes e a sugestão não diz qual. Corrija à mão.`;
    } else if (meioDePalavra(plano.texto, inicio) || meioDePalavra(plano.texto, fim)) {
      marca.duvida = 'O trecho está no meio de uma palavra.';
    } else if (jaAplicada(plano.texto, inicio, trecho, normalizar(s.sugestao))) {
      marca.duvida = 'O texto já parece ter a sugestão.';
    }
    marcas.push(marca);
  }
  return marcas;
}

/** Classes do trecho marcado, no editor e na leitura. */
export function classesDaMarca({ sugestao, bloqueio }: Marca): string {
  const melhoria = categoriaDe(sugestao) === 'melhoria' ? ' meu-kit-revisao-melhoria' : '';
  return `meu-kit-revisao${melhoria}${bloqueio ? ' meu-kit-revisao-bloqueada' : ''}`;
}

export interface Item {
  sugestao: Sugestao;
  marca?: Marca;
}

/** O que o painel mostra: tudo, menos as abertas cujo trecho sumiu. */
export function itensDoPainel(markdown: string, revisoes: Revisoes): Item[] {
  const marcas = new Map(marcar(markdown, revisoes).map((m) => [m.sugestao.id, m]));
  return revisoes.sugestoes
    .filter((s) => s.status !== 'aberta' || marcas.has(s.id))
    .map((s) => ({ sugestao: s, marca: marcas.get(s.id) }));
}

/** O revisoes.json da publicação, ou null se a nota não é o index.md de uma. */
export function caminhoDasRevisoes(nota: string): string | null {
  return /(^|\/)index\.md$/.test(nota) ? nota.replace(/index\.md$/, 'revisoes.json') : null;
}
