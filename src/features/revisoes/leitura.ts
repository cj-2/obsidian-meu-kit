import { classesDaMarca, ocorrencias, type Marca } from './sugestoes';
import { normalizar, planificar } from './texto';

export interface Secao {
  lineStart: number;
  lineEnd: number;
}

export interface Marcado {
  marca: Marca;
  elementos: HTMLElement[];
}

/** O texto visível de `el`, espaços juntados, e de onde veio cada caractere. */
function textoDe(el: HTMLElement): { texto: string; origem: [Text, number][] } {
  let texto = '';
  const origem: [Text, number][] = [];
  const andador = el.ownerDocument.createTreeWalker(el, 4 /* SHOW_TEXT */);
  for (let no = andador.nextNode() as Text | null; no; no = andador.nextNode() as Text | null) {
    // o módulo carrossel repete títulos e legendas na seção: não são o texto da nota
    if (no.parentElement?.closest('.meu-kit-carrossel')) continue;
    for (let i = 0; i < no.data.length; i++) {
      const espaco = /\s/.test(no.data[i]);
      if (espaco && texto.endsWith(' ')) continue;
      texto += espaco ? ' ' : no.data[i];
      origem.push([no, i]);
    }
  }
  return { texto, origem };
}

/** Embrulha [inicio, fim) do texto visível em <mark>, nó por nó. */
function embrulhar(el: HTMLElement, inicio: number, fim: number, classes: string): HTMLElement[] {
  const { origem } = textoDe(el);
  const faixas = new Map<Text, [number, number]>();
  for (const [no, i] of origem.slice(inicio, fim)) faixas.set(no, [faixas.get(no)?.[0] ?? i, i + 1]);
  return [...faixas].map(([no, [de, ate]]) => {
    const meio = de > 0 ? no.splitText(de) : no;
    if (ate - de < meio.length) meio.splitText(ate - de);
    const marca = el.ownerDocument.createElement('mark');
    marca.className = classes;
    meio.replaceWith(marca);
    marca.appendChild(meio);
    return marca;
  });
}

/**
 * Marca, no HTML de uma seção do modo de leitura, as sugestões cujo lugar no Markdown cai nela.
 * Só marca quando o HTML e o Markdown da seção têm o mesmo número de repetições do trecho.
 */
export function marcarElemento(el: HTMLElement, markdown: string, secao: Secao, marcas: Marca[]): Marcado[] {
  const linhas = markdown.split('\n');
  const comecoDe = (n: number) => linhas.slice(0, n).reduce((total, l) => total + l.length + 1, 0);
  const de = comecoDe(secao.lineStart);
  const ate = comecoDe(secao.lineEnd + 1);
  const plano = planificar(markdown);
  const resultado: Marcado[] = [];
  for (const marca of marcas) {
    if (marca.de < de || marca.ate > ate) continue;
    const trecho = normalizar(marca.sugestao.trecho);
    const naSecao = ocorrencias(plano.texto, trecho).filter((i) => plano.mapa[i] >= de && plano.mapa[i] < ate);
    const noHtml = ocorrencias(textoDe(el).texto, trecho);
    const inicio = noHtml[naSecao.indexOf(marca.inicio)];
    if (noHtml.length !== naSecao.length || inicio === undefined) continue;
    const elementos = embrulhar(el, inicio, inicio + trecho.length, classesDaMarca(marca));
    resultado.push({ marca, elementos });
  }
  return resultado;
}
