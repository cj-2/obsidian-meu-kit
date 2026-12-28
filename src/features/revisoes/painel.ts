import { abertas, contagem, type Artigo } from './contador';
import { criar, descrever } from './popover';
import { rotuloDoStatus, ROTULOS, type Acao, type Sugestao } from './sugestoes';

export interface DadosDoPainel {
  /** Todas as publicações com revisoes.json. */
  artigos: Artigo[];
  /** A nota aberta. */
  ativo: string | null;
}

export interface GestosDoPainel {
  agir(artigo: string, s: Sugestao, acao: Acao): void;
  ir(artigo: string, s: Sugestao): void;
  filtrar(tipo: string): void;
  alternar(artigo: string, aberto: boolean): void;
}

export function montarPainel(
  doc: Document,
  { artigos, ativo }: DadosDoPainel,
  tipo: string,
  expandidos: ReadonlyMap<string, boolean>,
  gestos: GestosDoPainel,
): HTMLElement {
  const caixa = doc.createElement('div');
  caixa.className = 'meu-kit-painel';
  const { noVault, noArtigo } = contagem(artigos, ativo);
  criar(caixa, 'p', '', `A corrigir: ${noVault} no vault${noArtigo === null ? '' : ` · ${noArtigo} neste artigo`}`);
  if (ativo && !artigos.some((a) => a.caminho === ativo)) criar(caixa, 'p', 'meu-kit-nota', 'Esta nota não tem revisão.');

  const tipos = [...new Set(artigos.flatMap((a) => a.itens.map((i) => i.sugestao.tipo ?? '')).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  );
  const escolhido = tipos.includes(tipo) ? tipo : '';
  const seletor = criar(caixa, 'select', 'dropdown');
  for (const [valor, nome] of [['', 'Todos os tipos'], ...tipos.map((t) => [t, t])]) {
    criar(seletor, 'option', '', nome).value = valor;
  }
  seletor.value = escolhido;
  seletor.addEventListener('change', () => gestos.filtrar(seletor.value));

  // o artigo aberto primeiro, os outros pela ordem do caminho
  const emOrdem = [...artigos].sort(
    (a, b) => Number(b.caminho === ativo) - Number(a.caminho === ativo) || a.caminho.localeCompare(b.caminho, 'pt-BR'),
  );
  let grupos = 0;
  for (const artigo of emOrdem) {
    const eOAtivo = artigo.caminho === ativo;
    const doTipo = { ...artigo, itens: artigo.itens.filter((i) => !escolhido || i.sugestao.tipo === escolhido) };
    if (!eOAtivo && !artigo.aviso && !abertas(doTipo)) continue;
    grupos++;

    const grupo = criar(caixa, 'details', 'meu-kit-artigo');
    grupo.open = expandidos.get(artigo.caminho) ?? eOAtivo;
    const resumo = criar(grupo, 'summary', '', artigo.aviso ? artigo.titulo : `${artigo.titulo} (${abertas(doTipo)})`);
    // no clique o <details> ainda não mudou
    resumo.addEventListener('click', () => gestos.alternar(artigo.caminho, !grupo.open));
    if (artigo.aviso) criar(grupo, 'p', 'meu-kit-bloqueio', artigo.aviso);

    // o artigo aberto mostra tudo, separado por status; os outros, só os erros
    const status = eOAtivo ? [...new Set([...Object.keys(ROTULOS), ...doTipo.itens.map((i) => i.sugestao.status ?? '')])] : ['aberta'];
    for (const s of status) {
      const doGrupo = doTipo.itens.filter((i) => (i.sugestao.status ?? '') === s);
      if (!doGrupo.length) continue;
      if (eOAtivo) criar(grupo, 'h4', '', `${rotuloDoStatus(s)} (${doGrupo.length})`);
      for (const { sugestao, marca } of doGrupo) {
        const item = descrever(grupo, sugestao, marca?.bloqueio, (acao) => gestos.agir(artigo.caminho, sugestao, acao));
        item.classList.toggle('meu-kit-fechada', s !== 'aberta');
        if (marca) virarLink(item.querySelector('del')!.parentElement!, () => gestos.ir(artigo.caminho, sugestao));
      }
    }
  }
  if (!grupos) criar(caixa, 'p', 'meu-kit-nota', 'Nenhum artigo com erros.');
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
