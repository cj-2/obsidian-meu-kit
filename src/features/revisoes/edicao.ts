import { normalizar, planificar } from './texto';
import type { Marca } from './sugestoes';

export interface Edicao {
  de: number;
  ate: number;
  texto: string;
}

export type Planejamento = { ok: true; edicao: Edicao } | { ok: false; motivo: string };

const NAO_DA = 'A parte a trocar tem marcação ou quebra de linha no meio. Corrija à mão.';

/** A menor troca no Markdown que faz o trecho marcado ser lido como `opcao`. */
export function planejar(markdown: string, marca: Marca, opcao: string): Planejamento {
  const plano = planificar(markdown);
  const antes = normalizar(marca.sugestao.trecho);
  const depois = normalizar(opcao);
  const menor = Math.min(antes.length, depois.length);
  let p = 0;
  while (p < menor && antes[p] === depois[p]) p++;
  let s = 0;
  while (s < menor - p && antes[antes.length - 1 - s] === depois[depois.length - 1 - s]) s++;
  const velho = antes.slice(p, antes.length - s);
  const novo = depois.slice(p, depois.length - s);

  let de: number;
  let ate: number;
  if (velho) {
    de = plano.mapa[marca.inicio + p];
    ate = plano.mapa[marca.inicio + p + velho.length - 1] + 1;
    if (markdown.slice(de, ate) !== velho) return { ok: false, motivo: NAO_DA };
  } else {
    // Inserção: do lado da palavra, quando há marcação entre os dois vizinhos.
    const esquerda = p > 0 ? plano.mapa[marca.inicio + p - 1] + 1 : undefined;
    const direita = p < antes.length ? plano.mapa[marca.inicio + p] : undefined;
    const soltaEsquerda = p === 0 || antes[p - 1] === ' ';
    const soltaDireita = p === antes.length || antes[p] === ' ';
    if (esquerda !== undefined && (esquerda === direita || direita === undefined || (!soltaEsquerda && soltaDireita))) de = esquerda;
    else if (direita !== undefined && (esquerda === undefined || (soltaEsquerda && !soltaDireita))) de = direita;
    else return { ok: false, motivo: NAO_DA };
    ate = de;
  }

  // Rede de segurança: o resultado precisa ser lido exatamente como a opção escolhida.
  const resultado = planificar(markdown.slice(0, de) + novo + markdown.slice(ate)).texto;
  if (!resultado.startsWith(depois, marca.inicio)) return { ok: false, motivo: NAO_DA };
  return { ok: true, edicao: { de, ate, texto: novo } };
}
