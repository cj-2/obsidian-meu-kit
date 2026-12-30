/** O shortcode `carrossel` do blog, lido do Markdown. */
export interface Imagem {
  alt: string;
  caminho: string;
  legenda?: string;
}

export interface Carrossel {
  titulo: string;
  /** Do começo da linha de abertura ao fim da de fechamento (sem fechamento, só a de abertura). */
  de: number;
  ate: number;
  linhaDe: number;
  linhaAte: number;
  fechado: boolean;
  imagens: Imagem[];
  /** Só imagens e linhas em branco: pode ser escondido sem esconder texto. */
  limpo: boolean;
}

export interface Secao {
  lineStart: number;
  lineEnd: number;
}

const ABRE = /^\s*\{\{<\s*carrossel\b(.*?)>\}\}\s*$/;
const FECHA = /^\s*\{\{<\s*\/carrossel\s*>\}\}\s*$/;
// ![alt](caminho "legenda"), com o caminho podendo vir entre <>
const IMAGEM = /!\[((?:\\.|[^\]\\])*)\]\(\s*(<[^>]*>|(?:[^\s()]|\([^\s()]*\))+)(?:\s+"((?:\\.|[^"\\])*)")?\s*\)/g;

const semEscape = (s: string) => s.replace(/\\(.)/g, '$1');

/** Sem os <> e sem o sufixo de estilo do blog (#original). */
function limparCaminho(bruto: string): string {
  const caminho = bruto.replace(/^<|>$/g, '').replace(/#[^/]*$/, '');
  try {
    return decodeURIComponent(caminho);
  } catch {
    return caminho;
  }
}

export function acharCarrosseis(markdown: string): Carrossel[] {
  const achados: Carrossel[] = [];
  let aberto: Carrossel | undefined;
  let cerca = '';
  let frontMatter = false;
  let posicao = 0;
  markdown.split('\n').forEach((comCR, n) => {
    const linha = comCR.replace(/\r$/, '');
    const de = posicao;
    const ate = de + linha.length;
    posicao += comCR.length + 1;

    if (n === 0 && /^﻿?---\s*$/.test(linha)) frontMatter = true;
    else if (frontMatter) frontMatter = !/^---\s*$/.test(linha);
    else if (cerca) {
      if (linha.trimStart().startsWith(cerca)) cerca = '';
      if (aberto) aberto.limpo = false;
    } else {
      const abre = ABRE.exec(linha);
      const inicioDeCerca = /^\s*(```|~~~)/.exec(linha);
      if (abre) {
        const titulo = /titulo\s*=\s*"((?:\\.|[^"\\])*)"/.exec(abre[1])?.[1] ?? '';
        // uma abertura nova deixa a anterior sem fechamento
        aberto = { titulo: semEscape(titulo), de, ate, linhaDe: n, linhaAte: n, fechado: false, imagens: [], limpo: true };
        achados.push(aberto);
      } else if (aberto && FECHA.test(linha)) {
        Object.assign(aberto, { ate, linhaAte: n, fechado: true });
        aberto = undefined;
      } else if (inicioDeCerca) {
        cerca = inicioDeCerca[1];
        if (aberto) aberto.limpo = false;
      } else if (aberto) {
        for (const m of linha.matchAll(IMAGEM)) {
          aberto.imagens.push({ alt: semEscape(m[1]), caminho: limparCaminho(m[2]), legenda: m[3] === undefined ? undefined : semEscape(m[3]) });
        }
        if (linha.replace(IMAGEM, '').trim()) aberto.limpo = false;
      }
    }
  });
  return achados;
}

/** Os que dá para desenhar. */
export const completos = (lista: Carrossel[]) => lista.filter((c) => c.fechado && c.imagens.length);

/** O caminho da imagem a partir da pasta da nota. */
export function caminhoNoVault(nota: string, caminho: string): string {
  const partes = nota.split('/').slice(0, -1);
  for (const parte of caminho.split('/')) {
    if (parte === '..') partes.pop();
    else if (parte && parte !== '.') partes.push(parte);
  }
  return partes.join('/');
}

/**
 * No modo de leitura o bloco pode vir em várias seções: os carrosséis que abrem nesta, e se o
 * conteúdo dela pode ser escondido (só quando ela é inteira de blocos sem texto).
 */
export function naSecao(markdown: string, lista: Carrossel[], { lineStart, lineEnd }: Secao): { abrem: Carrossel[]; esconder: boolean } {
  const validos = completos(lista);
  const linhas = markdown.split('\n').slice(lineStart, lineEnd + 1);
  const esconder =
    linhas.some((l) => l.trim()) &&
    linhas.every((l, i) => !l.trim() || validos.some((c) => c.limpo && lineStart + i >= c.linhaDe && lineStart + i <= c.linhaAte));
  return { abrem: validos.filter((c) => c.linhaDe >= lineStart && c.linhaDe <= lineEnd), esconder };
}
