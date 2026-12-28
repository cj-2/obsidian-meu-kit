import type { Modulo } from './feature';

export class Gerenciador<Host> {
  private ligados = new Map<string, () => void>();

  constructor(private modulos: Modulo<Host>[], private host: Host) {}

  /** Liga e desliga os módulos conforme a configuração (ausente = ligado). Devolve as falhas. */
  sincronizar(config: Record<string, boolean>): string[] {
    const erros: string[] = [];
    for (const m of this.modulos) {
      const quer = config[m.id] ?? true;
      try {
        if (quer && !this.ligados.has(m.id)) this.ligados.set(m.id, m.ativar(this.host));
        else if (!quer) this.desligar(m.id);
      } catch (e) {
        erros.push(`${m.nome}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    return erros;
  }

  desligarTudo(): void {
    for (const id of [...this.ligados.keys()]) this.desligar(id);
  }

  private desligar(id: string): void {
    const desfazer = this.ligados.get(id);
    this.ligados.delete(id);
    desfazer?.();
  }
}
