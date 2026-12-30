import { categoriaDe, type Item } from './sugestoes';

export interface Artigo {
  caminho: string;
  titulo: string;
  itens: Item[];
  draft?: boolean;
  /** O revisoes.json deste artigo não dá para usar. */
  aviso?: string;
}

/** Sugestões abertas, por categoria. */
export interface Numeros {
  erros: number;
  melhorias: number;
}

export interface Contagem {
  noVault: Numeros;
  /** null se a nota aberta não é um artigo com revisão. */
  noArtigo: Numeros | null;
}

/** As abertas que estão no texto (itensDoPainel já tirou as outras). */
export function abertas(...artigos: Artigo[]): Numeros {
  const todas = artigos.flatMap((a) => a.itens).filter((i) => i.sugestao.status === 'aberta');
  const melhorias = todas.filter((i) => categoriaDe(i.sugestao) === 'melhoria').length;
  return { erros: todas.length - melhorias, melhorias };
}

export function contagem(artigos: Artigo[], ativo: string | null): Contagem {
  const doAtivo = artigos.find((a) => a.caminho === ativo && !a.aviso);
  return { noVault: abertas(...artigos), noArtigo: doAtivo ? abertas(doAtivo) : null };
}

const plural = (n: number | string, total: number, um: string, varios: string) => `${n} ${total === 1 ? um : varios}`;

/** Ex.: "7 erros · 2 melhorias"; sem melhorias, só os erros. */
export function porExtenso({ erros, melhorias }: Numeros): string {
  const texto = plural(erros, erros, 'erro', 'erros');
  return melhorias ? `${texto} · ${plural(melhorias, melhorias, 'melhoria', 'melhorias')}` : texto;
}

function descricao({ noVault, noArtigo }: Contagem) {
  if (!noVault.erros && !noVault.melhorias) return 'Revisões';
  const doArtigo = noArtigo ? `; neste artigo, ${porExtenso(noArtigo)}` : '';
  return `Revisões: no vault, ${porExtenso(noVault)}${doArtigo}`;
}

/** "artigo/vault", ou só o vault fora de um artigo. */
const numeros = ({ noVault, noArtigo }: Contagem, qual: keyof Numeros) => (noArtigo ? `${noArtigo[qual]}/${noVault[qual]}` : `${noVault[qual]}`);

/** O item da barra de status: diz que são as abertas e separa o artigo do vault. */
export function mostrarNaBarra(el: HTMLElement, c: Contagem) {
  const { noVault, noArtigo } = c;
  el.hidden = !noVault.erros && !noVault.melhorias;
  const vault = noVault.melhorias ? `${noVault.erros} · ${noVault.melhorias}` : `${noVault.erros}`;
  el.textContent = noArtigo ? `Abertos aqui: ${porExtenso(noArtigo)} | no vault: ${vault}` : `Abertos no vault: ${porExtenso(noVault)}`;
  el.setAttribute('aria-label', descricao(c));
}

/** Escreve o contador na aba; quem desenha o selo é o styles.css. */
export function mostrarContador(el: HTMLElement, c: Contagem) {
  // no selo só cabem os erros
  if (c.noVault.erros) el.dataset.meuKitContador = numeros(c, 'erros');
  else delete el.dataset.meuKitContador;
  el.setAttribute('aria-label', descricao(c));
}

/** Rascunho do Hugo: `draft: true` no front matter. */
export const eRascunho = (draft: unknown) => String(draft) === 'true';

export function tituloDe(caminho: string, doFrontmatter: unknown): string {
  if (typeof doFrontmatter === 'string' && doFrontmatter.trim()) return doFrontmatter;
  return caminho.split('/').at(-2) ?? caminho;
}
