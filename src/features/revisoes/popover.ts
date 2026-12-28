import { opcoesDe, type Marca } from './sugestoes';

function criar<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, classe: string, texto = ''): HTMLElementTagNameMap[K] {
  const el = doc.createElement(tag);
  el.className = classe;
  el.textContent = texto;
  return el;
}

/** A explicação e as opções de correção das sugestões sob o mouse. */
export function montarPopover(doc: Document, marcas: Marca[], escolher: (marca: Marca, opcao: string) => void): HTMLElement {
  const caixa = criar(doc, 'div', 'meu-kit-popover');
  for (const marca of marcas) {
    const s = marca.sugestao;
    const item = caixa.appendChild(criar(doc, 'div', 'meu-kit-sugestao'));
    if (s.tipo) item.appendChild(criar(doc, 'span', 'meu-kit-tipo', s.tipo));
    item.appendChild(criar(doc, 'del', 'meu-kit-trecho', s.trecho));
    if (s.motivo) item.appendChild(criar(doc, 'p', 'meu-kit-motivo', s.motivo));
    const { veredito, comentario } = s.conferencia ?? {};
    if (veredito) {
      item.appendChild(criar(doc, 'p', 'meu-kit-conferencia', `2ª leitura: ${veredito}${comentario ? `. ${comentario}` : ''}`));
    }
    if (marca.bloqueio) {
      item.appendChild(criar(doc, 'p', 'meu-kit-bloqueio', marca.bloqueio));
      item.appendChild(criar(doc, 'p', 'meu-kit-motivo', `Sugestão: ${s.sugestao}`));
      continue;
    }
    const opcoes = item.appendChild(criar(doc, 'div', 'meu-kit-opcoes'));
    for (const opcao of opcoesDe(s)) {
      const botao = opcoes.appendChild(criar(doc, 'button', 'meu-kit-opcao', opcao));
      botao.type = 'button';
      botao.addEventListener('click', () => {
        for (const b of caixa.querySelectorAll('button')) b.disabled = true;
        escolher(marca, opcao);
      });
    }
  }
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
