/** O texto da nota como se lê na página, com a posição de cada caractere no Markdown. */
export interface Plano {
  texto: string;
  mapa: number[];
}

export const normalizar = (s: string): string => s.replace(/\s+/g, ' ').trim();

// Na ordem do texto_plano do revisoes.py. O grupo 1, quando existe, é o que continua visível.
const MARCACAO: RegExp[] = [
  /^﻿?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/dg,
  /\{\{[<%][\s\S]*?[>%]\}\}/dg,
  /<!--[\s\S]*?-->/dg,
  /!\[\[[^\]]*\]\]/dg,
  /!\[[^\]]*\]\((?:"(?:\\.|[^"\\])*"|\([^()]*\)|[^()"])*\)/dg,
  /\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]/dg,
  /\[((?:\\.|[^\[\]\\])+)\]\((?:"(?:\\.|[^"\\])*"|\([^()]*\)|[^()"])*\)/dg,
  /^[ \t]*```.*$/dgm,
  /^[ \t]*(?:>[ \t]?)+/dgm,
  /^[ \t]*#{1,6}[ \t]+/dgm,
  /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/dgm,
  /(?<!\\)\*\*(?=\S)([\s\S]+?)(?<=\S)\*\*/dg,
  /(?<!\\)__(?=\S)([\s\S]+?)(?<=\S)__/dg,
  /(?<!\\)\*(?=\S)(.+?)(?<=\S)\*/dg,
  /(?<![\p{L}\p{N}_\\])_(?=\S)(.+?)(?<=\S)_(?![\p{L}\p{N}_])/dgu,
  /~~(.+?)~~/dg,
  /==(.+?)==/dg,
  /`([^`]+)`/dg,
  /<\/?[a-zA-Z][^<>]*?(?<!:\/\/[^<>]*)>/dg,
  /\\(?=[!-\/:-@\[-`{-~])/dg,
];

export function planificar(markdown: string): Plano {
  let texto = markdown;
  let mapa = Array.from({ length: markdown.length }, (_, i) => i);
  for (const re of MARCACAO) {
    let saida = '';
    const novoMapa: number[] = [];
    let de = 0;
    const manter = (ini: number, fim: number) => {
      saida += texto.slice(ini, fim);
      for (let i = ini; i < fim; i++) novoMapa.push(mapa[i]);
    };
    for (const m of texto.matchAll(re)) {
      manter(de, m.index);
      const grupo = m.indices?.[1];
      if (grupo) manter(grupo[0], grupo[1]);
      de = m.index + m[0].length;
    }
    manter(de, texto.length);
    texto = saida;
    mapa = novoMapa;
  }
  const plano: Plano = { texto: '', mapa: [] };
  for (let i = 0; i < texto.length; i++) {
    const espaco = /\s/.test(texto[i]);
    if (espaco && plano.texto.endsWith(' ')) continue;
    plano.texto += espaco ? ' ' : texto[i];
    plano.mapa.push(mapa[i]);
  }
  return plano;
}
