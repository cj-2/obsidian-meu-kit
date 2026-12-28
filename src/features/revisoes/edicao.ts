import { normalizar, planificar } from './texto';
import type { Marca } from './sugestoes';

export interface Edicao {
  de: number;
  ate: number;
  texto: string;
}

export interface Confirmacao {
  motivo: string;
  antes: string;
  depois: string;
}

export interface Planejamento {
  edicao: Edicao;
  /** Presente quando a troca só pode ser feita depois de o dono ver o antes e o depois. */
  confirmar?: Confirmacao;
}

// Pares que não podem ser cortados ao meio.
const PARES = [/\[[^\]]*\]\([^)]*\)/g, /\*\*[^*]+\*\*/g, /__[^_]+__/g, /~~[^~]+~~/g, /==[^=]+==/g, /`[^`]+`/g, /(?<!\*)\*[^*\n]+\*(?!\*)/g, /(?<![\p{L}\p{N}_])_[^_\n]+_(?![\p{L}\p{N}_])/gu];

/** Alarga o intervalo até não cortar nenhum link nem ênfase ao meio. */
function semCortar(markdown: string, de: number, ate: number): [number, number] {
  const spans = PARES.flatMap((re) => [...markdown.matchAll(re)].map((m) => [m.index, m.index + m[0].length]));
  for (let mudou = true; mudou; ) {
    mudou = false;
    for (const [ini, fim] of spans) {
      const cruza = ini < ate && fim > de;
      const cortaComeco = ini < de && ate >= fim;
      const cortaFim = fim > ate && de <= ini;
      if (cruza && (cortaComeco || cortaFim)) {
        [de, ate] = [Math.min(de, ini), Math.max(ate, fim)];
        mudou = true;
      }
    }
  }
  return [de, ate];
}

/** A menor troca no Markdown que faz o trecho ser lido como `depois`, ou null se ela não existe. */
function trocaMinima(markdown: string, marca: Marca, depois: string): Edicao | null {
  const plano = planificar(markdown);
  const antes = normalizar(marca.sugestao.trecho);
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
    if (markdown.slice(de, ate) !== velho) return null;
  } else {
    // Inserção: do lado da palavra, quando há marcação entre os dois vizinhos.
    const esquerda = p > 0 ? plano.mapa[marca.inicio + p - 1] + 1 : undefined;
    const direita = p < antes.length ? plano.mapa[marca.inicio + p] : undefined;
    const soltaEsquerda = p === 0 || antes[p - 1] === ' ';
    const soltaDireita = p === antes.length || antes[p] === ' ';
    if (esquerda !== undefined && (esquerda === direita || direita === undefined || (!soltaEsquerda && soltaDireita))) de = esquerda;
    else if (direita !== undefined && (esquerda === undefined || (soltaEsquerda && !soltaDireita))) de = direita;
    else return null;
    ate = de;
  }

  const resultado = planificar(markdown.slice(0, de) + novo + markdown.slice(ate)).texto;
  return resultado.startsWith(depois, marca.inicio) ? { de, ate, texto: novo } : null;
}

export function planejar(markdown: string, marca: Marca): Planejamento {
  const depois = normalizar(marca.sugestao.sugestao);
  let edicao = trocaMinima(markdown, marca, depois);
  let motivo = marca.duvida;
  if (!edicao) {
    const [de, ate] = semCortar(markdown, marca.de, marca.ate);
    edicao = { de, ate, texto: depois };
    motivo ??= 'A troca mexe em marcação ou em quebra de linha.';
  }
  if (!motivo) return { edicao };

  const comeco = markdown.lastIndexOf('\n', Math.min(edicao.de, marca.de) - 1) + 1;
  const quebra = markdown.indexOf('\n', Math.max(edicao.ate, marca.ate));
  const fim = quebra === -1 ? markdown.length : quebra;
  const antes = markdown.slice(comeco, fim);
  return {
    edicao,
    confirmar: { motivo, antes, depois: antes.slice(0, edicao.de - comeco) + edicao.texto + antes.slice(edicao.ate - comeco) },
  };
}
