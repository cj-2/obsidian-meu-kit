import type { Item } from './sugestoes';

export interface Artigo {
  caminho: string;
  titulo: string;
  itens: Item[];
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

/** Escreve o contador no elemento; quem desenha o selo é o styles.css. */
export function mostrarContador(el: HTMLElement, { noVault, noArtigo }: Contagem) {
  if (!noVault) {
    delete el.dataset.meuKitContador;
    el.setAttribute('aria-label', 'Revisões');
    return;
  }
  el.dataset.meuKitContador = noArtigo === null ? `${noVault}` : `${noArtigo}/${noVault}`;
  const doArtigo = noArtigo === null ? '' : `, ${noArtigo} neste artigo`;
  el.setAttribute('aria-label', `Revisões: ${noVault} a corrigir no vault${doArtigo}`);
}

export function tituloDe(caminho: string, doFrontmatter: unknown): string {
  if (typeof doFrontmatter === 'string' && doFrontmatter.trim()) return doFrontmatter;
  return caminho.split('/').at(-2) ?? caminho;
}
