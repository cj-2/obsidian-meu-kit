import type { Confirmacao } from './edicao';
import { acoesDe, categoriaDe, selo, type Acao, type Marca, type Sugestao } from './sugestoes';

export function criar<K extends keyof HTMLElementTagNameMap>(pai: HTMLElement, tag: K, classe = '', texto = ''): HTMLElementTagNameMap[K] {
  const el = pai.ownerDocument.createElement(tag);
  el.className = classe;
  el.textContent = texto;
  return pai.appendChild(el);
}

export const NOMES: Record<Acao, string> = { aceitar: 'Aceitar', descartar: 'Descartar', reabrir: 'Reabrir' };

export function botao(pai: HTMLElement, texto: string, clicar: () => void): HTMLButtonElement {
  const b = criar(pai, 'button', '', texto);
  b.type = 'button';
  b.addEventListener('click', clicar);
  return b;
}

/** A explicação de uma sugestão e os botões que o status dela permite. */
export function descrever(pai: HTMLElement, s: Sugestao, bloqueio: string | undefined, agir: (acao: Acao) => void): HTMLElement {
  const item = criar(pai, 'div', 'meu-kit-sugestao');
  if (s.tipo) criar(item, 'span', 'meu-kit-tipo', s.tipo);
  if (categoriaDe(s) === 'melhoria') criar(item, 'span', 'meu-kit-categoria', 'melhoria');
  if (selo(s)) criar(item, 'span', 'meu-kit-selo', selo(s));
  const troca = criar(item, 'p');
  criar(troca, 'del', 'meu-kit-trecho', s.trecho);
  troca.append(' → ');
  criar(troca, 'ins', '', s.sugestao);
  if (s.motivo) criar(item, 'p', '', s.motivo);
  if (s.validacao?.nota) criar(item, 'p', 'meu-kit-nota', `2ª leitura: ${s.validacao.nota}`);
  if (s.reavaliacao?.nota) criar(item, 'p', 'meu-kit-nota', `Reavaliação: ${s.reavaliacao.nota}`);
  if (bloqueio) {
    criar(item, 'p', 'meu-kit-bloqueio', bloqueio);
    return item;
  }
  const botoes = criar(item, 'div', 'meu-kit-opcoes');
  for (const acao of acoesDe(s.status)) botao(botoes, NOMES[acao], () => agir(acao));
  return item;
}

/** As sugestões sob o mouse. Um clique desativa todos os botões. */
export function montarPopover(doc: Document, marcas: Marca[], agir: (marca: Marca, acao: Acao) => void): HTMLElement {
  const caixa = doc.createElement('div');
  caixa.className = 'meu-kit-popover';
  // outros plugins também sugerem correções no hover: diz de quem é esta
  criar(caixa, 'div', 'meu-kit-origem', 'meu-kit · Revisões');
  for (const marca of marcas) {
    descrever(caixa, marca.sugestao, marca.bloqueio, (acao) => {
      for (const b of caixa.querySelectorAll('button')) b.disabled = true;
      agir(marca, acao);
    });
  }
  return caixa;
}

export function montarConfirmacao(doc: Document, c: Confirmacao, responder: (sim: boolean) => void): HTMLElement {
  const caixa = doc.createElement('div');
  caixa.className = 'meu-kit-confirmacao';
  criar(caixa, 'p', '', c.motivo);
  criar(caixa, 'h4', '', 'Antes');
  criar(caixa, 'pre', '', c.antes);
  criar(caixa, 'h4', '', 'Depois');
  criar(caixa, 'pre', '', c.depois);
  const botoes = criar(caixa, 'div', 'meu-kit-opcoes');
  botao(botoes, 'Trocar mesmo assim', () => responder(true));
  botao(botoes, 'Cancelar', () => responder(false));
  return caixa;
}

/** Mostra `conteudo()` junto de `alvo` enquanto o mouse estiver em um dos dois (modo de leitura). */
export function flutuar(alvo: HTMLElement, conteudo: () => HTMLElement): () => void {
  const doc = alvo.ownerDocument;
  let caixa: HTMLElement | null = null;
  let espera: ReturnType<typeof setTimeout> | undefined;
  const fechar = () => {
    caixa?.remove();
    caixa = null;
  };
  const sair = () => (espera = setTimeout(fechar, 250));
  const abrir = () => {
    clearTimeout(espera);
    if (caixa) return;
    caixa = doc.createElement('div');
    caixa.className = 'meu-kit-flutuante';
    caixa.appendChild(conteudo());
    caixa.addEventListener('mouseenter', () => clearTimeout(espera));
    caixa.addEventListener('mouseleave', sair);
    const r = alvo.getBoundingClientRect();
    caixa.style.left = `${Math.max(8, Math.min(r.left, (doc.defaultView?.innerWidth ?? 800) - 340))}px`;
    caixa.style.top = `${r.bottom + 4}px`;
    doc.body.appendChild(caixa);
  };
  alvo.addEventListener('mouseenter', abrir);
  alvo.addEventListener('click', abrir); // toque, no celular
  alvo.addEventListener('mouseleave', sair);
  return () => {
    clearTimeout(espera);
    fechar();
  };
}
