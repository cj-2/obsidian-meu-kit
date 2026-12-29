import type { Item } from './sugestoes';

export interface Artigo {
  caminho: string;
  titulo: string;
  itens: Item[];
  draft?: boolean;
  /** O revisoes.json deste artigo não dá para usar. */
  aviso?: string;
}

export interface Contagem {
  noVault: number;
  /** null se a nota aberta não é um artigo com revisão. */
  noArtigo: number | null;
}

/** Erros do artigo: sugestões abertas que estão no texto (itensDoPainel já tirou as outras). */
export const abertas = (a: Artigo) => a.itens.filter((i) => i.sugestao.status === 'aberta').length;

export function contagem(artigos: Artigo[], ativo: string | null): Contagem {
  const doAtivo = artigos.find((a) => a.caminho === ativo && !a.aviso);
  return { noVault: artigos.reduce((n, a) => n + abertas(a), 0), noArtigo: doAtivo ? abertas(doAtivo) : null };
}

function descricao({ noVault, noArtigo }: Contagem) {
  if (!noVault) return 'Revisões';
  const doArtigo = noArtigo === null ? '' : `, ${noArtigo} neste artigo`;
  return `Revisões: ${noVault} a corrigir no vault${doArtigo}`;
}

const numeros = ({ noVault, noArtigo }: Contagem) => (noArtigo === null ? `${noVault}` : `${noArtigo}/${noVault}`);

/** O item da barra de status, por extenso. */
export function mostrarNaBarra(el: HTMLElement, c: Contagem) {
  el.hidden = !c.noVault;
  el.textContent = `${numeros(c)} a corrigir`;
  el.setAttribute('aria-label', descricao(c));
}

/** Escreve o contador na aba; quem desenha o selo é o styles.css. */
export function mostrarContador(el: HTMLElement, c: Contagem) {
  if (c.noVault) el.dataset.meuKitContador = numeros(c);
  else delete el.dataset.meuKitContador;
  el.setAttribute('aria-label', descricao(c));
}

/** Rascunho do Hugo: `draft: true` no front matter. */
export const eRascunho = (draft: unknown) => String(draft) === 'true';

export function tituloDe(caminho: string, doFrontmatter: unknown): string {
  if (typeof doFrontmatter === 'string' && doFrontmatter.trim()) return doFrontmatter;
  return caminho.split('/').at(-2) ?? caminho;
}
