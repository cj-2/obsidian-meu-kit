import { planejar, type Edicao } from './edicao';
import { isoLocal, registrar } from './registro';
import { hashesDe, lerRevisoes, marcar, opcoesDe, type Sugestao } from './sugestoes';
import { normalizar, planificar } from './texto';

export interface Arquivos {
  lerTexto(): Promise<string>;
  /** Aplica a edição só se o texto ainda for `esperado`; devolve se aplicou. */
  editarTexto(esperado: string, edicao: Edicao): Promise<boolean>;
  lerJson(): Promise<string>;
  editarJson(fn: (atual: string) => string): Promise<void>;
}

export type Resultado = { ok: true; aviso?: string } | { ok: false; motivo: string };

const recusa = (motivo: string): Resultado => ({ ok: false, motivo });
const erro = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Corrige `mostrada` com `opcao`, conferindo de novo o JSON e o texto. Na dúvida, não altera. */
export async function aplicar(arquivos: Arquivos, mostrada: Sugestao, opcao: string): Promise<Resultado> {
  try {
    const revisoes = lerRevisoes(await arquivos.lerJson());
    const atual = revisoes.sugestoes.find((s) => s.id === mostrada.id);
    if (!atual || atual.trecho !== mostrada.trecho || atual.sugestao !== mostrada.sugestao || atual.ocorrencia !== mostrada.ocorrencia) {
      return recusa('O revisoes.json mudou. Passe o mouse de novo.');
    }
    if (!opcoesDe(atual).includes(normalizar(opcao))) return recusa('Essa opção não é desta sugestão.');

    const texto = await arquivos.lerTexto();
    const marca = marcar(texto, revisoes, await hashesDe(texto)).find((m) => m.sugestao.id === atual.id);
    if (!marca) return recusa('O trecho não está mais no texto.');
    if (marca.bloqueio) return recusa(marca.bloqueio);
    const plano = planejar(texto, marca, opcao);
    if (!plano.ok) return recusa(plano.motivo);
    if (!(await arquivos.editarTexto(texto, plano.edicao))) return recusa('O texto mudou. Tente de novo.');

    const novo = texto.slice(0, plano.edicao.de) + plano.edicao.texto + texto.slice(plano.edicao.ate);
    try {
      await arquivos.editarJson((json) => registrar(json, atual, planificar(novo), isoLocal(new Date())));
    } catch (e) {
      return { ok: true, aviso: `Texto corrigido, mas o revisoes.json não foi atualizado: ${erro(e)}` };
    }
    return { ok: true };
  } catch (e) {
    return recusa(erro(e));
  }
}
