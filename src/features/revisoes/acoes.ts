import { planejar, type Confirmacao, type Edicao } from './edicao';
import { conferir, dataLocal, mudarStatus, type Mudanca } from './registro';
import { marcar, type Marca, type Sugestao } from './sugestoes';

export interface Arquivos {
  lerTexto(): Promise<string>;
  /** Troca pelo editor, só se o texto ainda for `esperado`; devolve se trocou. `mudanca` é o que o desfazer reverte. */
  trocar(esperado: string, edicao: Edicao, mudanca: Mudanca): Promise<boolean>;
  lerJson(): Promise<string>;
  editarJson(fn: (atual: string) => string): Promise<void>;
}

export type Confirmar = (c: Confirmacao) => Promise<boolean>;
export type Resultado = { ok: true; aviso?: string } | { ok: false; motivo: string };

const REABRIVEIS = ['aceita', 'descartada', 'descartada_pela_revisao'];
const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function tentar(fazer: () => Promise<Resultado>): Promise<Resultado> {
  try {
    return await fazer();
  } catch (e) {
    return { ok: false, motivo: mensagem(e) };
  }
}

/** Onde a sugestão está no texto agora. Sem um lugar certo, erro: nada é gravado. */
function lugar(texto: string, s: Sugestao): Marca {
  const [marca] = marcar(texto, { sugestoes: [s] });
  if (!marca) throw new Error('O trecho não está mais no texto.');
  if (marca.bloqueio) throw new Error(marca.bloqueio);
  return marca;
}

export function aceitar(arquivos: Arquivos, mostrada: Sugestao, confirmar: Confirmar): Promise<Resultado> {
  return tentar(async () => {
    const atual = conferir(await arquivos.lerJson(), mostrada, ['aberta']);
    const texto = await arquivos.lerTexto();
    const plano = planejar(texto, lugar(texto, atual));
    if (plano.confirmar && !(await confirmar(plano.confirmar))) return { ok: false, motivo: 'Nada foi alterado.' };
    // o arquivo pode ter mudado enquanto a confirmação esperava
    conferir(await arquivos.lerJson(), atual, ['aberta']);
    const data = dataLocal(new Date());
    const mudanca: Mudanca = {
      sugestao: atual,
      de: { status: 'aberta', status_em: atual.status_em ?? null },
      para: { status: 'aceita', status_em: data },
    };
    if (!(await arquivos.trocar(texto, plano.edicao, mudanca))) return { ok: false, motivo: 'O texto mudou. Tente de novo.' };
    try {
      await arquivos.editarJson((json) => mudarStatus(json, atual, ['aberta'], 'aceita', data));
    } catch (e) {
      return { ok: true, aviso: `Texto corrigido, mas o revisoes.json não foi atualizado: ${mensagem(e)}` };
    }
    return { ok: true };
  });
}

export function descartar(arquivos: Arquivos, mostrada: Sugestao): Promise<Resultado> {
  return tentar(async () => {
    const atual = conferir(await arquivos.lerJson(), mostrada, ['aberta']);
    lugar(await arquivos.lerTexto(), atual);
    await arquivos.editarJson((json) => mudarStatus(json, atual, ['aberta'], 'descartada', dataLocal(new Date())));
    return { ok: true };
  });
}

export function reabrir(arquivos: Arquivos, mostrada: Sugestao): Promise<Resultado> {
  return tentar(async () => {
    await arquivos.editarJson((json) => mudarStatus(json, mostrada, REABRIVEIS, 'aberta', null));
    const volta = marcar(await arquivos.lerTexto(), { sugestoes: [{ ...mostrada, status: 'aberta' }] });
    return volta.length ? { ok: true } : { ok: true, aviso: 'Reaberta, mas o trecho não está no texto, então ela não aparece.' };
  });
}
