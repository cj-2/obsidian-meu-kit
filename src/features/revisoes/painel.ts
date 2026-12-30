import { abertas, contagem, porExtenso, type Artigo } from './contador';
import { criar, descrever } from './popover';
import { categoriaDe, rotuloDoStatus, ROTULOS, type Acao, type Categoria, type Item, type Sugestao } from './sugestoes';

export interface DadosDoPainel {
  /** Todas as publicações com revisoes.json. */
  artigos: Artigo[];
  /** A nota aberta. */
  ativo: string | null;
}

export interface Filtros {
  tipo: string;
  estado: '' | 'publicacoes' | 'drafts';
  categoria: '' | Categoria;
}

export interface GestosDoPainel {
  agir(artigo: string, s: Sugestao, acao: Acao): void;
  ir(artigo: string, s: Sugestao): void;
  filtrar(filtros: Filtros): void;
  alternar(chave: string, aberto: boolean): void;
}

export function montarPainel(
  doc: Document,
  { artigos, ativo }: DadosDoPainel,
  { tipo, estado, categoria }: { tipo: string; estado: string; categoria: string },
  expandidos: ReadonlyMap<string, boolean>,
  gestos: GestosDoPainel,
): HTMLElement {
  const caixa = doc.createElement('div');
  caixa.className = 'meu-kit-painel';
  const { noVault, noArtigo } = contagem(artigos, ativo);
  criar(caixa, 'p', '', `Abertos no vault: ${porExtenso(noVault)}`);
  if (noArtigo) criar(caixa, 'p', '', `Abertos neste artigo: ${porExtenso(noArtigo)}`);
  if (ativo && !artigos.some((a) => a.caminho === ativo)) criar(caixa, 'p', 'meu-kit-nota', 'Esta nota não tem revisão.');

  const tipos = [...new Set(artigos.flatMap((a) => a.itens.map((i) => i.sugestao.tipo ?? '')).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  );
  const escolhido = tipos.includes(tipo) ? tipo : '';
  const estadoEscolhido = estado === 'publicacoes' || estado === 'drafts' ? estado : '';
  const categoriaEscolhida = categoria === 'erro' || categoria === 'melhoria' ? categoria : '';
  const escolhas: Filtros = { tipo: escolhido, estado: estadoEscolhido, categoria: categoriaEscolhida };
  const filtros = criar(caixa, 'div', 'meu-kit-filtros');
  const seletor = (opcoes: string[][], valor: string, mudar: (v: string) => void) => {
    const el = criar(filtros, 'select', 'dropdown');
    for (const [v, nome] of opcoes) criar(el, 'option', '', nome).value = v;
    el.value = valor;
    el.addEventListener('change', () => mudar(el.value));
  };
  seletor([['', 'Todos os tipos'], ...tipos.map((t) => [t, t])], escolhido, (v) => gestos.filtrar({ ...escolhas, tipo: v }));
  seletor(
    [['', 'Publicações e drafts'], ['publicacoes', 'Só publicações'], ['drafts', 'Só drafts']],
    estadoEscolhido,
    (v) => gestos.filtrar({ ...escolhas, estado: v as Filtros['estado'] }),
  );
  seletor([['', 'Todas as categorias'], ['erro', 'Erros'], ['melhoria', 'Melhorias']], categoriaEscolhida, (v) =>
    gestos.filtrar({ ...escolhas, categoria: v as Filtros['categoria'] }),
  );

  /** Accordion que volta como o dono deixou. */
  const sanfona = (pai: HTMLElement, classe: string, chave: string, deInicio: boolean, titulo: string) => {
    const el = criar(pai, 'details', classe);
    el.open = expandidos.get(chave) ?? deInicio;
    const resumo = criar(el, 'summary', '', titulo);
    // no clique o <details> ainda não mudou
    resumo.addEventListener('click', () => gestos.alternar(chave, !el.open));
    return el;
  };

  // o artigo aberto primeiro, os outros pela ordem do caminho
  const emOrdem = [...artigos].sort(
    (a, b) => Number(b.caminho === ativo) - Number(a.caminho === ativo) || a.caminho.localeCompare(b.caminho, 'pt-BR'),
  );
  let grupos = 0;
  for (const artigo of emOrdem) {
    if (estadoEscolhido && Boolean(artigo.draft) !== (estadoEscolhido === 'drafts')) continue;
    const eOAtivo = artigo.caminho === ativo;
    const passa = ({ sugestao }: Item) =>
      (!escolhido || sugestao.tipo === escolhido) && (!categoriaEscolhida || categoriaDe(sugestao) === categoriaEscolhida);
    const filtrado = { ...artigo, itens: artigo.itens.filter(passa) };
    const faltam = abertas(filtrado);
    if (!eOAtivo && !artigo.aviso && !faltam.erros && !faltam.melhorias) continue;
    grupos++;

    const titulo = artigo.aviso ? artigo.titulo : `${artigo.titulo} (${porExtenso(faltam)})`;
    const grupo = sanfona(caixa, 'meu-kit-artigo', artigo.caminho, eOAtivo, titulo);
    grupo.dataset.caminho = artigo.caminho;
    if (artigo.draft) criar(grupo.querySelector('summary')!, 'span', 'meu-kit-draft', 'draft');
    if (artigo.aviso) criar(grupo, 'p', 'meu-kit-bloqueio', artigo.aviso);

    // o artigo aberto mostra tudo, separado por status; os outros, só as abertas
    const status = eOAtivo ? [...new Set([...Object.keys(ROTULOS), ...filtrado.itens.map((i) => i.sugestao.status ?? '')])] : ['aberta'];
    for (const s of status) {
      const doStatus = filtrado.itens.filter((i) => (i.sugestao.status ?? '') === s);
      // as abertas se dividem em erros e melhorias; só os erros começam abertos
      const partes =
        s === 'aberta'
          ? [
              { chave: s, nome: 'Erros', aberto: true, itens: doStatus.filter((i) => categoriaDe(i.sugestao) === 'erro') },
              { chave: 'melhoria', nome: 'Melhorias', aberto: false, itens: doStatus.filter((i) => categoriaDe(i.sugestao) === 'melhoria') },
            ]
          : [{ chave: s, nome: rotuloDoStatus(s), aberto: false, itens: doStatus }];
      for (const { chave, nome, aberto, itens } of partes) {
        if (!itens.length) continue;
        const lista = sanfona(grupo, 'meu-kit-grupo', `${artigo.caminho}\n${chave}`, aberto, `${nome} (${itens.length})`);
        for (const { sugestao, marca } of itens) {
          const item = descrever(lista, sugestao, marca?.bloqueio, (acao) => gestos.agir(artigo.caminho, sugestao, acao));
          item.classList.toggle('meu-kit-fechada', s !== 'aberta');
          if (marca) virarLink(item.querySelector('del')!.parentElement!, () => gestos.ir(artigo.caminho, sugestao));
        }
      }
    }
  }
  if (!grupos) criar(caixa, 'p', 'meu-kit-nota', 'Nenhum artigo com erros ou melhorias.');
  return caixa;
}

function virarLink(el: HTMLElement, ir: () => void) {
  el.classList.add('meu-kit-ir');
  el.setAttribute('role', 'link');
  el.tabIndex = 0;
  el.title = 'Ir ao trecho';
  el.addEventListener('click', ir);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') ir();
  });
}
