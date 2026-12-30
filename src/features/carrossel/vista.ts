import type { Carrossel, Imagem } from './blocos';

/** O `src` de uma imagem, ou null se ela não existe. */
export type Resolver = (caminho: string) => string | null;

function criar<K extends keyof HTMLElementTagNameMap>(pai: HTMLElement, tag: K, classe: string, texto = ''): HTMLElementTagNameMap[K] {
  const el = pai.ownerDocument.createElement(tag);
  el.className = classe;
  el.textContent = texto;
  return pai.appendChild(el);
}

// as mesmas setas do blog: desenhadas, para ficarem no centro qualquer que seja a fonte do tema
const SETA = { esquerda: 'M15.5 5l-7 7 7 7', direita: 'M8.5 5l7 7-7 7' };

function seta(botao: HTMLElement, caminho: string) {
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = botao.appendChild(botao.ownerDocument.createElementNS(SVG, 'svg'));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.appendChild(botao.ownerDocument.createElementNS(SVG, 'path')).setAttribute('d', caminho);
}

function botao(pai: HTMLElement, classe: string, rotulo: string, clicar: () => void) {
  const b = criar(pai, 'button', classe);
  b.type = 'button';
  b.setAttribute('aria-label', rotulo);
  b.addEventListener('click', clicar);
  return b;
}

function slide(faixa: HTMLElement, { alt, caminho, legenda }: Imagem, resolver: Resolver) {
  const el = criar(faixa, 'div', 'meu-kit-carrossel-slide');
  const ausente = () => criar(el, 'div', 'meu-kit-carrossel-ausente', `Imagem não encontrada: ${caminho}`);
  const src = resolver(caminho);
  if (src === null) ausente();
  else {
    const img = criar(el, 'img', '');
    img.alt = alt;
    img.addEventListener('error', () => {
      img.replaceWith(ausente());
    });
    img.src = src;
  }
  if (legenda) criar(el, 'p', 'meu-kit-carrossel-legenda', legenda);
}

/** A mesma estrutura do carrossel do blog: faixa rolável, um slide por vez, setas e bolinhas. */
export function montarCarrossel(doc: Document, { titulo, imagens }: Carrossel, resolver: Resolver): HTMLElement {
  const raiz = doc.createElement('div');
  raiz.className = 'meu-kit-carrossel';
  raiz.setAttribute('role', 'region');
  raiz.setAttribute('aria-roledescription', 'carrossel');
  raiz.setAttribute('aria-label', titulo || 'Carrossel de imagens');
  if (titulo) criar(raiz, 'div', 'meu-kit-carrossel-titulo', titulo);
  const cena = criar(raiz, 'div', 'meu-kit-carrossel-cena');
  const faixa = criar(cena, 'div', 'meu-kit-carrossel-faixa');
  faixa.tabIndex = 0;
  for (const imagem of imagens) slide(faixa, imagem, resolver);

  const total = imagens.length;
  if (total < 2) return raiz;

  let atual = 0;
  const anterior = botao(cena, 'meu-kit-carrossel-anterior', 'Imagem anterior', () => ir(atual - 1));
  const proxima = botao(cena, 'meu-kit-carrossel-proxima', 'Próxima imagem', () => ir(atual + 1));
  seta(anterior, SETA.esquerda);
  seta(proxima, SETA.direita);
  const rodape = criar(raiz, 'div', 'meu-kit-carrossel-bolinhas');
  const bolinhas = imagens.map((_, i) => botao(rodape, 'meu-kit-carrossel-bolinha', `Ir para a imagem ${i + 1} de ${total}`, () => ir(i)));
  const aviso = criar(raiz, 'div', 'meu-kit-carrossel-aviso');
  aviso.setAttribute('aria-live', 'polite');

  function mostrar(i: number) {
    atual = Math.max(0, Math.min(total - 1, i));
    bolinhas.forEach((b, n) => (n === atual ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    anterior.disabled = atual === 0;
    proxima.disabled = atual === total - 1;
    aviso.textContent = `Imagem ${atual + 1} de ${total}`;
  }

  function ir(i: number) {
    mostrar(i);
    faixa.scrollTo?.({ left: atual * faixa.clientWidth });
  }

  // arrastar e as setas do teclado rolam a faixa: o resto acompanha
  faixa.addEventListener('scroll', () => {
    if (faixa.clientWidth) mostrar(Math.round(faixa.scrollLeft / faixa.clientWidth));
  });
  mostrar(0);
  return raiz;
}
