import { criar, descrever } from './popover';
import { rotuloDoStatus, ROTULOS, type Acao, type Item, type Sugestao } from './sugestoes';

export interface DadosDoPainel {
  itens: Item[];
  /** "A corrigir" somando todas as publicações. */
  noVault: number;
  aviso?: string;
}

export interface GestosDoPainel {
  agir(s: Sugestao, acao: Acao): void;
  filtrar(tipo: string): void;
}

export function montarPainel(doc: Document, dados: DadosDoPainel, tipo: string, gestos: GestosDoPainel): HTMLElement {
  const caixa = doc.createElement('div');
  caixa.className = 'meu-kit-painel';
  const nesta = dados.itens.filter((i) => i.sugestao.status === 'aberta').length;
  criar(caixa, 'p', '', `A corrigir: ${nesta} nesta nota, ${dados.noVault} no vault`);
  if (dados.aviso) {
    criar(caixa, 'p', 'meu-kit-bloqueio', dados.aviso);
    return caixa;
  }

  const tipos = [...new Set(dados.itens.map((i) => i.sugestao.tipo ?? '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const escolhido = tipos.includes(tipo) ? tipo : '';
  const seletor = criar(caixa, 'select', 'dropdown');
  for (const [valor, nome] of [['', 'Todos os tipos'], ...tipos.map((t) => [t, t])]) {
    criar(seletor, 'option', '', nome).value = valor;
  }
  seletor.value = escolhido;
  seletor.addEventListener('change', () => gestos.filtrar(seletor.value));

  const visiveis = dados.itens.filter((i) => !escolhido || i.sugestao.tipo === escolhido);
  const grupos = [...new Set([...Object.keys(ROTULOS), ...visiveis.map((i) => i.sugestao.status ?? '')])];
  for (const status of grupos) {
    const doGrupo = visiveis.filter((i) => (i.sugestao.status ?? '') === status);
    if (!doGrupo.length) continue;
    criar(caixa, 'h4', '', `${rotuloDoStatus(status)} (${doGrupo.length})`);
    for (const { sugestao, marca } of doGrupo) {
      const item = descrever(caixa, sugestao, marca?.bloqueio, (acao) => gestos.agir(sugestao, acao));
      item.classList.toggle('meu-kit-fechada', status !== 'aberta');
    }
  }
  return caixa;
}
